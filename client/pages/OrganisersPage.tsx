import { Link } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Reveal from "@/components/Reveal";
import Wrap, { Eyebrow } from "@/components/Wrap";
import { BRAND } from "@/config/brand";

const CARDS = [
  { t: "Your own space", d: "Log in and see only your company's campaigns and events. Nobody else's.", bg: "#e3c25b", fg: "#0a0a0b" },
  { t: "Build a campaign", d: "Add events, set prices, upload a banner and publish when you are ready.", bg: "#0fa397", fg: "#0a0a0b" },
  { t: "We are a message away", d: `Stuck? WhatsApp us on ${BRAND.whatsappDisplay} and Hili will sort it.`, bg: "#8a3fa8", fg: "#ffffff" },
];

export default function OrganisersPage() {
  return (
    <Layout>
      <section className="relative isolate overflow-hidden border-b border-border">
        <div className="kj-drift absolute -inset-[20%] -z-10" style={{ background: "radial-gradient(40% 50% at 20% 30%, rgba(255,106,19,.55), transparent 70%), radial-gradient(45% 55% at 80% 70%, rgba(15,163,151,.45), transparent 70%), radial-gradient(40% 40% at 60% 20%, rgba(138,63,168,.35), transparent 70%), #0a0a0b" }} />
        <div className="kj-grain absolute inset-0 -z-10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent to-background" />
        <Wrap className="pb-14 pt-14 sm:pb-20 sm:pt-24">
          <Reveal><Eyebrow className="mb-4">For organisers</Eyebrow></Reveal>
          <Reveal delay={80}>
            <h1 className="font-display text-[clamp(34px,8vw,110px)] font-extrabold uppercase leading-[1.02]">
              Welcome onboard <em className="block not-italic text-primary">Kuja</em>
            </h1>
          </Reveal>
          <Reveal delay={160}>
            <p className="mb-7 mt-5 max-w-[40ch] text-xl text-muted-foreground">Click the button below to log in to your account.</p>
          </Reveal>
          <Reveal delay={220}>
            <div className="flex flex-wrap gap-3">
              <Link to="/admin" className="rounded-[10px] bg-primary px-7 py-4 text-lg font-bold text-primary-foreground transition-transform hover:-translate-y-0.5">Log in to your account &rarr;</Link>
              <Link to="/contact" className="rounded-[10px] border-[1.5px] border-foreground px-6 py-4 font-bold transition-transform hover:-translate-y-0.5">Not on board yet? Talk to us</Link>
            </div>
          </Reveal>
        </Wrap>
      </section>
      <section className="py-[52px] sm:py-[72px]">
        <Wrap>
          <div className="grid gap-4 md:grid-cols-3">
            {CARDS.map((c, i) => (
              <Reveal key={c.t} delay={i * 70}>
                <div className="flex min-h-[200px] flex-col gap-2.5 rounded-[18px] p-6 transition-transform duration-300 hover:-translate-y-1.5" style={{ background: c.bg, color: c.fg }}>
                  <h3 className="font-sans text-xl font-bold normal-case">{c.t}</h3>
                  <p>{c.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>
    </Layout>
  );
}
