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
} from "@/app/_lib/blok/entry";
import type {BlokHandInput} from "@/app/_lib/blok/rules";
import {forSide} from "@/app/_lib/blok/rules";
import {HANDS_CHANGED} from "@/app/_lib/validation/validateResult";
import {color, font, teamColor} from "@/app/_styles/tokens";
import {ActionPair, buttonBase, ConfirmSheet, ErrorNote, Screen} from "@/app/_ui/sp";
import {PointsKeypad, SHORT, SHORTER, TeamValueBoxes, ZvanjaButtons} from "@/app/ongoing-match/ui/WizardParts";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import {Box} from "@mui/material";
import React, {useState} from "react";

// Upis igre (canvas BlokUpisIgre, note d5): everything on one screen, no steps. The sides' boxes on top pick whose
// game points and zvanja are typed, then Tko je zvao, Zvanja (20 · 50 · 100 · 150 · 200, Obriši zvanja) and Igra (the
// keypad with Štiglja), Nazad and Spremi at the bottom. Until Tko je zvao is picked the sides, the zvanja and the keypad
// are off (DECISIONS 123); a tap on a side's board on the scorepad opens it with the caller picked. The parts are the
// league's hand entry's (WizardParts); the rules are entry.ts. Like the league's hand steps it has no top row
// (DECISIONS 108). On a short screen (iPhone SE, a phone browser with its toolbars) the parts get lower so the hand
// still fits without scrolling, and the Igra boxes stay above the scrolling part, so the number being typed and whose
// it is never scroll away.

const label = {m: 0, fontSize: 12, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: color.muted} as const;
// a titled part (Tko je zvao, Zvanja, Igra)
const part = {display: "flex", flexDirection: "column", gap: "8px", [SHORT]: {gap: "6px"}, [SHORTER]: {gap: "3px"}} as const;
const gaps = {gap: "14px", [SHORT]: {gap: "10px"}, [SHORTER]: {gap: "8px"}} as const;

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
      <TeamValueBoxes
        names={names}
        label="Igra"
        values={forSide(entry.gamePoints, mine)}
        sums={forSide(preview.sums, mine)}
        fell={fell}
        active={active}
        onPick={(i) => setEntry((e) => pickSide(e, sideAt(i)))}
        disabled={locked}
        compact
      />
      <Box sx={{flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", ...gaps, m: "0 -4px", p: "0 4px"}}>
        <Box sx={part}>
          <Box component="h2" id="blok-caller" sx={label}>
            Tko je zvao
          </Box>
          <Box role="radiogroup" aria-labelledby="blok-caller" sx={{display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "10px"}}>
            {([0, 1] as const).map((i) => {
              const on = entry.caller === sideAt(i);
              return (
                <Box
                  key={i}
                  component="button"
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setEntry((e) => pickCaller(e, sideAt(i)))}
                  sx={{...buttonBase, height: 48, [SHORT]: {height: 42}, [SHORTER]: {height: 34}, minWidth: 0, px: "8px", borderRadius: "14px", border: `2px solid ${teamColor[i]}`, background: on ? teamColor[i] : color.white, color: on ? color.white : teamColor[i], display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", fontFamily: font.display, fontSize: 17, fontWeight: 700}}
                >
                  {on && <CheckCircleRoundedIcon aria-hidden sx={{fontSize: 20}} />}
                  <Box component="span" sx={{overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>
                    {names[i]}
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Box>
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
