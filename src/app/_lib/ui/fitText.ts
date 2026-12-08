// How a team's name fits its box (FitText; the user, 8.12.: "three steps for the team name: 1. normal, 2. a bit smaller
// font, 3. tiny font for two rows"): the first step it fits in, else the last one, whose second line then ends in "…".
// fits(scale, lines) says whether the name fits in that many lines at that share of the box's font size.
export type Fit = {scale: number; lines: 1 | 2};

export const NAME_STEPS: readonly Fit[] = [
  {scale: 1, lines: 1},
  {scale: 0.85, lines: 1},
  {scale: 0.72, lines: 2},
];

export function fitLines(fits: (scale: number, lines: 1 | 2) => boolean, steps: readonly Fit[] = NAME_STEPS): Fit {
  return steps.find((s) => fits(s.scale, s.lines)) ?? steps[steps.length - 1];
}
