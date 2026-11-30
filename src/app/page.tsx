"use client";

import { useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ThemeToggle from "@/components/theme/ThemeToggle";
import {
  ArrowRight,
  Database,
  Server,
  Radio,
  ExternalLink,
  ShieldCheck,
  Activity,
  HeartPulse,
  Brain,
  Dumbbell,
  Sparkles,
} from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const lastClickRef = useRef<number>(0);
  const lastTouchRef = useRef<number>(0);

  // Keyboard shortcut Ctrl+Shift+A to open Admin Console full page
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        router.push("/admin");
      }
    };
    const handleCustomOpen = () => router.push("/admin");

    window.addEventListener("keydown", handleKey);
    window.addEventListener("schedula:open-admin", handleCustomOpen);
    return () => {
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("schedula:open-admin", handleCustomOpen);
    };
  }, [router]);

  // Double-click on top-left SVG logo navigates to full /admin page
  const handleLogoClick = (e: React.MouseEvent) => {
    if (e.detail >= 2) {
      e.preventDefault();
      e.stopPropagation();
      router.push("/admin");
      lastClickRef.current = 0;
      return;
    }

    const now = Date.now();
    if (now - lastClickRef.current < 1000) {
      e.preventDefault();
      e.stopPropagation();
      router.push("/admin");
      lastClickRef.current = 0;
    } else {
      lastClickRef.current = now;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const now = Date.now();
    if (now - lastTouchRef.current < 800) {
      e.preventDefault();
      router.push("/admin");
      lastTouchRef.current = 0;
    } else {
      lastTouchRef.current = now;
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white flex flex-col justify-between selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black font-sans transition-colors duration-200">
      {/* Header */}
      <header className="h-20 border-b border-neutral-200 dark:border-neutral-800 px-6 sm:px-12 flex items-center justify-between sticky top-0 z-40 bg-white/90 dark:bg-black/90 backdrop-blur-sm">
        {/* Top-Left SVG Logo (Double-click opens Admin Console Page) */}
        <div className="flex items-center gap-3">
          <div
            role="button"
            tabIndex={0}
            onClick={handleLogoClick}
            onDoubleClick={(e) => {
              e.preventDefault();
              router.push("/admin");
            }}
            onTouchEnd={handleTouchEnd}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                router.push("/admin");
              }
            }}
            title="Schedula (Double-click to open Admin Page)"
            className="flex items-center gap-3 cursor-pointer select-none group focus:outline-none"
          >
            {/* SVG Logo */}
            <svg
              className="w-8 h-8 shrink-0 select-none group-hover:scale-105 transition-transform pointer-events-none"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect width="32" height="32" className="fill-black dark:fill-white" />
              <path
                d="M10 11C10 9.89543 10.8954 9 12 9H20C21.1046 9 22 9.89543 22 11V13.5H14.5V15H20C21.1046 15 22 15.8954 22 17V21C22 22.1046 21.1046 23 20 23H12C10.8954 23 10 22.1046 10 21V18.5H17.5V17H12C10.8954 17 10 16.1046 10 15V11Z"
                className="fill-white dark:fill-black"
              />
            </svg>
            <div className="pointer-events-none select-none">
              <span className="text-lg font-bold tracking-tight uppercase block leading-none">
                Schedula
              </span>
            </div>
          </div>
        </div>

        {/* Top-Right: Theme Toggle, Admin, and Navigation */}
        <div className="flex items-center gap-2 sm:gap-4">
          <ThemeToggle />

          <Link
            href="/admin"
            className="px-3 py-1.5 text-xs font-mono font-medium tracking-wide uppercase text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white transition-colors border border-transparent hover:border-neutral-300 dark:hover:border-neutral-700"
          >
            Admin
          </Link>

          <Link
            href="/login"
            className="px-3.5 py-1.5 text-xs font-mono font-medium tracking-wide uppercase text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white transition-colors border border-transparent hover:border-neutral-300 dark:hover:border-neutral-700"
          >
            Sign In
          </Link>

          <Link
            href="/register"
            className="px-4 py-1.5 bg-black dark:bg-white text-white dark:text-black text-xs font-mono font-bold tracking-wider uppercase border border-black dark:border-white hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Main Hero & Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-20 sm:py-32 px-6 sm:px-12 max-w-5xl mx-auto text-center space-y-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 border border-neutral-300 dark:border-neutral-700 text-[11px] font-mono uppercase tracking-widest text-neutral-600 dark:text-neutral-400">
            <span className="w-1.5 h-1.5 bg-black dark:bg-white" />
            <span>Aiven PostgreSQL + Valkey + Kafka // Health & Wellness Scheduling</span>
          </div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tighter max-w-4xl mx-auto uppercase leading-none">
            Zero no-shows.
            <br />
            <span className="text-neutral-400 dark:text-neutral-600 font-normal">
              Healthier schedules.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 max-w-2xl mx-auto leading-relaxed">
            The intelligent scheduling platform built for modern clinics, solo doctors, therapists, fitness trainers, and yoga studios. Eliminate missed appointments with automated 24h & 1h Kafka reminders, patient intake screening, and instant waitlist slot recovery.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4 font-mono">
            <Link
              href="/register"
              className="w-full sm:w-auto px-6 py-3 bg-black dark:bg-white text-white dark:text-black font-bold text-xs tracking-wider uppercase border border-black dark:border-white hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors flex items-center justify-center gap-2"
            >
              <span>Create your practice link</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/book/demo-clinic"
              className="w-full sm:w-auto px-6 py-3 bg-white dark:bg-black text-black dark:text-white font-bold text-xs tracking-wider uppercase border border-neutral-300 dark:border-neutral-700 hover:border-black dark:hover:border-white transition-colors flex items-center justify-center gap-2"
            >
              <span>Try demo clinic booking (/book/demo-clinic)</span>
              <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
            </Link>
          </div>

          {/* Architecture Pillars (Monochrome Grid) */}
          <div className="pt-16 grid grid-cols-1 md:grid-cols-3 gap-6 text-left font-mono">
            <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-neutral-50 dark:bg-neutral-950 space-y-3">
              <div className="w-8 h-8 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                <Database className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-xs uppercase tracking-wider">
                Aiven PostgreSQL
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed font-sans">
                Relational source of truth for patient records, appointment intake histories, and practitioner rosters with database-level overlap prevention.
              </p>
            </div>

            <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-neutral-50 dark:bg-neutral-950 space-y-3">
              <div className="w-8 h-8 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                <Server className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-xs uppercase tracking-wider">
                Aiven Valkey
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed font-sans">
                Sub-millisecond availability caching, temporary slot checkout locks, intake rate limiting, and idempotency protection.
              </p>
            </div>

            <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-neutral-50 dark:bg-neutral-950 space-y-3">
              <div className="w-8 h-8 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                <Radio className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-xs uppercase tracking-wider">
                Aiven Kafka
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed font-sans">
                Automated 24-hour and 1-hour appointment reminder dispatching, 1-click confirmation processing, and auto-waitlist slot triggers.
              </p>
            </div>
          </div>
        </section>

        {/* WHO IT IS FOR SECTION */}
        <section className="py-20 border-t border-neutral-200 dark:border-neutral-800 px-6 sm:px-12 bg-white dark:bg-black">
          <div className="max-w-5xl mx-auto space-y-12">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                // Specialized Practice Workflows
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight">
                Built For Health & Wellness
              </h2>
              <p className="text-xs text-neutral-500 font-mono">
                Purpose-built tools for practitioners who care about their patients&apos; time.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 font-mono text-xs">
              {/* 1. Clinics */}
              <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-neutral-50 dark:bg-neutral-950 space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-8 h-8 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                    <HeartPulse className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm uppercase tracking-wider font-sans">
                    Clinics & Doctors
                  </h3>
                  <p className="text-neutral-600 dark:text-neutral-400 font-sans leading-relaxed">
                    Multi-practitioner scheduling, emergency blockouts, new vs returning patient intake screening, and strict data privacy.
                  </p>
                </div>
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 text-[10px] text-neutral-500">
                  Preset: General Consultation & Follow-up
                </div>
              </div>

              {/* 2. Therapists */}
              <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-neutral-50 dark:bg-neutral-950 space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-8 h-8 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                    <Brain className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm uppercase tracking-wider font-sans">
                    Therapists & Psych
                  </h3>
                  <p className="text-neutral-600 dark:text-neutral-400 font-sans leading-relaxed">
                    50-minute clinical sessions with mandatory 10-minute buffer periods between clients, telehealth integration, and 1-click reminders.
                  </p>
                </div>
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 text-[10px] text-neutral-500">
                  Preset: 50m Therapy Session
                </div>
              </div>

              {/* 3. Fitness Trainers */}
              <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-neutral-50 dark:bg-neutral-950 space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-8 h-8 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                    <Dumbbell className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm uppercase tracking-wider font-sans">
                    Fitness & Athletic
                  </h3>
                  <p className="text-neutral-600 dark:text-neutral-400 font-sans leading-relaxed">
                    1-on-1 functional personal training and conditioning sessions with automated waitlist re-allocation for cancelled gym slots.
                  </p>
                </div>
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 text-[10px] text-neutral-500">
                  Preset: 60m Personal Training
                </div>
              </div>

              {/* 4. Yoga Studios */}
              <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-neutral-50 dark:bg-neutral-950 space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-8 h-8 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm uppercase tracking-wider font-sans">
                    Yoga & Movement
                  </h3>
                  <p className="text-neutral-600 dark:text-neutral-400 font-sans leading-relaxed">
                    Mindful group class scheduling, studio room allocations, instructor rotation, and zero calendar confusion.
                  </p>
                </div>
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 text-[10px] text-neutral-500">
                  Preset: 60m Mindful Group Class
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-20 border-t border-neutral-200 dark:border-neutral-800 px-6 sm:px-12 bg-neutral-50/50 dark:bg-neutral-950/50">
          <div className="max-w-5xl mx-auto">
            <div className="text-center max-w-xl mx-auto mb-16 space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                // No-Show Reduction Architecture
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight">
                How Health Providers Save Time
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 font-mono text-xs">
              <div className="space-y-3 border-t border-black dark:border-white pt-4">
                <span className="font-bold text-neutral-400 dark:text-neutral-600">
                  01
                </span>
                <h3 className="text-sm font-bold uppercase tracking-wider font-sans">
                  Set Practice Hours & Buffers
                </h3>
                <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed font-sans">
                  Define your weekly hours, buffer times between patients, lunch breaks, and emergency blockout times across practitioners.
                </p>
              </div>

              <div className="space-y-3 border-t border-black dark:border-white pt-4">
                <span className="font-bold text-neutral-400 dark:text-neutral-600">
                  02
                </span>
                <h3 className="text-sm font-bold uppercase tracking-wider font-sans">
                  Patient Intake & Consent
                </h3>
                <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed font-sans">
                  Patients select an open slot, enter phone and reason for visit, select new or returning, and agree to privacy terms.
                </p>
              </div>

              <div className="space-y-3 border-t border-black dark:border-white pt-4">
                <span className="font-bold text-neutral-400 dark:text-neutral-600">
                  03
                </span>
                <h3 className="text-sm font-bold uppercase tracking-wider font-sans">
                  Automated Kafka Reminders
                </h3>
                <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed font-sans">
                  Patients receive 24h & 1h reminders with 1-click confirm or cancel. Cancellations automatically offer freed slots to the waitlist.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Monochrome Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-8 px-6 sm:px-12 text-center text-xs text-neutral-500 font-mono flex flex-col sm:flex-row items-center justify-between gap-4">
        <span>Schedula Health // Double-Booking Protected by Aiven PostgreSQL</span>
        <Link
          href="/admin"
          className="hover:text-black dark:hover:text-white uppercase tracking-wider transition-colors underline cursor-pointer"
        >
          [ Open Admin Console (admin:1234) ]
        </Link>
        <span>Aiven PostgreSQL + Valkey + Kafka</span>
      </footer>
    </div>
  );
}
