// Guards where the route transitions are off (DECISIONS 219): an iPhone or iPad, whatever its browser (all are Apple's
// WebKit there), told by the vendor and the touch screen; a Mac's Safari, Chrome and Android keep them, and so does
// Chromium with an iPhone's user agent (the phone tests).
import assert from "node:assert/strict";
import {test} from "node:test";
import {isAppleTouch} from "../appleTouch";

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
