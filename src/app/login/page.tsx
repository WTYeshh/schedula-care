"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ThemeToggle from "@/components/theme/ThemeToggle";
import { Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Login failed");
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white flex flex-col justify-between p-6 sm:p-12 font-mono text-xs selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black">
      {/* Top Header */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between pb-6 border-b border-neutral-200 dark:border-neutral-800">
        <Link
          href="/"
          title="Return to Schedula"
          className="flex items-center gap-2 cursor-pointer select-none hover:opacity-80 transition-opacity"
        >
          <div className="w-6 h-6 bg-black dark:bg-white text-white dark:text-black font-bold flex items-center justify-center text-xs">
            S
          </div>
          <span className="font-bold uppercase tracking-wider text-xs">Schedula</span>
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/admin"
            className="text-neutral-500 hover:text-black dark:hover:text-white uppercase font-bold text-[11px]"
          >
            Admin
          </Link>
        </div>
      </div>

      {/* Login Box */}
      <div className="max-w-md w-full mx-auto my-8 border border-neutral-300 dark:border-neutral-800 p-8 bg-white dark:bg-black space-y-6">
        <div>
          <h2 className="text-base font-bold uppercase tracking-wider">
            Host Sign In
          </h2>
          <p className="text-neutral-500 text-xs font-sans mt-1">
            Access your practice appointments, availability, and bookings.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 border border-red-500/40 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs leading-relaxed">
              {errorMsg}
            </div>
          )}

          <div className="space-y-1">
            <label className="block text-[10px] uppercase font-bold text-neutral-500">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="charan@schedula.io or clinic@schedula.io"
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-black text-black dark:text-white text-xs font-mono focus:outline-none focus:border-black dark:focus:border-white"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[10px] uppercase font-bold text-neutral-500">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-black text-black dark:text-white text-xs font-mono focus:outline-none focus:border-black dark:focus:border-white"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold uppercase text-xs tracking-wider border border-black dark:border-white transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{loading ? "Signing in..." : "Sign In"}</span>
            </button>
          </div>
        </form>

        {/* Demo Credentials Box */}
        <div className="p-3 border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-[11px] space-y-1.5 font-mono">
          <span className="font-bold uppercase text-neutral-500 block">
            Demo Credentials:
          </span>
          <div className="flex justify-between border-b border-neutral-200 dark:border-neutral-800 pb-1">
            <span>Solo Doctor:</span>
            <span className="font-bold">charan@schedula.io (password123)</span>
          </div>
          <div className="flex justify-between">
            <span>Practice Clinic:</span>
            <span className="font-bold">clinic@schedula.io (password123)</span>
          </div>
        </div>

        <div className="text-center text-[11px] text-neutral-500 pt-2 border-t border-neutral-200 dark:border-neutral-800">
          Need an account?{" "}
          <Link
            href="/register"
            className="text-black dark:text-white font-bold underline uppercase"
          >
            Sign up
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-md w-full mx-auto text-center pt-6 text-[10px] text-neutral-400">
        <Link href="/admin" className="hover:underline">Schedula Admin Console</Link>
      </footer>
    </div>
  );
}
