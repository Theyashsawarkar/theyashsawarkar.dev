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
const picksEl = $("#picks");
if (picksEl) picksEl.innerHTML = PICKS.map(byName).filter(Boolean).map((t, i) => `
  <a class="card glass lit reveal" href="${esc(t.url)}" target="_blank" rel="noopener">
    <div class="cover art-t${i % 5}"><img class="logo" src="/assets/logos/${esc(t.name)}.svg" alt="" width="96" height="96" ><span class="tooltag">${esc(t.kind)}</span></div>
    <div class="body">
      <span class="cat">${esc(t.meaning)}</span>
      <h3>${esc(t.name)} <span class="deva">${esc(t.sanskrit)}</span></h3>
      <p>${esc(t.tagline)}</p>
      <div class="meta"><span>${esc(t.lang)}</span><span class="dot"></span><span>since ${esc(t.since.slice(0, 7))}</span></div>
    </div>
  </a>`).join("");

const q = $("#q"), clear = $("#clear");
if (q) {
/* ── Tools: search + filter + sort, all client-side (the whole list is here) ── */
const state = { query: "", group: "all", sort: "newest" };
try { const s = JSON.parse(sessionStorage.getItem("finder") || "{}"); if (SORTS[s.sort]) state.sort = s.sort; if (s.group === "all" || GROUPS[s.group]) state.group = s.group; } catch {}

const groupsEl = $("#groups"), menu = $("#sort-menu"), sortBtn = $("#sort-btn");
$("#tool-count").textContent = TOOLS.length;
const groupKeys = ["all", ...Object.keys(GROUPS).filter((g) => TOOLS.some((t) => groupOf(t.name) === g))];
const countIn = (g) => (g === "all" ? TOOLS.length : TOOLS.filter((t) => groupOf(t.name) === g).length);
groupsEl.innerHTML = groupKeys.map((g) =>
  `<button type="button" role="radio" data-g="${g}">${g === "all" ? "All" : esc(GROUPS[g].label)}<small>${countIn(g)}</small></button>`).join("");
menu.innerHTML = Object.entries(SORTS).map(([k, s]) => `<button type="button" role="menuitemradio" data-s="${k}">${esc(s.label)}</button>`).join("");

function toolCard(t, query) {
  return `<li><a class="tool glass lit" href="${esc(t.url)}" target="_blank" rel="noopener">
    <div class="top"><img src="/assets/logos/${esc(t.name)}.svg" alt="" width="44" height="44" >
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

}

/* ── Overlays: one scrim, the work details and the search sheet ── */
const scrim = $("#scrim"), detail = $("#detail");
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
scrim?.addEventListener("click", () => close());
$("#detail-x")?.addEventListener("click", () => close());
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

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (openEl) { e.preventDefault(); close(); return; }
    if (q && document.activeElement === q) { if (q.value) clear.click(); else q.blur(); }
  }
  if (e.key === "/" && q && !/input|textarea|select/i.test(document.activeElement?.tagName)) { e.preventDefault(); q.focus(); }
});

/* ── Copy email ── */
const copy = $("#copy"), toast = $("#toast");
copy?.addEventListener("click", async () => {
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


requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add("ready")));
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── Home: the name leans toward the pointer, a little ── */
const name = $("#name");
if (name && !still && matchMedia("(pointer: fine)").matches) {
  document.body.style.perspective = "1400px";
  addEventListener("pointermove", (e) => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    name.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 6}deg) translateZ(0)`;
  }, { passive: true });
}

/* ── What I do: cards on an arc, scrolled sideways ── */
const arc = $("#arc");
if (arc) {
  const slots = $$(".slot", arc), dots = $$("#dots button");
  let cur = -1;
  const R = 1800; // radius of the arc, px
  function layout() {
    const mid = arc.scrollLeft + arc.clientWidth / 2;
    const step = slots[1] ? slots[1].offsetLeft - slots[0].offsetLeft : 1;
    let best = 0, bestD = 1e9;
    slots.forEach((el, i) => {
      const d = (el.offsetLeft + el.offsetWidth / 2 - mid) / step; // cards away from centre
      if (Math.abs(d) < Math.abs(bestD)) { bestD = d; best = i; }
      if (still) return;
      const th = Math.max(-60, Math.min(60, d * 11)) * Math.PI / 180;
      const x = 0, y = R * (1 - Math.cos(th));
      el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${th}rad) scale(${1 - Math.min(Math.abs(d), 3) * 0.05})`;
      el.style.opacity = String(Math.max(0.15, 1 - Math.abs(d) * 0.28));
    });
    if (best !== cur) {
      cur = best;
      slots.forEach((el, i) => { el.classList.toggle("on", i === cur); el.firstElementChild.setAttribute("aria-current", String(i === cur)); });
      dots.forEach((b, i) => { b.classList.toggle("on", i === cur); b.setAttribute("aria-current", String(i === cur)); });
    }
  }
  const go = (i) => {
    i = Math.max(0, Math.min(slots.length - 1, i));
    const el = slots[i];
    arc.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - arc.clientWidth / 2, behavior: still ? "auto" : "smooth" });
  };
  let raf = 0;
  arc.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; layout(); }); }, { passive: true });
  addEventListener("resize", () => { layout(); go(cur); });
  // a vertical wheel turns the arc
  arc.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    arc.scrollBy({ left: e.deltaY * (e.deltaMode === 1 ? 40 : 1), behavior: "auto" });
  }, { passive: false });
  // drag with the mouse (touch scrolls natively)
  let drag = null;
  arc.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag = { x: e.clientX, left: arc.scrollLeft, moved: false };
  });
  addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; arc.classList.add("drag"); }
    if (drag.moved) arc.scrollLeft = drag.left - dx;
  });
  addEventListener("pointerup", () => {
    if (!drag) return;
    const moved = drag.moved; drag = null;
    if (moved) { arc.classList.remove("drag"); layout(); go(cur); arc.addEventListener("click", (e) => e.stopPropagation(), { capture: true, once: true }); }
  });
  arc.addEventListener("click", (e) => { const s = e.target.closest(".slot"); if (s) go(+s.dataset.i); });
  dots.forEach((b) => b.addEventListener("click", () => go(+b.dataset.i)));
  $("#prev").addEventListener("click", () => go(cur - 1));
  $("#next").addEventListener("click", () => go(cur + 1));
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); go(cur + (e.key === "ArrowRight" ? 1 : -1)); }
    if (e.key === "Home") go(0);
    if (e.key === "End") go(slots.length - 1);
  });
  layout();
}
