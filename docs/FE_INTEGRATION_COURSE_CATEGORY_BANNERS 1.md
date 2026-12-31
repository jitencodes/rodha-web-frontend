# FE integration — category-wise course page banners

CMS banners already exist for `home`, `about`, `faculty`, `team`, and each website category slug. This adds one more banner **per category for the Courses listing page**, labeled `Course - MBA`, `Course - IPMAT`, `Course - SSC`, and so on.

Course listing banners use the **same payload as home/category banners**. Send and read every previous CMS field:

| UI label | Canonical API field | Also accepted on write | Also returned on read |
|----------|---------------------|------------------------|------------------------|
| Eyebrow | `overline` | `eyebrow` | `eyebrow` |
| Title | `title` | — | — |
| Highlight | `titleHighlights` (string[]) | `highlight` / `highlights` | `highlight` |
| Description | `description` | — | — |
| Package heading | `packageHeading` | `package_heading` | — |
| Package sub-heading | `packageSubHeading` | `package_sub_heading` | — |
| Media | `media` file or `videoYoutubeLink` | — | `mediaType`, `mediaUrl`, `videoYoutubeLink` |
| CTA / contact | `redirectUrl`, `telUrl`, `whatsappUrl`, `brochure` | `bannerRedirectionUrl` | `brochureUrl` |
| Nested | `stacks`, `listItems`, `cats` | — | same |

This is **not** the per-course product image (`bannerImageUrl` on a course).

Postman: `postman/Rodha_Course_Category_Banners_FE.postman_collection.json`  
Import with `postman/Rodha_Local.postman_environment.json`. Set `adminAccessToken`.

Base URLs:

| Area | Base |
|------|------|
| Public website | `{API_ORIGIN}/rodha/api/website` |
| Website admin | `{API_ORIGIN}/rodha/api/website/admin` |

Success envelope: `{ success, message, data, timestamp }`. Errors: `{ success: false, message, errors }`.

No migration. `banners.pageKey` stores `course-{categorySlug}` (example: `course-mba`). Columns are the existing Banner CMS fields.

---

## Page keys

| Kind | `pageKey` | Admin label |
|------|-----------|-------------|
| Static | `home` / `about` / `faculty` / `team` | Home / About / Faculty / Team |
| Category page | category slug, e.g. `mba` | category `title` |
| Course listing | `course-{slug}`, e.g. `course-mba` | `Course - {name}` |

One banner per `pageKey`. Creating a second banner for the same page returns `409` `A banner already exists for this page`.

---

## Admin

Base: `/api/website/admin/banners`  
Permissions: `read_banners` (read), plus `write_banners` (writes).

Existing create / update / list / status / bulk / import / export stay the same. Send `pageKey=course-mba` on create. Use the same multipart fields as home/category banners.

### Page options

`GET /banners/page-options` now also returns `coursePages`. Existing `staticPages` and `categories` are unchanged.

```json
{
  "staticPages": [{ "pageKey": "home", "label": "Home", "type": "static" }],
  "categories": [
    {
      "pageKey": "mba",
      "label": "MBA Entrance",
      "type": "category",
      "categoryId": 2,
      "name": "MBA",
      "slug": "mba"
    }
  ],
  "coursePages": [
    {
      "pageKey": "course-mba",
      "label": "Course - MBA",
      "type": "course",
      "categoryId": 2,
      "name": "MBA",
      "slug": "mba"
    }
  ]
}
```

FE: add a Courses group in the banner page picker from `coursePages`. Reuse the existing banner form, including eyebrow / description / highlight.

### Create (multipart)

```
pageKey=course-mba
overline=MBA
eyebrow=MBA
title=MBA Courses
titleHighlights=["CAT","XAT"]
highlight=["CAT","XAT"]
description=Live and recorded MBA entrance batches.
packageHeading=Choose a package
packageSubHeading=Live + recorded
redirectUrl=https://rodha.com/mba
telUrl=tel:+919876543210
whatsappUrl=https://wa.me/919876543210
isActive=true
media=<image file>
```

`overline` and `eyebrow` write the same stored value. `titleHighlights`, `highlight`, and `highlights` write the same stored array. Prefer the canonical names when both are sent.

Update cannot change `pageKey`. Send the full text fields on update, same as other banners.

---

## Public website

### Dedicated hero

`GET /api/website/course-banner`

Query: at least one of `slug` (category slug) or `categoryId`. If both are sent they must refer to the same category.

```
GET /rodha/api/website/course-banner?slug=mba
GET /rodha/api/website/course-banner?categoryId=2
```

```json
{
  "success": true,
  "message": "Course banner fetched successfully",
  "data": {
    "category": { "id": 2, "name": "MBA", "title": "MBA Entrance", "slug": "mba" },
    "banner": {
      "id": 21,
      "pageKey": "course-mba",
      "mediaType": "IMAGE",
      "mediaUrl": "https://cdn.example.com/course-mba.jpg",
      "videoYoutubeLink": null,
      "redirectUrl": "https://rodha.com/mba",
      "telUrl": null,
      "whatsappUrl": null,
      "brochureUrl": null,
      "overline": "MBA",
      "eyebrow": "MBA",
      "title": "MBA Courses",
      "titleHighlights": ["CAT", "XAT"],
      "highlight": ["CAT", "XAT"],
      "description": "Live and recorded MBA entrance batches.",
      "packageHeading": "Choose a package",
      "packageSubHeading": "Live + recorded",
      "stacks": null,
      "listItems": null,
      "cats": null,
      "isActive": true
    }
  }
}
```

- Missing / inactive category → `404` `Category not found`
- No active banner → `banner: null` (hide the hero)
- `slug` + `categoryId` mismatch → `400`

`Cache-Control: public, max-age=60`. Server cache TTL is 600s.

### Courses list

`GET /api/website/courses?categoryId=2&page=1&limit=10` now includes `data.banner` (same object or `null`). Without `categoryId`, `banner` is `null`.

Use either the dedicated GET or the list `banner` field on the category courses page. Render `overline` / `eyebrow`, `title`, `titleHighlights` / `highlight`, and `description` the same way as the home hero.

---

## Checklist

- [ ] Admin picker shows `Course - MBA` / `Course - IPMAT` / … from `coursePages`
- [ ] Admin create uses `pageKey=course-{slug}` and the same fields as home banners (`overline`/`eyebrow`, `description`, `titleHighlights`/`highlight`, media, CTA, stacks, …)
- [ ] Category courses page loads `GET /course-banner?slug=` or `GET /courses?categoryId=`
- [ ] Hero renders eyebrow, title, highlights, and description
- [ ] Hide the hero when `banner` is `null`
