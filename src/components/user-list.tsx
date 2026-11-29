"use client";

import { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { FilterBar } from "@/components/filter-bar";
import { UserCard } from "./user-card";
import { getDisplayName, type UserWithSaveCount, type UserSortOption } from "@/lib/types";

interface UserListProps {
  users: UserWithSaveCount[];
  currentUserId?: string;
}

export function UserList({ users, currentUserId }: UserListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSort, setSelectedSort] = useState<UserSortOption>("saves");

  const filtered = useMemo(() => {
    let result = users;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((u) =>
        getDisplayName(u).toLowerCase().includes(q)
      );
    }

    switch (selectedSort) {
      case "name":
        result = [...result].sort((a, b) =>
          getDisplayName(a).localeCompare(getDisplayName(b))
        );
        break;
      case "saves":
        result = [...result].sort((a, b) => b.save_count - a.save_count);
        break;
      case "recent":
        result = [...result].sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        break;
    }

    return result;
  }, [users, searchQuery, selectedSort]);

  const sorts: { value: UserSortOption; label: string }[] = [
    { value: "saves", label: "Most saves" },
    { value: "name", label: "Name" },
    { value: "recent", label: "Newest" },
  ];

  return (
    <div>
      <FilterBar className="flex flex-wrap items-center gap-2">
        <label className="field min-w-0 flex-1 basis-full sm:basis-64 sm:max-w-md">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search users"
            placeholder="Search people…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1"
          />
        </label>
        <div className="segmented sm:ml-auto" role="group" aria-label="Sort by">
          {sorts.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={selectedSort === o.value}
              onClick={() => setSelectedSort(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </FilterBar>

      {searchQuery && (
        <p className="mb-4 text-sm text-muted-foreground">
          {filtered.length} match{filtered.length !== 1 ? "es" : ""}
        </p>
      )}

      <div className="challenge-grid grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((user) => (
          <UserCard
            key={user.id}
            user={user}
            isCurrentUser={user.id === currentUserId}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="panel px-6 py-14 text-center text-muted-foreground">
          No users match your search.
        </div>
      )}
    </div>
  );
}
