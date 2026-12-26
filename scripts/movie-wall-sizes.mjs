// Works out the poster sizes for the Movies collage (movies/wall.js) for
// every column count, and saves them into wall.js so the page doesn't have
// to search on a phone. Run after changing the movies in index.html:
//   node scripts/movie-wall-sizes.mjs
import { readFileSync, writeFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const stars = [...html.matchAll(/<li class="poster" data-stars="([\d.]+)"/g)].map((m) => parseFloat(m[1]));
const file = "movies/wall.js";
let js = readFileSync(file, "utf8");

// Run wall.js's own search with a stand-in for the page.
const fake = {
  querySelector: () => wall,
  documentElement: {},
  addEventListener() {}
};
const posters = stars.map((s) => ({ getAttribute: () => String(s), style: {}, classList: { toggle() {} } }));
const wall = { offsetWidth: 0, querySelector: () => list };
const list = { children: posters, style: { setProperty() {} }, classList: { add() {} } };
const hook = js.replace("  function place() {", "  globalThis.__search = search; globalThis.__pack = pack;\n  function place() {");
new Function("document", "window", "getComputedStyle", hook)(fake, { addEventListener() {} }, () => ({ fontSize: "16px" }));

const sizes = {};
for (let n = 3; n <= 11; n++) {
  const spots = globalThis.__search(n);
  if (!spots) { console.log("no layout for", n, "columns"); continue; }
  sizes[n] = spots.map((s) => s[2]).join("");
  console.log(n, "columns:", sizes[n]);
}
const saved = "  var SAVED = {\n    ratings: " + JSON.stringify(stars.join(" ")) + ",\n    sizes: {\n" +
  Object.keys(sizes).map((n) => "      " + n + ": " + JSON.stringify(sizes[n])).join(",\n") + "\n    }\n  };";
js = js.replace(/  var SAVED = \{[\s\S]*?\n  \};/, saved);
writeFileSync(file, js);
console.log("saved in", file);
