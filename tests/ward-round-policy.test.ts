import {test} from "node:test";
import assert from "node:assert/strict";
import {roundDay,canAssignRound,canReviewRound} from "../lib/ward-round-policy";
test("day rolls over at midnight South Africa time",()=>{assert.equal(roundDay(new Date("2026-12-12T22:00:00Z")),"2026-12-13");});
test("round assignment and review are role, facility and doctor scoped",()=>{
 assert.equal(canAssignRound("admin","ADMITTED",true),true);
 assert.equal(canAssignRound("admin","DISCHARGED",true),false);
 assert.equal(canAssignRound("admin","IN_CARE",false),false);
 assert.equal(canAssignRound("nurse","IN_CARE",true),false);
 assert.equal(canReviewRound("doctor","d","d","PENDING",true),true);
 assert.equal(canReviewRound("doctor","d","other","PENDING",true),false);
 assert.equal(canReviewRound("doctor","d","d","REVIEWED",true),false);
 assert.equal(canReviewRound("nurse","d","d","PENDING",true),false);
});
