import test from "node:test";
import assert from "node:assert/strict";
import {
  catalogue as items,
  total,
  pantry,
  plateEntry,
  record,
  marks,
  due,
  prep,
  previousPlate,
  recent,
  fits,
  starterMenu,
  portions,
} from "../src/nutrition.ts";
import { tidy, rangeData, defaults } from "../src/model.ts";
import { reconcile } from "../src/sources.ts";
const day = "2026-12-30";
test("48 distinct illustrations cover the food catalogue and all portions have values", () => {
  assert.equal(items.length, 48);
  assert.equal(new Set(items.map((d) => d.art)).size, 48);
  for (const d of items) {
    assert.ok(d.ta && d.hi && d.serving);
    assert.ok(
      Object.values(d.values).every((x) => Number.isFinite(x) && x >= 0),
    );
  }
  assert.equal(total({ f0: 0.5, f2: 1 }, items).calories, 185);
  assert.equal(total({ f17: 1.5 }, items).calories, 133.5);
  assert.deepEqual(pantry(defaults).custom, []);
});
test("each starter menu fills 28 slots with only compatible dishes", () => {
  for (const diet of ["Vegetarian", "Eggs included", "All"]) {
    const m = starterMenu(diet);
    assert.equal(Object.keys(m).length, 28);
    for (const a of Object.values(m)) {
      assert.ok(Object.keys(a).length >= 2);
      assert.equal(portions(a, items).length, Object.keys(a).length);
      assert.ok(portions(a, items).every((x) => fits(x.dish, diet)));
    }
  }
  assert.equal(fits(items[13], "Eggs included"), true);
  assert.equal(fits(items[15], "Eggs included"), false);
});
test("plate replacement, removal, partial manual nutrition and World 16 records", () => {
  const base = {
    water: 200,
    breakfast: "Coffee",
    calories: 45,
    protein: 3,
    plateBreakfast: '{"Dosa":1}',
  };
  assert.deepEqual(previousPlate(base, "Breakfast", items), { f1: 1 });
  const add = (r, s, p) => tidy(plateEntry(r, s, p, items));
  let row = add(base, "Breakfast", { f0: 0.5 });
  assert.equal(row.calories, 120);
  row = add(row, "Breakfast", { f0: 1 });
  assert.equal(row.calories, 195);
  row = add(row, "Lunch", { f3: 1, f5: 1 });
  assert.equal(row.calories, 465);
  assert.equal(row.protein, 17.5);
  assert.equal(rangeData({ [day]: row }, day, day).get("carbs"), 82);
  row = add(row, "Lunch", {});
  assert.equal(row.calories, 195);
  assert.deepEqual(add(row, "Breakfast", {}), base);
});
test("recurring meal prep expands a batch once per planned serving", () => {
  const recipe = {
    ...items[0],
    id: "test",
    recipe: { f17: 2, f25: 2 },
    yield: 4,
  };
  const rows = prep(
    { "0Breakfast": { test: 1 }, "1Snack": { test: 2, f17: 0.5 } },
    [recipe, ...items],
  );
  assert.equal(rows.find((x) => x.dish.id === "f17").count, 2);
  assert.equal(rows.find((x) => x.dish.id === "f25").count, 1.5);
});
test("a supplement is recorded once, can be undone and respects weekdays", () => {
  const s = {
    name: "Test",
    id: "a",
    amount: "1 unit",
    start: day,
    weekdays: true,
  };
  assert.equal(due(s, day), true);
  assert.equal(due(s, "2026-12-29"), false);
  assert.equal(due(s, "2027-01-02"), false);
  const first = tidy(record({ water: 500 }, s, "Taken", "17:00"));
  assert.deepEqual(record(first, s, "Skipped", "17:05"), first);
  assert.equal(marks(first).a.amount, "1 unit");
  assert.deepEqual(tidy(record(first, s, "Undo", "")), { water: 500 });
});
test("nutrition conflicts keep each plate and totals together while merging unrelated edits", () => {
  const a = tidy(plateEntry({}, "Breakfast", { f0: 1 }, items)),
    b = tidy(plateEntry({}, "Lunch", { f3: 1 }, items));
  const decision = reconcile({ day, before: {}, after: a }, { ...b, sleep: 7 });
  assert.ok(
    decision.conflicts.includes("trayLunch") &&
      decision.conflicts.includes("trayBreakfast"),
  );
  assert.deepEqual(decision.next, { ...a, sleep: 7 });
  assert.equal(recent({ [day]: { fibre: 0 } }, day, "fibre").avg, 0);
  assert.equal(recent({}, day, "fibre").avg, null);
});
