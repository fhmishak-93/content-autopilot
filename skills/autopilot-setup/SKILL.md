---
name: autopilot-setup
description: First-time setup of a Content Autopilot workspace for one business - brand interview, connect Postiz, pick channels, turn on the weekly schedule. Use when the user says setup, onboard a new client, or the brand.md is still empty.
---

# Content Autopilot setup

Goal: in about 10 minutes, this folder can plan, write and schedule social posts for this business on its own. Talk to the user in the language they use (default Bahasa Melayu). Ask in small batches, not one giant form.

## Step 1 - Check the workspace
- Confirm `autopilot.config.json`, `brand.md` and `.autopilot/postiz.mjs` exist. If not, tell the user to run the installer first (see INSTALL.md of the kit) and stop.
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
- `approval`: `manual` (default - someone sets status to approved before anything goes out) or `auto` (posts go straight to the scheduler). Recommend `manual` for the first month.

## Step 4 - Connect Postiz
1. The user (or client) signs in to Postiz (postiz.com, or their self-hosted Postiz) and connects each social account there (Instagram, Facebook, TikTok, LinkedIn, X, YouTube, Threads...). Social logins happen in Postiz, never here.
2. In Postiz: Settings -> Public API -> copy the API key.
3. Ask the user to paste it into the `.env` file themselves (`POSTIZ_API_KEY=...`). Do NOT ask them to paste it in chat, and never read or print `.env`.
   - Cloud session: instead of `.env`, the key is saved as a network secret for host `api.postiz.com` (header Authorization). Use the credential tool if you have one.
   - Self-hosted Postiz: set `postiz.baseUrl` to their backend URL (often `https://their-domain/api`).
4. Run `node .autopilot/postiz.mjs channels --write`. It tests the key and saves the connected channels into the config. If it fails with 401, the key is wrong; if no channels, they still need to connect accounts in Postiz.
5. Show the channel names saved (e.g. `instagram`, `facebook`, `tiktok`). These names are what posts use in `channels: [...]`.

If the user does not want Postiz: set `publisher` to `composio` (use the connected Composio tools to post) or `manual` (posts stay as ready-to-copy files). Everything else works the same.

## Step 4b - Media bank (Google Drive)
Photos and videos are made outside this system and shared through Google Drive.
1. Ask for the Drive folder link(s) where the client or the agency puts finished media. Suggest subfolders by type (produk, testimoni, video, promo) and clear file names.
2. The folder: Share -> General access -> **Anyone with the link - Viewer**.
3. API key (once for the agency, reused for every client): Google Cloud console -> APIs & Services -> enable **Google Drive API** -> Credentials -> Create API key -> restrict it to the Drive API. The user pastes it into `.env` as `GOOGLE_API_KEY=` (never in chat). Cloud: network secret for host `www.googleapis.com`, header `x-goog-api-key`.
4. Save the link(s) in `media.driveFolders`, run `node .autopilot/drive.mjs index`, and show what was found.
No Drive? Skip: posts are then text-only or use files put in the `media/` folder.

## Step 5 - Test
- Write one post with `/content-create` logic: status `approved`, date tomorrow at the configured time, one channel.
- Run `node .autopilot/postiz.mjs publish --dry-run`, show the result, then ask: "Nak saya hantar post ujian ini ke Postiz sekarang?" Only send on a clear yes. After sending, ask them to check the Postiz calendar; they can delete it there.

## Step 6 - Turn on the weekly autopilot
Ask where this runs, then:
- **Mac / Linux laptop or PC**: `bash .autopilot/schedule-local.sh` (every Monday 08:45).
- **Windows**: `powershell -ExecutionPolicy Bypass -File .autopilot\schedule-windows.ps1`.
- **Cloud (claude.ai/code)**: this folder must be a GitHub repo. Tell the user to create a scheduled task (routine) on that repo with prompt `/content-weekly`, weekly. If you have a tool to create scheduled tasks, offer to create it.
Remind them: local schedules only run when the computer is on.

## Step 7 - Hand over
Finish with a short summary in the user's language:
- what was set up, channels connected, cadence, approval mode;
- the weekly routine: "Isnin pagi draf siap -> semak & tukar `status: approved` (atau minta Claude 'approve semua') -> `/content-publish`";
- monthly: `/content-report` for the client report.
If the folder is a git repo, commit everything except `.env`.
