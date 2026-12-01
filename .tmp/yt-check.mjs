import { readFileSync } from "node:fs";

const raw = readFileSync("C:\\Users\\US\\Desktop\\BethelAppKeys.txt", "utf8");
const key = (raw.split(/\r?\n/).find((l) => /youtube\s*api/i.test(l)) ?? "")
  .split(/[:=]/)
  .slice(1)
  .join(":")
  .trim();

async function api(path, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("key", key);
  const res = await fetch(url);
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    console.error(path, res.status, json?.error?.message ?? "");
    return null;
  }
  return json;
}

const channel = await api("channels", { part: "snippet,contentDetails", forHandle: "@pulpitmessenger" });
const item = channel?.items?.[0];
if (!item) {
  console.log("channel not resolved");
  process.exit(1);
}
console.log("id:", item.id);
console.log("title:", item.snippet.title);
console.log("uploads:", item.contentDetails.relatedPlaylists.uploads);

const playlist = await api("playlistItems", {
  part: "snippet,contentDetails",
  playlistId: item.contentDetails.relatedPlaylists.uploads,
  maxResults: "5",
});
for (const v of playlist?.items ?? []) {
  console.log(
    [v.contentDetails.videoId, v.snippet.title.slice(0, 50), v.contentDetails.videoPublishedAt].join(" | "),
  );
}
