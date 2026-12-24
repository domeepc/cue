# Graph Report - cue  (2026-12-22)

## Corpus Check
- 104 files · ~79,730 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .webmanifest 1, .jsonc 1)

## Summary
- 818 nodes · 2364 edges · 42 communities (40 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 39 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `95efc425`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- TMDB Fetching and Mapping
- Wrapped Slides, Ratings and Regions
- App Features and Guest Accounts
- Users, Reviews and Auth Helpers
- ListView.tsx
- cn
- App Icon Generator
- Shared Lists Backend
- Animation Plans
- Dev Dependencies
- Discover and Blur Effects
- format.ts
- Daily Push Notifications
- auth.ts
- Convex Core, Users and Reviews
- List Actions, Dropdown and Toasts
- Push Subscription Hook
- CSP, HSTS, frame-ancestors (public/_headers)
- lists.ts
- notify.test.ts
- App Shell, Legal and Sessions
- Root TypeScript Config
- Convex TypeScript Config
- ListSearch.tsx
- Routing, Header and Search
- Shared List Pages
- dataReport.ts
- Runtime Dependencies
- Convex Guidelines
- Security Policy and Accounts
- Environment Setup and Deploy
- Project Layout and Notifications
- convex.test.ts
- Convex Server Types
- Package Scripts
- Server-only Actions and Env
- Vite Build Tooling
- pnpm Supply Chain Settings
- Rate Limiter Component
- Cue Favicon
- HTTP Endpoint Guidelines

## God Nodes (most connected - your core abstractions)
1. `cn()` - 58 edges
2. `convex` - 51 edges
3. `Icon()` - 49 edges
4. `react` - 38 edges
5. `errorMessage()` - 33 edges
6. `Link()` - 32 edges
7. `api` - 31 edges
8. `requireUser()` - 27 edges
9. `img()` - 23 edges
10. `Doc` - 22 edges

## Surprising Connections (you probably didn't know these)
- `AUTH_ALLOW_EXPO_GO env var` --conceptually_related_to--> `oauthRedirect()`  [INFERRED]
  CONTRIBUTING.md → convex/auth.ts
- `OAuth Redirect Allowlist` --conceptually_related_to--> `oauthRedirect()`  [INFERRED]
  SECURITY.md → convex/auth.ts
- `Backend Rules` --references--> `requireOwnList()`  [EXTRACTED]
  CONTRIBUTING.md → convex/lib.ts
- `Backend Rules` --references--> `requireUser()`  [EXTRACTED]
  CONTRIBUTING.md → convex/lib.ts
- `Server-side Ownership Checks` --semantically_similar_to--> `Authentication Guidelines (derive identity server-side)`  [INFERRED] [semantically similar]
  SECURITY.md → convex/_generated/ai/guidelines.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Cue Data Protection Measures** — security_sign_in, security_oauth_redirects, security_guest_transfer_token, security_server_ownership_checks, security_share_token, security_review_author_privacy, security_tmdb_token_server_only, security_tmdb_data_validation, security_push_endpoint_allowlist, security_security_headers, security_supply_chain_policy, security_tmdb_rate_limit_share [EXTRACTED 1.00]
- **Cue Setup and Deploy Configuration** — scripts_setup_auth, contributing_tmdb_read_token, contributing_vite_convex_url, contributing_google_oauth_signin, contributing_vapid_keys, contributing_wrangler_config [EXTRACTED 1.00]
- **Cue User Features** — readme_show_search_verdict, readme_progress_tracking, readme_new_season_badges, readme_push_notifications, readme_anonymous_reviews, readme_cue_rating, readme_shared_lists, readme_wrapped, readme_installable_pwa, readme_you_may_like [EXTRACTED 1.00]
- **Plans following the motion/react m + useReducedMotion string-transform convention** — plans_002_list_row_exit, plans_003_caught_up_celebration, plans_004_list_button_icon_swap, plans_002_list_row_exit_toast_exemplar [EXTRACTED 1.00]
- **Sheet dialog animated close flow** — plans_001_sheet_dialog_exit_closesheet, plans_001_sheet_dialog_exit_dialog_out_keyframes, plans_001_sheet_dialog_exit_confirmdialog, plans_001_sheet_dialog_exit_signindialog [EXTRACTED 1.00]

## Communities (42 total, 2 thin omitted)

### Community 0 - "TMDB Fetching and Mapping"
Cohesion: 0.05
Nodes (71): components, action, lean(), regionOf(), daily, castMember, episode, latestSeason (+63 more)

### Community 1 - "Wrapped Slides, Ratings and Regions"
Cohesion: 0.08
Nodes (42): NumberTicker(), REGION_OPTIONS, RegionPicker(), useMediaQuery(), BY_GENRE, MIN_RATED, Persona, persona() (+34 more)

### Community 2 - "App Features and Guest Accounts"
Cohesion: 0.28
Nodes (9): Contributing to Cue, Development Workflow, Cue App, JustWatch, MIT License, Discover (search, verdict, where to watch), Tech Stack, Wrapped (stats and viewer persona) (+1 more)

### Community 3 - "Users, Reviews and Auth Helpers"
Cohesion: 0.18
Nodes (16): isToken(), makeToken(), requireUser(), subscribe, unsubscribe, unfollow, computeWrapped(), myLink (+8 more)

### Community 4 - "ListView.tsx"
Cohesion: 0.13
Nodes (19): ConfirmDialog(), confirm(), DeleteAccountDialog(), ACCESS, List, SharePanel(), SWITCHES, VISIBILITY (+11 more)

### Community 5 - "cn"
Cohesion: 0.20
Nodes (16): Overview(), NumberTickerProps, alias(), ALIASES, Composer(), run(), submit(), LoveMeter() (+8 more)

### Community 6 - "App Icon Generator"
Cohesion: 0.13
Nodes (18): AMBER, ARC, arc(), BG, CAP_END, CAP_START, clamp01(), deg() (+10 more)

### Community 7 - "Shared Lists Backend"
Cohesion: 0.21
Nodes (22): isLiveFollow(), liveFollows(), allOwnEntries(), bestByShow(), progressFrom(), myEntries, addShow, editable (+14 more)

### Community 8 - "Animation Plans"
Cohesion: 0.11
Nodes (16): Plan 001: Animate sheet dialogs out, ConfirmDialog component, --ease-out-soft easing token cubic-bezier(0.2,0.8,0.2,1), Search drawer .closing exit pattern (Header.tsx), SignInDialog component, Plan 002: List rows leave and return, LazyMotion strict with m components, ListView rows (src/pages/Lists.tsx) (+8 more)

### Community 9 - "Dev Dependencies"
Cohesion: 0.12
Nodes (22): devDependencies, @edge-runtime/vm@^5.0.0, jose@^5.10.0, tailwindcss@^4.3.5, @types/node@^26.6.6, @types/react@^19.3.0, @types/react-dom@^19.3.0, @types/web-push@^3.6.4 (+14 more)

### Community 10 - "Discover and Blur Effects"
Cohesion: 0.11
Nodes (23): Dropdown(), onKey(), pick(), show(), DropdownOption, BlurFade(), Progress(), run() (+15 more)

### Community 11 - "format.ts"
Cohesion: 0.09
Nodes (47): storeDetails, episodesWatched(), EpisodeCheck(), Episodes(), colors, LiquidGlass(), program(), rgba() (+39 more)

### Community 12 - "Daily Push Notifications"
Cohesion: 0.21
Nodes (10): PER_LIST, drop, due, followedEntries(), notice(), Place, RANK, subscribers (+2 more)

### Community 13 - "auth.ts"
Cohesion: 0.18
Nodes (9): auth, isAuthenticated, oauthRedirect(), signIn, signOut, store, http, @auth/core@^0.41.3 (+1 more)

### Community 14 - "Convex Core, Users and Reviews"
Cohesion: 0.13
Nodes (25): Id, env, httpAction, internalAction, internalMutation, internalQuery, mutation, query (+17 more)

### Community 15 - "List Actions, Dropdown and Toasts"
Cohesion: 0.16
Nodes (24): api, DataModel, Doc, TableNames, react, mark(), ListActions(), SharedListPicker() (+16 more)

### Community 16 - "Push Subscription Hook"
Cohesion: 0.53
Nodes (6): keyBytes(), supported(), usePush(), save(), toggle(), turnOff()

### Community 17 - "CSP, HSTS, frame-ancestors (public/_headers)"
Cohesion: 0.33
Nodes (5): index.html App Shell, Noscript Fallback, PWA Manifest and Apple Web App Meta, Installable Offline App, CSP, HSTS, frame-ancestors (public/_headers)

### Community 18 - "lists.ts"
Cohesion: 0.12
Nodes (33): cleanName(), requireOwnList(), createList(), defaultListId(), endPlace(), furthest(), latestToday(), NOT_STARTED (+25 more)

### Community 19 - "notify.test.ts"
Cohesion: 0.25
Nodes (5): convex-test@^0.0.75, vitest@^5.1.1, convex-test, vitest, tv

### Community 20 - "App Shell, Legal and Sessions"
Cohesion: 0.08
Nodes (36): react-dom@^19.3.1, react-dom, App(), Footer(), Legal, Lists, Shared, SharedLists (+28 more)

### Community 21 - "Root TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

### Community 22 - "Convex TypeScript Config"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 23 - "ListSearch.tsx"
Cohesion: 0.53
Nodes (4): Highlight(), ListSearch(), onKey(), pick()

### Community 24 - "Routing, Header and Search"
Cohesion: 0.12
Nodes (24): Header(), onSearch(), NAV, TabBar(), TABS, SearchBox(), onKey(), pick() (+16 more)

### Community 25 - "Shared List Pages"
Cohesion: 0.13
Nodes (22): motion, Account(), AccountMenu(), usePopMotion(), Icon(), IconName, ICONS, AvatarCircles() (+14 more)

### Community 26 - "dataReport.ts"
Cohesion: 0.24
Nodes (10): download(), Data, dataReportHtml(), cell(), num(), pill(), table(), day() (+2 more)

### Community 27 - "Runtime Dependencies"
Cohesion: 0.15
Nodes (13): dependencies, boring-avatars@2.0.4, convex@^1.51.0, @convex-dev/auth@0.0.100, @fontsource-variable/inter@^5.3.0, @fontsource-variable/space-grotesk@^5.3.0, motion@^14.14.0, react@^19.3.1 (+5 more)

### Community 30 - "Convex Guidelines"
Cohesion: 0.14
Nodes (10): AGENTS.md Convex AI Instructions, npx convex ai-files install, CLAUDE.md Convex AI Instructions, Knowledge Graph Lookup (graphify-out/), Convex Guidelines, Cron Guidelines, File Storage Guidelines, Pagination (paginationOptsValidator) (+2 more)

### Community 31 - "Security Policy and Accounts"
Cohesion: 0.14
Nodes (8): Anonymous Reviews, Cue Community Rating, Shared Lists, TMDB, Safe Harbor for Researchers, Security Scope, Security Policy, Private Vulnerability Reporting

### Community 32 - "Environment Setup and Deploy"
Cohesion: 0.16
Nodes (12): AUTH_ALLOW_EXPO_GO env var, Deploy (Convex + Cloudflare Workers), Environment Variables, Optional Google Sign-in (AUTH_GOOGLE_ID/SECRET), Run Cue Locally, VAPID Keys for Push Notifications, VITE_CONVEX_URL, wrangler.jsonc SPA fallback (+4 more)

### Community 34 - "Project Layout and Notifications"
Cohesion: 0.22
Nodes (6): Cue Architecture (Workers, Convex, TMDB, Web Push), New/Upcoming Season Badges, Progress Tracking (lists and episodes), Push Notifications, Daily Scheduled Jobs, Shared TMDB Cache and Rate Limit

### Community 35 - "convex.test.ts"
Cohesion: 0.25
Nodes (6): Project Layout, crons, internal, MAX_ENTRIES, MAX_LISTS, modules

### Community 37 - "Convex Server Types"
Cohesion: 0.25
Nodes (6): ActionCtx, DatabaseReader, DatabaseWriter, Env, MutationCtx, QueryCtx

### Community 39 - "Package Scripts"
Cohesion: 0.25
Nodes (8): scripts, audit, build, dev, dev:convex, preview, test, typecheck

### Community 40 - "Server-only Actions and Env"
Cohesion: 0.29
Nodes (6): TMDB_READ_TOKEN env var, Action Guidelines (use node, no ctx.db), Convex Components (aggregate, rate-limiter, workpool, agent, presence), Function Calling (runQuery/runMutation/runAction, subtransactions), Full Text and Vector Search, TypeScript and Typed Env (defineApp env)

### Community 41 - "Vite Build Tooling"
Cohesion: 0.20
Nodes (7): @tailwindcss/vite@^4.3.5, vite@^8.3.8, @vitejs/plugin-react@^6.3.0, @tailwindcss/vite, vite, @vitejs/plugin-react, swVersion

### Community 43 - "pnpm Supply Chain Settings"
Cohesion: 0.40
Nodes (4): minimumReleaseAge, onlyBuiltDependencies, overrides, ws@>=8.0.0 <8.23.0

### Community 44 - "Rate Limiter Component"
Cohesion: 0.50
Nodes (3): app, @convex-dev/rate-limiter@0.4.3, @convex-dev/rate-limiter

### Community 45 - "Cue Favicon"
Cohesion: 0.67
Nodes (4): Dark Purple-to-Black Rounded Background, Cue Favicon (64x64 SVG app icon), Cream Play Triangle Glyph, Amber-Orange Progress Arc Ring

## Knowledge Gaps
- **23 isolated node(s):** `Noscript Fallback`, `Development Workflow`, `Cron Guidelines`, `File Storage Guidelines`, `Pagination (paginationOptsValidator)` (+18 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 232 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Convex Core, Users and Reviews` to `TMDB Fetching and Mapping`, `Wrapped Slides, Ratings and Regions`, `Users, Reviews and Auth Helpers`, `ListView.tsx`, `cn`, `Shared Lists Backend`, `Dev Dependencies`, `Discover and Blur Effects`, `format.ts`, `Daily Push Notifications`, `auth.ts`, `List Actions, Dropdown and Toasts`, `lists.ts`, `App Shell, Legal and Sessions`, `Routing, Header and Search`, `Shared List Pages`, `dataReport.ts`, `Runtime Dependencies`, `convex.test.ts`, `Convex Server Types`, `Rate Limiter Component`?**
  _High betweenness centrality (0.180) - this node is a cross-community bridge._
- **What connects `Noscript Fallback`, `Development Workflow`, `Cron Guidelines` to the rest of the system?**
  _23 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `TMDB Fetching and Mapping` be split into smaller, more focused modules?**
  _Cohesion score 0.05427905427905428 - nodes in this community are weakly interconnected._
- **Why does `Project Layout` connect `convex.test.ts` to `TMDB Fetching and Mapping`, `App Features and Guest Accounts`, `Project Layout and Notifications`, `App Icon Generator`, `Convex Guidelines`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Should `Wrapped Slides, Ratings and Regions` be split into smaller, more focused modules?**
  _Cohesion score 0.07756813417190776 - nodes in this community are weakly interconnected._
- **Why does `Backend Rules` connect `Convex Core, Users and Reviews` to `TMDB Fetching and Mapping`, `App Features and Guest Accounts`, `Users, Reviews and Auth Helpers`, `lists.ts`, `Convex Guidelines`, `Security Policy and Accounts`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `ListView.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1282051282051282 - nodes in this community are weakly interconnected._