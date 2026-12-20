/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activeSectionId, SECTION_TABS, SectionTabs } from "@/components/SectionTabs";

afterEach(cleanup);

const tabs = [
  { id: "about", label: "About" },
  { id: "videos", label: "Videos" },
  { id: "contact", label: "Contact" },
];
const tops = (map: Record<string, number>) => (id: string) => map[id] ?? null;

describe("activeSectionId", () => {
  it("starts on the first section", () => {
    expect(activeSectionId(tabs, tops({ about: 300, videos: 900, contact: 1600 }), false)).toBe("about");
  });

  it("picks the last heading that has passed the reading line", () => {
    expect(activeSectionId(tabs, tops({ about: -600, videos: 40, contact: 700 }), false)).toBe("videos");
  });

  it("picks the last section at the bottom of the page", () => {
    expect(activeSectionId(tabs, tops({ about: -900, videos: -300, contact: 400 }), true)).toBe("contact");
  });
});

describe("SectionTabs", () => {
  it("links each tab to its section and marks exactly one as current", () => {
    render(<SectionTabs />);

    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(
      SECTION_TABS.map((tab) => `#${tab.id}`),
    );
    expect(screen.getAllByRole("link").filter((link) => link.getAttribute("aria-current"))).toHaveLength(1);
  });
});
