# Forum Topic Pin — FE Integration Guide

Admin can pin **one topic per forum**. The pinned topic comes first in the topic list, so the app and website can show it on top.

## Pin / unpin (admin panel)

```
PATCH /rodha/api/groups/topics/:topicId/pin
{ "is_pinned": true }     // pin
{ "is_pinned": false }    // unpin
```

- Who: admin and subadmins with `write_groups` (subadmins only for forums they manage).
- `isPinned` (camelCase) is also accepted. The value must be `true` or `false`.
- Pinning a topic **unpins the forum's previously pinned topic** automatically.
- Response: the updated topic (same shape as a topic list item), message `Topic pinned successfully` / `Topic unpinned successfully`.

| Status | When |
|---|---|
| 400 | `is_pinned` missing / not true or false, invalid topic id, group is not a forum, group is archived |
| 403 | Not admin / subadmin, or missing permission |
| 404 | Topic not found, or a subadmin who doesn't manage this forum |

## `isPinned` in responses

Every topic now has `isPinned` (boolean, default `false`):

- topic list, topic detail, create topic and pin responses (admin and app)
- web `latest_topics` / `trending_topics`
- `groupTopic` inside messages; `topic` inside message reports and audit logs

## Order

Topic lists (`GET /rodha/api/groups/topics`, `GET /rodha/api/app/groups/:groupRef/topics`) always return the pinned topic **first on page 1**, then the rest in the chosen sort. With `search`, the pinned topic only appears if it matches.

The web `latest_topics` / `trending_topics` keep their own order (newest / most answers); use `isPinned` there if you want a pin badge.

Each pin / unpin is recorded in the audit log as `TOPIC_UPDATED` with `metadata.isPinned`.
