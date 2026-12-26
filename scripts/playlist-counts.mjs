// Asks Spotify how many songs are in each playlist listed in
// music/playlists.json and writes the numbers back into it. Run by
// .github/workflows/playlist-counts.yml once a day, which saves the file on
// the "counts" branch; the Music tab (music/pond.js) reads it from there.
//
// Needs a Spotify app's client id and secret (developer.spotify.com) in
// SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET, and the playlists must be public.
// Until they're set it does nothing (and doesn't fail).
import { readFile, writeFile, appendFile } from "node:fs/promises";

const FILE = new URL("../music/playlists.json", import.meta.url);
const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret } = process.env;
if (!id || !secret) {
  console.log("SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET aren't set yet: nothing to do.");
  process.exit(0);
}

const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
  method: "POST",
  headers: {
    Authorization: "Basic " + Buffer.from(id + ":" + secret).toString("base64"),
    "Content-Type": "application/x-www-form-urlencoded",
  },
  body: "grant_type=client_credentials",
});
if (!tokenRes.ok) throw new Error("Spotify token: " + tokenRes.status + " " + (await tokenRes.text()));
const { access_token } = await tokenRes.json();

const data = JSON.parse(await readFile(FILE, "utf8"));
let changed = false;
for (const [pid, entry] of Object.entries(data.playlists)) {
  const res = await fetch("https://api.spotify.com/v1/playlists/" + pid, {
    headers: { Authorization: "Bearer " + access_token },
  });
  if (!res.ok) { console.warn(pid, entry.name, "->", res.status, "(kept " + entry.songs + ")"); continue; }
  const p = await res.json();
  // The song count has lived under "tracks" and, in newer versions of the API, "items".
  const songs = p.tracks?.total ?? p.items?.total;
  if (typeof songs !== "number") { console.warn(pid, "no song count in the reply"); continue; }
  console.log(p.name + ": " + songs);
  if (songs !== entry.songs || p.name !== entry.name) { entry.songs = songs; entry.name = p.name; changed = true; }
}
if (changed) {
  data.updated = new Date().toISOString().slice(0, 10);
  await writeFile(FILE, JSON.stringify(data, null, 2) + "\n");
  console.log("Updated music/playlists.json");
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, "changed=true\n");
} else {
  console.log("No changes.");
}
