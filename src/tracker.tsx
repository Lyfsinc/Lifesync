"use client";
import { useLang, Language } from "./lang";
import { FoodSummary, FoodHub, foodRoutes } from "./food";
import { Coach, Explore, spaces } from "./wellness";
import { Family, Claims, services } from "./groups";
import { Settings, ReminderListener, fallbackArt } from "./settings";
import { applyAppearance, currentAppearance } from "./theme";
import { Portrait, Sticker } from "./artwork";
import { Settings as Cog, ShieldCheck } from "lucide-react";
import {
  type Access,
  defaults,
  trial,
  eligibleOptions,
  type Options,
} from "./model";
import { Membership } from "./billing";
import { useState, useEffect, useRef } from "react";
import {
  House,
  ChartNoAxesCombined,
  Trophy,
  UserRound,
  CalendarDays,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Check,
  Mic,
  Sun,
  Moon,
  Footprints,
  Droplet,
  History,
  Trash2,
  LogOut,
  Download,
  NotebookPen,
  Heart,
  Clock,
  Utensils,
  Smartphone,
  Dumbbell,
  Stethoscope,
  Flower2,
  Ruler,
  LayoutGrid,
  Pencil,
  Smile,
  Leaf,
  LockKeyhole,
} from "lucide-react";
import {
  pattern,
  base,
  choices,
  nowIST,
  sample,
  period,
  fmt,
  shift,
  tidy,
  version,
  validDay,
  clock,
  num,
  metrics,
  rangeData,
  type Entry,
  type Log,
  type Profile,
  type Prize,
} from "./model";
import { Art, Brand, prices } from "./ui";
import { Modal } from "./modal";
import { EntryForm, Walk, fields } from "./entries";
import { Rewards, api } from "./rewards";
import { Preferences } from "./profile";
import { Compare, download } from "./compare";
import "./tracker.css";
import { Connections, Install } from "./connections";
import { connect, removePush } from "./backend";
import { merged, manualOnly, type Imports } from "./sources";
import { drafts, clearDrafts } from "./drafts";
import { SyncBanner } from "./offline";
import { CloudCheck, WifiOff } from "lucide-react";
import { useMemo } from "react";
const tabs = ["Today", "History", "Performance", "Rewards", "Profile"];
const icons = [House, History, ChartNoAxesCombined, Trophy, UserRound];
const catIcons = [
  Footprints,
  Droplet,
  Moon,
  Smile,
  Leaf,
  Utensils,
  Smartphone,
  Dumbbell,
  Stethoscope,
  Flower2,
  Ruler,
  NotebookPen,
];
const tiles = [
  ["steps", "Movement", 0],
  ["sleep", "Sleep", 1],
  ["water", "Hydration", 2],
  ["mood", "Mood", 3],
  ["active", "Training", 4],
] as const;
const notice = (e: unknown) =>
  e instanceof Error ? e.message : "Unable to save. Please retry.";
export default function Tracker({
  demo = false,
  operator = false,
  logout,
}: {
  demo?: boolean;
  operator?: boolean;
  logout?: string;
}) {
  const { t: tr } = useLang();
  const [foodPane, setFoodPane] = useState(0);
  const [settings, O] = useState<Options>(defaults),
    [access, X] = useState<Access>(trial),
    [mailReady, MR] = useState(false),
    [startTab, ST] = useState("Appearance");
  const [profile, P] = useState<Profile>();
  const settingsRev = useRef(0);
  const pending = useRef(Promise.resolve());
  const saved = useRef<Options>(defaults);
  const changeNum = useRef(0);
  useEffect(() => {
    if (profile) applyAppearance(settings);
  }, [settings, profile]);
  async function saveOptions(o: Options) {
    const num = ++changeNum.current;
    applyAppearance(o);
    const job = pending.current.then(async () => {
      if (!demo) {
        const r = await api({
          action: "settings",
          settings: o,
          rev: settingsRev.current,
        });
        settingsRev.current = r.rev;
        saved.current = r.settings;
      } else saved.current = o;
    });
    pending.current = job.catch(() => {});
    try {
      await job;
      if (num === changeNum.current) {
        O(saved.current);
        msg(demo ? "Demo settings updated" : "Settings saved");
      }
    } catch (error) {
      if (num === changeNum.current) {
        applyAppearance(saved.current);
        O({ ...saved.current });
        msg(notice(error));
      }
      throw error;
    }
  }
  function setup(which = "Appearance") {
    ST(which);
    go("Settings");
  }
  const [ready, loaded] = useState(false),
    [tab, tabSet] = useState("Today"),
    [modal, open] = useState(""),
    [manual, store] = useState<Log>({}),
    [imports, setImports] = useState<Imports>({}),
    [online, net] = useState(navigator.onLine),
    [count, queued] = useState(0),
    [uid, setUid] = useState(""),
    [linked, L] = useState(false),
    [synced, SY] = useState(""),
    [toast, msg] = useState(""),
    [busy, wait] = useState(false),
    [syncingLog, setSyncingLog] = useState(false),
    [fatal, fail] = useState(""),
    [alias, A] = useState(""),
    [awards, W] = useState<Prize[]>([]),
    [admin, adminSet] = useState(false),
    [plan, planSet] = useState("Free"),
    [today, day] = useState(nowIST()),
    [key, K] = useState(nowIST()),
    [erase, confirm] = useState(""),
    [proposed, propose] = useState(""),
    [limit, expand] = useState(25),
    [entryError, E] = useState(""),
    [expanded, show] = useState(false);
  const log = useMemo(() => merged(imports, manual), [imports, manual]);
  useEffect(() => {
    const onlineChange = () => net(navigator.onLine);
    window.addEventListener("online", onlineChange);
    window.addEventListener("offline", onlineChange);
    return () => {
      window.removeEventListener("online", onlineChange);
      window.removeEventListener("offline", onlineChange);
    };
  }, []);
  const rev = useRef(0),
    revisions = useRef<Record<string, number>>({}),
    initialName = useRef(""),
    lock = useRef(false),
    dateRef = useRef(nowIST());
  useEffect(() => {
    const route = () => {
      const hash = location.hash.slice(1).replaceAll("%20", " ").toLowerCase();
      if (foodRoutes.includes(hash)) setFoodPane(foodRoutes.indexOf(hash));
      if (
        spaces.slice(1).some((x) => x.toLowerCase() === hash && x !== "Meals")
      )
        K(nowIST());
      tabSet(
        foodRoutes.includes(hash)
          ? "Meals"
          : hash === "settings"
            ? "Settings"
            : [...tabs, ...spaces].find((x) => x.toLowerCase() === hash) ||
              "Today",
      );
      open(
        [...choices, "Quick log", "Walk timer"].find(
          (x) => x.toLowerCase() === hash,
        ) || "",
      );
      window.scrollTo(0, 0);
    };
    route();
    if (demo) {
      X({ ...trial(), name: "Sample", end: null });
      saved.current = { ...defaults, ...currentAppearance() };
      O(saved.current);
      sessionStorage.removeItem("sampleFamily");
      P({ ...base, name: "Maya" });
      store(sample(nowIST()));
      A("MayaMoves");
      loaded(true);
    } else
      api()
        .then((x) => {
          initialName.current = x.name.slice(0, 36);
          P(x.profile || undefined);
          rev.current = x.rev;
          revisions.current = x.revisions;
          store(x.log);
          setUid(x.uid);
          L(x.linked);
          SY(x.synced);
          setImports(x.imports || {});
          if (x.profile) {
            localStorage.setItem("ls-last-seat", x.uid);
            drafts(x.uid)
              .then((items) => queued(items.length))
              .catch(() =>
                msg("Offline storage unavailable. Use an online connection."),
              );
            if (x.linked && Date.now() - Date.parse(x.synced) > 900000)
              connect("sync")
                .then(() => api())
                .then((fresh) => {
                  setImports(fresh.imports);
                  SY(fresh.synced);
                })
                .catch(() => msg("Sync paused. Reconnect in Profile."));
          }
          A(x.alias);
          W(x.awards);
          planSet(x.plan);
          adminSet(x.admin);
          MR(x.mailReady);
          if (navigator.onLine)
            services("status")
              .then((r) => MR(r.mail))
              .catch(() => {});
          settingsRev.current = x.settingsRev;
          if (x.access) {
            X(x.access);
            saved.current = eligibleOptions(x.settings, x.access);
            O(saved.current);
          }
          const pref = sessionStorage.getItem("lifesync-plan");
          if (pref && prices.some(([p]) => p === pref)) {
            propose(pref);
            sessionStorage.removeItem("lifesync-plan");
            if (x.profile) open("Plans");
          }
          loaded(true);
        })
        .catch((e) => fail(notice(e)));
    window.addEventListener("hashchange", route);
    const timer = setInterval(() => {
      const d = nowIST();
      if (dateRef.current !== d) {
        const old = dateRef.current;
        dateRef.current = d;
        day(d);
        K((k) => (k === old ? d : k));
        open("");
      }
    }, 15000);
    return () => {
      window.removeEventListener("hashchange", route);
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => msg(""), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const row = log[key] || {},
    all = Object.keys(log).sort().reverse(),
    has = !!Object.keys(row).length;
  const setDate = (x: string) => {
    if (validDay(x) && x <= today && x >= "1900-01-01") {
      K(x);
      show(false);
    }
  };
  function go(t: string) {
    tabSet(t);
    if (spaces.includes(t) && t !== "Meals") K(today);
    if (t === "Meals") setFoodPane(0);
    location.hash = t.toLowerCase();
    window.scrollTo(0, 0);
  }
  function close() {
    if (!lock.current) {
      if (
        [
          "quick%20log",
          "walk%20timer",
          ...choices.map((x) => encodeURIComponent(x.toLowerCase())),
        ].includes(location.hash.slice(1).toLowerCase())
      )
        history.replaceState(null, "", location.pathname + "#today");
      open("");
      E("");
      confirm("");
    }
  }
  async function perform(fn: () => Promise<void>): Promise<boolean> {
    if (syncingLog) {
      msg("Sync in progress. Try again in a moment.");
      return false;
    }
    if (lock.current) return false;
    lock.current = true;
    wait(true);
    E("");
    try {
      await fn();
      return true;
    } catch (e) {
      if (modal || !profile) E(notice(e));
      else msg(notice(e));
      return false;
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  function save(data: Entry) {
    return perform(async () => {
      const removing = modal === "Remove day";
      const next = manualOnly(tidy(data), manual[key] || {}, row);
      let local = false;
      if (!Object.keys(next).length && !has) {
        open("");
        return;
      }
      if (!demo) {
        if (removing && (count || !navigator.onLine))
          throw Error("Reconnect and sync your drafts before removing a day.");
        try {
          if (!navigator.onLine || count) throw Error("offline");
          revisions.current[key] = (
            await api({
              action: removing ? "clearDay" : "entry",
              day: key,
              data: next,
              rev: revisions.current[key] || 0,
            })
          ).rev;
          if (removing)
            setImports((old) => {
              const copy = structuredClone(old);
              for (const src of Object.values(copy)) delete src[key];
              return copy;
            });
        } catch (err) {
          if (
            removing ||
            !(err instanceof Error) ||
            !/offline|reach your pilot/.test(err.message)
          )
            throw err;
          try {
            const list = await drafts(uid, (items) => [
              ...items,
              { day: key, before: manual[key] || {}, after: next },
            ]);
            queued(list.length);
            local = true;
          } catch {
            throw Error(
              "Unable to save offline. Keep this entry open and reconnect.",
            );
          }
        }
      }
      const copy = { ...manual };
      if (Object.keys(next).length) copy[key] = next;
      else delete copy[key];
      store(copy);
      if (location.hash && tab === "Today")
        history.replaceState(null, "", location.pathname + "#today");
      open("");
      msg(
        local
          ? "Saved offline · sync when connected"
          : removing
            ? "Entry removed"
            : "Daily log updated",
      );
    });
  }
  function savePrefs(p: Profile) {
    perform(async () => {
      if (!demo) {
        const res = await api({
          action: "profile",
          profile: p,
          rev: rev.current,
        });
        rev.current = res.rev;
        p = res.profile;
        localStorage.setItem("ls-last-seat", uid);
        if (!profile) X({ ...trial(), name: "Pilot", days: 0, end: null });
      }
      P(p);
      open(!profile && proposed ? "Plans" : "");
      msg(profile ? "Profile updated" : "Welcome, " + p.name);
    });
  }
  if (!ready)
    return (
      <div className="loading">
        <Brand />
        <p>{fatal || "Opening your tracker…"}</p>
        {fatal && (
          <a href="/login" className="btn">
            Go to login
          </a>
        )}
      </div>
    );
  if (!profile)
    return (
      <main className="setup">
        <Brand />
        <div className="row">
          {operator && (
            <a className="link" href="/admin">
              Company dashboard
            </a>
          )}
          <a className="link" href="/logout">
            Sign out
          </a>
        </div>
        <div className="card stack">
          <h1>Make it yours</h1>
          <Preferences
            init
            p={{ ...base, name: initialName.current }}
            busy={busy}
            save={savePrefs}
          />
          {entryError && <small role="alert">{entryError}</small>}
        </div>
      </main>
    );
  const pr = profile;
  const week = period(key, "Week"),
    summary = rangeData(log, week.start, key),
    insight = pattern(log, key),
    prev = log[shift(key, -1)] || {};
  const actions = (list: string[]) => (
    <div className="actionGrid">
      {list.map((x) => {
        const i = choices.indexOf(x),
          Icon = catIcons[i];
        return (
          <button key={x} onClick={() => open(x)}>
            <Sticker n={fallbackArt(i)} size={42} />
            {tr(x)}
          </button>
        );
      })}
    </div>
  );
  const checklist = (
    <div className="card stack">
      <div className="row between">
        <h3>{tr("Daily habits")}</h3>
        <button className="link" onClick={() => open("Edit profile")}>
          Edit
        </button>
      </div>
      {pr.habits.map((h, i) => (
        <button
          key={h}
          role="checkbox"
          aria-checked={!!row["habit:" + h]}
          className={"habit row " + (row["habit:" + h] ? "done" : "")}
          disabled={busy}
          onClick={() =>
            save({ ...row, ["habit:" + h]: row["habit:" + h] ? "" : 1 })
          }
        >
          <span>{!!row["habit:" + h] && <Check size={15} />}</span>
          <Sticker
            n={
              Object.hasOwn(settings.artwork, h)
                ? settings.artwork[h]
                : [37, 4, 49][i % 3]
            }
            size={34}
          />{" "}
          {h}
        </button>
      ))}
      {!pr.habits.length && (
        <button onClick={() => open("Edit profile")} className="link">
          Create a habit
        </button>
      )}
    </div>
  );
  const periodInfo = (
    <div className="card stack">
      <div className="row between">
        <h3>{tr("This week")}</h3>
        <button className="link" onClick={() => go("Performance")}>
          Compare
        </button>
      </div>
      <div className="week">
        {Array.from({ length: 7 }, (_, i) => {
          const d = shift(week.start, i);
          return (
            <button
              key={i}
              disabled={d > today}
              onClick={() => setDate(d)}
              className={d === key ? "chosen" : ""}
            >
              <small>{"MTWTFSS"[i]}</small>
              <span>{log[d] ? <Check size={16} /> : d.slice(-2)}</span>
            </button>
          );
        })}
      </div>
      <small>
        {summary.coverage} logged {summary.coverage === 1 ? "day" : "days"}{" "}
        through {fmt(key)}.{" "}
        {summary.get("steps") != null
          ? num(Math.round(summary.get("steps")!)) + " steps per recorded day."
          : "Every entry helps build your comparison."}
      </small>
    </div>
  );
  return (
    <div className="dash">
      <ReminderListener settings={settings} />
      {demo && (
        <div className="demoBar">
          Demo · sample data resets on refresh <a href="/app">Open tracker</a>
        </div>
      )}
      <div className="dashbar">
        <div className="wrap row between">
          <Brand />
          <nav>
            {tabs.map((t, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={t}
                  aria-current={t === tab ? "page" : undefined}
                  className={t === tab ? "current" : ""}
                  onClick={() => go(t)}
                >
                  <Icon size={19} />
                  {tr(t)}
                </button>
              );
            })}
          </nav>
          <div className="row app-tools">
            <Language />
            <button
              aria-label={tr("Settings")}
              className={"icon " + (tab === "Settings" ? "current" : "")}
              onClick={() => setup()}
            >
              <Cog size={22} />
            </button>
            <button
              className="round avatar"
              aria-label="Open profile"
              onClick={() => go("Profile")}
            >
              <Portrait v={settings} size={40} />
            </button>
          </div>
        </div>
      </div>
      <main className="dashmain">
        {!demo && uid && (
          <SyncBanner
            uid={uid}
            count={count}
            changed={queued}
            working={setSyncingLog}
            applied={(latest, revs) => {
              revisions.current = revs;
              store(latest);
              msg("Offline edits synced");
            }}
            online={online}
            busy={busy || !!modal || tab === "Settings"}
          />
        )}
        {access.name === "Paused" && (
          <p className="notice">
            Your account is paused. Logging and challenge enrolment are
            unavailable.
          </p>
        )}
        {tab === "Settings" && (
          <Settings
            profile={pr}
            initial={startTab}
            back={() => go("Profile")}
            value={settings}
            demo={demo}
            access={access}
            save={saveOptions}
            log={log}
            mailReady={mailReady}
          />
        )}
        {spaces.includes(tab) && <Explore tab={tab} go={go} />}
        {tab === "Coach" && (
          <Coach
            key={today}
            today={today}
            profile={pr}
            log={log}
            settings={settings}
            update={saveOptions}
            busy={busy}
            save={save}
          />
        )}
        {tab === "Meals" && (
          <FoodHub
            today={today}
            day={key}
            changeDay={setDate}
            log={log}
            busy={busy}
            save={save}
            initial={foodPane}
            manual={() => open("Nutrition")}
            settings={settings}
            update={saveOptions}
          />
        )}
        {tab === "Family" && <Family today={today} demo={demo} />}
        {tab === "Rewards" && <Claims demo={demo} />}
        {tab === "Today" && (
          <div className="stack">
            <div className="row between controls">
              <h1>
                {key === today
                  ? tr("Hello") + ", " + pr.name
                  : fmt(key, {
                      weekday: "long",
                      day: "numeric",
                      month: "short",
                    })}
              </h1>
              <div className="row navdate">
                <button
                  className="icon"
                  aria-label="Previous day"
                  onClick={() => setDate(shift(key, -1))}
                >
                  <ChevronLeft size={19} />
                </button>
                <label className="choose">
                  <CalendarDays size={17} />
                  {key === today ? "Today, " : ""}
                  {fmt(key, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                  <input
                    type="date"
                    min="1900-01-01"
                    max={today}
                    value={key}
                    aria-label="Log date"
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
                <button
                  className="icon"
                  aria-label="Next day"
                  disabled={key >= today}
                  onClick={() => setDate(shift(key, 1))}
                >
                  <ChevronRight size={19} />
                </button>
              </div>
            </div>
            {!demo && (
              <button className="statusLine row" onClick={() => go("Profile")}>
                {online ? <CloudCheck size={16} /> : <WifiOff size={16} />}
                {!online
                  ? "Offline logging"
                  : linked
                    ? "Google Health · last sync " +
                      new Date(synced).toLocaleString("en-IN")
                    : "Connected data & imports"}
                <ChevronRight size={14} />
              </button>
            )}
            {key !== today && (
              <button className="link" onClick={() => setDate(today)}>
                Return to today
              </button>
            )}
            <div className="todaypic">
              <div>
                <h2>
                  {has
                    ? summary.coverage +
                      " " +
                      (summary.coverage === 1 ? "day" : "days") +
                      " logged this week"
                    : tr("How are you today?")}
                </h2>
                <p>
                  {has && row.active != null
                    ? num(Number(row.active)) +
                      " active minutes logged · Personal goal " +
                      pr.active +
                      " min"
                    : has
                      ? "Add to your log whenever you like."
                      : tr(
                          "Start with a check-in or log several things at once.",
                          "ஒரே நேரத்தில் பல பதிவுகளைச் சேர்க்கலாம்.",
                          "एक साथ कई चीज़ें दर्ज कर सकते हैं।",
                        )}
                </p>
                <div className="row">
                  <button className="btn" onClick={() => open("Quick log")}>
                    <Mic size={18} />
                    {tr("Quick log")}
                  </button>
                  <button
                    className="btn second"
                    onClick={() => open("Add entry")}
                  >
                    <Plus size={18} />
                    {tr("Add entry")}
                  </button>
                </div>
              </div>
            </div>
            {pr.mode !== "Lite" && (
              <div
                className="tilegrid"
                style={
                  {
                    "--widgets": settings.widgets.length,
                  } as React.CSSProperties
                }
              >
                {settings.widgets
                  .map((w) => tiles.find((t) => t[0] === w)!)
                  .map(([field, name, i]) => {
                    const n = row[field] as number | undefined;
                    const goal = field === "mood" ? 5 : pr[field];
                    return (
                      <div key={name} className={"metric tint" + i}>
                        <button onClick={() => open(name)}>
                          <Art n={i} />
                          <b>{tr(metrics[field][0])}</b>
                          {manual[key]?.[field] == null && n != null && (
                            <small className="provenance">
                              {imports.google?.[key]?.[field] != null
                                ? "Google Health"
                                : "CSV"}
                            </small>
                          )}
                          <strong>
                            {n == null
                              ? "—"
                              : field === "sleep"
                                ? clock(n)
                                : field === "mood"
                                  ? [
                                      "",
                                      "Low",
                                      "Down",
                                      "Okay",
                                      "Good",
                                      "Great",
                                    ][n]
                                  : num(n)}
                          </strong>
                          <small>
                            {field === "mood"
                              ? n == null
                                ? "Tap to check in"
                                : n + " of 5"
                              : "Goal · " + num(goal) + " " + metrics[field][1]}
                          </small>
                          <div className="track">
                            <div
                              style={{
                                width:
                                  Math.min(100, ((n || 0) * 100) / goal) + "%",
                              }}
                            />
                          </div>
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
            <div className="dailygrid">
              <div className="stack">
                <div className="card stack">
                  <div className="row between">
                    <h3>{tr("Quick actions")}</h3>
                    <button
                      className="link"
                      onClick={() => open("Edit profile")}
                    >
                      {tr("Customise")}
                    </button>
                  </div>
                  <div className="quickrow">
                    <button
                      className="pill"
                      disabled={busy}
                      onClick={() =>
                        save({
                          ...row,
                          water: Number(row.water || 0) + pr.glass,
                        })
                      }
                    >
                      <Droplet size={18} /> +{pr.glass} ml
                    </button>
                    {key === today && (
                      <button
                        className="pill"
                        onClick={() => open("Walk timer")}
                      >
                        <Footprints size={18} /> {tr("Start walk")}
                      </button>
                    )}
                    {pr.mode !== "Lite" && (
                      <>
                        <button
                          className="pill"
                          onClick={() => open("Morning")}
                        >
                          <Sun size={18} /> {tr("Morning")}
                        </button>
                        <button
                          className="pill"
                          onClick={() => open("Evening")}
                        >
                          <Moon size={18} /> {tr("Evening")}
                        </button>
                      </>
                    )}
                  </div>
                  {actions(pr.mode === "Advanced" ? choices : pr.goals)}
                  {pr.mode !== "Advanced" && (
                    <button className="link" onClick={() => open("Add entry")}>
                      All trackers
                    </button>
                  )}
                </div>
                <FoodSummary
                  settings={settings}
                  row={row}
                  day={key}
                  open={(i) => {
                    setFoodPane(i);
                    tabSet("Meals");
                    history.pushState(
                      null,
                      "",
                      location.pathname + "#" + foodRoutes[i],
                    );
                    window.scrollTo(0, 0);
                  }}
                />
                {insight && pr.mode !== "Lite" && (
                  <div className="card stack">
                    <h3>Patterns in your log</h3>
                    <p>{insight}</p>
                    <button className="link" onClick={() => go("Performance")}>
                      View comparisons
                    </button>
                  </div>
                )}
                {has && (
                  <div className="card stack">
                    <button
                      className="row between"
                      onClick={() => show(!expanded)}
                    >
                      <h3>Daily log</h3>
                      {expanded ? <ChevronUp /> : <ChevronDown />}
                    </button>
                    {expanded && (
                      <>
                        {Object.entries(row)
                          .filter(
                            ([k]) =>
                              !k.startsWith("plate") &&
                              !k.startsWith("tray") &&
                              k !== "suppChecks" &&
                              k !== "coachSession",
                          )
                          .map(([k, v]) => (
                            <div className="between row summaryline" key={k}>
                              <button
                                className="link"
                                onClick={() =>
                                  open(
                                    k.startsWith("habit:")
                                      ? "Habits"
                                      : Object.keys(fields).find((g) =>
                                          fields[g].includes(k),
                                        ) || "Movement",
                                  )
                                }
                              >
                                {metrics[k]?.[0] ||
                                  k
                                    .replace("habit:", "")
                                    .replace(/([A-Z])/g, " $1")}
                              </button>
                              <span>
                                {k.startsWith("habit:") ? "Done" : v}{" "}
                                {metrics[k]?.[1]}
                              </span>
                            </div>
                          ))}
                        <button
                          className="danger"
                          onClick={() => open("Remove day")}
                        >
                          Remove this day
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
              <div className="stack">
                {pr.mode !== "Lite" && checklist}
                {periodInfo}
              </div>
            </div>
          </div>
        )}
        {tab === "History" && (
          <div className="stack">
            <div className="row between controls">
              <h1>{tr("History")}</h1>
              <label className="choose">
                <CalendarDays size={19} /> Go to date
                <input
                  type="date"
                  aria-label="Go to date"
                  min="1900-01-01"
                  max={today}
                  onChange={(e) => {
                    const d = e.target.value;
                    if (validDay(d) && d <= today) {
                      go("Today");
                      setDate(d);
                      show(true);
                    }
                  }}
                />
              </label>
            </div>
            <div className="paint17 historyArt17">
              <div>
                <h2>{tr("Journal")}</h2>
                <p>
                  {all.length} {tr("days recorded")}
                </p>
              </div>
            </div>
            <div className="card">
              {!all.length && (
                <div className="stack">
                  <p>Your saved days will appear here.</p>
                  <button className="btn" onClick={() => go("Today")}>
                    Log today
                  </button>
                </div>
              )}
              {all.slice(0, limit).map((k) => (
                <button
                  className="history row between"
                  key={k}
                  onClick={() => {
                    go("Today");
                    setDate(k);
                    show(true);
                  }}
                >
                  <div>
                    <b>
                      {fmt(k, {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </b>
                    <p>
                      {[
                        log[k].steps != null
                          ? num(+log[k].steps) + " steps"
                          : "",
                        log[k].sleep != null
                          ? clock(+log[k].sleep) + " sleep"
                          : "",
                        log[k].calories != null
                          ? log[k].calories + " kcal"
                          : "",
                        log[k].suppChecks ? tr("Supplements") : "",
                        log[k].water != null ? log[k].water + " ml" : "",
                      ]
                        .filter(Boolean)
                        .join(" · ") || "View daily log"}
                    </p>
                  </div>
                  <Pencil size={18} />
                </button>
              ))}
              {limit < all.length && (
                <button
                  className="btn second wide"
                  onClick={() => expand(limit + 30)}
                >
                  Load earlier days
                </button>
              )}
            </div>
          </div>
        )}
        {tab === "Performance" && (
          <Compare
            key={access.level}
            level={access.level}
            log={log}
            today={today}
          />
        )}
        {tab === "Rewards" && (
          <Rewards
            demo={demo}
            today={today}
            admin={admin || operator}
            alias={alias}
            onJoin={A}
            awards={awards}
            notify={msg}
            demoScored={!!log[today]}
          />
        )}
        {tab === "Profile" && (
          <div className="stack">
            <div className="row between">
              <h1>{tr("Profile")}</h1>
              <button className="pill" onClick={() => setup()}>
                <Cog size={18} /> {tr("Settings")}
              </button>
            </div>
            <div className="card row between">
              <div>
                <button
                  onClick={() => setup("Avatar")}
                  className="row editavatar"
                >
                  <Portrait v={settings} size={84} />
                  <b>Change avatar</b>
                </button>
                <h2>{pr.name}</h2>
                <p>{pr.mode} tracking · IST</p>
              </div>
              <button
                className="btn compact second"
                onClick={() => open("Edit profile")}
              >
                {tr("Edit profile")}
              </button>
            </div>
            <div className="row quickrow">
              {["Appearance", "Habit art", "Reminders", "Email"].map((x, i) => (
                <button key={x} className="choiceart" onClick={() => setup(x)}>
                  <Sticker n={[56, 48, 35, 55][i]} size={32} />
                  {tr(x)}
                </button>
              ))}
            </div>
            {(operator || admin) && (
              <a className="btn second" href={demo ? "/admin/demo" : "/admin"}>
                <ShieldCheck size={19} />
                {demo ? "Try company dashboard" : "Company dashboard"}
              </a>
            )}
            <Connections
              demo={demo}
              imports={imports}
              linked={linked}
              synced={synced}
            />
            <Install />
            <Membership
              access={access}
              demo={demo}
              plan={plan}
              edit={() => open("Plans")}
            />
            <div className="card stack">
              <h3 className="row">
                <LockKeyhole size={20} />
                Privacy & data
              </h3>
              <p>
                {demo
                  ? "This demo is temporary. Use a personal account for private logs."
                  : "Entries are private to your account. Pending edits are stored on this device until they sync. Other members see only your challenge alias, rank and points if you opt in."}{" "}
                LifeSync is a personal journal. Entries may be imported,
                self-reported or estimated. It does not provide diagnoses.
              </p>
              <button
                className="btn second"
                onClick={() =>
                  download(
                    JSON.stringify(
                      { profile, log, awards, alias, plan, settings, access },
                      null,
                      2,
                    ),
                    "LifeSync-" + today + ".json",
                  )
                }
              >
                <Download size={18} /> Export my data
              </button>
              <a className="link" href="/privacy">
                How your data is used
              </a>
              {!demo && (
                <a className="link" href="/reset">
                  Change password
                </a>
              )}
              {!demo && (
                <button
                  className="danger row"
                  onClick={() => open("Delete my data")}
                >
                  <Trash2 size={17} />
                  Delete my data
                </button>
              )}
            </div>
            <a className="btn second" target="_top" href={demo ? "/" : logout}>
              <LogOut size={18} />
              {demo ? "Exit demo" : "Sign out"}
            </a>
          </div>
        )}
        <div className="dashfooter">
          <a href="/">LifeSync · World 17 · v{version}</a> · India time (IST)
        </div>
      </main>
      {modal && (
        <Modal
          title={
            modal === "Morning" || modal === "Evening"
              ? modal + " check-in"
              : modal
          }
          close={close}
        >
          {modal === "Add entry" ? (
            actions(choices)
          ) : modal === "Walk timer" ? (
            <Walk row={row} busy={busy} save={save} />
          ) : modal === "Edit profile" ? (
            <Preferences init={false} p={pr} save={savePrefs} busy={busy} />
          ) : modal === "Remove day" ? (
            <>
              <p>
                Remove the log for {fmt(key)} and any challenge points for that
                date? Imported activity may return on the next sync.
              </p>
              <button
                className="btn wide"
                disabled={busy}
                onClick={() => save({})}
              >
                Remove day
              </button>
            </>
          ) : modal === "Delete my data" ? (
            <div className="stack">
              <p>
                Delete your LifeSync profile, all entries, challenge scores and
                awards. This is permanent. Your Supabase sign-in will stay
                active.
              </p>
              <input
                aria-label="Confirm deletion"
                value={erase}
                onChange={(e) => confirm(e.target.value)}
                placeholder="Type DELETE"
              />
              <button
                className="btn"
                disabled={busy || erase !== "DELETE"}
                onClick={() =>
                  perform(async () => {
                    if (linked) await connect("disconnect");
                    await removePush().catch(() => {});
                    await api({ action: "erase", confirm: erase });
                    localStorage.removeItem("ls-last-seat");
                    await clearDrafts(uid).catch(() => {});
                    localStorage.removeItem("ls-theme");
                    location.replace("/");
                  })
                }
              >
                Permanently delete
              </button>
            </div>
          ) : modal === "Plans" ? (
            <div className="stack">
              <p>
                <a href="/pricing" className="link">
                  Compare pricing
                </a>{" "}
                and select a preference. No charges or subscription will start.
              </p>
              {prices.map(([name, price, basis]) => (
                <button
                  key={name}
                  className={
                    "choice row between " +
                    ((proposed || plan) === name ? "selected" : "")
                  }
                  onClick={() => propose(name)}
                >
                  <b>{name}</b>
                  <span>
                    {price} · {basis}
                  </span>
                </button>
              ))}
              <button
                disabled={busy}
                className="btn"
                onClick={() =>
                  perform(async () => {
                    const x = proposed || plan;
                    if (!demo) await api({ action: "plan", plan: x });
                    planSet(x);
                    open("");
                    msg("Preference saved. No charge.");
                  })
                }
              >
                Save preference
              </button>
            </div>
          ) : (
            <EntryForm
              group={modal}
              key={modal}
              row={row}
              prev={prev}
              profile={pr}
              save={save}
              busy={busy}
            />
          )}
          {entryError && <p role="alert">{entryError}</p>}
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
