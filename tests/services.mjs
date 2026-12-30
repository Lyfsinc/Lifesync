import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { coaching, foods } from "../src/coach.ts";
import { base, shift, tidy } from "../src/model.ts";
test("coaching separates missing days from zero activity and respects recovery", () => {
  const day = "2026-12-30";
  const log = Object.fromEntries(
    [0, 1, 2, 7, 8, 9].map((i) => [
      shift(day, -i),
      { steps: i > 6 ? 6000 : 0, water: 2100 },
    ]),
  );
  log[day].energy = 1;
  const data = coaching(log, base, day);
  assert.equal(data.recovery, true);
  assert.equal(data.focus.field, "steps");
  assert.equal(data.focus.count, 3);
  assert.equal(data.focus.delta, -6000);
  assert.equal(coaching({}, base, day).focus, undefined);
  assert.equal(
    tidy({ plateBreakfast: '{"Idli":1}', calories: foods[0][2] }).calories,
    150,
  );
});
test("service mock covers paused callers, admin-only checkout, provider verification and mail", async (t) => {
  const origin = "https://pilot.invalid",
    env = {
      LIFESYNC_ORIGIN: origin,
      SUPABASE_URL: "https://example.invalid",
      RAZORPAY_KEY_ID: "rzp_test_fixture",
      RAZORPAY_KEY_SECRET: "fixture",
      RAZORPAY_WEBHOOK_SECRET: "fixture",
      RAZORPAY_PLUS_MONTHLY: "plan_sample",
      RESEND_FROM: "noreply@example.invalid",
      RESEND_API_KEY: "fixture",
      LIFESYNC_ENABLE_MAIL: "true",
    };
  let handler,
    admin = false,
    seat = false,
    amount = 9900,
    events = [],
    mails = [],
    created = 0;
  globalThis.Deno = {
    env: { get: (n) => env[n] },
    serve: (f) => (handler = f),
  };
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
    delete globalThis.Deno;
  });
  globalThis.fetch = async (url, opts) => {
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: "test" });
    if (url.endsWith("/rpc/lifesync"))
      return Response.json({ admin }, { status: seat ? 200 : 403 });
    if (url.endsWith("/rpc/ops16")) {
      const { req } = JSON.parse(opts.body);
      events.push(req);
      if (req.op === "mail")
        return Response.json([
          {
            uid: "test",
            kind: "Weekly",
            stamp: "2026-12-28",
            since: "2026-12-21",
            email: "test@example.invalid",
            days: 3,
            goals: { water: { met: 1, count: 2 } },
          },
        ]);
      return Response.json(true);
    }
    if (url.endsWith("/plans/plan_sample"))
      return Response.json({
        item: { amount, currency: "INR" },
        period: "monthly",
        interval: 1,
      });
    if (url.endsWith("/subscriptions")) {
      created++;
      return Response.json({
        id: "sub_test",
        status: "created",
        short_url: "https://rzp.io/test",
      });
    }
    if (url.endsWith("/subscriptions/sub_test"))
      return Response.json({ id: "sub_test", status: "active", paid_count: 1 });
    if (url.endsWith("/emails")) {
      mails.push(opts);
      return Response.json({});
    }
    throw Error(url);
  };
  await import("../supabase/functions/lifesync-services/index.ts");
  const request = (body, headers = {}) =>
    handler(
      new Request("https://example.invalid/", {
        method: "POST",
        headers: { origin, Authorization: "Bearer fixture", ...headers },
        body: JSON.stringify(body),
      }),
    );
  const cart = { op: "checkout", plan: "Plus Monthly" };
  assert.equal((await request(cart)).status, 403);
  seat = true;
  assert.equal((await request(cart)).status, 403);
  admin = true;
  amount = 79900;
  assert.ok((await (await request(cart)).json()).error);
  assert.equal(created, 0);
  amount = 9900;
  assert.equal(
    (await (await request(cart)).json()).link,
    "https://rzp.io/test",
  );
  assert.equal(events.at(-1).op, "register");
  const hook = {
    payload: {
      subscription: { entity: { id: "sub_test", status: "expired" } },
    },
  };
  assert.equal(
    (await request(hook, { "x-razorpay-signature": "invalid" })).status,
    403,
  );
  const sig = createHmac("sha256", "fixture")
    .update(JSON.stringify(hook))
    .digest("hex");
  assert.ok((await request(hook, { "x-razorpay-signature": sig })).ok);
  assert.equal(events.at(-1).status, "active");
  assert.ok((await request({ op: "mail", secret: "fixture" })).ok);
  assert.equal(mails[0].headers["Idempotency-Key"], "test/2026-12-28/Weekly");
  assert.match(mails[0].body, /1 of 2/);
  assert.equal(events.at(-1).sent, true);
  env.RAZORPAY_KEY_ID = "rzp_live_fixture";
  await import("../supabase/functions/lifesync-services/index.ts?live");
  assert.equal((await request(cart)).status, 403);
});
