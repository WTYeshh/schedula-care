"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ThemeToggle from "@/components/theme/ThemeToggle";
import {
  Database,
  Server,
  Radio,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Table,
  Lock,
  LogOut,
  ArrowLeft,
} from "lucide-react";

export default function StandaloneAdminPage() {
  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginUsername, setLoginUsername] = useState("admin");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [activeTab, setActiveTab] = useState<"collections" | "postgres" | "backend">("collections");

  // Collections state
  const [collectionsSummary, setCollectionsSummary] = useState<any[]>([]);
  const [selectedCollection, setSelectedCollection] = useState("appointments");
  const [records, setRecords] = useState<any[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);

  // PostgreSQL Connection Test Form state
  const [pgHost, setPgHost] = useState("");
  const [pgPort, setPgPort] = useState("5432");
  const [pgDb, setPgDb] = useState("defaultdb");
  const [pgUser, setPgUser] = useState("avnadmin");
  const [pgPassword, setPgPassword] = useState("");
  const [pgSsl, setPgSsl] = useState(true);
  const [testingDb, setTestingDb] = useState(false);
  const [dbTestResult, setDbTestResult] = useState<any>(null);

  // Backend Config state
  const [backendConfig, setBackendConfig] = useState<any>(null);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [flushingValkey, setFlushingValkey] = useState(false);
  const [flushMessage, setFlushMessage] = useState("");

  // Check existing session
  useEffect(() => {
    if (typeof window !== "undefined") {
      const auth = sessionStorage.getItem("schedula_admin_auth");
      if (auth === "true") {
        setIsAuthenticated(true);
      }
    }
  }, []);

  // Load collections
  const loadCollectionData = async (name: string) => {
    try {
      setLoadingRecords(true);
      const res = await fetch(`/api/admin/collections?name=${name}`);
      const data = await res.json();
      if (data.success) {
        setCollectionsSummary(data.summary);
        setRecords(data.records);
        setSelectedCollection(name);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingRecords(false);
    }
  };

  // Load backend config
  const loadBackendConfig = async () => {
    try {
      setLoadingConfig(true);
      const res = await fetch("/api/admin/config");
      const data = await res.json();
      if (data.success) {
        setBackendConfig(data);
        if (data.postgres?.databaseUrl) {
          try {
            const url = new URL(data.postgres.databaseUrl.replace("••••••••", ""));
            setPgHost(url.hostname);
            setPgPort(url.port || "5432");
            setPgDb(url.pathname.replace(/^\//, "") || "defaultdb");
            setPgUser(url.username || "avnadmin");
          } catch {}
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingConfig(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadCollectionData(selectedCollection);
      loadBackendConfig();
    }
  }, [isAuthenticated]);

  // Handle Admin Login (username: admin, passward: 1234)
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
      setLoginError("Invalid credentials. Expected username: admin | password: 1234");
    }
  };

  const handleAdminLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("schedula_admin_auth");
    setLoginPassword("");
  };

  // Handle Test PostgreSQL Connection
  const handleTestConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestingDb(true);
    setDbTestResult(null);

    try {
      const res = await fetch("/api/admin/test-db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          host: pgHost,
          port: Number(pgPort),
          db: pgDb,
          user: pgUser,
          password: pgPassword,
          ssl: pgSsl,
        }),
      });

      const data = await res.json();
      setDbTestResult(data);
    } catch (err: any) {
      setDbTestResult({
        success: false,
        error: err.message || "Failed to reach test endpoint",
      });
    } finally {
      setTestingDb(false);
    }
  };

  // Flush Valkey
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
      setFlushMessage(data.message || "Cache flushed");
      setTimeout(() => setFlushMessage(""), 3000);
    } catch (e: any) {
      setFlushMessage("Error flushing cache: " + e.message);
    } finally {
      setFlushingValkey(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white flex flex-col font-mono text-xs">
      {/* Top Header */}
      <header className="h-16 border-b border-neutral-300 dark:border-neutral-800 px-6 flex items-center justify-between shrink-0 bg-neutral-50 dark:bg-neutral-950">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-neutral-500 hover:text-black dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="uppercase text-[11px] font-bold">Home</span>
          </Link>
          <span className="text-neutral-400 dark:text-neutral-600">/</span>
          <span className="font-bold tracking-wider uppercase text-sm">
            Schedula Admin Console
          </span>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          {isAuthenticated && (
            <button
              onClick={handleAdminLogout}
              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-neutral-500 hover:text-black dark:hover:text-white border border-neutral-300 dark:border-neutral-700 px-2.5 py-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Lock / Exit</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        {!isAuthenticated ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-md w-full border border-neutral-300 dark:border-neutral-800 p-8 space-y-6 bg-neutral-50 dark:bg-neutral-950">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 border border-black dark:border-white mx-auto flex items-center justify-center text-black dark:text-white">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="text-sm font-bold uppercase tracking-widest">
                  Admin Access Required
                </h2>
                <p className="text-[11px] text-neutral-500">
                  Authenticate to inspect data collections & test database connectivity.
                </p>
              </div>

              {loginError && (
                <div className="p-3 border border-red-500 text-red-500 text-[11px]">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase mb-1 text-neutral-500">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="admin"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase mb-1 text-neutral-500">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="1234"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                  />
                </div>

                <div className="p-2.5 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-black text-[10px] text-neutral-500 space-y-0.5">
                  <p className="font-bold uppercase">Required Credentials:</p>
                  <p>username: <span className="text-black dark:text-white font-bold">admin</span></p>
                  <p>password: <span className="text-black dark:text-white font-bold">1234</span></p>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold uppercase text-xs tracking-wider border border-black dark:border-white transition-colors"
                >
                  Unlock Admin Dashboard
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col">
            {/* Tabs */}
            <div className="h-11 border-b border-neutral-300 dark:border-neutral-800 px-6 flex items-center gap-2 shrink-0 bg-white dark:bg-black">
              <button
                onClick={() => setActiveTab("collections")}
                className={`px-3 py-1.5 uppercase font-bold tracking-wider text-[11px] border ${
                  activeTab === "collections"
                    ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                    : "text-neutral-500 hover:text-black dark:hover:text-white border-transparent"
                }`}
              >
                Data Collections
              </button>

              <button
                onClick={() => setActiveTab("postgres")}
                className={`px-3 py-1.5 uppercase font-bold tracking-wider text-[11px] border ${
                  activeTab === "postgres"
                    ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                    : "text-neutral-500 hover:text-black dark:hover:text-white border-transparent"
                }`}
              >
                PostgreSQL Setup
              </button>

              <button
                onClick={() => setActiveTab("backend")}
                className={`px-3 py-1.5 uppercase font-bold tracking-wider text-[11px] border ${
                  activeTab === "backend"
                    ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                    : "text-neutral-500 hover:text-black dark:hover:text-white border-transparent"
                }`}
              >
                Backend & Kafka Config
              </button>
            </div>

            {/* Tab Contents */}
            <div className="flex-1 flex overflow-hidden">
              {activeTab === "collections" && (
                <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                  <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-neutral-300 dark:border-neutral-800 p-4 overflow-y-auto shrink-0 bg-neutral-50 dark:bg-neutral-950">
                    <div className="flex items-center justify-between mb-3 px-2 text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
                      <span>Collections</span>
                      <span>Rows</span>
                    </div>
                    <div className="space-y-1">
                      {collectionsSummary.map((col) => (
                        <button
                          key={col.name}
                          onClick={() => loadCollectionData(col.name)}
                          className={`w-full px-3 py-2 text-left flex items-center justify-between border ${
                            selectedCollection === col.name
                              ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white font-bold"
                              : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-900 border-transparent"
                          }`}
                        >
                          <span className="truncate">{col.label}</span>
                          <span className="text-[10px] opacity-80">{col.count}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col overflow-hidden p-6">
                    <div className="flex items-center justify-between mb-4 shrink-0">
                      <div className="flex items-center gap-2">
                        <Table className="w-4 h-4" />
                        <span className="font-bold uppercase tracking-wider text-sm">
                          {selectedCollection} ({records.length} records shown)
                        </span>
                      </div>
                      <button
                        onClick={() => loadCollectionData(selectedCollection)}
                        disabled={loadingRecords}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loadingRecords ? "animate-spin" : ""}`} />
                        <span>Refresh</span>
                      </button>
                    </div>

                    {loadingRecords ? (
                      <div className="flex-1 flex items-center justify-center text-neutral-400">
                        Loading records from PostgreSQL...
                      </div>
                    ) : records.length === 0 ? (
                      <div className="flex-1 flex items-center justify-center text-neutral-400 border border-dashed border-neutral-300 dark:border-neutral-800">
                        No records in collection.
                      </div>
                    ) : (
                      <div className="flex-1 overflow-auto border border-neutral-300 dark:border-neutral-800">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-neutral-300 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-[10px] uppercase font-bold">
                              {Object.keys(records[0]).map((key) => (
                                <th key={key} className="px-3 py-2 whitespace-nowrap">{key}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-[11px]">
                            {records.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-neutral-50 dark:hover:bg-neutral-950">
                                {Object.entries(row).map(([k, val]: any, cIdx) => (
                                  <td key={cIdx} className="px-3 py-2 whitespace-nowrap max-w-xs truncate">
                                    {val === null ? (
                                      <span className="text-neutral-400 dark:text-neutral-600">null</span>
                                    ) : typeof val === "object" ? (
                                      <span className="text-neutral-500">{JSON.stringify(val)}</span>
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

              {activeTab === "postgres" && (
                <div className="flex-1 p-8 overflow-y-auto space-y-6">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider">
                      PostgreSQL Connection & Health Tester
                    </h3>
                    <p className="text-neutral-500 text-[11px] mt-1">
                      Verify connectivity to your Aiven PostgreSQL cluster. Measures latency and tests live SQL execution.
                    </p>
                  </div>

                  <form onSubmit={handleTestConnection} className="space-y-4 max-w-2xl">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase mb-1">Host</label>
                        <input
                          type="text"
                          required
                          value={pgHost}
                          onChange={(e) => setPgHost(e.target.value)}
                          className="w-full px-3 py-2 bg-transparent border border-neutral-300 dark:border-neutral-700 text-xs focus:border-black dark:focus:border-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase mb-1">Port</label>
                        <input
                          type="text"
                          required
                          value={pgPort}
                          onChange={(e) => setPgPort(e.target.value)}
                          className="w-full px-3 py-2 bg-transparent border border-neutral-300 dark:border-neutral-700 text-xs focus:border-black dark:focus:border-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase mb-1">Database</label>
                        <input
                          type="text"
                          required
                          value={pgDb}
                          onChange={(e) => setPgDb(e.target.value)}
                          className="w-full px-3 py-2 bg-transparent border border-neutral-300 dark:border-neutral-700 text-xs focus:border-black dark:focus:border-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase mb-1">Username</label>
                        <input
                          type="text"
                          required
                          value={pgUser}
                          onChange={(e) => setPgUser(e.target.value)}
                          className="w-full px-3 py-2 bg-transparent border border-neutral-300 dark:border-neutral-700 text-xs focus:border-black dark:focus:border-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase mb-1">Password</label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={pgPassword}
                        onChange={(e) => setPgPassword(e.target.value)}
                        className="w-full px-3 py-2 bg-transparent border border-neutral-300 dark:border-neutral-700 text-xs focus:border-black dark:focus:border-white focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="standaloneSsl"
                        checked={pgSsl}
                        onChange={(e) => setPgSsl(e.target.checked)}
                        className="cursor-pointer"
                      />
                      <label htmlFor="standaloneSsl" className="cursor-pointer text-xs">
                        Enable SSL / TLS Mode (Required for Aiven Cloud)
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={testingDb}
                      className="px-5 py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold uppercase text-xs tracking-wider"
                    >
                      {testingDb ? "Testing Connection..." : "Test Connection"}
                    </button>
                  </form>

                  {dbTestResult && (
                    <div
                      className={`p-4 border max-w-2xl ${
                        dbTestResult.success
                          ? "border-black dark:border-white bg-neutral-50 dark:bg-neutral-950 text-black dark:text-white"
                          : "border-red-600 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2 font-bold">
                        {dbTestResult.success ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>Connection Successful</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 text-red-600" />
                            <span>Connection Failed</span>
                          </>
                        )}
                      </div>
                      <p className="text-xs mb-2">{dbTestResult.message || dbTestResult.error}</p>
                      {dbTestResult.success && (
                        <div className="space-y-1 text-[11px] opacity-80 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                          <p>Latency: {dbTestResult.latencyMs}ms</p>
                          <p>Database: {dbTestResult.currentDatabase}</p>
                          <p>Connected User: {dbTestResult.currentUser}</p>
                          <p className="truncate">Server Version: {dbTestResult.serverVersion}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "backend" && (
                <div className="flex-1 p-8 overflow-y-auto space-y-6">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider">
                      Backend Architecture & Service Configuration
                    </h3>
                    <p className="text-neutral-500 text-[11px] mt-1">
                      Monitor Aiven PostgreSQL, Valkey cache, and Kafka messaging services.
                    </p>
                  </div>

                  {loadingConfig ? (
                    <div className="text-neutral-400">Loading configuration...</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-neutral-50 dark:bg-neutral-950 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold uppercase text-xs">PostgreSQL</span>
                          <span className="px-2 py-0.5 text-[9px] uppercase font-bold border border-black dark:border-white">
                            {backendConfig?.postgres?.status}
                          </span>
                        </div>
                        <div className="space-y-1 text-[11px] text-neutral-500">
                          <p>Latency: {backendConfig?.postgres?.latencyMs}ms</p>
                          <p className="truncate font-mono">URL: {backendConfig?.postgres?.databaseUrl}</p>
                        </div>
                      </div>

                      <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-neutral-50 dark:bg-neutral-950 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold uppercase text-xs">Valkey (Redis)</span>
                          <span className="px-2 py-0.5 text-[9px] uppercase font-bold border border-black dark:border-white">
                            {backendConfig?.valkey?.status}
                          </span>
                        </div>
                        <div className="space-y-1 text-[11px] text-neutral-500">
                          <p>Latency: {backendConfig?.valkey?.latencyMs}ms</p>
                          <p className="truncate font-mono">Endpoint: {backendConfig?.valkey?.endpoint}</p>
                        </div>
                        <button
                          onClick={handleFlushValkey}
                          disabled={flushingValkey}
                          className="w-full mt-2 px-3 py-1.5 border border-neutral-300 dark:border-neutral-700 uppercase font-bold text-[10px]"
                        >
                          {flushingValkey ? "Flushing..." : "Flush Cache"}
                        </button>
                        {flushMessage && <p className="text-[10px] text-neutral-500">{flushMessage}</p>}
                      </div>

                      <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-neutral-50 dark:bg-neutral-950 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold uppercase text-xs">Kafka</span>
                          <span className="px-2 py-0.5 text-[9px] uppercase font-bold border border-black dark:border-white">
                            Active
                          </span>
                        </div>
                        <div className="space-y-1 text-[11px] text-neutral-500">
                          <p className="truncate">Brokers: {backendConfig?.kafka?.brokers}</p>
                          <p>Group: {backendConfig?.kafka?.consumerGroup}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
