# Security Policy

Thank you for helping keep Cue and its users safe.

## Reporting a vulnerability

**Report security problems privately. Never in public issues, pull requests or discussions.**

1. **Preferred: GitHub private vulnerability reporting.**
   Go to [Security → Report a vulnerability](https://github.com/domeepc/cue/security/advisories/new).
   Only the maintainer sees your report, and we can work on the fix together in a private advisory.
2. **Or email** domemdev+cuesupport@gmail.com with "Security" in the subject.

Please include:

- What the problem is and where it is (URL, function or file)
- Steps to reproduce it, or a proof of concept
- What an attacker could do with it, and who would be affected
- Your name or handle if you'd like credit

Please don't share the details with anyone else until a fix is out.

## What happens next

| Step | Timeline |
| --- | --- |
| We confirm we've received your report | Within 7 days |
| We confirm or rule out the problem and share an initial assessment | Within 14 days |
| We fix it | As fast as we can; critical issues come first |
| We publish a security advisory and credit you (if you want) | Once the fix is live |

We'll keep you updated along the way. If you don't hear back within 7 days, send a follow-up email.

## Safe harbor

We won't take legal action against good-faith research that follows this policy. Please:

- Test only against your own accounts and data. Never access, change or delete other people's data.
- Stop and report as soon as you find a problem. Don't keep digging into real user data.
- Don't run denial-of-service, load, spam or social-engineering tests.
- Don't use automated scanners that send large amounts of traffic.

## Scope

**In scope**

- The Cue website and its Convex backend (this repository)
- Authentication, account transfer, data export and account deletion
- List ownership, shared lists, follows and collaborative editing
- Public Wrapped links and anonymous reviews (for example, anything that reveals who wrote a review)
- Push notification subscriptions
- Security headers and the Content Security Policy

**Out of scope**

- TMDB, JustWatch, Google, Convex and Cloudflare themselves. Report those to the provider.
- Missing best practices with no demonstrated impact (for example, version banners or missing headers on non-HTML files)
- Attacks that need a compromised device, browser or account
- Rate limiting on endpoints that only cost us money, with no impact on other users
- Vulnerabilities in dependencies with no working exploit in Cue

## Supported versions

Cue is a hosted web app. Only the live site and the latest commit on `main` get security fixes.

## How Cue protects data

**Accounts and access**

- Sign-in uses [Convex Auth](https://labs.convex.dev/auth) with signed JWTs. Passwords need at least 8 characters and are hashed with Scrypt.
- A Google account links to an existing account only through a verified email, so unverified password accounts stay separate.
- OAuth redirects are allowed only back to the site's own origin (and the `cue://` app scheme).
- Guest lists move to a new account through a one-time token that expires and is cleaned up daily.

**Authorization**

- Every list, entry and sharing mutation derives the user on the server and checks ownership. A missing list and someone else's list return the same error.
- Shared lists are read by a 128-bit random token. The public query returns only the display fields the owner allows: no list, entry or user ids, and no email.
- A shared link is view-only unless the owner sets it to "Can edit". Only then can other signed-in people add and remove shows, up to 500 per list.
- Resetting a share link revokes every follow made with the old token. Turning off a Wrapped link deletes it.
- Reviews store the author's id only so they can edit it. It is never returned to anyone.

**Data handling**

- The TMDB token lives only in Convex environment variables and is read only by server actions.
- Calls to TMDB share one rate limit, and each account can use only a part of it, so one account can't exhaust it for everyone. Signed-out visitors share one part.
- Data from TMDB is validated before it's cached: image paths must look like `/file.jpg`, and outbound links must be `https://`.
- Push subscriptions are accepted only for real browser push services (Apple, Google, Mozilla, Microsoft), so the server can't be made to call arbitrary URLs.
- People can export all their data or delete their account and everything in it at any time.

**Browser and hosting**

- The site sends a strict Content Security Policy (scripts from its own origin only), HSTS with preload, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, a strict referrer policy and a locked-down permissions policy. See `public/_headers`.

**Supply chain**

- `pnpm-workspace.yaml` refuses package versions younger than 7 days and blocks dependency install scripts except esbuild's.
- Dependencies are kept few and pinned by `pnpm-lock.yaml`. `pnpm audit` runs before releases.
