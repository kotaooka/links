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
            `<li><a class="lk" href="${esc(safeUrl(l.url))}" style="--d:${n++}">${iconHtml(l, base)}<span class="t">${esc(l.label)}<small>${esc(l.sub)}</small></span><span class="ar" aria-hidden="true"></span></a></li>`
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
    `<li><a href="${esc(safeUrl(a.url))}">${cover(a)}<span class="tx"><span class="at">${esc(a.title)}</span>${a.desc ? `<span class="ds">${esc(a.desc)}</span>` : ""}<small>${esc(a.action)} · ${esc(timeAgo(a.date, now))}</small></span></a></li>`;
  const block = (cls, title, list) =>
    list.length ? `<div class="act ${cls}"><h2>${title}</h2><ul>${list.map(li).join("")}</ul></div>` : "";
  const track = items.filter((a) => a.source === "ListenBrainz").slice(0, 1);
  return (
    block("music", `Recently listened<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>`, track) +
    block("read", "Recently read", items.filter((a) => a.source === "MyAnimeList").slice(0, 1)) +
    block("gh", "GitHub", items.filter((a) => a.source === "GitHub").slice(0, 5))
  );
}
