import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

test("private pilot signup locks the administrator seat, limits claims, and rolls failures back", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated;create role service_role; create schema auth;
 create table auth.users(id uuid primary key default gen_random_uuid(),email text unique,raw_app_meta_data jsonb,raw_user_meta_data jsonb);`);
    await db.exec(
      readFileSync("supabase/world11.sql", "utf8").split(
        "create table w11.members",
      )[0],
    );
    await db.exec(readFileSync("supabase/join.sql", "utf8"));
    await db.exec(readFileSync("supabase/join_deferred.sql", "utf8"));
    await db.exec(
      `insert into w11.pilot_invites(kind,digest) select k,sha256(convert_to('test-'||k,'UTF8')) from (values('tester'),('admin')) as v(k);set role anon;`,
    );
    await assert.rejects(
      db.exec("select public.pilot_invite_status('test-admin')"),
      /permission denied/,
    );
    await db.exec("set role authenticated");
    await assert.rejects(
      db.exec("select * from w11.pilot_invites"),
      /permission denied/,
    );
    await db.exec("reset role");
    const status = async (code) =>
      (
        await db.query("select public.pilot_invite_status($1) as result", [
          code,
        ])
      ).rows[0].result;
    assert.equal(await status("unknown"), "invalid");
    assert.equal(await status("test-admin"), "admin");
    const add = (name, role) =>
      db.query(
        `insert into auth.users(email,raw_app_meta_data,raw_user_meta_data) values ($1,$2,'{"lifesync_pilot":"admin"}')`,
        [
          name + "@pilot.lifesync.invalid",
          JSON.stringify({ lifesync_pilot: role }),
        ],
      );
    await assert.rejects(add("fake", null), /Invitation required/);
    await db.exec(`begin;
 insert into auth.users(email,raw_app_meta_data) values('guest1@pilot.lifesync.invalid','{"provider":"email"}');
 update auth.users set raw_app_meta_data='{"provider":"email","lifesync_pilot":"tester"}' where email='guest1@pilot.lifesync.invalid';
 commit;`);
    await assert.rejects(add("guest1", "tester"), /unique/);
    const attempts = await Promise.allSettled(
      ["guest2", "guest3", "guest4", "guest5", "guest6"].map((x) =>
        add(x, "tester"),
      ),
    );
    assert.equal(attempts.filter((x) => x.status === "fulfilled").length, 3);
    assert.equal(await status("test-tester"), "full");
    assert.equal(
      (await db.query("select user_id from public.pilot_seats where seat=1"))
        .rows[0].user_id,
      null,
    );
    await add("pilotowner", "admin");
    await assert.rejects(add("another", "admin"), /Invitation used/);
    assert.equal(await status("test-admin"), "full");
    assert.equal(
      (await db.query("select count(*)::int as n from auth.users")).rows[0].n,
      5,
    );
    assert.equal(
      (
        await db.query(
          "select email from auth.users u join public.pilot_seats s on u.id=s.user_id where role='admin'",
        )
      ).rows[0].email,
      "pilotowner@pilot.lifesync.invalid",
    );
    await db.exec("delete from auth.users where email like 'guest1@%'");
    assert.equal(await status("test-tester"), "full");
  } finally {
    await db.close();
  }
});
test("signup worker ignores supplied role and handles invalid, taken and closed invites", async (t) => {
  let handler,
    kind = "tester",
    calls = [],
    fail = false;
  const original = globalThis.fetch;
  globalThis.Deno = {
    env: {
      get: (n) =>
        ({
          SUPABASE_URL: "https://sample.invalid",
          LIFESYNC_ORIGIN: "https://test.invalid",
        })[n],
    },
    serve: (f) => (handler = f),
  };
  globalThis.fetch = async (url, opts) => {
    if (url.endsWith("/pilot_invite_status")) return Response.json(kind);
    calls.push(JSON.parse(opts.body));
    return fail
      ? Response.json({ error_code: "email_exists" }, { status: 422 })
      : Response.json({ id: "sample" });
  };
  t.after(() => {
    globalThis.fetch = original;
    delete globalThis.Deno;
  });
  await import("../supabase/functions/lifesync-join/index.ts");
  async function send(options = {}) {
    const res = await handler(
      new Request("https://test.invalid", {
        method: "POST",
        headers: {
          origin: "https://test.invalid",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          action: "join",
          invitation: "e".repeat(48),
          username: "example",
          password: "sample passphrase",
          role: "admin",
          ...options,
        }),
      }),
    );
    return (await res.json()).status;
  }
  assert.equal(await send({ action: "check" }), "tester");
  assert.equal(await send({ invitation: "" }), "invalid");
  assert.equal(await send({ username: "email@example.org" }), "input");
  assert.equal(await send({ password: "short" }), "input");
  assert.equal(calls.length, 0);
  assert.equal(await send(), "created");
  assert.deepEqual(calls[0].app_metadata, { lifesync_pilot: "tester" });
  fail = true;
  assert.equal(await send(), "taken");
  kind = "full";
  assert.equal(await send(), "full");
  assert.equal(calls.length, 2);
});
