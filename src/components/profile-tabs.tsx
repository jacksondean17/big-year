"use client";

import { useState } from "react";

export type ProfileTab = {
  id: string;
  label: string;
  count?: number;
  content: React.ReactNode;
};

export function ProfileTabs({
  tabs,
  defaultTab,
}: {
  tabs: ProfileTab[];
  defaultTab?: string;
}) {
  const [active, setActive] = useState(defaultTab ?? tabs[0]?.id);
  const current = tabs.find((t) => t.id === active) ?? tabs[0];

  return (
    <div>
      <div
        role="tablist"
        aria-label="Profile sections"
        className="mb-5 flex gap-1 overflow-x-auto border-b [scrollbar-width:none]"
      >
        {tabs.map((t) => {
          const selected = t.id === current?.id;
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`panel-${t.id}`}
              id={`tab-${t.id}`}
              onClick={() => setActive(t.id)}
              className={`relative -mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 pb-3 pt-1 font-display text-[1.05rem] font-semibold transition-colors ${
                selected
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
              {t.count != null && (
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-xs nums ${
                    selected ? "bg-primary/12 text-primary" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {current && (
        <div role="tabpanel" id={`panel-${current.id}`} aria-labelledby={`tab-${current.id}`}>
          {current.content}
        </div>
      )}
    </div>
  );
}
