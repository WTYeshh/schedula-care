import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { AppointmentTypeService } from "@/services/appointment-type.service";
import { appointmentTypeSchema } from "@/lib/validations";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const types = await AppointmentTypeService.listByUserId(session.userId);
  return NextResponse.json({ success: true, data: types });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = appointmentTypeSchema.parse(body);

    const created = await AppointmentTypeService.create({
      ...validated,
      userId: session.userId,
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create appointment type" },
      { status: 400 }
    );
  }
}
