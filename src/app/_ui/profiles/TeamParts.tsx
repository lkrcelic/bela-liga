"use client";

// The redesigned team page's parts (STATISTIKA_PLAN.md package 0, canvas Ekipa · redizajn E1–E5, T1–T2, B1–B4): the
// navy card with the trophies as badges, Moja natjecanja, Moje partije (Još N) and Vi protiv njih, and Bedževi.
import type {TeamOverview} from "@/app/_interfaces/profiles";
import type {HeadToHead, TeamCompetition, TeamGame, TeamHistoryResponse, TeamTrophy} from "@/app/_interfaces/teamPage";
import {teamInitial} from "@/app/_lib/ui/profiles";
import {formatChange} from "@/app/_lib/ui/ratings";
import {
  badgeLayout,
  competitionLine,
  competitionYears,
  gamesTiles,
  headToHeadLine,
  KindFilter,
  medalWord,
  moreLabel,
  sinceLabel,
  TeamGameGroup,
  teamGameGroups,
} from "@/app/_lib/ui/teamPage";
import {count, NOUN, plural} from "@/app/_lib/ui/text";
import type {NatRow} from "@/app/_lib/ui/natjecanja";
import {TransitionLink} from "@/app/_lib/viewTransitions";
import {color, font, shadow, tint} from "@/app/_styles/tokens";
import {NatDateTile, NatRowLink} from "@/app/_ui/natjecanja/NatjecanjaList";
import {buttonBase, Card, EmptyState, ErrorNote, eyebrowSx, InitialsAvatar, LoadingRows, SearchInput, Segmented} from "@/app/_ui/sp";
import {PhoneRoundTables} from "@/app/league/[leagueId]/daily-standings/ui/RoundTables";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import MilitaryTechOutlinedIcon from "@mui/icons-material/MilitaryTechOutlined";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import {Box} from "@mui/material";
import React, {useState} from "react";
import type {Overview} from "@/app/_hooks/useOverview";
import useTeamAchievements from "@/app/_hooks/useTeamAchievements";
import {achievementBoard, timesLabel} from "@/app/_lib/stats/achievements";
import {AchievementBadge} from "./AchievementBadge";

// ---------- links ----------

export const teamPath = (teamId: number, page = "") => `/teams/${teamId}${page ? `/${page}` : ""}`;
const competitionHref = (c: {kind: "league" | "tournament"; id: number}, teamId: number) =>
  c.kind === "league" ? `/league/${c.id}/standings?team=${teamId}` : `/turniri/${c.id}`;
const tableHref = (g: TeamGame) => (g.competition.kind === "league" ? `/league/${g.competition.id}/daily-standings/table/${g.id}` : `/turniri/${g.competition.id}/stol/${g.id}`);

// ---------- badges (O92) ----------

// gold, silver, bronze: the badge's fill and the colour of what is drawn on it
const BADGE = [
  {bg: color.badge[0], fg: color.navy},
  {bg: color.badge[1], fg: color.navy},
  {bg: color.badge[2], fg: color.white},
] as const;

// One badge: a cup for a league, a medal for a tournament, in its place's colour
const TROPHY_PATH = "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3";
const MEDAL_PATH = "M12 15m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M8.5 10 6 3h4l2 5 2-5h4l-2.5 7";

export function TrophyBadge({trophy, size, ring = false}: {trophy: Pick<TeamTrophy, "kind" | "place">; size: number; ring?: boolean}) {
  const b = BADGE[trophy.place - 1];
  // the canvas's drawn marks (Ekipa · redizajn E1, B1): a league's cup, a tournament's medal on its ribbon
  const path = trophy.kind === "league" ? TROPHY_PATH : MEDAL_PATH;
  return (
    <Box
      component="span"
      aria-hidden
      sx={{
        width: size,
        height: size,
        flex: "none",
        borderRadius: "50%",
        background: b.bg,
        color: b.fg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: ring ? `0 0 0 2.5px ${color.navy}` : undefined,
      }}
    >
      <Box component="svg" viewBox="0 0 24 24" sx={{width: Math.round(size * 0.5), height: Math.round(size * 0.5), fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round"}}>
        <path d={path} />
      </Box>
    </Box>
  );
}

const trophyAria = (t: TeamTrophy) => `${t.title}, ${t.competition}`;

// The card's badges: up to four side by side with their names; from five on stacked one over another (four, then "+N")
// with the count by colour. Either way a tap opens Bedževi.
export function TeamBadges({trophies, teamId, desktop = false}: {trophies: TeamTrophy[]; teamId: number; desktop?: boolean}) {
  const layout = badgeLayout(trophies);
  if (layout.mode === "none") return null;
  const href = teamPath(teamId, "bedzevi");
  if (layout.mode === "row") {
    return (
      <Box component={TransitionLink} href={href} aria-label={`Bedževi: ${count(trophies.length, NOUN.trofej)}`} sx={{...buttonBase, display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: "6px", textDecoration: "none", color: color.white}}>
        {layout.shown.map((t) => (
          <Box key={`${t.kind}-${t.competition_id}`} component="span" title={trophyAria(t)} sx={{display: "flex", flexDirection: "column", alignItems: "center", gap: "3px", minWidth: 0, textAlign: "center"}}>
            <TrophyBadge trophy={t} size={desktop ? 48 : 44} />
            <Box component="b" sx={{mt: "2px", fontSize: desktop ? 12.5 : 11.5, fontWeight: 700, lineHeight: 1.2, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>
              {t.title}
            </Box>
            <Box component="span" sx={{fontSize: desktop ? 11.5 : 10.5, lineHeight: 1.2, color: tint.white[70], maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>
              {t.competition}
            </Box>
          </Box>
        ))}
      </Box>
    );
  }
  const size = desktop ? 48 : 40;
  return (
    <Box
      component={TransitionLink}
      href={href}
      aria-label={`Bedževi: ${count(trophies.length, NOUN.trofej)}, ${layout.gold} zlatnih, ${layout.silver} srebrnih, ${layout.bronze} brončanih`}
      sx={{...buttonBase, display: "flex", alignItems: "center", gap: "12px", p: desktop ? "14px 16px" : "10px 12px", borderRadius: "16px", background: tint.white[8], color: color.white, textDecoration: "none"}}
    >
      <Box component="span" sx={{display: "flex", flex: "none", "& > * + *": {ml: `-${Math.round(size * 0.3)}px`}}}>
        {layout.shown.map((t) => (
          <TrophyBadge key={`${t.kind}-${t.competition_id}`} trophy={t} size={size} ring />
        ))}
        <Box component="span" sx={{width: size, height: size, borderRadius: "50%", background: color.cream, color: color.navy, boxShadow: `0 0 0 2.5px ${color.navy}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800}}>
          +{layout.more}
        </Box>
      </Box>
      <Box component="span" sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "2px"}}>
        <Box component="b" sx={{fontSize: 15, fontWeight: 700}}>
          {count(trophies.length, NOUN.trofej)}
        </Box>
        <MedalCounts gold={layout.gold} silver={layout.silver} bronze={layout.bronze} />
      </Box>
      <ChevronRightRoundedIcon aria-hidden sx={{fontSize: 22, color: tint.white[70], flex: "none"}} />
    </Box>
  );
}

// "● 4 ● 3 ● 2" in the medal colours
function MedalCounts({gold, silver, bronze, dark = false}: {gold: number; silver: number; bronze: number; dark?: boolean}) {
  return (
    <Box component="span" sx={{display: "flex", alignItems: "center", gap: "10px", fontSize: 13, fontWeight: 700, color: dark ? color.ink : color.white}}>
      {[gold, silver, bronze].map((n, i) => (
        <Box key={i} component="span" sx={{display: "flex", alignItems: "center", gap: "5px"}}>
          <Box component="span" sx={{width: 10, height: 10, borderRadius: "5px", background: BADGE[i].bg}} />
          {n}
        </Box>
      ))}
    </Box>
  );
}

// ---------- the navy card (E1, E2, T1, T2) ----------

const tileSx = {flex: 1, minWidth: 0, borderRadius: "16px", background: tint.white[8], display: "flex", flexDirection: "column", gap: "4px"} as const;

function CardTiles({card, desktop}: {card: TeamOverview["card"]; desktop: boolean}) {
  const tiles = [
    {value: String(card.competitions), label: "natjecanja"},
    {value: card.win_pct == null ? "–" : `${card.win_pct} %`, label: "pobjeda"},
    {value: String(card.trophies.length), label: plural(card.trophies.length, ...NOUN.trofej)},
  ];
  return (
    <Box component="ul" aria-label="Ekipa u brojkama" sx={{m: 0, p: 0, listStyle: "none", display: "flex", gap: desktop ? "10px" : "8px"}}>
      {tiles.map((t) => (
        <Box key={t.label} component="li" sx={{...tileSx, p: desktop ? "14px" : "10px 12px"}}>
          <Box component="span" sx={{fontFamily: font.display, fontSize: desktop ? 30 : 24, fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap"}}>
            {t.value}
          </Box>
          <Box component="span" sx={{fontSize: 12, color: tint.white[70]}}>
            {t.label}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

// The card on top: Moja ekipa / Ekipa and "Od listopada 2025.", the photo or initials, the name and the players, the
// badges, then natjecanja · % pobjeda · trofeji. avatar: the team's player's editable photo (else the plain circle);
// name: the admin's name editor in place of the name; extra: the desktop's Uredi / Obriši under the name.
export function TeamCard({
  team,
  desktop = false,
  avatar,
  avatarOverlay,
  nameSlot,
  extra,
}: {
  team: TeamOverview;
  desktop?: boolean;
  avatar?: React.ReactNode;
  avatarOverlay?: React.ReactNode;
  nameSlot?: React.ReactNode;
  extra?: React.ReactNode;
}) {
  const since = sinceLabel(team.card.since);
  const avatarSize = desktop ? 72 : 56;
  const head = (
    <Box sx={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", minHeight: 20}}>
      <Box component="span" sx={{...eyebrowSx, color: color.cream, whiteSpace: "nowrap"}}>
        {team.team.mine ? "Moja ekipa" : "Ekipa"}
      </Box>
      {since && (
        <Box component="span" sx={{fontSize: 12, fontWeight: 600, color: tint.white[60], whiteSpace: "nowrap"}}>
          {since}
        </Box>
      )}
    </Box>
  );
  const identity = (
    <Box sx={{display: "flex", alignItems: "center", gap: desktop ? "16px" : "12px", minWidth: 0}}>
      <Box sx={{position: "relative", flex: "none"}}>
        {avatar ?? <InitialsAvatar name={team.team.name} letters={teamInitial(team.team.name)} src={team.photo.photo_url} size={avatarSize} sx={{fontSize: desktop ? 24 : 18}} />}
        {avatarOverlay}
      </Box>
      <Box sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "3px"}}>
        {nameSlot ?? (
          <Box component="h1" sx={{m: 0, fontFamily: font.display, fontSize: desktop ? 32 : 24, fontWeight: 800, lineHeight: 1.1, letterSpacing: "-.01em", overflowWrap: "anywhere"}}>
            {team.team.name}
          </Box>
        )}
        <Box component="span" sx={{fontSize: desktop ? 14 : 13, color: tint.white[70], overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>
          {team.players.map((p) => p.name).join(" · ") || "Još nema igrača"}
        </Box>
      </Box>
    </Box>
  );
  const badges = <TeamBadges trophies={team.card.trophies} teamId={team.team.id} desktop={desktop} />;
  const tiles = <CardTiles card={team.card} desktop={desktop} />;
  const sx = {flex: "none", borderRadius: "24px", background: color.navy, color: color.white, boxShadow: shadow.hero} as const;
  if (!desktop) {
    return (
      <Box component="section" aria-label={team.team.name} sx={{...sx, p: "18px", display: "flex", flexDirection: "column", gap: "12px"}}>
        {head}
        {identity}
        {badges}
        {tiles}
        {extra}
      </Box>
    );
  }
  return (
    <Box component="section" aria-label={team.team.name} sx={{...sx, p: "22px 24px", display: "grid", gridTemplateColumns: "minmax(0,1.15fr) minmax(0,1.1fr) minmax(0,1fr)", gap: "28px", alignItems: "center"}}>
      <Box sx={{display: "flex", flexDirection: "column", gap: "14px", minWidth: 0}}>
        {head}
        {identity}
        {extra}
      </Box>
      <Box sx={{minWidth: 0}}>{badges}</Box>
      {tiles}
    </Box>
  );
}

// ---------- the boxes under the card (E1, E2) ----------

export type BoxRow = {key: string; title: string; sub: string; href: string; icon: React.ReactNode; aside?: React.ReactNode};

// The white card of rows (as Zajednica's and Završeno natjecanje's): a cream tile with the icon, the name and a grey
// line, the chevron
export function TeamBoxes({label, rows}: {label: string; rows: BoxRow[]}) {
  return (
    <>
      <Box component="h2" sx={{m: 0, px: "4px", pt: "4px", ...eyebrowSx, color: color.muted}}>
        {label}
      </Box>
      <Card component="nav" aria-label={label} sx={{p: 0, overflow: "hidden"}}>
        {rows.map((r) => (
          <Box
            key={r.key}
            component={TransitionLink}
            href={r.href}
            sx={{...buttonBase, display: "flex", alignItems: "center", gap: "12px", p: "11px 16px", textAlign: "left", textDecoration: "none", color: color.ink, borderTop: `1px solid ${tint.navy[8]}`, "&:first-of-type": {borderTop: "none"}}}
          >
            <Box component="span" aria-hidden sx={{width: 40, height: 40, flex: "none", borderRadius: "12px", background: color.cream, color: color.navy, display: "flex", alignItems: "center", justifyContent: "center", "& svg": {fontSize: 22}}}>
              {r.icon}
            </Box>
            <Box component="span" sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "2px"}}>
              <Box component="strong" sx={{fontSize: 15, fontWeight: 700}}>
                {r.title}
              </Box>
              <Box component="span" sx={{fontSize: 13, color: color.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}}>
                {r.sub}
              </Box>
            </Box>
            {r.aside}
            <ChevronRightRoundedIcon aria-hidden sx={{fontSize: 22, color: color.faint, flex: "none"}} />
          </Box>
        ))}
      </Card>
    </>
  );
}

// Vi protiv njih (O68): one row per team of the viewer that played them; it opens Partije with only those tables
export function headToHeadRows(list: HeadToHead[], teamId: number): BoxRow[] {
  return list.map((h) => ({
    key: `vs-${h.team_id}`,
    title: h.team_name,
    sub: headToHeadLine(h),
    href: `${teamPath(teamId, "partije")}?protiv=${h.team_id}`,
    icon: <SwapHorizRoundedIcon />,
    aside: (
      <Box component="span" sx={{flex: "none", fontFamily: font.display, fontSize: 20, fontWeight: 800, fontVariantNumeric: "tabular-nums"}}>
        {h.won} – {h.lost}
      </Box>
    ),
  }));
}

// ---------- shared states of the lists ----------

const loading = (
  <Card>
    <LoadingRows rows={6} height={80} />
  </Card>
);

function HistoryStatus({history}: {history: Overview<TeamHistoryResponse>}) {
  if (history.error) return <ErrorNote onRetry={history.reload}>{history.error}</ErrorNote>;
  return loading;
}

const KIND_ITEMS: {key: KindFilter; label: string}[] = [
  {key: "all", label: "Sve"},
  {key: "league", label: "Lige"},
  {key: "tournament", label: "Turniri"},
];

function SumTiles({tiles}: {tiles: {value: React.ReactNode; label: string}[]}) {
  return (
    <Box component="ul" aria-label="Zbroj" sx={{m: 0, p: 0, listStyle: "none", display: "flex", gap: "8px"}}>
      {tiles.map((t) => (
        <Card key={t.label} component="li" sx={{flex: 1, minWidth: 0, p: "10px 12px", borderRadius: "16px", display: "flex", flexDirection: "column", gap: "3px"}}>
          <Box component="span" sx={{fontFamily: font.display, fontSize: 22, fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap"}}>
            {t.value}
          </Box>
          <Box component="span" sx={{fontSize: 12, color: color.muted}}>
            {t.label}
          </Box>
        </Card>
      ))}
    </Box>
  );
}

const yearLabel = (text: string) => (
  <Box component="h3" sx={{m: "6px 4px -2px", ...eyebrowSx, color: color.muted}}>
    {text}
  </Box>
);

// ---------- Moja natjecanja (E4) ----------

const competitionRow = (c: TeamCompetition, teamId: number): NatRow => ({
  key: `${c.kind}-${c.id}`,
  kind: c.kind,
  placeId: null,
  otherPlaceId: null,
  date: c.date,
  time: null,
  name: c.name,
  sub: competitionLine(c).sub,
  chip: competitionLine(c).place != null ? {kind: "mjesto", place: competitionLine(c).place!} : null,
  href: competitionHref(c, teamId),
  live: false,
});

// Every competition of the team by year, with the search and Sve · Lige · Turniri; the first line counts them and the
// trophies by colour. A row opens the competition.
export function CompetitionsList({history, teamId}: {history: Overview<TeamHistoryResponse>; teamId: number}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<KindFilter>("all");
  const data = history.data;
  if (!data) return <HistoryStatus history={history} />;
  const years = competitionYears(data.competitions, filter, query);
  const layout = badgeLayout(data.trophies);
  return (
    <>
      <SearchInput variant="white" height={48} placeholder="Traži natjecanje" aria-label="Traži natjecanje" value={query} onChange={(e) => setQuery(e.target.value)} onClear={() => setQuery("")} />
      <Segmented<KindFilter> variant="track" label="Vrsta natjecanja" items={KIND_ITEMS} value={filter} onChange={setFilter} />
      <SumTiles
        tiles={[
          {value: data.competitions.length, label: "natjecanja"},
          {value: <MedalCounts gold={layout.gold} silver={layout.silver} bronze={layout.bronze} dark />, label: "trofeji"},
        ]}
      />
      {years.length === 0 ? (
        <Card>
          <EmptyState>{data.competitions.length === 0 ? "Ekipa još nije igrala ni u jednom natjecanju." : "Nijedno natjecanje ne odgovara."}</EmptyState>
        </Card>
      ) : (
        years.map((y) => (
          <React.Fragment key={y.year}>
            {yearLabel(`${y.year}.`)}
            <Card sx={{p: 0, overflow: "hidden"}}>
              <Box component="ul" aria-label={`Natjecanja ${y.year}.`} sx={{m: 0, p: 0, listStyle: "none", "& > li:first-of-type": {borderTop: "none"}}}>
                {y.items.map((c) => (
                  <NatRowLink key={`${c.kind}-${c.id}`} r={competitionRow(c, teamId)} />
                ))}
              </Box>
            </Card>
          </React.Fragment>
        ))
      )}
    </>
  );
}

// ---------- Moje partije (E5) ----------

const OUTCOME = {
  pobjeda: {text: "POBJEDA", bg: tint.green[13], fg: color.green},
  poraz: {text: "PORAZ", bg: tint.red[12], fg: color.red},
  nerijeseno: {text: "NERIJEŠENO", bg: color.lineFill, fg: color.muted},
} as const;

function OutcomeMark({g}: {g: TeamGame}) {
  const o = OUTCOME[g.outcome];
  return (
    <Box component="span" sx={{height: 20, px: "7px", borderRadius: "10px", background: o.bg, color: o.fg, fontSize: 11, fontWeight: 800, letterSpacing: ".04em", display: "inline-flex", alignItems: "center"}}>
      {o.text}
    </Box>
  );
}

// One tournament or league night: the date tile, the title and its line, the place or U tijeku with P-N-I · razlika,
// the first two tables and "Još N partija"
function GroupView({group, onMore}: {group: TeamGameGroup; onMore: () => void}) {
  const byId = new Map(group.tables.map((t) => [t.id, t]));
  const league = group.kind === "league";
  return (
    <Box component="section" aria-label={group.title} sx={{display: "flex", flexDirection: "column", gap: "10px"}}>
      <Box sx={{display: "flex", alignItems: "center", gap: "12px", p: "8px 4px 0"}}>
        <NatDateTile date={group.date} league={league} />
        <Box sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "3px"}}>
          <Box component="h3" sx={{m: 0, fontFamily: font.display, fontSize: 20, fontWeight: 800, letterSpacing: "-.01em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>
            {group.title}
          </Box>
          <Box component="span" sx={{fontSize: 13, color: color.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>
            {group.sub}
          </Box>
        </Box>
        <Box sx={{flex: "none", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "3px"}}>
          {group.place != null ? (
            <Box component="span" aria-label={`Vaše mjesto: ${group.place}.`} sx={{height: 26, pl: "8px", pr: "10px", borderRadius: "13px", background: color.white, color: color.navy, boxShadow: `inset 0 0 0 1.5px ${color.navy}`, display: "flex", alignItems: "center", gap: "4px", fontSize: 13, fontWeight: 700, "& svg": {fontSize: 16}}}>
              <MilitaryTechOutlinedIcon aria-hidden />
              {group.place}.
            </Box>
          ) : group.live ? (
            <Box component="span" sx={{height: 24, px: "9px", borderRadius: "12px", background: tint.green[13], color: color.green, display: "flex", alignItems: "center", fontSize: 12, fontWeight: 700}}>
              U tijeku
            </Box>
          ) : null}
          <Box component="span" sx={{fontSize: 12.5, fontWeight: 600, color: color.muted, fontVariantNumeric: "tabular-nums"}}>
            {group.line}
          </Box>
        </Box>
      </Box>
      <PhoneRoundTables
        title={group.title}
        heading={false}
        rows={group.shown}
        tableTarget={(t) => ({href: tableHref(byId.get(t.id) as TeamGame)})}
        teamHref={(id) => teamPath(id)}
        caption={(t) => `Kolo ${(byId.get(t.id) as TeamGame).kolo} · Stol ${t.table}`}
        badge={(t) => <OutcomeMark g={byId.get(t.id) as TeamGame} />}
      />
      {group.more > 0 && (
        <Box
          component="button"
          type="button"
          onClick={onMore}
          sx={{...buttonBase, height: 44, borderRadius: "14px", background: color.paper, boxShadow: `inset 0 0 0 1.5px ${tint.navy[12]}`, color: color.navy, fontSize: 14, fontWeight: 700}}
        >
          {moreLabel(group.more, group.kind)}
        </Box>
      )}
    </Box>
  );
}

// One long list through every competition, newest first, by month; Sve · Lige · Turniri; no search (O79). against: Vi
// protiv njih, only the tables against that team (with a line that says so and takes it off).
export function GamesList({history, teamId, against = null}: {history: Overview<TeamHistoryResponse>; teamId: number; against?: number | null}) {
  const [filter, setFilter] = useState<KindFilter>("all");
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const data = history.data;
  if (!data) return <HistoryStatus history={history} />;
  const months = teamGameGroups({games: data.games, competitions: data.competitions, teamId, nights: data.nights, filter, open, against});
  const listed = months.flatMap((m) => m.groups.flatMap((g) => g.tables));
  const tiles = gamesTiles(listed, teamId);
  const opponent = against != null ? data.games.map((g) => (g.teamAId === against ? g.teamA : g.teamBId === against ? g.teamB : null)).find(Boolean) : null;
  return (
    <>
      {against != null && (
        <Card sx={{p: "10px 14px", display: "flex", alignItems: "center", gap: "10px"}}>
          <Box component="span" sx={{flex: 1, minWidth: 0, fontSize: 14, color: color.ink}}>
            Samo partije protiv: <b>{opponent ?? "te ekipe"}</b>
          </Box>
          <Box component={TransitionLink} href={teamPath(teamId, "partije")} sx={{fontSize: 14, fontWeight: 700, color: color.navy}}>
            Sve partije
          </Box>
        </Card>
      )}
      <Segmented<KindFilter> variant="track" label="Vrsta natjecanja" items={KIND_ITEMS} value={filter} onChange={setFilter} />
      <SumTiles
        tiles={[
          {value: tiles.partije, label: plural(tiles.partije, ...NOUN.partija)},
          {value: tiles.record, label: "P · I"},
          {value: tiles.diff, label: "gol razlika"},
        ]}
      />
      {months.length === 0 ? (
        <Card>
          <EmptyState>{data.games.length === 0 ? "Ekipa još nije odigrala nijednu partiju." : "Nema partija za ovaj odabir."}</EmptyState>
        </Card>
      ) : (
        months.map((m) => (
          <React.Fragment key={m.month}>
            {yearLabel(m.label)}
            {m.groups.map((g) => (
              <GroupView key={g.key} group={g} onMore={() => setOpen((s) => new Set(s).add(g.key))} />
            ))}
          </React.Fragment>
        ))
      )}
    </>
  );
}

// ---------- Bedževi (B2, B4) ----------

// The team's trophies: the count by colour, then Lige and Turniri, newest first; a badge opens its competition. The
// other badges (achievements) come later.
export function BadgesList({history, teamId, desktop = false}: {history: Overview<TeamHistoryResponse>; teamId: number; desktop?: boolean}) {
  const data = history.data;
  if (!data) return <HistoryStatus history={history} />;
  const layout = badgeLayout(data.trophies);
  const groups = [
    {kind: "league" as const, label: "Lige", items: data.trophies.filter((t) => t.kind === "league")},
    {kind: "tournament" as const, label: "Turniri", items: data.trophies.filter((t) => t.kind === "tournament")},
  ].filter((g) => g.items.length > 0);
  return (
    <>
      <Box component="ul" aria-label="Trofeji po boji" sx={{flex: "none", m: 0, p: 0, listStyle: "none", display: "grid", gridTemplateColumns: desktop ? "repeat(3, minmax(0, 220px))" : "repeat(3, minmax(0,1fr))", gap: "8px"}}>
        {[
          {n: layout.gold, label: medalWord(layout.gold, 0), i: 0},
          {n: layout.silver, label: medalWord(layout.silver, 1), i: 1},
          {n: layout.bronze, label: medalWord(layout.bronze, 2), i: 2},
        ].map((m) => (
          <Card key={m.label} component="li" sx={{p: "12px 14px", display: "flex", alignItems: "center", gap: "8px"}}>
            <Box component="span" sx={{width: 14, height: 14, borderRadius: "7px", background: BADGE[m.i].bg, flex: "none"}} />
            <Box component="b" sx={{fontFamily: font.display, fontSize: 22, fontWeight: 800, lineHeight: 1}}>
              {m.n}
            </Box>
            <Box component="span" sx={{fontSize: 13, color: color.muted}}>
              {m.label}
            </Box>
          </Card>
        ))}
      </Box>
      {groups.length === 0 ? (
        <Card sx={{flex: "none"}}>
          <EmptyState>Ekipa još nema trofeja: prva tri mjesta završene lige ili turnira.</EmptyState>
        </Card>
      ) : (
        groups.map((g) => (
          <React.Fragment key={g.kind}>
            {yearLabel(`${g.label} · ${g.items.length}`)}
            {desktop ? (
              <Box sx={{flex: "none", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "12px"}}>
                {g.items.map((t) => (
                  <Card
                    key={`${t.kind}-${t.competition_id}`}
                    component={TransitionLink}
                    href={competitionHref({kind: t.kind, id: t.competition_id}, teamId)}
                    aria-label={trophyAria(t)}
                    sx={{...buttonBase, p: "18px 14px", display: "flex", flexDirection: "column", alignItems: "center", gap: "4px", textAlign: "center", textDecoration: "none", color: color.ink}}
                  >
                    <TrophyBadge trophy={t} size={64} />
                    <Box component="strong" sx={{mt: "8px", fontSize: 15}}>
                      {t.title}
                    </Box>
                    <Box component="span" sx={{fontSize: 13, color: color.ink2, lineHeight: 1.3}}>
                      {t.competition}
                    </Box>
                    <Box component="span" sx={{fontSize: 12, color: color.faint}}>
                      {dateLine(t.date)} · od {t.of}
                    </Box>
                  </Card>
                ))}
              </Box>
            ) : (
              <Card sx={{flex: "none", p: 0, overflow: "hidden"}}>
                {g.items.map((t) => (
                  <Box
                    key={`${t.kind}-${t.competition_id}`}
                    component={TransitionLink}
                    href={competitionHref({kind: t.kind, id: t.competition_id}, teamId)}
                    aria-label={trophyAria(t)}
                    sx={{...buttonBase, display: "flex", alignItems: "center", gap: "12px", p: "12px 12px 12px 14px", textAlign: "left", textDecoration: "none", color: color.ink, borderTop: `1px solid ${tint.navy[8]}`, "&:first-of-type": {borderTop: "none"}}}
                  >
                    <TrophyBadge trophy={t} size={48} />
                    <Box component="span" sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "1px"}}>
                      <Box component="strong" sx={{fontSize: 15}}>
                        {t.title}
                      </Box>
                      <Box component="span" sx={{fontSize: 13, color: color.ink2}}>
                        {t.competition}
                      </Box>
                      <Box component="span" sx={{fontSize: 12, color: color.faint}}>
                        {dateLine(t.date)}
                      </Box>
                    </Box>
                    <Box component="span" sx={{fontSize: 12.5, fontWeight: 700, color: color.muted, flex: "none"}}>
                      od {t.of}
                    </Box>
                    <ChevronRightRoundedIcon aria-hidden sx={{fontSize: 20, color: color.faint, flex: "none"}} />
                  </Box>
                ))}
              </Card>
            )}
          </React.Fragment>
        ))
      )}
      <AchievementsList teamId={teamId} desktop={desktop} />
    </>
  );
}

// Postignuća (package 6, DECISIONS 195; canvas B7 option C, DECISIONS 210): how many of all the achievements the team
// has ("Osvojeno 6 od 11", with a bar), then every achievement, rarest first, three to a row on the phone: an earned one
// in its tier's colours with ×N, opening the table where it was first earned; one not earned yet grey, dashed
function AchievementsList({teamId, desktop}: {teamId: number; desktop: boolean}) {
  const list = useTeamAchievements(teamId);
  const data = list.data;
  const board = data ? achievementBoard(data) : null;
  return (
    <section aria-label="Postignuća" style={{display: "contents"}}>
      {yearLabel("Postignuća")}
      {!board ? (
        list.error ? (
          <ErrorNote onRetry={list.reload}>{list.error}</ErrorNote>
        ) : (
          <Card>
            <LoadingRows rows={3} height={56} />
          </Card>
        )
      ) : (
        <>
          <Card sx={{flex: "none", p: "12px 14px", display: "flex", flexDirection: "column", gap: "8px", maxWidth: desktop ? 420 : "none"}}>
            <Box sx={{display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 14}}>
              <span>Osvojeno</span>
              <Box component="b" sx={{fontFamily: font.display, fontSize: 18, fontWeight: 800}}>
                {board.earned} od {board.total}
              </Box>
            </Box>
            <Box role="progressbar" aria-label="Osvojena postignuća" aria-valuemin={0} aria-valuemax={board.total} aria-valuenow={board.earned} sx={{height: 8, borderRadius: "4px", background: color.lineFill, overflow: "hidden"}}>
              <Box sx={{width: `${(board.earned / board.total) * 100}%`, height: "100%", background: color.navy, borderRadius: "4px"}} />
            </Box>
          </Card>
          <Box component="ul" sx={{flex: "none", m: 0, p: 0, listStyle: "none", display: "grid", gridTemplateColumns: desktop ? "repeat(auto-fill, minmax(150px, 1fr))" : "repeat(3, minmax(0,1fr))", gap: "8px"}}>
            {board.tiles.map((t) => {
              const e = t.earned;
              const inner = (
                <>
                  {e && e.count > 1 && (
                    <Box component="span" aria-hidden sx={{position: "absolute", top: 8, right: 8, minWidth: 26, height: 22, px: "7px", borderRadius: "11px", background: color.navy, color: color.white, fontSize: 12, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center"}}>
                      {timesLabel(e.count)}
                    </Box>
                  )}
                  <AchievementBadge k={t.key} tier={t.tier} earned={e != null} />
                  <Box component="strong" sx={{fontSize: 13.5, lineHeight: 1.2, color: e ? color.ink : color.faint}}>
                    {t.title}
                  </Box>
                  <Box component="small" sx={{fontSize: 11.5, lineHeight: 1.25, color: color.faint}}>
                    {t.rule}
                  </Box>
                </>
              );
              const tile = {position: "relative", height: "100%", boxSizing: "border-box", p: "14px 8px 12px", display: "flex", flexDirection: "column", alignItems: "center", gap: "6px", textAlign: "center", borderRadius: "18px"} as const;
              return (
                <li key={t.key}>
                  {e ? (
                    <Card
                      component={TransitionLink}
                      href={e.first.competition.kind === "league" ? `/league/${e.first.competition.id}/daily-standings/table/${e.first.round_id}` : `/turniri/${e.first.competition.id}/stol/${e.first.round_id}`}
                      aria-label={`${t.title}${e.count > 1 ? `, ${e.count} puta` : ""}, prvi put ${dateLine(e.first.date)}`}
                      sx={{...buttonBase, ...tile, background: color.white, textDecoration: "none", color: color.ink}}
                    >
                      {inner}
                    </Card>
                  ) : (
                    <Box role="group" aria-label={`${t.title}, još nije osvojeno`} sx={{...tile, border: `1.5px dashed ${tint.navy[18]}`, background: "transparent"}}>
                      {inner}
                    </Box>
                  )}
                </li>
              );
            })}
          </Box>
        </>
      )}
    </section>
  );
}

// "20.11.2026."
function dateLine(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${Number(m[3])}.${Number(m[2])}.${m[1]}.` : iso;
}

export {formatChange};
