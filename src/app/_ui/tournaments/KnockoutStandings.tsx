"use client";

import type {KoloView, TournamentStage} from "@/app/_interfaces/tournament";
import {knockoutGroups} from "@/app/_lib/ui/tournamentStageUi";
import {color, tint} from "@/app/_styles/tokens";
import {EmptyState} from "@/app/_ui/sp";
import {tabular} from "@/app/_ui/sp/base";
import {Box} from "@mui/material";
import Link from "next/link";
import React from "react";

// A Playoff's Poredak (canvas Format turnira PO7, DECISIONS 181): no standings by points, but where each team got to.
// While it is played: the teams still in, then the teams out by the round they went out in; once the final is played
// the final standings, the teams out in the same round sharing a place (5., 5., 5., 5.). Each row's last match on the
// right ("Finale 3:1", "1/4 finala"). The players' Poredak, Početna's and the organizer's.
export function KnockoutStandings({
  stage,
  kolos,
  names,
  myTeamId = null,
  teamHref,
}: {
  stage: TournamentStage;
  kolos: KoloView[];
  names: ReadonlyMap<number, string>;
  myTeamId?: number | null;
  teamHref?: (teamId: number) => string;
}) {
  const groups = knockoutGroups(stage, kolos, names);
  if (groups.length === 0) return <EmptyState>Poredak će biti ovdje kad krene prvo kolo.</EmptyState>;
  return (
    <Box sx={{display: "flex", flexDirection: "column", gap: "6px", py: "6px"}}>
      {groups.map((g) => (
        <Box key={g.title} component="section" aria-label={g.title} sx={{display: "flex", flexDirection: "column"}}>
          <Box component="h3" sx={{m: 0, p: "10px 16px 6px", fontSize: 12.5, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: color.muted}}>
            {g.title}
          </Box>
          <Box component="ol" sx={{listStyle: "none", m: 0, p: 0}}>
            {g.rows.map((r) => {
              const mine = r.teamId === myTeamId;
              const name = (
                <Box component="span" sx={{flex: 1, minWidth: 0, fontSize: 16, fontWeight: mine ? 800 : 700, color: mine ? color.navy : color.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>
                  {r.name}
                </Box>
              );
              return (
                <Box
                  key={r.teamId}
                  component="li"
                  data-place={r.place ?? ""}
                  sx={{display: "flex", alignItems: "center", gap: "12px", minHeight: 52, px: "16px", borderTop: `1px solid ${color.line}`, background: mine ? tint.navy[4] : "transparent"}}
                >
                  <Box
                    component="span"
                    aria-label={r.place != null ? `${r.place}. mjesto` : "u igri"}
                    sx={{
                      flex: "none",
                      width: 34,
                      height: 34,
                      borderRadius: "10px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 15,
                      fontWeight: 800,
                      background: r.place != null && r.place <= 3 ? color.medalBg[r.place - 1] : color.lineFill,
                      color: r.place != null && r.place <= 3 ? color.medal[r.place - 1] : color.muted,
                      ...tabular,
                    }}
                  >
                    {r.place != null ? `${r.place}.` : "–"}
                  </Box>
                  {teamHref ? (
                    <Box component={Link} href={teamHref(r.teamId)} sx={{flex: 1, minWidth: 0, display: "flex", textDecoration: "none", color: "inherit"}}>
                      {name}
                    </Box>
                  ) : (
                    name
                  )}
                  <Box component="span" sx={{flex: "none", fontSize: 13.5, fontWeight: 600, color: color.ink2, ...tabular}}>
                    {r.note}
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Box>
      ))}
      {stage.places?.every((g) => g.place != null) && (
        <Box component="p" sx={{m: 0, p: "10px 16px 4px", fontSize: 13, lineHeight: 1.45, color: color.muted}}>
          Bez nositelja: ekipe ispale u istoj rundi dijele mjesto. Ekipa koja nije odigrala svoj meč je iza ostalih iz te runde.
        </Box>
      )}
    </Box>
  );
}

// The teams' names a Playoff's Poredak shows, from the Kolos' tables
export function knockoutNames(kolos: KoloView[]): Map<number, string> {
  const names = new Map<number, string>();
  for (const k of kolos) for (const t of k.tables) {
    names.set(t.team1_id, t.team1.team_name);
    names.set(t.team2_id, t.team2.team_name);
  }
  return names;
}
