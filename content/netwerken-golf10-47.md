---
id: capture-offload-grote-pakketten-checksumfouten
title: Waarom een capture op de server zelf te grote pakketten en checksumfouten toont
category: netwerken
subcategory: Analyse en monitoring
description: Legt uit hoe offloadfuncties van netwerkkaarten (TSO, GSO, GRO, checksum offload) ervoor zorgen dat een capture op de host zelf pakketten groter dan de MTU en foute checksums laat zien, en hoe je dat herkent of voorkomt.
kind: concept
platform: Linux, Windows
difficulty: gevorderd
tech: [Netwerken, Wireshark, TCP, Linux]
tags: [offload, tso, gso, gro, lro, checksum-offload, wireshark, capture, misleidende-capture]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Wireshark-documentatie | https://www.wireshark.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Geen verkeerde conclusies trekken uit een capture die op een server of pc zelf is gemaakt.

## Wat je ziet

- TCP-pakketten van 10.000 of 64.000 bytes, terwijl de MTU 1500 is.
- Wireshark meldt *checksum incorrect* bij uitgaande pakketten.

Dit lijkt op een fout, maar is meestal normaal.

## De oorzaak: offloading

Moderne netwerkkaarten nemen werk over van de processor:

| Functie | Richting | Wat de kaart doet |
| --- | --- | --- |
| Checksum offload | Uitgaand | Berekent de checksum pas op de kaart |
| TSO / GSO | Uitgaand | Knipt een groot blok pas op de kaart in pakketten van MTU-grootte |
| GRO / LRO | Inkomend | Voegt ontvangen pakketten samen voordat het besturingssysteem ze ziet |

Een capture-programma op de host ziet de gegevens **voordat** de kaart zijn werk doet (uitgaand) of **nadat** pakketten zijn samengevoegd (inkomend). Op de kabel zijn de pakketten gewoon van normale grootte en met correcte checksums.

## Hoe je ermee omgaat

- Zet in Wireshark de controle van checksums uit (bij de protocolvoorkeuren van IP, TCP en UDP); die staat in recente versies standaard uit.
- Wil je zien wat er echt over de kabel gaat, capture dan op een SPAN-poort of TAP, of zet tijdelijk offloads uit op een testsysteem:

```bash
sudo ethtool -k eth0 | grep -E "segmentation|receive-offload|checksum"
sudo ethtool -K eth0 tso off gso off gro off
```

Zet ze daarna weer aan; uitzetten kost processorkracht.

## Controle achteraf

- Kun je uitleggen waarom een pakket van 64 kB in een capture op de server zelf geen bewijs is van een MTU-probleem?
---
id: wifi-beamforming-mu-mimo-ofdma
title: Beamforming, MU-MIMO en OFDMA: hoe moderne wifi meer gebruikers bedient
category: netwerken
subcategory: Draadloos
description: Legt in begrijpelijke taal uit wat spatial streams, beamforming, MU-MIMO en OFDMA zijn, wat ze in de praktijk opleveren en waarom de theoretische snelheden van access points zelden worden gehaald.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [beamforming, mu-mimo, ofdma, spatial-streams, mimo, wifi-6, capaciteit, theoretische-snelheid, clients]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De technische termen op de doos van een access point kunnen uitleggen en realistisch inschatten.

## Spatial streams en MIMO

Met meerdere antennes kan een access point meerdere gegevensstromen tegelijk versturen (**MIMO**). Een access point met "4×4" heeft vier zend- en ontvangstketens. Een telefoon heeft er meestal twee, een laptop twee. De snelheid per apparaat wordt bepaald door de kant met de minste streams.

## Beamforming

Het access point stuurt het signaal zo uit de verschillende antennes dat het bij het apparaat versterkt aankomt, in plaats van gelijk in alle richtingen. Dat geeft een sterker signaal en een hogere snelheid op enige afstand.

## MU-MIMO

**Multi-user MIMO**: het access point stuurt tegelijk verschillende streams naar verschillende apparaten, in plaats van een voor een. Werkt alleen als de apparaten het ondersteunen en op verschillende plekken staan.

## OFDMA (Wi-Fi 6 en nieuwer)

Een kanaal wordt opgedeeld in kleine stukjes (resource units). Het access point geeft meerdere apparaten tegelijk een stukje. Vooral nuttig bij veel apparaten met weinig data (chat, sensoren, spraak), omdat ze niet meer elk op hun beurt het hele kanaal hoeven te gebruiken.

## Waarom de doos overdrijft

De opgegeven snelheid (bijvoorbeeld "5400 Mbit/s") is de som van alle radio's, met de breedste kanalen en de maximale streams, onder ideale omstandigheden. In de praktijk:

- delen alle gebruikers de capaciteit;
- haalt een apparaat met twee streams op enige afstand een fractie daarvan;
- gaat een deel op aan overhead en beheerverkeer.

## Controle achteraf

- Meet met één laptop dicht bij het access point en op tien meter afstand, en vergelijk de resultaten met de opgegeven snelheid.
---
id: wifi-antennes-omni-richt-dbi-eirp
title: Wifi-antennes: rondstralend of gericht, dBi en EIRP
category: netwerken
subcategory: Draadloos
description: Legt uit wat het verschil is tussen rondstralende en gerichte antennes, wat versterking in dBi betekent, hoe je het uitgestraalde vermogen (EIRP) berekent en waar de wettelijke grenzen liggen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [antenne, omnidirectioneel, richtantenne, dbi, eirp, zendvermogen, stralingspatroon, buitenwifi, regelgeving]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: ETSI EN 300 328 | https://www.etsi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een geschikte antenne kiezen voor bijvoorbeeld een magazijn, gang, sporthal of buitenterrein.

## Soorten antennes

| Soort | Stralingspatroon | Gebruik |
| --- | --- | --- |
| Omnidirectioneel (rondstralend) | Rondom, als een donut | Kantoren, standaard plafondmontage |
| Sector / patch | Een kegel in één richting | Gangen, zalen, buitengevels |
| Richtantenne (yagi, schotel) | Smalle bundel | Point-to-point-verbindingen |

Let op: een plafondantenne straalt vooral zijwaarts en naar beneden. Monteren aan de muur met dezelfde antenne geeft een ander patroon.

## Versterking (dBi)

Een antenne maakt geen extra vermogen, maar **richt** het. Een hogere versterking betekent: verder in de hoofdrichting, minder in andere richtingen. Elke 3 dB is een verdubbeling van het vermogen in die richting.

## EIRP

Het effectief uitgestraalde vermogen:

```text
EIRP (dBm) = zendvermogen (dBm) − kabelverlies (dB) + antenneversterking (dBi)
```

Voorbeeld: 17 dBm zendvermogen, 1 dB kabelverlies, 6 dBi antenne → EIRP = 22 dBm.

## Wettelijke grenzen

Er geldt een maximaal EIRP per band (in Europa onder andere 20 dBm voor 2,4 GHz, en afhankelijk van het kanaal tot 23 of 30 dBm voor 5 GHz). Met een sterke antenne moet het zendvermogen dus omlaag. Professionele access points houden hier rekening mee als het antennetype goed is ingesteld.

## Controle achteraf

- Controleer in de controller dat het juiste antennetype is ingesteld, zodat het zendvermogen binnen de grenzen blijft.
---
id: diagnosepad-poe-apparaat-start-niet
title: Diagnosepad: een PoE-apparaat start niet of herstart steeds
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan voor access points, camera's of telefoons die via PoE niet opstarten of steeds herstarten, met controles op PoE-standaard, budget, kabel, poortinstellingen en het apparaat.
kind: troubleshooting
platform: Cisco IOS en andere switches
difficulty: beginner
tech: [Netwerken, PoE, Switching]
tags: [poe, poe-probleem, power-inline, poe-budget, 802-3at, kabel, herstart, access-point, diagnosepad]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IEEE 802.3bt | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel vinden waarom een apparaat geen of te weinig stroom krijgt via de netwerkkabel.

## Stap 1: wat zegt de switch?

```text
show power inline GigabitEthernet1/0/20
show power inline GigabitEthernet1/0/20 detail
show logging | include ILPOWER
```

| Status | Betekenis |
| --- | --- |
| `on` met een vermogen | Stroom wordt geleverd |
| `off` | PoE uitgeschakeld of geen apparaat herkend |
| `faulty` | Fout gedetecteerd (kortsluiting, te veel stroom) |
| `power-deny` | Onvoldoende budget of te hoge klasse voor de poort |

## Stap 2: standaard en klasse

Vraagt het apparaat PoE+ (802.3at, tot 30 W) of PoE++ (802.3bt), terwijl de poort alleen 802.3af (15,4 W) levert? Dan start het niet of in een beperkte modus.

## Stap 3: budget

Is het totale budget van de switch op, dan worden nieuwe apparaten geweigerd. Controleer `show power inline` (totaal) en de prioriteiten.

## Stap 4: kabel

- Een beschadigde kabel of slechte connector kan de stroomvoorziening verstoren, vooral bij hoge vermogens.
- Zeer lange of dunne kabels (bijvoorbeeld goedkope CCA-kabel in plaats van koper) geven te veel verlies.

Test met een korte, goede kabel direct op de switch.

## Stap 5: herstarten onder belasting

Een access point dat opstart en dan herstart, vraagt mogelijk meer vermogen zodra de radio's aangaan. Controleer de maximale behoefte in de specificaties.

## Stap 6: poort opnieuw laten detecteren

```text
interface GigabitEthernet1/0/20
 power inline never
 power inline auto
```

## Controle achteraf

- `show power inline` toont het apparaat met het verwachte vermogen, en het blijft een dag zonder herstart.
---
id: koperbekabeling-certificeren-meetwaarden
title: Koperbekabeling certificeren: wat de meetwaarden betekenen
category: netwerken
subcategory: Bekabeling en Ethernet
description: Legt uit wat een certificeringstest van koperen netwerkbekabeling meet, zoals wiremap, lengte, demping, NEXT en return loss, wat een permanent-link- en een kanaaltest zijn en hoe je een rapport leest.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Bekabeling, Ethernet]
tags: [certificering, kabeltest, wiremap, next, return-loss, insertion-loss, permanent-link, kanaaltest, rapport]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: TIA-568 / ISO/IEC 11801 | https://tiaonline.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een certificeringsrapport van een installateur kunnen beoordelen bij de oplevering.

## Testvormen

| Test | Meet |
| --- | --- |
| Permanent link | Alleen de vaste kabel van patchpaneel tot wandcontactdoos (maximaal 90 m) |
| Kanaal (channel) | Het hele pad inclusief patchkabels (maximaal 100 m) |

Bij oplevering wordt meestal de **permanent link** getest, omdat patchkabels later nog wisselen.

## Belangrijkste meetwaarden

| Meting | Wat het betekent |
| --- | --- |
| Wiremap | Alle aders goed aangesloten, geen kruisingen of onderbrekingen |
| Lengte | Binnen de toegestane lengte |
| Insertion loss (demping) | Hoeveel signaal onderweg verloren gaat |
| NEXT (near-end crosstalk) | Overspraak tussen paren aan dezelfde kant; vaak het gevolg van te ver ontvlochten aders bij de connector |
| Return loss | Signaal dat terugkaatst door onregelmatigheden, zoals een slechte connector of geknikte kabel |
| Propagation delay en skew | Looptijd en verschil tussen de paren |

## Rapport lezen

- Elke link krijgt **PASS** of **FAIL** tegen de gekozen norm (bijvoorbeeld Cat6A permanent link).
- Een **marge** geeft aan hoeveel ruimte er nog is ten opzichte van de grens; een PASS met een kleine marge is kwetsbaar.
- Een "PASS*" betekent dat de meting binnen de meetonzekerheid van de tester valt; vraag om toelichting.

## Controle achteraf

- Elke link uit de documentatie komt voor in het rapport met een PASS tegen de afgesproken norm, en de tester was gekalibreerd.
---
id: glasvezel-meten-power-meter-otdr
title: Glasvezel meten: lichtbron en vermogensmeter of OTDR
category: netwerken
subcategory: Glasvezel
description: Legt uit hoe je glasvezelverbindingen test met een lichtbron en vermogensmeter (demping) of met een OTDR (plaats van fouten), wanneer je welke gebruikt en hoe je de resultaten beoordeelt.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Glasvezel, Bekabeling]
tags: [glasvezel-meten, otdr, vermogensmeter, lichtbron, demping, reflectie, las, connector, oplevering]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: ISO/IEC 14763-3 | https://www.iso.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een glasvezelverbinding opleveren of een storing erin lokaliseren.

## Lichtbron en vermogensmeter

- Aan de ene kant een lichtbron, aan de andere kant een meter.
- Je meet de **totale demping** (in dB) van de verbinding.
- Snel, nauwkeurig en de standaard voor opleveringsmetingen (vaak in beide richtingen en op twee golflengten).

## OTDR

Een **Optical Time Domain Reflectometer** stuurt pulsen de vezel in en meet het licht dat terugkaatst. Het resultaat is een grafiek langs de lengte van de vezel:

| Wat je ziet | Betekenis |
| --- | --- |
| Geleidelijk dalende lijn | Normale demping van de vezel |
| Kleine stap omlaag | Las |
| Piek met stap | Connector (reflectie) |
| Grote piek aan het eind | Einde van de vezel of een breuk |

Daarmee zie je **waar** een probleem zit, bijvoorbeeld "breuk op 312 meter".

## Wanneer welke

| Situatie | Meting |
| --- | --- |
| Oplevering: voldoet de demping? | Lichtbron en vermogensmeter |
| Storing: waar zit de breuk of slechte las? | OTDR |
| Lange verbindingen met veel lassen | Beide |

## Let op

- Reinig en inspecteer connectoren voor elke meting; vuil geeft valse resultaten.
- Kijk nooit in een vezel of in de uitgang van een meetinstrument.

## Controle achteraf

- De gemeten demping ligt onder het berekende dempingsbudget (zie het artikel over het dempingsbudget).
