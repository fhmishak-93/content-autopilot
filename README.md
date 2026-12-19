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
  SEKALI SAHAJA            SETIAP BULAN (agensi, 2-3 hari)            SETIAP ISNIN (automatik)
  ─────────────            ───────────────────────────────            ────────────────────────
  1. Pasang (link)         /content-month                             /content-weekly
  2. /autopilot-setup        ├─ rancang & tulis ±20 post (draft)        ├─ isi semula Buffer (had 10)
     ├─ brand.md             ├─ cadangan → proposals/2027-01.html       ├─ padankan media baru dari Drive
     ├─ sambung Buffer       ├─ klien balas ikut nombor post            ├─ statistik & dashboard
     ├─ uji 1 post           └─ klien OK → approve semua → Buffer       └─ laporan → reports/weekly-*.md
     └─ hidupkan jadual

  HUJUNG BULAN: /content-report → reports/report-2027-01.md (untuk klien / invois)
```

Panduan penuh (peranan, garis masa bulanan, dua cara setup): [WORKFLOW.md](WORKFLOW.md).

| Arahan | Fungsi |
|---|---|
| `/autopilot-setup` | Setup pertama: profil brand, Buffer, channel, jadual |
| `/content-month` | Kitaran bulanan: sediakan sebulan, jana cadangan untuk klien, pembetulan ikut nombor, dan bila OK terus jadualkan |
| `/content-weekly` | Larian mingguan automatik: isi semula Buffer, media baru, statistik, dashboard |
| `/content-plan` | Rancang post (sebulan atau seminggu) |
| `/content-create` | Tulis semua caption dari plan, atau dari topik yang anda beri |
| `/content-publish` | Hantar semua post `approved` ke Buffer |
| `/content-report` | Laporan bulanan untuk klien |
| `/content-dashboard` | Dashboard semua klien dalam satu halaman |
| `/media-sync` | Semak media baru / belum guna dalam Google Drive klien |

**Approval:** klien approve sekali sebulan melalui cadangan bulanan; tiada apa keluar sebelum ditanda `approved`. Mahu cara mingguan lama? `"cadence": {"mode": "weekly"}`, dan `"approval": "auto"` untuk jalan 100% sendiri.

---

## 2 cara setup

| | **A. Cloud agensi** | **B. Cloud klien** |
|---|---|---|
| Pasang | `init.sh --agency` (Claude ikut INSTALL.md bila anda kata "untuk agensi") | `init.sh` biasa |
| Repo | Satu repo GitHub peribadi agensi, setiap klien `clients/<nama>/` | Satu repo untuk klien tu sahaja |
| Akaun Claude | Agensi | Klien (agensi diberi akses) |
| Jadual | Satu scheduled task `/content-weekly` untuk semua klien | Scheduled task dalam claude.ai klien |
| Buffer | Connector Claude agensi mesti boleh nampak Buffer setiap klien, atau ditukar ikut klien (lihat WORKFLOW.md) | Connector Claude klien → Buffer klien, terus jalan |
| Dashboard | Semua klien dalam satu halaman | Satu klien |

Kedua-dua cara juga boleh jalan di laptop/PC (cron atau Task Scheduler), tapi hanya bila komputer hidup. Di cloud, benarkan `uploads.buffer.com` (dan `www.googleapis.com` untuk Drive) dalam rangkaian environment.

**Had pelan percuma Buffer:** 3 channel dan 10 post terjadual pada satu masa. Bulan ±20 post masuk berperingkat: 10 bila klien OK, baki diisi setiap Isnin. Sistem semak akaun Buffer sebelum hantar, jadi post tak akan tersalah akaun.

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
│  ├─ plan-2027-01.md
│  └─ posts/2027-01-06-0900-tips-jaga-kulit.md
├─ proposals/                2027-01.html (cadangan bulanan untuk klien) + 2027-01.txt (WhatsApp)
├─ media/                    drive-index.json (bank media Drive) + fail local
├─ reports/
├─ .autopilot/               buffer.mjs, drive.mjs, proposal.mjs, dashboard.mjs + skrip jadual
└─ .claude/skills/           9 skill
```

Cara A (agensi): fail di atas berada dalam `clients/<nama>/`, manakala `.autopilot/`, `.claude/` dan `CLAUDE.md` di root repo (sekali untuk semua klien).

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
node .autopilot/proposal.mjs 2027-01          # jana cadangan bulanan untuk klien

# Cara A (agensi): tambah --ws untuk pilih klien, dan dashboard semua klien
node .autopilot/buffer.mjs --ws clients/kedai-kek plan
node .autopilot/dashboard.mjs clients --out dashboard.html
bash .autopilot/init.sh --add-client klinik-gigi
```

Postiz (pilihan): set `"publisher": "postiz"`, letak `POSTIZ_API_KEY` dalam `.env`, kemudian:

```bash
node .autopilot/postiz.mjs channels --write
node .autopilot/postiz.mjs publish --dry-run
```
