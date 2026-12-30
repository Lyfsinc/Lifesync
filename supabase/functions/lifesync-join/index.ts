// A private invitation authenticates signup before the user has a JWT.
const env = (key: string) => Deno.env.get(key) || "";
const url = env("SUPABASE_URL"),
  service = env("SUPABASE_SERVICE_ROLE_KEY");
const origin = env("LIFESYNC_ORIGIN") || "https://lifesync-world-11.vercel.app";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers":
    "apikey,authorization,content-type,x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
function reply(status: string, code = 200) {
  return Response.json({ status }, { status: code, headers });
}
function post(path: string, data: object) {
  return fetch(url + path, {
    method: "POST",
    redirect: "error",
    headers: {
      apikey: service,
      Authorization: "Bearer " + service,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
}
Deno.serve(async (req: Request) => {
  if (req.headers.get("origin") !== origin) return reply("invalid", 403);
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (
    req.method !== "POST" ||
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length")) > 2048
  )
    return reply("invalid", 400);
  try {
    const { invitation, username, password, action } = await req.json();
    if (typeof invitation !== "string" || !/^[0-9a-f]{48}$/.test(invitation))
      return reply("invalid");
    async function check() {
      const r = await post("/rest/v1/rpc/pilot_invite_status", { invitation });
      if (!r.ok) throw Error("unavailable");
      return await r.json();
    }
    const kind = await check();
    if (!["admin", "tester"].includes(kind))
      return reply(kind === "full" ? "full" : "invalid");
    if (action === "check") return reply(kind);
    if (
      action !== "join" ||
      typeof username !== "string" ||
      !/^[a-z][a-z0-9_]{2,23}$/.test(username) ||
      typeof password !== "string" ||
      password.length < 10 ||
      new TextEncoder().encode(password).length > 72
    )
      return reply("input");
    const created = await post("/auth/v1/admin/users", {
      email: username + "@pilot.lifesync.invalid",
      password,
      email_confirm: true,
      app_metadata: { lifesync_pilot: kind },
    });
    if (created.ok) return reply("created");
    if ((await check()) === "full") return reply("full");
    const e = await created.json();
    if (
      ["email_exists", "user_already_exists"].includes(e.error_code) ||
      /already.*registered/i.test(e.msg || "")
    )
      return reply("taken");
    return reply(created.status === 422 ? "input" : "unavailable");
  } catch {
    return reply("unavailable", 503);
  }
});
