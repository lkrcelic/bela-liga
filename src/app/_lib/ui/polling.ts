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

// A read whose answer says when to read again (the players' tournament check): poll_in seconds, 0 for never. It
// asks only while the app is in front (DECISIONS 227): a due timer in the background reads nothing, and coming back to
// the front reads at once, so a phone in a pocket or a forgotten tab doesn't wake the database all night. A failed read
// tries again in a minute, also only in front.
export type TimerEnv = {
  visible: () => boolean;
  after: (ms: number, fn: () => void) => () => void;
  onVisibilityChange: (fn: () => void) => () => void;
};

export function browserTimerEnv(): TimerEnv {
  return {
    visible: () => document.visibilityState === "visible",
    after: (ms, fn) => {
      const id = window.setTimeout(fn, ms);
      return () => window.clearTimeout(id);
    },
    onVisibilityChange: (fn) => {
      document.addEventListener("visibilitychange", fn);
      return () => document.removeEventListener("visibilitychange", fn);
    },
  };
}

export const RETRY_MS = 60_000;

// Starts it with one read; check() reads now (after an answer, say), stop() ends it. Only the latest read counts: an
// older answer that comes back late is dropped.
export function pollAsTold<T extends {poll_in: number}>(read: () => Promise<T>, onData: (data: T) => void, env: TimerEnv = browserTimerEnv()) {
  let cancel: (() => void) | null = null;
  let seq = 0;
  let stopped = false;
  const clear = () => {
    cancel?.();
    cancel = null;
  };
  const check = () => {
    if (stopped) return;
    clear();
    if (!env.visible()) return;
    const mine = ++seq;
    read().then(
      (data) => {
        if (stopped || mine !== seq) return;
        onData(data);
        if (data.poll_in > 0) cancel = env.after(data.poll_in * 1000, check);
      },
      () => {
        if (stopped || mine !== seq) return;
        cancel = env.after(RETRY_MS, check);
      },
    );
  };
  const stopListening = env.onVisibilityChange(() => (env.visible() ? check() : clear()));
  check();
  return {
    check,
    stop: () => {
      stopped = true;
      clear();
      stopListening();
    },
  };
}
