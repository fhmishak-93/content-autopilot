#!/usr/bin/env node
// Content Autopilot — Buffer helper. No dependencies, Node 18+.
//
// Buffer is reached through the Buffer connector (MCP) in Claude, so Claude
// makes the calls. This script does the exact, boring parts around them:
//
//   node .autopilot/buffer.mjs plan                  JSON of what to send: one job per approved post x channel
//   node .autopilot/buffer.mjs mark <file> scheduled --ids id1,id2
//   node .autopilot/buffer.mjs mark <file> failed --error "message"
//   node .autopilot/buffer.mjs save-analytics <json> Normalise metrics into reports/analytics.json
//
// Channels live in autopilot.config.json -> channels.<key> = { channelId, service, name }.

import './ws.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { ensureLocal } from './drive.mjs';

const ROOT = process.cwd();
const POSTS = path.join(ROOT, 'content', 'posts');
const VIDEO = /\.(mp4|mov|m4v|webm)$/i;

function loadEnv() {
  const f = path.join(ROOT, '.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

function parsePost(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error('missing --- front matter ---');
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith('[') && v.endsWith(']')) v = v.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    else v = v.replace(/^["']|["']$/g, '');
    meta[kv[1]] = v;
  }
  return { meta, body: m[2].trim() };
}

function setMeta(file, updates, remove = []) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n?[\s\S]*)$/);
  let lines = m[1].split(/\r?\n/).filter((l) => !remove.some((k) => l.startsWith(`${k}:`)));
  for (const [k, v] of Object.entries(updates)) {
    const i = lines.findIndex((l) => l.startsWith(`${k}:`));
    if (i >= 0) lines[i] = `${k}: ${v}`; else lines.push(`${k}: ${v}`);
  }
  fs.writeFileSync(file, `---\n${lines.join('\n')}\n---${m[2]}`);
}

// Buffer's required metadata per network (create_post).
function metadataFor(service, post, hasVideo) {
  const title = (post.meta.title || post.body.split('\n')[0]).replace(/[#*_]/g, '').slice(0, 90);
  switch (service) {
    case 'instagram': return { instagram: { type: post.meta.ig_type || (hasVideo ? 'reel' : 'post'), shouldShareToFeed: true } };
    case 'facebook': return { facebook: { type: post.meta.fb_type || (hasVideo ? 'reel' : 'post') } };
    case 'tiktok': return { tiktok: { title } };
    case 'youtube': return { youtube: { type: 'short', title, categoryId: post.meta.youtube_category || '22' } };
    default: return undefined;
  }
}

const NEEDS_MEDIA = new Set(['instagram', 'tiktok', 'youtube', 'pinterest']);
const MAX_LEN = { twitter: 280, threads: 500, bluesky: 300, mastodon: 500 };

async function cmdPlan(cfg) {
  const jobs = [];
  const waiting = [];
  const problems = [];
  const files = fs.existsSync(POSTS) ? fs.readdirSync(POSTS).filter((f) => f.endsWith('.md')).sort() : [];
  const now = Date.now();
  for (const f of files) {
    const file = path.join('content', 'posts', f);
    let post;
    try { post = parsePost(path.join(ROOT, file)); } catch (e) { problems.push({ file, error: e.message }); continue; }
    if (post.meta.status !== 'approved') continue;

    const date = new Date(post.meta.date);
    if (isNaN(date)) { problems.push({ file, error: `bad date "${post.meta.date}"` }); continue; }
    const media = [];
    try {
      for (const m of [].concat(post.meta.media || [])) {
        const local = m.startsWith('drive:') ? await ensureLocal(m.slice(6)) : m;
        const abs = path.join(ROOT, local);
        if (!fs.existsSync(abs)) throw new Error(`media not found: ${local}`);
        media.push({ path: local, name: path.basename(local).replace(/^[\w-]+__/, ''), size: fs.statSync(abs).size, kind: VIDEO.test(local) ? 'video' : 'image' });
      }
    } catch (e) { problems.push({ file, error: e.message }); continue; }
    const hasVideo = media.some((m) => m.kind === 'video');

    if (post.meta.visual && !media.length) { waiting.push({ file, reason: `needs media: ${post.meta.visual}` }); continue; }

    const sent = new Set([].concat(post.meta.buffer_done || []));
    for (const key of [].concat(post.meta.channels || [])) {
      if (sent.has(key)) continue; // already scheduled on an earlier, partial run
      const ch = cfg.channels?.[key];
      if (!ch?.channelId) { problems.push({ file, error: `channel "${key}" is not in autopilot.config.json (run /autopilot-setup or ask Claude to refresh Buffer channels)` }); continue; }
      if (NEEDS_MEDIA.has(ch.service) && !media.length) { waiting.push({ file, reason: `${key} needs an image or video` }); continue; }
      const limit = MAX_LEN[ch.service];
      if (limit && post.body.length > limit) { problems.push({ file, error: `${key}: ${post.body.length} chars, max ${limit}` }); continue; }
      const future = date.getTime() > now + 5 * 60_000;
      jobs.push({
        file,
        channel: key,
        channelId: ch.channelId,
        service: ch.service,
        text: post.body,
        mode: future ? 'customScheduled' : 'addToQueue',
        dueAt: future ? post.meta.date : undefined,
        metadata: metadataFor(ch.service, post, hasVideo),
        media,
      });
    }
  }
  console.log(JSON.stringify({ organizationId: cfg.buffer?.organizationId || null, jobs, waiting, problems }, null, 2));
}

function cmdMark(file, status, args) {
  const abs = path.resolve(ROOT, file);
  if (!fs.existsSync(abs)) throw new Error(`not found: ${file}`);
  const val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  if (status === 'scheduled') {
    const post = parsePost(abs);
    const ids = [...[].concat(post.meta.buffer_ids || []), ...String(val('--ids') || '').split(',').filter(Boolean)];
    const done = [...new Set([...[].concat(post.meta.buffer_done || []), ...String(val('--channels') || '').split(',').filter(Boolean)])];
    const all = [].concat(post.meta.channels || []);
    const complete = !done.length || all.every((c) => done.includes(c));
    setMeta(abs, {
      status: complete ? 'scheduled' : 'approved',
      scheduled_at: new Date().toISOString(),
      buffer_ids: `[${ids.join(', ')}]`,
      ...(done.length ? { buffer_done: `[${done.join(', ')}]` } : {}),
    }, ['error']);
  } else if (status === 'failed') {
    setMeta(abs, { status: 'failed', error: JSON.stringify(String(val('--error') || 'unknown').slice(0, 300)) });
  } else throw new Error('status must be scheduled or failed');
  console.log(`${file} -> ${status}`);
}

// Input: {"days":30,"channels":{"tiktok":{"impressions":123,"reach":100,"postCount":4,"followers":null}}}
function cmdSaveAnalytics(json) {
  const input = JSON.parse(json);
  const out = { fetched_at: new Date().toISOString(), source: 'buffer', days: input.days || 30, channels: {}, totals: { views: 0, followers: 0 } };
  let anyFollowers = false;
  for (const [key, m] of Object.entries(input.channels || {})) {
    const views = m.views ?? m.impressions ?? m.reach ?? null;
    const followers = m.followers ?? null;
    out.channels[key] = { views, views_metric: m.views != null ? 'views' : m.impressions != null ? 'impressions' : m.reach != null ? 'reach' : null, followers, all: Object.entries(m).map(([label, value]) => ({ label, value })) };
    out.totals.views += Number(views) || 0;
    if (followers != null) { anyFollowers = true; out.totals.followers += Number(followers) || 0; }
  }
  if (!anyFollowers) out.totals.followers = null;
  fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'reports', 'analytics.json'), JSON.stringify(out, null, 2) + '\n');
  console.log(`saved reports/analytics.json: views=${out.totals.views} followers=${out.totals.followers ?? '-'}`);
}

loadEnv();
const [cmd, a1, a2, ...rest] = process.argv.slice(2);
try {
  const cfgFile = path.join(ROOT, 'autopilot.config.json');
  if (!fs.existsSync(cfgFile)) throw new Error('autopilot.config.json not found. Run this from the workspace folder.');
  const cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'));
  if (cmd === 'plan') await cmdPlan(cfg);
  else if (cmd === 'mark') cmdMark(a1, a2, rest);
  else if (cmd === 'save-analytics') cmdSaveAnalytics(a1);
  else console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 13).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
} catch (e) {
  console.error(`ERROR: ${e.message}`);
  process.exit(1);
}
