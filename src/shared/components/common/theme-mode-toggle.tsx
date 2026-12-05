"use client";
import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import { Icon } from "@/shared/components/common/hugeicon";

export function ThemeModeToggle({ className = "" }: { className?: string }) {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch
  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  const isDark = resolvedTheme === "dark";

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <Button
      onClick={toggleTheme}
      variant="ghost"
      size="icon"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`text-muted-foreground hover:bg-muted hover:text-foreground ${className}`}
    >
      <span
        className={`flex transition-transform duration-200 ${isDark ? "scale-0 rotate-90" : "scale-100 rotate-0"}`}
      >
        <Icon icon={Sun03Icon} className="size-[1.2rem]" />
      </span>
      <span
        className={`absolute flex transition-transform duration-200 ${isDark ? "scale-100 rotate-0" : "scale-0 -rotate-90"}`}
      >
        <Icon icon={Moon02Icon} className="size-[1.2rem]" />
      </span>
    </Button>
  );
}
