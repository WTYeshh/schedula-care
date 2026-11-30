import { NextRequest, NextResponse } from "next/server";
import { AppointmentTypeService } from "@/services/appointment-type.service";

interface RouteParams {
  params: { username: string; slug: string };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const data = await AppointmentTypeService.getByUsernameAndSlug(
      params.username,
      params.slug
    );

    if (!data) {
      return NextResponse.json(
        { error: "Appointment type not found or inactive" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load appointment" },
      { status: 500 }
    );
  }
}
