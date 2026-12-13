import {redirect} from "next/navigation";
import {getAuthSession} from "@/lib/auth";
import {PracticeWorkspace} from "@/components/practice-workspace";
import "../journey/journey.css";
export default async function PracticePage(){const session=await getAuthSession();if(!session)redirect("/login");if(!["patient","doctor","nurse","admin"].includes(session.user.role))redirect("/journey");return <PracticeWorkspace/>;}
