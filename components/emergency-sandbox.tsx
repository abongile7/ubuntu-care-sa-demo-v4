"use client";
import { useState } from "react";
import { advance, check, confirm, retrieve, start, stages, syntheticSummary, type Scenario, type Outcome, type AccessBasis } from "@/lib/emergency-sandbox";

export function EmergencySandbox({ role }: { role: string }) {
  const [state, setState] = useState(() => start("unknown"));
  const [basis, setBasis] = useState<AccessBasis>("");
  const [outcome, setOutcome] = useState<Outcome>("match");
  const [method, setMethod] = useState("fingerprint");
  const canIdentify = role === "admin";
  const canRead = role === "doctor" || role === "nurse";
  // This presentation is a local scenario, not a shared patient chart.
  // Admissions can demonstrate candidate resolution; clinicians can rehearse
  // the same synthetic path independently, without granting real permissions.
  const [handover, setHandover] = useState(false);
  const [ack, setAck] = useState(false);
  const [destination, setDestination] = useState("Demo Gauteng Hospital");
  const [eta, setEta] = useState("12 minutes");
  function reset(s: Scenario) {
    setState(start(s)); setBasis(""); setOutcome("match"); setMethod("fingerprint"); setHandover(false); setAck(false);
    setDestination("Demo Gauteng Hospital"); setEta("12 minutes");
  }
  return <main className="cj-app es-app">
    <header className="cj-topbar"><a href="/journey" className="cj-brand"><span className="cj-logo">✚</span><span>UbuntuCare<small>EMERGENCY INTAKE NETWORK</small></span></a><a href="/journey">Return to care journey</a></header>
    <div className="cj-simulation"><strong>TRAINING SANDBOX</strong><span>Fictional fixtures only. No scanner, government service, hospital network, or clinical record is connected. State resets on reload.</span></div>
    <div className="es-shell">
      <div className="es-title"><div><span className="cj-eyebrow">Emergency department · scenario rehearsal</span><h1>From scene to bedside</h1><p>Identity and paperwork run alongside care, never ahead of it.</p></div><label>Scenario <select value={state.scenario} onChange={e=>reset(e.target.value as Scenario)}><option value="unknown">Unidentified ambulance patient</option><option value="known">Known ambulance patient</option><option value="walk-in">Unidentified walk-in</option></select></label></div>
      <section className="es-banner"><div><small>Temporary encounter · retained throughout</small><h2>{state.reference}</h2><p>{state.identity === "confirmed" ? "Demo identity confirmed" : state.identity === "candidate" ? "Candidate awaiting review" : "Identity unresolved — care continues"}</p></div><div><small>Illustrative priority</small><strong>Urgent · staff assessment required</strong><small>Workspace: {role}</small></div></section>
      <ol className="cj-progress">{stages.map((stage,i)=><li key={stage} className={i<=stages.indexOf(state.stage)?"cj-step-done":""} aria-current={stage===state.stage?"step":undefined}><span>{i+1}</span><small>{stage}</small></li>)}</ol>
      <div className="es-grid">
      <section className="cj-card"><span className="cj-eyebrow">01 · Ambulance / emergency desk</span><h2>Pre-arrival alert</h2><p>Destination and ETA are training selections, not routing data.</p>
        <label>Receiving facility<select value={destination} onChange={e=>{setDestination(e.target.value);setAck(false);setHandover(false);}}><option>Demo Gauteng Hospital</option><option>Demo Eastern Cape Hospital</option></select></label>
        <label>Illustrative ETA<select value={eta} onChange={e=>{setEta(e.target.value);setAck(false);setHandover(false);}}><option>12 minutes</option><option>25 minutes</option><option>Arrived</option></select></label>
        <dl><dt>Incident</dt><dd>Fictional emergency presentation</dd><dt>Mechanism / complaint</dt><dd>Unwell patient; assessment ongoing</dd><dt>Signs / observations</dt><dd>Not yet supplied — do not infer normal</dd><dt>Treatment / response</dt><dd>Not yet supplied</dd><dt>Identity</dt><dd>{state.identity}</dd></dl>
        <button className="cj-button" onClick={()=>{setHandover(true);setAck(false);}} disabled={state.scenario==="walk-in"||!["transit","handover"].includes(state.stage)}>Simulate sending handover</button>
        {handover&&<p role="status">Pre-alert sent locally to {destination} · {eta}. <button className="cj-button cj-button-quiet" onClick={()=>setAck(true)} disabled={ack}>{ack?"Acknowledged":"Simulate ED acknowledgement"}</button></p>}
        <button className="cj-button" disabled={state.stage==="care"} onClick={()=>setState(advance)}>{state.stage==="care"?"Care underway":"Advance care stage"}</button>
        <p>Pre-alert, identification and network outages never prevent care progression in this demo.</p>
      </section>
      <section className="cj-card"><span className="cj-eyebrow">02 · Identity resolution</span><h2>Unknown patient pathway</h2><p>Home Affairs / ABIS concept. No biometric capture or real lookup. A positive fixture response is only a candidate.</p>
        {canIdentify||canRead?<><label>Mock lookup method<select value={method} onChange={e=>setMethod(e.target.value)}><option value="fingerprint">Fingerprint identification (mock)</option><option value="face">Facial biometric identification (mock)</option><option value="document">Document verification (mock)</option></select></label>
        <label>Training access basis<select value={basis} onChange={e=>setBasis(e.target.value as AccessBasis)}><option value="">Select documented basis</option><option value="consent">Recorded consent (fixture)</option><option value="emergency-review">Approved emergency exception (fixture only)</option></select></label>
        <label>Simulated provider response<select value={outcome} onChange={e=>setOutcome(e.target.value as Outcome)}><option value="match">Single candidate</option><option value="ambiguous">Multiple candidates</option><option value="no-match">No match</option><option value="unavailable">Provider unavailable</option></select></label>
        <button className="cj-button" disabled={!basis} onClick={()=>setState(s=>check(s,outcome,basis))}>Run mock {method} check</button>
        {state.outcome&&<p role="status">Provider result: {state.outcome}. {state.identity==="temporary"?"Keep temporary record; refer for manual review.":""}</p>}
        {state.identity==="candidate"&&<><p>Candidate: DEMO PERSON A · DEMO-HPRN-001. Independently confirm using a second trusted source; never merge on biometrics alone.</p><button className="cj-button" onClick={()=>setState(confirm)}>Simulate independent confirmation</button></>}</>:<p>Assigned crew retains the temporary reference. Admissions handles identification; transport continues.</p>}
      </section>
      <section className="cj-card"><span className="cj-eyebrow">03 · Participating hospitals</span><h2>Emergency patient summary</h2><p>Source-labelled mock records. No actual hospital or HPRS request. Never treat missing information as negative findings.</p>
        {canRead?<><button className="cj-button" disabled={state.identity!=="confirmed"||!state.basis||state.shared} onClick={()=>setState(retrieve)}>Retrieve mock clinical summary</button>{state.shared&&syntheticSummary.map(r=><article className="es-record" key={r.identifier}><strong>{r.facility}</strong><small>{r.identifier} · {r.date}</small><p>{r.allergies}<br/>{r.medicines}<br/>{r.history}</p></article>)}<p>Reconcile contradictions with the originating facility before clinical reliance.</p></>:<p>Clinical summaries are reserved for the clinician training workspace. Admissions and EMS do not receive the full chart here.</p>}
      </section>
      <section className="cj-card"><span className="cj-eyebrow">04 · Traceability</span><h2>Scenario event log</h2><p>Local demonstration log — not a durable audit trail.</p><ol>{state.log.map((item,i)=><li key={i}>{item}</li>)}{handover&&<li>Mock pre-alert sent to {destination}</li>}{ack&&<li>Mock ED acknowledgement</li>}</ol><button className="cj-button cj-button-quiet" onClick={()=>reset(state.scenario)}>Reset scenario</button></section>
      </div>
    </div>
  </main>;
}
