// Reading data again on a timer only while the app is in front (#52): a tick that falls while the page is hidden is
// skipped, and the data is read once when the app is back in front, so a phone in the background or a forgotten tab
// sends nothing, and a page opened again is up to date.
export type PollEnv = {
  visible: () => boolean;
  every: (ms: number, fn: () => void) => () => void;
  onVisibilityChange: (fn: () => void) => () => void;
};

export function browserPollEnv(): PollEnv {
  return {
    visible: () => document.visibilityState === "visible",
    every: (ms, fn) => {
      const id = window.setInterval(fn, ms);
      return () => window.clearInterval(id);
    },
    onVisibilityChange: (fn) => {
      document.addEventListener("visibilitychange", fn);
      return () => document.removeEventListener("visibilitychange", fn);
    },
  };
}

// Starts the timer; the returned function stops it
export function pollWhileVisible(ms: number, tick: () => void, env: PollEnv = browserPollEnv()): () => void {
  const stopTimer = env.every(ms, () => {
    if (env.visible()) tick();
  });
  const stopListening = env.onVisibilityChange(() => {
    if (env.visible()) tick();
  });
  return () => {
    stopTimer();
    stopListening();
  };
}
