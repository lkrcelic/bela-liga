"use client";

import useCountUp from "@/app/_hooks/useCountUp";
import type {BlokGameView} from "@/app/_interfaces/blok";
import {boardChange, type BoardState} from "@/app/_lib/blok/boardChange";
import {forSide, gameWinner} from "@/app/_lib/blok/rules";
import {settingsLabel} from "@/app/_lib/blok/view";
import {useTransitionRouter} from "@/app/_lib/viewTransitions";
import {color, font, teamColor} from "@/app/_styles/tokens";
import {ActionBar, ErrorNote, Eyebrow, IconCircleButton, PageBar, PrimaryButton, Screen, visuallyHidden} from "@/app/_ui/sp";
import {HandList, type HandRow, ScorePanel} from "@/app/ongoing-match/ui/BoardParts";
import AddCircleRoundedIcon from "@mui/icons-material/AddCircleRounded";
import DoneRoundedIcon from "@mui/icons-material/DoneRounded";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import {Box} from "@mui/material";
import React, {useEffect, useMemo, useState} from "react";
import {viewerSeat} from "@/app/_lib/blok/dealer";
import {DealerMap} from "./Dealer";

// Bela blok's scorepad (canvas BlokSpMiVi, BlokSpEkipe, BlokSpEkipeKraj): the league's board (ScorePanel, HandList),
// the viewer's side on the left. Mi · Vi has Restart as a round icon next to Home, the title centred (note d1); a team partija shows
// the serija's tally on each board, both boards white (canvas E4: no cream for the viewer's board). Once a side reached the
// target, Kraj partije and Završi partiju in the winner's colour, as Završi meč at a league table. After Upis igre the
// totals count up, the new hand's row slides in (a corrected one flashes) and the winner's number pulses, as in the
// league (the user, 24.12.).

// What each partija's board showed last, so the animation starts from it when the hand entry comes back to the board
const shownBoards = new Map<string, BoardState>();
const boardKey = (view: BlokGameView) => view.publicId ?? `guest-${view.id}`;

// The board opened the hand entry: saving goes back to it instead of pushing it again (the league's wizard does the
// same, handFlow.ts), so the phone's Back doesn't lead into a finished entry
let entryFromBoard = false;
export const markEntryFromBoard = () => {
  entryFromBoard = true;
};
export function takeEntryFromBoard(): boolean {
  const was = entryFromBoard;
  entryFromBoard = false;
  return was;
}

export function BlokScorepad({
  view,
  base,
  onFinish,
  finishing,
  finishError,
  onRestart,
  restarting,
}: {
  view: BlokGameView;
  // the scorepad's address; its hand entry is base/igra
  base: string;
  onFinish: () => void;
  finishing: boolean;
  finishError: string | null;
  // Mi · Vi only
  onRestart?: () => void;
  restarting?: boolean;
}) {
  const router = useTransitionRouter();
  const s = view.series;
  const sides = forSide(s.sides, s.viewerSide);
  const score = forSide(view.score, s.viewerSide);
  const tally = forSide(s.tally, s.viewerSide);
  // the side that reached the target with more points, as the viewer sees it (0: their own)
  const won = gameWinner(view.score, s.target);
  const winner = won == null ? null : ((s.viewerSide === won ? 0 : 1) as 0 | 1);

  // the change since the board was last open: read once, before the board is remembered as it is now
  const [change] = useState(() => boardChange(shownBoards.get(boardKey(view)), view, s.viewerSide));
  useEffect(() => {
    shownBoards.set(boardKey(view), {score: view.score, hands: view.hands});
  }, [view]);
  const shownLeft = useCountUp(score[0], 600, 200, change?.from[0]);
  const shownRight = useCountUp(score[1], 600, 200, change?.from[1]);
  const shown = [shownLeft, shownRight];

  // the celebration starts once the count-up has (nearly) arrived, as at a league table
  const [celebrate, setCelebrate] = useState<0 | 1 | null>(null);
  useEffect(() => {
    setCelebrate(null);
    if (winner == null) return;
    const t = setTimeout(() => setCelebrate(winner), 850);
    return () => clearTimeout(t);
  }, [winner]);

  const rows: HandRow[] = useMemo(
    () =>
      view.hands.map((h) => {
        const [left, right] = forSide(h.totals, s.viewerSide);
        const animate = h.id === change?.added ? "in" : h.id === change?.changed ? "flash" : undefined;
        return {id: h.id, left, right, animate};
      }),
    [view.hands, s.viewerSide, change]
  );

  const open = (query: string) => {
    markEntryFromBoard();
    router.push(`${base}/igra${query}`);
  };
  // the side whose board was tapped called trumps (its number in the serija's own order)
  const callerQuery = (i: 0 | 1) => `?zvao=${s.viewerSide === 1 ? i + 1 : 2 - i}`;

  return (
    <Screen fill gap={0} sx={{pt: "calc(14px + env(safe-area-inset-top))"}}>
      <Box sx={{display: "flex", flexDirection: "column", gap: "12px"}}>
        <PageBar
          title={
            <Box component="span" sx={{display: "block", textAlign: "center", fontFamily: font.body, fontSize: 13, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: color.muted}}>
              {settingsLabel(s.target, s.declarations)}
            </Box>
          }
          heading={false}
          centered
          nav={{canGoBack: true, previousLabel: null, back: () => router.push("/blok", "back"), home: () => router.push("/", "back")}}
          right={
            onRestart && (
              <IconCircleButton label="Restart: partija ispočetka" size={44} onClick={onRestart} disabled={restarting || view.hands.length === 0} sx={{"& svg": {fontSize: 24}}}>
                <RestartAltRoundedIcon aria-hidden />
              </IconCircleButton>
            )
          }
        />
        <Box component="h1" sx={visuallyHidden}>
          {sides[0].name} · {sides[1].name}
        </Box>
        <Box sx={{display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "12px"}}>
          {([0, 1] as const).map((i) => (
            <ScorePanel
              key={i}
              index={i}
              name={sides[i].name}
              wins={0}
              tally={tally[i]}
              total={shown[i]}
              finalTotal={score[i]}
              threshold={s.target}
              celebrate={celebrate === i}
              onPick={winner == null ? () => open(callerQuery(i)) : undefined}
              pickLabel={`Upiši igru, zvala je strana ${sides[i].name}`}
            />
          ))}
        </Box>
      </Box>
      {/* Tko miješa (dizajn B): the small table between the boards and the hands, a tap changes the dealer */}
      <DealerMap
        dealer={view.dealer == null ? null : viewerSeat(view.dealer, s.viewerSide)}
        dir={s.dealDir}
        onOpen={() => router.push(`${base}/mijesa`)}
      />
      <HandList rows={rows} onOpen={(id) => open(`?igra=${id}`)} sx={{mt: "32px"}} />
      <ActionBar sx={{pt: "14px"}}>
        {winner != null && (
          <Box sx={{p: "14px 16px", borderRadius: "18px", background: color.white, display: "flex", flexDirection: "column", gap: "4px"}}>
            <Eyebrow>Kraj partije</Eyebrow>
            <Box sx={{fontSize: 16, fontWeight: 600, lineHeight: 1.35}}>
              Pobjednik partije: {sides[winner].name}. Dodirni igru za ispravak ili završi partiju.
            </Box>
          </Box>
        )}
        {finishError && <ErrorNote>{finishError}</ErrorNote>}
        {winner != null ? (
          <PrimaryButton icon={<DoneRoundedIcon />} bg={teamColor[winner]} onClick={onFinish} loading={finishing}>
            Završi partiju
          </PrimaryButton>
        ) : (
          <PrimaryButton icon={<AddCircleRoundedIcon />} onClick={() => open("")}>
            Upiši igru
          </PrimaryButton>
        )}
      </ActionBar>
    </Screen>
  );
}
