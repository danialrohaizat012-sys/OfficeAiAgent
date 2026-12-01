# Cara pasang Ayu (sebut harga & invois BinaLab)

Ayu jana **Sebut Harga**, **Invois** dan **Resit** BinaLab (milik ROI Resources) terus dari Google Sheet
**"BinaLab | Deals & Kutipan Tracker"**, guna template **"BinaLab - Sebut Harga AUTO (jangan ubah)"**
**"BinaLab - Invois AUTO (jangan ubah)"** dan **"BinaLab - Resit AUTO (jangan ubah)"** dalam folder BINALAB di Drive.

Hasil disimpan dalam **BINALAB / Klien / <nama klien>**: satu salinan Google Slides (boleh diedit) dan satu PDF.
Ayu **tidak** hantar apa-apa kepada klien. Awak semak PDF dan hantar sendiri.

## Pasang (sekali sahaja, ~10 minit)

1. Buka Google Sheet **BinaLab | Deals & Kutipan Tracker**.
2. Menu **Extensions → Apps Script**. Tab baru terbuka.
3. Dalam editor, padam semua kod dalam `Code.gs`, kemudian tampal **seluruh** kandungan
   [`agents/ayu/Code.gs`](Code.gs) (di GitHub tekan **Raw**, kemudian salin semua).
4. Tekan ikon ⚙️ **Project Settings** (kiri) → tanda **"Show appsscript.json manifest file in editor"**.
   Kembali ke **Editor**, buka `appsscript.json`, padam isinya dan tampal kandungan
   [`agents/ayu/appsscript.json`](appsscript.json).
5. Tekan **💾 Save**. Namakan projek **Ayu – BinaLab**.
6. Kembali ke tab Google Sheet dan **reload** halaman. Menu **Ayu (BinaLab)** muncul di atas (sebelah Help).
7. Menu **Ayu (BinaLab) → Sediakan Ayu (sekali sahaja)**.
   - Kali pertama Google minta kebenaran: **Continue** → pilih akaun → kalau keluar
     "Google hasn't verified this app", tekan **Advanced → Go to Ayu – BinaLab (unsafe)** → **Allow**.
     (Ini skrip awak sendiri dalam akaun awak.)
   - Ulang menu **Sediakan Ayu** sekali lagi selepas beri kebenaran.
   - Ayu tambah lajur baru dalam tab Deals (Nama projek, Ringkasan projek, E-mel klien, Alamat klien,
     Tempoh siap, Link sebut harga, Link invois), cipta tab **Item**, dan cipta folder **BINALAB/Klien**.

## Cara guna

### Sebut harga
1. Dalam tab **Deals**, isi satu baris: **Deal ID**, **Nama perniagaan**, PIC, telefon, **Jenis**,
   **Kos pembinaan (RM)**, Maintenance bulanan, Database, Domain, Nama projek, Ringkasan projek,
   E-mel, Alamat, Tempoh siap (hari bekerja).
2. *Pilihan:* kalau sebut harga ada lebih dari satu perkara, isi tab **Item**
   (Deal ID, Dokumen = "Sebut harga", Perkara, Qty, Harga seunit). Maksimum 3 baris.
   Kalau tab Item kosong, Ayu guna satu baris: "Pembinaan ... " dengan Kos pembinaan.
3. Klik mana-mana sel dalam baris deal tu → menu **Ayu (BinaLab) → Jana sebut harga (baris dipilih)**.
4. Tetingkap kecil keluar dengan link **PDF**, **salinan Google Slides** dan **folder klien**.
   Ayu juga isi No. quotation (BL-Q-2026-001, auto bertambah), Tarikh quotation, Link sebut harga,
   dan tukar Peringkat ke "4 Quotation dihantar".

### Invois
1. Bila sistem siap: isi **Tarikh serah**. Kalau ada bayaran awal, isi **Jumlah dibayar** dan **Tarikh bayar**.
2. *Pilihan:* tab **Item** dengan Dokumen = "Invois" (contoh: pembinaan + maintenance bulan pertama).
3. Pilih baris → **Ayu (BinaLab) → Jana invois (baris dipilih)**.
4. Ayu isi No. invois (BL-INV-2026-001), Tarikh invois, Jumlah invois, Link invois, dan tukar
   Peringkat ke "7 Siap & diserah". Halaman 2 invois kira baki dan status (BELUM BAYAR / SEBAHAGIAN / DIBAYAR).

### Resit (selepas klien bayar)
1. Isi **Jumlah dibayar (RM)**, **Tarikh bayar** dan **Kaedah bayaran** (contoh: Pindahan bank, DuitNow, Tunai).
2. Pilih baris → **Ayu (BinaLab) → Jana resit (baris dipilih)**.
3. Ayu isi No. resit (BL-R-2026-001), Link resit, dan tukar Peringkat ke "8 Dibayar" jika bayaran penuh.
   Resit tunjuk baki invois yang tinggal (jika ada).
4. Versi ini: satu resit bagi jumlah dalam "Jumlah dibayar". Untuk bayaran ansuran, jana resit
   selepas setiap bayaran (Jumlah dibayar ialah jumlah terkumpul) atau edit salinan resit.

### Kalau dah pasang versi lama
Salin semula `Code.gs` terkini ke Apps Script, Save, kemudian jalankan **Sediakan Ayu** sekali lagi.
Ayu tambah lajur Kaedah bayaran, No. resit dan Link resit, dan cari template resit.

### Ubah sebelum hantar
Buka salinan Google Slides, ubah apa yang perlu, kemudian **File → Download → PDF**.

### Jana semula
Kalau baris dah ada nombor, Ayu tanya sama ada nak jana semula dengan nombor yang sama.
Fail lama tidak dipadam.

## Pilihan: status di dashboard Markas
Dalam Apps Script → ⚙️ Project Settings → **Script Properties**, tambah:

| Property | Nilai |
|---|---|
| `MARKAS_URL` | `https://office-ai-agent-tawny.vercel.app` |
| `MARKAS_AGENT_KEY` | kunci agent (sama dengan Hakim / Meney) |

Ayu hantar status ringkas sahaja (contoh "Sebut harga BL-Q-2026-004 disediakan"), tanpa nama klien atau amaun.

## Jangan
- Jangan ubah nama atau isi template **AUTO**. Medan `{{...}}` dalam template tu diisi oleh Ayu.
  Untuk ubah reka bentuk, minta Claude kemas kini template AUTO.
- Jangan salin data klien ke repo GitHub (repo ini public).

## Telegram: arahan Ayu dalam RoiBot (pilihan, ~5 minit)

Selepas ini awak boleh hantar arahan kepada **RoiBot** dan terima PDF terus dalam Telegram:

| Arahan | Fungsi |
|---|---|
| `/invois BL-D-001` | Ayu tunjuk butiran invois → tekan **✅ Jana** → PDF dihantar ke Telegram |
| `/resit BL-D-001 359 DuitNow` | Ayu rekod bayaran RM359 (Jumlah dibayar, Tarikh bayar, Kaedah) dan jana resit |
| `/sebutharga BL-D-001` | Ayu jana sebut harga |
| `/deal` | Senarai deal yang belum dibayar penuh |
| `/bantuan` | Senarai arahan |

Hanya Chat ID Danial boleh guna arahan ini. Ayu **tidak** hantar apa-apa kepada klien: forward PDF sendiri.

### 1. Kunci Markas dalam Apps Script Ayu
Apps Script Ayu → ⚙️ **Project Settings** → **Script Properties** → **Add script property**:

| Property | Nilai |
|---|---|
| `MARKAS_AGENT_KEY` | salin nilai `MARKAS_AGENT_KEY` dari Vercel (Settings → Environment Variables → ⋯ → Edit untuk lihat nilai) |

### 2. Deploy Ayu sebagai Web app
1. Apps Script Ayu → butang biru **Deploy → New deployment**.
2. Klik ⚙️ sebelah "Select type" → pilih **Web app**.
3. Description: `Ayu Telegram`. **Execute as: Me**. **Who has access: Anyone**.
   (Selamat: Ayu hanya ikut arahan yang membawa kunci Markas.)
4. **Deploy** → beri kebenaran jika diminta → salin **Web app URL** (berakhir dengan `/exec`).

### 3. Simpan URL di Vercel
Vercel → `office-ai-agent` → **Settings → Environment Variables** → tambah:

| Key | Value |
|---|---|
| `AYU_URL` | Web app URL tadi |

Kemudian **Deployments → ⋯ → Redeploy**.

### 4. Kemas kini menu arahan bot (sekali)
Buka https://office-ai-agent-tawny.vercel.app/api/telegram?setup=1 → masukkan kod akses → **Sambung**.
Menu `/` dalam RoiBot akan tunjuk arahan baru.

### 5. Uji
Hantar `/deal` kepada RoiBot. Ayu patut balas senarai deal.

### Bila kod Ayu dikemas kini
Selepas tampal `Code.gs` baru: **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**.
URL kekal sama, tak perlu ubah Vercel.

## Tulis biasa dalam Telegram (Ayu AI, Claude Haiku 5.5)

Selepas `ANTHROPIC_API_KEY` ditambah di Vercel, tulis terus kepada RoiBot tanpa arahan `/`:

- "Buat quotation Kedai Ali, PIC Ali 0123456789, website katalog 800, domain kedaiali.my 60, maintenance 50 sebulan"
- "Invois 3 Abdul Motor"
- "Ustaz Yi dah bayar 359 DuitNow"

Ayu tunjuk apa yang dia faham → tekan **✅ Teruskan** → Ayu cipta/kemas kini deal dalam tracker (Deal ID baru auto, contoh BL-D-002),
isi tab Item, jana PDF dan hantar ke Telegram. Tiada apa disimpan sebelum awak tekan ✅. Rancangan tamat dalam 1 jam.

### Pasang
1. **console.anthropic.com** → daftar → **Billing**: tambah kredit (minimum ~USD 5) dan tetapkan **had belanja bulanan** (contoh USD 10).
2. **API Keys → Create Key** (nama: `RoiBot Ayu`). Salin key (bermula `sk-ant-`). Jangan hantar dalam chat.
3. Vercel → **Environment Variables** → `ANTHROPIC_API_KEY` = key tadi → **Redeploy**.
4. Kemas kini `Code.gs` Ayu (kod terkini) → Save → **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**.
5. Uji: tulis "senarai deal" kepada RoiBot.

Kos: model Claude Haiku 5.5, effort rendah. Anggaran kurang RM0.01 setiap mesej.

### Kawalan kos (semua staf AI berkongsi satu akaun)
- Semua staf AI ROI Resources guna **satu** `ANTHROPIC_API_KEY` di Vercel. Satu bil.
- Markas hadkan sendiri: **USD 5 sebulan** dan **150 panggilan sehari** (lalai). Bila dicapai, AI berhenti dan RoiBot maklumkan.
  Ubah dengan Environment Variable `AI_BAJET_USD` dan `AI_HAD_HARIAN` di Vercel (kemudian Redeploy).
- `/kos` dalam RoiBot: kos bulan ini ikut staf.
- Lapisan terakhir: had belanja bulanan di console.anthropic.com (Settings → Limits).
