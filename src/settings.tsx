"use client";
import { useLang, Language } from "./lang";
import { useEffect, useState, useRef } from "react";
import {
  Check,
  Sun,
  Moon,
  Monitor,
  Palette,
  Bell,
  Mail,
  ChevronLeft,
  Trash2,
  Shuffle,
  Plus,
  LockKeyhole,
  CalendarDays,
  UserRound,
  Image as Artwork,
  Settings2,
} from "lucide-react";
import {
  type Options,
  type Profile,
  type Access,
  type Log,
  type Reminder,
  type MailKind,
  mailKinds,
  mailBody,
  permits,
  nowIST,
  accents,
  shift,
  date,
  recap,
  defaults,
} from "./model";
import { Portrait, Gallery, Sticker, gallery } from "./artwork";
import { Modal } from "./modal";
import { applyAppearance } from "./theme";
import { download } from "./compare";
const colors = [
  "#6942dc",
  "#1169be",
  "#047c71",
  "#af357b",
  "#be4c28",
  "#4554bc",
];
const homeArt = [0, 16, 33, 50, 48, 17, 53, 3, 52, 39, 15, 47];
export const fallbackArt = (i: number) => homeArt[i] ?? 48;
export function Switch({
  name,
  value,
  change,
  disabled = false,
}: {
  name: string;
  value: boolean;
  change: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={name}
      aria-checked={value}
      disabled={disabled}
      className="switch"
      onClick={() => change(!value)}
    >
      <i />
    </button>
  );
}
function Swatches({
  values,
  value,
  set,
}: {
  values: string[];
  value: string;
  set: (x: string) => void;
}) {
  return (
    <div className="quickrow">
      {values.map((v) => (
        <button
          type="button"
          key={v}
          aria-label={"Colour " + v}
          className="swatch"
          aria-pressed={v === value}
          style={{ background: "#" + v }}
          onClick={() => set(v)}
        >
          {v === value && <Check size={18} />}
        </button>
      ))}
    </div>
  );
}
function calendarFile(r: Reminder) {
  const now = Date.now(),
    k = nowIST(now);
  let start = new Date(k + "T" + r.time + ":00+05:30");
  while (
    start.getTime() <= now ||
    (r.weekdays && [0, 6].includes(date(nowIST(+start)).getDay()))
  )
    start = new Date(+start + 86400000);
  const stamp = (t: number) =>
    new Date(t).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const escaped = r.label
    .replace(/[\r\n]/g, " ")
    .replace(/[\\,;]/g, (c) => "\\" + c);
  // Before 05:30 IST the UTC weekday is one day earlier.
  const weekdays = r.time < "05:30" ? "SU,MO,TU,WE,TH" : "MO,TU,WE,TH,FR";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LifeSync//Reminder//EN",
    "BEGIN:VEVENT",
    "UID:" + crypto.randomUUID() + "@lifesync",
    "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(+start),
    "DURATION:PT5M",
    "SUMMARY:" + escaped,
    "RRULE:FREQ=" + (r.weekdays ? "WEEKLY;BYDAY=" + weekdays : "DAILY"),
    "BEGIN:VALARM",
    "TRIGGER:PT0M",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + escaped,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  download(lines.join("\r\n"), "lifesync-reminder.ics", "text/calendar");
}
import { PushSettings } from "./connections";
export function ReminderListener({ settings }: { settings: Options }) {
  const [due, set] = useState<string[]>([]);
  useEffect(() => {
    const seen = new Set<string>();
    function check() {
      const time = new Date(Date.now() + 19800000).toISOString(),
        hhmm = time.slice(11, 16),
        weekend = [0, 6].includes(date(time.slice(0, 10)).getDay());
      for (const [index, r] of settings.reminders.entries()) {
        const id = "ls-rem-" + time.slice(0, 10) + index + r.time;
        if (
          !r.enabled ||
          r.time !== hhmm ||
          (weekend && r.weekdays) ||
          seen.has(id) ||
          sessionStorage.getItem(id)
        )
          continue;
        seen.add(id);
        sessionStorage.setItem(id, "1");
        set((old) => [...old, r.label]);
        if (
          "Notification" in window &&
          Notification.permission === "granted" &&
          localStorage.getItem("ls-alerts") === "1"
        ) {
          try {
            if (!localStorage.getItem("ls-background"))
              new Notification("LifeSync", {
                body: "Time for your check-in.",
                icon: "/favicon.svg",
              });
          } catch {}
        }
      }
    }
    check();
    const timer = setInterval(check, 10000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [settings]);
  return due.length ? (
    <aside className="toast row" role="status">
      <Bell size={18} />
      {due.join(" · ")}
      <button onClick={() => set([])}>Dismiss</button>
    </aside>
  ) : null;
}
const sections = ["Appearance", "Avatar", "Habit art", "Reminders", "Email"];
const symbols = [Palette, UserRound, Artwork, Bell, Mail];
type Props = {
  value: Options;
  profile: Profile;
  access: Access;
  demo: boolean;
  save: (x: Options) => Promise<void>;
  back: () => void;
  log: Log;
  mailReady: boolean;
  initial: string;
};
export function Settings({
  value,
  profile,
  access,
  demo,
  save,
  back,
  log,
  mailReady,
  initial,
}: Props) {
  const { t: tr } = useLang();
  const [o, set] = useState(value),
    [tab, T] = useState(initial || sections[0]),
    [target, H] = useState(profile.habits[0] || ""),
    [preview, V] = useState<MailKind>(),
    [error, E] = useState(""),
    [busy, wait] = useState(false),
    [notif, N] = useState(false),
    [feedback, F] = useState("");
  const change = (v: Partial<Options>) => {
    E("");
    set({ ...o, ...v });
  };
  const face = (v: Partial<Options["avatar"]>) =>
    change({ portrait: true, avatar: { ...o.avatar, ...v } });
  const modify = (i: number, v: Partial<Reminder>) =>
    change({
      reminders: o.reminders.map((r, j) => (i === j ? { ...r, ...v } : r)),
    });

  const appearanceRev = useRef(0);
  const [syncing, sync] = useState(false);
  function appearance(patch: Partial<Options>) {
    const next = { ...o, ...patch };
    set(next);
    E("");
    applyAppearance(next);
    sync(true);
    const rev = ++appearanceRev.current;
    save({
      ...value,
      theme: next.theme,
      color: next.color,
      compact: next.compact,
      widgets: next.widgets,
    })
      .catch((e) => {
        if (rev === appearanceRev.current) {
          E(e.message);
          set((cur) => ({
            ...cur,
            theme: value.theme,
            color: value.color,
            compact: value.compact,
            widgets: value.widgets,
          }));
        }
      })
      .finally(() => {
        if (rev === appearanceRev.current) sync(false);
      });
  }
  const equal = (a: unknown, b: unknown): boolean =>
    a === b ||
    (!!a &&
      !!b &&
      typeof a === "object" &&
      typeof b === "object" &&
      Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every(
        (k) => Object.hasOwn(b, k) && equal((a as any)[k], (b as any)[k]),
      ));
  const changed = !equal(value, o);
  useEffect(() => {
    if (!changed || syncing) return;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [changed, syncing]);

  useEffect(() => {
    N(
      localStorage.getItem("ls-alerts") === "1" &&
        "Notification" in window &&
        Notification.permission === "granted",
    );
  }, []);

  const saveNow = async () => {
    wait(true);
    E("");
    try {
      if (o.reminders.some((r) => !r.label.trim() || !r.time))
        throw Error("Give every reminder a name and time.");
      const clean = {
        ...o,
        pantry: o.pantry
          ? {
              ...o.pantry,
              routines: o.pantry.routines.map((r) => {
                const reminder = o.reminders.find((x) => x.routineId === r.id);
                return reminder
                  ? { ...r, time: reminder.time, weekdays: reminder.weekdays }
                  : r;
              }),
            }
          : undefined,
        reminders: o.reminders.map((r) => ({ ...r, label: r.label.trim() })),
      };
      await save(clean);
      set(clean);
    } catch (e) {
      E((e as Error).message);
    } finally {
      wait(false);
    }
  };
  async function permission(yes: boolean) {
    F("");
    if (yes) {
      try {
        if (
          !("Notification" in window) ||
          (await Notification.requestPermission()) !== "granted"
        )
          throw Error();
      } catch {
        return F(
          "Browser alerts are unavailable. Use Add to calendar for phone reminders.",
        );
      }
    }
    localStorage.setItem("ls-alerts", yes ? "1" : "0");
    N(yes);
  }
  const period =
    preview === "Weekly" ? "Week" : preview === "Annual" ? "Year" : "Month";
  const digest = recap(log, profile, nowIST(), period);
  const limit = access.limit;
  return (
    <div className="stack settings">
      <div className="row between controls">
        <div>
          <button className="link row" onClick={back}>
            <ChevronLeft size={17} />
            Profile
          </button>
          <h1>{tr("Settings")}</h1>
        </div>
        <a href="/pricing" className="pill">
          {access.name}
          {access.name === "Trial"
            ? " · " +
              access.days +
              (access.days === 1 ? " day left" : " days left")
            : ""}
        </a>
      </div>
      <div className="settingsgrid">
        <div>
          <section className="card settingsnav">
            {sections.map((s, i) => {
              const Icon = symbols[i];
              return (
                <button
                  key={s}
                  onClick={() => T(s)}
                  className={tab === s ? "current" : ""}
                >
                  <Icon size={20} />
                  {tr(s)}
                </button>
              );
            })}
          </section>
        </div>
        <div className="stack">
          <section className="card stack settingpanel">
            {tab === "Appearance" && (
              <>
                <div className="row between controls">
                  <h2>
                    {tr("Make it yours", "உங்கள் விருப்பம்", "अपनी पसंद")}
                  </h2>
                  <Language />
                </div>
                <p>Appearance saves automatically across LifeSync.</p>
                <div className="modegrid">
                  {["Light", "Dark", "System"].map((t, i) => {
                    const Icon = [Sun, Moon, Monitor][i];
                    return (
                      <button
                        aria-pressed={o.theme === t}
                        key={t}
                        onClick={() => appearance({ theme: t })}
                      >
                        <div className={"modescreen screen" + i}>
                          <div>
                            <span />
                            <i />
                            <i />
                          </div>
                        </div>
                        <b className="row">
                          <Icon size={17} />
                          {t}
                        </b>
                      </button>
                    );
                  })}
                </div>
                <h3>Accent colour</h3>
                <div className="quickrow">
                  {accents.map((a, i) => (
                    <button
                      key={a}
                      disabled={!access.level && i !== 0}
                      onClick={() => appearance({ color: a })}
                      aria-pressed={o.color === a}
                      className="hue"
                    >
                      <i className="swatch" style={{ background: colors[i] }}>
                        {o.color === a && <Check size={18} />}
                      </i>
                      {a}
                    </button>
                  ))}
                </div>
                {!access.level && (
                  <a className="link" href="/pricing">
                    Unlock five more accents
                  </a>
                )}
                <div className="row between">
                  <div>
                    <b>Compact layout</b>
                    <p>Reduce the space between dashboard cards.</p>
                  </div>
                  <Switch
                    name="Compact layout"
                    value={o.compact}
                    change={(compact) => appearance({ compact })}
                  />
                </div>
                <h3>Today widgets</h3>
                <p>
                  {profile.mode === "Lite"
                    ? "Switch to Standard or Advanced in your profile to display widgets."
                    : "Select up to four. Deselect and add again to change the order."}
                </p>
                <div className="widgetControl">
                  {["steps", "sleep", "water", "mood", "active"].map((k, i) => {
                    const n = o.widgets.indexOf(k);
                    return (
                      <button
                        key={k}
                        aria-pressed={n >= 0}
                        disabled={
                          n >= 0
                            ? o.widgets.length === 1
                            : o.widgets.length >= 4
                        }
                        onClick={() =>
                          appearance({
                            widgets:
                              n >= 0
                                ? o.widgets.filter((w) => w !== k)
                                : [...o.widgets, k],
                          })
                        }
                      >
                        <span>{n >= 0 ? n + 1 : "+"}</span>
                        {["Steps", "Sleep", "Water", "Mood", "Activity"][i]}
                      </button>
                    );
                  })}
                </div>
                <div className="samplecard row">
                  <Sticker n={16} size={72} />
                  <div>
                    <b>Hydration</b>
                    <small>1,250 ml of 2,000 ml · Example</small>
                    <div className="track">
                      <div style={{ width: "62.5%" }} />
                    </div>
                  </div>
                </div>
              </>
            )}
            {tab === "Avatar" && (
              <>
                <div className="row">
                  <Portrait v={o} size={105} />
                  <div>
                    <h2>{profile.name}</h2>
                    <p>Personal profile picture</p>
                  </div>
                </div>
                <div className="seg">
                  <button
                    className={o.portrait ? "on" : ""}
                    onClick={() => change({ portrait: true })}
                  >
                    Cartoon
                  </button>
                  <button
                    className={!o.portrait ? "on" : ""}
                    onClick={() => change({ portrait: false })}
                  >
                    Illustration
                  </button>
                </div>
                {o.portrait ? (
                  <>
                    <div className="row between">
                      <h3>Face</h3>
                      <button
                        onClick={() =>
                          face({ seed: Math.floor(Math.random() * 90000) })
                        }
                        className="link row"
                      >
                        <Shuffle size={17} />
                        New expression
                      </button>
                    </div>
                    <div className="faces">
                      {Array.from({ length: 8 }, (_, i) => i + 3).map((n) => (
                        <button
                          key={n}
                          aria-label={"Face " + n}
                          onClick={() => face({ seed: n })}
                          aria-pressed={o.avatar.seed === n}
                        >
                          <Portrait
                            v={{ ...o, avatar: { ...o.avatar, seed: n } }}
                            size={56}
                          />
                        </button>
                      ))}
                    </div>
                    <div className="row between controls">
                      <label>
                        Hairstyle
                        <select
                          value={o.avatar.style}
                          onChange={(e) => face({ style: +e.target.value })}
                        >
                          <option value={0}>Automatic</option>
                          {Array.from({ length: 45 }, (_, i) => (
                            <option key={i} value={i + 1}>
                              {i < 19 ? "Short " + (i + 1) : "Long " + (i - 18)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="row">
                        <b>Glasses</b>
                        <Switch
                          name="Glasses"
                          value={o.avatar.glasses}
                          change={(glasses) => face({ glasses })}
                        />
                      </div>
                    </div>
                    <b>Skin tone</b>
                    <Swatches
                      values={[
                        "ffe0bc",
                        "f3be94",
                        "e5a477",
                        "cc835b",
                        "a35f43",
                        "7c4231",
                        "4c2924",
                      ]}
                      value={o.avatar.skin}
                      set={(skin) => face({ skin })}
                    />
                    <b>Hair colour</b>
                    <Swatches
                      values={[
                        "241d25",
                        "352338",
                        "553026",
                        "985938",
                        "ca9455",
                        "9a979c",
                        "7752b8",
                      ]}
                      value={o.avatar.hair}
                      set={(hair) => face({ hair })}
                    />
                    <b>Background</b>
                    <Swatches
                      values={[
                        "e9e3ff",
                        "bfe4ff",
                        "cdedcd",
                        "ffdadf",
                        "ffdcaa",
                        "bfc4ff",
                      ]}
                      value={o.avatar.background}
                      set={(background) => face({ background })}
                    />
                    <small>
                      Created on this device with{" "}
                      <a
                        className="link"
                        href="https://www.dicebear.com/styles/adventurer/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        DiceBear Adventurer
                      </a>
                      , adapted from Lisa Wischofsky’s design under{" "}
                      <a
                        className="link"
                        href="https://creativecommons.org/licenses/by/4.0/"
                      >
                        CC BY 4.0
                      </a>
                      .
                    </small>
                  </>
                ) : (
                  <Gallery
                    value={o.illustration}
                    pick={(illustration) => change({ illustration })}
                  />
                )}
              </>
            )}
            {tab === "Habit art" && (
              <>
                <h2>Habit illustrations</h2>
                <p>
                  Choose a habit, then pick a picture for its daily checklist.
                </p>
                {profile.habits.length ? (
                  <>
                    <div className="quickrow">
                      {profile.habits.map((h, i) => (
                        <button
                          key={h}
                          className={
                            "choiceart " + (target === h ? "picked" : "")
                          }
                          onClick={() => H(h)}
                        >
                          <Sticker
                            n={
                              Object.hasOwn(o.artwork, h)
                                ? o.artwork[h]
                                : [37, 4, 49][i % 3]
                            }
                            size={36}
                          />
                          {h}
                        </button>
                      ))}
                    </div>
                    <Gallery
                      value={
                        Object.hasOwn(o.artwork, target)
                          ? o.artwork[target]
                          : [37, 4, 49][profile.habits.indexOf(target) % 3]
                      }
                      pick={(n) =>
                        change({ artwork: { ...o.artwork, [target]: n } })
                      }
                    />
                  </>
                ) : (
                  <button className="link" onClick={back}>
                    Add a habit in Edit profile
                  </button>
                )}
              </>
            )}
            {tab === "Reminders" && (
              <>
                <div className="row between">
                  <h2>Daily reminders</h2>
                  <b>
                    {o.reminders.length} / {limit}
                  </b>
                </div>
                <p>
                  Pick times in India time (IST). Save changes before leaving.
                  Enable background alerts or add reminders to your calendar for
                  delivery when the page is closed.
                </p>
                {o.reminders.map((r, i) => (
                  <div key={i} className="reminder stack">
                    <div className="row">
                      <input
                        aria-label={"Reminder " + (i + 1)}
                        value={r.label}
                        maxLength={55}
                        onChange={(e) => modify(i, { label: e.target.value })}
                      />
                      <Switch
                        name={"Enable reminder " + (i + 1)}
                        value={r.enabled}
                        change={(enabled) => modify(i, { enabled })}
                      />
                      <button
                        className="icon"
                        aria-label="Remove reminder"
                        onClick={() =>
                          change({
                            reminders: o.reminders.filter((_, j) => i !== j),
                          })
                        }
                      >
                        <Trash2 size={19} />
                      </button>
                    </div>
                    <div className="two">
                      <input
                        type="time"
                        aria-label="Reminder time"
                        value={r.time}
                        onChange={(e) => modify(i, { time: e.target.value })}
                      />
                      <select
                        aria-label="Repeat"
                        value={r.weekdays ? "weekdays" : "daily"}
                        onChange={(e) =>
                          modify(i, { weekdays: e.target.value === "weekdays" })
                        }
                      >
                        <option value="daily">Every day</option>
                        <option value="weekdays">Weekdays</option>
                      </select>
                    </div>
                    <button
                      className="link row"
                      disabled={!r.time || !r.label.trim() || !r.enabled}
                      onClick={() => calendarFile(r)}
                    >
                      <CalendarDays size={17} />
                      Add to calendar
                    </button>
                  </div>
                ))}
                {o.reminders.length < limit ? (
                  <button
                    className="btn second"
                    onClick={() =>
                      change({
                        reminders: [
                          ...o.reminders,
                          {
                            label:
                              ["Drink water", "Go for a walk", "Wind down"][
                                o.reminders.length
                              ] || "Daily check-in",
                            time:
                              ["09:00", "17:00", "21:30"][o.reminders.length] ||
                              "12:00",
                            enabled: true,
                            weekdays: false,
                          },
                        ],
                      })
                    }
                  >
                    <Plus size={18} />
                    Add reminder
                  </button>
                ) : limit < 8 ? (
                  <a href="/pricing" className="link">
                    Compare reminder limits
                  </a>
                ) : null}
                <div className="row between">
                  <div>
                    <b>Alerts while the page is open</b>
                    <p>
                      Optional on this device. Calendar events are separate
                      copies.
                    </p>
                  </div>
                  <Switch
                    name="Browser notifications"
                    value={notif}
                    change={permission}
                  />
                </div>
                {feedback && <small>{feedback}</small>}
                <PushSettings demo={demo} />
              </>
            )}
            {tab === "Email" && (
              <>
                <div className="row">
                  <Sticker n={55} size={68} />
                  <h2>Email preferences</h2>
                </div>
                <p>
                  Choose what goes to your sign-in address. Digests include goal
                  completion counts for manual entries in the last complete
                  period. Previews use your current period and include imports.
                  Journal notes and medical records stay out of emails.
                </p>
                <small className="notice">
                  {demo
                    ? "Demo previews only. No email will be sent."
                    : mailReady
                      ? "Email delivery is configured. You can opt out here at any time."
                      : "Preferences and previews work now. Delivery is off until the sender is enabled."}
                </small>
                {mailKinds.map((kind, i) => {
                  const allowed = permits(access.level, kind);
                  return (
                    <div className="row between mailpref" key={kind}>
                      <div>
                        <b>
                          {kind}
                          {i ? " progress" : ""}
                        </b>
                        <p>
                          {
                            [
                              "LifeSync tips on the 15th",
                              "Every Monday for the previous week",
                              "On the 1st for the previous month",
                              "Each January for the previous year",
                            ][i]
                          }
                        </p>
                        <button className="link" onClick={() => V(kind)}>
                          Preview
                        </button>
                      </div>
                      {allowed ? (
                        <Switch
                          name={kind + " email"}
                          value={o.mail.includes(kind)}
                          change={(yes) =>
                            change({
                              mail: yes
                                ? [...o.mail, kind]
                                : o.mail.filter((x) => x !== kind),
                            })
                          }
                        />
                      ) : (
                        <a className="link row" href="/pricing">
                          <LockKeyhole size={15} />
                          {i === 1 ? "Monthly" : "Annual"}
                        </a>
                      )}
                    </div>
                  );
                })}
                <button className="link" onClick={() => change({ mail: [] })}>
                  Turn off all email
                </button>
              </>
            )}
          </section>
          <div className="card row between savebar">
            {error ? (
              <small role="alert">{error}</small>
            ) : (
              <small>
                {syncing
                  ? "Saving appearance…"
                  : changed
                    ? "Unsaved changes"
                    : demo
                      ? "Appearance saved on this device."
                      : "Settings up to date"}
              </small>
            )}
            <button
              className="btn compact"
              onClick={saveNow}
              disabled={busy || syncing || !changed}
            >
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </div>
      {preview && (
        <Modal title={preview + " preview"} close={() => V(undefined)}>
          {preview === "Newsletter" ? (
            <p style={{ whiteSpace: "pre-wrap" }}>
              {mailBody(log, profile, nowIST(), preview)}
            </p>
          ) : (
            <div className="stack">
              <h3>{digest.title}</h3>
              <small>
                So far · {digest.coverage} of {digest.days} days logged
              </small>
              {digest.goals.map((g) => (
                <div key={g.key}>
                  <b>
                    {g.label} ·{" "}
                    {g.avg == null ? "No entries" : g.pct + "% of target"}
                  </b>
                  <div className="track">
                    <div style={{ width: Math.min(g.pct, 100) + "%" }} />
                  </div>
                  <small>
                    {g.count
                      ? g.avg!.toFixed(1) +
                        " " +
                        g.unit +
                        " daily average · " +
                        g.met +
                        " of " +
                        g.count +
                        " logged days on target"
                      : "Log this metric to see your progress."}
                  </small>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
