import { HOME_DESCRIPTION, SITE_URL } from "@/lib/seo";
import { ARTICLES, FEATURED_PROJECT, OWNER, SOCIAL_LINKS, YOUTUBE_CHANNEL_URL } from "@/lib/site";

export function buildLlmsText() {
  const profiles = SOCIAL_LINKS.map((link) => `- [${link.label}](${link.href})`).join("\n");
  const articles = ARTICLES.map((item) => `- [${item.title}](${item.href}): ${item.summary}`).join(
    "\n",
  );

  return `# ${OWNER.name}

> Official site of Ali Majed, a full-stack software engineer and solutions architect who builds practical AI systems and makes videos in Arabic that help people understand and use AI.

## About

${HOME_DESCRIPTION}

${OWNER.bio}

## Pages

- [Home](${SITE_URL}/): About Ali, latest videos, projects, writing and contact details.

## Videos

- [YouTube channel](${YOUTUBE_CHANNEL_URL}): Videos about AI for developers, with the latest shown at ${SITE_URL}/.

## Writing

${articles}

## Project

- [${FEATURED_PROJECT.name}](${FEATURED_PROJECT.href}): ${FEATURED_PROJECT.summary}

## Contact

- Email: ${OWNER.email}
${profiles}
`;
}
