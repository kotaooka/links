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

await check("12 links are shown", async () => {
  const page = await open();
  assert.equal(await page.locator("a.lk").count(), 12);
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

await check("PC: profile stays put and background stays screen-sized on scroll", async () => {
  const page = await open({ viewport: { width: 1280, height: 700 } });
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
  assert.equal(seen.size, 12);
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
