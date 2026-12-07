"use client";

import { useRef, useState } from "react";
import { Loader2, Search, X } from "lucide-react";

import {
  buildSearchHref,
  useDebouncedSearchNavigation,
} from "@/hooks/useDebouncedSearchNavigation";
import { useForumSearchPending } from "@/lib/forum/search-pending";
import { cn } from "@/lib/utils";

type ForumSearchFormProps = {
  /** Page the search navigates to (keeps the result URL shareable). */
  action: string;
  defaultValue?: string;
  placeholder: string;
  /** Extra params to keep (e.g. current sort). */
  hidden?: Record<string, string>;
  /** `dark` for the forum header. */
  variant?: "light" | "dark";
  className?: string;
  inputClassName?: string;
  id?: string;
};

/**
 * Search-as-you-type: updates `?q=` (the API `search` param) shortly after
 * typing stops. No submit button; Enter searches right away. Still a GET
 * form, so it works without JS. Custom clear button (the native one is blue).
 */
export function ForumSearchForm({
  action,
  defaultValue = "",
  placeholder,
  hidden,
  variant = "light",
  className,
  inputClassName,
  id,
}: ForumSearchFormProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(defaultValue);
  const [syncedDefault, setSyncedDefault] = useState(defaultValue);
  const [focused, setFocused] = useState(false);
  const { schedule, navigate, cancel } = useDebouncedSearchNavigation();
  const searching = useForumSearchPending();
  const isDark = variant === "dark";

  // Follow URL changes made elsewhere (back button, header links).
  if (syncedDefault !== defaultValue) {
    setSyncedDefault(defaultValue);
    if (!focused) setValue(defaultValue);
  }

  const onChange = (next: string) => {
    setValue(next);
    if (next.trim() === defaultValue.trim()) {
      cancel();
      return;
    }
    schedule(buildSearchHref(action, next, hidden), action);
  };

  const clear = () => {
    setValue("");
    inputRef.current?.focus();
    if (defaultValue) navigate(buildSearchHref(action, "", hidden), action);
  };

  return (
    <form
      action={action}
      method="get"
      role="search"
      className={cn("flex min-w-0 flex-1", className)}
      onSubmit={(event) => {
        event.preventDefault();
        navigate(buildSearchHref(action, value, hidden), action);
      }}
    >
      {Object.entries(hidden ?? {}).map(([name, hiddenValue]) => (
        <input key={name} type="hidden" name={name} value={hiddenValue} />
      ))}
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">{placeholder}</span>
        {searching && value.trim() ? (
          <Loader2
            className={cn(
              "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 animate-spin",
              isDark ? "text-orange-300" : "text-orange-500"
            )}
            aria-hidden
          />
        ) : (
          <Search
            className={cn(
              "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2",
              isDark ? "text-white/70" : "text-neutral-400"
            )}
            aria-hidden
          />
        )}
        <input
          ref={inputRef}
          id={id}
          type="search"
          name="q"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && value) {
              event.preventDefault();
              clear();
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          className={cn(
            "forum-search-input h-9 w-full rounded-lg border pl-9 pr-9 text-body-sm focus:outline-none",
            isDark
              ? "border-white/10 bg-white/10 text-white placeholder:text-white/60 focus:border-orange-400/70 focus:bg-white/15 focus:ring-2 focus:ring-orange-500/25"
              : "border-neutral-200 bg-white text-neutral-900 placeholder:text-neutral-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100",
            inputClassName
          )}
        />
        {value ? (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className={cn(
              "absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400",
              isDark
                ? "text-white/60 hover:bg-white/15 hover:text-white"
                : "text-neutral-400 hover:bg-orange-50 hover:text-orange-600"
            )}
          >
            <X className="size-3.5" aria-hidden />
          </button>
        ) : null}
      </label>
    </form>
  );
}
