import assert from "node:assert/strict";
import {test} from "node:test";
import {stepsBackToBoard} from "@/app/_lib/ui/entrySteps";

// Upiši igru on the admin's phone scorepad: Spremi goes back exactly to the board in the browser's history (#154)

test("Korak N opened from the board is N history entries past it", () => {
  assert.equal(stepsBackToBoard("1", true), 1);
  assert.equal(stepsBackToBoard("2", true), 2);
  assert.equal(stepsBackToBoard("3", true), 3);
});

test("steps not opened from the board in this tab (a reload or a link) replace the address instead", () => {
  assert.equal(stepsBackToBoard("3", false), 0);
  assert.equal(stepsBackToBoard("1", false), 0);
});

test("no step or an unknown one is never a jump back", () => {
  assert.equal(stepsBackToBoard(null, true), 0);
  assert.equal(stepsBackToBoard("4", true), 0);
  assert.equal(stepsBackToBoard("", true), 0);
});
