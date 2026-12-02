import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const GITHUB_USER = "kotaooka";

export function parseRepos(repos, limit = 5) {
  return repos
    .filter((r) => !r.fork && !r.archived && !r.private)
    .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
    .slice(0, limit)
    .map((r) => ({ source: "GitHub", action: "Updated", title: r.name, url: r.html_url, date: r.pushed_at }));
}

export function merge(lists, limit = 5) {
  return lists
    .flat()
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, limit);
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
  return { items: merge([gh]) };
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
