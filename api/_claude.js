// SATU-SATUNYA pintu ke Claude untuk semua staf AI ROI Resources (Ayu, Joe, Kront, ...).
// Semua guna satu akaun & satu ANTHROPIC_API_KEY di Vercel. Jangan panggil Anthropic terus dari fail lain
// atau dari Apps Script: lalu sini supaya kos dikira dan had dikuatkuasakan.
//
// Kawalan kos (Vercel → Environment Variables, pilihan):
//   AI_BAJET_USD   bajet bulanan semua staf (lalai 5). Bila dicapai, AI berhenti sehingga bulan depan.
//   AI_HAD_HARIAN  bilangan panggilan sehari semua staf (lalai 150).
// Lapisan terakhir: had belanja bulanan di console.anthropic.com (Danial tetapkan sendiri).

import Anthropic from "@anthropic-ai/sdk";
import { redis, hasRedis } from "./_lib.js";

// Harga USD setiap 1 juta token (input, output). Model yang dibenarkan sahaja.
export const HARGA = {
  "claude-haiku-5-5": { in: 0.10, out: 0.50, cacheRead: 0.01 },
  "claude-sonnet-5-5": { in: 2, out: 10, cacheRead: 0.10 },
  "claude-opus-5-5": { in: 4, out: 20, cacheRead: 0.20 },
};
export const aiReady = () => !!process.env.ANTHROPIC_API_KEY;
const bajet = () => Number(process.env.AI_BAJET_USD || 5);
const hadHarian = () => Number(process.env.AI_HAD_HARIAN || 150);

const tz = f => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur", ...f }).format(new Date());
const bulan = () => tz({ year: "numeric", month: "2-digit" }).slice(0, 7);   // 2026-12
const hari = () => tz({ year: "numeric", month: "2-digit", day: "2-digit" }); // 2026-12-01
const K = {
  kos: () => `markas:ai:kos:${bulan()}`,
  kosStaf: s => `markas:ai:kos:${bulan()}:${s}`,
  panggilan: () => `markas:ai:panggilan:${hari()}`,
  stafSet: () => `markas:ai:staf:${bulan()}`,
};

export function kosUSD(model, usage = {}) {
  const h = HARGA[model]; if (!h) return 0;
  const input = (usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0) * 1.25;
  return (input * h.in + (usage.cache_read_input_tokens || 0) * h.cacheRead + (usage.output_tokens || 0) * h.out) / 1e6;
}

// Semak sebelum panggil: { ok } atau { ok:false, text } (BM, untuk Danial)
export async function semakBajet() {
  if (!aiReady()) return { ok: false, text: "AI belum disambung (ANTHROPIC_API_KEY tiada di Vercel)." };
  if (!hasRedis()) return { ok: false, text: "AI ditutup: Upstash tiada, kos tak dapat dikira." };
  const [kos, n] = await redis([["GET", K.kos()], ["GET", K.panggilan()]]);
  if (Number(kos || 0) >= bajet()) return { ok: false, text: `⛔ Bajet AI bulan ini (USD ${bajet()}) dah habis. AI berhenti sehingga bulan depan. Arahan /invois, /resit dll masih boleh guna. Naikkan AI_BAJET_USD di Vercel kalau perlu.` };
  if (Number(n || 0) >= hadHarian()) return { ok: false, text: `⛔ Had ${hadHarian()} panggilan AI hari ini dah dicapai. Cuba esok, atau guna arahan /invois, /resit.` };
  return { ok: true };
}

async function catat(staf, model, usage) {
  const usd = kosUSD(model, usage), ttl = 40 * 24 * 3600;
  await redis([
    ["INCRBYFLOAT", K.kos(), usd.toFixed(6)], ["EXPIRE", K.kos(), ttl],
    ["INCRBYFLOAT", K.kosStaf(staf), usd.toFixed(6)], ["EXPIRE", K.kosStaf(staf), ttl],
    ["SADD", K.stafSet(), staf], ["EXPIRE", K.stafSet(), ttl],
    ["INCR", K.panggilan()], ["EXPIRE", K.panggilan(), 2 * 24 * 3600],
  ]);
  return usd;
}

// Panggil Claude dengan structured output (messages.parse). staf = id agent (contoh "ayu").
export async function tanyaClaude(staf, params) {
  if (!HARGA[params.model]) throw new Error(`Model ${params.model} tidak dibenarkan (lihat HARGA dalam api/_claude.js).`);
  const b = await semakBajet();
  if (!b.ok) return { ok: false, text: b.text };
  const res = await new Anthropic().messages.parse(params);
  await catat(staf, params.model, res.usage);
  return { ok: true, res };
}

// Ringkasan kos untuk /kos
export async function laporanKos() {
  const [kos, n, staf] = await redis([["GET", K.kos()], ["GET", K.panggilan()], ["SMEMBERS", K.stafSet()]]);
  const list = staf || [];
  const per = list.length ? await redis(list.map(s => ["GET", K.kosStaf(s)])) : [];
  const usd = Number(kos || 0), rm = x => "≈ RM " + (x * 4.4).toFixed(2);
  const L = [`💰 Kos AI bulan ${bulan()}`, `Jumlah: USD ${usd.toFixed(4)} (${rm(usd)}) daripada bajet USD ${bajet()}`, `Panggilan hari ini: ${Number(n || 0)} / ${hadHarian()}`];
  list.forEach((s, i) => L.push(`• ${s}: USD ${Number(per[i] || 0).toFixed(4)}`));
  if (!list.length) L.push("Belum ada penggunaan bulan ini.");
  return L.join("\n");
}
