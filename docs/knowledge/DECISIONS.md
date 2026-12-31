# Decision Log

Log significant architectural and implementation decisions here. Append new entries at the top (newest first).

Format:

```
### YYYY-MM-DD — Short title
- **Decision:** …
- **Rationale:** …
- **Alternatives considered:** …
- **Consequences:** …
```

---

### 2026-12-31 — Courses listing hero from course-banner
- **Decision:** `/courses` fetches `GET api/website/course-banner` with the resolved category `slug` and `categoryId`. The listing hero keeps the existing two-column layout and only shows eyebrow, title, highlight, description, and image or YouTube. CTA, stacks, and package headings are ignored. The hero is omitted when the banner is null, inactive, or the request fails; the packages toolbar then drops its hero overlap and the white section gets top padding.
- **Rationale:** The listing already scopes packages by `categoryId`. The dedicated banner GET is cacheable and matches the FE guide. The public `/courses` list banner field is not used because this page reads packages, not `api/website/courses`.
- **Alternatives considered:** Keep the static listing PNG; read `banner` from a courses list payload; fall back to static copy when the API is empty.
- **Consequences:** Until the backend deploys `course-banner`, production listings hide the hero. Test-series keeps its static listing hero.

### 2026-12-31 — Contain course-detail carousel overflow on mobile
- **Decision:** Shared `Carousel` tracks use `min-w-0 w-full max-w-full` and a composited layer so slide overflow stays inside the horizontal scroller. Course hero faculty rows use `min-w-0 max-w-full` so truncated titles can shrink below their nowrap text width.
- **Rationale:** On package detail, `#package-addons` slides sat outside the track’s containing width and expanded the mobile layout viewport. Long “Taught by” titles did the same because flex items default to `min-width: auto`.
- **Alternatives considered:** Clip `#package-addons` with `overflow-x-clip` (would hide desktop carousel arrows); rely on page-level `overflow-x: hidden`.
- **Consequences:** Other carousels inherit the same containment. Arrow buttons stay outside the track on `md+`.

### 2026-12-31 — SSR listing defaults to preferred category
- **Decision:** Public listings with a category filter resolve a missing `category` query on the server from the preference cookies. Explicit URL values, including `category=all`, win. Visitors with no cookie still see All. Courses keep their existing preferred `categoryId` default (MBA when unset). Default courses sort is Recommended and omits `sortBy`/`sortOrder` so the packages API `sortOrder` sequence is used. Category CTA/hero same-page hashes use `HashAwareLink` so a second click still scrolls when the hash is already present.
- **Rationale:** Preference is already stored in cookies for SSR. Client-only defaulting would flash All then the preferred list. The CLAT listing order bug was the FE Newest sort (`createdAt desc`), not the packages API.
- **Alternatives considered:** Redirect every listing to `?category=slug`; apply the default only in client toolbars; keep Newest as the courses default.
- **Consequences:** Clear filters / visiting the listing path returns the preferred vertical, not All. Category free-resources sections hide when that vertical has no resources.

### 2026-12-24 — Vertical promo carousels and Meta pixel phase 1
- **Decision:** Fetch all promotional-banner vertical groups in the website layout, then pick the group in the client from `/category/:slug` or the preference cookie. Rotate multiple banners on an env interval. Hide the dialog when the matching group is missing. Send `promotionalBannerId` on contact only after the BFF confirms the banner’s `websiteCategoryId` matches the enquiry. Meta `content_category` comes from the package vertical (IPMAT stays IPMAT) and is omitted when unknown. Free enrolments send `FreeCourse`, not `Purchase`. Customer matching uses profile + guest checkout fields, including state (`st`).
- **Rationale:** The public GET is now an array of groups, layout does not refetch on client navigation, and Meta was counting free enrolments and mis-tagging IPMAT as MBA. Contact 400s if the banner vertical does not match.
- **Alternatives considered:** Fetch `?slug=` per page (layout would miss client nav); show MBA banners on home with no preference; default missing category to MBA.
- **Consequences:** Home with no selected exam shows no promo. Phase 2 CAPI, ViewContent, and InitiateCheckout params stay deferred. Browser Purchase/FreeCourse already send `eventID` so a later server event can match.

### 2026-12-24 — Show student refunds on My Orders
- **Decision:** Map student-safe `refunds[]` and `payments[].refundedAmount` from existing student order reads. Treat an order as refunded when `refunds.length > 0` or any payment `status` is `REFUNDED`. Keep invoice download because the order stays `PAID`. Hide Retry delivery after a refund. Admin refund actions and enrollment refund blocks stay in the admin app.
- **Rationale:** The FE guide says My Orders is where the student reads a refund after the package leaves ACTIVE enrollments. Student payloads omit admin name and Graphy unassign fields.
- **Alternatives considered:** Change the order status chip only; wait for a dedicated student refund page.
- **Consequences:** Dashboard My Orders preview also shows Refunded. INITIATED / FAILED refunds still mark the order Refunded, with the refund status in the details block.

### 2026-12-23 — Public header desktop chrome starts at 1280px
- **Decision:** Show website desktop nav and CTAs from `xl` (1280px). Below that, use the compact header (logo, search, account, hamburger). Account/Login opens on click/tap; hover is mouse-only. Keep `.site-header` solid with no `backdrop-filter`, and paint header clusters with unlayered CSS fallbacks.
- **Rationale:** Desktop header items collide around 1024px. Tablets do not reliably open hover/`focus-within` menus. A 1280×712 Chrome viewport still fits the desktop row; 1280 at 125% zoom is a 1024 CSS viewport, which now gets the compact header instead of a colliding desktop row.
- **Alternatives considered:** Keep desktop chrome at `lg` (1024) and only shrink padding; keep hover-only Login.
- **Consequences:** Viewports 1024–1279 use the hamburger header. Compact `MobileNav` stays available until `xl`.

### 2026-12-18 — Portal public mobile nav out of sticky header
- **Decision:** Render the public hamburger menu panel with `createPortal(..., document.body)` at a high z-index; do not nest `position:fixed` under `.site-header` (`sticky` + `backdrop-filter`). Account shell keeps `overflow:hidden` only on the content column so the fixed account sidebar is not clipped on iOS.
- **Rationale:** iOS Safari treats `backdrop-filter` / sticky ancestors as containing blocks for fixed descendants, so the drawer only covered the header strip while Android still looked fine.
- **Alternatives considered:** Drop header `backdrop-filter` on mobile; raise in-header z-index only (still clipped to header box).
- **Consequences:** Menu close lives in the portaled panel (header toggle is covered while open). Account sidebar gains an explicit mobile close control.

### 2026-12-17 — Merge approved discount promocodes into Available offers
- **Decision:** When building checkout/course coupon offers, merge `GET …/discount-requests/current` `promocodes[]` into the list from `GET …/packages/:id/promocodes` (dedupe by id/code). CTA copy points students to Available offers instead of “N codes (use any one)”.
- **Rationale:** Assigned discount codes often do not appear in the package promocodes list yet, so the approved banner showed with no selectable coupons.
- **Alternatives considered:** Wait for BE only; show a separate discount-code picker (duplicates existing Available offers UI).
- **Consequences:** Offers from the discount request lack `estimatedDiscount` until BE includes them in the package promocodes payload. Apply still uses existing `promocodeId` / code cart APIs.

### 2026-12-17 — Permission-denied 403 must not clear website session
- **Decision:** Treat API/BFF bodies with message `You do not have access to this resource` as RBAC/permission failures, not session expiry. `isUnauthorizedError` / `fetchAuthed` skip logout; account BFFs only remap true auth failures to 401.
- **Rationale:** Dual-role staff (`userType: SUBADMIN` + role `student`) can login (`is_web`) and call `auth/me`, but student website routes still return 403. Clearing cookies made a valid JWT look like “Session expired”.
- **Alternatives considered:** Wait for BE only; map all 403→stay logged in (too broad — real auth 403s exist).
- **Consequences:** Dual-role users may see an empty dashboard until BE opens student routes for the student role. Real 401 / non-permission 403 still expire the session.

### 2026-12-17 — Dec 17 multi-promo / dual-role: website scope
- **Decision:** Student website keeps existing login/checkout flows unchanged for dual-role users. Discount status UI maps `promocodes[]` with fallback to `promocode`; checkout still consumes eligible listed promocodes as before. Approve multi-select and student/staff `roleIds` CRUD stay in the admin panel.
- **Rationale:** Backend still returns `promocode` (first code) and allows website login when `userType=STUDENT` or role `student` is present; FE had no `userType === STUDENT` hard block. Showing all assigned codes is the only student-facing gap from the FE checklist.
- **Alternatives considered:** Leave single-code UI only (works via backward-compat field); add website role picker (not required — portal role picker is admin-side).
- **Consequences:** Staff with `student` role can use `/login` once BE is deployed; students with multiple assigned codes see “use any one” copy and a joined code list in the detail drawer.

### 2026-12-16 — Production Socket.IO origin is `https://api.rodha.co.in`
- **Decision:** `.env.production` sets `NEXT_PUBLIC_SOCKET_BASE_URL=https://api.rodha.co.in` (API host origin, no `/rodha/` suffix). Dev keeps the Node IP. Socket path remains `/socket.io`.
- **Rationale:** Prod should dial the public API domain the same way REST uses that host (minus the `/rodha/` app prefix). HTTPS→HTTPS avoids the mixed-content same-origin polling proxy.
- **Alternatives considered:** Keep the bare IP in production (breaks TLS / cookies / CORS expectations on the live site).
- **Consequences:** Reverse proxy on `api.rodha.co.in` must forward `/socket.io` with WebSocket upgrade. GitLab/Vercel env must match `.env.production` on deploy.

### 2026-12-16 — Socket.IO unauthorized must not clear the HTTP session
- **Decision:** On Socket.IO `connect_error` with message `unauthorized`, disconnect realtime and remember the rejected JWT so we do not reconnect-spam. Do **not** call `expireSessionClient` / clear auth cookies.
- **Rationale:** Login + REST (dashboard, gate-status, me) succeed with the same cookie JWT while the Node socket host can still refuse the handshake. Treating WS auth failure as session expiry bounced students to “Session expired” immediately after a successful login.
- **Alternatives considered:** Keep logging out (incorrect); require backend to accept the JWT before shipping (still need FE guard).
- **Consequences:** Group chat live updates stay offline until the socket host accepts the token; account pages remain signed in. Backend should still align socket JWT validation with the website API.

### 2026-12-16 — Soft-block HTTP 403 must not clear the session
- **Decision:** `parseEnvelope` remaps soft-block bodies (`REGISTRATION_REQUIRED` / email / mobile verification codes) to `SOFT_BLOCK_STATUS` (423) even when the API answers HTTP 403. `isUnauthorizedError` / `fetchAuthed` also ignore those bodies so account pages open the student gate instead of “Session expired”.
- **Rationale:** Production dashboard soft-block is documented as 403 + `errors.code`. Treating every 403 as auth expiry logged students out immediately after login when registration was overdue.
- **Alternatives considered:** Change only dashboard catch; ask backend to switch soft-block to 201/423 only.
- **Consequences:** Real 401/403 without soft-block codes still expire the session. Soft-blocked students stay signed in and see the gate.

### 2026-12-15 — Session lifetime follows JWT `exp` only
- **Decision:** Auth cookie `maxAge` is derived only from access-token JWT `exp`. A readable `rodha_session_exp` cookie plus `SessionExpiryWatcher` logs the user out when that instant passes. No hardcoded 24h frontend TTL.
- **Rationale:** Backend JWT expiry is the source of truth; inventing a longer cookie life kept the UI “logged in” after the API already rejected the token.
- **Alternatives considered:** Keep 24h fallback when `exp` missing/near; poll `/api/auth/me` only.
- **Consequences:** Tokens without `exp` get `maxAge: 0` (cleared). Near-expiry tokens no longer get extended to 24h.

### 2026-12-15 — Public exam switcher writes the shared preference cookie
- **Decision:** Website `ExamSwitcher` / `MobileNav` category picks (and visiting `/category/:slug`) persist `rodha_website_category_id` via `useSelectedWebsiteCategory`, same as account. Public header highlight stays path-only. `/courses` SSR default uses the cookie when `categoryId` is absent, then MBA (or first active package category).
- **Rationale:** Students expect the public vertical pick to carry into account APIs / Graphy and the courses listing without re-selecting in account chrome.
- **Alternatives considered:** Keep path-only public switcher (2026-12-08) so browsing never overwrote account preference.
- **Consequences:** Changing exam on marketing pages updates student-scoped SSR on the next request. URL `?categoryId=` on `/courses` still wins over the cookie.

### 2026-12-09 — Canonical site origin is https://rodha.co.in (apex)
- **Decision:** `SITE_URL` reads `NEXT_PUBLIC_BASE_URL` and defaults to `https://rodha.co.in` (no `www`). Production env and SEO (canonical, OG, sitemap, robots, JSON-LD) use that apex host.
- **Rationale:** The new website will live on the main brand domain; one canonical host avoids duplicate `www` / apex indexing. Apex matches the stated production domain and existing `.env.production`.
- **Alternatives considered:** Keep hard-coded `https://www.rodha.co.in` (would fight apex env and require every link/canonical to www).
- **Consequences:** Infra must 301 `https://www.rodha.co.in/*` → `https://rodha.co.in/*`. Legacy `cat.rodha.co.in` becomes the old-site host after the swap; map old main-domain URLs with 301s where content still exists on the new site.

### 2026-12-08 — Public exam switcher is path-only; account keeps preference cookie
- **Decision:** Website `ExamSwitcher` / mobile exam list highlight from `/category/:slug` only and never call `writePreferredWebsiteCategoryIdClient`. Account header keeps `useSelectedWebsiteCategory` with MBA (`1`) cookie default for student APIs / Graphy.
- **Rationale:** Home is live again; public browsing should not overwrite the account vertical. Account still needs a stable default exam.
- **Consequences:** Visiting a category page as a guest does not change the account cookie; students change vertical only from account chrome.

### 2026-12-08 — Post-payment verify shows API fulfill errors (not generic confirm copy)
- **Decision:** After Razorpay, prefer `payments/verify` (and upgrade verify) `message` via `resolvePostPaymentFailure`. Graphy / fulfill failures (e.g. “Failed to assign products on Graphy: The course must be available for sale.”) keep the API text and add a not-auto-refunded / contact-support hint. The generic “could not confirm… check My Orders” copy is only when verify returns no usable message (network / empty body).
- **Rationale:** Money can be captured while Graphy assign fails; students must not be told the payment is merely “unconfirmed,” and retries are blocked with a support path.
- **Alternatives considered:** Always show My Orders copy; map every status code to a unique string (brittle vs backend wording).
- **Consequences:** Shared helper in `src/lib/checkout/payment-errors.ts` used by cart checkout, package upgrade, pending-upgrade resume, and My Orders retry-fulfill toasts.

### 2026-12-04 — Package add-on dependency groups (student website)
- **Decision:** Map API `dependencyGroups` onto `AddonViewModel` and share `isAddonCheckboxEnabled` / `nextAddonSelection` / `pruneInvalidAddonSelection` for cart checkout, upgrade checkout, and package-detail copy. Evaluation is left-fold of rule `op` + between-rule `join` over `selected ∪ owned`, matching the BE contract.
- **Rationale:** Illegal ticks must be blocked in UI before PATCH/checkout; unticking a prerequisite must clear dependents so we never send an invalid `addonIds` set. Package detail stays display-only but shows the formula so students understand gating before checkout.
- **Alternatives considered:** Trust BE 400 only; nest a full boolean AST (not supported by API).
- **Consequences:** Helpers live in `src/lib/api/modules/addons/dependencies.ts`. Admin Package Edit UI is out of this repo.

### 2026-12-04 — Index public doubt forums; keep study groups/channels private
- **Decision:** Treat open doubt forums and their topics as public SEO surfaces (sitemap, indexable meta, DiscussionForumPosting JSON-LD). Keep study groups, channels, and create-topic flows out of the index (`robots` disallow + `noindex`). On-site forum search (`?q=`) is `noindex,follow` with a clean canonical.
- **Rationale:** Topic threads are user-generated Q&A that can rank for long-tail exam queries. Private chat spaces and compose UIs waste crawl budget and should not appear in Google.
- **Alternatives considered:** Indexing everything under `/discussion-forum`; QAPage-only markup (Google still supports DiscussionForumPosting for general forum threads).
- **Consequences:** Sitemap build fetches forums/topics from the Groups API (soft URL cap on topics). Search Console should be pointed at the new `forum` / `forum-topics` sitemaps after deploy.

### 2026-12-03 — Forum math with KaTeX; forum HTML is always sanitized
- **Decision:** Render LaTeX in forum topics, replies and group chat with KaTeX (`renderToString`, HTML output, `trust: false`) after sanitizing with the forum allowlist.
- **Rationale:** The editor stores formulas as `\(…\)` text. KaTeX is synchronous, so server and client render the same markup (no hydration mismatch), unlike MathJax. Topic and reply HTML is student-written, so it must be sanitized before display.
- **Alternatives considered:** MathJax (async, heavier); rendering math before sanitizing (the sanitizer would strip KaTeX markup).
- **Consequences:** `katex` dependency; inline `$…# Decision Log

Log significant architectural and implementation decisions here. Append new entries at the top (newest first).

Format:

```
### YYYY-MM-DD — Short title
- **Decision:** …
- **Rationale:** …
- **Alternatives considered:** …
- **Consequences:** …
```
 is not treated as math (conflicts with prices).

### 2026-11-30 — Discussion module sends `x-source: web`; rails come from the API
- **Decision:** All `api/app/groups*` calls send `x-source: web` (overrides the site-wide `website`). The forum right rail uses the API `latest_topics` / `trending_topics` instead of per-group topic queries. UI labels: Forum (doubt forums), Groups (`group_chat`), Channels; routes unchanged.
- **Rationale:** The API returns the rail arrays only for `x-source: web`; rail ranking belongs to the backend. Keeping URLs avoids breaking indexed forum links.
- **Consequences:** Rail topics carry only `groupId`; forums not on the page are fetched by id (max 10). `loadGroupRail` was removed.

---

### 2026-11-30 — Study groups and channels return to the website (logged in)
- **Decision:** `group_chat` and `broadcast_channel` are back as `/discussion-forum/study-groups` and `/discussion-forum/channels`, opened by numeric id, for logged-in users only, in the light forum theme. This reverses the "discussion-only" scope of 2026-11-17. Image / video buttons follow `canSendImage` / `canSendVideo` from `GET api/app/groups/:ref`. Type and size are checked in the browser and in the BFF; the API has the final say (403 → toast). Forum BFF routes map an API 403 to 422 so `fetchAuthed` does not end the session.
- **Rationale:** Product request. Group chats may have no `seoSlug`, so ids are used. Permission errors are not session errors.
- **Alternatives considered:** Nesting under a forum slug as before (`/[slug]/groups/[id]`), rejected because groups don't belong to a forum. Uploading from the browser straight to the API, rejected because the token would live in client JS (`/api/realtime/token` is the only exception).
- **Consequences:** `study-groups` and `channels` are reserved forum segments. Uploads go through the Next route handler, so any proxy in front of the app must accept request bodies of at least 25 MB (up to 5 × 25 MB per message). Chat times render after hydration (time zone), with a skeleton during SSR.

---

### 2026-11-23 — Course change listing works before the API does
- **Decision:** The service sends the requested listing params and uses `data.options` / `data.pagination` when present; otherwise it filters and pages the full response, retrying without the params after a 400.
- **Rationale:** The UI ships now and moves to server listing with no frontend release.
- **Consequences:** Remove the fallback in `course-changes/mapper.ts` and `service.ts` once the backend is live. The backend must send `pagination` on `/requests` only when it applied the filters.

### 2026-11-12 — UTM: server-side capture, replace-only, single source at checkout
- **Decision:** `rodha_utm` is written by `middleware.ts` (all pages + `/api/checkout/buy`) and by `UtmCapture` on the client. Any URL with `utm_*` replaces the whole stored set (lowercased keys); URLs without UTM leave it alone. Checkout sends one set: the body UTM when present, else the cookie.
- **Rationale:** Client-only capture lost UTMs on server redirects (unauthenticated `/account/*`, Buy Now → login). Merging cookie + header + body could mix two campaigns.
- **Alternatives considered:** First-touch attribution; merging new keys into old; sending UTM on signup (the signup API has no UTM fields).
- **Consequences:** Middleware runs on every page request (cheap; it only sets a cookie when UTM is present). Supersedes the 2026-10-19 "pay route merges body with cookie header" behaviour.

### 2026-11-05 — SITE_URL is https://www.rodha.co.in
- **Decision:** Change `SITE_URL` from `https://rodha.in` to `https://www.rodha.co.in`.
- **Rationale:** `rodha.in` returns 410 Gone, while `rodha.co.in` redirects to `www` and that is the canonical host of the current live site. Canonicals, sitemaps, OG tags and JSON-LD all use `SITE_URL`.
- **Alternatives considered:** Keeping `rodha.in`; deriving it from `NEXT_PUBLIC_BASE_URL` (non-`www`, so every canonical would redirect).
- **Consequences:** Canonicals on preview deployments also point to the production host.

### 2026-11-05 — Sitemap index at /sitemap.xml
- **Decision:** Move `generateSitemaps` to `src/app/sitemaps/sitemap.ts` and serve a sitemap index from `src/app/sitemap.xml/route.ts`. Keep the HTML `/sitemap` page.
- **Rationale:** `generateSitemaps` only serves per-id files, so `/sitemap.xml` returned 404 while `robots.ts` advertised it. Next rejects a `/sitemap.xml` route beside a root `app/sitemap.ts`.
- **Alternatives considered:** Rewrite `/sitemap.xml` to another route; one flat sitemap.
- **Consequences:** Module URLs are `/sitemaps/sitemap/{id}.xml`. The HTML page is for visitors and the XML is for crawlers, so they are not duplicate content. Data sitemaps inherit a 60s revalidate from their API fetches.

### 2026-10-28 — Registration selects via react-select + Class 12 rules
- **Decision:** Account form single/multi selects use `react-select` (searchable) with a shared orange account theme (`accountReactSelectStyles`). Menus portal to `document.body` at z-index 1100. Class 12 Appearing is only for school/unknown status; UG/graduate force Passed. Appearing skips mandatory graduation / PG / work (UI + validation + submit payload).
- **Rationale:** Long exam/college/board lists need search; product rules forbid Appearing once the student is UG/graduate.
- **Alternatives considered:** Custom searchable DropdownSelect; keeping Appearing visible but disabled.
- **Consequences:** Filter toolbars still use `DropdownSelect`. New dep: `react-select`.

### 2026-10-27 — Registration dialog: manual vs auto open
- **Decision:** Manual open keys off `completed` only (open when not completed; toast “already complete” only when `completed === true`). Auto-pop still requires dashboard `registration.required` (plus overdue-on-account / 1-hour dismiss reminder). Poll/`evaluateOpen` no longer treats `!required` as completed, so a missing registration object cannot close a manually opened dialog.
- **Rationale:** Backend may omit `registration` until deploy; pending students were wrongly told registration was complete when `required` defaulted to false.
- **Alternatives considered:** Treating missing registration as required for auto-pop (rejected — would false-prompt guests without enrollment).
- **Consequences:** Profile “Complete registration” works without the status object; auto reminders resume when API returns `required: true`.

### 2026-10-27 — Modular sitemaps + promotional-banner dialog
- **Decision:** Ship Next.js `generateSitemaps` modules (`static`, `categories`, `courses`, `faculty`, `blogs`) plus an HTML `/sitemap` page and `robots.ts` that disallows account/auth/API. Replace `promotional-popup` with `promotional-banner` for the site promo dialog (date window; IMAGE click→link; VIDEO thumbnail→autoplay after 1.5s, click opens YouTube).
- **Rationale:** PRD requires sitemap/robots; crawlers benefit from per-module XML; CMS renamed/shaped the promo payload with link + date bounds.
- **Alternatives considered:** Single flat `sitemap.ts`; keeping both popup APIs.
- **Consequences:** Top announcements strip stays on `announcements`. Auth/account pages are noindex. Old `promotional-popup` module removed.

### 2026-10-26 — Site-wide registration gate via dashboard polling
- **Decision:** Logged-in students poll `GET /api/account/dashboard-status` every 2 minutes. Status comes from dashboard `data.registration` (`completed` / `required` / `overdue` / `deadlineAt`). Soft-block `REGISTRATION_REQUIRED` (HTTP 201 + `success: false`) maps to overdue+required. Dismissible dialog when required (re-prompt every 1 hour via `REGISTRATION_REMINDER_INTERVAL_MS` + localStorage). On `/account/*` when overdue, dialog is mandatory (no close). Public pages keep dismissible close when overdue. Single `RegistrationGateProvider` + `RegistrationDialog`; profile CTA dispatches `rodha:open-registration`.
- **Rationale:** Product needs frequent reminders before deadline and a hard block after soft-block without inventing a separate status API.
- **Alternatives considered:** Only gating `/account/profile`; middleware soft-block for all routes.
- **Consequences:** Constants live in `src/lib/constants.ts`. Dashboard SSR treats soft-block as empty lists so the page still renders under the mandatory dialog.

### 2026-10-26 — GTM purchase dataLayer after payment verify
- **Decision:** After Razorpay verify (or free checkout) succeeds, stash `{ transaction_id, value, currency }` in `sessionStorage`, redirect to `/account/checkout/success`, then push `event: "purchase"` with `ecommerce` to `window.dataLayer` once per `transaction_id`. Values come from checkout/verify (`orderNumber`, `payableAmount`, `currency` default `INR`). Meta Pixel Purchase uses the same payload.
- **Rationale:** Marketing needs dynamic transaction id / amount / INR only after confirmed payment to avoid duplicate or unpaid conversions.
- **Alternatives considered:** Firing from Razorpay handler before verify; query-string params on the success URL.
- **Consequences:** Refreshing success does not re-fire. GTM must listen for the `purchase` event; container still loads only when `NEXT_PUBLIC_GTM_ID` is set (dataLayer push still runs).

### 2026-10-26 — Student registration form + read-only profile detail
- **Decision:** Replace Complete/Edit Profile with the Postman student registration flow. `GET`/`POST api/website/student/registration` (multipart + passport photo) via BFF `/api/account/registration`. Masters come from the GET payload (not hardcoded). Keep a 3-step dialog grouped as sheet sections A–F / G–J / K–N; auto-open when not submitted. After submit, students cannot edit — **View Profile** opens `/account/profile/detail` (read-only from `GET api/website/student/profile`). Mobile/state pencils still use `PATCH api/auth/me/details`.
- **Rationale:** Registration collection is the real contract; one-time submit matches product (course unlock). Sheet defines labels, types, conditionals, and validation.
- **Alternatives considered:** Keep `PATCH api/auth/me/details` nested JSON; dedicated multi-page registration route; student-facing update after submit (not in Postman).
- **Consequences:** Soft-block redirects across all student APIs remain out of scope for this change. Admin registration upsert is CMS-only.

### 2026-10-23 — Complete profile UI ahead of expanded API
- **Decision:** Ship a 3-step Complete/Edit Profile dialog and Request email update UI on `/account/profile`. Dropdown masters live in `src/data/account/profile-options.ts` (verified batch/course lists; degree presets with Other → manual). Submit the full form JSON through `PATCH /api/account/profile` → existing `PATCH api/auth/me/details`. Email update uses stub `POST /api/account/email-update-request` → placeholder `api/auth/me/email-update-request`.
- **Rationale:** Product needs the form and validation now; backend field contracts for the expanded profile and email-change request are still pending.
- **Alternatives considered:** Blocking the UI until APIs ship; inventing a second profile PATCH path without a Postman contract.
- **Consequences:** Superseded for registration fields by 2026-10-26 decision (registration APIs + read-only detail). Email-update stub and mobile/state details PATCH remain.

### 2026-10-19 — Checkout state is order attribution, not a profile update
- **Decision:** `POST api/website/student/checkout` receives stored `utm_*` fields plus an optional `stateName` (`Maharashtra` or `MH`), and still sends `channel: "WEB"` / `x-channel: WEB`. The browser resolves state from GPS and Google reverse geocoding, or from the states dropdown when location or geocoding is unavailable. Checkout does not call `PATCH api/auth/me/details` for this value. A missing state does not block payment.
- **Rationale:** The order needs the buyer's current state and campaign params. That state is not the saved profile state.
- **Alternatives considered:** Reuse the blocking Update State dialog and send `stateId` (rejected — it writes the profile and stops checkout). Send only the profile state (rejected — checkout must use the current location).
- **Consequences:** Account gates can still require a saved mobile number and profile state. Checkout asks for mobile only, then resolves `stateName` for the checkout payload.

### 2026-10-15 — Search dialog, promo popup, and listing APIs
- **Decision:** Marketing and account search share one dialog. Queries go through `GET /api/search`, which calls `GET api/website/search` with `scope=website` or `scope=account`. Entity filters include modules the index does not register yet; a 400 for an unknown type shows an empty filter state. The promo dialog and purchase toast soft-fail when their endpoints are empty. Showing the promo, or closing it, suppresses it for 24 hours. Only a manual toast close suppresses the toast for 24 hours. Checkout adds `channel: "WEB"` and `x-channel: WEB` beside UTM fields. Contact submits `examYear` as its own field.
- **Rationale:** Search needs a server proxy so `API_KEY` stays off the client, and the dialog has to work before the index covers every public module. The popup and purchase feed are not in Postman yet, so the UI hides them instead of inventing content.
- **Alternatives considered:** Calling the search API from the browser; keeping static listing rows as a fallback.
- **Consequences:** Backend contract is in `docs/api-requirements-website-ui.md`. Listing pages no longer read `category-landings.json` or `src/data/resources.ts`.

### 2026-10-14 — Static listing pages until APIs exist
- **Decision:** `/results`, `/testimonials`, and `/success-stories` read flattened `category-landings.json` (parent slug for the category filter). `/resources` reads `src/data/resources.ts`. Page size is two full rows at the widest breakpoint: 10 results (204px cards), 6 testimonials, 6 stories (300px cards), and 8 resources (4-column grid). `BlogHeroSection` and `BlogToolbar` take optional copy and `basePath` so the blog page stays the default.
- **Rationale:** Listing APIs are not available yet. Existing cards stay fixed-width, so a page size that is not a multiple of the row leaves a short last row on a full page.
- **Alternatives considered:** One item row per page; copying the blog hero instead of parameterizing it.
- **Consequences:** Swap the flatten helpers for module services when the APIs land. Category pills still come from `categoriesAtom`, so a CMS slug that does not match a landing slug returns an empty list.

### 2026-10-13 — GPS state, Indian mobile, GTM, and checkout UTM
- **Decision:** Detected GPS location lives in `detectedLocationAtom` and only prefills `UpdateStateDialog` when the saved state is empty. Reverse geocoding uses `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`; an empty key hides the current-location control and skips the permission prompt. Signup and account mobile updates use `validateIndianMobile` (`Please enter valid indian number`). GTM loads from `NEXT_PUBLIC_GTM_ID` beside the existing Meta Pixel. Any `utm_*` query param is stored in the `rodha_utm` cookie and forwarded as the checkout POST body, with no other fields added.
- **Rationale:** Saved profile state must not change until the user confirms. The checkout API previously sent `{}`; captured attribution is attached only for keys that were present.
- **Alternatives considered:** Writing GPS into `userAtom` before save; a shared phone rule for contact forms; inventing non-`utm_*` order fields.
- **Consequences:** Contact and lead forms still use `validatePhone`. Checkout fails closed to `{}` when the cookie is missing or invalid.


### 2026-10-10 — Dashboard Buy links stay plain anchors
- **Decision:** Dashboard recommendation Buy links render a native `<a href="/api/checkout/buy">` with no `onClick`. In-app destinations stay `Link`.
- **Rationale:** `AccountRecommendedCard` is a Server Component. An `onClick` that calls `window.location.assign` cannot be serialized into the RSC payload, so `/account/dashboard` renders Next's "This page couldn't load" error on the HTTP production host. Vercel was serving the version that uses `Link` and did not hit that failure. A native anchor already performs a full navigation, which is what checkout needs.
- **Alternatives considered:** Mark the card `"use client"` (rejected — pulls the tile into the client bundle). Encode the handler as a server action (rejected — checkout must be a document navigation).
- **Consequences:** Do not pass event handlers from this server card. Cart "Add to Cart" remains a button only when a client parent supplies `onAddToCart`.

### 2026-10-10 — Public origin for auth cookies and checkout redirects
- **Decision:** Set cookie `Secure` from the request scheme (`x-forwarded-proto`, otherwise the request URL). Build checkout, login, and session-expired redirects with `x-forwarded-host` / `x-forwarded-proto`. Buy links use a same-tab document navigation instead of a client `<Link>` or `router.push`.
- **Rationale:** Production cookies were always `Secure`, so browsers dropped them on HTTP IP deployments and Buy looked like a no-op. Route Handler redirects built from `request.url` could point at an internal host. App Router soft navigation does not follow `/api/checkout/buy` redirects.
- **Alternatives considered:** Force `Secure` off in all production (rejected — weakens HTTPS). `SameSite=None` (rejected).
- **Consequences:** HTTPS deployments stay `Secure`. HTTP IP deployments can store the session. Do not hardcode a public host. `images.dangerouslyAllowLocalIP` is on because this network resolves S3 to NAT64 addresses that Next otherwise rejects; hostnames remain limited to YouTube and `*.s3.ap-south-1.amazonaws.com`.

### 2026-10-08 — Committed env files, one API URL per environment
- **Decision:** Commit `.env` (development, `https://innowrap.co.in/rodha/`) and `.env.production` (production, `https://api.rodha.co.in/rodha/`). `scripts/select-env.mjs` copies the file for `APP_ENV` and removes `.env.production` before `next build`. Docker `APP_ENV` and GitLab jobs follow the same split. SMTP passwords stay in `.env.local` / CI secrets, not in git.
- **Rationale:** Next loads `.env.production` on every production-mode build, so leaving both files in the tree makes development builds call the production API. GitLab-scoped duplicates of `NEXT_PUBLIC_API_BASE_URL` were colliding the same way.
- **Alternatives considered:** Keep generating `.env` only from CI variables (`ci-write-env.mjs`).
- **Consequences:** Do not set `NEXT_PUBLIC_API_BASE_URL` in Vercel or GitLab. The previously committed production `.env` that contained an SMTP password is replaced; rotate that app password because it remains in git history.

### 2026-10-07 — Google GIS production: near-invisible overlay + build-time env
- **Decision:** Keep the styled “Continue with Google” facade with a GIS `renderButton` overlay, but use `opacity-[0.02]` (not `opacity-0`), `onReady` + already-loaded GIS detection, debounced resize re-render, `ux_mode: "popup"`, FedCM button flag, and `error_callback` with Authorized JavaScript origins guidance. Explicitly pass `NEXT_PUBLIC_GOOGLE_CLIENT_ID` / `NEXT_PUBLIC_API_BASE_URL` through `next.config` `env` so Vercel/GitLab bake them at build time.
- **Rationale:** Localhost worked while Vercel failed for users even with the client id set — fully transparent overlays drop hit-testing in some browsers, Script `onLoad` can miss cached GIS, and `NEXT_PUBLIC_*` only updates after redeploy. Origins must include the Vercel host and `rodha.co.in` / `www`.
- **Alternatives considered:** Visible native Google button only; auth-code + client secret (rejected — browser must not hold secret).
- **Consequences:** After env or Console origin changes, redeploy. Production API base for release: `https://api.rodha.co.in/rodha/`.

### 2026-10-07 — todayContents / productContents / Quick Actions separation
- **Decision:** Keep three independent data flows: (1) `todayContents` from dashboard + assigned-courses APIs → Live Classes sections on dashboard and Continue Watching; (2) `productContents` from course detail API → Live/Recent preview on `/account/courses/[courseId]` only; (3) `GET student/courses/quick-actions` with mandatory `type` (never `all`; default `videos`; includes `assignments`) → `/account/content` and the course-detail content listing. Changing Quick Actions filters/page must not refetch course meta/`productContents`.
- **Rationale:** Match Oct-7 Graphy API shapes and avoid conflating sync-preview rows with paginated content search.
- **Alternatives considered:** Keep course-detail `type/page` as the primary listing; invent `type=all`.
- **Consequences:** New `/account/content` route; BFF `/api/account/courses/quick-actions` + `/api/account/enrollments/refresh`; shared `AccountLiveClassCard` / `AccountContentTypeTabs` / `AccountQuickContentToolbar`.

### 2026-10-07 — Vercel build: disable standalone on Vercel
- **Decision:** `next.config` sets `output: process.env.VERCEL ? undefined : "standalone"`. Docker/GitLab images still get standalone; Vercel builds do not.
- **Rationale:** Next 16.3 + Vercel’s injected adapter omits `.next/next-server.js.nft.json`, then `onBuildComplete` crashes with ENOENT when `output: "standalone"` is set (vercel/next.js#96646).
- **Alternatives considered:** Pin Next to 16.2.x; wait for 16.4 fix.
- **Consequences:** Local `npm run build` without `VERCEL` still produces `.next/standalone` for Docker.

### 2026-10-07 — Account course detail client fetch
- **Decision:** `/account/courses/[courseId]` renders a client island that loads detail/chapters via BFF (`/api/account/courses/:id`, `…/chapters`) and SSO via `/api/graphy/sso`. Thin RSC page only provides metadata + Suspense.
- **Rationale:** Account page is not SEO-critical; client fetch makes Network-tab debugging of API query/response straightforward while keeping tokens server-side in the BFF.
- **Alternatives considered:** Keep full RSC `withStudentAuth` fetch; call upstream API from the browser with exposed API key.
- **Consequences:** Console `debug` logs request/response shapes; 401 still routes through `fetchAuthed` session expiry.

### 2026-10-07 — Account Graphy course learning hub
- **Decision:** Authenticated learning stays on a single `/account/courses/[courseId]` page. Content types are Videos / Live Classes / PDFs / Quizzes (plus All); chapters are filters (`chapterId` / `chapter`) only. Content list uses `GET student/courses/:id` with Postman query params; resources open on Graphy via API `takeUrl` + existing SSO. Continue/Buy listing toolbars are account-styled (reuse BottomSheet/DropdownSelect pattern), not the public CatalogToolbar chrome.
- **Rationale:** Match Graphy learning workflow without copying Graphy visuals or inventing filters; keep package vs assigned-course models separate.
- **Alternatives considered:** Separate Course Items route; use quick-actions as primary list; treat chapters as content-type tabs.
- **Consequences:** Empty content types/filters/sections hide; pagination via AccountPagination; filter-options endpoints feed Continue dropdowns.

### 2026-10-07 — Catalog filter dropdown portal + mobile bottom sheet
- **Decision:** `DropdownSelect` option lists render via `createPortal` to `document.body` with fixed coordinates (no permanent high z-index on toolbar children). Mobile catalog filters open in a reusable `BottomSheet` (also portaled); search and draggable filter tiles stay outside. Packages Type/`graphyCategory` dropdown UI is temporarily gated off (`false ? …`) while props/URL/API remain.
- **Rationale:** Toolbar `-translate-y-1/2` creates a stacking context that buried absolute menus under sibling filters and listing cards; mobile needed a non-overflowing filter entry without redesigning desktop.
- **Alternatives considered:** Escalate arbitrary z-index on every filter row; keep inline mobile dropdowns; remove Type filter from the page API layer.
- **Consequences:** All `DropdownSelect` consumers get correct layering; `BottomSheet` is available for other mobile panels; re-enable Type by flipping the temporary gate.

### 2026-10-07 — Category embedded packages + courses master filters
- **Decision:** Category landing courses come only from `GET categories/:slug` embedded `packages` (`items` = All tab; `groups[].subCategory1` = other tabs). No separate packages list/probe calls on category pages. View all → `/courses?categoryId={cms id}`. Courses listing filters use master APIs: categories dropdown (`categoryId`), packages/categories as Type (`graphyCategory`), packages/subcategories as course tabs (`subCategory1`), faculty list, subjects; sort via `sortBy`/`sortOrder`. Skip tag/language (no masters). URL: `categoryId`, `type`, `subCategory1`, `facultyId`, `subjectId`, `sort`, `q`, `page`.
- **Rationale:** Category detail already returns the course section payload; listing filters must not invent options from the packages list response.
- **Alternatives considered:** Keep Graphy category tabs on `/courses`; probe empty subcategory tabs on category pages; derive filter options from listing rows.
- **Consequences:** Category page is one SSR fetch for courses. Changing Category/Type clears dependent filters. `CatalogToolbar` has `variant="packages"` vs legacy for test-series.

### 2026-10-07 — Package detail mapping + category course navigation
- **Decision:** Public package detail uses Postman fields only (`fullName`/`profileImageUrl` for faculty, array-aware `batchStarts`, package testimonials). Discount % is derived from `price` vs `discountedPrice` (no `discountPercent` API field). Course detail never renders a Plans section; package-backed pages use `withCourseDetailDefaults(..., { fillMissing: false })` so missing arrays hide sections. Category course cards navigate to `/courses/[slug]` (full-card `Link`, CTA as text). Subcategory filter chips are probed per `graphyCategory` and omitted when `total === 0`.
- **Rationale:** Matches Graphy Share Postman payloads, avoids blank/invented UI, and keeps category browse → detail before checkout.
- **Alternatives considered:** Keep Plans from `pricingPlans`; invent static section defaults; Buy Now → checkout from category cards; show all subcategory masters.
- **Consequences:** Checkout stays on the detail purchase CTA. Empty subcategory tabs disappear. `CourseCardV2` is a single link (no nested anchors).

### 2026-10-10 — Profile mobile and state via `PATCH api/auth/me/details`
- **Decision:** `PATCH api/auth/me/state` and `/me/mobile` are retired. Account updates go through `PATCH api/auth/me/details` with `{ stateId?, mobile? }` via BFF `/api/account/state`. At least one field must be a real value. Null, `""`, or an omitted key leaves that field unchanged. Students only. The response is the updated profile and replaces the session user. `UpdateStateDialog` still renders only the fields that are missing (auto popup) or the single pencil field.
- **Rationale:** One endpoint covers both profile fields and must not overwrite a saved value when the dialog is not editing it.
- **Alternatives considered:** Keep sending both keys with null for the unused field; call the removed `/me/state` and `/me/mobile` routes.
- **Consequences:** Partial edits cannot clear mobile or state. The dialog payload matches the fields on screen.

### 2026-10-06 — State selection via `/auth/me` + shared dialog
- **Decision:** Collect `stateId` at signup; persist/read via `GET api/auth/me` (`stateId` + nested `state`); update via `PATCH api/auth/me/state` (BFF `/api/account/state`). Account shell hydrates Jotai `userAtom`. Missing `state` opens shared blocking `UpdateStateDialog` (account gate + checkout). States list from `GET api/website/states/dropdown` via `/api/states/dropdown`.
- **Rationale:** Single source of truth on the auth user, one dialog for all required updates, matches existing module/BFF patterns.
- **Alternatives considered:** Student profile-only state field; TanStack Query for dropdown; page-local dialogs.
- **Consequences:** Signup requires state; Google/login users without state are prompted before account use; checkout cannot pay until state is set.

### 2026-09-29 — Website route group layout vs root layout
- **Decision:** Root `src/app/layout.tsx` only provides `html`/`body`, fonts, globals, default metadata, and JSON-LD. Public marketing chrome (`WebsiteStoreProvider` + `SiteFrame`) lives in `src/app/(website)/layout.tsx`. All public pages (including `/login` `/signup`) sit under the invisible `(website)` route group. `/account/*` and `/api/*` remain siblings outside that group.
- **Rationale:** Account must never inherit announcement bar / Header / Footer; public URLs stay unchanged because route groups do not affect the path.
- **Alternatives considered:** Pathname branching in root `SiteFrame` for `/account` (previous approach); separate `(auth)` group.
- **Consequences:** Account layout is fully independent. `SiteFrame` only handles public vs auth chrome within `(website)`. Imports of colocated app files use `@/app/(website)/…` (e.g. `CatalogToolbar`).

### 2026-09-29 — Account components folder + scoped theme (confirmed)
- **Decision:** All student-dashboard UI lives under `src/components/account/` (mirrors `src/components/auth/`). Theme is account-scoped only via `data-account-theme="light|dark"` on `.account-shell` + `account-theme.css` variables — never toggles root `html.dark`. Preference in `localStorage`; circular View Transition on toggle.
- **Rationale:** Keeps marketing site appearance and root layout unchanged while matching account light/dark reference UIs.
- **Alternatives considered:** Shared marketing cards for continue-watching; root `html` class toggle; account chrome in root layout.
- **Consequences:** Continue Watching / recommended / cart rows are dedicated account cards. Buy Courses may pass optional `CourseCardV2` `ctaLabel`. New account pages import from `@/components/account/*` and `@/data/account/*`.

### 2026-09-29 — Account dashboard composition
- **Decision:** `/account/dashboard` is a Server Component assembling static account data with shared account cards (`AccountContinueWatchingCard`, `AccountRecommendedCard` with `showCta={false}`) plus dashboard-only widgets (welcome, learning progress ring, orders preview, quick links). No TanStack Query.
- **Rationale:** Matches reference two-column layout; reuses continue/recommended cards from courses/cart work; keeps dashboard SSR and theme-token driven.
- **Alternatives considered:** Page-specific duplicate cards; client fetch for widgets.
- **Consequences:** Dashboard View All deep-links to courses tabs. Cart recommended row keeps CTA via default `showCta`.

### 2026-09-29 — Account courses tabs + continue card
- **Decision:** `/account/courses` uses URL `?tab=continue|buy` (aliases `continue-watching` / `buy-courses`); default continue. Continue Watching uses dedicated `AccountContinueWatchingCard` (progress/play). Buy Courses reuses marketing `CourseCardV2` with optional `ctaLabel` only. Test Series reuses `TestSeriesCardV2`. Shared `paginateItems` at 6/page with URL `Pagination`.
- **Rationale:** Continue cards need progress UI the marketing card lacks; Buy/Test Series already match catalog cards.
- **Alternatives considered:** Extending CourseCardV2 with progress/play; client-only tab state without URL.
- **Consequences:** Sidebar deep-links open the correct tab. Marketing CourseCardV2 CTA text stays "View Details" unless `ctaLabel` is passed.

### 2026-09-29 — Account cart totals computed client-side
- **Decision:** Cart Order Summary (subtotal, MRP line discounts, GST 18%, total, coupon savings) is derived from static cart items + coupon state via `computeCartTotals` — not hardcoded summary figures. Continue to Pay is UI-only (no payment gateway).
- **Rationale:** Matches the account module plan and keeps demo math consistent when items or coupons change.
- **Alternatives considered:** Hardcoding reference PNG totals; server-only totals without client remove/coupon.
- **Consequences:** Removing items or toggling RODHA10 updates GST/total immediately. Sidebar cart badge still reads static `ACCOUNT_CART_ITEMS.length` until a shared cart context exists.

### 2026-09-29 — Account dashboard shell + scoped theme
- **Decision:** Student `/account/*` uses nested `AccountShell` (fixed sidebar + header + scrollable main) under `src/components/account/`, outside the public `(website)` layout. Theme is account-scoped via `data-account-theme` on the shell + CSS variables (never toggles `html.dark`); preference persists in `localStorage`. Theme toggle uses View Transitions circular clip-path (CSS circle fallback). Logout is `POST /api/auth/logout` clearing `rodha_access_token`.
- **Rationale:** Isolates the logged-in dashboard from marketing layout/theme while matching reference light/dark UIs.
- **Alternatives considered:** Reusing root `html.dark`; putting account chrome in root layout; pathname skip inside SiteFrame (superseded by `(website)` route group).
- **Consequences:** Account pages own their chrome and never mount SiteFrame. Page content (dashboard/cart/etc.) can ship independently behind the shell. Settings is a stub.

### 2026-09-28 — Auth endpoints share CMS `api/` base
- **Decision:** Student auth uses `NEXT_PUBLIC_API_BASE_URL` (same host as website CMS) with paths `api/auth/user/signup`, `api/auth/user/login`, and `api/auth/user/google`.
- **Rationale:** Website modules already concatenate `{{baseUrl}}api/...`. Graphy Postman used `{{baseUrl}}/auth/user/...` without `api/`; the live backend expects the CMS-style prefix.
- **Alternatives considered:** Keep Graphy paths as-is; add a separate auth base URL env var.
- **Consequences:** `apiPost` still builds `${baseUrl}${path}`. A missing `api/` segment 404s.

### 2026-09-28 — Faculty detail unwraps nested CMS payload
- **Decision:** Map `GET api/website/faculty/:slug` from `data.faculty` (profile) and `data.packages.items` (courses). Keep a fallback for the older Postman shape where `data` was the faculty record itself.
- **Rationale:** The live CMS nests the profile. The mapper required `fullName`/`slug` on the envelope, so every detail URL called `notFound()` even when the API succeeded.
- **Alternatives considered:** Treat the wrapper as an error; wait for the backend to flatten the payload again.
- **Consequences:** Detail pages render from the nested profile. Course cards show when `packages.items` maps through `mapCourses`; empty packages hide the section.

### 2026-09-28 — Student login/signup with httpOnly cookie
- **Decision:** `/login` and `/signup` share `AuthScreen`. Password calls `api/auth/user/signup` and `api/auth/user/login` (`is_web: true`) through `/api/auth/*` Route Handlers using shared `apiPost` + `NEXT_PUBLIC_API_BASE_URL`. `accessToken` is stored in httpOnly `rodha_access_token`. Google uses GIS on the client and posts `{ idToken, is_web: true }` to `api/auth/user/google` (not in the Graphy collection). Signup includes a +91 mobile field because the API requires `phoneNumber`. Success redirects to a stub `/account/dashboard`. Marketing chrome is skipped on auth routes via `SiteFrame`.
- **Rationale:** Product requested the signup mockup and website login APIs while keeping API keys and tokens off the client. There is no Google request in Postman, so the sibling path is documented rather than inventing extra fields.
- **Alternatives considered:** Graphy `ssoUrl` redirect; localStorage tokens; skipping Google until a Postman folder exists; omitting phone to match the mockup exactly.
- **Consequences:** Google 404s until the backend implements `api/auth/user/google`. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (Web application OAuth client; JS origins `http://localhost:3000` and production origin). No Apple button. Header still has no Login link. Dashboard is a placeholder behind middleware.

### 2026-09-28 — Catalog listings from category pages (no listing API)
- **Decision:** `/courses` and `/test-series` list from `getActiveCategories()` + parallel `getCategoryPage(slug)`, then filter/paginate in the Server Component (10 per page). Reuse `CourseCardV2` / `TestSeriesCardV2`. No dedicated CMS listing endpoints. Header/Footer destinations stay unchanged.
- **Rationale:** Product requested blog-style catalog pages. Postman has no `GET api/website/courses` or test-series list; category payloads already supply the same cards (CMS with static fallback).
- **Alternatives considered:** Wait for listing APIs; client-side fetch of every category; point Header Test Series at `/test-series`.
- **Consequences:** Empty CMS categories yield an empty listing (no invented rows). Course type filter is courses-only. Stories merge unique YouTube ids across verticals and hide when empty.

### 2026-09-18 — Name-based chrome fallback for new CMS categories
- **Decision:** When `GET api/website/categories/:slug` returns a category with no `category-landings.json` entry, generate section titles, hero copy, CTA, colors, and mixed-theme surfaces from the API category name via `buildCategoryLandingFallback` / `withCategoryLandingDefaults`. Do not invent courses, faculty, results, testimonials, FAQs, or stories.
- **Rationale:** Admins can create categories in CMS without a matching JSON landing. Empty section chrome looked broken; list data should stay empty-and-hidden until the API provides it.
- **Alternatives considered:** Require a JSON entry per new category; copy CAT JSON wholesale onto unknown slugs; fabricate dummy catalog cards.
- **Consequences:** Known verticals keep authored JSON copy. New slugs render the same CAT V2 layout with generic `{name}` titles. `withCategoryLandingDefaults` also fills any leftover empty chrome on JSON landings. Unknown slugs use the API slug as `CategoryId` instead of defaulting to `cat`.

### 2026-09-17 — Category marquee thresholds + static course fallback
- **Decision:** `InfiniteMarquee` only clones/animates when the first set is wider than its container. Category results get a second row at 15+ cards. Testimonials use the 3-column vertical layout only at 6+ items (2 per column). Category courses and test series fall back to `category-landings.json` when the CMS arrays are empty.
- **Rationale:** Short CMS lists were duplicating and scrolling inside leftover width. Course/test APIs are not populated yet, and the static catalog cards are already designed for those sections.
- **Alternatives considered:** Always hide short marquees; invent CMS course payloads.
- **Consequences:** Faculty/stories marquees inherit the overflow check. Category course/test sections show dummy catalog data until the API returns items.

### 2026-09-16 — Remaining CMS pages + contact POST
- **Decision:** Continue the SSR-first module pattern for category detail, faculty listing/detail, about, team, legal HTML, and contact POST. Category faculty cards come from the same category-page response as testimonials, success stories, and FAQs. Category and faculty course lists map `courseType` so existing `CategoryCoursesSlider` chips keep working client-side. Contact/counselling/lead-capture POST through `/api/leads` so `API_KEY` stays server-side; newsletter remains SMTP-only.
- **Rationale:** Product required remaining Postman endpoints without redesigning finalized UI, without inventing fields, and without TanStack Query.
- **Alternatives considered:** Client refetch for faculty filters; a separate faculty-by-category endpoint; replacing SMTP entirely.
- **Consequences:** Empty CMS arrays hide sections. Faculty result stats are omitted until the API provides them. Legal TOC is derived from HTML headings (numbered paragraphs as fallback).

### 2026-09-15 — SSR-first website API layer (no TanStack Query)
- **Decision:** Integrate public website CMS APIs via `src/lib/api/` (`apiGet` + module `types`/`service`/`mapper`). Fetch in Server Components (root layout + homepage); pass view-models as props to client islands. Hide empty sections. Do not install TanStack Query for marketing pages.
- **Rationale:** Product requires dynamic content while keeping SEO-friendly SSR. `useQuery` would push hero/FAQ text behind hydration.
- **Alternatives considered:** Client-only TanStack Query; server prefetch + HydrationBoundary; prop-only fetch with Query only on interactive chrome.
- **Consequences:** Announcements, header categories, and Get Home (banner, categories, FAQs, student results) are API-driven. Static `CATEGORIES` remains for footer/forms. Agents follow `.cursor/skills/api-integration/SKILL.md`.

### 2026-08-21 — Canonical course detail at `/courses/[slug]`
- **Decision:** Course detail lives at `/courses/[slug]` with a shared data-driven template. Catalog source of truth remains `category-landings.json`; `src/data/course-details.ts` resolves lookup, defaults, faculty, related courses, FAQs, and testimonials. Nested `/category/[category_slug]/courses/[slug]` permanently redirects to `/courses/[slug]`. Category landing `CourseCardV2` still prefers Graphy `externalLink`; related cards on course detail pass an internal `href` override.
- **Rationale:** Product requested a flat `/courses/[slug]` URL while keeping one template for all verticals and avoiding duplication of the large catalog JSON.
- **Alternatives considered:** Keep nested category URLs only; invent three pricing SKUs for every course; duplicate courses into `courses.ts`.
- **Consequences:** Detail pages render complete sections via defaults when curriculum/pricing overrides are absent. Optional per-course JSON fields (`modules`, `pricingPlans`, `facultyIds`, etc.) can deepen content later without route changes.

### 2026-08-20 — Category-aware Free Resources and mocks.rodha.co.in Test Series
- **Decision:** Header Test Series is a single external link to `https://mocks.rodha.co.in/`. Free Resources (header Resources dropdown + footer) uses `getFreeResourceUrl()` from the active `/category/[slug]`: CAT and Skill House share the CAT Graphy free course; IPMAT, CLAT, and SSC use their own Graphy free courses; homepage and all other pages use the CAT free course. Login/account was removed from header and mobile nav. Footer Success Stories was removed.
- **Rationale:** Product supplied live Graphy free-course URLs per vertical and a single mocks portal; leftover login and Success Stories links had no useful destination.
- **Alternatives considered:** Keep the Test Series dropdown (CAT + IPMAT); leave Free Resources pointing at `/resources` or `/blog`.
- **Consequences:** External nav items open in a new tab. Nested category course URLs still resolve the parent slug for Free Resources.

### 2026-08-20 — IPMAT results, homepage CAT/IPMAT carousels, live app store URLs
- **Decision:** Keep CAT's 35 result cards and add 16 IPMAT cards as the only student-result datasets. Homepage results show two banner slides (CAT, IPMAT) with a max of 10 cards each. IPMAT cards display AIR rank when present and an Achiever/Topper placeholder otherwise. The category results section renders only on CAT and IPMAT. Rodha App / Rodha Buddy store buttons use the supplied Play Store and App Store URLs.
- **Rationale:** Product supplied IPMAT convert photos and asked to stop showing placeholder CAT students on other verticals and extra homepage result slides.
- **Alternatives considered:** Keep four homepage result banners; show percentile on IPMAT cards; leave empty result marquees on CLAT/SSC/Skill House.
- **Consequences:** Other verticals no longer have a `#results` section or Results nav link. IPMAT stories use the seven supplied YouTube interviews. Re-run `node scripts/sync-ipmat-results.mjs` (requires `sharp`) if Drive portraits change.

### 2026-08-20 — Hero videos + faculty Graphy-id course matching
- **Decision:** Pass distinct YouTube ids into existing `HeroVideoEmbed` (homepage default + optional `hero.videoId` per category landing). Enrich all 18 faculty from `Rodha Faculty (1).docx` (including the former portrait-only six). Faculty detail courses use authored `courseGraphyIds` resolved against existing `category-landings.json` cards only — never invent course records. Skip doc links with no matching card (CAT R1 comprehensive, COMPLETE OMETS 2026). Empty `courseGraphyIds` hides the courses section (Tarun).
- **Rationale:** Product supplied new hero videos and an updated faculty sheet with Graphy course links; UI must stay intact while course lists stay accurate to live catalog cards.
- **Alternatives considered:** Keep name-string matching on course `faculty` fields; fabricate missing R1/OMETS cards; invent YouTube ids for title-only snippets.
- **Consequences:** CLAT/SSC/Skill House `facultyIds` realigned to doc roles; Skill House faculty carousel shows Divya only; Tarun detail has no courses block.

### 2026-08-20 — Content & SEO migration from rodha.co.in
- **Decision:** Replace dummy blog/FAQ/legal content with live Rodha sources without UI redesign. Featured faculty uses ordered `FEATURED_FACULTY_SLUGS` (13 names). Blogs: 9 full articles + local images; categories trimmed to All/MBA/IPMAT/SSC. Legal: migrate Privacy/Terms/Refund verbatim into `LegalSection` blocks; Disclaimer synthesized from Terms §11 + Rodha product facts and flagged for legal review (no dedicated old-site disclaimer page). FAQ listing aggregates Home + category FAQs with vertical filters. SEO uses shared `buildPageMetadata`, default OG `public/assets/og/og-rodha.png`, and `webSiteJsonLd`. Canonical host remains `SITE_URL` (`https://rodha.in`).
- **Rationale:** Preserve rankings/content accuracy while keeping existing layouts; avoid inventing missing legal/blog material.
- **Alternatives considered:** Keeping dummy blogs as fallback; inventing Disclaimer copy without Terms sourcing; changing SITE_URL to rodha.co.in in this pass.
- **Consequences:** Skill House FAQ count is 5 after deduping identical “Are sessions live or recorded?” with CLAT. Some in-article links still point at non-migrated `ipmat.rodha.co.in` posts. Privacy Policy retains Graphy-template GDPR/CCPA/PDPB wording pending counsel review. Sitemap/robots still pending.

### 2026-08-20 — SMTP lead emails for all website forms
- **Decision:** Add `POST /api/leads` (Node runtime + Nodemailer) as the single backend for Contact, Hero/Modal counselling, LeadCapture, and Newsletter forms. Notify `support@rodha.co.in` with a light-theme Rodha HTML template. Logo uses a fixed absolute URL rooted at `NEXT_PUBLIC_BASE_URL` / `https://rodha.co.in` (never the request Host). Prefer server-only `EMAIL_SMTP_*` secrets; accept `NEXT_PUBLIC_EMAIL_*` as a temporary fallback.
- **Rationale:** Phase 1 needs working lead capture without a CRM; Gmail SMTP matches provided credentials; absolute logo URLs keep email images working from localhost and preview deploys.
- **Alternatives considered:** Third-party form SaaS; Graphy webhooks; deriving asset base from `request.url`.
- **Consequences:** Forms show success/error states; SMTP misconfiguration returns 502; Gmail may block SVG logos in some clients — prefer hosting a PNG/WebP at the same absolute path if deliverability issues appear.

### 2026-08-20 — Faculty real-data cleanup + dynamic reviews/courses/filters
- **Decision:** Remove all dummy faculty from `src/data/faculty.ts`. Enrich 12 verified profiles from `Rodha Faculty.docx` (achievements, philosophy, YouTube snippets). Keep 6 portrait-only faculty without inventing detail content. Faculty reviews are selected at build/request time from category-landing testimonials (name → subject → category relevance, max 3). Faculty courses come from landing course `faculty` strings. Course filter chips are derived from present `courseType` values and hidden when only one type exists. Featured Faculty reuses category `InfiniteMarquee`. Team Faculty Experts / Advisors are commented out of render; `LovedTeamSection` reuses existing CTA images in a full-width `Carousel`.
- **Rationale:** Product requires original data only; fabricated publications/reviews/videos/courses misrepresent faculty. Reuse existing carousel/modal patterns for consistency and accessibility (`prefers-reduced-motion` on marquee + carousel).
- **Alternatives considered:** Keep dummy faculty in listing only; hardcode review IDs per faculty; separate faculty course card grid.
- **Consequences:** `withFacultyDetailDefaults()` no longer fabricates achievements/publications/videos/courses; Publications UI unused; AdvisorsSection kept for later; Results Attributed remains static until real data arrives.

### 2026-08-20 — Category course filter chips + sheet-driven catalog
- **Decision:** Keep the category course slider and `CourseCardV2` layout unchanged. Add a client `CategoryCoursesSlider` with four light filter chips (All default, Comprehensive, Individual, Crash Course) driven by a new `courseType` field. Replace all five verticals' course records from the supplied sheet, download named thumbnails locally, and keep enrolment on the external Graphy/ThinkExam URLs.
- **Rationale:** Categories now have mixed course types in one carousel; filtering must not require a new card or slider. Local thumbnails avoid remote `next/image` host config. Mapping: Comprehensive / All-In-One / Program → comprehensive; Individual / Self-Paced / Single Module / Practice Engine → individual; Crash Course → crash; Free and mock packages → All only.
- **Alternatives considered:** URL query filters like blog; extra chips for Mocks/Free; changing card layout for long titles.
- **Consequences:** CAT All includes mock packages as well as live batches; CAT test-series posters keep their design but now link to the live ThinkExam package URLs. Re-run `node scripts/sync-category-courses.mjs` when the sheet changes.

---

### 2026-08-20 — Faculty detail light mixed-theme + data defaults
- **Decision:** Upgrade `/faculty/[slug]` in place: keep dark hero (aligned with Faculty listing / Blog / category landings); convert body to white/beige mixed theme with local light card classes (no global `.card-base` change). Split About / Philosophy / Expertise into three cards. Add `withFacultyDetailDefaults()` so all ~36 faculty slugs render complete pages; rich authored entries (Nishant, Anand, Neha) override defaults. Icon keys in JSON resolved via `src/lib/faculty-icons.tsx` (`react-icons`). Extend `CTABandV2Decorative` with optional `tertiaryAction` for faculty detail Rodha Buddy CTA only.
- **Rationale:** Reference layout requires three info cards and light surfaces; sparse faculty entries broke detail pages; scoped light styling avoids homepage/category regressions.
- **Alternatives considered:** Light hero for entire page; per-faculty page files; storing React icon components in JSON.
- **Consequences:** `getFacultyBySlug` always returns merged detail data; listing page unchanged; `react-icons` added as dependency.

---

### 2026-08-19 — Blog pages use article BlogCard variant, URL-driven filters, static HTML content
- **Decision:** Build `/blog` listing and `/blog/[slug]` detail from the approved blog UI reference screens. Add `variant="article"` to `BlogCard` (white card with category link badge, calendar/clock meta) while keeping the legacy `variant="overlay"` (dark overlay card) as the default so the frozen legacy homepage is unaffected. Category filtering and search are URL-driven (`/blog?category=ipmat&q=…`), server-rendered. Blog content is static trusted HTML rendered via `dangerouslySetInnerHTML` + `.blog-prose` CSS — no markdown library. `Pagination` extended with `basePath`/`query` URL mode and `variant="light"`. Sidebar replaces the reference's "On This Page" with reusable `BlogCategories` + `ShareBlog` components. No author UI, no newsletter section.
- **Rationale:** URL-driven filtering allows SSR/SSG and shareable filtered views. Static HTML content keeps the stack simple until a CMS is introduced (Phase 2). Overlay vs article variants avoid a risky refactor of the legacy card.
- **Alternatives considered:** Client-side filtering with `useState`; markdown-to-HTML library; single card component with CSS-only theme switch.
- **Consequences:** `BlogPost` type has deprecated compat fields (`excerpt`, `image`, `publishedAt`, `author`) for the legacy homepage; these should be removed when legacy is retired. Blog thumbnails reuse `hero-blog.png` and placeholder SVG until dedicated images arrive.

---

### 2026-08-17 — About and Contact pages use page-local data and CAT faculty cards
- **Decision:** Ship full mixed-theme `/about` and `/contact` layouts from the supplied UI references. Keep canonical routes `/about` and `/contact` (no `/about-us`). Reuse CAT `FacultyCardV2` plus `Carousel` on About. Keep Footer `CONTACT_INFO` unchanged and store Contact page phone/email/address/map in `src/data/contact.ts`. Add optional `variant="light"` on `Input` / `Textarea` / `DropdownSelect` (default remains dark). Contact form keeps counselling +91 phone chrome and stub submit.
- **Rationale:** Header/Footer/homepage/category pages are locked; Contact page numbers differ from current footer placeholders; counselling modal must stay intact.
- **Alternatives considered:** Redirect `/about-us`; mutate global `CONTACT_INFO`; new faculty card; reuse homepage `ImpactGrowthTimeline` / `CTABandV2Decorative` for mismatched mocks.
- **Consequences:** About hero uses the team-hero photograph until a dedicated building asset arrives; form backend remains TODO; Footer contact details can be updated later without restyling Contact.

---
- **Decision:** Render `category.courses` directly in the shared category course slider and remove the duplicate `featuredCourses` JSON collection. Use the reusable `Carousel` with responsive 1/2/4-card sizing, desktop arrow controls, mouse pointer dragging, and native touch swiping.
- **Rationale:** Every configured course should appear, duplicated course collections were drifting out of sync, and users need deliberate slider controls instead of automatic continuous motion.
- **Alternatives considered:** Keep a four-card grid; maintain separate `courses` and `featuredCourses`; use a continuously moving marquee.
- **Consequences:** All category verticals receive the same responsive course-slider behavior; CAT course cards use direct Rodha course URLs while internal detail routes remain available for courses without an external link.

---

### 2026-08-17 — Category content schema follows rendered sections
- **Decision:** Keep category-specific hero stats, typewriter phrases, test-series posters, result records, testimonials, and faculty selections in `category-landings.json`; make the shared hero and cards consume those values. Remove legacy category fields that the current landing template does not render.
- **Rationale:** Each vertical needs independent content without duplicating or changing the shared page layout.
- **Alternatives considered:** Hardcode CAT content in components; preserve unused legacy blocks for hypothetical future sections.
- **Consequences:** Other verticals retain their current presentation and can adopt poster images or rotating hero phrases through the same optional data fields; removed sections must be reintroduced explicitly if the layout later needs them.

---

### 2026-08-16 — Dynamic `/category/[slug]` + sitewide mixed theme
- **Decision:** Canonical category URLs live under `/category/[category_slug]` (courses at `/category/[category_slug]/courses/[slug]`). One JSON source (`src/data/category-landings.json`) owns full category landing content. All five verticals render through shared `CategoryLandingPage` (CAT V2 mixed-theme stack). Old top-level category paths permanently redirect straight to `/category/...` (including `/mba` and `/gdpi` → `/category/cat`, no chains). Scoped section tokens (`section-white/beige/cream`, `brand-orange`) + `docs/style.md` document the mixed dark/beige/white contract without flipping global dark defaults, so `/` and `/legacy-homepage` stay unchanged.
- **Rationale:** One template + one content file scales five verticals; redirects preserve bookmarks; scoped tokens avoid homepage regression.
- **Alternatives considered:** Keep five static route trees; global light-theme flip; dual V1 dark + V2 light templates per category.
- **Consequences:** Internal id `mba` remains distinct from public slug `cat`; Header/MobileNav active state reads the slug under `/category/...`; content pages adopt alternating light shells with intentional dark islands (hero, testimonials, dark cards).

### 2026-08-14 — MBA public route is `/cat`
- **Decision:** Move the MBA category landing from `/mba` to `/cat`. Keep internal category id `mba` for data; set `CATEGORIES[].slug` to `cat`. Add `getCategoryPath()` for course/faculty links. Permanent redirects: `/mba` and `/gdpi` (and nested paths) → `/cat`.
- **Rationale:** Product wants the CAT URL as the primary MBA entry; header switcher/footer already key off `slug`.
- **Alternatives considered:** Rename category id to `cat` across all data; keep dual `/mba` and `/cat` pages without redirect.
- **Consequences:** Superseded 2026-08-16 — canonical path is now `/category/cat`; `/cat` redirects there.

### 2026-08-13 — MBA theme alignment without global migration
- **Decision:** Align only the MBA category landing (now `/cat`) to the locked homepage black/white/cream/orange system. Introduce MBA-scoped light cards (`CourseCardV2`, `TestSeriesCardV2`, `FacultyCardV2`) and `CTABandV2Decorative` (duplicated from `CTABandV2` with image-left / content-right). Add optional `variant="light"` on `ResultsStatsPanel` (default `"dark"`). Do not restyle shared dark cards or homepage `CTABandV2`.
- **Rationale:** Homepage is locked; other category pages still depend on the dark theme. Scoped forks/variants avoid unintended regressions.
- **Alternatives considered:** Global theme token flip; mutating shared `CourseCard`/`FacultyCard`/`CTABand` in place.
- **Consequences:** MBA and other category landings diverge visually until those pages are migrated individually.

### 2026-07-24 — Homepage gradient transition fix (hero-only canvas)
- **Decision:** Scope `HeroNeuralCanvas` to `#site-hero` via `HomeHeroShell`; remove full-rect canvas bg glows and dark vignette (particles/lines only); delete `HomeTopZone`. Anchor `--home-hero-blend-start` at hero bottom, `--home-orange-peak` at categories bottom, `--home-light-start` at impact top. Use proportional `calc()` stops between anchors in `body.home-gradient-page`. Homepage header transparent with backdrop blur.
- **Rationale:** Canvas fills and bottom fade mask created visible seams inside Categories; warm blend starting at 72% hero height misaligned with section boundaries.
- **Alternatives considered:** Keep shared Hero+Categories canvas with mask removed only; fixed-percent gradient stops.
- **Consequences:** Categories shows uninterrupted page gradient; neural animation confined to hero; `HomeTopZone.tsx` removed.

### 2026-07-24 — Global counselling modal
- **Decision:** Add `CounsellingModalProvider` at root layout; reuse `HeroCounsellingForm` inside existing `Modal`. Site-wide counselling CTAs with `href: "/contact"` render via `CounsellingCtaAction` / `CounsellingCtaButton` (opens modal). Homepage `ExamCard` uses `onCounsellingSelect` to open modal with exam pre-selected. Floating CTA opens modal directly (no `data-counselling-cta` on itself); hides when modal is open or any `[data-counselling-cta]` is in view.
- **Rationale:** Keeps one lead-capture form UX everywhere; avoids `/contact` navigation for counselling intent; preserves existing IntersectionObserver hide logic for hero submit + CTABand buttons.
- **Alternatives considered:** Separate modal form component; URL query param (`?counselling=open`); homepage-only modal wiring.
- **Consequences:** `Modal` is now in use; `HeroCounsellingForm` supports `inline` / `modal` variants; category cards on homepage no longer navigate to category pages.

### 2026-07-24 — Homepage CTA image-background variant
- **Decision:** Extend `CTABand` with optional `backgroundImage`, `titleAccent`, and `secondaryOutline` props instead of a separate `HomeCtaSection`. When `backgroundImage` is set, skip CAT icon, gradient overlays, and `AmbientBackground`; render split headline and orange-outline secondary.
- **Rationale:** Matches existing `decorativeImage` variant pattern; keeps one reusable CTA component; other pages unchanged.
- **Alternatives considered:** Dedicated `HomeCtaSection` wrapper; site-wide CTA restyle.
- **Consequences:** Home page passes `home-cta-bg.png` and split title props; category/team/faculty CTAs keep default gradient style.

### 2026-07-24 — Continuous homepage gradient (document-level)
- **Decision:** Move the base dark→light→dark gradient to `body.home-gradient-page` (applied only on `/` via `HomePageBodyTheme` client island). `HomePageBackground` retains accent-only radial glows; section shells stay transparent. Footer is transparent on homepage only; other routes unchanged.
- **Rationale:** Footer sits outside `HomePageBackground` in root layout; body-level gradient spans main + footer without seams. Sharper canvas linear-gradient stops caused visible bands when stretched over tall pages.
- **Alternatives considered:** Fixed viewport gradient; wrapping footer inside homepage; site-wide transparent footer.
- **Consequences:** Client navigation away from `/` must remove body class (handled in cleanup). Hero components untouched.

---

### 2026-07-24 — Homepage premium polish (continuous canvas)
- **Decision:** Wrap v2 homepage in `HomePageBackground` with a single vertical gradient stack (`.home-page-canvas` + glow layer). Strip per-section solid backgrounds and blend pseudo-elements from homepage sections; use `.home-on-light` text overrides on categories/impact only. Hero shell becomes transparent with `overflow-visible` (canvas clipped in inner wrapper). Extract `HeroTrustMetrics` below video; `ImpactStatsRow` replaces vertical stat stack.
- **Rationale:** Eliminate hard section color breaks and hero gradient artifact; align with v2 mock's seamless scroll experience; fix dropdown clipping from hero `overflow-hidden`.
- **Alternatives considered:** Keep per-section gradient blends; retain vertical impact stats.
- **Consequences:** Legacy route retains old section-gradient CSS; homepage sections are transparent shells; `DropdownSelect` menu z-index raised globally to `z-[100]`.

---

### 2026-07-24 — Homepage v2 UI refinements
- **Decision:** Hero mouse tracking lifted to `HomeHeroShell` (section-level) with canvas `pointer-events-none`. Form exam field uses `DropdownSelect` (not `Select`). Video is click-to-play with no autoplay on page load; iframe mounts with `autoplay=1` only after the user clicks the custom play button. Light homepage sections via additive `.home-section-light` + extended gradient blends. Impact stats move to left column as icon badges; timeline uses positioned milestone pills; final milestone year `2026`. Footer restructured to v2 5-column + bottom legal bar. App promo uses `public/assets/app promotion/app mockup.png`.
- **Rationale:** Close gaps with approved v2 mock; improve neural interaction responsiveness; seamless dark→light scroll transitions.
- **Alternatives considered:** Keep stats below timeline; keep canvas mouse listeners; autoplay video on scroll.
- **Consequences:** `Footer.tsx` updated globally; neural physics constants tuned in `HeroNeuralCanvas`.

---

### 2026-07-24 — Homepage v2 redesign + legacy route preservation
- **Decision:** Ship v2 homepage at `/` via new `HomePage` composition (`src/components/sections/home/*`). Freeze v1 at `/legacy-homepage` using unchanged `LegacyHomePage`. Do not modify legacy section components (`HeroSection`, `TopperCard`, `LeadCaptureForm`, etc.); add variants (`TopperCardAlternate`, `HeroCounsellingForm`) instead. Hero background uses a single client `<canvas>` neural-network animation (RAF, spatial grid connections, mouse repulsion). Design reference: `referrence/ui/home page Ui v2.png`.
- **Rationale:** Approved v2 layout differs materially (counselling form hero, video, impact timeline, no courses/faculty/blog on home). Preserving legacy route enables rollback/comparison without duplicating the entire codebase.
- **Alternatives considered:** In-place refactor of `LegacyHomePage`; SVG particle hero; animation library (Framer/GSAP).
- **Consequences:** `/` is v2; `/legacy-homepage` is noindex backup; app promo uses placeholder until device assets arrive; new CSS utilities (`.home-hero-shell`, `.glass-card-hero`, `.section-blend-*`) are additive only.

---

### 2026-07-21 — Faculty detail optional fields + dedicated cards
- **Decision:** Extend `Faculty` with optional detail fields (`about`, `philosophy`, `coursesTaught`, `publications`, `reviews`, `videos`, `resultStats`, etc.). Fully populate only 3 featured profiles (Nishant Agarwal, Anand Mishra, Neha Agarwal); other slugs render hero + CTA and hide empty sections. Create faculty-specific card variants instead of stretching `CourseCard` / `TestimonialCard`. Extend `CTABand` with optional `tertiaryAction`. Achievements use `rank.png`; results use `faculty/detail/results-podium.png`.
- **Rationale:** Approved mock spacing/composition differs from listing/homepage cards; Phase 1 static content cannot fully author every faculty profile yet.
- **Alternatives considered:** Full mock detail for all faculty; reuse generic CourseCard/TestimonialCard; page-local 3-button CTA without extending CTABand.
- **Consequences:** `/faculty/[slug]` is mock-faithful for flagship profiles; thin profiles stay usable via listing fields in the hero; inventory gains Faculty* cards/sections.

---

### 2026-07-17 — CTA glow color-matched and sped up
- **Decision:** Rotate `.premium-border-glow` at 6s with a tighter, brighter peak. Orange CTAs use `.glow-accent-orange`; white outline CTAs use intensified `.glow-accent-silver`.
- **Rationale:** 16s sweep felt slow and faint; orange outline buttons incorrectly used silver glow so CTAs read as white.
- **Alternatives considered:** Keep shared orange-only glow; animate box-shadow instead of conic border.
- **Consequences:** Primary/orange outline CTAs glow orange; CTABand white secondaries and View All stay white-glow; cards inherit the faster stronger default.

---

### 2026-07-17 — Footer single active link + solid badges
- **Decision:** Footer highlights at most one link via preferred labels for shared paths (`/mba`, `/blog`, `/contact`). Badge `default`/`outline` are solid colorful with white text; course Starter → success; blog categories map to colored variants.
- **Rationale:** Duplicate footer hrefs caused multiple orange actives; dark badges with orange text looked broken on course/blog cards.
- **Alternatives considered:** Exact href match only; keep dark outline badges.
- **Consequences:** One footer active at a time; badges are always colored fill + white text.

---

### 2026-07-17 — Shine-splash hover utility for key cards
- **Decision:** Add `.hover-shine` matching the reference skewed light-band effect; apply it to TopperCard, CourseCard, FacultyCard, ValuePropCard, and AdvisorCard in place of `.shine-sweep` / `.shine-sweep-hover`.
- **Rationale:** Those cards share a single `::after` pseudo-element; stacking ambient and hover shine broke the splash. The reference effect is a clearer one-shot hover interaction.
- **Alternatives considered:** Keep `.shine-sweep-hover`; use a nested overlay element; rename to `hover:shine` (conflicts with Tailwind `hover:` variant).
- **Consequences:** Named cards get the splash only; buttons/CTAs/ResultsStatsPanel keep ambient `.shine-sweep`. Do not combine `.hover-shine` with `.shine-sweep*`.

---

### 2026-07-17 — Accent-aware glow + counselling CTA IO
- **Decision:** Drive `.premium-border-glow` from `--glow-base` / `--glow-peak` CSS variables (category accent hex or silver presets). Stagger shine via `.shine-delay-N`. Observe only `[data-counselling-cta]` elements for the floating counselling button instead of entire hero/footer sections. Add `.btn-outlined-premium` for View All and secondary outlined CTAs.
- **Rationale:** Orange-only glow clashed with purple/emerald/amber cards; section-level IO hid the floating CTA on category heroes that lack a counselling button; outlined buttons still felt static.
- **Alternatives considered:** Keep orange-only glow; continue observing `#site-hero`; per-button custom keyframes.
- **Consequences:** Course/Exam cards inherit category color glow; floating CTA shows whenever no counselling control is in view; outlined buttons share one reusable premium utility.

---

### 2026-07-17 — CSS-first premium motion system
- **Decision:** Centralize premium motion in `globals.css` with opt-in reveal, card-hover, border-glow, shine, button-highlight, ambient, and pulse utilities. Add a server-rendered `AmbientBackground` SVG primitive and keep Intersection Observer limited to the existing reveal and floating CTA client islands.
- **Rationale:** The finalized layout needed more perceived responsiveness and depth without adding animation-library weight, hiding SSR content, changing hierarchy, or introducing continuous scroll work.
- **Alternatives considered:** Framer Motion or GSAP; page-wide client components; canvas/WebGL particles; custom cursor effects.
- **Consequences:** Shared cards and key homepage surfaces gain consistent subtle motion; animated decoration remains low-opacity and reduced-motion safe; new effects should reuse these utilities instead of adding one-off keyframes.

---

### 2026-07-17 — SSR-first UI motion and SEO polish
- **Decision:** Add premium polish with CSS-first reveal utilities, a tiny `RevealGroup` client wrapper around card groups, `Carousel` autoplay for testimonials, observer-based `FloatingCounsellingCta`, and server-rendered JSON-LD helpers. Keep hero and section content as Server Components and rename display copy to Skill House while retaining `/skillhouse`.
- **Rationale:** Client requested more interactive polish, but SEO and Core Web Vitals require minimal hydration, static above-the-fold hero content, rendered testimonial HTML, and no scroll listeners.
- **Alternatives considered:** Use framer-motion; wrap full sections in client reveal components; animate hero content; scroll-position math for the floating CTA.
- **Consequences:** Motion is progressive enhancement only; reduced-motion disables reveal/autoplay/hover movement; Organization/Breadcrumb/FAQ JSON-LD improves SEO without client JS.

---

### 2026-07-17 — Five-vertical category taxonomy
- **Decision:** Replace CAT / IPMAT / GDPI / CLAT with MBA, Integrated Programs, Law, Banking & Government Exams, and Skill House. Routes: `/mba`, `/ipmat`, `/clat`, `/banking`, `/skillhouse`. Fold GDPI into MBA (retag data). Permanent redirects `/cat` and `/gdpi` (and nested paths) → `/mba`. Switcher trigger uses short `name`; dropdown uses full `menuLabel`.
- **Rationale:** Client feedback: GDPI is part of the MBA vertical; add Banking (incl. SSC) and Skill House; keep header compact with short selected labels.
- **Alternatives considered:** Keep `/cat` as MBA URL; rename IPMAT/CLAT slugs to `/integrated` and `/law`.
- **Consequences:** Homepage exam grid shows five cards; forms/footer/nav consume `CATEGORIES`; new landings clone MBA/CAT section stack and reuse existing hero/icon assets until dedicated creatives arrive.

---

### 2026-07-16 — Meet the Team page composition
- **Decision:** Build `/team` with dedicated `TeamHeroSection`, `LeadershipCard`, `FacultyExpertCard`, `AdvisorCard`, and `CultureSection`; extend `SectionHeader` (label + split description) and `CTABand` (`decorativeImage`). Reuse homepage `profiles/` cutouts and existing `Carousel` / `faculty.ts`.
- **Rationale:** Mockup card layouts differ from homepage `FacultyCard` (tall portrait experts; horizontal leadership). Page-specific themed PNG icons match Rodha visual language without generic SVGs.
- **Alternatives considered:** Overload homepage `HeroSection` / `FacultyCard`; invent new button styles.
- **Consequences:** `/team` matches mock section order; interim profile photos until dedicated leadership/advisor assets arrive; Header highlights About Us on `/team`, Footer highlights Meet the Team.

---

### 2026-07-14 — FAQ listing + shared LegalPageLayout
- **Decision:** Build global FAQ as a client island (`FAQClient`) with search, category pills, Accordion, and Pagination over `src/data/faq.ts`. Implement all four legal routes via one Server Component `LegalPageLayout` fed by structured `src/data/legal.ts`.
- **Rationale:** Scope requires categorized searchable FAQs plus title/date/structured legal content and grievance contact; shared legal shell avoids four near-duplicate layouts and keeps content CMS-ready.
- **Alternatives considered:** Inline FAQ filters in the page file; hardcode legal JSX per route.
- **Consequences:** `/faq` and legal routes match homepage dark/orange tokens; CTABand secondary supports external HTTP links (Rodha Buddy) in a new tab.

---

### 2026-07-14 — Section header spacing + CAT premium PNG icons
- **Decision:** Add shared `.section-header` utility (24px / 30px mb, +50% vs original `mb-4`/`md:mb-5`); restore stock JPG hero trust avatars; flat solid badges with white text; switch CAT hero trust, quick-stats, and test-series to premium PNG icons; trim CAT results to 2 stats with left-aligned selection/rank images.
- **Rationale:** User corrected title spacing direction and required non-SVG orange/white premium icons on the CAT landing plus contrast-safe course badges.
- **Alternatives considered:** Keep reduced header gap; leave SVG Icon chips on category hero.
- **Consequences:** Spacing is consistent site-wide via one class; CAT landing visual language matches homepage results icons; other category landings still use SVG until their assets arrive.

---

### 2026-07-14 — Generalized CategoryHeroSection for all exam landings
- **Decision:** Replace `CATHeroSection` with reusable `CategoryHeroSection` (props for headline, image, features, stats, CTAs). Move shared landing types (`CategoryHeroFeature`, `CategoryQuickStat`, `TestSeriesItem`, `ResourceItem`, `FaqItem`) to `src/lib/types.ts`. Add `clat-landing.ts`, `gdpi-landing.ts`, `ipmat-landing.ts` mirroring `cat-landing.ts`.
- **Rationale:** All four category landings share the same section structure; only copy/stats/FAQs differ. One hero component avoids three near-duplicates.
- **Alternatives considered:** Clone `CATHeroSection` per category; keep types in `cat-landing.ts` and re-export.
- **Consequences:** `/cat`, `/ipmat`, `/gdpi`, `/clat` stay in sync structurally; non-CAT pages temporarily reuse `cat-hero.jpg` with category overlay text until dedicated hero assets arrive.

---

### 2026-07-14 — Homepage UI: profile cutouts + exam/course/footer polish
- **Decision:** Ship transparent profile PNGs under `public/assets/images/profiles/`; verticalize ExamCard stats; category-tinted CourseCard backgrounds with white text; solid orange AIR badge; results selection/rank icons; brand-left/links-right footer; CAT-icon CTA band with white secondary button.
- **Rationale:** User requested these homepage refinements against reference assets; cutouts unblock Course/Faculty/Results fidelity.
- **Alternatives considered:** Keep JPG placeholders; leave CourseCards border-only.
- **Consequences:** Homepage photography gap closed for mock profiles; reusable cards now expect cutout-friendly `object-contain`.

---

### 2026-07-14 — Homepage visual QA: 6px radius + denser spacing + logo webp
- **Decision:** Standardize interactive surfaces to ~6px radius; cut `.section-spacing` by ~50%; ship official `rodha-logo.webp`; keep using existing faculty/student JPGs until transparent PNG cutouts are delivered.
- **Rationale:** Approved homepage mock uses subtle corners and compact vertical rhythm; prior pass left 8–14px radii and excess padding.
- **Alternatives considered:** Wait on transparent PNGs before further layout work.
- **Consequences:** Closer visual match; remaining photography gap is cutout fidelity only.

---

### 2026-07-14 — Homepage polish: 3D exam icons + hero photo + layout alignment
- **Decision:** Treat `referrence/ui/rodha home page UI screen.png` as visual SoT; ship provided `hero-home.png` and CAT/IPMAT/GDPI/CLAT 3D PNGs into `public/assets/images/`; keep SVG placeholders for faculty/course/topper photos until client assets arrive.
- **Rationale:** User mandated no unrelated stock substitution; missing photography must be reported rather than replaced with generic faces.
- **Alternatives considered:** Keep SVG line icons for exam cards; invent stock photography.
- **Consequences:** Homepage layout is much closer to the mock; pixel-perfect photography still blocked on client assets.

---

### 2026-07-14 — Dedicated CATHeroSection for category landing
- **Decision:** Implement CAT hero as `CATHeroSection` instead of extending homepage `HeroSection`.
- **Rationale:** Approved CAT mockup uses a left copy + right cinematic visual + feature chips + stats strip layout that differs from the homepage floating-feature card hero.
- **Alternatives considered:** Mode/props on shared `HeroSection`; page-only markup in `cat/page.tsx`.
- **Consequences:** Homepage hero stays unchanged; other category pages can clone/adapt `CATHeroSection` or later extract a more generic `CategoryHero`.

---

### 2026-07-14 — Persistent knowledge base + Cursor rules
- **Decision:** Establish `docs/knowledge/` as the single source of truth and `.cursor/rules/*.mdc` for always-on agent guidance; convert scope `.docx` to `SCOPE.md`.
- **Rationale:** Future prompts should not restate project standards; agents must read context before changes and update progress after work.
- **Alternatives considered:** AGENTS.md-only; Cursor hooks for progress (deferred — agent rule preferred).
- **Consequences:** Agents must update PROGRESS / DECISIONS / FEATURE_CHECKLIST / REUSABLE_INVENTORY after meaningful tasks.

---

### 2025-07 — Tailwind v4 CSS-first design tokens
- **Decision:** Configure design tokens in `src/app/globals.css` via `:root` + `@theme inline`; no `tailwind.config.js`.
- **Rationale:** Matches Next.js 16 + Tailwind v4 stack; single place for theme.
- **Alternatives considered:** Classic `tailwind.config.ts` theme extend.
- **Consequences:** All new styles should use CSS/theme tokens and existing utility classes.

---

### 2025-07 — Feature-based component folders
- **Decision:** Organize under `components/{ui,layout,sections,cards,forms}`.
- **Rationale:** Scales with page count; clearer ownership than a flat components dump.
- **Alternatives considered:** Atomic design folders only; feature-per-route components.
- **Consequences:** New components must land in the correct folder; page-specific one-offs discouraged.

---

### 2025-07 — Phase 1 fully static with external redirects
- **Decision:** No on-site auth/payments/course player; Graphy / ThinkExam / Rodha Buddy for interactive actions.
- **Rationale:** Combined scope + Phase 1 PRD boundaries.
- **Alternatives considered:** Partial SSO or embedded players in Phase 1.
- **Consequences:** CTAs are external links; no Phase 2 admin/dashboard work unless explicitly requested.

---

### 2025-07 — Inter via next/font
- **Decision:** Use Google Inter through `next/font/google` as `--font-inter`.
- **Rationale:** Approved design system typography.
- **Alternatives considered:** Poppins as primary heading font.
- **Consequences:** Root layout wires font variable; avoid ad-hoc font imports.

---

### 2025-07 — Mock data in `src/data/` until CMS/API
- **Decision:** Phase 1 content lives in typed static modules.
- **Rationale:** Static marketing site; Phase 2 / CMS later.
- **Alternatives considered:** Headless CMS from day one.
- **Consequences:** Pages import from `@/data/*`; keep types in sync with `lib/types.ts`.

---

### 2025-07 — No barrel index.ts exports
- **Decision:** Import components from explicit file paths.
- **Rationale:** Current codebase convention; avoids circular re-exports.
- **Alternatives considered:** Barrel files per folder.
- **Consequences:** Prefer `@/components/ui/Button` style imports unless a later decision changes this.

---

### 2026-08-19 — Theme alignment: FacultyCardV2 as canonical faculty card + light shared primitives
- **Decision:** `FacultyCardV2` is now the only faculty card used on Faculty listing, Team, About, and Category pages. `SearchInput` gains `variant="light"`. `DropdownSelect` light menu (white bg, dark text) when `variant="light"`. `Input`/`Textarea` prefix padding increased to `pl-11`. `BlogCard` article variant uses unified orange badge + orange-tinted shadow. Contact form stays dark with Name|Phone same row. Blog listing uses dark hero. Old `FacultyListingCard` / `FacultyExpertCard` files kept but unused.
- **Rationale:** Align all content pages to the locked category-page design system without affecting homepage or dark-page patterns.
- **Alternatives considered:** Keeping per-page card styles; adding light variant to `FacultyListingCard`.
- **Consequences:** Dark defaults preserved for counselling/FAQ/other forms. Homepage unchanged. Old card files can be deleted in a future cleanup pass.

---

### 2026-11-17 — Discussion Forum: GMAT Club layout, dedicated chrome, no fabricated metrics
- **Decision:** The forum (`/discussion-forum/*`) uses its own header and 3-column layout instead of the website chrome, and follows the GMAT Club list/table style (Circle card grid and post-card feed dropped). Engagement columns (Likes, Views) and the home Latest/Best Posts render only from real API fields. Missing data hides the column or shows a "pending API" note; it never shows placeholder numbers.
- **Rationale:** Product chose the compact GMAT reference. The API currently lacks topic likes/views and any cross-group feed (see `docs/discussion-api-gaps.md`), and fake engagement numbers would mislead users.
- **Alternatives considered:** Dummy values for missing fields; building the home feed by merging per-group requests on the client.
- **Consequences:** Columns appear automatically once the backend adds `reactionTypeCount` / `viewCount` to topics. The home rail needs `GET /api/app/groups/feed`. `/discussion-forum/groups` and `/discussion-forum/ask` are static segments, so a forum group with seoSlug `groups` or `ask` would be shadowed.

---

### 2026-11-17: Discussion Forum is light (dual tone) and discussion-only
- **Decision:** The forum uses the light website surfaces (cream page, white cards, beige zebra rows) with dark header, footer and title bands, matching the website mixed theme. The public website exposes only `doubt_forum` discussions; study groups (`group_chat`) and channels (`broadcast_channel`) are removed from the website.
- **Rationale:** Product request for theme consistency with the main site; group chats and channels are not part of the website scope.
- **Consequences:** Forum components use neutral/orange light classes, not the dark `bg-bg-*` / `text-text-*` tokens. Group chat / channel APIs stay available to the app, but the website has no UI or service code for them. *(Scope part superseded on 2026-11-30: study groups and channels are back for logged-in users.)*

---

### 2026-11-19 — `x-website-category-id` source for student promocode / discount APIs
- **Decision:** Package-scoped student calls (package promocodes, cart promocode PATCH, checkout, discount `current` / submit / resubmit) send the package's own `websiteCategoryId` from package detail. Calls with no package context (my discount requests list, form config, request detail, proof links) send `DEFAULT_WEBSITE_CATEGORY_ID` (1), or the request's `item.websiteCategoryId` when known.
- **Rationale:** The website does not track a "current vertical" for logged-in students; the integration guide says the header is harmless where not checked.
- **Consequences:** If the backend starts filtering the student request list by this header, the dashboard would only show MBA requests — revisit then. The checkout page makes one extra package-detail call to learn the vertical (cart items do not carry it).

### 2026-11-20 — Account student APIs always send `x-website-category-id`
- **Decision:** Every `api/website/student/*` account call (cart CRUD, checkout pay/verify, orders, profile, password, registration, discount, dashboard, courses, package upgrades) sends `x-website-category-id` via `websiteCategoryHeaders()` (package vertical when known, else default `1`). Auth `api/auth/me*` and Graphy SSO stay without it.
- **Rationale:** Backend requires the header on account-side vertical APIs (discount form, checkout); sending it consistently avoids missing-header 400s.
- **Consequences:** Buy Now BFF reads `categoryId` query / header (default 1). Verify accepts `websiteCategoryId` in the JSON body like pay.

### 2026-12-02 — Selected exam vertical drives account APIs + Graphy SSO
- **Decision:** Website Header and AccountHeader share an exam switcher. Selection is stored in `rodha_website_category_id` (cookie) + `selectedWebsiteCategoryIdAtom`. Student APIs without a package vertical use `preferredWebsiteCategoryHeaders()` (cookie, else `1`). Graphy SSO sends `?websiteCategoryId=` for the selected vertical (Multi Account collection).
- **Rationale:** Multi-Graphy accounts (MBA=1, CLAT=3, IPMAT=4, SSC=5) need the live exam context, not a hardcoded MBA default.
- **Consequences:** Switching exam on account refreshes SSR data; on the website it navigates to `/category/:slug` and keeps the preference. Package-scoped calls still prefer the package's own `websiteCategoryId`.

### 2026-12-07 — Homepage is `/` again
- **Decision:** Set `NEXT_PUBLIC_DEFAULT_HOME_PATH=/` (and `getDefaultHomePath` / `next.config` fallback to `/`) so the marketing HomePage is public. `/category/cat` remains the MBA landing, not a home redirect.
- **Rationale:** Home was temporarily redirected to MBA while the homepage was hidden; product now wants `/` live again.

### 2026-12-07 — Graphy opens prefer SSO launch over static hosts
- **Decision:** Live Classroom / takeUrl opens call `POST api/graphy/sso/launch` with `websiteCategoryId` + `landingPath` and use returned `graphy.ssoUrl`. Static `GRAPHY_ACCOUNT_ORIGINS` is fallback only when launch/GET SSO has no host.
- **Rationale:** Multi-account hosts are owned by the backend per selected exam; FE must not hardcode the wrong Graphy domain after category switch.
- **Consequences:** Assigned course detail switches exam → navigate to `/account/courses` so the previous category's course page is not kept open.

### 2026-12-07 — Group reactions use admin master ids
- **Decision:** Discussion reactions load active types from `GET api/app/group-reactions` and react with `reaction_type_id` + `group_id`. Message UI uses `reactionCounts` chips and `myReactionTypeId`; hardcoded like/dislike buttons are removed.
- **Rationale:** Backend replaced string like/dislike with a managed master (docs/FE_INTEGRATION_GROUP_REACTIONS.md).
- **Consequences:** Admin can add/deactivate emojis without a FE deploy; inactive types still show on old messages but not in the picker.

### 2026-12-07 — Graphy launch URLs use category account origins
- **Decision:** `src/lib/graphy/accounts.ts` maps `websiteCategoryId` → Graphy origin (MBA `rodha.graphy.com`, CLAT `clat.rodha.co.in`, IPMAT `ipmat.rodha.co.in`, SSC `ssc.rodha.co.in`). Live Classroom, course Open, content cards, and live Join rewrite known Graphy hosts onto that origin and SSO with the selected category. `NEXT_PUBLIC_GRAPHY_DASHBOARD_URL` supplies only the dashboard path (default `/t/u/activeCourses`).
- **Rationale:** SSO was already category-aware, but redirects still opened the static MBA host after exam switcher changes.
- **Consequences:** Adding a Graphy account requires updating `GRAPHY_ACCOUNT_ORIGINS`. Prefer API `takeUrl` path/query; FE owns the host.

### 2026-12-02 — Web FCM scaffold before backend token API
- **Decision:** Integrate Firebase Messaging on the website now (`FcmProvider`, generated SW, BFF `/api/account/fcm-token`). When upstream FCM routes are missing (404/501), treat registration as `pending` and keep the token in `localStorage`.
- **Rationale:** Forum/channels rely on FCM (Socket.IO is `group_chat` only). FE can ship permission + token acquisition while backend finishes the upsert endpoint.
- **Consequences:** Push is inactive until Firebase env + backend API are both live. Empty Firebase env disables the provider entirely.

### 2026-12-02 — Student notifications via list API (no unread count)
- **Decision:** Account Bell loads `GET api/notifications/student/list` through BFF `/api/account/notifications`. Opening the dropdown clears a local unread hint; there is no separate mark-read or unread-count endpoint (list fetch marks returned items seen). FCM register/unregister use `api/notifications/fcm/register|unregister`.
- **Rationale:** Matches shipped notifications API. Unread badge is best-effort from foreground FCM (`rodha:fcm-message`) only.
- **Consequences:** Refreshing without opening the dropdown does not clear server-side `seen`. Admin/mentor list paths stay unused on the student shell.

### 2026-12-02 — Same-origin Socket.IO proxy for HTTPS sites
- **Decision:** When `NEXT_PUBLIC_SOCKET_BASE_URL` is plain HTTP and the page is HTTPS, the client dials same-origin `/api/realtime/socket` (polling only). A Route Handler proxies to the Node `/socket.io` host. Vercel `/socket.io` rewrites were abandoned (404 / 308 trailing-slash).
- **Rationale:** Browsers block mixed content (HTTPS → HTTP). Vercel rewrite to `/socket.io` did not proxy Engine.IO correctly on the preview host.
- **Consequences:** Prefer a real `wss://` socket host later. Ensure `NEXT_PUBLIC_SOCKET_BASE_URL` is set in Vercel env. `maxDuration=60` on the proxy helps long-poll.

### 2026-11-23 — One checkout session for the sidebar and the checkout page
- **Decision:** `src/lib/checkout/load-session.ts` builds a `CheckoutSession` (cart, add-ons, offers, discount state, student) for `/account/checkout` and `/api/checkout/session`. `useCheckout` + `CheckoutPanel` render both. Opening the sidebar re-adds the line (live prices, best promocode) and carries over still-valid add-ons and a better typed coupon.
- **Rationale:** The sidebar must match the checkout page in features and errors without a second implementation.
- **Alternatives considered:** Embedding the account page; a separate drawer implementation; reusing the stale cart line.
- **Consequences:** A coupon the student removed is re-applied when the sidebar is reopened, as the buy route already did. Razorpay lives in `src/lib/checkout/razorpay.ts`, shared with package upgrade.

### 2026-11-23 — Card Buy Now deep-links to the package page sidebar
- **Decision:** `packageBuyNowHref` returns `/courses/:slug?checkout=1`; `PackageCheckoutProvider` opens the sidebar while the param is present and removes it on close. The first OTP and every resend use `email-otp/resend`.
- **Rationale:** One purchase flow for guests and students, with no second click on the purchase card.
- **Consequences:** Card links no longer change the cart on navigation (the buy route did). A reload while the sidebar is open keeps it open. The buy route stays for packages without a slug and old links.

### 2026-11-24 — Course and package images are 16:9
- **Decision:** All course/package images render in an `aspect-video` box with `object-cover`, thumbnails included.
- **Rationale:** Admin uploads every course and package image at 16:9, so the frame must match to avoid cropping.
- **Alternatives considered:** `object-contain` (letterboxes any image that is not 16:9).
- **Consequences:** An image uploaded in another ratio is still cropped; fix it in admin. Faculty, blog, resource and test series cards keep their own ratios.

### 2026-11-25 — One student gate, read from `auth/me`
- **Decision:** Email verification, mobile verification and registration are one gate (`StudentGateProvider`) fed by `GET auth/me`. The dashboard is no longer polled for registration status. Soft-block bodies (201 + `errors.code`) are raised as `ApiError` 423.
- **Rationale:** `auth/me` has all three statuses and stays callable while soft-blocked; the dashboard does not. 423 is not 401/403 (which would log the student out) and not 400/409 (which the checkout treats as a stale cart).
- **Alternatives considered:** A separate provider per gate (stacked dialogs); reading codes in each component.
- **Consequences:** Public pages show overdue gates as reminders; they open at once when a call is refused. BFF routes should pass API statuses on (`bffErrorResponse`).

### 2026-11-25 — A wrong OTP is 400 from the BFF
- **Decision:** The API answers 401 to a wrong OTP. The verify BFF checks `auth/me`: session alive → 400 with the API message, otherwise 401.
- **Rationale:** `fetchAuthed` ends the session on 401.
- **Consequences:** One extra call on a wrong code.

### 2026-11-25 — Every student may register; `required` only prompts
- **Decision:** The sidebar and profile "Complete registration" buttons show until the form is submitted. The popup and the block follow `required` / `overdue` (registrationActive package, not submitted).
- **Rationale:** Product decision: students with no registrationActive package may still fill the form.
- **Consequences:** Without an enrolled package, Course / Batch Enrolled show "—" and Books is hidden unless the API sets `requiresBooks`.

### 2026-12-02 — One Jotai store per shell
- **Decision:** Account and website shells use the single `WebsiteStoreProvider` store. Nested providers (e.g. `AccountUserProvider`) hydrate atoms into it and never mount their own `<Provider>`.
- **Rationale:** A nested store hid the account ExamSwitcher and pinned the selected category to the default.
- **Consequences:** Client callers without a known package vertical send no category header, so BFFs read the selected-exam cookie.

### 2026-12-22 — Forum tags load on the client for Create Topic
- **Decision:** The Create Topic form fetches the selected forum's tags through `GET /api/discussion-forum/groups/:id/tags` whenever the forum changes. Topic tags and `isPinned` are mapped on `ForumTopicViewModel` only (never on study groups / channels). The pinned topic keeps the API's position (first on page 1); Latest / Best Posts keep their own order and only show the Pinned badge.
- **Rationale:** `/discussion-forum/ask` lets the user switch forums, and tags are per forum; preloading tags for every forum on SSR would cost one call per forum.
- **Alternatives considered:** SSR-fetching tags for all forums on the ask page; client-side re-sorting to float pinned topics.
- **Consequences:** One small request per forum switch. The tag picker is hidden when a forum has no active tags.

### 2026-12-22 — Forum members are anonymous except the viewer
- **Decision:** On doubt-forum topics the groups mapper replaces author names with "Anonymous" and drops profile photos. The forum layout passes the session user (`rodha_user` cookie) to `ForumViewerProvider`; the UI shows the viewer's own name/photo when an author id matches.
- **Rationale:** Product rule: on the public discussion forum, users only see their own name. Stripping in the mapper keeps real names out of SSR HTML, RSC payloads, route handler responses and JSON-LD.
- **Alternatives considered:** Masking names only at render time (names would still ship to the browser); a backend flag (not available).
- **Consequences:** Role badges (Admin / Mentor) still show on forum replies.
- **Update 2026-12-23:** Anonymity is doubt-forum only. Study groups and channels keep real names, photos, member search and typing names. Message mapping uses an `anonymous` flag that forum reply fetches and forum edit/react responses set.
