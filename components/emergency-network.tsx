"use client";
import { useEffect, useState } from "react";
import { canOpen } from "@/lib/emergency-policy";
type Facility = {id:string;name:string};
type Case = {id:string;reference:string;facilityId:string;scenario:string;stage:string;identity:string;outcome:string|null;basis:string;alertStatus:string;version:number;shared:boolean;summary:{facility:string;identifier:string;date:string;allergies:string;medicines:string;history:string}[];events?:{action:string;actorRole:string;version:number;createdAt:string}[]};
export function EmergencyNetwork({role}:{role:string}) {
  const [facilities,setFacilities]=useState<Facility[]>([]);
  const [cases,setCases]=useState<Case[]>([]);
  const [facility,setFacility]=useState("");
  const [scenario,setScenario]=useState(role==="paramedic"?"unknown":"walk-in");
  const [selected,setSelected]=useState("");
  const [outcome,setOutcome]=useState("match");
  const [basis,setBasis]=useState("consent");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const current=cases.find(c=>c.id===selected);
  async function refresh(){
    const res=await fetch("/api/emergency",{cache:"no-store"});
    const data=await res.json();
    if(!res.ok) throw new Error(data.message||"Could not load cases.");
    setFacilities(data.facilities);setCases(data.cases);
    setFacility(v=>v||data.facilities[0]?.id||"");
  }
  useEffect(()=>{void refresh().catch(e=>setMessage(String(e.message)));},[]);
  async function mutate(action:string){
    setBusy(true);setMessage("");
    try{
      const res=await fetch("/api/emergency",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(action==="open"?{action,scenario,facilityId:facility}:{action,id:current?.id,version:current?.version,outcome,basis})});
      const data=await res.json();
      if(!res.ok) throw new Error(data.message||"Request failed.");
      setSelected(data.case.id);await refresh();setMessage("Case updated.");
    }catch(e){setMessage(e instanceof Error?e.message:"Request failed.");}
    finally{setBusy(false);}
  }
  const clinical=["doctor","nurse"].includes(role);
  const actionButton=(name:string,label:string,enabled:boolean)=> <button className="cj-button" disabled={busy||!enabled} onClick={()=>void mutate(name)}>{label}</button>;
  return <main className="cj-app es-app"><header className="cj-topbar"><a href="/journey" className="cj-brand">✚ UbuntuCare · Emergency network</a><a href="/journey">Care journey</a></header>
    <div className="cj-simulation"><strong>SYNTHETIC DATA ONLY</strong><span>Shared, saved training cases. No external identity lookup or real clinical records.</span></div>
    <div className="es-shell"><h1>Emergency operations</h1><p>Temporary identity never blocks care. Cases are visible only within assigned training facilities and crews.</p>
      <section className="cj-card"><h2>Open a case</h2><label>Facility <select value={facility} onChange={e=>setFacility(e.target.value)}>{facilities.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
        <label>Scenario <select value={scenario} onChange={e=>setScenario(e.target.value)}>{["unknown","known","walk-in"].filter(s=>canOpen(role,s)).map(s=><option key={s}>{s}</option>)}</select></label>
        {actionButton("open","Create temporary case",!!facility&&canOpen(role,scenario))}
        {!facilities.length&&<p>No facility membership. Ask your sandbox administrator to provision access.</p>}
      </section>
      <section className="cj-card"><h2>Shared case list</h2><button className="cj-button" disabled={busy} onClick={()=>void refresh().catch(e=>setMessage(String(e.message)))}>Refresh cases</button>
      <label>Case <select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select case</option>{cases.map(c=><option key={c.id} value={c.id}>{c.reference.slice(0,23)} · {c.stage} · {c.facilityId}</option>)}</select></label></section>
      <p role="status">{message}</p>
      {current&&<div className="es-grid"><section className="cj-card"><h2>Care and handover</h2><p>{current.reference}</p><p>Stage: {current.stage} · Alert: {current.alertStatus}</p>
        {actionButton("advance","Advance care",current.stage!=="care"&&(["dispatch","scene","transit"].includes(current.stage)?role==="paramedic":clinical))}
        {actionButton("prealert","Send synthetic pre-alert",role==="paramedic"&&["transit","handover"].includes(current.stage)&&current.alertStatus==="none")}
        {actionButton("acknowledge","Acknowledge alert",(clinical||role==="admin")&&current.alertStatus==="sent")}
      </section><section className="cj-card"><h2>Identity review</h2><p>Identity: {current.identity} · {current.outcome||"not checked"}</p>
      {role==="admin"&&<><label>Fixture outcome <select value={outcome} onChange={e=>setOutcome(e.target.value)}>{["match","ambiguous","no-match","unavailable"].map(o=><option key={o}>{o}</option>)}</select></label><label>Fixture access basis <select value={basis} onChange={e=>setBasis(e.target.value)}><option>consent</option><option>emergency-review</option></select></label>{actionButton("lookup","Run simulated identity check",true)}</>}
      {actionButton("confirm","Independently review candidate",(clinical||role==="admin")&&current.identity==="candidate")}
      {actionButton("retrieve","Retrieve synthetic summary",clinical&&current.identity==="confirmed"&&!current.shared)}
      {current.summary.map(r=><article key={r.identifier}><h3>{r.facility}</h3><p>{r.date} · {r.allergies} · {r.medicines} · {r.history}</p></article>)}</section>
      <section className="cj-card"><h2>Persisted event history</h2><ol>{current.events?.map(e=><li key={e.version}>{e.action} · {e.actorRole} · {new Date(e.createdAt).toLocaleString("en-ZA")}</li>)}</ol></section></div>}
    </div></main>;
}
