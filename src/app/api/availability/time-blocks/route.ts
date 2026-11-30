import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { AvailabilityService } from "@/services/availability.service";
import { timeBlockSchema } from "@/lib/validations";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const blocks = await AvailabilityService.getTimeBlocks(session.userId);
  return NextResponse.json({ success: true, data: blocks });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = timeBlockSchema.parse(body);

    const block = await AvailabilityService.addTimeBlock(session.userId, validated);
    return NextResponse.json({ success: true, data: block }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create time block" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    await AvailabilityService.removeTimeBlock(session.userId, id);
    return NextResponse.json({ success: true, message: "Time block deleted" });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to delete time block" },
      { status: 400 }
    );
  }
}
