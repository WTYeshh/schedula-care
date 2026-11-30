import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const practitioners = await prisma.practitioner.findMany({
    where: { userId: session.userId },
    include: { schedules: { orderBy: { dayOfWeek: "asc" } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ success: true, data: practitioners });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { name, title, email, phone, bio, schedules } = body;

    if (!name || !title) {
      return NextResponse.json(
        { error: "Name and title are required" },
        { status: 400 }
      );
    }

    const created = await prisma.practitioner.create({
      data: {
        userId: session.userId,
        name: name.trim(),
        title: title.trim(),
        email: email?.trim() || null,
        phone: phone?.trim() || null,
        bio: bio?.trim() || null,
        schedules: {
          create: (schedules || [1, 2, 3, 4, 5]).map((day: number) => ({
            dayOfWeek: day,
            startTime: "09:00",
            endTime: "17:00",
            isEnabled: true,
          })),
        },
      },
      include: { schedules: true },
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create practitioner" },
      { status: 400 }
    );
  }
}
