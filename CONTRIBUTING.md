# Contributing to Cue

Thanks for helping build Cue. Bug reports, ideas, docs fixes and pull requests are all welcome.

- [Ways to help](#ways-to-help)
- [Set up your environment](#set-up-your-environment)
- [Environment variables](#environment-variables)
- [Project layout](#project-layout)
- [Development workflow](#development-workflow)
- [Code style](#code-style)
- [Backend rules](#backend-rules)
- [Front-end rules](#front-end-rules)
- [Pull requests](#pull-requests)
- [Deploy](#deploy)
- [License](#license)

## Ways to help

- **Report a bug.** [Open an issue](https://github.com/domeepc/cue/issues) with steps to reproduce, what you expected, what happened, and your browser and device.
- **Suggest an idea.** Open an issue that describes the problem you want solved, not only the solution.
- **Send a pull request.** Small fixes can go straight to a PR. For anything bigger, open an issue first so we can agree on the approach before you spend time on it.

**Security problems never go in public issues.** Report them privately as described in [SECURITY.md](SECURITY.md).

## Set up your environment

You need:

- Node.js (current LTS) and [pnpm](https://pnpm.io) (the version is pinned in `package.json`)
- A free [Convex](https://convex.dev) account
- A TMDB API Read Access Token (themoviedb.org → Settings → API)

```sh
pnpm install
pnpm dev:convex                       # creates a Convex deployment and writes .env.local; keep it running
node scripts/setup-auth.mjs           # once per deployment: auth signing keys and SITE_URL
pnpm exec convex env set TMDB_READ_TOKEN <token>
pnpm dev                              # http://localhost:5173
```

`pnpm-workspace.yaml` only installs package versions that are at least 7 days old, and blocks install scripts except esbuild's. If a fresh install fails because a version is too new, wait or pin an older one. Don't turn the check off.

### Google sign-in (optional)

1. In Google Cloud Console, create an OAuth client of type "Web application".
2. Add the redirect URI `<CONVEX_SITE_URL>/api/auth/callback/google`, where `<CONVEX_SITE_URL>` is your deployment's `.convex.site` URL.
3. Set the credentials:

   ```sh
   pnpm exec convex env set AUTH_GOOGLE_ID <client id>
   pnpm exec convex env set AUTH_GOOGLE_SECRET <client secret>
   ```

### Push notifications (optional)

Generate a VAPID key pair and store it in Convex. Until they're set, turning notifications on shows "Notifications aren't set up yet."

```sh
pnpm exec web-push generate-vapid-keys
pnpm exec convex env set VAPID_PUBLIC_KEY <public key>
pnpm exec convex env set VAPID_PRIVATE_KEY <private key>
```

The service worker registers only in production builds. Use `pnpm build && pnpm preview` to try notifications locally.

## Environment variables

Server secrets live only in Convex environment variables (`pnpm exec convex env set …`), never in files or the front end.

| Variable | Where | Required | Purpose |
| --- | --- | --- | --- |
| `VITE_CONVEX_URL` | `.env.local` (written by `pnpm dev:convex`) | Yes | The Convex deployment the front end connects to. The only front-end variable. |
| `TMDB_READ_TOKEN` | Convex | Yes | TMDB API access. Read only by server actions. |
| `JWT_PRIVATE_KEY`, `JWKS` | Convex | Yes | Auth signing keys. Set by `scripts/setup-auth.mjs`, never printed. |
| `SITE_URL` | Convex | Yes | The site's origin, for auth redirects and the push VAPID subject. Set by `scripts/setup-auth.mjs`. |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Convex | No | Google sign-in. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Convex | No | Web Push notifications. |
| `AUTH_ALLOW_EXPO_GO` | Convex | No | Dev only: `true` allows `exp://` OAuth redirects for Expo Go. Never set it in production. |

Never commit `.env.local` or any secret.

## Project layout

| Path | What lives there |
| --- | --- |
| `convex/` | Backend: `schema.ts`, server functions, `crons.ts`, auth. Shared server helpers are in `lib.ts` and `listHelpers.ts`. |
| `src/pages/` | Top-level pages: Discover, Lists, Shared, Wrapped, Legal. |
| `src/components/` | UI components. Reuse `Icon`, `ConfirmDialog`, `Dropdown`, `Toast` and the rest before adding new ones. |
| `src/lib/` | Client helpers: routing (`router.tsx`), formatting, push, regions, the data report, Wrapped personas. |
| `public/` | Service worker (`sw.js`), manifest, icons, flags and `_headers` (security headers). |
| `scripts/` | `setup-auth.mjs` (auth keys) and `make-icons.mjs` (generates the app icons). |
| `tests/` | Vitest tests. `convex.test.ts` runs backend functions with `convex-test`. |
| `plans/` | Written plans for upcoming UI and animation work. |

A knowledge graph of the codebase is in `graphify-out/` (`GRAPH_REPORT.md` is the readable summary). After code changes, refresh it with `graphify update .`.

## Development workflow

| Command | What it does |
| --- | --- |
| `pnpm dev` | Front-end dev server on http://localhost:5173 |
| `pnpm dev:convex` | Watches `convex/` and pushes changes to your dev deployment |
| `pnpm test` | Runs all tests once |
| `pnpm typecheck` | Type-checks the project |
| `pnpm build` | Type-checks and builds to `dist/` |
| `pnpm preview` | Serves the production build locally |
| `pnpm audit` | Checks production dependencies for known vulnerabilities |

1. Create a branch from `main` (for example `fix/episode-count` or `feature/list-sort`).
2. Keep `pnpm dev:convex` running while you work, so backend changes deploy to your dev deployment.
3. Add or update tests for new logic.
4. Run `pnpm test` and `pnpm build` before you push.

## Code style

- **Reuse first.** Search `src/lib/`, `src/components/` and `convex/` for an existing helper before writing a new one. When the same logic shows up twice, move it into one shared function.
- **Keep it simple.** Pick the simplest solution that fully works. Prefer the platform and existing libraries over new abstractions. Cue has no router library on purpose: `src/lib/router.tsx` uses the History API.
- **Build only what's needed now.** No options, config or "for later" code until something needs it.
- **Return early.** Handle guards and errors first with `return` or `throw`, so the main path stays flat.
- **Comment the why**, not the what. If you take a shortcut with a known limit, mark it: `// shortcut: <the limit>, <when to upgrade>`.

## Backend rules

Read `convex/_generated/ai/guidelines.md` before you change anything in `convex/`. It overrides what you may know about Convex from elsewhere.

- **Check ownership on the server.** Every list, entry and sharing mutation must load the user with `requireUser` and the list with `requireOwnList` (or the shared-list equivalent). A missing list and someone else's list must return the same error.
- **Never trust the client for identity.** Derive the user from the auth context, never from arguments.
- **Validate every argument** with `convex/values` validators.
- **Bound every read.** Use an index and `.take(n)` with the limits in `convex/lib.ts` and `convex/listHelpers.ts`. Don't use unbounded `.collect()` on user data.
- **Validate outside data.** Everything from TMDB goes through `convex/tmdbMap.ts` before it's stored. Image paths must look like `/file.jpg`, and links must be `https://`.
- **TMDB calls stay in actions** and go through the shared rate limiter in `convex/tmdb.ts`.
- **Don't leak ids or emails** from public queries, especially for shared lists and Wrapped links.
- **Schema changes** need a migration plan for existing data. See `convex/migrations.ts`.

## Front-end rules

- Check every change on a phone-width screen and with reduced motion turned on.
- Animations use `motion/react` and must respect `useReducedMotion`.
- Use real buttons and links, label icon-only controls, and keep focus visible and in order.
- New external origins (images, scripts, APIs) must be added to the Content Security Policy in `public/_headers`, and need a good reason.

## Pull requests

Before you open one, check that:

- [ ] `pnpm test` passes
- [ ] `pnpm build` passes (type-check and build)
- [ ] New logic has a test
- [ ] Server code still checks ownership on every list, entry and sharing mutation
- [ ] No secrets, `.env.local` or personal data are committed
- [ ] New dependencies have a good reason, and `pnpm audit` stays clean
- [ ] The UI works on a phone-width screen and with reduced motion
- [ ] User-facing docs (README, Legal page) are updated if behaviour changed

Keep each PR focused on one change. In the description, say what changed, why, and how you tested it. Add screenshots or a short recording for UI changes.

## Deploy

1. Deploy the backend:

   ```sh
   pnpm exec convex deploy
   node scripts/setup-auth.mjs https://your-domain --prod
   pnpm exec convex env set --prod TMDB_READ_TOKEN <token>
   ```

   For Google sign-in and push notifications, set `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` with `--prod` too. Google needs the production redirect URI.
2. Deploy the front end to Cloudflare Workers with build command `pnpm build`, deploy command `npx wrangler deploy`, and `VITE_CONVEX_URL` set to the production Convex URL.
   `wrangler.jsonc` serves `dist` with the single-page-app fallback, and `public/_headers` adds the security headers.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
