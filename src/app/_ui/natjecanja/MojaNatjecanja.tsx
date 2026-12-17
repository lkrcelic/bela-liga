"use client";

import {mojaNatjecanja, natjecanjaGroups} from "@/app/_lib/ui/natjecanja";
import {EmptyState, ErrorNote, SectionLabel} from "@/app/_ui/sp";
import {Box} from "@mui/material";
import {NatGroupsCard} from "./NatjecanjaList";
import useNatjecanjaData from "./useNatjecanjaData";

// Moj profil's Moja natjecanja: the tournaments and league nights the player's team played, once over, with its place,
// by month and newest first, as Natjecanja's Završeno draws them (mojaNatjecanja)
export default function MojaNatjecanja() {
  const {input, loading, errors} = useNatjecanjaData({places: true});
  const groups = natjecanjaGroups(mojaNatjecanja(input), "zavrseno", input.night);
  return (
    <Box component="section" aria-labelledby="moja-natjecanja" sx={{display: "flex", flexDirection: "column", gap: "8px"}}>
      <SectionLabel id="moja-natjecanja">Moja natjecanja</SectionLabel>
      {Object.entries(errors).map(
        ([which, e]) =>
          e && (
            <ErrorNote key={which} onRetry={e.retry}>
              {e.text}
            </ErrorNote>
          )
      )}
      <NatGroupsCard groups={groups} loading={loading} rows={3} heading="h3" empty={<EmptyState>Još nisi odigrao nijedno natjecanje.</EmptyState>} />
    </Box>
  );
}
