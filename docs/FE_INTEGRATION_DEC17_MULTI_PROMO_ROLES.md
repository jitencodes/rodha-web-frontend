# FE integration — Dec 17 API changes

TWO backend changes: Discount approve can assign **multiple** promocodes, and users can hold **student + staff** roles together.

**Postman (import, choose Replace):**  
`postman/Rodha_Dec17_Multi_Promo_Roles_FE.postman_collection.json`  
Import with `postman/Rodha_Local.postman_environment.json`. Set `adminAccessToken` / `studentAccessToken`.

Base URLs:

| Area | Base |
|------|------|
| Auth | `{API_ORIGIN}/rodha/api/auth` |
| Admin users | `{API_ORIGIN}/rodha/api` |
| Website admin | `{API_ORIGIN}/rodha/api/website/admin` |
| Student website | `{API_ORIGIN}/rodha/api/website/student` |

Success envelope: `{ success, message, data, timestamp }`. Errors: `{ success: false, message, errors }`.

**Migration required:**  
`prisma/migrations/20261217120000_discount_request_multiple_promocodes`

---

## 1. Discount request approve — multiple promocodes

### What changed

On approve, admin can attach **one or many** promocodes. The student may use **any one** of them at checkout (same as before: auto-apply / eligible list).

| Before | After |
|--------|--------|
| Body: `{ promocodeId }` **or** single create fields | Same legacy bodies still work **plus** `promocodeIds[]` and/or `createPromocodes[]` |
| Response: single `promocode` | `promocodes[]` **and** `promocode` (first code, backward compatible) |
| USED / EXPIRED from that one code | USED if **any** assigned code was used; APPROVED if **any** is still live; else EXPIRED |
| Extend / revoke one code | Extends / revokes **all** assigned codes |

### API

`POST /api/website/admin/discount-requests/:id/approve`  
Auth: Bearer admin · permissions `write_website_discount_requests` · JSON body.

### Approve body (pick any combination that yields ≥ 1 code)

**A. Attach existing codes (new multi)**

```json
{ "promocodeIds": [12, 18, 22] }
```

**B. Create several new codes (new)**

```json
{
  "createPromocodes": [
    { "discountType": "PERCENT", "discountValue": 15, "maxDiscountValue": 0, "note": "College slab" },
    { "discountType": "FLAT", "discountValue": 2000, "note": "Flat backup" }
  ]
}
```

**C. Mix existing + create**

```json
{
  "promocodeIds": [12],
  "createPromocodes": [
    { "discountType": "PERCENT", "discountValue": 10 }
  ]
}
```

**D. Legacy (still valid)**

```json
{ "promocodeId": 12 }
```

```json
{ "discountType": "PERCENT", "discountValue": 15, "maxDiscountValue": 0, "note": "" }
```

| Field | Type | Notes |
|-------|------|--------|
| `promocodeIds` | number[] | Same website category as the request’s package |
| `promocodeId` | number | Legacy single; merged into the assigned set |
| `createPromocodes[]` | object | `discountType` `PERCENT` \| `FLAT`; `discountValue` (PERCENT ≤ 100); optional `maxDiscountValue`, `note` |
| `discountType` + `discountValue` | | Legacy single create; merged into `createPromocodes` |
| `note` | string ≤ 1000 | Optional; used on the log / legacy create |

### Response fragment (approved)

```json
{
  "id": 41,
  "status": "APPROVED",
  "promocodes": [
    {
      "id": 12,
      "code": "DR7KX2",
      "discountType": "PERCENT",
      "discountValue": 15,
      "maxDiscountValue": 0,
      "label": "15%",
      "finalPercent": 15,
      "validTill": "2026-12-24",
      "isActive": true
    },
    {
      "id": 18,
      "code": "MBA-COLLEGE",
      "discountType": "FLAT",
      "discountValue": 2000,
      "maxDiscountValue": 0,
      "label": "₹2,000",
      "finalPercent": null,
      "validTill": "2026-12-31",
      "isActive": true
    }
  ],
  "promocode": {
    "id": 12,
    "code": "DR7KX2",
    "discountType": "PERCENT",
    "discountValue": 15,
    "maxDiscountValue": 0,
    "label": "15%",
    "finalPercent": 15
  },
  "validTill": "2026-12-31"
}
```

`validTill` on the request = latest `validTill` among assigned codes (or `null` if none).

### FE checklist

| Screen | Change |
|--------|--------|
| Admin approve dialog | Multi-select existing promocodes **and/or** add multiple create rows |
| Admin request detail / list | Prefer `promocodes[]`; fall back to `promocode` for old clients |
| Student status / “Buy now” | Show all codes or “N codes — use any one”; keep using `promocode.label` if you only show one |
| Export CSV | `Code` column is `; `-joined when multiple |
| Extend / Revoke | No body change; backend updates all assigned codes |

Student/cart checkout behaviour is unchanged: any eligible assigned code can apply.

---

## 2. Multi-role — student + staff on one user

### What changed

| Before | After |
|--------|--------|
| Student always had **only** the `student` role | Student can also get staff roles (`creator`, `faculty`, `subadmin`, `reviewer`, `department_head`, …) via `roleIds` |
| Staff could not usefully carry `student` for website | Staff create/update may include the `student` role |
| Website login: `userType === STUDENT` only | Website: `STUDENT` **or** user has role `student` |
| Admin portal: `ADMIN` / `SUBADMIN` only | Portal: also `STUDENT` users who have portal-eligible roles |
| Google sign-in blocked if any non-student role | Google OK if `userType=STUDENT` and role `student` is present (extra staff roles allowed) |

`admin` role still cannot be assigned via student/staff CRUD.

`userType` is unchanged on create (`STUDENT` vs `SUBADMIN`). Capability is driven by **roles** + the auth rules above.

### Student APIs

| Method | Path | Change |
|--------|------|--------|
| `POST` | `/api/students` | Optional `roleIds: number[]` — student role always added |
| `PUT` | `/api/students/:id` | Optional `roleIds` — when sent, replaces roles (student always kept). Omit = leave roles unchanged |
| `GET` | `/api/students`, `/api/students/:id` | Response includes `roles: [{ id, name, label, description }]` |

**Create example**

```json
{
  "fullName": "Riya Sharma",
  "email": "riya@example.com",
  "phoneNumber": "9876543210",
  "isActive": true,
  "roleIds": [4, 7]
}
```

(`4` / `7` = example staff role ids; student role is appended by the API.)

**Update roles only**

```json
{ "roleIds": [3, 5, 9] }
```

### Staff (subadmin) APIs

| Method | Path | Change |
|--------|------|--------|
| `POST` | `/api/subadmins` | `roleIds` may include the `student` role |
| `PUT` | `/api/subadmins/:id` | Same |

No new fields. Include the student role id in `roleIds` when the staff user should also use the website.

### Auth / login FE notes

| Flow | Behaviour |
|------|-----------|
| Website login (`POST /auth/user/login` with `is_web: true`) | Allowed if student-capable (see above) |
| Admin login (`POST /auth/admin/login`) | Students with portal roles (creator, faculty, …) can log in; role picker unchanged (excludes `student` / `mentor`) |
| Google website sign-in | Dual-role students allowed |
| Password reset (website) | Same student-capable rule |

JWT / permissions still come from assigned roles + `activeRoleId` on admin. No envelope change.

### FE checklist

| Screen | Change |
|--------|--------|
| Admin → Student create / edit | Multi-select roles (exclude `admin`); always imply student |
| Admin → Student list / detail | Show `roles[]` chips |
| Admin → Staff create / edit | Allow selecting `student` alongside staff roles |
| Website / portal login | No new UI required if you already handle role picker + errors; dual users can use both apps |

Same email/phone still cannot create a **second** user (409). Add roles on the existing user instead of creating a duplicate.

---

## Quick test plan

1. Approve a pending discount with `promocodeIds: [a, b]` → detail shows `promocodes.length === 2`; student cart can use either.
2. Approve with `createPromocodes` of two PERCENT rows → two `DR…` codes created and listed.
3. Legacy `{ promocodeId }` and single create body still return 200.
4. Create student with `roleIds` including creator → GET student shows `student` + `creator`; admin login works for that user.
5. Update staff with `roleIds` including student → website login works for that user.
6. Apply migration before testing discount multi-promo in a shared environment.
