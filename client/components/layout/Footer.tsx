import { Link } from "react-router-dom";
import { AtSign, Mail, MessageCircle } from "lucide-react";
import { BRAND } from "@/config/brand";
import { Wordmark } from "./Header";

export default function Footer() {
  const wa = `https://wa.me/${BRAND.whatsappNumber}?text=${encodeURIComponent(`Hi ${BRAND.name}! I have a question.`)}`;
  return (
    <footer className="border-t border-foreground/10 bg-foreground text-background">
      <div className="container grid gap-10 py-14 md:grid-cols-3">
        <div>
          <Link to="/" aria-label={`${BRAND.name} home`}><Wordmark light /></Link>
          <p className="mt-4 max-w-xs text-sm leading-6 text-background/60">{BRAND.tagline}</p>
        </div>

        <div className="grid grid-cols-2 gap-8 text-sm">
          <div>
            <p className="font-semibold">Browse</p>
            <div className="mt-4 flex flex-col gap-3 text-background/60">
              <Link to="/events" className="hover:text-background">Events</Link>
              <Link to="/movies" className="hover:text-background">Movies</Link>
              <Link to="/creatives" className="hover:text-background">Creatives</Link>
              <Link to="/contact" className="hover:text-background">Contact</Link>
            </div>
          </div>
          <div>
            <p className="font-semibold">Help</p>
            <div className="mt-4 flex flex-col gap-3 text-background/60">
              <a href={`mailto:${BRAND.contactEmail}`} className="flex items-center gap-2 hover:text-background"><Mail className="h-4 w-4" /> Email</a>
              <a href={wa} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-background"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
              <a href={BRAND.instagramUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-background"><AtSign className="h-4 w-4" /> Instagram</a>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 md:items-end">
          <div className="flex gap-5 text-sm text-background/60">
            <Link to="/terms" className="hover:text-background">Terms</Link>
            <Link to="/privacy" className="hover:text-background">Privacy</Link>
          </div>
          <p className="text-xs text-background/40">
            © {new Date().getFullYear()} {BRAND.name}.
            {BRAND.builtBy && <> Built by <a href={BRAND.builtBy.url} target="_blank" rel="noreferrer" className="underline hover:text-background">{BRAND.builtBy.name}</a>.</>}
          </p>
        </div>
      </div>
    </footer>
  );
}
