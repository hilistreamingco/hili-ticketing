import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = (import.meta.env.NEXT_PUBLIC_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL) as string | undefined;
const anonKey = (import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey, {
  auth: { persistSession: false },
}) : null;

// ── Types ──────────────────────────────────────────────────────────────────

export type EventType = "general" | "cinema" | "gate";
export type PricingMode = "tiers" | "seats_taken";
export type SalesOverride = "auto" | "open" | "closed";

export type AdminEvent = {
  id: string;
  slug: string;
  name: string;
  short_description: string | null;
  description: string | null;
  poster_path: string | null;
  poster2_path: string | null;
  venue: string | null;
  address: string | null;
  city: string | null;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  venue_map_url: string | null;
  status: "draft" | "published" | "archived";
  /** No longer used: events are no longer split into "current" and "future". */
  is_current?: boolean;
  theme: Record<string, unknown>;
  settings: Record<string, unknown>;
  event_type: EventType;
  listing?: "events" | "movies" | "both";
  gate_price_text: string | null;
  seat_layout_id: string | null;
  ticket_prefix: string | null;
  max_seats_per_order: number;
  pricing_mode: PricingMode;
  sales_close_at: string | null;
  sales_override: SalesOverride;
  campaign_id: string | null;
  company_id?: string | null;
  finished_at?: string | null;
  /** Send true to mark finished, false to reopen. Not stored; the server turns it into finished_at. */
  finished?: boolean;
};

export type SalesState = "open" | "not_started" | "sold_out" | "closed";

export type EventSalesOverview = {
  state: SalesState;
  sales_close_at: string | null;
  pricing_mode: PricingMode;
  tiers: Array<{ id: string; state: string; remaining: number | null }>;
  seats_total: number;
  seats_taken: number;
} | null;

export type PriceBracket = { from_seat: number; price_kes: number };

export type AdminStats = {
  events: number;
  orders: number;
  confirmed: number;
  revenue: number;
  sold: number;
  attendees: number;
  passes?: number;
};

export type AdminTicketType = {
  id: string;
  event_id: string;
  name: string;
  description: string | null;
  price_kes: number;
  quantity_total: number;
  quantity_sold: number;
  min_per_order: number;
  max_per_order: number;
  sales_start: string | null;
  sales_end: string | null;
  is_visible: boolean;
  is_active: boolean;
  sort_order: number;
};

export type AdminTicket = {
  id: string;
  ticket_number: string;
  attendee_name: string;
  checked_in_at: string | null;
  created_at: string;
  seat_label: string | null;
  event: { name: string } | null;
  ticket_type: { name: string } | null;
};

// ── Auth header helper ─────────────────────────────────────────────────────

async function authHeader(): Promise<Record<string, string>> {
  if (!supabase) return {};
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function adminGet<T>(path: string): Promise<T> {
  const headers = await authHeader();
  const res = await fetch(path, { headers });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

async function adminPost<T>(path: string, body: unknown): Promise<T> {
  const headers = await authHeader();
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

async function adminPut<T>(path: string, body: unknown): Promise<T> {
  const headers = await authHeader();
  const res = await fetch(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

async function adminDelete(path: string): Promise<void> {
  const headers = await authHeader();
  const res = await fetch(path, { method: "DELETE", headers });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Request failed: ${res.status}`);
  }
}

// ── Event CRUD (via server — bypasses RLS) ─────────────────────────────────

export async function getAdminEvents(): Promise<AdminEvent[]> {
  const data = await adminGet<{ events: AdminEvent[] }>("/api/admin/events");
  return data.events;
}

export async function getAdminEvent(id: string): Promise<AdminEvent> {
  const data = await adminGet<{ event: AdminEvent }>(`/api/admin/events/${id}`);
  return data.event;
}

export async function createAdminEvent(
  event: Partial<AdminEvent> & { name: string },
): Promise<AdminEvent> {
  const data = await adminPost<{ event: AdminEvent }>("/api/admin/events", event);
  return data.event;
}

export async function saveAdminEvent(
  event: Partial<AdminEvent> & { id: string },
): Promise<AdminEvent> {
  const { id, ...rest } = event;
  const data = await adminPut<{ event: AdminEvent }>(`/api/admin/events/${id}`, rest);
  return data.event;
}

export async function deleteAdminEvent(id: string): Promise<void> {
  await adminDelete(`/api/admin/events/${id}`);
}

/** Live sales state for a published event (null for drafts). Uses the public RPC. */
export async function getEventSalesOverview(eventId: string): Promise<EventSalesOverview> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("event_sales_overview", { p_event: eventId });
  if (error) return null;
  return (data ?? null) as EventSalesOverview;
}

// ── Admin numbers and price brackets (server side, see api/index.ts) ───────

export async function getAdminStats(eventId?: string, includeFinished = false): Promise<AdminStats> {
  const parts = [eventId ? `eventId=${encodeURIComponent(eventId)}` : "", includeFinished ? "include=finished" : ""].filter(Boolean);
  return adminGet<AdminStats>(`/api/x/admin/stats${parts.length ? `?${parts.join("&")}` : ""}`);
}

/** Finishes anything whose date has passed. Safe to call as often as you like. */
export async function runFinishCheck(): Promise<void> {
  if (!supabase) return;
  try { await supabase.rpc("finish_past_events"); } catch { /* migration 021 not run yet */ }
}

export async function getAdminBrackets(eventId: string): Promise<PriceBracket[]> {
  const data = await adminGet<{ brackets: PriceBracket[] }>(
    `/api/x/admin/brackets?eventId=${encodeURIComponent(eventId)}`,
  );
  return data.brackets;
}

export async function saveAdminBrackets(eventId: string, rows: PriceBracket[]): Promise<PriceBracket[]> {
  const data = await adminPut<{ brackets: PriceBracket[] }>("/api/x/admin/brackets", { eventId, rows });
  return data.brackets;
}

// ── Ticket type CRUD (via server) ──────────────────────────────────────────

export async function getAdminTicketTypes(eventId: string): Promise<AdminTicketType[]> {
  const data = await adminGet<{ tickets: AdminTicketType[] }>(
    `/api/admin/events/${eventId}/tickets`,
  );
  return data.tickets;
}

export async function saveAdminTicketType(
  ticket: Partial<AdminTicketType> & { id?: string; event_id: string },
): Promise<AdminTicketType> {
  if (ticket.id && !ticket.id.startsWith("new-")) {
    const { id, ...rest } = ticket;
    const data = await adminPut<{ ticket: AdminTicketType }>(`/api/admin/tickets/${id}`, rest);
    return data.ticket;
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, ...rest } = ticket;
  const data = await adminPost<{ ticket: AdminTicketType }>("/api/admin/tickets", rest);
  return data.ticket;
}

export async function deleteAdminTicketType(id: string): Promise<void> {
  await adminDelete(`/api/admin/tickets/${id}`);
}

// ── Poster upload (via server — uses service role for storage) ─────────────

export async function uploadEventPoster(file: File, eventId: string): Promise<{ url: string }> {
  // Compress image before upload if it's too large
  let fileToUpload = file;
  
  // If image is larger than 1MB, compress it
  if (file.size > 1024 * 1024) {
    fileToUpload = await compressImage(file, 1920, 0.85); // Max width 1920px, 85% quality
  }
  
  // Convert to base64 and send to server; server uses service role to upload
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1]); // strip "data:image/...;base64,"
    };
    reader.onerror = reject;
    reader.readAsDataURL(fileToUpload);
  });

  const data = await adminPost<{ url: string }>("/api/admin/upload-poster", {
    eventId,
    base64,
    mimeType: fileToUpload.type,
  });
  return { url: data.url };
}

// Helper function to compress images
async function compressImage(file: File, maxWidth: number, quality: number): Promise<File> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // Scale down if needed
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              resolve(file); // Fallback to original if compression fails
            }
          },
          'image/jpeg',
          quality
        );
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadEventPoster2(file: File, eventId: string): Promise<{ url: string }> {
  let fileToUpload = file;
  if (file.size > 1024 * 1024) {
    fileToUpload = await compressImage(file, 1920, 0.85);
  }
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(fileToUpload);
  });

  const data = await adminPost<{ url: string }>("/api/admin/upload-poster2", {
    eventId,
    base64,
    mimeType: fileToUpload.type,
  });
  return { url: data.url };
}

// ── Attendee tickets (via server: tickets are not readable with the browser key) ──

export async function getAdminTickets(eventId?: string): Promise<AdminTicket[]> {
  const q = eventId ? `?eventId=${encodeURIComponent(eventId)}` : "";
  const data = await adminGet<{ tickets: AdminTicket[] }>(`/api/x/admin/attendees${q}`);
  return data.tickets;
}

// ── Realtime ───────────────────────────────────────────────────────────────

export function subscribeToAdminData(onChange: () => void) {
  if (!supabase) return () => undefined;
  const channel = supabase
    .channel("hili-admin-realtime")
    .on("postgres_changes", { event: "*", schema: "public", table: "events" }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "ticket_types" }, onChange)
    .subscribe();
  return () => { void supabase.removeChannel(channel); };
}

export async function getPublishedEvents() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("events")
    .select("*, ticket_types(*)")
    .eq("status", "published")
    .order("event_date");
  if (error) throw error;
  return data;
}

// ── Prestige / role helpers ────────────────────────────────────────────────

import type { UserRole } from "@shared/api";

export type MemberRole = {
  role: UserRole;
};

/** Returns the current user's role via the server email-based auth check. */
export async function getCurrentUserRole(): Promise<UserRole | null> {
  if (!supabase) return null;
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session?.access_token) return null;

  try {
    const res = await fetch("/api/admin/me", {
      headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { role: string | null };
    return (data.role as UserRole) ?? null;
  } catch {
    return null;
  }
}

export function isHiliAdminRole(role: UserRole | null): boolean {
  return role === "hili_admin";
}

export function isPrestigeRole(role: UserRole | null): boolean {
  return role === "hili_admin" || role === "prestige_admin";
}

// hili_admin is superadmin — they can do everything prestige_admin can
export function isPrestigeAdminRole(role: UserRole | null): boolean {
  return role === "hili_admin" || role === "prestige_admin";
}

// ── Prestige API client helpers ────────────────────────────────────────────
// All Prestige API calls go through the Express server using the Supabase JWT
// so server-side RLS and role checks are enforced.

async function getAuthHeader(): Promise<Record<string, string>> {
  if (!supabase) return {};
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function prestigeGet<T>(path: string): Promise<T> {
  const headers = await getAuthHeader();
  const res = await fetch(path, { headers });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

async function prestigePost<T>(path: string, body: unknown): Promise<T> {
  const headers = await getAuthHeader();
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

async function prestigePut<T>(path: string, body: unknown): Promise<T> {
  const headers = await getAuthHeader();
  const res = await fetch(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

import type {
  Order,
  PrestigeAttendee,
  PrestigeEvent,
  PrestigeStats,
  PaymentConfig,
  ConfirmPaymentResponse,
  SendTicketResponse,
  UpsertPaymentConfigRequest,
} from "@shared/api";

function eventQuery(eventId?: string) {
  return eventId ? `eventId=${encodeURIComponent(eventId)}` : "";
}

export async function fetchPrestigeStats(eventId?: string): Promise<PrestigeStats> {
  const q = eventQuery(eventId);
  return prestigeGet<PrestigeStats>(`/api/prestige/stats${q ? `?${q}` : ""}`);
}

export async function fetchPrestigeOrders(
  status?: "pending" | "confirmed" | "sent" | "all",
  eventId?: string,
): Promise<Order[]> {
  const parts = [status && status !== "all" ? `status=${status}` : "", eventQuery(eventId)].filter(Boolean);
  const data = await prestigeGet<{ orders: Order[] }>(`/api/prestige/orders${parts.length ? `?${parts.join("&")}` : ""}`);
  return data.orders;
}

export async function fetchPrestigeAttendees(eventId?: string): Promise<PrestigeAttendee[]> {
  const q = eventQuery(eventId);
  const data = await prestigeGet<{ tickets: PrestigeAttendee[] }>(`/api/prestige/attendees${q ? `?${q}` : ""}`);
  return data.tickets;
}

export async function fetchPrestigeEvents(): Promise<PrestigeEvent[]> {
  const data = await prestigeGet<{ events: PrestigeEvent[] }>("/api/prestige/events");
  return data.events;
}

export async function fetchPrestigeOrder(orderId: string): Promise<Order> {
  const data = await prestigeGet<{ order: Order }>(`/api/prestige/orders?orderId=${orderId}`);
  return data.order;
}

export async function confirmPrestigePayment(orderId: string): Promise<ConfirmPaymentResponse> {
  return prestigePost<ConfirmPaymentResponse>("/api/prestige/orders", { action: 'confirm', orderId });
}

export async function markPrestigeNotFound(orderId: string, note?: string): Promise<void> {
  await prestigePost("/api/prestige/orders", { action: 'notFound', orderId, note });
}

export async function sendPrestigeTicket(orderId: string): Promise<SendTicketResponse> {
  return prestigePost<SendTicketResponse>("/api/prestige/orders", { action: 'send', orderId });
}

export async function generatePrestigeTickets(orderId: string): Promise<{ success: boolean; message: string }> {
  return prestigePost("/api/prestige/orders", { action: 'generateTickets', orderId });
}

export async function savePrestigePaymentConfig(
  req: UpsertPaymentConfigRequest,
): Promise<void> {
  await prestigePut("/api/prestige/payment-config", req);
}

export async function fetchPaymentConfig(eventSlug: string, asAdmin = false): Promise<PaymentConfig | null> {
  const headers = asAdmin ? await authHeader() : {};
  const data = await fetch(`/api/payment-config/${eventSlug}`, { headers })
    .then((r) => r.json() as Promise<{ config: PaymentConfig | null }>)
    .catch(() => ({ config: null }));
  return data.config;
}

export function subscribeToPrestigeOrders(onChange: () => void) {
  if (!supabase) return () => undefined;
  const channel = supabase
    .channel("prestige-orders-realtime")
    .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "tickets" }, onChange)
    .subscribe();
  return () => { void supabase.removeChannel(channel); };
}

// ── Campaigns (admin CRUD) ──────────────────────────────────────────────────

export type AdminCampaign = {
  id: string;
  slug: string;
  name: string;
  short_description: string | null;
  description: string | null;
  poster_path: string | null;
  status: "draft" | "published" | "archived";
  sort_order: number;
  company_id?: string | null;
  banner_url?: string | null;
  banner_video_url?: string | null;
  accent?: string | null;
  end_date?: string | null;
  finished_at?: string | null;
  finished?: boolean;
  events?: AdminEvent[];
};

export async function getAdminCampaigns(): Promise<AdminCampaign[]> {
  const data = await adminGet<{ campaigns: AdminCampaign[] }>("/api/admin/campaigns");
  return data.campaigns;
}

export async function createAdminCampaign(input: Partial<AdminCampaign>): Promise<AdminCampaign> {
  const data = await adminPost<{ campaign: AdminCampaign }>("/api/admin/campaigns", input);
  return data.campaign;
}

export async function saveAdminCampaign(id: string, input: Partial<AdminCampaign>): Promise<AdminCampaign> {
  const data = await adminPut<{ campaign: AdminCampaign }>(`/api/admin/campaigns/${id}`, input);
  return data.campaign;
}

export async function deleteAdminCampaign(id: string): Promise<void> {
  await adminDelete(`/api/admin/campaigns/${id}`);
}

export async function attachEventToCampaign(campaignId: string, eventId: string): Promise<void> {
  await adminPost(`/api/admin/campaigns/${campaignId}/events`, { eventId });
}

export async function detachEventFromCampaign(campaignId: string, eventId: string): Promise<void> {
  await adminDelete(`/api/admin/campaigns/${campaignId}/events/${eventId}`);
}

// ── Site settings (maintenance mode etc.) ───────────────────────────────────

export type SiteSettings = Record<string, unknown>;

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!supabase) return {};
  const { data, error } = await supabase.from("site_settings").select("key, value");
  if (error || !data) return {};
  const out: SiteSettings = {};
  for (const row of data) out[row.key] = row.value;
  return out;
}

export async function saveSiteSettings(patch: SiteSettings): Promise<void> {
  await adminPut("/api/x/admin/site-settings", patch);
}

export const MAX_VIDEO_MB = 25;

/** Uploads a background video straight to storage and returns its public link. */
export async function uploadBackgroundVideo(file: File): Promise<string> {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (!["mp4", "webm", "mov"].includes(ext)) throw new Error("Choose an .mp4, .webm or .mov video");
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
    throw new Error(`That video is ${(file.size / 1048576).toFixed(1)} MB. Keep it under ${MAX_VIDEO_MB} MB (ideally under 8 MB).`);
  }
  if (!supabase) throw new Error("Storage is not configured");
  const slot = await adminPost<{ path: string; token: string; publicUrl: string }>(
    "/api/x/admin/video-upload-url", { ext },
  );
  const { error } = await supabase.storage
    .from("event-posters")
    .uploadToSignedUrl(slot.path, slot.token, file, { contentType: file.type || `video/${ext}` });
  if (error) throw new Error(error.message);
  return slot.publicUrl;
}

export const MAX_CREATIVE_MB = 5;

/** Uploads a creative (picture from a past event) and returns its public link. */
export async function uploadCreativeImage(file: File): Promise<string> {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (!["jpg", "jpeg", "png", "webp"].includes(ext)) throw new Error("Choose a .jpg, .png or .webp picture");
  if (file.size > MAX_CREATIVE_MB * 1024 * 1024) {
    throw new Error(`That picture is ${(file.size / 1048576).toFixed(1)} MB. Keep it under ${MAX_CREATIVE_MB} MB.`);
  }
  if (!supabase) throw new Error("Storage is not configured");
  const slot = await adminPost<{ path: string; token: string; publicUrl: string }>(
    "/api/x/admin/video-upload-url", { ext },
  );
  const { error } = await supabase.storage
    .from("event-posters")
    .uploadToSignedUrl(slot.path, slot.token, file, { contentType: file.type || `image/${ext === "jpg" ? "jpeg" : ext}` });
  if (error) throw new Error(error.message);
  return slot.publicUrl;
}

// ── Creator / discount codes (server side, see api/index.ts) ───────────────

export type DiscountRow = {
  id: string;
  code: string;
  creator_name: string;
  event_id: string | null;
  event_name: string | null;
  amount_kes: number;
  usage_limit: number | null;
  uses_count: number;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  orders_count: number;
  tickets: number;
  discount_total: number;
  net_total: number;
  gate_uses: number;
};

export type DiscountInput = {
  code?: string;
  creator_name?: string;
  amount_kes?: number;
  usage_limit?: number | null;
  starts_at?: string | null;
  ends_at?: string | null;
  event_id?: string | null;
  is_active?: boolean;
};

export type DiscountCheck =
  | { valid: true; creator: string; amountKes: number; code: string; usesLeft: number | null }
  | { valid: false; message: string };

export async function getDiscountReport(eventId?: string | null): Promise<DiscountRow[]> {
  const q = eventId ? `?eventId=${encodeURIComponent(eventId)}` : "";
  const data = await adminGet<{ codes: DiscountRow[] }>(`/api/x/admin/discount-report${q}`);
  return data.codes;
}

export async function createDiscountCode(input: DiscountInput): Promise<void> {
  await adminPost("/api/x/admin/discount-codes", input);
}

export async function updateDiscountCode(id: string, input: DiscountInput): Promise<void> {
  await adminPut(`/api/x/admin/discount-codes/${id}`, input);
}

export async function deleteDiscountCode(id: string): Promise<void> {
  await adminDelete(`/api/x/admin/discount-codes/${id}`);
}

export async function checkDiscountCode(code: string, eventId: string): Promise<DiscountCheck> {
  return adminPost<DiscountCheck>("/api/x/admin/discount-check", { code, eventId });
}

export async function redeemDiscountAtGate(code: string, eventId: string): Promise<DiscountCheck> {
  return adminPost<DiscountCheck>("/api/x/admin/discount-redeem", { code, eventId });
}

// ── Movies and showtimes (server side, see api/index.ts) ───────────────────

export type MovieLook = "desert" | "heroic" | "noir" | "midnight" | "ember";

export type MovieRow = {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  synopsis: string | null;
  poster_url: string | null;
  backdrop_url: string | null;
  backdrop_video_url: string | null;
  trailer_url: string | null;
  rating: string | null;
  runtime_min: number | null;
  genres: string | null;
  look: MovieLook;
  accent: string | null;
  is_published: boolean;
  created_at: string;
};

export type ShowtimeRow = {
  id: string;
  movie_id: string;
  slug: string;
  event_date: string | null;
  start_time: string | null;
  status: string;
  ticket_prefix: string | null;
};

export type MovieInput = Partial<Omit<MovieRow, "id" | "slug" | "created_at">>;

export type TemplateEvent = { id: string; name: string; event_date: string | null; start_time: string | null; status: string; movie_id: string | null };

export async function getAdminMovies(): Promise<{ movies: MovieRow[]; showtimes: ShowtimeRow[]; templates: TemplateEvent[] }> {
  return adminGet("/api/x/admin/movies");
}

export async function createAdminMovie(input: MovieInput & { title: string }): Promise<MovieRow> {
  return (await adminPost<{ movie: MovieRow }>("/api/x/admin/movies", input)).movie;
}

export async function saveAdminMovie(id: string, input: MovieInput): Promise<MovieRow> {
  return (await adminPut<{ movie: MovieRow }>(`/api/x/admin/movies/${id}`, input)).movie;
}

export async function deleteAdminMovie(id: string): Promise<void> {
  await adminDelete(`/api/x/admin/movies/${id}`);
}

export async function addShowtimes(
  movieId: string,
  templateEventId: string,
  shows: { date: string; start_time: string }[],
): Promise<number> {
  const r = await adminPost<{ created: unknown[] }>("/api/x/admin/showtimes", { movieId, templateEventId, shows });
  return r.created.length;
}


// ── Who is signed in (hili_admin, prestige_admin, company_admin or user) ─────

export type Me = { role: "hili_admin" | "prestige_admin" | "company_admin" | "user"; email: string; companyIds?: string[] };

export async function getMe(): Promise<Me> {
  return adminGet<Me>("/api/admin/me");
}

// ── Companies ────────────────────────────────────────────────────────────────

export type CompanyRow = {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  contact_email: string | null;
  staff: string[];
};

export async function getAdminCompanies(): Promise<CompanyRow[]> {
  const data = await adminGet<{ companies: CompanyRow[] }>("/api/x/admin/companies");
  return data.companies;
}
export async function createAdminCompany(input: { name: string; logo_url?: string | null; contact_email?: string | null; staff?: string[] }): Promise<CompanyRow> {
  const data = await adminPost<{ company: CompanyRow }>("/api/x/admin/companies", input);
  return data.company;
}
export async function saveAdminCompany(id: string, input: Partial<{ name: string; logo_url: string | null; contact_email: string | null; staff: string[] }>): Promise<CompanyRow> {
  const data = await adminPut<{ company: CompanyRow }>(`/api/x/admin/companies/${id}`, input);
  return data.company;
}
export async function deleteAdminCompany(id: string): Promise<void> {
  await adminDelete(`/api/x/admin/companies/${id}`);
}

/** Public: companies for the logo strip and campaign cards. */
export async function getPublicCompanies(): Promise<Pick<CompanyRow, "id" | "slug" | "name" | "logo_url">[]> {
  if (!supabase) return [];
  const { data } = await supabase.from("companies").select("id, slug, name, logo_url").order("name");
  return data ?? [];
}

// ── Creatives ────────────────────────────────────────────────────────────────

export type CreativeItem = {
  id: string;
  name: string;
  craft: string;
  work: string | null;
  color: string | null;
  photo_url: string | null;
  sort_order: number;
};

/** Public: the Creatives page. */
export async function getCreatives(): Promise<CreativeItem[]> {
  if (!supabase) return [];
  const { data } = await supabase.from("creatives").select("*").order("sort_order").order("created_at");
  return (data as CreativeItem[]) ?? [];
}
export async function createAdminCreative(input: Partial<CreativeItem> & { name: string }): Promise<CreativeItem> {
  const data = await adminPost<{ creative: CreativeItem }>("/api/x/admin/creatives", input);
  return data.creative;
}
export async function saveAdminCreative(id: string, input: Partial<CreativeItem>): Promise<CreativeItem> {
  const data = await adminPut<{ creative: CreativeItem }>(`/api/x/admin/creatives/${id}`, input);
  return data.creative;
}
export async function deleteAdminCreative(id: string): Promise<void> {
  await adminDelete(`/api/x/admin/creatives/${id}`);
}
export async function reorderAdminCreatives(ids: string[]): Promise<void> {
  await adminPut("/api/x/admin/creatives/order", { ids });
}

// ── Contact form and inbox ───────────────────────────────────────────────────

export async function sendContactMessage(input: { name: string; company?: string; contact: string; message?: string; website?: string }): Promise<void> {
  const res = await fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? "Could not send that just now. Please try again in a moment.");
  }
}

export type ContactMessage = { id: string; name: string; company: string | null; contact: string; message: string | null; handled: boolean; created_at: string };

export async function getContactMessages(): Promise<ContactMessage[]> {
  const data = await adminGet<{ messages: ContactMessage[] }>("/api/x/admin/contact-messages");
  return data.messages;
}
export async function markContactHandled(id: string, handled: boolean): Promise<void> {
  await adminPut(`/api/x/admin/contact-messages/${id}`, { handled });
}

// ── Creator passes (Hili admin) ───────────────────────────────────────────────

export type PassResult = { eventId: string; eventName: string; ok: boolean; orderId?: string; seat?: string | null; error?: string };
export type CreatorPassRow = {
  id: string;
  order_number: string;
  purchaser_name: string;
  purchaser_email: string;
  status: string;
  created_at: string;
  pass_note: string | null;
  event: { name: string; campaign: { name: string } | null } | null;
  tickets: { ticket_number: string; seat_label: string | null }[];
};

export async function issueCreatorPass(input: {
  name: string; email?: string; note?: string; seat?: string;
  scope: "event" | "campaign"; eventId?: string; campaignId?: string;
}): Promise<PassResult[]> {
  const data = await adminPost<{ results: PassResult[] }>("/api/x/admin/creator-passes", input);
  return data.results;
}
export async function getCreatorPasses(): Promise<CreatorPassRow[]> {
  const data = await adminGet<{ passes: CreatorPassRow[] }>("/api/x/admin/creator-passes");
  return data.passes;
}
export async function cancelCreatorPass(orderId: string): Promise<void> {
  await adminDelete(`/api/x/admin/creator-passes/${orderId}`);
}
