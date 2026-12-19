"use client";

import useElementSize from "@/app/_hooks/useElementSize";
import type {KoloView, TournamentStage} from "@/app/_interfaces/tournament";
import {centerOn, fitView, panBy, pinchView, viewRect, wheelView, zoomAt, type View} from "@/app/_lib/ui/bracketLayout";
import {playoffBracket} from "@/app/_lib/ui/tournamentScreen";
import {color, shadow, tint} from "@/app/_styles/tokens";
import {buttonBase} from "@/app/_ui/sp";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import FitScreenRoundedIcon from "@mui/icons-material/FitScreenRounded";
import MyLocationRoundedIcon from "@mui/icons-material/MyLocationRounded";
import PinchRoundedIcon from "@mui/icons-material/PinchRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import {Box, SxProps, Theme} from "@mui/material";
import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {BracketBoard, boardLayout, PHONE_LOOK} from "./BracketBoard";

// Kostur on the phone (canvas Format turnira PO3; DECISIONS 182), as Karta on Zajednica: the bracket is moved with a
// finger and pinched (a mouse drags and its wheel zooms), + and − zoom around the middle, fit_screen shows it all; the
// whole bracket small at the top right with a frame on the part shown; Moja ekipa brings the viewer's latest match to
// the middle. It opens on that match, else on the whole bracket. The pan and zoom are bracketLayout's (pure, tested).

const STEP = 1.35;

export function BracketMap({stage, kolos, myTeamId = null, sx}: {stage: TournamentStage; kolos: KoloView[]; myTeamId?: number | null; sx?: SxProps<Theme>}) {
  const rounds = useMemo(() => playoffBracket(stage, kolos), [stage, kolos]);
  const layout = useMemo(() => boardLayout(rounds, PHONE_LOOK), [rounds]);
  const board = {width: layout.width, height: layout.height};
  const [areaRef, area] = useElementSize<HTMLDivElement>();
  const el = useRef<HTMLDivElement | null>(null);
  const [view, setView] = useState<View | null>(null);
  const viewRef = useRef<View | null>(null);
  viewRef.current = view;
  const [touched, setTouched] = useState(false);
  // one ref for the size and the pointer's place: a new function each render would measure the map again each render
  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      el.current = node;
      areaRef(node);
    },
    [areaRef]
  );

  // the viewer's latest match: its box (the last round they are seated in)
  const myBox = useMemo(() => {
    if (myTeamId == null) return null;
    const at = (m: {top: {team_id: number | null}; bottom: {team_id: number | null}}) => m.top.team_id === myTeamId || m.bottom.team_id === myTeamId;
    let found: (typeof layout.boxes)[number] | null = null;
    rounds.forEach((r, ri) => {
      r.matches.forEach((m, i) => {
        if (at(m)) found = layout.boxes.find((b) => b.round === ri && b.index === i && !b.third) ?? found;
      });
      if (r.third && at(r.third)) found = layout.boxes.find((b) => b.third) ?? found;
    });
    return found as (typeof layout.boxes)[number] | null;
  }, [rounds, layout, myTeamId]);

  // the first view once the map has a size (on the team's match, else the whole bracket); a new size (the panel grew)
  // keeps the view on the board. Only the size starts it: the results come in again every 30 s with new objects
  const home = useRef((size: {width: number; height: number}) => (myBox ? centerOn(myBox, 1, board, size) : fitView(board, size)));
  home.current = (size) => (myBox ? centerOn(myBox, 1, board, size) : fitView(board, size));
  useEffect(() => {
    if (!area || area.width === 0) return;
    setView((v) => (v ? panBy(v, 0, 0, board, area) : home.current(area)));
  }, [area?.width, area?.height]); // eslint-disable-line react-hooks/exhaustive-deps

  // fingers on the map: one drags it, two pinch it around their middle
  const pointers = useRef(new Map<number, {x: number; y: number}>());
  const local = (e: {clientX: number; clientY: number}) => {
    const r = el.current!.getBoundingClientRect();
    return {x: e.clientX - r.left, y: e.clientY - r.top};
  };
  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, local(e));
    setTouched(true);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const before = pointers.current.get(e.pointerId);
    const v = viewRef.current;
    if (!before || !v || !area) return;
    const now = local(e);
    const others = Array.from(pointers.current.entries()).filter(([id]) => id !== e.pointerId);
    if (others.length === 0) {
      setView(panBy(v, now.x - before.x, now.y - before.y, board, area));
    } else {
      const other = others[0][1];
      setView(pinchView(v, [before, other], [now, other], board, area));
    }
    pointers.current.set(e.pointerId, now);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
  };
  // the wheel zooms where the mouse is (not the page's scroll)
  useEffect(() => {
    const node = el.current;
    if (!node || !area) return;
    const wheel = (e: WheelEvent) => {
      const v = viewRef.current;
      if (!v) return;
      e.preventDefault();
      setView(wheelView(v, e.deltaY, local(e), board, area));
    };
    node.addEventListener("wheel", wheel, {passive: false});
    return () => node.removeEventListener("wheel", wheel);
  }, [area?.width, area?.height, board.width, board.height]); // eslint-disable-line react-hooks/exhaustive-deps

  const zoom = (f: number) => view && area && setView(zoomAt(view, f, {x: area.width / 2, y: area.height / 2}, board, area));
  // the part shown, cut to the board (none when the whole board is shown)
  const shown = view && area ? viewRect(view, area) : null;
  const frame =
    shown && (shown.x > 0 || shown.y > 0 || shown.x + shown.width < board.width || shown.y + shown.height < board.height)
      ? (() => {
          const x = Math.max(0, shown.x);
          const y = Math.max(0, shown.y);
          return {x, y, width: Math.min(board.width, shown.x + shown.width) - x, height: Math.min(board.height, shown.y + shown.height) - y};
        })()
      : null;
  const mini = 104 / Math.max(board.width, board.height);

  return (
    <Box
      ref={setRef}
      component="section"
      aria-label="Kostur"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      sx={{position: "relative", overflow: "hidden", touchAction: "none", userSelect: "none", background: color.paper, cursor: "grab", "&:active": {cursor: "grabbing"}, ...sx}}
    >
      {view && (
        <Box data-view={`${Math.round(view.x)},${Math.round(view.y)},${view.k.toFixed(2)}`} sx={{position: "absolute", left: 0, top: 0, width: layout.width, height: layout.height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, transformOrigin: "0 0"}}>
          <BracketBoard rounds={rounds} look={PHONE_LOOK} layout={layout} mine={myTeamId} />
        </Box>
      )}
      {/* the whole bracket, small, with the part shown framed */}
      <Box aria-hidden sx={{position: "absolute", top: 10, right: 10, p: "6px", borderRadius: "12px", background: tint.navy[7], backdropFilter: "blur(2px)", pointerEvents: "none"}}>
        <Box component="svg" width={board.width * mini} height={board.height * mini} sx={{display: "block"}}>
          {layout.boxes.map((b) => (
            <rect key={`${b.round}-${b.index}-${b.third ? "t" : ""}`} x={b.x * mini} y={b.y * mini} width={b.w * mini} height={b.h * mini} rx={1.5} fill={color.white} />
          ))}
          {frame && <rect x={frame.x * mini} y={frame.y * mini} width={frame.width * mini} height={frame.height * mini} fill="none" stroke={color.navy} strokeWidth={1.5} rx={2} />}
        </Box>
      </Box>
      {!touched && (
        <Box aria-hidden sx={{position: "absolute", left: 12, top: 12, display: "flex", alignItems: "center", gap: "6px", px: "10px", height: 30, borderRadius: "10px", background: color.white, boxShadow: shadow.card, fontSize: 12.5, fontWeight: 600, color: color.ink2, pointerEvents: "none", "& svg": {fontSize: 16}}}>
          <PinchRoundedIcon />
          Povuci i raširi prste
        </Box>
      )}
      <Box sx={{position: "absolute", right: 10, bottom: 10, display: "flex", flexDirection: "column", gap: "6px"}} onPointerDown={(e) => e.stopPropagation()}>
        <MapButton label="Povećaj kostur" onClick={() => zoom(STEP)}>
          <AddRoundedIcon />
        </MapButton>
        <MapButton label="Smanji kostur" onClick={() => zoom(1 / STEP)}>
          <RemoveRoundedIcon />
        </MapButton>
        <MapButton label="Cijeli kostur" onClick={() => area && setView(fitView(board, area))}>
          <FitScreenRoundedIcon />
        </MapButton>
      </Box>
      {myBox && (
        <Box
          component="button"
          type="button"
          onPointerDown={(e: React.PointerEvent) => e.stopPropagation()}
          onClick={() => area && setView(centerOn(myBox, Math.max(1, view?.k ?? 1), board, area))}
          sx={{...buttonBase, position: "absolute", left: 10, bottom: 10, height: 42, px: "14px", display: "flex", alignItems: "center", gap: "6px", borderRadius: "14px", background: color.navy, color: color.white, fontSize: 14.5, fontWeight: 700, boxShadow: shadow.card, "& svg": {fontSize: 18}}}
        >
          <MyLocationRoundedIcon aria-hidden />
          Moja ekipa
        </Box>
      )}
    </Box>
  );
}

function MapButton({label, onClick, children}: {label: string; onClick: () => void; children: React.ReactNode}) {
  return (
    <Box
      component="button"
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      sx={{...buttonBase, width: 42, height: 42, borderRadius: "12px", background: color.white, color: color.navy, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: shadow.card, "& svg": {fontSize: 22}}}
    >
      {children}
    </Box>
  );
}
