import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { UserService } from "@/services/user.service";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  const profile = await UserService.getProfileByUserId(session.userId);
  return NextResponse.json({
    authenticated: true,
    user: session,
    profile,
  });
}
