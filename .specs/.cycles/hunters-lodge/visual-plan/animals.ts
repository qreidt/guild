import { BuildingKit } from '@repo/components/environment/views/city/kit/building-kit.ts';
import { PALETTE } from '@repo/components/environment/views/city/palette.ts';
import { limb, antlers, hide, steady } from './lodges.ts';
type V = [number, number, number];
const EYE = PALETTE.soot, BONE = '#f3e6c8';
const S = { smooth: true, lumps: 0.025, ao: 0.32 };

interface Beast {
  coat: string; belly: string; leg: string; hoof: string;
  /** half length, body radius, leg length */
  L: number; R: number; H: number;
  /** chest and rump size against R */
  chest: number; rump: number;
  neck: V; head: number; snout: [number, number]; nose?: string; face?: string;
  ear: [number, number, number]; thick: number;
  extra?: (k: any, head: V, b: Beast) => void;
}
/** Body along x, head toward +x. */
function beast(b: Beast) {
  return () => {
    const k: any = steady(new BuildingKit(7)); const { L, R, H } = b; const y = H + R * 0.8;
    k.blob(R, 0, y, 0, b.coat, { ...S, sx: (L * 1.05) / R, sy: 0.95, sz: 0.86 });
    k.blob(R * b.chest, L * 0.62, y + R * 0.06, 0, b.coat, { ...S, sz: 0.9 });
    k.blob(R * b.rump, -L * 0.66, y + R * 0.02, 0, b.coat, { ...S, sz: 0.92 });
    k.blob(R * 0.8, 0.02, y - R * 0.3, 0, b.belly, { ...S, sx: (L * 0.95) / R, sy: 0.9, sz: 0.8 });
    for (const [x, front] of [[L * 0.68, 1], [-L * 0.74, 0]] as const) for (const s of [-1, 1]) {
      const z = s * R * 0.46;
      k.blob(b.thick * 1.75, x, H + R * 0.42, z * 1.1, b.coat, { ...S, sy: 1.5, sz: 0.85 });
      const knee: V = [x + (front ? 0.02 : -0.07), H * 0.5, z];
      limb(k, [x, H + R * 0.25, z], knee, b.thick * 1.15, b.thick * 0.85, b.leg, 8);
      limb(k, knee, [x, 0.08, z], b.thick * 0.85, b.thick * 0.75, b.leg, 8);
      k.box(b.thick * 2, 0.12, b.thick * 1.9, x + 0.02, 0, z, b.hoof, { bevel: 0.03, ao: 0.1 });
    }
    const root: V = [L * 0.78, y + R * 0.3, 0], head: V = [root[0] + b.neck[0], root[1] + b.neck[1], 0];
    limb(k, root, head, b.neck[2] * 1.35, b.neck[2], b.coat, 10);
    k.blob(b.head, head[0], head[1], 0, b.coat, { ...S, sx: 1.12, sz: 0.92 });
    const [sl, sr] = b.snout;
    limb(k, [head[0] + b.head * 0.4, head[1] - b.head * 0.14, 0], [head[0] + b.head * 0.7 + sl, head[1] - b.head * 0.42, 0], sr * 1.35, sr, b.face ?? b.coat, 10);
    k.blob(sr * 1.02, head[0] + b.head * 0.7 + sl, head[1] - b.head * 0.42, 0, b.face ?? b.coat, { ...S });
    k.blob(sr * 0.55, head[0] + b.head * 0.7 + sl + sr * 0.75, head[1] - b.head * 0.34, 0, b.nose ?? EYE, { ...S, ao: 0.1 });
    for (const s of [-1, 1]) {
      k.blob(b.head * 0.13, head[0] + b.head * 0.72, head[1] + b.head * 0.2, s * b.head * 0.62, EYE, { smooth: true, lumps: 0, ao: 0 });
      const [w, h, out] = b.ear;
      k.push(head[0] - b.head * 0.18, head[1] + b.head * 0.62, s * b.head * 0.58, s * out, 0, 0.18);
      k.blob(1, 0, h * 0.42, 0, b.coat, { ...S, sx: w * 0.45, sy: h * 0.62, sz: w });
      k.blob(1, w * 0.24, h * 0.4, 0, b.belly, { ...S, sx: w * 0.3, sy: h * 0.42, sz: w * 0.6 });
      k.pop();
    }
    b.extra?.(k, head, b);
    return k.build();
  };
}
const tail = (k: any, b: Beast, to: V, r0: number, r1: number, hex: string, tip?: string) => {
  const from: V = [-b.L * 0.98, b.H + b.R * 1.0, 0], end: V = [from[0] + to[0], from[1] + to[1], to[2]], mid: V = [from[0] + to[0] * 0.55, from[1] + to[1] * 0.35, to[2] * 0.4];
  limb(k, from, mid, r0 * 0.7, r1, hex, 9); k.blob(r1 * 1.02, ...mid, hex, S); limb(k, mid, end, r1, r1 * 0.55, hex, 9); k.blob(r1 * 0.72, ...end, tip ?? hex, { ...S, sx: 1.2 });
};
const deer: Beast = { coat: '#b97a45', belly: '#ecd2a6', leg: '#a4683a', hoof: '#3d2b24', L: 0.72, R: 0.38, H: 0.82, chest: 0.98, rump: 0.98, neck: [0.3, 0.6, 0.13], head: 0.2, snout: [0.13, 0.085], ear: [0.12, 0.3, 0.75], thick: 0.07, face: '#c98d58',
  extra: (k, h, b) => { k.blob(0.12, -b.L - 0.14, b.H + b.R * 0.95, 0, '#fff6e0', { ...S, sy: 1.3 }); for (let i = 0; i < 6; i++) k.blob(0.042, -0.62 + i * 0.17, b.H + b.R * (1.28 + (i % 2) * 0.18), (i % 2 ? 0.22 : 0.27), '#f6e4c0', { ...S, sz: 0.6, ao: 0 }); k.blob(0.14, 0.78, b.H + 0.4, 0, '#ecd2a6', { ...S, sy: 1.6 }); } };
const stag: Beast = { ...deer, coat: '#f4f0e6', belly: '#ffffff', leg: '#e2dccf', hoof: '#8b7a5a', face: '#fbf8f0', nose: '#c9a06a', R: 0.42, L: 0.8, H: 0.92, neck: [0.32, 0.7, 0.16], head: 0.22,
  extra: (k, h, b) => { antlers(k, h[0] - 0.04, h[1] + 0.16, 0, 1.15, Math.PI / 2 - 0.25); k.blob(0.13, -b.L - 0.14, b.H + b.R * 0.95, 0, '#ffffff', { ...S, sy: 1.3 }); k.blob(0.2, 0.9, b.H + 0.52, 0, '#ffffff', { ...S, sy: 1.7 }); } };
const boar: Beast = { coat: '#5d4636', belly: '#75594a', leg: '#4a372b', hoof: '#2b211c', L: 0.68, R: 0.45, H: 0.4, chest: 1.12, rump: 0.86, neck: [0.32, -0.02, 0.3], head: 0.32, snout: [0.2, 0.125], nose: '#c98a7a', face: '#6b5140', ear: [0.12, 0.24, 0.35], thick: 0.095,
  extra: (k, h, b) => { for (let i = 0; i < 11; i++) k.box(0.15, 0.17, 0.1, 0.78 - i * 0.13, b.H + b.R * 1.7 - Math.max(0, i - 4) * 0.028, 0, '#33261f', { taper: 0.55, bevel: 0.03, rz: 0.3 }); for (const s of [-1, 1]) { const x = h[0] + 0.32; limb(k, [x, h[1] - 0.18, s * 0.13], [x + 0.07, h[1] - 0.02, s * 0.2], 0.035, 0.028, BONE, 6); limb(k, [x + 0.07, h[1] - 0.02, s * 0.2], [x + 0.02, h[1] + 0.12, s * 0.21], 0.028, 0.006, BONE, 6); } limb(k, [-0.72, b.H + 0.5, 0], [-0.92, b.H + 0.3, 0.05], 0.03, 0.02, '#4a372b', 6); } };
const wolf: Beast = { coat: '#7f8494', belly: '#d8d8de', leg: '#8f94a3', hoof: '#6d7180', L: 0.68, R: 0.33, H: 0.6, chest: 1.12, rump: 0.92, neck: [0.28, 0.3, 0.2], head: 0.235, snout: [0.2, 0.082], face: '#c9cad3', ear: [0.095, 0.27, 0.12], thick: 0.075,
  extra: (k, h, b) => { tail(k, b, [-0.52, -0.3, 0.06], 0.1, 0.125, '#6d7282', '#d8d8de'); k.blob(0.3, 0.62, b.H + 0.36, 0, '#696e7e', { sx: 1, sy: 1, lumps: 0.14, ao: 0.3 }); for (const s of [-1, 1]) k.blob(0.12, h[0] - 0.02, h[1] - 0.11, s * 0.17, '#d8d8de', { lumps: 0.15 }); } };
const bear: Beast = { coat: '#7a4a30', belly: '#6b3f2a', leg: '#6b3f2a', hoof: '#3a2a22', L: 0.86, R: 0.6, H: 0.42, chest: 1.04, rump: 1.02, neck: [0.42, 0.14, 0.36], head: 0.36, snout: [0.15, 0.14], face: '#c08d5e', ear: [0.13, 0.17, 0.4], thick: 0.165,
  extra: (k, h, b) => { k.blob(0.42, 0.5, b.H + b.R * 1.5, 0, '#7a4a30', { ...S, sx: 1.15 }); k.blob(0.12, -0.98 - 0.42, b.H + 0.6, 0, '#7a4a30', S); for (const x of [0.76, -0.45]) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(0.09, 0.04, 0.035, x, 0.01, s * 0.27 - 0.07 + i * 0.07, BONE, { bevel: 0.01 }); } };
const fox: Beast = { coat: '#dd7433', belly: '#fff3da', leg: '#5a3427', hoof: '#3d2620', L: 0.5, R: 0.24, H: 0.42, chest: 1.05, rump: 0.95, neck: [0.2, 0.22, 0.14], head: 0.2, snout: [0.16, 0.055], face: '#fff3da', ear: [0.1, 0.27, 0.15], thick: 0.052,
  extra: (k, h, b) => { tail(k, b, [-0.62, 0.12, 0.1], 0.08, 0.16, '#dd7433', '#fff3da'); for (const s of [-1, 1]) k.blob(0.1, h[0] + 0.05, h[1] - 0.09, s * 0.14, '#fff3da', { ...S }); } };
const goat: Beast = { coat: '#b9a48c', belly: '#efe3cd', leg: '#6d5442', hoof: '#33261f', L: 0.6, R: 0.38, H: 0.6, chest: 1.05, rump: 0.98, neck: [0.26, 0.4, 0.16], head: 0.2, snout: [0.14, 0.09], face: '#d8c7ac', ear: [0.09, 0.2, 1.1], thick: 0.078,
  extra: (k, h, b) => { for (const s of [-1, 1]) { const P: V[] = [[h[0] - 0.02, h[1] + 0.14, s * 0.08], [h[0] - 0.08, h[1] + 0.44, s * 0.13], [h[0] - 0.28, h[1] + 0.62, s * 0.2], [h[0] - 0.52, h[1] + 0.56, s * 0.27]]; for (let i = 0; i < 3; i++) limb(k, P[i], P[i + 1], 0.075 - i * 0.02, 0.055 - i * 0.02, '#6d5a48', 8); } k.cylinder(0.02, 0.075, 0.24, h[0] + 0.14, h[1] - 0.42, 0, '#efe3cd', { sides: 7 }); k.blob(0.09, -b.L - 0.15, b.H + b.R * 1.15, 0, '#efe3cd', { ...S, sy: 1.3 }); } };

function rabbit() { const k: any = steady(new BuildingKit(7)), C = '#b08a66', B = '#f6e8d0';
  k.blob(0.32, -0.12, 0.34, 0, C, { ...S, sx: 1.25, sy: 1.02 }); k.blob(0.24, 0.2, 0.34, 0, C, { ...S, sy: 1.1 }); k.blob(0.2, 0.24, 0.26, 0, B, { ...S, sy: 1 });
  k.blob(0.2, 0.42, 0.66, 0, C, { ...S, sx: 1.12 }); k.blob(0.11, 0.57, 0.6, 0, B, S); k.blob(0.035, 0.67, 0.63, 0, '#d98a86', { ...S, ao: 0 }); k.blob(0.13, -0.52, 0.38, 0, '#fffaf0', { lumps: 0.12, ao: 0.2 });
  for (const s of [-1, 1]) { k.blob(0.032, 0.55, 0.71, s * 0.135, EYE, { smooth: true, lumps: 0, ao: 0 }); k.push(0.33, 0.8, s * 0.08, s * 0.16, 0, 0.22); k.blob(1, 0, 0.24, 0, C, { ...S, sx: 0.055, sy: 0.3, sz: 0.085 }); k.blob(1, 0.03, 0.24, 0, '#e9b7a8', { ...S, sx: 0.035, sy: 0.23, sz: 0.05 }); k.pop();
    k.blob(0.19, -0.2, 0.24, s * 0.2, C, { ...S, sx: 1.1, sy: 1.05, sz: 0.7 }); k.blob(0.09, -0.06, 0.07, s * 0.24, B, { ...S, sx: 2, sy: 0.75 }); k.blob(0.075, 0.38, 0.07, s * 0.11, B, { ...S, sx: 1.5 }); limb(k, [0.3, 0.32, s * 0.11], [0.36, 0.08, s * 0.11], 0.07, 0.055, C); }
  return k.build(); }
function pheasant() { const k: any = steady(new BuildingKit(7)), C = '#b8622f';
  k.blob(0.3, 0, 0.56, 0, C, { ...S, sx: 1.35, sy: 0.95 }); k.blob(0.24, 0.24, 0.6, 0, '#9c4a2a', S); k.blob(0.2, 0.02, 0.44, 0, '#e2b45e', { ...S, sx: 1.4 });
  limb(k, [0.3, 0.68, 0], [0.42, 0.95, 0], 0.13, 0.085, '#1f7a5c', 10); k.cylinder(0.115, 0.115, 0.05, 0.345, 0.77, 0, '#fff6e0', { sides: 10, rz: -0.4 }); k.blob(0.115, 0.44, 1.0, 0, '#1f7a5c', S); for (const s of [-1, 1]) { k.blob(0.06, 0.5, 1.0, s * 0.075, '#d9423a', { ...S, ao: 0 }); k.blob(0.02, 0.53, 1.02, s * 0.12, EYE, { smooth: true, ao: 0 }); k.blob(0.2, -0.06, 0.6, s * 0.23, '#8f4526', { ...S, sx: 1.4, sy: 0.75, sz: 0.4 }); for (let i = 0; i < 3; i++) k.blob(0.045, -0.2 + i * 0.13, 0.6, s * 0.31, '#f0d58a', { ...S, ao: 0 }); limb(k, [0.02, 0.34, s * 0.1], [0.05, 0.03, s * 0.1], 0.03, 0.022, '#c9a06a', 6); k.box(0.17, 0.035, 0.09, 0.09, 0, s * 0.1, '#c9a06a', { bevel: 0.01 }); }
  k.cylinder(0.045, 0.004, 0.15, 0.53, 0.98, 0, '#f0c94b', { sides: 6, rz: -1.7 });
  for (let i = 0; i < 3; i++) { k.push(-0.34, 0.6, (i - 1) * 0.06, (i - 1) * 0.07, 0, 1.28 - (i === 1 ? 0.1 : 0)); k.box(0.055, i === 1 ? 1.15 : 0.85, 0.09, 0, 0, 0, i === 1 ? '#d9a25a' : '#b07a42', { taper: 0.3, bevel: 0.02 }); for (let j = 1; j < 5; j++) k.box(0.064, 0.05, 0.085, 0, j * (i === 1 ? 0.2 : 0.15), 0, '#5b3a2c', { bevel: 0.01, ao: 0 }); k.pop(); }
  return k.build(); }
function duck() { const k: any = steady(new BuildingKit(7));
  k.blob(0.34, 0, 0.36, 0, '#cfc6b6', { ...S, sx: 1.4, sy: 0.82 }); k.blob(0.26, 0.28, 0.4, 0, '#7a4a30', S); k.blob(0.15, -0.46, 0.46, 0, '#33302f', { ...S, sx: 1.4, sy: 0.7 }); k.box(0.24, 0.05, 0.16, -0.62, 0.5, 0, '#fff6e0', { bevel: 0.02, rz: -0.35 });
  limb(k, [0.36, 0.5, 0], [0.46, 0.78, 0], 0.13, 0.1, '#1f7a5c', 10); k.cylinder(0.125, 0.125, 0.045, 0.4, 0.6, 0, '#fff6e0', { sides: 10, rz: -0.35 }); k.blob(0.15, 0.49, 0.84, 0, '#1f7a5c', S); k.box(0.24, 0.055, 0.14, 0.68, 0.78, 0, '#f0b23a', { bevel: 0.02, taper: 0.9 });
  for (const s of [-1, 1]) { k.blob(0.024, 0.57, 0.89, s * 0.115, EYE, { smooth: true, ao: 0 }); k.blob(0.26, -0.06, 0.42, s * 0.24, '#a89c88', { ...S, sx: 1.45, sy: 0.7, sz: 0.38 }); k.box(0.2, 0.09, 0.06, -0.14, 0.38, s * 0.32, '#3f6fb0', { bevel: 0.02 }); limb(k, [0.02, 0.14, s * 0.12], [0.03, 0.03, s * 0.12], 0.03, 0.025, '#e8902e', 6); k.box(0.2, 0.035, 0.15, 0.09, 0, s * 0.12, '#e8902e', { bevel: 0.01 }); }
  return k.build(); }

export const ANIMALS: Record<string, () => any> = { rabbit, pheasant, duck, fox: beast(fox), deer: beast(deer), goat: beast(goat), boar: beast(boar), wolf: beast(wolf), bear: beast(bear), stag: beast(stag) };

const F = Math.PI / 4;
const good = (draw: (k: any) => void) => () => { const k: any = steady(new BuildingKit(5)); draw(k); return k.build(); };
export const GOODS: Record<string, () => any> = {
  meat: good((k) => { k.push(0, 0.36, 0, 0, F, 0.35); k.blob(0.34, 0.12, 0, 0, '#c2473a', { ...S, sx: 1.3, sz: 0.7 }); k.blob(0.27, 0.2, 0.03, 0.12, '#d96a58', { ...S, sx: 1.25, sz: 0.6 }); k.blob(0.3, 0.1, -0.14, 0.02, '#f3d9c2', { ...S, sx: 1.3, sy: 0.6, sz: 0.7 }); limb(k, [-0.2, 0, 0], [-0.62, 0, 0], 0.085, 0.07, BONE); for (const s of [-1, 1]) k.blob(0.1, -0.66, s * 0.07, 0, BONE, S); k.pop(); }),
  smoked: good((k) => { k.push(0, 0.5, 0, 0, F, 0.5); k.blob(0.36, 0, -0.08, 0, '#8f3f26', { ...S, sy: 1.25, sz: 0.8 }); k.blob(0.27, 0, 0.3, 0, '#7a3420', { ...S, sz: 0.8 }); limb(k, [0, 0.45, 0], [0, 0.72, 0], 0.07, 0.055, BONE); k.blob(0.09, 0, 0.75, 0, BONE, S); for (let i = 0; i < 3; i++) { k.push(0, -0.22 + i * 0.22, 0, 0, 0, i % 2 ? 0.25 : -0.25); k.cylinder(0.375 - i * 0.03, 0.375 - i * 0.03, 0.035, 0, 0, 0, '#e9d6ad', { sides: 14, ao: 0 }); k.pop(); } k.pop(); }),
  sausage: good((k) => { k.push(0, 0.16, 0, 0, F); for (const [x, y, z, r] of [[-0.5, 0, 0, 0.12], [0.02, -0.02, 0.1, 0], [0.54, 0, 0, -0.12], [-0.24, 0.24, 0.02, 0.06], [0.28, 0.24, 0.04, -0.06], [0.02, 0.48, 0.02, 0]]) { k.push(x, y, z, 0, 0, r); k.blob(0.15, 0, 0, 0, '#a8432f', { ...S, sx: 1.7 }); for (const s of [-1, 1]) k.blob(0.045, s * 0.265, 0, 0, '#6e2a1f', S); k.pop(); } k.pop(); }),
  pelt: good((k) => { k.push(0, 0.62, 0, -0.35, F); hide(k, '#b4764a', 1.15); k.push(0, 0, 0.04); hide(k, '#d9a878', 0.82); k.pop(2); }),
  antler: good((k) => { k.push(0, 0.02, 0, 0, F); antlers(k, 0, 0, 0, 1.3); k.box(0.34, 0.12, 0.2, 0, -0.06, 0, '#7a4a30', { bevel: 0.04 }); k.pop(); }),
  feather: good((k) => { k.push(0, 0, 0, 0, F); for (const [t, c, e] of [[0.45, '#b8622f', '#5b3a2c'], [0, '#1f7a5c', '#e2b650'], [-0.45, '#fff3da', '#7a7c86']] as any) { k.push(0, 0, 0, 0, 0, t); limb(k, [0, 0, 0], [0, 1.0, 0], 0.022, 0.012, '#f3e6c8', 6); k.blob(0.15, 0, 0.66, 0, c, { ...S, sy: 2.4, sz: 0.2 }); k.blob(0.1, 0, 0.92, 0.01, e, { ...S, sy: 1.3, sz: 0.28 }); k.pop(); } k.box(0.16, 0.1, 0.14, 0, 0.06, 0, PALETTE.wood.rope, { bevel: 0.03 }); k.pop(); }),
  candle: good((k) => { for (const [x, z, h] of [[-0.24, 0.05, 0.6], [0.14, -0.2, 0.85], [0.2, 0.26, 0.42]]) { k.cylinder(0.15, 0.14, h, x, 0.06, z, '#fbefcf', { sides: 12, ao: 0.12 }); limb(k, [x, h + 0.04, z], [x, h + 0.13, z], 0.012, 0.012, PALETTE.soot, 5); k.blob(0.055, x, h + 0.2, z, '#ffb03a', { ...S, sy: 1.8, ao: -0.2 }); } k.cylinder(0.52, 0.55, 0.08, 0, 0, 0, PALETTE.steelDark, { sides: 14 }); }),
  snare: good((k) => { k.push(0, 0, 0, 0, F); limb(k, [-0.42, 0, 0], [-0.36, 1.0, 0], 0.06, 0.045, PALETTE.timber); limb(k, [-0.36, 0.95, 0], [0.12, 1.02, 0], 0.035, 0.02, PALETTE.timber); limb(k, [0.12, 1.02, 0], [0.12, 0.7, 0], 0.018, 0.018, PALETTE.wood.rope, 5); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 1.57, b = ((i + 1) / 12) * 6.283 + 1.57; limb(k, [0.12 + Math.cos(a) * 0.28, 0.42 + Math.sin(a) * 0.28, 0], [0.12 + Math.cos(b) * 0.28, 0.42 + Math.sin(b) * 0.28, 0], 0.022, 0.022, PALETTE.wood.rope, 5); } k.box(0.14, 0.26, 0.12, 0.5, 0, 0.05, PALETTE.timberDark, { taper: 0.7, bevel: 0.03 }); k.blob(0.12, -0.2, 0.06, 0.22, '#5cb567', { ...S, sx: 1.5 }); k.pop(); }),
};
