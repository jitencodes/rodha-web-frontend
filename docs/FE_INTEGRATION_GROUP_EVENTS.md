# Group Events — FE Integration Guide

WhatsApp-style events inside a **group chat**. Admin / staff create an event (title, time, optional place and meeting link), members answer **Going / Maybe / Not going**, everyone sees the counts live, and all members get a reminder 15 minutes before it starts. Only the admin panel can see **who** answered what.

Postman: `postman/Groups_Admin_APIs.postman_collection.json` → **08 - Events**, and `postman/Groups_App_APIs.postman_collection.json` → **06 - Events**.
Socket: `postman/Groups_Events_Socket_IO.md`.

---

## How it works

1. Admin creates an event in a group chat. It appears in the chat as a card for everyone, live, and all members get a push.
2. Students and mentors tap Going / Maybe / Not going. Counts update live for everyone in the chat.
3. They can change or clear their answer until the event is over.
4. Admin can edit the event (all members get an "Event updated" push) or cancel it ("Event cancelled" push).
5. 15 minutes before start, all members get a "Starting soon" push.
6. Group details show the group's upcoming events.
7. In the admin panel, **View responses** shows the report: who answered what, and when.

### Rules (enforced by the backend)

| Rule | Detail |
|---|---|
| Where | **Group chat only** for now. Channels and forums return 400. |
| Who manages | Admin and plain subadmin: create, edit, cancel. Not mentors, not students. |
| Who answers | Active members of the chat (students + mentors). Admin / plain subadmin **cannot** answer. |
| What members see | Event details, counts per answer, and their own answer (`myResponse`). **No names.** |
| What admin sees | Same card (no answer buttons) + the report with names. |
| Fields | `title`* (1–255), `start_at`* (must be in the future), `end_at` (after start), `description` (≤2000), `location` (≤255), `meeting_link` (http/https URL). |
| Time format | Send ISO **with offset**: `2026-12-20T18:00:00+05:30`. Returned in IST like every other date. |
| Answering closes | When the event ends (`endAt`), or at `startAt` if there's no end. Also closed when cancelled or deleted. |
| Edit | Through the event API only (the normal message edit API refuses events). Changing the start re-sends the reminder for the new time. |
| Cancel | Final. A cancelled event can't be edited or answered. |
| Reminder | One push to all members, 10–15 min before start (server cron every 5 min). |

---

## The `event` object (in every message)

Every message from the existing message APIs (list, `message:new`, reactions, etc.) now has an `event` field:
- normal message → `"event": null`
- event message → the title is the message `content`, and:

```json
"event": {
  "id": 9,
  "description": "Chapters 1-3",
  "startAt": "2026-12-20T18:00:00.000+05:30",
  "endAt": "2026-12-20T19:30:00.000+05:30",
  "location": "Room 4",
  "meetingLink": "https://meet.google.com/abc-defg-hij",
  "status": "scheduled",
  "cancelledAt": null,
  "counts": { "going": 12, "maybe": 3, "notGoing": 2 },
  "myResponse": "going",
  "updatedAt": "2026-12-02T11:00:00.000+05:30"
}
```

- `status`: `scheduled` | `cancelled`.
- `myResponse`: `going` | `maybe` | `not_going` | `null`. Correct in the **app message list**, **`upcomingEvents`** and the **respond response**. Always `null` in socket events and admin APIs.
- Show the meeting link as a "Join" button when present.

---

## App (students / mentors)

### 1. Answer — `POST /rodha/api/app/groups/messages/:messageId/event-response`

`:messageId` is the event **message** id (the message `id`, not `event.id`).

| User action | Body |
|---|---|
| Tap Going | `{ "response": "going" }` |
| Tap Maybe | `{ "response": "maybe" }` |
| Tap Not going | `{ "response": "not_going" }` |
| Clear answer | `{ "response": null }` |

Response: the event message with new counts and your `myResponse`. Update the card from it.

| Error | When |
|---|---|
| 400 | Event cancelled, over, deleted; group archived; not an event; invalid value |
| 403 | Not a member, or admin / plain subadmin |
| 404 | Message not found or not visible to you |

### 2. Upcoming events — in `GET /rodha/api/app/groups/:groupRef`

The existing group-details API now returns `upcomingEvents` (soonest first, up to 10, not cancelled, not over). It's `[]` for channels and forums.

```json
"upcomingEvents": [
  {
    "messageId": 205,
    "title": "Revision class",
    "id": 9,
    "description": "Chapters 1-3",
    "startAt": "2026-12-20T18:00:00.000+05:30",
    "endAt": "2026-12-20T19:30:00.000+05:30",
    "location": "Room 4",
    "meetingLink": "https://meet.google.com/abc-defg-hij",
    "status": "scheduled",
    "cancelledAt": null,
    "counts": { "going": 12, "maybe": 3, "notGoing": 2 },
    "myResponse": "going",
    "updatedAt": "…"
  }
]
```

Tapping one can scroll the chat to message `messageId`.

### 3. Live updates

`message:new` with an `event` for a new event, and `event:updated` for answers, edits and cancels. Details: `postman/Groups_Events_Socket_IO.md`.

### 4. Push notification types

| `type` | When |
|---|---|
| `group_message_received` | New event created (body "📅 Event: <title>") |
| `group_event_updated` | Admin edited the event |
| `group_event_cancelled` | Admin cancelled it |
| `group_event_reminder` | 15 min before start |

All carry `groupId`, `messageId` and `route: /groups/:groupId`.

---

## Admin panel

All need the admin token. Base: `/rodha/api/groups`.

### 1. Create — `POST /events` (needs `write_groups`)

```json
{
  "group_id": 12,
  "title": "Revision class",
  "description": "Chapters 1-3",
  "start_at": "2026-12-20T18:00:00+05:30",
  "end_at": "2026-12-20T19:30:00+05:30",
  "location": "Room 4",
  "meeting_link": "https://meet.google.com/abc-defg-hij"
}
```

Returns the new chat message with its `event` (201). The chat list preview shows "📅 Event: <title>".

### 2. Edit — `PUT /events/:eventId` (needs `write_groups`)

`:eventId` is `event.id`. Send only what changes. `null` clears an optional field.

```json
{ "title": "Revision class (moved)", "start_at": "2026-12-21T18:00:00+05:30", "location": null }
```

### 3. Cancel — `PATCH /events/:eventId/cancel` (needs `write_groups`)

No body. Ask "Cancel this event?" first: it can't be undone.

### 4. Chat screen

Same card as members, with no answer buttons. Add **Edit**, **Cancel** and **View responses**.

### 5. Events of a group — `GET /events?group_id=12&when=upcoming&page=1&limit=20` (needs `read_groups`)

`when`: `upcoming` | `past` | `cancelled`, or empty for all. Each item:

```json
{
  "id": 9, "messageId": 205, "groupId": 12, "title": "Revision class",
  "description": "…", "startAt": "…", "endAt": "…", "location": "…", "meetingLink": "…",
  "status": "scheduled", "cancelledAt": null,
  "counts": { "going": 12, "maybe": 3, "notGoing": 2 }, "totalResponses": 17,
  "messageStatus": "Active", "createdAt": "…", "createdBy": { "id": "…", "fullName": "…" }
}
```

### 6. View responses — `GET /events/:eventId?response=&page=1&limit=20` (needs `read_groups`)

Leave `response` empty for everyone, or pass `going` / `maybe` / `not_going` for one section.

```json
{
  "event": { "...same as a list item..." },
  "responders": {
    "items": [
      {
        "response": "going",
        "respondedAt": "2026-12-02T10:15:00.000+05:30",
        "user": { "id": "…", "fullName": "…", "email": "…", "mobile": "…", "userType": "STUDENT", "profilePicturePath": "…" }
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 17, "totalPages": 1 }
  }
}
```

Suggested UI: three tabs (Going / Maybe / Not going) with the counts from `event.counts`, each loading its list with `response=`.

---

## Server setup (not FE)

Schedule `GET /rodha/api/groups/cron/event-reminders` **every 5 minutes** (`*/5 * * * *`). No auth, same as the existing purge cron. It does one small indexed query when nothing is due, and never sends the same reminder twice.
