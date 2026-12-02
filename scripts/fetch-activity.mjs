import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

export const GITHUB_USER = "kotaooka";
export const LISTENBRAINZ_USER = "kotaooka";

export function parseRepos(repos, limit = 5) {
  return repos
    .filter((r) => !r.fork && !r.archived && !r.private)
    .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
    .slice(0, limit)
    .map((r) => ({ source: "GitHub", action: "Updated", title: r.name, desc: String(r.description || "").trim().slice(0, 100), url: r.html_url, date: r.pushed_at }));
}

export function parseListenBrainz(body, limit = 1) {
  const listens = Array.isArray(body?.payload?.listens) ? body.payload.listens : [];
  return listens
    .filter((l) => l?.listened_at && l.track_metadata?.track_name && l.track_metadata?.artist_name)
    .slice(0, limit)
    .map((l) => {
      const m = l.track_metadata.mbid_mapping || {};
      const mbid = String(m.caa_release_mbid || "");
      const caa = String(m.caa_id || "");
      const item = {
        source: "ListenBrainz",
        action: "Listened",
        title: `${l.track_metadata.artist_name} — ${l.track_metadata.track_name}`,
        url: `https://listenbrainz.org/user/${LISTENBRAINZ_USER}/`,
        date: new Date(Number(l.listened_at) * 1000).toISOString(),
      };
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(mbid) && /^\d{1,20}$/.test(caa)) {
        item.coverUrl = `https://coverartarchive.org/release/${mbid}/${caa}-250.jpg`;
      }
      return item;
    });
}

async function listenBrainzItems(fetchImpl) {
  const r = await fetchImpl(`https://api.listenbrainz.org/1/user/${LISTENBRAINZ_USER}/listens?count=5`, { headers: { "user-agent": "links-activity" } });
  if (!r.ok) throw new Error(`status ${r.status}`);
  const items = parseListenBrainz(await r.json());
  if (items.length === 0) throw new Error("no listens");
  return items;
}

export const MAL_USER = "kotaooka";
const XML_ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decodeXml = (t) =>
  String(t || "")
    .replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1")
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, k) => XML_ENT[k])
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .trim();
const tag = (block, name) => {
  const open = `<${name}>`;
  const i = block.indexOf(open);
  const j = block.indexOf(`</${name}>`, i);
  return i < 0 || j < 0 ? "" : decodeXml(block.slice(i + open.length, j));
};

export function parseMal(xml, limit = 1) {
  const items = String(xml || "").match(/<item>[\s\S]*?<\/item>/g) || [];
  return items
    .map((block) => {
      const url = tag(block, "link");
      const date = Date.parse(tag(block, "pubDate"));
      const title = tag(block, "title").replace(/ - Manga$/, "");
      const m = tag(block, "description").match(/^(.+?) - (\d+) of/);
      const status = m ? m[1].trim() : tag(block, "description").split(" - ")[0].trim();
      const ch = m && Number(m[2]) > 0 ? ` ch. ${m[2]}` : "";
      if (!/^https:\/\/myanimelist\.net\/manga\/\d+\//.test(url) || !title || Number.isNaN(date)) return null;
      return { source: "MyAnimeList", action: `${status}${ch}`, title, url, date: new Date(date).toISOString() };
    })
    .filter(Boolean)
    .slice(0, limit);
}

async function malItems(fetchImpl) {
  const r = await fetchImpl(`https://myanimelist.net/rss.php?type=rm&u=${MAL_USER}`, { headers: { "user-agent": "Mozilla/5.0 (links-activity)" } });
  if (!r.ok) throw new Error(`status ${r.status}`);
  const items = parseMal(await r.text());
  if (items.length === 0) throw new Error("no manga");
  return items;
}

const MAX_COVER = 300 * 1024;

async function attachCover(fetchImpl, item, saveImage) {
  const { coverUrl, ...rest } = item;
  if (!coverUrl || !saveImage) return rest;
  try {
    const r = await fetchImpl(coverUrl, { headers: { "user-agent": "links-activity" } });
    if (!r.ok) throw new Error(`status ${r.status}`);
    if (!String(r.headers.get("content-type") || "").startsWith("image/jpeg")) throw new Error("not a JPEG");
    const bytes = await r.arrayBuffer();
    if (bytes.byteLength > MAX_COVER) throw new Error("too big");
    const name = `cover-${coverUrl.match(/\/(\d+)-250\.jpg$/)[1]}.jpg`;
    await saveImage(name, bytes);
    return { ...rest, image: `data/${name}` };
  } catch (e) {
    console.warn(`Cover: ${e.message}. Showing the track without it.`);
    return rest;
  }
}

export async function collect(fetchImpl = fetch, previous = { items: [] }, { saveImage } = {}) {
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
    lb = await Promise.all((await listenBrainzItems(fetchImpl)).map((i) => attachCover(fetchImpl, i, saveImage)));
  } catch (e) {
    console.warn(`ListenBrainz: ${e.message}. Keeping previous items.`);
    lb = (previous.items || []).filter((i) => i.source === "ListenBrainz").map(({ image, ...rest }) => rest);
  }
  let mal;
  try {
    mal = await malItems(fetchImpl);
  } catch (e) {
    console.warn(`MyAnimeList: ${e.message}. Keeping previous items.`);
    mal = (previous.items || []).filter((i) => i.source === "MyAnimeList");
  }
  return { items: [...lb, ...mal, ...gh] };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2] || "data/activity.json";
  let previous = { items: [] };
  try {
    previous = JSON.parse(await readFile(file, "utf8"));
  } catch {}
  const saveImage = (name, bytes) => writeFile(join(dirname(file), name), new Uint8Array(bytes));
  const next = await collect(fetch, previous, { saveImage });
  const out = JSON.stringify(next, null, 2) + "\n";
  if (out !== JSON.stringify(previous, null, 2) + "\n") await writeFile(file, out);
  console.log(`${next.items.length} items`);
}
