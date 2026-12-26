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
  totalLabel,
  twentiesOf,
  typeDigit,
  zvanjaCounts,
  zvanjaSums,
} from "@/app/_lib/blok/entry";
import type {BlokHandInput} from "@/app/_lib/blok/rules";
import {forSide} from "@/app/_lib/blok/rules";
import {HANDS_CHANGED} from "@/app/_lib/validation/validateResult";
import {color, font, teamColor, tint} from "@/app/_styles/tokens";
import {ActionPair, buttonBase, ConfirmSheet, ErrorNote, FitText, Screen, tabular, visuallyHidden} from "@/app/_ui/sp";
import {useSwipe} from "@/app/_ui/sp/useSwipe";
import {PointsKeypad, SHORT, SHORTER, ZvanjaButtons} from "@/app/ongoing-match/ui/WizardParts";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import {Box} from "@mui/material";
import React, {useState} from "react";

// Upis igre (canvas BlokUpisIgre, note d5; the sides' boxes and Tko je zvao as canvas T3, the start as A5): everything on
// one screen, no steps. The sides' boxes on top pick whose game points and zvanja are typed (each shows its game points
// large with its zvanja, and the side's total in a strip under them, canvas A6.1), then Tko je zvao, Zvanja (20 · 50 · 100 · 150 · 200, Obriši zvanja) and Igra (the
// keypad with Štiglja), Nazad and Spremi at the bottom. Until Tko je zvao is picked the zvanja and the keypad are lightly
// greyed and off; Tko je zvao and the sides' boxes are on, and a side's box then also makes that side the caller (the
// user, 7.12., A5, DECISIONS 126). A tap on a side's board on the scorepad opens it with the caller picked. The zvanja
// and the keypad are the league's (WizardParts); the rules are entry.ts. Like the league's hand steps it has no top row
// (DECISIONS 108), and since 8.12. no visible "Upis igre · n. igra" line either (the user: no room for it; the heading
// is for screen readers). A hand never needs a scroll (the user, 8.12., an iPhone 16 had to): the sides' boxes are low,
// a long team name gets a smaller font, then two lines in a tiny one (FitText), and on a short screen (iPhone SE, a phone
// browser with its toolbars) the parts get lower still; the sides' boxes stay above the part that could scroll, so the
// number being typed and whose it is never scroll away. The room a screen has beyond that is used, not left above
// Nazad · Spremi (the user, 8.12., DECISIONS 140): the sides' boxes, the gaps between the parts and the keypad grow
// into it (grow), and the gap above Nazad · Spremi is one of those gaps. A swipe anywhere on it picks a side as a tap on
// its box does: leftwards the left one, rightwards the right one (the user, 26.12., DECISIONS 232).

const label = {m: 0, fontSize: 12, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: color.muted} as const;
// a titled part (Tko je zvao, Zvanja, Igra)
const part = {display: "flex", flexDirection: "column", gap: "10px", [SHORT]: {gap: "6px"}, [SHORTER]: {gap: "3px"}} as const;
// The gap between two parts, and between the keypad and Nazad · Spremi: 16 px (10, 8 on short screens) and a share of the
// room left. The room goes to the parts by these weights (flex-grow): a gap 1, the sides' boxes 2, the keypad 2 (half a
// share a row of keys); the cards first take their 16 px under the status bar (underBar, 8, capped). The sides' boxes and
// the keypad are flex items with these weights; the parts whose rows don't grow (Tko je zvao, Zvanja) keep their height.
const grow = {gap: 1, boxes: 2, keypad: 2, underBar: 8} as const;
const gap = {flex: `${grow.gap} 0 16px`, [SHORT]: {flexBasis: "10px"}, [SHORTER]: {flexBasis: "8px"}} as const;
function Gap() {
  return <Box aria-hidden sx={gap} />;
}
const big = {fontFamily: font.display, fontWeight: 800, lineHeight: 1, ...tabular} as const;
// a narrow phone (360 px wide)
const NARROW = "@media (max-width: 374.98px)";
// Where the app runs under the status bar, iOS hazes the strip below it, so the cards move down out of it (DECISIONS
// 133): up to 16 px, out of the room left (it takes 8 shares of it before the rest grows), so it never makes the keys
// scroll; with no inset (a computer, most browsers) it is 0.
const underBar = {flex: `${grow.underBar} 0 0px`, maxHeight: "min(16px, env(safe-area-inset-top))"} as const;
// The game points as the sides' box grows (DECISIONS 140): half of what the box grew, as far as the box's width lets
// 252 and +150 sit side by side (23 % of it, under the 24 % of 40 px on a 393 px phone), never smaller than before
// (40 px; 34 on a narrow phone, 28 and 22 on short screens, where the box's inside is 101, 83 and 71 px high).
const pointsFont = (base: number, inside: number) => `max(${base}px, min(${base}px + (100cqh - ${inside}px) / 2, 23cqw))`;
// Under Nazad · Spremi: 24 px (16 on the shortest screens), or the phone's bottom safe area where it is larger, not
// the two added up; the home indicator already has its room in the safe area (issue 129, DECISIONS 134).
const BOTTOM = "max(24px, env(safe-area-inset-bottom))";
const BOTTOM_SHORTER = "max(16px, env(safe-area-inset-bottom))";

// The sides' boxes (canvas A6.1, the user 8.12.: "idemo s ovim dizajnom"): the name (smaller, then on two tiny lines
// when long), the game points typed for the side, large, with its zvanja in the cream pill, and a strip with the side's
// total as Spremi will save it, under Ukupno, or Pad or Štiglja when that is the hand (totalLabel). The picked side is
// filled in its team's colour, but only once there is a caller (before it no side is picked). On a narrow phone (360 px)
// the game points are a little smaller, so 252 and +150 fit side by side.
function SideBoxes({
  names,
  points,
  zvanja,
  sums,
  labels,
  active,
  onPick,
}: {
  names: string[];
  points: [number, number];
  zvanja: [number, number];
  sums: [number, number];
  labels: [string, string];
  active: 0 | 1 | null;
  onPick: (i: 0 | 1) => void;
}) {
  return (
    <Box role="radiogroup" aria-label="Igra: upis za ekipu" sx={{display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gridTemplateRows: "minmax(0,1fr)", gap: "12px", flex: `${grow.boxes} 0 auto`}}>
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
              // at least 106 px (88, 76 on short screens), taller with the room the screen has; the game points' size
              // follows its height and width (pointsFont)
              minHeight: 106,
              [SHORT]: {minHeight: 88},
              [SHORTER]: {minHeight: 76},
              containerType: "size",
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
            <Box component="span" sx={{flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "space-between", p: "7px 14px 4px", [SHORT]: {p: "6px 12px 4px"}, [SHORTER]: {p: "4px 12px 3px"}}}>
              <FitText sx={{flex: "none", fontSize: 15, fontWeight: 700, lineHeight: 1.15, [SHORT]: {fontSize: 13}, [SHORTER]: {fontSize: 12}}}>{names[i]}</FitText>
              <Box component="span" sx={{flex: "none", minWidth: 0, display: "flex", alignItems: "center", gap: "8px", [NARROW]: {gap: "6px"}}}>
                <Box component="span" sx={{...big, flex: "none", fontSize: pointsFont(40, 101), letterSpacing: "-.01em", [NARROW]: {fontSize: pointsFont(34, 101)}, [SHORT]: {fontSize: pointsFont(28, 83)}, [SHORTER]: {fontSize: pointsFont(22, 71)}}}>
                  {points[i]}
                </Box>
                <Box
                  component="span"
                  sx={{
                    ...big,
                    flex: "none",
                    p: "3px 9px",
                    borderRadius: "9px",
                    fontSize: 15,
                    [SHORT]: {fontSize: 13, p: "2px 7px", borderRadius: "8px"},
                    [SHORTER]: {fontSize: 12},
                    background: on ? color.cream : tint.creamOnNavy[55],
                    color: on ? color.navy : color.faint,
                    transition: "background 200ms ease, color 200ms ease",
                  }}
                >
                  +{zvanja[i]}
                </Box>
              </Box>
            </Box>
            <Box
              component="span"
              sx={{
                height: 24,
                [SHORT]: {height: 22},
                [SHORTER]: {height: 20, px: "12px"},
                flex: "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                px: "14px",
                background: on ? tint.black[14] : tint.navy[7],
                transition: "background 200ms ease",
              }}
            >
              <Box component="span" sx={{fontSize: 11, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", whiteSpace: "nowrap", opacity: labels[i] === "Ukupno" ? 0.8 : 1, [SHORTER]: {fontSize: 10}}}>
                {labels[i]}
              </Box>
              <Box component="span" sx={{...big, fontSize: 18, [SHORT]: {fontSize: 16}, [SHORTER]: {fontSize: 15}}}>
                {sums[i]}
              </Box>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

// Tko je zvao (T3): a radio circle that fills in the team's colour with a white check, and the name (smaller, then on two
// tiny lines when it is long)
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
              height: 50,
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
            <FitText sx={{flex: 1, fontSize: 15, fontWeight: 700, lineHeight: 1.15, [SHORTER]: {fontSize: 13}}}>{names[i]}</FitText>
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
  const number = editing ? view.hands.indexOf(editing) + 1 : view.hands.length + 1;
  const dim = {opacity: locked ? 0.45 : 1, transition: "opacity 200ms ease", ...(locked && {"& button:disabled": {opacity: 1}})};

  const pick = (i: 0 | 1) => setEntry((e) => pickSide(e, sideAt(i)));
  const swipe = useSwipe((direction) => pick(direction === "left" ? 0 : 1));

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
    <Screen fill gap={0} sx={{pt: "calc(18px + env(safe-area-inset-top))", pb: BOTTOM, [SHORTER]: {pt: "calc(12px + env(safe-area-inset-top))", pb: BOTTOM_SHORTER}}}>
      {/* the swipe's area: no box of its own (the parts stay the screen's flex items), and not the question's sheet */}
      <Box sx={{display: "contents"}} {...swipe}>
        <Box component="h1" sx={visuallyHidden}>
          Upis igre, {editing ? `ispravak ${number}. igre` : `${number}. igra`}
        </Box>
        <Box aria-hidden sx={underBar} />
        <SideBoxes
          names={names}
          points={forSide(entry.gamePoints, mine)}
          zvanja={forSide(zvanjaSums(entry), mine)}
          sums={forSide(preview.sums, mine)}
          labels={forSide([totalLabel(preview, 1), totalLabel(preview, 2)], mine)}
          active={locked ? null : active}
          onPick={pick}
        />
        <Gap />
        {/* it grows by the shares of the gaps and the keypad in it, so they get the same share as the gap above it */}
        <Box sx={{flex: `${3 * grow.gap + grow.keypad} 1 auto`, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", m: "0 -4px", p: "0 4px"}}>
          <Box sx={{...part, flex: "none"}}>
            <Box component="h2" id="blok-caller" sx={label}>
              Tko je zvao
            </Box>
            <CallerRow names={names} caller={entry.caller == null ? null : indexOf(entry.caller)} onPick={(i) => setEntry((e) => pickCaller(e, sideAt(i)))} />
          </Box>
          <Gap />
          {/* before the caller the zvanja and the keypad are greyed (0.45) part by part, not each key on its own */}
          <Box sx={{...part, flex: "none", ...dim}}>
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
          <Gap />
          <Box sx={{...part, flex: `${grow.keypad} 0 auto`, ...dim}}>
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
          {/* the gap above Nazad · Spremi is one of the gaps between the parts (the user, 8.12.) */}
          <Gap />
        </Box>
        {error && (
          <Box sx={{flex: "none", mb: "16px", [SHORT]: {mb: "10px"}, [SHORTER]: {mb: "8px"}}}>
            <ErrorNote>{error}</ErrorNote>
          </Box>
        )}
        <ActionPair onBack={onBack} nextLabel="Spremi" onNext={spremi} nextLoading={saving} />
      </Box>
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
