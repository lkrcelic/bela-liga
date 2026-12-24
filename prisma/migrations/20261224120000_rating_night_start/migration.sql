-- Every player's rating as it was when the current league night began, so that only that night is ever rated again.
-- Filled by the app when the night's first rated round closes. Additive.
CREATE TABLE "RatingNightStart" (
    "player_id" INTEGER NOT NULL,
    "night" DATE NOT NULL,
    "rating" INTEGER NOT NULL,
    "rating_deviation" DOUBLE PRECISION NOT NULL,
    "volatility" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "RatingNightStart_pkey" PRIMARY KEY ("player_id")
);
