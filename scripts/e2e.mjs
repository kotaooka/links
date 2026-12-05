import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
let pw;
try { pw = require("playwright"); } catch { pw = require("playwright-core"); }
const url = process.argv[2] || "http://localhost:8000/index.html";
const browser = await pw.chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const results = [];
const check = async (name, fn) => {
  try { await fn(); results.push(`PASS  ${name}`); } catch (e) { results.push(`FAIL  ${name}  ${e.message}`); }
};

const open = async (opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForSelector("a.lk");
  await page.waitForTimeout(1600);
  return page;
};

await check("13 links are shown", async () => {
  const page = await open();
  assert.equal(await page.locator("a.lk").count(), 13);
  assert.equal(await page.locator("text=eWRC").count(), 0);
  await page.context().close();
});

await check("PC: a card tilts and lifts under the cursor", async () => {
  const page = await open();
  const card = page.locator("a.lk").nth(2);
  const b = await card.boundingBox();
  await page.mouse.move(b.x + b.width * 0.9, b.y + b.height * 0.1, { steps: 5 });
  await page.waitForTimeout(300);
  const t = await card.evaluate((el) => getComputedStyle(el).transform);
  assert.ok(t.startsWith("matrix3d"), `transform ${t}`);
  await page.context().close();
});

await check("PC: the profile tilts toward the cursor", async () => {
  const page = await open();
  await page.mouse.move(1200, 700, { steps: 10 });
  await page.waitForTimeout(800);
  const t = await page.locator("#id").evaluate((el) => getComputedStyle(el).transform);
  assert.ok(t.startsWith("matrix3d"), `transform ${t}`);
  await page.context().close();
});

const fullActivity = (ctx) => ctx.route("**/data/activity.json", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ items: [
  { source: "ListenBrainz", action: "Listened", title: "A long artist name — A fairly long track title (Live Session)", url: "https://listenbrainz.org/user/kotaooka/", date: new Date().toISOString(), image: "data/cover-1.jpg" },
  { source: "MyAnimeList", action: "Reading ch. 104", title: "A manga with a reasonably long English title", url: "https://myanimelist.net/manga/1/X", date: new Date().toISOString() },
  ...Array.from({ length: 5 }, (_, i) => ({ source: "GitHub", action: "Updated", title: `a-repository-name-${i}`, desc: "A description that is long enough to wrap onto a second line on the PC layout of the page", url: "https://github.com/kotaooka", date: new Date(Date.now() - (i + 1) * 3600e3).toISOString() })),
] }) }));

await check("PC: profile stays put and background stays screen-sized on scroll", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 700 } });
  await fullActivity(ctx);
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForSelector("#now li");
  await page.waitForTimeout(1600);
  const before = await page.locator("#id").evaluate((el) => el.getBoundingClientRect().top);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => ({
    id: document.querySelector("#id").getBoundingClientRect().top,
    bg: document.querySelector("#aurora").getBoundingClientRect(),
    h: innerHeight,
  }));
  assert.ok(Math.abs(r.id - before) < 2, `profile moved ${before} -> ${r.id}`);
  assert.equal(Math.round(r.bg.top), 0);
  assert.equal(Math.round(r.bg.height), r.h);
  await page.context().close();
});

await check("reduced motion: nothing tilts", async () => {
  const page = await open({ reducedMotion: "reduce" });
  const card = page.locator("a.lk").nth(2);
  const b = await card.boundingBox();
  await page.mouse.move(b.x + b.width * 0.9, b.y + b.height * 0.1, { steps: 5 });
  await page.waitForTimeout(300);
  assert.equal(await card.evaluate((el) => getComputedStyle(el).transform), "none");
  assert.equal(await page.locator("#id").evaluate((el) => getComputedStyle(el).transform), "none");
  await page.context().close();
});

await check("keyboard: Tab reaches every link", async () => {
  const page = await open();
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("Tab");
    const href = await page.evaluate(() => document.activeElement?.closest("a.lk")?.href || null);
    if (href) seen.add(href);
  }
  assert.equal(seen.size, 13);
  await page.context().close();
});

await check("phone: no tilt on touch", async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForSelector("a.lk");
  await page.waitForTimeout(1600);
  await page.locator("a.lk").first().dispatchEvent("pointermove", { clientX: 10, clientY: 10, pointerType: "touch" });
  assert.equal(await page.locator("a.lk.on").count(), 0);
  await ctx.close();
});

const phone = async (opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, ...opts });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForSelector("a.lk");
  await page.waitForTimeout(800);
  return page;
};

const auroraPixels = (page) => page.evaluate(() => {
  const c = document.querySelector("#aurora");
  return [...c.getContext("2d").getImageData(0, 0, c.width, c.height).data].filter((_, i) => i % 97 === 0);
});
const diff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;

await check("phone: the background visibly moves within 2 seconds", async () => {
  const page = await phone();
  const a = await auroraPixels(page);
  await page.waitForTimeout(2000);
  const d = diff(a, await auroraPixels(page));
  assert.ok(d > 5, `average change ${d.toFixed(2)}`);
  await page.context().close();
});

await check("phone: the shapes float and are visible", async () => {
  const page = await phone();
  for (const s of [".o1", ".o2", ".o3"]) {
    const r = await page.locator(s).evaluate((el) => ({
      shown: getComputedStyle(el).display !== "none",
      running: el.getAnimations().some((a) => a.playState === "running"),
    }));
    assert.ok(r.shown && r.running, `${s} ${JSON.stringify(r)}`);
  }
  await page.context().close();
});

await check("phone: tilting the device moves the scene", async () => {
  const page = await phone();
  await page.evaluate(() => {
    const e = new Event("deviceorientation");
    Object.assign(e, { beta: 75, gamma: 25 });
    dispatchEvent(e);
  });
  await page.waitForTimeout(800);
  const px = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--px")));
  assert.ok(px > 0.1, `--px ${px}`);
  await page.context().close();
});

await check("reduced motion: background and shapes stay still", async () => {
  const page = await phone({ reducedMotion: "reduce" });
  const a = await auroraPixels(page);
  await page.waitForTimeout(1500);
  assert.equal(diff(a, await auroraPixels(page)), 0);
  const running = await page.locator(".o1").evaluate((el) => el.getAnimations().filter((a) => a.playState === "running").length);
  assert.equal(running, 0);
  await page.context().close();
});

await check("phone: sparkles twinkle and the ring, avatar and name glow", async () => {
  const page = await phone();
  const sparks = await page.locator(".spark").evaluateAll((els) => els.map((el) => el.getAnimations().some((a) => a.playState === "running")));
  assert.ok(sparks.length >= 10 && sparks.every(Boolean), `sparks ${sparks.length}`);
  const g = await page.evaluate(() => ({
    ring: getComputedStyle(document.querySelector(".o1")).boxShadow,
    ava: getComputedStyle(document.querySelector(".ava")).boxShadow,
    name: getComputedStyle(document.querySelector("h1 span + span")).filter,
  }));
  assert.ok(g.ring !== "none" && g.ava !== "none" && g.name.includes("drop-shadow"), JSON.stringify(g));
  await page.context().close();
});

await check("reduced motion: no sparkles", async () => {
  const page = await phone({ reducedMotion: "reduce" });
  const shown = await page.locator(".spark").evaluateAll((els) => els.filter((el) => getComputedStyle(el).display !== "none").length);
  assert.equal(shown, 0);
  await page.context().close();
});

const withActivity = (ctx) => ctx.route("**/data/activity.json", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ items: [
  { source: "ListenBrainz", action: "Listened", title: "Artist — Track", url: "https://listenbrainz.org/user/kotaooka/", date: new Date(Date.now() - 5 * 86400e3).toISOString() },
  ...Array.from({ length: 5 }, (_, i) => ({ source: "GitHub", action: "Updated", title: `repo${i}`, url: "https://github.com/kotaooka", date: new Date(Date.now() - (i + 1) * 3600e3).toISOString() })),
] }) }));
const shown = (page, sel) => page.locator(sel).evaluateAll((els) => els.filter((el) => getComputedStyle(el).display !== "none").length);

await check("Recently: the track and GitHub are separate; phone and PC show 1 + 1", async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  await withActivity(ctx);
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForSelector("#now li");
  assert.equal(await page.locator("#now .act h2").allInnerTexts().then((t) => t.join("|")), "Recently listened|GitHub");
  assert.equal(await shown(page, "#now .music li"), 1);
  assert.equal(await shown(page, "#now .gh li"), 1);
  await ctx.close();
  const pc = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await withActivity(pc);
  const p2 = await pc.newPage();
  await p2.goto(url);
  await p2.waitForSelector("#now li");
  assert.equal(await shown(p2, "#now .music li"), 1);
  assert.equal(await shown(p2, "#now .gh li"), 1);
  await pc.close();
});

await check("the bio is It's me! and does not change", async () => {
  const page = await open();
  assert.equal(await page.locator(".bio").innerText(), "It's me!");
  await page.waitForTimeout(2500);
  assert.equal(await page.locator(".bio").innerText(), "It's me!");
  await page.context().close();
});

await check("reduced motion: the bio is It's me! from the start", async () => {
  const page = await open({ reducedMotion: "reduce" });
  assert.equal(await page.locator(".bio").innerText(), "It's me!");
  await page.context().close();
});

await check("Recently listened: the bars always move and stay still under reduced motion", async () => {
  const run = async (opts) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, ...opts });
    await withActivity(ctx);
    const page = await ctx.newPage();
    await page.goto(url);
    await page.waitForSelector("#now .eq i");
    const r = await page.locator("#now .eq i").evaluateAll((els) => els.map((el) => el.getAnimations().some((a) => a.playState === "running")));
    await ctx.close();
    return r;
  };
  const moving = await run({});
  assert.ok(moving.length === 3 && moving.every(Boolean), JSON.stringify(moving));
  const calm = await run({ reducedMotion: "reduce" });
  assert.ok(calm.every((x) => !x), JSON.stringify(calm));
});

await check("Recently listened shows the cover, GitHub shows the description", async () => {
  const { readFileSync } = await import("node:fs");
  const jpeg = readFileSync(new URL("../assets/avatar.jpg", import.meta.url));
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  await ctx.route("**/data/activity.json", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ items: [
    { source: "ListenBrainz", action: "Listened", title: "Artist — Track", url: "https://listenbrainz.org/user/kotaooka/", date: new Date().toISOString(), image: "data/cover-1.jpg" },
    { source: "GitHub", action: "Updated", title: "links", desc: "My link page", url: "https://github.com/kotaooka/links", date: new Date().toISOString() },
  ] }) }));
  await ctx.route("**/data/cover-1.jpg", (r) => r.fulfill({ contentType: "image/jpeg", body: jpeg }));
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForSelector("#now .cv");
  await page.waitForFunction(() => document.querySelector("#now .cv").complete);
  const img = await page.locator("#now .cv").evaluate((el) => ({ w: el.naturalWidth, box: el.getBoundingClientRect().width, alt: el.alt }));
  assert.ok(img.w > 0 && Math.round(img.box) === 48 && img.alt === "", JSON.stringify(img));
  assert.equal(await page.locator("#now .gh .ds").innerText(), "My link page");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  await ctx.close();
});

await check("easter egg: tapping the avatar 5 times bursts sparks, not under reduced motion", async () => {
  const tap = async (opts) => {
    const page = await open(opts);
    for (let i = 0; i < 5; i++) await page.locator(".ava").dispatchEvent("click");
    await page.waitForTimeout(100);
    const n = await page.locator(".burst i").count();
    await page.waitForTimeout(1600);
    const left = await page.locator(".burst").count();
    await page.context().close();
    return [n, left];
  };
  const [n, left] = await tap();
  assert.ok(n >= 12, `sparks ${n}`);
  assert.equal(left, 0);
  const [calm] = await tap({ reducedMotion: "reduce" });
  assert.equal(calm, 0);
});

await check("easter egg: 4 taps do nothing", async () => {
  const page = await open();
  for (let i = 0; i < 4; i++) await page.locator(".ava").dispatchEvent("click");
  await page.waitForTimeout(100);
  assert.equal(await page.locator(".burst").count(), 0);
  await page.context().close();
});

await check("PC: every Recently item is under the cursor when the profile tilts toward it", async () => {
  for (const [w, h] of [[1280, 800], [1920, 1080], [1000, 1200]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await fullActivity(ctx);
    const page = await ctx.newPage();
    await page.goto(url);
    await page.waitForSelector("#now .gh a");
    await page.waitForTimeout(1600);
    for (const sel of ["#now .music a", "#now .read a", "#now .gh a"]) {
      const a = page.locator(sel).first();
      const bb = await a.boundingBox();
      for (const fx of [0.1, 0.5, 0.9]) {
        const x = bb.x + bb.width * fx, y = bb.y + bb.height / 2;
        await page.mouse.move(x, y, { steps: 8 });
        await page.waitForTimeout(500);
        const hit = await page.evaluate(([x, y, sel]) => {
          const el = document.elementFromPoint(x, y);
          return el?.closest("a") === document.querySelector(sel) ? "ok" : `${el?.tagName}.${el?.className}`;
        }, [x, y, sel]);
        assert.equal(hit, "ok", `${w}x${h} ${sel} at ${fx}`);
      }
    }
    await ctx.close();
  }
});

await check("missing activity hides the section", async () => {
  const ctx = await browser.newContext();
  await ctx.route("**/data/activity.json", (r) => r.fulfill({ status: 404, body: "" }));
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForSelector("a.lk");
  assert.equal(await page.locator("#now").isHidden(), true);
  await ctx.close();
});

await browser.close();
console.log(results.join("\n"));
if (results.some((r) => r.startsWith("FAIL"))) process.exit(1);
