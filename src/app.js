import { TOOLS } from "./tools.js";
import { GROUPS, SORTS, groupOf, view } from "./list.js";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Wrap every query word found in text with <mark>, case-insensitively. */
function hl(text, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  let out = esc(text);
  if (!words.length) return out;
  const re = new RegExp("(" + words.map((w) => esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
  return out.replace(re, "<mark>$1</mark>");
}

function card(t, q = "") {
  return `<a class="tool" href="${t.url}" target="_blank" rel="noopener">
    <div class="top">
      <img src="assets/logos/${t.name}.svg" alt="" width="44" height="44" loading="lazy">
      <div class="nm"><b>${hl(t.name, q)}</b><small><span class="dv">${esc(t.sanskrit)}</span> · ${hl(t.meaning, q)}</small></div>
      <svg class="arrow" viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg>
    </div>
    <p>${hl(t.tagline, q)}</p>
    <div class="meta"><span>${esc(GROUPS[groupOf(t.name)].label)}</span><span>${esc(t.lang)}</span></div>
  </a>`;
}

/* ── Featured ── */
const FEATURED = ["ekatva", "narada", "sutradhar", "vyom", "vishvakarma", "dvarapala"];
$("#featured").innerHTML = FEATURED.map((n) => TOOLS.find((t) => t.name === n)).filter(Boolean)
  .map((t) => `<div class="reveal">${card(t)}</div>`).join("");

/* ── Finder: search + filter + sort, all client-side (the whole list is here) ── */
const state = { query: "", group: "all", sort: "newest" };
try { Object.assign(state, JSON.parse(sessionStorage.getItem("finder") || "{}"), { query: "" }); } catch {}

const q = $("#q"), clear = $("#clear"), sortSel = $("#sort"), groupsEl = $("#groups");
sortSel.innerHTML = Object.entries(SORTS).map(([k, s]) => `<option value="${k}">${s.label}</option>`).join("");
sortSel.value = state.sort;

const groupKeys = ["all", ...Object.keys(GROUPS)];
const countIn = (g) => (g === "all" ? TOOLS.length : TOOLS.filter((t) => groupOf(t.name) === g).length);
groupsEl.innerHTML = groupKeys.map((g) =>
  `<button type="button" role="radio" data-g="${g}">${g === "all" ? "All" : GROUPS[g].label}<small>${countIn(g)}</small></button>`).join("");

function render() {
  const list = view(TOOLS, state);
  $("#grid").innerHTML = list.map((t) => `<li>${card(t, state.query)}</li>`).join("");
  const filtered = state.group !== "all" || state.query.trim();
  $("#count").textContent = filtered
    ? `${list.length} of ${TOOLS.length} tools · sorted by ${SORTS[state.sort].label}`
    : `${TOOLS.length} tools · sorted by ${SORTS[state.sort].label}`;
  $("#empty").hidden = list.length > 0;
  $("#empty-q").textContent = state.query.trim()
    ? `“${state.query.trim()}”` + (state.group !== "all" ? ` in ${GROUPS[state.group].label}` : "")
    : GROUPS[state.group]?.label || "";
  clear.hidden = !state.query;
  for (const b of groupsEl.children) b.setAttribute("aria-checked", String(b.dataset.g === state.group));
  try { sessionStorage.setItem("finder", JSON.stringify({ group: state.group, sort: state.sort })); } catch {}
}

q.addEventListener("input", () => { state.query = q.value; render(); });
clear.addEventListener("click", () => { q.value = state.query = ""; render(); q.focus(); });
sortSel.addEventListener("change", () => { state.sort = sortSel.value; render(); });
groupsEl.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  state.group = b.dataset.g; render();
});
groupsEl.addEventListener("keydown", (e) => { // arrow keys move along the radio group
  const i = groupKeys.indexOf(state.group), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!d) return; e.preventDefault();
  state.group = groupKeys[(i + d + groupKeys.length) % groupKeys.length]; render();
  groupsEl.querySelector(`[data-g="${state.group}"]`).focus();
});
$("#reset").addEventListener("click", () => { q.value = state.query = ""; state.group = "all"; render(); q.focus(); });
document.addEventListener("keydown", (e) => {
  const typing = /input|textarea|select/i.test(document.activeElement?.tagName);
  if (e.key === "/" && !typing) { e.preventDefault(); q.focus({ preventScroll: true }); $("#tools").scrollIntoView(); }
  if (e.key === "Escape" && document.activeElement === q) { if (q.value) clear.click(); else q.blur(); }
});
render();

/* ── Copy email ── */
const copy = $("#copy");
copy.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(copy.dataset.copy); } catch { return; }
  copy.classList.add("done"); copy.querySelector("span").textContent = "Copied";
  setTimeout(() => { copy.classList.remove("done"); copy.querySelector("span").textContent = "Copy"; }, 1800);
});

/* ── Reveal on scroll ── */
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
document.querySelectorAll(".reveal").forEach((el, i) => {
  el.style.transitionDelay = `${(i % 3) * 70}ms`;
  io.observe(el);
});

/* ── Where you are: the section in view gets the near-white pill ── */
const links = [...document.querySelectorAll("[data-spy]")];
const spy = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  links.forEach((a) => a.classList.toggle("here", a.hash === "#" + e.target.id));
}), { rootMargin: "-45% 0px -50% 0px" });
links.forEach((a) => { const s = document.querySelector(a.hash); if (s) spy.observe(s); });
spy.observe($("#top"));
