// Fungsi kongsi Telegram Bot (fail bermula "_" tidak jadi laluan API).
//
// Rahsia di Vercel → Settings → Environment Variables (JANGAN dalam kod):
//   TELEGRAM_BOT_TOKEN    token dari @BotFather
//   TELEGRAM_CHAT_DANIAL  Chat ID Danial (bot balas Chat ID bila tekan Start)
//   TELEGRAM_WEBHOOK_SECRET (pilihan) rahsia webhook; kalau tiada, dikira dari token
// Tanpa token, semua fungsi di sini senyap (tiada ralat), jadi Markas tetap jalan.

import crypto from "node:crypto";

export const tgReady = () => !!process.env.TELEGRAM_BOT_TOKEN;
export const danialChat = () => String(process.env.TELEGRAM_CHAT_DANIAL || "").trim();

export function webhookSecret() {
  if (process.env.TELEGRAM_WEBHOOK_SECRET) return process.env.TELEGRAM_WEBHOOK_SECRET;
  const t = process.env.TELEGRAM_BOT_TOKEN || "";
  return crypto.createHash("sha256").update("markas-webhook:" + t).digest("hex").slice(0, 48);
}

export async function tg(method, payload) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, skip: true };
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  return r.json().catch(() => ({ ok: false }));
}

const cut = t => (t.length > 4000 ? t.slice(0, 3990) + "\n…" : t);

export async function sendTo(chatId, text, keyboard) {
  if (!chatId || !tgReady()) return { ok: false, skip: true };
  return tg("sendMessage", { chat_id: chatId, text: cut(text), disable_web_page_preview: true, ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}) });
}

export const sendDanial = (text, keyboard) => sendTo(danialChat(), text, keyboard);

// Butang keputusan untuk satu agent (callback_data maks 64 bait)
export function decisionButtons(agentId) {
  return [
    [{ text: "✅ Setuju", callback_data: `d|${agentId}|ok` }, { text: "❌ Tolak", callback_data: `d|${agentId}|no` }],
    [{ text: "🕐 Bincang nanti", callback_data: `d|${agentId}|later` }],
  ];
}

// Hantar fail (PDF) kepada satu chat. base64 = kandungan fail.
export async function sendDocTo(chatId, filename, base64, caption) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !chatId) return { ok: false, skip: true };
  const fd = new FormData();
  fd.append("chat_id", String(chatId));
  if (caption) fd.append("caption", cut(caption).slice(0, 1000));
  fd.append("document", new Blob([Buffer.from(base64, "base64")], { type: "application/pdf" }), filename);
  const r = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: "POST", body: fd });
  return r.json().catch(() => ({ ok: false }));
}

// Panggil Ayu (Apps Script Web App dalam akaun Google Danial). AYU_URL di Vercel; kunci = MARKAS_AGENT_KEY.
export async function ayu(payload) {
  const url = process.env.AYU_URL;
  if (!url) return { ok: false, text: "Ayu belum disambung: tambah AYU_URL (URL Web App Ayu) di Vercel, kemudian Redeploy." };
  if (!/\/exec(\?|$)/.test(url)) return { ok: false, text: "AYU_URL mesti berakhir dengan /exec (bukan /dev). Salin semula Web app URL dari Deploy → Manage deployments." };
  try {
    // Apps Script balas 302 ke script.googleusercontent.com: ikut redirect sendiri dengan GET
    let r = await fetch(url, { method: "POST", redirect: "manual", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, key: process.env.MARKAS_AGENT_KEY }) });
    for (let i = 0; i < 3 && r.status >= 300 && r.status < 400 && r.headers.get("location"); i++) {
      r = await fetch(r.headers.get("location"), { redirect: "manual" });
    }
    const t = await r.text();
    try { return JSON.parse(t); } catch { return { ok: false, text: ayuDiagnose(r.status, t) }; }
  } catch (e) { return { ok: false, text: "Tak dapat hubungi Ayu: " + e.message }; }
}

// Terangkan balasan bukan-JSON dari Google dalam BM (untuk Danial betulkan tetapan Deploy)
function ayuDiagnose(status, html) {
  const title = ((/<title>([^<]*)<\/title>/i.exec(html) || [])[1] || "").trim();
  const body = html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
  let sebab = "Semak Deploy → Manage deployments: Execute as = Me, Who has access = Anyone.";
  if (/sign in|log masuk|accounts\.google/i.test(title + body)) sebab = "Google minta log masuk: tukar 'Who has access' kepada Anyone (bukan 'Anyone with Google account'), kemudian Deploy versi baru.";
  else if (/doPost|function not found|fungsi skrip/i.test(body)) sebab = "Deployment guna kod lama tanpa doPost: tampal Code.gs terkini, Save, kemudian Deploy → Manage deployments → ✏️ → Version: New version → Deploy.";
  else if (/authoriz|kebenaran|permission/i.test(body)) sebab = "Skrip perlu kebenaran: dalam Apps Script, Run fungsi sediakanAyu sekali dan Allow, kemudian Deploy versi baru.";
  else if (status === 404) sebab = "URL tak dijumpai: salin semula Web app URL (berakhir /exec) ke AYU_URL dan Redeploy Vercel.";
  return `Ayu balas bukan JSON (HTTP ${status}${title ? ", " + title : ""}).\n${sebab}\nPetikan: ${body}`;
}
