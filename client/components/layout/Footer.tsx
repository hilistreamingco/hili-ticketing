import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, ArrowUpRight, MessageCircle } from "lucide-react";
import { BRAND } from "@/config/brand";

const WORDS = [
  { w: "Hili", c: "this one" },
  { w: "Creatives", c: "that's you" },
  { w: "Mawazo", c: "ideas" },
  { w: "Sherehe", c: "celebration" },
  { w: "Kuja", c: "come through" },
];

const PAGES = [
  { to: "/", label: "Home" },
  { to: "/events", label: "Events" },
  { to: "/movies", label: "Movies" },
  { to: "/creatives", label: "Creatives" },
  { to: "/campaigns", label: "Campaigns" },
  { to: "/contact", label: "Contact" },
];

function RotatingWord() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => (n + 1) % WORDS.length), 2600);
    return () => window.clearInterval(t);
  }, []);
  return (
    <div className="text-center" aria-hidden="true">
      <span key={i} className="kj-swap block whitespace-nowrap font-display text-[clamp(30px,5.2vw,64px)] font-extrabold uppercase leading-none text-primary">{WORDS[i].w}</span>
      <small className="mt-3 block text-xs uppercase tracking-[.2em] text-muted-foreground">{WORDS[i].c}</small>
    </div>
  );
}

const linkCls = "kj-cond block text-[clamp(26px,3vw,38px)] uppercase leading-[1.08] transition-all hover:translate-x-1 hover:text-primary";

export default function Footer() {
  const marquee = WORDS.map((x) => [
    <span key={x.w} className="kj-outline whitespace-nowrap font-display text-[clamp(28px,5vw,64px)] font-extrabold uppercase leading-[1.1]">{x.w}</span>,
    <span key={`${x.w}-d`} className="whitespace-nowrap font-display text-[clamp(28px,5vw,64px)] font-extrabold leading-[1.1] text-primary">&#10042;</span>,
  ]);

  const socials: { label: string; href: string }[] = [
    { label: "Instagram", href: BRAND.instagramUrl },
    { label: "WhatsApp", href: `https://wa.me/${BRAND.whatsappNumber}` },
    { label: "Email", href: `mailto:${BRAND.contactEmail}` },
  ];

  return (
    <>
      {/* Colour fade into the orange footer, on every page */}
      <div aria-hidden="true" className="h-24 bg-gradient-to-b from-background via-[#3a1a0a] to-primary sm:h-32" />
      <footer className="bg-primary px-3.5 pt-3.5">
        <div className="relative overflow-hidden rounded-t-[28px] bg-[#171a14] px-5 pt-12 sm:px-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-50"
            style={{ background: "repeating-radial-gradient(circle at 18% 130%, transparent 0 38px, rgba(255,255,255,.05) 39px 40px)" }}
          />
          <div className="relative mx-auto grid max-w-[1180px] items-start gap-8 md:grid-cols-[1fr_1.4fr_1fr]">
            <div className="order-2 text-center md:order-none md:text-left">
              <div className="mb-3.5 text-[11px] uppercase tracking-[.18em] text-muted-foreground">Pages</div>
              {PAGES.map((p) => <Link key={p.to} to={p.to} className={linkCls}>{p.label}</Link>)}
            </div>
            <div className="order-1 md:order-none"><RotatingWord /></div>
            <div className="order-3 text-center md:order-none md:text-right">
              <div className="mb-3.5 text-[11px] uppercase tracking-[.18em] text-muted-foreground">Follow on</div>
              {socials.map((s) => <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className={`${linkCls} md:hover:-translate-x-1`}>{s.label}</a>)}
            </div>
          </div>

          <div aria-hidden="true" className="relative mx-auto mt-12 max-w-[1180px] overflow-hidden border-y border-border py-3.5">
            <div className="kj-marq flex w-max items-center gap-7">
              {[0, 1, 2, 3].map((k) => <span key={k} className="flex items-center gap-7">{marquee}</span>)}
            </div>
          </div>

          <div className="relative flex justify-center pb-10 pt-9">
            <Link to="/contact" className="inline-flex items-center gap-2 rounded-[10px] bg-primary px-5 py-3 font-bold text-primary-foreground transition-transform hover:-translate-y-0.5">
              Contact us <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
        <div className="mx-auto flex max-w-none flex-wrap justify-between gap-3 px-5 py-3.5 text-sm font-bold text-primary-foreground">
          <span>&copy; {new Date().getFullYear()} {BRAND.name}. All rights reserved</span>
          <span className="flex gap-4">
            <Link to="/privacy">Privacy policy</Link>
            <Link to="/terms">Terms</Link>
          </span>
        </div>
      </footer>

      <div className="fixed bottom-4 right-4 z-30 flex flex-col gap-2.5">
        <a
          href={`https://wa.me/${BRAND.whatsappNumber}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat on WhatsApp"
          className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#25c36b] text-[#04210f] shadow-xl"
        >
          <MessageCircle className="h-6 w-6" />
        </a>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-white text-black shadow-xl"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      </div>
    </>
  );
}
