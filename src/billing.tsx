import { type Access } from "./model";
import { ShieldCheck } from "lucide-react";
export function Membership({
  demo,
  plan,
  edit,
}: {
  demo: boolean;
  access: Access;
  plan: string;
  edit: () => void;
}) {
  return (
    <section className="card stack">
      <div className="row between controls">
        <h3 className="row">
          <ShieldCheck size={20} />
          {demo ? "Sample account" : "World 13 pilot"}
        </h3>
        <a href="/pricing" className="link">
          View pricing
        </a>
      </div>
      <p>
        All personal features are unlocked throughout the pilot. You can use
        eight reminders, compare twelve periods and export your data. No payment
        is required.
      </p>
      {plan !== "Free" && <b>Preferred plan · {plan}</b>}
      <button className="btn second" onClick={edit}>
        Choose plan preference
      </button>
    </section>
  );
}
