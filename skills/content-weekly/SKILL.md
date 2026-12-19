---
name: content-weekly
description: The weekly autopilot run - top up Buffer with the client's approved posts, attach media that arrived in Drive, refresh analytics, the dashboard and the report. In weekly cadence mode it also plans and writes next week. Runs headless from cron, Windows Task Scheduler or a Claude Code scheduled task, or on demand.
---

# Weekly autopilot

This often runs with nobody watching. Do not ask questions; make sensible choices and write them down.

**Which clients.** In an agency workspace (a `clients/` folder exists), do steps 1-8 for **every** folder in `clients/` (skip names starting with `_`), one after another, running every script with `--ws clients/<slug>`. A problem with one client is written into that client's report and never stops the others. In a single-client workspace, do it once and leave `--ws` out.

1. Read `autopilot.config.json`. If `brand.md` is empty or no channels are configured, write `reports/weekly-<date>.md` saying setup is incomplete and go to the next client.
2. Content, by `cadence.mode` (missing means `monthly`):
   - `monthly`: write nothing new; the month is prepared and approved with `/content-month`. If next month has no posts yet and today is the 20th or later, put "Mula sediakan konten bulan depan (/content-month)" at the top of the report.
   - `weekly`: do `/content-plan` for next week (skip if that plan exists), then `/content-create`.
3. Media: if `media.driveFolders` is set, run `node .autopilot/drive.mjs index`. Posts that are waiting for media (`visual:` brief, empty `media`): if a new file in the bank fits, attach it as `drive:<id>`.
4. Publish (top-up): do `/content-publish`. It sends only `approved` posts and stops at Buffer's scheduled-post limit, so each week the queue is filled up again with the next approved posts. In `weekly` mode with `approval: auto`, the posts written in step 2 are already approved; with `manual`, they wait for the client.
5. Analytics (a failure here never stops the run):
   - `buffer`: call `get_aggregated_post_metrics` for the last 30 days, once per channel in the config (`channelIds: [id]`). Then `node .autopilot/buffer.mjs save-analytics '{"days":30,"channels":{"<key>":{"impressions":N,"reach":N,"postCount":N}}}'` with the numbers Buffer returned (leave out what it did not return; never invent).
   - `postiz`: `node .autopilot/postiz.mjs analytics --days 30`.
6. Write `reports/weekly-<YYYY-MM-DD>.md`: scheduled this run, approved posts still waiting for room in Buffer, posts waiting for media (with their briefs), posts waiting for the client's approval, failures, and the exact next action for the owner.
7. If this folder is a git repo: `git add` the content, reports and proposals and commit `content: weekly run <date>`.
8. Next client.

After all clients:
- Refresh both dashboards as in /content-dashboard: the team dashboard (`node .autopilot/dashboard.mjs clients --out dashboard.html` in an agency workspace, else `node .autopilot/dashboard.mjs`) and the client dashboards (`node .autopilot/dashboard.mjs --client clients`, or `--client .`), then update their phone artifacts (skip silently if the artifact tools are unavailable).
- In a cloud session, push to the branch you were given.
- Final reply: one short block per client, the same as its report.
