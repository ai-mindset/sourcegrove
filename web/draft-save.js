/** Coordinate browser edits with the existing versioned, receipt-backed save. */
export function createDraftSaver({ read, write, onState = () => {}, schedule = setTimeout, unschedule = clearTimeout, delay = 400 }) {
  let edited = 0, saved = 0, pending = null, timer, error = null, stopped = false, result;
  const state = () => ({ dirty: edited !== saved, saving: pending !== null, error });
  const notify = () => onState(state());
  const clear = () => { if (timer !== undefined) unschedule(timer); timer = undefined; };
  const queue = () => {
    clear();
    if (!stopped && !error && edited !== saved)
      timer = schedule(() => { timer = undefined; flush().catch(() => {}); }, delay);
  };
  async function flush() {
    clear();
    if (stopped) throw Error("This review is no longer open");
    if (pending) { await pending; return edited !== saved ? flush() : result; }
    if (edited === saved) return result;
    const submitted = edited, snapshot = read();
    error = null;
    pending = Promise.resolve().then(() => write(snapshot)).then(value => {
      saved = submitted; result = value; return value;
    }).catch(failure => { error = failure; throw failure; }).finally(() => {
      pending = null; notify(); queue();
    });
    notify();
    await pending;
    if (!stopped && edited !== saved) return flush();
    return result;
  }
  return {
    changed() { if (stopped) return; edited++; notify(); queue(); },
    flush,
    state,
    acceptSaved() {
      if (pending || stopped) throw Error("Finish checking the current save first");
      clear(); saved = edited; error = null; notify();
    },
    dispose() { stopped = true; clear(); },
  };
}
