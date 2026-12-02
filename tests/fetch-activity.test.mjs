import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRepos, merge, collect } from "../scripts/fetch-activity.mjs";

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

test("merge sorts by date and limits to 5", () => {
  const items = Array.from({ length: 8 }, (_, i) => ({ date: `2026-01-0${i + 1}T00:00:00Z` }));
  const m = merge([items]);
  assert.equal(m.length, 5);
  assert.equal(m[0].date, "2026-01-08T00:00:00Z");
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

import { parseLastfm } from "../scripts/fetch-activity.mjs";

const lastfm = { recenttracks: { track: [
  { artist: { "#text": "Now Artist" }, name: "Playing", url: "https://www.last.fm/music/Now+Artist/_/Playing", "@attr": { nowplaying: "true" } },
  { artist: { "#text": "Sakanaction" }, name: "Shin Takarajima", url: "https://www.last.fm/music/Sakanaction/_/Shin+Takarajima", date: { uts: "1764658800" } },
  { artist: { "#text": "Older" }, name: "Song", url: "https://www.last.fm/music/Older/_/Song", date: { uts: "1764600000" } },
] } };

test("parseLastfm returns the last finished track, skipping the one playing now", () => {
  assert.deepEqual(parseLastfm(lastfm), [{
    source: "Last.fm", action: "Listened", title: "Sakanaction — Shin Takarajima",
    url: "https://www.last.fm/music/Sakanaction/_/Shin+Takarajima", date: "2025-12-02T07:00:00.000Z",
  }]);
});

test("parseLastfm handles a single track object, empty and broken data", () => {
  const one = { recenttracks: { track: lastfm.recenttracks.track[1] } };
  assert.equal(parseLastfm(one).length, 1);
  assert.deepEqual(parseLastfm({ recenttracks: { track: [] } }), []);
  assert.deepEqual(parseLastfm({ error: 6, message: "bad" }), []);
});

const route = (map) => async (url) => {
  for (const [k, v] of Object.entries(map)) if (url.includes(k)) {
    if (v instanceof Error) throw v;
    return ok(v);
  }
  throw new Error(`unexpected ${url}`);
};

test("collect mixes the last Last.fm track with GitHub, 5 in total, newest first", async () => {
  const urls = [];
  const f = async (url) => { urls.push(url); return route({ "api.github.com": many, "ws.audioscrobbler.com": lastfm })(url); };
  const { items } = await collect(f, { items: [] }, { LASTFM_API_KEY: "k123" });
  assert.equal(items.length, 5);
  assert.equal(items.filter((i) => i.source === "Last.fm").length, 1);
  assert.deepEqual(items.map((i) => Date.parse(i.date)), [...items].map((i) => Date.parse(i.date)).sort((a, b) => b - a));
  const lf = urls.find((u) => u.includes("audioscrobbler"));
  assert.ok(lf.includes("method=user.getrecenttracks") && lf.includes("user=kotaooka") && lf.includes("api_key=k123"));
});

test("collect without a Last.fm key does not ask Last.fm and keeps the previous Last.fm item", async () => {
  const urls = [];
  const prevItem = { source: "Last.fm", action: "Listened", title: "A — B", url: "https://www.last.fm/music/A/_/B", date: "2026-11-30T12:00:00Z" };
  const f = async (url) => { urls.push(url); return ok(many); };
  const { items } = await collect(f, { items: [prevItem] }, {});
  assert.ok(urls.every((u) => !u.includes("audioscrobbler")));
  assert.deepEqual(items.filter((i) => i.source === "Last.fm"), [prevItem]);
});

test("collect keeps the previous Last.fm item when Last.fm fails or returns nothing", async () => {
  const prevItem = { source: "Last.fm", action: "Listened", title: "A — B", url: "https://www.last.fm/music/A/_/B", date: "2026-11-30T12:00:00Z" };
  const down = await collect(route({ "api.github.com": many, "ws.audioscrobbler.com": new Error("offline") }), { items: [prevItem] }, { LASTFM_API_KEY: "k" });
  assert.deepEqual(down.items.filter((i) => i.source === "Last.fm"), [prevItem]);
  const empty = await collect(route({ "api.github.com": many, "ws.audioscrobbler.com": { error: 10, message: "Invalid API key" } }), { items: [prevItem] }, { LASTFM_API_KEY: "k" });
  assert.deepEqual(empty.items.filter((i) => i.source === "Last.fm"), [prevItem]);
});
