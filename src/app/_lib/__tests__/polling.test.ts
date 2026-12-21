import assert from "node:assert/strict";
import {readdirSync, readFileSync, statSync} from "node:fs";
import {join} from "node:path";
import {test} from "node:test";
import {PollEnv, pollAsTold, pollWhileVisible, RETRY_MS, TimerEnv} from "@/app/_lib/ui/polling";

// Pages that read data again on a timer do it only while the app is in front (#52): nothing in the background, one
// read every time the app comes back to the front

function fakeEnv() {
  const state = {visible: true, timer: null as null | (() => void), listener: null as null | (() => void)};
  const env: PollEnv = {
    visible: () => state.visible,
    every: (_ms, fn) => {
      state.timer = fn;
      return () => (state.timer = null);
    },
    onVisibilityChange: (fn) => {
      state.listener = fn;
      return () => (state.listener = null);
    },
  };
  const tick = () => state.timer?.();
  const show = (visible: boolean) => {
    state.visible = visible;
    state.listener?.();
  };
  return {env, state, tick, show};
}

test("a tick while the app is in front reads the data", () => {
  const f = fakeEnv();
  let reads = 0;
  pollWhileVisible(15000, () => reads++, f.env);
  f.tick();
  f.tick();
  assert.equal(reads, 2);
});

test("ticks while the app is in the background read nothing, and coming back reads once", () => {
  const f = fakeEnv();
  let reads = 0;
  pollWhileVisible(15000, () => reads++, f.env);
  f.show(false);
  f.tick();
  f.tick();
  f.tick();
  assert.equal(reads, 0);
  f.show(true);
  assert.equal(reads, 1);
});

test("every return to the front reads once, also after a short trip with no tick in between; hiding reads nothing", () => {
  const f = fakeEnv();
  let reads = 0;
  pollWhileVisible(15000, () => reads++, f.env);
  f.show(false);
  assert.equal(reads, 0);
  f.show(true);
  f.show(false);
  f.show(true);
  assert.equal(reads, 2);
});

test("stopping ends both the timer and the return read", () => {
  const f = fakeEnv();
  const stop = pollWhileVisible(15000, () => {}, f.env);
  stop();
  assert.equal(f.state.timer, null);
  assert.equal(f.state.listener, null);
});

// Every setInterval in the app is a clock (setNow) or one of these, which already skip their tick in the background; a
// page that reads data on a timer uses useEvery / pollWhileVisible
const OWN_VISIBILITY_CHECK = new Set([
  "_hooks/useTournaments.ts: const id = window.setInterval(() => {",
  "_ui/blok/data.ts: const t = setInterval(tick, 15_000);",
  "ongoing-match/[matchId]/page.tsx: const intervalId = setInterval(refresh, clock.expired ? 5000 : 15000);",
  "_ui/sp/ScrollArrows.tsx: hold.current.interval = window.setInterval(() => {", // a held arrow button, not a read
  "_lib/ui/polling.ts: const id = window.setInterval(fn, ms);",
]);

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "__tests__" ? [] : sources(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

test("no page reads data on a bare setInterval, which would keep reading in the background", () => {
  const root = join(__dirname, "..", "..");
  const offenders = sources(root).flatMap((path) => {
    const rel = path.slice(root.length + 1);
    return readFileSync(path, "utf8")
      .split("\n")
      .filter((line) => /setInterval\(/.test(line) && !/setInterval\(\(\) => setNow\(/.test(line))
      .map((line) => `${rel}: ${line.trim()}`)
      .filter((call) => !OWN_VISIBILITY_CHECK.has(call));
  });
  assert.deepEqual(offenders, []);
});

// The players' tournament check (pollAsTold): asks again when the answer says, only while the app is in front, and
// never on a day without the player's tournament (DECISIONS 227)

function fakeTimerEnv() {
  const state = {visible: true, timer: null as null | {ms: number; fn: () => void}, listener: null as null | (() => void)};
  const env: TimerEnv = {
    visible: () => state.visible,
    after: (ms, fn) => {
      const t = {ms, fn};
      state.timer = t;
      return () => {
        if (state.timer === t) state.timer = null;
      };
    },
    onVisibilityChange: (fn) => {
      state.listener = fn;
      return () => (state.listener = null);
    },
  };
  // fires the due timer: it is used up, as a setTimeout is
  const fire = () => {
    const t = state.timer;
    state.timer = null;
    t?.fn();
  };
  const show = (visible: boolean) => {
    state.visible = visible;
    state.listener?.();
  };
  return {env, state, fire, show};
}

// the reads answer with these poll_in values, one per read; "fail" rejects
function reader(answers: (number | "fail")[]) {
  let reads = 0;
  const read = () => {
    const a = answers[Math.min(reads++, answers.length - 1)];
    return a === "fail" ? Promise.reject(new Error("offline")) : Promise.resolve({poll_in: a});
  };
  return {read, reads: () => reads};
}

const settle = () => new Promise((r) => setImmediate(r));

test("a day without the player's tournament: one read when the app opens, no timer after it", async () => {
  const f = fakeTimerEnv();
  const r = reader([0]);
  pollAsTold(r.read, () => {}, f.env);
  await settle();
  assert.equal(r.reads(), 1);
  assert.equal(f.state.timer, null);
});

test("a tournament day reads again after poll_in seconds while the app is in front", async () => {
  const f = fakeTimerEnv();
  const r = reader([30, 5]);
  const seen: number[] = [];
  pollAsTold(r.read, (d) => seen.push(d.poll_in), f.env);
  await settle();
  assert.equal(f.state.timer?.ms, 30_000);
  f.fire();
  await settle();
  assert.deepEqual(seen, [30, 5]);
  assert.equal(f.state.timer?.ms, 5_000);
});

test("going to the background drops the waiting timer and reads nothing", async () => {
  const f = fakeTimerEnv();
  const r = reader([30]);
  pollAsTold(r.read, () => {}, f.env);
  await settle();
  f.show(false);
  await settle();
  assert.equal(f.state.timer, null);
  assert.equal(r.reads(), 1);
});

test("a timer due while the app is in the background reads nothing; coming back to the front reads at once", async () => {
  const f = fakeTimerEnv();
  const r = reader([30]);
  pollAsTold(r.read, () => {}, f.env);
  await settle();
  const due = f.state.timer!.fn;
  f.state.visible = false;
  due();
  await settle();
  assert.equal(r.reads(), 1);
  assert.equal(f.state.timer, null);
  f.show(true);
  await settle();
  assert.equal(r.reads(), 2);
});

test("a day without the tournament still reads on every return to the front", async () => {
  const f = fakeTimerEnv();
  const r = reader([0]);
  pollAsTold(r.read, () => {}, f.env);
  await settle();
  f.show(false);
  f.show(true);
  await settle();
  assert.equal(r.reads(), 2);
  assert.equal(f.state.timer, null);
});

test("a failed read tries again in a minute, and not while the app is in the background", async () => {
  const f = fakeTimerEnv();
  const r = reader(["fail", 0]);
  pollAsTold(r.read, () => {}, f.env);
  await settle();
  assert.equal(f.state.timer?.ms, RETRY_MS);
  f.show(false);
  assert.equal(f.state.timer, null);
  f.show(true);
  await settle();
  assert.equal(r.reads(), 2);
  assert.equal(f.state.timer, null);
});

test("an older answer that comes back after a newer read is dropped, and stop ends the timer and the listener", async () => {
  const f = fakeTimerEnv();
  const resolvers: ((v: {poll_in: number}) => void)[] = [];
  const seen: number[] = [];
  const loop = pollAsTold(() => new Promise<{poll_in: number}>((res) => resolvers.push(res)), (d) => seen.push(d.poll_in), f.env);
  loop.check();
  resolvers[1]({poll_in: 5});
  resolvers[0]({poll_in: 30});
  await settle();
  assert.deepEqual(seen, [5]);
  assert.equal(f.state.timer?.ms, 5_000);
  loop.stop();
  assert.equal(f.state.timer, null);
  assert.equal(f.state.listener, null);
});
