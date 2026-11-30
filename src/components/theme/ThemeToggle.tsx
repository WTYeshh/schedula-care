"use client";

import { useTheme } from "./ThemeProvider";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, setTheme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = theme === "dark";

  return (
    <div
      role="group"
      aria-label="Theme selection"
      className={`inline-flex items-center border border-neutral-300 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 p-0.5 text-xs font-mono font-bold select-none ${className}`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setTheme("light");
        }}
        aria-pressed={!isDark}
        title="Switch to Light / White Theme"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 tracking-wider uppercase transition-colors cursor-pointer ${
          !isDark
            ? "bg-black text-white"
            : "text-neutral-400 hover:text-white"
        }`}
      >
        <Sun className="w-3.5 h-3.5" />
        <span>LIGHT</span>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setTheme("dark");
        }}
        aria-pressed={isDark}
        title="Switch to Dark / Black Theme"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 tracking-wider uppercase transition-colors cursor-pointer ${
          isDark
            ? "bg-white text-black"
            : "text-neutral-500 hover:text-black"
        }`}
      >
        <Moon className="w-3.5 h-3.5" />
        <span>DARK</span>
      </button>
    </div>
  );
}
