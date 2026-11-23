import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Loader2, MapPin } from "lucide-react";
import Layout from "@/components/layout/Layout";
import PlaceholderPage from "@/components/PlaceholderPage";
import Reveal from "@/components/Reveal";
import { formatEventTime, salesStatus, startingPrice, type HiliEvent } from "@/lib/events";
import { getCampaignBySlug, type Campaign } from "@/lib/campaigns";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dateParts(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  return { day, month: MONTHS[m - 1], weekday: DAYS[dt.getUTCDay()] };
}

function shortRange(events: HiliEvent[]) {
  const dated = events.filter((e) => e.date).map((e) => e.date as string).sort();
  if (!dated.length) return "Dates to come";
  const a = dateParts(dated[0]);
  const b = dateParts(dated[dated.length - 1]);
  return dated.length === 1 || dated[0] === dated[dated.length - 1] ? `${a.day} ${a.month}` : `${a.day} ${a.month} to ${b.day} ${b.month}`;
}

function ShowRow({ event, accent, dim }: { event: HiliEvent; accent: string; dim?: boolean }) {
  const sales = salesStatus(event);
  const p = event.date ? dateParts(event.date) : null;
  const isGate = event.eventType === "gate";
  const price = isGate ? event.gatePriceText || "Pay at the gate" : sales.canBuy ? `From ${startingPrice(event)}` : sales.label;
  return (
    <Link
      to={`/events/${event.slug}`}
      className={`group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[.04] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-white/30 hover:bg-white/[.07] sm:gap-6 sm:p-5 ${dim ? "opacity-60" : ""}`}
    >
      <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-xl text-black sm:h-24 sm:w-24" style={{ background: accent }}>
        {p ? (
          <>
            <span className="text-[11px] font-bold uppercase tracking-widest">{p.weekday}</span>
            <span className="font-display text-3xl font-extrabold leading-none sm:text-4xl">{p.day}</span>
            <span className="text-xs font-bold uppercase tracking-widest">{p.month}</span>
          </>
        ) : (
          <span className="px-2 text-center text-xs font-bold uppercase">Date soon</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[.22em] text-white/50">
          {event.eventType === "cinema" ? "On the big screen" : event.eventType === "gate" ? "Pay at the door" : "Event"}
        </p>
        <h3 className="mt-1 truncate font-display text-xl font-bold sm:text-2xl">{event.title}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/60">
          {event.startTime && <span>{formatEventTime(event.startTime)}</span>}
          {event.venue && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{event.venue}</span>
            </span>
          )}
        </p>
      </div>
      <div className="hidden shrink-0 text-right sm:block">
        <p className="text-sm font-semibold">{price}</p>
        <p className="mt-1 inline-flex items-center gap-1 text-sm font-bold" style={{ color: accent }}>
          {sales.canBuy || isGate ? "Get tickets" : "Details"} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </p>
      </div>
      <ArrowRight className="h-5 w-5 shrink-0 text-white/50 sm:hidden" />
    </Link>
  );
}

export default function CampaignPage() {
  const { slug } = useParams();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    void getCampaignBySlug(slug).then((c) => {
      if (active) {
        setCampaign(c);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [slug]);

  if (loading) {
    return (
      <Layout>
        <div className="flex min-h-[60vh] items-center justify-center bg-[#0a0a0b]">
          <Loader2 className="h-8 w-8 animate-spin text-white/60" />
        </div>
      </Layout>
    );
  }
  if (!campaign) {
    return <PlaceholderPage title="Campaign not found" description="This campaign may have ended or been removed." />;
  }

  const accent = campaign.accent;
  const today = new Date().toISOString().slice(0, 10);
  const all = campaign.events.filter(Boolean).sort((a, b) => ((a.date ?? "") + (a.startTime ?? "")).localeCompare((b.date ?? "") + (b.startTime ?? "")));
  const finished = Boolean(campaign.finishedAt);
  const upcoming = finished ? [] : all.filter((e) => !e.date || e.date >= today);
  const past = finished ? all : all.filter((e) => e.date && e.date < today);
  const co = campaign.company;
  const hasCinema = all.some((e) => e.eventType === "cinema");

  return (
    <Layout>
      <div className="bg-[#0a0a0b] text-[#f4f4f2]">
        {/* Hero: video, then photo, then the accent colour */}
        <section className="relative isolate overflow-hidden border-b border-white/10">
          {campaign.bannerVideoUrl ? (
            <video className="absolute inset-0 -z-20 h-full w-full object-cover" src={campaign.bannerVideoUrl} autoPlay muted loop playsInline />
          ) : campaign.bannerUrl ? (
            <img className="absolute inset-0 -z-20 h-full w-full object-cover" src={campaign.bannerUrl} alt="" />
          ) : (
            <div className="absolute inset-0 -z-20" style={{ background: `radial-gradient(60% 80% at 20% 20%, ${accent}, transparent 70%), radial-gradient(50% 70% at 90% 90%, ${accent}66, transparent 70%), #0a0a0b` }} />
          )}
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/50 via-black/30 to-[#0a0a0b]" />
          <div className="container py-12 md:py-20">
            <Link to="/" className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
            {co && (
              <Reveal>
                <div className="mt-10 inline-flex items-center gap-3 rounded-full bg-black/60 py-1.5 pl-1.5 pr-5 backdrop-blur">
                  {co.logoUrl ? (
                    <img src={co.logoUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full text-lg font-extrabold text-black" style={{ background: accent }}>{co.name.charAt(0)}</span>
                  )}
                  <span className="text-sm font-semibold"><span className="text-white/60">Presented by </span>{co.name}</span>
                </div>
              </Reveal>
            )}
            <Reveal delay={80}>
              <h1 className="mt-6 max-w-4xl font-display text-5xl font-extrabold uppercase leading-[.95] tracking-tight sm:text-6xl md:text-8xl">{campaign.name}</h1>
            </Reveal>
            {campaign.shortDescription && (
              <Reveal delay={160}><p className="mt-6 max-w-xl text-lg text-white/80 md:text-xl">{campaign.shortDescription}</p></Reveal>
            )}
            {finished && (
              <Reveal delay={200}>
                <p className="mt-8 inline-block rounded-xl border border-white/25 bg-black/40 px-5 py-3 text-sm font-semibold backdrop-blur">
                  That's a wrap. Thank you for coming. Tickets for this one are closed. 🎬
                </p>
              </Reveal>
            )}
            {upcoming.length > 0 && (
              <Reveal delay={240}>
                <a href="#shows" className="mt-8 inline-flex items-center gap-2 rounded-xl px-6 py-3.5 font-bold text-black transition-transform hover:-translate-y-0.5" style={{ background: accent }}>
                  {hasCinema ? "Pick your showtime" : "See the events"} <ArrowRight className="h-4 w-4" />
                </a>
              </Reveal>
            )}
          </div>
        </section>

        {/* About */}
        {(campaign.description || all.length > 0) && (
          <section className="container py-14 md:py-20">
            <div className="grid gap-10 md:grid-cols-[1.4fr_1fr]">
              <Reveal>
                <p className="text-[11px] font-bold uppercase tracking-[.3em]" style={{ color: accent }}>About</p>
                {campaign.description && <p className="mt-4 max-w-2xl whitespace-pre-line text-lg leading-8 text-white/70">{campaign.description}</p>}
              </Reveal>
              <Reveal delay={100}>
                <dl className="space-y-4 rounded-2xl border border-white/10 p-6 text-sm">
                  {co && <div className="flex justify-between gap-4"><dt className="text-white/50">Presented by</dt><dd className="font-semibold">{co.name}</dd></div>}
                  <div className="flex justify-between gap-4"><dt className="text-white/50">Events</dt><dd className="font-semibold">{all.length}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-white/50">Dates</dt><dd className="font-semibold">{shortRange(all)}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-white/50">Pay with</dt><dd className="font-semibold">M-Pesa</dd></div>
                </dl>
              </Reveal>
            </div>
          </section>
        )}

        {/* Events */}
        <section id="shows" className="container scroll-mt-24 pb-16 md:pb-24">
          {upcoming.length > 0 && (
            <>
              <Reveal>
                <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight md:text-5xl">{hasCinema ? "Showtimes" : "The events"}</h2>
                <p className="mt-2 text-white/60">
                  {hasCinema ? "Pick a night, pick your seat. We have caramel popcorn 😉" : "Each one is booked separately. Pick yours and follow it through to payment."}
                </p>
              </Reveal>
              <div className="mt-8 space-y-4">
                {upcoming.map((e, i) => <Reveal key={e.id} delay={(i % 4) * 60}><ShowRow event={e} accent={accent} /></Reveal>)}
              </div>
            </>
          )}
          {all.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/20 px-5 py-10 text-center text-white/60 sm:p-10">
              <p className="font-display text-xl font-bold uppercase text-white">Lights are still warming up.</p>
              <p className="mt-2">Hili is busy cooking up the showtimes. Check back in a bit.</p>
            </div>
          )}
          {past.length > 0 && (
            <div className="mt-14">
              <h2 className="font-display text-xl font-bold uppercase text-white/50">Already happened</h2>
              <div className="mt-4 space-y-4">{past.map((e) => <ShowRow key={e.id} event={e} accent={accent} dim />)}</div>
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
