# Vikingspel

Een 2.5D pixel-art spel in NES-stijl waarin je als viking drie dingen op orde houdt: **hout**, **crew** en je **eigen health**. Ondertussen ga je lekker plunderen.

## Het idee

### De kern: drie balken
| Balk | Waarvoor | Hoe vul je hem aan |
|---|---|---|
| **Hout** | Boot bouwen en repareren | Bomen omhakken en houtblokken oprapen |
| **Crew** | Bemanning op je boot, nodig om te vechten en te varen | Crewleden inhuren met **goud** |
| **Health** | Je eigen leven | **Eten** regelen |

### Spelverloop
1. Je hakt hout op het land en bouwt daarmee een **boot**.
2. Met de boot en een crew ga je het water op.
3. Je kunt **andere boten aanvallen** en **steden plunderen**.
4. Wordt jouw boot aangevallen, dan raakt hij **kapot**. Je moet hem dan weer repareren met hout.
5. Bij gevechten en plunderingen kunnen **crewleden doodgaan**, dus je moet nieuwe inhuren.
6. Ook jij zelf verliest health, en daarvoor moet je **eten** regelen.

### Goud verdienen
- Schepen plunderen
- Steden plunderen
- Klusjes doen voor de inwoners van je eigen vikingdorp

## Art-stijl (vast)

- **NES-stijl**: beperkt palet, felle kleuren en een **zwarte omlijning** rond elk object.
- **2.5D**: je kijkt een beetje van bovenaf, zoals in Zelda. Je ziet de bovenkant van de helm en objecten hebben een **schaduwellips** onder zich.
- Het licht valt van **linksboven**, dus de rechter- en onderkant van elk object is donkerder.
- Schaal altijd met `imageSmoothingEnabled = false` en `image-rendering: pixelated`.

### NES-palet (meest gebruikt)
| Gebruik | Hex |
|---|---|
| Omlijning | `#000000` |
| Helm / staal | `#bcbcbc`, schaduw `#7c7c7c`, glans `#fcfcfc` |
| Goud / helmband | `#f8b800`, schaduw `#ac7c00` |
| Huid | `#fcbcb0`, schaduw `#e09070` |
| Baard (oranje) | `#e45c10`, schaduw `#a81000` |
| Tuniek (blauw) | `#0058f8`, schaduw `#0000bc` |
| Leer / riem / laarzen | `#503000` |
| Gras | `#58d854` / `#4cc44c`, accenten `#00a800`, `#b8f818` |
| Water | `#0058f8`, `#3cbcfc`, schuim `#a4e4fc` |

## Assets

### Speler — `assets/speler/speler_spritesheet.png`
Het speler-figuur is gebaseerd op de originele schets in `assets/concept/originele-schets.png`. Hij heeft een hoorntjeshelm, een oranje baard, een blauwe tuniek en een bijl.

- Elk frame is **20×24 px**. De voeten staan op rij 21 en de schaduw zit in het plaatje.
- Bij het tekenen is het ankerpunt `x - 10, y - 21`, waarbij `(x, y)` de positie van de voeten is.

| Rij | Inhoud | Kolom 0 | Kolom 1 | Kolom 2 |
|---|---|---|---|---|
| 0 | Lopen naar beneden (voorkant) | stil | stap L | stap R |
| 1 | Lopen naar boven (achterkant) | stil | stap | stap |
| 2 | Lopen naar rechts | stil | stap | stap |
| 3 | Hakken (naar rechts) | uithalen | slaan | — |
| 4 | Lopen naar links | stil | stap | stap |
| 5 | Schuin rechts-onder | stil | stap L | stap R |
| 6 | Schuin links-onder | stil | stap L | stap R |
| 7 | Schuin rechts-boven | stil | stap | stap |
| 8 | Schuin links-boven | stil | stap | stap |

- De loopcyclus is frames `1, 0, 2, 0`, met 0,15 s per frame. Bij sprinten gaat de animatie 1,6 keer zo snel.
- De **bijl zit altijd in de rechterhand**. Daarom is naar links lopen een eigen rij en geen spiegeling. Alleen het hakken naar links wordt nog gespiegeld.
- Bij schuin lopen zit de bijl dichtbij (rechts-onder, rechts-boven) of achter het lijf (links-onder, links-boven).
- De sheet wordt gemaakt door `tools/speler.py`: met de hand gepixelde lagen (benen, romp, armen, hoofd, bijl) die per frame worden samengesteld.
- Bij de stapframes zakt het lijf 1 px, komt één voet van de grond en zwaaien de armen tegengesteld mee.

### Speler vechten — `assets/speler/speler_vechten.png`
- Hakken en het schild in **alle acht richtingen**. Elk vak is **32×32**: het lijf staat erin als een gewoon frame, verschoven met (6, 8). De voeten staan op `(16, 29)`, dus het ankerpunt is `x - 16, y - 29`.
- Rij 0-7 hakken (kolom 0 uithalen, 1 slaan), rij 8-15 schild (kolom 0 stil, 1 stap L, 2 stap R). Richtingvolgorde: onder, boven, rechts, links, rechts-onder, links-onder, rechts-boven, links-boven.
- De bijl blijft in de rechterhand en het schild in de linkerhand; niets wordt gespiegeld. Een hand achter het lijf wordt eerst (en donkerder) getekend.
- Het schild is rond, rood en goud in vieren met een stalen knop; van achteren zie je de planken en de handgreep.
- Gemaakt door `tools/speler_vechten.py`, met de lagen uit `tools/speler.py`.

### Crew en NPC's — `assets/crew/`
Elk figuur is 20×24 px en staat ook in `crew_spritesheet.png`, telkens 20 px breed.

| Bestand | Figuur | Rol |
|---|---|---|
| `viking_hoofdman.png` | Gouden helm, witte baard, rode cape | Dorpsoudste, geeft klusjes voor goud |
| `viking_speervechter.png` | Jong, blonde vlechten, speer | Crew: snel, veel bereik |
| `viking_berserker.png` | Wolvenhuid, oorlogsverf, twee bijlen | Crew: sterk dichtbij |
| `viking_schildmuur.png` | Gesloten helm, groot schild | Crew: tank |
| `viking_schildmaagd.png` | Rode vlechten, zwaard en schild | Crew: allrounder |
| `viking_runenmeester.png` | Paarse mantel, staf met runensteen | Healer of reparateur |

- Ze worden gemaakt door `tools/crew.py`, in dezelfde stijl en met dezelfde lagen-aanpak als de speler (romp, benen en armen zijn gedeeld; hoofd en wapens per figuur).
- `crew_lopen.png` (60×144) heeft per figuur een rij met de voorkant: stil, stap L, stap R. De loopcyclus is dezelfde als bij de speler.
- Er is nog alleen een voorkant. Lopen in de andere richtingen volgt nog.

### Bomen — `assets/wereld/bomen_spritesheet.png`
- Elk frame is **32×40 px**, met de voet van de stam op `(16, 38)`.
- Elke rij is een soort, in deze volgorde: **eik, berk, spar, den, lijsterbes, esdoorn, appel, jong boompje**.
- Kolom 0 tot en met 3 zijn de bladstanden: vol, minder blad, weinig blad en kaal. Kolom 4 is de stronk.
- Bij elke hak verliest de boom bladeren die naar beneden dwarrelen, in de kleuren van die soort. Bij de 4e hak valt hij om. Er is bewust **geen levensbalk**.
- De sheet wordt gemaakt door `tools/bomen.py`. Elke boom bestaat uit een stam, takken en bladplukken. De takken zijn in alle bladstanden hetzelfde; per stand vallen er plukken weg, zodat je de takken steeds beter ziet.
- Elke pluk krijgt licht van linksboven en een donkere rand waar hij voor een andere pluk hangt. Stammen hebben schorsgroeven en wortels.
- Onder een staande boom tekent het spel zelf de schaduw. De stronk heeft zijn schaduw in het plaatje, met het zaagvlak en de jaarringen van bovenaf.

### Houtblokken — `assets/wereld/houtblokken_spritesheet.png`
- Elk blok is **12×8 px**, met per boomsoort een rij in dezelfde volgorde als de bomen.
- Het blok heeft de kleur van de stam waar het vandaan komt. De berk geeft een wit blok met zwarte vlekjes, en het jonge boompje een dun takje.
- Het blok ligt in 2.5D: links het zaagvlak met jaarringen, rechts de schors met een takstompje. Ook gemaakt door `tools/bomen.py`.

### Stenen — `assets/wereld/stenen_spritesheet.png`
- Steen is het vierde materiaal, naast hout, goud en eten. Je hakt het met de bijl uit rotsblokken.
- Elk frame is **24×20 px**, met de voet op `(12, 17)`. Rij 0 is grijs graniet (in de wei), rij 1 een mossige kei (in het bos).
- Kolom 0 tot en met 3: heel, gebarsten, gebroken (een stuk eraf) en gruis (leeggehakt). Het spel tekent de schaduw.
- `steenblokken_spritesheet.png`: het blokje dat je oppakt, **10×8 px**, rij per soort. Rij 0 is ook het steen-icoon in de HUD.
- Gemaakt door `tools/stenen.py`.

### Wolf — `assets/bos/wolf_spritesheet.png`
- De eerste vijand in het bos. Elk frame is **24×20 px**; de voeten staan op rij 17, dus het ankerpunt is `x - 12, y - 17`.
- Rij 0 is de grijze wolf, rij 1 de zwarte roedelleider.
- Kolom 0 stil, 1 en 2 stappen, 3 sprong (bek open), 4 huilen (zittend, kop omhoog).
- De wolf kijkt naar rechts; naar links wordt gespiegeld, want hij heeft geen wapen.
- Gemaakt door `tools/wolf.py`, met lagen (poten, staart, lijf, buik, kop, oor) via `tools/pixel.py`.

### Overige vijanden en plekken — `assets/bos/`
Gemaakt door `tools/vijanden.py` (met de lagen van `tools/crew.py` voor de mensen en `tools/pixel.py` voor de rest).
- `vijanden_spritesheet.png`: elk vak **32×32**, voeten op `(16, 30)`, ankerpunt `x - 16, y - 30`. Rijen: zwijn, beer, rover, rivaal, boogschutter, draugr, trol, vaettr, spin, raaf, wolvenleider. Kolommen: 0 stil, 1 en 2 stappen, 3 aanval (raaf: 0/1 vliegen, 2 zitten, 3 duik). Geen schaduw: die tekent het spel.
- Dieren (zwijn, beer, spin, raaf, wolvenleider) zijn in zijaanzicht naar rechts en worden gespiegeld. Mensen en wezens kijken naar voren zoals de crew en worden niet gespiegeld.
- De wolvenleider is de wolf uit `tools/wolf.py` op 1,3× in zilverwit, met rode ogen en een litteken.
- `plekken.png` + `plekken.json` (per stuk `[x, y, w, h, voet_x, voet_y]`): zuil, afgebroken zuil, muurstuk, grafheuvel, grotingang (64×46), palissadepaal, vaandel, vijandige hut (de hut, donker en verweerd) en kist dicht/open.
- `buit.png`: vakjes van 12×10: pijl, steen, web, wolvenhuid, berenvacht, vlees, botje, runensteen.

### Zee — `assets/zee/`
- `schip_spritesheet.png`: het vikingschip, elk frame **48×48 px**.
  - Er zijn **16 kolommen**. Dat zijn de richtingen in stappen van 22,5°: kolom 0 is naar rechts (oost), kolom 4 naar beneden, kolom 8 naar links en kolom 12 naar boven.
  - Er zijn **3 rijen** voor de zeilstand: rij 0 is gestreken, rij 1 half gehesen en rij 2 vol.
  - Het midden van de romp ligt op `(24, 32)`.
  - Het schip heeft een drakenkop, rode en gele schilden langs de reling, roeibanken, een rood-wit gestreept zeil en een viking aan het roer.
- `eiland.png` (72×52), `rots.png` (18×14) en `ton.png` (10×10).
- In 2.5D wordt de grondrichting verticaal samengedrukt met **0,6** (`YS`). Dat geldt zowel voor het tekenen van het schip als voor de bewegingsrichting.
- `roeiboot_spritesheet.png` en `vijand_spritesheet.png` hebben elk 16 richtingen in 1 rij. Elk frame is **60×60 px**, met het midden van de romp op `(30, 40)`.
- De assets worden gegenereerd door `tools/zee.py` (drakar, eiland, rots en ton) en `tools/zee_extra.py` (roeiboot en vijand), allebei met de helper `tools/pixel.py`.
- **De drakar in drie staten** — `tools/drakar.py`:
  - `drakar_romp.png` (16×3) en `drakar_zeil.png` (16×10): het schip in twee lagen, zodat de crew ertussen past. Volgorde: romp, crew achter de mast, mast en zeil, crew voor de mast. Frames 48×48, midden van de romp op `(24, 32)`, kolommen als bij `schip_spritesheet.png`.
  - Romprij = schade: 0 heel, 1 beschadigd (gaten, schilden kwijt, scheuren), 2 kapot (grote gaten, water in de romp, drakenkop afgebroken). Zeilrij = `schade × 3 + zeilstand`, met gaten en een rafelige rand bij schade; rij 9 is een afgebroken mast (wrak).
  - Schade per romp: boven 60 heel, boven 30 beschadigd, anders kapot (`drakarSchade()`).
  - `drakar_aanbouw.png`: 5 frames van 48×40, zijaanzicht op bokken op het strand (grond op `(24, 36)`): kiel en stevens, spanten, onderste planken, romp dicht, klaar met schilden en mast.
  - `crew_aanboord.png`: kleine crewleden van 7×8 (voet op `(3, 7)`), kolom 0 gezicht, kolom 1 rug, rij per figuur in de volgorde van `assets/crew`.
  - Tekenen gaat via `testveld/drakar.js` (`tekenDrakar`), gedeeld door varen en de eilandwereld. Er zijn 8 plekken op de roeibanken; vaart het schip naar beneden, dan zie je de ruggen van de roeiers.
- `tools/boten.py` bevat zes scheepsontwerpen: drakar, knarr, snekkja, roeiboot, ravenschip en zeeslang. Gekozen is de **drakar**; de roeiboot dient als noodboot. De knarr en het ravenschip kunnen later als handels- of baasschip dienen.

### Dorp — `assets/dorp/`
Gemaakt door `tools/huisjes.py`. De schaduw zit in het plaatje. Het ankerpunt is het midden van de deurdrempel (of de voorkant).

| Bestand | Maat | Anker | Rol in het spel |
|---|---|---|---|
| `langhuis.png` | 88×69 | (43, 62) | Hoofdman: klusjes voor goud, crew inhuren |
| `hut.png` | 48×55 | (23, 49) | Inwoners die klusjes geven |
| `smidse.png` | 60×56 | (30, 47) | Speren en gereedschap |
| `opslag.png` | 40×58 | (20, 52) | Voorraad hout en eten (op palen, met ladder) |
| `kraam.png` | 44×42 | (21, 36) | Eten kopen voor health |

- Deuren zijn 18 px hoog, zodat de speler (ongeveer 20 px) er net door past.
- Het langhuis heeft een spanendak met drakenkoppen, de hut een strodak, de smidse een plankendak en de opslag een grasdak. De kraam heeft een rood-wit doek, net als het zeil.
- De scheepswerf ligt in de eilandwereld op het strand naast de steiger (zie hieronder).

## Het spel — `testveld/wereld.html`
Alle testvelden samen in één spel (Aron wilde één spel): het dorp, het bos met de beek, alle vijanden, de werf en de zee. De startpagina toont het bovenaan als "Speel het spel"; de losse testvelden (zee, speler, dorp) staan eronder.
- Uit het oude testveld gevecht zitten nu in het spel: de test-opties **Onkwetsbaar**, **BARBAREN TERUG** en **HEALTH VOL**. De barbarendorpen (vijandige dorpen) liggen willekeurig op het eiland, net als de rest: Aron wil dat het eiland random gegenereerd wordt, dus geen vaste plekken.
- Bronbestanden: `testveld/wereld.src.html` (opmaak) en `testveld/wereld.script.js` (spel). `python3 tools/bouw_wereld.py` voegt ze samen en bakt de assets erin.
- De wereld is **één groot eiland**: `LW×LH` = 1400×1040 px land met een rand zee van `ZEE=120` px eromheen, samen 1640×1280. Aron wilde het eiland groot. Het dorp (400×288) ligt in het midden, verschoven met `DX=(LW-400)/2+ZEE, DY=(LH-288)/2+ZEE`. Het beeld is 256×176.
- **De kust** (`kust[]`): elke keer een andere, grillige vorm (vervormde ruis, met schiereilanden, baaien en soms een lagune), met strand, een schuimrand, ondiep water en diepe zee. Rond het dorp is het altijd land; losse stukjes land worden zandbanken. Aron wil geen ronde eilanden. In het ondiepe kun je waden (langzamer, je zakt weg), de diepe zee houdt je tegen. Wolven komen niet in het water.
- Het pad naar het zuiden loopt door tot een **steiger** op het strand.
- **Uitvaren**: bij de drakar aan de steiger is kort op ACTIE uitvaren en ACTIE vasthouden repareren. Je hebt minstens 1 crew nodig (behalve met "Gratis bouwen") en de romp moet minstens 40 zijn (`ZEE_MIN`).
  - Op zee draait de zeecode uit `testveld/zee.js` (dezelfde als het testveld varen). De zee is `ZW×ZH` = 1120×820 (gevecht 900×660), met 7 kleine eilanden met steiger, rotsen, tonnen en 3 vijandige schepen.
  - Je eigen eiland ligt in het midden, **8× verkleind** (`ZS`), getekend uit de echte kust, het bos (alleen bomen die nog staan), paden, de beek en de gebouwen die staan (`tekenThuis()`). De steiger ligt op dezelfde plek. Botsen gaat met de echte kust (`thuis.vast`).
  - Besturing op zee: ←/→ sturen, ↑/↓ zeil, ACTIE/spatie of linkermuis gooit speren, R of de knop SCHILD (heet dan REPAREER) repareert bij een eiland, M de zeekaart.
  - Meer je met gestreken zeil aan bij je eigen steiger ("THUIS!"), dan stap je met ACTIE aan land (`aanLand()`). Goud en hout van zee komen bij wat je draagt. Gesneuvelde crew telt af van `stand.crew`; een gesneuvelde ingehuurde dorpeling staat weer in het dorp als nieuwe rekruut.
  - Zink je, dan vaar je in de roeiboot verder. Kom je zo thuis, dan ligt de drakar als wrak aan de steiger en herstel je hem met hout.
  - Het land staat stil zolang je op zee bent (vijanden, dag en nacht).
- **Scheepswerf** (`WERF`, links van de steiger): hier bouw je de drakar in 5 fasen (`DRAKAR_BOUW`: 8, 8, 12 en 12 hout, en als laatste 6 hout + 4 steen als ballast). Elke fase duurt 1,5 s. Daarna laat je hem met ACTIE te water en ligt hij aan de steiger, met je ingehuurde crew zichtbaar aan boord.
  - Kapot (romp onder 100): houd ACTIE ingedrukt bij het schip, 1 hout per +5. Onder 30 is de mast afgebroken en lekt hij.
  - De optie "Drakar kapot" maakt het schip meteen af en zet de romp op 20, om repareren te testen. "Gratis bouwen" geldt ook voor de werf.
- **Willekeurige bossen**: een zaadje bepaalt de wereld. `?seed=123` in de URL geeft steeds hetzelfde bos; de knop NIEUW BOS maakt een nieuw.
  - Bosdichtheid komt uit ruis (`dicht()`, drempel `BOSDREMPEL`), met open plekjes. Rond het dorp (`DORP`, een ellips) groeit geen bos.
  - Het bostype wisselt per streek: naaldbos (spar, den), loofbos of gemengd, met jonge boompjes aan de bosrand.
  - Een **beek** ontspringt in het noorden van het eiland en stroomt links of rechts van het dorp naar zee, met dezelfde watereffecten als het testveld lopen.
  - Rotsblokken liggen in rotsige stukken; in het bos zijn ze bemost.
  - `PLEKKEN`: vier open plekken (straal 50) ver van het dorp, zonder bos, rotsen of wolvenholen. Die zijn voor later: **ruïnes en vijandige dorpen**. Met Hitboxen aan zie je ze als gele stippellijn.
- **Steen**: 4 hakken per rotsblok. Bij de 2e hak valt er 1 steenblokje af en bij de 4e nog 2. Na 40 s ligt er een nieuw blok.
- **De stad opbouwen**: er is **geen vaste volgorde**; de speler kiest zelf wat hij bouwt (Aron wilde dat zo). De lijst `BOUWLIJST` bovenin het script geeft per gebouw de prijs (hout, steen) en hoeveel crew er extra kan slapen.
  - Bij elk gebouw dat nog niet staat, staan paaltjes en een bouwbord met naam, prijs en "+2 CREW". Bij het bord druk je op actie; heb je genoeg, dan wordt het gebouw in 1,5 s opgetrokken.
  - **Crew**: je begint met 0 crew en 0 plekken. Elke hut geeft +2 plekken (max nu 4). Zonder vrije plek wil niemand mee. In de HUD is de crew een rij vakjes, één per plek.
  - Inhuren (`huur()`): speervechter (15 goud) en schildmuur (20) bij het langhuis, berserker (30) bij de smidse en runenmeester (25) bij de tweede hut. Zo heeft elke plek iemand. De runenmeester en berserker geven ook nog tips (`tip`).
  - **Smidse** (`SMID`, `smidActie()`): bij de deur van de smidse koop je upgrades. ACTIE toont een aanbod, nog eens ACTIE koopt het (of toont het volgende als je te weinig hebt). Scherpe bijl (60 goud, 6 steen: 2 schade per slag, boom valt na 3 hakken), IJzeren schild (50 goud, 8 hout, 6 steen: blokt zo'n 90° en je loopt er ×0,75 mee), Bontmantel (40 goud, 3 wolvenhuiden, 1 berenvacht: een kwart minder schade op land), Meer speren (70 goud, 12 hout: 5 speren van 7 schade op zee) en IJzerbeslag (80 goud, 20 hout, 8 steen: een derde minder schade aan de romp). Dit is een begin van het dorp als skilltree.
  - Dorpelingen horen bij een gebouw (`bij`) en verschijnen pas als dat gebouw er staat.
  - De optie "Gratis bouwen" is om snel te testen.
- **Bomen komen niet terug**: een omgehakte boom blijft een stronk (Aron wilde dat zo). Rotsblokken komen wel terug.
- **Wolven**: vijf holen diep in het bos, elk met een roedel van 2 of 3 wolven (één zwarte leider).
  - Ze zwerven rond het hol en huilen af en toe. Kom je binnen 100 px, dan huilt de roedel en begint de jacht.
  - Ze omsingelen je en springen één voor één (6 schade). Daarna nemen ze even afstand.
  - Jachtsnelheid is 62: sneller dan lopen (48), langzamer dan sprinten (86). In het dorp (`veilig()`) en in de beek komen ze niet.
  - 3 bijlslagen en de wolf is verslagen. Na 30 s komt hij terug bij het hol.
  - De waarden staan per type in `VIJAND`, zodat er later makkelijk andere vijanden bij kunnen.
- **Avontuur** (`testveld/avontuur.js`, door `tools/bouw_wereld.py` achter `wereld.script.js` geplakt): plekken, de andere vijanden, dag en nacht en de opdrachten. Plaatsing gaat alleen met `binnen()`/`kustAt()`, dus het werkt ook als het eiland een andere vorm krijgt.
  - **Vijandige dorpen** (2): een palissade met een poort naar ons dorp, twee donkere hutten, een vaandel, 2 rivaliserende vikingen en 2 boogschutters. Alles verslagen = het dorp is vrij en de kist (80 goud) gaat open.
  - **Ruïnes** (2, liefst in het bos): zuilen en muren rond een grafheuvel met runensteen, bewaakt door 3 draugr. Vrij = kist met 40 goud.
  - **Grotten** (2, liefst in rotsige stukken): een ingang in een rotsheuvel. Loop je de opening in, dan sta je in de grot: een eigen kaartje (360×270) met gangen en zalen, donker met een fakkellicht om de speler. Naar beneden lopen = weer buiten. De trollengrot heeft de trol en 2 spinnen, de spinnengrot 5 spinnen en veel webben (web = langzamer lopen). In de verste zaal staat een kist.
  - Kisten gaan pas open (ACTIE) als de plek vrij is. Vijanden in dorpen, ruïnes en grotten komen niet terug.
  - **Vijanden**, waarden per type in `VIJAND` (hp = aantal bijlslagen). Gedrag: `vechter` (loopt op je af en slaat), `stormer` (stormt recht op je af en botst tegen bomen), `schutter` (houdt afstand en schiet), `vlieger` (zwermt en duikt), `geest` (teleporteert) en zonder gedrag de roedel van de wolf.
    - Een vijand die op een plek verschijnt waar hij niet weg kan (grafheuvel, rots), schuift `nieuweVijand()` naar een vrije plek vlakbij. Beren staan niet bij de werf, de steiger of het pad.
    - Wolf: laat een **wolvenhuid** vallen. Wolvenleider (10 hp, zilverwit) in het hol het verst van het dorp: 2 huiden en 25 goud.
    - Everzwijn (4 hp, stormt, vlees = +20 health), beer (9 hp, berenvacht en vlees), rover (steelt hout en steen en rent weg; versla hem en je krijgt alles terug), raven (zwermen van 4 in de wei), bosgeest/vaettr (alleen 's nachts, verdwijnt en duikt naast je op).
    - Draugr in ruïnes, rivaal en boogschutter (pijlen) in vijandige dorpen, trol (20 hp, gooit stenen, slaat dichtbij) en reuzenspin (schiet web) in grotten.
  - **Dag en nacht**: een dag duurt 210 s (`DAG`), met schemer en een nacht van 40 s waarin het beeld donkerblauw wordt. Rechtsboven een zon of maan.
  - **Opdrachten** van de hoofdman (`OPDRACHTEN`), één tegelijk, het doel ligt vast zodra je hem krijgt: 3 wolvenhuiden (40 goud), ruïne vrijmaken (60), 2 berenvachten (70), vijandig dorp (100), trol (120), wolvenleider (150). Daarna kun je huiden blijven brengen (3 voor 30). De oude klus "5 hout voor 20 goud" is weg. De huidige opdracht staat onder de HUD.
  - Op de kaart (M) en de minikaart: dorpen als rood vaandel, ruïnes als zuilen, grotten als grijze heuvel; vrij = goud streepje.
- **Health zakt niet vanzelf** (Aron wilde dat niet), alleen door treffers. Eten bij de kraam (+25) en zwijnenvlees (+20) maken je beter. In het dorp (`veilig()`) komt health langzaam terug: +1 per 1,5 s.
- Health 0 betekent flauwvallen: je wordt wakker bij het langhuis met 50 health en je bent **alles kwijt wat je bij je draagt** (hout, steen, goud, huiden, vachten; `verliesAlles()`). De crew blijft.
- **Opslag**: staat de opslag, dan leg je met ACTIE voor de deur alles wat je draagt erin (`opslag`, `opslaan()`). Dat is veilig in het dorp. Bouwen, de drakar bouwen en repareren, crew inhuren, eten kopen en opdrachten betalen gaat eerst met wat je draagt en dan uit de opslag (`heb()` en `neem()`).
- **Slaan en schild met de muis** (Aron wilde dat zo): de **linkermuisknop** slaat met de bijl naar de muis toe, in een van de acht richtingen (vasthouden blijft slaan). De **rechtermuisknop** houdt het schild omhoog, ook naar de muis gericht. Zonder muis: SPATIE/ACTIE hakt (eerst in je kijkrichting, anders naar het dichtstbijzijnde doel) en `Q` of de knop SCHILD is het schild.
  - De bijl raakt wat in een strook vóór je ligt (`doelInRichting()`); tijdens de slag tekent het spel een witte zwiep.
  - Het schild houdt alles tegen wat binnen zo'n 70° van voren komt (`schildBlokt()`): beten, klappen, pijlen, stenen en web ("BLOK!"). Met het schild loop je half zo snel en kun je niet sprinten of hakken.
- HUD: hout, steen, goud, crew en health, plus huiden en vachten als je die hebt. Rechtsonder staat een minikaart van ongeveer 64 px breed.

- **Kaart (M) met fog of war**: net als op zee (zie hieronder), met een zicht van **80 px** rond de speler. Op de kaart: gras, bos, paden, de beek, bomen, rotsen en wolvenholen; gebouwen die al staan als huisje, het volgende bouwbord knippert, en wolven alleen als ze nu in zicht zijn. Ook de minikaart zit onder de mist. Knop KAART op touchscreens.

## Oefeneiland — `testveld/wereld.html?gevecht=1`
Dezelfde code als het spel, maar met `?gevecht` in de URL (`GEVECHT`). Staat niet meer op de startpagina:
- Een kleiner eiland (land 1000×640) met rechts van ons dorp één klein **barbarendorp** op een vaste plek (`BARBAREN`): palissade, 2 hutten, 2 rivaliserende vikingen, 2 boogschutters en een kist met 80 goud. Geen wolven, ruïnes, grotten of losse vijanden.
- De opslag en de kraam staan er al. Je begint met 12 hout, 6 steen, 30 goud en 100 health, zodat je opslaan en flauwvallen meteen kunt testen.
- De hoofdman heeft alleen de opdracht voor het vijandige dorp.

## Testveld varen — `testveld/varen.html`
- Het testveld bestaat uit de opmaak in `testveld/varen.src.html`, de zeecode in `testveld/zee.js` (`maakZee()`, gedeeld met de eilandwereld) en een dun omhulsel in `testveld/varen.script.js` (wereld, eilanden, toetsen). Met `python3 tools/bouw_varen.py` worden ze samengevoegd en worden alle assets erin gebakken.
- De wereld is 768×528 px en de camera volgt het schip. Rechtsonder staat een minikaart, waarop vijanden zwart zijn.

### Varen
- **Gekozen schip: de drakar.** Het ontwerp is te kiezen uit de zes in `tools/boten.py`.
- **Sturen** doe je met ←/→ of A/D. Bij weinig vaart draait het schip langzamer.
- **Zeil** hijs je met ↑ en strijk je met ↓, in 3 standen.
- **Snelheid** = `(14 + zeil × 44 × windfactor) × (0,5 + 0,5 × romp/100)`.
  - De crew roeit altijd mee: de basis is `6 + 2 × crew` (tot 4 roeiers), dus 14 met 4 crew.
  - Zeil: 0, 0,55 of 1.
  - Windfactor: van 0,35 recht tegen de wind in tot 1 met de wind mee.
  - Aron vond tegen de wind in varen eerst te langzaam, dus houd de ondergrens van de windfactor ruim.
- **Schade**: rotsen doen altijd schade, hoe sneller hoe meer. Tegen een eiland aan varen doet pas schade boven snelheid 30 (bijna volle vaart); rustig aanvaren geeft alleen een plons en "STRAND". Bij een treffer knippert het schip.
- **Aanmeren**: elk eiland heeft een **steiger** (`islands[..].d` is de hoek langs de oever). Kom je met gestreken zeil (snelheid ≤ 19) binnen 22 px van de ligplaats, dan glijdt het schip er vanzelf heen: achtersteven tegen de steiger, boeg naar zee, met een touw vast.
  - Aangemeerd ben je veilig: vijanden jagen niet op je. Repareren gaat er sneller (elke 0,25 s in plaats van 0,4 s).
  - Met ↑/W vaar je weer uit; daarna kun je 2 s niet opnieuw aanmeren.
  - De steiger wordt in het spel zelf als pixel-sprite getekend (planken, zwarte rand, palen, schaduw). Op de minikaart is hij een bruin puntje.
- **Zinken**: bij romp 0 zinkt de drakar en vaar je verder in de **roeiboot**. Die vaart op een vaste snelheid van 18, kan niet vechten en wordt door vijanden genegeerd.
- **Repareren** doe je aangemeerd of stil liggend bij een eiland, door R of REPAREER ingedrukt te houden. Het kost 1 hout per +5.
  - In de drakar herstel je zo de romp.
  - In de roeiboot bouw je de drakar opnieuw op. Bij 40 krijg je hem terug.

### Crew aan boord
- Je begint met 4 crew (speervechter, schildmuur, schildmaagd, berserker), die zichtbaar op de roeibanken zitten en meeroeien. Plaats voor 8.
- Elke pijl die het schip raakt heeft 10% kans dat een crewlid sneuvelt ("GESNEUVELD").
- Aangemeerd huur je nieuwe crew in met **C** of de knop CREW, voor 10 goud.
- Hoe lager de romp, hoe kapotter de drakar eruitziet (zie de drakar-assets).

### Vechten
- **Vijanden** zijn snekkja's met een donkere romp en een rood zeil. Er zijn er steeds 2 (in de eilandwereld 3), en een gezonken vijand komt na 15 s ergens anders terug. Hooguit 2 jagen er tegelijk op je (`jagers`), de rest patrouilleert.
  - Alles wat later gebeurt (tweede pijl, volgende speer, nieuwe vijand, nieuwe ton) loopt op speltijd via `straks()`, niet met `setTimeout`, zodat het stilstaat met de kaart open.
  - Ze patrouilleren, en binnen 130 px komen ze op je af. Ze cirkelen om je heen op zo'n 45 px.
  - Binnen 95 px schieten ze 2 pijlen tegelijk, die elk 4 schade doen.
  - Ze ontwijken land en rotsen.
- **Speren gooien** doe je met Spatie/F of de knop GOOI. Je gooit 3 speren, die elk 6 schade doen, met 1 s cooldown.
  - De speren richten zelf op de dichtstbijzijnde vijand binnen 95 px en houden rekening met hoe die beweegt.
- **Rammen**: je boeg tegen een vijand doet `4 + snelheid × 0,7` schade. Zelf krijg je 25% daarvan.
- **Vijand-HP** is 60. Er is geen levensbalk. Je ziet de schade aan het knipperen, rook vanaf HP 30 en zwarte rook vanaf HP 15.
- **Buit**: een gezonken vijand laat 2 tonnen goud en 3 planken achter. Elke plank is +2 hout.
- Linksonder staat een teller voor het aantal gezonken vijanden.

### Kaart (M) met fog of war
- Met **M** of de knop KAART open je een perkamentkaart over het hele beeld; het spel staat dan stil. Nog een keer M sluit hem.
- De kaart begint leeg (perkament met ruitjes). Alles binnen **100 px** van het schip wordt ontdekt, met een gerafelde NES-dither als rand. Rechtsboven staat hoeveel procent je hebt ontdekt.
- Op de kaart: zee met golfjes, eilanden met strand, bomen en steiger, rotsen, tonnen die je al hebt gezien, en vijanden alleen als ze nu binnen zicht zijn. Je schip is een knipperende pijl in de vaarrichting.
- Ook de minikaart rechtsonder is bedekt met mist tot je er bent geweest.
- De code staat los in `testveld/kaart.js` (`maakKaart`), en wordt ook in de landwereld gebruikt; `tools/bouw_varen.py` en `tools/bouw_wereld.py` plakken hem voor het spel. De mist wordt nog niet bewaard: bij herladen begin je opnieuw.

### Overig
- Tonnen met 5 tot 15 goud drijven op zee en komen na 8 s ergens anders terug.
- Verder zijn er een kielzog voor speler en vijanden, boegspray bij hoge snelheid, golfjes die met de wind meedrijven en schuim rond eilanden en rotsen.

## Testveld dorp — `testveld/dorp.html`
- Net als bij varen zijn er twee bronbestanden: `testveld/dorp.src.html` (opmaak, dezelfde als het testveld lopen) en `testveld/dorp.script.js` (het spel). `python3 tools/bouw_dorp.py` voegt ze samen en bakt de assets erin.
- De wereld is 400×288 px; het beeld is 256×176 en de camera volgt de speler.
- Zes gebouwen (langhuis, twee hutten, smidse, opslag, kraam) met een botsvlak op de grond (`BOUW[..].voet`). Achter een dak kun je langslopen, want alles wordt op y gesorteerd.
- **Spatie/E of ACTIE** praat met een dorpeling als je naast hem staat (er verschijnt een wolkje), en hakt anders. Vasthouden blijft hakken.
- Spelletje om de balken te testen: je begint met 10 goud en 70 health. Health zakt niet vanzelf.
  - **Hoofdman**: breng 5 hout en je krijgt 20 goud.
  - **Speervechter** (15 goud) en **Schildmuur** (20 goud) kun je inhuren; ze gaan dan mee als crew.
  - **Schildmaagd** bij de kraam: eten voor 5 goud, +25 health.
  - **Berserker** bij de smidse en **Runenmeester** zeggen alleen iets.
- Rook uit de schoorsteen van de smidse en het rookgat van het langhuis; de kolen gloeien. 14 bomen rond het dorp om te hakken.
- HUD bovenaan: hout, goud, een crewbalk (max 4) en een healthbalk die knippert onder 25.

## Testveld lopen — `testveld/index.html`
Een losse HTML-pagina zonder afhankelijkheden, met alle sprites als base64 ingebakken. Het veld is 256×176 px en wordt opgeschaald.

- Je loopt in 8 richtingen met de pijltjes of WASD (twee tegelijk is schuin), sprint met Shift en hakt met de spatiebalk. Op touchscreens is er een d-pad waarover je je duim kunt schuiven (ook schuin), en knoppen voor REN (aan/uit) en HAK.
- Er staan 10 bomen van 8 soorten. Ze verliezen blad, vallen om, laten houtblokken vallen en groeien na 15 s terug.
- Achter de speler verschijnen voetstapjes in het gras.
- Door het veld loopt een **beek** met stromend water. Daarin:
  - zakt de speler weg en loopt hij langzamer (×0,55);
  - ontstaan kringen en spetters;
  - laat hij daarna natte voetstappen achter;
  - drijven houtblokken en blaadjes mee met de stroming.
- Er zijn debugopties voor hitboxen en slow-motion.

## Wat Aron goed vindt en wat niet
- **Goed**: de chunky voor- en achterkant, de loopanimatie, het schudden van de boom bij een hak, bomen die langzaam blad verliezen, en zichtbare takken.
- **Niet goed**: dunne of voorovergebogen zijaanzichten, een plat achterhoofd, en levensbalken op bomen.
- **Hoorns zitten aan de zijkanten van de helm.** In het zijaanzicht zie je daarom één hoorn die uit het midden van de helm omhoog buigt, niet één voor en één achter.
- Vier varianten moeten echt verschillen in silhouet en karakter, niet alleen in kleur of formaat.
- **Schuin (3/4-aanzicht)**: de helm blijft recht boven het lijf en het hoofd houdt dezelfde ronde omtrek als de voor- of achterkant. Alleen het gezicht en de baard schuiven daarbinnen mee. Een verschoven hoofd, een bolling of een baardstrook langs de schouder vond Aron er raar uitzien.

## Vijanden op het eiland
Alle vijanden uit de lijst zijn gebouwd (zie Avontuur bij het testveld dorp en bos): wolf met zwarte roedelleider, wolvenleider (baas), everzwijn, beer, rover, rivaliserende viking, boogschutter, draugr, trol, bosgeest (vættr), reuzenspin en raven. De draugr bewaken nu de ruïnes (niet alleen 's nachts); de bosgeesten komen alleen 's nachts.

## Volgende stappen
- Iconen voor **hout, goud en eten**, plus een HUD met de drie balken.
- Animaties voor de crew: lopen naar boven, links en rechts (de voorkant is er al).
- Slaan en schild met de muis ook in het testveld lopen en het testveld dorp (nu alleen in de eilandwereld).
- Op zee: steden om te plunderen, en de andere eilanden betreden (nu kun je er alleen aanmeren en repareren).
