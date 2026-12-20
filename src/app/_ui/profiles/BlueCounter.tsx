"use client";

import {color, font, tint} from "@/app/_styles/tokens";
import {Box} from "@mui/material";
import React from "react";

// The blue counter (canvas K1, option A; Kuća slavnih and a team's Statistika, DECISIONS 202, 205): a navy card with
// a heading ("1 liga · 10 turnira"), then two rows of three without boxes, thin lines between them, the first row
// larger. On the computer the six in one row.
export function BlueCounter({label, heading, tiles, desktop}: {label: string; heading: string | null; tiles: {value: string; label: string}[]; desktop: boolean}) {
  const line = `1px solid ${tint.white[14]}`;
  return (
    <Box component="section" aria-label={label} sx={{flex: "none", background: color.navy, color: color.white, borderRadius: "24px", p: "16px 18px 18px", display: "flex", flexDirection: "column", gap: "14px"}}>
      {heading && (
        <Box component="h2" sx={{m: 0, fontSize: 12.5, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: color.cream}}>
          {heading}
        </Box>
      )}
      <Box
        component="ul"
        sx={{
          m: 0,
          p: 0,
          listStyle: "none",
          display: "grid",
          gridTemplateColumns: desktop ? "repeat(6, minmax(0,1fr))" : "repeat(3, minmax(0,1fr))",
          "& > li": {display: "flex", flexDirection: "column", gap: "4px", minWidth: 0, px: "10px", borderLeft: line},
          ...(desktop
            ? {"& > li:first-of-type": {pl: 0, borderLeft: 0}}
            : {
                "& > li:nth-of-type(3n+1)": {pl: 0, borderLeft: 0},
                "& > li:nth-of-type(-n+3)": {pb: "14px"},
                "& > li:nth-of-type(n+4)": {pt: "14px", borderTop: line},
                "& > li:nth-of-type(n+4) b": {fontSize: 20},
              }),
        }}
      >
        {tiles.map((t) => (
          <Box key={t.label} component="li">
            <Box component="b" sx={{fontFamily: font.display, fontSize: desktop ? 28 : 26, fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap"}}>
              {t.value}
            </Box>
            <Box component="span" sx={{fontSize: 12, color: tint.white[70]}}>
              {t.label}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
