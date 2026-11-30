import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { AvailabilityService } from "@/services/availability.service";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const schedule = await AvailabilityService.getHostSchedule(session.userId);
  return NextResponse.json({ success: true, data: schedule });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { rules } = body;

    if (!Array.isArray(rules)) {
      return NextResponse.json(
        { error: "Rules array is required" },
        { status: 400 }
      );
    }

    const updated = await AvailabilityService.updateSchedule(session.userId, rules);
    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update availability" },
      { status: 400 }
    );
  }
}
