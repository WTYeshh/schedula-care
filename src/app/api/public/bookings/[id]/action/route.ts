import { NextRequest, NextResponse } from "next/server";
import { BookingService } from "@/services/booking.service";

interface RouteParams {
  params: { id: string };
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action"); // "confirm" | "cancel"
    const body = await req.json().catch(() => ({}));

    if (action === "confirm") {
      const updated = await BookingService.confirmBookingByPatient(params.id);
      return NextResponse.json({
        success: true,
        message: "Appointment attendance confirmed successfully.",
        booking: {
          id: updated.id,
          status: updated.status,
          confirmedByGuest: updated.confirmedByGuest,
        },
      });
    }

    if (action === "cancel") {
      const reason = body.reason || "Cancelled by patient via one-click reminder link";
      const updated = await BookingService.cancelBooking({
        bookingId: params.id,
        cancelledBy: "GUEST",
        cancellationReason: reason,
      });

      return NextResponse.json({
        success: true,
        message: "Appointment cancelled successfully. Any waiting patients have been offered the slot.",
        booking: {
          id: updated.id,
          status: updated.status,
        },
      });
    }

    return NextResponse.json(
      { error: "Invalid action. Allowed actions: confirm, cancel" },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to process booking action" },
      { status: 400 }
    );
  }
}
