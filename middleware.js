
import { NextResponse } from "next/server";

export function middleware(request) {
  const session = request.cookies.get("dazzle.sid")?.value;

  const { pathname } = request.nextUrl;

  // Already logged in: block login and register pages
  if (
    session &&
    (
      pathname === "/auth/login" ||
      pathname.startsWith("/auth/login/") ||
      pathname === "/auth/register" ||
      pathname.startsWith("/auth/register/")
    )
  ) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/auth/login/:path*",
    "/auth/register/:path*",
  ],
};
