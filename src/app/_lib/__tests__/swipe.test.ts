import assert from "node:assert/strict";
import {test} from "node:test";
import {swipeDirection} from "@/app/_lib/ui/swipe";

// What counts as a swipe sideways, on Početna's panel and Blok's Upis igre

test("a swipe goes the way the finger went; a short or a steep one is none", () => {
  assert.equal(swipeDirection(-80, 10), "left");
  assert.equal(swipeDirection(80, 10), "right");
  assert.equal(swipeDirection(-60, 0), "left");
  assert.equal(swipeDirection(-59, 0), null);
  assert.equal(swipeDirection(-80, 70), null);
  assert.equal(swipeDirection(80, -70), null);
});
