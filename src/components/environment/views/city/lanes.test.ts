import { test } from "node:test";
import assert from "node:assert/strict";
import { insideCoast } from "./coast.ts";
import { PLANTINGS } from "./kit/nature.ts";
import { cornersOf, overlaps, type Footprint } from "./lanes.ts";
import { DECORATIVE_HOUSES, DENSE_HOUSES, distanceToRoad, HERO_PLOTS, insideTown, LANE_HOUSES, ROADS, WALLS } from "./town-layout.ts";

const name = ({ x, z }: Footprint): string => `the house at ${x.toFixed(1)}, ${z.toFixed(1)}`;
const square = ([x, z]: readonly [number, number], size: number): Footprint => ({ x, z, w: size, d: size, turn: 0 });

test("turned footprints touch only when they really do", () => {
    const a: Footprint = { x: 0, z: 0, w: 2, d: 2, turn: 0 };
    assert.ok(overlaps(a, { x: 1.9, z: 0, w: 2, d: 2, turn: 0 }));
    assert.ok(!overlaps(a, { x: 2.1, z: 0, w: 2, d: 2, turn: 0 }));
    // Turned by an eighth, its corner reaches 1.41 toward the first one.
    assert.ok(overlaps(a, { x: 2.3, z: 0, w: 2, d: 2, turn: Math.PI / 4 }));
    assert.ok(!overlaps(a, { x: 2.2, z: 2.2, w: 2, d: 2, turn: Math.PI / 4 }));
});

test("houses along the lanes stand clear of each other and of everything else", () => {
    const taken: Footprint[] = [
        ...DECORATIVE_HOUSES.map((h) => square(h.position, 2.6)),
        ...DENSE_HOUSES.map((h) => square(h.position, 5.4)),
        ...Object.values(HERO_PLOTS).map((p) => square(p.position, 5)),
        ...WALLS.map((w) => square([w.x, w.z], w.kind === "tower" ? 3 : 1.4)),
    ];
    assert.ok(LANE_HOUSES.length > 80, `only ${LANE_HOUSES.length} houses found room`);
    for (const [i, house] of LANE_HOUSES.entries()) {
        assert.ok(!LANE_HOUSES.slice(i + 1).some((other) => overlaps(house, other)), `${name(house)} touches a neighbor`);
        assert.ok(!taken.some((other) => overlaps(house, other)), `${name(house)} stands in something`);
        for (const [x, z] of cornersOf(house)) {
            assert.ok(insideTown(x, z) && insideCoast(x, z), `${name(house)} is out of town`);
            assert.ok(!ROADS.some((r) => distanceToRoad(x, z, r) < r.width / 2), `${name(house)} is on a road`);
        }
    }
});

test("nothing grows through a house on the lanes", () => {
    for (const { id, instances } of PLANTINGS) {
        for (const { x, z } of instances) {
            const inside = LANE_HOUSES.find((house) => overlaps(house, square([x, z], 0.2)));
            assert.ok(!inside, `${id} at ${x.toFixed(1)}, ${z.toFixed(1)} grows through a house`);
        }
    }
});
