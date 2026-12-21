// An iPhone or iPad, whatever its browser: on iOS every browser is Apple's WebKit, whose vendor is Apple, and it has a
// touch screen (a Mac's Safari has none). There the route transitions are off (DECISIONS 219): the user's iPhone froze
// on a blank screen after one until it was scrolled. Read from the vendor, not the user agent: the phone tests set an
// iPhone's user agent on Chromium and keep their transitions.
export function isAppleTouch(nav: {vendor?: string; maxTouchPoints?: number}): boolean {
  return nav.vendor === "Apple Computer, Inc." && (nav.maxTouchPoints ?? 0) > 0;
}
