import { advance, check, confirm, retrieve, type Intake, type Outcome, type AccessBasis } from "./emergency-sandbox";
export type EmergencyRole = "admin" | "doctor" | "nurse" | "paramedic";
export type EmergencyAction = "advance" | "prealert" | "acknowledge" | "lookup" | "confirm" | "retrieve";
export type EmergencyState = Intake & { alertStatus: string; lookupActorId: string | null };
export const emergencyRoles = ["admin", "doctor", "nurse", "paramedic"] as const;
export function canOpen(role: string, scenario: string) {
  return role === "paramedic" ? ["known", "unknown"].includes(scenario)
    : ["admin", "doctor", "nurse"].includes(role) && scenario === "walk-in";
}
export function accessible(role: string, userId: string, crewUserId: string | null, member: boolean) {
  return member && (role === "paramedic" ? crewUserId === userId : ["admin", "doctor", "nurse"].includes(role));
}
export function applyEmergency(state: EmergencyState, actor: {id: string; role: string}, action: string,
  outcome?: unknown, basis?: unknown): EmergencyState | null {
  const role = actor.role;
  switch (action) {
    case "advance": {
      const emsStage = ["dispatch", "scene", "transit"].includes(state.stage);
      if (emsStage ? role !== "paramedic" : !["doctor", "nurse"].includes(role)) return null;
      const next = advance(state);
      return next === state ? null : {...state, ...next};
    }
    case "prealert":
      if (role !== "paramedic" || !["transit", "handover"].includes(state.stage) || state.alertStatus !== "none") return null;
      return {...state, alertStatus: "sent"};
    case "acknowledge":
      if (!["doctor", "nurse", "admin"].includes(role) || state.alertStatus !== "sent") return null;
      return {...state, alertStatus: "acknowledged"};
    case "lookup":
      if (role !== "admin" || !["match","ambiguous","no-match","unavailable"].includes(String(outcome)) ||
        !["consent","emergency-review"].includes(String(basis))) return null;
      return {...state, ...check(state, outcome as Outcome, basis as AccessBasis), lookupActorId: actor.id};
    case "confirm":
      if (!["admin","doctor","nurse"].includes(role) || !state.lookupActorId || state.lookupActorId === actor.id) return null;
      if (state.identity !== "candidate" || state.outcome !== "match" || !state.basis) return null;
      return {...state, ...confirm(state)};
    case "retrieve":
      if (!["doctor","nurse"].includes(role) || state.identity !== "confirmed" || !state.basis || state.shared) return null;
      return {...state, ...retrieve(state)};
    default: return null;
  }
}
