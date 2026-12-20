/** Small shared pieces used by every page. */

export const external = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Quiet inline link: ink text with a blue underline. */
export const inlineLink =
  "rounded-sm text-ink underline decoration-blue decoration-1 underline-offset-[5px] hover:text-blue-soft";
