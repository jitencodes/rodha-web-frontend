# Promotional banners — vertical-wise carousels

Promotional banners are now scoped to one website vertical (`WebsiteCategory`). Multiple banners can be active at the same time so the website can show a carousel per vertical.

Postman: `postman/Rodha_Promotional_Banners_Vertical_FE.postman_collection.json` (each request includes example responses).

## Breaking change — public GET

`GET /api/website/promotional-banner` previously returned **one banner object or `null`**.

It now returns an **array of vertical groups**. Each group has `banners[]` for the carousel. Empty result is `[]`.

Optional query:

| Query | Notes |
|---|---|
| `websiteCategoryId` | Return only that vertical’s group (or `[]` if none live) |
| `slug` | Same filter using the category slug (`cat`, `mba`, …) |
| both | Must refer to the same category, else `400` |

Invalid / inactive category → `404` (`Category not found`) or `400` (`Category is inactive`) when filtering by id.

```json
{
  "success": true,
  "message": "Promotional banners fetched successfully",
  "data": [
    {
      "websiteCategoryId": 1,
      "websiteCategoryName": "CAT",
      "websiteCategorySlug": "cat",
      "banners": [
        {
          "id": 10,
          "title": "CAT 2026 Early Bird",
          "mediaType": "IMAGE",
          "mediaUrl": "https://cdn.example.com/promo.png",
          "videoYoutubeLink": null,
          "startDate": "2026-10-01T00:00:00.000+05:30",
          "endDate": "2026-12-31T00:00:00.000+05:30",
          "link": "https://rodha.co.in/courses"
        }
      ]
    }
  ]
}
```

Rules:

- Only `isActive` banners whose IST date window includes today.
- Groups with no live banners are omitted (unless you filtered and the result is `[]`).
- Inside a group, banners are ordered by `createdAt` asc, then `id` asc.
- Inactive verticals are excluded.

FE: pick the group for the current vertical (or call with `?slug=` / `?websiteCategoryId=`), then render `banners[]` as a carousel. Show nothing when the array is empty or the matching group is missing.

`Cache-Control: public, max-age=30`. Server cache is the IST day.

## Admin

Base: `/api/website/admin/promotional-banners`  
Permissions: `read_promotional_banners` (read), plus `write_promotional_banners` (writes).

Create / update are **multipart**. New required field:

| Field | Notes |
|---|---|
| `websiteCategoryId` | Required. Must be an active website category. |

Other fields unchanged: `title`, `mediaType` (`IMAGE` \| `VIDEO`), `media` (IMAGE), `videoYoutubeLink` (VIDEO), `startDate`, `endDate`, `link`, `isActive`.

**Multiple active allowed.** Activating a banner no longer deactivates other banners (same vertical or otherwise). Bulk status `{ ids, isActive: true }` may include more than one id.

List: optional `websiteCategoryId` filter. Each row includes:

```json
"websiteCategoryId": 1,
"websiteCategory": { "id": 1, "name": "CAT", "slug": "cat" }
```

Get-by-id returns the same `websiteCategory` object.

Existing banners were backfilled to category `1` (or the lowest category id). Reassign them in Admin if they belong to another vertical.

## Contact form

If the website sends `promotionalBannerId` on `POST /api/website/contact`, the banner must belong to the same `websiteCategoryId` as the enquiry. Otherwise `400` `Promotional banner does not belong to the selected vertical`.

## Checklist

- [ ] Admin create/edit: vertical dropdown required
- [ ] Admin can keep several banners active (carousel)
- [ ] Public GET: consume `data[]` groups, not a single object
- [ ] Vertical page: use that group’s `banners[]`
- [ ] Contact enquiry: send `promotionalBannerId` only for a banner of the same vertical
