# Tokovi i testovi

Svaki tok iz perspektive igrača, organizatora i admina, i test koji ga pokriva (ili "nema"). Sekcije su u
[`sekcije/`](sekcije/README.md), plan u [`../E2E_SUITE_PLAN.md`](../E2E_SUITE_PLAN.md). Voditelj upisuje retke iz
izvještaja sekcija; sesija koja doda tok ili test dopiše svoj redak u istom commitu.

Test je naveden datotekom (u `tests/`) i početkom imena testa. "(bug)" znači da je test označen `test.fail()` s
komentarom `// BUG:`: test opisuje kako bi trebalo biti, a prolazi dok greška postoji.

## Baza i sve stranice

| Tok | Uloga | Test |
| --- | --- | --- |
| Prijava kroz API i Početna | igrač | `smoke/baza.spec.ts` › igrač prijavljen preko API-ja dolazi na Početnu |
| Gost dobije obrazac za prijavu; baza odgovara manifestu | gost | `smoke/baza.spec.ts` › gost dobiva obrazac za prijavu; › baza sadrži svijet iz manifesta |
| Svaka stranica kao gost: javne se otvore, ostale vode na Prijavu s ?next= | gost | `smoke/a-stranice.spec.ts`, `a-stranice.racunalo.spec.ts` › gost · <stranica> … |
| Svaka stranica kao igrač: svoje stranice, svoja igra, Početna ili odbijanje za tuđe i adminove | igrač | `smoke/a-stranice*.spec.ts` › igrač · <stranica> … |
| Svaka stranica kao organizator: svoj turnir, Ekipe i Igrači, "Ovo nije tvoj turnir." na tuđem, "Ne igraš u ovoj rundi." na tuđem semaforu (#88), ništa od lige | organizator | `smoke/a-stranice*.spec.ts` › organizator · <stranica> … |
| Tuđi semafor po adresi: Upiši igru se ne vidi ni dok aplikacija pita (#88) | organizator | `dozvole/b-tudji-semafor.spec.ts` › igrač koji ne igra za stolom nikad ne vidi korake Upiši igru otvorene adresom, ni… |
| Ukupni poredak lige je javan: gost čita stranicu (i /league/current) s redovima ekipa, API gostu bez slika ekipa (DECISIONS 119.7) | gost, igrač | `dozvole/b-poredak-javan.spec.ts` › gost čita Ukupni poredak lige s redovima ekipa, i preko /league/current; gost u Ukupnom poretku ne dobiva slike ekipa, prijavljeni igrač dobiva one koje smije vidjeti |
| Svaka stranica kao admin: adminovi ekrani na mobitelu i računalu, stol vodi na Tko igra | admin | `smoke/a-stranice*.spec.ts` › admin · <stranica> … |
| Zdravlje stranice: 5xx, konzola, vodoravni scroll, undefined/NaN, ekran greške, dio koji se nije učitao | sve | `helpers/health.ts` (svaki `healthy(page)`) |
| Vrijeme do stranice, 10 najsporijih (samo podatak) | sve | `smoke/a-stranice*.spec.ts` › afterAll (`results/a-slowest-<projekt>.txt`) |

## Navigacija (redizajn, REDESIGN_PLAN.md)

| Tok | Uloga | Test |
| --- | --- | --- |
| Donja traka Početna · Natjecanja · Blok · Zajednica, otvorena kartica označena, zaglavlje kartica; Blok najava, Zajednica vodi na Burzu i Rejting; stranica ispod kartice: gornji red, Natrag na karticu, Objavi na dnu Burze | igrač | `navigacija/nav-tabovi.spec.ts` › igrač prolazi kroz četiri kartice, a svaka otvara svoj… |
| Stranica otvorena poveznicom: Natrag, naslov i Početna; Natrag na nadređenu stranicu ili Početnu, Početna kući | igrač | `navigacija/nav-tabovi.spec.ts` › stranica otvorena poveznicom ima Natrag, svoj naslov i Početnu; kad nema kamo natrag, Natrag… |
| Svaka stranica ispod kartica ima gornji red Natrag · naslov · Početna i nema donje trake | igrač | `navigacija/nav-tabovi.spec.ts` › svaka stranica ispod kartica ima Natrag, svoj naslov i Početnu u jednom redu… |
| Početna stanje 1 (gost): Bela blok, kartica Natjecanja (vodi na Natjecanja), Sljedeća natjecanja (turnir s Prijavi otvara turnir, liga bez Prijavi otvara poredak) i Sva | gost | `navigacija/nav-pocetna.spec.ts` › gostova Početna je stanje 1: Bela blok, Natjecanja… |
| Početna bez ijednog sljedećeg natjecanja: Sljedeća natjecanja ostaje s naslovom i Sva, ispod kartica s peharom „Nema nadolazećih natjecanja" (ni jednog na koje nisi prijavljen) | gost | `navigacija/nav-pocetna.spec.ts` › kad nema nijednog sljedećeg natjecanja… |
| Početna stanje 2: kartica večeri na dan s Potvrdom dolaska za sat testa (čeka, Tu smo ili Niste potvrdili), bez Pozovi ekipu i bez datuma | igrač | `navigacija/nav-pocetna.spec.ts` › igrač prijavljen za večerašnju večer lige ima prije njenog prvog… |
| Početna stanje 2: ekipa koja je potvrdila dolazak lige vidi Krećemo uskoro s Odlazimo ispod (pita prije) | igrač | `navigacija/nav-pocetna.spec.ts` › ekipa koja je potvrdila dolazak večeras prije prvog kola… |
| Potvrda dolaska lige na Početnoj: Tu smo ostaje stisnut pa Krećemo uskoro, Odlazimo prije početka vraća potvrdu, nakon početka Tu smo · Želimo uskočiti | igrač | `navigacija/nav-pocetna-liga.spec.ts` › Potvrda dolaska lige na Početnoj: Tu smo → Krećemo uskoro… |
| Početna stanje 2: kartica turnira prije dana (datum, bez reda formata, ekipa s Prijavljeni, mjesto s Okupljanje od i Otvori u kartama, bez Potvrde dolaska), Pozovi ekipu kopira poveznicu i ostaje na Početnoj, kartica otvara turnir, a ime ekipe otvara stranicu ekipe | igrač | `navigacija/nav-pocetna-turnir.spec.ts` › turnir koji dolazi: datum, ekipa s Prijavljeni… |
| Početna stanje 2: turnir na listi čekanja (Lista čekanja, lokacija) | igrač | `navigacija/nav-pocetna-turnir.spec.ts` › turnir na listi čekanja: kartica kaže Lista čekanja… |
| Početna stanje 2 na dan turnira: Turnir danas bez datuma, Potvrda dolaska od okupljanja s gumbom koji čeka, bez Pozovi ekipu | igrač | `navigacija/nav-pocetna-turnir.spec.ts` › na dan turnira kartica je Turnir danas… |
| Tu smo na turniru: gumb stisnut pa Krećemo uskoro, Odlazimo prije početka vraća potvrdu | igrač | `navigacija/nav-pocetna-turnir.spec.ts` › Tu smo u prozoru potvrde: gumb se stisne… |
| Nakon početka turnira bez potvrde: Niste potvrdili dolazak, Tu smo · Želimo uskočiti vraća ekipu i karticu pretvara u Krećemo uskoro | igrač | `navigacija/nav-pocetna-turnir.spec.ts` › nakon početka bez potvrde: Niste potvrdili dolazak… |
| Kraj turnira na Početnoj: ekipa je odigrala stol zadnjeg kola dok drugi još igraju; Pobjede, Neriješeno, Porazi i Razlika ekipe, promjena rejtinga igrača, Odigrano jedino kolo, Poredak turnira otvara poredak; bez Odlazimo | igrač | `navigacija/nav-pocetna-turnir.spec.ts` › kad ekipa odigra stol zadnjeg kola: Kraj turnira… |
| Dugo ime lokacije na kartici turnira (opcija B dugih imena): jedan redak, malo manja slova pa …, redak lokacije ostaje 64 px | igrač | `navigacija/nav-pocetna-turnir.spec.ts` › dugo ime lokacije na kartici turnira… |
| Ime na karticama Početne (opcija C dugih imena): mjesto za dva retka (57 px), kratko ime u sredini, predugo malo manjim slovima u dva retka pa …, naglasci velikih slova neodrezani, kartice jednako visoke | igrač | `navigacija/nav-pocetna-turnir.spec.ts` › ime na karticama… |
| Ime lige na kartici Sljedeća večer (opcija C): ime u jednom retku u sredini mjesta za dva retka, kartica lige visoka kao kartica turnira s imenom u dva retka | igrač | `navigacija/nav-pocetna-liga.spec.ts` › ime lige na kartici Sljedeća večer… |
| Početna stanje 3 za turnir: između kola Kolo n uskoro (STOL ?, Protivnik nakon ždrijeba) i Odlazimo, bez Poredak i rezultati; svakih 30 s stol novog kola (#85) s Kolo 2/2 i Odlazimo nakon ovog kola; Poredak i kola otvoreni na Kolu 2 s našim stolom prvim (označen, bez pila Vaš stol), Poredak s Vašim mjestom; na niskom ekranu Početna ostaje na vrhu (pilovi se pomiču samo vodoravno), Započni igru na našem stolu vodi na Tko igra | igrač | `turniri/c3-kolo2.spec.ts` › Početna ponovno čita igračev stol svakih 30 s dok se njegov… |
| Odlazimo na Početnoj između kola turnira: pita prije, ekipa postaje Neaktivna, gumb nestaje, sljedeće kolo je ne smješta | igrač | `turniri/c3-kolo2.spec.ts` › Odlazimo na Početnoj između kola turnira pita prije, ekipa postaje Neaktivna,… |
| Natjecanja · Sljedeće: turniri (Prijavi, Čekanje, Zatvoreno ili Igraš) i svaka sljedeća večer lige s vremenom i mjestom po mjesecima; Tvoje samo igračeva; red otvara turnir | igrač | `navigacija/nav-natjecanja.spec.ts` › Natjecanja: Sljedeće ima turnire i svaku sljedeću večer lige… |
| Natjecanja · Uživo: liga igrača sa Stol N, turnir s Prati, crvena točka na kartici; liga otvara večerašnji Dnevni poredak | igrač | `navigacija/nav-natjecanja.spec.ts` › Natjecanja · Uživo: večeras liga igrača sa Stol N… |
| Natjecanja · Završeno: Rezultati, Otkazano, večer lige s brojem okupljanja i svojim pregledom (DECISIONS 176); Natrag s turnira vraća na Završeno | igrač | `navigacija/nav-natjecanja.spec.ts` › Natjecanja · Završeno: najnovije prvo… |
| Natjecanja · Završeno: mjesto ekipe na večeri lige koju je igrala (iz Dnevnog poretka), Rezultati na večeri koju nije | igrač | `navigacija/nav-natjecanja.spec.ts` › Natjecanja · Završeno: večer lige koju je ekipa igrala… |
| Dnevni poredak lige: prva kartica je uvijek Ukupni poredak (i igraču koji nije u ligi, otvorenom iz Natjecanja · Završeno kroz pregled večeri i Okupljanja), ostaje u adresi | igrač bez ekipe | `navigacija/nav-dnevni-ukupni.spec.ts` › igrač koji nije u ligi otvori prošlu večer lige iz Natjecanja… |
| Dnevni poredak lige · Ukupni poredak: strelice datuma ostaju na kartici i pokazuju ukupni poredak nakon te večeri (prethodna večer, pa opet sadašnji) | igrač bez ekipe | `navigacija/nav-dnevni-ukupni.spec.ts` › strelice datuma na kartici Ukupni poredak ostaju na njoj… |
| Dnevni poredak lige · Ukupni poredak: zadnja večer lige koja je završila ima promjenu mjesta (+/−), sadašnji Ukupni poredak te lige nema | igrač bez ekipe | `navigacija/nav-dnevni-ukupni.spec.ts` › zadnja večer lige koja je završila… |
| Natjecanja · Uživo: kolo lige objavljeno dok je kartica otvorena dođe na čitanju od 30 s | igrač | `navigacija/nav-natjecanja-uzivo.spec.ts` › Natjecanja · Uživo: kolo lige objavljeno dok je kartica otvorena… |
| Natjecanja · Uživo: večer lige koja odigra svoj Broj kola prelazi u Završeno s mjestom ekipe, bez čekanja 08:00 | igrač | `navigacija/nav-natjecanja-uzivo.spec.ts` › Natjecanja · Uživo: večer lige koja odigra svoj Broj kola… |
| Natjecanja · Završeno: konačno mjesto ekipe na turniru koji je odigrala | igrač | `navigacija/nav-natjecanja-zavrseno.spec.ts` › Natjecanja · Završeno: turnir koji je ekipa odigrala do kraja… |
| Završena večer lige: Vaša večer s mjestom iz Dnevnog poretka, kartice (Okupljanja na tu večer, Statistika uskoro), Moje partije po okupljanjima; večer bez ekipe: Pobjednik večeri s drugim i trećim i tko vodi, Moje partije za ekipu lige koja još nije igrala (scenarij E2E · Moje partije), bez nje za igrača izvan lige (DECISIONS 176) | igrač | `navigacija/nav-zavrseno-liga.spec.ts` › Završena večer lige: Vaša večer…; › Završena večer lige koju ekipa nije igrala… |
| Natjecanja kao gost: bez Igraš, Tvoje traži prijavu | gost | `navigacija/nav-natjecanja.spec.ts` › Natjecanja kao gost… |
| Natjecanja: dugo ime turnira u dva retka punom veličinom, redak ispod jedan redak (manje pa …), kratko ostaje puno, dan u tjednu na kartici datuma (DECISIONS 141, 166) | gost | `navigacija/nav-natjecanja-imena.spec.ts` › Natjecanja: dugo ime turnira ide u dva retka punom veličinom… |
| Zajednica: Igrači, Ekipe, Kuća slavnih, Postoci (odmah ispod Kuće slavnih, DECISIONS 211), Rejting i Karta za igrača, gost samo Kartu koju otvara bez prijave; gostu Tvoje na kartici mjesta daje Prijavi se koja se vraća na Kartu; sekcija Javi se adminu (naslov i redak): prvo Žalbe / prijedlozi samo s prijavom, pa Pitanja za sve, zatvorena dok se ne dodirnu, pa ime i broj admina s Nazovi i WhatsApp | igrač, gost | `navigacija/nav-zajednica.spec.ts` › Zajednica: igrač ima Igrače, Ekipe, Kuću slavnih, Postotke, Rejting i Kartu… |
| Igrači i Ekipe na igračevom mobitelu: popis za čitanje (bez Pozovi igrača, poretka, oznaka i Nova ekipa), traženje, red otvara igrača ili ekipu, Natrag na popis | igrač | `navigacija/nav-zajednica.spec.ts` › Igrači i Ekipe na igračevom mobitelu… |
| Karta: otvara se na svim mjestima bez odabranog (karta stane sva mjesta), dodir na pin otvara karticu mjesta s karticama Natjecanja: Sljedeće po mjesecima sa svakom večeri lige na svoj datum, Završeno sa završenim i otkazanim turnirom i zadnjom večeri lige s mjestom ekipe ili Rezultati (nova kartica počinje na vrhu), Uživo s točkom i turnirom koji se igra, kartica ostaje odabrana na drugom mjestu, Tvoje na mjestu kaže Ovdje nisi prijavljen…; Otvori u Kartama stoji dolje dok se popis pomiče, ručica je povlači gore i dolje, a kartica smanjena kratkom karticom ostaje pola; povlačenje dolje, Escape, Zatvori karticu i dodir na kartu je zatvaraju; Lige i Turniri ostavljaju mjesta s tom vrstom, traženje zatvara karticu i radi bez č i po adresi, Natrag na Zajednicu | igrač | `navigacija/nav-zajednica.spec.ts` › Karta: otvara se na svim mjestima bez odabrane lokacije… |
| Karta · Uživo: turnir koji na mjestu počne dok je kartica mjesta otvorena na Uživo dođe na sljedećem čitanju od 30 s, s točkom | igrač | `navigacija/nav-zajednica.spec.ts` › Karta · Uživo: turnir koji na mjestu počne… |
| Lokacije: mjesto bez koordinata ili bez poveznice piše zašto nije na Karti, mjesto s njima ništa | admin | `navigacija/nav-zajednica.spec.ts` › Lokacije: mjesto bez koordinata piše zašto nije na Karti… |
| Početna stanje 3 za ligu: kolo objavljeno dok je Početna otvorena donese stol (Započni igru) i Poredak i kola (Kolo 1, kolo večeri) na osvježavanju od 30 s, a Natjecanja u traci dobije crvenu točku | igrač | `navigacija/nav-pocetna-liga.spec.ts` › kolo objavljeno dok je Početna otvorena… |
| Početna između kola lige: nakon odigranog stola Sljedeći stol sa stolom i Kolo 1/1, bez rezultata i bez Odlazimo kad večer nema početak | igrač | `navigacija/nav-pocetna-liga.spec.ts` › liga na Početnoj između kola… |
| Kraj večeri na Početnoj: nakon stola zadnjeg kola Pobjede, Neriješeno, Porazi i Razlika ekipe, promjena rejtinga igrača, Odigrano jedino kolo, bez datuma i mjesta; Dnevni poredak otvara večerašnji poredak | igrač | `navigacija/nav-pocetna-liga.spec.ts` › liga na Početnoj nakon zadnjeg kola: Kraj večeri… |
| Početna stanje 2 prije večeri lige: kartica Sljedeća večer s datumom (jedina kartica lige s datumom), datum otvara Raspored te lige (bez pilova za odabir lige, s imenom lige i ekipe), ime ekipe vodi na stranicu ekipe | igrač | `navigacija/nav-pocetna-liga.spec.ts` › liga na Početnoj prije svoje večeri: kartica Sljedeća večer… |
| Raspored ekipe u dvije lige: bez pilova lige, ?league= otvara tu ligu s ekipom, liga bez ekipe pokazuje samo ligu | igrač | `navigacija/nav-raspored.spec.ts` › Raspored ekipe u dvije lige… |
| Odlazimo lige nakon početka: između kola pita prije, ekipa je Otišli ste, Tu smo · Želimo uskočiti je vraća prije sljedećeg kola (opet Sljedeći stol s Odlazimo) | igrač | `navigacija/nav-pocetna-liga.spec.ts` › liga na Početnoj nakon početka… |
| Odlazimo lige prije početka kad je kolo već izašlo: odlazak (Otišli ste), ne poništavanje potvrde | igrač | `navigacija/nav-pocetna-liga.spec.ts` › liga na Početnoj prije početka, a kolo je već izašlo… |
| Početna stanje 3: stol na vrhu, bez kartica i Sljedećih natjecanja; Odlazimo nakon ovog kola pita prije; Poredak i kola otvoreni na kolu koje se igra (pil vidljiv u traci) s našim stolom prvim (označen, bez pila Vaš stol); Ukupni (pehari) i Dnevni poredak s Vašim mjestom; povlačenje prsta po ploči mijenja pil | igrač | `navigacija/nav-pocetna.spec.ts` › igrač čiji se stol igra ima stanje 3: stol na vrhu, pa… |
| Natrag na meču vodi na Početnu, i nakon spremljenih igara i nakon "Je li ovo nova igra?" (DECISIONS 108) | igrač | `liga/c1-stol.spec.ts` › Tko igra pokreće stol, a igre upisane…; `liga/c2-dva-telefona.spec.ts` › ista igra s oba mobitela: drugi dobiva pitanje… |
| Ista traka za gosta, Prijava u zaglavlju, kartice bez prijave, bez čitanja rejtinga | gost | `navigacija/nav-tabovi.spec.ts` › gost ima istu traku i Prijavu u zaglavlju,… |
| Adminova traka na mobitelu; Prikaz igrača ima traku igrača, Admin vraća s bilo koje kartice | admin | `navigacija/nav-tabovi.spec.ts` › adminov mobitel zadržava svoju traku; Prikaz igrača ima traku… |
| Računalo nema traku igrača; adrese kartica vode na Turnire, Početnu i Burzu | igrač, gost | `navigacija/nav-tabovi.racunalo.spec.ts` › računalo nema igračevu donju traku, a adrese kartica vode… |
| Računalo zadržava svoj vrh stranica turnira (traka i veliki naslov), bez gornjeg reda mobitela | igrač | `navigacija/nav-tabovi.racunalo.spec.ts` › računalo zadržava svoj vrh stranica turnira: traku i veliki naslov, a ne… |

## Bela blok (redizajn, paket 5)

| Tok | Uloga | Test |
| --- | --- | --- |
| Blok u pregledniku mobitela nudi instalaciju aplikacije kao Početna; Nastavi u pregledniku je skloni na tjedan i na Bloku | gost | `blok/blok-instalacija.spec.ts` › Blok u pregledniku nudi instalaciju aplikacije … |
| Mi · Vi gosta do 501: igre (zadnja na vrhu popisa), Kraj partije, Završi partiju, pobjeda (Gotovo, Podijeli, Nova serija i Nova partija na ekranu i na 390 × 664), Nova partija, Restart; red na Bloku bez igre u partiji otvara ekran pobjede, a Nova partija s njega nastavlja praznu partiju | gost | `blok/blok-mi-vi.spec.ts` › gost igra Mi · Vi do 501 … |
| Nova partija (Mi · Vi, Ekipe): (i) uz naslov Zvanja otvara Zvanja po jačini, bez retka teksta ispod izbora; uz Samo Bela list kaže da vrijedi samo Bela | gost | `blok/blok-mi-vi.spec.ts` › Nova partija: (i) kod Zvanja otvara Zvanja po jačini … |
| Nakon upisa i ispravka igre u Mi · Vi bodovi se odbroje od starih do novih, a red nove igre uklizne (ispravljene bljesne), kao u ligi; bez promjene ništa se ne miče | gost | `blok/blok-mi-vi.spec.ts` › nakon upisa i ispravka igre bodovi se odbroje … |
| Upis igre: bez Tko je zvao zvanja i tipkovnica su ugašeni, a strane i Tko je zvao rade (Spremi traži zvatelja), odabir ih pali; dodir na ploču strane otvara upis sa zvateljem | gost | `blok/blok-mi-vi.spec.ts` › Upis igre: dok nije odabrano Tko je zvao, zvanja i tipkovnica su ugašeni … |
| Upis igre stane bez listanja: sve kartice, Tko je zvao, zvanja, tipke, Nazad i Spremi na ekranu na 393×759 (iPhone 16 s početnog zaslona), 393×659 (Safari), kratkim ekranima iz #122 i 721–751 px visine (preglednik sa smanjenim trakama, 390×745, 393×730, 412×722; 390×751 je najniži ekran pune veličine) | gost | `blok/blok-mi-vi.spec.ts` › Upis igre stane na ekran bez listanja … |
| Upis igre: kartica strane pokazuje bodove igre velike i zvanja, a u traci ukupno; Pad kad zvatelj padne, Štiglja za stranu koja ju je napravila (canvas A6.1) | gost | `blok/blok-mi-vi.spec.ts` › Upis igre: kartica strane pokazuje bodove igre i zvanja … |
| Upis igre ispod statusne trake (sigurne zone emulirane): kartice 16 px niže na iPhoneu 16 s početnog zaslona i SE-u, manje kad nema mjesta, nimalo bez statusne trake; ništa ne lista | gost | `blok/blok-mi-vi.spec.ts` › Upis igre ispod statusne trake … |
| Upis igre stane bez listanja na 375×812 s početnog zaslona s donjom sigurnom zonom od 34 px (12 / 13 mini, 11 Pro), a Spremi ostaje iznad nje (#129) | gost | `blok/blok-mi-vi.spec.ts` › Upis igre stane bez listanja i na 375 × 812 … |
| Upis igre koristi cijeli ekran: kartice strana, razmaci i tipke rastu s mjestom, razmak iznad Nazad · Spremi jednak razmacima između dijelova (iPhone 16 i Pro Max s početnog zaslona, Safari, Safari sa smanjenim trakama, SE u Safariju) | gost | `blok/blok-mi-vi.spec.ts` › Upis igre koristi cijeli ekran … |
| Upis igre s dugim imenima ekipa: ime i bodovi igre stanu u karticu iznad trake (u ravnini na obje strane), u Tko je zvao ime ostaje u retku, a ime se vidi cijelo na svakoj veličini, i kad viši ekran poveća slova iste širine | igrač ekipe | `blok/blok-ekipe.spec.ts` › Upis igre s dugim imenima ekipa … |
| Upis igre: dodir na karticu strane bez Tko je zvao čini je zvateljem i pali zvanja i tipkovnicu; poslije samo mijenja stranu | gost | `blok/blok-mi-vi.spec.ts` › Upis igre: dodir na stranu bez Tko je zvao … |
| Upis igre: povlačenje prstom ulijevo bira lijevu stranu, udesno desnu, bilo gdje na ekranu (bez Tko je zvao ona je i zvatelj); tipka ispod prsta ne upisuje ništa | gost | `blok/blok-mi-vi.spec.ts` › Upis igre: povlačenje ulijevo bira lijevu stranu … |
| Upis igre: 0 strani koja nije zvala je štiglja zvatelja (252 : 0, X je poništi), 0 zvatelju je pad | gost | `blok/blok-mi-vi.spec.ts` › Upis igre: 0 upisana strani koja nije zvala … |
| Tko miješa: smjer miješanja u postavkama nove serije, nasumični prvi miješač, stol na bodovniku (miješa i zatim), igra predaje miješanje dalje, Tko miješa? (mjesto za stolom, polja Udesno · Ulijevo kao u postavkama, Spremi), nova partija počinje igračem pobjednika koji je sljedeći u krugu, Nova serija zadrži smjer | gost | `blok/blok-mijesa.spec.ts` › gost bira smjer miješanja, stol na bodovniku pokazuje miješača i sljedećeg … |
| Tko miješa u Ekipama: smjer iz Postavki, mobitel druge ekipe vidi stol okrenut (njegova ekipa su Ja i Partner), Tko miješa? s njegova mobitela vidi se na prvom, igra ide dalje od novog miješača | igrač ekipe (oba mobitela) | `blok/blok-mijesa.spec.ts` › ekipe: smjer iz postavki, mobitel druge ekipe vidi stol okrenut … |
| Gostov Mi · Vi prelazi na račun nakon prijave; na poslužitelju ispravak igre, Završi partiju, Nova partija, Restart, ekran pobjede iz reda na Bloku i novi Mi · Vi umjesto staroga | igrač | `blok/blok-mi-vi.spec.ts` › gostov Mi · Vi prelazi na račun nakon prijave, a na poslužitelju se igra dalje … |
| Ekipe iz aplikacije: Tko igra, igre s oba mobitela, Je li ovo nova igra?, Završi partiju, pobjeda, nova partija serije, Povijest, javni rezultat | igrač, gost | `blok/blok-ekipe.spec.ts` › ekipe iz aplikacije: Tko igra, igre s oba mobitela … |
| Ekran pobjede ponovo: red serije na Bloku otvara zadnju završenu partiju (partija u tijeku semafor), Povijest partiju sa serijom nakon nje; Nova partija (Tko igra) i Nova serija (postavke istih ekipa) | igrač | `blok/blok-rezultat.spec.ts` › red serije otvara ekran pobjede zadnje partije, Povijest ekran svoje partije … |
| Podijeli rezultat: bez boja i bez Spremi sliku; Pošalji daje dijeljenju mobitela samo sliku, preglednik bez dijeljenja datoteka je preuzme; Poveznica | igrač | `blok/blok-rezultat.spec.ts` › Podijeli rezultat nema boja ni Spremi sliku … |
| Ekran pobjede s dugim imenom ekipe: ime koje ne stane uz veliki broj ide manjim slovima (13 px uz 524), ne u dva retka od 18 px; uz manji broj (Ukupno) opet 18 px; kratko ime 18 px | igrač | `blok/blok-rezultat.spec.ts` › ekran pobjede: dugo ime ekipe ide manjim slovima … |
| Kreiraj ekipu u Bloku: suigrač s računom, zauzeto ime se odbija, pa protivnik | igrač | `blok/blok-ekipe.spec.ts` › igrač bez ekipe kreira ekipu u Bloku … |
| Igrač ekipe dodaje suigrača na Igračima svoje ekipe: plavi gumb Dodaj igrača otvara pretragu, Odustani je zatvara (DECISIONS 207) | igrač | `blok/blok-ekipe.spec.ts` › igrač ekipe dodaje suigrača s računom na stranici ekipe… |
| Izreka: igrač šalje, admin jednu odobrava, a drugu odbija na računalu, Blok pokazuje odobrenu kao izreku dana | igrač, admin, gost | `blok/blok-izreka.spec.ts` › igrač šalje izreke, admin jednu odobrava, a drugu odbija … |
| Izreka dana: jednako visoka kartica za kratku i punu izreku (80 znakova), slova po broju znakova, @anonimni igrač na Bloku i u pregledu Nove izreke | gost, igrač | `blok/blok-izreka.spec.ts` › Izreka dana je jednako visoka za kratku i punu izreku … |

## Dozvole (API)

| Tok | Uloga | Test |
| --- | --- | --- |
| Sve API rute × gost, igrač, organizator, admin | sve | `dozvole/b-dozvole.spec.ts` › jedan test po retku ("METODA /ruta · tko smije · napomena") |
| Server kaže svakoj roli što smije, kao mapa rola | sve | `dozvole/b-dozvole.spec.ts` › /api/auth/me kaže svakoj roli što joj mapa ovlasti dopušta |
| Svaki API handler ima redak u tablici dozvola | — | `dozvole/b-dozvole.spec.ts` › svaki handler u src/app/api ima redak u tablici, a svaki redak handler |
| Organizator: Tko igra na stolu svog turnira | organizator | `dozvole/b-dozvole.spec.ts` › GET/PUT /api/rounds/[id]/lineup · … · organizator |
| Organizator: Makni ekipu na svom turniru | organizator | `dozvole/b-dozvole.spec.ts` › DELETE /api/admin/tournaments/[id]/teams/[teamId] · … · organizatorov turnir prije početka (#84) |

## Prijava i registracija

| Tok | Uloga | Test |
| --- | --- | --- |
| Prijava korisničkim imenom, i u bilo kojim slovima | igrač | `prijava/c6-prijava.spec.ts` › prijava korisničkim imenom otvara Početnu…; › …s velikim slovima i razmacima… |
| Prijava emailom u bilo kojim slovima | igrač | `prijava/c6-prijava.spec.ts` › prijava e-poštom u bilo kojim slovima… |
| Kriva lozinka / nepostojeće ime | gost | `prijava/c6-prijava.spec.ts` › kriva lozinka i nepoznato korisničko ime odbijaju se istim riječima, a točna lozinka zatim prijavljuje |
| Google gumb (samo vidljiv) | gost | `prijava/c6-prijava.spec.ts` › Prijava i Registracija nude Google prvi, iznad obrasca… |
| Deaktiviran račun (DECISIONS #40) | igrač | `prijava/c6-prijava.spec.ts` › deaktiviran račun se ne može prijaviti: točna lozinka… |
| Prijava s turnira kao gost: natrag na turnir, Natrag i dalje vodi istim putem (#79) | gost | `prijava/c6-prijava.spec.ts` › gost koji se prijavi s Prijavi se na turniru vraća se na njega s otvorenom prijavom,… (#79) |
| Odjava na mobitelu | igrač | `prijava/c6-prijava.spec.ts` › Odjava na Mojem profilu završava sesiju: stari kolačić se… |
| Prijava i odjava na računalu | igrač | `prijava/c6-prijava.racunalo.spec.ts` › na računalu prijava otvara Početnu s igračem u izborniku,… |
| Zaključavanje nakon 5 pokušaja (po adresi) | igrač | `prijava/c6-zakljucavanje.spec.ts` › pet krivih lozinki zaključava račun na tom mobitelu: tamo se odbija… |
| Zaključavanje računa (20 u 15 min) | igrač | `prijava/c6-zakljucavanje.spec.ts` › nakon 20 neuspjelih prijava u 15 minuta račun je… |
| Registracija: provjere polja, zauzeto ime i email | gost | `prijava/c6-registracija.spec.ts` › Registracija provjerava svako polje na hrvatskom prije slanja,… |
| Registracija: odbijen Registriraj se pokaže i fokusira prvo krivo polje (#62) | gost | `prijava/c6-registracija.spec.ts` › odbijeni Registriraj se dovodi prvo krivo polje na zaslon s porukom i fokusira… (#62) |
| Registracija: zauzet email odgovara najviše 60 puta s jedne adrese, onda 429 (#61) | gost | `prijava/c6-registracija.spec.ts` › Registracija ne odaje zauzete emailove bez granice… (#61) |
| Registracija: novi račun s dugim hrvatskim imenima | gost | `prijava/c6-registracija.spec.ts` › nov račun s dugim hrvatskim imenima: Registracija, pa Prijava,… |
| Onboarding: Datum rođenja i Pušiš li? | igrač | `prijava/c6-registracija.spec.ts` › novi.igrac se prijavi na Datum rođenja pa Pušiš li?; oba odgovora se… |
| Onboarding: Kasnije i Preskoči (DECISIONS #38) | igrač | `prijava/c6-registracija.spec.ts` › Kasnije odgađa Datum rođenja do sljedećeg otvaranja… |

## Liga: večer, stol i upis igre

| Tok | Uloga | Test |
| --- | --- | --- |
| Novo kolo → Sve ekipe (Potvrdi dolazak, Otišli, Vrati ekipu; Ne igra s Dolaskom i gumbom, Vrati ekipu odmah ondje; slobodna runda kod neparnog broja) → Kreiraj → Skica kola → Odobri sva → Objavi → Dnevni poredak (DECISIONS 146, 149, 152) | admin | `liga/c1-novo-kolo.spec.ts` › admin s Novo kolo slaže večerašnje kolo, odobrava ga i… |
| Skica kola na večeri s Potvrdom dolaska: ekipa iz odobrene Skice stisne Odlazimo → Objavi odbijen, crveno upozorenje s imenom ekipe, Objavi ugašen → ekipa opet tu (Tu smo · Želimo uskočiti) → Objavi (DECISIONS 121) | admin | `liga/c1-skica-nije-tu.spec.ts` › ekipa iz odobrene Skice koja stisne Odlazimo: Objavi je odbijen… |
| Skica kola · Uredi stolove → Uredi par: ekipe koje nisu tu imaju oznaku (Nije potvrdila, Otišla · 22:10) i dolaze iza ekipa koje su tu; odabrana ekipa koja nije potvrdila dolazak upozorava prije Spremi, a nakon Odobri sva Skica je imenuje i drži Objavi (#160) | admin | `liga/c1-skica-uredi-par-dolazak.spec.ts` › Uredi par u Skici: ekipe koje nisu tu imaju oznaku i dolaze na kraj… |
| Datumi · Makni večer: večer za koju su ekipe rekle Tu smo prvo pita Maknuti večer? s brojem ekipa, Odustani je čuva, potvrda je miče; prazna večer odlazi odmah (#113) | admin | `liga/c1-makni-vecer.spec.ts` › Makni večer na večeri za koju su ekipe rekle Tu smo prvo pita…; `liga/c1-makni-vecer.racunalo.spec.ts` › Ukloni večer na računalu pita za večer s potvrđenim dolascima… (#113) |
| Ekipa s jednim aktivnim igračem: oznaka u Ekipe i Novo kolo, upozorenje na Tko igra (#41) | admin | `liga/c1-jedan-igrac.spec.ts` › ekipa s jednim aktivnim igračem označena je u Ekipama i Novom kolu, a Tko igra…; › Tko igra nema upozorenja kad obje ekipe imaju po dva igrača; `liga/c1-jedan-igrac.racunalo.spec.ts` › Ekipe na računalu označavaju ekipu s jednim aktivnim igračem |
| Zabrana ili Neaktivna uz ime ekipe na adminovim popisima ekipa (Ekipe lige, Novo kolo uz dolazak, Prijave turnira i njen filtar Lista čekanja); kad vrijedi oboje, Zabrana (DECISIONS 145) | admin | `liga/c1-oznake-ekipa.racunalo.spec.ts` › Zabrana i Neaktivna stoje uz ime ekipe u Ekipama lige, Novom kolu i prijavama turnira; `liga/c1-oznake-ekipa.spec.ts` › na mobitelu zabranjena ekipa u Novom kolu ne igra: crvena je u Ne igra, a Potvrdi dolazak se ne može stisnuti (DECISIONS 149, 152) |
| Novo kolo na računalu: Potvrdi dolazak → Otišli → Vrati ekipu, filtri i brojke, kolo samo od ekipa koje su tu; server odbija ekipu koja nije tu; (i) uz Dolazak i Akciju na hover (DECISIONS 146, 155) | admin | `liga/c1-dolazak-novo-kolo.racunalo.spec.ts` › Potvrdi dolazak, Otišli i Vrati ekipu odlučuju koje ekipe igraju novo kolo, a (i) uz Dolazak i Akciju na hover kaže što znače |
| Večer samo za odabrane ekipe na mobitelu: Datumi → Tko igra ovu večer → Samo odabrane; igrač ekipe izvan popisa večer vidi zatvorenu u Natjecanjima; Novo kolo: bilješka 2 od 3, "Nisu na popisu večeri: 1 ekipa", Tko igra večeras → Dodaj na popis, Potvrdi dolazak, Makni (dolazak ostaje), Dodaj (DECISIONS 147, 149) | admin, igrač | `liga/c1-ekipe-veceri.spec.ts` › Samo odabrane: ekipa izvan popisa večer vidi zatvorenu, a kad je admin doda u Novom kolu igra je |
| Večer samo za odabrane ekipe na računalu: Datumi → Samo odabrane, Novo kolo → stupac Popis večeri s (i) na hover, filtar Izvan popisa, Dodaj i Makni (dolazak maknute ekipe ne broji se) (DECISIONS 147, 155) | admin | `liga/c1-ekipe-veceri.racunalo.spec.ts` › Popis večeri: Samo odabrane u Datumima, pa Dodaj i Makni u Novom kolu |
| Novo kolo prije okupljanja: na dan kad liga ne igra pokazuje sljedeću večer s njezinim popisom i napomenom "Okupljanje … u 18:30", Potvrdi dolazak je onemogućen, Dodaj na popis radi, Kreiraj kolo otvara prozor s Odustani i Otvori Datume, server odbija Potvrdi dolazak i Kreiraj kolo; otvorena stranica pusti dolazak kad večer počne; na mobitelu isto, a kartica Novo kolo kaže kad je okupljanje (DECISIONS 153, 154) | admin | `liga/c1-novo-kolo-okupljanje.racunalo.spec.ts` › Novo kolo prije okupljanja: dolazak onemogućen, popis se uređuje, Kreiraj kolo otvara prozor; › Novo kolo koje čeka okupljanje samo pusti dolazak kad večer počne, bez osvježavanja; `liga/c1-novo-kolo-okupljanje.spec.ts` › Novo kolo na mobitelu prije okupljanja: dolazak čeka, popis se uređuje, Kreiraj kaže kad |
| Dugo ime ekipe na mobitelu: manja slova, pa dva sitna retka (riječ duža od retka se lomi), kratko ime ostaje 16 px; stolovi kola, Tablica okupljanja, Pregled stola, Ukupni poredak (DECISIONS 135) | igrač | `liga/imena-ekipa.spec.ts` › dugo ime ekipe na mobitelu: manja slova, pa dva sitna retka… |
| Tko igra i upis igre (zvao → zvanja → igra → Spremi), pad i Štiglja | igrač | `liga/c1-stol.spec.ts` › Tko igra pokreće stol, a igre upisane na semaforu nabrojane su sa zbrojevima |
| Ispravak spremljene igre na mobitelu (1bb39ea) | igrač | `liga/c1-stol.spec.ts` › spremljena igra ispravljena na mobitelu ostaje jedna igra, s novim bodovima u popisu,… (1bb39ea) |
| Završi meč (drugi dodir, #74), Meč 2, Kraj kola (na mobitelu završava s Gotovo), Dnevni/Ukupni poredak, rejting | igrač | `liga/c1-stol.spec.ts` › Završi meč dodirnut dvaput otvara Meč 2 bez nove igre (#74); Meč 2… |
| Ispravak igre na tables.correction | igrač | `liga/c1-ispravak.spec.ts` › igrač ispravlja igru 2 kroz njena tri koraka: popis, rezultat i… |
| Ispravi korak po korak na adminovom scorepadu | admin | `liga/c1-ispravak.spec.ts` › admin ispravlja igru 2 na semaforu na mobitelu s Ispravi korak… |
| Korak scorepada (samo upit, &korak=) bez zastoja prijelaza (#82) | admin | `liga/c1-ispravak.spec.ts` › admin: korak Ispravi korak po korak dolazi odmah, ne čeka 1,5 s prijelaza (#82) |
| Adminov scorepad na mobitelu pokazuje zadnju igru (na vrhu popisa) pri otvaranju i nakon Ručno / Upiši igru, a ispravljenu nakon ispravka (#102) | admin | `liga/c1-semafor-zadnja-igra.spec.ts` › admin na semaforu vidi najnoviju igru na vrhu popisa kad otvori stol i kad upiše igru, a… (#102) |
| Dvostruki dodir na Dalje i Nema zvanja na sporoj vezi broji jedan korak: Spremi vraća na ploču istog stola (#131) | admin | `liga/c1-semafor-dvostruki-dodir.spec.ts` › admin dvaput dodirne Dalje i Nema zvanja na sporoj vezi, a Spremi ga vrati na… (#131) |
| Tipka Nazad mobitela između koraka Upiši igru: Spremi vraća na ploču istog stola, a Nazad s ploče na Dnevni poredak (#154) | admin | `liga/c1-semafor-nazad.spec.ts` › admin se telefonom vrati korak unatrag u Upiši igru, a Spremi ga vrati na ploču… (#154) |
| Ručni unos: prazno polje vrijedi 0 (kao njegov placeholder "0"), pa 1100 jednoj ekipi odmah sprema 1100 : 0 (#132) | admin | `liga/c1-rucno-prazno-polje.spec.ts` › admin u Ručnom unosu upiše 1100 jednoj ekipi, a prazno polje druge ekipe vrijedi 0… (#132) |
| Semafor igrača nakon Spremi pokazuje upravo upisanu igru na vrhu popisa i kad ih je više nego stane u popis (#107) | igrač | `liga/c1-igrac-zadnja-igra.spec.ts` › igrač nakon Spremi vidi upravo upisanu igru na vrhu popisa i kad meč ima više igara… (#107) |
| Dva telefona upišu istu igru: "Je li ovo nova igra?", Odustani je ostavi jednom (#57) | igrač | `liga/c2-dva-telefona.spec.ts` › ista igra s oba mobitela: drugi dobiva pitanje… (#57) |
| Oba telefona stisnu Spremi u istom trenutku: jedna igra, jedno pitanje | igrač | `liga/c2-dva-telefona.spec.ts` › oba mobitela dodirnu Spremi u istom trenutku: igra se sprema… (#57) |
| Zatvori (✕) na pitanju odbaci kopiju kao Odustani | igrač | `liga/c2-dva-telefona.spec.ts` › zatvaranje pitanja s ✕ odbacuje kopiju kao Odustani (#57) |
| Upiši i ovu: ista igra namjerno dvaput (DECISIONS #91) | igrač | `liga/c2-dva-telefona.spec.ts` › Upiši i ovu namjerno ponovno sprema istu igru: dvije iste igre zaredom… (#57) |
| Ispravak na jednom telefonu dok drugi upisuje novu igru (oba redoslijeda) | igrač | `liga/c2-dva-telefona.spec.ts` › ispravak spremljen na jednom mobitelu dok drugi upisuje novu…; › nova igra spremljena na jednom mobitelu dok drugi ispravlja igru:… |

## Liga: Vrijeme partije

| Tok | Uloga | Test |
| --- | --- | --- |
| Sat partije na semaforu (Do kraja partije, Još m:ss jednom po meču) | igrač | `liga/c4-sat.spec.ts` › sat na semaforu pokazuje preostalo vrijeme iz baze, a Još m:ss do kraja partije pojavi… |
| Vrijeme isteklo s otvorenom pločom: meč zatvoren s upisanim rezultatom, Meč 2, Kraj kola | igrač | `liga/c4-istek.spec.ts` › vrijeme istekne dok je ploča otvorena: meč se zatvara s… |
| Igra spremljena nakon isteka se ne broji (Meč je već završen, Na meč, e721909) | igrač | `liga/c4-istek.spec.ts` › igra spremljena nakon isteka vremena se ne broji: Spremi kaže Meč je… (e721909) |
| Ispravak igre spremljen nakon isteka se ne broji (Meč je već završen, Na meč, #45) | igrač | `liga/c4-istek.spec.ts` › ni ispravak spremljen nakon isteka vremena se ne broji: Spremi kaže Meč je… (#45) |
| /api/cron/tick zatvara istekli meč bez otvorene ploče | sustav | `liga/c4-istek.spec.ts` › kad nitko nije na semaforu, /api/cron/tick zatvara meč kojem je isteklo vrijeme i ostavlja… |
| Izjednačen rezultat nakon isteka: još jedna igra završava meč | igrač | `liga/c4-istek.spec.ts` › neriješen rezultat kad istekne vrijeme igra još jednu igru, i ta igra završava meč |

## Liga: adminov ispravak odigranog stola

| Tok | Uloga | Test |
| --- | --- | --- |
| Obriši igru vraća večerašnji zadnji meč u igru s preostalim vremenom; poredak i rejting ga ne broje do zatvaranja | admin, igrač | `liga/c5-vraca-u-igru.spec.ts` › Obriši igru na odlučujućoj igri večerašnjeg zadnjeg meča vraća ga u igru s vremenom koje je imao,… |
| Ispravi korak po korak na Meču 1 nakon Završi meč, prazni Meč 2 nestaje | admin, igrač | `liga/c5-vraca-u-igru.spec.ts` › Ispravi korak po korak na Meču 1 odmah nakon Završi meč vraća Meč… |
| Meč se ne može vratiti: upozorenje kaže zašto (5 razloga), Odustani ne mijenja ništa | admin | `liga/c5-upozorenje.spec.ts` › …: upozorenje kaže "<razlog>"… |
| Obriši svejedno: meč bez pobjednika, večerašnji rejting broji samo drugi meč (DECISIONS 228), ligaški stol bez Otključaj partiju (DECISIONS #84) | admin | `liga/c5-upozorenje.spec.ts` › Obriši svejedno ostavlja Meč 1 bez pobjednika: stol broji samo… |
| Dopiši odigranu igru meču bez pobjednika (računalo) | admin | `liga/c5-dopisi-igru.racunalo.spec.ts` › admin dopisuje odigranu igru Meču 1 ostalom bez pobjednika: Meč… |
| Otključaj partiju na turnirskom stolu kad se meč ne može vratiti | admin | `liga/c5-otkljucaj.spec.ts` › stol Kola 1 kad je Kolo 2 objavljeno: upozorenje kaže… |

## Turniri

| Tok | Uloga | Test |
| --- | --- | --- |
| Prijava i odjava ekipe na turnir | igrač | `turniri/c3-prijave.spec.ts` › igrač prijavljuje svoju ekipu na otvoreni turnir i ponovno je odjavljuje |
| Lista čekanja i ulazak prve ekipe nakon odjave | igrač | `turniri/c3-prijave.spec.ts` › pun turnir stavlja prijavu na listu čekanja redom, a ekipa koja se odjavi pušta prvu… |
| Prijave zatvorene i otkazan turnir odbijaju ekipu | igrač | `turniri/c3-prijave.spec.ts` › zatvorene prijave i otkazan turnir odbijaju ekipu, svaki svojim tekstom |
| Sakrij broj prijava (gost, igrač, organizator, admin; DECISIONS #93) | sve | `turniri/c3-prijave.spec.ts` › Sakrij broj prijava: tko vodi turnir vidi koliko se ekipa…; › Sakrij broj prijava na organizatorovu turniru: on… |
| Ekipa na popisu Prijavljene ekipe otvara stranicu ekipe (stranica turnira i cijeli popis); gost bez poveznice | igrač, gost | `turniri/c3-prijave.spec.ts` › ekipa na popisu Prijavljene ekipe otvara stranicu te ekipe, na stranici turnira i na cijelom popisu; gost nema poveznicu |
| Admin Turniri na računalu: ekipa u Zadnjim prijavama i Pobjednicima otvara stranicu ekipe | admin | `turniri/c7-turniri-ekipe.racunalo.spec.ts` › u Turnirima na računalu ekipa u Zadnjim prijavama i u Pobjednicima otvara stranicu te ekipe |
| Ime ekipe u Prijavama turnira (i Obrisanim prijavama) i u Ekipama lige otvara stranicu ekipe, gumbi retka ostaju | admin | `turniri/c7-imena-ekipa.spec.ts`, `turniri/c7-imena-ekipa.racunalo.spec.ts` › … ime ekipe … otvara stranicu te ekipe, a gumbi retka ostaju |
| Tu smo, adminov dolazak, zatvaranje dolaska | igrač, admin | `turniri/c3-dolazak.spec.ts` › Tu smo, adminov zaslon dolazaka i vrijeme početka: nepotvrđena ekipa je neaktivna,… |
| Prijave turnira na računalu kao jedna tablica: filteri i pretraga, kanta u Obrisane prijave (prva s liste čekanja ulazi), + s liste čekanja, Vrati prijavu, Otišli i Vrati ekipu prije Kola 1 (DECISIONS 148) | admin | `turniri/c3-prijave-tablica.racunalo.spec.ts` › Prijave kao jedna tablica: filteri, kanta u Obrisane prijave,… |
| Prijave turnira na mobitelu u jednom tabu: Lista čekanja ispod prijavljenih, ?view=cekanje otvara Prijave na njoj, Ubaci uvrštava ekipu, kanta na listi čekanja nikoga ne pušta unutra (DECISIONS 150) | admin | `turniri/c3-prijave.spec.ts` › na mobitelu je Lista čekanja u Prijavama ispod prijavljenih, ?view=cekanje otvara Prijave na njoj, Ubaci uvrštava ekipu… |
| Novi turnir traži Okupljanje i Početak (okupljanje prije početka), poslužitelj odbija turnir bez njih | admin | `turniri/c3-dolazak.spec.ts` › Novi turnir traži Okupljanje i Početak, okupljanje prije početka,… |
| Novi turnir s formatom Švicarac + playoff: Ekipa u playoffu, Repasaž i cijena, partije po rundi, Cijeli turnir i Automatski sivi, Švicarac i natrag čuva playoff, premali Najveći broj ekipa odbijen, Trajanje turnira, Kako će teći sa šansom za playoff po kolu (DECISIONS 161); spremljen i promijenjen u Podacima (DECISIONS 158) | admin | `turniri/c3-format.racunalo.spec.ts` › Novi turnir sa Švicarac + playoff: playoff 8 s repasažom,… |
| Nakon Kola 1 format turnira je zaključan, ostali Podaci se spremaju (DECISIONS 158) | admin | `turniri/c3-format.racunalo.spec.ts` › nakon Kola 1 format ostaje: kartice formata su zaključane,… |
| Švicarac + playoff koji je počeo: veličina playoffa, repasaž i cijena zaključani, partije po rundi se spremaju (DECISIONS 158) | admin | `turniri/c3-format.racunalo.spec.ts` › Švicarac + playoff koji je počeo: veličina playoffa, repasaž i cijena… |
| Stranica turnira Švicarac + playoff: red formata i Repasaž s cijenom u O turniru, prijava ekipe; Švicarac kao dosad (DECISIONS 159) | igrač | `turniri/c3-format.spec.ts` › igrač na turniru Švicarac + playoff vidi format i cijenu repasaža te prijavljuje… |
| Švicarac + playoff nakon Kola 2 u Prijavama: ispale 4 zadnje po poretku, Kolo 2 je gotovo, plaćeni repasaž stavlja ekipu u skicu Kola 3, krivo uključen se isključuje (DECISIONS 168, 169) | admin | `turniri/c3-repasaz.racunalo.spec.ts` › Prijave nakon Kola 2: ispale su 4 zadnje po poretku,… |
| Objavi Kolo 3 s repasažem: prekidač platiše zaključan, kasna uplata igra od Kola 4 (DECISIONS 168, 169) | admin | `turniri/c3-repasaz.racunalo.spec.ts` › Objavi Kolo 3: platiše igraju u Repasažu i prekidač im se zaključa,… |
| Poredak Švicarac + playoff: Glavna s crvenom crtom Ispali nakon Kola 2, Repasaž, pravilo playoffa (DECISIONS 169) | admin | `turniri/c3-repasaz.racunalo.spec.ts` › Poredak nakon Kola 2: Glavna s crvenom crtom iznad 4 ispale,… |
| Kola Švicarac + playoff na mobitelu: ispada / ispalo po kolu, u Glavnoj ostaje 1, runde playoffa (DECISIONS 169) | admin | `turniri/c3-repasaz.spec.ts` › Mobitel · Kola: nakon Kola 2 ispalo 4,… |
| Repasaž na mobitelu: prekidač, filtar Ispali bez repasaža, samotna ekipa Repasaža dobiva slobodnu rundu u skici (DECISIONS 168, 169) | admin | `turniri/c3-repasaz.spec.ts` › Mobitel · Prijave: ekipa plati repasaž,… |
| Igrač u Glavnoj na Početnoj: Glavna, Repasaž i kola, crvena crta, platiša ispod nje, ispali bez repasaža nigdje; isto u Poretku i rezultatima (DECISIONS 170) | igrač | `turniri/c3-playoff.spec.ts` › Igrač u Glavnoj vidi crtu ispadanja,… |
| Ispala ekipa: Ispali iz Glavne s mjestom i cijenom, bez Odlazimo, Repasaž otvoren; organizator naplati, kartica kaže Kolo 3/4 · Repasaž (DECISIONS 170) | igrač | `turniri/c3-playoff.spec.ts` › Ispala ekipa vidi Ispali iz Glavne… |
| Stol 1/2 finala na Početnoj: 1/2 finala · do 2 pobjede, Nastavi igru, Odlazimo pita i kaže da je predaja meča, Stol 1 · 2. partija, partije bez razlike (DECISIONS 170, 179) | igrač | `turniri/c3-playoff.spec.ts` › Igrač za stolom 1: 1/2 finala do 2 pobjede,… |
| Nakon 1/2 finala: pobjednik Finale uskoro (Odlazimo: protivnik prolazi bez igre), poraženi Za 3. mjesto uskoro, ekipa izvan playoffa Kraj turnira · Niste u playoffu (DECISIONS 170, 179) | igrač | `turniri/c3-playoff.spec.ts` › Pobjednik stola 2 čeka Finale,… |
| Poredak i rezultati turnira s playoffom: kola po imenu, crta U playoff idu prvih 4 (DECISIONS 170) | gost | `turniri/c3-playoff.spec.ts` › Poredak i rezultati: kola po imenu,… |
| Kolo preko cijelog ekrana s repasažem: stolovi u stupcima Glavna i Repasaž, poredak se sam izmjenjuje svakih 10 s, pilula (DECISIONS 171) | admin | `turniri/c3-ekran-playoff.racunalo.spec.ts` › stolovi u dva stupca, Glavna i Repasaž,… |
| Playoff preko cijelog ekrana: stablo s 1/2 finala uživo, Finale i za 3. mjesto s ekipom koja je prošla; Kolo 2 s crtom playoffa (DECISIONS 171) | admin | `turniri/c3-ekran-playoff.racunalo.spec.ts` › Playoff preko cijelog ekrana je stablo,… |
| Švicarac + playoff od Kola 1 do finala: Složi Kolo 1, ispadanje nakon Kola 2, repasaž dvjema, kasni repasaž nakon zadnjeg kola, playoff 4 sam ide u finale, nakon početka playoffa repasaž odbijen, konačni poredak po rundi ispadanja i mjesto u Natjecanja · Završeno (DECISIONS 172) | igrač, admin | `turniri/c3-turnir-do-finala.spec.ts` › Švicarac + playoff od Kola 1 do finala,… |
| Turnir spremljen s jučerašnjim datumom pa u Podacima prebačen na sljedeću nedjelju ostaje nadolazeći: prijave otvorene, ekipe aktivne, igrač vidi Sljedeći turnir bez Potvrde dolaska i Tu smo, organizator bez Potvrda dolaska zatvorena (DECISIONS 162, 173) | igrač, admin | `turniri/c3-turnir-sljedece-nedjelje.spec.ts` › turnir s krivim datumom ispravljen na sljedeću nedjelju… |
| Kolo 1 turnira sljedeće nedjelje na mobitelu organizatora: skica od svih prijavljenih (ne s liste čekanja), Objavi kolo zaključan s danom turnira, ruta odbija objavu, igrač bez stola; na dan turnira skica zastari, Složi ponovo od ekipa koje su došle, Objavi (DECISIONS 175) | admin, igrač | `turniri/c3-turnir-sljedece-nedjelje.spec.ts` › organizator složi Kolo 1 turnira sljedeće nedjelje… |
| Isto na računalu: Kola kažu da je Kolo 1 do dana turnira skica, Složi daje skicu od prijavljenih ekipa s napomenom o danu, Objavi kolo zaključan, stolovi ostaju skica (DECISIONS 175) | admin | `turniri/c3-turnir-sljedece-nedjelje.racunalo.spec.ts` › na računalu Kolo 1 turnira sljedeće nedjelje… |
| Ekipa iz Glavne na mobitelu kaže Odlazimo nakon ovog kola: ona je jedna od ispalih, pa ekipa peta po poretku ostaje u Glavnoj i igra Kolo 3 (DECISIONS 168, 173) | igrač, admin | `turniri/c3-odlazak-iz-glavne.spec.ts` › ekipa iz Glavne ode nakon Kola 2,… |
| Ekipa ne dođe za stol 1/2 finala: protivnik na mobitelu kaže Ne, nisu došli i ide u finale; ekipa koja nije došla ne igra za 3. mjesto, pa je poraženi s drugog stola treći bez igre, a ona četvrta; svi ekrani kažu 1/2 finala i Finale, ne Kolo 3 (DECISIONS 174) | igrač, admin | `turniri/c3-playoff-nedolazak.spec.ts` › ekipa ne dođe za stol 1/2 finala… |
| Finalist ne dođe na finale: protivnik na mobitelu kaže Ne, nisu došli (Zadnje kolo) i prvi je; finalist koji nije došao ostaje drugi, iznad meča za 3. mjesto, a na stranici turnira Isključeni ste … u finalu, Kola 1 i 2 ostaju u poretku (DECISIONS 174) | igrač, admin | `turniri/c3-playoff-nedolazak.spec.ts` › finalist ne dođe na finale… |
| Novi turnir s Playoffom: bez Broja kola i Ekipa u playoffu, Repasaž Da zaključan, Meč za 3. mjesto Da/Ne, partije 5 rundi i za 3. mjesto, Vremenska simulacija po Broju ekipa, Pogledaj kostur; spremljen bez Broja kola i veličine kostura; stranica turnira kaže kostur prema broju ekipa (DECISIONS 181) | admin, gost | `turniri/c3-playoff-cisti.racunalo.spec.ts` › Novi turnir s Playoffom… |
| Kola Playoffa: prije ždrijeba kostur prema ekipama koje su tu i Složi ždrijeb; skica Kola 1 kaže što je ždrijeb dao, slobodni prolazi, Novi ždrijeb i Objavi kolo (DECISIONS 181) | admin | `turniri/c3-playoff-cisti.racunalo.spec.ts` › Kola prije ždrijeba… |
| Poredak Playoffa: dok traje kostur s rundom uživo i rundama koje dolaze, na kraju poraženi u 1/4 finala dijele 5. mjesto (DECISIONS 181, 182) | admin | `turniri/c3-playoff-cisti.racunalo.spec.ts` › Poredak Playoffa… |
| Playoff preko cijelog ekrana: cijeli kostur, + i − kroz tri razine, samo aktivna runda u dva stupca s mečem u koji ide pobjednik (DECISIONS 182) | admin | `turniri/c3-playoff-cisti.racunalo.spec.ts` › Playoff preko cijelog ekrana… |
| Playoff od ždrijeba do finala: Složi ždrijeb (kostur 8, 2 slobodna prolaza), Novi ždrijeb, Objavi kolo za svaku rundu, mečevi do većine, konačni poredak s dijeljenim 5. mjestom i mjesto u Natjecanjima (DECISIONS 184) | admin, igrač | `turniri/c3-playoff-do-finala.racunalo.spec.ts` › Playoff od ždrijeba do finala… |
| Playoff s repasažom: ispali u 1/4 finala vidi cijenu i rok repasaža, organizator mu ga uključi u Prijavama (crta s rokom, obavijest da kolo čeka), skica Kola 2 ga stavlja u Repasaž 1, a nakon objave kolo ima odvojeno 1/2 finala i Repasaž 1; Kostur ima Repasaž ispod glavnog kostura i Veliko finale, a Cijeli kostur stane na mobitel (DECISIONS 192, 194) | admin, igrač | `turniri/c3-playoff-repasaz.spec.ts` › Playoff s repasažom: ispali u 1/4 finala vidi cijenu i rok… |
| Playoff s 31 ekipom: kostur 32 s jednim slobodnim prolazom (prijavljena ekipa koja ne dođe nije u ždrijebu), nedolazak u 1/16 finala, ispravak koji daje stol drugoj ekipi dok je 1/8 finala skica, ekipa koja ode nakon pobjede u 1/8 finala (protivniku slobodan prolaz), konačni poredak po pravilima (DECISIONS 205) | admin | `turniri/c3-playoff-31.racunalo.spec.ts` › Playoff s 31 ekipom… |
| Playoff s repasažom do 1/4 s 31 ekipom: tko plati (i u Prijavama), tko se predomisli, tko zakasni, tko ode prije Repasaža, nedolazak u Repasažu 2, poraženi u 1/2 finala ne može kupiti repasaž, šest rundi Repasaža, Veliko finale i konačni poredak po skupinama (DECISIONS 205) | admin | `turniri/c3-playoff-31.racunalo.spec.ts` › Playoff s repasažom do 1/4 s 31 ekipom… |
| Playoff s repasažom s 31 ekipom na mobitelu: ispali u 1/16 finala vidi cijenu i rok, igra Repasaž 1, kostur od 32 s Repasažom stane na ekran, Moja ekipa (DECISIONS 205) | igrač | `turniri/c3-playoff-31.spec.ts` › Playoff s repasažom s 31 ekipom na mobitelu… |
| Playoff s repasažom od obrasca do kraja: Novi turnir s Repasaž do finala i Ekstra život, ždrijeb i svako kolo, repasaž uključen u Prijavama, Veliko finale završi turnir i stranica pobjednika glavnog kostura nudi Revanš, plaćeni Revanš otvori turnir i objavi se u Kolima, konačni poredak po skupinama (DECISIONS 198) | admin, igrač | `turniri/c3-playoff-repasaz-turnir.racunalo.spec.ts` › Playoff s repasažom od obrasca do Revanša… |
| Playoff s repasažom, ekstra život na mobitelu: pobjednik glavnog kostura izgubi veliko finale, na stranici turnira vidi ponudu Revanša, a kad ga organizator uključi nakon kraja, turnir se nastavlja i ponude više nema (DECISIONS 198) | admin, igrač | `turniri/c3-playoff-repasaz.spec.ts` › Playoff s repasažom: pobjednik glavnog kostura izgubi veliko finale… |
| Playoff s repasažom preko cijelog ekrana: stupci su kola, Repasaž ispod glavnog kostura u stupcu svog kola, Veliko finale i Revanš desno; + pokazuje kolo koje se igra sa susjednima, pa samo njega s obje runde (DECISIONS 194) | admin | `turniri/c3-playoff-repasaz.racunalo.spec.ts` › Playoff s repasažom preko cijelog ekrana… |
| Kostur na mobitelu: Početna ga pokazuje cijelog i otvara, otvara se na meču ekipe, + zumira, povlači se, Moja ekipa vraća na meč (DECISIONS 182) | igrač | `turniri/c3-playoff-cisti.spec.ts` › kostur na mobitelu… |
| Organizatorov Poredak Playoffa na mobitelu: dok traje kostur, na kraju konačni poredak s dijeljenim 5. mjestom (DECISIONS 182) | admin | `turniri/c3-playoff-cisti.spec.ts` › organizatorov Poredak na mobitelu… |
| Slobodan prolaz u Playoffu na Početnoj: s kim ekipa igra iduću rundu, pobjednik stola koji se igra ili ekipa koja je prošla, Čekate 1/2 finala (DECISIONS 181) | igrač | `turniri/c3-playoff-cisti.spec.ts` › slobodan prolaz… |
| Odlazimo za stolom playoffa: potvrda kaže da je predaja, stol se zatvori kao Predaja, protivnik ide dalje, ekipa vidi Predali ste meč; Vrati stol ga vraća (DECISIONS 179, 181) | igrač, admin | `turniri/c3-playoff-cisti.spec.ts` › predaja meča… |
| Odlazimo između rundi playoffa sa stranice turnira: potvrda kaže da protivnik prolazi bez igre, ekipa je van i nema Tu smo · Želimo uskočiti ni na Početnoj (DECISIONS 179, 181) | igrač | `turniri/c3-playoff-cisti.spec.ts` › ekipa koja čeka 1/2 finala odlazi sa stranice turnira… |
| Konačni poredak Playoffa: poraženi u 1/4 finala dijele 5. mjesto, Natjecanja · Završeno kažu 5. (DECISIONS 181) | igrač | `turniri/c3-playoff-cisti.spec.ts` › konačni poredak Playoffa… |
| Ispravak igre iz Kola 1 ili 2 prije Kola 3 pomakne crtu: ekipa ispod crte prelazi u Glavnu, a ona koja padne dobiva Ispali iz Glavne sa svojim mjestom (DECISIONS 170, 173) | igrač, admin | `turniri/c3-ispravak-crte.spec.ts` › ispravak prije Kola 3 pomakne crtu… |
| Složi i objavi Kolo 1 | admin | `turniri/c3-nedolazak.spec.ts` › admin sa Složi Kolo 1 slaže Kolo 1 spremnog turnira, objavljuje ga i svaka ekipa… |
| Nedolazak za stol 5 / 10 (1001 : 700, zabrana) | igrač | `turniri/c3-nedolazak.spec.ts` › Nedolazak za stol: bez pitanja prije 5 minuta, pitanje u… |
| Nedolazak za stol 15 (preskok) | sustav, igrač | `turniri/c3-nedolazak.spec.ts` › stol bez igre i bez odgovora preskače se u 15. minuti, ne prije: obje ekipe ispadaju… |
| Provjera turnira samo na ekranu; dan bez turnira bez ponavljanja (DECISIONS 227) | igrač | `turniri/c3-provjera-turnira.spec.ts` › na dan bez turnira aplikacija provjeru turnira pita kad se otvori…; na dan turnira u pozadini nema provjere turnira… |
| Stranica turnira nakon Ne, nisu došli (#85) | igrač | `turniri/c3-nedolazak.spec.ts` › nakon Ne, nisu došli na stranici turnira stranica pokazuje Pobjeda… |
| Javi organizatoru nakon Ne, nisu došli (#60) | igrač | `turniri/c3-nedolazak.spec.ts` › Nedolazak za stol: bez pitanja prije 5 minuta, pitanje u… |
| Bez Javi organizatoru: turnir bez telefona organizatora (#60) | igrač | `turniri/c3-nedolazak.spec.ts` › turnir bez organizatorova mobitela ne pokazuje Javi organizatoru… |
| Bez Javi organizatoru: ekipa koju su prvi prijavili da nije došla (#60) | igrač | `turniri/c3-nedolazak.spec.ts` › ekipa koja je prva proglašena odsutnom pa… |
| Vrati stol | admin | `turniri/c3-popravci.spec.ts` › Vrati stol vraća stol s nedolaskom u igru: 1001 : 700… |
| Uredi ishod | admin | `turniri/c3-popravci.spec.ts` › Uredi ishod daje preskočeni stol jednoj ekipi: 1001 : 700, ta… |
| Kolo 2 (švicarski), poredak i kraj turnira: Vaš turnir s mjestom, kartice (Statistika uskoro), Moje partije (DECISIONS 176) | admin, igrač | `turniri/c3-kolo2.spec.ts` › Kolo 2 spaja susjede na poretku, slobodna runda ide najnižoj… |
| Otvorena stranica turnira dobije stol novog kola bez ponovnog učitavanja (#85) | igrač | `turniri/c3-kolo2.spec.ts` › dok je stranica turnira otvorena, igračev stol upravo objavljenog kola dođe na sljedećem osvježavanju, bez… |
| Povratak u aplikaciju odmah pokaže stol novog kola (#85) | igrač | `turniri/c3-kolo2.spec.ts` › igrač koji se vrati u aplikaciju odmah vidi stol kola objavljenog u međuvremenu |
| Turniri: stol novog kola na osvježavanju od 30 s (#85) | igrač | `turniri/c3-kolo2.spec.ts` › Turniri ponovno čitaju igračev stol s turnirima svakih 30 s, pa kolo objavljeno u… |
| Poredak i rezultati: Započni igru na stolu novog kola (#85) | igrač | `turniri/c3-kolo2.spec.ts` › Poredak i rezultati ponovno čitaju igračev stol s rezultatima svakih 30 s, pa vlastiti stol novog… |
| Gost na Turnirima ne traži stol (#85) | gost | `turniri/c3-kolo2.spec.ts` › gost na Turnirima nikad ne traži stol za igru, ni na osvježavanju od… |
| Završen turnir kao gost: Pobjednik, bez Moje partije | gost | `turniri/c3-kolo2.spec.ts` › završeni turnir (tournaments.finished) kako ga vidi gost: Pobjednik, Konačni poredak svih… |

## Turniri: organizator

| Tok | Uloga | Test |
| --- | --- | --- |
| Početna i traka organizatora na mobitelu (52ef6b3) | organizator | `turniri/c7-svoj-turnir.spec.ts` › Početna otvara organizatorov mobitel na njegovim Turnirima, ispod trake samo s… |
| Novi turnir | organizator | `turniri/c7-svoj-turnir.spec.ts` › organizator s Novi turnir radi turnir, i turnir je njegov |
| Nagrade: jedno polje po mjestu, svaka nagrada u svoj red (Enter), kartica Nagrade jedna ispod druge (DECISIONS 163, 164) | organizator | `turniri/c7-svoj-turnir.spec.ts` › organizator upisuje nagrade u jedno polje, svaku u svoj red, i kartica Nagrade… |
| Podaci · Spremi promjene (svoj turnir) | organizator | `turniri/c7-svoj-turnir.spec.ts` › organizator mijenja svoj turnir u Podacima, a Spremi promjene… |
| Podaci bez Pušačkih stolova; Spremi promjene ne dira stolove sa Skice kola (DECISIONS 127) | organizator | `turniri/c7-svoj-turnir.spec.ts` › Podaci više nemaju Pušačke stolove, a Spremi promjene ne dira… |
| Prijave otvorene / zatvorene, Dodaj ekipu | organizator | `turniri/c7-svoj-turnir.spec.ts` › organizator zatvara i ponovno otvara prijave i dodaje ekipu s Dodaj ekipu |
| Obriši prijavu (svoj turnir), ekipa u Obrisanim prijavama (#84, DECISIONS 148) | organizator | `turniri/c7-svoj-turnir.spec.ts` › Obriši prijavu skida ekipu s organizatorova turnira u Obrisane prijave |
| Otkaži i Vrati turnir samo admin (organizator ih nema, poslužitelj ih odbija) | organizator | `turniri/c7-svoj-turnir.spec.ts` › organizator ne može ni otkazati svoj turnir ni vratiti ga: poslužitelj odbija oboje,…; `turniri/c7-tudi-turnir.spec.ts` › na adminovu turniru (prijave otvorene / igra se) organizatorov Otkaži turnir / Vrati turnir odbija se… |
| Admin otkaže turnir (Otkaži turnir) i vrati ga (Vrati turnir), prijave opet otvorene, ekipe iste | admin | `turniri/c7-svoj-turnir.spec.ts` › admin otkazuje organizatorov turnir s Otkaži turnir i vraća ga s… |
| Na računalu organizator nema Otkaži, Obriši ni Vrati turnir, admin ih ima | organizator, admin | `turniri/c7-svoj-turnir.racunalo.spec.ts` › Podaci na računalu organizatoru ne daju ni Otkaži ni Obriši…; › turnir koji je admin otkazao organizatoru na računalu ne pokazuje… |
| Obriši turnir samo admin | organizator | `turniri/c7-svoj-turnir.spec.ts` › poslužitelj odbija organizatorov Obriši turnir na njegovu turniru: turnir…; › Podaci organizatoru ne daju ni Otkaži turnir ni Obriši turnir, što smije… |
| Dodaj kolo / Obriši kolo na završenom turniru | organizator | `turniri/c7-svoj-turnir.spec.ts` › na svom završenom turniru organizator s Dodaj kolo dodaje kolo i… |
| Potvrda dolaska: Potvrdi dolazak, Otišli (Otišla, ne Nije potvrdila) i Vrati ekipu, bez prekidača Aktivna | organizator | `turniri/c7-dan-turnira.spec.ts` › na dan turnira organizator s Potvrdi dolazak označava ekipe koje su došle, a Otišli… |
| Složi Kolo 1 prije Početka s otvorenim prijavama: samo potvrđene ekipe, kasna potvrda čini Skicu zastarjelom → Objavi (ekipa koja je otišla ne igra, Otišla · Vrati ekipu) | organizator | `turniri/c7-dan-turnira.spec.ts` › prije Početka, dok su prijave još otvorene, Složi Kolo 1 izvlači samo ekipe koje su potvrdile dolazak, kasna… |
| Skica kola · Pušački stolovi (prekidač i stolovi kao u ligi): ekipa s najviše pušača za pušačkim stolom, parovi ostaju, oznaka u Skici i Kolu 1 (DECISIONS 127) | organizator | `turniri/c7-dan-turnira.spec.ts` › na Skici kola organizator uključi Pušačke stolove i ostavi samo Stol 2… |
| Skica kola · Pušački stolovi na računalu: Stol 1 isključen pa odmah Objavi kolo, Kolo 1 se objavi sa Stolom 2 kao pušačkim (DECISIONS 127) | organizator | `turniri/c7-svoj-turnir.racunalo.spec.ts` › na računalu Skica kola ima Pušačke stolove… |
| Otišli nakon Kola 1 (Otišla, isključena) / Vrati ekipu | organizator | `turniri/c7-dan-turnira.spec.ts` › kad je njegov turnir počeo, organizator s Otišli vadi ekipu iz ostalih kola,… |
| Uredi ishod preskočenog stola | organizator | `turniri/c7-dan-turnira.spec.ts` › stol preskočen u 15. minuti dobiva organizatorov Uredi ishod: pobjeda jedne ekipe, druga… |
| Vrati stol | organizator | `turniri/c7-dan-turnira.spec.ts` › Vrati stol vraća organizatorov preskočeni stol u igru, s obje ekipe unutra… |
| Kolo preko cijelog ekrana (ekran u klubu, i TV od 960 px) | organizator | `turniri/c7-kolo-ekran.racunalo.spec.ts` › Kolo preko cijelog ekrana ostaje otvoreno i puni zaslon kad se stranica suzi na 960 px televizora, kao preko cijelog zaslona… |
| Kolo preko cijelog ekrana prati turnir: sljedeće kolo čim je objavljeno | organizator | `turniri/c7-kolo-ekran.racunalo.spec.ts` › Kolo preko cijelog ekrana samo prelazi na Kolo 2 kad je objavljeno, a zatvoreno ostavlja karticu Kola… |
| Objava novog kola prebacuje odabrani tab Kola na to kolo, i s Poretka (skica ne) | organizator | `turniri/c7-kolo-ekran.racunalo.spec.ts` › objavljeno kolo prebacuje karticu Kola otvorenu na drugom kolu na sebe, i s Poretka, a njegova skica ne |
| Strelice u Kolu preko cijelog ekrana (kroz objavljena kola; nova objava i dalje preuzima ekran) | organizator | `turniri/c7-kolo-ekran.racunalo.spec.ts` › strelice Kola preko cijelog ekrana idu kroz objavljena kola, a sljedeće objavljeno kolo i… |
| Semafor svog stola (Tko igra, Upiši igru) | organizator | `turniri/c7-dan-turnira.spec.ts` › organizator otvara stol svog Kola 1, potvrđuje Tko igra i upisuje…; › rute semafora primaju organizatorove igre za stolom njegova turnira:… |
| Tuđi turnir skriven na ekranu | organizator | `turniri/c7-tudi-turnir.spec.ts` › adminov turnir (prijave otvorene / igra se) nije u organizatorovim Turnirima…; › stol adminova turnira koji se igra ne pokazuje organizatoru semafor, a Tko igra ga…; › stol adminova turnira koji se igra kaže organizatoru…; › stol koji ne postoji to i kaže…; › stol koji se nije učitao zbog veze i dalje kaže da provjeri vezu… |
| Tuđi turnir: 403 na svakoj ruti | organizator | `turniri/c7-tudi-turnir.spec.ts` › na adminovu turniru (prijave otvorene / igra se) organizatorov … odbija se s 403 i ništa ne mijenja |
| Adminove stranice na mobitelu (liga, Sponzori, igrač) | organizator | `turniri/c7-admin-stranice.spec.ts` › na mobitelu upravljanje ligom i Nova liga ostaju…; › stranica igrača organizatoru ne pokazuje ni jednu adminovu kontrolu ni igračeve privatne podatke; › stranica igrača pokazuje organizatoru igračev broj… |
| Liga i igrači: 403 | organizator | `turniri/c7-admin-stranice.spec.ts` › organizatorov … odbija se s 403 i ništa ne mijenja |
| Izbornik i adminove stranice na računalu | organizator | `turniri/c7-admin-stranice.racunalo.spec.ts` › organizatorov izbornik na računalu od adminovih stavki ima…; › Upravljanje ligom / Nova liga otvoreni adresom šalju organizatora na Početnu… |
| Prijelaz stranice koji preglednik preskoči (prozor promijeni veličinu dok Sponzori šalju na Početnu): stranica se promijeni, bez greške | organizator | `turniri/c7-admin-stranice.racunalo.spec.ts` › kad se prozor promijeni dok Sponzori šalju organizatora na Početnu… |

## Burza

| Tok | Uloga | Test |
| --- | --- | --- |
| Objava oglasa Trebam zamjenu (provjere, broj na profil) | igrač | `burza/c8-objava.spec.ts` › Trebam zamjenu: Objavi oglas čeka cijeli broj, onda se oglas objavljuje… |
| Odbijanje sa servera na obrascu (večer maknuta iz rasporeda) | igrač | `burza/c8-objava.spec.ts` › Trebam zamjenu: večer koju liga prestane igrati dok je obrazac otvoren odbija se riječima poslužitelja… |
| Objava oglasa Tražim partnera (broj s profila, Zamijeni i broj na profilu) | igrač | `burza/c8-objava.spec.ts` › Tražim partnera: broj s profila je upisan, novi broj pita… |
| Objava oglasa Dostupan sam (Odaberi barem jedno, broj profila) | igrač | `burza/c8-objava.spec.ts` › Dostupan sam: Objavi oglas traži barem jedno od Zamjena i Novi partner, a oglas pokazuje… |
| Uređivanje oglasa ponovnom objavom (sve tri vrste, DECISIONS #29) | igrač | `burza/c8-uredi.spec.ts` › uređivanje Dostupan sam: obrazac se otvara…; › Tražim partnera ponovno za istu ligu mijenja tekst i…; › Trebam zamjenu ponovno za istu večer i suigrača mijenja broj i… |
| Zatvori oglas na stranici oglasa | igrač | `burza/c8-uredi.spec.ts` › Zatvori oglas na stranici oglasa: piše da je… |
| Objavi ponovno (na mjestu; kad je isti oglas već gore; zamjena kojoj je večer prošla) | igrač | `burza/c8-uredi.spec.ts` › Objavi ponovno vraća zatvoreni oglas na mjesto: prelazi u Aktivni kao Objavljeno…; › Objavi ponovno kad je isti oglas već objavljen otvara…; › Objavi ponovno na oglasu za zamjenu čija je večer prošla… |
| Moji oglasi: Aktivni i Prošli, stanja i rokovi | igrač | `burza/c8-moji.spec.ts` › Moji oglasi pokazuju svaki igračev oglas pod Aktivni ili Prošli sa stanjem, kad se… |
| Zatvori oglas u Mojim oglasima | igrač | `burza/c8-moji.spec.ts` › Zatvori oglas na Mojim oglasima zatvara bez pitanja: kartica prelazi… |
| Odigrana večer (sva kola, svi stolovi zatvoreni): Trebam zamjenu i Nađi zamjenu nude sljedeću večer, večerašnji oglas u Prošli (#75) | igrač | `burza/c8-odigrana.spec.ts` › Trebam zamjenu i Nađi zamjenu nakon odigrane večeri nude tek sljedeću večer, a večerašnji oglas prelazi u Prošli |
| Kartice Burze i datumi Zamjena, istekli oglasi | igrač | `burza/c8-moji.spec.ts` › kartice Burze nabrajaju otvorene oglase svoje vrste, nikad istekli ni zatvoreni,… |
| Javna Burza za gosta, objava traži prijavu | gost | `burza/c8-gost.spec.ts` › gost čita svaki otvoreni oglas javne Burze, nema Moje oglase, a za… |
| Gost s Objavi na Prijavu i natrag na obrazac (#79) | gost | `burza/c8-gost.spec.ts` › gost poslan na Prijavu s Objavi nakon prijave se vraća na obrazac (#79) |
| Gost bez broja, prijava s oglasa vraća broj (#11) | gost | `burza/c8-gost.spec.ts` › gost ne dobiva broj mobitela, a prijava s oglasa vraća ga na oglas s brojem (#11) |
| Back zatvara Sjedni za stol. na oglasu, ne ostaje preko Burze (#142) | gost | `burza/c8-gost.spec.ts` › Back zatvara Sjedni za stol. otvoren s oglasa i ostaje na oglasu,… (#142) |

## Profil

| Tok | Uloga | Test |
| --- | --- | --- |
| Dodaj sliku, izrez (zum) i Spremi; slika na Moj profil, u Moje ekipe i na stranici ekipe | igrač | `profil/c9-slika.spec.ts` › Dodaj sliku: odabrana slika prolazi kroz rezanje i Spremi, a vidi se na… |
| Odustani u izrezu; igrač sam miče sliku (i iz Mojih ekipa odmah, #80) | igrač | `profil/c9-slika.spec.ts` › Odustani u Pomakni i zumiraj čuva sliku; Makni sliku u… |
| Nova slika u Moje ekipe odmah (#80) | igrač | `profil/c9-slika.spec.ts` › nova slika se odmah vidi u Mojim ekipama, kao na avataru… |
| Tko vidi sliku · Svi / Ja i suigrači / Samo ja | igrač, suigrač, drugi igrač, gost | `profil/c9-privatnost.spec.ts` › Tko vidi sliku · Svi…; › · Ja i suigrači…; › · Samo ja… |
| Moj profil: Mobitel | igrač | `profil/c9-podaci.spec.ts` › Mobitel: prekratak broj se ne može spremiti, 091 234 5678… |
| Moj profil: Datum rođenja | igrač | `profil/c9-podaci.spec.ts` › Datum rođenja: dan u budućnosti ili prije 1900. se ne može spremiti, pravi se sprema… |
| Moj profil: uređivanje s otvorenom tipkovnicom (polje i Spremi na ekranu) | igrač | `profil/c9-podaci.spec.ts` › Mobitel, Korisničko ime, Datum rođenja: s otvorenom tipkovnicom polje i Spremi… (#36) |
| Ekipa i Igrač (admin, mobitel): Dodaj igrača, Dodaj u ligu i Dodaj u ekipu s otvorenom tipkovnicom pomaknu se gore, polje i prvi rezultat s Dodaj su iznad tipkovnice (#137) | admin | `profil/c9-dodaj-tipkovnica.spec.ts` › Ekipa (admin, mobitel): s otvorenom tipkovnicom Dodaj igrača i Dodaj u ligu…; › Igrač (admin, mobitel): s otvorenom tipkovnicom Dodaj u ekipu… |
| Moj profil: Pušač | igrač | `profil/c9-podaci.spec.ts` › Pušač: prekidač se sprema čim se prebaci, kao odgovor na Pušiš li?, i… |
| Moj profil: Moja natjecanja, zadnjih 5 (najnovije prvo, s mjestom), Prikaži sve (N) otvara ostala na istom mjestu | igrač | `profil/c9-moja-natjecanja.spec.ts` › Moja natjecanja: zadnjih 5 po redu od najnovijeg, a Prikaži sve… |
| Moj profil: Moje ekipe | igrač | `profil/c9-podaci.spec.ts` › Moje ekipe: igračeve ekipe s igračima, svaka otvara stranicu ekipe;… |
| Izađi iz ekipe na Igračima svoje ekipe (pita prije, ekipa nestaje iz Mojih ekipa); suigrača igrač ne može maknuti (#119) | igrač | `profil/c9-izadi-iz-ekipe.spec.ts` › Izađi iz ekipe: igrač sam izlazi iz svoje ekipe… |
| Stranica ekipe (redizajn, STATISTIKA_PLAN.md paket 0): plava kartica s pločicama, boksovi Igrači · Moja natjecanja · Moje partije; Moja natjecanja s pretragom i Lige / Turniri | igrač | `profil/c9-ekipa-redizajn.spec.ts` › Moja ekipa: kartica, boksovi, Moja natjecanja s pretragom… |
| Moje partije ekipe: večer lige s prva dva stola, Još N partija otvara ostale (O71) | igrač | `profil/c9-ekipa-redizajn.spec.ts` › Moje partije: večer lige pokazuje prva dva stola… |
| Bedževi: pobjednik turnira ima bedž na kartici, dodir otvara Bedževe s tim turnirom (O92); na računalu kartice | igrač | `profil/c9-ekipa-redizajn.spec.ts` › Bedževi: pobjednik završenog turnira…; `profil/c9-ekipa-redizajn.racunalo.spec.ts` › Bedževi na računalu… |
| Stranica ekipe (admin, mobitel): kartica EKIPA s četiri retka ispod koje su adminske kartice, Igrači otvara popis s Dodaj igrača (#156) | admin | `profil/c9-ekipa-admin.spec.ts` › Ekipa (admin, mobitel): kartica EKIPA ima sva četiri retka… |
| Red bedževa na kartici ekipe: prvo trofeji pa postignuća, četiri i +N, bez trofeja samo postignuća (DECISIONS 212) | igrač | `profil/c9-ekipa-redizajn.spec.ts` › Red bedževa na kartici… |
| Vi protiv njih na tuđoj ekipi: redak za moju ekipu otvara samo partije protiv nje, Sve partije vraća sve (O68) | igrač | `profil/c9-ekipa-redizajn.spec.ts` › Vi protiv njih: na tuđoj ekipi… |
| Ekipa na računalu: kartica, pa Igrači, Moja natjecanja i Moje partije jedno do drugog (O91) | igrač | `profil/c9-ekipa-redizajn.racunalo.spec.ts` › Ekipa na računalu: kartica, pa Igrači… |
| Statistika ekipe (paket 1; plavi brojač i bez "u N partija", DECISIONS 206): boks Statistika, šest sekcija zatvorenih sa sažetkom, Rezultati iz baze, forma otvara stol, Adut s grafom hrabrosti | igrač | `profil/c9-statistika.spec.ts` › Statistika: boks na ekipi otvara plavi brojač ekipe i šest sekcija… |
| Statistika ispod 20 partija s igrama: samo Rezultati i koliko još treba, boks kaže "Statistika nakon 20 partija · još N" (O60) | igrač | `profil/c9-statistika.spec.ts` › Statistika ispod 20 partija… |
| Statistika na računalu (Zvanja bez zvanja protivnika, DECISIONS 204; plavi brojač u jednom redu, DECISIONS 206): traka ispod kartice otvara stranicu, sve sekcije otvorene (O90) | igrač | `profil/c9-statistika.racunalo.spec.ts` › Statistika na računalu… |
| Statistika ekipe na natjecanju (paket 2): s završenog turnira (plavi brojač, DECISIONS 218; tablica Igra, bez forme) i s večeri lige (samo partije te lige), redak Statistika vodi na stranicu natjecanja s odabranom pilulom Moja ekipa (O77) | igrač | `profil/c9-statistika-natjecanje.spec.ts` › Turnir: igrač čija je ekipa igrala…; › Liga: s večeri lige… |
| "Svi" na turniru (paket 3): igrač bez ekipe na turniru otvara Statistiku sa Završenog, plavi brojač (partije iz baze, DECISIONS 209), bez Postotaka (DECISIONS 211), Top 3 s Cijelim poretkom, bez niza, rekordi otvaraju stol, bez pilula | igrač | `profil/c9-statistika-svi.spec.ts` › Svi na turniru: brojač partija iz baze, bez Postotaka… |
| Pilule u ligi: igrač čija je ekipa igrala ima Moja ekipa i Svi, Svi s najduljim nizom pobjeda (O77); natjecanje koje ne postoji: 404 | igrač | `profil/c9-statistika-svi.spec.ts` › Pilule u ligi… |
| "Svi" na računalu: plavi brojač u jednom redu, Top 3 u mreži, rekordi | igrač | `profil/c9-statistika-svi.racunalo.spec.ts` › Svi na računalu: plavi brojač s pet pločica… |
| Naslov Top 3 kartice otvara i zatvara cijeli poredak, kao Cijeli poredak (DECISIONS 222) | igrač | `profil/c9-statistika-svi.spec.ts` › Naslov Top 3 kartice… |
| Najviše zvanja po partiji u ligi (DECISIONS 215): poredak po partiji, ispod imena partije i ukupno, ekipe s manje od pola partija lige ispod natpisa bez mjesta | igrač | `profil/c9-zvanja-po-partiji.spec.ts` › Najviše zvanja po partiji u ligi… |
| Brzo Natrag dok se Statistika još uvlači: prijelaz se preskoči, drugi ne počinje (DECISIONS 217) | igrač | `profil/c9-brzo-natrag.spec.ts` › Brzo Natrag dok se Statistika još uvlači… |
| Na iPhoneu ekrani opet klize: četiri ekrana, četiri prijelaza (DECISIONS 221) | igrač | `profil/c9-brzo-natrag.spec.ts` › Na iPhoneu ekrani opet klize… |
| Aplikacija s početnog zaslona iPhonea iscrta svaki novi ekran kad klizanje završi, u Safariju ne (DECISIONS 220, 221) | igrač | `profil/c9-ios-pocetni-zaslon.spec.ts` › Aplikacija s početnog zaslona iPhonea… |
| Kuća slavnih (paket 4): redak na Zajednici, brojač po opciji B (partije velikim brojem, pet pločica; DECISIONS 208), sve sekcije zatvorene, Najviše pobjeda se otvara s 10 ekipa redom i sažetkom prvog mjesta, sekcija se otvara i zatvara | igrač | `profil/c9-kuca-slavnih.spec.ts` › Kuća slavnih sa Zajednice: brojač po opciji B… |
| Kuća slavnih: Najviše trofeja po olimpijskom poretku, Top 3 svih vremena s Cijelim poretkom, bez Najbržih (DECISIONS 191), Najviše zvanja (DECISIONS 201) i Rekorda svih vremena (DECISIONS 203) | igrač | `profil/c9-kuca-slavnih.spec.ts` › Najviše trofeja po olimpijskom poretku… |
| Kuća slavnih bez prijave vodi na prijavu | gost | `profil/c9-kuca-slavnih.spec.ts` › gost na Kući slavnih ide na prijavu |
| Postoci (DECISIONS 211): redak na Zajednici otvara ekran; dijeljenja kao u brojaču Kuće slavnih, prolaz i pad čine 100 %, šest redaka zvanja (barem jedno, 20–200) sa „svako N. dijeljenje”, štiglja i kontra štiglja; gost ide na prijavu | igrač, gost | `profil/c9-postoci.spec.ts` › Postoci sa Zajednice… |
| Postoci na računalu: stavka izbornika ispod Kuće slavnih, zvanja lijevo, prolaz aduta i štiglje desno | igrač | `profil/c9-postoci.racunalo.spec.ts` › Postoci na računalu… |
| Kuća slavnih na računalu: stavka izbornika ispod Burze igrača, brojač s pet pločica u jednom redu, sve otvoreno, četiri top 10 liste jedna do druge, bez Rekorda svih vremena | igrač | `profil/c9-kuca-slavnih.racunalo.spec.ts` › Kuća slavnih na računalu… |
| Trofeji igrača (paket 5): igrač pobjedničke ekipe završenog turnira ima zlato među Turnirima, igrač bez ekipe ima karticu s nulama | igrač | `profil/c9-trofeji-igraca.spec.ts` › Trofeji igrača… |
| Trofeji igrača na računalu: u kartici Trofeji su Lige i Turniri jedno do drugog | igrač | `profil/c9-trofeji-igraca.racunalo.spec.ts` › Trofeji igrača na računalu… |
| Postignuća ekipe (paket 6, opcija C): Osvojeno N od 11 s trakom, svih 11 redom, osvojena s ×N vode na stol prvog puta, ostala siva (DECISIONS 210) | igrač | `profil/c9-postignuca.spec.ts` › Postignuća na Bedževima… |
| Postignuća ekipe koja nije odigrala nijednu partiju: Osvojeno 0 od 11, svih 11 sivo | igrač | `profil/c9-postignuca.spec.ts` › ekipa koja nije odigrala nijednu partiju… |
| Odjava s profila | igrač | `profil/c9-podaci.spec.ts` › Odjava: mobitel je odjavljen, profil traži Prijavu, a… |
| Admin: Makni sliku igrača | admin | `profil/c9-admin-slika.spec.ts` › Makni sliku: prvo pita, onda slike… |
| Admin: Zabrani novu sliku | admin, igrač | `profil/c9-admin-slika.spec.ts` › Zabrani novu sliku: slika ostaje, ali igrač ne… |
| Admin (mobitel): Igrači i Ekipe, nova pretraga i novi poredak od vrha popisa (#67); Back s igrača vraća popis gdje je bio | admin | `profil/c9-imenik.spec.ts` › Igrači: nova pretraga, obrisana pretraga i novi redoslijed počinju s vrha popisa (#67); › Ekipe: nova pretraga počinje s vrha…; › Igrači: Natrag sa stranice igrača vraća popis gdje… |
| Admin: Makni sliku sa Zabrani i novu sliku | admin, igrač | `profil/c9-admin-slika.spec.ts` › Makni sliku sa Zabrani i novu sliku: slike nema… |

## Žalbe / prijedlozi (DECISIONS 167, 177)

| Tok | Uloga | Test |
|---|---|---|
| Igrač iz Zajednice (sekcija Javi se adminu) šalje žalbu (bez naslova ne ide), admin je nađe pod Čekaju (red Žalbe na Večeri broji), odgovori; igrač vidi točku na Zajednici i broj na redu, pročita i piše natrag; admin je označi riješenom, igrač je čita bez polja za pisanje | igrač, admin | `zalbe/knjiga-zalbi.spec.ts` › Žalbe / prijedlozi: igrač šalje žalbu, admin odgovara… |
| Admin na računalu: Žalbe u izborniku s brojem, žalba pokraj popisa, odgovor je seli iz Čekaju, zatvaranje; igrač ima svoju stavku Žalbe / prijedlozi u izborniku s brojem novih odgovora | admin, igrač | `zalbe/knjiga-zalbi.racunalo.spec.ts` › Žalbe na računalu: izbornik broji… |

## Nema testa

| Tok | Zašto |
| --- | --- |
| Istek zaključavanja nakon 5 pokušaja (5 min) | rok živi u memoriji servera, nema sata za pomaknuti; pokriva ga `loginLimiting.test.ts` |
| Profilna slika na računalu (PhotoDialog, ispusti datoteku) i Koristi Google sliku | C9 je samo mobitel; Google traži pravi račun |
| Završi meč na organizatorovu stolu | završen meč mijenja rejting, a čišćenje fixturea ga ne vraća; 403 na tuđem stolu je pokriven |
| Moj profil s iOS tipkovnicom (smanji se samo visual viewport; Odjava na dnu se skloni) | headless Chromium ne smanjuje samo visual viewport; Android način pokriva `profil/c9-podaci.spec.ts` (#36) |
| /api/auth/[...nextauth] (GET/POST) | pod `next start` bez AUTH_TRUST_HOST odgovara 500 UntrustedHost |
