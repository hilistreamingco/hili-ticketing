import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Loader2 } from "lucide-react";
import VideoBackdrop from "@/components/VideoBackdrop";
import Layout from "@/components/layout/Layout";
import EventCard from "@/components/EventCard";
import CampaignCard from "@/components/CampaignCard";
import NowShowing from "@/components/NowShowing";
import HeroReveal from "@/components/HeroReveal";
import Reveal from "@/components/Reveal";
import EmptyState from "@/components/EmptyState";
import Wrap, { Eyebrow } from "@/components/Wrap";
import { getEvents, showsOnEvents, sortEvents, isPastEvent, subscribeToEvents, type HiliEvent } from "@/lib/events";
import { getCampaigns, type Campaign } from "@/lib/campaigns";
import { getPublicCompanies, getSiteSettings } from "@/lib/supabase";
import { BRAND } from "@/config/brand";

type Kind = "all" | "cinema" | "general" | "gate";
const CHIPS: { id: Kind; label: string }[] = [
  { id: "all", label: "All upcoming" },
  { id: "cinema", label: "Cinema" },
  { id: "general", label: "Events" },
  { id: "gate", label: "Pay at gate" },
];

const FEATURES = [
  { t: "Seat maps", d: "Guests pick their exact seat. Taken seats cannot be clicked.", bg: "#e3c25b", fg: "#0a0a0b" },
  { t: "M-Pesa checkout", d: "Fast on a phone. Your till, your money.", bg: "#0fa397", fg: "#0a0a0b" },
  { t: "Creator codes", d: "A code per creator, with a sales report for each.", bg: "#f26a1b", fg: "#0a0a0b" },
  { t: "Campaign pages", d: "Your own page, logo and banner, with all your events in one place.", bg: "#8a3fa8", fg: "#ffffff" },
];

export default function Index() {
  const [events, setEvents] = useState<HiliEvent[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [companies, setCompanies] = useState<{ id: string; name: string; logo_url: string | null }[]>([]);
  const [loading, setLoading] = useState(true);
  const [heroVideo, setHeroVideo] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<Kind>("all");
  // The words wait for the opening reveal, but only on the visit it plays.
  const [wordDelay] = useState(() => {
    try { return sessionStorage.getItem("kuja-reveal-played") ? 0 : 1.6; } catch { return 0; }
  });

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [rows, camps] = await Promise.all([getEvents(), getCampaigns().catch(() => [] as Campaign[])]);
      if (active) {
        setEvents(rows.filter(showsOnEvents)); // films live under Movies
        setCampaigns(camps);
        setLoading(false);
      }
    };
    void load();
    getPublicCompanies().then((c) => { if (active) setCompanies(c); }).catch(() => undefined);
    getSiteSettings()
      .then((s) => { if (active && typeof s.hero_video_url === "string" && s.hero_video_url) setHeroVideo(s.hero_video_url); })
      .catch(() => undefined);
    const unsub = subscribeToEvents(() => void load());
    return () => { active = false; unsub(); };
  }, []);

  const upcoming = useMemo(() => sortEvents(events).filter((e) => !isPastEvent(e)), [events]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return upcoming.filter((e) => {
      if (kind !== "all" && e.eventType !== kind) return false;
      if (!q) return true;
      return [e.title, e.venue, e.city, e.shortDescription].some((t) => t?.toLowerCase().includes(q));
    });
  }, [upcoming, query, kind]);

  const toEvents = () => document.getElementById("events")?.scrollIntoView({ behavior: "smooth" });

  if (loading) {
    return (
      <Layout>
        <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-foreground/40" /></div>
      </Layout>
    );
  }

  const strip = companies.length > 0 ? companies : [];

  return (
    <Layout>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-border">
        <HeroReveal />
        <div className="absolute inset-0 -z-10">
          {heroVideo ? (
            <VideoBackdrop src={heroVideo} poster="" className="opacity-60" />
          ) : (
            <div
              className="kj-drift absolute -inset-[20%]"
              style={{ background: "radial-gradient(40% 50% at 20% 30%, rgba(255,106,19,.55), transparent 70%), radial-gradient(45% 55% at 80% 70%, rgba(15,163,151,.45), transparent 70%), radial-gradient(40% 40% at 60% 20%, rgba(138,63,168,.35), transparent 70%), #0a0a0b" }}
            />
          )}
          <div className="kj-grain absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/20 via-background/10 to-background" />
        </div>
        <Wrap className="pb-12 pt-12 sm:pb-14 sm:pt-[72px]">
          <h1 className="max-w-[14ch] font-display text-[clamp(38px,9.2vw,132px)] font-extrabold uppercase leading-[1.02] tracking-tight">
            <span className="mb-2.5 block font-display text-[clamp(20px,3vw,36px)] font-semibold normal-case">Find your</span>
            {["Next", "Night", "Out"].map((w, i) => (
              <span key={w} className="kj-word" style={{ animationDelay: `${wordDelay + i * 0.12}s` }}>{w}</span>
            ))}
          </h1>
          <p className="mt-5 max-w-[46ch] text-lg text-muted-foreground">{BRAND.tagline}</p>

          <form
            role="search"
            onSubmit={(e) => { e.preventDefault(); toEvents(); }}
            className="mt-7 flex max-w-[620px] items-center gap-1.5 rounded-xl bg-white p-1.5 text-black"
          >
            <Search className="ml-3 h-5 w-5 shrink-0 text-black/40" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events or venues"
              aria-label="Search events"
              className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-base outline-none placeholder:text-black/45"
            />
            <button type="submit" className="rounded-lg bg-black px-5 py-2.5 font-bold text-white">Search</button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {CHIPS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={kind === c.id}
                onClick={() => { setKind(c.id); toEvents(); }}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${kind === c.id ? "border-foreground bg-foreground text-background" : "border-border hover:bg-foreground/10"}`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </Wrap>
      </section>

      {/* Happening soon */}
      <section id="events" className="scroll-mt-20 py-[52px] sm:py-[72px]">
        <Wrap>
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-[clamp(28px,4.6vw,56px)] font-extrabold uppercase leading-[1.02]">Happening soon</h2>
            <Link to="/events" className="rounded-[10px] border-[1.5px] border-foreground px-3.5 py-2 text-sm font-bold">See all events</Link>
          </div>
          {shown.length === 0 ? (
            query || kind !== "all" ? (
              <div className="rounded-2xl border border-dashed border-border px-5 py-10 text-center">
                <p className="font-display text-lg font-extrabold uppercase">Nothing matches that.</p>
                <p className="mt-1 text-sm text-muted-foreground">Try another word or a different filter.</p>
                <button className="mt-4 rounded-[10px] border-[1.5px] border-foreground px-4 py-2 text-sm font-bold" onClick={() => { setQuery(""); setKind("all"); }}>Clear</button>
              </div>
            ) : (
              <EmptyState kind="events" />
            )
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shown.slice(0, 9).map((e, i) => <Reveal key={e.id} delay={(i % 3) * 70}><EventCard event={e} /></Reveal>)}
            </div>
          )}
        </Wrap>
      </section>

      <NowShowing />

      {/* Campaigns */}
      {campaigns.length > 0 && (
        <section className="pb-[52px] sm:pb-[72px]">
          <Wrap>
            <Eyebrow>Campaigns</Eyebrow>
            <div className="mb-7 mt-2 flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-display text-[clamp(28px,4.6vw,56px)] font-extrabold uppercase leading-[1.02]">From the companies</h2>
              <Link to="/campaigns" className="rounded-[10px] border-[1.5px] border-foreground px-3.5 py-2 text-sm font-bold">All campaigns</Link>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              {campaigns.slice(0, 4).map((c) => <Reveal key={c.id}><CampaignCard campaign={c} /></Reveal>)}
            </div>
          </Wrap>
        </section>
      )}

      {/* Companies strip: only once there is more than nothing to show */}
      {strip.length > 0 && (
        <section aria-label="Companies on the platform" className="overflow-hidden border-y border-border py-5">
          <div className="kj-marq flex w-max gap-12">
            {[0, 1, 2, 3].map((k) => (
              <div key={k} className="flex gap-12">
                {strip.map((c) => (
                  <span key={`${k}-${c.id}`} className="flex items-center gap-3 whitespace-nowrap font-display text-lg font-extrabold uppercase text-muted-foreground sm:text-xl">
                    {c.logo_url ? (
                      <img src={c.logo_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-display text-base font-extrabold text-primary-foreground">{c.name.charAt(0)}</span>
                    )}
                    {c.name}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Selling tickets */}
      <section className="py-[52px] sm:py-[72px]">
        <Wrap>
          <h2 className="mb-7 max-w-[18ch] font-display text-[clamp(28px,4.6vw,56px)] font-extrabold uppercase leading-[1.02]">Selling tickets? We hustle with you</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <Reveal key={f.t} delay={i * 70}>
                <div className="flex min-h-[220px] flex-col gap-2.5 rounded-[18px] p-6 transition-transform duration-300 hover:-translate-y-1.5 hover:-rotate-[.6deg]" style={{ background: f.bg, color: f.fg }}>
                  <h3 className="font-sans text-xl font-bold normal-case">{f.t}</h3>
                  <p className="text-base">{f.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      {/* Closing band */}
      <section className="relative isolate overflow-hidden py-[88px] text-center sm:py-[110px]">
        <div className="kj-drift absolute -inset-x-[10%] inset-y-0 -z-10" style={{ background: "radial-gradient(45% 55% at 12% 20%, rgba(138,63,168,.6), transparent 70%), radial-gradient(45% 55% at 88% 35%, rgba(15,163,151,.55), transparent 70%), radial-gradient(60% 50% at 50% 100%, rgba(255,106,19,.8), transparent 75%), #0a0a0b" }} />
        <div className="kj-grain absolute inset-0 -z-10" />
        {/* Fades down into the orange footer */}
        <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-b from-transparent to-primary" />
        <Wrap>
          <h2 className="mx-auto max-w-[16ch] font-display text-[clamp(28px,5.5vw,76px)] font-extrabold uppercase leading-[1.02]">Join the movement. Find your night.</h2>
          <div className="mb-7" />
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/contact" className="rounded-[10px] bg-foreground px-5 py-3 font-bold text-background transition-transform hover:-translate-y-0.5">Contact us</Link>
            <Link to="/events" className="rounded-[10px] border-[1.5px] border-foreground px-5 py-3 font-bold transition-transform hover:-translate-y-0.5">Explore events</Link>
          </div>
        </Wrap>
      </section>
    </Layout>
  );
}
