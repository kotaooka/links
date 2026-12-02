import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const GITHUB_USER = "kotaooka";
export const LISTENBRAINZ_USER = "kotaooka";

export function parseRepos(repos, limit = 5) {
  return repos
    .filter((r) => !r.fork && !r.archived && !r.private)
    .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
    .slice(0, limit)
    .map((r) => ({ source: "GitHub", action: "Updated", title: r.name, url: r.html_url, date: r.pushed_at }));
}

export function parseListenBrainz(body, limit = 1) {
  const listens = Array.isArray(body?.payload?.listens) ? body.payload.listens : [];
  return listens
    .filter((l) => l?.listened_at && l.track_metadata?.track_name && l.track_metadata?.artist_name)
    .slice(0, limit)
    .map((l) => ({
      source: "ListenBrainz",
      action: "Listened",
      title: `${l.track_metadata.artist_name} — ${l.track_metadata.track_name}`,
      url: `https://listenbrainz.org/user/${LISTENBRAINZ_USER}/`,
      date: new Date(Number(l.listened_at) * 1000).toISOString(),
    }));
}

export function merge(lists, limit = 5) {
  return lists
    .flat()
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, limit);
}

async function listenBrainzItems(fetchImpl) {
  const r = await fetchImpl(`https://api.listenbrainz.org/1/user/${LISTENBRAINZ_USER}/listens?count=5`, { headers: { "user-agent": "links-activity" } });
  if (!r.ok) throw new Error(`status ${r.status}`);
  const items = parseListenBrainz(await r.json());
  if (items.length === 0) throw new Error("no listens");
  return items;
}

export async function collect(fetchImpl = fetch, previous = { items: [] }) {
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
  let lb;
  try {
    lb = await listenBrainzItems(fetchImpl);
  } catch (e) {
    console.warn(`ListenBrainz: ${e.message}. Keeping previous items.`);
    lb = (previous.items || []).filter((i) => i.source === "ListenBrainz");
  }
  return { items: merge([lb, gh.slice(0, 5 - lb.length)]) };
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
