# FE Integration — Package add-on dependency rules

**Branch / release:** `addon-changes-04-12-2026`  
**Audience:** Admin Package Edit (required), Student website cart / package detail / upgrade / checkout (required)  
**Related:** [`FE_INTEGRATION_PACKAGE_ADDONS.md`](./FE_INTEGRATION_PACKAGE_ADDONS.md), [`FE_INTEGRATION_PACKAGE_ADDON_AUTO_APPLY_DISCOUNT.md`](./FE_INTEGRATION_PACKAGE_ADDON_AUTO_APPLY_DISCOUNT.md)  
**Interactive admin prototype:** [`docs/prototypes/package-addon-dependency-groups-admin.html`](./prototypes/package-addon-dependency-groups-admin.html)

---

## One-line summary

Each package↔addon link can require other linked add-ons via **`dependencyGroups`** (UI: **Rule**).  
Admin chooses **AND | OR inside each rule** and **AND | OR when adding the next rule**.  
Student checkboxes stay disabled until the formula is satisfied (`selected ∪ owned`).  
Backend rejects illegal selections.

---

## Who must change what

| Surface | Required? | Work |
|---|---|---|
| **Admin — Package Edit** | **Yes** | Deps cell + Edit popover with per-rule `op` and between-rule `join` |
| **Student — Package detail** | **Yes** | Disable checkboxes from `dependencyGroups` |
| **Student — Cart** | **Yes** | Same; clear dependents on untick; PATCH legal `addonIds` only |
| **Student — Checkout** | **Yes** | Same selection rules (BE re-checks) |
| **Student — Upgrade quote / checkout** | **Yes** | Same; respect `selected` then still gate by rules |
| Orders / pricing snapshots | No | Selection only |

---

## Naming

| UI | API |
|---|---|
| Rule | one object in `dependencyGroups[]` |
| AND / OR on the rule (chips) | `op`: `"AND"` \| `"OR"` |
| AND / OR when adding next rule | `join`: `"AND"` \| `"OR"` (rule 2+) |

---

## Full freedom: how operators work

```ts
dependencyGroups: Array<{
  addonIds: number[];
  op?: "AND" | "OR";    // default "OR" — how ids *inside* this rule combine
  join?: "AND" | "OR";  // default "AND" on rule 2+ — how this rule joins the *previous* result
}>
```

Evaluation is **left → right**:

1. Evaluate rule 1 with its `op`  
2. For each next rule: take previous result, apply that rule’s `join`, then the new rule’s `op`

### Examples (send exactly this)

| Want | Payload |
|---|---|
| Needs C only | `[{ "addonIds": [3], "op": "OR" }]` |
| B **or** C | `[{ "addonIds": [2, 3], "op": "OR" }]` |
| B **and** C | `[{ "addonIds": [2, 3], "op": "AND" }]` **or** two rules with `join: "AND"` |
| (B **or** C) **and** D *(old nested)* | `[{ "addonIds": [2, 3], "op": "OR" }, { "addonIds": [4], "op": "OR", "join": "AND" }]` |
| **(1 and 2) or 3** | `[{ "addonIds": [1, 2], "op": "AND" }, { "addonIds": [3], "op": "OR", "join": "OR" }]` |
| No deps | `[]` / omit |

Top formula preview examples:

- `Mentorship Plus = Crash`
- `Mentorship Plus = Foundation OR Crash`
- `Mentorship Plus = Foundation AND Booklet`
- `Mentorship Plus = (Foundation OR Crash) AND Booklet`
- `Mentorship Plus = (Foundation AND Crash) OR Booklet`

`join` on the **first** rule is ignored (do not send it).

---

## Admin FE — Package Edit

### Row (compact)

`Addon | Auto-apply | Discount | Deps`

- Deps cell = short preview or `None`  
- Click → **Edit dependencies** popover

### Popover

1. **Top formula** always, e.g. `Mentorship Plus = (Foundation AND Crash) OR Booklet`
2. Hint: *Pick AND/OR inside a rule. When adding another rule, pick AND/OR to join.*
3. Each **Rule**: multi-select of other package add-ons + **op** toggle (`AND` | `OR`)
4. **+ Add rule** → choose **join** (`AND` | `OR`), then new rule
5. Remove rule / **Done**

### PUT `/api/website/admin/packages/:id`

```json
{
  "addons": [
    { "addonId": 1, "autoApply": false, "discountAmount": 0 },
    { "addonId": 2, "autoApply": false, "discountAmount": 0 },
    { "addonId": 3, "autoApply": false, "discountAmount": 0 },
    {
      "addonId": 10,
      "autoApply": false,
      "discountAmount": 200,
      "dependencyGroups": [
        { "addonIds": [1, 2], "op": "AND" },
        { "addonIds": [3], "op": "OR", "join": "OR" }
      ]
    }
  ]
}
```

| Field | Default | Meaning |
|---|---|---|
| `addonId` | required | Master id |
| `autoApply` | `false` | Same as before |
| `discountAmount` | `0` | Same as before |
| `dependencyGroups` | `[]` | Rules |
| `dependencyGroups[].op` | `"OR"` | Inside rule |
| `dependencyGroups[].join` | `"AND"` (rule 2+) | Join previous |

Replace-all for `addons` unchanged (omit / `[]` / array).

### Validation

- Targets must be other add-ons in the same `addons[]`
- No self-ref
- Each rule ≥ 1 id
- No duplicate id inside one rule

### GET shape (admin / public / student / cart / upgrade)

```json
{
  "id": 10,
  "name": "Mentorship Plus",
  "autoApply": false,
  "discountAmount": 200,
  "chargedPrice": 800,
  "owned": false,
  "dependencyGroups": [
    { "addonIds": [1, 2], "op": "AND" },
    { "addonIds": [3], "op": "OR", "join": "OR" }
  ]
}
```

---

## Student / website FE

### Enable helper

```ts
type DepGroup = {
  addonIds: number[];
  op?: "AND" | "OR";
  join?: "AND" | "OR";
};

function evaluateRule(group: DepGroup, available: Set<number>): boolean {
  const ids = group.addonIds ?? [];
  if (!ids.length) return true;
  const op = group.op === "AND" ? "AND" : "OR";
  return op === "AND"
    ? ids.every((id) => available.has(id))
    : ids.some((id) => available.has(id));
}

function isAddonCheckboxEnabled(
  addon: { owned: boolean; dependencyGroups?: DepGroup[] },
  selectedIds: number[],
  ownedIds: number[]
): boolean {
  if (addon.owned) return false;
  const available = new Set([...selectedIds, ...ownedIds]);
  const groups = addon.dependencyGroups ?? [];
  if (!groups.length) return true;

  let result = evaluateRule(groups[0]!, available);
  for (let i = 1; i < groups.length; i++) {
    const g = groups[i]!;
    const next = evaluateRule(g, available);
    const join = g.join === "OR" ? "OR" : "AND";
    result = join === "AND" ? result && next : result || next;
  }
  return result;
}
```

### UX

1. Recompute enabled on every selection change  
2. Untick prerequisites → clear/disable dependents that break  
3. Tooltip with formula  
4. Send only checked ids as `addonIds`  
5. Handle **400** from BE  

### APIs (no new endpoints)

| Action | API |
|---|---|
| Cart add | `POST /api/website/student/cart/items` `{ packageId, addonIds? }` |
| Cart change | `PATCH /api/website/student/cart/items/:id` `{ addonIds }` |
| Checkout | `POST /api/website/student/checkout` |
| Upgrade quote | `GET …/packages/upgrades/quote` → `targetPackage.addons` + `selected` |
| Upgrade checkout | `POST …/packages/upgrades/checkout` `{ …, addonIds? }` |

### autoApply

Backend only auto-includes when the full formula is already satisfied; it does not invent OR picks. Cascading AND still works.

---

## Worked example — `(Foundation AND Crash) OR Booklet`

```json
"dependencyGroups": [
  { "addonIds": [1, 2], "op": "AND" },
  { "addonIds": [3], "op": "OR", "join": "OR" }
]
```

| Selected / owned | Mentorship Plus enabled? |
|---|---|
| Foundation only | No |
| Foundation + Crash | Yes |
| Booklet only (owned or selected) | Yes |
| Crash + Booklet | Yes |
| nothing | No |

---

## FAQ

**Q: Can we do (1 AND 2) OR 3?**  
Yes — see table above.

**Q: Defaults if we omit `op` / `join`?**  
`op` → `OR`, `join` (rule 2+) → `AND` (same as the first version of this feature).

**Q: Nested parentheses beyond left-fold?**  
Not supported. Rules fold left → right. Show the live formula so admin sees exact meaning.

**Q: Flat list without operators?**  
Still works: one rule with `op: "OR"` or `op: "AND"`.

---

## Out of scope (BE)

- Building admin/student UI (doc + prototype are the contract)  
- Arbitrary full boolean AST with nested parentheses beyond left-fold rules  
- Dockerfile / CI
