import { createClient } from "@supabase/supabase-js";
import { defaults, type Options } from "./model";
// Only the public project ID and browser publishable key belong in a client.
export const client = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      detectSessionInUrl: false,
      flowType: "pkce",
      persistSession: true,
      autoRefreshToken: true,
      storageKey: "lifesync-world11",
    },
  },
);
export function settingsOf(value: Partial<Options> | null) {
  return {
    ...defaults,
    ...value,
    widgets:
      Array.isArray(value?.widgets) &&
      value.widgets.length > 0 &&
      value.widgets.length <= 4 &&
      value.widgets.every((w) =>
        ["steps", "sleep", "water", "mood", "active"].includes(w),
      )
        ? Array.from(new Set(value.widgets))
        : defaults.widgets,
    avatar: { ...defaults.avatar, ...value?.avatar },
  };
}
export async function call(request: Record<string, unknown>): Promise<any> {
  const { data, error } = await client.rpc("lifesync", { request });
  if (error) {
    if (
      /no active pilot seat|access is paused|JWT expired/i.test(error.message)
    )
      window.dispatchEvent(new Event("pilot-denied"));
    throw new Error(
      error.code === "P0001"
        ? error.message
        : error.code === "23514"
          ? "Check the entered values."
          : "Could not reach your pilot workspace. Check your connection and try again.",
    );
  }
  return data;
}
export async function api(data?: object, q = "") {
  const month = new URLSearchParams(q).get("month");
  const result = await call(
    data
      ? { ...data }
      : month
        ? { action: "board", month }
        : { action: "load" },
  );
  return !data && !month
    ? {
        ...result,
        settings: settingsOf(result.settings),
        mailReady: false,
        access: {
          name: "Pilot",
          end: null,
          days: 0,
          level: 2,
          limit: 8,
          upcoming: "",
        },
      }
    : result;
}
export function companyRequest(month: string, payload?: object) {
  return call({ action: "overview", ...payload, month, scope: "admin" });
}
export async function connect(op: string, params: object = {}) {
  const { data, error } = await client.functions.invoke("lifesync-connect", {
    body: { op, ...params },
  });
  if (error || !data)
    throw Error(
      "Connection failed. Check your network and permissions, then try again.",
    );
  return data;
}
export async function removePush() {
  localStorage.removeItem("ls-background");
  if (!("serviceWorker" in navigator)) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const s = await reg?.pushManager?.getSubscription();
  if (s) {
    try {
      await connect("unpush", { endpoint: s.endpoint });
    } finally {
      await s.unsubscribe();
    }
  }
}

export async function signOut() {
  await removePush().catch(() => {});
  localStorage.removeItem("ls-last-seat");
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw error;
  sessionStorage.removeItem("lifesync-plan");
  localStorage.removeItem("ls-alerts");
}
