"use client";

import useManagePhone from "@/app/_hooks/useManagePhone";
import useCan from "@/app/_hooks/useCan";
import useAdminPlayers from "@/app/_hooks/useAdminPlayers";
import {reloadLeagues, useLeagueList} from "@/app/_hooks/useLeagues";
import {leagueIsOver} from "@/app/_lib/league";
import useNavStack from "@/app/_hooks/useNavStack";
import useShortWindow from "@/app/_hooks/useShortWindow";
import useTeamOverview from "@/app/_hooks/useTeamOverview";
import type {TeamNight, TeamOverview, TeamOverviewLeague, TeamOverviewPlayer} from "@/app/_interfaces/profiles";
import {leagueAddOptions, playerAddOptions} from "@/app/_lib/ui/directory";
import {leagueStatusParts, nightParts, rosterSubline, teamInitial} from "@/app/_lib/ui/profiles";
import {formatChange, shortDate} from "@/app/_lib/ui/ratings";
import {nightHref} from "@/app/_lib/ui/standings";
import {count, NOUN} from "@/app/_lib/ui/text";
import {TransitionLink} from "@/app/_lib/viewTransitions";
import {color, font, shadow} from "@/app/_styles/tokens";
import {
  buttonBase,
  Card,
  changeInk,
  ColumnCard,
  ColumnHead,
  ellipsis,
  EmptyState,
  InitialsAvatar,
  ProvisionalTag,
  RankBadge,
  rowFocus,
  SearchAddField,
  SectionLabel,
  Spinner,
  tabular,
  Tag,
} from "@/app/_ui/sp";
import AddCircleRoundedIcon from "@mui/icons-material/AddCircleRounded";
import PersonAddRoundedIcon from "@mui/icons-material/PersonAddRounded";
import {Box} from "@mui/material";
import BanSection from "./BanSection";
import React, {useId, useMemo, useState} from "react";
import type {TeamPhotoInfo} from "@/app/_interfaces/photo";
import type {Overview} from "@/app/_hooks/useOverview";
import {teamsList} from "@/app/_hooks/useTeams";
import {EditableAvatar, PhotoControls, PhotoInfo, usePhoto} from "@/app/_ui/photo/PhotoParts";
import {PhotoSheet} from "@/app/_ui/photo/PhotoSheet";
import {PhotoDialog} from "@/app/_ui/photo/PhotoDialog";
import {PhotoAdminBadge, PhotoAdminCard} from "@/app/_ui/photo/PhotoAdmin";
import {
  DesktopFrame,
  PageColumns,
  PageStatus,
  PhoneFrame,
  PhoneListHead,
  RowChevron,
  StatusDot,
  stretchedLink,
  stretchedRow,
  TEAM_GRID,
  TEAM_STACKED_GRID,
} from "./PageParts";
import {TeammateAdd} from "@/app/_ui/teams/TeammateAdd";
import useTeamHistory from "@/app/_hooks/useTeamHistory";
import {WholeColumnContext} from "@/app/_ui/sp/Profile";
import {BadgesList, CompetitionsList, GamesList, headToHeadRows, TeamBoxes, TeamCard, teamPath, type BoxRow} from "./TeamParts";
import EventNoteOutlinedIcon from "@mui/icons-material/EventNoteOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import StyleOutlinedIcon from "@mui/icons-material/StyleOutlined";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import useTeamStats from "@/app/_hooks/useTeamStats";
import type {StatsCompetition} from "@/app/_fetchers/team/stats";
import {StatsSections} from "./StatsParts";
import {num, scopeLine, streakLabel} from "@/app/_lib/stats/statsView";
import {LeaveTeam} from "@/app/_ui/teams/LeaveTeam";
import {AddError, DeleteTeam, NameButton, NameEditing, RemoveButton, TeamAdmin, TeamNameInput, useNameFocus, useTeamAdmin} from "./TeamAdmin";

// The Team page (/teams/[teamId], handoff §6, frames 13a, 13b, 13f, 13k–13o): the cream header with the team's best
// place, players and leagues, then its players (to their pages), its leagues (to that league's standings with the team
// highlighted) and its last nights (to that night's Dnevni poredak, the team highlighted). On the desktop an admin also
// renames the team, adds and removes its players and puts it in leagues (TeamAdmin.tsx).

// what an empty column says (Nova ekipa says it its own way)
export type EmptyText = {players: string; leagues: string; nights: string};

const EMPTY: EmptyText = {
  players: "Ekipa još nema igrača.",
  leagues: "Ekipa još ne igra ni u jednoj ligi.",
  nights: "Još nema odigranih večeri.",
};

const playerHref = (p: TeamOverviewPlayer) => `/players/${p.id}`;
const leagueHref = (l: TeamOverviewLeague, teamId: number) => `/league/${l.league_id}/standings?team=${teamId}`;

// The team's photo with its settings, for its players and admins (null for anyone else)
const photoSettings = (team: TeamOverview | null): TeamPhotoInfo | null => (team && "can_edit" in team.photo ? team.photo : null);

// The team's photo as the page holds it, and what its players do to it; a change shows on the page, and in the admin's
// Ekipe directory
function useTeamPhoto(overview: Overview<TeamOverview>) {
  const team = overview.data;
  const settings = photoSettings(team);
  const teamId = team?.team.id ?? 0;
  const target = useMemo(() => ({kind: "team" as const, id: teamId}), [teamId]);
  const info: PhotoInfo = {photo_url: team?.photo.photo_url ?? null, photo_visibility: settings?.photo_visibility ?? "ALL", photo_blocked: settings?.photo_blocked ?? false};
  const {setData} = overview;
  return usePhoto(target, info, (next) => {
    setData((d) => ({...d, photo: {...d.photo, ...next}}));
    teamsList.update((list) => list.map((t) => (t.id === teamId ? {...t, photo_url: next.photo_url} : t)));
  });
}

// A player's name, and under it "Neaktivan" (when deactivated) and @username or the team's name. The tag sits on the
// second line, so a long name keeps its room.
function PlayerNames({player, teamName, desktop}: {player: TeamOverviewPlayer; teamName: string; desktop: boolean}) {
  return (
    <Box component="span" sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: desktop ? "1px" : "2px"}}>
      <Box component="span" title={desktop ? player.name : undefined} sx={{minWidth: 0, fontSize: 16, fontWeight: player.me ? 700 : 600, color: color.ink, ...ellipsis}}>
        {player.name}
      </Box>
      <Box component="span" sx={{display: "flex", alignItems: "center", gap: "6px", minWidth: 0}}>
        {!player.active && <Tag variant="inactive" size="row" />}
        <Box component="span" sx={{minWidth: 0, fontSize: 13, color: color.muted, ...ellipsis}}>
          {rosterSubline(player, teamName)}
        </Box>
      </Box>
    </Box>
  );
}

// ---------- phone ----------

// The admin's phone (admin-mobile 33) gets the desktop's controls: the pencil on the name, Dodaj igrača with a remove
// button per player, Dodaj u ligu, and Obriši ekipu at the bottom
export function TeamPagePhone({teamId}: {teamId: number}) {
  const overview = useTeamOverview(teamId);
  const team = overview.data;
  const nav = useNavStack(team?.team.name ?? null);
  // the name and the players are team editing (admin or organizer); Zabrani sliku, the leagues, the ban and Obriši
  // ekipu are the admin's, each behind its own capability (DECISIONS #86)
  const editPhone = useManagePhone("team.edit");
  const canModerate = useCan("team.moderate");
  const canLeagues = useCan("league.manage");
  const canBan = useCan("ban.manage.all");
  const canDelete = useCan("team.delete");
  const actions = useTeamAdmin(overview);
  const admin = editPhone && team ? actions : null;
  const photo = useTeamPhoto(overview);
  const [photoOpen, setPhotoOpen] = useState(false);
  const settings = photoSettings(team);
  return (
    <PhoneFrame eyebrow="Ekipa" nav={nav}>
      {team ? (
        <>
          <TeamCard team={team} avatar={cardAvatar(team, photo, () => setPhotoOpen(true), false)} nameSlot={admin ? <CardName team={team} rename={admin.rename} /> : undefined} />
          {admin && canModerate && (
            <PhotoAdminCard
              target={{kind: "team", id: team.team.id}}
              name={team.team.name}
              letters={teamInitial(team.team.name)}
              info={photo.info}
              onChange={(next) => overview.setData((d) => ({...d, photo: {...d.photo, ...next}}))}
            />
          )}
          {settings?.can_edit && (
            <PhotoSheet kind="team" photo={photo} name={team.team.name} letters={teamInitial(team.team.name)} open={photoOpen} onClose={() => setPhotoOpen(false)} />
          )}
          <TeamBoxes label="Ekipa" rows={boxRows(team)} />
          {team.card.head_to_head.length > 0 && <TeamBoxes label="Vi protiv njih" rows={headToHeadRows(team.card.head_to_head, team.team.id)} />}
          {admin && canLeagues && <PhoneLeagues team={team} admin={admin} />}
          {admin && canBan && (
            <BanSection target={{kind: "team", id: team.team.id, name: team.team.name, players: team.players.map((p) => ({id: p.id, name: p.name, username: p.username}))}} />
          )}
          {admin && canDelete && <DeleteTeam team={team} phone />}
        </>
      ) : (
        <PageStatus kind="team" overview={overview} nav={nav} />
      )}
    </PhoneFrame>
  );
}

// The card's photo: the team's player changes it from there (the camera badge); anyone else sees the plain circle
function cardAvatar(team: TeamOverview, photo: PhotoControls, onPhoto: () => void, desktop: boolean, adminBadge = false): React.ReactNode | undefined {
  if (!photoSettings(team)?.can_edit) return undefined;
  const size = desktop ? 72 : 56;
  return (
    <EditableAvatar
      name={team.team.name}
      letters={teamInitial(team.team.name)}
      src={photo.info.photo_url}
      size={size}
      badge={adminBadge ? 0 : desktop ? 26 : 24}
      hover={desktop}
      blocked={photo.info.photo_blocked}
      label={photo.info.photo_url ? "Promijeni sliku ekipe" : "Dodaj sliku ekipe"}
      onClick={onPhoto}
      sx={{fontSize: desktop ? 24 : 18}}
    />
  );
}

// The admin's name on the card: the pencil beside it, and the field in its place while renaming
function CardName({team, rename, short = false}: {team: TeamOverview; rename: NameEditing; short?: boolean}) {
  const focus = useNameFocus(rename.editing);
  return (
    <Box sx={{display: "flex", alignItems: "center", gap: "10px", minWidth: 0}}>
      {rename.editing ? (
        <Box sx={{flex: 1, minWidth: 0}}>
          <TeamNameInput edit={rename} short={short} inputRef={focus.inputRef} />
        </Box>
      ) : (
        <Box component="h1" sx={{m: 0, flex: 1, minWidth: 0, fontFamily: font.display, fontSize: 24, fontWeight: 800, lineHeight: 1.1, overflowWrap: "anywhere"}}>
          {team.team.name}
        </Box>
      )}
      <NameButton edit={rename} short={short} onStart={rename.start} buttonRef={focus.buttonRef} />
    </Box>
  );
}

// The boxes under the card (E1, E2): Igrači, (Moja) natjecanja, (Moje) partije
function boxRows(team: TeamOverview): BoxRow[] {
  const c = team.card;
  const mine = team.team.mine;
  const id = team.team.id;
  return [
    {
      key: "statistika",
      title: "Statistika",
      sub: c.stats.remaining > 0 ? `Statistika nakon 20 partija · još ${c.stats.remaining}` : "Ukupno, kroz sva natjecanja",
      href: teamPath(id, "statistika"),
      icon: <BarChartRoundedIcon />,
    },
    {key: "igraci", title: "Igrači", sub: team.players.map((p) => p.name).join(", ") || "Još nema igrača", href: teamPath(id, "igraci"), icon: <GroupsOutlinedIcon />},
    {
      key: "natjecanja",
      title: mine ? "Moja natjecanja" : "Natjecanja",
      sub: [count(c.leagues, NOUN.liga), count(c.tournaments, NOUN.turnir), count(c.trophies.length, NOUN.trofej)].join(" · "),
      href: teamPath(id, "natjecanja"),
      icon: <EventNoteOutlinedIcon />,
    },
    {
      key: "partije",
      title: mine ? "Moje partije" : "Partije",
      sub: `${count(c.partije, NOUN.partija)} · ${count(c.won, NOUN.pobjeda)}`,
      href: teamPath(id, "partije"),
      icon: <StyleOutlinedIcon />,
    },
  ];
}

// Statistika (S1, S2): the team's statistics through every competition
export function TeamStatsPhone({teamId, competition = null}: {teamId: number; competition?: StatsCompetition}) {
  const overview = useTeamOverview(teamId);
  const team = overview.data;
  const stats = useTeamStats(teamId, competition);
  const nav = useNavStack("Statistika", teamPath(teamId));
  return (
    <PhoneFrame eyebrow="Statistika" nav={nav} heading>
      {team ? (
        <>
          <PageSub>{`${team.team.name} · ${scopeLine(stats.data?.scope ?? null, competition)}`}</PageSub>
          <StatsSections stats={stats} />
        </>
      ) : (
        <PageStatus kind="team" overview={overview} nav={nav} />
      )}
    </PhoneFrame>
  );
}

// Statistika on the computer (D1): every section open, in three columns
export function TeamStatsDesktop({teamId, embedded = false, competition = null}: {teamId: number; embedded?: boolean; competition?: StatsCompetition}) {
  const overview = useTeamOverview(teamId);
  const team = overview.data;
  const stats = useTeamStats(teamId, competition);
  const nav = useNavStack("Statistika", teamPath(teamId));
  const short = useShortWindow();
  return (
    <DesktopFrame embedded={embedded} short={short} nav={nav}>
      {team ? (
        <Box sx={{flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px", pb: "8px", "& > *": {flex: "none"}}}>
          <Box sx={{display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "16px", px: "4px"}}>
            <Box sx={{display: "flex", flexDirection: "column", gap: "2px"}}>
              <Box component="span" sx={{fontSize: 12.5, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: color.muted}}>
                Statistika ekipe
              </Box>
              <Box component="h1" sx={{m: 0, fontFamily: font.display, fontSize: 32, fontWeight: 800}}>
                {team.team.name}
              </Box>
            </Box>
            <Box component="span" sx={{fontSize: 15, color: color.muted}}>
              {competition ? scopeLine(stats.data?.scope ?? null, competition) : `Ukupno, kroz sva natjecanja · ${count(team.card.stats.partije, NOUN.partija)}`}
            </Box>
          </Box>
          <StatsSections stats={stats} desktop />
        </Box>
      ) : (
        <PageStatus kind="team" overview={overview} nav={nav} desktop template={TEAM_GRID} />
      )}
    </DesktopFrame>
  );
}

// The computer's Statistika strip under the card (T1): partije, P – I, gol razlika per partija, the streak, and the way in
function StatsStrip({team}: {team: TeamOverview}) {
  const s = team.card.stats;
  const tiles = [
    {value: num(s.partije), label: "partije"},
    {value: `${s.won} – ${s.lost}`, label: "pobjede – porazi"},
    {value: num(s.diff_per, 0, true), label: "gol razlika po partiji"},
    {value: s.streak ? String(s.streak.n) : "–", label: s.streak ? (streakLabel(s.streak) ?? "").replace(/^\d+ /, "") : "niz"},
  ];
  return (
    <Card component="section" aria-label="Statistika" sx={{flex: "none", p: "14px 18px", display: "flex", alignItems: "center", gap: "18px"}}>
      <Box aria-hidden sx={{flex: "none", width: 40, height: 40, borderRadius: "12px", background: color.cream, color: color.navy, display: "flex", alignItems: "center", justifyContent: "center", "& svg": {fontSize: 22}}}>
        <BarChartRoundedIcon />
      </Box>
      <Box sx={{width: 220, flex: "none", display: "flex", flexDirection: "column", gap: "2px"}}>
        <Box component="h2" sx={{m: 0, fontSize: 17, fontWeight: 700}}>
          Statistika
        </Box>
        <Box component="span" sx={{fontSize: 13, color: color.muted}}>
          {s.remaining > 0 ? `Statistika nakon 20 partija · još ${s.remaining}` : "Ukupno, kroz sva natjecanja"}
        </Box>
      </Box>
      <Box component="ul" sx={{flex: 1, m: 0, p: 0, listStyle: "none", display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: "10px"}}>
        {tiles.map((t) => (
          <Box key={t.label} component="li" sx={{background: color.paper, borderRadius: "14px", p: "10px 14px", display: "flex", flexDirection: "column", gap: "3px"}}>
            <Box component="b" sx={{fontFamily: font.display, fontSize: 22, fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums"}}>
              {t.value}
            </Box>
            <Box component="span" sx={{fontSize: 12, color: color.muted}}>
              {t.label}
            </Box>
          </Box>
        ))}
      </Box>
      <Box component={TransitionLink} href={teamPath(team.team.id, "statistika")} sx={{...buttonBase, flex: "none", height: 44, px: "18px", borderRadius: "22px", background: color.navy, color: color.white, display: "flex", alignItems: "center", fontSize: 15, fontWeight: 700, textDecoration: "none"}}>
        Otvori statistiku
      </Box>
    </Card>
  );
}

// Igrači (E3): the roster with the ratings; a player of the team adds a teammate and can leave; an admin or organizer
// adds and removes players
export function TeamPlayersPhone({teamId}: {teamId: number}) {
  const overview = useTeamOverview(teamId);
  const team = overview.data;
  const nav = useNavStack("Igrači", teamPath(teamId));
  const editPhone = useManagePhone("team.edit");
  const actions = useTeamAdmin(overview);
  const admin = editPhone && team ? actions : null;
  const me = team?.players.find((p) => p.me) ?? null;
  return (
    <PhoneFrame eyebrow="Igrači" nav={nav} heading>
      {team ? (
        <>
          <PageSub>{`${team.team.name} · ${count(team.players.length, NOUN.igrač)}`}</PageSub>
          <PhonePlayers team={team} admin={admin} onAdded={overview.reload} />
          {/* the team's own player takes themselves out (issue 119); an admin or organizer removes players in the list */}
          {!admin && me && <LeaveTeam teamId={team.team.id} teamName={team.team.name} playerId={me.id} onLeft={overview.reload} />}
        </>
      ) : (
        <PageStatus kind="team" overview={overview} nav={nav} />
      )}
    </PhoneFrame>
  );
}

// Moja natjecanja (E4), Moje partije (E5) and Bedževi (B2) on the phone: the team's name under the title, then the list
export function TeamHistoryPhone({teamId, page, against = null}: {teamId: number; page: "natjecanja" | "partije" | "bedzevi"; against?: number | null}) {
  const overview = useTeamOverview(teamId);
  const team = overview.data;
  const history = useTeamHistory(teamId);
  const mine = team?.team.mine ?? false;
  const title = page === "bedzevi" ? "Bedževi" : page === "natjecanja" ? (mine ? "Moja natjecanja" : "Natjecanja") : mine ? "Moje partije" : "Partije";
  const nav = useNavStack(title, teamPath(teamId));
  return (
    <PhoneFrame eyebrow={title} nav={nav} heading>
      {team ? (
        <>
          <PageSub>{team.team.name}</PageSub>
          {page === "natjecanja" ? (
            <CompetitionsList history={history} teamId={teamId} />
          ) : page === "partije" ? (
            <GamesList history={history} teamId={teamId} against={against} />
          ) : (
            <BadgesList history={history} teamId={teamId} />
          )}
        </>
      ) : (
        <PageStatus kind="team" overview={overview} nav={nav} />
      )}
    </PhoneFrame>
  );
}

function PageSub({children}: {children: React.ReactNode}) {
  return (
    <Box component="p" sx={{m: "-4px 4px 0", fontSize: 14, color: color.muted}}>
      {children}
    </Box>
  );
}

function PhoneSection({title, children}: {title: string; children: React.ReactNode}) {
  const titleId = useId();
  return (
    <Box component="section" aria-labelledby={titleId} sx={{flex: "none", display: "flex", flexDirection: "column", gap: "8px"}}>
      <SectionLabel id={titleId}>{title}</SectionLabel>
      <Card sx={{overflow: "hidden"}}>{children}</Card>
    </Box>
  );
}

// the rows of a phone card: a hairline between them, none under the last
const phoneRows = {listStyle: "none", m: 0, p: 0, "& > li": {borderBottom: `1px solid ${color.line}`}, "& > li:last-of-type": {borderBottom: "none"}} as const;

const phoneRowLink = {
  ...buttonBase,
  display: "flex",
  alignItems: "center",
  gap: "12px",
  textDecoration: "none",
  textAlign: "left",
  color: color.ink,
  "&:focus-visible": rowFocus,
} as const;

export function PhonePlayers({team, admin, onAdded}: {team: TeamOverview; admin: TeamAdmin | null; onAdded: () => void}) {
  const pending = admin?.pending.filter((p) => !team.players.some((x) => x.id === p.id)) ?? [];
  return (
    <PhoneSection title="Igrači">
      {admin && (
        <Box sx={{p: "12px 12px 4px"}}>
          <PlayersAddField team={team} admin={admin} />
        </Box>
      )}
      {/* a player of the team adds a teammate (REDESIGN_PLAN.md answers 16, 39) */}
      {!admin && team.team.mine && <TeammateAdd teamId={team.team.id} roster={team.players.map((p) => p.id)} onAdded={onAdded} />}
      {team.players.length === 0 && pending.length === 0 ? (
        <EmptyState icon>{EMPTY.players}</EmptyState>
      ) : (
        <>
          <PhoneListHead sx={{pl: "14px", pr: "44px"}}>
            <span>Igrač</span>
            <span>Rejting</span>
          </PhoneListHead>
          <Box component="ul" sx={phoneRows}>
            {team.players.map((p) =>
              admin ? (
                // the row opens the player; the remove button sits above the link
                <Box
                  component="li"
                  key={p.id}
                  sx={{...stretchedRow, height: 62, display: "flex", alignItems: "center", gap: "12px", p: "0 4px 0 14px", background: p.me ? color.cream2 : undefined, boxShadow: p.me ? shadow.mineBar : undefined}}
                >
                  <Box component={TransitionLink} href={playerHref(p)} sx={{...stretchedLink, flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: "12px"}}>
                    <InitialsAvatar name={p.name} src={p.photo_url} size={38} variant="paper" />
                    <PlayerNames player={p} teamName={team.team.name} desktop={false} />
                    <Box component="span" sx={{flex: "none", fontFamily: font.display, fontSize: 22, fontWeight: 800, lineHeight: 1, color: color.ink, ...tabular}}>
                      {p.rating}
                    </Box>
                  </Box>
                  <RemoveButton label={`Ukloni ${p.name} iz ekipe`} onClick={() => admin.removePlayer(p)} size={44} />
                </Box>
              ) : (
                <Box component="li" key={p.id}>
                  <Box
                    component={TransitionLink}
                    href={playerHref(p)}
                    sx={{...phoneRowLink, height: 62, p: "0 10px 0 14px", background: p.me ? color.cream2 : undefined, boxShadow: p.me ? shadow.mineBar : undefined}}
                  >
                    <InitialsAvatar name={p.name} src={p.photo_url} size={38} variant="paper" />
                    <PlayerNames player={p} teamName={team.team.name} desktop={false} />
                    <Box component="span" sx={{flex: "none", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "3px"}}>
                      <Box component="span" sx={{fontFamily: font.display, fontSize: 22, fontWeight: 800, lineHeight: 1, color: color.ink, ...tabular}}>
                        {p.rating}
                      </Box>
                      {p.provisional && <ProvisionalTag size="sm" />}
                    </Box>
                    <RowChevron />
                  </Box>
                </Box>
              )
            )}
            {pending.map((p) => (
              <Box component="li" key={`pending-${p.id}`} aria-busy="true" sx={{height: 62, display: "flex", alignItems: "center", gap: "12px", p: "0 14px"}}>
                <InitialsAvatar name={p.name} size={38} variant="paper" />
                <Box component="span" sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "1px"}}>
                  <Box component="span" sx={{fontSize: 16, fontWeight: 600, color: color.ink, ...ellipsis}}>
                    {p.name}
                  </Box>
                  <Box component="span" sx={{fontSize: 13, color: color.muted}}>
                    Dodajem u ekipu…
                  </Box>
                </Box>
                <Spinner size={22} />
              </Box>
            ))}
          </Box>
        </>
      )}
    </PhoneSection>
  );
}

function PhoneLeagues({team, admin}: {team: TeamOverview; admin: TeamAdmin | null}) {
  return (
    <PhoneSection title="Lige">
      {admin && (
        <Box sx={{p: "12px 12px 4px"}}>
          <LeaguesAddField team={team} admin={admin} />
        </Box>
      )}
      {team.leagues.length === 0 ? (
        <EmptyState icon>{EMPTY.leagues}</EmptyState>
      ) : (
        <>
          <PhoneListHead sx={{pl: "14px", pr: "44px"}}>
            <Box component="span" sx={{display: "flex", gap: "12px"}}>
              <Box component="span" sx={{width: 34, textAlign: "center"}}>
                #
              </Box>
              <span>Liga</span>
            </Box>
            <span>Bod</span>
          </PhoneListHead>
          <Box component="ul" sx={phoneRows}>
            {team.leagues.map((l) => (
              <Box component="li" key={l.league_id}>
                <Box component={TransitionLink} href={leagueHref(l, team.team.id)} sx={{...phoneRowLink, minHeight: 64, p: "10px 10px 10px 14px"}}>
                  <RankBadge rank={l.rank} medal hash size={34} />
                  <Box component="span" sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "3px"}}>
                    <Box component="span" sx={{fontSize: 16, fontWeight: 700, lineHeight: 1.25, color: color.ink, overflowWrap: "anywhere"}}>
                      {l.league_name}
                    </Box>
                    <LeagueStatus league={l} phone />
                  </Box>
                  <Box component="span" sx={{flex: "none", minWidth: 34, textAlign: "right", fontFamily: font.display, fontSize: 24, fontWeight: 800, lineHeight: 1, color: color.ink, ...tabular}}>
                    {l.points ?? "–"}
                  </Box>
                  <RowChevron />
                </Box>
              </Box>
            ))}
          </Box>
        </>
      )}
    </PhoneSection>
  );
}

// "● Jesen 2026 · U tijeku": the dot green while the league runs; in a narrow column the line breaks before the
// separator ("Sezona 2025" / "· Završeno"), never after it
function LeagueStatus({league: l, phone = false}: {league: TeamOverviewLeague; phone?: boolean}) {
  const {season, state} = leagueStatusParts(l.season, l.live);
  return (
    <Box component="span" sx={{display: "flex", alignItems: "baseline", gap: "6px", minWidth: 0, fontSize: phone ? 13 : 12.5, lineHeight: 1.3, color: color.muted}}>
      <Box component="span" sx={{flex: "none", display: "flex", alignSelf: "flex-start", height: "1.3em", alignItems: "center"}}>
        <StatusDot live={l.live} />
      </Box>
      <span>
        {season && `${season} `}
        <Box component="span" sx={{whiteSpace: "nowrap"}}>
          {season && "· "}
          {state}
        </Box>
      </span>
    </Box>
  );
}

// date | result over the league | RAZ
function NightCells({night: n, desktop}: {night: TeamNight; desktop: boolean}) {
  return (
    <>
      <Box component="span" sx={{fontSize: 14, color: color.muted, ...tabular}}>
        {shortDate(n.date)}
      </Box>
      <Box component="span" sx={{minWidth: 0, display: "flex", flexDirection: "column", gap: desktop ? "2px" : "1px"}}>
        <Box component="span" sx={{fontSize: 15, fontWeight: 600, color: color.ink}}>
          {/* in a narrow column the line breaks between the counts, never inside "1 pob", and the next line starts
              with the separator ("1 pob · 3 ner" / "· 0 por") */}
          {nightParts(n.wins, n.draws, n.losses).map((part, i) => (
            <React.Fragment key={i}>
              {i > 0 && " "}
              <Box component="span" sx={{whiteSpace: "nowrap"}}>
                {i > 0 && "· "}
                {part}
              </Box>
            </React.Fragment>
          ))}
        </Box>
        {/* league names differ at their end ("… Proljeće 25/26", "… Jesen 25/26"): they wrap instead of being cut */}
        <Box component="span" sx={{fontSize: 12.5, lineHeight: 1.3, color: color.muted, overflowWrap: "anywhere"}}>
          {n.league_name}
        </Box>
      </Box>
      <Box component="span" sx={{textAlign: "right", fontSize: desktop ? 16 : 15, fontWeight: 700, color: changeInk(n.diff), whiteSpace: "nowrap", ...tabular}}>
        {formatChange(n.diff)}
      </Box>
    </>
  );
}

// ---------- desktop ----------

const GRID = {
  players: "minmax(0,1fr) auto 36px",
  leagues: "40px minmax(0,1fr) 44px 22px",
  nights: "52px minmax(0,1fr) 56px 22px",
} as const;

// The desktop Team page (13f; 13n loading, 13o a new team). embedded: inside the admin's Ekipe directory (13h), which
// brings its own frame. An admin gets the controls (the server says so in viewer.admin).
export function TeamPageDesktop({teamId, embedded = false, against = null}: {teamId: number; embedded?: boolean; against?: number | null}) {
  const overview = useTeamOverview(teamId);
  const team = overview.data;
  const history = useTeamHistory(teamId);
  const nav = useNavStack(team?.team.name ?? null);
  const short = useShortWindow();
  const actions = useTeamAdmin(overview);
  const admin = team?.viewer.admin ? actions : null;
  const canLeagues = useCan("league.manage");
  const photo = useTeamPhoto(overview);
  const [photoOpen, setPhotoOpen] = useState(false);
  return (
    <DesktopFrame embedded={embedded} short={short} nav={nav}>
      {team ? (
        <>
          <TeamCard
            team={team}
            desktop
            avatar={cardAvatar(team, photo, () => setPhotoOpen(true), true, admin != null)}
            avatarOverlay={
              admin && (
                <PhotoAdminBadge
                  size={short ? 24 : 30}
                  target={{kind: "team", id: team.team.id}}
                  name={team.team.name}
                  letters={teamInitial(team.team.name)}
                  info={photo.info}
                  onChange={(next) => {
                    overview.setData((d) => ({...d, photo: {...d.photo, ...next}}));
                    teamsList.update((list) => list.map((t) => (t.id === team.team.id ? {...t, photo_url: next.photo_url} : t)));
                  }}
                />
              )
            }
            nameSlot={admin ? <CardName team={team} rename={admin.rename} short={short} /> : undefined}
            extra={admin && !admin.rename.editing ? <DeleteTeam team={team} /> : undefined}
          />
          <StatsStrip team={team} />
          <PageColumns template={NEW_TEAM_GRID} stackedTemplate={TEAM_STACKED_GRID}>
            <WholeColumnContext.Provider value>
              <Box sx={columnSx}>
                <DesktopPlayers team={team} admin={admin} empty={EMPTY.players} />
                {team.card.head_to_head.length > 0 && <TeamBoxes label="Vi protiv njih" rows={headToHeadRows(team.card.head_to_head, team.team.id)} />}
                {admin && canLeagues && <DesktopLeagues team={team} admin={admin} empty={EMPTY.leagues} />}
              </Box>
            </WholeColumnContext.Provider>
            <Box sx={columnSx}>
              <ColumnTitle title={team.team.mine ? "Moja natjecanja" : "Natjecanja"} right={count(team.card.competitions, NOUN.natjecanje)} />
              <CompetitionsList history={history} teamId={team.team.id} />
            </Box>
            <Box sx={columnSx}>
              <ColumnTitle title={team.team.mine ? "Moje partije" : "Partije"} right={count(team.card.partije, NOUN.partija)} />
              <GamesList history={history} teamId={team.team.id} against={against} />
            </Box>
          </PageColumns>
          {admin && <BanSection desktop target={{kind: "team", id: team.team.id, name: team.team.name, players: team.players.map((p) => ({id: p.id, name: p.name, username: p.username}))}} />}
          {photoOpen && <PhotoDialog kind="team" photo={photo} onClose={() => setPhotoOpen(false)} />}
        </>
      ) : (
        <PageStatus kind="team" overview={overview} nav={nav} desktop template={TEAM_GRID} />
      )}
    </DesktopFrame>
  );
}

// Bedževi on the computer (B4): the team's trophies as cards, Lige and Turniri side by side
export function TeamBadgesDesktop({teamId, embedded = false}: {teamId: number; embedded?: boolean}) {
  const overview = useTeamOverview(teamId);
  const team = overview.data;
  const history = useTeamHistory(teamId);
  const nav = useNavStack("Bedževi", teamPath(teamId));
  const short = useShortWindow();
  return (
    <DesktopFrame embedded={embedded} short={short} nav={nav}>
      {team ? (
        <Box sx={{flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px", pb: "8px", "& > *": {flex: "none"}}}>
          <Box sx={{display: "flex", flexDirection: "column", gap: "2px", px: "4px"}}>
            <Box component="span" sx={{fontSize: 12.5, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: color.muted}}>
              {team.team.name}
            </Box>
            <Box component="h1" sx={{m: 0, fontFamily: font.display, fontSize: 32, fontWeight: 800}}>
              Bedževi
            </Box>
          </Box>
          <BadgesList history={history} teamId={teamId} desktop />
        </Box>
      ) : (
        <PageStatus kind="team" overview={overview} nav={nav} desktop template={TEAM_GRID} />
      )}
    </DesktopFrame>
  );
}

// T1: Igrači a little narrower than the lists beside it
const NEW_TEAM_GRID = "minmax(0,1fr) minmax(0,1.1fr) minmax(0,1.25fr)";
// each column scrolls on its own
const columnSx = {minHeight: 0, minWidth: 0, overflowY: "auto", overscrollBehavior: "contain", display: "flex", flexDirection: "column", gap: "14px", pb: "8px", "& > *": {flex: "none"}} as const;

function ColumnTitle({title, right}: {title: string; right: string}) {
  return (
    <Box sx={{display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "10px", px: "4px"}}>
      <Box component="h2" sx={{m: 0, fontFamily: font.display, fontSize: 22, fontWeight: 800, letterSpacing: "-.01em"}}>
        {title}
      </Box>
      <Box component="span" sx={{fontSize: 13, color: color.muted, whiteSpace: "nowrap"}}>
        {right}
      </Box>
    </Box>
  );
}

// The three columns under the header card (13f, 13h; 13o for Nova ekipa, which passes its own empty texts)
export function TeamColumns({team, admin, empty = EMPTY}: {team: TeamOverview; admin: TeamAdmin | null; empty?: EmptyText}) {
  return (
    <PageColumns template={TEAM_GRID} stackedTemplate={TEAM_STACKED_GRID}>
      <DesktopPlayers team={team} admin={admin} empty={empty.players} />
      <DesktopLeagues team={team} admin={admin} empty={empty.leagues} />
      <DesktopNights nights={team.nights} teamId={team.team.id} empty={empty.nights} />
    </PageColumns>
  );
}

const rightLabel = {textAlign: "right"} as const;

export function DesktopPlayers({team, admin, empty}: {team: TeamOverview; admin: TeamAdmin | null; empty: string}) {
  const pending = admin?.pending.filter((p) => !team.players.some((x) => x.id === p.id)) ?? [];
  return (
    <ColumnCard
      title="Igrači"
      right={count(team.players.length + pending.length, NOUN.igrač)}
      addField={admin && <PlayersAddField team={team} admin={admin} />}
      header={
        <ColumnHead grid={GRID.players}>
          <span>Igrač</span>
          <Box component="span" sx={rightLabel}>
            Rejting
          </Box>
          <span />
        </ColumnHead>
      }
      empty={team.players.length === 0 && pending.length === 0 && <EmptyState icon>{empty}</EmptyState>}
    >
      <Box component="ul" sx={{listStyle: "none", m: 0, p: 0}}>
        {team.players.map((p) => (
          <Box
            component="li"
            key={p.id}
            sx={{
              ...stretchedRow,
              height: 64,
              display: "grid",
              gridTemplateColumns: GRID.players,
              gap: "12px",
              alignItems: "center",
              p: "0 12px 0 20px",
              borderBottom: `1px solid ${color.divider}`,
              background: p.me ? color.cream2 : undefined,
              boxShadow: p.me ? shadow.mineBar : undefined,
              transition: "background 150ms ease",
              "&:hover": p.me ? undefined : {background: color.paper2},
            }}
          >
            <Box component={TransitionLink} href={playerHref(p)} sx={{...stretchedLink, minWidth: 0, display: "flex", alignItems: "center", gap: "12px"}}>
              <InitialsAvatar name={p.name} src={p.photo_url} size={40} variant="paper" />
              <PlayerNames player={p} teamName={team.team.name} desktop />
            </Box>
            <Box sx={{justifySelf: "end", display: "flex", alignItems: "center", gap: "8px"}}>
              {p.provisional && <ProvisionalTag size="row" />}
              <Box component="span" sx={{fontFamily: font.display, fontSize: 26, fontWeight: 800, lineHeight: 1, color: color.ink, ...tabular}}>
                {p.rating}
              </Box>
            </Box>
            <Box sx={{width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center"}}>
              {admin ? <RemoveButton label={`Ukloni ${p.name} iz ekipe`} onClick={() => admin.removePlayer(p)} /> : <RowChevron />}
            </Box>
          </Box>
        ))}
        {pending.map((p) => (
          <Box
            component="li"
            key={`pending-${p.id}`}
            aria-busy="true"
            sx={{height: 64, display: "grid", gridTemplateColumns: GRID.players, gap: "12px", alignItems: "center", p: "0 12px 0 20px", borderBottom: `1px solid ${color.divider}`}}
          >
            <Box sx={{minWidth: 0, display: "flex", alignItems: "center", gap: "12px"}}>
              <InitialsAvatar name={p.name} size={40} variant="paper" />
              <Box component="span" sx={{minWidth: 0, display: "flex", flexDirection: "column", gap: "1px"}}>
                <Box component="span" sx={{fontSize: 16, fontWeight: 600, color: color.ink, ...ellipsis}}>
                  {p.name}
                </Box>
                <Box component="span" sx={{fontSize: 13, color: color.muted}}>
                  Dodajem u ekipu…
                </Box>
              </Box>
            </Box>
            <Box sx={{justifySelf: "end", display: "flex"}}>
              <Spinner size={22} />
            </Box>
            <span />
          </Box>
        ))}
      </Box>
    </ColumnCard>
  );
}

// "Dodaj igrača" (P:207-215): the active players who aren't in the team, found by name or username
function PlayersAddField({team, admin}: {team: TeamOverview; admin: TeamAdmin}) {
  const {list, error, reload} = useAdminPlayers();
  const options = useMemo(
    () => (list ? playerAddOptions(list, [...team.players.map((p) => p.id), ...admin.pending.map((p) => p.id)]) : []),
    [list, team.players, admin.pending]
  );
  return (
    <>
      <SearchAddField
        placeholder="Dodaj igrača · ime ili korisničko ime"
        icon={<PersonAddRoundedIcon aria-hidden />}
        options={options}
        onAdd={(o) => {
          const row = list?.find((p) => p.id === o.id);
          if (row) admin.addPlayer(row);
        }}
        note="Igrač mora imati račun da bi ga se dodalo."
        noHit="Nema takvog igrača."
      />
      {error && !list && <AddError onRetry={reload}>{error}</AddError>}
      {admin.playersError && <AddError>{admin.playersError}</AddError>}
    </>
  );
}

// "Dodaj u ligu" (P:236-244): the leagues the team isn't in. No switch and no remove here (Upravljanje ligom).
function LeaguesAddField({team, admin}: {team: TeamOverview; admin: TeamAdmin}) {
  const {leagues, error} = useLeagueList();
  const options = useMemo(
    () => (leagues ? leagueAddOptions(leagues.map((l) => ({...l, ended: leagueIsOver(l)})), team.leagues.map((l) => l.league_id)) : []),
    [leagues, team.leagues]
  );
  return (
    <>
      <SearchAddField
        placeholder="Dodaj u ligu · ime lige"
        icon={<AddCircleRoundedIcon aria-hidden />}
        options={options}
        onAdd={(o) => {
          const league = leagues?.find((l) => l.id === o.id);
          if (league) admin.addLeague(league);
        }}
        // a team in every league: the field has nothing to offer, and says why
        note={leagues && options.length === 0 ? "Ekipa je već u svim ligama." : undefined}
        noHit="Nema druge lige s tim imenom."
      />
      {error && !leagues && <AddError onRetry={reloadLeagues}>Lige se nisu učitale.</AddError>}
      {admin.leaguesError && <AddError>{admin.leaguesError}</AddError>}
    </>
  );
}

export function DesktopLeagues({team, admin, empty}: {team: TeamOverview; admin: TeamAdmin | null; empty: string}) {
  return (
    <ColumnCard
      title="Lige"
      addField={admin && <LeaguesAddField team={team} admin={admin} />}
      header={
        <ColumnHead grid={GRID.leagues}>
          <span>#</span>
          <span>Liga</span>
          <Box component="span" sx={rightLabel}>
            Bod
          </Box>
          <span />
        </ColumnHead>
      }
      empty={team.leagues.length === 0 && <EmptyState icon>{empty}</EmptyState>}
    >
      <Box component="ul" sx={{listStyle: "none", m: 0, p: 0}}>
        {team.leagues.map((l) => (
          <Box component="li" key={l.league_id}>
            <Box
              component={TransitionLink}
              href={leagueHref(l, team.team.id)}
              sx={{
                ...buttonBase,
                minHeight: 68,
                boxSizing: "border-box",
                display: "grid",
                gridTemplateColumns: GRID.leagues,
                gap: "12px",
                alignItems: "center",
                p: "10px 16px 10px 20px",
                borderBottom: `1px solid ${color.divider}`,
                textDecoration: "none",
                textAlign: "left",
                color: color.ink,
                transition: "background 150ms ease",
                "&:hover": {background: color.paper2},
                "&:focus-visible": rowFocus,
              }}
            >
              <RankBadge rank={l.rank} medal hash size={34} />
              <Box component="span" sx={{minWidth: 0, display: "flex", flexDirection: "column", gap: "3px"}}>
                {/* league names differ at their end: they wrap instead of being cut */}
                <Box component="span" sx={{fontSize: 15, fontWeight: 700, lineHeight: 1.25, color: color.ink, overflowWrap: "anywhere"}}>
                  {l.league_name}
                </Box>
                <LeagueStatus league={l} />
              </Box>
              <Box component="span" sx={{textAlign: "right", fontFamily: font.display, fontSize: 24, fontWeight: 800, color: color.ink, ...tabular}}>
                {l.points ?? "–"}
              </Box>
              <RowChevron />
            </Box>
          </Box>
        ))}
      </Box>
    </ColumnCard>
  );
}

function DesktopNights({nights, teamId, empty}: {nights: TeamNight[]; teamId: number; empty: string}) {
  return (
    <ColumnCard
      title="Zadnje večeri"
      header={
        <ColumnHead grid={GRID.nights}>
          <span>Datum</span>
          <span>Liga · rezultat</span>
          <Box component="span" sx={rightLabel}>
            Raz
          </Box>
          <span />
        </ColumnHead>
      }
      empty={nights.length === 0 && <EmptyState icon>{empty}</EmptyState>}
    >
      <Box component="ol" sx={{listStyle: "none", m: 0, p: 0}}>
        {nights.map((n) => (
          <Box component="li" key={`${n.date}|${n.league_id}`}>
            <Box
              component={TransitionLink}
              href={nightHref(n.league_id, n.date, teamId)}
              sx={{
                ...buttonBase,
                minHeight: 62,
                boxSizing: "border-box",
                display: "grid",
                gridTemplateColumns: GRID.nights,
                gap: "12px",
                alignItems: "center",
                p: "8px 16px 8px 20px",
                borderBottom: `1px solid ${color.divider}`,
                textDecoration: "none",
                textAlign: "left",
                color: color.ink,
                transition: "background 150ms ease",
                "&:hover": {background: color.paper2},
                "&:focus-visible": rowFocus,
              }}
            >
              <NightCells night={n} desktop />
              <RowChevron />
            </Box>
          </Box>
        ))}
      </Box>
    </ColumnCard>
  );
}
