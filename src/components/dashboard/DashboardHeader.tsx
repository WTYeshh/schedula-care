"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Check, LogOut, ExternalLink } from "lucide-react";
import { SessionPayload } from "@/lib/auth";
import ThemeToggle from "@/components/theme/ThemeToggle";

interface Props {
  user: SessionPayload;
}

export default function DashboardHeader({ user }: Props) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const publicUrl = typeof window !== "undefined"
    ? `${window.location.origin}/book/${user.username}`
    : `/book/${user.username}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch (e) {
      console.error(e);
      setLoggingOut(false);
    }
  };

  return (
    <header className="h-16 bg-white dark:bg-black border-b border-neutral-200 dark:border-neutral-800 px-4 md:px-8 flex items-center justify-between text-black dark:text-white">
      <div className="flex items-center gap-3">
        <h1 className="text-sm font-bold uppercase tracking-wider">
          Host: {user.fullName}
        </h1>
        <span className="text-xs text-neutral-400 dark:text-neutral-600 font-mono hidden sm:inline">
          (@{user.username})
        </span>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        {/* Theme Toggle in Header */}
        <ThemeToggle />

        <a
          href="/admin"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase bg-transparent hover:bg-neutral-100 dark:hover:bg-neutral-900 text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white rounded-none transition-colors border border-neutral-300 dark:border-neutral-700"
          title="Open Admin Console"
        >
          <span>Admin</span>
        </a>

        <button
          onClick={copyLink}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase bg-transparent hover:bg-neutral-100 dark:hover:bg-neutral-900 text-black dark:text-white rounded-none transition-colors border border-neutral-300 dark:border-neutral-700"
          title="Copy public booking link"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-black dark:text-white" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-neutral-500" />
              <span className="hidden sm:inline">Copy Link</span>
            </>
          )}
        </button>

        <a
          href={`/book/${user.username}`}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase bg-transparent hover:bg-neutral-100 dark:hover:bg-neutral-900 text-black dark:text-white rounded-none transition-colors border border-neutral-300 dark:border-neutral-700"
        >
          <span>Public Page</span>
          <ExternalLink className="w-3 h-3" />
        </a>

        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase text-neutral-500 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded-none transition-colors border border-transparent hover:border-neutral-300 dark:hover:border-neutral-700"
          title="Sign out"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
