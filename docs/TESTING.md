# Testing

## Automated checks

Run from the repository root with Odin `709b1cf`:

```sh
odin run build.odin -file -- test
odin run build.odin -file -- build
odin run build.odin -file -- test-browser
```

Stop an existing preview before rebuilding. Native tests enforce memory
tracking, bad-memory failures, deterministic seeds, vetting and warnings as
errors. The build packages the current Wasm, browser assets and licence notices
without installing tools. For tooling changes, also check usage and cross-target
compilation:

```sh
odin run build.odin -file -- --help
odin check build.odin -file -target:windows_amd64 -vet -warnings-as-errors
odin check build.odin -file -target:darwin_arm64 -vet -warnings-as-errors
```

Cross-compilation does not establish runtime acceptance. Confine compiler
temporary/cache directories to the repository.

The browser command prints a temporary `/tests/` URL. Open a fresh private
window, choose **Run checks**, and inspect the embedded app. The suite refuses
existing library data and uses synthetic sources/replies without contacting
models. It requires no Node runner. A running server alone is not a browser
pass.

## Coverage

- Intake preserves immutable text/Markdown/caption originals, Unicode, duplicate
  metadata, exact UTF-16 spans, timing and attribution through publication and
  tar.
- Compilation/Ask check bounds, corrections, unknown/legacy evidence, stale
  context, primary proof, findings/briefs and unchanged data on failure;
  default-context grouping must reach publication.
- Drafts and Include all exercise serialized autosave, newer edits after older
  acknowledgements, conflicts, saved/local comparison, receipt recovery and
  focus.
- Storage/restore check atomic revisions/before images, receipts, inspected
  replacement and cross-library guards.
- Connections cover independent evidence, isolated pages, tentative/published
  distinctions, Keep/Remove, stale leads, complete lists and stable geometry.
- Worker/provider/helper checks cover early boot, cancelled/late requests,
  persistent errors, model selection, bounded subprocesses, partial URL batches,
  explicit retries and session/origin/request-owned cancellation.

Tests belong beside Odin source or in [tests/browser](../tests/browser).
[Operating limits](ARCHITECTURE.md#operating-limits) are refusal boundaries;
changing them requires meaningful boundary and existing-data checks.

## Browser and manual acceptance

Use disposable synthetic libraries. Never replace a personal library for a
check.

- Navigate by keyboard and an actual screen reader. Check labels, visible focus,
  modal return, persistent save/error/progress status and return from evidence.
- Check 320px reflow, 200% text, actual 400% browser zoom, contrast, light/dark,
  forced colours and reduced motion, including long/empty/loading/error states.
- Save, edit, reload and restart. Exercise two tabs, stale drafts, lost/late
  acknowledgements, uncertain receipts, cancellation, library replacement and
  unsaved forms. No newer input or foreign-library write may be lost.
- Inspect sparse/dense graphs, isolated pages, both endpoints, complete lists,
  non-drag pan/zoom and viewport/focus retention after navigation and
  Keep/Remove.
- Exercise quota/storage failure and backup download/inspection/restore,
  including Unicode captions and old format-2 records. Browser restart, OS
  restart and power loss are separate qualification cases.

For optional URL intake, run `local` at the stable origin described in the
[README](../README.md#youtube-urls). `check-video` accepts a shell-quoted public
video URL and optional caption language, without opening a library or model.
Check missing captions/language, duplicates, playlist limits, incomplete lists,
partial completion, helper restart, cancellation during retrieval/save and
actual Windows/macOS descendant cleanup. Source files and captions must retain
exact bytes, precision, overlaps and legitimate repeats. No
cookies/config/plugins/proxy or remote acquisition service should be introduced
by a test.

Use a separate research library for explicit endpoint/model/context trials.
Check omissions, caveats, support, duplication and connections against the
original source. Citation matching does not establish quality. The optional
[capture trial](../tests/browser/capture.html) samples loaded YouTube DOM; it
does not qualify whole-video coverage or integrated cue provenance.

## Recorded verification and limits

Latest recorded evidence, 2026-12-11:

| Check                    | Result and scope                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Native Odin suite        | 90 tests passed with memory enforcement                                                                            |
| Portable Wasm workflows  | 14 cases passed in an independent module harness; not a browser-rendering result                                   |
| Worker/provider adapter  | Referenced answers, bounded correction, explicit save and cancellation passed with a thread bridge/in-memory store |
| Actual browser           | An earlier 24-case replay passed; the expanded 28-case suite awaits a complete rendered replay                     |
| Local URL import and Ask | User-reported successful use; exact latest model/browser configuration unrecorded                                  |

The loopback preview was blocked by sandbox permissions during agent validation.
Broad browser/OS support, manual accessibility, independent offline egress
blocking, large-library performance, playlists and production model quality
remain unqualified. A real-transcript quality audit found omissions and
under-supported claims, so successful mechanics do not justify a general
research-quality claim. No Go parity, WCAG conformance or measured productivity
improvement is claimed.
