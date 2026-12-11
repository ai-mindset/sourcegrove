# Sourcegrove

A personal research library for collecting sources, developing a cited Wiki and
finding useful connections. Odin compiled to WebAssembly owns the library,
compilation, evidence validation and layout; semantic HTML/CSS and JavaScript
provide the browser interface. Build, test and preview tooling also uses Odin.

The current app imports UTF-8 text, Markdown and VTT/SRT captions. It stores the
library in IndexedDB and optionally uses local Ollama models. Automatic YouTube
URL import needs the optional local helper. PDF intake and hosted AI providers
are not implemented. See [architecture and targets](docs/ARCHITECTURE.md).

## Build and open

Use Odin revision `709b1cf`, including its Wasm linker. From the repository root:

```sh
odin run build.odin -file -- build
odin run build.odin -file -- serve
```

Open <http://127.0.0.1:8080/>. Append a port, such as `serve 9000`, if needed.
Stop the preview before rebuilding. The build acquires no tools or packages;
visitors need only a compatible browser. Static deployment uses `dist/browser/`
over HTTPS; opening the app as a `file:` URL does not support its worker workflow.

For an update, open the page while the new preview is running, let it load, wait
for drafts to save, then close **all Sourcegrove tabs** and reopen the same address.
An update waits for old tabs to close; reloading alone can retain the old version.

## Use your library

1. **Add source**: paste text or choose `.txt`, `.md`, `.markdown`, `.vtt` or `.srt`,
   up to 512 KiB. Caption originals and supplied timing are retained.
2. Read sources and compare the suggested passages. **Keep lead** saves a tentative
   connection; it does not publish a Wiki relationship.
3. Select text and **Use a passage**, or explicitly **Prepare Wiki pages** with
   your configured assistant.
4. Review proposed text. Edits and Include/Leave out choices autosave; wait for
   **Draft saved** before closing. **Include all** selects every proposed change
   while preserving edits. **Publish selected** confirms the exact saved count.
5. **Ask** reviewed pages, inspect the cited evidence, then explicitly save a
   finding or propose a Wiki brief. Temporary answers are not saved automatically.

**Compare saved draft** retains conflicting input; Settings → Publication history
offers guarded undo. **Connections** includes isolated pages and distinguishes
tentative from published links. Check meaning and coverage before approval.

## Save and restore

Your library belongs to this browser and origin. Changing the hostname or port
opens a different library. Browser storage can be cleared or evicted: download
regular tar backups through **Settings → Download backup**.

Restore inspects the archive before requiring explicit library replacement.
Assistant settings and operational receipts are excluded. Unsaved dialogs, model
work and temporary answers do not survive a restart; exported backups supplement
review autosave.

## YouTube URLs

On computers that permit native tools, install yt-dlp and its local JavaScript
runtime yourself. The helper enables Node; neither executable is bundled or
installed by Sourcegrove. If yt-dlp lives in a virtual environment, activate it in
the terminal before starting the helper so both executables are on `PATH`.

After building, stop the static preview and run:

```sh
odin run build.odin -file -- local
```

Open the same <http://127.0.0.1:8080/> address. In **Add source → From a YouTube
video or playlist**, paste the URL, choose the caption language, **Find transcripts**,
inspect the selection and import. A watch URL with a playlist parameter imports
one video; use a playlist URL for the list. The limit is 100 videos. Stop retains
completed imports; retries are explicit.

Retrieval contacts YouTube directly from your computer, without a relay. The
helper cannot open your library or models. Restricted computers can import caption
files with the static app. Keep the helper terminal running; Ctrl+C stops it.

## Local assistant

Use stable Ollama 0.12.6 or newer with an installed model. In **Settings**, enter
its loopback address, click **Find installed models**, choose a model and
**Save assistant**. For an SSH tunnel, the usual address is
`http://127.0.0.1:11434`; `localhost` is normalised to that IPv4 address and
`http://[::1]:11434` supports IPv6 loopback.

If discovery fails, open <http://127.0.0.1:11434/api/tags> in the same browser.
Connection refusal means the listener or tunnel needs attention. Successful JSON
confirms reachability; browser Console errors identify CORS or local-network
blocking from the app. Keep browser security enabled.

Model requests are explicit. Sourcegrove does not acquire models or fall back to
cloud. If another model is using the server heavily, let it finish before retrying
a timeout. See [testing and qualification](docs/TESTING.md) for checks, current
evidence and remaining limitations.

[MIT licence](LICENSE) · [Dependency notices](NOTICE.md)
