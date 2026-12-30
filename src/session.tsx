import { loginId } from "./invitation";
import Join from "./join";
import { Language, useLang } from "./lang";
import { useState, useEffect, Suspense, lazy } from "react";
import { Eye, EyeOff, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import { Brand } from "./ui";
import { call, client, settingsOf, signOut } from "./backend";
import { applyAppearance } from "./theme";
const Company = lazy(() => import("./admin/console"));
const Tracker = lazy(() => import("./tracker"));
import { Recovery } from "./recovery";
import { OfflineCapture } from "./offline";
import { Finish } from "./connections";
const path = location.pathname.replace(/\/+$/, "") || "/";
const adminRoute = path === "/admin" || path === "/admin/demo";
const demo = path === "/demo" || path === "/admin/demo";
const entering = path === "/start" || path === "/login";
function Access({
  message = "",
  retry = false,
}: {
  message?: string;
  retry?: boolean;
}) {
  const { t } = useLang();
  const [busy, B] = useState(false),
    [visible, V] = useState(false),
    [error, E] = useState(message);
  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    B(true);
    E("");
    let authenticated = false;
    try {
      const { error } = await client.auth.signInWithPassword({
        email: loginId(String(f.get("email"))),
        password: String(f.get("password")),
      });
      if (error)
        throw Error(
          error.status === 429
            ? "Too many attempts. Please try again later."
            : error.status === 400
              ? "Check your username or email and password."
              : "Sign-in could not connect. Please try again.",
        );
      authenticated = true;
      const access = await call({ action: "check" });
      applyAppearance(settingsOf(access.settings));
      location.replace(entering ? "/app" : location.pathname + location.hash);
    } catch (err) {
      if (authenticated) await signOut().catch(() => {});
      E(err instanceof Error ? err.message : "Could not sign in.");
      B(false);
    }
  }
  return (
    <main className="gate">
      <section className="gatePanel">
        <div className="row between">
          <Brand />
          <Language />
        </div>
        <div className="gateInner">
          <div className="pilotLabel">
            <ShieldCheck size={17} />
            World 17 · Private pilot
          </div>
          <h1>{adminRoute ? "Company sign-in" : t("Welcome back.")}</h1>
          <p>
            {adminRoute
              ? "Use the account assigned to the administrator seat."
              : t(
                  "Use your pilot username or email and password.",
                  "உங்கள் மின்னஞ்சல் மற்றும் கடவுச்சொல்லைப் பயன்படுத்தவும்.",
                  "अपने खाते का ईमेल और पासवर्ड दर्ज करें।",
                )}
          </p>
          <form onSubmit={login} className="stack">
            <label>
              {t(
                "Username or email",
                "பயனர்பெயர் அல்லது மின்னஞ்சல்",
                "यूज़रनेम या ईमेल",
              )}
              <span className="gateInput">
                <UserRound size={19} />
                <input
                  name="email"
                  type="text"
                  autoCapitalize="none"
                  autoComplete="username"
                  required
                  placeholder="Username or email"
                />
              </span>
            </label>
            <label>
              {t("Password")}
              <span className="gateInput">
                <LockKeyhole size={19} />
                <input
                  name="password"
                  required
                  autoComplete="current-password"
                  type={visible ? "text" : "password"}
                  placeholder={t(
                    "Enter your password",
                    "கடவுச்சொல்லை உள்ளிடவும்",
                    "पासवर्ड दर्ज करें",
                  )}
                />
                <button
                  type="button"
                  aria-label={visible ? "Hide password" : "Show password"}
                  aria-pressed={visible}
                  className="icon"
                  onClick={() => V(!visible)}
                >
                  {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </span>
            </label>
            {!!error && (
              <div className="notice" role="alert">
                {error}
              </div>
            )}
            <button disabled={busy} className="btn wide">
              {busy ? "Signing in…" : t("Sign in")}
            </button>
          </form>
          {!adminRoute && (
            <a className="link recoveryLink" href="/start">
              Create account with an invitation
            </a>
          )}
          <a className="link recoveryLink" href="/forgot">
            {t("Forgot password?")}
          </a>
          {retry && (
            <button className="link" onClick={() => location.reload()}>
              Check my access again
            </button>
          )}
          <details>
            <summary>Need access or a new password?</summary>
            <p>
              Ask the pilot organiser to confirm your account, reset your
              password or check your seat. Registration is by invitation only.
            </p>
          </details>
        </div>
        <div className="row between gateFoot">
          <a href="/">Home</a>
          <a href="/pricing">Pricing</a>
          <a href={adminRoute ? "/app" : "/admin"}>
            {adminRoute ? "Member sign-in" : "Company sign-in"}
          </a>
        </div>
      </section>
      <aside className="gateArt">
        <div>
          <b>LifeSync</b>
          <h2>One day at a time.</h2>
          <span>Movement, mood, rest and daily habits.</span>
        </div>
      </aside>
    </main>
  );
}
function Session() {
  const [state, S] = useState("loading"),
    [error, E] = useState(""),
    [isAdmin, admin] = useState(false);
  useEffect(() => {
    let running = true,
      owner = "",
      checking = false;
    function denied() {
      if (running) {
        localStorage.removeItem("ls-last-seat");
        S("login");
        E(
          "This account has no active pilot seat. Ask the organiser to check your access.",
        );
      }
    }
    async function inspect() {
      if (checking || (owner && !navigator.onLine)) return;
      checking = true;
      try {
        const { data } = await client.auth.getSession();
        if (!data.session) {
          if (running) {
            localStorage.removeItem("ls-last-seat");
            S("login");
          }
          return;
        }
        if (owner && data.session.user.id !== owner) {
          location.reload();
          return;
        }
        const self = await call({ action: "check" });
        if (!running) return;
        if (!owner) {
          owner = data.session.user.id;
          applyAppearance(settingsOf(self.settings));
        }
        if (entering) {
          location.replace("/app");
          return;
        }
        admin(self.admin);
        S(adminRoute && !self.admin ? "blocked" : "ready");
      } catch (err) {
        if (
          owner &&
          err instanceof Error &&
          /reach your pilot/.test(err.message)
        )
          return;
        if (running) {
          E(
            err instanceof Error
              ? err.message
              : "Unable to check pilot access.",
          );
          S("login");
        }
      } finally {
        checking = false;
      }
    }
    if (path === "/logout") {
      signOut()
        .then(() => location.replace("/login"))
        .catch(() => {
          E("Sign-out failed. Check your connection and retry.");
          S("login");
        });
      return;
    }
    inspect();
    window.addEventListener("online", inspect);
    const timer = setInterval(() => {
      if (owner && !document.hidden) inspect();
    }, 45000);
    const recheck = () => {
      if (owner && !document.hidden) inspect();
    };
    const back = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (
        owner &&
        (event === "SIGNED_OUT" || (session && session.user.id !== owner))
      ) {
        localStorage.removeItem("ls-last-seat");
        location.replace("/login");
      }
    });
    window.addEventListener("pageshow", back);
    document.addEventListener("visibilitychange", recheck);
    window.addEventListener("pilot-denied", denied);
    return () => {
      running = false;
      clearInterval(timer);
      window.removeEventListener("online", inspect);
      subscription.unsubscribe();
      window.removeEventListener("pageshow", back);
      document.removeEventListener("visibilitychange", recheck);
      window.removeEventListener("pilot-denied", denied);
    };
  }, []);
  if (state === "loading")
    return (
      <main className="loading">
        <Brand />
        <p>Checking pilot access…</p>
      </main>
    );
  if (state === "blocked")
    return (
      <main className="loading">
        <Brand />
        <h2>Administrator access required</h2>
        <p>Your tester account has full access to personal features.</p>
        <a href="/app" className="btn">
          Open my tracker
        </a>
        <a className="link" href="/logout">
          Sign out
        </a>
      </main>
    );
  if (state === "login" && path === "/start" && !error) return <Join />;
  if (state === "login") return <Access message={error} retry={!!error} />;
  return (
    <Suspense
      fallback={
        <main className="loading">
          <Brand />
          Loading your workspace…
        </main>
      }
    >
      {adminRoute ? (
        <Company demo={demo} />
      ) : (
        <Tracker operator={isAdmin} demo={demo} logout="/logout" />
      )}
    </Suspense>
  );
}

export default function Workspace() {
  const [cold, setCold] = useState(() => path === "/app" && !navigator.onLine);
  return path === "/health/callback" ? (
    <Finish />
  ) : path === "/reset" || path === "/forgot" ? (
    <Recovery />
  ) : cold ? (
    <OfflineCapture resume={() => setCold(false)} />
  ) : (
    <Session />
  );
}
