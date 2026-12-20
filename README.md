# majedali.com

Ali Majed's personal site: a single page with an about section, his latest
YouTube videos (live from the channel's RSS feed), projects, writing and
contact links.

## Stack

| Part | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), React, TypeScript |
| Styling | Tailwind CSS v4 |
| Videos | YouTube RSS feed, revalidated hourly (no API key) |
| Monitoring | Sentry SDK → Better Stack (optional) |
| Analytics | Google Analytics 4 (optional) |
| Hosting | Vercel |

## Run locally

```bash
npm install
cp .env.example .env.local   # both values are optional
npm run dev
```

## Checks

```bash
npm run lint
npx tsc --noEmit --incremental false
npm test
npm run build
```

## Editing content

Most text lives in `lib/site.ts`: the About paragraphs, projects, articles and
social links. Videos update on their own.

See [`CLAUDE.md`](./CLAUDE.md) for the full project context.
