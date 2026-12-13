"use client";
import {useEffect,useState} from "react";
type Observation={recordedAt:string;recordedBy:string;systolic:number;diastolic:number;pulse:number;temperature:number;spo2:number;respiratoryRate:number;painScore:number;glucose:string;notes:string};
type Round={id:string;doctorId:string;status:string;version:number;reviewedAt:string|null;doctor:{name:string}};
type Row={id:string;reference:string;facilityId:string;ward:string;bed:string;status:string;patient:{fullName:string;facilityFileNumber:string};wardRounds:Round[];encounterVitals:Observation[]};
type Data={day:string;role:string;rows:Row[];doctors:{id:string;name:string;emergencyMemberships:{facilityId:string}[]}[]};
export function WardRounds(){
 const [data,setData]=useState<Data|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 async function load(){const res=await fetch("/api/ward-rounds",{cache:"no-store"});const json=await res.json();if(!res.ok)throw new Error(json.message||"Unable to load");setData(json);}
 useEffect(()=>{void load().catch(e=>setError(String(e.message)));},[]);
 async function save(row:Row,action:string,values:Record<string,unknown>){setBusy(true);setError("");try{
  const res=await fetch("/api/ward-rounds",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,encounterId:row.id,version:row.wardRounds[0]?.version??null,...values})});
  const json=await res.json();if(!res.ok)throw new Error(json.message||"Unable to save");await load();
 }catch(e){setError(e instanceof Error?e.message:"Unable to save");}finally{setBusy(false);}}
 return <main className="cj-app"><header className="cj-topbar"><a href="/journey" className="cj-brand">✚ UbuntuCare · Ward rounds</a><a href="/journey">Care journey / chart</a></header>
 <div className="cj-simulation"><strong>TRAINING ONLY</strong><span>Fictional data. No clinical decision support.</span></div>
 <section className="cj-card" style={{margin:"1rem"}}><h1>{data?.role==="doctor"?"My patients for today":"Daily ward round list"}</h1><p>{data?.day??"Loading"} · South African local date</p><button className="cj-button" onClick={()=>void load().catch(e=>setError(String(e.message)))} disabled={busy}>Refresh</button>
 <p role="status">{error}</p>{data&&<p>{data.rows.length} active patients · {data.rows.filter(r=>r.wardRounds[0]?.status==="REVIEWED").length} reviewed</p>}
 {data?.rows.map(row=>{const round=row.wardRounds[0];return <article className="cj-card" key={row.id}><h2>{row.patient.fullName}</h2><p>{row.patient.facilityFileNumber} · Ward {row.ward||"Not allocated"} · Bed {row.bed||"Not allocated"}</p><p>{round?round.doctor.name+" · "+round.status:"No doctor assigned today"}</p>
 {data.role==="admin"&&round?.status!=="REVIEWED"&&<form onSubmit={e=>{e.preventDefault();void save(row,"assign",{doctorId:new FormData(e.currentTarget).get("doctorId")});}}><label>Assign doctor <select name="doctorId" required defaultValue={round?.doctorId??""}><option value="">Select doctor</option>{data.doctors.filter(d=>d.emergencyMemberships.some(m=>m.facilityId===row.facilityId)).map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><button className="cj-button" disabled={busy}>Save assignment</button></form>}
 {data.role!=="admin"&&<><h3>Observations for this encounter</h3>{row.encounterVitals.length===0?<p>No encounter-linked observations. Historical readings are not treated as current.</p>:row.encounterVitals.map((v,i)=><div key={v.recordedAt+i}><strong>{v.systolic}/{v.diastolic} mmHg</strong> · Pulse {v.pulse} · SpO₂ {v.spo2}% · Temp {v.temperature}°C · Respirations {v.respiratoryRate} · Pain {v.painScore}/10<p>{new Date(v.recordedAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} · {v.recordedBy} · {v.glucose||"Glucose not supplied"} · {v.notes}</p></div>)}<a href={"/journey?encounterId="+encodeURIComponent(row.id)}>Open care journey to chart observations</a></>}
 {data.role==="doctor"&&round?.status==="PENDING"&&<form onSubmit={e=>{e.preventDefault();void save(row,"review",{note:new FormData(e.currentTarget).get("note")});}}><label>Review / treatment plan <textarea name="note" required maxLength={2000}/></label><button className="cj-button" disabled={busy}>Complete ward round</button></form>}
 </article>;})}</section></main>;
}
