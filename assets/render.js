const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);

export function safeUrl(u) {
  try {
    const url = new URL(u);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "#";
  } catch {
    return "#";
  }
}

const langAttr = (lang) => (/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(lang || "") ? ` lang="${lang}"` : "");

export function iconHtml(link, base = "assets/icons/") {
  if (link.icon && /^[a-z0-9-]+$/.test(link.icon)) return `<span class="ic"><span class="glyph" style="--src:url('${base}${esc(link.icon)}.svg')"></span></span>`;
  return `<span class="ic"><span class="letter">${esc(link.glyph || link.label?.[0] || "")}</span></span>`;
}

export function renderGroups(groups, base = "assets/icons/") {
  let n = 0;
  return groups
    .map((g) => {
      const items = g.links
        .map(
          (l) =>
            `<li><a class="lk" href="${esc(safeUrl(l.url))}" rel="me" style="--d:${n++}">${iconHtml(l, base)}<span class="t">${esc(l.label)}<small${langAttr(l.lang)}>${esc(l.sub)}</small></span><span class="ar" aria-hidden="true"></span></a></li>`
        )
        .join("");
      const photos = (g.photos || [])
        .filter((p) => /^assets\/photos\/[a-z0-9-]+\.(jpg|webp)$/.test(p.src || ""))
        .map((p) => {
          const img = `<img src="${p.src}" alt="${esc(p.alt)}" loading="lazy" decoding="async">`;
          return `<li>${p.url ? `<a href="${esc(safeUrl(p.url))}">${img}</a>` : img}</li>`;
        })
        .join("");
      return `<section class="grp" style="--c:${esc(g.color)}"><h2><span class="bar" aria-hidden="true"></span>${esc(g.title)}</h2><ul>${items}</ul>${photos ? `<ul class="ph">${photos}</ul>` : ""}</section>`;
    })
    .join("");
}

export function timeAgo(iso, now = Date.now()) {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, Math.round((now - t) / 1000));
  const steps = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [30, "day"],
    [12, "month"],
    [Infinity, "year"],
  ];
  let v = s;
  for (const [k, unit] of steps) {
    if (v < k) return v <= 1 && unit === "second" ? "just now" : `${v} ${unit}${v === 1 ? "" : "s"} ago`;
    v = Math.floor(v / k);
  }
  return "";
}

export function renderActivity(items, now = Date.now()) {
  if (!Array.isArray(items) || items.length === 0) return "";
  const cover = (a) =>
    /^data\/cover-\d{1,20}\.jpg$/.test(a.image || "")
      ? `<img class="cv" src="${a.image}" alt="" width="48" height="48" loading="lazy" decoding="async">`
      : "";
  const li = (a) =>
    `<li><a href="${esc(safeUrl(a.url))}">${cover(a)}<span class="tx"><span class="at">${esc(a.title)}</span>${a.desc ? `<span class="ds"${/[\u3040-\u30ff]/.test(a.desc) ? ' lang="ja"' : ""}>${esc(a.desc)}</span>` : ""}<small>${esc(a.action)} · ${esc(timeAgo(a.date, now))}</small></span></a></li>`;
  const block = (cls, title, list) =>
    list.length ? `<div class="act ${cls}"><h2>${title}</h2><ul>${list.map(li).join("")}</ul></div>` : "";
  const track = items.filter((a) => a.source === "ListenBrainz").slice(0, 1);
  return (
    block("music", `Recently listened<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>`, track) +
    block("read", "Recently read", items.filter((a) => a.source === "MyAnimeList").slice(0, 1)) +
    block("gh", "GitHub", items.filter((a) => a.source === "GitHub").slice(0, 5))
  );
}

export function renderQuick(labels, groups, base = "assets/icons/") {
  if (!Array.isArray(labels)) return "";
  const found = new Map();
  for (const g of groups || []) for (const l of g.links || []) found.set(l.label, { l, color: g.color });
  return labels
    .filter((name) => found.has(name))
    .map((name) => {
      const { l, color } = found.get(name);
      return `<li><a class="qk" href="${esc(safeUrl(l.url))}" rel="me" aria-label="${esc(l.label)}" style="--c:${esc(color)}">${iconHtml(l, base)}</a></li>`;
    })
    .join("");
}

export function personJsonLd(data, url = "https://kotaooka.github.io/links/") {
  const p = data?.profile || {};
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: p.name,
    url,
    image: new URL(p.avatar || "assets/avatar.jpg", url).href,
    sameAs: (data?.groups || []).flatMap((g) => g.links.map((l) => safeUrl(l.url))).filter((u) => u !== "#"),
  };
}
