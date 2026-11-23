import { Link } from "react-router-dom";
import { HiliEvent, formatEventDate, salesStatus, startingPrice } from "@/lib/events";
import { blockFor, shade } from "@/lib/palette";

const NO_POSTER = "/placeholder-event.jpg";

/** Event card: the poster if there is one, otherwise a bold colour block with the title. */
export default function EventCard({ event }: { event: HiliEvent }) {
  const sales = salesStatus(event);
  const isGate = event.eventType === "gate";
  const hasPoster = Boolean(event.coverImage) && event.coverImage !== NO_POSTER;
  const color = blockFor(event.id || event.slug);
  const tag = event.eventType === "cinema" ? "Cinema" : isGate ? "Pay at gate" : "Event";
  return (
    <Link
      to={`/events/${event.slug}`}
      className="group block overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1.5 hover:border-foreground/35"
    >
      <div
        className="relative flex aspect-[4/3] items-end overflow-hidden p-4"
        style={hasPoster ? undefined : { background: `linear-gradient(140deg, ${color}, ${shade(color)})` }}
      >
        {hasPoster ? (
          <img src={event.coverImage} alt={event.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <span className="block origin-bottom-left font-display text-[clamp(26px,8vw,40px)] font-extrabold uppercase leading-[.95] text-black/80 transition-transform duration-500 [overflow-wrap:anywhere] group-hover:translate-x-1 group-hover:scale-105 sm:text-4xl">
            {event.title}
          </span>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-bold text-white">{tag}</span>
        {event.date && <span className="absolute right-3 top-3 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-black">{formatEventDate(event.date)}</span>}
      </div>
      <div className="p-4">
        <h3 className="line-clamp-1 font-display text-[15px] font-extrabold uppercase leading-tight">{event.title}</h3>
        {(event.venue || event.city) && (
          <p className="mt-2 line-clamp-1 text-sm text-muted-foreground">{[event.venue, event.city].filter(Boolean).join(", ")}</p>
        )}
        <div className="mt-2 flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <span className="line-clamp-1">{event.organizer.name}</span>
          <b className="shrink-0 text-foreground">
            {isGate ? event.gatePriceText || "At the gate" : sales.canBuy ? `From ${startingPrice(event)}` : sales.label}
          </b>
        </div>
      </div>
    </Link>
  );
}
