"use client";

// Statistika ekipe (STATISTIKA_PLAN.md package 1, canvas Ekipa · redizajn S1, S2, D1): six sections that open and close
// like Nagrade on a tournament (closed on entry, O72; on the computer all open, O90), each item with its value, every
// team's average and the difference (O75), Graf hrabrosti (O18), and under 20 partije with hands only Rezultati (O60).
import type {FormRow, StatRecord, TeamStats, TournamentTeamStats} from "@/app/_lib/stats/teamStats";
import type {TeamStatsResponse} from "@/app/_lib/service/stats/team";
import {diffTag, remaining, ZVANJA} from "@/app/_lib/stats/teamStats";
import {avgLine, dateLine, hallOfFameTiles, num, recordRow, sectionSummaries, streakLabel, teamCounterSentence, tournamentSummaries} from "@/app/_lib/stats/statsView";
import {count, NOUN} from "@/app/_lib/ui/text";
import {TransitionLink} from "@/app/_lib/viewTransitions";
import {color, font, tint} from "@/app/_styles/tokens";
import {buttonBase, Card, ErrorNote, eyebrowSx, FitText, LoadingRows} from "@/app/_ui/sp";
import {SUMMARY_STEPS} from "@/app/_lib/ui/fitText";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import MilitaryTechOutlinedIcon from "@mui/icons-material/MilitaryTechOutlined";
import StarOutlineRoundedIcon from "@mui/icons-material/StarOutlineRounded";
import TimerOutlinedIcon from "@mui/icons-material/TimerOutlined";
import {Box} from "@mui/material";
import React, {useState} from "react";
import type {Overview} from "@/app/_hooks/useOverview";
import {BlueCounter} from "./BlueCounter";

const tableHref = (m: {round_id: number; competition: {kind: "league" | "tournament"; id: number}}) =>
  m.competition.kind === "league" ? `/league/${m.competition.id}/daily-standings/table/${m.round_id}` : `/turniri/${m.competition.id}/stol/${m.round_id}`;

// the section icons: Rezultati a tick and a cross, Zvanja cards in a row (the user, 19.12., O87)
const svg = (d: string) => (
  <Box component="svg" viewBox="0 0 24 24" aria-hidden sx={{width: 22, height: 22, fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round"}}>
    <path d={d} />
  </Box>
);
export const ICON = {
  rezultati: svg("M3 12.5l3 3 5-6M14 9l6 6M20 9l-6 6"),
  adut: <StarOutlineRoundedIcon />,
  zvanja: svg("M4 8h7v12H4zM8.5 8V5.5h7v12H11M13 5.5V3h7v12h-4.5"),
  stiglje: <BoltRoundedIcon />,
  tempo: <TimerOutlinedIcon />,
  rekordi: <MilitaryTechOutlinedIcon />,
};

// ---------- a section and an item ----------

// oneLine: the summary stays on one line, its font smaller as the screen needs (FitText, SUMMARY_STEPS; Adut's)
// every section is closed when a statistics page opens (the user, 20.12., DECISIONS 208); on the computer all are open
export function StatSection({icon, title, summary, collapsible, oneLine = false, children}: {icon: React.ReactNode; title: string; summary: string; collapsible: boolean; oneLine?: boolean; children: React.ReactNode}) {
  const [open, setOpen] = useState(!collapsible);
  const head = (
    <>
      <Box aria-hidden sx={{flex: "none", width: 40, height: 40, borderRadius: "12px", background: color.cream, color: color.navy, display: "flex", alignItems: "center", justifyContent: "center", "& svg": {fontSize: 22}}}>
        {icon}
      </Box>
      <Box sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "1px"}}>
        <Box component="span" sx={{fontSize: 15, fontWeight: 700}}>
          {title}
        </Box>
        {oneLine ? (
          <FitText steps={SUMMARY_STEPS} sx={{fontSize: 13, color: color.muted}}>
            {summary}
          </FitText>
        ) : (
          <Box component="span" sx={{fontSize: 13, color: color.muted}}>
            {summary}
          </Box>
        )}
      </Box>
    </>
  );
  return (
    <Card component="section" aria-label={title} sx={{flex: "none", p: 0, borderRadius: "20px", overflow: "hidden"}}>
      {collapsible ? (
        <Box
          component="button"
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          sx={{...buttonBase, width: "100%", display: "flex", alignItems: "center", gap: "12px", p: "12px 16px", textAlign: "left", color: color.ink}}
        >
          {head}
          <ExpandMoreRoundedIcon aria-hidden sx={{fontSize: 26, color: color.navy, transform: open ? "rotate(180deg)" : "none", transition: "transform 200ms ease"}} />
        </Box>
      ) : (
        <Box sx={{display: "flex", alignItems: "center", gap: "12px", p: "12px 16px"}}>{head}</Box>
      )}
      {open && <Box sx={{borderTop: `1px solid ${tint.navy[8]}`}}>{children}</Box>}
    </Card>
  );
}

function Tag({tag}: {tag: {text: string; tone: "up" | "neutral"} | null}) {
  if (!tag) return null;
  return (
    <Box component="span" sx={{fontSize: 11.5, fontWeight: 700, p: "2px 7px", borderRadius: "8px", background: tag.tone === "up" ? tint.green[13] : color.lineFill, color: tag.tone === "up" ? color.green : color.navy}}>
      {tag.text}
    </Box>
  );
}

// a row: the name and its line on the left, the value and (under it) the average with the difference on the right
function Item({title, sub, value, under, tag}: {title: string; sub?: string; value: React.ReactNode; under?: string | null; tag?: {text: string; tone: "up" | "neutral"} | null}) {
  return (
    <Box role="group" aria-label={title} sx={{display: "flex", alignItems: "center", gap: "12px", p: "12px 16px", borderTop: `1px solid ${tint.navy[8]}`, "&:first-of-type": {borderTop: "none"}}}>
      <Box sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "2px"}}>
        <Box component="strong" sx={{fontSize: 15, fontWeight: 700}}>
          {title}
        </Box>
        {sub && (
          <Box component="span" sx={{fontSize: 13, color: color.muted}}>
            {sub}
          </Box>
        )}
      </Box>
      <Box sx={{flex: "none", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "3px"}}>
        <Box component="b" sx={{fontFamily: font.display, fontSize: 22, fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap"}}>
          {value}
        </Box>
        {(under || tag) && (
          <Box component="span" sx={{display: "flex", alignItems: "center", gap: "6px", fontSize: 12, fontWeight: 600, color: color.muted, whiteSpace: "nowrap"}}>
            {under}
            <Tag tag={tag ?? null} />
          </Box>
        )}
      </Box>
    </Box>
  );
}

const subhead = (text: string, right?: string) => (
  <Box sx={{display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "10px", p: "12px 16px 4px", borderTop: `1px solid ${tint.navy[8]}`}}>
    <Box component="h3" sx={{m: 0, ...eyebrowSx, fontSize: 12, color: color.muted}}>
      {text}
    </Box>
    {right && (
      <Box component="span" sx={{fontSize: 12, color: color.muted}}>
        {right}
      </Box>
    )}
  </Box>
);

// ---------- Rezultati ----------

function FormList({rows}: {rows: FormRow[]}) {
  return (
    <Box component="ul" aria-label="Forma: zadnjih 10 partija" sx={{m: 0, p: "0 8px 8px", listStyle: "none"}}>
      {rows.map((r) => (
        <Box key={r.match_id} component="li">
          <Box component={TransitionLink} href={tableHref(r)} sx={{...buttonBase, display: "flex", alignItems: "center", gap: "10px", p: "8px", textAlign: "left", textDecoration: "none", color: color.ink, borderRadius: "12px"}}>
            <Box component="span" aria-label={r.won ? "Pobjeda" : "Poraz"} sx={{flex: "none", width: 26, height: 26, borderRadius: "13px", background: r.won ? tint.green[13] : tint.red[12], color: r.won ? color.green : color.red, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800}}>
              {r.won ? "P" : "I"}
            </Box>
            <Box component="span" sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "1px"}}>
              <Box component="strong" sx={{fontSize: 14.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>
                {r.opponent}
              </Box>
              <Box component="span" sx={{fontSize: 12, color: color.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>
                {r.competition.name} · Kolo {r.kolo}
              </Box>
            </Box>
            <Box component="span" sx={{flex: "none", fontFamily: font.display, fontSize: 15, fontWeight: 800, fontVariantNumeric: "tabular-nums"}}>
              {r.score[0]} : {r.score[1]}
            </Box>
            <ChevronRightRoundedIcon aria-hidden sx={{fontSize: 20, color: color.faint, flex: "none"}} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}

function ResultsBody({s}: {s: TeamStats}) {
  const r = s.results;
  const streak = streakLabel(r.streak);
  return (
    <>
      {/* partije and points are in the blue counter above (DECISIONS 206) */}
      <Item title="Pobjede – porazi" sub={r.win_pct == null ? undefined : `${r.win_pct} % pobjeda`} value={`${r.won} – ${r.lost}`} />
      <Item title="Gol razlika" sub={`ukupno ${num(r.diff_total, 0, true)}`} value={num(r.diff_per, 0, true)} under="prosjek po partiji" />
      {streak && (
        <Box sx={{display: "flex", alignItems: "center", gap: "12px", p: "12px 16px", borderTop: `1px solid ${tint.navy[8]}`}}>
          <Box sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "2px"}}>
            <Box component="strong" sx={{fontSize: 15, fontWeight: 700}}>
              Trenutni niz
            </Box>
            <Box component="span" sx={{fontSize: 13, color: color.muted}}>
              {r.streak!.kind === "win" ? "od zadnjeg poraza" : "od zadnje pobjede"}
            </Box>
          </Box>
          <Box component="span" sx={{flex: "none", height: 28, px: "12px", borderRadius: "14px", background: r.streak!.kind === "win" ? tint.green[13] : tint.red[12], color: r.streak!.kind === "win" ? color.green : color.red, display: "flex", alignItems: "center", fontSize: 13, fontWeight: 700}}>
            {streak}
          </Box>
        </Box>
      )}
      {r.form.length > 0 && (
        <>
          {subhead("Forma · zadnjih 10 partija")}
          <FormList rows={r.form} />
        </>
      )}
      {(r.longest_win || r.longest_loss) && (
        <Box aria-label="Najdulji nizovi" sx={{display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", p: "0 12px 12px"}}>
          {[
            {n: r.longest_win, label: "Najdulji niz pobjeda", win: true},
            {n: r.longest_loss, label: "Najdulji niz poraza", win: false},
          ].map((x) => (
            <Box key={x.label} sx={{borderRadius: "14px", p: "10px 12px", background: x.win ? tint.green[13] : tint.red[12], display: "flex", flexDirection: "column", gap: "2px"}}>
              <Box component="b" sx={{fontFamily: font.display, fontSize: 24, fontWeight: 800, lineHeight: 1, color: x.win ? color.green : color.red}}>
                {x.n?.n ?? 0}
              </Box>
              <Box component="span" sx={{fontSize: 13, fontWeight: 700}}>
                {x.label}
              </Box>
              <Box component="span" sx={{fontSize: 12, color: color.muted}}>
                {x.n?.month ?? "–"}
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </>
  );
}

// ---------- Adut and Graf hrabrosti ----------

function BraveryGraph({g}: {g: NonNullable<TeamStats["graph"]>}) {
  const W = 300,
    H = 220,
    L = 34,
    B = 30,
    T = 8,
    R = 8;
  const xs = g.points.map((p) => p.x);
  const ys = g.points.map((p) => p.y);
  const pad = (lo: number, hi: number) => [Math.floor(lo - 2), Math.ceil(hi + 2)];
  const [x0, x1] = pad(Math.min(...xs, g.avg_x ?? 50), Math.max(...xs, g.avg_x ?? 50));
  const [y0, y1] = pad(Math.min(...ys, g.avg_y ?? 75), Math.max(...ys, g.avg_y ?? 75));
  const px = (x: number) => L + ((x - x0) / Math.max(1, x1 - x0)) * (W - L - R);
  const py = (y: number) => T + (1 - (y - y0) / Math.max(1, y1 - y0)) * (H - T - B);
  const me = g.points.find((p) => p.me);
  return (
    <Box sx={{p: "4px 12px 12px"}}>
      <Box component="svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Graf hrabrosti: ${me ? `vi zovete ${num(me.x, 1)} %, prođete ${num(me.y, 1)} %` : ""}; prosjek zovete ${num(g.avg_x, 1)} %, prođete ${num(g.avg_y, 1)} %`} sx={{width: "100%", height: "auto", display: "block"}}>
        <rect x={L} y={T} width={W - L - R} height={H - T - B} rx={8} fill={color.paper} />
        {g.avg_x != null && <line x1={px(g.avg_x)} x2={px(g.avg_x)} y1={T} y2={H - B} stroke={color.faint} strokeDasharray="4 4" />}
        {g.avg_y != null && <line x1={L} x2={W - R} y1={py(g.avg_y)} y2={py(g.avg_y)} stroke={color.faint} strokeDasharray="4 4" />}
        <text x={L + 6} y={T + 14} fontSize={10} fontWeight={700} fill={color.muted}>Oprezni i točni</text>
        <text x={W - R - 6} y={T + 14} fontSize={10} fontWeight={700} fill={color.muted} textAnchor="end">Hrabri i točni</text>
        <text x={L + 6} y={H - B - 6} fontSize={10} fontWeight={700} fill={color.muted}>Oprezni i padaju</text>
        <text x={W - R - 6} y={H - B - 6} fontSize={10} fontWeight={700} fill={color.muted} textAnchor="end">Hrabri, ali padaju</text>
        {g.points
          .filter((p) => !p.me)
          .map((p) => (
            <circle key={p.team_id} cx={px(p.x)} cy={py(p.y)} r={3.5} fill={color.faint} />
          ))}
        {me && (
          <>
            <circle cx={px(me.x)} cy={py(me.y)} r={6} fill={color.navy} />
            <text x={px(me.x) + 9} y={py(me.y) + 4} fontSize={11} fontWeight={800} fill={color.navy}>Vi</text>
          </>
        )}
        <text x={L} y={H - 10} fontSize={10} fill={color.muted}>{x0} %</text>
        <text x={W - R} y={H - 10} fontSize={10} fill={color.muted} textAnchor="end">{x1} %</text>
        <text x={(L + W - R) / 2} y={H - 10} fontSize={10} fontWeight={700} fill={color.muted} textAnchor="middle">Zovete adut →</text>
        <text x={4} y={T + 10} fontSize={10} fill={color.muted}>{y1}</text>
        <text x={4} y={H - B} fontSize={10} fill={color.muted}>{y0}</text>
      </Box>
      <Box component="p" sx={{m: "6px 4px 0", fontSize: 12.5, lineHeight: 1.4, color: color.muted}}>
        Svih {g.teams} {g.teams % 10 >= 2 && g.teams % 10 <= 4 && (g.teams % 100 < 12 || g.teams % 100 > 14) ? "ekipe" : "ekipa"} s 20+ partija. Crtkane linije su prosjek: zovete {num(g.avg_x)} %, prođete {num(g.avg_y)} %.
      </Box>
    </Box>
  );
}

function AdutBody({s}: {s: TeamStats}) {
  const a = s.adut!;
  return (
    <>
      <Item title="Zovete" sub="koliko često zovete adut" value={`${num(a.zovete.value)} %`} under={avgLine(a.zovete, " %")} tag={diffTag(a.zovete)} />
      <Item title="Prođete" sub="zvali ste i prošli" value={`${num(a.prodjete.value)} %`} under={avgLine(a.prodjete, " %")} tag={diffTag(a.prodjete)} />
      <Item title="Srušite" sub="kad zove protivnik" value={`${num(a.srusite.value)} %`} under={avgLine(a.srusite, " %")} tag={diffTag(a.srusite, 0, true)} />
      <Item title="Bodovi kad zovete" sub="prosjek po dijeljenju" value={num(a.bodovi_zovete.value)} under={avgLine(a.bodovi_zovete)} tag={diffTag(a.bodovi_zovete, 0, true)} />
      <Item title="Bodovi igre kad zovete" sub="bez zvanja, samo igra" value={num(a.bodovi_igre_zovete.value)} under={avgLine(a.bodovi_igre_zovete)} tag={diffTag(a.bodovi_igre_zovete, 0, true)} />
      <Item title="Bodovi kad ne zovete" sub="prosjek po dijeljenju" value={num(a.bodovi_ne_zovete.value)} under={avgLine(a.bodovi_ne_zovete)} tag={diffTag(a.bodovi_ne_zovete, 0, true)} />
      <Item title="Bodovi igre kad ne zovete" sub="bez zvanja, samo igra" value={num(a.bodovi_igre_ne_zovete.value)} under={avgLine(a.bodovi_igre_ne_zovete)} tag={diffTag(a.bodovi_igre_ne_zovete, 0, true)} />
      {s.graph && s.graph.points.length > 0 && (
        <>
          {subhead("Graf hrabrosti")}
          <BraveryGraph g={s.graph} />
        </>
      )}
    </>
  );
}

// ---------- Zvanja, Štiglje, Tempo, Rekordi ----------

function ZvanjaBody({s}: {s: TeamStats}) {
  const z = s.zvanja!;
  return (
    <>
      <Item title="Ukupno zvanja" sub={count(z.broj, NOUN.zvanje)} value={num(z.ukupno_bodova)} under="bodova" />
      <Item title="Zvanja po partiji" sub={z.broj_po_partiji == null ? undefined : `bodova, prosječno ${num(z.broj_po_partiji, 1)} zvanja`} value={num(z.po_partiji.value)} under={avgLine(z.po_partiji)} tag={diffTag(z.po_partiji, 0, true)} />
      {subhead("Po vrsti · ukupno", "20 uključuje belu")}
      <Box component="ul" aria-label="Zvanja po vrsti" sx={{m: 0, p: "4px 16px 14px", listStyle: "none", display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: "6px"}}>
        {ZVANJA.map((k) => (
          <Box key={k} component="li" aria-label={`${k}: ${z.po_vrsti[k]}`} sx={{borderRadius: "12px", background: color.paper, p: "8px 4px", display: "flex", flexDirection: "column", alignItems: "center", gap: "2px"}}>
            <Box component="b" sx={{fontFamily: font.display, fontSize: 18, fontWeight: 800}}>
              {k}
            </Box>
            <Box component="span" sx={{fontSize: 11, fontWeight: 700, color: color.muted}}>
              {z.po_vrsti[k]}
            </Box>
          </Box>
        ))}
      </Box>
    </>
  );
}

function StigljeBody({s}: {s: TeamStats}) {
  const st = s.stiglje!;
  return (
    <>
      <Item title="Ukupno štiglja" sub="svi štihovi vama" value={num(st.ukupno)} />
      <Item title="Štiglje po partiji" value={num(st.po_partiji.value, 2)} under={avgLine(st.po_partiji, "", 2)} tag={diffTag(st.po_partiji, 2, true)} />
      <Item title="Ukupno primljenih štiglja" sub="svi štihovi protivniku" value={num(st.primljene)} />
      <Item title="Primljene štiglje po partiji" value={num(st.primljene_po_partiji.value, 2)} under={avgLine(st.primljene_po_partiji, "", 2)} tag={diffTag(st.primljene_po_partiji, 2)} />
      <Item title="Kontra štiglje" sub="kad zove protivnik" value={num(st.kontra)} />
    </>
  );
}

export function RecordsBody({records}: {records: StatRecord[]}) {
  if (records.length === 0) return <Item title="Još nema rekorda" value="" />;
  return (
    <>
      {records.map((r) => {
        const row = recordRow(r);
        return (
          <Box
            key={r.kind}
            component={TransitionLink}
            href={tableHref(r.match)}
            sx={{...buttonBase, display: "flex", alignItems: "center", gap: "12px", p: "11px 10px 11px 16px", textAlign: "left", textDecoration: "none", color: color.ink, borderTop: `1px solid ${tint.navy[8]}`, "&:first-of-type": {borderTop: "none"}}}
          >
            <Box sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "2px"}}>
              <Box component="strong" sx={{fontSize: 14.5, fontWeight: 700}}>
                {row.title}
              </Box>
              <Box component="span" sx={{fontSize: 12.5, color: color.muted}}>
                {row.sub}
              </Box>
            </Box>
            <Box component="b" sx={{flex: "none", fontFamily: font.display, fontSize: 20, fontWeight: 800, fontVariantNumeric: "tabular-nums"}}>
              {row.value}
            </Box>
            <ChevronRightRoundedIcon aria-hidden sx={{fontSize: 20, color: color.faint, flex: "none"}} />
          </Box>
        );
      })}
    </>
  );
}

// Under 20 partije with hands (S2): what is still missing, with the bar
function LockCard({s}: {s: TeamStats}) {
  const left = remaining(s);
  return (
    <Card component="section" aria-label="Statistika nakon 20 partija" sx={{flex: "none", p: "18px", display: "flex", flexDirection: "column", gap: "10px"}}>
      <Box sx={{display: "flex", alignItems: "center", gap: "10px"}}>
        <LockOutlinedIcon aria-hidden sx={{fontSize: 22, color: color.navy}} />
        <Box component="h2" sx={{m: 0, fontFamily: font.display, fontSize: 20, fontWeight: 800}}>
          Statistika nakon {s.threshold} partija
        </Box>
      </Box>
      <Box component="p" sx={{m: 0, fontSize: 14, lineHeight: 1.45, color: color.ink2}}>
        Adut, zvanja, štiglje, tempo i rekordi pokazuju se kad ekipa odigra {s.threshold} partija s upisanim igrama. Još {count(left, NOUN.partija)}.
      </Box>
      <Box role="progressbar" aria-valuemin={0} aria-valuemax={s.threshold} aria-valuenow={s.bela_partije} aria-label="Odigrane partije s igrama" sx={{height: 8, borderRadius: "4px", background: color.lineFill, overflow: "hidden"}}>
        <Box sx={{width: `${Math.min(100, (s.bela_partije / s.threshold) * 100)}%`, height: "100%", background: color.navy}} />
      </Box>
      <Box component="span" sx={{fontSize: 12.5, color: color.muted}}>
        {s.bela_partije} od {s.threshold}
      </Box>
    </Card>
  );
}

// ---------- the whole screen ----------

// desktop: every section open, in three columns (D1); phone: one under the other, closed on entry (S1), Rezultati open
// while the rest is locked (S2)
export function StatsSections({stats, desktop = false}: {stats: Overview<TeamStatsResponse>; desktop?: boolean}) {
  const any = stats.data;
  if (!any) {
    if (stats.error) return <ErrorNote onRetry={stats.reload}>{stats.error}</ErrorNote>;
    return (
      <Card>
        <LoadingRows rows={6} height={64} />
      </Card>
    );
  }
  if (any.scope.kind === "tournament") return <TournamentSections s={any as TournamentTeamStats} desktop={desktop} />;
  const s = any as TeamStats;
  const sum = sectionSummaries(s);
  const collapsible = !desktop;
  // the blue counter on top, as Kuća slavnih's for this team (DECISIONS 206)
  const counter = <BlueCounter label="Brojač ekipe" sentence={teamCounterSentence(s)} tiles={hallOfFameTiles(s.counter)} desktop={desktop} />;
  const results = (
    <StatSection icon={ICON.rezultati} title="Rezultati" summary={sum.rezultati} collapsible={collapsible}>
      <ResultsBody s={s} />
    </StatSection>
  );
  if (!s.unlocked) {
    return (
      <>
        {counter}
        {results}
        <LockCard s={s} />
      </>
    );
  }
  const adut = (
    <StatSection icon={ICON.adut} title="Adut" summary={sum.adut} collapsible={collapsible} oneLine>
      <AdutBody s={s} />
    </StatSection>
  );
  const zvanja = (
    <StatSection icon={ICON.zvanja} title="Zvanja" summary={sum.zvanja} collapsible={collapsible}>
      <ZvanjaBody s={s} />
    </StatSection>
  );
  const stiglje = (
    <StatSection icon={ICON.stiglje} title="Štiglje" summary={sum.stiglje} collapsible={collapsible}>
      <StigljeBody s={s} />
    </StatSection>
  );
  const tempo = (
    <StatSection icon={ICON.tempo} title="Tempo" summary={sum.tempo} collapsible={collapsible}>
      <Item title="Prosječna partija" sub="od listopada 2026." value={s.tempo?.minutes != null ? `${s.tempo.minutes} min` : "–"} under={s.tempo?.all != null ? `svi ${s.tempo.all} min` : null} />
    </StatSection>
  );
  const records = (
    <StatSection icon={ICON.rekordi} title="Rekordi ekipe" summary={sum.rekordi} collapsible={collapsible}>
      <RecordsBody records={s.records} />
    </StatSection>
  );
  if (!desktop) {
    return (
      <>
        {counter}
        {results}
        {adut}
        {zvanja}
        {stiglje}
        {tempo}
        {records}
      </>
    );
  }
  const col = {minWidth: 0, display: "flex", flexDirection: "column", gap: "16px"} as const;
  return (
    <>
      {counter}
      <Box sx={{display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: "20px", alignItems: "start"}}>
        <Box sx={col}>{results}</Box>
        <Box sx={col}>
          {adut}
          {tempo}
        </Box>
        <Box sx={col}>
          {zvanja}
          {stiglje}
          {records}
        </Box>
      </Box>
    </>
  );
}

// ---------- a tournament (S4, D2) ----------

// The blue counter, Rezultati, the Bela blok table with the tournament's average scaled to our partije, zvanja by kind,
// the tempo and the team's records on the tournament (O27, O44, O45)
function TournamentSections({s, desktop}: {s: TournamentTeamStats; desktop: boolean}) {
  const collapsible = !desktop;
  const r = s.results;
  const sum = tournamentSummaries(s);
  // the blue counter on top, as on a league (DECISIONS 218); the page already names the tournament, so no line under
  // the big number, and Rezultati no longer repeats its partije and points (as DECISIONS 206 on a league)
  const counter = <BlueCounter label="Brojač ekipe" sentence={null} tiles={hallOfFameTiles(s.counter)} desktop={desktop} />;
  const results = (
    <StatSection icon={ICON.rezultati} title="Rezultati" summary={sum.rezultati} collapsible={collapsible}>
      <Item title="Pobjede – porazi" sub={s.place != null ? `${s.place}. mjesto` : undefined} value={`${r.won} – ${r.lost}`} />
      <Item title="Gol razlika" sub={`ukupno ${num(r.diff_total, 0, true)}`} value={num(r.diff_per, 0, true)} under="po partiji" />
    </StatSection>
  );
  const game = sum.hasHands && (
    <StatSection icon={ICON.adut} title="Igra" summary="Kao u Bela bloku · mi lijevo, prosjek turnira desno" collapsible={collapsible}>
      <Box component="table" aria-label="Igra: mi i prosjek turnira" sx={{width: "100%", borderCollapse: "collapse", "& th, & td": {p: "11px 16px", borderTop: `1px solid ${tint.navy[8]}`}, "& thead th": {borderTop: 0, pt: "8px", fontSize: 12, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: color.muted}}}>
        <thead>
          <tr>
            <Box component="th" scope="col" sx={{textAlign: "left"}}>
              Mi
            </Box>
            <th scope="col" aria-label="Što" />
            <Box component="th" scope="col" sx={{textAlign: "right"}}>
              Prosjek
            </Box>
          </tr>
        </thead>
        <tbody>
          {s.game.map((g) => (
            <tr key={g.key}>
              <Box component="td" sx={{fontFamily: font.display, fontSize: 21, fontWeight: 800, color: color.navy, fontVariantNumeric: "tabular-nums", width: "25%"}}>
                {num(g.mi)}
              </Box>
              <Box component="th" scope="row" sx={{fontSize: 14, fontWeight: 600, textAlign: "center"}}>
                {g.label}
              </Box>
              <Box component="td" sx={{fontFamily: font.display, fontSize: 21, fontWeight: 800, color: color.faint, textAlign: "right", fontVariantNumeric: "tabular-nums", width: "25%"}}>
                {num(g.prosjek)}
              </Box>
            </tr>
          ))}
        </tbody>
      </Box>
      <Box component="p" sx={{m: "0 16px 14px", fontSize: 12.5, color: color.muted}}>
        Prosjek turnira preračunat na vaše partije.
      </Box>
    </StatSection>
  );
  const kinds = sum.hasHands && (
    <StatSection icon={ICON.zvanja} title="Zvanja po vrsti" summary={sum.zvanja} collapsible={collapsible}>
      <Box component="ul" aria-label="Zvanja po vrsti" sx={{m: 0, p: "12px 16px 14px", listStyle: "none", display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: "6px"}}>
        {ZVANJA.map((k) => (
          <Box key={k} component="li" aria-label={`${k}: ${s.po_vrsti[k]}`} sx={{borderRadius: "12px", background: color.paper, p: "8px 4px", display: "flex", flexDirection: "column", alignItems: "center", gap: "2px"}}>
            <Box component="b" sx={{fontFamily: font.display, fontSize: 18, fontWeight: 800}}>
              {k}
            </Box>
            <Box component="span" sx={{fontSize: 11, fontWeight: 700, color: color.muted}}>
              {s.po_vrsti[k]}
            </Box>
          </Box>
        ))}
      </Box>
    </StatSection>
  );
  const tempo = (
    <StatSection icon={ICON.tempo} title="Tempo" summary={sum.tempo} collapsible={collapsible}>
      <Item title="Prosječna partija" sub="na ovom turniru" value={s.tempo.minutes != null ? `${s.tempo.minutes} min` : "–"} under={s.tempo.all != null ? `turnir ${s.tempo.all} min` : null} />
    </StatSection>
  );
  const records = (
    <StatSection icon={ICON.rekordi} title="Rekordi ekipe na turniru" summary={sum.rekordi} collapsible={collapsible}>
      <RecordsBody records={s.records} />
    </StatSection>
  );
  if (!desktop) {
    return (
      <>
        {counter}
        {results}
        {game}
        {kinds}
        {tempo}
        {records}
      </>
    );
  }
  const col = {minWidth: 0, display: "flex", flexDirection: "column", gap: "16px"} as const;
  return (
    <>
      {counter}
      <Box sx={{display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: "20px", alignItems: "start"}}>
        <Box sx={col}>
          {results}
          {game}
        </Box>
        <Box sx={col}>
          {kinds}
          {tempo}
        </Box>
        <Box sx={col}>{records}</Box>
      </Box>
    </>
  );
}

export {dateLine};
