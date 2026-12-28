/**
 * Plain-array geometry. Code that builds shapes returns this, so it needs no
 * `three` import and tests can check it. `KitMesh.vue` turns it into a mesh.
 */
export interface MeshData {
    /** x, y, z per vertex. */
    position: Float32Array;
    /** x, y, z per vertex, unit length. */
    normal: Float32Array;
    /** Linear r, g, b per vertex. Multiplies the material color. */
    color?: Float32Array;
    /** 1 per vertex that shines while the lamps are lit, else 0. Missing if nothing does. */
    glow?: Float32Array;
    /** u, v per vertex. */
    uv?: Float32Array;
    /** Three vertex numbers per triangle. Without it, every three vertices are one. */
    index?: Uint32Array;
}

export type Rgb = [number, number, number];

/** `#rrggbb` to the linear values `three` expects in vertex colors. */
export function linearRgb(hex: string): Rgb {
    const channel = (at: number): number => {
        const v = parseInt(hex.slice(at, at + 2), 16) / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return [channel(1), channel(3), channel(5)];
}

/** One copy of an instanced shape. */
export interface Instance {
    x: number;
    z: number;
    y?: number;
    rotationY?: number;
    /** Tilt to its own side, in radians. */
    lean?: number;
    scale?: number;
    /** Multiplies the vertex colors. */
    color?: string;
    /** How lit the lamps are, from 0 to 1, when its windows begin to shine. Above 1 they stay dark. */
    lamp?: number;
}
