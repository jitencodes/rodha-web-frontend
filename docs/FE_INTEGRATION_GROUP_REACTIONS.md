# Group Reactions — FE Integration Guide

Reactions on group messages (chats, channels and forums) are now a **master** managed by the admin.
The admin adds reactions (name + emoji), edits them, or makes them inactive. The app loads the active list and reacts by sending the reaction **id**.

> **Breaking change.** Reacting with `reaction_type: "like" | "dislike"` no longer works (400).
> Message fields `reactionTypeCount` and `myReaction` are removed. See [What changed](#what-changed-for-existing-screens).

---

## Contents

1. [Reaction object](#1-reaction-object)
2. [Admin panel APIs](#2-admin-panel-apis)
   - 2.1 Reaction master (CRUD)
   - 2.2 Admin chat screen (picker + reacting)
3. [App APIs (student / mentor)](#3-app-apis-student--mentor)
4. [Reactions inside a message (admin + app)](#4-reactions-inside-a-message-admin--app)
5. [Live updates (socket)](#5-live-updates-socket)
6. [Rules](#6-rules)
7. [What changed for existing screens](#what-changed-for-existing-screens)

---

## 1. Reaction object

| Field | Type | Notes |
|---|---|---|
| `id` | number | Send this when reacting |
| `name` | string | 1–64 chars, unique (case-insensitive), e.g. `Heart` |
| `emoji` | string | The emoji to show, e.g. `❤️` |
| `isActive` | boolean | Inactive = hidden from the picker, can't be used for new reactions |
| `createdAt` / `updatedAt` | string | IST ISO time (admin APIs only) |

Starting data: `1 = Like 👍`, `2 = Dislike 👎`. Never hardcode ids — always load the list.

---

## 2. Admin panel APIs

Base: `/rodha/api/group-reactions`
Permissions: `read_group_reactions` (view), `write_group_reactions` (add / edit / delete). Admin has all.

### 2.1 Reaction master (CRUD)

| # | Method & path | Purpose |
|---|---|---|
| A1 | `GET /rodha/api/group-reactions` | Master list page (paginated, search, active filter) |
| A2 | `GET /rodha/api/group-reactions/:id` | Open one reaction for the edit form |
| A3 | `POST /rodha/api/group-reactions` | Add a reaction |
| A4 | `PUT /rodha/api/group-reactions/:id` | Edit name / emoji **and** active / inactive toggle (same API) |
| A5 | `DELETE /rodha/api/group-reactions/:id` | Delete — only if never used |

#### A1. List

```
GET /rodha/api/group-reactions?page=1&limit=10&search=hea&isActive=true&sortBy=id&sortOrder=asc
```

| Query | Required | Notes |
|---|---|---|
| `page`, `limit` | no | Default 1 / 10, `limit` max 100 |
| `search` | no | Matches `name` |
| `isActive` | no | `true` / `false`; omit for all |
| `sortBy` | no | `id` (default), `name`, `createdAt`, `updatedAt` |
| `sortOrder` | no | `asc` (default) / `desc` |

```json
{
  "success": true,
  "message": "Reactions fetched successfully",
  "data": {
    "items": [
      {
        "id": 1,
        "name": "Like",
        "emoji": "👍",
        "isActive": true,
        "createdAt": "2026-09-08T07:47:30.679+05:30",
        "updatedAt": "2026-12-07T10:38:28.705+05:30",
        "usageCount": 36
      }
    ],
    "pagination": { "page": 1, "limit": 10, "total": 3, "totalPages": 1 }
  }
}
```

`usageCount` = how many message reactions use it. Use it to decide whether to show **Delete** (0) or only **Inactive** (> 0).

#### A2. Get one

```
GET /rodha/api/group-reactions/3
```
Returns the same object as a list item (with `usageCount`).

#### A3. Add

```
POST /rodha/api/group-reactions
{ "name": "Heart", "emoji": "❤️", "isActive": true }
```

| Field | Required | Notes |
|---|---|---|
| `name` | yes | 1–64 chars, trimmed, unique (case-insensitive) |
| `emoji` | yes | 1–32 chars. Use an emoji picker; send the emoji character itself |
| `isActive` | no | Default `true` |

Response `201` → the created reaction.

#### A4. Edit / activate / deactivate

```
PUT /rodha/api/group-reactions/3
{ "name": "Love", "emoji": "😍" }

PUT /rodha/api/group-reactions/3
{ "isActive": false }
```
Send any one or more of `name`, `emoji`, `isActive`. Use this same API for the status toggle in the list.

#### A5. Delete

```
DELETE /rodha/api/group-reactions/3
```
- Never used → `200 { "id": 3 }`
- Used on any message → `409 "Reaction is already used on messages. Make it inactive instead of deleting."`

#### Errors (master)

| Status | When |
|---|---|
| 400 | Validation failed (`errors` has field messages) / invalid id |
| 403 | Missing permission |
| 404 | Reaction not found |
| 409 | Name already exists / delete of a used reaction |

### 2.2 Admin chat screen (picker + reacting)

The chat screen has its **own** picker API — don't use the master list (A1) here.

| # | Method & path | Purpose |
|---|---|---|
| A6a | `GET /rodha/api/groups/reactions` | Reaction picker in the admin chat — **active reactions only** |
| A6 | `POST /rodha/api/groups/messages/:messageId/reactions` | Add / switch / remove (toggle) my reaction |
| A7 | `DELETE /rodha/api/groups/messages/:messageId/reactions` | Remove my reaction |

Permissions: A6a needs `read_groups`; A6 / A7 need `write_groups` (unchanged).

#### A6a. Picker list

```
GET /rodha/api/groups/reactions
```
Same response as the app picker (B1): `data.items: [{ id, name, emoji }]`, active only, in display order.

#### A6 / A7. React / remove


```
POST /rodha/api/groups/messages/101/reactions
{ "group_id": 5, "reaction_type_id": 3 }

DELETE /rodha/api/groups/messages/101/reactions
{ "group_id": 5 }
```
`camelCase` also accepted: `groupId`, `reactionTypeId`.
Response: same as app (see section 3, B2).

---

## 3. App APIs (student / mentor)

Auth: normal app login token. No admin permission needed.

| # | Method & path | Purpose |
|---|---|---|
| B1 | `GET /rodha/api/app/group-reactions` | Reaction picker (active only) |
| B2 | `POST /rodha/api/app/groups/messages/:messageId/reactions` | Add / switch / remove (toggle) my reaction |
| B3 | `DELETE /rodha/api/app/groups/messages/:messageId/reactions` | Remove my reaction |

#### B1. Picker list

```
GET /rodha/api/app/group-reactions
```
```json
{
  "success": true,
  "message": "Reactions fetched successfully",
  "data": {
    "items": [
      { "id": 1, "name": "Like", "emoji": "👍" },
      { "id": 2, "name": "Dislike", "emoji": "👎" },
      { "id": 3, "name": "Heart", "emoji": "❤️" }
    ]
  }
}
```
Already in display order. Load once when the chat / forum opens (or cache for the session) and show these in the long-press picker.

#### B2. React (toggle)

```
POST /rodha/api/app/groups/messages/101/reactions
{ "group_id": 5, "reaction_type_id": 3 }
```
- Group: `group_id` **or** `group_slug` (camelCase also accepted).
- `reaction_type_id` (or `reactionTypeId`) — required, from B1.

What happens:

| My current reaction | I send | `data.action` |
|---|---|---|
| none | 3 | `added` |
| 1 | 3 | `switched` |
| 3 | 3 | `removed` (tap same emoji again = remove) |

```json
{
  "success": true,
  "message": "Reaction added successfully",
  "data": {
    "action": "added",
    "reaction": {
      "id": 88,
      "messageId": 101,
      "userId": "…",
      "reactionTypeId": 3,
      "createdAt": "2026-12-07T10:39:17.300+05:30",
      "reactionType": { "id": 3, "name": "Heart", "emoji": "❤️" },
      "user": { "id": "…", "fullName": "Riya", "profilePicturePath": null }
    },
    "message": {
      "id": 101,
      "reactionCounts": [
        { "reactionTypeId": 3, "name": "Heart", "emoji": "❤️", "count": 1 }
      ],
      "myReactionTypeId": 3,
      "reactions": [ … ]
    }
  }
}
```
`reaction` is `null` when `action` is `removed`. Replace the message in your list with `data.message`.

#### B3. Remove

```
DELETE /rodha/api/app/groups/messages/101/reactions
{ "group_id": 5 }
```
Same response shape, `action: "removed"`. 404 if I had no reaction.

#### Errors (reacting — admin + app)

| Status | Message | When |
|---|---|---|
| 400 | Validation failed | `reaction_type_id` missing / not a number |
| 400 | Reaction is inactive | Admin made it inactive after you loaded the picker → reload B1 |
| 400 | Message is not available for reactions | Message deleted / moderated |
| 400 | Group is archived and read-only | Archived group |
| 403 | — | Not a member / not allowed to react in this group |
| 404 | Reaction not found / Message not found | Wrong id |

---

## 4. Reactions inside a message (admin + app)

Every message from the existing message APIs (list, send, edit, replies, topics) and socket events now has:

```json
{
  "reactionCounts": [
    { "reactionTypeId": 1, "name": "Like", "emoji": "👍", "count": 4 },
    { "reactionTypeId": 3, "name": "Heart", "emoji": "❤️", "count": 2 }
  ],
  "myReactionTypeId": 1,
  "reactions": [
    {
      "id": 12,
      "reactionTypeId": 1,
      "userId": "…",
      "createdAt": "…",
      "user": { "id": "…", "fullName": "…", "profilePicturePath": null },
      "reactionType": { "id": 1, "name": "Like", "emoji": "👍" }
    }
  ]
}
```

| Field | Use |
|---|---|
| `reactionCounts` | Chips under the message (`emoji count`). Only reactions with count > 0. Empty array = no reactions. Ordered by reaction id |
| `myReactionTypeId` | Highlight my chip. `null` = I haven't reacted |
| `reactions` | "Who reacted" sheet (tap on chips) |

Reactions that were later made **inactive** still show on old messages (counts stay). They just can't be picked again. Users can still remove their own.

---

## 5. Live updates (socket)

Event `reaction:updated` (unchanged name) → payload `{ action, reaction, message }`.

- Replace the message with `payload.message` **but keep your own `myReactionTypeId`** — the broadcast is shared by everyone, so `myReactionTypeId` is always `null` in it.
- Your own reaction state comes from the B2 / B3 (or A6 / A7) response.

---

## 6. Rules

| Rule | Detail |
|---|---|
| One reaction per user per message | Same as WhatsApp. Picking another switches it |
| Where | All group types: group chat, broadcast channel, doubt forum |
| Pickers | Admin chat (A6a) and app (B1) return **active reactions only**. The master list (A1) returns all |
| Inactive reaction | Hidden from picker, can't be added, still visible on old messages |
| Delete | Only never-used reactions; otherwise make inactive |
| Order | By reaction id (oldest first) |

---

## What changed for existing screens

| Before | Now |
|---|---|
| Body `reaction_type: "like"` | Body `reaction_type_id: 1` |
| `message.reactionTypeCount: { like, dislike }` | `message.reactionCounts: [{ reactionTypeId, name, emoji, count }]` |
| `message.myReaction: "like" \| "dislike" \| null` | `message.myReactionTypeId: number \| null` |
| `reactionType: { id, key, label }` | `reactionType: { id, name, emoji }` |
| Hardcoded 👍 / 👎 buttons | App picker `GET /rodha/api/app/group-reactions`, admin chat picker `GET /rodha/api/groups/reactions` |
| — | New admin master screen (section 2.1) |
