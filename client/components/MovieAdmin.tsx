import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Film, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  addShowtimes,
  createAdminMovie,
  deleteAdminMovie,
  getAdminMovies,
  saveAdminMovie,
  uploadBackgroundVideo,
  uploadCreativeImage,
  type MovieLook,
  type MovieRow,
  type ShowtimeRow,
  type TemplateEvent,
} from "@/lib/supabase";
import { LOOKS } from "@/lib/movies";

type Msg = { ok: boolean; text: string } | null;

function ImageField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div>
      <p className="text-xs font-semibold">{label}</p>
      {value && <img src={value} alt="" className="mt-2 h-28 rounded-lg object-cover" />}
      <label className="mt-2 inline-block cursor-pointer rounded-lg border border-black/15 px-3 py-1.5 text-xs font-semibold hover:bg-black/5">
        {busy ? "Uploading…" : value ? "Replace" : "Upload picture"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={busy}
          onChange={async (e) => {
            const f = e.target.files?.[0]; e.target.value = "";
            if (!f) return;
            setBusy(true); setErr("");
            try { onChange(await uploadCreativeImage(f)); } catch (x: any) { setErr(x.message || "Upload failed"); } finally { setBusy(false); }
          }} />
      </label>
      {value && <button type="button" className="ml-2 text-xs underline" onClick={() => onChange("")}>Remove</button>}
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
    </div>
  );
}

function Editor({ movie, onDone, onCancel }: { movie: MovieRow | null; onDone: () => void; onCancel: () => void }) {
  const [d, setD] = useState({
    title: movie?.title ?? "", tagline: movie?.tagline ?? "", synopsis: movie?.synopsis ?? "",
    poster_url: movie?.poster_url ?? "", backdrop_url: movie?.backdrop_url ?? "", backdrop_video_url: movie?.backdrop_video_url ?? "",
    trailer_url: movie?.trailer_url ?? "", rating: movie?.rating ?? "", runtime_min: movie?.runtime_min ? String(movie.runtime_min) : "",
    genres: movie?.genres ?? "", look: (movie?.look ?? "noir") as MovieLook, accent: movie?.accent ?? "", is_published: movie?.is_published ?? false,
  });
  const [busy, setBusy] = useState(false);
  const [vidBusy, setVidBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const set = (k: keyof typeof d, v: string | boolean) => setD((p) => ({ ...p, [k]: v }));

  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      const body = { ...d, runtime_min: d.runtime_min ? Number(d.runtime_min) : null, accent: d.accent || null };
      if (movie) await saveAdminMovie(movie.id, body); else await createAdminMovie(body);
      onDone();
    } catch (e: any) { setMsg({ ok: false, text: e.message || "Could not save" }); } finally { setBusy(false); }
  };

  const field = (label: string, k: keyof typeof d, props: { placeholder?: string; type?: string } = {}) => (
    <label className="block text-xs font-semibold">{label}
      <Input className="mt-1" value={String(d[k])} onChange={(e) => set(k, e.target.value)} {...props} />
    </label>
  );

  return (
    <div className="rounded-3xl border border-black/10 bg-white p-6">
      <h3 className="font-display text-lg font-bold">{movie ? `Edit ${movie.title}` : "Add a movie"}</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {field("Title", "title")}
        {field("Tagline", "tagline", { placeholder: "One line that sells it" })}
        {field("Rating", "rating", { placeholder: "PG-13" })}
        {field("Runtime (minutes)", "runtime_min", { type: "number" })}
        {field("Genres", "genres", { placeholder: "Sci-fi, Adventure" })}
        {field("Trailer link (YouTube or Vimeo)", "trailer_url", { placeholder: "https://youtube.com/..." })}
      </div>
      <label className="mt-4 block text-xs font-semibold">Story
        <textarea className="mt-1 min-h-[96px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={d.synopsis} onChange={(e) => set("synopsis", e.target.value)} />
      </label>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <ImageField label="Poster (tall)" value={d.poster_url} onChange={(v) => set("poster_url", v)} />
        <ImageField label="Wide backdrop (optional)" value={d.backdrop_url} onChange={(v) => set("backdrop_url", v)} />
      </div>
      <div className="mt-4">
        <p className="text-xs font-semibold">Background video (optional, silent loop, up to 20 MB)</p>
        {d.backdrop_video_url && <video src={d.backdrop_video_url} muted loop playsInline autoPlay className="mt-2 h-28 rounded-lg bg-black" />}
        <label className="mt-2 inline-block cursor-pointer rounded-lg border border-black/15 px-3 py-1.5 text-xs font-semibold hover:bg-black/5">
          {vidBusy ? "Uploading…" : d.backdrop_video_url ? "Replace video" : "Upload video"}
          <input type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" disabled={vidBusy}
            onChange={async (e) => {
              const f = e.target.files?.[0]; e.target.value = "";
              if (!f) return;
              setVidBusy(true); setMsg(null);
              try { set("backdrop_video_url", await uploadBackgroundVideo(f)); } catch (x: any) { setMsg({ ok: false, text: x.message }); } finally { setVidBusy(false); }
            }} />
        </label>
        {d.backdrop_video_url && <button type="button" className="ml-2 text-xs underline" onClick={() => set("backdrop_video_url", "")}>Remove</button>}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-semibold">Look of the movie page
          <select value={d.look} onChange={(e) => set("look", e.target.value)} className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
            {(Object.keys(LOOKS) as MovieLook[]).map((k) => <option key={k} value={k}>{LOOKS[k].label}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold">Accent colour (optional)
          <div className="mt-1 flex items-center gap-2">
            <input type="color" value={d.accent || LOOKS[d.look].accent} onChange={(e) => set("accent", e.target.value)} className="h-10 w-12 rounded border border-input" />
            <span className="text-xs text-black/50">{d.accent || "Using the look's own colour"}</span>
            {d.accent && <button type="button" className="text-xs underline" onClick={() => set("accent", "")}>Reset</button>}
          </div>
        </label>
      </div>

      <label className="mt-5 flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={d.is_published} onChange={(e) => set("is_published", e.target.checked)} />
        Show this movie on the website
      </label>

      <div className="mt-5 flex gap-2">
        <Button type="button" disabled={busy || !d.title.trim()} onClick={save}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save movie"}</Button>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
      {msg && <p className="mt-3 flex items-center gap-2 text-sm text-red-700"><AlertTriangle className="h-4 w-4" />{msg.text}</p>}
    </div>
  );
}

function Showtimes({ movie, shows, templates, onAdded }: { movie: MovieRow; shows: ShowtimeRow[]; templates: TemplateEvent[]; onAdded: () => void }) {
  const mine = shows.filter((s) => s.movie_id === movie.id);
  const copyable = templates.filter((t) => t.movie_id === movie.id).concat(templates.filter((t) => t.movie_id !== movie.id));
  const [tpl, setTpl] = useState(copyable[0]?.id ?? "");
  const [rows, setRows] = useState<{ date: string; start_time: string }[]>([{ date: "", start_time: "" }]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  const add = async () => {
    setBusy(true); setMsg(null);
    try {
      const shows = rows.filter((r) => r.date && r.start_time);
      const n = await addShowtimes(movie.id, tpl, shows);
      setMsg({ ok: true, text: n === shows.length ? `${n} showtime${n === 1 ? "" : "s"} added.` : `${n} added. The rest already existed.` });
      setRows([{ date: "", start_time: "" }]);
      onAdded();
    } catch (e: any) { setMsg({ ok: false, text: e.message || "Could not add showtimes" }); } finally { setBusy(false); }
  };

  return (
    <div className="mt-4 rounded-2xl bg-black/[.03] p-4">
      <p className="text-sm font-semibold">Showtimes ({mine.length})</p>
      {mine.length > 0 && (
        <p className="mt-1 text-xs text-black/55">
          {mine.map((s) => `${s.event_date ?? "?"} ${s.start_time?.slice(0, 5) ?? ""}${s.status !== "published" ? " (draft)" : ""}`).join(" · ")}
        </p>
      )}
      {templates.length === 0 ? (
        <p className="mt-3 text-xs text-black/55">To add showtimes, first create one cinema event in the Events tab with the seat map and prices you want. New showtimes copy its hall, prices and sales rules.</p>
      ) : (
        <>
          <label className="mt-3 block text-xs font-semibold">Copy hall, prices and rules from
            <select value={tpl} onChange={(e) => setTpl(e.target.value)} className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
              {copyable.map((t) => <option key={t.id} value={t.id}>{t.name} · {t.event_date ?? "no date"} {t.start_time?.slice(0, 5) ?? ""} ({t.status})</option>)}
            </select>
          </label>
          <div className="mt-3 space-y-2">
            {rows.map((r, i) => (
              <div key={i} className="flex gap-2">
                <Input type="date" value={r.date} onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, date: e.target.value } : x))} />
                <Input type="time" value={r.start_time} onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, start_time: e.target.value } : x))} />
                {rows.length > 1 && <button type="button" aria-label="Remove row" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4 text-black/40" /></button>}
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setRows([...rows, { date: rows.at(-1)?.date ?? "", start_time: "" }])}><Plus className="mr-1 h-3.5 w-3.5" />Another time</Button>
            <Button type="button" size="sm" disabled={busy || !tpl || !rows.some((r) => r.date && r.start_time)} onClick={add}>{busy ? "Adding…" : "Add showtimes"}</Button>
          </div>
          <p className="mt-2 text-xs text-black/45">New showtimes take the movie's title and poster, and start with sales open per the copied rules. Adjust any single one from the Events tab.</p>
        </>
      )}
      {msg && <p className={`mt-3 flex items-center gap-2 text-sm ${msg.ok ? "text-green-800" : "text-red-700"}`}>{msg.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}{msg.text}</p>}
    </div>
  );
}

/** Movies and showtimes. Shared by the Hili admin and the Prestige dashboard. */
export default function MovieAdmin() {
  const [movies, setMovies] = useState<MovieRow[]>([]);
  const [shows, setShows] = useState<ShowtimeRow[]>([]);
  const [templates, setTemplates] = useState<TemplateEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [editing, setEditing] = useState<MovieRow | "new" | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await getAdminMovies();
      setMovies(r.movies); setShows(r.showtimes); setTemplates(r.templates); setErr("");
    } catch (e: any) { setErr(e.message || "Could not load movies"); } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const remove = async (m: MovieRow) => {
    if (!window.confirm(`Delete ${m.title}?`)) return;
    try { await deleteAdminMovie(m.id); await load(); } catch (e: any) { setErr(e.message); }
  };

  if (editing) {
    return <Editor movie={editing === "new" ? null : editing} onCancel={() => setEditing(null)} onDone={() => { setEditing(null); void load(); }} />;
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold"><Film className="h-6 w-6" />Movies</h2>
        <Button type="button" onClick={() => setEditing("new")}><Plus className="mr-1 h-4 w-4" />Add movie</Button>
      </div>
      {err && <p className="mt-3 flex items-center gap-2 text-sm text-red-700"><AlertTriangle className="h-4 w-4" />{err}</p>}
      {loading ? <p className="mt-6 text-sm text-black/40">Loading…</p> : movies.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-black/10 bg-white p-8 text-center">
          <p className="font-display text-lg font-semibold">No movies yet.</p>
          <p className="mt-1 text-sm text-black/50">Add the first one and the website gets its own page for it.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {movies.map((m) => (
            <div key={m.id} className="rounded-3xl border border-black/10 bg-white p-5">
              <div className="flex gap-4">
                {m.poster_url ? <img src={m.poster_url} alt="" className="h-28 w-20 rounded-lg object-cover" /> : <div className="h-28 w-20 rounded-lg bg-black/5" />}
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold">{m.title}</p>
                  <p className="text-xs text-black/50">{[m.rating, m.runtime_min ? `${m.runtime_min} min` : "", m.genres].filter(Boolean).join(" · ")}</p>
                  <p className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${m.is_published ? "bg-green-50 text-green-800" : "bg-black/10 text-black/60"}`}>{m.is_published ? "On the website" : "Hidden"}</p>
                  <div className="mt-2 flex gap-3 text-xs font-semibold">
                    <button type="button" className="underline" onClick={() => setEditing(m)}>Edit</button>
                    {m.is_published && <a className="underline" href={`/movies/${m.slug}`} target="_blank" rel="noreferrer">View page</a>}
                    <button type="button" className="text-black/40 hover:text-red-600" onClick={() => remove(m)}>Delete</button>
                  </div>
                </div>
              </div>
              <Showtimes movie={m} shows={shows} templates={templates} onAdded={load} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
