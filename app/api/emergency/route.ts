import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { EmergencyCase, Prisma } from "@prisma/client";
import { requireAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CareError, errorResponse, jsonObject, versionNumber } from "@/lib/care-access";
import { accessible, applyEmergency, canOpen, emergencyRoles, type EmergencyState } from "@/lib/emergency-policy";
import { start, syntheticSummary, type Scenario } from "@/lib/emergency-sandbox";

const respond = (body: unknown) => NextResponse.json(body, {headers: {"Cache-Control": "private, no-store"}});
async function actor() {
  const { user } = await requireAuthSession();
  if (!emergencyRoles.some(role => role === user.role)) throw new CareError(403, "Emergency role required.");
  return user;
}
function visible(user: {id: string; role: string}): Prisma.EmergencyCaseWhereInput {
  return {facility: {memberships: {some: {userId: user.id}}},
    ...(user.role === "paramedic" ? {crewUserId: user.id} : {})};
}
function present(row: EmergencyCase, role: string) {
  const { lookupActorId, ...rest } = row;
  return {...rest, summary: row.shared && row.identity === "confirmed" && !!row.basis &&
    ["doctor","nurse"].includes(role) ? syntheticSummary : []};
}
export async function GET() {
  try {
    const user = await actor();
    const [facilities, cases] = await Promise.all([
      prisma.emergencyFacility.findMany({where: {memberships: {some: {userId: user.id}}}, select: {id:true,name:true}}),
      prisma.emergencyCase.findMany({where: visible(user), orderBy: {updatedAt: "desc"}, take: 100,
        include: {events: {orderBy: {version:"asc"}, select:{action:true,actorRole:true,version:true,createdAt:true}}}})
    ]);
    return respond({ok:true, facilities, cases: cases.map(row => present(row,user.role))});
  } catch (error) { return errorResponse(error); }
}
export async function POST(request: Request) {
  try {
    const user = await actor();
    const raw = await request.text();
    if (raw.length > 4096) throw new CareError(413,"Request too large.");
    const body = jsonObject(JSON.parse(raw));
    if (body.action === "open") {
      const scenario = String(body.scenario);
      const facilityId = String(body.facilityId);
      if (!canOpen(user.role,scenario)) throw new CareError(403,"Role cannot open this scenario.");
      const membership = await prisma.emergencyMembership.findUnique({where:{userId_facilityId:{userId:user.id,facilityId}}});
      if (!membership) throw new CareError(404,"Facility not found.");
      const initial = start(scenario as Scenario);
      const row = await prisma.emergencyCase.create({data:{reference:"DEMO-TEMP-"+randomUUID(),facilityId,
        crewUserId:user.role === "paramedic" ? user.id : null,scenario,stage:initial.stage,
        events:{create:{actorId:user.id,actorRole:user.role,action:"OPEN",version:0}}}});
      return respond({ok:true,case:present(row,user.role)});
    }
    const version = versionNumber(body.version);
    if (typeof body.id !== "string" || typeof body.action !== "string") throw new CareError(400,"Case and action required.");
    const id = body.id;
    const action = body.action;
    const result = await prisma.$transaction(async tx => {
      const row = await tx.emergencyCase.findFirst({where:{id, ...visible(user)}});
      if (!row || !accessible(user.role,user.id,row.crewUserId,true)) throw new CareError(404,"Case not found.");
      if (row.version !== version) throw new CareError(409,"Case changed. Refresh and retry.");
      const state: EmergencyState = {scenario:row.scenario as EmergencyState["scenario"],stage:row.stage as EmergencyState["stage"],
        identity:row.identity as EmergencyState["identity"],outcome:row.outcome as EmergencyState["outcome"],
        basis:row.basis as EmergencyState["basis"],reference:row.reference,shared:row.shared,log:[],
        lookupActorId:row.lookupActorId,alertStatus:row.alertStatus};
      const next = applyEmergency(state,user,action,body.outcome,body.basis);
      if (!next) throw new CareError(403,"Action unavailable for this role or case state.");
      const changed = await tx.emergencyCase.updateMany({where:{id,version,...visible(user)},data:{
        stage:next.stage,identity:next.identity,outcome:next.outcome,basis:next.basis,shared:next.shared,
        lookupActorId:next.lookupActorId,alertStatus:next.alertStatus,version:{increment:1}}});
      if (changed.count !== 1) throw new CareError(409,"Case changed. Refresh and retry.");
      await tx.emergencyEvent.create({data:{caseId:id,actorId:user.id,actorRole:user.role,action:action.toUpperCase(),version:version+1}});
      return tx.emergencyCase.findUniqueOrThrow({where:{id}});
    });
    return respond({ok:true,case:present(result,user.role)});
  } catch (error) { return errorResponse(error); }
}
