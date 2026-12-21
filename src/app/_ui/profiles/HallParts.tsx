"use client";

// Statistika of a league or tournament (STATISTIKA_PLAN.md package 3, canvas Ekipa · redizajn S5, S6, D3): pills Moja
// ekipa · Svi (Moja ekipa only for the viewer's team that played there, O77); Svi is the competition's small hall of
// fame: the counter, the Top 3 lists with "Cijeli poredak", and the competition's records. No Postoci: they are on
// Zajednica, over every competition (DECISIONS 211).
import useCompetitionHall from "@/app/_hooks/useCompetitionHall";
import useIsDesktop from "@/app/_hooks/useIsDesktop";
import useNavStack from "@/app/_hooks/useNavStack";
import useTeamStats from "@/app/_hooks/useTeamStats";
import type {CompetitionHall, HallList, HallRecord} from "@/app/_lib/stats/competitionStats";
import {hallLineSub, hallOfFameTiles, hallValue} from "@/app/_lib/stats/statsView";
import {BlueCounter} from "./BlueCounter";
import {recordRow} from "@/app/_lib/stats/statsView";
import {TransitionLink} from "@/app/_lib/viewTransitions";
import {color, font, tint} from "@/app/_styles/tokens";
import {buttonBase, Card, DesktopShell, ErrorNote, eyebrowSx, LoadingRows, PlayerPageTop, Segmented} from "@/app/_ui/sp";
import PlayerFrame from "@/app/_ui/tournaments/PlayerFrame";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import {Box} from "@mui/material";
import React, {useState} from "react";
import {StatsSections} from "./StatsParts";

const MEDAL_BG = [color.medalBg[0], color.medalBg[1], color.medalBg[2]];
const MEDAL_FG = [color.medal[0], color.medal[1], color.medal[2]];
const tableHref = (m: {round_id: number; competition: {kind: "league" | "tournament"; id: number}}) =>
  m.competition.kind === "league" ? `/league/${m.competition.id}/daily-standings/table/${m.round_id}` : `/turniri/${m.competition.id}/stol/${m.round_id}`;

const label = (text: string) => (
  <Box component="h2" sx={{m: "6px 4px -2px", ...eyebrowSx, color: color.muted}}>
    {text}
  </Box>
);

// the counter: the blue counter of Kuća slavnih and a team's Statistika (canvas K1 option B, DECISIONS 209); the page
// already names the competition, so no line under the big number
function Counter({hall, desktop}: {hall: CompetitionHall; desktop: boolean}) {
  return <BlueCounter label="Brojač natjecanja" sentence={null} tiles={hallOfFameTiles(hall.counter)} desktop={desktop} />;
}

// ranked teams: the place (the first three in their medal colours), the team (opens its page) and the figure. With
// `sub` a line under the name, and the name may take two lines (a list per partija, DECISIONS 215); `unranked`: the
// teams under a list's threshold, grey, a dash for the place
export function RankedLines({
  lines,
  value,
  sub,
  unranked = false,
  empty = "Još nema podataka.",
}: {
  lines: {team_id: number; team_name: string}[];
  value: (i: number) => React.ReactNode;
  sub?: (i: number) => string | null;
  unranked?: boolean;
  empty?: string;
}) {
  if (lines.length === 0) {
    return (
      <Box component="p" sx={{m: 0, p: "10px 16px 14px", fontSize: 13.5, color: color.muted}}>
        {empty}
      </Box>
    );
  }
  return (
    <Box component="ol" sx={{m: 0, p: "0 16px 4px", listStyle: "none"}}>
      {lines.map((l, i) => (
        <Box key={l.team_id} component="li" sx={{display: "flex", alignItems: "center", gap: "10px", ...(sub ? {minHeight: 56, py: "7px", boxSizing: "border-box"} : {height: 42}), borderTop: i ? `1px solid ${tint.navy[8]}` : "none"}}>
          {unranked ? (
            <Box component="span" aria-label="bez mjesta" sx={{width: 24, height: 24, borderRadius: "12px", flex: "none", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: color.muted, boxShadow: `inset 0 0 0 1.5px ${tint.navy[18]}`}}>
              –
            </Box>
          ) : (
            <Box component="span" aria-label={`${i + 1}.`} sx={{width: 24, height: 24, borderRadius: "12px", flex: "none", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, background: i < 3 ? MEDAL_BG[i] : color.paper, color: i < 3 ? MEDAL_FG[i] : color.muted}}>
              {i + 1}
            </Box>
          )}
          {sub ? (
            <Box sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "2px"}}>
              <Box component={TransitionLink} href={`/teams/${l.team_id}`} sx={{fontSize: 15, fontWeight: 600, lineHeight: 1.25, color: unranked ? color.muted : color.ink, textDecoration: "none", overflowWrap: "anywhere"}}>
                {l.team_name}
              </Box>
              {sub(i) && (
                <Box component="span" sx={{fontSize: 12.5, lineHeight: 1.3, color: color.muted}}>
                  {sub(i)}
                </Box>
              )}
            </Box>
          ) : (
            <Box component={TransitionLink} href={`/teams/${l.team_id}`} sx={{flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, color: color.ink, textDecoration: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>
              {l.team_name}
            </Box>
          )}
          <Box component="b" sx={{display: "flex", gap: "7px", flex: "none", alignItems: "center", fontFamily: font.display, fontSize: 17, fontWeight: 800, fontVariantNumeric: "tabular-nums", color: unranked ? color.muted : undefined}}>
            {value(i)}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

// the first three of a list, "Cijeli poredak" opens every team; a list per partija also names the partije and the
// total under each team, and after the ranked teams lists those under its threshold without a place (DECISIONS 215)
// `open`/`onToggle`: the state held by the card around it, when its header opens and closes the list too (TopList)
export function TopLines({list, open, onToggle}: {list: HallList; open?: boolean; onToggle?: () => void}) {
  const [own, setOwn] = useState(false);
  const all = open ?? own;
  const toggle = onToggle ?? (() => setOwn((x) => !x));
  const lines = all ? list.lines : list.lines.slice(0, 3);
  const unranked = list.unranked ?? [];
  const every = list.lines.length + unranked.length;
  const perPartija = list.unit === "po_partiji";
  return (
    <>
      <RankedLines lines={lines} value={(i) => hallValue(list.unit, lines[i].value)} sub={perPartija ? (i) => hallLineSub(lines[i]) : undefined} />
      {all && unranked.length > 0 && (
        <>
          <Box component="p" sx={{m: "0 16px", p: "10px 0 4px", borderTop: `1px dashed ${tint.navy[25]}`, fontSize: 12, fontWeight: 700, color: color.muted}}>
            Manje od pola partija lige · bez mjesta
          </Box>
          <RankedLines lines={unranked} unranked value={(i) => hallValue(list.unit, unranked[i].value)} sub={(i) => hallLineSub(unranked[i])} />
        </>
      )}
      {every > 3 && (
        <Box component="button" type="button" aria-expanded={all} onClick={toggle} sx={{...buttonBase, width: "100%", height: 42, borderTop: `1px solid ${tint.navy[8]}`, fontSize: 13.5, fontWeight: 700, color: color.navy}}>
          {all ? "Samo prva tri" : `Cijeli poredak (${every})`}
        </Box>
      )}
    </>
  );
}

// a Top 3 list of a competition (no threshold, O50). Its header opens and closes the whole list as Cijeli poredak
// does, with a chevron (the user, 21.12., DECISIONS 222); a list of three or fewer has nothing more to open
function TopList({list}: {list: HallList}) {
  const [all, setAll] = useState(false);
  const toggle = () => setAll((x) => !x);
  const more = list.lines.length + (list.unranked?.length ?? 0) > 3;
  const head = {m: 0, p: "14px 16px 4px", fontSize: 12.5, fontWeight: 800, letterSpacing: ".06em", textTransform: "uppercase"} as const;
  return (
    <Card component="section" aria-label={list.title} sx={{p: 0, overflow: "hidden"}}>
      {more ? (
        <Box component="h3" sx={{m: 0}}>
          <Box component="button" type="button" aria-expanded={all} onClick={toggle} sx={{...buttonBase, ...head, width: "100%", display: "flex", alignItems: "center", gap: "8px", textAlign: "left", color: color.ink}}>
            <Box component="span" sx={{flex: 1, minWidth: 0}}>
              {list.title}
            </Box>
            <ExpandMoreRoundedIcon aria-hidden sx={{fontSize: 22, color: color.navy, transition: "transform .2s", transform: all ? "rotate(180deg)" : "none"}} />
          </Box>
        </Box>
      ) : (
        <Box component="h3" sx={head}>
          {list.title}
        </Box>
      )}
      <TopLines list={list} open={all} onToggle={toggle} />
    </Card>
  );
}

function Records({records}: {records: HallRecord[]}) {
  return (
    <Card component="section" aria-label="Rekordi natjecanja" sx={{p: 0, overflow: "hidden"}}>
      <RecordRows records={records} />
    </Card>
  );
}

// the records with whose they were, each opening its table
export function RecordRows({records}: {records: HallRecord[]}) {
  return (
    <>
      {records.length === 0 ? (
        <Box component="p" sx={{m: 0, p: "14px 16px", fontSize: 13.5, color: color.muted}}>
          Još nema rekorda.
        </Box>
      ) : (
        records.map((r, i) => {
          const row = recordRow(r);
          return (
            <Box key={r.kind} component={TransitionLink} href={tableHref(r.match)} sx={{...buttonBase, display: "flex", alignItems: "center", gap: "12px", p: "11px 10px 11px 16px", textAlign: "left", textDecoration: "none", color: color.ink, borderTop: i ? `1px solid ${tint.navy[8]}` : "none"}}>
              <Box sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "2px"}}>
                <Box component="strong" sx={{fontSize: 14.5, fontWeight: 700}}>
                  {row.title}
                </Box>
                <Box component="span" sx={{fontSize: 12.5, color: color.muted}}>
                  {r.team} · {row.sub}
                </Box>
              </Box>
              <Box component="b" sx={{flex: "none", fontFamily: font.display, fontSize: 20, fontWeight: 800, fontVariantNumeric: "tabular-nums"}}>
                {row.value}
              </Box>
              <ChevronRightRoundedIcon aria-hidden sx={{fontSize: 20, color: color.faint, flex: "none"}} />
            </Box>
          );
        })
      )}
    </>
  );
}

// Svi (S5, S6, D3)
export function HallView({hall, desktop}: {hall: CompetitionHall; desktop: boolean}) {
  const lists = hall.lists.map((l) => <TopList key={l.key} list={l} />);
  if (!desktop) {
    return (
      <>
        <Counter hall={hall} desktop={false} />
        {label("Top 3")}
        {lists}
        {label(hall.scope.kind === "league" ? "Rekordi lige" : "Rekordi turnira")}
        <Records records={hall.records} />
      </>
    );
  }
  return (
    <>
      <Counter hall={hall} desktop />
      <Box sx={{display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,3fr)", gap: "20px", alignItems: "start"}}>
        <Box sx={{display: "flex", flexDirection: "column", gap: "14px", minWidth: 0}}>
          {label(hall.scope.kind === "league" ? "Rekordi lige" : "Rekordi turnira")}
          <Records records={hall.records} />
        </Box>
        <Box sx={{display: "flex", flexDirection: "column", gap: "14px", minWidth: 0}}>
          {label("Top 3")}
          <Box sx={{display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: "14px", alignItems: "start"}}>{lists}</Box>
        </Box>
      </Box>
    </>
  );
}

type Pill = "moja" | "svi";

// the page: /league/[id]/statistika or /turniri/[id]/statistika
export function CompetitionStatsPage({kind, id}: {kind: "league" | "tournament"; id: number}) {
  const isDesktop = useIsDesktop();
  const hall = useCompetitionHall(kind, id);
  const back = kind === "league" ? `/league/${id}/standings` : `/turniri/${id}`;
  const title = kind === "league" ? "Statistika lige" : "Statistika turnira";
  const nav = useNavStack(title, back);
  const myTeam = hall.data?.my_team_id ?? null;
  const [pill, setPill] = useState<Pill | null>(null);
  const shown: Pill = pill ?? (myTeam != null ? "moja" : "svi");
  const teamStats = useTeamStats(myTeam ?? 0, myTeam != null ? {kind, id} : null);
  const body = !hall.data ? (
    hall.error ? (
      <ErrorNote onRetry={hall.reload}>{hall.error}</ErrorNote>
    ) : (
      <Card>
        <LoadingRows rows={6} height={64} />
      </Card>
    )
  ) : (
    <>
      <Box component="p" sx={{m: "-4px 4px 0", fontSize: 14, color: color.muted}}>
        {hall.data.scope.name}
      </Box>
      {myTeam != null && (
        <Segmented<Pill>
          label="Čija statistika"
          items={[
            {key: "moja", label: "Moja ekipa"},
            {key: "svi", label: "Svi"},
          ]}
          value={shown}
          onChange={setPill}
          sx={{alignSelf: isDesktop ? "flex-end" : "flex-start"}}
        />
      )}
      {shown === "moja" && myTeam != null ? <StatsSections stats={teamStats} desktop={isDesktop} /> : <HallView hall={hall.data} desktop={isDesktop} />}
    </>
  );
  if (!isDesktop) {
    return (
      <PlayerFrame active={kind === "league" ? "league" : "tournaments"} eyebrow={kind === "league" ? "Liga" : "Turniri"}>
        <PlayerPageTop kind={kind === "league" ? "Liga" : "Turnir"} title={title} nav={nav} />
        {body}
      </PlayerFrame>
    );
  }
  return (
    <DesktopShell active={kind === "league" ? "league" : "tournaments"} eyebrow={title} title={hall.data?.scope.name ?? title}>
      <Box sx={{flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px", pb: "16px", "& > *": {flex: "none"}}}>{body}</Box>
    </DesktopShell>
  );
}
