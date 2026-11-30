import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { AvailabilityService } from "@/services/availability.service";

interface RouteParams {
  params: { id: string };
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await AvailabilityService.removeUnavailableDate(session.userId, params.id);
    return NextResponse.json({ success: true, message: "Date removed" });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to remove date" },
      { status: 400 }
    );
  }
}
