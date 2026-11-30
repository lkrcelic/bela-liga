# Redizajn igračevih ekrana na mobitelu: plan (28.11.2026)

The user announced on 23.11. a big redesign of Bela for the **player on the phone** ("mainly design"); admin screens
are out of scope. On 28.11. they asked for this plan, "following the Belatronika – navigacija asset".

**Design source**: the canvas [Belatronika — navigacija](https://claude.ai/artifact/HNjuMWyphubu4SKtXkzuqH)
(Claude Design, 46 phone frames at 390 × 844 on four pages: Bela blok, Početna, Natjecanja, Zajednica). Frame names
below are the canvas file names without `.dc.html`. Some links inside the frames point at old file names
(`Main`, `PocUzivo`, `NatjecanjaPregled`, `ZajednicaPregled`, `BlokIzrekaDodaj`, `ZajRejting`); they mean the frames
listed here (Početna = `PocS*`, Natjecanja = `N1*`, Zajednica = `ZajE`, Nova izreka = `BlokIzrekaBojaA`, Rejting = the
app's Rejting).

**Same look, new structure.** The canvas uses the palette and fonts the app already has (`_styles/tokens.ts`: paper
`#F5F2EA`, navy `#3C4A67`, green `#386641`, red `#BC4749`, cream `#EDE0BF`; Bricolage Grotesque + Instrument Sans,
loaded in `layout.tsx`). So the redesign is mostly **information architecture**: a bottom tab bar, a new Početna, one
Natjecanja list for leagues and tournaments, a Zajednica hub. **Bela blok** is new: a scorepad for casual games, with its
own tables.

## Decisions of 28.11. (the user's answers)

1. **Blok is the last package.** Navigation, Početna, Natjecanja and Zajednica go first, on today's data; Blok after
   them (schema, API, screens, tests).
2. **Izreka dana: an admin approves first.** A sent saying waits in an admin list (Odobri / Odbij); only approved
   sayings become the saying of the day.
3. **No sponsors on the phone.** The new Početna has no sponsor band, and the band isn't moved anywhere else on the
   phone. Sponsors stay on the desktop Dnevni poredak (Kolo tab) and in admin. This replaces the 16.10. rule
   ("only on the phone Početna"). New DECISIONS entry when package 2 lands. The phone stops writing SponsorDailyStat
   views; the admin's counts keep the history.
4. **The canvas is complete.** Every screen is drawn; where a frame links to a missing file name, the frame of the same
   job is meant (see above). The two places it doesn't draw are covered by existing screens: Natjecanja's **Tvoje** tab
   is the same list as Sljedeće filtered to the player's own sign-ups, and Rejting, Igrači and Ekipe reached from
   Zajednica are today's screens (`/ratings`, `/players`, `/teams`).

## Answers of 28.11. to the plan's first open questions

5. **No animations on Početna.** `PocS3cAnim` and `PocS3cAnimV3` were previews for the user only; the pills switch on
   a tap (or a swipe), with no automatic scrolling.
6. **The Burza card keeps the drawn layout** (`ZajE`), but nothing is counted for now (second answer, below).
7. **Every player can create a team**, but only one they are in. At creation both players are picked (the creator and
   a partner), and a team is made only of players with an account: no named players without one, and no Blok-only
   names. Admin and organizer keep creating any team, as today.
8. **Mi · Vi**: on the server for a logged-in player, on the device for a guest.
9. **Blok results are public**: Podijeli → Poveznica opens a public page of that partija (or of the Ukupno tally).
10. **Until package 5 the Blok tab is a teaser**: it opens the first-time screen (`BlokPrazno`) that says Blok is
    coming, without saving anything.
11. **Karta takes the coordinates from the Google Maps link** of each location.

Second round, the same day:

12. **Zajednica is only a navigation screen; nothing is counted for now.** No "nova javljanja", no counts on the hub,
    no red count on the Zajednica tab.
13. **The blue card keeps its feedback** (`s01` Liga 5b, 8a, 8b): Potvrđujemo dolazak presses and turns into Krećemo
    uskoro, Želimo uskočiti goes white while it sends and the card refreshes. Nothing else on Početna moves by itself.
14. **"Protivnika nema u aplikaciji? Dodaj ga" invites them to the app**: it shares an invite link (WhatsApp etc.);
    the opponents register and create their own team, then they appear in the list.
15. **Phone only.** The computer keeps exactly what it has today; Blok, Zajednica and the new Natjecanja exist only on
    the phone. The one exception is the public Blok result page (answer 9), which opens anywhere a link is opened.

Third round, the same day:

16. **More players on a player's team**: anyone who is in the team adds a player (with an account).
17. **No rating graph on Početna** (note `ps2` mentions one, `PocS2` doesn't draw it).
18. **Izreka dana order**: approved sayings are shown one per day in the order they were approved; when all have been
    shown, they start again from the first. Smart and simple, nothing more.
19. **Old routes stay as they are**: no redirects of `/turniri*` or `/burza` into the new tabs.
20. **Padovi and Rušenja**: a hand where the calling team doesn't pass is 0 : X, with the 0 for the team that called
    (the app's "pad"). It counts as a **Pad** for the team that called and as a **Rušenje** for the other team ("we
    knocked them down"), so one side's Rušenja equal the other's Padovi.
21. **No league sign-ups yet** (the league sign-up flow isn't designed). No Prijavi on a league anywhere; tapping a
    league (in Natjecanja or on Početna) opens the league's standings, for now. The code says so in a comment, so it
    is easy to find when the sign-up flow comes.
22. **Natjecanja · Sljedeće lists every coming league night that has its time and location set**, each as its own
    row; tapping one opens the league standings for now (answer 21).
23. **Blok rights: any player of either team can do anything** in a team serija: continue, score, Restart.
24. **Status 3 starts with the first published kolo.** Until then the day's card (Potvrdite dolazak, Krećemo uskoro)
    stays among the status 2 cards; Poredak i kola appear once there is something to show.
25. **A player creates a team in Blok and in the tournament sign-up** (the sign-up sheet offers Nova ekipa when the
    player has no team for it, or wants a new one). Not on Moj profil or the Ekipe directory for now.

Asked while package 1 was built (28.11., the user: "for all pages to get this flow, action button on the bottom, and for
the header title and back buttons"):

26. **Every player page on the phone gets the sub-page pattern** of the canvas (Nova partija, Mi · Vi, Ekipe 4): one top
    row with a round Back button and the page's title, and the page's main action button pinned at the bottom. Admin
    screens stay as they are.
27. **The top row is Back, title and Home** (Home on the right), so a deep page is one tap from Početna.
28. **The title is short** ("Ekipa", "Turnir", "Igrač"); on a page about one team, player or tournament the big name with
    its photo stays under the top row as today.

Asked as package 2 started (28.11.):

29. **The league's blue card opens Raspored** when tapped (as a tournament's card opens its tournament), now that
    Početna's tiles are gone. Natjecanja's league rows and Zajednica's Rejting stay as they are.
30. **"Sljedeća natjecanja" lists tournaments with open sign-ups and coming league nights** the player isn't in, nearest
    first, up to three. A tournament has Prijavi; a league night has no Prijavi and opens the league's standings (answer
    21).
31. **The league's blue card is drawn as the canvas has it**: Pozovi društvo (Podijeli ligu, Kopiraj poveznicu) and no
    Nađi zamjenu (finding a substitute stays on Raspored and Burza).
32. **The tournament's blue card follows the canvas**: the player's team with Prijavljeni / Lista čekanja, the location
    row and Pozovi društvo (Podijeli turnir, Kopiraj poveznicu); the whole card opens the tournament.
33. **Sljedeća natjecanja lists every coming league night that has its date, time and place set** (the user, 28.11.):
    each such night of a league the player isn't in is a row (not only each league's next night); a night without a
    time or a place isn't shown. Still the three nearest rows on Početna, the rest under Sva.

Asked as package 5 (Bela blok) started (30.11.):

34. **A pair of teams can have many serije.** "Ekipe iz aplikacije" (and Nova serija 0 : 0 on the win screen) always
    starts a new serija at 0 : 0; an older serija of the same pair stays as its own row and is continued from Nastavi
    seriju. Nothing is archived or renamed (the canvas's Restart into an archive named "Ljeto 2026" is not built).
35. **Target and zvanja are set once per serija.** Nastavi seriju goes straight on with the serija's settings; other
    settings mean a new serija. Nova serija on a team's win screen opens the settings again, prefilled, then Tko igra.
36. **Mi · Vi has one serija.** A player (or a guest's phone) has one Mi · Vi serija at a time; starting Mi · Vi from Nova
    partija replaces the old one with a new one at 0 : 0.
37. **No discarding a partija.** An unfinished partija stays until someone finishes it.
38. **The opponents' row only invites** (answer 14): "Pozovi protivnike" shares the Registracija link (Web Share); you
    never make a team you aren't in.
39. **A player adds a teammate on the team's page** (answer 16): the phone's Ekipa page has Dodaj igrača for the
    team's own players.
40. **Izreke are approved on the computer only**: a new Izreke item in the admin's menu; no phone tab or card.
41. **Izreka dana is shown to everyone**; only a logged-in player has the + to send one.
42. **A guest's Mi · Vi moves to the account** at the first Blok visit after logging in (it replaces the account's
    Mi · Vi) and leaves the phone.
43. **Several unfinished partije**: the navy card shows the one with the latest igra; the others show their running
    score under their tally in Serije.
44. **Serije on Blok's home: all of them**, newest played first; Nastavi seriju searches the same list.

Where a frame drifts from an existing league pattern, the league pattern wins and the deviation goes into DECISIONS.md
(the 26.10. rule, `design-league-patterns`).

## Guard rails while it is built

- **The fixer leaves these screens alone** (bfe5892 on development): layout, spacing, colour and copy issues on the
  screens below get the label `redizajn` and are fixed inside this redesign; bugs in data or behaviour are still fixed,
  in logic rather than markup. Labelled so far: #106, #35, #33.
- **Issues folded in** (fix them while the screen is rebuilt, close with `fixes #N`): #106 (league name cut on Dnevni
  poredak), #35 (copy assumes a male player), #33 (Prijavi se / Odjava mean two things), #37 and #20 (Rejting names cut)
  when the Rejting rows are touched, #73 (Pomakni i zumiraj error note) if the photo editor is reached from the new
  profile entry. #75 (Večeras still offers Nađi zamjenu after the last kolo) is behaviour: fix it in logic before
  package 2, or in package 2 with its test.
- **Playwright** (42 specs) selects by role and accessible name. Every package keeps the names it can and updates the
  specs it breaks in the same commit. Specs that start on Početna: `liga/c1-stol`, `liga/c5-vraca-u-igru`,
  `turniri/c3-kolo2`, `turniri/c7-svoj-turnir`, `prijava/c6-prijava`, `prijava/c6-registracija`, `burza/c8-*`, and
  the helpers `e2e/helpers/a.ts`, `c1.ts`, `c5.ts`, `c8.ts`. The seed scenario `sponsors.ts` loses its phone check
  (decision 3).
- **Phone portrait only** (CLAUDE.md). The computer keeps today's desktop shell (`_ui/sp/DesktopShell.tsx`); the
  tab bar is phone-only.
- **Admin on the phone** keeps `AdminTabBar`; "Prikaz igrača" shows the new player tabs with the Admin button in the
  header, as today.
- Each package lands on `development` on its own, with CHANGELOG bullets (players / changed) and its tests; deploys
  stay the user's call.

## Package 1: the shell (bottom tab bar and header)

Frames: the `nav aria-label="Glavna"` of every top-level frame; header of `BlokDvoboji`, `PocS1a`, `ZajE`, `N1*`.

- **Tab bar**: Početna · Natjecanja · Blok · Zajednica, icons as drawn, the active tab with a cream pill
  (`aria-current="page"`), at least 52 px high, fixed at the bottom with the safe-area inset. No count on Zajednica
  for now (answer 12; the frames' red "3" is left out). Shown only on the four
  top-level screens; sub-screens (Nova partija, Povijest, Karta, a tournament, a scorepad) have a Natrag button and no
  tab bar, as drawn.
- **Header**: screen title left (Belatronika on Početna, else the tab's name), right the rating chip (bar icon +
  rating, opens Rejting) and Moj profil (photo or initials). A guest gets the Prijava button instead of both, the
  one the guest's Početna has today (`GuestHome.tsx`: navy pill, 40 px, login icon, Prijava → `/login`); frame
  `PocS1aGost` (added 28.11. at the user's comment), note `ps0`.
- **Routes**: Početna `/`, Natjecanja `/natjecanja` (new), Blok `/blok` (new; until package 5 a teaser: the
  `BlokPrazno` layout saying Blok is coming, its two choices inactive, nothing saved — answer 10), Zajednica
  `/zajednica` (new). The old entry points (Turniri · Liga switch, the 2×2 tiles of `PhoneHome`) go. On the
  computer these routes don't exist in its menu and the desktop stays as it is (answer 15): a computer opening
  `/natjecanja`, `/zajednica` or `/blok` goes to the desktop's matching page (Turniri, Burza, Početna).
- **Reuse**: `AdminTabBar` (structure, sizes), `Screen`, `IconCircleButton`, `InitialsAvatar`, the photo of
  `useAuthStore`, `useMyRating`. View transitions (`_lib/viewTransitions`) between tabs.
- **Tests**: a Playwright spec for the tab bar (four tabs, current tab, guest header, the computer unchanged);
  update the home helpers.

## Package 1b: Back, title and Home on top, the main action at the bottom (answers 26–28)

Every player page on the phone below the four tabs: Burza and its forms, Moji oglasi, a tournament's pages, standings,
Dnevni poredak and a table, Raspored, Rejting and a player's rating, a team and a player, Moj profil, Tko igra, the match
and Kraj kola. The four tabs keep their header (package 1). Admin screens and the computer don't change, and neither do
Prijava and Registracija (the user, 28.11.: entry pages, not under the tabs) or the scorepad's hand steps.

- **One top row** (`_ui/sp`, replacing what `StackTopBar` / `TopBar` draw on the phone): a 44 px round Back button
  (white, as `BlokEkipePostavke`), the short title next to it (Bricolage, 24 px), and Home on the right. Back follows
  the page stack (`useNavStack`); a page opened from outside (a shared link) has no page to go back to, so Back goes to
  its parent page or Početna. The eyebrow and the big Display title of today's pages go; a hero (a team's or player's
  photo and name, a tournament's card) stays under the row.
- **One bottom action bar**: the page's main action (Spremi, Objavi, Prijavi se, Započni igru, Dalje…) pinned at the
  bottom above the safe area, full width, 58 px, navy (as the canvas's Dalje / Kreni), with a short note above it when
  the canvas has one. The page's content scrolls above it, and a spacer keeps its end clear. A page with two actions
  puts the main one in the bar and the other as a quiet button or link above it; a page with none has no bar.
- **Keep the accessible names** of Back, Home and every action, or update the Playwright specs that use them in the
  same commit.
- **Tests**: Playwright `navigacija/nav-tabovi` sweeps every page under the tabs for its top row (Natrag, title, Početna,
  no bar), checks where Natrag goes (the tab, the parent, Početna) and that Burza's Objavi is at the bottom; the match
  board's Natrag in `c1-stol` and `c2-dva-telefona`; the specs of each flow keep passing. Where Back goes is
  `useNavStack`'s, unchanged and covered by `navStack.test.ts`.

## Package 2: Početna

Frames: `PocS1a`, `PocS2`, `PocS2b`, `s01-kartice-sve-A` (every state of the blue card, league and tournament),
`PocS3bF`, `PocS3bKoloA2`, `PocS3cU`, `PocS3cK7`, `PocS3cAnim`, `PocS3cAnimV3`, `OdlModalA`, `OdlModalB`.

Three statuses, picked from the player's schedule:

1. **No sign-ups, or no account** (`PocS1a`): the Bela blok card (Otvori Blok), "Natjecanja" with one line (a link to Natjecanja, DECISIONS 122), then up
   to three competitions with open sign-ups (a tournament's Prijavi; a guest goes to Prijava / Registracija), Sva →
   Natjecanja. A league here has no Prijavi and opens its standings (answer 21; the frame's "Liga Ponedjeljak ·
   nova sezona · Prijavi" waits for the league sign-up flow).
2. **Signed up** (`PocS2` several, `PocS2b` one): one blue card per competition, nearest first, swiped sideways with
   the next card's edge showing and dots under it (one card: full width, no dots). Card = Sljedeća večer / Sljedeći
   turnir with date, team, Lokacija (time · place, Okupljanje od, Otvori u kartama), Pozovi društvo (share, copy link).
   Under the cards: the 30-day rating graph (note `ps2`), then up to three next competitions.
3. **Competition in progress** (`PocS3*`), from the first published kolo (answer 24): the blue box on top (the card states of `s01`: Potvrđujemo dolazak,
   Krećemo uskoro, Započni igru, Nastavi igru, Sljedeći stol, Ovo kolo pauzirate, Uskačete sljedeće kolo, Na listi
   čekanja, Isključeni, Javi se adminu, Otišli ste…), and under it **Poredak i kola** in place: pills
   Ukupni poredak · Dnevni poredak · Kolo 1…n for a league (`PocS3cU`, `PocS3cK7`), Poredak · Kolo 1…n for a tournament
   (`PocS3bF`, `PocS3bKoloA2`). Top three with trophies; "Vaše mjesto" floats as a card above the list. A Kolo pill
   shows a card per table (team photo, score, UŽIVO / Gotovo, "Vaš stol" first). Odlazimo / Odlazimo nakon ovog kola
   open the confirmations `OdlModalA` / `OdlModalB`.

- **The blue card is one component for league and tournament** (`s01`: only the name and the title differ). Most
  states exist today in `_ui/home/TonightCards.tsx`, `StartCard.tsx`, `LeagueArrival.tsx`, `_lib/homeCard.ts`,
  `_lib/leagueArrival.ts` and the tournament's `_ui/tournaments/DayParts.tsx` / `PlayerFrame.tsx`; they are merged, not
  rewritten. New in `s01`: Liga 5b (Potvrđujemo dolazak → Krećemo uskoro animation), Liga 8a/8b (Želimo uskočiti
  pressed → refreshed), Turnir 9c (Krećemo uskoro as the standard before the first kolo), Turnir 11/12 (lista čekanja and
  isključeni in the Sljedeći stol shape).
- **Standings in place** reuse the daily standings and Skica parts (`league/[leagueId]/daily-standings/ui/RoundTables.tsx`,
  the standings rows with avatars, the tournament's Poredak) and the polling rules of #85 (`useEvery`, 20 s / 30 s).
- **No animations** (answer 5): `PocS3cAnim` and `PocS3cAnimV3` are previews, not screens to build. The pills switch
  on a tap or a swipe. Note `ps6` (three tiles under the league's blue box) is replaced by the 3c pills.
- **Goes**: the Turniri · Liga switch (`readHomeTab` / `saveHomeTab`), the 2×2 tiles, the Burza card (moves to
  Zajednica), `HomeSponsors` on the phone (decision 3). `GuestHome` becomes status 1.
- **Tests**: unit tests for the status pick and the card state (extend `homeCard` tests); Playwright for statuses 1–3
  with the seed's tonight scenario, the pills, both Odlazimo confirmations; update the specs listed above.

## Package 3: Natjecanja

Frames: `N1IkoneC3` (Sljedeće, the state icons), `N1Uzivo`, `N1Zavrseno`.

- One list of **leagues and tournaments together**, tabs Tvoje · Sljedeće · Uživo · Završeno, grouped by month, one row
  per tournament or league night (every coming night with its time and location set, answer 22): date tile, name,
  time · teams/places · location, and a state icon with a word, all outlined with a white middle: Igraš (blue),
  Prijavi (green, tournaments only: no league sign-ups yet, answer 21), Čekanje (ochre, full with a waiting list), the
  date sign-ups open (grey). Uživo: Stol 7 when you play, Prati for others. Završeno: your place (Vaše mjesto 3.; for a league
  night "Vaše mjesto večeras"), Rezultati, Otkazano.
- **Tvoje** = Sljedeće filtered to the player's sign-ups (decision 4). Competitions in progress are only in Uživo
  (note `nt6`).
- **Reuse**: `_ui/tournaments/ListPages.tsx` and `TournamentsOverview.tsx` (`/turniri/uzivo|nadolazeci|zavrseni`),
  `useTournaments`, `useMySchedule`, `useLeagues`; a tournament row opens the tournament's page, a league row opens
  the league's standings for now (answer 21, with a "temporary" comment in the code). The old `/turniri*` list routes
  stay as they are (answer 19).
- **Data**: a league night as a list row needs the night's date, place and the team's place that night; Završeno needs
  "your place tonight" per night. Check whether `useMySchedule` and the standings API give these, else one read endpoint
  for the list (no new tables).
- **Tests**: unit test for the merge, sort and grouping (and the icon state); Playwright for the four tabs on the seed.

## Package 4: Zajednica

Frames: `ZajE` (the hub), `ZajKarta` (map).

- **Hub, a navigation screen** (answer 12): Burza igrača as the main card in the drawn layout, with Otvori Burzu and
  Objavi oglas but no counts (no available players, no teams asking, no "nova javljanja"), then tiles Igrači, Ekipe,
  Rejting, Karta ("Gdje se igraju lige i turniri"), each without its count. Rejting's tile may keep the player's own
  rating, which the header shows anyway.
- **Burza** pages (`/burza/*`) stay; they become sub-screens of Zajednica.
- **Karta** (new): a map of the locations with a filter Sve · Lige · Turniri, a search, and a location card (name,
  address, its next competitions with the same state icons as Natjecanja, Otvori u Kartama). `Location` has no
  coordinates (name, address, Google Maps `url`), so this needs `lat`/`lng` (additive migration) read from the Maps
  link (answer 11): a full link carries them (`@lat,lng` or `!3d…!4d…`); a short share link (`maps.app.goo.gl`) is
  followed to its full address on the server when the admin saves the location, and a one-off script fills the
  locations saved before. A location whose link gives no coordinates isn't on the map, and its admin screen says so.
  Map library: Leaflet + OpenStreetMap tiles (no key, no cost). The admin's `/lokacije` stays the admin's.
- **Tests**: Playwright for the hub's links and the Karta filter; unit test for reading coordinates from a
  Maps link if that's how they're filled; db test for the migration.

## Package 5: Bela blok

Frames: `BlokPrazno`, `BlokDvoboji`, `BlokA2Izreka`, `BlokPovijest`, `BlokNova`, `BlokMiVi`, `BlokEkipe0`,
`BlokEkipe`, `BlokEkipe2`, `BlokEkipe3`, `BlokEkipePostavke`, `BlokEkipePostavkeBez`, `BlokZvanjaBijelaCrna`, `BlokBez1`,
`BlokPoziv`, `BlokSpMiVi`, `BlokSpMiViKraj`, `BlokSpEkipe`, `BlokSpEkipeKraj`, `BlokKraj`, `BlokKrajCrveni`,
`BlokKrajUkupno`, `BlokUpisIgre`, `BlokDijeli`, `BlokDijeliUkupno`, `BlokIzrekaBojaA`, `BlokIzrekaPoslano`,
`BlokIzrekaPotpis`.

**Words** (note `rijeci`): Partija = to 1001 (or 701, 501). Igra = one hand. **Serija** = all partije of the same two
sides until Restart (Mi · Vi, Dalmatinci · Zagorci, Ivan i Marko · Tata i Ante). Each partija adds a win to one side
(7 : 5). Restart deletes nothing: the old tally goes to the archive (it can get a name, e.g. Ljeto 2026) and counting
starts at 0 : 0. Partije iz Bloka ne ulaze u rejting (one small line per screen).

Screens:
- **Blok home**: first time (`BlokPrazno`): two big choices, Mi · Vi and S ekipama iz aplikacije. Later
  (`BlokDvoboji`): an unfinished partija as the navy card (score, igra count, Nastavi) on top, Nova partija, the
  Serije list (sides, date · target · zvanja, the tally, the running score). No unfinished partija (`BlokA2Izreka`):
  Izreka dana in place of the navy card.
- **Nova partija** (`BlokNova`): a screen, not a sheet. Nastavi seriju on top (search by team name), below the two
  kinds.
- **Mi · Vi** (`BlokMiVi`): sides always Mi and Vi, Igra se do 501 · 701 · 1001, Sa zvanjima · Samo Bela, the Zvanja po
  jačini sheet. Always a new serija from 0 : 0. Nothing goes to Povijest or statistics.
- **Ekipe iz aplikacije**, one page step by step (`BlokEkipe0`–`3`, `BlokEkipePostavke*`): your team (several: pick
  with search; one: starts at the opponent; none: Kreiraj ekipu or play Mi · Vi), the opponent (search, "3 : 4 u Bloku"
  for past series, Protivnika nema u aplikaciji? Dodaj ga), then target and zvanja (default 1001, Sa zvanjima; Bela
  vrijedi sheet for Samo Bela), then **Tko igra ovu partiju?** (`BlokPoziv`): the league's Tko igra ovu rundu? with two
  players per team, suggested from the serija's last partija, Promijeni for the others, Neka bolji pobijedi, Započni
  igru.
- **Scorepad** (`BlokSpMiVi`, `BlokSpEkipe`): the league's scorepad (boards, hand list, Upiši igru). Mi · Vi has
  Restart top right instead of the clock (clears the partija, no question). Ekipe show the serija's tally (3 : 4) and the
  player's board in cream with an outline. **Upis igre** (`BlokUpisIgre`) is one screen, no steps: team buttons choose
  whose igra it is, Tko je zvao, Zvanja 20 · 50 · 100 · 150 · 200 with counts and Obriši zvanja, Igra keypad with
  Štiglja, Nazad · Spremi.
- **End of partija** (`BlokSpEkipeKraj`, `BlokKraj*`, `BlokSpMiViKraj`): Kraj partije with Završi partiju in the
  winner's colour (like Završi meč), then the win screen (gold cup, Pobjeda, Dalmatinci!), Ova partija · Ukupno (the
  tally and points, grey on a draw), the stats Zvanja · Padovi · Rušenja · Zvao adut · Štiglje, Nova partija (same
  serija) · Nova serija 0 : 0 · Podijeli · Gotovo.
- **Podijeli** (`BlokDijeli`, `BlokDijeliUkupno`): an image for WhatsApp or an Instagram story with the app's name
  (Svijetla · Plava · Krem), Spremi sliku · Pošalji (Web Share API with the image file) · Poveznica. Results are
  public (answer 9): Poveznica copies the link of a public page of that partija or of the Ukupno tally, under an
  unguessable id, readable without an account; Mi · Vi of a guest has no server copy, so its Poveznica is hidden.
- **Povijest** (`BlokPovijest`): only team partije; search by opponent, chips for your teams, by month, each with its
  score, settings and the tally after it; Nova serija is a divider.
- **Izreka dana** (`BlokA2Izreka`, `BlokIzrekaBojaA`, `BlokIzrekaPoslano`, `BlokIzrekaPotpis`): logged-in players only,
  one per day, no scrolling. Plus opens Nova izreka (up to 120 characters, card suit Herc · Karo · Pik · Tref,
  Prikaži moj username on by default, preview, "Neprimjerene izreke neće se pojaviti na Bloku"), Pošalji → Hvala; an
  approved saying later becomes the saying of the day with `@username` if kept (decision 2).

Data (all additive; names to settle in the package):
- `BlokSeries`: kind (MI_VI | TEAMS), owner player (Mi · Vi) or the two teams, target, zvanja mode, created, archived
  at and archive name (Restart).
- `BlokGame` (partija): serija, the four players (teams), winner side, final points, finished at.
- `BlokHand` (igra): partija, order, side that called, points and zvanja per side, štiglja, pad — the same columns and
  rules as `BelaResult`, so `ongoing-match/ui/handFlow.ts` and the scoring helpers are shared, not copied.
- `Saying`: text (≤120), suit, author, show username, status (PENDING | APPROVED | REJECTED), approved at. The saying
  of the day is picked, not stored: approved sayings in approval order, day number modulo their count (answer 18).
- Mi · Vi: on the server for a logged-in player, on the device (localStorage) for a guest (answer 8).
- The stats of the win screen: Zvanja (sum), Padovi (hands this side called and didn't pass: 0 for them), Rušenja
  (hands the other side called and didn't pass: this side knocked them down), Zvao adut, Štiglje (answer 20). None
  exist in the app today; they are counted from the hands with the scorepad's own pad rule (`_lib/bela/scoring.ts`).
- Rights in a team serija: any player of either team continues it, enters hands and presses Restart (answer 23).
  Two phones on the same partija: the hand list reloads like the league's table pad; how the league handles two
  phones on one match is checked at package 5 and reused.

**Teams created by players** (answer 7), needed by Blok's Kreiraj ekipu (`BlokEkipe`, `BlokEkipe0`) and by the
tournament sign-up sheet (`_ui/tournaments/SignUpSheet.tsx`, answer 25): any logged-in player creates a team they are in, picking the partner (a player with an account) at
creation; `api/teams` POST and `_lib/service/team/create.ts` today allow only admin and organizer. Blok's "Protivnika
nema u aplikaciji? Dodaj ga" (`BlokEkipe2`) shares an invite link instead (answer 14): Web Share with a link to
Registracija and a short text; the opponents register and create their own team. Anyone in a team adds a further
player with an account (answer 16).

Reuse: `ongoing-match/ui/BoardParts.tsx` (`ScorePanel`, `HandList`), `HandEntryPanel.tsx` (keypad, Štiglja), 
`RoundResultCards.tsx` (win screen, stats), the round lineup page (`round/lineup/[roundId]`) for Tko igra ovu partiju?,
`_lib/service/team/create.ts` for Kreiraj ekipu (with the player rule above).

Tests: unit tests for the serija tally, Restart/archive, hand scoring through the shared helpers, the saying-of-the-day
pick; db tests for the new tables (cascade, archive); Playwright for Mi · Vi start → 1001 → Restart, Ekipe through
Tko igra → Završi partiju → Povijest, Izreka send → admin approve → shown.

Admin pieces Blok needs (admin is otherwise out of scope, so these follow the admin's existing patterns, no new
design): the Izreka list (Odobri / Odbij), and nothing else.

## Open questions

None open on 28.11. New ones are asked as each package starts.

## Order and size

| # | Package | Size | DB |
|---|---|---|---|
| 1 | Shell: tab bar, header, routes (done 28.11., 8a6a8ce) | small | none |
| 1b | Back, title and Home on top, the main action at the bottom, on every player page (every page but Prijava, Registracija and the hand steps on 28.11., DECISIONS 108) | medium | none |
| 2 | Početna (statuses 1–3, blue card, standings in place, Odlazimo); 2a (statuses and cards) and 2b (the standings and Kola under status 3's box) on 28.11., DECISIONS 109–110 | high | none |
| 3 | Natjecanja (one list, four tabs); built the night of 28./29.11., DECISIONS 112 | medium | none |
| 4 | Zajednica (hub, Karta); built the night of 28./29.11., DECISIONS 113 | medium | `Location.lat/lng` (additive) |
| 5 | Bela blok (+ Izreka dana and its admin list); built 30.11., on development (DECISIONS 120) | high | five new tables (additive) |

1 → 2 → 3 → 4 → 5. 2 and 3 share the state icons and the blue card, so 3 starts after 2's card component exists.
