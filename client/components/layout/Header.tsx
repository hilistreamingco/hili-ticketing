import { Link, NavLink } from "react-router-dom";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { BRAND } from "@/config/brand";

const LINKS = [
  { to: "/events", label: "Events" },
  { to: "/movies", label: "Movies" },
  { to: "/creatives", label: "Creatives" },
  { to: "/contact", label: "Contact" },
];

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className={`flex h-9 w-9 items-center justify-center rounded-xl font-display text-base font-bold ${light ? "bg-background text-foreground" : "bg-foreground text-background"}`}>
        {BRAND.name.charAt(0).toUpperCase()}
      </span>
      <span className="font-display text-lg font-bold tracking-tight">{BRAND.name}</span>
    </span>
  );
}

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-foreground/10 bg-background/90 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between gap-6">
        <Link to="/" aria-label={`${BRAND.name} home`}><Wordmark /></Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-sm font-medium transition-colors ${isActive ? "bg-foreground text-background" : "text-foreground/70 hover:bg-foreground/5 hover:text-foreground"}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <nav className="mt-10 flex flex-col gap-1" aria-label="Main">
              {LINKS.map((l) => (
                <SheetClose asChild key={l.to}>
                  <Link to={l.to} className="rounded-xl px-4 py-3 font-display text-lg font-semibold hover:bg-foreground/5">{l.label}</Link>
                </SheetClose>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
