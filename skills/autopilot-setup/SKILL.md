---
name: autopilot-setup
description: First-time setup of a Content Autopilot workspace for one business (or one new client in an agency workspace) - brand interview, cadence, connect Buffer, Drive media, turn on the weekly run. Use when the user says setup, onboard a new client, add a client, or the brand.md is still empty.
---

# Content Autopilot setup

Goal: in about 10 minutes, this folder can plan, write and schedule social posts for this business on its own. Talk to the user in the language they use (default Bahasa Melayu). Ask in small batches, not one giant form.

## Step 1 - Check the workspace
- **Agency workspace** (a `clients/` folder exists): this setup is for one client. Ask the client's name, make a short slug (lowercase, dashes) and run `bash .autopilot/init.sh --add-client <slug>` if `clients/<slug>/` does not exist yet. Every path below is inside `clients/<slug>/` and every script gets `--ws clients/<slug>`.
- Confirm `autopilot.config.json`, `brand.md` and `.autopilot/buffer.mjs` exist. If not, tell the user to run the installer first (see INSTALL.md of the kit) and stop.
- Run `node --version`. Need 18 or newer. If missing, tell them how to install it (Windows: `winget install OpenJS.NodeJS.LTS`, Mac: `brew install node`) and continue with the interview meanwhile.

## Step 2 - Brand interview -> brand.md
Ask these, max 3-4 questions per message. If the user gives a website, Instagram handle or existing captions, read them and propose answers instead of asking.
1. Business name, what you sell, area served, link for orders (website / WhatsApp / Shopee).
2. Who buys, their main problem, why they choose you over others.
3. Tone and language mix (e.g. BM santai + sikit English), emoji yes/no, words to avoid.
4. 3-4 content pillars (suggest some based on the business: tips, behind the scenes, testimonial, promo, FAQ).
5. Current offers and the main call to action.
Fill every section of `brand.md`. Show a short summary and ask for corrections once.

## Step 3 - Cadence and approval -> autopilot.config.json
- `business`, `language` (`ms`, `en` or `ms-en`), `timezone` (default `Asia/Kuala_Lumpur`).
- `cadence.postsPerWeek`, `cadence.days`, `cadence.time` (24h, local time).
- `cadence.mode`: `monthly` (default - the whole month is prepared, proposed to the client and approved at once with /content-month; the weekly run only tops up Buffer) or `weekly` (the weekly run writes next week's posts).
- `approval`: `manual` (default - someone sets status to approved before anything goes out) or `auto` (posts go straight to the scheduler). Recommend `manual` for the first month.

## Step 4 - Connect Buffer
1. Each client has **their own Buffer account** (the free plan has 3 channels). The agency signs it up for the client (with the client's email, or one the agency manages for that client) and connects each social account there: Instagram, Facebook, TikTok, LinkedIn, X, YouTube, Threads... Social logins happen in Buffer, never here.
2. In the Claude that will run this workspace: Settings -> Connectors -> **Buffer** -> Connect, and log in with **this client's** Buffer account. No API key is needed.
   One Claude account holds one Buffer connection at a time, so: run each client's workspace in a Claude that is connected to that client's Buffer (usually the client's own Claude). If the agency runs several clients from one Claude account, the connector must be switched to the right client's Buffer before each run, which does not suit automatic weekly runs.
   Check that the Buffer tools are available in this session (`get_account`). If not, ask the user to connect it and restart Claude Code.
3. Call `get_account`. If there are several organizations, ask which one this business uses. Save in `autopilot.config.json`: `"publisher": "buffer"`, `"buffer": {"organizationId": "...", "organizationName": "..."}`, and the timezone from the account if the config has none.
4. Call `list_channels` for that organization. For every channel that is not disconnected, add to `channels` a short key (the service name, e.g. `instagram`, `tiktok`; a second account of the same service gets `-2`):
   `"tiktok": {"channelId": "<id>", "service": "tiktok", "name": "<displayName>"}`.
   These keys are what posts use in `channels: [...]`. Show the user the list.
5. Tell the user the free-plan limits from `get_account` (`limits.channels`, `limits.scheduledPosts`): with 10 scheduled posts at a time, the weekly run schedules about one week ahead.

Other publishers: `postiz` (set `postiz.baseUrl`, put `POSTIZ_API_KEY` in `.env`, run `node .autopilot/postiz.mjs channels --write`) or `manual` (posts stay as ready-to-copy files). Everything else works the same.

## Step 4b - Media bank (Google Drive)
Photos and videos are made outside this system and shared through Google Drive.
1. Ask for the Drive folder link(s) where the client or the agency puts finished media. Suggest subfolders by type (produk, testimoni, video, promo) and clear file names.
2. The folder: Share -> General access -> **Anyone with the link - Viewer**.
3. API key (once for the agency, reused for every client): Google Cloud console -> APIs & Services -> enable **Google Drive API** -> Credentials -> Create API key -> restrict it to the Drive API. The user pastes it into `.env` as `GOOGLE_API_KEY=` (never in chat). Cloud: network secret for host `www.googleapis.com`, header `x-goog-api-key`.
4. Save the link(s) in `media.driveFolders`, run `node .autopilot/drive.mjs index`, and show what was found.
No Drive? Skip: posts are then text-only or use files put in the `media/` folder.

## Step 5 - Test
- Write one post with `/content-create` logic: status `approved`, date tomorrow at the configured time, one channel (with media if that channel needs it).
- Run `node .autopilot/buffer.mjs plan` and show what would be sent, then ask: "Nak saya jadualkan post ujian ini di Buffer sekarang?" Only send on a clear yes, following /content-publish. Then ask them to check the Buffer queue; they can delete it there before it goes out.

## Step 6 - Turn on the weekly autopilot
Ask where this runs, then:
- **Mac / Linux laptop or PC**: `bash .autopilot/schedule-local.sh` (every Monday 08:45).
- **Windows**: `powershell -ExecutionPolicy Bypass -File .autopilot\schedule-windows.ps1`.
- **Cloud (claude.ai/code)**: this folder must be a GitHub repo. Tell the user to create a scheduled task on that repo with prompt `/content-weekly`, weekly. If you have a tool to create scheduled tasks, offer to create it. The cloud environment's network must allow `uploads.buffer.com` (media uploads) and, for Drive media, `www.googleapis.com`.
  - Agency cloud: one scheduled task for the whole agency repo; it runs every client.
  - Client cloud: the scheduled task is on the client's own claude.ai account and repo.
Remind them: local schedules only run when the computer is on.

## Step 7 - Hand over
Finish with a short summary in the user's language:
- what was set up, channels connected, cadence, approval mode;
- the monthly cycle: "Sekitar 20hb: /content-month sediakan bulan depan (2-3 hari) -> hantar cadangan kepada klien -> pembetulan ikut nombor post -> klien OK -> semua dijadualkan; setiap Isnin sistem tambah baki ke Buffer";
- monthly: `/content-report` for the client report.
If the folder is a git repo, commit everything except `.env`.
