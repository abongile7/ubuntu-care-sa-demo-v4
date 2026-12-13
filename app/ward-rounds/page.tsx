import {redirect} from "next/navigation";
import {getAuthSession} from "@/lib/auth";
import {WardRounds} from "@/components/ward-rounds";
import "../journey/journey.css";
export default async function WardRoundsPage(){
 const session=await getAuthSession();if(!session)redirect("/login");
 if(!["admin","doctor","nurse"].includes(session.user.role))redirect("/journey");
 return <WardRounds/>;
}
