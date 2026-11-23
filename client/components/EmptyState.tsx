import { useMemo, type ReactNode } from "react";
import { Clapperboard, Palette, PartyPopper, Sparkles } from "lucide-react";

type Kind = "events" | "movies" | "campaigns" | "creatives";

// A few lines per page, one picked each visit, so an empty page still has some personality.
const LINES: Record<Kind, { title: string; body: string }[]> = {
  events: [
    { title: "No events right now.", body: "Hili is busy cooking up something. Come back soon." },
    { title: "The calendar is quiet… for now.", body: "Something good is in the oven. Check back in a bit." },
    { title: "Nothing on yet.", body: "We're planning the next one. You'll want to be here for it." },
  ],
  movies: [
    { title: "No movies showing right now.", body: "Hili is busy cooking up something. Caramel popcorn is on standby. 🍿" },
    { title: "The screen is taking a nap.", body: "We're picking something good. Come back soon." },
  ],
  campaigns: [
    { title: "No campaigns on right now.", body: "Hili is busy cooking up something big. Stay close." },
  ],
  creatives: [
    { title: "Our creatives are getting ready.", body: "Photos and names land here soon." },
  ],
};

const ICON: Record<Kind, typeof Sparkles> = { events: PartyPopper, movies: Clapperboard, campaigns: Sparkles, creatives: Palette };

/** Friendly "nothing here yet" box. Mobile first: it fits a small screen and grows from there. */
export default function EmptyState({ kind, dark = false, children }: { kind: Kind; dark?: boolean; children?: ReactNode }) {
  const pick = useMemo(() => LINES[kind][Math.floor(Math.random() * LINES[kind].length)], [kind]);
  const Icon = ICON[kind];
  return (
    <div className={`mt-8 rounded-2xl border border-dashed px-5 py-10 text-center sm:mt-10 sm:p-12 ${dark ? "border-white/20" : "border-border"}`}>
      <Icon className={`mx-auto h-8 w-8 ${dark ? "text-white/50" : "text-primary"}`} />
      <p className="mt-4 font-display text-xl font-semibold sm:text-2xl">{pick.title}</p>
      <p className={`mx-auto mt-2 max-w-sm text-sm ${dark ? "text-white/60" : "text-muted-foreground"}`}>{pick.body}</p>
      {children}
    </div>
  );
}
