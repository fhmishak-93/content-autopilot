---
name: media-sync
description: Sync the client's Google Drive media bank - list new and unused photos/videos from the Drive folder(s) in the config. Use when the user says they added media to Drive, asks what media is available, or wants to add or change a Drive folder link.
---

# Media bank (Google Drive)

**Which client.** In an agency workspace (a `clients/` folder exists), work in one client folder `clients/<slug>/` (from the user's words; ask if unclear): all paths below are inside it, and every `node .autopilot/...` command gets `--ws clients/<slug>`.

Media is produced outside this system (designer, Canva, video editor, the client's phone) and dropped into Google Drive. This skill only reads it.

## Add or change a Drive folder
1. The user gives a Drive folder link. Add it to `media.driveFolders` in `autopilot.config.json` (a list: the client's folder and your own can both be there).
2. Remind them the folder must be shared **Anyone with the link - Viewer** (Drive: Share -> General access).
3. `GOOGLE_API_KEY` must be in `.env` (they paste it themselves; never read or print `.env`). In a cloud session it is saved as a network secret for host `www.googleapis.com`, header `x-goog-api-key`.

## Sync
1. Run `node .autopilot/drive.mjs index`. It writes `media/drive-index.json` and prints the unused files.
2. Report: how many images and videos, how many unused, what is new, grouped by subfolder. Subfolder names and file descriptions (Drive: right-click -> File information -> Description) tell you what a file shows; suggest the team names files clearly (e.g. `produk/kek-coklat-1.jpg`, `testimoni/puan-aina.mp4`).
3. If posts are waiting for media (`visual:` set, `media: []`), match them now: set `media: [drive:<id>]` on the post when a file clearly fits, and tell the user which posts still need media.

## Errors
- 403 or 400: the API key is wrong, the Drive API is not enabled for it, or the folder is not shared by link.
- 404: wrong link, or not shared by link.
- If the user cannot share by link (private folder) and the Google Drive connector is available in this session: use it to find the images/videos in that folder, download each one into `media/` with its download tool, and reference the local path in posts. Scheduled runs may not have the connector, so prefer link sharing.
