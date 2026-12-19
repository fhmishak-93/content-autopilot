#!/usr/bin/env node
// Content Autopilot — dashboard. No dependencies, Node 18+.
//
//   node .autopilot/dashboard.mjs [folder] [--note "text"] [--out file.html]
//
// Scans [folder] and its sub-folders for workspaces (folders with
// autopilot.config.json) and writes dashboard.html into [folder].
// Without [folder]: from inside a workspace, it uses the parent folder when
// that holds several workspaces (agency view), else this workspace alone.

import fs from 'node:fs';
import path from 'node:path';

const DAY = 86_400_000;
const isWs = (d) => fs.existsSync(path.join(d, 'autopilot.config.json'));

function pickRoot(arg) {
  if (arg) return path.resolve(arg);
  const cwd = process.cwd();
  if (!isWs(cwd)) return cwd;
  const parent = path.dirname(cwd);
  const siblings = fs.readdirSync(parent, { withFileTypes: true })
    .filter((e) => e.isDirectory() && isWs(path.join(parent, e.name)));
  return siblings.length > 1 ? parent : cwd;
}

function findWorkspaces(root) {
  const found = isWs(root) ? [root] : [];
  for (const e of fs.readdirSync(root, { withFileTypes: true })) {
    const d = path.join(root, e.name);
    if (e.isDirectory() && !e.name.startsWith('.') && isWs(d)) found.push(d);
  }
  return found;
}

function parseFront(file) {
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

function readWorkspace(dir, now) {
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(path.join(dir, 'autopilot.config.json'), 'utf8')); } catch {}
  const name = cfg.business || path.basename(dir);
  const postsDir = path.join(dir, 'content', 'posts');
  const posts = [];
  if (fs.existsSync(postsDir)) {
    for (const f of fs.readdirSync(postsDir).filter((x) => x.endsWith('.md'))) {
      const p = parseFront(path.join(postsDir, f));
      if (!p || !p.meta.status || p.meta.status === 'example') continue;
      const date = new Date(p.meta.date);
      posts.push({
        client: name,
        file: f,
        status: p.meta.status,
        date: isNaN(date) ? null : date,
        channels: [].concat(p.meta.channels || []),
        hook: p.body.split('\n').find((l) => l.trim()) || '',
        error: p.meta.error || '',
        needsMedia: !!p.meta.visual && ![].concat(p.meta.media || []).length,
      });
    }
  }

  // Last weekly run: newest reports/weekly-*.md, else the scheduler log.
  let lastRun = null;
  const rep = path.join(dir, 'reports');
  if (fs.existsSync(rep)) {
    for (const f of fs.readdirSync(rep).filter((x) => /^weekly-.*\.md$/.test(x))) {
      const t = fs.statSync(path.join(rep, f)).mtime;
      if (!lastRun || t > lastRun) lastRun = t;
    }
  }
  const log = path.join(dir, '.autopilot', 'weekly.log');
  if (!lastRun && fs.existsSync(log)) lastRun = fs.statSync(log).mtime;

  let brandFilled = false;
  try {
    const b = fs.readFileSync(path.join(dir, 'brand.md'), 'utf8');
    brandFilled = /-[ \t]*Name:[ \t]*\S/.test(b);
  } catch {}
  const channels = Object.keys(cfg.channels || {});

  // Google Drive media bank (drive.mjs index).
  let bank = null;
  try {
    const idx = JSON.parse(fs.readFileSync(path.join(dir, 'media', 'drive-index.json'), 'utf8'));
    bank = { total: idx.files.length, unused: idx.files.filter((f) => !(f.usedBy || []).length).length };
  } catch {}
  const hasDrive = [].concat(cfg.media?.driveFolders || []).length > 0;

  // Views & followers pulled by `postiz.mjs analytics` (weekly run).
  let analytics = null;
  try { analytics = JSON.parse(fs.readFileSync(path.join(dir, 'reports', 'analytics.json'), 'utf8')); } catch {}

  const weekStart = startOfWeek(now);
  const in7 = new Date(now.getTime() + 7 * DAY);
  const c = (s) => posts.filter((p) => p.status === s);
  const stats = {
    thisWeek: posts.filter((p) => p.date && p.date >= weekStart && p.date < new Date(weekStart.getTime() + 7 * DAY)).length,
    draft: c('draft').length,
    approved: c('approved').length,
    upcoming: posts.filter((p) => p.status === 'scheduled' && p.date && p.date >= now).length,
    next7: posts.filter((p) => ['scheduled', 'approved', 'draft'].includes(p.status) && p.date && p.date >= now && p.date < in7).length,
    failed: c('failed').length,
  };

  // Health: what the owner should look at first.
  const issues = [];
  let level = 'ok';
  const flag = (lvl, msg) => {
    issues.push({ lvl, msg });
    if (lvl === 'bad' || level === 'ok') level = lvl;
  };
  if (!brandFilled || !channels.length) flag('bad', 'Setup belum lengkap (jalankan /autopilot-setup)');
  if (stats.failed) flag('bad', `${stats.failed} post gagal`);
  if (lastRun && now - lastRun > 8 * DAY) flag('bad', `Larian mingguan terakhir ${Math.floor((now - lastRun) / DAY)} hari lepas`);
  if (!lastRun && brandFilled) flag('warn', 'Larian mingguan belum pernah jalan');
  const urgentDrafts = posts.filter((p) => p.status === 'draft' && p.date && p.date - now < 2 * DAY && p.date >= now).length;
  if (urgentDrafts) flag('warn', `${urgentDrafts} draf keluar dalam 48 jam tapi belum approve`);
  else if (stats.draft) flag('warn', `${stats.draft} draf menunggu approval`);
  if (stats.approved) flag('warn', `${stats.approved} approved tapi belum dihantar (/content-publish)`);
  if (brandFilled && channels.length && !stats.next7) flag('warn', 'Tiada post untuk 7 hari akan datang');
  const waitMedia = posts.filter((p) => p.needsMedia && ['draft', 'approved', 'failed'].includes(p.status) && (!p.date || p.date >= now)).length;
  if (waitMedia) flag("warn", `${waitMedia} post menunggu media`);
  if (hasDrive && bank && !bank.unused) flag('warn', 'Media bank Drive kosong (semua dah diguna)');
  const aErr = Object.entries(analytics?.channels || {}).filter(([, v]) => v.error).map(([k]) => k);
  if (aErr.length) flag('warn', `Analitik gagal: ${aErr.join(', ')}`);

  return { dir, name, cfg, channels, posts, stats, lastRun, level, issues, analytics, bank, hasDrive };
}

function startOfWeek(d) {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const DAYS = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
const fmtDay = (d) => `${DAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
const fmtTime = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const ago = (d, now) => {
  if (!d) return 'belum pernah';
  const days = Math.floor((now - d) / DAY);
  return days <= 0 ? 'hari ini' : days === 1 ? 'semalam' : `${days} hari lepas`;
};
const STATUS = { draft: 'Draf', approved: 'Approved', scheduled: 'Dijadual', failed: 'Gagal', posted: 'Dah keluar' };
const num = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('en-US'));
const signed = (n) => (n === null || n === undefined ? '—' : (n > 0 ? '+' : '') + num(n));
const LEVEL = { ok: 'Lancar', warn: 'Perlu tindakan', bad: 'Masalah' };

function render(root, list, now, note) {
  const tot = (k) => list.reduce((a, w) => a + w.stats[k], 0);
  const withA = list.filter((w) => w.analytics);
  const aTot = (k) => { const v = withA.map((w) => w.analytics.totals?.[k]).filter((x) => x !== null && x !== undefined); return v.length ? v.reduce((a, b) => a + Number(b), 0) : null; };
  const aDays = withA[0]?.analytics.days || 30;
  const perChannel = (w, k) => Object.entries(w.analytics?.channels || {})
    .filter(([, v]) => v[k] !== null && v[k] !== undefined)
    .map(([c, v]) => `${c}: ${k === 'followers' ? signed(v[k]) : num(v[k])}`).join(' · ');
  const order = { bad: 0, warn: 1, ok: 2 };
  list.sort((a, b) => order[a.level] - order[b.level] || a.name.localeCompare(b.name));
  const multi = list.length > 1;

  const rows = list.map((w) => `
    <tr>
      <td><span class="dot ${w.level}" title="${LEVEL[w.level]}"></span><strong>${esc(w.name)}</strong>
        <div class="sub">${esc(w.channels.join(', ') || 'tiada channel')} · ${w.cfg.approval === 'auto' ? 'auto' : 'manual'} approval${w.bank ? ` · Drive: ${w.bank.unused}/${w.bank.total} media belum guna` : w.hasDrive ? ' · Drive: belum sync' : ''}</div></td>
      <td class="num" data-l="Views ${aDays}h" title="${esc(perChannel(w, 'views'))}">${num(w.analytics?.totals?.views ?? null)}</td>
      <td class="num ${w.analytics?.totals?.followers > 0 ? 'ok-t' : ''}" data-l="Followers ${aDays}h" title="${esc(perChannel(w, 'followers'))}">${signed(w.analytics?.totals?.followers ?? null)}</td>
      <td class="num" data-l="Minggu ini">${w.stats.thisWeek}</td>
      <td class="num ${w.stats.draft ? 'hl' : ''}" data-l="Draf">${w.stats.draft}</td>
      <td class="num" data-l="Dijadual">${w.stats.upcoming}</td>
      <td class="num ${w.stats.failed ? 'bad-t' : ''}" data-l="Gagal">${w.stats.failed}</td>
      <td data-l="Larian mingguan">${ago(w.lastRun, now)}</td>
      <td class="issues">${w.issues.length ? w.issues.map((i) => `<div class="${i.lvl}-t">${esc(i.msg)}</div>`).join('') : '<span class="muted">—</span>'}</td>
    </tr>`).join('');

  // Calendar: next 14 days.
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const all = list.flatMap((w) => w.posts).filter((p) => p.date && p.date >= today && p.date < new Date(today.getTime() + 14 * DAY));
  const cal = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(today.getTime() + i * DAY);
    const items = all.filter((p) => p.date.toDateString() === d.toDateString()).sort((a, b) => a.date - b.date);
    return `<div class="day ${i === 0 ? 'today' : ''} ${[0, 6].includes(d.getDay()) ? 'wknd' : ''}">
      <div class="dh">${i === 0 ? 'Hari ini' : fmtDay(d)}</div>
      ${items.map((p) => `<div class="item s-${esc(p.status)}" title="${esc(p.hook)}">${p.needsMedia ? '<span class="warn-t">[tiada media] </span>' : ''}
        <span class="t">${fmtTime(p.date)}</span> ${multi ? `<b>${esc(p.client)}</b> · ` : ''}${esc(p.channels.join(', '))}
        <div class="hook">${esc(p.hook.slice(0, 70))}</div></div>`).join('') || '<div class="empty">—</div>'}
    </div>`;
  }).join('');

  const failed = list.flatMap((w) => w.posts.filter((p) => p.status === 'failed').map((p) => ({ ...p, dir: w.dir })));
  const failedHtml = failed.length ? `<section><h2>Post gagal</h2><table><thead><tr><th>Klien</th><th>Fail</th><th>Ralat</th></tr></thead><tbody>
    ${failed.map((p) => `<tr><td>${esc(p.client)}</td><td><code>${esc(p.file)}</code></td><td class="bad-t">${esc(p.error.slice(0, 200))}</td></tr>`).join('')}
    </tbody></table><p class="muted">Betulkan: buka folder klien dalam Claude Code dan jalankan /content-publish — ia cuba betulkan dan hantar semula.</p></section>` : '';

  return `<!DOCTYPE html>
<html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Content Autopilot dashboard</title>
<meta name="claude:search" content="Dashboard pemantauan Content Autopilot untuk agensi media sosial: status setiap klien, views dan followers baru 30 hari, post menunggu approval, post gagal dan kalendar post 14 hari. Paparan kad angka, jadual klien dan kalendar berwarna ikut status.">
<style>
  :root { color-scheme:light dark; --bg:light-dark(#f6f7f9,#0f1115); --card:light-dark(#fff,#181b21); --ink:light-dark(#1a1d23,#e8eaee);
          --muted:light-dark(#6b7280,#9aa1ad); --line:light-dark(#e5e7eb,#2a2e36);
          --ok:light-dark(#15803d,#4ade80); --warn:light-dark(#b45309,#fbbf24); --bad:light-dark(#dc2626,#f87171); --accent:light-dark(#2563eb,#60a5fa); }
  :root[data-theme=light]{color-scheme:light} :root[data-theme=dark]{color-scheme:dark}
  * { box-sizing:border-box; min-width:0 } body { margin:0; font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--ink) }
  main { max-width:1200px; margin:0 auto; padding:24px 16px 48px }
  header { display:flex; justify-content:space-between; align-items:baseline; flex-wrap:wrap; gap:8px; margin-bottom:16px }
  h1 { font-size:20px; margin:0 } h2 { font-size:15px; margin:0 0 10px }
  .muted, .sub { color:var(--muted) } .sub { font-size:12px; margin-top:2px; padding-left:16px }
  .kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:10px; margin-bottom:16px }
  .kpi { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:12px 14px }
  .kpi.big .v { font-size:30px } .kpi .v { font-size:24px; font-weight:650; font-variant-numeric:tabular-nums } .kpi .l { color:var(--muted); font-size:12px }
  section { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:14px; margin-bottom:16px; overflow-x:auto }
  table { width:100%; border-collapse:collapse } th, td { text-align:left; padding:8px; border-top:1px solid var(--line); vertical-align:top }
  th { border-top:0; color:var(--muted); font-weight:500; font-size:12px } .num { text-align:right; font-variant-numeric:tabular-nums }
  .dot { display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:7px } .dot.ok{background:var(--ok)} .dot.warn{background:var(--warn)} .dot.bad{background:var(--bad)}
  .ok-t{color:var(--ok)} .warn-t{color:var(--warn)} .bad-t{color:var(--bad)} .hl{color:var(--warn); font-weight:600} .issues div{font-size:13px}
  .cal { display:grid; grid-template-columns:repeat(7,minmax(130px,1fr)); gap:6px }
  .day { border:1px solid var(--line); border-radius:8px; padding:6px; min-height:90px } .day.wknd{opacity:.85} .day.today{border-color:var(--accent)}
  .dh { font-size:12px; color:var(--muted); margin-bottom:4px } .today .dh{color:var(--accent); font-weight:600}
  .item { font-size:12px; border-left:3px solid var(--muted); padding:3px 6px; margin-bottom:4px; background:var(--bg); border-radius:4px }
  .item .t{font-variant-numeric:tabular-nums; color:var(--muted)} .item .hook{color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
  .s-scheduled,.s-posted{border-color:var(--ok)} .s-approved{border-color:var(--accent)} .s-draft{border-color:var(--warn)} .s-failed{border-color:var(--bad)}
  .legend span{margin-right:12px; font-size:12px} .legend i{display:inline-block; width:10px; height:3px; margin-right:4px; vertical-align:middle}
  .empty{color:var(--line)} code{font-size:12px; overflow-wrap:anywhere} .note{background:var(--card); border:1px dashed var(--warn); border-radius:8px; padding:8px 12px; margin-bottom:12px; font-size:13px}
  @media (max-width:700px) {
    .cal { grid-template-columns:1fr } .day { min-height:0 } .day:has(.empty) { display:none }
    .clients thead { display:none } .clients tr { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:4px 8px; padding:10px 0; border-top:1px solid var(--line) }
    .clients td { border:0; padding:2px 0; text-align:left } .clients td:first-child, .clients td.issues { grid-column:1/-1 }
    .clients td[data-l]::before { content:attr(data-l); display:block; font-size:11px; color:var(--muted) } .sub { padding-left:0 }
  }
</style></head><body><main>
<header><h1>Content Autopilot${multi ? ` — ${list.length} klien` : ` — ${esc(list[0]?.name || '')}`}</h1>
<span class="muted">Dikemaskini ${fmtDay(now)} ${fmtTime(now)}${note ? '' : ` · ${esc(root)}`}</span></header>
${note ? `<div class="note">${esc(note)}</div>` : ''}
<div class="kpis">
  <div class="kpi big"><div class="v">${num(aTot('views'))}</div><div class="l">Views dijana · ${aDays} hari${withA.length < list.length ? ` · ${withA.length}/${list.length} klien ada data` : ''}</div></div>
  <div class="kpi big"><div class="v ok-t">${signed(aTot('followers'))}</div><div class="l">Followers baru · ${aDays} hari</div></div>
  <div class="kpi"><div class="v">${list.filter((w) => w.level !== 'ok').length}</div><div class="l">Klien perlu tindakan</div></div>
  <div class="kpi"><div class="v">${tot('thisWeek')}</div><div class="l">Post minggu ini</div></div>
  <div class="kpi"><div class="v ${tot('draft') ? 'hl' : ''}">${tot('draft')}</div><div class="l">Menunggu approval</div></div>
  <div class="kpi"><div class="v">${tot('upcoming')}</div><div class="l">Dijadual akan datang</div></div>
  <div class="kpi"><div class="v ${tot('failed') ? 'bad-t' : ''}">${tot('failed')}</div><div class="l">Gagal</div></div>
</div>
<section><h2>Klien</h2><table class="clients"><thead><tr><th>Klien</th><th class="num">Views ${aDays}h</th><th class="num">Followers ${aDays}h</th><th class="num">Minggu ini</th><th class="num">Draf</th><th class="num">Dijadual</th><th class="num">Gagal</th><th>Larian mingguan</th><th>Perlu dibuat</th></tr></thead>
<tbody>${rows || '<tr><td colspan="9" class="muted">Tiada workspace dijumpai.</td></tr>'}</tbody></table></section>
${failedHtml}
<section><h2>Kalendar 14 hari</h2>
<div class="legend"><span><i style="background:var(--ok)"></i>Dijadual</span><span><i style="background:var(--accent)"></i>Approved</span><span><i style="background:var(--warn)"></i>Draf</span><span><i style="background:var(--bad)"></i>Gagal</span></div><br>
<div class="cal">${cal}</div></section>
<p class="muted">Views & followers dari analitik ${esc(withA[0]?.analytics.source === 'buffer' ? 'Buffer' : 'Postiz')} (${aDays} hari terakhir, dikemaskini setiap larian mingguan). Jika followers tiada, sumber tak memberi angka itu. Halakan tetikus pada angka untuk pecahan ikut platform. Cara setiap platform mengira berbeza; anggap angka ini sebagai anggaran.</p>
<p class="muted">Halaman ini statik. Jana semula: <code>node .autopilot/dashboard.mjs</code> atau /content-dashboard. Ia juga dijana semula setiap larian mingguan.</p>
</main></body></html>`;
}

// Options: --note "text" shows a banner (e.g. sample data); --out file.html
const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); if (i < 0) return null; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const note = opt('--note');
const outArg = opt('--out');
const root = pickRoot(argv[0]);
if (!fs.existsSync(root)) { console.error(`ERROR: folder not found: ${root}`); process.exit(1); }
const now = new Date();
const list = findWorkspaces(root).map((d) => readWorkspace(d, now));
const out = outArg ? path.resolve(outArg) : path.join(root, 'dashboard.html');
fs.writeFileSync(out, render(root, list, now, note));
console.log(`Dashboard: ${out}`);
for (const w of list) console.log(`  ${w.level === 'ok' ? 'OK  ' : w.level === 'warn' ? 'WARN' : 'BAD '} ${w.name}${w.issues.length ? ' — ' + w.issues.map((i) => i.msg).join('; ') : ''}`);
