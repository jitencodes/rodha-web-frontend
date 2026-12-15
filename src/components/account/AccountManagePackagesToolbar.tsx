"use client";

import { ListFilter } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { BottomSheet } from "@/components/ui/BottomSheet";
import { DropdownSelect } from "@/components/ui/DropdownSelect";
import { SearchInput } from "@/components/ui/SearchInput";

type FilterOption = { value: string; label: string };

type AccountManagePackagesToolbarProps = {
  initialSearch: string;
  activeGraphyCategories: string;
  graphyCategoryOptions: FilterOption[];
  activeGraphySubCategory1: string;
  graphySubCategoryOptions: FilterOption[];
};

function FilterIconButton({
  onClick,
  activeCount = 0,
}: {
  onClick: () => void;
  activeCount?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--account-radius)] border border-[var(--account-border)] bg-[var(--account-surface)] text-[var(--account-text)] transition-colors hover:border-[var(--account-accent)]/50 hover:text-[var(--account-accent)]"
      aria-label={
        activeCount > 0 ? `Filters (${activeCount} active)` : "Open filters"
      }
    >
      <ListFilter className="h-4 w-4" aria-hidden />
      {activeCount > 0 ? (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--account-accent)] px-1 text-[10px] font-semibold leading-none text-white">
          {activeCount}
        </span>
      ) : null}
    </button>
  );
}

export function AccountManagePackagesToolbar({
  initialSearch,
  activeGraphyCategories,
  graphyCategoryOptions,
  activeGraphySubCategory1,
  graphySubCategoryOptions,
}: AccountManagePackagesToolbarProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [query, setQuery] = useState(initialSearch);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  useEffect(() => {
    setQuery(initialSearch);
  }, [initialSearch]);

  function hrefFor(next: {
    q?: string;
    graphyCategories?: string;
    graphySubCategory1?: string;
  } = {}): string {
    const params = new URLSearchParams();
    const search = next.q !== undefined ? next.q : query;
    const graphyCategories =
      next.graphyCategories !== undefined
        ? next.graphyCategories
        : activeGraphyCategories;
    const graphySubCategory1 =
      next.graphySubCategory1 !== undefined
        ? next.graphySubCategory1
        : activeGraphySubCategory1;

    const trimmed = search.trim();
    if (trimmed) params.set("q", trimmed);
    if (graphyCategories && graphyCategories !== "all") {
      params.set("graphyCategories", graphyCategories);
    }
    if (graphySubCategory1 && graphySubCategory1 !== "all") {
      params.set("graphySubCategory1", graphySubCategory1);
    }

    const qs = params.toString();
    return qs ? `/account/packages?${qs}` : "/account/packages";
  }

  function navigate(next?: Parameters<typeof hrefFor>[0]) {
    startTransition(() => {
      router.push(hrefFor(next));
    });
  }

  function handleSearch(value: string) {
    setQuery(value);
    navigate({ q: value });
  }

  function clearFilters() {
    setQuery("");
    navigate({
      q: "",
      graphyCategories: "all",
      graphySubCategory1: "all",
    });
  }

  const activeFilterCount = [
    activeGraphyCategories && activeGraphyCategories !== "all",
    activeGraphySubCategory1 && activeGraphySubCategory1 !== "all",
  ].filter(Boolean).length;
  const hasActiveFilters = activeFilterCount > 0 || Boolean(query.trim());

  const filterDropdowns = (
    <>
      {graphyCategoryOptions.length > 0 ? (
        <DropdownSelect
          value={activeGraphyCategories || "all"}
          onChange={(value) =>
            navigate({
              graphyCategories: value,
              graphySubCategory1: "all",
            })
          }
          options={[
            { value: "all", label: "All Sub categories" },
            ...graphyCategoryOptions,
          ]}
          aria-label="Sub category"
          className="w-full min-w-0 md:w-auto md:min-w-[11rem]"
          variant="account"
        />
      ) : null}
      {graphySubCategoryOptions.length > 0 ? (
        <DropdownSelect
          value={activeGraphySubCategory1 || "all"}
          onChange={(value) => navigate({ graphySubCategory1: value })}
          options={[
            { value: "all", label: "All Types" },
            ...graphySubCategoryOptions,
          ]}
          aria-label="Course type"
          className="w-full min-w-0 md:w-auto md:min-w-[11rem]"
          variant="account"
        />
      ) : null}
    </>
  );

  return (
    <div className="mb-5 flex flex-col gap-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative hidden min-w-0 flex-1 flex-wrap items-center gap-3 md:flex">
          {filterDropdowns}
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => clearFilters()}
              className="h-9 shrink-0 rounded-[var(--account-radius)] border border-[var(--account-border)] px-3 text-[13px] font-medium text-[var(--account-text-secondary)] transition-colors hover:border-[var(--account-accent)] hover:text-[var(--account-accent)]"
            >
              Reset Filters
            </button>
          ) : null}
        </div>

        <div className="flex min-w-0 items-center gap-3 md:hidden">
          <FilterIconButton
            onClick={() => setFilterSheetOpen(true)}
            activeCount={activeFilterCount}
          />
          <div className="min-w-0 flex-1">
            <SearchInput
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              onClear={() => handleSearch("")}
              placeholder="Search packages..."
              aria-label="Search enrolled packages"
              variant="account"
            />
          </div>
        </div>

        <div className="hidden w-full shrink-0 md:block md:w-64 lg:w-72">
          <SearchInput
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            onClear={() => handleSearch("")}
            placeholder="Search packages..."
            aria-label="Search enrolled packages"
            variant="account"
          />
        </div>
      </div>

      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filters"
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">{filterDropdowns}</div>
          <div className="sticky bottom-0 flex gap-3 border-t border-[var(--account-border)] bg-[var(--account-surface)] pt-4 pb-1">
            <button
              type="button"
              onClick={() => clearFilters()}
              className="h-11 flex-1 rounded-[var(--account-radius)] border border-[var(--account-border)] text-body-sm font-medium text-[var(--account-text)]"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => setFilterSheetOpen(false)}
              className="h-11 flex-1 rounded-[var(--account-radius)] bg-[var(--account-accent)] text-body-sm font-semibold text-white"
            >
              Apply
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
