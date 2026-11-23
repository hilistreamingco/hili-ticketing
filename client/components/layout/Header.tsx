import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { BRAND } from "@/config/brand";

export const NAV_LINKS = [
  { to: "/events", label: "Events" },
  { to: "/movies", label: "Movies" },
  { to: "/creatives", label: "Creatives" },
  { to: "/campaigns", label: "Campaigns" },
  { to: "/contact", label: "Contact" },
];

export function Wordmark() {
  return (
    <span className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
      <img src="/favicon.svg" alt="Hili" className="h-[38px] w-[38px] rounded-[9px] object-cover" />
      <span className="whitespace-nowrap font-display text-[15px] font-extrabold uppercase tracking-tight sm:text-xl">{BRAND.name}</span>
    </span>
  );
}

const outlineBtn =
  "inline-flex items-center justify-center rounded-[10px] border-[1.5px] border-foreground px-3.5 py-2 text-sm font-bold transition-transform hover:-translate-y-0.5 active:scale-[.98]";

export default function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[68px] w-full max-w-[1180px] items-center justify-between gap-4 px-4">
        <Link to="/" aria-label={`${BRAND.name} home`}><Wordmark /></Link>

        <nav className="hidden items-center gap-1.5 lg:flex" aria-label="Main">
          {NAV_LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors ${isActive ? "bg-foreground/10 text-foreground" : "text-muted-foreground hover:bg-foreground/[.07] hover:text-foreground"}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link to="/organisers" className={`${outlineBtn} hidden whitespace-nowrap xl:inline-flex`}>Organisers</Link>
          <Link to="/contact" className={`${outlineBtn} hidden whitespace-nowrap lg:inline-flex`}>Contact us</Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-border lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {open && createPortal(
        <div className="fixed inset-0 z-[80] flex flex-col gap-2 overflow-y-auto bg-background px-6 pb-8 pt-6">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="flex h-11 w-11 items-center justify-center self-end rounded-full border border-border"
          >
            <X className="h-5 w-5" />
          </button>
          <Link to="/" className="py-2 font-display text-3xl font-extrabold uppercase">Home</Link>
          {NAV_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="py-2 font-display text-3xl font-extrabold uppercase">{l.label}</Link>
          ))}
          <div className="mt-6 grid gap-3">
            <Link to="/organisers" className="inline-flex h-12 items-center justify-center rounded-[12px] border-[1.5px] border-foreground text-base font-bold">Organisers</Link>
            <Link to="/contact" className="inline-flex h-12 items-center justify-center rounded-[12px] bg-primary text-base font-bold text-primary-foreground">Contact us</Link>
          </div>
        </div>,
        document.body
      )}
    </header>
  );
}
