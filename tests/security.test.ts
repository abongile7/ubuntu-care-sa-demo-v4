import assert from "node:assert/strict";
import { test } from "node:test";
import { LoginThrottle, sessionDigest } from "../lib/security";
import { mutationOriginAllowed, sandboxEnabled } from "../lib/request-policy";

test("session tokens are not stored in reusable form", () => {
  const token = "a".repeat(64);
  const digest = sessionDigest(token);
  assert.match(digest, /^sha256:[0-9a-f]{64}$/);
  assert.notEqual(digest, token);
  assert.notEqual(digest, sessionDigest(digest));
  assert.equal(digest, sessionDigest(token));
});
test("login attempts are bounded and expire", () => {
  const limit = new LoginThrottle(2, 100, 2);
  assert.equal(limit.attempt("a", 0), true);
  assert.equal(limit.attempt("a", 1), true);
  assert.equal(limit.attempt("a", 2), false);
  assert.equal(limit.attempt("b", 2), true);
  assert.equal(limit.attempt("c", 2), false);
  assert.equal(limit.attempt("c", 102), true);
  limit.clear("c");
  assert.equal(limit.attempt("c", 103), true);
});
test("cross-origin mutations are rejected and explicit live mode is blocked", () => {
  assert.equal(mutationOriginAllowed("POST", "https://evil.example", "cross-site", "care.example"), false);
  assert.equal(mutationOriginAllowed("POST", "https://evil.example", null, "care.example"), false);
  assert.equal(mutationOriginAllowed("POST", "null", null, "care.example"), false);
  assert.equal(mutationOriginAllowed("POST", "https://care.example", "same-origin", "care.example"), true);
  assert.equal(mutationOriginAllowed("POST", null, null, "localhost:3000"), true);
  assert.equal(mutationOriginAllowed("POST", "https://care.example", null, "internal:3000", "https://care.example"), true);
  assert.equal(sandboxEnabled(undefined), true);
  assert.equal(sandboxEnabled("sandbox"), true);
  assert.equal(sandboxEnabled("production"), false);
});
