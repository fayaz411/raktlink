import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifySignedSessionCookie,
} from "@/lib/session";
import { roleDashboardPath } from "@/lib/utils";

const PROTECTED_PREFIXES: Array<{
  prefix: string;
  role: "donor" | "hospital" | "blood_bank" | "admin";
}> = [
  { prefix: "/dashboard/donor", role: "donor" },
  { prefix: "/dashboard/hospital", role: "hospital" },
  { prefix: "/dashboard/blood-bank", role: "blood_bank" },
  { prefix: "/dashboard/admin", role: "admin" },
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/dashboard")) {
    return NextResponse.next();
  }

  const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySignedSessionCookie(rawCookie);

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/dashboard") {
    return NextResponse.redirect(
      new URL(roleDashboardPath(session.role), request.url)
    );
  }

  const match = PROTECTED_PREFIXES.find((item) =>
    pathname.startsWith(item.prefix)
  );
  if (match && match.role !== session.role) {
    return NextResponse.redirect(
      new URL(roleDashboardPath(session.role), request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
