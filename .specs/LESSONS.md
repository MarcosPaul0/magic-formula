# LESSONS - auto-maintained by scripts/lessons.py

> Machine-owned. Do NOT hand-edit. Changes are overwritten on the next `lessons.py` write.
> Canonical state lives in `.specs/lessons.json`. Edit lessons only via the script.
> promote_threshold=2 distinct features · window_days=45 · quarantine_threshold=2

## Confirmed (load these at Plan/Checks)

Corroborated across multiple features. Safe to apply as guidance.

_none_

## Candidates (under observation - do NOT load as guidance yet)

Seen once or not yet corroborated. Tracked, not trusted.

### L-001 - Prove each architecture rule with a fixture from every layer it must catch, not from a single source layer
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `dependency-cruiser` · harmful: 0
- features: e0-fundacao
- evidence: verification.md ARCH-05 / C55 (dependency-cruiser)
- last seen: 2026-10-30T21:36:18Z

### L-002 - Assert runtime configuration on the running server, not only on the parsed config default
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `api-bootstrap` · harmful: 0
- features: e0-fundacao
- evidence: verification.md API-12 / C35 (api-bootstrap)
- last seen: 2026-10-30T21:36:18Z

### L-003 - Reject non-finite values and out-of-range exponents when a numeric value object parses input
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `shared-kernel` · harmful: 0
- features: e0-fundacao
- evidence: verification.md KERN-07 KERN-08 / decimal.ts (shared-kernel)
- last seen: 2026-10-30T21:36:18Z

### L-004 - Validate value object invariants on the results of arithmetic, not only in the public factories
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `shared-kernel` · harmful: 0
- features: e0-fundacao
- evidence: verification.md KERN-13 KERN-14 / local-date.ts (shared-kernel)
- last seen: 2026-10-30T21:36:18Z

### L-005 - Prove a persistence rule through the real write path, not by calling its policy directly in the test
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `import-pipeline` · harmful: 0
- features: e1-ingestao-dados
- evidence: verification.md STM-05 / C13 (import-pipeline)
- last seen: 2026-10-31T03:19:11Z

### L-006 - Verify archive checksums and real sizes when reading untrusted files, because decompression alone accepts altered bytes
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `file-ingestion` · harmful: 0
- features: e1-ingestao-dados
- evidence: verification.md UPL-07 / zip-reader.ts (file-ingestion)
- last seen: 2026-10-31T03:19:11Z

### L-007 - Run parsers and clients against the real source before closing, because reduced fixtures miss its anomalies
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `external-data` · harmful: 0
- features: e1-ingestao-dados
- evidence: real-proof.md / f0fe050 6f5d856 (external-data)
- last seen: 2026-10-31T03:19:11Z

### L-008 - Check every format pattern in a spec against real data before approval
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `external-data` · harmful: 0
- features: e1-ingestao-dados
- evidence: spec.md FCA-04 / ef75b3c (external-data)
- last seen: 2026-10-31T03:19:11Z

### L-009 - When a hash covers several inputs, test a change to each input alone while the others stay identical
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `hashing` · harmful: 0
- features: e3-ranking
- evidence: C18 ranking-content.serializer.ts:68 (hashing)
- last seen: 2026-11-16T14:08:57Z

### L-010 - Each check's proof must select a test that asserts the exact value its criterion names, not a sibling test under another requirement ID
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `exporters` · harmful: 0
- features: e3-ranking
- evidence: C63 csv-ranking.exporter.ts:40 (exporters)
- last seen: 2026-11-16T14:08:57Z

### L-011 - Assert the value of a stored Decimal against its formula, never only its sign
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: e3-ranking
- evidence: C14 calculate-ranking.use-case.spec.ts:118 (tests)
- last seen: 2026-11-16T14:08:57Z

### L-012 - A formatting criterion is proven for every format it lists (date, decimal with cents, percent, money), each with an asserted rendered string
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `web` · harmful: 0
- features: e3-ranking
- evidence: C46 ranking-table.test.tsx:274 (web)
- last seen: 2026-11-16T14:08:57Z

### L-013 - Write the adaptation marker verbatim as [Adaptação B3], never the short [Adaptação]
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `comments` · harmful: 0
- features: e3-ranking
- evidence: magic-formula.ranker.ts:67 (comments)
- last seen: 2026-11-16T14:08:57Z

### L-014 - Prove a bound from both sides: one case just inside it is accepted, one just outside is refused
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: e4a-plano-lotes
- evidence: C4 mutation MAX_BUILD_UP_MONTHS-2 (tests)
- last seen: 2026-11-16T18:45:02Z

### L-015 - When a rule floors a quotient, include an example whose fractional part is 0.5 or more so rounding and flooring differ
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: e4a-plano-lotes
- evidence: C36 mutation Math.round (tests)
- last seen: 2026-11-16T18:45:02Z

### L-016 - Prove a count or total where it is computed (domain or API), not only on the screen that renders a canned value
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `tests` · harmful: 0
- features: e4a-plano-lotes
- evidence: C63 mutation deviations.filter(SKIPPED) (tests)
- last seen: 2026-11-16T18:45:02Z

### L-017 - Before approving an E2E criterion with a concrete count, check the fixtures can produce that count with the default parameters
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `e2e` · harmful: 0
- features: e4a-plano-lotes
- evidence: C75 WEB-07 (e2e)
- last seen: 2026-11-16T18:45:02Z

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
