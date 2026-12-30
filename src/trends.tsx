"use client";
import { useState } from "react";
import {
  metrics,
  rangeData,
  period,
  num,
  fmt,
  shift,
  dayCount,
  type Log,
  type Period,
} from "./model";
type Span = { start: string; stop: string; title: string };
export function Trends({
  log,
  spans,
  unit,
  metric,
  add,
}: {
  log: Log;
  spans: Span[];
  unit: Period;
  metric: string;
  add: boolean;
}) {
  const [focus, pick] = useState(spans.length - 1);
  const [bucket, B] = useState(-1);
  const { start, stop } = spans[focus] || spans[0];
  const yearly = unit === "Year";
  const groups = Array.from(
    { length: yearly ? Number(stop.slice(5, 7)) : dayCount(start, stop) },
    (_, index) => {
      const k = yearly
        ? period(start, "Month", index).start
        : shift(start, index);
      const last = yearly ? period(k, "Month").end : k;
      const range = rangeData(log, k, last > stop ? stop : last);
      return {
        start: k,
        value: range.get(metric, add),
        days: range.days,
        n: range.vals[metric]?.length || 0,
      };
    },
  );
  const [label, abbr] = metrics[metric];
  const max = Math.max(...groups.map((d) => d.value ?? 0), 1);
  const index =
    bucket < 0 ? groups.findLastIndex((x) => x.value !== null) : bucket;
  const active = groups[index];
  const dateLabel = (start: string) =>
    fmt(
      start,
      yearly
        ? { month: "long", year: "numeric" }
        : { weekday: "short", day: "numeric", month: "short" },
    );
  return (
    <div className="card stack">
      <div className="row between controls">
        <h2>{yearly ? "Month by month" : "Day by day"}</h2>
        <select
          aria-label="Detail period"
          value={focus}
          onChange={(e) => {
            pick(+e.target.value);
            B(-1);
          }}
        >
          {spans.map((p, i) => (
            <option value={i} key={i}>
              {p.title}
            </option>
          ))}
        </select>
      </div>
      <small>
        {label}
        {yearly
          ? add || metric === "logged"
            ? " · monthly totals"
            : " · daily averages by month"
          : ""}{" "}
        · {fmt(start)} – {fmt(stop)}
      </small>
      {groups.every((x) => x.value == null) ? (
        <p>
          No {label.toLowerCase()} recorded in this period. Choose another
          metric or period to explore.
        </p>
      ) : (
        <>
          <div className="histogram">
            {groups.map((d, i) => (
              <button
                key={d.start}
                aria-label={
                  dateLabel(d.start) +
                  " " +
                  (d.value == null ? "unrecorded" : num(d.value) + " " + abbr)
                }
                aria-pressed={index === i}
                onClick={() => B(i)}
              >
                <div>
                  <i
                    className={d.value == null ? "gap" : ""}
                    style={{
                      height:
                        d.value == null
                          ? 4
                          : Math.max(3, (d.value / max) * 100) + "%",
                    }}
                  />
                </div>
                <small>
                  {yearly
                    ? fmt(d.start, { month: "narrow" })
                    : unit === "Week"
                      ? fmt(d.start, { weekday: "short" })
                      : i % 5 === 0
                        ? i + 1
                        : ""}
                </small>
              </button>
            ))}
          </div>
          {active && (
            <div className="chartread row between">
              <span>{dateLabel(active.start)}</span>
              <b>
                {active.value === null
                  ? "Not recorded"
                  : num(active.value) + " " + abbr}
              </b>
              {yearly && (
                <small>
                  {active.n}/{active.days} days
                </small>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
