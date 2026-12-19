# Aliran kerja Content Autopilot

Untuk klien, partner dan pasukan. Versi visual (boleh dikongsi): `docs/aliran-kerja.html`.

## Gambaran ringkas

```
Profil brand ─┐
              ├─► Claude rancang & tulis draf ─► Klien semak ("OK") ─► Buffer ─► Instagram / Facebook / TikTok
Google Drive ─┘           ▲                                                         │
 (gambar/video)           └──────────── views & prestasi → laporan & plan ◄─────────┘
```

## Siapa buat apa

| Pihak | Tanggungjawab |
|---|---|
| **Klien** | Beri maklumat bisnes sekali. Letak gambar dan video dalam Google Drive. Semak cadangan bulanan dan balas "OK" atau pembetulan. Maklumkan promo baru. |
| **Agensi (kita)** | Setup sistem dan Buffer. Semak draf sebelum dihantar kepada klien. Pantau dashboard. Hantar laporan bulanan. |
| **Claude** | Rancang topik, tulis caption dalam suara brand, dan padankan media dari Drive. Tidak mereka harga, testimoni atau dakwaan. |
| **Buffer** | Simpan post yang dah approve, siarkan ikut jadual, dan kumpul views. |

## Kitaran bulanan

Konten disediakan **sebulan sekali**. Agensi ambil 2–3 hari untuk siapkan semua post bulan depan, hantar satu cadangan kepada klien, dan sebaik klien OK, semuanya terus dijadualkan.

| Bila (contoh) | Siapa | Apa |
|---|---|---|
| 20hb – 22hb | Agensi | `/content-month`: tanya promosi/acara bulan depan, rancang dan tulis semua post (±20), padankan media dari Drive. |
| 23hb | Agensi | Sistem jana **cadangan bulanan** (`proposals/2027-01.html`): kalendar + semua post bernombor, mudah dibaca di telefon. Hantar link atau fail kepada klien, berserta ringkasan WhatsApp. |
| 23hb – 26hb | Klien | Balas "OK semua", atau ikut nombor: *"No. 5 tukar harga RM39"*, *"No. 12 buang"*. |
| Selepas pembetulan | Agensi | Claude ubah post yang disebut sahaja dan jana semula cadangan. |
| Klien kata OK | Agensi | *"Klien OK, approve bulan Januari"*: semua post jadi `approved` dan terus dihantar ke Buffer. |
| Setiap Isnin | Automatik | `/content-weekly`: tambah baki post ke Buffer (had 10), padankan media baru dari Drive, kemaskini statistik, dashboard dan laporan. |
| Hujung bulan | Agensi | `/content-report`, hantar laporan kepada klien, dan mula kitaran bulan seterusnya. |

Post yang belum approve **tidak akan keluar**. Post yang perlukan gambar atau video yang belum ada akan **menunggu**: klien dapat brief ringkas dalam cadangan (tanda jingga), dan post diteruskan oleh larian Isnin sebaik fail masuk Drive.

**Kenapa ada larian Isnin?** Buffer percuma simpan hanya 10 post dijadual pada satu masa, sedangkan sebulan ada ±20. Bila klien OK, 10 post terawal masuk terus; setiap Isnin sistem isi semula baki yang sudah approved. Klien hanya approve **sekali** sebulan. Dengan Buffer berbayar, semua masuk sekaligus.

Mahu tulis setiap minggu seperti dahulu? Letak `"cadence": {"mode": "weekly"}` dalam config: larian Isnin akan tulis post minggu depan juga.

## Onboarding klien baru (hari pertama)

1. Agensi setup **satu akaun Buffer untuk setiap klien** (percuma, 3 channel), kemudian sambungkan Instagram, Facebook dan TikTok klien. Klien log masuk ke akaun media sosial mereka sendiri masa menyambung, jadi kata laluan tak dikongsi.
2. Dalam Claude yang akan menjalankan workspace klien tu: Settings → Connectors → **Buffer** → Connect, guna akaun Buffer **klien tersebut**.
3. Buka Claude Code dan tampal: `Set up Content Autopilot dari https://github.com/fhmishak-93/content-autopilot`
4. `/autopilot-setup`: temubual bisnes 15 minit, pilih channel Buffer, uji satu post, hidupkan jadual mingguan. Dalam cara A (agensi), ia cipta folder `clients/<nama>/` dahulu.
6. Mula kitaran bulanan pertama: `/content-month`.
5. Klien kongsi satu folder Google Drive untuk gambar dan video.

## Dua cara setup

Kod sama, dua tempat jalan. Pilih ikut siapa pegang akaun Claude dan Buffer.

### A. Cloud agensi (semua klien dalam Claude anda)
- **Satu repo GitHub peribadi** milik agensi, dipasang dengan `init.sh --agency`. Setiap klien satu folder: `clients/kedai-kek/`, `clients/klinik-gigi/`, ...
- Klien baru: `/autopilot-setup` → sistem cipta `clients/<nama>/` dan buat temubual brand.
- **Satu scheduled task** di claude.ai/code (prompt `/content-weekly`, setiap Isnin) jalan untuk **semua** klien. Masalah pada satu klien tak hentikan yang lain.
- Dashboard pasukan untuk semua klien, dan dashboard berasingan untuk setiap klien. Kedua-duanya boleh dibuka di telefon.
- Klien tak perlu Claude. Mereka cuma terima cadangan bulanan dan balas.
- **Perkara Buffer:** connector Buffer dalam Claude anda log masuk ke **satu** akaun Buffer. Sistem hanya hantar untuk klien yang Buffer organization-nya kelihatan dalam akaun tu; klien lain dilangkau dengan amaran (tiada post tersalah akaun). Jadi untuk cara A:
  - paling lancar: channel klien diletakkan dalam Buffer yang akaun anda boleh akses (contohnya Buffer berbayar agensi, atau klien jemput anda ke Buffer mereka). Sila semak pelan Buffer yang membenarkan ini; pelan percuma tiada ahli pasukan;
  - dengan Buffer percuma setiap klien: tukar connector Buffer ke akaun klien tu, kemudian jalankan publish untuk klien tu sahaja. Sesuai kerana approval hanya sebulan sekali, tetapi top-up mingguan perlu ditukar juga.

### B. Cloud klien (Claude klien sendiri)
- **Satu repo GitHub untuk klien tu sahaja**, dipasang dengan `init.sh` biasa, dalam akaun claude.ai klien.
- Connector Buffer dalam Claude klien log masuk ke Buffer klien, jadi larian automatik jalan tanpa ditukar.
- Scheduled task `/content-weekly` dibuat dalam akaun claude.ai klien.
- Agensi perlu akses: klien tambah agensi sebagai collaborator repo GitHub, dan agensi jalankan `/content-month` dalam sesi Claude Code klien (atau klien sendiri jalankan).
- Sesuai bila klien mahu pegang semua akaun sendiri, atau bila Buffer setiap klien percuma.

### Untuk kedua-dua cara
- Rangkaian cloud environment mesti benarkan `uploads.buffer.com` (muat naik gambar/video ke Buffer) dan `www.googleapis.com` jika guna media Google Drive.
- Sistem semak akaun Buffer sebelum hantar. Kalau connector log masuk ke Buffer klien lain, tiada apa dihantar.
- Boleh juga jalan di laptop/PC (bukan cloud) dengan cara yang sama; jadual automatik hanya jalan bila komputer hidup.

## Dua dashboard

| | Dashboard pasukan | Dashboard klien |
|---|---|---|
| Untuk | Tim agensi sahaja | Setiap klien, bisnes mereka sahaja |
| Isi | Semua klien, status, draf, post gagal dan ralat, kalendar | Views & followers, post sudah keluar dan akan datang, perkara yang klien perlu buat |
| Dikemaskini | Setiap Isnin dan bila diminta | Setiap Isnin dan bila diminta |

Klien tidak nampak klien lain atau masalah teknikal. Jangan hantar dashboard pasukan kepada klien. Dashboard klien dikongsi melalui link claude.ai (anda yang kongsi) atau dihantar sebagai fail HTML.

## Had yang perlu diketahui

- **Buffer percuma (setiap klien):** 3 channel dan 10 post dijadual pada satu masa. Bulan yang ada ±20 post masuk dalam 2–3 gelombang (bila OK, kemudian setiap Isnin).
- **Buffer API:** kira-kira 1,000 panggilan sebulan untuk satu akaun. Satu post biasanya guna 1–3 panggilan.
- **Instagram dan TikTok** wajib ada gambar atau video. Post teks sahaja hanya untuk Facebook, X dan Threads.
- **Followers** tidak diberi oleh Buffer. Laporan tunjuk views (impressions/reach). Angka followers boleh dimasukkan secara manual.
- **Larian automatik local** hanya jalan bila komputer hidup. Untuk jadual yang jalan walaupun komputer tutup, guna cloud (claude.ai/code).
