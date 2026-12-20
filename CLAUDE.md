# Portfolio site: project context

## What this is
Ali Majed's personal site, **majedali.com**. One page, dark navy with blue
accents. Repo: `alimajed-dev/portfolio`. Vercel deploys `main` automatically.

## The page (`app/page.tsx`)
Top to bottom, under a shared header (`components/SiteHeader.tsx`: name, role,
photo) and a sticky tab row (`components/SectionTabs.tsx`):

| Section | Content source |
| --- | --- |
| About | `OWNER.about` in `lib/site.ts` (wording agreed with Ali; don't rewrite without asking) |
| Latest videos | Live from YouTube, newest 3, plus "Watch all on YouTube" |
| Projects | `PROJECTS_INTRO` + `PROJECTS` cards in `lib/site.ts` |
| Writing | `ARTICLES` cards in `lib/site.ts` |
| Get in touch | Email button + social icons (`SOCIAL_LINKS`, `components/SocialIcon.tsx`) |

The tabs scroll to each section's `id` (`about`, `videos`, `projects`,
`writing`, `contact`). The underline follows the section being read.

Old URLs (`/projects/*`, `/writing`, `/contact`, `/videos`, `/privacy`)
redirect to the matching section in `next.config.ts`.

## Content rules from Ali
- All page text in English. Only YouTube titles may be Arabic.
- Videos are "in Arabic" (not "Lebanese Arabic"). Meen Dod Meen is described as
  a Lebanese trivia game.
- Never say "short videos".
- Only facts from his career profile (`my-ai-brain/skills/ali-career-context`).
- No gradients, no glow, nothing that looks AI-generated.

## YouTube videos (`lib/youtube.ts`)
- Public RSS feed for channel `UCP1u1v1n1pSJ9r2LBCeTrrA`, no API key. It returns
  the 15 latest uploads; the page shows 3.
- Re-read at most once an hour (`revalidate = 3600` on the page plus fetch
  revalidate). A new upload appears within an hour. On failure the section
  shows a link to the channel instead.
- Shorts use `maxresdefault.jpg`: the thumbnail chosen in YouTube, centred in a
  16:9 frame, cropped to 9:16 with `object-cover`. Served `unoptimized` so the
  crop stays sharp. Arabic titles get `dir="rtl"`.

## Tech stack
- Next.js 16 (App Router, webpack), React, TypeScript, Tailwind v4.
- Design tokens in the `@theme` block of `app/globals.css`: `paper` #0b1324
  (page), `frame` #16213a (cards), `rule` #34425f, `ink` #f1f4fa,
  `ink-soft` #a9b4c7, `blue` #4f7dff, `blue-soft` #7fa2ff, `signal` #ffd23f.
- Font: Archivo, self-hosted in `app/fonts/`.
- Monitoring: Sentry SDK sending to Better Stack (`NEXT_PUBLIC_BETTER_STACK_DSN`,
  optional). Analytics: GA4 (`NEXT_PUBLIC_GA_ID`, optional).
- SEO: `lib/seo.ts` (metadata, JSON-LD), `app/sitemap.ts`, `app/robots.ts`,
  `app/llms.txt` from `lib/llms.ts`.

## Validation (run all of these before every push)
```
npm run lint
npx tsc --noEmit --incremental false
npm test
npm run build
```
`npm test` is Vitest (specs in `tests/`). Component specs opt into jsdom with a
`@vitest-environment jsdom` docblock. jest-dom is not installed: use
`getAttribute`, not `toHaveAttribute`. Every behavioural change needs a test.

Don't run `npm run build` while `npm run dev` is running: both use `.next`.

## Review step (required before every push)
Re-read the diff for: layout on desktop and mobile, accessibility (contrast,
focus states, alt text, pointer cursor on everything clickable), obvious bugs
and secrets. Fix what you find, then push.

## Git and deployment
- Commit after each verified change; push only when Ali says so.
- Vercel deploys `main`. Env vars live in Vercel → Project → Settings.
- Domain majedali.com is on Namecheap; DNS points to Vercel.
