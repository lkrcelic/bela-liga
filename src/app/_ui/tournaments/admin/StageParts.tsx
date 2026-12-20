"use client";

import type {TournamentResults, TournamentStage, TournamentStageTeam} from "@/app/_interfaces/tournament";
import {glavnaLine, knockoutTeamLine, repasazLine, repechageToggle, StageLineMark, StagePick, stagePills, teamStageLine, unpaidTeam} from "@/app/_lib/ui/tournamentStageUi";
import {toStandingsRows} from "@/app/_lib/ui/standings";
import {color, tint} from "@/app/_styles/tokens";
import {buttonBase, PillTabs, SwitchTrack} from "@/app/_ui/sp";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import {Box, SxProps, Theme} from "@mui/material";
import React, {useState} from "react";

// Švicarac + playoff on the organizer's screens (Claude Design "Format turnira" FD2, FD4–FD6, DECISIONS 169): Poredak's
// Glavna and Repasaž with their lines, and in Prijave the line under a team's name and its Repasaž switch.

// ---------- Poredak ----------

// The standings Poredak shows: Glavna or Repasaž with its line while the Swiss is played and up to the final; null
// for a plain Švicarac, before Kolo 1 and once the tournament is over (then the final standings, results.standings)
export function stageStandings(results: Pick<TournamentResults, "stage" | "phase">, pick: StagePick) {
  const stage = results.stage;
  if (!stage || results.phase === "finished" || stage.glavna.length === 0) return null;
  const repasaz = pick === "repasaz" && stage.repechage;
  const items = repasaz ? stage.repasaz : stage.glavna;
  const line = repasaz ? repasazLine(stage) : glavnaLine(stage);
  return {rows: toStandingsRows(items), lines: line ? [line] : ([] as StageLineMark[]), stage};
}

export function useStagePick() {
  return useState<StagePick>("glavna");
}

// Glavna 18 · Repasaž 22 (a tournament without a repasaž has none)
export function StagePills({stage, pick, onPick, sx}: {stage: TournamentStage; pick: StagePick; onPick: (p: StagePick) => void; sx?: SxProps<Theme>}) {
  const items = stagePills(stage);
  if (items.length === 0) return null;
  return <PillTabs<StagePick> items={items} value={pick} onChange={onPick} label="Glavna i Repasaž" size="small" sx={sx} />;
}

// ---------- Prijave ----------

const TONE = {plain: color.ink2, red: color.red, navy: color.navy} as const;

// The line under a team's name (FD5, FD6): Glavna, ↓ Ispali nakon Kola 4, ↻ Repasaž od Kola 3, ⇥ Otišli nakon Kola 3 ·
// ispali, Playoff · 3. nositelj. A Playoff (stage with knockout): U igri, Ispali u 1/4 finala, 5. mjesto (DECISIONS 181)
export function StageLine({x, stage}: {x: TournamentStageTeam | undefined; stage?: TournamentStage | null}) {
  const knockout = stage?.knockout != null;
  const line = knockout && x ? knockoutTeamLine(stage!, x.team_id) : teamStageLine(x);
  if (!line || !x) return null;
  const out = knockout ? line.tone === "red" : false;
  const icon = knockout ? (out ? <ArrowDownwardRoundedIcon /> : x.stage === "repasaz" ? <ReplayRoundedIcon /> : null) : x.seed != null ? null : x.stage === "dropped" ? <ArrowDownwardRoundedIcon /> : x.stage === "repasaz" ? <ReplayRoundedIcon /> : x.stage === "gone" ? <LogoutRoundedIcon /> : null;
  return (
    <Box component="span" data-stage={x.stage ?? ""} sx={{display: "flex", alignItems: "center", gap: "4px", minWidth: 0, fontSize: 13, fontWeight: 600, color: TONE[line.tone], "& svg": {fontSize: 14, flex: "none"}}}>
      {icon}
      <Box component="span" sx={{overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>
        {line.text}
      </Box>
    </Box>
  );
}

// The Repasaž switch (FD5, FD6): dimmed while it can't be switched on (the team is in Glavna or its Kolo is still
// played), on and locked with a padlock once the Kolo it plays in Repasaž from is published. The reason is its title.
// A Playoff s repasažom's team (it has `round`) says until when it may pay (PR5, DECISIONS 192).
export function RepechageSwitch({x, team, busy, onSet}: {x: TournamentStageTeam | undefined; team: string; busy: boolean; onSet: (on: boolean) => void}) {
  const s = repechageToggle(x, x?.round !== undefined);
  return (
    <Box
      component="button"
      type="button"
      role="switch"
      aria-checked={s.on}
      aria-label={`Repasaž: ${team}`}
      title={s.title}
      disabled={!s.enabled || busy}
      onClick={() => onSet(!s.on)}
      sx={{...buttonBase, position: "relative", flex: "none", display: "flex", p: "4px", borderRadius: "20px", "&:disabled": {cursor: "default"}}}
    >
      <SwitchTrack on={s.on} onColor={s.locked ? tint.navy[35] : color.navy} dim={!s.enabled && !s.locked} />
      {s.locked && <LockRoundedIcon aria-hidden sx={{position: "absolute", left: 33, top: 13, fontSize: 14, color: tint.navy[35]}} />}
    </Box>
  );
}

// The stage of every team by its id
export const stageTeamsOf = (stage: TournamentStage | null | undefined) => new Map((stage?.teams ?? []).map((x) => [x.team_id, x]));

// The teams whose repasaž can be switched on and isn't (Ispali bez repasaža)
export const unpaidIdsOf = (stage: TournamentStage | null | undefined) => new Set((stage?.teams ?? []).filter(unpaidTeam).map((x) => x.team_id));

// Prijave shows the Repasaž column once a tournament with a repasaž has started (a Playoff's whose bracket has the round
// of Repasaž do, DECISIONS 192)
export const repechageColumn = (t: {started_at: string | null; results: Pick<TournamentResults, "stage">}) =>
  t.started_at != null && (!!t.results.stage?.repechage || !!t.results.stage?.knockout?.repechage?.on);
