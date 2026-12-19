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
| **Klien** | Beri maklumat bisnes sekali. Letak gambar dan video dalam Google Drive. Semak draf mingguan dan balas "OK" atau pembetulan. Maklumkan promo baru. |
| **Agensi (kita)** | Setup sistem dan Buffer. Semak draf sebelum dihantar kepada klien. Pantau dashboard. Hantar laporan bulanan. |
| **Claude** | Rancang topik, tulis caption dalam suara brand, dan padankan media dari Drive. Tidak mereka harga, testimoni atau dakwaan. |
| **Buffer** | Simpan post yang dah approve, siarkan ikut jadual, dan kumpul views. |

## Rutin mingguan

| Bila | Siapa | Apa |
|---|---|---|
| Isnin 8:45 pagi | Automatik | `/content-weekly`: rancang 5 post minggu depan, tulis caption, padankan media, kemaskini dashboard. |
| Isnin – Selasa | Agensi | Semak draf dalam `content/posts/`, kemudian hantar kepada klien melalui WhatsApp atau email (copy caption atau screenshot). |
| Selasa – Rabu | Klien | Balas "OK semua" atau senaraikan pembetulan. |
| Selepas OK | Agensi | Dalam Claude Code: *"approve semua"* (atau *"approve 1, 3, 4"*), kemudian `/content-publish`. Post masuk ke Buffer. |
| Ikut jadual | Buffer | Post keluar pada tarikh dan masa yang ditetapkan. |
| Hujung bulan | Agensi | `/content-report`, kemudian hantar laporan kepada klien. |

Post yang belum approve **tidak akan keluar**. Post yang perlukan gambar atau video yang belum ada akan **menunggu**: klien dapat brief ringkas, dan post diteruskan sebaik fail masuk Drive.

## Onboarding klien baru (hari pertama)

1. Agensi setup **satu akaun Buffer untuk setiap klien** (percuma, 3 channel), kemudian sambungkan Instagram, Facebook dan TikTok klien. Klien log masuk ke akaun media sosial mereka sendiri masa menyambung, jadi kata laluan tak dikongsi.
2. Dalam Claude yang akan menjalankan workspace klien tu: Settings → Connectors → **Buffer** → Connect, guna akaun Buffer **klien tersebut**.
3. Buka Claude Code dan tampal: `Set up Content Autopilot dari https://github.com/fhmishak-93/content-autopilot`
4. `/autopilot-setup`: temubual bisnes 15 minit, pilih channel Buffer, uji satu post, hidupkan jadual mingguan.
5. Klien kongsi satu folder Google Drive untuk gambar dan video.

## Satu klien = satu Buffer = satu Claude

Connector Buffer dalam satu akaun Claude hanya log masuk ke **satu** akaun Buffer pada satu masa. Jadi:

- **Disyorkan:** workspace setiap klien dijalankan dalam Claude Code klien sendiri, dengan connector Buffer klien tu. Larian mingguan automatik jalan tanpa perlu ditukar.
- **Kalau semua klien dijalankan dari Claude agensi:** connector Buffer perlu ditukar ke akaun Buffer klien yang betul sebelum setiap larian. Ia sesuai untuk kerja manual, tapi tak sesuai untuk larian automatik.
- Sistem semak akaun Buffer sebelum hantar. Kalau connector log masuk ke Buffer klien lain, tiada apa yang dihantar.

## Had yang perlu diketahui

- **Buffer percuma (setiap klien):** 3 channel dan 10 post dijadual pada satu masa. Cukup untuk 5 post seminggu bagi satu bisnes.
- **Buffer API:** kira-kira 1,000 panggilan sebulan untuk satu akaun. Satu post biasanya guna 1–3 panggilan.
- **Instagram dan TikTok** wajib ada gambar atau video. Post teks sahaja hanya untuk Facebook, X dan Threads.
- **Followers** tidak diberi oleh Buffer. Laporan tunjuk views (impressions/reach). Angka followers boleh dimasukkan secara manual.
- **Larian automatik local** hanya jalan bila komputer hidup. Untuk jadual yang jalan walaupun komputer tutup, guna cloud (claude.ai/code).
