# Add the Menu Builder to my iOS app (Supabase backend + a new public menu website)

You are a senior iOS and full-stack engineer working inside **my existing project: an app I am about to release on the App Store, for business owners**. There is **no website yet**. Add a multi-tenant digital-menu feature. Owners do everything **in the app**: create, edit, theme, upload photos, publish, and get the QR code. Customers never need the app: they **scan the QR code at the table**, which opens the menu on a **public website** (to be created from a ready-made kit), themed with that owner's brand. Work in phases, plan before coding, and **stop at the end of each phase** with a short report and wait for my OK. Reply to me in Arabic (Saudi dialect). Code, identifiers and comments stay in English.

## 1. What already exists (do not rebuild it)

A working, tested kit lives in the GitHub repo `ali0606255/wazab`, branch `claude/tuna-price-update-iwo1vo`, folder `menu-kit/` (last changed in commit `892f2da`). Fetch it into a scratch directory (never inside my project) and **read these before designing anything**:

1. `menu-kit/README.md` in full (Arabic). Sections 2 (data contract), 6 (Supabase), 9 (what was and was not tested).
2. `menu-kit/supabase/migrations/20261127120000_menu_kit_menus.sql` and `menu-kit/supabase/tests/menus.test.sql`.
3. `menu-kit/src/**` and `menu-kit/examples/**`.
4. `docs/MENU-TEMPLATE.md` (the design spec, Arabic).

If you cannot access that repo, stop and tell me. I will attach it.

What the kit gives you:

- `src/`: React components (Next.js App Router) that render one business's entire menu page from a single `MenuData` JSON document plus a theme applied at request time as CSS variables, so a new business needs no rebuild. Arabic-first, RTL, search, sticky category rail, image lightbox. This is the **public website** part.
- `supabase/migrations/..._menu_kit_menus.sql`: table `menus` (a private `draft` and a public `published` document per business), row level security, `get_published_menu(slug)`, `publish_menu`, `unpublish_menu`.
- `supabase/tests/menus.test.sql`: a rollback-only SQL script that proves tenant isolation.
- `src/supabase.ts`: dependency-free loader over `fetch` (Next.js data cache with a per-menu tag).
- `examples/`: a host route and layout, a data source, and `api/revalidate-menu`, which the app calls right after publishing.
- `README.md` section 2 has a **Swift sketch** of the `MenuData` models. It was never compiled. Use it for the shape only.

**The kit contains no app code.** The owner screens, the Supabase sign-in and the publishing flow are yours to build, inside my app.

**What has been verified so far, locally only:** the SQL on an in-memory Postgres with stand-in Supabase roles, the loader against fakes, and the Next.js 16 behaviour end to end against a Supabase-shaped test server. **It has never been run against a real Supabase project or the real PostgREST.** Treat your first real runs as the real test, and tell me about any difference from what the README claims.

## 2. Invariants: do not change these without telling me first

They are security and correctness decisions made on purpose.

1. The website and the app use only the **publishable / anon** key. Never a `service_role` or secret key in the website, the app, or any repo. The loader refuses them.
2. `anon` has **no access to the `menus` table**. It can only call `get_published_menu(slug)`. No endpoint may ever list businesses.
3. Owners reach only their own rows, through RLS. `publish_menu` and `unpublish_menu` stay SECURITY INVOKER.
4. `slug` and `owner_id` never change after creation, and the document's `slug` must equal the row's slug.
5. All owner-written data is untrusted. `parseMenuData` stays in the website's read path. Theme colours are hex only, URLs are https or site-relative, font stylesheets come from Google Fonts only.
6. An invalid published document **throws** in the website, so Next.js keeps serving the last good page. It never becomes a 404.
7. The refresh endpoint authorises with the caller's own Supabase token (RLS decides). No shared secret.
8. Production never falls back to the sample menus.
9. The `MenuData` v1 contract (`src/types.ts`) is the interface between the app and the site. If you need a change, propose it and bump `version`.
10. The app ships only the publishable key and the signed-in user's own session. Anything that needs admin rights (for example deleting an account) runs server-side in an Edge Function that checks the caller's token. Never in the app.

## 3. Hard constraints

- **Never touch production.** All database work goes to a **dev** Supabase project or branch. If there is no dev target, propose one and tell me the cost first (use the Supabase cost tools if available). Do not create or pay for anything without my explicit OK.
- **Ask before:** applying any SQL to any project, creating, pausing or deleting projects or branches, changing Auth settings, creating Storage buckets, installing global tools, adding a third-party dependency (prefer `URLSession` and `Codable`), enabling a capability or entitlement, changing signing, uploading a build or touching App Store Connect, deploying, pushing to the main branch, or anything destructive. Read-only inspection (list tables, advisors, logs) is fine.
- Never print or commit secrets, `.env` files or tokens. Put keys and URLs in git-ignored `.xcconfig` files with a committed example copy. **Debug builds point to the DEV Supabase project. Release builds point to production.**
- Work on a branch named `feature/menu-builder`. Small, reviewable commits. No pull request unless I ask. Do not commit unrelated project-file or lockfile churn.
- Follow my project's existing conventions, lint rules and formatting. Obey any `AGENTS.md` or `CLAUDE.md` in my project.
- **Next.js 16 differs from what you know** (Phase 3). Read the relevant guide in `node_modules/next/dist/docs/` before writing Next code. Examples: `revalidateTag(tag, { expire: 0 })` takes two arguments in this version, and `generateStaticParams` must return `[]` for runtime ISR.
- When something cannot be verified, say so. Do not guess.

## 4. Pitfalls already found (so you do not relearn them)

For the app (Phase 2):

- Ids and slugs must be lowercase `[a-z0-9-]`. Swift's `UUID().uuidString` is uppercase, so lowercase it.
- Keep `updated_at` as the raw string the server sends. Parsing it to `Date` drops the microseconds and the optimistic-concurrency filter then never matches. In a query string, percent-encode the `+` of the timezone as `%2B`.
- A publishable key is not a JWT. It goes in the `apikey` header only. Owner calls add `Authorization: Bearer <the user's access token>`.
- Access tokens expire (about an hour by default). Refresh the session before calling PostgREST or the refresh endpoint.
- A SwiftUI `ColorPicker` may return Display P3 values. Convert to sRGB hex, then compute contrast on the hex that will be saved.
- iOS has no built-in WebP encoder (verify on my minimum iOS version). Resize to at most 1200x1200 and encode as JPEG. Do not add a dependency just for WebP.
- Debounce draft saves. The draft is one JSON document of up to 1 MB.

For the website (Phase 3):

- Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` at **build time and runtime**. They decide whether `generateStaticParams` returns `[]`.
- With Tailwind v4, add `@source` for the kit folder, or its classes are never generated.
- Put `lang` and `dir` on `<html>` from the route's locale. Without it there is a 1px sideways scroll in RTL.
- A `fetch` that carries an `AbortSignal` opts out of Next.js request memoization. Wrap the loader with React `cache()` so metadata and page share one lookup.
- Never combine `cache: 'no-store'` with `next.revalidate` on the same request.
- `AbortSignal.timeout()` timers are unref'd. In a test with a fake fetch, keep the process alive or Node exits silently before the timeout fires.
- Tenant-supplied image URLs use a plain `<img>`, not `next/image`.

## 5. Phases

### Phase 0: Discover (read-only), then plan

- Inspect my project: language and UI framework (I expect native Swift and SwiftUI, but verify; if it is React Native, Flutter or something else, adapt every iOS-specific line below), minimum iOS version, architecture, concurrency model, localization setup, dependency manager, existing networking and auth code, build configurations, how config and secrets are handled, tests, CI.
- Find out whether the app already talks to Supabase and how users sign in. If it does not, say so and propose the smallest sign-in that fits (email OTP or Sign in with Apple).
- Inspect the Supabase schema read-only. Candidates I know of are the projects `spot` and `wakeel`, or a new one. **Ask me which one this app uses. Do not assume.** Check for name collisions with `menus` and the five functions. Check whether the app already has a notion of a business or store, and whether `menus.owner_id -> auth.users` fits or should reference it. Propose, do not apply.
- Confirm that no website exists. **Ask me** where the new site should live (a `web/` folder in this repo is my default suggestion, or a separate repo), where it will be hosted (I may use Vercel), and on which domain. Do not decide for me.
- Output a short Arabic report, a concrete plan per phase for MY stack, the risks, and the open questions. **Stop and wait for my OK.**

### Phase 1: Database (dev only)

- Put the migration where my project keeps migrations (normally `supabase/migrations/` at the repo root). Change names only if there are collisions, and show me the exact diff against the kit's file.
- After my OK, apply it to the DEV target only. Run `menus.test.sql` and show me the output. Run the security advisor. It may warn that `anon` can execute the SECURITY DEFINER function `get_published_menu`. That is intentional. Investigate and report anything else.
- Add a seed script for two demo businesses with test users, DEV only.
- Done when: every check prints `ok`, the final line is `ALL MENU KIT DATABASE TESTS PASSED`, and no rows are left behind.

### Phase 2: Owner flows in the app

Implement in the app's own stack and conventions. If it is SwiftUI: SwiftUI with Observation, no UIKit unless unavoidable, `URLSession` and `Codable` for networking (ask before adding `supabase-swift`), Arabic-first RTL (leading and trailing, never left and right), String Catalog localization, Dynamic Type, VoiceOver labels. Flows:

- **Sign in, then "my menus", then create a menu:** the owner picks a slug. A 409 means it is taken.
- **Brand and theme editor:** four colours (ground, surface, ink, accent), a radius preset, fonts from a curated list, logo and pattern. **Block publishing when contrast is below 4.5:1**, using the same formula as `checkThemeContrast` in `src/theme.ts`. Add golden-value tests so the app and the kit agree.
- **Menu content:** categories and items with Arabic and English text (at least one language), price, calories, badges, an availability toggle, drag-to-reorder (array order is display order), per-business feature switches, and brand info (name, tagline, address, hours, phone, Instagram, maps).
- **Network calls** exactly as in README section 6-3: create, PATCH the draft with optimistic concurrency on `updated_at`, `rpc/publish_menu`, `rpc/unpublish_menu`, then `POST /api/revalidate-menu` with the owner's own access token. **The refresh call is best-effort:** publishing succeeds even if it fails (the site also refreshes by itself within its cache lifetime). Show a 422's `detail` to the owner. Show an "unpublished changes" badge when `updated_at > published_at`.
- **Validation parity:** port the rules in `src/parse.ts` to Swift so the app never publishes what the site would reject (200 categories, 500 items, 1 MB, slug 3 to 63 characters, id format, string lengths, URL rules, and the rest). Use `menu-kit/examples/tenants/*.json` as valid fixtures and write the invalid cases. Tests in Swift Testing or XCTest.
- **QR code:** the app generates the QR for the menu's short link `https://<domain>/<slug>` (no language in it, so it never changes), with CoreImage on iOS, no dependency. The owner can save it as a high-resolution image or PDF for printing, and share it. Show the link as text too.
- **Draft preview:** the website serves published menus only. Propose, and do not build yet, the options (a native SwiftUI approximation, or an authenticated preview route on the site shown in a web view). Wait for my choice.
- Done when: unit tests pass. Against DEV you can create, edit, publish and unpublish, and `get_published_menu` returns exactly what was published. A second test user cannot see or change that menu (prove it with REST calls). A short manual test script is written.

### Phase 3: Public menu website (new, separate from the app)

- Create it at the location I chose, with the official `create-next-app` (ask before running an installer). Vendor the kit (`src/` and `styles/`), wire the CSS (`@import` plus `@source`), and adapt `examples/app/[tenant]/[locale]`, `examples/source.ts` and `examples/app/api/revalidate-menu`. Fix the relative imports. Add the short link the QR code points to: `/<slug>` redirects to `/<slug>/<language>`, choosing the visitor's language from `Accept-Language` when the business offers it, otherwise the business's default language. An unknown slug is a 404, not a redirect. Provide `.env.example`. Do not deploy without my OK.
- Test against a **production build**, not dev. Prove each of these with a test or a recorded command:
  - The short link `/<slug>` redirects to the right language, and an unknown `/<slug>` is a 404.
  - A published business renders from Supabase. The second visit is a cache HIT and sends no request to Supabase. Metadata and page share one lookup.
  - An unknown slug, an unsupported language and a malformed slug all return 404. Malformed slugs never reach Supabase. The sample businesses are never served.
  - Refresh endpoint: no token gives 401. A malformed, expired or forged token gives 403. Another owner's token gives 403. A nonexistent slug gives 403. An invalid slug or non-JSON body gives 400. An oversized body gives 413. The owner's own token gives 200, and the new menu is live immediately, long before the cache lifetime. Rejected calls leave the cache untouched.
  - A publish the site cannot render returns 422 with the reason, and the last good page stays live. The background refresh after the cache lifetime also keeps the last good page, and so does a Supabase outage.
  - Unpublish plus refresh gives 404 at once. Republishing brings the page back.
  - A production build without the env vars fails loudly.
  - Lint, typecheck and format pass. At 360px there is no sideways scroll, and both Arabic RTL and English LTR look right.

### Phase 4: Images (Storage)

Propose first, and ask before creating anything: a public-read bucket, owner-only write limited to a folder named after the owner's uid, jpeg, png and webp only (no SVG), at most 5 MB, no public listing. The app resizes to at most 1200x1200 and uploads JPEG. Test the policies the way `menus.test.sql` tests the table: owner A cannot write into B's folder, `anon` cannot list or write, and anyone can read a known public URL. The app stores `https://` URLs in the document.

### Phase 5: App Store readiness and hardening

- Review the app against the App Store Review Guidelines and tell me which items apply. At least check: account creation needs an in-app way to delete the account (5.1.1(v)), and deleting the auth user already deletes their menus, but the deletion itself must run in an Edge Function (invariant 10); Sign in with Apple if I offer any other third-party login (4.8); this app publishes owner content to the public web, so check whether the user-generated-content rules (1.2) apply and, if so, propose a report link on the site; paid features (3.1.1); a demo account and review notes; privacy policy URL, App Privacy answers and the privacy manifest. Do not invent legal text. List what you need from me.
- Release configuration: the Release build uses the production Supabase project and URL, no debug screens or test accounts are reachable, HTTPS only, and a TestFlight test plan.
- Server side: rate-limit `/api/revalidate-menu` (platform firewall or in code). Extend the reserved slugs with the site's routes. Propose a per-owner menu cap. Log failed refreshes and invalid publishes without secrets. Plan custom domains (middleware maps a domain to a slug). A plan only.
- Write a launch checklist and rollback steps, a short Arabic `docs/menu-builder.md` in my project, and a final report: what is verified, what is not, and what you changed in the kit and why.

## 6. How to work

- Plan before coding. One phase at a time. After each phase report: build and tests (real output, not assumptions), what changed, what you could not verify, and your next question. Then wait for my OK.
- Reuse the kit as it is. If you must change it, keep the change minimal and list it.
- Surface surprises early: a schema conflict, or a claim in the README that real Supabase contradicts.
