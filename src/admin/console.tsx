"use client";
import { Operations, Claims } from "../groups";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  UsersRound,
  BadgeIndianRupee,
  Repeat2,
  Trophy,
  ChevronRight,
  ChevronLeft,
  Plus,
  Search,
  ShieldCheck,
  CalendarDays,
  Wallet,
  Gift,
} from "lucide-react";
import { Brand } from "../ui";
import { Sticker } from "../artwork";
import { Modal } from "../modal";
import { membership, plans, nowIST, period, fmt, version } from "../model";
import {
  type Account,
  type CompanyData,
  sampleCompany,
  statistics,
  prevMonth,
  nextExpiry,
  money,
} from "../company";
import "../tracker.css";
import "./console.css";
const pages = ["Overview", "Members", "Revenue", "Retention", "Rewards"];
const icons = [LayoutDashboard, UsersRound, BadgeIndianRupee, Repeat2, Trophy];
const names = ["Free", ...plans];
const actionTitle: Record<string, string> = {
  budget: "Set reward budget",
  receipt: "Record transaction",
  plan: "Manage subscription",
  pause: "Member access",
  award: "Issue rewards",
};
const dateText = (v: number) =>
  new Date(v).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
import { companyRequest as request } from "../backend";
export default function Company({ demo = false }: { demo?: boolean }) {
  const current = nowIST().slice(0, 7);
  const [page, P] = useState("Overview"),
    [month, M] = useState(current),
    [data, D] = useState<CompanyData>(),
    [error, E] = useState(""),
    [status, S] = useState(""),
    [dialog, open] = useState(""),
    [busy, wait] = useState(false),
    [retry, reload] = useState(0);
  const [query, Q] = useState(""),
    [filter, F] = useState("All plans"),
    [member, U] = useState(""),
    [plan, T] = useState(plans[0]),
    [amount, A] = useState(""),
    [reference, R] = useState(""),
    [kind, K] = useState("Payment");
  const [aliases, select] = useState<string[]>([]),
    [title, H] = useState("Consistency champion"),
    [detail, B] = useState(""),
    [art, I] = useState(64),
    [review, V] = useState(false),
    [count, C] = useState(20);
  const [limit, L] = useState("Everyone");
  const go = (name: string) => {
    P(name);
    location.hash = name.toLowerCase();
    S("");
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const route = () => {
      P(
        pages.find((x) => x.toLowerCase() === location.hash.slice(1)) ||
          "Overview",
      );
    };
    route();
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  useEffect(() => {
    let live = true;
    E("");
    S("");
    D(undefined);
    select([]);
    if (demo) {
      const local =
        JSON.parse(
          sessionStorage.getItem("ls-company-543-" + month) || "null",
        ) || sampleCompany(month);
      const accounts = JSON.parse(
        sessionStorage.getItem("ls-demo-members-543") || "null",
      );
      if (accounts) local.users = accounts;
      D(local);
    } else
      request(month)
        .then((x) => {
          if (live) D(x);
        })
        .catch((e) => {
          if (live) E(e.message);
        });
    return () => {
      live = false;
    };
  }, [month, retry, demo]);
  if (!data)
    return (
      <main className="loading">
        <Brand />
        {error ? (
          <>
            <p>{error}</p>
            <button className="btn" onClick={() => reload(retry + 1)}>
              Retry
            </button>
          </>
        ) : (
          <p>Loading company dashboard…</p>
        )}
      </main>
    );
  const d = data,
    stats = statistics(d),
    user = d.users.find((u) => u.uid === member);
  const monthTitle = fmt(month + "-01", { month: "long", year: "numeric" });
  const full = month < current;
  const activeList =
    limit === "Returning"
      ? stats.returning
      : limit === "At risk"
        ? stats.eligible.filter((u) => !u.during)
        : d.users;
  const shown = activeList.filter(
    (x) =>
      (filter === "All plans" || membership(x).name === filter) &&
      [x.name, x.alias || ""]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const series = Array.from({ length: 6 }, (_, i) => {
    const k = period(month + "-01", "Month", i - 5).start.slice(0, 7);
    return {
      month: k,
      amount:
        k === month
          ? stats.net
          : d.income.find((x) => x.month === k)?.amount || 0,
    };
  });
  const cost = +amount * aliases.length;
  const outside =
    aliases.length === 1 && !d.winners.some((w) => w.alias === aliases[0]);
  const close = () => {
    if (!busy) {
      open("");
      E("");
      V(false);
    }
  };
  function launch(action: string, u?: Account) {
    S("");
    E("");
    V(false);
    open(action);
    U(u?.uid || d.users[0]?.uid || "");
    A(action === "budget" ? String(d.budget) : action === "award" ? "0" : "");
    T(u?.tier || plans[0]);
    K("Payment");
    R("");
    B("");
  }
  function demoChange() {
    const next = structuredClone(d),
      u = next.users.find((x) => x.uid === member);
    if (dialog === "budget") {
      if (+amount < stats.spent)
        throw Error("Budget cannot fall below issued awards.");
      next.budget = +amount;
    }
    if (dialog === "pause" && u) u.paused = u.paused ? 0 : 1;
    if (dialog === "plan" && u) {
      u.tier = plan;
      u.expires = nextExpiry(plan, u.created, Date.now());
    }
    if (dialog === "award") {
      if (cost > stats.remaining) throw Error("Not enough budget.");
      const entries = JSON.parse(
        sessionStorage.getItem("ls-demo-winners-543-" + month) || "[]",
      );
      if (aliases.some((x) => entries.includes(title.trim() + ":" + x)))
        throw Error("A recipient already received this award.");
      sessionStorage.setItem(
        "ls-demo-winners-543-" + month,
        JSON.stringify([
          ...entries,
          ...aliases.map((x) => title.trim() + ":" + x),
        ]),
      );
      next.grants.unshift({
        title,
        issued: Date.now(),
        art,
        value_inr: +amount,
        quantity: aliases.length,
      });
    }
    if (dialog === "receipt") {
      if (next.receipts.some((r) => r.ref === reference))
        throw Error("Reference already recorded.");
      next.receipts.unshift({
        ref: reference,
        kind,
        member,
        tier: plan,
        posted: Date.now(),
        amount: kind === "Payment" ? +amount : -amount,
      });
    }
    sessionStorage.setItem("ls-company-543-" + month, JSON.stringify(next));
    sessionStorage.setItem("ls-demo-members-543", JSON.stringify(next.users));
    D(next);
  }
  async function submit() {
    if (dialog === "award" && !review) {
      V(true);
      return;
    }
    if (busy) return;
    wait(true);
    E("");
    try {
      if (demo) demoChange();
      else {
        await request(month, {
          action: dialog,
          month,
          amount: +amount,
          uid: member,
          tier: plan,
          kind,
          ref: reference,
          title,
          detail,
          aliases,
          art,
          paused: !user?.paused,
        });
        D(await request(month));
      }
      S(
        (demo ? "Demo · " : "") +
          ({
            plan: "Access updated.",
            pause: "Member status updated.",
            budget: "Budget updated.",
            receipt: "Transaction recorded.",
            award:
              aliases.length +
              (aliases.length === 1
                ? " in-app award issued."
                : " in-app awards issued."),
          }[dialog] || "Saved."),
      );
      open("");
      select([]);
      V(false);
    } catch (e) {
      E((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const overview = (
    <div className="kpis">
      {[
        [
          "Members",
          d.users.length,
          demo
            ? stats.paid.length + " active memberships"
            : d.users.filter((x) => !x.paused).length +
              " active pilot accounts",
          UsersRound,
        ],
        [
          "Net revenue",
          money(stats.net),
          d.receipts.length + " ledger entries",
          BadgeIndianRupee,
        ],
        [
          "Retention",
          stats.retained === null ? "—" : stats.retained + "%",
          stats.returning.length + " returning members",
          Repeat2,
        ],
        [
          "Reward balance",
          money(stats.remaining),
          "of " + money(d.budget) + " allocated",
          Wallet,
        ],
      ].map(([name, n, caption, Icon]: any, i) => (
        <button className="card" key={name} onClick={() => go(pages[i + 1])}>
          <div className="row between">
            <b>{name}</b>
            <span className={"round tint" + [0, 4, 2, 3][i]}>
              <Icon size={20} />
            </span>
          </div>
          <strong>{n}</strong>
          <small>{caption}</small>
        </button>
      ))}
    </div>
  );
  const income = (
    <div className="card stack">
      <div className="row between">
        <h3>Net revenue</h3>
        <small>Six months · INR</small>
      </div>
      <div className="incomechart">
        {series.map((x, i) => (
          <button
            key={i}
            onClick={() => M(x.month)}
            disabled={month === x.month}
          >
            <small>{money(x.amount)}</small>
            <div
              style={{
                height:
                  Math.max(
                    3,
                    (132 * Math.abs(x.amount)) /
                      Math.max(1, ...series.map((t) => Math.abs(t.amount))),
                  ) + "px",
              }}
              className={x.amount < 0 ? "loss" : ""}
            />
            <b>{fmt(x.month + "-01", { month: "short" })}</b>
          </button>
        ))}
      </div>
      <small>
        Payments received less refunds, by posting month. Trial and plan
        preferences are excluded.
      </small>
    </div>
  );
  const breakdown = (
    <div className="card stack">
      <h3>Current memberships</h3>
      {[demo ? "Trial" : "Pilot", ...names, "Paused"].map((t) => {
        let n = d.users.filter((x) => membership(x).name === t).length;
        return (
          <div key={t} className="splitrow">
            <span>{t}</span>
            <div className="track">
              <div
                style={{ width: (100 * n) / Math.max(1, d.users.length) + "%" }}
              />
            </div>
            <b>{n}</b>
          </div>
        );
      })}
    </div>
  );
  const fund = (
    <div className="card stack">
      <div className="row between">
        <h3>Reward budget</h3>
        <button className="link" onClick={() => launch("budget")}>
          Edit budget
        </button>
      </div>
      <div className="row">
        <Sticker n={68} size={80} />
        <div>
          <h2>{money(stats.remaining)}</h2>
          <small>Available for {monthTitle}</small>
        </div>
      </div>
      <div className="track">
        <div
          style={{ width: (stats.spent / Math.max(1, d.budget)) * 100 + "%" }}
        />
      </div>
      <div className="row between">
        <small>{money(stats.spent)} committed</small>
        <b>{money(d.budget)} total</b>
      </div>
      {page === "Overview" && (
        <button className="btn second" onClick={() => go("Rewards")}>
          Manage rewards
        </button>
      )}
    </div>
  );
  const returning = (
    <div className="card stack">
      <h3>Monthly retention</h3>
      <div className="row">
        <div
          className="gauge"
          style={{
            background:
              "conic-gradient(var(--purple) " +
              (stats.retained || 0) +
              "%,var(--line) 0)",
          }}
        >
          <b>{stats.retained === null ? "—" : stats.retained + "%"}</b>
        </div>
        <p>
          {stats.returning.length} of {stats.eligible.length} members who logged
          last month also logged in {monthTitle}.
        </p>
      </div>
      <small>
        Based on distinct members with a saved day in both months. The current
        month is partial.
      </small>
      {page === "Overview" && (
        <button className="btn second" onClick={() => go("Retention")}>
          Explore retention
        </button>
      )}
    </div>
  );
  const roster = (
    <div className="card stack">
      <div className="row between controls">
        <div className="artsearch row">
          <Search size={17} />
          <input
            placeholder="Find name or alias"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter plan"
          value={filter}
          onChange={(e) => F(e.target.value)}
        >
          {["All plans", demo ? "Trial" : "Pilot", ...names, "Paused"].map(
            (x) => (
              <option key={x}>{x}</option>
            ),
          )}
        </select>
      </div>
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>Member</th>
              <th>Access</th>
              <th>Preference</th>
              <th>Last log</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.slice(0, count).map((u, i) => (
              <tr key={u.uid}>
                <td>
                  <div className="row">
                    <span className={"round tint" + (i % 5)}>
                      {u.name[0].toUpperCase()}
                    </span>
                    <div>
                      {u.name}
                      <small>
                        {u.role === "admin" ? "Admin · " : ""}
                        {u.alias || "Private"}
                      </small>
                    </div>
                  </div>
                </td>
                <td>{membership(u).name}</td>
                <td>{u.plan === "Free" ? "—" : u.plan}</td>
                <td>{u.last || "—"}</td>
                <td>
                  <button className="link" onClick={() => launch("plan", u)}>
                    Manage
                  </button>
                  <button
                    disabled={u.self}
                    className="chip"
                    onClick={() => launch("pause", u)}
                  >
                    {u.paused ? "Resume" : "Pause"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!shown.length && <p>No matching members.</p>}
      {shown.length > count && (
        <button className="link" onClick={() => C(count + 20)}>
          Show more
        </button>
      )}
    </div>
  );
  return (
    <main className="admin">
      <aside>
        <Brand />
        <small>Company dashboard</small>
        <nav>
          {pages.map((x, i) => {
            const Icon = icons[i];
            return (
              <button
                key={x}
                className={page === x ? "current" : ""}
                onClick={() => {
                  L("Everyone");
                  go(x);
                }}
              >
                <Icon size={20} />
                {x}
              </button>
            );
          })}
        </nav>
        <div className="adminbottom">
          <ShieldCheck size={22} />
          <b>{demo ? "Demo mode" : "Pilot administrator"}</b>
          <small>LifeSync v{version}</small>
        </div>
      </aside>
      <section className="board">
        <div className="row between boardtop">
          <small className="row">
            <ShieldCheck size={17} />{" "}
            {demo
              ? "Demo · fictional data"
              : d.users.length + " / 5 pilot seats assigned"}
          </small>
          <div className="row">
            <a className="link" href={demo ? "/demo" : "/app"}>
              Open tracker
            </a>
            <a className="link" href="/app#settings">
              Settings
            </a>
            <a href="/logout" className="link">
              Sign out
            </a>
          </div>
        </div>
        <div className="row between controls heading">
          <h1>{page}</h1>
          <div className="row navdate">
            <button
              className="icon"
              aria-label="Previous month"
              disabled={month === "1900-01"}
              onClick={() => M(prevMonth(month))}
            >
              <ChevronLeft />
            </button>
            <label className="choose">
              <CalendarDays size={18} />
              {monthTitle}
              <input
                type="month"
                min="1900-01"
                max={current}
                aria-label="Report month"
                value={month}
                onChange={(e) => {
                  if (e.target.value && e.target.value <= current)
                    M(e.target.value);
                }}
              />
            </label>
            <button
              className="icon"
              disabled={!full}
              aria-label="Next month"
              onClick={() =>
                M(period(month + "-01", "Month", 1).start.slice(0, 7))
              }
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        {status && (
          <p role="status" className="notice">
            {status}
          </p>
        )}
        <div className="stack">
          {page === "Overview" && (
            <>
              {overview}
              <Operations demo={demo} />
              <div className="companygrid">
                {income}
                {breakdown}
                {returning}
                {fund}
              </div>
            </>
          )}
          {page === "Members" && (
            <>
              <div className="row between controls">
                <p>
                  {d.users.length} members · Pilot access overrides plan limits
                </p>
                <button
                  className="link"
                  onClick={() => {
                    L("Everyone");
                    F("All plans");
                    Q("");
                  }}
                >
                  Clear filters
                </button>
              </div>
              {roster}
              {breakdown}
            </>
          )}
          {page === "Revenue" && (
            <>
              <Operations demo={demo} billing />
              {income}
              <div className="card stack">
                <div className="row between controls">
                  <h2>{money(stats.net)}</h2>
                  {!full ? (
                    <button
                      className="btn compact"
                      disabled={!d.users.length}
                      onClick={() => launch("receipt")}
                    >
                      <Plus size={18} />
                      Record transaction
                    </button>
                  ) : (
                    <button className="link" onClick={() => M(current)}>
                      Go to this month
                    </button>
                  )}
                </div>
                <p>
                  Manual ledger for confirmed external payments and refunds.
                  Recording a receipt never charges a member.
                </p>
                {!d.receipts.length ? (
                  <small>No transactions in this period.</small>
                ) : (
                  <div className="tablewrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Reference</th>
                          <th>Member</th>
                          <th>Posted</th>
                          <th>Plan</th>
                          <th>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.receipts.map((r) => (
                          <tr key={r.ref}>
                            <td>{r.ref}</td>
                            <td>
                              {d.users.find((u) => u.uid === r.member)?.name ||
                                "Deleted"}
                            </td>
                            <td>{dateText(r.posted)}</td>
                            <td>{r.tier}</td>
                            <td>{money(r.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
          {page === "Retention" && (
            <>
              {returning}
              <div className="seg">
                {["Everyone", "Returning", "At risk"].map((x) => (
                  <button
                    key={x}
                    onClick={() => L(x)}
                    className={limit === x ? "on" : ""}
                  >
                    {x}
                  </button>
                ))}
              </div>
              <small>
                At risk includes members with activity last month and no log
                this month.
              </small>
              {roster}
            </>
          )}
          {page === "Rewards" && (
            <Claims demo={demo} admin key={d.grants.length} />
          )}
          {page === "Rewards" && (
            <div className="companygrid">
              <div className="card stack">
                <div className="row between">
                  <h3>Top performers</h3>
                  <b>{aliases.length} selected</b>
                </div>
                {!full ? (
                  <>
                    <p>
                      Rankings close at the end of the month (IST). Review a
                      completed month to issue awards.
                    </p>
                    <button
                      className="btn second"
                      onClick={() => M(prevMonth(month))}
                    >
                      Review last month
                    </button>
                  </>
                ) : (
                  !!d.winners.length && (
                    <button
                      className="link"
                      onClick={() =>
                        select(
                          aliases.length === d.winners.length
                            ? []
                            : d.winners.map((x) => x.alias),
                        )
                      }
                    >
                      {aliases.length === d.winners.length
                        ? "Clear selection"
                        : "Select top " + d.winners.length}
                    </button>
                  )
                )}
                {full && d.candidates?.length > 0 && (
                  <label>
                    Choose one performer
                    <select
                      value={aliases.length === 1 ? aliases[0] : ""}
                      onChange={(e) =>
                        select(e.target.value ? [e.target.value] : [])
                      }
                    >
                      <option value="">Select by rank or alias</option>
                      {d.candidates.map((alias, i) => (
                        <option key={alias} value={alias}>
                          #{i + 1} · {alias}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <div>
                  {d.winners.map((w, i) => (
                    <label key={w.alias} className="rankrow row check">
                      <input
                        type="checkbox"
                        disabled={!full}
                        checked={aliases.includes(w.alias)}
                        onChange={(e) =>
                          select(
                            e.target.checked
                              ? outside
                                ? [w.alias]
                                : [...aliases, w.alias]
                              : aliases.filter((a) => a !== w.alias),
                          )
                        }
                      />
                      <span>#{i + 1}</span>
                      {w.alias}
                      <strong>{w.points} pts</strong>
                    </label>
                  ))}
                  {!d.winners.length && <p>No eligible scores this month.</p>}
                </div>
                <button
                  className="btn"
                  disabled={!full || !aliases.length}
                  onClick={() => launch("award")}
                >
                  <Gift size={19} />
                  Issue rewards
                  {aliases.length ? " (" + aliases.length + ")" : ""}
                </button>
              </div>
              <div className="stack">
                {fund}
                <div className="card stack">
                  <h3>Issued awards</h3>
                  {d.grants.length ? (
                    d.grants.map((g, i) => (
                      <div className="row" key={i}>
                        <Sticker n={g.art} />
                        <div>
                          <b>{g.title}</b>
                          <p>
                            {g.quantity} × {money(g.value_inr)} ·{" "}
                            {dateText(g.issued)}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <small>No awards for this month yet.</small>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
      {dialog && (
        <Modal
          title={review ? "Review awards" : actionTitle[dialog]}
          close={close}
        >
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            {dialog === "budget" && (
              <p>
                {monthTitle} · {money(stats.spent)} committed. Enter a cap for
                this award month.
              </p>
            )}
            {dialog === "pause" && (
              <p>
                {user?.paused ? "Restore" : "Pause"} pilot access for{" "}
                {user?.name}? Their data will be retained.
              </p>
            )}
            {dialog === "plan" && user && (
              <>
                <p>
                  {user.name} · {membership(user).name}{" "}
                  {membership(user).end
                    ? "until " + dateText(membership(user).end!)
                    : ""}
                </p>
                <small>
                  This records a plan for testing. All pilot seats keep full
                  access. No payment is taken.
                </small>
              </>
            )}
            {dialog === "receipt" && (
              <>
                <label>
                  Member
                  <select value={member} onChange={(e) => U(e.target.value)}>
                    {d.users.map((x) => (
                      <option key={x.uid} value={x.uid}>
                        {x.name} {x.alias && "· " + x.alias}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Type
                  <select value={kind} onChange={(e) => K(e.target.value)}>
                    <option>Payment</option>
                    <option>Refund</option>
                  </select>
                </label>
                <label>
                  Receipt reference
                  <input
                    value={reference}
                    required
                    pattern="[a-zA-Z0-9._\-]{3,48}"
                    placeholder="External reference only"
                    onChange={(e) => R(e.target.value)}
                  />
                </label>
              </>
            )}
            {["plan", "receipt"].includes(dialog) && (
              <label>
                Plan
                <select value={plan} onChange={(e) => T(e.target.value)}>
                  {(dialog === "plan" ? names : plans).map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            )}
            {dialog === "award" && (
              <>
                <p>
                  {monthTitle} · {aliases.join(", ")}
                </p>
                {review ? (
                  <>
                    <div className="row">
                      <Sticker n={art} size={75} />
                      <b>{title}</b>
                    </div>
                    <p>{detail}</p>
                  </>
                ) : (
                  <>
                    <div className="quickrow">
                      {[
                        64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77,
                        78, 79,
                      ].map((n) => (
                        <button
                          type="button"
                          className={"choiceart " + (art === n ? "picked" : "")}
                          aria-label={"Award image " + (n - 63)}
                          key={n}
                          onClick={() => I(n)}
                        >
                          <Sticker n={n} size={39} />
                        </button>
                      ))}
                    </div>
                    <label>
                      Title
                      <input
                        value={title}
                        required
                        maxLength={60}
                        onChange={(e) => H(e.target.value)}
                      />
                    </label>
                    <label>
                      Message or redemption instructions
                      <textarea
                        value={detail}
                        maxLength={320}
                        onChange={(e) => B(e.target.value)}
                      />
                    </label>
                  </>
                )}
              </>
            )}
            {["budget", "receipt", "award"].includes(dialog) && !review && (
              <label>
                {dialog === "award" ? "Value per member" : "Amount"} (₹)
                <input
                  type="number"
                  min={dialog === "receipt" ? 1 : 0}
                  max={100000000}
                  step="1"
                  value={amount}
                  onChange={(e) => A(e.target.value)}
                  required
                />
              </label>
            )}
            {dialog === "award" && (
              <>
                <b>
                  {aliases.length} × {money(+amount)} = {money(cost)}
                </b>
                <p>Remaining after issue · {money(stats.remaining - cost)}</p>
                <small>
                  Recipients see an in-app award. No funds are transferred. This
                  reserves the listed value from your budget.
                </small>
                {cost > stats.remaining && (
                  <p role="alert">
                    Reduce the amount or raise the monthly budget.
                  </p>
                )}
              </>
            )}
            {error && <small role="alert">{error}</small>}
            <button
              disabled={
                busy ||
                (dialog === "award" &&
                  (!title.trim() || cost > stats.remaining))
              }
              className="btn"
            >
              {busy
                ? "Saving…"
                : dialog === "award"
                  ? review
                    ? demo
                      ? "Simulate issue"
                      : "Confirm and issue"
                    : "Review awards"
                  : dialog === "pause"
                    ? user?.paused
                      ? "Restore access"
                      : "Pause access"
                    : "Save changes"}
            </button>
            {review && (
              <button type="button" className="link" onClick={() => V(false)}>
                Back to editing
              </button>
            )}
          </form>
        </Modal>
      )}
    </main>
  );
}
