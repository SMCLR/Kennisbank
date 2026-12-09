---
id: glasvezel-dempingsbudget-berekenen
title: Het dempingsbudget van een glasvezelverbinding berekenen
category: netwerken
subcategory: Glasvezel
description: Laat zien hoe je de verwachte demping van een glasvezelverbinding berekent uit kabellengte, connectoren en lassen, en hoe je die vergelijkt met wat de optische modules aankunnen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Glasvezel]
tags: [dempingsbudget, loss-budget, glasvezel, connectorverlies, lasverlies, db-per-km, optische-module, marge, berekening]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: ISO/IEC 11801 | https://www.iso.org/standard/66182.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vooraf bepalen of een glasvezelverbinding met de gekozen modules zal werken, en een gemeten demping beoordelen.

## Typische waarden (richtwaarden)

| Onderdeel | Demping |
| --- | --- |
| Multimode bij 850 nm | ca. 3,0–3,5 dB per km |
| Singlemode bij 1310 nm | ca. 0,35–0,5 dB per km |
| Connectorpaar | ca. 0,3–0,75 dB |
| Las (splice) | ca. 0,1–0,3 dB |

Gebruik de waarden uit de specificaties van de gebruikte kabel en connectoren als die bekend zijn.

## Berekening (voorbeeld)

Singlemode, 2 km, 2 connectorparen (op elk patchpaneel), 2 lassen:

```text
vezel       2 km × 0,4 dB/km = 0,8 dB
connectoren 2 × 0,5 dB       = 1,0 dB
lassen      2 × 0,1 dB       = 0,2 dB
totaal                        = 2,0 dB
```

## Vergelijken met de module

Elke module heeft een **power budget**: het verschil tussen het minimale zendvermogen en de gevoeligheid van de ontvanger. Voorbeeld voor een LR-module: ongeveer 6 dB of meer.

```text
marge = power budget − berekende demping = 6,0 − 2,0 = 4,0 dB
```

Houd een marge van minimaal ongeveer 3 dB aan voor veroudering, reparaties en vuil.

## Te weinig demping?

Bij korte verbindingen met krachtige modules (voor lange afstanden) kan het signaal te sterk zijn en de ontvanger overbelasten. Gebruik dan een module voor kortere afstanden of een verzwakker (attenuator).

## Controle achteraf

- De gemeten demping ligt dicht bij de berekening; een veel hogere waarde wijst op een vuile connector, een slechte las of een te sterke buiging.
---
id: glasvezel-lassen-of-connectoren
title: Glasvezel afmonteren: lassen, pigtails en voorgemonteerde kabels
category: netwerken
subcategory: Glasvezel
description: Vergelijkt de manieren om glasvezel af te monteren (fusielassen met pigtails, mechanische connectoren en voorgemonteerde kabels) op kwaliteit, kosten en toepassing, en legt de onderdelen van een glasvezelverdeler uit.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Glasvezel, Bekabeling]
tags: [fusielassen, pigtail, splice, voorgemonteerd, mpo-trunk, glasvezelverdeler, lascassette, afmonteren, installatie]
wp: [B1-K1-W3, P2-K1-W1]
status: general
source: ISO/IEC 14763-2 | https://www.iso.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe een glasvezelinstallatie wordt gemaakt, zodat je een offerte of installatie kunt beoordelen.

## Methoden

| Methode | Werking | Kenmerken |
| --- | --- | --- |
| Fusielassen met pigtails | De vezel wordt met een lasapparaat versmolten met een kort stuk vezel met fabrieksconnector (pigtail) | Laagste demping, vakwerk, lasapparaat nodig |
| Mechanische connectoren | Connector wordt ter plaatse op de vezel geklemd | Snel, hogere demping, minder betrouwbaar op lange termijn |
| Voorgemonteerde kabels | Kabel met connectoren af fabriek, op maat besteld | Geen werk ter plaatse, lengte moet vooraf bekend zijn |
| MPO-trunks | Voorgemonteerd met meervoudige connectoren en cassettes | Veel vezels snel aangesloten, populair in datacenters |

## Onderdelen van een glasvezelverdeler

- **Lascassettes:** houden de lassen en de reservelengte vezel netjes vast.
- **Koppelstukken (adapters):** de doorvoerpunten aan de voorkant, waarop patchkabels aansluiten.
- **Trekontlasting:** voorkomt dat trekken aan de kabel de vezels beschadigt.

## Aandachtspunten

- **Buigradius:** glasvezel niet scherp buigen; dat verhoogt de demping of breekt de vezel.
- **Polariteit:** zenden aan de ene kant moet uitkomen op ontvangen aan de andere kant. Bij duplexverbindingen en MPO-systemen is dit een veelvoorkomende fout.
- **Documentatie:** vezelnummers, kleuren en posities in de verdeler vastleggen.

## Controle achteraf

- Laat elke vezel na installatie meten en documenteren, en controleer de polariteit met een eenvoudige zichtbare-lichttester.
---
id: wifi-minimale-datasnelheden-basic-rates
title: Minimale datasnelheden op wifi verhogen: waarom het netwerk er sneller van wordt
category: netwerken
subcategory: Draadloos
description: Legt uit hoe lage verplichte datasnelheden (basic rates) zendtijd verspillen aan beacons en trage apparaten, wat het verhogen ervan oplevert voor capaciteit en roaming en waar je op moet letten bij oude apparaten.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [basic-rates, minimale-datasnelheid, mandatory-rates, beacon, airtime, 802-11b, roaming, capaciteit, wifi-tuning]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een veel gebruikte instelling begrijpen waarmee je een druk wifi-netwerk efficiënter maakt.

## Wat basic rates zijn

Elk access point heeft een lijst met **verplichte** datasnelheden. Beheerverkeer, zoals beacons (de berichten waarmee het netwerk zich aankondigt), wordt verstuurd op de **laagste** verplichte snelheid. Een apparaat moet die snelheid ondersteunen om te mogen verbinden.

## Het probleem met lage snelheden

- In 2,4 GHz staan vaak nog 1 en 2 Mbit/s (uit de tijd van 802.11b) als verplichte snelheden.
- Een beacon op 1 Mbit/s duurt veel langer dan op 12 of 24 Mbit/s. Met meerdere SSID's per access point gaat zo een flink deel van de zendtijd op aan beacons.
- Apparaten op grote afstand blijven verbonden op een zeer lage snelheid en nemen veel zendtijd in beslag.

## Effect van verhogen

| Effect | Uitleg |
| --- | --- |
| Meer capaciteit | Beheerverkeer kost minder zendtijd |
| Betere roaming | Apparaten met een te zwak signaal kunnen niet blijven hangen en zoeken eerder een beter access point |
| Kleinere cellen | De effectieve dekking per access point wordt iets kleiner |

Een gangbare keuze in kantoren: in 2,4 GHz minimaal 12 Mbit/s, in 5 GHz minimaal 12 of 24 Mbit/s.

## Let op

- Zeer oude apparaten die alleen 802.11b ondersteunen, kunnen dan niet meer verbinden.
- Verhoog stap voor stap en controleer of dekking aan de randen nog voldoende is.
- Beperk daarnaast het aantal SSID's per access point.

## Controle achteraf

- Vergelijk de kanaalbezetting (channel utilization) in de controller voor en na de wijziging.
---
id: wifi-te-veel-ssids-overhead
title: Te veel SSID's: hoeveel zendtijd beacons kosten
category: netwerken
subcategory: Draadloos
description: Legt uit waarom elke extra netwerknaam op een access point zendtijd kost aan beacons, hoe je de overhead inschat en hoe je met minder SSID's en dynamische VLAN-toewijzing hetzelfde bereikt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [ssid, beacon-overhead, airtime, dynamische-vlan, 802-1x, ppsk, capaciteit, wifi-ontwerp, kanaalbezetting]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een wifi-ontwerp maken dat niet onnodig capaciteit verliest aan beheerverkeer.

## Waarom SSID's zendtijd kosten

Elk SSID wordt ongeveer **tien keer per seconde** aangekondigd met een beacon, op de laagste verplichte snelheid. Dat gebeurt door elk access point op hetzelfde kanaal binnen bereik.

Hoe meer SSID's, hoe meer access points op hetzelfde kanaal en hoe lager de basic rate, hoe groter het deel van de zendtijd dat opgaat aan beacons. In drukke omgevingen met veel SSID's en lage basic rates kan dat een groot deel van de capaciteit zijn, voordat er ook maar één gebruiker iets doet.

## Vuistregel

Houd het aantal SSID's per band beperkt, bij voorkeur **drie tot vier** of minder.

## Hetzelfde bereiken met minder SSID's

| In plaats van | Gebruik |
| --- | --- |
| Een SSID per afdeling | Eén bedrijfs-SSID met 802.1X en dynamische VLAN-toewijzing via RADIUS |
| Een SSID per soort IoT-apparaat | Eén IoT-SSID met PPSK (een wachtwoord per apparaat of groep, met eigen VLAN) |
| Aparte SSID's per frequentie | Eén SSID op alle banden met band steering |
| Tijdelijke SSID's voor evenementen | SSID alleen uitzenden op de access points in die ruimte, en weer uitzetten |

## Controle achteraf

- Tel per access point de uitgezonden SSID's, en controleer in de controller of de kanaalbezetting daalt nadat overbodige SSID's zijn verwijderd.
---
id: wifi-sticky-client-roaming-gedrag
title: Sticky clients: waarom apparaten aan een ver access point blijven hangen
category: netwerken
subcategory: Draadloos
description: Legt uit waarom het apparaat en niet het access point beslist wanneer het roamt, waarom apparaten soms aan een ver access point blijven hangen en welke instellingen dat verbeteren zonder nieuwe problemen te maken.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [sticky-client, roaming, roaming-drempel, zendvermogen, basic-rates, 802-11k, 802-11v, rssi, wifi-tuning]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Klachten verklaren als "wifi is slecht, terwijl er een access point boven mijn bureau hangt".

## Het apparaat beslist

Bij wifi kiest het **apparaat** wanneer het naar een ander access point overstapt. Veel apparaten blijven verbonden zolang het signaal nog bruikbaar is, ook als er een veel beter access point in de buurt is. Dat heet een **sticky client**.

## Oorzaken

| Oorzaak | Uitleg |
| --- | --- |
| Lage roamingdrempel van het apparaat | Het apparaat zoekt pas bij een zeer zwak signaal |
| Te hoog zendvermogen van access points | Het oude access point lijkt nog sterk genoeg; cellen overlappen te veel |
| Lage basic rates | Het apparaat mag op lage snelheid verbonden blijven |
| Oud stuurprogramma | Slecht roaminggedrag in de software van het apparaat |

## Maatregelen

1. **Zendvermogen** van access points afstemmen op de afstand tussen access points (vaak lager dan het maximum), zodat cellen niet te groot zijn.
2. **Basic rates** verhogen (zie het artikel over minimale datasnelheden).
3. **802.11k en 802.11v** inschakelen: het access point geeft het apparaat een lijst met buren en kan het voorstellen over te stappen.
4. Stuurprogramma's van laptops bijwerken; bij sommige kaarten is de roamingagressiviteit instelbaar.

Wees voorzichtig met functies die apparaten actief afmelden bij een zwak signaal: verkeerd afgesteld leidt dat tot verbroken verbindingen.

## Controle achteraf

- Loop met een laptop door het gebouw en kijk met `netsh wlan show interfaces` naar welk access point (BSSID) hij verbonden is. Hij moet onderweg overstappen naar het dichtstbijzijnde access point.
---
id: wifi-kanaalplanning-2-4-en-5-ghz
title: Kanaalplanning voor wifi: 2,4 en 5 GHz zonder onderlinge storing
category: netwerken
subcategory: Draadloos
description: Legt uit hoe je kanalen verdeelt over access points zodat buren elkaar zo weinig mogelijk storen, met het 1-6-11-patroon op 2,4 GHz, de keuze op 5 GHz en wanneer automatische kanaalkeuze (RRM) volstaat.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [kanaalplanning, 1-6-11, co-channel-interference, adjacent-channel, rrm, automatische-kanaalkeuze, 5-ghz, dfs, wifi-ontwerp]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Access points zo op kanalen zetten dat ze elkaar zo weinig mogelijk hinderen.

## Twee soorten storing

| Soort | Uitleg | Gevolg |
| --- | --- | --- |
| Co-channel | Access points op hetzelfde kanaal horen elkaar | Ze moeten op elkaar wachten: capaciteit wordt gedeeld |
| Adjacent channel | Access points op overlappende kanalen | Ze horen elkaar als ruis: fouten en herhalingen |

Overlappende kanalen zijn erger dan hetzelfde kanaal.

## 2,4 GHz

Gebruik alleen de niet-overlappende kanalen **1, 6 en 11**, met 20 MHz-breedte. Verdeel ze zo dat buren zo min mogelijk hetzelfde kanaal hebben. Met maar drie kanalen is enige overlap in grotere gebouwen onvermijdelijk; zet daarom het zendvermogen niet hoger dan nodig, of schakel op sommige access points de 2,4 GHz-radio uit.

## 5 GHz

Veel meer kanalen, zeker met DFS. Kies de kanaalbreedte (20, 40 of 80 MHz) passend bij de drukte (zie het artikel over kanaalbreedte). Verdeel de kanalen zo dat aangrenzende access points verschillende kanalen hebben.

## Automatisch of handmatig

Zakelijke systemen hebben **automatische kanaal- en vermogensafstemming** (RRM). Dat werkt meestal goed, mits:

- het niet te vaak wisselt tijdens werktijd;
- het rekening houdt met de juiste kanaalbreedte;
- je het resultaat controleert.

Stel handmatig in op plekken met bijzondere eisen (bijvoorbeeld een access point naast een radarbron).

## Controle achteraf

- Maak met een wifi-scanner een overzicht van kanalen per access point en controleer dat buren op verschillende kanalen zitten.
