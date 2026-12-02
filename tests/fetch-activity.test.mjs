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

test("collect puts the last ListenBrainz track with GitHub, 5 in total, newest first, without a key", async () => {
  const urls = [];
  const f = async (url, opts) => { urls.push([url, opts]); return route({ "api.github.com": many, "api.listenbrainz.org": newer })(url); };
  const { items } = await collect(f, { items: [] }, {});
  assert.equal(items.length, 5);
  assert.equal(items[0].source, "ListenBrainz");
  assert.equal(items.filter((i) => i.source !== "GitHub").length, 1);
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
