# Add the Menu Builder to my existing project (Supabase + public Next.js menu site + owner app)

You are a senior full-stack engineer working inside **my existing project**. Add a multi-tenant digital-menu feature: business owners create and edit their menus in **my owner app**; customers see each menu on **a public website**, themed with that owner's brand. Work in phases, plan before coding, and **stop at the end of each phase** with a short report and wait for my OK. Reply to me in Arabic (Saudi dialect). Code, identifiers and comments stay in English.

## 1. What already exists (do not rebuild it)

A working, tested kit lives in the GitHub repo `ali0606255/wazab`, branch `claude/tuna-price-update-iwo1vo`, folder `menu-kit/` (last changed in commit `892f2da`). Fetch it into a scratch directory (never inside my project) and **read these before designing anything**:

1. `menu-kit/README.md` in full (Arabic). Sections 2 (data contract), 6 (Supabase), 9 (what was and was not tested).
2. `menu-kit/supabase/migrations/20261127120000_menu_kit_menus.sql` and `menu-kit/supabase/tests/menus.test.sql`.
3. `menu-kit/src/**` and `menu-kit/examples/**`.
4. `docs/MENU-TEMPLATE.md` (the design spec, Arabic).

If you cannot access that repo, stop and tell me. I will attach it.

What the kit gives you:

- `src/`: React components (Next.js App Router) that render one business's entire menu page from a single `MenuData` JSON document plus a theme applied at request time as CSS variables, so a new business needs no rebuild. Arabic-first, RTL, search, sticky category rail, image lightbox. Its Tailwind tokens are prefixed `mk-` and scoped under `.mk-root`, so they do not collide with my styles.
- `supabase/migrations/..._menu_kit_menus.sql`: table `menus` (a private `draft` and a public `published` document per business), row level security, `get_published_menu(slug)`, `publish_menu`, `unpublish_menu`.
- `supabase/tests/menus.test.sql`: a rollback-only SQL script that proves tenant isolation.
- `src/supabase.ts`: dependency-free loader over `fetch` (Next.js data cache with a per-menu tag).
- `examples/`: a host route and layout, a data source, and `api/revalidate-menu`, which the owner app calls right after publishing.

**What has been verified so far, locally only:** the SQL on an in-memory Postgres with stand-in Supabase roles, the loader against fakes, and the Next.js 16 behaviour end to end against a Supabase-shaped test server. **It has never been run against a real Supabase project or the real PostgREST.** Treat your first real runs as the real test, and tell me about any difference from what the README claims.

## 2. Invariants: do not change these without telling me first

They are security and correctness decisions made on purpose.

1. The website uses only the **publishable / anon** key. Never a `service_role` or secret key in the website, the app, or any repo. The loader refuses them.
2. `anon` has **no access to the `menus` table**. It can only call `get_published_menu(slug)`. No endpoint may ever list businesses.
3. Owners reach only their own rows, through RLS. `publish_menu` and `unpublish_menu` stay SECURITY INVOKER.
4. `slug` and `owner_id` never change after creation, and the document's `slug` must equal the row's slug.
5. All owner-written data is untrusted. `parseMenuData` stays in the read path. Theme colours are hex only, URLs are https or site-relative, font stylesheets come from Google Fonts only.
6. An invalid published document **throws**, so Next.js keeps serving the last good page. It never becomes a 404.
7. The refresh endpoint authorises with the caller's own Supabase token (RLS decides). No shared secret.
8. Production never falls back to the sample menus.
9. The `MenuData` v1 contract (`src/types.ts`) is the interface between the app and the site. If you need a change, propose it and bump `version`.

## 3. Hard constraints

- **Next.js 16 differs from what you know.** Read the relevant guide in `node_modules/next/dist/docs/` before writing Next code. Examples: `revalidateTag(tag, { expire: 0 })` takes two arguments in this version, and `generateStaticParams` must return `[]` for runtime ISR.
- **Never touch production.** All database work goes to a **dev** Supabase project or branch. If there is no dev target, propose one and tell me the cost first (use the Supabase cost tools if available). Do not create or pay for anything without my explicit OK.
- **Ask before:** applying any SQL to any project, creating, pausing or deleting projects or branches, changing Auth settings, creating Storage buckets, installing global tools, deploying, pushing to the main branch, or anything destructive. Read-only inspection (list tables, advisors, logs) is fine.
- Never print or commit secrets, `.env` files or tokens. Environment variables go in the host's secret store. Commit only `.env.example`.
- Work on a branch named `feature/menu-builder`. Small, reviewable commits. No pull request unless I ask. Use the project's own package manager, and do not commit unrelated lockfile changes.
- Follow my project's existing conventions, lint rules and formatting. Obey any `AGENTS.md` or `CLAUDE.md` in my project.
- When something cannot be verified, say so. Do not guess.

## 4. Pitfalls already found (so you do not relearn them)

- Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` at **build time and runtime**. They decide whether `generateStaticParams` returns `[]`.
- With Tailwind v4, add `@source` for the kit folder, or its classes are never generated.
- Put `lang` and `dir` on `<html>` from the route's locale. Without it there is a 1px sideways scroll in RTL.
- A publishable key is not a JWT. It goes in the `apikey` header only. A legacy anon JWT goes in `apikey` and `Authorization`.
- A `fetch` that carries an `AbortSignal` opts out of Next.js request memoization. Wrap the loader with React `cache()` so metadata and page share one lookup.
- Never combine `cache: 'no-store'` with `next.revalidate` on the same request.
- `AbortSignal.timeout()` timers are unref'd. In a test with a fake fetch, keep the process alive or Node exits silently before the timeout fires.
- Tenant-supplied image URLs use a plain `<img>`, not `next/image`.

## 5. Phases

### Phase 0: Discover (read-only), then plan

- Inspect my project: the stack of the owner app and of the public website (same repo or not), how the app talks to Supabase and signs users in, the package manager, CI, hosting, how env vars and secrets are handled.
- Inspect the Supabase schema read-only. Candidates I know of are the projects `spot` and `wakeel`. **Ask me which one the owner app signs in against. Do not assume.** Check for name collisions with `menus` and the five functions. Check how business owners are represented (only `auth.users`, or also a business or profile table) and whether `menus.owner_id -> auth.users` fits or should reference something existing. Propose, do not apply.
- The kit needs **Next.js 16 (App Router) and Tailwind v4** for the public site. If my site is not that, propose a new Next.js project and ask me. Do not port the kit.
- Output a short Arabic report, a concrete plan per phase for MY stack, the risks, and the open questions. **Stop and wait for my OK.**

### Phase 1: Database (dev only)

- Put the migration where my project keeps migrations. Change names only if there are collisions, and show me the exact diff against the kit's file.
- After my OK, apply it to the DEV target only. Run `menus.test.sql` and show me the output. Run the security advisor. The security advisor may warn that `anon` can execute the SECURITY DEFINER function `get_published_menu`. That is intentional. Investigate and report anything else.
- Add a seed script for two demo businesses with test users, DEV only.
- Done when: every check prints `ok`, the final line is `ALL MENU KIT DATABASE TESTS PASSED`, and no rows are left behind.

### Phase 2: Public website

- Vendor the kit (`src/` and `styles/`) into the site. Wire the CSS (`@import` plus `@source`). Copy and adapt `examples/app/[tenant]/[locale]`, `examples/source.ts` and `examples/app/api/revalidate-menu`, and fix the relative imports. Provide `.env.example`.
- Test against a **production build**, not dev. Prove each of these with a test or a recorded command:
  - A published business renders from Supabase. The second visit is a cache HIT and sends no request to Supabase. Metadata and page share one lookup.
  - An unknown slug, an unsupported language and a malformed slug all return 404. Malformed slugs never reach Supabase. The sample businesses are never served.
  - Refresh endpoint: no token gives 401. A malformed, expired or forged token gives 403. Another owner's token gives 403. A nonexistent slug gives 403. An invalid slug or non-JSON body gives 400. An oversized body gives 413. The owner's own token gives 200, and the new menu is live immediately, long before the cache lifetime. Rejected calls leave the cache untouched.
  - A publish the site cannot render returns 422 with the reason, and the last good page stays live. The background refresh after the cache lifetime also keeps the last good page, and so does a Supabase outage.
  - Unpublish plus refresh gives 404 at once. Republishing brings the page back.
  - A production build without the env vars fails loudly.
  - Lint, typecheck and format pass. At 360px there is no sideways scroll, and both Arabic RTL and English LTR look right.

### Phase 3: Owner app

Implement in MY app's stack and follow its conventions. A TypeScript app can use `supabase-js`. A native app can use REST or the Supabase SDK for its language. The Swift sketch in the README is unverified. Flows:

- **Create a menu:** the owner picks a slug. A 409 means it is taken.
- **Brand and theme editor:** four colours (ground, surface, ink, accent), a radius preset, fonts from a curated list, logo and pattern. **Block publishing when contrast is below 4.5:1**, using the same formula as `checkThemeContrast` in `src/theme.ts`. Add golden-value tests so the app and the kit agree.
- **Menu content:** categories and items with Arabic and English text (at least one language), price, calories, badges, an availability toggle, drag-to-reorder (array order is display order), per-business feature switches, and brand info (name, tagline, address, hours, phone, Instagram, maps).
- **Network calls** exactly as in README section 6-3: create, PATCH the draft with optimistic concurrency on `updated_at`, `rpc/publish_menu`, `rpc/unpublish_menu`, then `POST /api/revalidate-menu` with the owner's own access token. Show a 422's `detail` to the owner. Show an "unpublished changes" badge when `updated_at > published_at`.
- **Validation parity:** port the rules in `src/parse.ts` to the app so it never publishes what the site would reject (200 categories, 500 items, 1 MB, slug 3 to 63 characters, and the rest). Use `menu-kit/examples/tenants/*.json` as valid fixtures and write the invalid cases.
- **Draft preview:** the website serves published menus only. Propose, and do not build yet, a safe way for the owner to preview a draft (for example an authenticated preview route that reads the draft with the owner's own token). Wait for my choice.
- Arabic-first RTL UI, with accessibility labels.

### Phase 4: Images (Storage)

Propose first, and ask before creating anything: a public-read bucket, owner-only write limited to a folder named after the owner's uid, webp, jpeg and png only (no SVG), at most 5 MB, no public listing. The app resizes to 1200x1200 webp before upload, as the kit expects. Test the policies the way `menus.test.sql` tests the table: owner A cannot write into B's folder, `anon` cannot list or write, and anyone can read a known public URL. The app stores `https://` URLs in the document.

### Phase 5: Harden and hand over

- Rate-limit `/api/revalidate-menu` (platform firewall or in code). Extend the reserved slugs with my routes. Propose a per-owner menu cap. Log failed refreshes and invalid publishes without secrets. Plan custom domains (middleware maps a domain to a slug). A plan only.
- Write a launch checklist and rollback steps, a short Arabic `docs/menu-builder.md` in my project, and a final report: what is verified, what is not, and what you changed in the kit and why.

## 6. How to work

- Plan before coding. One phase at a time. After each phase report: build and tests (real output, not assumptions), what changed, what you could not verify, and your next question. Then wait for my OK.
- Reuse the kit as it is. If you must change it, keep the change minimal and list it.
- Surface surprises early: a schema conflict, or a claim in the README that real Supabase contradicts.
