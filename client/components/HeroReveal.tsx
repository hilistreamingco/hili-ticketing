import { useState } from "react";
import { BRAND } from "@/config/brand";

const KEY = "kuja-reveal-played";

/**
 * The opening: the name fills the hero in orange, then the two halves slide away
 * (one up, one down) to uncover the page. Plays once per visit, never with
 * "reduce motion", and cannot block clicks.
 */
export default function HeroReveal() {
  const [play] = useState(() => {
    try {
      if (typeof window === "undefined") return false;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
      if (sessionStorage.getItem(KEY)) return false;
      sessionStorage.setItem(KEY, "1");
      return true;
    } catch {
      return false;
    }
  });
  if (!play) return null;

  const panel = "absolute left-0 right-0 h-[50.6%] bg-primary";
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[6] overflow-hidden" style={{ animation: "kj-end 0s linear 2.1s forwards" }}>
      <div className={`${panel} top-0`} style={{ animation: "kj-up .85s cubic-bezier(.77,0,.18,1) 1.15s forwards" }} />
      <div className={`${panel} bottom-0`} style={{ animation: "kj-down .85s cubic-bezier(.77,0,.18,1) 1.15s forwards" }} />
      <div
        className="absolute inset-0 grid place-items-center px-4 text-center font-display text-[clamp(30px,10vw,130px)] font-extrabold uppercase text-primary-foreground opacity-0"
        style={{ animation: "kj-rvw 1.45s ease .05s forwards" }}
      >
        {BRAND.name}
      </div>
    </div>
  );
}
