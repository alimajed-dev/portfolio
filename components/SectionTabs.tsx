"use client";

import { useEffect, useRef, useState } from "react";

export const SECTION_TABS = [
  { id: "about", label: "About" },
  { id: "videos", label: "Videos" },
  { id: "projects", label: "Projects" },
  { id: "writing", label: "Writing" },
  { id: "contact", label: "Contact" },
] as const;

type Tab = { id: string; label: string };

/** How far below the top of the window a heading must pass to count as "being read". */
const READING_LINE_PX = 160;

/** After a tab is clicked, keep it underlined while the smooth scroll runs. */
const CLICK_HOLD_MS = 1000;

/**
 * The section being read: the last heading above the reading line, or the
 * last section once the page is scrolled to the bottom (short final sections
 * never reach the line on tall screens).
 */
export function activeSectionId(
  tabs: readonly Tab[],
  headingTop: (id: string) => number | null,
  atBottom: boolean,
): string {
  if (atBottom) return tabs[tabs.length - 1].id;
  let active = tabs[0].id;
  for (const tab of tabs) {
    const top = headingTop(tab.id);
    if (top !== null && top <= READING_LINE_PX) active = tab.id;
  }
  return active;
}

/**
 * Tab row that stays at the top while scrolling. Each tab scrolls to its
 * section; the tab for the section being read is underlined.
 */
export function SectionTabs({ tabs = SECTION_TABS }: { tabs?: readonly Tab[] }) {
  const [active, setActive] = useState(tabs[0].id);
  // Until this time, scrolling doesn't change the tab: the clicked one wins,
  // even when its section is too low on the page to reach the reading line.
  const clickedUntil = useRef(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (Date.now() < clickedUntil.current) return;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setActive(
        activeSectionId(tabs, (id) => document.getElementById(id)?.getBoundingClientRect().top ?? null, atBottom),
      );
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [tabs]);

  return (
    <nav aria-label="Sections" className="sticky top-0 z-10 -mx-6 mt-10 bg-paper/90 px-6 py-2 backdrop-blur">
      <ul className="flex justify-between text-[14px] font-medium text-ink sm:justify-center sm:gap-x-1 sm:text-[15px]">
        {tabs.map((tab) => {
          const isActive = tab.id === active;
          return (
            <li key={tab.id}>
              {/* Block with padding: the whole tab area is clickable, not just the letters. */}
              <a
                href={`#${tab.id}`}
                aria-current={isActive ? "location" : undefined}
                onClick={() => {
                  clickedUntil.current = Date.now() + CLICK_HOLD_MS;
                  setActive(tab.id);
                }}
                className={`block cursor-pointer whitespace-nowrap rounded-md px-1.5 py-2 underline sm:px-3 decoration-2 underline-offset-[7px] hover:decoration-blue ${
                  isActive ? "decoration-blue" : "decoration-transparent"
                }`}
              >
                {tab.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
