# Graph Report - cue  (2026-12-24)

## Corpus Check
- 257 files · ~84,950 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 868 nodes · 2553 edges · 35 communities (33 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 41 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Show Details, Ratings and Progress
- TMDB Fetching and Mapping
- Wrapped Slides and Regions
- Lists Backend
- Users, Reviews and Shared Backend Code
- Regions, Providers and Data Export
- App Shell and Sign-in
- Notifications and Push Backend
- Auth and OAuth Redirects
- Shared Lists Backend
- Dev Dependencies
- Animation Plans
- App Icon Generator
- Shared UI, Navigation and Lists
- PWA Shell and Front-end Rules
- Push and Progress Features
- Wrapped Stats Backend
- Discover, Search and Data Hooks
- App Features Overview
- Root TypeScript Config
- Convex TypeScript Config
- Runtime Dependencies
- Convex Guidelines and Ownership Checks
- Security Policy and Architecture
- Local Setup and Secrets
- Contributor Setup and Deploy
- Vite Build Tooling
- Agent Instructions and Code Style
- Convex Server Types
- Package Scripts
- pnpm Supply Chain Settings
- Rate Limiter Component
- Cue Favicon
- HTTP Endpoint Guidelines

## God Nodes (most connected - your core abstractions)
1. `cn()` - 68 edges
2. `Icon()` - 52 edges
3. `convex` - 51 edges
4. `react` - 42 edges
5. `errorMessage()` - 33 edges
6. `Link()` - 32 edges
7. `api` - 31 edges
8. `requireUser()` - 27 edges
9. `img()` - 24 edges
10. `Doc` - 23 edges

## Surprising Connections (you probably didn't know these)
- `AUTH_ALLOW_EXPO_GO env var` --conceptually_related_to--> `oauthRedirect()`  [INFERRED]
  CONTRIBUTING.md → convex/auth.ts
- `Backend Rules` --references--> `requireOwnList()`  [EXTRACTED]
  CONTRIBUTING.md → convex/lib.ts
- `Backend Rules` --references--> `requireUser()`  [EXTRACTED]
  CONTRIBUTING.md → convex/lib.ts
- `Server-side Ownership Checks` --semantically_similar_to--> `Authentication Guidelines (derive identity server-side)`  [INFERRED] [semantically similar]
  SECURITY.md → convex/_generated/ai/guidelines.md
- `OAuth Redirect Allowlist` --conceptually_related_to--> `oauthRedirect()`  [INFERRED]
  SECURITY.md → convex/auth.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Cue Data Protection Measures** — security_sign_in, security_oauth_redirects, security_guest_transfer_token, security_server_ownership_checks, security_share_token, security_review_author_privacy, security_tmdb_token_server_only, security_tmdb_data_validation, security_push_endpoint_allowlist, security_security_headers, security_supply_chain_policy, security_tmdb_rate_limit_share [EXTRACTED 1.00]
- **Cue Setup and Deploy Configuration** — scripts_setup_auth, contributing_tmdb_read_token, contributing_vite_convex_url, contributing_google_oauth_signin, contributing_vapid_keys, contributing_wrangler_config [EXTRACTED 1.00]
- **Cue User Features** — readme_show_search_verdict, readme_progress_tracking, readme_new_season_badges, readme_push_notifications, readme_anonymous_reviews, readme_cue_rating, readme_shared_lists, readme_wrapped, readme_installable_pwa, readme_you_may_like, readme_taste_buddy, readme_public_wrapped_link [EXTRACTED 1.00]
- **Plans following the motion/react m + useReducedMotion string-transform convention** — plans_002_list_row_exit, plans_003_caught_up_celebration, plans_004_list_button_icon_swap, plans_002_list_row_exit_toast_exemplar [EXTRACTED 1.00]
- **Sheet dialog animated close flow** — plans_001_sheet_dialog_exit_closesheet, plans_001_sheet_dialog_exit_dialog_out_keyframes, plans_001_sheet_dialog_exit_confirmdialog, plans_001_sheet_dialog_exit_signindialog [EXTRACTED 1.00]

## Communities (35 total, 2 thin omitted)

### Community 0 - "Show Details, Ratings and Progress"
Cohesion: 0.06
Nodes (85): endPlace(), latestToday(), requireAired(), Dropdown(), onKey(), pick(), show(), EpisodeCheck() (+77 more)

### Community 1 - "TMDB Fetching and Mapping"
Cohesion: 0.06
Nodes (69): action, lean(), daily, castMember, episode, latestSeason, nextAir, providerSet (+61 more)

### Community 2 - "Wrapped Slides and Regions"
Cohesion: 0.10
Nodes (37): NumberTicker(), BY_GENRE, MIN_RATED, Persona, persona(), PersonaStats, goBack(), ellipsize() (+29 more)

### Community 3 - "Lists Backend"
Cohesion: 0.13
Nodes (31): cleanName(), requireOwnList(), requireShow(), createList(), defaultListId(), furthest(), NOT_STARTED, ownEntriesForShow() (+23 more)

### Community 4 - "Users, Reviews and Shared Backend Code"
Cohesion: 0.13
Nodes (24): Id, mutation, query, makeToken(), requireUser(), resetLink, subscribe, unsubscribe (+16 more)

### Community 5 - "Regions, Providers and Data Export"
Cohesion: 0.07
Nodes (30): vitest, download(), REGION_OPTIONS, RegionPicker(), Providers(), RetryError(), Data, dataReportHtml() (+22 more)

### Community 6 - "App Shell and Sign-in"
Cohesion: 0.07
Nodes (38): react-dom@^19.3.1, react-dom, App(), Footer(), Legal, Lists, Shared, SharedLists (+30 more)

### Community 7 - "Notifications and Push Backend"
Cohesion: 0.11
Nodes (23): env, httpAction, internalAction, internalMutation, internalQuery, MAX_ENTRIES, MAX_MEMBERS, PER_LIST (+15 more)

### Community 8 - "Auth and OAuth Redirects"
Cohesion: 0.17
Nodes (10): AUTH_ALLOW_EXPO_GO env var, auth, isAuthenticated, oauthRedirect(), signIn, signOut, store, http (+2 more)

### Community 9 - "Shared Lists Backend"
Cohesion: 0.22
Nodes (20): isLiveFollow(), liveFollows(), allOwnEntries(), bestByShow(), progressFrom(), myEntries, editable, follow (+12 more)

### Community 10 - "Dev Dependencies"
Cohesion: 0.10
Nodes (25): devDependencies, convex-test@^0.0.75, @edge-runtime/vm@^5.0.0, jose@^5.10.0, tailwindcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0 (+17 more)

### Community 11 - "Animation Plans"
Cohesion: 0.11
Nodes (16): Plan 001: Animate sheet dialogs out, ConfirmDialog component, --ease-out-soft easing token cubic-bezier(0.2,0.8,0.2,1), Search drawer .closing exit pattern (Header.tsx), SignInDialog component, Plan 002: List rows leave and return, LazyMotion strict with m components, ListView rows (src/pages/Lists.tsx) (+8 more)

### Community 12 - "App Icon Generator"
Cohesion: 0.13
Nodes (18): AMBER, ARC, arc(), BG, CAP_END, CAP_START, clamp01(), deg() (+10 more)

### Community 13 - "Shared UI, Navigation and Lists"
Cohesion: 0.06
Nodes (77): ListShow, motion, react, Account(), AccountMenu(), ConfirmDialog(), confirm(), DeleteAccountDialog() (+69 more)

### Community 14 - "PWA Shell and Front-end Rules"
Cohesion: 0.33
Nodes (5): index.html App Shell, Noscript Fallback, PWA Manifest and Apple Web App Meta, Installable Offline App, CSP, HSTS, frame-ancestors (public/_headers)

### Community 15 - "Push and Progress Features"
Cohesion: 0.40
Nodes (4): New/Upcoming Season Badges, Progress Tracking (lists and episodes), Push Notifications, Daily Scheduled Jobs

### Community 17 - "Wrapped Stats Backend"
Cohesion: 0.21
Nodes (18): inBatches(), isToken(), regionOf(), cueRating, Card, computeWrapped(), countGenres(), favourite() (+10 more)

### Community 18 - "Discover, Search and Data Hooks"
Cohesion: 0.07
Nodes (41): Knowledge Graph Lookup (graphify-out/), Project Layout, crons, api, components, internal, DataModel, Doc (+33 more)

### Community 19 - "App Features Overview"
Cohesion: 0.22
Nodes (9): Cue App, JustWatch, Public Wrapped Link (/w/<token>), Shared Lists, Discover (search, verdict, where to watch), Taste Buddy (closest anonymous match), Tech Stack, Wrapped (stats and viewer persona) (+1 more)

### Community 20 - "Root TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

### Community 21 - "Convex TypeScript Config"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 22 - "Runtime Dependencies"
Cohesion: 0.15
Nodes (13): dependencies, boring-avatars@2.0.4, convex@^1.52.0, @convex-dev/auth@0.0.100, @fontsource-variable/inter@^5.3.2, @fontsource-variable/space-grotesk@^5.3.1, motion@^14.14.0, react@^19.3.1 (+5 more)

### Community 23 - "Convex Guidelines and Ownership Checks"
Cohesion: 0.17
Nodes (6): Convex Guidelines, Cron Guidelines, File Storage Guidelines, Pagination (paginationOptsValidator), Testing with convex-test and Vitest, Convex Validators (convex/values)

### Community 24 - "Security Policy and Architecture"
Cohesion: 0.18
Nodes (9): Anonymous Reviews, Cue Architecture (Workers, Convex, TMDB, Web Push), Cue Community Rating, TMDB, Shared TMDB Cache and Rate Limit, Safe Harbor for Researchers, Security Scope, Security Policy (+1 more)

### Community 25 - "Local Setup and Secrets"
Cohesion: 0.29
Nodes (6): TMDB_READ_TOKEN env var, Action Guidelines (use node, no ctx.db), Convex Components (aggregate, rate-limiter, workpool, agent, presence), Function Calling (runQuery/runMutation/runAction, subtransactions), Full Text and Vector Search, TypeScript and Typed Env (defineApp env)

### Community 26 - "Contributor Setup and Deploy"
Cohesion: 0.15
Nodes (14): Contributing to Cue, Deploy (Convex + Cloudflare Workers), Development Workflow, Environment Variables, Optional Google Sign-in (AUTH_GOOGLE_ID/SECRET), Run Cue Locally, VAPID Keys for Push Notifications, VITE_CONVEX_URL (+6 more)

### Community 28 - "Vite Build Tooling"
Cohesion: 0.20
Nodes (7): @tailwindcss/vite@^4.3.5, vite@^8.4.4, @vitejs/plugin-react@^6.3.1, @tailwindcss/vite, vite, @vitejs/plugin-react, swVersion

### Community 31 - "Agent Instructions and Code Style"
Cohesion: 0.53
Nodes (4): AGENTS.md Convex AI Instructions, CLAUDE.md Project Instructions, Installed Convex docs (node_modules/convex/docs/), npx convex dev (local backend without an account)

### Community 32 - "Convex Server Types"
Cohesion: 0.25
Nodes (6): ActionCtx, DatabaseReader, DatabaseWriter, Env, MutationCtx, QueryCtx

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
- **24 isolated node(s):** `ConfirmDialog component`, `Search drawer .closing exit pattern (Header.tsx)`, `SignInDialog component`, `LazyMotion strict with m components`, `ListView rows (src/pages/Lists.tsx)` (+19 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 244 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Notifications and Push Backend` to `Convex Server Types`, `TMDB Fetching and Mapping`, `Show Details, Ratings and Progress`, `Lists Backend`, `Rate Limiter Component`, `Users, Reviews and Shared Backend Code`, `App Shell and Sign-in`, `Regions, Providers and Data Export`, `Auth and OAuth Redirects`, `Shared Lists Backend`, `Dev Dependencies`, `Wrapped Slides and Regions`, `Shared UI, Navigation and Lists`, `Wrapped Stats Backend`, `Discover, Search and Data Hooks`, `Runtime Dependencies`?**
  _High betweenness centrality (0.168) - this node is a cross-community bridge._
- **What connects `ConfirmDialog component`, `Search drawer .closing exit pattern (Header.tsx)`, `SignInDialog component` to the rest of the system?**
  _24 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Show Details, Ratings and Progress` be split into smaller, more focused modules?**
  _Cohesion score 0.05960007765482431 - nodes in this community are weakly interconnected._
- **Why does `Project Layout` connect `Discover, Search and Data Hooks` to `TMDB Fetching and Mapping`, `Contributor Setup and Deploy`, `App Icon Generator`, `Regions, Providers and Data Export`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Should `TMDB Fetching and Mapping` be split into smaller, more focused modules?**
  _Cohesion score 0.05649122807017544 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Shared UI, Navigation and Lists` to `Show Details, Ratings and Progress`, `Wrapped Slides and Regions`, `Regions, Providers and Data Export`, `App Shell and Sign-in`, `Dev Dependencies`, `Discover, Search and Data Hooks`, `Runtime Dependencies`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Should `Wrapped Slides and Regions` be split into smaller, more focused modules?**
  _Cohesion score 0.09758454106280193 - nodes in this community are weakly interconnected._