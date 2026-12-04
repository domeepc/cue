# Cue

Look up any show, see its rating and where it streams in your country, track what you've watched, and share lists with friends.
Vite + React + TypeScript on Convex, with data from TMDB and availability from JustWatch via TMDB.

## Run it locally

```sh
pnpm install
pnpm dev:convex                       # creates a Convex deployment and .env.local; keep it running
node scripts/setup-auth.mjs           # once per deployment: auth signing keys + SITE_URL
pnpm exec convex env set TMDB_READ_TOKEN <your TMDB API Read Access Token>
pnpm dev                              # http://localhost:5173
```

Optional Google sign-in: create a "Web application" OAuth client in Google Cloud Console with the redirect URI
`<CONVEX_SITE_URL>/api/auth/callback/google` (the deployment's `.convex.site` URL), then
`pnpm exec convex env set AUTH_GOOGLE_ID <client id>` and `pnpm exec convex env set AUTH_GOOGLE_SECRET <client secret>`.

Get the TMDB token at themoviedb.org → Settings → API ("API Read Access Token").

## Deploy

1. `pnpm exec convex deploy`, then on the production deployment run
   `node scripts/setup-auth.mjs https://your-domain --prod` and `pnpm exec convex env set --prod TMDB_READ_TOKEN <token>`
   (plus `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` with `--prod` for Google sign-in, using the production redirect URI).
2. Deploy the front end to Cloudflare Workers with build command `pnpm build`, deploy command `npx wrangler deploy`, and `VITE_CONVEX_URL` set to the production Convex URL.
   `wrangler.jsonc` serves `dist` with the SPA fallback; `public/_headers` adds the security headers (CSP, HSTS, frame-ancestors none).

## Security notes

- The TMDB token lives only in Convex env vars and is read only by server actions.
- Every list, entry and sharing mutation checks ownership on the server; a missing list and someone else's list return the same error.
- Shared lists are read by a 128-bit random token. The public query returns only display fields the owner's switches allow (no list, entry or user ids, no email). Resetting the link revokes all follows.
- A shared link is view-only unless the owner sets it to "Can edit"; only then can other signed-in people (anonymous sessions included) add and remove shows, up to 500 per list. Joining is what makes someone's name and watched state for the list's shows visible to others with the link.
- Watch progress is per person and show: changing it on one list updates the show on all of that person's lists.
- Data from TMDB is validated before caching: image paths must look like `/file.jpg`, and outbound links must be `https://`.
- Supply chain: `pnpm-workspace.yaml` refuses package versions younger than 7 days and blocks dependency install scripts except esbuild. Run `pnpm audit` before releases.

## Scripts

`pnpm test` runs the unit tests (TMDB mapping, progress math). `pnpm build` typechecks and builds.

## Credits

Icons: Solar by 480 Design (CC BY 4.0) via Iconify. Animated components adapted from Magic UI (MIT).
This product uses the TMDB API but is not endorsed or certified by TMDB.
