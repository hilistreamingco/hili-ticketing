import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ImageIcon } from "lucide-react";
import Layout from "@/components/layout/Layout";
import Reveal from "@/components/Reveal";
import { BRAND } from "@/config/brand";
import { getCreatives, type CreativeItem } from "@/lib/supabase";

// Shown until the first creatives are added in the admin (Creatives tab), so the
// page already looks finished and shows where each photo and title will sit.
const PLACEHOLDERS: CreativeItem[] = ["#ff6a13", "#7c5cff", "#16c2a0", "#ff3d7f", "#f5b800", "#3d8bff"].map((color, i) => ({
  id: `slot-${i}`,
  name: "Name goes here",
  craft: "Their craft",
  work: null,
  color,
  photo_url: null,
  sort_order: i,
}));

function Card({ c, i, placeholder }: { c: CreativeItem; i: number; placeholder: boolean }) {
  const bg = c.color || "#ff6a13";
  return (
    <Reveal delay={(i % 4) * 70}>
      <figure className="group relative overflow-hidden rounded-2xl" style={{ background: bg }}>
        <div className="aspect-[4/5] w-full">
          {c.photo_url ? (
            <img src={c.photo_url} alt={c.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-black/30">
              <ImageIcon className="h-10 w-10" />
            </div>
          )}
        </div>
        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 pt-12 sm:p-4 sm:pt-16">
          <p className="font-display text-base font-bold leading-tight text-white sm:text-lg">{c.name}</p>
          <p className="mt-0.5 text-[11px] font-bold uppercase tracking-[.18em] sm:text-xs" style={{ color: bg === "#f5b800" ? "#ffe27a" : "#fff", opacity: placeholder ? 0.6 : 0.9 }}>{c.craft}</p>
          {c.work && <p className="mt-1 line-clamp-2 text-xs text-white/70">{c.work}</p>}
        </figcaption>
      </figure>
    </Reveal>
  );
}

export default function CreativesPage() {
  const [items, setItems] = useState<CreativeItem[] | null>(null);

  useEffect(() => {
    let active = true;
    void getCreatives().then((rows) => { if (active) setItems(rows); });
    return () => { active = false; };
  }, []);

  const real = items && items.length > 0;
  const list = real ? items : PLACEHOLDERS;

  return (
    <Layout>
      <div className="bg-[#0a0a0b] text-[#f4f4f2]">
        <section className="container pb-8 pt-12 md:pb-12 md:pt-20">
          <Reveal>
            <p className="text-[11px] font-bold uppercase tracking-[.3em] text-[#ff6a13]">Creatives we've worked with</p>
          </Reveal>
          <Reveal delay={80}>
            <h1 className="mt-4 max-w-3xl font-display text-5xl font-extrabold uppercase leading-[.95] tracking-tight sm:text-6xl md:text-8xl">
              Let your creativity show.
            </h1>
          </Reveal>
          <Reveal delay={160}>
            <p className="mt-6 max-w-xl text-base leading-7 text-white/70 md:text-lg">
              {BRAND.name} is a creative-centric platform. We shine a light on the people who make things worth showing up for.
            </p>
          </Reveal>
        </section>

        <section className="container pb-16 md:pb-24">
          {items === null ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-white/5" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {list.map((c, i) => <Card key={c.id} c={c} i={i} placeholder={!real} />)}
            </div>
          )}
        </section>

        <section className="container pb-20">
          <Reveal>
            <div className="rounded-3xl border border-white/10 bg-white/[.04] p-6 text-center sm:p-10">
              <p className="font-display text-2xl font-extrabold uppercase sm:text-4xl">Your name could be here.</p>
              <p className="mx-auto mt-3 max-w-md text-white/60">Run an event, make something, or just have a big idea? Come and talk to us.</p>
              <Link to="/contact" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#ff6a13] px-6 py-3.5 font-bold text-black transition-transform hover:-translate-y-0.5">
                Say hi <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </section>
      </div>
    </Layout>
  );
}
