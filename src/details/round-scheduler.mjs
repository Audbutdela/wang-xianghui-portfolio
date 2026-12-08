export function createRoundScheduler() {
  const pending = new Set();

  return {
    schedule(callback, delay) {
      const timer = setTimeout(() => {
        pending.delete(timer);
        callback();
      }, delay);
      pending.add(timer);
      return timer;
    },
    clear() {
      pending.forEach(clearTimeout);
      pending.clear();
    },
  };
}
