import img5 from "@/assets/products/water-5l.jpg";
import img10 from "@/assets/products/water-10l.jpg";
import img20 from "@/assets/products/water-20l.jpg";
import img25 from "@/assets/products/water-25l.jpg";
import img30 from "@/assets/products/water-30l.jpg";
import img35 from "@/assets/products/water-35l.jpg";
import img40 from "@/assets/products/water-40l.jpg";
import img45 from "@/assets/products/water-45l.jpg";
import img50 from "@/assets/products/water-50l.jpg";

const map: Record<number, string> = {
  5: img5, 10: img10, 20: img20, 25: img25, 30: img30,
  35: img35, 40: img40, 45: img45, 50: img50,
};

export function productImage(sizeLiters: number | string | null | undefined): string {
  const n = Math.round(Number(sizeLiters ?? 0));
  return map[n] ?? img20;
}

export const productAccent: Record<number, string> = {
  5: "from-sky-400/30 to-cyan-300/20",
  10: "from-cyan-400/30 to-blue-400/20",
  20: "from-indigo-400/30 to-violet-400/20",
  25: "from-pink-400/30 to-rose-400/20",
  30: "from-emerald-400/30 to-teal-400/20",
  35: "from-rose-400/30 to-orange-300/20",
  40: "from-blue-500/30 to-indigo-500/20",
  45: "from-orange-400/30 to-red-400/20",
  50: "from-fuchsia-500/30 to-purple-500/20",
};

export function accentFor(sizeLiters: number | string | null | undefined): string {
  const n = Math.round(Number(sizeLiters ?? 0));
  return productAccent[n] ?? "from-primary/20 to-accent/20";
}
