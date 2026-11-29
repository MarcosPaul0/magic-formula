# E1 ingestão de dados verification

**Verdict**: FAIL
**Mutations**: 5 - probed C5, C12, C13, C53, C58 (4 killed, 1 not: C13)
**Proofs**: `proofs.md` at d20e760 (HEAD c5f5691 only adds docs); the mutations ran through `mutate.py`, so `check_proofs.py --mutations` still has to be run to record them
**Verifier**: independent sub-agent (author != verifier)

## Real sources

- END-02: `real-proof.md` records the full update against the real sources, 10 sources `SUCCEEDED` in 103 s, repeat all `NOT_MODIFIED` in 7 s, WEGE3 2026-10-27 close 46.16 and volume 1003920441, WEG account 3.05 = 3805395000. Not rerun here (no real network). Ibovespa and the sector sheet were not exercised against a source, as that file says.
- PERF-01: `real-proof.md` records ITR 2026 on an empty database at 11.5 s total (10.0 s import) and 382 MiB peak RSS, against 3 min and 1.5 GB. Measured with a Python wrapper over `getrusage`, because `/usr/bin/time` is not on the machine. Not rerun here.

## Own examples

- DL-02: 8 simultaneous `POST /updates` gave one 202 and seven 409. Holds.
- Upload names `../../evil.csv` and `..\..\evil.csv` were stored as `evil.csv` inside the preview folder; `..` gave 400. Holds.
- A ZIP with one flipped byte and a ZIP with a false size were both accepted: see the first finding.

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| Major - STM-05 is not held through the real import path: a stored version can stay `is_current` beside the new one and no test fails | mutation `reconcile(stored, incoming)` -> `reconcile([], incoming)` in `import-pipeline.ts:135` not killed by the whole `int` project, also with the module cache off; `financial-statement-repository.int-spec.ts:42` calls the policy itself, and `import-file.int-spec.ts:139` never imports a second version | integration test: import a file with v1, then a file with v2, through `ImportFileUseCase`; assert v1 kept, not current, and v2 current | 2c6bb24 - C96 |
| Major - UPL-07: a corrupted ZIP is accepted when the deflate or stored data still reads; CRC is never checked and `validateEntrySizes` is off | `zip-reader.ts:52`. Throwaway run: fixture COTAHIST rezipped stored with one byte flipped in WEGE3 PREULT, CRC untouched, `CotahistParser` returned ok with close `86.16` instead of `46.16`. A second ZIP declaring 100 bytes more than it holds returned ok with 1 quote | compare CRC-32 and real size with the central directory at the end of each entry and fail with `ZIP_CORRUPTED` | 57dcf47 - C97 |
| Medium - a failed `runs.save` strands the run in `RUNNING`, and every later update gets 409 until a restart | by reading: `process-import-run.use-case.ts:78-92` saves outside the per-source `try`; `launch-import-run.use-case.ts:22-27` only logs the crash. Not reproduced | mark the run failed in the crash path, with a test using a failing repository | cce8919 - C98 |
| Medium - a ticker dropped from a newer FCA stays `is_active = 1`, against the spec's "a última importação vence" for FCA | by reading: `prisma-market-records.repository.ts:36` only upserts, and no test imports a second FCA. Not reproduced | decide the rule for absent tickers and test two FCA files in sequence | a9f9154 - C99 |
| Low - DL-10 compares only `host`, so an https source may redirect to `http://` on the same host and the data is read unencrypted | by reading: `http-downloader.ts:112`. Not reproduced, a local test server has no https | refuse a redirect that changes the protocol | 5099c30 - C100 |
| Low - a header-only sector sheet wipes the classification table and records `SUCCEEDED` | by reading: `sector-classification.parser.ts:145` returns an empty list, `prisma-market-records.repository.ts:52` deletes all. Not reproduced | reject a sheet with no issuer as a layout error | ea86d24 - C101 |
| Low - when one daily COTAHIST import fails, the files already downloaded for later days stay in the download folder | by reading: early return at `process-import-run.use-case.ts:158`; only `fetchDays` discards. Not reproduced | discard the remaining files on the early return | a1f6b40 - C102 |
| Low - a 300-character upload name returns a generic 500 and leaves an empty `previews/<id>` folder that the purge never sees | throwaway run: status 500, orphan folder listed. `preview-upload.use-case.ts:53` saves outside the discard `try` | validate name length with a pt-BR message and discard on a failed save | a72353e - C103 |
| Low - uploading a recent daily COTAHIST over older data leaves a gap that updates never fill, and version 1 headers arrive empty, so an as-of date between v1 and v2 finds a document with no lines | by reading: `quote-update.planner.ts:13` starts from the last session (as COT-08 states); `cvm-statement.parser.ts:237` documents the empty versions. Conforms to the spec; needs a decision before E2 | decide with the user: warn on the preview, and state how E2 treats a version with no lines | e2f0b15 - AD-004, no code; awaits the user's decision |
| Low - BEN-03 compounds a list written in the test, not stored points; DL-02 has only a sequential test while `start-import-run.use-case.ts:35` claims simultaneous safety | `update-planners.spec.ts:85`; `data-import-updates.int-spec.ts:140`. Behaviour held in my own run for DL-02 | import the SGS fixture and compound what is stored; add the parallel request test | 2335608 - C104, C105 |
| Low - `as` casts in production code, which `clean-code.md` forbids for silencing the compiler | `file-type.detector.ts:59`, `cvm-csv.reader.ts:63` | type the iteration through a small typed helper, or justify it | 19652df - `pnpm verify` (lint, typecheck) |
