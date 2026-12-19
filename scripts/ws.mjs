// Content Autopilot — choose the client folder before anything else runs.
// Every script accepts  --ws <client folder>  (agency mode: clients/<slug>).
// Imported first by the other scripts, so their paths resolve inside it.
const i = process.argv.indexOf('--ws');
if (i > 1) {
  const dir = process.argv[i + 1];
  process.argv.splice(i, 2);
  try { process.chdir(dir); } catch { console.error(`ERROR: client folder not found: ${dir}`); process.exit(1); }
}
