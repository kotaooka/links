import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const GITHUB_USER = "kotaooka";
export const LASTFM_USER = "kotaooka";

export function parseRepos(repos, limit = 5) {
  return repos
    .filter((r) => !r.fork && !r.archived && !r.private)
    .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
    .slice(0, limit)
    .map((r) => ({ source: "GitHub", action: "Updated", title: r.name, url: r.html_url, date: r.pushed_at }));
}

export function parseLastfm(body, limit = 1) {
  const raw = body?.recenttracks?.track;
  const tracks = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return tracks
    .filter((t) => t?.date?.uts && t.name && t.url)
    .slice(0, limit)
    .map((t) => ({
      source: "Last.fm",
      action: "Listened",
      title: `${t.artist?.["#text"] || t.artist?.name || ""} — ${t.name}`,
      url: t.url,
      date: new Date(Number(t.date.uts) * 1000).toISOString(),
    }));
}

export function merge(lists, limit = 5) {
  return lists
    .flat()
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, limit);
}

async function lastfmItems(fetchImpl, env) {
  if (!env.LASTFM_API_KEY) throw new Error("no LASTFM_API_KEY");
  const q = new URLSearchParams({ method: "user.getrecenttracks", user: LASTFM_USER, api_key: env.LASTFM_API_KEY, format: "json", limit: "5" });
  const r = await fetchImpl(`https://ws.audioscrobbler.com/2.0/?${q}`, { headers: { "user-agent": "links-activity" } });
  if (!r.ok) throw new Error(`status ${r.status}`);
  const items = parseLastfm(await r.json());
  if (items.length === 0) throw new Error("no tracks");
  return items;
}

export async function collect(fetchImpl = fetch, previous = { items: [] }, env = process.env) {
  let gh;
  try {
    const r = await fetchImpl(`https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=30`, {
      headers: {
        accept: "application/vnd.github+json",
        "user-agent": "links-activity",
        ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      },
    });
    if (!r.ok) throw new Error(`GitHub ${r.status}`);
    gh = parseRepos(await r.json());
  } catch (e) {
    console.warn(`GitHub: ${e.message}. Keeping previous items.`);
    gh = (previous.items || []).filter((i) => i.source === "GitHub");
  }
  let lf;
  try {
    lf = await lastfmItems(fetchImpl, env);
  } catch (e) {
    console.warn(`Last.fm: ${e.message}. Keeping previous items.`);
    lf = (previous.items || []).filter((i) => i.source === "Last.fm");
  }
  return { items: merge([lf, gh.slice(0, 5 - lf.length)]) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2] || "data/activity.json";
  let previous = { items: [] };
  try {
    previous = JSON.parse(await readFile(file, "utf8"));
  } catch {}
  const next = await collect(fetch, previous);
  const out = JSON.stringify(next, null, 2) + "\n";
  if (out !== JSON.stringify(previous, null, 2) + "\n") await writeFile(file, out);
  console.log(`${next.items.length} items`);
}
