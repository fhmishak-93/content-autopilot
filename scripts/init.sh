#!/usr/bin/env bash
# Content Autopilot — install or update.
#
#   bash init.sh [dir]                   Client mode: one business in <dir>
#   bash init.sh --agency [dir]          Agency mode: many clients in <dir>/clients/<slug>/
#   bash init.sh --add-client <slug> [dir]   Agency mode: add one client folder
#
# Re-running is the update: skills and scripts are refreshed; brand.md, configs,
# .env and posts are never overwritten.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# Run from the kit (scripts/init.sh) or from an installed workspace (.autopilot/init.sh).
if [ -d "$HERE/template" ]; then KIT="$HERE"; else KIT="$(cd "$HERE/.." && pwd)"; fi
MODE=client
SLUG=""
case "${1:-}" in
  --agency) MODE=agency; shift ;;
  --add-client) MODE=add-client; SLUG="${2:?client slug, e.g. kedai-kek}"; shift 2 ;;
esac
WS="$(mkdir -p "${1:-.}" && cd "${1:-.}" && pwd)"

copy_if_missing() { # <template path> <destination>
  local src="$KIT/template/$1" dst="$2"
  if [ ! -e "$dst" ]; then mkdir -p "$(dirname "$dst")"; cp -R "$src" "$dst"; echo "  + ${dst#$WS/}"; fi
}

client_files() { # <folder>: one business's own files
  local d="$1"
  for f in brand.md autopilot.config.json content/posts/_example.md media/.gitkeep reports/.gitkeep; do
    copy_if_missing "$f" "$d/$f"
  done
}

install_tools() {
  mkdir -p "$WS/.claude/skills" "$WS/.autopilot"
  for s in "$KIT"/skills/*/; do
    name="$(basename "$s")"
    rm -rf "$WS/.claude/skills/$name"
    cp -R "$s" "$WS/.claude/skills/$name"
  done
  for f in ws.mjs buffer.mjs postiz.mjs drive.mjs dashboard.mjs proposal.mjs schedule-local.sh schedule-windows.ps1; do
    cp "$KIT/scripts/$f" "$WS/.autopilot/$f"
  done
  cp "$KIT/VERSION" "$WS/.autopilot/VERSION"
  if [ "$MODE" = agency ]; then # so /autopilot-setup can add clients later: bash .autopilot/init.sh --add-client <slug>
    cp "$KIT/scripts/init.sh" "$WS/.autopilot/init.sh"
    for f in brand.md autopilot.config.json content/posts/_example.md media/.gitkeep reports/.gitkeep; do
      mkdir -p "$(dirname "$WS/.autopilot/template/$f")"; cp "$KIT/template/$f" "$WS/.autopilot/template/$f"
    done
  fi
  copy_if_missing .gitignore "$WS/.gitignore"
  copy_if_missing .env.example "$WS/.env.example"
  copy_if_missing .claude/settings.json "$WS/.claude/settings.json"
  [ -e "$WS/.env" ] || { cp "$KIT/template/.env.example" "$WS/.env"; echo "  + .env"; }
}

if [ "$MODE" = add-client ]; then
  [ -d "$WS/clients" ] || { echo "Not an agency workspace (no clients/ folder): $WS"; exit 1; }
  echo "Content Autopilot: new client clients/$SLUG"
  client_files "$WS/clients/$SLUG"
  echo "Next: /autopilot-setup $SLUG"
  exit 0
fi

echo "Content Autopilot ($MODE mode) -> $WS"
install_tools
if [ "$MODE" = agency ]; then
  copy_if_missing CLAUDE.agency.md "$WS/CLAUDE.md"
  mkdir -p "$WS/clients"
  [ -e "$WS/clients/.gitkeep" ] || touch "$WS/clients/.gitkeep"
else
  copy_if_missing CLAUDE.md "$WS/CLAUDE.md"
  client_files "$WS"
fi

echo "Installed version $(cat "$KIT/VERSION")."
if command -v node >/dev/null 2>&1; then
  echo "Node $(node --version) found."
else
  echo "WARNING: Node.js 18+ is needed. Install it: https://nodejs.org (Windows: winget install OpenJS.NodeJS.LTS, Mac: brew install node)"
fi
if [ "$MODE" = agency ]; then
  echo "Next: in Claude Code, open this folder and run /autopilot-setup to add the first client"
else
  echo "Next: in Claude Code, open this folder and run /autopilot-setup"
fi
