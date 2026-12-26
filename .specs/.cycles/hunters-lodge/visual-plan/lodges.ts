import { BuildingKit } from '@repo/components/environment/views/city/kit/building-kit.ts';
import { PALETTE } from '@repo/components/environment/views/city/palette.ts';
import { barrel, crate, logs, posts } from '@repo/components/environment/views/city/kit/props.ts';

type V = [number, number, number];
const Q = Math.PI / 2;
const { wood: WOOD } = PALETTE;
const LOG = ['#b0713f', '#9c6236', '#a56a3b'];
const LOG_END = '#e4bb80';
const BONE = '#f3e6c8';
const HIDES = ['#b4764a', '#8b6a4d', '#d9b98c', '#7a7c86'];
const RED = '#b8433f';

/** The kit turns every lump by a random angle. Stretched ones must keep theirs. */
export function steady(k: any) { const blob = k.blob.bind(k); k.blob = (...args: any[]) => { let n = 0; const r = k.rnd; k.rnd = () => (++n === 2 ? 0 : r()); const out = blob(...args); k.rnd = r; return out; }; return k; }
/** A round stick between two points. */
export function limb(k: any, a: V, b: V, r0: number, r1: number, hex: string, sides = 7) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  k.push(a[0], a[1], a[2], Math.atan2(d[2], d[1]), 0, 0).push(0, 0, 0, 0, 0, -Math.asin(d[0] / l));
  k.cylinder(r0, r1, l, 0, 0, 0, hex, { sides, ao: 0.1 });
  k.pop(2);
}
export function antlers(k: any, x: number, y: number, z: number, s = 1, ry = 0) {
  k.push(x, y, z, 0, ry, 0, s);
  for (const m of [-1, 1]) {
    const P: V[] = [[0.05 * m, 0, 0], [0.3 * m, 0.16, 0.06], [0.48 * m, 0.42, 0.1], [0.46 * m, 0.74, 0.06]];
    for (let i = 0; i < 3; i++) limb(k, P[i], P[i + 1], 0.05 - i * 0.011, 0.04 - i * 0.011, BONE, 6);
    limb(k, P[1], [0.26 * m, 0.46, 0.14], 0.035, 0.012, BONE, 6);
    limb(k, P[2], [0.28 * m, 0.7, 0.14], 0.03, 0.01, BONE, 6);
    limb(k, P[2], [0.68 * m, 0.62, 0.12], 0.03, 0.01, BONE, 6);
  }
  k.pop();
}
function skullPlate(k: any, x: number, y: number, z: number, s = 1, ry = 0) {
  k.push(x, y, z, 0, ry, 0, s);
  k.box(0.42, 0.5, 0.1, 0, -0.36, -0.02, PALETTE.timberDark, { bevel: 0.05, taper: 1.15 });
  k.blob(0.15, 0, -0.04, 0.1, BONE, { sy: 1.05, sz: 0.8, smooth: true, lumps: 0.04, ao: 0.15 });
  k.box(0.15, 0.25, 0.14, 0, -0.3, 0.09, BONE, { bevel: 0.05, ao: 0.1 });
  for (const m of [-1, 1]) k.blob(0.04, m * 0.075, -0.05, 0.21, PALETTE.soot, { smooth: true, ao: 0 });
  antlers(k, 0, 0.06, 0.06, 1);
  k.pop();
}
/** A stretched hide in its own xy plane, about 1 wide. */
export function hide(k: any, hex: string, s = 1) {
  k.push(0, 0, 0, 0, 0, 0, s);
  k.box(0.52, 0.8, 0.05, 0, 0, 0, hex, { bevel: 0.02, centered: true, taper: 0.86, ao: 0.08 });
  for (const m of [-1, 1]) {
    k.box(0.36, 0.17, 0.045, m * 0.33, 0.3, 0, hex, { bevel: 0.02, rz: m * 0.5, centered: true, ao: 0.05 });
    k.box(0.4, 0.17, 0.045, m * 0.35, -0.31, 0, hex, { bevel: 0.02, rz: m * -0.5, centered: true, ao: 0.05 });
  }
  k.box(0.2, 0.24, 0.045, 0, 0.47, 0, hex, { bevel: 0.03, centered: true, ao: 0.05 });
  k.pop();
}
function hideFrame(k: any, x: number, z: number, ry: number, hex: string, s = 1) {
  k.push(x, 0, z, 0, ry, 0, s).push(0, 0, 0, -0.16);
  for (const m of [-1, 1]) k.cylinder(0.06, 0.05, 1.75, m * 0.62, 0, 0, PALETTE.timber, { sides: 7 });
  for (const y of [0.24, 1.55]) k.cylinder(0.05, 0.05, 1.5, -0.75, y, 0, PALETTE.timber, { sides: 7, rz: -Q });
  k.push(0, 0.92, 0.03); hide(k, hex, 1.02); k.pop();
  for (const [a, b] of [[-0.5, 0.5], [0.5, 0.5], [-0.52, -0.5], [0.52, -0.5]]) limb(k, [a * 0.95, 0.92 + b * 0.75, 0.03], [a * 1.24, 0.92 + b * 1.1, 0], 0.014, 0.014, WOOD.rope, 4);
  k.pop();
  for (const m of [-1, 1]) limb(k, [m * 0.5, 0.0, -0.75], [m * 0.6, 1.3, -0.2], 0.04, 0.04, PALETTE.timberDark, 6);
  k.pop();
}
function ham(k: any, x: number, y: number, z: number, s = 1) {
  k.push(x, y, z, 0, 0, 0, s);
  limb(k, [0, 0, 0], [0, 0.2, 0], 0.014, 0.014, WOOD.rope, 4);
  k.cylinder(0.035, 0.03, 0.16, 0, -0.14, 0, BONE, { sides: 6 });
  k.blob(0.16, 0, -0.27, 0, '#a5482f', { sy: 1.35, smooth: true, lumps: 0.06, ao: 0.3 });
  k.pop();
}
function sausages(k: any, x: number, y: number, z: number, n = 3) {
  for (let i = 0; i < n; i++) k.blob(0.075, x, y - 0.1 - i * 0.22, z, '#8c3a2a', { sy: 1.6, smooth: true, lumps: 0.02, ao: 0.2 });
}
function rack(k: any, x: number, z: number, ry: number, w = 2) {
  k.push(x, 0, z, 0, ry);
  for (const m of [-1, 1]) { limb(k, [m * w / 2, 0, -0.34], [m * w / 2, 1.5, 0.05], 0.06, 0.05, PALETTE.timber); limb(k, [m * w / 2, 0, 0.34], [m * w / 2, 1.5, -0.05], 0.06, 0.05, PALETTE.timber); }
  k.cylinder(0.05, 0.05, w + 0.35, -(w + 0.35) / 2, 1.38, 0, PALETTE.timber, { sides: 7, rz: -Q });
  const n = Math.round(w / 0.42);
  for (let i = 0; i < n; i++) { const at = -w / 2 + (i + 0.5) * (w / n); i % 3 === 1 ? sausages(k, at, 1.36, 0) : ham(k, at, 1.18, 0, 1.1); }
  k.pop();
}
function target(k: any, x: number, z: number, ry: number, s = 1) {
  k.push(x, 0, z, 0, ry, 0, s);
  for (const m of [-1, 1]) limb(k, [m * 0.55, 0, -0.1], [m * 0.2, 1.5, -0.12], 0.055, 0.045, PALETTE.timber);
  limb(k, [0, 0, -0.75], [0, 1.35, -0.12], 0.05, 0.04, PALETTE.timberDark);
  k.push(0, 0.86, -0.02, Q - 0.12);
  [[0.6, '#f0d58a', 0.16], [0.5, '#fff3da', 0.19], [0.36, RED, 0.21], [0.22, '#fff3da', 0.23], [0.1, RED, 0.25]].forEach(([r, c, h]) => k.cylinder(r, r, h, 0, 0, 0, c, { sides: 16, ao: 0 }));
  k.pop();
  for (const [a, b] of [[0.1, 0.98], [-0.26, 0.66]]) { limb(k, [a, b, 0.2], [a + 0.05, b + 0.08, 0.72], 0.018, 0.018, WOOD.cut, 5); k.box(0.1, 0.1, 0.13, a + 0.05, b + 0.03, 0.7, RED, { bevel: 0.01 }); }
  k.pop();
}
function fire(k: any, x: number, z: number, s = 1) {
  k.push(x, 0, z, 0, 0, 0, s);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; k.blob(0.14, Math.cos(a) * 0.5, 0.07, Math.sin(a) * 0.5, i % 2 ? PALETTE.stone : PALETTE.stoneDark, { detail: 0, lumps: 0.15 }); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; limb(k, [Math.cos(a) * 0.36, 0.05, Math.sin(a) * 0.36], [Math.cos(a) * 0.05, 0.42, Math.sin(a) * 0.05], 0.06, 0.05, WOOD.bark); }
  k.cylinder(0.24, 0.01, 0.72, 0, 0.1, 0, '#ff8a2a', { sides: 6, ao: -0.3 });
  k.cylinder(0.14, 0.01, 0.5, 0.05, 0.12, 0.12, '#ffd25a', { sides: 6, ao: -0.3 });
  k.cylinder(0.12, 0.01, 0.42, -0.12, 0.1, 0.05, '#ffb03a', { sides: 6, ao: -0.3 });
  k.pop();
}
/** Walls of stacked round logs that cross at the corners. Doors and windows go on top. */
function logWalls(k: any, w: number, d: number, h: number, r = 0.17, clear = 0.6) {
  const n = Math.round(h / (r * 1.75)), step = h / n, out = 0.24;
  k.box(w + 0.35, 0.24, d + 0.35, 0, -0.02, 0, PALETTE.stoneDark, { bevel: 0.07, skew: 0.025 });
  k.box(w - 0.08, h, d - 0.08, 0, 0.1, 0, '#6d4326', { bevel: 0.02 });
  for (let i = 0; i < n; i++) {
    const y = 0.2 + r * 0.7 + i * step;
    for (const s of [-1, 1]) {
      k.cylinder(r, r * 0.96, w + out * 2 + k.rnd() * 0.08, -(w / 2 + out), y, s * (d / 2 - (i === n - 1 ? 0.26 : 0)), LOG[(i + (s > 0 ? 1 : 0)) % 3], { sides: 9, rz: -Q, cap: LOG_END, ao: 0 });
      const short = y > h - clear ? 0.02 : out; // under the slope of the roof
      k.cylinder(r, r * 0.96, d + short * 2, s * (w / 2), y - step / 2, -(d / 2 + short), LOG[(i + 2) % 3], { sides: 9, rx: Q, cap: LOG_END, ao: 0 });
    }
  }
}
/** Crossed beams that stick out over a gable. The ridge runs along x. */
function crossedBeams(k: any, w: number, d: number, h: number, y: number, over: number) {
  const slope = Math.atan2(h, d / 2), len = Math.hypot(h, d / 2) + over + 0.75;
  for (const end of [-1, 1]) for (const s of [0, Math.PI]) {
    k.push(end * (w / 2), y + h, 0, 0, s).push(0, 0, 0, slope);
    k.box(0.16, 0.22, len, 0, -0.02, len / 2 - 0.75, PALETTE.timberDark, { bevel: 0.05, skew: 0.015 });
    k.pop(2);
  }
}
const wrap = (seed: number, draw: (k: any, roof: string) => V[]) => (roof: string) => { const k = steady(new BuildingKit(seed)); const smoke = draw(k, roof); return { mesh: k.build(), smoke }; };

const longhouse = wrap(301, (k, roof) => {
  k.push(-0.55, 0, -0.35, 0, Q);
  logWalls(k, 4.1, 2.7, 1.55);
  k.roof(4.1, 2.7, 2.05, 1.62, roof, { rows: 5, columns: 9, overhang: 0.42, plaster: WOOD.siding });
  crossedBeams(k, 4.75, 2.7, 2.05, 1.66, 0.4);
  k.pop();
  // front gable, toward +z
  k.push(-0.55, 0, 1.72);
  k.door(0, 0.2, 0, 1.5, PALETTE.timberDark);
  for (const m of [-1, 1]) k.window(m * 0.86, 0.62, 0.18, 0, 0.95);
  for (let i = -2; i < 3; i++) k.box(0.1, 1.55 - Math.abs(i) * 0.55, 0.08, i * 0.42, 1.72, -0.02, PALETTE.timber, { bevel: 0.02 });
  k.box(2.6, 0.2, 0.2, 0, 1.6, 0.05, PALETTE.timberDark, { bevel: 0.05 });
  skullPlate(k, 0, 2.38, 0.12, 1.25);
  k.pop();
  k.box(1.5, 0.14, 0.7, -0.55, 0, 2.35, PALETTE.stone, { bevel: 0.05, skew: 0.02 });
  // chimney on the +x slope
  k.box(0.8, 3.1, 0.7, 1.0, 0, -1.15, PALETTE.stoneDark, { bevel: 0.1, taper: 0.8, skew: 0.04 });
  k.box(0.86, 0.22, 0.78, 1.0, 3.05, -1.15, PALETTE.stone, { bevel: 0.06, skew: 0.02 });
  k.box(0.4, 0.05, 0.36, 1.0, 3.26, -1.15, PALETTE.soot);
  k.window(0.98, 0.62, 0.6, Q, 1.05);
  rack(k, 2.3, 0.75, Q, 2.1);
  hideFrame(k, 1.35, 2.45, 0.35, HIDES[0], 0.9);
  logs(k, 2.35, -1.75, 3, 1.3, 0);
  barrel(k, -2.2, 0, 2.15, 1.1);
  return [[1.0, 3.4, -1.15]];
});

const aframe = wrap(302, (k, roof) => {
  k.box(4.2, 0.4, 4.6, -0.7, 0, -0.3, PALETTE.stoneDark, { bevel: 0.1, skew: 0.03 });
  k.push(-0.7, 0.3, -0.35, 0, Q);
  k.roof(3.7, 3.7, 4.0, 0.1, roof, { rows: 7, columns: 8, overhang: 0.3, plaster: WOOD.siding });
  crossedBeams(k, 4.15, 3.7, 4.0, 0.14, 0.3);
  k.pop();
  // the front: boards, a tall window, a balcony
  k.push(-0.7, 0.36, 1.53);
  for (let i = -4; i < 5; i++) { const h = 3.75 - Math.abs(i) * 0.86; if (h > 0.4) k.box(0.36, h, 0.1, i * 0.39, 0.02, -0.02, i % 2 ? WOOD.siding : WOOD.board, { bevel: 0.02 }); }
  k.door(0, 0.08, 0, 1.45, PALETTE.timberDark);
  k.window(-0.85, 0.5, 0.06, 0, 0.95); k.window(0.85, 0.5, 0.06, 0, 0.95);
  k.box(2.1, 0.14, 0.7, 0, 1.68, 0.3, PALETTE.timber, { bevel: 0.04, skew: 0.01 });
  for (const x of [-0.95, -0.48, 0, 0.48, 0.95]) k.box(0.08, 0.42, 0.08, x, 1.8, 0.58, PALETTE.timber, { bevel: 0.02 });
  k.box(2.1, 0.09, 0.1, 0, 2.2, 0.58, PALETTE.timberDark, { bevel: 0.02 });
  k.window(0, 1.98, 0.06, 0, 1.1);
  for (const m of [-1, 1]) limb(k, [m * 0.85, 1.1, 0], [m * 0.85, 1.7, 0.52], 0.06, 0.06, PALETTE.timberDark);
  k.pop();
  skullPlate(k, -0.7, 3.42, 1.72, 0.85);
  k.box(1.5, 0.2, 0.6, -0.7, 0, 2.2, PALETTE.stone, { bevel: 0.05, skew: 0.02 });
  // the smokehouse
  k.push(2.1, 0, -0.85);
  logWalls(k, 1.15, 1.15, 1.7, 0.13);
  k.push(0, 0, 0, 0, Q); k.roof(1.2, 1.2, 0.85, 1.72, roof, { rows: 3, columns: 3, overhang: 0.24, plaster: WOOD.siding }); k.pop();
  k.box(0.52, 1.1, 0.1, 0, 0.2, 0.72, PALETTE.soot, { bevel: 0.03 });
  k.box(0.68, 0.12, 0.16, 0, 1.28, 0.74, PALETTE.timberDark, { bevel: 0.03 });
  ham(k, -0.11, 1.12, 0.8, 0.9); sausages(k, 0.13, 1.22, 0.8, 3);
  k.box(0.3, 0.5, 0.3, 0, 2.45, 0, PALETTE.stoneDark, { bevel: 0.05 });
  k.pop();
  hideFrame(k, 2.25, 1.35, 0.55, HIDES[2], 0.95);
  logs(k, 1.75, 2.45, 2, 1.2, Q);
  return [[2.1, 3.05, -0.85]];
});

const treetop = wrap(303, (k, roof) => {
  // the old tree
  const T: V = [-1.35, 0, -1.25];
  k.cylinder(0.78, 0.5, 2.2, T[0], 0, T[2], WOOD.barrel, { sides: 9 });
  k.cylinder(0.5, 0.42, 3.4, T[0], 2.1, T[2], WOOD.barrel, { sides: 9 });
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; limb(k, [T[0] + Math.cos(a) * 1.15, 0, T[2] + Math.sin(a) * 1.15], [T[0] + Math.cos(a) * 0.4, 0.75, T[2] + Math.sin(a) * 0.4], 0.16, 0.24, WOOD.barrel); }
  const CROWN: [number, number, number, number, string][] = [[-1.4, 6.1, -1.3, 1.45, '#3f9f74'], [-0.3, 5.6, -1.9, 1.05, '#49b27a'], [-2.4, 5.5, -1.0, 1.05, '#358f6d'], [-1.7, 5.4, -2.3, 1.0, '#3a9670'], [-0.7, 6.7, -1.1, 0.95, '#5cbd87'], [-1.7, 7.1, -1.6, 0.9, '#6cc290'], [-1.1, 5.35, -0.4, 0.8, '#49b27a']];
  for (const [x, y, z, r, c] of CROWN) k.blob(r, x, y, z, c, { lumps: 0.12, ao: 0.42 });
  // the deck
  const Y = 1.95;
  for (let i = 0; i < 11; i++) k.box(0.4, 0.14, 4.0 + (i % 3) * 0.1, -1.75 + i * 0.42, Y, 0.1, WOOD.dock[i % 2], { bevel: 0.03, skew: 0.015 });
  for (const [x, z] of [[2.3, 1.85], [2.3, -1.6], [0.2, 1.85], [-1.75, 1.85], [0.4, -1.7]]) { k.cylinder(0.17, 0.14, Y + 0.05, x, 0, z, PALETTE.timber, { sides: 8 }); k.box(0.42, 0.14, 0.42, x, 0, z, PALETTE.stoneDark, { bevel: 0.05 }); }
  limb(k, [2.3, 0.5, 1.8], [2.3, Y, 0.6], 0.07, 0.07, PALETTE.timberDark); limb(k, [2.2, 0.5, 1.85], [1.1, Y, 1.85], 0.07, 0.07, PALETTE.timberDark); limb(k, [0.3, 0.5, 1.85], [1.0, Y, 1.85], 0.07, 0.07, PALETTE.timberDark);
  // the cabin
  k.push(0.75, Y + 0.12, -0.35);
  k.push(0, 0, 0, 0, Q);
  k.box(2.35, 1.35, 1.95, 0, 0, 0, WOOD.siding, { bevel: 0.03 });
  for (let i = 0; i < 5; i++) k.box(2.4, 0.05, 2.0, 0, 0.24 + i * 0.24, 0, WOOD.trim, { bevel: 0.01 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.19, 1.42, 0.19, a * 1.17, 0, b * 0.97, PALETTE.timber, { bevel: 0.04 });
  k.roof(2.35, 1.95, 1.45, 1.36, roof, { rows: 4, columns: 6, overhang: 0.34, plaster: WOOD.siding });
  crossedBeams(k, 2.85, 1.95, 1.45, 1.4, 0.34);
  k.pop();
  k.door(-0.35, 1.2, 0, 1.12, PALETTE.timberDark); k.window(0.5, 0.5, 1.21, 0, 0.95); k.window(1.0, 0.5, 0.2, Q, 1.05); k.window(1.0, 0.5, -0.65, Q, 0.9);
  skullPlate(k, 0, 1.78, 1.3, 0.8);
  k.pop();
  // railing and ladder
  for (const x of [-1.8, -0.9, 0.95, 1.65, 2.42]) k.box(0.1, 0.62, 0.1, x, Y + 0.1, 2.02, PALETTE.timber, { bevel: 0.02 });
  k.box(1.0, 0.09, 0.09, -1.35, Y + 0.62, 2.02, PALETTE.timberDark, { bevel: 0.02 }); k.box(1.55, 0.09, 0.09, 1.68, Y + 0.62, 2.02, PALETTE.timberDark, { bevel: 0.02 });
  for (const z of [1.1, 0.2, -0.7, -1.6]) k.box(0.1, 0.62, 0.1, 2.52, Y + 0.1, z, PALETTE.timber, { bevel: 0.02 });
  k.box(0.09, 0.09, 3.7, 2.52, Y + 0.62, 0.2, PALETTE.timberDark, { bevel: 0.02 });
  for (const m of [-1, 1]) limb(k, [0.05 + m * 0.32, 0, 2.95], [0.05 + m * 0.32, Y + 0.55, 2.12], 0.06, 0.05, PALETTE.timber);
  for (let i = 1; i < 8; i++) k.cylinder(0.04, 0.04, 0.66, -0.28, i * 0.27, 2.95 - i * 0.27 * 0.332, WOOD.cut, { sides: 6, rz: -Q });
  // the crow's nest
  k.push(T[0], 4.35, T[2] + 0.1);
  k.cylinder(0.85, 0.95, 0.12, 0, 0, 0, WOOD.board, { sides: 10 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.box(0.08, 0.5, 0.08, Math.cos(a) * 0.85, 0.1, Math.sin(a) * 0.85, PALETTE.timber, { bevel: 0.02 }); }
  k.pop();
  // under the deck
  for (const [x, z] of [[1.0, 1.5], [1.45, 1.5], [1.9, 1.5]]) ham(k, x, Y - 0.2, z, 1.25);
  sausages(k, 0.6, Y - 0.06, 1.5, 3);
  hideFrame(k, 1.55, 0.15, Q - 0.25, HIDES[1], 0.88);
  barrel(k, 0.75, 0, 0.5, 1.05); crate(k, -1.45, 0, 1.4, 0.6, 0.3); crate(k, -1.5, 0.6, 1.4, 0.42, 0.7);
  return [];
});

const yard = wrap(304, (k, roof) => {
  // a small log cabin at the back
  k.push(-1.05, 0, -1.55);
  logWalls(k, 2.7, 1.7, 1.35, 0.15);
  k.roof(2.7, 1.7, 1.3, 1.4, roof, { rows: 4, columns: 7, overhang: 0.32, plaster: WOOD.siding });
  k.door(0.35, 1.0, 0, 1.22, PALETTE.timberDark); k.window(-0.65, 0.5, 1.02, 0, 0.95); k.window(1.52, 0.48, 0, Q, 0.9);
  skullPlate(k, 0.35, 1.62, 1.05, 0.62);
  k.chimney(-0.85, 1.75, -0.4, 1.35, 1.3);
  k.pop();
  // the open smoke hall
  k.push(1.75, 0, -0.15);
  for (const a of [-1, 1]) for (const b of [-1, 0, 1]) { k.box(0.2, 1.85, 0.2, a * 0.95, 0, b * 1.65, PALETTE.timber, { bevel: 0.05, skew: 0.02 }); k.box(0.36, 0.16, 0.36, a * 0.95, 0, b * 1.65, PALETTE.stoneDark, { bevel: 0.05 }); }
  for (const a of [-1, 1]) k.box(0.17, 0.17, 3.7, a * 0.95, 1.76, 0, PALETTE.timberDark, { bevel: 0.04 });
  k.push(0, 0, 0, 0, Q); k.roof(3.6, 2.1, 1.5, 1.9, roof, { rows: 4, columns: 8, overhang: 0.32, plaster: WOOD.siding }); crossedBeams(k, 4.05, 2.1, 1.5, 1.94, 0.3); k.pop();
  for (const y of [1.55]) for (const x of [-0.45, 0.45]) k.cylinder(0.05, 0.05, 3.5, x, y, -1.75, PALETTE.timber, { sides: 7, rx: Q });
  for (let i = 0; i < 7; i++) { ham(k, 0.45, 1.36, -1.4 + i * 0.46, 1.15); i % 2 ? sausages(k, -0.45, 1.5, -1.4 + i * 0.46) : ham(k, -0.45, 1.36, -1.4 + i * 0.46, 1.1); }
  k.box(0.9, 0.2, 2.5, 0, 0, 0, PALETTE.stoneDark, { bevel: 0.06, skew: 0.03 }); k.box(0.66, 0.06, 2.25, 0, 0.19, 0, '#c9502a', { bevel: 0.01, ao: 0 });
  for (let i = 0; i < 5; i++) k.blob(0.13, -0.15 + (i % 2) * 0.3, 0.27, -0.9 + i * 0.45, i % 2 ? PALETTE.coal : PALETTE.forge, { detail: 0 });
  k.pop();
  // the yard
  fire(k, -0.85, 1.35, 1.05);
  for (const [x, z, ry] of [[-1.95, 1.2, 0.15], [-0.7, 2.4, Q + 0.2]]) { k.push(x, 0.17, z, 0, ry); k.cylinder(0.18, 0.17, 1.1, 0, 0, -0.55, WOOD.bark, { sides: 9, rx: Q, cap: LOG_END }); k.pop(); }
  target(k, -2.5, -0.1, 0.75, 0.78);
  hideFrame(k, 1.5, 2.45, 0.3, HIDES[3], 0.85);
  barrel(k, 0.35, 0, -2.4, 1.05);
  return [[1.75, 3.5, -0.9], [-1.9, 3.2, -1.95]];
});

export const LODGES: Record<string, (roof: string) => { mesh: any; smoke: V[] }> = { longhouse, aframe, treetop, yard };
