// Separate service boundary. No live payment key is accepted in the pilot.
const env = (k: string) => Deno.env.get(k) || "";
const url = env("SUPABASE_URL"),
  service = env("SUPABASE_SERVICE_ROLE_KEY");
const origin = env("LIFESYNC_ORIGIN") || "https://lifesync-world-11.vercel.app";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers":
    "authorization,x-client-info,apikey,content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (v: unknown, status = 200) =>
  Response.json(v, { headers, status });
const sender = env("RESEND_FROM"),
  mailKey = env("RESEND_API_KEY");
const key = env("RAZORPAY_KEY_ID"),
  secret = env("RAZORPAY_KEY_SECRET"),
  hook = env("RAZORPAY_WEBHOOK_SECRET");
const plans: Record<string, number> = {
  "Plus Monthly": 9900,
  "Plus Annual": 79900,
  "Pro Monthly": 19900,
  "Pro Annual": 149900,
};
const planId = (name: string) =>
  env("RAZORPAY_" + name.toUpperCase().replace(" ", "_"));
const test = key.startsWith("rzp_test_") && !!secret && !!hook;
const available = test
  ? Object.keys(plans).filter((name) =>
      /^plan_[a-zA-Z0-9]+$/.test(planId(name)),
    )
  : [];
const mail = !!sender && !!mailKey && env("LIFESYNC_ENABLE_MAIL") === "true";
async function db(op: string, data: object = {}) {
  const r = await fetch(url + "/rest/v1/rpc/ops16", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: service,
      Authorization: "Bearer " + service,
    },
    body: JSON.stringify({ req: { ...data, op } }),
  });
  if (!r.ok) throw Error("worker");
  return r.json();
}
async function provider(path: string, payload?: object) {
  if (!test) throw Error("disabled");
  const r = await fetch("https://api.razorpay.com/v1/" + path, {
    method: payload ? "POST" : "GET",
    headers: {
      Authorization: "Basic " + btoa(key + ":" + secret),
      "Content-Type": "application/json",
    },
    body: payload ? JSON.stringify(payload) : undefined,
    redirect: "error",
  });
  if (!r.ok) throw Error("payment");
  return r.json();
}
const valid = (id: string) => /^sub_[A-Za-z0-9]+$/.test(id);
async function reconcile(id: string) {
  if (!valid(id)) throw Error("subscription");
  const sub = await provider("subscriptions/" + id);
  if (sub.id !== id || !Number.isInteger(sub.paid_count)) throw Error("status");
  await db("event", { id, status: sub.status, paid: sub.paid_count });
}
async function signed(body: string, sig: string) {
  if (!test || !/^([a-f0-9]{2}){32}$/i.test(sig)) return false;
  const encode = new TextEncoder();
  const h = await crypto.subtle.importKey(
    "raw",
    encode.encode(hook),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify(
    "HMAC",
    h,
    new Uint8Array(sig.match(/../g)!.map((v) => parseInt(v, 16))),
    encode.encode(body),
  );
}
async function deliver(token: string) {
  if (!mail || !token) return reply({}, 403);
  const jobs = await db("mail", { secret: token });
  for (const j of jobs) {
    const { uid, stamp, kind } = j;
    const summary =
      kind === "Newsletter"
        ? "Pick one small habit to repeat this month. Choose an illustration, set a reminder and review your progress every Sunday."
        : [
            "For the period starting " +
              j.since +
              ", you logged " +
              j.days +
              " days by hand.",
            ...Object.entries({
              steps: "Steps",
              water: "Water",
              sleep: "Sleep",
              active: "Active time",
            }).map(([k, label]) => {
              const goal = j.goals?.[k];
              return (
                label +
                " — " +
                (goal
                  ? "goal met on " +
                    goal.met +
                    " of " +
                    goal.count +
                    " recorded days."
                  : "no manual entries.")
              );
            }),
          ].join("\n");
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + mailKey,
        "Content-Type": "application/json",
        "Idempotency-Key": [uid, stamp, kind].join("/"),
      },
      body: JSON.stringify({
        from: sender,
        to: [j.email],
        subject: "LifeSync · " + kind + " update",
        text:
          summary +
          "\n\nOpen your tracker or turn off email in Settings → Email.\n" +
          origin +
          "/app#settings",
      }),
    });
    await db("sent", { uid, stamp, kind, sent: r.ok });
    await r.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  return reply({ ok: true });
}
Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers });
  if (request.method !== "POST") return reply({}, 405);
  try {
    const raw = await request.text(),
      sig = request.headers.get("x-razorpay-signature");
    if (sig !== null) {
      if (!(await signed(raw, sig))) return reply({}, 403);
      const id = JSON.parse(raw).payload?.subscription?.entity?.id;
      if (id) await reconcile(id);
      return reply({ ok: true });
    }
    const { op, plan, id, secret: token } = JSON.parse(raw);
    if (op === "mail") return await deliver(token);
    const auth = request.headers.get("Authorization");
    if (
      request.headers.get("Origin") !== origin ||
      !auth?.startsWith("Bearer ")
    )
      return reply({}, 403);
    const h = {
      apikey: env("SUPABASE_ANON_KEY"),
      Authorization: auth,
      "Content-Type": "application/json",
    };
    const [user, seat] = await Promise.all([
      fetch(url + "/auth/v1/user", { headers: h }),
      fetch(url + "/rest/v1/rpc/lifesync", {
        method: "POST",
        headers: h,
        body: JSON.stringify({ request: { action: "check" } }),
      }),
    ]);
    if (!user.ok || !seat.ok) return reply({}, 403);
    const uid = (await user.json()).id,
      admin = (await seat.json()).admin;
    if (!uid) return reply({}, 403);
    if (op === "status") return reply({ mail, plans: admin ? available : [] });
    if (!admin || !test) return reply({}, 403);
    if (op === "checkout" && available.includes(plan)) {
      const pid = planId(plan),
        annual = plan.endsWith("Annual");
      const details = await provider("plans/" + pid);
      if (
        details.item?.amount !== plans[plan] ||
        details.item?.currency !== "INR" ||
        details.period !== (annual ? "yearly" : "monthly") ||
        details.interval !== 1
      )
        return reply({
          error: "Check the configured plan amount or interval.",
        });
      const sub = await provider("subscriptions", {
        plan_id: pid,
        total_count: annual ? 5 : 12,
        customer_notify: false,
        start_at: Math.floor(Date.now() / 1000) + 604800,
      });
      if (
        !valid(sub.id) ||
        !/^https:\/\/(rzp\.io|rzp\.in|razorpay\.com)\//.test(sub.short_url)
      )
        throw Error("checkout");
      await db("register", { uid, id: sub.id, plan, status: sub.status });
      return reply({ link: sub.short_url });
    }
    if (
      (op === "refresh" || op === "cancel") &&
      valid(id) &&
      (await db("owner", { id, uid }))
    ) {
      if (op === "cancel")
        await provider("subscriptions/" + id + "/cancel", {
          cancel_at_cycle_end: false,
        });
      await reconcile(id);
      return reply({ ok: true });
    }
    return reply({}, 400);
  } catch {
    return reply({ error: "Service request failed." }, 502);
  }
});
