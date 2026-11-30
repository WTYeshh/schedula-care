import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { BookingService } from "@/services/booking.service";

interface RouteParams {
  params: { id: string };
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { reason } = body;

    const cancelled = await BookingService.cancelBooking({
      bookingId: params.id,
      cancelledBy: "HOST",
      cancellationReason: reason || "Cancelled by host",
      hostId: session.userId,
    });

    return NextResponse.json({ success: true, booking: cancelled });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to cancel booking" },
      { status: 400 }
    );
  }
}
