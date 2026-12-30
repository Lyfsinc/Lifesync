export const gallery = [
  "Sneaker",
  "Bicycle",
  "Tennis",
  "Dumbbells",
  "Yoga mat",
  "Basketball",
  "Jump rope",
  "Swim goggles",
  "Boxing",
  "Hike",
  "Football",
  "Kettlebell",
  "Skates",
  "Skateboard",
  "Badminton",
  "Stopwatch",
  "Water",
  "Salad",
  "Orange",
  "Coffee",
  "Grapes",
  "Avocado",
  "Rice",
  "Tea",
  "Apple",
  "Watermelon",
  "Breakfast",
  "Sandwich",
  "Smoothie",
  "Banana",
  "Broccoli",
  "Oats",
  "Pillow",
  "Moon",
  "Sleep mask",
  "Alarm",
  "Candle",
  "Book",
  "Headphones",
  "Lotus",
  "Meditation",
  "Essential oil",
  "Balance",
  "Bath",
  "Hammock",
  "Mind",
  "Shooting star",
  "Gratitude",
  "Plant",
  "Sunrise",
  "Sunshine",
  "Rain",
  "Heart",
  "Phone",
  "Calendar",
  "Mail",
  "Painting",
  "Toothbrush",
  "Knitting",
  "Shirt",
  "Conversation",
  "Guitar",
  "Home",
  "Puppy",
  "Trophy",
  "Medal",
  "Crown",
  "Rocket",
  "Gift",
  "Summit",
  "Winged star",
  "Gem",
  "Target",
  "Sprout",
  "Evergreen",
  "Butterfly",
  "Rainbow",
  "Confetti",
  "Balloons",
  "Heart balloon",
];
import { createAvatar } from "@dicebear/core";
import * as adventurer from "@dicebear/adventurer";
import { useState } from "react";
import { Check, Search } from "lucide-react";
import { type Options, type AvatarConfig } from "./model";
export function Sticker({ n, size = 48 }: { n: number; size?: number }) {
  return (
    <img
      className="sticker"
      src={"/art/" + String(n).padStart(2, "0") + ".webp"}
      width={size}
      height={size}
      alt=""
      loading="lazy"
    />
  );
}
export function Face({ v, size = 48 }: { v: AvatarConfig; size?: number }) {
  const hair =
    (v.style <= 19 ? "short" : "long") +
    String(v.style <= 19 ? v.style : v.style - 19).padStart(2, "0");
  const avatar = createAvatar(adventurer, {
    seed: "LifeSync" + v.seed,
    backgroundColor: [v.background],
    hairProbability: 100,
    skinColor: [v.skin],
    hairColor: [v.hair],
    ...(v.style ? { hair: [hair] as adventurer.Options["hair"] } : {}),
    glassesProbability: v.glasses ? 100 : 0,
  });
  return (
    <img
      alt="Cartoon profile"
      width={size}
      height={size}
      className="face"
      src={
        "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(avatar.toString())
      }
    />
  );
}
export function Portrait({ v, size = 46 }: { v: Options; size?: number }) {
  return v.portrait ? (
    <Face v={v.avatar} size={size} />
  ) : (
    <Sticker n={v.illustration} size={size} />
  );
}
export function Gallery({
  value,
  pick,
}: {
  value: number;
  pick: (n: number) => void;
}) {
  const [group, G] = useState(-1),
    [search, S] = useState("");
  const items = gallery
    .map((title, i) => ({ title, i }))
    .filter(
      (x) =>
        (group === -1 || Math.floor(x.i / 16) === group) &&
        x.title.toLowerCase().includes(search.toLowerCase().trim()),
    );
  return (
    <div className="stack">
      <div className="artsearch row">
        <Search size={18} />
        <input
          placeholder="Search 80 illustrations"
          aria-label="Find illustration"
          value={search}
          onChange={(e) => {
            S(e.target.value);
            G(-1);
          }}
        />
      </div>
      <div className="quickrow">
        {["All", "Move", "Nourish", "Unwind", "Everyday", "Celebrate"].map(
          (x, i) => (
            <button
              key={x}
              type="button"
              className={"chip " + (group === i - 1 ? "picked" : "")}
              onClick={() => {
                G(i - 1);
                S("");
              }}
            >
              {x}
            </button>
          ),
        )}
      </div>
      <div className="artgrid">
        {items.map(({ title, i }) => (
          <button
            type="button"
            aria-pressed={value === i}
            aria-label={title}
            title={title}
            onClick={() => pick(i)}
            key={i}
          >
            <Sticker n={i} size={62} />
            {value === i && <Check size={16} />}
          </button>
        ))}
      </div>
      {!items.length && <p>Try a different name.</p>}
    </div>
  );
}
