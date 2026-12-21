// An iPhone or iPad, whatever its browser: on iOS every browser is Apple's WebKit, whose vendor is Apple, and it has a
// touch screen (a Mac's Safari has none). There the route transitions are off (DECISIONS 219): the user's iPhone froze
// on a blank screen after one until it was scrolled. Read from the vendor, not the user agent: the phone tests set an
// iPhone's user agent on Chromium and keep their transitions.
export function isAppleTouch(nav: {vendor?: string; maxTouchPoints?: number}): boolean {
  return nav.vendor === "Apple Computer, Inc." && (nav.maxTouchPoints ?? 0) > 0;
}

// The app opened from an iPhone's or iPad's home screen (standalone: no Safari around it). There, after a screen
// changed, WebKit now and then left the whole screen blank, the tab bar too, until it was scrolled; in Safari it never
// did (the user, 21.12., DECISIONS 220). navigator.standalone is Apple's; display-mode is the standard's.
export function isIosHomeScreenApp(nav: {vendor?: string; maxTouchPoints?: number; standalone?: boolean}, displayModeStandalone: boolean): boolean {
  return isAppleTouch(nav) && (nav.standalone === true || displayModeStandalone);
}

// What the user's scroll did: make WebKit paint the screen again. One pixel down and back, then the root's opacity
// for one frame (a page too short to scroll still gets painted); the place on the page stays where it was.
export function nudgeRepaint(win: Window = window) {
  win.requestAnimationFrame(() =>
    win.requestAnimationFrame(() => {
      const y = win.scrollY;
      win.scrollTo(0, y + 1);
      win.scrollTo(0, y);
      const root = win.document.documentElement;
      root.style.opacity = "0.999";
      win.requestAnimationFrame(() => root.style.removeProperty("opacity"));
    })
  );
}
