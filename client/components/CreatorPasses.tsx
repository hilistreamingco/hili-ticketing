import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Loader2, Ticket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getAdminCampaigns,
  getAdminEvents,
  issueCreatorPass,
  getCreatorPasses,
  cancelCreatorPass,
  fetchPrestigeOrder,
  type AdminCampaign,
  type AdminEvent,
  type CreatorPassRow,
  type PassResult,
} from "@/lib/supabase";

const box = "rounded-2xl border border-black/10 bg-white p-4 sm:p-5";
const sel = "h-11 w-full rounded-xl border border-black/15 bg-white px-3 text-sm";

function Field({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-black/50">{title}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-black/40">{hint}</span>}
    </label>
  );
}

/** Downloads one PDF holding the tickets of every order given. */
async function downloadPassPdf(orderIds: string[], filename: string) {
  const { generateTicketPDF, ticketsFromOrder } = await import("@/lib/ticketGenerator");
  const orders = await Promise.all(orderIds.map((id) => fetchPrestigeOrder(id)));
  const blob = await generateTicketPDF(orders.flatMap((o) => ticketsFromOrder(o)));
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const safeName = (s: string) => s.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "Creator";

export default function CreatorPasses() {
  const [campaigns, setCampaigns] = useState<AdminCampaign[]>([]);
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [passes, setPasses] = useState<CreatorPassRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [eventId, setEventId] = useState(""); // "" = whole campaign (when a campaign is chosen)
  const [seat, setSeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [results, setResults] = useState<{ name: string; list: PassResult[] } | null>(null);

  const load = useCallback(async () => {
    try {
      const [c, e, p] = await Promise.all([getAdminCampaigns(), getAdminEvents(), getCreatorPasses()]);
      setCampaigns(c.filter((x) => !x.finished_at));
      setEvents(e.filter((x) => !x.finished_at));
      setPasses(p);
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not load" });
    }
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const campaignEvents = useMemo(
    () => events.filter((e) => (campaignId ? e.campaign_id === campaignId : !e.campaign_id)),
    [events, campaignId],
  );
  const wholeCampaign = Boolean(campaignId) && eventId === "";
  const picked = events.find((e) => e.id === eventId) ?? null;
  const needsSeat = picked?.event_type === "cinema";

  const issue = async () => {
    setMsg(null);
    setResults(null);
    if (!name.trim()) return setMsg({ ok: false, text: "Who is the pass for? Add a name." });
    if (!wholeCampaign && !eventId) return setMsg({ ok: false, text: "Pick the event." });
    setBusy(true);
    try {
      const list = await issueCreatorPass({
        name: name.trim(), email: email.trim() || undefined, note: note.trim() || undefined,
        seat: needsSeat ? seat.trim() || undefined : undefined,
        scope: wholeCampaign ? "campaign" : "event",
        eventId: wholeCampaign ? undefined : eventId,
        campaignId: wholeCampaign ? campaignId : undefined,
      });
      setResults({ name: name.trim(), list });
      setName(""); setEmail(""); setNote(""); setSeat("");
      await load();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not create the pass" });
    }
    setBusy(false);
  };

  const download = async (ids: string[], who: string) => {
    try { await downloadPassPdf(ids, `Creator-pass-${safeName(who)}.pdf`); }
    catch (err) { setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not make the PDF" }); }
  };

  const cancel = async (p: CreatorPassRow) => {
    if (!window.confirm(`Cancel ${p.purchaser_name}'s pass for ${p.event?.name ?? "this event"}? Its seat is freed.`)) return;
    try { await cancelCreatorPass(p.id); await load(); }
    catch (err) { setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not cancel" }); }
  };

  if (loading) return <Loader2 className="h-5 w-5 animate-spin text-black/40" />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <p className="text-sm text-black/50">For people who helped Hili</p>
        <h2 className="mt-1 font-display text-3xl font-bold">Creator passes</h2>
        <p className="mt-2 text-sm text-black/60">
          A pass is a ticket that is not paid for. It shows as a creator pass with a non-redeemable note, and it is never counted as a sale.
        </p>
      </div>

      <div className={`${box} space-y-4`}>
        <Field title="Name on the pass"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Amina Wanjiru" className="h-11" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field title="Campaign" hint="Pick a campaign, or leave on single events.">
            <select className={sel} value={campaignId} onChange={(e) => { setCampaignId(e.target.value); setEventId(""); setSeat(""); }}>
              <option value="">Single events (no campaign)</option>
              {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field title="Event">
            <select className={sel} value={eventId} onChange={(e) => { setEventId(e.target.value); setSeat(""); }}>
              {campaignId
                ? <option value="">Whole campaign ({campaignEvents.length} event{campaignEvents.length === 1 ? "" : "s"})</option>
                : <option value="">Pick an event…</option>}
              {campaignEvents.map((e) => <option key={e.id} value={e.id}>{e.name}{e.event_date ? ` · ${e.event_date}` : ""}</option>)}
            </select>
          </Field>
        </div>
        {needsSeat && (
          <Field title="Seat" hint="Optional. Leave empty and we pick a good free seat.">
            <Input value={seat} onChange={(e) => setSeat(e.target.value)} placeholder="e.g. D07" className="h-11" />
          </Field>
        )}
        {wholeCampaign && campaignEvents.some((e) => e.event_type === "cinema") && (
          <p className="text-xs text-black/50">Cinema showings in the campaign each get a good free seat picked for them.</p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field title="Email (optional)" hint="Where the tickets are sent. Empty uses the Hili inbox.">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
          </Field>
          <Field title="Private note (optional)" hint="Only you see this.">
            <Input value={note} onChange={(e) => setNote(e.target.value)} className="h-11" />
          </Field>
        </div>
        {msg && <p className={`rounded-xl p-3 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
        <Button onClick={() => void issue()} disabled={busy} className="h-11 w-full sm:w-auto">
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Ticket className="mr-2 h-4 w-4" />}
          Create pass
        </Button>
      </div>

      {results && (
        <div className={`${box} space-y-3`}>
          <p className="font-semibold">Pass for {results.name}</p>
          {results.list.map((r) => (
            <p key={r.eventId} className={`text-sm ${r.ok ? "text-black/70" : "text-red-700"}`}>
              {r.ok ? "✓" : "✗"} {r.eventName}{r.ok && r.seat ? ` · seat ${r.seat}` : ""}{!r.ok && r.error ? `: ${r.error}` : ""}
            </p>
          ))}
          {results.list.some((r) => r.ok) && (
            <Button variant="outline" className="h-11 w-full sm:w-auto" onClick={() => void download(results.list.filter((r) => r.ok && r.orderId).map((r) => r.orderId as string), results.name)}>
              <Download className="mr-2 h-4 w-4" /> Download the tickets (PDF)
            </Button>
          )}
        </div>
      )}

      <div>
        <h3 className="font-display text-xl font-bold">Passes given</h3>
        {passes.length === 0 && <p className="mt-3 text-sm text-black/50">None yet.</p>}
        <div className="mt-3 space-y-2">
          {passes.map((p) => (
            <div key={p.id} className={`${box} flex flex-wrap items-center gap-3 ${p.status === "cancelled" ? "opacity-50" : ""}`}>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{p.purchaser_name}{p.status === "cancelled" ? " (cancelled)" : ""}</p>
                <p className="truncate text-xs text-black/50">
                  {p.event?.name ?? "Event"}{p.event?.campaign ? ` · ${p.event.campaign.name}` : ""}
                  {p.tickets?.[0] ? ` · ${p.tickets[0].ticket_number}` : ""}{p.tickets?.[0]?.seat_label ? ` · seat ${p.tickets[0].seat_label}` : ""}
                </p>
              </div>
              {p.status !== "cancelled" && (
                <>
                  <Button size="sm" variant="outline" onClick={() => void download([p.id], p.purchaser_name)}><Download className="mr-1 h-4 w-4" />PDF</Button>
                  <Button size="sm" variant="ghost" className="text-red-500 hover:bg-red-50" onClick={() => void cancel(p)} aria-label="Cancel pass"><Trash2 className="h-4 w-4" /></Button>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
