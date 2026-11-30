import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { AvailabilityService } from "@/services/availability.service";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { startDate, endDate, reason, isFullDay } = body;

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: "Start date and End date are required" },
        { status: 400 }
      );
    }

    const created = await AvailabilityService.addUnavailableDate(session.userId, {
      startDate,
      endDate,
      reason,
      isFullDay,
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to add unavailable date" },
      { status: 400 }
    );
  }
}
