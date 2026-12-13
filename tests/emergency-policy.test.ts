import {test} from "node:test";
import assert from "node:assert/strict";
import {start} from "../lib/emergency-sandbox";
import {accessible,applyEmergency,canOpen} from "../lib/emergency-policy";
const admin={id:"a",role:"admin"}, doctor={id:"d",role:"doctor"}, crew={id:"c",role:"paramedic"};
const initial={...start("unknown"),alertStatus:"none",lookupActorId:null};
test("facility and crew isolation; patients cannot create cases",()=>{
  assert.equal(accessible("doctor","d",null,false),false);
  assert.equal(accessible("paramedic","c","other",true),false);
  assert.equal(accessible("paramedic","c","c",true),true);
  assert.equal(accessible("billing","b",null,true),false);
  assert.equal(canOpen("patient","walk-in"),false);
  assert.equal(canOpen("admin","walk-in"),true);
});
test("unknown identity never blocks care and handover roles are separate",()=>{
  const scene=applyEmergency(initial,crew,"advance")!;
  const transit=applyEmergency(scene,crew,"advance")!;
  assert.equal(transit.stage,"transit");
  assert.equal(applyEmergency(transit,doctor,"advance"),null);
  const alerted=applyEmergency(transit,crew,"prealert")!;
  assert.equal(applyEmergency(alerted,crew,"acknowledge"),null);
  assert.equal(applyEmergency(alerted,doctor,"acknowledge")?.alertStatus,"acknowledged");
  const handover=applyEmergency(transit,crew,"advance")!;
  assert.equal(applyEmergency(handover,doctor,"advance")?.stage,"triage");
});
test("independent confirmation and minimum clinical disclosure",()=>{
  const candidate=applyEmergency(initial,admin,"lookup","match","consent")!;
  assert.equal(applyEmergency(candidate,admin,"confirm"),null);
  assert.equal(applyEmergency(candidate,doctor,"retrieve"),null);
  const confirmed=applyEmergency(candidate,doctor,"confirm")!;
  assert.equal(applyEmergency(confirmed,admin,"retrieve"),null);
  assert.equal(applyEmergency(confirmed,doctor,"retrieve")?.shared,true);
});
