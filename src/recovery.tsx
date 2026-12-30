import { useState } from "react";
import { Brand } from "./ui";
import { client, signOut } from "./backend";
import { KeyRound } from "lucide-react";

export function Recovery() {
  const [step, S] = useState(
    location.pathname === "/reset" ? "reset" : "request",
  );
  const [note, N] = useState(""),
    [busy, B] = useState(false);
  const reset = step === "reset";
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    B(true);
    N("");
    const form = new FormData(e.currentTarget);
    try {
      if (!reset) {
        const result = await client.auth.resetPasswordForEmail(
          String(form.get("email")).trim(),
          { redirectTo: location.origin + "/reset" },
        );
        if (result.error)
          throw Error(
            "Email recovery is unavailable or rate limited. Ask the pilot organiser to reset your password.",
          );
        S("sent");
      } else {
        const password = String(form.get("password"));
        if (password !== form.get("confirm"))
          throw Error("The passwords must match.");
        const code = new URLSearchParams(location.search).get("code");
        if (code) {
          const { error } = await client.auth.exchangeCodeForSession(code);
          if (error)
            throw Error(
              "This link has expired or was opened in another browser. Request a new one.",
            );
          history.replaceState(null, "", "/reset");
        } else if (!(await client.auth.getUser()).data.user)
          throw Error(
            "Open the link from your recovery email in this browser.",
          );
        const { error } = await client.auth.updateUser({ password });
        if (error)
          throw Error(
            "Password update failed. Try a different password or request a new link.",
          );
        await signOut();
        S("done");
      }
    } catch (err) {
      N(err instanceof Error ? err.message : "Please reconnect and retry.");
    } finally {
      B(false);
    }
  }
  return (
    <main className="setup">
      <Brand />
      <section className="card stack offlineBox">
        <KeyRound />
        <h1>
          {step === "sent"
            ? "Check your inbox"
            : step === "done"
              ? "Password changed"
              : reset
                ? "Set a new password"
                : "Forgot your password?"}
        </h1>
        {step === "sent" ? (
          <p>
            If an eligible account exists, open the recovery email in this
            browser. Contact the pilot organiser if it doesn’t arrive.
          </p>
        ) : (
          step !== "done" && (
            <form className="stack" onSubmit={submit}>
              {!reset && (
                <p>
                  Signed up with a username? Ask the pilot organiser to reset
                  your password. This form is for email accounts.
                </p>
              )}
              {reset ? (
                <>
                  {["password", "confirm"].map((k) => (
                    <label key={k}>
                      {k === "confirm"
                        ? "Confirm password"
                        : "New password · 10+ characters"}
                      <input
                        name={k}
                        autoComplete="new-password"
                        type="password"
                        required
                        minLength={10}
                        maxLength={72}
                      />
                    </label>
                  ))}
                </>
              ) : (
                <label>
                  Account email
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                  />
                </label>
              )}
              <button className="btn" disabled={busy}>
                {busy
                  ? "Please wait…"
                  : reset
                    ? "Save new password"
                    : "Email recovery link"}
              </button>
            </form>
          )
        )}
        {note && <p role="alert">{note}</p>}
        <a href="/login" className="link">
          Back to sign in
        </a>
      </section>
    </main>
  );
}
