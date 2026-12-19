"use client";

import useElementSize from "@/app/_hooks/useElementSize";
import type {KoloView, TournamentStage} from "@/app/_interfaces/tournament";
import {playoffBracket} from "@/app/_lib/ui/tournamentScreen";
import {TransitionLink} from "@/app/_lib/viewTransitions";
import {color, shadow} from "@/app/_styles/tokens";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ZoomInRoundedIcon from "@mui/icons-material/ZoomInRounded";
import {Box} from "@mui/material";
import React, {useMemo} from "react";
import {BracketBoard, boardLayout, PHONE_LOOK} from "./BracketBoard";

// Početna's Kostur pill (PO5; DECISIONS 182): the whole bracket small, fitted to the card's width (up to a height),
// still, so the page scrolls over it; a tap opens it on Poredak i rezultati, to be moved and pinched (BracketMap)
const MAX_HEIGHT = 340;

export function BracketPreview({stage, kolos, myTeamId, href}: {stage: TournamentStage; kolos: KoloView[]; myTeamId: number | null; href: string}) {
  const rounds = useMemo(() => playoffBracket(stage, kolos), [stage, kolos]);
  const layout = useMemo(() => boardLayout(rounds, PHONE_LOOK), [rounds]);
  const [ref, size] = useElementSize<HTMLDivElement>();
  const k = size ? Math.min(1, (size.width - 24) / layout.width) : 0.4;
  const height = Math.min(MAX_HEIGHT, layout.height * k + 24);
  return (
    <Box component={TransitionLink} href={href} aria-label="Kostur: otvori" sx={{display: "block", textDecoration: "none", color: "inherit", borderRadius: "22px", background: color.white, boxShadow: shadow.card, overflow: "hidden"}}>
      <Box ref={ref} aria-hidden sx={{position: "relative", height, overflow: "hidden", pointerEvents: "none", p: "12px"}}>
        <Box sx={{width: layout.width, height: layout.height, transform: `scale(${k})`, transformOrigin: "0 0"}}>
          <BracketBoard rounds={rounds} look={PHONE_LOOK} layout={layout} mine={myTeamId} />
        </Box>
        {layout.height * k + 24 > MAX_HEIGHT && <Box sx={{position: "absolute", left: 0, right: 0, bottom: 0, height: 48, background: `linear-gradient(transparent, ${color.white})`}} />}
      </Box>
      <Box sx={{display: "flex", alignItems: "center", gap: "8px", p: "12px 16px", borderTop: `1px solid ${color.line}`, fontSize: 15, fontWeight: 700, color: color.navy, "& svg": {fontSize: 20}}}>
        <ZoomInRoundedIcon aria-hidden />
        <Box component="span" sx={{flex: 1}}>
          Otvori kostur
        </Box>
        <ChevronRightRoundedIcon aria-hidden />
      </Box>
    </Box>
  );
}
