-- Playoff and Playoff s repasažom (FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §2, DECISIONS 179). Only new columns and checks
-- that every row of today meets, so it can go to production at any time but a tournament's day.
-- - Tournament.rounds (Broj kola) is 0 for a Playoff: it has no Swiss, so Kolo 1 is the bracket's first round
-- - Tournament.playoff_size of a Playoff is empty until Kolo 1 is drawn, then the bracket: a power of 2 from 4 up
-- - Tournament.playoff_best_of of a Playoff holds the form's 5 rows (Ranije runde, 1/8, 1/4, 1/2, Finale);
--   third_place_best_of empty: no match for 3rd place (always empty with a repasaž)
-- - Tournament.repechage_until: Repasaž do, the last round of the main bracket whose losers may buy a repasaž, counted
--   from the final (0 Finale, 1 1/2, 2 1/4, 3 1/8); extra_life: Ekstra život, only with Repasaž do finala;
--   repechage_best_of: the games of the Kolos of Repasaž alone, Finale repasaža and Veliko finale, and of Revanš with
--   Ekstra život
-- - Round.repechage: a table of the Repasaž bracket, a playoff table

-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN "repechage_until" INTEGER,
ADD COLUMN "extra_life" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "repechage_best_of" INTEGER[] DEFAULT ARRAY[]::INTEGER[];

-- Broj kola: 0 for a Playoff, 1-20 for the rest
ALTER TABLE "Tournament" DROP CONSTRAINT "Tournament_rounds_check";
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_rounds_check" CHECK (
  ("format" = 'PLAYOFF' AND "rounds" = 0) OR ("format" <> 'PLAYOFF' AND "rounds" BETWEEN 1 AND 20)
);

-- Playoff: the bracket drawn or not yet, the games of the form's 5 rows, no match for 3rd place with a repasaž
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_playoff_check" CHECK (
  "format" <> 'PLAYOFF' OR (
    ("playoff_size" IS NULL OR ("playoff_size" >= 4 AND ("playoff_size" & ("playoff_size" - 1)) = 0))
    AND "playoff_best_of" IS NOT NULL AND cardinality("playoff_best_of") = 5
    AND (NOT "repechage" OR "third_place_best_of" IS NULL)
  )
);

-- Repasaž with Švicarac + playoff or a Playoff, its price 0-999 € and 0 without one
ALTER TABLE "Tournament" DROP CONSTRAINT "Tournament_repechage_check";
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_repechage_check" CHECK (
  "repechage_fee" BETWEEN 0 AND 999 AND ("repechage" OR "repechage_fee" = 0) AND (NOT "repechage" OR "format" IN ('SWISS_PLAYOFF', 'PLAYOFF'))
);

-- Repasaž do exactly with a Playoff's repasaž, Ekstra život only with Repasaž do finala, and the games of the
-- repasaž's own Kolos with them: 3, or 4 with Revanš
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_repechage_until_check" CHECK (
  ("format" = 'PLAYOFF' AND "repechage") = ("repechage_until" IS NOT NULL)
  AND ("repechage_until" IS NULL OR "repechage_until" BETWEEN 0 AND 3)
  AND (NOT "extra_life" OR coalesce("repechage_until", -1) = 0)
  AND coalesce(cardinality("repechage_best_of"), 0) = CASE WHEN "repechage_until" IS NULL THEN 0 WHEN "extra_life" THEN 4 ELSE 3 END
  AND ("repechage_best_of" IS NULL OR "repechage_best_of" <@ ARRAY[1, 3, 5, 7, 9])
);

-- AlterTable
ALTER TABLE "Round" ADD COLUMN "repechage" BOOLEAN NOT NULL DEFAULT false;

-- a table of the Repasaž bracket is a playoff table
ALTER TABLE "Round" ADD CONSTRAINT "Round_repechage_check" CHECK (NOT "repechage" OR "majority");
