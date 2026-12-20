import { YOUTUBE_CHANNEL_ID } from "@/lib/site";

export type Video = {
  id: string;
  title: string;
  href: string;
  /** ISO timestamp from the feed. */
  published: string;
  isShort: boolean;
  thumbnail: string;
  /** "rtl" when the title contains Arabic, so mixed Arabic/English titles read correctly. */
  direction: "rtl" | "ltr";
};

/** How often the homepage re-reads the channel feed, in seconds. */
export const VIDEO_FEED_REVALIDATE_SECONDS = 3600;

export const feedUrl = (channelId = YOUTUBE_CHANNEL_ID) =>
  `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
};

function decode(text: string) {
  return text
    .replace(/&(amp|lt|gt|quot|apos|#39);/g, (match) => ENTITIES[match] ?? match)
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .trim();
}

function tag(entry: string, name: string) {
  const match = entry.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return match ? decode(match[1]) : "";
}

/**
 * Parses YouTube's public Atom feed (the 15 newest uploads, no API key).
 * Shorts use maxresdefault: the thumbnail picked in YouTube, centred in a
 * 16:9 frame with blurred sides, so a 9:16 crop of the centre shows exactly
 * that thumbnail. (oar2 is an automatic frame from the video instead.)
 */
export function parseVideoFeed(xml: string): Video[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];

  const videos = entries.flatMap((entry): Video[] => {
    const id = tag(entry, "yt:videoId");
    const title = tag(entry, "title");
    const published = tag(entry, "published");
    if (!/^[\w-]{11}$/.test(id) || !title || Number.isNaN(Date.parse(published))) return [];

    const link = entry.match(/<link rel="alternate" href="([^"]+)"/)?.[1] ?? "";
    const isShort = link.includes("/shorts/");

    return [
      {
        id,
        title,
        published,
        isShort,
        direction: /[\u0600-\u06FF]/.test(title) ? "rtl" : "ltr",
        href: isShort ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
        thumbnail: `https://i.ytimg.com/vi/${id}/${isShort ? "maxresdefault" : "hqdefault"}.jpg`,
      },
    ];
  });

  return videos.sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
}

/** Newest-first uploads, or an empty list if YouTube can't be reached. */
export async function getLatestVideos(): Promise<Video[]> {
  try {
    const response = await fetch(feedUrl(), {
      next: { revalidate: VIDEO_FEED_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return [];
    return parseVideoFeed(await response.text());
  } catch {
    return [];
  }
}
