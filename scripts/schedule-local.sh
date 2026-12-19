#!/usr/bin/env bash
# Content Autopilot — run /content-weekly automatically on Mac or Linux (cron).
#
#   bash .autopilot/schedule-local.sh            install: every Monday 08:45
#   bash .autopilot/schedule-local.sh "45 8 * * 1"   custom cron time
#   bash .autopilot/schedule-local.sh --remove   uninstall
#
# The computer must be on (and awake) at that time. Logs: .autopilot/weekly.log
set -euo pipefail

WS="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TAG="# content-autopilot:$WS"
CLAUDE_BIN="$(command -v claude || true)"

if [ "${1:-}" = "--remove" ]; then
  crontab -l 2>/dev/null | grep -vF "$TAG" | crontab -
  echo "Removed schedule for $WS"; exit 0
fi
[ -n "$CLAUDE_BIN" ] || { echo "claude command not found in PATH"; exit 1; }

WHEN="${1:-45 8 * * 1}"
CMD="cd \"$WS\" && PATH=\"$PATH\" \"$CLAUDE_BIN\" -p \"/content-weekly\" --allowedTools \"Read,Write,Edit,Glob,Grep,Bash(node .autopilot/postiz.mjs:*),Bash(node .autopilot/dashboard.mjs:*),Bash(node .autopilot/drive.mjs:*),Bash(node .autopilot/buffer.mjs:*),Bash(node .autopilot/proposal.mjs:*),Bash(curl --fail-with-body -X PUT:*),mcp__Buffer,mcp__claude_ai_Buffer,Bash(git add:*),Bash(git commit:*),mcp__claude-artifacts__get_artifact,mcp__claude-artifacts__list_artifacts,mcp__claude-artifacts__publish_files\" >> .autopilot/weekly.log 2>&1"

( crontab -l 2>/dev/null | grep -vF "$TAG"; echo "$WHEN $CMD $TAG" ) | crontab -
echo "Scheduled /content-weekly at cron \"$WHEN\" for $WS"
