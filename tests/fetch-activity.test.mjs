import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRepos, collect } from "../scripts/fetch-activity.mjs";

const repos = [
  { name: "old", fork: false, archived: false, private: false, pushed_at: "2026-01-01T00:00:00Z", html_url: "https://github.com/k/old" },
  { name: "forked", fork: true, archived: false, private: false, pushed_at: "2026-12-01T00:00:00Z", html_url: "https://github.com/k/forked" },
  { name: "new", fork: false, archived: false, private: false, pushed_at: "2026-11-30T00:00:00Z", html_url: "https://github.com/k/new" },
  { name: "arch", fork: false, archived: true, private: false, pushed_at: "2026-11-29T00:00:00Z", html_url: "https://github.com/k/arch" },
];

const many = Array.from({ length: 8 }, (_, i) => ({
  name: `r${i}`, fork: false, archived: false, private: false,
  pushed_at: `2026-11-0${i + 1}T00:00:00Z`, html_url: `https://github.com/k/r${i}`,
}));

test("parseRepos skips forks and archived, newest first", () => {
  assert.deepEqual(parseRepos(repos).map((r) => r.title), ["new", "old"]);
});

test("parseRepos keeps the 5 newest", () => {
  assert.deepEqual(parseRepos(many).map((r) => r.title), ["r7", "r6", "r5", "r4", "r3"]);
});

const ok = (body) => ({ ok: true, status: 200, json: async () => body });

test("collect shows GitHub only and never asks YouTube", async () => {
  const urls = [];
  const f = async (url) => { urls.push(url); return ok(many); };
  const { items } = await collect(f, { items: [] }, {});
  assert.equal(items.length, 5);
  assert.ok(items.every((i) => i.source === "GitHub"));
  assert.ok(urls.every((u) => !u.includes("youtube")));
});

test("collect keeps previous GitHub items on failure and drops old YouTube items", async () => {
  const previous = { items: [
    { source: "GitHub", action: "Updated", title: "Kept", url: "https://github.com/k/kept", date: "2025-01-01T00:00:00Z" },
    { source: "YouTube", action: "Uploaded", title: "Gone", url: "https://www.youtube.com/watch?v=g", date: "2025-02-01T00:00:00Z" },
  ] };
  const down = async () => { throw new Error("offline"); };
  const { items } = await collect(down, previous, {});
  assert.deepEqual(items.map((i) => i.title), ["Kept"]);
  const fine = await collect(async () => ok(repos), previous, {});
  assert.ok(fine.items.every((i) => i.source === "GitHub"));
});

import { parseListenBrainz } from "../scripts/fetch-activity.mjs";

const lb = { payload: { count: 2, listens: [
  { listened_at: 1764658800, track_metadata: { artist_name: "Sakanaction", track_name: "Shin Takarajima" } },
  { listened_at: 1764600000, track_metadata: { artist_name: "Older", track_name: "Song" } },
] } };

test("parseListenBrainz returns the last listened track", () => {
  assert.deepEqual(parseListenBrainz(lb), [{
    source: "ListenBrainz", action: "Listened", title: "Sakanaction — Shin Takarajima",
    url: "https://listenbrainz.org/user/kotaooka/", date: "2025-12-02T07:00:00.000Z",
  }]);
});

test("parseListenBrainz handles empty and broken data", () => {
  assert.deepEqual(parseListenBrainz({ payload: { count: 0, listens: [] } }), []);
  assert.deepEqual(parseListenBrainz({ code: 404, error: "Cannot find user" }), []);
  assert.deepEqual(parseListenBrainz({ payload: { listens: [{ listened_at: 1, track_metadata: {} }] } }), []);
});

const route = (map) => async (url) => {
  for (const [k, v] of Object.entries(map)) if (url.includes(k)) {
    if (v instanceof Error) throw v;
    return ok(v);
  }
  throw new Error(`unexpected ${url}`);
};

const newer = { payload: { listens: [{ listened_at: Math.floor(Date.parse("2026-12-01T00:00:00Z") / 1000), track_metadata: { artist_name: "A", track_name: "B" } }] } };

test("collect returns the last ListenBrainz track and the 5 newest GitHub repos, without a key", async () => {
  const urls = [];
  const f = async (url, opts) => { urls.push([url, opts]); return route({ "api.github.com": many, "api.listenbrainz.org": newer })(url); };
  const { items } = await collect(f, { items: [] }, {});
  assert.equal(items.length, 6);
  assert.equal(items.filter((i) => i.source === "ListenBrainz").length, 1);
  assert.deepEqual(items.filter((i) => i.source === "GitHub").map((i) => i.title), ["r7", "r6", "r5", "r4", "r3"]);
  const [lbUrl, lbOpts] = urls.find(([u]) => u.includes("listenbrainz"));
  assert.equal(lbUrl, "https://api.listenbrainz.org/1/user/kotaooka/listens?count=5");
  assert.ok(!JSON.stringify(lbOpts).toLowerCase().includes("authorization"));
});

test("collect keeps the previous ListenBrainz item when it fails or has no listens, and drops Last.fm items", async () => {
  const prevItem = { source: "ListenBrainz", action: "Listened", title: "A — B", url: "https://listenbrainz.org/user/kotaooka/", date: "2026-11-30T12:00:00Z" };
  const lastfm = { source: "Last.fm", action: "Listened", title: "X — Y", url: "https://www.last.fm/music/X/_/Y", date: "2026-11-30T13:00:00Z" };
  const previous = { items: [prevItem, lastfm] };
  const down = await collect(route({ "api.github.com": many, "api.listenbrainz.org": new Error("offline") }), previous, {});
  assert.deepEqual(down.items.filter((i) => i.source !== "GitHub"), [prevItem]);
  const empty = await collect(route({ "api.github.com": many, "api.listenbrainz.org": { payload: { count: 0, listens: [] } } }), previous, {});
  assert.deepEqual(empty.items.filter((i) => i.source !== "GitHub"), [prevItem]);
});

test("parseRepos keeps the description, trimmed and short", () => {
  const r = { name: "x", fork: false, archived: false, private: false, pushed_at: "2026-11-30T00:00:00Z", html_url: "https://github.com/k/x" };
  assert.equal(parseRepos([{ ...r, description: "  A tool  " }])[0].desc, "A tool");
  assert.equal(parseRepos([{ ...r, description: null }])[0].desc, "");
  assert.equal(parseRepos([{ ...r, description: "a".repeat(200) }])[0].desc.length, 100);
});

const MBID = "b1570453-a04f-4fe2-b311-84f65d03688b";
const withCover = (extra = {}) => ({ payload: { listens: [{
  listened_at: Math.floor(Date.parse("2026-12-01T00:00:00Z") / 1000),
  track_metadata: { artist_name: "A", track_name: "B", mbid_mapping: { caa_id: 43318673567, caa_release_mbid: MBID, ...extra } },
}] } });
const image = (type = "image/jpeg", size = 2000) => ({
  ok: true, status: 200, headers: { get: (k) => (k.toLowerCase() === "content-type" ? type : null) },
  arrayBuffer: async () => new Uint8Array(size).buffer,
});
const routeAll = (map) => async (url) => {
  for (const [k, v] of Object.entries(map)) if (url.includes(k)) {
    if (v instanceof Error) throw v;
    return typeof v === "function" ? v() : ok(v);
  }
  throw new Error(`unexpected ${url}`);
};

test("parseListenBrainz builds the cover URL only from well-formed ids", () => {
  assert.equal(parseListenBrainz(withCover())[0].coverUrl, `https://coverartarchive.org/release/${MBID}/43318673567-250.jpg`);
  assert.equal(parseListenBrainz(withCover({ caa_release_mbid: "../../evil" }))[0].coverUrl, undefined);
  assert.equal(parseListenBrainz(withCover({ caa_id: "1/2" }))[0].coverUrl, undefined);
  assert.equal(parseListenBrainz(lb)[0].coverUrl, undefined);
});

test("collect saves the cover next to the data and points the item at it", async () => {
  const saved = [];
  const save = async (name, bytes) => saved.push([name, bytes.byteLength]);
  const urls = [];
  const f = async (url) => { urls.push(url); return routeAll({ "api.github.com": many, "api.listenbrainz.org": withCover(), "coverartarchive.org": () => image() })(url); };
  const { items } = await collect(f, { items: [] }, { saveImage: save });
  const track = items.find((i) => i.source === "ListenBrainz");
  assert.equal(track.image, "data/cover-43318673567.jpg");
  assert.equal(track.coverUrl, undefined);
  assert.deepEqual(saved, [["cover-43318673567.jpg", 2000]]);
  assert.ok(urls.includes(`https://coverartarchive.org/release/${MBID}/43318673567-250.jpg`));
});

test("collect leaves out the cover when it fails, is not a JPEG or is too big", async () => {
  for (const cover of [new Error("offline"), () => image("text/html"), () => image("image/jpeg", 400000)]) {
    const saved = [];
    const { items } = await collect(routeAll({ "api.github.com": many, "api.listenbrainz.org": withCover(), "coverartarchive.org": cover }), { items: [] }, { saveImage: async (n) => saved.push(n) });
    const track = items.find((i) => i.source === "ListenBrainz");
    assert.equal(track.title, "A — B");
    assert.equal(track.image, undefined);
    assert.deepEqual(saved, []);
  }
});

test("collect drops the old cover from a kept previous item, since the file is not carried over", async () => {
  const prevItem = { source: "ListenBrainz", action: "Listened", title: "A — B", url: "https://listenbrainz.org/user/kotaooka/", date: "2026-11-30T12:00:00Z", image: "data/cover-1.jpg" };
  const { items } = await collect(routeAll({ "api.github.com": many, "api.listenbrainz.org": new Error("offline") }), { items: [prevItem] }, { saveImage: async () => {} });
  const track = items.find((i) => i.source === "ListenBrainz");
  assert.equal(track.image, undefined);
  assert.equal(track.title, "A — B");
});

import { parseMal } from "../scripts/fetch-activity.mjs";

const malRss = `<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel>
<title>kotaooka&apos;s Manga</title>
<item><title>Hirayasumi - Manga</title><link>https://myanimelist.net/manga/137303/Hirayasumi</link>
<description><![CDATA[Reading - 104 of 104 chapters]]></description><pubDate>Sat, 28 Nov 2026 00:35:28 -0800</pubDate></item>
<item><title>Tom &amp; Jerry&apos;s - Manga</title><link>https://myanimelist.net/manga/1/X</link>
<description><![CDATA[Completed - 12 of 12 chapters]]></description><pubDate>Thu, 26 Nov 2026 04:27:15 -0800</pubDate></item>
</channel></rss>`;

test("parseMal returns the most recently updated manga", () => {
  assert.deepEqual(parseMal(malRss), [{
    source: "MyAnimeList", action: "Reading ch. 104", title: "Hirayasumi",
    url: "https://myanimelist.net/manga/137303/Hirayasumi", date: "2026-11-28T08:35:28.000Z",
  }]);
});

test("parseMal decodes entities, skips bad links and handles junk", () => {
  const second = malRss.replace(/<item>[\s\S]*?<\/item>/, "");
  assert.equal(parseMal(second)[0].title, "Tom & Jerry's");
  assert.equal(parseMal(second)[0].action, "Completed ch. 12");
  const evil = malRss.replace("https://myanimelist.net/manga/137303/Hirayasumi", "javascript:alert(1)");
  assert.equal(parseMal(evil)[0].title, "Tom & Jerry's");
  assert.deepEqual(parseMal("<html>Blocked</html>"), []);
  assert.deepEqual(parseMal(""), []);
  const noCh = malRss.replace("Reading - 104 of 104 chapters", "Plan to Read - 0 of ? chapters");
  assert.equal(parseMal(noCh)[0].action, "Plan to Read");
});

const text = (body) => ({ ok: true, status: 200, text: async () => body, json: async () => JSON.parse(body) });

test("collect adds the manga, asks the MAL feed for kotaooka, and keeps the previous one on failure", async () => {
  const urls = [];
  const f = async (url) => {
    urls.push(url);
    if (url.includes("myanimelist.net")) return text(malRss);
    return routeAll({ "api.github.com": many, "api.listenbrainz.org": lb })(url);
  };
  const { items } = await collect(f, { items: [] }, {});
  assert.equal(items.filter((i) => i.source === "MyAnimeList").length, 1);
  assert.ok(urls.includes("https://myanimelist.net/rss.php?type=rm&u=kotaooka"));
  const prev = { source: "MyAnimeList", action: "Reading ch. 1", title: "Old", url: "https://myanimelist.net/manga/1/X", date: "2026-11-01T00:00:00.000Z" };
  const down = await collect(async (url) => {
    if (url.includes("myanimelist.net")) throw new Error("offline");
    return routeAll({ "api.github.com": many, "api.listenbrainz.org": lb })(url);
  }, { items: [prev] }, {});
  assert.deepEqual(down.items.filter((i) => i.source === "MyAnimeList"), [prev]);
});
