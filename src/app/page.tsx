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
  Stethoscope,
  Brain,
  Dumbbell,
  Leaf,
  Bell,
  Lock,
  UserCheck,
  Calendar,
  Clock,
  CheckCircle2,
} from "lucide-react";
import {
  StethoscopeArt,
  HeartPulseArt,
  DnaHelixArt,
  CapsulePillArt,
  SyringeArt,
  ThermometerArt,
  MedicalCrossCaduceusArt,
  MedicalClipboardArt,
} from "@/components/home/MedicalLineArt";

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
    <div className="min-h-screen bg-transparent text-black dark:text-white flex flex-col justify-between selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black font-sans transition-colors duration-200">
      {/* Header */}
      <header className="h-20 border-b border-neutral-200 dark:border-neutral-800 px-6 sm:px-12 flex items-center justify-between sticky top-0 z-40 bg-white/90 dark:bg-black/90 backdrop-blur-sm">
        {/* Top-Left SVG Logo with Medical Cross (Double-click opens Admin Console Page) */}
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
            title="Schedula Health (Double-click to open Admin Page)"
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
            <div className="pointer-events-none select-none flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight uppercase block leading-none">
                Schedula
              </span>
              {/* Thin Medical Cross next to Schedula logo */}
              <span
                className="inline-flex items-center justify-center w-3.5 h-3.5 border border-black dark:border-white text-black dark:text-white font-mono text-[9px] font-bold leading-none shrink-0"
                title="Clinical Health Scheduling"
              >
                +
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
        <section className="pt-16 sm:pt-24 pb-16 px-6 sm:px-12 max-w-5xl mx-auto text-center space-y-10">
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
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2 font-mono">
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

          {/* Sample Clinic Preview Card (Monochrome Mock Booking Interface) */}
          <div className="pt-8 max-w-3xl mx-auto text-left">
            <div className="border border-neutral-300 dark:border-neutral-800 bg-white/90 dark:bg-neutral-950/90 backdrop-blur-md font-mono text-xs shadow-none">
              {/* Terminal / Preview Header Bar */}
              <div className="border-b border-neutral-200 dark:border-neutral-800 px-4 py-3 flex items-center justify-between bg-neutral-50/80 dark:bg-neutral-900/80">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 border border-black dark:border-white" />
                  <span className="font-bold uppercase tracking-wider text-[11px] text-black dark:text-white">
                    Clinical Booking Preview • Demo Clinic
                  </span>
                </div>
                <Link
                  href="/book/demo-clinic"
                  className="text-[10px] uppercase text-neutral-500 hover:text-black dark:hover:text-white underline flex items-center gap-1"
                >
                  <span>/book/demo-clinic</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </Link>
              </div>

              {/* Clinic Metadata */}
              <div className="p-4 sm:p-6 border-b border-neutral-200 dark:border-neutral-800 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <h4 className="text-sm font-bold uppercase tracking-wide text-black dark:text-white font-sans">
                      Apex Integrative Health & Wellness Clinic
                    </h4>
                    <p className="text-neutral-500 text-[11px]">
                      General Consultation (30 mins) • $150 • In-Person Clinic • Room 402
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 text-[10px] text-neutral-600 dark:text-neutral-400">
                    <Clock className="w-3 h-3" />
                    <span>Host Timezone: America/New_York</span>
                  </div>
                </div>
              </div>

              {/* Calendar & Time Slots Interactive Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-neutral-200 dark:divide-neutral-800 p-4 sm:p-6 gap-6">
                {/* Mini Calendar */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
                    <span className="text-black dark:text-white">December 2026</span>
                    <span className="text-neutral-500 text-[10px]">Select Date</span>
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-center text-[10px]">
                    <span className="text-neutral-400 py-1">MO</span>
                    <span className="text-neutral-400 py-1">TU</span>
                    <span className="text-neutral-400 py-1">WE</span>
                    <span className="text-neutral-400 py-1">TH</span>
                    <span className="text-neutral-400 py-1">FR</span>
                    <span className="text-neutral-400 py-1">SA</span>
                    <span className="text-neutral-400 py-1">SU</span>

                    <span className="py-1 text-neutral-400">14</span>
                    <span className="py-1 text-neutral-400">15</span>
                    <span className="py-1 text-neutral-400">16</span>
                    <span className="py-1 text-neutral-400">17</span>
                    <span className="py-1 bg-black text-white dark:bg-white dark:text-black font-bold">18</span>
                    <span className="py-1 text-neutral-400">19</span>
                    <span className="py-1 text-neutral-400">20</span>
                  </div>
                  <div className="pt-2 text-[10px] text-neutral-500 flex items-center gap-1.5">
                    <Calendar className="w-3 h-3" />
                    <span>Friday, Dec 18 selected • 5 open consultation slots</span>
                  </div>
                </div>

                {/* Available Slots */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-black dark:text-white">
                    Available Consultation Slots
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center text-[11px]">
                    <span className="p-2 border border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">
                      09:00 AM
                    </span>
                    <span className="p-2 border border-black dark:border-white bg-black text-white dark:bg-white dark:text-black font-bold">
                      09:45 AM ✓
                    </span>
                    <span className="p-2 border border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">
                      11:15 AM
                    </span>
                    <span className="p-2 border border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">
                      02:00 PM
                    </span>
                  </div>
                  <div className="text-[10px] text-neutral-500">
                    * 10-minute sanitation buffer automatically applied between sessions.
                  </div>
                </div>
              </div>

              {/* Confirmed Intake Badge & Receipt Strip */}
              <div className="p-4 sm:p-5 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50 space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-black dark:text-white" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-black dark:text-white">
                    Verified Intake Record #8E65-CONF
                  </span>
                  <span className="text-[9px] px-1.5 py-0.5 bg-black text-white dark:bg-white dark:text-black font-bold uppercase ml-auto">
                    Confirmed
                  </span>
                </div>
                <div className="text-[11px] text-neutral-600 dark:text-neutral-400 font-sans grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  <div>
                    <span className="font-mono text-neutral-500 uppercase text-[10px]">Patient: </span>
                    <span className="font-bold text-black dark:text-white">Jordan Hayes (New Patient)</span>
                  </div>
                  <div>
                    <span className="font-mono text-neutral-500 uppercase text-[10px]">Reminders: </span>
                    <span>24h & 1h Automated Kafka SMS/Email</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="font-mono text-neutral-500 uppercase text-[10px]">Intake Reason: </span>
                    <span>Annual Comprehensive Health Assessment & Clinical Review</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Architecture Pillars (Monochrome Grid) */}
          <div className="pt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-left font-mono">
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

        {/* TRUST STRIP (Monochrome 4-Pillar Row with Thin Dividers) */}
        <section className="border-y border-neutral-200 dark:border-neutral-800 bg-white/70 dark:bg-black/70 backdrop-blur-md">
          <div className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-neutral-800 font-mono">
            {/* 1. 24h & 1h Reminders */}
            <div className="p-4 sm:p-5 flex items-center gap-3">
              <div className="w-8 h-8 shrink-0 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-black dark:text-white truncate">
                  24h Reminders
                </div>
                <div className="text-[10px] text-neutral-500 uppercase tracking-widest truncate">
                  Kafka Dispatch
                </div>
              </div>
            </div>

            {/* 2. Zero Double Bookings */}
            <div className="p-4 sm:p-5 flex items-center gap-3">
              <div className="w-8 h-8 shrink-0 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-black dark:text-white truncate">
                  Zero Double Bookings
                </div>
                <div className="text-[10px] text-neutral-500 uppercase tracking-widest truncate">
                  Aiven PG Mutex
                </div>
              </div>
            </div>

            {/* 3. Privacy First Intake */}
            <div className="p-4 sm:p-5 flex items-center gap-3">
              <div className="w-8 h-8 shrink-0 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                <Lock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-black dark:text-white truncate">
                  Privacy First
                </div>
                <div className="text-[10px] text-neutral-500 uppercase tracking-widest truncate">
                  Encrypted Intake
                </div>
              </div>
            </div>

            {/* 4. Waitlist Auto-Fill */}
            <div className="p-4 sm:p-5 flex items-center gap-3">
              <div className="w-8 h-8 shrink-0 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                <UserCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-black dark:text-white truncate">
                  Waitlist Auto Fill
                </div>
                <div className="text-[10px] text-neutral-500 uppercase tracking-widest truncate">
                  Slot Re-allocation
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SAMPLE PHOTO STRIP BELOW HERO */}
        <section className="py-16 px-6 sm:px-12 max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-neutral-500 border-b border-neutral-200 dark:border-neutral-800 pb-3">
            <span>// Healthcare & Wellness Facilities</span>
            <span>Dedicated Clinical Environments</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Doctor Desk */}
            <div className="group relative border border-neutral-300 dark:border-neutral-800 bg-neutral-950 overflow-hidden square rounded-none">
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/photos/doctor-desk.svg"
                  alt="Doctor at a consultation desk"
                  className="w-full h-full object-cover grayscale contrast-125 group-hover:scale-105 transition-transform duration-500 opacity-90"
                />
                <div className="absolute inset-0 bg-neutral-900/20 dark:bg-black/40 group-hover:bg-transparent transition-colors duration-300" />
                <div className="absolute inset-2 border border-white/20 pointer-events-none" />
              </div>
              <div className="p-3 bg-white/95 dark:bg-black/95 border-t border-neutral-200 dark:border-neutral-800 font-mono text-[10px] flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-black dark:text-white">Doctor Consultation</span>
                <span className="text-neutral-500">Suite 402</span>
              </div>
            </div>

            {/* 2. Therapy Room */}
            <div className="group relative border border-neutral-300 dark:border-neutral-800 bg-neutral-950 overflow-hidden square rounded-none">
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/photos/therapy-room.svg"
                  alt="Clinical therapy counseling room"
                  className="w-full h-full object-cover grayscale contrast-125 group-hover:scale-105 transition-transform duration-500 opacity-90"
                />
                <div className="absolute inset-0 bg-neutral-900/20 dark:bg-black/40 group-hover:bg-transparent transition-colors duration-300" />
                <div className="absolute inset-2 border border-white/20 pointer-events-none" />
              </div>
              <div className="p-3 bg-white/95 dark:bg-black/95 border-t border-neutral-200 dark:border-neutral-800 font-mono text-[10px] flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-black dark:text-white">Therapy Suite</span>
                <span className="text-neutral-500">Acoustic Room</span>
              </div>
            </div>

            {/* 3. Fitness Trainer */}
            <div className="group relative border border-neutral-300 dark:border-neutral-800 bg-neutral-950 overflow-hidden square rounded-none">
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/photos/fitness-trainer.svg"
                  alt="Personal training and fitness conditioning"
                  className="w-full h-full object-cover grayscale contrast-125 group-hover:scale-105 transition-transform duration-500 opacity-90"
                />
                <div className="absolute inset-0 bg-neutral-900/20 dark:bg-black/40 group-hover:bg-transparent transition-colors duration-300" />
                <div className="absolute inset-2 border border-white/20 pointer-events-none" />
              </div>
              <div className="p-3 bg-white/95 dark:bg-black/95 border-t border-neutral-200 dark:border-neutral-800 font-mono text-[10px] flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-black dark:text-white">Rehab & Training</span>
                <span className="text-neutral-500">Gym Floor</span>
              </div>
            </div>

            {/* 4. Yoga Studio */}
            <div className="group relative border border-neutral-300 dark:border-neutral-800 bg-neutral-950 overflow-hidden square rounded-none">
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/photos/yoga-studio.svg"
                  alt="Mindful movement yoga studio"
                  className="w-full h-full object-cover grayscale contrast-125 group-hover:scale-105 transition-transform duration-500 opacity-90"
                />
                <div className="absolute inset-0 bg-neutral-900/20 dark:bg-black/40 group-hover:bg-transparent transition-colors duration-300" />
                <div className="absolute inset-2 border border-white/20 pointer-events-none" />
              </div>
              <div className="p-3 bg-white/95 dark:bg-black/95 border-t border-neutral-200 dark:border-neutral-800 font-mono text-[10px] flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-black dark:text-white">Mindful Movement</span>
                <span className="text-neutral-500">Studio Zen</span>
              </div>
            </div>
          </div>
        </section>

        {/* WHO IT IS FOR SECTION (With Faint Line Art Filling Left and Right Empty Space) */}
        <section className="relative py-24 border-t border-neutral-200 dark:border-neutral-800 px-6 sm:px-12 bg-white/60 dark:bg-black/60 backdrop-blur-sm overflow-hidden">
          {/* Faint Medical Line Art in Left Empty Margin: Stethoscope + Heart Pulse */}
          <div
            aria-hidden="true"
            className="hidden xl:flex flex-col gap-16 absolute left-6 2xl:left-14 top-1/2 -translate-y-1/2 pointer-events-none select-none text-black dark:text-white opacity-[0.08] dark:opacity-[0.14]"
          >
            <StethoscopeArt className="w-36 h-36" />
            <HeartPulseArt className="w-36 h-36" />
          </div>

          {/* Faint Medical Line Art in Right Empty Margin: DNA Helix + Capsule */}
          <div
            aria-hidden="true"
            className="hidden xl:flex flex-col gap-16 absolute right-6 2xl:right-14 top-1/2 -translate-y-1/2 pointer-events-none select-none text-black dark:text-white opacity-[0.08] dark:opacity-[0.14]"
          >
            <DnaHelixArt className="w-32 h-44" />
            <CapsulePillArt className="w-36 h-36" />
          </div>

          <div className="max-w-5xl mx-auto space-y-12 relative z-10">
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
              {/* 1. Clinics (Stethoscope Icon) */}
              <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-neutral-50/90 dark:bg-neutral-950/90 backdrop-blur-sm space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-8 h-8 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                    <Stethoscope className="w-4 h-4" strokeWidth={1.5} />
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

              {/* 2. Therapists (Brain Icon) */}
              <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-neutral-50/90 dark:bg-neutral-950/90 backdrop-blur-sm space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-8 h-8 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                    <Brain className="w-4 h-4" strokeWidth={1.5} />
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

              {/* 3. Fitness Trainers (Dumbbell Icon) */}
              <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-neutral-50/90 dark:bg-neutral-950/90 backdrop-blur-sm space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-8 h-8 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                    <Dumbbell className="w-4 h-4" strokeWidth={1.5} />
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

              {/* 4. Yoga Studios (Leaf / Botanical Icon) */}
              <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-neutral-50/90 dark:bg-neutral-950/90 backdrop-blur-sm space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-8 h-8 border border-black dark:border-white flex items-center justify-center text-black dark:text-white">
                    <Leaf className="w-4 h-4" strokeWidth={1.5} />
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

        {/* HOW HEALTH PROVIDERS SAVE TIME (With Faint Line Art: Syringe, Cross, Thermometer, Clipboard) */}
        <section className="relative py-24 border-t border-neutral-200 dark:border-neutral-800 px-6 sm:px-12 bg-neutral-50/60 dark:bg-neutral-950/60 backdrop-blur-sm overflow-hidden">
          {/* Faint Medical Line Art in Left Empty Margin: Syringe + Medical Cross */}
          <div
            aria-hidden="true"
            className="hidden xl:flex flex-col gap-16 absolute left-6 2xl:left-14 top-1/2 -translate-y-1/2 pointer-events-none select-none text-black dark:text-white opacity-[0.08] dark:opacity-[0.14]"
          >
            <SyringeArt className="w-36 h-36" />
            <MedicalCrossCaduceusArt className="w-36 h-36" />
          </div>

          {/* Faint Medical Line Art in Right Empty Margin: Thermometer + Medical Clipboard */}
          <div
            aria-hidden="true"
            className="hidden xl:flex flex-col gap-16 absolute right-6 2xl:right-14 top-1/2 -translate-y-1/2 pointer-events-none select-none text-black dark:text-white opacity-[0.08] dark:opacity-[0.14]"
          >
            <ThermometerArt className="w-28 h-44" />
            <MedicalClipboardArt className="w-36 h-36" />
          </div>

          <div className="max-w-5xl mx-auto relative z-10">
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

      {/* FAINT HEARTBEAT ECG LINE GRAPHIC ABOVE FOOTER WITH PLUS SIGNS */}
      <div className="w-full border-t border-neutral-200 dark:border-neutral-800 py-3 bg-white/40 dark:bg-black/40">
        <div className="max-w-6xl mx-auto px-6 flex items-center gap-3 text-neutral-400 dark:text-neutral-600">
          <span className="font-mono text-xs font-bold shrink-0 select-none">+</span>
          <div className="w-full h-8 overflow-hidden flex items-center">
            <svg
              className="w-full h-8 text-neutral-400 dark:text-neutral-600 opacity-60 dark:opacity-50"
              viewBox="0 0 1000 32"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                d="M 0 16 L 140 16 L 150 16 L 155 11 L 160 21 L 165 16 L 180 16 L 185 4 L 192 28 L 198 12 L 204 18 L 208 16 L 340 16 L 350 16 L 355 11 L 360 21 L 365 16 L 380 16 L 385 4 L 392 28 L 398 12 L 404 18 L 408 16 L 540 16 L 550 16 L 555 11 L 560 21 L 565 16 L 580 16 L 585 4 L 592 28 L 598 12 L 604 18 L 608 16 L 740 16 L 750 16 L 755 11 L 760 21 L 765 16 L 780 16 L 785 4 L 792 28 L 798 12 L 804 18 L 808 16 L 940 16 L 950 16 L 955 11 L 960 21 L 965 16 L 1000 16"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="font-mono text-xs font-bold shrink-0 select-none">+</span>
        </div>
      </div>

      {/* Minimal Monochrome Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-8 px-6 sm:px-12 text-center text-xs text-neutral-500 font-mono flex flex-col sm:flex-row items-center justify-between gap-4 bg-white/70 dark:bg-black/70 backdrop-blur-md">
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
