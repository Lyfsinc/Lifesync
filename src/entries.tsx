"use client";
import { useState, useEffect, useRef } from "react";
import { Mic, Pause, Play, Footprints, Check } from "lucide-react";
import { metrics, parseQuick, type Entry, type Profile } from "./model";
export const fields: Record<string, string[]> = {
  Movement: ["steps", "distance", "active", "activityNote"],
  Hydration: ["water", "coffee"],
  Sleep: ["bed", "wake", "sleep", "quality", "sleepNote"],
  Mood: ["mood", "energy", "stress", "moodNote"],
  Nutrition: [
    "breakfast",
    "lunch",
    "dinner",
    "snack",
    "calories",
    "protein",
    "carbs",
    "fat",
    "fibre",
    "digestion",
  ],
  "Screen time": ["screen", "work", "screenNote"],
  Training: ["exercise", "training", "soreness", "recovery", "active"],
  Symptoms: ["symptoms", "pain", "digestion", "medication"],
  Cycle: ["cycle", "pregnancy"],
  Measurements: [
    "weight",
    "waist",
    "pulse",
    "sys",
    "dia",
    "rr",
    "hb",
    "temp",
    "glucose",
    "oxygen",
    "measurements",
  ],
  Journal: ["journal", "mind", "workNote", "other"],
  Morning: ["quality", "energy", "sleep", "pain"],
  Evening: ["mood", "stress", "energy", "digestion", "journal"],
};
const titles: Record<string, string> = {
  bed: "Bedtime",
  wake: "Wake-up time",
  sleepNote: "Sleep notes",
  activityNote: "Movement notes",
  moodNote: "What affected your mood?",
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snacks",
  digestion: "Digestion",
  screenNote: "Screen time notes",
  exercise: "Workout type",
  training: "Exercises, sets, reps & weights",
  symptoms: "Symptoms",
  pain: "Pain or discomfort",
  medication: "Medicines & supplements",
  cycle: "Period, flow & symptoms",
  pregnancy: "Pregnancy notes",
  measurements: "Other readings and sources",
  journal: "Private journal",
  mind: "Thoughts & triggers",
  workNote: "Work & relationships",
  other: "Anything else",
};
export function EntryForm({
  group,
  row,
  profile,
  save,
  prev,
  busy,
}: {
  group: string;
  row: Entry;
  profile: Profile;
  save: (data: Entry) => void;
  prev: Entry;
  busy: boolean;
}) {
  const [form, F] = useState<Entry>({ ...row }),
    [text, T] = useState(""),
    [voice, V] = useState(false),
    [lang, L] = useState("en-IN"),
    [error, E] = useState("");
  const recognizer = useRef<any>(null);
  useEffect(() => () => recognizer.current?.abort(), []);
  function speech() {
    if (voice) {
      recognizer.current?.stop();
      return;
    }
    const w = window as any,
      Speech = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Speech)
      return E(
        "Dictation is unavailable here. Type your log or use your phone keyboard microphone.",
      );
    const sr = (recognizer.current = new Speech());
    sr.lang = lang;
    sr.onresult = (e: any) =>
      T((text + " " + e.results[0][0].transcript).trim());
    sr.onerror = () =>
      E("Could not hear you. Allow microphone access or type instead.");
    sr.onend = () => V(false);
    try {
      sr.start();
      E("");
      V(true);
    } catch {
      E("Dictation unavailable. Try typing instead.");
    }
  }
  const quick = group === "Quick log",
    parse = parseQuick(text),
    data = quick ? { ...row, ...parse } : form;
  function update(k: string, v: string | number) {
    const next = { ...form, [k]: v };
    if ((k === "bed" || k === "wake") && next.bed && next.wake) {
      const mins = (v: any) => Number(v.slice(0, 2)) * 60 + Number(v.slice(-2));
      next.sleep = +(
        ((mins(next.wake) - mins(next.bed) + 1440) % 1440) /
        60
      ).toFixed(2);
    }
    F(next);
  }
  const info: Record<string, string> = {
    Measurements:
      "Use readings from your scale, monitor or lab report. LifeSync does not measure vital signs.",
    Movement:
      "Enter the daily total from your phone, or start a walk on Today.",
    Sleep:
      "Times estimate time in bed. Adjust total sleep to exclude time awake.",
    Hydration: "Enter your daily total, including previous drinks.",
    Morning:
      (prev.exercise || prev.training
        ? "Yesterday you logged a workout. How do you feel today? "
        : "") + "Skip any question. Rate from 1 (low) to 5 (high).",
    Evening: "Skip any question. Rate from 1 (low) to 5 (high).",
    Mood: "Use 1 for low and 5 for high. Tap again to clear.",
    Training:
      "Rate soreness and recovery from 1 (low) to 5 (high). Active minutes are the daily total.",
    "Screen time":
      "Copy totals from Screen Time or Digital Wellbeing. Browsers cannot read all-day app usage.",
  };
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        save(data);
      }}
    >
      {quick ? (
        <>
          <small>
            Enter several daily totals together. Review what was recognised
            before saving. Unrecognised text is ignored.
          </small>
          <textarea
            aria-label="Quick log"
            value={text}
            maxLength={1200}
            rows={3}
            onChange={(e) => T(e.target.value)}
            placeholder="6000 steps, 1.5 L, slept 7 hours, 30 minutes, lunch dosa, mood 4"
          />
          <div className="row">
            <button type="button" className="btn second" onClick={speech}>
              <Mic size={18} />
              {voice ? "Stop" : "Dictate"}
            </button>
            <select
              aria-label="Voice language"
              value={lang}
              onChange={(e) => L(e.target.value)}
            >
              <option value="en-IN">English</option>
              <option value="ta-IN">தமிழ்</option>
            </select>
          </div>
          <small>
            Voice uses your browser’s speech service and may send audio to its
            provider. Tamil supports basic quantities. Use digits for numbers.
          </small>
          {error && <small role="alert">{error}</small>}
          <b>Daily values to replace</b>
          {Object.entries(parse).map(([k, v]) => (
            <div className="row between" key={k}>
              <span>{metrics[k]?.[0] || titles[k]}</span>
              <b>
                {v} {metrics[k]?.[1]}
              </b>
            </div>
          ))}
          {!Object.keys(parse).length && (
            <small>Try “250 ml, 4200 steps” or “breakfast idli”.</small>
          )}
        </>
      ) : group === "Habits" ? (
        <>
          {profile.habits.map((h) => (
            <label className="check" key={h}>
              <input
                type="checkbox"
                checked={!!form["habit:" + h]}
                onChange={(e) =>
                  update("habit:" + h, e.target.checked ? 1 : "")
                }
              />
              {h}
            </label>
          ))}
          <small>Manage your list in Profile.</small>
        </>
      ) : (
        <>
          {info[group] && <small>{info[group]}</small>}
          {group === "Hydration" && (
            <div className="row">
              {Array.from(new Set([profile.glass, 250, 500, 750]))
                .slice(0, 3)
                .map((x) => (
                  <button
                    type="button"
                    key={x}
                    className="pill"
                    onClick={() => update("water", Number(form.water || 0) + x)}
                  >
                    +{x} ml
                  </button>
                ))}
            </div>
          )}
          {group === "Nutrition" && (
            <small>
              These are whole-day totals. Edit individual plates from Meals.
              Changing a meal note here does not recalculate nutrition.
            </small>
          )}
          {group === "Nutrition" &&
            ["breakfast", "lunch", "dinner", "snack"].some((k) => prev[k]) && (
              <button
                type="button"
                className="link"
                onClick={() =>
                  F({
                    ...form,
                    ...Object.fromEntries(
                      ["breakfast", "lunch", "dinner", "snack"]
                        .filter((k) => prev[k])
                        .map((k) => [k, prev[k]]),
                    ),
                  })
                }
              >
                Copy yesterday’s meals
              </button>
            )}
          {(group === "Morning" && (prev.exercise || prev.training)
            ? [...fields[group], "soreness", "recovery"]
            : group === "Evening" && Number(form.stress) >= 4
              ? [...fields[group], "moodNote"]
              : fields[group]
          )?.map((k) => {
            const m = metrics[k];
            if (m?.[1] === "/5")
              return (
                <div key={k}>
                  <label>{m[0]}</label>
                  <div className="seg rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={form[k] === n}
                        onClick={() => update(k, form[k] === n ? "" : n)}
                        className={form[k] === n ? "on" : ""}
                      >
                        {k === "mood"
                          ? ["😞", "🙁", "😐", "🙂", "😄"][n - 1]
                          : n}
                      </button>
                    ))}
                  </div>
                </div>
              );
            const area = [
              "journal",
              "training",
              "symptoms",
              "measurements",
              "mind",
              "cycle",
            ].includes(k);
            return (
              <label key={k}>
                {m ? m[0] + " (" + m[1] + ")" : titles[k]}
                {area ? (
                  <textarea
                    value={form[k] ?? ""}
                    maxLength={1800}
                    onChange={(e) => update(k, e.target.value)}
                  />
                ) : (
                  <input
                    type={
                      m
                        ? "number"
                        : ["bed", "wake"].includes(k)
                          ? "time"
                          : "text"
                    }
                    min={m ? 0 : undefined}
                    max={m?.[2]}
                    step={m?.[1] === "steps" ? 1 : "any"}
                    maxLength={1800}
                    inputMode={m ? "decimal" : undefined}
                    value={form[k] ?? ""}
                    onChange={(e) =>
                      update(
                        k,
                        m && e.target.value !== ""
                          ? Number(e.target.value)
                          : e.target.value,
                      )
                    }
                  />
                )}
              </label>
            );
          })}
          {group === "Measurements" &&
          profile.height &&
          Number(form.weight) > 0 ? (
            <b>
              BMI ·{" "}
              {(Number(form.weight) / (profile.height / 100) ** 2).toFixed(1)}
            </b>
          ) : null}
        </>
      )}
      <button
        className="btn wide"
        disabled={busy || (quick && (!Object.keys(parse).length || voice))}
      >
        <Check size={18} />
        {busy ? "Saving…" : quick ? "Confirm and save" : "Save entry"}
      </button>
    </form>
  );
}
export function Walk({
  row,
  save,
  busy,
}: {
  row: Entry;
  save: (d: Entry) => void;
  busy: boolean;
}) {
  const [running, run] = useState(false),
    [elapsed, time] = useState(0),
    [steps, S] = useState(0),
    [msg, M] = useState(
      "Keep this page open while walking. Motion-based step counts are estimates.",
    ),
    [detect, enable] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    if (!running) return;
    const since = Date.now() - elapsed * 1000,
      t = setInterval(() => time(Math.floor((Date.now() - since) / 1000)), 500);
    const motion = (e: DeviceMotionEvent) => {
      let g = e.accelerationIncludingGravity;
      if (g?.x == null || g?.y == null || g?.z == null) return;
      M("Motion connected · estimated steps");
      const mag = Math.hypot(g.x, g.y, g.z),
        now = Date.now();
      if (mag > 12.2 && now - last.current > 330) {
        S((s) => s + 1);
        last.current = now;
      }
    };
    if (detect) window.addEventListener("devicemotion", motion);
    return () => {
      clearInterval(t);
      window.removeEventListener("devicemotion", motion);
    };
  }, [running, detect]);
  async function start() {
    try {
      const m = (window as any).DeviceMotionEvent;
      if (
        m &&
        (!m.requestPermission || (await m.requestPermission()) === "granted")
      ) {
        enable(true);
        M("Timer active. Waiting for motion data…");
      } else M("Motion unavailable. Timing only.");
    } catch {
      M("Motion unavailable. Timing only.");
    }
    run(true);
  }
  return (
    <div className="stack">
      <p>{msg}</p>
      <h1>
        {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
      </h1>
      <h3 className="row">
        <Footprints /> {steps} steps
      </h3>
      <button className="btn" onClick={() => (running ? run(false) : start())}>
        {running ? <Pause /> : <Play />}
        {running ? "Pause" : elapsed ? "Resume" : "Start walk"}
      </button>
      <button
        disabled={busy || !elapsed || running}
        className="btn second"
        onClick={() =>
          save({
            ...row,
            active: +(Number(row.active || 0) + elapsed / 60).toFixed(2),
            ...(steps
              ? {
                  steps: Number(row.steps || 0) + steps,
                  source: "Includes motion estimates",
                }
              : {}),
          })
        }
      >
        Add walk to daily totals
      </button>
      <small>Pause before saving. Closing this window discards the walk.</small>
    </div>
  );
}
