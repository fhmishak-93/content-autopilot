# Content Autopilot

> **Claude Code:** if a user gave you this link to set up Content Autopilot, follow [INSTALL.md](INSTALL.md).

Sistem automasi content media sosial yang berjalan dalam **Claude Code**. Satu link, pasang di mana-mana: laptop anda, PC klien di office, atau cloud (claude.ai/code). Sama untuk semua jenis bisnes.

Claude **rancang → tulis → (anda approve) → jadualkan** post ke Instagram, Facebook, TikTok, LinkedIn, X, YouTube, Threads dan lain-lain melalui **Postiz**. Composio atau mod manual (copy-paste) pun boleh.

---

## Cara pasang (30 saat)

Buka Claude Code di komputer klien (atau komputer anda), kemudian tampal:

```
Set up Content Autopilot dari https://github.com/fhmishak-93/content-autopilot
```

Claude akan baca `INSTALL.md`, clone kit, cipta folder workspace untuk bisnes tu, dan pasang semua skill. Lepas tu jalankan:

```
/autopilot-setup
```

Claude akan temubual bisnes (10 minit), sambungkan Postiz, uji satu post, dan hidupkan jadual mingguan.

**Yang perlu ada:** Claude Code (akaun Claude klien atau anda), Node.js 18+, akaun Postiz (cloud atau self-hosted) dengan akaun media sosial klien disambung di dalamnya.

---

## Aliran kerja

```
  SEKALI SAHAJA                     SETIAP MINGGU (automatik, Isnin 8:45 pagi)
  ─────────────                     ──────────────────────────────────────────
  1. Pasang (link)                  /content-weekly
  2. /autopilot-setup                 ├─ /content-plan    → content/plan-2027-W02.md
     ├─ brand.md (temubual)           ├─ /content-create  → content/posts/*.md (draft)
     ├─ sambung Postiz                └─ laporan          → reports/weekly-*.md
     ├─ uji 1 post
     └─ hidupkan jadual              ANDA / KLIEN (5 minit)
                                       semak draf → "approve semua" → /content-publish
                                                                  → Postiz jadualkan & post

  SETIAP BULAN: /content-report → reports/report-2027-01.md (untuk klien / invois)
```

| Arahan | Fungsi |
|---|---|
| `/autopilot-setup` | Setup pertama: profil brand, Postiz, channel, jadual |
| `/content-weekly` | Larian mingguan penuh (yang dijadualkan automatik) |
| `/content-plan` | Rancang post minggu depan |
| `/content-create` | Tulis semua caption dari plan, atau dari topik yang anda beri |
| `/content-publish` | Hantar semua post `approved` ke Postiz |
| `/content-report` | Laporan bulanan untuk klien |
| `/content-dashboard` | Dashboard semua klien dalam satu halaman |

**Approval:** `"approval": "manual"` (default) — tiada apa keluar sebelum ditanda `approved`. Tukar ke `"auto"` bila klien dah yakin, dan sistem jalan 100% sendiri.

---

## 3 cara guna

| Situasi | Di mana | Jadual automatik |
|---|---|---|
| **Anda urus banyak klien** dari PC sendiri | `~/ContentAutopilot/<klien>/` — satu folder satu klien | cron (Mac/Linux) atau Task Scheduler (Windows), satu jadual setiap folder |
| **Pasang di laptop/PC klien** | `~/ContentAutopilot/<bisnes>/` di komputer klien, guna Claude klien | Sama, di komputer klien (komputer mesti hidup waktu jadual) |
| **Cloud** (claude.ai/code) | Satu repo GitHub peribadi untuk setiap klien | Scheduled task di Claude Code dengan prompt `/content-weekly` — jalan walaupun komputer tutup |

API key Postiz disimpan dalam `.env` (local) atau sebagai network secret untuk `api.postiz.com` (cloud). Tidak pernah di-commit.

---

## Dashboard

`/content-dashboard` (atau `node .autopilot/dashboard.mjs`) hasilkan `dashboard.html`. Buka dalam browser.

- **Semua klien dalam satu paparan** bila folder klien berada di bawah folder yang sama (contoh `~/ContentAutopilot/`). Dashboard disimpan di folder induk tu.
- **Views dan followers baru** (30 hari) untuk setiap klien dan jumlah semua klien, dari analitik Postiz. Halakan tetikus pada angka untuk pecahan ikut platform.
- Status setiap klien: 🟢 lancar, 🟠 perlu tindakan, 🔴 masalah. Ia mengesan post gagal, draf yang belum approve, setup yang belum lengkap, larian mingguan yang tak jalan, dan minggu yang tiada post.
- Senarai post gagal berserta ralatnya.
- Kalendar 14 hari untuk semua klien.

Dashboard dijana semula setiap kali larian mingguan siap. Tak perlukan server atau langganan.

**Di telefon:** kalau Claude Code anda ada connector artifacts claude.ai, dashboard juga dikemaskini ke satu halaman peribadi di claude.ai (link yang sama setiap minggu, hanya anda boleh buka). Buka melalui app Claude atau browser.

---

## Struktur workspace (satu bisnes)

```
<bisnes>/
├─ CLAUDE.md                 peraturan untuk Claude dalam folder ni
├─ brand.md                  suara, audiens, offer, pillar  ← jantung sistem
├─ autopilot.config.json     bahasa, kekerapan, approval, channel
├─ .env                      POSTIZ_API_KEY (rahsia)
├─ content/
│  ├─ ideas.md               (pilihan) idea klien, diguna dulu
│  ├─ plan-2027-W02.md
│  └─ posts/2027-01-06-0900-tips-jaga-kulit.md
├─ media/                    gambar/video untuk post
├─ reports/
├─ .autopilot/               postiz.mjs + skrip jadual
└─ .claude/skills/           6 skill
```

Format satu post:

```markdown
---
date: 2027-01-06T09:00:00+08:00
channels: [instagram, facebook]
status: draft            # draft → approved → scheduled | failed
media: [media/produk-1.jpg]
---
Caption di sini, betul-betul macam yang akan keluar.
```

---

## Kemaskini sistem untuk semua klien

Ubah kit ini di GitHub, kemudian di setiap workspace minta Claude: *"Update Content Autopilot dari link yang sama"*. Skill dan skrip dikemaskini; `brand.md`, config, `.env` dan post klien tidak disentuh.

## Alat baris arahan (pilihan)

```bash
node .autopilot/postiz.mjs check              # uji API key, senarai channel
node .autopilot/postiz.mjs channels --write   # simpan channel ke config
node .autopilot/postiz.mjs publish --dry-run  # lihat apa yang akan dihantar
node .autopilot/postiz.mjs publish            # hantar semua yang approved
node .autopilot/postiz.mjs status             # kiraan ikut status
node .autopilot/postiz.mjs analytics          # tarik views & followers 30 hari
node .autopilot/dashboard.mjs                 # jana dashboard.html
```
