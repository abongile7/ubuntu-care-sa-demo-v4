import { test } from "node:test";
import assert from "node:assert/strict";
import { start, advance, check, confirm, retrieve } from "../lib/emergency-sandbox";
test("unknown and walk-in care can progress without identity or provider availability", () => {
  let s = start("unknown");
  s = check(s, "unavailable", "emergency-review");
  for (let i = 0; i < 5; i++) s = advance(s);
  assert.equal(s.stage, "care"); assert.equal(s.identity, "temporary");
  assert.equal(advance(start("walk-in")).stage, "care");
});
test("no authorization or uncertain match cannot expose the summary", () => {
  const s = start("unknown");
  assert.equal(check(s, "match", ""), s);
  for (const result of ["ambiguous", "no-match", "unavailable"] as const) {
    const checked = check(s, result, "consent");
    assert.equal(retrieve(confirm(checked)).shared, false);
  }
});
test("candidate must be reviewed; original reference survives; rerun clears access", () => {
  const s = start("known");
  const candidate = check(s, "match", "consent");
  assert.equal(retrieve(candidate).shared, false);
  const reviewed = retrieve(confirm(candidate));
  assert.equal(reviewed.shared, true);
  assert.equal(reviewed.reference, s.reference);
  assert.equal(check(reviewed, "no-match", "consent").shared, false);
});
