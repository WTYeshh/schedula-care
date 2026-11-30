import { NextRequest, NextResponse } from "next/server";
import { BookingService } from "@/services/booking.service";

interface RouteParams {
  params: { id: string };
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const body = await req.json();
    const { guestEmail, reason } = body;

    if (!guestEmail) {
      return NextResponse.json(
        { error: "Guest email is required to verify cancellation" },
        { status: 400 }
      );
    }

    const cancelled = await BookingService.cancelBooking({
      bookingId: params.id,
      cancelledBy: "GUEST",
      cancellationReason: reason || "Cancelled by guest",
      guestEmail,
    });

    return NextResponse.json({ success: true, booking: cancelled });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to cancel booking" },
      { status: 400 }
    );
  }
}
