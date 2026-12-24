# Graph Report - cue  (2026-12-24)

## Corpus Check
- 107 files · ~81,405 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .webmanifest 1, .jsonc 1)

## Summary
- 832 nodes · 2414 edges · 43 communities (41 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 39 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `505f679b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- TMDB Fetching and Mapping
- Wrapped Slides, Ratings and Regions
- App Features and Guest Accounts
- users.ts
- ListView.tsx
- ShowProviders.tsx
- App Icon Generator
- Shared Lists Backend
- Animation Plans
- Dev Dependencies
- Discover and Blur Effects
- cn
- stats.ts
- auth.ts
- convex
- api.js
- lib.ts
- CSP, HSTS, frame-ancestors (public/_headers)
- lists.ts
- vitest
- App Shell, Legal and Sessions
- Root TypeScript Config
- Convex TypeScript Config
- Search.tsx
- Routing, Header and Search
- Shared List Pages
- dataReport.ts
- Runtime Dependencies
- hooks.ts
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
4. `react` - 39 edges
5. `errorMessage()` - 33 edges
6. `Link()` - 32 edges
7. `api` - 31 edges
8. `requireUser()` - 27 edges
9. `img()` - 23 edges
10. `Doc` - 22 edges

## Surprising Connections (you probably didn't know these)
- `AUTH_ALLOW_EXPO_GO env var` --conceptually_related_to--> `oauthRedirect()`  [INFERRED]
  CONTRIBUTING.md → convex/auth.ts
- `Backend Rules` --references--> `requireUser()`  [EXTRACTED]
  CONTRIBUTING.md → convex/lib.ts
- `Backend Rules` --references--> `requireOwnList()`  [EXTRACTED]
  CONTRIBUTING.md → convex/lib.ts
- `OAuth Redirect Allowlist` --conceptually_related_to--> `oauthRedirect()`  [INFERRED]
  SECURITY.md → convex/auth.ts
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

## Communities (43 total, 2 thin omitted)

### Community 0 - "TMDB Fetching and Mapping"
Cohesion: 0.05
Nodes (71): components, action, lean(), regionOf(), castMember, episode, latestSeason, nextAir (+63 more)

### Community 1 - "Wrapped Slides, Ratings and Regions"
Cohesion: 0.11
Nodes (31): NumberTicker(), NumberTickerProps, useMediaQuery(), BY_GENRE, MIN_RATED, Persona, persona(), PersonaStats (+23 more)

### Community 2 - "App Features and Guest Accounts"
Cohesion: 0.28
Nodes (9): Contributing to Cue, Development Workflow, Cue App, JustWatch, MIT License, Discover (search, verdict, where to watch), Tech Stack, Wrapped (stats and viewer persona) (+1 more)

### Community 3 - "users.ts"
Cohesion: 0.17
Nodes (18): makeToken(), requireUser(), furthest(), create, subscribe, unsubscribe, bump(), remove (+10 more)

### Community 4 - "ListView.tsx"
Cohesion: 0.20
Nodes (14): Icon(), SharePanel(), setSearchParams(), Lists(), Sidebar(), submit(), ListSearch(), onKey() (+6 more)

### Community 5 - "ShowProviders.tsx"
Cohesion: 0.17
Nodes (16): REGION_OPTIONS, RegionPicker(), Providers(), timeAgo(), providerLink(), SEARCH, guess(), listeners (+8 more)

### Community 6 - "App Icon Generator"
Cohesion: 0.13
Nodes (18): AMBER, ARC, arc(), BG, CAP_END, CAP_START, clamp01(), deg() (+10 more)

### Community 7 - "Shared Lists Backend"
Cohesion: 0.23
Nodes (19): isLiveFollow(), createList(), defaultListId(), progressFrom(), progressOf(), requireRoom(), add, addShow (+11 more)

### Community 8 - "Animation Plans"
Cohesion: 0.11
Nodes (16): Plan 001: Animate sheet dialogs out, ConfirmDialog component, --ease-out-soft easing token cubic-bezier(0.2,0.8,0.2,1), Search drawer .closing exit pattern (Header.tsx), SignInDialog component, Plan 002: List rows leave and return, LazyMotion strict with m components, ListView rows (src/pages/Lists.tsx) (+8 more)

### Community 9 - "Dev Dependencies"
Cohesion: 0.11
Nodes (23): devDependencies, convex-test@^0.0.75, @edge-runtime/vm@^5.0.0, jose@^5.10.0, tailwindcss@^4.3.5, @types/node@^26.6.6, @types/react@^19.3.0, @types/react-dom@^19.3.0 (+15 more)

### Community 10 - "Discover and Blur Effects"
Cohesion: 0.12
Nodes (21): DropdownOption, BlurFade(), useSuggestions(), Args, calls, sharedBrowse(), Shows, useDebounced() (+13 more)

### Community 11 - "cn"
Cohesion: 0.06
Nodes (84): storeDetails, episodesWatched(), motion, Dropdown(), onKey(), pick(), show(), usePopMotion() (+76 more)

### Community 12 - "stats.ts"
Cohesion: 0.19
Nodes (18): inBatches(), isToken(), liveFollows(), allOwnEntries(), bestByShow(), cueRating, mine, myEntries (+10 more)

### Community 13 - "auth.ts"
Cohesion: 0.18
Nodes (9): auth, isAuthenticated, oauthRedirect(), signIn, signOut, store, http, @auth/core@^0.41.3 (+1 more)

### Community 14 - "convex"
Cohesion: 0.11
Nodes (22): env, httpAction, internalAction, internalMutation, internalQuery, mutation, query, PER_LIST (+14 more)

### Community 15 - "api.js"
Cohesion: 0.19
Nodes (12): api, react, Account(), AccountMenu(), ConfirmDialog(), confirm(), DeleteAccountDialog(), ACCESS (+4 more)

### Community 16 - "lib.ts"
Cohesion: 0.24
Nodes (10): DataModel, Doc, Id, TableNames, MAX_MEMBERS, requireShow(), forShow, save (+2 more)

### Community 17 - "CSP, HSTS, frame-ancestors (public/_headers)"
Cohesion: 0.33
Nodes (5): index.html App Shell, Noscript Fallback, PWA Manifest and Apple Web App Meta, Installable Offline App, CSP, HSTS, frame-ancestors (public/_headers)

### Community 18 - "lists.ts"
Cohesion: 0.14
Nodes (25): cleanName(), requireOwnList(), endPlace(), latestToday(), NOT_STARTED, ownEntriesForShow(), Progress, PROGRESS_KEYS (+17 more)

### Community 19 - "vitest"
Cohesion: 0.29
Nodes (3): vitest@^5.1.1, vitest, page

### Community 20 - "App Shell, Legal and Sessions"
Cohesion: 0.07
Nodes (37): react-dom@^19.3.1, react-dom, App(), Footer(), Legal, Lists, Shared, SharedLists (+29 more)

### Community 21 - "Root TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

### Community 22 - "Convex TypeScript Config"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 23 - "Search.tsx"
Cohesion: 0.27
Nodes (6): Highlight(), IconName, ICONS, SearchDrawer(), close(), seeAll()

### Community 24 - "Routing, Header and Search"
Cohesion: 0.20
Nodes (15): Header(), onSearch(), NAV, TabBar(), TABS, SearchBox(), onKey(), pick() (+7 more)

### Community 25 - "Shared List Pages"
Cohesion: 0.14
Nodes (21): AvatarCircles(), COLORS, Person, plural(), Link(), capital(), Entry, names() (+13 more)

### Community 26 - "dataReport.ts"
Cohesion: 0.24
Nodes (10): download(), Data, dataReportHtml(), cell(), num(), pill(), table(), day() (+2 more)

### Community 27 - "Runtime Dependencies"
Cohesion: 0.15
Nodes (13): dependencies, boring-avatars@2.0.4, convex@^1.51.0, @convex-dev/auth@0.0.100, @fontsource-variable/inter@^5.3.0, @fontsource-variable/space-grotesk@^5.3.0, motion@^14.14.0, react@^19.3.1 (+5 more)

### Community 28 - "hooks.ts"
Cohesion: 0.39
Nodes (6): initials(), Row(), ShowExtras(), applyUpdate(), useEntriesByShow(), useRowScroll()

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
Cohesion: 0.18
Nodes (8): Project Layout, crons, internal, MAX_ENTRIES, MAX_LISTS, convex-test, modules, tv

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
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 237 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `convex` to `TMDB Fetching and Mapping`, `Wrapped Slides, Ratings and Regions`, `users.ts`, `ListView.tsx`, `ShowProviders.tsx`, `Shared Lists Backend`, `Dev Dependencies`, `Discover and Blur Effects`, `cn`, `stats.ts`, `auth.ts`, `api.js`, `lib.ts`, `lists.ts`, `App Shell, Legal and Sessions`, `Search.tsx`, `Routing, Header and Search`, `Shared List Pages`, `dataReport.ts`, `Runtime Dependencies`, `hooks.ts`, `convex.test.ts`, `Convex Server Types`, `Rate Limiter Component`?**
  _High betweenness centrality (0.172) - this node is a cross-community bridge._
- **What connects `Noscript Fallback`, `Development Workflow`, `Cron Guidelines` to the rest of the system?**
  _23 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `TMDB Fetching and Mapping` be split into smaller, more focused modules?**
  _Cohesion score 0.05427905427905428 - nodes in this community are weakly interconnected._
- **Why does `Project Layout` connect `convex.test.ts` to `TMDB Fetching and Mapping`, `App Features and Guest Accounts`, `Project Layout and Notifications`, `App Icon Generator`, `Convex Guidelines`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Wrapped Slides, Ratings and Regions` be split into smaller, more focused modules?**
  _Cohesion score 0.10512820512820513 - nodes in this community are weakly interconnected._
- **Why does `Backend Rules` connect `convex` to `TMDB Fetching and Mapping`, `App Features and Guest Accounts`, `users.ts`, `lib.ts`, `lists.ts`, `Convex Guidelines`, `Security Policy and Accounts`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `App Icon Generator` be split into smaller, more focused modules?**
  _Cohesion score 0.13405797101449277 - nodes in this community are weakly interconnected._