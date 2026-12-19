# Content Autopilot - run /content-weekly automatically on Windows (Task Scheduler).
#
#   powershell -ExecutionPolicy Bypass -File .autopilot\schedule-windows.ps1
#   powershell -ExecutionPolicy Bypass -File .autopilot\schedule-windows.ps1 -Day MON -Time 08:45
#   powershell -ExecutionPolicy Bypass -File .autopilot\schedule-windows.ps1 -Remove
#
# The PC must be on at that time. Logs: .autopilot\weekly.log
param(
  [string]$Day = "MON",
  [string]$Time = "08:45",
  [switch]$Remove
)

$ws = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$name = "ContentAutopilot-" + (Split-Path $ws -Leaf)

if ($Remove) {
  schtasks /Delete /TN $name /F
  Write-Host "Removed $name"
  exit 0
}

$claude = (Get-Command claude -ErrorAction SilentlyContinue).Source
if (-not $claude) { Write-Error "claude command not found in PATH"; exit 1 }

$runner = Join-Path $ws ".autopilot\run-weekly.cmd"
@"
@echo off
cd /d "$ws"
"$claude" -p "/content-weekly" --allowedTools "Read,Write,Edit,Glob,Grep,Bash(node .autopilot/postiz.mjs:*),Bash(node .autopilot/dashboard.mjs:*),Bash(node .autopilot/drive.mjs:*),Bash(node .autopilot/buffer.mjs:*),Bash(node .autopilot/proposal.mjs:*),Bash(curl --fail-with-body -X PUT:*),mcp__Buffer,mcp__claude_ai_Buffer,Bash(git add:*),Bash(git commit:*),mcp__claude-artifacts__get_artifact,mcp__claude-artifacts__list_artifacts,mcp__claude-artifacts__publish_files" >> ".autopilot\weekly.log" 2>&1
"@ | Set-Content -Encoding ASCII $runner

schtasks /Create /TN $name /TR "`"$runner`"" /SC WEEKLY /D $Day /ST $Time /F
Write-Host "Scheduled /content-weekly every $Day at $Time for $ws"
