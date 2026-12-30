import { useEffect, useState } from "react";
import {
  Plus,
  Minus,
  Check,
  Footprints,
  House,
  Utensils,
  UsersRound,
  Printer,
} from "lucide-react";
import { coaching, foods } from "./coach";
import {
  date,
  period,
  shift,
  fmt,
  metrics,
  num,
  type Log,
  type Options,
  type Profile,
  type Entry,
} from "./model";
import { useLang } from "./lang";
import { Sticker } from "./sticker";
export const spaces = ["Today", "Coach", "Meals", "Family"];
export function Explore({ tab, go }: { tab: string; go: (s: string) => void }) {
  const { t } = useLang();
  return (
    <div className="spaces">
      {spaces.map((x, i) => {
        const Icon = [House, Footprints, Utensils, UsersRound][i];
        return (
          <button key={x} onClick={() => go(x)} aria-pressed={tab === x}>
            <Icon size={18} />
            {t(x)}
          </button>
        );
      })}
    </div>
  );
}
type Props = {
  today: string;
  log: Log;
  save: (data: Entry) => Promise<boolean>;
  busy: boolean;
};
export function Coach({
  today,
  log,
  save,
  busy,
  profile,
  settings,
  update,
}: Props & {
  profile: Profile;
  settings: Options;
  update: (o: Options) => Promise<void>;
}) {
  const { t, lang } = useLang();
  const row = log[today] || {},
    { trends, recovery, focus } = coaching(log, profile, today);
  const mode = ["Walk", "Strength", "Rest"],
    weekday = (date(today).getDay() + 6) % 7;
  const fallback = [
    "Walk",
    "Strength",
    "Rest",
    "Walk",
    "Strength",
    "Walk",
    "Rest",
  ];
  const [plan, setPlan] = useState(
    Array.isArray(settings.weekPlan) &&
      settings.weekPlan.length === 7 &&
      settings.weekPlan.every((x) => mode.includes(x))
      ? settings.weekPlan
      : fallback,
  );
  const [chosen, choose] = useState(weekday),
    [dirty, edit] = useState(false),
    [saving, wait] = useState(false);
  const kind = plan[weekday],
    duration = kind === "Walk" ? 10 : 5;
  const [started, start] = useState(0),
    [elapsed, tick] = useState(0);
  const remain = Math.max(duration * 60 - elapsed, 0);
  useEffect(() => {
    if (!started) return;
    const id = setInterval(() => {
      const n = Math.floor((Date.now() - started) / 1000);
      tick(n);
      if (n >= duration * 60) start(0);
    }, 250);
    return () => clearInterval(id);
  }, [started, duration]);
  function reset() {
    start(0);
    tick(0);
  }
  const already = !!row.coachSession;
  const hints = {
    steps: t(
      "Try pairing a short walk with a familiar part of your day.",
      "தினசரி வழக்கத்துடன் ஒரு சிறிய நடையைச் சேர்க்கவும்.",
      "रोज़ की दिनचर्या के साथ थोड़ी सैर जोड़ें।",
    ),
    active: t(
      "Set aside a few minutes for an activity you enjoy.",
      "பிடித்த செயலுக்கு சில நிமிடங்கள் ஒதுக்குங்கள்.",
      "अपनी पसंद की गतिविधि के लिए कुछ मिनट निकालें।",
    ),
    sleep: t(
      "Choose a regular time to start winding down tonight.",
      "இன்று ஓய்வெடுக்கத் தொடங்க ஒரு நேரத்தைத் தேர்வு செய்யுங்கள்.",
      "आज रात आराम शुरू करने का समय तय करें।",
    ),
    water: t(
      "Keep your usual glass in sight and log your next drink.",
      "அடுத்த முறை தண்ணீர் குடிக்கும்போது பதிவு செய்யுங்கள்.",
      "अगली बार पानी पीते समय दर्ज करें।",
    ),
  };
  const startDay = period(today, "Week").start;
  return (
    <div className="stack journey">
      <section className="together">
        <div>
          <b>
            {t("Coach")} · {fmt(today)}
          </b>
          <h1>
            {recovery
              ? t("Take it easy today", "இன்று ஓய்வெடுங்கள்", "आज आराम करें")
              : focus && focus.met < focus.count
                ? t("Focus on", "கவனம்", "आज ध्यान दें") +
                  " · " +
                  t(metrics[focus.field][0])
                : t("Find your rhythm", "உங்கள் வேகத்தில்", "अपनी गति चुनें")}
          </h1>
          <p>
            {recovery
              ? t(
                  "You logged low energy, low recovery or high soreness. Skip the timer and rest.",
                  "உங்கள் பதிவைப் பொறுத்து இன்று ஓய்வெடுங்கள்.",
                  "आपकी प्रविष्टि के अनुसार आज आराम करें।",
                )
              : !focus
                ? t(
                    "Log one goal on three days for a personal suggestion.",
                    "மூன்று நாட்கள் ஒரு இலக்கைப் பதிவு செய்யுங்கள்.",
                    "एक लक्ष्य तीन दिन दर्ज करें।",
                  )
                : focus.met === focus.count
                  ? t(
                      "You reached each measured goal on every recorded day. Keep your routine comfortable.",
                      "பதிவு செய்த நாட்களில் இலக்கை அடைந்தீர்கள்.",
                      "दर्ज दिनों में लक्ष्य पूरे हुए।",
                    )
                  : hints[focus.field]}
          </p>
        </div>
      </section>
      <section className="stack">
        <div className="row between controls">
          <h2>{t("Last 7 days", "கடந்த 7 நாட்கள்", "पिछले 7 दिन")}</h2>
          <button className="link noPrint" onClick={() => window.print()}>
            <Printer size={16} /> {t("Print summary", "அச்சிடு", "प्रिंट करें")}
          </button>
        </div>
        <div className="trend16">
          {trends.map(({ field, avg, count, goal, delta, met }, i) => (
            <article key={field} className="card">
              <div className="row between">
                <b>{t(metrics[field][0])}</b>
                <Sticker n={[0, 16, 32, 3][i]} size={39} />
              </div>
              <strong>
                {avg === null
                  ? "—"
                  : num(field === "sleep" ? avg : Math.round(avg))}{" "}
                <small>{metrics[field][1]}</small>
              </strong>
              <progress max={goal} value={Math.min(avg || 0, goal)} />
              <small>
                {t("Goal", "இலக்கு", "लक्ष्य")} {num(goal)} · {met}/{count}{" "}
                {t("days met", "நாட்கள்", "दिन पूरे")}
              </small>
              {delta !== null && (
                <small>
                  {delta > 0 ? "+" : ""}
                  {num(field === "sleep" ? delta : Math.round(delta))}{" "}
                  {t("vs prior week", "முந்தைய வார மாற்றம்", "पिछले सप्ताह से")}
                </small>
              )}
            </article>
          ))}
        </div>
        <small>
          {fmt(shift(today, -6))} – {fmt(today)} ·{" "}
          {t(
            "Averages exclude missing days. Changes need three entries in each week.",
            "பதிவு செய்த நாட்களின் சராசரி. ஒப்பிட வாரத்திற்கு மூன்று பதிவுகள் தேவை.",
            "औसत में केवल दर्ज दिन शामिल हैं। तुलना के लिए हर सप्ताह तीन प्रविष्टियाँ चाहिए।",
          )}
        </small>
      </section>
      <div className="duo16">
        <section className="card stack">
          <h2>{t("Weekly routine", "வாரத் திட்டம்", "साप्ताहिक योजना")}</h2>
          <div className="days16">
            {plan.map((x, i) => (
              <button
                key={i}
                aria-pressed={chosen === i}
                onClick={() => choose(i)}
              >
                <small>
                  {date(shift(startDay, i)).toLocaleDateString(lang, {
                    weekday: "short",
                  })}
                </small>
                <Sticker
                  size={32}
                  n={x === "Walk" ? 0 : x === "Strength" ? 3 : 32}
                />
                <span>{t(x)}</span>
              </button>
            ))}
          </div>
          <div className="row controls">
            <b>
              {date(shift(startDay, chosen)).toLocaleDateString(lang, {
                weekday: "long",
              })}
            </b>
            <select
              aria-label="Session"
              disabled={saving || !!started}
              value={plan[chosen]}
              onChange={(e) => {
                setPlan(
                  plan.map((v, i) => (i === chosen ? e.target.value : v)),
                );
                edit(true);
                if (chosen === weekday) reset();
              }}
            >
              {mode.map((x) => (
                <option key={x} value={x}>
                  {t(x)}
                </option>
              ))}
            </select>
          </div>
          {dirty && (
            <button
              className="btn"
              disabled={saving}
              onClick={async () => {
                wait(true);
                try {
                  await update({ ...settings, weekPlan: plan });
                  edit(false);
                } catch {
                } finally {
                  wait(false);
                }
              }}
            >
              {t("Save")}
            </button>
          )}
        </section>
        <section className="card stack">
          <h2>
            {t("Today")} · {t(recovery ? "Rest" : kind)}
          </h2>
          {already ? (
            <p>
              <Check size={18} /> {row.coachSession}
            </p>
          ) : kind === "Rest" || recovery ? (
            <p>
              {t(
                "A rest day is part of your plan. No timer needed.",
                "ஓய்வும் திட்டத்தின் ஒரு பகுதி.",
                "आराम भी आपकी योजना का हिस्सा है।",
              )}
            </p>
          ) : (
            <>
              <p>
                {kind === "Walk"
                  ? t(
                      "Walk at an easy pace. Start slowly and slow down again at the end.",
                      "மெதுவாக நடக்கவும். முடிவில் வேகத்தைக் குறைக்கவும்.",
                      "आराम से चलें। शुरुआत और अंत धीरे करें।",
                    )
                  : t(
                      "Use a stable chair for slow sit-to-stands. Alternate with gentle wall push-ups. Take breaks as needed.",
                      "உறுதியான நாற்காலியில் அமர்ந்து மெதுவாக எழுங்கள். சுவரில் மெதுவாக புஷ் அப் செய்யுங்கள். ஓய்வு எடுங்கள்.",
                      "स्थिर कुर्सी से धीरे उठें और बैठें। दीवार पर हल्के पुश-अप करें। बीच में आराम करें।",
                    )}
              </p>
              <strong className="timer16">
                {String(Math.floor(remain / 60)).padStart(2, "0")}:
                {String(remain % 60).padStart(2, "0")}
              </strong>
              <div className="row controls">
                {remain > 0 && (
                  <button
                    className="btn"
                    onClick={() =>
                      start(started ? 0 : Date.now() - elapsed * 1000)
                    }
                  >
                    {t(started ? "Pause" : "Start")}
                  </button>
                )}
                <button className="btn second" onClick={reset}>
                  {t("Reset")}
                </button>
              </div>
              <button
                className="link"
                disabled={busy || !!started}
                onClick={async () => {
                  const label = kind + " · " + duration + " min";
                  if (
                    await save({
                      ...row,
                      coachSession: label,
                      exercise: [row.exercise, label]
                        .filter(Boolean)
                        .join(", "),
                      active: Number(row.active || 0) + duration,
                    })
                  )
                    reset();
                }}
              >
                {remain === 0
                  ? t("Save")
                  : t(
                      "Completed offline? Log",
                      "ஏற்கெனவே முடித்திருந்தால் பதிவு செய்",
                      "पूरा हो गया? दर्ज करें",
                    )}{" "}
                +{duration} min
              </button>
              <small>
                {t(
                  "Log only minutes you have not tracked elsewhere. Stop if you feel pain or discomfort.",
                  "மீண்டும் பதிவு செய்ய வேண்டாம். வலி இருந்தால் நிறுத்தவும்.",
                  "दोबारा दर्ज न करें। दर्द या असुविधा हो तो रुकें।",
                )}{" "}
                <a
                  className="link"
                  href="https://www.nhs.uk/live-well/exercise/strength-exercises/"
                  target="_blank"
                  rel="noreferrer"
                >
                  NHS ↗
                </a>
              </small>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
type Cart = Record<string, number>;
export function Meals({ today, log, save, busy }: Props) {
  const { t } = useLang(),
    row = log[today] || {};
  const [slot, change] = useState("Breakfast"),
    [q, search] = useState(""),
    [cart, fill] = useState<Cart>({});
  const list = foods.filter(([name]) => cart[name]);
  const total = Math.round(
    list.reduce((n, [name, , k]) => n + cart[name] * k, 0),
  );
  const portions = (n: string, x: number) =>
    fill({ ...cart, [n]: Math.max(0, Math.min(10, (cart[n] || 0) + x)) });
  const match = foods.filter((f) =>
    [f[0], f[3], f[4]].some((s) =>
      s.toLowerCase().includes(q.trim().toLowerCase()),
    ),
  );
  const key = slot.toLowerCase();
  const recent = Object.keys(log)
    .filter((d) => d < today && log[d]["plate" + slot])
    .sort()
    .at(-1);
  function repeat() {
    try {
      const old = JSON.parse(String(log[recent!]["plate" + slot]));
      fill(
        Object.fromEntries(
          foods.map(([n]) => [
            n,
            Number.isFinite(old[n]) && old[n] > 0 && old[n] <= 10 ? old[n] : 0,
          ]),
        ),
      );
    } catch {}
  }
  async function add() {
    const note = list
      .map(([n, s]) => n + " (" + cart[n] + " × " + s + ")")
      .join(", ");
    if (
      await save({
        ...row,
        calories: Number(row.calories || 0) + total,
        [key]: [row[key], note].filter(Boolean).join(" · "),
        ["plate" + slot]: JSON.stringify(
          Object.fromEntries(list.map(([n]) => [n, cart[n]])),
        ),
      })
    ) {
      fill({});
      search("");
    }
  }
  return (
    <div className="stack journey">
      <div className="row between controls">
        <h1>{t("Meals")}</h1>
        <b>
          {fmt(today)} · {num(Number(row.calories || 0))} kcal
        </b>
      </div>
      <div className="duo16 mealgrid">
        <section className="card stack">
          <div className="row">
            <Sticker n={22} size={52} />
            <h2>{t("Indian kitchen", "இந்திய உணவுகள்", "भारतीय रसोई")}</h2>
          </div>
          <input
            type="search"
            aria-label="Food search"
            value={q}
            onChange={(e) => search(e.target.value)}
            placeholder={
              t("Search") +
              " · " +
              t("Idli", "இட்லி", "इडली") +
              ", " +
              t("Dal", "பருப்பு", "दाल") +
              "…"
            }
          />
          {total > 0 && (
            <button
              className="pill"
              onClick={() =>
                document
                  .getElementById("plate")
                  ?.scrollIntoView({ block: "center" })
              }
            >
              {t("My plate", "என் உணவு", "मेरी थाली")} · {total} kcal ↓
            </button>
          )}
          <div className="foods16">
            {match.map(([n, s, k, ta, hi]) => (
              <button
                key={n}
                aria-pressed={!!cart[n]}
                onClick={() => portions(n, 1)}
              >
                <span>
                  <b>{t(n, ta, hi)}</b>
                  <small>
                    {s} · {k} kcal
                  </small>
                </span>
                {cart[n] ? <b>×{cart[n]}</b> : <Plus size={18} />}
              </button>
            ))}
            {!match.length && (
              <p>
                {t(
                  "No matches. Use Nutrition for a custom entry.",
                  "உணவு கிடைக்கவில்லை. ஊட்டச்சத்தில் பதிவு செய்யவும்.",
                  "नहीं मिला। पोषण में दर्ज करें।",
                )}
              </p>
            )}
          </div>
          <small>
            {t(
              "Estimates vary by recipe and serving size.",
              "செய்முறை, அளவைப் பொறுத்து மதிப்பு மாறும்.",
              "अनुमान मात्रा और विधि के अनुसार बदलते हैं।",
            )}{" "}
            <a
              className="link"
              target="_blank"
              rel="noreferrer"
              href="https://www.nin.res.in/downloads/DietaryGuidelinesforNINwebsite.pdf"
            >
              ICMR–NIN · Annexure 8 ↗
            </a>
          </small>
        </section>
        <div className="stack">
          <section className="card stack">
            <div className="row between controls">
              <h2 id="plate">{t("My plate", "என் உணவு", "मेरी थाली")}</h2>
              <select
                aria-label="Meal"
                value={slot}
                onChange={(e) => change(e.target.value)}
              >
                {["Breakfast", "Lunch", "Dinner", "Snack"].map((x) => (
                  <option key={x} value={x}>
                    {t(x)}
                  </option>
                ))}
              </select>
            </div>
            {recent && !list.length && (
              <button className="link" onClick={repeat}>
                {t(
                  "Repeat last plate",
                  "முந்தைய உணவைத் தேர்வு செய்",
                  "पिछली थाली दोहराएँ",
                )}{" "}
                · {fmt(recent)}
              </button>
            )}
            {!list.length && (
              <p>
                {t(
                  "Tap a dish to add a serving. Adjust quantities in half portions.",
                  "உணவைத் தேர்ந்தெடுத்து அரைப் பங்குகளாக மாற்றலாம்.",
                  "एक व्यंजन चुनें। मात्रा आधी सर्विंग के हिसाब से बदलें।",
                )}
              </p>
            )}
            {list.map(([n, s, k, ta, hi]) => (
              <div className="row between controls" key={n}>
                <span>
                  <b>{t(n, ta, hi)}</b>
                  <small>
                    {s} · {num(cart[n] * k)} kcal
                  </small>
                </span>
                <div className="row quantity">
                  <button
                    className="icon"
                    aria-label={"Less " + n}
                    onClick={() => portions(n, -0.5)}
                  >
                    <Minus size={17} />
                  </button>
                  {cart[n]}
                  <button
                    className="icon"
                    aria-label={"More " + n}
                    onClick={() => portions(n, 0.5)}
                  >
                    <Plus size={17} />
                  </button>
                </div>
              </div>
            ))}
            <button className="btn" disabled={!total || busy} onClick={add}>
              {t("Save")} · +{total} kcal
            </button>
          </section>
          <section className="card stack">
            <h3>{t("Today")}</h3>
            {["Breakfast", "Lunch", "Dinner", "Snack"].map((x) => (
              <div key={x}>
                <b>{t(x)}</b>
                <p>{row[x.toLowerCase()] || "—"}</p>
              </div>
            ))}
            <a className="link" href="#nutrition">
              {t("Nutrition")} · {t("Edit", "திருத்து", "संपादित करें")}
            </a>
          </section>
        </div>
      </div>
    </div>
  );
}
