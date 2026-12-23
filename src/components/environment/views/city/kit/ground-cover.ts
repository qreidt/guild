import { mulberry32 } from "../../../../../modules/random/random.ts";
import { PALETTE } from "../palette.ts";
import { isOpenGrass } from "../town-layout.ts";
import { linearRgb, type Instance, type MeshData, type Rgb } from "./mesh-data.ts";

/** Grass tufts and small white flowers, and where they grow. */

type V = [number, number, number];

/**
 * Collects flat polygons lit as if they faced up, so thin blades match the ground
 * around them. Each one gets a front and a back. A double-sided material would
 * flip the light on the back and turn half the blades black.
 */
class Blades {
    private readonly position: number[] = [];
    private readonly color: number[] = [];

    add(points: V[], tint: Rgb, shade: (y: number) => number = () => 1): void {
        for (let i = 1; i < points.length - 1; i++) {
            const [a, b, c] = [points[0], points[i], points[i + 1]];
            for (const p of [a, b, c, a, c, b]) {
                this.position.push(...p);
                this.color.push(...tint.map((v) => v * shade(p[1])));
            }
        }
    }

    build(): MeshData {
        const normal = new Float32Array(this.position.length);
        for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
        return { position: new Float32Array(this.position), normal, color: new Float32Array(this.color) };
    }
}

function buildTuft(): MeshData {
    const rnd = mulberry32(3);
    const blades = new Blades();
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const h = 0.34 + rnd() * 0.3;
        const x = Math.cos(a) * 0.13;
        const z = Math.sin(a) * 0.13;
        blades.add(
            [
                [x - z * 0.6, 0, z + x * 0.6],
                [x + z * 0.6, 0, z - x * 0.6],
                [x * 2.1, h, z * 2.1],
            ],
            [1, 1, 1],
            (y) => 0.86 + y * 0.5,
        );
    }
    return blades.build();
}

function buildFlower(): MeshData {
    const blades = new Blades();
    const stem = linearRgb("#79c98f");
    const petals = linearRgb("#fffbe9");
    for (let i = 0; i < 3; i++) {
        const x = Math.cos(i * 2.2) * (0.13 + i * 0.07);
        const z = Math.sin(i * 2.2) * (0.13 + i * 0.07);
        blades.add([[x - 0.02, 0, z], [x + 0.02, 0, z], [x + 0.02, 0.24, z], [x - 0.02, 0.24, z]], stem);
        const head: V[] = [];
        for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            head.push([x + Math.cos(a) * 0.08, 0.25 + Math.sin(a) * 0.02, z + Math.sin(a) * 0.08]);
        }
        blades.add(head, petals);
    }
    return blades.build();
}

export const TUFT: MeshData = buildTuft();
export const FLOWER: MeshData = buildFlower();

function scatter(seed: number, count: number, make: (x: number, z: number, rnd: () => number) => Instance): Instance[] {
    const rnd = mulberry32(seed);
    const out: Instance[] = [];
    for (let i = 0; i < count * 6 && out.length < count; i++) {
        const x = -88 + rnd() * 114;
        const z = -61 + rnd() * 150;
        if (isOpenGrass(x, z, 0.3)) out.push(make(x, z, rnd));
    }
    return out;
}

export const TUFTS: Instance[] = scatter(5, 4200, (x, z, rnd) => ({
    x,
    z,
    rotationY: rnd() * 6,
    scale: 0.45 + rnd() * 0.55,
    color: PALETTE.tuft[rnd() < 0.6 ? 0 : 1],
}));

export const FLOWERS: Instance[] = scatter(6, 620, (x, z, rnd) => ({
    x,
    z,
    rotationY: rnd() * 6,
    scale: 0.8 + rnd() * 0.5,
}));
