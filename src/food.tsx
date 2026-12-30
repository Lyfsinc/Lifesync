import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  ChartColumn,
  Heart,
  Plus,
  Minus,
  Search,
  Check,
  SlidersHorizontal,
  ChevronRight,
  ShoppingBasket,
  Printer,
  Trash2,
  ArrowRight,
  Utensils,
  CalendarCheck,
  Pill,
  Clock3,
  Edit3,
} from "lucide-react";
import {
  type Entry,
  type Log,
  type Options,
  metrics,
  date,
  fmt,
  shift,
  num,
  period,
} from "./model";
import {
  catalogue,
  starterMenu,
  dayIndex,
  fits,
  marks,
  nutrients,
  pantry,
  plateEntry,
  portions,
  portionText,
  prep,
  previousPlate,
  readObject,
  recent,
  round,
  slots,
  total,
  values,
  due,
  record,
  type Routine,
  type Pantry,
  type Plate,
  type Slot,
  type Values,
  type Dish,
  type Nutrient,
  type Diet,
} from "./nutrition";
import { Modal } from "./modal";
import { useLang } from "./lang";
import { Sticker } from "./sticker";
import { download } from "./compare";
export const foodRoutes = [
  "meals",
  "weekly-plan",
  "supplements",
  "nutrition-trends",
];
const panes = ["Food diary", "Weekly plan", "Supplements", "Trends"];
const labels = ["Energy", "Protein", "Carbs", "Fat", "Fibre"];
const kind: Diet[] = ["All", "Vegetarian", "Eggs included"];
const weeks = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const unique = () => crypto.randomUUID().slice(0, 12);
const grams = (dish: Dish) => dish.serving === "100 g";
function FoodArt({ n }: { n: number }) {
  const p = n % 16;
  return (
    <span
      className="foodArt"
      aria-hidden
      style={{
        backgroundImage: "url(/food" + Math.floor(n / 16) + ".webp)",
        backgroundPosition:
          ((p % 4) * 100) / 3 + "% " + (Math.floor(p / 4) * 100) / 3 + "%",
      }}
    />
  );
}
type Props = {
  day: string;
  today: string;
  changeDay: (d: string) => void;
  log: Log;
  settings: Options;
  update: (o: Options) => Promise<void>;
  save: (d: Entry) => Promise<boolean>;
  busy: boolean;
  initial: number;
  manual: () => void;
};
type Change = (
  patch: Partial<Pantry>,
  reminders?: Options["reminders"],
) => Promise<boolean>;
export function FoodSummary({
  settings,
  row,
  day,
  open,
}: {
  settings: Options;
  row: Entry;
  day: string;
  open: (n: number) => void;
}) {
  const { t } = useLang(),
    p = pantry(settings);
  const scheduled = p.routines.filter((s) => due(s, day)),
    done = scheduled.filter((r) => marks(row)[r.id]?.state === "Taken").length;
  const planned = slots.filter((s) => p.menu[dayIndex(day) + s]).length;
  return (
    <section className="card stack summary17">
      <button className="row" onClick={() => open(0)}>
        <FoodArt n={0} />
        <span>
          <b>{t("Food diary")}</b>
          <small>
            {row.calories != null ? row.calories + " kcal" : t("Log a meal")}
            {row.protein != null
              ? " · " + row.protein + " g " + t("Protein")
              : ""}
          </small>
        </span>
        <ChevronRight size={18} />
      </button>
      <button className="row" onClick={() => open(1)}>
        <FoodArt n={20} />
        <span>
          <b>{t("Weekly plan")}</b>
          <small>
            {planned} {t("meals planned today")}
          </small>
        </span>
        <ChevronRight size={18} />
      </button>
      <button className="row" onClick={() => open(2)}>
        <span className="vitamin">
          <Pill size={24} />
        </span>
        <span>
          <b>{t("Supplements")}</b>
          <small>
            {scheduled.length
              ? done + " / " + scheduled.length + " " + t("Taken")
              : t("Set up routine")}
          </small>
        </span>
        <ChevronRight size={18} />
      </button>
    </section>
  );
}
export function FoodHub({
  today,
  day,
  changeDay,
  log,
  save,
  settings,
  update,
  busy,
  initial,
  manual,
}: Props) {
  const { t } = useLang(),
    p = pantry(settings),
    row = log[day] || {};
  const [tab, show] = useState(initial),
    [pending, setPending] = useState(false),
    [error, fail] = useState(""),
    [preferences, options] = useState(false);
  const items = useMemo(() => [...catalogue, ...p.custom], [p.custom]);
  useEffect(() => show(initial), [initial]);
  const change: Change = async (patch, reminders = settings.reminders) => {
    if (pending) return false;
    setPending(true);
    fail("");
    try {
      const next = { ...settings, pantry: { ...p, ...patch }, reminders };
      if (new Blob([JSON.stringify(next)]).size > 110000)
        throw Error(
          "This collection is full. Remove a saved item before adding another.",
        );
      await update(next);
      return true;
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not save changes.");
      return false;
    } finally {
      setPending(false);
    }
  };
  const locked = pending || busy;
  const names = [
    t("Food diary"),
    t("Plan your week"),
    t("Supplements"),
    t("Nutrition trends"),
  ];
  return (
    <div className="nutrition17 stack">
      <section className={"paint17 foodBanner" + tab}>
        <div>
          <b>
            {t("Nutrition")} · {tab === 1 ? t("Weekly plan") : fmt(day)}
          </b>
          <h1>{names[tab]}</h1>
          <p>
            {
              [
                t("Find a dish, adjust the portion and save your plate."),
                t("Build a repeating menu and a weekly prep list."),
                t("Keep a private record of your routine."),
                t("Review your last seven days of food entries."),
              ][tab]
            }
          </p>
        </div>
      </section>
      <div className="nav17">
        {panes.map((s, i) => {
          const Icon = [Utensils, CalendarDays, Pill, ChartColumn][i];
          return (
            <button
              key={s}
              aria-pressed={i === tab}
              disabled={locked}
              onClick={() => {
                if (tab === i) return;
                if (
                  document.querySelector("[data-unsaved-plate=true]") &&
                  !confirm("Discard this unsaved plate?")
                )
                  return;
                show(i);
                location.hash = foodRoutes[i];
                fail("");
              }}
            >
              <Icon size={18} />
              {t(s)}
            </button>
          );
        })}
      </div>
      <div className="flex17 spread17">
        {tab !== 1 ? (
          <label className="date17">
            <CalendarDays size={18} />
            <input
              type="date"
              aria-label="Diary date"
              disabled={locked}
              value={day}
              min="1900-01-01"
              max={today}
              onChange={(e) => {
                if (
                  !document.querySelector("[data-unsaved-plate=true]") ||
                  confirm("Discard this unsaved plate?")
                )
                  changeDay(e.target.value);
              }}
            />
            {day !== today && (
              <button
                type="button"
                className="link"
                onClick={() => changeDay(today)}
              >
                {t("Today")}
              </button>
            )}
          </label>
        ) : (
          <b>{t("Repeats every week")}</b>
        )}
        {tab !== 2 && (
          <button
            className="pill"
            disabled={locked}
            onClick={() => options(true)}
          >
            <SlidersHorizontal size={17} />
            {t("Diet & targets")}
          </button>
        )}
      </div>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {tab < 2 ? (
        <Kitchen
          key={day + ":" + tab}
          {...{ items, p, day, row, log, save, change, manual }}
          busy={locked}
          plan={tab === 1}
        />
      ) : tab === 2 ? (
        <Supplements
          key={day}
          {...{ today, day, row, log, p, settings, save, change }}
          busy={locked}
        />
      ) : (
        <Trends day={day} log={log} p={p} />
      )}
      {preferences && (
        <Modal title={t("Diet & targets")} close={() => options(false)}>
          <form
            className="stack form17"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const goals = Object.fromEntries(
                nutrients
                  .filter((k) => form.get(k))
                  .map((k) => [k, Number(form.get(k))]),
              );
              if (await change({ diet: form.get("diet") as Diet, goals }))
                options(false);
            }}
          >
            <label>
              {t("Food preference")}
              <select name="diet" defaultValue={p.diet}>
                {kind.map((k) => (
                  <option value={k} key={k}>
                    {t(k)}
                  </option>
                ))}
              </select>
            </label>
            <p>
              Vegetarian includes dairy. Eggs included also allows eggs. Food
              preferences filter suggestions. Check ingredients and allergens
              separately.
            </p>
            <b>
              {t("Daily targets")} · {t("Optional")}
            </b>
            <small>
              Enter your own targets or leave them blank. No automatic calorie
              limits.
            </small>
            <div className="numbers17">
              {nutrients.map((k, i) => (
                <label key={k}>
                  {t(labels[i])} ({metrics[k][1]})
                  <input
                    name={k}
                    type="number"
                    min=".01"
                    step=".01"
                    max={metrics[k][2]}
                    defaultValue={p.goals[k]}
                  />
                </label>
              ))}
            </div>
            {error && <small role="alert">{error}</small>}
            <button disabled={locked} className="btn">
              {t("Save")}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
function Totals({
  v,
  goals = {},
}: {
  v: Partial<Values>;
  goals?: Partial<Values>;
}) {
  const { t } = useLang();
  return (
    <div className="totals17">
      {nutrients.map((k, i) => (
        <article key={k}>
          <small>{t(labels[i])}</small>
          <strong>
            {v[k] != null ? num(v[k]) : "—"} <small>{metrics[k][1]}</small>
          </strong>
          {goals[k] && (
            <>
              <progress max={goals[k]} value={Math.min(v[k] || 0, goals[k]!)} />
              <small>
                {t("Target")} {goals[k]}
              </small>
            </>
          )}
        </article>
      ))}
    </div>
  );
}
type KitchenProps = Pick<Props, "day" | "log" | "save" | "busy" | "manual"> & {
  items: Dish[];
  p: Pantry;
  plan: boolean;
  row: Entry;
  change: Change;
};
function Kitchen({
  items,
  p,
  plan,
  day,
  row,
  log,
  save,
  busy,
  change,
  manual,
}: KitchenProps) {
  const { t, lang } = useLang();
  const [slot, choose] = useState<Slot>("Breakfast"),
    [weekday, select] = useState(dayIndex(day)),
    [q, search] = useState(""),
    [filter, filterBy] = useState("All"),
    [edit, setEdit] = useState<Plate | null>(null),
    [dialog, open] = useState(""),
    [error, fail] = useState(""),
    [saved, notice] = useState(""),
    [peek, view] = useState<Dish>();
  const key = weekday + slot,
    menu = p.menu[key] || {},
    base = plan ? menu : readObject<number>(row["tray" + slot]);
  const plate = edit ?? base,
    list = portions(plate, items),
    totals = total(plate, items);
  const label = (d: Dish) => t(d.name, d.ta, d.hi);
  const setPlate = (value: Plate) => {
    setEdit(value);
    fail("");
    notice("");
  };
  const adjust = (dish: Dish, count: number) => {
    const next = { ...plate };
    if (count <= 0) delete next[dish.id];
    else next[dish.id] = round(Math.min(30, count));
    setPlate(next);
  };
  const allowed = (a: Plate) =>
    portions(a, items).every((x) => fits(x.dish, p.diet));
  const canChange = () => !edit || confirm("Discard this unsaved plate?");
  const last = Object.keys(log)
    .filter((d) => d < day && (log[d]["tray" + slot] || log[d]["plate" + slot]))
    .sort()
    .at(-1);
  const prior = last ? previousPlate(log[last], slot, items) : {};
  const options = [
    "All",
    "Favourites",
    "My foods",
    "Grains",
    "Protein",
    "Fruit",
    "Vegetables",
    "Dairy",
    "Nuts",
    "Sides",
  ];
  const match = items.filter(
    (d) =>
      fits(d, p.diet) &&
      (filter === "All" ||
        (filter === "Favourites"
          ? p.stars.includes(d.id)
          : d.category === filter)) &&
      [d.name, d.ta, d.hi].some((s) =>
        s?.toLowerCase().includes(q.trim().toLowerCase()),
      ),
  );
  const plannedDay = slots.reduce((a, s) => {
    const sum = total(p.menu[weekday + s] || {}, items);
    for (const k of nutrients) a[k] = round(a[k] + sum[k]);
    return a;
  }, values());
  async function commit() {
    if (!edit || busy) return;
    if (!allowed(plate) && list.length)
      return fail(
        "Remove dishes outside your current food preference or change the filter in Diet & targets.",
      );
    try {
      if (plan) {
        const menu = { ...p.menu };
        if (list.length) menu[key] = plate;
        else delete menu[key];
        if (!(await change({ menu }))) return;
      } else if (!(await save(plateEntry(row, slot, plate, items)))) return;
      setEdit(null);
      search("");
      fail("");
      notice(t("Saved") + " · " + t(slot));
    } catch (e) {
      fail((e as Error).message);
    }
  }
  function replace(a: Plate) {
    if (canChange()) setPlate({ ...a });
  }
  const sum = plan
    ? plannedDay
    : Object.fromEntries(nutrients.map((k) => [k, row[k]]));
  const selectSlot = (s: Slot) => {
    if (s !== slot && canChange()) {
      choose(s);
      setEdit(null);
      notice("");
      fail("");
    }
  };
  const restrictions = list.some((x) => !fits(x.dish, p.diet));
  return (
    <>
      {plan && (
        <section className="card stack menu17">
          <div className="flex17 spread17">
            <h2>{t("Weekly plan")}</h2>
            <button className="pill" onClick={() => open("prep")}>
              <ShoppingBasket size={18} />
              {t("Prep list")}
            </button>
          </div>
          <div className="flex17">
            <button
              className="btn second"
              disabled={busy || !!edit || Object.keys(p.menu).length === 28}
              onClick={() => open("starter")}
            >
              {t("Fill week", "வாரத்தை நிரப்பு", "सप्ताह भरें")}
            </button>
            <button
              className="link"
              disabled={busy || !!edit || !Object.keys(p.menu).length}
              onClick={async () => {
                if (
                  confirm(
                    "Clear all planned meals? Saved diary entries will stay unchanged.",
                  )
                )
                  await change({ menu: {} });
              }}
            >
              {t("Clear plan", "திட்டத்தை அழி", "योजना हटाएँ")}
            </button>
          </div>
          <div className="days17">
            {weeks.map((w, i) => (
              <button
                aria-pressed={weekday === i}
                key={w}
                onClick={() => {
                  if (i !== weekday && canChange()) {
                    setEdit(null);
                    select(i);
                    notice("");
                    fail("");
                  }
                }}
              >
                <b>
                  {date(shift(period(day, "Week").start, i)).toLocaleDateString(
                    lang,
                    { weekday: "short" },
                  )}
                </b>
                <small>{slots.filter((s) => p.menu[i + s]).length}/4</small>
              </button>
            ))}
          </div>
          <div className="flex17 spread17">
            <small>
              {t("Planned totals")} · {weeks[weekday]}
            </small>
            <button
              className="link"
              disabled={
                busy ||
                !!edit ||
                !slots.some((s) => p.menu[((weekday + 6) % 7) + s])
              }
              onClick={async () => {
                const menu = { ...p.menu };
                for (const s of slots) {
                  const from = menu[((weekday + 6) % 7) + s];
                  if (from && !menu[weekday + s] && allowed(from))
                    menu[weekday + s] = from;
                }
                if (await change({ menu })) notice(t("Saved"));
              }}
            >
              {t("Fill empty slots from previous day")}
            </button>
          </div>
        </section>
      )}
      <Totals v={sum} goals={p.goals} />
      {!plan && slots.some((s) => row["plate" + s]) && (
        <small>
          Earlier plate entries include calories only. Nutrient totals may be
          incomplete.
        </small>
      )}
      {plan && Object.values(p.menu).some((x) => !allowed(x)) && (
        <small className="notice">
          Your saved plan contains dishes outside your current diet filter.
          Review these before using your prep list.
        </small>
      )}
      <div className="mealSlots">
        {slots.map((s) => {
          const source = plan
              ? p.menu[weekday + s]
              : readObject<number>(row["tray" + s]),
            arr = portions(source || {}, items);
          return (
            <button
              key={s}
              aria-pressed={slot === s}
              onClick={() => selectSlot(s)}
            >
              <FoodArt
                n={arr[0]?.dish.art ?? [1, 3, 5, 17][slots.indexOf(s)]}
              />
              <span>
                <b>{t(s)}</b>
                <small>
                  {arr.length
                    ? num(total(source, items).calories) + " kcal"
                    : !plan && row[s.toLowerCase()]
                      ? t("In diary")
                      : t("Add food")}
                </small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="split17">
        <section className="card stack library17">
          <div className="flex17 spread17">
            <h2>{t("Indian kitchen")}</h2>
            <button className="link" onClick={() => open("custom")}>
              <Plus size={17} /> {t("Custom food")}
            </button>
          </div>
          <label className="search17">
            <Search size={19} />
            <input
              aria-label="Food search"
              type="search"
              value={q}
              placeholder={
                t("Search") +
                " · " +
                t("Idli", "இட்லி", "इडली") +
                ", " +
                t("Banana", "வாழைப்பழம்", "केला") +
                "…"
              }
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="filters17">
            {options.map((x) => (
              <button
                key={x}
                aria-pressed={x === filter}
                onClick={() => filterBy(x)}
              >
                {t(x)}
              </button>
            ))}
          </div>
          <div className="flex17 spread17">
            <small>
              {t(p.diet)} · {match.length} {t("foods")}
            </small>
            {list.length > 0 && (
              <button
                className="link"
                onClick={() =>
                  document
                    .querySelector(".plate17")
                    ?.scrollIntoView({ block: "center" })
                }
              >
                {t("My plate")} · {num(totals.calories)} kcal ↓
              </button>
            )}
          </div>
          <div className="foods17">
            {match.map((d) => (
              <article key={d.id} className={plate[d.id] ? "selected17" : ""}>
                <button
                  className="add17"
                  disabled={busy}
                  aria-label={"Add " + d.name}
                  onClick={() =>
                    adjust(
                      d,
                      (plate[d.id] || 0) +
                        (grams(d) && d.category === "Nuts" ? 0.25 : 1),
                    )
                  }
                >
                  <FoodArt n={d.art} />
                  <b>{label(d)}</b>
                  <small>
                    {d.serving} · {num(d.values.calories)} kcal
                  </small>
                  <span>
                    {plate[d.id] ? "×" + plate[d.id] : <Plus size={16} />}
                  </span>
                </button>
                <button
                  className="love17"
                  aria-label={"Favourite " + d.name}
                  disabled={busy}
                  aria-pressed={p.stars.includes(d.id)}
                  onClick={() =>
                    change({
                      stars: p.stars.includes(d.id)
                        ? p.stars.filter((x) => x !== d.id)
                        : [...p.stars, d.id],
                    })
                  }
                >
                  <Heart
                    size={17}
                    fill={p.stars.includes(d.id) ? "currentColor" : "none"}
                  />
                </button>
                <button className="info17" onClick={() => view(d)}>
                  {t("Details")} <ChevronRight size={13} />
                </button>
              </article>
            ))}
          </div>
          {!match.length && (
            <p>
              {t("No dishes here. Try another filter or add a custom food.")}
            </p>
          )}
          <small>
            Estimates vary with ingredients, oil and portion size. Prepared dish
            macros are approximate. Check the package label for a specific
            product.{" "}
            <a
              className="link"
              href="https://www.nin.res.in/downloads/DietaryGuidelinesforNINwebsite.pdf"
              target="_blank"
              rel="noreferrer"
            >
              ICMR–NIN ↗
            </a>{" "}
            ·{" "}
            <a
              className="link"
              href="https://fdc.nal.usda.gov/"
              target="_blank"
              rel="noreferrer"
            >
              USDA ↗
            </a>
          </small>
        </section>
        <div className="stack">
          <section data-unsaved-plate={!!edit} className="card stack plate17">
            <div className="flex17 spread17">
              <h2>{t("My plate")}</h2>
              <b>{t(slot)}</b>
            </div>
            {!plan && Object.keys(menu).length > 0 && allowed(menu) && (
              <button className="pill" onClick={() => replace(menu)}>
                <CalendarCheck size={16} />
                {t("Use planned meal")}
              </button>
            )}
            {last && Object.keys(prior).length > 0 && allowed(prior) && (
              <button className="link" onClick={() => replace(prior)}>
                {t("Repeat last plate")} · {fmt(last)}
              </button>
            )}
            {!list.length && (
              <div className="empty17">
                <Sticker n={17} size={78} />
                <p>{t("Choose food to build your plate.")}</p>
                <small>{t("Adjust servings or enter grams.")}</small>
              </div>
            )}
            {list.map(({ dish: d, count }) => {
              const unit = grams(d) ? 100 : 1,
                step = grams(d) ? 0.25 : 0.5;
              return (
                <div className="line17" key={d.id}>
                  <div className="flex17 spread17">
                    <b>
                      {label(d)} · {portionText(d, count)}
                    </b>
                    <button
                      className="trash17"
                      aria-label={"Remove " + d.name}
                      onClick={() => adjust(d, 0)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="flex17 spread17">
                    <small>{num(d.values.calories * count)} kcal</small>
                    <div className="quantity17">
                      <button
                        aria-label={"Less " + d.name}
                        onClick={() => adjust(d, count - step)}
                      >
                        <Minus size={16} />
                      </button>
                      <input
                        key={count}
                        type="number"
                        aria-label={
                          d.name + (grams(d) ? " grams" : " servings")
                        }
                        min={0}
                        max={30 * unit}
                        step={grams(d) ? 1 : 0.01}
                        defaultValue={round(count * unit)}
                        onBlur={(e) => {
                          const n = Number(e.target.value);
                          if (
                            e.target.value &&
                            n >= 0 &&
                            n <= 30 * unit &&
                            round(n / unit) !== count
                          )
                            adjust(d, n / unit);
                          else e.target.value = String(round(count * unit));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") e.currentTarget.blur();
                        }}
                      />
                      <button
                        aria-label={"More " + d.name}
                        onClick={() => adjust(d, count + step)}
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {list.length > 0 && (
              <div className="portion17">
                <strong>{num(totals.calories)} kcal</strong>
                <small>
                  {nutrients
                    .slice(1)
                    .map(
                      (k, i) => t(labels[i + 1]) + " " + num(totals[k]) + " g",
                    )
                    .join(" · ")}
                </small>
              </div>
            )}
            {restrictions && (
              <p className="notice">
                Contains items outside your current preference.
              </p>
            )}
            {error && (
              <p role="alert" className="notice">
                {error}
              </p>
            )}
            {saved && <b role="status">✓ {saved}</b>}
            <button
              className="btn"
              disabled={
                busy || !edit || (!list.length && !Object.keys(base).length)
              }
              onClick={commit}
            >
              {!list.length && Object.keys(base).length
                ? t("Remove plate")
                : plan
                  ? t("Save plan")
                  : Object.keys(base).length
                    ? t("Update plate")
                    : t("Save") + " · +" + num(totals.calories) + " kcal"}
            </button>
            <div className="flex17 spread17">
              {edit && (
                <button
                  className="link"
                  onClick={() => {
                    setEdit(null);
                    fail("");
                  }}
                >
                  {t("Undo")}
                </button>
              )}
              {!!list.length && !list.some((x) => x.dish.recipe) && (
                <button className="link" onClick={() => open("recipe")}>
                  <BookOpen size={17} />
                  {t("Save as recipe")}
                </button>
              )}
            </div>
          </section>
          <section className="card stack">
            <div className="flex17 spread17">
              <h3>{plan ? t("Planned meals") : fmt(day)}</h3>
              {!plan && (
                <button className="link" onClick={manual}>
                  {t("Edit totals")}
                </button>
              )}
            </div>
            {slots.map((s) => (
              <button
                className="mealNote"
                key={s}
                onClick={() => selectSlot(s)}
              >
                <b>{t(s)}</b>
                <span>
                  {plan
                    ? portions(p.menu[weekday + s] || {}, items)
                        .map((x) => label(x.dish) + " ×" + x.count)
                        .join(", ") || "—"
                    : row[s.toLowerCase()] || "—"}
                </span>
              </button>
            ))}
          </section>
        </div>
      </div>
      {dialog === "starter" && (
        <Modal
          title={t("Fill week", "வாரத்தை நிரப்பு", "सप्ताह भरें")}
          close={() => open("")}
        >
          <div className="stack form17">
            <p>
              Fill empty slots with{" "}
              {p.diet === "All"
                ? "a mixed menu including meat, fish and eggs"
                : p.diet === "Vegetarian"
                  ? "vegetarian ideas including dairy"
                  : "vegetarian ideas, dairy and eggs"}
              . Your existing plans stay in place.
            </p>
            <small>
              These are sample combinations, not a prescribed diet. Check
              ingredients, allergies and portions before use. Nothing is logged
              automatically.
            </small>
            {weeks.map((w, i) => (
              <div key={w}>
                <b>{w}</b>
                {slots.map((s) =>
                  !p.menu[i + s] ? (
                    <p key={s}>
                      {t(s)} ·{" "}
                      {portions(starterMenu(p.diet)[i + s], items)
                        .map((x) => label(x.dish))
                        .join(", ")}
                    </p>
                  ) : null,
                )}
              </div>
            ))}
            <button
              className="btn"
              disabled={busy}
              onClick={async () => {
                if (
                  await change({ menu: { ...starterMenu(p.diet), ...p.menu } })
                )
                  open("");
              }}
            >
              {t("Fill empty slots", "காலி இடங்களை நிரப்பு", "खाली स्थान भरें")}
            </button>
          </div>
        </Modal>
      )}
      {peek && (
        <Modal title={label(peek)} close={() => view(undefined)}>
          <div className="stack form17">
            <FoodArt n={peek.art} />
            <b>
              {peek.serving} · {t(peek.category)} · {peek.kind}
            </b>
            <Totals v={peek.values} />
            {peek.recipe && (
              <p>
                {portions(peek.recipe, items)
                  .map(
                    ({ dish, count }) =>
                      label(dish) + " · " + portionText(dish, count),
                  )
                  .join(", ")}{" "}
                · {peek.yield} servings
              </p>
            )}
            <button
              className="btn"
              onClick={() => {
                adjust(peek, (plate[peek.id] || 0) + 1);
                view(undefined);
              }}
            >
              {t("Add food")}
            </button>
            {peek.category === "My foods" && (
              <button
                className="danger"
                disabled={busy}
                onClick={async () => {
                  if (
                    plate[peek.id] ||
                    Object.values(p.menu).some((x) => x[peek.id]) ||
                    p.custom.some((x) => x.recipe?.[peek.id]) ||
                    Object.values(log).some((row) =>
                      slots.some(
                        (s) =>
                          row["tray" + s] &&
                          readObject<number>(row["tray" + s])[peek.id],
                      ),
                    )
                  ) {
                    alert(
                      "This food is used in a plate, plan or recipe. Remove it there first to preserve past totals.",
                    );
                    return;
                  }
                  if (
                    confirm("Remove this saved food?") &&
                    (await change({
                      custom: p.custom.filter((x) => x.id !== peek.id),
                      stars: p.stars.filter((x) => x !== peek.id),
                    }))
                  )
                    view(undefined);
                }}
              >
                {t("Remove")}
              </button>
            )}
          </div>
        </Modal>
      )}
      {dialog === "prep" && <Prep p={p} items={items} close={() => open("")} />}
      {(dialog === "custom" || dialog === "recipe") && (
        <Modal
          title={t(dialog === "recipe" ? "Save as recipe" : "Custom food")}
          close={() => open("")}
        >
          <form
            className="stack form17"
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget),
                name = String(fd.get("name")).trim(),
                recipe = dialog === "recipe",
                servings = Number(fd.get("yield") || 1);
              if (
                !name ||
                items.some((d) => d.name.toLowerCase() === name.toLowerCase())
              ) {
                fail("Choose a unique food name.");
                return;
              }
              const d: Dish = {
                name,
                id: unique(),
                art: recipe
                  ? list[0].dish.art
                  : parseInt(String(fd.get("art"))),
                category: "My foods",
                kind: recipe
                  ? list.some((x) => x.dish.kind === "Meat")
                    ? "Meat"
                    : list.some((x) => x.dish.kind === "Egg")
                      ? "Egg"
                      : "Veg"
                  : (fd.get("kind") as Dish["kind"]),
                serving: recipe ? "1 serving" : String(fd.get("unit")).trim(),
                values: recipe
                  ? total(plate, items, servings)
                  : (Object.fromEntries(
                      nutrients.map((k) => [k, Number(fd.get(k))]),
                    ) as Values),
                ...(recipe ? { recipe: plate, yield: servings } : {}),
              };
              if (!d.serving) return fail("Enter a serving size.");
              if (await change({ custom: [d, ...p.custom] })) {
                open("");
                filterBy("My foods");
                search("");
                notice(t("Saved") + " · " + d.name);
                fail("");
              }
            }}
          >
            <label>
              {t("Name")}
              <input
                name="name"
                required
                maxLength={48}
                placeholder={
                  dialog === "recipe"
                    ? "My breakfast bowl"
                    : "Homemade ragi dosa"
                }
              />
            </label>
            {dialog === "recipe" ? (
              <>
                <p>
                  {list.map((x) => label(x.dish) + " × " + x.count).join(" · ")}
                </p>
                <label>
                  {t("Servings per batch")}
                  <input
                    name="yield"
                    defaultValue="1"
                    type="number"
                    min="1"
                    max="100"
                    required
                  />
                </label>
                <small>
                  Saving a recipe keeps the original plate unchanged. Add the
                  recipe later to log individual servings.
                </small>
              </>
            ) : (
              <>
                <label>
                  {t("Serving size")}
                  <input
                    name="unit"
                    required
                    maxLength={30}
                    placeholder="1 scoop (30 g)"
                  />
                </label>
                <div className="numbers17">
                  <label>
                    {t("Type")}
                    <select name="kind">
                      <option value="Veg">Vegetarian</option>
                      <option value="Egg">Egg</option>
                      <option value="Meat">Meat / fish</option>
                    </select>
                  </label>
                  <label>
                    {t("Illustration")}
                    <select name="art">
                      {catalogue.map((d) => (
                        <option key={d.id} value={d.art}>
                          {label(d)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <b>{t("Per serving")}</b>
                <div className="numbers17">
                  {nutrients.map((k, i) => (
                    <label key={k}>
                      {t(labels[i])} ({metrics[k][1]})
                      <input
                        type="number"
                        name={k}
                        min="0"
                        step=".01"
                        max={metrics[k][2]}
                        required
                      />
                    </label>
                  ))}
                </div>
              </>
            )}
            {error && <small role="alert">{error}</small>}
            <button className="btn" disabled={busy}>
              {t("Save")}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
function Prep({
  p,
  items,
  close,
}: {
  p: Pantry;
  items: Dish[];
  close: () => void;
}) {
  const { t } = useLang(),
    rows = prep(p.menu, items);
  const [checked, change] = useState<string[]>([]);
  function exportList() {
    const list = rows.map(
      ({ dish, count }) =>
        (checked.includes(dish.id) ? "✓ " : "□ ") +
        t(dish.name, dish.ta, dish.hi) +
        " — " +
        portionText(dish, round(count)),
    );
    download(list.join("\n"), "LifeSync-weekly-prep.txt", "text/plain");
  }
  return (
    <Modal title={t("Prep list")} close={close}>
      <div className="stack form17">
        <small>
          Weekly amounts for your saved menu. Custom recipes are split into
          ingredients. Prepared dishes are listed as portions.
        </small>
        {rows.length ? (
          rows.map(({ dish: d, count }) => (
            <label key={d.id} className="tick17">
              <input
                type="checkbox"
                checked={checked.includes(d.id)}
                onChange={(e) =>
                  change(
                    e.target.checked
                      ? [...checked, d.id]
                      : checked.filter((x) => x !== d.id),
                  )
                }
              />
              <FoodArt n={d.art} />
              <b>{t(d.name, d.ta, d.hi)}</b>
              <span>{portionText(d, round(count))}</span>
            </label>
          ))
        ) : (
          <p>{t("Save a planned meal to start your list.")}</p>
        )}
        <button className="btn" disabled={!rows.length} onClick={exportList}>
          {t("Download list")}
        </button>
      </div>
    </Modal>
  );
}
function Supplements({
  day,
  today,
  row,
  log,
  p,
  settings,
  change,
  save,
  busy,
}: Pick<
  KitchenProps,
  "day" | "row" | "log" | "p" | "change" | "save" | "busy"
> &
  Pick<Props, "settings" | "today">) {
  const { t } = useLang(),
    saved = marks(row);
  const [edit, open] = useState<Partial<Routine>>(),
    [error, fail] = useState("");
  const scheduled = [...p.routines].sort((a, b) =>
    a.time.localeCompare(b.time),
  );
  const history = Object.keys(log)
    .filter((d) => d <= day && d >= shift(day, -29) && log[d]?.suppChecks)
    .sort()
    .reverse()
    .flatMap((d) =>
      Object.entries(marks(log[d])).map(([id, m]) => ({ ...m, id, day: d })),
    );
  const taken = (id: string) =>
    Object.values(log).filter(
      (x) => x.suppChecks && marks(x)[id]?.state === "Taken",
    ).length;
  const reminder = settings.reminders.find(
    (r) => r.routineId === edit?.id && !!r.routineId,
  );
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget),
      id = edit?.id || unique(),
      name = String(fd.get("name")).trim(),
      amount = String(fd.get("amount")).trim(),
      time = String(fd.get("time")),
      weekdays = fd.has("weekdays"),
      expiry = String(fd.get("expiry") || ""),
      stock =
        fd.get("stock") !== ""
          ? Number(fd.get("stock")) + taken(id)
          : undefined;
    if (!name || !amount) return fail("Enter the product and label amount.");
    if (
      p.routines.some(
        (r) => r.id !== id && r.name.toLowerCase() === name.toLowerCase(),
      )
    )
      return fail(
        "This supplement is already in your routine. Edit the existing entry.",
      );
    const reminders = settings.reminders.filter((x) => x.routineId !== id);
    if (fd.has("notify")) {
      if (reminders.length >= 8)
        return fail(
          "Your eight reminder slots are full. Free a slot in Settings or turn off this reminder.",
        );
      reminders.push({
        time,
        weekdays,
        label: "Review your supplement log",
        enabled: true,
        routineId: id,
      });
    }
    const routine: Routine = {
      id,
      name,
      amount,
      time,
      weekdays,
      expiry,
      stock,
      start: edit?.start || today,
    };
    if (
      await change(
        { routines: [...p.routines.filter((x) => x.id !== id), routine] },
        reminders,
      )
    ) {
      open(undefined);
      fail("");
    } else
      fail("Could not save the routine. Reconnect or refresh and try again.");
  }
  const write = (r: Routine, state: "Taken" | "Skipped" | "Undo") =>
    save(
      record(
        row,
        r,
        state,
        day === today
          ? new Date(Date.now() + 19800000).toISOString().slice(11, 16)
          : "",
      ),
    );
  return (
    <div className="split17">
      <section className="card stack">
        <div className="flex17 spread17">
          <h2>{t("My routine")}</h2>
          <button
            className="btn"
            disabled={busy || p.routines.length >= 8}
            onClick={() => {
              fail("");
              open({});
            }}
          >
            <Plus size={17} />
            {t("Add supplement")}
          </button>
        </div>
        {scheduled.length >= 8 && (
          <small>
            All eight routine slots are in use. Remove an unused routine to add
            another.
          </small>
        )}
        {!scheduled.length && (
          <div className="empty17">
            <Sticker n={16} size={78} />
            <h3>{t("Start with your label")}</h3>
            <p>
              {t(
                "Record a supplement you already use and choose when to check in.",
              )}
            </p>
          </div>
        )}
        {scheduled.map((r) => {
          const marked = saved[r.id],
            left = r.stock != null ? Math.max(0, r.stock - taken(r.id)) : null,
            expired = r.expiry && r.expiry < day;
          return (
            <article key={r.id} className="routine17 stack">
              <div className="flex17 spread17">
                <div className="flex17">
                  <span className="vitamin">
                    <Pill size={21} />
                  </span>
                  <div>
                    <h3>{r.name}</h3>
                    <small>
                      {r.amount} · {r.time} IST ·{" "}
                      {t(r.weekdays ? "Weekdays" : "Daily")}
                    </small>
                  </div>
                </div>
                <button
                  className="icon"
                  aria-label={"Edit " + r.name}
                  onClick={() => {
                    fail("");
                    open(r);
                  }}
                >
                  <Edit3 size={18} />
                </button>
              </div>
              <div className="flex17">
                {left != null && (
                  <small className={left <= 5 ? "notice" : ""}>
                    {left} {t("servings left")}
                  </small>
                )}
                {r.expiry && (
                  <small>
                    {t(expired ? "Expired" : "Expires")} · {r.expiry}
                  </small>
                )}
                {settings.reminders.some(
                  (x) => x.routineId === r.id && x.enabled,
                ) && (
                  <small>
                    <Clock3 size={14} /> {t("Reminder on")}
                  </small>
                )}
              </div>
              {marked ? (
                <div className="flex17 spread17">
                  <b>
                    {t(marked.state)}{" "}
                    {marked.time && " · " + marked.time + " IST"} ·{" "}
                    {marked.amount}
                  </b>
                  <button
                    className="link"
                    disabled={busy}
                    onClick={() => write(r, "Undo")}
                  >
                    {t("Undo")}
                  </button>
                </div>
              ) : due(r, day) ? (
                <div className="flex17">
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() => {
                      if (
                        !expired ||
                        confirm(
                          "The recorded expiry date has passed. Confirm only if you are recording a past action.",
                        )
                      )
                        write(r, "Taken");
                    }}
                  >
                    <Check size={17} />
                    {t("Taken")}
                  </button>
                  <button
                    className="btn second"
                    disabled={busy}
                    onClick={() => write(r, "Skipped")}
                  >
                    {t("Skipped")}
                  </button>
                </div>
              ) : (
                <small>{t("Not scheduled on this date")}</small>
              )}
            </article>
          );
        })}
        <small>
          Each Taken entry records one serving. Stock shows the current balance.
          Edit a routine to update the balance after a refill. Reminders use
          Settings → Reminders and follow India time.
        </small>
      </section>
      <div className="stack">
        <section className="card stack">
          <h3>{t("Last 30 days")}</h3>
          <small>
            {history.filter((m) => m.state === "Taken").length} {t("Taken")} ·{" "}
            {history.filter((m) => m.state === "Skipped").length} {t("Skipped")}
          </small>
          <div className="history17">
            {history.map((m) => (
              <div key={m.day + m.id} className="mealNote">
                <b>
                  {m.name} · {m.amount}
                </b>
                <span>
                  {fmt(m.day)} {m.time} · {t(m.state)}
                </span>
              </div>
            ))}
          </div>
          <button
            className="link"
            disabled={!history.length}
            onClick={() =>
              download(
                history
                  .map((m) =>
                    [m.day, m.time, m.name, m.amount, m.state].join(" · "),
                  )
                  .join("\n"),
                "LifeSync-supplement-log.txt",
                "text/plain",
              )
            }
          >
            {t("Download log")}
          </button>
        </section>
        <aside className="card stack">
          <h3>{t("Before you start")}</h3>
          <p>
            {t(
              "Follow the product label and your clinician’s instructions. A pharmacist can check for overlapping ingredients and interactions with medicines. This tracker does not verify doses or interactions.",
              "தயாரிப்பின் லேபிளையும் மருத்துவரின் வழிமுறைகளையும் பின்பற்றவும். மருந்துகளுடன் ஏற்படும் தொடர்புகளை மருந்தாளரிடம் சரிபார்க்கவும். இந்தப் பதிவு அளவு அல்லது தொடர்புகளைச் சரிபார்க்காது.",
              "उत्पाद के लेबल और चिकित्सक के निर्देशों का पालन करें। दवाओं के साथ संभावित प्रभावों के बारे में फ़ार्मासिस्ट से पूछें। यह ट्रैकर खुराक या दवाओं के बीच प्रभाव की जाँच नहीं करता।",
            )}
          </p>
          <a
            className="link"
            href="https://ods.od.nih.gov/factsheets/WYNTK-Consumer/"
            target="_blank"
            rel="noreferrer"
          >
            NIH · Supplement guidance ↗
          </a>
        </aside>
      </div>
      {edit && (
        <Modal
          title={t(edit.id ? "Edit supplement" : "Add supplement")}
          close={() => open(undefined)}
        >
          <form onSubmit={submit} className="stack form17">
            <label>
              {t("Supplement name")}
              <input
                name="name"
                maxLength={48}
                required
                defaultValue={edit.name}
                placeholder="Product name"
              />
            </label>
            <label>
              {t("Amount on label")}
              <input
                name="amount"
                maxLength={44}
                required
                defaultValue={edit.amount}
                placeholder="As printed on the label"
              />
            </label>
            <div className="numbers17">
              <label>
                {t("Check-in")} · IST
                <input
                  name="time"
                  type="time"
                  required
                  defaultValue={edit.time || "08:00"}
                />
              </label>
              <label>
                {t("Servings left")}
                <input
                  name="stock"
                  type="number"
                  min={0}
                  max={10000}
                  placeholder={t("Optional")}
                  defaultValue={
                    edit.stock != null && edit.id
                      ? Math.max(0, edit.stock - taken(edit.id))
                      : ""
                  }
                />
              </label>
            </div>
            <label>
              {t("Expiry date")} · {t("Optional")}
              <input name="expiry" type="date" defaultValue={edit.expiry} />
            </label>
            <label className="tick17">
              <input
                type="checkbox"
                name="weekdays"
                defaultChecked={edit.weekdays}
              />
              {t("Weekdays only")}
            </label>
            <label className="tick17">
              <input
                type="checkbox"
                name="notify"
                defaultChecked={!!reminder?.enabled}
              />
              {t("Add a reminder")}
            </label>
            <small>
              Optional reminders use one of your eight slots. The notification
              is generic. Your check-in is a record only.
            </small>
            {error && <small role="alert">{error}</small>}
            <button className="btn" disabled={busy}>
              {t("Save")}
            </button>
            {edit.id && (
              <button
                type="button"
                disabled={busy}
                className="danger"
                onClick={async () => {
                  if (
                    confirm(
                      "Remove this routine and reminder? Past records will remain in your log.",
                    ) &&
                    (await change(
                      { routines: p.routines.filter((x) => x.id !== edit.id) },
                      settings.reminders.filter((r) => r.routineId !== edit.id),
                    ))
                  )
                    open(undefined);
                }}
              >
                {t("Remove")}
              </button>
            )}
          </form>
        </Modal>
      )}
    </div>
  );
}
function Trends({ day, log, p }: { day: string; log: Log; p: Pantry }) {
  const { t } = useLang(),
    [field, set] = useState<Nutrient>("calories");
  const latest = recent(log, day, field),
    prior = recent(log, day, field, 7),
    goal = p.goals[field],
    unit = metrics[field][1];
  const max = Math.max(
    1,
    goal || 0,
    ...latest.days.map((d) => Number(log[d]?.[field] || 0)),
  );
  return (
    <section className="card stack trendPane">
      <div className="flex17 spread17">
        <h2>
          {fmt(latest.days[0])} – {fmt(day)}
        </h2>
        <button className="link" onClick={() => window.print()}>
          <Printer size={17} /> {t("Print summary")}
        </button>
      </div>
      <div className="filters17">
        {nutrients.map((x, i) => (
          <button key={x} aria-pressed={x === field} onClick={() => set(x)}>
            {t(labels[i])}
          </button>
        ))}
      </div>
      <div className="flex17 spread17">
        <b>
          {t("Daily average")} ·{" "}
          {latest.avg === null ? "—" : num(latest.avg) + " " + unit}
        </b>
        <small>
          {latest.count}/7 {t("days recorded")}
        </small>
        {prior.avg !== null && latest.avg !== null && (
          <small>
            {t("Previous week")} · {num(prior.avg)} {unit} ({prior.count}/7)
          </small>
        )}
      </div>
      <div className="bars17">
        {latest.days.map((d) => {
          const v = log[d]?.[field];
          return (
            <div key={d}>
              <b>{v != null ? num(Number(v)) : "—"}</b>
              <div>
                <i
                  style={{
                    height:
                      v != null
                        ? Math.max(1, (Number(v) * 100) / max) + "%"
                        : "0",
                  }}
                />
                {goal && <span style={{ bottom: (goal * 100) / max + "%" }} />}
              </div>
              <small>{fmt(d, { weekday: "short" })}</small>
            </div>
          );
        })}
      </div>
      {goal && (
        <small>
          {t("Target")} · {goal} {unit}
        </small>
      )}
      <p>{t("Averages use recorded days only. A dash means no entry.")}</p>
      <Totals
        v={Object.fromEntries(
          nutrients.map((k) => [k, recent(log, day, k).avg]),
        )}
        goals={p.goals}
      />
      <a className="link" href="#performance">
        {t("Performance")} · {t("Compare")} <ArrowRight size={16} />
      </a>
    </section>
  );
}
