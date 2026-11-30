import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { AppointmentTypeService } from "@/services/appointment-type.service";
import { appointmentTypeSchema } from "@/lib/validations";

interface RouteParams {
  params: { id: string };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const item = await AppointmentTypeService.getById(params.id, session.userId);
  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: item });
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const partialSchema = appointmentTypeSchema.partial();
    const validated = partialSchema.parse(body);

    const updated = await AppointmentTypeService.update(
      params.id,
      session.userId,
      validated
    );

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update appointment type" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await AppointmentTypeService.delete(params.id, session.userId);
    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to delete appointment type" },
      { status: 400 }
    );
  }
}
