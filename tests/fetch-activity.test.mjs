import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRepos, parseYouTube, merge, collect } from "../scripts/fetch-activity.mjs";

const repos = [
  { name: "old", fork: false, archived: false, private: false, pushed_at: "2026-01-01T00:00:00Z", html_url: "https://github.com/k/old" },
  { name: "forked", fork: true, archived: false, private: false, pushed_at: "2026-12-01T00:00:00Z", html_url: "https://github.com/k/forked" },
  { name: "new", fork: false, archived: false, private: false, pushed_at: "2026-11-30T00:00:00Z", html_url: "https://github.com/k/new" },
  { name: "arch", fork: false, archived: true, private: false, pushed_at: "2026-11-29T00:00:00Z", html_url: "https://github.com/k/arch" },
];

const xml = `<feed><entry><title>Clip &amp; Co</title><link rel="alternate" href="https://www.youtube.com/watch?v=a"/><published>2024-05-25T04:08:50+00:00</published></entry>
<entry><title>Older</title><link rel="alternate" href="https://www.youtube.com/watch?v=b"/><published>2023-03-24T15:34:10+00:00</published></entry>
<entry><title>Oldest</title><link rel="alternate" href="https://www.youtube.com/watch?v=c"/><published>2017-01-28T13:18:49+00:00</published></entry></feed>`;

test("parseRepos skips forks and archived, newest first", () => {
  assert.deepEqual(parseRepos(repos).map((r) => r.title), ["new", "old"]);
});

test("parseYouTube reads entries, unescapes, keeps 2 newest", () => {
  const v = parseYouTube(xml);
  assert.deepEqual(v.map((x) => x.title), ["Clip & Co", "Older"]);
  assert.equal(v[0].url, "https://www.youtube.com/watch?v=a");
});

test("merge sorts by date and limits to 5", () => {
  const items = Array.from({ length: 8 }, (_, i) => ({ date: `2026-01-0${i + 1}T00:00:00Z` }));
  const m = merge([items]);
  assert.equal(m.length, 5);
  assert.equal(m[0].date, "2026-01-08T00:00:00Z");
});

const ok = (body, text = false) => ({ ok: true, status: 200, json: async () => body, text: async () => (text ? body : JSON.stringify(body)) });

test("collect uses both sources", async () => {
  const f = async (url) => (url.includes("api.github.com") ? ok(repos) : ok(xml, true));
  const { items } = await collect(f);
  assert.deepEqual(items.map((i) => i.source).sort(), ["GitHub", "GitHub", "YouTube", "YouTube"]);
});

test("collect keeps previous items when a source fails", async () => {
  const previous = { items: [{ source: "YouTube", action: "Uploaded", title: "Kept", url: "https://www.youtube.com/watch?v=k", date: "2025-01-01T00:00:00Z" }] };
  const f = async (url) => (url.includes("api.github.com") ? ok(repos) : { ok: false, status: 500 });
  const { items } = await collect(f, previous);
  assert.ok(items.some((i) => i.title === "Kept"));
  const down = async () => { throw new Error("offline"); };
  const all = await collect(down, previous);
  assert.deepEqual(all.items, previous.items);
});
