# Graph Report - cue  (2026-12-08)

## Corpus Check
- 83 files · ~62,738 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .webmanifest 1, .jsonc 1)

## Summary
- 712 nodes · 1812 edges · 34 communities (26 shown, 8 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 26 edges (avg confidence: 0.81)
- Token cost: 169,709 input · 0 output

## Graph Freshness
- Built from commit: `d806bbe7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Convex Generated API Types
- Shared UI Components
- Schema and TMDB Sync
- Persona and Region Logic
- package.json
- LiquidGlass.tsx
- Header.tsx
- Icon Generation Script
- Animation Plans
- App.tsx
- Dev Dependencies
- @convex-dev/rate-limiter
- Root TypeScript Config
- Convex TypeScript Config
- dataReport.ts
- Convex Coding Guidelines
- Runtime Dependencies
- Project Docs and Setup
- Convex Server Context Types
- Package Scripts
- Deploy and PWA Shell
- Convex Actions and Env
- Vite Build Config
- Product Features and Sources
- PR and Security Checklist
- pnpm Supply Chain Policy
- Auth Setup Script
- Favicon Design
- Shared List Tokens
- Season Badges
- Progress Tracking
- Wrapped Stats

## God Nodes (most connected - your core abstractions)
1. `cn()` - 49 edges
2. `Icon()` - 38 edges
3. `convex` - 35 edges
4. `Link()` - 29 edges
5. `react` - 26 edges
6. `requireUser()` - 23 edges
7. `errorMessage()` - 23 edges
8. `Discover()` - 20 edges
9. `ShowDetails()` - 19 edges
10. `img()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `TMDB Data Validation Before Caching` --semantically_similar_to--> `HTTP Endpoints (httpRouter/httpAction)`  [INFERRED] [semantically similar]
  SECURITY.md → convex/_generated/ai/guidelines.md
- `Server-side Ownership Checks` --semantically_similar_to--> `Authentication Guidelines (derive identity server-side)`  [INFERRED] [semantically similar]
  SECURITY.md → convex/_generated/ai/guidelines.md
- `Cue Stack (Vite, React, TypeScript, Convex)` --references--> `Convex Guidelines`  [EXTRACTED]
  CONTRIBUTING.md → convex/_generated/ai/guidelines.md
- `Discover()` --calls--> `genreId()`  [EXTRACTED]
  src/pages/Discover.tsx → convex/tmdbMap.ts
- `ListView()` --calls--> `episodesWatched()`  [EXTRACTED]
  src/pages/Lists.tsx → convex/tmdbMap.ts

## Import Cycles
- 2-file cycle: `src/App.tsx -> src/components/Header.tsx -> src/App.tsx`
- 3-file cycle: `src/App.tsx -> src/pages/Discover.tsx -> src/components/PosterCard.tsx -> src/App.tsx`

## Hyperedges (group relationships)
- **Cue Data Protection Measures** — security_server_ownership_checks, security_share_token, security_tmdb_token_server_only, security_tmdb_data_validation, security_security_headers, security_supply_chain_policy [EXTRACTED 1.00]
- **Cue Setup and Deploy Configuration** — scripts_setup_auth, contributing_tmdb_read_token, contributing_vite_convex_url, contributing_google_oauth_signin, contributing_wrangler_config [EXTRACTED 1.00]
- **Cue User Features** — readme_show_search_verdict, readme_progress_tracking, readme_new_season_badges, readme_anonymous_reviews, readme_shared_lists, readme_wrapped, readme_installable_pwa [EXTRACTED 1.00]
- **Plans following the motion/react m + useReducedMotion string-transform convention** — plans_002_list_row_exit, plans_003_caught_up_celebration, plans_004_list_button_icon_swap, plans_002_list_row_exit_toast_exemplar [EXTRACTED 1.00]
- **Sheet dialog animated close flow** — plans_001_sheet_dialog_exit_closesheet, plans_001_sheet_dialog_exit_dialog_out_keyframes, plans_001_sheet_dialog_exit_confirmdialog, plans_001_sheet_dialog_exit_signindialog [EXTRACTED 1.00]

## Communities (34 total, 8 thin omitted)

### Community 0 - "Convex Generated API Types"
Cohesion: 0.06
Nodes (93): DataModel, Doc, Id, TableNames, env, httpAction, internalAction, internalMutation (+85 more)

### Community 1 - "Shared UI Components"
Cohesion: 0.05
Nodes (94): episodesWatched(), motion, useEnsureUser(), confirm(), Dropdown(), onKey(), pick(), show() (+86 more)

### Community 2 - "Schema and TMDB Sync"
Cohesion: 0.07
Nodes (54): action, internalQuery, lean(), episode, latestSeason, providerSet, showType, browse (+46 more)

### Community 3 - "Persona and Region Logic"
Cohesion: 0.08
Nodes (39): useMediaQuery(), BY_GENRE, MIN_RATED, Persona, persona(), PersonaStats, guess(), listeners (+31 more)

### Community 4 - "package.json"
Cohesion: 0.20
Nodes (9): tailwindcss@^4.3.5, @types/node@^26.6.6, name, packageManager, private, type, version, tailwindcss (+1 more)

### Community 5 - "LiquidGlass.tsx"
Cohesion: 0.60
Nodes (4): colors, LiquidGlass(), program(), rgba()

### Community 6 - "Header.tsx"
Cohesion: 0.05
Nodes (66): useRequireSignIn(), ConfirmDialog(), DeleteAccountDialog(), Account(), AccountMenu(), download(), Header(), onSearch() (+58 more)

### Community 7 - "Icon Generation Script"
Cohesion: 0.13
Nodes (18): AMBER, ARC, arc(), BG, CAP_END, CAP_START, clamp01(), deg() (+10 more)

### Community 8 - "Animation Plans"
Cohesion: 0.11
Nodes (16): Plan 001: Animate sheet dialogs out, ConfirmDialog component, --ease-out-soft easing token cubic-bezier(0.2,0.8,0.2,1), Search drawer .closing exit pattern (Header.tsx), SignInDialog component, Plan 002: List rows leave and return, LazyMotion strict with m components, ListView rows (src/pages/Lists.tsx) (+8 more)

### Community 9 - "App.tsx"
Cohesion: 0.06
Nodes (42): crons, api, components, internal, status, react, App(), EnsureUserContext (+34 more)

### Community 10 - "Dev Dependencies"
Cohesion: 0.15
Nodes (13): devDependencies, convex-test@^0.0.75, @edge-runtime/vm@^5.0.0, jose@^5.10.0, @types/react@^19.3.0, @types/react-dom@^19.3.0, typescript@^5.9.3, convex-test (+5 more)

### Community 11 - "@convex-dev/rate-limiter"
Cohesion: 0.50
Nodes (3): app, @convex-dev/rate-limiter@0.4.3, @convex-dev/rate-limiter

### Community 12 - "Root TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

### Community 13 - "Convex TypeScript Config"
Cohesion: 0.12
Nodes (15): compilerOptions, allowJs, allowSyntheticDefaultImports, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+7 more)

### Community 14 - "dataReport.ts"
Cohesion: 0.09
Nodes (21): auth, isAuthenticated, oauthRedirect(), signIn, signOut, store, http, @auth/core@^0.41.3 (+13 more)

### Community 16 - "Convex Coding Guidelines"
Cohesion: 0.22
Nodes (8): AGENTS.md Convex AI Instructions, npx convex ai-files install, CLAUDE.md Convex AI Instructions, Convex Guidelines, Cron Guidelines, File Storage Guidelines, Pagination (paginationOptsValidator), Convex Validators (convex/values)

### Community 17 - "Runtime Dependencies"
Cohesion: 0.15
Nodes (13): dependencies, boring-avatars@2.0.4, convex@^1.51.0, @convex-dev/auth@0.0.98, @fontsource-variable/inter@^5.3.0, @fontsource-variable/space-grotesk@^5.3.0, motion@^14.14.0, react@^19.3.1 (+5 more)

### Community 18 - "Project Docs and Setup"
Cohesion: 0.24
Nodes (10): Contributing to Cue, Optional Google Sign-in (AUTH_GOOGLE_ID/SECRET), Run Cue Locally, Cue Stack (Vite, React, TypeScript, Convex), VITE_CONVEX_URL, Account and Privacy (guest migration, export, delete), Cue App, MIT License (+2 more)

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

### Community 29 - "pnpm Supply Chain Policy"
Cohesion: 0.40
Nodes (4): minimumReleaseAge, onlyBuiltDependencies, overrides, ws@>=8.0.0 <8.23.0

### Community 31 - "Favicon Design"
Cohesion: 0.67
Nodes (4): Dark Purple-to-Black Rounded Background, Cue Favicon (64x64 SVG app icon), Cream Play Triangle Glyph, Amber-Orange Progress Arc Ring

## Knowledge Gaps
- **27 isolated node(s):** `Cron Guidelines`, `File Storage Guidelines`, `Pagination (paginationOptsValidator)`, `VITE_CONVEX_URL`, `Account and Privacy (guest migration, export, delete)` (+22 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 229 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `convex` connect `Convex Generated API Types` to `Shared UI Components`, `Schema and TMDB Sync`, `Persona and Region Logic`, `package.json`, `Header.tsx`, `App.tsx`, `@convex-dev/rate-limiter`, `dataReport.ts`, `Runtime Dependencies`, `Convex Server Context Types`?**
  _High betweenness centrality (0.195) - this node is a cross-community bridge._
- **What connects `Cron Guidelines`, `File Storage Guidelines`, `Pagination (paginationOptsValidator)` to the rest of the system?**
  _27 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Convex Generated API Types` be split into smaller, more focused modules?**
  _Cohesion score 0.05567765567765568 - nodes in this community are weakly interconnected._
- **Why does `jose` connect `Dev Dependencies` to `package.json`, `Auth Setup Script`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **Should `Shared UI Components` be split into smaller, more focused modules?**
  _Cohesion score 0.051433251433251434 - nodes in this community are weakly interconnected._
- **Why does `react` connect `App.tsx` to `Shared UI Components`, `Persona and Region Logic`, `package.json`, `LiquidGlass.tsx`, `Header.tsx`, `Runtime Dependencies`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Should `Schema and TMDB Sync` be split into smaller, more focused modules?**
  _Cohesion score 0.06721311475409836 - nodes in this community are weakly interconnected._