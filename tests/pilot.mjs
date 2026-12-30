import { PGlite } from "@electric-sql/pglite";
import test, { before, after } from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  base,
  defaults,
  period,
  nowIST,
  shift,
  rangeData,
  tidy,
  parseQuick,
} from "../src/model.ts";
const db = new PGlite();
const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const day = nowIST(),
  month = day.slice(0, 7),
  prev = shift(month + "-01", -1).slice(0, 7);
const profile = { ...base, name: "Pilot" };
const rpc = async (request) =>
  (
    await db.query("select public.lifesync($1::jsonb) as val", [
      JSON.stringify(request),
    ])
  ).rows[0].val;
const admin = (action, fields = {}) =>
  rpc({ scope: "admin", month, action, ...fields });
const login = async (n, s = n) => {
  await db.query("select set_config('request.jwt.claims',$1,false)", [
    JSON.stringify({
      sub: id(n),
      session_id: id(20 + s),
      user_metadata: { role: "admin" },
    }),
  ]);
};
before(async () => {
  await db.exec(`create role service_role; create role anon; create role authenticated; create schema auth;
 create table auth.users(id uuid primary key,email text,created_at timestamptz default now(),email_confirmed_at timestamptz default now(),banned_until timestamptz,deleted_at timestamptz,is_anonymous boolean default false);
 create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
 create function auth.jwt() returns jsonb language sql as $$select current_setting('request.jwt.claims',true)::jsonb$$;
 create function auth.uid() returns uuid language sql as $$select (auth.jwt()->>'sub')::uuid$$;`);
  await db.exec(readFileSync("supabase/world11.sql", "utf8"));
  await db.exec(readFileSync("supabase/world12.sql", "utf8"));
  await db.exec(readFileSync("supabase/world16.sql", "utf8"));
  await db.exec("begin");
  for (let i = 1; i <= 6; i++) {
    await db.query("insert into auth.users(id) values($1)", [id(i)]);
    await db.query("insert into auth.sessions(id,user_id) values($1,$2)", [
      id(20 + i),
      id(i),
    ]);
    if (i <= 5)
      await db.query("update public.pilot_seats set user_id=$1 where seat=$2", [
        id(i),
        i,
      ]);
  }
  await db.exec("commit; set role authenticated");
});
after(async () => {
  await db.close();
});
test("all five seats, exactly one admin, no self-promotion, unseated and logged-out users blocked", async () => {
  for (let i = 1; i <= 5; i++) {
    await login(i);
    assert.equal((await rpc({ action: "check" })).admin, i === 1);
  }
  await assert.rejects(admin("overview"), /Administrator/);
  await assert.rejects(
    db.exec("update public.pilot_seats set user_id=null"),
    /permission denied/,
  );
  await assert.rejects(db.exec("select * from w11.days"), /permission denied/);
  await login(6);
  await assert.rejects(rpc({ action: "load" }), /pilot seat/);
  await login(1, 7);
  await assert.rejects(rpc({ action: "check" }), /pilot seat/);
  await db.exec("reset role");
  await assert.rejects(
    db.exec("insert into public.pilot_seats(seat) values(6)"),
    /check constraint/,
  );
  await assert.rejects(
    db.query("update public.pilot_seats set user_id=$1 where seat=4", [id(3)]),
    /unique/,
  );
  await db.exec("set role anon");
  await assert.rejects(rpc({ action: "check" }), /permission denied/);
  await db.exec("reset role;set role authenticated");
});
test("profile, alias, private notes, hydration, score cap and stale revision protection", async () => {
  for (let i = 1; i <= 5; i++) {
    await login(i);
    assert.equal((await rpc({ action: "profile", profile, rev: 0 })).rev, 1);
    await rpc({ action: "join", alias: "Person" + i });
    await rpc({
      action: "entry",
      data: { water: 250, journal: "private" + i },
      rev: 0,
      day,
    });
    await rpc({
      action: "entry",
      data: { water: 500, journal: "private" + i },
      rev: 1,
      day,
    });
    await assert.rejects(
      rpc({ action: "entry", data: { water: 750 }, rev: 1, day }),
      /another device/,
    );
    const result = await rpc({ action: "load", uid: id(1) });
    assert.equal(result.log[day].journal, "private" + i);
  }
  const board = await rpc({ action: "board", month });
  assert.equal(board.count, 5);
  assert.equal(board.points, 10);
  assert.deepEqual(Object.keys(board.rows[0]).sort(), [
    "alias",
    "me",
    "points",
  ]);
  await assert.rejects(
    rpc({ action: "entry", rev: 0, data: { water: 500 }, day: shift(day, 1) }),
    /valid day/,
  );
});
test("all six accents, both modes, system, reminders, avatar and digest preferences round-trip", async () => {
  await login(2);
  let rev = 0;
  for (const theme of ["Light", "Dark", "System"])
    for (const color of [
      "Teal",
      "Ocean",
      "Violet",
      "Indigo",
      "Berry",
      "Sunset",
    ]) {
      const settings = {
        ...defaults,
        color,
        theme,
        mail: ["Weekly", "Monthly", "Annual"],
        reminders: [
          { time: "02:30", weekdays: true, label: "Wind down", enabled: true },
        ],
      };
      await rpc({ action: "settings", settings, rev: rev++ });
      assert.deepEqual((await rpc({ action: "load" })).settings, settings);
    }
  await assert.rejects(
    rpc({ action: "settings", settings: defaults, rev: 0 }),
    /changed/,
  );
  await assert.rejects(
    rpc({ action: "settings", settings: { ...defaults, color: "other" }, rev }),
    /Invalid settings/,
  );
});
test("company reports, privacy, ledger, temporary suspension and admin safeguards", async () => {
  await login(1);
  const overview = await admin("overview");
  assert.equal(overview.users.length, 5);
  assert.ok(!JSON.stringify(overview).includes("private2"));
  await admin("plan", { uid: id(2), tier: "Pro Monthly" });
  await admin("pause", { uid: id(2), paused: true });
  await login(2);
  await assert.rejects(rpc({ action: "load" }), /paused/);
  await login(1);
  await admin("pause", { uid: id(2), paused: false });
  await assert.rejects(
    admin("pause", { uid: id(1), paused: true }),
    /cannot pause/,
  );
  const payment = {
    uid: id(2),
    amount: 199,
    ref: "in-001",
    kind: "Payment",
    tier: "Pro Monthly",
  };
  await admin("receipt", payment);
  await assert.rejects(admin("receipt", payment), /already exists/);
  await admin("receipt", {
    ...payment,
    kind: "Refund",
    ref: "out-001",
    amount: 99,
  });
  assert.equal((await admin("overview")).income[0].amount, 100);
});
test("reward budget, group and individual nominations, duplicate rollback and private award readback", async () => {
  await db.exec(
    "reset role;insert into w11.days select uid,'" +
      prev +
      "-01',payload,1,now() from w11.days;set role authenticated",
  );
  await login(1);
  const aliases = (await admin("overview", { month: prev })).candidates;
  const offer = {
    aliases,
    title: "Team",
    amount: 100,
    detail: "Award",
    art: 66,
  };
  await assert.rejects(admin("award", offer), /completed month/);
  await assert.rejects(
    admin("award", { ...offer, month: prev }),
    /Insufficient/,
  );
  await admin("budget", { month: prev, amount: 1000 });
  await admin("award", { ...offer, month: prev });
  await assert.rejects(
    admin("award", { ...offer, month: prev }),
    /already exists/,
  );
  await admin("award", {
    ...offer,
    title: "Individual",
    aliases: ["Person2"],
    month: prev,
  });
  await assert.rejects(
    admin("budget", { month: prev, amount: 500 }),
    /below committed/,
  );
  assert.equal((await admin("overview", { month: prev })).grants.length, 2);
  await login(2);
  assert.equal((await rpc({ action: "load" })).awards.length, 2);
  const claims = await rpc({ action: "claims" });
  assert.equal(claims.length, 2);
  const award = claims[0].id;
  await assert.rejects(
    admin("fulfill", { id: award, receipt: "Ref1" }),
    /Administrator/,
  );
  await login(1);
  await assert.rejects(
    admin("fulfill", { id: award, receipt: "Ref1" }),
    /pending/,
  );
  await assert.rejects(rpc({ action: "claim", id: award }));
  await login(2);
  await rpc({ action: "claim", id: award });
  await assert.rejects(rpc({ action: "claim", id: award }));
  await login(1);
  await admin("fulfill", { id: award, receipt: "Ref1" });
  await assert.rejects(admin("fulfill", { id: award, receipt: "Ref2" }));
  await login(2);
  assert.equal(
    (await rpc({ action: "claims" })).find((x) => x.id === award).receipt,
    "Ref1",
  );
  await rpc({ action: "leave" });
  await rpc({ action: "erase", confirm: "DELETE" });
  assert.equal((await rpc({ action: "load" })).profile, null);
  await login(3);
  assert.ok((await rpc({ action: "load" })).profile);
  await db.exec(
    "reset role;update public.pilot_seats set user_id=null where seat=3;set role authenticated",
  );
  await assert.rejects(rpc({ action: "load" }), /pilot seat/);
});
test("calendar, logging and comparison regression checks", () => {
  assert.equal(period("2024-02-14", "Month").end, "2024-02-29");
  assert.equal(period("2026-12-30", "Week").end, "2027-01-03");
  assert.equal(period("2026-12-30", "Year", -1).start, "2025-01-01");
  assert.deepEqual(parseQuick("6,300 steps and 1,500 ml"), {
    steps: 6300,
    water: 1500,
  });
  assert.throws(() => tidy({ sleep: 36 }));
  assert.equal(
    rangeData(
      { "2026-05-01": { water: 500 }, "2026-05-03": { water: 0 } },
      "2026-05-01",
      "2026-05-03",
    ).get("water"),
    250,
  );
});
test("imports are private, repeatable and independent of personal notes and scores", async () => {
  await login(4);
  if (!(await rpc({ action: "load" })).profile)
    await rpc({ action: "profile", profile, rev: 0 });
  const start = await rpc({ action: "load" });
  const rows = { [day]: { steps: 4321, active: 25 } };
  for (let i = 0; i < 2; i++)
    assert.equal((await rpc({ action: "importFile", rows })).days, 1);
  const mine = await rpc({ action: "load" });
  assert.deepEqual(mine.imports.file, rows);
  assert.deepEqual(mine.log, start.log);
  await assert.rejects(
    rpc({ action: "importFile", rows: { [day]: { notes: "hidden" } } }),
  );
  await assert.rejects(
    rpc({ action: "importFile", rows: { [day]: { steps: -1 } } }),
  );
  await assert.rejects(db.query("select public.lifesync_worker('{}')"));
  await assert.rejects(db.query("select * from w11.links"));
  await login(1);
  assert.deepEqual((await rpc({ action: "load" })).imports, {});
  for (const tier of [
    "Plus Monthly",
    "Plus Annual",
    "Pro Monthly",
    "Pro Annual",
  ]) {
    await admin("plan", { uid: id(4), tier });
    const row = (await admin("overview")).users.find((x) => x.uid === id(4));
    assert.equal(row.tier, tier);
    assert.ok(
      row.expires >
        Date.now() + 86400000 * (tier.endsWith("Annual") ? 360 : 25),
    );
  }
  await assert.rejects(admin("plan", { uid: id(4), tier: "Lifetime" }));
  await login(4);
  await rpc({ action: "clearFile" });
  assert.deepEqual((await rpc({ action: "load" })).imports, {});
});
test("worker operations require a live seat, one-time consent and a valid scheduled job", async () => {
  await db.exec("reset role;set role service_role");
  const work = async (op, extra = {}) =>
    (
      await db.query("select public.lifesync_worker($1::jsonb) result", [
        JSON.stringify({ op, uid: id(4), ...extra }),
      ])
    ).rows[0].result;
  await assert.rejects(work("start", { uid: id(6), nonce: "bad" }));
  await work("start", { nonce: "abc" });
  await assert.rejects(work("verify", { nonce: "wrong" }));
  await work("verify", { nonce: "abc" });
  await assert.rejects(work("verify", { nonce: "abc" }));
  assert.equal(
    await work("sync", {
      token: "fixture",
      start: day,
      rows: { [day]: { steps: 200 } },
    }),
    1,
  );
  await work("disconnect");
  await assert.rejects(
    work("sync", { previous: "fixture", start: day, rows: {} }),
  );
  await assert.rejects(work("due", { secret: "wrong" }));
  const endpoint = "https://example.invalid";
  await work("push", { sub: { endpoint } });
  assert.equal(await work("device", { endpoint }), true);
  await work("unpush", { endpoint });
  assert.equal(await work("device", { endpoint }), false);
  await db.exec("reset role;set role authenticated");
});
test("family invites, weekly check-ins, privacy and revocation", async () => {
  await login(6);
  await assert.rejects(rpc({ action: "family" }));
  await login(1);
  let c = await rpc({ action: "createFamily", title: "Read", nickname: "Sam" });
  assert.ok(c.invite);
  await rpc({ action: "rotateFamily" });
  await login(4);
  await assert.rejects(
    rpc({ action: "joinFamily", invite: c.invite, nickname: "Bee" }),
  );
  await login(1);
  c = await rpc({ action: "family" });
  await login(4);
  const b = await rpc({
    action: "joinFamily",
    invite: c.invite,
    nickname: "Bee",
  });
  assert.equal(b.invite, null);
  assert.equal(b.people.length, 2);
  await assert.rejects(rpc({ action: "rotateFamily" }));
  await rpc({ action: "checkFamily", done: true });
  await rpc({ action: "checkFamily", done: true });
  await login(1);
  const checked = await rpc({ action: "family" });
  assert.deepEqual(
    checked.people.find((x) => x.nickname === "Bee"),
    { nickname: "Bee", done: true, total: 1, me: false },
  );
  await login(4);
  await rpc({ action: "leaveFamily" });
  await login(1);
  assert.equal((await rpc({ action: "family" })).people.length, 1);
  await rpc({ action: "leaveFamily" });
  assert.deepEqual(await rpc({ action: "family" }), {});
});
test("service privileges and subscription state are isolated from the ledger", async () => {
  const ops = async (op, extra = {}) =>
    (
      await db.query("select public.ops16($1::jsonb) v", [
        JSON.stringify({ op, uid: id(1), id: "sub_test", ...extra }),
      ])
    ).rows[0].v;
  await login(4);
  await assert.rejects(rpc({ action: "operations" }));
  await assert.rejects(ops("mail"));
  await db.exec("reset role; set role service_role");
  await assert.rejects(ops("mail", { secret: "invalid" }));
  await ops("register", { plan: "Plus Monthly", status: "created" });
  await ops("event", { status: "active", paid: 2 });
  await ops("event", { status: "active", paid: 2 });
  await ops("event", { status: "cancelled", paid: 2 });
  await ops("event", { status: "active", paid: 1 });
  await db.exec("reset role;set role authenticated");
  await login(1);
  const data = await rpc({ action: "operations" });
  assert.equal(data.billing[0].status, "cancelled");
  assert.equal(data.billing[0].paid_count, 2);
});
test("digest jobs require consent, aggregate goals, omit private text and never resend a success", async () => {
  await db.exec(`reset role;insert into w11.keys values('cron',to_jsonb('fixture'::text));
update auth.users set email='test@example.invalid';
update w11.members set settings='{"mail":[]}'::jsonb;
update w11.members set settings='{"mail":["Weekly"]}'::jsonb where uid='${id(1)}';
insert into w11.days(uid,day,payload,rev) values('${id(1)}','2026-12-24','{"journal":"hidden","water":2000}',1)
 on conflict(uid,day) do update set payload=excluded.payload;
`);
  // Freeze only the worker's clock for a deterministic Monday.
  await db.exec(
    readFileSync("supabase/world16.sql", "utf8")
      .split("create function public.ops16")
      .map((x, i) =>
        i
          ? "create or replace function public.ops16" +
            x.replace(
              "d date:=(now() at time zone 'Asia/Kolkata')::date",
              "d date:='2026-12-28'",
            )
          : "",
      )
      .join(""),
  );
  await db.exec("set role service_role");
  const jobs = async () =>
    (
      await db.query(
        `select public.ops16('{"op":"mail","secret":"fixture"}') v`,
      )
    ).rows[0].v;
  const a = await jobs();
  assert.equal(a.length, 1);
  assert.equal(a[0].goals.water.met >= 1, true);
  assert.ok(!JSON.stringify(a).includes("hidden"));
  await db.query("select public.ops16($1::jsonb)", [
    JSON.stringify({ ...a[0], op: "sent", sent: true }),
  ]);
  assert.deepEqual(await jobs(), []);
  await db.exec("reset role;set role authenticated");
});
test("World 17 menus, favourites, supplement schedules and check-ins use the existing private account boundary", async () => {
  await login(1);
  const initial = await rpc({ action: "load" });
  const reminders = [
    {
      label: "Review your supplement log",
      time: "09:20",
      enabled: true,
      weekdays: true,
      routineId: "abc",
    },
  ];
  const pantry = {
    diet: "All",
    menu: { "0Breakfast": { f0: 1 } },
    stars: ["f1"],
    goals: {},
    custom: [],
    routines: [
      {
        id: "abc",
        name: "Private item",
        amount: "Private label",
        time: "09:20",
        weekdays: true,
        start: day,
      },
    ],
  };
  await rpc({
    action: "settings",
    settings: { ...defaults, reminders, pantry },
    rev: initial.settingsRev,
  });
  const data = {
    calories: 150,
    fibre: 1.4,
    protein: 5,
    fat: 1,
    carbs: 30,
    trayBreakfast: '{"f0":1}',
    suppChecks: '{"abc":{"name":"Private item","state":"Taken"}}',
  };
  await rpc({ action: "entry", day, rev: initial.revisions[day] || 0, data });
  const own = await rpc({ action: "load" });
  assert.deepEqual(own.settings.pantry, pantry);
  assert.deepEqual(own.log[day], data);
  assert.ok(!JSON.stringify(await admin("overview")).includes("Private item"));
  await login(4);
  assert.ok(
    !JSON.stringify(await rpc({ action: "load" })).includes("Private label"),
  );
});
