/** Message lifetimes, including uncertain saves, independent of DOM rendering. */
export function createRequests(worker, { onUncertain, onFailure, schedule = setTimeout, unschedule = clearTimeout, timeout = command => ["ask", "compile"].includes(command.op) ? 11 * 60 * 1000 : 90000 } = {}) {
  const pending = new Map(), paused = new Set(); let sequence = 0, failure = null;
  const terminal = error => {
    if (failure) return;
    error.code ??= "TERMINAL"; failure = error;
    const waiting = [...pending.values(), ...paused]; pending.clear(); paused.clear();
    for (const request of waiting) { unschedule(request.timer); request.reject(error); }
    onFailure?.(error);
  };
  const send = (command, progress) => {
    if (failure) return Promise.reject(failure);
    if (!worker) return Promise.reject(Error("The library worker is unavailable"));
    const requestId = ++sequence;
    return new Promise((resolve, reject) => {
      const request = { command, progress, resolve: value => { paused.delete(request); resolve(value); }, reject: error => { paused.delete(request); reject(error); } };
      request.timer = schedule(() => terminal(Error("The library stopped responding. Keep unsaved text, then reload to check saved work.")), timeout(command));
      pending.set(requestId, request);
      try { worker.postMessage({ requestId, command }); } catch { terminal(Error("The library worker is unavailable. Keep unsaved text before reloading.")); }
    });
  };
  const receive = data => {
    const request = pending.get(data.requestId); if (!request) return;
    if (data.progress) { request.progress?.(data.progress); return; }
    pending.delete(data.requestId); unschedule(request.timer);
    if (data.code === "UNCERTAIN") {
      paused.add(request);
      onUncertain?.({ command: request.command, operationId: data.operationId, request });
    } else if (data.error) { const error = Error(data.error); error.code = data.code; request.reject(error); }
    else request.resolve(data.result);
  };
  return { send, receive, terminal };
}
