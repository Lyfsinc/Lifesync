import { createClient } from "@supabase/supabase-js";
import { defaults, type Options } from "./model";
// Only the public project ID and browser publishable key belong in a client.
export const client = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      detectSessionInUrl: false,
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
export async function signOut() {
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw error;
  sessionStorage.removeItem("lifesync-plan");
  localStorage.removeItem("ls-alerts");
}
