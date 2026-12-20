"use client";

import type {KoloView, TournamentStage} from "@/app/_interfaces/tournament";
import {bracketLayout, repechageLayout, type BracketLayout, type LayoutBox, type LayoutSizes, type RepechageLayout} from "@/app/_lib/ui/bracketLayout";
import {boardMatches, bracketStateLabel, playoffBracket, repechageBracket, repechageColumns, type BracketMatch, type BracketRound, type BracketSide} from "@/app/_lib/ui/tournamentScreen";
import {color, font, tint} from "@/app/_styles/tokens";
import {InitialsAvatar, LiveDot} from "@/app/_ui/sp";
import {Box} from "@mui/material";
import React from "react";

// The playoff's bracket drawn (canvas Format turnira PO3, PO4; DECISIONS 182): each round a column under its header,
// each match a card level with the two it comes from, the lines between them; played matches with their games, the one
// being played in red, the ones to come dashed. Where things sit is bracketLayout's (_lib/ui/bracketLayout.ts); the TV
// (PlayoffTree) and the phone (BracketMap) scale it. The same names for a screen reader as the tree before it: a list
// per round, a group per match ("1/2 finala · stol 1: Zagorci 1, Istrani 0, uživo").

export type BoardLook = {sizes: LayoutSizes; rowH: number; fontSize: number; slotW: number; headSize: number};

// the computer's and the TV's
export const TV_LOOK: BoardLook = {sizes: {boxW: 300, boxH: 80, gapX: 56, gapY: 14, headH: 58}, rowH: 37, fontSize: 16, slotW: 26, headSize: 22};
// the phone's: smaller cards, the board is moved and pinched
export const PHONE_LOOK: BoardLook = {sizes: {boxW: 196, boxH: 62, gapX: 36, gapY: 12, headH: 48}, rowH: 28, fontSize: 14, slotW: 20, headSize: 16};

const sideText = (s: BracketSide) => `${s.name}${s.wins != null ? ` ${s.wins}` : ""}`;

export const matchLabel = (name: string, m: BracketMatch) =>
  `${name} · stol ${m.slot}: ${sideText(m.top)}, ${sideText(m.bottom)}${m.state === "live" ? ", uživo" : m.state === "played" ? ", završeno" : ""}`;

// A board to draw: the main bracket's rounds, Playoff s repasažom's rounds of Repasaž and its Veliko finale and Revanš
// (none for a plain Playoff), and where everything sits
export type Board = {rounds: BracketRound[]; repasaz: BracketRound[]; grand: BracketRound[]; layout: BracketLayout & Partial<RepechageLayout>};

// The board of a Playoff (boardLayout), or of a Playoff s repasažom with its Repasaž (repechageLayout, DECISIONS 194);
// columns: only those of its Kolos (the TV's zoom)
export function boardOf(stage: Pick<TournamentStage, "kolos">, kolos: Pick<KoloView, "number" | "published" | "tables">[], look: BoardLook, columns?: number[]): Board {
  const all = repechageBracket(stage, kolos);
  if (!all) {
    const rounds = playoffBracket(stage, kolos);
    return {rounds, repasaz: [], grand: [], layout: boardLayout(rounds, look)};
  }
  const b = columns ? repechageColumns(all, columns) : all;
  const count = (r: {column: number; matches: unknown[]}) => ({column: r.column, count: r.matches.length});
  return {rounds: b.main, repasaz: b.repasaz, grand: b.grand, layout: repechageLayout(b.main.map((r) => r.matches.length), b.repasaz.map(count), b.grand.map(count), look.sizes)};
}

// Every box of a board with its match (the small map; Moja ekipa's latestBox)
export const boardBoxes = (board: Board) => boardMatches(board);

// The layout of these rounds (the first one shown evenly spaced), with the match for 3rd place when the last round shown
// is the bracket's last
export function boardLayout(rounds: BracketRound[], look: BoardLook): BracketLayout {
  return bracketLayout(
    rounds.map((r) => r.matches.length),
    rounds[rounds.length - 1]?.third != null,
    look.sizes
  );
}

const inMatch = (m: BracketMatch, teamId: number | null | undefined) => teamId != null && (m.top.team_id === teamId || m.bottom.team_id === teamId);

export function BracketBoard({
  rounds,
  look,
  layout,
  mine = null,
  repasaz = [],
  grand = [],
}: {
  rounds: BracketRound[];
  look: BoardLook;
  layout: BracketLayout & Partial<RepechageLayout>;
  mine?: number | null;
  repasaz?: BracketRound[];
  grand?: BracketRound[];
}) {
  const s = look.sizes;
  // Playoff s repasažom's rounds of Repasaž, Veliko finale and Revanš (DECISIONS 194): a list per round under its title
  const section = (list: BracketRound[], heads: {round: number; x: number; y: number}[], boxes: LayoutBox[]) =>
    heads.map((h) => {
      const r = list[h.round];
      if (!r) return null;
      return (
        <React.Fragment key={`${r.kolo}-${r.name}`}>
          <Box sx={{position: "absolute", left: h.x, top: h.y, width: s.boxW}}>
            <RoundHead round={r} look={look} />
          </Box>
          <Box component="ul" aria-label={r.name} sx={{listStyle: "none", m: 0, p: 0, position: "absolute", inset: 0, pointerEvents: "none"}}>
            {boxes
              .filter((b) => b.round === h.round)
              .map((b) => {
                const m = r.matches[b.index];
                return (
                  <Box key={b.index} component="li" data-round={r.kolo} data-slot={m.slot} sx={{position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, display: "flex", pointerEvents: "auto"}}>
                    <MatchCard match={m} name={r.name} look={look} mine={inMatch(m, mine)} />
                  </Box>
                );
              })}
          </Box>
        </React.Fragment>
      );
    });
  return (
    <Box sx={{position: "relative", width: layout.width, height: layout.height}}>
      <Box component="svg" aria-hidden width={layout.width} height={layout.height} sx={{position: "absolute", inset: 0, overflow: "visible"}}>
        {layout.lines.map((l) => (
          <path key={`${l.from.round}-${l.from.index}`} d={l.d} fill="none" stroke={color.divider} strokeWidth={1.5} strokeLinejoin="round" />
        ))}
      </Box>
      {rounds.map((r, ri) => (
        <Box key={r.kolo} sx={{position: "absolute", left: layout.columns[ri], top: 0, width: s.boxW}}>
          <RoundHead round={r} look={look} />
        </Box>
      ))}
      {rounds.map((r, ri) => (
        <Box key={r.kolo} component="ul" aria-label={r.name} sx={{listStyle: "none", m: 0, p: 0, position: "absolute", inset: 0, pointerEvents: "none"}}>
          {layout.boxes
            .filter((b) => b.round === ri && !b.third)
            .map((b) => {
              const m = r.matches[b.index];
              return (
                <Box key={b.index} component="li" data-round={r.kolo} data-slot={m.slot} sx={{position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, display: "flex", pointerEvents: "auto"}}>
                  <MatchCard match={m} name={r.name} look={look} mine={inMatch(m, mine)} />
                </Box>
              );
            })}
        </Box>
      ))}
      {layout.boxes
        .filter((b) => b.third)
        .map((b) => {
          const r = rounds[b.round];
          return (
            <Box key="third" component="ul" aria-label="Za 3. mjesto" sx={{listStyle: "none", m: 0, p: 0, position: "absolute", left: b.x, top: b.y - s.headH, width: b.w}}>
              <Box component="li" sx={{display: "flex", flexDirection: "column", gap: "6px"}}>
                <Box sx={{height: s.headH - 6, display: "flex", alignItems: "flex-end", gap: "10px"}}>
                  <Box component="h3" sx={{m: 0, fontFamily: font.display, fontSize: look.headSize - 4, fontWeight: 800, whiteSpace: "nowrap"}}>
                    Za 3. mjesto
                  </Box>
                  <Box component="span" sx={{fontSize: 13, color: color.ink2, whiteSpace: "nowrap"}}>
                    {r.third_games}
                  </Box>
                </Box>
                <Box sx={{height: b.h, display: "flex"}} data-round={r.kolo} data-slot={2}>
                  <MatchCard match={r.third!} name="Za 3. mjesto" look={look} mine={inMatch(r.third!, mine)} />
                </Box>
              </Box>
            </Box>
          );
        })}
      {layout.repasazHeads && section(repasaz, layout.repasazHeads, layout.repasaz ?? [])}
      {layout.grandHeads && section(grand, layout.grandHeads, layout.grand ?? [])}
    </Box>
  );
}

export function RoundHead({round, look}: {round: BracketRound; look: BoardLook}) {
  const state = round.state;
  const chip = state === "live" ? {background: tint.red[10], color: color.red} : state === "played" ? {background: tint.green[13], color: color.green} : {background: color.lineFill, color: color.muted};
  return (
    <Box sx={{height: look.sizes.headH - 10, display: "flex", alignItems: "center", gap: "8px", minWidth: 0}}>
      <Box component="h3" sx={{m: 0, fontFamily: font.display, fontSize: look.headSize, fontWeight: 800, whiteSpace: "nowrap"}}>
        {round.name}
      </Box>
      <Box component="span" sx={{flex: 1, minWidth: 0, fontSize: 12.5, color: color.ink2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}}>
        {round.games}
      </Box>
      <Box component="span" sx={{flex: "none", display: "flex", alignItems: "center", gap: "5px", height: 22, px: "8px", borderRadius: "8px", fontSize: 12, fontWeight: 700, ...chip}}>
        {state === "live" && <LiveDot size={6} />}
        {bracketStateLabel[state]}
      </Box>
    </Box>
  );
}

// A match: its table's number (a free pass has none), its two sides; mine: the viewer's team plays it (Moja ekipa)
export function MatchCard({match, name, look, mine = false}: {match: BracketMatch; name: string; look: BoardLook; mine?: boolean}) {
  const live = match.state === "live";
  const waiting = match.state === "waiting";
  const pass = match.top.name === "Slobodan prolaz" || match.bottom.name === "Slobodan prolaz";
  return (
    <Box aria-label={matchLabel(name, match)} role="group" aria-current={mine || undefined} sx={{flex: 1, minWidth: 0, display: "flex", alignItems: "center"}}>
      <Box sx={{flex: "none", width: look.slotW, display: "flex", flexDirection: "column", alignItems: "center", gap: "4px", fontSize: 12.5, fontWeight: 700, color: color.ink2}}>
        {pass ? "–" : match.slot}
        {live && <LiveDot size={6} />}
      </Box>
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          borderRadius: "12px",
          overflow: "hidden",
          background: waiting ? "transparent" : mine ? color.cream : color.white,
          border: live ? `2px solid ${color.red}` : waiting ? `1.5px dashed ${color.divider}` : mine ? `2px solid ${color.navy}` : "1.5px solid transparent",
        }}
      >
        <SideRow side={match.top} waiting={waiting} look={look} />
        <Box sx={{height: "1px", background: color.divider, mx: "10px"}} />
        <SideRow side={match.bottom} waiting={waiting} look={look} />
      </Box>
    </Box>
  );
}

function SideRow({side, waiting, look}: {side: BracketSide; waiting: boolean; look: BoardLook}) {
  const pass = side.name === "Slobodan prolaz";
  return (
    <Box sx={{height: look.rowH, display: "flex", alignItems: "center", gap: "8px", px: "10px"}}>
      {side.team_id != null && side.team_id > 0 && <InitialsAvatar name={side.name} size={Math.round(look.rowH * 0.65)} />}
      <Box
        component="span"
        sx={{
          flex: 1,
          minWidth: 0,
          fontSize: look.fontSize,
          fontWeight: side.won ? 800 : 500,
          fontStyle: pass ? "italic" : "normal",
          color: (waiting && !side.known) || pass ? color.muted : color.ink,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {side.name}
      </Box>
      {side.points != null && (
        <Box component="span" sx={{flex: "none", fontSize: 12.5, fontWeight: 600, color: color.ink2, fontVariantNumeric: "tabular-nums"}}>
          {side.points}
        </Box>
      )}
      {side.wins != null && (
        <Box component="span" sx={{flex: "none", minWidth: 14, textAlign: "right", fontFamily: font.display, fontSize: look.fontSize + 4, fontWeight: 800, fontVariantNumeric: "tabular-nums"}}>
          {side.wins}
        </Box>
      )}
    </Box>
  );
}
