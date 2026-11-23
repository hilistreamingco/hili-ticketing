import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ImageIcon } from "lucide-react";
import Layout from "@/components/layout/Layout";
import Reveal from "@/components/Reveal";
import Wrap from "@/components/Wrap";
import { getCreatives, type CreativeItem } from "@/lib/supabase";

// Empty cards pad the fan so it always looks full, however few creatives there are.
const SLOT_COLORS = ["#ff6a13", "#8a3fa8", "#0fa397", "#e3c25b", "#d9468f", "#3d6fd9"];
const MIN_CARDS = 7;
type Slot = CreativeItem & { empty?: boolean };

function withEmptySlots(real: CreativeItem[]): Slot[] {
  const out: Slot[] = [...real];
  for (let i = 0; out.length < MIN_CARDS; i++) {
    out.push({ id: `empty-${i}`, name: "", craft: "", work: null, color: SLOT_COLORS[(real.length + i) % SLOT_COLORS.length], photo_url: null, sort_order: 1000 + i, empty: true });
  }
  return out;
}

function Fan({ items }: { items: Slot[] }) {
  const n = items.length;
  const [cur, setCur] = useState(0);
  const [w, setW] = useState(900);
  const stage = useRef<HTMLDivElement>(null);
  const paused = useRef(false);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const upd = () => setW(el.clientWidth || 900);
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const next = useCallback(() => setCur((c) => (c + 1) % n), [n]);
  const prev = useCallback(() => setCur((c) => (c - 1 + n) % n), [n]);

  useEffect(() => {
    let reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { /* ignore */ }
    if (reduce || n < 2) return;
    const id = window.setInterval(() => {
      if (!paused.current && !document.hidden) next();
    }, 3400);
    return () => window.clearInterval(id);
  }, [n, next]);

  const sp = Math.max(62, Math.min(190, w / 6.4));
  const active = items[cur];

  return (
    <div onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)}>
      <div ref={stage} className="relative mx-auto h-[min(112vw,520px)] w-full max-w-[1100px] sm:h-[520px]">
        {items.map((c, i) => {
          let d = i - cur;
          if (d > n / 2) d -= n;
          if (d < -n / 2) d += n;
          const a = Math.abs(d);
          const on = d === 0;
          const side = Math.sign(d);
          const x = d * sp + side * (on ? 0 : Math.min(46, w / 14));
          const y = a * a * 14;
          const style: React.CSSProperties = {
            left: "50%",
            width: "min(46vw, 250px)",
            aspectRatio: "3 / 4.4",
            transform: `translateX(calc(-50% + ${x}px)) translateY(${y}px) rotate(${d * 7}deg) scale(${on ? 1.12 : Math.max(0.7, 1 - a * 0.07)})`,
            zIndex: 60 - a,
            opacity: a > 4 ? 0 : 1,
            pointerEvents: a > 4 ? "none" : "auto",
            background: c.color || "#ff6a13",
            transition: "transform .7s cubic-bezier(.2,.8,.2,1), opacity .5s",
          };
          return (
            <button
              key={c.id}
              type="button"
              aria-label={c.empty ? "Empty card" : `Show ${c.name}`}
              onMouseEnter={() => setCur(i)}
              onClick={() => setCur(i)}
              className="absolute top-6 overflow-hidden rounded-[14px] shadow-[0_18px_40px_rgba(0,0,0,.28)]"
              style={style}
            >
              {c.photo_url ? (
                <img src={c.photo_url} alt={c.name} loading="lazy" className="h-full w-full object-cover" />
              ) : c.empty ? null : (
                <span className="flex h-full w-full items-center justify-center text-black/30"><ImageIcon className="h-9 w-9" /></span>
              )}
            </button>
          );
        })}
        {n > 1 && (
          <>
            <button type="button" onClick={prev} aria-label="Previous" className="absolute left-0 top-1/2 z-[70] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#0a0a0b] text-white transition-transform hover:scale-105"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" onClick={next} aria-label="Next" className="absolute right-0 top-1/2 z-[70] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#0a0a0b] text-white transition-transform hover:scale-105"><ChevronRight className="h-5 w-5" /></button>
          </>
        )}
      </div>
      <div className="mt-4 min-h-[56px] text-center" aria-live="polite">
        {!active.empty && (
          <>
            <p className="font-display text-xl font-extrabold uppercase text-[#0a0a0b]">{active.name}{active.craft ? `, ${active.craft}` : ""}</p>
            {active.work && <p className="mt-1 text-[#0a0a0b]/70">{active.work}</p>}
          </>
        )}
      </div>
    </div>
  );
}

export default function CreativesPage() {
  const [items, setItems] = useState<CreativeItem[] | null>(null);
  useEffect(() => {
    let alive = true;
    void getCreatives().then((r) => alive && setItems(r)).catch(() => alive && setItems([]));
    return () => { alive = false; };
  }, []);
  const list = withEmptySlots(items ?? []);

  return (
    <Layout>
      <section className="overflow-hidden bg-[#f2f0e8] py-12 text-[#0a0a0b] sm:py-[72px]">
        <Wrap>
          <Reveal>
            <h1 className="mb-8 text-center font-display text-[clamp(34px,6vw,76px)] font-extrabold uppercase leading-[1.02]">Creatives</h1>
          </Reveal>
          {items !== null && <Fan items={list} />}
        </Wrap>
      </section>

      <section className="py-[52px] sm:py-[72px]">
        <Wrap>
          <Reveal>
            <p className="mx-auto max-w-[56ch] text-center text-xl leading-relaxed text-muted-foreground">
              Hili is a creative-centric platform. We work with the photographers, filmmakers, designers, musicians and storytellers who make a night worth remembering, and we give their work a stage.
            </p>
          </Reveal>
        </Wrap>
      </section>

      <section className="border-y border-border bg-card py-[72px] text-center sm:py-24">
        <Wrap>
          <Reveal><h2 className="font-display text-[clamp(30px,6vw,84px)] font-extrabold uppercase leading-[1.02]">Shedding light on creativity</h2></Reveal>
        </Wrap>
      </section>

      <section className="bg-primary py-[72px] text-center text-primary-foreground sm:py-24">
        <Wrap>
          <Reveal><h2 className="kj-syne text-[clamp(38px,9vw,130px)] leading-[.98]">Let your creativity show.</h2></Reveal>
          <Reveal delay={100}>
            <Link to="/contact" className="mt-8 inline-block rounded-[10px] bg-[#0a0a0b] px-7 py-4 font-bold text-white transition-transform hover:-translate-y-0.5">Get featured</Link>
          </Reveal>
        </Wrap>
      </section>
    </Layout>
  );
}
