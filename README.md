# Markas Agent: ROI Resources (BinaLab · Meney Gaming · Cipta Robo · EHNAKAMA · GilaPips · LAKAR)

Dashboard 3D berbentuk **menara ROI Resources** (syarikat induk). Setiap venture (anak syarikat) satu tingkat: Meney Gaming (aras jalan), BinaLab, Cipta Robo, EHNAKAMA, GilaPips, LAKAR, dan **Pejabat CEO** di tingkat paling atas, tempat Nadi (Virtual CEO ROI Resources) duduk. Setiap tingkat ada susun atur sendiri ikut jenis venture (medan `tema` dalam `markas.config.js`). Setiap venture ada seorang ketua (`ketua: true`) yang naik lif ke Pejabat CEO untuk mesyuarat dengan Nadi bila perlu. Setiap agent dipaparkan sebagai pekerja di pejabat. Mereka menaip bila sibuk, berjalan bila senggang, dan "!" merah muncul bila perlu keputusan Danial.

**Live:** https://office-ai-agent-tawny.vercel.app
**Semakan backend:** https://office-ai-agent-tawny.vercel.app/api/health

---

## 1. Guna dashboard

| Butang / tindakan | Fungsi |
|---|---|
| **Data contoh / ● Hidup** (kanan atas) | Tukar antara simulasi dan status sebenar. Mod Hidup minta **kod akses** sekali (`MARKAS_VIEW_CODE`). |
| **✨ Cantik / ⚡ Laju** | Kualiti grafik. Laju = tanpa bayang-bayang, untuk phone yang berat (bertukar sendiri kalau perlu). |
| **📋 Laporan** | Laporan hari ini dari Nadi. Mod Hidup: butang ↻ Rumus sekarang, 📨 Hantar ke Telegram, ⚙️ Sambung Telegram. |
| Panel tingkat di kiri (**HQ, 6…1, Semua**) | Zum ke tingkat. Titik merah = ada perlu keputusan. Boleh juga tekan terus bangunan atau papan tanda. |
| Avatar staf (bawah) / **👥 Semua staf** | Panel detail: sedang buat, report terakhir, aktiviti terkini, perlu keputusan. |
| **✓ Tandakan selesai** | Padam "perlu keputusan" (disimpan di server dalam mod Hidup). |

**Pasang sebagai app di iPhone:** buka laman dalam Safari → butang Kongsi → **Add to Home Screen**. Markas buka skrin penuh dengan ikon ROI sendiri.

Jam dan cuaca ikut **waktu Malaysia** dan **cuaca sebenar Pasir Tumboh**. Untuk uji, tambah pada URL:
`?jam=21` (malam), `?jam=19` (senja), `?cuaca=hujan`, `?cuaca=ribut`, `?cuaca=mendung`.

### Cipta Robo: makmal R&D NURI (simulasi)

- Pilih tab **Cipta Robo** untuk zum ke makmal 3D.
- **Muhafiz** mensimulasikan ujian hardware; **Reka** (website, 3D & reka bentuk NURI). Status dan tugas masih simulasi.
- Meja eksperimen besar menempatkan model Nuri 3D dengan pergerakan kepala, kedipan mata, dan skrin eksperimen berlabel **SIMULASI**.
- Ini **animasi demo sahaja**, bukan latihan model AI, bukan ujian hardware sebenar, dan tidak mengawal robot fizikal. Dalam mod Hidup, kedua-dua agent tidak mempunyai status automatik sehingga sambungan backend disediakan.

---

### Venture ON HOLD dan fokus Nadi

Buat masa ini (29 Nov 2026) **Nadi lead Meney Gaming dan BinaLab sahaja**. **Cipta Robo, EHNAKAMA, GilaPips dan LAKAR on hold** sehingga diberitahu: tingkat gelap dengan papan ON HOLD, tiada staf, tiada dalam laporan Nadi, dan tiada notifikasi Telegram dari venture itu.

Ubah dalam `markas.config.js`:
- `status: "hold"` pada pejabat = tangguh. Buang baris itu untuk buka semula.
- `fokus: ["meney", "binalab"]` = pejabat yang Nadi lead. Tambah id pejabat untuk Nadi lead juga.

---

## 2. Jalankan di komputer (untuk developer)

```bash
npm install
```

```bash
npm run dev
```

Buka alamat yang keluar (biasanya http://localhost:5173). Mod Data contoh berfungsi terus.
`/api` hanya berfungsi di Vercel (atau dengan `vercel dev`).

```bash
npm run build
```

Setiap `git push` ke `main` akan dideploy automatik oleh Vercel.

---

## 3. Tambah, buang atau namakan semula agent

Semua dalam **satu fail sahaja: `markas.config.js`**. Penerangan setiap medan ada di atas fail itu.

Contoh tambah agent baru di pejabat Meney:

```js
{ id: "hana", nama: "Hana", pejabat: "meney", peranan: "Kutipan & bayaran", warna: "#F2C14E",
  rambut: "tudung", warnaRambut: "#F4A6B8",
  tugas: ["Semak bayaran tertunggak", "Hantar peringatan invois"] },
```

- `id`: huruf kecil, tanpa jarak. Ia juga digunakan oleh agent bila hantar status.
- Meja, kerusi dan saiz bangunan akan disusun sendiri ikut bilangan agent.
- Kalau ada kesilapan (ID berulang, pejabat tiada), header tunjuk **"⚠ semak markas.config.js"**. Dashboard tak akan crash.
- Teks whiteboard BinaLab dan papan promo Meney: medan `papanPesan` pada pejabat.

---

## 4. Hantar status dari agent

Setiap agent (Apps Script, skrip, n8n, Claude, apa-apa) hantar **POST** ke `/api/status`:

```
POST https://office-ai-agent-tawny.vercel.app/api/status
Authorization: Bearer <MARKAS_AGENT_KEY>
Content-Type: application/json

{
  "agent": "bina",                         // wajib, mesti ada dalam markas.config.js
  "sedang": "Kira ringkasan pipeline",     // apa sedang buat (maks 200 aksara)
  "sibuk": true,                           // true = sibuk (menaip), false = sedia
  "report": "Pipeline MY: ...",            // pilihan: report terakhir (maks 4000 aksara)
  "keputusan": "Setuju diskaun 15%?"       // pilihan: perlu keputusan Danial; null = padam
}
```

Medan yang tidak dihantar akan kekal dengan nilai lama. Contoh dari Terminal Mac (kunci ditanya secara tersembunyi):

```bash
read -s "KUNCI?Tampal MARKAS_AGENT_KEY, kemudian tekan Enter: "
```

```bash
curl -X POST https://office-ai-agent-tawny.vercel.app/api/status -H "Authorization: Bearer $KUNCI" -H "Content-Type: application/json" -d '{"agent":"riza","sedang":"Ujian","sibuk":false}'
```

Jawapan `{"ok":true,...}` = berjaya. Dashboard mod Hidup kemas kini dalam ~20 saat.

| Alamat | Kunci | Fungsi |
|---|---|---|
| `POST /api/status` | `Authorization: Bearer MARKAS_AGENT_KEY` | Agent hantar status |
| `GET /api/status` | `x-markas-code: MARKAS_VIEW_CODE` | Dashboard baca semua status |
| `GET /api/log?agent=bina` | `x-markas-code` | 50 aktiviti terakhir |
| `POST /api/decision` `{"agent":"kai"}` | `x-markas-code` | Tandakan keputusan selesai |
| `POST /api/nadi` | `x-markas-code`, `Bearer MARKAS_AGENT_KEY` atau `Bearer CRON_SECRET` | Nadi rumus laporan harian |
| `GET /api/health` | tiada | Semak backend sedia + cadangan kunci rawak |

---

## 5. Agent yang sudah hidup

| Agent | Di mana | Apa | Panduan |
|---|---|---|---|
| **Hakim** (id `bina`) | Google Apps Script (akaun Danial) | Setiap hari 8:00 pagi: ringkasan tracker prospek MY + Global | `agents/bina/CARA-PASANG.md` |
| **Lina + Faris** | Google Apps Script "Meney – Markas" | Setiap jam 9 pagi–11 malam: jualan, untung, tunai, repair (Firebase POS, baca sahaja) | `agents/meney/CARA-PASANG.md` |
| **Nadi** | Vercel Cron (`api/nadi.js`, `vercel.json`) | Setiap pagi ~8:30: rumus report semua agent + senarai perlu keputusan + agent senyap; dihantar ke Telegram Danial | perlu `CRON_SECRET` di Vercel |
| **Syafiq** (GilaPips) | Google Apps Script "GilaPips – Markas" | Setiap 3 jam: jumlah ahli, ahli baru, permintaan pengesahan menunggu (Firestore `gilapips`, kiraan sahaja) | `agents/gilapips/CARA-PASANG.md` |
| **Ayu** | Apps Script dalam Google Sheet tracker Deals BinaLab | Menu dalam sheet: jana sebut harga dan invois (Google Slides + PDF) dalam folder klien, isi nombor & link semula dalam tracker | `agents/ayu/CARA-PASANG.md` |
| **Telegram Bot** | `api/telegram.js` + Apps Script | Nadi → Danial (laporan pagi, keputusan dengan butang Setuju/Tolak), Faris → Amirul (follow-up repair + WhatsApp), Hakim → Fakhri (5 prospek + WhatsApp) | `agents/TELEGRAM.md` |

Agent lain masih guna data contoh sehingga disambung. Agent boleh hantar `angka` (maks 8 nombor ringkas) bersama status: dipapar di dinding skrin Pejabat CEO; `transaksiHari` Lina cetus pelanggan 3D masuk Meney.

---

## 6. Rahsia dan keselamatan

- Semua rahsia disimpan **di Vercel → Settings → Environment Variables** sahaja (lihat `.env.example`):
  - `MARKAS_AGENT_KEY`: untuk agent hantar status
  - `MARKAS_VIEW_CODE`: kod akses dashboard
  - `CRON_SECRET`: supaya hanya Vercel Cron boleh cetus Nadi
  - `KV_REST_API_URL`, `KV_REST_API_TOKEN`: diisi automatik oleh Upstash
  - `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_DANIAL` (pilihan): Telegram Bot (lihat `agents/TELEGRAM.md`)
- Tukar kunci: buka `/api/health`, salin `cadanganKunciRawak`, Edit di Vercel, kemudian **Redeploy**. Ingat kemas kini kunci dalam Script Properties agent juga.
- Jangan commit ID Sheet, data prospek, data pelanggan atau kunci. **Repo ini public.**
- Agent hanya hantar **ringkasan**. Data mentah kekal di sumbernya (Google Sheet, Firebase POS).

---

## 7. Struktur projek

```
markas.config.js     pejabat + agent (satu-satunya tempat untuk ubah)
index.html           kerangka halaman
src/main.js          sambung semua bahagian + gelung animasi
src/scene/           dunia 3D: bangunan, perabot, pekerja, cuaca, siang/malam
src/ui/ui.js         tab, roster, panel detail, gelembung, notis
src/live/live.js     mod Hidup: baca /api, kod akses
src/sim/             data contoh, pekerja berjalan, pelanggan Meney
api/                 backend (Vercel Functions + Upstash Redis)
agents/bina/         skrip Apps Script agent Hakim + panduan
logos/               logo BinaLab dan Meney (SVG)
prototaip/           prototaip asal (rujukan sahaja)
```

Teknologi: Vite, three.js 0.187, Vercel Functions, Upstash Redis (pelan percuma).

---

## Riza V2 — OpenStreetMap prospecting (kod tersedia; belum diaktifkan)

Riza (agent ID `riza`) kini menggunakan **OpenStreetMap melalui Overpass API awam**. Tiada Google Cloud Console, Google Places API key atau model AI berbayar diperlukan. Skrip di [`agents/riza/Code.gs`](agents/riza/Code.gs) membaca data perniagaan OSM pada kawasan kecil, memeriksa pendua, dan menulis sehingga **5 calon prospek setiap hari** ke tab **`Riza OSM Leads`**. Jika `MARKAS_AGENT_KEY` dikonfigurasi, ia menghantar **ringkasan sahaja** ke Virtual Office. Tiada outreach automatik.

**[Panduan pemasangan lengkap Riza V2](agents/riza/CARA-PASANG.md).** Tetapan wajib hanya ID Google Sheet dan `RIZA_ENABLE=YES`, selain keizinan Apps Script. Opsyen: akses Markas melalui rahsia Vercel. Jadual harian mesti diaktifkan pengguna melalui `pasangJadual`. Data © OpenStreetMap contributors (ODbL). Overpass awam tertakluk had dan boleh offline: hanya sesuai untuk eksperimen ringan, bukan SLA production.

