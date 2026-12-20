"use client";

// Trofeji on a player's page (STATISTIKA_PLAN.md package 5, O7): "Lige" and "Turniri", each with its gold, silver and
// bronze through the player's teams; only for a player with at least one trophy
import {hasTrophies, medalsLabel, type Medals, type PlayerTrophies} from "@/app/_lib/stats/playerTrophies";
import {color, font} from "@/app/_styles/tokens";
import {Card, eyebrowSx} from "@/app/_ui/sp";
import {Box} from "@mui/material";
import React from "react";

function Row({title, m, first}: {title: string; m: Medals; first: boolean}) {
  const medal = (n: number, c: string) => (
    <Box component="span" sx={{display: "inline-flex", alignItems: "center", gap: "6px", minWidth: 40}}>
      <Box component="span" sx={{width: 12, height: 12, borderRadius: "6px", background: c}} />
      <Box component="b" sx={{fontFamily: font.display, fontSize: 18, fontWeight: 800, fontVariantNumeric: "tabular-nums"}}>
        {n}
      </Box>
    </Box>
  );
  return (
    <Box role="group" aria-label={medalsLabel(title, m)} sx={{display: "flex", alignItems: "center", gap: "12px", p: "12px 16px", borderTop: first ? "none" : `1px solid ${color.line}`}}>
      <Box component="span" aria-hidden sx={{flex: 1, fontSize: 15, fontWeight: 600}}>
        {title}
      </Box>
      <Box aria-hidden sx={{display: "flex", gap: "14px"}}>
        {medal(m.gold, color.badge[0])}
        {medal(m.silver, color.badge[1])}
        {medal(m.bronze, color.badge[2])}
      </Box>
    </Box>
  );
}

export function PlayerTrophiesCard({trophies, desktop = false}: {trophies: PlayerTrophies; desktop?: boolean}) {
  if (!hasTrophies(trophies)) return null;
  return (
    <Card component="section" aria-label="Trofeji" sx={{p: 0, overflow: "hidden", flex: "none"}}>
      <Box component="h2" sx={{m: 0, p: "14px 16px 2px", ...eyebrowSx, color: color.muted}}>
        Trofeji kroz ekipe
      </Box>
      <Box sx={desktop ? {display: "grid", gridTemplateColumns: "1fr 1fr", "& > *": {borderTop: "none !important"}} : {}}>
        <Row title="Lige" m={trophies.leagues} first />
        <Row title="Turniri" m={trophies.tournaments} first={desktop} />
      </Box>
    </Card>
  );
}
