# Refund details — FE Guide (Admin + Student)

Admin refunds a paid package or course from the enrollment row. After that, the same enrollment, student detail, and order APIs return the refund so Admin and the website student can show it.

Postman: `postman/Rodha_Refund_Details_FE.postman_collection.json`

No new API. Fields added on existing reads. Nothing removed or renamed.

Refund **action** stays:

| Who | API | Body |
|---|---|---|
| Admin | `POST /api/website/admin/enrollments/:id/refund` | `{ amount, reason }` |
| Admin | `POST /api/website/admin/course-enrollments/:id/refund` | `{ amount, reason }` |
| Admin | `POST /api/website/admin/queries/:id/refund` | `{ packageId?, amount, reason }` |

Permissions: `read_website_enrollments` + `write_website_refunds` (queries: `read_website_queries` + `write_website_refunds`).

---

## APIs that now return refund info

| API | Page | Added |
|---|---|---|
| `GET /api/website/admin/enrollments` | Package enrollments | `refund` on each row |
| `GET /api/website/admin/course-enrollments` | Course enrollments | `refund` on each row |
| `GET /api/users/students/:id` | Student detail | `refund` on `websiteEnrollments[]` and `websiteCourseEnrollments[]`. `websiteOrders[]` have `refunds[]` and `payments[].refundedAmount` |
| `GET /api/website/admin/orders` and `/orders/:id` | Admin orders | `refunds[]` and `payments[].refundedAmount` |
| `GET /api/website/student/orders` and `/orders/:id` | Student My Orders | `refunds[]` and `payments[].refundedAmount` |

Caching: these reads stay uncached (payment / private student data).

---

## Admin `refund` object (enrollments + student detail)

`null` when that enrollment was never refunded. After a refund the enrollment `status` is `REVOKED` and `revokeReason` is the refund reason.

```json
"refund": {
  "id": 8,
  "amount": 1999,
  "currency": "INR",
  "status": "PROCESSED",
  "razorpayRefundId": "rfnd_8",
  "reason": "Student asked to cancel",
  "failureReason": null,
  "unassignStatus": "SUCCESS",
  "unassignError": null,
  "createdAt": "2026-12-20T15:30:00.000+05:30",
  "refundedBy": { "id": "admin-uuid", "name": "Admin One" },
  "queryId": null,
  "paymentId": 44,
  "orderId": 101,
  "enrollmentId": 50,
  "courseEnrollmentId": null,
  "packageId": 9,
  "courseId": null
}
```

| Field | Show as |
|---|---|
| `amount` + `currency` | "Refunded ₹1999" |
| `status` | `PROCESSED` = money sent; `INITIATED` = in progress; `FAILED` = Razorpay failed |
| `razorpayRefundId` | Razorpay refund id |
| `reason` | Admin reason |
| `refundedBy` | "Refunded by <name>" |
| `createdAt` | Refund date |
| `unassignStatus` | `SUCCESS` = package/course taken back; `FAILED` = money went back, access remove failed (`unassignError`) |
| `queryId` | Set when the refund was done from a support ticket |

Show the refund block when `refund != null`. Keep using `status` / `revokeReason` for the enrollment itself.

---

## Orders: `refunds[]` and `payments[].refundedAmount`

Each order now has `refunds` (empty array when none). Payments now include `refundedAmount` (`0` when nothing was refunded). A full refund sets payment `status` to `REFUNDED`. The order itself stays `PAID`.

Admin `refunds[]` uses the same object as enrollment `refund`.

Student `refunds[]` is the student-safe shape (no admin name, no Graphy unassign fields):

```json
"refunds": [
  {
    "id": 8,
    "amount": 1999,
    "currency": "INR",
    "status": "PROCESSED",
    "razorpayRefundId": "rfnd_8",
    "reason": "Student asked to cancel",
    "createdAt": "2026-12-20T15:30:00.000+05:30",
    "packageId": 9,
    "courseId": null
  }
],
"payments": [
  {
    "id": 44,
    "status": "REFUNDED",
    "amount": 1999,
    "refundedAmount": 1999
  }
]
```

On My Orders, show "Refunded" when `refunds.length > 0` or `payments[].status === "REFUNDED"`.

`GET /api/website/student/enrollments` and `GET /packages` still list **ACTIVE** packages only. A refunded package leaves that list. The student reads the refund on **My Orders**.

If the refund was done from a support ticket, `GET /api/website/student/queries/:id` already returns `refunds[]` on that ticket.

---

## Sample: package enrollment list row after refund

```json
{
  "id": 50,
  "type": "package",
  "status": "REVOKED",
  "revokeReason": "Student asked to cancel",
  "revokedByUser": { "id": "admin-uuid", "name": "Admin One" },
  "order": { "id": 101, "orderNumber": "ORD-101", "status": "PAID" },
  "refund": {
    "id": 8,
    "amount": 1999,
    "currency": "INR",
    "status": "PROCESSED",
    "razorpayRefundId": "rfnd_8",
    "reason": "Student asked to cancel",
    "unassignStatus": "SUCCESS",
    "refundedBy": { "id": "admin-uuid", "name": "Admin One" }
  }
}
```

Full payloads are in the Postman collection saved responses.
