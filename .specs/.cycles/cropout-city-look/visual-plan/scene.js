// Throwaway prototype for the visual plan. It draws the game's real town layout
// (town.json, exported from town-layout.ts) in the target style. `setStage(n)`
// shows the town as it would look after task n. Not imported by the game.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.184.0/build/three.module.js";

// ---------------------------------------------------------------- helpers
export const mulberry = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PI = Math.PI;

export const COLORS = {
  grass: "#4fae7c", grassLight: "#6cc290", grassDark: "#3a9670", tuft: "#8fdcae",
  dirt: "#d9bd86", dirtDark: "#c4a26c", soil: "#8a6248", sand: "#ecd3a0",
  water: "#1fc3bd", deep: "#0f9aa6", foam: "#ffffff",
  plaster: "#f0e2c4", timber: "#a5613c", timberDark: "#7d452c", stone: "#a9abbb", stoneDark: "#84879c",
  door: "#6f9a48", glass: "#4a4038",
  roofHouse: ["#c4696c", "#b85d64", "#cd7a72", "#b9605c"],
  roofGuild: "#4b86b4", roofSmith: "#5d6079", roofHerb: "#8c6bb4", roofMill: "#c9803f", roofStore: "#dba545",
};

/** Collects parts into one vertex-coloured geometry, so a whole building is one draw call. */
class Kit {
  constructor(seed = 1) { this.p = []; this.n = []; this.c = []; this.m = [new THREE.Matrix4()]; this.r = mulberry(seed); }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const l = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
    this.m.push(this.m.at(-1).clone().multiply(l));
    return this;
  }
  pop(k = 1) { while (k--) this.m.pop(); return this; }
  /** Convex polygon, wound away from `ctr`. `shade(p)` tints per vertex, `nrm(p)` gives smooth normals. */
  face(pts, col, ctr, shade, nrm) {
    const M = this.m.at(-1), N = new THREE.Matrix3().getNormalMatrix(M), a = pts[0];
    for (let i = 1; i < pts.length - 1; i++) {
      let b = pts[i], c = pts[i + 1];
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      const mid = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3).sub(ctr);
      if (n.dot(mid) < 0) { [b, c] = [c, b]; n.negate(); }
      n.normalize();
      for (const v of [a, b, c]) {
        const w = v.clone().applyMatrix4(M), q = (nrm ? nrm(v) : n).clone().applyMatrix3(N).normalize(), s = shade ? shade(v) : 1;
        this.p.push(w.x, w.y, w.z); this.n.push(q.x, q.y, q.z); this.c.push(col.r * s, col.g * s, col.b * s);
      }
    }
  }
  tint(hex, j = 0.05) { const c = new THREE.Color(hex); return c.multiplyScalar(1 + (this.r() * 2 - 1) * j); }
  /** Bevelled box standing on y. `t` narrows the top, `j` skews corners so it looks hand-made. */
  box(w, h, d, x, y, z, hex, { b = 0.05, rx = 0, ry = 0, rz = 0, t = 1, j = 0, ao = 0.22, mid = false } = {}) {
    b = Math.min(b, w / 2.2, h / 2.2, d / 2.2);
    this.push(x, y, z, rx, ry, rz);
    const col = this.tint(hex), y0 = mid ? -h / 2 : 0, V = {};
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const k = sy > 0 ? t : 1, o = () => (this.r() * 2 - 1) * j, ox = o(), oy = o() * 0.6, oz = o();
      const f = (bx, by, bz) => new THREE.Vector3(sx * (w / 2 - bx) * k + ox, y0 + h / 2 + sy * (h / 2 - by) + oy, sz * (d / 2 - bz) * k + oz);
      V[`${sx}${sy}${sz}`] = [f(0, b, b), f(b, 0, b), f(b, b, 0)];
    }
    const g = (sx, sy, sz, a) => V[`${sx}${sy}${sz}`][a], ctr = new THREE.Vector3(0, y0 + h / 2, 0);
    const sh = (v) => 1 - ao + ao * clamp((v.y - y0) / h, 0, 1), S = [-1, 1];
    for (const s of S) {
      this.face([g(s, -1, -1, 0), g(s, 1, -1, 0), g(s, 1, 1, 0), g(s, -1, 1, 0)], col, ctr, sh);
      this.face([g(-1, s, -1, 1), g(1, s, -1, 1), g(1, s, 1, 1), g(-1, s, 1, 1)], col, ctr, sh);
      this.face([g(-1, -1, s, 2), g(1, -1, s, 2), g(1, 1, s, 2), g(-1, 1, s, 2)], col, ctr, sh);
    }
    const lite = col.clone().multiplyScalar(1.12);
    for (const p of S) for (const q of S) {
      this.face([g(-1, p, q, 1), g(1, p, q, 1), g(1, p, q, 2), g(-1, p, q, 2)], lite, ctr, sh);
      this.face([g(p, -1, q, 0), g(p, 1, q, 0), g(p, 1, q, 2), g(p, -1, q, 2)], lite, ctr, sh);
      this.face([g(p, q, -1, 0), g(p, q, 1, 0), g(p, q, 1, 1), g(p, q, -1, 1)], lite, ctr, sh);
      for (const s of S) this.face(V[`${p}${q}${s}`], lite, ctr, sh);
    }
    return this.pop();
  }
  /** Tapered cylinder / cone standing on y. */
  cyl(r0, r1, h, x, y, z, hex, { seg = 10, rx = 0, ry = 0, rz = 0, ao = 0.18, cap = null } = {}) {
    this.push(x, y, z, rx, ry, rz);
    const col = this.tint(hex), cc = cap ? this.tint(cap) : col, ctr = new THREE.Vector3(0, h / 2, 0), P = (r, y, i) => new THREE.Vector3(Math.cos((i / seg) * 2 * PI) * r, y, Math.sin((i / seg) * 2 * PI) * r);
    const sh = (v) => 1 - ao + (ao * v.y) / h, nm = (v) => new THREE.Vector3(v.x, (r0 - r1) * 0.5 * Math.hypot(v.x, v.z) / Math.max(h, 0.01), v.z).normalize();
    const top = [], bot = [];
    for (let i = 0; i < seg; i++) {
      this.face([P(r0, 0, i), P(r0, 0, i + 1), P(Math.max(r1, 1e-3), h, i + 1), P(Math.max(r1, 1e-3), h, i)], col, ctr, sh, r1 > 0.02 ? nm : undefined);
      top.push(P(Math.max(r1, 1e-3), h, i)); bot.push(P(r0, 0, i));
    }
    this.face(top, cc, ctr); this.face(bot, cc, ctr);
    return this.pop();
  }
  /** Lumpy ball: rocks when flat, foliage and fruit when smooth. */
  blob(r, x, y, z, hex, { sx = 1, sy = 1, sz = 1, d = 1, j = 0.12, smooth = false, ao = 0.35 } = {}) {
    const g = new THREE.IcosahedronGeometry(r, d), A = g.attributes.position, seen = {}, col = this.tint(hex), ctr = new THREE.Vector3();
    this.push(x, y, z, 0, this.r() * 6);
    const at = (i) => {
      const v = new THREE.Vector3().fromBufferAttribute(A, i), k = `${v.x.toFixed(3)}${v.y.toFixed(3)}${v.z.toFixed(3)}`;
      seen[k] ??= 1 + (this.r() * 2 - 1) * j;
      return v.multiplyScalar(seen[k]).multiply(new THREE.Vector3(sx, sy, sz));
    };
    const sh = (v) => 1 - ao + ao * clamp((v.y / (r * sy) + 1) / 2, 0, 1) * 1.15;
    for (let i = 0; i < A.count; i += 3) this.face([at(i), at(i + 1), at(i + 2)], col, ctr, sh, smooth ? (v) => v.clone().normalize() : undefined);
    return this.pop();
  }
  /** One rounded roof tile lying along +z, its lower end slightly flared. */
  tile(w, l, h, hex) {
    const col = this.tint(hex, 0.09), n = 5, R = (z, k, i) => new THREE.Vector3(Math.cos((i / n) * PI) * (w / 2) * k, Math.sin((i / n) * PI) * h * k, z);
    const ctr = new THREE.Vector3(0, -h, l / 2), nm = (v) => new THREE.Vector3(v.x / (w / 2), (v.y / h) * 1.2 + 0.25, 0).normalize(), sh = (v) => 0.8 + 0.28 * (v.y / h), cap = [];
    for (let i = 0; i < n; i++) this.face([R(0, 0.92, i), R(0, 0.92, i + 1), R(l, 1.06, i + 1), R(l, 1.06, i)], col, ctr, sh, nm);
    for (let i = 0; i <= n; i++) cap.push(R(l, 1.06, i));
    this.face(cap, col.clone().multiplyScalar(0.86), ctr);
  }
  /** Gable roof, ridge along x. Chunky overlapping tiles on a dark underside. */
  roof(W, D, H, y, hex, { o = 0.22, rows = 3, cols = 5, target = this, wood = COLORS.timber } = {}) {
    const a = Math.atan2(H, D / 2), L = Math.hypot(H, D / 2) + o, X = W + o * 1.6;
    for (const s of [0, PI]) {
      for (const k of new Set([this, target])) k.push(0, y + H, 0, 0, s).push(0, 0, 0, a);
      this.box(X, 0.1, L, 0, -0.1, L / 2, COLORS.timberDark, { b: 0.02 });
      for (const e of [-1, 1]) this.box(0.12, 0.2, L + 0.05, e * (X / 2), -0.12, L / 2, wood, { b: 0.03, j: 0.015 });
      const w = X / cols, l = L / rows;
      for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) {
        target.push((c + 0.5) * w - X / 2, 0.02 + this.r() * 0.015, r * l - (r ? 0.07 : 0), 0.1, (this.r() - 0.5) * 0.08);
        target.tile(w * 0.98, l + 0.1, w * 0.3, hex); target.pop();
      }
      for (const k of new Set([this, target])) k.pop(2);
    }
    const n = Math.max(3, Math.round(X / 0.42));
    for (let i = 0; i < n; i++) { target.push(-X / 2 + (i * X) / n, y + H - 0.03, 0, 0, PI / 2); target.tile(0.34, X / n + 0.06, 0.17, hex); target.pop(); }
    const p = this.tint(COLORS.plaster), dk = (v) => 0.9;
    for (const e of [-1, 1]) this.face([new THREE.Vector3((e * W) / 2, y, -D / 2), new THREE.Vector3((e * W) / 2, y, D / 2), new THREE.Vector3((e * W) / 2, y + H, 0)], p, new THREE.Vector3(0, y, 0), dk);
  }
  window(x, y, z, ry, s = 1) {
    this.push(x, y, z, 0, ry, 0, s);
    this.box(0.44, 0.52, 0.09, 0, 0, 0, COLORS.timber, { b: 0.02, j: 0.01 });
    this.box(0.3, 0.38, 0.05, 0, 0.07, 0.045, COLORS.glass, { b: 0.01, ao: 0 });
    this.box(0.05, 0.38, 0.05, 0, 0.07, 0.06, COLORS.timber, { b: 0.01 });
    this.box(0.54, 0.08, 0.16, 0, -0.05, 0.03, COLORS.timberDark, { b: 0.02 });
    return this.pop();
  }
  door(x, z, ry, s = 1, hex = COLORS.door) {
    this.push(x, 0, z, 0, ry, 0, s);
    this.box(0.62, 0.98, 0.12, 0, 0.1, 0, COLORS.timberDark, { b: 0.03, j: 0.015 });
    this.box(0.46, 0.84, 0.08, 0, 0.12, 0.05, hex, { b: 0.02 });
    this.box(0.07, 0.07, 0.08, 0.14, 0.5, 0.1, "#e2b650", { b: 0.02 });
    this.box(0.78, 0.14, 0.4, 0, 0, 0.16, COLORS.stone, { b: 0.04, j: 0.02 });
    return this.pop();
  }
  chimney(x, y, z, h, s = 1) {
    this.box(0.36 * s, h, 0.36 * s, x, y, z, COLORS.stoneDark, { b: 0.05, t: 0.92, j: 0.015 });
    this.box(0.5 * s, 0.16, 0.5 * s, x, y + h - 0.02, z, COLORS.stone, { b: 0.04, j: 0.015 });
    return this.box(0.22 * s, 0.04, 0.22 * s, x, y + h + 0.12, z, "#2d2a35", { b: 0.01 });
  }
  /** Stone foot, plaster walls, timber frame. Ridge along x, front is +z. */
  walls(W, D, Hb, { plaster = COLORS.plaster, brace = true } = {}) {
    this.box(W + 0.2, 0.26, D + 0.2, 0, 0, 0, COLORS.stoneDark, { b: 0.06, j: 0.025 });
    this.box(W, Hb - 0.1, D, 0, 0.1, 0, plaster, { b: 0.03 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(0.2, Hb, 0.2, (a * W) / 2, 0.06, (b * D) / 2, COLORS.timber, { b: 0.04, j: 0.02 });
    for (const b of [-1, 1]) this.box(W + 0.24, 0.17, 0.17, 0, Hb - 0.12, (b * D) / 2, COLORS.timber, { b: 0.04, j: 0.015 });
    for (const a of [-1, 1]) this.box(0.17, 0.17, D + 0.24, (a * W) / 2, Hb - 0.12, 0, COLORS.timber, { b: 0.04, j: 0.015 });
    if (brace) this.box(0.1, Hb * 0.8, 0.08, W / 2 + 0.02, 0.2, D * 0.28, COLORS.timber, { b: 0.02, rx: 0.5 });
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}

const matte = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
const MAT = matte();
const solid = (kit, mat = MAT) => { const m = new THREE.Mesh(kit.build(), mat); m.castShadow = m.receiveShadow = true; return m; };
function instances(geo, list, mat = MAT) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((t, i) => {
    o.position.set(t.x, t.y || 0, t.z); o.rotation.set(0, t.ry || 0, 0); o.scale.setScalar(t.s || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (t.color) m.setColorAt(i, c.set(t.color));
  });
  m.castShadow = m.receiveShadow = true;
  return m;
}
const group = (...k) => { const g = new THREE.Group(); g.add(...k.filter(Boolean)); return g; };

// ---------------------------------------------------------------- today's look
function oldTown(town) {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, ...o });
  const box = (w, h, d, x, y, z, c, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c)); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; return m; };
  const cone = (r, h, n, x, y, z, c, ry = 0, o) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, n), std(c, o)); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; return m; };
  const house = (w, d, h, r, wall, roof, x, z, ry) => { const g = group(box(w, h, d, 0, h / 2, 0, wall), cone((Math.max(w, d) / 2) * Math.SQRT2 * 1.04, r, 4, 0, h + r / 2, 0, roof, PI / 4)); g.position.set(x, 0, z); g.rotation.y = ry; return g; };
  const flat = (w, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std(c)); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; return m; };
  const W = ["#e8dcc2", "#dccaa8", "#d6c19c", "#cdb89e", "#e3d2b0"], R = ["#b4502c", "#9c3f24", "#c2613a", "#a8472a", "#8f3a20", "#6b4f3a"], S = [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5], [0, 0], [-1.6, 0], [1.6, 0.2], [0.1, -1.7]];
  const ground = group(flat(100, 100, 0, 0, 0, "#74ad57"), ...town.patches.filter((p) => !p.id.startsWith("field")).map((p) => flat(p.size[0], p.size[1], ...p.position, p.color)));
  const fields = group(...town.patches.filter((p) => p.id.startsWith("field")).map((p) => flat(p.size[0], p.size[1], ...p.position, p.color)));
  const houses = group(...town.houses.map((h) => house(h.width, h.depth, h.baseHeight, h.roofHeight, h.wallColor, h.roofColor, ...h.position, h.rotationY)));
  for (const d of town.dense) S.forEach(([x, z], i) => { const r = mulberry((d.seed + i * 2654435761) >>> 0), q = Math.round(r() * 3) * (PI / 2), s = 1.05 + r() * 0.45; houses.add(house(s, s, 1.1 + r(), 0.7 + r() * 0.5, W[i % 5], R[i % 6], d.position[0] + x, d.position[1] + z, q)); });
  const H = town.heroes, at = (g, p) => { g.position.set(p[0], 0, p[1]); return g; };
  const stalls = [[-1.8, -1.6, 0, "#e0d4b4"], [1.8, -1.6, 0, "#b5524a"], [-1.8, 1.6, 1, "#caa14e"], [1.8, 1.6, 1, "#6f8fa8"], [0, 2.7, 0, "#7d8a5a"]].map(([x, z, r, c]) => { const g = group(box(1.3, 0.7, 0.8, 0, 0.35, 0, "#8a6038"), box(1.7, 0.08, 1.1, 0, 1.55, 0, c)); g.children[1].rotation.x = 0.34; g.position.set(x, 0, z); g.rotation.y = (r * PI) / 2; return g; });
  const heroes = group(
    at(group(flat(6, 6, 0, 0.06, 0, "#cdb083"), box(0.24, 2.3, 0.24, 0, 1.2, 0, "#a7adb3"), ...stalls), H.market.position),
    at(group(house(3.2, 2.6, 2.2, 1.5, "#cdb89e", "#3b332c", 0, 0, 0), box(0.7, 4.2, 0.7, 1.1, 2.1, -0.8, "#a7adb3"), box(1, 0.8, 0.8, 0.8, 0.4, 1.55, "#3b3f44")), H.BlackSmith.position),
    at(house(2.6, 2.2, 1.9, 1.3, "#a57a4c", "#6b4f3a", 1.2, -0.4, 0), H.LumberMill.position),
    at(group(house(3, 2.6, 2, 2.2, "#dccaa8", "#4a6b46", 0, 0, 0), box(0.6, 3.4, 0.6, -1, 2.3, -0.7, "#a7adb3")), H.Apothecary.position),
    at(group(house(3.6, 2.8, 2.4, 1.6, "#e3d2b0", "#6b4f3a", 0, 0, 0), box(1.9, 0.18, 0.24, 0, 1.88, 1.95, "#8a6038")), H.AdventurersGuild.position),
    at(group(box(1.1, 1.2, 0.7, 0, 0.6, 0.5, "#15171a"), cone(2.4, 2.2, 7, -0.4, 1, -1, "#8a8f94", 0, { flatShading: true })), H.IronMine.position),
    at(group(house(2, 2.4, 1.8, 1, "#a7adb3", "#6b4f3a", -2, 0.4, 0), box(5.4, 0.16, 3.6, 2.4, 0.3, 0, "#caa86a")), [10.5, -4.5]),
    at(house(3.6, 4.4, 2.1, 1.7, "#a57a4c", "#5b4636", 0, 0, 0), [10.5, -10.5]));
  const nature = group(...town.walls.map((w) => box(...w.size, ...w.position, w.color)), ...town.mountains.map((m) => cone(m.radius, m.height, 7, m.position[0], m.height / 2, m.position[1], "#8a8f94", 0, { flatShading: true })));
  const T = town.trees.map((t) => ({ x: t.position[0], z: t.position[1], s: t.scale }));
  const part = (g, y, c) => { g.translate(0, y, 0); return instances(g, T, std(c)); };
  nature.add(part(new THREE.CylinderGeometry(0.16, 0.22, 1, 6), 0.5, "#7a5234"), part(new THREE.ConeGeometry(0.95, 1.7, 8), 1.7, "#3f7d3a"), part(new THREE.ConeGeometry(0.7, 1.3, 8), 2.6, "#3f7d3a"));
  const grid = new THREE.GridHelper(96, 32, "#1e293b", "#334155"); grid.position.set(1.5, 0.02, 1.5);
  return { ground, fields, houses, heroes, nature, grid };
}

// ---------------------------------------------------------------- coast, sea, ground
// The south shore, east to west. Land runs on to the north, past anything the camera can see.
const COAST = [[34, -250], [24, -170], [29, -120], [18, -88], [25, -66], [17.6, -47], [19.6, -36], [17, -29], [17.4, -23], [16, -17], [15.4, -12.5], [14, -8.8], [11.7, -7], [11.2, -4.4], [12.1, -2], [14.8, -0.4], [15.8, 5], [15.4, 12], [17.4, 18], [18.4, 25], [15.4, 33], [17.6, 44], [26, 57], [20, 76], [27, 104], [19, 150], [30, 250]];
const BACK = -260; // where the land mesh stops, far out of view
function coastline(n = 900) {
  const pts = new THREE.CatmullRomCurve3(COAST.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal").getSpacedPoints(n - 1);
  const nor = pts.map((_, i) => { const t = pts[Math.min(i + 1, n - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(); return new THREE.Vector3(t.z, 0, -t.x); });
  return { pts, nor, n, land: [...pts, new THREE.Vector3(BACK, 0, 250), new THREE.Vector3(BACK, 0, -250)] };
}
const inside = (pts, x, z) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) r = !r; } return r; };

/** Strip between two offsets of the coastline, coloured edge to edge. */
function ring(coast, d0, y0, c0, d1, y1, c1) {
  const p = [], c = [], ix = [], a = new THREE.Color(c0), b = new THREE.Color(c1);
  for (let i = 0; i < coast.n; i++) {
    const q = coast.pts[i], m = coast.nor[i];
    p.push(q.x + m.x * d0, y0, q.z + m.z * d0, q.x + m.x * d1, y1, q.z + m.z * d1); c.push(a.r, a.g, a.b, b.r, b.g, b.b);
    if (i < coast.n - 1) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; if (N.getY(4) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); g.computeVertexNormals(); }
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
}

function groundTexture(town, spots) {
  const N = 4096, S = 120, cv = document.createElement("canvas"); cv.width = cv.height = N;
  const g = cv.getContext("2d"), r = mulberry(77), k = N / S, X = (x) => (x + 75) * k, Y = (z) => (z + 65) * k;
  g.fillStyle = COLORS.grass; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 130; i++) { const x = r() * N, y = r() * N, R = (3 + r() * 8) * k, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, i % 2 ? COLORS.grassLight : COLORS.grassDark); gr.addColorStop(1, "transparent"); g.globalAlpha = 0.3; g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  g.globalAlpha = 1;
  // Ragged dirt: a rounded box whose edge wanders, plus loose crumbs around it.
  const patch = (x, z, w, d, col, rough = 0.32, grow = 0) => {
    const n = Math.round((w + d) * 5), seed = r() * 99; g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), -0.2);
      const e = grow + rough * (Math.sin(a * 7 + seed) * 0.5 + Math.sin(a * 17 + seed * 2) * 0.35 + (r() - 0.5) * 0.7);
      g.lineTo(X(x + c * q * (w / 2 + e)), Y(z + s * q * (d / 2 + e)));
    }
    g.closePath(); g.fillStyle = col; g.fill();
  };
  const crumbs = (x, z, w, d) => { g.fillStyle = COLORS.dirt; for (let i = 0; i < (w + d) * 1.6; i++) { const a = r() * 2 * PI, o = 0.25 + r() * 0.5; g.beginPath(); g.ellipse(X(x + Math.cos(a) * (w / 2 + o)), Y(z + Math.sin(a) * (d / 2 + o)), (0.05 + r() * 0.16) * k, (0.05 + r() * 0.1) * k, r() * 3, 0, 7); g.fill(); } };
  const road = (x0, z0, x1, z1, w) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 0.35), nx = -(z1 - z0) / L, nz = (x1 - x0) / L;
    for (const [grow, col] of [[0.18, COLORS.dirtDark], [0, COLORS.dirt]]) {
      const A = [], B = [], q = mulberry(Math.round(x0 * 7 + z1 * 13 + 500));
      for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t), e1 = w / 2 + grow + Math.sin(i * 0.5 + x0) * 0.14 + (q() - 0.5) * 0.34, e2 = w / 2 + grow + Math.sin(i * 0.43 + z1) * 0.14 + (q() - 0.5) * 0.34; A.push([x + nx * e1, z + nz * e1]); B.unshift([x - nx * e2, z - nz * e2]); }
      g.beginPath(); [...A, ...B].forEach(([x, z]) => g.lineTo(X(x), Y(z))); g.closePath(); g.fillStyle = col; g.fill();
    }
  };
  for (const s of spots) { patch(...s, COLORS.dirtDark, 0.36, 0.14); crumbs(...s); }
  road(0, -25.5, 0, 24.5, 2.3); road(-30, 0, 15.6, 0, 2.3); road(-37, -0.4, -29, 0, 1.5); road(-39, -0.6, -53, 4, 1.4); road(-53, 4, -74, 2, 1.4); road(0, 24, 3, 40, 2); road(3, 40, 1, 56, 1.8); road(-26, -23.8, 0, -23.4, 1.4); road(0, -23.4, 14, -23.4, 1.4);
  for (const s of spots) patch(...s, COLORS.dirt, 0.36);
  g.globalAlpha = 0.35; for (let i = 0; i < 900; i++) { const a = spots[Math.floor(r() * spots.length)]; g.fillStyle = COLORS.dirtDark; g.beginPath(); g.ellipse(X(a[0] + (r() - 0.5) * a[2]), Y(a[1] + (r() - 0.5) * a[3]), (0.04 + r() * 0.09) * k, (0.03 + r() * 0.06) * k, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  // Fade the painted square into the plain grass that surrounds it.
  g.globalCompositeOperation = "destination-out";
  for (const [x0, y0, x1, y1] of [[0, 0, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1], [0, 1, 0, 0]]) { const e = 9 * k, L = g.createLinearGradient(x0 * N, y0 * N, x0 * N + Math.sign(x1 - x0) * e, y0 * N + Math.sign(y1 - y0) * e); L.addColorStop(0, "#000"); L.addColorStop(1, "transparent"); g.fillStyle = L; g.fillRect(0, 0, N, N); }
  g.globalCompositeOperation = "source-over";
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false;
  return { t, uv: (x, z) => [(x + 75) / S, (z + 65) / S] };
}

function country(town, spots, blocked) {
  const coast = coastline(), tex = groundTexture(town, spots), r = mulberry(5);
  // Two flat sheets: plain mottled grass everywhere, and the painted square around the town.
  const sheet = (poly, y, uvOf, mat) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(poly.map((p) => new THREE.Vector2(p.x, p.z))), 1), P = g.attributes.position, uv = [], pos = [];
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), y, P.getY(i)); uv.push(...uvOf(P.getX(i), P.getY(i))); }
    const ix = Array.from(g.index.array), up = (a, b, c) => (pos[b * 3 + 2] - pos[a * 3 + 2]) * (pos[c * 3] - pos[a * 3]) - (pos[b * 3] - pos[a * 3]) * (pos[c * 3 + 2] - pos[a * 3 + 2]) > 0;
    for (let i = 0; i < ix.length; i += 3) if (!up(ix[i], ix[i + 1], ix[i + 2])) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
    g.setIndex(ix); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.95, ...mat })); m.receiveShadow = true; return m;
  };
  const tc2 = document.createElement("canvas"); tc2.width = tc2.height = 512; const tg = tc2.getContext("2d"), tr = mulberry(21); tg.fillStyle = COLORS.grass; tg.fillRect(0, 0, 512, 512); tg.globalAlpha = 0.3;
  for (let i = 0; i < 16; i++) { const x = tr() * 512, y = tr() * 512, R = 40 + tr() * 80; for (const a of [-512, 0, 512]) for (const b of [-512, 0, 512]) { const gr = tg.createRadialGradient(x + a, y + b, 0, x + a, y + b, R); gr.addColorStop(0, i % 2 ? COLORS.grassLight : COLORS.grassDark); gr.addColorStop(1, "transparent"); tg.fillStyle = gr; tg.fillRect(x + a - R, y + b - R, 2 * R, 2 * R); } }
  const plain = new THREE.CanvasTexture(tc2); plain.colorSpace = THREE.SRGBColorSpace; plain.wrapS = plain.wrapT = THREE.RepeatWrapping; plain.anisotropy = 8;
  const near = coast.pts.filter((p) => p.z > -65 && p.z < 55);
  const grass = [sheet(coast.land, -0.015, (x, z) => [x / 46, z / 46], { map: plain }), sheet([...near, new THREE.Vector3(-75, 0, near.at(-1).z), new THREE.Vector3(-75, 0, near[0].z)], 0, tex.uv, { map: tex.t, transparent: true, depthWrite: false })];
  const shore = [ring(coast, -0.02, 0, COLORS.grassLight, 0.16, -0.05, COLORS.grass), ring(coast, 0.16, -0.05, "#a98a5c", 0.24, -0.24, "#a98a5c"), ring(coast, 0.24, -0.24, COLORS.sand, 2.1, -0.52, COLORS.sand), ring(coast, 2.1, -0.52, "#d8d3a0", 5.5, -1.6, "#37bdb3"), ring(coast, 5.5, -1.6, "#37bdb3", 11, -3, COLORS.deep)];
  shore.forEach((m) => (m.receiveShadow = true));
  const flat = (c, y, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, ...o })); m.rotation.x = -PI / 2; m.position.y = y; m.receiveShadow = true; return m; };
  const sea = flat(COLORS.water, -0.5, { transparent: true, opacity: 0.62 }), bed = flat(COLORS.deep, -3.02);
  const foam = [0, 1].map((k) => { const m = ring(coast, 2, -0.47, COLORS.foam, 2.2, -0.47, COLORS.foam); m.material = new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: k ? 0.35 : 0.85, side: THREE.DoubleSide }); m.userData.k = k; return m; });
  const tick = (t) => foam.forEach((m) => {
    const A = m.geometry.attributes.position, k = m.userData.k;
    for (let i = 0; i < coast.n; i++) { const q = coast.pts[i], n = coast.nor[i], a = i * 0.0125, d = 1.95 + k * 0.75 + Math.sin(t * 0.8 + a * 9) * 0.16 + Math.sin(a * 41 + k) * 0.07 + Math.sin(t * 0.55 + k * 2) * 0.12, w = 0.13 + 0.07 * Math.sin(a * 23 + t); A.setXYZ(i * 2, q.x + n.x * d, -0.47, q.z + n.z * d); A.setXYZ(i * 2 + 1, q.x + n.x * (d + w), -0.47, q.z + n.z * (d + w)); }
    A.needsUpdate = true;
  });
  tick(0);
  // Grass tufts and flowers.
  const tuft = new Kit(3), tc = new THREE.Color("#ffffff");
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, h = 0.34 + tuft.r() * 0.3, x = Math.cos(a) * 0.13, z = Math.sin(a) * 0.13, lx = x * 2.1, lz = z * 2.1, s = 0.055; tuft.face([new THREE.Vector3(x - z * 0.5, 0, z + x * 0.5), new THREE.Vector3(x + z * 0.5, 0, z - x * 0.5), new THREE.Vector3(lx + s, h, lz), new THREE.Vector3(lx - s, h, lz + s)], tc, new THREE.Vector3(0, -1, 0), (v) => 0.86 + v.y * 0.5, () => new THREE.Vector3(0, 1, 0)); }
  const flower = new Kit(4); for (let i = 0; i < 3; i++) { const a = i * 2.2, d = 0.13 + i * 0.07; flower.cyl(0.02, 0.02, 0.24, Math.cos(a) * d, 0, Math.sin(a) * d, "#79c98f", { seg: 4 }); flower.blob(0.075, Math.cos(a) * d, 0.27, Math.sin(a) * d, "#fffbe9", { d: 0, sy: 0.6, ao: 0.1 }); }
  const free = (x, z, m = 0) => inside(coast.land, x, z) && !blocked(x, z, m);
  const scatter = (n, m, f) => { const out = []; for (let i = 0; i < n * 6 && out.length < n; i++) { const x = -88 + r() * 114, z = -78 + r() * 150; if (free(x, z, m)) out.push(f(x, z)); } return out; };
  const tm = matte(); tm.side = THREE.DoubleSide;
  const tufts = instances(tuft.build(), scatter(4200, 0.3, (x, z) => ({ x, z, ry: r() * 6, s: 0.45 + r() * 0.55, color: r() < 0.6 ? COLORS.tuft : "#6fcf9a" })), tm); tufts.castShadow = false;
  const flowers = instances(flower.build(), scatter(620, 0.3, (x, z) => ({ x, z, ry: r() * 6, s: 0.8 + r() * 0.5 }))); flowers.castShadow = false;
  // Drifting cloud shadows.
  const cc = document.createElement("canvas"); cc.width = cc.height = 512; const cg = cc.getContext("2d"); cg.fillStyle = "#000"; cg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9; i++) { const x = 90 + r() * 330, y = 90 + r() * 330, R = 40 + r() * 60, gr = cg.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, "rgba(255,255,255,.8)"); gr.addColorStop(1, "rgba(255,255,255,0)"); cg.fillStyle = gr; cg.fillRect(0, 0, 512, 512); }
  const ct = new THREE.CanvasTexture(cc); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(4, 4);
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshBasicMaterial({ color: "#06413f", alphaMap: ct, transparent: true, opacity: 0.42, depthWrite: false, alphaTest: 0.001 })); ct.colorSpace = THREE.NoColorSpace;
  clouds.rotation.x = -PI / 2; clouds.position.y = 0.05;
  return { root: group(bed, ...shore, sea, ...foam, ...grass, tufts, flowers, clouds), coast, free, tick: (t) => { tick(t); ct.offset.set(t * 0.004, t * 0.0025); } };
}

// ---------------------------------------------------------------- buildings
function houseKit(v) {
  const k = new Kit(10 + v), roof = new Kit(20 + v), W = [1.75, 1.6, 1.9][v], D = [1.55, 1.7, 1.5][v], Hb = [1.2, 1.55, 1.1][v], Hr = [1.0, 1.05, 0.95][v];
  k.walls(W, D, Hb); k.roof(W, D, Hr, Hb, "#ffffff", { rows: 3, cols: 5, target: roof });
  k.door(v === 1 ? 0.3 : 0, D / 2 + 0.05, 0); k.window(-W * 0.3, 0.55, D / 2 + 0.04, 0, 0.8); if (v !== 1) k.window(W * 0.33, 0.55, D / 2 + 0.04, 0, 0.8);
  k.window(W / 2 + 0.04, 0.5, -0.15, PI / 2, 0.95); k.window(-W / 2 - 0.04, 0.5, 0, -PI / 2, 0.95); k.window(W / 2 + 0.03, Hb + 0.12, 0, PI / 2, 0.6);
  k.chimney(W * 0.26, Hb + 0.25, -D * 0.22, Hr + 0.05);
  if (v !== 1) { k.push(0, 0, D / 2 + 0.22, 0, PI / 2); roof.push(0, 0, D / 2 + 0.22, 0, PI / 2); k.roof(0.5, 0.95, 0.42, 1.0, "#ffffff", { o: 0.12, rows: 2, cols: 2, target: roof }); k.pop(); roof.pop(); for (const s of [-1, 1]) k.box(0.13, 1.0, 0.13, s * 0.42, 0.05, D / 2 + 0.42, COLORS.timber, { b: 0.03, j: 0.015 }); }
  else { k.box(0.5, 0.42, 0.45, -W / 2 - 0.35, 0, 0.35, "#b98553", { b: 0.05, j: 0.02 }); }
  return { body: k.build(), roof: roof.build(), top: new THREE.Vector3(W * 0.26, Hb + Hr + 0.45, -D * 0.22) };
}
function newHouses(town) {
  const V = [0, 1, 2].map(houseKit), L = [[], [], []], smoke = [];
  const add = (v, x, z, ry, s, c) => { L[v].push({ x, z, ry, s, color: c }); if (smoke.length < 7 && Math.abs(Math.sin(x * 12.9 + z * 78.2)) > 0.9) smoke.push(V[v].top.clone().multiplyScalar(s).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(new THREE.Vector3(x, 0, z))); };
  for (const h of town.houses) { const r = mulberry(Math.round(h.position[0] * 31 + h.position[1] * 17 + 900)); add(Math.floor(r() * 3), h.position[0], h.position[1], Math.round(h.rotationY / (PI / 2)) * (PI / 2) + (r() - 0.5) * 0.2, 1.12 + r() * 0.12, COLORS.roofHouse[Math.floor(r() * 4)]); }
  for (const d of town.dense) { const r = mulberry(d.seed >>> 0), turn = r() < 0.5; for (const a of [-1.42, 1.42]) for (const b of [-2, 0, 2]) add(Math.floor(r() * 3), d.position[0] + (turn ? a : b) + (r() - 0.5) * 0.2, d.position[1] + (turn ? b : a) + (r() - 0.5) * 0.2, (turn ? PI / 2 : 0) + (a < 0 ? PI : 0) * (r() < 0.45 ? 1 : 0) + (r() - 0.5) * 0.14, 0.95 + r() * 0.14, COLORS.roofHouse[Math.floor(r() * 4)]); }
  const rm = matte(); return { root: group(...V.flatMap((v, i) => [instances(v.body, L[i].map((t) => ({ ...t, color: null }))), instances(v.roof, L[i], rm)])), smoke };
}

const crate = (k, x, y, z, s, ry = 0) => { k.push(x, y, z, 0, ry); k.box(s, s, s, 0, 0, 0, "#d3a262", { b: s * 0.08 }); for (const a of [-1, 1]) { k.box(s * 1.04, s * 0.16, s * 1.04, 0, a < 0 ? 0 : s * 0.86, 0, "#a86f3d", { b: 0.02 }); } k.pop(); };
const barrel = (k, x, y, z, s = 1) => { k.cyl(0.2 * s, 0.25 * s, 0.28 * s, x, y, z, "#a4683c", { seg: 9 }); k.cyl(0.25 * s, 0.2 * s, 0.28 * s, x, y + 0.28 * s, z, "#a4683c", { seg: 9, cap: "#d3a262" }); k.cyl(0.262 * s, 0.262 * s, 0.07 * s, x, y + 0.245 * s, z, COLORS.stoneDark, { seg: 9 }); };
const logs = (k, x, z, n, l, ry = 0) => { k.push(x, 0, z, 0, ry); for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) k.cyl(0.19, 0.18, l, (i - (n - r - 1) / 2) * 0.38, 0.19 + r * 0.33, -l / 2, "#94573a", { seg: 9, rx: PI / 2, cap: "#e4bb80" }); k.pop(); };
const flag = (k, x, y, z, hex, h = 1.3) => { k.cyl(0.045, 0.035, h, x, y, z, COLORS.timberDark, { seg: 6 }); k.box(0.62, 0.36, 0.06, x + 0.34, y + h - 0.42, z, hex, { b: 0.02, j: 0.03 }); };
const steps = (k, x, z, n, w, ry) => { k.push(x, 0, z, 0, ry); for (let i = 0; i < n; i++) k.box(w, 0.2 * (n - i), 0.34, 0, 0, i * 0.3, i % 2 ? COLORS.stone : "#b4b6ca", { b: 0.045, j: 0.02 }); k.pop(); };

const HERO = {
  AdventurersGuild(k) {
    const R = COLORS.roofGuild;
    k.box(5.2, 0.62, 4.4, 0, 0, -0.2, COLORS.stone, { b: 0.14, t: 0.95, j: 0.04 });
    k.push(-0.5, 0.6, -0.35); k.walls(3.1, 2.4, 1.75); k.roof(3.1, 2.4, 1.45, 1.75, R, { rows: 4, cols: 8, o: 0.28 }); k.window(-0.95, 0.7, 1.24, 0, 1.05); k.window(0.95, 0.7, 1.24, 0, 1.05); k.window(1.6, 0.7, 0.3, PI / 2, 1.05); k.chimney(-0.9, 2, -0.7, 1.35, 1.2); k.pop();
    k.push(-0.5, 0.6, 1.15); k.door(0, -0.22, 0, 1.3, "#c9553f"); k.push(0, 0, 0, 0, PI / 2).roof(1.0, 1.75, 0.8, 1.6, R, { o: 0.2, rows: 3, cols: 3 }); k.pop(); for (const s of [-1, 1]) k.box(0.19, 1.62, 0.19, s * 0.76, 0, 0.42, COLORS.timber, { b: 0.04, j: 0.02 }); k.pop();
    k.push(1.6, 0.6, -0.7); k.box(1.35, 0.3, 1.35, 0, 0, 0, COLORS.stoneDark, { b: 0.07, j: 0.03 }); k.box(1.15, 3.1, 1.15, 0, 0.15, 0, COLORS.plaster, { b: 0.04 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.2, 3.2, 0.2, a * 0.56, 0.1, b * 0.56, COLORS.timber, { b: 0.04, j: 0.02 }); for (const y of [1.6, 3.15]) k.box(1.4, 0.18, 1.4, 0, y, 0, COLORS.timber, { b: 0.05, j: 0.02 }); k.window(0, 2.15, 0.6, 0, 1.05); k.window(0.6, 2.15, 0, PI / 2, 1.05); k.window(0, 0.65, 0.6, 0, 0.95);
    for (let i = 0; i < 4; i++) for (let r = 0; r < 4; r++) for (let c = 0; c < 4 - r; c++) { k.push(0, 5.35, 0, 0, (i * PI) / 2).push(0, 0, 0, 1.17).push((c - (3 - r) / 2) * 0.42 * 1, 0, 2.1 - r * 0.52 - 0.5, 0.06); k.tile(0.42, 0.62, 0.12, R); k.pop(3); }
    k.cyl(0.98, 0.02, 2.0, 0, 3.3, 0, "#3f739c", { seg: 4, ry: PI / 4 }); k.cyl(0.13, 0.02, 0.62, 0, 5.15, 0, "#e2b650", { seg: 6 }); k.pop();
    steps(k, -0.5, 2.05, 3, 1.9, 0); for (const s of [-1, 1]) k.box(0.32, 0.86, 0.9, -0.5 + s * 1.12, 0, 2.2, COLORS.stoneDark, { b: 0.07, j: 0.03 });
    flag(k, -2.25, 0.6, 1.5, "#e2b650", 2.3); k.push(1.55, 0, 2.25, 0, -0.35); for (const s of [-1, 1]) k.box(0.13, 1.35, 0.13, s * 0.52, 0, 0, COLORS.timber, { b: 0.03 }); k.box(1.25, 0.85, 0.12, 0, 0.52, 0, "#c98f55", { b: 0.03, j: 0.02 }); [[-0.35, 0.95], [0, 1.02], [0.34, 0.9], [-0.18, 0.62], [0.2, 0.6]].forEach(([x, y], i) => k.box(0.24, 0.27, 0.03, x, y, 0.075, i % 2 ? "#fff6dc" : "#f3dfae", { b: 0.01, rz: (i - 2) * 0.06 })); k.pop();
  },
  market(k) {
    k.cyl(1.05, 1.0, 0.24, 0, 0, 0, COLORS.stone, { seg: 12 }); k.cyl(0.72, 0.68, 0.24, 0, 0.24, 0, "#b4b6ca", { seg: 12 }); k.box(0.34, 1.7, 0.34, 0, 0.46, 0, COLORS.stone, { t: 0.8, b: 0.06 }); k.box(0.95, 0.28, 0.28, 0, 1.75, 0, COLORS.stone, { b: 0.06 }); k.cyl(0.2, 0.02, 0.4, 0, 2.15, 0, "#e2b650", { seg: 6 });
    [[-1.9, -1.7, 0, "#d9534f"], [1.7, -1.9, 0.15, "#e2b650"], [-2, 1.5, PI / 2, "#4b86b4"], [2, 1.2, PI / 2 + 0.1, "#6aa84f"], [0, 2.35, -0.08, "#c65f9b"]].forEach(([x, z, ry, c], n) => {
      k.push(x, 0, z, 0, ry); k.box(1.45, 0.62, 0.8, 0, 0, 0, "#b9794a", { b: 0.05, j: 0.02 }); k.box(1.58, 0.1, 0.94, 0, 0.6, 0, "#dcae70", { b: 0.03 });
      for (const a of [-1, 1]) { k.box(0.11, 1.72, 0.11, a * 0.7, 0, -0.42, COLORS.timber, { b: 0.02 }); k.box(0.11, 1.4, 0.11, a * 0.7, 0, 0.45, COLORS.timber, { b: 0.02 }); }
      for (let i = 0; i < 6; i++) k.box(0.29, 0.13, 1.35, (i - 2.5) * 0.29, 1.52, 0.03, i % 2 ? "#fff3da" : c, { b: 0.04, rx: 0.3, mid: true });
      for (let i = 0; i < 5; i++) k.blob(0.12, -0.55 + i * 0.27, 0.78, ((i * 7) % 3) * 0.14 - 0.14, ["#ec7a35", "#7bbf4d", "#d9423a", "#f0c94b", "#9a6fc0"][(i + n) % 5], { d: 1, j: 0.05, smooth: true }); k.pop();
    });
    crate(k, 0.95, 0, -2.6, 0.5, 0.3); crate(k, 1.0, 0.5, -2.58, 0.4, 0.8); barrel(k, -0.8, 0, -2.5); barrel(k, 2.6, 0, 2.5);
  },
  BlackSmith(k) {
    const R = COLORS.roofSmith; k.push(-0.3, 0, -0.5); k.walls(3.0, 2.3, 1.7, { plaster: "#d9c7a6" }); k.roof(3.0, 2.3, 1.3, 1.7, R, { rows: 4, cols: 8, o: 0.28 }); k.door(-0.8, 1.2, 0, 1.2, "#7d452c"); k.window(1.54, 0.6, 0.1, PI / 2, 1.1); k.pop();
    k.box(1.3, 1.5, 1.3, 1.35, 0, -0.9, COLORS.stoneDark, { b: 0.1, t: 0.85, j: 0.03 }); k.box(0.85, 2.7, 0.85, 1.35, 1.4, -0.9, COLORS.stoneDark, { b: 0.08, t: 0.88, j: 0.03 }); k.box(1.1, 0.26, 1.1, 1.35, 4.05, -0.9, COLORS.stone, { b: 0.06, j: 0.03 }); k.box(0.55, 0.05, 0.55, 1.35, 4.3, -0.9, "#2d2a35");
    k.push(0.7, 0, 1.35, 0, PI / 2); k.roof(1.4, 2.1, 0.55, 1.45, R, { o: 0.16, rows: 3, cols: 4 }); k.pop(); for (const s of [-1, 1]) k.box(0.17, 1.45, 0.17, 0.7 + s * 0.92, 0, 1.95, COLORS.timber, { b: 0.04, j: 0.02 });
    k.box(1.0, 0.72, 0.8, 1.05, 0, 1.1, COLORS.stoneDark, { b: 0.08, j: 0.03 }); k.box(0.3, 0.42, 0.3, 0.15, 0, 1.75, "#94573a"); k.box(0.66, 0.2, 0.26, 0.15, 0.42, 1.75, "#4a4d63", { b: 0.04 }); barrel(k, -1.6, 0, 1.35, 1.1); k.blob(0.42, 2.15, 0.12, 1.9, "#3a3848", { sy: 0.7 }); k.blob(0.28, 2.5, 0.08, 1.45, "#3a3848", { sy: 0.7 });
  },
  Apothecary(k) {
    const R = COLORS.roofHerb; k.push(0.35, 0, -0.2); k.walls(2.6, 2.2, 1.6); k.roof(2.6, 2.2, 1.75, 1.6, R, { rows: 4, cols: 7, o: 0.26 }); k.door(0.55, 1.16, 0, 1.15, "#4f8f8a"); k.window(-0.55, 0.55, 1.14, 0, 1.3); k.window(1.34, 0.55, 0, PI / 2, 1.1); k.pop();
    k.cyl(0.95, 0.88, 2.5, -1.45, 0, 0.35, COLORS.plaster, { seg: 12 }); k.cyl(1.05, 1.0, 0.3, -1.45, 0, 0.35, COLORS.stoneDark, { seg: 12 }); k.cyl(0.99, 0.99, 0.16, -1.45, 1.5, 0.35, COLORS.timber, { seg: 12 });
    for (let r = 0; r < 4; r++) for (let i = 0; i < 12 - r * 2; i++) { const n = 12 - r * 2; k.push(-1.45, 4.35, 0.35, 0, (i / n) * 2 * PI).push(0, 0, 0, 1.02).push(0, 0, 1.62 - r * 0.46, 0.05); k.tile(0.56 - r * 0.07, 0.62, 0.13, R); k.pop(3); }
    k.cyl(1.12, 0.02, 1.85, -1.45, 2.4, 0.35, "#73549a", { seg: 12 }); k.blob(0.17, -1.45, 4.42, 0.35, "#d98648", { smooth: true, j: 0 }); k.push(-1.45, 0, 0.35); k.window(0, 0.75, 0.93, 0, 1.0); k.window(0.92, 1.75, 0, PI / 2, 0.8); k.pop();
    k.chimney(1.15, 2.1, -0.7, 1.7, 1.25); [[-0.1, 1.9], [0.45, 2.05], [2.05, 1.2]].forEach(([x, z], i) => { k.box(0.62, 0.3, 0.42, x, 0, z, "#b9794a", { b: 0.04, j: 0.02 }); for (let j = 0; j < 3; j++) k.blob(0.14, x - 0.18 + j * 0.18, 0.4, z, ["#8fce5e", "#5dbb8c", "#c98be0"][(i + j) % 3], { j: 0.15 }); });
  },
  LumberMill(k) {
    k.push(1.1, 0, -0.5); k.walls(2.6, 2.0, 1.45, { plaster: "#cf9a63" }); k.roof(2.6, 2.0, 1.15, 1.45, COLORS.roofMill, { rows: 3, cols: 7 }); k.door(0, 1.05, 0, 1.1, COLORS.timberDark); k.window(1.34, 0.45, 0, PI / 2, 1); k.pop();
    logs(k, -1.6, 0.9, 4, 2.3, PI / 2); logs(k, -1.5, -1.6, 3, 2.2, PI / 2); k.box(1.9, 0.14, 0.8, 1.2, 0.36, 1.75, "#e4bb80"); for (const s of [-1, 1]) k.box(0.16, 0.38, 0.7, 1.2 + s * 0.7, 0, 1.75, COLORS.timber); k.cyl(0.42, 0.42, 0.05, 1.2, 0.5, 1.78, "#c9cce0", { seg: 14, rx: PI / 2 }); for (let i = 0; i < 4; i++) k.box(1.8, 0.1, 0.5, 2.7, i * 0.12, 1.6, "#e4bb80", { ry: 1.3 + i * 0.06 });
  },
  IronMine(k) {
    [[-0.5, -1.2, 2.3, 1.05], [1.6, -1.6, 1.6, 0.95], [-2.3, -0.4, 1.3, 0.8], [0.6, -2.8, 1.9, 1.35], [2.6, -0.2, 0.9, 0.7]].forEach(([x, z, r, s]) => k.blob(r, x, 0.15, z, COLORS.stoneDark, { sy: s, j: 0.16 }));
    k.box(1.35, 1.35, 0.5, 0, 0, 0.75, "#26232e", { b: 0.02 }); for (const s of [-1, 1]) k.box(0.27, 1.55, 0.3, s * 0.78, 0, 1.0, COLORS.timber, { b: 0.05, j: 0.03 }); k.box(2.05, 0.3, 0.36, 0, 1.45, 1.0, COLORS.timber, { b: 0.05, j: 0.03 });
    for (const s of [-1, 1]) k.box(0.08, 0.07, 2.3, s * 0.3, 0.06, 2.2, "#6d7090", { b: 0.01 }); for (let i = 0; i < 6; i++) k.box(0.95, 0.07, 0.17, 0, 0.02, 1.3 + i * 0.38, COLORS.timberDark, { b: 0.02 });
    k.box(0.78, 0.46, 0.95, 0, 0.26, 2.3, "#6d7090", { b: 0.05, t: 1.15 }); for (let i = 0; i < 5; i++) k.blob(0.18, -0.2 + (i % 3) * 0.2, 0.78, 2.05 + (i % 2) * 0.35, i % 2 ? "#d98648" : "#8f93b5", { d: 0 }); [[1.7, 1.5], [2.1, 1.9], [-1.7, 1.6]].forEach(([x, z], i) => k.blob(0.34, x, 0.12, z, i % 2 ? "#d98648" : "#8f93b5", { d: 0 }));
  },
  storage(k) {
    k.push(0, 0, 0, 0, PI / 2); k.walls(4.1, 3.2, 1.9, { plaster: "#c98f55" }); k.roof(4.1, 3.2, 1.6, 1.9, COLORS.roofStore, { rows: 4, cols: 10, o: 0.3 }); for (let i = -1; i < 2; i++) k.window(i * 1.2, 0.7, 1.64, 0, 1); k.pop();
    k.push(0, 0, 2.1); k.box(1.7, 1.6, 0.14, 0, 0.05, 0, COLORS.timberDark); for (const s of [-1, 1]) { k.box(0.74, 1.42, 0.12, s * 0.39, 0.1, 0.06, "#dcae70", { b: 0.03 }); k.box(0.12, 1.5, 0.08, s * 0.39, 0.1, 0.14, COLORS.timber, { rz: s * 0.45 }); } k.pop();
    crate(k, 2.35, 0, 1.5, 0.66, 0.2); crate(k, 2.4, 0.66, 1.5, 0.5, 0.5); crate(k, 2.4, 0, 0.7, 0.55, -0.1); barrel(k, 2.35, 0, -0.1, 1.15); barrel(k, 2.4, 0, -0.75, 1.15);
  },
  port(k) {
    k.push(-1.75, 0, 0.1, 0, PI / 2); k.walls(2.2, 1.8, 1.4); k.roof(2.2, 1.8, 1.05, 1.4, COLORS.roofStore, { rows: 3, cols: 6 }); k.window(0.4, 0.5, 0.94, 0, 1); k.door(-0.5, 0.95, 0, 1.05, COLORS.roofGuild); k.pop();
    for (let i = 0; i < 17; i++) k.box(0.34, 0.12, 2.5 + (i % 3) * 0.12, 0.35 + i * 0.36, 0.02, 0.2, i % 2 ? "#c48d58" : "#d6a067", { b: 0.03, j: 0.02 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { k.cyl(0.15, 0.14, 2.6, 0.6 + i * 1.35, -2.1, 0.2 + s * 1.25, COLORS.timberDark, { seg: 7 }); k.cyl(0.18, 0.16, 0.1, 0.6 + i * 1.35, 0.5, 0.2 + s * 1.25, "#fff3da", { seg: 7 }); }
    k.box(0.28, 2.6, 0.28, 1.4, 0.1, -0.6, COLORS.timber, { b: 0.05 }); k.box(2.6, 0.24, 0.24, 2.4, 2.75, -0.6, COLORS.timber, { rz: 0.32, mid: true }); k.cyl(0.03, 0.03, 1.5, 3.5, 1.6, -0.6, "#7d6a55", { seg: 4 }); crate(k, 3.5, 1.05, -0.6, 0.55, 0.4); crate(k, 2.2, 0.14, 0.9, 0.5, 0.2); barrel(k, 3.0, 0.14, 1.0); barrel(k, 5.4, 0.14, -0.3);
  },
};
function boat() {
  const k = new Kit(61), H = (x) => 0.62 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x) / 1.75, 2.6)));
  for (let i = 0; i < 9; i++) { const x = -1.5 + i * 0.375, w = H(x) * 2 + 0.15, lift = Math.pow(Math.abs(x) / 1.6, 3) * 0.35; k.box(0.4, 0.55, w, x, -0.15 + lift, 0, i % 2 ? "#a4603c" : "#b56f45", { b: 0.05, t: 1.15 }); if (i > 0 && i < 8) k.box(0.4, 0.06, w * 0.8, x, 0.4 + lift, 0, "#6d3f2b", { b: 0.01 }); }
  k.cyl(0.08, 0.06, 2.5, 0, 0.35, 0, COLORS.timberDark, { seg: 7 }); for (let i = 0; i < 5; i++) k.box(0.1, 0.32, 1.55 - i * 0.1, 0.1 + Math.sin((i / 4) * PI) * 0.22, 0.85 + i * 0.31, 0, i % 2 ? "#fff3da" : "#4b86b4", { b: 0.03 });
  return solid(k);
}
function newHeroes(town) {
  const g = new THREE.Group(), glow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.5), new THREE.MeshStandardMaterial({ color: "#ff9a3c", emissive: "#ff7a1a", emissiveIntensity: 2.2 }));
  for (const [id, p] of Object.entries(town.heroes)) { const k = new Kit(id.length * 13); HERO[id](k); const m = solid(k); m.position.set(p.position[0], 0, p.position[1]); m.scale.setScalar(p.scale); if (id === "BlackSmith") { glow.position.set(1.05, 0.78, 1.1); m.add(glow); } g.add(m); }
  for (const s of town.structures) { const k = new Kit(s.model.length * 7); HERO[s.model](k); const m = solid(k); m.position.set(s.position[0], 0, s.position[1]); g.add(m); }
  const b = boat(); b.position.set(16.2, -0.42, -7.1); b.rotation.y = -0.25; g.add(b);
  return { root: g, boat: b };
}

// ---------------------------------------------------------------- walls, trees, rocks, crops
function treeGeo(kind) {
  const k = new Kit(30 + kind);
  if (kind === 2) { k.cyl(0.2, 0.13, 1.0, 0, 0, 0, "#a4683c", { seg: 7 }); [[0, 1.55, 0, 0.78], [0.45, 1.25, 0.2, 0.5], [-0.42, 1.3, -0.2, 0.52], [0.05, 1.2, -0.45, 0.48], [-0.1, 1.2, 0.45, 0.48], [0.1, 2.1, 0.05, 0.5]].forEach(([x, y, z, r]) => k.blob(r, x, y, z, "#ffffff", { j: 0.13, ao: 0.42 })); return k.build(); }
  k.cyl(0.2, 0.12, 1.0, 0, 0, 0, "#a4683c", { seg: 7 });
  const n = 4 + kind; // stacked skirts with a ragged hem
  for (let t = 0; t < n; t++) {
    const f = t / n, R = lerp(1.02, 0.34, f), y = 0.62 + t * (kind ? 0.5 : 0.56), h = lerp(1.0, 0.75, f), m = 9, a0 = k.r() * 6, col = k.tint("#ffffff", 0.06), tip = new THREE.Vector3((k.r() - 0.5) * 0.08, y + h, (k.r() - 0.5) * 0.08), ctr = new THREE.Vector3(0, y + h * 0.3, 0);
    const hem = [...Array(m * 2)].map((_, i) => { const a = a0 + (i / (m * 2)) * 2 * PI, out = i % 2 === 0, r = R * (out ? 1 : 0.7) * (0.92 + k.r() * 0.16); return new THREE.Vector3(Math.cos(a) * r, y + (out ? -0.05 : 0.16), Math.sin(a) * r); });
    const waist = [...Array(m * 2)].map((_, i) => { const a = a0 + (i / (m * 2)) * 2 * PI; return new THREE.Vector3(Math.cos(a) * R * 0.52, y + h * 0.52, Math.sin(a) * R * 0.52); });
    const sh = (v) => 0.62 + 0.42 * clamp((v.y - y) / h, 0, 1) + f * 0.12;
    for (let i = 0; i < m * 2; i++) { const j = (i + 1) % (m * 2); k.face([hem[i], hem[j], waist[j], waist[i]], col, ctr, sh); k.face([waist[i], waist[j], tip], col, ctr, sh); k.face([hem[i], hem[j], new THREE.Vector3(0, y + 0.2, 0)], col, new THREE.Vector3(0, y + 1, 0), () => 0.45); }
  }
  return k.build();
}
function nature(town, isle) {
  const walls = new Kit(50), merlon = (x, y, z, w, d) => walls.box(w, 0.42, d, x, y, z, "#b4b6ca", { b: 0.06, j: 0.02 });
  for (const w of town.walls) {
    const [x, , z] = w.position;
    if (w.id.startsWith("tower")) {
      walls.box(2.5, 0.5, 2.5, x, 0, z, COLORS.stoneDark, { b: 0.12, j: 0.04 }); walls.box(2.15, 3.3, 2.15, x, 0.35, z, COLORS.stone, { b: 0.12, t: 0.9, j: 0.03 });
      for (let i = 0; i < 9; i++) { const a = Math.floor(walls.r() * 4), u = (walls.r() - 0.5) * 1.4, y = 0.8 + walls.r() * 2.2; walls.push(x, y, z, 0, (a * PI) / 2); walls.box(0.5, 0.26, 0.1, u, 0, 1.0 - (y / 3.6) * 0.09, walls.r() < 0.5 ? "#b4b6ca" : "#8f92ad", { b: 0.04 }); walls.pop(); }
      walls.box(2.55, 0.3, 2.55, x, 3.55, z, COLORS.stoneDark, { b: 0.08, j: 0.03 }); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (a || b) merlon(x + a * 1.02, 3.82, z + b * 1.02, 0.48, 0.48); flag(walls, x, 3.8, z, "#4b86b4", 1.5);
      continue;
    }
    const along = w.size[0] > w.size[2]; walls.push(x, 0, z, 0, along ? 0 : PI / 2);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) { const L = 1.0, off = r % 2 ? 0.16 : -0.16; walls.box(L * 0.99, 0.5, 0.82 - r * 0.05, (i - 1) * L + (i === 1 ? off : 0), r * 0.48, 0, walls.r() < 0.3 ? "#8f92ad" : walls.r() < 0.5 ? "#b4b6ca" : COLORS.stone, { b: 0.055, j: 0.025, ao: 0.12 }); }
    walls.box(3.02, 0.16, 0.96, 0, 1.92, 0, COLORS.stoneDark, { b: 0.05 }); for (const i of [-1, 0, 1]) merlon(i, 2.05, 0, 0.56, 0.6); walls.pop();
  }
  const ridge = [[-60, -40, 11, 1], [-53, -57, 9, 0], [-72, -26, 12, 1], [-69, -52, 13, 1], [-84, -40, 14, 1], [-80, -10, 9, 0], [-86, 16, 11, 1], [-95, -6, 13, 1], [-92, 36, 12, 0], [-70, -72, 11, 1], [-90, -68, 14, 1], [-104, 14, 14, 1], [-106, -30, 15, 1], [-104, 44, 13, 1], [-52, -76, 8, 0], [-112, -56, 14, 1], [-108, 70, 13, 0]];
  const r = mulberry(9), T = [[], [], []], tones = ["#2fa37c", "#49b27a", "#a9c451", "#3b9a86", "#d2c04e"];
  for (const t of town.trees) { const [x, z] = t.position; if (!isle.free(x, z, 0.2)) continue; const k = r() < 0.42 ? 0 : r() < 0.5 ? 1 : 2; T[k].push({ x, z, ry: r() * 6, s: t.scale * (k === 2 ? 1.0 : 0.98), color: tones[Math.floor(r() * (k === 2 ? 5 : 4))] }); }
  const bush = new Kit(41); [[0, 0.22, 0, 0.36], [0.32, 0.16, 0.12, 0.27], [-0.28, 0.17, 0.1, 0.28], [0.02, 0.15, -0.3, 0.26]].forEach(([x, y, z, q]) => bush.blob(q, x, y, z, "#ffffff", { j: 0.12 }));
  const rock = new Kit(42); rock.blob(0.62, 0, 0.18, 0, COLORS.stone, { sy: 0.8, j: 0.2 }); rock.blob(0.36, 0.62, 0.08, 0.28, COLORS.stoneDark, { sy: 0.8, j: 0.2 }); rock.blob(0.2, -0.5, 0.05, 0.42, COLORS.stone, { j: 0.2 });
  const spot = (n, f) => { const o = []; for (let i = 0; i < n * 8 && o.length < n; i++) { const x = -90 + r() * 112, z = -88 + r() * 172; if (isle.free(x, z, 0.8)) o.push(f(x, z)); } return o; };
  // Forest beyond the town, thicker to the north and west. Full trees near, simple ones far off.
  const far = new Kit(35); far.cyl(0.2, 0.14, 0.8, 0, 0, 0, "#a4683c", { seg: 5 }); far.cyl(1.0, 0.45, 1.3, 0, 0.6, 0, "#e6e6e6", { seg: 7 }); far.cyl(0.75, 0.02, 1.7, 0, 1.6, 0, "#ffffff", { seg: 7 });
  const F = [], wood = (x, z) => Math.sin(x * 0.085 + 1.3) + Math.sin(z * 0.07 + x * 0.03) + (x < -48 ? 0.9 : 0) + (z > 32 ? 0.5 : 0) - (z < -44 && x > -30 ? 0.5 : 0);
  for (let i = 0; i < 5200; i++) { const x = -125 + r() * 150, z = -118 + r() * 226, d = Math.hypot(x + 12, z + 6); if ((x > -50 && x < 20 && z > -48 && z < 34) || wood(x, z) < 0.35 + r() * 0.9 || !isle.free(x, z, 1) || ridge.some(([a, b, q]) => Math.hypot(x - a, z - b) < q * 0.95) || (Math.abs(z - 3) < 3.2 && x < -36 && x > -80) || (Math.abs(x - 2) < 3 && z > 20 && z < 60)) continue;
    const o = { x, z, ry: r() * 6, s: 0.95 + r() * 0.55, color: tones[Math.floor(r() * 4)] }; if (d < 62) T[r() < 0.6 ? 0 : 1].push(o); else F.push(o); }
  const crag = new Kit(43); for (const [x, z, q, snow] of ridge) { for (let i = 0; i < 6; i++) { const a = i * 1.1 + x, d = i ? q * 0.6 : 0, R = (i ? 0.42 : 0.7) * q; crag.blob(R, x + Math.cos(a) * d, R * 0.3, z + Math.sin(a) * d, i % 2 ? COLORS.stone : COLORS.stoneDark, { sy: i ? 0.95 : 1.35, j: 0.18 }); } if (snow) crag.blob(q * 0.36, x, q * 0.93, z, "#f4f8fb", { sy: 0.75, j: 0.16 }); }
  for (const m of town.mountains) for (let i = 0; i < 6; i++) { const a = i * 1.1, d = i ? m.radius * 0.55 : 0, q = (i ? 0.42 : 0.66) * m.radius; crag.blob(q, m.position[0] + Math.cos(a) * d, q * 0.25, m.position[1] + Math.sin(a) * d, i % 2 ? COLORS.stone : COLORS.stoneDark, { sy: i ? 0.95 : 1.15, j: 0.2 }); }
  const trees = [0, 1, 2].map((k) => instances(treeGeo(k), T[k]));
  return group(solid(walls), ...trees, instances(far.build(), F), instances(bush.build(), spot(240, (x, z) => ({ x, z, ry: r() * 6, s: 0.8 + r() * 0.7, color: tones[Math.floor(r() * 5)] }))), instances(rock.build(), spot(110, (x, z) => ({ x, z, ry: r() * 6, s: 0.6 + r() * 0.9 }))), solid(crag));
}
function crops(town) {
  const k = new Kit(70), r = mulberry(8);
  const plant = {
    sprout: (x, z) => { for (const a of [0, PI]) k.box(0.13, 0.05, 0.3, x + Math.sin(a) * 0.05, 0.3, z + Math.cos(a) * 0.12, "#8fd06a", { b: 0.02, rx: Math.cos(a) * -0.6 }); },
    cabbage: (x, z, s) => { for (let i = 0; i < 5; i++) { const a = i * 1.257; k.blob(0.15 * s, x + Math.cos(a) * 0.14 * s, 0.28, z + Math.sin(a) * 0.14 * s, "#4da66b", { sy: 0.6, d: 0 }); } k.blob(0.17 * s, x, 0.36, z, "#a8dc7c", { smooth: true, j: 0.05 }); },
    pumpkin: (x, z, s) => { for (let i = 0; i < 5; i++) { const a = i * 1.257; k.blob(0.17 * s, x + Math.cos(a) * 0.1 * s, 0.33, z + Math.sin(a) * 0.1 * s, "#ee7b30", { sy: 0.9, smooth: true, j: 0.03 }); } k.box(0.06, 0.14, 0.06, x, 0.46, z, "#6a8f3d", { b: 0.01 }); for (const s2 of [-1, 1]) k.box(0.2, 0.04, 0.26, x + s2 * 0.3, 0.24, z + 0.1, "#5cb567", { b: 0.02, rz: s2 * 0.3 }); },
  };
  const tile = (x, z, kind, stage) => {
    k.box(1.94, 0.2, 1.94, x, -0.04, z, COLORS.soil, { b: 0.07, j: 0.05 }); for (const o of [-0.6, 0, 0.6]) k.cyl(0.24, 0.24, 1.84, x - 0.92, 0.1, z + o, "#9b7053", { seg: 8, rz: -PI / 2 });
    if (!stage) return;
    if (stage === 1) { for (const a of [-0.6, 0, 0.6]) for (const b of [-0.6, 0, 0.6]) plant.sprout(x + a, z + b); return; }
    if (kind === "wheat") { const h = stage === 2 ? 0.62 : 0.98, c = stage === 2 ? "#cfd15a" : "#f0c04c"; for (const a of [-0.47, 0.47]) for (const b of [-0.47, 0.47]) k.box(0.92, h, 0.92, x + a, 0.1, z + b, c, { b: 0.09, j: 0.05, t: 0.97, ao: 0.32 }); if (stage === 3) for (let i = 0; i < 7; i++) { const u = x + (r() - 0.5) * 1.5, v = z + (r() - 0.5) * 1.5; k.cyl(0.05, 0.1, 0.2, u, 1.02, v, "#ffe08a", { seg: 5 }); k.cyl(0.1, 0.01, 0.28, u, 1.22, v, "#ffe08a", { seg: 5 }); } return; }
    for (const a of kind === "pumpkin" ? [-0.48, 0.48] : [-0.6, 0, 0.6]) for (const b of kind === "pumpkin" ? [-0.48, 0.48] : [-0.6, 0, 0.6]) plant[kind](x + a + (r() - 0.5) * 0.1, z + b, stage === 2 ? 0.8 : 1.25);
  };
  const kinds = ["wheat", "pumpkin", "cabbage"]; let f = 0;
  for (const p of town.patches.filter((q) => q.id.startsWith("field"))) { const nx = Math.floor(p.size[0] / 2), nz = Math.floor(p.size[1] / 2); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) tile(p.position[0] + (i - (nx - 1) / 2) * 2, p.position[2] + (j - (nz - 1) / 2) * 2, kinds[(Math.floor(i / 3) + f) % 3], r() < 0.06 ? 0 : clamp(3 - Math.floor((j * 0.8 + r() * 1.3) / 1.25), 1, 3)); f++; }
  return solid(k);
}

// ---------------------------------------------------------------- townsfolk, smoke, cursor
function folk() {
  const kits = ["#d9534f", "#4b86b4", "#e2b650", "#6aa84f"].map((c, i) => {
    const k = new Kit(80 + i), skin = ["#c98a5e", "#e8b58c", "#a86b45", "#d9a074"][i];
    for (const s of [-1, 1]) k.box(0.13, 0.16, 0.17, s * 0.09, 0, 0.01, "#5b3a2c", { b: 0.03 });
    k.box(0.38, 0.36, 0.3, 0, 0.12, 0, c, { b: 0.09, t: 0.8 }); k.box(0.4, 0.07, 0.32, 0, 0.22, 0, "#7d452c", { b: 0.02 }); for (const s of [-1, 1]) k.box(0.1, 0.1, 0.28, s * 0.21, 0.32, 0.1, skin, { b: 0.03 });
    k.blob(0.19, 0, 0.6, 0, skin, { smooth: true, j: 0.02, ao: 0.15 }); if (i % 2) { k.cyl(0.3, 0.27, 0.05, 0, 0.68, 0, "#f0d58a", { seg: 9 }); k.cyl(0.17, 0.12, 0.14, 0, 0.72, 0, "#f0d58a", { seg: 9 }); } else { k.blob(0.2, 0, 0.67, -0.03, ["#6b3f2a", "", "#3d2b24"][i], { sy: 0.75, j: 0.12 }); }
    if (i !== 1) crate(k, 0, 0.3, 0.3, 0.26); return k.build();
  });
  const routes = [[[0, -23], [0, 22]], [[-26, 0], [12, 0]], [[0, -6], [0, 0], [11, 0.4]], [[12, 0], [0, 0], [0, 9]], [[-24, 0.5], [0, 0.4], [0.4, 14]], [[2.5, -23.4], [0, -21], [0, -1]]], r = mulberry(12), list = [];
  for (let i = 0; i < 22; i++) list.push({ k: i % 4, route: routes[i % routes.length], off: r(), sp: 0.7 + r() * 0.4, lane: (r() - 0.5) * 1.5 });
  const meshes = kits.map((g, k) => { const m = new THREE.InstancedMesh(g, MAT, list.filter((p) => p.k === k).length); m.castShadow = true; m.frustumCulled = false; return m; }), o = new THREE.Object3D();
  const tick = (t) => { const n = [0, 0, 0, 0]; for (const p of list) { const seg = p.route.slice(1).map((b, i) => Math.hypot(b[0] - p.route[i][0], b[1] - p.route[i][1])), L = seg.reduce((a, b) => a + b, 0); let d = (p.off * 2 * L + t * p.sp) % (2 * L), back = d > L; if (back) d = 2 * L - d; let i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const a = p.route[i], b = p.route[i + 1], u = d / seg[i], dx = (b[0] - a[0]) / seg[i], dz = (b[1] - a[1]) / seg[i], hop = Math.abs(Math.sin(t * 6 * p.sp + p.off * 9)); o.position.set(lerp(a[0], b[0], u) - dz * p.lane, hop * 0.09, lerp(a[1], b[1], u) + dx * p.lane); o.rotation.set(0, Math.atan2(dx, dz) + (back ? PI : 0), Math.sin(t * 6 * p.sp + p.off * 9) * 0.07); o.scale.setScalar(1.15); o.updateMatrix(); meshes[p.k].setMatrixAt(n[p.k]++, o.matrix); } meshes.forEach((m) => (m.instanceMatrix.needsUpdate = true)); };
  tick(0); return { root: group(...meshes), tick };
}
function smokePuffs(src) {
  const k = new Kit(90); k.blob(0.34, 0, 0, 0, "#ffffff", { j: 0.12, ao: 0.1 }); k.blob(0.22, 0.26, 0.08, 0.05, "#ffffff", { j: 0.12, ao: 0.1 }); k.blob(0.2, -0.2, 0.14, 0.12, "#ffffff", { j: 0.12, ao: 0.1 }); const N = src.length * 4, m = new THREE.InstancedMesh(k.build(), MAT, N), o = new THREE.Object3D(); m.frustumCulled = false;
  const tick = (t) => { for (let i = 0; i < N; i++) { const s = src[i % src.length], f = (t * 0.16 + i / 4 + (i % src.length) * 0.37) % 1; o.position.set(s.x + f * 0.7, s.y + f * 1.9, s.z - f * 0.5); o.scale.setScalar(Math.sin(Math.min(1, f * 1.15) * PI) * 0.85 + 0.001); o.rotation.y = f * 3 + i; o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; };
  tick(0); return { root: m, tick };
}

// ---------------------------------------------------------------- scene
/** Cropout's camera values, at 1 world unit = 200 Unreal units. */
export const RIG = { arm: [4, 200], pitch: [40, 55], fov: [20, 15], start: 0.5, max: 1.6, limit: 45, farLimit: 12, curve: (v) => v * v };

export function createCity(canvas, town, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: still });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.5, 600);
  const amb = new THREE.AmbientLight("#ffffff", 0.75), hemi = new THREE.HemisphereLight("#cfeaff", "#4a9a86", 1.5), sun = new THREE.DirectionalLight("#fff2dd", 1.45); scene.add(amb, hemi, sun, sun.target);

  // Dirt under everything that stands on the ground, and the cells to keep clear.
  const H = town.heroes, box = (p, w, d) => [p[0], p[1], w, d];
  const spots = [...town.dense.map((d) => box(d.position, 6.3, 5.7)), ...town.houses.map((h) => box(h.position, 2.9, 2.9)), box(H.market.position, 6.6, 6.6), box(H.BlackSmith.position, 5.6, 5.2), box(H.Apothecary.position, 5.8, 5.2), box(H.AdventurersGuild.position, 6.2, 6.2), box([-37.6, -0.6], 7.2, 5.8), box([-28.5, -24.2], 7, 6), box([10.2, -10.5], 6.2, 5.8), box([8.8, -4.4], 4, 4.2), box([-7, -29], 17.2, 9.6), box([9, -29], 13.2, 9.4)];
  const blocked = (x, z, m) => spots.some(([a, b, w, d]) => Math.abs(x - a) < w / 2 + m && Math.abs(z - b) < d / 2 + m) || (Math.abs(x) < 1.4 + m && z > -26 && z < 25) || (Math.abs(z) < 1.4 + m && x > -38 && x < 14) || (z > -24.4 - m && z < -22.6 + m && x > -26 && x < 14.5) || (Math.abs(z - 2) < 2.6 + m && x < -38 && x > -75) || (Math.abs(x - 2) < 2.4 + m && z > 23 && z < 57) || town.walls.some((w) => Math.abs(x - w.position[0]) < w.size[0] / 2 + 0.5 && Math.abs(z - w.position[2]) < w.size[2] / 2 + 0.5) || town.mountains.some((q) => Math.hypot(x - q.position[0], z - q.position[1]) < q.radius * 0.8);

  const old = oldTown(town), isle = country(town, spots, blocked), houses = newHouses(town), heroes = newHeroes(town), wild = nature(town, isle), field = crops(town), people = folk();
  const s2 = new THREE.Vector3(1.35, 4.5, -0.9).multiplyScalar(1.05).add(new THREE.Vector3(-4.5, 0, -4.5)), smoke = smokePuffs([s2, new THREE.Vector3(-21.35, 4, 3.8), ...houses.smoke]);
  const cursor = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.92, depthTest: false })); cursor.rotation.x = -PI / 2; cursor.position.y = 0.12; cursor.renderOrder = 9;
  // [group, first stage shown, first stage hidden]
  const plan = [[old.grid, 0, 2], [old.ground, 0, 3], [isle.root, 3, 99], [old.houses, 0, 4], [houses.root, 4, 99], [old.heroes, 0, 5], [heroes.root, 5, 99], [old.nature, 0, 6], [wild, 6, 99], [old.fields, 0, 7], [field, 7, 99], [people.root, 8, 99], [smoke.root, 8, 99], [cursor, 8, 99]];
  scene.add(...plan.map((p) => p[0]));

  const st = { stage: 8, x: 2, z: 3, yaw: PI / 4, v: RIG.start, tv: RIG.start, tyaw: PI / 4, tx: 2, tz: 3 }, ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ptr = new THREE.Vector2(0, 0), hit = new THREE.Vector3(2, 0, 3), cur = { x: 2, z: 3, r: 1 };
  function light() {
    const n = st.stage >= 2, sky = n ? COLORS.deep : "#bfe1ff"; scene.background = new THREE.Color(sky);
    amb.intensity = n ? 0.25 : 0.75; hemi.intensity = n ? 1.35 : 0; sun.intensity = n ? 3.1 : 1.45; sun.color.set(n ? "#ffe9c4" : "#fff2dd"); sun.castShadow = n; renderer.toneMappingExposure = n ? 0.98 : 1;
  }
  function place() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; cam.aspect = w / h;
    if (st.stage === 0) { cam.fov = 52; cam.position.set(30, 35, 27); cam.lookAt(-4, 2, -7); cam.near = 0.5; cam.updateProjectionMatrix(); return; }
    // Zoom 1 is Cropout's farthest view. Past it only the distance grows; tilt and lens hold.
    const a = RIG.curve(st.v), b = Math.min(a, 1), arm = lerp(...RIG.arm, a) + 1.5, pitch = (lerp(...RIG.pitch, b) * PI) / 180, hf = (lerp(...RIG.fov, b) * PI) / 180;
    cam.fov = (2 * Math.atan(Math.tan(hf / 2) / clamp(cam.aspect, 1.25, 1.9)) * 180) / PI; // Unreal's FOV is horizontal
    cam.position.set(st.x + Math.sin(st.yaw) * Math.cos(pitch) * arm, Math.sin(pitch) * arm + 0.4, st.z + Math.cos(st.yaw) * Math.cos(pitch) * arm); cam.lookAt(st.x, 0.4, st.z); cam.near = Math.max(0.5, arm - 90); cam.far = arm + 260; cam.updateProjectionMatrix();
    const R = clamp(arm * 0.24, 9, 80), k = Math.max(1, R / 45), c = sun.shadow.camera; sun.target.position.set(st.x, 0, st.z); sun.position.set(st.x - 34 * k, 46 * k, st.z + 52 * k);
    c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 170 * k; c.updateProjectionMatrix();
  }
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;

  const api = {
    st, renderer, scene, cam,
    setStage(n) { st.stage = n; plan.forEach(([g, a, b]) => (g.visible = n >= a && n < b)); light(); },
    look(x, z, v, yaw = PI / 4) { Object.assign(st, { x, z, tx: x, tz: z, v, tv: v, yaw, tyaw: yaw }); },
    glide(x, z, v, yaw = PI / 4) { Object.assign(st, { tx: x, tz: z, tv: v, tyaw: yaw }); },
    zoom(d) { st.tv = clamp(st.tv + d, 0.12, RIG.max); }, spin(d) { st.tyaw += d; },
    pan(dx, dz) { const s = Math.sin(st.yaw), c = Math.cos(st.yaw); st.tx += c * dx + s * dz; st.tz += -s * dx + c * dz; api.keepIn(); },
    // The map limit. Past zoom 1 it tightens, so the town stays in view.
    keepIn() { const m = lerp(RIG.limit, RIG.farLimit, clamp((st.v - 1) / (RIG.max - 1), 0, 1)); for (const [a, b] of [["x", "z"], ["tx", "tz"]]) { const L = Math.hypot(st[a] + 12, st[b] + 6); if (L > m) { st[a] = -12 + ((st[a] + 12) * m) / L; st[b] = -6 + ((st[b] + 6) * m) / L; } } },
    point(nx, ny) { ptr.set(nx, ny); },
    ground(nx, ny) { const o = new THREE.Vector3(); ray.setFromCamera(new THREE.Vector2(nx, ny), cam); return ray.ray.intersectPlane(plane, o) ? o : null; },
    resize(dpr) { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); },
    frame(t, dt = 0.016) {
      const k = still ? 1 : 1 - Math.exp(-dt * 9); st.x = lerp(st.x, st.tx, k); st.z = lerp(st.z, st.tz, k); st.v = lerp(st.v, st.tv, k); st.yaw = lerp(st.yaw, st.tyaw, k);
      if (!still) api.keepIn(); place(); if (st.stage >= 3) isle.tick(t); if (st.stage >= 5) { heroes.boat.position.y = -0.42 + Math.sin(t * 1.3) * 0.05; heroes.boat.rotation.x = Math.sin(t * 0.9) * 0.04; }
      if (st.stage >= 8) {
        people.tick(t); smoke.tick(t); const p = api.ground(ptr.x, ptr.y); if (p) hit.copy(p); let g = [hit.x, hit.z, 0.85];
        for (const h of [...Object.values(H), ...town.structures]) if (Math.hypot(h.position[0] - hit.x, h.position[1] - hit.z) < 3) g = [h.position[0], h.position[1], 3.9];
        cur.x = lerp(cur.x, g[0], k); cur.z = lerp(cur.z, g[1], k); cur.r = lerp(cur.r, g[2], k); cursor.position.set(cur.x, 0.12, cur.z); cursor.scale.setScalar(cur.r + Math.sin(t * 4) * 0.03);
      }
      renderer.render(scene, cam);
    },
  };
  api.setStage(8);
  return api;
}
