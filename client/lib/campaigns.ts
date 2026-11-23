import { supabase, runFinishCheck } from "./supabase";
import { mapEvent, type HiliEvent } from "./events";

export interface Campaign {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  posterPath: string | null;
  status: "draft" | "published" | "archived";
  sortOrder: number;
  /** Who is running this campaign (e.g. Prestige Cinemas). */
  company: { name: string; slug: string; logoUrl: string | null } | null;
  bannerUrl: string | null;
  bannerVideoUrl: string | null;
  /** Hex colour the campaign page is themed with. */
  accent: string;
  /** Set once the campaign is over. A finished campaign page shows a thank-you instead of tickets. */
  finishedAt: string | null;
  events: HiliEvent[];
}

const CAMPAIGN_SELECT =
  "id, slug, name, short_description, description, poster_path, status, sort_order, banner_url, banner_video_url, accent, finished_at, companies(name, slug, logo_url), events(" +
  "*, ticket_types(*), event_price_brackets(from_seat, price_kes))";

function mapCampaign(row: any): Campaign {
  const rawEvents = Array.isArray(row.events) ? row.events : [];
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortDescription: row.short_description ?? "",
    description: row.description ?? "",
    posterPath: row.poster_path ?? null,
    status: (row.status as Campaign["status"]) ?? "draft",
    sortOrder: row.sort_order ?? 0,
    company: row.companies ? { name: row.companies.name, slug: row.companies.slug, logoUrl: row.companies.logo_url ?? null } : null,
    bannerUrl: row.banner_url ?? null,
    bannerVideoUrl: row.banner_video_url ?? null,
    finishedAt: row.finished_at ?? null,
    accent: /^#[0-9a-fA-F]{6}$/.test(row.accent ?? "") ? row.accent : "#e3c25b",
    events: rawEvents
      .filter((ev: any) => row.finished_at || !ev.finished_at)
      .map((ev: any) => mapEvent(ev, null)),
  };
}

export async function getCampaigns(): Promise<Campaign[]> {
  if (!supabase) return [];
  await runFinishCheck();
  const run = (select: string) =>
    supabase!
      .from("campaigns")
      .select(select)
      .eq("status", "published")
      .is("finished_at", null)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

  let { data, error } = await run(CAMPAIGN_SELECT);
  if (error || !data) {
    // Fall back to a simpler query so one bad column never hides every campaign.
    console.error("Error fetching campaigns, retrying simpler:", error);
    ({ data, error } = await run("*, companies(name, slug, logo_url), events(*, ticket_types(*), event_price_brackets(from_seat, price_kes))"));
  }
  if (error || !data) {
    console.error("Error fetching campaigns:", error);
    throw new Error(error?.message || "Could not load campaigns");
  }
  return (data as any[]).map(mapCampaign);
}

export async function getCampaignBySlug(slug: string): Promise<Campaign | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("campaigns")
    .select(CAMPAIGN_SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !data) {
    if (error) console.error("Error fetching campaign by slug:", slug, error);
    return null;
  }
  return mapCampaign(data);
}

/** Campaigns that have finished, newest first (the "past campaigns" shelf). */
export async function getPastCampaigns(limit = 6): Promise<Campaign[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("campaigns")
    .select(CAMPAIGN_SELECT)
    .eq("status", "published")
    .not("finished_at", "is", null)
    .order("finished_at", { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data.map(mapCampaign);
}
