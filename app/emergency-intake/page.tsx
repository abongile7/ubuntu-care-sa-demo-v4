import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { EmergencySandbox } from "@/components/emergency-sandbox";
import "../journey/journey.css";
import "./sandbox.css";

export default async function EmergencyIntakePage() {
  const session = await getAuthSession();
  if (!session) redirect("/login");
  if (!["admin", "doctor", "nurse", "paramedic"].includes(session.user.role)) redirect("/journey");
  return <EmergencySandbox role={session.user.role} />;
}
