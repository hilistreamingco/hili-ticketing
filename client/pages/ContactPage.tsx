import { useState } from "react";
import Layout from "@/components/layout/Layout";
import Wrap, { Eyebrow } from "@/components/Wrap";
import { BRAND } from "@/config/brand";
import { sendContactMessage } from "@/lib/supabase";

const field = "mt-1.5 w-full rounded-[10px] border border-border bg-background px-3.5 py-3 text-base outline-none transition-colors focus:border-primary";
const lab = "block text-xs font-bold uppercase tracking-wider text-muted-foreground";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", company: "", contact: "", message: "", website: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending"); setError("");
    try {
      await sendContactMessage(form);
      setState("sent");
      setForm({ name: "", company: "", contact: "", message: "", website: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send that. Please WhatsApp us.");
      setState("idle");
    }
  };

  return (
    <Layout>
      <section className="py-12 sm:py-[72px]">
        <Wrap>
          <Eyebrow>Contact us</Eyebrow>
          <h1 className="mb-4 mt-3 font-display text-[clamp(34px,6vw,76px)] font-extrabold uppercase leading-[1.02]">Let's talk</h1>
          <p className="mb-9 max-w-[52ch] text-lg text-muted-foreground">Got an event, a film night or a whole campaign? Tell us what you are planning and we will work out the rest together.</p>

          <div className="grid items-start gap-8 md:grid-cols-[1.3fr_1fr]">
            <div className="rounded-[18px] border border-border bg-card p-5 sm:p-6 md:order-2">
              <h3 className="mb-2 font-display text-xl font-extrabold uppercase">Prefer to chat?</h3>
              <p className="mb-4 text-[15px] text-muted-foreground">Tap below and we will pick it up from there.</p>
              <div className="grid gap-3">
                <a href={`https://wa.me/${BRAND.whatsappNumber}`} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center justify-center rounded-[10px] bg-[#25d366] font-bold text-[#04140b] transition-transform hover:-translate-y-0.5">Chat on WhatsApp</a>
                <a href={`tel:+${BRAND.whatsappNumber}`} className="inline-flex h-12 items-center justify-center rounded-[10px] border-[1.5px] border-foreground font-bold transition-transform hover:-translate-y-0.5">Call us</a>
              </div>
            </div>

            <form onSubmit={(e) => void submit(e)} className="rounded-[18px] border border-border bg-card p-5 sm:p-6 md:order-1">
              <h3 className="mb-3.5 font-display text-xl font-extrabold uppercase">Or drop us a note</h3>
              {state === "sent" ? (
                <div className="rounded-xl bg-green-500/10 p-4 text-green-300">
                  <p className="font-bold">Got it. Thank you!</p>
                  <p className="mt-1 text-sm">Hili gets back to you within an hour, unless we are stuck in traffic 😂</p>
                  <button type="button" onClick={() => setState("idle")} className="mt-3 text-sm font-bold underline">Send another</button>
                </div>
              ) : (
                <>
                  <label className={lab}>Your name<input required value={form.name} onChange={set("name")} className={field} autoComplete="name" /></label>
                  <label className={`${lab} mt-4`}>Company or event<input value={form.company} onChange={set("company")} placeholder="e.g. Prestige Cinemas" className={field} /></label>
                  <label className={`${lab} mt-4`}>Phone or email<input required value={form.contact} onChange={set("contact")} className={field} autoComplete="email" /></label>
                  <label className={`${lab} mt-4`}>What are you planning?<textarea rows={4} value={form.message} onChange={set("message")} className={field} /></label>
                  {/* Honeypot: people never see or fill this. */}
                  <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
                  {error && <p className="mt-3 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
                  <button disabled={state === "sending"} className="mt-5 w-full rounded-[10px] bg-primary px-5 py-3.5 font-bold text-primary-foreground transition-transform hover:-translate-y-0.5 disabled:opacity-60">
                    {state === "sending" ? "Sending…" : "Send it"}
                  </button>
                  <p className="mt-3 text-sm text-muted-foreground">Hili gets back to you within an hour, unless we are stuck in traffic 😂</p>
                </>
              )}
            </form>
          </div>
        </Wrap>
      </section>
    </Layout>
  );
}
