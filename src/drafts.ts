import type { Draft } from "./sources";
// Only encrypted edits, never a mirror of the journal. Keys stay in IndexedDB.
function database() {
  return new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open("life-drafts", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("box");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
}
async function box(name: string, data?: unknown) {
  const db = await database();
  try {
    return await new Promise<any>((ok, fail) => {
      const tx = db.transaction("box", "readwrite"),
        s = tx.objectStore("box");
      const req =
        data === undefined
          ? s.get(name)
          : data === null
            ? s.delete(name)
            : s.put(data, name);
      tx.oncomplete = () => ok(req.result);
      tx.onabort = () => fail(tx.error);
    });
  } finally {
    db.close();
  }
}
async function keyFor(uid: string) {
  const name = "key-" + uid;
  let key: CryptoKey = await box(name);
  if (!key) {
    key = await crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
    await box(name, key);
  }
  return key;
}
async function read(uid: string) {
  const item = await box(uid);
  if (!item) return [];
  const data = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: item.iv },
    await keyFor(uid),
    item.cipher,
  );
  return JSON.parse(new TextDecoder().decode(data)) as Draft[];
}
export async function drafts(uid: string, edit?: (list: Draft[]) => Draft[]) {
  if (!uid) throw Error("Sign in again to use offline logging.");
  const run = async () => {
    const current: Draft[] = await read(uid);
    if (!edit) return current;
    const list = edit(current);
    if (!list.length) {
      await box(uid, null);
      return list;
    }
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      await keyFor(uid),
      new TextEncoder().encode(JSON.stringify(list)),
    );
    await box(uid, { iv, cipher });
    return list;
  };
  return navigator.locks
    ? navigator.locks.request("life-drafts-" + uid, run)
    : run();
}
export async function clearDrafts(uid: string) {
  await drafts(uid, () => []);
  await box("key-" + uid, null);
}
