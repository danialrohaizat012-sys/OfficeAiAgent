/**
 * AYU — Admin BinaLab: jana Sebut Harga, Invois dan Resit dari tracker Deals.
 *
 * Dipasang TERUS dalam Google Sheet "BinaLab | Deals & Kutipan Tracker"
 * (Extensions → Apps Script). Menu "Ayu (BinaLab)" akan muncul dalam sheet.
 *
 * Cara kerja:
 *   1. Pilih satu baris dalam tab Deals.
 *   2. Menu Ayu → Jana sebut harga / Jana invois.
 *   3. Ayu salin template AUTO (Google Slides), isi maklumat, simpan salinan + PDF
 *      dalam folder BINALAB/Klien/<nama klien>, dan tulis nombor, tarikh serta link
 *      PDF semula dalam baris tersebut.
 *
 * Telegram (pilihan): Deploy → Web app. Bot Markas (Vercel) hantar arahan /invois, /resit, /deal ke
 * doPost() dengan MARKAS_AGENT_KEY; Ayu balas teks + PDF untuk dihantar ke Telegram Danial.
 *
 * TIADA mesej dihantar kepada klien. Danial semak PDF dan hantar sendiri.
 * Tiada ID fail atau data klien dalam kod ini (repo public). Template dicari ikut nama
 * dan ID disimpan dalam Script Properties semasa "Sediakan Ayu".
 *
 * Pilihan (Script Properties): MARKAS_URL + MARKAS_AGENT_KEY → status ringkas ke
 * dashboard Markas (nombor dokumen sahaja, tanpa nama klien atau amaun).
 */

var AYU = {
  AGENT: 'ayu',
  TZ: 'Asia/Kuala_Lumpur',
  TEMPLATE_QUOTE: 'BinaLab - Sebut Harga AUTO (jangan ubah)',
  TEMPLATE_INV: 'BinaLab - Invois AUTO (jangan ubah)',
  TEMPLATE_RCPT: 'BinaLab - Resit AUTO (jangan ubah)',
  CLIENT_FOLDER: 'Klien',
  SHEET_DEALS: 'Deals',
  SHEET_ITEM: 'Item',
  SAH_HARI: 30,
  BAYAR_HARI: 7,
  MAX_ITEM: 3
};

var COL = {
  id: 'Deal ID', klien: 'Nama perniagaan', pic: 'PIC klien', tel: 'No. telefon', jenis: 'Jenis',
  peringkat: 'Peringkat', noQ: 'No. quotation', tarikhQ: 'Tarikh quotation',
  kos: 'Kos pembinaan (RM)', maint: 'Maintenance bulanan (RM)', db: 'Database', domain: 'Domain (anggaran RM/tahun)',
  tarikhSerah: 'Tarikh serah', noInv: 'No. invois', tarikhInv: 'Tarikh invois', jumInv: 'Jumlah invois (RM)',
  dibayar: 'Jumlah dibayar (RM)', tarikhBayar: 'Tarikh bayar',
  projek: 'Nama projek', ringkasan: 'Ringkasan projek', emel: 'E-mel klien', alamat: 'Alamat klien',
  tempoh: 'Tempoh siap (hari bekerja)', linkQ: 'Link sebut harga', linkInv: 'Link invois',
  kaedah: 'Kaedah bayaran', noR: 'No. resit', linkR: 'Link resit'
};
var NEW_COLS = [COL.projek, COL.ringkasan, COL.emel, COL.alamat, COL.tempoh, COL.linkQ, COL.linkInv, COL.kaedah, COL.noR, COL.linkR];
var ITEM_HEAD = ['Deal ID', 'Dokumen', 'Perkara', 'Qty', 'Harga seunit (RM)', 'Amaun (RM)'];

var KIND = {
  quote: { label: 'Sebut harga', prefix: 'BL-Q', mula: 51, noCol: COL.noQ, dateCol: COL.tarikhQ, linkCol: COL.linkQ, tplKey: 'TPL_QUOTE', tplName: AYU.TEMPLATE_QUOTE, stage: '4 Quotation dihantar' },
  inv:   { label: 'Invois',      prefix: 'BL-INV', mula: 50, noCol: COL.noInv, dateCol: COL.tarikhInv, linkCol: COL.linkInv, tplKey: 'TPL_INV', tplName: AYU.TEMPLATE_INV, stage: '7 Siap & diserah' },
  rcpt:  { label: 'Resit',       prefix: 'BL-R',   mula: 50, noCol: COL.noR,   dateCol: null,          linkCol: COL.linkR,   tplKey: 'TPL_RCPT', tplName: AYU.TEMPLATE_RCPT, stage: '8 Dibayar' }
};

// ---------------------------------------------------------------- menu
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Ayu (BinaLab)')
    .addItem('Jana sebut harga (baris dipilih)', 'janaSebutHarga')
    .addItem('Jana invois (baris dipilih)', 'janaInvois')
    .addItem('Jana resit (baris dipilih)', 'janaResit')
    .addSeparator()
    .addItem('Sediakan Ayu (sekali sahaja)', 'sediakanAyu')
    .addToUi();
}
function janaSebutHarga() { jana_('quote'); }
function janaInvois() { jana_('inv'); }
function janaResit() { jana_('rcpt'); }

// ---------------------------------------------------------------- setup
function sediakanAyu() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), ui = SpreadsheetApp.getUi(), props = PropertiesService.getScriptProperties();
  var deals = ss.getSheetByName(AYU.SHEET_DEALS);
  if (!deals) throw new Error('Tab "' + AYU.SHEET_DEALS + '" tiada.');

  // 1. lajur baru dalam Deals (tambah di hujung kalau belum ada)
  var head = deals.getRange(1, 1, 1, deals.getLastColumn()).getValues()[0];
  var added = [];
  NEW_COLS.forEach(function (name) {
    if (head.indexOf(name) >= 0) return;
    var last = deals.getLastColumn();
    if (last >= deals.getMaxColumns()) deals.insertColumnsAfter(deals.getMaxColumns(), 1);   // sheet penuh: tambah lajur dahulu
    var c = last + 1;
    deals.getRange(1, last, 1, 1).copyTo(deals.getRange(1, c), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    deals.getRange(1, c).setValue(name);
    deals.setColumnWidth(c, name.indexOf('Link') === 0 || name.indexOf('Ringkasan') === 0 || name.indexOf('Alamat') === 0 ? 220 : 150);
    added.push(name);
  });

  // 2. tab Item (perkara bagi setiap dokumen, maksimum 3 baris)
  var item = ss.getSheetByName(AYU.SHEET_ITEM);
  if (!item) {
    item = ss.insertSheet(AYU.SHEET_ITEM);
    item.getRange(1, 1, 1, ITEM_HEAD.length).setValues([ITEM_HEAD]).setFontWeight('bold').setFontColor('#ffffff').setBackground('#0E624D');
    item.setFrozenRows(1);
    item.setColumnWidths(1, 2, 120); item.setColumnWidth(3, 320); item.setColumnWidths(4, 3, 120);
    var rule = SpreadsheetApp.newDataValidation().requireValueInList([KIND.quote.label, KIND.inv.label], true).build();
    item.getRange(2, 2, 300, 1).setDataValidation(rule);
    var f = [];
    for (var r = 2; r <= 301; r++) f.push(['=IF(OR(D' + r + '="",E' + r + '=""),"",D' + r + '*E' + r + ')']);
    item.getRange(2, 6, 300, 1).setFormulas(f);
    item.getRange(2, 5, 300, 2).setNumberFormat('#,##0.00');
    added.push('tab Item');
  }

  // 3. template AUTO dan folder Klien
  var tq = findOne_(KIND.quote.tplName), ti = findOne_(KIND.inv.tplName), tr = findOne_(KIND.rcpt.tplName);
  props.setProperty(KIND.quote.tplKey, tq.getId());
  props.setProperty(KIND.inv.tplKey, ti.getId());
  props.setProperty(KIND.rcpt.tplKey, tr.getId());
  var parent = tq.getParents().hasNext() ? tq.getParents().next() : DriveApp.getRootFolder();
  var klien = parent.getFoldersByName(AYU.CLIENT_FOLDER);
  var kf = klien.hasNext() ? klien.next() : parent.createFolder(AYU.CLIENT_FOLDER);
  props.setProperty('FOLDER_KLIEN', kf.getId());
  props.setProperty('SHEET_ID', ss.getId());

  ui.alert('Ayu sedia ✅',
    'Template dijumpai dan folder "' + parent.getName() + '/' + AYU.CLIENT_FOLDER + '" disediakan.\n' +
    (added.length ? 'Ditambah: ' + added.join(', ') + '.\n' : '') +
    '\nCara guna: pilih satu baris dalam tab Deals, kemudian menu Ayu → Jana sebut harga.',
    ui.ButtonSet.OK);
}

function findOne_(name) {
  var it = DriveApp.getFilesByName(name), f = null, n = 0;
  while (it.hasNext()) { var x = it.next(); if (!x.isTrashed()) { f = f || x; n++; } }
  if (!f) throw new Error('Template "' + name + '" tidak dijumpai dalam Drive.');
  if (n > 1) Logger.log('Amaran: ' + n + ' fail bernama "' + name + '". Guna yang pertama.');
  return f;
}

// ---------------------------------------------------------------- jana dokumen
// Menu dalam sheet: baris yang dipilih
function jana_(kindKey) {
  var K = KIND[kindKey], ui = SpreadsheetApp.getUi(), ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getActiveSheet();
  if (sh.getName() !== AYU.SHEET_DEALS) { ui.alert('Pilih satu baris dalam tab "Deals" dahulu.'); return; }
  var rowN = sh.getActiveRange().getRow();
  if (rowN < 2) { ui.alert('Pilih baris deal (bukan baris tajuk).'); return; }
  var ctx = loadRow_(ss, rowN);
  var err = check_(kindKey, ctx);
  if (err) { ui.alert(err); return; }
  var no = str_(ctx.v(K.noCol));
  if (no) {
    var ans = ui.alert(K.label + ' ' + no + ' sudah wujud', 'Jana semula dengan nombor yang sama? (Fail lama tidak dipadam.)', ui.ButtonSet.YES_NO);
    if (ans !== ui.Button.YES) return;
  }
  var r = generate_(kindKey, ctx, {});
  var html = HtmlService.createHtmlOutput(
    '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6">' +
    '<b>' + esc_(K.label) + ' ' + esc_(r.no) + '</b> siap untuk ' + esc_(ctx.deal.klien) + '.<br><br>' +
    '📄 <a href="' + r.pdf.getUrl() + '" target="_blank">Buka PDF</a><br>' +
    '✏️ <a href="' + r.copy.getUrl() + '" target="_blank">Edit salinan (Google Slides)</a><br>' +
    '📁 <a href="' + r.folder.getUrl() + '" target="_blank">Folder klien</a><br><br>' +
    '<span style="color:#667085">Semak dahulu sebelum hantar. Jika anda edit salinan, muat turun semula sebagai PDF (File → Download → PDF).</span></div>'
  ).setWidth(420).setHeight(230);
  ui.showModelessDialog(html, 'Ayu: ' + K.label + ' siap');
}

function ss_() {
  var ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (!ss) {
    var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
    if (!id) throw new Error('Jalankan "Sediakan Ayu" dahulu (SHEET_ID tiada).');
    ss = SpreadsheetApp.openById(id);
  }
  return ss;
}

// Baca satu baris Deals → { ss, sh, rowN, col, v(), deal }
function loadRow_(ss, rowN) {
  var sh = ss.getSheetByName(AYU.SHEET_DEALS), lastCol = sh.getLastColumn();
  var head = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  var col = {}; head.forEach(function (h, i) { col[h] = i; });
  var row = sh.getRange(rowN, 1, 1, lastCol).getValues()[0];
  var v = function (h) { return h in col ? row[col[h]] : ''; };
  var deal = {
    id: str_(v(COL.id)), klien: str_(v(COL.klien)), pic: str_(v(COL.pic)), tel: str_(v(COL.tel)), emel: str_(v(COL.emel)),
    alamat: str_(v(COL.alamat)), jenis: str_(v(COL.jenis)), projek: str_(v(COL.projek)), ringkasan: str_(v(COL.ringkasan)),
    kos: num_(v(COL.kos)), maint: num_(v(COL.maint)), db: str_(v(COL.db)), domain: num_(v(COL.domain)),
    tempoh: str_(v(COL.tempoh)), noQ: str_(v(COL.noQ)), tarikhSerah: v(COL.tarikhSerah),
    dibayar: num_(v(COL.dibayar)), tarikhBayar: v(COL.tarikhBayar), peringkat: str_(v(COL.peringkat)),
    noInv: str_(v(COL.noInv)), jumInv: num_(v(COL.jumInv)), kaedah: str_(v(COL.kaedah))
  };
  return { ss: ss, sh: sh, rowN: rowN, col: col, v: v, deal: deal };
}

function findRow_(ss, dealId) {
  var sh = ss.getSheetByName(AYU.SHEET_DEALS), n = Math.max(sh.getLastRow() - 1, 1);
  var ids = sh.getRange(2, 1, n, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (str_(ids[i][0]).toUpperCase() === String(dealId).toUpperCase()) return i + 2;
  return 0;
}

// Semak sebelum jana. Pulangkan mesej ralat (BM) atau null.
function check_(kindKey, ctx, pay) {
  var K = KIND[kindKey], props = PropertiesService.getScriptProperties().getProperties(), d = ctx.deal;
  if (!props[K.tplKey] || !props.FOLDER_KLIEN) return 'Sila jalankan menu Ayu → "Sediakan Ayu" dahulu.';
  var miss = [COL.klien, K.noCol, K.dateCol, K.linkCol].filter(Boolean).filter(function (h) { return !(h in ctx.col); });
  if (miss.length) return 'Lajur "' + miss[0] + '" tiada. Jalankan "Sediakan Ayu".';
  if (!d.klien) return 'Isi "Nama perniagaan" dahulu.';
  if (kindKey === 'rcpt' && !(pay ? pay.amaun > 0 : d.dibayar > 0)) return 'Isi "Jumlah dibayar (RM)" dan "Tarikh bayar" dahulu (amaun yang klien dah bayar).';
  var items = kindKey === 'rcpt' ? receiptItems_(d, pay && pay.amaun) : itemsFor_(ctx.ss, d, K.label);
  if (!items.length) return 'Tiada amaun. Isi "Kos pembinaan (RM)" atau tambah baris dalam tab Item untuk Deal ID ini.';
  if (items.length > AYU.MAX_ITEM) return 'Template muat ' + AYU.MAX_ITEM + ' baris perkara sahaja. Gabungkan perkara dalam tab Item.';
  return null;
}

// Nombor dokumen: guna semula nombor dalam baris, kecuali resit untuk bayaran KEDUA (bayaran lama sudah ada resit)
function docNumber_(kindKey, ctx, pay, now) {
  var K = KIND[kindKey], no = str_(ctx.v(K.noCol));
  if (no && !(kindKey === 'rcpt' && pay && ctx.deal.dibayar > 0)) return { no: no, reuse: true };
  var sh = ctx.sh, year = Utilities.formatDate(now, AYU.TZ, 'yyyy');
  var vals = sh.getRange(2, ctx.col[K.noCol] + 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues().map(function (r) { return r[0]; });
  return { no: nextNumber_(K.prefix, year, vals, K.mula), reuse: false };
}

// Jana dokumen untuk satu baris. pay (resit dari Telegram) = { amaun, kaedah }: ditambah pada Jumlah dibayar.
function generate_(kindKey, ctx, opts) {
  var K = KIND[kindKey], props = PropertiesService.getScriptProperties().getProperties();
  var pay = opts.pay || null, now = new Date(), sh = ctx.sh, col = ctx.col, rowN = ctx.rowN;
  var deal = ctx.deal, num = docNumber_(kindKey, ctx, pay, now), no = num.no;
  var set = function (h, val) { if (h in col) sh.getRange(rowN, col[h] + 1).setValue(val); };

  if (pay) {   // rekod bayaran dahulu, kemudian resit ikut amaun bayaran ini
    deal.dibayar = Math.round((deal.dibayar + pay.amaun) * 100) / 100;
    deal.tarikhBayar = now;
    if (pay.kaedah) deal.kaedah = pay.kaedah;
    set(COL.dibayar, deal.dibayar); set(COL.tarikhBayar, now); if (pay.kaedah) set(COL.kaedah, pay.kaedah);
  }
  var items = kindKey === 'rcpt' ? receiptItems_(deal, pay && pay.amaun) : itemsFor_(ctx.ss, deal, K.label);
  var tokens = kindKey === 'quote' ? quoteTokens_(deal, items, no, now)
             : kindKey === 'inv' ? invoiceTokens_(deal, items, no, now)
             : receiptTokens_(deal, items, no, now);

  // salin template → isi → PDF dalam folder klien
  var folder = clientFolder_(props.FOLDER_KLIEN, deal.klien);
  var name = no + ' - ' + deal.klien;
  var copy = DriveApp.getFileById(props[K.tplKey]).makeCopy(name, folder);
  var pres = SlidesApp.openById(copy.getId());
  Object.keys(tokens).forEach(function (k) { pres.replaceAllText('{{' + k + '}}', tokens[k]); });
  pres.saveAndClose();
  var pdf = folder.createFile(copy.getAs(MimeType.PDF).setName(name + '.pdf'));

  // tulis semula dalam Deals
  set(K.noCol, no);
  if (K.dateCol) set(K.dateCol, now);
  if (kindKey === 'rcpt' && !isDate_(deal.tarikhBayar)) set(COL.tarikhBayar, now);
  sh.getRange(rowN, col[K.linkCol] + 1).setRichTextValue(
    SpreadsheetApp.newRichTextValue().setText(name + '.pdf').setLinkUrl(pdf.getUrl()).build());
  if (kindKey === 'inv') set(COL.jumInv, sum_(items));
  var fullyPaid = kindKey !== 'rcpt' || !(deal.jumInv > 0) || deal.dibayar >= deal.jumInv - 0.005;
  if (fullyPaid && stageNo_(deal.peringkat) < stageNo_(K.stage)) set(COL.peringkat, K.stage);

  markas_(props, K.label + ' ' + no + ' disediakan');
  return { no: no, name: name, pdf: pdf, copy: copy, folder: folder, items: items, total: sum_(items), deal: deal };
}

// ---------------------------------------------------------------- Telegram (melalui Markas / Vercel)
// Vercel (bot Telegram) POST ke Web App ini: { key, action: "preview"|"jana"|"deals", jenis: "inv"|"rcpt"|"quote", dealId, amaun, kaedah }
// key mesti sama dengan Script Property MARKAS_AGENT_KEY. Ayu TIDAK hantar apa-apa kepada klien.
function doPost(e) {
  var out;
  try {
    var b = JSON.parse(e.postData.contents || '{}');
    var key = PropertiesService.getScriptProperties().getProperty('MARKAS_AGENT_KEY');
    if (!key || b.key !== key) out = { ok: false, text: 'Kunci tidak sah.' };
    else out = telegramAction_(b);
  } catch (err) {
    out = { ok: false, text: '⚠️ Ayu ralat: ' + (err && err.message ? err.message : err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function telegramAction_(b) {
  var ss = ss_();
  if (b.action === 'deals') return { ok: true, text: dealsText_(ss) };
  if (b.action === 'senarai') return { ok: true, deals: dealsList_(ss) };
  if (b.action === 'simpan_jana') return simpanJana_(ss, b.plan || {});
  var kindKey = b.jenis, K = KIND[kindKey];
  if (!K) return { ok: false, text: 'Jenis dokumen tidak dikenali.' };
  var rowN = findRow_(ss, b.dealId || '');
  if (!rowN) return { ok: false, text: 'Deal ID "' + (b.dealId || '') + '" tidak dijumpai dalam tab Deals.' };
  var ctx = loadRow_(ss, rowN);
  var pay = kindKey === 'rcpt' && b.amaun ? { amaun: num_(b.amaun), kaedah: str_(b.kaedah) || 'Pindahan bank' } : null;
  var err = check_(kindKey, ctx, pay);
  if (err) return { ok: false, text: '⚠️ ' + err };

  if (b.action === 'preview') return { ok: true, text: previewText_(kindKey, ctx, pay) };
  if (b.action === 'jana') {
    var r = generate_(kindKey, ctx, { pay: pay });
    return {
      ok: true,
      text: '✅ ' + K.label + ' ' + r.no + ' siap untuk ' + ctx.deal.klien + ' (RM ' + money_(r.total) + ').\nSemak PDF, kemudian forward kepada klien.',
      file: { name: r.name + '.pdf', base64: Utilities.base64Encode(r.pdf.getBlob().getBytes()) },
      link: r.pdf.getUrl()
    };
  }
  return { ok: false, text: 'Tindakan tidak dikenali.' };
}

function previewText_(kindKey, ctx, pay) {
  var K = KIND[kindKey], d = ctx.deal, now = new Date(), num = docNumber_(kindKey, ctx, pay, now);
  var L = ['🧾 ' + K.label + ' · ' + d.klien + ' (' + (d.id || '-') + ')'];
  if (kindKey === 'rcpt') {
    var after = Math.round((d.dibayar + (pay ? pay.amaun : 0)) * 100) / 100, amt = pay ? pay.amaun : d.dibayar;
    L.push('Bayaran diterima: RM ' + money_(amt) + ' (' + ((pay && pay.kaedah) || d.kaedah || 'Pindahan bank') + ')');
    if (d.jumInv > 0) {
      L.push('Invois ' + (d.noInv || '') + ': RM ' + money_(d.jumInv) + ' · jumlah dibayar selepas ini RM ' + money_(pay ? after : d.dibayar) + ' · baki RM ' + money_(Math.max(d.jumInv - (pay ? after : d.dibayar), 0)));
      if ((pay ? after : d.dibayar) > d.jumInv + 0.005) L.push('⚠️ Jumlah dibayar melebihi invois. Semak amaun.');
    }
  } else {
    var items = itemsFor_(ctx.ss, d, K.label);
    items.forEach(function (it) { L.push('• ' + it.perkara + (it.qty !== 1 ? ' × ' + it.qty : '') + ' — RM ' + money_(it.qty * it.harga)); });
    L.push('Jumlah: RM ' + money_(sum_(items)));
  }
  L.push('No.: ' + num.no + (num.reuse ? ' (nombor sedia ada)' : ' (baru)'));
  return L.join('\n');
}

// Senarai ringkas untuk AI padankan nama klien → Deal ID (tiada telefon/amaun)
function dealsList_(ss) {
  var sh = ss.getSheetByName(AYU.SHEET_DEALS), lastCol = sh.getLastColumn(), n = sh.getLastRow() - 1;
  if (n < 1) return [];
  var head = sh.getRange(1, 1, 1, lastCol).getValues()[0], col = {}; head.forEach(function (h, i) { col[h] = i; });
  return sh.getRange(2, 1, n, lastCol).getValues().filter(function (r) { return str_(r[col[COL.klien]]); }).map(function (r) {
    return { id: str_(r[col[COL.id]]), klien: str_(r[col[COL.klien]]), peringkat: str_(r[col[COL.peringkat]]) };
  });
}

// Rancangan dari Telegram (Ayu AI, disahkan Danial): cipta / kemas kini deal + perkara, kemudian jana dokumen.
var NIAT = { sebutharga: 'quote', invois: 'inv', resit: 'rcpt' };
function simpanJana_(ss, p) {
  var kindKey = NIAT[p.niat], K = KIND[kindKey];
  if (!K) return { ok: false, text: 'Rancangan tidak sah.' };
  var sh = ss.getSheetByName(AYU.SHEET_DEALS), lastCol = sh.getLastColumn();
  var head = sh.getRange(1, 1, 1, lastCol).getValues()[0], col = {}; head.forEach(function (h, i) { col[h] = i; });
  var rowN = p.dealId ? findRow_(ss, p.dealId) : 0;
  if (p.dealId && !rowN) return { ok: false, text: 'Deal ID "' + p.dealId + '" tidak dijumpai.' };
  if (kindKey === 'rcpt' && !rowN) return { ok: false, text: 'Resit perlukan deal sedia ada. Nyatakan nama klien atau Deal ID.' };
  var set = function (h, val) { if (h in col && val !== null && val !== undefined && val !== '') sh.getRange(rowN, col[h] + 1).setValue(val); };
  var dealId = p.dealId;
  if (!rowN) {   // deal baru
    if (!str_(p.klien)) return { ok: false, text: 'Nama klien tiada.' };
    rowN = firstEmptyRow_(sh, col[COL.klien] + 1);
    dealId = nextDealId_(sh, col[COL.id] + 1);
    set(COL.id, dealId); set('Tarikh mula', new Date()); set(COL.klien, str_(p.klien)); set(COL.peringkat, '1 Dihubungi');
  }
  set(COL.pic, p.pic); set(COL.tel, p.telefon ? "'" + p.telefon : null); set(COL.emel, p.emel); set(COL.alamat, p.alamat);
  set(COL.jenis, p.jenis); set(COL.projek, p.projek); set(COL.ringkasan, p.ringkasan); set(COL.tempoh, p.tempohHari);
  set(COL.maint, p.maintenanceBulanan); set(COL.domain, p.domainTahunan); set(COL.db, p.database);
  var items = (p.items || []).filter(function (it) { return it && str_(it.perkara); });
  if (kindKey !== 'rcpt' && items.length) {
    if (items.length > AYU.MAX_ITEM) return { ok: false, text: 'Maksimum ' + AYU.MAX_ITEM + ' perkara. Gabungkan beberapa perkara.' };
    writeItems_(ss, dealId, K.label, items);
    var bina = items.filter(function (it) { return !/domain|maintenance/i.test(it.perkara); })
      .reduce(function (a, it) { return a + num_(it.qty || 1) * num_(it.harga); }, 0);
    if (bina > 0) set(COL.kos, bina);
  }
  SpreadsheetApp.flush();
  var ctx = loadRow_(ss, rowN);
  var pay = kindKey === 'rcpt' ? { amaun: num_(p.bayaranAmaun), kaedah: str_(p.bayaranKaedah) || 'Pindahan bank' } : null;
  var err = check_(kindKey, ctx, pay);
  if (err) return { ok: false, text: '⚠️ ' + err + ' (Deal ' + dealId + ' disimpan dalam tracker.)' };
  var r = generate_(kindKey, ctx, { pay: pay });
  return {
    ok: true,
    text: '✅ ' + K.label + ' ' + r.no + ' siap untuk ' + ctx.deal.klien + ' (' + dealId + ', RM ' + money_(r.total) + ').\nSemak PDF, kemudian forward kepada klien.',
    file: { name: r.name + '.pdf', base64: Utilities.base64Encode(r.pdf.getBlob().getBytes()) },
    link: r.pdf.getUrl()
  };
}

function firstEmptyRow_(sh, colKlien) {
  var n = Math.max(sh.getLastRow(), 2), vals = sh.getRange(2, colKlien, n - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) if (!str_(vals[i][0])) return i + 2;
  return n + 1;
}
function nextDealId_(sh, colId) {
  var vals = sh.getRange(2, colId, Math.max(sh.getLastRow() - 1, 1), 1).getValues(), max = 0;
  vals.forEach(function (r) { var m = /^BL-D-(\d+)$/i.exec(str_(r[0])); if (m) max = Math.max(max, parseInt(m[1], 10)); });
  return 'BL-D-' + ('00' + (max + 1)).slice(-3);
}
// Ganti perkara bagi (dealId, dokumen) dalam tab Item
function writeItems_(ss, dealId, label, items) {
  var sh = ss.getSheetByName(AYU.SHEET_ITEM), n = Math.max(sh.getLastRow() - 1, 1);
  var rows = sh.getRange(2, 1, n, 2).getValues();
  rows.forEach(function (r, i) { if (str_(r[0]).toUpperCase() === dealId.toUpperCase() && str_(r[1]) === label) sh.getRange(i + 2, 1, 1, 5).clearContent(); });
  SpreadsheetApp.flush();
  var colA = sh.getRange(2, 1, Math.max(sh.getLastRow(), 300), 1).getValues(), k = 0;
  for (var i = 0; i < colA.length && k < items.length; i++) {
    if (str_(colA[i][0])) continue;
    var it = items[k++];
    sh.getRange(i + 2, 1, 1, 5).setValues([[dealId, label, str_(it.perkara), num_(it.qty) || 1, num_(it.harga)]]);
  }
}

function dealsText_(ss) {
  var sh = ss.getSheetByName(AYU.SHEET_DEALS), lastCol = sh.getLastColumn(), n = sh.getLastRow() - 1;
  if (n < 1) return 'Tiada deal dalam tracker.';
  var head = sh.getRange(1, 1, 1, lastCol).getValues()[0], col = {}; head.forEach(function (h, i) { col[h] = i; });
  var rows = sh.getRange(2, 1, n, lastCol).getValues(), L = [];
  rows.forEach(function (r) {
    var id = str_(r[col[COL.id]]), klien = str_(r[col[COL.klien]]), st = str_(r[col[COL.peringkat]]);
    if (!klien || /^[89X]/.test(st)) return;
    var inv = num_(r[col[COL.jumInv]]), paid = num_(r[col[COL.dibayar]]);
    L.push('• ' + (id || '(tiada Deal ID)') + ' · ' + klien + ' · ' + (st || '-') + (inv > 0 ? ' · baki RM ' + money_(Math.max(inv - paid, 0)) : ''));
  });
  return L.length ? '📋 Deal aktif (belum dibayar penuh)\n' + L.slice(0, 30).join('\n') : 'Tiada deal aktif. 👍';
}

// ---------------------------------------------------------------- isi kandungan (fungsi tulen, diuji)
function quoteTokens_(d, items, no, now) {
  var t = base_(d, items, no, now);
  t.SAH = fmtDate_(addDays_(now, AYU.SAH_HARI));
  t.PROJEK = d.projek || defaultProjek_(d);
  t.RINGKASAN = d.ringkasan || ' ';
  t.TEMPOH = d.tempoh ? d.tempoh + ' hari bekerja selepas setuju dan bahan lengkap diterima' : 'Dimaklumkan selepas skop dimuktamadkan';
  t.MAINT = d.maint > 0 ? 'Maintenance: RM ' + money_(d.maint) + ' / bulan (hosting, pembetulan bug, backup, 2 perubahan kecil)' : 'Maintenance: tidak termasuk dalam sebut harga ini.';
  t.DB = /berbayar/i.test(d.db) ? 'Database: pakej berbayar dinasihatkan. Kos ikut penyedia, dimaklumkan sebelum dilanggan.'
       : /tiada/i.test(d.db) ? 'Database: tidak diperlukan untuk projek ini.'
       : 'Database: pakej percuma. Pakej berbayar hanya jika perlu, dimaklumkan dahulu.';
  t.DOMAIN = d.domain > 0 ? 'Domain: anggaran RM ' + money_(d.domain) + ' / tahun, harga sebenar disahkan sebelum dibeli.'
           : 'Domain: dinasihatkan mengikut nama yang dipilih, harga disahkan sebelum dibeli.';
  return t;
}

function invoiceTokens_(d, items, no, now) {
  var t = base_(d, items, no, now), total = sum_(items), baki = total - d.dibayar;
  t.DUE = fmtDate_(addDays_(now, AYU.BAYAR_HARI));
  t.PROJEK = d.projek || defaultProjek_(d);
  t.RUJUKAN = 'Rujukan sebut harga: ' + (d.noQ || '-') + '  •  Tarikh serahan: ' + (isDate_(d.tarikhSerah) ? fmtDate_(d.tarikhSerah) : '-');
  t.DIBAYAR = money_(d.dibayar);
  t.PELARASAN = '0.00';
  t.BAKI = money_(Math.max(baki, 0));
  t.STATUS = baki <= 0.005 ? 'DIBAYAR' : d.dibayar > 0 ? 'SEBAHAGIAN' : 'BELUM BAYAR';
  t.TARIKH_BAYAR = isDate_(d.tarikhBayar) && d.dibayar > 0 ? fmtDate_(d.tarikhBayar) : '-';
  return t;
}

// Resit: satu baris "Bayaran bagi invois ..." dengan amaun dalam "Jumlah dibayar (RM)"
function receiptItems_(d, amaun) {
  var amt = amaun > 0 ? amaun : d.dibayar;
  return amt > 0 ? [{ perkara: 'Bayaran bagi invois ' + (d.noInv || (d.projek || d.klien)), qty: 1, harga: amt }] : [];
}

function receiptTokens_(d, items, no, now) {
  var t = base_(d, items, no, now), baki = d.jumInv > 0 ? Math.max(d.jumInv - d.dibayar, 0) : 0;
  t.TARIKH = fmtDate_(isDate_(d.tarikhBayar) ? d.tarikhBayar : now);
  t.KAEDAH = d.kaedah || 'Pindahan bank';
  t.PROJEK = d.projek || defaultProjek_(d);
  t.RUJUKAN = 'Rujukan invois: ' + (d.noInv || '-');
  t.CATATAN = 'Terima kasih. ' + (d.jumInv > 0 ? (baki <= 0.005 ? 'Invois ini telah dibayar sepenuhnya. ' : 'Baki invois selepas bayaran ini: RM ' + money_(baki) + '. ') : '') +
    'Resit ini dijana komputer, tiada tandatangan diperlukan.';
  return t;
}

function base_(d, items, no, now) {
  var t = {
    NO: no, KLIEN: d.klien,
    PIC: [d.pic, [d.emel, d.tel].filter(Boolean).join(' / ')].filter(Boolean).join('  •  ') || ' ',
    ALAMAT: d.alamat || ' ', TARIKH: fmtDate_(now), JUMLAH: money_(sum_(items))
  };
  for (var i = 0; i < AYU.MAX_ITEM; i++) {
    var it = items[i];
    t['I' + (i + 1)] = it ? it.perkara : '';
    t['Q' + (i + 1)] = it ? String(it.qty) : '';
    t['A' + (i + 1)] = it ? money_(it.qty * it.harga) : '';
  }
  return t;
}

function itemsFor_(ss, d, label) {
  var out = [], sh = ss.getSheetByName(AYU.SHEET_ITEM);
  if (sh && d.id && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(function (r) {
      if (str_(r[0]) === d.id && str_(r[1]) === label && str_(r[2])) out.push({ perkara: str_(r[2]), qty: num_(r[3]) || 1, harga: num_(r[4]) });
    });
  }
  if (!out.length && d.kos > 0) out.push({ perkara: 'Pembinaan ' + (d.jenis ? d.jenis.toLowerCase() : 'sistem') + ': ' + (d.projek || d.klien), qty: 1, harga: d.kos });
  return out;
}

// Nombor seterusnya = terbesar + 1, tetapi tidak kurang daripada `mula` (Danial: sebut harga mula 051, invois & resit 050).
function nextNumber_(prefix, year, values, mula) {
  var re = new RegExp('^' + prefix + '-' + year + '-(\\d+)$'), max = (mula || 1) - 1;
  values.forEach(function (x) { var m = re.exec(String(x).trim()); if (m) max = Math.max(max, parseInt(m[1], 10)); });
  return prefix + '-' + year + '-' + ('00' + (max + 1)).slice(-3);
}

function defaultProjek_(d) { return (d.jenis || 'Sistem') + ' untuk ' + d.klien; }
function stageNo_(s) { var m = /^(\d)/.exec(String(s || '')); return m ? parseInt(m[1], 10) : 0; }
function sum_(items) { return items.reduce(function (a, it) { return a + it.qty * it.harga; }, 0); }
function money_(n) { var s = (Math.round(Number(n || 0) * 100) / 100).toFixed(2).split('.'); return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + s[1]; }
function num_(x) { if (typeof x === 'number') return x; var n = parseFloat(String(x || '').replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; }
function str_(x) { return x == null ? '' : String(x).trim(); }
function isDate_(x) { return Object.prototype.toString.call(x) === '[object Date]' && !isNaN(x.getTime()); }
function addDays_(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
function fmtDate_(d) { return Utilities.formatDate(d, AYU.TZ, 'dd MMM yyyy'); }
function esc_(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

function clientFolder_(rootId, klien) {
  var root = DriveApp.getFolderById(rootId), safe = klien.replace(/[\\\/:*?"<>|#]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  var it = root.getFoldersByName(safe);
  return it.hasNext() ? it.next() : root.createFolder(safe);
}

// ---------------------------------------------------------------- Markas (pilihan)
function markas_(p, sedang) {
  if (!p.MARKAS_URL || !p.MARKAS_AGENT_KEY) return;
  try {
    UrlFetchApp.fetch(p.MARKAS_URL.replace(/\/$/, '') + '/api/status', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + p.MARKAS_AGENT_KEY },
      payload: JSON.stringify({ agent: AYU.AGENT, sedang: sedang, sibuk: false })
    });
  } catch (e) { Logger.log('Markas: ' + e); }
}
