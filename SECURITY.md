# Security Policy

## Reporting a vulnerability

Please don't open a public issue for security problems.

Report privately through [GitHub's private vulnerability reporting](https://github.com/domeepc/cue/security/advisories/new),
or email domemdev+cuesupport@gmail.com with "Security" in the subject.

Include what you found, the steps to reproduce it, and what an attacker could do with it.
You'll get a reply within 7 days. Once it's fixed, you can be credited in the release notes if you want.

## Scope

In scope: the Cue website and its Convex backend (this repository).
Out of scope: TMDB, JustWatch, Google, Convex and Cloudflare themselves. Report those to the provider.

Please test only against your own accounts and data, and don't run denial-of-service or spam tests.

## Supported versions

Only the live site and the latest `main` get security fixes.

## How Cue protects data

- The TMDB token lives only in Convex environment variables and is read only by server actions.
- Every list, entry and sharing mutation checks ownership on the server. A missing list and someone else's list return the same error.
- Shared lists are read by a 128-bit random token. The public query returns only the display fields the owner allows (no list, entry or user ids, no email). Resetting the link revokes all follows.
- A shared link is view-only unless the owner sets it to "Can edit". Only then can other signed-in people add and remove shows, up to 500 per list.
- Data from TMDB is validated before it's cached: image paths must look like `/file.jpg`, and outbound links must be `https://`.
- The site sends a strict Content Security Policy, HSTS and `frame-ancestors 'none'` (`public/_headers`).
- Supply chain: `pnpm-workspace.yaml` refuses package versions younger than 7 days and blocks dependency install scripts except esbuild. `pnpm audit` runs before releases.
