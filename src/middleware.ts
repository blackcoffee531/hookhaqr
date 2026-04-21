import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/master/login")) return NextResponse.next();

  const cookie = req.cookies.get("master_auth")?.value;
  const secret = process.env.MASTER_SECRET;

  if (!secret || cookie !== secret) {
    const login = req.nextUrl.clone();
    login.pathname = "/master/login";
    login.searchParams.set("from", pathname);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/master/:path*"],
};
