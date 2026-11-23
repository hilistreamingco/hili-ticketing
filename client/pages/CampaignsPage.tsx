import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import Layout from "@/components/layout/Layout";
import CampaignCard from "@/components/CampaignCard";
import EmptyState from "@/components/EmptyState";
import Reveal from "@/components/Reveal";
import Wrap, { Eyebrow } from "@/components/Wrap";
import { getCampaigns, getPastCampaigns, type Campaign } from "@/lib/campaigns";

/** Every running campaign, the newest as a big feature, and a shelf of finished ones. */
export default function CampaignsPage() {
  const [live, setLive] = useState<Campaign[] | null>(null);
  const [past, setPast] = useState<Campaign[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.all([getCampaigns(), getPastCampaigns(6).catch(() => [] as Campaign[])])
      .then(([a, b]) => { if (active) { setLive(a); setPast(b); } })
      .catch((e) => { if (active) { setLive([]); setErr(e instanceof Error ? e.message : "Could not load campaigns"); } });
    return () => { active = false; };
  }, []);

  const [first, ...rest] = live ?? [];

  return (
    <Layout>
      <section className="relative isolate overflow-hidden border-b border-border">
        <div className="absolute inset-0 -z-10" style={{ background: "radial-gradient(40% 60% at 15% 20%, rgba(255,106,19,.4), transparent 70%), radial-gradient(45% 55% at 90% 80%, rgba(138,63,168,.35), transparent 70%), #0a0a0b" }} />
        <div className="kj-grain absolute inset-0 -z-10" />
        <Wrap className="pb-10 pt-12 sm:pb-14 sm:pt-[72px]">
          <Reveal><Eyebrow>Campaigns</Eyebrow></Reveal>
          <Reveal delay={80}>
            <h1 className="mt-3 max-w-[14ch] font-display text-[clamp(34px,8vw,110px)] font-extrabold uppercase leading-[1.02]">Big plans, one page.</h1>
          </Reveal>
          <Reveal delay={160}>
            <p className="mt-5 max-w-[48ch] text-lg text-muted-foreground">Every campaign is a company's own run of events: a film week, a festival, a series. Pick one and see everything that's in it.</p>
          </Reveal>
        </Wrap>
      </section>

      <section className="py-[52px] sm:py-[72px]">
        <Wrap>
          {live === null ? (
            <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-foreground/40" /></div>
          ) : err ? (
            <p className="rounded-xl bg-red-500/10 p-4 text-sm text-red-300">Could not load campaigns right now ({err}). Please refresh, or WhatsApp us.</p>
          ) : live.length === 0 ? (
            <EmptyState kind="campaigns" />
          ) : (
            <>
              <h2 className="mb-6 font-display text-[clamp(24px,3.6vw,40px)] font-extrabold uppercase leading-[1.02]">On now</h2>
              {first && <Reveal><CampaignCard campaign={first} tall /></Reveal>}
              {rest.length > 0 && (
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  {rest.map((c, i) => <Reveal key={c.id} delay={(i % 2) * 70}><CampaignCard campaign={c} /></Reveal>)}
                </div>
              )}
            </>
          )}

          {past.length > 0 && (
            <div className="mt-16">
              <h2 className="mb-6 font-display text-[clamp(20px,3vw,32px)] font-extrabold uppercase leading-[1.02] text-muted-foreground">Past campaigns</h2>
              <div className="grid gap-5 md:grid-cols-3">
                {past.map((c) => <CampaignCard key={c.id} campaign={c} />)}
              </div>
            </div>
          )}
        </Wrap>
      </section>
    </Layout>
  );
}
