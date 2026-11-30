import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { BookingService } from "@/services/booking.service";
import { BookingStatus } from "@prisma/client";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const statusParam = searchParams.get("status") as BookingStatus | null;
  const search = searchParams.get("search") || undefined;
  const limit = Number(searchParams.get("limit")) || 50;
  const offset = Number(searchParams.get("offset")) || 0;

  const validStatus = statusParam && Object.values(BookingStatus).includes(statusParam)
    ? statusParam
    : undefined;

  const result = await BookingService.listHostBookings(session.userId, {
    status: validStatus,
    search,
    limit,
    offset,
  });

  return NextResponse.json({ success: true, ...result });
}
