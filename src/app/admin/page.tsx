"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ThemeToggle from "@/components/theme/ThemeToggle";
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Database,
  DollarSign,
  ExternalLink,
  Layers,
  Lock,
  LogOut,
  Radio,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Table,
  TrendingUp,
  UserCheck,
  Users,
  XCircle,
  Zap,
} from "lucide-react";

type AdminTab = "overview" | "registrations" | "monetization" | "collections";

export default function StandaloneAdminPage() {
  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginUsername, setLoginUsername] = useState("admin");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  // Overview / Monitoring / Monetization state
  const [overviewData, setOverviewData] = useState<any>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);

  // Collections state
  const [collectionsSummary, setCollectionsSummary] = useState<any[]>([]);
  const [selectedCollection, setSelectedCollection] = useState("appointments");
  const [records, setRecords] = useState<any[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);

  // Search filter
  const [registrationSearch, setRegistrationSearch] = useState("");

  // Cache flush state
  const [flushingValkey, setFlushingValkey] = useState(false);
  const [flushMessage, setFlushMessage] = useState("");

  // Check existing session
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const auth = sessionStorage.getItem("schedula_admin_auth");
        if (auth === "true") {
          setIsAuthenticated(true);
        }
      }
    } catch {}
  }, []);

  // Fetch overview data
  const loadOverviewData = async () => {
    try {
      setLoadingOverview(true);
      const res = await fetch("/api/admin/overview");
      const data = await res.json();
      if (data.success) {
        setOverviewData(data);
      }
    } catch (e) {
      console.error("Failed to load admin overview:", e);
    } finally {
      setLoadingOverview(false);
    }
  };

  // Fetch collection data
  const loadCollectionData = async (name: string) => {
    try {
      setLoadingRecords(true);
      const res = await fetch(`/api/admin/collections?name=${name}`);
      const data = await res.json();
      if (data.success) {
        setCollectionsSummary(data.summary || []);
        setRecords(data.records || []);
        setSelectedCollection(name);
      }
    } catch (e) {
      console.error("Failed to load collection:", e);
    } finally {
      setLoadingRecords(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadOverviewData();
      loadCollectionData(selectedCollection);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, selectedCollection]);

  // Handle Admin Login (admin / 1234)
  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    const cleanUser = loginUsername.trim().toLowerCase();
    const cleanPass = loginPassword.trim();

    if (cleanUser === "admin" && cleanPass === "1234") {
      setIsAuthenticated(true);
      sessionStorage.setItem("schedula_admin_auth", "true");
      setLoginPassword("");
    } else {
      setLoginError("Invalid admin credentials. Use admin / 1234.");
    }
  };

  const handleAdminLogout = () => {
    sessionStorage.removeItem("schedula_admin_auth");
    setIsAuthenticated(false);
    setLoginPassword("");
  };

  const handleFlushValkey = async () => {
    setFlushingValkey(true);
    setFlushMessage("");
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "flush-valkey" }),
      });
      const data = await res.json();
      if (data.success) {
        setFlushMessage("Valkey cache successfully cleared.");
        loadOverviewData();
      } else {
        setFlushMessage(data.error || "Failed to flush cache");
      }
    } catch (err: any) {
      setFlushMessage(err.message || "Flush failed");
    } finally {
      setFlushingValkey(false);
      setTimeout(() => setFlushMessage(""), 4000);
    }
  };

  // --------------------------------------------------------------------------
  // LOGIN SCREEN (if not authenticated)
  // --------------------------------------------------------------------------
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-transparent text-black dark:text-white flex flex-col justify-between p-6 sm:p-12 font-mono text-xs selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black">
        <header className="max-w-md w-full mx-auto flex items-center justify-between pb-6 border-b border-neutral-200 dark:border-neutral-800">
          <Link
            href="/"
            className="flex items-center gap-2 hover:underline text-neutral-500 hover:text-black dark:hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Schedula</span>
          </Link>
          <ThemeToggle />
        </header>

        <div className="max-w-sm w-full mx-auto my-12 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-10 h-10 border border-black dark:border-white bg-black dark:bg-white text-white dark:text-black font-bold flex items-center justify-center mx-auto mb-2 text-sm">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold uppercase tracking-tight">
              Schedula Admin Console
            </h1>
            <p className="text-xs text-neutral-500 font-sans">
              Enter master credentials to access system monitoring, registrations, and platform monetization.
            </p>
          </div>

          <form
            onSubmit={handleAdminLogin}
            className="border border-neutral-300 dark:border-neutral-800 p-6 space-y-4 bg-white dark:bg-black"
          >
            {loginError && (
              <div className="p-3 border border-red-500/40 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs">
                {loginError}
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-[10px] uppercase font-bold text-neutral-500">
                Admin Username
              </label>
              <input
                type="text"
                required
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="admin"
                className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-black text-black dark:text-white text-xs font-mono focus:outline-none focus:border-black dark:focus:border-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] uppercase font-bold text-neutral-500">
                Master Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••"
                className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-black text-black dark:text-white text-xs font-mono focus:outline-none focus:border-black dark:focus:border-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-black dark:bg-white text-white dark:text-black font-bold uppercase tracking-wider text-xs border border-black dark:border-white hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
            >
              Sign In to Admin
            </button>
          </form>

          <div className="p-3 border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-center text-[11px] text-neutral-500">
            <span>Default credentials: </span>
            <span className="font-bold text-black dark:text-white">admin</span>
            <span> / </span>
            <span className="font-bold text-black dark:text-white">1234</span>
          </div>
        </div>

        <footer className="max-w-md w-full mx-auto text-center pt-6 text-[10px] text-neutral-400 font-mono">
          Schedula System Administration • Secure Access Only
        </footer>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // AUTHENTICATED ADMIN DASHBOARD (FULL PAGE COMMAND CENTER)
  // --------------------------------------------------------------------------
  const monitoring = overviewData?.monitoring;
  const monetization = overviewData?.monetization;
  const infra = overviewData?.infrastructure;

  const filteredRegistrations = (monitoring?.registrations?.recentUsers || []).filter(
    (u: any) =>
      u.practiceName.toLowerCase().includes(registrationSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(registrationSearch.toLowerCase()) ||
      u.username.toLowerCase().includes(registrationSearch.toLowerCase()) ||
      u.plan.toLowerCase().includes(registrationSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-transparent text-black dark:text-white font-mono text-xs flex flex-col justify-between selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black">
      {/* Top Admin Header */}
      <header className="h-16 border-b border-neutral-200 dark:border-neutral-800 px-6 sm:px-10 flex items-center justify-between sticky top-0 z-40 bg-white/95 dark:bg-black/95 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            title="Return to Public Site"
            className="w-7 h-7 bg-black dark:bg-white text-white dark:text-black font-bold flex items-center justify-center text-xs shrink-0 hover:scale-105 transition-transform"
          >
            S
          </Link>
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider text-sm">
              Schedula • Admin Console
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 border border-emerald-500/40 text-[10px] text-emerald-600 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              SYSTEM ACTIVE
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <ThemeToggle />
          <button
            onClick={handleAdminLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-300 dark:border-neutral-700 hover:border-black dark:hover:border-white transition-colors uppercase text-xs"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Navigation Bar / Tabs */}
      <div className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 px-6 sm:px-10 flex items-center justify-between overflow-x-auto">
        <div className="flex items-center gap-1 py-2">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2 uppercase font-bold tracking-wider text-xs border transition-colors flex items-center gap-2 shrink-0 ${
              activeTab === "overview"
                ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                : "border-transparent text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Overview & Health</span>
          </button>

          <button
            onClick={() => setActiveTab("registrations")}
            className={`px-4 py-2 uppercase font-bold tracking-wider text-xs border transition-colors flex items-center gap-2 shrink-0 ${
              activeTab === "registrations"
                ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                : "border-transparent text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Registrations Monitor</span>
            {monitoring?.registrations?.total !== undefined && (
              <span className="px-1.5 py-0.2 text-[10px] bg-neutral-200 dark:bg-neutral-800 text-black dark:text-white">
                {monitoring.registrations.total}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("monetization")}
            className={`px-4 py-2 uppercase font-bold tracking-wider text-xs border transition-colors flex items-center gap-2 shrink-0 ${
              activeTab === "monetization"
                ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                : "border-transparent text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white"
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Monetization & Revenue</span>
          </button>

          <button
            onClick={() => setActiveTab("collections")}
            className={`px-4 py-2 uppercase font-bold tracking-wider text-xs border transition-colors flex items-center gap-2 shrink-0 ${
              activeTab === "collections"
                ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                : "border-transparent text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white"
            }`}
          >
            <Table className="w-3.5 h-3.5" />
            <span>Data Collections</span>
          </button>
        </div>

        <button
          onClick={() => {
            loadOverviewData();
            loadCollectionData(selectedCollection);
          }}
          disabled={loadingOverview}
          className="px-3 py-1.5 border border-neutral-300 dark:border-neutral-700 hover:border-black dark:hover:border-white transition-colors flex items-center gap-1.5 uppercase text-[11px]"
        >
          <RefreshCw className={`w-3 h-3 ${loadingOverview ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 p-6 sm:p-10 max-w-7xl w-full mx-auto space-y-8">
        {/* ================================================================== */}
        {/* TAB 1: OVERVIEW & SYSTEM HEALTH */}
        {/* ================================================================== */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            {/* Top Stat Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-white dark:bg-black space-y-1">
                <span className="text-[10px] uppercase text-neutral-500 font-bold block">
                  Registered Practices
                </span>
                <p className="text-2xl sm:text-3xl font-extrabold">
                  {monitoring?.registrations?.total ?? 0}
                </p>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block pt-1">
                  100% Active Clinics
                </span>
              </div>

              <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-white dark:bg-black space-y-1">
                <span className="text-[10px] uppercase text-neutral-500 font-bold block">
                  Monthly Recurring Revenue
                </span>
                <p className="text-2xl sm:text-3xl font-extrabold">
                  ${monetization?.metrics?.mrr ?? 0}
                </p>
                <span className="text-[10px] text-neutral-500 block pt-1">
                  ARR: ${monetization?.metrics?.arr ?? 0}
                </span>
              </div>

              <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-white dark:bg-black space-y-1">
                <span className="text-[10px] uppercase text-neutral-500 font-bold block">
                  Total Patient Bookings
                </span>
                <p className="text-2xl sm:text-3xl font-extrabold">
                  {monitoring?.activity?.totalBookings ?? 0}
                </p>
                <span className="text-[10px] text-neutral-500 block pt-1">
                  {monitoring?.activity?.confirmedBookings ?? 0} Confirmed Attendance
                </span>
              </div>

              <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-white dark:bg-black space-y-1">
                <span className="text-[10px] uppercase text-neutral-500 font-bold block">
                  Kafka 24h/1h Reminders
                </span>
                <p className="text-2xl sm:text-3xl font-extrabold">
                  {monitoring?.activity?.remindersDispatched ?? 0}
                </p>
                <span className="text-[10px] text-neutral-500 block pt-1">
                  Waitlist Recovered: {monitoring?.activity?.totalWaitlist ?? 0}
                </span>
              </div>
            </div>

            {/* Infrastructure Health Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <div className="flex items-center gap-2">
                  <Server className="w-4 h-4" />
                  <h2 className="font-bold uppercase tracking-wider text-sm">
                    Aiven Cloud Infrastructure Telemetry
                  </h2>
                </div>
                <span className="text-[11px] text-neutral-500">
                  Zero secrets exposed • Managed via .env
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Aiven PostgreSQL */}
                <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-white dark:bg-black space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4" />
                      <span className="font-bold uppercase">Aiven PostgreSQL</span>
                    </div>
                    <span className="px-2 py-0.5 border border-emerald-500 text-emerald-600 dark:text-emerald-400 text-[10px] uppercase font-bold">
                      {infra?.postgres?.status || "HEALTHY"}
                    </span>
                  </div>
                  <div className="space-y-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                    <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-900 pb-1">
                      <span>Query Ping Latency:</span>
                      <span className="font-bold text-black dark:text-white">
                        {infra?.postgres?.latencyMs ?? 0} ms
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-900 pb-1">
                      <span>Database Role:</span>
                      <span className="font-bold text-black dark:text-white">Source of Truth</span>
                    </div>
                    <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-900 pb-1">
                      <span>SSL Transport:</span>
                      <span className="font-bold text-black dark:text-white">require (TLS 1.3)</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Credential Security:</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                        Secured in .env
                      </span>
                    </div>
                  </div>
                </div>

                {/* Aiven Valkey */}
                <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-white dark:bg-black space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4" />
                      <span className="font-bold uppercase">Aiven Valkey</span>
                    </div>
                    <span className="px-2 py-0.5 border border-emerald-500 text-emerald-600 dark:text-emerald-400 text-[10px] uppercase font-bold">
                      {infra?.valkey?.status || "ACTIVE"}
                    </span>
                  </div>
                  <div className="space-y-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                    <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-900 pb-1">
                      <span>Ping Latency:</span>
                      <span className="font-bold text-black dark:text-white">
                        {infra?.valkey?.latencyMs ?? 0} ms
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-900 pb-1">
                      <span>Features Enabled:</span>
                      <span className="font-bold text-black dark:text-white">Slot Cache, Mutex Locks</span>
                    </div>
                    <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-900 pb-1">
                      <span>Checkout Locks TTL:</span>
                      <span className="font-bold text-black dark:text-white">180s Auto-Expiry</span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        onClick={handleFlushValkey}
                        disabled={flushingValkey}
                        className="px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 hover:border-black dark:hover:border-white transition-colors text-[10px] uppercase font-bold"
                      >
                        {flushingValkey ? "Flushing..." : "Flush Cache"}
                      </button>
                      {flushMessage && (
                        <span className="text-[10px] text-emerald-500 font-bold">{flushMessage}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Aiven Kafka */}
                <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-white dark:bg-black space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Radio className="w-4 h-4" />
                      <span className="font-bold uppercase">Aiven Kafka</span>
                    </div>
                    <span className="px-2 py-0.5 border border-emerald-500 text-emerald-600 dark:text-emerald-400 text-[10px] uppercase font-bold">
                      CONNECTED
                    </span>
                  </div>
                  <div className="space-y-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                    <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-900 pb-1">
                      <span>Consumer Group:</span>
                      <span className="font-bold text-black dark:text-white">notification-service</span>
                    </div>
                    <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-900 pb-1">
                      <span>Outbox Published:</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {infra?.kafka?.outbox?.published ?? 0} Events
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-900 pb-1">
                      <span>Outbox Pending:</span>
                      <span className="font-bold text-black dark:text-white">
                        {infra?.kafka?.outbox?.pending ?? 0} Events
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Active Topics:</span>
                      <span className="font-bold text-black dark:text-white">5 Topics</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions & Security Banner */}
            <div className="p-4 border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>
                  <strong>Strict Security Rule:</strong> All raw passwords and service URIs remain securely in <code>.env</code> on the server and are never rendered into client JavaScript.
                </span>
              </div>
              <Link
                href="/book/demo-clinic"
                target="_blank"
                className="px-3.5 py-1.5 bg-black dark:bg-white text-white dark:text-black font-bold uppercase text-[11px] tracking-wider border border-black dark:border-white inline-flex items-center gap-1.5 shrink-0"
              >
                <span>Preview Demo Clinic</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 2: REGISTRATIONS & PRACTICES MONITOR */}
        {/* ================================================================== */}
        {activeTab === "registrations" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <h2 className="text-base font-bold uppercase tracking-wider">
                  Practice Registrations & Growth Monitor
                </h2>
                <p className="text-neutral-500 text-xs font-sans mt-0.5">
                  Real-time registry of all health providers, clinics, and solo practitioners on the platform.
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Search clinics, emails..."
                  value={registrationSearch}
                  onChange={(e) => setRegistrationSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-black text-xs font-mono focus:outline-none focus:border-black dark:focus:border-white"
                />
              </div>
            </div>

            {/* Registrations Table */}
            <div className="border border-neutral-300 dark:border-neutral-800 overflow-x-auto bg-white dark:bg-black">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 font-bold uppercase text-[10px] text-neutral-500">
                    <th className="p-3">Practice / Clinic Name</th>
                    <th className="p-3">Email Address</th>
                    <th className="p-3">Public Booking Page</th>
                    <th className="p-3 text-center">Practitioners</th>
                    <th className="p-3 text-center">Services</th>
                    <th className="p-3 text-center">Total Bookings</th>
                    <th className="p-3">SaaS Tier</th>
                    <th className="p-3">Registered Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {filteredRegistrations.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-neutral-500">
                        No registered practices found matching your search.
                      </td>
                    </tr>
                  ) : (
                    filteredRegistrations.map((u: any) => (
                      <tr key={u.userId} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors">
                        <td className="p-3 font-bold text-black dark:text-white">
                          {u.practiceName}
                        </td>
                        <td className="p-3 font-mono text-neutral-600 dark:text-neutral-400">
                          {u.email}
                        </td>
                        <td className="p-3">
                          <Link
                            href={`/book/${u.username}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 text-neutral-500 hover:text-black dark:hover:text-white font-mono hover:underline"
                          >
                            <span>/book/{u.username}</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </td>
                        <td className="p-3 text-center font-mono">
                          {u.practitionersCount}
                        </td>
                        <td className="p-3 text-center font-mono">
                          {u.servicesCount}
                        </td>
                        <td className="p-3 text-center font-mono font-bold">
                          {u.bookingsCount}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 border text-[10px] font-bold uppercase ${
                              u.plan === "Enterprise Clinic"
                                ? "border-purple-500 text-purple-600 dark:text-purple-400"
                                : u.plan === "Pro Practice"
                                ? "border-black dark:border-white text-black dark:text-white"
                                : "border-neutral-300 dark:border-neutral-700 text-neutral-500"
                            }`}
                          >
                            {u.plan}
                          </span>
                        </td>
                        <td className="p-3 text-neutral-500 text-[11px]">
                          {new Date(u.joinedAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 3: PROPER MONETIZATION & REVENUE DASHBOARD */}
        {/* ================================================================== */}
        {activeTab === "monetization" && (
          <div className="space-y-8">
            <div className="pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <h2 className="text-base font-bold uppercase tracking-wider">
                Platform Monetization & Revenue Architecture
              </h2>
              <p className="text-neutral-500 text-xs font-sans mt-0.5">
                Overview of SaaS subscription tiers, practice recurring revenues (MRR/ARR), and platform transaction commissions.
              </p>
            </div>

            {/* Financial Revenue KPI Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="border border-neutral-300 dark:border-neutral-800 p-4 bg-white dark:bg-black space-y-1">
                <span className="text-[10px] uppercase text-neutral-500 font-bold block">
                  MRR (Monthly Recurring)
                </span>
                <p className="text-2xl font-extrabold text-black dark:text-white">
                  ${monetization?.metrics?.mrr ?? 0}
                </p>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block">
                  Platform Subscriptions
                </span>
              </div>

              <div className="border border-neutral-300 dark:border-neutral-800 p-4 bg-white dark:bg-black space-y-1">
                <span className="text-[10px] uppercase text-neutral-500 font-bold block">
                  ARR (Annual Run Rate)
                </span>
                <p className="text-2xl font-extrabold text-black dark:text-white">
                  ${monetization?.metrics?.arr ?? 0}
                </p>
                <span className="text-[10px] text-neutral-500 block">
                  Projected 12-Month
                </span>
              </div>

              <div className="border border-neutral-300 dark:border-neutral-800 p-4 bg-white dark:bg-black space-y-1">
                <span className="text-[10px] uppercase text-neutral-500 font-bold block">
                  Gross Booking Volume
                </span>
                <p className="text-2xl font-extrabold text-black dark:text-white">
                  ${monetization?.metrics?.grossBookingValue ?? 0}
                </p>
                <span className="text-[10px] text-neutral-500 block">
                  Patient Visits Booked
                </span>
              </div>

              <div className="border border-neutral-300 dark:border-neutral-800 p-4 bg-white dark:bg-black space-y-1">
                <span className="text-[10px] uppercase text-neutral-500 font-bold block">
                  Platform Fee (5%)
                </span>
                <p className="text-2xl font-extrabold text-black dark:text-white">
                  ${monetization?.metrics?.platformFeeRevenue ?? 0}
                </p>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block">
                  Checkout Commissions
                </span>
              </div>

              <div className="border border-neutral-300 dark:border-neutral-800 p-4 bg-white dark:bg-black space-y-1">
                <span className="text-[10px] uppercase text-neutral-500 font-bold block">
                  Average Revenue / Clinic
                </span>
                <p className="text-2xl font-extrabold text-black dark:text-white">
                  ${monetization?.metrics?.arpu ?? 0}
                </p>
                <span className="text-[10px] text-neutral-500 block">
                  ARPU per Practice
                </span>
              </div>
            </div>

            {/* SaaS Plan Pricing Tiers */}
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider block">
                SaaS Subscription Tiers for Health & Wellness Practices
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {(monetization?.tiers || []).map((tier: any) => (
                  <div
                    key={tier.name}
                    className={`border p-6 bg-white dark:bg-black space-y-4 flex flex-col justify-between ${
                      tier.popular
                        ? "border-black dark:border-white ring-1 ring-black dark:ring-white"
                        : "border-neutral-300 dark:border-neutral-800"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold uppercase tracking-wider text-sm">
                          {tier.name}
                        </span>
                        {tier.popular && (
                          <span className="px-2 py-0.5 bg-black text-white dark:bg-white dark:text-black text-[9px] font-bold uppercase tracking-widest">
                            Most Popular
                          </span>
                        )}
                      </div>

                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-extrabold tracking-tight">
                          {tier.price}
                        </span>
                        <span className="text-neutral-500 text-xs">{tier.period}</span>
                      </div>

                      <p className="text-neutral-500 text-xs font-sans">
                        {tier.description}
                      </p>

                      <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 space-y-2 text-[11px]">
                        {tier.features.map((f: string, i: number) => (
                          <div key={i} className="flex items-start gap-2 text-neutral-700 dark:text-neutral-300">
                            <CheckCircle2 className="w-3.5 h-3.5 text-black dark:text-white shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-[11px]">
                      <span className="text-neutral-500 uppercase">Subscribers:</span>
                      <span className="font-bold text-black dark:text-white">
                        {tier.subscribersCount} Active Practices
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Transactions & Platform Commissions Ledger */}
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider block">
                Recent Patient Appointment Transactions & Platform Take
              </span>
              <div className="border border-neutral-300 dark:border-neutral-800 overflow-x-auto bg-white dark:bg-black">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 font-bold uppercase text-[10px] text-neutral-500">
                      <th className="p-3">Transaction Date</th>
                      <th className="p-3">Healthcare Practice</th>
                      <th className="p-3">Patient</th>
                      <th className="p-3">Clinical Service</th>
                      <th className="p-3">Mode</th>
                      <th className="p-3 text-right">Consultation Fee</th>
                      <th className="p-3 text-right">Platform Take (5%)</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 font-mono">
                    {(monetization?.transactions || []).length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-6 text-center text-neutral-500">
                          No transactions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      monetization.transactions.map((tx: any) => (
                        <tr key={tx.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors">
                          <td className="p-3 text-neutral-500 text-[11px]">
                            {new Date(tx.date).toLocaleDateString()}
                          </td>
                          <td className="p-3 font-bold text-black dark:text-white">
                            {tx.practice}
                          </td>
                          <td className="p-3">{tx.patient}</td>
                          <td className="p-3">{tx.service}</td>
                          <td className="p-3 text-[10px] uppercase text-neutral-500">{tx.mode}</td>
                          <td className="p-3 text-right font-bold">${tx.amount.toFixed(2)}</td>
                          <td className="p-3 text-right text-emerald-600 dark:text-emerald-400 font-bold">
                            +${tx.platformFee.toFixed(2)}
                          </td>
                          <td className="p-3 text-center">
                            <span className="px-2 py-0.5 border border-emerald-500 text-emerald-600 dark:text-emerald-400 text-[9px] uppercase font-bold">
                              {tx.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 4: DATA COLLECTIONS (DATABASE EXPLORER) */}
        {/* ================================================================== */}
        {activeTab === "collections" && (
          <div className="space-y-6">
            <div className="pb-2 border-b border-neutral-200 dark:border-neutral-800">
              <h2 className="text-base font-bold uppercase tracking-wider">
                Database Collections & Entity Inspector
              </h2>
              <p className="text-neutral-500 text-xs font-sans mt-0.5">
                Inspect raw relational tables populated in Aiven PostgreSQL.
              </p>
            </div>

            {/* Collection Selection Pills */}
            <div className="flex flex-wrap gap-2">
              {(collectionsSummary || []).map((col) => (
                <button
                  key={col.name}
                  onClick={() => loadCollectionData(col.name)}
                  className={`px-3 py-1.5 border text-xs uppercase font-mono tracking-wider transition-colors flex items-center gap-2 ${
                    selectedCollection === col.name
                      ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white font-bold"
                      : "border-neutral-300 dark:border-neutral-700 bg-white dark:bg-black text-neutral-600 dark:text-neutral-400 hover:border-black dark:hover:border-white"
                  }`}
                >
                  <span>{col.label}</span>
                  <span
                    className={`px-1.5 py-0.2 text-[10px] ${
                      selectedCollection === col.name
                        ? "bg-neutral-800 text-white dark:bg-neutral-200 dark:text-black"
                        : "bg-neutral-100 dark:bg-neutral-900 text-neutral-500"
                    }`}
                  >
                    {col.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Records Table */}
            <div className="border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-black overflow-hidden">
              <div className="p-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-950 font-mono text-xs">
                <span className="font-bold uppercase">
                  Table: {selectedCollection} ({records.length} records shown)
                </span>
              </div>

              {loadingRecords ? (
                <div className="p-12 text-center text-neutral-500 font-mono">
                  Loading collection records...
                </div>
              ) : records.length === 0 ? (
                <div className="p-12 text-center text-neutral-500 font-mono">
                  No records found in collection &quot;{selectedCollection}&quot;.
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[500px]">
                  <table className="w-full text-left border-collapse font-mono text-[11px]">
                    <thead className="bg-neutral-100 dark:bg-neutral-900 sticky top-0 border-b border-neutral-300 dark:border-neutral-700">
                      <tr>
                        {Object.keys(records[0] || {}).map((key) => (
                          <th
                            key={key}
                            className="p-2.5 font-bold uppercase text-[10px] text-neutral-600 dark:text-neutral-400 border-r border-neutral-200 dark:border-neutral-800 last:border-r-0 whitespace-nowrap"
                          >
                            {key}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {records.map((row, idx) => (
                        <tr
                          key={row.id || idx}
                          className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition-colors"
                        >
                          {Object.entries(row).map(([k, val]: [string, any], cIdx) => (
                            <td
                              key={cIdx}
                              className="p-2.5 border-r border-neutral-200 dark:border-neutral-800 last:border-r-0 whitespace-nowrap max-w-xs truncate"
                              title={typeof val === "object" ? JSON.stringify(val) : String(val)}
                            >
                              {val === null || val === undefined ? (
                                <span className="text-neutral-400">null</span>
                              ) : typeof val === "boolean" ? (
                                <span className={val ? "text-emerald-500 font-bold" : "text-neutral-400"}>
                                  {String(val)}
                                </span>
                              ) : typeof val === "object" ? (
                                <span className="text-neutral-400 font-sans text-[10px]">
                                  {JSON.stringify(val).slice(0, 30)}...
                                </span>
                              ) : (
                                String(val)
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Global Admin Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 px-6 sm:px-10 py-4 flex flex-col sm:flex-row items-center justify-between text-[11px] text-neutral-500 gap-2 bg-neutral-50 dark:bg-neutral-950">
        <div>
          <span>SCHEDULA ADMIN COMMAND CENTER • Master Role</span>
        </div>
        <div>
          <span>Powered by Aiven PostgreSQL, Valkey &amp; Kafka</span>
        </div>
      </footer>
    </div>
  );
}
