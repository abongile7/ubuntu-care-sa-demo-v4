# Emergency intake network — training sandbox

Open /emergency-intake via the banner on /journey after signing in as admissions, nurse, doctor or paramedic. This is a separate scenario rehearsal, not a shared or persisted extension of the original encounter database. Do not enter real information.

## Demonstration

1. Select unidentified ambulance patient, known ambulance patient or unidentified walk-in. A synthetic temporary reference appears immediately. Advance through dispatch, scene, transport, ED handover, triage and active care; walk-ins start at triage.
2. Select a fictional receiving facility and illustrative ETA. During transport or handover, send a local pre-alert and simulate receipt. Structured incident, observations and treatment fields explicitly indicate missing information rather than assuming normal findings.
3. As admissions or a clinician, select a mock fingerprint, facial biometric or document method and a fictional documented access basis. Exercise single candidate, ambiguous, no-match and unavailable outcomes. No camera, scanner or external request is made. A single candidate still requires independent review; the original temporary encounter reference remains.
4. As a clinician, after confirmation, retrieve two source-labelled synthetic summaries. Admissions and ambulance roles cannot display the clinical summaries in the UI. These fixtures are not confidential data and are shipped in the client bundle; client UI checks are not a production authorisation boundary.
5. Demonstrate that care continues with no identification or network service. Reload resets the scenario. The event list is not a persistent clinical audit.

## Reference and production design

- The Pitt, ER, Chicago Med and Grey's Anatomy: use as UX inspiration for quick handovers, a single ED workboard and clear team responsibilities; not clinical protocols. See https://news.harvard.edu/gazette/story/2026/02/how-realistic-is-the-pitt/ and https://pmc.ncbi.nlm.nih.gov/articles/PMC12541108/.
- Adopt clinically reviewed structured EMS handover and locally approved triage protocols. Add time-stamped observations, treatments and receiving-team acknowledgement with offline retry and idempotency.
- Patient matching: https://hl7.org/fhir/patient-operation-match.html and https://www.hl7.org/fhir/uv/ips/ . Use authorised HPRS/HPRN and facility-specific identifiers, a master patient index, independently reviewed candidate resolution, provenance and reconciliation. Prefer source-labelled minimum emergency summaries over unbounded chart access.
- Home Affairs verification service: https://www.gov.za/news/media-statements/home-affairs-upgrades-critical-digital-verification-system-24-mar-2025 . This is evidence of verification capability, not permission or evidence of a hospital one-to-many unknown-person search API. Request formal confirmation of permitted modalities, purpose, eligibility, sandbox, and whether unknown-person identification is supported. Do not store raw biometric images or templates in UbuntuCare. No live biometric integration is implemented.
- National Health Act section 5: https://source.acts.co.za/national-health-act-2003/5__emergency_treatment.php . Emergency treatment must not depend on identity, consent to data sharing or funding. Legal review of POPIA, biometric processing and National Health Act confidentiality/access provisions is required before any real-data pilot; the emergency exception in the UI is a fictional approval, not a legal determination.
- Future work: durable temporary encounters without required identity; facility tenancy and assignment; server-side permissions; independently authorised identity and clinical-record exchange; supervised duplicate reconciliation preserving encounter history; purpose/consent and time-limited break-glass review; immutable audit; secure wristbands; offline EMS queue; clinical validation; approved API contracts and threat model. Existing clinical and claims routes are unchanged.
