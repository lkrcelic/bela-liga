import assert from "node:assert/strict";
import {readdirSync, readFileSync, statSync} from "node:fs";
import {join} from "node:path";
import {test} from "node:test";
import {PollEnv, pollWhileVisible} from "@/app/_lib/ui/polling";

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
