import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/services/auth.service";
import { registerSchema } from "@/lib/validations";
import { getSessionCookieOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = registerSchema.parse(body);

    const { sessionToken, user } = await AuthService.register(validated);

    const cookieOpts = getSessionCookieOptions();
    const response = NextResponse.json(
      { success: true, user },
      { status: 201 }
    );

    response.cookies.set(cookieOpts.name, sessionToken, cookieOpts);
    return response;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Registration failed" },
      { status: 400 }
    );
  }
}
