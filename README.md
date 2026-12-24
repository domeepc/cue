# Cue

**Find what to watch, see where it streams, and keep your place.**

Cue is a free web app for shows and movies. Search any title, see its rating and which streaming services carry it in your country, track every episode you watch, and share lists with friends. It installs on your phone or desktop like a native app.

- [Features](#features)
- [How it works](#how-it-works)
- [Your account and privacy](#your-account-and-privacy)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Contributing](#contributing)
- [Security](#security)
- [Support](#support)
- [Credits and license](#credits-and-license)

## Features

### Discover
- **Search and browse.** Search any show or movie, or browse trending series and films. Filter by genre, decade and minimum rating, and sort by popularity, rating or newest.
- **A verdict at a glance.** Every title gets a rating pill and a plain verdict like "Must-watch" or "Mixed bag".
- **Where to watch, in your country.** Streaming, rent and buy options for your region, with links straight to the service. Pick your country from the region picker.
- **Full details.** Overview, runtime, genres, actors, directors or creators, the network or studio, and a guide to every season with each episode's rating.
- **You may like.** Every title suggests similar shows and movies, ready to add to your list.

### Track
- **Four lists by status:** Want to watch, Watching, Finished and Dropped.
- **Episode progress.** Mark episodes as you go. Cue remembers your place across every list a show is on, and picks up where you left off.
- **Your own lists.** Make up to 50 lists of up to 500 shows each. Search inside a list and rate what you've seen.
- **New season badges.** "New" and "S2 soon" badges flag fresh and upcoming seasons. Cue checks for them daily.
- **Push notifications.** Opt in on any device to hear when a movie is out, a season premieres, or a new episode of something you're watching airs. Alerts go out once a day.

### Rate and review
- **Love it or hate it.** Leave an anonymous review with a short note. Your name is never shown.
- **The Cue rating.** Once a show has enough ratings from Cue users, the community score appears next to the TMDB score.

### Share
- **Share a list by link.** Friends can follow it from their Shared tab. You choose whether they see your progress, your ratings and the shows you dropped.
- **Edit together.** Set a link to "Can edit" and other signed-in people can add and remove shows.
- **Revoke at any time.** Resetting a link cuts off everyone who followed it.

### Wrapped
- **Your watching as a story.** Wrapped turns your lists into animated slides: time spent watching, your top 5, top genres, favourite director and creator, deepest cut, and a viewer persona.
- **Taste buddy.** See how closely your favourites match the nearest person on Cue. They stay anonymous.
- **Share it.** Save a slide as an image, or turn on a public Wrapped link (`/w/…`) and turn it off again whenever you like.

### Anywhere
- **Installable app (PWA).** Add Cue to your home screen or desktop. It opens offline.
- **Accessible by design.** Keyboard and screen-reader friendly, with full support for reduced motion.

## How it works

```mermaid
flowchart LR
  U[Browser / installed PWA] -->|Convex client, WebSocket| C[(Convex: queries, mutations, actions)]
  W[Cloudflare Workers] -->|static site, CSP headers| U
  C -->|rate-limited, server-only token| T[TMDB API]
  C -->|daily cron| P[Web Push services]
  P --> U
```

- **Front end.** A React single-page app, served as static files by Cloudflare Workers. It talks to the backend only through the Convex client.
- **Backend.** Convex holds the database and every server function. Data updates live in the browser over a WebSocket.
- **Show data.** TMDB is called only from Convex actions, through a shared rate limit kept under TMDB's limits. Results are validated and cached for everyone: searches for an hour, details and streaming providers for a day.
- **Scheduled jobs.** Each day Cue clears old search results and expired account transfers. At 08:00 UTC it refreshes followed shows and sends push notifications.

## Your account and privacy

- **No sign-up needed to start.** You get a guest account straight away. When you create a free account (email and password, or Google), your lists move over to it.
- **Anonymous reviews.** Your reviews never show your name or profile.
- **Your data, your call.** Download a printable report of everything Cue stores about you, or delete your account and all its data at any time from the account menu.
- **Minimal data.** Cue keeps only what it uses. Google sign-in stores your email and name, never your profile picture.
- The full terms and privacy policy are in the app under **Legal**.

## Tech stack

| Layer | Tools |
| --- | --- |
| Front end | [React 19](https://react.dev), TypeScript, [Vite](https://vite.dev), [Tailwind CSS 4](https://tailwindcss.com), [Motion](https://motion.dev) |
| Backend | [Convex](https://convex.dev) (database, server functions, cron jobs), [Convex Auth](https://labs.convex.dev/auth), [Convex Rate Limiter](https://www.convex.dev/components/rate-limiter) |
| Data | [TMDB API](https://developer.themoviedb.org), with streaming data from [JustWatch](https://www.justwatch.com) |
| Notifications | Web Push with VAPID ([`web-push`](https://github.com/web-push-libs/web-push)) and a service worker |
| Hosting | [Cloudflare Workers](https://workers.cloudflare.com) (static assets and security headers) |
| Testing | [Vitest](https://vitest.dev), [`convex-test`](https://docs.convex.dev/testing/convex-test) |

## Project structure

```text
convex/              Backend: schema, queries, mutations, actions, cron jobs
  schema.ts          Database tables and indexes
  auth.ts            Sign-in providers (guest, email and password, Google) and redirect rules
  lists.ts           Lists, entries and progress (owner-checked)
  shared.ts          Shared lists, follows and collaborative editing
  tmdb.ts            TMDB calls, caching and rate limiting
  tmdbMap.ts         Validates and maps TMDB responses
  reviews.ts         Anonymous love/hate reviews and their counts
  stats.ts           Wrapped stats and public Wrapped links
  notify.ts          Daily push notifications
  users.ts           Account data, guest-to-account transfer, export, deletion
  crons.ts           Scheduled jobs
src/
  App.tsx            App shell and routes
  pages/             Discover, Lists, Shared, Wrapped, Legal
  components/        UI components (show details, episodes, ratings, dialogs, …)
  lib/               Client helpers (routing, formatting, push, regions, data report, personas)
public/              Service worker, web manifest, icons, flags, security headers (_headers)
scripts/             setup-auth.mjs (auth keys), make-icons.mjs (app icons)
tests/               Unit and backend tests
```

| Route | Page |
| --- | --- |
| `/` | Discover: search and browse |
| `/show/<id>` | A show or movie |
| `/lists` | Your lists |
| `/shared` | Lists shared with you |
| `/l/<token>` | A shared list |
| `/wrapped`, `/w/<token>` | Your Wrapped, or someone's public Wrapped |
| `/legal` | Terms, privacy and credits |

## Getting started

You need Node.js, [pnpm](https://pnpm.io), a free [Convex](https://convex.dev) account and a TMDB API Read Access Token.

```sh
pnpm install
pnpm dev:convex                                   # keep it running
node scripts/setup-auth.mjs                       # once per deployment
pnpm exec convex env set TMDB_READ_TOKEN <token>
pnpm dev                                          # http://localhost:5173
```

The full setup, including Google sign-in, push notifications and deployment, is in [CONTRIBUTING.md](CONTRIBUTING.md).

## Contributing

Bug reports, ideas and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## Security

**Please don't report security problems in public issues.** Report them privately through [GitHub's private vulnerability reporting](https://github.com/domeepc/cue/security/advisories/new). See [SECURITY.md](SECURITY.md) for details.

## Support

Questions or feedback: email domemdev+cuesupport@gmail.com, or [open an issue](https://github.com/domeepc/cue/issues).

## Credits and license

Show data and streaming availability from [TMDB](https://www.themoviedb.org), with availability provided by [JustWatch](https://www.justwatch.com).
This product uses the TMDB API but is not endorsed or certified by TMDB.
Icons: Solar by 480 Design (CC BY 4.0) via Iconify. Animated components adapted from [Magic UI](https://magicui.design) (MIT). Avatars by [Boring Avatars](https://boringavatars.com).

Cue is open source under the [MIT License](LICENSE).
