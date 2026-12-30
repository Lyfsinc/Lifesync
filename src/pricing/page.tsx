import { Language, useLang } from "../lang";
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
  const { t } = useLang();
  const [year, set] = useState(false);
  return (
    <div className="planGroup">
      <div className="periodToggle" aria-label="Billing frequency" role="group">
        {["Monthly", "Annual"].map((x, i) => (
          <button key={x} aria-pressed={year === !!i} onClick={() => set(!!i)}>
            {t(x)}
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
                    {t(x)}
                  </li>
                ))}
              </ul>
              <a
                className={"btn " + (i === 1 ? "" : "second")}
                onClick={() => sessionStorage.setItem("lifesync-plan", plan)}
                href={"/start?plan=" + encodeURIComponent(plan)}
              >
                {t("Choose", "தேர்வு செய்", "चुनें")} {name}
                <ArrowRight size={17} />
              </a>
            </article>
          );
        })}
      </div>
      <p className="priceFoot">
        {t(
          "Choose a preference for launch. No card or payment required.",
          "விருப்பத் திட்டத்தைத் தேர்வு செய்யவும். கட்டணம் தேவையில்லை.",
          "पसंदीदा योजना चुनें। कार्ड या भुगतान की ज़रूरत नहीं है।",
        )}
      </p>
    </div>
  );
}
export default function Pricing() {
  const { t } = useLang();
  return (
    <main className="landing pricing">
      <header>
        <div className="wrap row between">
          <Brand />
          <div className="row login">
            <Language />
            <a href="/login">{t("Log in")}</a>
            <a className="btn" href="/app">
              {t("My tracker", "என் பதிவு", "मेरा ट्रैकर")}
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
            {t("Find your", "உங்கள்", "अपनी")}{" "}
            <span>{t("rhythm.", "வேகத்தில்.", "गति चुनें।")}</span>
          </h1>
          <p>
            {t(
              "All five pilot members have full access for free. Compare future plans in Indian rupees.",
              "ஐந்து சோதனை உறுப்பினர்களுக்கும் அனைத்து வசதிகளும் இலவசம். வரவிருக்கும் திட்டங்களை ரூபாயில் ஒப்பிடுங்கள்.",
              "पाँचों परीक्षण सदस्यों के लिए सभी सुविधाएँ मुफ़्त हैं। आगामी योजनाओं की तुलना रुपये में करें।",
            )}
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
