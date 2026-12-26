import type {Locator, Page} from "@playwright/test";

// A finger drawn sideways by dx px from the element's middle, through the browser's own
// touch input: the page gets what a phone sends, and a tap or a scroll is decided by the browser, not by the test
export async function drawFinger(page: Page, el: Locator, dx: number) {
  const box = (await el.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [{x, y}]});
  for (let i = 1; i <= 6; i++) await cdp.send("Input.dispatchTouchEvent", {type: "touchMove", touchPoints: [{x: x + (dx * i) / 6, y: y + i}]});
  await cdp.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});
  await cdp.detach();
}

// Two fingers at once: one on `first`, then one on `second`, and the second lifted before the first, as two quick
// thumbs type. Sent as events, because the browser's test input can't lift one finger of two
export async function tapWithTwoFingers(first: Locator, second: Locator) {
  const middle = async (el: Locator, identifier: number) => {
    const box = (await el.boundingBox())!;
    return {identifier, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2};
  };
  const a = await middle(first, 1);
  const b = await middle(second, 2);
  await first.dispatchEvent("touchstart", {touches: [a], changedTouches: [a]});
  await second.dispatchEvent("touchstart", {touches: [a, b], changedTouches: [b]});
  await second.dispatchEvent("touchend", {touches: [a], changedTouches: [b]});
  await first.dispatchEvent("touchend", {touches: [], changedTouches: [a]});
}
