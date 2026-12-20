import { afterEach, describe, expect, it, vi } from "vitest";
import { feedUrl, getLatestVideos, parseVideoFeed } from "@/lib/youtube";

const entry = (id: string, title: string, published: string, kind: "shorts" | "watch") => `
 <entry>
  <yt:videoId>${id}</yt:videoId>
  <title>${title}</title>
  <link rel="alternate" href="https://www.youtube.com/${kind === "shorts" ? `shorts/${id}` : `watch?v=${id}`}"/>
  <published>${published}</published>
 </entry>`;

const FEED = `<?xml version="1.0"?><feed><title>Ali Majed</title>
${entry("aaaaaaaaaaa", "Older long video &amp; notes", "2026-11-01T10:00:00+00:00", "watch")}
${entry("bbbbbbbbbbb", "شو يعني skill بـChatGPT؟", "2026-12-18T17:19:53+00:00", "shorts")}
${entry("bad", "Broken entry", "2026-12-19T00:00:00+00:00", "watch")}
</feed>`;

afterEach(() => vi.unstubAllGlobals());

describe("parseVideoFeed", () => {
  it("returns valid uploads newest first with decoded titles", () => {
    const videos = parseVideoFeed(FEED);

    expect(videos.map((video) => video.id)).toEqual(["bbbbbbbbbbb", "aaaaaaaaaaa"]);
    expect(videos[1].title).toBe("Older long video & notes");
    expect(videos[0].title).toBe("شو يعني skill بـChatGPT؟");
    expect(videos[0].direction).toBe("rtl");
    expect(videos[1].direction).toBe("ltr");
  });

  it("uses the chosen thumbnail and Shorts link for Shorts only", () => {
    const [short, long] = parseVideoFeed(FEED);

    expect(short).toMatchObject({
      isShort: true,
      href: "https://www.youtube.com/shorts/bbbbbbbbbbb",
      thumbnail: "https://i.ytimg.com/vi/bbbbbbbbbbb/maxresdefault.jpg",
    });
    expect(long).toMatchObject({
      isShort: false,
      href: "https://www.youtube.com/watch?v=aaaaaaaaaaa",
      thumbnail: "https://i.ytimg.com/vi/aaaaaaaaaaa/hqdefault.jpg",
    });
  });

  it("returns an empty list for a feed with no entries", () => {
    expect(parseVideoFeed("<feed></feed>")).toEqual([]);
  });
});

describe("getLatestVideos", () => {
  it("reads the channel feed with hourly revalidation", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(FEED));
    vi.stubGlobal("fetch", fetchMock);

    const videos = await getLatestVideos();

    expect(videos).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledWith(
      feedUrl(),
      expect.objectContaining({ next: { revalidate: 3600 } }),
    );
  });

  it("returns an empty list when YouTube fails or is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 500 })));
    await expect(getLatestVideos()).resolves.toEqual([]);

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(getLatestVideos()).resolves.toEqual([]);
  });
});
