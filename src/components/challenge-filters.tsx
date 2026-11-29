"use client";

import { useState, useEffect } from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpDown,
  ArrowUpNarrowWide,
  LayoutGrid,
  List,
  Search,
  X,
} from "lucide-react";
import type { SortOption, SortDirection, ViewMode } from "@/lib/types";
import { FilterBar } from "@/components/filter-bar";

interface ChallengeFiltersProps {
  categories: string[];
  categoryCounts?: Record<string, number>;
  totalCount?: number;
  selectedCategory: string | null;
  searchQuery: string;
  selectedSort: SortOption;
  sortDirection: SortDirection;
  selectedSort2: SortOption | null;
  sortDirection2: SortDirection;
  viewMode: ViewMode;
  onCategoryChange: (category: string | null) => void;
  onSearchChange: (query: string) => void;
  onSortChange: (sort: SortOption) => void;
  onSortDirectionToggle: () => void;
  onSort2Change: (sort: SortOption | null) => void;
  onSort2DirectionToggle: () => void;
  onViewModeChange: (mode: ViewMode) => void;
}

const sortOptions: { value: SortOption; label: string }[] = [
  { value: "default", label: "Default order" },
  { value: "new", label: "Newest" },
  { value: "popular", label: "Upvotes" },
  { value: "saves", label: "Saves" },
  { value: "controversial", label: "Controversial" },
  { value: "points", label: "Points" },
  { value: "completions", label: "Completions" },
  { value: "time", label: "Time" },
];

function DirectionToggle({
  direction,
  onToggle,
  label,
}: {
  direction: SortDirection;
  onToggle: () => void;
  label: string;
}) {
  const Icon = direction === "desc" ? ArrowDownWideNarrow : ArrowUpNarrowWide;
  return (
    <button
      type="button"
      onClick={onToggle}
      className="inline-flex size-[2.4rem] shrink-0 items-center justify-center rounded-full border border-input bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      aria-label={`${label}: ${direction === "desc" ? "descending" : "ascending"}. Click to reverse.`}
      title={direction === "desc" ? "Descending" : "Ascending"}
    >
      <Icon className="size-4" />
    </button>
  );
}

export function ChallengeFilters({
  categories,
  categoryCounts,
  totalCount,
  selectedCategory,
  searchQuery,
  selectedSort,
  sortDirection,
  selectedSort2,
  sortDirection2,
  viewMode,
  onCategoryChange,
  onSearchChange,
  onSortChange,
  onSortDirectionToggle,
  onSort2Change,
  onSort2DirectionToggle,
  onViewModeChange,
}: ChallengeFiltersProps) {
  const [draft, setDraft] = useState(searchQuery);

  // Sync draft when the committed search changes externally (e.g. restored from sessionStorage)
  useEffect(() => {
    setDraft(searchQuery);
  }, [searchQuery]);

  // Filter as you type; Enter commits immediately.
  useEffect(() => {
    if (draft === searchQuery) return;
    const t = setTimeout(() => onSearchChange(draft), 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  const clearSearch = () => {
    setDraft("");
    onSearchChange("");
  };

  const secondarySortOptions = sortOptions.filter(
    (o) => o.value !== "default" && o.value !== selectedSort
  );

  return (
    <FilterBar>
      <div className="flex flex-wrap items-center gap-2">
        <label className="field min-w-0 flex-1 basis-full sm:basis-64 sm:max-w-md">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search challenges"
            placeholder={totalCount ? `Search ${totalCount} challenges…` : "Search challenges…"}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onSearchChange(draft);
              } else if (e.key === "Escape" && draft) {
                e.preventDefault();
                clearSearch();
              }
            }}
            className="flex-1"
          />
          {(draft || searchQuery) && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </label>

        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <label className="field pr-2">
            <ArrowUpDown className="size-4 shrink-0 text-muted-foreground" />
            <span className="sr-only">Sort by</span>
            <select
              value={selectedSort}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
            >
              {sortOptions.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {selectedSort !== "default" && (
            <DirectionToggle
              direction={sortDirection}
              onToggle={onSortDirectionToggle}
              label="Sort direction"
            />
          )}

          {selectedSort !== "default" && (
            <label className="field pr-2">
              <span className="text-xs text-muted-foreground">then</span>
              <select
                aria-label="Then sort by"
                value={selectedSort2 ?? ""}
                onChange={(e) =>
                  onSort2Change((e.target.value || null) as SortOption | null)
                }
              >
                <option value="">—</option>
                {secondarySortOptions.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {selectedSort2 && (
            <DirectionToggle
              direction={sortDirection2}
              onToggle={onSort2DirectionToggle}
              label="Secondary sort direction"
            />
          )}

          <div className="segmented" role="group" aria-label="View">
            <button
              type="button"
              onClick={() => onViewModeChange("card")}
              aria-pressed={viewMode === "card"}
              aria-label="Card view"
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("table")}
              aria-pressed={viewMode === "table"}
              aria-label="Table view"
            >
              <List className="size-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="chip-row mt-3" role="group" aria-label="Category">
        <button
          type="button"
          className="chip"
          aria-pressed={selectedCategory === null}
          onClick={() => onCategoryChange(null)}
        >
          All
          {totalCount != null && <span className="chip-count">{totalCount}</span>}
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            className="chip"
            aria-pressed={selectedCategory === cat}
            onClick={() =>
              onCategoryChange(selectedCategory === cat ? null : cat)
            }
          >
            {cat}
            {categoryCounts?.[cat] != null && (
              <span className="chip-count">{categoryCounts[cat]}</span>
            )}
          </button>
        ))}
      </div>
    </FilterBar>
  );
}
