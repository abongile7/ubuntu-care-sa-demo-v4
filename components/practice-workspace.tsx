"use client";
import {useState,useEffect} from "react";
type Data={role:string;self:{id:string;name:string};practices:{id:string;name:string;memberships:{user:{id:string;name:string}}[]}[];grants:{patientId:string;patient:{name:string}}[];ownGrants:{delegateId:string;delegate:{name:string}}[];visits:{id:string;version:number;patient:{name:string};doctor:{name:string};practice:{name:string};scheduledAt:string;funding:string|null;status:string}[]};
export function PracticeWorkspace(){
 const [data,setData]=useState<Data|null>(null),[practice,setPractice]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 async function load(){const r=await fetch("/api/practice",{cache:"no-store"});const j=await r.json();if(!r.ok)throw Error(j.message||"Could not load practice.");setData(j);setPractice(v=>v||j.practices[0]?.id||"");}
 useEffect(()=>{void load().catch(e=>setMessage(String(e.message)));},[]);
 async function save(body:Record<string,unknown>){setBusy(true);setMessage("");try{const r=await fetch("/api/practice",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const j=await r.json();if(!r.ok)throw Error(j.message);await load();setMessage("Saved.");}catch(e){setMessage(e instanceof Error?e.message:"Request failed.");}finally{setBusy(false);}}
 const selected=data?.practices.find(p=>p.id===practice);
 return <main className="cj-app"><header className="cj-topbar"><a href="/journey" className="cj-brand">✚ UbuntuCare · Family practice</a><a href="/journey">Hospital journey</a></header><div className="cj-simulation"><strong>FICTIONAL DATA ONLY</strong><span>Independent practice and family booking rehearsal. No live clinical service or payment.</span></div>
 <section className="cj-card" style={{margin:"1rem"}}><h1>{data?.role==="patient"?"My family appointments":"Practice appointment queue"}</h1><p role="status">{message}</p><button className="cj-button" onClick={()=>void load().catch(e=>setMessage(String(e.message)))}>Refresh</button>
 {data?.role==="patient"&&<><form className="cj-form-grid" onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));void save({action:"book",...f,practiceId:practice,scheduledAt:String(f.date)+":00+02:00"});}}>
 <label>Patient<select name="patientId"><option value={data.self.id}>{data.self.name} (me)</option>{data.grants.map(g=><option key={g.patientId} value={g.patientId}>{g.patient.name} (authorised booking)</option>)}</select></label>
 <label>Practice<select value={practice} onChange={e=>setPractice(e.target.value)}>{data.practices.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <label>Doctor<select name="doctorId" required>{selected?.memberships.map(m=><option key={m.user.id} value={m.user.id}>{m.user.name}</option>)}</select></label>
 <label>Appointment (South African time, on the hour or half-hour)<input name="date" type="datetime-local" step={1800} required/></label>
 <label>Funding<select name="funding"><option value="CASH">Cash / self-pay</option><option value="MEDICAL_AID">Medical aid</option></select></label><button className="cj-button" disabled={busy||!selected}>Book fictional visit</button></form>
 <h2>Family booking permission</h2><p>Grant another adult fictional patient account permission to book and see your appointments only. No clinical chart access. Revoke any time.</p>
 <form onSubmit={e=>{e.preventDefault();void save({action:"grant",email:new FormData(e.currentTarget).get("email")});}}><input name="email" type="email" required placeholder="nomvula@ubuntucare.demo"/><button className="cj-button" disabled={busy}>Grant booking access</button></form>
 {data.ownGrants.map(g=><p key={g.delegateId}>{g.delegate.name} <button className="cj-button" disabled={busy} onClick={()=>void save({action:"revoke",delegateId:g.delegateId})}>Revoke</button></p>)}</>}
 {data?.visits.map(v=><article className="cj-card" key={v.id}><h2>{v.patient.name} · {v.status}</h2><p>{v.practice.name} · {v.doctor.name} · {new Date(v.scheduledAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} · {v.funding??"Funding private"}</p>
 {["admin","nurse"].includes(data.role)&&v.status==="BOOKED"&&<button className="cj-button" disabled={busy} onClick={()=>void save({action:"checkin",id:v.id,version:v.version})}>Check in</button>}
 {data.role==="doctor"&&v.status==="CHECKED_IN"&&<form onSubmit={e=>{e.preventDefault();void save({action:"complete",id:v.id,version:v.version,note:new FormData(e.currentTarget).get("note")});}}><label>Fictional consultation note<textarea name="note" maxLength={2000} required/></label><button className="cj-button" disabled={busy}>Complete visit</button></form>}</article>)}</section></main>;
}
