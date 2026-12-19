---
name: content-dashboard
description: Build or refresh the two dashboards - the TEAM dashboard (internal - every client's status, problems, drafts, failures, calendar) and the CLIENT dashboards (one page per client with only their own views, schedule and what we need from them). Use when the user asks for a dashboard, the status of clients, what needs attention, or a page to show a client.
---

# Dashboards

There are two kinds, and they never mix:

| | Team dashboard | Client dashboard |
|---|---|---|
| Who sees it | The agency team only | One client only |
| Shows | Every client, health, drafts, failed posts with errors, weekly runs, 14-day calendar | That client's views and followers, posts published, posts coming up, and what they need to do (review the proposal, send media) |
| Never shows | (internal) | Other clients, errors, file names, system details |
| File | `dashboard.html` | `client-dashboard.html` inside the client folder |
| Phone artifact title | `Content Autopilot dashboard` | `Dashboard <business>` |

Never send the team dashboard (or its link) to a client.

## 1. Refresh the data
If `reports/analytics.json` of a client is missing or older than 7 days, refresh it first as in /content-weekly step 5 (Buffer metrics or Postiz analytics).

## 2. Build
- Team, agency workspace: `node .autopilot/dashboard.mjs clients --out dashboard.html`. Single-client workspace: `node .autopilot/dashboard.mjs`. A folder of client workspaces: `node .autopilot/dashboard.mjs ~/ContentAutopilot`.
- Client, agency workspace: `node .autopilot/dashboard.mjs --client clients` (every client) or `--client clients/<slug>` (one). Single-client workspace: `node .autopilot/dashboard.mjs --client .`.

## 3. Report (manual run)
- Team: summarise in 3-5 lines what needs attention, worst first, from the script's output, and offer the fix for each: `/content-publish` for failed or approved posts, `/content-month` for a month with no posts or a proposal waiting, `/autopilot-setup` for incomplete setup, the scheduler if the weekly run stopped.
- Client: say which client pages were made and what each client is asked to do.

## 4. Phone view (claude.ai artifacts)
If the claude-artifacts tools are available (local or cloud), keep private artifacts up to date. Remember the slugs in `.autopilot-dashboards.json` at the workspace root: `{"team": "<slug>", "clients": {"<slug or folder>": "<artifact slug>"}}` (also read the older `.autopilot-dashboard.json` `{"slug"}` as the team slug).
1. For each page: take the slug from that file; if there is none, call list_artifacts with the exact title (team: `Content Autopilot dashboard`, client: `Dashboard <business>`) and use the user's own artifact with that title.
2. Found: get_artifact for its current version, then publish_files with `slug` and `base_version`, the HTML as `index.html`. Not found: publish_files with the title and icon `chart`. If publish refuses the path, copy the file to the scratchpad first. On a version conflict, get_artifact again and retry once.
3. Save the slugs and give the user the links, clearly labelled team or client.
Artifacts start private. This tool cannot share them: to show a client their page, the user shares that client's artifact from claude.ai, or sends the `client-dashboard.html` file (it opens in any phone browser). Never share or send the team dashboard to a client. If the tools are not available, skip this silently in a scheduled run, and in a manual run say the phone view needs the Claude artifacts connector.
