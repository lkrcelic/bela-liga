"use client";

import {type Fit, fitLines} from "@/app/_lib/ui/fitText";
import {Box, type SxProps, type Theme} from "@mui/material";
import React, {useEffect, useRef, useState} from "react";

// A team's name that fits its box (Upis igre; the user, 8.12.) in three steps (fitLines): one line at the box's font
// size (from sx, media queries included), one line a bit smaller, two lines in a tiny font (ending in "…" if needed).
// The text is scaled in em. It is measured with the text wrapping freely, one line box per client rect.
export function FitText({children, sx}: {children: string; sx?: SxProps<Theme>}) {
  const box = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState<Fit>({scale: 1, lines: 1});
  useEffect(() => {
    const b = box.current;
    const t = text.current;
    if (!b || !t) return;
    let width = -1;
    const measure = (force: boolean) => {
      // only a new width changes the fit (a change of lines changes the height, which must not measure again)
      if (!force && b.clientWidth === width) return;
      width = b.clientWidth;
      if (width === 0) return;
      b.style.display = "block";
      b.style.whiteSpace = "normal";
      const right = b.getBoundingClientRect().right + 0.5;
      const fits = (scale: number, lines: 1 | 2) => {
        t.style.fontSize = `${scale}em`;
        const rects = t.getClientRects();
        if (rects.length > lines) return false;
        return Array.from(rects).every((r) => r.right <= right);
      };
      const next = fitLines(fits);
      b.style.display = "";
      b.style.whiteSpace = "";
      t.style.fontSize = `${next.scale}em`;
      setFit((f) => (f.scale === next.scale && f.lines === next.lines ? f : next));
    };
    measure(true);
    const ro = new ResizeObserver(() => measure(false));
    ro.observe(b);
    document.fonts?.ready.then(() => measure(true)).catch(() => undefined);
    return () => ro.disconnect();
  }, [children]);
  const lines =
    fit.lines === 1
      ? {display: "block", whiteSpace: "nowrap", textOverflow: "ellipsis"}
      : {display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, whiteSpace: "normal"};
  return (
    <Box component="span" ref={box} sx={[{minWidth: 0, overflow: "hidden", lineHeight: 1.15}, lines, ...(Array.isArray(sx) ? sx : [sx])]}>
      <span ref={text} style={{fontSize: `${fit.scale}em`}}>
        {children}
      </span>
    </Box>
  );
}
