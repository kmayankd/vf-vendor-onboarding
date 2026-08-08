import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Deliberately minimal (Architecture note in the plan): cookie-presence check
// only, no store access. Real role-based gating happens in the route-group
// layouts, which run in the same Node process as the in-memory store.
const INTERNAL_PREFIXES = ["/admin", "/procurement", "/finance", "/hr", "/legal"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (INTERNAL_PREFIXES.some((p) => pathname.startsWith(p))) {
    if (!request.cookies.has("vf_demo_user_id")) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  if (pathname.startsWith("/seller") && pathname !== "/seller/login") {
    if (!request.cookies.has("vf_seller_user_id")) {
      return NextResponse.redirect(new URL("/seller/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/procurement/:path*",
    "/finance/:path*",
    "/hr/:path*",
    "/legal/:path*",
    "/seller/:path*",
  ],
};
