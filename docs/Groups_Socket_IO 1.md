# Groups realtime (Socket.io) — FE guide

Realtime is for **`group_chat` only**. Forum / broadcast use REST (+ FCM). Do not open a socket on those screens.

## Connect

Same host/port as the API. Path is **`/socket.io`** (not under `/rodha/api`).

```js
import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
  path: "/socket.io",
  auth: { token: accessToken }, // same JWT as REST Bearer
});
```

Via ngrok free: use the ngrok https origin and, if the browser interstitial blocks the handshake:

```js
extraHeaders: { "ngrok-skip-browser-warning": "true" }
```

No other special headers. (`Authorization: Bearer <token>` also works; `auth.token` is enough.)

**Server must have `ENABLE_GROUPS=true`.** When the flag is off the socket server is not started at all, so the connection fails (handshake 404). REST group APIs are off too in that case.

**Production / behind a proxy:** the socket path is `/socket.io` on the API host, **not** `/rodha/api/socket.io`. The reverse proxy (nginx) must forward `/socket.io` to the Node app with WebSocket upgrade enabled (`Upgrade` / `Connection` headers). Confirm the exact public socket URL with whoever manages the server before going live.

A bad or expired token fails the handshake with `connect_error` → `err.message === "unauthorized"`. Refresh the token and reconnect.

Who can join a room: **group member** or **ADMIN / SUBADMIN**. Archived chats can join (listen only); writes stay on REST and remain blocked.

---

## Send message + socket — does FE send extra params?

**No.** Use the normal send-message REST API:

- App: `POST /rodha/api/app/groups/messages`
- Admin: `POST /rodha/api/groups/messages`

For `group_chat`, body is the usual fields (`group_id` / `group_slug`, `content`, optional files). **Do not** send `topic_id` / `parent_message_id` for chat.

Backend loads the group from DB, checks `type`, and if it is `group_chat` emits `message:new` to room `group:{id}` after a successful write. Same for edit / delete / react. FE does not pass any “emit” or “realtime” flag.

---

## Events FE sends

| When | Event | Payload |
|------|--------|---------|
| Open chat screen | `group:join` | `{ groupId }` → ack `{ ok: boolean, message?: string }` |
| Leave chat screen | `group:leave` | `{ groupId }` → ack `{ ok: boolean, message?: string }` |
| Typing on/off | `typing` | `{ groupId, isTyping: boolean }` |

Do **not** send messages / edits / reactions over the socket.

---

## Events FE receives (full payloads — no client-side user lookup)

### `typing` (others only; typer does not get own echo)

```json
{
  "groupId": 12,
  "isTyping": true,
  "userId": "uuid",
  "user": {
    "id": "uuid",
    "fullName": "Student One",
    "email": "student@example.com",
    "mobile": "9876543210",
    "userType": "STUDENT",
    "profilePicturePath": "profile-pictures/..."
  }
}
```

### `message:new` / `message:edited` / `message:deleted`

Same shape as the REST message item (dates in IST). Includes author `user`, attachments, reactions, etc.

```json
{
  "id": 101,
  "groupId": 12,
  "groupTopicId": null,
  "parentMessageId": null,
  "userId": "uuid",
  "senderRoleName": null,
  "content": "Hello",
  "status": "Active",
  "editedAt": null,
  "deletedAt": null,
  "createdAt": "2026-09-04T10:00:00.000+05:30",
  "updatedAt": "2026-09-04T10:00:00.000+05:30",
  "user": {
    "id": "uuid",
    "fullName": "Student One",
    "email": "student@example.com",
    "mobile": "9876543210",
    "userType": "STUDENT",
    "profilePicturePath": "profile-pictures/..."
  },
  "groupTopic": null,
  "attachments": [],
  "reactionTypeCount": { "like": 0, "dislike": 0 },
  "reactions": [],
  "replyCount": 0
}
```

`message:deleted` uses the same message object with `status` / `deletedAt` reflecting soft-delete or moderation.

### `reaction:updated`

```json
{
  "action": "added",
  "reaction": {
    "id": 1,
    "messageId": 101,
    "userId": "uuid",
    "reactionTypeId": 1,
    "createdAt": "2026-09-04T10:01:00.000+05:30",
    "reactionType": { "id": 1, "key": "like", "label": "Like" },
    "user": {
      "id": "uuid",
      "fullName": "Student One",
      "email": "student@example.com",
      "mobile": "9876543210",
      "userType": "STUDENT",
      "profilePicturePath": "profile-pictures/..."
    }
  },
  "message": { "...same as message item above..." }
}
```

`action` is one of: `added` | `removed` | `switched`. When removed, `reaction` may be `null`; `message` is still the refreshed message with nested reaction users.

---

## Group lifecycle events (receive only)

Only fired for `group_chat` groups.

### Sent to the chat room (only sockets that did `group:join`)

#### `group:archived`

```json
{ "groupId": 12, "isArchived": true }
```

Admin archived (`true`) or unarchived (`false`) the group. When archived, switch the screen to read-only (hide the composer). Sending stays blocked by REST anyway.

#### `group:deleted`

```json
{ "groupId": 12 }
```

Admin deleted the group. Close the chat screen, `group:leave`, and remove the group from the list.

### Sent only to the affected user (no `group:join` needed)

Every connected socket is automatically in a personal room for its user (all devices of that user get it). **Listen for these right after connecting**, not only on the chat screen.

#### `group:user_added`

```json
{ "groupId": 12, "userId": "uuid" }
```

This user was added to the group: by an admin (single add, bulk import, group create/edit) or by joining from the app. Refresh the group list so the new group shows up.

#### `group:user_removed`

```json
{ "groupId": 12, "userId": "uuid" }
```

This user was removed from the group. The server also drops all of their sockets from the room, so live `message:*` / `typing` events stop. Switch the chat to read-only (they can still read history up to removal via REST) and refresh the group list. Don't `group:join` it again; it will fail with `You must be a group member`.

---

## Suggested FE flow

1. Connect with JWT (ideally once after login, so `group:user_added` / `group:user_removed` arrive even off the chat screen).
2. `group:join` with that `groupId`; wait for `ok: true`.
3. Load history via REST list messages; append/patch from socket events.
4. Send / edit / delete / react via REST only; update UI from REST response **and** from socket (other clients).
5. Emit `typing` while the user types; render others from `typing.user`.
6. Handle `group:archived` / `group:deleted` on the open chat, and `group:user_added` / `group:user_removed` globally.
7. `group:leave` when leaving the chat screen. Disconnect on logout.
8. On reconnect, socket.io does **not** restore rooms: send `group:join` again for the open chat and re-fetch messages via REST to fill the gap.
