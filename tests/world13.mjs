import assert from "node:assert/strict";
import test from "node:test";
import { readDailyCSV, merged, reconcile, manualOnly } from "../src/sources.ts";
import { totals } from "../supabase/functions/lifesync-connect/health.ts";
import { membership } from "../src/model.ts";
const day = "2026-12-30";
test("strict daily CSV, units, omissions and duplicate dates", () => {
  const text =
    "date,steps,distance,active,sleep,water\n" + day + ",4200,3.52,,7.5,0";
  const data = readDailyCSV(text, day);
  assert.deepEqual(data[day], {
    steps: 4200,
    distance: 3.52,
    sleep: 7.5,
    water: 0,
  });
  for (const s of [
    text + "\n" + day + ",1,2,3,4,5",
    text.replace("4200", "=1+1"),
    text.replace(day, "2026-02-30"),
    text.replace(day, "2027-01-01"),
    text.replace("7.5", "26"),
    text.replace("steps", "pulse"),
  ])
    assert.throws(() => readDailyCSV(s, day));
});
test("manual > Google > CSV, no copy of inherited metrics on unrelated edits", () => {
  const sources = {
    file: { [day]: { steps: 6500, water: 1400, sleep: 8 } },
    google: { [day]: { steps: 9000, active: 30 } },
  };
  const mine = { [day]: { water: 1250 } };
  const display = merged(sources, mine)[day];
  assert.deepEqual(display, { water: 1250, active: 30, sleep: 8, steps: 9000 });
  assert.deepEqual(manualOnly({ ...display, mood: 4 }, mine[day], display), {
    water: 1250,
    mood: 4,
  });
});
test("offline changes merge unrelated writes and surface same-field conflicts", () => {
  const d = { day, before: { water: 1000 }, after: { water: 1250 } };
  assert.deepEqual(reconcile(d, { sleep: 6, water: 1000 }), {
    next: { sleep: 6, water: 1250 },
    conflicts: [],
  });
  assert.deepEqual(reconcile(d, { water: 1500 }).conflicts, ["water"]);
  assert.deepEqual(reconcile(d, { water: 1250 }).conflicts, []);
});
test("Google Health v4 civil range, pagination, unit conversion and partial data", async () => {
  let calls = 0;
  const now = Date.parse("2026-12-29T22:05:00Z");
  const data = await totals("fixture", now, async (url, init) => {
    const body = JSON.parse(init.body);
    calls++;
    assert.equal(init.headers.Authorization, "Bearer fixture");
    assert.deepEqual(body.range.start.date, { year: 2026, month: 12, day: 17 });
    assert.deepEqual(body.range.end.date, { year: 2026, month: 12, day: 31 });
    const point = {
      civilStartTime: {
        date: { year: 2026, month: 12, day: body.pageToken ? 29 : 30 },
      },
    };
    if (url.includes("/steps/"))
      point.steps = { countSum: body.pageToken ? "0" : "4400" };
    if (url.includes("/distance/"))
      point.distance = { millimetersSum: "3450000" };
    if (url.includes("/active-minutes/"))
      point.activeMinutes = {
        activeMinutesRollupByActivityLevel: [
          { activeMinutesSum: "12" },
          { activeMinutesSum: "7" },
        ],
      };
    return Response.json({
      rollupDataPoints: [point],
      nextPageToken: point.steps && !body.pageToken ? "next" : "",
    });
  });
  assert.equal(calls, 4);
  assert.deepEqual(data.rows, {
    [day]: { steps: 4400, distance: 3.45, active: 19 },
    "2026-12-29": { steps: 0 },
  });
  await assert.rejects(
    totals("fixture", now, async () => new Response("", { status: 403 })),
  );
});
test("seven-day launch trial, paid term and free fallback", () => {
  const m = {
    created: 1,
    expires: 10 * 86400000,
    tier: "Plus Annual",
    paused: 0,
  };
  assert.equal(membership(m, 86400000).name, "Trial");
  assert.equal(membership(m, 8 * 86400000).level, 1);
  assert.equal(
    membership({ ...m, tier: "Pro Monthly" }, 8 * 86400000).level,
    2,
  );
  assert.equal(membership(m, 12 * 86400000).name, "Free");
});
test("mobile shortcuts map to supported launch actions", async () => {
  const { readFileSync } = await import("node:fs");
  const manifest = JSON.parse(
    readFileSync("public/manifest.webmanifest", "utf8"),
  );
  assert.equal(manifest.start_url, "/app");
  for (const shortcut of manifest.shortcuts)
    assert.match(
      decodeURIComponent(shortcut.url),
      /^\/app#(quick log|hydration|walk timer|performance)$/,
    );
});
