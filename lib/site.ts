/** Site-level content and config. Editing this file is the whole "add a project" flow. */

export const OWNER = {
  name: "Ali Majed",
  initials: "AM",
  email: "alimajed93@gmail.com",
  /**
   * Swap the photo by dropping a new file in /public and pointing this here.
   * If the file is missing the avatar falls back to `initials` on its own.
   */
  avatarSrc: "/avatar.png",
  bio: "I'm a full-stack software engineer and a solutions architect with a passion for building practical AI systems. I enjoy turning complex ideas into reliable products, whether that's orchestrating AI agents, designing scalable architectures, or shipping web applications people actually use.",
} as const;

export type Skill = {
  eyebrow: string;
  title: string;
  body: string;
  /** Optional tag row rendered under the body. */
  stack?: string[];
};

export const SKILLS: Skill[] = [
  {
    eyebrow: "Agentic AI",
    title: "AI that gets work done",
    body: "I build AI systems that plan, use tools, collaborate, and execute real tasks to get the job done.",
  },
  {
    eyebrow: "Web Development",
    title: "From idea to production",
    body: "I build modern web applications across the full stack—from APIs and databases to intuitive interfaces, deployment, and everything needed to keep them running smoothly.",
  },
];

export type SocialLink = {
  id: string;
  label: string;
  href: string;
  icon: "mail" | "linkedin" | "x" | "youtube" | "instagram" | "github";
};

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: "email",
    label: OWNER.email,
    href: `mailto:${OWNER.email}`,
    icon: "mail",
  },
  {
    id: "linkedin",
    label: "linkedin.com/in/ali-majed",
    href: "https://www.linkedin.com/in/ali-majed/",
    icon: "linkedin",
  },
  { id: "x", label: "x.com/AliMajed93", href: "https://x.com/AliMajed93", icon: "x" },
  {
    id: "youtube",
    label: "youtube.com/@eng.alimajed",
    href: "https://www.youtube.com/@eng.alimajed",
    icon: "youtube",
  },
  {
    id: "instagram",
    label: "instagram.com/eng.alimajed",
    href: "https://www.instagram.com/eng.alimajed/",
    icon: "instagram",
  },
  {
    id: "github",
    label: "github.com/alimajed-dev",
    href: "https://github.com/alimajed-dev",
    icon: "github",
  },
];

type WritingMediaBase = {
  id: string;
  title: string;
  summary: string;
  href: string;
  source: string;
};

export type WritingMediaItem = WritingMediaBase &
  (
    | { type: "article"; published: string }
    | { type: "video"; duration: string; thumbnail: string }
  );

/** Public writing and videos, ordered newest first. */
export const WRITING_MEDIA: WritingMediaItem[] = [
  {
    id: "reimagining-software-delivery-around-ai",
    type: "article",
    title: "Reimagining the Software Development Lifecycle Around AI",
    summary:
      "How redesigning the full delivery lifecycle around AI—from planning and shared context to parallel execution and controlled release—helped deliver a four-month feature in roughly two weeks.",
    href: "https://www.gotocme.com/blog/reimagining-software-delivery-around-ai",
    source: "CME",
    published: "September 29, 2026",
  },
  {
    id: "ai-in-dev-teams",
    type: "video",
    title: "How to Use AI in Dev Teams — Stop the Chaos",
    summary:
      "A practical system for giving a development team shared prompts, structure, and reusable context when working with AI.",
    href: "https://www.youtube.com/watch?v=QhA3H6XrsDk",
    source: "YouTube",
    duration: "0:37",
    thumbnail: "https://i.ytimg.com/vi/QhA3H6XrsDk/mqdefault.jpg",
  },
  {
    id: "slow-expensive-ai-agent",
    type: "video",
    title: "Why Your AI Agent Is Slow & Expensive: 5 Mistakes and How to Fix Them",
    summary:
      "Five common design mistakes that increase agent latency and token cost, plus a focused fix for each one.",
    href: "https://www.youtube.com/watch?v=ehaUzjtNVMA",
    source: "YouTube",
    duration: "0:37",
    thumbnail: "https://i.ytimg.com/vi/ehaUzjtNVMA/mqdefault.jpg",
  },
  {
    id: "junior-developers-and-ai",
    type: "video",
    title: "AI Changed the Rules for Junior Developers. Here's How to Win.",
    summary:
      "What junior developers should focus on as AI changes how software is written and engineering value is created.",
    href: "https://www.youtube.com/watch?v=3iyQ_4dAlL0",
    source: "YouTube",
    duration: "0:37",
    thumbnail: "https://i.ytimg.com/vi/3iyQ_4dAlL0/mqdefault.jpg",
  },
  {
    id: "did-ai-replace-software-engineers",
    type: "video",
    title: "Did AI Actually Replace Software Engineers? The Truth After 3 Years.",
    summary:
      "A grounded look at what AI changed in software engineering, what it did not replace, and where engineers still create value.",
    href: "https://www.youtube.com/watch?v=iK6IaX-grSY",
    source: "YouTube",
    duration: "6:06",
    thumbnail: "https://i.ytimg.com/vi/iK6IaX-grSY/mqdefault.jpg",
  },
];

export type Project = {
  id: string;
  name: string;
  subtitle: string;
  experience: "agent" | "pixels" | "radar" | "cursor-tiger";
  /** Projects with an external URL are listed here but are not portfolio routes. */
  externalUrl?: string;
  status: "done" | "in-progress" | "halted";
  cardEyebrow: string;
  cardTitle: string;
  cardBody: string;
};

/** The project lists and internal project routes are both generated from this list. */
export const PROJECTS: Project[] = [
  {
    id: "meen-dod-meen",
    name: "Meen Dod Meen",
    subtitle: "Social trivia for game night",
    experience: "agent",
    externalUrl: "https://meendodmeen.com/",
    status: "done",
    cardEyebrow: "Game-night trivia",
    cardTitle: "Bring the whole room into the game",
    cardBody:
      "A host-led trivia experience for two teams, one shared screen, and lively game nights.",
  },
  {
    id: "agent-orchestration-demo",
    name: "Agent Orchestration Demo",
    subtitle: "Multi-agent workflow demo",
    experience: "agent",
    status: "done",
    cardEyebrow: "Project",
    cardTitle: "Agent orchestration in action",
    cardBody:
      "Use the demo to see how agents are orchestrated across planning, research, review, and writing, with the right model chosen for each step.",
  },
  {
    id: "how-pixels-create-color",
    name: "How Pixels Create Color",
    subtitle: "Interactive RGB study",
    experience: "pixels",
    status: "done",
    cardEyebrow: "Interactive 3D",
    cardTitle: "Look closer at every color on your screen",
    cardBody:
      "Zoom from a complete image into its red, green, and blue subpixels, then mix your own color with light.",
  },
  {
    id: "conversation-opportunity-radar",
    name: "Conversation Opportunity Radar",
    subtitle: "Personalized conversation filter",
    experience: "radar",
    status: "in-progress",
    cardEyebrow: "Local smart filter",
    cardTitle: "Find the conversations worth joining",
    cardBody:
      "Finds high-potential X conversations where I can contribute useful expertise, grow my network, and join discussions while they’re still active.",
  },
  {
    id: "cursor-tiger",
    name: "Cursor Tiger",
    subtitle: "Cursor-following character",
    experience: "cursor-tiger",
    status: "halted",
    cardEyebrow: "Interactive animation",
    cardTitle: "A tiger that follows your cursor",
    cardBody:
      "Move across the screen to guide a baby tiger’s gaze through a continuous, pre-rendered character animation.",
  },
];

export function projectHref(project: Project) {
  return project.externalUrl ?? `/projects/${project.id}`;
}

/** The approved source animation used by the Cursor Tiger experience. */
export const CURSOR_TIGER_VIDEO_SRC =
  "https://onhhmw1qzwhqj5i5.public.blob.vercel-storage.com/tiger-look.mp4";

export type ProcessStep = {
  phase: string;
  /** The tool shown in the process badge, e.g. "Claude Code". */
  tool: string;
  /** Model used, retained as part of the public process record. */
  model: string;
  description: string;
  /** First-person aside, revealed on demand. Written to be read, not skimmed. */
  why: string;
};

/** The "Build Process" tab — the case study of how this site itself was built. */
export const PROCESS_STEPS: ProcessStep[] = [
  {
    phase: "Requirements",
    tool: "Claude",
    model: "Sonnet 5",
    description: "Defined the audience, goals, scope, and v1 boundaries before writing code.",
    why: "I used Claude Sonnet 5 to turn a normal conversation into a focused plan for what the site needed to prove and what could wait.",
  },
  {
    phase: "Design",
    tool: "Claude + Figma AI",
    model: "Figma MCP",
    description: "Turned the agreed direction into an approved Figma design and implementation reference.",
    why: "After agreeing on the design direction, colour palette, and look and feel, I asked Claude to write the design prompt. I used it in Figma AI, then connected Claude to the approved frames through MCP for implementation.",
  },
  {
    phase: "Implementation",
    tool: "Claude Code",
    model: "Sonnet 5 + Opus 5",
    description: "Built the interface, multi-agent workflow, streaming, and supporting backend.",
    why: "I used Claude Sonnet 5 for most implementation work and Opus 5 for the more complex orchestration and streaming logic.",
  },
  {
    phase: "Cross-model review",
    tool: "ChatGPT",
    model: "GPT-5.5 Thinking",
    description: "Reviewed the finished application with an independent model from another lab.",
    why: "I used ChatGPT GPT-5.5 Thinking to get a different perspective and catch issues the implementation model might miss.",
  },
  {
    phase: "Fixes",
    tool: "Claude Code",
    model: "Sonnet 5 + Opus 5",
    description: "Resolved the review findings and refined the product experience.",
    why: "I returned to Claude Code with Sonnet 5 and Opus 5 to fix the findings, verify the behavior, and polish the remaining details.",
  },
  {
    phase: "Validation",
    tool: "ChatGPT",
    model: "GPT-5.5 Thinking",
    description: "Rechecked every fix against the original findings.",
    why: "I used ChatGPT GPT-5.5 Thinking for a second review pass to confirm that each issue was resolved rather than only hidden.",
  },
  {
    phase: "Deployment",
    tool: "Claude",
    model: "Sonnet 5",
    description: "Deployed through GitHub and Vercel and connected the domain.",
    why: "I used Claude Sonnet 5 to guide the deployment, environment configuration, usage limits, and DNS setup.",
  },
];

export type TechStackItem = {
  area: string;
  tools: string;
  why: string;
};

/** Concise implementation reference shown after the five public process steps. */
export const TECH_STACK: TechStackItem[] = [
  {
    area: "Frontend",
    tools: "Next.js, React, TypeScript, Tailwind CSS, React Three Fiber, Three.js",
    why: "Builds a fast, responsive interface and a lightweight procedural 3D color experience.",
  },
  {
    area: "Backend",
    tools: "Node.js, Next.js API routes, Vercel AI SDK, SSE, Gemini, Groq",
    why: "Runs the agent workflow and streams each step to the browser in real time.",
  },
  {
    area: "Usage controls",
    tools: "Upstash Redis, keyed IP hashes, bounded server settings",
    why: "Enforces daily and concurrency limits atomically across serverless instances without storing raw visitor IP addresses, while conservative fallbacks and hard bounds protect every configurable run, concurrency, timeout, fan-out, input, and output budget.",
  },
  {
    area: "Deployment",
    tools: "Vercel, Namecheap",
    why: "Runs the site and its streaming API routes on Vercel's free tier and connects it to the custom domain.",
  },
  {
    area: "Version control",
    tools: "Git, GitHub",
    why: "Tracks every change, runs CI checks, and provides the source Vercel deploys.",
  },
  {
    area: "Logging & monitoring",
    tools: "Better Stack, Vercel logs, Google Analytics",
    why: "Tracks application errors, server health, deployments, and page visits.",
  },
];
