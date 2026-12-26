import { test } from "node:test";
import assert from "node:assert/strict";
import { stats, defaults, form, group } from "../src/model.ts";
import { Tracker } from "../src/tracking.ts";
const data = {
  ...form,
  ...defaults,
  load: "5",
  mass: "80",
  distance: "6",
  events: [1, 2, 5, 5.1, 30],
};
test("Events on interval boundaries are counted once. Work and power use the calibrated load.", () => {
  const s = stats(data);
  assert.deepEqual(
    s.rows.map((r) => r.count),
    [3, 1, 0, 0, 0, 1],
  );
  assert.equal(s.avg, 10);
  assert.equal(s.peak, 36);
  assert.equal(s.fi, 100);
  assert.equal(s.work, 1471.5);
  assert.equal(s.meanW, 49.05);
  assert.equal(stats({ ...data, distance: "" }).maxW, null);
  assert.equal(stats({ ...data, mass: "" }).relMean, null);
});
test("Partial interval and sample SD", () => {
  assert.equal(stats({ ...data, duration: 7, events: [6] }).rows[1].rpm, 30);
  const row = group([data, { ...data, events: [4, 6, 10] }])[0];
  assert.equal(row[3], 4);
  assert.equal(row[4], Math.sqrt(2));
});
function run(turns, occluded = false) {
  const tracker = new Tracker({
    center: { x: 60, y: 60 },
    marker: { x: 100, y: 60 },
    hue: 0,
  });
  const data = new Uint8ClampedArray(120 * 120 * 4);
  for (let i = 0; i <= 180; i++) {
    const a = (i * turns * 2 * Math.PI) / 180;
    const x = Math.round(60 + 40 * Math.cos(a)),
      y = Math.round(60 + 40 * Math.sin(a));
    data.fill(0);
    if (!occluded || i < 30 || i > 55)
      for (let u = x - 3; u <= x + 3; u++)
        for (let v = y - 3; v <= y + 3; v++) data[(v * 120 + u) * 4] = 255;
    tracker.process({ data, width: 120, height: 120 }, i / 30);
  }
  return tracker;
}
for (const turns of [0, 0.75, -10, 10, 12.4])
  test("Angular tracking for " + turns + " turns", () => {
    const r = run(turns);
    assert.equal(r.events.length, Math.floor(Math.abs(turns)));
    assert.equal(r.issues.length, 0);
  });
test("Occlusion raises a review flag and does not fabricate revolutions", () => {
  const r = run(10, true);
  assert.ok(r.issues.length > 0);
  assert.ok(r.events.length < 10);
});
