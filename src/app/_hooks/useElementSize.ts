"use client";

import {useCallback, useEffect, useState} from "react";

// The width and height of an element as they change (as useElementHeight, both sides): null until it is on screen.
// The layout's size (offsetWidth/Height, contentRect), not the size on screen of a scaled view.
export default function useElementSize<T extends HTMLElement>(): [(el: T | null) => void, {width: number; height: number} | null] {
  const [el, setEl] = useState<T | null>(null);
  const [size, setSize] = useState<{width: number; height: number} | null>(null);
  const ref = useCallback((node: T | null) => {
    setEl(node);
    if (node) setSize({width: node.offsetWidth, height: node.offsetHeight});
  }, []);

  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setSize({width: entry.contentRect.width, height: entry.contentRect.height}));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);

  return [ref, size];
}
