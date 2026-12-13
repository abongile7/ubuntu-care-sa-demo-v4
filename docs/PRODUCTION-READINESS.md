# UbuntuCare SA — release control and production readiness

## Current release class
Synthetic-data sandbox only. A public demonstration is not a live clinical service.
The runtime release gate rejects explicit non-sandbox modes; the seed rejects them
too. Unset mode preserves existing demo deployments. This is a protective boundary,
not a claim of compliance. Do not put real patient data into this system.

## Hardening included
- Random 256-bit session secrets, digested before persistence; eight-hour absolute expiry;
  login rotates the current session and logout deletes its digest. Existing plaintext
  sessions stop working; purge them from the demo database during maintenance.
- Bounded JSON login input, generic failed login response, dummy bcrypt verification,
  single-process throttling by account identifier. The throttle resets on restart,
  can be evaded across processes and is not an enterprise abuse-control service.
- Mutation-origin checks and basic response headers, including private no-store,
  framing restrictions and disabled browser camera/microphone/geolocation permissions.
  Set UBUNTUCARE_PUBLIC_ORIGIN to the actual sandbox origin behind a trusted proxy.
- A release-gate and security unit-test suite. These checks do not replace pen testing.

## Required before real patient use (all are release blockers)
1. Database: managed PostgreSQL, reviewed migration and import plan, constraints,
   encrypted backup/PITR, tested restore and recovery objectives. Never reseed live data.
2. Identity: individual staff accounts, verified enrolment, MFA, SSO/OIDC and
   account lifecycle, revocation, distributed throttling, recovery and monitored access.
3. Facility isolation: tenant-scoped records and staff assignments on every read/write,
   explicit cross-facility referral, minimum disclosure, emergency access review,
   negative tests for every role and direct-object reference. Current staff scope is broad.
4. Emergency care: durable temporary patient IDs, versioned handovers/acknowledgements,
   identity reconciliation without blocking treatment, clinical governance approval,
   offline and downtime procedures. Current emergency rehearsal is local and fictional.
5. Interoperability: approved provider contracts and interface specifications; test
   FHIR-based referral/summary exchange where agreed; verified Home Affairs identity
   service access and lawful processing. No raw biometrics or simulated match treated
   as identity proof. No live integrations exist.
6. Billing: separate cash/self-pay and scheme workflows, quotations, deposits where
   appropriate, receipts, reversals, reconciliation, approved tariffs and codes,
   actual scheme authorisation/claim testing. No emergency care blocked by funding.
7. Privacy and clinical governance: hospital data-controller/operator responsibilities,
   lawful basis and retention, privacy impact assessment, access audit, incident
   response, clinical safety sign-off, and South African legal review.
8. Operations: staging with synthetic data, independent security review, dependency
   scanning, secrets management, network controls, monitored availability and latency,
   disaster recovery, rollback, load testing and hospital UAT.

## Release evidence
Use the GitHub Actions checks on the exact proposed commit; require a clean result.
Keep production activation blocked until the above evidence is independently accepted.
Do not present this release to hospitals as accredited, clinically validated, or live.

## Next implementation increment
- Emergency intake now uses database-backed temporary cases, facility memberships,
  assigned crew visibility, optimistic version checks and transactionally recorded
  events. Only a distinct reviewer can confirm a mock identity candidate.
- The new emergency API is scoped; legacy care and portal APIs are not yet tenant isolated.
- Existing SQLite sandbox operators must back up, run npm run db:push, and provision
  emergency memberships before use. Do not run db:seed to upgrade an existing database:
  it deletes demonstration records. The seed provisions memberships only for disposable fixtures.
- Login rate limiting now persists in the database per fixed time window. Global/IP
  throttling at the trusted edge, expiry cleanup, MFA and monitoring remain necessary.
- PostgreSQL CI generates a schema and applies a fresh baseline to a disposable
  PostgreSQL service. This is not an existing-data migration or managed deployment.
  No real patient data may be imported. The PostgreSQL build and recovery process
  must be verified separately before any approved clinical pilot.
