// Synthetic scenario only. Never pass live patient data or biometric samples here.
export type Outcome = "match" | "ambiguous" | "no-match" | "unavailable";
export type Scenario = "known" | "unknown" | "walk-in";
export type Stage = "dispatch" | "scene" | "transit" | "handover" | "triage" | "care";
export type Identity = "temporary" | "candidate" | "confirmed";
export type AccessBasis = "consent" | "emergency-review" | "";
export const stages: Stage[] = ["dispatch", "scene", "transit", "handover", "triage", "care"];
export const syntheticSummary = [
  { facility: "Demo Eastern Cape Hospital", identifier: "DEMO-EC-043", date: "2026-10-12", allergies: "Recorded allergy: penicillin (fictional)", medicines: "Medication list requires reconciliation", history: "Previous outpatient encounter" },
  { facility: "Demo Gauteng Hospital", identifier: "DEMO-GP-118", date: "2026-11-03", allergies: "No allergy information supplied", medicines: "No current list supplied", history: "Previous discharge summary available in demo" }
];
export type Intake = { scenario: Scenario; stage: Stage; identity: Identity; outcome: Outcome | null; reference: string; basis: AccessBasis; shared: boolean; log: string[] };
export function start(scenario: Scenario): Intake {
  return { scenario, stage: scenario === "walk-in" ? "triage" : "dispatch", identity: "temporary", outcome: null, reference: "DEMO-TEMP-001", basis: "", shared: false, log: ["Synthetic temporary encounter opened; care is not gated by identity."] };
}
export function advance(s: Intake): Intake {
  const index = stages.indexOf(s.stage);
  if (index === stages.length - 1) return s;
  const stage = stages[index + 1];
  return { ...s, stage, log: [...s.log, "Care workflow: " + stage] };
}
export function check(s: Intake, outcome: Outcome, basis: AccessBasis): Intake {
  if (!basis) return s;
  return { ...s, identity: outcome === "match" ? "candidate" : "temporary", outcome, basis, shared: false, log: [...s.log, "SIMULATED identity response: " + outcome + " (" + basis + ")."] };
}
export function confirm(s: Intake): Intake {
  if (s.identity !== "candidate" || s.outcome !== "match" || !s.basis) return s;
  return { ...s, identity: "confirmed", log: [...s.log, "Synthetic candidate reviewed; temporary encounter reference retained."] };
}
export function retrieve(s: Intake): Intake {
  if (s.identity !== "confirmed" || !s.basis) return s;
  return { ...s, shared: true, log: [...s.log, "Synthetic minimum clinical summary requested for direct care."] };
}
