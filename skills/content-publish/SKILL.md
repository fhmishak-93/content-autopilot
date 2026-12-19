---
name: content-publish
description: Send every approved post in content/posts/ to the scheduler (Buffer by default) so it goes out at its date. Use when asked to publish, schedule or post the approved content, or as the last step of /content-weekly in auto mode.
---

# Publish approved posts

Read `publisher` in `autopilot.config.json`, then follow that section. Only posts with `status: approved` are ever sent. Nothing sent to a social network can be unsent, so never send anything else.

## publisher: buffer (default)
Buffer is reached through the **Buffer connector** in Claude (tools named like `create_post`, `upload_asset`, `list_channels`). If those tools are not available in this session, stop and tell the user to connect Buffer in Claude (Settings -> Connectors -> Buffer); in a scheduled run, write that into the weekly report instead.

0. **Right Buffer account check.** Each client has their own Buffer. Call `get_account` and confirm that `buffer.organizationId` from the config is one of its organizations. If it is not, the Buffer connector in this Claude is logged into a different client's (or the agency's) Buffer: send nothing, and tell the user which organization the config expects (`buffer.organizationName`) and that the Buffer connector must be logged into that client's Buffer. In a scheduled run, write this into the weekly report.
1. Run `node .autopilot/buffer.mjs plan`. It returns JSON:
   - `jobs`: one per approved post x channel, already validated, with `channelId`, `text`, `mode`, `dueAt`, `metadata` and local `media` files;
   - `waiting`: posts that need media first (leave them; list them for the user);
   - `problems`: posts to fix (caption too long for X, unknown channel, missing media file). Fix what you can in the post file and run `plan` again.
2. Manual run: show a short summary (how many posts, which channels, dates) and proceed if the user asked to publish. Scheduled run: proceed.
3. Buffer's free plan allows **10 scheduled posts** at a time (`limits.scheduledPosts` from `get_account`). If the jobs would go over, send the earliest ones first and leave the rest `approved`; they go on a later run.
4. For each job, in date order:
   a. Media: for each file in `media`, call `upload_asset` with `organizationId` and `file: {name, size}` (exact `size` from the plan). Then send the bytes to the returned upload URL:
      `curl --fail-with-body -X PUT --data-binary "@<path>" "<upload url>"` (Windows PowerShell: `Invoke-RestMethod -Method Put -InFile "<path>" -Uri "<upload url>"`).
      If the asset status is `processing`, check `list_assets` until `ready` (max ~2 minutes). Reuse an asset id when the same file goes to several channels of the same post.
   b. `create_post` with: `channelId`, `text`, `schedulingType: "automatic"`, `mode` and `dueAt` from the job, `metadata` from the job, and `assets` as `[{ "image": { "id": "...", "metadata": { "altText": "<short description>" } } }]` or `[{ "video": { "id": "..." } }]`.
   c. Keep the returned post id.
5. After all jobs of one post file: `node .autopilot/buffer.mjs mark <file> scheduled --ids <ids> --channels <channels that succeeded>`.
   If every channel of a post failed: `node .autopilot/buffer.mjs mark <file> failed --error "<Buffer's message>"`.
   A post where only some channels succeeded stays `approved` with `buffer_done`, so the next run sends only the missing channels.
6. Common Buffer errors: Instagram/TikTok/YouTube need an image or video; an Instagram feed post with one video must be a reel (the plan sets this); a disconnected channel must be reconnected in Buffer by the user; a rate limit -> stop and continue on the next run.

## publisher: postiz
1. `node .autopilot/postiz.mjs publish --dry-run` on a manual run to show what goes out, then `node .autopilot/postiz.mjs publish`. It marks files `scheduled` or `failed`.
2. Failed posts: caption too long -> shorten, set back to `approved`, publish again; channel not in config -> `node .autopilot/postiz.mjs channels --write`; 401 -> API key wrong, tell the user. Retry once.

## publisher: manual
Write `content/ready-<date>.md`: every approved post grouped by date, caption in a copy-ready block, media file names. Mark each one `scheduled` with `node .autopilot/buffer.mjs mark <file> scheduled`.

## Finish
- Reply: how many scheduled, on which channels and dates, what is waiting for media, and anything that failed.
- If the folder is a git repo, commit `content/` with message `content: schedule N posts`.
