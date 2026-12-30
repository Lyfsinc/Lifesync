"use client";
import { Language, useLang } from "./lang";
import { useState } from "react";
import {
  Activity,
  Menu,
  Play,
  Footprints,
  Moon,
  Check,
  LockKeyhole,
  Plus,
  ChevronDown,
} from "lucide-react";
import { PlanCards } from "./pricing/page";
import { Art, Brand } from "./ui";
import { Modal } from "./modal";
import { version } from "./model";
const features = [
  [
    "Movement",
    "Steps, walks & workouts",
    "Start a walk timer or enter your daily steps. On supported phones, try motion counting while the walk screen stays open.",
  ],
  [
    "Sleep",
    "Hours & quality",
    "Set bedtime and wake time or log your total hours. Add a quick rating for how rested you felt.",
  ],
  [
    "Hydration",
    "Drinks & daily goals",
    "Tap once to add your favourite glass, or enter a daily total. Adjust the amount and goal whenever your routine changes.",
  ],
  [
    "Mood",
    "Emotions & energy",
    "Check in with a tap. Add context to your own private journal whenever you want to remember more.",
  ],
  [
    "Habits",
    "Personal routines",
    "Create a personal checklist for the routines you care about. Mark a habit complete with one tap.",
  ],
];
const faqs = [
  [
    "Do I need a smartwatch?",
    "No. Use LifeSync on your phone or computer. Try a timed walk, log your daily totals, or type several things at once. Step estimates during walks require motion permission and a supported phone.",
  ],
  [
    "What does LifeSync track automatically?",
    "The web app tracks in-app timers, activity during supported walk sessions, habit counts and progress over time. It cannot silently read your phone’s screen time, sleep, or all-day steps. Connect a supported source when available, import a CSV or enter totals yourself.",
  ],
  [
    "Who can see my entries?",
    "Your entries are linked to your signed-in account. Other members cannot read them. Monthly rankings show your alias, points and rank. Family challenges show your nickname, today’s check-in and your weekly count to the group. Company administrators can see member names, membership plan and activity dates. Your measurements and notes stay out of the admin dashboard. You can leave a challenge at any time.",
  ],
  [
    "How do rewards work?",
    "Opt in with an alias and earn 10 points per day you log during the month, at most once per day. At month end, LifeSync can give an in-app award to an individual or the top ten. Claim your award under Rewards and check back for its delivery reference. Past dates earn no new points.",
  ],
  [
    "Can I try it first?",
    "The private pilot is limited to five assigned accounts. Sign in to explore fictional sample history or start your personal journal. LifeSync does not diagnose medical conditions.",
  ],
];
export default function Landing() {
  const { t } = useLang();
  const [menu, toggle] = useState(false),
    [info, set] = useState(-1),
    [unit, change] = useState(0);
  const u = ["Weekly", "Monthly", "Annual"][unit];
  const vals = [
    [5820, 6400, 6150, 7810],
    [5846, 6574, 7138, 7490],
    [5012, 6349, 7190],
  ][unit];
  return (
    <main className="landing">
      <header>
        <div className="wrap row between">
          <Brand />
          <nav className={menu ? "open" : ""}>
            {["Features", "Performance", "Rewards", "Pricing"].map((x) => (
              <a
                key={x}
                onClick={() => toggle(false)}
                href={x === "Pricing" ? "/pricing" : "#" + x.toLowerCase()}
              >
                {t(x)}
              </a>
            ))}
          </nav>
          <div className="row login">
            <Language />
            <a href="/login">{t("Log in")}</a>
            <a href="/start" className="btn">
              {t("Pilot access")}
            </a>
            <button
              className="icon mobilemenu"
              aria-label="Toggle menu"
              aria-expanded={menu}
              onClick={() => toggle(!menu)}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      <section className="hero">
        <div className="landscape"></div>
        <div className="wrap">
          <div className="intro">
            <div className="eyebrow">
              <Activity size={18} strokeWidth={2.4} /> World 17 · Private pilot
            </div>
            <h1>
              {t("Your wellness,", "உங்கள் நலம்,", "आपकी सेहत,")}
              <br />
              <span>{t("in sync.", "ஒரே இடத்தில்.", "एक जगह।")}</span>
            </h1>
            <p>
              {t(
                "Log sleep, steps, water, and mood in seconds. Compare your progress and earn rewards for consistency.",
                "தூக்கம், நடை, தண்ணீர் மற்றும் மனநிலையைப் பதிவு செய்யுங்கள். முன்னேற்றத்தை ஒப்பிட்டுப் பரிசுகளைப் பெறுங்கள்.",
                "नींद, कदम, पानी और मनोदशा दर्ज करें। अपनी प्रगति की तुलना करें और नियमितता के लिए इनाम पाएँ।",
              )}
            </p>
            <div className="row heroactions">
              <a className="btn" href="/start">
                {t("Open tracker")}
              </a>
              <a className="btn second" href="/demo">
                <Play size={17} strokeWidth={2.3} fill="currentColor" />
                {t("Sample tracker")}
              </a>
            </div>
          </div>
        </div>
        <div className="float stepfloat" aria-label="Example step count">
          <div className="row">
            <b>
              <Footprints size={23} />
            </b>
            <section>
              Steps today<strong>8,432</strong>
            </section>
          </div>
          <div className="track">
            <div style={{ width: "84%" }} />
          </div>
        </div>
        <div className="float sleepfloat" aria-label="Example sleep duration">
          <div className="row">
            <b>
              <Moon size={23} fill="var(--tone)" strokeWidth={1.5} />
            </b>
            <section>
              Sleep<strong>7h 32m</strong>
            </section>
          </div>
        </div>
      </section>
      <section className="wrap feature" id="features">
        <h2>One place for your daily habits</h2>
        <div className="tiles">
          {features.map(([title, copy], i) => (
            <button
              className={"tile tint" + i}
              key={title}
              onClick={() => set(i)}
            >
              <Art n={i} />
              <h3>{title}</h3>
              <p>{copy}</p>
              <Plus className="fplus" size={20} />
            </button>
          ))}
        </div>
      </section>
      <section className="wrap featureSplit" id="performance">
        <div className="plot card">
          <div className="row between">
            <b>Average daily steps</b>
            <small>Example</small>
          </div>
          <div className="columns">
            {vals.map((v, i) => (
              <div key={i}>
                <b>{v.toLocaleString("en-US")}</b>
                <i style={{ height: v / 48 }} />
                <small>
                  {unit === 0
                    ? "Week " + (i + 1)
                    : unit === 1
                      ? ["Jan", "Feb", "Mar", "Apr"][i]
                      : 2024 + i}
                </small>
              </div>
            ))}
          </div>
          <div className="seg">
            {["Weekly", "Monthly", "Annual"].map((n, i) => (
              <button
                key={n}
                onClick={() => change(i)}
                className={u === n ? "on" : ""}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        <div>
          <small className="tag">Performance</small>
          <h2>See how your routine changes.</h2>
          <p>
            Compare two weeks, four months, or several years side by side.
            Choose the dates yourself and see how many days you logged in each
            period.
          </p>
          <a href="/demo#performance" className="btn">
            Try comparisons
          </a>
        </div>
      </section>
      <section className="wrap menuShow17">
        <div className="paint17 foodBanner0">
          <div>
            <b>{t("Nutrition")} · World 17</b>
            <h2>
              {t("From plate to plan", "உணவும் திட்டமும்", "थाली से योजना तक")}
            </h2>
            <p>
              {t(
                "Explore 48 illustrated foods, save family recipes, plan your week and track supplements.",
                "48 உணவுப் படங்கள், சமையல் குறிப்புகள், வார உணவுத் திட்டம் மற்றும் சத்து மாத்திரைப் பதிவு.",
                "48 खाद्य चित्र देखें, रेसिपी सहेजें, सप्ताह की योजना बनाएँ और सप्लीमेंट दर्ज करें।",
              )}
            </p>
            <div>
              <a className="btn second" href="/demo#meals">
                {t("Food diary")}
              </a>
            </div>
          </div>
        </div>
      </section>
      <section className="wrap together public16">
        <div>
          <b>
            {t("Family")} · {t("Coach")} · {t("Meals")}
          </b>
          <h2>
            {t(
              "Build a routine together",
              "இணைந்து பழகுவோம்",
              "मिलकर आदत बनाएँ",
            )}
          </h2>
          <p>
            {t(
              "Plan your week, log familiar meals and share a daily check-in with family. Your journal stays private.",
              "வாரத்தைத் திட்டமிட்டு, உணவைப் பதிவு செய்து, குடும்பத்துடன் சவாலில் பங்கேற்கவும். உங்கள் நாட்குறிப்பு தனிப்பட்டது.",
              "हफ़्ते की योजना बनाएँ, भोजन दर्ज करें और परिवार के साथ चुनौती पूरी करें। आपकी डायरी निजी रहेगी।",
            )}
          </p>
          <div>
            <a className="btn second" href="/demo#family">
              {t(
                "Explore family challenges",
                "குடும்பச் சவால்கள்",
                "परिवार की चुनौतियाँ",
              )}
            </a>
          </div>
        </div>
      </section>
      <section id="rewards" className="wrap featureSplit rewardbox">
        <div>
          <small className="tag">Rewards</small>
          <h2>Consistency counts.</h2>
          <p>
            Join with a nickname and earn points for days you log. Each month,
            LifeSync can recognise the top ten or an individual with a company
            award.
          </p>
          <a className="btn second" href="/demo#rewards">
            Explore rewards
          </a>
        </div>
        <Art n={5} />
      </section>
      <section className="wrap feature" id="pricing">
        <h2>Choose your plan</h2>
        <p>
          Launch pricing preview. All five testers have full access for free.
        </p>
        <PlanCards />
        <a href="/pricing" className="link pricinglink">
          Compare all plan features
        </a>
      </section>
      <section className="wrap faq">
        <h2>Common questions</h2>
        {faqs.map(([q, a]) => (
          <details key={q}>
            <summary className="row between">
              {q}
              <ChevronDown size={20} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <footer>
        <div className="wrap row between">
          <Brand />
          <a href="/privacy">Privacy</a>
          <small>World 17 · v{version}</small>
          <a href="/pricing">Pricing</a>
          <a href="/demo#settings">Try settings</a>
          <button className="link row" onClick={() => set(5)}>
            <LockKeyhole size={16} /> Privacy
          </button>
        </div>
      </footer>
      {info >= 0 && (
        <Modal
          close={() => set(-1)}
          title={features[info]?.[0] || "Privacy & data"}
        >
          {info === 5 ? (
            <>
              <p>
                Supabase stores your logs and preferences. Your pilot
                administrator sees names and activity dates. Your notes and
                measurements are excluded from the dashboard. Database operators
                can access stored records. Export or delete your journal in
                Profile. Email is opt-in. The demo uses temporary sample data.
              </p>
              <p>
                Reward participation is optional. Only your alias, score and
                rank are visible to other participants. Voice entry, when
                enabled, uses your browser’s speech service, which may send
                audio to its provider.
              </p>
            </>
          ) : (
            <>
              <Art n={info} cls="bigart" />
              <p>{features[info][2]}</p>
              <a
                className="btn wide"
                href={"/demo#" + features[info][0].toLowerCase()}
              >
                Try in demo
              </a>
            </>
          )}
        </Modal>
      )}
    </main>
  );
}
