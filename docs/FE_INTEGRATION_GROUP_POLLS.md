# Group Polls — FE Integration Guide

WhatsApp-style polls inside a **group chat**. Admin / staff create a poll, members vote, everyone sees the counts live. Only the admin panel can see **who** voted.

Postman: `postman/Groups_Admin_APIs.postman_collection.json` → **07 - Polls**, and `postman/Groups_App_APIs.postman_collection.json` → **05 - Polls**.

---

## How it works

1. Admin opens a group chat and creates a poll (question + 2–12 options, one or many answers).
2. The poll appears in the chat like a message, for everyone, live (`message:new`).
3. A student or mentor taps an option. Counts update live for everyone in the chat (`poll:updated`).
4. They can tap another option to change, or untick to remove their vote, anytime.
5. In the admin panel, **View votes** opens the report: each option with its count, % and the list of voters with time.

### Rules (enforced by the backend)

| Rule | Detail |
|---|---|
| Where | **Group chat only** for now. Channels and forums return 400. |
| Who creates | Admin and plain subadmin. Not mentors, not students. |
| Who votes | Active members of the chat (students + mentors). Admin / plain subadmin **cannot** vote. |
| What members see | Vote count per option, total voters, and their own ticks. **No names.** |
| What admin sees | Same chat UI as members (no ticks) + the report with voter names. |
| Options | 2–12, each 1–100 chars, no duplicates. Question 1–255 chars. Blocked words are checked. |
| One or many answers | Set by `allow_multiple` when creating. Can't change later. |
| Edit | Polls can't be edited. Delete / moderate the message as usual; a deleted poll can't be voted on. |
| Archived group / left member | Can't vote. |
| Closing / end time | None (same as WhatsApp). |

---

## The `poll` object (in every message)

Every message from the existing message APIs (list, `message:new`, reactions, etc.) now has a `poll` field:
- normal message → `"poll": null`
- poll message → the question is the message `content`, and:

```json
"poll": {
  "id": 7,
  "allowMultiple": false,
  "totalVoters": 15,
  "options": [
    { "id": 31, "text": "Monday", "position": 1, "voteCount": 10, "votedByMe": true },
    { "id": 32, "text": "Wednesday", "position": 2, "voteCount": 5, "votedByMe": false }
  ]
}
```

- `totalVoters` = people who voted. With multiple answers, option counts can add up to more than this.
- Bar width = `voteCount / totalVoters` (WhatsApp style). Show 0 when `totalVoters` is 0.
- `votedByMe` is correct in the **app message list** and in the **vote response**. In socket events it is always `false` — keep your own ticks.
- Show "Select one" or "Select one or more" from `allowMultiple`.

---

## App (students / mentors)

### Vote, change or remove — `POST /rodha/api/app/groups/messages/:messageId/poll-vote`

`:messageId` is the poll **message** id (the `id` of the message, not `poll.id`).

Send the options that should be ticked **after** the tap. It replaces the previous choice.

| User action | Body |
|---|---|
| Tap an option (single answer) | `{ "option_ids": [31] }` |
| Tap a different option (single answer) | `{ "option_ids": [32] }` |
| Tick another option (multiple answers) | `{ "option_ids": [31, 32] }` (all ticked ones) |
| Untick everything | `{ "option_ids": [] }` |

Response: the poll message with new counts and your ticks. Update the message from it.

| Error | When |
|---|---|
| 400 | More than one option on a single-answer poll, option not in this poll, not a poll, poll deleted, group archived |
| 403 | Not a member, or admin / plain subadmin |
| 404 | Message not found or not visible to you |

### Live updates

In the chat screen (after `group:join`):
- `message:new` with a `poll` → a new poll; add it like any message.
- `poll:updated` → `{ groupId, messageId, pollId, totalVoters, options: [{ id, voteCount }] }`. Update counts; keep your ticks.

Details: `postman/Groups_Polls_Socket_IO.md`.

---

## Admin panel

All need the admin token. Base: `/rodha/api/groups`.

### 1. Create poll — `POST /polls` (needs `write_groups`)

```json
{
  "group_id": 12,
  "question": "Which day for the revision class?",
  "options": ["Monday", "Wednesday", "Friday"],
  "allow_multiple": false
}
```

Returns the new chat message with its `poll` (201). It's also pushed to the chat as `message:new` and sends the normal new-message push notification ("📊 Poll: …"). The chat list preview shows "📊 Poll: <question>".

### 2. Chat screen

Same as members: show the poll from the message list / socket. Admin can't vote, so don't make options tappable. Add a **View votes** button that opens the report below.

### 3. Polls of a group — `GET /polls?group_id=12&page=1&limit=20` (needs `read_groups`)

Every poll in the group, newest first, with results:

```json
{
  "id": 7, "messageId": 101, "groupId": 12,
  "question": "Which day for the revision class?",
  "allowMultiple": false,
  "messageStatus": "Active",
  "createdAt": "…", "createdBy": { "id": "…", "fullName": "…" },
  "totalVoters": 15,
  "options": [
    { "id": 31, "text": "Monday", "position": 1, "voteCount": 10, "percentage": 66.7 },
    { "id": 32, "text": "Wednesday", "position": 2, "voteCount": 5, "percentage": 33.3 }
  ]
}
```

`messageStatus` is `Deleted` / `Moderated` when the poll message was removed.

### 4. View votes — `GET /polls/:pollId?option_id=&page=1&limit=20` (needs `read_groups`)

`:pollId` is `poll.id`. Leave `option_id` empty for all voters, or pass it for one option's section.

```json
{
  "poll": { "...same as the list item above..." },
  "voters": {
    "items": [
      {
        "optionId": 31,
        "optionText": "Monday",
        "votedAt": "2026-12-02T10:15:00.000+05:30",
        "user": { "id": "…", "fullName": "…", "email": "…", "mobile": "…", "userType": "STUDENT", "profilePicturePath": "…" }
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 15, "totalPages": 1 }
  }
}
```

Suggested UI: one section per option (from `poll.options`, with count and %), and load each section's voters with `option_id`.
