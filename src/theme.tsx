import { accents, type Options } from "./model";
type Appearance = Pick<Options, "theme" | "color" | "compact">;
const storage = "ls-theme";
const media = window.matchMedia("(prefers-color-scheme: dark)");
let selection: Appearance = {
  theme: "System",
  color: "Violet",
  compact: false,
};
export function paint(theme: string, color: string, compact: boolean) {
  const html = document.documentElement;
  selection = {
    theme,
    color: accents.includes(color) ? color : "Violet",
    compact: !!compact,
  };
  html.dataset.theme =
    theme === "Dark" || (theme === "System" && media.matches)
      ? "dark"
      : "light";
  html.dataset.color = selection.color;
  html.dataset.density = compact ? "compact" : "normal";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta)
    meta.setAttribute(
      "content",
      getComputedStyle(html).getPropertyValue("--purple").trim() || "#663fda",
    );
}
export function applyAppearance(x: Appearance) {
  paint(x.theme, x.color, x.compact);
  try {
    localStorage.setItem(storage, JSON.stringify(selection));
  } catch {}
}
export function restoreAppearance() {
  try {
    const x = JSON.parse(localStorage.getItem(storage) || "{}");
    paint(x?.theme || "System", x?.color || "Violet", !!x?.compact);
  } catch {
    paint("System", "Violet", false);
  }
}
export function currentAppearance() {
  return selection;
}
media.addEventListener("change", () =>
  paint(selection.theme, selection.color, selection.compact),
);
window.addEventListener("storage", (e) => {
  if (e.key === storage) restoreAppearance();
});
