import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "@/components/EmptyState";
import Layout from "@/components/layout/Layout";
import { BRAND } from "@/config/brand";
import Reveal from "@/components/Reveal";
import EventCard from "@/components/EventCard";
import { formatPrice, getEvents, isPastEvent, showsOnMovies, sortEvents, type HiliEvent } from "@/lib/events";
import { currentPrice, getMovies, getShowtimes, lookFor, runtimeText, type Movie } from "@/lib/movies";

export default function MoviesPage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [from, setFrom] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [filmEvents, setFilmEvents] = useState<HiliEvent[]>([]);

  useEffect(() => {
    let live = true;
    (async () => {
      const [m, shows, all] = await Promise.all([getMovies(), getShowtimes(), getEvents()]);
      if (!live) return;
      setFilmEvents(sortEvents(all.filter(showsOnMovies)).filter((e) => !isPastEvent(e)));
      const prices: Record<string, number> = {};
      for (const s of shows) {
        const p = currentPrice(s);
        if (s.movieId && p !== null) prices[s.movieId] = Math.min(prices[s.movieId] ?? p, p);
      }
      // Only movies with a showtime coming up are "now showing".
      setMovies(m.filter((x) => prices[x.id] !== undefined));
      setFrom(prices);
      setLoading(false);
    })();
    return () => { live = false; };
  }, []);

  return (
    <Layout>
      <div className="bg-[#0b0b0b] text-white">
        <div className="container py-14 md:py-20">
          <p className="text-[10px] font-semibold uppercase tracking-[.3em] text-white/50">{BRAND.cinemaName}</p>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-6xl">Now showing.</h1>
          <p className="mt-3 max-w-md text-white/60">Pick a film, pick a seat, pay with M-Pesa. Three steps, no queue.</p>

          {loading ? (
            <p className="mt-12 text-white/50">Rolling the trailers…</p>
          ) : movies.length === 0 && filmEvents.length === 0 ? (
            <EmptyState kind="movies" dark />
          ) : (
            <>
            {filmEvents.length > 0 && (
              <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filmEvents.map((e) => <EventCard key={e.id} event={e} />)}
              </div>
            )}
            <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {movies.map((m, i) => {
                const look = lookFor(m);
                return (
                  <Reveal key={m.id} delay={(i % 4) * 70}>
                    <Link to={`/movies/${m.slug}`} className="group block">
                      <div className="overflow-hidden rounded-xl ring-1 ring-white/10 transition-all duration-300 group-hover:-translate-y-1 group-hover:ring-2"
                        style={{ ["--ring" as string]: look.accent }}>
                        <img src={m.poster} alt={`${m.title} poster`} loading="lazy" className="aspect-[2/3] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      </div>
                      <p className="mt-3 font-display text-lg font-semibold leading-tight">{m.title}</p>
                      <p className="mt-1 text-xs text-white/55">
                        {[m.rating, runtimeText(m.runtimeMin)].filter(Boolean).join(" · ")}
                      </p>
                      {from[m.id] !== undefined && <p className="mt-1 text-sm" style={{ color: look.accent }}>from {formatPrice(from[m.id])}</p>}
                    </Link>
                  </Reveal>
                );
              })}
            </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
