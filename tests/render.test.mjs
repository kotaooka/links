import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderGroups, renderActivity, renderQuick, personJsonLd, timeAgo, safeUrl, esc } from "../assets/render.js";

const data = JSON.parse(readFileSync(new URL("../data/links.json", import.meta.url), "utf8"));

const EXPECTED = {
  GitHub: "https://github.com/kotaooka",
  YouTube: "https://www.youtube.com/@kotaooka",
  OverTake: "https://www.overtake.gg/downloads/authors/kotaooka.2253295/",
  "Last.fm": "https://www.last.fm/user/kotaooka",
  "Qobuz Playlist": "https://kotaooka.github.io/qobuz-playlists/",
  SoundCloud: "https://soundcloud.com/user-838688370",
  "TONE.NET": "https://tone.net/amplitube/users/kota_ooka",
  IMDb: "https://www.imdb.com/list/ls4109205248/?sort=release_date%2Casc",
  MyAnimeList: "https://myanimelist.net/mangalist/kotaooka",
  "500px": "https://500px.com/p/kotaooka",
  X: "https://x.com/kotaooka",
  Reddit: "https://www.reddit.com/user/kotaooka/",
  Weibo: "https://weibo.com/u/7381094881",
  Rednote: "https://www.xiaohongshu.com/user/profile/69be473400000000260020c9",
};

test("links.json has the 14 links from the spec with the right URLs", () => {
  const all = data.groups.flatMap((g) => g.links);
  assert.equal(all.length, 14);
  for (const l of all) assert.equal(l.url, EXPECTED[l.label], l.label);
  assert.deepEqual(data.groups.map((g) => g.title), ["Tech", "Music", "Film & Anime", "Photography", "Social"]);
});

test("no eWRC or rally anywhere", () => {
  const raw = readFileSync(new URL("../data/links.json", import.meta.url), "utf8").toLowerCase();
  assert.ok(!raw.includes("ewrc") && !raw.includes("rally"));
});

test("every icon in links.json has a file", () => {
  for (const l of data.groups.flatMap((g) => g.links)) {
    if (l.icon) readFileSync(new URL(`../assets/icons/${l.icon}.svg`, import.meta.url));
    else assert.ok(l.glyph, l.label);
  }
});

test("renderGroups follows the data: adding a link adds an anchor", () => {
  const one = [{ title: "A", color: "#fff", links: [{ label: "One", sub: "s", url: "https://a.example/" }] }];
  assert.equal((renderGroups(one).match(/<a /g) || []).length, 1);
  one[0].links.push({ label: "Two", sub: "s", url: "https://b.example/" });
  const html = renderGroups(one);
  assert.equal((html.match(/<a /g) || []).length, 2);
  assert.ok(html.includes('href="https://b.example/"'));
});

test("renderGroups renders all 14 real links", () => {
  const html = renderGroups(data.groups);
  for (const url of Object.values(EXPECTED)) assert.ok(html.includes(`href="${esc(url)}"`), url);
});

test("escapes text and blocks javascript: urls", () => {
  const html = renderGroups([{ title: "<b>", color: "#fff", links: [{ label: "<img>", sub: "x", url: "javascript:alert(1)" }] }]);
  assert.ok(!html.includes("<img>") && !html.includes("<b>"));
  assert.ok(html.includes('href="#"'));
  assert.equal(safeUrl("https://x.com/a"), "https://x.com/a");
});

test("timeAgo", () => {
  const now = Date.parse("2026-12-02T12:00:00Z");
  assert.equal(timeAgo("2026-12-02T11:59:59Z", now), "just now");
  assert.equal(timeAgo("2026-12-02T10:00:00Z", now), "2 hours ago");
  assert.equal(timeAgo("2026-12-01T12:00:00Z", now), "1 day ago");
  assert.equal(timeAgo("2026-09-02T12:00:00Z", now), "3 months ago");
  assert.equal(timeAgo("2023-12-02T12:00:00Z", now), "3 years ago");
  assert.equal(timeAgo("bad", now), "");
});

test("renderActivity: empty hides", () => {
  assert.equal(renderActivity([]), "");
  assert.equal(renderActivity(undefined), "");
});

test("renderActivity puts the track and GitHub in separate lists, GitHub max 5", () => {
  const now = Date.parse("2026-12-02T12:00:00Z");
  const gh = Array.from({ length: 7 }, (_, i) => ({ source: "GitHub", action: "Updated", title: `r${i}`, url: "https://github.com/x", date: "2026-12-01T12:00:00Z" }));
  const track = { source: "ListenBrainz", action: "Listened", title: "A — B", url: "https://listenbrainz.org/user/kotaooka/", date: "2026-12-02T11:40:00Z" };
  const html = renderActivity([...gh, track], now);
  const listening = html.match(/<div class="act music">([\s\S]*?)<\/ul><\/div>/)[1];
  const github = html.match(/<div class="act gh">([\s\S]*?)<\/ul><\/div>/)[1];
  assert.ok(html.indexOf('class="act music') < html.indexOf('class="act gh"'));
  assert.ok(listening.includes(">Recently listened<span class=\"eq\"") && listening.includes("A — B"));
  assert.equal((listening.match(/<li>/g) || []).length, 1);
  assert.ok(github.includes(">GitHub</h2>"));
  assert.equal((github.match(/<li>/g) || []).length, 5);
  assert.ok(listening.includes("<small>Listened · 20 minutes ago</small>"));
  assert.ok(!html.includes("ListenBrainz ·") && !html.includes("GitHub ·"));
});

test("renderActivity: the Recently listened heading always has the bars, with no time condition", () => {
  const now = Date.parse("2026-12-02T12:00:00Z");
  const t = (date) => [{ source: "ListenBrainz", action: "Listened", title: "A — B", url: "https://listenbrainz.org/user/kotaooka/", date }];
  for (const date of ["2026-12-02T11:50:00Z", "2026-11-01T00:00:00Z"]) {
    const h = renderActivity(t(date), now);
    assert.ok(h.includes('<div class="act music"><h2>Recently listened<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span></h2>'), h);
  }
});

test("renderActivity shows the cover for the track and the description for GitHub", () => {
  const html = renderActivity([
    { source: "ListenBrainz", action: "Listened", title: "A — B", url: "https://listenbrainz.org/user/kotaooka/", date: "2026-12-01T12:00:00Z", image: "data/cover-123.jpg" },
    { source: "GitHub", action: "Updated", title: "links", desc: "My <links> page", url: "https://github.com/kotaooka/links", date: "2026-12-01T12:00:00Z" },
  ]);
  assert.ok(html.includes('<img class="cv" src="data/cover-123.jpg" alt="" width="48" height="48" loading="lazy" decoding="async">'));
  assert.ok(html.includes('<span class="ds">My &lt;links&gt; page</span>'));
});

test("renderActivity ignores cover paths other than data/cover-<digits>.jpg and empty descriptions", () => {
  for (const image of ["https://evil.example/x.jpg", "data/../x.jpg", "javascript:alert(1)", "data/cover-1.png"]) {
    const html = renderActivity([{ source: "ListenBrainz", action: "Listened", title: "A — B", url: "https://listenbrainz.org/", date: "2026-12-01T12:00:00Z", image }]);
    assert.ok(!html.includes("<img"), image);
  }
  const gh = renderActivity([{ source: "GitHub", action: "Updated", title: "r", desc: "", url: "https://github.com/x", date: "2026-12-01T12:00:00Z" }]);
  assert.ok(!gh.includes('class="ds"'));
});

test("renderActivity puts Recently read between listened and GitHub", () => {
  const html = renderActivity([
    { source: "GitHub", action: "Updated", title: "r", url: "https://github.com/x", date: "2026-12-01T12:00:00Z" },
    { source: "MyAnimeList", action: "Reading ch. 104", title: "Hirayasumi", url: "https://myanimelist.net/manga/137303/Hirayasumi", date: "2026-11-28T08:35:28Z" },
    { source: "ListenBrainz", action: "Listened", title: "A — B", url: "https://listenbrainz.org/user/kotaooka/", date: "2026-12-01T12:00:00Z" },
  ], Date.parse("2026-12-02T08:35:28Z"));
  const order = ["act music", "act read", "act gh"].map((c) => html.indexOf(`class="${c}"`));
  assert.ok(order.every((i) => i >= 0) && order[0] < order[1] && order[1] < order[2], JSON.stringify(order));
  assert.ok(html.includes('<div class="act read"><h2>Recently read</h2>'));
  assert.ok(html.includes("<small>Reading ch. 104 · 4 days ago</small>"));
});

test("renderGroups shows a group's photos from assets/photos only", () => {
  const g = [{ title: "Photography", color: "#a99cff", links: [], photos: [
    { src: "assets/photos/night-1.jpg", alt: "Night street", url: "https://500px.com/photo/1" },
    { src: "https://evil.example/x.jpg", alt: "bad" },
    { src: "assets/photos/../x.jpg", alt: "bad2" },
  ] }];
  const html = renderGroups(g);
  assert.ok(html.includes('<ul class="ph">'));
  assert.ok(html.includes('<a href="https://500px.com/photo/1"><img src="assets/photos/night-1.jpg" alt="Night street" loading="lazy" decoding="async"></a>'));
  assert.ok(!html.includes("evil") && !html.includes("bad2"));
  assert.ok(!renderGroups([{ title: "A", color: "#fff", links: [] }]).includes('class="ph"'));
});

test("renderActivity shows only the lists that have items", () => {
  const html = renderActivity([{ source: "GitHub", action: "Updated", title: "r", url: "https://github.com/x", date: "2026-12-01T12:00:00Z" }]);
  assert.ok(html.includes('class="act gh"') && !html.includes("listened"));
});

test("icon names outside [a-z0-9-] fall back to a letter", () => {
  const html = renderGroups([{ title: "A", color: "#fff", links: [{ label: "Bad", sub: "", url: "https://a.example/", icon: "x') ;}" }] }]);
  assert.ok(!html.includes("--src"));
  assert.ok(html.includes('class="letter">B<'));
});

test("profile links are marked rel=me", () => {
  const html = renderGroups(data.groups);
  assert.equal((html.match(/rel="me"/g) || []).length, 14);
});

test("links with a lang get it on the subtitle", () => {
  const html = renderGroups([{ title: "S", color: "#fff", links: [{ label: "Weibo", sub: "微博", lang: "zh-CN", url: "https://weibo.com/" }, { label: "X", sub: "@a", url: "https://x.com/" }] }]);
  assert.ok(html.includes('<small lang="zh-CN">微博</small>'));
  assert.ok(html.includes("<small>@a</small>"));
  assert.ok(!renderGroups([{ title: "S", color: "#fff", links: [{ label: "A", sub: "a", lang: '"><b>', url: "https://a.example/" }] }]).includes("<b>"));
});

test("Weibo and Rednote subtitles are marked Chinese", () => {
  const all = data.groups.flatMap((g) => g.links);
  assert.equal(all.find((l) => l.label === "Weibo").lang, "zh-CN");
  assert.equal(all.find((l) => l.label === "Rednote").lang, "zh-CN");
});

const QUICK_GROUPS = [
  { title: "S", color: "#123456", links: [{ label: "A", url: "https://a.example/" }, { label: "B", url: "https://b.example/" }] },
  { title: "T", color: "#abcdef", links: [{ label: "C", url: "https://c.example/" }] },
];

test("renderQuick makes labelled icon buttons in the given order", () => {
  const html = renderQuick(["C", "A"], QUICK_GROUPS);
  const buttons = [...html.matchAll(/href="([^"]+)" rel="me" aria-label="([^"]+)" style="--c:([^"]+)"/g)].map((m) => m.slice(1));
  assert.deepEqual(buttons, [["https://c.example/", "C", "#abcdef"], ["https://a.example/", "A", "#123456"]]);
});

test("renderQuick skips unknown labels and returns empty without a list", () => {
  const html = renderQuick(["Nope", "A"], QUICK_GROUPS);
  assert.equal((html.match(/<a /g) || []).length, 1);
  assert.equal(renderQuick(undefined, QUICK_GROUPS), "");
  assert.equal(renderQuick(["Nope"], QUICK_GROUPS), "");
});

test("profile.quick has 3 to 6 labels that all exist in the links", () => {
  const { quick } = data.profile;
  const all = data.groups.flatMap((g) => g.links.map((l) => l.label));
  assert.ok(quick.length >= 3 && quick.length <= 6);
  assert.deepEqual(quick.filter((name) => !all.includes(name)), []);
});

test("personJsonLd lists every profile url as sameAs", () => {
  const p = personJsonLd(data);
  assert.equal(p["@type"], "Person");
  assert.equal(p.name, "Kota Ooka");
  assert.equal(p.url, "https://kotaooka.github.io/links/");
  assert.deepEqual([...p.sameAs].sort(), Object.values(EXPECTED).sort());
  assert.equal(p.sameAs.length, 14);
});

test("Japanese descriptions in activity get lang=ja", () => {
  const html = renderActivity([{ source: "GitHub", action: "Updated", title: "r", desc: "品質管理のためのWebツール", url: "https://github.com/a/r", date: "2026-12-01T00:00:00Z" }]);
  assert.ok(html.includes('<span class="ds" lang="ja">'));
  const en = renderActivity([{ source: "GitHub", action: "Updated", title: "r", desc: "profile readme", url: "https://github.com/a/r", date: "2026-12-01T00:00:00Z" }]);
  assert.ok(en.includes('<span class="ds">profile readme'));
});
