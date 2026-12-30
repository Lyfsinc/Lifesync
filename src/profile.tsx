"use client";
import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { choices, type Profile } from "./model";
export function Preferences({
  init,
  p,
  busy,
  save,
}: {
  init: boolean;
  p: Profile;
  busy: boolean;
  save: (p: Profile) => void;
}) {
  const [v, set] = useState({ ...p }),
    [habit, H] = useState("");
  function add() {
    if (
      habit.trim() &&
      !v.habits.includes(habit.trim()) &&
      v.habits.length < 20
    ) {
      set({ ...v, habits: [...v.habits, habit.trim()] });
      H("");
    }
  }
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        save({
          ...v,
          habits:
            habit.trim() &&
            !v.habits.includes(habit.trim()) &&
            v.habits.length < 20
              ? [...v.habits, habit.trim()]
              : v.habits,
        });
      }}
    >
      <label>
        What should we call you?
        <input
          required
          autoComplete="given-name"
          placeholder="First name or nickname"
          value={v.name}
          maxLength={36}
          onChange={(e) => set({ ...v, name: e.target.value })}
        />
      </label>
      <div>
        <b>Daily shortcuts</b>
        <p>Pick up to three. You can always use the others.</p>
        <div className="choices">
          {choices.map((x) => (
            <button
              type="button"
              aria-pressed={v.goals.includes(x)}
              key={x}
              className={"pill " + (v.goals.includes(x) ? "selected" : "")}
              onClick={() =>
                set({
                  ...v,
                  goals: v.goals.includes(x)
                    ? v.goals.filter((y) => y !== x)
                    : [...v.goals.slice(-2), x],
                })
              }
            >
              {v.goals.includes(x) && <Check size={15} />}
              {x}
            </button>
          ))}
        </div>
      </div>
      <div>
        <b>Tracking style</b>
        <div className="seg">
          {["Lite", "Standard", "Advanced"].map((x) => (
            <button
              type="button"
              key={x}
              className={v.mode === x ? "on" : ""}
              onClick={() => set({ ...v, mode: x })}
            >
              {x}
            </button>
          ))}
        </div>
        <small>
          {v.mode === "Lite"
            ? "A shorter home screen with only your selected trackers."
            : v.mode === "Advanced"
              ? "See all categories directly on your home screen."
              : "See your favourites, check-ins and habits."}
        </small>
      </div>
      {!init && (
        <>
          <div>
            <b>Personal targets</b>
            <p>These starter values are editable. Choose what fits you.</p>
          </div>
          <div className="two">
            {(
              [
                ["steps", "Steps", 1, 150000],
                ["water", "Water (ml)", 1, 30000],
                ["sleep", "Sleep (hours)", 1, 24],
                ["active", "Active minutes", 1, 1440],
                ["glass", "Glass size (ml)", 10, 5000],
                ["height", "Height (cm, optional)", 30, 300],
              ] as const
            ).map(([k, label, min, max]) => (
              <label key={k}>
                {label}
                <input
                  required={k !== "height"}
                  type="number"
                  step={k === "sleep" || k === "height" ? 0.1 : 1}
                  min={min}
                  max={max}
                  value={v[k] ?? ""}
                  onChange={(e) =>
                    set({
                      ...v,
                      [k]: e.target.value === "" ? undefined : +e.target.value,
                    })
                  }
                />
              </label>
            ))}
          </div>
          <b>My habits</b>
          <div className="choices">
            {v.habits.map((h) => (
              <button
                type="button"
                className="pill"
                key={h}
                onClick={() =>
                  set({ ...v, habits: v.habits.filter((x) => x !== h) })
                }
              >
                {h}
                <X size={16} />
              </button>
            ))}
          </div>
          <div className="row">
            <input
              placeholder="Add a daily habit"
              aria-label="New habit"
              maxLength={40}
              value={habit}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add();
                }
              }}
              onChange={(e) => H(e.target.value)}
            />
            <button
              type="button"
              disabled={v.habits.length >= 20}
              className="btn second compact"
              onClick={add}
            >
              <Plus size={17} />
              Add
            </button>
          </div>
        </>
      )}
      {init && (
        <small>
          Logs are stored privately in your signed-in account. You can export or
          delete them from Profile. Rewards are optional.
        </small>
      )}
      <button
        disabled={busy || !v.name?.trim() || !v.goals.length}
        className="btn"
      >
        {busy ? "Saving…" : init ? "Open my tracker" : "Save profile"}
      </button>
    </form>
  );
}
