import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { UserService } from "@/services/user.service";
import { updateProfileSchema } from "@/lib/validations";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await UserService.getProfileByUserId(session.userId);
  return NextResponse.json({ success: true, profile });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = updateProfileSchema.parse(body);
    const updated = await UserService.updateProfile(session.userId, validated);
    return NextResponse.json({ success: true, profile: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update profile" },
      { status: 400 }
    );
  }
}
