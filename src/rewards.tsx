"use client";
import { useLang } from "./lang";
import { useEffect, useState } from "react";
import { Award, ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import { Sticker } from "./artwork";
import { Art } from "./ui";
import { Modal } from "./modal";
import { period, fmt, shift, dayCount, type Prize, type Rank } from "./model";
export type Board = {
  rank: number;
  points: number;
  rows: Rank[];
  count: number;
};
import { api } from "./backend";
export { api };
type Props = {
  today: string;
  demo: boolean;
  admin: boolean;
  alias: string;
  awards: Prize[];
  onJoin: (alias: string) => void;
  notify: (x: string) => void;

  demoScored: boolean;
};
export function Rewards({
  today,
  demo,
  admin,
  alias,
  awards,
  onJoin,
  notify,

  demoScored,
}: Props) {
  const { t: tr } = useLang();
  const [month, M] = useState(today.slice(0, 7)),
    [board, B] = useState<Board>(),
    [dialog, D] = useState(""),
    [a, A] = useState(""),
    [busy, wait] = useState(false),
    [error, err] = useState(""),
    [retry, reload] = useState(0);
  const current = month === today.slice(0, 7),
    key = month + "-01";
  useEffect(() => {
    let live = true;
    B(undefined);
    err("");
    if (!demo) {
      api(undefined, "?month=" + month)
        .then((x) => {
          if (live) B(x);
        })
        .catch((e) => {
          if (live) err(e.message);
        });
    } else {
      const days = dayCount(key, current ? today : period(key, "Month").end);
      const rows = [
        "LunaWalks",
        "MapleSun",
        "Sam_87",
        "Reva",
        "MorningSky",
        "TealTiger",
        "Jaya",
        "SunnyDay",
        "BlueBird",
        "Finch_5",
      ].map((alias, i) => ({
        alias,
        points: 10 * Math.max(1, days - i),
        me: false,
      }));
      if (alias && (!current || demoScored))
        rows.push({ alias, points: 10 * Math.max(1, days - 4), me: true });
      rows.sort((x, y) => y.points - x.points);
      B({
        rows: rows.slice(0, 10),
        rank: rows.findIndex((x) => x.me) + 1,
        points: rows.find((x) => x.me)?.points || 0,
        count: rows.length,
      });
    }
    return () => {
      live = false;
    };
  }, [alias, month, retry, demo, demoScored, today]);
  async function execute() {
    wait(true);
    err("");
    try {
      if (dialog === "join" || dialog === "leave") {
        if (
          dialog === "join" &&
          demo &&
          board?.rows.find((x) => x.alias.toLowerCase() === a.toLowerCase())
        )
          throw Error("Please choose another alias.");
        const data = demo
          ? { alias: dialog === "join" ? a : "" }
          : await api({ action: dialog, alias: a });
        onJoin(data.alias);
        notify(
          data.alias ? "You joined the challenge." : "You left the challenge.",
        );
      }
      D("");
    } catch (e) {
      err((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const close = () => {
    err("");
    D("");
  };
  return (
    <div className="stack">
      <h1>{tr("Rewards")}</h1>
      <div className="prizehead card row between">
        <div>
          <small className="tag">{tr("Monthly challenge")}</small>
          <h2>{alias ? alias : "Make every day count"}</h2>
          <p>
            {alias
              ? board?.rank
                ? "Rank #" + board.rank + " · " + board.points + " points"
                : "Log today to earn points in the current month."
              : "Join with a nickname and earn 10 points per day you log."}
          </p>
          <button
            className={alias ? "link" : "btn"}
            onClick={() => D(alias ? "leave" : "join")}
          >
            {tr(alias ? "Leave challenge" : "Join challenge")}
          </button>
        </div>
        <Art n={5} />
      </div>
      <div className="card stack">
        <div className="row between controls">
          <h2>Top 10</h2>
          <div className="row navdate">
            <button
              className="icon"
              aria-label="Previous month"
              onClick={() => M(shift(key, -1).slice(0, 7))}
            >
              <ChevronLeft />
            </button>
            <b>{fmt(key, { month: "long", year: "numeric" })}</b>
            <button
              aria-label="Next month"
              className="icon"
              disabled={current}
              onClick={() => M(period(key, "Month", 1).start.slice(0, 7))}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        {demo && <small>Sample leaderboard · fictional members</small>}
        <div>
          {board ? (
            board.rows.length ? (
              board.rows.map((r, i) => (
                <div
                  key={r.alias}
                  className={"rankrow row " + (r.me ? "self" : "")}
                >
                  <b>{i + 1}</b>
                  <span className={"round tint" + (i % 5)}>{r.alias[0]}</span>
                  <b>
                    {r.alias}
                    {r.me ? " (you)" : ""}
                  </b>
                  <strong>{r.points} pts</strong>
                </div>
              ))
            ) : (
              <p>No one scored this month yet.</p>
            )
          ) : error ? (
            <button onClick={() => reload(retry + 1)} className="link">
              {error} Retry
            </button>
          ) : (
            <p>Loading scores…</p>
          )}
        </div>
        <small>
          Points reset monthly. A same-day log earns 10 points once per calendar
          day (IST) while enrolled. No bonus for bigger numbers or backdating.
          Ties go to the member who reached that score first. Removing a day
          also removes its points.
        </small>
      </div>
      <div className="card stack">
        <h2>{tr("My awards")}</h2>
        {awards.length ? (
          awards.map((p, i) => (
            <div className="row" key={i}>
              <Sticker n={p.art ?? 64} size={56} />
              <div>
                <b>{p.title}</b>
                <p>
                  {p.month} · Rank #{p.position}
                </p>
                <small>{p.detail}</small>
                {!!p.value_inr && (
                  <p>Reward value · ₹{p.value_inr.toLocaleString("en-IN")}</p>
                )}
              </div>
            </div>
          ))
        ) : (
          <p>
            Company awards for top performers will appear here after a month
            closes.
          </p>
        )}
      </div>
      {admin && (
        <a
          className="btn second"
          href={demo ? "/admin/demo#rewards" : "/admin#rewards"}
        >
          <ShieldCheck size={19} />{" "}
          {demo ? "Try company rewards" : "Manage rewards"}
        </a>
      )}
      {dialog && (
        <Modal
          close={close}
          title={dialog === "join" ? "Join the challenge" : "Leave challenge?"}
        >
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              execute();
            }}
          >
            {dialog === "join" ? (
              <>
                <p>
                  Only your nickname, rank and points will be visible to other
                  members. Joining includes today’s saved log. Your wellness
                  entries stay private.
                </p>
                <label>
                  Nickname
                  <input
                    required
                    pattern="[A-Za-z][A-Za-z0-9_\-]{2,19}"
                    title="Start with a letter. Use 3–20 letters, digits, underscores or hyphens."
                    placeholder="MorningWalker"
                    value={a}
                    onChange={(e) => A(e.target.value)}
                  />
                </label>
              </>
            ) : (
              <p>
                Your nickname and all leaderboard points will be removed. Your
                personal entries and awards will stay.
              </p>
            )}
            {error && <small role="alert">{error}</small>}
            <button className="btn" disabled={busy}>
              {dialog === "join" ? "Join now" : "Leave and clear points"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
