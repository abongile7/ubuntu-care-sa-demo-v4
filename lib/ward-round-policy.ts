export function roundDay(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-ZA",{timeZone:"Africa/Johannesburg",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  const get=(type:string)=>parts.find(p=>p.type===type)?.value;
  return get("year")+"-"+get("month")+"-"+get("day");
}
export const activeStatuses = ["ADMITTED","IN_CARE"];
export function canAssignRound(role:string, status:string, member:boolean) {
  return role==="admin" && member && activeStatuses.includes(status);
}
export function canReviewRound(role:string, userId:string, doctorId:string, status:string, member:boolean) {
  return role==="doctor" && userId===doctorId && member && status==="PENDING";
}
