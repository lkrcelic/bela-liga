"use client";

import {BEST_OF_MAX, bestOfLabel, PLAYOFF_BEST_OF_ROWS, PLAYOFF_MIN_TEAMS, THIRD_PLACE} from "@/app/_lib/tournamentFormat";
import {bracketPreview, playoffSimulation, PreviewColumn, SIMULATION_TEAMS_MAX, simulationTeams} from "@/app/_lib/ui/playoffSimulation";
import {color, font, shadow, tint} from "@/app/_styles/tokens";
import {buttonBase, InfoNote, OutlineButton, Stepper} from "@/app/_ui/sp";
import {tabular} from "@/app/_ui/sp/base";
import {useBackToClose} from "@/app/_hooks/useBackToClose";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import InfoRoundedIcon from "@mui/icons-material/InfoRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import {Box, Dialog} from "@mui/material";
import React, {useId, useState} from "react";
import {Choice, Hint, SubTitle} from "./FormatFields";
import type {FormErrors, TournamentDraft} from "./TournamentForm";

// A Playoff in Novi turnir and Podaci (canvas Format turnira PO1, PO1b; DECISIONS 181): Repasaž (Da locked until
// package 9 of FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md), Meč za 3. mjesto, the games of each round, the bracket's note,
// and the Vremenska simulacija with Pogledaj kostur. No Broj kola and no Ekipa u playoffu: the bracket is every team
// that comes, drawn on the day.

type Set = <K extends keyof TournamentDraft>(k: K, v: TournamentDraft[K]) => void;

export function KnockoutFields({d, set, errors, locked, compact}: {d: TournamentDraft; set: Set; errors: FormErrors; locked: boolean; compact: boolean}) {
  const setGames = (i: number, step: number) => set("bracketBestOf", d.bracketBestOf.map((g, j) => (j === i ? g + step : g)));
  const steppers = [
    ...PLAYOFF_BEST_OF_ROWS.map((name, i) => ({name, games: d.bracketBestOf[i] ?? 1, change: (s: number) => setGames(i, s)})),
    ...(d.thirdPlace ? [{name: THIRD_PLACE, games: d.thirdPlaceBestOf, change: (s: number) => set("thirdPlaceBestOf", d.thirdPlaceBestOf + s)}] : []),
  ];
  const columns = {display: "grid", gridTemplateColumns: compact ? "minmax(0,1fr)" : "repeat(2, minmax(0,1fr))", gap: "14px"} as const;
  return (
    <>
      <SubTitle icon={<EmojiEventsRoundedIcon />}>Playoff</SubTitle>
      <Box sx={columns}>
        <Box sx={{display: "flex", flexDirection: "column", gap: "6px", minWidth: 0}}>
          <Choice<"da" | "ne">
            label="Repasaž"
            value={d.repechage ? "da" : "ne"}
            items={[
              {key: "da", label: "Da", disabled: true},
              {key: "ne", label: "Ne"},
            ]}
            onChange={(v) => set("repechage", v === "da")}
            disabled={locked}
          />
          <Hint>Bez repasaža: tko izgubi, ispao je. Playoff s repasažom stiže uskoro.</Hint>
        </Box>
        <Box sx={{display: "flex", flexDirection: "column", gap: "6px", minWidth: 0}}>
          <Choice<"da" | "ne">
            label="Meč za 3. mjesto"
            value={d.thirdPlace ? "da" : "ne"}
            items={[
              {key: "da", label: "Da"},
              {key: "ne", label: "Ne"},
            ]}
            onChange={(v) => set("thirdPlace", v === "da")}
          />
          <Hint>{d.thirdPlace ? "Zadano je da se igra. Poraženi u 1/2 finala igraju za 3. mjesto." : "Poraženi u 1/2 finala dijele 3. mjesto."}</Hint>
        </Box>
      </Box>
      <SubTitle icon={<EmojiEventsRoundedIcon />}>Broj partija po rundi</SubTitle>
      <Box sx={{display: "grid", gridTemplateColumns: compact ? "repeat(2, minmax(0,1fr))" : "repeat(3, minmax(0,1fr))", gap: "10px"}}>
        {steppers.map((s) => (
          <Box key={s.name} sx={{display: "flex", flexDirection: "column", gap: "6px", minWidth: 0}}>
            <Stepper label={s.name} value={s.games} onInc={() => s.change(2)} onDec={() => s.change(-2)} canInc={s.games < BEST_OF_MAX} canDec={s.games > 1} />
            <Box component="span" sx={{pl: "4px", fontSize: 13, color: color.muted}}>
              {bestOfLabel(s.games)}
            </Box>
          </Box>
        ))}
      </Box>
      <Hint>
        {errors.playoffBestOf ?? errors.thirdPlaceBestOf ?? "Neparno, od 1 do 9. Ranije runde su sve prije 1/8 finala (1/16, 1/32…), koliko ih bude. Meč staje čim netko ima većinu."}
      </Hint>
      <InfoNote icon={<InfoRoundedIcon />}>
        U kosturu su sve ekipe koje dođu, najmanje 4. Kostur se složi na dan turnira i nema gornje granice: 13 ekipa → kostur 16 i 3 slobodna prolaza, 24 → 32
        i 8, 40 → 64 i 24. Slobodan prolaz zasad dobivaju ekipe iz ždrijeba (nasumično), dok rejting nije razrađen.
      </InfoNote>
    </>
  );
}

// Broj ekipa of the simulation: − and + around the number, which can be typed too
function TeamsStepper({value, onChange, id}: {value: number; onChange: (n: number) => void; id: string}) {
  const stepBtn = {
    ...buttonBase,
    width: 44,
    height: 44,
    borderRadius: "12px",
    background: color.white,
    color: color.navy,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    "&:disabled": {opacity: 0.35},
  } as const;
  return (
    <Box sx={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", p: "6px 6px 6px 14px", borderRadius: "16px", background: color.paper2}}>
      <Box component="label" htmlFor={id} sx={{fontSize: 14, fontWeight: 600, color: color.ink2}}>
        Broj ekipa
      </Box>
      <Box sx={{display: "flex", alignItems: "center", gap: "6px"}}>
        <Box component="button" type="button" aria-label="Manje ekipa" disabled={value <= PLAYOFF_MIN_TEAMS} onClick={() => onChange(Math.max(PLAYOFF_MIN_TEAMS, value - 1))} sx={stepBtn}>
          <RemoveRoundedIcon sx={{fontSize: 20}} />
        </Box>
        <Box
          component="input"
          id={id}
          inputMode="numeric"
          value={value}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            const n = Number(e.target.value.replace(/\D/g, ""));
            if (n >= PLAYOFF_MIN_TEAMS && n <= SIMULATION_TEAMS_MAX) onChange(n);
          }}
          sx={{width: 56, height: 44, border: "none", background: "transparent", textAlign: "center", fontFamily: font.display, fontSize: 24, fontWeight: 800, color: color.ink, ...tabular}}
        />
        <Box component="button" type="button" aria-label="Više ekipa" disabled={value >= SIMULATION_TEAMS_MAX} onClick={() => onChange(Math.min(SIMULATION_TEAMS_MAX, value + 1))} sx={stepBtn}>
          <AddRoundedIcon sx={{fontSize: 20}} />
        </Box>
      </Box>
    </Box>
  );
}

const settingsOf = (d: TournamentDraft) => ({playoff_best_of: d.bracketBestOf, third_place_best_of: d.thirdPlace ? d.thirdPlaceBestOf : null});

// Vremenska simulacija (PO1): the teams from the sign-ups (16 without any), the bracket and its Kolos, the estimate and
// when it ends; Pogledaj kostur opens the bracket for the same number. registered: the teams signed up now
export function PlayoffSimulation({d, compact, registered}: {d: TournamentDraft; compact: boolean; registered: number}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [preview, setPreview] = useState(false);
  const teams = picked ?? simulationTeams(registered);
  const minutes = Number(d.gameMinutes);
  const id = useId();
  if (!Number.isInteger(minutes) || minutes < 1) return null;
  const sim = playoffSimulation({...settingsOf(d), game_minutes: minutes}, teams, d.start.trim() || null);
  if (!sim) return null;
  return (
    <Box component="section" aria-label="Vremenska simulacija" sx={{display: "flex", flexDirection: "column", gap: "12px"}}>
      <SubTitle icon={<ScheduleRoundedIcon />}>Vremenska simulacija</SubTitle>
      <Box sx={{display: "grid", gridTemplateColumns: compact ? "minmax(0,1fr)" : "minmax(0,1fr) 300px", gap: compact ? "10px" : "20px", alignItems: "start", p: compact ? "10px" : "14px 14px 14px 20px", borderRadius: "20px", background: color.paper2}}>
        <Box sx={{display: "flex", flexDirection: "column", gap: "10px", minWidth: 0}}>
          <TeamsStepper id={id} value={teams} onChange={setPicked} />
          <Box sx={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap"}}>
            <Box component="span" aria-live="polite" sx={{fontSize: 15, fontWeight: 700, color: color.ink}}>
              {sim.headline}
            </Box>
            <OutlineButton height={42} onClick={() => setPreview(true)} sx={{px: "14px", fontSize: 14, gap: "6px", "& svg": {fontSize: 18}}}>
              <VisibilityRoundedIcon aria-hidden />
              Pogledaj kostur
            </OutlineButton>
          </Box>
          <Box role="table" aria-label="Kola playoffa" sx={{display: "flex", flexDirection: "column"}}>
            {sim.rows.map((r, i) => (
              <Box key={r.kolo} role="row" sx={{display: "grid", gridTemplateColumns: "64px minmax(0,1fr) auto", alignItems: "center", gap: "10px", py: "9px", borderTop: i === 0 ? "none" : `1px solid ${color.line}`}}>
                <Box component="span" role="rowheader" sx={{fontSize: 13.5, fontWeight: 700, color: color.muted}}>
                  {r.kolo}
                </Box>
                <Box role="cell" sx={{display: "flex", flexDirection: "column", minWidth: 0}}>
                  <Box component="span" sx={{fontSize: 15, fontWeight: 700}}>
                    {r.name}
                  </Box>
                  <Box component="span" sx={{fontSize: 13, color: color.ink2}}>
                    {r.tables}
                  </Box>
                </Box>
                <Box component="span" role="cell" sx={{fontSize: 13.5, fontWeight: 600, color: color.ink2, whiteSpace: "nowrap"}}>
                  {r.games}
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
        <Box aria-live="polite" sx={{display: "flex", flexDirection: "column", gap: "4px", p: "18px", borderRadius: "16px", background: color.white, boxShadow: shadow.card}}>
          <Box component="span" sx={{fontSize: 12, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: color.muted}}>
            Ukupno, procjena
          </Box>
          <Box component="span" sx={{fontFamily: font.display, fontSize: 32, fontWeight: 800, lineHeight: 1.1, ...tabular}}>
            {sim.total}
          </Box>
          {sim.range && (
            <Box component="span" sx={{fontSize: 13.5, color: color.ink2}}>
              {sim.range}
            </Box>
          )}
          <Box component="span" sx={{height: "1px", background: color.line, my: "8px"}} />
          {sim.end && (
            <Box component="span" sx={{display: "flex", alignItems: "center", gap: "6px", fontSize: 15, fontWeight: 700, "& svg": {fontSize: 18, color: color.navy}}}>
              <ScheduleRoundedIcon aria-hidden />
              {sim.end}
            </Box>
          )}
          <Box component="span" sx={{fontSize: 13, color: color.muted}}>
            {sim.latest}
          </Box>
        </Box>
      </Box>
      <Hint>
        Svaka promjena broja ekipa ili postavki odmah mijenja kola, stolove i procjenu. Broj ekipa služi samo simulaciji: kreće od broja prijava (dok ih nema, od
        16), a na dan turnira kostur se složi od ekipa koje dođu.
      </Hint>
      {preview && <BracketPreviewDialog d={d} teams={teams} onTeams={setPicked} onClose={() => setPreview(false)} total={sim.total} />}
    </Box>
  );
}

// Pogledaj kostur (PO1b): the bracket for the simulation's teams and the form's settings, before the draw; the number
// of teams changes here too
function BracketPreviewDialog({d, teams, onTeams, onClose, total}: {d: TournamentDraft; teams: number; onTeams: (n: number) => void; onClose: () => void; total: string}) {
  const titleId = useId();
  const inputId = useId();
  useBackToClose(true, onClose, false);
  const columns = bracketPreview(settingsOf(d), teams) ?? [];
  const sim = playoffSimulation({...settingsOf(d), game_minutes: Number(d.gameMinutes) || 35}, teams, null);
  const facts = [sim?.headline.split(" · ")[0], "Bez repasaža", d.thirdPlace ? "Meč za 3. mjesto" : "Bez meča za 3. mjesto", `${columns.length} kola · ${total}`].filter(Boolean);
  return (
    <Dialog open fullScreen onClose={onClose} aria-labelledby={titleId} PaperProps={{sx: {background: color.cream, display: "flex", flexDirection: "column"}}}>
      <Box sx={{flex: "none", display: "flex", alignItems: "flex-start", gap: "12px", p: "18px 20px 12px"}}>
        <Box sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "4px"}}>
          <Box component="span" sx={{fontSize: 12, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: color.muted}}>
            Simulacija, nije ždrijeb
          </Box>
          <Box component="h2" id={titleId} sx={{m: 0, fontFamily: font.display, fontSize: 24, fontWeight: 800}}>
            Kostur za {teams} ekipa
          </Box>
          <Box component="p" sx={{m: 0, fontSize: 13.5, color: color.ink2}}>
            {facts.join(" · ")}
          </Box>
        </Box>
        <Box component="button" type="button" aria-label="Zatvori" onClick={onClose} sx={{...buttonBase, width: 44, height: 44, borderRadius: "50%", background: color.white, color: color.navy, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: shadow.card}}>
          <CloseRoundedIcon />
        </Box>
      </Box>
      <Box sx={{flex: "none", px: "20px", pb: "12px", maxWidth: 420}}>
        <TeamsStepper id={inputId} value={teams} onChange={onTeams} />
      </Box>
      <Box sx={{flex: 1, minHeight: 0, overflow: "auto", px: "20px", pb: "20px"}}>
        <Box sx={{display: "flex", gap: "14px", alignItems: "flex-start", width: "max-content"}}>
          {columns.map((c) => (
            <PreviewColumnCard key={c.kolo} c={c} />
          ))}
        </Box>
        <Box component="p" sx={{m: "14px 0 0", fontSize: 13, lineHeight: 1.45, color: color.muted, maxWidth: 560}}>
          Gdje su slobodni prolazi, ovdje je samo primjer: na dan turnira daje ih ždrijeb, nasumično.
        </Box>
      </Box>
    </Dialog>
  );
}

function PreviewColumnCard({c}: {c: PreviewColumn}) {
  return (
    <Box component="section" aria-label={`${c.kolo} · ${c.name}`} sx={{width: 220, flex: "none", display: "flex", flexDirection: "column", gap: "8px"}}>
      <Box sx={{display: "flex", flexDirection: "column", px: "4px"}}>
        <Box component="span" sx={{fontSize: 12, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: color.muted}}>
          {c.kolo}
        </Box>
        <Box component="span" sx={{fontSize: 15, fontWeight: 700}}>
          {c.name} · {c.games}
        </Box>
      </Box>
      {c.tables.map((t, i) => (
        <Box key={i} sx={{display: "flex", flexDirection: "column", gap: "4px"}}>
          {t.title && (
            <Box component="span" sx={{fontSize: 12.5, fontWeight: 700, color: color.navy, px: "4px", mt: "6px"}}>
              {t.title}
            </Box>
          )}
          <Box sx={{display: "grid", gridTemplateColumns: "26px minmax(0,1fr)", alignItems: "stretch", borderRadius: "12px", background: color.white, boxShadow: `inset 0 0 0 1.5px ${color.line}`, overflow: "hidden"}}>
            <Box component="span" sx={{display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12.5, fontWeight: 700, color: color.muted, background: color.paper2}}>
              {t.number}
            </Box>
            <Box sx={{display: "flex", flexDirection: "column"}}>
              {t.sides.map((side, j) => (
                <Box
                  key={j}
                  component="span"
                  sx={{px: "10px", py: "7px", fontSize: 13, borderTop: j === 0 ? "none" : `1px solid ${color.line}`, color: side.bye ? color.muted : color.ink, fontStyle: side.bye ? "italic" : "normal", background: side.bye ? tint.navy[4] : "transparent"}}
                >
                  {side.label}
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
