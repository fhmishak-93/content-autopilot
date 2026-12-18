---
name: content-dashboard
description: Build or refresh the monitoring dashboard - one HTML page with every client's status, posts waiting for approval, failures and a 14-day calendar. Use when the user asks for the dashboard, status of all clients, or what needs attention.
---

# Dashboard

1. If `reports/analytics.json` is missing or older than 7 days and `publisher` is `postiz`, first run `node .autopilot/postiz.mjs analytics --days 30` in each client workspace you can reach.
   Then run `node .autopilot/dashboard.mjs` from this workspace. From inside a workspace it covers all sibling client folders when there are several (agency view, file goes to the parent folder), else just this one. The user can pass a folder: `node .autopilot/dashboard.mjs ~/ContentAutopilot`.
2. Tell the user the path of `dashboard.html` and how to open it (double-click it, or on Mac `open <path>`, on Windows `start <path>`). Offer to open it for them.
3. Summarise in 3-5 lines what needs attention, from the script's output, worst first (failed posts, setup incomplete, weekly run not running, drafts waiting).
4. Offer the fix for each: `/content-publish` for failed or approved posts, "approve semua" for drafts, `/autopilot-setup` for incomplete setup, re-run the scheduler script if the weekly run stopped.

Cloud session: if you have a tool to publish an HTML page privately for the user (an artifact), offer to publish `dashboard.html` so they can open it from their phone. It stays private to them unless they share it.
