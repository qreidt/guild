/** Smooth lines through hand-placed points. The shore and the lanes use them. No Vue and no `three`. */

export type Point = readonly [number, number];

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** One span of a centripetal Catmull-Rom curve, which does not loop or overshoot between close points. */
function curvePoint(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
    const knot = (from: number, a: Point, b: Point): number => from + Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]));
    const t0 = 0;
    const t1 = knot(t0, p0, p1);
    const t2 = knot(t1, p1, p2);
    const t3 = knot(t2, p2, p3);
    const at = t1 + (t2 - t1) * t;
    const a1 = mix(p0, p1, (at - t0) / (t1 - t0));
    const a2 = mix(p1, p2, (at - t1) / (t2 - t1));
    const a3 = mix(p2, p3, (at - t2) / (t3 - t2));
    const b1 = mix(a1, a2, (at - t0) / (t2 - t0));
    const b2 = mix(a2, a3, (at - t1) / (t3 - t1));
    return mix(b1, b2, (at - t1) / (t2 - t1));
}

/** A smooth line through `points`, as `samples` points at even distances. */
export function smoothLine(points: readonly Point[], samples: number): Point[] {
    const beyond = (a: Point, b: Point): Point => [2 * a[0] - b[0], 2 * a[1] - b[1]];
    const last = points.length - 1;
    const knots: Point[] = [beyond(points[0], points[1]), ...points, beyond(points[last], points[last - 1])];

    const dense: Point[] = [];
    for (let k = 1; k < knots.length - 2; k++) {
        for (let s = 0; s < 60; s++) dense.push(curvePoint(knots[k - 1], knots[k], knots[k + 1], knots[k + 2], s / 60));
    }
    dense.push(points[last]);

    const length = [0];
    for (let i = 1; i < dense.length; i++) {
        length.push(length[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    }
    const even: Point[] = [];
    for (let i = 0, k = 0; i < samples; i++) {
        const want = (length[length.length - 1] * i) / (samples - 1);
        while (k < dense.length - 2 && length[k + 1] < want) k++;
        even.push(mix(dense[k], dense[k + 1], (want - length[k]) / (length[k + 1] - length[k])));
    }
    return even;
}
