import { renderGroups, renderActivity } from "./render.js";
import { VERSION } from "../version.js";

const $ = (s) => document.querySelector(s);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

$("#ver").textContent = `v${VERSION}`;

const ICONS = new URL("icons/", import.meta.url).href;

async function getJson(url, opts) {
  try {
    const r = await fetch(url, opts);
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

const QUESTION = "Who's your bias?";
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ?!#*+";

function morphBio() {
  const bio = $(".bio");
  const answer = bio.textContent.trim();
  if (still.matches) return;
  bio.innerHTML = `<span class="sr"></span><span class="fx" aria-hidden="true"></span>`;
  bio.querySelector(".sr").textContent = answer;
  const fx = bio.querySelector(".fx");
  fx.textContent = QUESTION;
  setTimeout(() => {
    const start = performance.now();
    const dur = 900;
    const step = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const len = Math.round(QUESTION.length + (answer.length - QUESTION.length) * p);
      const fixed = Math.floor(answer.length * p);
      let out = "";
      for (let i = 0; i < len; i++) {
        if (i < fixed) out += answer[i];
        else out += Math.random() < 0.15 ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      fx.textContent = p < 1 ? out : answer;
      if (p < 1) requestAnimationFrame(step);
      else fx.classList.add("done");
    };
    requestAnimationFrame(step);
  }, 1700);
}

morphBio();

async function load() {
  const [data, act] = await Promise.all([getJson("data/links.json"), getJson("data/activity.json", { cache: "no-cache" })]);
  const recent = renderActivity(act?.items);
  if (recent) {
    $("#activity").innerHTML = recent;
    $("#now").hidden = false;
  }
  if (data?.groups) {
    $("#links").innerHTML = renderGroups(data.groups, ICONS);
    bindTilt();
  } else {
    $("#links").innerHTML = `<p class="err">Links could not be loaded. Try reloading the page.</p>`;
  }
}

function bindTilt() {
  for (const a of document.querySelectorAll("a.lk")) {
    a.addEventListener("animationend", () => a.classList.add("in"), { once: true });
    a.addEventListener("pointermove", (e) => {
      if (still.matches || !finePointer.matches) return;
      const r = a.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      a.classList.add("on");
      a.style.setProperty("--ry", `${(px - 0.5) * 10}deg`);
      a.style.setProperty("--rx", `${-(py - 0.5) * 14}deg`);
      a.style.setProperty("--mx", `${px * 100}%`);
      a.style.setProperty("--my", `${py * 100}%`);
    });
    a.addEventListener("pointerleave", () => a.classList.remove("on"));
  }
}

const root = document.documentElement;
let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
addEventListener("pointermove", (e) => {
  if (still.matches || !finePointer.matches) return;
  tx = e.clientX / innerWidth - 0.5;
  ty = e.clientY / innerHeight - 0.5;
  if (!raf) raf = requestAnimationFrame(follow);
}, { passive: true });
addEventListener("deviceorientation", (e) => {
  if (still.matches || finePointer.matches || e.beta == null || e.gamma == null) return;
  const clamp = (v) => Math.max(-0.5, Math.min(0.5, v));
  tx = clamp(e.gamma / 50);
  ty = clamp((e.beta - 55) / 50);
  if (!raf) raf = requestAnimationFrame(follow);
});
function follow() {
  cx += (tx - cx) * 0.08;
  cy += (ty - cy) * 0.08;
  root.style.setProperty("--px", cx.toFixed(4));
  root.style.setProperty("--py", cy.toFixed(4));
  raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(follow) : 0;
}

function aurora() {
  const c = $("#aurora");
  const x = c.getContext("2d");
  const blobs = [["#FF3DCB", 0.2, 0.2], ["#3DF5FF", 0.85, 0.3], ["#8C7BFF", 0.5, 0.85], ["#3D5BFF", 0.1, 0.9]];
  let W, H, running = false, looping = false;
  const size = () => { W = c.width = Math.ceil(innerWidth / 4); H = c.height = Math.ceil(innerHeight / 4); };
  size();
  addEventListener("resize", size);
  const draw = (t) => {
    x.fillStyle = "#070514";
    x.fillRect(0, 0, W, H);
    x.filter = "blur(26px)";
    blobs.forEach(([col, bx, by], i) => {
      const k = t / 3200 + i * 1.7;
      const px = (bx + Math.sin(k) * 0.24 + cx * 0.3) * W;
      const py = (by + Math.cos(k * 1.3) * 0.2 + cy * 0.3) * H;
      const rad = Math.max(W, H) * (0.36 + Math.sin(k * 0.7) * 0.06);
      const g = x.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, col + "99");
      g.addColorStop(1, col + "00");
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
    });
    x.filter = "none";
  };
  const loop = (t) => { if (!running) { looping = false; return; } draw(t); requestAnimationFrame(loop); };
  const start = () => {
    running = !still.matches && !document.hidden;
    if (running && !looping) { looping = true; requestAnimationFrame(loop); }
    if (!running) draw(0);
  };
  still.addEventListener("change", start);
  document.addEventListener("visibilitychange", start);
  start();
}

function sparkles(n = 16) {
  const colors = ["255, 61, 203", "61, 245, 255", "140, 123, 255"];
  const scene = $(".scene");
  for (let i = 0; i < n; i++) {
    const el = document.createElement("i");
    el.className = "spark";
    const r = (a, b) => a + Math.random() * (b - a);
    el.style.cssText = `--x:${r(2, 96)}%;--y:${r(4, 94)}%;--s:${r(2, 4).toFixed(1)}px;--t:${r(3.5, 7).toFixed(1)}s;--d:${(-r(0, 7)).toFixed(1)}s;--g:rgba(${colors[i % 3]}, 0.9)`;
    scene.append(el);
  }
}

aurora();
sparkles();
load();
