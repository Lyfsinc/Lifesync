"use client";
import { useLang } from "./lang";
import { Trends } from "./trends";
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  CalendarDays,
  SlidersHorizontal,
} from "lucide-react";
import {
  period,
  rangeData,
  dayCount,
  metrics,
  shift,
  num,
  fmt,
  validDay,
  type Log,
  type Period,
} from "./model";
export function download(
  content: string,
  name: string,
  type = "application/json",
) {
  const el = document.createElement("a"),
    url = URL.createObjectURL(new Blob([content], { type }));
  el.href = url;
  el.download = name;
  el.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const colors = [
  "var(--tone)",
  "#2f9e92",
  "#fa9467",
  "#6580db",
  "#b570c6",
  "#dca541",
];
export function Compare({
  log,
  today,
  level = 2,
}: {
  log: Log;
  today: string;
  level?: number;
}) {
  const { t: tr } = useLang();
  const [unit, setUnit] = useState<Period>("Week"),
    [end, setEnd] = useState(today),
    [count, setCount] = useState(level ? 2 : 1),
    [key, setKey] = useState("steps"),
    [partial, match] = useState(true),
    [total, sum] = useState(false),
    [custom, choose] = useState(false),
    [dates, setDates] = useState<string[]>([]);
  const anchor = period(end, unit);
  const spans = Array.from({ length: count }, (_, i) =>
    custom && dates[i]
      ? period(dates[i], unit)
      : period(end, unit, i - count + 1),
  );
  const elapsed = Math.min(
    ...spans.map((x) => dayCount(x.start, x.end > today ? today : x.end)),
  );
  const rows = spans.map((x) => {
    const stop = partial
      ? shift(x.start, elapsed - 1)
      : x.end > today
        ? today
        : x.end;
    return { ...x, stop, ...rangeData(log, x.start, stop) };
  });
  const keys = Object.keys(metrics).filter(
    (k) =>
      [
        "steps",
        "water",
        "sleep",
        "active",
        "mood",
        "habits",
        "screen",
        "logged",
        key,
      ].includes(k) || rows.some((x) => x.vals[k]),
  );
  const [label, unitName] = metrics[key];
  const add =
    total &&
    [
      "steps",
      "active",
      "water",
      "distance",
      "screen",
      "calories",
      "protein",
      "carbs",
      "fat",
      "fibre",
      "sleep",
      "work",
      "coffee",
      "habits",
    ].includes(key);
  const values = rows.map((x) => x.get(key, add));
  const max = Math.max(1, ...values.map((x) => x ?? 0));
  const p = values.at(-2),
    c = values.at(-1),
    delta = c == null || p == null ? null : c - p;
  const reset = () => {
    choose(false);
    setDates([]);
  };
  function csv() {
    download(
      [
        [
          "Start",
          "End",
          "Days logged",
          "Available days",
          ...keys.flatMap((k) => [
            metrics[k][0] +
              " (" +
              metrics[k][1] +
              ") " +
              (k === "logged" || (k === key && add) ? "total" : "daily mean"),
            k + " samples",
          ]),
        ],
        ...rows.map((x) => [
          x.start,
          x.stop,
          x.coverage,
          x.days,
          ...keys.flatMap((k) => [
            x.get(k, k === key && add) ?? "",
            x.vals[k]?.length || 0,
          ]),
        ]),
      ]
        .map((a) => a.join(","))
        .join("\n"),
      "LifeSync-" + unit + "-" + end + ".csv",
      "text/csv",
    );
  }
  return (
    <div className="stack">
      <div className="row between">
        <h1>{tr("Performance")}</h1>
        <button className="btn second compact" disabled={!level} onClick={csv}>
          <Download size={17} /> CSV
        </button>
      </div>
      <div className="paint17 summitArt17">
        <div>
          <h2>
            {tr(
              "Progress over time",
              "காலப்போக்கில் முன்னேற்றம்",
              "समय के साथ प्रगति",
            )}
          </h2>
          <p>
            {tr("Compare")} · {tr("Weekly")} / {tr("Monthly")} / {tr("Annual")}
          </p>
        </div>
      </div>
      {level < 2 && (
        <a href="/pricing" className="notice">
          {level
            ? "Compare up to 4 periods. Pro includes 12."
            : "Your Free plan shows one period. Upgrade for comparisons and CSV."}
        </a>
      )}
      <div className="card stack">
        <div className="row between controls">
          <div className="seg">
            {(["Week", "Month", "Year"] as Period[]).map((u) => (
              <button
                key={u}
                onClick={() => {
                  setUnit(u);
                  reset();
                }}
                className={u === unit ? "on" : ""}
              >
                {tr(u === "Year" ? "Annual" : u + "ly")}
              </button>
            ))}
          </div>
          <div className="row">
            <label htmlFor="count">{tr("Compare")}</label>
            <select
              id="count"
              value={count}
              onChange={(e) => {
                setCount(+e.target.value);
                reset();
              }}
            >
              <option value="1">1 {unit.toLowerCase()}</option>
              {Array.from(
                { length: level === 2 ? 11 : level === 1 ? 3 : 0 },
                (_, i) => (
                  <option key={i} value={i + 2}>
                    {i + 2} {unit.toLowerCase()}s
                  </option>
                ),
              )}
            </select>
          </div>
        </div>
        <div className="row between controls">
          {!custom && (
            <div className="row navdate">
              <button
                aria-label="Previous period"
                className="icon"
                onClick={() => setEnd(period(end, unit, -1).start)}
              >
                <ChevronLeft />
              </button>
              <label className="choose">
                <CalendarDays size={17} />
                {anchor.title}
                <input
                  type="date"
                  aria-label="Period ending in"
                  min="1900-01-01"
                  max={today}
                  value={end}
                  onChange={(e) => {
                    if (
                      validDay(e.target.value) &&
                      e.target.value >= "1900-01-01" &&
                      e.target.value <= today
                    )
                      setEnd(e.target.value);
                  }}
                />
              </label>
              <button
                aria-label="Next period"
                className="icon"
                disabled={anchor.end >= today}
                onClick={() => setEnd(period(end, unit, 1).start)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
          <button
            className="link row"
            onClick={() => {
              if (custom) reset();
              else {
                setDates(spans.map((x) => x.start));
                choose(true);
              }
            }}
          >
            <SlidersHorizontal size={17} />
            {custom ? "Use consecutive dates" : "Pick individual dates"}
          </button>
        </div>
        {custom && (
          <div className="two">
            {dates.map((v, i) => (
              <label key={i}>
                Date in {unit.toLowerCase()} {i + 1}
                <input
                  type="date"
                  min="1900-01-01"
                  max={today}
                  value={v}
                  onChange={(e) => {
                    if (validDay(e.target.value) && e.target.value <= today)
                      setDates(
                        dates.map((d, j) => (i === j ? e.target.value : d)),
                      );
                  }}
                />
              </label>
            ))}
          </div>
        )}
        {count > 1 && (
          <label className="check">
            <input
              type="checkbox"
              checked={partial}
              onChange={(e) => match(e.target.checked)}
            />
            Match elapsed days{" "}
            {partial
              ? "· first " +
                elapsed +
                " day" +
                (elapsed === 1 ? "" : "s") +
                " of each period"
              : ""}
          </label>
        )}
      </div>
      <div className="card stack">
        <div className="row between controls">
          <select
            value={key}
            aria-label="Performance metric"
            onChange={(e) => setKey(e.target.value)}
          >
            {Object.entries(metrics).map(([k, [n]]) => (
              <option value={k} key={k}>
                {n}
              </option>
            ))}
          </select>
          {[
            "steps",
            "active",
            "water",
            "distance",
            "screen",
            "calories",
            "protein",
            "carbs",
            "fat",
            "fibre",
            "sleep",
            "work",
            "coffee",
            "habits",
          ].includes(key) && (
            <div className="seg">
              <button className={!add ? "on" : ""} onClick={() => sum(false)}>
                Daily average
              </button>
              <button className={add ? "on" : ""} onClick={() => sum(true)}>
                Total
              </button>
            </div>
          )}
        </div>
        <div>
          <small>
            {key === "logged" ? "Total" : add ? "Total" : "Daily average"} ·{" "}
            {label} ({unitName})
          </small>
          <h2 className="score">
            {c == null ? "No entries" : num(c)}{" "}
            {delta !== null && (
              <span>
                {delta > 0 ? "+" : ""}
                {num(delta)} vs prior period
              </span>
            )}
          </h2>
        </div>
        <div className="bars">
          {rows.map((x, i) => (
            <div key={i}>
              <div className="row between">
                <b>{x.title}</b>
                <b>
                  {values[i] == null ? "—" : num(values[i]!) + " " + unitName}
                </b>
              </div>
              <div className="track">
                <div
                  style={{
                    width: ((values[i] ?? 0) / max) * 100 + "%",
                    background: colors[i % 6],
                  }}
                />
              </div>
              <small>
                {x.vals[key]?.length || 0} of {x.days} days recorded ·{" "}
                {fmt(x.start)} – {fmt(x.stop)}
              </small>
            </div>
          ))}
        </div>
        <small>
          Missing measurements are excluded from averages. Habit counts include
          all logged days. Weeks start Monday.{" "}
          {count > 1
            ? "The last period is compared with the one above it."
            : ""}
        </small>
      </div>
      <Trends
        log={log}
        spans={rows}
        unit={unit}
        metric={key}
        add={add}
        key={unit + key + rows.map((x) => x.stop).join()}
      />
      <div className="card stack">
        <h2>{count > 1 ? "Side by side" : "Period summary"}</h2>
        <p>Daily averages and total days logged</p>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                {rows.map((r, i) => (
                  <th key={i}>{r.title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k}>
                  <td>
                    {metrics[k][0]} <small>{metrics[k][1]}</small>
                  </td>
                  {rows.map((r, i) => (
                    <td key={i}>
                      {k === "logged"
                        ? r.coverage + " / " + r.days
                        : r.get(k) == null
                          ? "—"
                          : num(r.get(k)!)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
