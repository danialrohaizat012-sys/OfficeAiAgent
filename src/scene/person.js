import * as THREE from "three";
import { bakeStatic } from "./decor.js";
import { decal } from "./penaja.js";

// Figura pekerja gaya blok mainan: kepala silinder, badan trapezium,
// tangan "C", kaki blok. Duduk di kerusi (pejabat) atau berdiri (Command).

const SKIN_DEFAULT = "#F6C944";
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.05, ...extra });

const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m;
}

// Badan: kotak yang mengecil di bahagian atas (bahu lebih sempit dari pinggang)
function torsoGeo() {
  const g = new THREE.BoxGeometry(0.5, 0.42, 0.26);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, p.getX(i) * 0.72);
  g.computeVertexNormals();
  return g;
}

// Muka dilukis atas kanvas, dibalut pada kepala silinder
const faceCache = new Map();
// Ekspresi: "senyum" (sedia), "fokus" (sibuk), "risau" (perlu keputusan Danial)
// v = { lashes, lips, beard } (identiti watak: bulu mata & bibir untuk perempuan, janggut)
function faceTexture(skin, mood, v = {}) {
  const key = skin + mood + (v.lashes ? "L" : "") + (v.lips || "") + (v.beard || "");
  if (faceCache.has(key)) return faceCache.get(key);
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 128;
  const c = cv.getContext("2d");
  c.fillStyle = skin; c.fillRect(0, 0, 256, 128);
  const ink = "#1a1a1a";
  // janggut pendek (dilukis dulu, di bawah mulut)
  if (v.beard) {
    c.fillStyle = v.beard;
    c.beginPath(); c.moveTo(84, 66); c.quadraticCurveTo(88, 120, 128, 124); c.quadraticCurveTo(168, 120, 172, 66);
    c.quadraticCurveTo(164, 96, 128, 98); c.quadraticCurveTo(92, 96, 84, 66); c.fill();
    c.fillRect(108, 64, 40, 7);   // misai
  }
  // mata
  c.fillStyle = ink;
  const eyeH = mood === "fokus" ? 6 : mood === "risau" ? 10 : 9;
  c.beginPath(); c.ellipse(110, 54, 6, eyeH, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(146, 54, 6, eyeH, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "rgba(255,255,255,.9)";
  c.beginPath(); c.arc(112, 50, 2, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(148, 50, 2, 0, Math.PI * 2); c.fill();
  // kening
  c.strokeStyle = ink; c.lineWidth = 4; c.lineCap = "round";
  c.beginPath();
  if (mood === "fokus") { c.moveTo(101, 40); c.lineTo(117, 43); c.moveTo(139, 43); c.lineTo(155, 40); }
  else if (mood === "risau") { c.moveTo(101, 40); c.lineTo(117, 33); c.moveTo(139, 33); c.lineTo(155, 40); }
  else { c.moveTo(102, 38); c.lineTo(116, 36); c.moveTo(140, 36); c.lineTo(154, 38); }
  c.stroke();
  if (v.lashes) {   // bulu mata
    c.lineWidth = 3; c.beginPath();
    for (const [x, d] of [[110, -1], [146, 1]]) { c.moveTo(x + d * 5, 46); c.lineTo(x + d * 11, 41); c.moveTo(x + d * 1, 45); c.lineTo(x + d * 4, 39); }
    c.stroke();
  }
  // mulut
  c.lineWidth = v.lips ? 7 : 5; if (v.lips) c.strokeStyle = v.lips; c.beginPath();
  if (mood === "fokus") { c.moveTo(118, 82); c.lineTo(138, 82); }
  else if (mood === "risau") { c.moveTo(112, 86); c.quadraticCurveTo(120, 78, 128, 84); c.quadraticCurveTo(136, 90, 144, 82); }
  else c.arc(128, 72, 20, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
  if (mood === "risau") { // titik peluh
    c.fillStyle = "#7cc8ff"; c.beginPath(); c.moveTo(166, 34); c.quadraticCurveTo(160, 48, 166, 50); c.quadraticCurveTo(172, 48, 166, 34); c.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  faceCache.set(key, tex);
  return tex;
}

function hair(style, color, accent) {
  const g = new THREE.Group();
  const mat = std(color, { roughness: 0.6 });
  if (style === "tudung") {
    const cloth = std(color, { roughness: 0.8, side: THREE.DoubleSide });
    const open = 1.0; // bukaan muka (radian)
    const ps = Math.PI / 2 + open, pl = Math.PI * 2 - open * 2;
    g.add(mesh(new THREE.SphereGeometry(0.205, 24, 12, ps, pl, 0, Math.PI / 2), cloth, 0, 0.07, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.2, 24, 1, true, open, Math.PI * 2 - open * 2), cloth, 0, -0.03, 0));
    // lilitan dagu dan labuh di bahu
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.22, 24), cloth, 0, -0.22, -0.01));
    const chin = mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 24, Math.PI), cloth, 0, -0.07, 0.04);
    chin.rotation.set(Math.PI / 2 + 0.15, Math.PI, 0); g.add(chin);
    // pin kecil warna jenama
    g.add(mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: accent }), 0.14, -0.08, 0.12));
    return g;
  }
  if (style === "ekor-kuda") {   // rambut diikat tinggi + ekor kuda di belakang
    g.add(mesh(new THREE.SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, 0.08, -0.005));
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 20, 1, false, 0.9, Math.PI * 2 - 1.8), mat, 0, 0.04, 0));
    const fr = mesh(new THREE.BoxGeometry(0.3, 0.06, 0.08), mat, 0.03, 0.17, 0.15); fr.rotation.z = -0.25; g.add(fr);
    g.add(mesh(new THREE.TorusGeometry(0.045, 0.018, 6, 14), std(accent), 0, 0.2, -0.17));   // getah rambut
    const tail = mesh(new THREE.CylinderGeometry(0.055, 0.025, 0.36, 10), mat, 0, 0.06, -0.25); tail.rotation.x = -0.35; g.add(tail);
    return g;
  }
  if (style === "topi") {
    g.add(mesh(new THREE.SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(accent), 0, 0.1, 0));
    const brim = mesh(new THREE.BoxGeometry(0.3, 0.025, 0.2), std(accent), 0, 0.11, -0.2); g.add(brim); // topi terbalik ala gamer
    g.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), std(0xffffff), 0, 0.3, 0));
    g.add(mesh(new THREE.BoxGeometry(0.36, 0.08, 0.3), mat, 0, 0.0, -0.02));
    return g;
  }
  // rambut: pendek / kemas / panjang
  g.add(mesh(new THREE.SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, 0.08, -0.005));
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 20, 1, false, 0.9, Math.PI * 2 - 1.8), mat, 0, 0.04, 0));
  if (style === "kemas") {
    const part = mesh(new THREE.BoxGeometry(0.16, 0.06, 0.12), mat, 0.07, 0.22, 0.1); part.rotation.z = -0.3; g.add(part);
  } else if (style === "panjang") {
    g.add(mesh(new THREE.BoxGeometry(0.4, 0.42, 0.14), mat, 0, -0.12, -0.12));
    const fr = mesh(new THREE.BoxGeometry(0.3, 0.06, 0.08), mat, -0.03, 0.17, 0.15); fr.rotation.z = 0.2; g.add(fr);
  } else {
    const fr = mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), mat, 0, 0.17, 0.15); fr.rotation.x = 0.3; g.add(fr);
  }
  return g;
}

// Semua bahagian berwarna biasa dikongsi satu bahan "warna bucu" (vertex color),
// supaya setiap sendi digabung jadi satu objek: kurang kerja lukis untuk iPhone.
const PERSON_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.05, side: THREE.DoubleSide });
function toVertexColor(root) {
  root.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material) || !o.material.isMeshStandardMaterial || o.material.map) return;
    const c = o.material.color, geo = o.geometry.clone(), n = geo.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    geo.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    o.geometry = geo; o.material = PERSON_MAT;
  });
}

// Pose dikawal oleh state: sit (0 = berdiri, 1 = duduk), seatY (tinggi pinggul
// bila duduk), walk (fasa langkah), typing (menaip di meja).
const HIP_STAND = 0.62;

export function person(opts) {
  const { shirt, skin = SKIN_DEFAULT, pants = "#2B3550", hairStyle = "pendek", hairColor = "#3B2618", accent = shirt, npc = false, lead = false, collar = null, helmet = null, decals = [],
    gender = null, extras = [], extraColor = null } = opts;
  const female = gender === "perempuan";
  const tie = opts.tie !== undefined ? opts.tie : (female ? null : 0x1a2238);   // perempuan: tiada tali leher (lalai)
  const faceV = { lashes: female, lips: female ? "#c2456b" : "", beard: extras.includes("janggut") ? hairColor : "" };
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);           // dinaik/turunkan bila duduk
  const skinM = std(skin), shirtM = std(shirt), pantsM = std(pants);

  // --- pinggul + kaki (sendi di pinggul dan lutut)
  body.add(mesh(new THREE.BoxGeometry(0.5, 0.1, 0.26), pantsM, 0, HIP_STAND, 0));
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(sx * 0.125, HIP_STAND - 0.03, 0);
    hip.add(mesh(new THREE.BoxGeometry(0.23, 0.3, 0.24), pantsM, 0, -0.15, 0));
    const knee = new THREE.Group(); knee.position.set(0, -0.3, 0);
    knee.add(mesh(new THREE.BoxGeometry(0.23, 0.24, 0.22), pantsM, 0, -0.12, 0));
    knee.add(mesh(new THREE.BoxGeometry(0.23, 0.07, 0.3), pantsM, 0, -0.255, 0.04));
    hip.add(knee); body.add(hip);
    legs.push({ hip, knee });
  }

  // --- badan + leher + tali leher
  const torsoY = HIP_STAND + 0.26;
  body.add(mesh(torsoGeo(), shirtM, 0, torsoY, 0));
  if (collar) {
    // kemeja di bawah kot (bentuk V di dada)
    const v = new THREE.Shape(); v.moveTo(-0.08, 0.2); v.lineTo(0.08, 0.2); v.lineTo(0, -0.02); v.closePath();
    body.add(mesh(new THREE.ShapeGeometry(v), std(collar), 0, torsoY - 0.01, 0.131));
  }
  if (tie != null) body.add(mesh(new THREE.BoxGeometry(0.06, 0.2, 0.01), std(tie), 0, torsoY + 0.06, 0.134));
  body.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 12), skinM, 0, torsoY + 0.235, 0));
  if (lead) {
    // lencana ketua: bintang emas di dada kiri
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.026 : 0.06, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const star = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: 0xF2C14E }), 0.12, torsoY + 0.06, 0.128);
    body.add(star);
  }

  // --- logo penaja (sut lumba): depan & belakang badan, peha kiri & kanan
  for (const d of decals) {
    if (d.part === "depan") body.add(at(decal(d.name, 0.3, 0.35), 0, torsoY - 0.01, 0.1315));
    else if (d.part === "belakang") { const m = at(decal(d.name, 0.3, 0.35), 0, torsoY - 0.01, -0.1315); m.rotation.y = Math.PI; body.add(m); }
    else if (d.part === "pehaKiri" || d.part === "pehaKanan") legs[d.part === "pehaKiri" ? 1 : 0].hip.add(at(decal(d.name, 0.17, 0.21), 0, -0.15, 0.1215));
  }

  // --- lengan + tangan "C"
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * 0.22, torsoY + 0.15, 0);
    const upper = mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.3, 10), shirtM, sx * 0.04, -0.13, 0); upper.rotation.z = sx * 0.18; arm.add(upper);
    const hand = mesh(new THREE.TorusGeometry(0.05, 0.022, 6, 12, Math.PI * 1.45), skinM, sx * 0.07, -0.32, 0.04);
    hand.rotation.set(Math.PI / 2, 0, Math.PI * 0.27); arm.add(hand);
    body.add(arm); arms.push(arm);
  }

  // --- kepala + rambut
  const head = new THREE.Group(); head.position.set(0, torsoY + 0.42, 0);
  const headGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.27, 28); headGeo.rotateY(Math.PI);
  const face = new THREE.MeshStandardMaterial({ map: faceTexture(skin, "senyum", faceV), roughness: 0.45 });
  head.add(mesh(headGeo, [face, skinM, skinM]));
  const crown = mesh(new THREE.SphereGeometry(0.17, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), skinM, 0, 0.135, 0); crown.scale.y = 0.35; head.add(crown);
  const chinB = mesh(new THREE.SphereGeometry(0.17, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), skinM, 0, -0.135, 0); chinB.scale.y = 0.35; head.add(chinB);
  let hairG = null;
  if (hairStyle === "botak") head.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 16), skinM, 0, 0.2, 0));
  else { hairG = hair(hairStyle, hairColor, accent); head.add(hairG); }
  // aksesori identiti watak
  if (extras.includes("cermin-mata")) {
    const fm = std(0x15171d, { roughness: 0.3, metalness: 0.4 });
    for (const sx of [-1, 1]) {
      const rim = mesh(new THREE.BoxGeometry(0.085, 0.06, 0.012), fm, sx * 0.072, 0.02, 0.172);
      const lens = mesh(new THREE.BoxGeometry(0.068, 0.044, 0.006), std(0xbfe3ff, { roughness: 0.05, metalness: 0.3 }), sx * 0.072, 0.02, 0.177);
      head.add(rim); head.add(lens);
      const arm = mesh(new THREE.BoxGeometry(0.012, 0.012, 0.16), fm, sx * 0.165, 0.03, 0.09); head.add(arm);
    }
    head.add(mesh(new THREE.BoxGeometry(0.06, 0.012, 0.012), fm, 0, 0.035, 0.175));   // jambatan
  }
  if (extras.includes("headphone")) {
    const hc = std(extraColor || 0x71C7A2, { roughness: 0.35 });
    const band = mesh(new THREE.TorusGeometry(0.215, 0.022, 8, 24, Math.PI), std(0x20242e), 0, 0.02, 0.02); head.add(band);
    for (const sx of [-1, 1]) {
      const cup = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 16), hc, sx * 0.205, 0.0, 0.02); cup.rotation.z = Math.PI / 2; head.add(cup);
    }
    head.add(mesh(new THREE.BoxGeometry(0.012, 0.012, 0.12), std(0x20242e), -0.2, -0.06, 0.09));   // mikrofon
  }
  // topi keledar full face (pemandu F1): boleh pakai / tanggal
  let helmetG = null;
  if (helmet) {
    helmetG = new THREE.Group(); helmetG.userData.dynamic = true; helmetG.visible = false;
    const shell = mesh(new THREE.SphereGeometry(0.24, 24, 16), std(helmet.color, { roughness: 0.25, metalness: 0.2 }), 0, 0.03, 0);
    shell.scale.set(1, 1.04, 1.08); helmetG.add(shell);
    const visor = mesh(new THREE.SphereGeometry(0.246, 24, 8, Math.PI / 2 - 0.85, 1.7, 1.12, 0.48), std(0x14181f, { roughness: 0.05, metalness: 0.8 }), 0, 0.03, 0);
    visor.scale.set(1, 1.04, 1.08); helmetG.add(visor);
    const stripe = mesh(new THREE.TorusGeometry(0.245, 0.018, 6, 30, Math.PI), std(helmet.stripe, { metalness: 0.6, roughness: 0.3 }), 0, 0.03, 0);
    stripe.rotation.y = Math.PI / 2; stripe.scale.set(1.08, 1.04, 1); helmetG.add(stripe);
    helmetG.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.06, 20), std(0x15171d), 0, -0.2, 0));   // leher
    if (helmet.logo) for (const sx of [-1, 1]) { const d = at(decal(helmet.logo, 0.13, 0.13), sx * 0.248, 0.05, 0); d.rotation.y = sx * Math.PI / 2; helmetG.add(d); }
    head.add(helmetG);
    if (hairG) hairG.userData.dynamic = true;   // rambut disembunyi bila pakai topi keledar
  }
  body.add(head);

  // --- penunjuk status terapung (hijau = sedia, kuning berkelip = sibuk)
  const dot = mesh(new THREE.OctahedronGeometry(0.06, 0), new THREE.MeshBasicMaterial({ color: 0x46D37A }), 0, torsoY + 0.85, 0);
  body.add(dot);
  dot.visible = !npc;

  // tanda "perlu keputusan": papan merah dengan "!" yang melantun di atas kepala
  const flag = new THREE.Group(); flag.position.set(0, torsoY + 0.95, 0); flag.visible = false;
  const red = new THREE.MeshBasicMaterial({ color: 0xe5484d }), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  flag.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 20), red, 0, 0, 0));
  flag.children[0].rotation.x = Math.PI / 2;
  flag.add(mesh(new THREE.BoxGeometry(0.05, 0.15, 0.02), white, 0, 0.03, 0.035));
  flag.add(mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), white, 0, -0.09, 0.035));
  flag.add(mesh(new THREE.ConeGeometry(0.06, 0.12, 4), red, 0, -0.2, 0));
  flag.children[3].rotation.x = Math.PI;
  body.add(flag);

  // gabung bahagian yang tak bergerak sesama sendiri (kurangkan objek dilukis)
  const joints = [...legs.flatMap(l => [l.hip, l.knee]), ...arms, head, dot, flag];
  joints.forEach(j => { j.userData.dynamic = true; });
  toVertexColor(g);
  bakeStatic(body);
  joints.forEach(j => { if (j.isGroup) { j.userData.dynamic = false; bakeStatic(j); j.userData.dynamic = true; } });

  g.userData.setHelmet = on => { if (helmetG) { helmetG.visible = on; if (hairG) hairG.visible = !on; } };

  g.userData.animate = (t, st) => {
    const { busy = false, ph = 0, sit = 0, seatY = 0.5, walk = null, typing = false, look = 0, decision = false } = st;
    flag.visible = decision; dot.visible = !npc && !decision;
    const mood = decision ? "risau" : typing ? "fokus" : "senyum";
    if (mood !== face.userData.mood) { face.map = faceTexture(skin, mood, faceV); face.userData.mood = mood; }
    if (decision) { flag.position.y = torsoY + 0.95 + Math.abs(Math.sin(t * 4 + ph)) * 0.12; flag.rotation.y = Math.sin(t * 1.5) * 0.5; }
    body.position.y = -(HIP_STAND - seatY) * sit;
    const swing = walk == null ? 0 : Math.sin(walk);
    legs.forEach((l, i) => {
      const s = i ? -swing : swing;
      l.hip.rotation.x = -Math.PI / 2 * sit + s * 0.55 * (1 - sit);
      l.knee.rotation.x = Math.PI / 2 * sit + Math.max(0, -s) * 0.5 * (1 - sit);
    });
    const k = Math.sin(t * 14 + ph);
    arms.forEach((arm, i) => {
      const s = i ? swing : -swing;
      if (typing) arm.rotation.x = -0.9 + (i ? -k : k) * 0.12;
      else if (walk != null) arm.rotation.x = s * 0.5;
      else arm.rotation.x = -0.15 - sit * 0.35;
    });
    body.rotation.z = walk != null ? Math.sin(walk) * 0.03 : 0;
    head.rotation.y = look + Math.sin(t * 0.7 + ph) * (typing ? 0.06 : 0.22);
    head.rotation.x = typing ? 0.08 : 0;
    dot.rotation.y = t * 2;
    dot.position.y = torsoY + 0.85 + Math.sin(t * 2 + ph) * 0.03;
    dot.material.color.set(busy ? (Math.sin(t * 6 + ph) > 0 ? 0xF2C14E : 0xffe9a8) : 0x46D37A);
  };
  return g;
}
