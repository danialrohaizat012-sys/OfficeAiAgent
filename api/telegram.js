// /api/telegram : Telegram Bot untuk Markas.
//
// POST (dari Telegram, webhook): header X-Telegram-Bot-Api-Secret-Token mesti betul.
//   /start      → bot balas Chat ID (untuk disimpan di Vercel / Apps Script)
//   /laporan    → (Danial sahaja) laporan harian Nadi terkini
//   /keputusan  → (Danial sahaja) senarai perkara perlu keputusan, dengan butang
//   butang Setuju / Tolak / Bincang nanti → (Danial sahaja) kemas kini status agent
//
// GET ?setup=1 (dari dashboard, header x-markas-code): sambung webhook + senarai arahan bot.
// Rahsia: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_DANIAL (lihat api/_telegram.js).

import { CONFIG, AGENT_IDS, K, LOG_MAX, JAWAB_TTL, redis, isViewer, body, send, fail, readAll } from "./_lib.js";
import { tg, tgReady, danialChat, sendTo, webhookSecret, decisionButtons, sendDocTo, ayu } from "./_telegram.js";
import { leaderId } from "./_rumus.js";
import { aiReady, fahami, ringkasRancangan } from "./_ayuai.js";
import { laporanKos } from "./_claude.js";
import crypto from "node:crypto";

const JAWAPAN = { ok: "✅ Setuju", no: "❌ Tolak", later: "🕐 Bincang nanti" };
const nama = id => ((CONFIG.agent || []).find(a => a.id === id) || {}).nama || id;
const jam = () => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kuala_Lumpur", hour: "2-digit", minute: "2-digit" }).format(new Date());

export default async function handler(req, res) {
  try {
    if (req.method === "GET") return await setup(req, res);
    if (req.method !== "POST") return send(res, 405, { ok: false, ralat: "Guna POST" });
    if (req.headers["x-telegram-bot-api-secret-token"] !== webhookSecret()) return send(res, 401, { ok: false });
    const u = body(req) || {};
    if (u.callback_query) await onButton(u.callback_query);
    else if (u.message && u.message.text) await onMessage(u.message);
    return send(res, 200, { ok: true });
  } catch (e) {
    // Telegram cuba semula kalau bukan 200; log ralat tetapi balas 200
    console.error("[telegram]", e);
    return send(res, 200, { ok: false });
  }
}

// Halaman ringkas: buka /api/telegram?setup=1 dalam Safari, masukkan kod akses, tekan Sambung
const SETUP_PAGE = `<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sambung Telegram · Markas</title><style>body{margin:0;font-family:-apple-system,system-ui,sans-serif;background:#0F1B2D;color:#EEF2F7;display:grid;place-items:center;min-height:100vh;padding:20px;box-sizing:border-box}
.c{max-width:380px;width:100%;background:#16223a;border-radius:18px;padding:22px}h1{font-size:20px;margin:0 0 6px}p{color:#9AA5B8;font-size:14px;line-height:1.45}
input{width:100%;box-sizing:border-box;font-size:17px;padding:12px;border-radius:12px;border:1px solid #2c3a57;background:#0F1B2D;color:#fff}
button{margin-top:12px;width:100%;font-size:16px;font-weight:700;padding:13px;border:0;border-radius:12px;background:#B58A4A;color:#091411}
#o{margin-top:14px;font-size:14px;line-height:1.5;white-space:pre-wrap}</style></head><body><div class="c">
<h1>🤖 Sambung Telegram</h1><p>Masukkan kod akses Markas (MARKAS_VIEW_CODE) dan tekan Sambung. Buat sekali sahaja selepas TELEGRAM_BOT_TOKEN ditambah di Vercel dan Redeploy.</p>
<input id="k" type="password" placeholder="Kod akses" autocomplete="current-password"><button id="b">Sambung</button><div id="o"></div></div>
<script>document.getElementById("b").onclick=async()=>{const o=document.getElementById("o");o.textContent="Menyambung…";
try{const r=await fetch("/api/telegram?setup=1",{headers:{"x-markas-code":document.getElementById("k").value.trim()},cache:"no-store"});const j=await r.json();
o.textContent=j.ok?"✅ Berjaya! Bot "+(j.bot||"")+" disambung.\\n\\nLangkah seterusnya: buka bot dalam Telegram dan tekan Start untuk dapat Chat ID."+(j.danial?"\\n\\n✅ TELEGRAM_CHAT_DANIAL dah ada. Cuba hantar /laporan kepada bot.":""):"❌ "+(j.ralat||("Ralat "+r.status));}
catch(e){o.textContent="❌ Tak dapat hubungi server: "+e.message}};</script></body></html>`;

async function setup(req, res) {
  try {
    if (!req.headers["x-markas-code"]) { res.setHeader("Content-Type", "text/html; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); return res.status(200).send(SETUP_PAGE); }
    if (!isViewer(req)) return send(res, 401, { ok: false, ralat: "Kod akses salah. Semak MARKAS_VIEW_CODE di Vercel." });
    if (!tgReady()) return send(res, 400, { ok: false, ralat: "TELEGRAM_BOT_TOKEN belum ada. Tambah di Vercel → Settings → Environment Variables, kemudian Deployments → Redeploy, dan cuba semula." });
    const url = `https://${req.headers["x-forwarded-host"] || req.headers.host}/api/telegram`;
    const a = await tg("setWebhook", { url, secret_token: webhookSecret(), allowed_updates: ["message", "callback_query"] });
    await tg("setMyCommands", { commands: [
      { command: "start", description: "Dapatkan Chat ID anda" },
      { command: "laporan", description: "Laporan harian Nadi (Danial)" },
      { command: "keputusan", description: "Perkara perlu keputusan (Danial)" },
      { command: "invois", description: "Ayu: invois, cth /invois BL-D-001" },
      { command: "resit", description: "Ayu: resit, cth /resit BL-D-001 359 DuitNow" },
      { command: "sebutharga", description: "Ayu: sebut harga, cth /sebutharga BL-D-002" },
      { command: "deal", description: "Ayu: senarai deal belum dibayar" },
      { command: "kos", description: "Kos AI bulan ini (semua staf)" },
    ] });
    const me = await tg("getMe", {});
    if (!me.ok) return send(res, 400, { ok: false, ralat: "Token Telegram ditolak (" + (me.description || "tidak sah") + "). Salin semula token dari @BotFather ke TELEGRAM_BOT_TOKEN, Redeploy." });
    return send(res, 200, { ok: !!a.ok, bot: me.result ? "@" + me.result.username : null, danial: !!danialChat(), ralat: a.ok ? null : a.description });
  } catch (e) { return fail(res, e); }
}

async function onMessage(m) {
  const chat = String(m.chat.id), text = m.text.trim().split(/\s+/)[0].replace(/@.*$/, "").toLowerCase();
  const isDanial = chat === danialChat();
  if (text === "/start" || !isDanial) {
    return sendTo(chat, `Salam ${m.from && m.from.first_name || ""}! 👋\nIni bot Markas ROI Resources.\n\nChat ID anda: ${chat}\n\nBeri nombor ini kepada Danial untuk disambung.` +
      (isDanial ? "\n\n✅ Anda disambung sebagai Danial. Cuba /laporan atau /keputusan." : ""));
  }
  // ---- Ayu (BinaLab): invois / resit / sebut harga / senarai deal
  const args = m.text.trim().split(/\s+/).slice(1);
  const JENIS = { "/invois": "inv", "/resit": "rcpt", "/sebutharga": "quote" };
  if (text === "/deal") { const r = await ayu({ action: "deals" }); return sendTo(chat, r.text || "Tiada jawapan dari Ayu."); }
  if (JENIS[text]) return ayuPreview(chat, JENIS[text], args);
  if (text === "/bantuan" || text === "/help") return sendTo(chat, BANTUAN);
  if (text === "/kos") return sendTo(chat, await laporanKos());
  if (!text.startsWith("/") && aiReady()) return ayuAI(chat, m.text.trim());   // mesej biasa → Ayu AI

  const all = await readAll();
  if (text === "/laporan") {
    const s = all[leaderId(CONFIG)];
    return sendTo(chat, s && s.report ? "📋 " + s.report : "Nadi belum rumus laporan hari ini.");
  }
  if (text === "/keputusan") {
    const hold = new Set((CONFIG.pejabat || []).filter(o => o.status === "hold").map(o => o.id));
    const pej = id => ((CONFIG.agent || []).find(a => a.id === id) || {}).pejabat;
    const open = Object.entries(all).filter(([id, s]) => s.keputusan && !hold.has(pej(id)));   // venture on hold diabaikan
    if (!open.length) return sendTo(chat, "Tiada perkara perlu keputusan. 👍");
    for (const [id, s] of open.slice(0, 8)) await sendTo(chat, `⚠️ ${nama(id)}\n\n${s.keputusan}`, decisionButtons(id));
    return;
  }
  // "/senarai deal" dsb. (arahan tak dikenali + ayat) → anggap mesej biasa untuk Ayu AI
  if (aiReady() && args.length) return ayuAI(chat, m.text.trim().replace(/^\/(\S*)/, "$1"));
  return sendTo(chat, "Arahan: /laporan · /keputusan · /invois · /resit · /sebutharga · /deal · /kos · /bantuan\nAtau tulis biasa (tanpa /), contoh: senarai deal");
}

// ---- Ayu AI: mesej biasa → Claude Haiku 5.5 faham → rancangan → Danial sahkan → Ayu simpan & jana
const PLAN_TTL = 3600;
const kPlan = id => `markas:ayu:plan:${id}`;
async function ayuAI(chat, text) {
  if (text.length > 2000) return sendTo(chat, "Mesej terlalu panjang. Ringkaskan maklumat deal (klien, perkara, harga).");
  await tg("sendChatAction", { chat_id: chat, action: "typing" });
  const senarai = await ayu({ action: "senarai" });
  const deals = senarai.ok && Array.isArray(senarai.deals) ? senarai.deals : [];
  let f;
  try { f = await fahami(text, deals); }
  catch (e) { console.error("[ayu-ai]", e); return sendTo(chat, "Ayu AI ralat: " + (e.status ? `HTTP ${e.status} ` : "") + (e.message || "").slice(0, 200)); }
  if (!f.ok) return sendTo(chat, f.text);
  const p = f.plan;
  if (p.niat === "senarai") { const r = await ayu({ action: "deals" }); return sendTo(chat, r.text || "Tiada jawapan dari Ayu."); }
  if (p.niat === "lain" || p.soalan) return sendTo(chat, p.soalan || "Saya boleh bantu buat sebut harga, invois dan resit. Contoh: \"Buat quotation Kedai Ali, website katalog 800, domain 60\".");
  if (!p.dealId && !(p.items && p.items.length)) return sendTo(chat, "Deal baru perlukan sekurang-kurangnya satu perkara dan harga.");
  if (p.niat === "resit" && !(p.bayaranAmaun > 0)) return sendTo(chat, "Berapa amaun yang klien bayar?");
  const id = crypto.randomBytes(6).toString("hex");
  await redis([["SET", kPlan(id), JSON.stringify(p), "EX", PLAN_TTL]]);
  return sendTo(chat, ringkasRancangan(p, deals), [[{ text: "✅ Teruskan", callback_data: `p|${id}` }, { text: "❌ Batal", callback_data: "a|x" }]]);
}

async function onPlanButton(q, id) {
  const chat = q.message.chat.id;
  const [raw] = await redis([["GET", kPlan(id)]]);
  if (!raw) {
    await tg("answerCallbackQuery", { callback_query_id: q.id, text: "Rancangan dah tamat tempoh. Hantar semula mesej." });
    return;
  }
  await redis([["DEL", kPlan(id)]]);   // elak jana dua kali bila butang ditekan semula
  await tg("answerCallbackQuery", { callback_query_id: q.id, text: "⏳ Ayu sedang simpan & jana…" });
  await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: `${q.message.text}\n\n— ⏳ Ayu sedang simpan dalam tracker & jana PDF…` });
  const r = await ayu({ action: "simpan_jana", plan: JSON.parse(raw) });
  await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: `${q.message.text}\n\n— ${r.ok ? "✅ Siap" : "⚠️ Gagal"} (${jam()})` });
  return sendAyuResult(chat, r);
}

async function sendAyuResult(chat, r) {
  if (!r.ok) return sendTo(chat, r.text || "Ayu gagal menjana.");
  if (r.file && r.file.base64) {
    const d = await sendDocTo(chat, r.file.name, r.file.base64, r.text);
    if (d && d.ok) return;
  }
  return sendTo(chat, r.text + (r.link ? "\n" + r.link : ""));
}

const BANTUAN = `Arahan RoiBot
/laporan — laporan harian Nadi
/keputusan — perkara perlu keputusan
/invois BL-D-001 — Ayu jana invois (ikut tracker + tab Item)
/resit BL-D-001 359 DuitNow — rekod bayaran RM359 & jana resit
/sebutharga BL-D-001 — Ayu jana sebut harga
/deal — senarai deal belum dibayar penuh
/kos — kos AI bulan ini (semua staf)

Atau tulis biasa, contoh:
"Buat quotation Kedai Ali, website katalog 800, domain kedaiali.my 60, maintenance 50 sebulan"
"Invois 3 Abdul Motor"
"Ustaz Yi dah bayar 359 DuitNow"

Ayu tunjuk butiran dahulu. Tekan ✅ Jana untuk dapat PDF. Ayu tidak hantar apa-apa kepada klien.`;

// Pratonton dari Ayu + butang Jana / Batal. callback_data maks 64 bait: a|jenis|dealId|amaun|kaedah
async function ayuPreview(chat, jenis, args) {
  const dealId = (args[0] || "").toUpperCase();
  if (!dealId) return sendTo(chat, jenis === "rcpt" ? "Contoh: /resit BL-D-001 359 DuitNow" : `Contoh: /${jenis === "inv" ? "invois" : "sebutharga"} BL-D-001`);
  let amaun = "", kaedah = "";
  if (jenis === "rcpt") {
    amaun = String(args[1] || "").replace(/[^0-9.]/g, "");
    if (!(Number(amaun) > 0)) return sendTo(chat, "Nyatakan amaun bayaran. Contoh: /resit " + dealId + " 359 DuitNow");
    kaedah = args.slice(2).join(" ") || "Pindahan bank";
  }
  const r = await ayu({ action: "preview", jenis, dealId, amaun, kaedah });
  if (!r.ok) return sendTo(chat, r.text || "Ayu tidak dapat sediakan pratonton.");
  let data = ["a", jenis, dealId, amaun, kaedah].join("|");
  while (Buffer.byteLength(data) > 64 && kaedah) { kaedah = kaedah.slice(0, -1); data = ["a", jenis, dealId, amaun, kaedah].join("|"); }
  return sendTo(chat, r.text, [[{ text: "✅ Jana", callback_data: data }, { text: "❌ Batal", callback_data: "a|x" }]]);
}

async function onAyuButton(q, parts) {
  const chat = q.message.chat.id;
  if (parts[1] === "x") {
    await tg("answerCallbackQuery", { callback_query_id: q.id, text: "Dibatalkan" });
    return tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: `${q.message.text}\n\n— ❌ Dibatalkan` });
  }
  const [, jenis, dealId, amaun, kaedah] = parts;
  await tg("answerCallbackQuery", { callback_query_id: q.id, text: "⏳ Ayu sedang menjana…" });
  await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: `${q.message.text}\n\n— ⏳ Ayu sedang menjana PDF…` });
  const r = await ayu({ action: "jana", jenis, dealId, amaun, kaedah });
  await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: `${q.message.text}\n\n— ${r.ok ? "✅ Siap" : "⚠️ Gagal"} (${jam()})` });
  return sendAyuResult(chat, r);
}

async function onButton(q) {
  const chat = String(q.message && q.message.chat.id), parts = String(q.data || "").split("|"), [kind, id, ans] = parts;
  if (kind === "a" || kind === "p") {
    if (chat !== danialChat()) return tg("answerCallbackQuery", { callback_query_id: q.id, text: "Hanya Danial boleh guna Ayu." });
    return kind === "p" ? onPlanButton(q, parts[1]) : onAyuButton(q, parts);
  }
  if (chat !== danialChat() || kind !== "d" || !AGENT_IDS.has(id) || !JAWAPAN[ans]) {
    return tg("answerCallbackQuery", { callback_query_id: q.id, text: "Hanya Danial boleh buat keputusan." });
  }
  const [raw] = await redis([["GET", K.status(id)]]);
  const s = raw ? JSON.parse(raw) : null;
  const now = new Date().toISOString();
  let note;
  if (!s || !s.keputusan) note = "Perkara ini dah selesai sebelum ini.";
  else if (ans === "later") {
    await redis([["LPUSH", K.log(id), JSON.stringify({ masa: now, sedang: "🕐 Danial: bincang nanti", sibuk: !!s.sibuk })], ["LTRIM", K.log(id), 0, LOG_MAX - 1]]);
    note = "Ditangguh. Nadi akan ingatkan dalam laporan pagi.";
  } else {
    const was = s.keputusan; s.keputusan = null; s.jawapanDanial = { jawapan: JAWAPAN[ans], pada: now };
    await redis([
      ["SET", K.status(id), JSON.stringify(s)],
      ["SET", K.jawab(id), was, "EX", JAWAB_TTL],
      ["LPUSH", K.log(id), JSON.stringify({ masa: now, selesai: `${was} → ${JAWAPAN[ans]}`, oleh: "Danial (Telegram)" })],
      ["LTRIM", K.log(id), 0, LOG_MAX - 1],
    ]);
    note = `${JAWAPAN[ans]} · disimpan`;
  }
  await tg("answerCallbackQuery", { callback_query_id: q.id, text: note });
  if (q.message && q.message.text) {
    await tg("editMessageText", { chat_id: q.message.chat.id, message_id: q.message.message_id,
      text: `${q.message.text}\n\n— ${JAWAPAN[ans]} oleh Danial (${jam()})`, ...(ans === "later" ? { reply_markup: { inline_keyboard: decisionButtons(id) } } : {}) });
  }
}
