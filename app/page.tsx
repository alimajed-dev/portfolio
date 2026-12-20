import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { SocialIcon } from "@/components/SocialIcon";
import { external, inlineLink } from "@/components/ui";
import { VideoShelf } from "@/components/VideoShelf";
import { buildHomeJsonLd, createPageMetadata, HOME_DESCRIPTION, HOME_TITLE } from "@/lib/seo";
import {
  ARTICLES,
  PROJECTS,
  OWNER,
  PROJECTS_INTRO,
  SOCIAL_LINKS,
  YOUTUBE_CHANNEL_URL,
} from "@/lib/site";
import { getLatestVideos } from "@/lib/youtube";

export const metadata: Metadata = createPageMetadata({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  path: "/",
});

/** Re-read the YouTube feed at most once an hour. Keep in sync with VIDEO_FEED_REVALIDATE_SECONDS. */
export const revalidate = 3600;

/** One row of the newest uploads. */
const VIDEOS_SHOWN = 3;

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/** One section of the page: a clear title, then its content. */
function Section({
  id,
  title,
  className = "mt-20",
  action,
  children,
}: {
  id: string;
  title: string;
  className?: string;
  /** Optional link shown on the right of the title. */
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={className}>
      <div className="flex items-center justify-between gap-4">
        <h2 id={id} className="text-[24px]/tight font-semibold tracking-[-0.01em] text-ink">
          {title}
        </h2>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** A clickable card: small label, title, short text, and a footer line. */
function Card({
  href,
  label,
  title,
  text,
  footer,
}: {
  href: string;
  label: string;
  title: string;
  /** Optional short description under the title. */
  text?: string;
  footer: React.ReactNode;
}) {
  return (
    <a
      href={href}
      {...external}
      className="group flex h-full flex-col rounded-xl bg-frame p-5 ring-1 ring-rule transition-colors hover:ring-blue"
    >
      <span className="text-[13px] font-medium text-blue-soft">{label}</span>
      <span className="mt-1 text-[18px]/snug font-semibold text-ink">{title}</span>
      {text ? <span className="mt-2 text-[15px]/[1.6]">{text}</span> : null}
      <span className="mt-auto pt-4 text-[14px]">{footer}</span>
    </a>
  );
}

export default async function HomePage() {
  const videos = (await getLatestVideos()).slice(0, VIDEOS_SHOWN);

  return (
    <>
      <JsonLd data={buildHomeJsonLd()} />

      <Section id="about" title="About" className="">
        <div className="space-y-3">
          {OWNER.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </Section>

      <Section
        id="videos"
        title="Latest videos"
        action={
          videos.length > 0 ? (
            <a href={YOUTUBE_CHANNEL_URL} {...external} className={`shrink-0 text-[15px] ${inlineLink}`}>
              Watch all on YouTube
            </a>
          ) : null
        }
      >
        <VideoShelf videos={videos} />
      </Section>

      <Section id="projects" title="Projects">
        <p>{PROJECTS_INTRO}</p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {PROJECTS.map((project) => (
            <li key={project.href}>
              <Card
                href={project.href}
                label={project.kind}
                title={project.name}
                text={project.summary}
                footer={
                  <span className="text-ink underline decoration-rule underline-offset-[5px] group-hover:decoration-blue">
                    {project.domain}
                  </span>
                }
              />
            </li>
          ))}
        </ul>
      </Section>

      <Section id="writing" title="Writing">
        <ul className="grid gap-4 sm:grid-cols-2">
          {ARTICLES.map((article) => (
            <li key={article.id}>
              <Card
                href={article.href}
                label={article.source}
                title={article.title}
                footer={
                  <time dateTime={article.published}>{monthFormat.format(new Date(article.published))}</time>
                }
              />
            </li>
          ))}
        </ul>
      </Section>

      <Section id="contact" title="Get in touch">
        <div className="rounded-xl bg-frame px-6 py-8 text-center ring-1 ring-rule">
          <p>Have a question about AI or software? Send me an email.</p>
          <a
            href={`mailto:${OWNER.email}`}
            className="mt-5 inline-block cursor-pointer rounded-md bg-blue px-4 py-2.5 text-[15px] font-medium text-white hover:bg-blue-soft"
          >
            Email me
          </a>
          <ul aria-label="Find me on" className="mt-6 flex flex-wrap justify-center gap-3">
            {SOCIAL_LINKS.map((link) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  {...external}
                  aria-label={link.label}
                  title={link.label}
                  className="flex size-11 cursor-pointer items-center justify-center rounded-full text-ink ring-1 ring-rule transition-colors hover:text-blue-soft hover:ring-blue"
                >
                  <SocialIcon id={link.id} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Section>
    </>
  );
}
