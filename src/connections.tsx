import { useState, useEffect } from "react";
import {
  Activity,
  Upload,
  Download,
  CloudCheck,
  BellRing,
  ArrowRight,
  Smartphone,
} from "lucide-react";
import { nowIST, type Log } from "./model";

import { readDailyCSV, type Imports } from "./sources";
import { api, connect, removePush } from "./backend";
export function PushSettings({ demo }: { demo: boolean }) {
  const [enabled, S] = useState(false),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  const can =
    "PushManager" in window &&
    "serviceWorker" in navigator &&
    "Notification" in window;
  useEffect(() => {
    if (!can || demo) return;
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then(async (s) => {
        if (s) S((await connect("device", { endpoint: s.endpoint })).active);
      })
      .catch(() => {});
  }, [demo]);
  async function toggle() {
    B(true);
    M("");
    try {
      if (enabled) {
        await removePush();
        S(false);
        M("Background reminders disabled on this device.");
      } else {
        if ((await Notification.requestPermission()) !== "granted")
          throw Error(
            "Allow notifications in browser settings or use your calendar.",
          );
        const { key } = await connect("key");
        const reg = await navigator.serviceWorker.ready;
        const sub =
          (await reg.pushManager.getSubscription()) ||
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: key,
          }));
        try {
          await connect("push", { sub: sub.toJSON() });
        } catch (e) {
          await sub.unsubscribe();
          throw e;
        }
        localStorage.setItem("ls-background", "1");
        S(true);
        M("Test notification sent. Save reminder changes to set the schedule.");
      }
    } catch (err) {
      M(err instanceof Error ? err.message : "Could not change notifications.");
    } finally {
      B(false);
    }
  }
  return (
    <section className="devicePanel">
      <h3 className="row">
        <BellRing size={19} />
        Background reminders
      </h3>
      <p>
        {demo
          ? "Open your real tracker to enable notifications."
          : can
            ? "Get a private alert even when the page is closed. The lock screen won’t show the reminder text. Signing out disables delivery on this device."
            : "Use a supported browser, or add LifeSync to your home screen on iPhone. Calendar reminders work separately."}
      </p>
      {can && !demo && (
        <button className="btn second" disabled={busy} onClick={toggle}>
          {busy
            ? "Updating…"
            : enabled
              ? "Turn off background alerts"
              : "Enable & send a test"}
        </button>
      )}
      {msg && <small role="status">{msg}</small>}
    </section>
  );
}
export function Connections({
  demo,
  imports,
  linked,
  synced,
}: {
  demo: boolean;
  imports: Imports;
  linked: boolean;
  synced: string;
}) {
  const [ready, R] = useState<boolean>(),
    [data, D] = useState<Log>(),
    [msg, M] = useState(""),
    [busy, B] = useState(false),
    [confirm, C] = useState("");
  const n = Object.keys(imports.file || {}).length;
  useEffect(() => {
    if (!demo)
      connect("status")
        .then((d) => R(d.ready))
        .catch(() => R(false));
    const flash = sessionStorage.getItem("ls-connect-msg");
    if (flash) {
      M(flash);
      sessionStorage.removeItem("ls-connect-msg");
    }
  }, []);
  async function action(op: string) {
    B(true);
    M("");
    try {
      if (op === "start") {
        const { url } = await connect(op);
        location.assign(url);
        return;
      }
      if (["importFile", "clearFile"].includes(op))
        await api({ action: op, rows: data });
      else {
        const r = await connect(op);
        sessionStorage.setItem(
          "ls-connect-msg",
          op === "sync"
            ? r.days + " days refreshed"
            : r.revoked
              ? "Google disconnected. Imported activity removed."
              : "Disconnected locally. Revoke LifeSync in your Google account too.",
        );
      }
      location.reload();
    } catch {
      M(
        "Unable to update. Check your connection or reconnect your Google account.",
      );
      B(false);
    }
  }
  return (
    <section className="card stack" id="connections">
      <h3 className="row">
        <CloudCheck size={21} />
        Connected data
      </h3>
      <p>
        Daily totals appear once. Your own edits take priority, followed by
        Google Health, then CSV. Imports never earn challenge points.
      </p>
      {demo ? (
        <p>Use your personal tracker to connect a source.</p>
      ) : (
        <>
          <div className="sourceGrid">
            <section className="devicePanel">
              <h3 className="row">
                <Activity size={19} />
                Google Health
              </h3>
              <p>
                With permission, LifeSync reads 14 days of steps, distance and
                active minutes for your private trends. Daily totals and a
                connection token are stored in Supabase. Sync runs on opening
                the tracker and on request.
              </p>
              <small>
                Disconnect to remove Google totals.{" "}
                <a href="/privacy" className="link">
                  Data policy
                </a>
              </small>
              {linked && synced && (
                <small>
                  Last sync · {new Date(synced).toLocaleString("en-IN")}
                </small>
              )}
              {ready ? (
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => action(linked ? "sync" : "start")}
                >
                  {linked ? "Sync now" : "Connect Google Health"}
                  <ArrowRight size={16} />
                </button>
              ) : (
                <b>
                  {ready === false
                    ? "Google connection unavailable · use CSV"
                    : "Checking availability…"}
                </b>
              )}
              {linked && (
                <>
                  {ready && (
                    <button
                      className="link"
                      disabled={busy}
                      onClick={() => action("start")}
                    >
                      Reconnect Google
                    </button>
                  )}
                  <button
                    className="link"
                    disabled={busy}
                    onClick={() => C("disconnect")}
                  >
                    Disconnect & remove Google data
                  </button>
                </>
              )}
            </section>
            <section className="devicePanel">
              <h3 className="row">
                <Upload size={19} />
                Import daily totals
              </h3>
              <p>
                One row per day, up to 366 days. Use kilometres for distance,
                minutes for activity, hours for sleep and ml for water. Leave
                unknown values blank.
              </p>
              <a className="link row" download href="/daily-totals.csv">
                <Download size={16} />
                CSV template
              </a>
              <label className="picker">
                Select a CSV file
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    D(undefined);
                    M("");
                    if (!file) return;
                    try {
                      if (file.size > 128000)
                        throw Error("Keep the file under 128 KB.");
                      D(readDailyCSV(await file.text(), nowIST()));
                    } catch (err) {
                      M((err as Error).message);
                    }
                  }}
                />
              </label>
              {data && (
                <>
                  <small>
                    {Object.keys(data).length} days ready. Matching file dates
                    will be replaced.
                  </small>
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() => action("importFile")}
                  >
                    Import totals
                  </button>
                </>
              )}
              {!!n && (
                <button
                  className="link"
                  disabled={busy}
                  onClick={() => C("clearFile")}
                >
                  Clear {n} imported file days
                </button>
              )}
            </section>
          </div>
          {confirm && (
            <div className="stack">
              <p>
                Remove all {confirm === "disconnect" ? "Google" : "CSV"}{" "}
                imports? Your own entries will stay.
              </p>
              <div className="row controls">
                <button className="btn second" onClick={() => C("")}>
                  Cancel
                </button>
                <button
                  disabled={busy}
                  className="btn"
                  onClick={() => action(confirm)}
                >
                  Confirm removal
                </button>
              </div>
            </div>
          )}
          {msg && (
            <p className="notice" role="status">
              {msg}
            </p>
          )}
        </>
      )}
    </section>
  );
}

export function Finish() {
  const [note, S] = useState("Connecting Google Health…");
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    history.replaceState(null, "", "/health/callback");
    if (!q.get("code") || !q.get("state")) {
      S("No connection made. You can continue logging manually.");
      return;
    }
    connect("finish", { code: q.get("code"), state: q.get("state") })
      .then(({ days }) => {
        sessionStorage.setItem(
          "ls-connect-msg",
          "Google connected · " + days + " days synced",
        );
        location.replace("/app#profile");
      })
      .catch(() =>
        S(
          "Connection expired or declined. Return to your profile and reconnect.",
        ),
      );
  }, []);
  return (
    <main className="setup">
      <p role="status">{note}</p>
      <a className="link" href="/app#profile">
        Return to profile
      </a>
    </main>
  );
}
export function Install() {
  const [event, E] = useState<any>((window as any).lsInstall);
  useEffect(() => {
    const update = () => E((window as any).lsInstall);
    window.addEventListener("ls-install", update);
    return () => window.removeEventListener("ls-install", update);
  }, []);
  if (matchMedia("(display-mode: standalone)").matches) return null;
  return (
    <section className="card stack">
      <h3 className="row">
        <Smartphone size={20} />
        LifeSync on your home screen
      </h3>
      <p>
        Install from your browser for a full-screen workspace and offline quick
        logs. On iPhone, use Share → Add to Home Screen.
      </p>
      {event && (
        <button
          className="btn second"
          onClick={async () => {
            await event.prompt();
            (window as any).lsInstall = null;
            E(null);
          }}
        >
          Install LifeSync
        </button>
      )}
    </section>
  );
}
