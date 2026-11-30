"use client";

import { useEffect, useState } from "react";
import {
  Database,
  Server,
  Radio,
  RefreshCw,
  X,
  CheckCircle2,
  XCircle,
  Table,
  Lock,
  KeyRound,
  LogOut,
  Terminal,
} from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function AdminPanelModal({ isOpen, onClose }: Props) {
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
    try {
      if (typeof window !== "undefined") {
        const auth = sessionStorage.getItem("schedula_admin_auth");
        if (auth === "true") {
          setIsAuthenticated(true);
        }
      }
    } catch {}
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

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
    if (isOpen && isAuthenticated) {
      loadCollectionData(selectedCollection);
      loadBackendConfig();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isAuthenticated, selectedCollection]);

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-black/85 flex items-center justify-center p-3 sm:p-6 backdrop-blur-none animate-in fade-in duration-150">
      <div className="bg-white dark:bg-black text-black dark:text-white border border-neutral-300 dark:border-neutral-800 rounded-none w-full max-w-5xl h-[90vh] max-h-[850px] flex flex-col overflow-hidden font-mono text-xs shadow-2xl">
        {/* Terminal Header */}
        <div className="h-12 border-b border-neutral-300 dark:border-neutral-800 px-4 flex items-center justify-between shrink-0 bg-neutral-50 dark:bg-neutral-950">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-black dark:bg-white inline-block" />
            <span className="font-bold tracking-wider uppercase text-sm">
              Schedula Admin Console
            </span>
            <span className="text-neutral-400 dark:text-neutral-600 text-[11px] hidden sm:inline">
              // v1.0.0
            </span>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated && (
              <button
                onClick={handleAdminLogout}
                className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-neutral-500 hover:text-black dark:hover:text-white border border-neutral-300 dark:border-neutral-700 px-2 py-1"
                title="Logout Admin"
              >
                <LogOut className="w-3 h-3" />
                <span>Lock / Exit</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-black dark:text-white transition-colors border border-transparent hover:border-neutral-400 dark:hover:border-neutral-700"
              title="Close Console (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* AUTHENTICATION GATE IF NOT SIGNED IN */}
        {!isAuthenticated ? (
          <div className="flex-1 flex items-center justify-center p-6 bg-white dark:bg-black">
            <div className="max-w-md w-full border border-neutral-300 dark:border-neutral-800 p-8 space-y-6 bg-neutral-50 dark:bg-neutral-950">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 border border-black dark:border-white mx-auto flex items-center justify-center text-black dark:text-white">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="text-sm font-bold uppercase tracking-widest">
                  Admin Dashboard Access
                </h2>
                <p className="text-[11px] text-neutral-500">
                  Authentication required to manage database & backend configs.
                </p>
              </div>

              {loginError && (
                <div className="p-3 border border-red-500 text-red-500 text-[11px]">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleAdminLogin} className="space-y-4 text-xs font-mono">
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

                <div className="p-2 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-black text-[10px] text-neutral-500 space-y-0.5">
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
          /* AUTHENTICATED: FULL ADMIN DASHBOARD */
          <>
            {/* Tab Navigation */}
            <div className="h-11 border-b border-neutral-300 dark:border-neutral-800 px-4 flex items-center gap-1 shrink-0 bg-white dark:bg-black">
              <button
                onClick={() => setActiveTab("collections")}
                className={`px-3 py-1.5 uppercase font-bold tracking-wider text-[11px] transition-colors border ${
                  activeTab === "collections"
                    ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                    : "text-neutral-500 hover:text-black dark:hover:text-white border-transparent"
                }`}
              >
                Data Collections
              </button>

              <button
                onClick={() => setActiveTab("postgres")}
                className={`px-3 py-1.5 uppercase font-bold tracking-wider text-[11px] transition-colors border ${
                  activeTab === "postgres"
                    ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                    : "text-neutral-500 hover:text-black dark:hover:text-white border-transparent"
                }`}
              >
                PostgreSQL Setup
              </button>

              <button
                onClick={() => setActiveTab("backend")}
                className={`px-3 py-1.5 uppercase font-bold tracking-wider text-[11px] transition-colors border ${
                  activeTab === "backend"
                    ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                    : "text-neutral-500 hover:text-black dark:hover:text-white border-transparent"
                }`}
              >
                Backend & Kafka Config
              </button>
            </div>

            {/* Main Body */}
            <div className="flex-1 overflow-hidden flex flex-col bg-white dark:bg-black">
              {/* TAB 1: DATA COLLECTIONS */}
              {activeTab === "collections" && (
                <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                  {/* Collection List Sidebar */}
                  <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-neutral-300 dark:border-neutral-800 p-3 overflow-y-auto shrink-0 bg-neutral-50 dark:bg-neutral-950">
                    <div className="flex items-center justify-between mb-2 px-2 text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-widest">
                      <span>Collections</span>
                      <span>Rows</span>
                    </div>
                    <div className="space-y-1">
                      {collectionsSummary.map((col) => (
                        <button
                          key={col.name}
                          onClick={() => loadCollectionData(col.name)}
                          className={`w-full px-2.5 py-2 text-left flex items-center justify-between transition-colors border ${
                            selectedCollection === col.name
                              ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white font-bold"
                              : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-900 border-transparent"
                          }`}
                        >
                          <span className="truncate">{col.label}</span>
                          <span className="font-mono text-[10px] opacity-80">
                            {col.count}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Collection Records Table */}
                  <div className="flex-1 flex flex-col overflow-hidden p-4">
                    <div className="flex items-center justify-between mb-3 shrink-0">
                      <div className="flex items-center gap-2">
                        <Table className="w-4 h-4 text-black dark:text-white" />
                        <span className="font-bold uppercase tracking-wider text-sm">
                          {selectedCollection} ({records.length} records shown)
                        </span>
                      </div>

                      <button
                        onClick={() => loadCollectionData(selectedCollection)}
                        disabled={loadingRecords}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            loadingRecords ? "animate-spin" : ""
                          }`}
                        />
                        <span>Refresh</span>
                      </button>
                    </div>

                    {loadingRecords ? (
                      <div className="flex-1 flex items-center justify-center text-neutral-400">
                        Loading records from PostgreSQL...
                      </div>
                    ) : records.length === 0 ? (
                      <div className="flex-1 flex items-center justify-center text-neutral-400 border border-dashed border-neutral-300 dark:border-neutral-800">
                        No records found in this collection.
                      </div>
                    ) : (
                      <div className="flex-1 overflow-auto border border-neutral-300 dark:border-neutral-800">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-neutral-300 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-[10px] uppercase tracking-wider">
                              {Object.keys(records[0]).map((key) => (
                                <th key={key} className="px-3 py-2 font-bold whitespace-nowrap">
                                  {key}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                            {records.map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className="hover:bg-neutral-50 dark:hover:bg-neutral-950 font-mono text-[11px]"
                              >
                                {Object.entries(row).map(([k, val]: any, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className="px-3 py-2 whitespace-nowrap max-w-xs truncate"
                                    title={typeof val === "object" ? JSON.stringify(val) : String(val)}
                                  >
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

              {/* TAB 2: POSTGRESQL SETUP & CONNECTION */}
              {activeTab === "postgres" && (
                <div className="flex-1 p-6 overflow-y-auto space-y-6">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider">
                      PostgreSQL Setup & Connection Tester
                    </h3>
                    <p className="text-neutral-500 text-[11px] mt-1">
                      Connect to your Aiven PostgreSQL cluster or local database instance. Test live connectivity, latency, and retrieve server version info.
                    </p>
                  </div>

                  <form onSubmit={handleTestConnection} className="space-y-4 max-w-2xl">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase tracking-wider mb-1">
                          Host (e.g. postgres-xxx.aivencloud.com)
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="postgres-your-cluster.aivencloud.com"
                          value={pgHost}
                          onChange={(e) => setPgHost(e.target.value)}
                          className="w-full px-3 py-2 bg-transparent border border-neutral-300 dark:border-neutral-700 focus:border-black dark:focus:border-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider mb-1">
                          Port
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="15432"
                          value={pgPort}
                          onChange={(e) => setPgPort(e.target.value)}
                          className="w-full px-3 py-2 bg-transparent border border-neutral-300 dark:border-neutral-700 focus:border-black dark:focus:border-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider mb-1">
                          Database Name
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="defaultdb"
                          value={pgDb}
                          onChange={(e) => setPgDb(e.target.value)}
                          className="w-full px-3 py-2 bg-transparent border border-neutral-300 dark:border-neutral-700 focus:border-black dark:focus:border-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider mb-1">
                          Username
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="avnadmin"
                          value={pgUser}
                          onChange={(e) => setPgUser(e.target.value)}
                          className="w-full px-3 py-2 bg-transparent border border-neutral-300 dark:border-neutral-700 focus:border-black dark:focus:border-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider mb-1">
                        Password
                      </label>
                      <input
                        type="password"
                        placeholder="Enter PostgreSQL password"
                        value={pgPassword}
                        onChange={(e) => setPgPassword(e.target.value)}
                        className="w-full px-3 py-2 bg-transparent border border-neutral-300 dark:border-neutral-700 focus:border-black dark:focus:border-white focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id="sslToggle"
                        checked={pgSsl}
                        onChange={(e) => setPgSsl(e.target.checked)}
                        className="cursor-pointer"
                      />
                      <label htmlFor="sslToggle" className="cursor-pointer text-xs">
                        Enable SSL / TLS Mode (Required for Aiven PostgreSQL Cloud)
                      </label>
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={testingDb}
                        className="px-5 py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                      >
                        {testingDb ? "Testing Connection..." : "Test Connection"}
                      </button>
                    </div>
                  </form>

                  {/* Test Results Output */}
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

              {/* TAB 3: BACKEND & KAFKA CONFIGURATION */}
              {activeTab === "backend" && (
                <div className="flex-1 p-6 overflow-y-auto space-y-6">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider">
                      Backend Architecture & Service Configuration
                    </h3>
                    <p className="text-neutral-500 text-[11px] mt-1">
                      Monitor Aiven PostgreSQL, Aiven Valkey cache/locks, and Aiven Kafka event publisher and consumer health.
                    </p>
                  </div>

                  {loadingConfig ? (
                    <div className="text-neutral-400 py-8">Loading configuration...</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* PostgreSQL Card */}
                      <div className="border border-neutral-300 dark:border-neutral-800 p-4 bg-neutral-50 dark:bg-neutral-950 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Database className="w-4 h-4" />
                            <span className="font-bold uppercase tracking-wider">
                              PostgreSQL
                            </span>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] uppercase font-bold border border-black dark:border-white">
                            {backendConfig?.postgres?.status}
                          </span>
                        </div>

                        <div className="space-y-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                          <p>Role: Source of Truth</p>
                          <p>Latency: {backendConfig?.postgres?.latencyMs}ms</p>
                          <p className="truncate font-mono">
                            URL: {backendConfig?.postgres?.databaseUrl}
                          </p>
                        </div>
                      </div>

                      {/* Valkey Card */}
                      <div className="border border-neutral-300 dark:border-neutral-800 p-4 bg-neutral-50 dark:bg-neutral-950 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Server className="w-4 h-4" />
                            <span className="font-bold uppercase tracking-wider">
                              Valkey (Redis)
                            </span>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] uppercase font-bold border border-black dark:border-white">
                            {backendConfig?.valkey?.status}
                          </span>
                        </div>

                        <div className="space-y-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                          <p>Latency: {backendConfig?.valkey?.latencyMs}ms</p>
                          <p>Features: Slot locks, Rate limit, Cache</p>
                          <p className="truncate font-mono">
                            Endpoint: {backendConfig?.valkey?.endpoint}
                          </p>
                        </div>

                        <button
                          onClick={handleFlushValkey}
                          disabled={flushingValkey}
                          className="w-full mt-2 px-3 py-1.5 border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-800 font-bold uppercase text-[10px] transition-colors"
                        >
                          {flushingValkey ? "Flushing..." : "Flush Availability Cache"}
                        </button>
                        {flushMessage && (
                          <p className="text-[10px] text-neutral-500">{flushMessage}</p>
                        )}
                      </div>

                      {/* Kafka Card */}
                      <div className="border border-neutral-300 dark:border-neutral-800 p-4 bg-neutral-50 dark:bg-neutral-950 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Radio className="w-4 h-4" />
                            <span className="font-bold uppercase tracking-wider">
                              Kafka Messaging
                            </span>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] uppercase font-bold border border-black dark:border-white">
                            Active
                          </span>
                        </div>

                        <div className="space-y-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                          <p className="truncate">Brokers: {backendConfig?.kafka?.brokers}</p>
                          <p>Group: {backendConfig?.kafka?.consumerGroup}</p>
                          <p>Pattern: Transactional Outbox</p>
                        </div>

                        <div className="text-[10px] pt-1">
                          <span className="font-bold block uppercase text-neutral-500 mb-0.5">
                            Subscribed Topics:
                          </span>
                          <ul className="list-disc list-inside space-y-0.5 text-neutral-600 dark:text-neutral-400">
                            {backendConfig?.kafka?.topics?.map((t: string) => (
                              <li key={t}>{t}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Architecture Principles Notice */}
                  <div className="p-4 border border-neutral-300 dark:border-neutral-800 text-[11px] space-y-2">
                    <span className="font-bold uppercase tracking-wider block">
                      Service-Driven Modular Monolith Rules:
                    </span>
                    <ul className="space-y-1 list-disc list-inside text-neutral-600 dark:text-neutral-400">
                      <li>No microservices or containerization dependencies.</li>
                      <li>PostgreSQL is the single transactional source of truth.</li>
                      <li>Valkey provides microsecond slot caching, locks, and rate limits.</li>
                      <li>Workers (`outbox-publisher.ts` & `notification-consumer.ts`) run as independent Node.js processes.</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Footer */}
        <div className="h-10 border-t border-neutral-300 dark:border-neutral-800 px-4 flex items-center justify-between shrink-0 text-[10px] text-neutral-500 bg-neutral-50 dark:bg-neutral-950">
          <span>SCHEDULA ADMIN CONSOLE // admin:1234</span>
          <span>Press ESC or X to exit</span>
        </div>
      </div>
    </div>
  );
}
