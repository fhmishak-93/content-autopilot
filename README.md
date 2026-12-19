# Content Autopilot

> **Claude Code:** if a user gave you this link to set up Content Autopilot, follow [INSTALL.md](INSTALL.md).

Sistem automasi content media sosial yang berjalan dalam **Claude Code**. Satu link, pasang di mana-mana: laptop anda, PC klien di office, atau cloud (claude.ai/code). Sama untuk semua jenis bisnes.

Claude **rancang → tulis → (anda approve) → jadualkan** post ke Instagram, Facebook, TikTok, LinkedIn, X, YouTube, Threads dan lain-lain melalui **Buffer** (pelan percuma: 3 channel). Postiz atau mod manual (copy-paste) pun boleh.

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

Claude akan temubual bisnes (10 minit), sambungkan Buffer, uji satu post, dan hidupkan jadual mingguan.

**Yang perlu ada:** Claude Code (akaun Claude klien atau anda), Node.js 18+, akaun Buffer dengan akaun media sosial klien disambung di dalamnya, dan connector **Buffer** dihidupkan dalam Claude (Settings → Connectors). Tiada API key diperlukan. Pilihan: folder Google Drive untuk gambar/video + Google API key.

---

## Aliran kerja

```
  SEKALI SAHAJA                     SETIAP MINGGU (automatik, Isnin 8:45 pagi)
  ─────────────                     ──────────────────────────────────────────
  1. Pasang (link)                  /content-weekly
  2. /autopilot-setup                 ├─ /content-plan    → content/plan-2027-W02.md
     ├─ brand.md (temubual)           ├─ /content-create  → content/posts/*.md (draft)
     ├─ sambung Buffer                └─ laporan          → reports/weekly-*.md
     ├─ uji 1 post
     └─ hidupkan jadual              ANDA / KLIEN (5 minit)
                                       semak draf → "approve semua" → /content-publish
                                                                  → Buffer jadualkan & post

  SETIAP BULAN: /content-report → reports/report-2027-01.md (untuk klien / invois)
```

| Arahan | Fungsi |
|---|---|
| `/autopilot-setup` | Setup pertama: profil brand, Buffer, channel, jadual |
| `/content-weekly` | Larian mingguan penuh (yang dijadualkan automatik) |
| `/content-plan` | Rancang post minggu depan |
| `/content-create` | Tulis semua caption dari plan, atau dari topik yang anda beri |
| `/content-publish` | Hantar semua post `approved` ke Buffer |
| `/content-report` | Laporan bulanan untuk klien |
| `/content-dashboard` | Dashboard semua klien dalam satu halaman |
| `/media-sync` | Semak media baru / belum guna dalam Google Drive klien |

**Approval:** `"approval": "manual"` (default) — tiada apa keluar sebelum ditanda `approved`. Tukar ke `"auto"` bila klien dah yakin, dan sistem jalan 100% sendiri.

---

## 3 cara guna

**Had pelan percuma Buffer:** 3 channel dan 10 post terjadual pada satu masa. Sistem menjadualkan lebih kurang seminggu ke hadapan, jadi had ni cukup untuk 1 klien dengan 5 post seminggu. Setiap klien ada **akaun Buffer sendiri**. Connector Buffer dalam satu Claude hanya log masuk ke satu Buffer pada satu masa, jadi jalankan workspace setiap klien dalam Claude yang disambung ke Buffer klien tu (biasanya Claude klien sendiri). Sistem semak akaun sebelum hantar.

| Situasi | Di mana | Jadual automatik |
|---|---|---|
| **Anda urus banyak klien** dari PC sendiri | `~/ContentAutopilot/<klien>/` — satu folder satu klien | cron (Mac/Linux) atau Task Scheduler (Windows), satu jadual setiap folder |
| **Pasang di laptop/PC klien** | `~/ContentAutopilot/<bisnes>/` di komputer klien, guna Claude klien | Sama, di komputer klien (komputer mesti hidup waktu jadual) |
| **Cloud** (claude.ai/code) | Satu repo GitHub peribadi untuk setiap klien | Scheduled task di Claude Code dengan prompt `/content-weekly` — jalan walaupun komputer tutup |

Buffer disambung melalui connector Claude (login sekali, tiada key). Kunci lain (Google API, Postiz jika digunakan) disimpan dalam `.env` dan tidak pernah di-commit.

---

## Media: dari Google Drive

Produksi gambar dan video dibuat **di luar sistem ni** (designer, Canva, editor video, telefon klien). Sistem hanya **ambil** media dari folder Google Drive.

1. Klien atau anda sediakan satu folder Drive. Cadangan: buat subfolder `produk/`, `testimoni/`, `video/`, `promo/` dan beri nama fail yang jelas.
2. Kongsi folder: **Anyone with the link – Viewer**.
3. Masukkan link folder dalam `autopilot.config.json`, iaitu `"media": {"driveFolders": ["https://drive.google.com/drive/folders/..."]}`. Boleh lebih dari satu folder.
4. Sekali sahaja untuk agensi: buat Google API key (Google Cloud → enable **Google Drive API** → Credentials → API key, hadkan kepada Drive API). Letak dalam `.env` sebagai `GOOGLE_API_KEY=`. Key yang sama boleh diguna untuk semua klien.

Bila menulis post, Claude baca bank media dan pilih fail yang sesuai dan belum diguna. Video diguna untuk TikTok/Reels, gambar untuk yang lain. Post merekod fail sebagai `media: [drive:<id>]`, dan fail dimuat turun hanya masa publish.

Kalau tiada media yang sesuai, post dapat brief `visual: ...` dan **menunggu**. Ia tak dihantar sehingga media dimasukkan ke Drive. Senarai brief ni boleh terus diberi kepada designer. Dashboard tunjuk berapa post yang menunggu media dan berapa fail dalam Drive yang belum diguna.

---

## Dashboard

`/content-dashboard` (atau `node .autopilot/dashboard.mjs`) hasilkan `dashboard.html`. Buka dalam browser.

- **Semua klien dalam satu paparan** bila folder klien berada di bawah folder yang sama (contoh `~/ContentAutopilot/`). Dashboard disimpan di folder induk tu.
- **Views dan followers baru** (30 hari) untuk setiap klien dan jumlah semua klien, dari analitik Buffer. Buffer memberi views (impressions/reach) tetapi bukan followers, jadi followers akan tunjuk "—" buat masa ini. Halakan tetikus pada angka untuk pecahan ikut platform.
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
├─ .env                      GOOGLE_API_KEY dll. (rahsia)
├─ content/
│  ├─ ideas.md               (pilihan) idea klien, diguna dulu
│  ├─ plan-2027-W02.md
│  └─ posts/2027-01-06-0900-tips-jaga-kulit.md
├─ media/                    drive-index.json (bank media Drive) + fail local
├─ reports/
├─ .autopilot/               buffer.mjs, drive.mjs, dashboard.mjs + skrip jadual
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
node .autopilot/buffer.mjs plan               # lihat apa yang akan dihantar ke Buffer
node .autopilot/postiz.mjs status             # kiraan post ikut status
node .autopilot/dashboard.mjs                 # jana dashboard.html
node .autopilot/drive.mjs index               # senarai media dalam Google Drive
```

Postiz (pilihan): set `"publisher": "postiz"`, letak `POSTIZ_API_KEY` dalam `.env`, kemudian:

```bash
node .autopilot/postiz.mjs channels --write
node .autopilot/postiz.mjs publish --dry-run
```
