---
name: content-create
description: Write ready-to-publish social media posts from the latest content plan (or a topic the user gives) into content/posts/, one file per post with status draft. Use when asked to write posts or captions, or as step 2 of /content-weekly.
---

# Create posts

**Which client.** In an agency workspace (a `clients/` folder exists), work in one client folder `clients/<slug>/` (from the user's words; ask if unclear): all paths below are inside it, and every `node .autopilot/...` command gets `--ws clients/<slug>`.

1. Read `brand.md`, `autopilot.config.json` and the newest `content/plan-*.md` (or use the user's topic).
   If `media.driveFolders` is set: run `node .autopilot/drive.mjs index` and read `media/drive-index.json` (the media bank).
2. For each plan row with no post file yet, write `content/posts/<YYYY-MM-DD>-<HHMM>-<short-slug>.md`:

```
---
date: 2027-01-06T09:00:00+08:00
channels: [instagram, facebook]
status: draft
pillar: tips
media: []
title: Short title (used for TikTok/YouTube)
---
<caption exactly as it will be published>
```

   - `date` in ISO with the timezone offset of the config timezone.
   - `status` is always `draft`, except when the config `approval` is `auto`: then `approved`.
   - `media`: pick from the Drive media bank first: prefer files with an empty `usedBy`, matching the topic by subfolder, file name and description; videos for tiktok/reels posts, images otherwise; use each file once unless the user says reuse is fine. Write it as `drive:<id>` (several allowed for a carousel). Local paths under `media/` also work if that file exists.
   - If no media fits, keep `media: []` and add `visual: <one-sentence brief>` to the front matter. Such a post is not published until media is attached. List these briefs at the end of your reply so the team knows what to put in Drive.
   - A good media file can also inspire the post: if the bank has strong unused media, you may adjust a planned topic to use it.
3. Caption rules:
   - Voice, language mix, words and rules from `brand.md`. Sound like a person from this business, not an ad agency.
   - First line is the hook (stops the scroll, under 12 words).
   - Short lines, one idea per post, one clear call to action from brand.md.
   - Hashtags: 3-8 relevant ones at the end for instagram/tiktok; 0-2 for facebook/linkedin; none for x.
   - Length: X max 280 chars (if a post includes x and the caption is longer, make a separate file for x). LinkedIn can be longer and more professional. TikTok/Reels captions short.
   - Never invent prices, testimonials, results, or claims not in brand.md.
4. Reply with a compact list: date, channels, first line of each post. Then:
   - manual approval: "Semak fail dalam content/posts/. Tukar `status: approved` untuk yang OK (atau beritahu saya 'approve semua' / 'approve 1,3,4'), kemudian /content-publish."
   - auto approval: "Post sudah approved. Jalankan /content-publish."

If the user says "approve semua" or lists posts: change those files' status from `draft` to `approved` and nothing else.
