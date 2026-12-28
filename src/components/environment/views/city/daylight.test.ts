import { test } from "node:test";
import assert from "node:assert/strict";
import { SPEEDS } from "../../../../game/controllers/GameController.ts";
import { createSky, follow, lightAt, moveSky, STILL_HOUR, workFire, type Clock } from "./daylight.ts";
import { cross, dot, unit } from "./kit/kit.ts";

const HOURS = Array.from({ length: 24 * 60 + 1 }, (_, minute) => minute / 60);

test("there is light at every minute of the day, and midnight joins", () => {
    for (const hour of HOURS) {
        const light = lightAt(hour);
        for (const v of Object.values(light).flat()) assert.ok(Number.isFinite(v), `no light at ${hour}`);
        assert.ok(Math.abs(Math.hypot(...light.toSun) - 1) < 1e-9);
        assert.ok(light.toSun[1] > 0, `the sun is under the ground at ${hour}`);
        assert.ok(light.lamps >= 0 && light.lamps <= 1);
    }
    assert.deepEqual(lightAt(0), lightAt(24));
});

test("the lamps are lit at night and off by day", () => {
    assert.equal(lightAt(0).lamps, 1);
    assert.equal(lightAt(12).lamps, 0);
});

test("the sun swaps for the moon only where neither shines", () => {
    let swaps = 0;
    for (let i = 1; i < HOURS.length; i++) {
        const [a, b] = [lightAt(HOURS[i - 1]), lightAt(HOURS[i])];
        if (dot(a.toSun, b.toSun) > 0.999) continue;
        swaps++;
        assert.ok(Math.min(a.sunStrength, b.sunStrength) < 0.05, `the shadows jump at ${HOURS[i]}`);
    }
    assert.equal(swaps, 2);
});

test("the sun and the moon cross the sky on the same line, each at a steady speed", () => {
    const top = lightAt(STILL_HOUR).toSun;
    const side = unit(cross(lightAt(6).toSun, top));
    const turn = (hour: number): number => Math.acos(dot(lightAt(hour).toSun, lightAt(hour + 0.25).toSun));
    for (const hour of HOURS) {
        const { toSun } = lightAt(hour);
        assert.ok(Math.abs(dot(toSun, side)) < 1e-9, `the light leaves its line at ${hour}`);
        assert.ok(toSun[1] <= top[1] + 1e-9, `the light is higher at ${hour} than in the middle of the day`);
    }
    for (let hour = 5; hour < 20; hour += 0.25) assert.ok(Math.abs(turn(hour) - turn(12)) < 1e-6, `the sun changes speed at ${hour}`);
    for (let hour = 20.25; hour < 28.75; hour += 0.25) assert.ok(Math.abs(turn(hour % 24) - turn(1)) < 1e-6, `the moon changes speed at ${hour % 24}`);
    // West is +z (`town-layout.ts`). Morning and evening are alike.
    const west = (hour: number): number => lightAt(hour).toSun[2];
    for (const hours of [0, 1, 4, 7]) assert.ok(Math.abs(west(STILL_HOUR - hours) + west(STILL_HOUR + hours)) < 1e-9);
    assert.ok(west(5.5) < -0.9 && west(19.5) > 0.9);
    assert.ok(west(20.5) < -0.9 && west(4.5) > 0.9);
});

test("one frame at the highest speed never changes the light much", () => {
    const FRAME = 1000 / 60;
    const clock: Clock = { tick: 0, running: true, tick_ms: 1000 / Math.max(...SPEEDS) };
    const sky = createSky();
    moveSky(sky, clock, 0, false);

    const noon = lightAt(12);
    for (let ms = 0; ms < 48 * clock.tick_ms; ms += FRAME) {
        const before = sky.light;
        clock.tick = Math.floor(ms / clock.tick_ms);
        moveSky(sky, clock, FRAME, false);
        assert.ok(Math.abs(sky.light.sunStrength - before.sunStrength) < noon.sunStrength * 0.12, `a jump at ${sky.hour}`);
        assert.ok(Math.abs(sky.light.skyStrength - before.skyStrength) < noon.skyStrength * 0.12, `a jump at ${sky.hour}`);
    }
});

test("the sky moves between ticks, but never past the next one", () => {
    const clock: Clock = { tick: 10, running: true, tick_ms: 1000 };
    assert.equal(follow(10, clock, 250), 10.25);
    assert.equal(follow(10.9, clock, 5000), 11);
});

test("the sky holds while the game is paused, also when the speed changes", () => {
    assert.equal(follow(10.4, { tick: 10, running: false, tick_ms: 1000 }, 5000), 10.4);
    assert.equal(follow(10.4, { tick: 10, running: false, tick_ms: 80 }, 5000), 10.4);
});

test("a sky that is a little behind catches up without a jump", () => {
    const clock: Clock = { tick: 11, running: true, tick_ms: 1000 };
    assert.equal(follow(10.9, clock, 20), 10.93);
});

test("a sky that is far off starts again from the clock", () => {
    assert.equal(follow(10, { tick: 90, running: true, tick_ms: 1000 }, 16), 90);
    assert.equal(follow(90, { tick: 0, running: true, tick_ms: 1000 }, 16), 0);
});

test("with less motion it stays day", () => {
    const sky = createSky();
    moveSky(sky, { tick: 32, running: true, tick_ms: 1000 }, 16, true);
    assert.equal(sky.hour, STILL_HOUR);
    assert.equal(sky.light.lamps, 0);
});

test("the workshop fires burn while the buildings are open", () => {
    for (const hour of [6.5, 12, 18]) assert.equal(workFire(hour), 1);
    for (const hour of [0, 6, 18.5, 22]) assert.equal(workFire(hour), 0);
});
