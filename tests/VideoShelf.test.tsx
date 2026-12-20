/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { VideoShelf } from "@/components/VideoShelf";
import { YOUTUBE_CHANNEL_URL } from "@/lib/site";
import type { Video } from "@/lib/youtube";

afterEach(cleanup);

const video = (id: string, title: string, isShort: boolean): Video => ({
  id,
  title,
  isShort,
  direction: "ltr",
  published: "2026-12-18T17:19:53+00:00",
  href: `https://www.youtube.com/shorts/${id}`,
  thumbnail: `https://i.ytimg.com/vi/${id}/oar2.jpg`,
});

describe("VideoShelf", () => {
  it("lists videos in the given order, marks only the newest, and opens YouTube in a new tab", () => {
    render(<VideoShelf videos={[video("aaaaaaaaaaa", "Newest", true), video("bbbbbbbbbbb", "Older", false)]} />);

    const items = within(screen.getByRole("list", { name: /newest first/i })).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining("Newest"),
      expect.stringContaining("Older"),
    ]);
    expect(screen.getAllByText("New")).toHaveLength(1);
    expect(within(items[0]).getByRole("link").getAttribute("target")).toBe("_blank");
    expect(within(items[0]).getByText("18 Dec")).toBeTruthy();
  });

  it("can leave out the New badge (later pages)", () => {
    render(<VideoShelf videos={[video("aaaaaaaaaaa", "Tenth", true)]} markNewest={false} />);

    expect(screen.queryByText("New")).toBeNull();
  });

  it("points to the channel when no videos could be loaded", () => {
    render(<VideoShelf videos={[]} />);

    expect(screen.getByRole("link", { name: "Watch them on YouTube" }).getAttribute("href")).toBe(
      YOUTUBE_CHANNEL_URL,
    );
  });
});
