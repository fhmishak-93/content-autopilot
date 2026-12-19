#!/usr/bin/env bash
# Content Autopilot — install or update a workspace.
#
#   bash init.sh [workspace_dir]        (default: current folder)
#
# First run:  copies skills, the publisher script and the starter files.
# Later runs: updates skills and scripts only. brand.md, the config, .env
#             and your posts are never overwritten.
set -euo pipefail

KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WS="$(mkdir -p "${1:-.}" && cd "${1:-.}" && pwd)"

echo "Content Autopilot -> $WS"

# 1. Skills + publisher script (always refreshed = update path)
mkdir -p "$WS/.claude/skills" "$WS/.autopilot"
for s in "$KIT"/skills/*/; do
  name="$(basename "$s")"
  rm -rf "$WS/.claude/skills/$name"
  cp -R "$s" "$WS/.claude/skills/$name"
done
cp "$KIT/scripts/postiz.mjs" "$WS/.autopilot/postiz.mjs"
cp "$KIT/scripts/dashboard.mjs" "$WS/.autopilot/dashboard.mjs"
cp "$KIT/scripts/drive.mjs" "$WS/.autopilot/drive.mjs"
cp "$KIT/scripts/buffer.mjs" "$WS/.autopilot/buffer.mjs"
cp "$KIT/scripts/schedule-local.sh" "$WS/.autopilot/schedule-local.sh"
cp "$KIT/scripts/schedule-windows.ps1" "$WS/.autopilot/schedule-windows.ps1"
cp "$KIT/VERSION" "$WS/.autopilot/VERSION"

# 2. Starter files (only if missing)
copy_if_missing() {
  local src="$KIT/template/$1" dst="$WS/$1"
  if [ ! -e "$dst" ]; then mkdir -p "$(dirname "$dst")"; cp -R "$src" "$dst"; echo "  + $1"; fi
}
for f in CLAUDE.md brand.md autopilot.config.json .gitignore .env.example \
         .claude/settings.json content/posts/_example.md media/.gitkeep reports/.gitkeep; do
  copy_if_missing "$f"
done
[ -e "$WS/.env" ] || { cp "$KIT/template/.env.example" "$WS/.env"; echo "  + .env (add your POSTIZ_API_KEY here)"; }

echo "Installed version $(cat "$KIT/VERSION")."
if command -v node >/dev/null 2>&1; then
  echo "Node $(node --version) found."
else
  echo "WARNING: Node.js 18+ is needed to publish. Install it: https://nodejs.org (Windows: winget install OpenJS.NodeJS.LTS, Mac: brew install node)"
fi
echo "Next: in Claude Code, open this folder and run /autopilot-setup"
