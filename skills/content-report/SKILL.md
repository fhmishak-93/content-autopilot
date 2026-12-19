---
name: content-report
description: Monthly client report - what was planned, written, approved and published, per channel and pillar, plus next month's focus. Use when asked for a report, monthly summary, or before invoicing a client.
---

# Monthly report

**Which client.** In an agency workspace (a `clients/` folder exists), work in one client folder `clients/<slug>/` (from the user's words; ask if unclear): all paths below are inside it, and every `node .autopilot/...` command gets `--ws clients/<slug>`.

1. Period: last calendar month unless the user gives one.
2. Read every file in `content/posts/` dated in that period. Count by `status`, by channel, by pillar. List failures.
3. If `publisher` is `buffer`, call `get_aggregated_post_metrics` for the period (per channel) and say these are Buffer figures. If `publisher` is `postiz`, run `node .autopilot/postiz.mjs analytics --days <days in the period>` and use `reports/analytics.json`: total views and new followers, and per channel. Say these are Postiz figures and each platform counts differently.
   Also if the user gives performance numbers (reach, likes, followers, leads, sales), or a connected analytics tool can provide them, add them. Never invent numbers; if there are none, say "Prestasi: belum disambung" and suggest where to get them (Postiz analytics, Meta Business Suite, TikTok Studio).
4. Write `reports/report-<YYYY-MM>.md` in the config language, short and client-friendly:
   - Ringkasan (3 baris)
   - Jumlah post dihantar, ikut platform (jadual)
   - Pillar & contoh 3 post terbaik (baris pertama setiap satu)
   - Isu & tindakan
   - Fokus bulan depan (3 cadangan berdasarkan brand.md dan apa yang sudah dibuat)
5. Reply with the summary and the file path.
