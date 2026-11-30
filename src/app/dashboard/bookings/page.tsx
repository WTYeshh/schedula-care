"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  Search,
  ExternalLink,
  History,
  AlertTriangle,
} from "lucide-react";

interface BookingItem {
  id: string;
  guestName: string;
  guestEmail: string;
  guestNotes: string | null;
  guestTimeZone: string;
  startTime: string;
  endTime: string;
  status: "CONFIRMED" | "CANCELLED" | "COMPLETED" | "PENDING";
  meetingLink: string | null;
  cancellationReason: string | null;
  appointmentType: {
    title: string;
    duration: number;
    color: string;
  };
  history?: Array<{
    id: string;
    newStatus: string;
    changedBy: string;
    note: string | null;
    createdAt: string;
  }>;
}

export default function BookingsManagementPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null);

  // Cancellation modal state
  const [cancellingBooking, setCancellingBooking] = useState<BookingItem | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (searchQuery) params.set("search", searchQuery);

      const res = await fetch(`/api/bookings?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setBookings(data.bookings);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, searchQuery]);

  const handleUpdateStatus = async (
    bookingId: string,
    newStatus: "CONFIRMED" | "COMPLETED"
  ) => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchBookings();
        if (selectedBooking?.id === bookingId) {
          setSelectedBooking(null);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancellingBooking) return;
    setIsCancelling(true);

    try {
      const res = await fetch(`/api/bookings/${cancellingBooking.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason }),
      });

      if (res.ok) {
        setCancellingBooking(null);
        setCancelReason("");
        fetchBookings();
        if (selectedBooking?.id === cancellingBooking.id) {
          setSelectedBooking(null);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <h2 className="text-xl font-bold uppercase tracking-tight text-black dark:text-white">
          Bookings & Appointments
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Review upcoming meetings, search guests, and manage status transitions.
        </p>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border border-neutral-300 dark:border-neutral-800 p-3 bg-white dark:bg-black font-mono text-xs">
        {/* Filter Pills */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {["ALL", "CONFIRMED", "COMPLETED", "CANCELLED"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 uppercase font-bold text-[10px] tracking-wider transition-colors border ${
                statusFilter === status
                  ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                  : "text-neutral-500 hover:text-black dark:hover:text-white border-transparent"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-neutral-400" />
          <input
            type="text"
            placeholder="Search guest or title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
          />
        </div>
      </div>

      {/* Bookings Table */}
      <div className="border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-black overflow-hidden font-mono text-xs">
        {loading ? (
          <div className="text-center py-12 text-neutral-400">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-16 p-6">
            <Calendar className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
            <h3 className="font-bold uppercase text-xs">No bookings found</h3>
            <p className="text-[11px] text-neutral-500 mt-1">
              {searchQuery ? "Try adjusting your search query." : "No bookings matching filter."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-[10px] uppercase tracking-wider text-neutral-500 font-bold">
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Appointment</th>
                  <th className="px-4 py-3">Scheduled Time</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-[11px]">
                {bookings.map((b) => {
                  const startDate = new Date(b.startTime);

                  return (
                    <tr key={b.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-950 transition-colors">
                      {/* Guest info */}
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-black dark:text-white">
                          {b.guestName}
                        </div>
                        <div className="text-neutral-500 text-[10px]">
                          {b.guestEmail}
                        </div>
                      </td>

                      {/* Appointment */}
                      <td className="px-4 py-3.5">
                        <span className="font-bold uppercase">
                          {b.appointmentType.title}
                        </span>
                        <div className="text-[10px] text-neutral-500">
                          {b.appointmentType.duration}m
                        </div>
                      </td>

                      {/* Date & Time */}
                      <td className="px-4 py-3.5">
                        <div>
                          {startDate.toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </div>
                        <div className="text-neutral-500 text-[10px]">
                          {startDate.toLocaleTimeString(undefined, {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          ({b.guestTimeZone})
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        <span className="inline-block px-2 py-0.5 border border-neutral-300 dark:border-neutral-700 text-[9px] uppercase font-bold tracking-wider">
                          {b.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right space-x-2">
                        <button
                          onClick={() => setSelectedBooking(b)}
                          className="hover:underline uppercase text-[10px] text-neutral-600 dark:text-neutral-300"
                        >
                          Details
                        </button>

                        {b.status === "CONFIRMED" && (
                          <>
                            <button
                              onClick={() => handleUpdateStatus(b.id, "COMPLETED")}
                              className="hover:underline uppercase text-[10px] font-bold"
                            >
                              Complete
                            </button>
                            <button
                              onClick={() => setCancellingBooking(b)}
                              className="hover:underline uppercase text-[10px] text-red-500"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-black text-black dark:text-white border border-neutral-300 dark:border-neutral-800 max-w-lg w-full overflow-hidden font-mono text-xs">
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h3 className="font-bold uppercase tracking-wider text-xs">
                Booking Details
              </h3>
              <button
                onClick={() => setSelectedBooking(null)}
                className="text-neutral-400 hover:text-black dark:hover:text-white"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <span className="text-[10px] text-neutral-500 uppercase tracking-wider block">
                  Appointment
                </span>
                <p className="font-bold text-sm uppercase">
                  {selectedBooking.appointmentType.title} ({selectedBooking.appointmentType.duration}m)
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] text-neutral-500 uppercase tracking-wider block">
                    Guest
                  </span>
                  <p className="font-bold">{selectedBooking.guestName}</p>
                  <p className="text-neutral-500 text-[11px]">{selectedBooking.guestEmail}</p>
                </div>
                <div>
                  <span className="text-[10px] text-neutral-500 uppercase tracking-wider block">
                    Timezone
                  </span>
                  <p className="font-bold">{selectedBooking.guestTimeZone}</p>
                </div>
              </div>

              <div>
                <span className="text-[10px] text-neutral-500 uppercase tracking-wider block">
                  Scheduled Time
                </span>
                <p className="font-bold">
                  {new Date(selectedBooking.startTime).toLocaleString(undefined, {
                    dateStyle: "full",
                    timeStyle: "short",
                  })}
                </p>
              </div>

              {selectedBooking.meetingLink && (
                <div>
                  <span className="text-[10px] text-neutral-500 uppercase tracking-wider block">
                    Meeting Link
                  </span>
                  <a
                    href={selectedBooking.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline flex items-center gap-1 font-bold mt-0.5 break-all"
                  >
                    <span>{selectedBooking.meetingLink}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>
              )}

              {selectedBooking.guestNotes && (
                <div>
                  <span className="text-[10px] text-neutral-500 uppercase tracking-wider block">
                    Guest Notes
                  </span>
                  <div className="p-3 border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 mt-1">
                    {selectedBooking.guestNotes}
                  </div>
                </div>
              )}

              {selectedBooking.cancellationReason && (
                <div>
                  <span className="text-[10px] text-red-500 uppercase tracking-wider block">
                    Cancellation Reason
                  </span>
                  <div className="p-3 border border-red-500 bg-neutral-50 dark:bg-neutral-950 text-red-500 mt-1">
                    {selectedBooking.cancellationReason}
                  </div>
                </div>
              )}

              {/* Audit History */}
              {selectedBooking.history && selectedBooking.history.length > 0 && (
                <div>
                  <span className="text-[10px] text-neutral-500 uppercase tracking-wider flex items-center gap-1 mb-2">
                    <History className="w-3 h-3" />
                    <span>Audit Trail</span>
                  </span>
                  <div className="space-y-1 pl-3 border-l border-neutral-300 dark:border-neutral-700 text-[10px]">
                    {selectedBooking.history.map((h) => (
                      <div key={h.id}>
                        <span className="font-bold uppercase">{h.newStatus}</span> by {h.changedBy}
                        {h.note && <p className="text-neutral-500">{h.note}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 flex justify-end">
              <button
                onClick={() => setSelectedBooking(null)}
                className="px-4 py-1.5 border border-neutral-300 dark:border-neutral-700 uppercase tracking-wider text-[10px] font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Reason Modal */}
      {cancellingBooking && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-black text-black dark:text-white border border-neutral-300 dark:border-neutral-800 max-w-md w-full overflow-hidden font-mono text-xs p-6 space-y-4">
            <h3 className="font-bold uppercase tracking-wider text-xs">
              Cancel Appointment with {cancellingBooking.guestName}
            </h3>

            <p className="text-neutral-500 text-[11px]">
              The appointment will be marked CANCELLED and an event will be published to Kafka topic `appointment-cancelled`.
            </p>

            <div>
              <label className="block text-[10px] font-bold uppercase mb-1">
                Reason for Cancellation
              </label>
              <textarea
                rows={3}
                placeholder="Reason..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancellingBooking(null)}
                className="px-4 py-2 border border-neutral-300 dark:border-neutral-700 uppercase text-[10px]"
              >
                Keep
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
                className="px-4 py-2 bg-black text-white dark:bg-white dark:text-black font-bold uppercase text-[10px] disabled:opacity-50"
              >
                {isCancelling ? "Cancelling..." : "Confirm Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
