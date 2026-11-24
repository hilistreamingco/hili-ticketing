import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, Clock, Loader2, MapPin, Smartphone, Ticket, Armchair } from "lucide-react";
import PlaceholderPage from "@/components/PlaceholderPage";
import Reveal from "@/components/Reveal";
import { BRAND } from "@/config/brand";
import { formatEventTime, salesStatus, startingPrice, type HiliEvent } from "@/lib/events";
import { getCampaignBySlug, type Campaign } from "@/lib/campaigns";
import { shade } from "@/lib/palette";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dateParts(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  return { day, month: MONTHS[m - 1], weekday: DAYS[dt.getUTCDay()] };
}

function rangeLabel(events: HiliEvent[]) {
  const dated = events.filter((e) => e.date).map((e) => e.date as string).sort();
  if (!dated.length) return "Dates to come";
  const a = dateParts(dated[0]);
  const b = dateParts(dated[dated.length - 1]);
  return dated[0] === dated[dated.length - 1] ? `${a.day} ${a.month}` : `${a.day} ${a.month} to ${b.day} ${b.month}`;
}

/** Black or white text, whichever reads better on the accent colour. */
function inkOn(hex: string) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#0a0a0b";
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.55 ? "#0a0a0b" : "#ffffff";
}

const isPremiere = (e: HiliEvent) => /premiere?/i.test(e.title);

/** Cinema-style perforated strip, used as a divider. */
function FilmStrip({ accent }: { accent: string }) {
  return (
    <div
      aria-hidden="true"
      className="h-3 w-full opacity-70"
      style={{ backgroundImage: `repeating-linear-gradient(90deg, ${accent} 0 14px, transparent 14px 24px)`, maskImage: "linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)" }}
    />
  );
}

/** One showtime, drawn as a ticket with a tear-off stub. */
function TicketCard({ event, accent, ink, dim }: { event: HiliEvent; accent: string; ink: string; dim?: boolean }) {
  const sales = salesStatus(event);
  const isGate = event.eventType === "gate";
  const p = event.date ? dateParts(event.date) : null;
  const price = isGate ? event.gatePriceText || "Pay at the gate" : sales.canBuy ? `From ${startingPrice(event)}` : sales.label;
  const premiere = isPremiere(event);
  return (
    <Link
      to={`/events/${event.slug}`}
      className={`group relative flex overflow-hidden rounded-[20px] border border-white/10 bg-white/[.05] transition-all duration-300 hover:-translate-y-1 hover:border-white/30 ${dim ? "opacity-55" : ""}`}
    >
      {/* Poster */}
      <div className="relative w-[34%] max-w-[170px] shrink-0 sm:w-[28%]" style={{ background: `linear-gradient(160deg, ${accent}, ${shade(accent, 0.6)})` }}>
        {event.coverImage ? (
          <img src={event.coverImage} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        ) : null}
        <div className="invisible aspect-[3/4]" />
      </div>
      {/* Details */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {premiere && <span className="rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest" style={{ background: accent, color: ink }}>Premiere</span>}
            {p && <span className="text-[11px] font-bold uppercase tracking-[.18em] text-white/55">{p.weekday} {p.day} {p.month}</span>}
          </div>
          <h3 className="mt-2 break-words font-display text-lg font-extrabold uppercase leading-tight sm:text-2xl">{event.title}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/60">
            {event.startTime && <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{formatEventTime(event.startTime)}</span>}
            {event.venue && <span className="inline-flex min-w-0 items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{event.venue}</span></span>}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-dashed border-white/20 pt-3">
          <span className="text-sm font-semibold">{price}</span>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-transform group-hover:translate-x-0.5" style={{ background: accent, color: ink }}>
            {sales.canBuy || isGate ? "Get seats" : "Details"} <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
      {/* Ticket notches */}
      <span aria-hidden="true" className="absolute left-[34%] top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0a0a0b] sm:left-[28%]" />
      <span aria-hidden="true" className="absolute bottom-0 left-[34%] h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#0a0a0b] sm:left-[28%]" />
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
      if (active) { setCampaign(c); setLoading(false); }
    });
    return () => { active = false; };
  }, [slug]);

  const today = new Date().toISOString().slice(0, 10);
  const all = useMemo(
    () => (campaign?.events ?? []).filter(Boolean).sort((a, b) => ((a.date ?? "") + (a.startTime ?? "")).localeCompare((b.date ?? "") + (b.startTime ?? ""))),
    [campaign],
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0b]">
        <Loader2 className="h-8 w-8 animate-spin text-white/60" />
      </div>
    );
  }
  if (!campaign) {
    return <PlaceholderPage title="Campaign not found" description="This campaign may have ended or been removed." />;
  }

  const accent = campaign.accent || "#e3c25b";
  const ink = inkOn(accent);
  const finished = Boolean(campaign.finishedAt);
  const upcoming = finished ? [] : all.filter((e) => !e.date || e.date >= today);
  const past = finished ? all : all.filter((e) => e.date && e.date < today);
  const co = campaign.company;
  const hasCinema = all.some((e) => e.eventType === "cinema");

  // Group the showtimes by day, for the day strip and the timeline.
  const days: { date: string; events: HiliEvent[] }[] = [];
  for (const e of upcoming) {
    const key = e.date || "soon";
    const last = days[days.length - 1];
    if (last && last.date === key) last.events.push(e);
    else days.push({ date: key, events: [e] });
  }
  const titles = Array.from(new Set(all.map((e) => e.title.replace(/\s*[:\-–]?\s*premiere?$/i, "").trim()))).slice(0, 8);
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="min-h-screen bg-[#0a0a0b] pb-24 text-[#f4f4f2] sm:pb-0" style={{ colorScheme: "dark" }}>
      {/* Company bar: you are in their space */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0a0a0b]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-3 px-4">
          <Link to="/campaigns" aria-label="Back" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 hover:bg-white/10">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="flex min-w-0 items-center gap-2.5">
            {co?.logoUrl ? (
              <img src={co.logoUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
            ) : co ? (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-extrabold" style={{ background: accent, color: ink }}>{co.name.charAt(0)}</span>
            ) : null}
            <span className="truncate font-display text-sm font-extrabold uppercase tracking-tight sm:text-base">{co?.name ?? campaign.name}</span>
          </div>
          {upcoming.length > 0 ? (
            <button onClick={() => goTo("shows")} className="shrink-0 rounded-full px-4 py-2 text-sm font-bold" style={{ background: accent, color: ink }}>
              Tickets
            </button>
          ) : <span className="w-10 shrink-0" />}
        </div>
      </header>

      {/* Hero */}
      <section className="relative isolate flex min-h-[78svh] flex-col justify-end overflow-hidden sm:min-h-[84vh]">
        {campaign.bannerVideoUrl ? (
          <video className="absolute inset-0 -z-20 h-full w-full object-cover" src={campaign.bannerVideoUrl} autoPlay muted loop playsInline />
        ) : campaign.bannerUrl ? (
          <img className="absolute inset-0 -z-20 h-full w-full object-cover" src={campaign.bannerUrl} alt="" />
        ) : (
          <div className="absolute inset-0 -z-20" style={{ background: `radial-gradient(70% 60% at 20% 15%, ${accent}, transparent 70%), radial-gradient(60% 60% at 95% 85%, ${shade(accent, 0.3)}, transparent 70%), #0a0a0b` }} />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/45 via-black/35 to-[#0a0a0b]" />
        <div className="kj-grain absolute inset-0 -z-10" />

        <div className="mx-auto w-full max-w-[1180px] px-4 pb-10 pt-16 sm:pb-16">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/40 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[.22em] backdrop-blur">
              <span className="h-2 w-2 rounded-full" style={{ background: accent }} />
              {finished ? "That's a wrap" : hasCinema ? "Now showing" : "Happening now"}
            </span>
          </Reveal>
          <Reveal delay={80}>
            <h1 className="mt-5 max-w-[16ch] break-words font-display text-[clamp(40px,12vw,128px)] font-extrabold uppercase leading-[.95] tracking-tight">{campaign.name}</h1>
          </Reveal>
          {campaign.shortDescription && (
            <Reveal delay={150}><p className="mt-5 max-w-[46ch] text-lg text-white/85 sm:text-xl">{campaign.shortDescription}</p></Reveal>
          )}
          <Reveal delay={210}>
            <div className="mt-6 flex flex-wrap gap-2.5 text-sm font-semibold">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 backdrop-blur"><CalendarDays className="h-4 w-4" />{rangeLabel(all)}</span>
              {all[0]?.venue && <span className="inline-flex min-w-0 items-center gap-2 rounded-full bg-white/10 px-4 py-2 backdrop-blur"><MapPin className="h-4 w-4 shrink-0" /><span className="truncate">{all[0].venue}</span></span>}
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 backdrop-blur"><Ticket className="h-4 w-4" />{all.length} {all.length === 1 ? "show" : "shows"}</span>
            </div>
          </Reveal>
          {finished ? (
            <Reveal delay={260}>
              <p className="mt-7 inline-block rounded-xl border border-white/25 bg-black/50 px-5 py-3 text-sm font-semibold backdrop-blur">Thank you for coming. Tickets for this one are closed. 🎬</p>
            </Reveal>
          ) : upcoming.length > 0 ? (
            <Reveal delay={260}>
              <button onClick={() => goTo("shows")} className="mt-7 inline-flex h-14 items-center gap-2 rounded-xl px-7 text-base font-bold transition-transform hover:-translate-y-0.5" style={{ background: accent, color: ink }}>
                {hasCinema ? "Pick your showtime" : "See the events"} <ArrowRight className="h-5 w-5" />
              </button>
            </Reveal>
          ) : null}
        </div>
      </section>

      {/* Scrolling title band */}
      {titles.length > 0 && (
        <div aria-hidden="true" className="overflow-hidden border-y border-white/10 py-3" style={{ background: accent, color: ink }}>
          <div className="kj-marq flex w-max items-center gap-8 font-display text-lg font-extrabold uppercase sm:text-2xl">
            {[0, 1, 2, 3].map((k) => (
              <span key={k} className="flex items-center gap-8">
                {titles.map((t) => <span key={t + k} className="flex items-center gap-8 whitespace-nowrap">{t}<span>●</span></span>)}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Schedule */}
      <section id="shows" className="mx-auto w-full max-w-[1180px] scroll-mt-20 px-4 py-14 sm:py-20">
        {upcoming.length > 0 && (
          <>
            <Reveal>
              <p className="text-[11px] font-bold uppercase tracking-[.3em]" style={{ color: accent }}>{hasCinema ? "The schedule" : "The line-up"}</p>
              <h2 className="mt-2 font-display text-[clamp(28px,6vw,60px)] font-extrabold uppercase leading-[1.02]">{hasCinema ? "Pick your night" : "Pick your event"}</h2>
              <p className="mt-3 max-w-[48ch] text-white/60">{hasCinema ? "Choose a day, choose your seat, and we will keep it for you while you pay." : "Each one is booked separately. Pick yours and follow it through to payment."}</p>
            </Reveal>

            {days.length > 1 && (
              <div className="-mx-4 mt-7 flex gap-2.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {days.map((d) => {
                  const p = d.date !== "soon" ? dateParts(d.date) : null;
                  return (
                    <button key={d.date} onClick={() => goTo(`day-${d.date}`)} className="flex w-[68px] shrink-0 flex-col items-center rounded-2xl border border-white/15 bg-white/[.05] py-2.5 transition-colors hover:border-white/40">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/55">{p?.weekday ?? "Soon"}</span>
                      <span className="font-display text-2xl font-extrabold leading-none">{p?.day ?? "·"}</span>
                      <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: accent }}>{p?.month ?? ""}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-8 space-y-9">
              {days.map((d) => {
                const p = d.date !== "soon" ? dateParts(d.date) : null;
                return (
                  <div key={d.date} id={`day-${d.date}`} className="scroll-mt-24">
                    <p className="mb-3 font-display text-sm font-extrabold uppercase tracking-[.18em] text-white/70">
                      {p ? `${p.weekday} · ${p.day} ${p.month}` : "Date to be announced"}
                    </p>
                    <div className="grid gap-4 md:grid-cols-2">
                      {d.events.map((e, i) => <Reveal key={e.id} delay={(i % 2) * 70}><TicketCard event={e} accent={accent} ink={ink} /></Reveal>)}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {all.length === 0 && (
          <div className="rounded-2xl border border-dashed border-white/20 px-5 py-10 text-center text-white/60 sm:p-10">
            <p className="font-display text-xl font-bold uppercase text-white">Lights are still warming up.</p>
            <p className="mt-2">The showtimes are being set up. Check back in a bit.</p>
          </div>
        )}

        {past.length > 0 && (
          <div className="mt-16">
            <h2 className="font-display text-xl font-extrabold uppercase text-white/50">Already happened</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">{past.map((e) => <TicketCard key={e.id} event={e} accent={accent} ink={ink} dim />)}</div>
          </div>
        )}
      </section>

      <FilmStrip accent={accent} />

      {/* About + good to know */}
      {(campaign.description || all.length > 0) && (
        <section className="mx-auto w-full max-w-[1180px] px-4 py-14 sm:py-20">
          <div className="grid gap-8 md:grid-cols-[1.4fr_1fr] md:gap-12">
            <Reveal>
              <p className="text-[11px] font-bold uppercase tracking-[.3em]" style={{ color: accent }}>About</p>
              <h2 className="mt-2 font-display text-[clamp(26px,5vw,48px)] font-extrabold uppercase leading-[1.02]">{campaign.name}</h2>
              {campaign.description && <p className="mt-5 max-w-2xl whitespace-pre-line text-lg leading-8 text-white/70">{campaign.description}</p>}
            </Reveal>
            <Reveal delay={100}>
              <ul className="space-y-3">
                {[
                  { icon: Armchair, t: hasCinema ? "Pick your exact seat" : "Simple booking", d: hasCinema ? "Taken seats cannot be clicked, so there are no surprises." : "Choose, pay, done." },
                  { icon: Smartphone, t: "Pay with M-Pesa", d: "Quick on your phone. Your tickets arrive by email." },
                  { icon: Ticket, t: "Show your QR at the door", d: "One scan and you are in." },
                ].map(({ icon: Icon, t, d }) => (
                  <li key={t} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[.04] p-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: accent, color: ink }}><Icon className="h-5 w-5" /></span>
                    <span><span className="block font-bold">{t}</span><span className="text-sm text-white/60">{d}</span></span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>
      )}

      {/* Company footer */}
      <footer className="border-t border-white/10 px-4 py-10 text-center">
        {co && <p className="font-display text-lg font-extrabold uppercase">{co.name}</p>}
        <p className="mt-2 text-sm text-white/55">Tickets by <Link to="/" className="font-semibold text-white underline underline-offset-2">{BRAND.name}</Link></p>
        <p className="mt-4 flex justify-center gap-5 text-xs text-white/45">
          <Link to="/terms" className="hover:text-white">Terms</Link>
          <Link to="/privacy" className="hover:text-white">Privacy</Link>
          <Link to="/campaigns" className="hover:text-white">All campaigns</Link>
        </p>
      </footer>

      {/* Mobile ticket bar */}
      {upcoming.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0a0a0b]/92 p-3 backdrop-blur-xl sm:hidden">
          <button onClick={() => goTo("shows")} className="flex h-12 w-full items-center justify-between rounded-xl px-5 text-base font-bold" style={{ background: accent, color: ink }}>
            <span>{hasCinema ? "Pick your showtime" : "Get tickets"}</span>
            <span className="text-sm opacity-80">{rangeLabel(all)}</span>
          </button>
        </div>
      )}
    </div>
  );
}
