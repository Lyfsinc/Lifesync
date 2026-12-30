import { X } from "lucide-react";
export function Brand() {
  return (
    <a className="brand" href="/">
      <svg width="41" height="41" viewBox="0 0 48 46" aria-hidden="true">
        <path
          fill="var(--purple)"
          d="M24 42C10 35 2 25 2 15a11 11 0 0122-2 11 11 0 0122 2c0 10-8 20-22 27Z"
        />
        <path
          d="M1 21h12l4-7 7 15 5-11 3 5h8"
          fill="none"
          stroke="#fff"
          strokeWidth="3.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      LifeSync
    </a>
  );
}
export function Art({ n, cls = "" }: { n: number; cls?: string }) {
  return <img className={"art " + cls} src={"/art" + n + ".webp"} alt="" />;
}
export const prices = [
  ["Free", "₹0", "always"],
  ["Plus Monthly", "₹99", "per month"],
  ["Plus Annual", "₹799", "per year"],
  ["Pro Monthly", "₹199", "per month"],
  ["Pro Annual", "₹1,499", "per year"],
];
export function Cross({ close }: { close: () => void }) {
  return (
    <button className="icon" aria-label="Close" onClick={close} type="button">
      <X />
    </button>
  );
}
