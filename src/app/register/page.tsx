"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ThemeToggle from "@/components/theme/ThemeToggle";
import AdminPanelModal from "@/components/admin/AdminPanelModal";
import { Loader2 } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [timeZone, setTimeZone] = useState("UTC");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleFullNameChange = (val: string) => {
    setFullName(val);
    if (!username || username === fullName.toLowerCase().replace(/[^a-z0-9_-]/g, "")) {
      setUsername(val.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9_-]/g, ""));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          username,
          email,
          password,
          timeZone,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Registration failed");
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white flex flex-col justify-between p-6 sm:p-12 font-mono text-xs">
      <AdminPanelModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
      />

      {/* Top Header */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between pb-6 border-b border-neutral-200 dark:border-neutral-800">
        <div
          onDoubleClick={() => setIsAdminOpen(true)}
          title="Double-click logo for Admin Console"
          className="flex items-center gap-2 cursor-pointer select-none"
        >
          <div className="w-6 h-6 bg-black dark:bg-white text-white dark:text-black font-bold flex items-center justify-center text-xs">
            S
          </div>
          <span className="font-bold uppercase tracking-wider text-xs">Schedula</span>
        </div>
        <ThemeToggle />
      </div>

      {/* Register Box */}
      <div className="max-w-md w-full mx-auto my-8 border border-neutral-300 dark:border-neutral-800 p-8 bg-white dark:bg-black space-y-6">
        <div>
          <h2 className="text-base font-bold uppercase tracking-wider">
            Create Host Account
          </h2>
          <p className="text-neutral-500 text-[11px] mt-1">
            Get your public booking page and start accepting appointments.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 border border-red-500 text-red-500 text-[11px]">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
              Full Name
            </label>
            <input
              type="text"
              required
              placeholder="Dr. Charan Kumar"
              value={fullName}
              onChange={(e) => handleFullNameChange(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
              Public Handle (/book/&lt;handle&gt;)
            </label>
            <input
              type="text"
              required
              placeholder="charan"
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
              Email Address
            </label>
            <input
              type="email"
              required
              placeholder="charan@schedula.io"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
              Password (min 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
              Timezone
            </label>
            <select
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
            >
              <option value="UTC" className="bg-white dark:bg-black">UTC</option>
              <option value="America/New_York" className="bg-white dark:bg-black">America/New_York (Eastern)</option>
              <option value="America/Chicago" className="bg-white dark:bg-black">America/Chicago (Central)</option>
              <option value="America/Denver" className="bg-white dark:bg-black">America/Denver (Mountain)</option>
              <option value="America/Los_Angeles" className="bg-white dark:bg-black">America/Los_Angeles (Pacific)</option>
              <option value="Europe/London" className="bg-white dark:bg-black">Europe/London (GMT/BST)</option>
              <option value="Europe/Paris" className="bg-white dark:bg-black">Europe/Paris (CET)</option>
              <option value="Asia/Kolkata" className="bg-white dark:bg-black">Asia/Kolkata (IST)</option>
              <option value="Asia/Singapore" className="bg-white dark:bg-black">Asia/Singapore (SGT)</option>
              <option value="Asia/Tokyo" className="bg-white dark:bg-black">Asia/Tokyo (JST)</option>
            </select>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold uppercase text-xs tracking-wider border border-black dark:border-white transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{loading ? "Creating..." : "Create Account"}</span>
            </button>
          </div>
        </form>

        <div className="text-center text-[11px] text-neutral-500 pt-2 border-t border-neutral-200 dark:border-neutral-800">
          Already registered?{" "}
          <Link
            href="/login"
            className="text-black dark:text-white font-bold underline uppercase"
          >
            Sign in
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-md w-full mx-auto text-center pt-6 text-[10px] text-neutral-400">
        <span>Schedula // Double-click top-left logo for admin console</span>
      </footer>
    </div>
  );
}
