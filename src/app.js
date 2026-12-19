import { TOOLS, PICKS } from "./tools.js";
import { GROUPS, SORTS, groupOf, view, fold } from "./list.js";

/* The portfolio's script. What belongs to the whole visit (the nav and its pill, the lens, tooltips, the email menu,
   back to the top, fluid wheel scrolling) starts once; what belongs to one page mounts into #main and is taken down,
   every listener with it, before the next page. Moving between pages never reloads: the next page is fetched, the
   pill travels to it while the content drifts away, and the new content rises in (the same in every browser). */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ARROW = `<svg class="arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 17 17 7M9 7h8v8"/></svg>`;
const byName = (n) => TOOLS.find((t) => t.name === n);
const html = document.documentElement, main = $("#main");
if (main && !main.hasAttribute("tabindex")) main.tabIndex = -1;   // so screen readers hear each new page
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;
const lerp = (a, b, t) => a + (b - a) * t;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// a frame that always comes: the next animation frame, or 40 ms at the latest (some views pause animation frames)
const frame = (fn) => { let done = false; const go = () => { if (!done) { done = true; fn(performance.now()); } }; requestAnimationFrame(go); setTimeout(go, 40); };
let openEl = null, closeMail = () => {};

/** Wrap every query word found in text with <mark>, case-insensitively. */
function hl(text, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const out = esc(text);
  if (!words.length) return out;
  const re = new RegExp("(" + words.map((w) => esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
  return out.replace(re, "<mark>$1</mark>");
}

/* ── scrolling for you (back to the top, a number's story): slow in, slow out, paced by the distance; your own wheel,
   touch or keys take over at once ── */
let glideId = 0, gliding = false;
const stopGlide = () => { glideId++; gliding = false; };
["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => addEventListener(t, (e) => { if (gliding && !(t === "pointerdown" && e.target.closest?.("a,button"))) stopGlide(); }, { passive: true }));
function glideTo(y, done) {
  stopGlide();
  const from = scrollY, to = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight)), d = to - from;
  if (still || Math.abs(d) < 2) { scrollTo({ top: to, behavior: "instant" }); done && done(); return; }
  const dur = Math.min(2200, 700 + Math.sqrt(Math.abs(d)) * 22), t0 = performance.now(), mine = ++glideId;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  gliding = true;
  const step = (now) => {
    if (mine !== glideId) return;
    const t = Math.min(1, (now - t0) / dur);
    scrollTo({ top: from + d * ease(t), behavior: "instant" });
    if (t < 1) frame(step); else { gliding = false; done && done(); }
  };
  frame(step);
}

/* ── one toast for every page ── */
const toastEl = () => $("#toast") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "toast", className: "toast glass" }));

/* ── Expanding icons: a fixed footprint, and a glass pill inside it that slides open with the name.
   The footprint never changes size, so nothing around it moves and the pointer can't slip off. ── */
function xp(el, label, left = false) {
  if (!el || el.classList.contains("xp")) return;
  const inner = document.createElement("span"); inner.className = "xp-in";
  while (el.firstChild) inner.append(el.firstChild);
  const l = document.createElement("span"); l.className = "xp-label"; l.setAttribute("aria-hidden", "true");
  const lt = document.createElement("span"); lt.className = "t"; lt.textContent = label; l.append(lt);   // the name, in a box that opens to exactly its width
  inner.append(l); el.append(inner);
  el.classList.add("xp"); if (left) el.classList.add("left");
  el.removeAttribute("data-tip");
}
$$(".reach a").forEach((a) => xp(a, a.dataset.tip || a.getAttribute("aria-label"), true));
xp($("#totop"), "Back to top", true);

/* ── Growing icons (inside boxes): the tile itself widens with its name on the right. Neighbours are pushed, never covered;
   rows may wrap and the box grows. Every move glides like water, and a tile stays open until the pointer leaves both
   where it started and where it ended up, so a wrap can't make it flicker. ── */
function xf(el, label) {
  if (!el || el.classList.contains("xf")) return;
  const ico = document.createElement("span"); ico.className = "xf-ico";
  while (el.firstChild) ico.append(el.firstChild);
  const l = document.createElement("span"); l.className = "xf-label"; l.setAttribute("aria-hidden", "true"); l.textContent = label;
  el.append(ico, l); el.classList.add("xf"); el.removeAttribute("data-tip");
}

/* ── The gliding lens (as on the blog), used by every group of buttons (the nav, the reach spheres): tinted glass that
   travels to the item you point at, in its colour, and fits it (and its name, as it opens). A critically damped spring
   moves it in small fixed steps (the same glide at any frame rate; it bends toward a new item instead of restarting),
   and it stretches a little along its path, like a drop. ── */
function glide(host, items, { pill = (el) => el, colour = () => "#f4f4f2" } = {}) {
  if (!host || !items.length || !matchMedia("(hover:hover) and (pointer:fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const lens = document.createElement("span"); lens.className = "glide-lens"; lens.setAttribute("aria-hidden", "true"); host.append(lens);   // last, so nth-child colours stay
  const W = 2 * Math.PI;   // settles in about a second
  const at = (el) => { const h = host.getBoundingClientRect(), r = pill(el).getBoundingClientRect();
    return { x: r.left - h.left - host.clientLeft, y: r.top - h.top - host.clientTop, w: r.width, h: r.height }; };
  let cur = null, raf = 0, last = 0, idle = 0, live = false, p = null, v = { x: 0, y: 0, w: 0, h: 0 };
  const step = (now) => {
    let dt = Math.min(0.25, (now - (last || now)) / 1000); last = now;
    if (cur) { const g = at(cur);
      while (dt > 0) { const s = Math.min(1 / 120, dt); dt -= s;
        for (const k of ["x", "y", "w", "h"]) { v[k] += (W * W * (g[k] - p[k]) - 2 * W * v[k]) * s; p[k] += v[k] * s; } } }
    const sx = Math.min(22, Math.abs(v.x) * 0.045), sy = Math.min(22, Math.abs(v.y) * 0.045);
    lens.style.transform = `translate(${(p.x - sx / 2).toFixed(2)}px,${(p.y - sy / 2).toFixed(2)}px)`;
    lens.style.width = (p.w + sx).toFixed(2) + "px"; lens.style.height = (p.h + sy).toFixed(2) + "px";
    const still = !cur || Object.values(v).every((x) => Math.abs(x) < 0.5);
    raf = live || !still ? requestAnimationFrame(step) : 0;
  };
  // the item under the pointer is picked from real pointer movement only: an item sliding under a still pointer
    // (as names open and close) changes nothing, so the bar never jumps
    host.classList.add("js-hot");
    const pick = (el) => {
    clearTimeout(idle);
    if (!cur) { p = at(el); v = { x: 0, y: 0, w: 0, h: 0 };
      lens.style.transition = "none"; lens.style.setProperty("--lc", colour(el)); void lens.offsetWidth; lens.style.transition = ""; }
    cur = el; live = true; host.classList.add("gliding"); lens.style.setProperty("--lc", colour(el));
    if (!raf) { last = 0; raf = requestAnimationFrame(step); }
    items.forEach((i) => i.classList.toggle("hot", i === el));
    };
    host.addEventListener("pointermove", (e) => { const el = items.find((i) => i.contains(e.target)); if (el && (el !== cur || !host.classList.contains("gliding"))) pick(el); });
  host.addEventListener("pointerleave", () => { host.classList.remove("gliding"); items.forEach((i) => i.classList.remove("hot")); idle = setTimeout(() => { live = false; cur = null; }, 1100); });
}
const reachEl = $(".reach");
if (reachEl) glide(reachEl, $$("a", reachEl), { pill: (a) => a.querySelector(".xp-in") || a, colour: (a) => getComputedStyle(a).getPropertyValue("--b").trim() || "#f4f4f2" });
const navDock = $("nav.dock");
const realTabs = () => (navDock ? $$(".tabs:not(.pill-ink) a", navDock) : []);
if (navDock) {
  // each tab's name opens to exactly its width, so the whole slow-in, slow-out curve is seen
  $$(".tabs a .lb", navDock).forEach((lb) => lb.style.setProperty("--lw", Math.ceil(lb.scrollWidth) + 1 + "px"));
  glide(navDock, [...$$(".brand", navDock), ...realTabs()]);
}

/* ── the nav's near-white pill: it sits on the page you're on and travels to the next one when you move. It carries a
   dark copy of the tab row inside it, so whatever passes under it reads dark and nothing vanishes on white. ── */
let pillEl = null, pillInk = null, tabsEl = null, pillAt = null, pillV = { x: 0, w: 0, o: 0 }, pillRaf = 0, pillLast = 0, pillAlive = 0, pillLastGoal = null;
const onItem = () => navDock && ($(".tabs:not(.pill-ink) a.on", navDock) || $(".brand.on", navDock));
const pillGoal = () => {
  const el = onItem();
  if (!el) return pillLastGoal ? { ...pillLastGoal, o: 0 } : null;
  const h = navDock.getBoundingClientRect(), r = el.getBoundingClientRect();
  pillLastGoal = { x: r.left - h.left - navDock.clientLeft, w: r.width, o: el.classList.contains("brand") ? 0 : 1, y: r.top - h.top - navDock.clientTop, h: r.height };
  if (pillAt && pillAt.o < 0.02 && pillLastGoal.o === 1) { pillAt.x = pillLastGoal.x; pillAt.w = pillLastGoal.w; }
  return pillLastGoal;
};
const pillStep = (now) => {
  let dt = Math.min(0.25, (now - (pillLast || now)) / 1000); pillLast = now;
  const g = pillGoal(); if (!g) { pillRaf = 0; return; }
  if (!pillAt) pillAt = { x: g.x, w: g.w, o: g.o };
  const W = 2 * Math.PI;
  while (dt > 0) { const s = Math.min(1 / 120, dt); dt -= s;
    for (const k of ["x", "w", "o"]) { pillV[k] += (W * W * (g[k] - pillAt[k]) - 2 * W * pillV[k]) * s; pillAt[k] += pillV[k] * s; } }
  pillEl.style.transform = `translate(${pillAt.x.toFixed(2)}px,${g.y.toFixed(2)}px)`;
  pillEl.style.width = pillAt.w.toFixed(2) + "px"; pillEl.style.height = g.h + "px";
  if (pillInk) { const h = navDock.getBoundingClientRect(), t = tabsEl.getBoundingClientRect();
    pillInk.style.transform = `translate(${(t.left - h.left - navDock.clientLeft - pillAt.x).toFixed(2)}px,${(t.top - h.top - navDock.clientTop - g.y).toFixed(2)}px)`; }
  pillEl.style.opacity = Math.max(0, Math.min(1, pillAt.o)).toFixed(3);
  const quiet = Math.abs(pillV.x) < 0.3 && Math.abs(pillV.w) < 0.3 && Math.abs(pillV.o) < 0.01 && Math.abs(g.x - pillAt.x) < 0.3 && Math.abs(g.w - pillAt.w) < 0.3 && Math.abs(g.o - pillAt.o) < 0.01;
  pillRaf = now < pillAlive || !quiet ? (frame(pillStep), 1) : 0;
};
const pillKick = (ms = 1400) => { if (!pillEl) return; pillAlive = performance.now() + ms; if (!pillRaf) { pillLast = 0; pillRaf = 1; frame(pillStep); } };
if (navDock && !still) {
  pillEl = document.createElement("span"); pillEl.className = "dock-pill"; pillEl.setAttribute("aria-hidden", "true");
  tabsEl = $(".tabs", navDock);
  if (tabsEl) {
    pillInk = tabsEl.cloneNode(true); pillInk.className = "tabs pill-ink"; pillInk.removeAttribute("id");
    $$("a", pillInk).forEach((a) => { a.removeAttribute("href"); a.removeAttribute("aria-current"); a.tabIndex = -1; });
    pillEl.append(pillInk);
    const copyTabs = $$("a", pillInk);
    new MutationObserver(() => realTabs().forEach((a, i) => { copyTabs[i].className = a.className; })).observe(tabsEl, { subtree: true, attributes: true, attributeFilter: ["class"] });
  }
  navDock.prepend(pillEl); navDock.classList.add("js-pill");
  pillKick(600);
  navDock.addEventListener("transitionrun", () => pillKick());
  addEventListener("resize", () => { pillAt = null; pillKick(300); });
  if ("ResizeObserver" in window) new ResizeObserver(() => pillKick(600)).observe(navDock);
  document.fonts?.ready.then(() => { pillAt = null; pillKick(300); });
}
const setOn = (el) => {
  if (!navDock) return;
  [...$$(".brand", navDock), ...realTabs()].forEach((t) => { t.classList.toggle("on", t === el); t === el ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current"); });
  pillKick();
};
const navItemFor = (path) => navDock && [...$$(".brand", navDock), ...realTabs()].find((t) => new URL(t.href, location.href).pathname === path);

/* ── back to the top: shows once you've scrolled, glides up slow in, slow out ── */
const totop = $("#totop");
const syncTop = () => totop && totop.classList.toggle("on", document.scrollingElement.scrollHeight > innerHeight * 1.4 && scrollY > innerHeight * 0.6);
if (totop) {
  addEventListener("scroll", syncTop, { passive: true }); addEventListener("resize", syncTop); syncTop();
  totop.addEventListener("click", () => { if (!scrollY) return; glideTo(0); (main || document.body).focus?.({ preventScroll: true }); });
}

/* ── once revealed, hover moves shouldn't wait on the reveal delay ── */
document.addEventListener("transitionend", (e) => { if (e.target.classList?.contains("in")) e.target.style.transitionDelay = ""; });

/* ── The lit rim follows the pointer ── */
document.addEventListener("pointermove", (e) => {
  const el = e.target.closest?.(".lit"); if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - r.left}px`); el.style.setProperty("--my", `${e.clientY - r.top}px`);
}, { passive: true });

/* ── Tooltips: one glass pill, placed beside whatever has data-tip (on any page, as pages come and go) ── */
const tip = $("#tip");
let hideTip = () => {};
if (tip && fine) {
  let showT = 0, hideT = 0, curEl = null;
  const place = (el) => {
    const r = el.getBoundingClientRect(), side = el.closest(".reach") ? "left" : "top";
    tip.textContent = el.dataset.tip;
    const w = tip.offsetWidth, h = tip.offsetHeight, gap = 10;
    let x, y;
    if (side === "left") { x = r.left - w - gap - 4; y = r.top + r.height / 2 - h / 2; tip.style.setProperty("--o", "100% 50%"); }
    else { x = r.left + r.width / 2 - w / 2; y = r.top - h - gap; tip.style.setProperty("--o", "50% 100%"); }
    x = Math.max(8, Math.min(innerWidth - w - 8, x));
    tip.style.setProperty("--x", `${x}px`); tip.style.setProperty("--y", `${y}px`);
  };
  const show = (el) => {
    clearTimeout(hideT); clearTimeout(showT);
    const moving = tip.classList.contains("on");
    showT = setTimeout(() => {
      if (!moving) { tip.classList.add("instant"); place(el); tip.offsetWidth; tip.classList.remove("instant"); } else place(el);
      tip.classList.add("on"); curEl = el;
    }, moving ? 0 : 140);
  };
  const hide = () => { clearTimeout(showT); hideT = setTimeout(() => { tip.classList.remove("on"); curEl = null; }, 60); };
  hideTip = () => { clearTimeout(showT); tip.classList.remove("on"); curEl = null; };
  document.addEventListener("pointerover", (e) => { const el = e.target.closest?.("[data-tip]"); if (el && el !== curEl) show(el); });
  document.addEventListener("pointerout", (e) => { const el = e.target.closest?.("[data-tip]"); if (el && !el.contains(e.relatedTarget)) hide(); });
  document.addEventListener("focusin", (e) => { const el = e.target.closest?.("[data-tip]"); if (el) show(el); });
  document.addEventListener("focusout", (e) => { if (e.target.closest?.("[data-tip]")) hide(); });
  addEventListener("scroll", () => { if (curEl) hide(); }, { passive: true });
}

/* ── Fluid scrolling: the wheel glides on long pages (trackpads and touch stay native) ── */
if (fine && !still) {
  const root = document.scrollingElement;
  let y = root.scrollTop, goal = y, run = false, last = 0;
  const max = () => root.scrollHeight - innerHeight;
  const step = (now) => {
    const dt = Math.min(64, now - (last || now - 16)); last = now;
    y += (goal - y) * (1 - Math.exp(-dt / 110));
    if (Math.abs(goal - y) < 0.5) y = goal;
    root.scrollTop = y;
    if (y !== goal) frame(step); else { run = false; last = 0; }
  };
  const inScroller = (el) => {
    for (; el && el !== document.body; el = el.parentElement) {
      const s = getComputedStyle(el);
      if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight) return true;
    }
    return false;
  };
  addEventListener("wheel", (e) => {
    // a mouse wheel moves in big notches; a trackpad sends small, fractional steps: leave those native
    const notch = e.deltaMode === 1 || (Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY));
    if (!document.body.classList.contains("inner") || e.ctrlKey || !notch || Math.abs(e.deltaX) > Math.abs(e.deltaY) || document.body.style.overflow === "hidden" || inScroller(e.target)) return;
    e.preventDefault();
    if (!run) { y = root.scrollTop; goal = y; }
    goal = Math.max(0, Math.min(max(), goal + e.deltaY * (e.deltaMode === 1 ? 40 : 1)));
    if (!run) { run = true; frame(step); }
  }, { passive: false });
  addEventListener("scroll", () => { if (!run) y = goal = root.scrollTop; }, { passive: true });
}

/* ── Email: one click opens a menu right away (copy, Gmail, mail app) ── */
const EMAIL = "theyashsawarkar@gmail.com";
{
  const ic = {
    copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    ok: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    gmail: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="4"/><path d="m4 7 8 6 8-6"/></svg>',
    send: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5Z"/></svg>',
  };
  const menu = document.createElement("div");
  menu.className = "mailmenu glass"; menu.setAttribute("role", "menu"); menu.setAttribute("aria-label", "Email " + EMAIL);
  menu.innerHTML = `<div class="mm-head"><small>Email</small><b>${EMAIL}</b></div>
    <button type="button" role="menuitem" data-act="copy"><i>${ic.copy}</i><span>Copy address</span></button>
    <a role="menuitem" data-act="gmail" href="https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}" target="_blank" rel="noopener"><i>${ic.gmail}</i><span>Write in Gmail</span><small>new tab</small></a>
    <a role="menuitem" data-act="app" href="mailto:${EMAIL}"><i>${ic.send}</i><span>Open mail app</span></a>`;
  document.body.append(menu);
  const items = $$("[role=menuitem]", menu);
  let owner = null, closeT = 0;
  const reset = () => {
    const [c, , m] = items;
    c.className = ""; c.querySelector("i").innerHTML = ic.copy; c.querySelector("span").textContent = "Copy address";
    m.className = ""; m.querySelector("span").textContent = "Open mail app";
  };
  function place(t) {
    const r = t.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight, gap = 12;
    let x, y, o;
    if (t.closest(".reach")) { x = r.left - w - gap; y = r.bottom - h; o = "100% 100%"; }
    else if (r.bottom + gap + h < innerHeight - 90) { x = r.left + r.width / 2 - w / 2; y = r.bottom + gap; o = "50% 0"; }
    else { x = r.left + r.width / 2 - w / 2; y = r.top - gap - h; o = "50% 100%"; }
    x = Math.max(12, Math.min(innerWidth - w - 12, x)); y = Math.max(12, y);
    menu.style.setProperty("--x", x + "px"); menu.style.setProperty("--y", y + "px"); menu.style.setProperty("--o", o);
  }
  function open(t) {
    clearTimeout(closeT); reset();
    if (owner && owner !== t) owner.setAttribute("aria-expanded", "false");
    owner = t; t.setAttribute("aria-expanded", "true");
    $("#tip")?.classList.remove("on");
    if (!menu.classList.contains("on")) { menu.style.transition = "none"; place(t); menu.offsetWidth; menu.style.transition = ""; } else place(t);
    menu.classList.add("on");
    frame(() => items[0].focus({ preventScroll: true }));
  }
  function close(back = true) {
    if (!owner) return;
    menu.classList.remove("on"); owner.setAttribute("aria-expanded", "false");
    if (back) owner.focus({ preventScroll: true });
    owner = null;
  }
  // every email button on every page (they come and go with the pages): one listener for all
  document.addEventListener("click", (e) => { const t = e.target.closest?.("[data-email]"); if (!t) return; e.preventDefault(); owner === t ? close() : open(t); });
  closeMail = () => close(false);
  items[0].addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(EMAIL); } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: EMAIL }); document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    items[0].className = "done"; items[0].querySelector("i").innerHTML = ic.ok; items[0].querySelector("span").textContent = "Copied";
    closeT = setTimeout(() => close(), 1100);
  });
  items[1].addEventListener("click", () => { closeT = setTimeout(() => close(false), 250); });
  items[2].addEventListener("click", () => {
    items[2].className = "busy"; items[2].querySelector("span").textContent = "Opening your mail app…";
    closeT = setTimeout(() => close(false), 1800);
  });
  document.addEventListener("pointerdown", (e) => { if (owner && !menu.contains(e.target) && !e.target.closest("[data-email]")) close(false); });
  menu.addEventListener("keydown", (e) => {
    const i = items.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus(); }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    if (e.key === "Tab") close(false);
  });
  addEventListener("resize", () => owner && place(owner));
  addEventListener("scroll", () => owner && place(owner), { passive: true });
}

/* ── one page's parts: mounted into #main, taken down (listeners and observers with them) before the next page ── */
let pageAc = new AbortController();
function mount() {
  pageAc = new AbortController();
  const signal = pageAc.signal, on = { signal };
  {
    /* ── the shlokas take turns (content/site.json): a slow drift (--swap), then each verse stays a solid `stay` seconds,
       counted from when it has fully arrived. Reading it (the pointer on it) or leaving the tab pauses the clock, and
       coming back resumes it with the time that was left, so nothing ever swaps early. ── */
    const fig = $(".shloka[data-stay]"), verses = fig ? $$(".verse", fig) : [];
    if (verses.length > 1) {
      const swap = parseFloat(fig.dataset.swap) || 2.5, stay = parseFloat(fig.dataset.stay) || 35;
      fig.style.setProperty("--swap", swap + "s");
      const arrive = still ? 0 : swap * 1000 * 1.9;   // the source line settles last
      let at = 0, timer = 0, due = 0, left = 0, paused = false;
      const show = (n) => {
        const v = verses[n]; v.classList.add("enter"); void v.offsetWidth; v.classList.remove("enter");   // rise from below
        verses.forEach((x, i) => { x.classList.toggle("on", i === n); i === n ? x.removeAttribute("aria-hidden") : x.setAttribute("aria-hidden", "true"); });
        at = n;
      };
      const schedule = (ms) => { clearTimeout(timer); due = performance.now() + ms; timer = setTimeout(advance, ms); };
      function advance() { show((at + 1) % verses.length); schedule(arrive + stay * 1000); }
      const pause = () => { if (paused) return; paused = true; left = Math.max(0, due - performance.now()); clearTimeout(timer); };
      const resume = () => { if (!paused) return; paused = false; schedule(Math.max(left, 3000)); };
      fig.addEventListener("pointerenter", pause, on); fig.addEventListener("pointerleave", resume, on);
      document.addEventListener("visibilitychange", () => (document.hidden ? pause() : resume()), on);
      signal.addEventListener("abort", () => clearTimeout(timer));
      schedule(stay * 1000);
    }
  }
  {
    /* ── Picks: five tools as a bento, two wide then three ── */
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
    groupsEl.insertAdjacentHTML("beforeend", groupKeys.map((g) =>
      `<button type="button" role="radio" data-g="${g}">${g === "all" ? "All" : esc(GROUPS[g].label)}<small>${countIn(g)}</small></button>`).join(""));
    const segInd = $("#seg-ind");
    const moveSeg = () => {
      const b = groupsEl.querySelector('[aria-checked="true"]'); if (!segInd || !b) return;
      segInd.style.width = `${b.offsetWidth}px`; segInd.style.transform = `translateX(${b.offsetLeft}px)`;
    };

    menu.innerHTML = Object.entries(SORTS).map(([k, s]) => `<button type="button" role="menuitemradio" data-s="${k}">${esc(s.label)}</button>`).join("");

    function toolCard(t, query, i) {
      return `<li style="--d:${Math.min(i, 14)}"><a class="tool" href="${esc(t.url)}" target="_blank" rel="noopener">
        <div class="t-top"><img src="/assets/logos/${esc(t.name)}.svg" alt="" width="50" height="50"><span class="t-go" aria-hidden="true">${ARROW}</span></div>
        <h3 class="nm"><b>${hl(t.name, query)}</b> <span class="dv">${esc(t.sanskrit)}</span></h3>
        <p class="t-mean">${hl(t.meaning, query)}</p>
        <p class="t-line">${hl(t.tagline, query)}</p>
        <div class="t-foot"><span>${esc(GROUPS[groupOf(t.name)].label)}</span><span>${hl(t.lang, query)}</span></div>
      </a></li>`;
    }

    function render() {
      const list = view(TOOLS, state);
      $("#grid").innerHTML = list.map((t, i) => toolCard(t, state.query, i)).join("");
      const filtered = state.group !== "all" || state.query.trim();
      $("#count").textContent = filtered ? `${list.length} of ${TOOLS.length}` : `${TOOLS.length} tools`;
      $("#empty").classList.toggle("on", list.length === 0);
      $("#grid").hidden = list.length === 0;
      $("#empty-q").textContent = (state.query.trim() ? `“${state.query.trim()}”` : "") +
        (state.group !== "all" ? `${state.query.trim() ? " in " : ""}${GROUPS[state.group].label}` : "");
      clear.hidden = !state.query;
      $("#sort-label").textContent = SORTS[state.sort].label;
      for (const b of groupsEl.querySelectorAll("button")) b.setAttribute("aria-checked", String(b.dataset.g === state.group));
      moveSeg();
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
    document.addEventListener("click", (e) => { if (!e.target.closest(".sortbtn")) setMenu(false); }, on);
    render();

    }

    /* ── Projects: the logo cloud, every tool drifting gently; each one links to its site ── */
    const cloud = $("#cloud");
    if (cloud) cloud.innerHTML = TOOLS.map((t, i) =>
      `<a class="cl" role="listitem" style="--i:${i}" href="${esc(t.url)}" target="_blank" rel="noopener" data-tip="${esc(t.name)}" aria-label="${esc(t.name)}: ${esc(t.tagline)}"><img src="/assets/logos/${esc(t.name)}.svg" alt="" width="46" height="46"></a>`).join("");
    const tc = $("#tool-count"); if (tc) tc.textContent = TOOLS.length;

    $$(".profiles a").forEach((a) => xf(a, a.dataset.tip || a.getAttribute("aria-label")));
    $$(".cloud .cl").forEach((a) => xf(a, a.dataset.tip));
    {
      const xfStill = matchMedia("(prefers-reduced-motion: reduce)").matches, xfFine = matchMedia("(pointer: fine)").matches;
      const groups = new Set($$(".xf").map((el) => el.parentElement.closest(".techs, .profiles, .cloud") || el.parentElement));
      const rectOf = (el) => el.getBoundingClientRect();
      const inside = (r, x, y, pad = 2) => r && x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
      let open = null, origin = null;
      // water: each item's visual position follows its layout position; each box's height follows its content
      const state = new Map(); let running = false, last = 0;
      const lay = (el) => { let x = 0, y = 0, n = el; x = el.offsetLeft; y = el.offsetTop; return [x, y]; };
      function settle(now) {
        const dt = Math.min(64, now - (last || now - 16)); last = now;
        const k = xfStill ? 1 : 1 - Math.exp(-dt / 150);
        let moving = false;
        for (const g of groups) {
          for (const el of g.querySelectorAll(".xf")) {
            const [lx, ly] = lay(el); let s = state.get(el);
            if (!s) { s = { vx: lx, vy: ly, sx: 0, sy: 0 }; state.set(el, s); }
            if (xfStill) { s.vx = lx; s.vy = ly; } else {
              const w = 9, h = dt / 1000; // ~0.7 s, critically damped
              s.sx += (w * w * (lx - s.vx) - 2 * w * (s.sx || 0)) * h; s.vx += s.sx * h;
              s.sy += (w * w * (ly - s.vy) - 2 * w * (s.sy || 0)) * h; s.vy += s.sy * h;
            }
            const dx = s.vx - lx, dy = s.vy - ly;
            if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3 && Math.abs(s.sx || 0) + Math.abs(s.sy || 0) < 2) { s.vx = lx; s.vy = ly; s.sx = s.sy = 0; el.style.transform = ""; }
            else { el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`; moving = true; }
          }
          const want = g.scrollHeight; let hs = state.get(g);
          if (typeof hs !== "object" || hs === null) hs = { h: g.offsetHeight, v: 0 };
          if (xfStill) hs.h = want; else { const w = 9, t = dt / 1000; hs.v += (w * w * (want - hs.h) - 2 * w * hs.v) * t; hs.h += hs.v * t; }
          if (Math.abs(want - hs.h) < 0.5 && Math.abs(hs.v) < 2) { hs.h = want; hs.v = 0; g.style.height = ""; } else { g.style.height = hs.h + "px"; moving = true; }
          state.set(g, hs);
        }
        if (moving || now - openedAt < 800) frame(settle); else { running = false; last = 0; }
      }
      let openedAt = 0;
      const kick = () => { openedAt = performance.now(); if (!running) { running = true; frame(settle); } };
      // seed positions so the first move starts from where things are
      for (const g of groups) { state.set(g, { h: g.offsetHeight, v: 0 }); for (const el of g.querySelectorAll(".xf")) { const [x, y] = lay(el); state.set(el, { vx: x, vy: y, sx: 0, sy: 0 }); } }
      // read where everything really is right now (fonts, entrances and resizes may have moved things since load)
      function sync() {
        if (running) return;
        for (const g of groups) {
          state.set(g, { h: g.offsetHeight, v: 0 }); g.style.height = "";
          for (const el of g.querySelectorAll(".xf")) { const [x, y] = lay(el); state.set(el, { vx: x, vy: y, sx: 0, sy: 0 }); el.style.transform = ""; }
        }
      }
      addEventListener("resize", sync, on);
      document.fonts?.ready.then(sync);
      function setOpen(el) {
        if (open === el) return;
        sync();
        if (open) { open.classList.remove("open"); }
        open = el; origin = el ? rectOf(el) : null;
        if (el) {
          const l = el.querySelector(".xf-label");
          el.style.setProperty("--lw", l.scrollWidth + "px");
          el.classList.add("open");
        }
        kick();
      }
      if (xfFine) {
        // hover intent: open only after the pointer rests on a tile; close only after it has really left
        const OPEN_AFTER = 200, CLOSE_AFTER = 140;
        let want = null, openT = 0, closeT = 0;
        addEventListener("pointermove", (e) => {
          const x = e.clientX, y = e.clientY;
          const away = open && !inside(rectOf(open), x, y) && !inside(origin, x, y);
          if (away) { if (!closeT) closeT = setTimeout(() => { closeT = 0; setOpen(null); }, CLOSE_AFTER); }
          else if (closeT) { clearTimeout(closeT); closeT = 0; }
          const t = e.target.closest?.(".xf");
          const target = t && t !== open && (!open || away) ? t : null;
          if (target !== want) {
            clearTimeout(openT); want = target;
            if (target) openT = setTimeout(() => { want = null; clearTimeout(closeT); closeT = 0; setOpen(target); }, OPEN_AFTER);
          }
        }, { passive: true, signal });
        document.addEventListener("pointerleave", () => { clearTimeout(openT); want = null; setOpen(null); }, on);
        addEventListener("scroll", () => { if (open) origin = rectOf(open); }, { passive: true, signal });
      }
      for (const el of $$(".xf")) {
        el.addEventListener("focus", () => setOpen(el));
        el.addEventListener("blur", () => { if (open === el) setOpen(null); });
      }
    }

    /* ── Overlays: one scrim, the work details and the search sheet ── */
    const scrim = $("#scrim"), detail = $("#detail");
    let lastFocus = null;
    openEl = null;
    function open(el) {
      if (openEl) close(true);
      lastFocus = document.activeElement; openEl = el;
      el.hidden = false; scrim.classList.add("on"); document.body.style.overflow = "hidden";
      frame(() => frame(() => el.classList.add("on")));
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
    }, on);

    function openLib() {
      const lib = $("#library"); if (!lib) return;
      open(lib); lib.querySelector(".lib-body").scrollTop = 0;
      const qq = $("#q"); qq.dispatchEvent(new Event("input"));
      frame(() => { $$("#groups [aria-checked]").length && $("#seg-ind") && (() => { const b = $('#groups [aria-checked="true"]'); const i = $("#seg-ind"); i.style.transition = "none"; i.style.width = b.offsetWidth + "px"; i.style.transform = `translateX(${b.offsetLeft}px)`; i.offsetWidth; i.style.transition = ""; })(); });
      setTimeout(() => qq.focus({ preventScroll: true }), 80);
    }
    $("#open-lib")?.addEventListener("click", openLib);
    $("#lib-x")?.addEventListener("click", () => close());
    for (const b of $$(".sugg")) b.addEventListener("click", () => { const qq = $("#q"); qq.value = b.textContent; qq.dispatchEvent(new Event("input")); qq.focus(); });
    if ($("#library") && /^#(tools|all)$/.test(location.hash)) { if (document.readyState === "complete") frame(openLib); else addEventListener("load", openLib, { once: true, signal }); }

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
        if (openEl && q && document.activeElement === q && q.value) { e.preventDefault(); clear.click(); return; }
        if (openEl) { e.preventDefault(); close(); return; }
        if (q && document.activeElement === q) { if (q.value) clear.click(); else q.blur(); }
      }
      if (e.key === "/" && q && !/input|textarea|select/i.test(document.activeElement?.tagName)) { e.preventDefault(); if ($("#library") && !openEl) openLib(); else q.focus(); }
    }, on);

    /* ── Copy email ── */
    const copy = $("#copy"), toast = toastEl();
    copy?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(copy.dataset.copy); } catch { return; }
      copy.classList.add("done"); copy.querySelector("span").textContent = "Copied";
      toast.textContent = "Email copied"; toast.classList.add("on");
      setTimeout(() => { copy.classList.remove("done"); copy.querySelector("span").textContent = "Copy"; toast.classList.remove("on"); }, 1800);
    });

    /* ── Books and the resume download when clicked; a short message says so ── */
    let dlT = 0;
    document.addEventListener("click", (e) => {
      const a = e.target.closest?.("a[download][data-book]"); if (!a) return;
      const t = toastEl(); t.textContent = "Downloading " + a.dataset.book; t.classList.add("on");
      clearTimeout(dlT); dlT = setTimeout(() => t.classList.remove("on"), 2200);
    }, on);

    $("[data-print]")?.addEventListener("click", () => print(), on);
    // the resume's contact icons get the nav's gliding lens
    // the PDF's own print layout, and links that work from a file (the site's own pages, at its real address)
    if ($(".rv-sheet") && new URLSearchParams(location.search).has("pdf")) {
      document.documentElement.classList.add("pdf");
      $$('.rv-sheet a[href^="/"]').forEach((a) => { a.href = "https://theyashsawarkar.dev" + a.getAttribute("href"); });
    }
    // fetch the print fonts now, so Print (or Ctrl+P) never prints before they arrive
    if ($(".rv-sheet") && document.fonts) ["400", "500", "600", "700"].forEach((w) => document.fonts.load(`${w} 10px "Inter Print"`)), document.fonts.load('500 10px "JetBrains Mono Print"');
    const rvc = $(".rv-contact");
    if (rvc) {
      $$(".lb", rvc).forEach((lb) => lb.style.setProperty("--lw", Math.ceil(lb.scrollWidth) + 1 + "px"));   // names open to their exact width
      glide(rvc, $$("a", rvc), { colour: (a) => getComputedStyle(a).getPropertyValue("--b").trim() || "#f4f4f2" });
    }

    /* ── Reveal on scroll ── */
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    signal.addEventListener("abort", () => io.disconnect());
    $$(".reveal").forEach((el, i) => { el.style.transitionDelay = `${(i % 3) * 70}ms`; io.observe(el); });

    /* ── Home: the name arrives letter by letter, then leans toward the pointer ── */
    const name = $("#name");
    if (name) {
      let k = 0;
      for (const w of $$(".w", name)) {
        const host = w.querySelector("em") || w;
        host.innerHTML = [...host.textContent].map((ch) => `<span class="ch" aria-hidden="true" style="--i:${k++}">${esc(ch)}</span>`).join("");
      }
      $$(".skills-line li").forEach((li, i) => li.style.setProperty("--i", i));
      if (!still && fine) {
        let tx = 0, ty = 0, x = 0, y = 0, run = false;
        let last = 0;
        const tick = (now) => {
          const f = 1 - Math.exp(-Math.min(64, now - (last || now - 16)) / 260); last = now;
          x = lerp(x, tx, f); y = lerp(y, ty, f);
          name.style.transform = `perspective(1400px) rotateY(${x * 6}deg) rotateX(${-y * 5}deg) translate3d(${x * -10}px, ${y * -6}px, 0)`;
          if (Math.abs(x - tx) + Math.abs(y - ty) > 0.0005) frame(tick); else { run = false; last = 0; }
        };
        addEventListener("pointermove", (e) => {
          tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5;
          if (!run) { run = true; frame(tick); }
        }, { passive: true, signal });
      }
    }

    /* ── Magnetic buttons: they lean a little toward the pointer ── */
    if (fine && !still) for (const b of $$(".mag")) {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.08}px, ${(e.clientY - r.top - r.height / 2) * 0.14}px)`;
      });
      b.addEventListener("pointerleave", () => { b.style.transform = ""; });
    }

    /* ── What I do: cards on an arc. Mouse and trackpad glide (we animate); touch uses native snap. ── */
    const arc = $("#arc");
    if (arc) {
      const slots = $$(".slot", arc), dots = $$("#dots button");
      slots.forEach((el, i) => el.firstElementChild.style.setProperty("--k", i));
      let cur = -1;
      const R = 1800; // the arc's radius, px
      const step = () => (slots[1] ? slots[1].offsetLeft - slots[0].offsetLeft : 1);
      const centre = (i) => slots[i].offsetLeft + slots[i].offsetWidth / 2 - arc.clientWidth / 2;
      const maxLeft = () => ($(".track", arc).offsetWidth || arc.scrollWidth) - arc.clientWidth;   // not scrollWidth: a transformed row changes it
      const nearest = (left) => Math.max(0, Math.min(slots.length - 1, Math.round((left - centre(0)) / step())));
      // touch moves the row with a transform (it can sit between pixels; scrollLeft rounds and stutters at the slow end)
      const vtouch = !fine && !still, track = $(".track", arc);
      let vx = 0, mids = [], stepW = 1;   // card centres, measured once (and on resize), never per frame
      const measure = () => { mids = slots.map((el) => el.offsetLeft + el.offsetWidth / 2); stepW = step(); };
      measure(); document.fonts?.ready.then(measure);
      const getX = () => (vtouch ? vx : arc.scrollLeft);
      const setX = (x) => { if (vtouch) { vx = x; track.style.transform = `translate3d(${(-x).toFixed(2)}px,0,0)`; } else arc.scrollLeft = x; };
      function layout() {
        const mid = getX() + arc.clientWidth / 2, st = vtouch ? stepW : step();
        let best = 0, bestD = 1e9;
        slots.forEach((el, i) => {
          const d = ((vtouch ? mids[i] : el.offsetLeft + el.offsetWidth / 2) - mid) / st;
          if (Math.abs(d) < Math.abs(bestD)) { bestD = d; best = i; }
          if (still) return;
          // a straight row with depth: the centred card is full size; the others recede, dim and soften
          const ad = Math.min(Math.abs(d), 2.5);
          if (!fine) {   // touch: scale and fade on a curve with no corners anywhere (flat at the centre), no blur
            const g = 1 - Math.exp(-1.1 * ad * ad);
            el.style.transform = `translate3d(0, 0, 0) scale(${(1 - g * 0.08).toFixed(4)})`;
            el.style.opacity = (1 - g * 0.6).toFixed(3);
            return;
          }
          el.style.transform = `translate3d(0, 0, 0) scale(${(1 - ad * 0.075).toFixed(4)})`;
          el.style.opacity = (Math.max(0.18, 1 - ad * 0.32)).toFixed(3);
          el.style.filter = ad > 0.15 ? `blur(${Math.min(3, (ad - 0.15) * 2).toFixed(2)}px)` : "";
        });
        if (best !== cur) {
          cur = best;
          slots.forEach((el, i) => { el.classList.toggle("on", i === cur); el.firstElementChild.setAttribute("aria-current", String(i === cur)); });
          dots.forEach((b, i) => { b.classList.toggle("on", i === cur); b.setAttribute("aria-current", String(i === cur)); });
        }
      }
      // one animation loop that runs only while moving
      let pos = arc.scrollLeft, target = pos, running = false, settle = 0, last = 0;
      let vel = 0;
      const loop = (now) => {
        const dt = Math.min(64, now - (last || now - 16)) / 1000; last = now;
        const w = 7.5; // critically damped: eases in, eases out, no overshoot; same at 60 and 120 Hz
        vel += (w * w * (target - pos) - 2 * w * vel) * dt; pos += vel * dt;
        if (Math.abs(target - pos) < 0.4 && Math.abs(vel) < 4) { pos = target; vel = 0; }
        arc.scrollLeft = pos; layout();
        if (pos !== target) frame(loop); else { running = false; last = 0; }
      };
      const glide = (to) => { target = Math.max(0, Math.min(maxLeft(), to));
        if (vtouch) { tween(target, 0, false); return; }
        if (still) { pos = target; arc.scrollLeft = pos; layout(); return; } if (!running) { running = true; pos = arc.scrollLeft; frame(loop); } };
      /* Touch: after the finger lifts, a critically damped spring carries the row on at the finger's own speed and
         direction (so letting go never jolts, even when it has to turn back at an edge), then slows on an ease-out
         tail and lands on the card without overshooting. Fixed small steps: the same motion at 60, 90 or 120 Hz. */
      let tw = 0;
      function tween(to, v0, finger) {   // v0: px per second
        cancelAnimationFrame(tw);
        const W = 8.5;   // settles in about 0.7 s
        let x = getX(), v = finger ? v0 : (to - x) * W * 0.85;   // a tap starts already moving: ease-out, never ease-in
        if (Math.sign(v) === Math.sign(to - x) && Math.abs(v) > W * Math.abs(to - x)) v = W * (to - x);   // no overshoot
        running = true; target = to;
        let last = performance.now();
        const tick = (now) => {
          let dt = Math.min(0.05, (now - last) / 1000); last = now;
          while (dt > 0) { const h = Math.min(1 / 240, dt); dt -= h; v += (W * W * (to - x) - 2 * W * v) * h; x += v * h; }
          const done = Math.abs(to - x) < 0.15 && Math.abs(v) < 6;
          if (done) x = to;
          pos = x; setX(x); layout();
          if (!done) tw = requestAnimationFrame(tick); else running = false;
        };
        tw = requestAnimationFrame(tick);
      }
      const go = (i) => glide(centre(Math.max(0, Math.min(slots.length - 1, i))));
      const settleSoon = (ms = 140) => { clearTimeout(settle); settle = setTimeout(() => go(nearest(target)), ms); };

      let queued = false;   // one layout per frame, however many scroll events arrive
      arc.addEventListener("scroll", () => { if (vtouch || running || queued) return; queued = true; frame(() => { queued = false; if (!running) { pos = target = arc.scrollLeft; layout(); } }); }, { passive: true });
      addEventListener("resize", () => { measure(); go(cur); }, on);
      if (fine) {
        arc.addEventListener("wheel", (e) => {
          e.preventDefault();
          const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
          glide(target + d * (e.deltaMode === 1 ? 32 : 1) * 1.1);
          settleSoon(160);
        }, { passive: false });
        let drag = null;
        arc.addEventListener("pointerdown", (e) => {
          if (e.button !== 0) return;
          drag = { x: e.clientX, start: target, moved: false, vx: 0, lx: e.clientX, lt: performance.now() };
        });
        addEventListener("pointermove", (e) => {
          if (!drag) return;
          const dx = e.clientX - drag.x, now = performance.now();
          if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; arc.classList.add("drag"); clearTimeout(settle); }
          if (!drag.moved) return;
          drag.vx = lerp(drag.vx, (e.clientX - drag.lx) / Math.max(1, now - drag.lt), 0.4); drag.lx = e.clientX; drag.lt = now;
          glide(drag.start - dx);
        }, on);
        addEventListener("pointerup", () => {
          if (!drag) return;
          const d = drag; drag = null;
          if (!d.moved) return;
          arc.classList.remove("drag");
          go(nearest(target - d.vx * 260)); // a flick carries on, then settles on a card
          arc.addEventListener("click", (e) => e.stopPropagation(), { capture: true, once: true });
        }, on);
      }
      if (!fine && !still) {
        // the cards follow the finger exactly; a vertical swipe still scrolls the page (touch-action: pan-y)
        let t = null, drawQ = false;
        const samples = [];
        arc.addEventListener("pointerdown", (e) => {
          if (e.pointerType === "mouse") return;
          cancelAnimationFrame(tw); running = false;
          t = { x: e.clientX, start: getX(), from: cur, moved: false, id: e.pointerId };
          samples.length = 0; samples.push([e.timeStamp || performance.now(), e.clientX]);
        });
        arc.addEventListener("pointermove", (e) => {
          if (!t || e.pointerId !== t.id) return;
          const dx = e.clientX - t.x;
          if (!t.moved && Math.abs(dx) > 6) { t.moved = true; arc.setPointerCapture?.(e.pointerId); }
          if (!t.moved) return;
          let p = t.start - dx;
          const max = maxLeft();
          if (p < 0) p *= 0.35; else if (p > max) p = max + (p - max) * 0.35;   // a soft edge
          pos = target = p;
          if (!drawQ) { drawQ = true; requestAnimationFrame(() => { drawQ = false; if (t) { setX(pos); layout(); } }); }   // one draw per frame
          const now = e.timeStamp || performance.now(); samples.push([now, e.clientX]);
          while (samples.length > 2 && now - samples[0][0] > 70) samples.shift();
        });
        const end = (e) => {
          if (!t || e.pointerId !== t.id) return;
          const was = t; t = null;
          if (!was.moved) return;
          setX(pos);   // where the finger really left it (a frame may not have drawn yet)
          const [a, b] = [samples[0], samples[samples.length - 1]];
          const v = b && a && b[0] > a[0] ? -(b[1] - a[1]) / (b[0] - a[0]) * 1000 : 0;   // px/s, in scroll direction
          let v2 = v; if (getX() < 0 || getX() > maxLeft()) v2 *= 0.35;   // past an edge the row moved slower than the finger
          let i = nearest(getX() + v2 * 0.15);
          i = Math.max(was.from - 1, Math.min(was.from + 1, i));   // one card per swipe
          i = Math.max(0, Math.min(slots.length - 1, i));
          tween(centre(i), v2, true);
          const eat = (ev) => ev.stopPropagation();   // the lift after a swipe is not a tap on a card
          arc.addEventListener("click", eat, { capture: true, once: true });
          setTimeout(() => arc.removeEventListener("click", eat, { capture: true }), 350);
        };
        arc.addEventListener("pointerup", end);
        arc.addEventListener("pointercancel", end);
      }
      arc.addEventListener("click", (e) => { const s = e.target.closest(".slot"); if (s) go(+s.dataset.i); });
      dots.forEach((b) => b.addEventListener("click", () => go(+b.dataset.i)));
      $("#prev")?.addEventListener("click", () => go(cur - 1));
      $("#next")?.addEventListener("click", () => go(cur + 1));
      document.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); go(cur + (e.key === "ArrowRight" ? 1 : -1)); }
        if (e.key === "Home") go(0);
        if (e.key === "End") go(slots.length - 1);
      }, on);
      layout();
    }

    /* ── Numbers count up the first time they are seen ── */
    const counters = $$("[data-count]");
    if (counters.length) {
      const fmt = (n) => Math.round(n).toLocaleString("en-US");
      const run = (el) => {
        const to = +el.dataset.count; if (still || !to) { el.textContent = fmt(to); return; }
        const t0 = performance.now(), dur = 1400 + Math.min(900, to);
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
          el.textContent = fmt(to * e);
          if (p < 1) frame(tick);
        };
        el.textContent = "0"; frame(tick);
      };
      const co = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { run(e.target); co.unobserve(e.target); } }), { threshold: 0.6 });
      counters.forEach((el) => co.observe(el));
      signal.addEventListener("abort", () => co.disconnect());
    }

    /* ── A number leads to its story: glide down, then light the section up for a moment ── */
    for (const a of $$("[data-goto]")) a.addEventListener("click", (e) => {
      const el = document.getElementById(a.dataset.goto); if (!el) return;
      e.preventDefault(); history.replaceState(history.state, "", "#" + a.dataset.goto);
      const flash = () => { el.classList.add("in", "flash"); setTimeout(() => el.classList.remove("flash"), 900); el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); };
      glideTo(el.getBoundingClientRect().top + scrollY - 40, flash);
    }, on);

    /* ── Project pages: ← and → move between projects (the pager's links) ── */
    const pgPrev = $('.pnav [rel="prev"]'), pgNext = $('.pnav [rel="next"]');
    if ($(".pnav")) document.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
      if (e.key === "ArrowLeft" && pgPrev) { e.preventDefault(); pgPrev.click(); }
      if (e.key === "ArrowRight" && pgNext) { e.preventDefault(); pgNext.click(); }
    }, on);

    /* ── Contact: the email button becomes its choices, right where it is ── */
    const morph = $("#morph");
    if (morph) {
      const em = $("#em"), acts = $("#acts");
      const EMAIL = "theyashsawarkar@gmail.com";
      let busy = 0;
      const open = () => {
        acts.hidden = false; frame(() => { morph.classList.add("open"); em.setAttribute("aria-expanded", "true"); });
        setTimeout(() => acts.querySelector("[data-act]").focus({ preventScroll: true }), 120);
      };
      const close = (focus = true) => {
        morph.classList.remove("open"); em.setAttribute("aria-expanded", "false");
        setTimeout(() => { if (!morph.classList.contains("open")) acts.hidden = true; }, 600);
        if (focus) em.focus({ preventScroll: true });
      };
      em.addEventListener("click", (e) => { e.preventDefault(); open(); });
      const label = (el, txt) => { const s = el.querySelector("span"); const old = s.dataset.old || s.textContent; s.dataset.old = old; s.textContent = txt; };
      const reset = (el) => { el.classList.remove("done", "busy"); const s = el.querySelector("span"); if (s.dataset.old) s.textContent = s.dataset.old; };
      acts.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-act]"); if (!b) return;
        const act = b.dataset.act;
        if (act === "back") return close();
        if (act === "copy") {
          try { await navigator.clipboard.writeText(EMAIL); } catch { const ta = Object.assign(document.createElement("textarea"), { value: EMAIL }); document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove(); b.focus({ preventScroll: true }); }
          b.classList.add("done"); label(b, "Copied"); clearTimeout(busy); busy = setTimeout(() => reset(b), 1600);
        }
        if (act === "app") { b.classList.add("busy"); label(b, "Opening…"); clearTimeout(busy); busy = setTimeout(() => reset(b), 2200); }
      });
      // Escape closes it wherever focus is (Safari doesn't focus a clicked button, and the copy fallback moves focus away)
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && morph.classList.contains("open")) { e.preventDefault(); e.stopPropagation(); close(); } }, on);
    }
  }
}
function unmount() {
  pageAc.abort();
  openEl = null; document.body.style.overflow = "";
}

/* ── moving between pages without reloading (standard fetch + history; anything unexpected simply loads the page) ── */
const pages = new Map();
const getPage = (href) => {
  const key = href.split("#")[0];
  if (!pages.has(key)) pages.set(key, fetch(key, { credentials: "same-origin" }).then((r) => {
    if (!r.ok || !/text\/html/.test(r.headers.get("content-type") || "")) throw new Error(String(r.status));
    return r.text();
  }).catch((e) => { pages.delete(key); throw e; }));
  return pages.get(key);
};
const ours = (a) => {
  if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download") || a.hasAttribute("data-email")) return null;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || /\.(xml|json|svg|png|jpe?g|webp|pdf|txt|epub)$/i.test(url.pathname) || url.pathname.startsWith("/assets/")) return null;
  return url;
};
const syncHead = (doc) => {
  document.title = doc.title;
  for (const sel of ['meta[name="description"]', 'link[rel="canonical"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[property="og:url"]', 'meta[property="og:image"]', 'meta[name="twitter:image"]']) {
    const a = $(sel), b = doc.querySelector(sel);
    if (a && b) a.replaceWith(b.cloneNode(true)); else if (a) a.remove(); else if (b) document.head.append(b.cloneNode(true));
  }
  $$('script[type="application/ld+json"]', document.head).forEach((s) => s.remove());
  doc.querySelectorAll('head script[type="application/ld+json"]').forEach((s) => document.head.append(s.cloneNode(true)));
};
let trip = 0, shown = location.pathname;
async function go(url, { push = true, back = false } = {}) {
  const me = ++trip;   // a newer click (or Back) takes over this one
  if (location.pathname === shown) try { sessionStorage.setItem("pf-scroll:" + location.pathname, String(Math.round(scrollY))); } catch {}
  const item = navItemFor(url.pathname);
  if (item && item !== onItem()) setOn(item);   // the pill sets off at once
  hideTip(); closeMail();
  if (!still) html.classList.add("leaving");
  let text;
  try { [text] = await Promise.all([getPage(url.href), wait(still ? 0 : 600)]); }
  catch { if (me === trip) location.href = url.href; return; }
  if (me !== trip) return;   // you chose somewhere else meanwhile
  const doc = new DOMParser().parseFromString(text, "text/html"), next = doc.getElementById("main");
  if (!next) { location.href = url.href; return; }
  unmount(); stopGlide();
  if (push) history.pushState({ pf: 1 }, "", url.href);
  shown = url.pathname;
  syncHead(doc);
  document.body.className = doc.body.className;
  const nextOn = doc.querySelector("nav.dock .tabs a.on, nav.dock .brand.on");
  setOn(nextOn ? navItemFor(new URL(nextOn.getAttribute("href"), location.href).pathname) : null);
  if (reachEl) reachEl.style.display = doc.querySelector(".reach") ? "" : "none";   // contact has no reach column
  if (!still) html.classList.add("arriving");
  html.classList.remove("leaving");
  main.innerHTML = next.innerHTML;
  const y = back ? +(sessionStorage.getItem("pf-scroll:" + url.pathname) || 0) : 0;
  const target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
  if (target && !/^#(tools|all)$/.test(url.hash)) target.scrollIntoView(); else scrollTo({ top: y, behavior: "instant" });
  mount();
  syncTop();
  main.focus?.({ preventScroll: true });
  void main.offsetWidth;
  frame(() => html.classList.remove("arriving"));
}
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const url = ours(a);
  if (!url) return;
  if (url.pathname === location.pathname && url.search === location.search) { if (!url.hash) e.preventDefault(); return; }   // already here (a #section is the browser's)
  e.preventDefault();
  go(url);
});
const warm = (e) => { const url = ours(e.target.closest?.("a[href]")); if (url && url.pathname !== location.pathname) getPage(url.href).catch(() => {}); };
document.addEventListener("pointerover", warm, { passive: true });
document.addEventListener("touchstart", warm, { passive: true });
addEventListener("popstate", () => {
  if (location.pathname !== shown) go(new URL(location.href), { push: false, back: true });
  else if (html.classList.contains("leaving")) { trip++; html.classList.remove("leaving"); setOn(navItemFor(shown)); }   // Back mid-trip: stay here
});
addEventListener("pageshow", (e) => { if (e.persisted) { html.classList.remove("leaving", "arriving"); setOn(navItemFor(location.pathname)); } });
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
history.replaceState({ pf: 1 }, "");

/* ── the first page ── */
mount();
frame(() => frame(() => html.classList.add("ready")));
