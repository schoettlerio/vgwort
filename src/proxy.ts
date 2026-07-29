import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";

/**
 * Redirects anonymous visitors away from the dashboard.
 *
 * This is a convenience layer only. Every route handler and page performs its
 * own authorisation via requireUser()/requireSiteAccess(), because a matcher
 * change here must never be able to expose data.
 */
export default auth((req) => {
  const isLoggedIn = Boolean(req.auth);
  const isDashboard = req.nextUrl.pathname.startsWith("/dashboard");

  if (isDashboard && !isLoggedIn) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*"],
};
