"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  Clock,
  LayoutDashboard,
  User,
  ExternalLink,
  CalendarCheck2,
} from "lucide-react";
import { SessionPayload } from "@/lib/auth";
import AdminPanelModal from "@/components/admin/AdminPanelModal";

interface Props {
  user: SessionPayload;
}

const navItems = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { name: "Appointment Types", href: "/dashboard/appointment-types", icon: Calendar },
  { name: "Availability", href: "/dashboard/availability", icon: Clock },
  { name: "Bookings", href: "/dashboard/bookings", icon: CalendarCheck2 },
  { name: "Profile & Settings", href: "/dashboard/profile", icon: User },
];

export default function DashboardSidebar({ user }: Props) {
  const pathname = usePathname();
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [lastClickTime, setLastClickTime] = useState(0);

  const handleLogoClick = () => {
    const now = Date.now();
    if (now - lastClickTime < 700) {
      setIsAdminOpen(true);
      setLastClickTime(0);
    } else {
      setLastClickTime(now);
    }
  };

  return (
    <>
      <AdminPanelModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
      />

      <aside className="w-full md:w-64 bg-white dark:bg-black text-black dark:text-white border-r border-neutral-200 dark:border-neutral-800 flex flex-col justify-between shrink-0">
        <div>
          {/* Brand with Double-Click Admin trigger */}
          <div
            onClick={handleLogoClick}
            onDoubleClick={() => setIsAdminOpen(true)}
            title="Double-click logo to open Admin Console"
            className="h-16 flex items-center px-6 border-b border-neutral-200 dark:border-neutral-800 cursor-pointer select-none group"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-black dark:bg-white text-white dark:text-black font-bold text-sm flex items-center justify-center rounded-none group-hover:scale-105 transition-transform">
                S
              </div>
              <div>
                <span className="text-base font-bold tracking-tight uppercase block leading-none">
                  Schedula
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsAdminOpen(true);
                  }}
                  className="text-[9px] text-neutral-400 dark:text-neutral-600 font-mono tracking-wider hover:text-black dark:hover:text-white underline cursor-pointer"
                >
                  [dbl-click: admin]
                </button>
              </div>
            </div>
          </div>

          {/* Public Booking Link Box */}
          <div className="p-3 mx-3 my-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-xs">
            <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
              Public Link
            </div>
            <Link
              href={`/book/${user.username}`}
              target="_blank"
              className="text-black dark:text-white font-mono hover:underline flex items-center gap-1 truncate text-[11px]"
            >
              <span>/book/{user.username}</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </Link>
          </div>

          {/* Nav Links */}
          <nav className="px-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 text-xs font-medium tracking-wide uppercase transition-colors border ${
                    isActive
                      ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white font-bold"
                      : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 border-transparent hover:text-black dark:hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Footer */}
        <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs font-mono">
          <div className="min-w-0">
            <p className="font-bold truncate text-black dark:text-white">
              {user.fullName}
            </p>
            <p className="text-[10px] text-neutral-500 truncate">@{user.username}</p>
          </div>
          <button
            onClick={() => setIsAdminOpen(true)}
            className="text-[9px] uppercase border border-neutral-300 dark:border-neutral-700 px-1.5 py-0.5 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400"
            title="Open Admin Console"
          >
            Admin
          </button>
        </div>
      </aside>
    </>
  );
}
