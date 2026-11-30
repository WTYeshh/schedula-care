"use client";

import { useEffect, useState } from "react";
import { User, Lock, Database, Server, Radio, Check } from "lucide-react";

export default function ProfileSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState("");

  // Profile Form state
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [timeZone, setTimeZone] = useState("UTC");

  // Password Form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/host/profile");
      const data = await res.json();
      if (data.success && data.profile) {
        setFullName(data.profile.fullName || "");
        setUsername(data.profile.username || "");
        setBio(data.profile.bio || "");
        setProfileImage(data.profile.profileImage || "");
        setTimeZone(data.profile.timeZone || "UTC");
        setEmail(data.profile.user?.email || "");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError("");
    setProfileSuccess(false);

    try {
      const res = await fetch("/api/host/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          username,
          bio,
          profileImage: profileImage || undefined,
          timeZone,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update profile");
      }

      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      setProfileError(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess(false);

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/host/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update password");
      }

      setPasswordSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err: any) {
      setPasswordError(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-neutral-400 font-mono text-xs">Loading profile...</div>;
  }

  return (
    <div className="space-y-8 max-w-4xl font-mono text-xs">
      <div className="border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <h2 className="text-xl font-bold uppercase tracking-tight text-black dark:text-white">
          Profile & Account Settings
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Manage your public booking handle, bio, timezone, and security credentials.
        </p>
      </div>

      {/* Profile Details Card */}
      <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-white dark:bg-black space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
          Public Profile Information
        </h3>

        {profileError && (
          <div className="p-3 border border-red-500 text-red-500 text-[11px]">
            {profileError}
          </div>
        )}

        {profileSuccess && (
          <div className="p-3 border border-black dark:border-white text-black dark:text-white text-[11px] flex items-center gap-2">
            <Check className="w-3.5 h-3.5" />
            <span>Profile successfully updated!</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent focus:border-black dark:focus:border-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
                Booking Username (Public URL)
              </label>
              <div className="flex items-center">
                <span className="px-3 py-2 bg-neutral-100 dark:bg-neutral-900 border border-r-0 border-neutral-300 dark:border-neutral-700 text-neutral-500">
                  /book/
                </span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent focus:border-black dark:focus:border-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
                Account Email
              </label>
              <input
                type="email"
                disabled
                value={email}
                className="w-full px-3 py-2 border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-neutral-400 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
                Time Zone
              </label>
              <select
                value={timeZone}
                onChange={(e) => setTimeZone(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent focus:border-black dark:focus:border-white focus:outline-none"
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
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
              Bio / Introduction
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent focus:border-black dark:focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
              Profile Avatar Image URL (Optional)
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={profileImage}
              onChange={(e) => setProfileImage(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent focus:border-black dark:focus:border-white focus:outline-none"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 bg-black text-white dark:bg-white dark:text-black uppercase tracking-wider text-[11px] font-bold disabled:opacity-50"
            >
              {savingProfile ? "Saving..." : "Update Profile"}
            </button>
          </div>
        </form>
      </div>

      {/* Security & Password Card */}
      <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-white dark:bg-black space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
          Security & Password
        </h3>

        {passwordError && (
          <div className="p-3 border border-red-500 text-red-500 text-[11px]">
            {passwordError}
          </div>
        )}

        {passwordSuccess && (
          <div className="p-3 border border-black dark:border-white text-black dark:text-white text-[11px] flex items-center gap-2">
            <Check className="w-3.5 h-3.5" />
            <span>Password updated!</span>
          </div>
        )}

        <form onSubmit={handleSavePassword} className="space-y-4 max-w-md">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent focus:border-black dark:focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent focus:border-black dark:focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent focus:border-black dark:focus:border-white focus:outline-none"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={savingPassword}
              className="px-5 py-2.5 bg-black text-white dark:bg-white dark:text-black uppercase tracking-wider text-[11px] font-bold disabled:opacity-50"
            >
              {savingPassword ? "Updating..." : "Change Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
