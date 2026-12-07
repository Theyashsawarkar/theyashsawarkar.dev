import { TOOLS } from "./tools.js";
import { GROUPS, SORTS, groupOf, view, fold } from "./list.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ARROW = `<svg class="arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 17 17 7M9 7h8v8"/></svg>`;
const byName = (n) => TOOLS.find((t) => t.name === n);

/** Wrap every query word found in text with <mark>, case-insensitively. */
function hl(text, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const out = esc(text);
  if (!words.length) return out;
  const re = new RegExp("(" + words.map((w) => esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
  return out.replace(re, "<mark>$1</mark>");
}

/* ── Picks: five tools as a bento, two wide then three ── */
const PICKS = ["ekatva", "sutradhar", "narada", "sarathi", "vishvakarma"];
$("#picks").innerHTML = PICKS.map(byName).filter(Boolean).map((t, i) => `
  <a class="card glass lit reveal" href="${esc(t.url)}" target="_blank" rel="noopener">
    <div class="cover art-t${i % 5}"><img class="logo" src="assets/logos/${esc(t.name)}.svg" alt="" width="96" height="96" ><span class="tooltag">${esc(t.kind)}</span></div>
    <div class="body">
      <span class="cat">${esc(t.meaning)}</span>
      <h3>${esc(t.name)} <span class="deva">${esc(t.sanskrit)}</span></h3>
      <p>${esc(t.tagline)}</p>
      <div class="meta"><span>${esc(t.lang)}</span><span class="dot"></span><span>since ${esc(t.since.slice(0, 7))}</span></div>
    </div>
  </a>`).join("");

/* ── Tools: search + filter + sort, all client-side (the whole list is here) ── */
const state = { query: "", group: "all", sort: "newest" };
try { const s = JSON.parse(sessionStorage.getItem("finder") || "{}"); if (SORTS[s.sort]) state.sort = s.sort; if (s.group === "all" || GROUPS[s.group]) state.group = s.group; } catch {}

const q = $("#q"), clear = $("#clear"), groupsEl = $("#groups"), menu = $("#sort-menu"), sortBtn = $("#sort-btn");
$("#tool-count").textContent = TOOLS.length;
const groupKeys = ["all", ...Object.keys(GROUPS).filter((g) => TOOLS.some((t) => groupOf(t.name) === g))];
const countIn = (g) => (g === "all" ? TOOLS.length : TOOLS.filter((t) => groupOf(t.name) === g).length);
groupsEl.innerHTML = groupKeys.map((g) =>
  `<button type="button" role="radio" data-g="${g}">${g === "all" ? "All" : esc(GROUPS[g].label)}<small>${countIn(g)}</small></button>`).join("");
menu.innerHTML = Object.entries(SORTS).map(([k, s]) => `<button type="button" role="menuitemradio" data-s="${k}">${esc(s.label)}</button>`).join("");

function toolCard(t, query) {
  return `<li><a class="tool glass lit" href="${esc(t.url)}" target="_blank" rel="noopener">
    <div class="top"><img src="assets/logos/${esc(t.name)}.svg" alt="" width="44" height="44" >
      <div class="nm"><b>${hl(t.name, query)}</b><small><span class="dv">${esc(t.sanskrit)}</span> · ${hl(t.meaning, query)}</small></div>${ARROW}</div>
    <p>${hl(t.tagline, query)}</p>
    <div class="meta"><span>${esc(GROUPS[groupOf(t.name)].label)}</span><span class="dot"></span><span>${hl(t.lang, query)}</span></div>
  </a></li>`;
}

function render() {
  const list = view(TOOLS, state);
  $("#grid").innerHTML = list.map((t) => toolCard(t, state.query)).join("");
  const filtered = state.group !== "all" || state.query.trim();
  $("#count").textContent = (filtered ? `${list.length} of ${TOOLS.length} tools` : `${TOOLS.length} tools`) + ` · sorted by ${SORTS[state.sort].label}`;
  $("#empty").classList.toggle("on", list.length === 0);
  $("#empty-q").textContent = (state.query.trim() ? `“${state.query.trim()}”` : "") +
    (state.group !== "all" ? `${state.query.trim() ? " in " : ""}${GROUPS[state.group].label}` : "");
  clear.hidden = !state.query;
  $("#sort-label").textContent = SORTS[state.sort].label;
  for (const b of groupsEl.children) b.setAttribute("aria-checked", String(b.dataset.g === state.group));
  for (const b of menu.children) b.setAttribute("aria-checked", String(b.dataset.s === state.sort));
  try { sessionStorage.setItem("finder", JSON.stringify({ group: state.group, sort: state.sort })); } catch {}
}

q.addEventListener("input", () => { state.query = q.value; render(); });
clear.addEventListener("click", () => { q.value = state.query = ""; render(); q.focus(); });
groupsEl.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { state.group = b.dataset.g; render(); } });
groupsEl.addEventListener("keydown", (e) => { // arrow keys move along the radio group
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!d) return; e.preventDefault();
  state.group = groupKeys[(groupKeys.indexOf(state.group) + d + groupKeys.length) % groupKeys.length]; render();
  groupsEl.querySelector(`[data-g="${state.group}"]`).focus();
});
$("#reset").addEventListener("click", () => { q.value = state.query = ""; state.group = "all"; render(); q.focus(); });

const setMenu = (on) => { menu.classList.toggle("on", on); sortBtn.setAttribute("aria-expanded", String(on)); if (on) menu.querySelector('[aria-checked="true"]')?.focus(); };
sortBtn.addEventListener("click", (e) => { e.stopPropagation(); setMenu(!menu.classList.contains("on")); });
menu.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; state.sort = b.dataset.s; render(); setMenu(false); sortBtn.focus(); });
menu.addEventListener("keydown", (e) => {
  const items = [...menu.children], i = items.indexOf(document.activeElement);
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus(); }
  if (e.key === "Escape") { setMenu(false); sortBtn.focus(); }
});
document.addEventListener("click", (e) => { if (!e.target.closest(".sortbtn")) setMenu(false); });
render();

/* ── Overlays: one scrim, the work details and the search sheet ── */
const scrim = $("#scrim"), detail = $("#detail"), sheet = $("#sheet");
let lastFocus = null, openEl = null;
function open(el) {
  if (openEl) close(true);
  lastFocus = document.activeElement; openEl = el;
  el.hidden = false; scrim.classList.add("on"); document.body.style.overflow = "hidden";
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
}
function close(quick) {
  const el = openEl; if (!el) return;
  openEl = null; el.classList.remove("on"); scrim.classList.remove("on"); document.body.style.overflow = "";
  const done = () => { if (!el.classList.contains("on")) el.hidden = true; };
  quick ? done() : setTimeout(done, 450);
  if (!quick) lastFocus?.focus?.({ preventScroll: true });
}
scrim.addEventListener("click", () => close());
$("#detail-x").addEventListener("click", () => close());
// keep Tab inside the open overlay
document.addEventListener("keydown", (e) => {
  if (!openEl || e.key !== "Tab") return;
  const f = $$("a[href],button,input", openEl).filter((x) => !x.hidden && x.offsetParent !== null);
  if (!f.length) return;
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
  else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
});

function openWork(key) {
  const tpl = $(`#w-${key}`); if (!tpl) return;
  const body = $("#detail-body");
  body.replaceChildren(tpl.content.cloneNode(true));
  body.querySelector("h2")?.setAttribute("id", "detail-h");
  open(detail); detail.scrollTop = 0;
  setTimeout(() => $("#detail-x").focus({ preventScroll: true }), 60);
}
for (const el of $$("[data-work]")) {
  el.addEventListener("click", () => openWork(el.dataset.work));
  el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openWork(el.dataset.work); } });
}

/* search everything: work, tools, older projects, the blog */
const ENTRIES = [
  ...$$("template[id^=w-]").map((t) => ({
    kind: "Work", title: $("h2", t.content).textContent, sub: $(".cat", t.content).textContent,
    text: t.content.textContent, go: () => openWork(t.id.slice(2)), icon: "briefcase",
  })),
  ...TOOLS.map((t) => ({ kind: "Tool", title: t.name, sub: `${t.sanskrit} · ${t.tagline}`, text: [t.name, t.sanskrit, t.meaning, t.kind, t.tagline, t.lang].join(" "), href: t.url, img: `assets/logos/${t.name}.svg` })),
  { kind: "Project", title: "Vayu", sub: "The whole desktop, one command", text: "vayu वायु arch linux desktop sway open source", href: "https://vayu.theyashsawarkar.dev/", img: "assets/mark.svg" },
  ...$$(".earlier .card").map((a) => ({ kind: "Project", title: $("h3", a).textContent, sub: $(".cat", a).textContent, text: a.textContent, href: a.href, icon: "code" })),
  { kind: "Blog", title: "Vāṅmaya", sub: "Things I built, and what broke.", text: "vanmaya vāṅmaya blog writing posts", href: "https://blogs.theyashsawarkar.dev/", img: "assets/logos/vanmaya.svg" },
];
const ICONS = {
  briefcase: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  code: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m8 7-5 5 5 5M16 7l5 5-5 5"/></svg>`,
};
const sq = $("#sq"), results = $("#results");
let hits = [], sel = 0;
function search() {
  const words = fold(sq.value).split(/\s+/).filter(Boolean);
  hits = words.length ? ENTRIES.filter((e) => { const h = fold(e.title + " " + e.sub + " " + e.text); return words.every((w) => h.includes(w)); }) : ENTRIES.filter((e) => e.kind !== "Tool").concat(PICKS.map((n) => ENTRIES.find((e) => e.title === n)));
  sel = 0;
  $("#sq-x").style.visibility = sq.value ? "visible" : "hidden";
  results.innerHTML = hits.length ? hits.slice(0, 40).map((e, i) => `
    <div class="res${i === sel ? " on" : ""}" role="option" data-i="${i}" aria-selected="${i === sel}">
      ${e.img ? `<img src="${esc(e.img)}" alt="" width="44" height="44">` : `<span class="sw">${ICONS[e.icon] || ""}</span>`}
      <div><b>${hl(e.title, sq.value)}</b><small>${hl(e.sub, sq.value)}</small></div><span class="kind">${e.kind}</span>
    </div>`).join("")
    : `<p class="none">Nothing matches “${esc(sq.value.trim())}”. Try a tool's name, a stack (Redis, Go) or what it does.</p>`;
}
function move(d) {
  if (!hits.length) return;
  const items = $$(".res", results);
  sel = (sel + d + items.length) % items.length;
  items.forEach((r, i) => { r.classList.toggle("on", i === sel); r.setAttribute("aria-selected", String(i === sel)); });
  items[sel].scrollIntoView({ block: "nearest" });
}
function choose(i) {
  const e = hits[i]; if (!e) return;
  close(true);
  if (e.go) e.go(); else window.open(e.href, "_blank", "noopener");
}
function openSearch() { open(sheet); sq.value = ""; search(); setTimeout(() => sq.focus(), 30); }
$("#open-search").addEventListener("click", openSearch);
sq.addEventListener("input", search);
$("#sq-x").addEventListener("click", () => { sq.value = ""; search(); sq.focus(); });
sq.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
  if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
  if (e.key === "Enter") { e.preventDefault(); choose(sel); }
});
results.addEventListener("click", (e) => { const r = e.target.closest(".res"); if (r) choose(+r.dataset.i); });

document.addEventListener("keydown", (e) => {
  const typing = /input|textarea|select/i.test(document.activeElement?.tagName);
  if (e.key === "Escape") {
    if (openEl) { e.preventDefault(); close(); return; }
    if (document.activeElement === q) { if (q.value) clear.click(); else q.blur(); }
  }
  if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing && !openEl)) { e.preventDefault(); openSearch(); }
});

/* ── Copy email ── */
const copy = $("#copy"), toast = $("#toast");
copy.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(copy.dataset.copy); } catch { return; }
  copy.classList.add("done"); copy.querySelector("span").textContent = "Copied";
  toast.textContent = "Email copied"; toast.classList.add("on");
  setTimeout(() => { copy.classList.remove("done"); copy.querySelector("span").textContent = "Copy"; toast.classList.remove("on"); }, 1800);
});

/* ── Reveal on scroll ── */
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
$$(".reveal").forEach((el, i) => { el.style.transitionDelay = `${(i % 3) * 70}ms`; io.observe(el); });
// once revealed, hover moves shouldn't wait on the reveal delay
document.addEventListener("transitionend", (e) => { if (e.target.classList?.contains("in")) e.target.style.transitionDelay = ""; });

/* ── The lit rim follows the pointer ── */
document.addEventListener("pointermove", (e) => {
  const el = e.target.closest?.(".lit"); if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - r.left}px`); el.style.setProperty("--my", `${e.clientY - r.top}px`);
}, { passive: true });

/* ── Where you are: the near-white pill slides to the section in view ── */
const nav = $("nav.top"), ind = $("#ind"), tabs = $$("[data-spy]");
function pill(a) {
  tabs.forEach((t) => t.classList.toggle("on", t === a));
  if (!a) { ind.style.opacity = "0"; return; }
  ind.style.opacity = "1"; ind.style.width = `${a.offsetWidth}px`; ind.style.transform = `translateX(${a.offsetLeft}px)`;
}
const sections = tabs.map((a) => $(a.hash)).filter(Boolean);
function spy() {
  const y = innerHeight * 0.4;
  let cur = null;
  for (const s of sections) if (s.getBoundingClientRect().top <= y) cur = s;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = sections.at(-1);
  pill(cur ? tabs.find((a) => a.hash === "#" + cur.id) : null);
}
let lastY = scrollY, ticking = false;
addEventListener("scroll", () => {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    const y = scrollY;
    nav.classList.toggle("hide", y > lastY + 4 && y > 400 && !openEl);
    if (y < lastY - 4) nav.classList.remove("hide");
    lastY = y; spy(); ticking = false;
  });
}, { passive: true });
addEventListener("resize", spy);
nav.addEventListener("focusin", () => nav.classList.remove("hide"));
document.fonts?.ready.then(spy); spy();

requestAnimationFrame(() => document.documentElement.classList.add("ready"));

/* ── The tagline's last words take turns ── */
const rot = [...document.querySelectorAll("#rot b")];
if (rot.length) {
  let k = 0; rot[0].classList.add("on");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => {
    if (document.hidden) return;
    const a = rot[k], b = rot[(k = (k + 1) % rot.length)];
    a.classList.replace("on", "out"); b.classList.remove("out"); b.classList.add("on");
    setTimeout(() => a.classList.remove("out"), 900);
  }, 2600);
}
