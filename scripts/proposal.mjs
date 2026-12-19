#!/usr/bin/env node
// Content Autopilot — monthly proposal for the client. No dependencies, Node 18+.
//
//   node .autopilot/proposal.mjs 2027-01 [--ws clients/<slug>]
//
// Writes proposals/2027-01.html (calendar + every post, numbered) and
// proposals/2027-01.txt (short WhatsApp-ready summary). Post numbers follow
// date order, so the client can answer "ubah no. 5".

import './ws.mjs';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const month = process.argv[2];
if (!/^\d{4}-\d{2}$/.test(month || '')) { console.error('Usage: node .autopilot/proposal.mjs YYYY-MM'); process.exit(1); }

function parsePost(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return null;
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

const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'autopilot.config.json'), 'utf8'));
const name = cfg.business || path.basename(ROOT);
let driveNames = {};
try { for (const f of JSON.parse(fs.readFileSync(path.join(ROOT, 'media', 'drive-index.json'), 'utf8')).files) driveNames[f.id] = (f.folder ? f.folder + '/' : '') + f.name; } catch {}

const dir = path.join(ROOT, 'content', 'posts');
const posts = (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
  .filter((f) => f.endsWith('.md'))
  .map((f) => ({ f, p: parsePost(path.join(dir, f)) }))
  .filter(({ p }) => p && p.meta.status !== 'example' && String(p.meta.date || '').startsWith(month))
  .map(({ f, p }) => ({ file: f, date: new Date(p.meta.date), raw: p.meta.date, ...p }))
  .sort((a, b) => a.date - b.date)
  .map((p, i) => ({ ...p, no: i + 1 }));

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const [Y, M] = month.split('-').map(Number);
const title = `${BULAN[M - 1]} ${Y}`;
// Dates as written in the post (client's local time), not the server's timezone.
const ymd = (raw) => String(raw).slice(0, 10);
const hm = (raw) => String(raw).slice(11, 16);
const dayName = (raw) => HARI[new Date(`${ymd(raw)}T12:00:00Z`).getUTCDay()];
const media = (p) => [].concat(p.meta.media || []).map((m) => m.startsWith('drive:') ? (driveNames[m.slice(6)] || 'Google Drive') : path.basename(m));
const needs = (p) => p.meta.visual && !media(p).length;

const channels = {};
for (const p of posts) for (const c of [].concat(p.meta.channels || [])) channels[c] = (channels[c] || 0) + 1;
const waiting = posts.filter(needs);

// Calendar grid, weeks starting Monday.
const first = new Date(Date.UTC(Y, M - 1, 1));
const days = new Date(Date.UTC(Y, M, 0)).getUTCDate();
const lead = (first.getUTCDay() + 6) % 7;
const cells = [];
for (let i = 0; i < lead; i++) cells.push('<div class="c off"></div>');
for (let d = 1; d <= days; d++) {
  const key = `${month}-${String(d).padStart(2, '0')}`;
  const items = posts.filter((p) => ymd(p.raw) === key);
  cells.push(`<div class="c${items.length ? ' has' : ''}"><span class="d">${d}</span>${items.map((p) => `<a href="#p${p.no}" class="chip${needs(p) ? ' warn' : ''}">${p.no}</a>`).join('')}</div>`);
}

const cards = posts.map((p) => `
<article id="p${p.no}" class="post">
  <div class="meta"><span class="no${needs(p) ? ' warn' : ''}">${p.no}</span><div><b>${dayName(p.raw)}, ${Number(ymd(p.raw).slice(8))} ${BULAN[M - 1]} · ${hm(p.raw)}</b>
  <div class="sub">${esc([].concat(p.meta.channels || []).join(' · '))}${p.meta.pillar ? ` · ${esc(p.meta.pillar)}` : ''}</div></div></div>
  <div class="cap">${esc(p.body)}</div>
  <div class="media${needs(p) ? ' warn' : ''}">${needs(p) ? `Perlukan media: ${esc(p.meta.visual)}` : media(p).length ? `Media: ${esc(media(p).join(', '))}` : 'Teks sahaja'}</div>
</article>`).join('');

const html = `<!DOCTYPE html>
<html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Proposal konten ${esc(name)} ${title}</title>
<meta name="claude:search" content="Proposal konten media sosial bulanan untuk semakan klien: kalendar sebulan dengan nombor post, dan setiap caption penuh dengan tarikh, platform dan media. Klien membalas nombor post yang perlu diubah atau OK untuk semua.">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#07130d);--ink:light-dark(#0b0b10,#e9f5ee);--muted:light-dark(#4b5563,#a7b8ae);--line:light-dark(#e3e8e5,#1d3328);--mist:light-dark(#eafaf2,#0d2018);--green:#00a862;--deep:light-dark(#006b3f,#5fe0a4);--warn:light-dark(#b45309,#fbbf24)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Inter,system-ui,sans-serif;overflow-x:clip}
.wrap{max-width:1100px;margin:0 auto;padding:0 18px}
h1,h2{font-family:"Space Grotesk",Inter,sans-serif;font-weight:600;line-height:1.1;margin:0}
h1{font-size:clamp(30px,5vw,46px)} h2{font-size:24px;margin:0 0 14px}
header.wrap{padding:36px 18px 20px}
.lede{color:var(--muted);margin:10px 0 0;max-width:68ch}
.band{background:var(--green);color:#fff;padding:22px 0}
.band .wrap{display:flex;flex-wrap:wrap;gap:28px}
.band b{font-family:"Space Grotesk",sans-serif;font-size:34px;display:block;line-height:1}
.band span{font-size:14px}
section{padding:34px 0;border-top:1px solid var(--line)}
.cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
.h{font-size:12px;color:var(--muted);text-align:center}
.c{min-height:64px;border:1px solid var(--line);border-radius:8px;padding:4px;display:flex;flex-wrap:wrap;gap:3px;align-content:flex-start}
.c.off{border:0}.c.has{background:var(--mist)}
.d{width:100%;font-size:12px;color:var(--muted)}
.chip{display:inline-grid;place-items:center;min-width:26px;height:26px;border-radius:99px;background:var(--green);color:#fff;font-size:13px;font-weight:600;text-decoration:none}
.chip.warn{background:var(--warn)}
.post{border-bottom:1px solid var(--line);padding:20px 0}
.meta{display:flex;gap:14px;align-items:center;margin-bottom:10px}
.no{flex:none;width:40px;height:40px;border-radius:50%;background:var(--green);color:#fff;display:grid;place-items:center;font-weight:600;font-family:"Space Grotesk",sans-serif;font-size:18px}
.no.warn{background:var(--warn)}
.sub{color:var(--muted);font-size:14px}
.cap{white-space:pre-wrap;background:var(--mist);border-radius:10px;padding:14px 16px;max-width:70ch}
.media{font-size:14px;color:var(--muted);margin-top:8px}.media.warn{color:var(--warn);font-weight:500}
.how{background:var(--mist);border-radius:12px;padding:16px 18px;max-width:70ch}
.how p{margin:0 0 6px}
@media(max-width:600px){.c{min-height:48px}.chip{min-width:22px;height:22px;font-size:12px}}
</style></head><body>
<header class="wrap"><h1>${esc(name)}: konten ${esc(title)}</h1>
<p class="lede">Semua post untuk bulan ini, untuk semakan anda sebelum dijadualkan. Tiada apa yang akan disiarkan sebelum anda setuju.</p></header>
<div class="band"><div class="wrap">
  <div><b>${posts.length}</b><span>post</span></div>
  ${Object.entries(channels).map(([c, n]) => `<div><b>${n}</b><span>${esc(c)}</span></div>`).join('')}
  ${waiting.length ? `<div><b>${waiting.length}</b><span>perlukan media</span></div>` : ''}
</div></div>
<section><div class="wrap">
  <div class="how"><p><b>Cara memberi maklum balas</b></p><p>Balas <b>"OK semua"</b> jika semuanya sesuai, atau sebut nombor post dan apa yang perlu diubah, contohnya <i>"No. 5: tukar harga kepada RM39"</i>.</p>${waiting.length ? `<p>Post bertanda jingga perlukan gambar atau video. Sila masukkan ke folder Google Drive anda.</p>` : ''}</div>
</div></section>
<section><div class="wrap"><h2>Kalendar</h2>
<div class="cal">${['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd'].map((d) => `<div class="h">${d}</div>`).join('')}${cells.join('')}</div>
</div></section>
<section><div class="wrap"><h2>Semua post</h2>${cards || '<p>Tiada post untuk bulan ini.</p>'}</div></section>
</body></html>`;

const outDir = path.join(ROOT, 'proposals');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, `${month}.html`), html);

const txt = [
  `*${name}: konten ${title}*`,
  `${posts.length} post · ${Object.entries(channels).map(([c, n]) => `${c} ${n}`).join(' · ')}`,
  '',
  ...posts.map((p) => `${p.no}. ${dayName(p.raw).slice(0, 3)} ${Number(ymd(p.raw).slice(8))}/${M} ${hm(p.raw)} (${[].concat(p.meta.channels || []).join(', ')}): ${p.body.split('\n').find((l) => l.trim()) || ''}${needs(p) ? ' [perlukan media]' : ''}`),
  '',
  'Balas "OK semua", atau nombor post + pembetulan.',
].join('\n');
fs.writeFileSync(path.join(outDir, `${month}.txt`), txt + '\n');

console.log(`proposals/${month}.html  (${posts.length} posts, ${waiting.length} need media)`);
console.log(`proposals/${month}.txt   (WhatsApp summary)`);
for (const p of posts) console.log(`  ${String(p.no).padStart(2)}  ${p.file}`);
