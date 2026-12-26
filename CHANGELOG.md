# Changelog

What the commits changed for the people using the app, newest first. The reasons and details are in DECISIONS.md.

## 26.12.2026 · Bela blok: povlačenje bira ekipu, 0 je štiglja

Not on development yet.

### Promijenjeno
- **Upis igre u Bela bloku:** povuci prstom ulijevo za lijevu ekipu, udesno za desnu, bilo gdje na ekranu.
- **0 je štiglja:** kad ekipi koja nije zvala upišeš **0**, ekipa koja je zvala odmah dobije **Štiglju** (252). **X** je poništi.

## 24.12.2026 · Stol tuđeg turnira kaže zašto se ne otvara

On development, not live yet.

### Admin
- **Semafor na mobitelu:** organizator koji otvori stol tuđeg turnira sad vidi „Ovo nije tvoj turnir.”, a ne „Provjeri vezu i pokušaj ponovno.”. Isto za stol koji ne postoji: „Stol ne postoji.”

## 24.12.2026 · Bela blok: bodovi se odbroje nakon upisa

On development, not live yet.

### Promijenjeno
- **Bela blok, bodovnik:** kad spremiš igru, ukupni bodovi se odbroje od starih do novih, a nova igra uklizne na vrh popisa, kao u ligi. Ispravljena igra kratko bljesne, a broj pobjednika zatitra kad se bodovi odbroje. Vrijedi za Mi · Vi i za Ekipe.

### Ispod haube
- **Posjeti Bela bloku:** Vercel Web Analytics broji posjete stranicama Bloka (i gostiju), samo na produkciji. Ostale stranice i brojevi partija i poveznica ne šalju se.

## 24.12.2026 · Skica bez kola kaže isto na mobitelu i računalu

On development, not live yet.

### Admin
- **Skica kola** na večeri s dvije lokacije: kad jedna lokacija još nema kola, i mobitel sad piše „Napravi ih na kartici Novo kolo.”, kao računalo.

## 22.12.2026 · Rejting broji partiju kao i poredak

On development, not live yet.

### Popravljeno
- **Rejting:** partija koju je ispravak ostavio bez pobjednika (nitko nema 1001) više se ne broji kao pobjeda ekipe s više bodova, kao ni u poretku. Partija završena istekom vremena i dalje ide ekipi s više bodova.

## 22.12.2026 · Registracija broji i neuspjele pokušaje

On development, not live yet.

### Promijenjeno
- **Registracija:** nakon 60 pokušaja u sat vremena s iste mreže, i onih sa zauzetim korisničkim imenom ili emailom, piše „Previše registracija s ove mreže. Pokušaj ponovno za sat vremena.”

## 22.12.2026 · Uredi par u Skici kaže koje ekipe nisu tu

On development, not live yet.

### Admin
- **Skica kola · Uredi par / Dodaj stol:** ekipe koje večeras nisu tu imaju uz ime „Nije potvrdila”, „Otišla · 22:10” ili „Nije na popisu večeri” i nalaze se na kraju popisa, iza ekipa koje su tu. Kad odabereš takvu ekipu, prije Spremi piše da se kolo ne može objaviti dok je ona za stolom.
- Crvena poruka iznad Objavi za ekipu koja nije potvrdila dolazak sad kaže „… nije potvrdila dolazak.” umjesto „Nakon što je skica složena, … više nije tu.”

## 21.12.2026 · Provjera turnira samo dok je aplikacija na ekranu

Live since 21.12. (de60cbed).

### Promijenjeno
- **Pitanje „Jesu li … za stolom?” na turniru:** aplikacija provjerava stol samo dok je na ekranu, a čim se vrati na ekran provjeri odmah. Na dan bez tvog turnira provjeri samo kad je otvoriš. Vremena pitanja (5, 10 i 15 minuta) ostaju ista. Baza se tako ne budi cijelu noć zbog zaboravljene kartice ili mobitela u džepu.

## 21.12.2026 · Adut bez „Bodovi igre”

Live since 21.12. (de60cbed).

### Promijenjeno
- **Statistika ekipe · Adut:** nema više redova „Bodovi igre kad zovete” i „Bodovi igre kad ne zovete”. Ostaju Zovete, Prođete, Srušite, Bodovi kad zovete i Bodovi kad ne zovete.

## 21.12.2026 · Slobodan prolaz u Mojim partijama

Live since 21.12. (5d3cad0c).

### Promijenjeno
- **Moje partije** (liga, turnir i stranica ekipe): na popisu su i stolovi slobodnog prolaza (Slobodna runda, Slobodan prolaz u playoffu). U zbroju večeri ili turnira računaju se kao dobiveno kolo bez razlike, kao u poretku. Pločice „partije · P · I” na stranici ekipe ih ne broje, jer partija nije odigrana.

## 21.12.2026 · Ime ekipe na plavoj kartici otvara ekipu

Live since 21.12. (5d3cad0c).

### Promijenjeno
- **Početna · plava kartica** (liga i turnir): dodir na ime tvoje ekipe otvara stranicu ekipe. Ostatak kartice turnira i dalje otvara turnir.

## 21.12.2026 · Admin opet vidi Igrače ekipe na mobitelu

Live since 21.12. (f21d3990).

### Popravljeno
- **Ekipa (admin, mobitel):** kartica **Ekipa** (Statistika, Igrači, Natjecanja, Partije) opet se vidi. Ispod adminskih kartica bila je stisnuta na nulu, pa admin s mobitela nije mogao do popisa igrača (Dodaj igrača, Ukloni iz ekipe).

## 21.12.2026 · Naslov Top 3 otvara cijeli poredak

Live since 21.12. (f21d3990).

### Promijenjeno
- **Statistika lige i turnira · Svi:** dodir na naslov Top 3 kartice (npr. „Najbolji prolaz aduta”) otvara i zatvara cijeli poredak, isto kao gumb „Cijeli poredak” na dnu. Uz naslov je strelica.

## 21.12.2026 · iPhone: klizanje između ekrana se vraća

Live since 21.12. (f21d3990).

### Promijenjeno
- **iPhone i iPad** (Safari i aplikacija s početnog zaslona): ekrani opet klize kao prije. Popravak protiv praznog ekrana u aplikaciji s početnog zaslona ostaje; ekran se ponovno iscrta kad klizanje završi.

## 21.12.2026 · iPhone aplikacija s početnog zaslona bez praznog ekrana

Live since 21.12. (f21d3990).

### Popravljeno
- **Aplikacija s početnog zaslona iPhonea:** nakon promjene ekrana ekran je znao ostati potpuno prazan (i traka na dnu) dok se ne zascrolla. Sad se svaki novi ekran odmah ponovno iscrta. U Safariju se to nije događalo i tamo se ništa ne mijenja.

## 21.12.2026 · iPhone bez klizanja između ekrana

Live since 21.12. (f21d3990).

### Popravljeno
- **iPhone i iPad:** ekrani se mijenjaju odmah, bez animacije klizanja. Na iPhoneu se nakon nje ekran znao smrznuti (prazno dok ne zascrollaš), npr. Natjecanja → Statistika → Natrag. Na Androidu i računalu klizanje ostaje.

## 21.12.2026 · Plavi brojač na statistici turnira

Live since 21.12. (f21d3990).

### Promijenjeno
- **Statistika turnira · Moja ekipa:** na vrhu je sad isti plavi brojač kao na ligi (partije, dijeljenja, štiglje, bodovi, zvanja, sati kartanja) za tvoju ekipu na tom turniru. Rezultati zato više ne ponavljaju partije i ukupne bodove.

## 21.12.2026 · Brzo Natrag bez smrzavanja

Live since 21.12. (f21d3990).

### Popravljeno
- **Mobitel:** kad brzo dodirneš Natrag (ili drugu poveznicu) dok se novi ekran još uvlači, animacija se prekine i odmah se vidi sljedeći ekran. Prije su se dvije animacije znale preklopiti i ekran je na iPhoneu ostao prazan dok se ne zascrolla.

## 21.12.2026 · Admin u ekipi vidi Moja ekipa na statistici

Live since 21.12. (f21d3990).

### Popravljeno
- Na **Statistici lige i turnira** admin koji igra u ekipi sad vidi pilule **Moja ekipa · Svi**, kao i svaki igrač čija je ekipa igrala. Prije ih admin nije dobivao.

## 21.12.2026 · Najviše zvanja po partiji na ligi

Live since 21.12. (f21d3990).

### Promijenjeno
- **Statistika lige · Svi:** popis **Najviše zvanja** je sad **Najviše zvanja po partiji** (npr. 150,4), jer ekipe ne odigraju jednak broj partija. Ispod imena ekipe piše broj partija i ukupno bodova zvanja. Mjesto dobiju ekipe s barem pola partija lige; ostale su u Cijelom poretku ispod natpisa „Manje od pola partija lige”, sivo i bez mjesta. Duga imena ekipa prelaze u drugi red. Na turniru popis ostaje ukupno.

## 21.12.2026 · Rekordi: zvanja natrag, bez dijeljenja

Live since 21.12. (1d6df598).

### Promijenjeno
- U **Rekordima** (ekipa ukupno, na ligi i na turniru, i Rekordi natjecanja) vraćen je redak **Najviše bodova zvanja u partiji**, a maknut **Najviše bodova u dijeljenju**. Ostaju najveća i najtanja pobjeda, najviše bodova zvanja i najviše štiglji u partiji.

## 21.12.2026 · Rekordi bez najviše bodova zvanja

Live since 21.12. (1f00c672).

### Promijenjeno
- **Rekordi** ekipe (ukupno, na ligi i na turniru) i **Rekordi natjecanja** (Statistika lige i turnira) više nemaju redak **Najviše bodova zvanja u partiji**. Ostaju najveća i najtanja pobjeda, najviše štiglji u partiji i najviše bodova u dijeljenju.

## 21.12.2026 · Ime ekipe u adminskim popisima otvara ekipu

Live since 21.12. (75e6397a).

### Admin
- U **Prijavama turnira** (mobitel i računalo, i lista čekanja i Obrisane prijave) i u **Ekipama lige** u Upravljanju ligom (mobitel i računalo) dodir na **ime ekipe** otvara njenu stranicu. Gumbi i prekidači u retku rade kao prije.

## 21.12.2026 · Info ikona kod Zvanja u Bela bloku

Live since 21.12. (75e6397a).

### Promijenjeno
- **Bela blok, nova partija** (Mi · Vi i Ekipe): ispod izbora Zvanja više nema podcrtanog teksta. Uz naslov **Zvanja** je mala **(i)** ikona koja otvara popis zvanja po jačini.

## 21.12.2026 · Red bedževa na kartici ekipe

Live since 21.12. (75e6397a). (DECISIONS 212).

### Igrači
- Na plavoj kartici ekipe uz trofeje su sad i **postignuća**: prvo trofeji, pa postignuća, četiri vidljiva i „+N” za ostale. Ekipa bez trofeja tu vidi svoja postignuća.

### Promijenjeno
- Bedževi na kartici uvijek su jedan red sa strelicom; bez natpisa „N trofeja” i zbroja po bojama. Dodir otvara Bedževe.

## 21.12.2026 · Ekipa na popisu prijavljenih otvara svoju stranicu

Live since 21.12. (75e6397a).

### Igrači
- Na turniru (i završenom) dodir na ekipu u **Prijavljenim ekipama** otvara stranicu te ekipe, na stranici turnira i na cijelom popisu. Gost i dalje vidi samo popis.

### Admin
- Na računalu u **Turnirima** retci **Zadnje prijave**, **Pobjednici** i **Trenutno vode** otvaraju stranicu ekipe.

## 20.12.2026 · Postoci na Zajednici

Live since 21.12. (75e6397a). (DECISIONS 211).

### Igrači
- Na **Zajednici** je novi redak **Postoci** (ispod Kuće slavnih): koliko se često dogodi prolaz i pad aduta, svako zvanje (barem jedno, 20, 50, 100, 150, 200), štiglja i kontra štiglja, preko svih liga i turnira. Uz svaki postotak piše i „svako N. dijeljenje”.

### Promijenjeno
- Sa statistike lige i turnira maknuta je sekcija Postoci; sad su na Zajednici, za sva natjecanja zajedno.

## 20.12.2026 · Plava kartica ekipe kao na canvasu

Live since 21.12. (75e6397a).

### Promijenjeno
- Bedževi na plavoj kartici ekipe i na Bedževima imaju ikone s canvasa: **pehar** za ligu, **medalju na vrpci** za turnir.

## 20.12.2026 · Raspored bez odabira lige

Live since 21.12. (75e6397a).

### Igrači
- **Raspored** više nema pilove za odabir lige gore. Pokazuje ligu na kojoj jesi: onu s čije si kartice ili stranice došao, inače ligu odabranu u izborniku lige, inače svoju (onu sa sljedećom večeri). Iznad naslova piše ime lige i ekipe.
- **Raspored** na pregledu završene večeri lige otvara raspored baš te lige.

## 20.12.2026 · Bedževi: mreža postignuća

Live since 21.12. (75e6397a). (DECISIONS 210).

### Igrači
- Na **Bedževima** ekipe postignuća su mreža svih 11: osvojena u boji (zlatno, srebrno, brončano prema rijetkosti) s ×N, neosvojena sivo. Gore piše **Osvojeno N od 11**. Dodir na osvojeno otvara stol na kojem je prvi put osvojeno.
- Ispravljeno „1 zlata” u **1 zlato** (i srebra, bronce prema broju).

## 20.12.2026 · Statistika lige i turnira: plavi brojač

Live since 21.12. (75e6397a). (DECISIONS 209).

### Promijenjeno
- Statistika lige i turnira počinje istim **plavim brojačem** kao Kuća slavnih: partije velikim brojem, pa dijeljenja, štiglje, bodovi, zvanja i sati kartanja.

## 20.12.2026 · Nadolazeći turniri kao na Natjecanjima

Live since 21.12. (75e6397a). (Korisnik, 20.12.)

### Promijenjeno
- Na stranici turnira koji je u tijeku, završio ili je otkazan, sekcija **Nadolazeći turniri** izgleda kao popis na **Natjecanjima**: jedna kartica s mjesecima, a u svakom retku datumska pločica, ime, vrijeme, broj ekipa i mjesto, te znak stanja (prijavi se, igraš, lista čekanja, zatvoreno). Dodir otvara turnir.

## 20.12.2026 · Plavi brojač: jedna glavna brojka

Live since 21.12. (75e6397a). (DECISIONS 208).

### Promijenjeno
- Plavi brojač u Kući slavnih i u statistici ekipe sad ima **partije velikim brojem**, ispod koliko liga i turnira, a ostalih pet brojki u pločicama s ikonom.
- Sve sekcije statistike su **zatvorene** kad se uđe na stranicu.

## 20.12.2026 · Igrači: gumb Dodaj igrača

Live since 21.12. (75e6397a). (DECISIONS 207).

### Igrači
- Na **Igračima** svoje ekipe umjesto polja za pretragu je plavi gumb **Dodaj igrača**. Dodir otvara pretragu, a **Odustani** je zatvara.

## 20.12.2026 · Statistika ekipe: plavi brojač

Live since 21.12. (75e6397a). (DECISIONS 206).

### Igrači
- Statistika ekipe počinje **plavim brojačem** kao u Kući slavnih, za tu ekipu: koliko liga i turnira, partije, dijeljenja, štiglje, bodovi, zvanja i sati kartanja.

### Promijenjeno
- U statistici više nema natpisa poput „u 26 partija”.
- Iz sekcije **Rezultati** maknuti su retci **Partije** i **Ukupno bodova**: to je sad u plavom brojaču.
- Sažetak sekcije **Adut** je uvijek u jednom retku; na užem ekranu font se malo smanji.

## 20.12.2026 · Statistika ekipe bez zvanja protivnika

Live since 21.12. (75e6397a). (DECISIONS 204).

### Promijenjeno
- U statistici ekipe, u sekciji **Zvanja**, više nema retka **Zvanja protivnika po partiji**.

## 20.12.2026 · Kuća slavnih bez Rekorda svih vremena

Live since 21.12. (75e6397a). (DECISIONS 203).

### Promijenjeno
- Iz **Kuće slavnih** je maknuta sekcija **Rekordi svih vremena**. Rekordi ekipe i rekordi lige i turnira ostaju.

## 20.12.2026 · Kuća slavnih: novi brojač

Live since 21.12. (75e6397a). (DECISIONS 202).

### Promijenjeno
- Brojač na vrhu **Kuće slavnih** je preuređen: gore koliko liga i turnira, pa dva reda po tri brojke (partije, dijeljenja, štiglje; bodovi, zvanja, sati kartanja). Bodovi su skraćeni (npr. **2,3 mil.**), bodovi zvanja su maknuti, a nema ni datuma "od listopada 2025.".

## 20.12.2026 · Kuća slavnih bez Najviše zvanja

Live since 21.12. (75e6397a). (DECISIONS 201).

### Promijenjeno
- Iz **Kuće slavnih** je maknuta lista **Najviše zvanja**: kroz sva natjecanja to je uvijek ekipa s najviše odigranih partija. Na ligi i turniru ostaje.

## 20.12.2026 · Tko miješa: kraći tekst i isti odabir smjera

Live since 21.12. (75e6397a). (DECISIONS 200).

### Promijenjeno
- Ispod **Smjera miješanja** u postavkama nove serije piše samo **Prvi miješa nasumično**, bez redoslijeda igrača.
- Na ekranu **Tko miješa?** smjer se bira istim poljima **Udesno · Ulijevo** kao u postavkama (umjesto malog klizača), a redoslijed se više ne ispisuje ispod stola.

## 20.12.2026 · Nedolazak za stol: 5, 10 i 15 minuta

Live since 21.12. (75e6397a). (DECISIONS 199).

### Promijenjeno
- Na turniru stol na kojem igra nije počela čeka dulje: pitanje **"Jesu li … za stolom?"** dolazi **5 minuta** nakon objave kola (bilo 4), **Ne, nisu došli** radi od **10.** minute (bilo 6), a meč bez igre i bez odgovora **preskače se u 15.** minuti (bilo 10).

## 20.12.2026 · Statistika: zvanja u brojaču, trofeji za sve

Live since 21.12. (75e6397a). (DECISIONS 197).

### Promijenjeno
- Brojač lige, turnira i Kuće slavnih pokazuje **broj pokazanih zvanja** i posebno **bodove zvanja**.
- Kartica **Trofeji kroz ekipe** je na stranici svakog igrača, i kad su sve nule.
- Igraču se trofej ekipe računa tek od kad je u ekipi: novi igrač ne dobiva trofeje osvojene prije njegova ulaska.

## 20.12.2026 · Ispravak rezultata u playoffu

Live since 21.12. (75e6397a). (DECISIONS 205).

### Admin
- Kad ispraviš igru pa stol u playoffu dobije druga ekipa, ispravak sada prolazi dok je sljedeća runda još skica, a skica se sama složi s pravom ekipom. Dosad je bio odbijen s porukom da obrišeš sljedeću rundu, a obrisana skica se odmah vraćala. Kad je sljedeća runda objavljena, nju i dalje prvo obrišeš.

## 20.12.2026 · Playoff s repasažom

Live since 21.12. (75e6397a). (DECISIONS 186, 189, 192, 194, 196, 198).

### Admin
- U **Novi turnir** i **Podaci** Playoff sada može imati **repasaž**: Repasaž Da, cijena, **Repasaž do** (1/8, 1/4, 1/2 ili finale), **Ekstra život** (samo uz Repasaž do finala) i broj partija za svako kolo, s Revanšom. Vremenska simulacija i Pogledaj kostur pokazuju i Repasaž.
- U **Prijavama** je stupac **Repasaž**: ekipi koja ispadne u glavnom kosturu uključiš repasaž kad plati, do objave kola u kojem bi igrala. Crta pokazuje rok, a obavijest javlja da kolo čeka objavu.
- Svako kolo je runda glavnog kostura i runda Repasaža zajedno. Kolo samo od slobodnih prolaza objavi se samo. Kad pobjednik Repasaža dobije **Veliko finale**, turnir je gotov; ako pobjednik glavnog kostura plati ekstra život, turnir se otvara i igra se **Revanš**.
- Ako Revanš isključiš prije objave, turnir je opet gotov i Revanša nema.

### Igrači
- Ekipa koja ispadne vidi koliko repasaž košta i do kada ga može kupiti; na kartici kola piše igra li u glavnom kosturu ili u Repasažu.
- **Kostur** ima Repasaž ispod glavnog kostura, Veliko finale i Revanš; na TV-u je cijeli kostur preko cijelog ekrana.
- Na stranici turnira piše **Playoff s repasažom** i do koje runde se repasaž kupuje. **Konačni poredak**: Veliko finale (ili Revanš), pa po rundi u kojoj je ekipa ispala iz Repasaža, a ekipe bez repasaža na kraju.

## 20.12.2026 · Postignuća ekipe

Live since 21.12. (75e6397a). (DECISIONS 195).

### Igrači
- Na **Bedževima** ekipe, ispod trofeja, su **Postignuća**: Kontra!, Bez riječi, Pregazili, Zid, Dvostruka štiglja, Dvjesto, Pet i Deset zaredom te Sto, Petsto i Tisuću partija. Uz svako piše koliko puta (×N) i kada prvi put. Računaju se sve odigrane partije od listopada 2025.

## 20.12.2026 · Trofeji igrača

Live since 21.12. (75e6397a). (DECISIONS 193).

### Igrači
- Na stranici igrača je kartica **Trofeji kroz ekipe**: koliko zlata, srebra i bronce ima u **ligama** i na **turnirima** s ekipama za koje je igrao. Trofej ekipe računa se igraču koji je za nju odigrao barem jedno kolo tog natjecanja. Igrač bez trofeja nema karticu.

## 20.12.2026 · Bez najbrže partije

Live since 21.12. (75e6397a). (DECISIONS 191).

### Promijenjeno
- Iz statistike je maknuta **najbrža partija**: nema je u rekordima ekipe, natjecanja ni svih vremena, a nema ni liste **Najbrži**. Partija se može odigrati pa naknadno upisati za par minuta, pa njeno vrijeme ništa ne govori. Tempo (minute po partiji) ostaje.

## 20.12.2026 · Upiši igru i tipka Nazad na mobitelu

Live since 21.12. (75e6397a). (issue #154).

### Admin
- Na semaforu stola na mobitelu: ako se u **Upiši igru** vratiš korak unatrag tipkom Nazad mobitela (ili strelicom preglednika), **Spremi** te sad vrati na ploču tog stola s novom igrom, a ne na Dnevni poredak ili dalje.

## 20.12.2026 · Kuća slavnih

Live since 21.12. (75e6397a). (DECISIONS 190).

### Igrači
- Na **Zajednici** je novi redak **Kuća slavnih** (na računalu stavka u izborniku ispod Burze igrača), samo za prijavljene: najbolje ekipe i rekordi svih natjecanja.
- Gore je brojač (partije, dijeljenja, štiglje, bodovi, zvanja, sati kartanja), pa liste **Najviše pobjeda**, **Najbolji % pobjeda** (ekipe sa 100+ partija), **Najviše partija** i **Najviše trofeja** (zlato, pa srebro, pa bronca), **Top 3 svih vremena** s gumbom **Cijeli poredak** i **Rekordi svih vremena**. Na mobitelu se svaka lista otvara dodirom, a u sažetku piše tko je prvi.

### Promijenjeno
- Partija kraća od 5 minuta (upisana naknadno) više ne ulazi u tempo ni u najbržu partiju.

## 20.12.2026 · Statistika lige i turnira za sve

Live since 21.12. (75e6397a). (DECISIONS 188).

### Igrači
- Na završenom turniru i odigranoj večeri lige redak **Statistika** sad otvara **statistiku cijelog natjecanja**, za svakoga: brojač (partije, dijeljenja, štiglje, bodovi, zvanja, sati kartanja), **Postoci** (koliko često ima zvanja, pada, štiglje), **Top 3** liste (najbolji prolaz aduta, najhrabriji, najviše ruše, najviše zvanja i štiglji, najbrži, u ligi i najdulji niz pobjeda) s gumbom **Cijeli poredak** i **rekordi** natjecanja.
- Ako je vaša ekipa igrala, gore su pilule **Moja ekipa · Svi**: Moja ekipa je statistika vaše ekipe na tom natjecanju.

## 19.12.2026 · Playoff se igra (paket 5)

Live since 21.12. (75e6397a). (DECISIONS 184).

### Admin
- **Playoff se sada može odigrati**: u Kolima Složi ždrijeb izvuče kostur, Novi ždrijeb ga izvuče ponovo, a Objavi kolo pokreće turnir. Svaka iduća runda čeka kao skica dok je ne objaviš (ili ide sama uz Iduća kola Automatski).
- Playoff s repasažom još nije dostupan.

## 20.12.2026 · Statistika ekipe na ligi i turniru

Live since 21.12. (75e6397a). (DECISIONS 187).

### Igrači
- Na završenom turniru i odigranoj večeri lige redak **Statistika** više nije „Uskoro”: otvara statistiku vaše ekipe **samo na tom natjecanju**.
- U ligi je to ista statistika kao ukupna, s prosjekom ekipa te lige. Na turniru je kraća: rezultati s mjestom, tablica **Igra** kao u Bela bloku (vi lijevo, prosjek turnira desno), zvanja po vrsti, tempo i rekordi ekipe na turniru.

## 19.12.2026 · Statistika ekipe

Live since 21.12. (75e6397a). (DECISIONS 185).

### Igrači
- Na stranici ekipe prvi je redak **Statistika**: sve što je ekipa odigrala kroz lige i turnire. Šest sekcija se otvara dodirom: **Rezultati** (partije, pobjede – porazi, bodovi, gol razlika, niz i zadnjih 10 partija), **Adut** (koliko zovete, prođete i srušite, bodovi kad zovete i ne zovete, graf hrabrosti), **Zvanja**, **Štiglje**, **Tempo** i **Rekordi ekipe**. Uz svaku brojku je prosjek svih ekipa.
- Adut, zvanja, štiglje, tempo i rekordi vide se kad ekipa ima **20 partija s upisanim igrama**; do tada piše koliko još treba.
- Statistika se računa kad završi turnir ili večer lige, pa partije večeri koja još traje ulaze kad večer završi.

### Računalo
- Ispod kartice ekipe je traka **Statistika** s gumbom Otvori statistiku; na stranici su sve sekcije otvorene u tri stupca.

## 19.12.2026 · Stranica ekipe, redizajn

Live since 21.12. (75e6397a). Prvi korak statistike: stranica ekipe izgleda kao početni ekran završenog natjecanja. (DECISIONS 183).

### Igrači
- Na vrhu ekipe je **plava kartica**: Moja ekipa ili Ekipa, od kada igra, ime i igrači, pa **natjecanja · % pobjeda · trofeji**.
- **Trofeji su bedževi**: prva tri mjesta završenih liga (pehar) i turnira (medalja), u zlatu, srebru i bronci. Do četiri stoje jedan do drugog s imenom, a od pet nadalje složeni su jedan preko drugog. Dodir otvara **Bedževe** sa svim trofejima.
- Ispod kartice su **Igrači**, **Moja natjecanja** i **Moje partije**. Moja natjecanja su sva natjecanja ekipe po godinama s mjestom, pretragom i Lige / Turniri. Moje partije su jedna lista kroz sva natjecanja: po dva stola svake večeri ili turnira, a **Još N partija** otvara ostale.
- Na tuđoj ekipi je **Vi protiv njih**: koliko je partija vaša ekipa dobila i izgubila protiv njih. Dodir otvara samo te partije.
- **Dodaj suigrača** i **Izađi iz ekipe** sada su na **Igračima**.

### Računalo
- Kartica je preko cijele širine, a ispod su Igrači, Moja natjecanja i Moje partije jedno do drugog. Bedževi su stranica s karticama.

## 19.12.2026 · Playoff: nacrtani kostur (paket 4)

Live since 21.12. (75e6397a). (DECISIONS 182).

### Igrači
- Playoff ima pilulu **Kostur**: na Početnoj se vidi cijeli kostur u malom, a **Otvori kostur** ga otvara preko cijelog zaslona.
- Kostur se **povlači prstom i zumira širenjem prstiju** (ili + i −). Gore desno je cijeli kostur s okvirom na dijelu koji gledaš, a **Moja ekipa** vraća na vaš meč. Kostur se i otvara na vašem meču.
- Odigrani mečevi imaju rezultat, meč koji se igra je crven, a mečevi koji dolaze su iscrtkani, s ekipom koja je već prošla ili s „Pobjednik stola 2”.

### Admin
- **Preko cijelog ekrana** (TV) runda playoffa je kostur s tipkama **− i +**: cijeli kostur, runda koja se igra sa susjednima, i samo ta runda u dva stupca (uz svaki meč piše u koji stol iduće runde ide pobjednik). Prikaz prati rundu koja se igra. Vrijedi i za Švicarac + playoff.
- **Poredak** Playoffa dok traje je kostur (povlačenje i zum), a nakon finala konačni poredak.

## 19.12.2026 · Playoff: obrazac i ekrani (paket 3)

Live since 21.12. (75e6397a). Kola Playoffa još se ne mogu složiti (paket 5), pa se Playoff zasad samo napravi. (DECISIONS 181).

### Admin
- U **Novom turniru** format **Playoff** više nije „Uskoro”. Nema Broja kola ni Ekipa u playoffu: u kosturu su sve ekipe koje dođu, najmanje 4. Biraš **Meč za 3. mjesto** (Da/Ne) i partije po rundi (Ranije runde, 1/8, 1/4, 1/2 finala, Finale, Za 3. mjesto). Repasaž za Playoff dolazi kasnije.
- **Vremenska simulacija** pokazuje kostur, kola, stolove, slobodne prolaze i procjenu trajanja za broj ekipa koji upišeš (kreće od broja prijava). **Pogledaj kostur** otvara kostur za taj broj ekipa prije ždrijeba.
- U **Kolima** Playoffa prije ždrijeba vidiš kostur prema ekipama koje su tu i gumb **Složi ždrijeb**. Skica Kola 1 kaže što je ždrijeb dao, a uz Objavi kolo je **Novi ždrijeb**. Slobodan prolaz piše **Slobodan prolaz**.
- **Poredak** Playoffa: dok traje, ekipe koje su još u igri i one koje su ispale po rundi; na kraju konačni poredak u kojem poraženi iz iste runde dijele mjesto. Stol koji je ekipa predala piše **Predaja**.

### Igrači
- **Slobodan prolaz** ima svoju karticu: s kim igrate iduću rundu (pobjednik susjednog stola) i **Čekate 1/2 finala**.
- **Odlazimo** u playoffu (i kod Švicarca + playoff) za stolom znači **predaju meča**: potvrda to kaže, protivnik ide dalje, a vaša ekipa vidi **Predali ste meč**. Između rundi Odlazimo znači da protivnik iduću rundu prolazi bez igre. Ekipa koja je otišla iz playoffa više ne vidi gumb Tu smo · Želimo uskočiti, nego „U playoff se više ne ulazi.”
- Konačni poredak Playoffa: ekipe ispale u istoj rundi **dijele mjesto** (5., 5.), i tako piše i u Natjecanjima.

### Promijenjeno
- Spremi promjene u Podacima za vrijeme playoffa (Švicarac + playoff) više ne javlja da je objavljeno previše kola.

## 19.12.2026 · Bela blok: Tko miješa

Live since 21.12. (75e6397a). (DECISIONS 180).

### Igrači
- Na bodovniku Bela bloka je mali **okrugli stol** između bodova i igara: točka pokazuje **tko miješa**, a strelica tko je **sljedeći**. Uz njega su karte u boji ekipe koja miješa.
- Prvu partiju serije miješa **nasumično** odabrani igrač, a nakon svake igre miješa sljedeći u krugu. Novu partiju počinje igrač **pobjedničke ekipe** koji je sljedeći u krugu.
- Dodir na stol otvara **Tko miješa?**: odabereš mjesto za stolom, a klizačem pri dnu **Udesno** ili **Ulijevo**. U Ekipama to vide oba mobitela.
- U postavkama nove serije (Mi · Vi i Ekipe) biraš **Smjer miješanja**: Udesno (Ja → Desni → Partner → Lijevi) ili Ulijevo.

## 19.12.2026 · Kraj kola s dugim imenom ekipe

Live since 21.12. (75e6397a). (fixes #47)

### Igrači i admin
- Na **Kraju kola** dugo ime ekipe više ne gura broj dobivenih mečeva ispod ruba kartice: kartice narastu koliko treba, obje jednako, pa su oba broja cijela i u istoj visini.

## 17.12.2026 · Kolo turnira se objavljuje tek na dan turnira

Live since 18.12. (fc945feb). (DECISIONS 175)

### Admin
- Kolo 1 turnira koji je tek za nekoliko dana možeš **složiti** da vidiš kako izgleda: skica je od svih prijavljenih ekipa. **Objavi kolo** je zaključan do dana turnira, a na skici piše kojeg dana se objavljuje. Na dan turnira složi ponovo, od ekipa koje potvrde dolazak.

## 17.12.2026 · Turnir s playoffom: kola, poredak i repasaž za organizatora i igrače

Live since 18.12. (fc945feb). (DECISIONS 168, 169, 170, 171, 172, 174).

### Igrači
- Na **Početnoj** turnir s playoffom ima **Glavnu** i **Repasaž** (ili Poredak bez repasaža) i sva kola po imenu (Kolo 1, 1/2 finala, Finale). Otvara se poredak u kojem je tvoja ekipa.
- Kartica stola kaže gdje igrate: **Kolo 3/4 · Glavna**, **Kolo 3/4 · Repasaž** ili **1/2 finala · do 2 pobjede**. Između kola piše što slijedi: **Kolo 3 uskoro**, **Playoff uskoro**, **Finale uskoro** ili **Za 3. mjesto uskoro**.
- Kad ekipa ispadne iz Glavne, kartica **Ispali iz Glavne** kaže na kojem ste mjestu, koliko košta repasaž i do kada ga možete platiti organizatoru. Nema gumba Odlazimo, a nema ga ni u playoffu.
- Ekipe koje su ispale i nisu platile repasaž ne vide se u poretku drugih igrača dok turnir traje. Crvena crta i dalje kaže koliko ih je ispalo.
- Stol playoffa pokazuje dobivene partije i bodove partije koja se igra (**Stol 1 · 2. partija**), bez razlike.
- Kad je turnir za ekipu gotov, dolazi **Kraj turnira**: **Niste u playoffu**, **Ispali u 1/4 finala** ili mjesto nakon finala.
- Kad protivnik ne dođe za stol playoffa, pitanje i potvrda kažu rundu (**1/2 finala · Stol 2**, **Čekate Finale**). Ekipa koja nije došla ne igra dalje, ni za 3. mjesto: njezin protivnik u toj rundi prolazi bez igre. Na stranici turnira između stolova piše isto što i na Početnoj, a u playoffu nema gumba Odlazimo.

### Admin
- Turnir **Švicarac + playoff** se vodi do kraja: nakon svakog kola od 2. zadnji iz **Glavne** ispadaju, ekipe koje plate repasaž igraju u **Repasažu**, a nakon zadnjeg kola slaže se **playoff** (1/2 finala, Finale i za 3. mjesto). Organizator ga pokreće kao i obični Švicarac: **Složi Kolo 1**.
- U **Kolima** uz svako kolo piše koliko ekipa ispada (**ispada 4**, nakon kola **ispalo 4**), a uz rundu playoffa koliko stolova i do koliko pobjeda. Stol playoffa pokazuje **partije** (npr. 2 : 1), a dok se igra koja je partija i njezine bodove. Parovi playoffa se ne mijenjaju.
- **Poredak** ima **Glavnu** i **Repasaž**. U Glavnoj crvena crta stoji iznad ekipa koje ispadaju (**Ispadaju nakon Kola 3**, a kad kolo završi **Ispali nakon Kola 3**), u Repasažu plava crta iznad ekipa koje idu u playoff.
- U **Prijavama** uz svaku ekipu piše gdje je (Glavna, Ispali nakon Kola 2, Repasaž od Kola 3). Kad ekipa ispadne i plati, uključi joj **Repasaž**: već iduće kolo igra u Repasažu. Kad se to kolo objavi, prekidač se zaključa. Filtar **Ispali bez repasaža** pokaže tko još nije platio.
- **Kolo preko cijelog ekrana**: kad igra Repasaž, stolovi su u dva stupca, **Glavna** i **Repasaž**, a poredak desno se sam izmjenjuje svakih 10 sekundi (Glavna pa Repasaž). Klik na pilulu odmah pokaže taj poredak. Dugi poredak ide po stranicama.
- Ekipa koja ne dođe za stol playoffa (ili je isključena) u konačnom poretku je ispod ekipa koje su tu rundu odigrale, nakon 1/2 finala četvrta. Finalist je iznimka: i kad ne dođe na finale, ostaje drugi.
- Runda playoffa preko cijelog ekrana je **stablo**: 1/2 finala, Finale i za 3. mjesto, sa stolom koji se igra, partijama i ekipama koje su već prošle.

## 18.12.2026 · Obriši ekipu

Live since 18.12. (fc945feb).

### Admin
- **Obriši ekipu** za ekipu koja samo ima stol u skici ili u kolu koje još nije počelo više ne kaže "Ekipa je već igrala", nego "Ekipa je za stolom u skici ili u kolu koje još nije odigrano. Makni je sa stola ili obriši to kolo, pa obriši ekipu." (#42)

## 17.12.2026 · Žalbe / prijedlozi i Pitanja zajedno

Live since 18.12. (bfb60b45). (DECISIONS 177)

### Igrači
- Na dnu **Zajednice** je sekcija **Javi se adminu** ("Žalbe, prijedlozi i pitanja za lige i turnire") s dva reda: prvo **Žalbe / prijedlozi** (s prijavom), pa **Pitanja** (svi, i bez prijave).
- Knjiga žalbi se sada zove **Žalbe / prijedlozi**, i na računalu u izborniku.

### Admin
- Žalbe se i kod admina zovu **Žalbe / prijedlozi** (red na Večeri, stranica i stavka u izborniku).

## 17.12.2026 · Pitanja na Zajednici

Live since 18.12. (bfb60b45).

### Igrači
- Na **Zajednici** je ispod popisa nova kartica **Pitanja** (vide je svi, i bez prijave). Dodir je otvori: "Za sve upite pošaljite WhatsApp poruku ili nazovite.", ime **Lovro Krčelić**, broj i gumbi **Nazovi** i **WhatsApp**.

## 17.12.2026 · Završeno natjecanje i Moje partije

Live since 18.12. (bfb60b45). (DECISIONS 176)

### Igrači
- **Završeni turnir** ima novi početni ekran: gore plava kartica **Vaš turnir** (mjesto, pobjede, porazi, razlika i promjena rejtinga) ako je tvoja ekipa igrala, inače **Pobjednik** s drugim i trećim. Ispod su kartice **Poredak turnira**, **Rezultati kola**, **Moje partije**, **Statistika**, **Ekipe** i mjesto igranja s kartom. Gore desno je **Podijeli**.
- Večer lige u **Natjecanja · Završeno** (i u Moja natjecanja na profilu) sada otvara pregled te večeri, a ne odmah Dnevni poredak. Gore je **Vaša večer** (mjesto, P-N-I, razlika, mjesto u ukupnom poretku) ili **Pobjednik večeri**, a ispod kartice **Ukupni poredak**, **Okupljanja**, **Statistika**, **Moje partije**, **Ekipe** i **Raspored**. Kad je liga gotova, Ukupni poredak je konačni, a Raspored pokazuje sve večeri.
- Novi ekran **Moje partije**: sve partije tvoje ekipe, po okupljanjima (najnovije gore), svaka kao stol s oznakom POBJEDA, PORAZ ili NERIJEŠENO. U ligi je dostupan uvijek kad je liga tvoja.
- **Statistika** je na popisu, ali je siva s oznakom USKORO i još se ne otvara.

## 17.12.2026 · Knjiga žalbi

Live since 17.12. (136408b7). (DECISIONS 167)

### Igrači
- Na **Zajednici** je zadnji red **Knjiga žalbi**: tu šalješ žalbu adminu (naslov i tekst) i dopisuješ se s njim dok je ne zatvori. Žalbe vidiš samo ti i admin.
- Kad admin odgovori, kartica **Zajednica** dobije crvenu točku, a red Knjiga žalbi broj novih odgovora, dok odgovor ne otvoriš.
- Riješenu žalbu možeš čitati, ali ne i pisati u nju; za novo pitanje otvoriš novu žalbu. Na računalu je Knjiga žalbi u izborniku.

### Admin
- Nove **Žalbe**: na mobitelu red na **Večeri** (iznad Bilješki lige), na računalu stavka u izborniku pod Admin, obje s brojem žalbi koje čekaju odgovor. Kartice **Čekaju**, **Odgovorene** i **Riješene**; odgovaraš u žalbi i zatvaraš je s **Označi kao riješenu**. Na računalu je žalba otvorena pokraj popisa.

## 17.12.2026 · Natjecanja: dan u tjednu i veća imena

Live since 17.12. (136408b7). (DECISIONS 166)

### Igrači
- U **Natjecanjima** kartica datuma je veća i na vrhu ima dan u tjednu (PON, UTO … NED), plavo za turnir i zeleno za večer lige. Isto na Karti i u **Moja natjecanja** na profilu.
- Dugo ime natjecanja ide u dva retka istom veličinom slova, umjesto u dva sitna retka.

## 17.12.2026 · Moja natjecanja na profilu

Live since 17.12. (93a258d9).

### Igrači
- **Moj profil** ima novu sekciju **Moja natjecanja**, ispod Moje ekipe: završeni turniri i večeri lige koje je tvoja ekipa igrala, po mjesecima i najnovije prvo, s tvojim mjestom (prva tri s medaljom), isto kao u **Natjecanja · Završeno**. Otkazani turniri i večeri koje nisi igrao nisu na popisu. Vidi se zadnjih 5, a **Prikaži sve** ispod otvara ostala.

## 17.12.2026 · Ukupni poredak u Dnevnom poretku lige

Live since 17.12. (93a258d9). (DECISIONS 165)

### Igrači
- **Dnevni poredak** lige ima novu prvu karticu **Ukupni poredak**, na svakoj večeri: tko otvori večer iz Natjecanja, i igrač koji nije u ligi, odmah vidi i poredak cijele sezone. Otvara se i dalje Tablica okupljanja.
- Strelice datuma pomiču i Ukupni poredak: kartica ostaje otvorena i pokazuje poredak kakav je bio nakon te večeri, s promjenom mjesta (+/−) od večeri prije, na svakoj večeri osim prve, i na zadnjoj večeri lige koja je završila.

## 17.12.2026 · Nagrade: jedno polje po mjestu

Live since 17.12. (93a258d9). (DECISIONS 164)

### Admin
- U **Novom turniru** i **Podacima** svako mjesto ima jedno polje za nagrade umjesto dva. **Enter** prelazi u novi red za sljedeću nagradu, a dug tekst se lomi u novi red i polje raste prema dolje, pa nema pomicanja lijevo-desno. Spremljeni turniri otvaraju se s nagradama mjesta u tom jednom polju, svaka u svom redu.

### Igrači
- Na kartici **Nagrade** sve nagrade su istim crnim slovima, jedna ispod druge; nema više sivog teksta ispod.

## 17.12.2026 · Večer lige ne piše „Sezona je završila” dok se učitava

Live since 17.12. (93a258d9). (fixes #39)

### Admin
- Na **Večeri lige** (mobitel) redak ispod naslova ostaje prazan dok se večeri, stolovi i kola učitavaju, umjesto da na sporoj vezi najprije piše „Sezona je završila” i broj ekipa lige. Kartica večeri čeka i na večeri lige, pa ne kaže „Nema više večeri” prije vremena.

## 16.12.2026 · Nagrade turnira jedna ispod druge

Live since 17.12. (93a258d9). (DECISIONS 163)

### Igrači
- Otvorena kartica **Nagrade** na turniru prikazuje svaku nagradu u svom redu, kao popis s točkicom: najprije nagrade za mjesto (podebljano), ispod njih ostale iz opisa. Nagrade napisane u jednom retku („300 € + pehar”, „Pehar, medalje”, „i medalje”) aplikacija sama rastavi u redove.
- Zatvorena kartica, kad se nagrade ne mogu kratko nabrojati, kaže koliko ih je („12 nagrada · prva četiri mjesta”) umjesto dugog niza u dva retka.

### Admin
- U **Novom turniru** i **Podacima** polje opisa nagrade ima više redaka: svaku dodatnu nagradu za to mjesto upiši u novi red.

## 16.12.2026 · Back zatvara Sjedni za stol.

Live since 17.12. (93a258d9). (fixes #142)

### Igrači
- Posjetitelju bez prijave tipka **Natrag** na mobitelu zatvara **Sjedni za stol.** i ostavlja ga na stranici (oglas na Burzi, turnir, Blok), kao kod svih drugih ploča. Ploča više ne ostaje otvorena preko Burze nakon što izađe s oglasa.

## 16.12.2026 · Gumb Prijavi se da vidiš broj u oglasu

Live since 17.12. (93a258d9). (fixes #143)

### Igrači
- Posjetitelj bez prijave koji otvori oglas na **Burzi** opet vidi gumb **Prijavi se da vidiš broj** pune visine, kao Nazovi i WhatsApp; bio je stisnut na tanku traku.

## 15.12.2026 · Ispravljen datum turnira ga opet otvara

Live since 15.12. (0710cd2b). (DECISIONS 162).

### Admin
- Turnir spremljen s datumom koji je već prošao odmah dobije **Potvrda dolaska zatvorena** i zatvorene prijave. Kad u **Podacima** ispraviš datum ili Početak u budućnost (prije Kola 1), turnir se opet otvori: prijave su otvorene, a potvrda dolaska kreće na novi dan.
- Ekipe koje su zbog toga postale neaktivne opet igraju, a lista čekanja je opet po redu prijave. Na novi datum ekipe opet potvrđuju dolazak; ako si samo pomaknuo Početak istog dana, potvrđene ekipe ostaju potvrđene.

## 15.12.2026 · Šansa za playoff u Kako će teći

Live since 15.12. (0710cd2b). (DECISIONS 161).

### Admin
- U **Novom turniru** na računalu, u **Kako će teći**, uz svako kolo u kojem se ispada piše **šansa za playoff** ekipe koja tada ispadne i plati repasaž, npr. **−8 · 32 %**. To je procjena: sve ekipe jednako jake, a repasaž kupi pola ispalih.

## 14.12.2026 · Turnir s playoffom i repasažom

Live since 14.12. (8f3a92f5). (DECISIONS 157, 158, 159).

### Igrači
- Turnir može biti **Švicarac + playoff**. Na stranici turnira u **O turniru** piše npr. **9 kola švicarca + playoff 16**, a ispod **Od 2. kola ispadaju zadnji · repasaž za ispale**. Uz repasaž je i redak **Repasaž 10 € po ekipi** (kupuje se na turniru, kod organizatora).
- Na takav turnir ekipa se prijavljuje kao i na svaki drugi.

### Admin
- U **Novom turniru** i **Podacima** biraš **format**: Švicarac ili Švicarac + playoff (Grupe + playoff i Playoff dolaze kasnije).
- Uz Švicarac + playoff biraš **Ekipa u playoffu** (4, 8, 16, 32), **Repasaž** Da/Ne s **cijenom po ekipi** i **broj partija** za svaku rundu playoffa i za 3. mjesto.
- **Trajanje turnira** pokaže koliko turnir traje i kad otprilike završava. Na računalu desno **Kako će teći** pokaže koliko ekipa ispada po kolu.
- Uz playoff **Prijave tijekom cijelog turnira** nisu moguće, a uz repasaž ni **Automatska kola**.
- Kad počne Kolo 1, format, playoff i repasaž se više ne mijenjaju.
- Igrati se još ne može: **Složi Kolo 1** takvog turnira još ne radi, dolazi u idućem dijelu.

## 14.12.2026 · Kotizacija po ekipi

Live since 14.12. (8f3a92f5). (DECISIONS 156).

### Igrači
- Kotizacija turnira je sada **po ekipi**: na stranici turnira piše **Kotizacija 40 € po ekipi**. Iznosi postojećih turnira su udvostručeni, pa ekipa plaća isto kao dosad (20 € po igraču = 40 € po ekipi).

### Admin
- U **Novom turniru** i **Podacima** polje je **Kotizacija po ekipi · €**: upiši koliko plaća cijela ekipa.

## 14.12.2026 · Objašnjenja stupaca u Novom kolu

Live since 14.12. (6ffc613c). (DECISIONS 155).

### Admin
- Na računalu objašnjenje ispod **Bilješki** u Novom kolu više ne stoji. Sad je ikona **(i)** uz naslove stupaca **Popis večeri**, **Dolazak** i **Akcija**, a tekst se pokaže kad mišem dođeš na nju.

## 14.12.2026 · Prije okupljanja čeka samo dolazak

Live since 14.12. (ffb2a9a7). (DECISIONS 154).

### Admin
- Prije okupljanja **Novo kolo** više nije zaključano preko cijelog ekrana. Napomena na vrhu kaže kad je okupljanje, **Potvrdi dolazak** je onemogućen, a **popis večeri** (Dodaj, Makni) i postavke (Kola, Prozor, Pušački stolovi) uređuješ već sada i ostaju za tu večer.
- **Kreiraj kolo** prije okupljanja otvori prozor koji kaže kad se kolo može kreirati, s gumbima **Odustani** i **Otvori Datume**.
- Na mobitelu kartica **Novo kolo** kaže **sri 16. 12. · okupljanje u 18:45**.

## 14.12.2026 · Novo kolo se otvara s okupljanjem

Live since 14.12. (2e75b35e). (DECISIONS 153).

### Admin
- **Novo kolo** se otvara s okupljanjem večeri. Prije toga preko cijelog ekrana piše kad se otvara (**Okupljanje u 18:30**), a ispod se ništa ne može stisnuti: ni **Potvrdi dolazak**, ni **Dodaj**/**Makni**, ni **Kreiraj kolo**. Treba ranije? Pomakni okupljanje u **Datumima** (gumb **Otvori Datume**).
- Na dan kad liga ne igra Novo kolo pokazuje **sljedeću večer** iz Datuma, s njezinim popisom: za večer top 15 vidiš tih 15 ekipa, ne sve ekipe lige.
- Na mobitelu kartica **Novo kolo** kaže kad se otvara (**sri 16. 12. · otvara se u 18:30**).

## 14.12.2026 · Turnir: množina u porukama

Live since 14.12. (2e75b35e). (issue 34).

### Admin
- Poruke turnira pišu broj kola i ekipa u ispravnoj množini: **Turnir ima 1 kolo**, **Objavljena su već 2 kola**, u **Prijavama** **3 ekipe**.

## 13.12.2026 · Rejting: ime ekipe se vidi

Live since 13.12. (1b7e952c). (issue 20).

### Igrači
- Na **Rejtingu** na mobitelu ime ekipe pod igračem više nije odrezano na tri-četiri slova: redak ide cijelom širinom, a **Privremeno** je na njegovom kraju. Kod privremenog rejtinga na mobitelu užem od 400 px broj kola se vidi u detalju igrača.

## 12.12.2026 · Dodaj s otvorenom tipkovnicom

Live since 13.12. (1b7e952c). (issue 137).

### Admin
- Na stranici ekipe i igrača na mobitelu **Dodaj igrača**, **Dodaj u ligu** i **Dodaj u ekipu** se s otvorenom tipkovnicom pomaknu gore, pa se rezultati s gumbom **Dodaj** vide iznad tipkovnice.

## 11.12.2026 · Novo kolo na mobitelu: tko igra je prvo

Live since 13.12. (1b7e952c). (DECISIONS 152).

### Admin
- **Tko igra večeras** je na vrhu Novog kola, iznad broja kola i prozora.
- Ekipe pod **Ne igra** imaju svoj gumb: **Potvrdi dolazak** ili **Vrati ekipu** stišćeš odmah tamo, bez otvaranja popisa. Naslov kaže koliko ih je (**3 ekipe ne igraju**), a ekipa sa zabranom je zadnja.
- **Promijeni** se sada zove **Sve ekipe**. U njemu je **Makni** tekstualni gumb kao na računalu, da se ne zamijeni s **Potvrdi dolazak**.

## 11.12.2026 · Prijave turnira na mobitelu u jednom tabu

Live since 13.12. (1b7e952c). (DECISIONS 150).

### Admin
- Na mobitelu nema više taba **Čekanje**: **Lista čekanja** je u **Prijavama**, ispod prijavljenih ekipa, a **Obrisane prijave** su na dnu, istim redom kao tablica na računalu.

## 11.12.2026 · Novo kolo na mobitelu kao tablica

Live since 11.12. (60ef89b4). DECISIONS 149.

### Admin
- U **Tko igra večeras?** na mobitelu svaka ekipa pod imenom ima **Dolazak** (**Tu · 18:42**, **Nije potvrdila**, **Otišla · 21:12**) i gumb kao na računalu: **Potvrdi dolazak** → **Otišli** → **Vrati ekipu**. Nema više prekidača.
- **Ne igra** u Novom kolu piše zašto ekipa ne igra (zabrana ili dolazak). To više nisu gumbi: dolazak se mijenja u **Tko igra večeras?**.
- Na večeri samo za odabrane gore piše **Večer samo za odabrane · 16 od 28**, ekipe izvan popisa su jedan redak (**Nisu na popisu večeri: 12 ekipa.**), a u **Tko igra večeras?** su na dnu s gumbom **Dodaj**.
- Kad igra neparan broj ekipa, napomena kaže da jedna dobiva slobodnu rundu.

## 11.12.2026 · Prijave turnira u jednoj tablici

Live since 11.12. (60ef89b4). DECISIONS 148.

### Admin
- Na računalu su **Prijave** turnira jedna tablica: prijavljene ekipe, lista čekanja i obrisane prijave, sa stupcima **Ekipa · Igrači · Prijava · Dolazak · Akcija**, filtrima **Sve / Tu / Nisu tu / Lista čekanja / Obrisane prijave** i pretragom. Nema više taba **Lista čekanja**: tab Prijave pokazuje npr. **16 + 2**.
- **Dolazak** radi kao u ligi: **Tu · 18:42**, **Nije potvrdila** ili **Otišla · 21:12**, a mijenja ga gumb do njega: **Potvrdi dolazak** → **Otišli** → **Vrati ekipu**. Nema više prekidača **Aktivna**, **Označi dolazak** ni **Isključi ekipu**.
- **Otišli** nakon Kola 1 vadi ekipu iz ostalih kola (odigrana ostaju u poretku), a **Vrati ekipu** je vraća.
- Kanta (**Obriši prijavu**) pita prije i šalje ekipu u **Obrisane prijave**, odakle je vraćaš s **Vrati prijavu** (ulazi ako ima mjesta, inače na listu čekanja). Tamo su i ekipe koje su se same odjavile.
- **+** uvrštava ekipu s liste čekanja (broj ekipa se poveća za jedan).
- Na mobitelu ostaju dva popisa, ali s istim gumbom za dolazak, kantom i **Obrisanim prijavama** na dnu Prijava.

### Igrači
- Ako organizator označi da je ekipa otišla nakon kola, igrači to vide na turniru i znaju da ih može vratiti.

## 11.12.2026 · Večer samo za odabrane ekipe

Live since 11.12. (60ef89b4). DECISIONS 147.

### Admin
- U **Datumi → Uredi večer** novi dio **Tko igra ovu večer**: **Sve ekipe lige** (kao dosad) ili **Samo odabrane**. **Odaberi prvih N** uzme prvih N iz Ukupnog poretka, a prekidačem dodaješ ili mičeš pojedinu ekipu. Popis se poslije ne mijenja sam.
- U popisu večeri piše **Igra 16 ekipa** uz takvu večer.
- U **Novom kolu** stupac **Popis večeri**: **Dodaj** i **Makni** mijenjaju popis jednim klikom, i tijekom večeri (vrijedi od sljedećeg kola). Ekipe izvan popisa su na dnu, bez gumba za dolazak, i imaju svoj filtar **Izvan popisa**. Na mobitelu su među ekipama koje ne igraju kao **Izvan popisa**: dodir ih doda.
- Takva večer igra se na jednoj lokaciji.

### Igrači
- Ekipa koja nije na popisu tu večer ne vidi na Početnoj ni u Rasporedu, nema Tu smo i ne traži zamjenu za nju. U poretku ostaje, a njeni igrači mogu uskočiti kao zamjena drugim ekipama.
- U **Natjecanjima** takva večer ima oznaku **Top 16** i piše **igra 16 ekipa**; ekipi izvan popisa je zaključana (**prijave zatvorene**) i nije pod **Tvoje**.

## 11.12.2026 · Kolo igraju ekipe koje su tu

Live since 11.12. (60ef89b4). DECISIONS 146.

### Admin
- **Novo kolo** na računalu ima tablicu ekipa: **Ekipa · Dolazak · Akcija**, s filtrima **Sve / Tu / Nisu tu / Neaktivne** i pretragom po ekipi ili igraču, a gore brojke **Tu, Nije potvrdilo, Ekipa u ligi, Neaktivne ekipe** i početak večeri.
- **Dolazak** piše **Tu · 18:42**, **Nije potvrdila** ili **Otišla · 21:12**, a mijenja ga samo gumb do njega: **Potvrdi dolazak** → **Otišli** → **Vrati ekipu**.
- Kolo igraju samo ekipe koje su tu, u **svakoj** ligi. U ligi bez vremena početka ti potvrđuješ dolazak. Neaktivna ekipa igra kad je potvrđena.
- Nema više prekidača po ekipi ni **Označi sve**. Na mobitelu **Tko igra večeras?** kreće od 0: uključiš ekipu kad dođe, isključiš kad ode.

### Changed
- Ako ekipa koja nije tu ipak dođe do kreiranja kola (npr. drugi admin ju je u međuvremenu označio Otišli), kolo se ne kreira i poruka kaže koja ekipa nije tu.
- Ekipa sa zabranom ne igra ni ako je potvrdila dolazak prije zabrane: u Novom kolu piše **Nije potvrdila**, a **Potvrdi dolazak** je za nju isključen.

## 11.12.2026 · Zabrana i Neaktivna uz ime ekipe

Live since 11.12. (60ef89b4). DECISIONS 145.

### Admin
- Uz ime ekipe na svim popisima ekipa stoji oznaka **Zabrana · datum** (ili **trajno**) ako ekipa ili njen igrač ima zabranu, a inače **Neaktivna** ako je ekipa neaktivna u ligi. Kad vrijedi oboje, piše Zabrana.
- Oznaka je u **Novom kolu**, **Podjeli**, **Ekipama lige** te u **Prijavama** i **Listi čekanja** turnira, na računalu i mobitelu.

## 11.12.2026 · Ručni unos sprema 1100 : 0 bez upisivanja nule

Live since 11.12. (60ef89b4). #132.

### Admin
- U **Ručnom unosu** prazno polje vrijedi 0, kao što i piše u njemu: nakon 1100 jednoj ekipi **Spremi igru** odmah sprema 1100 : 0, bez upisivanja nule drugoj ekipi.

## 10.12.2026 · Dvostruki dodir na semaforu ne izbacuje admina sa stola

Live since 11.12. (60ef89b4). #131.

### Admin
- Na sporom Wi-Fiju lokala dvostruki dodir na **Dalje** ili **Nema zvanja** kod Upiši igru više ne broji dva koraka: **Spremi** vraća na ploču tog stola, a ne na Dnevni poredak ili van aplikacije.

## 10.12.2026 · Ograničenje zahtjeva ne blokira duge večeri

Live since 11.12. (60ef89b4). 20c11202 (#4).

### Promijenjeno
- Igrači na istom Wi-Fiju lokala više ne dobivaju **Previše zahtjeva** nakon duge večeri: brojač kreće ispočetka svake minute, a ne tek nakon minute tišine.

## 09.12.2026 · Blok nudi instalaciju aplikacije

Live since 09.12. (f4c9abb9).

### Igrači
- Otvoren u pregledniku na mobitelu, **Blok** sad nudi da se aplikacija doda na početni zaslon, isto kao Početna. **Nastavi u pregledniku** ga skloni na tjedan dana, i na Bloku i na Početnoj.

## 09.12.2026 · Blok · Izreka dana s velikom bojom u kutu

Live since 09.12. (430cee7f). DECISIONS 144.

### Igrači
- **Izreka dana** na Bloku je niža kartica (141 px umjesto najmanje 180): izreka gore, ime autora ispod nje, a **velika slika boje** (herc, karo, pik, tref) zakrenuta strši iz donjeg desnog kuta.
- Izreka ide **manjim slovima što je dulja**, pa je kartica uvijek iste visine, bilo da je izreka kratka ili puna.
- Kad autor isključi **Prikaži moj username**, ispod izreke piše **@anonimni igrač**.
- **Nova izreka** prima najviše **80 znakova** (bilo je 120), a **Ovako će izgledati** pokazuje točno onu karticu koju će svi vidjeti na Bloku.

## 08.12.2026 · Kartice na Početnoj jednako visoke bez obzira na dužinu imena

Live since 09.12. (430cee7f). DECISIONS 143.

### Igrači
- **Ime lige ili turnira** na plavim karticama Početne uvijek ima mjesta za dva retka. Kratko ime stoji u sredini tog mjesta, pa su dvije kartice jednako visoke i kad jedno ime ide u dva retka, a drugo stane u jedan.
- Predugo ime ide malo manjim slovima, a ako ni tako ne stane u dva retka, završava s "…".
- Kvačice i crtice na velikim slovima (Č, Ć, Š, Ž) u imenu više nisu odrezane na vrhu.

## 08.12.2026 · Natjecanja · Oznake bez teksta

Live since 09.12. (430cee7f). DECISIONS 142.

### Igrači
- Oznaka desno u retku **Natjecanja** više nema teksta: mjesto ekipe piše **#37**, a za prva tri mjesta **medalja i broj** (1, 2, 3), s obrubom i brojem u boji medalje (zlatna, srebrna, brončana). **Stol** je ikona stola s brojem.
- **Prijavi, Čekanje, Zatvoreno, Igraš, Prati, Rezultati i Otkazano** su samo ikona u krugu, pa ime natjecanja ima više mjesta.

## 08.12.2026 · Natjecanja · Duga imena natjecanja

Live since 09.12. (430cee7f). DECISIONS 141.

### Igrači
- **Dugo ime turnira ili lige** na Natjecanjima više ne ide u dva ili tri retka pune veličine: prvo malo manjim slovima, a ako ni tako ne stane, sitnim slovima u dva retka, kao dugo ime ekipe.
- **Redak ispod imena** (vrijeme, ekipe, mjesto) uvijek je jedan redak: malo manjim slovima, a ako ni tako ne stane, završava s "…".

## 08.12.2026 · Blok · Upis igre koristi cijeli ekran

Live since 08.12. (df45284e). DECISIONS 140.

### Igrači
- **Upis igre** više ne ostavlja prazan prostor iznad Nazad · Spremi: gdje ekran ima mjesta, **kartice strana, razmaci između dijelova i tipke** malo su veći, a razmak iznad Nazad · Spremi jednak je ostalim razmacima.
- U **pregledniku na mobitelu** Upis igre više ne lista ni kad su trake preglednika smanjene.

## 08.12.2026 · Turniri · kartica turnira u tijeku samo ekipama koje igraju

Live since 08.12. (dd34bcb0). DECISIONS 139.

### Igrači
- Na kartici **Turniri** kartica "STOL ? · Kolo n uskoro" sad vidi samo ekipa koja još igra turnir. Isključena ekipa, ekipa koja nije potvrdila dolazak ili je otišla, i ekipa koja je odigrala zadnje kolo vide sljedeći turnir (ili "Nema nadolazećih turnira"). Turnir u tijeku je i dalje u retku Uživo.

## 08.12.2026 · Blok · Dugo ime ekipe na ekranu pobjede

Live since 08.12. (dd34bcb0). DECISIONS 138.

### Igrači
- **Dugo ime ekipe na ekranu pobjede** u Bloku više ne ide u dva retka pune veličine: prvo malo manjim slovima, a ako ni tako ne stane, sitnim slovima (do dva retka). Isto na kartici u Podijeli rezultat i na javnoj stranici rezultata. Kratko ime je kao prije.

## 08.12.2026 · Igrač maknut iz ekipe dovršava večerašnji stol

Live since 08.12. (dd34bcb0). #124.

### Igrači
- Igrač kojeg admin makne iz ekipe (ili koji sam izađe iz nje) dok igra za stolom i dalje **dovršava taj meč**: igra mu se sprema i ploča meča se otvara, umjesto "Ne igraš u ovoj rundi.". Vrijedi samo za otvoreni stol za koji je bio odabran.

## 08.12.2026 · Lokacija u jednom retku, bez sive trake ispod kartica

Live since 08.12. (dd34bcb0). DECISIONS 137.

### Igrači
- **Redak s lokacijom** na karticama Početne više se ne širi: dugo ime mjesta prvo je malo manjim slovima, a ako ni tako ne stane, završava s "…". Nikad ne ide u dva retka.
- Kad na Početnoj ima više kartica (npr. dva turnira), ispod njih više nema sive trake. Sjena se lagano gubi kao ispod jedne kartice.

## 08.12.2026 · Plave kartice na Početnoj kao na canvasu

Live since 08.12. (dd34bcb0). DECISIONS 136.

### Igrači
- **Kraj večeri i Kraj turnira**: kad ekipa odigra zadnje kolo, kartica pokaže **pobjede, neriješene, poraze i razliku** ekipe, **promjenu tvog rejtinga** tog dana (npr. +14) i gumb **Dnevni poredak** ili **Poredak turnira**.
- **Datum** je samo na karticama koje gledaju naprijed (Sljedeća večer, Sljedeći turnir). Na Večeras i Turnir danas ga nema, pa Večeras više ne vodi na Raspored.
- **Kartica turnira** više nema redak s formatom ("5 kola · bez zvanja") iznad imena, a iznad mjesta nema naslova Lokacija.
- **Pozovi društvo** se sad zove **Pozovi ekipu**.
- **Započni igru, Nastavi igru i Kolo n uskoro** nemaju bijeli krug s ikonom. Imaju strelicu desno, koja se vrti dok se igra pokreće. Nastavi igru i Sljedeći stol ne pišu rezultat, samo kolo (Kolo 2/5).
- **Zabrana** u kartici lige: dvije rečenice, "Ekipa ima zabranu do … Za pitanja se javite organizatoru."
- Sve plave kartice su malo manje i jednake: gumbi 46 px, veliki naslov 27 px, ime 28 px.

## 08.12.2026 · Dugo ime ekipe u tri koraka i izvan Bloka

Live since 08.12. (dd34bcb0). DECISIONS 135.

### Igrači
- **Dugo ime ekipe** više nije odrezano s "…": prvo malo manjim slovima u jednom retku, a ako ni tako ne stane, sitnim slovima u dva retka. Kratko ime je kao prije.
- Tako je na **Pregledu stola** i ploči meča, u **Ukupnom i Dnevnom poretku** (i poretku turnira), na **stolovima kola**, na plavim karticama **Započni igru**, **Sljedeći stol** i **Kraj turnira**, u retku ekipe na karticama lige i turnira na **Početnoj**, u **Poretku** na Početnoj dok se igra i na kartici nedovršene partije u **Bloku**.

### Admin i organizator
- Isto na adminovom stolu (mobitel i računalo), u **Tko je zvao** na računalu, u Kolima i poretku turnira.

## 08.12.2026 · Blok · Upis igre stane bez listanja

Live since 08.12. (dd34bcb0). DECISIONS 130, 131, 132, 133, 134.

### Igrači
- **Blok · Upis igre** stane na ekran i na iPhoneu 16 s početnog zaslona, bez listanja: gore više nema retka "Upis igre · 3. igra", kartice ekipa su niže, a brojevi u traci kartice (bodovi igre i zvanja) malo manji. Tipke za bodove su malo veće, a između dijelova ima malo više zraka.
- **Dugo ime ekipe** u kartici i u Tko je zvao: prvo malo manjim slovima u jednom retku, a ako ni tako ne stane, sitnim slovima u dva retka. Dva sitna retka više ne guraju zbroj u traku, a ime se prilagodi i kad se ekran poveća.
- **Kartica ekipe u Upisu igre** je okrenuta: gore su veliki bodovi igre i zvanja u krem pilu, a dolje u traci ukupni zbroj. Kad zvatelj padne, u traci piše **Pad**, a kod štiglje **Štiglja**.
- **Kartice u Upisu igre** su na iPhoneu malo niže, ispod maglice koju iOS stavlja ispod statusne trake. Spuste se samo koliko ima mjesta, pa Upis igre i dalje stane bez listanja.
- **Upis igre stane i na iPhoneu 12 / 13 mini i 11 Pro** s početnog zaslona, bez listanja: ispod Nazad · Spremi više nema duplog razmaka iznad trake za povratak na početni zaslon (#129).
- **Blok · Postavke · Zvanja po jačini**: redak ima samo bodove i ime zvanja, bez sličica karata desno (849b82ca).

## 08.12.2026 · Stolovi uživo: bodovi partije u prvom planu

Live since 08.12. (dd34bcb0). DECISIONS 129.

### Igrači
- **Stol koji se igra** (Dnevni poredak, Početna · Poredak i kola, Poredak turnira): veliki crni brojevi su sad bodovi partije u tijeku (724 : 588), a osvojene partije su manji sivi brojevi (1 : 0).
- **Gotovi stolovi** su kao prije: osvojene partije velike, razlika u bodovima siva.
- **Početna**: tvoj stol više nema oznaku **Vaš stol**; dovoljno je što je kartica označena.

### Admin i organizator
- **Kolo turnira (mobitel) i Kola (računalo)**: stol koji se igra isto pokazuje bodove partije velike, a osvojene partije sive.

## 08.12.2026 · Večer lige: Sljedeća večer vodi na Datume

Live since 08.12. (dd34bcb0). Issue 123.

### Admin
- **Večer lige**: kad liga večeras ne igra, kartica **Sljedeća večer** više ne nudi Novo kolo (ono bi kola stavilo na današnji datum), nego **Datumi**. Na večer lige gumb je i dalje Novo kolo.

## 07.12.2026 · Brojevi se pišu cijeli: 1890, ne 1 890

Live since 08.12. (dd34bcb0). DECISIONS 128.

### Igrači
- **Blok · Pobjeda**: bodovi serije i prednost pišu se kao jedan broj, **1890 bodova +1818**, a ne 1 890 i +1 818. Isto na Ova partija, na slici koju šalje Podijeli i na javnoj stranici rezultata (koja sad piše i "72 boda", ne "72 bodova").
- **Blok · Nedovršena partija** (kartica na vrhu Bloka): bodovi serije isto bez razmaka (i bez točke).

### Admin i organizator
- **Sponzori**: prikazi i otvaranja pišu se cijeli (1210 prikaza), na mobitelu, na računalu i na kartici sponzora.

## 07.12.2026 · Turnir: Pušački stolovi na Skici kola, kao u ligi

Live since 08.12. (dd34bcb0). DECISIONS 127.

### Admin i organizator
- **Novi turnir, Podaci**: nema više polja Pušački stolovi.
- **Skica kola**: ispod stolova je kartica **Pušački stolovi** kao na Novom kolu u ligi: prekidač i gumb za svaki stol. Uključiš je i odabereš stolove; mečevi s najviše pušača odmah sjedaju za njih, a parovi ostaju isti (samo se mijenja za kojim stolom igraju). Turnir pamti odabir za sljedeća kola, i ona koja se slože sama.

## 07.12.2026 · Blok · Pobjeda: gumbi uvijek na ekranu; semafor bez kremaste ploče

Live since 08.12. (dd34bcb0).

### Igrači
- **Blok · Pobjeda**: Gotovo je sad × u gornjem lijevom kutu, a Podijeli ikona u gornjem desnom, uz pehar. Na dnu su Nova serija i Nova partija jednako veliki, kao ostali gumbi u aplikaciji; Nova serija više ne piše 0 : 0. Na kratkom ekranu (preglednik mobitela s trakama) ta dva gumba ostaju prikvačena na dnu, a statistika se lista ispod njih, pa se nijedan gumb više ne skriva.
- **Blok · Ekipe**: na semaforu partije tvoja ekipa više nije obojana kremasto s obrubom; obje ploče su bijele, kao u Mi · Vi.

## 07.12.2026 · Blok · Upis igre: Tko je zvao i strane odmah rade

Live since 08.12. (dd34bcb0). DECISIONS 126.

### Igrači
- **Blok · Upis igre**: Tko je zvao i dvije kartice strana rade odmah; samo su Zvanja i tipkovnica lagano sivi dok ne odabereš tko je zvao.
- **Dodir na karticu strane** prije Tko je zvao odabere tu stranu i kao zvatelja i kao stranu za koju upisuješ; poslije kartica samo mijenja stranu, zvatelj ostaje.
- **Kartice strana** pokazuju ime u dva reda, ukupno za tu igru, a u traci bodove iz karata i zvanja (+20). **Tko je zvao** ima kružić u boji ekipe i cijelo ime ekipe.

## 07.12.2026 · Blok: serija i povijest otvaraju rezultat, Podijeli bez Spremi sliku

Live since 08.12. (dd34bcb0). DECISIONS 125.

### Igrači
- **Blok · Serije**: dodir na seriju više ne kreće novu partiju, nego otvara ekran pobjede njezine zadnje partije (Ova partija · Ukupno, Zvanja, Padovi…), gdje biraš **Nova partija** ili **Nova serija**. Serija s partijom u tijeku i dalje otvara semafor.
- **Blok · Povijest**: dodir na partiju otvara isti ekran pobjede kao kad je završila, sa serijom kakva je bila nakon nje, i s **Nova partija** i **Nova serija**.
- **Podijeli rezultat**: nema više odabira boja ni **Spremi sliku**; ostaju **Pošalji** i **Poveznica**. Na iPhoneu sliku spremaš iz Pošalji → Spremi sliku (u Fotografije).

## 07.12.2026 · Zadnja igra na vrhu semafora

Live since 08.12. (dd34bcb0).

### Igrači
- **Semafor meča, Bela blok**: popis igara počinje zadnjom odigranom igrom, a Igra 1 je na dnu. Broj igre, zbroj i razlika ostaju isti; nova igra se pojavi na vrhu.

### Admin
- **Semafor na mobitelu, Pregled stola**: isti redoslijed, zadnja igra na vrhu. Nakon ispravka popis i dalje pokazuje ispravljenu igru.

## 07.12.2026 · Upis igre stane na mali mobitel (#122)

Live since 08.12. (dd34bcb0).

### Igrači
- **Blok · Upis igre**: na iPhoneu SE i u pregledniku mobitela s trakama cijela igra (Igra, Tko je zvao, Zvanja i tipkovnica do Štiglja · 0 · X) stane iznad Nazad · Spremi, bez listanja. Kućice Igra · Mi / Igra · Vi stoje gore i ne odlaze s ekrana. Na većim mobitelima ništa se ne mijenja.

## 07.12.2026 · Izađi iz ekipe (#119)

Live since 08.12. (dd34bcb0).

### Igrači
- **Ekipa**: igrač sam izlazi iz svoje ekipe gumbom Izađi iz ekipe na dnu stranice ekipe (prvo pita). Odigrane večeri i rejting ostaju; suigrača i dalje miče samo admin.

## 06.12.2026 · Belatronika stane na uski mobitel (#117)

Live since 08.12. (dd34bcb0).

### Igrači
- **Početna**: na mobitelu širokom 360 px naslov "Belatronika" više ne ide pod rejting; malo se smanji da stane. Od 375 px ostaje iste veličine. Isto vrijedi za admina u Prikazu igrača.

## 06.12.2026 · Makni večer pita kad su ekipe već tu (#113)

Live since 08.12. (dd34bcb0).

### Admin
- **Datumi · Makni večer**: večer za koju su ekipe već rekle Tu smo više se ne miče jednim dodirom; prvo pita "Maknuti večer?" i kaže koliko je ekipa potvrdilo dolazak. Prazna večer i dalje odlazi odmah.

## 05.12.2026 · Upisana igra ostaje na ekranu (#107)

Live since 08.12. (dd34bcb0).

### Igrači
- **Semafor meča**: nakon Spremi popis igara pokazuje upravo upisanu igru, i kad meč ima više igara nego stane na ekran; prije je ostajao na prvoj igri.

## 04.12.2026 · Semafor pokazuje zadnju igru (#102)

Live since 08.12. (dd34bcb0).

### Admin
- **Semafor stola na mobitelu** otvara se na zadnjoj igri, a nakon Ručno ili Upiši igru pokazuje upravo upisanu igru, ne više prvu; nakon Ispravi korak po korak ispravljena igra ostaje na ekranu.

## 04.12.2026 · Brži Ukupni poredak (#98, #97)

Live since 08.12. (dd34bcb0).

### Igrači
- **Ukupni poredak** se otvara brže: +/− se računa iz već učitanih stolova umjesto drugog čitanja cijele sezone; brojke su iste.

## 03.12.2026 · Ime ekipe pokraj olovke (#95)

Live since 08.12. (dd34bcb0).

### Admin
- **Ekipa na mobitelu**: ime ekipe više se ne lomi usred riječi pokraj olovke za preimenovanje ("Dalmatinsk / e Herčeve"); igraču se ništa ne mijenja.

## 02.12.2026 · Adminove stranice na računalu (#87)

Live since 08.12. (dd34bcb0).

### Admin
- **Upravljanje ligom**, **Nova liga** i **Novi turnir** otvoreni adresom na računalu šalju na Početnu svakoga tko ih ne smije uređivati (organizatora za ligu, igrača za turnir), umjesto da pokažu adminov ekran s gumbima koji ne rade.

## 01.12.2026 · Bela blok: prvo Tko je zvao

On development, not live yet (DECISIONS 123).

### Igrači
- U **Upisu igre** Bela bloka strane, **Zvanja** i tipkovnica su ugašeni dok ne odabereš **Tko je zvao**. Dodir na ploču strane na bloku otvara upis s tom stranom kao zvateljem, pa je sve odmah upaljeno.

## 01.12.2026 · Brži koraci upisa igre (#82), Makni ekipu za organizatora (#84)

Live since 08.12. (dd34bcb0).

### Admin
- **Semafor na mobitelu**: koraci **Upiši igru** i **Ispravi korak po korak** dolaze odmah, bez zastoja od sekunde i pol na svakom **Dalje**.
- **Turniri · Prijave**: organizator s **Makni ekipu** skida ekipu sa svog turnira (prije je dobio "Možeš odjaviti samo ekipu u kojoj igraš.").

## 30.11.2026 · Redizajn 5: Bela blok

On development, not live yet (DECISIONS 120).

### Igrači
- **Bela blok** (kartica Blok na mobitelu): bilježnica za partije doma ili u kafiću. Partije iz Bloka ne ulaze u rejting.
- **Mi · Vi**: bez imena, do 501, 701 ili 1001, sa zvanjima ili samo bela; gostu se pamti na mobitelu, a nakon prijave prelazi na račun. **Restart** kreće partiju ispočetka.
- **Ekipe iz aplikacije**: tvoja ekipa protiv druge, **Tko igra ovu partiju?**, a partiju upisuju igrači obje ekipe sa svojih mobitela; serija broji pobjede (**7 : 5**).
- **Upis igre** na jednom ekranu: tko je zvao, zvanja i bodovi. Igra upisana s drugog mobitela pita **Je li ovo nova igra?**
- **Završi partiju** kad strana dođe do cilja, pa ekran pobjede: **Ova partija · Ukupno**, Zvanja, Padovi, Rušenja, Zvao adut i Štiglje; **Nova partija**, **Nova serija 0 : 0** i **Podijeli** (slika za WhatsApp ili Instagram i poveznica na rezultat koji vidi svatko).
- **Povijest**: partije tvojih ekipa po mjesecima.
- **Izreka dana** na Bloku; prijavljeni igrač šalje svoju (do 120 znakova, s bojom karte), a admin je odobrava.
- **Kreiraj ekipu** u Bloku (ti i suigrač s računom), **Pozovi protivnike** poveznicom, a na stranici svoje ekipe igrač **dodaje suigrača**.

### Admin
- **Izreke** (Admin na računalu): **Odobri** / **Odbij** izreke igrača; odobrene dolaze na red jedna po danu.

### Changed
- Kartica **Blok** više nije najava.

## 30.11.2026 · Kartica Natjecanja na Početnoj

On development, not live yet (DECISIONS 122).

### Changed
- Na **Početnoj** bez prijava kartica ispod Bela bloka više ne piše **Lige i turniri**, nego **Natjecanja**, i dodir na nju otvara **Natjecanja**.

## 30.11.2026 · Skica s ekipom koja više nije tu, kraj noći kod promjene vremena

On development, not live yet (DECISIONS 121).

### Admin
- Ako ekipa iz **Skice kola** otkaže dolazak, stisne **Odlazimo** ili je isključiš u **Novom kolu** prije objave, Skica to kaže crveno iznad gumba: **Nakon što je skica složena, X više nije tu. Uredi stolove ili odbaci skicu pa složi kolo ponovo.** **Objavi** je ugašen dok je takva ekipa u odobrenom kolu, a poslužitelj ga odbija i ništa se ne objavljuje. Kad je ekipa opet tu, Skica se objavljuje kakva je bila.

### Changed
- Noć lige i turnira završava u 08:00 i nedjeljom kad se pomiče sat (zadnja nedjelja ožujka i listopada); prije je u listopadu završavala u 07:00, a u ožujku u 09:00.

## 30.11.2026 · Burza nakon odigrane večeri

On development, not live yet (#75).

### Igrači
- Kad je večerašnja večer lige odigrana (sva kola, svi stolovi zatvoreni), **Trebam zamjenu** i **Raspored · Nađi zamjenu** nude tek sljedeću večer, a novi oglas za odigranu večer se odbija (**Ta večer je već odigrana.**).
- Otvoreni oglas za zamjenu te večeri više se ne prikazuje u **Burzi** ni na **Početnoj**; u **Mojim oglasima** prelazi u **Prošli**.

## 29.11.2026 · Plava kartica Početne

On development, not live yet (DECISIONS 117).

### Igrači
- Plava kartica na **Početnoj** (mobitel) ista je za ligu i turnir: **Sljedeća večer** / **Sljedeći turnir**, na dan **Večeras** / **Turnir danas**.
- Prije turnira kartica pokazuje ekipu s oznakom **Prijavljeni** ili **Lista čekanja**, **Lokaciju** s **Okupljanje od** i okruglim gumbom **Otvori u kartama**, i **Pozovi društvo**. **Potvrda dolaska** dolazi tek na dan turnira.
- Na dan: **Potvrđujemo dolazak**; nakon dodira kartica postaje **Krećemo uskoro** s **Odlazimo** ispod.
- Ako niste potvrdili ili ste otišli: **Tu smo · Želimo uskočiti**, a kartica zatim kaže **Uskačete sljedeće kolo**.
- Između stolova lige: **Sljedeći stol** s upravo odigranim stolom ili **Ovo kolo pauzirate**; između kola turnira **Kolo n uskoro**; **Čekate mjesto** (lista čekanja) i **Isključeni** na turniru.

### Changed
- **Tu smo** na Početnoj sad piše **Potvrđujemo dolazak**, a gumb karte na kartici je okrugli **Otvori u kartama** umjesto **Karta**.
- Pušački stol na kartici **Započni igru** (mobitel) ima oznaku u čipu **STOL**.

## 30.11.2026 · Odgovori na pitanja provjere

On development, not live yet (DECISIONS 119).

### Igrači
- **Tu smo** je opet ime gumba za potvrdu dolaska na Početnoj, kao na stranici turnira.
- **Odlazimo** nakon što je izašlo kolo (i prije vremena početka) znači da ekipa odlazi (Otišli ste), a ne poništava potvrdu.
- **Natjecanja · Uživo**: ekipa lige koja večeras nije potvrdila dolazak ili je otišla vidi Prati; turnir koji se igra s otvorenim prijavama nudi Prijavi. Na večeri na dva mjesta Prati vidi i ekipa čije je mjesto već odigralo svoja kola.
- **Početna nakon ponoći**: turnir od jučer koji još nije počeo ostaje na Početnoj do 08:00.
- **Ukupni poredak lige** može se čitati bez računa (poveznica Pozovi društvo radi i prijatelju bez računa).

### Admin
- **Datumi**: nakon ponoći večerašnja večer je i dalje večerašnja (do 08:00), ne prošla; večer se do 08:00 može i premjestiti na večerašnji datum.

## 30.11.2026 · Provjera redizajna prema platnu

On development, not live yet (DECISIONS 118).

### Igrači
- **Natjecanja** u donjoj traci ima crvenu točku dok igraš (Početna u stanju 3).
- **Natjecanja · Uživo**: tvoja natjecanja su prva, a večer lige piše koliko ekipa igra ("16 ekipa · Caffe Zvono").
- **Početna dok traje liga**: kola večeri su Kolo 1, Kolo 2… (ne broj kola u sezoni); Nastavi igru piše pobjede za stolom; mjesta od 4. nadalje su siva.
- **Početna dok traje turnir**: preskočeni stol piše Preskočen, a stol na koji ekipa nije došla Nedolazak (ne Završeno 0 : 0).
- **Karta**: kartica mjesta i Otvori u Kartama su veličine kao na dizajnu, a natpis izvora karte je samo ⓘ.
- Naslov kartice (Natjecanja, Zajednica…) na mobitelu više nije manji nego na dizajnu.
- **Početna**: sa tri ili više kartica stranica više nije šira od mobitela; u Sljedećim natjecanjima nema večeri lige koja se upravo igra.


## 29.11.2026 · Jednostavnija Karta

On development, not live yet (DECISIONS 116).

### Igrači
- **Karta**: nova, mirnija karta u bojama aplikacije (bez kućnih brojeva i gužve oznaka), glatko zumiranje prstima.
- **Karta** se otvara na svim lokacijama, bez odabranog mjesta i bez kartice; kartica se otvara tek dodirom na pin, a dodir na prazan dio karte je zatvara.
- **Kartica mjesta** ima sivu ručicu: povuci je gore da vidiš sve, dolje da je zatvoriš. **Otvori u Kartama** uvijek stoji dolje, a pomiče se samo popis natjecanja.
- **Kartica mjesta** prikazuje natjecanja tog mjesta isto kao Natjecanja: kartice Tvoje · Sljedeće · Uživo · Završeno i popis po mjesecima, svaka večer lige sa svojim datumom, a pod Završeno i završeni i otkazani turniri.

## 29.11.2026 · Večer lige izlazi iz Uživo kad odigra svoja kola

On development, not live yet (DECISIONS 115).

### Igrači
- **Natjecanja · Uživo**: večer lige ostaje u Uživo dok ne odigra sva svoja kola, a onda odmah prelazi u **Završeno** s tvojim mjestom, ne tek u 08:00.

## 29.11.2026 · Odgovori na jutarnja pitanja

On development, not live yet (DECISIONS 114).

### Igrači
- **Igrači** i **Ekipe** u Zajednici sad otvara svaki prijavljeni igrač na mobitelu: popis za čitanje s traženjem, bez uređivanja.
- **Natjecanja · Završeno**: večer lige koju je tvoja ekipa igrala kaže tvoje mjesto te večeri (**5. mjesto**), prva tri s medaljom; večer koju nisi igrao **Rezultati**.

### Changed
- Mjesto na turniru u Završeno piše **2. mjesto**, a medalja je samo za prva tri mjesta.

## 29.11.2026 · Redizajn 4: Zajednica i Karta

On development, not live yet (REDESIGN_PLAN.md package 4, DECISIONS 113).

### Igrači
- **Zajednica** na mobitelu: Burza igrača, Rejting i nova **Karta** ("Gdje se igraju lige i turniri").
- **Karta**: mjesta gdje se igra na karti, **Sve · Lige · Turniri**, traženje lokacije, a dodir na mjesto otvara njegovu karticu s natjecanjima koja dolaze i **Otvori u Kartama**.

### Admin
- Lokacija dobiva mjesto na Karti iz svoje poveznice na Google Maps kad se spremi; Lokacije pišu **Nije na Karti** kad poveznica nema koordinate.
- Igrači i Ekipe su u Zajednici za one koji ih već vide (admin, organizator).

## 29.11.2026 · Redizajn 3: Natjecanja

On development, not live yet (REDESIGN_PLAN.md package 3, DECISIONS 112).

### Igrači
- Kartica **Natjecanja** na mobitelu je jedan popis liga i turnira: **Tvoje · Sljedeće · Uživo · Završeno**, po mjesecima.
- **Sljedeće**: turniri koji dolaze i svaka sljedeća večer lige koja ima vrijeme i mjesto. Desno piše stanje: **Igraš**, **Prijavi**, **Čekanje** (lista čekanja), **Zatvoreno** (prijave zatvorene). Liga zasad otvara svoj poredak.
- **Uživo**: što se igra danas; gdje igraš piše **Stol N**, ostalo **Prati**, a kartica Uživo ima crvenu točku.
- **Završeno**: najnovije prvo, s mjestom tvoje ekipe, **Rezultati** ili **Otkazano**; večer lige kaže koje je okupljanje i otvara svoj Dnevni poredak.
- **Tvoje**: samo natjecanja u kojima igraš.

### Changed
- Turniri na mobitelu više nisu u kartici Natjecanja (stranica /turniri ostaje); računalo se ne mijenja.

## 29.11.2026 · Redizajn: Početna dok natjecanje traje, točno po dizajnu

On development, not live yet (DECISIONS 111).

### Igrači
- Na Početnoj dok igraš više nema **Poredak i rezultati**: poredak i sva kola su u pilovima ispod plave kartice.
- **Plava kartica stola**: inicijali ekipa umjesto točkica, bijeli gumb za igru, i za turnir piše koje je kolo ("Kolo 2/2").
- **Odlazimo** je obrubljen gumb s crvenim ✕: za stolom **Odlazimo nakon ovog kola** ("Ovaj meč igrate do kraja, a u iduće kolo ne ulazite."), između stolova **Odlazimo**, sada i na turniru.
- **Poredak i kola**: manji pilovi, tvoj stol piše **Vaš stol**, poredak je jedan red po ekipi (mjesto, ekipa, razlika, bodovi; pehari za prva tri na Ukupnom poretku), a pilovi se mijenjaju i povlačenjem prsta po ploči lijevo ili desno.

## 29.11.2026 · Redizajn: popravci paketa 1 i 2

On development, not live yet (DECISIONS 108–110).

### Igrači
- **Kraj kola** na mobitelu završava gumbom **Gotovo** (Početna je već gore desno); računalo zadržava Početni zaslon.
- **Sljedeća natjecanja** sada pokazuju i večeri lige koje se igraju u uobičajeno vrijeme i na uobičajenom mjestu lige (dosad samo večeri s vlastitom lokacijom).
- **Iza ponoći** (do 08:00) Početna i dalje pokazuje večerašnju večer lige, a ne sljedeću.
- **Na dan tvoje večeri lige** Početna se osvježava svakih 30 s, kao za turnir: objavljeno kolo donese tvoj stol i Započni igru bez ponovnog učitavanja.
- Na **kartici turnira** mjesto piše pod **Lokacija**, kao na kartici lige.
- **Poredak i kola** više ne pomiču stranicu: kad se samo otvori novo kolo, pomakne se samo traka s pilovima.

### Changed
- Na **računalu** Turniri, stranice turnira i Pregled stola opet imaju svoj vrh (traka i veliki naslov), kakav su imali prije redizajna.

## 29.11.2026 · Čitljiva greška na Pomakni i zumiraj

On development, not live yet (#73).

### Igrači
- Na crnom ekranu **Pomakni i zumiraj** (profilna slika, slika ekipe) razlog zašto se slika ne može koristiti ("Slika mora biti PNG, JPG ili WebP.", "Slika se nije spremila.") sad je bijeli tekst na crvenoj podlozi; dosad se gotovo nije vidio.

### Admin
- Isto za logo sponzora na mobitelu ("Logo mora biti PNG, JPG ili WebP.", "Logo može imati najviše 1 MB.").

## 28.11.2026 · Redizajn 2b: poredak i kola na Početnoj

On development, not live yet (REDESIGN_PLAN.md, package 2, DECISIONS 110).

### Igrači
- **Dok natjecanje traje**, ispod plavog okvira na Početnoj su **Poredak i kola**: za ligu **Ukupni poredak · Dnevni poredak · Kolo 1 …**, za turnir **Poredak · Kolo 1 …**. Otvara se na kolu koje se igra (crvena točka), s tvojim stolom prvim i Započni ili Nastavi igru na njemu.
- Na poretku su prva tri s peharima, a **Vaše mjesto** (tvoj red) ostaje gore dok listaš popis.

## 28.11.2026 · Redizajn 2a: nova Početna na mobitelu

On development, not live yet (REDESIGN_PLAN.md, package 2, answers 24 and 29–32, DECISIONS 109).

### Igrači
- **Početna ima tri stanja.** Bez prijava (i za goste): kartica **Bela blok**, kratko **Lige i turniri** i **Sljedeća natjecanja**. Prijavljen: plava kartica za svako natjecanje, **listaju se vodoravno** (najbliže prvo, točkice ispod), pa Sljedeća natjecanja. Natjecanje traje (od prvog objavljenog kola): gore stol, Pauza, Sljedeći stol ili turnir danas, kao dosad.
- **Kartica lige**: "Liga" i ime lige, tvoja ekipa, Lokacija i **Pozovi društvo** (Podijeli ligu, Kopiraj poveznicu). Datum otvara Raspored.
- **Kartica turnira**: tvoja ekipa (Prijavljeni ili Lista čekanja), Lokacija i Pozovi društvo; cijela kartica otvara turnir.
- **Sljedeća natjecanja**: tri najbliža od turnira s otvorenim prijavama i svih sljedećih večeri liga u kojima ne igraš, a koje imaju vrijeme i lokaciju (večer bez vremena ili lokacije se ne prikazuje); liga zasad otvara svoj poredak, a **Sva** otvara Natjecanja.

### Changed
- Na Početnoj više nema prekidača **Turniri · Liga**, pločica Raspored / Dnevni poredak / Ukupni poredak / Rejting, kartice Burze ni **sponzora** (sponzori ostaju na Dnevnom poretku na računalu). Nađi zamjenu više nije na kartici lige; ostaje na Rasporedu i Burzi.
- Gost na mobitelu dobiva istu Početnu (stanje 1); računalo se ne mijenja.

## 28.11.2026 · Redizajn 1b: Natrag, naslov i Početna gore, glavni gumb dolje

On development, not live yet (REDESIGN_PLAN.md, package 1b, answers 26–28).

### Igrači
- **Gornji red na svakoj stranici ispod kartica**: okrugli **Natrag**, kratki naslov stranice i **Početna** desno. Vrijedi za Burzu i njene obrasce, Moje oglase, oglas, Raspored, Rejting, Ukupni i Dnevni poredak, stol, turnire i njihove stranice, ekipu, igrača, Moj profil, Tko igra, meč i Kraj kola. Stranica o jednoj ekipi, igraču ili turniru gore piše samo "Ekipa", "Igrač", "Turnir", a veliko ime sa slikom ostaje ispod.
- **Natrag** na stranici otvorenoj poveznicom (bez stranice iza nje) vodi na njenu nadređenu stranicu ili na Početnu.
- **Glavni gumb je dolje**, preko cijele širine, a popis se pomiče iznad njega: **Objavi** na Burzi (dosad okrugli gumb koji je plutao preko oglasa), **Novi oglas**, **Objavi oglas**, **Javi nekome**, **Nađi zamjenu** na Rasporedu (dosad na dnu popisa), **Potvrdi i počni** na Tko igra, **Upiši igru** i **Završi meč** na meču, **Odjava** na Mojem profilu.

### Changed
- **Početni zaslon** na dnu Rejtinga, Ukupnog i Dnevnog poretka i Mojeg profila više ne postoji: Početna je gore desno. Kraj kola ga zadržava kao gumb kojim se završava kolo.
- **Meč** gore ima Natrag, Meč 1 od 2, sat i Početnu (dosad samo Početnu i sat).

## 28.11.2026 · Redizajn 1: donja traka na mobitelu

On development, not live yet (REDESIGN_PLAN.md, package 1).

### Igrači
- **Donja traka na mobitelu**: Početna · Natjecanja · Blok · Zajednica, i za goste. Otvorena kartica ima krem pozadinu ikone. Stranice ispod kartica (turnir, Burza, Rejting…) i dalje imaju Natrag, bez trake.
- **Natjecanja** zasad pokazuju turnire kao Početna · Turniri; jedan popis liga i turnira dolazi s paketom 3.
- **Blok** je zasad najava ("Stiže uskoro"): oba načina igre se vide, ali se još ne mogu pokrenuti.
- **Zajednica** vodi na Burzu igrača (Otvori Burzu, Objavi oglas) i na Rejting, bez ikakvih brojeva.
- **Zaglavlje** je isto na svim karticama: naslov, rejting i Moj profil; gost umjesto njih ima Prijava.

### Admin
- **Prikaz igrača** ima traku igrača, a gumb **Admin** s bilo koje kartice vraća na Večer lige (ili Turnire organizatora). Adminova traka na mobitelu ostaje kakva je.

### Changed
- **Računalo** se ne mijenja: nema donje trake, a adrese /natjecanja, /blok i /zajednica vode na Turnire, Početnu i Burzu igrača.

## 28.11.2026 · Privremeno do 12 kola

Live since 28.11. (0ead5a3, DECISIONS 107).

### Changed
- **Rejting**: oznaka **Privremeno** stoji uz igrača dok ne odigra **12 kola** (dosad 8). Isto na Moj profil, stranici igrača i ekipe. Legenda na Rejtingu sad piše "manje od 12 kola".

## 27.11.2026 · Igrači i Ekipe: pretraga od vrha

Live since 28.11. (01747ca, #67).

### Admin
- **Igrači i Ekipe na mobitelu**: nova pretraga, brisanje pretrage i promjena poretka (A–Ž / Najnoviji) pokazuju rezultate od vrha popisa. Dosad je popis ostajao spušten gdje je bio, pa su prvi pogoci bili skriveni iznad. Back sa stranice igrača ili ekipe i dalje vraća popis gdje je bio.

## 26.11.2026 · Nova liga bez večeri

Live since 28.11. (01747ca, #65).

### Admin
- **Liga koja još nema večeri** (nova liga bez Dana igranja) na Večeri lige i u Datumima piše **Još nema večeri**, a ispod naslova Večeri lige "Dodaj večeri u Upravljanju ligom · Datumi". Dosad je pisala "Sezona je završila" i "Nema više večeri", što sad vrijedi samo za ligu kojoj su sve večeri prošle.

## 26.11.2026 · Registracija: greška se vidi

Live since 28.11. (01747ca, #62).

### Igrači
- **Registriraj se** s krivim ili zauzetim korisničkim imenom (ili bilo kojim krivim poljem) sad pomakne stranicu do prvog krivog polja, s porukom ispod njega, i stavi kursor u njega. Dosad je na manjim mobitelima poruka ostajala iznad ekrana, pa je izgledalo da gumb ne radi.

## 24.11.2026 · Burza: napomena o broju mobitela

Live since 28.11. (01747ca, #58).

### Igrači
- **Obrasci Burze i "Oglas je objavljen"** sad pišu "Oglas vide svi, i bez prijave. Broj mobitela vide samo prijavljeni igrači." Dosad su pisali da se broj vidi i bez prijave, što od DECISIONS #90 nije istina.

## 24.11.2026 · Slobodna runda je stol

Live since 28.11. (01747ca, DECISIONS 106, umjesto #54, koji nije bio živ).

### Admin
- **Slobodna runda ima svoj stol** i svugdje se broji kao stol: 25 ekipa su **13 stolova** na Novom kolu, u Skici, Dnevnom poretku, Večeri lige i u kolima turnira. U Skici ima broj stola, a u Dnevnom poretku piše **Stol 13** umjesto "Bez stola".
- Kolo s neparnim brojem ekipa počinje s jednim završenim stolom (**1 / 13**): slobodna runda je riješena od početka.

### Changed
- Dosad je liga slobodnu rundu brojala bez stola ("12 stolova", "–" u Skici), a turnir mješovito ("2 stola + slobodna runda").

## 24.11.2026 · Noć do 08:00; večer, turnir i liga završavaju sa zadnjim kolom

Live since 28.11. (01747ca, DECISIONS 104, #90).

### Igrači
- **Noć lige traje do 08:00** (dosad 06:00): do tada je to još večerašnja večer, za Večeras, Dnevni poredak, Raspored, Burzu, Tu smo i Odlazimo te dan turnira.
- **Liga ostaje U tijeku cijelu zadnju večer**, i nakon ponoći. Završeno piše čim je zadnja večer odigrala svoj Broj kola, a najkasnije u 08:00. Dosad je od ponoći pisalo Završeno dok se još igralo.
- **Medalje u Dnevnom poretku** dolaze kad je odigrano zadnje kolo večeri, ne već između dva kola.
- **Turnir koji je stao prije zadnjeg kola** završava u 08:00 sljedećeg jutra: nestaje iz Uživo i pokazuje Pobjednike i Vaš rezultat s odigranim kolima.

### Changed
- Kolo preko Broja kola (npr. 4. od tri) drži večer otvorenom dok se ne odigra, i za Tu smo i Odlazimo.
- Stol koji je u 08:00 još otvoren ostaje neodigran i ne broji se.
- Kolo koje admin objavi i nakon dana turnira uvijek vraća turnir u igru; tada je zadnja provjera 08:00 jutro nakon večeri tog kola.

## 24.11.2026 · Javi organizatoru nakon Ne, nisu došli

Live since 28.11. (01747ca, DECISIONS 105, #60).

### Igrači
- Nakon **Potvrđujem, nisu došli** iskoči **Javi organizatoru**: nedolazak je upisan, javi organizatoru turnira da druga ekipa nije došla. Na listu je **broj mobitela organizatora**, dodir ga zove.
- Nedolazak i dalje vrijedi odmah: 1001 : 700, druga ekipa ispada iz turnira. Ako je greška, organizator vraća stol.

## 24.11.2026 · Nakon prijave samo na stranice aplikacije

Live since 28.11. (01747ca).

### Changed
- **Prijava** i **Registracija** nakon prijave vode samo na stranice aplikacije. Poveznica na Prijavu u kojoj je stranica za povratak podmetnuta tako da preglednik ode na drugu web stranicu (npr. tabulatorom ili novim redom u adresi) sad nakon prijave otvara **Početnu**.

## 24.11.2026 · Meč stola samo za njegove igrače

Live since 28.11. (01747ca, #88).

### Igrači
- Igrač koji ne igra za stolom na **meču tog stola** i na svakom koraku **Upiši igru** odmah vidi **"Ne igraš u ovoj rundi."**, kao u **Tko igra**. Igrači stola, admin i organizator za stolovima svog turnira i dalje ga otvaraju kao dosad.

### Changed
- Dosad je takav igrač, otvorivši meč po adresi, vidio ploču s igrama i prošao sve korake Upiši igru, a odbio ga je tek Spremi.

## 24.11.2026 · Nova slika odmah i u Mojim ekipama

Live since 28.11. (01747ca, #80).

### Igrači
- Na **Mom profilu** nova slika (ili maknuta slika) odmah se vidi i na tvom igraču u **Mojim ekipama**, kao i na slici iznad.

### Changed
- Dosad su Moje ekipe do ponovnog otvaranja stranice pokazivale staru sliku (ili inicijale).

## 24.11.2026 · Stol novog kola bez ponovnog otvaranja stranice

Live since 28.11. (01747ca, #85).

### Igrači
- Na otvorenoj **stranici turnira** tvoj **stol novog kola** (STOL n … **Započni igru**) pojavi se sam, najkasnije za 20 sekundi, zajedno s ostatkom stranice. Isto na **Turnirima** i u **Poretku i rezultatima**, svakih 30 sekundi.
- Nakon **Ne, nisu došli** stranica odmah pokazuje **Pobjeda bez igre**.
- Kad se vratiš u aplikaciju iz druge, tvoj stol se odmah provjeri (i na Početnoj i u Dnevnom poretku).

### Changed
- Dosad se stol novog kola pojavio tek kad se stranica ponovo otvori, a do tada je kartica pisala "Vaš stol u Kolu 2 je odigran" za stol koji tek čeka. Nakon Ne, nisu došli ostajao je Započni igru za stol koji je već zatvoren.

## 23.11.2026 · Prijava s Burze vodi na obrazac

Live since 28.11. (01747ca, #79).

### Changed
- Gost koji na **Burzi** dodirne **Objavi** (npr. **Dostupan sam**) i odmah se prijavi sad dolazi na obrazac. Dosad je, ako se prijavio u prvih 30 sekundi, ostajao na **Prijavi** s gumbom **Prijavi se** koji se vrti (#79).
- Nakon prijave korisničkim imenom stranica na koju se vraćaš učita se iznova, kao i nakon prijave Googleom, a **Natrag** i dalje vodi putem kojim si došao.

## 23.11.2026 · U kolo samo ekipe s potvrđenim dolaskom

Live since 28.11. (01747ca, DECISIONS 103).

### Admin i organizator
- **Složi Kolo 1** radi kad god hoćeš: s otvorenim ili zatvorenim prijavama, prije ili poslije Okupljanja i Početka, u oba formata prijava.
- U kolo ulaze **samo ekipe s potvrđenim dolaskom** (Tu smo ili Označi dolazak). Ekipa koja potvrdi nakon što je skica složena traži **Složi ponovo**.
- **Objavi kolo** za Kolo 1 prije Početka napravi ono što bi napravio Početak: nepotvrđene ekipe postaju **Neaktivne**, a potvrđene s liste čekanja ulaze dok ima mjesta.
- Nakon početka prekidač **Aktivna** i **Ubaci** ujedno označe dolazak ekipe.

### Changed
- Kolo 1 složeno prije Početka više ne uvrštava ekipu koja nije potvrdila dolazak. Dosad je takva ekipa igrala i sva kola nakon njega.

## 23.11.2026 · Otključaj partiju s Vremenom partije turnira

Live since 28.11. (01747ca, DECISIONS 102).

### Admin i organizator
- **Otključaj partiju** više ne pita koliko partija traje: otključana partija uvijek dobiva **Vrijeme partije turnira** od trenutka otključavanja, a list to i piše ("traje još 35 min od sada").
- Stol više nema svoje vrijeme: i **sljedeća partija za tim stolom** igra se s vremenom turnira, pa i za stolom koji je ranije otključan s drugim vremenom.

## 23.11.2026 · Pušački stolovi: više pušača prvo, turnir ima svoje

Live since 23.11. (e397c64, DECISIONS 100, 101).

### Admin
- **Pušački stolovi** u svakom kolu idu mečevima s **najviše pušača za stolom**; ekipa s više pušača ima prednost i pred ekipom koja je propuštala večeri.
- Kod jednakog broja pušača prednost ima meč s više **propuštenih večeri u ovoj ligi**, pa meč čije su ekipe u ligi manje puta sjedile za pušačkim stolom.
- Pamti se **samo ta liga**: turniri i druge lige se ne broje. **Pušački raspored** i dalje pokazuje **Udio** i **Propušteno** za ovu ligu.

### Admin i organizator
- **Turnir ima Pušačke stolove**: polje pod **Mjesto** u **Novom turniru** i **Podacima** ("1, 2" ili "1-4"). Svako kolo turnira sjeda mečeve s najviše pušača za te stolove, a broji se samo taj turnir. Promjena stolova ponovno slaže skicu kola koje čeka.

## 22.11.2026 · Σ pri upisu igre

Live since 23.11. (1b29d80, #48).

### Changed
- **Upiši igru · Korak 3 od 3** (igrači i adminov semafor): **Σ** ispod ekipa sad pokazuje točno ono što će se spremiti. Kad ekipa koja je zvala padne, piše crveno **Σ 0 · pad**, a druga ekipa dobiva 162 i sva zvanja; kod **Štiglje** 252 i sva zvanja idu ekipi koja je uzela sve štihove (#48).

## 20.11.2026 · Ispravak igre nakon isteka vremena

Live since 23.11. (1b29d80, #45).

### Changed
- Kad partiji istekne vrijeme, igrač više ne može ni **ispraviti** već spremljenu igru, kao što ni novu ne može upisati: partija završava s rezultatom upisanim kad je vrijeme isteklo. Ispravak igre nakon što ekipa prijeđe 1001 i dalje radi, a admin i dalje ispravlja igre bez obzira na vrijeme (#45).

## 19.11.2026 · Ekipa s jednim igračem

Live since 23.11. (1b29d80, #41).

### Changed
- **Ekipa s jednim igračem** (suigrač deaktiviran, obrisan ili maknut iz ekipe) sad se vidi prije večeri: u **Upravljanje ligom · Ekipe** piše "Ekipa ima samo 1 aktivnog igrača", a u **Novo kolo · Tko igra večeras?** stoji crveno **1 igrač**. Kad se otvori njezin stol, **Tko igra** iznad **Potvrdi** kaže da ekipa ima samo jednog igrača s računom (i dalje se može potvrditi) (#41).

## 18.11.2026 · Turnir uvijek ima vrijeme, organizator ne otkazuje turnir

Live since 20.11. (5328da8, DECISIONS #99, #89, #31, #36).

### Admin
- **Novi turnir** i **Podaci** traže **Okupljanje** i **Početak**, a okupljanje mora biti prije početka. Zato svaki turnir ima **Potvrdu dolaska**.

### Organizator
- Nema više **Otkaži turnir** ni **Vrati turnir** (ni **Obriši turnir**, koji je dosad stajao u Podacima pa javljao grešku): turnir otkazuje i vraća admin.
- Na stranici igrača pod **Osobni podaci** vidi **Mobitel**.

### Changed
- Igrač više ne može dobiti "Prvo kolo počinje u ." bez vremena.
- **Večer lige** (admin) od druge večeri sezone broji večerašnja kola: "Kolo 22 · 2. od 3 · u tijeku" i "2 / 2 kola odigrano", umjesto "Kolo 22 od 22" i "8 / 8" (#89).
- **Prijava**: "Belatronika" na užim mobitelima (360 px) više se ne lomi u "Belatronik / a"; riječ ostaje u jednom retku, a zvono i slova se po potrebi malo smanje (#31).
- **Moj profil** (mobitel): kartica s imenom i rejtingom sad se pomiče zajedno s podacima, pa kod uređivanja **Mobitela**, **Korisničkog imena** i **Datuma rođenja** polje i **Spremi** ostaju vidljivi i kad se otvori tipkovnica (#36).

## 17.11.2026 · Organizator vodi stolove svog turnira

Live since 17.11. (8351661, #83).

### Admin
- **Organizator** na stolu svog turnira (Upravljanje turnirom → Kola → Stol) sad otvara **Tko igra**, potvrđuje **Potvrdi i počni** i upisuje igre na semaforu kao admin, i na već odigranom stolu. Dosad je dobivao "Ne igraš u ovoj rundi.". Stolovi tuđeg turnira i dalje su zatvoreni.

## 17.11.2026 · Početna otvara tvoju ligu

Live since 17.11. (8351661, #29).

### Changed
- Na Početnoj **Dnevni poredak**, **Ukupni poredak** i **Sponzori lige** pokazuju ligu tvoje sljedeće večeri (kao **Raspored**), a ne ligu koja se zadnja igrala. Liga izabrana u izborniku lige i dalje ima prednost.

## 16.11.2026 · Dodaj ekipu na turnir potvrđuje dodavanje

Live since 16.11. (d77d5cd, #30).

### Admin
- **Dodaj ekipu** (Upravljanje turnirom, mobitel i računalo): dodana ekipa ostaje u popisu s oznakom **Dodano**, a na punom turniru **Na čekanju · N.** (mjesto na listi čekanja), umjesto da nestane i ostavi "Nema takvih ekipa izvan turnira.".

## 15.11.2026 · Iz Trešete: liga na dvije lokacije

Live since 16.11. (d77d5cd, DECISIONS #98).

### Players
- **Vaša lokacija** na kartici večeri: kad se večer igra na dvije lokacije, ekipa vidi svoju lokaciju (s adresom i **Karta**). Ekipa koja još nije raspoređena vidi **Javi se adminu**, a **Tu smo** je zaključan dok je admin ne rasporedi. Ekipa sa zabranom i dalje vidi zabranu.
- Kartica stola piše koje je to kolo večeri na tvojoj lokaciji: **Stol 1 · Kolo 1/3**.
- Nove kartice na Početnoj, svake ligaške večeri: **Sljedeći stol** (odigrali ste stol, sljedeće kolo još nije objavljeno), **Pauza** (ekipa preskače kolo), **Kraj večeri** (zadnje kolo vaše lokacije je odigrano) i **Nema zakazane večeri**.
- **Raspored** pokazuje obje lokacije večeri, a vaša piše *Vi*.
- **Dnevni poredak** večeri na dvije lokacije ima prekidač **Sve | lokacija | lokacija**.

### Admin
- **Lokacije** (izbornik, pokraj Sponzora): jedan popis mjesta za lige, večeri i turnire. Promjena mjesta vrijedi svugdje gdje se koristi; mjesto u upotrebi se ne može obrisati. U Podacima, Novoj ligi, Uredi večer i obrascu turnira mjesto se bira s popisa ili dodaje.
- **Uredi večer · Druga lokacija**: večer se može igrati na dva mjesta odjednom, a druga lokacija može imati svoj **Broj kola** (inače isti kao prva).
- **Podjela** (nova kartica iza Novog kola; na mobitelu s Večeri): ekipe se povlače ili premještaju na jednu ili drugu lokaciju, **Zamijeni lokacije**, **Kopiraj raspored**. Ekipa sa zabranom nosi oznaku **Zabrana**.
- **Novo kolo** i **Skica** biraju lokaciju: svaka lokacija ima svoje ekipe, kola, stolove od Stola 1 i objavu, a brojevi kola večeri su zajednički (Kolo 12 i 13 na obje).
- Večer na mobitelu ima kućicu za svaku lokaciju i broj ekipa bez lokacije.

### Changed
- U Upravljanju ligom **Kola** su prije **Ekipa**.
- **Uredi večer** više nema **Vrati na zadano**: vrijeme, broj kola i mjesto lige vraćaju se tako da ih se postavi kao u ligi.

## 15.11.2026 · Novo kolo i Skica kola pokazuju večer

Live since 16.11. (d77d5cd, #28).

### Admin
- **Novo kolo** i **Skica kola** na mobitelu uvijek pokazuju večer (*NED 15. 11.*) iza imena lige; dugo ime lige se skraćuje s *…*, a ne datum. Dosad se datum nije vidio, pa poslije ponoći nije bilo jasno na koju večer idu kola.

## 14.11.2026 · Ispravak spremljene igre opet radi

Live since 16.11. (d77d5cd).

### Players
- **Ispravak spremljene igre** (dodir na igru na scorepadu, Korak 3 od 3, **Spremi**) se opet sprema. Od 09.11. je uvijek pisalo *Igra nije spremljena.* Greška je i na produkciji dok se ovo ne objavi.

## 14.11.2026 · Završi meč ne gubi sljedeću igru

Live since 16.11. (d77d5cd, #74).

### Players
- **Završi meč** ostaje na ekranu (s kružićem) dok se ne otvori sljedeći meč, pa drugi dodir više ne otvara **Upiši igru** za već završeni meč.
- Igra koja se ne može spremiti jer je meč u međuvremenu završen (isteklo vrijeme ili ga je netko završio) više ne nestaje bez riječi: piše *Meč je već završen, pa ova igra nije spremljena.* i gumb **Na meč**.

## 14.11.2026 · Iz Trešete: Vrati stol, Uredi ishod, vrijeme kola, Nedolazak 4 / 6 / 10

Live since 16.11. (d77d5cd, 83f310a..2ede4ab, DECISIONS #97).

### Players
- **Nedolazak za stol 4, 6, 10.** Pitanje *Jesu li … za stolom?* dolazi 4 minute nakon što kolo izađe i **Da, tu su** radi odmah. **Ne, nisu došli** može tek od 6. minute (napomena ispod gumba to kaže), a bez igre i odgovora stol se preskače u 10. minuti (dosad 3, 5, 8).

### Admin
- **Vrati stol** na preskočenom stolu i stolu s nedolaskom (Statusi stolova, računalo i mobitel): stol je opet u igri kao da su rekli *Da, tu su*, ekipe se vraćaju u turnir, a zabrana iz Kola 1 se ukida.
- **Uredi ishod** na istim stolovima: pobjeda jedne ekipe (1001 : 700 po partiji, druga isključena) ili **Nitko · preskočen**. Stol tada piše **Dodijeljena pobjeda** / *Odluka admina*.
- **Vrijeme kola**: koliko kolo traje od objave (**Vrijeme kola 24:32 · od 18:54**), a kad je odigrano **Kolo je trajalo 52 min**. Na računalu u bočnoj kartici i na kolu preko cijelog ekrana, na mobitelu na navy kartici, ekranu kola i u popisu kola.

### Changed
- **Ispravljeni meč se vraća u igru** (liga i turniri): kad adminov ispravak igre ostavi završeni meč bez ikoga na 1001, meč se ponovo igra za istim stolom s vremenom koje mu je ostalo, ako je stol od večeras i iza njega još ništa nije krenulo. Inače upozorenje kaže zašto ne može i admin dopisuje igre.

## 12.11.2026 · Dodir na ekipu otvara upis igre

Live since 13.11. (21b86c9).

### Players
- **Dodir na karticu ekipe na scorepadu** (ime i rezultat) otvara upis igre s tom ekipom već izabranom pod **Izaberi tko je zvao**, pa je dovoljno stisnuti **Dalje**. **Upiši igru** radi kao i dosad.
- **Dupli dodir** na karticu ili na **Upiši igru** otvara upis samo jednom, pa **Spremi** uvijek vraća na scorepad.

## 12.11.2026 · Skica upozorava na par koji se večeras već sastao

Live since 13.11. (21b86c9).

### Admin
- **Uredi par u Skici kola upozorava na ponovljeni par.** Kad izabrani par (ili par koji nastane zamjenom mjesta) večeras već igra u nekom drugom kolu ili skici, prozor kaže npr. *Asovi iz Dubrave i Trojka s Knežije već se sastaju večeras (Kolo 1, stol 9).* Spremiti se i dalje može. Skica koja ima takav par to pokazuje iznad stolova, prije Odobri i Objavi. Na računalu i mobitelu.

## 12.11.2026 · Broj kola po večeri i kraj večeri

Live since 13.11. (21b86c9, DECISIONS #94).

### Players
- **Nakon zadnjeg kola nema više Odlazimo ni Tu smo · Želimo uskočiti.** Čim se odigraju sva kola večeri, kartica Potvrda dolaska nestaje s Početne. Dosad je ostajala do 06:00.

### Admin
- **Broj kola** u *Uredi večer* i *Dodaj večer* (Datumi), na računalu i mobitelu. Kreće od Kola po večeri iz Podataka, a pojedina večer može imati svoj broj. Kad se toliko kola odigra, večer je gotova. Ako se ne odigra, večer završava u 06:00 kao i dosad.
- **Novo kolo nudi broj kola večeri.** Kao zadano nudi Broj kola te večeri, a ne Kola po večeri lige. Ako su neka kola već objavljena, nudi samo ona koja još fale (barem jedno).

## 12.11.2026 · Novo kolo kaže da večer već ima objavljena kola

Live since 13.11. (21b86c9).

### Admin
- **Novo kolo kad su večerašnja kola već objavljena.** Ekran je izgledao isto kao prije prvog kola (*Broj kola večeras* 3, *Kreiraj 3 kola*), pa je Kreiraj tiho dodavao Kolo 4–6 na već odigranu večer. Sad gore piše **Večeras su već objavljena 3 kola (1 u tijeku)** i od kojeg kola nova nastavljaju, izbor se zove **Još kola večeras** i počinje od 1, a gumb kaže što stvara (**Kreiraj Kolo 15 · 10 stolova**). Isto na računalu.

## 11.11.2026 · Turnir sa skrivenim brojem prijava

Live since 11.11. (07414b4, DECISIONS #93).

### Players
- **Turnir sa skrivenim brojem prijava.** Do 1. kola igrači ne vide koliko je ekipa prijavljeno ni popis ekipa. Na tom mjestu piše **Broj mjesta je ograničen** (ili **Mjesta ima za sve**), a gumb je uvijek **Prijavi se**, i kad je turnir pun.
- **Na listi čekanja ste.** Kad se ekipa prijavi na pun turnir, odmah se otvori prozor s njenim mjestom na listi čekanja (1., 2.…), objašnjenjem što dalje i gumbom **Makni se s liste čekanja**. Prozor se otvara na svakom turniru, ne samo na onom sa skrivenim brojem.

### Admin
- **Broj prijava · Vidljiv / Skriven** u formi turnira, pod *Format i prijave*. Ti i organizator i dalje vidite sve prijave i listu čekanja.

## 11.11.2026 · Turnir koji se igra vide i oni koji ga ne igraju

Live since 11.11. (21c6eb7).

### Players
- **Početna · Turniri i /turniri dok se turnir igra.** Tko nije u turniru (gost, igrač čija ekipa ne igra, ekipa na listi čekanja) vidio je „Nema nadolazećih turnira“ i nigdje taj turnir. Sad gore stoji kartica **Turnir danas** s kolom koje se igra i **Poredak i rezultati** ispod nje, a ekipa na listi čekanja vidi svoje mjesto na listi.

## 10.11.2026 · Poslije ponoći večer lige je i dalje „Večeras“

Live since 11.11. (21c6eb7).

### Players
- **Raspored, Početna i Burza poslije ponoći.** Večer lige traje do 06:00, ali su igračevi ekrani „danas“ računali po kalendaru, pa je u 00:30 večer koja se još igra pisala **Odigrano**, a kartica je skakala na **Sljedeća večer** sljedećeg tjedna. Sad do 06:00 ta večer ostaje **Večeras**: u Rasporedu (kartica i oznaka), na kartici Početne i u *Tu smo*.
- **Zamjena za večeras se može tražiti i poslije ponoći.** U *Trebam zamjenu* je pod **Večer** prva ponuda bila sljedeći tjedan, a oglas za večeras je od 00:00 vrijedio kao prošao i gubio se s Burze. Sad oglas za večerašnju večer stoji dok se večer igra, i u *Moji oglasi* još nije istekao — tko mora otići u 00:30 može naći zamjenu za zadnje kolo.

## 10.11.2026 · Google se više ne veže na tuđi račun s lozinkom

Live since 11.11. (21c6eb7, DECISIONS #92).

### Players
- **Prijava s Googleom i račun otvoren s lozinkom.** Email koji se upiše pri registraciji nitko ne provjerava, pa je dosad onaj tko se prvi registrirao s tuđim emailom pokupio Googleovu prijavu pravog vlasnika — ušao bi u taj isti račun, sa svojim imenom, rejtingom, ekipom i brojem. Sad se Google veže na račun s lozinkom tek kad se na tom mobitelu prvo prijaviš **lozinkom**; inače Prijava kaže „Račun s tim emailom je otvoren s korisničkim imenom i lozinkom…“.
- Tko se prijavljuje Googleom kao i dosad (račun otvoren Googleom, ili Google već povezan) ne primjećuje ništa.

## 09.11.2026 · Kolo preko cijelog ekrana i Otvori u popisu turnira

Live since 11.11. (21c6eb7).

### Admin
- **Kolo preko cijelog ekrana (računalo).** Objavljeno kolo ima u redu statusa novo dugme uz *Uredi stolove*: otvara kolo preko cijelog ekrana, sa stolovima na dvije trećine i **poretkom turnira** na trećini — za ekran u klubu. Zaglavlje kaže koje je kolo, koliko je stolova uživo i koliko je gotovo; **Zatvori** (ili Esc) vraća natrag. Prikaz se sam osvježava dok se igra, a ništa se u njemu ne uređuje.
- **Otvori u popisu turnira (računalo).** Svaki redak u *Turniri* ima dugme **Otvori** koje vodi u upravljanje turnirom; dvoklik na redak radi kao i dosad.

## 09.11.2026 · Broj iz oglasa vide samo prijavljeni igrači

Live since 09.11. (1baa10f, DECISIONS #90).

### Players
- **Broj telefona iz Burze više nije javan.** Oglasi se i dalje vide bez prijave (i dalje se mogu dijeliti), ali na oglasu bez prijave stoji „Broj vide igrači s računom.“ i dugme **Prijavi se da vidiš broj**, koje nakon prijave vrati na taj isti oglas. Prijavljeni igrači vide broj, Nazovi i WhatsApp kao i dosad, a svoj oglas i dalje vidiš cijeli.
- Razlog: broj si dao da te nađe suigrač, a ne da ga s interneta pokupi bot (spam, WhatsApp prijevare).

## 08.11.2026 · Poziv za instalaciju ne vraća se svaki put

Live since 09.11. (1baa10f).

### Players
- **„Nastavi u pregledniku“ se pamti.** Poziv „Belatronika radi bolje kao aplikacija“ više ne skače preko Početne na svakom povratku — kad ga odbiješ (ili ga odmakneš), miran je **tjedan dana** na tom telefonu. Na večeri lige se nakon svakog kola vraćaš na Početnu i dosad ti je svaki put prekrio **Započni igru**.
- Poziv i dalje stoji na **Prijavi**, pa ga možeš otvoriti kad poželiš instalirati aplikaciju.

## 08.11.2026 · Polja na telefonu više ne zumiraju stranicu

Live since 09.11. (1baa10f).

### Admin
- **iPhone više ne zumira stranicu** kad staneš u polje: "Traži ekipu" (Novo kolo · Promijeni, Skica kola), "Dodaj ekipu · ime ekipe", "Dodaj igrača", "Dodaj u ligu", "Dodaj u ekipu", "Traži ekipu ili igrača" u Upravljanju turnirom i **Bilješke lige** sad su 16 px umjesto 15, pa se više ne moraš odzumirati usred večeri lige. Na računalu su polja ista kao prije.

## 09.11.2026 · Ista igra s dva mobitela

Not deployed yet (DECISIONS #91).

### Players
- **Ista igra upisana s dva mobitela više se ne broji dvaput.** Ako je netko za stolom upisao igru dok si ti bio u
  upisu, **Spremi** prvo pita: *"Je li ovo nova igra?"* uz ono što je drugi mobitel upisao ("S drugog mobitela je
  upisana igra 1 (42 : 120)").
- **Odustani** odbaci tvoj upis i vrati te na semafor (igra je već tamo), **Upiši i ovu** upiše i tvoju — za slučaj da
  su se stvarno odigrale dvije iste igre.
- Ako u međuvremenu nitko nije ništa upisao, Spremi radi kao i dosad, bez pitanja.

## 07.11.2026 · Brži upit za nedolazak i Otključaj partiju

Live since 09.11. (1baa10f, DECISIONS #89).

### Players
- **Upit "Jesu li … za stolom?" dolazi brže**: pojavi se **3 minute** nakon što kolo izađe (prije 5), odgovor radi **od 5. minute** (prije od 8.), a stol se preskače u **8. minuti** (prije u 10.). Ukupno čekanje je kraće za dvije minute, a pitanje stigne dok je mobitel još u ruci.

### Admin
- **Otključaj partiju** na svakom zaključanom stolu turnira, u semaforu stola. Iznad dugmeta piše zašto je zaključan: nedolazak, preskočen meč, isteklo Vrijeme partije ili odigrana runda.
- Kod otključavanja biraš **koliko partija traje od sada** (10–45 min ili Drugo); to vrijeme vrijedi za **taj stol**, ne dira vrijeme turnira.
- **Nedolazak**: otključavanje briše upisanih 1001 : 700, **vraća isključenu ekipu u turnir** i **ukida automatsku zabranu prijava** iz 1. kola. Stol je ponovo nov.
- **Preskočen meč**: obje ekipe se vraćaju u turnir, stol je nov.
- **Vrijeme isteklo / Gotovo**: zadnja partija se **nastavlja s upisanim igrama** i novim vremenom, a njena pobjeda se skida s rezultata stola dok se partija ponovo ne završi.
- Upozorenje u potvrdi: **kola složena s tim rezultatom ostaju kakva jesu** — ako treba, složi ih ponovo.
- Ligaški stolovi se ne otključavaju (ispravljaju se upisom igara, kao i dosad).

## 07.11.2026 · Korisničko ime vidljivo svima

Live since 09.11. (1baa10f, DECISIONS #88).

### Players
- **Korisničko ime je javno.** Na tuđem profilu u **Osobni podaci** sad piše i **Korisničko ime** (@handle), pored imena i prezimena.
- **Početna · Liga** i **Raspored**: pod imenom svakog igrača tvoje ekipe piše njegov **@username** (na svom redu ti i dalje piše "(ti)").
- **Moje ekipe** i **Ekipe** na profilu igrača: igrači su sad označeni svojim **@username** (puno ime se vidi na hover).
- **Stranica ekipe**: pod imenom svakog igrača piše @username, ne više ime ekipe.
- **Rejting**: detalj igrača otvara se s "@username · ekipa · N rundi", a **pretraga nalazi igrača i po korisničkom imenu**.
- **Prijava ekipe na turnir**: suigrača sad tražiš po **imenu ili korisničkom imenu**, a svaki rezultat pokazuje @username.
- Stranice koje se gledaju bez prijave (turniri, poredak) također pokazuju korisnička imena.

### Changed
- Napomena pod osobnim podacima sad točno kaže što ostaje privatno: **"Email, mobitel, datum rođenja i Pušač vidljivi su samo igraču i administratorima."** Mobitel uz to vidi i organizator.
- Burza ostaje kakva je (oglas nosi ime autora, bez korisničkog imena), a **Tko igra ovu rundu?** za završenu rundu ostaje adminu — jer se tamo potvrđuje ko je igrao.

## 07.11.2026 · Otvoreni turnir: prijave cijelo vrijeme

Live since 09.11. (1baa10f, DECISIONS #88).

### Admin
- U **Podacima** turnira je novi izbor **Prijave · Do početka / Cijeli turnir**, pored **Iduća kola**. Svi postojeći turniri su **Do početka**, dakle rade kao i dosad.
- **Cijeli turnir**: ekipe se mogu prijaviti i dok turnir traje, sve dok se ne složi zadnje kolo. U vrijeme početka i dalje se odlučuje tko je tu (tko nije stisnuo Tu smo postaje neaktivan), samo se prijave ne zatvaraju.
- **Dodaj ekipu** radi i usred takvog turnira, na telefonu i na računalu: ekipa je odmah u turniru ili na listi čekanja i igra od idućeg kola.
- Kod otvorenog turnira **Kolo 1 se slaže bez zatvaranja prijava** — složi se s onima koji su tu, a prijave idu dalje.
- Prekidač **Prijave otvorene/zatvorene** sad radi i dok turnir traje, pa ih možeš zatvoriti ručno kad god.

### Players
- Na turniru s otvorenim prijavama **Prijavi se** stoji i dok se igra. Tko se prijavi usred turnira broji se kao prisutan i igra od idućeg kola — ne mora stiskati Tu smo.
- Ako je turnir pun, prijava ide na listu čekanja i ulazi sama čim se mjesto oslobodi.
- Kad se složi zadnje kolo, prijave se zatvaraju.

## 07.11.2026 · Brisanje bilo kojeg kola turnira

Live since 09.11. (1baa10f, DECISIONS #87).

### Admin
- **Kola** na turniru: kanta je sad pored **svakog** kola, u bilo kojem statusu — Čeka, Skica, Objavljeno, Uživo ili Odigrano.
- Turnir uvijek ima jedno kolo manje nakon brisanja, a kola iza obrisanog pomiču se za jedan broj.
- Briše se ono što je složeno: stolovi tog kola i **svih složenih kola iza njega**, jer su ona složena po njegovim rezultatima. Kolo koje još nije složeno zato ne briše ništa — samo skrati plan. A brisanje Kola 1 usred turnira očisti odigrano i ostavi plan spreman da se složi ponovo.
- Svako brisanje pita prije. Kolo koje nije u statusu **Čeka** nosi **upozorenje** i rečenicu po posljedici ("Brišu se i kola 3, 4, jer su složena po rezultatima ovog."). Ako se za nekim od tih stolova stvarno igralo, gumb piše **Obriši s rezultatima** i rejting se računa ponovo.
- Turnir uvijek ostaje s barem jednim kolom.
- Brisanje kola može admin na svim turnirima, a organizator samo na svojima.
- Gumb **Obriši s rezultatima** se pojavi i kad je za stolom odigran meč **bez pobjednika** — prije je potvrda nudila samo **Obriši kolo**, a brisanje bi zatim bilo odbijeno s "Potvrdi brisanje s rezultatima", pa se iz tog dijaloga nije moglo dalje.

## 07.11.2026 · Organizator: nova rola

Live since 09.11. (1baa10f, DECISIONS #86).

### Players
- Beside your name on **Moj profil** there is now a label saying what you are: **Admin** or **Organizator**. A player has none. The same label is on a player's page, on the phone and on the computer, so everyone sees who runs the league and who runs tournaments.

### Admin
- **Rola** replaces the **Admin** switch in "Uredi osobne podatke" and on a player's phone page: **Igrač**, **Organizator** or **Administrator**, with a line under it saying what each one does. The old rules hold — you can't take your own administrator role, and the last administrator stays one.
- An **Organizator** can: make a tournament, and edit, run and cancel **the ones they made** (kola, Skica, Objavi, stolovi, rezultati, prijave, dolasci, Isključi ekipu); make a team and edit any team; open the **Igrači** list with names, teams and phone numbers.
- An **Organizator** cannot: delete a tournament (only **Otkaži**), open or change anyone else's tournament, touch the league (Novo kolo, Upravljanje ligom, večeri, Datumi), delete a team, block a photo, see usernames, emails or birth dates, edit or delete a player, give a role, or open Sponzori, Burza moderation and Rejting.
- The menu now shows each entry to whoever may use it, so an organizer's menu holds **Turniri**, **Ekipe**, **Igrači** and nothing of the league's.
- On the phone the bottom bar shows only the tabs you may use, so an organizer's bar is **Turniri · Ekipe · Igrači**, and their Početna opens on their Turniri (Večer lige is the league's).
- The tournaments made before this have no owner, so they stay the admin's.
- **Zabrana prijava** stays the admin's for now: a ban is league wide and can't yet be tied to one tournament.

## 07.11.2026 · Raspored duge lige se skrola i na Androidu

Live since 07.11. (f1524b2; the deploy 6480d45 carries this entry).

### Players
- **Raspored** on the phone: a league with many nights (the test league has 480) can be scrolled again on Android. The list of nights was a box that could scroll by a fraction of a pixel of its own, and on Android the finger stayed in it, so the page under it didn't move; now the whole page scrolls, as it already did on the iPhone. On the computer the list still scrolls inside its card.

## 07.11.2026 · Vidljivost slike samo klikom na sliku

Live since 07.11. (f1524b2, DECISIONS #85).

### Players
- **Tko vidi sliku** is set by tapping the photo, nowhere else. The separate card under the team's header (**Tko vidi sliku ekipe · Vidljivost ›**) and the **Tko vidi sliku** row in Podaci on Moj profil are gone from the phone, and the **Tko vidi moju sliku** card is gone from the computer's Moj profil — each took a block of screen only to open what the photo opens.
- On the computer, **Profilna slika** now has the choice in the dialog, next to the photo, as **Slika ekipe** already did.
- While an admin has blocked the photo, clicking it on the computer now says so; before, the photo did nothing there and the note sat in the card that is gone.

## 07.11.2026 · Meč bez pobjednika: upozorenje umjesto zabrane

Live since 07.11. (fd45c79, DECISIONS #84).

### Admin
- On a table's scorepad (computer and phone), changing or deleting a hand of a **finished match** so that nobody is left over 1001 is no longer refused: **Meč ostaje bez pobjednika?** says what the score becomes ("Nakon ove promjene meč je 860:640 i nitko nema 1001, pa se ne broji nijednoj ekipi.") and asks first. **Spremi svejedno** / **Obriši svejedno** saves it, **Odustani** keeps what was entered.

## 07.11.2026 · Vrijeme partije: kraj čim vrijeme istekne

Live since 07.11. (fd45c79, DECISIONS #83).

### Players
- When **Vrijeme partije** runs out, the match ends at once with the score entered then (the team with more points wins) and the board moves on to the next match or **Kraj kola** by itself; before, the board waited 2 minutes with no button and looked frozen. A level score still plays one more hand.
- A hand still being entered when the time runs out doesn't count: **Spremi** takes the phone back to the table, which has moved on. The 5-minute warning now says "…a igra koja još nije spremljena ne računa se."

### Admin
- A table's scorepad shows the winner of a match closed by time (the team with more points); before, it showed no winner, since nobody had reached 1001.

## 07.11.2026 · Tu smo: jedan igrač je dovoljan, podebljano

Live since 07.11. (fd45c79).

### Changed
- **Potvrda dolaska**: the part saying one player is enough is now bold: on Početna before the tournament's window ("**jedan igrač stisne "Tu smo"**"), in the league's open window and in the sheet right after signing up for a tournament ("**Dovoljno je da potvrdi jedan od vas.**").

## 07.11.2026 · Natrag zatvara prozor

Live since 07.11. (fd45c79).

### Changed
- On the phone, **Back** (Android's back button or gesture, the browser's Back) closes the open sheet or full-screen window (Profilna slika, Uredi večer, the scorepad's Igra N and Ručni unos, **Pomakni i zumiraj**, a photo opened large) and keeps you on the page; before, it left the page and lost what was typed. With two open (the crop over Novi sponzor) it closes only the top one. While something is saving, Back leaves the sheet open.

## 06.11.2026 · Uredi večer i Nova večer na mobitelu

Live since 07.11. (fd45c79).

### Admin
- **Datumi** on the phone: in **Uredi večer** and **Nova večer** the fields scroll inside the sheet and **Spremi**, **Vrati na zadano**, **Makni večer** and **Dodaj večer** stay under them, so **Drugo mjesto**, an error or the keyboard no longer pushes them off the screen (iPhone SE, 360 px Android).

## 05.11.2026 · Prijava prije registracije

Live since 07.11. (fd45c79, DECISIONS #82).

### Changed
- **Sjedni za stol.** (a guest's Prijavi se on a tournament, or anything locked) has **Prijavi se** as its big button and **Nemaš račun? Registriraj se** under it; before, the big button was Napravi račun and led to Registracija.
- Početna · Liga for a guest: the night's card has **Prijavi se** and **Nemaš račun? Registriraj se** under it, instead of only Napravi račun.

## 05.11.2026 · Turnir s jednom partijom: pobjeda 1 bod

Live since 07.11. (fd45c79).

### Players
- **Turniri**: in a tournament with **1 partija po kolu** a won table counts **1 bod** in Poredak (one partija to 1001 is worth one point); before, it counted 2. With two partije it stays 2 for a win and 1 for a draw. Tournaments already played show the new points too, and the Kolos made from now on are paired by them.

### Admin
- Poredak's note says **pobjeda 1** for a tournament with one partija po kolu, **pobjeda 2, neriješeno 1** for two.

## 05.11.2026 · Registracija: najviše 20 računa na sat s jedne mreže

Live since 07.11. (fd45c79).

### Players
- **Registracija** takes at most 20 new accounts per hour from one address (counted in the database, so it holds on every server), so a script can't fill the player lists with junk accounts. The 21st gets "Previše registracija s ove mreže. Pokušaj ponovno za sat vremena."; a taken username or a wrong field doesn't count.

## 05.11.2026 · Nema uskakanja nakon zadnjeg kola

Live since 07.11. (fd45c79).

### Players
- **Liga**: once the night's last round (Kola po večeri) is published, a team that isn't here no longer gets **Tu smo · Želimo uskočiti** on Početna; the card says "Zadnje kolo večeri je već počelo, pa se više ne može uskočiti." The server refuses it too. A team already here can still press Odlazimo.
- **Turniri**: once the last Kolo is made (a draft too), a team that doesn't play no longer gets **Tu smo · Želimo uskočiti** on the tournament's page or Početna ("Zadnje kolo je već složeno, pa se više ne može uskočiti."); the server refuses it, and the admin's Označi dolazak for a team that doesn't play as well.

## 04.11.2026 · Registracija: datum rođenja i korisničko ime

Live since 07.11. (fd45c79).

### Players
- **Registracija** refuses a birth date that doesn't exist (31. 2.), is in the future or before 1900 ("Neispravan datum rođenja."), and a username with spaces or other signs than a–z, numbers, dot and underscore, as Moj profil does; before, 31. 2. was saved as 3. 3. A username typed with capitals is saved lowercase.

## 04.11.2026 · Najnoviji igrači

Live since 07.11. (fd45c79).

### Admin
- The Igrači list (computer and phone) has **A–Ž | Najnoviji** under the search: Najnoviji puts the newest accounts first and shows on each row when the account was made ("od 03.11.2026"). The choice comes back with Back.

## 03.11.2026 · Odigrani meč ostaje s pobjednikom

Live since 07.11. (fd45c79).

### Admin
- On a table's scorepad, changing or deleting a hand of a **finished match** is refused when the match would be left without a winner (e.g. "Meč bi ostao bez pobjednika (860:640, nitko nema 1001)."); before, the match silently counted for nobody and a 2:0 win could turn into a draw in the standings. Moving the win to the other team is still allowed.

## 02.11.2026 · Natrag na kolo nakon osvježavanja

Live since 02.11. (1a0eff3).

### Admin
- On a table's scorepad, **Natrag na kolo N** goes to Dnevni poredak on that Kolo also after the page was reloaded in the middle of entering a hand; it no longer opens an empty Korak 2 whose Spremi can never be pressed. An old step reached with Back or Forward opens the table's board instead.

## 02.11.2026 · Broj ekipa umjesto igrača

Live since 02.11. (1a0eff3).

### Changed
- A tournament shows how many **teams** signed up ("1 ekipa", "12 ekipa"), not how many players, on its page, its card in the list, Početna's next-tournament card and Prijavljene ekipe; a team with more than two players no longer looks like several teams.

## 31.10.2026 · Nađi zamjenu do Tu smo

Live since 02.11. (1a0eff3).

### Changed
- Početna's Večeras card shows **Nađi zamjenu** only until **Tu smo** opens; from then on (Tu smo, Želimo uskočiti, the night under way) the button is gone.
- **Odlazimo** (once the night or tournament has started) and **Ipak otkazujemo** (before it) are real buttons outlined in cream with an icon, no longer underlined text, in the league and on the tournament page.
- Početna's **Započni igru** card has **Odlazimo** under it (league and tournament), the same outlined cream button on navy as on the cards, so a team at its table can still leave; it asks first.

## 31.10.2026 · Poredak kao popis prisutnih

Live since 02.11. (1a0eff3, DECISIONS #81).

### Changed
- **Dnevni poredak** in the league lists a team as soon as it presses **Tu smo** (or the admin switches it on), with zeros, so players see they are on tonight's list before the first round. A team that leaves without playing drops out.
- A tournament's **Poredak** before Kolo 1 lists only the teams that confirmed arrival, not every signed-up team; empty, it says **Ekipe koje potvrde dolazak bit će ovdje.**

## 31.10.2026 · Datum iza ponoći

Live since 02.11. (1a0eff3).

### Changed
- A tournament cancelled between midnight and 01:00 says the right day in **Otkazao …** (Turnir je otkazan and the list of tournaments, computer and phone); it used to say the day before.
- The same for the times under **Zadnje prijave** on the computer's list of tournaments, and for **Postavio …** on a ban (Ekipa and Igrač).
- **Postavio …** on a ban no longer ends with two periods after the date.

## 31.10.2026 · Liga: Okupljanje i Početak

Live since 02.11. (1a0eff3, DECISIONS #80). The migration 20261101120000_league_gathering_time went with it.

### Added for players
- Raspored's next night and Početna's Sljedeća večer say **Okupljanje od 18:30** beside the start time and place.
- **Tu smo** opens at Okupljanje (without one, half an hour before Početak, as before).

### Added for the admin
- **Okupljanje** and **Početak** side by side in Nova liga, Podaci, Postavke, Dodaj večer and Uredi večer; a night can have its own of either.
- "Okupljanje mora biti prije početka." stops a save with the times the wrong way round.

### Changed
- The league's one time, until now **Vrijeme okupljanja**, is now **Početak**: the main time, shown everywhere as before.

## 31.10.2026 · Datumi: Dodaj večer, premjesti večer, obriši odigranu

Live since 02.11. (1a0eff3, DECISIONS #78, #79).

### Added for the admin
- Upravljanje ligom · Datumi: **Dodaj večer** is a button (computer: over the list; phone: under Sljedeća večer) that opens **Nova večer**: date, time and place.
- Nova večer starts filled in from the league: its play day after the last night, its time and its place; any of them can be changed.
- A click (tap) on any night opens it: an upcoming one in **Uredi večer**, a passed or played one with its time, place and rounds.
- An upcoming night can move to another date (**Datum večeri** in Uredi večer); a team's Burza ad for a substitute moves with it.
- A played night can be removed: **Obriši večer i kola** opens **Obrisati odigranu večer?**, and only then its rounds and results go too.
- A night that has passed without rounds can be removed (**Makni večer**, or the bin on the computer).

### Changed
- The night's card and sheet are called **Uredi večer** (they were Okupljanje večeri).
- Computer: the card on the right starts at its top when another night opens.

## 31.10.2026 · Admin: popis turnira i Vrati turnir

Live since 31.10.2026 (DECISIONS #77); the Kolo's **point difference** since 02.11. (1a0eff3).

### Added for the admin
- Turniri (computer), Nadolazeći: the card shows the **last 5 sign-ups**, with **Prijave** and **Stranica**.
- Aktivni: the Kolo being played (**N od M stolova gotovo**) and **Trenutno vode**, with **Kola** and **Stranica**.
- Završeni: **Pobjednici** (top 3), with **Poredak** and **Stranica**.
- **Vrati turnir** for a cancelled tournament: back to Nadolazeći with its teams, sign-ups open.
- A double click on a tournament opens it.
- **Novi turnir** starts with **Link na pravila** filled in: Bela pravila igre v1.5 (Macaklin Social Club). It can be changed or cleared.

### Changed
- A tournament's **Kolo** shows each finished table's **point difference** (+/−) beside the wins, as in the league; players and admin.
- A finished tournament's **Prijave** and **Lista čekanja** can't be changed any more; Kola, Poredak and Podaci can.
- The list's card no longer has the sign-ups switch, Uredi, Kopiraj, Otkaži and Obriši: they are in the tournament's page.

## 30.10.2026 · Registracija s Googleom

Live since 31.10.2026 (DECISIONS #76).

### Added for players
- **Registracija** starts with **Registriraj se s Googleom**: no new password, the name and email come from Google, then the app asks the birth date and **Pušiš li?**.
- After a Google sign-up you land back where you started (an invitation's tournament included).

### Changed
- On the phone, Registracija opens with two buttons, **Registriraj se s Googleom** and **Registriraj se emailom**; the form opens after the second.
- The phone's Registracija has **Već imaš profil? Prijavi se** at the bottom.

## 30.10.2026 · Gost i poziv

Live since 31.10.2026 (DECISIONS #75).

### Added for players
- Without an account: **Početna** opens with **Prijava** in the header, the tournaments and **Burza igrača**.
- Liga, **Raspored**, **Dnevni** and **Ukupni poredak** and **Rejting** show locked; a tap opens **Sjedni za stol.** with **Napravi račun** and **Prijavi se**.
- After making an account and logging in, the app goes back to where you started (a tournament's sign-up included).
- Nova ekipa: **S kim igraš?**, **Nema računa** and **Poziv je poslan**, with **WhatsApp** and **Ostalo** to invite a teammate.
- The **Sljedeći turnir** card has **Stranica turnira** as a wide button under **Prijavljeno**, like the tournament page's sign-up card; a guest signs up from the tournament's page.

### Changed
- **Ukupni poredak** needs an account now.
- A link to a page that needs an account goes to Prijava and back to that page.
- A tournament whose day passed without starting no longer shows as **Sljedeći turnir** or under **Nadolazeći turniri** (the admin still sees it).

## 30.10.2026 · Liga: međusobni omjer

Live since 31.10.2026 (DECISIONS #74).

### Changed
- Ukupni and Dnevni poredak: teams level on points and difference are ordered by their tables against each other (points, then difference), then by name, as in tournaments.
- Ukupni poredak counts every meeting of the season; Dnevni poredak only that night's.
- The **+/−** compares with the previous night ranked the same way.

## 30.10.2026 · Liga: Tu smo i zabrane

Live since 31.10.2026 (DECISIONS #73).

### Added for players
- Početna · Liga, **Večeras**: **Tu smo** from 30 min before the night's start until the night ends.
- **Ipak otkazujemo** before the start, **Odlazimo** after it (out of the next Novo kolo).
- After the start, a team that isn't here gets **Tu smo · Želimo uskočiti**.
- A banned team sees **Zabrana** with the date instead of Tu smo.

### Added for the admin
- Novo kolo: the teams that pressed Tu smo switch on by themselves; each team shows **Tu · 19:42**, **Otišla · 22:10** or **Nije potvrdila**.
- Switching a team on in Novo kolo marks it here (a team without a phone); off takes it out of the next Novo kolo.
- Banned teams show **Zabrana · 8. 11.** in Novo kolo and Uredi stolove and can't be switched on or seated.

### Changed
- A ban (the team's or one of its players') also keeps the team from league nights: no Tu smo, Novo kolo, Novi stol, Dodaj ekipu or Nova liga.
- A Skica with a team banned after it was made can't be published until that table is changed.
- Tables already published and their results stay.
- The ban card on Ekipa and Igrač says **Ne igra ni u ligi**.
- A night without a start time works as before: Novo kolo starts from the active teams.

## 30.10.2026 · Kola: zastarjela skica i automatska kola

Live since 31.10.2026 (DECISIONS #71, #72).

### Added for the admin
- Novi turnir and Podaci: **Iduća kola**, **Objavljujem ja** or **Automatski**. With Automatski, every Kolo after the first goes out by itself as soon as the one before it ends, with no Skica.

### Changed
- A draft of any Kolo, not only Kolo 1, shows the red **Popis ekipa se promijenio…** and can't be published until **Složi ponovo**.

## 30.10.2026 · Turniri, prva verzija

Live since 31.10.2026. Commits 14f988f..faf4836 (DECISIONS #69, #70).

### Added for players
- **Tu smo** on Početna and the tournament page, from Okupljanje to Početak; **Ipak otkazujemo** undoes it.
- A three-step "what happens next" sheet right after signing up.
- The organizer's card: **Nazovi** and **WhatsApp**.
- During the tournament: **Tu smo · Želimo uskočiti** (or the waiting list when full) and **Odlazimo**.
- **Jesu li … za stolom?** over any screen 5 min after a Kolo is published; the answers unlock at 8 min.
- **Ne, nisu došli**: the team at the table gets **Pobjeda bez igre** (1001:700), the other team is out.
- **Isključeni ste** on the tournament page when your team is out.
- **Prijava nije moguća** for a banned player; a banned team is marked in the sign-up sheet.
- Scorepad: a match timer in the header, red in the last 5 minutes.
- Scorepad: **Još 5:00 do kraja partije**, once per match.

### Added for the admin
- Novi turnir: **Telefon organizatora** (required, your number filled in) and **Vrijeme partije** (35 min).
- Prijave on the day: **Tu** / **Nije potvrdila**, **Označi dolazak**, the **Aktivna** switch and a summary card.
- **Isključi ekipu** (asks first) and **Vrati**, after the start.
- Kola: each table's status with a line: **Upit · m:ss**, **Nedolazak**, **Vrijeme isteklo**, **Preskočen**.
- **Zabrana prijava** on Ekipa and Igrač, phone and computer: 1 tjedan to Trajno, or Prilagođeno, with the end date.
- Bans: **Vrijedi i za igrače**, a reason only admins see, **Promijeni**, **Ukini** (also for the players).
- League settings: **Vrijeme partije**.

### Changed
- League and tournament matches have a time limit (35 min); the team ahead wins, a tie plays one more hand.
- At Početak, teams that didn't confirm become inactive and confirmed waiting teams come in.
- No answer and no game 10 min after a Kolo is published: the table is skipped, both teams are out.
- Missing Kolo 1 (or a skipped Kolo-1 table) bans the team from signing up for a month.
- Poredak: a tie on points and difference goes to head-to-head; excluded teams are listed under it.
- After the start, everything but the date can be changed.
- Lowering the team limit moves the last sign-ups to the waiting list, with a red line saying so.
- Otkaži moves the tournament to Završeni and shows who cancelled it.
- Aktivni lists today's tournament.
- Početna: the whole tournament card opens the tournament; upcoming cards say **Prijavi se**.
- Once a scheduler calls /api/cron/tick, overdue matches close even with no scorepad open.

## 26.10.2026 · Turniri

Live since 31.10.2026 (8eaf904 went live earlier). Commits 79d735a..c354458 (DECISIONS #65–#68).

### Added for players
- **Turniri**: one-day tournaments of teams, with a waiting list.
- Početna: the **Turniri · Liga** switch under the header, with a red dot on Turniri while your tournament is live.
- Početna · Turniri: your table on the day, else the next tournament; then Burza igrača, upcoming and finished ones.
- The tournament's page: details, prizes, the teams in, **Prijavi se** and **Odjavi se**.
- On the waiting list: **Na listi čekanja · N.**; the first team waiting comes in by itself when a place frees up.
- **Prijava ekipe**: one of your teams, or a new team with a teammate found by name.
- **Pošalji poziv** shares the sign-up link with a teammate who has no account.
- On the day: your table, and **Poredak i rezultati** with every Kolo, like Dnevni poredak.
- **Kraj kola** of a tournament table opens Poredak i rezultati.
- When it's over: **Pobjednici**, **Vaš rezultat** with the rating change over the day, and **Vaši mečevi**.
- The tournament pages are public and read-only for visitors (no ratings, photos or usernames).
- A tournament counts for the rating as one night.
- Teams of three or more say **Tko igra** before every Kolo.
- A tournament **bez zvanja** has a single **Bela** button on the scorepad.
- A table of one match says **Meč** and closes after it.
- On the computer, players get the phone's pages in a centred column.

### Added for the admin
- **Turniri** in the computer's menu and the phone's bottom bar: Nadolazeći, Aktivni, Završeni.
- **Novi turnir**: date, times, place, Kolos, matches per table, Zvanja, team limit, fee, rules link, prizes.
- **Kopiraj turnir** starts a new tournament from an old one.
- **Upravljanje turnirom**: Prijave, Lista čekanja, Kola, Poredak, Podaci.
- Prijave: **Dodaj ekipu**, **Makni ekipu**, and **Ubaci u turnir** for a waiting team (the limit grows by one).
- The **Prijave otvorene** switch; Kolo 1 is drawn once sign-ups are closed.
- Kolo 1 is drawn at random; later Kolos are paired by the standings, with no repeat meetings.
- Kola: **Skica**, **Složi ponovo**, **Objavi kolo** and **Uredi stolove**, as in the league.
- Publishing Kolo 1 starts the tournament; each next Kolo is drafted by itself.
- Kola lists every Kolo (the ones to come greyed), with **Dodaj kolo** and **Obriši kolo** (the last one, with a warning).
- **Otkaži** and **Obriši** before the start; a cancelled tournament stays in Završeni as **Otkazan**.
- A tournament table opens the league's scorepad and Pregled stola, with links back to the tournament.

### Changed
- The app is called **Belatronika**: the header, the titles, the install sheet and the installed app.
- Početna's league content is under **Liga**; the rating sits next to the profile.
- The computer's Početna shows the next tournament above the tables.
- The admin phone's bottom bar has six tabs: Večer · Turniri · Rejting · Ekipe · Igrači · Sponzori.
- Reload and Back keep the tab you were on (Upravljanje ligom on the phone, Dnevni poredak).
- Skica kola: long team names take two lines instead of being cut, in the league too.
