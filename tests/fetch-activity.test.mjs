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
  const { items } = await collect(f);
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
  const { items } = await collect(down, previous);
  assert.deepEqual(items.map((i) => i.title), ["Kept"]);
  const fine = await collect(async () => ok(repos), previous);
  assert.ok(fine.items.every((i) => i.source === "GitHub"));
});
