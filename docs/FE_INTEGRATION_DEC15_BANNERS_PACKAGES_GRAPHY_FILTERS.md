# FE integration — Dec 15 API changes

Banners (tel / WhatsApp / brochure), package `shortDescription`, similar items scoped by vertical, and Graphy category filters + dropdowns.

**Postman (import, choose Replace):**  
`postman/Rodha_Dec15_Banners_Packages_Graphy_Filters_FE.postman_collection.json`  
Import with `postman/Rodha_Local.postman_environment.json`. Set `studentAccessToken` / `adminAccessToken`.

Base URLs:

| Area | Base |
|------|------|
| Public website | `{API_ORIGIN}/rodha/api/website` |
| Student website | `{API_ORIGIN}/rodha/api/website/student` |
| Website admin | `{API_ORIGIN}/rodha/api/website/admin` |

Success envelope: `{ success, message, data, timestamp }`. Errors: `{ success: false, message, errors }`.

**Migration required:**  
`prisma/migrations/20261215120000_banner_tel_whatsapp_brochure_package_short_description`

---

## 1. Banners — `telUrl`, `whatsappUrl`, brochure upload

### What changed

Three optional fields on website CMS banners.

| Field (API) | Type | Notes |
|-------------|------|--------|
| `telUrl` | string \| null | Telephone / `tel:` deep-link. Max 1024. Empty / null clears. |
| `whatsappUrl` | string \| null | WhatsApp / `wa.me` URL. Max 1024. Empty / null clears. |
| `brochureUrl` | string \| null | Stored PDF URL after upload. Read-only on GET. |
| `brochure` | file (multipart) | PDF only. Field name `brochure`. |
| `clearBrochure` | boolean | `"true"` / `"1"` with no new file → clears `brochureUrl`. |

Same empty/omit rules as `redirectUrl`: omit = leave unchanged on update; `""` / `null` = clear.

### APIs

| Who | API | Notes |
|-----|-----|--------|
| Admin | `POST /banners` | multipart; optional `telUrl`, `whatsappUrl`, `brochure` |
| Admin | `PUT /banners/:id` | same + optional `clearBrochure` |
| Admin | `GET /banners`, `GET /banners/:id` | includes new fields |
| Public | `GET /home`, `/about`, `/faculty`, `/team`, `/categories/:slug` | `banner.telUrl` / `whatsappUrl` / `brochureUrl` |

### Example admin create / update (multipart)

```
pageKey=home
title=Welcome
telUrl=tel:+919876543210
whatsappUrl=https://wa.me/919876543210
isActive=true
media=<image file>
brochure=<pdf file>
```

Clear brochure on update:

```
clearBrochure=true
isActive=true
title=Welcome
```

### Example public / admin response fragment

```json
{
  "banner": {
    "id": 6,
    "pageKey": "home",
    "title": "Welcome",
    "redirectUrl": "https://rodha.com/packages",
    "telUrl": "tel:+919876543210",
    "whatsappUrl": "https://wa.me/919876543210",
    "brochureUrl": "https://cdn.example.com/website/banners/brochures/….pdf"
  }
}
```

### FE notes

- Show tel / WhatsApp CTAs only when URLs are non-null.
- Brochure: download / open `brochureUrl` (S3 disposition is `attachment`).
- Admin form: image `media` + PDF `brochure` are separate file inputs.

---

## 2. Similar packages / courses / cart related — same vertical only

### What changed

Recommendations no longer mix exam verticals (`websiteCategoryId`).

| Surface | Field | Behavior |
|---------|-------|----------|
| Package detail | `similarPackages` | Same `websiteCategoryId` as current package |
| Course detail | `similarCourses` | Same `websiteCategoryId` as current course |
| Cart | `related` | Only packages in the vertical(s) of cart lines |

Student dashboard `recommended` was already vertical-scoped (no change).

### APIs (response shape unchanged; contents filtered)

| Method | Path |
|--------|------|
| `GET` | `/website/packages/:slug` → `data.similarPackages` |
| `GET` | `/website/courses/:slug` → `data.similarCourses` |
| `GET` | `/website/student/cart` → `data.related` |

No FE contract change required beyond expecting same-vertical items only.

---

## 3. Packages — optional `shortDescription`

### What changed

New optional string on `WebsitePackage` (max 1000). Separate from rich-text `description` and from `subtitle`.

| Field | Max | Notes |
|-------|-----|--------|
| `shortDescription` | 1000 | Card / listing blurb. Empty / null clears on update. |

### APIs

| Who | API | Notes |
|-----|-----|--------|
| Admin | `PUT /packages/:id` | multipart/form: `shortDescription` |
| Admin | `GET /packages`, `GET /packages/:id` | included |
| Public | `GET /packages`, `GET /packages/:slug` | included |
| Student | `GET /student/packages` | included on each package |

### Example admin update

```
shortDescription=Live CAT QA with mocks and books
subtitle=Batch starting soon
isActive=true
```

### Example public list item

```json
{
  "id": 130,
  "slug": "cat-comprehensive",
  "title": "CAT Comprehensive",
  "subtitle": "Batch starting soon",
  "shortDescription": "Live CAT QA with mocks and books",
  "graphyCategories": ["CAT"],
  "graphySubCategory1": ["QA"],
  "subCategory1": ["QA"]
}
```

`subCategory1` is kept as an alias of `graphySubCategory1` on public list items.

---

## 4. Graphy filters + dropdowns

### Filter query params

Prefer the new names. Legacy aliases still work.

| Preferred | Legacy alias | Applies to |
|-----------|--------------|------------|
| `graphyCategories` | `graphyCategory` | Exact match in JSON array `graphyCategories` |
| `graphySubCategory1` | `subCategory1` | Exact match in JSON array `graphySubCategory1` |

### Listing APIs (filters added)

| Method | Path | Auth |
|--------|------|------|
| `GET` | `/website/packages?graphyCategories=CAT&graphySubCategory1=QA` | optional student |
| `GET` | `/website/student/packages?graphyCategories=CAT&graphySubCategory1=QA` | student + `x-website-category-id` |
| `GET` | `/website/admin/packages?page=1&limit=10&isActive=true&graphyCategories=CAT` | admin `read_website_packages` |

Student enrolled packages also accept optional `search`.

### Dropdown APIs

Items shape: `{ items: [{ value: "CAT" }, …], pagination }`.

| Method | Path | Who |
|--------|------|-----|
| `GET` | `/website/packages/graphyCategories` | Public (alias of `/packages/categories`) |
| `GET` | `/website/packages/graphySubCategory1` | Public (alias of `/packages/subcategories`) |
| `GET` | `/website/admin/packages/graphyCategories` | Admin |
| `GET` | `/website/admin/packages/graphySubCategory1` | Admin |

Optional query on dropdowns:

| Param | Notes |
|-------|--------|
| `search` | Case-insensitive contains |
| `categoryId` | Restrict to packages linked to that website category |
| `page` / `limit` | Pagination (max 100) |
| `graphyCategories` / `graphyCategory` | On **subcategory** dropdown only — narrow options |
| `isActive` | Admin dropdowns only (`true` / `false`) |

### Suggested UI

```
1. Load graphyCategories dropdown → fill Category filter
2. On category pick → load graphySubCategory1?graphyCategories=<picked>
3. Listing GET with graphyCategories + graphySubCategory1
```

### Examples

```http
GET /rodha/api/website/packages?graphyCategories=CAT&graphySubCategory1=QA&page=1&limit=10

GET /rodha/api/website/packages/graphyCategories?search=cat&page=1&limit=50

GET /rodha/api/website/packages/graphySubCategory1?graphyCategories=CAT

GET /rodha/api/website/student/packages?graphyCategories=CAT
Authorization: Bearer <student>
x-website-category-id: 1

GET /rodha/api/website/admin/packages?page=1&limit=10&isActive=true&graphyCategories=CAT
Authorization: Bearer <admin>

GET /rodha/api/website/admin/packages/graphyCategories?isActive=true
Authorization: Bearer <admin>
```

---

## Quick checklist for FE

- [ ] Banner admin form: `telUrl`, `whatsappUrl`, brochure PDF upload + clear
- [ ] Banner public CTAs: tel / WhatsApp / brochure download when present
- [ ] Package admin form + cards: `shortDescription`
- [ ] Package / course detail + cart: similar / related stay same vertical (no UI change)
- [ ] Public packages manage filters: `graphyCategories` / `graphySubCategory1` + new dropdown routes
- [ ] Admin packages manage page: same filters + admin dropdown routes
- [ ] Student packages list: same filters (optional `search`)
