import {swipeDirection} from "@/app/_lib/ui/swipe";
import React, {useRef} from "react";

// The touch handlers of an element that takes a swipe sideways (swipeDirection). A second finger makes it no swipe.
export function useSwipe(onSwipe: (direction: "left" | "right") => void) {
  // where the touch started; a ref, so a refresh between the touch's start and end doesn't lose it
  const from = useRef<{x: number; y: number} | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0];
      from.current = t && e.touches.length === 1 ? {x: t.clientX, y: t.clientY} : null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const t = e.changedTouches[0];
      const start = from.current;
      from.current = null;
      if (!start || !t) return;
      const direction = swipeDirection(t.clientX - start.x, t.clientY - start.y);
      if (direction) onSwipe(direction);
    },
  };
}
