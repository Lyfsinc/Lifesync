const key = "lifesync-join";
export function invite() {
  const token = new URLSearchParams(location.hash.slice(1)).get("invite");
  if (token && /^[a-f0-9]{48}$/.test(token)) {
    try {
      sessionStorage.setItem(key, token);
      history.replaceState(null, "", location.pathname + location.search);
    } catch {}
    return token;
  }
  try {
    return sessionStorage.getItem(key) || "";
  } catch {
    return "";
  }
}
export function clearInvite() {
  try {
    sessionStorage.removeItem(key);
  } catch {}
}
export function loginId(name: string) {
  const id = name.trim().toLowerCase();
  return id.includes("@") ? id : id + "@pilot.lifesync.invalid";
}
