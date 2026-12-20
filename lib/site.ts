/** Site-level content and config. Every word on the homepage comes from here. */

export const OWNER = {
  name: "Ali Majed",
  email: "alimajed93@gmail.com",
  /** Used for social previews and structured data. */
  avatarSrc: "/avatar.png",
  role: "Software engineer and solutions architect",
  /** The About section, one paragraph per entry. Wording agreed with Ali. */
  about: [
    "I'm a software engineer and solutions architect, with 10+ years building web applications and cloud systems, and working with product teams and stakeholders in agile environments.",
    "Most of my engineering work now runs through AI. I orchestrate multi-agent workflows that plan, build, review and test software, build MCP tooling that gives agents real project context, and design AI-powered features for production products.",
    "I also make videos in Arabic on YouTube and Instagram that help people understand and use AI, from developer workflows to automating everyday tasks.",
  ],
  /** Kept for structured data and llms.txt. */
  bio: "Ali Majed is a full-stack software engineer and solutions architect who builds web applications, cloud systems and AI-powered products, and makes videos in Arabic on YouTube and Instagram that help people understand and use AI.",
} as const;

/** The channel the video shelf reads from (youtube.com/@eng.alimajed). */
export const YOUTUBE_CHANNEL_ID = "UCP1u1v1n1pSJ9r2LBCeTrrA";
export const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@eng.alimajed";

export type SocialLink = {
  id: "linkedin" | "youtube" | "instagram" | "x" | "github";
  label: string;
  href: string;
};

export const SOCIAL_LINKS: SocialLink[] = [
  { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/ali-majed/" },
  { id: "youtube", label: "YouTube", href: YOUTUBE_CHANNEL_URL },
  { id: "instagram", label: "Instagram", href: "https://www.instagram.com/eng.alimajed/" },
  { id: "x", label: "X", href: "https://x.com/AliMajed93" },
  { id: "github", label: "GitHub", href: "https://github.com/alimajed-dev" },
];

export type Article = {
  id: string;
  title: string;
  summary: string;
  href: string;
  source: string;
  /** ISO date, shown as "September 2026". */
  published: string;
};

/** Long-form writing, newest first. Videos come live from YouTube instead. */
export const ARTICLES: Article[] = [
  {
    id: "reimagining-software-delivery-around-ai",
    title: "Reimagining the software development lifecycle around AI",
    summary:
      "How redesigning the whole delivery lifecycle around AI, from planning and shared context to parallel execution and controlled release, helped ship a four-month feature in about two weeks.",
    href: "https://www.gotocme.com/blog/reimagining-software-delivery-around-ai",
    source: "CME blog",
    published: "2026-09-29",
  },
];

/** The one project the site points to. */
export const PROJECTS_INTRO =
  "Most of my professional work is confidential, but here are a few things I’ve built.";

export const FEATURED_PROJECT = {
  name: "Meen Dod Meen",
  summary:
    "A Lebanese trivia game for in-person game nights: two teams, one shared screen.",
  href: "https://meendodmeen.com/",
  domain: "meendodmeen.com",
  kind: "Game",
} as const;

/** Every project card shown on the page. Add new projects here. */
export const PROJECTS = [FEATURED_PROJECT] as const;
