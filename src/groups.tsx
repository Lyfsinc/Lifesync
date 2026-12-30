import { useEffect, useState } from "react";
import { api, client } from "./backend";
import { nowIST, period, plans } from "./model";
import { useLang } from "./lang";
import { Sticker } from "./sticker";
type Person = { nickname: string; me: boolean; total: number; done: boolean };
type Group = {
  title: string;
  invite: string;
  expires: string;
  owner: boolean;
  start: string;
  people: Person[];
};
export async function services(op: string, data: object = {}) {
  const res = await client.functions.invoke("lifesync-services", {
    body: { op, ...data },
  });
  if (res.error || res.data?.error || !res.data)
    throw Error(
      res.data?.error || "Could not reach the service. Retry when online.",
    );
  return res.data;
}
function useRequest() {
  const [error, fail] = useState(""),
    [busy, set] = useState(false);
  async function run(work: () => Promise<void>) {
    set(true);
    fail("");
    try {
      await work();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Try again");
    } finally {
      set(false);
    }
  }
  return {
    busy,
    run,
    error: error ? (
      <p className="notice" role="alert">
        {error}
      </p>
    ) : null,
  };
}
export function Family({ demo, today }: { demo: boolean; today: string }) {
  const { t } = useLang();
  const [circle, group] = useState<Group>(),
    [joining, join] = useState(false),
    [nickname, name] = useState(""),
    [title, challenge] = useState(""),
    [invite, code] = useState(""),
    [copied, copy] = useState(false);
  const { busy, error, run } = useRequest();
  function send(action: string, done = false) {
    run(async () => {
      copy(false);
      if (demo) {
        let g = JSON.parse(sessionStorage.getItem("sampleFamily") || "{}");
        if (action === "createFamily" || action === "joinFamily")
          g = {
            title: joining ? "Evening walks" : title,
            owner: !joining,
            people: [
              { nickname, total: 0, me: true, done: false },
              { nickname: "River", total: 1, me: false, done: true },
            ],
            start: period(today, "Week").start,
          };
        if (action === "rotateFamily" || action === "createFamily") {
          g.invite = "demo-" + Date.now();
          g.expires = new Date(Date.now() + 172800000).toISOString();
        }
        if (action === "leaveFamily") g = {};
        if (action === "checkFamily") {
          g.people[0].done = done;
          g.people[0].total = Number(done);
        }
        group(g);
        sessionStorage.setItem("sampleFamily", JSON.stringify(g));
        return;
      }
      group(
        await api({
          action,
          ...(action === "joinFamily"
            ? { invite, nickname }
            : action === "createFamily"
              ? { title, nickname }
              : action === "checkFamily"
                ? { done }
                : {}),
        }),
      );
    });
  }
  useEffect(() => {
    send("family");
  }, [today]);
  const me = circle?.people?.find((p) => p.me);
  return (
    <div className="stack journey">
      <section className="together">
        <div>
          <b>{t("Family")}</b>
          <h1>
            {circle?.title ||
              t("One goal, together", "ஒன்றாக ஒரு இலக்கு", "एक लक्ष्य, एक साथ")}
          </h1>
          <p>
            {t(
              "Share a nickname, today’s check-in and your weekly count. Your health logs stay private.",
              "புனைப்பெயர், இன்றைய பதிவு மற்றும் வார எண்ணிக்கை மட்டும் பகிரப்படும்.",
              "सिर्फ़ उपनाम, आज की हाज़िरी और सप्ताह की गिनती साझा होगी।",
            )}
          </p>
        </div>
      </section>
      {error}
      <div className="row between controls">
        <b>
          {t("This week")} · {circle?.start || period(today, "Week").start} ·
          IST
        </b>
        <button className="link" disabled={busy} onClick={() => send("family")}>
          {t("Refresh")}
        </button>
      </div>
      {circle && !circle.title ? (
        <div className="duo16">
          <form
            className="stack card"
            onSubmit={(e) => {
              e.preventDefault();
              send(joining ? "joinFamily" : "createFamily");
            }}
          >
            <div className="row controls">
              {[false, true].map((b) => (
                <button
                  key={String(b)}
                  type="button"
                  className={"btn " + (joining === b ? "" : "second")}
                  onClick={() => join(b)}
                >
                  {t(b ? "Join" : "Create")}
                </button>
              ))}
            </div>
            <label>
              {t("Nickname")}
              <input
                required
                maxLength={24}
                value={nickname}
                onChange={(e) => name(e.target.value)}
              />
            </label>
            {joining ? (
              <label>
                {t("Invite code")}
                <input
                  required
                  maxLength={64}
                  value={invite}
                  onChange={(e) => code(e.target.value)}
                />
              </label>
            ) : (
              <label>
                {t("Challenge")}
                <input
                  required
                  minLength={2}
                  maxLength={54}
                  placeholder={t("Evening walk", "மாலை நடை", "शाम की सैर")}
                  value={title}
                  onChange={(e) => challenge(e.target.value)}
                />
              </label>
            )}
            <button
              className="btn"
              disabled={
                busy ||
                !nickname.trim() ||
                (joining ? !invite.trim() : title.trim().length < 2)
              }
            >
              {t(joining ? "Join" : "Create")} · {t("Challenge")}
            </button>
          </form>
          <section className="card stack">
            <Sticker n={9} size={80} />
            <h2>
              {t(
                "One check-in per day",
                "ஒரு நாளுக்கு ஒரு பதிவு",
                "दिन में एक बार",
              )}
            </h2>
            <p>
              {t(
                "Invite another pilot member using your private code. Weekly totals restart each Monday. These check-ins do not affect company rewards.",
                "தனிப்பட்ட குறியீட்டுடன் மற்றொரு உறுப்பினரை அழைக்கவும். ஒவ்வொரு திங்கட்கிழமையும் எண்ணிக்கை மீண்டும் தொடங்கும். பரிசுகளை இது பாதிக்காது.",
                "अपने निजी कोड से अन्य सदस्य को बुलाएँ। हर सोमवार गिनती फिर शुरू होती है। कंपनी के इनाम पर इसका प्रभाव नहीं पड़ता।",
              )}
            </p>
          </section>
        </div>
      ) : (
        circle &&
        me && (
          <div className="duo16">
            <section className="card stack">
              <h2>
                {t("Family")} · {circle.people.length}
              </h2>
              {circle.people.map((p) => (
                <div key={p.nickname}>
                  <div className="row between">
                    <b>
                      {p.nickname} {p.done ? "✓" : ""}
                    </b>
                    <b>{p.total}/7</b>
                  </div>
                  <progress max={7} value={p.total} />
                </div>
              ))}
              <button
                className="btn"
                disabled={busy}
                onClick={() => send("checkFamily", !me.done)}
              >
                {t(me.done ? "Undo" : "Check in")} · {t("Today")}
              </button>
            </section>
            <section className="card stack">
              {circle.owner && (
                <>
                  <h3>{t("Invite code")}</h3>
                  <code>{circle.invite}</code>
                  <small>
                    {t("Expires", "காலாவதி", "समाप्ति")} ·{" "}
                    {new Date(circle.expires).toLocaleString()}
                  </small>
                  <div className="row controls">
                    <button
                      className="btn second"
                      disabled={busy || Date.parse(circle.expires) < Date.now()}
                      onClick={() =>
                        run(async () => {
                          await navigator.clipboard.writeText(circle.invite);
                          copy(true);
                        })
                      }
                    >
                      {copied ? "✓ " : ""}
                      {t("Copy")}
                    </button>
                    <button
                      className="link"
                      disabled={busy}
                      onClick={() => send("rotateFamily")}
                    >
                      {t("Replace code", "குறியீட்டை மாற்று", "कोड बदलें")}
                    </button>
                  </div>
                </>
              )}
              <button
                className="danger"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      circle.owner
                        ? "End this challenge for everyone and delete all check-ins?"
                        : "Leave and remove your check-ins?",
                    )
                  )
                    send("leaveFamily");
                }}
              >
                {circle.owner
                  ? t("End challenge", "சவாலை முடி", "चुनौती समाप्त करें")
                  : t("Leave")}
              </button>
            </section>
          </div>
        )
      )}
    </div>
  );
}
type Award = {
  id: string;
  title: string;
  value: number;
  month: string;
  claimed: string;
  delivered: string;
  receipt: string;
  name: string;
};
export function Claims({
  admin = false,
  demo,
}: {
  admin?: boolean;
  demo: boolean;
}) {
  const [items, set] = useState<Award[]>([]),
    { run, busy, error } = useRequest();
  function refresh(action = "claims", id = "", receipt = "") {
    run(async () => {
      const results = await api({
        action,
        id,
        receipt,
        scope: admin ? "admin" : "member",
      });
      set(Array.isArray(results) ? results : []);
    });
  }
  useEffect(() => {
    if (!demo) refresh();
  }, []);
  if (demo || (!admin && !items.length && !error)) return null;
  return (
    <section className="card stack claims16">
      <div className="row between controls">
        <h2>{admin ? "Reward delivery" : "Claim your rewards"}</h2>
        <button className="link" disabled={busy} onClick={() => refresh()}>
          Refresh
        </button>
      </div>
      {error}
      {admin && (
        <p>
          Deliver the reward separately, then record a unique receipt. The
          recipient will see this reference. No money moves here.
        </p>
      )}
      {!items.length && !busy && <p>No awards yet.</p>}
      {items.map((a) => (
        <article key={a.id}>
          <b>
            {a.title} · ₹{a.value} · {a.month} {admin ? " · " + a.name : ""}
          </b>
          {a.delivered ? (
            <p>Delivered · {a.receipt}</p>
          ) : a.claimed ? (
            admin ? (
              <form
                className="row controls"
                onSubmit={(e) => {
                  e.preventDefault();
                  const ref = new FormData(e.currentTarget).get("ref");
                  if (
                    confirm(
                      "Confirm the reward was delivered outside LifeSync?",
                    )
                  )
                    refresh("fulfill", a.id, String(ref));
                }}
              >
                <input
                  required
                  aria-label="Delivery reference"
                  name="ref"
                  placeholder="Delivery reference"
                  pattern="[A-Za-z0-9._\-]{3,60}"
                  maxLength={60}
                />
                <button className="btn" disabled={busy}>
                  Mark delivered
                </button>
              </form>
            ) : (
              <p>Claimed · awaiting delivery</p>
            )
          ) : admin ? (
            <p>Awaiting claim</p>
          ) : (
            <button
              className="btn"
              disabled={busy}
              onClick={() => refresh("claim", a.id)}
            >
              Claim reward
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
export function Operations({
  demo,
  billing = false,
}: {
  demo: boolean;
  billing?: boolean;
}) {
  const [data, set] = useState<any>(),
    [plan, pick] = useState(plans[0]),
    [url, link] = useState(""),
    { run, error, busy } = useRequest();
  function refresh(action = "", id = "") {
    run(async () => {
      if (action) {
        const result = await services(action, { id, plan });
        link(result.link || "");
      }
      const info = await api({ action: "operations" });
      set({ ...info, ...(await services("status")) });
    });
  }
  useEffect(() => {
    if (!demo) refresh();
  }, []);
  if (demo) return null;
  return (
    <section className="card stack operations16">
      <div className="row between controls">
        <h2>{billing ? "Subscription sandbox" : "Launch readiness"}</h2>
        <button className="link" disabled={busy} onClick={() => refresh()}>
          Refresh
        </button>
      </div>
      {error}
      {data && (
        <>
          <div className="row controls">
            <b>{data.assigned}/5 seats</b>
            <span>Razorpay · {data.plans.length}/4 test plans</span>
            <span>Email · {data.mail ? "Enabled" : "Disabled"}</span>
            <span>
              {data.sent} accepted · {data.failed} failed
            </span>
          </div>
          {billing ? (
            <>
              <p>
                Test mode only. Seven-day trial. No pilot access changes or
                revenue entries. Use test credentials only.
              </p>
              <div className="row controls">
                <select
                  aria-label="Sandbox plan"
                  value={plan}
                  onChange={(e) => {
                    link("");
                    pick(e.target.value);
                  }}
                >
                  {plans.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <button
                  className="btn"
                  disabled={busy || !data.plans.includes(plan)}
                  onClick={() => refresh("checkout")}
                >
                  Create test checkout
                </button>
                {url && (
                  <a
                    className="link"
                    target="_blank"
                    rel="noreferrer"
                    href={url}
                  >
                    Open Razorpay ↗
                  </a>
                )}
              </div>
              {!data.plans.includes(plan) && (
                <p>
                  Configure test credentials, webhook secret and the matching
                  Razorpay plan in Supabase.
                </p>
              )}
              {data.billing.map((s: any) => (
                <div className="row controls" key={s.sub_id}>
                  <b>
                    {s.plan} · {s.status}
                  </b>
                  <small>
                    {s.sub_id} · {s.paid_count} payments
                  </small>
                  <button
                    className="link"
                    disabled={busy}
                    onClick={() => refresh("refresh", s.sub_id)}
                  >
                    Sync
                  </button>
                  {!["cancelled", "expired", "completed"].includes(
                    s.status,
                  ) && (
                    <button
                      className="danger"
                      disabled={busy}
                      onClick={() => {
                        if (confirm("Cancel this test subscription?"))
                          refresh("cancel", s.sub_id);
                      }}
                    >
                      Cancel test
                    </button>
                  )}
                </div>
              ))}
            </>
          ) : (
            <p>
              Public registration and charging are off. Review the test checkout
              in Revenue and outstanding claims in Rewards.
            </p>
          )}
        </>
      )}
    </section>
  );
}
