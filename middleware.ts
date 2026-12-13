import { NextRequest, NextResponse } from "next/server";
import { mutationOriginAllowed, sandboxEnabled } from "@/lib/request-policy";

export function middleware(request: NextRequest) {
  if (!sandboxEnabled(process.env.UBUNTUCARE_MODE)) {
    return new NextResponse("Live clinical use is not enabled. Use the fictional sandbox only.", {
      status: 503, headers: { "Cache-Control": "no-store" }
    });
  }
  if (!mutationOriginAllowed(request.method, request.headers.get("origin"),
    request.headers.get("sec-fetch-site"), request.headers.get("host"),
    process.env.UBUNTUCARE_PUBLIC_ORIGIN)) {
    return NextResponse.json({ ok: false, message: "Cross-origin request rejected." },
      { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
  return response;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
