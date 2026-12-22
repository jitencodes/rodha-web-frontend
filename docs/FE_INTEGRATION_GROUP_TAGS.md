# Forum Tags — FE Integration Guide

Admin creates tags and maps each one to one or more **forums** (`doubt_forum` groups). When creating a topic, the user can pick any of that forum's tags.

## 1. Tag master (admin panel)

Permissions: `read_group_tags` (view), `write_group_tags` (add / edit / delete).

| Method & path | Purpose |
|---|---|
| `GET /rodha/api/group-tags` | List page. Query: `page`, `limit`, `search`, `isActive`, `forumId`, `sortBy` (`id`, `name`, `createdAt`, `updatedAt`), `sortOrder` |
| `GET /rodha/api/group-tags/:id` | Open one tag for the edit form |
| `POST /rodha/api/group-tags` | Add a tag |
| `PUT /rodha/api/group-tags/:id` | Edit name, forums or active status (send any one or more) |
| `DELETE /rodha/api/group-tags/:id` | Delete, only if no topic uses it (otherwise 409) |

Forum multi-select options: existing `GET /rodha/api/groups?group_type=doubt_forum`.

```json
POST /rodha/api/group-tags
{ "name": "Algebra", "forumIds": [12, 15], "isActive": true }
```

`name` (max 100, unique) and `forumIds` (at least one) are required; `isActive` defaults to `true`. On edit, `forumIds` replaces the whole list.

```json
{
  "id": 1,
  "name": "Algebra",
  "isActive": true,
  "createdAt": "…",
  "updatedAt": "…",
  "forums": [{ "id": 12, "name": "Maths Forum" }],
  "usageCount": 4
}
```

`usageCount` = number of topics using the tag.

## 2. Tags dropdown on the topic form

Active tags mapped to that forum only.

| Where | API |
|---|---|
| Admin | `GET /rodha/api/groups/tags?group_id=12` |
| App / web | `GET /rodha/api/app/groups/:groupRef/tags` (id or slug) |

Response: `data.items: [{ "id": 1, "name": "Algebra" }]`

## 3. Create topic

Existing APIs, with a new optional `tags` field (array of tag ids):

- Admin: `POST /rodha/api/groups/topics`
- App / web: `POST /rodha/api/app/groups/:groupRef/topics`

```json
{ "title": "Quadratic doubt", "content": "…", "tags": [1, 3] }
```

(Admin also sends `group_id`, as before.) An inactive tag, or a tag not mapped to the forum, returns 400.

## 4. Where tags come back

Every topic now has `tags: [{ id, name }]` (`[]` when none):

- topic list, topic detail and create response (admin and app)
- web `latest_topics` / `trending_topics`
- `groupTopic` inside messages; `topic` inside message reports and audit logs

If a tag is later made inactive or unmapped from the forum, topics that already have it keep showing it. It just can't be picked for new topics.
