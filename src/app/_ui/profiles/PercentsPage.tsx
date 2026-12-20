"use client";

// Postoci (Zajednica, STATISTIKA_PLAN.md O109, DECISIONS 211; canvas Ekipa · redizajn Z2, Z3): over every league and
// tournament, Prolaz aduta (prolaz and pad, a split bar), Zvanja (at least one, then 20, 50, 100, 150, 200, each with
// its bar and "svako N. dijeljenje") and Štiglje (štiglja and kontra štiglja). On the computer Zvanja on the left,
// Prolaz aduta and Štiglje on the right. Signed-in players.
import usePercents from "@/app/_hooks/usePercents";
import useIsDesktop from "@/app/_hooks/useIsDesktop";
import useNavStack from "@/app/_hooks/useNavStack";
import type {GlobalPercents} from "@/app/_lib/stats/percents";
import {everyNth, pctText, zvanjeTitle} from "@/app/_lib/stats/statsView";
import {color, font, tint} from "@/app/_styles/tokens";
import {Card, DesktopShell, EmptyState, ErrorNote, eyebrowSx, LoadingRows, PlayerPageTop} from "@/app/_ui/sp";
import PlayerFrame from "@/app/_ui/tournaments/PlayerFrame";
import {Box} from "@mui/material";
import React from "react";

const label = (text: string, id: string) => (
  <Box component="h2" id={id} sx={{m: "6px 4px -2px", ...eyebrowSx, color: color.muted}}>
    {text}
  </Box>
);

const big = {fontFamily: font.display, fontWeight: 800, lineHeight: 1, letterSpacing: "-.01em", fontVariantNumeric: "tabular-nums"} as const;

function Prolaz({p}: {p: GlobalPercents}) {
  return (
    <Card component="section" aria-labelledby="postoci-prolaz" sx={{flex: "none", p: "16px", display: "flex", flexDirection: "column", gap: "12px"}}>
      <Box sx={{display: "flex", justifyContent: "space-between", alignItems: "flex-end"}}>
        <Box sx={{display: "flex", flexDirection: "column", gap: "2px"}}>
          <Box component="b" sx={{...big, fontSize: 30}}>
            {pctText(p.prolaz)}
          </Box>
          <Box component="span" sx={{fontSize: 13, color: color.muted}}>
            prolaz
          </Box>
        </Box>
        <Box sx={{display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "2px"}}>
          <Box component="b" sx={{...big, fontSize: 30, color: color.red}}>
            {pctText(p.pad)}
          </Box>
          <Box component="span" sx={{fontSize: 13, color: color.muted}}>
            pad
          </Box>
        </Box>
      </Box>
      {p.prolaz != null && p.pad != null && (
        <Box role="img" aria-label={`Prolaz ${pctText(p.prolaz)}, pad ${pctText(p.pad)}`} sx={{display: "flex", height: 14, borderRadius: "7px", overflow: "hidden", gap: "3px"}}>
          <Box sx={{width: `${p.prolaz}%`, background: color.navy}} />
          <Box sx={{width: `${p.pad}%`, background: color.red}} />
        </Box>
      )}
      <Box component="p" sx={{m: 0, fontSize: 12.5, lineHeight: 1.4, color: color.muted}}>
        Od dijeljenja u kojima je adut zvan: prolaz znači da je ekipa koja je zvala prošla.
      </Box>
    </Card>
  );
}

function Zvanja({p}: {p: GlobalPercents}) {
  return (
    <Card component="section" aria-labelledby="postoci-zvanja" sx={{flex: "none", p: 0, overflow: "hidden"}}>
      <Box component="ul" sx={{m: 0, p: 0, listStyle: "none"}}>
        {p.zvanja.map((z, i) => {
          const often = everyNth(z.value);
          return (
            <Box
              key={z.key}
              component="li"
              aria-label={`${zvanjeTitle(z.key)}: ${pctText(z.value)}${often ? `, ${often}` : ""}`}
              sx={{display: "grid", gridTemplateColumns: "44px minmax(0,1fr) auto", gap: "12px", alignItems: "center", p: "11px 16px", borderTop: i ? `1px solid ${tint.navy[8]}` : "none"}}
            >
              <Box component="span" aria-hidden sx={{height: 30, borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: font.display, fontWeight: 800, fontSize: z.key === "sva" ? 12 : 14, background: z.key === "sva" ? color.navy : color.cream, color: z.key === "sva" ? color.white : color.navy}}>
                {z.key}
              </Box>
              <Box component="span" aria-hidden sx={{display: "flex", flexDirection: "column", gap: "6px", minWidth: 0}}>
                <Box component="span" sx={{fontSize: 12.5, lineHeight: 1.3, color: color.muted, textWrap: "pretty"}}>
                  {z.key === "sva" ? `Barem jedno zvanje${often ? ` · ${often}` : ""}` : (often ?? "još nije pokazano")}
                </Box>
                <Box component="span" sx={{height: 6, borderRadius: "3px", background: tint.navy[8], overflow: "hidden"}}>
                  <Box component="span" sx={{display: "block", height: "100%", borderRadius: "3px", background: color.navy, width: z.value ? `${Math.max(z.value, 1.2)}%` : 0}} />
                </Box>
              </Box>
              <Box component="b" aria-hidden sx={{...big, fontSize: 19, whiteSpace: "nowrap", minWidth: 72, textAlign: "right"}}>
                {pctText(z.value)}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Card>
  );
}

function Stiglje({p}: {p: GlobalPercents}) {
  const tile = (title: string, v: number | null) => {
    const often = everyNth(v);
    return (
      <Card component="li" aria-label={`${title}: ${pctText(v)}${often ? `, ${often}` : ""}`} sx={{p: "14px", display: "flex", flexDirection: "column", gap: "4px", minWidth: 0}}>
        <Box component="b" aria-hidden sx={{...big, fontSize: 28}}>
          {pctText(v)}
        </Box>
        <Box component="strong" aria-hidden sx={{mt: "4px", fontSize: 14}}>
          {title}
        </Box>
        <Box component="span" aria-hidden sx={{fontSize: 12.5, color: color.muted}}>
          {often ?? "još nije bilo"}
        </Box>
      </Card>
    );
  };
  return (
    <Box component="section" aria-labelledby="postoci-stiglje" sx={{flex: "none"}}>
      <Box component="ul" sx={{m: 0, p: 0, listStyle: "none", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px"}}>
        {tile("Štiglja", p.stiglja)}
        {tile("Kontra štiglja", p.kontra)}
      </Box>
    </Box>
  );
}

function Body({p, desktop}: {p: GlobalPercents; desktop: boolean}) {
  const sub = (
    <Box component="p" sx={{m: desktop ? "0 4px" : "-4px 4px 0", fontSize: 13.5, color: color.muted}}>
      Sve lige i turniri · {p.dijeljenja} dijeljenja
    </Box>
  );
  if (p.dijeljenja === 0) {
    return (
      <Card>
        <EmptyState>Još nema odigranih dijeljenja.</EmptyState>
      </Card>
    );
  }
  const prolaz = (
    <>
      {label("Prolaz aduta", "postoci-prolaz")}
      <Prolaz p={p} />
    </>
  );
  const zvanja = (
    <>
      {label("Zvanja", "postoci-zvanja")}
      <Zvanja p={p} />
    </>
  );
  const stiglje = (
    <>
      {label("Štiglje", "postoci-stiglje")}
      <Stiglje p={p} />
    </>
  );
  if (!desktop) {
    return (
      <>
        {sub}
        {prolaz}
        {zvanja}
        {stiglje}
      </>
    );
  }
  return (
    <>
      {sub}
      <Box sx={{display: "grid", gridTemplateColumns: "minmax(0,1.1fr) minmax(0,1fr)", gap: "20px", alignItems: "start"}}>
        <Box sx={{display: "flex", flexDirection: "column", gap: "14px", minWidth: 0}}>{zvanja}</Box>
        <Box sx={{display: "flex", flexDirection: "column", gap: "14px", minWidth: 0}}>
          {prolaz}
          {stiglje}
        </Box>
      </Box>
    </>
  );
}

export default function PercentsPage() {
  const isDesktop = useIsDesktop();
  const percents = usePercents();
  const nav = useNavStack("Postoci", "/zajednica");
  const p = percents.data;
  const body = !p ? (
    percents.error ? (
      <ErrorNote onRetry={percents.reload}>{percents.error}</ErrorNote>
    ) : (
      <Card>
        <LoadingRows rows={6} height={56} />
      </Card>
    )
  ) : (
    <Body p={p} desktop={isDesktop} />
  );
  if (!isDesktop) {
    return (
      <PlayerFrame active="percents" eyebrow="Zajednica">
        <PlayerPageTop kind="Zajednica" title="Postoci" nav={nav} />
        {body}
      </PlayerFrame>
    );
  }
  return (
    <DesktopShell active="percents" eyebrow="Zajednica" title="Postoci">
      <Box sx={{flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: "14px", pb: "16px", "& > *": {flex: "none"}}}>{body}</Box>
    </DesktopShell>
  );
}
