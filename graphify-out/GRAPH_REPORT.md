# Graph Report - cue  (2026-12-08)

## Corpus Check
- 82 files · ~61,410 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .webmanifest 1, .jsonc 1)

## Summary
- 692 nodes · 1727 edges · 39 communities (31 shown, 8 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 24 edges (avg confidence: 0.81)
- Token cost: 169,709 input · 0 output

## Community Hubs (Navigation)
- Convex Generated API Types
- Shared UI Components
- Schema and TMDB Sync
- Persona and Region Logic
- Motion and Ratings UI
- Dialogs and Sharing
- Header and Search
- Icon Generation Script
- Animation Plans
- App Shell and Routing
- Dev Dependencies
- Account Menu and Avatars
- Root TypeScript Config
- Convex TypeScript Config
- Data Report and Tests
- Shared Page and BlurFade
- Convex Coding Guidelines
- Runtime Dependencies
- Project Docs and Setup
- Auth and HTTP Router
- Legal Page
- Convex Server Context Types
- Package Scripts
- Deploy and PWA Shell
- Convex Actions and Env
- Vite Build Config
- Product Features and Sources
- Dropdown Motion and Icons
- PR and Security Checklist
- pnpm Supply Chain Policy
- Auth Setup Script
- Favicon Design
- List Search
- Shared List Tokens
- Season Badges
- Progress Tracking
- Wrapped Stats

## God Nodes (most connected - your core abstractions)
1. `cn()` - 49 edges
2. `Icon()` - 38 edges
3. `convex` - 33 edges
4. `Link()` - 29 edges
5. `react` - 26 edges
6. `requireUser()` - 23 edges
7. `errorMessage()` - 23 edges
8. `Discover()` - 20 edges
9. `ShowDetails()` - 19 edges
10. `img()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `Server-side Ownership Checks` --semantically_similar_to--> `Authentication Guidelines (derive identity server-side)`  [INFERRED] [semantically similar]
  SECURITY.md → convex/_generated/ai/guidelines.md
- `TMDB Data Validation Before Caching` --semantically_similar_to--> `HTTP Endpoints (httpRouter/httpAction)`  [INFERRED] [semantically similar]
  SECURITY.md → convex/_generated/ai/guidelines.md
- `Cue Stack (Vite, React, TypeScript, Convex)` --references--> `Convex Guidelines`  [EXTRACTED]
  CONTRIBUTING.md → convex/_generated/ai/guidelines.md
- `Discover()` --calls--> `genreId()`  [EXTRACTED]
  src/pages/Discover.tsx → convex/tmdbMap.ts
- `title()` --calls--> `persona()`  [EXTRACTED]
  tests/persona.test.ts → src/lib/persona.ts

## Import Cycles
- 2-file cycle: `src/App.tsx -> src/components/Header.tsx -> src/App.tsx`
- 3-file cycle: `src/App.tsx -> src/pages/Discover.tsx -> src/components/PosterCard.tsx -> src/App.tsx`

## Hyperedges (group relationships)
- **Cue Data Protection Measures** — security_server_ownership_checks, security_share_token, security_tmdb_token_server_only, security_tmdb_data_validation, security_security_headers, security_supply_chain_policy [EXTRACTED 1.00]
- **Cue Setup and Deploy Configuration** — scripts_setup_auth, contributing_tmdb_read_token, contributing_vite_convex_url, contributing_google_oauth_signin, contributing_wrangler_config [EXTRACTED 1.00]
- **Cue User Features** — readme_show_search_verdict, readme_progress_tracking, readme_new_season_badges, readme_anonymous_reviews, readme_shared_lists, readme_wrapped, readme_installable_pwa [EXTRACTED 1.00]
- **Plans following the motion/react m + useReducedMotion string-transform convention** — plans_002_list_row_exit, plans_003_caught_up_celebration, plans_004_list_button_icon_swap, plans_002_list_row_exit_toast_exemplar [EXTRACTED 1.00]
- **Sheet dialog animated close flow** — plans_001_sheet_dialog_exit_closesheet, plans_001_sheet_dialog_exit_dialog_out_keyframes, plans_001_sheet_dialog_exit_confirmdialog, plans_001_sheet_dialog_exit_signindialog [EXTRACTED 1.00]

## Communities (39 total, 8 thin omitted)

### Community 0 - "Convex Generated API Types"
Cohesion: 0.05
Nodes (86): DataModel, Doc, Id, TableNames, action, env, httpAction, internalAction (+78 more)

### Community 1 - "Shared UI Components"
Cohesion: 0.06
Nodes (76): useEnsureUser(), confirm(), Dropdown(), onKey(), pick(), show(), DropdownOption, RegionPicker() (+68 more)

### Community 2 - "Schema and TMDB Sync"
Cohesion: 0.07
Nodes (53): internal, episode, latestSeason, providerSet, showType, status, browse, BROWSE_PATH (+45 more)

### Community 3 - "Persona and Region Logic"
Cohesion: 0.08
Nodes (39): REGION_OPTIONS, useMediaQuery(), BY_GENRE, MIN_RATED, Persona, persona(), PersonaStats, guess() (+31 more)

### Community 4 - "Motion and Ratings UI"
Cohesion: 0.11
Nodes (24): react-dom@^19.3.1, motion, react-dom, NumberTicker(), NumberTickerProps, alias(), ALIASES, Composer() (+16 more)

### Community 5 - "Dialogs and Sharing"
Cohesion: 0.15
Nodes (17): api, components, convex, react, ConfirmDialog(), DeleteAccountDialog(), ACCESS, List (+9 more)

### Community 6 - "Header and Search"
Cohesion: 0.14
Nodes (21): Header(), onSearch(), NAV, SearchBox(), onKey(), pick(), SearchDrawer(), close() (+13 more)

### Community 7 - "Icon Generation Script"
Cohesion: 0.13
Nodes (18): AMBER, ARC, arc(), BG, CAP_END, CAP_START, clamp01(), deg() (+10 more)

### Community 8 - "Animation Plans"
Cohesion: 0.11
Nodes (16): Plan 001: Animate sheet dialogs out, ConfirmDialog component, --ease-out-soft easing token cubic-bezier(0.2,0.8,0.2,1), Search drawer .closing exit pattern (Header.tsx), SignInDialog component, Plan 002: List rows leave and return, LazyMotion strict with m components, ListView rows (src/pages/Lists.tsx) (+8 more)

### Community 9 - "App Shell and Routing"
Cohesion: 0.15
Nodes (19): App(), EnsureUserContext, Footer(), Legal, Lists, Shared, SharedLists, Show (+11 more)

### Community 10 - "Dev Dependencies"
Cohesion: 0.12
Nodes (22): devDependencies, convex-test@^0.0.75, @edge-runtime/vm@^5.0.0, jose@^5.10.0, tailwindcss@^4.3.5, @types/node@^26.6.6, @types/react@^19.3.0, @types/react-dom@^19.3.0 (+14 more)

### Community 11 - "Account Menu and Avatars"
Cohesion: 0.17
Nodes (21): useRequireSignIn(), Account(), AccountMenu(), download(), Icon(), AvatarCircles(), COLORS, Person (+13 more)

### Community 12 - "Root TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

### Community 13 - "Convex TypeScript Config"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 14 - "Data Report and Tests"
Cohesion: 0.17
Nodes (11): vitest@^5.1.1, vitest, dataReportHtml(), cell(), num(), pill(), table(), day() (+3 more)

### Community 15 - "Shared Page and BlurFade"
Cohesion: 0.20
Nodes (11): BlurFade(), BlurFadeProps, MarginType, nextEpisode(), capital(), Entry, names(), SharedCard() (+3 more)

### Community 16 - "Convex Coding Guidelines"
Cohesion: 0.22
Nodes (8): AGENTS.md Convex AI Instructions, npx convex ai-files install, CLAUDE.md Convex AI Instructions, Convex Guidelines, Cron Guidelines, File Storage Guidelines, Pagination (paginationOptsValidator), Convex Validators (convex/values)

### Community 17 - "Runtime Dependencies"
Cohesion: 0.18
Nodes (11): dependencies, boring-avatars@2.0.4, convex@^1.51.0, @convex-dev/auth@0.0.98, @fontsource-variable/inter@^5.3.0, @fontsource-variable/space-grotesk@^5.3.0, motion@^14.14.0, react@^19.3.1 (+3 more)

### Community 18 - "Project Docs and Setup"
Cohesion: 0.24
Nodes (10): Contributing to Cue, Optional Google Sign-in (AUTH_GOOGLE_ID/SECRET), Run Cue Locally, Cue Stack (Vite, React, TypeScript, Convex), VITE_CONVEX_URL, Account and Privacy (guest migration, export, delete), Cue App, MIT License (+2 more)

### Community 19 - "Auth and HTTP Router"
Cohesion: 0.22
Nodes (8): auth, isAuthenticated, signIn, signOut, store, http, @auth/core@^0.41.3, @auth/core

### Community 20 - "Legal Page"
Cohesion: 0.33
Nodes (9): A(), H2(), H3(), Legal(), Mail(), OPERATOR, P(), SECTIONS (+1 more)

### Community 21 - "Convex Server Context Types"
Cohesion: 0.25
Nodes (6): ActionCtx, DatabaseReader, DatabaseWriter, Env, MutationCtx, QueryCtx

### Community 22 - "Package Scripts"
Cohesion: 0.25
Nodes (8): scripts, audit, build, dev, dev:convex, preview, test, typecheck

### Community 23 - "Deploy and PWA Shell"
Cohesion: 0.29
Nodes (7): Deploy (Convex + Cloudflare Workers), wrangler.jsonc SPA fallback, index.html App Shell, Noscript Fallback, PWA Manifest and Apple Web App Meta, Installable Offline App, CSP, HSTS, frame-ancestors (public/_headers)

### Community 24 - "Convex Actions and Env"
Cohesion: 0.29
Nodes (6): TMDB_READ_TOKEN env var, Action Guidelines (use node, no ctx.db), Convex Components (aggregate, rate-limiter, workpool, agent, presence), Function Calling (runQuery/runMutation/runAction, subtransactions), Full Text and Vector Search, TypeScript and Typed Env (defineApp env)

### Community 25 - "Vite Build Config"
Cohesion: 0.29
Nodes (6): @tailwindcss/vite@^4.3.5, vite@^8.3.8, @vitejs/plugin-react@^6.3.0, @tailwindcss/vite, vite, @vitejs/plugin-react

### Community 26 - "Product Features and Sources"
Cohesion: 0.33
Nodes (5): HTTP Endpoints (httpRouter/httpAction), Anonymous Reviews, JustWatch, Find Something to Watch (search, verdict, streaming), TMDB

### Community 27 - "Dropdown Motion and Icons"
Cohesion: 0.33
Nodes (3): usePopMotion(), IconName, ICONS

### Community 29 - "pnpm Supply Chain Policy"
Cohesion: 0.40
Nodes (4): minimumReleaseAge, onlyBuiltDependencies, overrides, ws@>=8.0.0 <8.23.0

### Community 31 - "Favicon Design"
Cohesion: 0.67
Nodes (4): Dark Purple-to-Black Rounded Background, Cue Favicon (64x64 SVG app icon), Cream Play Triangle Glyph, Amber-Orange Progress Arc Ring

### Community 32 - "List Search"
Cohesion: 0.67
Nodes (4): Highlight(), ListSearch(), onKey(), pick()

## Knowledge Gaps
- **27 isolated node(s):** `VITE_CONVEX_URL`, `wrangler.jsonc SPA fallback`, `Progress Tracking (lists and episodes)`, `New/Upcoming Season Badges`, `Anonymous Reviews` (+22 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 224 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Dialogs and Sharing` to `Convex Generated API Types`, `Shared UI Components`, `Schema and TMDB Sync`, `Persona and Region Logic`, `Motion and Ratings UI`, `Header and Search`, `App Shell and Routing`, `Dev Dependencies`, `Account Menu and Avatars`, `Shared Page and BlurFade`, `Runtime Dependencies`, `Auth and HTTP Router`, `Convex Server Context Types`?**
  _High betweenness centrality (0.203) - this node is a cross-community bridge._
- **What connects `VITE_CONVEX_URL`, `wrangler.jsonc SPA fallback`, `Progress Tracking (lists and episodes)` to the rest of the system?**
  _27 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Convex Generated API Types` be split into smaller, more focused modules?**
  _Cohesion score 0.05343993267410057 - nodes in this community are weakly interconnected._
- **Why does `jose` connect `Dev Dependencies` to `Auth Setup Script`?**
  _High betweenness centrality (0.117) - this node is a cross-community bridge._
- **Should `Shared UI Components` be split into smaller, more focused modules?**
  _Cohesion score 0.05733397037744864 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Dialogs and Sharing` to `Shared UI Components`, `Persona and Region Logic`, `Motion and Ratings UI`, `Header and Search`, `App Shell and Routing`, `Dev Dependencies`, `Shared Page and BlurFade`, `Runtime Dependencies`, `Legal Page`, `Dropdown Motion and Icons`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Should `Schema and TMDB Sync` be split into smaller, more focused modules?**
  _Cohesion score 0.06830601092896176 - nodes in this community are weakly interconnected._