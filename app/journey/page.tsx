import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { CareJourney } from "@/components/care-journey";
import "./journey.css";

export default async function JourneyPage() {
  const session = await getAuthSession();
  if (!session) redirect("/login");
  const showEmergency = ["admin", "doctor", "nurse", "paramedic"].includes(session.user.role);
  return <>
    {showEmergency && <div className="cj-app" style={{ minHeight: 0 }}>
      <div className="cj-simulation"><strong>NEW TRAINING WORKSPACE</strong><a href="/emergency-intake">Emergency intake · ambulance pre-alert, unknown patient &amp; cross-hospital summary</a></div>
    </div>}
    {["admin","doctor","nurse"].includes(session.user.role) && <div className="cj-app" style={{minHeight:0}}><div className="cj-simulation"><strong>WARD ROUNDS</strong><a href="/ward-rounds">Daily patient assignments and nursing observations</a></div></div>}
    {["patient","admin","doctor","nurse"].includes(session.user.role)&&<div className="cj-app" style={{minHeight:0}}><div className="cj-simulation"><strong>FAMILY PRACTICE</strong><a href="/practice">GP appointments and family booking permissions</a></div></div>}
    <CareJourney initialSession={session.user} />
  </>;
}
