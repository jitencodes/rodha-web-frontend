# Reusable Inventory

**Search this file and the codebase before creating anything new.**  
**Last updated:** 2026-12-31 (courses listing dynamic banner)

After adding a reusable component, hook, util, type, or asset, update this inventory.

---

## UI — `src/components/ui/`

| Component | File |
|-----------|------|
| Accordion | `Accordion.tsx` |
| AccentUnderline | `AccentUnderline.tsx` |
| AppImage | `AppImage.tsx` (next/image for rasters; plain img for SVG so the optimizer does not reject them) |
| BannerImageLink | `BannerImageLink.tsx` (wraps a hero banner image in a link when CMS `redirectUrl` is set; external → new tab) |
| AmbientBackground | `AmbientBackground.tsx` |
| Badge | `Badge.tsx` |
| Breadcrumb | `Breadcrumb.tsx` |
| Button | `Button.tsx` |
| Carousel | `Carousel.tsx` (arrow controls, responsive item sizing support, mouse drag, and native touch swipe; track is width-contained so slides do not expand the page) |
| ClampTooltip | `ClampTooltip.tsx` (line-clamp or single-line `truncate`; flips above/below on viewport space; portal tip) |
| HoverTooltip | `HoverTooltip.tsx` (custom hover/focus tooltip for controls; portaled; replaces native `title`) |
| CountdownTimer | `CountdownTimer.tsx` |
| Divider | `Divider.tsx` |
| DropdownSelect | `DropdownSelect.tsx` (optional `variant?: "dark" \| "light" \| "account"`, `prefixIcon`, `error`; `searchable` adds a filter input (prefix matches first, ↑/↓/Enter); menu portaled) |
| RichTextContent | `RichTextContent.tsx` (CMS editor HTML or plain text → sanitized, themed `.rich-text`; `variant?: "light" \| "account"`) |
| BottomSheet | `BottomSheet.tsx` (mobile slide-up panel; portaled; body scroll lock) |
| Input | `Input.tsx` (optional `variant?: "dark" \| "light"`; default dark) |
| CounsellingCtaButton | `CounsellingCtaButton.tsx` |
| Modal | `Modal.tsx` |
| Pagination | `Pagination.tsx` (optional `basePath`+`query` for URL-based navigation; `variant?: "dark" \| "light"`) |
| Rating | `Rating.tsx` |
| RevealGroup | `RevealGroup.tsx` |
| SearchInput | `SearchInput.tsx` (optional `variant?: "dark" \| "light"`; default dark) |
| Select | `Select.tsx` |
| Skeleton | `Skeleton.tsx` |
| Tag | `Tag.tsx` (optional `variant?: "dark" \| "light"`; light matches blog filter pills) |
| Textarea | `Textarea.tsx` (optional `variant?: "dark" \| "light"` and `prefixIcon`; default dark) |
| InfiniteMarquee | `infiniteMarquee.tsx` (loops only when items overflow; otherwise `align` start/center, default start, no clones) |
| HashAwareLink | `HashAwareLink.tsx` (same-page `#sectionId` links re-scroll when the hash is already in the URL; sticky header offset via `lib/hash-scroll.ts`) |

## Layout — `src/components/layout/`

| Component | File |
|-----------|------|
| Container | `Container.tsx` |
| Footer | `Footer.tsx` (no Success Stories; Free Resources → `/resources`) |
| CounsellingModalProvider | `CounsellingModalProvider.tsx` |
| FloatingCounsellingCta | `FloatingCounsellingCta.tsx` |
| Header | `Header.tsx` (click/tap profile menu Login/Dashboard on desktop + mobile; desktop chrome from `xl`/1280; Test Series → mocks.rodha.co.in; Free Resources → `/resources`) |
| ExamSwitcher | `ExamSwitcher.tsx` (`variant?: "website" \| "account"`; website: mouse hover / click-open, pointer outside-close; account: cookie + jotai + toggle) |
| MobileNav | `MobileNav.tsx` (scrollable full-height drawer until `xl`; Rodha Buddy CTA; mirrors header destinations) |
| SessionExpiryWatcher | `../providers/SessionExpiryWatcher.tsx` (client timer from `rodha_session_exp` JWT exp cookie → session-expired logout) |
| AccountManagePackagesToolbar | `../account/AccountManagePackagesToolbar.tsx` (search + graphyCategories / graphySubCategory1 filters for `/account/packages`) |
| PromotionalBanner | `PromotionalBanner.tsx` (API announcements; 3D flip; countdown when `endAt`) |
| PromoDialog | `PromoDialog.tsx` (once per 24h; vertical `promotional-banner` groups; carousel interval; IMAGE→link; VIDEO thumbnail→autoplay 1.5s; lead form when logged out) |
| PurchaseToast | `PurchaseToast.tsx` (bottom-left recent purchases shown one at a time, loops; auto-close + gap from env; 24h after manual close) |
| GlobalSearchDialog | `GlobalSearchDialog.tsx` (Ctrl/Cmd+K; quick links; entity-type filters; shimmer/stale-result loading; per-session result cache) |
| SiteFrame | `SiteFrame.tsx` (public `(website)` layout only; hides marketing chrome on `/login` and `/signup`) |
| StoriesModal | `VideoModal.tsx` (YouTube iframe modal for `YoutubeStoryCard` clicks) |

## Sections — `src/components/sections/`

| Component | File |
|-----------|------|
| CategoryHeroSection | `CategoryHeroSection.tsx` |
| CategoryLandingPage | `CategoryLandingPage.tsx` (CMS category page + JSON copy/themes; faculty from same payload as testimonials/FAQs; stories via `SuccessStoriesSection`; free resources via `CategoryFreeResourcesSection`) |
| CategoryIncludedSection | `category/CategoryIncludedSection.tsx` (What’s Included grid; IPMAT landing; copy from `data/category-included.ts`) |
| CategoryFreeResourcesSection | `category/CategoryFreeResourcesSection.tsx` (category-wise free resources grid after success stories; hidden when empty; View all → `/resources?category=`) |
| SuccessStoriesSection | `SuccessStoriesSection.tsx` (“Watch how they Did it.” marquee + `YoutubeStoryCard`; optional `viewAllHref`; hide when empty) |
| HtmlSitemapPage | `HtmlSitemapPage.tsx` (section-wise public sitemap links) |
| ListingHeroSection | `listing/ListingHeroSection.tsx` (dark listing hero: breadcrumb, optional eyebrow/accent/subtitle, image or YouTube media) |
| CategoryCoursesSlider | `CategoryCoursesSlider.tsx` (client island: data-driven courseType chips — hide bar when ≤1 type; existing course carousel) |
| LovedTeamSection | `LovedTeamSection.tsx` (full-width image-only carousel; autoplay 3s; team CTA assets) |
| CounsellingCtaAction | `CounsellingCtaAction.tsx` |
| CTABand | `CTABand.tsx` (optional `backgroundImage`, `titleAccent`, `secondaryOutline` for home variant; counselling `/contact` actions open modal) |
| CTABandV2 | `CTABandV2.tsx` (locked homepage full-bleed image CTA) |
| CTABandV2Decorative | `CTABandV2Decorative.tsx` (MBA image-left / content-right decorative variant; optional `tertiaryAction` e.g. Rodha Buddy; homepage unchanged) |
| CultureSection | `CultureSection.tsx` |
| AdvisorsSection | `AdvisorsSection.tsx` |
| FacultyFiltersBar | `FacultyFiltersBar.tsx` |
| FacultyHeroSection | `FacultyHeroSection.tsx` |
| FacultyDetailHeroSection | `FacultyDetailHeroSection.tsx` (dark 2-col hero + breadcrumb + stat cards) |
| FacultyInfoCardsSection | `FacultyInfoCardsSection.tsx` (3 light cards: About / Philosophy / Expertise) |
| FacultyCoursesSection | `FacultyCoursesSection.tsx` |
| FacultyAchievementsPublicationsSection | `FacultyAchievementsPublicationsSection.tsx` |
| FacultyReviewsVideosSection | `FacultyReviewsVideosSection.tsx` |
| FacultyResultsSection | `FacultyResultsSection.tsx` |
| FeaturedFacultySection | `FeaturedFacultySection.tsx` |
| FacultyWhySection | `FacultyWhySection.tsx` |
| HeroSection | `HeroSection.tsx` |
| HomeHeroShell | `home/HomeHeroShell.tsx` |
| HomePageBackground | `home/HomePageBackground.tsx` |
| HomePageBodyTheme | `home/HomePageBodyTheme.tsx` |
| HomeHeroSection | `home/HomeHeroSection.tsx` |
| HeroCounsellingForm | `home/HeroCounsellingForm.tsx` |
| HeroNeuralCanvas | `home/HeroNeuralCanvas.tsx` |
| HeroVideoEmbed | `home/HeroVideoEmbed.tsx` |
| HeroFloatingStats | `home/HeroFloatingStats.tsx` |
| HeroTrustMetrics | `home/HeroTrustMetrics.tsx` |
| HomeCategoriesSection | `home/HomeCategoriesSection.tsx` |
| HomeImpactSection | `home/HomeImpactSection.tsx` |
| ImpactGrowthTimeline | `home/ImpactGrowthTimeline.tsx` |
| ImpactGrowthBadge | `home/ImpactGrowthBadge.tsx` |
| ImpactTimelineAxisItem | `home/ImpactTimelineAxisItem.tsx` |
| ImpactStatBadge | `home/ImpactStatBadge.tsx` |
| ImpactStatsRow | `home/ImpactStatsRow.tsx` |
| HomeResultsSection | `home/HomeResultsSection.tsx` |
| HomeAppPromotionSection | `home/HomeAppPromotionSection.tsx` (Rodha Buddy + Rodha App cards; live Play Store / App Store URLs; optional eyebrow/title/description/className/mockupSrc) |
| LegalPageLayout | `LegalPageLayout.tsx` (CMS HTML + heading TOC) |
| LegalCmsPage | `LegalCmsPage.tsx` (shared legal route fetch + metadata) |
| LegalCmsPage | `LegalCmsPage.tsx` (shared legal route fetch + metadata) |
| ResultsStatsPanel | `ResultsStatsPanel.tsx` (optional `variant?: "dark" \| "light"`; default dark for other categories) |
| SectionHeader | `SectionHeader.tsx` |
| SectionHeaderV2 | `SectionHeaderV2.tsx` (locked homepage / MBA light headers) |
| TeamHeroSection | `TeamHeroSection.tsx` |
| TrustBar | `TrustBar.tsx` |
| AboutHeroSection | `about/AboutHeroSection.tsx` |
| AboutMissionVisionSection | `about/AboutMissionVisionSection.tsx` |
| AboutJourneyTimeline | `about/AboutJourneyTimeline.tsx` (horizontal on `md+`, vertical on mobile) |
| AboutDifferentiatorsSection | `about/AboutDifferentiatorsSection.tsx` |
| AboutImpactSection | `about/AboutImpactSection.tsx` |
| AboutMentorsSection | `about/AboutMentorsSection.tsx` (`FacultyCardV2` + `Carousel`; CAT faculty) |
| AboutTestimonialSection | `about/AboutTestimonialSection.tsx` |
| AboutFinalCtaSection | `about/AboutFinalCtaSection.tsx` |
| ContactHeroSection | `contact/ContactHeroSection.tsx` |
| ContactInfoStrip | `contact/ContactInfoStrip.tsx` |
| ContactOfficeSupportSection | `contact/ContactOfficeSupportSection.tsx` (Google Maps iframe) |
| ContactCtaSection | `contact/ContactCtaSection.tsx` |
| ContactFaqSection | `contact/ContactFaqSection.tsx` (`AccordionV2`) |
| ContactBuddyCtaSection | `contact/ContactBuddyCtaSection.tsx` |
| BlogHeroSection | `blog/BlogHeroSection.tsx` (dark banner, breadcrumb, optional `eyebrow` / `title` / `accent` / `description` / `breadcrumbLabel` / `imageSrc`; default image `/assets/images/blog/Blogs.png`) |
| BlogToolbar | `src/app/(website)/blog/BlogToolbar.tsx` (category pills + search; optional `basePath`, placeholders, `extraParams`) |
| ListingEmptyState | `listings/ListingEmptyState.tsx` (filtered listing empty state + clear link) |
| BlogCategories | `blog/BlogCategories.tsx` (category badge links to `/blog?category=…`; optional `activeCategory`) |
| ShareBlog | `blog/ShareBlog.tsx` (client; Copy Link, WhatsApp, Facebook, X, LinkedIn share buttons; `url`+`title` props) |
| CourseDetailPageView | `course/CourseDetailPage.tsx` (assembler for `/courses/[slug]`) |
| CourseHeroSection | `course/CourseHeroSection.tsx` (taught-by faculty rows shrink and truncate on small screens) |
| CourseDetailsCurriculumSection | `course/CourseDetailsCurriculumSection.tsx` (optional add-ons carousel + groups/channels, then Overview + Syllabus) |
| PackageCommunitiesSection | `course/PackageCommunitiesSection.tsx` (package `groups` / `channels` `{ id, name }` → forum space links; hidden when empty) |
| CourseCurriculumAccordion | `course/CourseCurriculumAccordion.tsx` |
| CourseFacultySection | `course/CourseFacultySection.tsx` |
| CourseIncludedScheduleSection | `course/CourseIncludedScheduleSection.tsx` |
| CoursePricingSection | `course/CoursePricingSection.tsx` |
| CourseTestimonialsSection | `course/CourseTestimonialsSection.tsx` |
| CourseRelatedSection | `course/CourseRelatedSection.tsx` (category-style course carousel + 3s autoplay) |
| CourseFaqSection | `course/CourseFaqSection.tsx` |
| CourseEnquireStickyBar | `course/CourseEnquireStickyBar.tsx` (mobile Enquire Now → enquiry modal) |
| ForumHeader | `discussion-forum/ForumHeader.tsx` (forum-only sticky header, scoped search, mobile nav drawer) |
| ForumPageLayout | `discussion-forum/ForumPageLayout.tsx` (async 3-column shell: sidebar / feed / right rail) |
| ForumSidebarNav | `discussion-forum/ForumSidebarNav.tsx` (Feed, collapsible Groups, See more) |
| ForumTopicTable | `discussion-forum/ForumTopicTable.tsx` (light zebra topic table with author avatar; pinned row tint + pin icon; Likes/Views columns only when API data exists) |
| ForumViewerProvider / ForumPersonName / useForumPerson | `discussion-forum/ForumViewer.tsx` + `lib/forum/anonymity.ts` (doubt-forum anonymity: everyone "Anonymous" except the logged-in viewer; `ForumAvatar` accepts `userId` for the same rule. Study groups / channels pass name + photo as usual) |
| ForumTopicBadges | `discussion-forum/ForumTopicBadges.tsx` (Pinned pill + `#tag` chips for forum topics; `maxTags` collapses extras into `+N`; renders nothing when empty) |
| ForumGroupSection / ForumGroupList | `discussion-forum/ForumGroupSection.tsx` (accordion: header click collapses topics), `ForumGroupList.tsx` |
| ForumRightRail | `discussion-forum/ForumRightRail.tsx` (Latest / Best Posts from API-ranked lists) |
| ForumTopicThread | `discussion-forum/ForumTopicThread.tsx` (GMAT post view, nested replies, reactions, edit/delete) |
| ForumPageHeading / ForumSearchForm / ForumErrorState | `discussion-forum/*` (title + Create Topic, search-as-you-type form with styled clear button, retry panel) |
| ForumSpaceEmptyState | `discussion-forum/ForumSpaceEmptyState.tsx` (no groups / channels onboarding with Explore courses + Contact support; no-results variant) |
| toForumDisplayHtml / renderForumMath | `lib/forum/display.ts`, `lib/forum/math.ts` (sanitize forum HTML, then render LaTeX with KaTeX) |
| ForumMathFormulaDialog | `discussion-forum/ForumMathFormulaDialog.tsx` (Insert equation: MathLive input, Inline/Block, quick inserts, KaTeX preview) |
| ForumSearchResults / search-pending | `discussion-forum/ForumSearchResults.tsx`, `lib/forum/search-pending.ts` (shimmer while a forum search loads) |
| ForumPollCard / ForumEventCard | `discussion-forum/ForumPollCard.tsx`, `ForumEventCard.tsx` (group chat polls and events; state helpers in `lib/forum/poll-event-state.ts`, time helpers in `lib/forum/events.ts`) |
| ForumReportDialog / useReportedMessages | `discussion-forum/ForumReportDialog.tsx` (report reasons + remark; hides Report after reporting in this session) |
| useNow | `hooks/useNow.ts` (ticking current time; null during SSR / hydration) |
| ForumVoiceNotePlayer | `discussion-forum/ForumVoiceNotePlayer.tsx` (inline audio player for voice notes / audio attachments; one plays at a time) |
| useVoiceRecorder / voice-note | `hooks/useVoiceRecorder.ts`, `lib/forum/voice-note.ts` (mic recording → 16 kHz mono WAV upload) |
| useDebouncedSearchNavigation | `hooks/useDebouncedSearchNavigation.ts` (debounced `?q=` navigation for GET search pages) |
| ForumSpaceChat | `discussion-forum/ForumSpaceChat.tsx` (study group chat / channel feed: realtime, paging, reactions, edit/delete, members panel) |
| ForumChatComposer | `discussion-forum/ForumChatComposer.tsx` (chat input, Enter to send, photo / video / file per group permissions, paste + drop) |
| ForumAttachments / ForumAttachmentTray | `discussion-forum/ForumAttachments.tsx` (image grid + lightbox, video player, file chips), `ForumAttachmentTray.tsx` (picked-file previews) |
| ForumSpaceList / ForumSpaceMembers / ForumSpaceJoinCard | `discussion-forum/*` (space rows, searchable roster with role badges, invite join card) |
| ForumSpaceListPage / ForumSpaceDetailPage | `discussion-forum/*` (shared server bodies for the study-group and channel routes) |

## Cards — `src/components/cards/`

| Component | File |
|-----------|------|
| AdvisorCard | `AdvisorCard.tsx` |
| BlogCard | `BlogCard.tsx` (`variant?: "overlay" \| "article"`; overlay = dark legacy homepage card; article = light listing/detail card with category link, calendar/clock meta) |
| CourseCard | `CourseCard.tsx` |
| CourseCardV2 | `CourseCardV2.tsx` (MBA light poster cards; optional `href`; optional `ctaLabel`, default "View Details") |
| CoursePurchaseCard | `CoursePurchaseCard.tsx` (sticky enrol card: thumbnail, price, add-ons count CTA, Buy Now, optional offers CTA + Request Discount when logged in) |
| PackageAddonsCta | `PackageAddonsCta.tsx` (compact count + line + View → `#package-addons`) |
| PackageAddonCard | `PackageAddonCard.tsx` (display card for a package add-on in the detail carousel) |
| PackagePromocodeOffers | `PackagePromocodeOffers.tsx` (client: View available offers CTA → Modal; `variant` website\|account; account supports Apply) |
| PricingPlanCard | `PricingPlanCard.tsx` (light pricing tier card; optional Most Popular) |
| ExamCard | `ExamCard.tsx` (optional `onCounsellingSelect` opens modal instead of category link) |
| FacultyCard | `FacultyCard.tsx` |
| FacultyCardV2 | `FacultyCardV2.tsx` (up to two API subjects, `+n` remainder, designation when subjects are empty; no title fallback) |
| FacultyExpertCard | `FacultyExpertCard.tsx` |
| FacultyListingCard | `FacultyListingCard.tsx` |
| FacultyStatCard | `FacultyStatCard.tsx` (dark hero stat; `FacultyIcon` / react-icons) |
| FacultyInfoCard | `FacultyInfoCard.tsx` (light-theme card; quote variant) |
| FacultyCourseCard | `FacultyCourseCard.tsx` (light-theme; `FacultyIcon`) |
| FacultyAchievementCard | `FacultyAchievementCard.tsx` (light-theme + trophy illustration) |
| FacultyPublicationCard | `FacultyPublicationCard.tsx` (light-theme publication rows) |
| FacultyReviewCard | `FacultyReviewCard.tsx` (light-theme review list) |
| FacultyVideoCard / FacultyVideosPanel | `FacultyVideoCard.tsx` (light-theme; play via `FacultyIcon`) |
| FacultyResultStatCard | `FacultyResultStatCard.tsx` (orange value + optional description) |
| FeatureCard | `FeatureCard.tsx` |
| LeadershipCard | `LeadershipCard.tsx` |
| ResourceCard | `ResourceCard.tsx` |
| ResultStatCard | `ResultStatCard.tsx` |
| TestimonialCard | `TestimonialCard.tsx` |
| TestSeriesCard | `TestSeriesCard.tsx` |
| TestSeriesCardV2 | `TestSeriesCardV2.tsx` (MBA light theme; optional full-card poster image) |
| TopperCard | `TopperCard.tsx` |
| TopperCardV2 | `TopperCardV2.tsx` (homepage + category results; CAT percentile, IPMAT AIR rank, or Achiever/Topper placeholder) |
| TopperCardAlternate | `TopperCardAlternate.tsx` |
| ValuePropCard | `ValuePropCard.tsx` |
| ResourceCard | `ResourceCard.tsx` (API thumbnail, type badge, category, title, description) |
| YoutubeStoryCard | `YoutubeStoryCard.tsx` (YouTube thumbnail + student/subtitle; opens `StoriesModal`) |

## Forms — `src/components/forms/`

| Component | File |
|-----------|------|
| ContactForm | `ContactForm.tsx` (light/dark `variant`; +91 phone chrome matching counselling; prefix icons; stub submit) |
| LeadCaptureForm | `LeadCaptureForm.tsx` (optional light variant, defaultExam, exam year, custom CTA — course Enquire Now) |
| NewsletterSignup | `NewsletterSignup.tsx` |
| StateSelectField | `StateSelectField.tsx` (loads `/api/states/dropdown`; wraps searchable `DropdownSelect`) |

## Auth — `src/components/auth/`

| Component | File |
|-----------|------|
| AuthScreen | `AuthScreen.tsx` (login/signup form island; +91 phone; Google; no Apple) |
| AuthBannerSlider | `AuthBannerSlider.tsx` (full-bleed slides of `login-banner.png` + `rodha-logo.webp`) |
| GoogleContinueButton | `GoogleContinueButton.tsx` (GIS overlay + styled Continue with Google) |

## Account — `src/components/account/`

| Component | File |
|-----------|------|
| AccountShell | `AccountShell.tsx` (fixed sidebar + header; mobile drawer; wraps theme + `AccountUserProvider` / `userAtom`) |
| AccountSidebar | `AccountSidebar.tsx` (nav accordion incl. Manage Packages, Need Help) |
| PackageUpgradeCheckoutClient | `PackageUpgradeCheckoutClient.tsx` (upgrade quote summary + free/Razorpay pay; reuses location/UTM dialogs) |
| CheckoutDrawer | `checkout/CheckoutDrawer.tsx` (right sidebar: guest details → sign in → checkout; `PackageCheckoutProvider` / `usePackageCheckout` open it from any Buy Now) |
| CheckoutPanel | `checkout/CheckoutPanel.tsx` (`layout` page\|drawer; state in `useCheckout`, blocks in `CheckoutSections`) |
| payment-errors | `lib/checkout/payment-errors.ts` (`resolvePostPaymentFailure` / Graphy fulfill vs unconfirmed copy + support hint) |
| AddonPicker | `checkout/AddonPicker.tsx` (selectable add-on rows; checkout + upgrade; dependency-gated) |
| addon dependencies | `lib/api/modules/addons/dependencies.ts` (`isAddonCheckboxEnabled`, `nextAddonSelection`, `pruneInvalidAddonSelection`, formula) |
| usePayGate | `checkout/usePayGate.tsx` (mobile by OTP + state steps before payment; checkout + upgrade) |
| PackageAddonsButton | `checkout/PackageAddonsButton.tsx` (buy add-ons for an owned package) |
| OrderRetryDelivery | `OrderRetryDelivery.tsx` (retry a failed delivery) |
| OrderInvoiceButton | `OrderInvoiceButton.tsx` (paid-order invoice: background poll while the PDF generates; click → retry-fulfill + poll, then open) |
| PendingUpgradeNotice | `PendingUpgradeNotice.tsx` (unpaid upgrade: Complete payment via resume → Razorpay → verify, or Cancel; `compact` for Manage Packages cards) |
| AccountHeader | `AccountHeader.tsx` (search dialog, Ctrl+K, theme toggle, notifications dropdown, Live Classroom, profile/Logout) |
| AccountNotificationsDropdown | `AccountNotificationsDropdown.tsx` (Bell + list from `/api/account/notifications`; FCM unread hint) |
| CourseChangeCta / CourseChangeDialog | `course-changes/*` (request a course change; disabled with a reason when blocked) |
| CourseChangeRequestsTable | `course-changes/CourseChangeRequestsTable.tsx` (history + Cancel) |
| AccountContinueWatchingCard `action` / `secondaryAction` | `action` replaces View with a custom CTA and hides progress / links; `secondaryAction` sits beside View |
| AccountLiveClassCard | `AccountLiveClassCard.tsx` (todayContents / productContents; Graphy SSO open) |
| AccountLiveClassesSection | `AccountLiveClassesSection.tsx` (hides when empty) |
| AccountQuickActionTiles | `AccountQuickActionTiles.tsx` (Continue Watching → Quick Content types) |
| AccountContentTypeTabs | `AccountContentTypeTabs.tsx` (Videos/Quizzes/PDFs/Live/Assignments; no All) |
| AccountQuickContentToolbar | `AccountQuickContentToolbar.tsx` (search outside sheet; completion/live/result filters) |
| AccountThemeProvider | `AccountThemeProvider.tsx` (`data-account-theme`; localStorage; circular transition) |
| AccountUserProvider | `providers/AccountUserProvider.tsx` (Jotai store + hydrate `userAtom` from `/auth/me`) |
| UpdateStateDialog | `UpdateStateDialog.tsx` (state only; BFF `PATCH /api/account/state` → `api/auth/me/details`) |
| RegistrationDialog | `RegistrationDialog.tsx` (3-step student registration A–F / G–J / K–N; masters from GET registration; BFF `POST /api/account/registration` multipart; deadline/overdue banner) |
| StudentGateProvider | `StudentGateProvider.tsx` (email → mobile → registration gate; polls `/api/account/gate-status`; 1h dismiss reminder; overdue blocks `/account`; mounts on SiteFrame + AccountShell; `requestStudentGateCheck()` re-checks) |
| VerifyContactDialog | `VerifyContactDialog.tsx` (email / mobile OTP: send, enter, resend; used by the gate, pay gate and profile) |
| OtpField / OtpResend | `forms/OtpField.tsx` (code input + resend line; `useResendCooldown`) |
| CourseArchiveButton | `CourseArchiveButton.tsx` (Archive / Restore with Undo; `variant` card \| header) |
| ProfileDetailView | `ProfileDetailView.tsx` (read-only registration detail: hero card, personal/contact/address, Academics / Work / Books tabs) |
| Account form controls | `forms/AccountTextField`, `AccountSelect` / `AccountMultiSelect` (searchable `react-select` + `accountReactSelectStyles` orange theme), `AccountRadioGroup`, `AccountCheckbox`, `AccountDateField`, `AccountFileUpload` (passport-photo defaults; `accept` / `validate` / `uploadLabel` / `existingFileName` for documents), `AccountFieldShell`; styles in `accountFieldStyles`; menu portal helper `src/lib/account/portal-parent.ts` |
| EmailUpdateRequestDialog | `EmailUpdateRequestDialog.tsx` (request email update; stub BFF `POST /api/account/email-update-request`) |
| CheckoutLocationDialog | `CheckoutLocationDialog.tsx` (checkout-only state from GPS or states dropdown; does not update the profile) |
| RequireStateGate | `RequireStateGate.tsx` (blocking dialog for a missing state) |
| AccountPagination | `AccountPagination.tsx` (URL `Pagination` variant from account theme) |
| AccountContinueWatchingCard | `AccountContinueWatchingCard.tsx` (Time Spent / Valid Till / Language in body; progress + Continue CTA) |
| AccountContinueCoursesToolbar | `AccountContinueCoursesToolbar.tsx` (Continue tab search/filters + Reset Filters + mobile BottomSheet) |
| useEnrollmentRefresh | `src/hooks/useEnrollmentRefresh.ts` (silent enrollments refresh on mount + 4 min) |
| AccountBuyCoursesToolbar | `AccountBuyCoursesToolbar.tsx` (Buy tab package search/filters + mobile BottomSheet) |
| AccountCourseDetailHeader | `course-detail/AccountCourseDetailHeader.tsx` |
| AccountCourseProgressCard | `course-detail/AccountCourseProgressCard.tsx` |
| AccountCourseContentTypeNav | `course-detail/AccountCourseContentTypeNav.tsx` (drag-scroll content-type tiles) |
| AccountCourseContentToolbar | `course-detail/AccountCourseContentToolbar.tsx` |
| AccountCourseContentCard | `course-detail/AccountCourseContentCard.tsx` |
| AccountCourseDetailClient | `course-detail/AccountCourseDetailClient.tsx` (client fetch via account course BFF + SSO) |
| AccountRecommendedCard | `AccountRecommendedCard.tsx` (price/discount; optional `showCta` for dashboard vs cart) |
| WelcomeBanner | `WelcomeBanner.tsx` (dashboard greeting + orange name + illustration) |
| AccountSectionHeader | `AccountSectionHeader.tsx` (section title + View All link) |
| LearningProgressCard | `LearningProgressCard.tsx` (donut + completed/in-progress/not-started) |
| OrdersPreviewCard | `OrdersPreviewCard.tsx` (dashboard My Orders preview; Refunded badge when the order was refunded) |
| QuickLinksCard | `QuickLinksCard.tsx` (dashboard quick links) |
| AccountOrdersList | `AccountOrdersList.tsx` (desktop table + mobile cards; payment status badges; refund amount/status/date/reason when the order was refunded) |
| AccountProfilePanel | `AccountProfilePanel.tsx` (avatar summary, Complete registration / View Profile, email + mobile verify, state pencil, change password) |
| CartPageClient | `CartPageClient.tsx` (cart/coupon state, recommended rail) |
| CartItemCard | `CartItemCard.tsx` (line item + remove) |
| CartOrderSummary | `CartOrderSummary.tsx` (sticky totals, coupon, Continue to Pay) |
| AccountThemedPortal | `AccountThemedPortal.tsx` (portals overlays to `body` inside `.account-shell`; follows account theme, light on website pages) |
| DiscountRequestCta | `discount-requests/DiscountRequestCta.tsx` (Request Discount button/status per package; `variant` website | account) |
| DiscountRequestDialog | `discount-requests/DiscountRequestDialog.tsx` (config-driven discount form, submit + resubmit, multipart BFF) |
| DiscountRequestsSection | `discount-requests/DiscountRequestsSection.tsx` (dashboard list + drawer + `?discountRequestId=` deep link) |
| DiscountRequestDetailDrawer | `discount-requests/DiscountRequestDetailDrawer.tsx` (right drawer: details, proofs via signed link) |
| DiscountRequestStatusBadge / DiscountValidityCountdown | `discount-requests/*` (status pill on `--account-status-*` tokens; "Expires in …" for inclusive IST `validTill`) |
| account-theme.css | Account-scoped CSS variables (light/dark; welcome/status/progress tokens) |

## Hooks — `src/hooks/`

| Hook | File |
|------|------|
| useCountdown | `useCountdown.ts` |
| useSelectedWebsiteCategory | `useSelectedWebsiteCategory.ts` (cookie + jotai selected exam vertical for public + account headers / APIs / courses default) |
| FCM helpers | `src/lib/firebase/config.ts`, `messaging.ts` — web push token + SW registration |
| FcmProvider | `providers/FcmProvider.tsx` (logged-in FCM register via `/api/account/fcm-token`; foreground → `rodha:fcm-message`; no-op without Firebase env) |
| useForumAttachments | `useForumAttachments.ts` (validated picked files + preview URLs for forum composers) |
| useGroupChatRealtime | `useGroupChatRealtime.ts` (Socket.IO room events + typing for one study group / channel) |
| useCounsellingModal | `useCounsellingModal.ts` |
| useInView | `useInView.ts` |
| useRegistrationIncomplete | `useRegistrationIncomplete.ts` (true until registration is submitted, required or not) |
| useResendCooldown | `useResendCooldown.ts` (seconds until an OTP can be resent) |

## Lib — `src/lib/`

| Module | File | Role |
|--------|------|------|
| constants | `constants.ts` | Site config, categories, trust metrics, value props |
| app-store-links | `app-store-links.ts` | Buddy (shared) + Rodha app (per vertical) Play/App Store URLs from env |
| packages/buy-now | `packages/buy-now.ts` | Package detail/buy/view hrefs + `packagePurchaseCtaLabel` (Buy Now / Enroll free / View Course) |
| graphy accounts | `graphy/accounts.ts` | Multi-account Graphy origins, dashboard URL, takeUrl host rewrite, SSO open helpers |
| forum reactions | `hooks/useForumReactions.ts`, `sections/discussion-forum/ForumMessageReactions.tsx` | Master-driven reaction picker + chips for chat/topic |
| rich-text | `rich-text.ts` | `toSafeRichHtml` (strips scripts / handlers / inline styles; external links open in a new tab), `htmlToPlainText` (cards, hero, SEO) |
| api client | `api/client.ts`, `api/env.ts`, `api/types.ts`, `api/query.ts` | Shared `apiGet` / `apiGetOrNull` / `apiPost`, env, envelope |
| api announcements | `api/modules/announcements/*` | Active announcements service + mapper |
| api banners | `api/modules/banners/*` | Shared `mapWebsiteBanner` (video over image; `overline`/`eyebrow` and `titleHighlights`/`highlight` aliases). `getCourseListingBanner` → `GET api/website/course-banner` for `/courses` |
| api categories | `api/modules/categories/*` | Active categories + category page mapper (faculty/testimonials/stories/FAQs/courses) |
| api courses | `api/modules/courses/*` | Shared `mapCourses` + `mapCourseType` for static slider chips |
| api faculty | `api/modules/faculty/*` | Listing + by-slug; reuses course/faculty card mappers |
| forum paths / sidebar / rail | `forum/paths.ts`, `forum/sidebar.ts`, `forum/rail.ts` | Forum route builders, sidebar groups loader, `buildForumRail` (API latest/trending topics → linked rail items) |
| forum attachments / sanitize / route errors | `forum/attachments.ts`, `forum/sanitize.ts`, `forum/route-errors.ts` | Attachment type / size / permission rules, allowlist HTML sanitizer, BFF error mapping (403 → 422) |
| api subjects | `api/modules/subjects/*` | Faculty listing subject filter |
| api about | `api/modules/about/*` | About banner, journeys, stacks, galleries |
| api team | `api/modules/team/*` | Team banner, featured faculty, galleries |
| api legal | `api/modules/legal/*` | Legal HTML + TOC from headings |
| api contact | `api/modules/contact/*` | CMS contact POST (proxied by `/api/leads`) |
| api auth | `api/modules/auth/*` | Student signup/login/google; session mapped; cookie set in Route Handlers |
| api notifications | `api/modules/notifications/*` | Student list + FCM register/unregister; BFF `/api/account/notifications`, `/api/account/fcm-token` |
| api student orders | `api/modules/student/orders/*` | My Orders list/detail; maps `refunds[]` + `payments[].refundedAmount` |
| api home | `api/modules/home/*` | Get Home service + homepage view-model mapper |
| content-listings | `content-listings.ts` | Shared listing query and pagination query for results, testimonials, stories, and resources. Pagination keeps `category=all` when All is selected |
| course-filters | `course-filters.ts` | Course type chips/dropdowns + paid/free helpers (`isCourseFree`, `isTestSeriesFree`) |
| course-sort | `course-sort.ts` | Packages listing sort presets. Default **Recommended** omits `sortBy`/`sortOrder` so API `sortOrder` is kept |
| hash-scroll | `hash-scroll.ts` | Same-page hash scroll with sticky `.site-header` offset |
| website-category-preference.server | `api/website-category-preference.server.ts` | SSR preferred category id/slug; `resolvePublicListingCategorySlug` / `resolvePublicListingCategoryId` for listing defaults |
| session-cookie | `auth/session-cookie.ts` | httpOnly `rodha_access_token` apply/clear helpers |
| email/* | `email/config.ts`, `email/send.ts`, `email/parse-lead.ts`, `email/templates/lead-notification.ts` | SMTP + light Rodha lead email template |
| api blogs | `api/modules/blogs/*` | Listing + by-slug; `isFeatured` + `relatedBlogs` |
| form-validation | `form-validation.ts` | Name/phone/email/exam/message + password/confirm validators |
| account types | `account/types.ts` | Student dashboard models (user, continue watching, cart, orders, profile, widgets) |
| account cart totals | `account/cart-totals.ts` | `computeCartTotals` / `formatCartMoney` for cart summary |
| account pagination | `account/pagination.ts` | `paginateItems`, `parseCoursesTab` (continue/buy + aliases), page size 6 |
| course content filters | `account/course-content-filters.ts` | Quick Action types (incl. assignments), `parseQuickActionType`, completion/live/result/sort enums + labels |
| submit-lead | `submit-lead.ts` | Client helper → `POST /api/leads` (optional `promotionalBannerId`) |
| api promotional-banner | `api/modules/promotional-banner/*` | Vertical groups + `mapPromotionalBannerGroups` / `promotionalBannerIdForCategory` |
| tracking purchase | `tracking/purchase.ts`, `tracking/pending-purchase.ts` | Pending checkout payload + once-per-order GTM purchase (paid only) |
| tracking meta-user | `tracking/meta-user.ts` | Advanced matching fields + package-vertical `content_category` (IPMAT stays IPMAT) |
| MetaPixel | `components/providers/MetaPixel.tsx`, `MetaUserSync.tsx` | Pixel bootstrap, `setMetaUserData`, `trackMetaPurchase` / `trackMetaFreeCourse` |
| faculty-icons | `faculty-icons.tsx` | `FacultyIcon` — maps JSON icon keys to `react-icons` glyphs |
| initials | `initials.ts` | `getInitials(name)` for avatar fallbacks |
| structured-data | `structured-data.ts` | Server-rendered JSON-LD helpers (Organization, WebSite, Breadcrumb, FAQ, Person, BlogPosting, Course, WebPage, CollectionPage, DiscussionForumPosting) |
| seo | `seo.ts` | `buildPageMetadata` (+ `noIndex` / `noIndexFollow`, truncated descriptions) + `DEFAULT_OG_IMAGE` for canonical/OG/Twitter |
| sitemap-entries | `seo/sitemap-entries.ts` | Modular XML sitemap builders (incl. `forum` / `forum-topics`) + HTML sitemap groups |
| forum seo-jsonld | `forum/seo-jsonld.ts` | Breadcrumb + CollectionPage / DiscussionForumPosting builders for public forum pages |
| types | `types.ts` | Shared domain types |
| utils | `utils.ts` | `cn()` helper |

## Data — `src/data/`

| Module | File |
|--------|------|
| account | `account/` — `user`, `dashboard`, `continue-watching`, `courses`, `test-series`, `orders`, `cart`, `recommended`, `profile`, `profile-options` (enum-only registration constants + `examYearSelectOptions` / `profileTargetYearOptions`: current→current+3); registration helpers in `src/lib/account/registration-form.ts`; local draft persistence (localStorage values + IndexedDB passport photo) in `src/lib/account/registration-draft.ts`; passport photo rules (2 MB, JPG/PNG only) in `src/lib/account/passport-photo.ts`; registration API module `src/lib/api/modules/student/registration/` |
| blog | `blog.ts` |
| about | `about.ts` |
| contact | `contact.ts` (page-only channels/address; does not replace Footer `CONTACT_INFO`) |
| category-landings | `category-landings.json` + `category-landings.ts` (SoT for all five category landings; `getListedResults` / `getListedTestimonials` / `getListedStories`) |
| resources | `src/lib/api/modules/resources` (resource hub listing) |
| category-landing-defaults | `category-landing-defaults.ts` (`buildCategoryLandingFallback`, `withCategoryLandingDefaults` — name-based chrome for CMS categories without JSON) |
| course-details | `course-details.ts` (course detail resolver: slug lookup, defaults, faculty, related, FAQs) |
| courses | `courses.ts` (homepage / legacy) |
| static-gdpi-courses | `static-gdpi-courses.ts` (MBA listing GDPI Plus/Pro cards + enrol URLs) |
| faculty | `faculty.ts` (real profiles only; `selectFacultyReviews`, `getCoursesForFaculty`, `withFacultyDetailDefaults`) |
| faq | `faq.ts` |
| legal | `legal.ts` |
| navigation | `navigation.ts` |
| results | `results.ts` (homepage / legacy) |
| team | `team.ts` |
| home-impact | `home-impact.ts` |
| testimonials | `testimonials.ts` (homepage / legacy) |

---

## Public Assets — `public/assets/`

### Icons (`icons/`)
menu, close, chevron-down/left/right, search, user, faculty, ai-buddy, practice, guidance, top-faculty, mentorship, result-oriented, ai-powered, test-series, community, clock, video, book, users, star, star-half, star-outline, instagram, facebook, twitter, linkedin, youtube, phone, email, location, whatsapp, calendar, download, external-link, arrow-right, check, info, heart, play, quote, cat-icon, ipmat-icon, gdpi-icon, clat-icon, **playstore-svgrepo-com.svg** (full-colour Play Store badge)

### Images (`images/`)
rodha-logo.webp (official brand), rodha-logo.svg, rodha-logo-white.svg, rodha-logo-orange.svg, rodha-icon.svg  
**Hero:** hero/hero-home.png (homepage), hero/hero-main.jpg, hero/cat-hero.jpg  
**Exam 3D icons:** images/icons/cat-icon-3d.png, ipmat-icon-3d.png, gdpi-icon-3d.png, clat-icon-3d.png  
**Result stat icons:** images/icons/selection.png, images/icons/rank.png, images/icons/CAT-icon.png  
**Test series / CAT hero icons:** images/icons/ts-mocks.png, ts-sectional.png, ts-topic.png, ts-mini-mocks.png  
**Profiles (cutouts):** images/profiles/male-1..6.png, female-1..4.png (faculty, course, topper)  
**App promotion:** `app promotion/app mockup.png` (Rodha Buddy), `app promotion/mock_app_mockup.png` (Rodha App)  
**Faculty listing hero:** `images/faculty/listings page/hero-faulty.png`  
**Faculty detail:** `images/faculty/detail/results-podium.png` (results banner); achievements reuse `images/icons/rank.png`; hero decoration reuses listing `hero-faulty.png`  
**Courses / faculty / results / blog:** JPG assets under `images/courses`, `images/faculty`, `images/results`, `images/blog` (legacy)  
**Catalog listing hero:** `images/courses/courses-hero.png` (courses listing). Test series listing still uses `images/courses/banner/banner.png`. Blog listing hero: `images/blog/Blogs.png`.  
**Static GDPI cards:** `images/courses/gdpi/gdpi-plus-program.jpg`, `gdpi-pro-program.jpg` (MBA `/courses` listing)  
**Auth banner:** `auth/login-banner.png` (login/signup left panel)  
**CAT 2025 students:** 46 optimized WebP portraits under `images/category/cat/students/`, named by student slug and shared by result/testimonial records  
**IPMAT 2026 students:** 16 optimized WebP portraits under `images/category/ipmat/students/`, used on the IPMAT landing and homepage IPMAT results carousel  
**Placeholders:** hero-illustration, course-thumbnail, faculty-avatar, blog-thumbnail, topper-photo  
**Meet the Team (`images/meet the team/`):**  
- Hero: `team hero.png`  
- CTA: `Cta-left.png`  
- Icons (`icons/`): `hero-faculty.png`, `hero-experience-star.png`, `hero-student.png`, `culture-student-first.png`, `culture-integrity.png`, `culture-exelence.png`, `culture-collaborate.png`, `advisor-quote.svg`  
- Legacy SVG variants also present under `icons/`  
- Profiles: reuse `images/profiles/male-*.png`, `female-*.png` for leadership / faculty / advisors  
- Reuse global: `/assets/icons/linkedin.svg` (leadership cards)

### Backgrounds
hero-glow.svg, section-glow.svg, footer-gradient.svg, **backgrounds/home-cta-bg.png** (homepage footer CTA band)

### Patterns
dot-grid.svg, noise-texture.svg

### Shapes
blob-orange.svg, circle-gradient.svg, curved-divider.svg, ring-decoration.svg

---

## Design System Utilities (CSS)

Defined in `src/app/globals.css`: ... `body.home-gradient-page`, `.home-page-canvas`, `.home-page-canvas-glow`, `.home-on-light`, `.home-section-light`, `.home-light-heading`, `.home-light-body`, `.home-light-muted`, `.site-header`, `.impact-milestone-pill`, `.impact-stat-badge`, ...
