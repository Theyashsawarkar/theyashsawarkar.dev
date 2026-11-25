import { test } from "node:test";
import assert from "node:assert/strict";
import { view, matches, groupOf } from "../src/list.js";

const T = [
  { name: "narada", sanskrit: "नारद", meaning: "the divine messenger", kind: "mail & chat", tagline: "Gmail and WhatsApp in the terminal", lang: "Go", since: "2026-10-26" },
  { name: "ekatva", sanskrit: "एकत्व", meaning: "oneness", kind: "phone & laptop", tagline: "Phone and laptop as one", lang: "TypeScript", since: "2026-10-24" },
  { name: "bhava", sanskrit: "भाव", meaning: "feeling", kind: "a Vyom tool", tagline: "Emoji picker", lang: "Python", since: "2026-10-19" },
  { name: "akashvani", sanskrit: "आकाशवाणी", meaning: "voice from the sky", kind: "a Vyom tool", tagline: "Notifications", lang: "Python", since: "2026-10-19" },
];
const names = (l) => l.map((t) => t.name);

test("search is case-insensitive and takes words in any order", () => {
  assert.deepEqual(names(view(T, { query: "TERMINAL whatsapp" })), ["narada"]);
  assert.deepEqual(names(view(T, { query: "whatsapp terminal" })), ["narada"]);
  assert.ok(matches(T[2], "  "));
  assert.deepEqual(view(T, { query: "nothing-like-this" }), []);
});

test("search reads Sanskrit and meaning too", () => {
  assert.deepEqual(names(view(T, { query: "एकत्व" })), ["ekatva"]);
  assert.deepEqual(names(view(T, { query: "sky" })), ["akashvani"]);
});

test("sorts, with a stable name tie-break", () => {
  assert.deepEqual(names(view(T, { sort: "newest" })), ["narada", "ekatva", "akashvani", "bhava"]);
  assert.deepEqual(names(view(T, { sort: "oldest" })), ["akashvani", "bhava", "ekatva", "narada"]);
  assert.deepEqual(names(view(T, { sort: "az" })), ["akashvani", "bhava", "ekatva", "narada"]);
  assert.deepEqual(names(view(T, { sort: "za" })), ["narada", "ekatva", "bhava", "akashvani"]);
});

test("filter, search and sort combine", () => {
  assert.equal(groupOf("bhava"), "desktop");
  assert.deepEqual(names(view(T, { group: "desktop", sort: "za" })), ["bhava", "akashvani"]);
  assert.deepEqual(names(view(T, { group: "desktop", query: "PICKER", sort: "az" })), ["bhava"]);
  assert.deepEqual(names(view(T, { group: "phone", query: "emoji" })), []);
});
