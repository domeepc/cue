# Graph Report - cue  (2026-12-22)

## Corpus Check
- 249 files · ~78,588 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 809 nodes · 2318 edges · 41 communities (39 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 39 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- TMDB Fetching and Mapping
- Wrapped Slides, Ratings and Regions
- App Features and Guest Accounts
- Users, Reviews and Auth Helpers
- Account Menu, Sharing and Dialogs
- List Rows and Progress Formatting
- App Icon Generator
- Shared Lists Backend
- Animation Plans
- Dev Dependencies
- Discover and Blur Effects
- Show Page, Posters and Providers
- Daily Push Notifications
- Front-end Entry Point
- Convex Core, Users and Reviews
- List Actions, Dropdown and Toasts
- Push Subscription Hook
- Cue Overview and Architecture
- List Entries and Progress Backend
- Wrapped Stats Backend
- App Shell, Legal and Sessions
- Root TypeScript Config
- Convex TypeScript Config
- Routing, Header and Search
- Shared List Pages
- Data Export and Auth Redirects
- Runtime Dependencies
- Convex Guidelines
- Security Policy and Accounts
- Environment Setup and Deploy
- Project Layout and Notifications
- List Helpers and Backend Tests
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
- `Backend Rules` --references--> `requireOwnList()`  [EXTRACTED]
  CONTRIBUTING.md → convex/lib.ts
- `AUTH_ALLOW_EXPO_GO env var` --conceptually_related_to--> `oauthRedirect()`  [INFERRED]
  CONTRIBUTING.md → convex/auth.ts
- `OAuth Redirect Allowlist` --conceptually_related_to--> `oauthRedirect()`  [INFERRED]
  SECURITY.md → convex/auth.ts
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

## Communities (41 total, 2 thin omitted)

### Community 0 - "TMDB Fetching and Mapping"
Cohesion: 0.06
Nodes (65): components, action, lean(), daily, castMember, episode, latestSeason, providerSet (+57 more)

### Community 1 - "Wrapped Slides, Ratings and Regions"
Cohesion: 0.06
Nodes (59): NumberTicker(), NumberTickerProps, alias(), ALIASES, Composer(), run(), submit(), LoveMeter() (+51 more)

### Community 2 - "App Features and Guest Accounts"
Cohesion: 0.25
Nodes (9): Optional Google Sign-in (AUTH_GOOGLE_ID/SECRET), Account and Privacy (guest migration, export, delete), Cue App, JustWatch, Discover (search, verdict, where to watch), Tech Stack, Wrapped (stats and viewer persona), You May Like (similar titles) (+1 more)

### Community 3 - "Users, Reviews and Auth Helpers"
Cohesion: 0.15
Nodes (17): makeToken(), requireUser(), create, resetLink, subscribe, unsubscribe, bump(), remove (+9 more)

### Community 4 - "Account Menu, Sharing and Dialogs"
Cohesion: 0.14
Nodes (12): api, AccountMenu(), ConfirmDialog(), confirm(), DeleteAccountDialog(), IconName, ICONS, ACCESS (+4 more)

### Community 5 - "List Rows and Progress Formatting"
Cohesion: 0.18
Nodes (18): episodesWatched(), MorphCheck(), daysBetween(), formatDate(), nextEpisode(), Releasable, ReleaseBadge, releaseBadge() (+10 more)

### Community 6 - "App Icon Generator"
Cohesion: 0.13
Nodes (18): AMBER, ARC, arc(), BG, CAP_END, CAP_START, clamp01(), deg() (+10 more)

### Community 7 - "Shared Lists Backend"
Cohesion: 0.23
Nodes (18): isLiveFollow(), requireShow(), createList(), defaultListId(), requireRoom(), add, addShow, editable (+10 more)

### Community 8 - "Animation Plans"
Cohesion: 0.11
Nodes (16): Plan 001: Animate sheet dialogs out, ConfirmDialog component, --ease-out-soft easing token cubic-bezier(0.2,0.8,0.2,1), Search drawer .closing exit pattern (Header.tsx), SignInDialog component, Plan 002: List rows leave and return, LazyMotion strict with m components, ListView rows (src/pages/Lists.tsx) (+8 more)

### Community 9 - "Dev Dependencies"
Cohesion: 0.11
Nodes (24): devDependencies, convex-test@^0.0.75, @edge-runtime/vm@^5.0.0, jose@^5.10.0, tailwindcss@^4.3.5, @types/node@^26.6.6, @types/react@^19.3.0, @types/react-dom@^19.3.0 (+16 more)

### Community 10 - "Discover and Blur Effects"
Cohesion: 0.11
Nodes (21): DropdownOption, BlurFade(), Args, calls, sharedBrowse(), Shows, useDebounced(), useRowScroll() (+13 more)

### Community 11 - "Show Page, Posters and Providers"
Cohesion: 0.23
Nodes (20): EpisodeCheck(), Episodes(), Overview(), PosterCard(), RatingPill(), ScoreRing(), DetailsSkeleton(), ShowDetails() (+12 more)

### Community 12 - "Daily Push Notifications"
Cohesion: 0.15
Nodes (13): internalQuery, PER_LIST, drop, due, followedEntries(), notice(), Place, RANK (+5 more)

### Community 13 - "Front-end Entry Point"
Cohesion: 0.28
Nodes (6): react-dom@^19.3.1, motion, react-dom, convex, loadFeatures(), url

### Community 14 - "Convex Core, Users and Reviews"
Cohesion: 0.13
Nodes (22): crons, internal, DataModel, Doc, Id, TableNames, env, httpAction (+14 more)

### Community 15 - "List Actions, Dropdown and Toasts"
Cohesion: 0.13
Nodes (25): react, Dropdown(), onKey(), pick(), show(), usePopMotion(), mark(), colors (+17 more)

### Community 16 - "Push Subscription Hook"
Cohesion: 0.53
Nodes (6): keyBytes(), supported(), usePush(), save(), toggle(), turnOff()

### Community 17 - "Cue Overview and Architecture"
Cohesion: 0.14
Nodes (11): index.html App Shell, Noscript Fallback, PWA Manifest and Apple Web App Meta, Anonymous Reviews, Cue Architecture (Workers, Convex, TMDB, Web Push), Cue Community Rating, Installable Offline App, Daily Scheduled Jobs (+3 more)

### Community 18 - "List Entries and Progress Backend"
Cohesion: 0.17
Nodes (18): cleanName(), liveFollows(), requireOwnList(), withSharedProgress(), cueRating, entries, MIN_CUE_RATINGS, mine (+10 more)

### Community 19 - "Wrapped Stats Backend"
Cohesion: 0.24
Nodes (14): isToken(), regionOf(), allOwnEntries(), bestByShow(), hub, nameOf(), view, watchState() (+6 more)

### Community 20 - "App Shell, Legal and Sessions"
Cohesion: 0.10
Nodes (31): App(), Footer(), Legal, Lists, Shared, SharedLists, Show, useAnonymousSessions() (+23 more)

### Community 21 - "Root TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

### Community 22 - "Convex TypeScript Config"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 24 - "Routing, Header and Search"
Cohesion: 0.11
Nodes (35): Account(), Header(), onSearch(), NAV, TabBar(), TABS, Highlight(), Icon() (+27 more)

### Community 25 - "Shared List Pages"
Cohesion: 0.13
Nodes (20): AvatarCircles(), COLORS, Person, timeAgo(), capital(), Entry, names(), Shared() (+12 more)

### Community 26 - "Data Export and Auth Redirects"
Cohesion: 0.09
Nodes (23): AUTH_ALLOW_EXPO_GO env var, auth, isAuthenticated, oauthRedirect(), signIn, signOut, store, http (+15 more)

### Community 27 - "Runtime Dependencies"
Cohesion: 0.13
Nodes (15): dependencies, @auth/core@^0.41.3, boring-avatars@2.0.4, convex@^1.51.0, @convex-dev/auth@0.0.100, @fontsource-variable/inter@^5.3.0, @fontsource-variable/space-grotesk@^5.3.0, motion@^14.14.0 (+7 more)

### Community 30 - "Convex Guidelines"
Cohesion: 0.16
Nodes (9): AGENTS.md Convex AI Instructions, npx convex ai-files install, CLAUDE.md Convex AI Instructions, Convex Guidelines, Cron Guidelines, File Storage Guidelines, Pagination (paginationOptsValidator), Testing with convex-test and Vitest (+1 more)

### Community 31 - "Security Policy and Accounts"
Cohesion: 0.20
Nodes (5): Shared Lists, Safe Harbor for Researchers, Security Scope, Security Policy, Private Vulnerability Reporting

### Community 32 - "Environment Setup and Deploy"
Cohesion: 0.18
Nodes (11): Contributing to Cue, Deploy (Convex + Cloudflare Workers), Development Workflow, Environment Variables, Run Cue Locally, VAPID Keys for Push Notifications, VITE_CONVEX_URL, wrangler.jsonc SPA fallback (+3 more)

### Community 34 - "Project Layout and Notifications"
Cohesion: 0.25
Nodes (5): Knowledge Graph Lookup (graphify-out/), Project Layout, New/Upcoming Season Badges, Progress Tracking (lists and episodes), Push Notifications

### Community 35 - "List Helpers and Backend Tests"
Cohesion: 0.18
Nodes (14): MAX_ENTRIES, endPlace(), furthest(), MAX_LISTS, NOT_STARTED, ownEntriesForShow(), Progress, PROGRESS_KEYS (+6 more)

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
- **23 isolated node(s):** `Noscript Fallback`, `Cron Guidelines`, `File Storage Guidelines`, `Pagination (paginationOptsValidator)`, `Testing with convex-test and Vitest` (+18 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 230 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Convex Core, Users and Reviews` to `TMDB Fetching and Mapping`, `Wrapped Slides, Ratings and Regions`, `Account Menu, Sharing and Dialogs`, `List Rows and Progress Formatting`, `Shared Lists Backend`, `Dev Dependencies`, `Discover and Blur Effects`, `Show Page, Posters and Providers`, `Daily Push Notifications`, `Front-end Entry Point`, `List Actions, Dropdown and Toasts`, `List Entries and Progress Backend`, `Wrapped Stats Backend`, `App Shell, Legal and Sessions`, `Routing, Header and Search`, `Shared List Pages`, `Data Export and Auth Redirects`, `Runtime Dependencies`, `List Helpers and Backend Tests`, `Convex Server Types`, `Rate Limiter Component`?**
  _High betweenness centrality (0.185) - this node is a cross-community bridge._
- **What connects `Noscript Fallback`, `Cron Guidelines`, `File Storage Guidelines` to the rest of the system?**
  _23 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `TMDB Fetching and Mapping` be split into smaller, more focused modules?**
  _Cohesion score 0.05868544600938967 - nodes in this community are weakly interconnected._
- **Why does `Project Layout` connect `Project Layout and Notifications` to `Environment Setup and Deploy`, `TMDB Fetching and Mapping`, `List Helpers and Backend Tests`, `App Icon Generator`, `Convex Core, Users and Reviews`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `Wrapped Slides, Ratings and Regions` be split into smaller, more focused modules?**
  _Cohesion score 0.0563165905631659 - nodes in this community are weakly interconnected._
- **Why does `Backend Rules` connect `Convex Core, Users and Reviews` to `TMDB Fetching and Mapping`, `Environment Setup and Deploy`, `List Helpers and Backend Tests`, `Users, Reviews and Auth Helpers`, `Cue Overview and Architecture`, `List Entries and Progress Backend`, `Convex Guidelines`, `Security Policy and Accounts`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `Users, Reviews and Auth Helpers` be split into smaller, more focused modules?**
  _Cohesion score 0.14705882352941177 - nodes in this community are weakly interconnected._