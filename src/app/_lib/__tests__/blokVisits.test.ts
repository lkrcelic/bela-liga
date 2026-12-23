import assert from "node:assert/strict";
import {test} from "node:test";
import {blokVisitUrl, onlyBlokVisits} from "@/app/_lib/blok/visits";

// Which page visits go to Vercel Web Analytics: Bela blok's only, without ids

const at = (path: string) => `https://liga.example${path}`;

test("Blok's own pages are counted", () => {
  for (const path of ["/blok", "/blok/nova", "/blok/mi-vi", "/blok/mi-vi/igra", "/blok/ekipe", "/blok/povijest"]) {
    assert.equal(blokVisitUrl(at(path)), at(path));
  }
});

test("no other page is counted, also one whose address only looks like Blok's", () => {
  for (const path of ["/", "/league/3/standings", "/turniri/7", "/blokada", "/zajednica/blok", "/login?next=/blok"]) {
    assert.equal(blokVisitUrl(at(path)), null);
  }
});

test("the id of a partija, a serija or a shared result and the query stay on the phone", () => {
  assert.equal(blokVisitUrl(at("/blok/r/aB3_x-9")), at("/blok/r"));
  assert.equal(blokVisitUrl(at("/blok/u/aB3_x-9")), at("/blok/u"));
  assert.equal(blokVisitUrl(at("/blok/serija/12")), at("/blok/serija"));
  assert.equal(blokVisitUrl(at("/blok/partija/74/igra")), at("/blok/partija/igra"));
  assert.equal(blokVisitUrl(at("/blok/nova?team=5#x")), at("/blok/nova"));
});

test("the event keeps its type, and another page's event is dropped", () => {
  assert.deepEqual(onlyBlokVisits({type: "pageview", url: at("/blok/r/abc")}), {type: "pageview", url: at("/blok/r")});
  assert.equal(onlyBlokVisits({type: "pageview", url: at("/profile")}), null);
});
