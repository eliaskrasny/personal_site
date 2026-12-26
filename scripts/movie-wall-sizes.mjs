// Works out the poster sizes for the Movies collage (movies/wall.js) for
// every column count, and saves them into wall.js so the page doesn't have
// to search on a phone. Run after changing the movies in index.html:
//   node scripts/movie-wall-sizes.mjs
import { readFileSync, writeFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const found = [...html.matchAll(/<li class="poster" data-stars="([\d.]+)"(?: data-size="(\d)")?/g)];
const stars = found.map((m) => parseFloat(m[1]));
const want = found.map((m) => m[2] || "");
const file = "movies/wall.js";
let js = readFileSync(file, "utf8");

// Run wall.js's own search with a stand-in for the page.
const fake = {
  querySelector: () => wall,
  documentElement: {},
  addEventListener() {}
};
const posters = stars.map((s, i) => ({ getAttribute: (a) => (a === "data-size" ? want[i] : String(s)), style: {}, classList: { toggle() {} } }));
const wall = { offsetWidth: 0, querySelector: () => list };
const list = { children: posters, style: { setProperty() {} }, classList: { add() {} } };
const hook = js.replace("  function place() {", "  globalThis.__search = search; globalThis.__pack = pack; globalThis.__score = scoreOf;\n  function place() {");
new Function("document", "window", "getComputedStyle", hook)(fake, { addEventListener() {} }, () => ({ fontSize: "16px" }));

// Then polish the search's best: swap two spaces of different sizes and
// keep the swap if it still packs and scores better (early on, now and
// then also a bit worse, to get out of dead ends; the best one seen wins).
// Too slow for a phone, fine here; the counts of each size don't change.
let seed = 12345;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
function polish(n, size) {
  const rows = size.reduce((a, s) => a + s * s, 0) / n;
  // Start with the biggest kind of space at the top left, where the first
  // favorite goes.
  const top = Math.max(...size), k = size.indexOf(top);
  if (size[0] !== top) {
    const c = size.slice();
    [c[0], c[k]] = [c[k], c[0]];
    if (globalThis.__pack(n, c, rows)) size = c;
  }
  let cur = size, now = globalThis.__score(globalThis.__pack(n, size, rows), n, rows);
  let best = cur, score = now;
  const steps = 300000;
  for (let it = 0; it < steps; it++) {
    const heat = 2 * Math.pow(0.002, it / steps);
    const c = cur.slice(), i = Math.floor(rand() * c.length);
    const j = rand() < 0.7 ? Math.min(c.length - 1, Math.max(0, i + Math.floor(rand() * 13) - 6)) : Math.floor(rand() * c.length);
    if (c[i] === c[j] || i === 0 || j === 0) continue;   // the first space stays: the top left
    [c[i], c[j]] = [c[j], c[i]];
    const spots = globalThis.__pack(n, c, rows);
    if (!spots) continue;
    const s = globalThis.__score(spots, n, rows);
    if (s <= now || rand() < Math.exp((now - s) / heat)) { now = s; cur = c; }
    if (now < score) { score = now; best = cur; }
  }
  return best;
}
// A picture of a layout: 3 and 2 for the big spaces, dots for the small.
function map(n, size) {
  const rows = size.reduce((a, s) => a + s * s, 0) / n;
  const g = Array.from({ length: rows }, () => Array(n).fill("."));
  globalThis.__pack(n, size, rows).forEach(([r, c, s]) => {
    for (let y = r; y < r + s; y++) for (let x = c; x < c + s; x++) g[y][x] = s === 1 ? "." : String(s);
  });
  return g.map((r) => "  " + r.join("")).join("\n");
}

const sizes = {};
for (let n = 3; n <= 11; n++) {
  const got = globalThis.__search(n);
  if (!got) { console.log("no layout for", n, "columns"); continue; }
  const best = polish(n, got);
  sizes[n] = best.join("");
  console.log(n, "columns:\n" + map(n, best));
}
const saved = "  var SAVED = {\n    ratings: " + JSON.stringify(stars.join(" ") + " / " + want.map((w) => w || 0).join("")) + ",\n    sizes: {\n" +
  Object.keys(sizes).map((n) => "      " + n + ": " + JSON.stringify(sizes[n])).join(",\n") + "\n    }\n  };";
js = js.replace(/  var SAVED = \{[\s\S]*?\n  \};/, saved);
writeFileSync(file, js);
console.log("saved in", file);
