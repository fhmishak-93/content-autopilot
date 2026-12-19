---
name: content-plan
description: Plan the next week (or a given period) of social media posts for this business, balanced across content pillars, into content/plan-YYYY-Www.md. Use when asked to plan content, make a content calendar, or as step 1 of /content-weekly.
---

# Plan content

**Which client.** In an agency workspace (a `clients/` folder exists), work in one client folder `clients/<slug>/` (from the user's words; ask if unclear): all paths below are inside it, and every `node .autopilot/...` command gets `--ws clients/<slug>`.

1. Read `brand.md` and `autopilot.config.json`. If `brand.md` is still mostly empty, stop and suggest `/autopilot-setup`.
2. Period: next Monday-Sunday unless the user gives one. Use the config timezone.
3. Look at the last 4 weeks of `content/posts/` (titles, pillars, hooks) so you do not repeat topics, and at any notes the user left in `content/ideas.md` (use those first).
4. Make `cadence.postsPerWeek` slots on `cadence.days` at `cadence.time`. Spread pillars evenly; at most 1 in 5 posts is a hard sell. Add a local moment if one falls in the period (cuti umum, Ramadan, raya, merdeka, 11.11, payday 25hb...).
5. Write `content/plan-<ISO year>-W<week>.md`:

```
# Plan minggu 2027-W02 (6-12 Jan)
| # | Tarikh & masa | Saluran | Pillar | Topik | Hook | Media |
|---|---------------|---------|--------|-------|------|-------|
| 1 | Isn 6/1 09:00 | instagram, facebook | tips | ... | ... | gambar produk / tiada |
```

Channels: only names that exist under `channels` in the config. Pick per post what fits (video ideas -> tiktok/reels only if those channels exist).
6. Reply with the table and one line: "Jalankan /content-create untuk tulis semua post."
