# Graph Report - cue  (2026-12-14)

## Corpus Check
- 103 files · ~73,472 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .webmanifest 1, .jsonc 1)

## Summary
- 765 nodes · 2134 edges · 45 communities (37 shown, 8 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 26 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d20c0ca9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- lists.ts
- cn
- tmdb.ts
- Ratings.tsx
- Shared.tsx
- requireUser
- ShowProgress.tsx
- make-icons.mjs
- closeSheet() helper (src/lib/dialog.ts)
- App.tsx
- devDependencies
- @convex-dev/rate-limiter
- compilerOptions
- compilerOptions
- plural
- shared.ts
- Convex Guidelines
- dependencies
- Contributing to Cue
- notify.ts
- LiquidGlass.tsx
- server.d.ts
- scripts
- Deploy (Convex + Cloudflare Workers)
- TMDB_READ_TOKEN env var
- @tailwindcss/vite
- TMDB
- Icon
- Pull Request Checklist
- pnpm-workspace.yaml
- setup-auth.mjs
- Cue Favicon (64x64 SVG app icon)
- Discover.tsx
- Shared Lists
- New/Upcoming Season Badges
- Progress Tracking (lists and episodes)
- Wrapped (stats and viewer persona)
- lib.ts
- listHelpers.ts
- usePush
- main.tsx
- convex
- Link

## God Nodes (most connected - your core abstractions)
1. `cn()` - 58 edges
2. `convex` - 50 edges
3. `Icon()` - 47 edges
4. `react` - 37 edges
5. `Link()` - 32 edges
6. `api` - 30 edges
7. `errorMessage()` - 29 edges
8. `requireUser()` - 26 edges
9. `img()` - 21 edges
10. `Discover()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `TMDB Data Validation Before Caching` --semantically_similar_to--> `HTTP Endpoints (httpRouter/httpAction)`  [INFERRED] [semantically similar]
  SECURITY.md → convex/_generated/ai/guidelines.md
- `Server-side Ownership Checks` --semantically_similar_to--> `Authentication Guidelines (derive identity server-side)`  [INFERRED] [semantically similar]
  SECURITY.md → convex/_generated/ai/guidelines.md
- `Cue Stack (Vite, React, TypeScript, Convex)` --references--> `Convex Guidelines`  [EXTRACTED]
  CONTRIBUTING.md → convex/_generated/ai/guidelines.md
- `ListView()` --calls--> `episodesWatched()`  [EXTRACTED]
  src/pages/ListView.tsx → convex/tmdbMap.ts
- `notice()` --calls--> `nextEpisode()`  [EXTRACTED]
  convex/notify.ts → src/lib/format.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Cue Data Protection Measures** — security_server_ownership_checks, security_share_token, security_tmdb_token_server_only, security_tmdb_data_validation, security_security_headers, security_supply_chain_policy [EXTRACTED 1.00]
- **Cue Setup and Deploy Configuration** — scripts_setup_auth, contributing_tmdb_read_token, contributing_vite_convex_url, contributing_google_oauth_signin, contributing_wrangler_config [EXTRACTED 1.00]
- **Cue User Features** — readme_show_search_verdict, readme_progress_tracking, readme_new_season_badges, readme_anonymous_reviews, readme_shared_lists, readme_wrapped, readme_installable_pwa [EXTRACTED 1.00]
- **Plans following the motion/react m + useReducedMotion string-transform convention** — plans_002_list_row_exit, plans_003_caught_up_celebration, plans_004_list_button_icon_swap, plans_002_list_row_exit_toast_exemplar [EXTRACTED 1.00]
- **Sheet dialog animated close flow** — plans_001_sheet_dialog_exit_closesheet, plans_001_sheet_dialog_exit_dialog_out_keyframes, plans_001_sheet_dialog_exit_confirmdialog, plans_001_sheet_dialog_exit_signindialog [EXTRACTED 1.00]

## Communities (45 total, 8 thin omitted)

### Community 0 - "lists.ts"
Cohesion: 0.18
Nodes (18): cleanName(), liveFollows(), requireOwnList(), ownEntriesForShow(), setProgress(), cueRating, entries, MIN_CUE_RATINGS (+10 more)

### Community 1 - "cn"
Cohesion: 0.15
Nodes (34): episodesWatched(), EpisodeCheck(), Episodes(), Overview(), MorphCheck(), PosterCard(), RatingPill(), ScoreRing() (+26 more)

### Community 2 - "tmdb.ts"
Cohesion: 0.06
Nodes (59): components, action, lean(), daily, episode, latestSeason, providerSet, showType (+51 more)

### Community 3 - "Ratings.tsx"
Cohesion: 0.07
Nodes (47): NumberTicker(), NumberTickerProps, alias(), ALIASES, Composer(), run(), submit(), LoveMeter() (+39 more)

### Community 4 - "Shared.tsx"
Cohesion: 0.11
Nodes (26): react, Account(), AccountMenu(), ConfirmDialog(), confirm(), DeleteAccountDialog(), usePopMotion(), AvatarCircles() (+18 more)

### Community 5 - "requireUser"
Cohesion: 0.15
Nodes (20): makeToken(), requireUser(), MAX_LISTS, create, resetLink, subscribe, unsubscribe, bump() (+12 more)

### Community 6 - "ShowProgress.tsx"
Cohesion: 0.15
Nodes (19): Dropdown(), onKey(), pick(), show(), mark(), ListActions(), SharedListPicker(), onToggle() (+11 more)

### Community 7 - "make-icons.mjs"
Cohesion: 0.13
Nodes (18): AMBER, ARC, arc(), BG, CAP_END, CAP_START, clamp01(), deg() (+10 more)

### Community 8 - "closeSheet() helper (src/lib/dialog.ts)"
Cohesion: 0.11
Nodes (16): Plan 001: Animate sheet dialogs out, ConfirmDialog component, --ease-out-soft easing token cubic-bezier(0.2,0.8,0.2,1), Search drawer .closing exit pattern (Header.tsx), SignInDialog component, Plan 002: List rows leave and return, LazyMotion strict with m components, ListView rows (src/pages/Lists.tsx) (+8 more)

### Community 9 - "App.tsx"
Cohesion: 0.10
Nodes (31): App(), Footer(), Legal, Lists, Shared, SharedLists, Show, useAnonymousSessions() (+23 more)

### Community 10 - "devDependencies"
Cohesion: 0.11
Nodes (24): devDependencies, convex-test@^0.0.75, @edge-runtime/vm@^5.0.0, jose@^5.10.0, tailwindcss@^4.3.5, @types/node@^26.6.6, @types/react@^19.3.0, @types/react-dom@^19.3.0 (+16 more)

### Community 11 - "@convex-dev/rate-limiter"
Cohesion: 0.50
Nodes (3): app, @convex-dev/rate-limiter@0.4.3, @convex-dev/rate-limiter

### Community 12 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

### Community 13 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 14 - "plural"
Cohesion: 0.09
Nodes (24): auth, isAuthenticated, oauthRedirect(), signIn, signOut, store, http, @auth/core@^0.41.3 (+16 more)

### Community 15 - "shared.ts"
Cohesion: 0.21
Nodes (22): isLiveFollow(), requireShow(), createList(), defaultListId(), progressOf(), requireRoom(), add, addShow (+14 more)

### Community 16 - "Convex Guidelines"
Cohesion: 0.22
Nodes (8): AGENTS.md Convex AI Instructions, npx convex ai-files install, CLAUDE.md Convex AI Instructions, Convex Guidelines, Cron Guidelines, File Storage Guidelines, Pagination (paginationOptsValidator), Convex Validators (convex/values)

### Community 17 - "dependencies"
Cohesion: 0.17
Nodes (12): dependencies, boring-avatars@2.0.4, convex@^1.51.0, @convex-dev/auth@0.0.98, @fontsource-variable/inter@^5.3.0, @fontsource-variable/space-grotesk@^5.3.0, react@^19.3.1, web-push@3.6.7 (+4 more)

### Community 18 - "Contributing to Cue"
Cohesion: 0.24
Nodes (10): Contributing to Cue, Optional Google Sign-in (AUTH_GOOGLE_ID/SECRET), Run Cue Locally, Cue Stack (Vite, React, TypeScript, Convex), VITE_CONVEX_URL, Account and Privacy (guest migration, export, delete), Cue App, MIT License (+2 more)

### Community 19 - "notify.ts"
Cohesion: 0.12
Nodes (20): internal, env, httpAction, internalAction, internalMutation, internalQuery, mutation, query (+12 more)

### Community 20 - "LiquidGlass.tsx"
Cohesion: 0.60
Nodes (4): colors, LiquidGlass(), program(), rgba()

### Community 21 - "server.d.ts"
Cohesion: 0.25
Nodes (6): ActionCtx, DatabaseReader, DatabaseWriter, Env, MutationCtx, QueryCtx

### Community 22 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, audit, build, dev, dev:convex, preview, test, typecheck

### Community 23 - "Deploy (Convex + Cloudflare Workers)"
Cohesion: 0.29
Nodes (7): Deploy (Convex + Cloudflare Workers), wrangler.jsonc SPA fallback, index.html App Shell, Noscript Fallback, PWA Manifest and Apple Web App Meta, Installable Offline App, CSP, HSTS, frame-ancestors (public/_headers)

### Community 24 - "TMDB_READ_TOKEN env var"
Cohesion: 0.29
Nodes (6): TMDB_READ_TOKEN env var, Action Guidelines (use node, no ctx.db), Convex Components (aggregate, rate-limiter, workpool, agent, presence), Function Calling (runQuery/runMutation/runAction, subtransactions), Full Text and Vector Search, TypeScript and Typed Env (defineApp env)

### Community 25 - "@tailwindcss/vite"
Cohesion: 0.29
Nodes (6): @tailwindcss/vite@^4.3.5, vite@^8.3.8, @vitejs/plugin-react@^6.3.0, @tailwindcss/vite, vite, @vitejs/plugin-react

### Community 26 - "TMDB"
Cohesion: 0.33
Nodes (5): HTTP Endpoints (httpRouter/httpAction), Anonymous Reviews, JustWatch, Find Something to Watch (search, verdict, streaming), TMDB

### Community 27 - "Icon"
Cohesion: 0.14
Nodes (20): Highlight(), Icon(), IconName, ICONS, SharePanel(), SlidingPill(), useEntriesByShow(), setSearchParams() (+12 more)

### Community 29 - "pnpm-workspace.yaml"
Cohesion: 0.40
Nodes (4): minimumReleaseAge, onlyBuiltDependencies, overrides, ws@>=8.0.0 <8.23.0

### Community 31 - "Cue Favicon (64x64 SVG app icon)"
Cohesion: 0.67
Nodes (4): Dark Purple-to-Black Rounded Background, Cue Favicon (64x64 SVG app icon), Cream Play Triangle Glyph, Amber-Orange Progress Arc Ring

### Community 32 - "Discover.tsx"
Cohesion: 0.09
Nodes (28): DropdownOption, REGION_OPTIONS, RegionPicker(), Args, calls, Shows, guess(), listeners (+20 more)

### Community 39 - "lib.ts"
Cohesion: 0.18
Nodes (11): DataModel, Doc, Id, TableNames, MAX_ENTRIES, MAX_MEMBERS, PER_LIST, forShow (+3 more)

### Community 40 - "listHelpers.ts"
Cohesion: 0.17
Nodes (19): isToken(), regionOf(), allOwnEntries(), bestByShow(), endPlace(), furthest(), NOT_STARTED, Progress (+11 more)

### Community 41 - "usePush"
Cohesion: 0.60
Nodes (5): keyBytes(), supported(), usePush(), save(), toggle()

### Community 43 - "main.tsx"
Cohesion: 0.18
Nodes (9): motion@^14.14.0, react-dom@^19.3.1, motion, react-dom, BlurFadeProps, MarginType, convex, loadFeatures() (+1 more)

### Community 44 - "convex"
Cohesion: 0.24
Nodes (7): crons, api, convex, ACCESS, List, SWITCHES, VISIBILITY

### Community 45 - "Link"
Cohesion: 0.16
Nodes (21): Header(), onSearch(), NAV, TabBar(), TABS, SearchBox(), onKey(), pick() (+13 more)

## Knowledge Gaps
- **27 isolated node(s):** `Cron Guidelines`, `File Storage Guidelines`, `Pagination (paginationOptsValidator)`, `VITE_CONVEX_URL`, `Account and Privacy (guest migration, export, delete)` (+22 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 234 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `convex` to `lists.ts`, `cn`, `tmdb.ts`, `Ratings.tsx`, `Shared.tsx`, `requireUser`, `ShowProgress.tsx`, `App.tsx`, `devDependencies`, `@convex-dev/rate-limiter`, `plural`, `shared.ts`, `dependencies`, `notify.ts`, `server.d.ts`, `Icon`, `Discover.tsx`, `lib.ts`, `listHelpers.ts`, `main.tsx`, `Link`?**
  _High betweenness centrality (0.214) - this node is a cross-community bridge._
- **What connects `Cron Guidelines`, `File Storage Guidelines`, `Pagination (paginationOptsValidator)` to the rest of the system?**
  _27 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.14693446088794926 - nodes in this community are weakly interconnected._
- **Why does `jose` connect `devDependencies` to `setup-auth.mjs`?**
  _High betweenness centrality (0.109) - this node is a cross-community bridge._
- **Should `tmdb.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.058384547848990345 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Shared.tsx` to `Discover.tsx`, `cn`, `Ratings.tsx`, `ShowProgress.tsx`, `App.tsx`, `devDependencies`, `main.tsx`, `convex`, `Link`, `dependencies`, `LiquidGlass.tsx`, `Icon`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **Should `Ratings.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07268170426065163 - nodes in this community are weakly interconnected._