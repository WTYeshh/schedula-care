import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/services/auth.service";
import { loginSchema } from "@/lib/validations";
import { getSessionCookieOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = loginSchema.parse(body);

    const { sessionToken, user } = await AuthService.login(validated);

    const cookieOpts = getSessionCookieOptions();
    const response = NextResponse.json(
      { success: true, user },
      { status: 200 }
    );

    response.cookies.set(cookieOpts.name, sessionToken, cookieOpts);
    return response;
  } catch (error: any) {
    let errorMessage = error.message || "Invalid credentials";
    if (errorMessage.includes("Environment variable not found: DATABASE_URL") || !process.env.DATABASE_URL) {
      errorMessage = "Server configuration error: DATABASE_URL is missing from environment variables. In Vercel, go to Project Settings > Environment Variables, add DATABASE_URL, and Redeploy.";
    }
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 401 }
    );
  }
}
