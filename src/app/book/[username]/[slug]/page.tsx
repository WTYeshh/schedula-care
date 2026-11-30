"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ThemeToggle from "@/components/theme/ThemeToggle";
import {
  Clock,
  Video,
  MapPin,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Check,
  ShieldCheck,
  DollarSign,
  User,
  Phone,
  FileText,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface Props {
  params: { username: string; slug: string };
}

interface Slot {
  startTime: string;
  endTime: string;
  displayTimeHost: string;
  displayTimeGuest: string;
  available: boolean;
}

export default function HealthBookingFlowPage({ params }: Props) {
  const router = useRouter();
  const { username, slug } = params;

  // Practice & Appointment Data
  const [hostData, setHostData] = useState<any>(null);
  const [appointment, setAppointment] = useState<any>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Calendar & Slot selection state
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [guestTz, setGuestTz] = useState<string>("UTC");

  // Booking step: "slot" -> "intake"
  const [step, setStep] = useState<"slot" | "intake">("slot");

  // Health Intake Form State
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [visitReason, setVisitReason] = useState("");
  const [patientType, setPatientType] = useState<"NEW" | "RETURNING">("NEW");
  const [guestNotes, setGuestNotes] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");

  // Month navigation for mini calendar
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date());

  // 1. Initial Load: Fetch Service & Clinic Details
  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoadingInitial(true);
        const res = await fetch(`/api/public/${username}/${slug}`);
        const json = await res.json();
        if (json.success && json.data) {
          setHostData(json.data.host);
          setAppointment(json.data.appointmentType);

          const browserTz =
            Intl.DateTimeFormat().resolvedOptions().timeZone || json.data.host.timeZone;
          setGuestTz(browserTz);

          // Default selected date to tomorrow
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          const yyyy = tomorrow.getFullYear();
          const mm = String(tomorrow.getMonth() + 1).padStart(2, "0");
          const dd = String(tomorrow.getDate()).padStart(2, "0");
          setSelectedDate(`${yyyy}-${mm}-${dd}`);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingInitial(false);
      }
    };

    fetchDetails();
  }, [username, slug]);

  // 2. Fetch available slots when selectedDate or guestTz changes
  useEffect(() => {
    if (!selectedDate || !hostData) return;

    const fetchSlots = async () => {
      try {
        setLoadingSlots(true);
        setSelectedSlot(null);
        const res = await fetch(
          `/api/public/${username}/${slug}/slots?date=${selectedDate}&timezone=${encodeURIComponent(
            guestTz
          )}`
        );
        const json = await res.json();
        if (json.success && json.data) {
          setSlots(json.data.slots);
        } else {
          setSlots([]);
        }
      } catch (e) {
        console.error(e);
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    };

    fetchSlots();
  }, [selectedDate, guestTz, username, slug, hostData]);

  // Handle Form Submission
  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot || !appointment) return;

    if (!privacyConsent) {
      setBookingError("Please accept the privacy consent terms before continuing.");
      return;
    }

    try {
      setSubmitting(true);
      setBookingError("");

      const res = await fetch("/api/public/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentTypeId: appointment.id,
          guestName: guestName.trim(),
          guestEmail: guestEmail.trim().toLowerCase(),
          guestPhone: guestPhone.trim(),
          visitReason: visitReason.trim(),
          patientType,
          privacyConsent: true,
          guestNotes: guestNotes.trim() || undefined,
          guestTimeZone: guestTz,
          startTime: selectedSlot.startTime,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to secure appointment slot.");
      }

      router.push(`/book/confirmation/${data.booking.id}`);
    } catch (err: any) {
      setBookingError(err.message || "An unexpected error occurred during booking.");
    } finally {
      setSubmitting(false);
    }
  };

  // Mini Calendar Helpers
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prevMonth = () => setCalendarMonth(new Date(year, month - 1, 1));
  const nextMonth = () => setCalendarMonth(new Date(year, month + 1, 1));

  if (loadingInitial) {
    return (
      <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white flex items-center justify-center p-4 font-mono text-xs">
        <div className="flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-black dark:text-white" />
          <span>Loading practice schedule...</span>
        </div>
      </div>
    );
  }

  if (!hostData || !appointment) {
    return (
      <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white flex items-center justify-center p-4 font-mono text-xs">
        <div className="border border-neutral-300 dark:border-neutral-800 p-8 max-w-md w-full text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-neutral-400 mx-auto" />
          <h2 className="text-sm font-bold uppercase tracking-wider">Service Not Found</h2>
          <p className="text-neutral-500 text-xs">
            This appointment type is currently unavailable or inactive.
          </p>
          <Link
            href={`/book/${username}`}
            className="inline-block px-4 py-2 border border-black dark:border-white uppercase text-xs font-bold"
          >
            View Practice Directory
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent text-black dark:text-white flex flex-col justify-between selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black font-sans transition-colors duration-200">
      {/* Header */}
      <header className="h-16 border-b border-neutral-200 dark:border-neutral-800 px-6 sm:px-12 flex items-center justify-between sticky top-0 z-30 bg-white/90 dark:bg-black/90 backdrop-blur-sm">
        <Link
          href={`/book/${username}`}
          className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-neutral-500 hover:text-black dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Practice Overview</span>
        </Link>
        <ThemeToggle />
      </header>

      {/* Main Container */}
      <div className="max-w-5xl w-full mx-auto my-8 border border-neutral-300 dark:border-neutral-800 flex flex-col md:flex-row bg-white/95 dark:bg-black/95 backdrop-blur-md shadow-none">
        {/* Left Column: Service, Clinic Info & Privacy Notice */}
        <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-neutral-200 dark:border-neutral-800 p-6 md:p-8 flex flex-col justify-between font-mono text-xs bg-neutral-50/50 dark:bg-neutral-950/50">
          <div className="space-y-4">
            <div>
              <span className="text-[10px] uppercase tracking-widest text-neutral-400 block mb-1">
                {hostData.fullName}
              </span>
              <h1 className="text-base font-bold tracking-tight uppercase">
                {appointment.title}
              </h1>
            </div>

            {appointment.description && (
              <p className="text-neutral-600 dark:text-neutral-400 text-xs leading-relaxed font-sans">
                {appointment.description}
              </p>
            )}

            <div className="space-y-2 pt-4 border-t border-neutral-200 dark:border-neutral-800 text-[11px]">
              <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {appointment.duration} mins session (+{appointment.bufferTimeMinutes || 10}m buffer)
                </span>
              </div>

              <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                {appointment.mode === "ONLINE" ? (
                  <Video className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  {appointment.mode === "ONLINE" ? "Online Telehealth / Video" : "In-Person Clinic / Studio"}
                </span>
              </div>

              {appointment.price !== undefined && appointment.price !== null && (
                <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300 font-bold">
                  <DollarSign className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {appointment.price > 0 ? `$${appointment.price.toFixed(2)}` : "Free Consultation"}
                  </span>
                </div>
              )}
            </div>

            {/* Privacy Guarantee Badge */}
            <div className="p-3 border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-black mt-6 space-y-1">
              <div className="flex items-center gap-1.5 text-black dark:text-white font-bold text-[10px] uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Your data is private.</span>
              </div>
              <p className="text-[10px] text-neutral-500 font-sans leading-tight">
                No medical details are exposed publicly. Your contact info is strictly used for appointment confirmations and 24h / 1h automated reminders.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-neutral-200 dark:border-neutral-800 mt-6">
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
              Timezone
            </label>
            <select
              value={guestTz}
              onChange={(e) => setGuestTz(e.target.value)}
              className="w-full px-2 py-1.5 bg-transparent border border-neutral-300 dark:border-neutral-700 text-xs focus:border-black dark:focus:border-white focus:outline-none"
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

        {/* Right Column: Step 1 (Slots) or Step 2 (Health Intake Form) */}
        <div className="flex-1 p-6 md:p-8 flex flex-col justify-between font-mono text-xs">
          {step === "slot" ? (
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider mb-4">
                Select Date & Time Slot
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Mini Calendar Picker */}
                <div className="border border-neutral-200 dark:border-neutral-800 p-4 bg-neutral-50 dark:bg-neutral-950">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-bold text-xs uppercase">
                      {calendarMonth.toLocaleString(undefined, {
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={prevMonth}
                        aria-label="Previous month"
                        className="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={nextMonth}
                        aria-label="Next month"
                        className="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-neutral-400 mb-1">
                    <span>Su</span>
                    <span>Mo</span>
                    <span>Tu</span>
                    <span>We</span>
                    <span>Th</span>
                    <span>Fr</span>
                    <span>Sa</span>
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                      <div key={`empty-${i}`} className="h-7" />
                    ))}

                    {Array.from({ length: daysInMonth }).map((_, i) => {
                      const d = i + 1;
                      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                      const isSelected = selectedDate === dateStr;
                      const isPast =
                        new Date(dateStr) <
                        new Date(new Date().toISOString().split("T")[0]);

                      return (
                        <button
                          key={d}
                          disabled={isPast}
                          onClick={() => setSelectedDate(dateStr)}
                          className={`h-7 text-[11px] font-mono transition-colors flex items-center justify-center border cursor-pointer ${
                            isSelected
                              ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white font-bold"
                              : isPast
                              ? "text-neutral-300 dark:text-neutral-700 border-transparent cursor-not-allowed"
                              : "border-transparent hover:border-neutral-300 dark:hover:border-neutral-700"
                          }`}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Slots Column */}
                <div>
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-2">
                    Available Slots ({selectedDate})
                  </h3>

                  {loadingSlots ? (
                    <div className="flex items-center justify-center py-12 text-neutral-400 text-xs gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Loading slots...</span>
                    </div>
                  ) : slots.length === 0 ? (
                    <div className="text-center py-10 px-4 border border-dashed border-neutral-300 dark:border-neutral-800 text-neutral-500 text-[11px]">
                      No available slots on this date.
                    </div>
                  ) : (
                    <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
                      {slots.map((slot, idx) => {
                        const isChosen = selectedSlot?.startTime === slot.startTime;

                        return (
                          <button
                            key={idx}
                            onClick={() => setSelectedSlot(slot)}
                            className={`w-full py-2 px-3 text-left text-xs font-mono border transition-colors flex items-center justify-between cursor-pointer ${
                              isChosen
                                ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white font-bold"
                                : "border-neutral-300 dark:border-neutral-700 hover:border-black dark:hover:border-white"
                            }`}
                          >
                            <span>{slot.displayTimeGuest}</span>
                            {isChosen && <Check className="w-3.5 h-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Continue to Intake */}
              <div className="mt-8 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex justify-end">
                <button
                  type="button"
                  disabled={!selectedSlot}
                  onClick={() => setStep("intake")}
                  className="px-6 py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold uppercase tracking-wider text-xs border border-black dark:border-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Continue to Intake Form
                </button>
              </div>
            </div>
          ) : (
            /* Step 2: Health Intake Form */
            <div>
              <div className="flex items-center justify-between mb-4 border-b border-neutral-200 dark:border-neutral-800 pb-2">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider">
                    Patient / Client Intake Form
                  </h2>
                  <span className="text-[10px] text-neutral-500 block">
                    Slot: {selectedSlot?.displayTimeGuest} on {selectedDate} ({guestTz})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep("slot")}
                  className="text-xs uppercase text-neutral-500 hover:underline cursor-pointer"
                >
                  Change Slot
                </button>
              </div>

              {bookingError && (
                <div className="p-3 border border-red-500 text-red-500 text-[11px] mb-4">
                  {bookingError}
                </div>
              )}

              <form onSubmit={handleConfirmBooking} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alex Morgan"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="alex@example.com"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
                      Phone Number * (for reminders)
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+1 (555) 234-5678"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
                      Patient / Client Status *
                    </label>
                    <div className="grid grid-cols-2 gap-2 h-9">
                      <button
                        type="button"
                        onClick={() => setPatientType("NEW")}
                        className={`border text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                          patientType === "NEW"
                            ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                            : "border-neutral-300 dark:border-neutral-700 hover:border-black dark:hover:border-white"
                        }`}
                      >
                        New Patient
                      </button>
                      <button
                        type="button"
                        onClick={() => setPatientType("RETURNING")}
                        className={`border text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                          patientType === "RETURNING"
                            ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                            : "border-neutral-300 dark:border-neutral-700 hover:border-black dark:hover:border-white"
                        }`}
                      >
                        Returning
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
                    Reason for Visit / Primary Concern *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Annual health check, posture rehab, tension relief, routine follow-up"
                    value={visitReason}
                    onChange={(e) => setVisitReason(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-neutral-500">
                    Optional Notes or Accommodations
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Any specific requests, allergies, or context for the practitioner..."
                    value={guestNotes}
                    onChange={(e) => setGuestNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                  />
                </div>

                {/* Privacy Consent Checkbox */}
                <div className="pt-2">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={privacyConsent}
                      onChange={(e) => setPrivacyConsent(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded-none accent-black dark:accent-white cursor-pointer"
                    />
                    <span className="text-[11px] text-neutral-600 dark:text-neutral-400 font-sans leading-relaxed">
                      I consent to the collection and processing of my booking details in accordance with the clinic privacy policy. I understand automated reminders will be sent 24h and 1h prior to my appointment.
                    </span>
                  </label>
                </div>

                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep("slot")}
                    className="px-4 py-2 border border-neutral-300 dark:border-neutral-700 uppercase tracking-wider text-[11px] cursor-pointer"
                  >
                    Back
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold uppercase tracking-wider text-xs border border-black dark:border-white disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{submitting ? "Securing Slot..." : "Confirm & Book Appointment"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      <footer className="max-w-5xl w-full mx-auto text-center py-6 text-[10px] font-mono text-neutral-400">
        <span>Schedula Health // Powered by Aiven PostgreSQL & Valkey</span>
      </footer>
    </div>
  );
}
