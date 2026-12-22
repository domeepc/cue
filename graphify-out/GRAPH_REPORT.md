# Graph Report - cue  (2026-12-22)

## Corpus Check
- 248 files · ~75,960 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .webmanifest 1, .jsonc 1)

## Summary
- 788 nodes · 2216 edges · 48 communities (46 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 36 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- TMDB Fetching and Mapping
- Wrapped Slides and Personas
- Episodes, Posters and Toasts
- Users, Reviews and Auth Helpers
- Icons, Account Menu and Sharing
- Show Progress and Formatting
- App Icon Generator
- Shared Lists Backend
- Animation Plans
- Dev Dependencies
- Discover and Blur Effects
- Regions and Streaming Providers
- Convex Core and Backend Rules
- Ratings and Review UI
- Daily Push Notifications
- Show Details and List Actions
- List Views and Routing
- Cue Overview and Architecture
- List Entries and Progress Backend
- Wrapped Stats Backend
- App Shell and Sessions
- Root TypeScript Config
- Convex TypeScript Config
- Shared List Pages
- Header and Navigation
- Shared Lists Feed
- OAuth and Redirects
- Runtime Dependencies
- Data Report Export
- Search and Suggestions
- Convex Guidelines
- Security Policy and Accounts
- Environment Setup and Deploy
- Legal Page
- Project Layout and Notifications
- Backend Test Setup
- Contributor and Code Rules
- Convex Server Types
- Front-end Entry Point
- Package Scripts
- Server-only Actions and Env
- Vite Build Tooling
- Sign-in and Guest Transfer
- pnpm Supply Chain Settings
- Rate Limiter Component
- Cue Favicon
- HTTP Endpoint Guidelines

## God Nodes (most connected - your core abstractions)
1. `cn()` - 58 edges
2. `convex` - 50 edges
3. `Icon()` - 47 edges
4. `react` - 37 edges
5. `Link()` - 32 edges
6. `api` - 30 edges
7. `errorMessage()` - 29 edges
8. `requireUser()` - 27 edges
9. `img()` - 21 edges
10. `Discover()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `AUTH_ALLOW_EXPO_GO env var` --conceptually_related_to--> `oauthRedirect()`  [INFERRED]
  CONTRIBUTING.md → convex/auth.ts
- `Backend Rules` --references--> `requireOwnList()`  [EXTRACTED]
  CONTRIBUTING.md → convex/lib.ts
- `OAuth Redirect Allowlist` --conceptually_related_to--> `oauthRedirect()`  [INFERRED]
  SECURITY.md → convex/auth.ts
- `Backend Rules` --references--> `requireUser()`  [EXTRACTED]
  CONTRIBUTING.md → convex/lib.ts
- `Server-side Ownership Checks` --semantically_similar_to--> `Authentication Guidelines (derive identity server-side)`  [INFERRED] [semantically similar]
  SECURITY.md → convex/_generated/ai/guidelines.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Plans following the motion/react m + useReducedMotion string-transform convention** — plans_002_list_row_exit, plans_003_caught_up_celebration, plans_004_list_button_icon_swap, plans_002_list_row_exit_toast_exemplar [EXTRACTED 1.00]
- **Sheet dialog animated close flow** — plans_001_sheet_dialog_exit_closesheet, plans_001_sheet_dialog_exit_dialog_out_keyframes, plans_001_sheet_dialog_exit_confirmdialog, plans_001_sheet_dialog_exit_signindialog [EXTRACTED 1.00]
- **Cue Data Protection Measures** — security_sign_in, security_oauth_redirects, security_guest_transfer_token, security_server_ownership_checks, security_share_token, security_review_author_privacy, security_tmdb_token_server_only, security_tmdb_data_validation, security_push_endpoint_allowlist, security_security_headers, security_supply_chain_policy [EXTRACTED 1.00]
- **Cue Setup and Deploy Configuration** — scripts_setup_auth, contributing_tmdb_read_token, contributing_vite_convex_url, contributing_google_oauth_signin, contributing_vapid_keys, contributing_wrangler_config [EXTRACTED 1.00]
- **Cue User Features** — readme_show_search_verdict, readme_progress_tracking, readme_new_season_badges, readme_push_notifications, readme_anonymous_reviews, readme_cue_rating, readme_shared_lists, readme_wrapped, readme_installable_pwa [EXTRACTED 1.00]

## Communities (48 total, 2 thin omitted)

### Community 0 - "TMDB Fetching and Mapping"
Cohesion: 0.06
Nodes (59): components, action, lean(), regionOf(), daily, episode, latestSeason, providerSet (+51 more)

### Community 1 - "Wrapped Slides and Personas"
Cohesion: 0.11
Nodes (30): NumberTicker(), useMediaQuery(), BY_GENRE, MIN_RATED, Persona, persona(), PersonaStats, goBack() (+22 more)

### Community 2 - "Episodes, Posters and Toasts"
Cohesion: 0.14
Nodes (19): EpisodeCheck(), Episodes(), mark(), Overview(), PosterCard(), onToggle(), RatingPill(), ScoreRing() (+11 more)

### Community 3 - "Users, Reviews and Auth Helpers"
Cohesion: 0.13
Nodes (24): makeToken(), requireShow(), requireUser(), MAX_LISTS, create, resetLink, subscribe, unsubscribe (+16 more)

### Community 4 - "Icons, Account Menu and Sharing"
Cohesion: 0.16
Nodes (15): api, motion, react, Account(), AccountMenu(), DeleteAccountDialog(), usePopMotion(), Icon() (+7 more)

### Community 5 - "Show Progress and Formatting"
Cohesion: 0.17
Nodes (19): episodesWatched(), MorphCheck(), RATING_OPTIONS, STATUSES, daysBetween(), formatDate(), img(), nextEpisode() (+11 more)

### Community 6 - "App Icon Generator"
Cohesion: 0.13
Nodes (18): AMBER, ARC, arc(), BG, CAP_END, CAP_START, clamp01(), deg() (+10 more)

### Community 7 - "Shared Lists Backend"
Cohesion: 0.20
Nodes (23): isLiveFollow(), liveFollows(), createList(), defaultListId(), progressOf(), requireRoom(), add, addShow (+15 more)

### Community 8 - "Animation Plans"
Cohesion: 0.11
Nodes (16): Plan 001: Animate sheet dialogs out, ConfirmDialog component, --ease-out-soft easing token cubic-bezier(0.2,0.8,0.2,1), Search drawer .closing exit pattern (Header.tsx), SignInDialog component, Plan 002: List rows leave and return, LazyMotion strict with m components, ListView rows (src/pages/Lists.tsx) (+8 more)

### Community 9 - "Dev Dependencies"
Cohesion: 0.12
Nodes (22): devDependencies, @edge-runtime/vm@^5.0.0, jose@^5.10.0, tailwindcss@^4.3.5, @types/node@^26.6.6, @types/react@^19.3.0, @types/react-dom@^19.3.0, @types/web-push@^3.6.4 (+14 more)

### Community 10 - "Discover and Blur Effects"
Cohesion: 0.12
Nodes (21): DropdownOption, BlurFade(), BlurFadeProps, MarginType, SlidingPill(), plural(), useEntriesByShow(), DECADES (+13 more)

### Community 11 - "Regions and Streaming Providers"
Cohesion: 0.17
Nodes (16): REGION_OPTIONS, RegionPicker(), Providers(), RetryError(), providerLink(), SEARCH, guess(), listeners (+8 more)

### Community 12 - "Convex Core and Backend Rules"
Cohesion: 0.16
Nodes (14): crons, env, httpAction, internalAction, internalMutation, mutation, query, MAX_ENTRIES (+6 more)

### Community 13 - "Ratings and Review UI"
Cohesion: 0.17
Nodes (19): alias(), ALIASES, Composer(), run(), submit(), LoveMeter(), Mine, RatingDial() (+11 more)

### Community 14 - "Daily Push Notifications"
Cohesion: 0.15
Nodes (15): internal, DataModel, Doc, Id, TableNames, internalQuery, drop, due (+7 more)

### Community 15 - "Show Details and List Actions"
Cohesion: 0.24
Nodes (17): Dropdown(), onKey(), pick(), show(), colors, LiquidGlass(), program(), rgba() (+9 more)

### Community 16 - "List Views and Routing"
Cohesion: 0.18
Nodes (15): listeners, setSearchParams(), subscribe(), useSearchParam(), Lists(), Sidebar(), submit(), ListSearch() (+7 more)

### Community 17 - "Cue Overview and Architecture"
Cohesion: 0.13
Nodes (16): index.html App Shell, Noscript Fallback, PWA Manifest and Apple Web App Meta, Anonymous Reviews, Cue Architecture (Workers, Convex, TMDB, Web Push), Cue App, Cue Community Rating, Installable Offline App (+8 more)

### Community 18 - "List Entries and Progress Backend"
Cohesion: 0.19
Nodes (17): cleanName(), requireOwnList(), ownEntriesForShow(), setProgress(), cueRating, entries, MIN_CUE_RATINGS, mine (+9 more)

### Community 19 - "Wrapped Stats Backend"
Cohesion: 0.18
Nodes (17): isToken(), allOwnEntries(), bestByShow(), endPlace(), furthest(), NOT_STARTED, Progress, PROGRESS_KEYS (+9 more)

### Community 20 - "App Shell and Sessions"
Cohesion: 0.21
Nodes (15): App(), Footer(), Legal, Lists, Shared, SharedLists, Show, useAnonymousSessions() (+7 more)

### Community 21 - "Root TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

### Community 22 - "Convex TypeScript Config"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 23 - "Shared List Pages"
Cohesion: 0.17
Nodes (11): ConfirmDialog(), confirm(), SharePanel(), posterSrcSet(), capital(), Entry, names(), SharedCard() (+3 more)

### Community 24 - "Header and Navigation"
Cohesion: 0.23
Nodes (13): Header(), onSearch(), NAV, TabBar(), TABS, SearchDrawer(), close(), seeAll() (+5 more)

### Community 25 - "Shared Lists Feed"
Cohesion: 0.22
Nodes (11): AvatarCircles(), COLORS, Person, timeAgo(), useRequireSignIn(), Card, FeedRow(), Hub (+3 more)

### Community 26 - "OAuth and Redirects"
Cohesion: 0.18
Nodes (9): auth, isAuthenticated, oauthRedirect(), signIn, signOut, store, http, @auth/core@^0.41.3 (+1 more)

### Community 27 - "Runtime Dependencies"
Cohesion: 0.15
Nodes (13): dependencies, boring-avatars@2.0.4, convex@^1.51.0, @convex-dev/auth@0.0.100, @fontsource-variable/inter@^5.3.0, @fontsource-variable/space-grotesk@^5.3.0, motion@^14.14.0, react@^19.3.1 (+5 more)

### Community 28 - "Data Report Export"
Cohesion: 0.24
Nodes (10): download(), Data, dataReportHtml(), cell(), num(), pill(), table(), day() (+2 more)

### Community 29 - "Search and Suggestions"
Cohesion: 0.24
Nodes (10): Highlight(), SearchBox(), onKey(), pick(), useSuggestions(), Args, calls, sharedBrowse() (+2 more)

### Community 30 - "Convex Guidelines"
Cohesion: 0.20
Nodes (9): AGENTS.md Convex AI Instructions, npx convex ai-files install, CLAUDE.md Convex AI Instructions, Convex Guidelines, Cron Guidelines, File Storage Guidelines, Pagination (paginationOptsValidator), Testing with convex-test and Vitest (+1 more)

### Community 31 - "Security Policy and Accounts"
Cohesion: 0.18
Nodes (9): Optional Google Sign-in (AUTH_GOOGLE_ID/SECRET), Run Cue Locally, Account and Privacy (guest migration, export, delete), Shared Lists, One-time Guest Transfer Token, Safe Harbor for Researchers, Security Scope, Security Policy (+1 more)

### Community 32 - "Environment Setup and Deploy"
Cohesion: 0.22
Nodes (7): AUTH_ALLOW_EXPO_GO env var, Deploy (Convex + Cloudflare Workers), Environment Variables, VITE_CONVEX_URL, wrangler.jsonc SPA fallback, flags, jwks

### Community 33 - "Legal Page"
Cohesion: 0.33
Nodes (9): A(), H2(), H3(), Legal(), Mail(), OPERATOR, P(), SECTIONS (+1 more)

### Community 34 - "Project Layout and Notifications"
Cohesion: 0.22
Nodes (6): Knowledge Graph Lookup (graphify-out/), Project Layout, VAPID Keys for Push Notifications, New/Upcoming Season Badges, Progress Tracking (lists and episodes), Push Notifications

### Community 35 - "Backend Test Setup"
Cohesion: 0.22
Nodes (6): status, convex-test@^0.0.75, vitest@^5.1.1, convex-test, vitest, modules

### Community 36 - "Contributor and Code Rules"
Cohesion: 0.25
Nodes (3): Contributing to Cue, Development Workflow, MIT License

### Community 37 - "Convex Server Types"
Cohesion: 0.25
Nodes (6): ActionCtx, DatabaseReader, DatabaseWriter, Env, MutationCtx, QueryCtx

### Community 38 - "Front-end Entry Point"
Cohesion: 0.29
Nodes (5): react-dom@^19.3.1, react-dom, convex, loadFeatures(), url

### Community 39 - "Package Scripts"
Cohesion: 0.25
Nodes (8): scripts, audit, build, dev, dev:convex, preview, test, typecheck

### Community 40 - "Server-only Actions and Env"
Cohesion: 0.29
Nodes (6): TMDB_READ_TOKEN env var, Action Guidelines (use node, no ctx.db), Convex Components (aggregate, rate-limiter, workpool, agent, presence), Function Calling (runQuery/runMutation/runAction, subtransactions), Full Text and Vector Search, TypeScript and Typed Env (defineApp env)

### Community 41 - "Vite Build Tooling"
Cohesion: 0.29
Nodes (6): @tailwindcss/vite@^4.3.5, vite@^8.3.8, @vitejs/plugin-react@^6.3.0, @tailwindcss/vite, vite, @vitejs/plugin-react

### Community 42 - "Sign-in and Guest Transfer"
Cohesion: 0.47
Nodes (6): GoogleLogo(), SignInDialog(), google(), handOverLists(), submit(), saveTransfer()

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
- **23 isolated node(s):** `Cron Guidelines`, `File Storage Guidelines`, `Pagination (paginationOptsValidator)`, `Noscript Fallback`, `Function Calling (runQuery/runMutation/runAction, subtransactions)` (+18 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 228 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Convex Core and Backend Rules` to `TMDB Fetching and Mapping`, `Wrapped Slides and Personas`, `Episodes, Posters and Toasts`, `Users, Reviews and Auth Helpers`, `Icons, Account Menu and Sharing`, `Show Progress and Formatting`, `Shared Lists Backend`, `Dev Dependencies`, `Discover and Blur Effects`, `Regions and Streaming Providers`, `Ratings and Review UI`, `Daily Push Notifications`, `Show Details and List Actions`, `List Views and Routing`, `List Entries and Progress Backend`, `Wrapped Stats Backend`, `App Shell and Sessions`, `Shared List Pages`, `Header and Navigation`, `Shared Lists Feed`, `OAuth and Redirects`, `Runtime Dependencies`, `Data Report Export`, `Search and Suggestions`, `Convex Server Types`, `Front-end Entry Point`, `Rate Limiter Component`?**
  _High betweenness centrality (0.209) - this node is a cross-community bridge._
- **What connects `Cron Guidelines`, `File Storage Guidelines`, `Pagination (paginationOptsValidator)` to the rest of the system?**
  _23 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `TMDB Fetching and Mapping` be split into smaller, more focused modules?**
  _Cohesion score 0.06153846153846154 - nodes in this community are weakly interconnected._
- **Why does `Project Layout` connect `Project Layout and Notifications` to `TMDB Fetching and Mapping`, `Backend Test Setup`, `Contributor and Code Rules`, `App Icon Generator`, `Convex Core and Backend Rules`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Should `Wrapped Slides and Personas` be split into smaller, more focused modules?**
  _Cohesion score 0.112375533428165 - nodes in this community are weakly interconnected._
- **Why does `Backend Rules` connect `Convex Core and Backend Rules` to `TMDB Fetching and Mapping`, `Users, Reviews and Auth Helpers`, `Contributor and Code Rules`, `Cue Overview and Architecture`, `List Entries and Progress Backend`, `Wrapped Stats Backend`, `Convex Guidelines`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Should `Episodes, Posters and Toasts` be split into smaller, more focused modules?**
  _Cohesion score 0.1402116402116402 - nodes in this community are weakly interconnected._