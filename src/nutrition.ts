import { foods } from "./coach.ts";
import { date, shift, type Entry, type Log, type Options } from "./model.ts";
export const slots = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;
export type Slot = (typeof slots)[number];
export const nutrients = [
  "calories",
  "protein",
  "carbs",
  "fat",
  "fibre",
] as const;
export type Nutrient = (typeof nutrients)[number];
export type Values = Record<Nutrient, number>;
export type Plate = Record<string, number>;
export type Diet = "All" | "Vegetarian" | "Eggs included";
export type Dish = {
  id: string;
  name: string;
  ta?: string;
  hi?: string;
  serving: string;
  art: number;
  category: string;
  kind: "Veg" | "Egg" | "Meat";
  values: Values;
  recipe?: Plate;
  yield?: number;
};
export type Routine = {
  id: string;
  name: string;
  amount: string;
  time: string;
  weekdays: boolean;
  start: string;
  stock?: number;
  expiry?: string;
};
export type Mark = Pick<Routine, "name" | "amount"> & {
  state: "Taken" | "Skipped";
  time: string;
};
export type Pantry = {
  diet: Diet;
  custom: Dish[];
  stars: string[];
  menu: Record<string, Plate>;
  goals: Partial<Values>;
  routines: Routine[];
};
export const empty: Pantry = {
  diet: "All",
  custom: [],
  stars: [],
  menu: {},
  goals: {},
  routines: [],
};
export function pantry(o: Options): Pantry {
  const item = o.pantry;
  return item &&
    Array.isArray(item.custom) &&
    Array.isArray(item.routines) &&
    Array.isArray(item.stars) &&
    item.menu &&
    item.goals
    ? item
    : empty;
}
export function values(
  calories = 0,
  protein = 0,
  carbs = 0,
  fat = 0,
  fibre = 0,
): Values {
  return { calories, protein, carbs, fat, fibre };
}
// Prepared portions preserve World 17 energy estimates. Other nutrients are
// illustrative recipe estimates and vary with ingredients, oil and serving.
const prepared = [
  [5, 30, 1, 1.4],
  [3, 21, 3.2, 1],
  [5, 16, 3, 4],
  [3.5, 37, 0.4, 0.5],
  [3, 16, 0.6, 2.4],
  [6, 15, 2, 4],
  [6, 45, 7, 3.5],
  [7, 42, 8, 3.5],
  [4, 23, 5, 3],
  [2, 10, 3.5, 1],
  [7, 34, 4, 4],
  [6, 32, 2, 2],
  [7, 40, 3.5, 4.5],
  [7, 0.6, 6.5, 0],
  [10, 2, 12, 0],
  [22, 7, 14, 1],
  [20, 8, 12, 1],
];
const initial = foods.map(
  ([name, serving, kcal, ta, hi], i): Dish => ({
    name,
    serving:
      serving === "2" ? "2 pieces" : serving === "1" ? "1 piece" : serving,
    ta,
    hi,
    id: "f" + i,
    art: i,
    kind: i >= 15 ? "Meat" : i >= 13 ? "Egg" : "Veg",
    category: i >= 13 || i === 5 ? "Protein" : i === 2 ? "Sides" : "Grains",
    values: values(kcal, ...prepared[i]),
  }),
);
// Typical edible 100 g amounts, rounded. Use raw produce unless specified.
const staples: [
  string,
  string,
  string,
  string,
  number,
  number,
  number,
  number,
  number,
][] = [
  ["Banana", "வாழைப்பழம்", "केला", "Fruit", 89, 1.1, 22.8, 0.3, 2.6],
  ["Apple", "ஆப்பிள்", "सेब", "Fruit", 52, 0.3, 13.8, 0.2, 2.4],
  ["Orange", "ஆரஞ்சு", "संतरा", "Fruit", 47, 0.9, 11.8, 0.1, 2.4],
  ["Mango", "மாம்பழம்", "आम", "Fruit", 60, 0.8, 15, 0.4, 1.6],
  ["Watermelon", "தர்பூசணி", "तरबूज", "Fruit", 30, 0.6, 7.6, 0.2, 0.4],
  ["Grapes", "திராட்சை", "अंगूर", "Fruit", 69, 0.7, 18.1, 0.2, 0.9],
  ["Papaya", "பப்பாளி", "पपीता", "Fruit", 43, 0.5, 10.8, 0.3, 1.7],
  ["Whole milk", "பால்", "दूध", "Dairy", 61, 3.2, 4.8, 3.3, 0],
  ["Plain curd", "தயிர்", "दही", "Dairy", 61, 3.5, 4.7, 3.3, 0],
  ["Paneer", "பனீர்", "पनीर", "Dairy", 265, 18.3, 1.2, 20.8, 0],
  [
    "Boiled chickpeas",
    "கொண்டைக்கடலை",
    "चना",
    "Protein",
    164,
    8.9,
    27.4,
    2.6,
    7.6,
  ],
  ["Almonds", "பாதாம்", "बादाम", "Nuts", 579, 21.2, 21.6, 49.9, 12.5],
  ["Peanuts", "நிலக்கடலை", "मूंगफली", "Nuts", 567, 25.8, 16.1, 49.2, 8.5],
  [
    "Baked sweet potato",
    "சர்க்கரைவள்ளி",
    "शकरकंद",
    "Vegetables",
    90,
    2,
    20.7,
    0.2,
    3.3,
  ],
  ["Cucumber", "வெள்ளரிக்காய்", "खीरा", "Vegetables", 15, 0.7, 3.6, 0.1, 0.5],
  ["Boiled rajma", "ராஜ்மா", "राजमा", "Protein", 127, 8.7, 22.8, 0.5, 6.4],
  [
    "Boiled mung beans",
    "பச்சைப் பயறு",
    "मूंग",
    "Protein",
    105,
    7,
    19.2,
    0.4,
    7.6,
  ],
  ["Cooked corn", "மக்காச்சோளம்", "मक्का", "Vegetables", 96, 3.4, 21, 1.5, 2.4],
  ["Carrot", "கேரட்", "गाजर", "Vegetables", 41, 0.9, 9.6, 0.2, 2.8],
  ["Tomato", "தக்காளி", "टमाटर", "Vegetables", 18, 0.9, 3.9, 0.2, 1.2],
  ["Spinach", "பசலைக்கீரை", "पालक", "Vegetables", 23, 2.9, 3.6, 0.4, 2.2],
  ["Green peas", "பட்டாணி", "मटर", "Vegetables", 81, 5.4, 14.5, 0.4, 5.7],
  ["Cauliflower", "காலிஃபிளவர்", "फूलगोभी", "Vegetables", 25, 1.9, 5, 0.3, 2],
  ["White mushrooms", "காளான்", "मशरूम", "Vegetables", 22, 3.1, 3.3, 0.3, 1],
  [
    "Cooked brown rice",
    "பழுப்பு அரிசி",
    "ब्राउन राइस",
    "Grains",
    123,
    2.7,
    25.6,
    1,
    1.6,
  ],
  ["Cooked quinoa", "கினோவா", "किनोआ", "Grains", 120, 4.4, 21.3, 1.9, 2.8],
  ["Oats in water", "ஓட்ஸ்", "ओट्स", "Grains", 71, 2.5, 12, 1.5, 1.7],
  ["Roast chicken breast", "கோழி", "चिकन", "Protein", 165, 31, 0, 3.6, 0],
  ["Cooked salmon", "சால்மன் மீன்", "सैल्मन", "Protein", 206, 22.1, 0, 12.4, 0],
  ["Firm tofu", "டோஃபு", "टोफू", "Protein", 144, 17.3, 2.8, 8.7, 2.3],
  ["Cashews", "முந்திரி", "काजू", "Nuts", 553, 18.2, 30.2, 43.9, 3.3],
];
export const catalogue = initial.concat(
  staples.map(([name, ta, hi, category, ...v], idx): Dish => {
    const art = idx + initial.length;
    return {
      id: "f" + art,
      art,
      name,
      ta,
      hi,
      category,
      kind: art === 44 || art === 45 ? "Meat" : "Veg",
      serving: "100 g",
      values: values(...v),
    };
  }),
);
export const fits = (dish: Dish, diet: Diet) =>
  diet === "All" ||
  dish.kind === "Veg" ||
  (diet === "Eggs included" && dish.kind === "Egg");
export const dayIndex = (day: string) => (date(day).getDay() + 6) % 7;
export const round = (x: number) => Math.round(x * 100) / 100;
export function readObject<T>(raw: unknown): Record<string, T> {
  try {
    const parsed = JSON.parse(String(raw || "{}"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}
export function portions(plate: Plate, items: Dish[]) {
  return items
    .filter((d) => Number.isFinite(plate[d.id]) && plate[d.id] > 0)
    .map((d) => ({ dish: d, count: plate[d.id] }));
}
export function total(plate: Plate, items: Dish[], divide = 1) {
  const out = values();
  for (const { dish, count } of portions(plate, items))
    for (const k of nutrients) out[k] += dish.values[k] * count;
  for (const k of nutrients) out[k] = round(out[k] / divide);
  return out;
}
export function previousPlate(row: Entry, slot: Slot, items: Dish[]): Plate {
  if (row["tray" + slot]) return readObject<number>(row["tray" + slot]);
  const legacy = readObject<number>(row["plate" + slot]);
  return Object.fromEntries(
    items
      .filter((d) => d.id.startsWith("f") && Number.isFinite(legacy[d.name]))
      .map((d) => [d.id, legacy[d.name]]),
  );
}
export function portionText(d: Dish, count: number) {
  return d.serving === "100 g"
    ? round(count * 100) + " g"
    : count + " × " + d.serving;
}
export function plateEntry(
  row: Entry,
  slot: Slot,
  plate: Plate,
  items: Dish[],
): Entry {
  const key = "tray" + slot,
    field = slot.toLowerCase();
  const old = readObject<number>(row[key]),
    before = total(old, items),
    after = total(plate, items);
  const text = (p: Plate) =>
    portions(p, items)
      .map(
        ({ dish, count }) => dish.name + " (" + portionText(dish, count) + ")",
      )
      .join(", ");
  const prior = text(old),
    next = text(plate);
  const note = String(row[field] || "");
  const base =
    prior && note.endsWith(prior)
      ? note.slice(0, -prior.length).replace(/ · $/, "")
      : note;
  const result: Entry = {
    ...row,
    [field]: [base, next].filter(Boolean).join(" · "),
    [key]: next ? JSON.stringify(plate) : "",
  };
  for (const k of nutrients) {
    const amount = round(Number(row[k] ?? 0) - before[k] + after[k]);
    if (amount < 0)
      throw Error(
        "A manual daily total is below this plate. Correct it in Nutrition before changing the plate.",
      );
    const other = slots.some((s) => s !== slot && row["tray" + s]);
    result[k] = !next && !other && !amount ? "" : amount;
  }
  return result;
}
export function marks(row: Entry) {
  return readObject<Mark>(row.suppChecks);
}
export function record(
  row: Entry,
  r: Routine,
  state: Mark["state"] | "Undo",
  time: string,
) {
  const all = marks(row);
  if (state === "Undo") delete all[r.id];
  else if (!all[r.id])
    all[r.id] = { name: r.name, amount: r.amount, state, time };
  return {
    ...row,
    suppChecks: Object.keys(all).length ? JSON.stringify(all) : "",
  };
}
export function due(r: Routine, day: string) {
  return r.start <= day && (!r.weekdays || dayIndex(day) < 5);
}
export function recent(log: Log, today: string, key: Nutrient, offset = 0) {
  const days = Array.from({ length: 7 }, (_, i) =>
    shift(today, i - 6 - offset),
  );
  const nums = days
    .map((d) => log[d]?.[key])
    .filter((n): n is number => typeof n === "number");
  return {
    avg: nums.length
      ? round(nums.reduce((a, b) => a + b, 0) / nums.length)
      : null,
    count: nums.length,
    days,
  };
}
export function prep(menu: Pantry["menu"], items: Dish[]) {
  const out: Plate = {};
  function expand(p: Plate, scale = 1, depth = 0) {
    for (const { dish, count } of portions(p, items)) {
      if (dish.recipe && dish.yield && depth < 5)
        expand(dish.recipe, (count * scale) / dish.yield, depth + 1);
      else out[dish.id] = (out[dish.id] || 0) + count * scale;
    }
  }
  for (const p of Object.values(menu)) expand(p);
  return portions(out, items);
}
// Starter combinations are optional examples. Never auto-log planned food.
export function starterMenu(diet: Diet) {
  const breakfast: Plate[] = [
    { f0: 1, f2: 1 },
    { f6: 1, f25: 1 },
    { f1: 1, f2: 1 },
    { f7: 1, f23: 1 },
    { f12: 1, f17: 1 },
    { f43: 2, f18: 1, f28: 0.2 },
    { f8: 1, f25: 1 },
  ];
  const lunch: Plate[] = [
    { f3: 1, f5: 2, f31: 1 },
    { f4: 2, f32: 1.5, f35: 1 },
    { f41: 1.5, f27: 1, f37: 1 },
    { f10: 1, f25: 1, f31: 1 },
    { f3: 1, f2: 1, f26: 0.8 },
    { f42: 1.5, f33: 1, f36: 1 },
    { f4: 2, f5: 2, f39: 1 },
  ];
  const dinner: Plate[] = [
    { f4: 2, f26: 1, f36: 1 },
    { f3: 1, f2: 1, f38: 1 },
    { f4: 2, f5: 2, f37: 1 },
    { f42: 1, f46: 1, f39: 1 },
    { f8: 1, f27: 1, f31: 1 },
    { f1: 2, f2: 1 },
    { f41: 1.5, f32: 1, f35: 1 },
  ];
  if (diet !== "Vegetarian") {
    breakfast[2] = { f11: 1, f13: 2 };
    dinner[6] = { f14: 1, f4: 2, f31: 1 };
  }
  if (diet === "All") {
    lunch[1] = { f15: 1, f4: 2, f31: 1 };
    dinner[4] = { f45: 1, f41: 1.5, f35: 1 };
  }
  const result: Record<string, Plate> = {};
  for (let i = 0; i < 7; i++) {
    result[i + "Breakfast"] = breakfast[i];
    result[i + "Lunch"] = lunch[i];
    result[i + "Dinner"] = dinner[i];
    result[i + "Snack"] = {
      ["f" + (17 + i)]: 1,
      ["f" + [47, 28, 29][i % 3]]: 0.2,
    };
  }
  return result;
}
