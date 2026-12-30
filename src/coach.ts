import { shift, type Profile, type Log } from "./model.ts";
export const tracks = ["steps", "water", "sleep", "active"] as const;
export function coaching(log: Log, p: Profile, today: string) {
  const row = log[today] || {};
  const recovery =
    Number(row.soreness) >= 4 ||
    Number(row.recovery) <= 2 ||
    Number(row.energy) <= 2;
  const trends = tracks.map((field) => {
    const week = (offset: number) =>
      Array.from(
        { length: 7 },
        (_, i) => log[shift(today, -i - offset)]?.[field],
      ).filter((x): x is number => typeof x === "number");
    const latest = week(0),
      previous = week(7);
    const average = (xs: number[]) =>
      xs.length ? xs.reduce((sum, n) => sum + n, 0) / xs.length : null;
    const avg = average(latest),
      prior = average(previous);
    return {
      field,
      count: latest.length,
      goal: p[field],
      met: latest.filter((v) => v >= p[field]).length,
      avg,
      delta:
        avg !== null &&
        prior !== null &&
        latest.length >= 3 &&
        previous.length >= 3
          ? avg - prior
          : null,
    };
  });
  const focus = trends
    .filter((x) => x.count >= 3)
    .sort((a, b) => a.met / a.count - b.met / b.count)[0];
  return { recovery, trends, focus };
}
export const foods: [string, string, number, string, string][] = [
  ["Idli", "2", 150, "இட்லி", "इडली"],
  ["Dosa", "1", 125, "தோசை", "डोसा"],
  ["Sambar", "1 cup", 110, "சாம்பார்", "सांभर"],
  ["Rice", "1 cup", 170, "சாதம்", "चावल"],
  ["Phulka", "1", 80, "சப்பாத்தி", "फुल्का"],
  ["Dal", "½ cup", 100, "பருப்பு", "दाल"],
  ["Poha", "1 cup", 270, "அவல்", "पोहा"],
  ["Upma", "1 cup", 270, "உப்புமா", "उपमा"],
  ["Paratha", "1", 150, "பராத்தா", "पराठा"],
  ["Puri", "1", 80, "பூரி", "पूरी"],
  ["Khichdi", "1 cup", 200, "கிச்சடி", "खिचड़ी"],
  ["Bread", "2 slices", 170, "ரொட்டி", "ब्रेड"],
  ["Wheat porridge", "1 cup", 220, "கோதுமைக் கஞ்சி", "दलिया"],
  ["Boiled egg", "1", 90, "வேகவைத்த முட்டை", "उबला अंडा"],
  ["Omelette", "1", 160, "ஆம்லெட்", "ऑमलेट"],
  ["Chicken curry", "¾ cup", 240, "கோழிக் குழம்பு", "चिकन करी"],
  ["Prawn curry", "¾ cup", 220, "இறால் குழம்பு", "झींगा करी"],
];
