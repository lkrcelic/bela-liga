// The drawn bracket (FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §6, canvas Format turnira PO3, PO4–PO4c; DECISIONS 182): where
// every match of the playoff sits and the lines between them, the TV's three zoom levels, and the phone's pan and
// pinch. Framework free so it can be unit tested; the screens only draw what it says (_ui/tournaments/BracketBoard.tsx).

// ---------- the layout ----------

// A match's box: its round (0 the first) and place in it, its top-left corner and size, in the board's own pixels.
// third: the match for 3rd place, under the final
export type LayoutBox = {round: number; index: number; x: number; y: number; w: number; h: number; third?: boolean};

export type BracketLayout = {
  boxes: LayoutBox[];
  // each feeder's line to the match it goes to: from its right side across the gap to the next match's left side
  lines: {from: {round: number; index: number}; d: string}[];
  // each round's column: its left edge (the header sits over it)
  columns: number[];
  width: number;
  height: number;
};

export type LayoutSizes = {boxW: number; boxH: number; gapX: number; gapY: number; headH: number};

// The bracket's rounds left to right (counts: the matches of each, halving), a round's matches each level with the
// two it comes from; the first round shown evenly spaced. third: the last round has the match for 3rd place, drawn
// under the final with room for its title.
export function bracketLayout(counts: number[], third: boolean, s: LayoutSizes): BracketLayout {
  const boxes: LayoutBox[] = [];
  const lines: BracketLayout["lines"] = [];
  const columns = counts.map((_, r) => r * (s.boxW + s.gapX));
  const centers: number[][] = [];
  counts.forEach((n, r) => {
    const prev = centers[r - 1];
    const mine = Array.from({length: n}, (_, i) =>
      r === 0 || !prev || prev.length !== 2 * n ? s.headH + i * (s.boxH + s.gapY) + s.boxH / 2 : (prev[2 * i] + prev[2 * i + 1]) / 2
    );
    centers.push(mine);
    mine.forEach((cy, i) => boxes.push({round: r, index: i, x: columns[r], y: cy - s.boxH / 2, w: s.boxW, h: s.boxH}));
    if (prev && prev.length === 2 * n) {
      const x1 = columns[r - 1] + s.boxW;
      const xm = x1 + s.gapX / 2;
      const x2 = columns[r];
      prev.forEach((py, j) => lines.push({from: {round: r - 1, index: j}, d: `M ${x1} ${py} H ${xm} V ${mine[Math.floor(j / 2)]} H ${x2}`}));
    }
  });
  const last = counts.length - 1;
  let height = Math.max(0, ...boxes.map((b) => b.y + b.h));
  if (third && last >= 0) {
    const final = boxes.find((b) => b.round === last && b.index === 0)!;
    // right under the final, its title between them
    const y = final.y + final.h + s.gapY * 2 + s.headH;
    boxes.push({round: last, index: 1, x: columns[last], y, w: s.boxW, h: s.boxH, third: true});
    height = Math.max(height, y + s.boxH);
  }
  return {boxes, lines, columns, width: counts.length ? columns[last] + s.boxW : 0, height};
}

// Playoff s repasažom's board (canvas Format turnira PR3; DECISIONS 194): its columns are the Kolos. The main bracket on
// top (bracketLayout, its rounds the first columns), each round of Repasaž below in its Kolo's column, its matches
// stacked and centred on the tallest round of Repasaž, under a band for the rounds' titles; Veliko finale and Revanš in
// their columns to the right, level with the middle of the main final and Finale repasaža, each with a line from both.
// main: the main rounds' matches; repasaz and grand: each round's column and matches. A box's round is its index in
// its own list.
export type RepechageLayout = BracketLayout & {
  repasaz: LayoutBox[];
  repasazHeads: {round: number; x: number; y: number}[];
  grand: LayoutBox[];
  grandHeads: {round: number; x: number; y: number}[];
  // the top of Repasaž's band (its title and its rounds' titles)
  repasazTop: number;
};

export function repechageLayout(main: number[], repasaz: {column: number; count: number}[], grand: {column: number; count: number}[], s: LayoutSizes): RepechageLayout {
  const base = bracketLayout(main, false, s);
  const step = s.boxW + s.gapX;
  const x = (column: number) => column * step;
  const repasazTop = main.length > 0 ? base.height + s.gapY * 3 : 0;
  const most = Math.max(0, ...repasaz.map((r) => r.count));
  const bodyTop = repasazTop + s.headH;
  const lb: LayoutBox[] = [];
  const repasazHeads = repasaz.map((r, ri) => {
    const offset = ((most - r.count) * (s.boxH + s.gapY)) / 2;
    for (let i = 0; i < r.count; i++) lb.push({round: ri, index: i, x: x(r.column), y: bodyTop + offset + i * (s.boxH + s.gapY), w: s.boxW, h: s.boxH});
    return {round: ri, x: x(r.column), y: repasazTop};
  });
  const lbBottom = repasaz.length > 0 ? bodyTop + most * (s.boxH + s.gapY) - s.gapY : 0;
  const mainFinal = base.boxes.find((b) => b.round === main.length - 1);
  const lbFinal = lb.filter((b) => b.round === repasaz.length - 1).sort((a, b) => a.index - b.index)[0];
  const middle = mainFinal && lbFinal ? (mainFinal.y + lbFinal.y + s.boxH) / 2 : Math.max(base.height, lbBottom, s.headH + s.boxH) / 2;
  const grandBoxes: LayoutBox[] = [];
  const grandHeads = grand.map((g, gi) => {
    const top = Math.max(s.headH, middle - s.boxH / 2);
    for (let i = 0; i < g.count; i++) grandBoxes.push({round: gi, index: i, x: x(g.column), y: top + i * (s.boxH + s.gapY), w: s.boxW, h: s.boxH});
    return {round: gi, x: x(g.column), y: top - s.headH};
  });
  const lines = [...base.lines];
  const first = grandBoxes.find((b) => b.round === 0);
  if (first) {
    const cy = first.y + first.h / 2;
    for (const f of [mainFinal, lbFinal]) {
      if (!f || f.x >= first.x) continue;
      const x1 = f.x + f.w;
      const xm = first.x - s.gapX / 2;
      lines.push({from: {round: -1, index: f === mainFinal ? 0 : 1}, d: `M ${x1} ${f.y + f.h / 2} H ${xm} V ${cy} H ${first.x}`});
    }
  }
  const all = [...base.boxes, ...lb, ...grandBoxes];
  const width = Math.max(0, ...all.map((b) => b.x + b.w));
  const height = Math.max(base.height, lbBottom, ...grandBoxes.map((b) => b.y + b.h));
  return {boxes: base.boxes, lines, columns: base.columns, width, height, repasaz: lb, repasazHeads, grand: grandBoxes, grandHeads, repasazTop};
}

// ---------- the TV's zoom (PO4, PO4b, PO4c) ----------

// 0: the whole bracket; 1: the round being played with one round on each side; 2: that round alone, in two columns
export const ZOOM_LEVELS = [0, 1, 2] as const;
export type ZoomLevel = (typeof ZOOM_LEVELS)[number];

// The round the zoom follows: the one being played, else the latest out, else the first
export function activeRound(rounds: {state: "played" | "live" | "waiting"}[]): number {
  const live = rounds.findIndex((r) => r.state === "live");
  if (live >= 0) return live;
  const out = rounds.map((r) => r.state !== "waiting").lastIndexOf(true);
  return Math.max(0, out);
}

// The rounds a level shows: all; three around the active one (at the start the first three, at the end the last
// three); the active one
export function zoomRounds(count: number, active: number, level: ZoomLevel): number[] {
  const all = Array.from({length: count}, (_, i) => i);
  if (level === 0 || count === 0) return all;
  if (level === 2) return [Math.min(Math.max(active, 0), count - 1)];
  const from = Math.max(0, Math.min(active - 1, count - 3));
  return all.slice(from, from + 3);
}

// The zoom's label between − and +: "Cijeli kostur", "1/16 – 1/4 finala", "1/4 finala – Finale", "1/16 finala"
export function zoomLabel(names: string[], shown: number[], level: ZoomLevel): string {
  if (level === 0) return "Cijeli kostur";
  const first = names[shown[0]] ?? "";
  const last = names[shown[shown.length - 1]] ?? "";
  if (shown.length === 1) return first;
  const short = first.endsWith(" finala") && last.endsWith(" finala") ? first.replace(" finala", "") : first;
  return `${short} – ${last}`;
}

// A round alone (level 2): its matches in two columns, top to bottom as in the bracket, the first column the longer
export function splitColumns(count: number): [number[], number[]] {
  const half = Math.ceil(count / 2);
  const all = Array.from({length: count}, (_, i) => i);
  return [all.slice(0, half), all.slice(half)];
}

// The next round's table a match's winner goes to: the winners of tables 2i−1 and 2i meet at table i (the circle beside
// a match when a round is shown alone)
export const nextSlot = (slot: number) => Math.ceil(slot / 2);

// The scale that fits the board in the view (never above max)
export function fitScale(board: {width: number; height: number}, view: {width: number; height: number}, max = 1): number {
  if (board.width <= 0 || board.height <= 0) return 1;
  return Math.min(max, view.width / board.width, view.height / board.height);
}

// ---------- the phone's pan and pinch (PO3) ----------

// What the view shows: the board moved by (x, y) and scaled by k (a board point p is drawn at p·k + (x, y))
export type View = {x: number; y: number; k: number};
export type Size = {width: number; height: number};

// small enough for the whole board of a Playoff s repasažom (16 teams, Repasaž do finala, Ekstra život: 9 Kolos side by
// side) to fit a phone's width (DECISIONS 194)
export const ZOOM_MIN = 0.12;
export const ZOOM_MAX = 2.5;

// Keeps the board on the view, as a map: it moves until its edge reaches the middle of the view, so any of its points
// can be brought to the middle (Moja ekipa) and it can't be lost off the screen
export function clampView(v: View, board: Size, view: Size): View {
  const axis = (pos: number, size: number, room: number) => Math.min(room / 2, Math.max(room / 2 - size * v.k, pos));
  return {k: v.k, x: axis(v.x, board.width, view.width), y: axis(v.y, board.height, view.height)};
}

// Zooms by factor around a point of the view (a pinch's middle, a + tap's centre), that point staying where it is;
// the scale kept within ZOOM_MIN and ZOOM_MAX
export function zoomAt(v: View, factor: number, at: {x: number; y: number}, board: Size, view: Size): View {
  const k = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v.k * factor));
  const f = k / v.k;
  return clampView({k, x: at.x - (at.x - v.x) * f, y: at.y - (at.y - v.y) * f}, board, view);
}

// Moves the view by a finger's drag
export const panBy = (v: View, dx: number, dy: number, board: Size, view: Size): View => clampView({...v, x: v.x + dx, y: v.y + dy}, board, view);

// Two fingers moved (one or both): the board zooms by how much further apart they are, around where their middle was,
// then moves with their middle. before and after: the two fingers' places in the view
type Point = {x: number; y: number};
export function pinchView(v: View, before: [Point, Point], after: [Point, Point], board: Size, view: Size): View {
  const dist = (p: [Point, Point]) => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
  const middle = (p: [Point, Point]) => ({x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2});
  const [d0, d1] = [dist(before), dist(after)];
  const [m0, m1] = [middle(before), middle(after)];
  const zoomed = d0 > 0 ? zoomAt(v, d1 / d0, m0, board, view) : v;
  return panBy(zoomed, m1.x - m0.x, m1.y - m0.y, board, view);
}

// The mouse wheel: down (deltaY > 0) zooms out, up zooms in, around the mouse; a notch (100) is about a quarter of +
export const WHEEL_RATE = 0.0015;
export const wheelView = (v: View, deltaY: number, at: Point, board: Size, view: Size): View => zoomAt(v, Math.exp(-deltaY * WHEEL_RATE), at, board, view);

// The whole board in the middle of the view (fit_screen), with a margin
export function fitView(board: Size, view: Size, margin = 16): View {
  const k = Math.min(1, Math.max(ZOOM_MIN, Math.min((view.width - 2 * margin) / board.width, (view.height - 2 * margin) / board.height)));
  return clampView({k, x: (view.width - board.width * k) / 2, y: (view.height - board.height * k) / 2}, board, view);
}

// A box in the middle of the view at scale k (Moja ekipa)
export function centerOn(box: {x: number; y: number; w: number; h: number}, k: number, board: Size, view: Size): View {
  return clampView({k, x: view.width / 2 - (box.x + box.w / 2) * k, y: view.height / 2 - (box.y + box.h / 2) * k}, board, view);
}

// The part of the board the view shows, in the board's pixels (the frame on the small whole bracket, top right)
export function viewRect(v: View, view: Size): {x: number; y: number; width: number; height: number} {
  return {x: -v.x / v.k, y: -v.y / v.k, width: view.width / v.k, height: view.height / v.k};
}
