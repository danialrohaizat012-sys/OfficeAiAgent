// Ayu faham bahasa biasa (Claude Haiku 5.5): tukar mesej Danial di Telegram kepada rancangan berstruktur.
// Rancangan ditunjuk kepada Danial dahulu; tiada apa disimpan atau dijana sehingga Danial tekan ✅.
// Rahsia: ANTHROPIC_API_KEY di Vercel (bukan dalam kod). Fail bermula "_" tidak jadi laluan API.

import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

export const MODEL = "claude-haiku-5-5";
export const aiReady = () => !!process.env.ANTHROPIC_API_KEY;

const Item = z.object({
  perkara: z.string().describe("Nama perkara seperti dalam dokumen, contoh 'Pembinaan website katalog' atau 'Domain kedaiali.my (1 tahun)'"),
  qty: z.number().describe("Kuantiti, biasanya 1"),
  harga: z.number().describe("Harga seunit dalam RM, nombor sahaja"),
});

export const Rancangan = z.object({
  niat: z.enum(["sebutharga", "invois", "resit", "senarai", "lain"]).describe("Apa Danial mahu: sebutharga, invois, resit, senarai deal, atau lain (soalan/perbualan/tidak jelas)"),
  dealId: z.string().nullable().describe("Deal ID sedia ada (format BL-D-001) jika klien sudah ada dalam senarai deal atau Danial sebut ID; null jika deal baru"),
  klien: z.string().nullable().describe("Nama perniagaan klien"),
  pic: z.string().nullable(),
  telefon: z.string().nullable(),
  emel: z.string().nullable(),
  alamat: z.string().nullable(),
  jenis: z.enum(["Website", "Sistem"]).nullable(),
  projek: z.string().nullable().describe("Nama projek ringkas, contoh 'Website katalog Kedai Ali'"),
  ringkasan: z.string().nullable().describe("1 ayat ringkasan projek untuk sebut harga, hanya jika Danial beri butiran"),
  tempohHari: z.number().nullable().describe("Tempoh siap dalam hari bekerja"),
  maintenanceBulanan: z.number().nullable().describe("Maintenance RM sebulan"),
  domainTahunan: z.number().nullable().describe("Harga domain RM setahun"),
  database: z.enum(["Percuma (lalai)", "Berbayar (dinasihatkan)", "Tiada database"]).nullable(),
  items: z.array(Item).describe("Perkara berharga untuk dokumen ini (maksimum 3). Kosong untuk resit/senarai/lain"),
  bayaranAmaun: z.number().nullable().describe("Untuk resit: amaun yang klien bayar (RM)"),
  bayaranKaedah: z.string().nullable().describe("Untuk resit: DuitNow, Pindahan bank, Tunai, dsb."),
  soalan: z.string().nullable().describe("Jika maklumat penting tiada (contoh harga tiada, klien tidak jelas), soalan ringkas dalam Bahasa Melayu kepada Danial. Null jika cukup"),
});

const SYSTEM = `Anda Ayu, admin BinaLab (jenama milik ROI Resources). BinaLab bina website dan sistem untuk perniagaan kecil.
Tugas anda: baca mesej Danial (pemilik) dan keluarkan maklumat untuk sebut harga, invois atau resit. Jangan tulis dokumen; hanya isi medan.

Peraturan:
- Harga dalam RM sebagai nombor (RM1,200 → 1200). Jangan reka harga atau maklumat yang Danial tidak sebut; biarkan null.
- Jika klien sudah ada dalam SENARAI DEAL di bawah (nama sama atau hampir sama), guna dealId itu. Jika tiada, dealId = null (deal baru).
- items: satu baris bagi setiap perkara berharga, maksimum 3. Kerja pembinaan → "Pembinaan <website/sistem>: <ringkas>". Domain → "Domain <nama domain jika disebut> (1 tahun)" dengan harga domain. Maintenance bulanan untuk sebut harga JANGAN dimasukkan dalam items (letak dalam maintenanceBulanan sahaja); untuk invois, masukkan hanya jika Danial kata caj maintenance termasuk dalam invois itu.
- Untuk invois/sebut harga klien sedia ada tanpa perkara baru disebut, items = [] (Ayu guna perkara yang sudah ada).
- Resit: niat "resit", isi bayaranAmaun dan bayaranKaedah (lalai "Pindahan bank" jika tidak disebut).
- Jika Danial hanya bertanya/berbual atau arahan tidak jelas, niat "lain" dan tulis soalan ringkas.
- Jika sebut harga/invois deal BARU tanpa sebarang harga, isi soalan meminta harga.`;

// text: mesej Danial. deals: [{ id, klien, peringkat }] dari Ayu (untuk padankan nama klien).
export async function fahami(text, deals = []) {
  const client = new Anthropic();
  const senarai = deals.length ? deals.map(d => `${d.id || "(tiada ID)"} · ${d.klien} · ${d.peringkat || "-"}`).join("\n") : "(tiada deal)";
  const res = await client.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: "low", format: zodOutputFormat(Rancangan) },
    system: SYSTEM,
    messages: [{ role: "user", content: `SENARAI DEAL:\n${senarai}\n\nMESEJ DANIAL:\n${text}` }],
  });
  if (res.stop_reason === "refusal") return { ok: false, text: "Ayu tak dapat proses mesej ini. Cuba tulis semula dengan lebih ringkas." };
  if (!res.parsed_output) return { ok: false, text: "Ayu tak faham mesej ini. Cuba lagi, atau guna /bantuan." };
  return { ok: true, plan: res.parsed_output, usage: res.usage };
}

const rm = n => "RM " + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const LABEL = { sebutharga: "Sebut harga", invois: "Invois", resit: "Resit" };

// Ringkasan apa yang Ayu faham, untuk disahkan Danial
export function ringkasRancangan(p, deals = []) {
  const ada = p.dealId && deals.find(d => (d.id || "").toUpperCase() === p.dealId.toUpperCase());
  const L = [`🤖 Ayu faham: ${LABEL[p.niat]} · ${p.klien || (ada && ada.klien) || "?"} ${ada ? "(" + ada.id + ")" : "(deal baru)"}`];
  const f = [["PIC", p.pic], ["Telefon", p.telefon], ["E-mel", p.emel], ["Alamat", p.alamat], ["Jenis", p.jenis], ["Projek", p.projek],
    ["Tempoh siap", p.tempohHari && p.tempohHari + " hari bekerja"], ["Maintenance", p.maintenanceBulanan != null && rm(p.maintenanceBulanan) + " / bulan"],
    ["Domain", p.domainTahunan != null && rm(p.domainTahunan) + " / tahun"], ["Database", p.database]].filter(([, v]) => v);
  if (f.length) L.push(f.map(([k, v]) => `${k}: ${v}`).join(" · "));
  if (p.niat === "resit") L.push(`Bayaran: ${rm(p.bayaranAmaun)} (${p.bayaranKaedah || "Pindahan bank"})`);
  else if (p.items && p.items.length) {
    p.items.forEach(it => L.push(`• ${it.perkara}${it.qty !== 1 ? " × " + it.qty : ""} — ${rm(it.qty * it.harga)}`));
    L.push(`Jumlah: ${rm(p.items.reduce((a, it) => a + it.qty * it.harga, 0))}`);
  } else L.push("Perkara: guna yang sedia ada dalam tracker");
  L.push(ada ? "Tekan ✅ untuk kemas kini tracker dan jana PDF." : "Tekan ✅ untuk cipta deal baru dalam tracker dan jana PDF.");
  return L.join("\n");
}
