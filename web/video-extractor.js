import { toBase64 } from "./engine.js";

/** Small adapter for the pinned upstream worker protocol; policy stays in Odin. */
export function createCaptionReader(engine, call, language) {
  let lastInfo;
  const inspect = (op, args) => engine.command({ op, language, ...args }).result;
  async function execute(method, inputUrl) {
    const input = inspect("youtube-input", { inputUrl });
    if (method === "capture" && input.kind !== "video") throw Error("Import one confirmed video at a time");
    const info = method === "capture" && lastInfo?.url === input.url ? lastInfo.info : await call("extractInfo", { url: input.url, options: input.options });
    lastInfo = null;
    const metadata = JSON.stringify(info);
    if (typeof metadata !== "string" || new TextEncoder().encode(metadata).length > 4 * 2 ** 20) throw Error("The video information exceeds the supported limit; nothing was truncated");
    if (method === "discover" && input.kind === "playlist") { inspect("youtube-playlist", { inputUrl: input.url, metadata }); return { metadata }; }
    const capture = inspect("youtube-video", { inputUrl: input.url, metadata });
    if (method === "discover") { lastInfo = { url: input.url, info }; return { metadata }; }
    const files = await call("download", { url: info, options: input.options });
    if (!Array.isArray(files) || files.length !== 1 || files[0].name !== capture.file_name || !(files[0].data instanceof Uint8Array) || files[0].data.byteLength > 512 * 1024) throw Error("The extractor did not return one supported caption file of up to 512 KiB");
    const original = toBase64(files[0].data);
    engine.command({ op: "inspect-intake", title: capture.title, fileName: capture.file_name, sourceUrl: capture.url, language: capture.language, captionOrigin: capture.origin, original });
    return { metadata, fileName: capture.file_name, original };
  }
  return { discover: inputUrl => execute("discover", inputUrl), capture: inputUrl => execute("capture", inputUrl) };
}
