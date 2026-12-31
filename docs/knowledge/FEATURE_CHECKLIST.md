# Feature Checklist — Phase 1

Statuses: **Not Started** | **Partial** | **Complete**

Update when page/section status changes. Detail: [PROGRESS.md](PROGRESS.md) · Spec: [PHASE1_PRD.md](../PHASE1_PRD.md)

---

## Global

| Feature | Status | Notes |
|---------|--------|-------|
| Promotional banner + countdown | Complete | API-driven announcements; 3D flip every 8s (env); countdown only when `endAt` present |
| Header — global nav state | Partial | Exam switcher from Active Categories API; click/tap profile menu (Login/Dashboard); compact header below 1280; scrollable MobileNav with Buddy; Courses → `/courses`; Free Resources → `/resources` |
| Header — category nav state | Partial | Exam switcher syncs under `/category/[slug]` via API slugs; Free Resources uses that vertical's Graphy course |
| Mobile nav | Partial | Same Active Categories API as desktop; login removed; Free Resources / Test Series match desktop |
| Floating counselling CTA | Complete | Observes `[data-counselling-cta]` only; hidden when any counselling CTA is in view or modal is open; fade/slide + idle pulse; opens counselling modal on click |
| Counselling modal (lead form) | Complete | Global provider + `HeroCounsellingForm` in `Modal`; exam options from active `categoriesAtom` (same as header); site-wide CTABand counselling actions; homepage category cards pre-fill exam |
| Footer | Partial | v2 5-column layout; Success Stories removed; Free Resources → `/resources` |
| Rodha Buddy CTA (external) | Partial | Outline orange in header; final URL TBD |
| Login / Sign Up → Graphy | Not Started | Removed from header/mobile until a live destination is ready |
| Promotion popup + lead form | Complete | Once per 24h; vertical groups from `GET api/website/promotional-banner`; carousel per matching category; lead form when logged out; `promotionalBannerId` only for the same vertical |

---

## Home `/` (v2 — live)

| Section | Status |
|---------|--------|
| Hero (neural canvas + counselling form + YouTube + floating stats) | Complete — Get Home `banner` (title, titleHighlights, description, stacks, video); empty stacks/highlights hidden |
| Choose Your Exam | Complete — Get Home `categories`; section hidden when empty |
| Impact timeline | Complete (3-line heading: students / decade of / momentum.) — currently commented out in assembler |
| Results / toppers | Complete — Get Home `studentResultGroups`; section hidden when empty |
| App promotion | Complete (Rodha Buddy + Rodha App copy; live Play Store / App Store URLs) — currently commented out |
| FAQ | Complete — Get Home `faqs` + FAQ JSON-LD; section hidden when empty |
| CTA Band | Complete (2-line block heading; buttons clear of bg artwork) |
| Continuous page canvas background | Complete (7-phase warm-orange gradient; body-height anchors incl. footer) |

## Home `/legacy-homepage` (frozen v1 backup)

| Section | Status |
|---------|--------|
| Hero | Complete (hero-home.png + floating features) |
| Choose Your Exam | Complete |
| Why Thousands Choose Rodha | Complete |
| Featured Courses carousel | Complete |
| Faculty carousel | Complete |
| Results / toppers | Complete |
| Blog / insights | Complete |
| CTA Band | Complete |

---

## Category Landings `/category/[category_slug]`

| Section | Status |
|---------|--------|
| Dynamic JSON-driven landings | Complete — `GET api/website/categories/:slug` + JSON copy/themes; unknown CMS slugs use name-based chrome fallback (`category-landing-defaults.ts`); faculty/testimonials/stories/FAQs/courses from the same payload |
| MBA `/category/cat` mixed-theme alignment | Complete — peach/white rhythm; V2 cards; decorative CTA; dark testimonials island |
| Other verticals (`ipmat` / `clat` / `banking` / `skillhouse`) | Complete — same CAT V2 template; empty API sections hidden |
| Category hero | Complete — `CategoryHeroSectionV2` from CMS banner (Typewriter + video/image) |
| Courses overview | Complete — Embedded category `packages` → full-card `CourseCardV2` → `/courses/[slug]`; tabs from `groups.subCategory1` + All; View all → `/courses?categoryId=`; discount % from price fields |
| Star faculty | Complete — `FacultyCardV2` from category-page `faculty[]` (same response as testimonials/FAQs) |
| Test series promo | Complete — `TestSeriesCardV2`; static catalog fallback while CMS `testSeries` is empty |
| Results & toppers | Complete — light stats + second marquee only at 15+ cards; short lists stay on one left-aligned row |
| Testimonials | Complete — 3-column vertical layout at 6+ items (2 per column); otherwise a single horizontal row |
| Stories / free resources / app promo / FAQ | Complete — category `GET api/website/resources?category=slug` after success stories; section hidden when empty |
| SEO intro copy | Partial (per-page metadata from JSON; longer SEO blocks TBD) |
| Taxonomy / switcher | Complete — public paths `/category/{slug}`; `/cat|mba|gdpi|…` permanent redirect |
| SEO structured data | Complete — Organization, category BreadcrumbList, FAQPage, forum DiscussionForumPosting / CollectionPage JSON-LD |

---

## Auth `/login` `/signup`

| Feature | Status | Notes |
|---------|--------|-------|
| Split-panel screen | Complete | Full-bleed left slides + `rodha-logo.webp`; desktop viewport lock, form-only scroll |
| Password signup | Complete | `POST api/auth/user/signup` via `/api/auth/signup`; +91 mobile field; 10 digits starting 6–9 |
| Password login | Complete | `POST api/auth/user/login` with `is_web: true` via `/api/auth/login`. Dual-role staff+student allowed by BE (no FE change). Session cookies are `Secure` only on HTTPS so plain-HTTP production hosts keep the session. |
| Forgot password | Complete | `/forgot-password` → `/api/auth/forgot-password` → `api/auth/user/forgot-password` |
| Reset password | Complete | `/reset-password` → `/api/auth/reset-password` → `api/auth/user/reset-password` (`email`/`token` query prefill) |
| Google | Complete (client) | GIS ID token → `/api/auth/google` → `api/auth/user/google` (not in Postman) |
| Session | Complete | httpOnly `rodha_access_token`; redirect `/account/dashboard`. Socket.IO handshake failure does not clear cookies (REST remains source of truth). |
| Account static data | Complete | `src/lib/account/types.ts` + `src/data/account/*` |
| Logout | Complete | `POST /api/auth/logout` clears cookie; header profile menu |

## Student Account `/account/*`

| Feature | Status | Notes |
|---------|--------|-------|
| Shell (sidebar + header + main) | Complete | `AccountShell` under `/account`; public chrome only in `(website)` layout |
| Scoped light/dark theme | Complete | `data-account-theme` + circular transition; no `html.dark` |
| Sidebar nav + mobile drawer | Complete | Products accordion, cart badge, Need Help; Escape/overlay close |
| Header chrome | Complete | Mobile search overlay, Ctrl+K, theme, live notifications dropdown (`student/list` + FCM hint), Forum link, Live Classroom (category Graphy origin), Buddy, profile/Logout |
| Settings stub | Complete | `/account/settings` placeholder card |
| Courses tabs | Complete | `/account/courses?tab=continue\|archived\|buy` (+ aliases); Continue/Buy search + Postman filters + mobile bottom sheet; Continue cards + Buy `CourseCardV2`; theme-aware pagination |
| Manage Packages | Complete | `/account/packages` enrolled list + search / `graphyCategories` / `graphySubCategory1` filters; upgrade quote + checkout BFF; `pendingUpgrade` Complete payment / Cancel on card + upgrade page |
| Archive courses | Complete | Archived tab + Archive / Restore (Undo) on cards and course detail |
| Email / mobile verification | Complete | OTP dialog; reminder before the deadline, blocking after it; profile badges; mobile is set by OTP only |
| Package add-ons | Complete | Types: course, Buddy, book, website package. Detail page: count CTA → `#package-addons` + Requires formula; checkout / cart / upgrade gate checkboxes via `dependencyGroups`; buy later on owned packages; upgrade respects `selected` then deps; My Orders + Retry delivery |
| Order invoices | Complete | Download Invoice on every paid order; PDF polled while generating; click with no PDF calls retry-fulfill, polls `/api/account/orders/:id/invoice` (3s, 60s cap) and opens it |
| Course detail (assigned) | Complete | `/account/courses/[courseId]` client island + BFF; progress, content-type tabs (not chapters), filters, paginated items → Graphy `takeUrl` rewritten to selected exam origin + SSO |
| Course switch requests | Complete (backend listing params pending) | Course detail CTA → options dialog → confirm with reason; `/account/course-changes` table with Cancel. API changes: `docs/API_CHANGES_COURSE_CHANGE_LISTING.md` |
| Test Series listing | Complete | `/account/test-series` `TestSeriesCardV2` grid + theme-aware pagination |
| Dashboard | Complete | Welcome, todayContents Live Classes, continue watching, recommended (Buy Now opens the package page with the checkout sidebar, `?checkout=1`; below `sm` horizontal scroll `min-w-[200px]`, coupon truncates + hover tooltip), progress ring, orders preview, quick links (Get Help → `/contact`) |
| Quick Content | Complete | `/account/content` tabs + search/filters + server pagination via Quick Actions API |
| Orders | Complete | `/account/orders` table + mobile cards; API pagination (`?page=`, 10 per page); product image fallback; **Refunded** when `refunds[]` or payment `REFUNDED`, with amount / status / date / Razorpay id / reason |
| Profile | Complete | `/account/profile` avatar; sidebar Complete registration CTA while incomplete; registration draft saved locally until submit; site-wide registration gate (dashboard poll, 1h reminder, overdue mandatory on account); 3-step dialog (A–F / G–J / K–N); passport photo JPG/PNG max 2 MB with submit re-check + field errors; View Profile → `/account/profile/detail`; email update stub, phone/state pencils, change password |
| Cart content | Complete | `/account/cart` computed summary, coupon, Continue to Pay UI, You May Also Like |
| Checkout | Complete | Coupon confetti on an applied code; `utm_*` cookie (server + client capture, replace-only, single source at pay) and checkout-only `stateName` (GPS or states dropdown, not the profile) forwarded on pay; GTM container when `NEXT_PUBLIC_GTM_ID` is set; paid success fires GTM `purchase` + Meta `Purchase` (`eventID purchase_<orderId>`, content name/ids/category from the package vertical); free enrolments fire Meta `FreeCourse` only; advanced matching from profile + guest checkout fields; post-Razorpay verify shows API fulfill errors (Graphy) + support hint instead of generic “could not confirm” |
| Checkout coupons (Promocodes) | Complete | Typed code `{ code }` (any code incl. bulk); dynamic heading when applied; Available offers via dialog CTA with Apply; 400/409 under input; 409 at pay → message + cart refresh |
| Request Discount (checkout) | Complete | `DiscountRequestCta` in checkout aside; approved discount copy points to Available offers; multi-promo codes merged into coupon list |
| Dashboard — My Discount Requests | Complete | Cards + detail drawer (proofs via 5-min signed link; `promocodes[]` listed), Resubmit dialog, `?discountRequestId=` deep link; hidden when empty |
| Responsive polish | Complete | Drawer, stacked grids, orders overflow-x inside table, mobile search |

## Course Listing `/courses`

| Feature | Status | Notes |
|---------|--------|-------|
| Canonical listing route | Complete | `/courses` beside existing `/courses/[slug]` detail |
| Dark hero | Complete | Category `GET api/website/course-banner`: eyebrow, title, highlight, description, image or YouTube. Hidden when the banner is missing or inactive; toolbar spacing stays intact |
| URL filters | Complete | Vertical tabs (`categoryId`, preferred cookie then MBA, no All); Sub category (`graphyCategories` / URL `type`); course type (`subCategory1`); faculty, subject, sort (Recommended = API `sortOrder`), search `q`; mobile Filter bottom sheet |
| Cards + pagination | Complete | `CourseCardV2`; 12 per page; MBA page 1 prepends static GDPI Plus/Pro; URL `Pagination` light |
| Stories + CTA | Complete | Category-scoped success stories (hidden if empty) then `CTABandV2Decorative` |

## Test Series Listing `/test-series`

| Feature | Status | Notes |
|---------|--------|-------|
| Canonical listing route | Complete | `/test-series` |
| Dark hero | Complete | Same listing hero + banner as courses; test-series copy |
| URL filters | Complete | Category chips, search, paid/free. Course type hidden (no `courseType` on test series). Missing `category` SSR-defaults to the preferred vertical |
| Cards + pagination | Complete | `TestSeriesCardV2` (category card); 10 per page |
| Stories + CTA | Complete | Success stories scoped to the listing category (hidden if empty); CTA primary Explore Courses |

## Course Detail `/courses/[slug]`

| Feature | Status |
|---------|--------|
| Canonical route + SSG | Complete (`/courses/[slug]`; nested category course URLs redirect) |
| Package Detail By Slug API | Complete (`getPackageBySlug` + mapper; empty sections hidden) |
| Course hero | Complete (dark hero, breadcrumb, highlights, faculty avatars; taught-by rows truncate on small screens) |
| Description (editor content) | Complete (`RichTextContent`: paragraphs, lists, links; hero / cards / SEO use plain text; static free-course link removed) |
| Sticky purchase card | Complete (Buy Now → checkout sidebar, guests included; checkout errors surfaced; View available offers CTA → dialog when logged in) |
| Curriculum accordion | Complete (`CourseCurriculumAccordion`; hidden when no modules) |
| Package add-ons | Complete (`#package-addons` carousel stays within the mobile viewport; swipe still reaches later cards) |
| Faculty for course | Complete (package `faculty[]` via `FacultyCardV2`; hidden when empty) |
| What's included + schedule | Complete (API benefits/schedule only; no invented defaults on package path) |
| Groups & channels | Complete (package `groups` / `channels` `{ id, name }` → `PackageCommunitiesSection`; hidden when empty) |
| Pricing / Plans section | Removed (purchase via sticky card only) |
| Testimonials | Complete (package testimonials; hidden when empty) |
| Related courses | Complete (`similarPackages` → `CourseCardV2` → `/courses/[slug]`) |
| FAQ | Complete (package FAQs; hidden when empty) |
| Floating enquiry | Complete (`LeadCaptureForm` light Enquire Now + mobile sticky; active categories only) |
| Course card discount % | Complete (derived from `price` / `discountedPrice` on `CourseCard` / `CourseCardV2`) |
| Request Discount | Complete (`DiscountRequestCta` under Buy Now — request / resubmit / `Under review — {SLA}` / approved incl. multi-promo copy; 4-type form dialog; hidden for logged-out visitors) |
| Package promocode list | Complete (CTA opens dialog with Best offer / saving / valid till; single applied chip on card; apply on checkout) |

---

## Content Pages

| Page | Status | Notes |
|------|--------|-------|
| About `/about` | Complete | CMS banner, journeys, impact stacks, galleries; empty sections hidden |
| Team `/team` | Complete | CMS banner, featured faculty, Loved Team galleries |
| Faculty listing `/faculty` | Complete | SSR list + URL filters stay on `#faculty-list`; CMS banner + featured. Missing `category` defaults to the preferred vertical; `category=all` shows every vertical |
| Faculty detail `/faculty/[slug]` | Complete | Nested CMS `{ faculty, packages }`; courses with `courseType` chips; empty sections hidden |
| Blog listing `/blog` | Complete | Unfiltered listing shows `isFeatured` post; filters All/MBA/IPMAT/SSC. Missing `category` SSR-defaults to the preferred vertical |
| Student results `/results` | Complete | `GET api/website/student-results`; `TopperCardV2`; 10 per page; optional `resultId`. Missing `category` SSR-defaults to the preferred vertical |
| Testimonials `/testimonials` | Complete | `GET api/website/testimonials`; light `TestimonialCardV2`; 6 per page. Missing `category` SSR-defaults to the preferred vertical |
| Success stories `/success-stories` | Complete | `GET api/website/success-stories`; `YoutubeStoryCard` + `StoriesModal`; 6 per page. Missing `category` SSR-defaults to the preferred vertical |
| Resource hub `/resources` | Complete | `GET api/website/resources`; API type filters; `general=true` for the general category; 8 per page. Missing `category` SSR-defaults to the preferred vertical |
| Blog detail `/blog/[slug]` | Complete | Related posts from `relatedBlogs`; BlogPosting JSON-LD with author |
| Contact `/contact` | Complete | Form posts through `/api/leads` → CMS contact + SMTP notify; category dropdown = active `categoriesAtom` only |
| FAQ `/faq` | Complete | 42 real FAQs; filters All/General/CAT/IPMAT/SSC/CLAT/Skill House. Missing `category` SSR-defaults to the preferred vertical |
| Privacy `/privacy-policy` | Complete | CMS HTML legal page + TOC from headings |
| Terms `/terms-and-conditions` | Complete | CMS HTML legal page |
| Refund `/refund-policy` | Complete | CMS HTML legal page |
| Disclaimer `/disclaimer` | Complete | CMS HTML legal page |
| Discussion Forum home `/discussion-forum` | Partial | GMAT-style group sections + more groups live; SEO metadata + CollectionPage JSON-LD; home Latest/Best Posts wait for `GET /feed` (`docs/discussion-api-gaps.md`) |
| Forum groups `/discussion-forum/groups` | Complete | `GET api/app/groups` search + pagination; search result pages `noindex,follow` |
| Forum group `/discussion-forum/[slug]` | Complete | Topic table, search, sort, pagination; pinned topic first (pin icon + tint) and admin tag chips; CollectionPage + BreadcrumbList JSON-LD; Likes/Views when API adds them |
| Forum topic `/discussion-forum/[slug]/[topic]` | Complete | SSR thread + DiscussionForumPosting JSON-LD; sitemap + article meta; Pinned + tag chips under title; reactions/edit/delete; topic-level likes pending API |
| Forum create topic `/discussion-forum/ask`, `/[slug]/ask` | Complete | `POST …/topics` `{ title, content, tags? }` with the forum's admin tag picker (hidden when none), login required; `noindex` |
| Upgrade promo codes `/account/packages/upgrade` | Complete | Typed / listed / remove coupon, re-quote, checkout passes `promocodeId` / `code` |
| Course change auto-approval | Complete | `mode` DIRECT / REQUEST CTA, outcome toasts, `isAutoApproved` history label |
| Forum study groups `/discussion-forum/study-groups[/id]` | Complete | Logged in. `group_chat` list + realtime chat, invite join, media per `canSendImage` / `canSendVideo`, voice notes (record + inline playback), polls (vote / change / remove, live counts), events (Going / Maybe / Not going, live counts, upcoming list in group info), report messages |
| Forum channels `/discussion-forum/channels[/id]` | Complete | Logged in. `broadcast_channel` list + read-only realtime feed with reactions (report action is groups-only) |
| Forum anonymity (doubt-forum topics only) | Complete | Topic authors and replies show as "Anonymous"; only the logged-in viewer sees their own name. Study groups and channels show real names |

---

## Forms

| Form | UI | Validation | Backend |
|------|----|------------|---------|
| ContactForm | Complete | Complete — required fields, 10-digit phone, alphabetic name | Complete — CMS contact via `/api/leads` + SMTP |
| LeadCaptureForm | Complete | Complete — same client rules as contact | Complete — same Route Handler |
| NewsletterSignup | Complete | Complete | Complete — SMTP `/api/leads` |

---

## SEO & Technical

| Item | Status |
|------|--------|
| Per-page metadata (basic) | Complete | `buildPageMetadata` + category JSON titles; canonicals on key routes |
| Open Graph / Twitter | Complete | Default `og-rodha.png`; blog/faculty use page images |
| JSON-LD schemas | Complete | Organization, WebSite, Breadcrumb, FAQPage, Person, BlogPosting, Course, WebPage, CollectionPage |
| sitemap.xml | Complete | `src/app/sitemap.xml/route.ts` index + `src/app/sitemaps/sitemap.ts` modules (static/categories/courses/faculty/blogs/forum/forum-topics) |
| robots.txt | Complete | `src/app/robots.ts` — allow public; disallow `/account/`, `/api/`, auth, health, legacy |
| HTML sitemap | Complete | `/sitemap` section-wise public page |
| Image alt / heading hierarchy | Partial |
| Favicon / site icons | Complete | `/favicon.png` (+ apple reuse); distinct apple-touch asset missing |

---

## Explicitly Out of Scope (Phase 2)

Do not mark these as remaining Phase 1 work: payments, full student dashboard, admin, search results page, mock tests page. The resource hub listing at `/resources` is a static shell until a resources API exists. Login `/login` and signup `/signup` were requested and are implemented (password APIs from Graphy collection under `api/auth/user/*`; Google backend path `api/auth/user/google` is not in Postman). Course listing `/courses` and test series listing `/test-series` are implemented. Header Test Series still points at mocks.rodha.co.in.
