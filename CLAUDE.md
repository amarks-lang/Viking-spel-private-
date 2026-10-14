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

- De loopcyclus is frames `1, 0, 2, 0`, met 0,15 s per frame. Bij sprinten gaat de animatie 1,6 keer zo snel.
- De **bijl zit altijd in de rechterhand**. Daarom is naar links lopen een eigen rij en geen spiegeling. Alleen het hakken naar links wordt nog gespiegeld.
- Bij de stapframes zakt het lijf 1 px, komt één voet van de grond en zwaaien de armen tegengesteld mee.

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

Deze figuren zijn nog statisch en hebben alleen een voorkant, zonder animaties.

### Bomen — `assets/wereld/bomen_spritesheet.png`
- Elk frame is **32×40 px**, met de voet van de stam op `(16, 38)`.
- Elke rij is een soort, in deze volgorde: **eik, berk, spar, den, lijsterbes, esdoorn, appel, jong boompje**.
- Kolom 0 tot en met 3 zijn de bladstanden: vol, minder blad, weinig blad en kaal. Kolom 4 is de stronk.
- Bij elke hak verliest de boom bladeren die naar beneden dwarrelen, in de kleuren van die soort. Bij de 4e hak valt hij om. Er is bewust **geen levensbalk**.

### Houtblokken — `assets/wereld/houtblokken_spritesheet.png`
- Elk blok is **12×8 px**, met per boomsoort een rij in dezelfde volgorde als de bomen.
- Het blok heeft de kleur van de stam waar het vandaan komt. De berk geeft een wit blok met zwarte vlekjes, en het jonge boompje een dun takje.

### Zee — `assets/zee/`
- `schip_spritesheet.png`: het vikingschip, elk frame **48×48 px**.
  - Er zijn **16 kolommen**. Dat zijn de richtingen in stappen van 22,5°: kolom 0 is naar rechts (oost), kolom 4 naar beneden, kolom 8 naar links en kolom 12 naar boven.
  - Er zijn **3 rijen** voor de zeilstand: rij 0 is gestreken, rij 1 half gehesen en rij 2 vol.
  - Het midden van de romp ligt op `(24, 32)`.
  - Het schip heeft een drakenkop, rode en gele schilden langs de reling, roeibanken, een rood-wit gestreept zeil en een viking aan het roer.
- `eiland.png` (72×52), `rots.png` (18×14) en `ton.png` (10×10).
- In 2.5D wordt de grondrichting verticaal samengedrukt met **0,6** (`YS`). Dat geldt zowel voor het tekenen van het schip als voor de bewegingsrichting.
- De assets worden gegenereerd door `tools/zee.py`, dat de helper `tools/pixel.py` gebruikt.

## Testveld varen — `testveld/varen.html`
- De bron is `testveld/varen.src.html`. Met `python3 tools/bouw_varen.py` worden de assets erin gebakken.
- De wereld is 768×528 px en de camera volgt het schip. Rechtsonder staat een minikaart.
- **Sturen** doe je met ←/→ of A/D. Ook bij weinig vaart kan de crew het schip langzaam draaien.
- **Zeil** hijs je met ↑ en strijk je met ↓, in 3 standen. De snelheid is roeien plus zeil maal de windfactor: met de wind mee het snelst, tegen de wind in alleen roeien. De wind draait langzaam.
- **Schade**: als je botst met een rots of eiland, gaat er schade van de romp af. Hoe hoger de snelheid, hoe meer schade. Het schip stuitert terug en je krijgt splinters en schermschudden te zien. Een beschadigde romp vaart langzamer, krijgt gaten en lekt.
- **Repareren**: lig stil vlak bij een eiland en houd R of REPAREER ingedrukt. Dat kost 1 hout per +5 romp.
- **Tonnen** drijven op zee. Vaar eroverheen voor 5 tot 15 goud. Ze komen na 8 s ergens anders terug.
- Verder zijn er een kielzog, boegspray bij hoge snelheid, golfjes die met de wind meedrijven en schuim rond eilanden en rotsen.

## Testveld lopen — `testveld/index.html`
Een losse HTML-pagina zonder afhankelijkheden, met alle sprites als base64 ingebakken. Het veld is 256×176 px en wordt opgeschaald.

- Je loopt met de pijltjes of WASD, sprint met Shift en hakt met de spatiebalk. Op touchscreens zijn er knoppen voor lopen, REN (aan/uit) en HAK.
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

## Volgende stappen
- De **boot**, in drie staten: in aanbouw, heel en kapot.
- Iconen voor **hout, goud en eten**, plus een HUD met de drie balken.
- Animaties voor de crew: lopen in vier richtingen.
- Een eigen hak-animatie naar links, zodat de bijl ook daar in de rechterhand blijft.
- Op zee: vijandelijke boten, steden om te plunderen, en de crew zichtbaar op het schip.
