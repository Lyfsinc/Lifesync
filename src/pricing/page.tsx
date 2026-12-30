"use client";
import { Check, ShieldCheck, CalendarDays } from "lucide-react";
import { Brand, prices } from "../ui";
import { Sticker } from "../artwork";
import { version } from "../model";
const features = [
  [
    "Daily logs, habits & rewards",
    "Included",
    "Included",
    "Included",
    "Included",
  ],
  ["Light, dark & system mode", "Included", "Included", "Included", "Included"],
  ["Accent colours", "1", "6", "6", "6"],
  [
    "Cartoon avatar & illustrations",
    "Included",
    "Included",
    "Included",
    "Included",
  ],
  ["Reminders", "1", "3", "8", "8"],
  ["Performance periods", "1", "4", "12", "12"],
  [
    "Email options",
    "Newsletter",
    "+ Weekly",
    "+ Monthly & annual",
    "+ Monthly & annual",
  ],
  ["Data exports", "JSON", "JSON & CSV", "JSON & CSV", "JSON & CSV"],
];
export default function Pricing() {
  return (
    <main className="landing pricing">
      <header>
        <div className="wrap row between">
          <Brand />
          <nav>
            <a href="/#features">Features</a>
            <a href="/#performance">Performance</a>
            <a href="/#rewards">Rewards</a>
            <a className="link" aria-current="page" href="/pricing">
              Pricing
            </a>
          </nav>
          <div className="row login">
            <a href="/login">Log in</a>
            <a href="/start" className="btn">
              Pilot access
            </a>
          </div>
        </div>
      </header>
      <div className="pricingtop">
        <div className="wrap">
          <div className="priceintro">
            <div className="eyebrow">
              <CalendarDays size={18} /> Launch plans · 7 days free
            </div>
            <h1>
              Find your <span>rhythm.</span>
            </h1>
            <p>
              World 11 testers keep full access for the entire pilot. Prices
              below are for the future launch.
            </p>
          </div>
          <div className="plans">
            {prices.map(([p, price, n], i) => (
              <article key={p} className="card stack">
                {i === 1 && <b className="savebadge">Save 37%</b>}
                <div className="row">
                  <Sticker n={[73, 67, 71][i]} size={70} />
                  <h2>{p}</h2>
                </div>
                <div className="cost">
                  <strong>{price}</strong> {n}
                </div>
                <p>
                  {
                    [
                      "Try a routine one month at a time.",
                      "Build a full year of progress.",
                      "Pay once for ongoing access.",
                    ][i]
                  }
                </p>
                <a
                  className={"btn wide " + (i === 1 ? "" : "second")}
                  href={"/start?plan=" + p}
                  onClick={() => sessionStorage.setItem("lifesync-plan", p)}
                >
                  Choose {p.toLowerCase()}
                </a>
                <div>
                  {[
                    i ? "Compare 12 periods" : "Compare 4 periods",
                    i ? "8 daily reminders" : "3 daily reminders",
                    i
                      ? "Weekly, monthly & annual digests"
                      : "Weekly progress digest",
                    "All six accent colours",
                    "CSV and JSON exports",
                  ].map((t) => (
                    <div key={t} className="row">
                      <Check size={18} />
                      {t}
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <p className="pricefine">
            Preview prices in INR. Your selection saves a preference. Live
            checkout and email delivery are pending setup.
          </p>
        </div>
      </div>
      <div className="wrap ptable">
        <h2>Compare plans</h2>
        <p>
          The future launch includes a seven-day trial followed by free Starter.
          World 11 pilot accounts have no trial deadline.
        </p>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                {[
                  "Features",
                  "Starter · ₹0",
                  "Monthly",
                  "Annual",
                  "Lifetime",
                ].map((n) => (
                  <th key={n}>{n}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {features.map((row) => (
                <tr key={row[0]}>
                  {row.map((t, i) => (
                    <td key={i}>{t}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pricefoot row">
          <ShieldCheck />
          You can export or delete your data on every plan.
        </div>
      </div>
      <footer>
        <div className="wrap row between">
          <Brand />
          <a href="/demo#settings">Explore the demo</a>
          <small>LifeSync v{version}</small>
        </div>
      </footer>
    </main>
  );
}
