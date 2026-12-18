---
name: content-publish
description: Send every approved post in content/posts/ to the scheduler (Postiz by default) so it goes out at its date. Use when asked to publish, schedule or post the approved content, or as the last step of /content-weekly in auto mode.
---

# Publish approved posts

1. Read `publisher` in `autopilot.config.json`.

## publisher: postiz (default)
2. Run `node .autopilot/postiz.mjs publish --dry-run` first when this is a manual run, and show how many posts would go and to which channels. Proceed if the user asked to publish (no second confirmation needed when they already said publish/schedule). In a headless scheduled run, skip the dry run.
3. Run `node .autopilot/postiz.mjs publish`. It only sends files with `status: approved`, then marks them `scheduled` (or `failed` with an `error:` line).
4. For each `failed` post, read the error and fix what you can:
   - caption too long -> shorten it, set status back to `approved`, publish again;
   - channel not in config -> run `node .autopilot/postiz.mjs channels --write`;
   - missing settings for a platform -> add them under `channels.<name>.settings` in the config;
   - 401 -> the API key in `.env` is wrong or expired: tell the user, do not touch `.env`.
   - needs media -> run /media-sync; attach a fitting Drive file if there is one, otherwise leave it and list it for the user;
   - Drive 403/404 while downloading -> the file or folder is no longer shared by link: tell the user.
   Retry once. Anything still failing: list it for the user.

## publisher: composio
2. For each `status: approved` post, use the connected Composio tools for that platform to create or schedule the post with the caption and media. Then set `status: scheduled` (or `failed` + `error:`). If no Composio tools are connected, stop and say so.

## publisher: manual
2. Write `content/ready-<date>.md`: every approved post, grouped by date, with the caption in a copy-ready block. Set them `status: scheduled`.

## Finish
- Reply: how many scheduled, on which channels and dates, and anything that failed.
- If the folder is a git repo, commit `content/` with message `content: schedule N posts`.
