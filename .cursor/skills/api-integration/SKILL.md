---
name: api-integration
description: >-
  Integrates Rodha public website APIs with SSR-first fetch, module services,
  mappers, and empty-section hiding. Use when adding or changing API calls,
  services, hooks, response mapping, env API config, Postman-backed endpoints,
  announcements, categories, home, or any CMS/dynamic content wiring.
---

# Rodha API Integration

Default reference for all website API work. Read Postman first; type real payloads; do not invent fields.

## Source of truth

- Collection: `docs/api-collection/Rodha website Api's.postman_collection (4).json` (CMS)
- Student auth: `docs/api-collection/Rodha Graphy - Share.postman_collection.json` (`api/auth/user/signup`, `api/auth/user/login` on `NEXT_PUBLIC_API_BASE_URL`)
- Student registration: `docs/api-collection/Rodha Website Student Registration & Books.postman_collection.json` (`GET`/`POST api/website/student/registration`, `GET api/website/student/profile`)
- Course changes: `docs/api-collection/Rodha_Course_Changes_FE.postman_collection.json` + requested changes in `docs/API_CHANGES_COURSE_CHANGE_LISTING.md`
- Package upgrade: `docs/api-collection/Rodha CR  package upgrade.postman_collection.json` (`GET student/packages`, quote, checkout, verify)
- Add-ons: `docs/api-collection/Rodha_Package_Addons_FE.postman_collection.json` (cart, upgrade, orders); dependency rules → `docs/FE_INTEGRATION_PACKAGE_ADDON_DEPENDENCY_GROUPS.md`
- Archive courses: `docs/api-collection/Rodha_Archive_Courses_FE.postman_collection.json`
- Email / mobile verification + soft-block: `docs/api-collection/Rodha_Email_Verification_SoftBlock.postman_collection.json`, `Rodha_Mobile_Verification_SoftBlock.postman_collection.json`
- Guest purchase: `docs/api-collection/Rodha CR Single page Purchase Flow.postman_collection.json` (`api/auth/purchase/*`)
- Refund details: `docs/Rodha_Refund_Details_FE.postman_collection.json` + `docs/FE_INTEGRATION_REFUND_DETAILS.md` (`refunds[]` / `payments[].refundedAmount` on student orders)
- Promotional banners: `docs/Rodha_Promotional_Banners_Vertical_FE.postman_collection.json` + `docs/FE_INTEGRATION_PROMOTIONAL_BANNERS_VERTICAL.md` (public GET is vertical groups with `banners[]`)
- Envelope: `{ success, message, data }`
- Public GETs use `x-source` from `NEXT_PUBLIC_API_SOURCE` (optional `API_KEY` → `x-api-key` when set)
- Base URL: `NEXT_PUBLIC_API_BASE_URL` with trailing slash (Postman `{{baseUrl}}`)

## Folder structure

```
src/lib/api/
  client.ts                 # apiGet / apiGetOrNull / apiPost
  env.ts                    # base URL, source, intervals, revalidate
  types.ts                  # ApiEnvelope, ApiError
  query.ts                  # buildApiQuery
  modules/<name>/
    types.ts                # API DTOs + *ViewModel
    service.ts              # getX() — calls apiGetOrNull + mapper
    mapper.ts               # mapX — API → view-model
```

No barrel `index.ts`. Import from explicit paths.

## Naming

| Kind | Pattern | Example |
|------|---------|---------|
| Service | `getX` | `getHome`, `getActiveCategories` |
| Mapper | `mapX` / `mapXs` | `mapHomePage`, `mapCategories` |
| API DTO | `XApi` | `HomeBannerApi` |
| UI model | `XViewModel` | `HomePageViewModel` |

## Fetch pattern (SSR-first)

1. Fetch in Server Components (`layout.tsx`, `page.tsx`) via module `service.ts`
2. Pass mapped view-models as props into client islands
3. `"use client"` only for interactivity (rotation, dropdowns, carousels)
4. Do **not** install TanStack Query unless a feature needs client refetch; then update this skill
5. Soft-fail with `apiGetOrNull` on chrome/page loads — hide UI on null/empty; do not crash SSR
6. Cache: `fetch(..., { next: { revalidate } })` via `apiGet` (`API_REVALIDATE_SECONDS`, default 60)
7. Mutations (contact POST, student auth, student registration multipart) go through a Route Handler so `API_KEY` and `accessToken` never live in client JS. For multipart (e.g. registration passport photo), forward `FormData` without setting `Content-Type` so the boundary is preserved.

## Rules

- Shared `apiGet` / `apiPost` only — no one-off `fetch` in components
- Mappers live next to the module, not in components
- Reuse existing modules before adding new ones (shared `mapWebsiteBanner`, `mapCourses`, `mapFacultyCards`)
- Hide entire sections when arrays are empty/unavailable — no blank cards
- Do not fall back to static mock copy for integrated list/content surfaces (avoids slug drift)
- Env for URLs, source, intervals, keys — never hardcode hosts
- Match UI fields only; ignore API fields not shown in the current UI
- When a new shared pattern appears, update this skill and `docs/knowledge/API_STANDARDS.md`

## Shared mappers

| Mapper | Use |
|--------|-----|
| `mapWebsiteBanner` | Home, category, about, team, faculty heroes. Reads `overline` or `eyebrow`, and `titleHighlights` or `highlight`. `redirectUrl` → `BannerImageLink` around the hero image (no link when empty). YouTube (`videoYoutubeLink`, or a YouTube `mediaUrl`) wins over an image. A direct video file in `mediaUrl` is `videoUrl` and home/category heroes play that before the image. Home/category keep Typewriter for `titleHighlights`; other pages use the first highlight. Courses listing uses `mapCourseListingBanner` and keeps the inline orange highlight. |
| `mapCourses` / `mapCourseType` | Category + faculty course lists. `courseType` drives existing static chips (`comprehensive` / `individual` / `crash` / `other`) in `CategoryCoursesSlider`. |
| `mapFacultyCards` | Category page `faculty[]`, faculty listing, team featured faculty |

## Env vars

| Var | Role |
|-----|------|
| `NEXT_PUBLIC_API_BASE_URL` | API host with trailing `/` |
| `NEXT_PUBLIC_API_SOURCE` | `x-source` header |
| `NEXT_PUBLIC_ANNOUNCEMENT_INTERVAL_MS` | Banner flip interval (default 8000) |
| `NEXT_PUBLIC_PROMO_DIALOG_DELAY_MS` | Delay before the promo dialog opens (default 2500) |
| `NEXT_PUBLIC_PROMO_CAROUSEL_INTERVAL_MS` | Interval between promo dialog carousel slides (default 5000) |
| `NEXT_PUBLIC_PURCHASE_TOAST_MS` | Recent-purchase toast auto-close (default 10000) |
| `NEXT_PUBLIC_PURCHASE_TOAST_GAP_MS` | Pause before the next recent-purchase toast (default 5000) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google Identity Services OAuth Web client id (auth screen) |
| `API_KEY` | Optional server-only key |
| `API_REVALIDATE_SECONDS` | ISR window (default 60) |

If a secret key must never reach the browser, proxy through a Route Handler.

## Current modules

| Module | Endpoint | Consumers |
|--------|----------|-----------|
| announcements | `GET api/website/announcements` | Root layout → `PromotionalBanner` |
| categories | `GET api/website/categories` | Root layout → `Header` / `MobileNav` |
| categories | `GET api/website/categories/dropdown?withPackages=true` | `/courses` Category filter (`categoryId`) |
| categories | `GET api/website/categories/:slug` | `/category/[slug]` — banner, embedded `packages` (items + groups for course tabs), faculty, testimonials, successStories, FAQs, results; unknown slugs use name-based chrome from `category-landing-defaults.ts` (lists still hide when empty) |
| banners | `GET api/website/course-banner` | `/courses` listing hero (`slug` and/or `categoryId`); hide when `banner` is null or inactive |
| home | `GET api/website/home` | `/` page → hero, categories, FAQs, results |
| faculty | `GET api/website/faculty` | `/faculty` — banner, featured, paginated list (`page`, `limit`, `search`, `categoryIds`, `subjectIds`, `sortBy`) |
| faculty | `GET api/website/faculty/:slug` | `/faculty/[slug]` — `data.faculty` profile, `data.packages.items` courses (`courseType`); legacy flat faculty/`courses` still mapped |
| subjects | `GET api/website/subjects` | Faculty listing subject filter |
| about | `GET api/website/about` | `/about` — banner, journeys, stacks, galleries |
| team | `GET api/website/team` | `/team` — banner, featuredFaculty, galleries |
| legal | `GET api/website/legal-pages?pageType=` | Privacy / Terms / Refund / Disclaimer HTML + TOC from headings |
| contact | `POST api/website/contact` | Route Handler `/api/leads` for contact, counselling, lead-capture; optional `promotionalBannerId` only when it belongs to the enquiry `websiteCategoryId` |
| auth | `POST api/auth/user/signup` | `/api/auth/signup` (requires `stateId`) |
| auth | `POST api/auth/user/login` | `/api/auth/login` (`is_web: true`) |
| auth | `POST api/auth/user/google` | `/api/auth/google` (`idToken`, `is_web: true`) |
| auth | `POST api/auth/user/forgot-password` | `/api/auth/forgot-password` (`email`, `is_web: true`) |
| auth | `POST api/auth/user/reset-password` | `/api/auth/reset-password` (`email`, `token`, `newPassword`, `is_web: true`) |
| auth | `GET api/auth/me` | Account layout + `/api/auth/me` — includes `stateId` / `state`, `emailVerification`, `mobileVerification`, `registration`; `/api/account/gate-status` → `StudentGateProvider` |
| auth | `POST api/auth/{email,mobile}-verification/otp/{send,verify}` | `/api/account/verification/[channel]/send\|verify` → `VerifyContactDialog`. Wrong OTP is 401 upstream, 400 from the BFF |
| auth | `PATCH api/auth/me/details` | `/api/account/state` — `stateId` only (`mobile` is rejected; use the verification OTP) |
| states | `GET api/website/states/dropdown` | `/api/states/dropdown` — registration + Update State dialog |
| packages | `GET api/website/packages` | `/courses`, account buy tab; filters `search`, `categoryId`, `graphyCategory` (UI Type), `subCategory1`, `facultyId`, `subjectId`, `sortBy`, `sortOrder` (skip tag/language — no masters) |
| packages | `GET api/website/packages/:slug` | `/courses/[slug]` — map faculty (`fullName`/`profileImageUrl`), testimonials, curriculum; hide empty sections; no Plans UI; discount % from `price`/`discountedPrice` |
| packages | `GET api/website/packages/categories` | Type filter masters (`graphyCategory`); scoped by `categoryId` when set |
| packages | `GET api/website/packages/subcategories` | Course tab masters (`subCategory1`); scoped by `categoryId` + `graphyCategory`; category landing tabs come from embedded `packages.groups` instead |
| student | `GET api/website/student/dashboard` | Account dashboard |
| student | `GET api/website/student/courses` | Continue Watching (`sortBy=continue_watching`); `archived=true` → Archived tab. Archived courses are left out otherwise |
| student | `PATCH api/website/student/courses/:id/archive` | `/api/account/courses/[courseId]/archive` → `CourseArchiveButton` (`:id` = course id) |
| student | `GET api/website/student/courses/:id` | Account course detail + takeUrl |
| student/course-changes | `GET eligibility`, `GET/POST requests`, `POST requests/:id/cancel` | Course detail dialog, `/account/course-changes` |
| student | cart / checkout / payments/verify | Single-package Buy Now → `/account/checkout`. Checkout body is stored `utm_*` fields plus optional checkout-only `stateName` (not a profile update) |
| student/cart | `POST cart/items` (`addonIds`), `PATCH` / `DELETE cart/items/:id` | Checkout session + add-ons via `/api/checkout/session`, `/api/checkout/addons`, `/api/checkout/promocode` (all return `mapCheckoutCart`) |
| auth/purchase | `POST api/auth/purchase/identify`, `email-otp/resend`, `email-otp/verify` | Guest checkout in `CheckoutDrawer` via `/api/auth/purchase/*` |
| student | `POST orders/:id/retry-fulfill` | My Orders, Retry delivery |
| student | `GET api/website/student/orders` and `/orders/:id` | My Orders; map student-safe `refunds[]` and `payments[].refundedAmount`. Show Refunded when `refunds.length > 0` or payment `REFUNDED` (order stays `PAID`) |
| student/cart | `GET api/website/student/packages/:id/promocodes` + `PATCH .../cart/items/:id` | Checkout Available offers (`mapCheckoutPromocodeOptions`) + coupon box: `{ code }` typed or `{ promocodeId }` listed / `null` remove, via `/api/checkout/promocode` (keeps 400/409) |
| student/discount-requests | `GET .../discount-requests/config`, `/current?packageId=`, list, `/:id`, `/:id/files/:fileId`; `POST` submit / `/:id/resubmit` (multipart) | `DiscountRequestCta` (course purchase card + checkout), `DiscountRequestDialog`, dashboard `DiscountRequestsSection`; BFF `/api/discount-requests/*` |
| student | `GET api/website/student/profile` + `PATCH .../password` | My Profile |
| graphy | `GET api/graphy/sso` | Account header Open Graphy (new tab) |
| search | `GET api/website/search` | Global search dialog via `GET /api/search` (`scope=website\|account`). Unregistered entity types return an empty filter state |
| success-stories | `GET api/website/success-stories` | `/success-stories` |
| testimonials | `GET api/website/testimonials` | `/testimonials` |
| student-results | `GET api/website/student-results` | `/results` |
| resources | `GET api/website/resources` | `/resources` (`general=true` for the general category) |
| promotional-banner | `GET api/website/promotional-banner` | Site promo dialog: `data[]` vertical groups with `banners[]` carousel; pick by path slug or preference cookie; hidden when empty / no matching group |
| recent-purchases | `GET api/website/recent-purchases` | `data.items[]` → bottom-left purchase toast, shown sequentially; package items link to `/courses/{itemSlug}`; hidden when empty |

Student promocode / discount / checkout calls send `x-website-category-id` (`src/lib/api/website-category.ts`; `apiGet` and mutations take `headers`): the package `websiteCategoryId` when the call is about a package, else the default `1`. BFF field errors: `bffErrorResponse` (`src/lib/http/bff-response.ts`) returns `{ ok:false, error, errors:{ field: msg } }` with the API status.

Soft-block: HTTP 201 + `success: false` + `errors.code` (`EMAIL_VERIFICATION_REQUIRED`, `MOBILE_VERIFICATION_REQUIRED`, `REGISTRATION_REQUIRED`) is thrown as `ApiError` 423 (`src/lib/api/soft-block.ts`). Client calls use `fetchAuthed`, which opens the student gate on 423.

Authenticated GETs/mutations use `accessToken` via httpOnly cookie + BFF or RSC `apiGet(..., { accessToken })`.

Checkout sends `channel: "WEB"` and header `x-channel: WEB`. Contact POST includes optional `examYear` and `promotionalBannerId`.

Gaps: `docs/graphy-api-requirements.txt`, `docs/api-requirements-website-ui.md`

## Checklist for a new endpoint

1. Read Postman example response; add `types.ts`
2. Add `mapper.ts` → view-model matching existing UI props
3. Add `service.ts` using `apiGetOrNull` (or `apiPost` via Route Handler)
4. Fetch in RSC; pass props; hide empty UI
5. Extend `next.config.ts` `images.remotePatterns` if new image hosts
6. Update `REUSABLE_INVENTORY.md`, `PROGRESS.md`, this skill if a new pattern lands

## Additional resources

- Field mapping notes: [reference.md](reference.md)
- Project API standards: `docs/knowledge/API_STANDARDS.md`
