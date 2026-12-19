#!/usr/bin/env node
// Content Autopilot — Postiz publisher. No dependencies, Node 18+.
//
// Usage (run from the workspace folder):
//   node .autopilot/postiz.mjs check                 Test the API key and list connected channels
//   node .autopilot/postiz.mjs channels --write      Save connected channels into autopilot.config.json
//   node .autopilot/postiz.mjs publish               Schedule every post with status: approved
//   node .autopilot/postiz.mjs publish <file.md>     Schedule one post (must be approved)
//   node .autopilot/postiz.mjs publish --dry-run     Show what would be sent, send nothing
//   node .autopilot/postiz.mjs status                Count posts by status
//   node .autopilot/postiz.mjs analytics [--days 30] Pull views & followers per channel -> reports/analytics.json
//
// API key: POSTIZ_API_KEY in .env (or the environment).
// Base URL: postiz.baseUrl in autopilot.config.json (default https://api.postiz.com).
// Self-hosted Postiz: use your backend URL, e.g. https://postiz.yourdomain.com/api

import './ws.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { ensureLocal } from './drive.mjs';

const ROOT = process.cwd();
const CONFIG_FILE = path.join(ROOT, 'autopilot.config.json');
const POSTS_DIR = path.join(ROOT, 'content', 'posts');

// ---------- helpers ----------
function die(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

function loadEnv() {
  const envFile = path.join(ROOT, '.env');
  if (!fs.existsSync(envFile)) return;
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

function loadConfig() {
  if (!fs.existsSync(CONFIG_FILE)) die('autopilot.config.json not found. Run this from the workspace folder.');
  return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
}

function saveConfig(cfg) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2) + '\n');
}

function api(cfg) {
  const key = process.env.POSTIZ_API_KEY || '';
  const base = (cfg.postiz?.baseUrl || 'https://api.postiz.com').replace(/\/+$/, '');
  // Cloud sessions may inject the key through the network proxy: a placeholder is fine there.
  const auth = key || 'injected-by-proxy';
  return async (method, route, body, isForm = false) => {
    const headers = { Authorization: auth };
    if (body && !isForm) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${base}/public/v1${route}`, {
      method,
      headers,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    if (!res.ok) {
      const hint = res.status === 401 ? ' (check POSTIZ_API_KEY in .env)' : '';
      throw new Error(`${method} ${route} -> ${res.status}${hint}: ${typeof data === 'string' ? data : JSON.stringify(data)}`);
    }
    return data;
  };
}

// Minimal front matter: "key: value" lines and inline lists "[a, b]".
function parsePost(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`${path.basename(file)}: missing --- front matter ---`);
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith('[') && v.endsWith(']')) {
      v = v.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    } else {
      v = v.replace(/^["']|["']$/g, '');
    }
    meta[kv[1]] = v;
  }
  return { meta, body: m[2].trim(), rawMeta: m[1] };
}

function setMeta(file, updates) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n?[\s\S]*)$/);
  let lines = m[1].split(/\r?\n/);
  for (const [k, v] of Object.entries(updates)) {
    const i = lines.findIndex((l) => l.startsWith(`${k}:`));
    const line = `${k}: ${v}`;
    if (i >= 0) lines[i] = line; else lines.push(line);
  }
  fs.writeFileSync(file, `---\n${lines.join('\n')}\n---${m[2]}`);
}

// Per-platform settings Postiz requires. Override any of them in
// autopilot.config.json -> channels.<name>.settings
function defaultSettings(identifier, post) {
  const firstLine = post.body.split('\n')[0].replace(/[#*_]/g, '').slice(0, 90);
  switch (identifier) {
    case 'instagram':
    case 'instagram-standalone':
      return { post_type: 'post' };
    case 'facebook':
      return { post_type: 'post' };
    case 'tiktok':
    case 'tiktok-business':
      return {
        title: post.meta.title || firstLine,
        privacy_level: 'PUBLIC_TO_EVERYONE',
        duet: false,
        stitch: false,
        comment: true,
        autoAddMusic: 'no',
        brand_content_toggle: false,
        brand_organic_toggle: false,
        content_posting_method: 'DIRECT_POST',
      };
    case 'youtube':
      return { title: post.meta.title || firstLine, type: 'public' };
    default:
      return {};
  }
}

async function uploadMedia(call, relPath) {
  const abs = path.resolve(ROOT, relPath);
  if (!fs.existsSync(abs)) throw new Error(`media not found: ${relPath}`);
  const form = new FormData();
  form.append('file', new Blob([fs.readFileSync(abs)]), path.basename(abs));
  const res = await call('POST', '/upload', form, true);
  return { id: res.id, path: res.path };
}

function listPostFiles() {
  if (!fs.existsSync(POSTS_DIR)) return [];
  return fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith('.md')).sort().map((f) => path.join(POSTS_DIR, f));
}

// ---------- commands ----------
async function cmdCheck(cfg) {
  const call = api(cfg);
  const list = await call('GET', '/integrations');
  if (!list.length) {
    console.log('API key OK, but no channels are connected yet. Connect them in the Postiz dashboard.');
    return list;
  }
  console.log('API key OK. Connected channels:');
  for (const i of list) {
    const flag = i.disabled ? ' [DISABLED]' : i.reconnectSuggested ? ' [RECONNECT IN POSTIZ]' : '';
    console.log(`  - ${i.identifier.padEnd(20)} ${i.name}  (id: ${i.id})${flag}`);
  }
  return list;
}

async function cmdChannels(cfg, write) {
  const list = await cmdCheck(cfg);
  if (!write) return;
  cfg.channels = cfg.channels || {};
  for (const i of list.filter((x) => !x.disabled)) {
    // Channel key = platform name; a second account on the same platform gets a suffix.
    let key = i.identifier;
    let n = 2;
    while (cfg.channels[key] && cfg.channels[key].integrationId !== i.id) key = `${i.identifier}-${n++}`;
    cfg.channels[key] = {
      integrationId: i.id,
      identifier: i.identifier,
      name: i.name,
      settings: cfg.channels[key]?.settings || {},
    };
  }
  saveConfig(cfg);
  console.log(`\nSaved ${Object.keys(cfg.channels).length} channel(s) to autopilot.config.json`);
}

async function publishOne(cfg, call, file, dryRun) {
  const post = parsePost(file);
  const name = path.basename(file);
  if (post.meta.status !== 'approved') {
    console.log(`skip  ${name} (status: ${post.meta.status || 'none'})`);
    return 'skipped';
  }
  if (!post.meta.date) throw new Error(`${name}: missing date`);
  const date = new Date(post.meta.date);
  if (isNaN(date)) throw new Error(`${name}: bad date "${post.meta.date}" (use 2027-01-05T09:00:00+08:00)`);
  const past = date.getTime() < Date.now() + 60_000;

  const channelKeys = [].concat(post.meta.channels || []);
  if (!channelKeys.length) throw new Error(`${name}: no channels`);
  if (post.meta.visual && ![].concat(post.meta.media || []).length) {
    // Not an error: it stays approved and goes out once media is attached.
    console.log(`wait  ${name} (needs media: ${post.meta.visual})`);
    return 'waiting';
  }

  const media = [];
  for (const m of [].concat(post.meta.media || [])) {
    if (dryRun) { media.push({ id: 'dry-run', path: m }); continue; }
    // drive:<fileId> = a file from the client's Google Drive media bank
    const local = m.startsWith('drive:') ? await ensureLocal(m.slice(6)) : m;
    media.push(await uploadMedia(call, local));
  }

  const posts = channelKeys.map((key) => {
    const ch = cfg.channels?.[key];
    if (!ch?.integrationId) throw new Error(`${name}: channel "${key}" is not in autopilot.config.json (run: channels --write)`);
    return {
      integration: { id: ch.integrationId },
      value: [{ content: post.body, image: media }],
      settings: { __type: ch.identifier, ...defaultSettings(ch.identifier, post), ...(ch.settings || {}) },
    };
  });

  const body = {
    type: past ? 'now' : 'schedule',
    date: (past ? new Date() : date).toISOString(),
    shortLink: false,
    tags: [],
    posts,
  };

  if (dryRun) {
    console.log(`DRY   ${name}\n${JSON.stringify(body, null, 2)}`);
    return 'dry';
  }
  const res = await call('POST', '/posts', body);
  const ids = Array.isArray(res) ? res.map((r) => r.postId).filter(Boolean) : [];
  setMeta(file, { status: 'scheduled', scheduled_at: new Date().toISOString(), ...(ids.length ? { postiz_ids: `[${ids.join(', ')}]` } : {}) });
  console.log(`ok    ${name} -> ${body.type === 'now' ? 'posting now' : 'scheduled ' + post.meta.date} on ${channelKeys.join(', ')}`);
  return 'ok';
}

async function cmdPublish(cfg, args) {
  const dryRun = args.includes('--dry-run');
  const target = args.find((a) => !a.startsWith('--'));
  const files = target ? [path.resolve(ROOT, target)] : listPostFiles();
  const call = api(cfg);
  const tally = { ok: 0, skipped: 0, waiting: 0, failed: 0, dry: 0 };
  for (const f of files) {
    try {
      tally[await publishOne(cfg, call, f, dryRun)]++;
    } catch (e) {
      tally.failed++;
      console.log(`FAIL  ${path.basename(f)}: ${e.message}`);
      if (!dryRun && fs.existsSync(f)) setMeta(f, { status: 'failed', error: JSON.stringify(e.message.slice(0, 300)) });
    }
  }
  console.log(`\nDone. scheduled=${tally.ok} skipped=${tally.skipped} waiting_for_media=${tally.waiting} failed=${tally.failed}${dryRun ? ` dry=${tally.dry}` : ''}`);
  if (tally.failed) process.exitCode = 2;
}

// Postiz returns different metric names per platform. Pick one "views" and one
// "followers" metric per channel so nothing is counted twice.
const VIEW_LABELS = ['views', 'media views', 'impressions', 'page impressions', 'page views'];
const FOLLOWER_LABELS = ['followers', 'follower count', 'page followers', 'subscribers gained', 'organic followers'];

function metricValue(m) {
  const pts = (m.data || []).map((d) => Number(d.total) || 0);
  // 'latest' metrics are levels (total followers): growth = last - first.
  if (m.aggregation === 'latest') return pts.length > 1 ? pts[pts.length - 1] - pts[0] : 0;
  if (m.total !== undefined && m.total !== null && m.total !== '') return Number(m.total) || 0;
  if (m.aggregation === 'average') return Math.round(pts.reduce((a, b) => a + b, 0) / (pts.length || 1));
  return pts.reduce((a, b) => a + b, 0);
}

function pick(metrics, labels) {
  for (const want of labels) {
    const m = metrics.find((x) => String(x.label).toLowerCase() === want);
    if (m) return { label: m.label, value: metricValue(m) };
  }
  return null;
}

async function cmdAnalytics(cfg, args) {
  const i = args.indexOf('--days');
  const days = i >= 0 ? Number(args[i + 1]) || 30 : 30;
  const call = api(cfg);
  const out = { fetched_at: new Date().toISOString(), days, channels: {}, totals: { views: 0, followers: 0 } };
  for (const [key, ch] of Object.entries(cfg.channels || {})) {
    try {
      const metrics = await call('GET', `/analytics/${encodeURIComponent(ch.integrationId)}?date=${days}`);
      const views = pick(metrics || [], VIEW_LABELS);
      const followers = pick(metrics || [], FOLLOWER_LABELS);
      out.channels[key] = {
        views: views?.value ?? null,
        views_metric: views?.label ?? null,
        followers: followers?.value ?? null,
        followers_metric: followers?.label ?? null,
        all: (metrics || []).map((m) => ({ label: m.label, value: metricValue(m) })),
      };
      out.totals.views += views?.value || 0;
      out.totals.followers += followers?.value || 0;
      console.log(`  ${key.padEnd(20)} views=${views?.value ?? '-'}  followers=${followers?.value ?? '-'}`);
    } catch (e) {
      out.channels[key] = { error: e.message.slice(0, 200) };
      console.log(`  ${key.padEnd(20)} ERROR ${e.message.slice(0, 120)}`);
    }
  }
  fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'reports', 'analytics.json'), JSON.stringify(out, null, 2) + '\n');
  console.log(`\nLast ${days} days: views=${out.totals.views} followers=${out.totals.followers >= 0 ? '+' : ''}${out.totals.followers} -> reports/analytics.json`);
}

function cmdStatus() {
  const counts = {};
  for (const f of listPostFiles()) {
    const s = parsePost(f).meta.status || 'none';
    counts[s] = (counts[s] || 0) + 1;
  }
  console.log(Object.keys(counts).length ? counts : 'No posts yet.');
}

// ---------- main ----------
loadEnv();
const [cmd, ...args] = process.argv.slice(2);
const cfg = cmd === 'status' ? null : loadConfig();
try {
  if (cmd === 'check') await cmdCheck(cfg);
  else if (cmd === 'channels') await cmdChannels(cfg, args.includes('--write'));
  else if (cmd === 'publish') await cmdPublish(cfg, args);
  else if (cmd === 'status') cmdStatus();
  else if (cmd === 'analytics') await cmdAnalytics(cfg, args);
  else {
    console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 14).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  }
} catch (e) {
  die(e.message);
}
