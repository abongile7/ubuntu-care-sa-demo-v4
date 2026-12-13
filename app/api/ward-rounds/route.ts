import {NextResponse} from "next/server";
import {requireAuthSession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {audit,CareError,errorResponse,jsonObject,text,versionNumber} from "@/lib/care-access";
import {activeStatuses,canAssignRound,canReviewRound,roundDay} from "@/lib/ward-round-policy";
const response=(body:unknown)=>NextResponse.json(body,{headers:{"Cache-Control":"private, no-store"}});
async function context(){
  const {user}=await requireAuthSession();
  if(!["admin","doctor","nurse"].includes(user.role))throw new CareError(403,"Ward staff role required.");
  const memberships=await prisma.emergencyMembership.findMany({where:{userId:user.id},select:{facilityId:true}});
  return {user,facilityIds:memberships.map(m=>m.facilityId),day:roundDay()};
}
export async function GET(){
  try{
    const {user,facilityIds,day}=await context();
    const rows=await prisma.careEncounter.findMany({
      where:{facilityId:{in:facilityIds},status:{in:activeStatuses},...(user.role==="doctor"?{wardRounds:{some:{day,doctorId:user.id}}}:{})},
      orderBy:[{ward:"asc"},{bed:"asc"},{openedAt:"asc"}],take:100,
      select:{id:true,reference:true,facilityId:true,ward:true,bed:true,status:true,patient:{select:{fullName:true,facilityFileNumber:true}},wardRounds:{where:{day},select:{id:true,doctorId:true,status:true,version:true,reviewedAt:true,doctor:{select:{name:true}}}},encounterVitals:{orderBy:{recordedAt:"desc"},take:6,select:{recordedAt:true,recordedBy:true,systolic:true,diastolic:true,pulse:true,temperature:true,spo2:true,respiratoryRate:true,painScore:true,glucose:true,notes:true}}}
    });
    const doctors=user.role==="admin"?await prisma.user.findMany({where:{role:"doctor",emergencyMemberships:{some:{facilityId:{in:facilityIds}}}},select:{id:true,name:true,emergencyMemberships:{select:{facilityId:true}}},orderBy:{name:"asc"}}):[];
    return response({ok:true,day,role:user.role,rows:rows.map(row=>user.role==="admin"?{...row,encounterVitals:[]}:row),doctors});
  }catch(error){return errorResponse(error);}
}
export async function POST(request:Request){
  try{
    const {user,facilityIds,day}=await context();
    const raw=await request.text();if(raw.length>8192)throw new CareError(413,"Request too large.");
    const body=jsonObject(JSON.parse(raw));const encounterId=text(body.encounterId,"Encounter",100);
    await prisma.$transaction(async tx=>{
      const encounter=await tx.careEncounter.findFirst({where:{id:encounterId,facilityId:{in:facilityIds},status:{in:activeStatuses}}});
      if(!encounter)throw new CareError(404,"Active encounter not found.");
      const actorMembership=await tx.emergencyMembership.findUnique({where:{userId_facilityId:{userId:user.id,facilityId:encounter.facilityId}}});
      if(!actorMembership)throw new CareError(404,"Facility access unavailable.");
      const current=await tx.wardRound.findUnique({where:{encounterId_day:{encounterId,day}}});
      if(body.action==="assign"){
        if(!canAssignRound(user.role,encounter.status,true))throw new CareError(403,"Only admissions administrators assign rounds.");
        const doctorId=text(body.doctorId,"Doctor",100);
        const doctor=await tx.user.findFirst({where:{id:doctorId,role:"doctor",emergencyMemberships:{some:{facilityId:encounter.facilityId}}}});
        if(!doctor)throw new CareError(404,"Doctor is not assigned to this facility.");
        if(current){
          if(current.status!=="PENDING")throw new CareError(409,"Completed rounds cannot be reassigned.");
          if((await tx.wardRound.updateMany({where:{id:current.id,version:versionNumber(body.version),status:"PENDING"},data:{doctorId,assignedById:user.id,version:{increment:1}}})).count!==1)throw new CareError(409,"Assignment changed; refresh.");
        }else{
          if(body.version!==null)throw new CareError(409,"Assignment changed; refresh.");
          await tx.wardRound.create({data:{encounterId,doctorId,day,assignedById:user.id}});
        }
        await audit(tx,user,encounterId,"WARD_ROUND_ASSIGNED",day+" doctor="+doctorId);
      }else if(body.action==="review"){
        if(!current||!canReviewRound(user.role,user.id,current.doctorId,current.status,true))throw new CareError(403,"Only the assigned doctor can complete this round.");
        const note=text(body.note,"Review note",2000);
        if((await tx.wardRound.updateMany({where:{id:current.id,doctorId:user.id,status:"PENDING",version:versionNumber(body.version)},data:{reviewNote:note,reviewedAt:new Date(),status:"REVIEWED",version:{increment:1}}})).count!==1)throw new CareError(409,"Assignment changed; refresh.");
        await tx.careNote.create({data:{encounterId,category:"Ward round",body:note,authorId:user.id,authorName:user.name,authorRole:user.role}});
        await audit(tx,user,encounterId,"WARD_ROUND_REVIEWED",day);
      }else throw new CareError(400,"Unknown ward round action.");
    });
    return response({ok:true});
  }catch(error){
    if(error&&typeof error==="object"&&"code" in error&&error.code==="P2002")return NextResponse.json({ok:false,message:"Assignment already exists; refresh."},{status:409});
    return errorResponse(error);
  }
}
