# Graph Report - cue  (2026-12-24)

## Corpus Check
- 254 files · ~84,566 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 860 nodes · 2521 edges · 40 communities (38 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 41 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Show Details, Ratings and Progress
- TMDB Fetching and Mapping
- Wrapped Slides and Regions
- Lists Backend
- Users, Reviews and Shared Backend Code
- Data Report and Auth Redirects
- App Shell and Sign-in
- Notifications and Backend Tests
- List View, Account and Sharing UI
- Shared Lists Backend
- Dev Dependencies
- Animation Plans
- App Icon Generator
- List Pages and Links
- Discover and Blur Effects
- Search UI and Icons
- Routing and Header
- Wrapped Stats Backend
- Project Layout and Push Notifications
- App Features and TMDB Data
- Root TypeScript Config
- Convex TypeScript Config
- Runtime Dependencies
- Convex Guidelines
- Security Policy and Architecture
- Local Setup and Secrets
- Environment Setup and Deploy
- Account and Link Tokens
- Vite Build Tooling
- Shared List Page
- Legal Page
- Contributing Rules
- Convex Server Types
- App Entry Point
- Package Scripts
- pnpm Supply Chain Settings
- Rate Limiter Component
- Cue Favicon
- HTTP Endpoint Guidelines

## God Nodes (most connected - your core abstractions)
1. `cn()` - 65 edges
2. `convex` - 51 edges
3. `Icon()` - 50 edges
4. `react` - 40 edges
5. `errorMessage()` - 33 edges
6. `Link()` - 32 edges
7. `api` - 31 edges
8. `requireUser()` - 27 edges
9. `img()` - 24 edges
10. `Doc` - 23 edges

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
- **Cue User Features** — readme_show_search_verdict, readme_progress_tracking, readme_new_season_badges, readme_push_notifications, readme_anonymous_reviews, readme_cue_rating, readme_shared_lists, readme_wrapped, readme_installable_pwa, readme_you_may_like, readme_taste_buddy, readme_public_wrapped_link [EXTRACTED 1.00]
- **Plans following the motion/react m + useReducedMotion string-transform convention** — plans_002_list_row_exit, plans_003_caught_up_celebration, plans_004_list_button_icon_swap, plans_002_list_row_exit_toast_exemplar [EXTRACTED 1.00]
- **Sheet dialog animated close flow** — plans_001_sheet_dialog_exit_closesheet, plans_001_sheet_dialog_exit_dialog_out_keyframes, plans_001_sheet_dialog_exit_confirmdialog, plans_001_sheet_dialog_exit_signindialog [EXTRACTED 1.00]

## Communities (40 total, 2 thin omitted)

### Community 0 - "Show Details, Ratings and Progress"
Cohesion: 0.05
Nodes (99): episodesWatched(), motion, confirm(), Dropdown(), onKey(), pick(), show(), EpisodeCheck() (+91 more)

### Community 1 - "TMDB Fetching and Mapping"
Cohesion: 0.05
Nodes (71): components, action, lean(), daily, castMember, episode, latestSeason, nextAir (+63 more)

### Community 2 - "Wrapped Slides and Regions"
Cohesion: 0.07
Nodes (51): REGION_OPTIONS, RegionPicker(), useMediaQuery(), BY_GENRE, MIN_RATED, Persona, persona(), PersonaStats (+43 more)

### Community 3 - "Lists Backend"
Cohesion: 0.12
Nodes (31): cleanName(), requireOwnList(), createList(), defaultListId(), endPlace(), furthest(), latestToday(), NOT_STARTED (+23 more)

### Community 4 - "Users, Reviews and Shared Backend Code"
Cohesion: 0.12
Nodes (24): Id, env, httpAction, internalAction, internalMutation, internalQuery, mutation, query (+16 more)

### Community 5 - "Data Report and Auth Redirects"
Cohesion: 0.09
Nodes (21): auth, isAuthenticated, oauthRedirect(), signIn, signOut, store, http, @auth/core@^0.41.3 (+13 more)

### Community 6 - "App Shell and Sign-in"
Cohesion: 0.12
Nodes (22): App(), Footer(), Legal, Lists, Shared, SharedLists, Show, useAnonymousSessions() (+14 more)

### Community 7 - "Notifications and Backend Tests"
Cohesion: 0.10
Nodes (20): internal, DataModel, Doc, TableNames, MAX_ENTRIES, PER_LIST, MAX_LISTS, drop (+12 more)

### Community 8 - "List View, Account and Sharing UI"
Cohesion: 0.18
Nodes (14): api, convex, react, AccountMenu(), ConfirmDialog(), DeleteAccountDialog(), usePopMotion(), ACCESS (+6 more)

### Community 9 - "Shared Lists Backend"
Cohesion: 0.20
Nodes (23): isLiveFollow(), liveFollows(), allOwnEntries(), bestByShow(), progressFrom(), requireRoom(), myEntries, addShow (+15 more)

### Community 10 - "Dev Dependencies"
Cohesion: 0.11
Nodes (23): devDependencies, convex-test@^0.0.75, @edge-runtime/vm@^5.0.0, jose@^5.10.0, tailwindcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0 (+15 more)

### Community 11 - "Animation Plans"
Cohesion: 0.11
Nodes (16): Plan 001: Animate sheet dialogs out, ConfirmDialog component, --ease-out-soft easing token cubic-bezier(0.2,0.8,0.2,1), Search drawer .closing exit pattern (Header.tsx), SignInDialog component, Plan 002: List rows leave and return, LazyMotion strict with m components, ListView rows (src/pages/Lists.tsx) (+8 more)

### Community 12 - "App Icon Generator"
Cohesion: 0.13
Nodes (18): AMBER, ARC, arc(), BG, CAP_END, CAP_START, clamp01(), deg() (+10 more)

### Community 13 - "List Pages and Links"
Cohesion: 0.20
Nodes (20): Icon(), AvatarCircles(), plural(), useTitle(), Link(), useRequireSignIn(), Followed(), FollowedList (+12 more)

### Community 14 - "Discover and Blur Effects"
Cohesion: 0.12
Nodes (19): DropdownOption, BlurFade(), Row(), useRowScroll(), setSearchParams(), ChipRow(), DECADES, Discover() (+11 more)

### Community 15 - "Search UI and Icons"
Cohesion: 0.15
Nodes (15): Highlight(), IconName, ICONS, SearchDrawer(), close(), seeAll(), useSuggestions(), Args (+7 more)

### Community 16 - "Routing and Header"
Cohesion: 0.19
Nodes (16): Account(), Header(), onSearch(), NAV, TabBar(), TABS, SearchBox(), onKey() (+8 more)

### Community 17 - "Wrapped Stats Backend"
Cohesion: 0.22
Nodes (17): inBatches(), isToken(), regionOf(), cueRating, Card, computeWrapped(), countGenres(), favourite() (+9 more)

### Community 18 - "Project Layout and Push Notifications"
Cohesion: 0.12
Nodes (9): Knowledge Graph Lookup (graphify-out/), Project Layout, VAPID Keys for Push Notifications, crons, New/Upcoming Season Badges, Progress Tracking (lists and episodes), Push Notifications, Daily Scheduled Jobs (+1 more)

### Community 19 - "App Features and TMDB Data"
Cohesion: 0.14
Nodes (15): index.html App Shell, Noscript Fallback, PWA Manifest and Apple Web App Meta, Anonymous Reviews, Cue App, Cue Community Rating, Installable Offline App, JustWatch (+7 more)

### Community 20 - "Root TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

### Community 21 - "Convex TypeScript Config"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 22 - "Runtime Dependencies"
Cohesion: 0.15
Nodes (13): dependencies, boring-avatars@2.0.4, convex@^1.52.0, @convex-dev/auth@0.0.100, @fontsource-variable/inter@^5.3.2, @fontsource-variable/space-grotesk@^5.3.1, motion@^14.14.0, react@^19.3.1 (+5 more)

### Community 23 - "Convex Guidelines"
Cohesion: 0.20
Nodes (9): AGENTS.md Convex AI Instructions, npx convex ai-files install, CLAUDE.md Convex AI Instructions, Convex Guidelines, Cron Guidelines, File Storage Guidelines, Pagination (paginationOptsValidator), Testing with convex-test and Vitest (+1 more)

### Community 24 - "Security Policy and Architecture"
Cohesion: 0.18
Nodes (8): Cue Architecture (Workers, Convex, TMDB, Web Push), Shared Lists, Shared TMDB Cache and Rate Limit, Safe Harbor for Researchers, Security Scope, CSP, HSTS, frame-ancestors (public/_headers), Security Policy, Private Vulnerability Reporting

### Community 25 - "Local Setup and Secrets"
Cohesion: 0.17
Nodes (10): Optional Google Sign-in (AUTH_GOOGLE_ID/SECRET), Run Cue Locally, TMDB_READ_TOKEN env var, Action Guidelines (use node, no ctx.db), Convex Components (aggregate, rate-limiter, workpool, agent, presence), Function Calling (runQuery/runMutation/runAction, subtransactions), Full Text and Vector Search, TypeScript and Typed Env (defineApp env) (+2 more)

### Community 26 - "Environment Setup and Deploy"
Cohesion: 0.20
Nodes (8): AUTH_ALLOW_EXPO_GO env var, Deploy (Convex + Cloudflare Workers), Environment Variables, VITE_CONVEX_URL, wrangler.jsonc SPA fallback, jose, flags, jwks

### Community 27 - "Account and Link Tokens"
Cohesion: 0.22
Nodes (10): makeToken(), requireUser(), resetLink, subscribe, unsubscribe, unfollow, share, unshare (+2 more)

### Community 28 - "Vite Build Tooling"
Cohesion: 0.20
Nodes (7): @tailwindcss/vite@^4.3.5, vite@^8.4.4, @vitejs/plugin-react@^6.3.1, @tailwindcss/vite, vite, @vitejs/plugin-react, swVersion

### Community 29 - "Shared List Page"
Cohesion: 0.24
Nodes (8): COLORS, Person, capital(), Entry, names(), View, watchedLine(), Watcher

### Community 30 - "Legal Page"
Cohesion: 0.33
Nodes (9): A(), H2(), H3(), Legal(), Mail(), OPERATOR, P(), SECTIONS (+1 more)

### Community 31 - "Contributing Rules"
Cohesion: 0.25
Nodes (3): Contributing to Cue, Development Workflow, MIT License

### Community 32 - "Convex Server Types"
Cohesion: 0.25
Nodes (6): ActionCtx, DatabaseReader, DatabaseWriter, Env, MutationCtx, QueryCtx

### Community 33 - "App Entry Point"
Cohesion: 0.29
Nodes (5): react-dom@^19.3.1, react-dom, convex, loadFeatures(), url

### Community 34 - "Package Scripts"
Cohesion: 0.25
Nodes (8): scripts, audit, build, dev, dev:convex, preview, test, typecheck

### Community 35 - "pnpm Supply Chain Settings"
Cohesion: 0.40
Nodes (4): minimumReleaseAge, onlyBuiltDependencies, overrides, ws@>=8.0.0 <8.23.0

### Community 36 - "Rate Limiter Component"
Cohesion: 0.50
Nodes (3): app, @convex-dev/rate-limiter@0.4.3, @convex-dev/rate-limiter

### Community 37 - "Cue Favicon"
Cohesion: 0.67
Nodes (4): Dark Purple-to-Black Rounded Background, Cue Favicon (64x64 SVG app icon), Cream Play Triangle Glyph, Amber-Orange Progress Arc Ring

## Knowledge Gaps
- **24 isolated node(s):** `Development Workflow`, `Cron Guidelines`, `File Storage Guidelines`, `Pagination (paginationOptsValidator)`, `Testing with convex-test and Vitest` (+19 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 243 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `List View, Account and Sharing UI` to `Show Details, Ratings and Progress`, `TMDB Fetching and Mapping`, `Wrapped Slides and Regions`, `Lists Backend`, `Users, Reviews and Shared Backend Code`, `Data Report and Auth Redirects`, `App Shell and Sign-in`, `Notifications and Backend Tests`, `Shared Lists Backend`, `Dev Dependencies`, `List Pages and Links`, `Discover and Blur Effects`, `Search UI and Icons`, `Routing and Header`, `Wrapped Stats Backend`, `Project Layout and Push Notifications`, `Runtime Dependencies`, `Shared List Page`, `Convex Server Types`, `App Entry Point`, `Rate Limiter Component`?**
  _High betweenness centrality (0.169) - this node is a cross-community bridge._
- **What connects `Development Workflow`, `Cron Guidelines`, `File Storage Guidelines` to the rest of the system?**
  _24 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Show Details, Ratings and Progress` be split into smaller, more focused modules?**
  _Cohesion score 0.053107789142407553 - nodes in this community are weakly interconnected._
- **Why does `Project Layout` connect `Project Layout and Push Notifications` to `TMDB Fetching and Mapping`, `App Icon Generator`, `Notifications and Backend Tests`, `Contributing Rules`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `TMDB Fetching and Mapping` be split into smaller, more focused modules?**
  _Cohesion score 0.054612054612054615 - nodes in this community are weakly interconnected._
- **Why does `Backend Rules` connect `Users, Reviews and Shared Backend Code` to `TMDB Fetching and Mapping`, `Lists Backend`, `App Features and TMDB Data`, `Convex Guidelines`, `Account and Link Tokens`, `Contributing Rules`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Should `Wrapped Slides and Regions` be split into smaller, more focused modules?**
  _Cohesion score 0.06912442396313365 - nodes in this community are weakly interconnected._