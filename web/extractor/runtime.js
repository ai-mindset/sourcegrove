// Pinned optional runtime, loaded only in the isolated extractor origin.
// This bootstrap avoids constructing a cross-origin Worker from a CDN module.
try {
  await import("https://cdn.jsdelivr.net/npm/@project516/yt-dlp-wasm@0.7.0/src/worker.mjs");
  self.postMessage({ type: "runtime-ready" });
} catch { self.postMessage({ type: "runtime-unavailable" }); }
