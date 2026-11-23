import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { Campaign } from "@/lib/campaigns";
import { shade } from "@/lib/palette";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function shortDate(d: string): string {
  const [, m, day] = d.split("-").map(Number);
  return m && day ? `${day} ${MONTHS[m - 1]}` : "";
}

/** A campaign as a big banner: photo (or colour), who runs it, how many events. */
export default function CampaignCard({ campaign: c, tall = false }: { campaign: Campaign; tall?: boolean }) {
  const dates = c.events.map((e) => e.date).filter(Boolean).sort();
  const finished = Boolean(c.finishedAt);
  const img = c.bannerUrl || c.posterPath;
  return (
    <Link
      to={`/campaign/${c.slug}`}
      className={`group relative isolate flex flex-col justify-between overflow-hidden rounded-[20px] p-5 text-white transition-transform duration-300 hover:-translate-y-1.5 ${tall ? "min-h-[360px] sm:min-h-[420px]" : "min-h-[280px]"} ${finished ? "opacity-70" : ""}`}
    >
      <div
        className="absolute inset-0 -z-20 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
        style={img ? { backgroundImage: `url(${img})` } : { background: `linear-gradient(140deg, ${c.accent}, ${shade(c.accent, 0.6)})` }}
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />

      <div className="flex items-start justify-between gap-3">
        {c.company ? (
          <span className="inline-flex w-fit items-center gap-2.5 rounded-full bg-black/55 py-1.5 pl-1.5 pr-3.5 text-sm font-bold backdrop-blur">
            {c.company.logoUrl ? (
              <img src={c.company.logoUrl} alt="" className="h-[30px] w-[30px] rounded-full object-cover" />
            ) : (
              <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full text-sm font-extrabold text-black" style={{ background: c.accent }}>{c.company.name.charAt(0)}</span>
            )}
            {c.company.name}
          </span>
        ) : <span />}
        {finished && <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-black">Finished</span>}
      </div>

      <div>
        <h3 className={`font-display font-extrabold uppercase leading-[1.02] ${tall ? "text-[clamp(28px,6vw,52px)]" : "text-[clamp(22px,5vw,34px)]"}`}>{c.name}</h3>
        {tall && c.shortDescription && <p className="mt-3 max-w-md text-white/80">{c.shortDescription}</p>}
        <div className="mt-3 flex items-center gap-3.5 text-sm text-white/85">
          <span>{c.events.length} event{c.events.length === 1 ? "" : "s"}</span>
          {dates[0] && <span>{finished ? "ran" : "from"} {shortDate(dates[0])}</span>}
          <span className="ml-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition-transform group-hover:translate-x-1.5">
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
