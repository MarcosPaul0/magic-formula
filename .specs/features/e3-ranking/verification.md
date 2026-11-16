# E3 — Ranking da Fórmula Mágica verification

**Verdict**: FAIL
**Mutations**: 7 - probed C1, C4, C5, C9, C18, C63, C68
**Proofs**: `proofs.md` at bb3ef05
**Verifier**: independent sub-agent (author != verifier)

Own examples (throwaway, deleted, all passed at bb3ef05): RNK-01/RNK-05 with n = 7 and equal ROCs written `0.30`, `0.3`, `0.300000` (positions 1,1,1,4,5,6,7; deciles 2,3,5,6,8,9,10); RNK-09 with 35 `ebit_negativo` rows at the top of 65 (Top 30 = final positions 36..65); CMP-01 against an empty snapshot in both directions.

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| The content hash can drop the parameters and no test fails: a parameter change that leaves the rows and memory text unchanged (e.g. `minDailyLiquidity` or `maxStatementAgeDays` that excludes nobody) would reuse the old snapshot with the old stored parameters, against the hash decision in the spec and SNP-06 | mutation `['parameters', parametersOf(...)] -> ['parameters', 'ignored']` in `ranking-content.serializer.ts:68` not killed by C18; the only parameter change tested (`includeLeasesInDebt`) also changes the memory formula text, so the hash moves anyway | add a SNP-06 case that changes a parameter which leaves every row identical and assert 201, a new id and a different `contentHash` (or a serializer spec asserting two contents differing only in parameters hash differently) || 5e243a1 - new SNP-06 test changes only `minDailyLiquidity`, asserts 201, new id, new hash, identical rows; C18 kills the mutation |
| C63 (EXP-04) proof does not hold decimal comma, 2 places or `DD/MM/AAAA`: the `-t "EXP-04"` tests only check BOM, CRLF, content type and quoting | mutation `percent ... PERCENT_PLACES -> 1` in `csv-ranking.exporter.ts:40` not killed by C63; `16,67` and `30/06/2026` are asserted only in an EXP-03 test (`csv-ranking.exporter.spec.ts`, "writes the row values...") | add an EXP-04 test asserting a percent `16,67`, money `10040,00` and a date `30/06/2026` in a data row (or name the EXP-03 row test in C63's proof) || 80dc3a7 - new EXP-04 test asserts `16,67`, `3,00`, `510,25` and `30/06/2026` in a data row; C63 kills the mutation |
| C14 (SNP-02) asserts EY only as positive, not its value | `calculate-ranking.use-case.spec.ts:118` - `expect(first?.earningsYield.isPositive()).toBe(true)` | assert the exact stored EY decimal string, as is done for ROC (`'0.6'`) || 449315a - SNP-02 now asserts EY = EBIT LTM 600 ÷ the stored EV, and the memory step equal to it (spec rule, not the opaque quotient string); C14 |
| C46 (WEB-19) does not prove dates `DD/MM/AAAA` nor a decimal number `1.234,56`; it checks `16,67%`, `R$ 1.234,50` and the integer `1.234` | `ranking-table.test.tsx:274-288` | add assertions for a date rendered by the ranking screen (header data-base) and a non-integer number with thousands and decimal separators, under the WEB-19 name || 3a90868 - WEB-19 test in `ranking-header.test.tsx` asserts `05/03/2026` and `R$ 1.234.567,89/dia`; C46 proof now runs both files |
| Adaptation marker not verbatim: AGENTS.md requires `// [Adaptação B3]` for decisions not in the book | `magic-formula.ranker.ts:67` - `* [Adaptação] Os desempates não estão no livro...` | change to `[Adaptação B3]` || 0f1b543 - marker changed to `[Adaptação B3]` |
