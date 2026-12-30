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
