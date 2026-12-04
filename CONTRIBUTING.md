# Contributing to Cue

Bug reports, ideas and pull requests are welcome. For anything bigger than a small fix, open an issue first so we can agree on the approach.
Security problems go through [SECURITY.md](SECURITY.md), not public issues.

## Stack

Vite, React and TypeScript on [Convex](https://convex.dev), with show data from TMDB. The site is hosted on Cloudflare Workers.
Before changing anything in `convex/`, read `convex/_generated/ai/guidelines.md`.

## Run it locally

You need Node, pnpm, a free Convex account and a TMDB API Read Access Token (themoviedb.org → Settings → API).

```sh
pnpm install
pnpm dev:convex                       # creates a Convex deployment and writes .env.local; keep it running
node scripts/setup-auth.mjs           # once per deployment: auth signing keys and SITE_URL
pnpm exec convex env set TMDB_READ_TOKEN <token>
pnpm dev                              # http://localhost:5173
```

The only front-end variable is `VITE_CONVEX_URL`, which `pnpm dev:convex` writes to `.env.local`. Never commit `.env.local`.
Server secrets live in Convex environment variables, never in files or the front end.

Optional Google sign-in: create a "Web application" OAuth client in Google Cloud Console with the redirect URI
`<CONVEX_SITE_URL>/api/auth/callback/google` (the deployment's `.convex.site` URL), then
`pnpm exec convex env set AUTH_GOOGLE_ID <client id>` and `pnpm exec convex env set AUTH_GOOGLE_SECRET <client secret>`.

## Before you open a pull request

- `pnpm test` runs the unit tests. `pnpm build` typechecks and builds. Both must pass.
- Keep changes focused, and add a test for new logic.
- Server code checks ownership on every list, entry and sharing mutation. Keep it that way.
- New dependencies need a good reason. `pnpm audit` should stay clean.
- Check the UI on a phone-width screen and with reduced motion turned on.

## Deploy

1. `pnpm exec convex deploy`, then on the production deployment run
   `node scripts/setup-auth.mjs https://your-domain --prod` and `pnpm exec convex env set --prod TMDB_READ_TOKEN <token>`
   (plus `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` with `--prod` for Google sign-in, using the production redirect URI).
2. Deploy the front end to Cloudflare Workers with build command `pnpm build`, deploy command `npx wrangler deploy`, and `VITE_CONVEX_URL` set to the production Convex URL.
   `wrangler.jsonc` serves `dist` with the SPA fallback, and `public/_headers` adds the security headers.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
