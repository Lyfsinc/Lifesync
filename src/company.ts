import { membership, nowIST, period, shift, type MemberTier } from "./model";
export type Account = MemberTier & {
  uid: string;
  role?: string;
  seat?: number;
  name: string;
  alias: string | null;
  plan: string;
  last: string | null;
  before: number;
  during: number;
  self: boolean;
};
export type Winner = { alias: string; points: number };
export type Receipt = {
  kind: string;
  amount: number;
  ref: string;
  posted: number;
  member: string | null;
  tier: string;
};
export type Grant = {
  title: string;
  value_inr: number;
  quantity: number;
  issued: number;
  art: number;
};
export type CompanyData = {
  users: Account[];
  receipts: Receipt[];
  grants: Grant[];
  budget: number;
  candidates: string[];
  winners: Winner[];
  income: { month: string; amount: number }[];
  month: string;
};
export const money = (n: number) => "₹" + n.toLocaleString("en-IN");
export const prevMonth = (m: string) => shift(m + "-01", -1).slice(0, 7);
export function nextExpiry(tier: string, created: number, now: number) {
  if (!["Monthly", "Annual"].includes(tier)) return null;
  const start = new Date(Math.max(created + 604800000, now) + 19800000);
  const d = start.getUTCDate();
  start.setUTCMonth(start.getUTCMonth() + (tier === "Annual" ? 12 : 1), 1);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  start.setUTCDate(Math.min(d, end.getUTCDate()));
  return +start - 19800000;
}
export function statistics(d: CompanyData) {
  const eligible = d.users.filter((u) => u.before > 0),
    returning = eligible.filter((u) => u.during > 0);
  const active = d.users.filter((u) => u.during > 0);
  const retained = eligible.length
    ? Math.round((100 * returning.length) / eligible.length)
    : null;
  const paid = d.users.filter((u) =>
    ["Monthly", "Annual", "Lifetime"].includes(membership(u).name),
  );
  const spent = d.grants.reduce((sum, g) => sum + g.value_inr * g.quantity, 0);
  const net = d.receipts.reduce((sum, r) => sum + r.amount, 0);
  return {
    eligible,
    returning,
    active,
    retained,
    paid,
    spent,
    remaining: d.budget - spent,
    net,
  };
}
export function sampleCompany(month: string): CompanyData {
  const now = Date.now(),
    base = month + "-01",
    current = nowIST().slice(0, 7);
  const aliases = [
    "LunaWalks",
    "MapleSun",
    "Sam_87",
    "Reva",
    "MorningSky",
    "MayaMoves",
    "TealTiger",
    "Jaya",
    "SunnyDay",
    "BlueBird",
    "Finch_5",
    "Peach",
    "Nova",
    "Aster",
    "Lotus",
    "Breeze",
  ];
  const names = [
    "Isha",
    "Ravi",
    "Sam",
    "Reva",
    "Pari",
    "Maya",
    "Tara",
    "Jaya",
    "Avni",
    "Nisha",
    "Mina",
    "Karthik",
    "Sana",
    "Amrita",
    "Ved",
    "Sai",
  ];
  const users = names.map((name, i) => ({
    name,
    uid: "person-" + i,
    alias: aliases[i],
    tier: ["Annual", "Monthly", "Lifetime", "Starter"][i % 4],
    created: i === 15 ? now - 86400000 : now - 86400000 * (440 - i * 7),
    expires: i % 4 < 2 ? now + 86400000 * (23 + i) : null,
    paused: 0,
    plan: "Free",
    last: i < 12 ? shift(nowIST(), -i) : null,
    before: i < 13 && i !== 4 ? 8 : 0,
    during: i < 12 ? 6 : 0,
    self: false,
  }));
  const receipts = users
    .slice(0, 10)
    .filter((u) => u.tier !== "Starter")
    .map((u, i) => ({
      kind: "Payment",
      tier: u.tier,
      posted:
        +new Date(base + "T03:00:00Z") +
        Math.min(i * 2, Number(nowIST().slice(-2)) - 1) * 86400000,
      member: u.uid,
      amount: u.tier === "Monthly" ? 199 : u.tier === "Annual" ? 1499 : 3999,
      ref: "DEMO-" + month + "-" + i,
    }));
  const income = Array.from({ length: 6 }, (_, i) => ({
    month: period(base, "Month", i - 5).start.slice(0, 7),
    amount: [
      4188,
      8196,
      6870,
      9511,
      12060,
      receipts.reduce((s, r) => s + r.amount, 0),
    ][i],
  }));
  return {
    month,
    users,
    receipts,
    grants: [],
    budget: 5000,
    income,
    candidates: aliases,
    winners: aliases.slice(0, 10).map((alias, i) => ({
      alias,
      points:
        10 *
        Math.max(
          1,
          (current === month
            ? +nowIST().slice(-2)
            : +period(base, "Month").end.slice(-2)) - i,
        ),
    })),
  };
}
