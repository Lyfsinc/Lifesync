import { useEffect, useState } from "react";
import { Brand } from "./ui";
import { Language, useLang } from "./lang";
import { client, call, signOut } from "./backend";
import { invite, clearInvite, loginId } from "./invitation";
import { ShieldCheck, Eye, EyeOff } from "lucide-react";

export default function Join() {
  const { t } = useLang();
  const [token, setToken] = useState(invite);
  const [state, set] = useState(token ? "checking" : "missing");
  const [problem, warn] = useState("");
  const [visible, show] = useState(false);
  const [busy, wait] = useState(false);
  async function request(body: object) {
    const { data, error } = await client.functions.invoke("lifesync-join", {
      body: { ...body, invitation: token },
    });
    return error ? "unavailable" : data?.status || "unavailable";
  }
  useEffect(() => {
    if (!token) return;
    let current = true;
    request({ action: "check" })
      .then((s) => {
        if (current) set(s);
      })
      .catch(() => {
        if (current) set("unavailable");
      });
    return () => {
      current = false;
    };
  }, [token]);
  async function signup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const username = String(f.get("username")).trim().toLowerCase(),
      password = String(f.get("password"));
    if (password !== f.get("confirm")) return warn("The passwords must match.");
    if (new TextEncoder().encode(password).length > 72)
      return warn("Use a shorter passphrase, up to 72 bytes.");
    wait(true);
    warn("");
    try {
      const result = await request({ action: "join", username, password });
      if (result === "taken")
        return warn(
          "That username is taken. Try another or sign in if you already joined.",
        );
      if (result === "input")
        return warn("Check your username and choose a stronger password.");
      if (result !== "created") {
        set(result);
        return;
      }
      clearInvite();
      set("created");
      const r = await client.auth.signInWithPassword({
        email: loginId(username),
        password,
      });
      if (r.error) return;
      try {
        await call({ action: "check" });
        location.replace("/app");
      } catch {
        await signOut();
      }
    } catch {
      warn("Check your connection and try again.");
    } finally {
      wait(false);
    }
  }
  const ready = state === "tester" || state === "admin";
  return (
    <main className="gate joining">
      <section className="gatePanel">
        <div className="row between">
          <Brand />
          <Language />
        </div>
        <div className="gateInner">
          <div className="pilotLabel">
            <ShieldCheck size={16} />{" "}
            {state === "admin"
              ? "Administrator invitation"
              : "World 17 · Private pilot"}
          </div>
          <h1>
            {state === "full"
              ? "Invite fully used"
              : state === "created"
                ? "Account created"
                : t(
                    "Join LifeSync",
                    "LifeSync இல் இணையுங்கள்",
                    "LifeSync से जुड़ें",
                  )}
          </h1>
          {ready ? (
            <>
              <p>
                {state === "admin"
                  ? "This account will manage the pilot. Keep this invitation private."
                  : t(
                      "Get full access for free. Choose a username and password for this pilot.",
                      "இலவச முழு அணுகல். பயனர்பெயர் மற்றும் கடவுச்சொல்லைத் தேர்ந்தெடுக்கவும்.",
                      "मुफ़्त पहुँच के लिए यूज़रनेम और पासवर्ड चुनें।",
                    )}
              </p>
              <form onSubmit={signup} className="stack">
                <label>
                  {t("Username", "பயனர்பெயர்", "यूज़रनेम")}
                  <input
                    name="username"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    minLength={3}
                    maxLength={24}
                    pattern="[a-zA-Z][a-zA-Z0-9_]{2,23}"
                    aria-describedby="userhint"
                  />
                  <small id="userhint">
                    3–24 letters, digits or underscores. Start with an English
                    letter.
                  </small>
                </label>
                {["password", "confirm"].map((n, i) => (
                  <label key={n}>
                    {i
                      ? t(
                          "Confirm password",
                          "கடவுச்சொல்லை உறுதிசெய்யவும்",
                          "पासवर्ड दोहराएँ",
                        )
                      : t("Password")}
                    <span className="gateInput">
                      <input
                        required
                        autoComplete="new-password"
                        type={visible ? "text" : "password"}
                        minLength={10}
                        maxLength={72}
                        placeholder={
                          i ? "Repeat password" : "At least 10 characters"
                        }
                        name={n}
                      />
                      {!i && (
                        <button
                          type="button"
                          className="icon"
                          aria-label={
                            visible ? "Hide passwords" : "Show passwords"
                          }
                          onClick={() => show(!visible)}
                        >
                          {visible ? <EyeOff /> : <Eye />}
                        </button>
                      )}
                    </span>
                  </label>
                ))}
                <small>
                  Save your login. Username accounts need the organiser’s help
                  for password resets.{" "}
                  <a className="link" href="/privacy">
                    Privacy
                  </a>
                </small>
                {problem && <div role="alert">{problem}</div>}
                <button className="btn" disabled={busy}>
                  {busy
                    ? "Creating account…"
                    : t("Create account", "கணக்கை உருவாக்கு", "खाता बनाएँ")}
                </button>
              </form>
            </>
          ) : (
            <div role="status">
              {state === "checking" ? (
                <p>Checking invitation…</p>
              ) : state === "created" ? (
                <p>Use your new username and password to sign in.</p>
              ) : state === "full" ? (
                <p>
                  All places for this invitation have been claimed. If you’ve
                  already registered, sign in below.
                </p>
              ) : state === "unavailable" ? (
                <>
                  <p>
                    We couldn’t reach registration. If you just submitted, try
                    signing in first.
                  </p>
                  <button className="link" onClick={() => location.reload()}>
                    Retry
                  </button>
                </>
              ) : (
                <>
                  <p>
                    {state === "invalid" ? "That invitation is invalid. " : ""}
                    Open the private link from the organiser or paste it below.
                    The pilot has five places.
                  </p>
                  <form
                    className="stack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const code =
                        String(new FormData(e.currentTarget).get("invite"))
                          .trim()
                          .split("#invite=")
                          .pop() || "";
                      if (!/^[0-9a-f]{48}$/.test(code) || code === token) {
                        set("invalid");
                        return;
                      }
                      set("checking");
                      setToken(code);
                    }}
                  >
                    <label>
                      Invitation link
                      <input
                        type="password"
                        required
                        name="invite"
                        autoComplete="off"
                      />
                    </label>
                    <button className="btn">Check invitation</button>
                  </form>
                </>
              )}
            </div>
          )}
          <a className="link recoveryLink" href="/login">
            Already registered? {t("Sign in")}
          </a>
        </div>
        <div className="row between gateFoot">
          <a href="/">Home</a>
          <a href="/privacy">Privacy</a>
        </div>
      </section>
      <aside className="gateArt">
        <div>
          <b>LifeSync</b>
          <h2>One day at a time.</h2>
        </div>
      </aside>
    </main>
  );
}
