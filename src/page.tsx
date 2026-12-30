import { Language, useLang } from "./lang";
import { useState } from "react";
import {
  ArrowRight,
  ArrowDown,
  Menu,
  X,
  ChevronDown,
  Plus,
  LockKeyhole,
  Sunrise,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Brand } from "./ui";
import { Modal } from "./modal";
import { version } from "./model";
import { invite } from "./invitation";
import { PlanCards } from "./pricing/page";

const info = [
  [
    "Movement",
    "Morning walks, runs and workouts",
    "Start a timed walk along the beach or log your steps after work. On supported phones, motion counting works while the walk screen stays open. Add active minutes, training sessions and recovery notes.",
    "movement",
  ],
  [
    "Sleep",
    "Bedtime, wake time and rest",
    "Enter the hours you slept or record bedtime and wake time. Rate your sleep quality and look back at how rested you felt across the week.",
    "sleep",
  ],
  [
    "Hydration",
    "A glass at a time",
    "Set your usual tumbler size in millilitres. Tap to add a drink or enter the full day’s total. Your water goal is yours to adjust.",
    "hydration",
  ],
  [
    "Mood",
    "A moment to check in",
    "Choose a mood, rate your energy and note what happened. Your journal gives those numbers personal context when you look back.",
    "mood",
  ],
  [
    "Food diary",
    "Find familiar foods",
    "Search 48 illustrated foods in English, Tamil or Hindi. Add idli, dosa or sambar to a plate, adjust grams or portions and save favourites. Review estimates for energy, protein, carbs, fat and fibre.",
    "meals",
  ],
  [
    "Recipes",
    "Save the way you cook",
    "Add a food from its label or combine ingredients into a recipe. Set the batch yield once and log just your share next time you cook for the family.",
    "meals",
  ],
  [
    "Weekly plan",
    "From Sunday prep to Friday lunch",
    "Fill a seven-day menu with four meal slots a day. Choose vegetarian, eggs included or mixed options. Download a prep list that includes ingredients from your batch recipes. A plan becomes a diary entry only when you save it.",
    "weekly-plan",
  ],
  [
    "Supplements",
    "Remember your routine",
    "Record amounts from the label, choose daily or weekday reminders, and mark taken or skipped. Check remaining servings, expiry dates and a 30-day log. LifeSync doesn’t recommend doses or check interactions.",
    "supplements",
  ],
  [
    "Journal",
    "Personal notes and history",
    "Keep a short note about your day or revisit a date to edit a record. Optional sections cover screen time, measurements, symptoms and cycle tracking. Use only the sections that matter to you.",
    "journal",
  ],
  [
    "Quick log",
    "Type or speak a few totals",
    "Try “6,000 steps, mood 4” and review the recognised values before saving. On supported browsers, voice entry uses your browser’s speech service.",
    "quick log",
  ],
  [
    "Training",
    "Time a walk or a session",
    "Start, pause and finish a walk. Record workouts alongside activity and recovery, then look back at your training days in History.",
    "training",
  ],
  [
    "Habits",
    "Make your own checklist",
    "Turn a small intention into a repeatable check-in. Add the habits you care about, such as reading after dinner or tending the garden, and choose shortcuts for your Today screen.",
    "habits",
  ],
  [
    "Performance",
    "Look beyond a single day",
    "Compare weeks, months or years side by side. See how many days contributed to each period. Nutrition trends also compare recent recorded days with the previous week, keeping missing entries separate from zero.",
    "performance",
  ],
  [
    "Coach",
    "Pick one thing to focus on",
    "After a few days of entries, see how often you met your goals for steps, hydration, sleep and activity. Coaching also takes your energy and recovery entries into account.",
    "coach",
  ],
  [
    "Family",
    "A challenge you can share",
    "Invite family members into a challenge with a private code. The group sees your nickname, daily check-in and weekly count. Personal measurements and journal entries stay out of the challenge.",
    "family",
  ],
  [
    "Rewards",
    "Show up for yourself",
    "Join the optional monthly leaderboard with an alias. Earn 10 points on a day you log, once per day. If the organiser awards a prize, you can claim it and follow its delivery in Rewards.",
    "rewards",
  ],
  [
    "Connections",
    "Start with your existing records",
    "Enter daily totals, import a CSV or connect Google Health when available. Preview activity data, keep personal notes in place and give manual corrections priority over imports.",
    "settings",
  ],
  [
    "Offline entries",
    "Keep logging when the signal drops",
    "After opening the tracker online, journal changes can wait on your device until you reconnect. Review sync conflicts before replacing a value. Editing plans, recipes and routines requires a connection.",
    "today",
  ],
  [
    "Reminders",
    "Set a time that suits you",
    "Set up optional reminders for your routines in Settings. Times follow India Standard Time. Delivery depends on your browser permissions and the services enabled for the pilot.",
    "settings",
  ],
  [
    "Privacy",
    "Control your journal",
    "Export a private copy or delete your profile data. The company dashboard shows names, plans and activity dates. It excludes your private notes and measurements. Database operators have access to stored records.",
    "profile",
  ],
];
const image = (n: number) => "/art/tour/" + n + ".webp";
const questions = [
  [
    "How can I join?",
    "Open your invitation link and select Sign up. Choose a username and password, then set up your Today screen. The pilot has four member places and one administrator. All five have full access for free.",
  ],
  [
    "Can I use LifeSync without a smartwatch?",
    "Yes. Type a quick entry, use the walk timer or import daily totals. The website does not silently read all-day steps, sleep or screen time from your phone.",
  ],
  [
    "Can I switch languages?",
    "Choose English, தமிழ் or हिन्दी in the language menu. You can also change the colour theme, use dark mode and rearrange your daily shortcuts in Settings.",
  ],
  [
    "Can I try the features before logging personal data?",
    "After signing in, open the sample tracker to explore fictional entries. Changes there are temporary. Personal records belong in your own tracker.",
  ],
  [
    "Are the nutrition numbers exact?",
    "Recipes and serving sizes vary. The diary shows estimates and lets you enter your own label values. Check ingredients and allergens separately. LifeSync is a wellness journal and does not provide medical advice.",
  ],
  [
    "What if I forget my password?",
    "For a username account, contact the pilot organiser. Existing email accounts can request a reset from the sign-in screen.",
  ],
];
export default function Landing() {
  const { t } = useLang();
  const [menu, toggle] = useState(false),
    [open, select] = useState(0),
    [meal, choose] = useState(5),
    [invited] = useState(() => !!invite());
  const join = t("Sign up", "பதிவு செய்", "साइन अप");
  const links = [
    ["features", t("Features")],
    ["nutrition", t("Nutrition")],
    ["performance", t("Progress", "முன்னேற்றம்", "प्रगति")],
    ["pricing", t("Pricing")],
    ["faq", "FAQ"],
  ];
  const pic = (id: number) => (
    <img loading="lazy" src={image(id)} width="610" height="398" alt="" />
  );
  const cards = (first: number, compact = false) => (
    <div className={"stories" + (compact ? " smallStories" : "")}>
      {info.slice(first - 1, first + 3).map(([name, caption, body], i) => (
        <button
          key={name}
          className="story"
          onClick={() => select(first + i)}
          aria-haspopup="dialog"
        >
          {pic(first + i)}
          <span>
            <strong>{t(name)}</strong>
            <Plus size={20} />
          </span>
          <p>{compact ? caption : body.split(". ")[0] + "."}</p>
        </button>
      ))}
    </div>
  );
  return (
    <main className="tour">
      <header>
        <div className="frame rail">
          <Brand />
          <nav className={menu ? "expanded" : ""} aria-label="Main">
            {links.map(([id, label]) => (
              <a key={id} href={"#" + id} onClick={() => toggle(false)}>
                {label}
              </a>
            ))}
            <a className="mobileLogin" href="/login">
              {t("Log in")}
            </a>
          </nav>
          <div className="tools">
            <Language />
            <a className="desktopLogin" href="/login">
              {t("Log in")}
            </a>
            <a href="/start" className="btn">
              {join}
            </a>
            <button
              className="drawer icon"
              aria-label="Menu"
              aria-expanded={menu}
              onClick={() => toggle(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <section className="frame opening">
        <div className="welcome">
          <div className="kicker">
            <Sunrise size={21} />{" "}
            {invited ? "Your private invitation" : "LifeSync · World 17"}
          </div>
          <h1>
            {t("Find your", "உங்கள் தினசரி", "अपनी रोज़ की")}{" "}
            <em>{t("daily rhythm.", "நலத் துணை.", "लय पाएँ।")}</em>
          </h1>
          <p>
            {t(
              "From a morning walk to a late dinner, keep your meals, movement, sleep and mood in one private journal.",
              "காலை நடை முதல் இரவு உணவு வரை, உணவு, உடற்பயிற்சி, தூக்கம், மனநிலை அனைத்தையும் ஒரே இடத்தில் பதிவு செய்யுங்கள்.",
              "सुबह की सैर से रात के खाने तक, भोजन, व्यायाम, नींद और मनोदशा एक निजी डायरी में दर्ज करें।",
            )}
          </p>
          <div className="tourActions">
            <a href="/start" className="btn">
              {invited
                ? t("Create account", "கணக்கை உருவாக்கு", "खाता बनाएँ")
                : t("Join the pilot", "இணையுங்கள்", "जुड़ें")}
              <ArrowRight size={19} />
            </a>
            <a href="#features">
              {t("Explore features", "அம்சங்கள்", "सुविधाएँ देखें")}
              <ArrowDown size={17} />
            </a>
          </div>
          <small>
            <LockKeyhole size={14} />{" "}
            {t(
              "Free for five invited members",
              "ஐந்து பேருக்கு இலவசம்",
              "पाँच आमंत्रित सदस्यों के लिए मुफ़्त",
            )}
          </small>
        </div>
        <div className="vista">
          <img
            alt="Two friends on a sunrise run along Marina Beach in Chennai"
            fetchPriority="high"
            width="1536"
            height="1024"
            src={image(0)}
          />
        </div>
      </section>
      <section className="frame chapter" id="features">
        <div className="titleRow">
          <div>
            <b className="kicker">{t("Today")}</b>
            <h2>
              {t(
                "How was your day?",
                "இன்றைய நாள் எப்படி இருந்தது?",
                "आपका दिन कैसा रहा?",
              )}
            </h2>
          </div>
          <p>Choose a habit to see how it works.</p>
        </div>
        {cards(1, true)}
      </section>
      <section className="kitchen" id="nutrition">
        <div className="frame spread">
          <div className="plateArt">
            <img src={image(meal)} alt={info[meal - 1][1]} loading="lazy" />
            <div className="pagers">
              {[5, 6, 7, 8].map((i) => (
                <button
                  key={i}
                  aria-pressed={meal === i}
                  aria-label={info[i - 1][0]}
                  onClick={() => choose(i)}
                >
                  {pic(i)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <b className="kicker">{t("Nutrition")} · World 17</b>
            <h2>
              {t(
                "From your kitchen to your journal",
                "சமையலறையிலிருந்து நாட்குறிப்புக்கு",
                "रसोई से डायरी तक",
              )}
            </h2>
            <div className="foodTabs">
              {[5, 6, 7, 8].map((i) => (
                <button
                  key={i}
                  aria-pressed={meal === i}
                  onClick={() => choose(i)}
                >
                  {t(info[i - 1][0])}
                </button>
              ))}
            </div>
            <div aria-live="polite" className="foodText">
              <h3>{info[meal - 1][1]}</h3>
              <p>{info[meal - 1][2]}</p>
            </div>
            <a className="tourLink" href="/demo#meals">
              See sample meals after sign-in <ArrowRight size={18} />
            </a>
          </div>
        </div>
      </section>
      <section className="frame chapter">
        <b className="kicker">Daily tools</b>
        <h2>Log it your way</h2>
        {cards(9, true)}
      </section>
      <section id="performance" className="frame chapter">
        <b className="kicker">Progress & community</b>
        <h2>See what changes over time</h2>
        {cards(13)}
      </section>
      <section className="frame chapter where">
        <b className="kicker">Your settings</b>
        <h2>At home or on the move</h2>
        {cards(17, true)}
      </section>
      <section id="pricing" className="frame chapter">
        <b className="kicker">Launch pricing preview</b>
        <h2>Free during the pilot</h2>
        <p>All five members get full access. No payment details needed.</p>
        <PlanCards />
        <a className="tourLink" href="/pricing">
          Compare plans <ArrowRight size={18} />
        </a>
      </section>
      <section className="frame chapter ask" id="faq">
        <div>
          <b className="kicker">FAQ</b>
          <h2>Before you join</h2>
          <a className="tourLink" href="/privacy">
            Read our privacy policy <ArrowRight size={17} />
          </a>
        </div>
        <div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary className="row between">
                {q}
                <ChevronDown size={18} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <footer>
        <div className="frame rail">
          <Brand />
          <small>World 17 · v{version}</small>
          <a href="/login">{t("Log in")}</a>
          <a href="/privacy">Privacy</a>
          <a href="/start" className="btn">
            {join}
          </a>
        </div>
      </footer>
      {!!open && (
        <Modal title={t(info[open - 1][0])} close={() => select(0)}>
          <div className="storyDetail">
            {pic(open)}
            <h3>{info[open - 1][1]}</h3>
            <p>{info[open - 1][2]}</p>
            <div className="rail">
              <button
                className="icon"
                aria-label="Previous feature"
                onClick={() => select(open === 1 ? 20 : open - 1)}
              >
                <ChevronLeft />
              </button>
              <a
                href={"/demo#" + encodeURIComponent(info[open - 1][3])}
                className="tourLink"
              >
                Sign in for demo <ArrowRight size={16} />
              </a>
              <button
                className="icon"
                aria-label="Next feature"
                onClick={() => select((open % 20) + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </Modal>
      )}
    </main>
  );
}
