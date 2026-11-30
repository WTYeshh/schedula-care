import { getSession } from "@/lib/auth";
import { BookingService } from "@/services/booking.service";
import { AppointmentTypeService } from "@/services/appointment-type.service";
import Link from "next/link";
import {
  Calendar,
  Clock,
  Plus,
  ArrowRight,
  ExternalLink,
  Users,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Activity,
  UserCheck,
} from "lucide-react";

export default async function DashboardOverviewPage() {
  const session = await getSession();
  if (!session) return null;

  const [stats, appointmentTypes] = await Promise.all([
    BookingService.getHostDashboardStats(session.userId),
    AppointmentTypeService.listByUserId(session.userId),
  ]);

  const { metrics, dailySchedule, timeBlocks, practitioners, recentBookings } = stats;

  return (
    <div className="space-y-8 font-mono text-xs">
      {/* Overview Top Banner */}
      <div className="border border-neutral-300 dark:border-neutral-800 p-6 md:p-8 bg-neutral-50 dark:bg-neutral-950 font-sans">
        <div className="max-w-3xl space-y-3">
          <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 block">
            // Health & Wellness Practice Operations
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold uppercase tracking-tight">
            Clinic & Practice Dashboard
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400 text-xs md:text-sm leading-relaxed">
            Manage multi-practitioner schedules, emergency time blocks, and automated 24h & 1h reminder workflows to drive no-shows to zero.
          </p>
          <div className="flex flex-wrap gap-3 pt-2 font-mono text-xs">
            <Link
              href="/dashboard/appointment-types"
              className="inline-flex items-center gap-2 px-4 py-2 bg-black text-white dark:bg-white dark:text-black font-semibold uppercase tracking-wider border border-black dark:border-white hover:opacity-90 transition-opacity"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Practice Service</span>
            </Link>
            <Link
              href="/dashboard/availability"
              className="inline-flex items-center gap-2 px-4 py-2 bg-transparent text-black dark:text-white font-semibold uppercase tracking-wider border border-neutral-300 dark:border-neutral-700 hover:border-black dark:hover:border-white transition-colors"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Block Time / Breaks</span>
            </Link>
            <Link
              href={`/book/${session.username}`}
              target="_blank"
              className="inline-flex items-center gap-2 px-4 py-2 bg-transparent text-black dark:text-white font-semibold uppercase tracking-wider border border-neutral-300 dark:border-neutral-700 hover:border-black dark:hover:border-white transition-colors"
            >
              <span>Public Practice Link</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Metric Cards (Zero Shadows, Clean Borders) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Appointments */}
        <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-white dark:bg-black">
          <p className="text-[10px] uppercase tracking-widest text-neutral-500">
            Total Consults
          </p>
          <p className="text-3xl font-extrabold mt-2 text-black dark:text-white">
            {metrics.total}
          </p>
          <p className="text-[10px] text-neutral-400 mt-1">Across all practitioners</p>
        </div>

        {/* Upcoming */}
        <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-white dark:bg-black">
          <p className="text-[10px] uppercase tracking-widest text-neutral-500">
            Upcoming Sessions
          </p>
          <p className="text-3xl font-extrabold mt-2 text-black dark:text-white">
            {metrics.upcoming}
          </p>
          <p className="text-[10px] text-neutral-400 mt-1">
            {metrics.confirmedCount} confirmed by patient
          </p>
        </div>

        {/* No-Show Rate Stat */}
        <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-white dark:bg-black">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-widest text-neutral-500">
              No-Show Rate
            </p>
            <Activity className="w-3.5 h-3.5 text-neutral-400" />
          </div>
          <p className="text-3xl font-extrabold mt-2 text-black dark:text-white">
            {metrics.noShowRatePercent}%
          </p>
          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-bold">
            Automated Kafka reminders active
          </p>
        </div>

        {/* Completed */}
        <div className="border border-neutral-300 dark:border-neutral-800 p-5 bg-white dark:bg-black">
          <p className="text-[10px] uppercase tracking-widest text-neutral-500">
            Completed Visits
          </p>
          <p className="text-3xl font-extrabold mt-2 text-black dark:text-white">
            {metrics.completed}
          </p>
          <p className="text-[10px] text-neutral-400 mt-1">{metrics.cancelled} cancellations</p>
        </div>
      </div>

      {/* Daily Schedule View (Today's Agenda) */}
      <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-white dark:bg-black">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-neutral-200 dark:border-neutral-800 gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-black dark:text-white font-sans">
              Daily Schedule View (Today)
            </h2>
            <p className="text-[11px] text-neutral-500">
              Real-time daily patient sessions and scheduled time blocks
            </p>
          </div>
          <span className="text-[10px] font-bold uppercase border border-neutral-300 dark:border-neutral-700 px-2 py-1">
            {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
          </span>
        </div>

        {dailySchedule.length === 0 && timeBlocks.length === 0 ? (
          <div className="text-center py-10 px-4 border border-dashed border-neutral-200 dark:border-neutral-800 text-neutral-500">
            <Calendar className="w-6 h-6 text-neutral-400 mx-auto mb-2" />
            <p className="font-bold">No sessions scheduled for today</p>
            <p className="text-[11px] text-neutral-400 mt-1">
              Future appointments are listed in the Bookings section.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Scheduled Patient Visits */}
            {dailySchedule.map((booking) => {
              const start = new Date(booking.startTime).toLocaleTimeString(undefined, {
                hour: "2-digit",
                minute: "2-digit",
              });
              const end = new Date(booking.endTime).toLocaleTimeString(undefined, {
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <div
                  key={booking.id}
                  className="p-3 border border-neutral-200 dark:border-neutral-800 hover:border-black dark:hover:border-white transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-neutral-50/50 dark:bg-neutral-950/50"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-bold shrink-0 text-black dark:text-white">
                      {start} - {end}
                    </span>
                    <span className="text-neutral-400 hidden sm:inline">|</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-black dark:text-white">
                          {booking.guestName}
                        </span>
                        <span className="text-[9px] uppercase px-1.5 py-0.2 border border-neutral-300 dark:border-neutral-700">
                          {booking.patientType === "RETURNING" ? "Returning" : "New Patient"}
                        </span>
                        {booking.confirmedByGuest && (
                          <span className="text-[9px] uppercase px-1.5 py-0.2 border border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold">
                            ✓ Confirmed
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-neutral-500 mt-0.5">
                        {booking.appointmentType.title} • {booking.practitioner ? `Practitioner: ${booking.practitioner.name}` : "General Practice"}
                        {booking.visitReason ? ` • Reason: ${booking.visitReason}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 border border-neutral-300 dark:border-neutral-700">
                      {booking.appointmentType.mode === "ONLINE" ? "Telehealth" : "In-Person"}
                    </span>
                    <Link
                      href={`/book/confirmation/${booking.id}`}
                      className="px-2.5 py-1 bg-black text-white dark:bg-white dark:text-black uppercase text-[10px] font-bold"
                    >
                      Receipt
                    </Link>
                  </div>
                </div>
              );
            })}

            {/* Blocked Times (Breaks, Leave, Emergencies) */}
            {timeBlocks.map((block) => {
              const start = new Date(block.startTime).toLocaleTimeString(undefined, {
                hour: "2-digit",
                minute: "2-digit",
              });
              const end = new Date(block.endTime).toLocaleTimeString(undefined, {
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <div
                  key={block.id}
                  className="p-3 border border-dashed border-amber-400/80 dark:border-amber-500/80 bg-amber-50/20 dark:bg-amber-950/20 flex items-center justify-between gap-3 text-amber-800 dark:text-amber-200"
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-bold">{start} - {end}</span>
                    <span>//</span>
                    <span className="font-bold uppercase tracking-wider">{block.title}</span>
                    <span className="text-[10px] uppercase border border-amber-400 px-1.5 py-0.2">
                      {block.type}
                    </span>
                    {block.practitioner && (
                      <span className="text-[10px] text-neutral-500">
                        ({block.practitioner.name})
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] uppercase text-neutral-500">
                    Slot Blocked
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Practitioners & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Practice Practitioners */}
        <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-white dark:bg-black">
          <div className="flex items-center justify-between mb-4 border-b border-neutral-200 dark:border-neutral-800 pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-black dark:text-white font-sans">
              Practitioners ({practitioners.length})
            </h3>
            <Link
              href="/dashboard/availability"
              className="text-xs uppercase hover:underline flex items-center gap-1"
            >
              <span>Schedules</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-3">
            {practitioners.length === 0 ? (
              <p className="text-neutral-500 text-[11px] py-4 text-center">
                Solo provider practice. Add team practitioners under Availability.
              </p>
            ) : (
              practitioners.map((p) => (
                <div
                  key={p.id}
                  className="p-3 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between"
                >
                  <div>
                    <h4 className="font-bold text-black dark:text-white">{p.name}</h4>
                    <p className="text-[10px] text-neutral-500">{p.title}</p>
                  </div>
                  <span className="text-[9px] uppercase px-1.5 py-0.5 border border-neutral-300 dark:border-neutral-700">
                    {p.schedules?.filter((s) => s.isEnabled).length || 0} days active
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Booking Activity */}
        <div className="lg:col-span-2 border border-neutral-300 dark:border-neutral-800 p-6 bg-white dark:bg-black">
          <div className="flex items-center justify-between mb-5 border-b border-neutral-200 dark:border-neutral-800 pb-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-black dark:text-white font-sans">
                Recent Patient Bookings
              </h3>
              <p className="text-[11px] text-neutral-500">
                Latest visits and intake submissions
              </p>
            </div>
            <Link
              href="/dashboard/bookings"
              className="text-xs uppercase tracking-wider hover:underline flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {recentBookings.length === 0 ? (
            <div className="text-center py-8 text-neutral-500">No bookings yet.</div>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {recentBookings.map((b) => (
                <div key={b.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-black dark:text-white truncate">
                        {b.guestName}
                      </span>
                      <span className="text-[9px] uppercase px-1.5 py-0.5 border border-neutral-300 dark:border-neutral-700">
                        {b.status}
                      </span>
                      {b.confirmedByGuest && (
                        <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold">
                          ✓ Confirmed
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-neutral-500 truncate mt-0.5">
                      {b.appointmentType.title} • {b.guestEmail}
                      {b.guestPhone ? ` • ${b.guestPhone}` : ""}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-bold text-black dark:text-white">
                      {new Date(b.startTime).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                    <p className="text-[10px] text-neutral-500">
                      {new Date(b.startTime).toLocaleTimeString(undefined, {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
