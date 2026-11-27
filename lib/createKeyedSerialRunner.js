/**
 * Runs `task(key)` one at a time, in arrival order. Callers asking for a key whose
 * run hasn't started yet share that run, which is safe because it starts after
 * they arrived. A run that is already in progress is never joined, since its data
 * may predate the caller's request.
 */
function createKeyedSerialRunner(task) {
  let tail = Promise.resolve();
  const notStartedRunsByKey = new Map();

  return function run(key) {
    const existingRun = notStartedRunsByKey.get(key);
    if (existingRun) {
      return existingRun;
    }

    const newRun = tail.then(() => {
      notStartedRunsByKey.delete(key);
      return task(key);
    });
    notStartedRunsByKey.set(key, newRun);

    // A failed run must not block the runs queued behind it.
    tail = newRun.then(
      () => undefined,
      () => undefined
    );
    return newRun;
  };
}

module.exports = { createKeyedSerialRunner };