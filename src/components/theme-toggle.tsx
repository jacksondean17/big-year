"use client";

import { useEffect, useState } from "react";
import { DropdownMenu } from "radix-ui";
import { Check, Monitor, Moon, Sun, SunMoon } from "lucide-react";
import { THEME_STORAGE_KEY, type ThemePref } from "@/lib/theme";

declare global {
  interface Window {
    __applyTheme?: () => void;
  }
}

const OPTIONS: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

function readPref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    if (v === "light" || v === "dark") return v;
  } catch {}
  return "system";
}

export function ThemeToggle() {
  // null until mounted: the server can't know the stored preference.
  const [pref, setPref] = useState<ThemePref | null>(null);

  useEffect(() => {
    setPref(readPref());
  }, []);

  const choose = (next: ThemePref) => {
    setPref(next);
    try {
      if (next === "system") localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {}
    // Defined by the inline script in layout.tsx, which owns the logic.
    window.__applyTheme?.();
  };

  const Icon = pref ? OPTIONS.find((o) => o.value === pref)!.icon : SunMoon;
  const item =
    "flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-accent";

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          aria-label="Color theme"
          title="Color theme"
        >
          <Icon className="size-[18px]" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-40 rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-[var(--shadow-lg)] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <DropdownMenu.Label className="eyebrow px-2.5 pt-1.5 pb-2">Theme</DropdownMenu.Label>
          <DropdownMenu.RadioGroup
            value={pref ?? "system"}
            onValueChange={(v) => choose(v as ThemePref)}
          >
            {OPTIONS.map(({ value, label, icon: OptIcon }) => (
              <DropdownMenu.RadioItem key={value} value={value} className={item}>
                <OptIcon className="size-4 text-muted-foreground" />
                {label}
                <DropdownMenu.ItemIndicator className="ml-auto">
                  <Check className="size-4 text-primary" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
