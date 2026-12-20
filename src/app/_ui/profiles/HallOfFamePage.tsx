"use client";

// Kuća slavnih (STATISTIKA_PLAN.md package 4, O52–O54, O59, O62, O86; canvas Ekipa · redizajn S7, D4): the counter of
// every competition, Najviše pobjeda · Najbolji % pobjeda (100+ partija) · Najviše partija · Najviše trofeja (top 10
// each), the Top 3 lists of all time (percentages for 100+ partije) and the records of all time. On the phone every
// list is a section that opens and closes with its first place as the summary (O86), the first open; on the computer
// all open, in columns (O90).
import useHallOfFame from "@/app/_hooks/useHallOfFame";
import useIsDesktop from "@/app/_hooks/useIsDesktop";
import useNavStack from "@/app/_hooks/useNavStack";
import type {HallLine, HallOfFame, TrophyLine} from "@/app/_lib/stats/competitionStats";
import {hallCompetitionsLine, hallOfFameTiles, hallSummaries, num} from "@/app/_lib/stats/statsView";
import {color, font, tint} from "@/app/_styles/tokens";
import {Card, DesktopShell, ErrorNote, eyebrowSx, LoadingRows, PlayerPageTop} from "@/app/_ui/sp";
import PlayerFrame from "@/app/_ui/tournaments/PlayerFrame";
import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import LeaderboardOutlinedIcon from "@mui/icons-material/LeaderboardOutlined";
import MilitaryTechOutlinedIcon from "@mui/icons-material/MilitaryTechOutlined";
import StarOutlineRoundedIcon from "@mui/icons-material/StarOutlineRounded";
import StyleOutlinedIcon from "@mui/icons-material/StyleOutlined";
import {Box} from "@mui/material";
import React from "react";
import {RankedLines, RecordRows, TopLines} from "./HallParts";
import {StatSection} from "./StatsParts";

const label = (text: string) => (
  <Box component="h2" sx={{m: "6px 4px -2px", ...eyebrowSx, color: color.muted}}>
    {text}
  </Box>
);

// the counter (canvas K1, option A): a navy card with "1 liga · 10 turnira" on top, then two rows of three without
// boxes, thin lines between them: partije · dijeljenja · štiglje larger, points (shortened) · zvanja · hours smaller.
// On the computer the six in one row.
function Counter({h, desktop}: {h: HallOfFame; desktop: boolean}) {
  const tiles = hallOfFameTiles(h.counter);
  const line = `1px solid ${tint.white[14]}`;
  return (
    <Box component="section" aria-label="Brojač zajednice" sx={{flex: "none", background: color.navy, color: color.white, borderRadius: "24px", p: "16px 18px 18px", display: "flex", flexDirection: "column", gap: "14px"}}>
      <Box component="h2" sx={{m: 0, fontSize: 12.5, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: color.cream}}>
        {hallCompetitionsLine(h)}
      </Box>
      <Box
        component="ul"
        sx={{
          m: 0,
          p: 0,
          listStyle: "none",
          display: "grid",
          gridTemplateColumns: desktop ? "repeat(6, minmax(0,1fr))" : "repeat(3, minmax(0,1fr))",
          "& > li": {display: "flex", flexDirection: "column", gap: "4px", minWidth: 0, px: "10px", borderLeft: line},
          ...(desktop
            ? {"& > li:first-of-type": {pl: 0, borderLeft: 0}}
            : {
                "& > li:nth-of-type(3n+1)": {pl: 0, borderLeft: 0},
                "& > li:nth-of-type(-n+3)": {pb: "14px"},
                "& > li:nth-of-type(n+4)": {pt: "14px", borderTop: line},
                "& > li:nth-of-type(n+4) b": {fontSize: 20},
              }),
        }}
      >
        {tiles.map((t) => (
          <Box key={t.label} component="li">
            <Box component="b" sx={{fontFamily: font.display, fontSize: desktop ? 28 : 26, fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap"}}>
              {t.value}
            </Box>
            <Box component="span" sx={{fontSize: 12, color: tint.white[70]}}>
              {t.label}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

const plain = (lines: HallLine[], unit = "") => (i: number) => `${num(lines[i].value)}${unit}`;

// the medals: gold, silver, bronze (O62)
function Medals({t}: {t: TrophyLine}) {
  const dot = (n: number, c: string, name: string) => (
    <Box component="span" aria-label={`${name} ${n}`} sx={{display: "inline-flex", alignItems: "center", gap: "3px", fontSize: 15}}>
      <Box component="span" aria-hidden sx={{width: 8, height: 8, borderRadius: "4px", background: c}} />
      {n}
    </Box>
  );
  return (
    <>
      {dot(t.gold, color.badge[0], "zlato")}
      {dot(t.silver, color.badge[1], "srebro")}
      {dot(t.bronze, color.badge[2], "bronca")}
    </>
  );
}

function Sections({h, desktop}: {h: HallOfFame; desktop: boolean}) {
  const sum = hallSummaries(h);
  const sec = (key: string, icon: React.ReactNode, title: string, summary: string, body: React.ReactNode, startsOpen = false) => (
    <StatSection key={key} icon={icon} title={title} summary={summary} collapsible={!desktop} startsOpen={startsOpen}>
      {body}
    </StatSection>
  );
  const top10 = [
    sec("wins", <EmojiEventsOutlinedIcon />, "Najviše pobjeda", sum.wins, <RankedLines lines={h.wins} value={plain(h.wins)} />, true),
    sec("winPct", <LeaderboardOutlinedIcon />, "Najbolji % pobjeda", sum.winPct, <RankedLines lines={h.winPct} value={plain(h.winPct, " %")} empty="Još nijedna ekipa nema 100 partija." />),
    sec("partije", <StyleOutlinedIcon />, "Najviše partija", sum.partije, <RankedLines lines={h.partije} value={plain(h.partije)} />),
    sec("trophies", <MilitaryTechOutlinedIcon />, "Najviše trofeja", sum.trophies, <RankedLines lines={h.trophies} value={(i) => <Medals t={h.trophies[i]} />} empty="Još nema trofeja." />),
  ];
  const lists = h.lists.map((l) => sec(l.key, <StarOutlineRoundedIcon />, l.title, sum.lists[l.key], <TopLines list={l} />));
  const records = sec("records", <MilitaryTechOutlinedIcon />, "Rekordi svih vremena", sum.records, <RecordRows records={h.records} />);
  const note = (
    <Box component="p" sx={{m: "-2px 4px 0", fontSize: 13, color: color.muted}}>
      Postotne liste samo za ekipe sa 100+ partija.
    </Box>
  );
  if (!desktop) {
    return (
      <>
        {top10}
        {label("Top 3 svih vremena")}
        {note}
        {lists}
        {label("Rekordi")}
        {records}
      </>
    );
  }
  return (
    <>
      <Box sx={{display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: "20px", alignItems: "start"}}>{top10}</Box>
      <Box sx={{display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(320px,0.42fr)", gap: "20px", alignItems: "start"}}>
        <Box sx={{display: "flex", flexDirection: "column", gap: "14px", minWidth: 0}}>
          {label("Top 3 svih vremena")}
          {note}
          <Box sx={{display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "20px", alignItems: "start"}}>{lists}</Box>
        </Box>
        <Box sx={{display: "flex", flexDirection: "column", gap: "14px", minWidth: 0}}>
          {label("Rekordi")}
          {records}
        </Box>
      </Box>
    </>
  );
}

export default function HallOfFamePage() {
  const isDesktop = useIsDesktop();
  const hall = useHallOfFame();
  const nav = useNavStack("Kuća slavnih", "/zajednica");
  const h = hall.data;
  const body = !h ? (
    hall.error ? (
      <ErrorNote onRetry={hall.reload}>{hall.error}</ErrorNote>
    ) : (
      <Card>
        <LoadingRows rows={6} height={64} />
      </Card>
    )
  ) : (
    <>
      <Counter h={h} desktop={isDesktop} />
      <Sections h={h} desktop={isDesktop} />
    </>
  );
  if (!isDesktop) {
    return (
      <PlayerFrame active="hall" eyebrow="Zajednica">
        <PlayerPageTop kind="Zajednica" title="Kuća slavnih" nav={nav} />
        {body}
      </PlayerFrame>
    );
  }
  return (
    <DesktopShell
      active="hall"
      eyebrow="Zajednica"
      title="Kuća slavnih"
    >
      <Box sx={{flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: "20px", pb: "16px", "& > *": {flex: "none"}}}>{body}</Box>
    </DesktopShell>
  );
}
