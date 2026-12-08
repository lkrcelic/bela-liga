"use client";

import {color, ease, font, shadow, teamColor} from "@/app/_styles/tokens";
import {buttonBase, tabular} from "@/app/_ui/sp";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import {zvanjaChoices, zvanjeBlocked, zvanjeLabel} from "@/app/_lib/bela/declarations";
import {Box} from "@mui/material";
import React from "react";

// The parts of the hand entry steps (Claude Design ScorepadPhone: trump, zvanja, score), shared by the players' wizard
// and the admin's phone scorepad (admin-mobile 26–28). They only draw; the caller keeps the hand. Index 0 is the left
// team (green), 1 the right one (red).

export const ZVANJA_VALUES = [20, 50, 100, 150, 200] as const;

// Step 1: the two big team cards, one picked as the caller
export function CallerCards({names, caller, onPick, disabled}: {names: readonly [string, string] | string[]; caller: 0 | 1 | null; onPick: (i: 0 | 1) => void; disabled?: boolean}) {
  return (
    <Box role="radiogroup" aria-label="Tko je zvao" sx={{flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", alignContent: "center", py: "16px"}}>
      {([0, 1] as const).map((i) => {
        const on = caller === i;
        return (
          <Box
            key={i}
            component="button"
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onPick(i)}
            sx={{
              ...buttonBase,
              position: "relative",
              height: 200,
              borderRadius: "24px",
              border: `2.5px solid ${teamColor[i]}`,
              background: color.white,
              overflow: "hidden",
              animation: on ? "spSel 420ms cubic-bezier(.3,1.4,.5,1)" : "none",
            }}
          >
            <Box
              aria-hidden
              sx={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 270,
                height: 270,
                borderRadius: "50%",
                background: teamColor[i],
                transform: `translate(-50%,-50%) scale(${on ? 1 : 0})`,
                transition: `transform 360ms ${ease}`,
              }}
            />
            <Box
              sx={{
                position: "relative",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                px: "10px",
                color: on ? color.white : teamColor[i],
                transition: "color 200ms ease",
              }}
            >
              <CheckCircleRoundedIcon
                aria-hidden
                sx={{
                  fontSize: 34,
                  opacity: on ? 1 : 0,
                  transform: on ? "scale(1)" : "scale(.4)",
                  transition: "opacity 200ms ease 120ms, transform 300ms cubic-bezier(.3,1.5,.5,1) 120ms",
                }}
              />
              <Box component="span" sx={{fontFamily: font.display, fontSize: 22, fontWeight: 700, overflowWrap: "anywhere", textAlign: "center"}}>
                {names[i]}
              </Box>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

// A compact screen that holds the whole hand (Bela blok's Upis igre) must fit above Nazad · Spremi on an iPhone SE
// (667 px) and in a phone browser with its toolbars (~550 px): below these heights the compact parts get lower. Upis
// igre at full size needs 750 px, so a window of 721–750 px (a phone browser with its bars small, 8.12.) is short too
// and grows into its room from the short sizes instead of scrolling (DECISIONS 140).
export const SHORT = "@media (max-height: 750px)";
export const SHORTER = "@media (max-height: 600px)";

// Steps 2 and 3: the two team boxes that pick which team the zvanja or points are entered for (label "Zvanja",
// "Igra"; sums: the "Σ 162" line under each box on the points step, what Spremi will save; fell: the calling team that
// falls (pad), whose line reads "Σ 0 · pad" in red)
export function TeamValueBoxes({
  names,
  label,
  values,
  sums,
  fell = null,
  active,
  onPick,
}: {
  names: readonly [string, string] | string[];
  label: string;
  values: [number, number];
  sums?: [number, number] | null;
  fell?: 0 | 1 | null;
  active: 0 | 1;
  onPick: (i: 0 | 1) => void;
}) {
  return (
    <Box role="radiogroup" aria-label={`${label}: upis za ekipu`} sx={{display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px"}}>
      {([0, 1] as const).map((i) => {
        const on = active === i;
        return (
          <Box key={i} sx={{display: "flex", flexDirection: "column", gap: "6px", minWidth: 0}}>
            <Box
              component="button"
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${names[i]}: ${label.toLowerCase()} ${values[i]}`}
              onClick={() => onPick(i)}
              sx={{
                ...buttonBase,
                height: 92,
                borderRadius: "20px",
                border: `2.5px solid ${teamColor[i]}`,
                background: on ? teamColor[i] : color.white,
                color: on ? color.white : teamColor[i],
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                justifyContent: "center",
                gap: "2px",
                px: "16px",
                transition: "background 200ms ease, color 200ms ease",
                minWidth: 0,
              }}
            >
              <Box component="span" sx={{fontSize: 12, fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase", maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>
                {label} · {names[i]}
              </Box>
              <Box component="span" sx={{fontFamily: font.display, fontSize: 38, fontWeight: 800, lineHeight: 1, ...tabular}}>
                {values[i]}
              </Box>
            </Box>
            <Box aria-live="polite" sx={{height: 18, pl: "8px", fontSize: 14, fontWeight: 600, color: fell === i ? color.red : color.muted, ...tabular}}>
              {sums ? `Σ ${sums[i]}${fell === i ? " · pad" : ""}` : ""}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

// Step 2: the zvanja of the team picked above, with how many of each (in the team's colour) and Obriši zvanja.
// declarations false (a tournament "bez zvanja"): only Bela (20), and no more once one team has it (twenties: the 20s
// of both teams); disabled: every key off, Obriši zvanja too (Bela blok's Upis igre before Tko je zvao)
export function ZvanjaButtons({
  label,
  counts,
  team,
  onAdd,
  onClear,
  declarations = true,
  twenties = 0,
  compact = false,
  disabled = false,
}: {
  label: string;
  counts: Partial<Record<number, number>>;
  team: 0 | 1;
  onAdd: (v: (typeof ZVANJA_VALUES)[number]) => void;
  onClear: () => void;
  declarations?: boolean;
  twenties?: number;
  // smaller keys, for a screen that holds the whole hand (Bela blok's Upis igre)
  compact?: boolean;
  disabled?: boolean;
}) {
  const blocked = disabled || zvanjeBlocked(declarations, twenties);
  return (
    <Box
      role="group"
      aria-label={label}
      sx={{flex: compact ? "none" : 1, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: compact ? "10px" : "12px", alignContent: "center", py: compact ? 0 : "16px", ...(compact && {[SHORT]: {gap: "8px"}, [SHORTER]: {gap: "6px"}})}}
    >
      {zvanjaChoices(declarations).map((v) => {
        const cnt = counts[v] ?? 0;
        return (
          <Box
            key={v}
            component="button"
            type="button"
            onClick={() => onAdd(v)}
            disabled={blocked}
            aria-label={`${declarations ? "Zvanje" : "Zvanje bela"} ${v}${cnt ? `, upisano ${cnt}` : ""}`}
            sx={{
              ...buttonBase,
              position: "relative",
              height: compact ? 50 : 84,
              borderRadius: compact ? "16px" : "20px",
              background: color.cream,
              color: color.navy,
              fontFamily: font.display,
              fontSize: compact ? 23 : 30,
              ...(compact && {[SHORT]: {height: 40, borderRadius: "14px", fontSize: 20}, [SHORTER]: {height: 32}}),
              fontWeight: 800,
              transition: "transform 120ms ease",
              "&:active": {transform: "scale(.95)"},
              "&:disabled": {opacity: cnt && !disabled ? 1 : 0.45},
              ...(!declarations && {gridColumn: "span 2"}),
            }}
          >
            {zvanjeLabel(v, declarations)}
            <Box
              key={`${team}-${cnt}`}
              component="span"
              aria-hidden
              sx={{
                position: "absolute",
                top: "-7px",
                right: "-7px",
                minWidth: 28,
                height: 28,
                px: "7px",
                boxSizing: "border-box",
                borderRadius: "14px",
                background: teamColor[team],
                color: color.white,
                fontFamily: font.body,
                fontSize: 14,
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: `0 0 0 3px ${color.paper}`,
                opacity: cnt ? 1 : 0,
                transform: cnt ? "scale(1)" : "scale(.4)",
                transition: "opacity 160ms ease, transform 200ms ease, background 200ms ease",
                animation: cnt ? "spPop 320ms ease" : "none",
              }}
            >
              {cnt || ""}
            </Box>
          </Box>
        );
      })}
      <Box
        component="button"
        type="button"
        onClick={onClear}
        disabled={disabled}
        sx={{
          ...buttonBase,
          height: compact ? 50 : 84,
          borderRadius: compact ? "16px" : "20px",
          ...(compact && {[SHORT]: {height: 40, borderRadius: "14px"}, [SHORTER]: {height: 32, fontSize: 13}}),
          border: `2px solid ${color.borderStrong}`,
          color: color.navy,
          fontSize: 15,
          fontWeight: 600,
          lineHeight: 1.15,
          px: "8px",
          textAlign: "center",
          "&:disabled": {opacity: 0.45},
        }}
      >
        Obriši zvanja
      </Box>
    </Box>
  );
}

// Step 3: the keypad for the picked team's points. onStiglja: the Štiglja key (left out on Ručni unos, which keeps
// its place empty); keysOff: the digits are off (after Štiglja); disabled: every key is off, Štiglja and X too (Bela
// blok's Upis igre before Tko je zvao)
// compact: smaller keys, for a screen that holds the whole hand (Bela blok's Upis igre); there the keys are at least
// 52 px high (40, 35 on short screens) and the keypad takes the height its screen gives it, its four rows alike
export function PointsKeypad({
  onDigit,
  onStiglja,
  stiglja = false,
  onClear,
  keysOff = false,
  compact = false,
  disabled = false,
}: {
  onDigit: (d: number) => void;
  onStiglja?: () => void;
  stiglja?: boolean;
  onClear: () => void;
  keysOff?: boolean;
  compact?: boolean;
  disabled?: boolean;
}) {
  const key = {
    ...buttonBase,
    height: compact ? "auto" : 66,
    borderRadius: "16px",
    background: color.white,
    color: color.ink,
    fontFamily: font.display,
    fontSize: compact ? 25 : 30,
    // the line no higher than the digit, so a key's least height is minHeight, not its text's line
    ...(compact && {minHeight: 52, lineHeight: 1, [SHORT]: {minHeight: 40}, [SHORTER]: {minHeight: 35}}),
    fontWeight: 700,
    boxShadow: shadow.card,
    transition: "transform 100ms ease, opacity 200ms ease",
    "&:active:not(:disabled)": {transform: "scale(.95)", background: color.lineFill},
    "&:disabled": {opacity: 0.35},
  } as const;
  return (
    <Box sx={{flex: compact ? "1 0 auto" : 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", pb: compact ? 0 : "16px"}}>
      <Box role="group" aria-label="Bodovi igre" sx={{display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px", ...(compact && {flex: "1 0 auto", gridAutoRows: "1fr", [SHORT]: {gap: "8px"}, [SHORTER]: {gap: "6px"}})}}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <Box key={d} component="button" type="button" onClick={() => onDigit(d)} disabled={keysOff || disabled} sx={key}>
            {d}
          </Box>
        ))}
        {onStiglja ? (
          <Box
            component="button"
            type="button"
            onClick={onStiglja}
            aria-pressed={stiglja}
            disabled={disabled}
            sx={{...key, background: color.cream, color: color.navy, fontFamily: font.body, fontSize: 17, boxShadow: "none"}}
          >
            Štiglja
          </Box>
        ) : (
          <span />
        )}
        <Box component="button" type="button" onClick={() => onDigit(0)} disabled={keysOff || disabled} sx={key}>
          0
        </Box>
        <Box
          component="button"
          type="button"
          onClick={onClear}
          aria-label="Obriši bodove"
          disabled={disabled}
          sx={{...key, background: "transparent", border: `2px solid ${color.borderStrong}`, color: color.navy, fontSize: 26, boxShadow: "none"}}
        >
          X
        </Box>
      </Box>
    </Box>
  );
}
