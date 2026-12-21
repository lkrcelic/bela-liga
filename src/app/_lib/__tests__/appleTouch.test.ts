// Guards where the route transitions are off (DECISIONS 219): an iPhone or iPad, whatever its browser (all are Apple's
// WebKit there), told by the vendor and the touch screen; a Mac's Safari, Chrome and Android keep them, and so does
// Chromium with an iPhone's user agent (the phone tests).
import assert from "node:assert/strict";
import {test} from "node:test";
import {isAppleTouch, isIosHomeScreenApp, nudgeRepaint} from "../appleTouch";

test("an iPhone or iPad (Apple's vendor and a touch screen) has no route transitions; a Mac, Chrome and Android have them", () => {
  // Safari or Chrome on an iPhone (both WebKit, vendor Apple), an iPad
  assert.equal(isAppleTouch({vendor: "Apple Computer, Inc.", maxTouchPoints: 5}), true);
  // Safari on a Mac: no touch screen
  assert.equal(isAppleTouch({vendor: "Apple Computer, Inc.", maxTouchPoints: 0}), false);
  // Chrome on Android, and Chromium with an iPhone's user agent (Google's vendor)
  assert.equal(isAppleTouch({vendor: "Google Inc.", maxTouchPoints: 5}), false);
  // Firefox (no vendor), and a browser that doesn't say
  assert.equal(isAppleTouch({vendor: "", maxTouchPoints: 5}), false);
  assert.equal(isAppleTouch({}), false);
});

test("the app from an iPhone's home screen (standalone) gets every new screen painted again; Safari on the iPhone and others don't (DECISIONS 220)", () => {
  const iphone = {vendor: "Apple Computer, Inc.", maxTouchPoints: 5};
  assert.equal(isIosHomeScreenApp({...iphone, standalone: true}, false), true);
  assert.equal(isIosHomeScreenApp(iphone, true), true);
  // Safari on the iPhone: it never froze there
  assert.equal(isIosHomeScreenApp({...iphone, standalone: false}, false), false);
  // an installed app on Android or a Mac
  assert.equal(isIosHomeScreenApp({vendor: "Google Inc.", maxTouchPoints: 5}, true), false);
  assert.equal(isIosHomeScreenApp({vendor: "Apple Computer, Inc.", maxTouchPoints: 0}, true), false);
});

test("the repaint does what the user's scroll did: a pixel down and back, the root's opacity for one frame; the place on the page stays", () => {
  const calls: string[] = [];
  const frames: (() => void)[] = [];
  const style = {opacity: "", setProperty: () => undefined, removeProperty: (k: string) => (calls.push(`remove ${k}`), "")};
  Object.defineProperty(style, "opacity", {set: (v: string) => calls.push(`opacity ${v}`), get: () => ""});
  const win = {
    scrollY: 120,
    scrollTo: (x: number, y: number) => calls.push(`scrollTo ${x},${y}`),
    requestAnimationFrame: (f: () => void) => (frames.push(f), frames.length),
    document: {documentElement: {style}},
  } as unknown as Window;
  nudgeRepaint(win);
  const frame = () => frames.shift()!();
  // nothing in the first frame: the new screen is laid out first
  assert.deepEqual(calls, []);
  frame();
  assert.deepEqual(calls, []);
  // the second: a pixel down and back to where it was, and the root's opacity
  frame();
  assert.deepEqual(calls, ["scrollTo 0,121", "scrollTo 0,120", "opacity 0.999"]);
  // the opacity lasts one frame
  frame();
  assert.deepEqual(calls, ["scrollTo 0,121", "scrollTo 0,120", "opacity 0.999", "remove opacity"]);
  assert.equal(frames.length, 0);
});
