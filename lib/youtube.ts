import "server-only";

/**
 * Latest uploads, fetched server-side so the API key never reaches the browser.
 * The channel id is fixed to the ministry's channel; a missing key or a quota
 * error simply renders nothing rather than a broken panel.
 */
const CHANNEL_ID = "UCIVsVKS-EV_RE6GeDgLtvSg";
const UPLOADS_PLAYLIST = "UUIVsVKS-EV_RE6GeDgLtvSg";

export type Video = {
  id: string;
  title: string;
  publishedAt: string;
};

export async function latestVideos(limit = 6): Promise<Video[]> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return [];

  const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
  url.searchParams.set("part", "snippet,contentDetails");
  url.searchParams.set("playlistId", UPLOADS_PLAYLIST);
  url.searchParams.set("maxResults", String(limit));
  url.searchParams.set("key", key);

  try {
    const response = await fetch(url, { next: { revalidate: 3600 } });
    if (!response.ok) return [];
    const json = (await response.json()) as {
      items?: Array<{
        contentDetails?: { videoId?: string; videoPublishedAt?: string };
        snippet?: { title?: string };
      }>;
    };
    return (json.items ?? [])
      .map((item) => ({
        id: item.contentDetails?.videoId ?? "",
        title: item.snippet?.title ?? "",
        publishedAt: item.contentDetails?.videoPublishedAt ?? "",
      }))
      .filter((video) => video.id && video.title);
  } catch {
    return [];
  }
}
