"use client";

import {addTeamPlayerAPI} from "@/app/_fetchers/team/manage";
import {searchTeammatesAPI, TeammateHit} from "@/app/_fetchers/tournament";
import {color} from "@/app/_styles/tokens";
import {buttonBase, ellipsis, ErrorNote, InitialsAvatar, SearchInput, Spinner} from "@/app/_ui/sp";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import {Box} from "@mui/material";
import React, {useEffect, useState} from "react";

// Dodaj igrača for a team's own players on its page (REDESIGN_PLAN.md answers 16, 39): a player with an account, found by
// name or username (both public, #88), joins the team. A blue "Dodaj igrača" button opens the search (the user, 20.12.,
// DECISIONS 207); Odustani or an added player closes it. Admins and organizers keep their own field (TeamAdmin).
export function TeammateAdd({teamId, roster, onAdded}: {teamId: number; roster: number[]; onAdded: () => void}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<TeammateHit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // the roster as a key: the page hands a new array on every render
  const rosterKey = roster.join(",");

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      searchTeammatesAPI(q)
        .then((h) => !cancelled && setHits(h.filter((x) => !rosterKey.split(",").includes(String(x.id)))))
        .catch(() => !cancelled && setHits([]))
        .finally(() => !cancelled && setLoading(false));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, rosterKey]);

  const add = async (p: TeammateHit) => {
    setBusy(p.id);
    setError(null);
    try {
      await addTeamPlayerAPI(teamId, p.id);
      setQuery("");
      setOpen(false);
      onAdded();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Igrač nije dodan u ekipu.");
    }
    setBusy(null);
  };

  if (!open) {
    return (
      <Box sx={{p: "12px 12px 4px"}}>
        <Box
          component="button"
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          sx={{...buttonBase, width: "100%", height: 48, borderRadius: "14px", background: color.navy, color: color.white, display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", fontSize: 15, fontWeight: 700}}
        >
          <PersonAddAlt1RoundedIcon aria-hidden sx={{fontSize: 22}} />
          Dodaj igrača
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{p: "12px 12px 4px", display: "flex", flexDirection: "column", gap: "8px"}}>
      <Box sx={{display: "flex", alignItems: "center", gap: "8px"}}>
        <SearchInput
          variant="paper"
          height={48}
          autoFocus
          placeholder="Ime ili korisničko ime"
          aria-label="Dodaj igrača u ekipu"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery("")}
          sx={{flex: 1, minWidth: 0}}
        />
        <Box
          component="button"
          type="button"
          onClick={() => {
            setOpen(false);
            setQuery("");
            setError(null);
          }}
          sx={{...buttonBase, flex: "none", height: 48, px: "10px", fontSize: 14.5, fontWeight: 700, color: color.navy}}
        >
          Odustani
        </Box>
      </Box>
      {loading && (
        <Box sx={{display: "flex", alignItems: "center", gap: "8px", fontSize: 14, color: color.muted, px: "4px"}}>
          <Spinner size={16} /> Tražim…
        </Box>
      )}
      {hits && hits.length > 0 && (
        <Box component="ul" aria-label="Igrači u aplikaciji" sx={{listStyle: "none", m: 0, p: 0}}>
          {hits.map((h) => (
            <Box component="li" key={h.id} sx={{display: "flex", alignItems: "center", gap: "12px", minHeight: 56, px: "4px", borderTop: `1px solid ${color.line}`}}>
              <InitialsAvatar name={h.name} src={h.photo_url} size={34} />
              <Box sx={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column"}}>
                <Box component="span" sx={{fontSize: 15, fontWeight: 600, ...ellipsis}}>
                  {h.name}
                </Box>
                <Box component="span" sx={{fontSize: 13, color: color.muted, ...ellipsis}}>
                  @{h.username}
                </Box>
              </Box>
              <Box component="button" type="button" onClick={() => add(h)} disabled={busy != null} aria-label={`Dodaj ${h.name} u ekipu`} sx={{...buttonBase, height: 40, px: "14px", borderRadius: "12px", background: color.navy, color: color.white, fontSize: 14, fontWeight: 700, "&:disabled": {opacity: 0.5}}}>
                {busy === h.id ? <Spinner size={16} tone="white" /> : "Dodaj"}
              </Box>
            </Box>
          ))}
        </Box>
      )}
      {hits && hits.length === 0 && !loading && query.trim().length >= 3 && (
        <Box sx={{fontSize: 13.5, color: color.muted, px: "4px"}}>Nema takvog igrača. Igrač mora imati račun u Belatronici.</Box>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
    </Box>
  );
}
