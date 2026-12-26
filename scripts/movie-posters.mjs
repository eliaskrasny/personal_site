// Downloads a sharp poster from TMDB for every movie on the Movies page.
// Reads the titles and years from the posters' alt text in index.html, finds
// each one on TMDB (by title and year) and saves its poster, 780px wide, as
// <folder>/<slug>.jpg, the slug being the title in lowercase-with-dashes.
// Needs a free TMDB API key in .tmdb-key (kept out of git).
//   node scripts/movie-posters.mjs <folder>
// Then make the site's two sizes with: python scripts/movie-poster-sizes.py <folder>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const out = process.argv[2];
if (!out) { console.log("usage: node scripts/movie-posters.mjs <folder>"); process.exit(1); }
mkdirSync(out, { recursive: true });
const key = readFileSync(".tmdb-key", "utf8").trim();
const html = readFileSync("index.html", "utf8");
const decode = (t) => t.replace(/&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const films = [...html.matchAll(/<li class="poster"[^>]*><img src="images\/movies\/([^"]+?)(?:-s)?\.jpg"[^>]*alt="([^"]+) \((\d{4})\)"/g)]
  .map((m) => ({ slug: m[1], title: decode(m[2]), year: +m[3] }));
const TV = new Set(["the-queen-s-gambit"]);           // shows rather than movies
// Where a title has more than one film, the right one's TMDB number.
const PINNED = { "obsession": 1339713 };              // Curry Barker's, 2026
const norm = (t) => t.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function find(f) {
  const tv = TV.has(f.slug);
  if (PINNED[f.slug]) {
    const u = `https://api.themoviedb.org/3/${tv ? "tv" : "movie"}/${PINNED[f.slug]}?api_key=${key}`;
    return await (await fetch(u)).json();
  }
  // First a movie with exactly this title, in or near that year; only then
  // whatever TMDB lists first for that year.
  return (await look(f, tv, true)) || (await look(f, tv, false));
}

async function look(f, tv, exact) {
  for (const year of exact ? [f.year, f.year + 1, f.year - 1, null] : [f.year]) {
    const u = new URL("https://api.themoviedb.org/3/search/" + (tv ? "tv" : "movie"));
    u.searchParams.set("api_key", key);
    u.searchParams.set("query", f.title);
    if (year) u.searchParams.set(tv ? "first_air_date_year" : "primary_release_year", year);
    const res = (await (await fetch(u)).json()).results || [];
    const named = (r) => [r.title, r.original_title, r.name, r.original_name].some((t) => t && norm(t) === norm(f.title));
    const hit = exact ? res.find((r) => named(r) && r.poster_path) : res.find((r) => r.poster_path);
    if (hit) return hit;
    await sleep(250);
  }
  return null;
}

for (const f of films) {
  const hit = await find(f);
  if (!hit) { console.log("NOT FOUND ", f.title, f.year); continue; }
  const img = await fetch("https://image.tmdb.org/t/p/w780" + hit.poster_path);
  writeFileSync(`${out}/${f.slug}.jpg`, Buffer.from(await img.arrayBuffer()));
  console.log("ok".padEnd(11), f.title.padEnd(42), "->", hit.title || hit.name, (hit.release_date || hit.first_air_date || "").slice(0, 4));
  await sleep(250);
}
