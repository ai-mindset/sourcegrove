import { createEngine } from "./engine.js";
import { openStore } from "./storage.js";
import { check, models, generate } from "./provider.js";

globalThis.window = globalThis; // Official Odin runtime's global, no DOM is used.
let store, engine, wasm, initialized = false, opening = null, mutation = Promise.resolve(), active = null, preview = null;
const findings = new Map();
const uuid = () => crypto.randomUUID();
const fresh = command => ({ id: uuid(), now: new Date().toISOString(), ...command });
const hash = async value => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(value))))].map(byte => byte.toString(16).padStart(2, "0")).join("");
const sequential = action => { const next = mutation.then(action); mutation = next.catch(() => {}); return next; };
async function reload() { const snapshot = await store.snapshot(); engine.load(snapshot.files, snapshot.revision); return snapshot; }
async function execute(command) {
  const fingerprint = await hash(command);
  if (command.id) {
    const prior = await store.receipt(command.id);
    if (prior) { if (prior.fingerprint !== fingerprint) throw Error("This operation identity belongs to different input"); await reload(); return prior.result; }
  }
  const output = engine.command(command);
  if (!output.writes) return output.result;
  try {
    const saved = await store.commit(output, fingerprint);
    if (saved.replayed) await reload(); else engine.command({ op: "commit", id: output.id, revision: saved.revision });
    return saved.result;
  } catch (error) {
    engine.command({ op: "abort" });
    // Restore a known durable snapshot even after a lost acknowledgement.
    try { await reload(); } catch { initialized = false; }
    throw error;
  }
}
async function openLibrary() {
  if (initialized) return;
  // Keep the message handler registered synchronously. A top-level await here
  // can lose the first boot message while the runtime module is still loading.
  await import("./odin.js");
  store ??= await openStore();
  if (!wasm) {
    const response = await fetch("./sourcegrove.wasm", { cache: "no-cache" });
    if (!response.ok) throw Error("The application engine could not be downloaded. Reload the page to try again.");
    wasm = new Uint8Array(await response.arrayBuffer());
  }
  engine = await createEngine(wasm);
  const snapshot = await reload();
  if (!snapshot.files.size) await execute(fresh({ op: "init", vaultId: uuid(), title: "Your library" }));
  initialized = true;
}
async function ready() {
  if (initialized) return;
  opening ??= openLibrary().finally(() => { opening = null; });
  return opening;
}
function cancel() { active?.abort(); }
async function modelTask(message, notify) {
  if (active) throw Error("Finish or cancel the current assistant task first");
  const controller = new AbortController(); active = controller;
  try {
    const captured = engine.command({ op: "status" }).result;
    if (message.vaultId !== captured.id) throw Error("The open library changed; reopen the intended library before asking your assistant");
    const profile = await store.settings(); if (!profile) { const error = Error("Set up your assistant once to continue"); error.code = "SETUP"; throw error; }
    const checked = await check(profile, controller.signal);
    const taskId = uuid(), command = fresh({ ...message, vaultId: captured.id, inputBudget: checked.inputBudget, expectedRevision: captured.revision });
    if (command.op === "compile") command.responses = [];
    const deadline = Date.now() + 10 * 60 * 1000;
    for (let count = 0; count <= 128; count++) {
      controller.signal.throwIfAborted();
      if (Date.now() > deadline) throw Error("This assistant task reached its ten-minute limit");
      const output = await sequential(() => engine.command(command));
      if (!output.request) {
        if (controller.signal.aborted) { engine.command({ op: "abort" }); throw Error("Cancelled; no new proposal was saved"); }
        if (output.writes) return await sequential(async () => {
          if (controller.signal.aborted) { engine.command({ op: "abort" }); throw Error("Cancelled; no new proposal was saved"); }
          try { const saved = await store.commit(output, await hash(command)); engine.command({ op: "commit", id: output.id, revision: saved.revision }); return saved.result; }
          catch (error) { engine.command({ op: "abort" }); await reload(); throw error; }
        });
        if (command.op === "ask") {
          findings.set(taskId, { ...command, ...checked, taskId, op: "save-answer" });
          while (findings.size > 8) findings.delete(findings.keys().next().value);
          return { ...output.result, taskId };
        }
        return output.result;
      }
      command.capture = output.capture;
      if (command.op === "ask" && output.answerCorrection === true) command.answerCorrection = true;
      notify({ stage: output.request.role, request: count + 1 });
      const reply = await generate(checked, output.request, controller.signal);
      if (command.op === "ask") command.response = reply;
      else command.responses.push({ ...output.request, reply });
    }
    throw Error("The assistant exceeded its bounded request count");
  } finally { if (active === controller) active = null; }
}
async function dispatch(message, notify) {
  await ready();
  switch (message.op) {
    case "boot": return { ...(engine.command({ op: "status" }).result), assistant: !!(await store.settings()) };
    case "reload": return sequential(async () => { await reload(); return engine.command({ op: "status" }).result; });
    case "outcome": return sequential(async () => { const saved = await store.receipt(message.operationId); await reload(); return saved ? { saved: true, result: saved.result } : { saved: false }; });
    case "settings": return store.settings();
    case "video-settings": {
      const current = await store.settings(undefined, "local-video"), previous = current ?? await store.settings(undefined, "video");
      try { return { language: engine.command({ op: "youtube-language", language: previous?.language ?? "en" }).result }; }
      catch { return { language: "en" }; }
    }
    case "configure-video": {
      const profile = { language: engine.command({ op: "youtube-language", language: message.profile?.language }).result };
      await store.settings(profile, "local-video"); return profile;
    }
    case "models": return models(message.endpoint);
    case "configure": { if (active) throw Error("Finish or cancel your assistant task before changing models"); const profile = await check(message.profile); await store.settings(profile); return profile; }
    case "compile": case "ask": return modelTask(message, notify);
    case "save-finding": case "brief": {
      const finding = findings.get(message.taskId); if (!finding) throw Error("This answer is no longer in memory. Ask the question again.");
      return sequential(() => execute(fresh({ ...finding, id: message.id ?? uuid(), now: message.now ?? new Date().toISOString(), op: message.op === "brief" ? "save-brief" : "save-answer", title: message.title })));
    }
    case "backup": return sequential(() => ({ data: engine.exportArchive() }));
    case "inspect-backup": return sequential(async () => {
      if (active) throw Error("Finish or cancel the assistant before inspecting a backup");
      preview = null;
      const candidate = await createEngine(wasm), summary = candidate.importArchive(new Uint8Array(message.data));
      preview = { candidate, token: uuid(), baseRevision: engine.command({ op: "status" }).result.revision };
      return { ...summary, token: preview.token };
    });
    case "restore": return sequential(async () => {
      if (active || !preview || preview.token !== message.token || message.confirmation !== "REPLACE THIS LIBRARY") throw Error("Inspect the backup and confirm REPLACE THIS LIBRARY");
      const candidate = preview, files = candidate.candidate.files();
      await store.replace(files, candidate.baseRevision); preview = null; findings.clear(); await reload();
      return engine.command({ op: "status" }).result;
    });
    default: return sequential(() => execute(message));
  }
}
self.onmessage = event => {
  const { requestId, command } = event.data;
  if (command.op === "cancel") { cancel(); return; }
  const notify = progress => self.postMessage({ requestId, progress });
  dispatch(command, notify).then(result => self.postMessage({ requestId, result })).catch(error => self.postMessage({ requestId, error: error?.name === "AbortError" ? "Cancelled; no new proposal was saved" : error?.message ?? "This operation could not finish", code: error?.id ? "UNCERTAIN" : error?.code, operationId: error?.id }));
};
