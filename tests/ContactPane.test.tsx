/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContactPane } from "@/components/panes/ContactPane";
import { OWNER } from "@/lib/site";

const writeText = vi.fn();

beforeEach(() => {
  writeText.mockReset();
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
});

afterEach(cleanup);

describe("ContactPane copy actions", () => {
  it("links to the Instagram profile in a new tab", () => {
    render(<ContactPane />);

    const instagram = screen.getByRole("link", { name: /Instagram/ });
    expect(instagram.getAttribute("href")).toBe("https://www.instagram.com/eng.alimajed/");
    expect(instagram.getAttribute("target")).toBe("_blank");
    expect(instagram.getAttribute("rel")).toBe("noreferrer noopener");
  });

  it("uses the short contact greeting", () => {
    render(<ContactPane />);

    expect(screen.getByRole("heading", { name: "Hi" })).toBeDefined();
    expect(screen.queryByText("Primary Direct Channel")).toBeNull();
    expect(screen.getByRole("link", { name: "Send an email" }).className).toContain(
      "text-on-accent",
    );
  });

  it("keeps the row link intact and copies its displayed value from the copy control", async () => {
    render(<ContactPane />);

    expect(screen.getByRole("link", { name: /Email/ }).getAttribute("href")).toBe(
      `mailto:${OWNER.email}`,
    );

    fireEvent.click(screen.getByRole("button", { name: `Copy ${OWNER.email}` }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(OWNER.email));
    expect(screen.getByRole("button", { name: `${OWNER.email} copied` }).textContent).toContain(
      "Copied",
    );
  });
});
