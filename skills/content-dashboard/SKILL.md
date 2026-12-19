---
name: content-dashboard
description: Build or refresh the monitoring dashboard - one HTML page with every client's status, posts waiting for approval, failures and a 14-day calendar. Use when the user asks for the dashboard, status of all clients, or what needs attention.
---

# Dashboard

**Which client.** In an agency workspace (a `clients/` folder exists), work in one client folder `clients/<slug>/` (from the user's words; ask if unclear): all paths below are inside it, and every `node .autopilot/...` command gets `--ws clients/<slug>`.

1. If `reports/analytics.json` is missing or older than 7 days, refresh it first as in /content-weekly step 6 (Buffer metrics or Postiz analytics) for each client workspace you can reach.
   Then run `node .autopilot/dashboard.mjs` from this workspace. From inside a workspace it covers all sibling client folders when there are several (agency view, file goes to the parent folder), else just this one. The user can pass a folder: `node .autopilot/dashboard.mjs ~/ContentAutopilot`.
2. Tell the user the path of `dashboard.html` and how to open it (double-click it, or on Mac `open <path>`, on Windows `start <path>`). Offer to open it for them.
3. Summarise in 3-5 lines what needs attention, from the script's output, worst first (failed posts, setup incomplete, weekly run not running, drafts waiting).
4. Offer the fix for each: `/content-publish` for failed or approved posts, "approve semua" for drafts, `/autopilot-setup` for incomplete setup, re-run the scheduler script if the weekly run stopped.

## Phone view (claude.ai artifact)
If the claude-artifacts tools are available in this session (local or cloud), keep the user's private phone dashboard up to date:
1. Find the artifact: read `.autopilot-dashboard.json` in the folder where `dashboard.html` was written (`{"slug": "..."}`). If there is none, call list_artifacts with query `Content Autopilot dashboard` and use the user's own artifact with that exact title. If there is still none, it is created in step 3.
2. If one was found: get_artifact to read its current version.
3. Publish `dashboard.html` as `index.html` with publish_files: with `slug` and `base_version` to update, or with title `Content Autopilot dashboard` and icon `chart` to create. On a version conflict, get_artifact again and retry once.
4. Save the slug to `.autopilot-dashboard.json` and give the user the link.
Never change who can see it; it stays private to the user. If the tools are not available, skip this silently in a scheduled run, and in a manual run say the phone view needs the Claude artifacts connector.
