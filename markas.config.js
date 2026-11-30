// ============================================================
//  KONFIGURASI MARKAS AGENT
//  Ubah fail ini sahaja untuk tambah, buang atau namakan semula
//  pejabat dan agent. Kod 3D akan susun semuanya secara automatik.
// ============================================================
//
//  PEJABAT
//    id     : nama ringkas unik, huruf kecil tanpa jarak (contoh "meney")
//    nama   : teks pada tab di bawah skrin
//    label  : nama penuh (dalam panel detail agent)
//    jenis  : "hab" untuk ROI Command Centre (tingkat atas, satu sahaja), "pejabat" untuk venture
//    Susunan pejabat = susunan tingkat menara (pertama = aras jalan).
//    warna  : warna jenama (bingkai platform, jambatan, skrin meja)
//    tema   : (pilihan) susun atur pejabat ikut venture:
//             "kedai" (kedai gaming: rak game, kaunter, meja repair), "perisian" (studio app: kanban, mockup, rak server),
//             "robotik" (makmal NURI), "media" (studio cerita: dinding manga, sudut podcast, meja lukis, merch),
//             "pasaran" (edukasi pasaran: dinding carta, set rakaman, kelas mini, rak ebook),
//             "seni" (studio mural: mural, kuda-kuda, rak cat, sinki berus) atau "studio" (pejabat biasa)
//    papanPesan: (pilihan) teks di whiteboard (studio) atau papan promo luar pintu (kedai).
//             Baris pertama = tajuk kalau guna "\n", contoh "PROMO\nTrade-in PS5 dapat lebih".
//    status : (pilihan) "hold" = operasi venture ditangguh buat sementara. Tingkat itu gelap (lampu tutup),
//             papan "ON HOLD" di depan, staf tidak dipapar, Nadi tidak lead / tidak masukkan dalam laporan,
//             dan keputusan dari agent venture itu tidak dihantar ke Telegram. Buang baris ini untuk buka semula.
//    notaHold: (pilihan) teks kecil pada papan ON HOLD (lalai "Sehingga diberitahu").
//    logo   : (pilihan) papan tanda atas bumbung. "fail" = SVG atau PNG dalam folder logos/. "latar" = warna papan (lalai gelap).
//             Pilihan "ikon" dan "tulisan" (viewBox dalam SVG) = ikon di kiri, tulisan di kanan.
//
//  AGENT
//    id     : nama ringkas unik, huruf kecil (dipakai oleh backend nanti)
//    nama   : nama paparan
//    pejabat: id pejabat tempat agent duduk
//    peranan: penerangan ringkas
//    warna  : warna baju
//    rambut : (pilihan) "pendek", "kemas", "panjang", "ekor-kuda", "topi", "tudung" atau "botak"
//    warnaRambut: (pilihan) warna rambut / tudung
//    kulit, seluar: (pilihan) warna kulit (lalai kuning mainan) dan seluar
//    jantina: (pilihan) "perempuan" = muka berbulu mata & bibir, tiada tali leher (lalai); "lelaki"
//    baju, kolar, taliLeher: (pilihan) warna baju 3D (lalai = warna), kemeja bentuk V di bawah kot, tali leher (null = tiada)
//    aksesori: (pilihan) senarai: "cermin-mata", "janggut", "headphone"; warnaAksesori = warna headphone
//    tugas  : senarai tugas contoh (dipakai dalam mod "Data contoh")
//    ketua  : (pilihan) true = ketua/pengurus venture ini (satu setiap pejabat). Ketua naik ke
//             Pejabat CEO untuk mesyuarat dengan Nadi bila perlu (keputusan, mesyuarat pagi, dipanggil).
//    senyapSelepasJam: (pilihan) Nadi beri amaran kalau agent ini tiada laporan lebih dari N jam
//    lokasi : (pilihan) "bumbung" = duduk di meja santai taman bumbung bersama Danial (cth Joe, PA peribadi).
//             Lapor terus kepada Danial; tidak masuk laporan bisnes Nadi dan tidak hadir mesyuarat.
//    contohKeputusan: (pilihan) contoh perkara yang perlu keputusan Danial (mod "Data contoh")
//
//  Susunan agent di bawah = susunan dalam roster dan meja.

export default {
  tajuk: "Markas Agent",
  bangunan: { nama: "ROI RESOURCES", logo: { fail: "roi-resources-logo.svg", latar: "#F4F1E8" } },   // papan tanda bumbung menara (logo rasmi dari repo roi; latar Warm Bone)
  subtajuk: "ROI Resources · Fokus: Meney & BinaLab",
  // Waktu kerja pekerja dalam 3D (jam, waktu Malaysia; 8.5 = 8:30 pagi). Pekerja datang ikut lif
  // sekitar waktu masuk dan balik selepas waktu balik. Nadi (Virtual CEO) sentiasa ada.
  waktuKerja: { masuk: 8.5, balik: 18 },
  // Mesyuarat ketua venture dengan Nadi di Pejabat CEO. harian = jam mesyuarat pagi (9.25 = 9:15 pagi).
  mesyuarat: { harian: 9.25 },
  // Pejabat yang Nadi lead buat masa ini (laporan harian, mesyuarat pagi, amaran agent senyap).
  // Buang baris ini = Nadi lead semua pejabat yang tidak on hold.
  // 29 Nov 2026: Nadi fokus Meney Gaming + BinaLab sahaja.
  fokus: ["meney", "binalab"],

  pejabat: [
    { id: "command", nama: "ROI HQ", label: "Pejabat CEO ROI Resources", jenis: "hab", warna: "#8E9BFF" },   // tingkat paling atas: Nadi, Virtual CEO
    // Venture di bawah: SUSUNAN = TINGKAT, dari bawah (aras jalan) ke atas.
    // 29 Nov 2026 (keputusan Danial): Cipta Robo, EHNAKAMA, GilaPips dan LAKAR ON HOLD sehingga diberitahu.
    // Fokus sekarang Meney Gaming + BinaLab sahaja; Nadi lead dua pejabat ini.
    { id: "meney", nama: "Meney", label: "Pejabat Meney Gaming", jenis: "pejabat", tema: "kedai", warna: "#8DC63F",
      papanPesan: "Promo\nTrade-in PS5 anda di sini. Tanya di kaunter!",
      logo: { fail: "meney-logo-dark.svg" } },
    { id: "binalab", nama: "BinaLab", label: "Pejabat BinaLab", jenis: "pejabat", tema: "perisian", warna: "#4CC26C",
      papanPesan: "Fokus minggu ini\nFollow-up semua quotation & demo Bina Review",
      logo: { fail: "binalab-logo-dark.svg", ikon: "112 88 382 440", tulisan: "80 558 450 90" } },
    { id: "ciptarobo", status: "hold", nama: "Cipta Robo", label: "Makmal R&D Cipta Robo", jenis: "pejabat", tema: "robotik", warna: "#4FBF9F",
      papanPesan: "NURI LAB · SIMULASI\nMake NURI yours. Make NURI useful.",
      logo: { fail: "ciptarobo-logo.png", latar: "#F4F3EF" } },
    { id: "ehnakama", status: "hold", nama: "Eh Nakama", label: "Studio EH NAKAMA", jenis: "pejabat", tema: "media", warna: "#D7252C",
      papanPesan: "EH NAKAMA\nDifferent stories. Same nakama.",
      logo: { fail: "ehnakama-logo.png" } },   // logo panjang (dijana dari logo bulat rasmi)
    { id: "gilapips", status: "hold", nama: "GilaPips", label: "Pejabat GilaPips", jenis: "pejabat", tema: "pasaran", warna: "#D4B26A",
      papanPesan: "Ilmu Biasa.\nHasil Luar Biasa.",
      logo: { fail: "gilapips-logo.svg" } },
    { id: "lakar", status: "hold", nama: "Lakar", label: "Studio LAKAR", jenis: "pejabat", tema: "seni", warna: "#C4513B",
      papanPesan: "LAKAR\nMural custom untuk ruang yang ada cerita.",
      logo: { fail: "lakar-logo.png", latar: "#F9F4EC" } },
  ],

  agent: [
    // Command
    { id: "nadi", nama: "Nadi", pejabat: "command", peranan: "Virtual CEO & PA bisnes Danial: lead Meney Gaming & BinaLab (fokus semasa), agih kerja dan rumus laporan", warna: "#9AA8FF", rambut: "kemas", warnaRambut: "#2A1B12",
      tugas: ["Semak prestasi Meney & BinaLab", "Agih tugasan pagi ke Meney & BinaLab", "Semak siapa belum hantar report", "Rumus laporan harian untuk Danial"] },

    { id: "kront", nama: "Kront", pejabat: "command", jantina: "lelaki", pronoun: "he/him", peranan: "Strategic Advisor kepada Nadi: strategi, bisnes, riset dan perancangan", warna: "#38BDF8", rambut: "kemas", warnaRambut: "#202A38",
      // rupa: penasihat strategi berblazer navy, kemeja putih, tali leher biru langit, cermin mata & janggut pendek
      baju: "#1E2A44", kolar: "#F4F1E8", taliLeher: "#38BDF8", seluar: "#3A3F4B", aksesori: ["cermin-mata", "janggut"],
      tugas: ["Semak strategi kumpulan", "Analisis peluang bisnes", "Cadang keutamaan kepada Nadi"] },
    { id: "reka-hq", nama: "Reka", pejabat: "command", jantina: "perempuan", pronoun: "she/her", peranan: "Technical Advisor kepada Nadi: teknologi, coding dan pembangunan sistem", warna: "#C28CFF", rambut: "ekor-kuda", warnaRambut: "#50366B",
      // rupa: jurutera teknikal, rambut ekor kuda, headphone mint, tiada tali leher
      seluar: "#2A2340", aksesori: ["headphone"], warnaAksesori: "#71C7A2",
      tugas: ["Semak roadmap teknologi", "Nilai risiko teknikal", "Cadang penyelesaian sistem kepada Nadi"] },

    // Joe: PA PERIBADI Danial (bukan bisnes). Duduk bersama Danial di taman bumbung.
    // Urus kewangan peribadi & hal harian Danial; lapor terus kepada Danial, tidak melalui Nadi
    // dan tidak masuk laporan bisnes Nadi. lokasi "bumbung" = duduk di meja santai bumbung.
    { id: "joe", nama: "Joe", pejabat: "command", lokasi: "bumbung", peranan: "PA peribadi Danial: kewangan peribadi & hal harian (bukan bisnes)",
      warna: "#F2994A", baju: "#F2994A", kolar: "#F4F1E8", taliLeher: null, seluar: "#3B3F4A", rambut: "kemas", warnaRambut: "#2A1B12",
      contohKeputusan: ["Pindah RM500 ke simpanan kecemasan bulan ini?", "Bil telefon jatuh tempoh esok: bayar sekarang?"],
      tugas: ["Semak bil & komitmen bulan ini", "Kemas kini bajet & simpanan peribadi", "Ingatkan janji temu & hal keluarga", "Susun jadual peribadi minggu ini"] },

    // BinaLab
    { id: "bina", nama: "Hakim",   // id kekal "bina" (dipakai Apps Script); nama paparan ditukar 29 Nov 2026
      pejabat: "binalab", ketua: true, peranan: "Pipeline dan prospek", warna: "#4CC26C", senyapSelepasJam: 26, rambut: "pendek",
      contohKeputusan: ["Prospek minta diskaun 15% untuk quotation sistem stok", "2 lead automotive AS: hubungi dulu yang mana?"],
      tugas: ["Kemas kini 5 prospek baru", "Tanda deal yang perlu follow-up", "Kira nilai pipeline minggu ini"] },
    { id: "riza", nama: "Riza", pejabat: "binalab", peranan: "Riset pasaran", warna: "#2FC1B0", rambut: "kemas", warnaRambut: "#5A3A22",
      tugas: ["Senarai 10 pelanggan sasaran", "Banding harga pesaing", "Ringkas maklum balas pengguna"] },
    { id: "mira", nama: "Mira", pejabat: "binalab", peranan: "Produk dan MVP", warna: "#B6EBC5", rambut: "tudung", warnaRambut: "#C9B6E8",
      tugas: ["Draf ciri MVP aplikasi utama", "Cadang 3 pakej harga", "Susun roadmap 4 minggu"] },
    { id: "ayu", nama: "Ayu", pejabat: "binalab", peranan: "Admin BinaLab: jana sebut harga & invois dari tracker Deals, jejak bayaran", warna: "#F2C14E", rambut: "tudung", warnaRambut: "#F4A6B8",
      contohKeputusan: ["Klien minta tangguh bayaran baki 2 minggu"],
      tugas: ["Jana sebut harga dari tracker Deals", "Jana invois selepas serahan", "Semak invois belum dibayar"] },

    // Cipta Robo (status & tugas simulasi sahaja; NURI masih R&D)
    { id: "muhafiz", nama: "Muhafiz", pejabat: "ciptarobo", ketua: true, peranan: "Hardware & prototaip NURI (K151, Suit, Dock)", warna: "#4FBF9F", rambut: "kemas",
      tugas: ["Semak muat NURI Suit pada K151 (zon sentuh, kamera, USB-C)", "Uji pengecasan Slim Dock dan Nest Dock", "Semak pergerakan pan/tilt dan pengudaraan"] },
    { id: "reka", nama: "Reka", pejabat: "ciptarobo", peranan: "Website, 3D & reka bentuk NURI", warna: "#C28CFF", rambut: "panjang",
      tugas: ["Kemas kini ciptarobo.com (EN | BM)", "Animasi \"NURI in action\"", "Konfigurator rupa, warna, dock & ukiran"] },

    // EH NAKAMA (studio media cerita anime/manga/manhwa/game + merchandise; status contoh)
    { id: "hana", nama: "Hana", pejabat: "ehnakama", ketua: true, peranan: "Cerita & skrip anime/manga/manhwa/game", warna: "#D7252C", rambut: "panjang", warnaRambut: "#2A1B12",
      tugas: ["Rancang 5 video cerita manhwa minggu ini", "Tulis skrip short: anime & game baru bulan ini", "Jadual posting TikTok & IG"] },
    { id: "ikmal", nama: "Ikmal", pejabat: "ehnakama", peranan: "Merchandise & stok", warna: "#7C5CFF", rambut: "topi",
      tugas: ["Senarai idea merchandise baru", "Semak stok & kos cetakan", "Kemas kini katalog merchandise"] },
    { id: "nisa", nama: "Nisa", pejabat: "ehnakama", peranan: "Sponsorship, affiliate & komuniti", warna: "#2FC1B0", rambut: "tudung", warnaRambut: "#F4A6B8",
      tugas: ["Senarai 10 calon sponsor/affiliate", "Balas komen & DM komuniti", "Kira prestasi pautan affiliate"] },

    // GilaPips (edukasi pasaran & emas, komuniti; status contoh — bukan nasihat pelaburan)
    { id: "amin", nama: "Amin", pejabat: "gilapips", ketua: true, peranan: "Kandungan edukasi pasaran & emas", warna: "#D4B26A", rambut: "kemas", warnaRambut: "#1E1410",
      tugas: ["Tulis nota asas: apa itu pips", "Ringkasan mingguan pergerakan emas (edukasi)", "Draf infografik pengurusan risiko"] },
    { id: "syafiq", nama: "Syafiq", pejabat: "gilapips", peranan: "Komuniti & Telegram", senyapSelepasJam: 8, warna: "#3A6DF0", rambut: "pendek",
      tugas: ["Sambut ahli baru komuniti", "Jawab soalan lazim ahli", "Jadual sesi belajar mingguan"] },
    { id: "wani", nama: "Wani", pejabat: "gilapips", peranan: "Ebook & produk digital", warna: "#2FA86A", rambut: "tudung", warnaRambut: "#C9B6E8",
      tugas: ["Susun bab ebook asas pasaran", "Semak fakta & penafian risiko", "Sediakan halaman jualan ebook"] },

    // LAKAR (mural & seni ruang; status contoh)
    { id: "dina", nama: "Dina", pejabat: "lakar", ketua: true, peranan: "Konsep & reka mural", warna: "#C4513B", rambut: "panjang", warnaRambut: "#6B3E26",
      tugas: ["Lakar 3 konsep mural kafe", "Sediakan mockup dinding pelanggan", "Pilih palet warna projek"] },
    { id: "fahmi", nama: "Fahmi", pejabat: "lakar", peranan: "Sebut harga & projek tapak", warna: "#176B63", rambut: "topi",
      tugas: ["Ukur dinding & kira anggaran", "Sediakan sebut harga mural", "Jadual kerja tapak & bahan"] },
    { id: "ain", nama: "Ain", pejabat: "lakar", peranan: "Portfolio & media sosial", warna: "#F2C14E", rambut: "tudung", warnaRambut: "#176B63",
      tugas: ["Kemas kini portfolio lakar.my", "Posting proses mural (before/after)", "Kumpul testimoni pelanggan"] },

    // Meney Gaming
    { id: "kai", nama: "Kai", pejabat: "meney", ketua: true, peranan: "Jual beli dan stok", warna: "#8DC63F", rambut: "topi",
      contohKeputusan: ["Harga trade-in PS5 Slim: tawar RM1,250 atau RM1,350?", "Restock 10 controller DS5 (kos RM2,100)?"],
      tugas: ["Kemas kini harga 12 item", "Semak stok konsol dan aksesori", "Nilai tawaran beli barang terpakai"] },
    { id: "faris", nama: "Faris", pejabat: "meney", peranan: "Repair dan servis", warna: "#FF8A4C", senyapSelepasJam: 14, rambut: "pendek", warnaRambut: "#1E1410",
      contohKeputusan: ["Repair Switch OLED gagal, tiada stok ganti: setuju refund?"],
      tugas: ["Jejak 4 tiket pembaikan", "Maklum pelanggan: peranti dah siap", "Senarai alat ganti untuk order"] },
    { id: "zara", nama: "Zara", pejabat: "meney", peranan: "Content dan posting", warna: "#E879D3", rambut: "panjang", warnaRambut: "#6B3E26",
      tugas: ["Rancang 7 posting minggu ini", "Tulis caption promosi", "Jadual live TikTok"] },
    { id: "lina", nama: "Lina", pejabat: "meney", peranan: "Laporan dan angka", warna: "#5AB0FF", senyapSelepasJam: 14, rambut: "tudung", warnaRambut: "#9FD3F0",
      tugas: ["Kira jualan mingguan", "Ringkas prestasi media sosial", "Sediakan report satu muka"] },
  ],
};
