import { useState, useEffect } from "react";
import { CloudOff, CloudUpload } from "lucide-react";
import { Brand } from "./ui";
import {
  nowIST,
  parseQuick,
  tidy,
  metrics,
  type Log,
  type Entry,
} from "./model";
import { drafts } from "./drafts";
import { reconcile, type Draft } from "./sources";
import { api } from "./backend";

export function OfflineCapture({ resume }: { resume: () => void }) {
  const [text, set] = useState(""),
    [note, N] = useState(""),
    [saving, B] = useState(false);
  const parsed = tidy(parseQuick(text)),
    uid = localStorage.getItem("ls-last-seat");
  useEffect(() => {
    const refresh = () => {
      if (saving) return;
      if (text.trim())
        N(
          "Back online. Save the draft to continue without losing your changes.",
        );
      else resume();
    };
    if (navigator.onLine) refresh();
    window.addEventListener("online", refresh);
    return () => window.removeEventListener("online", refresh);
  }, [text, saving, resume]);
  return (
    <main className="setup">
      <Brand />
      <section className="card stack offlineBox">
        <CloudOff />
        <h1>You're offline</h1>
        {uid ? (
          <>
            <p>
              Save today's totals for the last signed-in member on this device.
              Your private history will reload after reconnecting.
            </p>
            <label>
              Quick log
              <textarea
                maxLength={1200}
                placeholder="250 ml, 3500 steps, mood 4"
                value={text}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <small>
              {Object.entries(parsed)
                .map(([k, v]) => (metrics[k]?.[0] || k) + " · " + v)
                .join(" / ")}
            </small>
            <button
              disabled={saving || !Object.keys(parsed).length}
              className="btn"
              onClick={async () => {
                B(true);
                try {
                  await drafts(uid, (list) => [
                    ...list,
                    { day: nowIST(), before: {}, after: parsed },
                  ]);
                  set("");
                  N(
                    "Encrypted draft saved on this device. Open your tracker when online to sync.",
                  );
                } catch {
                  N("Storage unavailable. Keep this tab open and retry.");
                } finally {
                  B(false);
                }
              }}
            >
              Save offline
            </button>
            <p role="status">{note}</p>
          </>
        ) : (
          <p>
            Connect to the internet to verify your pilot seat before using
            offline logging.
          </p>
        )}
        <a className="link" href="/app">
          Retry connection
        </a>
      </section>
    </main>
  );
}
export function SyncBanner({
  uid,
  count,
  changed,
  applied,
  working,
  online,
  busy,
}: {
  uid: string;
  count: number;
  changed: (n: number) => void;
  applied: (log: Log, revisions: Record<string, number>) => void;
  working: (active: boolean) => void;
  online: boolean;
  busy: boolean;
}) {
  const [error, E] = useState(""),
    [saving, B] = useState(false),
    [conflict, C] = useState<{
      draft: Draft;
      keys: string[];
      server: Entry;
      rev: number;
    }>();
  async function flush(decision?: "server" | "mine") {
    B(true);
    E("");
    working(true);
    try {
      const fresh = await api();
      if (fresh.uid !== uid)
        throw Error("Sign back into the same account to sync.");
      const list = await drafts(uid);
      for (const draft of list) {
        const day = draft.day,
          latest = fresh.log[day] || {},
          rev = fresh.revisions[day] || 0;
        const { next, conflicts } = reconcile(draft, latest);
        const decided =
          decision &&
          conflict &&
          JSON.stringify(conflict.draft) === JSON.stringify(draft) &&
          rev === conflict.rev;
        if (conflicts.length && !decided) {
          C({ draft, keys: conflicts, server: latest, rev });
          return;
        }
        if (decided && decision === "server")
          for (const k of conflicts) {
            if (latest[k] == null) delete next[k];
            else next[k] = latest[k];
          }
        if (JSON.stringify(next) !== JSON.stringify(latest)) {
          const result = await api({ action: "entry", day, data: next, rev });
          if (Object.keys(next).length) fresh.log[day] = next;
          else delete fresh.log[day];
          fresh.revisions[day] = result.rev;
        }
        const rest = await drafts(uid, (items) => {
          if (JSON.stringify(items[0]) !== JSON.stringify(draft))
            throw Error("Drafts changed in another tab. Retry sync.");
          return items.slice(1);
        });
        changed(rest.length);
        C(undefined);
        decision = undefined;
      }
      const remaining = await drafts(uid);
      changed(remaining.length);
      if (!remaining.length) {
        C(undefined);
        applied(fresh.log, fresh.revisions);
      }
    } catch {
      E(
        "Sync paused. Your drafts are still on this device. Retry when connected.",
      );
    } finally {
      B(false);
      working(false);
    }
  }
  useEffect(() => {
    if (online && count > 0 && !busy && !saving && !conflict && !error)
      void flush();
  }, [online, count, busy, saving, error, conflict]);
  useEffect(() => {
    if (!online) E("");
  }, [online]);
  if (online && !count && !error) return null;
  return (
    <section className="notice syncBanner" role="status">
      <div className="row">
        {online ? <CloudUpload /> : <CloudOff />}
        <b>
          {!online
            ? "Offline · entries save on this device"
            : saving
              ? "Syncing…"
              : busy
                ? "Close the editor to sync"
                : "Sync needed"}
        </b>{" "}
        {count > 0 && count + " pending"}
      </div>
      {conflict && (
        <>
          <p>{conflict.draft.day} has changes on another device.</p>
          {conflict.keys.some((k) => k.startsWith("tray")) && (
            <p>Plates and daily nutrition totals will be kept together.</p>
          )}
          {conflict.keys
            .filter((k) => !k.startsWith("tray"))
            .map((k) => (
              <p key={k}>
                {metrics[k]?.[0] || k} · Online{" "}
                {conflict.server[k] ?? "removed"} · Offline{" "}
                {conflict.draft.after[k] ?? "removed"}
              </p>
            ))}
          <div className="row controls">
            <button
              disabled={saving || !online}
              className="btn second"
              onClick={() => flush("server")}
            >
              Keep online
            </button>
            <button
              disabled={saving || !online}
              className="btn"
              onClick={() => flush("mine")}
            >
              Use offline
            </button>
          </div>
        </>
      )}
      {error && <p>{error}</p>}
      {online && !saving && !busy && !conflict && (
        <button className="link" onClick={() => flush()}>
          Retry sync
        </button>
      )}
    </section>
  );
}
