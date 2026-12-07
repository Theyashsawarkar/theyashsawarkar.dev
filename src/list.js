// Search, filter and sort for the tools list. Pure functions, so tests can run them in Node.

export const GROUPS = {
  agents: { label: "AI agents", names: ["vishvakarma", "dvarapala", "sutradhar", "darshan", "pranali", "kirti", "sarathi"] },
  terminal: { label: "Terminal", names: ["narada", "nauka", "pattan", "sangam", "vesha", "vyakarana", "raga"] },
  phone: { label: "Phone", names: ["ekatva", "darpana", "vagdevi", "doot"] },
  media: { label: "Media", names: ["nada", "drishya"] },
  platform: { label: "Platform", names: ["vyom", "kosha", "varna", "vinyasa"] },
};

export function groupOf(name) {
  for (const [key, g] of Object.entries(GROUPS)) if (g.names.includes(name)) return key;
  return "desktop";
}
GROUPS.desktop = { label: "Desktop panels", names: [] };

export const fold = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export const SORTS = {
  newest: { label: "Newest", cmp: (a, b) => b.since.localeCompare(a.since) },
  oldest: { label: "Oldest", cmp: (a, b) => a.since.localeCompare(b.since) },
  az: { label: "Name A–Z", cmp: (a, b) => a.name.localeCompare(b.name) },
  za: { label: "Name Z–A", cmp: (a, b) => b.name.localeCompare(a.name) },
  lang: { label: "Language", cmp: (a, b) => a.lang.localeCompare(b.lang) },
};

/** Every word of the query must appear (any order, any case, accents ignored) in the tool's text. */
export function matches(tool, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = fold([tool.name, tool.sanskrit, tool.meaning, tool.kind, tool.tagline, tool.lang].join(" "));
  return words.every((w) => hay.includes(w));
}

export function view(tools, { query = "", group = "all", sort = "newest" } = {}) {
  const cmp = (SORTS[sort] || SORTS.newest).cmp;
  return tools
    .filter((t) => group === "all" || groupOf(t.name) === group)
    .filter((t) => matches(t, query))
    .slice()
    .sort((a, b) => cmp(a, b) || a.name.localeCompare(b.name)); // stable tie-break by name
}
