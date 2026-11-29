"use client";

import {MyLeagueArrival} from "@/app/_interfaces/leagueArrival";
import {banDay} from "@/app/_lib/bans";
import {useEffect, useState} from "react";

// Potvrda dolaska in the league (DECISIONS #73) on Početna's blue card (BlueCard.tsx, DECISIONS 117): the clock the
// card's window follows, and what a banned team reads. The boxes themselves are the blue card's, the same for a league
// and a tournament (Claude Design 01 A).

// The ban that keeps the team from playing: its own, the player's, or a teammate's
export function banLine(ban: NonNullable<MyLeagueArrival["ban"]>): string {
  const until = ban.until ? ` do ${banDay(ban.until)}` : "";
  const who = ban.me ? `Imaš zabranu${until}.` : ban.player ? `${ban.player} ima zabranu${until}.` : `Ekipa ima zabranu${until}.`;
  return `${who} ${ban.until ? "Do tada ekipa ne igra u ligi." : "Ekipa ne igra u ligi."} Za pitanja se javite organizatoru.`;
}

// The time now, again every 20 s, so the window opens and the night starts on screen by themselves
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 20_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}
