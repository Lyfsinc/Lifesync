import type { Entry, Log } from "./model";
export type Imports = { google?: Log; file?: Log };
export function merged(sources: Imports, manual: Log) {
  const combined: Log = {};
  for (const source of [sources.file, sources.google, manual]) {
    if (source)
      for (const [day, data] of Object.entries(source))
        combined[day] = { ...combined[day], ...data };
  }
  return combined;
}
export function manualOnly(data: Entry, manual: Entry, display: Entry) {
  const next = { ...data };
  for (const [k, v] of Object.entries(display))
    if (!Object.hasOwn(manual, k) && v === data[k]) delete next[k];
  return next;
}
export function readDailyCSV(content: string, today: string) {
  const [head, ...lines] = content
    .trim()
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/);
  const columns = head.split(",").map((k) => k.trim().toLowerCase());
  const limits: Record<string, number> = {
    steps: 200000,
    distance: 1000,
    active: 1440,
    sleep: 24,
    water: 30000,
  };
  if (
    columns[0] !== "date" ||
    columns.length < 2 ||
    new Set(columns).size !== columns.length ||
    columns.slice(1).some((k) => !Object.hasOwn(limits, k))
  )
    throw Error("Use the template headers. Date must come first.");
  if (lines.length < 1 || lines.length > 366)
    throw Error("Import between 1 and 366 days at a time.");
  const out: Log = {};
  lines.forEach((line, i) => {
    const [day, ...cells] = line.split(",").map((c) => c.trim());
    const bad = () => {
      throw Error(
        "Check line " +
          (i + 2) +
          ". Use one row per date and positive totals or zero.",
      );
    };
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !Number.isFinite(Date.parse(day)) ||
      new Date(day).toISOString().slice(0, 10) !== day ||
      day < "1900-01-01" ||
      day > today ||
      out[day] ||
      cells.length !== columns.length - 1
    )
      bad();
    const row: Entry = {};
    cells.forEach((cell, n) => {
      if (!cell) return;
      const k = columns[n + 1];
      if (
        !/^\d+(\.\d{1,2})?$/.test(cell) ||
        +cell > limits[k] ||
        (k === "steps" && !Number.isInteger(+cell))
      )
        bad();
      row[k] = +cell;
    });
    if (!Object.keys(row).length) bad();
    out[day] = row;
  });
  return out;
}
export type Draft = { day: string; before: Entry; after: Entry };
export function reconcile(d: Draft, latest: Entry) {
  const next = { ...latest },
    conflicts: string[] = [];
  for (const k of new Set([
    ...Object.keys(d.before),
    ...Object.keys(d.after),
  ])) {
    if (d.before[k] === d.after[k]) continue;
    if (latest[k] !== d.before[k] && latest[k] !== d.after[k])
      conflicts.push(k);
    if (Object.hasOwn(d.after, k)) next[k] = d.after[k];
    else delete next[k];
  }
  // Meal text, plate quantities and daily nutrients are one editable record.
  // Choosing either version must never pair a plate with the other version's totals.
  const linked = [
    "calories",
    "protein",
    "carbs",
    "fat",
    "fibre",
    "breakfast",
    "lunch",
    "dinner",
    "snack",
    "trayBreakfast",
    "trayLunch",
    "trayDinner",
    "traySnack",
  ];
  if (
    linked.some((k) => d.before[k] !== d.after[k]) &&
    linked.some((k) => latest[k] !== d.before[k]) &&
    linked.some((k) => latest[k] !== d.after[k])
  ) {
    for (const k of linked) {
      if (latest[k] === d.after[k]) continue;
      if (!conflicts.includes(k)) conflicts.push(k);
      if (Object.hasOwn(d.after, k)) next[k] = d.after[k];
      else delete next[k];
    }
  }
  return { next, conflicts };
}
