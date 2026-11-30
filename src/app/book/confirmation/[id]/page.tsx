"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import ThemeToggle from "@/components/theme/ThemeToggle";
import {
  Calendar,
  Clock,
  Video,
  MapPin,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  RotateCcw,
  Loader2,
  DollarSign,
  User,
} from "lucide-react";

interface Props {
  params: { id: string };
}

export default function BookingConfirmationPage({ params }: Props) {
  const { id } = params;
  const searchParams = useSearchParams();
  const initialAction = searchParams.get("action"); // "confirm" | "cancel"

  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Attendance confirmation state
  const [confirmingAttendance, setConfirmingAttendance] = useState(false);
  const [confirmedMessage, setConfirmedMessage] = useState("");

  // Cancellation modal state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const loadBooking = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/public/bookings/${id}`);
      const data = await res.json();
      if (data.success && data.booking) {
        setBooking(data.booking);
      } else {
        setErrorMsg("Booking not found");
      }
    } catch (e: any) {
      setErrorMsg(e.message || "Failed to load booking details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBooking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Handle URL query action auto-triggers (e.g. from 24h / 1h reminder email links)
  useEffect(() => {
    if (initialAction === "confirm" && booking && !booking.confirmedByGuest && booking.status !== "CANCELLED") {
      handleConfirmAttendance();
    } else if (initialAction === "cancel" && booking && booking.status !== "CANCELLED") {
      setIsCancelModalOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAction, booking]);

  const handleConfirmAttendance = async () => {
    try {
      setConfirmingAttendance(true);
      const res = await fetch(`/api/public/bookings/${id}/action?action=confirm`, {
        method: "POST",
      });
      const data = await res.json();
      if (data.success) {
        setConfirmedMessage("Your attendance has been confirmed! We look forward to seeing you.");
        loadBooking();
      }
    } catch (e: any) {
      console.error(e);
    } finally {
      setConfirmingAttendance(false);
    }
  };

  const handleCancelBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setCancelling(true);
    setCancelError("");

    try {
      const res = await fetch(`/api/public/bookings/${id}/action?action=cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to cancel booking.");
      }

      setIsCancelModalOpen(false);
      loadBooking();
    } catch (err: any) {
      setCancelError(err.message);
    } finally {
      setCancelling(false);
    }
  };

  const getGoogleCalendarUrl = () => {
    if (!booking) return "#";
    const startIso = new Date(booking.startTime)
      .toISOString()
      .replace(/-|:|\.\d\d\d/g, "");
    const endIso = new Date(booking.endTime)
      .toISOString()
      .replace(/-|:|\.\d\d\d/g, "");

    const title = encodeURIComponent(
      `${booking.appointmentType.title} - ${booking.host.fullName}`
    );
    const details = encodeURIComponent(
      `Appointment scheduled via Schedula.\nProvider: ${booking.practitioner?.name || booking.host.fullName}\nLocation: ${booking.appointmentType.mode === "ONLINE" ? booking.meetingLink : "In-Person Clinic"}`
    );
    const location = encodeURIComponent(
      booking.appointmentType.mode === "ONLINE" ? (booking.meetingLink || "Telehealth") : "Clinic Location"
    );

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startIso}/${endIso}&details=${details}&location=${location}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent text-black dark:text-white flex items-center justify-center p-4 font-mono text-xs">
        <div className="flex items-center gap-2 bg-white/90 dark:bg-black/90 p-4 border border-neutral-300 dark:border-neutral-800">
          <Loader2 className="w-4 h-4 animate-spin text-black dark:text-white" />
          <span>Loading appointment receipt...</span>
        </div>
      </div>
    );
  }

  if (errorMsg || !booking) {
    return (
      <div className="min-h-screen bg-transparent text-black dark:text-white flex items-center justify-center p-4 font-mono text-xs">
        <div className="border border-neutral-300 dark:border-neutral-800 p-8 max-w-md w-full text-center space-y-3 bg-white/95 dark:bg-black/95 backdrop-blur-md">
          <h2 className="text-sm font-bold uppercase">Appointment Not Found</h2>
          <p className="text-neutral-500">
            The booking receipt may have expired or is invalid.
          </p>
          <Link
            href="/"
            className="inline-block px-4 py-2 border border-black dark:border-white uppercase text-[11px] font-bold"
          >
            Back Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent text-black dark:text-white flex flex-col justify-between selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black font-sans transition-colors duration-200">
      {/* Header */}
      <header className="h-16 border-b border-neutral-200 dark:border-neutral-800 px-6 sm:px-12 flex items-center justify-between sticky top-0 z-30 bg-white/80 dark:bg-black/80 backdrop-blur-md">
        <Link
          href={`/book/${booking.host.username}`}
          className="text-xs font-mono uppercase tracking-wider text-neutral-500 hover:text-black dark:hover:text-white transition-colors"
        >
          ← {booking.host.fullName}
        </Link>
        <ThemeToggle />
      </header>

      {/* Main Container */}
      <div className="max-w-xl w-full mx-auto my-8 border border-neutral-300 dark:border-neutral-800 p-6 sm:p-10 bg-white/95 dark:bg-black/95 backdrop-blur-md font-mono text-xs space-y-6">
        {/* Status Banner */}
        <div className="border-b border-neutral-200 dark:border-neutral-800 pb-6 text-center space-y-2">
          {booking.status === "CONFIRMED" ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-black text-white dark:bg-white dark:text-black text-[10px] font-bold uppercase tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Appointment Confirmed</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 text-[10px] font-bold uppercase tracking-wider">
              <XCircle className="w-3.5 h-3.5" />
              <span>Appointment Cancelled</span>
            </div>
          )}

          <h1 className="text-lg font-bold uppercase tracking-tight font-sans">
            {booking.appointmentType.title}
          </h1>

          <p className="text-neutral-500 text-xs font-mono">
            {booking.host.fullName}
            {booking.practitioner ? ` • Practitioner: ${booking.practitioner.name}` : ""}
          </p>

          {/* 1-Click Reminder Confirmation Notice */}
          {confirmedMessage && (
            <div className="p-3 border border-black dark:border-white bg-neutral-50 dark:bg-neutral-900 text-xs font-bold text-black dark:text-white mt-2">
              ✓ {confirmedMessage}
            </div>
          )}
        </div>

        {/* Details Grid */}
        <div className="space-y-4 border border-neutral-200 dark:border-neutral-800 p-4 bg-neutral-50/50 dark:bg-neutral-950/50">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                Patient / Client
              </span>
              <p className="font-bold">{booking.guestName}</p>
              <p className="text-[11px] text-neutral-500">{booking.guestEmail}</p>
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                Status
              </span>
              <p className="font-bold uppercase">
                {booking.patientType === "RETURNING" ? "Returning Patient" : "New Patient"}
              </p>
              {booking.confirmedByGuest && (
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">
                  ✓ Attendance Confirmed
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                Date & Time
              </span>
              <p className="font-bold">
                {new Date(booking.startTime).toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
              <p className="text-[11px] text-neutral-500">
                {new Date(booking.startTime).toLocaleTimeString(undefined, {
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                ({booking.guestTimeZone})
              </p>
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                Mode & Duration
              </span>
              <p className="font-bold">
                {booking.appointmentType.mode === "ONLINE" ? "Online Telehealth" : "In-Person Clinic"}
              </p>
              <p className="text-[11px] text-neutral-500">
                {booking.appointmentType.duration} mins session (+{booking.appointmentType.bufferTimeMinutes || 10}m buffer)
              </p>
            </div>
          </div>

          {booking.meetingLink && booking.status !== "CANCELLED" && (
            <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                Session Link / Location
              </span>
              <div className="flex items-center justify-between gap-3 mt-1">
                <span className="text-neutral-600 dark:text-neutral-300 truncate">
                  {booking.meetingLink}
                </span>
                {booking.appointmentType.mode === "ONLINE" && (
                  <a
                    href={booking.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1 bg-black text-white dark:bg-white dark:text-black uppercase text-[10px] font-bold tracking-wider shrink-0"
                  >
                    Join
                  </a>
                )}
              </div>
            </div>
          )}

          {booking.cancellationReason && (
            <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 text-red-500">
              <span className="text-[10px] uppercase tracking-wider block">
                Cancellation Reason
              </span>
              <p className="mt-0.5">{booking.cancellationReason}</p>
            </div>
          )}
        </div>

        {/* Privacy Note */}
        <div className="flex items-center gap-2 p-3 border border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-500 bg-white dark:bg-black">
          <ShieldCheck className="w-4 h-4 shrink-0 text-black dark:text-white" />
          <span>Your data is private. Medical details are never exposed on public pages.</span>
        </div>

        {/* Actions Bar */}
        {booking.status !== "CANCELLED" && (
          <div className="space-y-3">
            {/* 1-Click Confirm Attendance (Reminder Reduction) */}
            {!booking.confirmedByGuest && (
              <button
                type="button"
                disabled={confirmingAttendance}
                onClick={handleConfirmAttendance}
                className="w-full py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold uppercase text-xs tracking-wider border border-black dark:border-white text-center flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
              >
                {confirmingAttendance ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>1-Click Confirm Attendance</span>
              </button>
            )}

            <a
              href={getGoogleCalendarUrl()}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 border border-neutral-300 dark:border-neutral-700 hover:border-black dark:hover:border-white text-black dark:text-white font-bold uppercase text-xs tracking-wider text-center flex items-center justify-center gap-2 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Add to Google Calendar</span>
            </a>

            {/* Reschedule & Cancel Links */}
            <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <Link
                href={`/book/${booking.host.username}/${booking.appointmentType.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                className="hover:underline uppercase text-neutral-700 dark:text-neutral-300 flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reschedule Appointment</span>
              </Link>

              <button
                type="button"
                onClick={() => setIsCancelModalOpen(true)}
                className="text-red-500 hover:underline uppercase cursor-pointer"
              >
                Cancel Appointment
              </button>
            </div>
          </div>
        )}

        <div className="text-center pt-2 border-t border-neutral-200 dark:border-neutral-800">
          <Link
            href={`/book/${booking.host.username}`}
            className="hover:underline uppercase text-[11px] text-neutral-500"
          >
            ← Back to Practice Directory
          </Link>
        </div>
      </div>

      {/* Cancellation Modal */}
      {isCancelModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 p-6 max-w-md w-full space-y-4 font-mono text-xs">
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Cancel Appointment
            </h2>
            <p className="text-neutral-500 text-[11px]">
              Cancelling will release this slot immediately and notify the clinic and any waiting patients.
            </p>

            {cancelError && (
              <div className="p-2 border border-red-500 text-red-500 text-[10px]">
                {cancelError}
              </div>
            )}

            <form onSubmit={handleCancelBooking} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
                  Reason for Cancellation
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Schedule conflict, feeling better, illness..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(false)}
                  className="px-4 py-2 border border-neutral-300 dark:border-neutral-700 uppercase"
                >
                  Keep Appointment
                </button>
                <button
                  type="submit"
                  disabled={cancelling}
                  className="px-4 py-2 bg-red-600 text-white font-bold uppercase flex items-center gap-2"
                >
                  {cancelling && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{cancelling ? "Cancelling..." : "Confirm Cancellation"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <footer className="max-w-xl w-full mx-auto text-center py-6 text-[10px] font-mono text-neutral-400">
        <span>Schedula Health // Double-Booking Protected by Aiven PostgreSQL</span>
      </footer>
    </div>
  );
}
