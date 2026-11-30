import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { BookingService } from "@/services/booking.service";
import { BookingStatus } from "@prisma/client";

interface RouteParams {
  params: { id: string };
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { status, note } = body;

    if (!status || !Object.values(BookingStatus).includes(status)) {
      return NextResponse.json({ error: "Invalid booking status" }, { status: 400 });
    }

    const updated = await BookingService.updateStatus(
      params.id,
      session.userId,
      status,
      note
    );

    return NextResponse.json({ success: true, booking: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update booking status" },
      { status: 400 }
    );
  }
}
