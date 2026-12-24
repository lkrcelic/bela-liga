# Decisions log

Decisions made while implementing the Scorepad redesign without anyone to ask. Format: decision · alternatives · reason.

1. **Work on branch `feat/new-screens`, not `master`.**
   Alternatives: commit straight to master (the repo's usual habit). Reason: the brief asked for a feature branch and
   to never touch main; nothing is pushed or merged.

2. **Keep MUI + `sx` for all new UI, with the design's values as tokens in `src/app/_styles/tokens.ts`.**
   Alternatives: Tailwind (installed, unused), CSS modules. Reason: every existing screen uses MUI and its theme
   already holds the design's navy, cream and team colors. One styling system is easier to maintain.

3. **Fonts load from Google Fonts via `<link>` in the root layout (Bricolage Grotesque, Instrument Sans).**
   Alternatives: `next/font/google` (downloads at build time, which fails in offline/sandboxed builds), self-hosting.
   Reason: matches what the design file uses, works at runtime, no new dependency.

4. **Icons: `@mui/icons-material` "Rounded" variants instead of the Material Symbols Rounded web font.**
   Alternatives: load the Material Symbols font (~300 KB, flashes ligature text while loading). Reason: same glyph
   family, already installed, tree-shaken, no text flash.

5. **Desktop layout starts at 1024 px (`useIsDesktop`).** Below that the phone layout is used, centred at max 560 px.
   Alternatives: MUI `md` (900) or `lg` (1200). Reason: the desktop game screen needs a 460 px entry panel next to the
   scoreboard; 1024 is the smallest width where both fit. Tablets in portrait get the phone layout, which is what the
   app is built for (one-handed use at the table).

6. **Desktop navigation is an overlay drawer opened from a menu button**, as in the design (the sidebar is never
   docked). Phone keeps Home as the hub with back / "Početni zaslon" buttons, as in the design.

7. **Route transitions use the View Transitions API, without a new dependency** (`src/app/_lib/viewTransitions.tsx`).
   Alternatives: the `next-view-transitions` package the design notes suggest, or framer-motion. Reason: the brief
   asked not to add dependencies unless necessary, and the needed part is small. Navigations go through
   `useTransitionRouter` / `TransitionLink`; the update promise resolves when `<RouteTransitions />` in the root layout
   sees the new pathname committed (with a 1.5 s safety timeout). forward slides in from the right, back reverses,
   morph grows the Start Game card into the scoreboard (`view-transition-name: table`) while the rest crossfades;
   the wizard's team header (`team-header`) stays put. Browsers without the API, the browser back button and reduced
   motion fall back to the CSS step animations (or none). Other motion (count-up, row-in, badges, trump fill) stays
   CSS keyframes + a small rAF hook. Date and league changes navigate without a transition.

8. ~~**Home shows the "Sljedeći stol" card for anyone who has an open round, and Admin Controls for admins.**
   The design shows them as alternatives (player vs admin), but admins also play; showing both when both apply loses
   nothing. The card only appears when `/api/rounds/open` returns a round.~~ — replaced by One Home, no admin editing
   on mobile (36).

9. **`GET /api/leagues` is public** (follow-up request): every player sees every league in the pickers, and logged-out
   visitors can open the season table (`/league/<id>/standings`) of any league. Daily standings and round dates need a
   login.

10. **Daily standings "finished day" (podium + rest) is shown for any date other than today (Zagreb time).** Today is
    shown as the live list with pulsing ranks for teams that have a running round. Reason: mirrors the design's
    logic (`done = not the latest date`) with real data.

11. **Manage League and Create League have a backend** (follow-up request). Migration
    `20261004120000_league_admin` adds `League.season / start_date / play_day / rounds_per_night / created_at` and
    `LeagueTeam.active`. Admin endpoints: `POST /api/leagues`, `GET|POST /api/leagues/:id/teams`,
    `PATCH /api/leagues/:id/teams/:teamId`. The old `/api/leagueTeams/:id` route and the local mock store were removed.
    Create Round starts with the league's rounds per night and leaves inactive teams out (the client still sends the
    explicit team list, as before).

12. ~~Teams on desktop is one screen with Create Team and Add Teammate side by side~~ — replaced by Manage Teams (23).

13. **Root layout no longer imposes the old `top / body / actions` grid.** Every page is rebuilt on the new `Screen`
    primitive, so the grid areas are unused. The old `_ui/StandingsTable`, `DoubleActionButton` and
    `SingleActionButton` are replaced by the new primitives.

14. ~~**Labels follow the design's mixed Croatian/English copy** (e.g. "Start Game", "Daily Standings", "Prijava",
    "Upiši igru") instead of translating everything. Reason: the design is the source of truth and the current app
    already mixes both.~~ — replaced by Croatian everywhere (34, 35).

15. ~~**Text contrast:** the design's `#8A8F9C` (≈3.3:1 on white) is used only for placeholders and decorative counts;
    meaningful small text (hand numbers, inactive team names) uses `#686D7D` (5.2:1 on white, 4.6:1 on the paper
    background). Every other text/background pair in the palette was checked and passes 4.5:1.~~ — replaced by One
    colour palette (33).

16. **Pinch-zoom is allowed again** (`maximum-scale=1, user-scalable=no` removed from the viewport meta, WCAG 1.4.4).
    Buttons get `touch-action: manipulation`, so fast taps on the keypad still don't trigger double-tap zoom.

17. **Pages render only after mount** (root layout gate). Layout depends on the viewport width (`useIsDesktop`), which
    the server cannot know; server-rendering the phone layout caused hydration errors and a flash of the wrong layout
    on desktop. Every page already fetches its data on the client, so nothing useful was server-rendered before.

18. **Team boxes in the hand wizard say which team they are for** ("Zvanja · Dalmatinci"), not just "Zvanja".
    The design tells the two boxes apart by color only (green / red), which fails WCAG 1.4.1 for color-blind players.

19. **The components the redesign replaced were removed** (follow-up request), together with the unused
    `createRound/ui` dropdown and table.

20. **Player search matches first and last names too**; every word of the query must match one of username, first or
    last name, results sorted by username and capped at 20.

21. **Logins last 30 days and slide**: renewed on every app load instead of ending after 4 hours (docs/arhiva/BACKEND_REVIEW.md, A).
    Session checks stay optimistic in the middleware and authoritative in the API routes (I).

22. **A Google login joins the password account with the same email (any case)**, and Google players are asked for
    their birth date once (docs/arhiva/BACKEND_REVIEW.md, G).

23. **Manage Teams replaces Teams** (`/teams`, design "Manage Teams · edit + new team"). The design is desktop only; on the
    phone the same screen shows the team list first and opens one team at a time, and phone home has one "Manage Teams"
    row instead of "Create Team" and "Add Teammate". `/teams/new` opens a new team, `/teams/add-teammate` the list.
    - An existing team's teammates are added and removed at once (as in the design); its name is saved with
      "Save name". A new team is created with its name and players in one step.
    - The first two players of a new team are its founders (the database keeps two founder columns); a team can start
      without players. Removing a founder keeps the founder columns as history and only takes them out of the team.
    - A new team still joins the current league, as before, so it can be picked for rounds; other leagues are added
      in Manage League. The card lists the team's leagues with Active / Inactive.
    - Team names are unique ignoring case. The bye placeholder team is hidden and can't be edited.

24. **Admins edit a night's tables and results on the desktop Daily screen** (design "Daily · Round 3 · uređivanje
    stolova", "scorepad (admin)", "ručni unos").
    - Any table can be re-paired or removed, also one where something was played (your decision): its matches and
      hands are deleted, with a warning in the dialog. A team picked from another table swaps places with the team
      it replaces. A table with the bye can keep the bye; the bye can't be seated anywhere new.
    - The scorepad edits every hand of the match in progress and of finished matches. "Ručni unos" stores only each
      team's points (no zvanja, not limited to 162; admins only); such a hand has no trump caller.
    - A finished match that an edit leaves without a team over 1001 counts for neither team (your decision); the
      round's wins and the standings follow.
    - The scorepad is desktop only, as designed; on a phone it says so.

25. **Ratings are replayed after a counted result changes** (your decision; since 231 only the current night's). Every player starts at 1500 and every
    closed round without a bye is applied again in date order, from the day ratings were introduced (7 Oct 2025),
    so a replay without edits gives the same ratings as the live updates. Today's rosters are used (the app keeps
    no roster history). A replay runs only when a round's outcome (win/draw/loss) changed; a change in points
    only updates the standings.

26. **Manage League has a Rounds view** (desktop): rounds per night with their state, and deleting one. The
    delete waits 8 s for Undo and is sent then, when another round is deleted, or when the page is left. Round
    numbers aren't renumbered after a delete; the next Create Round continues after the highest one.


27. **The app is installable, with no offline mode** (your decision). A web app manifest and the design's BL icon,
    no service worker. On a phone, the login page and Home (in the browser only) show the design's install sheet
    ("Mobile · install prompt flow"): Chrome's install dialog when Chrome offers it, otherwise the menu steps
    (Chrome or Safari) with an arrow at the menu. The design's line that entered hands stay saved without signal is
    left out, since nothing works offline. iPhone can't report an install, so only Android shows the success screen.
    Samsung Internet doesn't get its own install: on a Galaxy it has Samsung's server build the app package, for an
    old Android, and Play Protect blocks it ("Nesigurna aplikacija blokirana"; Samsung's open issue
    SamsungInternet/support#123). Its sheet says so and opens the page in Chrome instead, with a copy-link fallback.
    The manifest and the missing service worker aren't the cause and stay as they are. Drop the detour once Samsung
    fixes its package.
    - **A dismissed sheet stays away for a week** (issue #18): "Nastavi u pregledniku" and a swipe away write the
      moment into `localStorage` (`bela.installDismissed`, `_lib/installSnooze.ts`), and Home doesn't offer the
      install again while it is recent. On a league night a player in the browser returns to Početna after every
      round, and the sheet used to cover "Započni igru" each time. The login page keeps offering it
      (`<InstallSheet ignoreSnooze />`), so there is still a way to install on purpose; storage that can't be read
      (private mode) counts as "not dismissed".

28. **League nights** (design "Burza igrača · spojeno", 11b "Datumi lige").
    - A league keeps its nights (`LeagueNight`). Create League fills them in from the start date, end date and play
      day, where single nights can be removed or added; Manage League · Dates adds and removes them afterwards.
    - The migration filled the nights of the existing leagues the same way, plus every date that already had a
      round. A round created on a date that isn't a night adds that night.
    - A night with rounds can't be removed (delete its rounds first, as the design says). A past night without
      rounds shows "Not played" / "Nije odigrano" instead of "Played", and can be removed.
    - Changing a league's start date, end date or play day in Details doesn't change its nights; Dates is the list.

29. **Burza igrača** (design "Burza igrača · spojeno", 11a).
    - The list and a single ad are public, with the phone number, as decided in the design; publishing and
      closing need a login. A Burza form opened without a login goes to the login page and back (`?next=`, only
      paths of this app).
    - A substitute ad is for the poster's own team (admins may post for any team), on one of the league's nights
      from today on; the form offers the next six. It closes by itself when its night has passed or is removed.
      A partner ad closes when its league's end date passes; "Dostupan sam" stays until it's switched off (your
      decision). The author or an admin closes any ad; a closed ad's page no longer shows the number.
    - Publishing the same ad again (a double tap, the form sent twice) updates the open one.
    - A phone number is required on an ad, at least 9 digits, stored as "+385 91 234 5678". An ad's number goes
      on the profile too (where it is optional) when the profile has none; one that would replace the profile's
      asks first, with a checkbox. The design's "Spremi broj na profil" pill started on and read as a button, so
      tapping it turned saving off.
    - The profile has no Burza section (your decision; the design had "Dostupan sam" and the phone number there):
      "Dostupan sam" is published and closed in Burza, and the profile's number is kept only from ads. An
      availability ad without a number of its own still uses the profile's.
    - "Rejting ekipe oko 1550" is the average rating of the team's players, in tens. A player's own rating shows
      once they have a rated round ("Još nema" before).
    - Team names aren't declined or given a verb: "Ekipa Slavonci traži zamjenu", "Taj dan igraš za ekipu
      Dalmatinci", since names like "Barcelona" or "Mujo i Haso" can't follow the design's "Slavonci trebaju
      zamjenu" / "za Dalmatince".
    - Početna's card counts the substitute ads ("1 ekipa traži igrača") except the ones the player wrote. Burza ·
      Zamjene's date filter counts the same way (#49): each team once however many nights it asks for, for "Svi
      datumi" and for the picked night (it used to count every ad, the player's own included). A teammate's ad counts
      for the rest of the team too, so they are asked to step in or find someone: the user's call on 23.11.2026,
      closing #63, which wanted the whole team left out.
    - Croatian addresses, as the links get shared: `/burza`, `/burza/12`, `/burza/novi/zamjena|partner|dostupan`,
      `/raspored`. The design's `front_hand` and `event_upcoming` icons aren't in `@mui/icons-material`; BackHand
      and Event stand in.

30. **Phone Home switches by state** (your decision): on a league night with the player's table open it shows Start
    Game / Continue Game as before; the rest of the week "Sljedeća večer" with the team's next night takes the place
    of the grey "Nema otvorene runde" card, which stays for players without a team or nights. Under it, the Burza
    card and the design's 2×2 tiles (Raspored, Dnevni poredak, Ukupni poredak, Rejting); the rating number is on
    Profil and Rejting.

31. **Burza and Raspored on the desktop** (your decision; the design shows them on the phone only): both are in the
    menu (Burza also when logged out). Burza shows the ads as a grid of cards with the tabs and the date arrows
    above, "Objavi" opens "Što objavljuješ?" as a popover, and an ad or a form is one column. Raspored puts the next
    night and the team next to the list.

32. **Smokers and smoking tables** (design "Pušači i pušački stolovi", 12a–12g; the copy and "Kasnije" are updated by #38).
    - A player is a smoker or not (Ne by default): "Pušiš li?" right after the birth date at sign-up, and Smoker
      under Details on the profile, saved when flipped. Players from before the question, and Google sign-ups after
      their birth date, are asked once in a sheet (~~"Kasnije" waits until the app is opened again~~ — now
      "Preskoči", which answers Ne, #38). Alternative: only the profile switch. Reason: no existing player would be a
      smoker until they found it.
    - Create Round (phone and desktop) has the design's Smoking tables card: the switch and a chip per table tonight
      (half the teams switched on). The league remembers the tables of its last round creation and the switch
      starts on with them; the first time it offers 1 and 2, as in the design.
    - The pairing is made as before; smoking tables only decide where a match sits. Round by round, the matches that
      need one most get the smoking tables in the order of their numbers, the other matches keep their order on the
      rest, the bye stays last. First come teams that haven't sat at a smoking table tonight, and of them the teams
      with the most missed nights (a night with a smoker at a round with smoking tables, but at no smoking table),
      which outweighs having more smokers, as asked. Then points: one per smoker at the table, ten for every team
      that hasn't sat at one tonight, and up to three for a team below its fair share this season (each round's
      smoking seats split by smokers, at most one a round per team), minus up to three above it.
      Alternative: the design's single score (smokers + share), with the missed nights but without "tonight first".
      Reason: in a simulated season (24 teams, 2 smoking tables, 4 rounds) it left three times as many missed nights
      (36 against 12), while teams with two smokers sat at a smoking table barely more often (0.32 of their rounds
      against 0.30). With "tonight first" teams with two smokers still sit there more often than teams with one
      (0.30 against 0.27; with 3 smoking tables 0.56 against 0.35), and the missed nights stay close between teams.
    - A table keeps whether it is a smoking table and each team's smokers when it was seated, so a later profile or
      roster change doesn't rewrite the season. Re-pairing a table in Daily keeps it a smoking table and counts the
      new teams' smokers; a table added there isn't a smoking table.
    - The design's "Smoking plan · tonight" (in the Desktop file, with nothing that opens it) opens from the card
      ("Smoking plan · rotation"), as a sheet on the phone: tonight's smoking tables round by round, and every
      smoking team's smokers, tonight's rounds as dots, Share (rounds at a smoking table / rounds played this season)
      and Missed (the nights without one).
    - The smoking mark is on Početna's Start Game card (12c), the round's tables on the phone (12d), the desktop round
      rows (on the table number), the new round's pairings and the re-pair dialog.

33. **One colour palette** (handoff §1; replaces #15). Every colour comes from `_styles/tokens.ts`: the handoff's
    palette, named alpha scales (`tint`) and shadows. No hex or rgba() values anywhere else (a test checks it).
    - faint is the design's `#8A8F9C` (3.2:1 on white), for idle icons, placeholders and decorative counts such as the
      tab counts (2.7:1 on the line-fill track of the Burza tabs, as in the design). Text that used the darker
      `#686D7D` (hand numbers, inactive team names, the Aktivna/Neaktivna and night labels, missed nights) is now
      muted `#5E6577` (5.8:1 on white, 5.2:1 on paper), so it stays readable.
      Alternative: keep a separate readable-text tone. Reason: the handoff removes every near-duplicate.
    - The design's darker red `#A63B3D` ("Treba zamjena", "Zatvori oglas", the "Taj dan igraš" line, a form error)
      is red `#BC4749`, and the success note's `#2B5233` is green (5.0:1 on its tint). Red text on the red tag tint is
      4.4:1 on a white card and 3.4:1 on the cream header of an ad. Alternative: a `redInk` token (5.5:1 on white).
      Reason: the handoff says to use only its tokens.
    - The error note keeps its red tint and red icon, but its text is ink (12:1); red text on the tint would be 4.0:1
      on paper, under AA on every screen that shows an error. Alternative: red text, or the `redInk` token.
    - The Start Game card keeps its lightened team dots `#6FA67A`/`#E07A7C` (token `teamOnNavy`), which the handoff
      table doesn't list but the design uses. Alternative: cream dots.
    - Merged near-duplicates: pressed keys, segmented tracks, rank circles and the "no round" card are line-fill;
      my table, a new row and the plan rows are cream-2; grab handles and the second Burza avatar are hairline. The
      phone podium rows use the medal tints (.26/.26/.24) and my team on the podium gets cream-2 with the bar.
      Backdrops: the white sheets (league picker, Pušiš li?, date of birth) .32; the paper sheets (Burza, smoking
      plan), the install guide and the Rejting sheet .42; dialogs .32; the nav drawer .28.
    - Google's button keeps Google's colours and the install guide the iOS and Android blues (tokens `brand`,
      `platform`).

34. **Croatian messages everywhere** (handoff §1). Every API and service message, every fetcher fallback and the
    validation messages are Croatian, and counts use one plural helper (`count(n, NOUN.ekipa)` in `_lib/ui/text.ts`,
    with the three forms of every noun the app counts: "još 1 ekipa / 2 ekipe / 5 ekipa", "1 igrač / 2 igrača").
    - An error note shows the server's sentence, or the screen's own sentence when the server sent none, never the
      HTTP status text ("Internal Server Error").
    - A request that never reaches the server (no signal at the bar) reads "Provjeri vezu i pokušaj ponovno." (the
      design's sentence for a failed load), never the browser's "Failed to fetch" / "Load failed".
    - An expired session reads "Prijava je istekla. Prijavi se ponovno." A round or match that doesn't exist (also
      a malformed id) is a 404 with "Runda ne postoji." / "Meč ne postoji.", not a 500; so is a malformed id of an ad,
      league, team, table or result (#49).
    - A rejected form (zod) answers `{error, issues}`: `error` is the schema's own Croatian message ("Ime lige je
      obavezno."), or the route's sentence ("Liga nije napravljena.") where zod would use its English one.
    - A league's numbered round is "kolo" ("To kolo ne postoji.", "Kolo nije obrisano."); the round a player plays
      at a table is "runda" ("Ne igraš u ovoj rundi.", "Ova runda je već završena."), like the designed "Nema otvorene
      runde" and "Tko igra ovu rundu?".
    - The live pill and label say "UŽIVO" instead of the design's "LIVE". Alternative: keep "LIVE" as in the
      mockups. Reason: the handoff asks for Croatian everywhere, and the Admin upute say "uživo".
    - "Učitaj još · još N ekipa / igrača" under paged lists, and "Pokušaj ponovno" on error notes, as designed.
    - The bye team's side reads "Slobodna runda" wherever it shows (#49: the round's tables and their search, Parovi,
      the admin's re-pairing and table scorepad); the team's row in the database keeps its internal name. The hand
      entry's developer check reads "Prvo odaberi tko je zvao." (#48).

35. **Croatian screen copy** (handoff §1; replaces #14). The desktop menu, Početna, Dnevni poredak, the admin
    scorepad, Započni igru, the pairings, Upravljanje ligom (Ekipe, Kola, Podaci, Bilješke) and Moj profil use the
    design's Croatian copy, and counts go through the plural helper ("7 stolova", "njezinih 12 odigranih kola"), also
    in what screen readers hear ("1 bod", "4 boda", "1521 bod rejtinga").
    - A numbered league round is "Kolo N" everywhere (tabs, titles, back pills, the pairings and the game chip). The
      round a team plays at one table stays "runda", as designed: "Tko igra ovu rundu?", "Stol 4 · Runda 4" and the
      scorepad's "Runda je završena." (it means that table's round, while other tables may still be playing).
      Alternative: "Kolo je završeno.", which would be wrong while the other tables play.
    - The team filters in Upravljanje ligom read "Sve / Aktivne / Neaktivne" (a set of teams); the row status stays
      "Aktivna / Neaktivna". The design shows "All" and the singular.
    - The confirm button for taking a team out of a league keeps the design's "Obriši ekipu"; the question ("Ukloniti
      X iz ove lige?") and the note ("Ekipa i igrači ostaju u aplikaciji.") say what it does.
    - The pairings page after "Kreiraj kolo" reads "Parovi · <liga>" over "Kolo N · dd.mm.", as in the design; the
      table count it showed before is now only in what screen readers hear ("Parovi, kolo 3, 7 stolova").
    - Moj profil on the desktop scrolls each column on its own (hero, Podaci, Moje ekipe), as the handoff asks
      ("desktop columns never clip"), and the Kola tab's right column scrolls too.

36. **One Home on the phone, and no admin editing on mobile** (handoff §2; replaces #8). Početna is the Burza home of
    the design: the top card (Započni igru / Nastavi igru with the table on a round night, Sljedeća večer the rest of
    the week, the grey "Nema otvorene runde" card for players without a team or nights, as in #30), the Burza igrača
    card and the four tiles. It has no admin rows and no logout.
    - Admins manage leagues, rounds, nights and teams on the desktop only. On a phone, Novo kolo (`/createRound`),
      Upravljanje ligom, Nova liga, Ekipe (`/teams`, `/teams/new`, `/teams/add-teammate`), a table's admin scorepad and
      the admin's lineup step before it show "Ovo se uređuje na računalu." with a Početni zaslon button. The phone
      versions of these screens are gone, with the league-name card and the smoking plan sheet that only they used, so
      the phone parts of #23 and #32 no longer apply. On the phone an admin plays and sees the league like any player.
    - "Phone" means a window narrower than the desktop layout (1024 px), so a narrowed browser window on a computer
      gets the same note; with a mouse it adds "Prozor preglednika je preuzak, raširi ga.". Crossing that width while
      editing opens the screen afresh: unsaved input is lost and a team removal waiting for Poništi goes through, as
      when leaving the page. Accepted, as it needs a deliberate resize; keeping the desktop screen alive would load
      admin data on phones.
    - Closing another player's Burza ad ("Zatvori oglas (admin)") stays on the phone: it is moderation of an ad, not
      editing the league, and should be quick wherever the admin is.
    - Logout on the phone is an "Odjava" text button at the bottom of Moj profil, under Početni zaslon; the design has
      none once Home lost "Log Out". Alternative: an icon in the Početna header. Reason: logging out is rare and
      belongs with the account, and the design keeps Početna's header to the brand and the profile button.
    - The Burza card always opens Burza on Zamjene, as the handoff says ("opens Burza filtered to substitutes"), also
      when nobody is asking; the tab then says "Nitko ne traži zamjenu." and Partneri and Dostupni are one tap away.
      Before, the card opened all ads when nobody was asking. With nobody asking the card now drops its second line
      ("Pogledaj partnere i dostupne igrače"), which promised what the Zamjene tab doesn't show; it keeps "Nitko ne
      traži zamjenu" and "Objavi oglas kad tebi zatreba igrač ili partner.".
    - While Početna asks whether the player has an open round, the top card is a neutral navy frame; before, it showed
      an active Započni igru for a moment on every visit, also on the days without a round.

37. **League nights in Croatian** (handoff §3, design 11b and "Raspored lige"). Upravljanje ligom · Datumi and Nova liga
    use the design's Croatian copy; the logic of #28 stays.
    - The Datumi summary reads "6 odigrano · još 10" (the design has English "6 played · 10 to go"): played nights
      have rounds, "još" counts the nights from today on. After the season it is only "6 odigrano", and a league
      without nights shows no summary above its empty state.
    - The participle after a count agrees with it: "1 odigrana", "2 odigrane", "6 odigrano" (also Raspored's
      "17 večeri · 2 odigrane"), and Nova liga's "1 odabrana", "2 odabrane", "0 odabrano". The design only shows the
      "odigrano"/"odabrano" form, which is right for 0 and 5+.
    - Nova liga refuses a name another league already has (any case), as Podaci does when renaming: "Druga liga već
      ima to ime." under Ime lige, before sending and from the server. "_" and "%" in a name are plain characters
      in that check (the team-name check too); before, the server read them as wildcards.
    - Below 1200 px Nova liga puts Sezona on a row of its own, so Početak and Kraj are wide enough for
      "01.09.2026."; from 1200 px the three share a row as designed.
    - Raspored's back button is the design's chevron ("Natrag", to Početna) instead of a house. Its list marks
      Odigrano, Sljedeća and Zadnja as designed, plus "Nije odigrano" for a past night without rounds (#28) and
      "Večeras" for the next night on the night itself (kept from before). Alternative: "Sljedeća" also on the night.
      Reason: on a league night "Sljedeća" reads as next week's.
    - Not in the design: after the season Raspored's card reads "Zadnja večer" with the last night's date and
      "Sezona je završila" (before: "Sljedeća večer —"). A league without nights shows no card and no count, only
      "Admin još nije upisao večeri lige." in the list.
    - Kept from before, not in the design: the league switcher shows only for a player in more than one league, and
      "Nađi zamjenu" sits under the list.
    - Burza igrača offers only the league's nights for a substitute (the form lists them, the server refuses any
      other date with "Liga te večeri ne igra."); unchanged.

38. **Smokers and smoking tables in Croatian** (handoff §4; updates #32). Novo kolo's Pušački stolovi card, the
    Pušački raspored and the rest of Novo kolo use the design's Croatian copy, and the counts agree with their number:
    "Stolovi 1, 2 · 7 pušača u 6 ekipa" ("1 pušač u 1 ekipi"), "2 pušačka stola × 3 kola · 6 ekipa s pušačima",
    "Kreiraj kolo · 14 ekipa", "2 ekipe ne igraju", "2 neaktivne · 0 isključenih". The design shows "2 ekipa ne igra",
    "2 neaktivnih" and English leftovers ("Create round · 14 teams", "Smokers", "Share", "Off").
    - The rule that gives out the smoking tables stays as #32 describes, as you asked then: teams that haven't sat at a
      smoking table tonight come first, then the teams with the most missed nights, and only then the points. "Kako se
      biraju stolovi" now says exactly that in three steps: the design's first sentence; then that matches with a team
      that hasn't sat at a smoking table tonight come first, and of those the ones where such a team has the most missed
      nights; then the points that decide between matches with the same priority: ten for every team that hasn't sat at
      a smoking table tonight (the design leaves these out, and they let two such teams beat one team with more
      smokers), one per smoker at the table, and up to three more for a team under its share this season (up to three
      fewer above it), followed by the design's table-order sentence. **Open for you:** the handoff's single score
      instead, without the first two tiers. It is simpler to explain, but when smoking tables are scarce, teams with
      one smoker go more nights without one (the simulation behind #32).
    - The rotation keeps the Propušteno column (nights with a smoker but no smoking table) after the design's Ekipa,
      Pušači, Večeras and Udio, because the rule uses it; the line under the heading explains both Udio and
      Propušteno. The Večeras column widens for a fifth round so its dots don't overlap Udio.
    - Layout changes from the design, so the extra column and a big league fit at 1024 px: Pušači, Udio and Propušteno
      are 56 px (design 64 and 84 px), and the Propušteno header breaks onto two lines ("Propu-šteno"); below 1200 px the
      Pušački raspored splits half and half (design 1.25 : 1), or the team names in the rotation are cut to about
      50 px. In Novo kolo the error and "Kreiraj kolo" stay in view under the left column and only Postavke, the
      smoking card and Bilješke scroll above them, because a 76-team league has five rows of table chips and the button
      fell below the fold at 1024 × 768. Alternative: the design's whole-column scroll with the button at its end.
    - "Označi sve" switches the active teams on the list on or off, as in the design: it shows on when all of them
      play, and an inactive team is added only with its own switch. Before, an inactive team kept it off and one click
      paired the teams that stopped coming.
    - While the Pušački raspored is open, Tab and screen readers can't reach the Novo kolo view under it; closing it
      puts the focus back on the button that opened it.
    - "Pušiš li?" is asked once, as the handoff says: "Preskoči", the backdrop or Escape save Ne (and that it was
      answered), and the Pušač switch on Moj profil changes it; the sheet's line already ends "Možeš promijeniti na
      profilu.". Before, "Kasnije" asked again every time the app was opened. If saving Ne fails, the sheet comes back
      the next time the app opens. Alternative: keep "Kasnije". Reason: "Kasnije" (later) promises another chance to
      answer, but the app never asks again, so a smoker who meant "later" would stay a non-smoker.
    - Copy the design doesn't have: the button that opens the plan "Pušački raspored · rotacija ›", "Uključi barem
      dvije ekipe da odabereš stolove.", "Večeras još nema kola · N ekipa s pušačima", "Večeras nema pušačkih stolova ·
      3 kola · N ekipa s pušačima" (tonight's rounds were made without them), "nijedna ekipa nema pušača" in place of
      "0 pušača u 0 ekipa" and "0 ekipa s pušačima", "Večerašnja kola još nisu napravljena.", "U ovom kolu nema
      pušačkih stolova.", "Nijedna ekipa u ovoj ligi još nema pušača.", the dot labels "Kolo N: pušački stol / običan
      stol / nije za stolom", the chip "Isključena" (design "Off"), and the repeat dialog "Neke ekipe bi se večeras
      srele dvaput" with "Proširi prozor" and "Kreiraj svejedno" (the Admin upute's words).

39. **Moji oglasi** (handoff §5, design 11c; adds to #29). Burza's header has "Moji oglasi" with the number of the
    player's open ads. It opens `/burza/moji`: Aktivni and Prošli tabs, a card per ad with its kind, Aktivan / Istekao /
    Zatvoren and when it closes, Pogledaj and Zatvori oglas on an open ad, Objavi ponovno on a past one, and Novi oglas
    at the bottom (the same "Što objavljuješ?").
    - The button shows only to a logged-in player, since Burza stays public and a visitor has no ads; with no open ads
      it shows without the number. On the desktop it sits next to Objavi. On a phone narrower than 340 px it is only
      the person icon and the number (its name stays for screen readers), so the "Burza" title keeps its room.
    - Objavi ponovno puts the same ad up again: it is reopened and counts as new ("upravo", first in Burza), so the card
      leaves Prošli and the tab switches to Aktivni, as in the design. Alternative: publish a copy and keep the old ad
      in Prošli. A substitute ad whose night has passed or was removed opens Trebam zamjenu filled in with its league,
      team, player, note and phone number, to pick a new night; the old ad then stays in Prošli, and the form's back
      (and the chevron on "Oglas je objavljen") returns to Aktivni, where the new ad is. An old availability ad without
      any phone number opens Dostupan sam the same way (Burza lists no ad without a number; the server refuses it with
      "Oglas nema broja mobitela. Upiši ga na Moj profil."; the profile has had a Mobitel row since #52). A partner ad whose league has ended can't go up
      again: instead of the button its card says "Liga je završila" (the server would answer "Ova liga je završila.").
      When the same ad is already open (an availability ad, a partner ad for the same league, a substitute ad for the
      same team, night and player), that one comes up first in Aktivni with "Već imaš ovakav oglas" instead of a copy;
      the tapped ad stays in Prošli. A new ad and one published again go through the same checks
      (`_lib/burzaStatus.ts`), each with its own words.
    - Only the author publishes an ad again, admins included (they can still close anyone's ad, #29). Zatvori oglas
      closes without asking, as in the design; the card moves to Prošli as "Zatvoren upravo", the keyboard moves on to
      the next ad (or the Prošli tab) and a screen reader hears "Oglas je zatvoren.". Each tab opens at its top, where
      a card that has just moved there is.
    - Copy the design doesn't have, written the #29 way: "Ekipa Dalmatinci traži zamjenu" and "Liga Utorak · uto
      13. 10. · umjesto: Ivan Perić" (design "Dalmatinci trebaju zamjenu", "umjesto Ivana Perića"); "Zatvara se sam
      kad liga završi, 15. 12." (a league without an end date: "Aktivan dok ga ne zatvoriš"), "Istekao kad je liga
      završila 15. 12.", "Istekao: večer je uklonjena iz rasporeda"; "Dodaj broj mobitela da se oglas vidi u Burzi."
      (a link to Dostupan sam) on an old availability ad without any number (Burza doesn't list it, so the header's
      count leaves it out while Aktivni counts it); the errors "Odaberi novu večer.", "Više nisi u toj ekipi.", "Ekipa
      više ne igra u toj ligi.", "Igrač kojeg mijenjaš više nije u ekipi." and "Možeš ponovno objaviti samo svoj
      oglas.". Prošli lists the latest 50.
    - The desktop page has no design: the phone's tabs above a grid of cards as in Burza, and Novi oglas in the header.
    - "Oglas je objavljen" gets the design's back chevron on the phone. "Gotovo" (to Burza, on the ad's tab) stays next
      to Podijeli, though the design has only Podijeli. A partner ad's line there is the design's "Ovako ga vide drugi.
      Zatvori ga kad nađeš partnera." (it used to add "a sam se zatvara kad liga završi", which isn't true of a league
      without an end date). The Dostupan sam form now says "Dok si dostupan, oglas stoji u Burzi. Zatvori ga u Mojim
      oglasima." (the profile lost its switch in #29).

40. **Deactivated and deleted players, and who sees whose personal data** (handoff §6 "Privacy" and "Račun"). A player
    now has `active` and `deleted_at` (migration `20261012130000_player_active`; a deleted player is always inactive).
    The admin controls that set them come with the player pages.
    - Another player's personal data goes only to that player and to admins: a regular user gets their first and last
      name and whether the account is active, and the server leaves out the username, email, phone, birth date, smoker
      flag and admin role. Usernames are hidden everywhere else too: team rosters send them only to admins and to the
      player themselves (rosters are in Croatian name order) and a round's teams not at all, Moj profil's team chips show the teammates' first names with both initials (the
      design shows usernames in 13e; the Player page's chips in 13c show first names), Rejting no longer sends them
      and its search looks at names only, and finding a player to add to a team is for admins only. Kept: Tko igra
      ovu rundu? still shows the usernames under the names to the players of that round, as in design 7c, while the
      round is open; a finished round's lineup is for admins only (a player gets 403 "Ova runda je već završena.",
      #49).
    - "Neaktivan" is shown to everyone, not only to admins: it isn't on the handoff's private list, and it explains why
      a teammate isn't offered any more.
    - A deactivated player can't log in. With a password, after the right password, the form says "Račun je
      deaktiviran. Javi se administratoru."; with Google they come back to Prijava with the same words. A login that
      is already open ends on the next thing they do: the first request that is refused sends them to Prijava, which
      says the same. Prijava shows such a message once (a reload or a new try clears it). They aren't offered when
      admins search for a player to add to a team, nor in Tko igra ovu rundu? (also not picked by default): when a
      lineup saved before the deactivation names them, the open round's screen puts an active teammate in their
      place, and saving a lineup with them says "<ime> ima deaktiviran račun. Odaberi drugog igrača."; a finished
      round keeps who played. Their results and rating stay, and they stay on Rejting.
    - A deleted player disappears from Rejting (the list, the total and every rank), from player search and the
      admin lists; their page and rating detail answer "Igrač ne postoji." (Rejting shows "Igrač ne postoji · Možda
      je obrisan ili je poveznica pogrešna." instead of the connection error). The rounds they played still count for
      everyone else's rating.
    - A deleted player's row is anonymised and can never log in again (no password, Google unlinked, email replaced).
      If that person signs in with Google again, a new empty account is made; the app keeps nothing of the old email
      to refuse it. Alternative: keep a hash of the old email and refuse it.
    - Copy the design doesn't have: "Prijava s Googleom nije uspjela. Pokušaj ponovno." when a Google login fails or
      is cancelled (before, NextAuth's own English page; a database error while checking the account reads the same,
      not "deaktiviran"), and "Igrač bez imena" for a player without a name on Rejting, Burza and Raspored (there is
      none today; the username was shown before, also to logged-out Burza visitors).

41. **What admins can do to a player, and ratings that stay put when a team's players change** (handoff §6 "Admin
    controls"; adds to #40). This is the server side of the desktop Igrači directory and "Uredi osobne podatke"; their
    screens come with the player pages.
    - Spremi changes the name, username, email, phone, birth date, Pušač and Admin in one go. A username or email
      that another player already has (ignoring case) is refused under that field: "To korisničko ime je zauzeto." or
      "Taj email se već koristi.". An admin can't take the admin role from themselves, and can't deactivate or delete
      themselves. The last active admin keeps the role.
    - Deaktiviraj račun logs the player out on every device (their sessions are deleted, as planned) and closes their
      ads that are still up; an ad that had already expired stays "Istekao" with its own date. Aktiviraj račun doesn't
      reopen the ads; the player can publish them again from Moji oglasi. Because the sessions are gone, a login that
      is open at that moment ends on the player's next request at a plain Prijava, without the "deaktiviran" message
      #40 describes for an open login; they see "Račun je deaktiviran. Javi se administratoru." when they try to log
      in again. Alternative: keep the sessions while the account is inactive (they are refused anyway) and delete them
      on Aktiviraj račun, so the open login ends with that message at once. A deactivated player can't be added to a
      team, old or new ("Igrač je deaktiviran."); adding one who is still in the team changes nothing.
    - Obriši igrača takes the player out of every team, deletes their ads (these hold a phone number and a note), logs
      them out and unlinks Google. The account becomes "Obrisani igrač": username obrisani_<id> and an email address
      that can't receive mail. A teammate's substitute ad that names them reads "umjesto: Obrisani igrač". Adding a
      deleted player to a team reads "Igrač ne postoji.".
    - **Ratings don't change when a team's players change.** All 1013 rounds rated so far are older than lineups. They
      are rated with each team's players as they are today, so adding or removing a player used to change other
      players' ratings at the next recalculation. On a copy of the data, deleting two players, taking one player out
      of a team and adding two would have changed 57 ratings, by up to 170 points. Now, before a team's players change
      (Dodaj, Ukloni, Obriši igrača), the team's current players are saved as the lineup of each of its finished rounds
      that has none. With that, the same changes and a few more left every player's rating and rating history exactly
      as before.
      - The lineup key now includes the team (migration `20261012140000_round_player_team_key`). One old round has a
        player on both teams' rosters and was rated for both sides; the new key keeps them on both sides.
      - Tko igra ovu rundu? still starts from the founders when a team's last lineup is such a saved roster (more
        than two players).
      - A finished table that an admin re-pairs in Dnevni poredak loses its saved lineup along with its result, so
        Tko igra ovu rundu? asks again when it is played (before, a lineup picked on Start Game stayed and the new
        game skipped that step).
    - A new team can start in no league (the directory's "Nova ekipa"). A request that names no league still joins
      the league being played now, as before.

42. **The numbers on the Team and Player pages** (handoff §6 "Data / API"; the pages themselves come next). Both pages
    need a login (Q7); a team or player that doesn't exist, a deleted player and the bye team answer "Ekipa ne
    postoji." / "Igrač ne postoji.".
    - A team's place and points in a league are its row in that league's Ukupni poredak (the same order, so teams
      level on points still get different places, as on the standings page). Before the team has finished a round
      in a league it has no place there ("–"). Najbolje mjesto is its best place over the leagues it has played in;
      on a tie the running league, then the newer one.
    - A league is "U tijeku" until its end date has passed. The older leagues have no end date: they count as ended
      ("Završeno") once their last night has passed, the same way Raspored says "Sezona je završila". A league with
      neither is still running. Running leagues are listed first, then the newest.
    - Zadnje večeri on a Team page are its last 4 nights, one line per night and league, with the rounds won, drawn
      and lost and the point difference exactly as Dnevni poredak counts them (a round against the bye team is a win).
      Draws are shown only when there are some: "2 pob · 1 ner · 1 por".
    - The players of a team are in rating order, with the rating, rounds and Privremeno from Rejting. Their usernames
      reach only admins and the player themself. A player who isn't on Rejting (never on a team, no rated round) has a
      page with their rating (1500 for a new player), Privremeno and no place. Rejting has no detail for them, so on
      their page the rating is not a link (no chevron) instead of opening "Igrač ne postoji". Moj profil keeps its
      existing fallback for the same case (the rating strip opens the Rejting list).
    - A team's avatar is the first letter of its name (Q14). On the Player page the teams are in name order, each
      team's leagues newest first ("Liga A · Liga B +1"), and the chips show every player of the team with their first
      name in the team's rating order, the order of the Team page's Igrači (frame 13c: Ivan 1712, Marko, Krešimir).
      Moj profil's chips stay in name order.

43. **Back and Home on the Team, Player and related pages** (handoff §6 "Pages stack: Back returns to the previous
    page, and the mobile top bar also has Home"). The phone top bar of these pages has Back, the page kind ("EKIPA",
    "IGRAČ") and Home; on the desktop a white pill above the page goes back and names the page it returns to
    ("‹ Puleni"), or says "Natrag" when that page has no name of its own (Ukupni poredak, Početna).
    - Back is the browser's Back: it returns to the page you came from, step by step (Team → Player → Rejting → Back →
      Back), also when you went from a player back to his team by a link (that team page then returns to the player).
      Jumping several pages back at once (the browser's history menu) lands on that page with its own Back. Moj profil
      names itself, so a team opened from it says "‹ Moj profil".
    - A page opened from the desktop menu or by a link from outside the app (a shared link, a new tab) has no Back;
      Home is always there on the phone, the menu on the desktop. Početna and the menu's pages start afresh: Back
      never goes past them, but the phone's own Back gesture still steps back through everything before them.
    - Moj profil gets "Stranica ekipe ›" on every team card, on the phone and on the desktop (the desktop design has
      none; the handoff asks for it on Moj profil). Its rating strip shows "Privremeno" like Rejting, also before the
      player's first rated round (then without a place, still opening the Rejting list). Each desktop column of Moj
      profil scrolls on its own. A team's name is never cut short: in a narrow column the pill moves under the name.
      On a narrow strip (the desktop's 360 px column, phones under 390 px) Privremeno sits under "REJTING".
    - A desktop scroll arrow steps aside while the pointer is on a link or button it would cover (a "Stranica ekipe ›"
      pill at the top of a scrolled column), so the link can still be clicked.

44. **The Team and Player pages** (handoff §6, design 13a–13c, 13f, 13g, 13k–13o). Every logged-in player can open
    them: a team from Moj profil's "Stranica ekipe ›" or a player's page, a player from a team's Igrači. They are the
    same for everyone; the admin's controls come with the Ekipe and Igrači directories (until then an admin sees the
    plain page too).
    - The phone Team page has the three tiles of the desktop (Najbolje mjesto, Igrači, Lige; the handoff lists them
      under the header card, the phone mockups have none) and no "2 igrača · 2 lige" line. Igrači and Lige get a small
      labels row ("IGRAČ · REJTING", "# · LIGA · BOD") as the handoff's columns; Lige shows the place in a circle (gold,
      silver, bronze for 1–3) and the points as a number instead of the mockup's "#2 / 33 bod". Zadnje večeri has no
      labels row.
    - A league row reads "Jesen 2026 · U tijeku" or "Završeno"; a league without a season says only that. League names
      and the leagues under a player's team wrap instead of being cut short (they differ at their end: "… Proljeće
      25/26", "… Jesen 25/26"); a night's result breaks only between counts, and the next line starts with the
      separator ("1 pob · 3 ner" / "· 0 por").
    - On the phone, "Tvoja ekipa" sits in the header card's top-right corner on a line of its own above the name, so a
      long team name keeps the card's whole width and never breaks inside a word ("Balkonski / špijun").
    - A deactivated player's row on a Team page has a small red "Neaktivan" tag on its second line; their own page has
      it next to the name (under it on the phone).
    - A player who isn't on Rejting has "Mjesto –" and "od N igrača", and their rating doesn't open the rating detail
      (#42). The Player page's tiles read "od 25 igrača" for every number (genitive after "od") and "kola · još
      privremeno" while the rating is provisional.
    - A team or player that doesn't exist (or a deleted player) shows "Ekipa ne postoji" / "Igrač ne postoji" with
      "Možda je obrisana/obrisan ili je poveznica pogrešna." and a Početna button. A page that failed to load shows
      "Ekipa se nije učitala" / "Igrač se nije učitao" with Pokušaj ponovno; a page already on screen stays when a later
      refresh fails.
    - In a desktop window under 800 px high (a 1024×640 laptop window) the cream header is smaller and the back pill
      ("‹ Puleni") moves up into the header row next to the menu button, so the columns below keep room for their
      rows; each column scrolls on its own.
    - The phone Najbolje mjesto tile keeps the league name on one line, cut at its end ("Pitanik Bela…"): at about 80 px
      neither two lines nor cutting its start showed the season readably, and the Lige card just below lists every
      league with the team's place.

45. **Links between the pages, and a league's table opened from a team** (handoff §6 "Links between pages", design
    13d). Every row of Dnevni and Ukupni poredak (also on the desktop Početna) and every podium card opens its team's
    page; the team's name is the link and covers the row. On the public Ukupni poredak the rows are links only for a
    logged-in player (the Team pages need a login, Q7).
    - A team's league row opens that league's Ukupni poredak with `?team=<id>`: that team is highlighted instead of the
      player's own (one highlighted row; a cream row with the navy bar, also on the podium; a navy ring around a desktop
      podium card) and scrolled into the middle of the list. The page is then a page of the stack, as in 13d: on the
      phone Back, "LIGA" and Home on top, the league's name, "Ukupni poredak" and the season's state ("Sezona 2025 ·
      završeno", "Jesen 2026 · u tijeku"; "Završeno" / "U tijeku" for a league without a season: the same rule as the
      Team page's "U tijeku / Završeno"), and no Početni zaslon button. On the desktop it is laid out like a Team page
      (Profiles P:145-174, P:320-357): "PIATNIK BELA LIGA" in the header, the back pill ("‹ Puleni") on top of the page
      column (in a short window up in the header row, as on the Team page), then the league's name in navy and
      "Ukupni poredak" at 40 px. In this view there is no league picker (the mockups have none). Someone not logged in
      who opens such a link gets the ordinary public table with the team highlighted.
    - A season stored as numbers only (Nova liga suggests the year, "2026") reads "Sezona 2026", here and in the Team
      page's league rows; a season with words in it ("Jesen 2026") stays as written.
    - The phone Ukupni poredak card has the labels row of 13d ("#  EKIPA … RAZ  BOD") on top, pinned with the podium,
      also without `?team` (13d is the only phone design of the table). Dnevni poredak keeps its design without it.
    - RAZ in the standings is written with a real minus sign ("−42"), as on the Team and Player pages and in 13d.
    - The rating detail's cream card opens the player's page ("Profil ›" on the phone, "Profil igrača ›" on the
      desktop; the pill is the link and covers the card). The phone detail has Back, "REJTING" and Home on top; Back
      returns to wherever the detail was opened from (the list, a Player page, Moj profil), and to the list when it was
      opened from outside the app. The desktop Rejting opened from a Player page has a back pill ("‹ Ivan Perić") where
      the Team and Player pages have it (under the header; in a short window next to the menu button) and scrolls the
      player's row into the middle of the list.
    - Back to a page puts it as it was left: Ukupni and Dnevni poredak, the desktop Početna's two tables and Rejting
      keep their list's scroll position, and the desktop Rejting the player picked in the list (Back from that
      player's page returns to them, not to the player in the address, which doesn't follow the pick yet).
      Arriving by a link starts at the top, or at the highlighted team. A row reached with the keyboard is scrolled
      clear of the pinned labels and podium.
    - The pages name themselves for the next page's back pill: a league's table by the league's name, Dnevni poredak,
      Početna and Rejting by those words (#43 had "Natrag" for Ukupni poredak and Početna).
    - /league/current/<page> keeps the link's query (`?team=`, `?date=`). Opened from outside the app it only forwards,
      so the page it lands on is a fresh start with no Back (it used to count as a step from the forwarding page).

46. **The admin's Ekipe and Igrači, and the admin controls on a Team page** (handoff §6 "Routes and navigation" and
    "Admin controls", design 13h, 13j, 13o, the nav of 3a; replaces Manage Team). Desktop only: on the phone an admin
    gets "Ovo se uređuje na računalu." for /teams and /players and sees the Team and Player pages without controls;
    anyone who isn't an admin is sent from /teams and /players to Početna.
    - The menu's ADMIN group is Upravljanje ligom, Nova liga, **Ekipe** and **Igrači** (as 3a). Burza igrača gets a
      person-with-magnifier icon, so no two items share one. Manage Team and its addresses are gone: /teams/new
      (?league=) and /teams/add-teammate only forward to Ekipe (a real redirect in next.config.mjs, so an old bookmark
      opened in a fresh tab lands there too).
    - Ekipe and Igrači show a 290 px list next to the page of the one picked: every team / every player but the deleted
      ones, in Croatian alphabetical order, with the count of all of them, 12 at a time ("Učitaj još"). A team is found
      by its name or a player's name or username, a player by name or username. A team's line is "3 igrača · 2 lige", a
      player's "@iperic · Dalmatinci" (all their teams; a deactivated player has the small "Neaktivan" tag). /teams and
      /players open the first one of the list, and the address then names it. The picked one is always in the list, with
      at least half a page of rows after it (so the list doesn't seem to end there), scrolled into view when the page
      was opened by a link. The list keeps its search and scroll while the page beside it changes, and Back to it from
      another page (a league's table, a player's page) brings back its search, its pages and its scroll.
    - Picking from the list starts afresh, like a menu item: no back pill, and the page crossfades instead of sliding. A
      link inside the page keeps the page stack: a player opened from a team shows the Igrači list (the menu marks
      Igrači) with "‹ Puleni".
    - On a Team page an admin always sees (no edit mode): the pencil next to the name, which turns it into a field (✓ or
      Enter saves, Escape cancels; an empty name is "Upiši ime ekipe.", another team's name ignoring case "Ekipa s tim
      imenom već postoji.", in a small white note over the tiles under the field with a red icon and ink text, so the
      header card keeps its height and the ✓ stays level with the field); "Dodaj igrača · ime ili korisničko ime", which
      on focus lists the active players who aren't in the team ("Nema takvog igrača." when typing finds none); a remove
      button on every player row ("Ukloni iz ekipe", at once, no confirmation, as designed); "Dodaj u ligu · ime lige"
      with the other leagues, running ones first ("Sezona 2026 · U tijeku"; long league names wrap, since they differ
      only at the end), "Ekipa je već u svim ligama." under it for a team in every league, and "Lige se nisu učitale."
      with Pokušaj ponovno when the list doesn't load. Every change is saved at once and shows at once, here and in both
      lists (a player being added shows with a spinner until the server sends their rating); a change the server refuses
      is undone and its reason shown in that card until the next change. Leaving a league stays in Upravljanje ligom.
    - "Nova ekipa" (not designed; plan Q13) opens an empty team in the page with its name field ready, the columns as
      13o ("0 igrača", the labels rows, empty); ✓ makes the team and opens its page, where players and leagues are
      added. From the list the team is in no league; from Upravljanje ligom's "Nova ekipa" it joins that league, which
      the empty Lige card names. Escape goes back to Upravljanje ligom, or to the team that was open in the list.
    - "Pozovi igrača" (not designed; plan Q12) copies the sign-up link (…/signup) and says "Poveznica za registraciju je
      kopirana." for 4 s on a line over the button; without access to the clipboard it shows the link to copy by hand.
      Players sign up themselves and are added to teams once they have an account.
    - In a window under 800 px high (a 1024×640 laptop) every Team and Player page's header card is smaller (a smaller
      name, and tiles of two lines with the sub line after the number), and in Ekipe / Igrači the header's title too,
      with a back pill in the header row. In a window under 1360 px wide the page next to the list has two columns:
      Igrači (on a player's page Ekipe) keeps its own scroll, and the other two cards are stacked in the second column,
      each as tall as its rows, and that column scrolls as a whole (#49; at first each card scrolled on its own, the
      upper one taking up to 60% of the height). An add field that is open keeps its text and its list when the window
      crosses 1360 px. **Open decision for the user:** the handoff asks for three equal columns, each scrolling on its
      own; next to the 290 px list a 1024–1359 px window leaves the three columns 8–30 px for names, so this two-column
      layout is not designed (alternative: three narrow columns with smaller rows, or the list collapsed under 1360 px).
    - Copy that no design gives (open for review): "Upiši ime ekipe." (empty name); "Upiši ime nove ekipe i spremi ga."
      (under Nova ekipa's field); "Igrače dodaješ kad spremiš ime ekipe." (Nova ekipa's Igrači); "Ekipa ide u ligu
      {liga} kad spremiš ime." / "Ekipa ide u odabranu ligu kad spremiš ime." (Nova ekipa's Lige from Upravljanje
      ligom); "Dodajem u ekipu…" (a player being added); "Ekipa je već u svim ligama."; "Lige se nisu učitale.";
      "Nijedna ekipa ne odgovara pretrazi." / "Nijedan igrač ne odgovara pretrazi." / "Još nema ekipa." / "Još nema
      igrača." (the lists); "Još nema ekipa" + "Napravi prvu ekipu." and "Još nema igrača" + "Pozovi ih poveznicom za
      registraciju." (/teams and /players with an empty list); "Poveznica za registraciju: {poveznica}" (no clipboard);
      "Ime ekipe nije spremljeno.", "Igrač nije dodan u ekipu.", "Igrač nije uklonjen iz ekipe.", "Ekipa nije dodana u
      ligu.", "Ekipa nije napravljena." (when the server gives no reason).

47. **The admin's controls on a Player page, and "Uredi osobne podatke"** (handoff §6 "Admin controls", design 13j;
    adds to #41 and #46). Desktop only, always visible; on the phone an admin sees the Player page without them.
    - Ekipe: "Dodaj u ekipu · ime ekipe" lists, on focus, the teams the player isn't in ("3 igrača · 2 lige"; "Nema
      takve ekipe." when typing finds none), and every team row has a remove button ("Ukloni iz ekipe", at once, no
      confirmation, as on the Team page). A change shows at once on the page and in the Igrači and Ekipe lists; one the
      server refuses is undone and its reason shown in the card. For a deactivated player the field is greyed with
      "Deaktivirani igrač se ne može dodati u ekipu." (the server refuses it, #41). A team removed with the keyboard
      moves the focus to the next row's remove button (the one before, for the last row; "Dodaj u ekipu" when no team
      is left).
    - "Uredi podatke" opens the panel over the page; the list next to it stays as it is, and picking another player
      closes the panel. Spremi sends only the fields that were changed (a Spremi with no change just closes), so an
      old username that breaks today's rules stays as it is until someone edits it. What is wrong is said under its
      field before anything is sent, in the server's words; a username or email another player has is said under
      that field (both at once). Odustani, Zatvori, Escape and a click on the dimmed page close the panel and drop
      what was typed; while Spremi or a Račun action is on its way they do nothing (Odustani and Zatvori are greyed),
      so the answer, a refusal included, is always seen in the panel. The birth date is a date picker (the mockup has a
      text field); a date with a part missing ("dd.01.1993.") is "Neispravan datum rođenja." under the field, not a
      removal (only a date picker emptied of every part removes the date). The phone is saved as "+385 91 234 5678".
      The panel has its own scrollbar and none of the desktop's round scroll arrows (they covered its switches and
      buttons).
    - An admin editing themself: the Admin switch can't be changed, its note adds "Svoja administratorska prava ne
      možeš ukloniti." to the designed one, and there is no Račun section (the server refuses all three for yourself,
      #41).
    - Račun: each button opens its confirmation in its place (Odustani or Escape cancel only the confirmation). A
      confirmed action applies at once, apart from Spremi. After Deaktiviraj the page and the list show "Neaktivan"
      at once and the buttons read "Aktiviraj račun". After Obriši trajno the next player the list shows opens in the
      page's place (the one before, when it was the last), as if picked from the list (no back pill), and the
      player is gone from the list and from their teams. With a search on, it is the next player the search shows; a
      search that shows no other player is cleared, and the next player of the whole list opens, so the page and the
      selected row are always together. An admin who picked another player while the delete was on its way stays
      there. The plan had Igrači open its first player instead, which would lose the admin's place in a long list.
    - Copy no design gives (open for review): "Deaktivirani igrač se ne može dodati u ekipu.", "Igrač je već u svim
      ekipama." (a player in every team), "Svoja administratorska prava ne možeš ukloniti." (yourself), "Promjena nije
      spremljena." and "Igrač nije obrisan." (when the server gives no reason).
    - The round scroll arrows of the desktop lists now go away when the list under a still pointer does (they stayed
      over the page after the panel was closed with Escape).

48. **Rejting in pages, the picked player in the address, and the last fixes before release** (handoff §7 and "Done
    when"; design 8a–8m; adds to #45).
    - Rejting shows 50 players at a time, with "Učitaj još · još 77 igrača" as the last row of the list (phone and
      desktop). Without a search the first page reaches down to your own row by its place on the list, rounded up to
      ten (the 141st row → 150 rows; players with the same rating share a #, so the place counts, not the #), so your
      highlighted row is always in the list; on the desktop it also reaches the player a /ratings/<id> link opened, and
      the list opens with that row (else your own) in the middle. A search matches names only (usernames are private)
      and keeps each player's place on the whole list; it starts again at the first page and at the top of the list.
      The whole list still comes in one request (a few hundred players at most), so no server paging was needed. When
      "Učitaj još" loads the last page with the keyboard, the focus moves to the first new row (also in the Ekipe and
      Igrači lists).
    - Desktop: picking a row puts the player in the address (/ratings/<id>) without loading a new page, so the search
      and the scroll stay; a reload or a shared link opens that player, and Back from the Player page opened from the
      detail comes back to them. The phone and desktop searches look as designed (white without a border on the
      phone, paper on the desktop) and have an "Očisti" button, as does the Ekipe and Igrači search. While the list or
      a player's detail loads, grey placeholders breathe instead of a spinner. On the desktop, the "no rounds yet" card
      has no icon and no shadow.
    - Under 1280 px wide (1024×640) the desktop list has narrower number columns and a 360 px detail, and "Privremeno"
      moves next to the team under the name, so the names stay readable (they were 2 px wide). On a phone under 380 px
      the detail's rating is a size smaller so "+15 zadnja večer" fits beside it (under 340 px it goes under it).
    - Final pass over every screen at 375×812, 1440×900 and 1024×640: the phone rating detail no longer scrolls
      sideways (a hidden screen-reader text was as wide as the card); on a short window (under 800 px high) the
      desktop scorepad's hand entry and the admin's table scorepad are a little smaller and their keys never squeeze
      into each other, and the admin's panel fits whole at 1024×640, "Spremi igru" included (it scrolls only with an
      error note); Upravljanje ligom · Ekipe has a narrower "Dodaj ekipu" column under 1280 px, a team's name wraps
      and its players go onto more lines; a username too long for a player chip ends in "…" and shows whole on hover;
      the league picker gives way to the rounds in Dnevni poredak's header. The last English error ("Trump caller
      team is not set") now reads "Prvo odaberi tko je zvao.".

49. **The last audit pass** (handoff "Done when"; updates #29, #34, #40 and #46).
    - **Raspored with more than one league:** the switcher shows each league's whole name. Names often differ only at
      their end ("Pitanik Bela Liga Proljeće 25/26" / "… Jesen 25/26"), and both tabs used to be cut at the shared
      start. On the phone the tabs share the width and a name wraps onto a second line (after two lines it ends in
      "…"; the whole name shows on hover); on the desktop the strip is as wide as the names, up to 60% of the window,
      and gives way to the title by wrapping the same way. The eyebrow then names only the team ("PULENI"), since the
      league is in the tabs (it used to lose the team at the end of a long league name); with one league it stays
      "<liga> · <ekipa>".
    - **Burza · Zamjene** counts the teams looking for a player as Početna does (#29), so "3 ekipe traže igrača" on
      Početna opens "Svi datumi · 3 ekipe traže igrača". A night with only the player's own ad reads "0 ekipa traži
      igrača" above that ad.
    - **Croatian error pages** (not designed; copy open for review). An address the app doesn't have, and a page's own
      "not found" (/league/current/<page>), shows "Stranica ne postoji" / "Možda je poveznica pogrešna." with Početni
      zaslon, and the browser tab says "Stranica ne postoji · Piatnik Bela Liga" (before, Next's English "404: This page
      could not be found."). Logged out, most addresses still go to Prijava first (the middleware), so only the public
      ones reach it. A page that breaks while it is shown says "Nešto je pošlo po zlu" / "Pokušaj ponovno ili se vrati
      na početni zaslon." with Pokušaj ponovno (it renders the page again) and Početni zaslon (before, Next's English
      "Application error"); when the app's frame itself breaks, the same page brings its own theme and fonts, and
      Početni zaslon loads the app afresh. On the phone Početni zaslon is at the bottom, as on the other screens; on the
      desktop it is under the message, an outline button under Pokušaj ponovno.
    - **Moj profil's username hint** reads "Po ovom imenu te administrator pronalazi kad te dodaje u ekipu." (it said
      teammates find you, but only admins add players to teams now, #46). Upravljanje ligom's Kola tab has a list
      icon (the design's `event_list`), no longer a calendar like Datumi's next to it.
    - **Team and Player pages next to the admin's lists** under 1360 px: the stacked second column scrolls as a whole
      (#46). On the phone a one-word team name never breaks inside the word: the name gets smaller, down to 22 px
      ("VuglecBrežani" at 320 px); a long word that still doesn't fit breaks as before. A league line breaks before
      "· Završeno", not inside it. The desktop's round scroll arrows go away when a panel covers the list under them.
    - **Standings:** Dnevni poredak breaks ties on points and difference by team name, so places no longer swap
      between loads and live refreshes (Ukupni poredak already did). Phone rows under 390 px have a smaller stats line
      and closer columns so it never runs under RAZ; under 375 px the "21 OK ·" part is left out (screen readers still
      read it) and under 340 px RAZ is a size smaller. The phone Dnevni poredak date is smaller under 360 px, so it ends
      before the arrows. The desktop Dnevni poredak tabs that don't fit fade out at that side, scroll with the mouse
      wheel, and the open or keyboard-focused tab is kept clear of the fade. Početna's Ukupni poredak card has no
      labels row, as in 3a.
    - **The bye** reads "Slobodna runda" (#34). **A finished round's lineup** is for admins only (#40). **A malformed
      id** in an address of an ad, league, team, table or result answers 404 with its "… ne postoji." (#34; the
      /burza/<id> page then says "Ovaj oglas ne postoji."). A login sent without a username or password answers "Upiši
      korisničko ime i lozinku.". API handlers nothing called any more are gone (GET /api/players,
      /api/teams/add-teammate, /api/session, POST /api/rounds and /api/rounds/[id]/finish, GET /api/roundMatchups, PUT
      /api/burza/availability); the /teams/add-teammate page address still forwards to Ekipe.
50. **The play day is optional** (your request). Nova liga and Upravljanje ligom · Podaci show "Dan igranja ·
    neobavezno": no day is picked at first, and tapping the picked day clears it. With a day, the nights fill in from
    the start and end as before; without one, the admin adds the exact nights one by one.
51. **Trebam zamjenu asks who the substitute plays with** (your request). Step 3 was "Tko ne može?", but a team has up
    to six players, so who can't come told the substitute nothing. It is now "Tko traži zamjenu?" with "Zamjena igra s
    tim igračem." under it: the same list of the team's players, the logged-in player first as "Ja · Ime Prezime" and
    already picked (mostly they ask for themselves); a teammate can be picked instead. Deactivated teammates aren't
    offered, and the server refuses one that isn't an active player of the team ("Igrač s kojim zamjena igra mora biti
    u ekipi.", or "… više nije u ekipi." when publishing again). The ad says who the substitute plays with where it
    said whom they replace: "Igra s: Ivan Perić · rejting ekipe oko 1550" on the Burza card, an "Igra s" row on the ad's
    page, "Liga Utorak · uto 13. 10. · igra s: Ivan Perić" on Moji oglasi, and "igra s: Obrisani igrač" for a deleted
    player (names aren't declined, #29). This replaces "umjesto" in #39 and #41. MarketPost.out_player_id is renamed to
    with_player_id (migration 20261013120000_burza_with_player; ads already up keep their player, now read as "igra s"),
    and Objavi ponovno fills in the form with &with= instead of &out=.
52. **Mobitel on Moj profil** (your request). Podaci has a Mobitel row between Prezime and Datum rođenja, edited in
    place like the birth date (typed "091 234 5678", saved "+385 91 234 5678", an empty field removes it). Burza fills it
    into new ads, and an availability ad without a number now points to Moj profil instead of the Dostupan sam form.
53. **"Suigrač" instead of "igra s"** (your request; updates #51). The ad names the player the substitute plays with
    as "Suigrač: Ime Prezime" (card), a "Suigrač" row (ad page) and "suigrač: Ime Prezime" (Moji oglasi), which reads
    naturally without declining the name. The hint under "Tko traži zamjenu?" is gone.
54. **A substitute ad gives the suigrač's rating, not the team's** (your request; updates #29). The card reads
    "Suigrač: Marko Blažević · rejting 1335" (nothing after the name before their first rated round), the line under
    the team name gives only the league, and the ad page's row is "Rejting suigrača" ("Još nema" before a rated round).
55. **When a night starts** (your request). Like the play day it is optional: Nova liga and Upravljanje ligom · Podaci
    have "Početak večeri · neobavezno", a time field with a button that empties it (no time). It is the league's time
    for every night; Datumi has a Početak column with each night's time ("20:00 zadano" for the league's, bold for the
    night's own, "—" without one), and a night still to be played (no rounds, not past) gets a pencil to set its own
    time and a button back to the league's ("Vrati zadani početak (20:00)"). Dodaj večer takes an optional time too; a
    time equal to the league's isn't kept as the night's own, so the night follows a later change in Podaci. The server
    refuses another night's change with "Početak se mijenja samo večerima koje još nisu odigrane." and a wrong time
    with "Početak večeri mora biti vrijeme od 00:00 do 23:59.". Players see it after the date in Raspored ("sri 14. 10.
    · 19:00", in the list and on the Sljedeća večer card) and on Početna's Sljedeća večer card; a night without a time
    shows only its date, as before. League.start_time and LeagueNight.start_time are "HH:MM" text (migration
    20261013150000_night_start_time), not a Postgres TIME, which Prisma would read as a date and time that a time zone
    can shift.

56. **A deactivated smoker doesn't count for smoking tables** (found while checking round creation; adds to #32 and
    #40). Novo kolo, Pušački raspored and a table changed on Dnevni poredak count a team's smokers among its active
    players only. A deactivated player stays on the team (#40) but can't play, so their Pušač no longer sends the
    team's match to a smoking table or shows in the team's smokers. A table already seated keeps the smokers it was
    seated with (#32). A deleted player had already left every team.

57. **Rounds are published after an admin approves them** (your request, design mDraftView). Desktop only, as all of
    Upravljanje ligom: on the phone it still says "Ovo se uređuje na računalu." (you didn't want approving there).
    - **Data:** Round.status (DRAFT, APPROVED, PUBLISHED) and published_at (migration 20261014120000_round_status:
      the rounds that exist become PUBLISHED, without a publish time; a CHECK keeps the time on published rounds only).
      A Round row is one table, and a round ("Kolo 4") is a round number on a night, so every table of a round carries
      the round's status; a table added later takes it from the others. PATCH /api/rounds/:id/approve and /unapprove
      take any table of the round and change all of them. Rounds are created by POST /api/rounds/generate-multiple
      (the old POST /api/rounds went in #49), now as drafts; a bye table is still settled 2:0 at once and counts in
      the standings when its round is published.
    - **Who sees what:** everything players and visitors read takes published rounds only, filtered on the server:
      Dnevni poredak (nights, tables, the night's table), Ukupni poredak and the +/−, Početna (the open table, its
      opponent, Započni igru), the menu's live dot, Raspored's played nights, the Team page's last nights, Rejting and
      which league is the active one. A player gets 404 for an unpublished table (GET /api/rounds/:id and its matches)
      and can't start, confirm the lineup of or enter results in one; an admin is refused too, with "Ovo kolo još nije
      objavljeno.". Admins see unpublished rounds only in Skica and Kola: Dnevni poredak shows them what players see.
    - **Skica:** Kreiraj kolo opens it for tonight's new rounds; it is also there while the league has a night with
      rounds not published yet (the latest such night). The tab counts them and turns into "Objavljeno" with a check
      once they are all out, until the page is left. As designed: the round on the left with its status, its tables
      and "Odobri ovo kolo" / "Odobreno" (a second click takes it back); on the right the night's rounds with their
      approvals, "Odobri sva kola", "Objavi odobrena kola · X/Y" (X approved, Y not published yet; off at X = 0; only
      the approved ones go out, in one transaction) with its note, and "Nešto ne valja?" with "Odbaci skicu", which
      asks first and deletes only the rounds not published yet. When every round is out: "Sva kola su objavljena" with
      the time and Otvori Dnevni poredak.
    - **Round numbers count up through the season** (the second night plays Kolo 4–6, as Dnevni poredak's tabs say),
      so the title is "Kolo 4" and the date line says where it is in the night ("Srijeda · 14.10.2026 · 1. od 3"),
      instead of the design's "Kolo 1 od 3", which would read "Kolo 4 od 6".
    - **Words:** the design's "Igrači i prezentacija vide …" says "Igrači i Dnevni poredak vide …", and the last card
      "… a Dnevni poredak prikazuje sva kola ove večeri." (the app has no presentation view, #58). With some rounds
      already out, "Nešto ne valja?" says "Odbaci neobjavljena kola i vrati se na Novo kolo. Objavljena kola ostaju.".
    - **Kola** shows "Skica" and "Odobreno" for rounds not published yet, then "Nije počelo", "U tijeku" and
      "Odigrano" as before. **Datumi** won't remove a night that has only a draft: "Ova večer ima skicu kola. Prvo je
      odbaci na kartici Skica.".
    - **Gone:** the pairings page shown after Kreiraj kolo (/round/pairings/N) and GET /api/roundMatchups/N: Skica
      shows the tables now, and nothing else linked there.
    - **Colours:** the publish button switched off is lineFill (the design's #E3DED3 isn't a token); the ring of the
      last card is a new tint.green[35] (the design's value), next to tint.red[35].
    - prisma/usefulQueries/round/insertRound.sql inserts its round published, as it was meant to be live.

58. **Promjena mjesta (+/−) on Ukupni poredak** (your request, design is.league). Each team's change of place since
    the league's previous night: green ▲ and the places gained, red ▼ and the places lost, grey "–" for the same place.
    - **Worked out with the standings, no new table.** The server ranks the table as it was after the previous night
      (the published rounds closed by then, counted as update_team_score counts them) and compares it with the table
      now; one query over a season's rounds takes milliseconds. A StandingsSnapshot table would have to be rewritten
      whenever an admin corrects an old result, and the computed table can't drift from the standings. Checked on the
      production copy of 13.10.: the computed table matches TeamScore for every team.
    - **Which nights:** the league's nights with published rounds. The change counts from the night before the last
      one played, so on tonight's night it is "since last week" and moves with every finished table; the note under
      the desktop table names that night ("… od prošle večeri lige (07.10.2026).").
    - **Places:** both tables rank the league's teams now, in Ukupni poredak's order (points, difference, name), so a
      team that joined later doesn't move the others. A team that hadn't played by the previous night wasn't in that
      table: "–", "Prošle večeri još nije bila u poretku".
    - **Not shown** (showMovement false: no column, pills, chips or note, the table as before) on the league's first
      night and once the league is over. Over is the app's "Završeno" (the status line on Ukupni poredak and the Team
      page): the end date has passed or, for a league without one, its last night in Datumi has. The older leagues
      have no end date, so the end date alone would show last April's change on them forever. **Piatnik Bela Liga
      Jesen 2026 has no end date and Datumi has only its played nights**, so between nights it counts as over (and
      the Team pages already say "Završeno"): set its Kraj in Podaci, or its nights in Datumi, and +/− shows between
      nights too.
    - **Desktop:** a "+/−" column right after "#" (tooltip "Promjena mjesta od prošle večeri lige", like the other
      headers), a pill next to each medal and the note under the table; each mark's tooltip is "Gore 2 od prošle
      večeri", "Dolje 1 od prošle večeri" or "Isto mjesto kao prošle večeri", and a click on it opens the team like
      the rest of the row. **Phone:** a chip after the team's name, in the pinned top three too. The arrows are the
      filled icons, not the Rounded ones (#4), whose triangle is a third smaller than the design's.
    - GET /api/leagues/:id/standings answers {standings, showMovement, movementSince}, every row with its movement.
    - The design's presentation view (Prezentacija on Dnevni poredak) isn't in the app, so there is nothing more to
      follow these rules.

59. **Admin na mobitelu** (your request of 15.10., Claude Design "Admin mobilni ekrani", komponente/AdminMobile; plan in
    ADMIN_MOBILNI_PLAN.md). An admin runs the league from the phone too. **This replaces #36 and #57**: the phone no
    longer says "Ovo se uređuje na računalu." to an admin. It is built screen group by screen group; this entry grows
    with each.
    - **Who gets it:** an admin below 1024 px (the app's one breakpoint, #5; the prompt's "< 900 px" would leave
      900–1023 with neither layout). The same addresses as the desktop: a screen is the phone version of its page, so a
      link works on both and crossing 1024 only changes the layout. The server checks every admin call as before.
    - **Prikaz igrača:** Večer lige switches to the app as players see it; Početna then has an "Admin" button next to
      Moj profil that switches back. Kept for the browser tab (sessionStorage), so a reload keeps it.
    - **Bottom bar:** Večer · Rejting · Ekipe · Igrači (the design's four, your answer), on those four screens only;
      the screens under them have Back. A tab starts the page stack afresh, like the desktop menu.
    - **Večer lige (01) is the admin's Početna on the phone.** The league is picked in the eyebrow (the sheet says it
      holds for every screen and ends with "Nova liga"). The navy card follows tonight (the night Novo kolo is for,
      until 06:00 the evening before): "Kolo 1 od 3 · u tijeku" with "7 / 10 stolova završeno" and Dnevni poredak; a
      finished night ("3 / 3 kola odigrano"); a night without published rounds ("Kola još nisu kreirana" with Novo
      kolo, or "Kola čekaju objavu" with Skica kola); a day without a night shows the next one. "od 19:00" is the
      night's start time (the app keeps no time for a round). "Skica čeka objavu" is the latest night with rounds not
      published yet, and it isn't repeated when the navy card already says so. "Još igraju" lists the current
      round's open tables, live points or "Uživo" / "Nije počelo", refreshed every 30 s and with Osvježi. "Bilješke
      lige" are the league notes of Novo kolo (#47), on Večer too as designed.
    - **Novo kolo (06, 07, 07b)** is the desktop's Novo kolo (useCreateRound: the same saved choice for tonight, the
      same rules) laid out for the phone: Broj kola večeras 1–5 (the desktop's limit, your answer; the design has
      1–3), Veličina prozora − 8 +, "20 / 20 ekipa igra večeras" with Promijeni and the teams that sit out (a tap
      puts one back), Pušački stolovi (44 px table buttons, no Pušački raspored, which is a desktop overlay), Bilješke
      lige and "Kreiraj 3 kola · 10 stolova". There is no pairing mode: neither the design nor the app has one.
      "Tko igra večeras?" is a sheet 88% of the screen high whose search field is its last part, kept above the
      on-screen keyboard (visualViewport). An inactive team can be switched on for tonight there, as on the desktop,
      so its note says "Neaktivnu ekipu možeš uključiti samo za večeras." instead of the design's "Neaktivne mijenjaš
      u Upravljanju ligom.".
    - **Skica kola (14–17)** uses the desktop's calls and texts ("Objavi odobrena kola · 1/3", publishNote): Kolo 1 ·
      Kolo 2 · Kolo 3 with their status icons, the round's status, Odobri / Odobreno, its tables, Odobri sva, and the
      bin for "Odbaciti skicu?". Once every round is out: "Sva kola su objavljena · Igrači vide svoje stolove od
      18:42." and Otvori Dnevni poredak. Creating rounds opens Skica in Novo kolo's place, and discarding goes back to
      Novo kolo.
    - **Odobri sva is one request now**, POST /api/leagues/:id/nights/:date/approve (admin, one transaction under the
      league's lock), on the desktop too: a loop of PATCHes could stop halfway on a phone's connection.
    - **Dnevni poredak (18–22)** is the players' phone screen with, for the admin: Back instead of Početni zaslon,
      "Osvježeno 19:42" with Osvježi, and on a round's tab the pencil (a check while editing). A table's card opens
      the table (not the slobodna runda). Editing gives "Dodaj stol s dvije ekipe" and Uredi par / Ukloni stol on
      every card, with the desktop's rules (useTableEdits, planSeats on the server: a team taken from another table
      swaps with the one it replaces) and its notes ("Alz Menš igra za stolom 4. Zamijenit će mjesto s ekipom …").
      The round's eyebrow counts the tables ("Kolo 2 · 10 stolova"). The date arrows stay (the design has none, but
      without them an earlier night can't be reached). The open tab is in the address (?round=), for everyone, so
      Back from a table or a team comes back to it.
    - **No drop-down for a team any more** (your answer): Uredi par picks each team by searching, on the phone in the
      sheet's own list with the search last (above the keyboard), on the desktop in a field that lists the teams on
      focus and narrows them while typing. It was the app's only <select>.
    - **Stol, Tko igra and Meč (23–29)** are the admin's phone screens at the desktop scorepad's address
      (/league/:id/daily-standings/table/:roundId), using its calls (the server recounts standings and ratings, so a
      finished match can be corrected too; this is #59's part of KLIKOVI's §3.3). Stol: both teams with their wins in
      the round, Meč 1 and Meč 2 (Završen / U tijeku / Nije počeo, a tap opens one; the next one only after the one
      before), who plays (or "Nije potvrđeno") with Promijeni igrače, and Nastavi meč N / Potvrdi igrače i počni. A
      table not started doesn't jump to Tko igra by itself as on the desktop: the button says so. Tko igra is the
      players' screen with the admin's shield, and Back to the table; confirming opens Meč 1. Meč is the players'
      scoreboard (?mec=N) with Back to the table and the shield; a hand is entered or corrected in the players' three
      steps (&igra=new|id&korak=1|2|3, so the phone's Back steps back), which now draw with the same parts as the
      players' (WizardParts), and Spremi returns to the board. Added on the admin's steps, as your answer to P3:
      **Ručni unos** on step 1 (each team's points only, no zvanja, not limited to 162; a manual hand opens straight
      in it) and **Obriši igru** with "Obrisati igru?" when correcting. Završi meč (in the winner's colour) after the
      first match opens Meč 2, after the second Kraj kola (?kraj=1, the players' cards, RoundResultCards) with
      Natrag na stol. While the table is played it refreshes every 15 s and when the app comes back to the front.
    - **Upravljanje ligom (05, 08–12)** on the phone: the league in the eyebrow, + for Nova liga, the navy Novo kolo
      card ("čet 15. 10. · 20 ekipa igra": the admin's choice for tonight, else the active teams), then Ekipe · Kola
      · Datumi · Postavke (the tab in the address). The desktop's state and rules moved into hooks both use
      (useLeagueDetails, useLeagueDates). **Ekipe:** "Dodaj ekipu · ime ekipe" lists the teams outside the league on
      focus, each team's switch (active) and its bin, asked in "Obrisati ekipu iz lige?" (the desktop keeps its 8 s
      Poništi). **Kola:** the nights latest first, each round with its tables and status (the desktop's Skica,
      Odobreno, Nije počelo, U tijeku, Odigrano; the design shows Objavljeno for all published ones), the bin asks
      "Obrisati kolo?". **Datumi:** Sljedeća večer, a date with Dodaj, and the nights; a night still to come opens a
      sheet with its own start time (your answer: Datumi and Postavke have the start time too) and "Makni večer" when
      it has no rounds (removing an empty night isn't asked, as in the design). **Postavke** is the desktop's Podaci:
      name, season, dates, the play day (optional, a second press takes it back), Početak večeri, Kola po večeri 1–6
      and Spremi promjene ("Spremljeno" after it).
    - **Nova liga (13)**: the same fields, then the league's nights as chips with × (filled in from the dates and the
      play day, one can be added); Kreiraj ligu makes it the picked league and opens its Ekipe. Teams are added there
      (the desktop's Nova liga picks them in the form).
    - **Rejting, Ekipe and Igrači (30–39).** Rejting is the players' list with the bottom bar instead of Početni
      zaslon. **Ekipe** and **Igrači** are the phone's lists (search, 12 at a time with "Učitaj još", the search and
      scroll back with Back): a team's line is "2 igrača · Liga Utorak, Liga Četvrtak", a player's "Dalmatinci ·
      rejting 1712" with Admin or Neaktivan (GET /api/admin/players now says admin and rating). Ekipe has + for Nova
      ekipa, Igrači "Pozovi igrača" (the desktop's login link, your answer). **Nova ekipa** is a screen of its own
      (×): the name (not another team's), at least two players found by name (your answer; the desktop and the server
      still allow fewer), and the leagues to join, the picked league ticked (the API takes one league, the others are
      added after). **The Team page** gives the admin the desktop's pencil, "Dodaj igrača" with a remove button per
      player (44 px) and "Dodaj u ligu" (useTeamAdmin). **The Player page** gives "Uredi podatke" (the desktop panel's
      fields in a sheet, usePlayerForm), the teams with "Dodaj u ekipu" and their remove buttons, the Administrator
      switch (saved at once here, with the form's Spremi on the desktop; not for oneself) and Račun: "Deaktivirati
      račun?" / "Aktivirati račun?" and "Obrisati igrača?" in sheets with the design's text; after a delete Igrači
      opens.
60. **Ekstra navigacija: a table and a team open from the round** (your request of 15.10., Claude Design "Mobilni
    ekrani" 14a–14ab, komponente/ScorepadScreens, StolPregled and ScorepadPhone admin-edit; admin-mobile 23–25;
    preparation in the untracked KLIKOVI_UPUTE.md). Phone only: the desktop's frames aren't drawn yet, so the desktop
    round view and the admin's desktop "Uredi" stay as they were.
    - **Kolo N card, two targets (14a–14g):** a team's name opens the team, the rest of the card the table. The name's
      area is its text only, 44 px high and at least 44 px wide, so the space beside a short name opens the table. No
      link inside another: the table's link is a layer under the card's content and the names are links over it.
      Pressing a name tints the name (#EFEBE1), pressing the card darkens the card; the keyboard reaches the table's
      link, then both names, with a visible ring. A › at the end of the "Stol N" line, Završeno / Nije počelo next to
      it (– for the wins of a table not started); a bye card is "Bez stola" · Slobodna runda, without a table link and
      with only the real team's name linked. Signed out: nothing opens. In "Uredi" (admin) nothing opens either.
    - **Who gets what for a table:** the player whose open table it is (the one Početna offers) gets the navy pill
      "Nastavi igru ›" / "Započni igru ›" and goes straight into the game as from Početna; a shared link to that table
      goes there too (replacing the link). Anyone else signed in gets **Pregled stola** (14h–14n), and the admin on the
      phone the table's **scorepad** (an admin in Prikaz igrača is a player here). The admin's desktop is unchanged.
    - **Pregled stola** (`GET /api/rounds/:id/overview`, signed in, published rounds only, else 404 "Stol ne
      postoji."; each hand's totals, nothing about callers or zvanja): ‹ STOL ⌂, "Kolo 3 · uto 17. 02.", Stol N with
      the smoking mark and Uživo / Završeno / Nije počelo, the two boards with the wins in the round and the name as a
      link (the viewer's own team cream with a navy ring), Meč 1 · Meč 2 ("1034 : 748 · Purgeri", "u tijeku · 312 :
      480", "nije počeo"), the chosen match's hands read-only, no button at the bottom. A live table refreshes every
      15 s and when the app is back in front ("Osvježava se samo · prije 5 s"). Loading, "Stol se nije učitao" with
      Pokušaj ponovno, and "Stol ne postoji" with Natrag na Kolo N. A team opened from it says "‹ Stol 4".
    - **The admin's scorepad on the phone** (14s–14ab; replaces #59's "Stol · mečevi" centre, which is no longer in
      the flow): the table opens on its board, the current match. ‹ goes back to the round, the shield sits in "Stol 2 ·
      Kolo 3", and Tko igra is the button on the right (confirming there comes back to the board). Meč 1 · Meč 2 once
      the second match is there; a finished match and a finished table say "… je završen(a). Izmjene mijenjaju
      rezultat i poredak." and have no buttons at the bottom. A tap on a hand opens its sheet: both teams' points,
      Ispravi korak po korak (the players' three steps; a hand entered by points starts afresh), Ručni unos, and Obriši
      igru with "Obriši igru 2?" ("Igra 72 : 110 briše se iz Meča 2. …"). Next to Upiši igru / Završi meč, "Ručno"
      opens Ručni unos for a new hand: each team's points 0–9999 typed in two fields, no zvanja, no 162 limit, Spremi
      igru / Spremi ispravak, and "Spremanje nije uspjelo. …" when it fails. A table not started still goes to Tko igra
      first.
    - **Back** follows the existing patterns: the round's tab is in the address, the round's list keeps its scroll
      (as the night's table did), and the Dnevni poredak entry is called "Kolo N" while a round's tab is open, so a
      team's page says "‹ Kolo 3". Tablica okupljanja and Ukupni poredak rows already opened their team (#45) and
      already darken when pressed.

61. **Lokacija okupljanja** (your request of 15.10., Claude Design "Claude Code - lokacija okupljanja.md": Desktop
    ekrani 11b, Admin mobilni ekrani 11–13b, Mobilni ekrani Početna and Raspored). Next to its start time a league
    has an optional place: Ime mjesta, Adresa and Link na Google Mape (League.location_*, migration
    20261015120000_night_location), and a night still to be played can have its own (LeagueNight.location_*; a night
    has its own place when its location_name is set, and then all three are the night's). Nova liga (desktop and
    phone) and Podaci / Postavke have a section **Okupljanje** with "Vrijeme okupljanja · neobavezno" and the three
    fields, saved with the rest of the form. Datumi shows "19:30 · Caffe bar Kartaš" under each date (the night's own
    bold, the league's muted, a gold "!" for a night with its own time or place); a click on a night still to be
    played opens it in **Okupljanje večeri** (desktop card, phone sheet) with Zadano lige · Drugo mjesto, Vrati na
    zadano and Spremi, which sends only what changed (PATCH /api/leagues/:id/nights/:date takes start_time and/or
    location; null goes back to the league's). The link is only checked to be http(s), so a "javascript:" link can't
    run; a wrong one is said in the form's error note. Players see the place on Početna's Sljedeća večer card (Karta
    opens the link in a new tab) and in Raspored (the card's pill, a line under each night, a map button for nights
    to come). A league without a place looks as before. Where the handoff and the mockups differed:
    - With a place, Početna's date pill and Raspored's first line show only the date, as in the mockups, because the
      time is on the place's line; without a place they keep "sri 14. 10. · 19:00" as before (the handoff said to keep
      nightTimeLabel and add the line, which would show the time twice).
    - Raspored's "!" says "Drugo vrijeme ili mjesto": mySchedule's ownPlace (as the handoff defines it) doesn't say
      which of the two differs.
    - The phone sheet keeps Makni večer under Vrati na zadano · Spremi (the mockup 11b doesn't show it, but it was the
      only way to remove a night on the phone).
    - "Kreiraj ligu" already had flex: none (PrimaryButton), so it stays 60 px high when the form scrolls; nothing to
      change there.
    - A league address or link without a name is saved but not shown anywhere (a place needs a name).

62. **Skica: more Kola, no numbers on drafts, seating, Slobodna runda** (your request of 18.10.; desktop first, then the
    admin's phone once you approved it on 19.10.).
    - **One draft at a time.** While tonight's rounds wait in Skica (drafts or approved), Novo kolo shows "Večeras čeka
      skica" with Otvori skicu instead of Kreiraj kolo, and the server refuses a creation (409 DRAFT_WAITING; the page
      then reloads its rounds and shows the note). Once they are published or discarded, Kreiraj kolo works again for
      the same teams: the old guard that took the same teams for a double click (and handed back tonight's rounds not
      started yet, published ones too) is gone, as the draft rule now stops a second click. A draft left from an
      earlier night doesn't block tonight. The phone's Novo kolo shows the same note in place of Kreiraj.
    - **No numbers until publishing.** A round waiting in Skica is Skica A, B, C… (Round.draft_order, migration
      20261019120000_draft_order, which letters the drafts already waiting); its round_number only keeps its tables
      together. Objavi odobrena kola numbers the approved ones after the league's last published round in letter order,
      so publishing only Skica C makes it the next Kolo with no gap; the drafts left keep their letters. Skica (and the
      phone's Skica kola), the Kola list (both) and the smoking plan say Skica A for a draft; the "2. od 3" under the
      date is gone. Skica keeps showing the round it showed after publishing moves it.
    - **Uredi stolove in Skica**, on a round not published yet: the same dialog as Dnevni poredak (a click on a table
      re-pairs it, a team taken from another table swaps places), Novi stol and the bin. Editing an approved round
      leaves it approved; Odobri is hidden while editing. Under 1280 px wide the tables are one column, so names fit.
      On the phone's Skica kola it is the pencil beside the bin, as on Dnevni poredak's phone: the round's tables become
      the edit cards (Uredi par, Ukloni stol, Dodaj stol s dvije ekipe) with the pair sheet; the bin and the publish
      buttons wait until the check ends the editing. A bye table reads 2:0 in the round's list there as on desktop.
    - **Slobodna runda** is first in the team picker of both dialogs (Dnevni poredak and Skica), for an existing table
      or a Novi stol: that table is closed at once 2:0 (two 301:0 matches, as a bye table made by Novo kolo) and a
      published round counts it in the standings straight away. Picking it never takes it from another table: several
      teams can have it in one round, and the team it replaces sits the round out, which the dialog says. A team taken
      from a bye table leaves its opponent the bye; a bye table left with no team is removed.
    - The dialog's notes now come from the same seating plan as the server (_lib/tableSeats.ts), which also fixes a
      re-pairing where one team stays and the other comes from another table ("A vs B" → "B vs C"): B was seated twice
      and A dropped; now A takes C's old seat.

63. **A night runs until 06:00** (found while doing #62; your choice of 19.10.: the 06:00 rule for tonight's rounds).
    Until now two rules lived side by side: Večer lige, the phone's Novo kolo and the saved Novo kolo settings took
    the night until 06:00, but the server put a round created after midnight on the next date, and the repeat check,
    the draft lock, the smoking plan, Dnevni poredak's "večeras" (and its medals), the desktop's live dot and Početna's
    "Večeras" switched at midnight. Now one helper, leagueNightString / leagueNight in _lib/dates.ts (createRoundNight
    is gone), decides tonight's night everywhere a round's night matters: a round created at 00:30 goes on the
    evening's date, the repeat check sees the pairs played before midnight, and the night stays one rating period. A
    bye table's matches take the table's own night (before, the day it was edited). Plain calendar days stay on
    leagueDateString: birth dates, Burza, sponsors, Raspored, Datumi, a league's end. Your real nights (the backup of
    13.10.) never had a match start after midnight, the latest 23:52, so nothing stored needs moving. A test reads the
    round files and fails if one goes back to the midnight day.

64. **Pairing by the teams' average age** (your request of 21.10.: the weakest factor of the pairing, but a factor).
    - A team's age is the average of its active roster players' ages on the night of the pairing (_lib/matching/
      teamAges.ts, service/team/ages.ts); a player without a birth date counts as 24 (your choice of 21.10.), so only
      a team without players has no age. So does a player whose birth date makes them younger than 18 (your choice
      of 22.10.): the backup of 22.10. had one born that very day (the date field allows today) and one aged 2, which
      put a team at 12. With it entered: average 27.9, median 24.8, 167 of 338 active players without a date.
    - The order of the factors is unchanged and the age comes last: the standings make the windows, then the fewest
      earlier meetings (squared) and no pair twice tonight, the bye as before; only between pairings equal in all of
      that do teams of a similar average age meet. Inside the blossom a pair's price is meetings² × ageScale + the age
      gap, where ageScale is above the age gaps of a whole night, so no age difference ever buys an extra meeting.
    - The gap is in whole years, at most 40 (past that, teams are simply far apart). Two teams without an age are 0
      apart, one without an age is 20 from every team with one. Alternative: 0 from everyone. Reason: a team without an
      age then became a wildcard that split two teams of the same age (a test shows the case).
    - `npm run ages:report` (scripts/ageReport.ts, reads only) shows it on a database such as a backup: the ages as
      entered (average, median, by decade, how many players have none), every active team's average, and the next
      rounds planned with and without the ages side by side (earlier meetings, repeats, age gaps, the tables that
      differ). The rounds are planned one after another, so the first round takes the closest pairs and a later one
      can get a wider gap; the night's average gap still goes down.
    - Smoking tables and table numbers don't change: they are decided after the pairing, as before.

65. **Turniri** (your request of 25.10., Claude Design "Natjecanja" and "Turniri admin"; your answers and the plan of
    26.10.). One-day tournaments: teams sign up (with a waiting list), Kolo 1 is drawn at random, every later Kolo is
    paired by the standings, a table plays one or two matches, and the standings are points then difference.
    - **A tournament's table is a league table.** Every table of a Kolo is an ordinary Round (round_number = the Kolo)
      linked through TournamentRound, so the scorepad, Tko igra, Pregled stola, the admin's scorepad, Uredi stolove and
      the rating work as they are. Migration 20261026120000_tournaments fills the empty Tournament tables (date, times,
      place, Kolos, matches per table, zvanja, limit, fee, rules link, sign-ups open, started, cancelled), adds the
      entries' status (REGISTERED, WAITING) with who signed up and when, the prizes (TournamentPrize), and on Round
      matches_per_round (1 or 2) and declarations (false = bela only), copied from the tournament when a Kolo is made.
      Every league table keeps 2 and true. On a copy of the backup of 25.10. only this migration was waiting; the
      1,210 rounds came out at 2 and true, nothing else changed, and a full rating replay gave every rating, deviation,
      volatility and the whole rating history byte for byte as before.
    - **One rating period** (your choice of 25.10.). Every Kolo's tables have the tournament's date as round_date, so
      the replay (which goes by date) rates the whole tournament as one night with no change to the rating code. A
      league night on the same date would fall into the same period. Alternative: a period per Kolo. Reason: your
      answer.
    - **Publishing Kolo 1 starts the tournament** (your choice). It sets started_at and closes sign-ups. Until then
      everything can change. After it, Prijave don't change any more, the date, Partija po kolu and Zvanja are locked,
      and Broj kola can still go down to the Kolos already out, so the admin can end early. Otkaži and Obriši are there
      only before the start; a cancelled tournament stays under Završeni as Otkazan.
    - **Kolo 1 needs sign-ups closed** (C1 shows that state). Reopening sign-ups drops a draft. Objavi refuses Kolo 1
      with 409 STALE_DRAFT ("složi ponovo") if the teams in changed after the draft was made. Alternative: draw while
      sign-ups are open. Reason: a team signing up late would be left out of a draft the admin already checked.
    - **Pairing.** Kolo 1 at random. From Kolo 2 the Swiss system: one maximum-weight matching (the blossom the league
      uses) over all teams, plus the bye when their number is odd. What counts, in this order, each far above all of
      the next: no earlier meeting (and no second bye), then the bye on the lowest team without one, then neighbours
      in the standings (the gap between their places, squared). So nobody meets twice while any other pairing works
      (the Skica names a repeat it couldn't avoid), the last team gets the bye even when that keeps the leaders apart,
      and otherwise 1st meets 2nd, 3rd meets 4th: the Monrad kind of Swiss (FIDE's Dutch rule pairs the top half of a
      points group with its bottom half). The bye is a win, 2:0 (1:0 at a table of one match), as in the league. No
      smoking tables or age factor (stated with the defaults, not objected to). A test plays 23 teams through 9 Kolos
      with no repeat and no second bye. Alternative: the league's windows. Reason: they have no rank distance, so a
      Kolo could pair the first with the tenth.
    - **The next Kolo is drafted by itself** once the last table of a Kolo closes (also when the admin opens the
      tournament, if that was missed); the admin checks it and publishes it. The last Kolo played makes the tournament
      Završen.
    - **Standings** are counted from the tables when they are read (TeamScore is the league's): points (a win 2, a
      draw 1), then the difference over every match played (the bye's 301:0 included), then the team's name, the
      league's order.
    - **Sign-ups.** One team per player in a tournament, the waiting list included. The waiting list goes in sign-up
      order. When a team signs off, is removed or the limit grows, the first team waiting comes in by itself, with no
      notice (the design's rule). Ubaci u turnir lets a waiting team in and raises the limit by one; a lower limit
      sends the last ones signed up to the waiting list. A team needs two active players with an account. A player
      signs up one of their teams, or makes a new one with a teammate found by name (names only, as usernames stay
      private, #40); for a teammate without an account Pošalji poziv shares the sign-up link. A waiting team's players
      see "Na listi čekanja · N." (no frame for it; drawn on R2).
    - **Teams of three or more** say Tko igra before every Kolo, as in the league (your choice).
    - **Bez zvanja means only bela (20)** (your choice of 26.10.). The scorepad has a single Bela button, once a hand
      (the phone's steps, the computer's hand entry and the admin's), and the server refuses 50 to 200 and a second
      bela. A table of one match says Meč, not Meč 1 od 2, has one win circle per team and closes after its match.
    - **Burza igrača stays one board** (your answer): no tournament ads; anyone can post, signed up or not. Početna ·
      Turniri shows its card as Liga does.
    - **Public, read-only pages** (your choice): Turniri, Završeni turniri, a tournament's page, Poredak i rezultati
      and its teams open without logging in, with no ratings, photos or usernames; Prijavi se goes to the login and
      back. The tables' pages stay for players who are logged in.
    - **Players on the computer** get the phone's pages in a centred column inside the menu (your choice).
    - **Početna** has the switch Turniri · Liga under the header, remembered on the phone (bela.homeTab). The first
      time it opens on Liga, or on Turniri for a player in no league or playing a tournament today; while the player's
      tournament is live and Liga is shown, Turniri has a red dot. Liga is the old Početna, its Započni igru for a
      league's table only (the menu's Započni igru takes any). Turniri: the player's table on the day, else the next
      tournament, then Burza igrača, Nadolazeći turniri and Završeni turniri. The rating sits next to the profile and
      opens Rejting. The computer's Početna shows the next tournament above the tables.
    - **The app is Belatronika** (your choice of 26.10.): the header, the page titles, the install sheet and the
      installed app's name. The bell stays as the icon and on the sign-in pages; the leagues' names don't change.

66. **Turniri: where the screens follow the league instead of the frames** (your rule of 26.10.: use the league's
    components and patterns where a frame drifts from them).
    - **Computer, Kola (C1–C4):** the tables are Dnevni poredak's rows without photos (Skica lige has none), so the
      names fit; one column while they fit the card, else two, as Dnevni poredak. Uredi stolove is the league's (the
      pair dialog, Novi stol, the bin) on a draft and on a published Kolo. A table opens the league's admin scorepad
      and Pregled stola, whose links lead back to the tournament. Confirmations are inline, as in Upravljanje ligom.
    - **Phone, Upravljanje turnirom (M2–M9):** as Upravljanje ligom on the phone: the back button, the header, the navy
      card (before the start the card itself is the Prijave otvorene switch; after it the Kolo being played, which it
      opens) and the tabs inside the scrolling column. Dodaj ekipu is the dashed field opening a sheet (M13), since
      the teams come from the server's search with the reason one can't come in (the league's field filters a list it
      already has). Removals, Otkaži and Obriši are asked in sheets (M4, M11, M12).
    - **Phone, Skica (M6)** is the league's Skica kola: the list of tables, and the pencil for Uredi stolove (the edit
      cards and the pair sheet) instead of a ⇄ on every row. The bin (Odbaci skicu) is Složi ponovo, since the app
      drafts a tournament's next Kolo by itself. Long team names take two lines there, in the league too (#67).
    - **Phone, a published Kolo (M7)** is Dnevni poredak's round on the admin's phone: Osvježi, the pencil, the table
      cards with wins and the points of the match being played, each opening the admin scorepad. The ratings in
      brackets beside the teams aren't shown (Dnevni poredak has none).
    - **Phone, Kola (M5):** a played Kolo says Odigrano (the frame has Objavljeno), as on the computer; a published one
      says Objavljeno until a table starts, then Uživo. Složi Kolo 1 sits above the list once sign-ups are closed, the
      only Kolo made by hand.
    - **Phone, Podaci (M9):** the computer's form in one card with its sections (Osnovno, Mjesto, Format i prijave,
      Nagrade), then Spremi promjene and Odbaci promjene and the Turnir card (Kopiraj, Otkaži, Obriši), as Upravljanje
      ligom · Postavke. The frame's cards per section and the Spremi fixed at the bottom aren't used.
    - **The bottom bar** has six tabs (Večer · Turniri · Rejting · Ekipe · Igrači · Sponzori), its pill narrower so they
      fit at 360 px.
    - **Players' pages:** Poredak i rezultati is Dnevni poredak (Poredak and the Kolos as chips, the standings with the
      player's team marked, the player's table first). Vaš rezultat (W1) takes the rating over the day from the rating
      history on the tournament's date.

67. **Fixes found while doing #65.**
    - **A page's tab in its address** (?view= in Upravljanje ligom on the phone, ?round= on Dnevni poredak, and now the
      tournaments' ?view=, ?kolo=): since 13.10. the address helper wrote nothing when only the query changed, so a
      reload and Back came to the first tab, though the pages said otherwise. It now always writes the address and
      swaps the page stack's entry only when the path changes.
    - **Skica kola's list:** a long team name takes up to two lines instead of being cut after a few letters, and the
      smoking column is there only when a table is a smoking one.
    - **The switch on a navy card** (Prijave otvorene) has a light track when off; on navy the grey one disappeared.
    - **Found by clicking a whole tournament through** (26.10., your request: five teams, a waiting list and Odjavi
      se, two Kolos, one table played hand by hand on a player's phone, the rest by Ručni unos on the admin's):
      - Tko igra on the admin's phone (and computer) sent the admin back to itself instead of on to a tournament
        table's scorepad: the pass to the scorepad knew only the league table's address. Now both.
      - The bye went to the team above the last one when that let the leaders meet (2nd on 2 points instead of the
        last on 0). The pairing now puts the bye on the lowest team without one ahead of the neighbours rule (#65).
      - Kraj kola of a tournament's table also opens Poredak i rezultati (the league's only goes home, as before).
      - A team's players list the viewer first on the tournament's pages, as the sign-up sheet does.

68. **Kola: every Kolo, Dodaj kolo and Obriši kolo; Početna's Vidi stranicu** (your requests of 26.10.).
    - **Every Kolo is in the list** (the phone's Kola, the computer's chips). The ones still to come are greyed and
      can't be opened.
    - **Dodaj kolo** (the dashed + under the phone's list, the + beside the computer's chips) adds one Kolo at the end
      in a single tap, up to 20, and Broj kola goes up with it. A tournament played to the end goes on: the new
      Kolo's Skica is drawn at once.
    - **Obriši kolo** (the bin on the last Kolo; on the computer beside the +) makes the tournament one Kolo shorter,
      Broj kola going down with it, but at least one Kolo stays. Only the last Kolo goes. Alternative: any Kolo.
      Reason: every later Kolo was paired by the standings after it, so they would no longer add up.
    - **Before it goes**, a sheet (phone) or a dialog (computer) says what goes: a Kolo still to come, a Skica, or a
      Kolo out with nobody playing yet. A Kolo being played or played gets a warning: its results go too, games
      being played are stopped, and the standings and ratings are counted again. The server deletes results only when
      the request says the admin saw that warning (?rezultati=1), so a screen out of date can't. If every Kolo before
      it is played, the tournament is then over.
    - **Podaci's Broj kola**, when it goes down after the start, now also drops a Skica of a Kolo past the new count.
      Before, it stayed and could be published as a Kolo after the last.
    - **Početna · Turniri says Vidi stranicu**, never Prijavi se: the tournament's page is read first, and Prijavi se
      is on it. A visitor who presses Prijavi se there logs in and comes back with the sign-up sheet open. A
      tournament's card shows two photos and +N, so Vidi stranicu fits beside the players; on a phone under 375 px it
      goes under them.

69. **Turniri, prva verzija** (your instructions of 30.10. "Upute za Claude Code: Turniri (prva verzija)" and the
    Claude Design pages Turniri admin, Vrijeme partije, Nedolazak za stol, Zabrana prijava, Potvrda dolaska and
    Natjecanja; built overnight with no questions asked, so every call below is mine and can be changed). Migration
    20261030120000_turniri_v1 only adds: game_minutes on League and Tournament, the organizer's phone, who cancelled,
    the match's started_at / ends_at, Match.time_expired, Round.attendance, TournamentTeam's arrival, Aktivna and
    exclusion, and SignupBan.
    - **Nothing runs on a timer.** Vercel has no cron worth the name, so whatever is due happens on the next read of
      the tournament (its pages, the admin's, the players' check for the question, the scorepads), once, under the
      tournament's lock: the start time's switch, the skip at 10 minutes, a match out of time, the next Kolo's draft.
      The players' app asks /api/tournaments/attention on every screen, every 5 s while their table waits for an
      answer, every 30 s on the day, every 10 min otherwise. Alternative: a scheduled job. Reason: none needed, and a
      phone asking anyway sees the result at once. A scheduled backup came later: #70.
    - **Vrijeme partije holds for the league too** (your "svaka partija"). A match running when this is deployed has no
      limit (ends_at null), so nothing in progress closes by surprise. At the deadline the board says the time is up;
      a hand whose entry started before it (the phone sends when its entry opened) is still taken for 2 minutes, and
      after those 2 minutes the server closes the match by itself with the team with more points winning (time_expired;
      it is counted so in admin corrections too). With the score level one more hand is played, then the match closes.
      An admin's hands don't depend on the time. The 5-minute warning shows the real time left when the board is
      opened later than at 5:00 ("Još 4:27").
    - **Potvrda dolaska** opens at Okupljanje (without one, 30 minutes before Početak) and closes at Početak; a
      tournament without a start time has none. At the start time sign-ups close, teams in that didn't confirm become
      inactive (still signed up) and the confirmed waiting teams come in, in waiting-list order, up to the limit.
      Publishing Kolo 1 earlier closes the window too (the draft decided who plays). During the tournament a team that
      leaves (Odlazimo) or is excluded frees a place for the first confirmed waiting team. **Želimo uskočiti** when the
      tournament is full puts the team on the waiting list by its sign-up time, so it can be first (as P7 shows).
    - **Kolos are drawn from the active, not excluded teams** (an inactive team that never played isn't in the
      standings either). The Aktivna switch on a waiting team lets it in (Ubaci u turnir).
    - **Nedolazak za stol** applies only to a tournament's tables of its day (the calendar day, or the league night
      until 06:00) that are published with no game started: a table out from another day is never asked or skipped.
      Da, tu su ends the question for the table (no skip later even if the game starts after 10 minutes). Ne, nisu
      došli writes 1001:700 for every match of the table. Both a no-show and a skipped table are left out of the rating
      replay (a forfeit isn't a game). The question isn't shown to the admin as admin; a player of either team sees it.
    - **The ban after Kolo 1**: the team that didn't come gets a ban of **one month** (the instructions give no length),
      as a team ban with all its players ticked, reason "Nedolazak u 1. kolu · <turnir>", set by the app. A **skipped**
      Kolo-1 table bans **both** teams ("nije za stolom ni 10 minuta nakon početka": the system can't tell which one
      was missing). Alternative: no ban for a skipped table. The admin lifts any of them on the team's page.
    - **A team may not sign up when the team or any of its players is banned** (also for a team of three; the message
      names the player). A banned player can't make a new team in the sign-up sheet, nor be picked as a partner. A ban
      "do 8. 11." lets them sign up again on 8. 11. Bans already signed up stay (your rule), and the admin's Dodaj
      ekipu shows a banned team with Zabrana and no Dodaj.
    - **Standings**: points, difference, then the head-to-head among the teams still level (their mutual tables'
      points, then difference), then the name. A skipped table counts for nobody; an excluded team keeps its place and
      Kolos and is listed under the standings with "Isključena nakon Kola N" (the league's rows have no slot for it:
      a deviation from M8b's dimmed row).
    - **After the start everything but the date can change** (your rule for a finished tournament, used for a running
      one too). Partija po kolu and Zvanja then hold for the Kolos made after it (the next Kolo's draft is made again).
      The organizer's phone is required for a new tournament; an older one without it isn't forced until it gets one.
    - **Početna**: the main card is a link as a whole (› in its head) and holds Tu smo; the upcoming cards say Prijavi
      se › again (your new instructions; #68 had Vidi stranicu) and still open the tournament's page. A live
      tournament the player is in comes before an upcoming one on the card, as before.
    - **Admin, deviations from the frames** (#66's rule): the Kolo's statuses (M7b, NA1) are a list of the tables
      whose day went otherwise above the league's table cards (the cards themselves are the league's and stay
      untouched); the computer's day (AD1) is one table for the teams in and waiting, as the frame, with the tiles;
      the computer's Kola and the finished tournament (open in the instructions) follow the phone's M7b and M5z in the
      league's layout: statuses under the side card, "Turnir je završen · nema otvorenih kola" in it.
    - **Links**: Nazovi is tel:+385… (without the plus a Croatian phone would dial a local number), WhatsApp is
      wa.me/385… without the plus, as asked. The rules and map links open in a new window.
    - **Checked**: unit tests (469, new ones for the time limit, the day, the bans, the statuses, the head-to-head),
      an API flow of a whole tournament day and a league regression on the local copy of 25.10., `next build`, and a
      click-through on the phone and the computer (sign-ups, P1, Tu smo on Početna and the page, the admin's day,
      the start time, joining when full, Kolo 1 made and published, the scorepad's timer, Još 5:00, the time up, a
      match closed by time, the question locked and unlocked, Ne, nisu došli, Pobjeda bez igre, Isključeni ste, a
      skipped match, Vrati, the statuses, Poredak, the bans on Ekipa and Igrač, Prijava nije moguća, a banned team in
      the sheet, Otkazan in the lists). **Not checked**: real phones, the Vercel preview, and two phones answering at
      the same moment (the lock makes the first answer count; untested by hand).

70. **/api/cron/tick, the clock's backup** (your "Yes, add it" of 30.10., after #69's "Nothing runs on a timer").
    - **What it does**: the same as #69's reads, for the minutes nobody has the app open. Today's tournaments run
      what is due (the start time's switch, the skip at 10 minutes, matches out of time, the next Kolo's draft), and
      every match whose time and grace are over closes, the league's too. That closes the league's gap: until now a
      league match out of time closed only when its own scorepad was read, so Dnevni poredak could still show it as
      live. A level match stays open for one more hand, as on the scorepad. It answers with the tournaments it ran
      and the tables it closed; calling it twice, or at the same moment as a phone, does nothing more.
    - **Only with the secret**: a request without `Authorization: Bearer <CRON_SECRET>` gets 401, and while
      CRON_SECRET isn't set every request does, so nothing happens until it is switched on.
    - **Switching it on is yours** (nothing is set yet): put CRON_SECRET (a long random string) in the Vercel
      project's environment variables, then let a scheduler call it every minute.
    - **Vercel Cron** would be one line in vercel.json,
      `"crons": [{"path": "/api/cron/tick", "schedule": "* * * * *"}]`. It runs on the production deployment only
      and sends the header by itself, but every minute needs Pro: on Hobby a cron runs at most once a day, and a
      schedule more often than that fails the deploy. Alternative: the line in vercel.json now. Reason: the plan isn't
      visible from here, and on Hobby every deploy would fail.
    - **Any other scheduler** works on Hobby and on the preview too, for example cron-job.org (free): a GET of
      https://<the app>/api/cron/tick every minute with the header `Authorization: Bearer <CRON_SECRET>`.
    - **Checked**: unit tests for the secret check (471 pass), tsc, lint, and on the local copy: refused without the
      right secret; of two league tables out of time that nobody read, the one ahead (100:62) closed by the tick
      alone (time_expired, its second match on a fresh clock) and the level one (162:162) stayed open; a second tick
      closed nothing; the tick took 23 ms there. **Not checked**: a real scheduler calling it on Vercel.

71. **The stale-draft check holds for every Kolo** (your "Yes, fix the stale-draft check" of 30.10., after the test
    of Petak u Pitaniku on development).
    - **The bug**: only Kolo 1 was checked. A later Kolo's draft is made by itself as soon as the Kolo before it
      ends, so a team that came in (Movie Pub, from the waiting list) or was excluded or let back after that was
      left out of, or kept in, a draft that could still be published. Movie Pub got no table in Kolo 2.
    - **Now**: publishing any Kolo whose draft seats other teams than the ones that play now (in, active, not
      excluded; the bye aside) is refused with STALE_DRAFT, and the admin's draft (phone and computer) shows the red
      warning with Objavi kolo off until Složi ponovo. One check, `draftIsStale` in tournaments.ts, for both.
    - **The draft isn't made again by itself** when the teams change. Alternative: remake it on every change.
      Reason: the admin may have moved pairs by hand, and those edits would be lost without a word.
    - **Checked**: a unit test (472 pass), tsc, lint, and on development with Provjera skice (test): after Kolo 1
      the Kolo 2 draft came by itself; excluding a team then gave stale_draft true and Objavi was refused (409
      STALE_DRAFT); after Složi ponovo the draft left the team out (two tables, one the bye) and was published.
      **Not checked**: the warning on the screens (the browser can't reach vercel.app from here).

72. **Automatska kola** (your request of 30.10.: "opcija kod kreiranja turnira da pustim automatsko kreiranje kola po
    završetku prethodnog bez mojeg skica", read each time a draft is made).
    - **Novi turnir and Podaci** have **Iduća kola**: Objavljujem ja (default, as before) or Automatski. It is
      `Tournament.auto_publish` (migration 20261031120000, default false, so every existing tournament stays as it was).
    - **With it on**, when the last table of a Kolo closes, the next Kolo is made by the standings as before and
      published at once (its timers and the no-show question start then). The setting is read right after that draft
      is made, so switching it on or off during the tournament counts from the next Kolo.
    - **Kolo 1 is never published by itself**: publishing it starts the tournament, and the start time's switch and
      the arrival window come first. Alternative: publish it at Početak. Reason: not asked, and the admin should see
      who is in before the start.
    - **A draft already waiting** when the setting is switched on is not published by that: the admin publishes it
      (or it waits for the next Kolo). Reason: the request was about the moment a draft is made.
    - **Rematches**: with Automatski the admin doesn't see the "Ponovo igraju…" warning before the Kolo goes out.
      Accepted: it only happens when no other pairing is possible.
    - **Two requests at once** (two tables closing together): one makes and publishes it, the other finds it done
      and stays quiet.

73. **Tu smo and bans in the league** (your request of 30.10. "can we implement the tu smo logic for league also. Make
    the ban work for league also", and your answers: Novo kolo takes the teams that confirmed, no no-show question in
    the league, a ban stops a team playing the league's nights). Migration 20261031180000_league_arrival only adds
    the LeagueArrival table.
    - **When**: on a night of the league that has a start time (the night's own or the league's), Tu smo opens 30
      minutes before the start and stays open until the night ends at 06:00. A night without a start time has none,
      and Novo kolo works as before (the active teams, then the admin's own choice). Alternative: open it earlier in
      the day. Reason: the league has no Okupljanje time, and 30 minutes is the tournament's rule without one.
    - **The players** (Početna · Liga, the Večeras card, as the tournament's C1–C3 block): before the window the
      button waits and says when it opens; then Tu smo, by any of the team's players; once confirmed, who and when,
      Ipak otkazujemo until the start and Odlazimo after it (asked first); after the start a team that isn't here
      gets Tu smo · Želimo uskočiti. Only the phone's Početna: the computer's has no league card. While the team has
      a table to play, Početna shows the table, as before.
    - **Novo kolo** (computer and phone) on such a night: the switches are the arrivals themselves, one record for
      every admin and the team's phones. A team that pressed Tu smo is on by itself (Novo kolo asks again every 15
      s, only on such a night); the admin's switch on marks a team here (a team without a phone), off takes it out as
      if it had left. Each team shows Tu · 19:42, Otišla · 22:10 or Nije potvrdila, and Ne igraju ovo kolo counts
      "nije tu". Alternative: keep the admin's saved choice and only start it from the arrivals. Reason: that choice
      is a snapshot taken at the admin's first change, so a team that pressed Tu smo later would stay off, and
      Odlazimo wouldn't take a team out.
    - **Odlazimo** takes the team out of the next Novo kolo only: Kolos already made (Skica or published) stay, and
      the admin moves a team with Uredi stolove. **No no-show question** in the league (your answer).
    - **Bans** (Zabrana prijava, #69) now also keep a team from the league's nights: its own ban or any of its
      players' (a team of three too, as for tournament sign-ups). Such a team can't press Tu smo (the card says why),
      Novo kolo shows it with Zabrana · 8. 11. and its switch stays off, Uredi stolove and Novi stol won't seat it
      where it doesn't sit already, Dodaj ekipu and Nova liga won't add it, a new team made for a league isn't made
      with a banned player, and a Skica with a team banned after it was made can't be published until that table is
      changed or the Skica discarded. Tables already published stay, and so do the results. The ban card on Ekipa
      and Igrač says "Ne igra ni u ligi."
    - **Not done**: Dodaj ekipu's list of the other teams doesn't mark banned ones (the refusal names the ban), and
      the league's Ekipe list shows no Zabrana (Novo kolo and Uredi stolove do).
    - **Checked**: unit tests (476 pass, new ones for the window, the buttons and the ban texts), tsc, lint, `next
      build`, an API flow on the local copy (league 3 tonight: Tu smo before, in and after the window, Ipak
      otkazujemo, another team's player refused, the admin's switches, a team ban and a player's ban refused at Tu
      smo, Novo kolo, Dodaj ekipu and Uredi stolove, a Skica held by a ban made after it and published after Ukini,
      a night without a start time), and screenshots of the player's card in every state and of Novo kolo on the
      computer and the phone. **Not checked**: real phones, and the Vercel preview (it was still building).

74. **The head-to-head tie-break in the league** (your "apply to league also" of 30.10., about #69's tie-break, which
    only the tournaments had).
    - **The order** of Ukupni and Dnevni poredak is now a tournament's: points, then the difference, then, among the
      teams still level, the points and then the difference of only their tables against each other, then the name.
      It is the same function (rankTeams in tournaments.ts, through leagueOrder.ts), so the two can't drift apart.
    - **Ukupni poredak** counts every table two level teams played against each other that season (a pair can meet
      more than once); **Dnevni poredak** only that night's.
    - **+/−**: the place after the previous night uses the head-to-head of the tables played by then, so a tie decided
      then doesn't show as a move now.
    - **The name** stays the last step, in the Croatian alphabet in both. Dnevni poredak used the database's order
      before, so two level teams whose names start with Č, Ć, Š or Ž can swap there.
    - **Not changed**: Novo kolo's pairing still ranks by points and difference (a tie only moves a team inside its
      window). Najbolje mjesto and the team pages take Ukupni poredak's order by themselves.
    - **Cost**: Ukupni poredak reads the league's tables once more per request (for its +/−); Dnevni poredak only when
      two teams that have played are level.
    - **Checked**: unit tests (483 pass; new ones for a pair, a draw, repeat meetings, three level teams and the +/−),
      tsc, lint, `next build`. On the copy of real data every league's Ukupni poredak and every night's Dnevni poredak
      (21 tables) came out as before: no two teams there are level on both points and difference. On a made-up night
      where two teams ended on 2 points and −50, the winner of their table was placed above the other in Dnevni and
      Ukupni poredak, though by name it came second.

75. **Gost i poziv** (your request of 30.10. "implementirati page Gost i poziv", Claude Design "Gost i poziv" G1–G4 and
    S1–S3, "Claude Code - Turniri.md" §7).
    - **What a guest sees**: Početna (`/` is public now) with Prijava instead of the rating and the profile, Turniri
      first, the tournaments and their pages as before, and **Burza igrača open** (your answer: "only burza", so it
      stays public as #29 decided). Locked: Početna · Liga's night, Raspored, Dnevni poredak, **Ukupni poredak** and
      Rejting. The season table was public until now; its page and `GET /api/leagues/{id}/standings` need a login now.
      A shared link to a locked page goes to Prijava and back (the middleware's `next` covers every page now).
    - **"Sjedni za stol."** is one navy sheet mounted in the layout (`useGuestSheet`); Prijavi se (the tournament's
      page, an upcoming card) and every locked item open it. Napravi račun and Prijavi se carry `next`, Registracija
      passes it on to Prijava, and Prijava opens it: a guest who signs up from a tournament lands on its sign-up sheet.
    - **The locked text**: the design has the tournament's line only ("Za prijavu na turnir treba ti račun…"). For a
      locked page the sheet says "Ovo vide samo igrači s računom…" instead. Reason: the tournament line reads wrong
      on Rejting.
    - **Deviations, league patterns kept** ([[design-league-patterns]]): Liga's tiles stay the league's 2×2 (Raspored,
      Dnevni, Ukupni, Rejting), dimmed with a lock, where G2 draws three in a row; Burza's card is the usual one, open.
      The upcoming cards' Prijavi se opens the sheet, and so does the main tournament card's Prijavi se (your request
      of 30.10.; it first kept "Stranica turnira ›" as for a player who isn't in, while sign-ups are closed it still does). The computer shows the guest's Početna in the
      phone-wide column, as the player's tournament pages, with the locked items in the menu.
    - **Nova ekipa (S1–S3)**: before a name is typed, "Igrač 2 · S kim igraš?" with the rules and WhatsApp · Ostalo;
      nobody found, the navy "Nema računa" card; once sent, "Poziv je poslan" ("Poveznica je kopirana" where the browser
      can't share and copies it). The first rule says "Upiši ime i prezime suigrača." where the design says "ime ili
      korisničko ime": usernames stay private (#40), the search is by name. The invitation's link is Registracija with
      `next` set to the tournament. WhatsApp opens `wa.me` with the text and no number.
    - **Server**: every action already needs a login (requireUser); nothing changed there but the season table.

76. **Registracija s Googleom** (your request of 30.10. "dodati opciju registracije s google-om… da bude dobro za mobile
    ekrane. Google registracija mora biti prva po redu").
    - **Google first**: Registracija starts with "Registriraj se s Googleom", then "ili" and the form. It is Prijava's
      Google login (googleAuth.ts): a Google account the app doesn't know becomes a new player (the username from the
      email, the first and last name from Google), and the app then asks the birth date and "Pušiš li?" in its
      sheets, as before. An email that already has an account logs into that account. No new server code or setting:
      Vercel has the Google keys for production, preview and development.
    - **The phone**: the screen opens with the two ways only, Google (under it "Bez nove lozinke. Ime i email uzimamo
      s tvog Google računa.") and "Registriraj se emailom" in the same look, with "Već imaš profil? Prijavi se" at the
      bottom as on Prijava. It fits a 375×667 phone without scrolling. Registriraj se emailom opens the form in its
      place, on Korisničko ime. Alternative: the form under Google at once, as on Prijava. Reason: the form is about
      two screens long on a phone, so Google would sit on top of a long page and the choice would get lost.
    - **The computer** shows Google above the form at once: there is room, and it saves a click.
    - **`next`**: Google comes back logged in to the page the guest came from ("Sjedni za stol.", an invitation's
      tournament, #75); the form still goes through Prijava, as before.
    - **Design**: Claude Design has no Google sign-up; frame 12a's header (back, Novi igrač, Registracija) and its
      fields stay as they were.
    - **Not changed**: a failed or cancelled Google sign-up lands on Prijava with "Prijava s Googleom nije uspjela.
      Pokušaj ponovno." NextAuth has one error page, and the Google button there makes an account too.
    - **Checked**: tsc, lint, unit tests (485 pass), `next build`, screenshots at 390×844, 375×667 and 1440×900, the
      focus on Korisničko ime, and on the local copy with a made-up Google client the button's redirect to Google
      with the page to come back to (`/`, and an invitation's `/turniri/20`). **Not checked**: a whole sign-up with a
      real Google account (the local copy has no Google keys) and real phones.

77. **The admin's Turniri list and Vrati turnir** (your requests of 31.10.: "kada klikne kao admin na neki turnir otvara se
    management", "for upcoming put instead of the card the last N teams… leave Stranica… Prijave to jump quickly",
    "for Aktivni do something smart", "Završeni: Stranica, top 3, bring back a tournament cancelled by accident; the
    sign-ups open again").
    - **The card on the right (computer)** shows what each tab needs and opens the tournament: Nadolazeći the sign-up
      count and the last 5 sign-ups (waiting ones marked) with **Prijave** and **Stranica**; on its day before Kolo 1
      Tu · Nije potvrdilo · Čeka instead of the count. Aktivni the Kolo being played with how many of its tables are
      over (or the Kolo waiting to be published) and **Trenutno vode** (the top three so far), with **Kola** and
      **Stranica**. Završeni the top three (**Pobjednici**) with **Poredak** and **Stranica**; a cancelled one **Vrati
      turnir** and Stranica. The sign-ups switch, Uredi, Kopiraj, Otkaži and Obriši left the card: they are in
      Upravljanje turnirom (the header's switch, Podaci).
    - **Opening a tournament**: a click still picks the row for the card (the card is what you asked to see); the card's
      Prijave, Kola or Poredak opens Upravljanje turnirom at that tab, and a **double click** on a row opens it too.
      Alternative: a click opens it at once. Reason: then the card could never show a row.
    - **Vrati turnir** (`DELETE /api/admin/tournaments/{id}/cancel`) undoes Otkaži: the tournament is upcoming again
      with the same teams and waiting list and **its sign-ups open**. On the list's card and on the management page's
      "Turnir je otkazan" card (computer and phone). A deleted tournament (Obriši) is gone and can't come back. One
      whose date has passed comes back too; change its date in Podaci (players don't see it as coming up until then).
    - **A finished tournament** keeps its sign-ups and waiting list as they were: Prijave shows the teams without the
      buttons and says so, and the server refuses Dodaj ekipu, Makni, Ubaci, Označi dolazak, Aktivna, Isključi and
      Vrati ekipu on it. Its Kola (Dodaj kolo, fixing results), Poredak and Podaci stay as they were. A new Kolo
      reopens it (it is active again) and the sign-ups' buttons come back with it.
    - **Natrag na popis**: the management page already has "← Turniri" next to the menu on the computer and ‹ on the
      phone, so nothing was added.

78. **Datumi: moving a night, removing a played one** (your requests of 31.10.: "na kreiranoj večeri mogu sve
    promijeniti osim za datume koji su prošli, njih mogu brisati, ali za odigrane datume ide notice jer se onda brišu i
    kola… mora ići poseban modal" and "ne vidim dodaj večer gumb").
    - **A night still to be played** (no rounds, not before today) changes everything in **Uredi večer** (until now
      Okupljanje večeri): **Datum večeri**, the time and the place. Computer: a click on its row opens the card; phone:
      a tap opens the sheet. `PATCH /api/leagues/{id}/nights/{date}` takes `date`. The new date must be free and today
      or later (a night moved into the past couldn't be changed any more; Dodaj večer still adds a past one). The move
      holds the league's lock, which round creation holds too, so no round lands on the night while it moves.
    - **Burza igrača**: a team's ads for a substitute on that night move to the new date. Tu smo (arrivals) of the old
      date stay where they are: they belong to the evening the team came on.
    - **A night that has passed without rounds** can only be removed: the bin on its row, at once, no question (as the
      computer already did). New on the phone, where only an upcoming night could be removed, inside its sheet.
    - **A played night** (published rounds) has a bin too. It asks first in its own dialog, **Obrisati odigranu
      večer?** (computer: a dialog, phone: a sheet), which says how many rounds it has and that they go with their
      results and that standings and ratings are recalculated, with the red **Obriši večer i kola**. The server
      (`DELETE …?with_rounds=1`) deletes every table of the night, drafts too, with its games, recalculates as deleting
      a round in Kola does, and removes the night. Without `with_rounds` it still refuses a night with rounds, so
      nothing removes a played night by accident. A night with only a Skica draft still says to discard it in Skica.
    - **Dodaj večer on the computer** sat below the night's card, so on a laptop's screen its button was cut off or out
      of view, in a column that scrolls without a scrollbar. It is now the first card on the right, above Uredi večer.
      The phone's Dodaj was always at the top.

79. **Dodaj večer as a button, and every night opens** (your request of 31.10. after #78: "dodaj večer mora biti kao
    neki gumb sa strane ili gumb na vrhu koji otvara cijelu formu za večer, lokaciju, vrijeme i sve povuče iz postavka
    lige ako ima. Kada se klikne na neki datum onda se otvore podaci tog datuma/večeri").
    - **Dodaj večer** is a button: on the computer in the header of Večeri lige (beside "N odigrano · još M"), on the
      phone full width under Sljedeća večer (the header's + stays Nova liga). It opens **Nova večer**: the computer's
      card on the right, the phone's sheet. It is the same form as Uredi večer (Datum večeri, Vrijeme okupljanja,
      Mjesto: Zadano lige or Drugo mjesto), with **Odustani** and **Dodaj večer**. After adding, the computer opens
      the new night in Uredi večer; the phone closes the sheet.
    - **From the league's settings**: the time starts as the league's and the place as "Zadano lige" (its place shown),
      as Podaci/Postavke has them. The date starts on the league's play day after its last night, today at the
      earliest; a league without a play day starts with an empty date. A time equal to the league's isn't kept as the
      night's own, so the night follows a later change in Podaci. `POST /api/leagues/{id}/nights` now takes the
      night's own place too.
    - A new night may still be in the past (a night that was played but not added); only moving a night is limited to
      today or later (#78).
    - **Every night opens**: a click (computer) or tap (phone) on any row. One still to be played opens in Uredi večer.
      One that has passed or has rounds opens read-only: its time, place and rounds ("3 odigrana kola" or "Nije
      odigrana"), why it can't change, and **Makni večer** (passed without rounds, at once) or **Obriši večer i kola**
      (played: Obrisati odigranu večer? first). The computer keeps the bin on each row as a shortcut; the phone's rows
      lost the bins from #78 and all have the chevron, the actions are in the sheet.
    - With nothing clicked, the computer's card shows the next night still to be played, as before.

80. **Okupljanje and Početak in the league** (your request of 31.10.: "napravi kao za turnire: vrijeme od kad se
    počinjemo okupljati je jedno, početak je nešto drugo. Početak je glavno vrijeme").
    - The league and each night now have two times, as a tournament: **Okupljanje** (new `gathering_time`, migration
      20261101120000_league_gathering_time) and **Početak** (the existing `start_time`, until now labelled "Vrijeme
      okupljanja"). Both optional; a night's own wins over the league's, each on its own.
    - **Početak is the main time**: Raspored's and Početna's "19:00 · Buffet HAŠK", Sljedeća večer, the date chips and
      Tu smo all count from it, as before. Okupljanje is said beside it: "Okupljanje od 18:30" on Raspored's next-night
      card and in Početna's place row ("Okupljanje od 18:30 · Donje Svetice 87"), as a tournament's page says it. The
      list rows in Raspored and Datumi keep only Početak.
    - **Tu smo opens at Okupljanje** (as in a tournament); without one, or with one that isn't before Početak, half an
      hour before Početak as until now. A night without Početak still has no Tu smo.
    - **Forms**: Okupljanje and Početak side by side (Novi turnir's two fields) in Nova liga (computer and phone),
      Podaci and Postavke (the league's), and Dodaj večer / Uredi večer (the night's, starting with the league's;
      under them "Zadano za ligu: okupljanje 18:30, početak 19:00." and "Ova večer ima svoje vrijeme." when it has).
      Okupljanje at or after Početak isn't saved: "Okupljanje mora biti prije početka." (checked in the forms; the
      server takes any two times, and Tu smo ignores an Okupljanje that isn't earlier). Vrati na zadano takes back
      both of a night's own times.
    - A night with its own Okupljanje is marked "Drugo vrijeme" ("!") in Datumi and Raspored; Datumi's row shows its
      Početak bold only when Početak is its own.
    - Existing leagues have no Okupljanje until an admin sets one in Podaci; nothing else changes for them.

81. **The night's table is also the list of who is here** (your request of 31.10.: "dnevni poredak služi ne samo za
    rezultate nego i dok liga ne počne da ljudi vide jesu li na današnjem popisu").
    - **League · Dnevni poredak**: a team that has come (Tu smo, or the admin's switch in Novo kolo) and hasn't left is
      in the night's table from then on with zeros, before its first table too. A team that pressed Odlazimo (or was
      switched off) without playing drops out; one that played stays, as before. The order is unchanged: the 0 / 0
      teams by name.
    - **Tournament · Poredak**: until Kolo 1 is published only the teams that confirmed arrival (Tu smo or Označi
      dolazak) are listed, not every signed-up team; from Kolo 1 on it is as before. With none yet: "Ekipe koje potvrde
      dolazak bit će ovdje."

82. **Prijava first, Registracija on request** (your note of 05.11.: "ljudi prečesto završe na registration ekranu a
    trebali bi na login. Login je osnova, registracija je samo ako nemaš acc i odeš registriraj se").
    - **Where they came from**: the middleware, the session check and Prijava in the header and the menu already went
      to Prijava. Registracija came from the guest's two big buttons: Napravi račun in "Sjedni za stol." (#75), which
      every locked item and a tournament's Prijavi se open, and Napravi račun on Početna · Liga's night card.
    - **Now**: both have Prijavi se as the big button (Prijava with `next`, as before) and "Nemaš račun? Registriraj
      se" as the line under it, the sheet's earlier "Već imaš račun? Prijavi se" style. Prijava itself keeps "Nemaš
      profil? Registriraj se". Reason: most people who see these are logged out, not new (a new phone, cleared
      cookies, the app added to the home screen with cookies of its own), and the form on Registracija makes a second
      account for them. Google on Registracija only logs into an account it knows.
    - **The sheet's text**: "Za prijavu na turnir treba ti račun." / "Ovo vide samo igrači s računom." and then
      "Prijavi se svojim, a ako ga još nemaš, registracija traje minutu." The earlier second sentence ("Traje minutu,
      a s njim dobivaš i rejting, ligu…") spoke to someone making an account.
    - **Not changed**: the invitation to a teammate (Nova ekipa, "Nema računa", #75) still links to Registracija: it
      goes to someone the search didn't find, and its text says "napravi račun". Registracija has "Već imaš profil?
      Prijavi se" for one who has an account after all.
    - **Checked**: tsc, lint, unit tests (516 pass), and on the local copy as a guest at 390×844 and 375×667: the Liga
      card and "Sjedni za stol." from Raspored and Rejting, Prijavi se to `/login?next=%2Fraspored`, Registriraj se to
      `/signup?next=%2Fratings`, the sheet fits 375×667. **Not checked**: the sheet from a tournament's Prijavi se (the
      local copy has no tournament open for sign-ups; the same sheet with the tournament's first sentence) and real
      phones.

83. **Vrijeme partije: the match ends when the time is up, with no 2 minutes after it** (your report of 5.11. from the
    tournament: the time ran out at Kolo 1's table 3, "partija se zaledi i sve stoji"; then "after time is up
    automatically finish the game don't wait for 2 minutes"). Replaces #69's grace for a hand being entered.
    - **What happened on 5.11.**: Zelinčani – Vlažna uzbuna's time was up at 19:11:13 at 709:627. The server waited
      the 2 minutes of #69 for a hand whose entry had started in time, and the board showed "Vrijeme je isteklo…" with
      no button and no countdown, so the table looked frozen. At 19:12:33 a manual 300:300 hand on the admin's
      scorepad took it to 1009:927 and it was finished as a win to 1001. The winner and the difference (82) are the
      same as a close by time would have given; it is stored without time_expired.
    - **Now**: at the deadline the match closes with the score entered then, on the first read after it (the board
      asks a second after the deadline and every 5 s from then on; the tournament's pages and the attention check
      close it too), and the board moves on to the next match or Kraj kola. A level score still plays one more hand.
    - **A hand being entered when the time runs out doesn't count**: the server refuses a player's hand after the
      deadline unless the score was level, and Spremi then takes the phone back to the board, which follows the
      closed match. The 5-minute warning says so ("…a igra koja još nije spremljena ne računa se."). The phone no
      longer sends when the entry started (entry_started_at, which the server now ignores).
    - **The admin's hands still don't depend on the time** (corrections after the night), and the admin's scorepad now
      shows the winner of a match closed by time; it showed none, since nobody had reached 1001.
    - **Checked**: unit tests (525), new database tests (`npm run test:db`, run on 5.11.: a match a second past its deadline closes
      with the team ahead winning and opens the second match on a fresh clock, one still running stays open, a hand
      after the deadline is refused, a level score takes one more hand that ends it, the admin's scorepad shows the
      winner), tsc, lint, and on a local copy in the browser: the board at 709:627 went to Meč 2 od 2 about 2 s after
      its deadline, and Spremi pressed after the deadline in Korak 3 led to Kraj kola with the hand not counted.
      **Not checked**: the Vercel preview and real phones.

84. **A finished match left without a winner: a warning, not a refusal** (your note of 07.11.: "I don't want for it to
    be refused but put modal warning. Sometimes that edit is needed.")
    - **Before** (4a84639): a change of a finished match's hands that left both teams under the threshold (or level
      after Vrijeme partije) was refused with "Meč bi ostao bez pobjednika (…)".
    - **Now**: the server answers such a change with 409 and code `no_winner` and saves nothing; the scorepad (the
      computer's dialog, the phone's sheet, as Obrisati kolo? and Obriši igru) shows **Meč ostaje bez pobjednika?**
      with the score it would have. **Spremi svejedno** (or **Obriši svejedno** for a delete) sends the same change
      again with `allow_no_winner=1`, and it is saved: the match then counts for neither team, and the round's wins,
      the standings and, when the round's outcome changed, the ratings are recounted as for any other change.
      **Odustani** closes the warning and keeps the entry, the hand sheet or Ručni unos as they were.
    - **Not changed**: moving the win to the other team, or correcting a match that already had no winner, asks
      nothing. The players' own scorepad isn't affected (it never edits a finished match).
    - **Checked**: unit tests, the db test (the warning keeps the round as it was; confirmed, the match is 860:640, the
      round 1:0 and still a win in the standings), lint, tsc, build, and on a local DB the delete of the hand that took
      a 2:0 table's first match over 1001: the warning, Odustani (nothing changed), Obriši svejedno (860:640, Bez
      pobjednika), at 390×844 and 1280×800. **Not clicked through**: the step-by-step correction (Ispravi korak po
      korak) and Ručni unos reaching the warning; they use the same call as the delete.

85. **Vidljivost slike only behind the photo** (your request of 07.11. with a screenshot of the Ekipa page: "moramo
    maknut ovo na mobitelu vidljivost ekipe a bome i na desktop pregledu. Vidljivost ekipe se uređuje klikom na sliku,
    ne mora biti poseban gumb za to, uzima previše mjesta na ekranu… Isto vrijedi i za profilnu sliku i za sliku tima.")
    - **Gone**: the "Tko vidi sliku ekipe · Vidljivost ›" card under the team's header on the phone, the "Tko vidi
      sliku" row in Podaci on Moj profil's phone page, and the "Tko vidi moju sliku" card in Moj profil's third column
      on the computer. They took a block of the screen each only to open what the photo itself opens.
    - **Where it lives now**: tapping or clicking the photo (or Dodaj sliku). The phone's sheet already carried the
      choice for both a player and a team; the computer's dialog carried it for a team, and now carries it for a
      player too, under the file drop zone.
    - **Blocked by the admin**: the two cards also explained the block on the computer, so the photo stayed dead there.
      Now the photo opens on the computer as well and the dialog shows only the note and U redu, as the phone's sheet
      does.
    - **Checked**: tsc, lint, and in the browser on a local copy: Moj profil and Ekipa on a 375 px phone and on the
      computer (the sections gone, the sheet and the dialog carrying the choice, a pick saved with no error, and the
      blocked note in the computer's dialog). **Not checked**: the Vercel preview and real phones.

86. **Organizator: a third role, and a foundation for the ones after it** (your request of 07.11.: "Dodavanje
    kreator user-a… Kreator može kreirati turnire dodavati ekipe i uređivati ekipe. Ne smije brisati ni uređivati
    tunrire koji nisu njegovi. Ono želim da on može uređivati i voditi turnire… Dodaj opciju za dodavanje kreatora
    tamo gdje se dodaje i kao admin", and then: "ovo nije jedina rola koju cemo uvest bit će ih još u budućnosti pa
    želim odmah sada napraviti podlogu koja je jednostavna brza i da radi… fokus samo na kod". The name was settled
    as **ORGANIZER / Organizator**, and after three rounds of questions the foundation as a **map in the code**, not
    RBAC tables: "idemo s mapom u kodu".)
    - **Why no tables**: a permission in a table has to be written into three databases (the local copy, the Neon
      preview, production) and drifts between them; a permission in the code is one line in a diff, is type checked,
      and is the same everywhere a build is. You said the redeploy on a new right is no obstacle. Speed was never the
      argument and isn't claimed as one: permissions ride along with the login's query either way.
    - **Three layers, kept apart.** A capability says WHAT (`_lib/auth/permissions.ts`), ownership says WHOSE
      (`_lib/auth/ownership.ts`), privacy says HOW MUCH of a player's data is seen (`_lib/players/privacy.ts`).
      Mixing any two into one check is what made `useAdminPhone` ambiguous, see below.
    - **A new role costs one line**: its entry in `BY_ROLE`. No route and no screen is touched. `rolesOf()` in
      `_lib/auth/roles.ts` is the only place in the app that reads `player_role`, so several roles per player would be
      a change to that one function.
    - **What an organizer may do**: Novi turnir; edit, run and (until #99) cancel **their own** tournament (its Kolos, Skica,
      Objavi, tables, results, sign-ups, arrivals, Isključi); make a team and edit any team; the Igrači directory
      with names, teams and phone numbers. **Not**: delete a tournament (only Otkaži — a tournament carries results
      and ratings; since #99 not Otkaži either), touch anyone else's tournament, the league (Novo kolo, Upravljanje ligom, nights, Datumi),
      delete a team, Zabrani novu sliku, usernames / emails / birth dates, editing or deleting a player, giving a
      role, Sponzori, Burza moderation, Rejting.
    - **Ownership**: `Tournament.created_by`, written once when the tournament is made and never changed. The
      tournaments made before this are `null`: nobody owns them, so only an admin touches them. Two owners later
      would be a join table and a change to `canManageTournament` alone.
    - **The guards**: `requireCan(req, cap)` beside `requireAdmin` (which stays and means "only ADMIN"); ownership is
      a second check inside the handler, because the write services take no viewer — `refuseUnlessMine` for a
      tournament, `refuseUnlessMyTable` / `refuseUnlessMyHand` for the scorepad, which get only a round or a hand id
      and look up what it belongs to. `getAdminTournament` refuses by itself, so every read is covered for free.
      `__tests__/adminGuards.test.ts` now also scans that every `requireCan` handler under a tournament, a table or a
      hand checks whose it is.
    - **Four things found before the code was written**, which changed the order of the work:
      1. `errorResponse` had no 403 branch, so an ownership refusal would have been a logged 500. `ForbiddenError`
         and that branch came first.
      2. Tournament reads funnel through `getAdminTournament(id, viewer)`, but the writes take no viewer, so the
         guard had to go in the routes, modelled on `refuseIfFinished`.
      3. `useAdminPhone` meant two things at once — which layout, and whether you are allowed — at 16 places. It is
         now `useManagePhone(cap)` (layout + the screen's own capability) and `useCan(cap)` (permission). Without the
         split an organizer would have got Večer lige, Upravljanje ligom and Novo kolo.
      4. The admin switch existed twice with different saving (the computer's panel on Spremi, the phone's at once);
         changing only one would have sent `is_admin` and quietly overwritten the role.
    - **The scorepad** (`admin/tables/[roundId]`, `admin/hands/[kind]/[resultId]`) had no path to a tournament at
      all; without it an organizer couldn't run their own turnir. `TournamentRound` already has an index on
      `round_id`, so the lookup is one indexed read.
    - **Rola instead of a switch**: "Uredi osobne podatke" (computer) and Rola (phone) now pick Igrač / Organizator /
      Administrator — one column, one field, and room for the next role. The API takes `role`; `is_admin` is gone
      from the request. The old rules still hold: you can't take your own admin role, and the last active admin stays
      one (every change away from ADMIN counts as a demotion).
    - **The role is public, on purpose**: `is_admin` used to be in the private part of a player's data, seen only by
      an admin. The label on a profile needs it, so `role` is in the public part — every logged-in player sees who
      runs the league and who runs tournaments. `RoleTag` draws it beside the name on Moj profil and on a player's
      page, on the phone and on the computer (it had it on neither before); a plain player gets no label.
    - **Scaled down from the plan**: `ban.manage.own` was going to let an organizer ban a sign-up on their own
      tournament, but **Zabrana prijava is league wide** — the API takes no tournament — so bans stay the admin's
      until a ban can be tied to one tournament. The capability exists in the map and is the admin's only.
    - **Found on the deployment, not in the code**: the phone's bottom bar (`AdminTabBar`) listed all six screens for
      anyone who got it, so an organizer saw Večer, Rejting and Sponzori — tabs leading nowhere they may go. Its items
      now carry a capability each, as the computer's menu does. And `/` had no home for them (Večer lige is the
      league's), so a phone that runs tournaments but not the league opens on their Turniri — the screen their bar
      starts from, no new screen.
    - **Not migrated**: the other 54 `requireAdmin` routes an organizer may not reach anyway (the league, players,
      sponsors, ratings) stay as they are, as planned.
    - **Checked**: 537 unit tests (new: the capability map, ownership, the three privacy steps, the public role, the
      role tuple, the 403 branch, and the route scan for ownership), tsc, lint, and on a throwaway Postgres loaded
      from a copy of the schema: the migration chain rebuilt from empty gives exactly the schema ("No difference
      detected"), the enum reads `{ADMIN,ORGANIZER,PLAYER}`, and with a real organizer, a second organizer and an
      admin — `created_by` written on Novi turnir, an organizer refused (403) on another's and on an ownerless
      tournament for both reading and writing, an admin allowed everywhere, and Turniri listing only the organizer's
      own. **Not checked**: the screens in a browser, the Vercel preview, and a real phone.

87. **Obriši kolo on every Kolo, not only the last** (your screenshot of the Kola list with four "Čeka" Kolos and a bin
    only on Kolo 4: "DODAJ BIRSANJE PORED SVAKOG KOLA", then "WARNING AKO SE BRIŠE KOLO KOJE JE VEĆ KREIRANO")
    - **Why it was only the last one**: a Kolo is paired from the results of the ones before it, so deleting one from
      the middle and leaving the rest would keep pairings that were never earned.
    - **The rule now**, which keeps that true and still puts a bin on every row: what happens depends on whether the
      Kolo is **made** (has tables — a draft or published).
      - **Not made, and nothing made after it**: it is only a line in the plan. It goes, the Kolos after it move up a
        number, and the tournament has one Kolo less. Nothing is deleted. In your screenshot — four Kolos, none made
        — deleting Kolo 2 leaves three.
      - **Made**: it takes **every made Kolo after it** with it, because those came from its results, and the
        tournament ends with the Kolos before it.
    - **One Kolo always stays**, so a made Kolo 1 can't go (the tournament would have none).
    - **The warning**: the confirmation says what this Kolo is (still to come, a draft, out, being played, played),
      names the Kolos that go with it ("Brišu se i kola 3, 4, jer su složena po rezultatima ovog."), and ends with how
      many Kolos the tournament is left with. Results are only deleted when someone has actually sat down at one of
      the tables that go; only then does the sheet show the warning triangle and read "Obriši s rezultatima", and only
      then does the request carry `?rezultati=1`.
    - **Where**: `koloRemovalOf(rounds, n, kolos)` in `_lib/tournaments.ts` replaces `lastKoloRemoval`, and carries
      `alsoGo` (the Kolos that go with it), `rounds` (what is left) and `resultsGo`. On the phone every row of Kola has
      its own bin; on the computer the bin in the header deletes the Kolo that is open, which is the same thing with
      one Kolo on screen at a time.
    - **Changed the same day, after you saw it** (screenshot of Kolo 1 "Uživo" with no bin: "Želim moći birati i kolo
      u bilo kojem statusu. Kada brišem kolo koje nije u statusu 'čeka' dolazi mi modal neki jesam li siguran koje su
      posljedice."): the first rule set the plan to `n - 1`, so a made Kolo 1 could never go (the tournament would
      have none). The rule is now **the tournament is always one Kolo shorter**, whichever Kolo goes, and the Kolos
      after it move up a number. What is *deleted* is unchanged: this Kolo's tables and those of every made Kolo
      after it. So deleting Kolo 1 while it is being played clears what was played and leaves the plan one shorter,
      ready to be made again — and the bin is on every row whatever the state.
    - **The modal**: every bin asks first. A Kolo nobody has made yet gets the plain bin icon; **anything else** — a
      draft, tables out, being played, played, or a Kolo that drags a made one with it — gets the warning triangle and
      a sentence per consequence. "Obriši s rezultatima" and `?rezultati=1` stay only for the case where someone has
      really sat down at one of the tables that go.
    - **Who may**: the same as every other change to a tournament — an admin on any, an organizer on the ones they
      made (`requireCan("tournament.manage.own")` then `refuseUnlessMine`, DECISIONS #86).
    - **Checked**: unit tests for the new rule (nothing made, a draft, one out, one being played, one played, a middle
      Kolo with two made after it, Kolo 1 live, Kolo 1 with two played Kolos after it, and the warning sign), tsc on
      the files of this change, lint.

88. **Korisničko ime je javan podatak** (your request of 07.11.: "PORED IMENA I PREZIMENA DODAJ I USERNAME DA VIDE
    DRUGI IGRAČI USERNAME MORA BITI VIDLJIV I DOSTUPAN", and on the league box of Početna: "ne da piše ime ekipe, nego
    da piše kao i za mene et i onda username"; changes #40 and the username parts of #20, #46 and #49).
    - **The rule**: the username leaves the private tier of `_lib/players/privacy.ts` and joins the public one, beside
      the name, "Neaktivan" and the role. Your three answers set the scope: **everywhere** in the app, **searches match
      it too**, and **logged-out visitors of the public pages see it as well**. Private are still the email, the birth
      date and Pušač (the player themselves and admins), and the phone number (those two plus an organizer, #86).
    - **Why**: the username is how a player is known in the league and how the admin finds them when adding them to a
      team ("Po ovom imenu te administrator pronalazi kad te dodaje u ekipu.", #46). Hiding it made a player's page
      show two rows and a lock, and left the handles the design had drawn (13e) out of the team cards.
    - **What that removed**: `rosterUsername` is gone and `rosterView` only sorts the roster into Croatian name order;
      `PlayerPublicResponseValidation` carries the username; `TeamMemberValidation.username`, `TeamOverviewPlayer`,
      `RatingRow`, `EntryPlayer`, `MyLeague.players` and `DirectoryMember` all have it as a required field, so a
      response that forgets it fails validation instead of quietly dropping the handle.
    - **Where it shows now**: "Korisničko ime" is the third row of Osobni podaci on **every** player's page (the lock
      note under it now names what is left private: "Email, mobitel, datum rođenja i Pušač vidljivi su samo igraču i
      administratorima."); the **Početna · Liga** card and **Raspored** put `@username` under each player of the team
      (your own row keeps "(ti)"); the team cards of Moj profil and a player's page show the handle on the chip with
      the full name on hover (design 13e, finally); the Team page's second line is `@username` for everyone, not only
      for you (`rosterSubline` was already written for it); **Rejting**'s detail opens with "@username · ekipa · N
      rundi"; a round's teams and a tournament's entries carry it, for visitors too.
    - **Searches**: Rejting's search and the teammate search of Prijava ekipe (`searchTeammates`, now `username
      contains` beside the names) match a handle, and that sheet says "Ime ili korisničko ime suigrača" with the handle
      under each hit. The admin's Igrači and Ekipe searches already did; an organizer now gets usernames there too.
    - **Left as it was**: the Burza keeps the author's name without a handle (the board is one line per ad), and a
      finished round's **Tko igra ovu rundu?** stays the admin's — the reason is no longer the usernames (#49) but the
      screen itself, whose button confirms who played, and only an admin may save that (`saveLineup`).
    - **Checked**: `npx tsc --noEmit` clean, `npm test` 536 tests green (the privacy, permissions, profiles, directory
      and ratings tests now state the new rule), and the screens walked through on the dev server as two accounts.

88. **Otvorene prijave: a tournament you can join while it is played** (your request of 07.11.: "želim imati mogućnost
    otvorenog turnira da se ljudi mogu prijaviti tokom cijelog turnira. Ali ne mogu se prijaviti kad počne zadnje
    kolo… čim se ekipa prijavi da automatski uđe u sljedeće kolo… da bude za neke turnire gdje se igra u kafiću i sad
    neko uskoči", then: "admin/organizator ima mogućnost dodavanja ekipa dok turnir traje isto kao i prije turnira")
    - **The switch**: Podaci gets **Prijave · Do početka / Cijeli turnir**, beside Iduća kola, which it is modelled on.
      `Tournament.open_signups`, false by default, so every tournament that exists keeps working exactly as before.
    - **Do početka** (as until now): the start time's switch closes the sign-ups for good.
    - **Cijeli turnir**: the start time still decides who is present (the teams that didn't press Tu smo go inactive,
      the confirmed waiting teams come in) — it only stops closing the sign-ups. They close by themselves the moment
      the **last Kolo is made**, a draft counting, which is the line Tu smo · Želimo uskočiti already stops at
      (LAST_KOLO_MADE). Your answer: that line, not the publishing of the last Kolo.
    - **A team that signs up while the tournament runs counts as present** (your words: "ako su se prijavili
      podrazumijeva se da su tamo"): the entry is written arrived and active, so the next Kolo's draft pairs it
      without anyone pressing anything. Full tournament: it goes on the waiting list **confirmed**, so it comes in by
      itself as soon as a place opens (fillPlaces) — your answer, the waiting list stays as it is.
    - **Dodaj ekipu is the same**: the admin's and the organizer's Dodaj ekipu works during such a tournament, on the
      phone and on the computer, and the team is in (or waiting) at once, marked arrived by the admin.
    - **A draft already made**: the team joins the first Kolo that is **made after** it comes in. If the next Kolo's
      draft is already standing, the app marks that draft stale, as it already does when the playing teams change, and
      you choose whether to lay it out again — your answer, "pitaj me svaki put". With Automatska kola there is no
      such window: the Kolo goes out the moment it is made.
    - **Kolo 1**: "Prvo zatvori prijave, zatim složi Kolo 1" does not apply to an open tournament — it would never be
      able to start. Kolo 1 is made from whoever is here, and the sign-ups go on.
    - **The Prijave switch still wins**: the admin can close the sign-ups of an open tournament by hand at any time,
      and that now works while it is played too (before, the switch was refused after the start).
    - **Not changed**: the number of Kolos, the limit, the standings. A team that comes in at Kolo 4 has played fewer
      Kolos and stands lower for it; that is the tournament, not a fault.
    - **Three holes found going over it again** (your "provjeri još jednom logike u kodu"), all fixed:
      1. **Switching the setting off mid-tournament was a 500.** `Tournament_started_check` refuses a started
         tournament with its sign-ups open, and Podaci writes `open_signups` without touching `registrations_open`.
         Turning Cijeli turnir back to Do početka now closes the sign-ups in the same save (`signUpsCloseWithSwitch`).
      2. **A team signing up between the start time and Kolo 1 was not marked present.** The flag read `started_at`,
         which is set only when Kolo 1 is published, so in that window the entry was written without Tu smo. It now
         reads the day's switch (`dayClosed`), which is where "the tournament is under way" really begins
         (`joinsAsPresent`). A tournament without Otvorene prijave is untouched: the gate that refuses a late team
         still reads `started_at`, so the admin's existing "označi pa ih uključi prekidačem" flow is as it was.
      3. **The Prijave switch refused itself** once the last Kolo was made, because it shared the entry's guard. It
         has its own check now, so the admin can close the sign-ups of an open tournament at any point.
    - **Checked**: unit tests for the rules (both kinds before the start, during, at the last Kolo, with the switch
      closed, finished or cancelled; who counts as present; what switching the setting off does), tsc on the files of
      this change, lint, and on the live development app: Kolo 1 made and published without closing the sign-ups, a
      team added mid-tournament coming in REGISTERED, active and marked arrived, a closed tournament refusing the
      same with "Turnir je već počeo", and the sign-ups stopping with "Zadnje kolo je već složeno" once the last Kolo
      existed.

89. **Nedolazak za stol brže (3 / 5 / 8) i Otključaj partiju** (your message of 07.11.: "nakon što istekne 5 min i tek
    nakon 8 se dozvoli odgovor to mi je presporo… Idemo sa A, i idemo sa time da admin uvijek može otključati partiju i
    postaviti na nju custom vrijeme trajanja kod otključavanja").
    - **The timings are rescaled, the three steps stay**: the question is up 3 minutes after the Kolo goes out, the
      answers work from 5, the skip is at 8 (`NO_SHOW_ASK_MS`, `NO_SHOW_UNLOCK_MS`, `NO_SHOW_SKIP_MS`). Alternatives I
      put to you: a 90-second pending answer with an undo instead of the lock, and making the times a setting of the
      tournament. Reason for the plain rescale: the two minutes between the question and the answer are the whole guard
      against an impatient answer, and nothing else in the flow has to change; the dead time falls from 10 minutes to 8
      and, more importantly, the question reaches the phones while people are still looking at them.
    - **Otključaj partiju is on every closed table of a tournament** (your answer: "Svaki zatvoreni stol"), on the admin
      scorepad where the result is corrected anyway, with the reason it is locked written above it: Nedolazak,
      Preskočen, Vrijeme isteklo or an ordinary Gotovo. The organizer has it on their own tournament, as they already
      have Isključi / Vrati (#86). A league table is never locked by an answer and is corrected by entering games, so it
      has none (your answer: "Samo turniri").
    - **The unlock undoes the lock** (your answer: "Otključavanje poništi sve"): a Nedolazak drops the 1001:700 matches
      its answer wrote, a Nedolazak or a Preskočen brings the excluded teams back into the tournament and lifts the
      app's own ban from Kolo 1 (the players' bans under it with them), and a table closed by Vrijeme partije or played
      out carries on with its last match — the finished match becomes the match being played again, with its hands, and
      the win it was counted comes off the table's score. A match an admin has since entered hands into is real play, so
      a Nedolazak unlock leaves it alone.
    - **Custom Vrijeme partije at the unlock**: the minutes the admin picks (10–45 offered, Drugo for anything from
      `GAME_MINUTES_MIN` to `GAME_MINUTES_MAX`) are written on the table itself (`Round.game_minutes`), and
      `gameMinutesOf` reads the table's own limit before the tournament's or the league's. So the match resumed here and
      every later match of that table run on it. Alternative: a deadline only on the resumed match; reason: the table's
      own limit also covers the second Partija and a game started by the players afterwards.
    - **An unlocked table says Tu smo** (`attendance = PRESENT`, the admin as the answer): without it the table would
      be open, today's, published long ago and with nothing played, which is exactly what the question asks about — the
      clock would already be past the skip, so the next read of it would close the table again. PRESENT also keeps the
      table rated (isRatedRound) and reads as "Ekipe su za stolom, igra još nije započela." in the Kolo's list.
    - **A place taken while the team was out stays taken**: the lock let a confirmed waiting team in (fillPlaces), and
      the unlock doesn't send it back out, so the tournament can hold one team more than its limit until the admin
      sorts it out. Same as Vrati (#86), which also doesn't count places.
    - **The Kolos already made stay as they are** (your answer: "Dopusti uz upozorenje"): the confirmation says so and
      the admin lays them out again if they want. Refusing the unlock while a next Kolo exists, or deleting those Kolos
      with it, were the alternatives.
    - **Checked**: unit tests for the new times and for the lock's kinds and sentences, and against a real Postgres for
      all three unlocks (the Nedolazak with its ban, the Preskočen with both teams, Vrijeme isteklo resuming with its
      hands and a new deadline), plus the whole flow clicked through on a phone-sized dev server: a locked table →
      Otključaj partiju → 20 min → the table new again with the team back in the tournament, and an expired match → 15
      min → the same match being played again with 15 minutes on it. tsc and lint clean.

90. **Broj iz Burze vide samo prijavljeni igrači** (issue #11, found by the code scan: `curl /api/burza` without a
    cookie returned every ad's `phone`).
    - **What changed**: an ad's phone number is no longer in the public answer. `toView` runs it through
      `phoneForViewer` (`_lib/burzaStatus.ts`): its author always sees it, a logged-in player sees it while the ad is
      up, and nobody who isn't logged in sees it at all. `phoneNeedsLogin` adds `phone_hidden: true` to such an ad, so
      the ad's page keeps its Kontakt card with "Broj vide igrači s računom." and **Prijavi se da vidiš broj**, which
      opens "Sjedni za stol." with `next` set to the ad (#75) and so comes back to the number.
    - **The ads stay public** (#29, #75: "only burza" stays open to a guest): the list, the kinds, the teams, the
      names, the ratings and the notes are unchanged, and a shared link still opens the ad. Only the number waits for
      a login. `listOpenPosts` therefore filters on "the ad has a number" (`phone != null || phone_hidden`), not on the
      number it shows — otherwise Burza would be empty for a guest, since an availability ad without any number is the
      one that must stay out of the list.
    - **Why not close Burza altogether**: a guest is meant to read the ads (that is what the public page is for); the
      number is what a bot would harvest. Name and rating are as public as a tournament's teams, the number isn't.
    - Not done here: `GET /api/burza` still lists every open ad without pagination (the same issue's second note; a
      separate performance ticket covers the query).

91. **Ista igra s dva mobitela: the save asks instead of counting it twice** (issue #57, found by the phone UX patrol:
    two phones at one table each entered the same hand and the match held it twice, 120 : 42 becoming 240 : 84).
    - **What changed**: the wizard remembers how many hands the board showed when it opened (`expected_hands` in the
      create request, kept in the result store, so a reload mid-entry keeps it). `createBelaResult` counts the hands
      inside the transaction that already locks the match row, and a count that doesn't match throws
      `HandsChangedWarning` → 409 with code `hands_changed`, exactly like the admin's `no_winner` warning (#87). The
      score step then asks "Je li ovo nova igra?" with what the other phone entered, in this phone's left/right order
      (it reads the match again to name the hand): **Odustani** drops this copy and goes to the board, **Upiši i ovu**
      sends the same hand again without `expected_hands`, which saves it.
    - **Why a question and not a refusal**: two identical hands in a row are possible (the same caller, the same 120 :
      42), so the app can't decide on its own. Comparing the hand's points instead of the count was the alternative;
      reason: the count is what tells "another phone saved while you were entering", whatever the points were.
    - **Who is not asked**: a hand with no `expected_hands` — the admin's scorepad (it has the whole table in front of
      it and corrects hands as it likes) and the desktop entry panel (the board is next to it and refreshes on every
      save). An edit of a saved hand goes to its own route and is untouched.
    - **Back out of the sheet**: a sheet has a history entry of its own (`overlayHistory`), so the wizard's "three
      entries back to the board" no longer holds while it is open; a save or a drop made from the sheet opens the board
      by address (`router.replace`, the same fallback the wizard already uses after a reload mid-entry). Closing the
      sheet with ✕ or the scrim counts as Odustani — the safer side, since the hand is already on the board.
    - **Checked**: a db test (the second phone's save held back, the confirmation saving it, an up-to-date board and
      the admin's hands never held back) and the whole thing clicked through on two phone-sized browsers against a copy
      of the production database: phone A saves 120 : 42, phone B's identical hand is held back with the question,
      Odustani leaves one hand on the board, a genuinely new hand from B saves without a question, and Upiši i ovu adds
      the same hand on purpose. npm test, lint, tsc and next build clean.


92. **Google se ne veže na račun otvoren lozinkom bez dokaza** (issue #59, found by the code scan: a password sign-up
    takes any email without confirming it, and `allowDangerousEmailAccountLinking: true` then hands the real owner's
    Google login to whoever registered with that email first — classic account pre-hijacking, and the squatter keeps
    the password and a live session in the account with the owner's name, rating, team, Burza ads and phone number).
    - **What changed**: the `signIn` callback decides which link is made (`_lib/auth/googleLink.ts`, a pure function
      over three facts). A Google account that was linked before opens its own player, whatever its email. An email
      nobody has makes a new player, and a row **without** a password (made by an earlier Google login, by the seed or
      by an admin) is linked by email as before — there is no password there to abuse. A row **with** a password is
      linked only to someone who can already log in to it: the player logged in with that password in this browser
      (the Lucia session cookie of the same request). Otherwise Prijava says "Račun s tim emailom je otvoren s
      korisničkim imenom i lozinkom. Prijavi se lozinkom, pa onda pritisni Prijava s Googleom…"
      (`PASSWORD_ACCOUNT_CODE`, next to the deactivated account's code).
    - **Why not just end the squatter's sessions** (the issue's smallest suggestion): the squatter still knows the
      password, so they would be back in the owner's account on the next login. The link is what has to not happen.
    - **Why not a new account for the owner instead**: `Player.email` is unique, so there can be no second row with
      that email.
    - **Who notices**: nobody who logs in with Google today — 310 of the 411 players have no password at all and the
      4 with both already carry the `Account` row. A player who signed up with a password and has never used Google
      has one extra step the first time: log in with the password, then press Prijava s Googleom.
    - **emailVerified**: set on the player when a Google account is linked (Google reports a verified email); the
      email typed at a password sign-up stays unverified, which is exactly what the rule above rests on.
    - **Edge runtime**: `googleAuth.ts` is imported by `middleware.ts`, so it must not pull in `luciaAuth` — building
      the Lucia instance reaches into the Prisma client and the middleware then dies with "PrismaClient is not
      configured to run in Edge Runtime" (seen in the dev run). The session row is read with a plain Prisma query
      instead, inside the function.
    - **Checked**: unit tests of the rule, and 13 scenarios driven against a copy of the production database through
      a temporary probe route (password account turned away, the same email in another case, a Google-made row, an
      unknown email, an already-linked account, the owner's own password session, another player's session, a forged
      cookie, a deactivated account) — all as expected; Prijava's three messages and the password login itself
      clicked through on a 390 px phone and on a desktop screen. npm test, lint, tsc and next build clean.

93. **Sakrij broj prijava: igrači ne vide koliko je ekipa prijavljeno, a lista čekanja se javlja tek pri prijavi** (the
    user's request of 11.11., designed first on the canvas "Skriveni broj prijava", then built).
    - **Setting**: `Tournament.hide_entries` (default false, migration 20261111120000_hide_entries). The form's
      *Format i prijave* gets **Broj prijava · Vidljiv / Skriven** under *Prijave*. The canvas drew it as a switch;
      the form has no switches and its other two settings (*Iduća kola*, *Prijave*) are the same two-choice track, so
      it is that track (see the design-league-patterns rule).
    - **Who and when** (`entriesHidden` in `_lib/tournaments`): only players and guests, never whoever runs the
      tournament (admin, its organizer), and only while the phase is `upcoming`. From Kolo 1 Poredak i rezultati
      lists every team anyway, so hiding the count after that would hide nothing.
    - **Hidden on the server, not only on the screen**: for such a viewer `cardView` answers `teams`, `waiting`,
      `players` 0 and `avatars` empty, and `entriesList` an empty list, with `entries_hidden: true` so the screens
      know why. A full tournament then looks open to the client as well (no "lista čekanja" pill, no "Turnir je pun",
      the button stays Prijavi se). `max_teams` stays in the answer: the limit alone says nothing about how full it is,
      and it decides the wording below.
    - **What stands where the count was**: on the navy cards (tournament page, Početna's Sljedeći turnir) a box
      **Broj mjesta je ograničen** · "Prijave idu redom. Ako je turnir pun, odmah ti javimo koji ste na listi
      čekanja." (without a limit: **Mjesta ima za sve**); on a card's light band **Mjesta ograničena** / **Mjesta za
      sve**; the computer's strip **Prijave otvorene · mjesta ograničena**. Prijavljene ekipe is left out of the page
      and /turniri/[id]/ekipe says the list shows from Kolo 1.
    - **The waiting-list sheet** (`WaitingSheet`, beside JoinedSheet): opens after any sign-up the server answers
      WAITING, also for a tournament whose count shows, since it is the same news. The team's place (1., 2.…), its
      players with the viewer first "(ti)", two steps (all places are taken; you come in by yourselves when a team
      signs off, without a notice), U redu and Makni se s liste čekanja (the page's own ConfirmSheet). The place on
      the list is shown; it doesn't tell how many teams are in.
    - **Checked**: unit test of the rule and of the request field; on a copy of production (11.11. 10:21 dump) a full
      tournament as a guest, a player out of it and a player on the waiting list on a 375 px phone (page, Početna,
      Nadolazeći card, the sheet, Makni se and signing up again), the computer's strip, the API answers of the player
      (0 / empty) and of the admin (2 in, 1 waiting), the admin form and its PATCH both ways. npm test, lint, tsc and
      next build clean.

94. **Broj kola po večeri: večer je za Potvrdu dolaska gotova kad se odigra toliko kola** (the user's request of
    12.11., after a team showed "Otišla · 0:26" long after the night had ended).
    - **Setting**: `LeagueNight.rounds_per_night` (null: the league's Kola po večeri; CHECK 1..6, migration
      20261112120000_night_rounds). Uredi večer / Dodaj večer get **Broj kola** (− n +) under Okupljanje and Početak,
      starting on the league's number; a number equal to the league's is saved as none of its own, so the night
      follows a later change in Podaci, as the times do. Vrati na zadano takes it away with the times and the place.
      A night with rounds or one that has passed stays read-only, as before.
    - **The rule** (`nightPlayedOut` in `_lib/leagueArrival`, `nightRounds` in the arrival service): the night is over
      once that many of its published rounds are finished, every table closed (`open = false`). Then Početna's
      Potvrda dolaska card is gone (`myTonight` leaves the league out), and the server answers Tu smo and Odlazimo
      with "Večer je završila.", as after 06:00. Without that, 06:00 still ends it. "Last round out" (no more Tu smo ·
      Želimo uskočiti) now counts against the night's own Broj kola too.
    - **Not changed**: the admin's switches in Novo kolo still work all night (an extra round with other teams must
      stay possible), so a switch flipped after the end still writes "Otišla · hh:mm".
    - **Novo kolo's default** (follow-up the same night, `tonightRoundsDefault` / `nightRounds` in `_lib/ui/adminTonight`):
      the night's Broj kola instead of the league's Kola po večeri; once some rounds are published, the ones still
      missing, one at least (it was always 1 since #64's change), so an extra round after the last stays possible.
      Checked on the copy: night 11.11. at 4 with 2 published offers Kolo 3–4 on the computer and the phone.
    - **Checked**: unit tests of the rule and the request field; on a throwaway copy with league 3's night 11.11. set
      to 2 rounds, a player of a team that is here sees Odlazimo while round 2 has an open table, and once it closes
      the card is gone and Odlazimo gets 400 "Večer je završila."; Broj kola saved, shown and reset on the computer
      and on the phone. npm test and tsc clean.

95. **Liga na dvije lokacije ostaje samo u Treseti** (the user's message of 14.11.: "To nam ne treba u beli").
    - **What it is**: Treseta's `feat/locations` (`LOCATIONS_PLAN.md` there): places become one shared list,
      Lokacije, and a league night can be played at two places at once, the admin splitting the teams between them
      (Podjela), each place with its own Tu smo, Kola, Skice and tables.
    - **Decision**: Bela doesn't get it. Bela's league keeps one place per night, and its place stays the three text
      fields on the league, the night and the tournament (`location_name`, `location_address`, `location_url`).
    - **For the Treseta → Bela review**: the locations commits are never on the list of Treseta work to bring here.
      In Treseta it is a difference from Bela (`BELA_SYNC.md`), Treseta only, so Bela's changes to place fields keep
      coming over there as they are mapped, not the other way round.

96. **Bela nema konferencije** (the user's message of 14.11.: "makni konferencije iz bele to nam ne treba").
    - **What it is**: Treseta's conferences (its `CONFERENCES_PLAN.md`, commits `26daef3`, `741d5df`, `49914f1`):
      groups of a league's teams, each with a colour, a dot beside the team's name, and Novo kolo pairing only within
      a conference.
    - **Decision**: Bela doesn't get them and has none of their code (no `Conference` table, no `conferenceId`, no
      dots). Bela's team chip stays `TeamChipBadge`. In Treseta they stay a difference from Bela (`BELA_SYNC.md`,
      Conferences), and they are never on the list of Treseta work to bring here, like Liga na dvije lokacije (#95).

97. **Pet promjena iz Trešete u Beli** (the user's message of 14.11.: "idemo sa implementacijom 1-5", from the list of
    Treseta work Bela didn't have; #95 and #96 say what stays Treseta's).
    - **Vrati stol** (Treseta `3ad6bb9`), **Uredi ishod stola** (`5183b95`), **Vrijeme kola** (`61aa6b7`), **ispravljeni
      meč se vraća u igru** (`467ea59`) and **Nedolazak za stol 4, 6, 10** (`86e5154`), one Bela commit each.
    - **Bela's game kept**: Treseta gives a no-show 5 : 0 per match (a Slobodna runda's score, with a stored
      `winner_side`); Bela keeps 1001 : 700 and no `winner_side` (Bela has none), so Uredi ishod's "Dodijeljena
      pobjeda", its sheet and the tests read 1001 : 700. Treseta's reopened match copies its hands with zvanja 3/4;
      Bela's copies the bela hands with their announcements, as Otključaj partiju already did (`unlock.ts`).
    - **Ispravljeni meč**: Bela already gave a match closed by Vrijeme partije to the team with more points
      (`finishedMatchWinner`), so only the reopening came over. A match closed by Završi meč that an admin's change
      leaves under 1001 for both teams goes back in play at its table with the time it had left (Vrijeme partije
      minus the time it was played), when the table is tonight's and nothing came after it (no later match with a
      hand, no next Kolo or draft of its league or tournament). Otherwise the warning names why and the admin adds
      the hands. It is for the league too, not only tournaments.
    - **Vrati stol and Otključaj partiju (#89) both stay**: Vrati stol is the one-tap way from Statusi stolova for a
      skipped or no-show table (the teams back, bans lifted, the next Kolo's draft dropped, overflow back to the
      waiting list); Otključaj partiju stays on the admin scorepad for any locked table, with its own Vrijeme partije.
    - **Nedolazak 4 / 6 / 10 replaces #89's 3 / 5 / 8**: the question at 4 minutes and Da, tu su works at once, Ne,
      nisu došli from 6, the skip at 10.
    - **Checked**: unit tests (582) and db tests (41, new attendance, tableOutcome, restoreOverflow and the reopen
      cases in finishedMatchEdit) on a throwaway Postgres; on a copy of production with a seeded tournament day, on the
      computer and the phone: Vrijeme kola on the side card, the navy card and the Kolo list; Uredi ishod giving a
      skipped table to a team (Dodijeljena pobjeda, 2 : 0, 1001 : 700); Vrati stol on a no-show table (live again,
      0 : 0); the player's question at 4 minutes with Da, tu su open and Ne, nisu došli locked until 6; deleting the
      deciding hand of a finished match reopened it at 600 : 400 with 20 of its 35 minutes left.

98. **Liga na dvije lokacije dolazi u Belu** (the user's message of 15.11.: "pogledaj zadnjih par commitova na trešetu
    vezano za igru na dvije lokacije, želim da to preuzmemo"). Replaces #95; #96 (no conferences) stays.
    - **What**: Treseta's `feat/locations` (`0d30eb90`, `7ae6a7a9`), one Bela commit each, as in #97. Places are one
      list, Lokacije (`/lokacije`, admin; an organizer may pick or add one in the tournament form), which a league, a
      night and a tournament pick (`location_id`). A night can have a second place; Podjela puts the teams at one
      place or the other; each place has its own Tu smo, Novo kolo, Skica and Objavi on the night's shared Kolo
      numbers, its own tables from Stol 1 and its own view of Dnevni poredak. Početna gets Vaša lokacija, "Kolo 1/3"
      and the cards Sljedeći stol, Pauza, Kraj večeri and Nema zakazane večeri on every league night, one place too.
      Kola comes before Ekipe. A one-place night works as before. Plan and checks: `LOKACIJE_PLAN.md`.
    - **Migrations**: Treseta's `20261114120000_locations` and `20261114140000_locations_daily_standings` unchanged
      (the standings function's body is Bela's; the two were the same but for a comment), so the nightly sync sees the
      same migrations. Bela's own `20261114130000_night_second_rounds`. `20261115120000_locations_drop_text` comes in
      a separate commit and goes to production one deploy later.
    - **No conferences** (#96): no Podijeli po konferencijama, no dots in Podjela; Dnevni poredak's place switch shows
      only on a two-place night and a one-place night has no filter, as before.
    - **A banned team** (#73; the user: "može, ali na ekipi mora biti znak zabrane"): Podjela shows its Zabrana chip
      (`TeamChipBadge`, as Novo kolo) and the admin can still place it. Its Tu smo is refused for the ban first, also
      when it isn't placed.
    - **Broj kola per place** (#94; the user: "svaka lokacija može zasebno, ali generalno će imati isto"): the night's
      `rounds_per_night` is the first place's and the default for both; `LeagueNight.second_rounds_per_night` (null:
      the same) is the second place's, set under Druga lokacija in Uredi večer and cleared with the second place.
      `placeRounds` reads it for the last Kolo (no Tu smo / Želimo uskočiti), "Večer je završila.", Kraj večeri and
      Novo kolo's default and Kolo label at that place. A second Broj kola without a second place is refused with "Broj kola druge
      lokacije ide samo uz drugu lokaciju." (Dodaj večer and Uredi večer), not left to the database's CHECK.
    - **Checked**: unit tests (612) and db tests (70) on a throwaway Postgres: Treseta's, plus a banned unplaced team,
      the night ending at each place on its own Broj kola (Tu smo, Kraj večeri), the ban in Podjela, Lokacije's
      service, a finished match reopening when only the other place has its next Kolo, and Treseta's per-place table
      and numbering tests made to fail without the slot (from the `e2e-reviewer`'s review); `tsc`, ESLint,
      `next build`, and `seed:e2e` + `seed:verify` (16/16) with the generator writing a Location. On a copy of production (dump of
      15.11. 18:47): the migrations apply, every league, night and tournament reads the same name, address and link
      (27 rows, 4 places made), all 728 rows of every played night's Dnevni poredak are the same with two arguments
      and with a NULL place, and `migrate diff` is empty. In the browser on that copy with league 3 tonight at Buffet
      HAŠK and Lanterna: a placed player's Vaša lokacija and Tu smo, an unplaced one's Javi se adminu (Tu smo refused
      400), Podjela with a banned team, Uredi večer's Broj kola · Lanterna, Novo kolo at Lanterna (2 Kola, 24 teams,
      the banned one out), Skica A–B published as Kolo 12–13, "Stol 1 · Kolo 1/2", Dnevni poredak's Sve / Buffet HAŠK
      / Lanterna, Raspored and Lokacije.
    - **Not covered by a test** (checked by hand or left as Treseta built it): the migration's data step (the
      production copy above), how Početna feeds its evening to `homeCard`, Raspored hiding the places from a guest,
      the smoking tables and Novo kolo's saved choice per place, and Novo kolo refusing a place on a one-place night.

99. **Turnir ima Okupljanje i Početak; organizator ne otkazuje turnir i vidi brojeve mobitela** (the user's messages of
    16.11., answering three findings of the E2E suite: "turnir mora imati datum i vrijeme početka isto kao i vrijeme
    okupljanja", "Organizator može sa svojim turnirom raditi što god želi, osim brisati i otkazivati ga", "za 8
    Organizator vidi brojeve mobitela").
    - **Okupljanje and Početak are required** in Novi turnir and Podaci, and Okupljanje must be before Početak ("Upiši
      vrijeme okupljanja.", "Upiši vrijeme početka.", "Okupljanje mora biti prije početka.", as the league's night
      form says). One rule, `tournamentTimesErrors` in `_lib/tournamentDay.ts`, is read by the form and by the
      request's schema (`TournamentRequestValidation`), so the server refuses an old form or a script too. So every
      tournament has Potvrda dolaska: a team that doesn't press Tu smo by the start becomes inactive (DECISIONS #69).
      Before, a tournament without Početak had no confirmation, and a team the admin marked here read "Prvo kolo
      počinje u ." with nothing after "u". The columns stay nullable: a tournament made before keeps working (the
      copy of production of 14.11. has both times on all five), and Podaci asks for the times when it is saved.
    - **Otkaži turnir and Vrati turnir are the admin's**, like Obriši turnir: a new capability `tournament.cancel`,
      not given to ORGANIZER, guards `POST`/`DELETE /api/admin/tournaments/[id]/cancel` (403 "Nemaš ovlasti za ovu
      radnju." for the organizer, their own tournament too). The organizer's Podaci (phone and computer) shows neither
      Otkaži nor Obriši turnir (Obriši was shown and refused, the E2E suite's bug), and a tournament the admin
      cancelled shows them "Turnir je otkazan" without Vrati turnir or its hint. This replaces #86's "Not: delete a
      tournament (only Otkaži …)": everything else with their own tournament stays theirs (#83 Tko igra, fixed by
      f0a8b44, and #84 Makni ekipu are bugs against that).
    - **The organizer sees a player's Mobitel** on the player's page (Osobni podaci), as #86 promised and the server
      already sent (`privacy.ts`, `player.contact`): `personalRows` adds the row when the server sent the phone, and
      the lock note under it says "Email, datum rođenja i Pušač vidljivi su samo igraču i administratorima." A player
      still sees neither the row nor the phone.
    - **Checked**: unit tests (`tournamentDay`, `tournaments` for the schema, `permissions`, `profiles`) and the E2E
      suite's C3, C7 and B, whose tests for these three were `test.fail` or asserted the old rule: Novi turnir asks for
      both times and the server refuses a tournament without them (`c3-dolazak`), the organizer can't cancel or bring
      back and Podaci has neither button (`c7-svoj-turnir`, `c7-tudi-turnir`, B's cancel rows), and the player's page
      shows the organizer Mobitel (`c7-admin-stranice`). The suite's helpers and the generator give every tournament
      both times (23:58/23:59 where a test's tournament of today must keep Potvrda dolaska shut).
100. **Pušački stolovi: svaka večer i svaki turnir kreću ispočetka, prednost ima više pušača** (the user's message of
    20.11.: "čini mi se čak da pratiš koliko se pušače štuje između turnira, a zapravo trebaš gledati po turniru… svaki
    turnir se to za pušenje restartira… I prednost imaju oni koji ih je više u timu koji puše… neki turnir sam
    organizirao mimo lige i u sobi gdje se treba pušiti niko ne puši"). Replaces the rule of #32 and #38, and #65's
    "No smoking tables" for tournaments.
    - **The rule** (`seatRounds`, `_lib/matching/smokingTables.ts`): in every round the smoking tables, in the order
      of their numbers, go to the matches with the most smokers at the table (both teams together); of matches with
      as many, to the one whose smoking teams sat at a smoking table fewer times in this event so far; then to the
      pairing's order. An event is a league night or a tournament: nothing from an earlier one counts. Gone: the
      season's fair share, the missed nights (Propušteno) and the "hasn't sat at one tonight" tier, which came before
      the smokers. Reason: with them a team with one smoker that had missed an earlier night, or hadn't sat at a
      smoking table yet that night, took the table from a team with two or three smokers, so the smokers sat at
      ordinary tables while the smoking room held teams with one smoker, or (a spare smoking table) none.
      Alternative: keep the turns tonight before the smokers (each smoking team once a night first). Not chosen: the
      user asked for more smokers first; the turns stay, as the tie-break among matches with as many smokers.
    - What it costs: when there are fewer smoking seats than smoking teams, a team with one smoker can go a whole
      night without a smoking table while teams with two keep them (the simulation behind #32). As asked.
    - **League**: Novo kolo counts only tonight's tables (both places of a two-place night: a team plays at one).
      Pušački raspored shows tonight: Udio is "kola za pušačkim stolom večeras / kola u kojima je ekipa igrala", the
      Propušteno column is gone, and Kako se biraju stolovi says the rule above ("Svaka večer kreće ispočetka").
    - **Tournaments** have Pušački stolovi: a field under Mjesto in Novi turnir and Podaci ("1, 2" or "1-4", empty =
      none; refused outside 1-100 with "Upiši brojeve stolova od 1 do 100, npr. 1, 2 ili 1-4."), kept in
      `Tournament.smoking_tables` (migration `20261120120000_tournament_smoking_tables`: a tournament made before has
      none, as before). Kopiraj turnir copies them, as it copies the place. Every Kolo's draft (Složi, the next one
      made by itself, Automatska kola) is seated by the same rule, counting only the tournament's published Kolos,
      and its tables keep `smoking_table` and each team's smokers as a league's do, so the smoking mark shows on the
      Kola list, Početna's Započni igru and the table pages. New Pušački stolovi drop the waiting draft, which is made
      again, as a new Partija po kolu does; published Kolos keep their tables. Novi stol is not a smoking table, as in
      the league.
    - In comments the number is written "DECISIONS 100", without "#": the colour check (`tokens.test.ts`) reads
      "#100" as a hex colour.
    - **Checked**: unit (`smokingTables`: the rule, the turns and a tournament's pairs of ids; `smokingUi`: tonight's
      Udio, the field's parsing), db (`db/smoking.test.ts`, red on the code before: the league seated C-D, one smoker
      that missed last week, instead of A-B with two; the tournament's Kolo 1 had no smoking table; in Kolo 3, of two
      matches with one smoker each, E's (no turn yet) gets the smoking Stol 1 before C's (one turn), which is also red
      when the tournament's turns are left out) and Playwright (`c7-svoj-turnir`: Pušački stolovi in Podaci).
101. **Liga pamti propušteno, ali samo unutar sebe** (the user's message of 23.11. about #100: "za ligu želim da se
    pamti propušteno, Ono što ne želim je da se između natjecanja pamti… između dva turnira, između lige i turnira,
    između dvije lige… Ali na jednoj ligi želim da se pamti ko je pušio, ko nije pušio", and the answer "Više pušača"
    to: a team with two smokers and no missed night against a team with one that missed two nights of the league, one
    smoking table). Updates #100's league.
    - **The rule** (`seatRounds`): 1. the most smokers at the table; 2. more missed nights in this league, summed over
      the match's smoking teams, a team's missed nights counting until it sits at a smoking table tonight; 3. fewer
      rounds at a smoking table in this competition (tonight included); 4. the pairing's order. What is remembered is
      one competition: a league (all its nights) or a tournament. Another league's or a tournament's tables never
      count (the league's tables are read by `league_id`, a tournament's by `tournament_id`). The code before #100
      already read only its own league; what the user saw was the order (missed nights above smokers) and tournaments
      without smoking tables. Alternative: missed nights above smokers, as #32 had it. Not chosen: the user picked
      more smokers first.
    - `smokingRecords` gives every team its turns, tonight's turns and missed nights from one competition's tables. A
      tournament's Kolos all carry its date, so it has turns and no missed nights; `makeKoloDraft` reads it the same way.
    - **Pušački raspored** has Udio again ("3 / 12": rounds at a smoking table in this league, tonight included / rounds
      at a table) and Propušteno; #32's fair share stays gone, as the rule no longer uses it. Kako se biraju stolovi
      says the rule above and "Pamti se samo ova liga: turniri i druge lige se ne broje."
    - What the missed nights buy (simulated seasons: 20 teams, three with two smokers and nine with one, three smoking
      tables, 20 nights): the teams with one smoker went 108 nights without a smoking table over four seasons, against
      160 when the rule reads only the turns. With one smoking table for twelve smoking teams the teams with two
      smokers take most rounds, a team with one smoker misses most nights either way (about 18 of 24) and the missed
      nights change little. That is the cost of more smokers first.
    - **Checked**: unit (`smokingTables`: the user's example, missed nights between equal smokers, missed nights
      stopping once the team sat tonight, records of a league (a bye isn't a missed night), a two-place night and a
      tournament, and the simulation above, which is red when the missed nights leave the order; `smokingUi`: Udio and
      Propušteno), db (`db/smoking.test.ts` test 1: C, with a missed night in this league, gets the second smoking
      table before E, whose missed night was in another league, red on #100's code, where E-F got it, and red when the
      league filter is taken out of the query; Pušački raspored keeps a team whose smoker left but has a record).
102. **Otključaj partiju uvijek daje Vrijeme partije turnira** (the user's messages of 23.11., asked from Treseta: "just
    simple each unlock puts default time no matter what"; and before it, "the time I set for that match is an exception
    for that match only, the second match on the table gets regular time"). Replaces #89's custom Vrijeme partije at the
    unlock.
    - **No time to pick**: the sheet has no minutes (no 10–45, no Drugo). A match played on gets the tournament's
      Vrijeme partije counted from the unlock, and the sheet says how much ("… i traje još 35 min od sada (Vrijeme
      partije turnira)."). A Nedolazak or Preskočen table starts its match at Započni igru with the same time.
    - **A table has no time of its own any more**: the unlock no longer writes `Round.game_minutes`, it clears it, and
      `gameMinutesOf` no longer reads it, so a table an unlock gave its own minutes before this goes back to the
      tournament's (or the league's) for every match from now. The table's second match gets the regular time. The
      Kolo's Vrijeme isteklo note ("završena nakon 35 min") quotes the tournament's time too, so nothing reads the
      column any more; an old table whose match ran on its own minutes now reads the tournament's there, accepted.
      Alternative: a time per match, picked at the unlock; not chosen: the user wanted it simple.
    - The route ignores a body (an older page still sends `{minutes}`). `b-dozvole` can't send it an invalid body any
      more, so the admin is SKIP on a tournament's played table and the owners' way through is a league table (400) and
      a table that isn't there (404).
    - **Checked**: unit (`tableLock.test.ts`: the sheet's line with the minutes), db (`db/unlock.test.ts`: every unlock
      gives the tournament's 35 and leaves `game_minutes` empty; a table with its own 20 minutes from an older unlock
      reads 35 and its Kolo note says 35, both red on the code before, and its match played on ends 35 minutes from the
      unlock) and Playwright (`c5-otkljucaj`: the sheet without minutes, saying the tournament's minutes on a table given
      its own 20 first, the match ending the tournament's minutes from now; `b-dozvole`'s unlock rows).
103. **U kolo ulaze samo ekipe s potvrđenim dolaskom; kolo se slaže kad god admin hoće** (the user's message of 23.11.:
    "u kola ulaze samo ekipe s potvrđenim dolaskom, uvijek i zauvijek … ja kolo mogu kreirati kad god želim … U oba
    formata"). The bug: a Kolo 1 made before Početak drew every team in, also one that hadn't confirmed. The draft took
    the teams in, Aktivna and not excluded, and only Početak's switch makes an unconfirmed team inactive; publishing
    Kolo 1 earlier skipped that switch for good, so such a team kept being paired in every Kolo after it too.
    - **Only a confirmed team is paired, in every Kolo.** `koloTeams` (`_lib/tournamentDay.ts`) is the one rule, read
      by Složi kolo, the stale-draft check at Objavi and the admin's `next_kolo`: in, Aktivna, not excluded and arrived
      (Tu smo or Označi dolazak). Before Početak's switch has run, Kolo 1 is made from the teams the switch would leave
      playing: the confirmed teams in, and the confirmed waiting teams while there is room. A team that confirms (or
      loses its confirmation) after the draft makes it stale, so Objavi asks for Složi ponovo. With fewer than two:
      "Za kolo trebaju barem dvije aktivne ekipe s potvrđenim dolaskom."
    - **Kolo 1 whenever the admin wants**, in both formats: "Prvo zatvori prijave, zatim složi Kolo 1." is gone, so
      sign-ups open or closed, before Okupljanje, between it and Početak, or after. Opening sign-ups again no longer
      drops a Kolo 1 draft (the stale check guards it). The card says "Kolo 1 se slaže nasumično, od ekipa koje su
      potvrdile dolazak." instead of "Prijave su zatvorene: …".
    - **Objavi Kolo 1 before Početak runs Početak's switch then**: the unconfirmed teams become Neaktivna (still signed
      up; Tu smo · Želimo uskočiti or Označi dolazak brings one in from the next Kolo), the confirmed waiting teams come
      in up to the limit, and sign-ups close (not with Otvorene prijave). Before, publishing only wrote
      `arrival_closed_at`, and the switch never ran.
    - **After the start, the admin putting a team into play marks its arrival**: the Aktivna switch turned on, and Ubaci
      u turnir once the switch has run, write Označi dolazak for a team that has none. Without it the computer's
      Aktivna switch, its only way to bring in a team that came late, would make a team active that no Kolo pairs.
    - **A tournament without Početak** (only ones made before 16.11., DECISIONS 99) has no Potvrda dolaska, so nobody
      can confirm: its active teams are paired as before. Alternative: require confirmation there too; not chosen,
      since nothing on the screen could then make a Kolo for it.
    - **Checked**: unit (`tournamentDay.test.ts`: who `koloTeams` pairs before and after the switch, and without
      Početak) and db (`db/tournamentEntries.test.ts`: Kolo 1 before Početak with sign-ups open, in both formats, the
      draft stale after a late confirmation, the switch at Objavi, Aktivna marking arrival so the team is in Kolo 2;
      Ubaci and Aktivna on a waiting team marking arrival after the switch and Ubaci not before it; reopening sign-ups
      keeping the draft), all four red on the code before. Playwright `c7-dan-turnira` replaces "the organizer closes
      sign-ups, makes Kolo 1": with nobody confirmed the card says why and Složi Kolo 1 is off; with sign-ups open the
      unconfirmed team is in no table of the Skica, a late confirmation makes it stale (Objavi off) and taking it back
      clears that, and after Objavi the team is Neaktivna. C7's `publishKolo1` and the Pušački stolovi test mark the
      teams' arrival first; C3's helpers already did.

104. **Noć traje do 08:00; večer, turnir i liga završavaju kad je odigrano zadnje kolo, a najkasnije u 08:00** (the
    user's messages of 24.11. about #90: "after there is no live matches on the tournament or league night after the
    last kolo … end the tournament league night … only when the last kolo is played or if the tournament noted 6
    rounds and we created 7 or more this also works", "fallback up to 8 am not 6", "let's remove the 30 min buffer",
    "I want to change up all from 06:00 to 08:00", "Treseta too"). #90: a league's last night ran past midnight and the
    team page and Ukupni poredak said "Završeno" from 00:00, since `leagueEnded` compared the end date with the calendar
    date.
    - **The night lasts until 08:00** (was 06:00) everywhere it is the league night: `NIGHT_ENDS_AT_HOUR`
      (`_lib/dates.ts`), so new rounds after midnight, Večeras, Dnevni poredak, Raspored, Burza's nights and ad expiry,
      Tu smo and Odlazimo, and a tournament's day and clock. The places that said 06:00 (#19, #73, #94 and the
      tournaments' day) now read 08:00. Treseta takes it with the nightly sync: its `dates.ts` is shared.
    - **A league night is over** when every place has played its Broj kola (every table of those Kolos closed; Kolos
      beyond Broj kola count too), or at 08:00 at the latest: `nightPlayedOut` and the arrival window, as Tu smo
      already had it, now also for Dnevni poredak's medals (before: whenever every table was closed, so also between
      Kolos).
    - **A tournament is finished** when its last Kolo is played (`tournamentPhase`, as before: the last published Kolo
      at or past its rounds and every table closed, so a 7th Kolo of six works), or once it has started at 08:00 the
      morning after its last day (`tournamentLastDay`: its date, or the night its latest Kolo was published on, below).
      Before, a tournament stopped after Kolo 4 of 6 stayed "U tijeku" for good.
    - **A league is over** ("Završeno") when its last night is over by the rule above: the end date's night, or for a
      league without an end date its last night. The server sends it with the league, so every screen reads the same.
    - **No buffer**: the user first asked for 30 minutes without a live table after the last Kolo, then dropped it.
      Nothing is stored: everything is read from the tables, so until the last 08:00 check a match the admin reopens
      or a Kolo published after the end makes the night, tournament or league live again; after it only a new Kolo,
      and only for a tournament (a night after its 08:00 and a league after its last night stay over). **Publishing a Kolo always reopens a tournament**, also after its day (the user, 24.11.: "opening a kolo
      always reopens a tournament but the 8:00 stay as the last line of check"), as #77 had it: its last day is its
      date or the league night its latest published Kolo was published on, whichever is later (`tournamentLastDay`,
      `lastPublishedAt`; a draft doesn't count), and 08:00 after that is the last check. A Kolo after the tournament's
      day has no Jesu li … za stolom? and no skip at 10 minutes (they read the tournament's own day); Vrijeme partije,
      the next Kolo's draft and Automatska kola work as on the day, and an Automatska kola Kolo moves the last day
      again. Tables still open at 08:00 stay unplayed and don't count, as unplayed tables never did.
    - **Checked**: unit (`createRoundDraft`, `leagueArrival` and `tournamentDay`: the night, Tu smo's window and a
      tournament's day until 08:00; `tournaments.test.ts`: finished at 08:00 the morning after, a 7th Kolo of six;
      `leagueArrival.test.ts`: `tonightOver` between Kolos, after the last, a Kolo beyond Broj kola, two places;
      `profiles.test.ts`: #90 at 03:45 and after the last night played out) and db (`db/leagueEnded.test.ts`: a league
      whose last night is tonight ends after its last Kolo, not between Kolos, a 3rd Kolo of two keeps it, two places
      need both, an earlier night played out doesn't end it, on a fixed night and clock: 03:45 after the last night,
      the #90 moment, whenever the test runs), red on the code before; the db test also red with `leaguesEnded` reading
      the calendar day instead of the league night. `leagueIsOver` (a list read the evening before, past 08:00) and
      `nightMedalsUp` (no medals tonight while the nights load) are unit tested. A Kolo published after the day
      (`tournaments.test.ts`: active until 08:00 after its night, a later draft doesn't count, the night rule of the
      last day at 01:30 and 08:00) is red on the code with the date only. The 7th-Kolo test of six pins what
      `tournamentPhase` already did (green before). The tests that took a date and "today" (directory, profiles,
      standingsMovement) now take `ended` worked out by the same rule from the same dates, with the same asserts.

105. **Ne, nisu došli ostaje odmah, a zatim Javi organizatoru** (#60; the user's messages of 24.11.: "after the nisu došli
    is selected a new modal needs to pop up for the players 'javi organizatoru'", "not the other way round", "comes only
    with the mobile phone and text"). #60 asked whether one player's Ne, nisu došli should stay final at once, or wait
    for the other team or the organizer. It stays as it is: the first answer counts, 1001 : 700, the other team out
    (in Kolo 1 with a month's ban).
    - **Javi organizatoru**: right after Potvrđujem, nisu došli, the phone that answered shows a sheet over the
      tournament's page: "Nedolazak je upisan: X ispadaju iz turnira. Javi organizatoru turnira da X nisu došli za Stol
      n.", the organizer's mobile as a number to call (tel:), and Zatvori. No Nazovi or WhatsApp buttons, no message
      written for them. A mistake is the organizer's to undo with Vrati stol (#97).
    - **Only for the team whose answer it was**: the answer's response for a no-show now says `mine` (the table went to
      the viewer's team). A team the other team declared absent first gets NO_SHOW back for its own Ne, nisu došli too,
      and without `mine` it would have been told to report the other team.
    - **Without an organizer's phone, no sheet**: a new tournament can't be made without one, but one made before it was
      asked for has none, and a sheet with nobody to call says nothing.
    - **Alternatives the user turned down**: a claim that waits for the other team's Tu smo or the organizer's decision
      (with the 10-minute skip held back for it), and a sheet for the team declared absent ("Greška? Javite se
      organizatoru").
    - **Checked**: Playwright `c3-nedolazak` (the sheet's text and the tel: link after the confirm, then Zatvori; the
      #85 test closes it; no sheet for an older tournament without the phone; no sheet for a team declared absent
      first), the first two red on the code before; `c3-popravci` expects `mine: true` with a no-show's answer.

106. **Slobodna runda je stol, uvijek i svugdje** (the user's messages of 24.11. about #54: "i want league and tournament
    to handle this the same way. I am ok with 1/13 logic", "I want the bye round to always and everywhere show as a
    table"). #54 (e91dae95) had made the bye no table in the league: "12 stolova" for 25 teams, no number in the Skica
    ("–"), and Večer lige counting from "0 / 12". A tournament mixed both ("2 stola + slobodna runda", "Gotovo 1 od 3"),
    and the tournament's Skica took #54's "–" from the shared component. Now one rule, the other way round:
    - **The bye's table is a table**: it keeps its number everywhere (Skica on the phone and the computer, Dnevni
      poredak's card "Stol 13" instead of decision 60's "Bez stola", a tournament's Kolo), and every
      "N stolova" counts it: 25 teams make **13 stolova** on Novo kolo, the Skica, Dnevni poredak, Večer lige and a
      tournament's Kola alike. `tableCount` (`_lib/ui/tables.ts`) is the one rule; `tablesFor` gives Novo kolo's count
      before the Skica exists, `koloProgress` a tournament Kolo's "x od N gotovo".
    - **Done from the start**: the bye is settled 2:0, so a round starts at "1 / 13 stolova završeno". It still reads
      "nije počelo" until a real table has started.
    - **What stays**: the bye's table opens no scorepad (nothing to play or unlock), and Pušački stolovi in Novo kolo are
      still picked among the real tables (one per two teams), since the bye's team plays nobody there.
    - **#54** closes as not planned: its mismatch (Novo kolo 12, Skica 13) is gone the other way, as both say 13.
    - **Checked**: unit (`ui.test.ts`: 25 teams make 13 stolova in the Skica and on Novo kolo, a published round with its
      bye counts it and its table is done; `adminTonight.test.ts`: the bye counted and done, the round not started),
      both changed from #54's expectations and red on the code before; Playwright `c1-novo-kolo` (seven teams: "Kreiraj
      1 kolo · 4 stola", red before) and `c3-kolo2` (the bye numbered 3 in Skica Kola 2, red before, and "Stol 3" in
      Poredak i rezultati, which read "Bez stola"). #54's CHANGELOG entry is gone: it never went live.

107. **Privremeno do 12 kola** (the user's messages of 27.11.: "Zasto nema privremeno na bela rejtingu?" on a Rejting
    where kmezinjo and Luka Lozušić had +305 after exactly 8 rounds, then "stavi da je oznaka privremeno do 12 kola i
    dodaj to na belu i trešetu, možeš odmah na master to").
    - **The rule** (`isProvisional` in `rating/glicko2.ts`): a rating is Privremeno while the player has fewer than
      `PROVISIONAL_ROUNDS` = 12 rated rounds (was 8). Every place that shows Privremeno (Rejting, its detail, Moj profil,
      Igrač, Ekipa) reads it from the Rejting row, so the one constant moves all of them.
    - Why: after 8 rounds a new player's rating still moves by hundreds of points (Glicko-2 starts at RD 350), so 8 rounds
      read as settled too early. Rejting's legend now says "manje od 12 kola" instead of "malo kola".
    - The same commit goes onto Treseta's `master` (the user asked for both apps at once); it is the same change, so the
      nightly Bela sync brings nothing new for it.
    - **Checked**: unit (`rating.test.ts`: 11 rounds Privremeno, 12 not; red with the old limit of 8).

108. **Redizajn, paketi 1 i 1b: gdje se platno "Belatronika — navigacija" i aplikacija razilaze** (REDESIGN_PLAN.md, the
    user's answers 1–28 of 28.11.; the 26.10. rule: the league's components win where a frame drifts, and the drift is
    written here).
    - **Bottom bar**: one `TabBar` (`_ui/sp/TabBar.tsx`) for the admin's bar and the player's, with the admin bar's sizes
      (58 px, 12 px labels, the cream pill of 56 × 30) rather than the canvas's 52 px and 11 px. The icons are MUI's
      outlined and rounded pairs (Početna, Natjecanja's cup, Zajednica's group) as in the admin bar; Blok's score sheet
      is the canvas's own drawing, since MUI has none.
    - **The tabs' header**: the title at 32 px like the Belatronika wordmark Početna already had (the canvas has 30), the
      rating chip and Moj profil (photo or the account icon) as they were on Početna; a guest's Prijava is the button
      the guest's Početna had.
    - **The top row of a page under the tabs** (answers 26–28): the canvas has Back and the title; the user added Home on
      the right. Back, the title (Bricolage 24) and Home are 44 px, as StackTopBar's were, 14 px from the edges. The
      title is the page's h1 unless the page is about one team, player, tournament or table: then the row says the kind
      ("Ekipa", "Turnir", "Stol") and the big name under it stays the h1, so the Playwright specs and the page crawl find
      the same headings.
    - **The bottom action**: the app's `PrimaryButton` (60 px, radius 18, navy) in a new `ActionBar`, not the canvas's
      58 px pill. ActionBar sticks to the bottom of a page that scrolls as a whole and closes the column of a page that
      fills the screen; on the computer it is the plain end of the column.
    - **Početni zaslon** at the bottom of Rejting, Ukupni and Dnevni poredak and Moj profil is gone (the top row's Home
      does it). Kraj kola keeps a button at its bottom that ends the round: on the phone **Gotovo**, as the canvas's win
      screens end (changed 29.11.: "Početni zaslon" under the top row's Početna said the same thing twice); the computer,
      without the top row, keeps Početni zaslon.
    - **Where Back goes**: the page stack (`useNavStack`), and with no page behind (a shared link) the page's parent or
      Početna. Two pages go to Početna on purpose: Kraj kola (its match is over, and opening the match again lands on
      Kraj kola) and the match board, whose history behind it is a hand's steps (a saved hand goes back past them, but
      the "same hand from another phone" sheet replaces its way back, so the stack would lead into the steps).
    - **Burza's Objavi** keeps its name (the computer's button and the specs use it) and moves from the round floating
      button into the ActionBar.
    - **Not in 1b**: Prijava and Registracija (the user's call of 28.11.: entry pages, not under the tabs, and Prijava
      keeps the Belatronika wordmark; they stay as they were), the scorepad's hand steps (they already end in Nazad · Dalje at the bottom, and a Home in the middle
      of a hand is risky), the admin's screens (out of scope) and a tournament's own page, whose actions live in its
      status cards until package 2 rebuilds those cards.

109. **Redizajn, paket 2a: Početna na mobitelu u tri stanja** (REDESIGN_PLAN.md answers 3, 24, 29–32 of 28.11.).
    - **The status** is one pure rule, `homeState` (`_lib/ui/homeStatus.ts`): 1 with nothing signed up (and for a
      guest), 2 with a card per competition the player is in (league teams with a night ahead, tournaments registered
      or waiting, not finished, not a past unstarted day), 3 while one of them is played: a tournament from its start,
      a league night from its first published Kolo until the team's table of the place's last Kolo is closed. Two at
      once: the one with the open table, else the tournament. An open table alone also makes it 3.
    - **No sponsors on the phone** (answer 3): HomeSponsors leaves Početna, and nothing takes its place on the phone.
      This replaces the 16.10. rule "only on the phone Početna"; the desktop Dnevni poredak keeps them and the admin
      keeps Sponzori. SponsorDailyStat stops getting the phone's views.
    - **The league's card** (answer 31): "Liga", the league's name and the team as on the canvas (the players' list
      goes), Lokacija over the row, Pozovi društvo before the day instead of Nađi zamjenu. Its date chip still opens
      Raspored (answer 29); the card itself isn't one link because it holds Tu smo and the share buttons.
    - **The tournament's card** (answer 32) is today's NextTournamentCard with Pozovi društvo added when Početna asks
      for it, before the tournament's date only (Turniri and Natjecanja show it without); the canvas's avatar beside the
      team is left out, as the card already says Prijavljeni · team with its icon. The card is no longer one big
      role="link": it is a region named by the tournament, a tap anywhere on it still opens the tournament, and its name
      is the link ("Sljedeći turnir: …"), so the buttons inside it (Tu smo, Pozovi društvo) are buttons for screen
      readers too. Everywhere the card is shown.
    - **The league night, not the calendar day**: league cards, status 3 and Sljedeća natjecanja compare a league's
      nights with the league night (the schedule's `today`, until 08:00, DECISIONS #104), tournaments with the calendar
      day; read by the calendar day, a night played after midnight looked over (found on a run at 00:35, 29.11.).
    - **Status 3's boxes read the player's table through Početna**: one read per kind, the one its 30 s tick reads again
      (#85), handed to the box; a box that read the table on its own stayed on "Vaš stol u Kolu 2 je odigran" when the
      next Kolo was out (found by the new #85 test on Početna).
    - **Status 3's blue box** is what Početna · Liga and · Turniri showed on top (the table, Pauza, Sljedeći stol,
      Tu smo, the day's card, Poredak i rezultati, Odlazimo); package 2b adds the standings and Kola under it.
    - **Sljedeća natjecanja** (answers 30 and 33): tournaments the player isn't in whose sign-ups are open now, a
      tournament being played with Otvorene prijave included (DECISIONS #88), and every coming night of the leagues the
      player isn't in that has its time and its place set, each night a row (a night without either isn't shown).
      Nearest first, three at most (the rest under Sva). The nights
      are read once per league; a tournament row says how many places are left when the count is public. A guest's
      league row opens Prijava first, as the league's pages do.
    - **Pozovi društvo on a league's card** only before the day (`nightCardInvite`): on the day Potvrda dolaska or Kraj
      večeri is there, as on the canvas. Without Nađi zamjenu on the card, Početna no longer offers it for a night whose
      last Kolo is played, the Početna part of #75 (Trebam zamjenu still offers that night).
    - **The computer** keeps DesktopHome, and a guest's computer GuestHome.

110. **Redizajn, paket 2b: Poredak i kola ispod okvira stanja 3** (REDESIGN_PLAN.md package 2; canvas PocS3cU, PocS3cK7,
    PocS3bF, PocS3bKoloA2; answer 5).
    - **The parts are the league's**: PillTabs, StandingsRows with the podium, and Dnevni poredak's PhoneRoundTables for
      a Kolo (the canvas's table cards with team photos are those cards). The data is Dnevni poredak's (`useDailyData`
      of the team's place, every 30 s), Ukupni poredak's (`useLeagueStandings`) and Poredak i rezultati's
      (`useTournamentResults`, every 30 s while played).
    - **Where it opens**: the Kolo being played (the latest with a live table), else the latest Kolo, else Ukupni
      poredak / Poredak; a tap on a pill switches, nothing scrolls by itself (answer 5).
    - **The open pill scrolls only its strip**, sideways: PillTabs used scrollIntoView, which also scrolled the page down
      to the strip when it sat below the screen's edge (Početna on a short screen), and back up to it when the next
      Kolo opened by itself while the player read the tables (found by the #85 test on Početna, 29.11.).
    - **Vaše mjesto** is the player's row in its own card, sticky over the list while the page scrolls (the canvas's
      floating card); a team not in the list has none.
    - **The player's own table** in a Kolo offers Započni / Nastavi igru from Početna's single read of the table (#85),
      as the box on top does; every other table opens its Pregled stola.
    - Its look was brought to the canvas the next day (111): small pills, one-line standings, Vaš stol.

111. **Stanje 3 Početne točno po platnu** (user's call 29.11.: "remove Poredak i rezultati, exactly match the screens
    from design"; canvas PocS3bF, PocS3bKoloA2, PocS3cU, PocS3cK7, OdlModalA/B). Phone only; the computer keeps its cards.
    - **No Poredak i rezultati on Početna**: the pills under the box have the standings and every Kolo. Turniri and the
      tournament's page keep the button.
    - **The table's card**: the small STOL chip and the Kolo next to it, now for a tournament too (its Kolo of the
      tournament's Kola, "Kolo 2/2"); each team with its initials in a cream circle with a white ring instead of the
      coloured dots; the white play circle; a 30 px Započni / Nastavi igru.
    - **Odlazimo** under every box of status 3 is the outlined button with a red ✕. At a table it reads "Odlazimo nakon
      ovog kola" and asks "Odlazite nakon ovog kola?" ("Ovaj meč igrate do kraja, a u iduće kolo ne ulazite. Odigrana kola
      ostaju u poretku."); between tables "Odlazimo" and "Odlazite?" (the league "…iduća kola večeras", the tournament
      "…iduća kola turnira"). A tournament's team now has it between its tables too, as the league's had. The canvas's
      words replace the league's "Kola koja su već objavljena ostaju kakva jesu"; Turniri's Odlazimo at a table uses
      them as well.
    - **Poredak i kola**: 36 px pills with the live dot before the name (screen readers still hear "Kolo 3 uživo"); no
      Kolo heading or live count over the tables (the pill names the Kolo); the player's own table says Vaš stol, its
      button still named Započni / Nastavi igru. The standings are one line a team: the place (the top three in medal
      colours, trophies on Ukupni poredak), the team's photo or initials, the name, the difference and the points, with
      no column labels and no wins, draws and losses; Vaše mjesto is that line in cream with the navy bar, floating.
    - **A swipe across the panel** opens the next or the previous pill (`swipeTo`, answer 5's "or a swipe"). The canvas
      shows the next panel peeking at the right edge; that carousel isn't built (every Kolo's tables would be drawn).
    - **Not changed**: the numbers on the table cards (live points in brackets, a closed table's difference over the
      round, "Završeno") stay Dnevni poredak's, as the same cards show there; the canvas's "Gotovo" and plain points are
      its mock of a one-match round.


112. **Redizajn, paket 3: Natjecanja** (REDESIGN_PLAN.md package 3; canvas N1IkoneC3, N1Uzivo, N1Zavrseno; answers 4,
    19, 21, 22; built the night of 28./29.11. without the user, questions left for the morning).
    - **One list, four tabs** (`_lib/ui/natjecanja.ts`, pure and unit-tested; `_ui/natjecanja/NatjecanjaList.tsx`):
      Tvoje · Sljedeće · Uživo · Završeno, Sljedeće first. The tab is in the address (`?prikaz=tvoje|uzivo|zavrseno`),
      so Natrag from a row comes back to it. Rows by month (Studeni, Prosinac; with the year when it isn't this one,
      `monthLabel`); Uživo by day (Danas, or Jučer for a tournament that went on, `liveDayLabel`). Sljedeće and Tvoje
      nearest first, Uživo and Završeno newest first.
    - **Which tab**: a tournament is in Sljedeće until it starts (its day today or later, the day lasting until 08:00
      as `tournamentDays` has it), in Uživo while played, in Završeno when finished or cancelled; one whose day passed
      without starting is in none. A league night is in Uživo tonight once a Kolo is out, in Završeno once past with a
      Kolo, in Sljedeće while to come with its time and its place (answer 22; tonight before its first Kolo too). Tvoje
      is Sljedeće with only the player's own (decision 4). **Exception to 104**: a league night stays in Uživo until
      08:00 even when every place has played its last Kolo, as the nights read has no "played out" field; it needs one
      (a server field) to leave earlier.
    - **The states** (outlined, white middle): Igraš (the team is in); Čekanje (on the waiting list, or full so a
      sign-up waits); Prijavi (open); **Zatvoreno** where the canvas has the date sign-ups open: a tournament has no such
      date, so closed sign-ups say "Prijave zatvorene", the app's words, and the line under the name says "prijave
      zatvorene" instead of "prijave još nisu otvorene" (answered 29.11., the user: "Keep Zatvoreno": a tournament
      gets no date its sign-ups open, so the canvas's clock chip stays out). Uživo: Stol N where the player sits now
      (also right after Odlazimo nakon ovog kola: the table is still to play), Igraš between tables for a team that
      plays, Prati for the rest (a team that left, is out or waits). The open league table names no league, so with two
      of the player's leagues played at once both say Igraš. A team the league made inactive still says Igraš, as its
      card on Početna stays. Završeno: the team's place (gold for a win), Rezultati, Otkazano. The grey states read in
      muted (faint is too light for words) and the ochre is darkened to #93590F, both for 4.5:1 on white.
    - **League nights**: no Prijavi on a league (answer 21); a coming night opens the league's standings (TEMPORARY,
      marked in the code), tonight's and a past one their Dnevni poredak. A past night says which gathering of the
      league it was ("7. okupljanje": the nights the league gathered so far, a night without a Kolo not counted; morning
      question). **Its place in Završeno says Rezultati, not "Vaše mjesto večeras: 5."**: the
      team's place on each past night would need one Dnevni poredak read a night (or a new read endpoint); left for the
      morning. Answered 29.11.: built, see 114. The line under a league says time and place (the canvas's "14/16" has no league meaning yet).
    - **Data**: what the app already reads (`useTournaments`, the league list and every league's nights, `useMySchedule`
      for the player's leagues and their place on two-place nights, `nightPlace`, the open tables); no new endpoint. The
      list waits for all of them, and says which read failed with Pokušaj ponovno. Uživo reads everything again every
      30 s, so a Kolo published meanwhile brings its league in.
    - The old `/turniri*` lists stay (answer 19); the computer keeps its Turniri.

113. **Redizajn, paket 4: Zajednica i Karta** (REDESIGN_PLAN.md package 4; canvas ZajE, ZajKarta; answers 11, 12; built the
    night of 28./29.11. without the user, questions left for the morning).
    - **The hub** keeps the Burza card as drawn without counts (answer 12), and lists Igrači, Ekipe, Rejting and Karta.
      **Igrači and Ekipe are shown only to whoever may open them** (what their pages check: `player.directory` and
      `team.edit`, an admin and an organizer today): `/players` and `/teams` send a player to Početna, and opening the
      directories to every player is a permission change for the user to make (morning question; answered 29.11.: a
      player's phone reads them, see 114). Rejting is a
      signed-in player's, Karta everyone's (a public page, `isPublicTabPath`).
    - **Coordinates** (`Location.lat/lng`, nullable, migration `20261129120000_location_coords`): read from the place's
      Google Maps link when an admin or organizer saves it (`coordsForLink`): the pin (`!3d…!4d…`) before the map's
      centre (`@…`), or a point in the address (`?q=`, `ll=`, `/search/`); a short share link (maps.app.goo.gl) is
      followed on the server, only to Google's own https addresses (a closed list of its country domains), five hops of
      four seconds at most, reading no page. A link without
      them, or none, leaves the place off Karta, and Lokacije says so ("Nije na Karti: …"). A save without the link
      keeps them; a new link replaces them. **The places saved before** get them from `npm run locations:coords`
      (a dry run; `-- --write` saves), not run against any shared database: the development and production databases
      are the user's call (morning question), until then Karta there shows only places saved again, and Lokacije
      marks every older place "Nije na Karti". Saving the same link again changes nothing (the form sends only what
      changed), so a lookup that failed is retried by the script, or by saving another link and back. Not checked
      (no network here): whether a link shared from the Maps phone app resolves to coordinates from the server; the
      script's dry run on a copy of the data would show it.
    - **Karta** (`/zajednica/karta`, public, phone only; the computer goes to Burza): no map library (a dependency would
      have gone into the shared node_modules): OpenStreetMap's tiles under the pins, Web Mercator in
      `_lib/ui/karta.ts` (fit, tiles, drag, pinch by whole zoom steps), with OpenStreetMap's credit linked to its
      copyright page. The pins are fitted between the controls on top and the card (both measured). Pins navy for a
      place with a league night coming, green for a tournament only, grey with nothing coming; a pin's name says it
      ("Caffe bar Pitanik, liga"), and a pin off the screen isn't drawn (nor tabbed to). Sve · Lige · Turniri (a radio
      group, arrows move it), Traži lokaciju (name or address, with or without č ć š ž đ), and the place's card: name,
      address, what is coming there (Natjecanja's Sljedeće rows and states; a league night at two places is at both
      unless the viewer's team is placed at one, `nightPlaceIds`), Otvori u Kartama. The card opens on the picked place,
      else the first with something coming. The rules are `kartaView`, unit-tested. Natjecanja and Karta share their
      reads (`useNatjecanjaData`).
    - **A new public read**, `GET /api/locations/map`: the places **in use** (a league, a night or a tournament) with
      coordinates (name, address, link, lat, lng), as those places are public on the nights and tournament pages; a
      place nothing uses stays the admin's. Its row is in the dozvole table. The older db test that saves a short link
      (`locations.test.ts`) now asks maps.app.goo.gl over the network when it runs (it gets nothing offline, after up
      to four seconds).

114. **Odgovori korisnika 29.11. na jutarnja pitanja paketa 3 i 4** (DECISIONS 112, 113).
    - **Igrači i Ekipe za igrače, samo za čitanje** ("Give them those pages no editing"): a signed-in player's phone
      opens `/players` and `/teams` as a list to read (`PlayersListPhone`, `TeamsListPhone`: `DirectoryPhone` with
      `player`, the top row Natrag · title · Početna, no admin bottom bar, no Pozovi igrača, no order switch, no
      Admin/Neaktivan tags, no Nova ekipa); a row opens the player's or team's page as before. Zajednica shows both rows
      to a signed-in player. An admin or organizer whose phone is in Prikaz igrača gets the same list (before: the
      "on the computer" note); in the admin's view, their own lists as before. The capabilities don't change (`player.directory`, `team.edit` stay the admin's and the
      organizer's, so the computer still sends a player to Početna, and the admin's `/api/admin/players` with phones
      stays theirs): Igrači reads a new `GET /api/players` (signed in): the active players only, name, the public
      username (#88), rating, teams, and the photo the viewer may see; no phone, role or account date. Ekipe reads
      `GET /api/teams`, already open to a signed-in player.
    - **The place on a past league night** (answer to 112's question): `GET /api/schedule/places` (signed in) gives the
      player's place on each past night they played, as that night's Dnevni poredak ranks their team (the whole night:
      both places of a night played at two places, as Dnevni poredak opens by default; one who picked a place there
      sees that place's table, so the two can differ on such a night). Who played is the table's lineup (RoundPlayer),
      else the team's roster, as Zadnje večeri and the rating count it (`ratedPlayerIds`; finished tables only, no bye
      table, as there: those never get a lineup, so today's roster would stand in for them): a substitute gets the team
      they sat in for, one who joined a team later not its earlier nights, one who left it the nights they played; on
      a night with two teams, the one with more of their tables. A night the team didn't play a Kolo of has none, and
      tonight is Uživo's. All the nights' tables come in one read (`getLeagueStandingsOfNights`: the standings function
      for every night in one query, one read of who came, the night's tables only for a tie). Završeno asks for it the
      first time it opens while Natjecanja is open and again when the night moves on at 08:00, and keeps it for the
      session. The pill says "5. mjesto" (the user's
      "# mjesto"); places 1 to 3 carry a medal in gold, silver or bronze (1st in ochre as before), from the 4th none; a
      night not played says Rezultati. A tournament's pill is the same ("2. mjesto").
    - **Okupljanje** counts the nights played (answer: yes, as built in 112).
    - **Coordinates of the older places** (answer: yes, on development and production). Development: done 29.11. by
      saving each place with its own link through the app as the admin (the same lookup the script makes):
      Caffe bar Žabac (a maps.app.goo.gl link, which resolved from Vercel's server) is on Karta; Pitanik's link is a
      text search (`?q=Pitanik`) without coordinates, so it stays off until a share link of the place is saved.
      Production gets the columns with the next deploy; its links, checked read-only: three resolve, Buffet HAŠK's
      (shared from the iPhone Maps app) leads only to the name and address (`?q=…&ftid=…`), so it needs another link or
      a lookup by address. Run `npm run locations:coords -- --write` on production after the deploy.
    - Still open then: the sign-ups date on a tournament (112's "Zatvoreno"; answered the same day, "Keep Zatvoreno":
      no such date) and when a league night leaves Uživo (answered the same day: 115). Correction
      to 112: the server does know when tonight's night is played out (`tonightOver`, DECISIONS 104: every place has
      played its Broj kola); only the nights read doesn't send it, so Uživo can follow it once that read carries it.
115. **Večer lige izlazi iz Uživo čim odigra svoj Broj kola** (the user, 29.11.: "Should a league night leave Uživo as soon as
    all its Kolos are played? - yes"; answers 112's open question, as a tournament leaves when its last Kolo is played).
    - The nights read (`GET /api/leagues/[id]/nights`) carries `over` on each night: an earlier night with a Kolo is
      over by its date; tonight's once played out by DECISIONS 104's rule (`tonightOver`): every place has played its
      own Broj kola, every table of it closed, and no Kolo beyond it still on (an extra Kolo opens the night again). A
      place of a two-place night that got no table at all (Podjela put every team at the other) doesn't hold the night
      open. Every earlier night says it too, so a page whose idea of "tonight" is a read behind at 08:00 doesn't put
      last night back in Uživo. The read adds one query only on a night with a published Kolo (tonight's tables);
      `tonightOverLeagues` answers it for several leagues at once (the places read).
    - Natjecanja: tonight's night with a Kolo is in Uživo until it is played out, then in Završeno with the gathering
      it was and the team's place (the places read takes tonight's night once it is played out); 08:00 still ends it
      when a table stays open. Uživo's red dot goes with it. Uživo's 30 s read brings the change without a reload, and
      the places are read again when a night is played out (they wait for the nights, so not twice on opening).
    - A place of a two-place night counts as playing when it has anything tonight: a team Podjela put there, or a table
      of any status (a Skica too), so a place still to publish its first Kolo keeps the night open.
    - Početna and the other pages keep what DECISIONS 104 gave them (Potvrda dolaska, the end of the season). The
      medals of Dnevni poredak too: on a two-place night where one place has nothing tonight, Sve's medals still wait
      for 08:00 while Natjecanja already shows the night in Završeno (the medals read only the tables, not Podjela;
      a rare night, left as it is).
    - Development data (the user, 29.11.: "add location and time of start so it's relevant"): Liga Srijeda (league 3)
      plays at 19:00 (Okupljanje 18:30) at Caffe bar Žabac, set in its Podaci lige through the app, so its coming nights
      show in Sljedeće and on Karta.
116. **Karta: jednostavnija karta, otvara se bez odabranog mjesta, kartica mjesta se povlači** (the user, 29.11.: "Karta je
    prekompleksna, hoću neku jednostavniju kartu"; "kad otvorim kartu, prvo mi mora pokazati cijelu kartu … ne želim da
    bude aktivan"; the card "da ima onaj mali sivi pil na vrhu … da se to može spustiti i dizati"). Changes 113's Karta.
    - **The map** is MapLibre GL (`maplibre-gl` 5.24.1, loaded only when Karta opens) over OpenFreeMap's Positron
      style: free, no key, OpenStreetMap's data, vector tiles. OpenStreetMap's own tiles (house numbers, every label)
      were the busy map; CARTO's light tiles now answer "API key required"; v6 of MapLibre was left out because its
      worker is fetched next to the module, which Next 14's bundle doesn't keep. The style is repainted in the
      canvas's warm paper (`tokens.mapPaint`: beige land, white streets, soft parks, grey-blue water, muted names) and
      road shields, footpath names and rail dashes are hidden; a layer the style lacks is skipped. Pinch and drag as
      any map app, no rotation or tilt. MapLibre's compact credit (OpenFreeMap, OpenMapTiles, OpenStreetMap) sits
      bottom right, above the card when it stands at half. A phone that can't draw it (no WebGL) says "Karta se na
      ovom uređaju ne može prikazati." The map is its own stacking context, so pins and MapLibre's controls stay under
      the search, the filter, the notes and the card; a pin is one button with the place's name (MapLibre's holder
      around it loses the "Map marker" button it makes); MapLibre's own words are Croatian (the map "Karta", the
      credit's button "Izvor karte").The hand-made Web Mercator of 113 (`fitView`, `tilesFor`, pinch by whole steps) is
      gone.
    - **Opening**: every shown place fitted below the controls, no pin picked and no card (113 opened the card on the
      first place with something coming). Changing Sve · Lige · Turniri or the search lets the picked place go and
      fits the map again; with nothing shown a small note says so ("Zasad nijedna lokacija nije na karti.", "Nijedna
      lokacija ne odgovara traženju.").
    - **A tapped pin** opens the place's card from the bottom, the pin grows, and the map moves the pin above the card
      when the card would cover it. A tap on the map away from the pins closes it.
    - **The card is a bottom sheet** with a grey handle on top. It opens at most half the screen (as tall as its
      content when shorter); the handle and the place's name pull it up to just under the controls (its list then
      scrolls) or down, and below 70 % of its half it closes and lets the place go; between half and full it settles on
      the nearer (`sheetHeights`, `sheetAfterDrag`, unit-tested). A tap on the handle moves it between half and full
      (a button, Proširi / Smanji karticu, only when the card is taller than half; a card whose rows shrank it to half
      or less is half again); Escape (wherever the focus is) and a hidden Zatvori karticu close it for the keyboard
      and screen readers.
    - **Only the competitions scroll** (the user, 29.11.: "otvori u kartama mora biti fiksno, scroll je samo za
      natjecanja"): the grip (handle, name, address) and the tabs stay on top and Otvori u Kartama at the card's foot,
      at half and at full; the list between them scrolls.
    - **What the card lists is Natjecanja for that place** (the user, 29.11.: "kod lokacije prikaz treba biti isto kao
      za natjecanja … svako okupljanje ima svoj datum … dodaj i otkazana i završena natjecanja"): the same tabs Tvoje ·
      Sljedeće · Uživo · Završeno (Sljedeće first, the Uživo dot when something is played there now, Uživo read again
      every 30 s) and the same card of month sections and rows (`NatGroupsCard`, `NatEmpty`, shared with Natjecanja),
      with the tab's rows at that place (`placeRows`; under Lige and Turniri only that kind). Every league night is its
      own row with its date, as in Sljedeće (a first build of 116 showed only a league's next night; the user turned it
      down); Završeno has the finished and cancelled tournaments (Otkazano) and the played league nights with the
      team's place, as Natjecanja · Završeno. The tab stays as picked when another place is tapped, and a new tab
      starts at its top. Tvoje on a place says "Ovdje nisi prijavljen…" when the player has nothing there. A pin's
      colour and Lige · Turniri now count what is played now (Uživo) as well as what is coming, so a place playing
      tonight isn't grey. Under Lige or Turniri, a place whose only match there ends while its card is open on Uživo
      leaves the map with its card at the next 30 s read (nothing reads again then, so it doesn't come back by itself).
    - **Tests**: the e2e fixtures answer OpenFreeMap's style with a plain background and refuse everything else from it,
      so no test reaches another site and the pins are drawn the same. Headless Chromium draws the map (SwiftShader).
    - **Development data** for it (the user: "kreiraj još turnira s nekim datumom u budućnosti … dodajem lokacije"):
      places 5–8 with coordinates (Kafić Trešnjevka, Caffe bar Maksimir, Bistro Novi Zagreb, Caffe Zvono, all "(test)")
      and tournaments 31–35 from 5.12.2026 to 9.1.2027, one at Žabac with Liga Srijeda, one full with a waiting list,
      one with sign-ups closed. The test account's team 52 can't sign up before 7.12. (a player's sign-up ban).

117. **Plava kartica Početne: jedna za ligu i turnir, po platnu 01 A** (canvas "01 A · Početna · sve plave kartice,
    grupirano", page Početna, as read 29.11.; REDESIGN_PLAN.md package 2, answers 13 and 24; the user's call of 29.11.:
    the frame was in package 2 but not built). Phone only: the computer and the admin's screens don't change.
    - **One component** (`_ui/home/BlueCard.tsx`) for a league's night and a tournament, in status 2's cards and in
      status 3's box. The state is one pure pick (`_lib/ui/blueCard.ts`: `leagueCardState`, `tournamentCardState`); the
      rules behind it stay the league's (`leagueArrival.ts`, `homeCard.ts`) and the tournament's (the day's phases, the
      arrival service), and the same APIs are called. Two shapes, as on the canvas: the night's card (title and date,
      "Liga" or the format and the name, the team, Lokacija, one box) and the table's card (STOL, Kolo, the teams or a
      line, the white round icon, the big word, Odlazimo under it). Only the title (Sljedeća večer / Sljedeći turnir
      before the day, Večeras / Turnir danas on it) and the name differ. Merged into it and gone: NextNightCard and its
      EndOfNight, LeagueArrival's boxes, NextTableCard, ByeCard, and Početna's use of NextTournamentCard, TodayCard and
      HomeArrival; `nightCardInvite` (Pozovi društvo is the "before the day" state).
    - **Before the day** (Liga 1–3, Turnir 2–3): the team's initials, its name, and on a tournament's card the chip
      Prijavljeni / Lista čekanja; Lokacija is "19:30 · Kartaš", "Okupljanje od 19:00" under it (no address) and the
      round white Otvori u kartama; Pozovi društvo under it (50 px buttons, the copy button outlined in cream). A
      tournament no longer shows Potvrda dolaska before its day (the old card had it, with a disabled Tu smo), and a
      waiting team sees Lokacija too. A two-place night that hasn't placed the team: "19:30 · Lokacija nije potvrđena",
      without the map.
    - **On the day, the same Potvrda dolaska box for both** (Liga 4–11, Turnir 4, 6, 10): "Potvrda dolaska od 19:00"
      with a waiting Potvrđujemo dolazak, "Potvrdite dolazak do 19:30" with Potvrđujemo dolazak (was Tu smo with two
      lines of explanation; the canvas has the button alone), Niste potvrdili dolazak / Otišli ste (league) / Ekipa ne
      igra (tournament) with Tu smo · Želimo uskočiti, "…ste propustili potvrdu, a zadnje kolo je već krenulo. Vidimo se
      sljedeći put!" once the last Kolo is out (a tournament: "Danas…, već složeno"), and Javi se adminu with "Lokacija
      nepoznata" in the row. Every box of the team's arrival is still the region Potvrda dolaska.
    - **Krećemo uskoro** (Turnir 9c, "standard za turnir i ligu") once the team confirmed, until its first table, for both;
      Odlazimo under it asks first ("Odlazite?"). Before the start it takes the confirmation back (the league's leave,
      which is a withdrawal then; the tournament's Ipak otkazujemo, and its leave when the start has just passed), and
      the sheet says so: "Potvrda dolaska se poništava. Ako ipak ostanete, ponovno potvrdite dolazak."; after it the team
      leaves, with the words of 111. The box "Tu ste · Ipak otkazujemo" is no longer on Početna.
    - **Between tables** (Liga 14–15b, Turnir 8, 9, 11, 12): the league's Sljedeći stol with the table just played (both
      teams with their initials, none dimmed, no line under the word), Ovo kolo pauzirate, Uskačete sljedeće kolo, Čekate
      mjesto and Isključeni in the same shape. **A tournament between its Kolos** shows Turniri's day card instead of
      01 A's Turnir 7: the user's call of 29.11. (asked, as another session had built "Turnir · čekanje stola (B)" for it
      at the same time, e8241511): STOL ?, Kolo n/ukupno, the team and "Protivnik nakon ždrijeba", the white hourglass and
      "Kolo n uskoro", a link to the tournament; Odlazimo under it as before. A tournament's tables (which Kolo it played,
      a bye, the last one) come from Poredak i rezultati, which Početna now reads once for the box and the standings
      under it, again on its 30 s tick (was the panel's own read); until that read is in, the box is the card's loading
      frame.
    - **The card's own feedback** (answer 13: Liga 5b, 8a, 8b): Potvrđujemo dolazak shrinks for a moment, goes cream and
      its tick becomes a ticked circle, and the card turns about two seconds after the press (fading in); Tu smo · Želimo
      uskočiti goes cream while it sends and the card turns about a second later. Nothing else on the card moves; with
      reduced motion only the colour changes.
    - **Where the frame wasn't clear, decided without asking** (small; say if one is wrong):
      - the change notes over Liga 1 and 3 ("Vaša lokacija · adresa u svom redu") are older than the cards drawn under
        them: the drawing wins (Lokacija, Okupljanje od);
      - Liga 11's chip says "čet 19. 11. · 19:30" and its row "19:00 ·": the card follows the others (the chip the date,
        the row the start time);
      - a tournament on its day is Turnir danas (Turnir 10 and the brief), though Turnir 4 and 6 still say Sljedeći
        turnir; its chevron and its Prijavljeni chip are on every tournament card (Turnir 10 has neither), the chip with
        the empty circle until the team confirms (Turnir 4);
      - a league's "Kolo k/n" stays out of the place's Kola published tonight (LOCATIONS_PLAN.md, decision 20), so
        Uskačete sljedeće kolo says "Kolo 2" (Početna doesn't know the night's planned count); a tournament's is out of
        its Kola ("Kolo 3/5"), and Čekate mjesto's chip is the Kolo it can come into;
      - not drawn on 01 A, kept on the night's card: Kraj večeri and Zabrana; a tournament's team whose table of the
        last Kolo is played while others still play gets the table's card with the cup and "Kraj turnira", without
        Odlazimo (a bye in that Kolo: Ovo kolo pauzirate's lines with "Kraj turnira");
      - Isključeni says the canvas's line for every reason; the tournament's page keeps the exact one.
    - **The press** stays pressed until the card's state changes (not on a read that changes nothing, such as the 30 s
      tick's), at most 10 s; the data is read again after it even when Početna has meanwhile turned to another status.
    - **Not changed**: Turniri and the tournament's page keep their cards (NextTournamentCard, TodayCard, ArrivalCard,
      GatheringRow with Karta). StartCard is shared: on the phone its chip now holds the smoking mark (Liga 13), on
      Turniri and the tournament's page too.
    - **Names that changed** (the specs changed with them): the tournament card's region is its title (Sljedeći turnir /
      Turnir danas; was the tournament's name), its name's link "Turnir danas: …" on the day; Početna's Tu smo is
      Potvrđujemo dolazak; the map button is Otvori u kartama (was "Karta: <place>"); between a tournament's tables the
      card is the link "<turnir>: Kolo n uskoro" (TodayCard's, e8241511), and the league's Pauza is Sljedeći stol (the
      canvas's name).
118. **Provjera paketa 1–4 prema platnu** (the user, 29./30.11.: "ponovo pogledaj artefakt … uskladiti sa Belatronika
    navigacija dizajnom … provjeriti playwright testove i funkcionalnosti"; done overnight in a separate worktree). Every
    frame of Početna, Natjecanja and Zajednica (PocS1a–PocS3cK7, 01 A, OdlModalA/B, N1*, ZajE, ZajKarta) was rendered and
    set beside the app at 390×844; what differed and nothing recorded was fixed:
    - **The tab title** keeps the canvas's size on a phone under 400 px: the smaller title (27 px) is only for someone
      whose header also has the Admin button (it was every player's).
    - **The Natjecanja tab's red dot** (on the trophy, every frame where the player plays: PocS3*, N1*; none in statuses
      1–2) while the player's own competition is played: Početna's status 3, which Početna writes (`liveNowStore`, kept
      per player for the page's life; the bar reads nothing itself). One writer, one rule: Natjecanja's own rows as a
      second one disagreed at a night's end (the team done, the night not) and the dot came and went. A page opened
      without Početna shows no dot until Početna is opened. A screen reader hears "Natjecanja, igraš uživo".
    - **Natjecanja · Uživo**: within each day the player's own rows first (Stol N, Igraš), then the rest, as N1Uzivo; a
      league night says tonight's teams and its place ("16 ekipa · Caffe Zvono"): the nights read carries `teams` on
      tonight's night once a Kolo is out (the teams at its published tables, the bye not counted; null on other nights
      and on a night at two places, whose row names one place). The live corner of
      the date tile is the canvas's 16 px rounded square (it had shrunk to 12 px under border-box).
    - **Početna, status 3**: a league's Kolo pills name the night's Kola ("Kolo 1", "Kolo 2", as the box's "Kolo 2/3";
      they showed the season's round number, "Kolo 22"); the pill strip scrolls the open pill inside the gutter, not
      to the screen's edge; Nastavi igru on a league's table on the phone says the table's wins ("Kolo 1/3 · 1 : 0",
      OdlModalB, 01 A Liga 13; a tournament's, where a table may be one match, and the computer keep the running match's
      points); a tournament table that ended unplayed says so on its card on the phone (Preskočen, Nedolazak,
      Dodijeljena pobjeda; it said Završeno 0 : 0; one out of time was played and keeps Završeno); places from 4th on are muted, the player's own
      navy; the UŽIVO mark on the tables doesn't pulse (no animations on Početna).
    - **Zajednica and Karta**: Rejting's row has an outlined icon; the place's card has the canvas's sizes (name 22 px,
      address 14 px, Otvori u Kartama 50 px with 16 px words); the map's credit starts as its ⓘ (it opened as a strip
      over the pins next to a short card).
    - **Left as they are** (the league's patterns, DECISIONS 108 and design-league-patterns): the 20 px side gutter of
      every phone page (the canvas has 16), MUI icons and 16 px state icons, one-letter initials on table cards, the
      48 px profile button.
    - **Also found and fixed**: Uredi večer refused tonight's night after midnight (it compared the night with the calendar
      day; DECISIONS 104's night lasts until 08:00), so the Broj kola of a night still being played couldn't change from
      00:00 and the Uživo tests broke in the 01:00 nightly run; it compares with the league night now (db test
      nightEdit, red without the fix). The admin's Datumi screen still counts by the calendar day (after midnight it
      shows tonight's night as Prošla), left for the user (a question). Status 2 with three cards or more widened the page past the phone (the hidden
      "Poveznica je kopirana" line had no positioned parent). Sljedeća natjecanja left out another league's night once
      its first Kolo is out (it is played, as in Natjecanja). The player's rating page on the phone had no page heading:
      the name is its h1 now.
    - **Tests added or made strict** (the audit's gaps): Početna between a league's Kolos (Sljedeći stol with the table,
      "Kolo 1/1" and the table's wins; no Odlazimo without a start time), Odlazimo after the start (asks, Otišli ste,
      Tu smo · Želimo uskočiti brings back Sljedeći stol), the Natjecanja tab's dot (none in status 2, there in status 3),
      the night's Kolo 1 pill, Uživo's exact Stol N, every inner page's title. Still not run in an automated run: the
      league's Potvrda dolaska on Početna, which skips from 23:50 to 08:00 while the nightly run is at 01:00 (a
      question for the user).
119. **Odgovori korisnika 30.11. na pitanja provjere** (DECISIONS 118's audit; questions numbered as asked).
    - **1. Potvrda dolaska in tests**: the release review's 14:00 run runs the Početna specs that skip from 23:50 to
      08:00 (nav-pocetna, nav-pocetna-liga, nav-pocetna-turnir) when the 01:00 nightly lists them as skipped
      (`rutine/bela-release-review.md`, step 5).
    - **2. A tournament after midnight**: Početna keeps the player's tournament of yesterday that hasn't started until
      08:00, as Natjecanja (its day lasts as the league night: `t.date >= night` in homeState and Sljedeća
      natjecanja; Početna reads it again every 30 s on that night too).
    - **3. Status 3 of a team that can't play any more**: as designed. The canvas (01 A) draws only the card (Zadnje kolo
      je počelo… Vidimo se sljedeći put, Isključeni ste, Na listi čekanja, Ekipa ne igra), which the app has (117); the
      page around it stays.
    - **4. Natjecanja · Uživo, a league team not here**: a team with Potvrda dolaska tonight that didn't say Tu smo or
      left follows the night with Prati, as a tournament's team; at its table it is still Stol N (`NatLeague.notHere`
      from the schedule's arrival). On a two-place night a team whose place has played its Broj kola follows the
      other place with Prati too: its Potvrda dolaska card is gone (myTonight drops it), so a night with a start time
      and no card for the team is one it doesn't play on any more (`notHereNight`; found in the re-review, 30.11.).
    - **5. A tournament played with Otvorene prijave**: Uživo (and Karta's place card) says Prijavi to a team not in it
      while `signups_open_now`, as Početna; one on its waiting list or out of it follows (Prati).
    - **6. Two places**: Početna shows the place at the team's own place, Natjecanja the whole night's. As it is.
    - **7. Pozovi društvo**: a league's Ukupni poredak is public to read (`/league/<id|current>/standings` in
      publicPaths and the middleware's gate; `GET /api/leagues/[id]/standings` without a login, no photos for a guest).
      The page already had Prijava for a guest. The league's other pages still need a login.
    - **8. Odlazimo once a Kolo is out**: "ako je krenulo, krenulo je". A Kolo out at the team's place tonight, even
      before the start time, makes Odlazimo a leave (Otišli ste, left_at kept), not a withdrawal of the confirmation
      (`arrivalEffect`'s koloOut; the card's sheet says the between-tables words). Before any Kolo and before the start
      it still takes the confirmation back.
    - **9. One name**: the league's and the tournament's confirm on Početna is Tu smo again (was Potvrđujemo dolazak,
      117), as on the tournament's page.
    - **10. A guest's Prijavi** in Sljedeća natjecanja opens the tournament's page. As it is.
    - **11. Datumi after midnight**: the admin's Datumi counts by the league night (tonight's night is tonight's until
      08:00), as Uredi večer's server rule (118). Moving a night counts by it too: until 08:00 a night may move to
      tonight's night, which the form offers, and the server no longer refuses it by the calendar day (re-review,
      30.11.).
    - **12.** The 20 px side gutter and the Burza card's line stay. Sljedeća natjecanja leaving out another league's
      night once its first Kolo is out (118) stays: it is in Natjecanja's Uživo then, the same on every screen.
120. **Redizajn, paket 5: Bela blok** (REDESIGN_PLAN.md package 5; canvas "Belatronika — navigacija", page Bela blok,
    every Blok frame as read 30.11.; answers 7–9, 14, 16, 18, 20, 23, 25 and 34–44 of 30.11.). Built 30.11. on the
    branch `claude/bela-blok-38eba7` and pushed to development the same day (the user, 30.11.: "Push to development").
    Phone only, but the public result pages (answer 15).
    - **Data** (migration `20261130120000_bela_blok`, additive): `BlokSeries` (MI_VI: one a player, a partial unique
      index; TEAMS: two different teams, team1 the side of whoever started it), `BlokGame` (one unfinished partija a
      serija, a partial unique index; the running score kept with each hand; winner and finished_at together),
      `BlokGamePlayer` (Tko igra: two a side), `BlokHand` (the zvanja as each side's list of points; totals always the
      server's), `Saying` with `CardSuit` and `SayingStatus`. A partija and a serija carry a random public id (16
      bytes, base64url) for their public page. A team deleted takes its serije with it.
    - **Rules** are pure and unit-tested: `_lib/blok/rules.ts` (a hand scored by the league's `computeHandTotals`, a
      partija won by `matchWinner` at the serija's target, level scores play on; Samo Bela takes one bela a hand as a
      tournament "bez zvanja"; the win screen's Zvanja, Padovi, Rušenja, Zvao adut, Štiglje of answer 20; the tally),
      `entry.ts` (Upis igre's keys, as the league's result store), `view.ts`, `device.ts` (a guest's Mi · Vi).
    - **Who may**: Mi · Vi is its owner's (another's answers "Serija ne postoji."); a team serija every player's of
      either team (answer 23; anyone else 403 "Ovo nije serija tvoje ekipe."); a new team serija only from a team the
      player is in. Every change locks the partija's row; a hand saved from another phone meanwhile asks "Je li ovo nova
      igra?" with Upiši i ovu (expectedHands, the league's HandsChangedWarning). A team partija reads itself again every
      15 s and when the phone comes back to it.
    - **Kraj partije as Završi meč**: once a side has the target with more points, no new hand, corrections still go,
      and Završi partiju in the winner's colour sets the winner; pressed on two phones, the second finds it finished.
      Mi · Vi too (note d1 has its win screen come by itself at 1001): the step lets a wrong last hand be corrected.
    - **Mi · Vi**: Kreni starts a new one from 0 : 0 and replaces the old one (answer 36; the line over Kreni says so
      when there was one). Restart clears the partija without asking (note d1), not offered on an empty one; the tally
      stays. A guest's is in localStorage; at the first Blok visit after logging in it goes to the account, every hand
      checked again (answer 42). Blok waits for the session check before it takes someone for a guest (a phone that
      never stored the user).
    - **Ekipe iz aplikacije**: the steps in the address (`?korak=moja|protivnik|postavke|igraci`), so the phone's
      Back goes a step back; one team starts at the opponent. The opponents are the teams with two players or more
      that have an account, those the team played first (latest first), then A–Ž; "3 : 4 u Bloku" counts every serija
      of the pair. Kreiraj ekipu is the tournament sign-up's Nova ekipa form, moved to `_ui/teams/NewTeamForm.tsx`
      (the invitation's words and the button are the caller's); the team joins no league (`createOwnTeam`). Tko igra
      ovu partiju? is the league's seats (`TeamSlots`, moved to `round/lineup/ui/`), the last partija's players
      suggested, else the player and the first teammate (founders first) against the opponents' first two; the
      player's own team on top in green.
    - **Blok's home**: Prvi put while the player has no serija; the unfinished partija with the latest hand in navy
      (one without a hand isn't "unfinished"), else Izreka dana; Serije newest played first; Povijest for a
      logged-in player. A team serija's row opens its unfinished partija, or Tko igra for the next one.
    - **Povijest**: chips only for a player of more than one team; "Nova serija" under each serija's first partija; a
      row opens the partija's public result.
    - **Podijeli**: the picture is drawn on a canvas (1080 × 1920, no library); Spremi sliku downloads it, Pošalji
      shares the file (else downloads it), Poveznica copies /blok/r/<id> (Ova partija) or /blok/u/<id> (Ukupno). The
      public pages show the sides' names, the score, the stats and the date, no player.
    - **Izreka dana**: everyone sees it, a logged-in player has the + (answer 41); five sayings at most waiting per
      player; a new day at midnight in Zagreb; the approved ones by approval time, the day's number modulo their
      count (answer 18), so a saying decided again takes its turn later; a deleted author's username isn't shown. The
      admin's Izreke are on the computer only (answer 40): Admin · Izreke (`/izreke`, capability `saying.manage`,
      the admin's); the phone says it is on the computer.
    - **Dodaj igrača** (answers 16, 39): on the phone's Ekipa page a player of the team searches players with an
      account and adds one; `POST /api/teams/[id]/players` lets in team.edit or a player of that team (403 "Igrače u
      ekipu dodaju njezini igrači.").
    - **Where the canvas drifts and the league's parts stay**: the top row Natrag · title · Početna and the bottom
      ActionBar of 108 (the canvas: Back only, a 58 px pill; Nova izreka an X; the scorepad's top left the Blok icon,
      here Natrag). Upis igre is the league's TeamValueBoxes, ZvanjaButtons and PointsKeypad (with a new `compact`
      size so the hand fits one screen) and Nazad · Spremi. The boards show the serija's wins as "● 3" (ScorePanel's new
      `tally`) also on Mi · Vi, where the canvas draws pips. The cup is in the winner's colour, as the frames (the plan
      said gold); "Pobjeda, Dalmatinci!" isn't drawn, it is the page's heading for screen readers. Prvi put says "dok
      ne kreneš novu seriju" (the canvas: "dok ne stisneš Restart"; Restart restarts only the partija). Nova partija
      has Nova serija first, as drawn (note c1 says the other way), and searches Nastavi seriju from four serije up.
      The opponents' "Kreiraj ekipu · Dodaj ga" row is Pozovi protivnike (answer 38). BlokSpEkipe's title "Nova serija
      gore": nothing on top, Nova serija is on the win screen (note d3). Two tokens from the canvas (`sideGreen`,
      `sideRed`) and `creamOnNavy[80]`.
    - **Shared code changed (small)**: ScorePanel `tally`, WizardParts `compact`, SignUpSheet's form and the lineup
      page's seats moved out unchanged, DesktopShell's Admin · Izreke, the capability, publicPaths and pageGate
      (`isPublicBlokPath`), the team players route.
    - **Tests**: unit (blokRules, blokEntry, blokView, blokDevice, blokRequests); db (blok.test.ts: rights, the
      partija's lock with two saves at once, the tables' constraints, sayings, the import); Playwright e2e/tests/blok
      on the world's new scenario `e2e/seed/scenarios/blok.ts` (16 players of Blok's own, in no team), rows in
      b-dozvole and the page crawl. Changed with this entry: nav-tabovi's Blok (no longer the teaser) and b-dozvole's
      `POST /api/teams/[id]/players` (a player of the team gets through).
121. **Odgovori korisnika 30.11. na dva nalaza ponovnog pregleda** (119's re-review; "1. Može 2. Ako je kliknuo
    odlazimo, a skica je kreirana ide isti flow s opomenom ili šta već ide za slične slučajeve").
    - **1. The night ends at 08:00 on the clock, also on the Sundays the clocks change.** `leagueNightString` took
      eight hours off the moment, which on 25.10. (clocks back) gave Sunday from 07:00 and on 29.3. (clocks forward)
      Saturday until 09:00, while the arrival window (`leagueArrivalWindow`'s closes, `leagueMoment`) ends at 08:00 on
      the clock: from 07:00 to 08:00 on the October Sunday Tu smo and Odlazimo said "Večeras se ova liga ne igra" and
      yesterday's tournament left Početna. It now reads the Zagreb clock's hour and steps back a day before 08:00.
    - **2. A team of the Skica that isn't here any more** (a team Novo kolo paired that took Tu smo back, pressed
      Odlazimo or was switched off in Novo kolo before Objavi): the same flow as a tournament's stale draft (71). The
      Skica (phone and computer) says so in red over Objavi, "Nakon što je skica složena, X više nije tu. Uredi stolove
      ili odbaci skicu pa složi kolo ponovo.", and Objavi is off while such a team sits at an approved round; the server
      refuses it the same way ("Skica se ne može objaviti. …", as a ban does), and nothing is published. It goes out
      once Uredi stolove moves the team, the Skica is made again, or the team is here again (Tu smo, or switched on in
      Novo kolo). Only tonight's night with Potvrda dolaska asks (`notHereTonight`); without a start time every team
      may play. One rule, `draftGone` in roundStatus.ts.
    - **A notice to the organizer, not a warning to the player** (the user: "Ne opomena igraču već obavijest
      organizatoru"): the team's Ipak otkazujemo / Odlazimo and its sheet stay as they were; the notice is for whoever
      runs the night, on the Skica, where Objavi is (the league's Skica is the admin's, `league.manage`; the app has no
      push notifications).
    - **Not made again by itself**, as in 71: the admin may have moved pairs by hand.
    - **The race**: Objavi now takes the arrivals' lock after the league's, so a team's button is either before it
      (and stops it) or after it (and is then a leave, 119.8). Nothing takes the two the other way round.
    - **Not covered**: a team that comes in after the Skica was made doesn't stop it (unlike a tournament, whose check
      compares both ways); it plays from the next Novo kolo. A team seated by Uredi stolove that never said Tu smo is
      named the same way, since on such a night only the teams that are here are paired.
122. **Početna, stanje 1: Natjecanja instead of Lige i turniri** (the user, 30.11., on a screenshot of the card: "da
    bude klikabilan gumb i da piše Natjecanja, a ne lige i turniri. I da vodi na natjecanja").
    - The card under Bela blok (PocS1a's "Lige i turniri", a plain card) is now a link titled Natjecanja, with the
      same line ("Igraj za rejting na turnirima i u ligama.") and a chevron, as Sljedeća natjecanja's rows; it opens
      the Natjecanja tab. A drift from the canvas by the user's word.
123. **Bela blok, Upis igre: nothing before Tko je zvao** (the user, 1.12.: "make all fields disabled before the who
    called the trump is selected, on the scorepad input screen").
    - Until a caller is picked, the two sides' boxes (Igra · Mi / Vi), every Zvanja key with Obriši zvanja, and the
      whole keypad with Štiglja and X are disabled and dimmed; Tko je zvao, Nazad and Spremi still take a tap, and
      Spremi still says "Prvo odaberi tko je zvao." Picking the caller turns them all on, the keypad still on the side
      it opened with (the viewer's).
    - Only Upiši igru opens it locked: a tap on a side's board on the scorepad opens it with that side as the caller
      (?zvao), and a saved hand opened for a correction always has its caller.
    - The rule is entry.ts's `entryLocked`: while it holds, pickSide, typeDigit, clearPoints, addZvanje and
      clearZvanja leave the entry as it is (Štiglja already asked for the caller), so the screen and the rules agree.
      WizardParts' TeamValueBoxes, ZvanjaButtons and PointsKeypad get a `disabled` prop; the league's hand entry
      doesn't pass it and is unchanged (its steps already start with Tko je zvao).
    - Tests: blokEntry's unit tests pick the caller before typing (they typed first, which this rule now refuses), and
      one new unit test for the lock; Playwright `blok-mi-vi.spec.ts` › Upis igre: dok nije odabrano Tko je zvao ….
124. **Every scorepad lists the newest hand first** (the user, 7.12.: "da mi se prva partija prikaže ona koja se zadnja
    odigrala … primijeni na sve skorpedove").
    - The hand list (BoardParts' HandList) shows the hand played last at the top and Igra 1 at the bottom. Each row
      keeps its number ("9.") and its totals and lead from the order played; only the order on screen turns round.
      One rule, `newestFirst` in handRows.ts.
    - It is one list, so it turns on every scorepad: the players' board (phone and computer), the admin's phone
      scorepad, Pregled stola (Dnevni poredak and the tournament table) and Bela blok (Mi · Vi and Ekipe).
    - A new hand comes in at the top (spRowIn already slides it down from above). The players' board scrolls its list
      to the top after Spremi instead of to the bottom (#107); the admin's scorepad finds the hand to show by its id
      (`li[data-hand]`), no longer by its place in the list (#102), so a corrected hand still comes back in view.
    - Tests: handRows unit tests for the order; Playwright `c1-semafor-zadnja-igra`, `c1-igrac-zadnja-igra` and
      `blok-mi-vi` check the list reads Igra n … Igra 1 from the top (`expectNewestFirst`).
125. **Bela blok: a serija and Povijest open the win screen; Podijeli without looks and without Spremi sliku** (the
    user, 7.12.: a tap on a serija opened a new partija at once, it should open the result screen of a finished
    partija where the player picks Nova partija or Nova serija; Povijest showed "a strange screen" and should show the
    same one; Podijeli needs no colours, and Spremi sliku doesn't work on the iPhone).
    - **A serija's row on Blok** (`seriesHref`): a partija with a hand in it is still played on (its scorepad, as the
      navy card); else the win screen of the serija's last finished partija (`BlokSeriesRow.lastGameId`): a team
      serija's `/blok/partija/<id>`, Mi · Vi's new `/blok/mi-vi/rezultat` (public, as Mi · Vi; for a guest from the
      phone, `deviceResultView`, for a player `GET /api/blok/mi-vi?rezultat=1`). A serija with nothing finished yet
      goes on as before. Nastavi seriju on Nova partija and the navy card keep going on (`continueHref`): they are
      there to play.
    - **Povijest** opens `/blok/partija/<id>`, the win screen with Nova partija and Nova serija, instead of the public
      result page (which stays for Poveznica). A finished partija's win screen now counts the serija as it stood when
      that partija ended (finished partije up to its `finished_at`, as its public page and Povijest's row do), so an
      older partija shows its own tally in Ukupno and under the names; the latest one is unchanged.
    - **Nova partija** there is the win screen's own: a team serija's Tko igra (the open partija if one was started,
      as before), Mi · Vi's next partija (the empty one already started, not a third). **Nova serija** is the same
      link as before, now one function (`newSeriesHref`).
    - **Podijeli rezultat**: one look (the light one; Svijetla · Plava · Krem are gone) and no Spremi sliku. A web page
      can't put a picture into an iPhone's Photos: the download (`<a download>` of the picture) goes to Files in
      Safari and does nothing in the app on the home screen (standalone), so it wasn't made to work. Pošalji shares
      the picture alone (with words beside it the iPhone's sheet may leave out Spremi sliku), and that sheet's Spremi
      sliku saves it to Photos. The picture is drawn when Podijeli opens, so the tap on Pošalji opens the phone's
      sharing at once (Safari opens it only within a tap's moment); Pošalji waits, greyed, for the picture. A browser
      that can't share a file still gets it as a download. Poveznica as before.
    - Tests: unit (blokView: the row, Nastavi seriju, Nova serija; blokDevice: the guest's last finished partija;
      pageGate: the new public page), db (blok.test.ts: the win screen's tally as of its partija, the row's
      lastGameId, Mi · Vi's result, Nova partija going on with the empty partija), Playwright
      `blok/blok-rezultat.spec.ts` (new: the row, Povijest, Nova partija and Nova serija; Podijeli with the phone's
      sharing stood in for: the picture alone, else a download) and two Mi · Vi tests in `blok-mi-vi.spec.ts` extended
      (the row's win screen and its Nova partija, on the phone and on the server); the crawl has the new page. Renamed: the unit test of the old `seriesHref` is
      now `continueHref`'s, with the same three cases.
126. **Bela blok, Upis igre: Tko je zvao and the sides' boxes on from the start (canvas A5, T3)** (the user, 7.12., in a
    canvas comment on Scorepad A5, picked over the Tko je zvao animation options: no big centred picker).
    - Before a caller is picked only Zvanja and Igra (the keys, Obriši zvanja, Štiglja and X) are off, greyed once
      as a whole (0.45, the labels too) and back to full colour over 200 ms. Tko je zvao and both sides' boxes take a
      tap, and no box is filled yet. This replaces 123's "the sides are off too".
    - A side's box with no caller makes that side the caller and the side typed (the box fills in its colour); a
      first Tko je zvao also moves the keypad to the calling side, and so does a tap on a side's board on the
      scorepad (?zvao). Once there is a caller, the other box only switches the side typed and the caller stays.
      The rules are entry.ts's `pickSide` and `pickCaller`; `entryLocked` still keeps the zvanja and the keypad off.
    - The sides' boxes are canvas T3: the name on up to two lines, the side's total as Spremi will save it (pad and
      Štiglja applied; "· pad" after the game points of a side that falls), and a strip with the game points and a
      zvanja pill, solid cream with navy text on the picked box, pale with grey text otherwise. The old Σ line under
      the boxes is gone, the total is in the box. Tko je zvao is two white 56 px buttons with a radio circle that
      fills in the team's colour with a white check, the name 14 px on up to two lines.
    - The short screens of #122 still fit the whole hand above Nazad · Spremi (checked at 375×667, 390×664,
      360×660, 375×553 and 390×844): the boxes are 156 / 104 / 76 px (full, below 720 px, below 600 px high, a
      one-line name in the lowest), Tko je zvao 56 / 44 / 36, and the compact zvanja and keys 2–3 px lower (only
      Blok uses `compact`). The league's hand entry doesn't change; TeamValueBoxes is the league's alone now.
    - Tests: unit blokEntry (a side's box with no caller picks it; the first caller moves the keypad; `zvanjaSums`,
      the pill), Playwright
      `blok-mi-vi.spec.ts` › Upis igre: dok nije odabrano Tko je zvao … (now expects the sides on and unpicked) and
      › Upis igre: dodir na stranu bez Tko je zvao ….
127. **Turnir: Pušački stolovi se biraju na Skici kola, kao na Novom kolu lige** (the user, 7.12., with a screenshot of
    the field in Novi turnir: "ovo me ne zanima na ekranu kod kreiranja već kod kreiranja kola to određujem. Želim da
    je isto kao i kod lige"). Changes #100's tournaments.
    - **Gone from the form**: Novi turnir and Podaci have no Pušački stolovi field (and its "1, 2" / "1-4" parsing is
      gone). Spremi promjene no longer touches the tables, nor drops the waiting draft for them; Kopiraj turnir starts
      without them.
    - **Skica kola** (phone: under the draft's tables; computer: under the Skica card on the right) has the league's
      `SmokingTablesCard`: the switch and a button per table of this Kolo (the bye's table is not one). Off when the
      tournament keeps no tables, with Stol 1 and 2 picked when it is switched on, as Novo kolo with a league that
      remembers none (`smokingStart`); the line under the title is the league's ("Stol 2 · 2 pušača u 1 ekipi"),
      counted from the draft's tables as they were seated (`draftSmokers`). No Pušački raspored button: a tournament
      has no rotation over nights.
    - **A change seats the waiting draft again at once**, with the same matches: `POST …/kola` with `smoking_tables`
      and no `redo` re-runs `seatRounds` on the draft's pairs (also ones the admin paired by hand), so the matches with
      the most smokers move to the smoking tables and the tables are numbered 1, 2, … again, the bye last. Kolo 1 is
      not drawn again. Alternative: Složi ponovo with the new tables. Not chosen: it would draw Kolo 1 again, and the
      user decides the tables while making the Kolo, not its pairs. Taps go to the server one at a time, the newest
      only; Objavi kolo and Složi ponovo wait for a change still on its way.
    - **The tournament keeps the last choice** (`Tournament.smoking_tables`, no migration: the column now means "as
      Skica kola left them") and seats every Kolo made after it at them: Složi Kolo N, Složi ponovo and the Kolos made
      by themselves (also with Automatska kola, which publish them at once). The league keeps its own (League.smoking_tables).
    - Tests: unit (`smokingStart`, `smokingRequest`, `smokingTableCount` (the bye's table is no button), `draftSmokers`,
      `latestQueue`: the newest only, one at a time, `settle` after the last), db (`db/smoking.test.ts`, on a draft made
      by hand: a change seats it again with the same matches and the bye last, off leaves no smoking table, Podaci keeps
      the tables, Složi ponovo uses them; red on the code before, which ignored the tables), Playwright (`c7-dan-turnira`:
      on, Stol 1 and 2, Stol 1 off, the smokers' match at Stol 2, the same pairs, the summary line, published;
      `c7-svoj-turnir`: Podaci without the field, Spremi promjene keeps the tables; `c7-svoj-turnir.racunalo`: on, Stol
      1 off and Objavi kolo without waiting, Kolo 1 published with Stol 2 the only smoking table). Changed expects: the
      first two (they set the tables in Podaci).
128. **A number is written whole, everywhere: 1890, not 1 890** (the user, 7.12., with a screenshot of Blok · Pobjeda ›
    Ukupno, "1 890 bodova +1 818" circled: "ne želim ga nigdje u aplikaciji da je ovako jedan razdvojen od ostatka").
    Changes the design's "7 284" (BlokKrajUkupno) and "1 210 prikaza" (Sponzori).
    - **Gone**: `thousands` (blok/view.ts), `groupDigits` (ui/sponsors.ts) and the `toLocaleString("hr-HR")` of the
      unfinished partija's card on top of Blok (BlokParts `OpenGameCard`). A number on a screen is the number as
      JavaScript writes it.
    - **Where it showed**: Blok · Pobjeda (Ova partija, Ukupno with its "+N", and the lines of the image Podijeli
      draws), Blok's public result, the unfinished partija's card on top of Blok, and Sponzori (the counts on the phone,
      the computer's columns and the sponsor's card). The public result's line under a name now counts its noun as the
      win screen does ("72 boda", was "72 bodova").
    - Alternatives: a thin no-break space (still splits the number), a dot as in hr-HR. Not chosen: the user wants every
      digit at the same spacing.
    - Tests: unit `wholeNumbers.test.ts` (Ukupno "1890 bodova+1818", Ova partija, the image's lines; and no file of the
      app holds a three-digit grouping, `toLocaleString` or `Intl.NumberFormat`), `sponsors.test.ts` counts ("1210
      prikaza"); both red on the code before. Changed expects: `blokView.test.ts` loses `thousands`, `sponsors.test.ts`
      loses `groupDigits` and expects whole counts.
129. **Table lists: a table being played leads with its partija's points, the partije won go grey** (the user, 7.12.:
    "samo za live mečeve bude obrnuto, a za mečeve koje su gotovi, ono kako imamo do sada"; first asked for the points
    first everywhere, then for this after the screenshots).
    - **A table being played** (live, with its running partija's points) shows those points big and black (724 : 588)
      and the partije won small and grey (1 : 0): on the phone card beside each team, on the computer row under the
      score. Before: the partije won big and the points grey, in brackets on the phone. No round total of points (as
      Bela blok's Ukupno): the user doesn't want it here.
    - **Every other table** is as before: the partije won big; a closed one with each team's point difference in grey
      (+286 : −286), one not started with –.
    - The rule is `tableFigures` (ui/tables.ts), read by PhoneRoundTables and DesktopTableRow, so it holds on every
      screen with the shared table list: Dnevni poredak (phone, computer), Početna · Poredak i kola (league and
      tournament), the tournament's Poredak, upravljanje Kolo (phone) and admin Kola (computer). ScorePanel and
      AdminTonight already led with the points; Kraj kola and Vaši mečevi are results, not table lists, and don't
      change. The phone card's aria-label adds the live points ("uživo 724 : 588").
    - **No "Vaš stol" pill** (the user: "Makni isto labelu vaš stol, nepotrebno je, dovoljno da je stol samo
      označen"): on Početna the player's own table is the cream card (aria-current) with only the chevron; elsewhere
      Nastavi igru / Započni igru stay. `TableTarget`'s `badge` became `quiet`.
    - Tests: unit `tableFigures` (live leads with the points and the wins aside; closed with the wins and the
      differences; not started, and live without points, with the wins), Playwright `nav-pocetna` (stanje 3) and
      `c3-kolo2` (#85) now expect the own table marked and no "Vaš stol"; `c3-kolo2` also no Nije počelo in its place
      (red before `quiet` kept the status hidden as the pill did).
130. **Bela blok, Upis igre fits every phone without scrolling** (the user, 8.12., a screenshot from an iPhone 16 that
    had to scroll to reach the keypad's last row: "Ne smije se desiti da osoba mora scrollat kod upisa jedne igre").
    - The "Upis igre · n. igra" line on top is gone (the user: no room for it); the heading stays for screen readers
      ("Upis igre, 3. igra" / "Upis igre, ispravak 2. igre"). Canvas A5 lost the line too.
    - The sides' boxes are lower: 104 / 84 / 68 px (was 156 / 104 / 76), the total 40 px (was 56), the strip 28 px.
      A team's name is on one line in a box and in Tko je zvao; a name too long for it gets a smaller font, down to
      60 %, then "…" (`FitText`, `fitScale` in `_lib/ui/fitText.ts`), instead of a second line.
    - Tko je zvao 52 px (was 56), Nazad · Spremi 48 px (was 56, `ActionPair`'s new `height`, the league keeps 56),
      the compact zvanja 50 px (was 52) and keys 48 px (was 50).
    - Why it scrolled: the `SHORT` media queries look at the window's height, but an app from the home screen also
      gives up its safe areas (59 + 34 px on an iPhone 16), so 852 px left 759 for a layout that needed ~812.
    - Test: Playwright `blok-mi-vi.spec.ts` › Upis igre stane na ekran bez listanja … at 393×759 (iPhone 16 from the
      home screen less the safe areas), 393×659 (in Safari), and #122's 390×664, 375×667, 360×660, 375×553: every
      box, key and button fully on screen and nothing scrolls. Red before (393×759: the keypad's row 7 8 9 at 95 %).
      Unit `fitText.test.ts`.
131. **Bela blok, Upis igre: a little more room, larger keys, Nazad · Spremi back to 56, long names on two lines** (the
    user, 8.12., a second iPhone 16 screenshot after 130: "išli smo u dobrom smjeru", then: a long name may go to two
    lines in a smaller font, the boxes a little taller, and a name in three steps).
    - In the sides' boxes the strip's game points 15 px (was 17) and the zvanja pill 13 px (was 14); the total stays
      40 px.
    - The keys 52 px (were 48 in 130, 50 before it); the zvanja stay 50 px.
    - Nazad · Spremi back to the usual 56 px; `ActionPair`'s `height` from 130 is gone again.
    - A little more air: 16 px between the parts (was 14) and 10 px under each label (was 8); the short screens
      (`SHORT`, `SHORTER`) keep theirs.
    - A team's name, in a side's box and in Tko je zvao, in three steps (the user: "1. Normal, 2. A bit smaller font,
      3. Tiny font for two rows"): one line at full size, else one line at 85 %, else two lines at 72 % (a longer name
      ends in "…" on the second). `fitLines` and `NAME_STEPS` in `_lib/ui/fitText.ts` replace 130's `fitScale`;
      FitText measures with the text wrapping freely and counts its line boxes. The boxes are 106 / 88 / 76 px (were
      104 / 84 / 68) with a 24 px strip (was 28) so two tiny lines and the 40 px total fit; Tko je zvao 50 px (was 52).
    - At 393×759, measured before: 47 px free between the keys and Nazad; the changes above take 38. The Playwright fit
      test of 130 still checks every size.
    - Fixed after the e2e-reviewer of 9bba9934: two tiny lines were still each the box's full line height (15 × 1.15),
      so the user's long name pushed the 40 px total 3.5 px into the strip and below the other side's total. The step's
      font size and line height now sit on a block inside FitText's box, so two tiny lines are 25 px. And a name was
      fitted again only on a new width; a shorter screen changes the font at the same width (Tko je zvao: 13 → 15 px
      from 393×553 to 393×659), so a name fitted at 13 px was cut at 15. It is now fitted again on a new width or font
      size (`refits`, with `fitsLines` for the line check, in `fitText.ts`). Playwright `blok-ekipe` › Upis igre s
      dugim imenima ekipa checks the user's long name and one that needs fitting again on every size; it was red
      before the fix on both counts.

132. **Bela blok, Upis igre: the sides' boxes turned around, game points on top, the total in the strip (canvas A6.1)**
    (the user, 8.12., after A5.2 without the cream pill and A6.1–A6.3: "Idemo s ovim dizajnom", A6.1, and "za ukupno
    dodaj text pad i štiglja kada su to slučajevi").
    - A side's box: the name, then the game points typed for the side, large (40 / 28 / 22 px, 34 on a phone narrower
      than 375 px so 252 and +150 fit side by side at 360), with its zvanja in the cream pill next to them (solid on the
      picked box, lighter on the other, as before). The strip under them holds the side's total as Spremi saves it
      (18 / 16 / 15 px) under the label Ukupno. The strip keeps 24 / 22 / 20 px and the box 106 / 88 / 76, so Upis igre
      still fits every phone without a scroll (130).
    - In place of Ukupno the strip says Pad over the total of the caller who fell (0) and Štiglja over the total of the
      side that made it (`totalLabel` in `_lib/blok/entry.ts`; `entryPreview` now gives the side of the štiglja too).
      One word in place of Ukupno, not "Ukupno · štiglja": that and a total of three digits are 153 px, the strip 121
      (360 px phone) to 137 (iPhone 16).
    - Štiglja is never a pad, also when the side that did not call makes it (scoring.ts: `pass` stays true), so then the
      caller's box still says Ukupno, with 0.
    - The cards of A6.2 (the total in a cream box) and A6.3 (in a lighter shade of the team's colour) stay on the canvas
      for comparison; A5.2 (the zvanja as a cream number, no pill) too.
133. **Bela blok, Upis igre: the sides' boxes move down out of iOS's haze under the status bar** (the user, 8.12., an
    iPhone 16 screenshot: "Kakva je ovo maglica na vrhu?", then "Spusti kartice malo niže zbog maglice").
    - iOS blurs and lightens the strip under the status bar of an app that runs under it (viewport-fit=cover); on the
      screenshot it reaches about 12 pt into the boxes, whose top sat 18 px under the 59 px status bar.
    - Where there is a status bar inset, an empty block above the boxes takes up to 16 px of the room left under the
      keys, half of it at most (it and the keys' part grow alike), so the boxes move down only as far as the screen has
      room and the keys never scroll for it. With no inset (a computer, Safari's own top bar) it is 0, and the screen is
      as before. It takes back the gap it adds with a negative margin.
    - Measured with the safe areas emulated (Chromium's `Emulation.setSafeAreaInsetsOverride`): the user's iPhone 16
      from the home screen has no bottom inset (Spremi 24 px above the bottom, as on the screenshot), so its boxes go the
      whole 16 px lower (top 93 px, was 77) with 27 px left under the keys. With a 34 px bottom inset the same phone has
      9 px left, so they go 4.5 px lower; an iPhone SE goes 16 px lower.
    - Seen while measuring, not changed: a 375 × 812 phone (12 / 13 mini, 11 Pro) with a 34 px bottom inset would scroll
      16–22 px in Upis igre already before this; with none, as on the user's phone, it fits. Issue #129, with its
      Playwright test marked `test.fail()`.
    - Test: Playwright `blok-mi-vi.spec.ts` › Upis igre ispod statusne trake … with the insets emulated: 16 px lower on
      the user's phone and the SE, partly with a bottom inset, not at all without a status bar, and nothing scrolls.
134. **Bela blok, Upis igre: the bottom safe area is the margin under Nazad · Spremi, not added to it** (the user, 8.12.:
    "Riješi i #129").
    - Under Nazad · Spremi the screen kept 24 px plus the phone's bottom safe area, 58 px on an iPhone with a home
      indicator. It now keeps the larger of the two, `max(24px, env(safe-area-inset-bottom))` (16 px on the shortest
      screens): 34 px on those phones, still clear of the home indicator, which has its room inside the safe area. A
      phone without a bottom inset (the user's iPhone 16 from the home screen, browsers) keeps 24 px.
    - That gives back 24 px where the screen was short: a 375 × 812 phone (12 / 13 mini, 11 Pro, X) from the home
      screen with a 34 px bottom inset had 686 px for a layout that needs 708 and scrolled 16–22 px; it now fits with
      1–4 px to spare. The window's height (812) keeps the full sizes, so the room had to come from the margins.
    - With the bottom inset, the iPhone 16 now has 33 px left under the keys instead of 9, so its boxes go the whole
      16 px lower out of the haze (133) there too.
    - Test: Playwright `blok-mi-vi.spec.ts` › Upis igre stane bez listanja i na 375 × 812 s početnog zaslona …, no longer
      marked `test.fail()`: at 50 / 34 and 44 / 34 nothing scrolls, the last key and Spremi are fully on screen, and
      Spremi stays above the bottom safe area. Red before the fix (the keys' area scrolled at 50 / 34). The haze test of
      133 now expects the whole 16 px on the iPhone 16 with a bottom inset, and takes the 13 mini as its phone with
      only a little room.

135. **A team's long name in three steps wherever it sits in a box of its own** (the user, 8.12.: after Upis igre (131)
    an analysis of every place a team name is shown, then "Yes, all eight": the shared parts first).
    - What 131 did in Upis igre now holds in eight shared parts: one line at full size, else one line at 85 %, else two
      lines at 72 % (a name longer than that ends in "…" on the second line). `FitText` moved from `_ui/blok` to
      `_ui/sp`; the rules stay in `_lib/ui/fitText.ts`.
      1. The table's board (`ScorePanel`): Meč on the phone and the computer, the Blok scorepad with teams, Pregled
         stola, the admin's table on the phone and the computer. On Pregled stola the name had about 80 px.
      2. Tko je zvao on the computer: the players' match and the admin's table (as Blok's Tko je zvao, centred with the
         check mark).
      3. Standings: the phone rows (Ukupni and Dnevni poredak, Tablica okupljanja, a tournament's Poredak), the
         computer's table and both podiums (Početna on the computer, the tournament admin).
      4. The Kolo's tables: the phone's two 44 px team rows and the computer's row (team A — score — team B; team A's
         lines stay right-aligned against its avatar).
      5. The navy table cards: Započni / Nastavi igru, Sljedeći stol and Kraj turnira on Početna, and a tournament's
         card for the day.
      6. Početna's live standings line (status 3, 48 px rows).
      7. The team line on Početna's league and tournament cards (next to the initials, the chip stays at the right).
      8. Blok's card of the unfinished partija (/blok).
    - A name that fits looks as before: one line keeps the line height of its row or card (`stepStyle`); Upis igre sets
      its own 1.15 on the box, so it is unchanged. The fixed rows keep their heights (44 px table rows, 64 px standings
      rows, where two tiny lines and the stats line take 47 of the 48 px inside, 48 px live standings, 56 / 46 px on
      the computer); cards that grow with their content grow by 2–3 px only with a two-line name.
    - Where something sits right after the name (the board's chevron, the podium's movement pill, Tko je zvao's check
      mark) or the name is a link only as wide as itself (the phone's Kolo rows, where a tap next to the name opens the
      table), the box is as wide as the name, so `FitText` also watches the room around it: `refits` counts the widths
      of the two elements around the box, so a wider window fits the name again. The links keep their size, so a tap
      lands where it did before.
    - Two tiny lines break a word longer than a line (`overflow-wrap: anywhere`) instead of cutting it off at the box's
      edge with no "…": a one-word name ("sportsmacroeconomics" in the data, 8.12.) or one held together by a
      no-break space ("Zagorske Luzerice").
    - A row that stays on screen and gets another team is fitted again (`refits` counts the name). A name drawn at full
      size that fits is not laid out again, so a long standings list costs one layout, not three a row.
    - Left as they were, from the same analysis: the single-screen admin rows (Skica, Novo kolo, Rotacija, Uredi par,
      Podjela ekipa, Ekipe on the computer, the admin's player page), Burza's substitute ads, the shared picture (a
      canvas), names inside a longer label ("Igra · NAME", "A vs B", "Pobjeda: NAME", "Prijavi ekipu NAME") and the
      lists whose rows simply grow.
    - Tests: unit `fitText.test.ts` (the room, a new name, how each step is drawn); Playwright `liga/imena-ekipa.spec.ts`
      › dugo ime ekipe na mobitelu … (Kolo rows, Tablica okupljanja, Pregled stola with a one-word name broken over two
      tiny lines, Ukupni poredak; a name that fits keeps 16 px), `--repeat-each=5`; `blok-ekipe` (131) still passes.
136. **Početna's blue cards as the canvas Plave kartice draws them, and Kraj večeri / Kraj turnira with the team's
    numbers** (the user, 7.–8.12., comments on the canvas Piatnik Bela Liga · Plave kartice, then the answers of 8.12.:
    the score beside the teams dropped, "Makni ga" for Sljedeći stol's score, dates "samo za turnir/ligu koja je u
    budućnost", the round icon dropped; spinner "po nekom best practice-u"; the new TodayCard "na oba mjesta"; the
    chevron on Kolo n uskoro; Večeras's path to Raspored may go).
    - **The night's card** (NightCard): no line above the name ("Liga", "5 kola · bez zvanja"), the name 28 px (was
      30; a long name's rule is another session's), the date only on a card that looks ahead (Sljedeća večer,
      Sljedeći turnir), never on Večeras, Turnir danas or an end, so Večeras no longer links to Raspored. The header
      row keeps 24 px without it. The date pill and the team's pill (Prijavljeni, Lista čekanja, now without an icon)
      are 24 px, 12 px / 700; the chevron 22 px. No "Lokacija" heading above the place's row (the pin says it; the row
      is a group named Lokacija for screen readers).
    - **Boxes**: titles 12 px with 14 px icons; Pozovi društvo is **Pozovi ekipu**; every box button 46 px, radius 14,
      15 px, 20 px icon (`boxButtonSx`: Podijeli, Kopiraj 46 × 46, Tu smo, Tu smo · Želimo uskočiti, the end's
      standings); a box with only a line (Zabrana, Niste potvrdili / Otišli ste too late, Javi se adminu) is at least
      102 px, as tall as one with a button. Pressed Tu smo ticks the circle by the title too. The ban's box says two
      sentences ("Ekipa ima zabranu do 23. 12. 2026. Za pitanja se javite organizatoru."); the title Zabrana says the
      team doesn't play, also for a ban without an end (`leagueBanLine`, moved to `_lib/bans.ts`).
    - **The table's cards** (TableShape, StartCard on the phone, TodayCard): no white round icon (play, hourglass, red
      X, cup), the left column takes the width; the big word 27 px (was 30, Kolo n uskoro was 42); 194 px tall (was
      200; Isključeni grows with its note). Započni igru / Nastavi igru and Kolo n uskoro get a cream 22 px chevron at
      the end of the STOL · Kolo row; while a game starts the chevron is a 16 px spinner in its 22 px box, so nothing
      moves, and the card stays disabled and aria-busy. The phone's Nastavi igru and the league's Sljedeći stol say
      only "Kolo 2/5", no score; the computer's card keeps its 52 px play circle and the running match's points
      (`startCardScore` now takes only the table). TodayCard is the same on Početna and on Turniri.
    - **Kraj večeri and Kraj turnira** (canvas K02, K04) are night's cards: the title, the name, the team with a cream
      pill of the player's rating change over the day ("+14" with a trend icon, aria "Promjena rejtinga +14"), four
      tiles where the place was (Pobjede, Neriješeno, Porazi, Razlika; `endCard` in `ui/blueCard.ts`), then a box
      "Odigrano svih 5 kola" (jedino kolo, sva 3 kola) with Dnevni poredak or Poredak turnira. Gone: the night's date,
      "Hvala na igri!" and "Sljedeća večer je …" (Kraj večeri), and the table-shaped Kraj turnira with the last table's
      score (`done` is no longer a table shape). A tournament's end card opens the tournament.
    - Data: the schedule's `tonight.end` (wins, draws, losses and difference from the night's Dnevni poredak row of
      the team, read only once `eveningOver`: the team's table of the place's last Kolo is closed) and
      `TournamentResults.my_rating_change`; both read `PlayerRatingHistory.change` of the day (`ratingChangeOn`),
      which the replay at each table's close writes. A player who sat out the table has no row: no pill. A league
      night and a tournament on the same day share the one row (one rating period per day).
    - Bela blok's card: the label 12 px, Otvori Blok 46 px, radius 14, navy text.
    - Tests: unit `eveningOver`, `endCard` (tiles, signs with a real minus, the Kola's grammar), `startCardScore`,
      `leagueBanLine`, Kraj turnira not a table shape. Playwright `nav-pocetna-liga` › Kraj večeri and
      `nav-pocetna-turnir` › Kraj turnira (the numbers, the rating pill as the day's row, the standings' button; the
      tournament's test saves a lineup with the phone's player, since a team of three plays two), `nav-pocetna-liga` ›
      Sljedeća večer's date opens the league's Raspored (it moves C1's night to next week and back: no seeded league
      has a coming night without one tonight), and the specs that read Pozovi društvo, the dates, the format line and
      the scores now expect the new card.
137. **Long names, option B: one line only, then "…"; the place's row on Početna's cards never grows; no grey band under
    swiped cards** (the user, 8.12., an iPhone screenshot of Turnir danas with "10:30 · Caffe bar Maksimir (test)" on
    two lines: "Želim da se box lokacije nikad ne proširuje. Ako treba primijeni smanjivanje fonta do neke mjere, onda
    stavi ... na ime lokacije. Nemoj nikada u dva reda lomiti ime lokacije. Zapiši to kao opciju B handleanja dugačkih
    naziva", and "ne želim da kada imam dva turnira na home page-u da se pojavljuje maglica iza").
    - **Two ways to fit a long name** (`fitText.ts`): option A, `NAME_STEPS` (135: full size, 85 %, two lines at 72 %
      then "…"), for a team's name, whose box may grow by the second line; option B, `ONE_LINE_STEPS`: full size, then
      85 %, then "…" at 85 %, never two lines, for a name whose box must keep its height. FitText takes `steps` (option A
      by default), so a new place picks one by name.
    - **The place's row** ("10:30 · Caffe bar Maksimir", Okupljanje od under it, the map button) is always 64 px: its
      title goes through option B, so "…" falls on the place's name and the time stays; the line under it ends in "…"
      too. It used to break the title (`overflowWrap: anywhere`) and grow.
    - **The haze**: with more than one card the row of cards scrolls sideways, and a box that scrolls one way clips the
      other too, so the cards' shadow (14 px down, 30 px blur) was cut 6 px under them into a grey band with a hard
      edge; a single card doesn't scroll and its shadow fades out. The row now has 44 px of room under the cards and
      gives 38 back with a negative margin, so the shadow fades out as under a single card and nothing below moves.
    - Tests: unit option B (fits at full size, a bit smaller, then stays at 85 % on one line with "…", never two lines);
      Playwright `nav-pocetna-turnir` › dugo ime lokacije (the test's own place with a long name: the row 64 px, the
      title on one line, smaller than 15 px, cut with "…"). The shadow is styling only: checked on a screenshot with
      two cards.


138. **Bela blok's win screen: a team's long name in the three steps of 135 (option A of 137)** (the user, 8.12., with a screenshot of
    "Dvajst do Grge Jankesa" on two lines at full size beside 1307: "Dugo ime mora mu se malo font ipak smanjiti
    ovdje").
    - The sides' card of a finished partija (`ResultSides`: the win screen's Ova partija and Ukupno, the card in
      Podijeli rezultat and the public result page) was left out of 135, because there the name wrapped freely at
      18 px instead of being cut. Now it goes through `FitText`: one line at 18 px, else one line at 85 %, else 72 %
      on up to two lines. The box is the column beside the big number, so a name fits again when the number is
      narrower (Ukupno's tally beside a partija's 1307).
    - On a 390 px phone the user's name is 13 px on one line beside 524, and 18 px beside the tally 1. Beside 1307 the
      column is narrower and it takes two tiny lines.
    - The shared picture is drawn on a canvas and still cuts a long name with "…" (as 135 left it).
    - Test: Playwright `blok/blok-rezultat.spec.ts` › ekran pobjede: dugo ime ekipe … (13 px beside 524, 18 px on
      Ukupno, a short name 18 px, nothing cut), `--repeat-each=5`; all Blok specs pass.


139. **Turniri tab: the card of a tournament being played only for a team still playing it** (the user, 8.12., to the
    release review's question "STOL ? · Kolo n uskoro i dalje svima dok je turnir aktivan – samo ekipama koje igraju?":
    "Only playing teams").
    - The card on top of the Turniri tab (`TodayCard`, STOL ? · Kolo n uskoro) showed for every registered team while
      the tournament was being played, including a team that was excluded, didn't confirm or left, and one that had
      already played its last Kolo ("Kolo 5 uskoro" after the last Kolo).
    - Now `turniriTopTournament` (`_lib/tournaments.ts`) keeps a tournament being played only when `waitsForKolo`: the
      team is in it (REGISTERED), not excluded, active, and a Kolo is still to come (`live_kolo ?? completed_kolos` <
      rounds). Everyone else gets what a viewer who isn't playing gets: the next tournament coming up, or Nema
      nadolazećih turnira. The tournament being played stays in the Uživo row. The player's open table still comes first.
    - Početna's blue cards (their own states: excluded, left, done) and the computer's strip are unchanged.
    - Test: unit `tournaments.test.ts` › the Turniri card shows a tournament being played only to a team still waiting
      for its next Kolo (red before: no such rule).

140. **Bela blok, Upis igre uses the whole screen: the sides' boxes, the gaps and the keys grow into the room left**
    (the user, 8.12.: "I don't like that I have so much space left between the input buttons and the action buttons
    … a bit bigger the box where the result is shown, a bit bigger spacing between sections, just a tiny bit bigger
    buttons for game score input … the spacing between the buttons and the action buttons the same as between
    sections"; some players use it in the phone's browser, whose bars make the screen smaller).
    - The sizes of 130–134 are now the least sizes. What a screen has beyond them goes to the parts by weight
      (flex-grow): each gap 1 (cards · Tko je zvao · Zvanja · Igra · Nazad and Spremi), the sides' boxes 2, the keypad 2
      (half a share a row of keys). The cards first take their 16 px under the status bar (133). Tko je zvao and Zvanja
      keep their height.
    - The gap above Nazad · Spremi is one of the gaps, so it is always as big as the gaps between the parts. Before,
      the room left was all there: on the user's iPhone 16 from the home screen 43 px under the keypad against 16
      between the parts.
    - The game points grow with their box: by half of what the box grew, no more than 23 % of the box's width, so
      "252" and "+350" stay side by side, and never smaller than before. They grow on wide phones (Pro Max) and on
      short screens; at 393 px wide 40 px stays 40 px.
    - Measured (gap · sides' box · key): iPhone 16 from the home screen 16 · 106 · 52 → 19 · 113 · 54; Pro Max from the
      home screen 16 · 106 · 52 with 134 px left over → 31 · 136 · 59; iPhone 16 in Safari 10 · 88 · 40 → 16 · 99 · 43;
      iPhone SE in Safari 8 · 76 · 35 → 12 · 85 · 37. The 13 mini from the home screen (1 px left over) stays as it was.
    - Upis igre at full size needs 750 px, and a window of 721–750 px (a phone browser with its bars small, e.g. 390 ×
      745) scrolled. The short sizes (`SHORT`) now start at 750 px instead of 720, and such a window grows into its room
      from them. At 750 px the gaps are therefore larger than at 751 (27 against 16); both fill the screen.
    - The keys of the compact keypad have a least height (52, 40, 35) instead of a height, and line height 1, so a key
      is never higher than that because of its text.
    - Tests: Playwright `blok-mi-vi` › Upis igre koristi cijeli ekran … (the four gaps alike to a pixel and larger than
      the least, sides' boxes and keys larger than the least, nothing scrolls, Spremi on the screen, on the iPhone 16
      and Pro Max from the home screen, iPhone 16 in Safari, a Safari with small bars and the iPhone SE in Safari), and
      › Upis igre stane na ekran bez listanja … also at 390 × 745, 393 × 730, 412 × 722 and 390 × 751 (full size, about 1 px to spare); both red on the code before
      (gaps 16, 16, 16, 43; 390 × 745 scrolled), `--repeat-each=5`; all Blok specs pass.

141. **Natjecanja: a tournament's or league's long name in the three steps of a team's name, the line under it on one
    line** (the user, 8.12., with a screenshot of Završeno where "Subota u centru ( only smokers zone )" took three lines
    at full size and "Caffe bar Decibel · 10 ekipa" two: "Same naming pattern we have for team names i want for
    tournament names in the tournament list"; asked about the line under it: "One line, smaller, then …").
    - The row of Natjecanja (`NatRowLink`, every tab: Tvoje, Sljedeće, Uživo, Završeno) draws its name through
      `FitText` with option A (135): one line at 16 px, else one line at 85 %, else 72 % on up to two lines (then "…").
      It used to wrap freely at 16 px.
    - The line under it (the time, the teams, the place; "5. okupljanje · place" for a league night) goes through
      option B (137): one line at 13 px, else at 85 %, then "…". It never takes a second line, so a row grows only by the
      name's second tiny line.
    - The chip and the chevron keep their width; the name's column is what is left (about 140 px on a 390 px phone next
      to Rezultati).
    - Test: Playwright `navigacija/nav-natjecanja-imena.spec.ts` (a tournament of the test's own with the user's long
      name and a long place in Sljedeće: the name two tiny lines and whole, the line under it one line at 85 % ending
      in "…"; a short one at 16 and 13 px).

142. **Natjecanja: the state on the right of a row without words** (the user, 8.12., after 141: "Ne želim da piše tekst.
    … ne želim da piše 37. mjesto, nego hashtag 37. Što se tiče medalje, samo nek bude medalja i broj mjesta. Što se
    tiče prijava, samo nek piše plus. Što se tiče otkazano, samo stavi ikonu otkazano"; asked about the others: "Sve
    samo ikona", and the medal: "Medalja i 1").
    - The pill of 112 (canvas N1IkoneC3) keeps its colours and outline, but no words (`chipLabel`'s text): a place from
      the fourth on is "#37", the first three their medal with the number ("1", "2", "3"), a table at a league night
      being played the table icon with its number ("4"). Prijavi, Čekanje, Zatvoreno, Igraš, Prati, Rezultati and
      Otkazano are their icon alone, in a 26 px circle.
    - The table's pill had the player's icon (as Igraš); with the number alone it takes the table icon the app has for
      tables elsewhere (`TableRestaurantRounded`), so "4" doesn't read as four players.
    - Screen readers still get the words: the pill is hidden from them and the row's name ends in the state ("…,
      Vaše mjesto: 37.", "…, Prijave otvorene"), as before.
    - The name's column is about 50 px wider next to an icon alone, so a long name (141) stays larger for longer.
    - The medal's pill is outlined in the medal's colour (`color.medal`: gold, silver, bronze; the user, 8.12., on a
      picture of places 1–3: "I want the border to be colour of the medal also"), and so is the number ("broj isto u
      boji mjesta"). Silver and bronze had a navy outline and number, gold a lighter ochre outline and the darker ochre
      number. The medal colours are lighter than the 4.5:1 of the other pills' words (silver about 3.2:1 on white);
      the pill is hidden from screen readers, which read the place in the row's name.
    - Test: unit `natjecanja.test.ts` › the state's pill has no words … (and the place's texts "3" and "#12" in the two
      tests that had "3. mjesto" and "12. mjesto"). The row's accessible names are unchanged, so the Natjecanja
      Playwright specs read them as before.

143. **Long names, option C: the name on Početna's cards always has two lines' room, one line sits in the middle, so
    cards side by side are as tall** (the user, 8.12., an iPhone screenshot of Sljedeća večer "Piatnik Bela Liga Jesen
    2026" on two lines next to Sljedeći turnir on one: "Ono što želim je da su boksovi uvijek jednaki i da očekujemo
    moguće širenje u 2 reda … I onda želim da je ime turnira, a ako ne ide u 2 reda, da bude centrirano, tako da su
    plavi boksovi jednaki").
    - **Option C** (`fitText.ts`, `TWO_LINE_STEPS`, next to A and B of 137): one or two lines at full size, then two
      lines at 85 %, then "…" at 85 %; never three lines. Both lines keep the box's own line height (`ownLineHeight`),
      not the tight 1.15 of option A's tiny lines.
    - **The night's card** (Sljedeća večer, Sljedeći turnir, Večeras, Turnir danas, Kraj večeri, Kraj turnira): the
      league's or tournament's name (28 px, line height 1.02) sits in a place two lines high (57 px), centred, and goes
      through option C. A short name is in the middle of the two lines, so a card with a one-line name is as tall as one
      with a two-line name. It used to wrap freely (`overflowWrap: anywhere`), so a third line made the card taller
      still. The tournament's name link now wraps the fitted name (the outline is not cut by FitText's clip).
    - **Accents**: at line height 1.02 a capital's accent (Ć, Č, Š, Ž) reaches above the first line's box, and the clip
      that "…" needs cut its top off (seen on "Ćup": half the acute gone). Option C's clip and FitText's box around it
      have 0.2 em of room above the name (`ACCENT_ROOM`), given back by a negative margin, so nothing moves. Only above:
      room below the second line would show the top of a third.
    - Still not the same height: a card without the place's row (a tournament with no place yet), and a card with
      another box under it (Potvrda dolaska, Zabrana, the end's numbers) next to one with Pozovi ekipu. The cards of the
      table's shape (Započni igru, Sljedeći stol, Krećemo uskoro…) keep their own height (194 px).
    - Tests: unit option C (one and two lines at full size with the card's line height, longer at 85 % on two lines
      with "…", 0.2 em of room above for accents, A and B without it); Playwright `nav-pocetna-turnir` › ime na
      karticama (three tournaments of one team: "Šokački kup" in the middle of its 57 px, a two-line name at 28 px, a
      longer one smaller on two lines with "…", nothing of the font's height cut above the first line, and the three
      cards equally tall) and `nav-pocetna-liga` › ime lige na kartici Sljedeća večer (the user's case: the league's
      one-line name, which is no link, in the middle of its 57 px, and its card as tall as a tournament's with a
      two-line name). Both measure through `e2e/helpers/cardName.ts`; `makeTournament` (helpers/c3) lets a C1 spec make
      a tournament. Both `--repeat-each=5`; both red on the code before on the place's height (29 px, not 57). Checked
      on screenshots: one line next to two, a name too long, accents, a single card, and a tournament without a place
      (still 291 px next to 369 px).

144. **Izreka dana: a lower card with the big suit standing out of its corner, the saying in steps by its length, 80
    characters at most, "@anonimni igrač"** (the user, 9.12., on the proposals page "Izreka dana – ekran": "The current
    section for Izerka, I don't like it. Can we put the icon of the card type down in the right corner?", then option
    B "velika boja iz kuta", "limit 80 char", "15 px is the smallest we should go make that a reference for character
    limit", "ako nema username-a stavi ovaj natpis @anonimni igrač").
    - **The card** (`SayingCard`, `BlokParts.tsx`): no 180 px minimum; the header (Izreka dana, +) as before, the
      saying, the author, and the suit's picture absolutely placed, turned and cut by the card's bottom right corner.
      Each suit has its own size and turn, set by the user on the page: herc 84 px −12°, karo 93 px −12°, pik 102 px
      −20°, tref 103 px −20° (pik and tref are tall and narrow). The saying and the author leave 62 px on their right
      for the suit. 141 px high on a 390 px phone for any saying and suit.
    - **The saying's size** (`_lib/blok/saying.ts`): by its number of characters, like option C of the names (143) but
      chosen by length, not measured: 1–25 at 23 px, 26–45 at 19, 46–60 at 17, 61–80 at 15, in a box as high as the
      tallest step (53 px: three lines of 15 px), so the card never grows. 15 px is the smallest step and sets the
      limit: 80 characters fit in three lines of it beside the suit, checked on the page with sayings at every step's
      edge, among them 80 characters of very long words.
    - **80 characters** instead of 120: `SAYING_MAX` for the request (`SayingRequest`), the service (`sendSaying`), the
      form's field and counter. No saying on production or development was over 80 (longest 64 and 68 on 9.12.), so
      none is cut. The column stays VARCHAR(120) with its CHECK (1–120): no migration.
    - **"@anonimni igrač"** when the author turned Prikaži moj username off (`sayingAuthor`), where the card used to show
      no line; so every card is as high. Nova izreka's switch says "Ispod izreke piše @anonimni igrač".
    - **Nova izreka's preview** is the card itself (`SayingCard` without +), on the form and on Hvala, instead of its own
      smaller drawing, so it shows exactly what Blok will.
    - Tests: unit `blokSaying.test.ts` (the steps' edges, 15 px the smallest and the full 80 in it, the box holds every
      step, @anonimni igrač); `blokRequests` and db `blok` now refuse 81 characters (were 121); Playwright
      `blok-izreka` › Izreka dana je jednako visoka za kratku i punu izreku … (23 px short and anonymous, 15 px at 80
      characters with the author, the card as high, Nova izreka's preview and its 80 / 80), `--repeat-each=5`.


145. **Zabrana or Neaktivna beside a team's name on every admin list of teams, in a league and at a tournament** (the
    user, 11.12., canvas Ekipe večeri K1–K3: "na ligaški popis dodaj i pored imena ekipa di je zabrana dodaj i
    neaktivna pill, ako su oba aktivna onda je zabrana prikazana"; package 1 of `EKIPE_VECERI_PLAN.md`).
    - **One tag** (`teamTag`, `_lib/ui/teamTag.ts`): the ban in force on the team or one of its players ("Zabrana · 8.
      1.", "Zabrana · trajno", red, its hover says whose ban and until when), else Neaktivna (grey) for a team the
      league marked inactive. A team both banned and inactive shows Zabrana: it can't play at all, which says more.
    - **Where**: Novo kolo on the computer and the phone (the tag first, then the arrival chip as before: Tu · 19:42,
      Nije potvrdila; a banned team has the tag only), Podjela (its old "neaktivna" word becomes the tag), Ekipe lige on
      the computer and the phone, and a tournament's Prijavljene ekipe, Lista čekanja and the day's list (computer and
      phone). On Ekipe lige only Zabrana is added: the row's Status (computer) and the line under the name (phone)
      already say Neaktivna, so a second word would repeat it. Where the name and the tag don't fit on one line (the
      phone, a narrow Ekipa column) the tag goes under the name, so the name isn't cut to "Zabranje…".
    - **A tournament's admin view** now carries each entry's ban (`ban: PlayBan | null`, from `teamPlayBans` in
      `getAdminTournament`), in place of the never filled `ban_until`/`banned` fields. A ban doesn't take a team off a
      tournament it signed up for; the tag only shows the organizer.
    - `TeamChipBadge` moves to `_ui/teams/TeamChipBadge.tsx`, so tournament screens don't import Novo kolo.
    - Novo kolo's two chips (the tag, then the arrival or "1 igrač") come from one pure function, `roundTeamChips`, in
      place of the hook's own `baseChip`.
    - Tests: unit `teamTag.test.ts` (ban, trajno, Neaktivna, both → Zabrana, a player's ban named in the hover, none;
      Novo kolo: Neaktivna then Nije potvrdila / Tu · 19:42 / Otišla, a banned team's tag only, "1 igrač" in red);
      Playwright `liga/c1-oznake-ekipa.racunalo.spec.ts` › Zabrana i Neaktivna stoje uz ime ekipe u Ekipama lige, Novom
      kolu i prijavama turnira (a night with Potvrda dolaska, a banned team on Lista čekanja), `--repeat-each=5`.


146. **Novo kolo pairs the teams that are here, in every league: Dolazak and one button in place of the switches**
    (the user, 11.12., canvas Ekipe večeri K1, `EKIPE_VECERI_PLAN.md` §1: "Nema više prekidača Aktivna ni gumba Označi
    sve. Kolo igraju ekipe koje su Tu", "Potvrdu dolaska ima svaka liga"; package 2 of the plan).
    - **Who plays**: a Kolo is made of the teams that are here tonight and not banned, in every league. A league night
      with a start time works as before (a team's own Tu smo, Ipak otkazujemo, Odlazimo); a night without one, or a
      league with no night in Datumi tonight, is confirmed by the admin alone. An inactive team plays once it is here
      and keeps its Neaktivna tag. A banned team's arrival doesn't count (as in 145: it can't play, so its arrival says
      nothing): a Tu smo from before its ban shows Nije potvrdila, its Potvrdi dolazak is disabled, and it is in no Tu
      count (the canvas's banned Mivi). Who plays, the counts and the filters are one pure module, `_lib/ui/nightTeams.ts`,
      used by Novo kolo, the league's navy Novo kolo card and the place cards on Večer lige (their "N tu"). Novo kolo's saved `sitting_out` is no longer read or changed (the client sends what
      was saved, or []); the column goes in a later migration, with `isPlaying`/`switchTeams` gone now.
    - **Server**: `setArrivals` (the admin's buttons) and `leagueArrivals` no longer need a window or a LeagueNight row:
      they use tonight's league night (`leagueNightString`). A player's Tu smo (`teamArrivalAction`) still needs a start
      time. `notHereTonight` asks on tonight's night whatever its start time, so Skica's "više nije tu" and Objavi's
      refusal (121) now hold in a league without a start time too. Novo kolo (`/api/rounds/generate-multiple`) refuses
      a team that isn't here (`assertHereTonight`), naming it ("Kolo nije kreirano: X nije tu. Potvrdi dolazak ekipe
      koja je došla."), after the ban check, so a stale screen or a second admin's Otišli can't pair it.
    - **Desktop** (K1): tiles on top (Tu, Nije potvrdilo, Ekipa u ligi, Neaktivne ekipe, and Početak · Tu smo od, or "Početak
      nije zadan"); on the left Postavke, Pušački stolovi, Bilješke and a note on how Dolazak
      works, with Kreiraj kolo · N ekipa; on the right one table, Ekipa (with its tag and "1 igrač") · Dolazak · Akcija,
      filters Sve / Tu / Nisu tu / Neaktivne and search by team or player. Dolazak (`ArrivalStatus`) is coloured text
      with an icon and a time: Tu · 18:42 (green), Nije potvrdila (grey), Otišla · 21:12 (red); its hover says who.
      Akcija (`ArrivalAction`) is the one button that changes it: Potvrdi dolazak → Otišli → Vrati ekipu; for a banned
      team it is disabled. "Nisu tu" counts every team that doesn't play: not confirmed, gone or banned. Gone: the
      grid of switches, Označi sve, Ne igraju ovo kolo and the reason "Isključena". The components are in
      `_ui/arrival/` for the tournament's Prijave (package 4); the tile moved there from DayEntriesDesktop.
    - **Phone** (until the redesign, M3/M4): the same flow, every night as on a night with Potvrda dolaska before: Tko
      igra večeras? starts at 0 / N, a switch on is Potvrdi dolazak (Tu · 19:42), off is Otišli (Otišla · 22:10). The
      league's navy Novo kolo card counts the teams that are here.
    - **At the deploy**: tonight's Skica made before it, in a league without a start time, would be held by Objavi
      until its teams are confirmed (the admin presses Potvrdi dolazak for them, or makes the Kolo again).
    - Tests: unit `teamTag.test.ts` (Dolazak's three states and times, Akcija's three steps, the phone's chips without
      `arrivalNight`), `nightTeams.test.ts` (who plays: here and not banned, an inactive one too; a banned team's Tu smo
      shows Nije potvrdila; the filters, Nisu tu with the gone and the banned; the tiles' counts; search by a player;
      the navy card's and a place's count, null until the arrivals are here); db `arrivalAnyNight.test.ts` (Potvrdi dolazak without a start time and without a night in
      Datumi, Otišli and Vrati ekipu with their times, a player's Tu smo still refused, Novo kolo refuses the teams that
      aren't here by name, a banned team can't be confirmed), `draftGone` (a night without a start time now holds
      Objavi until the admin confirms; changed on purpose), `placeRounds` (its teams confirmed first); Playwright
      `liga/c1-dolazak-novo-kolo.racunalo.spec.ts` › Potvrdi dolazak, Otišli i Vrati ekipu odlučuju koje ekipe igraju
      novo kolo (the counts, the filters, the server's refusal by name, the Kolo of the four that are here),
      `c1-novo-kolo` (the phone switches teams on from 0 / 8; Ne igra says Otišla or Nije tu, and its tap brings a team
      back), `c1-jedan-igrac` follows the new chips, `c1-oznake-ekipa` checks the new row (a banned team's Tu smo shows
      Nije potvrdila, Potvrdi dolazak disabled, the Tu tile and Kreiraj count only the inactive team that came); `publishTable` and the C1 fixture confirm and clear the arrivals, and the e2e seed confirms the teams of
      its leagues without a start time (Scorepad, Odigrana večer) before Objavi.

147. **A league night for the teams on its list only (Ekipe večeri): Tko igra ovu večer in Datumi, Dodaj and Makni in
    Novo kolo** (the user, 11.12., canvas Ekipe večeri frames 2, K2, N1, N2, M1, M2, `EKIPE_VECERI_PLAN.md` §5 and §7:
    the finale of the top 16; package 3 of the plan).
    - **The list**: a stored snapshot per night (`LeagueNight.selected_only`, `selected_count`, table
      `LeagueNightSelected`, migration `night_list`). A night without it (`selected_only` false) is every team's, as
      before. Datumi · Uredi večer · **Tko igra ovu večer**: Sve ekipe lige or Samo odabrane; **Prvih iz Ukupnog
      poretka** (stepper) with **Odaberi prvih N**, which takes exactly N in Ukupni poredak's order (teams level are in
      its order too; the organizer adds one by hand); a switch per team; "16 / 28 igra". The first switch to Samo
      odabrane with no list yet takes the first N (16, or every team of a smaller league; `withWay`). The list then changes only
      by hand. Back to Sve keeps the stored list for the next time. `selected_count` is the N of Odaberi prvih N (the
      "Top 16" tag); a team added or taken off by hand keeps it. Spremi sends the list with the night's other fields
      (`selection` on PATCH `/nights/[date]`); GET `/nights/[date]/selection` gives the teams in order with their bans
      and the last published night ("nakon 16. 12.").
    - **My calls** (not asked; the user can change them): a list has at least two teams (TOO_FEW_ERROR); a night for
      selected teams has one place (the user's "no second location", enforced both ways: Dodaj drugu lokaciju is off
      under Samo odabrane, Samo odabrane isn't taken while there is a second place, and the server refuses either); a
      banned team may be on the list and is tagged (the user's call too); a moved night takes its list (FK ON UPDATE
      CASCADE); a team taken out of the league drops off its lists (`removeTeamFromLeague` deletes its rows: it is no
      longer one of its teams, and Datumi's "Igra N ekipa" counts the league's teams only).
    - **Off the list** (the user's): the team keeps its standings; it doesn't see the night at all on Početna,
      Raspored or Natjecanja · Tvoje (`mySchedule` leaves the night out: no card, row, Tu smo, Odlazimo or Nađi zamjenu
      for it), its Tu smo is refused (OFF_LIST_ERROR, only an old page asks), the admin can't confirm it, Novo kolo
      refuses it by name ("Ekipa X nije na popisu večeri. Prvo je dodaj na popis.") before "nije tu", and Objavi counts
      it as not here (`notHereTonight`), so a Skica with a team taken off is held as for one that left. Its team can't
      ask for a substitute for that night (Burza's `onList`, "Ekipa nije na popisu te večeri."), while its players may
      sub for a listed team: the night doesn't make them busy (`busy_team`).
    - **A team taken off during the night** (my call): it keeps its arrival, which doesn't count while it is off (its
      Dolazak is shown faded) and counts again once it is back. A team that already played a table that night still
      sees the night (`seesNight`, the teams at its published tables).
    - **Novo kolo** (the user's: one click, no limits, also during the night, from the next Kolo): POST
      `/api/leagues/[id]/night-list` (`changeNightList`, tonight's night only, under the arrivals' lock). Desktop (K2):
      a Popis večeri column (Na popisu with a white Makni, Izvan popisa with a navy Dodaj), the teams off the list last
      on paper2 with their name muted, Dolazak faded (title "Ekipa nije na popisu večeri") and no Akcija; the filter
      Izvan popisa; the tile "16 od 28 · Na popisu večeri"; Nisu tu and Nije potvrdilo count the list's teams only.
      Phone (until the redesign, M3/M4): Ne igra has the teams off the list as **Izvan popisa**, a tap adds one; the
      sheet lists them under the others with Dodaj, and a listed team has a Makni icon; the count is N / the list.
      `_lib/ui/nightTeams.ts` takes the list (`playsTonight`, the filters, the counts, `listedFirst`).
    - **Natjecanja** (N1, N2): a night for selected teams says "igra 16 ekipa" with a Top 16 tag (when picked by Odaberi
      prvih N); to a team off the list, or anyone outside the league, it is closed (the lock, "prijave zatvorene") and
      not under Tvoje. Datumi says Igra 16 ekipa beside the date (desktop), before the time (phone) and "Igra 16
      odabranih ekipa" on the phone's next-night card; Gdje se koristi says what a team off the list doesn't see.
    - Pure rules in `_lib/nightList.ts` (who is on, who sees, the labels, what Spremi sends); the server reads in
      `service/league/nightList.ts`. Tests: unit `nightList.test.ts` (what Spremi sends, a kept list only its way;
      the first Samo odabrane takes the first N), `nightTeams.test.ts` (the list), `natjecanja` (N1, N2, and Uživo:
      Prati for a team off the list), `burza` (the new refusal), `nightTimes` (unchanged, the update reads the list in
      its own select); db `nightList.test.ts` (Uredi večer saves, replaces and keeps the list, two teams of the league,
      one place, the CHECK on the count, a moved night, the view in Ukupni poredak's order with bans and the last night
      played, mySchedule hides the night but not from a team that played a table at it, Tu smo / Potvrdi dolazak /
      Novo kolo refuse, Dodaj and Makni with the arrival kept, Burza, a team taken out of the league drops off); Playwright `liga/c1-ekipe-veceri.spec.ts` (phone: Datumi → the
      off-list player's Natjecanja closed → Novo kolo's Izvan popisa → the player plays) and
      `c1-ekipe-veceri.racunalo.spec.ts` (desktop: Datumi, the Popis večeri column, the filter, Dodaj and Makni).
    - **At the deploy**: the migration only adds (every night stays every team's); it reaches production with the
      deploy, after a dump.
148. **A tournament's Prijave as one table (Ekipe večeri K3): Obrisane prijave, Otišli and Vrati ekipu, no Aktivna**
    (the user, 11.12., canvas Ekipe večeri frame K3, `EKIPE_VECERI_PLAN.md` §6; package 4 of the plan).
    - **The computer** (K3): Upravljanje turnirom · Prijave is one table of the teams in, the waiting list and the
      removed teams: Ekipa (with Zabrana) · Igrači · Prijava (Prijavljena, Lista čekanja N., Obrisana or Odjavila se
      with the day) · Dolazak · Akcija, and far right the bin (registered and waiting teams), + (waiting teams) or Vrati
      prijavu (removed ones). The filters Sve / Tu / Nisu tu / Lista čekanja / Obrisane prijave and a search over teams
      and players; Sve ends with an "Obrisane prijave · N" separator. The Lista čekanja tab is gone: Prijave counts
      "16 + 2", and `?view=cekanje` opens Prijave on its Lista čekanja filter. The tiles of the day (Tu, Nije
      potvrdilo, Lista čekanja · tu, Potvrda dolaska do) stand above it until Kolo 1. Dodaj ekipu and U 10:00 stay on
      the right, with no left column. `DayEntriesDesktop` is gone: the same table serves the day.
    - **Dolazak and its one button** as in the league (DECISIONS 146): Tu · 18:42 (title Potvrdio X / Označio
      organizator), Nije potvrdila, Otišla · 21:12, and Potvrdi dolazak → Otišli → Vrati ekipu. Before the tournament's
      day Dolazak says "Potvrda od 9:30" and there is no button. The Aktivna switch, Označi dolazak / Makni potvrdu and
      Isključi ekipu are gone from both screens (their requests stay).
    - **What Otišli does, by phase** (my call): before the start time the team is no longer here (`arrived_at`
      cleared, `TournamentTeam.left_at` set), so the switch leaves it out like a team that didn't confirm, and it reads
      Otišla, not Nije potvrdila (not counted in Nije potvrdilo); after the switch, before Kolo 1, it also stops playing
      and a confirmed waiting team takes its place; once Kolo 1 is out it is an exclusion with the new reason **LEFT**
      (Dolazak reads "Otišla · 21:12" with the title "… · Otišla nakon Kola 2"; the player reads "Organizator je označio da je ekipa X otišla nakon Kola
      2."), and Vrati ekipu is `restoreTeam`. Vrati ekipu before that is Potvrdi dolazak (after the switch the team comes
      in from the next Kolo, or waits when full). The team's own Odlazimo sets `left_at` too, so the admin sees Otišla
      and it no longer counts as Tu (its arrival stays); its own Tu smo after the admin's Otišli clears `left_at`.
    - **Obrisane prijave** (the user's: the bin keeps the team; my calls on the rest): the admin's bin and the team's
      own Odjavi se both record the team in the new table `TournamentRemovedEntry` (with `by_admin`: Obrisana /
      Odjavila se), so the admin can bring it back. The bin asks first ("Obrisati prijavu ekipe X?"; the team gets no
      notice, the first waiting team comes in) and is there until Kolo 1 is out, on waiting teams too. Vrati prijavu is
      Dodaj ekipu again: in when there is room, else onto the waiting list; it is there whenever Dodaj ekipu is. A new
      sign-up, by the team or the admin, takes the team off Obrisane prijave. + (Uvrsti, the old Ubaci) only before
      Kolo 1, the limit growing by one when full.
    - **The phone** keeps its two lists (Prijave · Čekanje) until its redesign, with the same rules: Dolazak and the
      one button under the team, the bin (Obrisati prijavu ekipe X? sheet) and Ubaci before Kolo 1, and Obrisane
      prijave with Vrati under Prijave.
    - **U 10:00** says "1 ekipa koja nije tu ne igra (ostaje prijavljena)", "2 ekipe koje nisu tu ne igraju" (the
      plural fixed) and "X (lista čekanja, tu) ulazi umjesto njih".
    - Pure rules in `_lib/ui/tournamentPrijave.ts` (Dolazak's label, the rows, Prijava, the filters and counts, when
      the bin, + and Vrati prijavu show). Tests: unit `tournamentPrijave.test.ts`; db `tournamentPrijave.test.ts`
      (Obrisane prijave from the bin and Odjavi, Vrati prijavu and a new sign-up clearing it, Otišli before the start,
      after the switch and after Kolo 1 with Vrati ekipu, Odlazimo's Otišla not counted as Tu, Tu smo after Otišli); Playwright
      `turniri/c3-prijave-tablica.racunalo.spec.ts` (the table, filters, search, bin, +, Vrati prijavu, Otišli) and the
      changed `c3-dolazak`, `c7-dan-turnira` (Otišli and Vrati ekipu on the day and after Kolo 1), `c7-svoj-turnir`
      (Obriši prijavu and Vrati on the phone), `c1-oznake-ekipa.racunalo` (`?view=cekanje`), `b-dozvole` (its restore clears Obrisane prijave).
    - **At the deploy**: migration `tournament_prijave` only adds (the enum value, a column, a table); it reaches
      production with the deploy, after a dump.
149. **Novo kolo on the phone as the table (Ekipe večeri M3, M4): Dolazak and its one button under each team, Ne igra
    says why, a note for the list and one for the bye** (the user, 11.12.: "Idemo dalje s mobitelom"; canvas Ekipe
    večeri frames M3, M4 and the note on the table, `EKIPE_VECERI_PLAN.md` §7; package 5 of the plan, the last).
    - **Tko igra večeras?** (M4): under each team's name and tags (Zabrana, Neaktivna, 1 igrač) the desktop's Dolazak
      (Tu · 18:42, Nije potvrdila, Otišla · 21:12) and its one button, Potvrdi dolazak → Otišli → Vrati ekipu (disabled
      for a banned team), laid out as the tournament's phone rows (148). The switches are gone. On a night for selected
      teams the list's teams come first, each with Makni, then "Nisu na popisu večeri · N" with the teams off it, muted,
      each with Dodaj; their Dolazak shows faded when they came or left (a team taken off during the night keeps its
      arrival, 147), and not at all when they never came (my call: a column of Nije potvrdila under teams that can't
      play is noise). The line over the list says to press Potvrdi dolazak rather than to switch a team on.
    - **Novo kolo** (M3): Ne igra names the list's teams that don't play with why: their ban (Zabrana · 8. 1., red) or
      their Dolazak (Otišla · 21:12, Nije potvrdila). They are no longer buttons: an arrival changes only with the verb
      in the sheet (the table's rule; the canvas's chips are plain). The teams off a night's list are no longer chips
      but one line, "Nisu na popisu večeri: 12 ekipa.", and a note on top says "Večer samo za odabrane · 16 od 28" and
      that the list changes under Promijeni (the canvas said Datumi; the user's change of 11.12. put Dodaj and Makni in
      Novo kolo). An odd number playing gets a note (canvas M3, my wording): "15 ekipa igra: jedna dobiva slobodnu
      rundu.", and on a night for selected teams "Za paran broj dodaj još jednu ekipu na popis večeri."
    - Kept though the frames don't show them: Kola i prozor's line on the window, the smoking tables and Bilješke lige.
    - Pure rules in `_lib/ui/nightTeams.ts` (`sitsOutLabel`, `offListArrival`, `byeNote`); `roundTeamChips` and the
      hook's `toggle`, `chipOf`, `tagOf`, `outReason` and `OUT_LABEL` are gone. Tests: unit `nightTeams.test.ts` (Ne
      igra's label, the Dolazak of a team off the list, the bye note; the old chips' tests left `teamTag.test.ts`);
      Playwright `liga/c1-novo-kolo.spec.ts` (Potvrdi dolazak, Otišli and Vrati ekipu in the sheet, Ne igra with its
      Dolazak and no buttons, the bye note at 7), `c1-jedan-igrac.spec.ts` (1 igrač beside the name, Potvrdi dolazak),
      `c1-ekipe-veceri.spec.ts` (2 od 3 → 3 od 3, the line for the team off the list, Dodaj, Potvrdi dolazak, Makni
      keeping the arrival) and the new `c1-oznake-ekipa.spec.ts` (a banned team in red under Ne igra, Nije potvrdila
      and a disabled Potvrdi dolazak in the sheet, the inactive team that came plays).

150. **A tournament's Prijave on the phone as one tab: Lista čekanja under the teams in, no Čekanje tab** (the user,
    11.12.: "finish all phases"; my call for the last phase left: 148 kept the phone's two lists "until its redesign",
    and the canvas's note on the table says "Isto u ligi i na turniru". No frame draws it, so it follows Tko igra
    večeras? (149) and the computer's one table (148)).
    - Tabs **Prijave · Kola · Poredak · Podaci**. Prijave has the teams in, then **Lista čekanja · 2** (with "Prva
      ulazi kad se netko odjavi" beside it), the tournament's day card (U 18:00) and **Obrisane prijave** last: the
      computer's order. The rows are as before (148): Dolazak and its one button from the day on, Ubaci and the bin
      until Kolo 1 is out, Vrati on a removed one.
    - `?view=cekanje` (the old tab's address, and the computer's Lista čekanja filter) opens Prijave scrolled to Lista
      čekanja. A cancelled tournament still shows only who was signed up.
    - The bin's sheet says the first waiting team comes in only on a team in, as the Čekanje tab did (now that both
      lists share a tab, the sheet keeps which list the row is in).
    - No filters or search on the phone (my call): the three lists are short enough to scroll, as Tko igra večeras?.
    - `phonePrijave` (`_lib/ui/tournamentPrijave.ts`) gives the three lists, a cancelled tournament without Lista
      čekanja. Tests: unit `tournamentPrijave.test.ts` (the three lists, none waiting when cancelled); Playwright
      `turniri/c3-prijave.spec.ts` (the new test: ten in and two waiting, Lista čekanja below the screen until
      `?view=cekanje` brings it into view on the Prijave panel, Ubaci only on the waiting list, the bin's two texts, a
      waiting team to Obrisane prijave, Ubaci letting the other in with the limit one more; the sign-up test checks the
      four tabs and Lista čekanja on Prijave), `c3-dolazak.spec.ts` (Potvrdi dolazak on a waiting team without
      changing tabs).

151. **Novo kolo's draft no longer has sitting_out** (the user, 11.12.: "if sitting_out is obsolete then delete it").
    Nothing read it since 146 (who plays is who is here); the page only sent it back as saved. Gone from the schema,
    the draft's validation, the service, the page and the team delete; migration `draft_sitting_out_drop` drops the
    column. A page loaded before the deploy still sends it and the validation drops it (z.object). While a deploy
    builds, the old code still selects the column for a minute after the migration ran, so Novo kolo's settings may
    fail to load or save in that minute: deploy outside a league night. Tests: unit `createRoundDraft.test.ts` (an old
    page's draft is accepted without sitting_out; the two checks of its values went with it); db
    `createRoundDraft.test.ts` (saved and read back with the four settings; Obriši ekipu with a draft in its league
    leaves the draft as it was).

152. **Novo kolo on the phone: who plays first, Ne igra as the night's to-do list, Sve ekipe** (the user, 11.12.: "Just
    make the phone screen logcal and usable"; my calls, no new frame).
    - The **Tko igra večeras** card comes first, above Kola i prozor: on a league night the admin's work is who is
      here, while the number of kola and the window are set once and rarely touched.
    - **Ne igra** is a list of the same rows as the sheet (name, tags, Dolazak and the one button: Potvrdi dolazak →
      Otišli → Vrati ekipu), so a team that came without a phone or one that left by mistake is fixed right there,
      without opening the sheet. 149 made them non-buttons to keep the change in one place; with the same row and the
      same button in both places there is nothing to confuse, and the sheet is still there for a team that plays
      (Otišli) and for the night's list. Its heading says how many: **3 ekipe ne igraju**. A banned team is last (no
      button to press, Potvrdi dolazak disabled with the reason in its title, as in the sheet), `bannedLast` in
      `_lib/ui/nightTeams.ts`.
    - **Promijeni** is **Sve ekipe** (a list icon): the sheet shows every team of the league, not a setting to
      change. The note of a night for selected teams says "Popis dorađuješ pod Sve ekipe".
    - In the sheet, **Makni** is a text button like the computer's (white with a navy border), not a ⊖ icon beside
      Potvrdi dolazak, so the two can't be mistaken; Dodaj stays navy.
    - The chips' helper `sitsOutLabel` went with the chips.
    - Kept: Gotovo beside the sheet's ×, the search at the bottom, and the tournament phone's Prijave as in 150.
    - Tests: unit `nightTeams.test.ts` (banned last, each part in its order); Playwright `liga/c1-novo-kolo.spec.ts`
      (Ne igra's rows with their Dolazak and button, Vrati ekipu there brings a team back and the counts follow),
      `c1-oznake-ekipa.spec.ts` (a banned team's red Zabrana and disabled Potvrdi dolazak under Ne igra, the plain
      one's Potvrdi dolazak enabled), `c1-ekipe-veceri.spec.ts` and `c1-jedan-igrac.spec.ts` (Sve ekipe).
153. **Novo kolo opens with the night's Okupljanje; before it, it is the night it waits for, locked** (the user, 14.12.,
    after confirming a team on production on a Monday by mistake: "ne mogu potvrditi dolazak prije početka okupljanja,
    stavi preko cijelog ekrana tekst ... kada kreće okupljanje, a ovo od iza stavi disabled ... ili si pomakni
    okupljanje", and "ja sam za sljedeći datum stavio da se igra top 15, a on meni za novo kolo nudi sve ekipe").
    - **Why it happened**: Novo kolo always worked on today's night (146: "any night of any league, also without a start
      time or a night in Datumi"). On Monday 14.12. Piatnik had no night, so Novo kolo showed Monday with every team and
      took Potvrdi dolazak (Štih happens!, 14.12. 13:56, by_admin), while Wednesday 16.12. in Datumi was for 15 teams
      only.
    - **The rule**: the admin's Novo kolo opens when the teams' Tu smo does, with the night's Okupljanje (without one,
      half an hour before the start: #80). Its night is tonight's when the league has one in Datumi; otherwise the
      league's next night there, which opens with its own Okupljanje (a night without a start time on its day, from
      08:00). A league with no night in Datumi from tonight on stays as in 146 (any night, the admin confirms), so a
      league that doesn't plan its nights in Datumi isn't locked out; the data had none on 14.12. (every round of every
      league is on a night in Datumi). A night in Datumi without a start time is open the whole night, as in 146.
      Pure: `novoKoloNight` and `novoKoloClosed` (`_lib/leagueArrival.ts`).
    - **Server**: `leagueArrivals` answers for Novo kolo's night (`novoKoloOf`), with its window, its list and
      `opens` (ISO, null: open). `assertNovoKoloOpen` refuses with the text the screen shows ("Novo kolo se otvara s
      okupljanjem u 18:30." / "Liga večeras ne igra. Novo kolo se otvara s okupljanjem, sri 16. 12. u 18:30."); the
      routes ask it before Potvrdi dolazak, Otišli, Vrati ekipu (`POST /arrivals`), Dodaj and Makni (`POST
      /night-list`), and `assertHereTonight` before Kreiraj kolo. In the routes, not in `setArrivals`, because the e2e
      seed confirms teams through the service at any hour of the day.
    - **Screen** (desktop and phone, `NovoKoloLock`): over the whole of Novo kolo a white card says when it opens:
      "NOVO KOLO SE OTVARA S OKUPLJANJEM · Okupljanje u 18:30", or on a day the league doesn't play "LIGA VEČERAS NE
      IGRA · Okupljanje sri 16. 12. u 18:30", on a night for selected teams "Večer samo za odabrane · igra 15 ekipa s
      popisa", how to change it (pomakni okupljanje / dodaj večer u Datumima) and **Otvori Datume** (the desktop's
      Upravljanje ligom switches to its Datumi view, the phone goes to `?view=dates`). Under it Novo kolo
      shows that night (its tiles, its list, its teams, the phone's date under the title) faded and inert: no click,
      no Tab, no screen reader. The 15 s poll opens it by itself at the Okupljanje. The phone's navy Novo kolo card
      says "sri 16. 12. · otvara se u 18:30".
    - Not changed: a player's Tu smo (it already opens with the Okupljanje); tonight's other screens.
    - The stray arrival on production (league 3, night 14.12., team 154) has no effect: no night 14.12., and every
      screen reads its own night.
    - Tests: unit `leagueArrival.test.ts` (the night and when it opens; the texts); db `novoKoloOpens.test.ts` (the
      Monday before a night for selected teams, the night itself before and at 18:30, a league with no night ahead);
      Playwright `liga/c1-novo-kolo-okupljanje.racunalo.spec.ts` (the lock, next week's list under it, clicks that
      can't land, the server's refusal of Potvrdi dolazak, Dodaj and Kreiraj kolo, Otvori Datume; and an open page
      that unlocks by itself once tonight's night opens) and `c1-novo-kolo-okupljanje.spec.ts` (the phone's card,
      lock and Otvori Datume). `helpers/ekipeVeceri` gives tonight's night Okupljanje 00:00, so the tests that confirm teams there are
      open at any hour.
154. **Before the Okupljanje only Dolazak and Kreiraj kolo wait; the list and the settings change** (the user, 14.12.,
    the same afternoon, on 153's lock on production: "Ipak mi se ovo ne sviđa. Ono što želim da dolazak i akcija budu
    samo disableni, a da editiranje popisa bude dozvoljeno ... kad kliknem kreiraj kolo. To se ne smije moći. I onda
    mi ponudi gumbe otvori datume i ... odustani"). Replaces 153's screen; its rule (when Novo kolo's night opens, which
    night it shows) stays.
    - **Screen** (desktop and phone): no card over Novo kolo and nothing inert. Over the options a cream note (role
      status "Okupljanje", the Skica note's look) says when: "Okupljanje sri 16. 12. u 18:45 · Liga večeras ne igra, ovo
      je njezina sljedeća večer. Dolaske potvrđuješ i kolo kreiraš od okupljanja." (tonight: "Okupljanje u 18:45 ·
      Dolaske potvrđuješ i kolo kreiraš od okupljanja."). **Potvrdi dolazak** (and Otišli / Vrati ekipu) is disabled,
      its title "Dolazak od okupljanja, sri 16. 12. u 18:45". **Dodaj** and **Makni**, the steppers, Pušački stolovi and
      the notes work as on the night.
    - **Kreiraj kolo** stays enabled (also with 0 teams here) and opens a dialog instead of creating: the eyebrow ("LIGA
      VEČERAS NE IGRA" / "KOLO SE KREIRA OD OKUPLJANJA"), "Okupljanje sri 16. 12. u 18:45", how to change it, and
      **Odustani** / **Otvori Datume** (the desktop switches to Datumi, the phone goes to `?view=dates`).
    - **Server**: `POST /night-list` no longer asks `assertNovoKoloOpen`, and `changeNightList` writes the list of Novo
      kolo's night (`novoKoloOf`), so on Monday Dodaj changes Wednesday's list (before, tonight's, which on a day without
      a night has none). `POST /arrivals` and Kreiraj kolo (`assertHereTonight`) still refuse, now "Dolasci i kolo čekaju
      okupljanje u 18:45." / "Liga večeras ne igra. Dolasci i kolo čekaju okupljanje, sri 16. 12. u 18:45.".
    - **Kola, Prozor, Pušački stolovi**: the admin's saved choice (`CreateRoundDraft`) is kept for Novo kolo's night
      (`novoKoloOf`), not today's, so what is set on Monday is still there on Wednesday (before, it was saved under
      Monday and thrown away on Wednesday as an earlier night's draft; the e2e reviewer found it).
    - The phone's navy Novo kolo card says "sri 16. 12. · okupljanje u 18:45" (was "otvara se u").
    - `NovoKoloLock` is gone; `NovoKoloWaitNote` and `NovoKoloWaitDialog` in `_ui/round/CreateRound.tsx`, the texts
      in `novoKoloClosed` (`note`, `wait` added).
    - Tests: unit `leagueArrival.test.ts` (the texts); db `novoKoloOpens.test.ts` (Dodaj and Makni on Monday change
      Wednesday's list; the settings saved on Monday are read back on Wednesday); Playwright `liga/c1-novo-kolo-okupljanje.racunalo.spec.ts` (the note, a disabled Potvrdi
      dolazak, Dodaj works, Kreiraj kolo's dialog with Odustani and Otvori Datume, the server's refusals; an open page
      lets Potvrdi dolazak through once tonight's night opens) and `c1-novo-kolo-okupljanje.spec.ts` (the same on the
      phone, with Dodaj in Sve ekipe).
155. **Novo kolo's note goes into its column headers, shown on hover** (the user, 14.12., on the desktop's note under
    Bilješke: "ovo stavi kao note ikonu na kolone, makni to da ne stoji više ispod bilješki, note u header se prikazuje
    na hover"). The InfoNote under Bilješke is gone; the table's header has an (i) beside **Popis večeri** (on a night
    for selected teams), **Dolazak** and **Akcija**, a button "O stupcu …" whose MUI Tooltip (navy, hover or focus)
    holds that column's part of the old note: Popis večeri "dorađuješ ovdje gumbima Dodaj i Makni; ekipa izvan popisa
    ne igra kolo"; Dolazak "pokazuje stanje. Kolo igraju ekipe koje su tu (i na popisu su). Ekipe same potvrđuju Tu smo
    od 18:45." (or "Liga nema vrijeme početka pa dolazak potvrđuješ ti."); Akcija "Gumb jedini mijenja dolazak: Potvrdi
    dolazak → Otišli (→ Vrati ekipu ako je greška). Kad kolo krene nema preskakanja.". The header is no longer
    aria-hidden, so the buttons are reachable. The phone has no such note (its sheet keeps its line). The tournament's
    Prijave (`EntriesDesktop`) keeps its own note for now. Tests: Playwright `liga/c1-dolazak-novo-kolo.racunalo.spec.ts`
    (no note, Dolazak's and Akcija's tooltips) and `c1-ekipe-veceri.racunalo.spec.ts` (Popis večeri's).
156. **Kotizacija is per team, not per player** (the user, 14.12., while planning the repasaž, whose price is per team:
    "sve kotizacije promjeni po ekipi", and for the amounts already set: "Udvostruči iznose").
    - **Data**: migration `20261214120000_entry_fee_per_team` doubles every tournament's `entry_fee`, so a team pays
      what it paid before (20 € po igraču → 40 € po ekipi). Validation and Tournament_entry_fee_check stay 0–999 €, so
      a fee of 500 € or more would become 999 € (none on 14.12.: production's highest was 7 €, development's 20 €).
    - **Screens**: the tournament's page says "Kotizacija 40 € po ekipi" (`feeLabel`), the form's field is "Kotizacija
      po ekipi · €" (Novi turnir and Podaci, desktop and phone).
157. **Format turnira, phase 1: Švicarac + playoff is made and stored; nothing plays it yet** (the user, 14.12.: "idemo s
    paketom 1, radimo samo logiku kreacije turnira i pripremu tablica za logiku"). The rules are in
    FORMAT_TURNIRA_PLAN.md, the design on the canvas page Format turnira, the plan of the phases in
    FORMAT_TURNIRA_FAZA1_PLAN.md.
    - **Stored** (migration `20261214130000_tournament_format`): `format` (SWISS for every tournament made before,
      SWISS_PLAYOFF; GROUPS_PLAYOFF and PLAYOFF are in the enum for later), `playoff_size` (4, 8, 16, 32), `repechage`
      and `repechage_fee` (euros per team, 0 without one), `playoff_best_of` (the games of a match in each round, the
      first round first, the final last; odd, 1–9) and `third_place_best_of`. CHECK constraints: Švicarac has none of
      it; Švicarac + playoff has two Kolos at least, a size of 4, 8, 16 or 32 and the games of each of its rounds and
      of 3rd place; repasaž only with Švicarac + playoff, priced 0–999 € and 0 without one.
    - **Rules** (pure, `_lib/tournamentFormat.ts`): the drops out of A (`eliminationSchedule`: nobody after Kolo 1,
      then even drops as equal as they can be with the bigger ones first, only the last may be odd — an odd number of
      teams, or playoff 4 with its one team from A; 48 teams, 9 Kolos, playoff 16 → 6, 6, 6, 6, 6, 6, 4, 4 and 4 are
      left), the playoff's quarter from A and the rest from B, its rounds' names, the games a new playoff starts with
      (Novi turnir's design: 1 before the quarter-final, 3 to the semi-final, 5 in the final, 3 for 3rd place),
      "1 partija" / "do 3 pobjede", and what a format may be (`formatErrors`): Grupe + playoff and Playoff "Ovaj
      format još nije dostupan.", Najveći broj ekipa at least the playoff's size, two Kolos.
    - **Trajanje turnira** (the user, 14.12., `durationEstimate`): how long a tournament runs, for Novi turnir. Every
      game of the Swiss counts its full Vrijeme partije, as a Kolo lasts as long as its slowest table. A playoff match
      lasts as many games as it takes to win and a round as long as its longest match, the final and 3rd place at the
      same time; the estimate is the expected length between equal teams, with the shortest and the longest outcome
      around it. 5 minutes of break after every Kolo and round but the last. The design's 9 Kolos of 2 games of 35
      minutes with playoff 16: 10 h 30 min + 8–12 games of playoff (≈ 6 h 20 min) + 1 h of breaks ≈ 17 h 50 min
      (16 h 10 min – 18 h 30 min), from 10:00 over at about 3:50.
    - **API**: Novi turnir and Podaci take `format` with the rest of its settings; Švicarac drops whatever the form
      still holds of a playoff, no repasaž drops its price. A request without `format` (today's form, which doesn't
      know formats yet) makes a new tournament Švicarac and leaves a changed one's format as it is, and its Broj kola
      and Najveći broj ekipa are checked against that format. Once Kolo 1 is out the format, the playoff's size and
      the repasaž with its price stay ("Turnir je počeo: format, playoff i repasaž se više ne mijenjaju."); the games
      of the playoff's matches still change. The tournament's card (`TournamentCard`) carries the six fields.
    - **Guard until phase 2**: Složi Kolo 1 of a Švicarac + playoff tournament is refused ("Švicarac + playoff se još
      ne igra u aplikaciji."), so it is never played as a plain Swiss by mistake. Sign-ups work as for any tournament.
      Phase 2 (A and B, buying the repasaž, the playoff) has to be live before the day of the first such tournament.
    - **Not yet**: the form (format cards, playoff and repasaž fields, Kako će teći, Trajanje turnira) and the player's page (chips,
      the format and repasaž rows, Kako se igra, "Prva tri mjesta" under Nagrade) are the next packages.

158. **Format turnira in Novi turnir and Podaci (phase 1, package 3)** (the user, 14.12.: "preimenuj pa kreni da"; the
    canvas page Format turnira, FA1 Novi turnir on the computer and FA2 Repasaž Ne and a plain Švicarac, after the A/B
    rename to Glavna/Repasaž).
    - **Format i prijave** starts with the four format cards (Grupe + playoff and Playoff greyed with "Uskoro", read
      after their name). Švicarac + playoff adds **Playoff i repasaž**: Ekipa u playoffu 4 · 8 · 16 · 32 with who goes
      ("4 iz Glavne besplatno, 12 iz Repasaža." / without a repasaž "Prvih 16 po poretku nakon zadnjeg kola."),
      Repasaž Da · Ne and Cijena repasaža · € po ekipi (10 € to start), then a stepper for the games of each round,
      Za 3. mjesto before the final, odd 1–9 with "do 2 pobjede" under each. A new playoff starts at 16 with a
      repasaž and 1, 3, 3, 5 games and 3 for 3rd place; another size keeps the games from the final back
      (`resizeBestOf`: 8 → 3, 3, 5). Switching to Švicarac and back keeps what was picked; Švicarac sends none of it.
    - **Trajanje turnira** under Vrijeme partije, Najveći broj ekipa and Kotizacija: Švicarac, Playoff (with its
      range) and Pauze, the total with its shortest and longest, and from Početak when it ends
      (`durationSummary`, DECISIONS 157), with the note that 5 minutes of break between Kolos are counted. On the
      phone too.
    - **Kako će teći** (the computer's right column, Novi turnir and Podaci, only for Švicarac + playoff): for
      Ekipa na turniru (Najveći broj ekipa, 48 without one, until the admin changes it there) how many play in Glavna
      in each Kolo and drop after it (`eliminationSchedule`), and the playoff's places from Glavna (navy) and from
      Repasaž (cream); without a repasaž "Nitko ne ispada. Nakon 6 kola prvih 8 po poretku ide u playoff." An
      example only: nothing is stored.
    - **What the format allows** (the user, 14.12.; server and form alike, `withFormatRules`, `formatErrors`):
      Prijave Cijeli turnir only with a plain Švicarac ("Cijeli turnir samo za obični Švicarac. U vrijeme početka
      prijave se zatvaraju."), Automatska kola not with a repasaž ("S repasažom kola objavljuješ ti, da stigneš
      naplatiti repasaž. Playoff ide sam."). Picking such a format switches the option off and greys it
      (Segmented items can be disabled now); the server refuses a request with it, also one without `format`.
    - **Once Kolo 1 is out** the format cards, Ekipa u playoffu, Repasaž and its price are disabled with "Turnir je
      počeo: format, playoff i repasaž se više ne mijenjaju."; the games of each round still change. Podaci's note
      says "osim datuma i formata". In phase 1 only a Švicarac can start (DECISIONS 157's guard).
    - **Where it differs from FA1** (the plan: the form isn't laid out again, the new parts go into its sections,
      league components before the frame): Playoff i repasaž and the games come right after Broj kola · Partija po
      kolu · Zvanja, Trajanje turnira after Vrijeme partije · Najveći broj ekipa · Kotizacija and its note, before
      Iduća kola and Prijave (which the format now touches). The phone has the same fields in one column and no Kako
      će teći (no right column, no frame for it).
    - **Round names** (the user, 14.12., with the A/B rename): the playoff's rounds are "1/16 finala", "1/8 finala",
      "1/4 finala", "1/2 finala" and "Finale" everywhere, on the steppers and in Trajanje turnira, instead of
      Šesnaestina finala, Osmina finala, Četvrtfinale and Polufinale (`playoffRounds`; its unit test changes with it).
    - The form's format logic is pure in `_lib/ui/formatDraft.ts` (what the form holds of a stored format and sends
      back, a field's change, which field an error belongs to, Kako će teći's number of teams).
    - Tests: unit tournamentFormat (round names, resize, the flags, `durationSummary`) and formatDraft (a stored
      format comes back unchanged, Švicarac and back, the errors' fields, the preview's teams), db tournamentFormat
      (the flags from Novi turnir, Podaci and the API's validation, also without `format`), Playwright
      c3-format.racunalo (Novi turnir with playoff 8, the flags, Švicarac and back, Najveći broj ekipa below the
      playoff, Trajanje turnira, Kako će teći, stored and changed in Podaci; a started Švicarac and a started
      Švicarac + playoff locked, its games still saved).

159. **The tournament's page says its format (phase 1, package 4, cut down)** (the user, 14.12.: "Jedini cilj je da
    kreiranje i pregled radi … da ljudi vide da je kreiran … da se ljudi mogu prijaviti. Ovo ostalo mi je nebitno.").
    - O turniru's format row: a Švicarac as before ("9 kola", "Igra se u parovima · jedan poredak"); Švicarac +
      playoff "9 kola švicarca + playoff 16" with "Od 2. kola ispadaju zadnji · repasaž za ispale" (without a
      repasaž "Nakon švicarca prvih 16 ide u playoff"), and the playoff's icon. Under Kotizacija a Repasaž row:
      "Repasaž 10 € po ekipi", "Kupuje se na turniru, kod organizatora" (0 €: "Repasaž bez plaćanja", "Ekipa koja ispadne nastavlja u Repasažu"); none without
      a repasaž. `formatRow` and `repechageRow` in `_lib/tournaments.ts`.
    - Sign-ups to such a tournament work as to any (DECISIONS 157 left them alone).
    - **Left out for now** (FM1 and FM2, the plan's package 4): the chips under the title, the Kako se igra card and
      its Primjer sheet, "Prva tri mjesta" under Nagrade, the format on the tournament cards in the lists, the
      seed's scenario. They come with phase 2 or when the user asks.
    - Tests: unit tournaments (the rows), Playwright c3-format (phone: the rows, a team signs up; a Švicarac as
      before).
160. **Švicarac + playoff while it is played, phase 2 package 1: the rules as pure logic** (the user, 15.12.: "ok idemo
    sada s pisanjem plana logike i vođenja tunrira", then "Da, kreni"; the plan in FORMAT_TURNIRA_FAZA2_PLAN.md, the
    rules in FORMAT_TURNIRA_PLAN.md §4, §5, §9, §10). `_lib/tournamentStages.ts`, no database and no screens yet.
    The user's answers (15.12.):
    - **Uneven drops:** when more or fewer teams drop than the plan says (a level pair on the line, extra leavers),
      the drops still to come are made again from Glavna's size by the same rule (`dropPlan`; `spreadDrops` is the
      rule, shared with `eliminationSchedule`). Made again after a Kolo played by the plan, it is the same plan.
    - **Players:** no Odlazimo in the playoff; Početna opens the ladder the team is in; teams that dropped without a
      repasaž are in no ladder (until now proposals in §9).
    - **The playoff's rounds from the second** go out by themselves; only the first is a draft and Objavi.
    - **Final standings:** 1–4 from the final and the match for 3rd place, then the teams out in each earlier round
      (the later round first, by seed), then Repasaž by its standings, then the teams that dropped without one (the
      later the higher), then the ones that left.
    How the rules are read:
    - The playoff's rounds are Kolos after the Swiss ones (`koloCount`, `koloStage`, `koloName`, `koloPill`); the
      last round's place 2 is the match for 3rd place (`playoffTable`). A playoff table ends at the majority of its
      games (`majority`, `matchWinner`, `tableOver`).
    - Who is in Glavna and Repasaž is worked out from the tables and three facts per team (`stageState`): dropped
      after Kolo k (stored when the next Kolo is published; counted from the standings until then), plays in Repasaž
      from Kolo k (a payment counts only for a team that dropped before that Kolo), and left or excluded after Kolo k.
    - A team that leaves Glavna in a Kolo is one of its drops. A level block across the line (points, difference and
      head-to-head, `rankStage`'s tie) stays whole unless that leaves Glavna odd, then drops whole, as §10.4 says
      word for word: with an even Glavna and even drops a level pair on the line therefore always drops, one more
      than the plan, and with an odd Glavna it stays, one fewer.
    - **After the last Kolo** a level block on the line always stays (the user, 15.12., "Obje ostaju"): Glavna plays
      no more, so being odd doesn't matter, and nobody drops by the alphabet. The playoff then takes more than its
      quarter from Glavna (playoff 16: 5) and as many fewer from Repasaž (11).
    - Glavna odd with anyone in Repasaž: Glavna's last plays the best team of Repasaž **it hasn't met** (§5 says the
      first; a Swiss avoids a repeat when it can, so the first it hasn't met, the first if it met them all).
    - Seeds: Glavna's teams left (in Glavna's order), then Repasaž, cut at the playoff's size; places 1–16, 8–9,
      5–12, 4–13, 3–14, 6–11, 7–10, 2–15 (`bracketOrder`); missing teams are free passes for the best seeds.
    - Tests: unit tournamentStages (a whole 48 and 47 team Swiss played by the logic, the drops, the line, the
      payments and their lock, the pairs with both ladders, the playoff's rounds, the final standings).
161. **Kako će teći shows each Kolo's chance for the playoff** (the user, 15.12.: "pored ovog broja … želim da piše
    postotak prolaznosti u playoff, odnosno šanse za ulazak u playoff"; "naravno, to je samo procjena").
    - With a repasaž, each row of Glavna po kolima gets a column **u playoff**: the chance that a team that drops out
      after that Kolo and buys the repasaž reaches the playoff. Kolo 1 and Kraj have none, nor a Kolo that drops
      nobody. A line under the rows says what the number is and what it assumes.
    - An estimate, the hidden calculator's model (3ef44c48): every team equally strong, every game 50/50, **half of
      the teams that drop out buy** (fixed; the calculator lets one change it), the app's rules for drops, carried
      points, the cross table and the bye. The tournament is played up to 3000 times in the browser with a fixed seed,
      so the same settings always show the same numbers. `repechagePlayoffChances` in `_lib/repechageChances.ts`.
    - It follows Ekipa na turniru, Broj kola, Partija po kolu and the playoff's size; not stored.
    - Tests: unit repechageChances (all buyers fit → 100 %, later drop → better chance, more buyers → smaller early
      chance, same numbers every time), Playwright c3-format.racunalo (the column, its order, the line).

162. **A Početak moved back into the future before Kolo 1 reopens Potvrda dolaska** (production, 15.12. 00:38: the
    user made "Adventski turnir" and it said "Potvrda dolaska zatvorena u 15:30" for 20.12. with its sign-ups
    closed; "to treba biti nadolazeći turnir … ispravi pod hitno").
    - Why: the start time's switch (`closeArrival`) runs at the first read once Početak has passed. The tournament
      was first saved with a date already past (its `arrival_closed_at` is 0.7 s after `created_at`; the switch only
      runs once Početak has passed, so the stored date then was not 20.12.), and Podaci then put the date right, but
      nothing undid the switch. Format (Švicarac + playoff) had nothing to do with it: a tournament made for a later
      day stays open.
    - Now `updateTournament`: before Kolo 1 (`started_at` empty), when the switch has run and the new Početak is
      still ahead, `reopenArrival` undoes it: `arrival_closed_at` empty, sign-ups open, the teams it left inactive
      play again, and `applyLimit` puts the waiting list back in sign-up order (the switch may have let confirmed
      waiting teams in). On another date Tu smo starts over (confirmations and Odlazimo/Otišli cleared); on the same
      date (a later Početak) confirmed teams stay confirmed and the teams that left stay out. Excluded teams stay
      out. Podaci that keep Početak in the past change nothing.
    - Sign-ups open even if the admin had closed them by hand before the switch: the switch had closed them anyway,
      and a tournament put back before its day is the one Novi turnir makes.
    - Production's tournament 10 was put right by hand the same night (no teams, no Kolos): `arrival_closed_at`
      NULL, `registrations_open` true.
    - Tests: db arrivalReopen (a later day stays open when read; a past date put right opens again; the teams'
      switch undone on another date, Otišla too; a later Početak on the same date; Kolo 1 out before Početak and
      Podaci that keep it past change nothing), red before the fix and with the started_at guard or the left_at
      reset taken out.

163. **Nagrade: each prize of a place on its own line** (16.12., the user: on the phone the opened Nagrade card was
    hard to read; "kada ekspandam jedno ispod drugog … svaka nagrada ekstra ide u novi red").
    - The card shows a place's prizes as a list, one per line (`prizeItems`): the prize field's items bold, the
      description's below them, with a dot before each when there is more than one.
    - The fields stay text: a new line, a comma, ";" and "+" separate prizes, and a leading "i", "te" or "plus" goes
      ("200 € + pehar", "i medalje" → 200 €, Pehar, Medalje). A comma always splits, also inside a description
      written as a phrase ("domaći, iz Drniša" → Domaći, Iz Drniša): listing prizes with commas is the common case,
      and the form's description field is now multi-line with "svaka u svoj red", so an organizer writes a phrase
      without a comma.
    - The closed card's line stays "Ukupno … €" when every place's prize is euros (descriptions don't change it), and
      the names when there are no descriptions and they fit 32 characters; else how many prizes there are
      ("12 nagrada · prva četiri mjesta"), so it never runs over two lines.
    - No new column: the existing prize and description fields carry the list, so tournaments already saved show the
      new way at once.
    - Tests: unit tournaments (prizeItems, prizeSummary). Layout of the card and the form: no test (testovi).

164. **Nagrade: one field per place, every prize in the same black text** (17.12., the user on development after 163:
    "želim jedno polje za unos … da mogu lupiti enter i da mogu scrollat gore dole, a ne scrollat lijevo desno …
    ne treba mi onaj sivi tekst ispod, sve je lijepo u crnom tekstu").
    - The form (Novi turnir, Podaci, phone and computer) has one field per place instead of Nagrada and Opis: a
      textarea that wraps long lines and grows downwards (`field-sizing: content`, rows as a fallback), Enter starts
      a new line. No placeholder.
    - Stored without a migration in the two columns there are: the first non-empty line is `prize` (VarChar 100), the
      other lines `description` (VarChar 200), empty lines dropped (`prizeOfText`); a saved place reads back as
      prize + new line + description (`prizeText`). The form says which place is too long (`prizeTextError`) before
      the server's limits would.
    - The Nagrade card shows every prize alike (15 px, 600, ink), a dot before each when there are more than one;
      163's bold prize over a grey description is gone. The splitting rules of 163 stay.
    - Tests: unit tournaments (prizeOfText, prizeText, prizeTextError); Playwright c7-svoj-turnir (one field, Enter,
      no sideways scroll, the columns stored, the card's list, Podaci reads it back).

165. **Dnevni poredak lige: Ukupni poredak is its first tab, and it is the season table after the night shown** (the
    user, 16.12.: "Želim da je na početku svakog dnevnog poretka i ukupni poredak … da neki igrači koji nisu dio lige
    mogu vidjeti ukupni poredak"; then "ukupni poredak se isto mijenja ovisno koji datum se gleda").
    - The tabs are Ukupni poredak · Tablica okupljanja · Kolo 1 … on every night, also one without a Kolo. The
      night's table still opens first; `?tab=ukupni` keeps Ukupni poredak in the address (a reload, Back, and the
      computer not jumping to the live Kolo).
    - The date arrows move Ukupni poredak with the night: it stays open and shows the table as it was after that
      night (`/api/leagues/[id]/standings?date=`, `seasonAfterNight` in `_lib/movement.ts`): the tables played by
      then, won/drawn/lost as TeamScore counts them, the head-to-head of those tables only, and the +/− since the
      league's night before it (none after its first night). A Kolo's tab goes back to the night's table on another
      date.
    - The +/− is on every night's table but the league's first, also the last night of a league that is over (the
      user, 17.12., on Pitanik 2024/25's last night: "zašto ne piše promjena mjesta za svaku ukupnu tablicu"): a
      night's table says what that night changed. The league's own Ukupni poredak (/league/[id]/standings, the table
      now) still drops it once the league is over (DECISIONS 104).
    - Dnevni poredak itself still needs a login, as before; the season table read stays public.
    - Tests: unit dailyTabs, seasonAfterNight; db standings (the table after night 1, the last night = now, and a
      league that is over: its last night keeps the +/−, the table now doesn't); Playwright navigacija/nav-dnevni-ukupni.

166. **Natjecanja: the date tile has the weekday, and a competition's name goes on two lines at full size** (the user,
    17.12., with a screenshot of Završeno: "povećati svaku ikonu natjecanja da se na box doda dan u tjednu na hrv. I
    onda … da se poveća font za imena natjecanja koja idu u dva reda"; sketches on the canvas "Natjecanja · datumska
    kartica i imena", the user picked C: "C je najbolji", after "smanji malo broj").
    - The tile in a Natjecanja row (NatRowLink, also Karta's place card and Moj profil · Moja natjecanja) is 54×64:
      a band on top with the weekday (PON … NED, dateTile's weekday), navy for a tournament and green for a league
      night, then the day (18 px) and the month. The live corner stays.
    - The name uses FitText option D (ROW_NAME_STEPS): one line at 16 px, then two lines at 16 px, then "…" on the
      second line, instead of a team name's steps (smaller, then two tiny lines, DECISIONS 141). The line under it
      stays option B.
    - The main canvas's N1–N3 frames show the same tile.
    - Tests: unit fitText (option D); Playwright navigacija/nav-natjecanja-imena (16 px on two lines, the weekday on
      the tile).

167. **Knjiga žalbi: a player's complaints to the admin, as a thread, on Zajednica** (the user, 17.12.: "Na ekranu
    zajednica treba dodati knjigu žalbi kao zadnju sekciju … igrači vide samo svoje žalbe"; answers in
    KNJIGA_ZALBI_PLAN.md; canvas frames "Z3–Z7 · Knjiga žalbi · igrač" and "ZA1–ZA3 · admin", where the user asked for
    a row like Rejting and Ekipe and a small circle for the count).
    - Zajednica's last row is Knjiga žalbi, for a signed-in player. Its line says what is new: "Novi odgovor na tvoju
      žalbu" with the red count, "N žalba čeka odgovor admina", "Admin je odgovorio", "Sve žalbe su riješene", or
      "Pošalji žalbu adminu". The Zajednica tab gets the red dot only while an answer is unread: the one exception to
      answer 12 of the redesign (nothing counted on Zajednica).
    - /zalbe: Moje žalbe, Otvorene (a new answer first) and Riješene, each with its state: Novi odgovor, Čeka admina,
      Odgovoreno, Riješena. Nova žalba: a title (60) and the text (1000), text only, no link to a league or table, at
      most 5 open a player. The thread: the player's messages on the right, the admin's on the left, by day (Zagreb
      time). Nothing is edited or deleted; a player writes more messages while it is open.
    - Only the admin (new capability `complaint.manage`, ADMIN only, not the organizer) reads every complaint,
      answers and marks it resolved (with a confirmation). A resolved complaint is read only; a new question is a new
      complaint. Someone else's complaint is "Žalba ne postoji." to a player.
    - The admin's ways in (the plan left them open, decided here): on the phone a Žalbe row on Večer above Bilješke
      lige, with the count of those waiting; on the computer the menu item Žalbe under Admin with the count, and the
      list beside the picked complaint (/zalbe?z=). Tabs Čekaju (the player wrote last, oldest first, with the count
      circle), Odgovorene, Riješene. A player on the computer has Knjiga žalbi in the menu, with the count of new
      answers.
    - New answers are found by reading (the lists at most once a minute, an open thread every 20 s); no push, no email.
    - Tables Complaint and ComplaintMessage (migration 20261217120000_knjiga_zalbi, new tables only): who wrote last
      and when are kept on the complaint, and the player's last opening (`player_read_at`); CHECKs on the lengths and
      on resolved ⇔ resolved_at. A message and Označi kao riješenu take the complaint's row lock and their time after
      it, so a message lands before resolved_at or is refused; Nova žalba counts the open ones under the player's row
      lock, so two at once never make a sixth.
    - Tests: unit zalbeRules, pageGate; db zalbe (also two Nova žalba at once, red without the lock, and messages
      during a resolve); Playwright zalbe/knjiga-zalbi (phone: player → admin → player → resolved) and
      zalbe/knjiga-zalbi.racunalo (the admin's two panes and menu counts) on their own seeded players
      (e2e/seed/scenarios/zalbe.ts, seeded last), page crawl rows for /zalbe.

168. **Švicarac + playoff is played (phase 2, package 2: database and services)** (the user, 15.12. night: "rokaj sve do
    jutra do kraja, nemoj pushati nigdje … Sve roka i sve faze odradi"; the plan FORMAT_TURNIRA_FAZA2_PLAN.md §5, the
    rules DECISIONS 160). Local commits only, nothing pushed.
    - **Migration** `tournament_stages` (columns and checks only, safe at any time): TournamentTeam `eliminated_kolo`,
      `repechage_from`, `repechage_at`, `repechage_by`; Round `majority`, `bracket_slot`; a playoff table plays 1, 3,
      5, 7 or 9 games, never an even number (Round_matches_per_round_check), a Swiss table 1 or 2 as before.
    - **Kolos** (`service/tournament/stages.ts`, called from `kola.ts`): Kolo 1 is drawn as in any tournament; Kolo 2…N
      pair Glavna and Repasaž (`nextSwissTables`); Kolo N+1 is the playoff's first round from the seeds, its tables
      numbered by their place (the final 1, 3rd place 2; smoking tables not looked at, §11 E); later rounds from the
      winners. The tournament keeps Broj kola: Dodaj kolo and a changed Broj kola after the start are refused (§11 H).
    - **Objavi** stores the drops after the Kolo before (`eliminated_kolo`) and takes the repasaž from a team that a
      correction kept in Glavna. A draft seating other teams than its plan seats now is refused (Složi ponovo), and is
      made again by itself after a repasaž switched, a team leaving or coming back, or a corrected result
      (`remakeStaleStagedDraft`).
    - **Objavi by itself:** with a repasaž no Swiss Kolo (Automatska kola can't be on, DECISIONS 157); without one as
      Automatska kola says; the playoff's first round never (the last Kolo's repasaži are collected first); its later
      rounds as soon as the round before is played (§11 C), but only after a table closes: a round the admin deleted
      comes back as a draft on the page's next read, so a result can be corrected first.
    - **Repasaž** (`setRepechage`, `PATCH …/teams/[teamId]` `{repechage}`): on only for a team that dropped after a
      Kolo played to the end, from the first Kolo not published (a team out after the last Kolo from the playoff:
      only Repasaž's standings); off until that Kolo is published, then "Repasaž je zaključan"; none once the playoff
      is out.
    - **A playoff table** closes at the majority (`roundAfterMatch` with the wins, `finishOngoingMatch`); no game opens
      after it; Nedolazak and Uredi ishod give it the majority (3:0 of 5), the bye's table too. A correction that
      leaves it without a winner, decides a table still played, or changes who goes on once the next round is made is
      refused (§11 F). No Novi stol and no changed pair in a playoff round (its tables are the bracket's places).
    - **Leaving:** no Odlazimo in the playoff; once started only a team of Kolo 1 comes back, and not in the playoff:
      by its Tu smo · Želimo uskočiti, and by the organizer's Vrati ekipu or Aktivna alike. A team that doesn't play now (Odlazimo, Otišli, excluded) left after the last
      Swiss Kolo it has a table in: from Glavna it is one of that Kolo's drops (§10.2).
    - **Obriši kolo:** only the last Kolo made; a published one counts the drops before it from the standings again.
    - **The end:** the tournament is finished when the final round is played (`tournamentPhase` with `koloCount`);
      the standings are the Swiss Kolos' only.
    - **Still closed to organizers:** `playable` stays Švicarac only, and Složi kolo's route (`refuseUnplayable`)
      refuses Kolo 1 of Švicarac + playoff as in phase 1 until its screens are done (package 6 opens it). The service
      plays the format already, so its tests reach it.
    - Tests: db tournamentStages, all through the services with every game played in hands and corrected on the
      admin scorepad (`updateHand`, `deleteHand`): A, 12 teams, 4 Kolos, playoff 4 with a repasaž, from Kolo 1 to the
      final (drops, Platili repasaž, its lock and a late one, a correction lifting a paid team back into Glavna, Obriši
      kolo of a published Kolo and of the final round, a Glavna team going home, playoff games changed in Podaci and
      Pušački stolovi left out of its tables, a correction changing seed 1, the majority, §11 F refusals, no Novi stol
      and no changed pair, no Odlazimo and no way back in the playoff, the end, the checks); B, 3 teams without a
      repasaž and with Automatska kola (the playoff's first round waits, free passes, a final nobody sat at given by
      Uredi ishod, no way in for a team that didn't play Kolo 1); C, 7 teams (a team going home while Kolo 2 waits and
      coming back by Tu smo and by Vrati ekipu, the mixed table). Kolo 1 is seated by the test, so a
      run is the same every time. db tournamentFormat (the route refuses Kolo 1, the service draws it), unit
      tournamentStages (the planned tables, the winner of a playoff table), roundClose (a table closed at the
      majority), tournamentFormat (playable).

169. **Švicarac + playoff on the organizer's screens (phase 2, package 3: Kola, Poredak, Prijave)** (the user, 15.12.
    night, as 168; the canvas Format turnira FD1–FD6, the plan FORMAT_TURNIRA_FAZA2_PLAN.md §6). Local commits only.
    - **Kola** (computer and phone): every Kolo by its name (Kolo 3, 1/2 finala, Finale) and the playoff's pills, a
      Swiss Kolo's line with its drops ("ispada 4" while it is played, "ispalo 4" once it is, the last one "u Glavnoj
      ostaje 1"), a playoff round's tables and games ("2 stola · do 2 pobjede", the final with the match for 3rd
      place). Kolo N od M counts the playoff's rounds too (`kolo_count`).
    - **A playoff table** shows its games, never a point difference: on the phone as any table, on the computer the
      games big and under them "partije" once it is over, or the game being played with its points ("2. partija ·
      312 : 280", `gamesCaption`). A playoff round has no Uredi stolove (its pairs are fixed, 168); its Skica says
      "Iz kostura playoffa". Obriši kolo only on the last Kolo made (`stagedKoloRemovalOf`).
    - **Poredak:** pills Glavna N and Repasaž N; Glavna's red line above the teams that drop: "Ispadaju nakon Kola 3 ·
      4 ekipe" with "Po trenutnom poretku. Nakon Kola 4 ispada 3." while the Kolo is played, "Ispali nakon Kola 3"
      once it is played to the end (then they are out); Repasaž's navy line "U playoff idu prva 3"; without a repasaž
      only the navy line in Glavna. Kako se računa says who drops and how many the playoff takes from each.
    - **Prijave:** each team's line (Glavna, Ispali nakon Kola 2, Repasaž od Kola 3, Otišli nakon Kola 3), the
      Repasaž column with its switch (grey until the team drops, locked once it plays in Repasaž), the filter Ispali
      bez repasaža with its count and, on the computer, the card "Kolo 2 je gotovo" (dropped, paid, unpaid). The phone
      has the switch in each row and the same filter.
    - **The draft's warning** "Popis ekipa se promijenio" compares a Švicarac + playoff draft with the teams its plan
      seats (Glavna's and the payers, the playoff's seeds: `nextSeats`), as Objavi does; before, it compared it with
      every team still playing and so warned on every Kolo after Kolo 1.
    - **The final standings** (§11 D, `finalOrder`): once the final is played, Poredak, the winner and Vaše mjesto
      follow the playoff's places (final, 3rd place, then by the round a team went out in, Repasaž, the rest); each
      team's numbers still count the Swiss Kolos only (168). Složi offers a playoff round too: the Kolos to make
      count the playoff's rounds (`kolo_count`), not Broj kola.
    - **The route's gate** (`refuseUnplayable`) refuses only the first Kolo; a tournament the service started (the
      tests', the generated world's) is run from the screens to its end. Package 6 opens Kolo 1.
    - **Generated world:** "Kup s repasažem" (`tournaments.staged`): 12 teams, 4 Kolos, playoff 4 with a repasaž, Kolo 1
      and 2 played, Kolo 3 waiting as a draft, one of the 4 out of Glavna paid.
    - Tests: unit tournamentStageUi (the words of each screen), tournamentStageView (the next Kolo's seats, the line
      with a team gone from the top), ui (a playoff table's games, the computer's row), tournaments (Obriši kolo of the
      last Kolo only, Broj kola kept), tournamentPrijave (the filter); db tournamentFormat (a started tournament passes
      the gate), tournamentStages (the screens' read: playoff tables named, Složi for the final round, the winner and
      the final standings' top 4); Playwright c3-repasaz on the computer (who dropped by
      the test's own count of the standings, a team paying, a wrong one switched on and off, Objavi Kolo 3 and the
      lock, a late payment from Kolo 4, Poredak's line and pills) and on the phone (Kola's lines, the switch and the
      filter, the lone Repasaž team's bye in Skica).

170. **Švicarac + playoff on the players' phones (phase 2, package 4: Početna, the team's card, Poredak i rezultati)**
    (the user, 15.12. night, as 168; §11 B1–B3; the canvas Format turnira FP1–FP5, the plan FORMAT_TURNIRA_FAZA2_PLAN.md
    §7). Local commits only.
    - **Početna's pills** (`homePills`): Glavna and Repasaž (or Poredak without a repasaž), then every Kolo by its name
      (Kolo 1, 1/2 finala, Finale). Open at first (B2, `homeOpenPill`): the standings the team is in, Repasaž for a
      team out of Glavna (paid or not); once the playoff is published, the round being played or the last one.
      Glavna's red line and Repasaž's navy line as on the organizer's Poredak (169); a line that falls after the last
      row shown is drawn under it.
    - **The team's card:** the table says where it is played: "Kolo 3/4 · Glavna", "Kolo 3/4 · Repasaž" or "1/2 finala ·
      do 2 pobjede" (`stageTableLabel`; Kolo n/m counts the Swiss Kolos). Between Kolos the next one ("Kolo 3 uskoro"),
      after the Swiss Kolos "Playoff uskoro", then "Finale uskoro" or, for a 1/2 finala loser with a match for 3rd
      place, "Za 3. mjesto uskoro" (`stagedNext`). A team out of Glavna that hasn't paid gets **Ispali iz Glavne**: its
      place and numbers after the Kolo it dropped in, the price ("Repasaž je 10 € po ekipi.") and when to pay; before
      the last Swiss Kolo "Možete i kasnije, prije bilo kojeg kola" (`droppedCard`). Paying is its way back in, so it
      has no Odlazimo; nor has a team once the playoff is out (B1). Kraj turnira comes when the team's tournament is
      over: out of the playoff ("Niste u playoffu"), out in a round ("Ispali u 1/4 finala"), the final or the match
      for 3rd place played ("1. mjesto"…, from the final standings once the final is over; `stagedTeamDone`,
      `stagedEndTitle`).
    - **A playoff table** on the phone: its header "Stol 1 · 2. partija" while a game is played, "Stol 1 · Finale · do 3
      pobjede" when the round has more than one match (`tableHeading`); its rows the games won and the game's points,
      never a difference (169).
    - **Who players see (B3):** while the tournament is played, a team out of Glavna without a repasaž is in nobody's
      standings but its own (`stageForPlayers`, `hiddenFromPlayers`): not in Glavna, not in the flat Poredak, not on
      the results page; the red line still counts it ("Ispali nakon Kola 2 · 4 ekipe") and, when nobody under it
      paid, closes the list (`glavnaLine` lets the line sit after the last row). The team itself sees itself under the
      line. The organizer and the admin see every team. Once the final standings exist, everyone is shown.
    - **Dropping is not out:** a team under the line of the Kolo still being played is only dropping by the standings
      now, and still plays: the players see it, it gets no Ispali iz Glavne card and Početna opens Glavna for it. A team
      is out once the Kolo it went out after is played to the end, or a later one is out (`final` on the stage's
      teams). Found by the db test of B3, which saw 4 Glavna teams hidden while Kolo 3 was not played at all.
    - **Poredak i rezultati:** the same pills (Glavna, Repasaž, the Kolos by name), open on the viewer's own
      standings; with the final played, the final standings (§11 D) and the Kolos.
    - **A team that is out is not a team joining late:** "Uskačete sljedeće kolo" is for a team added after the start
      of a Švicarac tournament only. Švicarac + playoff takes nobody in after the start, so a team without a table in
      the last Kolo (out of Glavna, out of the playoff) no longer gets that card (`playsFrom`). Found by the test of
      the team out of the playoff, red before the fix.
    - **Waiting for a Kolo** (`waitsForKolo`, `liveProgressLabel`) counts the playoff's rounds (`kolo_count`): after
      the last Swiss Kolo the tournament is still played.
    - **Generated world:** "Kup u playoffu" (`tournaments.playoff`): 8 teams, 2 Swiss Kolos played, playoff 4 without a
      repasaž, its 1/2 finala published with table 1 being played (a game won, the second under way) and table 2 over.
      Every team of both staged tournaments has an onboarded player, and their teams come from the leagues, so the
      teams in no league that tests pick stay free (`pickTeams` › `among`).
    - Tests: unit tournamentStageUi (pills, the open pill, the card's label, Ispali iz Glavne and none while dropping,
      the line closing the list, the next round, Kraj turnira's title), tournamentStageView (players' Glavna without
      the unpaid, the line, the own team, the dropped place counting hidden teams, nobody hidden while the Kolo is
      played), ui (a playoff table's heading), tournaments (waiting counts the playoff's rounds); db tournamentStages
      (with Kolo 3 out: a Glavna player, a guest, an unpaid team's player and the organizer each get the teams they
      should; plays_from null for a team out, red before the fix); seed:verify checks a playoff table's last game is
      its winner's; Playwright
      c3-playoff on the phone: a Glavna player (the line, the payer under it, the unpaid nowhere, also for a guest on
      Poredak i rezultati; the payer switched off and the line closes the list), a dropped team (the last one: its
      place counts the hidden teams above it; numbers by the test's own count, price, no Odlazimo, Repasaž open on
      Početna and on Poredak i rezultati; the organizer takes the money and its card says Kolo 3/4 · Repasaž; a guest's
      Repasaž pill stays in the address, ?repasaz=1, red without it; with the payer off the line closes the list on
      Poredak i rezultati too), the 1/2 finala table being played
      (Nastavi igru, no Odlazimo, the games and the game's points), the winner's Finale uskoro, the loser's Za 3.
      mjesto uskoro, the team out of the playoff's Kraj turnira, and Poredak i rezultati's line under the 4th.
171. **Kolo preko cijelog ekrana for Švicarac + playoff (phase 2, package 5)** (the user, 15.12. night: "Sve roka i sve
    faze odradi"; canvas Format turnira FD7–FD9, note ft-d5; the plan FORMAT_TURNIRA_FAZA2_PLAN.md §8). Local commits
    only, nothing pushed.
    - **A Swiss Kolo with Repasaž playing:** the tables in two columns, "Glavna · 4 stola" and "Repasaž · 1 stol"
      (`koloColumns`). A table is Repasaž's when its teams (the bye aside) play in Repasaž that Kolo; the table of both
      (Glavna's last against a Repasaž team, when Glavna is odd) stays in Glavna's column, whichever side its teams sit
      on. The rows are the dense ones (half the card each), so the names keep their words. Without a repasaž, in Kolos before
      anyone paid, and for a plain Švicarac the screen is as before.
    - **The standings turn by themselves every 10 s** (`SCREEN_TURN_MS`, `screenPages`, `screenPageAt`): Glavna with
      its red line, then Repasaž with its blue playoff line, again and again; the pills "Glavna 8 · Repasaž 1" show
      where it is, a bar under the pill fills in the 10 s, and a pill click shows that standings at once and starts
      the turn from there. Without a repasaž the card is "Poredak" and nothing turns. A standings longer than the card
      is cut into pages as equal as they come (22 rows, 20 fit: 11 and 11; 25 rows, 12 fit: 9, 8 and 8), each its own
      turn, its places going on from the page before; a line takes a row's place and stays on the page of the row
      above it. My call (ft-d5 doesn't say): equal pages rather than full pages and a short last one.
    - **A playoff round is the playoff's tree** (FD9, `playoffBracket`, `PlayoffTree`): the title "Playoff · 1/2
      finala", one column per round with its games ("do 2 pobjede") and Odigrano / Uživo / Čeka; each table a card
      with both teams, games won and, while a game is played, its points; the winner in bold; the live table in red.
      A round to come shows its places with the team already through, or where it comes from: "Pobjednik stola 1"
      when the round before is out, else by its pill ("Pobjednik 1/4 · stol 2"); the match for 3rd place under the
      final, "Poraženi 1/2 · stol 1". A free pass reads "Slobodan prolaz". The screen's arrows go back to the Swiss
      Kolos as before.
    - Tests: unit tournamentScreen (columns, the mixed table in Glavna's on either side, pages as equal as they come
      in two, three and five, the line's page, the places on page 2 and 3, the turn's page and progress, a pill's
      restart, the tree from a published round, the placeholders, a free pass, the final round with the 3rd place
      match; the three-page split and the mixed table with Repasaž's team first were red on the first version);
      Playwright c3-ekran-playoff on the computer: Kup s repasažem with Kolo 3 published (columns by the database's
      tables, the payer in Repasaž's; the turn Glavna → Repasaž → Glavna on a fake clock paused once the screen is
      open; a pill), and Kup u playoffu's 1/2 finala (the tree's rounds, table 1 live and table 2 over by the
      database's games, the final and the 3rd place match with the team through; back on Kolo 2 the line "U playoff
      idu prvih 4" and nothing turning).
172. **Švicarac + playoff can be started (phase 2, package 6)** (the user, 15.12. night: "Sve roka i sve faze odradi …
    pametno napiši player testove da stvarno propitkuju realne slučajeve"; the plan FORMAT_TURNIRA_FAZA2_PLAN.md §9).
    Local commits only, nothing pushed; production only on an explicit request, and not on a tournament's day.
    - `playable` takes Švicarac + playoff: the organizer starts it with Složi Kolo 1 as any Švicarac, and everything
      after it (Glavna, Repasaž, the playoff, the end) runs as DECISIONS 168–171 describe. The guard of DECISIONS 159
      and 169 is gone. Grupe + playoff and Playoff stay closed: the form can't choose them (FORMAT_SOON_ERROR), and one
      stored anyway is refused at Složi Kolo 1 and by the service.
    - Tests: unit tournamentFormat (playable), db tournamentFormat (Složi Kolo 1's route takes Švicarac + playoff and
      draws Kolo 1; Grupe + playoff refused by the route and the service); Playwright c3-turnir-do-finala plays a whole
      tournament through the organizer's routes, red before this change at Složi Kolo 1: 8 teams, 3 Kolos, playoff 4,
      repasaž 10 €. Kolo 1 (the card "Kolo 1/3 · Glavna"), Kolo 2, the last 4 out by the test's own count (8 → 4 → 1),
      the card Ispali iz Glavne with the price; the best and the last of them pay, so Kolo 3 seats Glavna's 4 at two
      tables and the two payers together in Repasaž ("Kolo 3/3 · Repasaž"), the two that didn't pay sit nowhere. After
      Kolo 3 Glavna keeps one; the best of the 3 out pays late and joins Repasaž, so the 1/2 finala draft is seed 1
      (Glavna's) against seed 4 and Repasaž's best two; once it is out a payment is refused ("Playoff je počeo"). A
      team out without paying has Kraj turnira · Niste u playoffu. The final round goes out by itself; the final to 2
      wins closes at 2:0 with no third game; while the match for 3rd place is played the final's teams read 1. and 2.
      mjesto; at the end the results' standings are 1–4 from the final and the match for 3rd place, then the 2 out
      after Kolo 3, then the 2 out after Kolo 2 (§11 D), and Natjecanja · Završeno shows four of the teams that place
      (the champion, a payer, one out after Kolo 3 and one after Kolo 2). The semi-final loser's phone has its Za 3.
      mjesto table; a third game at the closed final is refused. Who wins a table: the stronger team, by a margin of a
      power of two by the loser, so the teams at a drop line never end level whatever Kolo 1's draw; two teams lower
      down can (each beat only the next weaker one, in 15 of the 105 draws), and the test's count (`standingsAfter`)
      breaks them by head-to-head as the rule does (found by the e2e reviewer's simulation of all 105 draws).
      --repeat-each=20 20/20.
    - `removeTournament` (e2e) takes a played Švicarac + playoff apart from its last Kolo down (Obriši kolo deletes the
      last one only).
173. **Tournament tests from real life** (the user, 15.12. night: "pametno napiši player testove da stvarno propitkuju
    realne slučajeve koji se mogu desiti u stvarnom životu", after the production case of 162). Three Playwright tests
    of things that happen at a real tournament, each through the organizer's routes and the players' phones, expected
    values from the rules and the test's own count. Tests only, no change to the app. Local commit, nothing pushed.
    - `c3-turnir-sljedece-nedjelje`: 162's production case replayed: a Švicarac + playoff saved with yesterday's date
      and three teams, the start time's switch runs (`runClock`), Podaci (`editTournament`, the whole form as the
      organizer's screen sends it) put it on next Sunday. Asserted: arrival open, sign-ups open, every team signed up
      and active; the player's Početna shows Sljedeći turnir with its date and Prijavljeni, no Potvrda dolaska, Tu smo
      or STOL; its page says Prijavljeni ste and Prijavljene ekipe · 3, and to a guest Prijave otvorene · otvoreno
      with Prijavi se; the organizer's screen has no Potvrda dolaska zatvorena. Red with 162's reopen branch taken
      out, at the database and on the tournament page and the organizer's screen. The player's Početna alone did not
      catch it: it shows Sljedeći turnir either way, so a test of one screen is not enough for this kind of bug.
    - `c3-odlazak-iz-glavne`: a team at the top of Glavna presses Odlazimo nakon ovog kola during Kolo 2. After Kolo 2
      it is one of the 4 out (stage `gone`), so only the last 3 of the others drop; the team 5th of the standings
      plays Kolo 3 in Glavna (its phone: Kolo 3/3 · Glavna, no Ispali iz Glavne card), the team that left sees Ekipa
      ne igra with Tu smo · Želimo uskočiti (it may come back, 168) and no Ispali iz Glavne nor a table, and Kolo 3's
      draft seats exactly the 4 left above the line. Red with `dropsAfter` not counting the team that left among the
      drops (5 out instead of 4): at the stage, and a copy with the phones alone at the saved team's card (no Kolo 3/3
      · Glavna).
    - `c3-ispravak-crte`: after Kolo 2 the 5th team sees Ispali iz Glavne, 5. mjesto. The organizer corrects a short
      hand of a table it won (Ispravi igru on a finished match); the team climbs to the top of the teams with one win,
      its phone now says Kolo 3/3 · Glavna, the team that falls under the line gets Ispali iz Glavne with its new
      place. Who drops is counted from the standings until Kolo 3 is published, so a correction before then moves the
      line (DECISIONS 168). Kolo 3's draft, made by itself when Kolo 2's last table closed, is made again by the
      correction (`afterStagedCorrection`) and seats the new four before the organizer touches it. Red with that remake
      taken out: the phones were right (the stage is counted on every read), the waiting draft kept the old four, a
      draft the organizer would have published with the wrong team.
    - Shared helpers `e2e/helpers/turnir.ts`: `playByStrength` (the stronger team wins each game by a power-of-two
      margin, so no drop hangs on a tie), `stagedCup` (8 teams here, 3 Kolos, playoff 4, repasaž 10 €), `slozi`,
      `correctHand`; c3-turnir-do-finala uses them too. Each test --repeat-each=10 green, and after the review's
      fixes --repeat-each=5 again (15/15).

174. **A team that doesn't come to a playoff table** (found by the tests of 173: a team not coming to its 1/2 finala, a
    thing that happens). Švicarac + playoff, 15.12. night, taken alone; the finalist's place the user's, 17.12.; local
    commits, nothing pushed.
    - The bug: Nedolazak at a 1/2 finala table excluded the team that didn't come (as at any table), but the next round
      still seated it: it played for 3rd place against the loser of the other 1/2 finala. That team then waited at a
      table for a team gone home, and at 10 minutes the skip (`applySkip`) excluded it too. The final standings left
      the excluded team out altogether.
    - Now a team out of the tournament (excluded, left, inactive: `outAfter` of the stage entries) is not seated in the
      next playoff round (`nextPlayoffTables`'s `out`): its opponent goes on alone, a free pass won at once, as a
      playoff bye. So the loser of the other 1/2 finala is 3rd without playing.
    - Final standings (§11 D, by the round a team went out in): a team that didn't play its table never ranks above a
      team that played that round. Who didn't play is read from the table (`absentOf`: Nedolazak's team that didn't
      come, both teams of a skipped table), not from the team's status now, so a team that played and went home or
      was taken out afterwards keeps its place; a team taken out before a round isn't seated in it and is placed
      with the round before. After a 1/2 finala: 1st and 2nd from the final, 3rd the free pass, 4th the team that
      didn't come, then the Swiss standings. In a playoff 8, a team that doesn't come to its 1/4 finala is 8th, below
      the three that lost theirs at the table. The final is the exception: a finalist is 2nd unless it wins the final,
      also one that doesn't come to it or is taken out before it (not seated, the other's free pass; the user, 17.12.:
      "ako ode finalist ostaje drugi". Taken alone on 15.12. as 4th, below the match for 3rd place; the user chose
      2nd, it reached the final). A 1/2 finala's loser taken out before the match for 3rd place is 4th, the other 3rd
      by its free pass. `finalPlaces` places every real team of each playoff round, so none is left out.
    - Every screen names the playoff's rounds, never "Kolo 3" of a tournament of 2 Kolos: Jesu li … za stolom? says
      "1/2 finala · Stol 2", its confirmation "Čekate Finale" (after the last Swiss Kolo "Čekate playoff", since that
      team may not be in it, as Početna's Playoff uskoro; after the last round "Zadnje kolo"); Isključeni ste
      "… za Stol 2 u 1/2 finala"; Početna's chip "1/2 FINALA" (it said "KOLO 3/2"); Pobjeda bez igre "Čekate Finale";
      Poredak i rezultati "1/2 finala uživo"; the Kolos that stay in the standings are the Swiss ones ("Kola 1 i 2", not
      "Kola 1–3" for a team excluded in the final). Helpers `nextKoloName`, `tableKoloNames`, `cardKolo`, `inKolo`,
      `excludedStays`.
    - The tournament page between the tables (Tvoja ekipa) says what Početna's card says (`waitingWords`,
      `stagedWaiting`): Ispali iz Glavne with the price, Kraj turnira's title ("3. mjesto") once the team is done, or
      its next round; Odlazimo only in the Swiss and not out of Glavna (§11 B1 and 170 had it on Početna alone; the
      page still offered Odlazimo in the playoff).
    - Tests: unit for each helper and for the free pass and the standings (red before; the Swiss cap of
      `excludedStays` red without it; the stage view's final standings red without the tables' `absent`, a 1/4 finala
      no-show of a playoff 8), db tournamentStages D (a playoff 8 played through the services, seed 1's opponent answered Ne,
      nisu došli at seed 1's 1/4 finala; seed 1 is 8th in the organizer's read, red without `absentOf` in the
      service), the db
      attention test with the round's names, and Playwright `c3-playoff-nedolazak` through the phones, two cases: a
      1/2 finala no-show, red with the `out` guard taken out (the match for 3rd place seated the team that didn't
      come), and a final no-show (the finalist that didn't come is 2nd, the winner of the match for 3rd place 3rd);
      both green --repeat-each=5.

175. **Before its day a tournament's Kolo is only a sketch** (the user, 17.12., to the morning report's question that
    nothing stopped Složi Kolo 1 of a tournament dated later: "Može slagati kolo tako da vidi kako radi, ali samo
    skicu, nema objave. Ovo je generalno."). Every format; local commit on faza2, nothing pushed.
    - Objavi kolo is refused before the tournament's day (`beforeTournamentDay`: its date after today's in Zagreb; a
      tournament of today is on its day from midnight, and its night lasts until 08:00 as DECISIONS 104 has it) with
      "Kolo se objavljuje na dan turnira. Do tada je samo skica." (`publishKolo`, so the route says it too). Nothing
      starts: no start time's switch, sign-ups stay open, the teams stay active.
    - Before its day nobody can confirm arrival (Potvrda dolaska opens at Okupljanje), so Kolo 1's sketch pairs every
      team signed up and active, none of the waiting list (`koloTeams`'s `before`, as for a tournament without a start
      time). Until now Složi Kolo 1 said "Za kolo trebaju barem dvije aktivne ekipe s potvrđenim dolaskom." unless the
      admin had marked arrivals, and with arrivals marked nothing stopped its Objavi: the morning report's "nothing
      stops Složi" was true only then.
    - On its day the sketch is checked against the teams that play then, the confirmed ones (DECISIONS 103): it is
      stale, so Objavi waits for Složi ponovo, as after any change of teams.
    - The organizer's screens (phone and computer, `before_day` in the admin read): Kola's card says "Do dana turnira
      Kolo 1 je samo skica, od svih prijavljenih ekipa. Objavljuje se na dan turnira."; Skica kola says "Samo skica,
      od svih prijavljenih ekipa. Kolo se objavljuje na dan turnira (ned 20. 12.): tada ga složi ponovo, od ekipa koje
      potvrde dolazak." and Objavi kolo is off.
    - A league night already works so: Kreiraj kolo waits for its Okupljanje (DECISIONS 154), so "generalno" needs
      nothing more there.
    - Tests: unit tournamentDay (the day's edges in Zagreb, the note; the sketch's teams in a test of their own, red
      without `before`); db tournamentEntries (next Sunday's sketch, Objavi refused and nothing started, on its day
      stale, made again and published; red without the guard). The db tests that published or drew a Kolo of a
      tournament a week ahead (tournamentEntries' Ubaci after Početak's switch, its stale Kolo 1 and reopened sign-ups,
      tournamentPrijave, arrivalReopen) now do it on the tournament's day, Okupljanje 00:00 and Početak 23:59, skipped
      in the day's last two minutes, since this rule refuses the week ahead and drafts every team before it.
      Playwright c3-turnir-sljedece-nedjelje's second test through the organizer's phone: Složi Kolo 1 next Sunday,
      the note, Objavi off, the route refused, the player with no table; then the day, three teams and the waiting one
      confirm, stale, Složi ponovo, Objavi, the player's table. c3-turnir-sljedece-nedjelje.racunalo: the same sketch,
      note and Objavi off on the computer's Kola.




176. **Završeno natjecanje: the start screen of a finished tournament and of a played league night, and Moje partije**
    (the user, 17.12.: "lets desing new view for the finshed natjecanje … a simple view with cards like on zajednica",
    then on the canvas "NZ · Završeno natjecanje · početni ekran (T1–T2, L1–L4)" and "MP1–MP2 · Moje partije", and
    "ok idemo programirati ovo"; 168–175 are kept for the local faza2 branch).
    - A finished tournament (/turniri/[id], phase finished) shows, under its head, a navy card and a white card of rows
      in place of Pobjednici, Poredak i rezultati, Vaš rezultat and Vaši mečevi. The navy card is Vaš turnir when the
      viewer's team played it (its place of N, the team with the viewer's rating change, pobjede · poraz · razlika,
      the winner in a line) and otherwise Pobjednik with the 2nd and 3rd. The rows: Poredak turnira, Rezultati kola
      (Poredak i rezultati at Kolo 1), Moje partije (only for a team that played), Statistika, Ekipe, the place (its
      map link).
    - A played league night in Natjecanja · Završeno and Moja natjecanja opens /league/[id]/okupljanje/[date] instead
      of that night's Dnevni poredak. Its navy card is always that night's, also once the league is over (the user's
      answer, 17.12.: "Sve večeri otvaraju ekran pregleda, samo što se u plavoj kartici na vrhu prikazuju podatci tog
      okupljanja. Čak i kada je liga gotova."): Vaša večer (place of the night's table, P-N-I, razlika, the season
      place after that night, the rating pill) when the team played it, otherwise Pobjednik večeri with the 2nd and 3rd
      and who leads the season (prvak lige once it is over). So the canvas's L3/L4 cards (Vaša liga, Prvak lige) are
      not built; only the rows change when the league is over: Ukupni poredak says Konačni poredak, Raspored has every
      night. The rows: Ukupni poredak, Okupljanja (the night's Dnevni poredak and kola: "isti prikaz kao dnevni poredak
      i kola"), Statistika, Moje partije, Ekipe (the Ekipe list: a list of one league's teams for players doesn't
      exist yet), Raspored.
    - The place and "od N" are the night's table as Dnevni poredak lists it (a team that came and played nothing is
      in it), so the card says what Natjecanja's row says.
    - Moje partije stays whenever the league is the player's team's, also on a night the team didn't play (the user:
      "dodaj Moje partije da su uvijek pristupne kada je moja liga").
    - Statistika is a row that is off, greyed with USKORO and "Uskoro dolazi" (the user: "Statistiku za sada stavi
      uskoro dolazi i disabled").
    - Moje partije (/league/[id]/moje-partije, /turniri/[id]/moje-partije): the team's closed tables (no bye) as the
      app's table cards (PhoneRoundTables), "Kolo 2 · Stol 4" on top and POBJEDA / PORAZ / NERIJEŠENO in place of
      Završeno; a draw is a table won alike, 1 : 1 or 2 : 2 ("0:0 je nemoguće"). Each night under the Natjecanja date
      tile (NatDateTile) with "7. okupljanje", its place · kola, the team's place and P-N-I · razlika, newest first; a
      league has the season's tiles on top (partija, P-N-I, razlika). A table opens its Pregled stola.
    - Where the canvas drifts from the app (design vs league patterns): the top row keeps Početna and takes Podijeli
      beside it (PageBar's right), instead of Podijeli in Početna's place; the table cards keep the app's avatars
      (photo or letter) rather than a dark avatar for the team.
    - Server: GET /api/rounds with team_id and league_id carries the matches' scores (each table's difference), still
      capped at MAX_ROUNDS; a player's rating history has each night's change.
    - Tests: unit zavrseno (the navy card, the rows and their links, outcomes, Moje partije's groups, a night's facts,
      the season line, the tournament's games and winner line), roundsQuery, natjecanja (the new href); db ratingsOf
      (each night's change); Playwright navigacija/nav-zavrseno-liga (Završeno → the night with its record, razlika,
      season place and rating → Podijeli → Moje partije; a night without the team: the winner, 2nd and 3rd, who leads,
      and Moje partije for a team of the league that hasn't played yet, on the new seed scenario league "E2E · Moje
      partije" with its account `newcomer`), turniri/c3-kolo2 (Vaš turnir, the rows, Podijeli only when
      finished, Moje partije; a guest's Pobjednik), page crawl rows for the three pages.

177. **Zajednica: Pitanja and the complaints book are one section, "Javi se adminu", and the book is Žalbe / prijedlozi**
    (the user, 17.12.: "Žalbe / prijedlozi se ipak treba zvat. I druga stvar, to trebamo spojiti zajedno sa pitanjima i
    dati neki podnaslov toj sekciji. Ali da ostane na ekranu zajednica.").
    - The last thing on Zajednica is a section with the heading **Javi se adminu** and the line "Žalbe, prijedlozi
      i pitanja za lige i turnire", over one card: first, for a signed-in player, the Žalbe / prijedlozi row
      (DECISIONS 167, its count and the tab's dot unchanged), then Pitanja (everyone; opens to the admin's name, number,
      Nazovi and WhatsApp, as before). The order is the user's, the same day: "Prvo zalbe a ond apriejdlozi". The rows Igrači, Ekipe, Rejting and Karta stay in the card above. A guest sees only Pitanja.
    - The name **Žalbe / prijedlozi** everywhere the book was "Knjiga žalbi" (the row, the page's title, the computer's
      menu, the back links), and the admin's "Žalbe" too (Večer's row, the page, the menu item under Admin), so both
      sides call it the same. Inside, a single complaint is still "žalba" (Nova žalba, Pošalji žalbu); the empty row
      says "Pošalji žalbu ili prijedlog adminu". The routes stay /zalbe.
    - Tests: unit zalbeRules (the empty row's line); Playwright navigacija/nav-zajednica (the section with its heading
      and line, the Žalbe / prijedlozi row and then Pitanja for a player, only Pitanja for a guest), zalbe/knjiga-zalbi and
      its računalo spec (the new names, the player's menu has exactly one Žalbe / prijedlozi), page crawl headings.

178. **Playoff, package 1: its logic** (the user, 19.12.: "Da, kreni", to the plan FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md
    with its questions answered the same day in chat; the rules are FORMAT_PLAYOFF_PLAN.md's 32 answers of 17. and
    18.12.). Pure functions with unit tests (`playoff.test.ts`); nothing reads them yet, so no screen or service
    changes and the format stays "Uskoro".
    - **The bracket is every team that comes**, the next power of 2 from 4 (`bracketSize`: 13 → 16, 40 → 64; fewer
      than 4: "Za playoff trebaju barem 4 ekipe."), with no upper limit, so the rounds are named past 1/16 finala
      (64 starts with 1/32 finala). Its size isn't set in the form but at the draw (package 2 writes `playoff_size`).
    - **A Playoff has no Swiss:** its Broj kola is 0, so Kolo 1 is the bracket's first round and every playoff helper
      of phase 2 (`koloStage`, `koloName`, `koloPill`, `koloCount`, `nextPlayoffTables`) reads it as Švicarac +
      playoff's playoff. Before the draw it has no Kolos.
    - **The draw** (`drawBracket`): the teams in a random order are the seeds (no seeds by rating until it is worked
      out, the user 17.12.), so the free passes go to random teams and sit where the top seeds sit (`bracketOrder`).
      With no more free passes than a quarter of the bracket (13 teams: 3 of 16) no two meet in the second round;
      with more (9 teams: 7 of 16) some must. `shuffled` is now the one shuffle, also Kolo 1's of a Švicarac.
    - **Games by the form's 5 rows** (PO1: Ranije runde, 1/8, 1/4, 1/2 finala, Finale; `PLAYOFF_BEST_OF_ROWS`,
      defaults 1, 1, 3, 3, 5 and 3 for 3rd place): `bestOfForSize` lays them on the bracket from the final back, and
      every round before the 1/8 finala takes Ranije runde's.
    - **Meč za 3. mjesto is optional** (`third_place_best_of` null: none): the last round then has the final only
      (`nextPlayoffPairs`' `thirdPlace`). Švicarac + playoff always has one, unchanged.
    - **Final standings with shared places** (`playoffPlaces`, PO7): 1st and 2nd from the final, 3rd and 4th from
      the match for 3rd place, without it both losers of the 1/2 finala 3rd; then each earlier round's losers share
      a place (5., 9., 17.). A team that didn't play its table comes after its round's losers who did (5., 5., 5.,
      8.), and a finalist is 2nd also when it didn't come to the final or left before it (DECISIONS 174's rules,
      confirmed 19.12.). Švicarac + playoff keeps its order by seed (`finalPlaces`).
    - **Before the draw** (`bracketPlan`): the bracket, the free passes and each Kolo's tables for a number of teams
      (13: bracket 16, 1/8 finala 5 tables and 3 free passes …), for the form's Vremenska simulacija and the screens.
    - **Duration** (`durationEstimate`'s `teams`): a Playoff counts no Swiss whatever Broj kola the form holds, its
      first round's free passes play no match (6 teams: two 1/4 finala, not four), and the simulation counts 16 teams
      until it is given a number (the user, 19.12.; a drawn bracket's size is not taken as the number of teams). 13 teams: 8 to 12 games, 10.8 expected, about 6 h 35 min with 35-minute games (the board PO1 sketched
      6 h 30 min; the rule is Švicarac + playoff's).
    - **The form's rules** (`playoffFormatErrors`, which `formatErrors` calls once the card is available): the 5
      rows of odd games 1–9, 3rd place optional, Najveći broj ekipa at least 4; Repasaž refused ("Playoff s
      repasažom još nije dostupan.") until packages 6–9. Automatska kola as for Švicarac + playoff: not with a
      repasaž.

179. **Playoff, package 2: the database and the services** (the user, 19.12.: "Da, kreni", after package 1; the plan
    FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §2 and §4 with its answers of 19.12.). Db tests `db/playoff.test.ts` (10) and
    the changed one in `db/tournamentStages.test.ts`. Složi kolo's route still refuses to start a Playoff
    (`refuseUnplayable`) and the form can't make one, so nothing changes for anyone until packages 3 and 5.
    - **One migration for both Playoff formats** (`20261219120000_playoff_format`), only new columns and checks every
      row meets (no Playoff exists on production or development, checked 19.12.): Broj kola 0 for a Playoff only;
      its bracket empty until the draw, then a power of 2 from 4 with no upper limit; its 5 rows of games; no match
      for 3rd place with a repasaž; Repasaž do (`repechage_until`, 0 Finale … 3 1/8), Ekstra život (`extra_life`,
      only with Repasaž do finala) and the repasaž's own games (`repechage_best_of`, 3 or 4) exactly with a
      Playoff's repasaž; `Round.repechage` only on a playoff table. A repasaž is allowed for a Playoff in the
      database; the service refuses Složi with it ("Playoff s repasažom još nije dostupan.") until packages 6–9.
    - **Kolo 1 is the draw** (`makeKoloDraft`): every team that plays (at least 4) drawn into the bracket, whose size
      is written then; Složi ponovo is Novi ždrijeb and writes it again for the teams there are then (6 → 8, 4 → 4).
      A changed list of teams makes the draft stale at Objavi, as for any Kolo 1. Two taps keep one draft.
    - **The later Kolos are the bracket's rounds**, made from the round before as Švicarac + playoff's playoff
      (`hasBracket` in kola.ts; the screens still read only Švicarac + playoff as staged until package 3). Kolo 1 is
      always a draft and Objavi; a later round goes out by itself after its last table only with Automatska kola,
      else it waits for Objavi (PO1, unlike Švicarac + playoff, whose playoff always goes out by itself).
    - **Obriši kolo** only the last one made, as phase 2; Kolo 1 takes the bracket's size with it. No Dodaj kolo ("Playoff
      ne dobiva nova kola: kola su runde kostura."). A started tournament with no Kolo out is not over
      (`tournamentPhase`), since a Playoff whose Kolo 1 was deleted has no Kolos to count. It ends with the final and
      the match for 3rd place, if it has one.
    - **Nobody comes into a started Playoff** (Tu smo · Želimo uskočiti, Aktivna, Vrati ekipu: "Playoff je počeo: u
      turnir se više ne ulazi."). Before Kolo 1 is out a team still comes in: a Playoff's Kolo 1 draft is not "the
      last Kolo made".
    - **Odlazimo in a playoff gives up the match** (answer 9 of 18.12. and "u oba formata" of 19.12.; it replaces
      DECISIONS 168's refusal in Švicarac + playoff's playoff): at a playoff table being played, the games played
      stay, a game under way goes, the other team gets the games it lacks to the majority as 1001:700, and the table
      closes as a Nedolazak that team reported (not rated; the team that left counts as not having played it, so it
      is below its round's other losers). The team is out as Otišla, excluded after that Kolo as by the admin's
      Otišli. A team not at a table being played (it won and waits) is inactive as by any Odlazimo, so the team it
      would meet goes on alone (DECISIONS 174). In a bracket being played nobody comes in from the waiting list for
      either. The screens still hide Odlazimo in the playoff until package 3 (its confirmation says it is a
      forfeit); the table's chip there reads such a Nedolazak by its `attendance_by`, a player of the team that left.
    - **Vrati stol and Otključaj partiju** on a match given up bring it back with the games played (the written ones
      without hands go, the score is counted again) and the team that left; Uredi ishod on it gives the winner only
      the games it lacks. On a Nedolazak or a skipped table nothing changes: they have no games played.
    - Still to come with the form (package 3): saving a Playoff (Broj kola 0, the bracket's size never taken from the
      form) and the admin's Složi Kolo 1 before the draw, which the screens offer from `koloCount`.

180. **Bela blok: Tko miješa (dizajn B)** (the user, 14.–19.12., from the prototype "Bela blok · Tko miješa · dizajn B";
    answers of 19.12.: the first partija random, then the winners; "sljedeći po redu" goes on round the table;
    the dealer can be changed by a tap; in Ekipe the seats are Ja · Lijevi · Partner · Desni as in Mi · Vi; the
    scorepad's table is option 1 · luk).
    - **Seats and direction** (`_lib/blok/dealer.ts`): seats 0 Ja, 1 Lijevi protivnik, 2 Partner, 3 Desni protivnik,
      kept as side 1's phone sees the table; a viewer of side 2 sees them turned by one seat, so their own team is Ja and
      Partner. "Udesno" (the default) deals Ja → Desni → Partner → Lijevi, "ulijevo" the other way.
    - **Who deals**: a new serija's first partija starts with a random dealer (no picking screen). Each hand keeps who
      dealt it (`BlokHand.dealer`) and passes the deal to the next in the round (`BlokGame.dealer`). A next partija
      starts with the first player of the winning side the round comes to after the last hand's dealer. Restart
      gives the deal back to the first hand's dealer. A partija being played when this came gets a random dealer
      (the migration); older hands have none.
    - **Screens**: Smjer miješanja (Udesno · Ulijevo, with the round under it) in Mi · Vi's settings and in Ekipe's
      Postavke; Nova serija on the win screen keeps it (`smjer=-1`). On the scorepad a small round table between the
      boards and the hands: a dot on the dealer, an arc to the next one, and the cards in the dealer's team colour
      beside it. A tap opens Tko miješa? (`/blok/mi-vi/mijesa`, public as Mi · Vi; `/blok/partija/<id>/mijesa`): a
      round table with the four seats (the cards slide to the one picked), the round under it and a slider Udesno ·
      Ulijevo at the bottom; Spremi saves both (`PUT /api/blok/games/<id>/dealer`), for both teams' phones. A guest's
      Mi · Vi keeps all of it on the phone and brings it to the account with the rest.
    - Tests: unit blokDealer (the round, the winners' rule, the turned seats, a guest's phone, an old phone copy),
      blokRequests (the direction in the settings and a new team serija, the seat), blokView (Nova serija keeps
      ulijevo), pageGate (the new pages); db blokDealer (hands' dealers, Tko miješa, Restart, the next partija of
      Mi · Vi and of a team serija, the CHECKs, a guest's Mi · Vi imported) and blokDealerMigration (the migration's
      random dealer for open partije only); Playwright blok-mijesa (guest: direction in the settings, the table on the
      scorepad, a hand, Tko miješa with the slider, the winners' next partija, Nova serija keeps the direction; Ekipe:
      the direction from Postavke, the other team's phone sees the table turned, its Tko miješa shows on the first
      phone and the deal goes on from it). The seed has 24 Blok players (was 20) for the Ekipe test's own four.

181. **Playoff, package 3: the screens** (the user, 19.12.: "Da, kreni", after package 2; the plan
    FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §5, canvas Format turnira PO1, PO1b, PO2, PO5–PO7). Složi kolo's route still
    refuses a Playoff until package 5, so the form makes one but nobody can play it yet; the seed draws its brackets
    through the services.
    - **Novi turnir and Podaci:** the Playoff card is no longer "Uskoro" (its line "Samo eliminacija. Može s
      repasažom.", PO1). Without Broj kola, Partija po kolu and Ekipa u playoffu; Repasaž Da/Ne with Da locked until
      package 9 (picking Playoff turns a repasaž off); Meč za 3. mjesto Da/Ne (Ne stores none, the 1/2 finala's losers
      share 3rd); the games of Ranije runde, 1/8, 1/4, 1/2 finala, Finale and Za 3. mjesto; the note on the bracket.
      A Playoff is stored with Broj kola 0 and without a bracket size whatever the form sends (`roundsOf`,
      `normalizeFormat`); the service keeps the drawn size once the draw is made. Before the start other games or
      another format drop Kolo 1's draft and the size (the draw is made again); Otkaži drops the size with the draft.
    - **Vremenska simulacija** (PO1) replaces Trajanje turnira for a Playoff: Broj ekipa from the sign-ups (at least 4,
      16 without any; the user, 19.12.: never stored), the bracket and its free passes, each Kolo's tables, free passes
      and games, the estimate, when it ends and that it ends by 08:00 at the latest. **Pogledaj kostur** (PO1b) opens
      the bracket for that number before the draw, a column per Kolo, the first round's tables numbered and its free
      passes not, the later ones naming where their teams come from; the number changes there too
      (`_lib/ui/playoffSimulation.ts`).
    - **The organizer's Kola** (PO2): before the draw the Kolos are the bracket planned from the teams that play now
      (before the tournament's day all signed up), Složi ždrijeb, and below 4 teams why not ("Za playoff trebaju
      barem 4 ekipe."). Kolo 1's draft says what the draw gave ("6 ekipa je potvrdilo dolazak: kostur 8, 2 stola i 2
      slobodna prolaza iz ždrijeba.") and has Novi ždrijeb and Objavi kolo. A playoff table's free pass reads
      "Slobodan prolaz", not Slobodna runda, in both formats (the side's name and the table's chip). What comes after a round says whether it goes out by
      itself (Automatska kola) or waits as a draft.
    - **Poredak** (PO7) of a Playoff is no standings by points: while it is played the teams still in (U igri), then
      the teams out by the round they went out in; once the final and the match for 3rd place are played the final
      standings, the teams out in the same round sharing a place (5., 5.; a team that didn't play its table after the
      others of its round), each with its last match ("Finale 3:1", "1/4 finala"). The same on the players' Poredak,
      Početna's Poredak pill and the organizer's phone and computer; Prijave's line under a team says U igri, Ispali u
      1/4 finala or its place. A shared place is the standings' place everywhere (`TournamentStandingsItem.place`):
      Natjecanja's "Vaše mjesto", Kraj turnira, Završeno natjecanje. A team that never played isn't in a Playoff's
      final standings.
    - **The players:** a free pass (PO5) is its own card: Slobodan prolaz u 1/4 finala, whom the team meets next (the
      winner of the table beside it while that one plays, then that team) and Čekate 1/2 finala. **Odlazimo** in the
      playoff, in both formats: at a table it asks first and says it gives the match up (PO6: the final's loser stays
      2nd, the match for 3rd place gives 4th, an earlier round ends the tournament behind the round's other losers);
      between the rounds it says the other team goes on alone. A match given up reads **Predaja** on the organizer's
      Kola (a no-show its own team's player wrote), and the team that left reads Predali ste meč, not "Organizator je
      označio da je ekipa otišla". A team that left a bracket being played (a started Playoff, Švicarac + playoff's
      playoff) isn't offered Tu smo · Želimo uskočiti, which the server refuses: "U playoff se više ne ulazi."
      (`bracket_closed`). The tournament's page before the draw: "Playoff · kostur prema broju ekipa" and the
      bracket for the teams signed up; after it "Playoff · kostur 8".
    - **Podaci · Spremi promjene while a playoff is played** (both formats) is no longer refused as "Objavljeno je već
      6 kola: broj kola ne može biti manji.": the playoff's rounds count with Broj kola (`koloCount`). This was a bug
      of Švicarac + playoff on production since 18.12.; the db test in `db/tournamentStages.test.ts` is red without
      the fix.
    - Tests: unit `playoffScreens.test.ts` (16), `zavrseno.test.ts` (the shared place) and three changed for the intended change (the form's start, Playoff no
      longer "Uskoro", Odlazimo between playoff rounds); db `playoff.test.ts` (the screens' reads, R: the form's
      Playoff) and `tournamentStages.test.ts` (Spremi in the playoff); Playwright `c3-playoff-cisti.racunalo.spec.ts`
      (Novi turnir, Kola before and after the draw, Poredak) and `c3-playoff-cisti.spec.ts` (free pass, Odlazimo as
      Predaja put back by Vrati stol, Odlazimo between the rounds, the final standings), on three seeded Playoffs (`e2e/seed/scenarios/knockout.ts`).

182. **Playoff, package 4: the drawn bracket** (the user, 19.12.: "Paket 4", after package 3; the plan
    FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §6, canvas Format turnira PO3, PO4–PO4c, PO5). No migration; Složi kolo's route
    still refuses a Playoff until package 5.
    - **The layout** is a pure function (`_lib/ui/bracketLayout.ts`): every match level with the two it comes from, the
      lines across the gaps, the match for 3rd place under the final, for brackets of 4 to 128; the TV's zoom levels
      and the phone's pan and pinch too. The cards and lines are drawn by one component (`BracketBoard`) for both.
    - **TV and computer** (Kolo preko cijelog ekrana, a playoff round; both formats, replacing FD9's tree): − and +
      with three levels: Cijeli kostur fitted to the screen (the more teams, the smaller the cards), the round being
      played with one round on each side ("1/16 – 1/4 finala"; at an end the first or last three), and that round alone
      in two columns, each match with the next round's table its winner goes to (a circle "1 · 1/2"). Played rounds
      show their games, the one being played is red, the ones to come dashed. The zoom follows the round being played.
    - **The phone** (PO3): Kostur is moved with a finger and pinched (a mouse drags, its wheel zooms), + and − zoom
      around the middle, fit_screen shows it all, the whole bracket small at the top right with a frame on the part
      shown, and Moja ekipa brings the team's latest match (marked) to the middle; it opens there, else on the whole
      bracket. As a map, the board moves until its edge reaches the middle of the screen. Karta's gestures are
      maplibre's, so this has its own (pointer events).
    - **Where it is:** a Playoff's pills are Kostur and its rounds out (PO5), and once it is over Poredak (the final
      standings) first. Početna's Kostur shows the whole bracket small and still (the page scrolls over it) with
      Otvori kostur, which opens Poredak i rezultati on Kostur (`?kostur=1`), the map to move. The organizer's Poredak
      while it is played is the map too (phone and computer), the final standings once it is over. Package 3's
      Poredak while played (U igri / Ispali u …) gave way to it; Prijave's line under a team keeps that wording.
    - Tests: unit `bracketLayout.test.ts` (8: 8 with the match for 3rd place, 128, 4, the active round, the levels and
      their labels, two columns, the next round's table, fit, pan, the pinch and the wheel, Moja ekipa, the frame) and
      the pills in `playoffScreens.test.ts`; Playwright `c3-playoff-cisti.spec.ts` (Početna's Kostur opens the map; it
      opens on the team's match, fit shows every match, + and − zoom by a step, a drag moves it by as much, Moja ekipa
      brings the match back; the organizer's Poredak on the phone) and `c3-playoff-cisti.racunalo.spec.ts` (the
      organizer's Poredak as the bracket; the TV's three levels and the circles per column), on the seeded "Playoff u
      tijeku" and "Playoff završen". Two assertions of package 3 changed with it: Početna's pills (Kostur, not
      Poredak) and the organizer's Poredak while played (the bracket, not U igri / Ispali u). The tree's names for a
      screen reader are kept, so `c3-ekran-playoff.racunalo.spec.ts` passes unchanged.
183. **The team page, redesigned (statistics package 0)** (the user, 18.–19.12., STATISTIKA_PLAN.md O8, O55, O68, O69,
    O71, O79, O89, O91, O92; the plan STATISTIKA_PROGRAMIRANJE_PLAN.md §0; canvas Ekipa · redizajn E1–E5, T1–T2,
    B1–B4). Before any statistics the team page looks like a finished competition's start screen.
    - **Data (0.1, 25100c43):** `teamHistory` (`service/team/competitions.ts`) reads every closed table of the team
      through its leagues and tournaments (no bye, no Preskočen; a Nedolazak table is listed with its mark) and the
      competitions it took part in: a league with its final place in Ukupni poredak and "od N" once it is over, a
      tournament with its final place (`finalPlace`, now exported from `tournament/views.ts`, so a Playoff's shared
      place counts) once finished; a league the team is in but hasn't played yet is listed while it runs; a cancelled
      tournament never. One route, `GET /api/teams/[id]/history` (any signed-in player), serves Moja natjecanja, Moje
      partije and Bedževi; the overview gains `card` (since, natjecanja · % pobjeda · trofeji, the boxes' sublines,
      Vi protiv njih). % pobjeda counts partije (a table's wins), and a Nedolazak table counts none (O20).
    - **Trophies are the badges** (O92): the top three of a finished league or tournament, a cup for a league and a
      medal for a tournament, gold / silver / bronze; a league's first place is "Prvaci lige". On the card up to four
      stand side by side with their names; from five on they stack (the four newest and "+N", with the count by
      colour). A tap opens **Bedževi** (`/teams/[id]/bedzevi`): the count by colour, then Lige and Turniri, newest
      first, each opening its competition; achievement badges come later (round 7).
    - **Phone (E1–E5):** the navy card (Moja ekipa / Ekipa, "Od listopada 2025.", photo, name, players, badges,
      natjecanja · % pobjeda · trofeji), then the boxes **Igrači** (`/teams/[id]/igraci`: the roster, Dodaj suigrača,
      Izađi iz ekipe), **Moja natjecanja / Natjecanja** (`…/natjecanja`: by year, the date tile, place or U tijeku,
      "od N", the search and Sve · Lige · Turniri) and **Moje partije / Partije** (`…/partije`: one list by month and
      tournament or league night, the first two tables and "Još N partija", Sve · Lige · Turniri, no search, O79).
      Another team's page adds **Vi protiv njih**: a row per team of the viewer that played them, opening Partije with
      `?protiv=` (only those tables, "Sve partije" takes it off). The old Lige and Zadnje večeri sections are gone for
      the players (their content is in Moja natjecanja and Moje partije); the admin keeps Lige (Dodaj u ligu) under the
      boxes, with the photo, the ban and Obriši ekipu. **No "Uredi ekipu" row** (E1 had one): the photo is changed
      from the card's avatar as before, and Dodaj suigrača and Izađi iz ekipe sit on Igrači, so the row would have
      opened nothing of its own. The Statistika row comes with package 1.
    - **Computer (T1–T2, B4):** the card across the page (identity · badges · tiles, Obriši ekipu for the admin), then
      three columns: Igrači (and Vi protiv njih, and the admin's Lige) · Moja natjecanja · Moje partije, each scrolling
      on its own; `/teams/[id]/igraci|natjecanja|partije` show the same page (with `?protiv=` on Partije), Bedževi is a
      page of cards. The admin's Ekipe directory keeps the page embedded.
    - Tests: unit `teamPage.test.ts` (9), db `teamHistory.test.ts` (4), Playwright `profil/c9-ekipa-redizajn.spec.ts`
      (4) and `.racunalo.spec.ts` (2), `--repeat-each=5` 30/30; six specs changed for the intended move of Igrači to its
      own page (`c9-slika`, `c9-privatnost`, `c9-podaci`, `c9-izadi-iz-ekipe`, `c9-dodaj-tipkovnica`,
      `blok/blok-ekipe`); the page crawl lists the four new pages.

184. **Playoff, package 5: it is played** (the user, 19.12.: "Da, kreni", after package 4; the plan
    FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §7). No migration (it came with package 2).
    - **Složi kolo's route starts a Playoff** (`playable` takes it): Kolo 1 is the draw (Složi ždrijeb, Novi ždrijeb,
      Objavi kolo), the later rounds as packages 2–4 made them. A Playoff with a repasaž is still refused when its Kolo
      1 is made ("Playoff s repasažom još nije dostupan.", until package 9), and Grupe + playoff by the route.
    - From here the plain Playoff (packages 1–5) can go to production, on an explicit request and never on a
      tournament's day; its migration `20261219120000_playoff_format` goes with it.
    - The tests' tournaments of a bracket (both formats) are removed Kolo by Kolo from the last (`removeTournament`),
      since a Playoff has no Dodaj kolo.
    - Tests: Playwright `c3-playoff-do-finala.racunalo.spec.ts`: 6 teams of the test's own from Složi ždrijeb (bracket
      8, 2 free passes) and Novi ždrijeb (a new draft, every team once) through Objavi kolo for each round, the 1/4
      finala of 1 game, the 1/2 finala and the final to 2 wins, the match for 3rd place of 1, to the final standings
      (1–4 by the final and the match for 3rd place, the 1/4 finala's losers 5th both) and Završeni turniri saying 5th;
      unit `playable("PLAYOFF")` and db `playoff.test.ts` (the route starts it, still refuses Grupe + playoff) changed
      or added with it.

185. **Statistika ekipe, ukupno (statistics package 1)** (the user, 19.12.: "Da, kreni", after package 0; STATISTIKA_PLAN.md
    O9–O43, O58, O60, O61, O63, O72–O84, O87, O89, O90; STATISTIKA_PROGRAMIRANJE_PLAN.md §1; canvas Ekipa · redizajn S1,
    S2, D1, T1).
    - **What counts** (`service/stats/load.ts`, O20, O61): every finished partija (Match) of a closed, published league or
      tournament table; not the bye's, not a Nedolazak or Preskočen table; tonight's league night only once every place
      has played its rounds (`nightsPlayedOut`), a tournament of tonight (or later) only once finished. A partija with no
      hands counts in Rezultati only. So a night still being played is in Moje partije (package 0) but not yet in
      Statistika.
    - **Computed when opened, kept until the counted partije change** (O63): one query for the partije (their ids and
      scores make the key), the hands only when the key changes; no table, no nightly job. Every team's figures in the
      same scope are pooled for the averages (O17).
    - **Figures** (`_lib/stats/teamStats.ts`, pure): Rezultati (partije, P – I and %, points for and against and per
      partija, gol razlika per partija and in all, the current streak, the longest of each with its month, the last 10
      partije opening their table); from **20 partije with hands** (O16, O60) Adut (zovete, prođete, srušite; **a kontra
      štiglja is a fall for the caller although the app saves every štiglja as passed** (252 : 0 for the side that took
      it, `computeHandTotals`), so a fall is "not passed, or a štiglja the other side took" (`callerFell`), points when calling and not, and the same as game points only: **when the caller falls, the
      hand's game points go to the other side**, so the caller has 0 and the other side all of them), Graf hrabrosti
      (every team with 20+), Zvanja (total, per partija, by kind, the other side's), Štiglje (total and per partija,
      received, kontra), Tempo (from October 2026, a partija ended by the clock left out), Rekordi ekipe (O43, O58; a tie
      keeps the first). The difference tag (O75) is green only where more is clearly better (srušite, points, zvanja,
      štiglje).
    - **Numbers stay whole** ("192445", "+1840"): the canvas drew groups of three, but the app's rule
      (`wholeNumbers.test.ts`) keeps every number in one piece, so the screen follows the app.
    - **Screens:** the box **Statistika** first on the team page ("Ukupno, kroz sva natjecanja", or "Statistika nakon 20
      partija · još N"); on the computer the strip under the card (partije, P – I, gol razlika per partija, the streak,
      Otvori statistiku). `/teams/[id]/statistika`: on the phone six sections that open and close, closed on entry, under
      20 partije Rezultati open and the lock card with the bar; on the computer every section open in three columns. One
      route, `GET /api/teams/[id]/stats` (any signed-in player).
    - Tests: unit `teamStats.test.ts` (14; the hands are built with `computeHandTotals`, so the kontra štiglja is the one
      the app saves), db `teamStatsLoad.test.ts` (4: what counts and what doesn't by O20/O61, the cache recomputing after
      a new or corrected partija, the hands' zvanja, under the threshold), Playwright `profil/c9-statistika.spec.ts` (2:
      Rezultati and "još N" from the database) and `.racunalo.spec.ts` (1: the strip's partije and P – I from the
      database), `--repeat-each=5` 15/15; the crawl lists the page. `c9-ekipa-redizajn.spec.ts` (package 0) got the
      right `Db` type for `tsc -p e2e`.

186. **Playoff, package 6: the repasaž's logic** (the user, 19.12.: "Da, kreni", after package 5; the plan
    FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §8, the rules FORMAT_PLAYOFF_PLAN.md B–D and the answers of 19.12., §13). Pure
    functions in `_lib/tournamentRepechage.ts` with unit tests (`tournamentRepechage.test.ts`); nothing reads them
    yet, so no screen or service changes and a Playoff with a repasaž is still refused (until package 9).
    - **The Kolos** (`repechageKolos`): the main bracket's round w in Kolo w + 1, Repasaž's round j in Kolo j + 1, one
      Kolo with both ("1/4 finala · Repasaž 1"), then Veliko finale and, with Ekstra život, Revanš. Repasaž do is cut,
      the last main round whose losers may buy one; Repasaž has cut + R − 1 rounds (bracket 16 with Repasaž do 1/2: 7
      Kolos, do finala 8 and Revanš 9, as the plan's table). A bracket without the round of Repasaž do has no repasaž
      (`repechageOn` false). With a repasaž the main final is called **Finale glavnog** (PR1–PR3).
    - **Games:** a Kolo with a main round plays its games, both brackets (Finale repasaža in that Kolo too); the
      Kolos of Repasaž alone, Finale repasaža, Veliko finale and Revanš play `repechage_best_of`'s.
    - **Crossing, different from the board:** a team coming into Repasaž meets the team in the place next to its own
      (1↔2, 3↔4), at every round. The board PR1b sketched the 1/4 finala's losers in reverse (4, 3, 2, 1); in a
      bracket of 16 or more that lets a 1/2 finala's loser meet in Repasaž a team it beat in the 1/8 finala, which the
      rule "doesn't meet a team it has played" (answer 18) forbids; the pair flip keeps it for every bracket from 4 to
      256 (bracket 8: the same as reverse). Finale repasaža with the main final's loser is one table, so there it can
      happen. Package 8 draws the board's labels this way.
    - **Fewer teams pay** (`repechagePairs`): every team in Repasaž that can play plays, the teams coming in against
      the teams already in, in order, then the rest among themselves; with an odd number the team out of the main
      bracket latest has the free pass, the top one of them (answer 17). So 6 payers of 8 play Repasaž 1 at 3 tables
      and Repasaž 2 is 3 + 4: 3 tables and a free pass for a 1/4 finala's loser, as the board PR3. A team coming in
      that would meet a team it has played swaps with the nearest team coming in that hasn't. When every loser pays
      this is the bracket itself. One payer goes to Veliko finale by free passes; with none there is no Repasaž and
      no Veliko finale (the user, 19.12.). The Kolos keep their numbers, so a Kolo can be only a free pass; package 7
      decides how it is published.
    - **The next Kolo** (`nextBracketTables`): the main round as before (`nextPlayoffTables`), the round of Repasaž
      from its round before and the losers who paid, Veliko finale (the main winner first) from the main final and
      Finale repasaža, Revanš when the main winner lost Veliko finale and paid. A team that didn't come to its main
      table, or left, is out without a repasaž. A team out of the tournament since its last table isn't seated, so
      the other has a free pass, also in Veliko finale and Revanš: a Repasaž's winner who won Veliko finale and left
      loses Revanš if the main winner paid for it (Odlazimo is a forfeit, answer 6; DECISIONS 174), else keeps 1st.
      Revanš is the main winner's own: one that paid for it and left has none, and Veliko finale stands.
    - **Who may buy** (`repechageOffer`, `repechageSwitchOf`): a main loser up to Repasaž do who played its table,
      until its Kolo in Repasaž is published (the 1/8 finala's losers until Kolo 2, round w's until Kolo 2w + 1); with
      Ekstra život the main winner who lost Veliko finale, until Revanš is published. The switch in Prijave is open
      until then, then locked on if paid, off if not (PR5).
    - **Final standings** (`repechagePlaces`, PR8, PR8b): 1st and 2nd from Veliko finale or Revanš, without them
      from the main final; then the main losers after Repasaž do, the later round first (do 1/2: the main final's
      loser 3rd; do 1/4: 3rd, then the 1/2 finala's losers 4th both); then by the round out of Repasaž; last the teams
      out without a repasaž. Shared within a group, a team that didn't play its table after those who did. **The main
      final's loser is 3rd also when it could buy a repasaž and didn't** (Repasaž do finala; the user, 20.12., to my
      reading of answer 20 that put it after every team of Repasaž: "Pa on je treći a ne iza svih"); the other teams
      without a repasaž stay after every team of Repasaž (answer 20, PR8). The tournament is over at Veliko finale (and Revanš, once made), or at the main final when nobody is
      in Repasaž or paid to come into it; a later payment and a published Kolo reopen it, as for Revanš.
    - **Before the draw** (`repechagePlan`): each Kolo's tables of both brackets for a number of teams, every loser
      paying (the simulation's longest tournament); 13 teams: Repasaž 1 has 5 losers, 2 tables and a free pass.
    - Tests: unit `tournamentRepechage.test.ts` (26): the Kolos of brackets 4, 8, 16 and 32, the games, no repasaž
      without the round (the main final gives 1st and 2nd), the simulation, the crossing over 100 random tournaments
      of 8–64 teams with the bracket checked table by table, the swap, free passes, one payer and none, who may buy
      and until when, a no-show and a payer who left, Ekstra život and Revanš (a main winner who didn't come or left,
      a Repasaž's winner who left before Revanš, a main winner who paid for it and left),
      standings PR8, PR8b, Repasaž do 1/4 and the main final's loser who didn't pay (or paid and lost Finale
      repasaža), a finalist who left, a team that
      left Repasaž, a no-show in Repasaž; each rule checked red by breaking it.
187. **Statistika ekipe na natjecanju (statistics package 2)** (the user, 20.12.: "nastavi"; STATISTIKA_PLAN.md O14, O16,
    O25, O27, O44, O45, O77; canvas Ekipa · redizajn S3, S4, D2).
    - **One page, a scope**: `/teams/[id]/statistika?liga=<id>` or `?turnir=<id>` (and `GET /api/teams/[id]/stats` with
      the same query). A league is the full catalogue of package 1 over that league's counted partije, its averages
      and Graf hrabrosti over that league's teams, and the threshold of 20 partije with hands (O16); a league still on
      counts its nights that are over (O61). A tournament is reduced (O27, O45): Rezultati with the final place, the
      **Igra** table as Bela blok's (Zvanja · Padovi · Rušenja · Zvao adut · Štiglje, ours on the left, the tournament's
      average per team-partija times our partije on the right, O44), Zvanja po vrsti, Tempo against the tournament's,
      Rekordi ekipe na turniru; no streak, no form, no threshold; it shows once the tournament is finished (O61).
    - **The way in** (O77): on Završeno natjecanje the Statistika row, off until now ("Uskoro dolazi"), opens the
      player's team's statistics on that competition when the team played there (a tournament with its tables, a league
      with partije); for anyone else it stays off until "Svi" (package 3). So the competition page needs no pills yet;
      package 3 adds Moja ekipa · Svi there.
    - Tests: unit `teamStats.test.ts` (17: a league's scope and averages, the tournament table with its scaled average, its tempo and records of the tournament only, the summaries),
      `zavrseno.test.ts` (the row on, and still off for someone who didn't play), db `teamStatsLoad.test.ts` (5: a
      league's partije and name, a finished tournament's place, one still on without, no such competition), Playwright
      `profil/c9-statistika-natjecanje.spec.ts` (2: from a finished tournament and from a league night, partije from
      the database, the place, the Igra table with our partije with hands), `--repeat-each=5` 10/10; `nav-zavrseno-liga.spec.ts` and `turniri/c3-kolo2.spec.ts`
      changed for the intended change (the row was "Uskoro dolazi", it is now a link).

188. **"Svi" na natjecanju (statistics package 3)** (the user, 20.12.: "nastavi"; STATISTIKA_PLAN.md O21, O45–O51, O77,
    O85; canvas Ekipa · redizajn S5, S6, D3).
    - **Its own page**: `/league/[id]/statistika` and `/turniri/[id]/statistika` (with `GET /api/leagues/[id]/stats`
      and `GET /api/tournaments/[id]/stats`, any signed-in player, 404 for no such competition). The competition's
      counted partije (O61), the same as the team statistics.
    - **Svi** is the competition's small hall of fame: the counter (partije · dijeljenja · štiglje · bodova · the sum
      of zvanja in points · hours of play, O46), **Postoci** on top (a dijeljenje with a zvanje, a 50, a 100, a 150 or 200, the caller's
      fall with a kontra štiglja as one, a štiglja; O51, O85), the **Top 3** lists (Najbolji prolaz aduta, Najhrabriji,
      Najviše ruše, Najviše zvanja, Najviše štiglji, Najbrži, and in a league Najdulji niz pobjeda; a tournament has no
      streak, O45) with "Cijeli poredak" opening every team, no threshold (O47, O50), and the competition's records
      with whose they were (O48), each opening its table.
    - **Pills Moja ekipa · Svi** (O77): only for a viewer whose team has counted partije there, Moja ekipa chosen; it is
      package 2's view of that team on that competition. Anyone else sees Svi alone.
    - **The way in**: Završeno natjecanje's Statistika row now opens this page for everyone ("Moja ekipa i svi" for a
      team that played, "Brojke i najbolji turnira/lige" for anyone else). `/teams/[id]/statistika?liga=|turnir=`
      stays as package 2 left it.
    - Tests: unit `competitionStats.test.ts` (5: the counter with the sum of zvanja, Postoci with a kontra štiglja as a
      fall, every list in order without a threshold and the streak only in a league, every record with whose it was and
      a tie keeping the first time, the percentage and counter labels), `zavrseno.test.ts` (the
      row for everyone), db `teamStatsLoad.test.ts` (+1: the counted partije, the viewer's team that played, none for
      anyone else, no such competition), Playwright `profil/c9-statistika-svi(.racunalo).spec.ts` (the counter from the
      database, Postoci before the lists, Cijeli poredak, no streak on a tournament, records open tables, no pills for a
      player whose team didn't play; pills in a league; 404 for no such competition; on the computer the counter in
      one row and the lists side by side), `c9-statistika-natjecanje.spec.ts`, `nav-zavrseno-liga.spec.ts` and
      `turniri/c3-kolo2.spec.ts` changed for the intended change (the row opens the competition's page); crawl rows
      for both pages; permission rows for both routes.

189. **Playoff, package 7: the repasaž in the database and the services** (the user, 20.12.: "Da, kreni", after package
    6; the plan FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §9). No migration (`repechage_until`, `extra_life`,
    `repechage_best_of` and `Round.repechage` came with package 2). The services play a Playoff s repasažom, but the form
    and the save still refuse to make one ("Playoff s repasažom još nije dostupan.", until package 9), and the screens
    are package 8: nobody can meet it in the app yet.
    - **Složi kolo** (`makeKoloDraft`, `planStageKolo`): from Kolo 2 the main round and the round of Repasaž in one Kolo
      (`nextBracketTables`), Repasaž's tables with `repechage` and their own places, then Veliko finale and Revanš. The
      Kolos are counted with Repasaž (`bracketKoloCount`: 8 teams do finala with Ekstra život, 7). A Kolo where nobody
      plays (nobody in Repasaž, no Veliko finale) isn't made: "U Kolu N nitko ne igra: turnir je gotov." The service no
      longer refuses a Playoff with a repasaž.
    - **Every Kolo is a draft and Objavi**, so the organizer collects the repasaži first. **One that is only free
      passes goes out by itself** after the last table of the Kolo before closes, once nobody can still pay to play in
      it (the user, 20.12., to my proposal: a team alone in Repasaž passes through Kolos with nobody to meet); then the
      next one is made. One that a team may still pay into waits (Finale repasaža for the main final's loser; in a
      bracket of 16, Repasaž 4 for the 1/2 finala's losers), unless that team went home.
    - **Prijave's Repasaž switch** (`setRepechage` → `setBracketRepechageIn`, by `repechageOffer`): on for a loser of
      the main bracket up to Repasaž do who played its table, or with Ekstra život the main winner who lost Veliko
      finale, until the Kolo it would play in is published; it plays from that Kolo (`repechage_from`). The waiting
      draft is made again with it in or out, and a Kolo it makes possible is made (Revanš). Refused with a reason: not
      started, still in the main bracket, out after Repasaž do, didn't play its table, left, no Ekstra život, the Kolo
      already published, or a bracket without the round of Repasaž do.
    - **Objavi** locks the repasaži of its Kolo (the switch reads it) and takes away one paid for a round the team no
      longer lost in (a result corrected or deleted since: `clearStaleRepechage`).
    - **The end** (`load.ts`' phase, `phaseKolos`): over once the final standings are settled (`repechagePlaces`):
      Veliko finale (and Revanš, if published) played, or the main final with nobody left in Repasaž. Before, the main
      final being played doesn't end it. Revanš paid for after the end is made as a draft; publishing it reopens the
      tournament, as any published Kolo. The final standings (`stageView`'s places, a team's place) are
      `repechagePlaces`'; while it is played there are none yet (package 8 draws the bracket).
    - Odlazimo, a no-show and Isključi need nothing new: a team out of the tournament isn't seated and can't pay, so in
      the main bracket it is out without a repasaž and in Repasaž its opponent goes on (DECISIONS 186).
    - Tests: db `playoffRepechage.test.ts` (15): 8 teams do finala with Ekstra život (the switch and its draft, its
      deadline and lock, a stale repasaž taken away, the free pass to the latest out, Finale repasaža with the main
      final's loser, Veliko finale won from Repasaž, over without Revanš, Revanš paid for and published reopening it);
      8 teams do 1/2 (a no-show without a repasaž, the main final's loser without one and 3rd, no Ekstra život); one
      payer (its free-pass Kolo out by itself; Finale repasaža waiting for the main final's loser); a bracket without
      the round (no repasaž, the final ends it); a payer who went home not seated, a Nedolazak in Repasaž letting the
      other go on; nobody paying (the main final ends it, no Kolo after it); the one team in Repasaž going home (the
      main final ends it); bracket 16 with one payer and the 1/2 finala's losers gone home (Repasaž 4 and Finale
      repasaža out by themselves). Each service rule checked red by breaking it. db `playoff.test.ts`
      changed for the intended change: Složi of a Playoff with a repasaž is made, not refused.

190. **Kuća slavnih (statistics package 4)** (the user, 20.12.: "Kreni"; STATISTIKA_PLAN.md O1, O2, O52–O55, O59, O62,
    O86, O88, O90; canvas Ekipa · redizajn S7, S8, D4, D5).
    - **The page** `/zajednica/kuca-slavnih` (and `GET /api/stats/hall`), only for a signed-in player (O2; a guest is
      sent to log in). The way in: the row **Kuća slavnih** on Zajednica under Ekipe (O88, signed-in only) and on the
      computer the menu item under Burza igrača (O90).
    - **What it shows**, over every counted partija (O61, the same as the team statistics): "Sva natjecanja od <month>",
      the counter (N lige · M turnira, then the six tiles of O46, no title, O86); **Najviše pobjeda** (top 10, no
      threshold), **Najbolji % pobjeda** (top 10, 100+ partije, O53, O54), **Najviše partija** (top 10, O52, O59),
      **Najviše trofeja** (top 10, gold then silver then bronze as at the Olympics, O62; a trophy is a top three place
      of a league that is over, among the teams that played, or of a finished tournament, O55, the same rule as a
      team's badges); **Top 3 svih vremena**, the seven lists of package 3 with Cijeli poredak, the three percentage
      lists only for teams with **100 partije with hands** (O53; the hands, like the team statistics' threshold of 20
      partije with hands, O60, since a percentage of calls needs hands); **Rekordi svih vremena** with whose they were.
    - **Phone**: every list a section that opens and closes with its first place as the summary (O86), Najviše pobjeda
      open on entry. **Computer**: all open, the four top 10 lists side by side, the Top 3 lists in a grid that wraps
      on a narrower window, the records beside them.
    - **Tempo from 5 minutes**: a partija shorter than 5 minutes was written in afterwards, not played (no partija to
      1001 is that quick), so it counts for no tempo, no Najbrži and no fastest record (it showed "0 min" on the test
      data). Applies to the team statistics too (package 1).
    - Trophies are worked out when the page is opened (every league that is over and every finished tournament); the
      partije come from the same kept list as the other statistics (O63).
    - Tests: unit `competitionStats.test.ts` (+8: since, leagues and tournaments, the counter over all, wins without a
      threshold, % pobjeda from 100 partije counting every partija (99 out, 100 in), the percentage lists from 100
      partije with hands, every top 10 list stopping at 10, trophies gold then silver then bronze against the alphabet,
      the summaries and labels; each rule checked red by breaking it), `teamStats.test.ts` (tempo under 5 minutes), db `hallLoad.test.ts`
      (2: trophies of a league that is over among the teams that played and of a finished tournament, none from a
      league or tournament still on, the partije counted; red without the check that a league is over and without
      "among the teams that played"), Playwright `profil/c9-kuca-slavnih(.racunalo).spec.ts`
      (from Zajednica, the counter, Najviše pobjeda open with 10 in order and its summary, a section that opens and
      closes, trophies in the Olympic order, a Top 3 list with Cijeli poredak, records open tables, a guest to log in;
      on the computer the menu item under Burza igrača, nothing to open, four lists side by side), `nav-zajednica.spec.ts`
      changed for the intended change (the new row for a player, none for a guest); crawl row; permission row.

191. **Bez najbrže partije** (the user, 20.12.: "maknuti najbržu partiju skroz jer je glupa metrika", a partija can be
    played and written in afterwards in a few minutes, so its time isn't real; changes O43 and O47).
    - Gone everywhere: the team record "Najbrža partija" (and so from a competition's records and Rekordi svih
      vremena, which are built from the teams'), the Top 3 list "Najbrži" (on a competition and in Kuća slavnih), and
      "najbrža N min" in Rekordi's summary, which now reads "Najveća pobjeda +N · M rekorda" (on the team page, a
      competition and Kuća slavnih alike; a team with no record reads "Još nema rekorda", where it showed nothing).
    - Tempo (minutes per partija against everyone's) stays, still without partije under 5 minutes (DECISIONS 190).
    - Tests: unit `teamStats.test.ts` (the records are biggest, thinnest, zvanja, štiglje, hand; the summaries on the
      team page, with none, and on a tournament) and
      `competitionStats.test.ts` (no Najbrži list, no fastest record), Playwright `c9-kuca-slavnih.spec.ts` (no
      Najbrža partija among the records, no Najbrži list).

192. **Playoff, package 8 (part 1): the repasaž on the screens while it is played** (the user, 20.12.: "Da", after
    package 7; the plan FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §10; canvas Format turnira PR2, PR4–PR8). The form still
    refuses a Playoff with a repasaž (package 9), so nobody meets these screens yet. Package 8 comes in three commits:
    this one (playing it), the drawn bracket with Repasaž (TV, Kostur), and the form.
    - **The stage** (`stageView` → `repechageView`): every Kolo with its main round and its round of Repasaž (their
      tables made, else as when every loser pays), Veliko finale and Revanš; each team where it is (Glavni kostur, out
      with its switch open until the Kolo it would play in, in Repasaž from a Kolo, out of Repasaž, gone, `round` the
      round it went out in); the final standings' groups with a title and a note once settled, none while it is
      played. For the API a Playoff's `stage.repechage` stays false, so Švicarac + playoff's Glavna and Repasaž screens
      never take it; its repasaž is `knockout.repechage` (price, Repasaž do, Ekstra život, whether the bracket has the
      round; left out for a plain Playoff, whose `knockout` stays as it was). A table's name is its bracket's ("Repasaž
      2", "Veliko finale").
    - **Kola** (PR2): the note on top says a Kolo is both rounds with one number of games, every Kolo a draft; a Kolo's
      line "2 stola · 1 stol · 1 prolaz u Repasažu · do 2 pobjede", "glavni kostur čeka", "Repasaža još nema"; the side
      card says what makes the next Kolo (Veliko finale: the two winners; Revanš: the extra life paid).
    - **Prijave** (PR5): each team's line ("Ispali u 1/2 finala · plaća do objave Kola 5", "Repasaž od Kola 3", "Ispali
      u Repasažu 2", "Glavni kostur") and the Repasaž switch with its deadline in its title; the note "Kolo 5 (Repasaž 4)
      čeka objavu: uključi Repasaž ekipama koje su platile, 10 € po ekipi. Tko nije platio do objave, ispao je." for
      the soonest deadline. The filter Ispali bez repasaža works as for Švicarac + playoff.
    - **At the club Repasaž's tables come after the main round's** (table 5 for its place 1 when the main round has
      4, PR3): `bracket_slot` stays the place in Repasaž, `table_number` goes on from the main round. Found on the
      screenshots: two tables "Stol 1" in one Kolo.
    - **The players:** pills Kostur, Kolo 1, Kolo 2 … (the user, 19.12.); a Kolo of both rounds in two sections, each
      a region with its games ("1/2 finala · do 2 pobjede", "Repasaž 2 · do 2 pobjede", PR4); the next round by the
      team's bracket; the card of a team that may buy a repasaž (PR6: "Ispali ste u 1/2 finala", the price and until
      when, whom it meets, "Kupite repasaž?") and of the main winner who lost Veliko finale with Ekstra život (PR7: the
      score, the opponent, Revanš's games, "Kupite revanš?"). **Different from the board:** the tournament is over
      after Veliko finale (the user, 19.12.), so Početna no longer shows it and PR7's card is on the tournament's page
      (Tvoja ekipa above the finished tournament's start screen, `finishedOfferCard`), while Revanš can still be bought.
    - **The final standings** (PR8, PR8b): a title per group (Veliko finale or Revanš, Finale glavnog, Finale
      repasaža, Repasaž 3 …, one Bez repasaža over its groups), each row's note its round. The board's combined titles
      ("Finale glavnog i Repasaža") are left out: one title a group.
    - Kostur keeps to the main bracket (its Kolos with a main round, their main tables) until the next commit draws
      Repasaž.
    - Words after "u": "u Repasažu 2", "u finalu repasaža", "u finalu glavnog", "u velikom finalu", "u revanšu".
    - Tests: unit `repechageScreens.test.ts` (10: the view's Kolos, teams and standings from a tournament played
      through the logic; Kola's lines and side card, Prijave's lines, switch and note, pills, sections, the next
      round, done, the cards PR6 and PR7, the standings' titles, Kostur's main bracket, the words after "u"), the run
      of package 6's test moved to `helpers/repechageRun.ts`; db `playoffRepechage.test.ts` asserts Repasaž's table
      numbers (red before the fix) and the results' stage (`repechage` false, `knockout.repechage`); Playwright `c3-playoff-repasaz.spec.ts` (phone: the card with price and deadline, Prijave's line, note
      and switch, the draft remade, Kolo 2 in two sections).

193. **Trofeji igrača kroz ekipe (statistics package 5)** (the user, 20.12.: "start phase 5"; STATISTIKA_PLAN.md O5, O7).
    - On a player's page (phone and computer) the card **Trofeji kroz ekipe**: **Lige** and **Turniri**, each with its
      gold, silver and bronze. A team's top three place (the same places as Kuća slavnih and a team's badges: a league
      that is over among the teams that played, a finished tournament, O55) counts for a player who played at least
      one Kolo of that competition for that team: the Kolo's lineup (RoundPlayer) says who played, and a Kolo without
      one was played by the team's roster of today (O5; right because freezeRosterLineups writes the roster into every
      Kolo without a lineup before the roster changes). A Nedolazak or Preskočen Kolo and a bye are not played.
    - The card shows **only for a player with at least one trophy** (no row of zeros on most pages); no design frame
      was drawn for it, it uses the page's card and the badge colours (my call).
    - The top three places are kept until the counted partije or the leagues that are over change (O63), as every
      player page asks for them; only the Kolos of the player's teams (today's or a saved lineup's) are read.
    - Tests: unit `playerTrophies.test.ts` (4: by the lineup, by the roster without one, not off every lineup, not
      another team's place, one Kolo is enough and more are still one trophy, not another competition's, what a row
      reads), db `hallLoad.test.ts` (+2: a player on the roster gets the league's gold, the one in the tournament's
      lineup its silver, one in lineups only on a Nedolazak, a Preskočen and a bye nothing; the kept places are read
      again when a league ends; each red by breaking the lineup rule, the lineup teams, the attendance or bye filter,
      or the key), Playwright `profil/c9-trofeji-igraca(.racunalo).spec.ts` (the
      finished tournament's winner's player has a gold among Turniri, a player in no team has no card; on the computer
      Lige and Turniri side by side).

194. **Playoff, package 8 (part 2): the drawn bracket with Repasaž** (the user, 20.12.: "Da", the second of package 8's
    three commits; canvas Format turnira PR3). Still behind the form's refusal (package 9).
    - **The board's columns are the Kolos** (`repechageLayout`): the main bracket on top as before (`bracketLayout`),
      each round of Repasaž below in its Kolo's column under a band for the titles, its tables stacked and centred on
      the tallest round of Repasaž; Veliko finale and Revanš in their columns to the right, level with the middle of the
      main final and Finale repasaža, with a line from each of the two finals. No lines between Repasaž's rounds: its
      tables are paired again whenever fewer teams pay (DECISIONS 186), so a fixed tree would draw what didn't happen.
    - **Its rounds** (`repechageBracket`): Repasaž's tables in their places' order, each numbered by its table at the
      club (Stol 3 after the 1/2 finala's two, DECISIONS 192), a free pass with "Slobodan prolaz"; a round not made
      yet as many waiting places as when every loser pays, "—" on both sides (who comes in depends on who pays);
      Veliko finale and Revanš "Pobjednik glavnog" and "Pobjednik Repasaža" until made. A plain Playoff's board is the
      same as before.
    - **The TV** (PR3): − and + by Kolos: the whole board, the Kolo being played with one Kolo on each side, that Kolo
      alone (both its rounds, scaled up), the label "Cijeli kostur", "Kolo 1 – Kolo 3", "Kolo 2". A plain Playoff
      keeps its levels by rounds (round alone in two columns).
    - **The phone's Kostur and Početna's small bracket** draw the same board; Moja ekipa goes to the team's latest
      match of either bracket (`latestBox`: the rightmost of its boxes; a plain Playoff's as before). The map's smallest zoom is 0.12 (was 0.25), so Cijeli kostur fits a phone's width also
      for 16 teams with Repasaž do finala and Ekstra život (9 Kolos side by side).
    - Tests: unit `repechageScreens.test.ts` (+2: the layout's columns, Repasaž under the main bracket, the centring,
      Veliko finale between the two finals with its lines, the whole board fitting a phone; the rounds by table
      number, waiting places, Veliko finale's placeholders, the TV's columns, Moja ekipa's box); Playwright
      `c3-playoff-repasaz.spec.ts` (+ Kostur: Repasaž 1 with the late team at Stol 3, Finale repasaža, Veliko finale
      waiting, Moja ekipa centring its Repasaž 1 table, Cijeli kostur inside the map) and `c3-playoff-repasaz.racunalo.spec.ts` (the TV: every round of both brackets, Repasaž 1 under the 1/2
      finala in Kolo 2's column, Veliko finale right of Finale repasaža, + by Kolos), `--repeat-each=5` 10/10; the
      tournament of those tests made by `knockoutCup` (helpers/turnir.ts).

195. **Bedževi: postignuća ekipe (statistics package 6)** (the user, 20.12.: "Odradi sve pakete i na kraju mi dostavi
    pitanja i nedoumice"; krug 7 P83–P92 was never answered, so these are **my calls, to be confirmed** — they are in
    the list of questions handed to the user the same day).
    - **Whose** (P83): the team's; the player page keeps only its trophies (DECISIONS 193), no achievements there.
    - **Kinds** (P84): trophies (since package 0) and **achievements**; **no rank badges** for now (P85, P86: ~200 of
      them for the top 3 of seven lists would bury the rest; waiting for the user).
    - **Which** (P87), in this order, rarest first: Kontra! (a kontra štiglja), Bez riječi (a win with none of our
      zvanja), Tisuću partija, Deset zaredom (a run of wins reaching 10), Petsto partija, Pregazili (a win with the
      other side under 300, counted without hands too), Zid (a win with none of theirs), Dvostruka štiglja (a win with
      two or more štiglje of our own), Dvjesto (our 200 in a partija), Pet zaredom (a run reaching 5), Sto partija. A
      partija with no winner leaves a run as it is and reaches nothing; what needs zvanja or štiglje comes only from a
      partija with hands written in. "Prvi trofej" and "Tri trofeja" left out: the
      trophies show themselves.
    - **Repeats** (P88): what is done in a partija counts every time (×N); a run counts each time it reaches 5 or 10; a
      milestone once. The first time is shown.
    - **Where** (P89): on **Bedževi** (/teams/[id]/bedzevi), under the trophies, the section **Postignuća** (it replaces
      the note "Ostali bedževi dolaze kasnije."); not on the blue card and not beside the name in standings yet.
    - **History** (P90): every counted partija (O61), so from October 2025; the ones needing hands only where hands
      were written in. **Notice** (P91): none. **Design** (P92): no canvas frame; one star icon in the cream tile of
      the page's sections (my call).
    - `GET /api/teams/[id]/achievements` for any signed-in player (O2), 404 for no such team or the bye; computed from
      the kept counted partije (O63).
    - Tests: unit `achievements.test.ts` (6: each one in a partija and ×N; what is not one: our štiglja on our call,
      the other side's štiglje, two štiglje in a lost partija or one each, exactly 300; Pregazili without hands and
      nothing hand-based without hands; streaks reaching 5 and 10 with a draw right after the 5th and the 10th;
      milestones once at 100; the full order; the first time and the labels — each rule checked red by breaking it),
      db `teamStatsLoad.test.ts` (+1: exactly Zid once from the counted partije, none for no such team or the bye),
      Playwright `profil/c9-postignuca.spec.ts` (each achievement of the team in order with ×N and the date of the
      first time, the total in the heading; a team that never played has none), `c9-ekipa-redizajn.spec.ts` changed for the intended change (the note is gone, Postignuća is there);
      permission row.

196. **Playoff, package 8 (part 3): the form and the Vremenska simulacija with a repasaž** (the user, 20.12.: "Da", the
    last of package 8's commits; canvas Format turnira PR1, PR1b). Repasaž Da of a Playoff stays locked
    (`PLAYOFF_REPECHAGE_OPEN` false) and the server still refuses it (`PLAYOFF_REPECHAGE_SOON`): package 9 opens both.
    - **What is stored** (`normalizeFormat`): a Playoff s repasažom keeps Repasaž do (1/2 when not given), Ekstra život
      only with Repasaž do finala, its own games 3 rows or 4 with Revanš (a missing one 5), and no match for 3rd place;
      every other tournament stores null, false and [] (`SWISS_SETTINGS` carries them too), so switching a format away
      clears them. **This fixes a save:** Podaci of a Playoff with a repasaž (made in the database, as the tests do)
      switched to Švicarac or to Repasaž Ne failed on the database's `Tournament_repechage_until_check`. The request takes `repechage_until`, `extra_life`, `repechage_best_of`; the cards give them back
      to the form.
    - **The rules** (`playoffFormatErrors`, for when package 9 unlocks it): Repasaž do one of its 4 rounds, Ekstra život
      only with Repasaž do finala, its games odd 1–9; each error on its own field. Once it started Repasaž do and Ekstra
      život are locked (`lockedFormatChanged`); its own games still change and remake the next draft, as the playoff's.
    - **The form** (PR1): with Repasaž Da its price, Repasaž do (1/8 · 1/4 · 1/2 · Finale), Ekstra život (greyed but
      with Repasaž do finala, default Ne; another Repasaž do switches it off), Meč za 3. mjesto greyed at Ne ("S
      repasažom ga nema: treće mjesto daje kostur Repasaža."); "Broj partija po kolu": the 5 rows named by Kolo
      ("Kolo 1/2 finala", "Kolo finala glavnog"), then Kola samo Repasaža, Finale repasaža, Veliko finale and with
      Ekstra život Revanš (`formGameRows`). Iduća kola stays on Objavljujem ja as before with a repasaž. **Simpler than the board:** the
      games are a grid of steppers named by Kolo with one line saying both rounds play them, not PR1's table with a
      column per bracket.
    - **The simulation** (`formSimulation`): every loser buys a repasaž (the longest tournament, the user 19.12.): each
      Kolo with both rounds' tables ("4 + 4 stola"), its games, Veliko finale and with Ekstra život Revanš, the estimate
      (each Kolo as long as its longest match, a break after each but the last), the note "Simulacija računa da svi
      poraženi kupe repasaž". When the bracket of those teams has no round of Repasaž do: the plain Playoff and "Uz 6
      ekipa kostur je 8 i nema 1/8 finala: repasaža neće biti, a 1. i 2. mjesto daje finale." (the user, 19.12.).
      Pogledaj kostur draws the whole board (package 8 part 2) for those teams, every loser paying.
    - Tests: unit `repechageForm.test.ts` (8: what is stored, the rules, the lock, the draft, the simulation for 16 and
      13 teams as PR1's table with its estimate pinned, the note and Pogledaj kostur's Kolos, the form's choice of
      simulation, the rows of games); db `playoffRepechage.test.ts` F (switching to Švicarac or Repasaž Ne clears the
      three fields; red before: the CHECK); `formatDraft`,
      `playoffScreens` tests changed for the intended change (formats carry the three fields, PLAYOFF_START their
      defaults). The fields behind the locked Da get their Playwright test with package 9; the form's specs for the
      plain Playoff and Švicarac + playoff pass unchanged.

197. **Odgovori na krug 8 statistike** (the user, 20.12.; STATISTIKA_PLAN.md O94–O100).
    - **Brojač zvanja is two figures**: how many zvanja were shown (bela, terca, četiri, pedeset…: every zvanje,
      "N zvanja") and the points they brought ("N bodova zvanja"), on a competition's Svi and in Kuća slavnih; the
      counter has seven tiles (on the phone the last, kartanja, across the row).
    - **Trofeji igrača for every player**: the card shows zeros too (it showed only with a trophy, DECISIONS 193).
    - **A player counts only from when they joined the team**: a Kolo with a saved lineup says who played, as before;
      a Kolo without one counts the roster of today only from the day the player joined. The team keeps no joining
      date: since 12.10.2026 every roster change writes the old roster into the Kolos without a lineup
      (freezeRosterLineups), so a newcomer is never in them; for the changes before, the day the player's account was
      made stands for it (a player can't have played before they had an account), as a night (an account made at 01:00
      belongs to the night before, until 08:00); a Kolo with no date (the oldest) counts by the roster, as before.
      Told to the user.
    - Unchanged on the user's word: badges later (P97–P102), Tempo stays (P103), the thresholds of Kuća slavnih stay
      (P105), the Karta test is not for now (P109), production only when the user says so (P108).
    - Tests: unit `competitionStats.test.ts` (the counter's count of zvanja and its tile), `playerTrophies.test.ts`
      (+2: by the roster only from the joining night, a lineup before it still counts, none known or no date counts
      all; the joining night of an account made at 01:30 is the night before), db
      `hallLoad.test.ts` (a newcomer on the roster gets none of the league's older Kolos; red without the date),
      Playwright `c9-kuca-slavnih.spec.ts` (seven tiles, the count and the points of zvanja), `c9-statistika-svi.racunalo.spec.ts`
      (seven tiles in a row) and `c9-trofeji-igraca.spec.ts` (a player in no team has the card with zeros) changed for
      the intended change.


198. **Playoff, package 9: Playoff s repasažom is open** (the user, 20.12.: "odradi sve pakete za playoff repasaž";
    FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §11).
    - **Repasaž Da can be picked** for a Playoff in Novi turnir and Podaci: `PLAYOFF_REPECHAGE_OPEN` and the server's
      refusal "Playoff s repasažom još nije dostupan." (`PLAYOFF_REPECHAGE_SOON`) are gone; the checks of its own
      settings (DECISIONS 196) stay. Picking Playoff still starts it without a repasaž (Ne), Da is the organizer's.
    - **The tournament's page names it**: "Playoff s repasažom · kostur …" and, below, up to which round it is bought
      ("repasaž do 1/2 finala", "repasaž do finala · ekstra život u velikom finalu"); the price row as for Švicarac +
      playoff (`formatRow`).
    - **A paid Revanš reopens the tournament at once** (my proposal; the user, 20.12.: "Da, varijanta 1", rather than keeping it over until Revanš is published with Objavi kolo on the finished card): Veliko finale won from Repasaž ends
      it, and switching the main winner's repasaž on makes Revanš's draft and the tournament goes on, as with a team
      paid into Repasaž (`repechagePlaces` is null while a paid Revanš isn't out). Until now it stayed over until
      Revanš was published (DECISIONS 189), but Kola and the phone show a finished tournament's card instead of Objavi
      kolo, so Revanš could not be published from any screen. Switching it off again ends the tournament and its draft
      goes (`remakeStaleStagedDraft` drops a draft nobody plays in), so a Revanš nobody paid for can't be published.
    - **Bug: Revanš could not be switched on**: the team's route refused every change to a finished tournament
      ("Turnir je završen: prijave i lista čekanja se više ne mijenjaju."), Revanš's switch too, though the main
      winner's page offers it (PR7). A Playoff's Repasaž switch alone now goes to the service, which takes only a
      repasaž still offered and not locked (after Veliko finale only Revanš's); Švicarac + playoff and every other
      change stay refused. Whose the tournament is and whether it is finished are still checked before the body.
    - Kola's card of a finished tournament counts the Kolos played ("Odigrano je svih 6 kola"), not the 7 a Playoff s
      repasažom may have with Revanš.
    - **Tests**: Playwright `c3-playoff-repasaz-turnir.racunalo.spec.ts` (new: 8 teams from the form with Repasaž do
      finala and Ekstra život, the draw and every Kolo published in Kola or through the route, three of four 1/4
      finala losers pay, one switched on in Prijave, Veliko finale won from Repasaž ends it with the main winner 2nd
      and its page offering Revanš, Kola's card "svih 6 kola", Revanš switched on in Prijave and published in Kola, the
      final standings by group; red before both fixes: the switch stayed off, then Kola had no Objavi kolo),
      `c3-playoff-repasaz.spec.ts` (new, on the phone: the main winner who lost Veliko finale sees Revanš offered on its
      page, switched on through the route after the end, the draft is made and the offer is gone), unit
      `tournamentRepechage.test.ts` (a paid Revanš not out keeps the standings open; off or gone, Veliko finale
      stands), `repechageForm.test.ts` (the page's rows), db `playoffRepechage.test.ts` E (paying reopens, off ends it
      again and drops the draft; changed for the intended change). Changed for the unlock: `playoff.test.ts`,
      `tournamentFormat.test.ts`, `repechageForm.test.ts` (no PLAYOFF_REPECHAGE_SOON), `c3-playoff-cisti.racunalo`
      (Da enabled); `knockoutCup` (e2e helper) now makes the repasaž through Novi turnir's route instead of the
      database. `fillOrganizerPhone` (e2e helper): the form fills in the admin's phone from the profile when it loads,
      which ran into Playwright's fill ("+385 91 000 0001+385 91 000 00"); the three form specs of c3 use it.


199. **Nedolazak za stol sporije: 5 / 10 / 15** (the user, 20.12.: "stavi na 5 10 15", after asking how long a table
    waits before the match is ended without a game).
    - **The three steps stay, the times grow**: the question "Jesu li … za stolom?" is up 5 minutes after the Kolo goes
      out (was 4), Ne, nisu došli works from 10 (was 6), and a table with neither a game nor an answer is skipped at 15
      (was 10) (`NO_SHOW_ASK_MS`, `NO_SHOW_UNLOCK_MS`, `NO_SHOW_SKIP_MS` in `tournamentDay.ts`). The guard between the
      question and Ne, nisu došli grows from 2 to 5 minutes. Still one setting for every tournament, not a field of the
      tournament (as in #89); leagues have no Nedolazak za stol.
    - The times count from the Kolo's publishing, so a Kolo published before the deploy runs on the new times as well.
    - The skipped notice on the phone ("Prošlo je N minuta od početka kola…") now reads the constant instead of a
      written 10, like Početna's Isključeni line already did; c3-nedolazak checks it says 15.
    - **Tests changed for the intended change**: unit `tournamentDay.test.ts` (steps and the admin's "Upit · 8:52",
      "U 11:15"), db `attendance`, `tournamentAttention`, `tableOutcome`, `restoreOverflow`, `playoff`,
      `tournamentStages`, `playoffRepechage` (tables moved to the new minutes), Playwright `c3-nedolazak`,
      `c3-popravci`, `c3-playoff-nedolazak`, `c7-dan-turnira`, and the seed's live tournament (Kolo 2 out 16 minutes
      ago, so its skip is still due).

200. **Tko miješa: no round written out, and one Udesno · Ulijevo for before and during a serija** (the user, 20.12.:
    "ne želim da piše … zatim Ja → Desni → Partner → Lijevi, neka samo piše Prvi miješa nasumično"; "gumb smjer
    miješanja kada uđem u igru želim da bude isti kao na izborniku prije pokreta igre"). Changes DECISIONS 180.
    - Under Smjer miješanja in a new serija's settings (Mi · Vi, and Postavke in Ekipe) only "Prvi miješa nasumično".
    - Tko miješa? no longer writes "Miješa se redom: …" under the table; the round shows by the arrow on the table.
    - Tko miješa? picks the direction with the same two fields as the settings (`DealDirTrack`, Smjer miješanja over
      them) instead of the small slider, and the screen scrolls, so the fields are reached on a short phone (375 × 667)
      too; on 390 × 844 all of it fits without scrolling.
    - Tests: Playwright blok-mijesa (the settings' caption; on Tko miješa? the Udesno · Ulijevo fields turn the table's
      arrow both ways).

201. **Kuća slavnih bez liste Najviše zvanja** (the user, 20.12.: "glupo podatak, to će biti ista ekipa koja ima
    najviše partija"; STATISTIKA_PLAN.md O101). Over all time the most zvanja points only follow the partije played,
    so Kuća slavnih's Top 3 lists are Najbolji prolaz aduta, Najhrabriji, Najviše ruše, Najviše štiglji and Najdulji
    niz pobjeda. A league's or tournament's Svi keeps Najviše zvanja (there the teams play about as many partije).
    - Tests: unit `competitionStats.test.ts` (Kuća slavnih's lists without zvanja, a competition's with it),
      Playwright `c9-kuca-slavnih.spec.ts` (Cijeli poredak on Najviše štiglji instead, no Najviše zvanja), changed for
      the intended change.

202. **Brojač Kuće slavnih po opciji A** (the user, 20.12.: "idemo s ovim dizajnom … A · Dva reda bez kutija"; canvas
    Ekipa · redizajn K1; STATISTIKA_PLAN.md O102). A navy card with the competitions on top ("1 liga · 10 turnira",
    cream, no date since), then six figures in two rows of three without boxes, thin lines between: partije ·
    dijeljenja · štiglje larger, then bodova · zvanja · kartanja smaller. Points are shortened from a million ("2,3
    mil.", one decimal, "2 mil." when whole; under a million the whole number); the points of zvanja are not there
    (DECISIONS 197's counter stays on a competition's Svi). The line "Sva natjecanja od …" under the title is gone too
    (comment on K1). On the computer the six in one row.
    - Tests: unit `competitionStats.test.ts` (shortPoints at and around a million, the six tiles), Playwright
      `c9-kuca-slavnih.spec.ts` (the heading, six tiles with partije, bodova, zvanja and kartanja in their places, two rows, no points of zvanja, no date line) and
      `c9-kuca-slavnih.racunalo.spec.ts` (six in one row), changed for the intended change.

203. **Kuća slavnih bez Rekorda svih vremena** (the user, 20.12.: "makni sekciju rekordi svih vremena iz kuće slavnih,
    drugdje pusti"; STATISTIKA_PLAN.md O103). Kuća slavnih ends with the Top 3 lists of all time (on the computer they
    take the whole width); the records stay where they were: a team's Rekordi ekipe and a competition's records on Svi.
    - Tests: unit `competitionStats.test.ts` (Kuća slavnih has no records; a competition's records unchanged),
      Playwright `c9-kuca-slavnih.spec.ts` and `.racunalo.spec.ts` (no Rekordi svih vremena), changed for the intended
      change.

204. **Statistika ekipe bez "Zvanja protivnika po partiji"** (the user, 20.12.: "makni zvanja protivnika po partiji";
    STATISTIKA_PLAN.md O104, changes O82). The Zvanja section is Ukupno zvanja, Zvanja po partiji and Po vrsti; the
    other side's zvanja are no longer counted (overall and on a league).
    - Tests: unit `teamStats.test.ts` (Zvanja has no other side's figure), Playwright `c9-statistika.racunalo.spec.ts`
      (Zvanja po partiji there, Zvanja protivnika po partiji not), changed for the intended change.

205. **Playoff with 31 teams, and a correction while the next round is a draft** (the user, 20.12.: "Složi kompleksnije
    playwright testove za playoff format … stavi sa 31 ekipom … stavi realne situacije").
    - **Bug: a result corrected after the next round's draft could never change who goes on.** A playoff correction
      that turns a table around was refused while any later round existed ("sljedeća runda je već složena: obriši je
      pa ispravi rezultat", DECISIONS 168 F). The next round's draft is made by the clock (`ensureNextKoloDraft`) on
      every read of the tournament once the round before is played, so Obriši kolo brought it straight back: the
      organizer's Kola page made it again before the correction could be typed. Now only a **published** next round
      refuses it ("… sljedeća runda je već objavljena: obriši je pa ispravi rezultat.", `PLAYOFF_NEXT_PUBLISHED`); a
      draft is made again with the new winner (`afterStagedCorrection`). Švicarac + playoff the same, through the same
      check. Nothing published changes, which was the rule's point.
    - With it, in a Playoff s repasažom a correction that gives a table to the team that lost it and paid for a
      repasaž now takes that repasaž away at once (`afterStagedCorrection` runs `clearStaleRepechage`, as publishing
      does): the team plays the main bracket's next round, and Prijave no longer shows it in Repasaž with a locked
      switch until the next Kolo is published (found by the review; the same state was there before while the round
      was still played).
    - Everything else held with 31 teams: the bracket of 32 with one free pass ("kostur 32, 15 stolova i 1 slobodan
      prolaz"), a team that signed up and never came left out of the draw, Nedolazak in the 1/16 finala and in Repasaž
      2, a team that won its 1/8 finala and went home (its 1/4 finala opponent's free pass, itself placed with the 1/8
      finala's losers), a team that paid for Repasaž and went home before it, paying and switching off before the
      Kolo, paying too late (refused), a 1/2 finala's loser past Repasaž do 1/4 (refused), Repasaž's six rounds with
      free passes where the number is odd, Veliko finale and the final standings of both formats by the rules (DECISIONS
      174; PR8, PR8b, DECISIONS 186), and Kostur of 32 with Repasaž inside the phone.
    - The e2e helper `playByStrength` gave a loser below the 8th team negative points (a margin of 2^(rank − 1) past
      the 1134 points of seven hands); past the 8th team the margin is the rank.
    - **Tests**: Playwright `c3-playoff-31.racunalo.spec.ts` (new: the plain Playoff and Playoff s repasažom do 1/4 of
      31 teams played to the final standings, expected values worked out in the test from the tables and the rules;
      the plain one was red before the fix: the correction refused), `c3-playoff-31.spec.ts` (new, on the phone: a
      1/16 finala loser's price and deadline, its Repasaž 1 in Kolo 2, Kostur of 32 inside the phone, Moja ekipa), db
      `playoff.test.ts` C (new: a 1/4 finala turned around while the 1/2 finala is a draft is taken and the draft seats
      the new winner, refused once the 1/2 finala is out; red before the fix), `playoffRepechage.test.ts` K (new: the
      team the correction gives the table to loses its repasaž at once and plays the 1/2 finala, the other team can pay;
      red without `clearStaleRepechage` at the correction), `tournamentStages.test.ts` (the refusal's new words, changed
      for the intended change).

206. **Plavi brojač na vrhu statistike ekipe; bez "u N partija"** (the user, 20.12.: "na vrhu statistike ekipa mora
    biti isti plavi box kao kod kuće slavnih samo za tu ekipu … makni sve natpise u statistici koji spominju broj
    partija"; STATISTIKA_PLAN.md O105).
    - A team's Statistika (overall, on a league, and Moja ekipa on a competition) opens with Kuća slavnih's blue counter
      (DECISIONS 202, now one shared component): partije · dijeljenja · its štiglje, then its points (shortened from a
      million) · its zvanja shown · its hours of play (the tempo's partije). The heading is the leagues and tournaments
      it played, overall only (on one league the page already names it). A tournament's reduced view has none.
    - Rezultati no longer repeats what the counter shows (the user, 20.12.: "automatski sve stvari koje su u plavom
      boxu miču iz sekcije rezultati"): no Partije and no Ukupno bodova rows (overall and on a league); a tournament's
      Rezultati, with no counter, keeps them.
    - Adut's grey summary ("Zovete 35 % · prođete 76 % · srušite 28 %") stays on one line: its font goes smaller in
      steps as the screen needs (FitText with the new SUMMARY_STEPS: 1, 0.9, 0.8, 0.72, then "…").
    - Gone: "N zvanja u N partija" (now "N zvanja"), "u N partija" under Štiglje po partiji and Primljene štiglje po
      partiji, and "preračunat na vaših N partija" under a tournament's table ("na vaše partije"). The threshold card
      (20 partije with hands) keeps its count: that is what it is for.
    - Tests: unit `teamStats.test.ts` (the counter's figures from a league and two tournaments, the heading overall
      only), Playwright `c9-statistika.spec.ts` (the counter with the heading and the team's partije from the database,
      no "u N partija" in Štiglje and Zvanja, no Partije and Ukupno bodova in Rezultati, Adut's summary on one line and
      whole; the counter under 20 partije too),
      unit `fitText.test.ts` (SUMMARY_STEPS), `c9-statistika.racunalo.spec.ts`
      (the counter in one row, its partije from the database), `c9-statistika-natjecanje.spec.ts` (a league's partije in
      the counter, without a heading; a tournament with no counter and with Partije and Ukupno bodova; the tournament
      table's line without the number of partije), changed for the
      intended change.

207. **Igrači: plavi gumb "Dodaj igrača" otvara pretragu** (the user, 20.12.: "mora biti plavi gumb dodaj igrača i kada
    se klikne plavi gumb onda se otvara search izbornik"). On a team's Igrači, a player of the team sees a blue
    "Dodaj igrača" button instead of the search field; a tap opens the search, focused, with Odustani next to it, which
    closes it; a player added closes it too. The admin's and organizer's own field (TeamAdmin) is unchanged.
    - Tests: Playwright `blok/blok-ekipe.spec.ts` (no search until the button; the button opens it focused; Odustani
      closes it; adding a player adds them and closes it), changed for the intended change; --repeat-each=5 5/5.

208. **Plavi brojač po opciji B; sve sekcije zatvorene na ulazu** (the user, 20.12.: "B · Jedna glavna brojka, ipak idemo s
    ovom opcijom … neka svi boxovi budu unexpanded kada se ulazi u statistike"; canvas K1; STATISTIKA_PLAN.md O106,
    replaces O102's option A).
    - The blue counter (Kuća slavnih and a team's Statistika, one component) is option B: the partije as one big number,
      under it the competitions ("u 1 ligi i 10 turnira", "u 3 lige", "u 21 turniru"; none on one league), then the
      other five in tiles with an icon, two to a row, the fifth across (dijeljenja, štiglje, bodovi shortened from a
      million, zvanja, kartanja). On the computer the big number on the left and the five in one row.
    - Every section of a statistics page is closed on entry: Kuća slavnih's Najviše pobjeda (it was open), a team's
      Rezultati under 20 partije and a tournament's Rezultati (both were open). On the computer all stay open.
    - Tests: unit `competitionStats.test.ts` (competitionsSentence, the tiles' keys) and `teamStats.test.ts` (the line
      overall only), Playwright `c9-kuca-slavnih.spec.ts` (the big number, the line, five tiles, the fifth across,
      Najviše pobjeda closed until tapped), `.racunalo.spec.ts` (five tiles in one row), `c9-statistika.spec.ts` (the
      team's partije as the big number, Rezultati closed under 20 partije), `.racunalo.spec.ts` and
      `c9-statistika-natjecanje.spec.ts` (no line on one league; a tournament's Rezultati opened first), changed for the
      intended change.

209. **Statistika lige i turnira s plavim brojačem** (the user, 20.12.: "treba biti statistika turnira isto s plavim boxom,
    isto vrijedi i za statistiku lige"; STATISTIKA_PLAN.md O107, replaces DECISIONS 197's counter on a competition).
    A league's or tournament's Svi opens with the same blue counter as Kuća slavnih and a team's Statistika (option B,
    DECISIONS 208): the partije as the big number, then dijeljenja, štiglje, bodovi (shortened from a million), zvanja
    shown and kartanja in tiles; no line with competitions (the page names the competition) and no points of zvanja.
    - Tests: unit `competitionStats.test.ts` (the tiles with their plurals, now the shared ones), Playwright
      `c9-statistika-svi.spec.ts` (the tournament's partije as the big number, five tiles, no points of zvanja, no line),
      `.racunalo.spec.ts` (five tiles in one row) and the crawl rows (the league's statistics: the competition's counter
      for anyone, the team's for the player whose team played there, O77, DECISIONS 206), changed for the intended
      change.

210. **Bedževi po opciji C** (the user, 20.12.: "Opcija C"; canvas Ekipa · redizajn B7; STATISTIKA_PLAN.md O108). On
    a team's Bedževi, under the trophies, Postignuća shows "Osvojeno N od 11" with a bar, then all 11 achievements in a
    grid (three to a row on the phone, as many as fit on the computer), rarest first. An earned one has its own badge
    (a drawn icon, or the number for 100/500/1000 and the 200) in its tier's colours (gold: Kontra!, Bez riječi,
    Tisuću partija, Deset zaredom; silver: Petsto partija, Pregazili, Zid, Dvostruka štiglja; bronze: Dvjesto, Pet
    zaredom, Sto partija), ×N in its corner, and opens the table where it was first earned; one not earned yet is grey
    with a dashed edge. A team with none sees 0 od 11 and all grey (there was an empty note).
    - The medal counts on top take the word the number needs: "1 zlato", "2 srebra", "0 bronci" (they read "1 zlata").
    - Tests: unit `achievements.test.ts` (the tiers, the board of all 11 with the earned ones and N od 11) and
      `teamPage.test.ts` (medalWord), Playwright `c9-postignuca.spec.ts` (N od 11 and the bar, 11 tiles, each earned one
      a link to its first table with ×N, the rest grey, in the rarest-first order; a team that never played 0 od 11) and
      `c9-ekipa-redizajn.spec.ts` (the medal words by the Croatian rule; the trophy's card measured, not squeezed to nothing
      once the grid makes the page longer than the screen — the cards are flex: none now), changed for the intended
      change.


211. **Postoci na Zajednici** (the user, 20.12.: "to mora biti poseban box kao Kuća slavnih, rejting i ostali i onda
    poseban ekran… daj postotke za svako zvanje, postotak za pad, postotak za prolaz, postotak za kontraštiglju"; "Može,
    kreni"; canvas Ekipa · redizajn Z1–Z3; STATISTIKA_PLAN.md O109). Zajednica gets a row **Postoci** right under Kuća
    slavnih (signed-in players, like the rows around it; on the computer a menu item under Kuća slavnih) that opens
    `/zajednica/postoci`, over every counted partija of every league and tournament (the same as Kuća slavnih, O61; not
    Bela blok):
    - **Prolaz aduta**: prolaz and pad of the dijeljenja in which the trump was called, together 100 (prolaz is worked
      out from the rounded pad so the two never make 100,1); a kontra štiglja is the caller's fall (O31).
    - **Zvanja**: of every dijeljenje, one with at least one zvanje, then one with a 20, 50, 100, 150, 200 shown by
      either side; each with a bar and "svako N. dijeljenje" (100 / the percentage, rounded).
    - **Štiglje**: štiglja and kontra štiglja (taken by the side that didn't call), of every dijeljenje.
    The section Postoci leaves the statistics of a league and a tournament (Svi), and the competition's API no longer
    sends `percents`. Kuća slavnih's row says "Najbolje ekipe svih vremena" (it has no records since DECISIONS 203).
    New: `stats/percents.ts` (globalPercents), GET `/api/stats/postoci` (any signed-in player), `PercentsPage`.
    Tests: `competitionStats.test.ts` (Postoci on seven dijeljenja: every zvanje, prolaz and pad of the called ones only,
    a kontra štiglja apart from a plain one, the rounded pair making 100 where rounding each would give 100,1 (1 fall
    in 16), nothing played; the words; no `percents` on a
    competition, changed for the intended change), db `hallLoad.test.ts` (hands added to the file's finished tournament
    count, the running one's don't; a kontra štiglja and a 50 read back from the database), Playwright `c9-postoci.spec.ts` (from the row; the dijeljenja as Kuća slavnih's counter; prolaz + pad 100;
    six zvanja rows in order with "svako N."; kontra štiglja above 0 and below štiglja; a guest to login) and `c9-postoci.racunalo.spec.ts`
    (menu item under Kuća slavnih, Zvanja left, Prolaz and Štiglje right), `nav-zajednica.spec.ts` (the row under Kuća
    slavnih, none for a guest), `c9-statistika-svi.spec.ts` (no Postoci, changed for the intended change), the crawl
    and the permissions table.

212. **Red bedževa na plavoj kartici ekipe** (the user, 21.12.: "tu sa trofejima dodaj i ove badge-eve i napravi kao
    što je na slici… broj trofeja tu mi ne mora biti… samo stavi strelicu… prvo prioritet imaju trofeji, medalje, pehari,
    a onda kad se oni popune stavi plus x za ove badge-eve. Ali ako nemaš trofeje, onda stavi badge-eve u tu liniju";
    canvas Ekipa · redizajn B1 and B3, where the user took away "9 trofeja" and the count by colour). The card's badges
    are always one row, on the phone and the computer: the badges one over another in a light box and an arrow on the
    right, without a name, a count or the colours; a tap opens Bedževi (as before). The trophies come first (newest
    first), then the team's earned achievements (rarest first, as Bedževi lists them, DECISIONS 195); four are shown and
    the rest is "+N". A team without trophies fills the row with its achievements; with neither there is no row. The
    side-by-side badges with their names (up to four trophies, O92) are gone. The achievements come with their own
    request (`/api/teams/[id]/achievements`, the one Bedževi uses, whose cache it fills), so the trophies show first.
    `badgeLayout` gives way to `cardBadges` (the row) and `medalCounts` (Moja natjecanja's and Bedževi's counts by colour).
    Tests: `teamPage.test.ts` (trophies then achievements, four and +N, achievements alone, nothing; the counts by
    colour; changed for the intended change) and Playwright `c9-ekipa-redizajn.spec.ts` (a team with a trophy and
    achievements, more than four in all, and one with only achievements: the row's badges by role and name in that
    order, +N for the rest, opening Bedževi). Each badge in the row is an image named as on Bedževi.

213. **Rekordi bez najviše bodova zvanja u partiji** (reversed the same day by 214: the user meant the dijeljenje) (the user, 21.12.: "Iz rekordi makni sekciju najviše bodova u
    partiji"; the only record of points in a partija is "Najviše bodova zvanja u partiji"). Rekordi ekipe (on the team,
    on a league or a tournament) and Rekordi natjecanja (the league's and the tournament's Statistika) keep the biggest
    and the thinnest win, the most štiglje in a partija and the most points in a dijeljenje. Zvanja stay in their own
    section (Zvanja, Zvanja po vrsti), as before. The summary of the closed section counts one record fewer. Tests:
    `teamStats.test.ts` (the team's records over all, on a tournament and the summary: no zvanja record, though the
    partije had zvanja) and `competitionStats.test.ts` (the competition's records), both changed for the intended
    change (DECISIONS 213).

214. **Rekordi bez najviše bodova u dijeljenju, zvanja vraćena** (the user, 21.12., after 213 went live: ""Najviše
    bodova zvanja u partiji" ovo želim ono što ne želim je "najviše bodova u dijeljenju""). 213 is undone: the most
    zvanja points in a partija is a record again (on the team, on a league, a tournament, and the competition's). The
    record "Najviše bodova u dijeljenju" goes instead, everywhere 213 named. Rekordi are now the biggest and the
    thinnest win, the most zvanja points and the most štiglje in a partija. Tests: `teamStats.test.ts` (the team's
    records, the summaries: no best hand, though the partije had a štiglja and 200 in one dijeljenje; the zvanja
    record's row: its title, how many zvanja in place of the score, the points) and
    `competitionStats.test.ts` (the competition's records), changed for the intended change (DECISIONS 214).

215. **Najviše zvanja po partiji na ligi** (the user, 21.12.: "kod lige najviše zvanja sekciji, trebamo nekako prikazati
    koliko je to zvanja po partiji za tu ekipu jer nisu sve ekipe odigrale jednak broj partija… uzmi u obzir dugačka
    imena"; four options on canvas Ekipa · redizajn N1–N4, then "idemo s opcijom D", with the comment "manje od pola
    partija lige stavi natpis"; STATISTIKA_PLAN.md O111). On a league's Svi the list is Najviše zvanja po partiji: the
    points of zvanja per partija with hands, on one decimal. A place only for a team with at least half the league's
    partije, which is half of the most partije with hands any team of the league played, rounded up (a team with
    exactly half keeps its place). The others follow under "Manje od pola partija lige · bez mjesta", grey, with a
    dash for the place, in the same order; Cijeli poredak counts them too. Under each name: "24 partije · 3610
    ukupno", and a long name takes two lines instead of an ellipsis. A team that showed no zvanje isn't listed, as
    before. A tournament keeps Najviše zvanja in all (its teams play about as many partije); Kuća slavnih has no
    zvanja list (DECISIONS 203). The API's list gains `unit: "po_partiji"`, `unranked`, `min_partije`, and each line
    `partije` and `total`. Tests: `competitionStats.test.ts` (per partija, the threshold with a team at exactly half (an even most) and
    one under it, the rows' text, a tournament in all; the old league assert changed for the intended change) and
    Playwright `c9-zvanja-po-partiji.spec.ts` (a finished league against the database: the first three, the line under
    the name, Cijeli poredak with the teams under the threshold without a place).

216. **Admin koji igra u ekipi vidi Moja ekipa na statistici natjecanja** (the user, 21.12.: "zašto ne vidim moja ekipa a
    dio sam neke ekipe"). The Moja ekipa · Svi pills on a league's or tournament's statistics (O77) took the viewer's
    teams from the profile photos' lookup, which skips an admin's teams (an admin sees every photo, so it reads
    nothing). An admin who plays in a team therefore never got the pills. The statistics now read the viewer's own
    teams (`TeamPlayer` by player) for everyone. The unused `viewerTeamIds` and `viewerTeammates` of the photos'
    module are gone. Joining a team later changes nothing: a team's statistics are its partije, whoever played them.
    Test: db `teamStatsLoad.test.ts` (an admin in the team gets the team as `my_team_id`), red before the fix.

217. **Brzi drugi dodir dok se ekran još uvlači preskoči prijelaz** (the user, 21.12.: "u pregledu igrača, kada idem na
    ekran natjecanja i onda na statistike na brzo nazad na natjecanja, negdje u tim tranzicijama se smrzne" — the screen
    stays blank until it is scrolled, on the phone; then "Napravi opciju 1"). A navigation used to start its own view
    transition even while the previous one was still animating, so two ran on top of each other; on the user's iPhone
    (Safari) that left the screen blank until a scroll made it paint. Now a navigation while a transition is on screen
    (from its start until it has finished animating) skips that transition and goes through without one of its own: the
    new screen is there at once. A calm tap still slides as before. Not seen in Chromium or headless WebKit (they paint
    it right), so the user checks it on the phone; if it still freezes on calm taps, the next step is no transitions on
    an iPhone at all (option 2). Test: Playwright `c9-brzo-natrag.spec.ts` (Statistika of a finished tournament, Natrag
    while it slides in, with the slide stretched to 3 s: one transition in all, none left on screen, the tournament's
    page there), red before the fix (two transitions).

218. **Plavi brojač i na statistici ekipe na turniru** (the user, 21.12.: "zašto na developmentu nemam plavi box s
    generalnom statistikom za moju ekipu?", then "Dodaj na turnir"; STATISTIKA_PLAN.md O112). Moja ekipa on a
    tournament's statistics (the reduced view) opens with the same blue counter as on a league (DECISIONS 206, 208),
    of the team's partije on that tournament: partije as the big number, then dijeljenja · štiglje · bodovi · zvanja
    shown · hours of play; no line under the big number (the page names the tournament). Its Rezultati no longer
    repeats them: the Partije and Ukupno bodova rows are gone, Pobjede – porazi (with the place) and Gol razlika stay,
    as on a league. `TournamentTeamStats` gains `counter`. This undoes DECISIONS 206's "A tournament's reduced view has
    none". Tests: `teamStats.test.ts` (the counter of the tournament only, not the league's partija) and Playwright
    `c9-statistika-natjecanje.spec.ts` (the counter's partije from the database, five tiles, no Partije or Ukupno bodova
    in Rezultati; its old asserts for no counter replaced for the intended change, DECISIONS 218).

219. **Na iPhoneu i iPadu nema prijelaza između ekrana** (the user, 21.12., 11:38, with a screen recording, after 217 was
    on development since 11:27: "Ponovio se bug na developmentu, išao sam na završena natjecanja na ligu na dnu te do
    statistike i onda gumbom za nazad došao nazad na natjecanja di se sve zaledilo"). Skipping a running transition
    (DECISIONS 217) was not enough: on the iPhone a transition still left the screen blank until it was scrolled, with
    calm taps too. So on an iPhone or iPad pages change at once, without a view transition: `viewTransitionsSupported`
    is false where `isAppleTouch` (Apple's vendor and a touch screen: every iOS browser is Apple's WebKit; a Mac's Safari
    has no touch screen and keeps them). Told by the vendor, not the user agent, because the phone tests set an iPhone's
    user agent on Chromium and keep their transitions (DECISIONS 217's test among them). Everything else (Android, the
    computer) still slides. Tests: unit `appleTouch.test.ts` (iPhone and iPad yes; a Mac's Safari, Chrome, Android,
    Firefox no) and Playwright `c9-brzo-natrag.spec.ts` (with Apple's vendor: Natjecanja → a finished tournament →
    Statistika → Natrag → Natrag, no transition at all), red before the fix (four transitions).

220. **Aplikacija s početnog zaslona iPhonea iscrta svaki novi ekran** (the user, 21.12., after 219: the screens no
    longer slide, yet "i dalje imam problem na iphone-u", only in the app opened from the home screen, "u safariju
    radi", and the whole screen is blank, the tab bar too, until a scroll). So the freeze is WebKit's in the
    home-screen (standalone) app, not the transitions. Not seen in Chromium or headless WebKit, so the fix does what
    the user's scroll did: in the app from an iPhone's or iPad's home screen (`isIosHomeScreenApp`: Apple's vendor, a
    touch screen and navigator.standalone or display-mode standalone), every new screen (its path or its query) is
    painted again two frames after it is there (`nudgeRepaint`: a pixel down and back, the root's opacity for one
    frame; the place on the page stays). Safari, Android and the computer are untouched. 219 stays (no transitions on
    an iPhone). The user checks it on the phone. Tests: unit `appleTouch.test.ts` (the home-screen app yes; Safari on
    the iPhone, Android, a Mac no; the repaint's steps in order) and Playwright `c9-ios-pocetni-zaslon.spec.ts` (with
    Apple's vendor and standalone: a repaint after Natjecanja, the tournament and Natrag, the root without opacity; in
    Safari none), red before the fix (no repaint).

221. **Na iPhoneu ekrani opet klize** (the user, 21.12., after 220: "Sad radi, više se ne smrzava, ali možda da vratimo
    za Safari kako je bilo. I ono za iPhone kako je bilo za one promjene. Da bude lijepi flow."). DECISIONS 219 is
    undone: the route transitions run on an iPhone and iPad again, in Safari and in the home-screen app. The blank
    screen was the home-screen app's (DECISIONS 220), so its repaint stays; while a screen slides in, the repaint waits
    until its transition has finished (two frames after it), so it neither stops the slide nor comes before the screen
    is there. DECISIONS 217 (a tap during a slide skips it) stays. If the home-screen app freezes again with the slides
    back, the next step is 219 for the home-screen app alone. Tests: Playwright `c9-brzo-natrag.spec.ts` (with Apple's
    vendor four screens, four transitions, none left on screen; it replaces 219's "no transition" test for the intended
    change, DECISIONS 221) and `c9-ios-pocetni-zaslon.spec.ts` (the screens slide and every repaint comes once the
    slide has ended: exactly two slides, no repaint while one is on screen), red before (no transitions with Apple's
    vendor), and red with only the wait taken out (four repaints during a slide).

222. **Naslov Top 3 kartice otvara i zatvara cijeli poredak** (the user, 21.12.: "U pregledu statistika top tri želim
    kada se klikne na heder da se isto otvori/zatvori prikaz"). On a league's or tournament's Svi, a Top 3 card's header
    is a button (inside its h3) with a chevron that opens and closes the whole list, as Cijeli poredak does; the two
    share one state, so each shows what the other did. A list of three teams or fewer has nothing more to open: its
    header stays plain text. Kuća slavnih's lists, whose headers open their sections, are unchanged. Test: Playwright
    `c9-statistika-svi.spec.ts` (the header opens every team and closes them, the button under the list follows, and
    the other way round), red before (no button in the header).

223. **Okupljanje lige bez mjesta je ipak sljedeće natjecanje** (the user, 21.12.: "Bitno je samo vrijeme i datum,
    mjesto nije preduvjet za prikazivanje kao sljedeće natjecanje"). A league night still to come is in Natjecanja ·
    Sljedeće (and Tvoje) and on Početna's Sljedeća natjecanja once it has its date and its time, the night's own or the
    league's; its place, the night's or the league's, is no longer needed (answers 22 and 33 wanted both). A row
    without a place just leaves it out ("19:00", "Liga · 19:00"). A night without a time is still in none. Tests: unit
    `natjecanja.test.ts` (`tabOfNight`: a night without its place is `sljedece`) and `homeStatus.test.ts`
    (`nextCompetitions`: a night without its place is a row, one without its time isn't), red before (both in none).

224. **Slobodan prolaz je u Mojim partijama** (the user, 21.12.: "u sekciji moje partije treba dodati i free prolaz
    partije"). The bye's tables, Slobodna runda of a Swiss Kolo or a league night and Slobodan prolaz of a playoff, are
    listed in Moje partije: a league's and a tournament's (`myGames`) and the team page's (`teamHistory`), as the
    table card already draws them. In a group's P-N-I · razlika (`totalsOf`) a bye is a won Kolo with no difference,
    as the standings count it. The team page's tiles (partije · P · I · gol razlika) and % pobjeda on its card
    (`partijeTotals`) leave it out: its 2 : 0 is no partija played, like a Nedolazak table (O20). Tests: unit
    `zavrseno.test.ts` (`myGames`, `tournamentGames`: the bye's table is a pobjeda), `teamPage.test.ts`
    (`partijeTotals` counts none for it), red before; db `teamHistory.test.ts` (the bye's table is listed as Slobodna
    runda, the card's partije unchanged).

225. **Sljedeća natjecanja ostaju na Početnoj i kad nemaju što pokazati** (the user, 21.12.: "ako i nema natjecanja
    treba pisati ime sekcije", then on the canvas "Početna bez natjecanja": bigger, with an icon, a short grey line).
    With nothing to list, the section keeps its title and Sva over a QuietCard with the trophy: "Nema nadolazećih
    natjecanja" · "Ni jednog na koje nisi prijavljen." It shows once the league list and every listed league's nights
    are read (`nextListSettled`), so it doesn't flash before the rows; a league whose nights don't load counts as read
    with none. What the list holds is unchanged (answer 30, the user again 21.12.: "kao dosad"): open tournaments and
    the nights of leagues the player isn't in, not the player's own league's later nights. Status 3 still has no
    section. Tests: unit `homeStatus.test.ts` (`nextListSettled`), Playwright `nav-pocetna.spec.ts` › kad nema
    nijednog sljedećeg natjecanja… (red before: the section wasn't there).
226. **Adut bez redova „Bodovi igre”** (the user, 21.12.: "samo makni Bodovi igre kad zovete i Bodovi igre kad ne
    zovete"). The team's Adut section keeps Zovete, Prođete, Srušite, Bodovi kad zovete and Bodovi kad ne zovete; the
    two game-only rows ("bez zvanja, samo igra") are gone from the page (phone and computer) and from `teamStats`
    (`bodovi_igre_zovete`, `bodovi_igre_ne_zovete` and their sums). Considered and dropped the same day: rows for
    zvanja points with and without calling in their place. Tests: unit `teamStats.test.ts` (Adut has only those five
    figures), Playwright `c9-statistika.spec.ts` (the two Bodovi rows, no Bodovi igre row; red before).
227. **Provjera turnira ne budi bazu kad nitko ne gleda** (the user, 21.12., after the production database on Neon's free
    plan was paused for using its 100 CU-hours: "Napravi izmjenu"). Vercel's counts showed the check of the
    player's table (/api/tournaments/attention, #127) as the most frequent request (24.5 thousand from 1.12.), and on
    the nights of 14. and 16.12. about 20 requests every 5 minutes from 1 to 9 in the morning: the check was the only
    read that went on with the app in the background (every 10 minutes on a day without a tournament, 30 s on one),
    so a forgotten tab kept the database awake all night. Now: on a day without the player's tournament the answer
    says poll_in 0 and the app asks only when it opens or comes back to the front; on the day of the player's
    tournament it keeps 30 s / 5 s, but only while the app is in front (a timer due in the background reads
    nothing, the return reads at once); a failed read retries in a minute, also only in front. The loop follows the
    signed-in player's id, so a fresh copy of the profile no longer starts an extra read. The question's 5 / 10 / 15
    minutes don't change; a tournament's clock (`syncTournament`) still runs on the players' and the organizer's
    reads, so with nobody's app in front it waits until someone opens it. The logic is `pollAsTold` in
    `_lib/ui/polling.ts`. Tests: unit `polling.test.ts` (pollAsTold), db `tournamentAttention.test.ts` (the quiet
    answer is poll_in 0, the three asserts of 600 change on purpose), Playwright `c3-provjera-turnira.spec.ts` (red
    before: poll_in 600, and a check from the background).

228. **A match counts for the rating as it counts for the table** (the user, 22.12.: "Popravi", after "remi nemamo? ili
    pobjeda ili poraz po partiji do 1001"). The rating used to read a match's points alone: more points was a win,
    level a draw (0.5). Now `roundGames` (rating/season.ts) takes the winner the table's wins and the standings use,
    `finishedMatchWinner` (moved from service/admin/hands.ts to bela/scoring.ts): the team over 1001 with more points,
    or for a match closed by Vrijeme partije the team with more points. A match an edit leaves without a winner
    (nobody over 1001, DECISIONS 24, or level) is no game for the rating, as it is no win in the standings; Bela has no
    draws. The ratings page's won/lost per night follows. A hand edit now replays the ratings whenever the round's wins
    change, not only its outcome (a 2:0 that turns into a 1:0 is still a win but one game fewer); this narrows
    DECISIONS 25. (This said that no stored rating changes; on production's data 200 players' would have, by up to 85, since
    old nights hold matches typed as 301:0. 231 keeps the rule to the nights from now on.) Tests: unit `rating.test.ts`
    (a match without a winner is no game, a timed one goes to more points), db `finishedMatchRecount.test.ts` › a 2:0
    that turns into a 1:0… (red before: the ratings weren't replayed).
229. **Blok's visits are counted with Vercel Web Analytics** (the user, 24.12.: "Lets turn on I want to see bela blok
    visits"). Only Bela blok's pages are sent (`_lib/blok/visits.ts`, `beforeSend` in the root layout), a guest's too;
    the ids of a partija, a serija and a shared result and the query are cut off first. Only the production deployment
    loads it (NEXT_PUBLIC_VERCEL_ENV), so development, local runs and the tests don't count. Test: unit `blokVisits.test.ts`.
230. **Blok's scorepad animates a saved hand as the league's board does** (the user, 24.12.: "želim tu animaciju isto i na
    bela bloku"). The totals count up from what the board showed before Upis igre (`useCountUp`), the new hand's row
    slides in, a corrected one flashes, and the winner's number pulses once the count has arrived (850 ms). What changed
    comes from comparing the board with what it showed last (`_lib/blok/boardChange.ts`), so it needs nothing from the
    save, for a guest's phone and the server alike; with nothing new nothing moves. Tests: unit `blokBoardChange.test.ts`,
    Playwright `blok-mi-vi.spec.ts` › nakon upisa i ispravka igre bodovi se odbroje….
231. **Ratings of nights that are over never change** (the user, 24.12.: "We can't change player ratings!!! we can only
    change future ratings"). Every rated round that closed, and every correction, used to calculate all nights since
    October 2025 again. An old night that no longer came out the same moved everyone after it: on production's copy of
    24.12. the live code would have changed 21 players at the next close (team 152 got a third player, who was then rated
    for nights before joining), and 228 would have changed 200.
    - Now `replayRatings` (service/admin/recalc.ts) rates **only the current league night** (until 08:00), as one period,
      from every player's rating as the night began. That start is kept in the new table `RatingNightStart` (one night at a
      time, filled when the night's first rated round closes). The history and the ratings of earlier nights aren't read
      into the calculation nor written.
    - A correction, a deleted Kolo or night, or a new lineup **after 08:00** changes the result and the standings, not the
      ratings; a table closed only after its night is over isn't rated. The admin's texts that promised new ratings say so.
    - A past night on Rejting still shows its opponents, won and lost from the results as they are now, so a corrected old
      result shows there next to the unchanged rating change.
    - Release it when no night is being rated: one already under way would start again with the right ratings but with the RD
      and volatility of its first tables.
    - Nothing in the app rates everything from scratch any more; only the generated e2e world does (e2e/seed/rebuildRatings.ts).
      `npm run ratings:replay` rates tonight again, too.
    - The start is the stored rating, a whole number, so a night can differ by a point from one long calculation.
    - Migration `20261224120000_rating_night_start`: one new empty table. Tests: db `ratingLock.test.ts` (red before),
      unit `rating.test.ts`; `finishedMatchRecount.test.ts` (an earlier night) now expects no rating to move,
      `ratingReplay` and `rosterFreeze` play tonight, and Playwright `c5-upozorenje.spec.ts` expects 228's one game.
