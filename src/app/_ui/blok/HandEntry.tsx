"use client";

import {isHandsChanged} from "@/app/_fetchers/blok";
import type {BlokGameView} from "@/app/_interfaces/blok";
import type {Side} from "@/app/_lib/bela/scoring";
import {
  addZvanje,
  clearPoints,
  clearZvanja,
  entryLocked,
  entryOf,
  entryPreview,
  entryToSave,
  type HandEntry,
  newEntry,
  pickCaller,
  pickSide,
  stiglja,
  twentiesOf,
  typeDigit,
  zvanjaCounts,
  zvanjaSums,
} from "@/app/_lib/blok/entry";
import type {BlokHandInput} from "@/app/_lib/blok/rules";
import {forSide} from "@/app/_lib/blok/rules";
import {HANDS_CHANGED} from "@/app/_lib/validation/validateResult";
import {color, font, teamColor, tint} from "@/app/_styles/tokens";
import {ActionPair, buttonBase, ConfirmSheet, ErrorNote, Screen, tabular} from "@/app/_ui/sp";
import {PointsKeypad, SHORT, SHORTER, ZvanjaButtons} from "@/app/ongoing-match/ui/WizardParts";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import {Box} from "@mui/material";
import React, {useState} from "react";

// Upis igre (canvas BlokUpisIgre, note d5; the sides' boxes and Tko je zvao as canvas T3, the start as A5): everything on
// one screen, no steps. The sides' boxes on top pick whose game points and zvanja are typed (each shows the side's total,
// its game points and its zvanja), then Tko je zvao, Zvanja (20 · 50 · 100 · 150 · 200, Obriši zvanja) and Igra (the
// keypad with Štiglja), Nazad and Spremi at the bottom. Until Tko je zvao is picked the zvanja and the keypad are lightly
// greyed and off; Tko je zvao and the sides' boxes are on, and a side's box then also makes that side the caller (the
// user, 7.12., A5, DECISIONS 126). A tap on a side's board on the scorepad opens it with the caller picked. The zvanja
// and the keypad are the league's (WizardParts); the rules are entry.ts. Like the league's hand steps it has no top row
// (DECISIONS 108). On a short screen (iPhone SE, a phone browser with its toolbars) the parts get lower so the hand
// still fits without scrolling, and the sides' boxes stay above the scrolling part, so the number being typed and whose
// it is never scroll away.

const label = {m: 0, fontSize: 12, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: color.muted} as const;
// a titled part (Tko je zvao, Zvanja, Igra)
const part = {display: "flex", flexDirection: "column", gap: "8px", [SHORT]: {gap: "6px"}, [SHORTER]: {gap: "3px"}} as const;
const gaps = {gap: "14px", [SHORT]: {gap: "10px"}, [SHORTER]: {gap: "8px"}} as const;
const clamp = (lines: number) => ({display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden"}) as const;
const big = {fontFamily: font.display, fontWeight: 800, lineHeight: 1, ...tabular} as const;

// The sides' boxes (T3): the name, the side's total as Spremi will save it, and a strip with its game points and its
// zvanja. The picked side is filled in its team's colour, but only once there is a caller (before it no side is picked).
function SideBoxes({
  names,
  points,
  zvanja,
  sums,
  fell,
  active,
  onPick,
}: {
  names: string[];
  points: [number, number];
  zvanja: [number, number];
  sums: [number, number];
  fell: 0 | 1 | null;
  active: 0 | 1 | null;
  onPick: (i: 0 | 1) => void;
}) {
  return (
    <Box role="radiogroup" aria-label="Igra: upis za ekipu" sx={{display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "12px", flex: "none"}}>
      {([0, 1] as const).map((i) => {
        const on = active === i;
        return (
          <Box
            key={i}
            component="button"
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={`${names[i]}: igra ${points[i]}`}
            onClick={() => onPick(i)}
            sx={{
              ...buttonBase,
              height: 156,
              [SHORT]: {height: 104},
              [SHORTER]: {height: 76},
              minWidth: 0,
              borderRadius: "20px",
              border: `2.5px solid ${teamColor[i]}`,
              background: on ? teamColor[i] : color.white,
              color: on ? color.white : teamColor[i],
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              textAlign: "left",
              transition: "background 200ms ease, color 200ms ease",
            }}
          >
            <Box component="span" sx={{flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "space-between", p: "12px 14px 10px", [SHORT]: {p: "7px 12px 5px"}, [SHORTER]: {p: "5px 12px 4px"}}}>
              <Box component="span" sx={{flex: "none", fontSize: 15, fontWeight: 700, lineHeight: 1.2, ...clamp(2), [SHORT]: {fontSize: 13, lineHeight: 1.15}, [SHORTER]: {WebkitLineClamp: 1}}}>
                {names[i]}
              </Box>
              <Box component="span" sx={{...big, flex: "none", fontSize: 56, letterSpacing: "-.01em", [SHORT]: {fontSize: 28}, [SHORTER]: {fontSize: 26}}}>
                {sums[i]}
              </Box>
            </Box>
            <Box
              component="span"
              sx={{
                height: 34,
                [SHORT]: {height: 28},
                [SHORTER]: {height: 24, px: "12px"},
                flex: "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                px: "14px",
                background: on ? tint.black[14] : tint.navy[7],
                fontSize: 14,
                fontWeight: 700,
                transition: "background 200ms ease",
              }}
            >
              <Box component="span" sx={{whiteSpace: "nowrap"}}>
                <Box component="span" sx={{...big, fontSize: 17}}>
                  {points[i]}
                </Box>
                {fell === i && " · pad"}
              </Box>
              <Box
                component="span"
                sx={{
                  px: "8px",
                  py: "1px",
                  borderRadius: "8px",
                  fontSize: 14,
                  fontWeight: 800,
                  ...tabular,
                  background: on ? color.cream : tint.creamOnNavy[55],
                  color: on ? color.navy : color.faint,
                  transition: "background 200ms ease, color 200ms ease",
                }}
              >
                +{zvanja[i]}
              </Box>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

// Tko je zvao (T3): a radio circle that fills in the team's colour with a white check, and the name on up to two lines
function CallerRow({names, caller, onPick}: {names: string[]; caller: 0 | 1 | null; onPick: (i: 0 | 1) => void}) {
  return (
    <Box role="radiogroup" aria-labelledby="blok-caller" sx={{display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "12px"}}>
      {([0, 1] as const).map((i) => {
        const on = caller === i;
        return (
          <Box
            key={i}
            component="button"
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(i)}
            sx={{
              ...buttonBase,
              height: 56,
              [SHORT]: {height: 44},
              [SHORTER]: {height: 36},
              minWidth: 0,
              p: "0 10px 0 12px",
              borderRadius: "16px",
              border: `2px solid ${on ? tint.navy[35] : tint.navy[18]}`,
              background: color.white,
              color: color.ink,
              display: "flex",
              alignItems: "center",
              gap: "8px",
              textAlign: "left",
              transition: "border-color 160ms ease",
            }}
          >
            <Box
              component="span"
              aria-hidden
              sx={{
                flex: "none",
                width: 22,
                height: 22,
                boxSizing: "border-box",
                borderRadius: "50%",
                border: `2px solid ${on ? teamColor[i] : tint.navy[30]}`,
                background: on ? teamColor[i] : "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "background 140ms ease, border-color 140ms ease",
              }}
            >
              <CheckRoundedIcon sx={{fontSize: 16, color: color.white, opacity: on ? 1 : 0, transform: on ? "scale(1)" : "scale(.3)", transition: "opacity 120ms ease, transform 200ms cubic-bezier(.34,1.32,.5,1)"}} />
            </Box>
            <Box component="span" sx={{minWidth: 0, fontSize: 14, fontWeight: 700, lineHeight: 1.2, ...clamp(2), [SHORTER]: {fontSize: 13}}}>
              {names[i]}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

export function BlokHandEntry({
  view,
  handId,
  caller,
  onSave,
  onBack,
}: {
  view: BlokGameView;
  // a saved hand to correct, or a new one
  handId: number | null;
  // the side whose board was tapped (a new hand)
  caller: Side | null;
  // expectedHands: the hands the scorepad showed, or null when the player said another phone's hand is a different one
  onSave: (hand: BlokHandInput, expectedHands: number | null) => Promise<void>;
  onBack: () => void;
}) {
  const s = view.series;
  const mine = s.viewerSide;
  const sideAt = (i: 0 | 1): Side => (mine === 1 ? ((i + 1) as Side) : ((2 - i) as Side));
  const indexOf = (side: Side): 0 | 1 => (mine === 1 ? side - 1 : 2 - side) as 0 | 1;
  const names = forSide([s.sides[0].name, s.sides[1].name], mine);
  const editing = handId == null ? null : view.hands.find((h) => h.id === handId) ?? null;
  const [entry, setEntry] = useState<HandEntry>(() => {
    if (editing) return entryOf(editing, mine);
    const e = newEntry(mine);
    return caller ? pickCaller(e, caller) : e;
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [ask, setAsk] = useState<BlokHandInput | null>(null);
  // the hands the scorepad showed when this entry opened
  const [expected] = useState(view.hands.length);

  const preview = entryPreview(entry);
  const locked = entryLocked(entry);
  const active = indexOf(entry.active);
  const fell = preview.fell == null ? null : indexOf(preview.fell);
  const number = editing ? view.hands.indexOf(editing) + 1 : view.hands.length + 1;

  const save = async (hand: BlokHandInput, expectedHands: number | null) => {
    setSaving(true);
    setError(null);
    try {
      await onSave(hand, expectedHands);
    } catch (e) {
      if (isHandsChanged(e)) setAsk(hand);
      else setError(e instanceof Error ? e.message : "Igra nije spremljena.");
      setSaving(false);
    }
  };
  const spremi = () => {
    const r = entryToSave(entry, s.declarations);
    if ("error" in r) return setError(r.error);
    save(r.hand, editing ? null : expected);
  };

  return (
    <Screen fill sx={{pt: "calc(18px + env(safe-area-inset-top))", ...gaps, [SHORTER]: {gap: "8px", pt: "calc(12px + env(safe-area-inset-top))", pb: "calc(16px + env(safe-area-inset-bottom))"}}}>
      <Box component="h1" sx={{...label, fontSize: 13, display: "flex", justifyContent: "space-between"}}>
        <span>Upis igre</span>
        <Box component="span" sx={{color: color.faint}}>
          {editing ? `Ispravak ${number}. igre` : `${number}. igra`}
        </Box>
      </Box>
      <SideBoxes
        names={names}
        points={forSide(entry.gamePoints, mine)}
        zvanja={forSide(zvanjaSums(entry), mine)}
        sums={forSide(preview.sums, mine)}
        fell={fell}
        active={locked ? null : active}
        onPick={(i) => setEntry((e) => pickSide(e, sideAt(i)))}
      />
      <Box sx={{flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", ...gaps, m: "0 -4px", p: "0 4px"}}>
        <Box sx={part}>
          <Box component="h2" id="blok-caller" sx={label}>
            Tko je zvao
          </Box>
          <CallerRow names={names} caller={entry.caller == null ? null : indexOf(entry.caller)} onPick={(i) => setEntry((e) => pickCaller(e, sideAt(i)))} />
        </Box>
        {/* before the caller the zvanja and the keypad are greyed as one (0.45), not each key on its own */}
        <Box sx={{display: "flex", flexDirection: "column", ...gaps, opacity: locked ? 0.45 : 1, transition: "opacity 200ms ease", ...(locked && {"& button:disabled": {opacity: 1}})}}>
        <Box sx={part}>
          <Box component="h2" sx={label}>
            Zvanja
          </Box>
          <ZvanjaButtons
            label={names[active]}
            counts={zvanjaCounts(entry, entry.active)}
            team={active}
            onAdd={(v) => setEntry((e) => addZvanje(e, v, s.declarations))}
            onClear={() => setEntry((e) => clearZvanja(e))}
            declarations={s.declarations}
            twenties={twentiesOf(entry)}
            compact
            disabled={locked}
          />
        </Box>
        <Box sx={part}>
          <Box component="h2" sx={label}>
            Igra
          </Box>
          <PointsKeypad
            onDigit={(d) => setEntry((e) => typeDigit(e, d))}
            onStiglja={() => {
              const r = stiglja(entry);
              if ("error" in r) setError(r.error);
              else {
                setError(null);
                setEntry(r);
              }
            }}
            stiglja={entry.stiglja}
            onClear={() => setEntry((e) => clearPoints(e))}
            keysOff={entry.stiglja}
            compact
            disabled={locked}
          />
        </Box>
        </Box>
      </Box>
      {error && <ErrorNote>{error}</ErrorNote>}
      <ActionPair onBack={onBack} nextLabel="Spremi" onNext={spremi} nextLoading={saving} />
      <ConfirmSheet
        open={ask != null}
        onClose={() => {
          setAsk(null);
          onBack();
        }}
        onConfirm={() => {
          const hand = ask;
          setAsk(null);
          if (hand) save(hand, null);
        }}
        title="Je li ovo nova igra?"
        text={HANDS_CHANGED}
        action="Upiši i ovu"
        icon={<ContentCopyRoundedIcon />}
        danger={false}
      />
    </Screen>
  );
}

// the side a query names (?zvao=1), or null
export function sideParam(value: string | null): Side | null {
  return value === "1" ? 1 : value === "2" ? 2 : null;
}
