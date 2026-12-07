# FE integration — Nov 30 API changes

Covers the last two backend commits:

1. `feat: enhance user and banner models…` — upgrade promos, banners headings, package rich text, faster students dropdown
2. `refactor: replace website_subjects with masters subjects…` — website subjects CMS removed; links use masters `subjects`

**Postman (import, choose Replace):**  
`postman/Rodha_Nov30_API_Changes_FE.postman_collection.json`  
Import with `postman/Rodha_Local.postman_environment.json`. Set `studentAccessToken` / `adminAccessToken`.

Base URLs:

| Area | Base |
|------|------|
| Student website | `{API_ORIGIN}/rodha/api/website/student` |
| Public website | `{API_ORIGIN}/rodha/api/website` |
| Website admin | `{API_ORIGIN}/rodha/api/website/admin` |
| Masters | `{API_ORIGIN}/rodha/api/masters` |

Success envelope: `{ success, message, data, timestamp }`. Errors: `{ success: false, message, errors }`.

---

## 1. Package upgrade — apply / change promo codes

### What changed

On upgrade, the **best auto-apply coupon** is still applied by default. Students can now:

- list other coupons for the **target** package
- preview payable with another code
- checkout with a chosen code (or with no promo)

### APIs

| Method | Path | Change |
|--------|------|--------|
| `GET` | `/packages/upgrades/quote` | Optional query: `promocodeId`, `code` |
| `POST` | `/packages/upgrades/checkout` | Optional body: `promocodeId`, `code` |
| `GET` | `/packages/:packageId/promocodes` | **Unchanged** — use for the coupon picker (needs `x-website-category-id`) |

Quote / checkout do **not** require `x-website-category-id`.

### Promo rules (same as cart)

| Input | Meaning |
|-------|---------|
| omit both | Auto-apply best valid coupon |
| `promocodeId=12` | Apply that listed coupon |
| `code=SAVE500` | Apply typed code (bulk codes allowed) |
| `promocodeId=null` | No promo |
| both `promocodeId` and `code` | `400` |

Send **one** of `promocodeId` / `code`.

### Quote response (new/updated fields)

```json
{
  "bestPromo": { "id": 12, "code": "SAVE20", "discountAmount": 2000 },
  "appliedPromo": { "id": 12, "code": "SAVE20", "discountAmount": 2000 },
  "promoDiscount": 2000,
  "payableAmount": 14799.8,
  "upgradePayableAmount": 14799.8,
  "isFree": false
}
```

- `bestPromo` — kept for older UI
- `appliedPromo` — same object; prefer this name (auto **or** student-picked)

### Suggested UI flow

```
1. Student picks target package
2. GET quote (no promo params) → show appliedPromo + payable
3. GET /packages/:targetPackageId/promocodes → list others
4. On pick / type → GET quote again with promocodeId or code
5. POST checkout with the same promocodeId/code (+ stateName, addonIds…)
```

### Examples

```http
GET /rodha/api/website/student/packages/upgrades/quote?sourceEnrollmentId=46596&targetPackageId=130
Authorization: Bearer <student>

GET /rodha/api/website/student/packages/upgrades/quote?sourceEnrollmentId=46596&targetPackageId=130&promocodeId=12

GET /rodha/api/website/student/packages/upgrades/quote?sourceEnrollmentId=46596&targetPackageId=130&promocodeId=null

POST /rodha/api/website/student/packages/upgrades/checkout
{ "sourceEnrollmentId": 46596, "targetPackageId": 130, "stateName": "Maharashtra", "promocodeId": 12, "addonIds": [] }
```

---

## 2. Website banners — `packageHeading` / `packageSubHeading`

### What changed

Optional fields on banner create/update. Returned on admin and public banner payloads (home / about / faculty / team / category pages).

| Field (API) | Alias accepted | DB |
|-------------|----------------|----|
| `packageHeading` | `package_heading` | `package_heading` |
| `packageSubHeading` | `package_sub_heading` | `package_sub_heading` |

Both optional, nullable, max 255. Empty string clears to `null`.

### APIs

| Who | API | Notes |
|-----|-----|--------|
| Admin | `POST /banners`, `PUT /banners/:id` | multipart; send new fields as form strings |
| Admin | `GET /banners`, `GET /banners/:id` | includes new fields |
| Public | `GET /home`, `/about`, `/faculty`, `/team`, `/categories/:slug` | `banner.packageHeading` / `banner.packageSubHeading` |

### Example admin create fields

```
pageKey=home
title=Welcome
packageHeading=Explore CAT packages
packageSubHeading=Live classes + books
isActive=true
media=<file>
```

### Example public home fragment

```json
{
  "banner": {
    "id": 1,
    "pageKey": "home",
    "title": "Welcome",
    "packageHeading": "Explore CAT packages",
    "packageSubHeading": "Live classes + books",
    "redirectUrl": "https://rodha.com/packages"
  }
}
```

---

## 3. Package description — rich text

### What changed

`PUT /website/admin/packages/:id` now reliably accepts rich HTML in `description` (multipart field size raised to 5 MB).

- Send HTML as a normal form field `description`
- Use **GET by id** to reload after save (admin **list** still omits LongText `description`)
- If the payload is huge (embedded base64 images), you may get `400` “form field is too large… under 5 MB”

No new endpoint — same `PUT` contract, better support for editor HTML.

---

## 4. Active students dropdown (faster)

### API (unchanged shape)

`GET /rodha/api/masters/active/students?page=1&limit=20&search=`

Auth: admin/subadmin token.

### What changed

Search + pagination run in MySQL (no longer loads all students into memory). Same response:

```json
{
  "items": [
    { "id": "uuid", "name": "Ada Lovelace", "email": "ada@example.com" }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 1842, "totalPages": 93 }
}
```

`search` matches email (exact when full email), mobile, or name (FULLTEXT). Max `limit` = 100.

---

## 5. Subjects — website_subjects removed (breaking for subjects CMS)

### What changed

| Before | After |
|--------|--------|
| Separate CMS table `website_subjects` | Removed |
| Admin CRUD `/website/admin/subjects` | **Removed** (create/edit/import/export gone) |
| Package / course / faculty `subjectIds` | Must be **masters** subject ids |
| Public `GET /website/subjects` | Lists **masters** subjects |

### FE actions required

1. **Remove** Website Subjects admin pages that called create/update/bulk/export.
2. Manage subjects under **Masters → Subjects** (`/rodha/api/masters/subjects`).
3. On Package / Course / Faculty edit, subject pickers must load masters subjects.
4. After deploy, existing package/course/faculty subject links are **empty** — re-assign from masters (one by one). No auto-merge.

### APIs to use

| Purpose | API |
|---------|-----|
| Masters subject CRUD | `/rodha/api/masters/subjects` (existing) |
| Dropdown for website admin (package/faculty) | `GET /rodha/api/website/admin/subjects/active?categoryId=` |
| Public subject list | `GET /rodha/api/website/subjects` |
| Masters active by exam | `GET /rodha/api/masters/active/subjects/:examId` |

### `GET /website/admin/subjects/active`

Auth: faculty/package/course read-write **or** masters `read_subjects` / `write_subjects`.

Optional `categoryId` filters subjects whose exam belongs to that website category.

```json
{
  "success": true,
  "data": [
    {
      "id": 42,
      "name": "Quantitative Aptitude",
      "isActive": true,
      "examId": 7,
      "exam": { "id": 7, "name": "CAT", "categoryId": 1 },
      "categories": [{ "id": 1, "name": "MBA", "slug": "mba" }]
    }
  ]
}
```

Permissions `read_website_subjects` / `write_website_subjects` are removed from seed.

### Faculty / package / course

When saving `subjectIds`, send masters ids. Faculty still validates that each subject’s exam category is one of the faculty’s selected categories.

---

## Quick checklist for FE

- [ ] Upgrade UI: coupon list + re-quote + pass `promocodeId`/`code` on checkout
- [ ] Banner forms: optional `packageHeading` / `packageSubHeading`; render on website pages
- [ ] Package edit: keep sending rich HTML `description`; reload via GET by id
- [ ] Students dropdown: same API; expect faster pages
- [ ] Delete website-subjects CMS screens; wire pickers to masters subjects / `/admin/subjects/active`
- [ ] Re-link subjects on packages, courses, faculty after backend migrate

---

## Related docs

- Upgrade pending flow: `docs/FE_INTEGRATION_PACKAGE_UPGRADE_PENDING_INVOICE.md`
- Promocodes: `docs/FE_INTEGRATION_PROMOCODES_AND_DISCOUNT_REQUESTS.md`
- Upgrade module notes: `docs/GRAPHY_MODULE3.md`
