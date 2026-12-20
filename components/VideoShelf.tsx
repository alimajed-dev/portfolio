import Image from "next/image";
import type { Video } from "@/lib/youtube";
import { YOUTUBE_CHANNEL_URL } from "@/lib/site";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/**
 * Uploads in the order given (newest first), in a grid that stays inside the
 * text column. `markNewest` puts the "New" badge on the first tile. Every tile is a phone-shaped frame because nearly all uploads are
 * Shorts; a regular video's thumbnail is cropped to fit.
 */
export function VideoShelf({
  videos,
  markNewest = true,
}: {
  videos: Video[];
  markNewest?: boolean;
}) {
  if (videos.length === 0) {
    return (
      <p>
        The latest videos can&apos;t be loaded right now.{" "}
        <a
          href={YOUTUBE_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-ink underline decoration-blue underline-offset-[5px] hover:text-blue-soft"
        >
          Watch them on YouTube
        </a>
        .
      </p>
    );
  }

  return (
    <ol aria-label="Latest videos, newest first" className="grid grid-cols-3 gap-x-2.5 gap-y-7 sm:gap-x-4">
      {videos.map((video, index) => (
        <li key={video.id}>
          <a href={video.href} target="_blank" rel="noopener noreferrer" className="group block rounded-xl">
            <span className="relative block aspect-[9/16] overflow-hidden rounded-xl bg-frame ring-1 ring-rule">
              <Image
                src={video.thumbnail}
                alt=""
                fill
                // Served as-is: the thumbnail is the centre third of a wide image, so
                // resizing the whole image to the tile's width would blur it.
                unoptimized
                className="object-cover"
                priority={index < 3}
              />
              {markNewest && index === 0 ? (
                <span className="absolute left-2 top-2 rounded-full bg-signal px-2 py-0.5 text-[12px] font-semibold text-on-signal">
                  New
                </span>
              ) : null}
            </span>
            {/* Arabic titles read right to left; the date follows the title's side. */}
            <span dir={video.direction} className="mt-2.5 block">
              <span className="line-clamp-2 block text-[12px]/snug text-ink group-hover:underline sm:text-[14px]/snug">
                {video.title}
              </span>
              <time dateTime={video.published} className="mt-1 block text-[12px] text-ink-soft sm:text-[13px]">
                {dateFormat.format(new Date(video.published))}
              </time>
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}
