import type {
  AddonDependencyGroup,
  AddonViewModel,
} from "@/lib/api/modules/addons/types";

type DepAddon = Pick<AddonViewModel, "id" | "owned" | "dependencyGroups">;

function evaluateRule(
  group: AddonDependencyGroup,
  available: ReadonlySet<number>
): boolean {
  const ids = group.addonIds;
  if (ids.length === 0) return true;
  return group.op === "AND"
    ? ids.every((id) => available.has(id))
    : ids.some((id) => available.has(id));
}

/**
 * Whether a student may tick this add-on given current selection + owned.
 * Owned rows are never tickable. Empty `dependencyGroups` → enabled.
 * See `docs/FE_INTEGRATION_PACKAGE_ADDON_DEPENDENCY_GROUPS.md`.
 */
export function isAddonCheckboxEnabled(
  addon: DepAddon,
  selectedIds: readonly number[],
  ownedIds: readonly number[]
): boolean {
  if (addon.owned) return false;
  const groups = addon.dependencyGroups ?? [];
  if (groups.length === 0) return true;

  const available = new Set<number>([...selectedIds, ...ownedIds]);
  let result = evaluateRule(groups[0]!, available);
  for (let i = 1; i < groups.length; i++) {
    const group = groups[i]!;
    const next = evaluateRule(group, available);
    result = group.join === "OR" ? result || next : result && next;
  }
  return result;
}

/** Owned add-on ids from the package / quote list. */
export function ownedAddonIds(addons: readonly AddonViewModel[]): number[] {
  return addons.filter((addon) => addon.owned).map((addon) => addon.id);
}

/**
 * Drop selected ids whose dependency formula is no longer satisfied
 * (cascade when a prerequisite is unticked).
 */
export function pruneInvalidAddonSelection(
  addons: readonly AddonViewModel[],
  selectedIds: readonly number[]
): number[] {
  const byId = new Map(addons.map((addon) => [addon.id, addon]));
  const owned = ownedAddonIds(addons);
  let next = selectedIds.filter((id) => {
    const addon = byId.get(id);
    return addon != null && addon.selectable;
  });

  let changed = true;
  while (changed) {
    changed = false;
    const kept: number[] = [];
    for (const id of next) {
      const addon = byId.get(id);
      if (!addon) {
        changed = true;
        continue;
      }
      if (!isAddonCheckboxEnabled(addon, next, owned)) {
        changed = true;
        continue;
      }
      kept.push(id);
    }
    next = kept;
  }
  return next;
}

/**
 * Next `addonIds` after a checkbox click — only legal ids, dependents cleared.
 */
export function nextAddonSelection(
  addons: readonly AddonViewModel[],
  selectedIds: readonly number[],
  toggled: AddonViewModel
): number[] | null {
  const owned = ownedAddonIds(addons);
  const isSelected = selectedIds.includes(toggled.id);

  if (isSelected) {
    return pruneInvalidAddonSelection(
      addons,
      selectedIds.filter((id) => id !== toggled.id)
    );
  }

  if (!toggled.selectable) return null;
  if (!isAddonCheckboxEnabled(toggled, selectedIds, owned)) return null;

  return pruneInvalidAddonSelection(addons, [...selectedIds, toggled.id]);
}

function formatRuleIds(
  group: AddonDependencyGroup,
  namesById: ReadonlyMap<number, string>
): string {
  const labels = group.addonIds.map(
    (id) => namesById.get(id) ?? `Add-on ${id}`
  );
  const body = labels.join(` ${group.op} `);
  return labels.length > 1 ? `(${body})` : body;
}

/**
 * Live formula for tooltips / detail cards, e.g.
 * `Mentorship Plus = (Foundation AND Crash) OR Booklet`.
 */
export function formatAddonDependencyFormula(
  addon: Pick<AddonViewModel, "name" | "dependencyGroups">,
  addons: readonly Pick<AddonViewModel, "id" | "name">[]
): string {
  const groups = addon.dependencyGroups ?? [];
  if (groups.length === 0) return "";

  const namesById = new Map(addons.map((item) => [item.id, item.name]));
  let expr = formatRuleIds(groups[0]!, namesById);
  for (let i = 1; i < groups.length; i++) {
    const group = groups[i]!;
    expr = `${expr} ${group.join} ${formatRuleIds(group, namesById)}`;
  }
  return `${addon.name} = ${expr}`;
}

/** Requirement expression only, e.g. `GDPI` or `(Foundation AND Crash) OR Booklet`. */
export function formatAddonDependencyRequirement(
  addon: Pick<AddonViewModel, "name" | "dependencyGroups">,
  addons: readonly Pick<AddonViewModel, "id" | "name">[]
): string {
  const formula = formatAddonDependencyFormula(addon, addons);
  if (!formula.includes(" = ")) return "";
  return formula.split(" = ").slice(1).join(" = ");
}

/**
 * Student-facing unlock hint, e.g.
 * `VARC Booster can only be purchased with GDPI.`
 */
export function formatAddonDependencyUnlockHint(
  addon: Pick<AddonViewModel, "name" | "dependencyGroups">,
  addons: readonly Pick<AddonViewModel, "id" | "name">[]
): string {
  const requires = formatAddonDependencyRequirement(addon, addons);
  if (!requires) {
    return `${addon.name} can only be purchased with its required add-ons.`;
  }
  return `${addon.name} can only be purchased with ${requires}.`;
}
