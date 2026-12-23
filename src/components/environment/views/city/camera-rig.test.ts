import { test } from "node:test";
import assert from "node:assert/strict";
import {
    createRig,
    dragTo,
    edgeScroll,
    eyeAt,
    frameShot,
    groundAt,
    leave,
    lensAt,
    MAP_CENTER,
    mapLimit,
    screenAt,
    stepRig,
    verticalFov,
    viewRadius,
    visit,
    ZOOM_MAX,
    ZOOM_MIN,
    zoomBy,
    type CameraRig,
} from "./camera-rig.ts";
import { SHOTS } from "./shots.ts";
import { FIELDS, HERO_PLOTS, WALLS } from "./town-layout.ts";

const DEG = Math.PI / 180;
const FRAME = 1 / 60;
const STILL = { right: 0, forward: 0, spin: 0 };

const near = (actual: number, expected: number, slack = 1e-6): void =>
    assert.ok(Math.abs(actual - expected) <= slack, `${actual} is not within ${slack} of ${expected}`);

/** Width of the view at the target, in world units. */
const widthAt = (zoom: number): number => 2 * lensAt(zoom).distance * Math.tan(lensAt(zoom).fov / 2);

const fromCenter = (p: { x: number; z: number }): number => Math.hypot(p.x - MAP_CENTER.x, p.z - MAP_CENTER.z);

const run = (rig: CameraRig, input: typeof STILL, seconds: number): void => {
    for (let t = 0; t < seconds; t += FRAME) stepRig(rig, input, FRAME);
};

test("zoom 0 and zoom 1 give Cropout's values", () => {
    const close = lensAt(0);
    near(close.distance, 4);
    near(close.pitch, 40 * DEG);
    near(close.fov, 20 * DEG);
    near(close.panSpeed, 5);

    const far = lensAt(1);
    near(far.distance, 200);
    near(far.pitch, 55 * DEG);
    near(far.fov, 15 * DEG);
    near(far.panSpeed, 30);
});

test("past zoom 1 the distance grows while tilt and lens hold", () => {
    const max = lensAt(ZOOM_MAX);
    near(max.pitch, 55 * DEG);
    near(max.fov, 15 * DEG);
    near(max.distance, 505.76, 0.01);
    near(widthAt(1), 52.7, 0.1);
    near(widthAt(ZOOM_MAX), 133.2, 0.1);
});

test("the field of view is horizontal until the aspect clamp", () => {
    const v = verticalFov(15 * DEG, 16 / 9);
    near(Math.tan(v / 2) * (16 / 9), Math.tan(7.5 * DEG));
    near(verticalFov(15 * DEG, 0.5), verticalFov(15 * DEG, 1.25));
});

test("the centre of the screen is the target at every zoom", () => {
    for (const zoom of [0, 0.5, 1, ZOOM_MAX]) {
        const hit = groundAt({ x: 5, z: -9, yaw: 0.7, zoom }, 16 / 9, 0, 0);
        assert.ok(hit);
        near(hit.x, 5, 1e-6);
        near(hit.z, -9, 1e-6);
    }
});

test("the right of the screen is to the right of the eye", () => {
    const pose = { x: 0, z: 0, yaw: 0, zoom: 1 };
    assert.ok(eyeAt(pose)[2] > 0);
    const hit = groundAt(pose, 16 / 9, 1, 0);
    assert.ok(hit);
    near(hit.x, widthAt(1) / 2, 1e-6);
    near(hit.z, 0, 1e-6);
});

test("a point shows on screen where a ray through that spot meets it", () => {
    for (const zoom of [ZOOM_MIN, 0.5, ZOOM_MAX]) {
        for (const height of [0, 3]) {
            const pose = { x: 3, z: -4, yaw: 2.2, zoom };
            for (const [nx, ny] of [[0, 0], [0.8, -0.6], [-0.9, 0.7]]) {
                const at = groundAt(pose, 1.6, nx, ny, height);
                assert.ok(at);
                const seen = screenAt(pose, 1.6, at.x, height, at.z);
                assert.ok(seen);
                near(seen.nx, nx);
                near(seen.ny, ny);
            }
        }
    }
    const [x, , z] = eyeAt({ x: 0, z: 0, yaw: 0, zoom: 0.5 });
    assert.equal(screenAt({ x: 0, z: 0, yaw: 0, zoom: 0.5 }, 1.6, x, 0, z + 100), null);
});

test("the view radius covers all four corners, at every zoom and window shape", () => {
    for (const zoom of [ZOOM_MIN, 0.5, 1, ZOOM_MAX]) {
        for (const aspect of [0.5, 4 / 3, 16 / 9, 21 / 9]) {
            const pose = { x: 3, z: -4, yaw: 0.9, zoom };
            const radius = viewRadius(pose, aspect);
            for (const [nx, ny] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
                const hit = groundAt(pose, aspect, nx, ny);
                assert.ok(hit);
                assert.ok(Math.hypot(hit.x - pose.x, hit.z - pose.z) <= radius + 1e-6);
            }
        }
    }
});

test("a drag keeps the grabbed ground under the pointer", () => {
    const rig = createRig();
    const grabbed = groundAt(rig.view, 1.6, -0.4, 0.3);
    assert.ok(grabbed);
    dragTo(rig, grabbed, 1.6, 0.35, -0.2);
    const under = groundAt(rig.view, 1.6, 0.35, -0.2);
    assert.ok(under);
    near(under.x, grabbed.x, 1e-6);
    near(under.z, grabbed.z, 1e-6);
});

test("panning in any direction never leaves the map, and letting go returns to the limit", () => {
    for (const zoom of [0.5, 1, ZOOM_MAX]) {
        const { limit, band } = mapLimit(zoom);
        for (let i = 0; i < 8; i++) {
            const angle = (i * Math.PI) / 4;
            const rig = createRig();
            rig.goal.zoom = zoom;
            run(rig, { right: Math.cos(angle), forward: Math.sin(angle), spin: 0 }, 30);
            assert.ok(fromCenter(rig.view) <= limit + band + 1e-6);
            run(rig, STILL, 30);
            assert.ok(fromCenter(rig.view) <= limit + 0.1, `rests at ${fromCenter(rig.view)} for limit ${limit}`);
        }
    }
});

test("the camera can rest over every building, both fields and the west gate", () => {
    const spots = Object.entries(HERO_PLOTS).map(([id, { position: [x, z] }]) => ({ id, x, z }));
    spots.push(...FIELDS.map(({ x, z }) => ({ id: "field", x, z })));
    spots.push({ id: "west gate", x: 0, z: Math.max(...WALLS.map((w) => w.z)) });
    for (const { id, x, z } of spots) {
        assert.ok(fromCenter({ x, z }) <= mapLimit(ZOOM_MIN).limit, `${id} is ${fromCenter({ x, z }).toFixed(1)} from the centre`);
    }
});

test("zooming out from the map limit brings the town back into view", () => {
    const rig = createRig();
    rig.goal.zoom = 1;
    run(rig, { right: 1, forward: 0, spin: 0 }, 30);
    zoomBy(rig, 100);
    run(rig, STILL, 10);
    near(rig.view.zoom, ZOOM_MAX, 1e-3);
    assert.ok(fromCenter(rig.view) <= mapLimit(ZOOM_MAX).limit + 0.1);
});

test("zoom stops at both ends", () => {
    const rig = createRig();
    zoomBy(rig, -1000);
    assert.equal(rig.goal.zoom, ZOOM_MIN);
    assert.ok(eyeAt(rig.goal)[1] > 5, "the closest view clears the roofs");
    zoomBy(rig, 1000);
    assert.equal(rig.goal.zoom, ZOOM_MAX);
});

test("only the outer 50 pixels scroll the map", () => {
    assert.deepEqual(edgeScroll(400, 300, 800, 600), { right: 0, forward: 0 });
    assert.deepEqual(edgeScroll(50, 50, 800, 600), { right: 0, forward: 0 });
    assert.deepEqual(edgeScroll(0, 300, 800, 600), { right: -1, forward: 0 });
    assert.deepEqual(edgeScroll(800, 0, 800, 600), { right: 1, forward: 1 });
    assert.deepEqual(edgeScroll(400, 600, 800, 600), { right: 0, forward: -1 });
});

const PANEL = 484;
const FORGE = { x: -4, z: -4, yaw: Math.PI / 4, zoom: 0.45 };
const MINE = { x: -64, z: 2, yaw: Math.PI / 4, zoom: 0.45 };
/** Where the player stands before a panel opens. */
const SPOT = { x: 6, z: 20, yaw: 1, zoom: 0.7 };

function rigAt(spot: typeof SPOT): CameraRig {
    const rig = createRig();
    Object.assign(rig.view, spot);
    Object.assign(rig.goal, spot);
    return rig;
}

test("a shot stands in the middle of the free part, with room, in every window", () => {
    for (const [width, height] of [[792, 576], [1208, 776], [1688, 956], [2328, 1316], [1688, 500], [600, 900]]) {
        const aspect = width / height;
        for (const [id, shot] of Object.entries(SHOTS)) {
            const pose = frameShot(shot, width, height, PANEL);
            const free = Math.max(1 - PANEL / width, 0.3);
            const spot = groundAt(pose, aspect, free - 1, -0.2);
            assert.ok(spot);
            near(spot.x, shot.x, 1e-6);
            near(spot.z, shot.z, 1e-6);

            const { distance, fov } = lensAt(pose.zoom);
            const tall = 2 * distance * Math.tan(verticalFov(fov, aspect) / 2);
            assert.ok(tall >= 8 && tall * aspect * free >= 8, `${id} does not fit in ${width}×${height}`);

            const { limit, band } = mapLimit(pose.zoom);
            assert.ok(fromCenter(pose) <= limit + band, `${id} is off the map in ${width}×${height}`);
        }
    }
});

test("a flight ends exactly on the building and stays there", () => {
    for (const place of [FORGE, MINE]) {
        const rig = rigAt(SPOT);
        visit(rig, place);
        run(rig, STILL, 0.3);
        assert.ok(rig.flight, "it takes some time");
        run(rig, STILL, 3);
        assert.equal(rig.flight, null);
        assert.deepEqual(rig.view, place);
        run(rig, STILL, 5);
        near(rig.view.x, place.x);
        near(rig.view.z, place.z);
    }
});

test("a long flight rises on the way, and a short one does not", () => {
    const highest = (x: number): number => {
        const rig = rigAt({ ...FORGE, x });
        visit(rig, FORGE);
        let zoom = 0;
        while (rig.flight) {
            stepRig(rig, STILL, FRAME);
            zoom = Math.max(zoom, rig.view.zoom);
        }
        return zoom;
    };
    near(highest(4), FORGE.zoom);
    assert.ok(highest(-60) > FORGE.zoom + 0.2);
});

test("a flight turns the short way around", () => {
    const rig = rigAt({ ...SPOT, yaw: 2 * Math.PI + 1 });
    visit(rig, FORGE);
    run(rig, STILL, 3);
    near(rig.view.yaw, 2 * Math.PI + FORGE.yaw);
});

test("closing returns the camera, also after a second building and in mid-flight", () => {
    const rig = rigAt(SPOT);
    visit(rig, FORGE);
    run(rig, STILL, 3);
    visit(rig, MINE);
    run(rig, STILL, 0.4);
    leave(rig);
    run(rig, STILL, 0.4);
    // Opened again on the way back: home is still the first spot.
    visit(rig, FORGE);
    run(rig, STILL, 3);
    leave(rig);
    run(rig, STILL, 3);
    for (const key of ["x", "z", "yaw", "zoom"] as const) near(rig.view[key], SPOT[key]);
});

test("any move by the player ends a flight, and closing then leaves the camera there", () => {
    const grab = (rig: CameraRig): void => {
        const ground = groundAt(rig.view, 1.6, 0, 0);
        assert.ok(ground);
        dragTo(rig, ground, 1.6, 0.02, 0);
    };
    const moves: ((rig: CameraRig) => void)[] = [
        (rig) => zoomBy(rig, 1),
        (rig) => stepRig(rig, { ...STILL, forward: 1 }, FRAME),
        (rig) => stepRig(rig, { ...STILL, spin: 1 }, FRAME),
        grab,
    ];
    for (const move of moves) {
        const rig = rigAt(SPOT);
        visit(rig, FORGE);
        run(rig, STILL, 0.4);
        const before = { ...rig.view };
        move(rig);
        assert.equal(rig.flight, null);
        assert.ok(Math.hypot(rig.view.x - before.x, rig.view.z - before.z) < 1.5, "it does not jump");
        run(rig, STILL, 2);
        const rest = { ...rig.view };
        leave(rig);
        assert.equal(rig.flight, null);
        run(rig, STILL, 2);
        near(rig.view.x, rest.x, 1e-3);
        near(rig.view.z, rest.z, 1e-3);
    }
});

test("home follows the player when they move and then open another building", () => {
    const rig = rigAt(SPOT);
    visit(rig, FORGE);
    run(rig, STILL, 3);
    run(rig, { ...STILL, right: 1 }, 0.5);
    run(rig, STILL, 2);
    const rest = { ...rig.goal };
    visit(rig, MINE);
    run(rig, STILL, 3);
    leave(rig);
    run(rig, STILL, 3);
    near(rig.view.x, rest.x, 1e-3);
    near(rig.view.z, rest.z, 1e-3);
});

test("with less motion the camera jumps there and back", () => {
    const rig = rigAt(SPOT);
    visit(rig, MINE, true);
    assert.deepEqual(rig.view, MINE);
    assert.equal(rig.flight, null);
    leave(rig, true);
    for (const key of ["x", "z", "yaw", "zoom"] as const) near(rig.view[key], SPOT[key]);
});
