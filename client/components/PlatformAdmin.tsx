import { useCallback, useEffect, useState } from "react";
import { ExternalLink, ImagePlus, Loader2, Plus, Save, Trash2, Unlink, ChevronUp, ChevronDown, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  getMe,
  getAdminCompanies,
  createAdminCompany,
  saveAdminCompany,
  deleteAdminCompany,
  getAdminCampaigns,
  createAdminCampaign,
  saveAdminCampaign,
  deleteAdminCampaign,
  detachEventFromCampaign,
  createAdminEvent,
  createAdminCreative,
  saveAdminCreative,
  deleteAdminCreative,
  reorderAdminCreatives,
  getCreatives,
  getContactMessages,
  markContactHandled,
  uploadCreativeImage,
  uploadBackgroundVideo,
  type Me,
  type CompanyRow,
  type AdminCampaign,
  type CreativeItem,
  type ContactMessage,
  type EventType,
} from "@/lib/supabase";
import { cn } from "@/lib/utils";

// ── Small shared pieces (kept local so AdminPage.tsx stays untouched) ────────

let meCache: Promise<Me> | null = null;
/** Who is signed in. Cached for the session; cleared on sign-out by reloading the page. */
export function useMe(): Me | null {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    meCache = meCache ?? getMe();
    meCache.then(setMe).catch(() => { meCache = null; });
  }, []);
  return me;
}

const card = "rounded-2xl border border-black/10 bg-white p-5";
const label = "mb-1 block text-xs font-semibold uppercase tracking-wider text-black/50";

function Note({ ok, text }: { ok: boolean; text: string }) {
  return <p className={cn("rounded-xl px-3 py-2 text-sm", ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>{text}</p>;
}

function Field({ title, children, hint }: { title: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className={label}>{title}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-black/45">{hint}</p>}
    </div>
  );
}

function Pill({ tone, children }: { tone: "green" | "grey" | "amber"; children: React.ReactNode }) {
  const tones = { green: "bg-emerald-100 text-emerald-800", grey: "bg-black/10 text-black/60", amber: "bg-amber-100 text-amber-800" };
  return <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

function Logo({ name, url, size = 40 }: { name: string; url?: string | null; size?: number }) {
  return url ? (
    <img src={url} alt="" className="shrink-0 rounded-xl object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="flex shrink-0 items-center justify-center rounded-xl bg-black font-bold text-white" style={{ width: size, height: size }}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

/** Picks a picture or video, uploads it straight to storage and returns its public link. */
function MediaField({ value, onChange, kind = "image", empty }: { value: string; onChange: (url: string) => void; kind?: "image" | "video"; empty?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setErr(null);
    try {
      onChange(kind === "video" ? await uploadBackgroundVideo(file) : await uploadCreativeImage(file));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        {value && kind === "image" && <img src={value} alt="" className="h-14 w-14 rounded-xl object-cover" />}
        {value && kind === "video" && <video src={value} className="h-14 w-24 rounded-xl object-cover" muted />}
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-black/15 px-3 py-2 text-sm font-medium hover:bg-black/5">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
          {value ? "Replace" : empty ?? (kind === "video" ? "Upload a video" : "Upload a picture")}
          <input type="file" className="hidden" accept={kind === "video" ? "video/mp4,video/webm,video/quicktime" : "image/jpeg,image/png,image/webp"} onChange={(e) => void pick(e.target.files?.[0])} />
        </label>
        {value && <button type="button" className="text-sm text-black/50 hover:text-black" onClick={() => onChange("")}>Remove</button>}
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}
    </div>
  );
}

const emails = (text: string) => text.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean);

// ── Companies (Hili admin only) ──────────────────────────────────────────────

export function CompaniesTab() {
  const [rows, setRows] = useState<CompanyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", logo: "", email: "", staff: "" });

  const load = useCallback(async () => {
    try { setRows(await getAdminCompanies()); } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not load companies" }); }
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const startNew = () => { setEditing("new"); setDraft({ name: "", logo: "", email: "", staff: "" }); setMsg(null); };
  const startEdit = (c: CompanyRow) => { setEditing(c.id); setDraft({ name: c.name, logo: c.logo_url ?? "", email: c.contact_email ?? "", staff: c.staff.join("\n") }); setMsg(null); };

  const save = async () => {
    try {
      if (editing === "new") {
        await createAdminCompany({ name: draft.name, logo_url: draft.logo || null, contact_email: draft.email || null, staff: emails(draft.staff) });
      } else if (editing) {
        await saveAdminCompany(editing, { name: draft.name, logo_url: draft.logo || null, contact_email: draft.email || null, staff: emails(draft.staff) });
      }
      setEditing(null);
      setMsg({ ok: true, text: "Saved." });
      await load();
    } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not save" }); }
  };
  const remove = async (c: CompanyRow) => {
    if (!window.confirm(`Delete ${c.name}? This cannot be undone.`)) return;
    try { await deleteAdminCompany(c.id); await load(); } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not delete" }); }
  };

  if (loading) return <Loader2 className="h-5 w-5 animate-spin text-black/40" />;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-black/60">A company is who sells on the platform. Add its logo, then the emails of the people who may log in for it. They will only see this company&apos;s campaigns and events.</p>
        <Button onClick={startNew}><Plus className="mr-2 h-4 w-4" />New company</Button>
      </div>
      {msg && <Note {...msg} />}

      {editing && (
        <div className={cn(card, "space-y-4")}>
          <h3 className="font-display text-lg font-bold">{editing === "new" ? "New company" : "Edit company"}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field title="Company name"><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Prestige Cinemas" /></Field>
            <Field title="Contact email (optional)"><Input value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} placeholder="hello@company.com" /></Field>
          </div>
          <Field title="Logo"><MediaField value={draft.logo} onChange={(u) => setDraft({ ...draft, logo: u })} /></Field>
          <Field title="Staff emails" hint="One per line. Each person signs in with this email (the same sign-in as you) and lands in this company's workspace.">
            <Textarea rows={3} value={draft.staff} onChange={(e) => setDraft({ ...draft, staff: e.target.value })} placeholder={"ops@company.com\nmanager@company.com"} />
          </Field>
          <div className="flex gap-2">
            <Button onClick={() => void save()} disabled={!draft.name.trim()}><Save className="mr-2 h-4 w-4" />Save</Button>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {rows.map((c) => (
          <div key={c.id} className={cn(card, "flex flex-wrap items-center gap-4")}>
            <Logo name={c.name} url={c.logo_url} size={48} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{c.name}</p>
              <p className="truncate text-sm text-black/50">{c.staff.length ? c.staff.join(", ") : "No staff added yet, so nobody can log in for them"}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => startEdit(c)}>Edit</Button>
            <Button variant="ghost" size="sm" onClick={() => void remove(c)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
        {!rows.length && <p className={cn(card, "text-center text-sm text-black/50")}>No companies yet. Run migration 020 first, or add one with the button above.</p>}
      </div>
    </div>
  );
}

// ── Campaigns, with "Add event" inside each one ──────────────────────────────

type CDraft = { company_id: string; name: string; short: string; info: string; accent: string; banner: string; video: string; end: string };
const blankCampaign = (company_id = ""): CDraft => ({ company_id, name: "", short: "", info: "", accent: "#ff6a13", banner: "", video: "", end: "" });

export function CampaignsTab({ onOpenEvent }: { onOpenEvent: (id: string) => void }) {
  const me = useMe();
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [campaigns, setCampaigns] = useState<AdminCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [openId, setOpenId] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<CDraft>(blankCampaign());
  const [adding, setAdding] = useState(false);
  const [ev, setEv] = useState({ name: "", type: "general" as EventType, date: "", time: "", venue: "", gate: "" });

  const load = useCallback(async () => {
    try {
      const [cs, cps] = await Promise.all([getAdminCompanies(), getAdminCampaigns()]);
      setCompanies(cs);
      setCampaigns(cps);
    } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not load campaigns" }); }
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const isCompany = me?.role === "company_admin";
  const companyName = (id?: string | null) => companies.find((c) => c.id === id)?.name ?? "No company";
  const open = openId && openId !== "new" ? campaigns.find((c) => c.id === openId) ?? null : null;

  const startNew = () => {
    setOpenId("new");
    setDraft(blankCampaign(companies.length === 1 ? companies[0].id : ""));
    setMsg(null);
  };
  const startEdit = (c: AdminCampaign) => {
    setOpenId(c.id);
    setDraft({ company_id: c.company_id ?? "", name: c.name, short: c.short_description ?? "", info: c.description ?? "", accent: c.accent ?? "#ff6a13", banner: c.banner_url ?? "", video: c.banner_video_url ?? "", end: c.end_date ?? "" });
    setAdding(false);
    setMsg(null);
  };

  const payload = () => ({
    company_id: draft.company_id || undefined,
    name: draft.name.trim(),
    short_description: draft.short || null,
    description: draft.info || null,
    accent: draft.accent,
    banner_url: draft.banner || null,
    banner_video_url: draft.video || null,
    end_date: draft.end || null,
  });

  const save = async () => {
    try {
      if (openId === "new") {
        const c = await createAdminCampaign(payload() as Partial<AdminCampaign>);
        await load();
        setOpenId(c.id);
        setMsg({ ok: true, text: "Campaign created as a draft. Now add its events." });
      } else if (openId) {
        await saveAdminCampaign(openId, payload() as Partial<AdminCampaign>);
        await load();
        setMsg({ ok: true, text: "Saved." });
      }
    } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not save" }); }
  };

  const setStatus = async (status: AdminCampaign["status"]) => {
    if (!open) return;
    try {
      await saveAdminCampaign(open.id, { status });
      await load();
      setMsg({ ok: true, text: status === "published" ? "Published. It is on the home page now." : `Set to ${status}.` });
    } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not update" }); }
  };

  const toggleFinished = async () => {
    if (!open) return;
    const finishing = !open.finished_at;
    if (finishing && !window.confirm(`Mark "${open.name}" as finished? All its events finish too, ticket sales close, and it leaves the public pages and the Overview numbers. Orders and tickets are kept.`)) return;
    try {
      await saveAdminCampaign(open.id, { finished: finishing });
      await load();
      setMsg({ ok: true, text: finishing ? "Campaign and its events are finished." : "Campaign and its events are reopened. Check the dates before publishing again." });
    } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not update" }); }
  };

  const remove = async () => {
    if (!open || !window.confirm(`Delete "${open.name}"? Its events stay, but are no longer in a campaign.`)) return;
    try {
      for (const e of open.events ?? []) await detachEventFromCampaign(open.id, e.id);
      await deleteAdminCampaign(open.id);
      setOpenId(null);
      await load();
    } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not delete" }); }
  };

  const addEvent = async () => {
    if (!open) return;
    try {
      const created = await createAdminEvent({
        name: ev.name.trim(),
        event_type: ev.type,
        event_date: ev.date || null,
        start_time: ev.time || null,
        venue: ev.venue || null,
        gate_price_text: ev.type === "gate" ? ev.gate || null : null,
        status: "draft",
        campaign_id: open.id,
      });
      setAdding(false);
      setEv({ name: "", type: "general", date: "", time: "", venue: "", gate: "" });
      await load();
      setMsg({ ok: true, text: "Event added as a draft. Open it to set tickets and publish." });
      void created;
    } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not add the event" }); }
  };

  const unlink = async (eventId: string) => {
    if (!open) return;
    try { await detachEventFromCampaign(open.id, eventId); await load(); } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not remove" }); }
  };

  if (loading) return <Loader2 className="h-5 w-5 animate-spin text-black/40" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-black/60">A campaign is what a company is running, like a movie marathon. It has its own page with a banner and all of its events.</p>
        <Button onClick={startNew} disabled={!companies.length}><Plus className="mr-2 h-4 w-4" />New campaign</Button>
      </div>
      {!companies.length && <Note ok={false} text={isCompany ? "Your login is not linked to a company yet. Ask Hili to add your email." : "Add a company first (Companies tab), then you can create a campaign for it."} />}
      {msg && <Note {...msg} />}

      {openId && (
        <div className={cn(card, "space-y-4")}>
          <h3 className="font-display text-lg font-bold">{openId === "new" ? "New campaign" : "Campaign details"}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field title="Company">
              {isCompany && companies.length === 1 ? (
                <p className="rounded-xl bg-black/5 px-3 py-2 text-sm">{companies[0].name}</p>
              ) : (
                <select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={draft.company_id} onChange={(e) => setDraft({ ...draft, company_id: e.target.value })} disabled={openId !== "new" && isCompany}>
                  <option value="">Choose a company</option>
                  {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              )}
            </Field>
            <Field title="Campaign title"><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Dune Part 3 Marathon" /></Field>
          </div>
          <Field title="One-line summary" hint="Shown under the title on the campaign page."><Input value={draft.short} onChange={(e) => setDraft({ ...draft, short: e.target.value })} /></Field>
          <Field title="Info text" hint="What it is, dates, what to expect."><Textarea rows={4} value={draft.info} onChange={(e) => setDraft({ ...draft, info: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field title="Last day" hint="After this date the campaign finishes by itself."><Input type="date" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} /></Field>
            <Field title="Accent colour"><input type="color" value={draft.accent} onChange={(e) => setDraft({ ...draft, accent: e.target.value })} className="h-10 w-full cursor-pointer rounded-md border border-input bg-background p-1" /></Field>
            <Field title="Banner photo"><MediaField value={draft.banner} onChange={(u) => setDraft({ ...draft, banner: u })} /></Field>
            <Field title="Banner video (optional)" hint="Plays softly behind the title. Under 25 MB."><MediaField kind="video" value={draft.video} onChange={(u) => setDraft({ ...draft, video: u })} /></Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void save()} disabled={!draft.name.trim() || !draft.company_id}><Save className="mr-2 h-4 w-4" />{openId === "new" ? "Create campaign" : "Save changes"}</Button>
            <Button variant="outline" onClick={() => setOpenId(null)}>Close</Button>
            {open && (
              <>
                <Button variant="secondary" onClick={() => void toggleFinished()}>{open.finished_at ? "Reopen campaign" : "Mark as finished"}</Button>
                {open.status !== "published" ? (
                  <Button variant="secondary" onClick={() => void setStatus("published")}><Check className="mr-2 h-4 w-4" />Publish</Button>
                ) : (
                  <Button variant="secondary" onClick={() => void setStatus("draft")}>Unpublish</Button>
                )}
                <Button variant="ghost" onClick={() => void remove()}><Trash2 className="mr-2 h-4 w-4" />Delete</Button>
              </>
            )}
          </div>

          {open && (
            <div className="border-t border-black/10 pt-4">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold">Events in this campaign</h4>
                <Button size="sm" onClick={() => setAdding(true)}><Plus className="mr-2 h-4 w-4" />Add event</Button>
              </div>
              <div className="mt-3 space-y-2">
                {(open.events ?? []).map((e) => (
                  <div key={e.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-black/10 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{e.name}</p>
                      <p className="text-xs text-black/50">{e.event_date ?? "No date yet"}{e.start_time ? ` · ${e.start_time.slice(0, 5)}` : ""} · {e.event_type}</p>
                    </div>
                    <Pill tone={e.finished_at ? "amber" : e.status === "published" ? "green" : "grey"}>{e.finished_at ? "Finished" : e.status === "published" ? "Live" : e.status === "archived" ? "Archived" : "Draft"}</Pill>
                    <Button size="sm" variant="outline" onClick={() => onOpenEvent(e.id)}>Tickets and details</Button>
                    <Button size="sm" variant="ghost" title="Take out of this campaign" onClick={() => void unlink(e.id)}><Unlink className="h-4 w-4" /></Button>
                  </div>
                ))}
                {!(open.events ?? []).length && !adding && <p className="text-sm text-black/50">No events yet. Press Add event.</p>}
              </div>

              {adding && (
                <div className="mt-3 space-y-3 rounded-xl bg-black/[.03] p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field title="Event name"><Input value={ev.name} onChange={(e) => setEv({ ...ev, name: e.target.value })} placeholder="e.g. Dune Part 3 premiere" /></Field>
                    <Field title="Type">
                      <select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={ev.type} onChange={(e) => setEv({ ...ev, type: e.target.value as EventType })}>
                        <option value="general">General (tickets)</option>
                        <option value="cinema">Cinema (seat map)</option>
                        <option value="gate">Gate entry (pay at the door)</option>
                      </select>
                    </Field>
                    <Field title="Date"><Input type="date" value={ev.date} onChange={(e) => setEv({ ...ev, date: e.target.value })} /></Field>
                    <Field title="Start time"><Input type="time" value={ev.time} onChange={(e) => setEv({ ...ev, time: e.target.value })} /></Field>
                    <Field title="Venue"><Input value={ev.venue} onChange={(e) => setEv({ ...ev, venue: e.target.value })} /></Field>
                    {ev.type === "gate" && <Field title="Gate price text"><Input value={ev.gate} onChange={(e) => setEv({ ...ev, gate: e.target.value })} placeholder="KES 500 at the gate" /></Field>}
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={() => void addEvent()} disabled={!ev.name.trim()}>Add event</Button>
                    <Button variant="outline" onClick={() => setAdding(false)}>Cancel</Button>
                  </div>
                  <p className="text-xs text-black/50">The event starts as a draft. Open it afterwards to set ticket prices and publish.</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {[...campaigns].sort((a, b) => Number(Boolean(a.finished_at)) - Number(Boolean(b.finished_at))).map((c) => (
          <div key={c.id} className={cn(card, "flex gap-4 p-4", c.finished_at && "opacity-60")}>
            <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl" style={{ background: c.banner_url ? undefined : (c.accent ?? "#ff6a13") }}>
              {c.banner_url && <img src={c.banner_url} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{c.name}</p>
              <p className="text-xs text-black/50">{companyName(c.company_id)} · {(c.events ?? []).length} event{(c.events ?? []).length === 1 ? "" : "s"}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Pill tone={c.finished_at ? "amber" : c.status === "published" ? "green" : c.status === "archived" ? "amber" : "grey"}>{c.finished_at ? "Finished" : c.status === "published" ? "Published" : c.status === "archived" ? "Archived" : "Draft"}</Pill>
                <Button size="sm" variant="outline" onClick={() => startEdit(c)}>Manage</Button>
                {c.status === "published" && (
                  <Link to={`/campaign/${c.slug}`} target="_blank" className="inline-flex items-center gap-1 text-xs text-black/50 hover:text-black"><ExternalLink className="h-3 w-3" />View</Link>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      {!campaigns.length && companies.length > 0 && <p className={cn(card, "text-center text-sm text-black/50")}>No campaigns yet. Create the first one.</p>}
    </div>
  );
}

// ── Creatives page (Hili admin only) ─────────────────────────────────────────

export function CreativesTab() {
  const [rows, setRows] = useState<CreativeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", craft: "", work: "", color: "#f26a1b", photo: "" });

  const load = useCallback(async () => { setRows(await getCreatives()); setLoading(false); }, []);
  useEffect(() => { void load(); }, [load]);

  const startNew = () => { setEditing("new"); setDraft({ name: "", craft: "", work: "", color: "#f26a1b", photo: "" }); setMsg(null); };
  const startEdit = (c: CreativeItem) => { setEditing(c.id); setDraft({ name: c.name, craft: c.craft, work: c.work ?? "", color: c.color ?? "#f26a1b", photo: c.photo_url ?? "" }); setMsg(null); };

  const save = async () => {
    const body = { name: draft.name, craft: draft.craft || "Creative", work: draft.work || null, color: draft.color, photo_url: draft.photo || null };
    try {
      if (editing === "new") await createAdminCreative(body); else if (editing) await saveAdminCreative(editing, body);
      setEditing(null);
      setMsg({ ok: true, text: "Saved. It is on the Creatives page now." });
      await load();
    } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not save" }); }
  };
  const remove = async (c: CreativeItem) => {
    if (!window.confirm(`Remove ${c.name} from the Creatives page?`)) return;
    try { await deleteAdminCreative(c.id); await load(); } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not remove" }); }
  };
  const move = async (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const next = rows.slice();
    [next[i], next[j]] = [next[j], next[i]];
    setRows(next);
    try { await reorderAdminCreatives(next.map((r) => r.id)); } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not reorder" }); await load(); }
  };

  if (loading) return <Loader2 className="h-5 w-5 animate-spin text-black/40" />;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-black/60">The people shown on the public Creatives page (/creatives). Each one gets a photo, a name and a title. The order here is the order on the page.</p>
        <Button onClick={startNew}><Plus className="mr-2 h-4 w-4" />Add a creative</Button>
      </div>
      {msg && <Note {...msg} />}

      {editing && (
        <div className={cn(card, "space-y-4")}>
          <h3 className="font-display text-lg font-bold">{editing === "new" ? "Add a creative" : "Edit creative"}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field title="Name"><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
            <Field title="Title" hint="Shown under their name on the card."><Input value={draft.craft} onChange={(e) => setDraft({ ...draft, craft: e.target.value })} placeholder="e.g. Photographer" /></Field>
          </div>
          <Field title="What they did with us" hint="Optional. One short line on the card."><Input value={draft.work} onChange={(e) => setDraft({ ...draft, work: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field title="Card colour"><input type="color" value={draft.color} onChange={(e) => setDraft({ ...draft, color: e.target.value })} className="h-10 w-full cursor-pointer rounded-md border border-input bg-background p-1" /></Field>
            <Field title="Photo" hint="Only upload photos of people who agreed to it. Portrait (tall) pictures work best. Shows on the Creatives page."><MediaField value={draft.photo} onChange={(u) => setDraft({ ...draft, photo: u })} /></Field>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => void save()} disabled={!draft.name.trim()}><Save className="mr-2 h-4 w-4" />Save</Button>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </div>
      )}

      {!rows.length && !editing && <p className={cn(card, "text-center text-sm text-black/50")}>No creatives yet. The public page shows empty photo slots until you add the first one.</p>}
      <div className="space-y-3">
        {rows.map((c, i) => (
          <div key={c.id} className={cn(card, "flex flex-wrap items-center gap-3 p-4")}>
            <Logo name={c.name} url={c.photo_url} size={48} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{c.name}</p>
              <p className="text-sm text-black/50">{c.craft}</p>
            </div>
            <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => void move(i, -1)} aria-label="Move up"><ChevronUp className="h-4 w-4" /></Button>
            <Button size="sm" variant="ghost" disabled={i === rows.length - 1} onClick={() => void move(i, 1)} aria-label="Move down"><ChevronDown className="h-4 w-4" /></Button>
            <Button size="sm" variant="outline" onClick={() => startEdit(c)}>Edit</Button>
            <Button size="sm" variant="ghost" onClick={() => void remove(c)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
        {!rows.length && <p className={cn(card, "text-center text-sm text-black/50")}>No creatives yet. Add the first one.</p>}
      </div>
    </div>
  );
}

// ── Contact inbox (Hili admin only) ──────────────────────────────────────────

export function MessagesTab() {
  const [rows, setRows] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setRows(await getContactMessages()); } catch (e) { setErr(e instanceof Error ? e.message : "Could not load messages"); }
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const toggle = async (m: ContactMessage) => {
    await markContactHandled(m.id, !m.handled);
    setRows((rs) => rs.map((r) => (r.id === m.id ? { ...r, handled: !m.handled } : r)));
  };

  if (loading) return <Loader2 className="h-5 w-5 animate-spin text-black/40" />;
  return (
    <div className="space-y-3">
      <p className="text-sm text-black/60">Everything people send through the contact page. Tick a message once you have replied.</p>
      {err && <Note ok={false} text={err} />}
      {rows.map((m) => (
        <div key={m.id} className={cn(card, "space-y-2", m.handled && "opacity-60")}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">{m.name}{m.company ? <span className="font-normal text-black/50"> · {m.company}</span> : null}</p>
            <p className="text-xs text-black/40">{new Date(m.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi" })}</p>
          </div>
          <p className="text-sm">Reach them on <b>{m.contact}</b></p>
          {m.message && <p className="whitespace-pre-wrap text-sm text-black/70">{m.message}</p>}
          <Button size="sm" variant={m.handled ? "outline" : "secondary"} onClick={() => void toggle(m)}>{m.handled ? "Mark as not done" : "Mark as replied"}</Button>
        </div>
      ))}
      {!rows.length && !err && <p className={cn(card, "text-center text-sm text-black/50")}>No messages yet. When someone fills in the contact form, it shows up here.</p>}
    </div>
  );
}
