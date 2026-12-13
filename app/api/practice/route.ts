import {NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {requireAuthSession} from "@/lib/auth";
import {CareError,errorResponse,jsonObject,text,versionNumber} from "@/lib/care-access";
import {canBookFor,practiceActionAllowed} from "@/lib/practice-policy";
const respond=(body:unknown)=>NextResponse.json(body,{headers:{"Cache-Control":"private, no-store"}});
async function actor(){const {user}=await requireAuthSession();if(!["patient","doctor","nurse","admin"].includes(user.role))throw new CareError(403,"Practice access required.");return user;}
export async function GET(){
 try{
  const user=await actor();
  const isPatient=user.role==="patient";
  const grants=isPatient?await prisma.familyBookingGrant.findMany({where:{delegateId:user.id,active:true},select:{patientId:true,patient:{select:{name:true}}}}):[];
  const ownGrants=isPatient?await prisma.familyBookingGrant.findMany({where:{patientId:user.id,active:true},select:{delegateId:true,delegate:{select:{name:true}}}}):[];
  const practices=await prisma.practice.findMany({where:isPatient?{}:{memberships:{some:{userId:user.id}}},select:{id:true,name:true,memberships:{where:{user:{role:"doctor"}},select:{user:{select:{id:true,name:true}}}}}});
  const visits=await prisma.practiceVisit.findMany({where:isPatient?{patientId:{in:[user.id,...grants.map(g=>g.patientId)]}}:{practice:{memberships:{some:{userId:user.id}}},...(user.role==="doctor"?{doctorId:user.id}:{})},orderBy:{scheduledAt:"asc"},take:100,select:{id:true,practiceId:true,patientId:true,doctorId:true,scheduledAt:true,funding:true,status:true,version:true,patient:{select:{name:true}},doctor:{select:{name:true}},practice:{select:{name:true}}}});
  return respond({ok:true,role:user.role,self:{id:user.id,name:user.name},practices,grants,ownGrants,visits:visits.map(v=>isPatient&&v.patientId!==user.id?{...v,funding:null}:v)});
 }catch(e){return errorResponse(e);}
}
export async function POST(request:Request){
 try{
  const user=await actor();const raw=await request.text();if(raw.length>8192)throw new CareError(413,"Request too large.");
  const b=jsonObject(JSON.parse(raw));
  if(b.action==="grant"||b.action==="revoke"){
    if(user.role!=="patient")throw new CareError(403,"Only patients can manage family booking permission.");
    if(b.action==="grant"){
      const email=text(b.email,"Fictional family account email",254).toLowerCase();
      if(!email.endsWith("@ubuntucare.demo"))throw new CareError(400,"Use only fictional sandbox accounts.");
      const delegate=await prisma.user.findFirst({where:{email,role:"patient",id:{not:user.id}}});
      if(!delegate)throw new CareError(404,"Fictional patient account not found.");
      await prisma.familyBookingGrant.upsert({where:{patientId_delegateId:{patientId:user.id,delegateId:delegate.id}},create:{patientId:user.id,delegateId:delegate.id},update:{active:true}});
    }else{
      await prisma.familyBookingGrant.updateMany({where:{patientId:user.id,delegateId:text(b.delegateId,"Delegate",100)},data:{active:false}});
    }
    return respond({ok:true});
  }
  if(b.action==="book"){
    if(user.role!=="patient")throw new CareError(403,"Patient account required.");
    const patientId=text(b.patientId,"Patient",100),practiceId=text(b.practiceId,"Practice",100),doctorId=text(b.doctorId,"Doctor",100);
    const funding=text(b.funding,"Funding",30);if(!["CASH","MEDICAL_AID"].includes(funding))throw new CareError(400,"Choose cash or medical aid.");
    const date=text(b.scheduledAt,"Appointment",50);
    if(!/^\d{4}-\d{2}-\d{2}T\d{2}:(00|30):00\+02:00$/.test(date))throw new CareError(400,"Use a South African half-hour slot.");
    const scheduledAt=new Date(date);if(!Number.isFinite(+scheduledAt)||+scheduledAt<=Date.now()||+scheduledAt>Date.now()+90*86400000)throw new CareError(400,"Choose a future appointment within 90 days.");
    await prisma.$transaction(async tx=>{
      const grant=await tx.familyBookingGrant.findUnique({where:{patientId_delegateId:{patientId,delegateId:user.id}}});
      if(!canBookFor(user.id,patientId,!!grant?.active))throw new CareError(403,"No booking permission.");
      const doctor=await tx.practiceMembership.findFirst({where:{practiceId,userId:doctorId,user:{role:"doctor"}}});
      if(!doctor)throw new CareError(404,"Doctor not available at this practice.");
      await tx.practiceVisit.create({data:{practiceId,patientId,doctorId,bookedById:user.id,funding,scheduledAt,events:{create:{actorId:user.id,action:"BOOKED",version:0}}}});
    });
    return respond({ok:true});
  }
  const id=text(b.id,"Visit",100),version=versionNumber(b.version);
  await prisma.$transaction(async tx=>{
    const row=await tx.practiceVisit.findFirst({where:{id,practice:{memberships:{some:{userId:user.id}}}}});
    if(!row||!practiceActionAllowed(user.role,user.id,row.doctorId,row.status,String(b.action)))throw new CareError(403,"Visit action not permitted.");
    const data=b.action==="complete"?{status:"COMPLETED",clinicalNote:text(b.note,"Consultation note",2000)}:{status:"CHECKED_IN"};
    if((await tx.practiceVisit.updateMany({where:{id,version,status:row.status,practice:{memberships:{some:{userId:user.id}}}},data:{...data,version:{increment:1}}})).count!==1)throw new CareError(409,"Visit changed; refresh.");
    await tx.practiceEvent.create({data:{visitId:id,actorId:user.id,action:data.status,version:version+1}});
  });
  return respond({ok:true});
 }catch(e){if(e&&typeof e==="object"&&"code" in e&&e.code==="P2002")return NextResponse.json({ok:false,message:"This doctor slot is already booked."},{status:409});return errorResponse(e);}
}
