// Danial (CEO ROI Resources) di taman bumbung (29 Nov 2026: litar dibuang atas permintaan Danial).
// Danial duduk di meja santai bersama Joe (PA peribadi). Sekali-sekala dia bangun, jalan ke
// pentas kereta F1 dan berdiri mengagumi kereta, kemudian kembali ke meja.
// Bila Nadi perlukan keputusan: Danial terus ke meja (atau kekal di situ) dan tunggu Nadi.
// Hanya Nadi yang jumpa Danial untuk hal bisnes (staf & ketua venture melalui Nadi).

const WALK = 1.1, STAND_TIME = 0.4, TURN_SPEED = 0.12;   // pentas kereta berputar perlahan (rad/saat)
const rand = (a, b) => a + Math.random() * (b - a);

export function createDanial({ mesh, kart, hub, roof }) {
  const Y = roof.y, seat = roof.danial, spot = roof.carSpot, aisle = roof.aisleX, C = roof.car;

  // kereta F1 atas pentas pameran (bukan dipandu lagi)
  hub.add(kart); kart.position.set(C.x, Y + 0.1, C.z); kart.rotation.y = 0.6; kart.scale.setScalar(1.55);   // lebih besar: bahan pameran
  hub.add(mesh); mesh.position.set(seat.x, Y, seat.z); mesh.rotation.y = seat.face;
  if (mesh.userData.setHelmet) mesh.userData.setHelmet(false);

  let mode = "table", sit = 1, sitTarget = 1, face = seat.face, walk = null, path = [], then = null, wantMeet = false, timer = rand(18, 30);
  const toCar = () => [{ x: aisle, z: seat.z }, { x: aisle, z: spot.z }, { x: spot.x, z: spot.z }];
  const toSeat = () => [{ x: aisle, z: mesh.position.z }, { x: aisle, z: seat.z }, { x: seat.x, z: seat.z }];

  function go(p, after) { path = p; then = after; sitTarget = 0; mode = "rise"; }
  function turn(dt) { let df = face - mesh.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); mesh.rotation.y += df * Math.min(1, dt * 8); }

  function update(dt) {
    kart.rotation.y += TURN_SPEED * dt;
    sit += Math.sign(sitTarget - sit) * Math.min(Math.abs(sitTarget - sit), dt / STAND_TIME);
    if (mode === "rise") { if (sit <= 0.02) { mode = "walk"; walk = 0; } return; }
    if (mode === "walk") {
      const p = path[0], dx = p.x - mesh.position.x, dz = p.z - mesh.position.z, d = Math.hypot(dx, dz), st = WALK * dt;
      if (d <= st) {
        mesh.position.x = p.x; mesh.position.z = p.z; path.shift();
        if (!path.length) { walk = null; then(); return; }
      } else { mesh.position.x += dx / d * st; mesh.position.z += dz / d * st; face = Math.atan2(dx, dz); }
      walk += dt * 9; turn(dt);
      return;
    }
    turn(dt);
    timer -= dt;
    if (mode === "table" && !wantMeet && sit > 0.95 && timer <= 0) {
      go(toCar(), () => { mode = "car"; face = spot.face; timer = rand(6, 10); });
    } else if (mode === "car" && (timer <= 0 || wantMeet)) {
      go(toSeat(), seated);
    }
  }
  function seated() { mode = "table"; face = seat.face; sitTarget = 1; timer = rand(25, 45); }

  return {
    update,
    // Nadi datang bawa perkara perlu keputusan: Danial ke meja dan tunggu
    requestMeeting() { wantMeet = true; },
    release() { wantMeet = false; timer = rand(15, 30); },
    get mode() { return mode; },
    get atTable() { return mode === "table" && sit > 0.9; },
    get driving() { return false; },
    pose() { return { sit, seatY: 0.5, walk, typing: mode === "table" && !wantMeet }; },
  };
}
