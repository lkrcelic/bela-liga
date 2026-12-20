// Postoci on Zajednica (STATISTIKA_PLAN.md O109, DECISIONS 211; canvas Ekipa · redizajn Z1–Z3): how often things happen in a
// dijeljenje over every counted partija of every league and tournament (not Bela blok). Pure; the loader hands it the
// counted partije.
import {callerFell, ZVANJA, type StatHand, type StatMatch, type ZvanjeType} from "./teamStats";

// one zvanje's row: "sva" is a dijeljenje with at least one zvanje of any kind
export type ZvanjePercent = {key: "sva" | ZvanjeType; value: number | null};

export type GlobalPercents = {
  // every dijeljenje, and those in which the trump was called (the base of prolaz and pad)
  dijeljenja: number;
  zvani: number;
  // of the called dijeljenja; together 100 (a kontra štiglja is the caller's fall, O31)
  prolaz: number | null;
  pad: number | null;
  // of every dijeljenje: one with at least one such zvanje shown, by either side
  zvanja: ZvanjePercent[];
  // of every dijeljenje: a side took every trick; a kontra štiglja is one taken by the side that didn't call
  stiglja: number | null;
  kontra: number | null;
};

const pct1 = (a: number, b: number): number | null => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);

// the side that took every trick: it has game points, the other none
function stigljaTaker(h: StatHand): 1 | 2 | null {
  if (!h.stiglja) return null;
  return h.game[0] > 0 && h.game[1] === 0 ? 1 : h.game[1] > 0 && h.game[0] === 0 ? 2 : null;
}

export function globalPercents(matches: StatMatch[]): GlobalPercents {
  let hands = 0,
    called = 0,
    fell = 0,
    any = 0,
    stiglje = 0,
    kontra = 0;
  const byKind = new Map<ZvanjeType, number>(ZVANJA.map((z) => [z, 0]));
  for (const m of matches) {
    for (const h of m.hands) {
      hands++;
      const shown = new Set([...h.zvanja[0], ...h.zvanja[1]]);
      if (shown.size > 0) any++;
      for (const z of Array.from(shown)) byKind.set(z, (byKind.get(z) ?? 0) + 1);
      if (h.caller != null) {
        called++;
        if (callerFell(h)) fell++;
      }
      const taker = stigljaTaker(h);
      if (h.stiglja) stiglje++;
      if (taker != null && h.caller != null && taker !== h.caller) kontra++;
    }
  }
  const pad = pct1(fell, called);
  return {
    dijeljenja: hands,
    zvani: called,
    // from the fall, so the two always make 100
    prolaz: pad == null ? null : Math.round((100 - pad) * 10) / 10,
    pad,
    zvanja: [{key: "sva", value: pct1(any, hands)}, ...ZVANJA.map((z) => ({key: z, value: pct1(byKind.get(z) ?? 0, hands)}))],
    stiglja: pct1(stiglje, hands),
    kontra: pct1(kontra, hands),
  };
}
