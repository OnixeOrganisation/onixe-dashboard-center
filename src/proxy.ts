import { type NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "onixe_centre_session";

function isSafeRedirect(target: string | null): target is string {
  return Boolean(target?.startsWith("/dashboard") && !target.startsWith("//"));
}

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasSessionCookie = Boolean(req.cookies.get(SESSION_COOKIE_NAME)?.value);

  const isDashboardRoute = pathname.startsWith("/dashboard");
  const isAuthRoute = pathname.startsWith("/auth");

  if (isDashboardRoute && !hasSessionCookie) {
    const loginUrl = new URL("/auth/login", req.url);
    loginUrl.searchParams.set("redirect", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthRoute && hasSessionCookie) {
    const redirectParam = req.nextUrl.searchParams.get("redirect");
    const destination = isSafeRedirect(redirectParam) ? redirectParam : "/dashboard/academy";
    return NextResponse.redirect(new URL(destination, req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/auth/:path*"],
};
