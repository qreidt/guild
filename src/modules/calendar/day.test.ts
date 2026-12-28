import { test } from "node:test";
import assert from "node:assert/strict";
import { hourAt, isNight, isOpen, isTimeToGoHome, ticksUntilMorning } from "./day.ts";

/** The first tick at this hour. Tick 0 is 06:00. */
const at = (hour: number): number => ((hour - 6 + 24) % 24) * 2;
const DAY = 48;

test("the hour counts the half hours too", () => {
    assert.equal(hourAt(0), 6);
    assert.equal(hourAt(1), 6.5);
    assert.equal(hourAt(at(0)), 0);
    assert.equal(hourAt(at(5.5) + 3 * DAY), 5.5);
});

test("it is night from 19:30 to 05:30, also across midnight", () => {
    for (const hour of [19.5, 23.5, 0, 5]) assert.equal(isNight(at(hour)), true, `${hour}`);
    for (const hour of [5.5, 6, 12, 19]) assert.equal(isNight(at(hour)), false, `${hour}`);
});

test("buildings work from 06:00 to 18:00, so the game starts with everyone at work", () => {
    for (const hour of [6, 12, 17.5]) assert.equal(isOpen(at(hour)), true, `${hour}`);
    for (const hour of [18, 19.5, 0, 5.5]) assert.equal(isOpen(at(hour)), false, `${hour}`);
    assert.equal(isOpen(0), true);
});

test("adventurers turn back from 17:30, and all through the night", () => {
    for (const hour of [17.5, 19.5, 0, 5]) assert.equal(isTimeToGoHome(at(hour)), true, `${hour}`);
    for (const hour of [5.5, 12, 17]) assert.equal(isTimeToGoHome(at(hour)), false, `${hour}`);
});

test("everyone gets up at 05:30, whenever they went to bed", () => {
    assert.equal(ticksUntilMorning(at(19.5)), 20);
    assert.equal(ticksUntilMorning(at(22)), 15);
    assert.equal(ticksUntilMorning(at(5)), 1);
    assert.equal(ticksUntilMorning(at(5.5)), 0);
});
