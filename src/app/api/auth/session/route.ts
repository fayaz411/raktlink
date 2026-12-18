import { NextRequest, NextResponse } from "next/server";
import {
  createSignedSessionCookie,
  SESSION_COOKIE_NAME,
  verifySignedSessionCookie,
} from "@/lib/session";

export async function GET(request: NextRequest) {
  const raw = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySignedSessionCookie(raw);
  if (!session) {
    return NextResponse.json({ authenticated: false, sessionToken: null, role: null });
  }
  return NextResponse.json({
    authenticated: true,
    sessionToken: session.token,
    role: session.role,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      sessionToken?: string;
      role?: "donor" | "hospital" | "blood_bank" | "admin";
    };
    if (!body.sessionToken || !body.role) {
      return NextResponse.json(
        { error: "Missing sessionToken or role." },
        { status: 400 }
      );
    }

    const exp = Date.now() + 1000 * 60 * 60 * 24 * 7;
    const cookieVal = await createSignedSessionCookie({
      token: body.sessionToken,
      role: body.role,
      exp,
    });

    const response = NextResponse.json({ ok: true, role: body.role });
    response.cookies.set(SESSION_COOKIE_NAME, cookieVal, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
