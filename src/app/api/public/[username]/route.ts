import { NextRequest, NextResponse } from "next/server";
import { UserService } from "@/services/user.service";

interface RouteParams {
  params: { username: string };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const profile = await UserService.getProfileByUsername(params.username);
    if (!profile) {
      return NextResponse.json(
        { error: "Host not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: profile.userId || profile.id,
        fullName: profile.fullName,
        username: profile.username,
        bio: profile.bio,
        profileImage: profile.profileImage,
        timeZone: profile.timeZone,
        appointmentTypes: profile.user?.appointmentTypes || [],
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load host profile" },
      { status: 500 }
    );
  }
}
