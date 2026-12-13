export function canBookFor(actorId:string,patientId:string,activeGrant:boolean){
  return actorId===patientId||activeGrant;
}
export function canReadPracticeVisit(role:string,actorId:string,patientId:string,doctorId:string,member:boolean,activeGrant:boolean){
  if(role==="patient")return actorId===patientId||activeGrant;
  if(role==="doctor")return member&&actorId===doctorId;
  return member&&["admin","nurse"].includes(role);
}
export function practiceActionAllowed(role:string,actorId:string,doctorId:string,status:string,action:string){
  return action==="checkin"&&["admin","nurse"].includes(role)&&status==="BOOKED"||
    action==="complete"&&role==="doctor"&&actorId===doctorId&&status==="CHECKED_IN";
}
