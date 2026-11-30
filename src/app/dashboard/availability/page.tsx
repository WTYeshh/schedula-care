"use client";

import { useEffect, useState } from "react";
import {
  Clock,
  Plus,
  Trash2,
  CalendarX,
  Check,
  AlertTriangle,
  Users,
  ShieldAlert,
  Coffee,
  CalendarOff,
} from "lucide-react";

const WEEKDAYS = [
  { day: 1, name: "Monday" },
  { day: 2, name: "Tuesday" },
  { day: 3, name: "Wednesday" },
  { day: 4, name: "Thursday" },
  { day: 5, name: "Friday" },
  { day: 6, name: "Saturday" },
  { day: 0, name: "Sunday" },
];

export default function AvailabilityPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Practice-wide schedule rules
  const [rules, setRules] = useState<any[]>([]);
  const [unavailableDates, setUnavailableDates] = useState<any[]>([]);
  const [timeBlocks, setTimeBlocks] = useState<any[]>([]);
  const [practitioners, setPractitioners] = useState<any[]>([]);

  // Time Block Form state (Breaks, Leave, Emergencies)
  const [blockTitle, setBlockTitle] = useState("");
  const [blockType, setBlockType] = useState<"BREAK" | "LEAVE" | "EMERGENCY">("BREAK");
  const [blockStart, setBlockStart] = useState("");
  const [blockEnd, setBlockEnd] = useState("");
  const [blockPractitionerId, setBlockPractitionerId] = useState("");
  const [addingBlock, setAddingBlock] = useState(false);

  // New practitioner form state
  const [pName, setPName] = useState("");
  const [pTitle, setPTitle] = useState("");
  const [addingPractitioner, setAddingPractitioner] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/availability/schedule");
      const data = await res.json();

      if (data.success) {
        const mapped = WEEKDAYS.map(({ day }) => {
          const found = data.data.rules?.find((r: any) => r.dayOfWeek === day);
          return (
            found || {
              dayOfWeek: day,
              startTime: "09:00",
              endTime: "17:00",
              isEnabled: day >= 1 && day <= 5,
              breaks: [],
            }
          );
        });

        setRules(mapped);
        setUnavailableDates(data.data.unavailableDates || []);
        setTimeBlocks(data.data.timeBlocks || []);
        setPractitioners(data.data.practitioners || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleDay = (dayOfWeek: number) => {
    setRules((prev) =>
      prev.map((r) =>
        r.dayOfWeek === dayOfWeek ? { ...r, isEnabled: !r.isEnabled } : r
      )
    );
  };

  const handleTimeChange = (
    dayOfWeek: number,
    field: "startTime" | "endTime",
    val: string
  ) => {
    setRules((prev) =>
      prev.map((r) =>
        r.dayOfWeek === dayOfWeek ? { ...r, [field]: val } : r
      )
    );
  };

  const handleAddBreak = (dayOfWeek: number) => {
    setRules((prev) =>
      prev.map((r) => {
        if (r.dayOfWeek === dayOfWeek) {
          return {
            ...r,
            breaks: [
              ...(r.breaks || []),
              { startTime: "12:00", endTime: "13:00", label: "Lunch" },
            ],
          };
        }
        return r;
      })
    );
  };

  const handleRemoveBreak = (dayOfWeek: number, breakIdx: number) => {
    setRules((prev) =>
      prev.map((r) => {
        if (r.dayOfWeek === dayOfWeek) {
          return {
            ...r,
            breaks: r.breaks.filter((_: any, i: number) => i !== breakIdx),
          };
        }
        return r;
      })
    );
  };

  const handleSaveSchedule = async () => {
    setSaving(true);
    setSaveSuccess(false);
    setErrorMsg("");

    try {
      const res = await fetch("/api/availability/schedule", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rules }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update schedule");
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Add Time Block (Breaks, Leave, Emergencies)
  const handleAddTimeBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockTitle || !blockStart || !blockEnd) return;
    setAddingBlock(true);

    try {
      const res = await fetch("/api/availability/time-blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: blockTitle,
          type: blockType,
          startTime: new Date(blockStart).toISOString(),
          endTime: new Date(blockEnd).toISOString(),
          practitionerId: blockPractitionerId || undefined,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setBlockTitle("");
        setBlockStart("");
        setBlockEnd("");
        loadData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAddingBlock(false);
    }
  };

  const handleDeleteTimeBlock = async (id: string) => {
    try {
      await fetch(`/api/availability/time-blocks?id=${id}`, { method: "DELETE" });
      loadData();
    } catch (e) {
      console.error(e);
    }
  };

  // Add Practitioner
  const handleAddPractitioner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName || !pTitle) return;
    setAddingPractitioner(true);

    try {
      const res = await fetch("/api/availability/practitioners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: pName, title: pTitle }),
      });

      const data = await res.json();
      if (data.success) {
        setPName("");
        setPTitle("");
        loadData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAddingPractitioner(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-neutral-400 font-mono text-xs">Loading practice schedules...</div>;
  }

  return (
    <div className="space-y-8 font-mono text-xs">
      {/* Top Header */}
      <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-white dark:bg-black flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-sans">
        <div>
          <h1 className="text-xl font-bold uppercase tracking-tight">
            Practice Availability & Capacity
          </h1>
          <p className="text-neutral-500 text-xs font-mono mt-0.5">
            Configure clinic working hours, practitioner rosters, and block emergency times.
          </p>
        </div>

        <button
          onClick={handleSaveSchedule}
          disabled={saving}
          className="px-6 py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold uppercase tracking-wider text-xs border border-black dark:border-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {saving ? "Saving..." : saveSuccess ? "✓ Saved" : "Save Weekly Hours"}
        </button>
      </div>

      {saveSuccess && (
        <div className="p-3 border border-black dark:border-white bg-neutral-50 dark:bg-neutral-900 font-bold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-500" />
          <span>Weekly clinic hours updated. Cache re-indexed in Aiven Valkey.</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 border border-red-500 text-red-500 text-xs">
          {errorMsg}
        </div>
      )}

      {/* SECTION 1: Time Blocks (Breaks, Leave, Emergencies) */}
      <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-white dark:bg-black space-y-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider font-sans flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>Block Time: Breaks, Leave & Emergencies</span>
          </h2>
          <p className="text-neutral-500 text-[11px] mt-0.5">
            Prevent bookings during clinical staff meetings, emergencies, or annual practitioner leave.
          </p>
        </div>

        {/* Add Block Form */}
        <form onSubmit={handleAddTimeBlock} className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-2">
          <div className="sm:col-span-2">
            <label className="block text-[10px] uppercase text-neutral-500 mb-1">
              Title / Description
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Emergency Coverage, Dental Conference"
              value={blockTitle}
              onChange={(e) => setBlockTitle(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase text-neutral-500 mb-1">
              Block Category
            </label>
            <select
              value={blockType}
              onChange={(e) => setBlockType(e.target.value as any)}
              className="w-full px-2 py-1.5 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:outline-none"
            >
              <option value="BREAK" className="bg-white dark:bg-black">Break / Meeting</option>
              <option value="LEAVE" className="bg-white dark:bg-black">Staff Leave</option>
              <option value="EMERGENCY" className="bg-white dark:bg-black">Emergency On-Call</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase text-neutral-500 mb-1">
              Start Time
            </label>
            <input
              type="datetime-local"
              required
              value={blockStart}
              onChange={(e) => setBlockStart(e.target.value)}
              className="w-full px-2 py-1 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase text-neutral-500 mb-1">
              End Time
            </label>
            <input
              type="datetime-local"
              required
              value={blockEnd}
              onChange={(e) => setBlockEnd(e.target.value)}
              className="w-full px-2 py-1 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:outline-none"
            />
          </div>

          <div className="sm:col-span-5 flex justify-end">
            <button
              type="submit"
              disabled={addingBlock}
              className="px-4 py-2 bg-black text-white dark:bg-white dark:text-black font-bold uppercase tracking-wider text-xs border border-black dark:border-white hover:opacity-90 cursor-pointer"
            >
              {addingBlock ? "Blocking..." : "+ Add Time Block"}
            </button>
          </div>
        </form>

        {/* Existing Blocks List */}
        <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
          {timeBlocks.length === 0 ? (
            <p className="text-neutral-400 text-[11px] py-2">No active time blocks.</p>
          ) : (
            timeBlocks.map((b) => (
              <div
                key={b.id}
                className="p-3 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-[11px]"
              >
                <div className="flex items-center gap-3">
                  <span className="font-bold uppercase px-1.5 py-0.5 border border-black dark:border-white">
                    {b.type}
                  </span>
                  <span className="font-bold">{b.title}</span>
                  <span className="text-neutral-500">
                    {new Date(b.startTime).toLocaleString()} - {new Date(b.endTime).toLocaleString()}
                  </span>
                </div>
                <button
                  onClick={() => handleDeleteTimeBlock(b.id)}
                  className="text-red-500 hover:underline uppercase text-[10px]"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* SECTION 2: Multiple Practitioners per Practice */}
      <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-white dark:bg-black space-y-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider font-sans flex items-center gap-2">
            <Users className="w-4 h-4" />
            <span>Practitioners & Staff Roster</span>
          </h2>
          <p className="text-neutral-500 text-[11px] mt-0.5">
            Support multi-provider clinics, therapists, and studio trainers.
          </p>
        </div>

        {/* Add Practitioner Form */}
        <form onSubmit={handleAddPractitioner} className="flex flex-col sm:flex-row gap-3 pt-2">
          <input
            type="text"
            required
            placeholder="Practitioner Name (e.g. Dr. Alex Rivera)"
            value={pName}
            onChange={(e) => setPName(e.target.value)}
            className="flex-1 px-3 py-1.5 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Specialty Title (e.g. Physical Therapist, LMFT)"
            value={pTitle}
            onChange={(e) => setPTitle(e.target.value)}
            className="flex-1 px-3 py-1.5 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:outline-none"
          />
          <button
            type="submit"
            disabled={addingPractitioner}
            className="px-4 py-1.5 bg-black text-white dark:bg-white dark:text-black font-bold uppercase tracking-wider text-xs border border-black dark:border-white hover:opacity-90 cursor-pointer"
          >
            {addingPractitioner ? "Adding..." : "+ Add Provider"}
          </button>
        </form>

        {/* Practitioners List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-3">
          {practitioners.map((p) => (
            <div
              key={p.id}
              className="p-3 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between"
            >
              <div>
                <h4 className="font-bold text-black dark:text-white">{p.name}</h4>
                <p className="text-[10px] text-neutral-500">{p.title}</p>
              </div>
              <span className="text-[9px] uppercase px-1.5 py-0.5 border border-neutral-300 dark:border-neutral-700">
                {p.schedules?.length || 5} working days
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: Practice Weekly Hours & Breaks */}
      <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-white dark:bg-black space-y-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider font-sans">
            Clinic Weekly Working Hours
          </h2>
          <p className="text-neutral-500 text-[11px] mt-0.5">
            Default operational schedule for patient bookings across all weekdays.
          </p>
        </div>

        <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {rules.map((rule) => {
            const dayMeta = WEEKDAYS.find((w) => w.day === rule.dayOfWeek);

            return (
              <div key={rule.dayOfWeek} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-3 w-40">
                  <input
                    type="checkbox"
                    checked={rule.isEnabled}
                    onChange={() => handleToggleDay(rule.dayOfWeek)}
                    className="w-4 h-4 rounded-none accent-black dark:accent-white cursor-pointer"
                  />
                  <span className={`font-bold ${rule.isEnabled ? "text-black dark:text-white" : "text-neutral-400"}`}>
                    {dayMeta?.name}
                  </span>
                </div>

                {rule.isEnabled ? (
                  <div className="flex flex-wrap items-center gap-3 flex-1">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="time"
                        value={rule.startTime}
                        onChange={(e) => handleTimeChange(rule.dayOfWeek, "startTime", e.target.value)}
                        className="px-2 py-1 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:outline-none"
                      />
                      <span>to</span>
                      <input
                        type="time"
                        value={rule.endTime}
                        onChange={(e) => handleTimeChange(rule.dayOfWeek, "endTime", e.target.value)}
                        className="px-2 py-1 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:outline-none"
                      />
                    </div>

                    {/* Breaks */}
                    {rule.breaks?.map((b: any, bIdx: number) => (
                      <div key={bIdx} className="flex items-center gap-1 px-2 py-0.5 border border-dashed border-neutral-300 dark:border-neutral-700 text-[10px]">
                        <span>Break: {b.startTime}-{b.endTime}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveBreak(rule.dayOfWeek, bIdx)}
                          className="text-neutral-400 hover:text-red-500 ml-1"
                        >
                          ×
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => handleAddBreak(rule.dayOfWeek)}
                      className="text-[10px] uppercase text-neutral-500 hover:underline"
                    >
                      + Add Lunch Break
                    </button>
                  </div>
                ) : (
                  <span className="text-neutral-400 uppercase text-[10px]">Office Closed</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
