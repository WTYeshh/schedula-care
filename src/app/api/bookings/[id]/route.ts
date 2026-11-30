import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { BookingService } from "@/services/booking.service";

interface RouteParams {
  params: { id: string };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const booking = await BookingService.getBookingById(params.id);
  if (!booking || booking.hostId !== session.userId) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, booking });
}
