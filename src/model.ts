export const version = "61.0.0";
export type Entry = Record<string, number | string>;
export type Log = Record<string, Entry>;
export type Profile = {
  name: string;
  mode: string;
  goals: string[];
  steps: number;
  water: number;
  sleep: number;
  active: number;
  glass: number;
  habits: string[];
  height?: number;
};
export const base: Profile = {
  name: "",
  mode: "Standard",
  goals: ["Movement", "Hydration", "Sleep"],
  steps: 8000,
  water: 2000,
  sleep: 8,
  active: 30,
  glass: 250,
  habits: ["Read", "Stretch", "Time outdoors"],
};
export const choices = [
  "Movement",
  "Hydration",
  "Sleep",
  "Mood",
  "Habits",
  "Nutrition",
  "Screen time",
  "Training",
  "Symptoms",
  "Cycle",
  "Measurements",
  "Journal",
];
export const plans = [
  "Plus Monthly",
  "Plus Annual",
  "Pro Monthly",
  "Pro Annual",
];
export const pad = (v: number) => String(v).padStart(2, "0");
export const iso = (d: Date) =>
  d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const date = (key: string) => new Date(key + "T12:00:00");
export const shift = (key: string, n: number) => {
  let d = date(key);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const nowIST = (t = Date.now()) =>
  new Date(t + 19800000).toISOString().slice(0, 10);
export function fmt(
  k: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) {
  return date(k).toLocaleDateString("en-US", options);
}
export const num = (n: number) => Number(n.toFixed(2)).toLocaleString("en-US");
export function clock(t: number) {
  let m = Math.round(t * 60);
  return Math.floor(m / 60) + "h " + pad(m % 60) + "m";
}
export function validDay(k: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(k) && iso(date(k)) === k;
}
export const metrics: Record<string, [string, string, number]> = {
  steps: ["Steps", "steps", 200000],
  water: ["Water", "ml", 30000],
  sleep: ["Sleep", "h", 24],
  active: ["Active time", "min", 1440],
  mood: ["Mood", "/5", 5],
  energy: ["Energy", "/5", 5],
  stress: ["Stress", "/5", 5],
  quality: ["Sleep quality", "/5", 5],
  screen: ["Screen time", "h", 24],
  weight: ["Weight", "kg", 800],
  distance: ["Distance", "km", 1000],
  calories: ["Food energy", "kcal", 30000],
  protein: ["Protein", "g", 1000],
  carbs: ["Carbohydrate", "g", 5000],
  fat: ["Fat", "g", 3000],
  fibre: ["Fibre", "g", 2000],
  soreness: ["Soreness", "/5", 5],
  recovery: ["Recovery", "/5", 5],
  waist: ["Waist", "cm", 400],
  pulse: ["Pulse", "bpm", 400],
  sys: ["Systolic BP", "mmHg", 400],
  dia: ["Diastolic BP", "mmHg", 300],
  rr: ["Respiratory rate", "breaths/min", 200],
  hb: ["Haemoglobin", "g/dL", 50],
  glucose: ["Glucose", "mg/dL", 2000],
  temp: ["Temperature", "°C", 60],
  oxygen: ["SpO₂", "%", 100],
  coffee: ["Caffeinated drinks", "cups", 60],
  work: ["Work", "h", 24],
  habits: ["Habits done", "habits", 20],
  logged: ["Logged days", "days", 1],
};
export const notes = [
  "trayBreakfast",
  "trayLunch",
  "trayDinner",
  "traySnack",
  "suppChecks",
  "coachSession",
  "plateBreakfast",
  "plateLunch",
  "plateDinner",
  "plateSnack",
  "bed",
  "wake",
  "breakfast",
  "lunch",
  "dinner",
  "snack",
  "digestion",
  "symptoms",
  "cycle",
  "journal",
  "training",
  "medication",
  "pain",
  "pregnancy",
  "mind",
  "exercise",
  "workNote",
  "source",
  "sleepNote",
  "activityNote",
  "measurements",
  "other",
  "moodNote",
  "screenNote",
];
export function tidy(input: Entry): Entry {
  const out: Entry = {};
  for (const [k, v] of Object.entries(input)) {
    if (v === "" || v == null) continue;
    if (k.startsWith("habit:") && k.length <= 46 && v === 1) {
      out[k] = 1;
      continue;
    }
    if (notes.includes(k) && typeof v === "string" && v.length <= 1800) {
      if (v.trim()) out[k] = v.trim();
      continue;
    }
    if (
      Object.hasOwn(metrics, k) &&
      !["habits", "logged"].includes(k) &&
      typeof v === "number" &&
      Number.isFinite(v) &&
      v >= 0 &&
      v <= metrics[k][2] &&
      (!["/5"].includes(metrics[k][1]) || (v >= 1 && Number.isInteger(v)))
    ) {
      out[k] = +v.toFixed(2);
      continue;
    }
    throw new Error("Check the value for " + k);
  }
  if (Object.keys(out).length === 1 && out.source) delete out.source;
  return out;
}
export type Period = "Week" | "Month" | "Year";
export function period(k: string, unit: Period, delta = 0) {
  let d = date(k);
  if (unit === "Week")
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7 * delta);
  else if (unit === "Month") d.setMonth(d.getMonth() + delta, 1);
  else d.setFullYear(d.getFullYear() + delta, 0, 1);
  const start = iso(d);
  if (unit === "Week") d.setDate(d.getDate() + 7);
  else if (unit === "Month") d.setMonth(d.getMonth() + 1);
  else d.setFullYear(d.getFullYear() + 1);
  const end = shift(iso(d), -1);
  const title =
    unit === "Week"
      ? (start.slice(0, 4) !== end.slice(0, 4)
          ? fmt(start, { month: "short", day: "numeric", year: "numeric" })
          : fmt(start)) +
        " – " +
        fmt(end, { month: "short", day: "numeric", year: "numeric" })
      : unit === "Month"
        ? fmt(start, { month: "long", year: "numeric" })
        : start.slice(0, 4);
  return { start, end, title };
}
export const dayCount = (start: string, end: string) =>
  Math.round((+date(end) - +date(start)) / 86400000) + 1;
export function rangeData(log: Log, start: string, end: string) {
  let days = dayCount(start, end),
    vals: Record<string, number[]> = {};
  for (let n = 0; n < days; n++) {
    const row = log[shift(start, n)];
    if (!row || !Object.keys(row).length) continue;
    const normalized = {
      ...row,
      logged: 1,
      habits: Object.keys(row).filter((k) => k.startsWith("habit:")).length,
    };
    for (const [k, v] of Object.entries(normalized))
      if (typeof v === "number" && Object.hasOwn(metrics, k))
        (vals[k] ??= []).push(v);
  }
  function get(k: string, total = false) {
    const a = vals[k];
    return a?.length
      ? a.reduce((s, n) => s + n, 0) / (total || k === "logged" ? 1 : a.length)
      : null;
  }
  return { days, vals, get, coverage: vals.logged?.length || 0 };
}
export function sample(today: string): Log {
  const data: Log = {};
  let seed = 3972;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let n = 1095; n >= 0; n--) {
    let key = shift(today, -n);
    if (n > 7 && rnd() < 0.09) continue;
    const factor = 1 - n / 1095;
    const row: Entry = {
      steps: Math.floor(3100 + factor * 2300 + 5400 * rnd()),
      water: 250 * (3 + Math.round(rnd() * 6 + factor)),
      sleep: +(5.2 + factor + 2.8 * rnd()).toFixed(2),
      active: 10 + Math.round(40 * rnd() + 12 * factor),
      mood: Math.ceil(1.5 + rnd() * 3.4),
      energy: Math.ceil(1 + rnd() * 4),
      screen: +(2 + 4 * rnd()).toFixed(1),
      stress: Math.ceil(4 * rnd()),
      weight: +(72 + 5 * (1 - factor) + rnd()).toFixed(1),
      breakfast: "Idli and sambar",
      plateBreakfast: '{"Idli":1,"Sambar":1}',
      calories: 1570 + ((n * 83) % 551),
      protein: 52 + ((n * 17) % 42),
      carbs: 199 + ((n * 31) % 72),
      fat: 45 + ((n * 11) % 30),
      fibre: 18 + ((n * 5) % 11),
      quality: Math.ceil(1 + rnd() * 4),
    };
    base.habits.forEach((h) => {
      if (rnd() < 0.69) row["habit:" + h] = 1;
    });
    data[key] = row;
  }
  data[today] = {
    steps: 6432,
    water: 1250,
    sleep: 7.5,
    active: 24,
    mood: 4,
    energy: 4,
    "habit:Read": 1,
    breakfast: "Idli (1 × 2 pieces), Sambar (1 × 1 cup)",
    trayBreakfast: '{"f0":1,"f2":1}',
    calories: 260,
    protein: 10,
    carbs: 46,
    fat: 4,
    fibre: 5.4,
    screen: 3.5,
  };
  return data;
}
export type Rank = { alias: string; points: number; me: boolean };
export type Prize = {
  art?: number;
  value_inr?: number;
  month: string;
  title: string;
  detail: string;
  position: number;
  awarded: number;
};
export function parseQuick(text: string) {
  const v: Entry = {};
  const s = text.toLowerCase().replace(/(\d),(?=\d{3}\b)/g, "$1");
  const picks: [string, RegExp, number?][] = [
    ["steps", /(\d+)\s*(?:steps?|அடிகள்)/],
    ["water", /(\d+(?:\.\d+)?)\s*(?:ml|மிலி)/],
    ["water", /(\d+(?:\.\d+)?)\s*(?:litres?|liters?|லிட்டர்|l\b)/, 1000],
    ["sleep", /(?:slept|sleep|தூக்கம்)\s*(?:for )?(\d+(?:\.\d+)?)/],
    [
      "sleep",
      /(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h|மணி நேரம்)\s*(?:of )?(?:sleep|தூக்கம்)/,
    ],
    ["active", /(\d+)\s*(?:minutes?|mins?|நிமிடம்)/],
    ["weight", /(\d+(?:\.\d+)?)\s*kg/],
    ["coffee", /(\d+)\s*(?:cups? of )?coffees?/],
    ["mood", /mood\s*(\d+)/],
  ];
  for (const [k, re, scale = 1] of picks) {
    const m = s.match(re);
    if (m) v[k] = +(Number(m[1].replaceAll(",", "")) * scale).toFixed(2);
  }
  for (const k of [
    "breakfast",
    "lunch",
    "dinner",
    "snack",
    "symptoms",
    "journal",
  ]) {
    let m = text.match(new RegExp(k + "[ :]+([^,;.]+)", "i"));
    if (m) v[k] = m[1].trim();
  }
  return v;
}
export function pattern(log: Log, k: string) {
  const last = Object.keys(log)
    .filter((x) => x >= shift(k, -27) && x <= k)
    .sort();
  const pairs = last
    .filter(
      (x) =>
        typeof log[x].active === "number" && typeof log[x].mood === "number",
    )
    .map((x) => ({
      minutes: Number(log[x].active),
      rating: Number(log[x].mood),
    }));
  if (pairs.length >= 10) {
    const sorted = [...pairs].sort((a, b) => a.minutes - b.minutes);
    const midpoint = sorted[Math.floor(sorted.length / 2)].minutes;
    const lower = sorted.filter((x) => x.minutes < midpoint),
      higher = sorted.filter((x) => x.minutes >= midpoint);
    const avg = (a: typeof pairs) =>
      num(a.reduce((s, x) => s + x.rating, 0) / a.length);
    if (lower.length >= 4 && higher.length >= 4)
      return (
        "In the last four weeks, your average mood was " +
        avg(higher) +
        "/5 on " +
        higher.length +
        " days with at least " +
        midpoint +
        " active minutes and " +
        avg(lower) +
        "/5 on " +
        lower.length +
        " less active days. Other factors can also affect mood."
      );
  }
  const week = rangeData(log, shift(k, -6), k),
    prior = rangeData(log, shift(k, -13), shift(k, -7));
  for (const field of ["sleep", "water", "steps", "active", "screen"]) {
    if (week.vals[field]?.length >= 3 && prior.vals[field]?.length >= 3) {
      const [label, unit] = metrics[field];
      return (
        label +
        " averaged " +
        num(week.get(field)!) +
        " " +
        unit +
        " per recorded day in the past week (" +
        week.vals[field].length +
        " days), compared with " +
        num(prior.get(field)!) +
        " " +
        unit +
        " the week before (" +
        prior.vals[field].length +
        " days)."
      );
    }
  }
  return "";
}

export const accents = ["Violet", "Ocean", "Teal", "Berry", "Sunset", "Indigo"];
export const mailKinds = ["Newsletter", "Weekly", "Monthly", "Annual"] as const;
export type MailKind = (typeof mailKinds)[number];
export type Reminder = {
  routineId?: string;
  label: string;
  time: string;
  enabled: boolean;
  weekdays: boolean;
};
export type AvatarConfig = {
  seed: number;
  skin: string;
  hair: string;
  style: number;
  glasses: boolean;
  background: string;
};
export type Options = {
  pantry?: import("./nutrition").Pantry;
  weekPlan?: string[];
  widgets: string[];
  theme: string;
  color: string;
  avatar: AvatarConfig;
  portrait: boolean;
  illustration: number;
  artwork: Record<string, number>;
  reminders: Reminder[];
  mail: MailKind[];
  compact: boolean;
};
export const defaults: Options = {
  widgets: ["steps", "sleep", "water", "mood"],
  theme: "System",
  color: "Violet",
  avatar: {
    seed: 7,
    skin: "e5a477",
    hair: "352338",
    style: 0,
    glasses: false,
    background: "e9e3ff",
  },
  portrait: true,
  illustration: 51,
  artwork: {},
  reminders: [],
  mail: [],
  compact: false,
};
export const weekMS = 604800000;
export type MemberTier = {
  tier: string;
  expires: number | null;
  created: number;
  paused: number;
  seat?: number;
};
export function membership(m: MemberTier, now = Date.now()) {
  const trialEnd = Number(m.created) + weekMS;
  const manual = !!m.expires && m.expires > now && plans.includes(m.tier);
  const name = m.paused
    ? "Paused"
    : m.seat
      ? manual
        ? m.tier
        : "Pilot"
      : trialEnd > now
        ? "Trial"
        : manual
          ? m.tier
          : "Free";
  const level =
    name.startsWith("Pro ") || ["Trial", "Pilot"].includes(name)
      ? 2
      : name.startsWith("Plus ")
        ? 1
        : 0;
  return {
    name,
    level,
    end: name === "Trial" ? trialEnd : manual ? m.expires : null,
    limit: [1, 3, 8][level],
    days: Math.max(0, Math.ceil((trialEnd - now) / 86400000)),
    upcoming: manual ? m.tier : "",
  };
}
export type Access = ReturnType<typeof membership>;
export const trial = () =>
  membership({
    tier: "Free",
    expires: null,
    created: Date.now(),
    paused: 0,
  });
export const permits = (level: number, k: MailKind) =>
  level >= (k === "Newsletter" ? 0 : k === "Weekly" ? 1 : 2);
export function eligibleOptions(x: Options, access: Access) {
  return {
    ...x,
    reminders: x.reminders.slice(0, access.limit),
    mail: x.mail.filter((m) => permits(access.level, m)),
    color: access.level ? x.color : "Violet",
  };
}
export function recap(log: Log, pr: Profile, k: string, unit: Period) {
  const span = period(k, unit),
    stop = k < span.end ? k : span.end;
  const result = rangeData(log, span.start, stop);
  const goals = (["steps", "water", "active", "sleep"] as const).map((key) => {
    const values = result.vals[key] || [],
      avg = result.get(key),
      goal = pr[key];
    return {
      key,
      label: metrics[key][0],
      unit: metrics[key][1],
      count: values.length,
      met: values.filter((x) => x >= goal).length,
      goal,
      avg,
      pct: avg == null ? 0 : Math.round((100 * avg) / goal),
    };
  });
  return {
    title: span.title,
    days: result.days,
    coverage: result.coverage,
    start: span.start,
    stop,
    goals,
  };
}
export function mailBody(log: Log, p: Profile, k: string, kind: MailKind) {
  if (kind === "Newsletter")
    return "This month in LifeSync\n\nChoose one small habit to repeat this month. Give it an illustration in Settings, add a daily reminder and review your progress on Sundays. Use matched days in Performance to compare unfinished months fairly.";
  const summary = recap(
    log,
    p,
    k,
    kind === "Weekly" ? "Week" : kind === "Monthly" ? "Month" : "Year",
  );
  return [
    summary.title,
    summary.coverage + " of " + summary.days + " days logged.",
    ...summary.goals.map(
      (g) =>
        g.label +
        " — " +
        (g.avg === null
          ? "No entries"
          : num(g.avg) +
            " " +
            g.unit +
            " per recorded day, " +
            g.pct +
            "% of your " +
            g.goal +
            " " +
            g.unit +
            " target. Goal reached on " +
            g.met +
            " of " +
            g.count +
            " recorded days."),
    ),
    "Only recorded days count towards averages.",
  ].join("\n\n");
}
