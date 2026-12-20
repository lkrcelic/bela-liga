// How far back in the browser's history the board is from a step of entering a hand on the admin's phone scorepad
// (TablePhone). The board pushes Korak 1 and each Dalje pushes the next step, so Korak N is always N entries past the
// board, however the admin got there: the phone's Back and Dalje again replaces the step it left instead of adding one,
// so a counter of the Dalje taps went one entry too far for every Back (issue 154). fromBoard: the steps were opened from
// the board in this tab; otherwise (a reload or a link straight into a step) the board isn't known to be behind them,
// and 0 tells the caller to replace the address instead.
export function stepsBackToBoard(korak: string | null, fromBoard: boolean): number {
  if (!fromBoard) return 0;
  return korak === "1" || korak === "2" || korak === "3" ? Number(korak) : 0;
}
