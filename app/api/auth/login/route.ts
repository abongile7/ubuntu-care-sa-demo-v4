import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createUserSession, verifyPassword } from "@/lib/auth";
import { LoginThrottle, sessionDigest } from "@/lib/security";

const throttle = new LoginThrottle();
// A syntactically valid bcrypt hash at the same work factor as seeded accounts.
const DUMMY_HASH = "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";
const invalid = () => NextResponse.json({ ok: false, message: "Invalid login credentials." }, { status: 401 });

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ ok: false, message: "JSON required." }, { status: 415 });
  }
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 4096) return NextResponse.json({ ok: false, message: "Request too large." }, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }
  const { email: rawEmail, password } = body as Record<string, unknown>;
  if (typeof rawEmail !== "string" || typeof password !== "string" ||
      rawEmail.length > 254 || Buffer.byteLength(password, "utf8") > 72 ||
      !rawEmail.trim() || !password) {
    return NextResponse.json({ ok: false, message: "Valid email and password are required." }, { status: 400 });
  }
  const email = rawEmail.trim().toLowerCase();
  const key = sessionDigest(email);
  if (!throttle.attempt(key)) {
    return NextResponse.json({ ok: false, message: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": "900" } });
  }
  const user = await prisma.user.findUnique({ where: { email } });
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) return invalid();
  await createUserSession({
    id: user.id, name: user.name, email: user.email, role: user.role,
    unit: user.unit, organization: user.organization
  });
  throttle.clear(key);
  return NextResponse.json({ ok: true });
}
