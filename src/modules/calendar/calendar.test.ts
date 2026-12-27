import { test } from "node:test";
import assert from "node:assert/strict";
import { dateAt, formatTime } from "./calendar.ts";

const DAY = 48;
const MONTH = 30 * DAY;
const YEAR = 12 * MONTH;
/** From the start at 06:00 to the first midnight. */
const TO_MIDNIGHT = 36;

test("the game starts at 06:00 on day 1 of month 1, year 1", () => {
    assert.deepEqual(dateAt(0), { year: 1, month: 1, day: 1, hour: 6, minute: 0 });
});

test("a tick is half an hour", () => {
    assert.equal(formatTime(dateAt(0)), "06:00");
    assert.equal(formatTime(dateAt(1)), "06:30");
    assert.equal(formatTime(dateAt(2)), "07:00");
});

test("the day changes at midnight, not 48 ticks after the start", () => {
    assert.deepEqual(dateAt(TO_MIDNIGHT - 1), { year: 1, month: 1, day: 1, hour: 23, minute: 30 });
    assert.deepEqual(dateAt(TO_MIDNIGHT), { year: 1, month: 1, day: 2, hour: 0, minute: 0 });
});

test("day 30 is the last of a month, and month 12 the last of a year", () => {
    assert.deepEqual(dateAt(MONTH + TO_MIDNIGHT - DAY - 1), { year: 1, month: 1, day: 30, hour: 23, minute: 30 });
    assert.deepEqual(dateAt(MONTH + TO_MIDNIGHT - DAY), { year: 1, month: 2, day: 1, hour: 0, minute: 0 });
    assert.deepEqual(dateAt(YEAR + TO_MIDNIGHT - DAY - 1), { year: 1, month: 12, day: 30, hour: 23, minute: 30 });
    assert.deepEqual(dateAt(YEAR + TO_MIDNIGHT - DAY), { year: 2, month: 1, day: 1, hour: 0, minute: 0 });
});
