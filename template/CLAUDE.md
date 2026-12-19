# Content Autopilot workspace

This folder is a Content Autopilot workspace for one business.

- `brand.md` is the source of truth for voice, audience, offers and rules. Read it before writing any content.
- `autopilot.config.json` holds language, cadence, approval mode and connected channels.
- Posts live in `content/posts/` as one markdown file each, with front matter:
  `date`, `channels`, `status` (draft → approved → scheduled | failed), optional `media`, `title`.
- Media (photos, videos) is made outside this system and read from Google Drive (`media.driveFolders`, index in `media/drive-index.json`). Posts reference it as `drive:<fileId>`.
- Posts go out only through /content-publish (Buffer connector by default). Never publish a post whose status is not `approved`.
- Secrets live in `.env` only. Never print, commit or copy the API key.
- Monthly cycle: /content-month prepares a month, writes the client proposal (`proposals/`), applies revisions and, on the client's OK, approves and schedules it.
- Dashboards: `dashboard.html` is for the team (internal); `client-dashboard.html` (`node .autopilot/dashboard.mjs --client .`) is the one to show the client.
- Skills: /autopilot-setup, /content-month, /content-weekly, /content-plan, /content-create, /content-publish, /content-report, /content-dashboard, /media-sync.
