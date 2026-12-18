# Content Autopilot workspace

This folder is a Content Autopilot workspace for one business.

- `brand.md` is the source of truth for voice, audience, offers and rules. Read it before writing any content.
- `autopilot.config.json` holds language, cadence, approval mode and connected channels.
- Posts live in `content/posts/` as one markdown file each, with front matter:
  `date`, `channels`, `status` (draft → approved → scheduled | failed), optional `media`, `title`.
- Media (photos, videos) is made outside this system and read from Google Drive (`media.driveFolders`, index in `media/drive-index.json`). Posts reference it as `drive:<fileId>`.
- Only `node .autopilot/postiz.mjs` sends anything to social media. Never publish a post whose status is not `approved`, unless `approval` in the config is `auto`.
- Secrets live in `.env` only. Never print, commit or copy the API key.
- Skills: /autopilot-setup, /content-weekly, /content-plan, /content-create, /content-publish, /content-report, /content-dashboard, /media-sync.
