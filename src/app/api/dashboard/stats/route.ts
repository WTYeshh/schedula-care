import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { BookingService } from "@/services/booking.service";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await BookingService.getHostDashboardStats(session.userId);
  return NextResponse.json({ success: true, data });
}
