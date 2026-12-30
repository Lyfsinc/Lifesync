import { useState } from "react";
import { Check, ArrowRight, ArrowLeft, CalendarDays } from "lucide-react";
import { Brand, prices } from "../ui";
import { Sticker } from "../sticker";
const offers = [
  [
    "Free",
    "Build your routine",
    "3 custom habits",
    "Two weeks of comparisons",
    "Basic insights & one reminder",
  ],
  [
    "Plus",
    "Find your patterns",
    "Unlimited habits",
    "12 months of comparisons",
    "Weekly digest & three reminders",
    "All themes & illustrations",
  ],
  [
    "Pro",
    "See the whole picture",
    "Everything in Plus",
    "Full comparison history",
    "Monthly & annual digests",
    "Eight reminders & PDF reports",
  ],
];
export function PlanCards() {
  const [year, set] = useState(false);
  return (
    <div className="planGroup">
      <div className="periodToggle" aria-label="Billing frequency" role="group">
        {["Monthly", "Annual"].map((x, i) => (
          <button key={x} aria-pressed={year === !!i} onClick={() => set(!!i)}>
            {x}
          </button>
        ))}
      </div>
      <div className="plans">
        {offers.map(([name, intro, ...items], i) => {
          const [plan, price, basis] = prices[i ? i * 2 - 1 + Number(year) : 0];
          return (
            <article key={name} className="card tierCard">
              <div className="row between">
                <Sticker n={[12, 49, 55][i]} size={58} />
                {i === 1 && <b className="tag">Best value</b>}
              </div>
              <h3>{name}</h3>
              <p>{intro}</p>
              <div className="rate">
                <strong>{price}</strong> {basis}
              </div>
              {year && i > 0 && (
                <small>Save {i === 1 ? "₹389" : "₹889"} a year</small>
              )}
              <ul>
                {["Daily tracking & challenges", ...items].map((x) => (
                  <li key={x}>
                    <Check size={17} />
                    {x}
                  </li>
                ))}
              </ul>
              <a
                className={"btn " + (i === 1 ? "" : "second")}
                onClick={() => sessionStorage.setItem("lifesync-plan", plan)}
                href={"/start?plan=" + encodeURIComponent(plan)}
              >
                Choose {name}
                <ArrowRight size={17} />
              </a>
            </article>
          );
        })}
      </div>
      <p className="priceFoot">
        Choose a preference for launch. No card or payment required.
      </p>
    </div>
  );
}
export default function Pricing() {
  return (
    <main className="landing pricing">
      <header>
        <div className="wrap row between">
          <Brand />
          <div className="row login">
            <a href="/login">Log in</a>
            <a className="btn" href="/app">
              My tracker
            </a>
          </div>
        </div>
      </header>
      <section className="wrap pricingStage">
        <div className="priceintro">
          <div className="eyebrow">
            <CalendarDays size={18} />7 days of Pro at launch
          </div>
          <h1>
            Find your <span>rhythm.</span>
          </h1>
          <p>
            All five pilot members have full access for free. Compare future
            plans in Indian rupees.
          </p>
        </div>
        <PlanCards />
        <div className="priceFoot">
          <a href="/" className="link">
            <ArrowLeft size={16} /> Back to LifeSync
          </a>
        </div>
      </section>
    </main>
  );
}
