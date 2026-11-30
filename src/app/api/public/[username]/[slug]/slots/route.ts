import { NextRequest, NextResponse } from "next/server";
import { AppointmentTypeService } from "@/services/appointment-type.service";
import { AvailabilityService } from "@/services/availability.service";

interface RouteParams {
  params: { username: string; slug: string };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { searchParams } = new URL(req.url);
    const dateStr = searchParams.get("date"); // YYYY-MM-DD
    const guestTimeZone = searchParams.get("timezone") || undefined;

    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return NextResponse.json(
        { error: "Valid date query parameter (YYYY-MM-DD) is required" },
        { status: 400 }
      );
    }

    const item = await AppointmentTypeService.getByUsernameAndSlug(
      params.username,
      params.slug
    );

    if (!item) {
      return NextResponse.json(
        { error: "Appointment type not found" },
        { status: 404 }
      );
    }

    const slots = await AvailabilityService.getAvailableSlots({
      hostId: item.host.id,
      duration: item.appointmentType.duration,
      dateStr,
      guestTimeZone: guestTimeZone || item.host.timeZone,
    });

    return NextResponse.json({
      success: true,
      data: {
        date: dateStr,
        hostTimeZone: item.host.timeZone,
        guestTimeZone: guestTimeZone || item.host.timeZone,
        duration: item.appointmentType.duration,
        slots,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to calculate slots" },
      { status: 500 }
    );
  }
}
