# Architecture

## Implementation boundaries

| Location                                        | Responsibility                                                        |
| ----------------------------------------------- | --------------------------------------------------------------------- |
| `src/core/`, `src/wasm/`                        | Library operations, validated write plans and bounded Wasm ABI        |
| `src/model/`, `src/portable/`                   | JSON/Unicode, Markdown, citations, records and history                |
| `src/transcript/`, `src/youtube/`               | Caption parsing, provenance, URL and extractor metadata validation    |
| `src/compiler/`, `src/research/`, `src/layout/` | Compilation, cited answers and deterministic graph layout             |
| `web/`                                          | Semantic DOM, workers, IndexedDB, Fetch, file selection and downloads |
| `tools/`, `build.odin`                          | Odin build/tests, static preview and optional local retrieval         |

The core needs no native companion or AI endpoint. JavaScript handles browser
APIs and some orchestration. Register workers before async loading; share
initialisation. Persistent records/plans own memory across command-arena resets.
The build copies the official Wasm JavaScript runtime unmodified and includes
[licence notices](../NOTICE.md).

## Authoritative data and transactions

The current library is a portable format-2 file tree committed to IndexedDB:

| Record                                           | Meaning                                               |
| ------------------------------------------------ | ----------------------------------------------------- |
| `vault.json`, `schema.md`                        | Library identity and compilation policy               |
| `sources/`                                       | Canonical text, metadata and immutable original bytes |
| `notes/`                                         | Reviewed Markdown and citation metadata               |
| `reviews/`                                       | Proposals, saved edits, decisions and versions        |
| `history/`                                       | Operation-bound before/after images and undo          |
| `research-answers.json`, `connection-leads.json` | Saved findings and tentative leads                    |
| `queues/`, `discoveries/`, `legacy/`             | Preserved compatibility bytes, not executed           |

Keep originals byte-for-byte; separate canonical text. Hashes, page
IDs/revisions and UTF-16 spans are authoritative. Preserve caption precision,
overlaps, repeats, speakers, language and origin; validate mappings on
reload/restore. External YouTube seeks use approximate whole seconds.

Odin validates the projected tree; IndexedDB atomically checks revisions/before
images and commits files plus a receipt. Conflicts retain local input; uncertain
saves resolve their original receipt without blind retries. Publication checks
saved decisions, exact count and current policy/page/evidence revisions. Undo
refuses conflicting later changes.

Backup excludes private settings, receipts and derived indexes. Tar restoration
validates a separate Wasm preview, refuses unsafe paths, links, duplicates and
invalid sizes/hashes/spans, then requires explicit replacement at the inspected
library revision. Transaction abort preserves the previous library. Restore is
replacement, not merge or original-Go migration.

## Compilation, answers and connections

Compilation extracts claims, groups findings, integrates pages and prepares
proposals. Exact unique quotes establish spans. Reserve capacity for one
complete-chunk correction of absent/repeated quotes or empty extraction, and one
complete-batch grouping correction. Invalid retries create no partial review.

Ask selects reviewed claims and assigns request-local references such as `E1`.
The model returns paragraphs with supporting reference IDs. Odin derives each
citation's claim from its paragraph and resolves the retained quote, page
revision and primary-source proof. Unknown references share one same-context
correction; invalid structure, bounds, changed context and transport failures
refuse. Legacy exact responses remain readable. Saved findings retain canonical
citations and hash the actual request and response; temporary references are not
portable data. Provenance checks do not establish semantic support or
information coverage.

Current connections use bounded lexical matches between independent cited
passages. Similarity is advisory. Kept leads remain tentative and cannot publish
Wiki links. Graph geometry supports navigation independently of proposed
relationships.

## Browser and local boundaries

Browser APIs: WebAssembly, module workers, IndexedDB, Web Crypto, Fetch and
dialogs. Only assets enter the service-worker cache; updates await closed tabs.
Qualify quota, eviction, privacy modes and each OS. Wasm retains browser
restrictions.

The development preview serves preloaded, allowlisted static assets on numeric
loopback with exact Host/Origin checks and bounded connections/headers/timeouts.
Only explicit `local` mode adds acquisition endpoints. Session tokens and
request IDs bind retrieval and cancellation to one owned job. The helper cannot
read libraries, backups or models; Odin revalidates returned metadata and VTT
before browser storage commits.

Installed yt-dlp uses caption-only arguments without config, cookies, plugins,
inherited proxies or remote downloads. The supervisor cleans owned descendants
on completion/timeout/cancel; qualify each OS separately. Public
relays/Invidious are not local extraction. Browser extractor candidates remain
inactive.

## Interaction contract

Keep **Library** and **Connections** as the two main destinations. Ask, Review
and Settings are contextual. Use semantic controls, labelled inputs, visible
keyboard focus and concise status/error messages; keep implementation choices
out of normal flows. Colours, dimensions and responsive rules are defined in
[web/style.css](../web/style.css).

Serialize autosave; old acknowledgements cannot mark newer edits saved.
Conflicts retain local text for comparison. Include all preserves edits without
publishing. Keep assistant status, Cancel and unread results accessible.
Navigation and late replies/modal events preserve drafts, focus, library
identity, scroll and graph viewport. Provide complete graph lists/non-drag
controls. Keep timing outside selectable citation text and model discovery
explicit; failed refreshes retain valid selections. See
[manual checks](TESTING.md#browser-and-manual-acceptance).

## Operating limits

These bounds refuse oversized work; they are not measured capacity promises.

| Area                            | Limit                                                                             |
| ------------------------------- | --------------------------------------------------------------------------------- |
| Portable library                | 128 MiB, 10,000 files, 25 MiB per retained file                                   |
| Library records                 | 1,000 sources, 500 pages, 1,000 reviews, 4,000 Wiki relationships                 |
| Saved collections               | 128 findings; 1,000 leads; 4 MiB per collection                                   |
| Text/Markdown/caption intake    | 512 KiB, valid UTF-8                                                              |
| Captions                        | 4,000 cues, 10,000 inline marks, 100 attributions/source; 40 cues/reader response |
| URL intake                      | 100 videos, 4 MiB extractor metadata, 512 KiB VTT/video                           |
| Commands/write plans; tar input | 16 MiB; 140 MiB archive bound                                                     |
| Ask                             | 30 paragraphs/references, 2,000 UTF-16 units/paragraph, 10,000 units/answer       |
| Model transport                 | 15-second checks; 120-second generation requests                                  |
| Compilation                     | 128 calls and ten minutes, also subject to per-request limits                     |

The target is a 16–32 GB laptop; large-library performance and an overall memory
budget remain unqualified. Source constants are authoritative when changing
limits.

## Targets and adoption gates

| Area         | Current                                            | Target                                                   |
| ------------ | -------------------------------------------------- | -------------------------------------------------------- |
| Storage      | IndexedDB                                          | One SQLite database; sqlite-vec is a candidate           |
| Retrieval    | Lexical ranking                                    | Embedding → ANN → ColBERT reranking → LLM curator        |
| Generation   | Checked local Ollama-native API                    | OpenAI-compatible, capability-aware local/paid adapters  |
| Distribution | Odin/Wasm with separate browser assets             | One application Wasm module and a smaller browser bridge |
| Intake       | Text/Markdown/captions, optional native URL helper | Qualified local browser PDF extraction                   |

Prefer Odin's stdlib, then maintained C/C++ via a small ABI; keep browser APIs
in the host bridge. Qualify Wasm linking, ownership, licences, cancellation and
resource use. SQLite needs restart/quota/interruption/multi-tab and
snapshot/old-tar checks before migration. Exact KNN cannot qualify ANN, nor
pooled embeddings ColBERT: validate token inference, tokenizer, projection,
masks, Unicode and retrieval quality.

Hosted support needs explicit selection, capability/CORS/auth checks and
credential lifetime rules. Explain when evidence leaves the device. Never ship a
shared key, invent a model digest or equate chat plans with API credentials.
Current code uses loopback Ollama; navigation never starts provider calls,
downloads or cloud fallback.
