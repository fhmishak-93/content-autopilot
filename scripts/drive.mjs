#!/usr/bin/env node
// Content Autopilot — Google Drive media bank. No dependencies, Node 18+.
//
//   node .autopilot/drive.mjs index          List every image/video in the Drive folder(s) -> media/drive-index.json
//   node .autopilot/drive.mjs pull <id>      Download one file to media/drive/
//
// Folders: media.driveFolders in autopilot.config.json (Drive folder links).
// Each folder must be shared "Anyone with the link - Viewer".
// Key: GOOGLE_API_KEY in .env (Google Cloud API key with the Drive API enabled).
// Posts use a Drive file as   media: [drive:<fileId>]   - it is downloaded at publish time.

import './ws.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const API = (process.env.DRIVE_API_BASE || 'https://www.googleapis.com').replace(/\/+$/, '') + '/drive/v3';
const INDEX = path.join(ROOT, 'media', 'drive-index.json');
const CACHE = path.join(ROOT, 'media', 'drive');

function loadEnv() {
  const f = path.join(ROOT, '.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

// The key goes in a header, so a cloud session's network secret for
// www.googleapis.com (header x-goog-api-key) works without a .env.
const headers = () => ({ 'x-goog-api-key': process.env.GOOGLE_API_KEY || 'injected-by-proxy' });

export function folderId(link) {
  const s = String(link).trim();
  const m = s.match(/\/folders\/([\w-]+)/) || s.match(/[?&]id=([\w-]+)/);
  if (m) return m[1];
  if (/^[\w-]{10,}$/.test(s)) return s;
  throw new Error(`not a Drive folder link: ${s}`);
}

async function gget(url) {
  const res = await fetch(url, { headers: headers() });
  if (!res.ok) {
    const body = (await res.text()).slice(0, 300);
    const hint = res.status === 403 || res.status === 400
      ? ' (check GOOGLE_API_KEY, that the Drive API is enabled, and that the folder is shared "Anyone with the link")'
      : res.status === 404 ? ' (folder not found, or not shared "Anyone with the link")' : '';
    throw new Error(`Drive ${res.status}${hint}: ${body}`);
  }
  return res;
}

async function listFolder(id, prefix, out, depth = 0) {
  let pageToken = '';
  do {
    const q = encodeURIComponent(`'${id}' in parents and trashed = false`);
    const fields = encodeURIComponent('nextPageToken, files(id, name, mimeType, size, modifiedTime, description, webViewLink, imageMediaMetadata(width,height), videoMediaMetadata(durationMillis))');
    const url = `${API}/files?q=${q}&fields=${fields}&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true${pageToken ? `&pageToken=${pageToken}` : ''}`;
    const data = await (await gget(url)).json();
    for (const f of data.files || []) {
      if (f.mimeType === 'application/vnd.google-apps.folder') {
        if (depth < 5) await listFolder(f.id, `${prefix}${f.name}/`, out, depth + 1);
      } else if (/^(image|video)\//.test(f.mimeType)) {
        out.push({
          id: f.id,
          name: f.name,
          folder: prefix.replace(/\/$/, ''),
          type: f.mimeType.split('/')[0],
          mimeType: f.mimeType,
          size: Number(f.size) || null,
          modified: f.modifiedTime,
          description: f.description || '',
          dims: f.imageMediaMetadata ? `${f.imageMediaMetadata.width}x${f.imageMediaMetadata.height}` : undefined,
          seconds: f.videoMediaMetadata ? Math.round(f.videoMediaMetadata.durationMillis / 1000) : undefined,
          link: f.webViewLink,
        });
      }
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken);
}

// Which posts already use which Drive file.
function usage() {
  const used = {};
  const dir = path.join(ROOT, 'content', 'posts');
  if (!fs.existsSync(dir)) return used;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md'))) {
    const head = fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n---/)[0];
    for (const m of head.matchAll(/drive:([\w-]+)/g)) (used[m[1]] ||= []).push(f);
  }
  return used;
}

export function readIndex() {
  try { return JSON.parse(fs.readFileSync(INDEX, 'utf8')); } catch { return null; }
}

async function cmdIndex(cfg) {
  const folders = [].concat(cfg.media?.driveFolders || []);
  if (!folders.length) throw new Error('no Drive folder: add media.driveFolders to autopilot.config.json');
  const prev = new Set((readIndex()?.files || []).map((f) => f.id));
  const files = [];
  for (const link of folders) await listFolder(folderId(link), '', files);
  const used = usage();
  for (const f of files) f.usedBy = used[f.id] || [];
  files.sort((a, b) => (a.folder + a.name).localeCompare(b.folder + b.name));
  fs.mkdirSync(path.dirname(INDEX), { recursive: true });
  fs.writeFileSync(INDEX, JSON.stringify({ updated: new Date().toISOString(), folders, files }, null, 2) + '\n');

  const unused = files.filter((f) => !f.usedBy.length);
  const fresh = files.filter((f) => !prev.has(f.id));
  console.log(`${files.length} media in Drive (${files.filter((f) => f.type === 'image').length} images, ${files.filter((f) => f.type === 'video').length} videos). Unused: ${unused.length}. New since last sync: ${fresh.length}.`);
  for (const f of unused.slice(0, 50)) {
    console.log(`  drive:${f.id}  ${f.type.padEnd(5)} ${f.folder ? f.folder + '/' : ''}${f.name}${f.description ? '  — ' + f.description.slice(0, 60) : ''}`);
  }
  if (unused.length > 50) console.log(`  ... and ${unused.length - 50} more in media/drive-index.json`);
}

// Download a Drive file once; returns its local path (relative to the workspace).
export async function ensureLocal(id) {
  const meta = (readIndex()?.files || []).find((f) => f.id === id);
  fs.mkdirSync(CACHE, { recursive: true });
  const existing = fs.readdirSync(CACHE).find((n) => n.startsWith(`${id}__`));
  if (existing) return path.join('media', 'drive', existing);
  let name = meta?.name;
  if (!name) name = (await (await gget(`${API}/files/${id}?fields=name&supportsAllDrives=true`)).json()).name || id;
  const safe = `${id}__${name.replace(/[^\w.\-]+/g, '_')}`;
  const tmp = path.join(CACHE, `${safe}.part`);
  const res = await gget(`${API}/files/${id}?alt=media&supportsAllDrives=true`);
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tmp));
  fs.renameSync(tmp, path.join(CACHE, safe));
  return path.join('media', 'drive', safe);
}

async function main() {
  loadEnv();
  const [cmd, arg] = process.argv.slice(2);
  const cfgFile = path.join(ROOT, 'autopilot.config.json');
  if (!fs.existsSync(cfgFile)) throw new Error('autopilot.config.json not found. Run this from the workspace folder.');
  const cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'));
  if (cmd === 'index') await cmdIndex(cfg);
  else if (cmd === 'pull' && arg) console.log(await ensureLocal(arg.replace(/^drive:/, '')));
  else console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 12).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => { console.error(`ERROR: ${e.message}`); process.exit(1); });
}
