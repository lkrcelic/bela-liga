"use client";

// Kolo preko cijelog ekrana for Švicarac + playoff (canvas Format turnira FD7–FD9, DECISIONS 171): the Kolo's tables in
// Glavna's and Repasaž's columns, the standings turning every 10 s (Glavna with its drop line, then Repasaž with the
// playoff's line, a long one in pages), and a playoff round as the playoff's tree. What is shown comes from
// _lib/ui/tournamentScreen.ts; here only the layout.
import useElementHeight from "@/app/_hooks/useElementHeight";
import type {AdminTournament, KoloView} from "@/app/_interfaces/tournament";
import type {TableRow} from "@/app/_lib/ui/tables";
import {count, NOUN} from "@/app/_lib/ui/text";
import {playoffBracket, repechageBracket, SCREEN_TURN_MS, screenPageAt, screenPageRows, screenPages, screenPick, type BracketRound, type ScreenPool} from "@/app/_lib/ui/tournamentScreen";
import {activeRound, fitScale, nextSlot, splitColumns, zoomLabel, zoomRounds, type ZoomLevel} from "@/app/_lib/ui/bracketLayout";
import useElementSize from "@/app/_hooks/useElementSize";
import {BracketBoard, boardLayout, boardOf, MatchCard, RoundHead, TV_LOOK} from "../BracketBoard";
import {color, font, shadow} from "@/app/_styles/tokens";
import {Card, EmptyState, IconCircleButton, StandingsGrid} from "@/app/_ui/sp";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import {DesktopTableRow} from "@/app/league/[leagueId]/daily-standings/ui/RoundTables";
import AutorenewRoundedIcon from "@mui/icons-material/AutorenewRounded";
import {Box} from "@mui/material";
import React, {useEffect, useMemo, useState} from "react";

const card = {minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden", borderRadius: "24px"} as const;
const eyebrow = {fontSize: 13, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: color.muted} as const;

// ---------- the tables in two columns (FD7) ----------

export function KoloColumns({kolo, columns}: {kolo: number; columns: {glavna: TableRow[]; repasaz: TableRow[]}}) {
  return (
    <Card component="section" aria-label={`Kolo ${kolo}`} sx={{...card, display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)"}}>
      {(["glavna", "repasaz"] as const).map((pool) => {
        const rows = columns[pool];
        const title = pool === "glavna" ? "Glavna" : "Repasaž";
        return (
          <Box key={pool} component="section" aria-label={title} sx={{minHeight: 0, display: "flex", flexDirection: "column", ...(pool === "glavna" && {borderRight: `1px solid ${color.divider}`})}}>
            <Box component="h3" sx={{m: 0, flex: "none", p: "14px 20px 10px", ...eyebrow}}>
              {title} · {count(rows.length, NOUN.stol)}
            </Box>
            <Box component="ul" aria-label={`${title}: ${count(rows.length, NOUN.stol)}`} sx={{listStyle: "none", m: 0, p: 0, flex: 1, minHeight: 0, overflowY: "auto"}}>
              {/* half the tables' card each: the dense row leaves the names their room */}
              {rows.map((row) => (
                <DesktopTableRow key={row.id} t={row} dense />
              ))}
            </Box>
          </Box>
        );
      })}
    </Card>
  );
}

// ---------- the standings turning (FD7, FD8) ----------

// StandingsGrid dense: its head and a row
const HEAD = 34;
const ROW = 46;

export function ScreenStandings({t}: {t: AdminTournament}) {
  const stage = t.results.stage!;
  const [areaRef, areaHeight] = useElementHeight<HTMLDivElement>();
  const fit = areaHeight == null ? 12 : Math.max(4, Math.floor((areaHeight - HEAD) / ROW));
  const pages = useMemo(() => screenPages(stage, fit), [stage, fit]);
  // when the turning (re)started, and the clock it is read by: the page changes on the 10 s, the bar moves by itself
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (pages.length <= 1) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [pages.length]);
  const {index} = screenPageAt(pages.length, now - startedAt);
  const page = pages[Math.min(index, pages.length - 1)];
  const pools = pages.filter((p) => p.page === 1);
  // a pill picked: its standings now, and the turning goes on from there
  const pick = (pool: ScreenPool) => {
    const at = Date.now();
    setNow(at);
    setStartedAt(screenPick(pages, pool, at));
  };
  const rows = screenPageRows(page);
  const caption = `Poredak turnira ${t.name} · ${page.title}${page.pages > 1 ? `, ${page.page}. dio` : ""}`;
  return (
    <Card component="section" aria-label="Poredak" sx={card}>
      <Box sx={{flex: "none", display: "flex", alignItems: "center", gap: "10px", p: "14px 16px 12px 20px"}}>
        <Box component="h3" sx={{m: 0, fontFamily: font.display, fontSize: 24, fontWeight: 800}}>
          {page.title}
        </Box>
        <Box component="span" sx={{flex: 1, minWidth: 0, fontSize: 14, color: color.ink2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}}>
          {t.completed_kolos === 0 ? "Prije prvog kola" : `Nakon ${t.completed_kolos} od ${t.kolo_count} kola`}
          {page.pages > 1 ? ` · ${page.page}/${page.pages}` : ""}
        </Box>
        {pages.length > 1 && (
          <Box component="span" aria-label="Izmjenjuje se svakih 10 sekundi" sx={{flex: "none", display: "flex", alignItems: "center", gap: "3px", fontSize: 13, color: color.muted, "& svg": {fontSize: 16}}}>
            <AutorenewRoundedIcon aria-hidden />
            10 s
          </Box>
        )}
        {pools.length > 1 && (
          <Box role="tablist" aria-label="Poredak na ekranu" sx={{flex: "none", display: "flex", gap: "4px", p: "4px", borderRadius: "14px", background: color.lineFill}}>
            {pools.map((p) => {
              const on = p.pool === page.pool;
              return (
                <Box
                  key={p.pool}
                  component="button"
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => pick(p.pool)}
                  sx={{
                    position: "relative",
                    overflow: "hidden",
                    border: 0,
                    cursor: "pointer",
                    height: 34,
                    px: "14px",
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    font: "inherit",
                    fontSize: 15,
                    fontWeight: 700,
                    background: on ? color.navy : "transparent",
                    color: on ? color.cream : color.ink,
                  }}
                >
                  {p.title}
                  <Box component="span" sx={{fontSize: 12, opacity: 0.75}}>
                    {p.total}
                  </Box>
                  {/* how much of the 10 s is left: restarts with every page */}
                  {on && pages.length > 1 && (
                    <Box
                      key={`${index}-${startedAt}`}
                      component="span"
                      aria-hidden
                      sx={{
                        position: "absolute",
                        left: 10,
                        bottom: 4,
                        height: 3,
                        borderRadius: 2,
                        background: color.cream,
                        width: "calc(100% - 20px)",
                        transformOrigin: "0 50%",
                        animation: `screen-turn ${SCREEN_TURN_MS}ms linear forwards`,
                        "@keyframes screen-turn": {from: {transform: "scaleX(0)"}, to: {transform: "scaleX(1)"}},
                      }}
                    />
                  )}
                </Box>
              );
            })}
          </Box>
        )}
      </Box>
      <Box ref={areaRef} role="tabpanel" aria-label={page.title} sx={{flex: 1, minHeight: 0, overflow: "hidden"}}>
        {rows.length === 0 ? (
          <EmptyState>Poredak će biti ovdje kad počne prvo kolo.</EmptyState>
        ) : (
          <StandingsGrid rows={rows} dense columns={rows.some((r) => r.draws > 0) ? ["wins", "draws", "losses"] : ["wins", "losses"]} caption={caption} lines={page.lines} />
        )}
      </Box>
    </Card>
  );
}

// ---------- the playoff's tree (FD9, PO4) ----------

// The playoff over the whole screen (canvas Format turnira PO4–PO4c, FD9; DECISIONS 182): the bracket drawn, with − and
// + for three levels: the whole bracket fitted to the screen (the more teams, the smaller the cards), the round being
// played with one round on each side, and that round alone in two columns, each match with the next round's match its
// winner goes to. The zoom follows the round being played: when the next one starts, the view moves with it.
export function PlayoffTree({stage, kolos}: {stage: NonNullable<AdminTournament["results"]["stage"]>; kolos: KoloView[]}) {
  if (repechageBracket(stage, kolos)) return <RepechageTree stage={stage} kolos={kolos} />;
  return <KnockoutTree stage={stage} kolos={kolos} />;
}

// A Playoff s repasažom over the whole screen (canvas PR3; DECISIONS 194): its columns are the Kolos, the main bracket on
// top, Repasaž below, Veliko finale to the right; − and + show the whole board, the Kolo being played with one Kolo on
// each side, and that Kolo alone, both its rounds
function RepechageTree({stage, kolos}: {stage: NonNullable<AdminTournament["results"]["stage"]>; kolos: KoloView[]}) {
  const [level, setLevel] = useState<ZoomLevel>(0);
  const [areaRef, area] = useElementSize<HTMLDivElement>();
  const states = stage.kolos.map((k) => {
    const view = kolos.find((x) => x.number === k.number && x.published);
    return {state: !view ? ("waiting" as const) : view.tables.some((t) => t.open) ? ("live" as const) : ("played" as const)};
  });
  const active = activeRound(states);
  const shown = zoomRounds(stage.kolos.length, active, level);
  const drawn = boardOf(stage, kolos, TV_LOOK, level === 0 ? undefined : shown);
  const k = area ? fitScale(drawn.layout, area, 1.6) : 1;
  const step = (d: number) => setLevel((l) => Math.min(2, Math.max(0, l + d)) as ZoomLevel);
  return (
    <Box component="section" aria-label="Playoff" sx={{flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "12px", p: "0 24px 24px"}}>
      <Box role="group" aria-label="Zum kostura" sx={{flex: "none", alignSelf: "flex-start", display: "flex", alignItems: "center", gap: "4px", p: "4px", borderRadius: "14px", background: color.white, boxShadow: shadow.card}}>
        <IconCircleButton label="Manje" size={38} onClick={() => step(-1)} disabled={level === 0} sx={{borderRadius: "10px", boxShadow: "none", background: color.lineFill}}>
          <RemoveRoundedIcon />
        </IconCircleButton>
        <Box component="span" aria-live="polite" sx={{minWidth: 150, px: "10px", textAlign: "center", fontSize: 15, fontWeight: 700}}>
          {zoomLabel(stage.kolos.map((x) => `Kolo ${x.number}`), shown, level)}
        </Box>
        <IconCircleButton label="Više" size={38} onClick={() => step(1)} disabled={level === 2} sx={{borderRadius: "10px", boxShadow: "none", background: color.lineFill}}>
          <AddRoundedIcon />
        </IconCircleButton>
      </Box>
      <Box ref={areaRef} sx={{flex: 1, minHeight: 0, overflow: "hidden", position: "relative"}}>
        <Box sx={{width: drawn.layout.width * k, height: drawn.layout.height * k, mx: "auto"}}>
          <Box sx={{width: drawn.layout.width, height: drawn.layout.height, transform: `scale(${k})`, transformOrigin: "0 0"}}>
            <BracketBoard rounds={drawn.rounds} repasaz={drawn.repasaz} grand={drawn.grand} look={TV_LOOK} layout={drawn.layout} />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

function KnockoutTree({stage, kolos}: {stage: NonNullable<AdminTournament["results"]["stage"]>; kolos: KoloView[]}) {
  const rounds = playoffBracket(stage, kolos);
  const [level, setLevel] = useState<ZoomLevel>(0);
  const [areaRef, area] = useElementSize<HTMLDivElement>();
  const active = activeRound(rounds);
  const shown = zoomRounds(rounds.length, active, level);
  const visible = shown.map((i) => rounds[i]);
  const layout = boardLayout(visible, TV_LOOK);
  const k = area ? fitScale(layout, area, 1.6) : 1;
  const step = (d: number) => setLevel((l) => Math.min(2, Math.max(0, l + d)) as ZoomLevel);
  return (
    <Box component="section" aria-label="Playoff" sx={{flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "12px", p: "0 24px 24px"}}>
      <Box role="group" aria-label="Zum kostura" sx={{flex: "none", alignSelf: "flex-start", display: "flex", alignItems: "center", gap: "4px", p: "4px", borderRadius: "14px", background: color.white, boxShadow: shadow.card}}>
        <IconCircleButton label="Manje" size={38} onClick={() => step(-1)} disabled={level === 0} sx={{borderRadius: "10px", boxShadow: "none", background: color.lineFill}}>
          <RemoveRoundedIcon />
        </IconCircleButton>
        <Box component="span" aria-live="polite" sx={{minWidth: 150, px: "10px", textAlign: "center", fontSize: 15, fontWeight: 700}}>
          {zoomLabel(rounds.map((r) => r.name), shown, level)}
        </Box>
        <IconCircleButton label="Više" size={38} onClick={() => step(1)} disabled={level === 2} sx={{borderRadius: "10px", boxShadow: "none", background: color.lineFill}}>
          <AddRoundedIcon />
        </IconCircleButton>
      </Box>
      <Box ref={areaRef} sx={{flex: 1, minHeight: 0, overflow: "hidden", position: "relative"}}>
        {level === 2 && visible[0] ? (
          <RoundColumns round={visible[0]} next={rounds[shown[0] + 1] ?? null} />
        ) : (
          <Box sx={{width: layout.width * k, height: layout.height * k, mx: "auto"}}>
            <Box sx={{width: layout.width, height: layout.height, transform: `scale(${k})`, transformOrigin: "0 0"}}>
              <BracketBoard rounds={visible} look={TV_LOOK} layout={layout} />
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}

// One round alone (PO4c): its matches in two columns, top to bottom as in the bracket, big enough to read from across
// the room; beside each the number of the next round's match its winner goes to
function RoundColumns({round, next}: {round: BracketRound; next: BracketRound | null}) {
  const columns = splitColumns(round.matches.length);
  const look = {...TV_LOOK, rowH: 44, fontSize: 19};
  return (
    <Box sx={{height: "100%", display: "flex", flexDirection: "column", gap: "10px"}}>
      <Box sx={{flex: "none"}}>
        <RoundHead round={round} look={look} />
      </Box>
      <Box sx={{flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "28px"}}>
        {columns.map((col, c) => (
          <Box key={c} component="ul" aria-label={round.name} sx={{listStyle: "none", m: 0, p: 0, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px"}}>
            {col.map((i) => {
              const m = round.matches[i];
              return (
                <Box key={m.slot} component="li" sx={{flex: "none", display: "flex", alignItems: "center", gap: "12px"}}>
                  <MatchCard match={m} name={round.name} look={look} />
                  {next && (
                    <Box component="span" aria-label={`pobjednik ide u ${next.name}, stol ${nextSlot(m.slot)}`} sx={{flex: "none", width: 44, height: 44, borderRadius: "50%", border: `1.5px solid ${color.divider}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 800, lineHeight: 1, color: color.ink2}}>
                      {nextSlot(m.slot)}
                      <Box component="span" sx={{fontSize: 9.5, fontWeight: 700, color: color.muted}}>
                        {next.pill}
                      </Box>
                    </Box>
                  )}
                </Box>
              );
            })}
          </Box>
        ))}
      </Box>
    </Box>
  );
}
