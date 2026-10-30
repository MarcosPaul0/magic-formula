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

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
