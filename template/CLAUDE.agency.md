# Content Autopilot: agency workspace

This repository runs social media content for several clients. Each client is a folder `clients/<slug>/` with its own `brand.md`, `autopilot.config.json`, `content/posts/`, `media/`, `reports/` and `proposals/`.

## Which client
- Every skill works on **one client folder**. Take the client from the user's words (name or slug). If it is unclear, list the folders in `clients/` with their `business` names and ask.
- Scheduled runs (no one watching) do **every** client folder, one after another; a problem with one client never stops the others.
- In skills, every path (`brand.md`, `content/posts/...`) means inside that client folder, and every script runs from this root with `--ws`:
  `node .autopilot/buffer.mjs --ws clients/<slug> plan`
- Never mix clients: read one client's brand, write that client's posts, send to that client's Buffer organization.

## Buffer
- Each client has their own Buffer organization; its id is in that client's config. Before sending anything, `get_account` must list that organization, otherwise the Buffer connector here is logged into another account: send nothing for that client and report it.

## Rules
- A post goes out only after the client approves it (`status: approved`).
- Secrets live in `.env` only. Never print, commit or copy them.
- Skills: /autopilot-setup, /content-month, /content-weekly, /content-plan, /content-create, /content-publish, /content-report, /content-dashboard, /media-sync.
- Two dashboards, never mixed: the **team** dashboard (all clients, internal) `node .autopilot/dashboard.mjs clients --out dashboard.html`, and one **client** dashboard per client (only their own results) `node .autopilot/dashboard.mjs --client clients`. Never send the team dashboard to a client.
