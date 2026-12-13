import assert from "node:assert/strict";
import {PrismaClient} from "@prisma/client";
const prisma = new PrismaClient();
async function main(){
  const facility=await prisma.emergencyFacility.findUniqueOrThrow({where:{id:"demo-gp"}});
  const crew=await prisma.user.findUniqueOrThrow({where:{email:"paramedic@ubuntucare.demo"}});
  const membership=await prisma.emergencyMembership.findUniqueOrThrow({where:{userId_facilityId:{userId:crew.id,facilityId:facility.id}}});
  assert.equal(membership.facilityId,facility.id);
  const row=await prisma.emergencyCase.create({data:{reference:"POSTGRES-SMOKE",facilityId:facility.id,crewUserId:crew.id,scenario:"unknown",stage:"dispatch",events:{create:{actorId:crew.id,actorRole:crew.role,action:"OPEN",version:0}}}});
  await prisma.$transaction(async tx=>{
    assert.equal((await tx.emergencyCase.updateMany({where:{id:row.id,version:0},data:{stage:"scene",version:{increment:1}}})).count,1);
    await tx.emergencyEvent.create({data:{caseId:row.id,actorId:crew.id,actorRole:crew.role,action:"ADVANCE",version:1}});
  });
  assert.equal((await prisma.emergencyCase.updateMany({where:{id:row.id,version:0},data:{stage:"care"}})).count,0);
  assert.equal(await prisma.emergencyEvent.count({where:{caseId:row.id}}),2);
  console.log("PostgreSQL persistence and optimistic version checks passed.");
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>prisma.$disconnect());
