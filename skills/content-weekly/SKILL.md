---
name: content-weekly
description: The weekly autopilot run - plan next week, write all posts, and (in auto approval mode) schedule them. Runs headless from cron, Windows Task Scheduler or a Claude Code scheduled task, or on demand.
---

# Weekly autopilot

This often runs with nobody watching. Do not ask questions; make sensible choices and write them down.

1. Read `autopilot.config.json`. If `brand.md` is empty or no channels are configured, write `reports/weekly-<date>.md` saying setup is incomplete and stop.
2. Do `/content-plan` for next week (skip if that week's plan file already exists).
3. Do `/content-create` for that plan (it syncs the Drive media bank first when one is configured). Also re-check older posts that are waiting for media: if new files in Drive now fit, attach them.
4. If `approval` is `auto`: do `/content-publish`.
   If `manual`: do not publish. Also publish any older posts that someone already set to `approved` and that have not been sent.
5. Write `reports/weekly-<YYYY-MM-DD>.md`: posts written, posts waiting for approval, posts scheduled, failures, and the exact next action for the owner.
6. Analytics (a failure here never stops the run):
   - `buffer`: call `get_aggregated_post_metrics` for the last 30 days, once per channel in the config (`channelIds: [id]`). Then `node .autopilot/buffer.mjs save-analytics '{"days":30,"channels":{"<key>":{"impressions":N,"reach":N,"postCount":N}}}'` with the numbers Buffer returned (leave out what it did not return; never invent).
   - `postiz`: `node .autopilot/postiz.mjs analytics --days 30`.
7. Refresh the dashboard: `node .autopilot/dashboard.mjs`, then update the phone view as in the /content-dashboard skill (skip silently if the artifact tools are unavailable).
8. If this folder is a git repo: `git add content reports` and commit `content: weekly run <date>`. In a cloud session, push to the branch you were given.
9. Final reply: the same short summary as the report.
