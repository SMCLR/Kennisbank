---
id: serverruimte-eisen-netwerkruimte
title: Eisen aan een server- of netwerkruimte: stroom, koeling, toegang en brand
category: netwerken
subcategory: Fysieke infrastructuur
description: Een overzicht van de belangrijkste eisen voor een kleine server- of netwerkruimte, van temperatuur en stroomvoorziening tot fysieke toegang, brandveiligheid en monitoring.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Fysieke infrastructuur, Serverruimte]
tags: [serverruimte, koeling, temperatuur, ups, toegangscontrole, brandmelding, luchtvochtigheid, rack, monitoring]
wp: [B1-K1-W3, B1-K2-W2, P2-K1-W1]
status: general
source: ASHRAE TC 9.9 | https://www.ashrae.org/technical-resources/bookstore/datacom-series | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ruimte voor netwerk- en serverapparatuur beoordelen of inrichten.

## Klimaat

| Aspect | Richtwaarde |
| --- | --- |
| Temperatuur van de aangezogen lucht | 18–27 °C |
| Luchtvochtigheid | Niet te droog (statische ontlading) en niet condenserend |
| Luchtstroom | Koude lucht aan de voorkant, warme lucht achter; geen apparaten die tegen elkaar in blazen |

Een gewone kantoorairco die 's nachts of in het weekend uitgaat, is ongeschikt.

## Stroom

- Een UPS voor alle netwerk- en serverapparatuur, met genoeg tijd om netjes af te sluiten of een aggregaat te laten starten.
- Aparte groepen voor A- en B-voedingen.
- Totaal vermogen bijhouden en vergelijken met de capaciteit van de groepen en de UPS.

## Toegang

- Afgesloten deur, sleutel of pas alleen voor bevoegden.
- Registratie van wie er binnen is geweest.
- Geen opslagruimte of doorgang voor andere doeleinden.

## Brand en water

- Rookmelder of vroege branddetectie.
- Geschikte blusmiddelen (CO₂-blusser bij elektrische apparatuur).
- Geen waterleidingen boven de apparatuur; apparatuur niet op de vloer bij overstromingsrisico.

## Monitoring

Meet temperatuur, luchtvochtigheid, deurstatus en UPS-status, met meldingen bij afwijking.

## Controle achteraf

- Loop de ruimte na met deze lijst en noteer afwijkingen met een voorstel en een prioriteit.
---
id: ups-runtime-berekenen-netwerk
title: UPS-autonomie berekenen voor netwerkapparatuur
category: netwerken
subcategory: Fysieke infrastructuur
description: Laat zien hoe je het vermogen van netwerkapparatuur inclusief PoE optelt, een UPS kiest met voldoende VA en watt en inschat hoe lang de UPS de apparatuur kan voeden.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Fysieke infrastructuur, UPS]
tags: [ups, autonomie, runtime, watt, va, powerfactor, poe, accu, stroomstoring]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IEC 62040 | https://webstore.iec.ch/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een UPS kiezen en controleren of die lang genoeg meegaat tijdens een stroomstoring.

## Stap 1: vermogen optellen

Gebruik het werkelijke gebruik (uit de UPS, een stroommeter of de switch) of, als dat niet bekend is, de opgave van de fabrikant.

| Apparaat | Vermogen |
| --- | --- |
| Kernswitch (2×) | 2 × 150 W = 300 W |
| PoE-switch, eigen gebruik | 80 W |
| PoE-belasting (12 access points × 15 W, 20 telefoons × 5 W) | 280 W |
| Firewall | 40 W |
| Router/modem provider | 20 W |
| **Totaal** | **720 W** |

## Stap 2: UPS kiezen

- Een UPS heeft een maximum in **VA** én in **watt**. Het wattmaximum is vaak 0,6 tot 0,9 keer het VA-getal.
- Kies een UPS die bij het totale vermogen maximaal ongeveer 70–80 % belast is: hier dus minimaal ongeveer 1000 W.

## Stap 3: autonomie inschatten

Fabrikanten publiceren runtimetabellen per belasting. Grove schatting:

```text
autonomie (uur) ≈ accucapaciteit (Wh) × rendement (ca. 0,85) / belasting (W)
```

Voorbeeld: 1.200 Wh × 0,85 / 720 W ≈ 1,4 uur. In de praktijk lager door de leeftijd van de accu en het ontladingsverloop; neem de tabel van de fabrikant.

## Stap 4: wat moet blijven werken?

Bepaal wat echt nodig is. Telefonie en wifi tijdens een storing? Of alleen tijd om netjes af te sluiten? Minder belasting betekent langere autonomie.

## Controle achteraf

- Test periodiek met een gecontroleerde zelftest, vervang accu's volgens het advies van de fabrikant (vaak elke 3–5 jaar), en laat de UPS meldingen sturen via het netwerk.
---
id: poe-budget-berekenen-switch
title: PoE-budget van een switch berekenen
category: netwerken
subcategory: Fysieke infrastructuur
description: Legt uit hoe je het PoE-budget van een switch vergelijkt met de behoefte van access points, telefoons en camera's, wat de PoE-klassen betekenen en wat er gebeurt als het budget op is.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, PoE, Switching]
tags: [poe, poe-budget, 802-3af, 802-3at, 802-3bt, poe-klasse, access-point, ip-camera, show-power-inline]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IEEE 802.3bt | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat apparaten niet opstarten of willekeurig uitvallen omdat de switch te weinig stroom levert.

## PoE-standaarden

| Standaard | Naam | Max. per poort (bij de switch) |
| --- | --- | --- |
| 802.3af | PoE | 15,4 W |
| 802.3at | PoE+ | 30 W |
| 802.3bt type 3 | PoE++ | 60 W |
| 802.3bt type 4 | PoE++ | 90 W |

## Berekening

| Apparaat | Aantal | Per stuk | Totaal |
| --- | --- | --- | --- |
| Access point (Wi-Fi 6) | 8 | 25 W | 200 W |
| IP-telefoon | 24 | 6 W | 144 W |
| Camera | 4 | 12 W | 48 W |
| **Totaal** | | | **392 W** |

Een switch met een PoE-budget van 370 W is hier dus te klein.

Gebruik het maximale verbruik volgens de fabrikant, niet het gemiddelde: bij het opstarten of bij volle belasting vraagt een apparaat meer.

## Wat er gebeurt als het budget op is

De switch weigert nieuwe apparaten of schakelt apparaten met de laagste prioriteit uit. Stel daarom prioriteiten in: access points en telefoons hoog, overige laag.

## Controleren

```text
show power inline
show power inline GigabitEthernet1/0/5 detail
```

## Let op

- Het PoE-budget hangt bij sommige switches af van het aantal of type voedingen.
- Een access point dat te weinig vermogen krijgt, start vaak wel maar schakelt radio's of poorten uit.

## Controle achteraf

- Het totale verbruik blijft onder ongeveer 80 % van het budget, en `show power inline` toont geen geweigerde poorten.
---
id: patchkast-kleurcodes-en-labels
title: Een patchkast overzichtelijk houden: kleurcodes, labels en kabelmanagement
category: netwerken
subcategory: Bekabeling en Ethernet
description: Geeft praktische afspraken voor kleuren van patchkabels, het labelen van poorten en kabels, kabellengtes en kabelmanagement, zodat storingen en wijzigingen sneller gaan.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Bekabeling, Documentatie]
tags: [patchkast, kleurcode, labels, kabelmanagement, patchkabel, patchpaneel, documentatie, netheid, wandcontactdoos]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: TIA-606 | https://tiaonline.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een patchkast waarin iedereen snel kan zien wat waar zit.

## Kleurcodes (voorbeeld, leg je eigen afspraak vast)

| Kleur | Gebruik |
| --- | --- |
| Blauw | Werkplekken |
| Geel | Access points en PoE-apparaten |
| Groen | Telefonie |
| Rood | Uplinks en kritieke verbindingen |
| Zwart | Beheer en out-of-band |
| Paars of oranje | Camera's, gebouwbeheer |

Er is geen wereldwijde standaard: het gaat erom dat de organisatie één vaste afspraak heeft en die documenteert.

## Labels

- **Patchpaneel:** elke poort een uniek nummer dat overeenkomt met de wandcontactdoos (bijvoorbeeld `V2-A-17`: verdieping 2, paneel A, poort 17).
- **Kabel:** aan beide uiteinden een label met de bestemming.
- **Switchpoort:** de poortbeschrijving in de configuratie gelijk houden aan het label.

```text
interface GigabitEthernet1/0/17
 description V2-A-17 werkplek 2.14
```

## Kabelmanagement

- Gebruik patchkabels van de juiste lengte (bijvoorbeeld 0,5 of 1 meter), geen lussen van meters.
- Horizontale kabelgoten tussen patchpaneel en switch.
- Klittenband in plaats van tie-wraps; die beschadigen kabels bij te strak aantrekken.
- Houd de luchtstroom van de apparatuur vrij.

## Controle achteraf

- Kies willekeurig drie poorten en controleer of label, documentatie en switchconfiguratie overeenkomen.
---
id: kabeltoner-wandcontactdoos-traceren
title: Een kabel traceren met een toner en een kabeltester
category: netwerken
subcategory: Bekabeling en Ethernet
description: Laat zien hoe je met een toongenerator en probe een ongelabelde kabel van wandcontactdoos naar patchpaneel volgt, en hoe je met een kabeltester bedrading, lengte en onderbrekingen controleert.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Bekabeling, Gereedschap]
tags: [toner, toongenerator, probe, kabeltester, wiremap, ongelabeld, wandcontactdoos, patchpaneel, kabeltracering]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: TIA-568 | https://tiaonline.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vinden welke poort in het patchpaneel bij een wandcontactdoos hoort, of een kabel testen bij een storing.

## Methode 1: via de switch (als de poort actief is)

Sluit een laptop aan op de wandcontactdoos en zoek het MAC-adres op in de MAC-adrestabel van de switch. Of gebruik LLDP: met een LLDP-app of tester zie je de switch en poort direct.

## Methode 2: toner en probe

1. Sluit de **toongenerator** aan op de wandcontactdoos.
2. Ga naar de patchkast en houd de **probe** langs de kabels of poorten van het patchpaneel.
3. Waar de toon het sterkst klinkt, zit de kabel.

Let op: actieve switchpoorten kunnen het signaal verstoren. Gebruik een toner die geschikt is voor actieve netwerken of trek de patchkabel tijdelijk los.

## Kabel testen

Een eenvoudige kabeltester controleert de **wiremap**: zijn alle 8 aders goed doorverbonden?

| Fout | Betekenis |
| --- | --- |
| Open | Ader onderbroken |
| Kortsluiting | Twee aders met elkaar verbonden |
| Gekruist | Aders verwisseld |
| Split pair | Aders van verschillende paren verwisseld; wiremap lijkt goed maar de prestaties zijn slecht |

Een split pair vind je alleen met een tester die ook overspraak meet. Voor certificering van een installatie is een certificeringstester nodig.

## Controle achteraf

- Label de gevonden kabel aan beide kanten en werk de documentatie bij.
---
id: glasvezel-singlemode-multimode-connectoren
title: Glasvezel: singlemode en multimode, OM- en OS-klassen en connectoren
category: netwerken
subcategory: Glasvezel
description: Legt het verschil uit tussen singlemode en multimode glasvezel, de klassen OM3, OM4, OM5 en OS2, de gangbare connectoren (LC, SC, MPO) en polijsting (UPC, APC).
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Glasvezel, Bekabeling]
tags: [singlemode, multimode, om3, om4, os2, lc, sc, mpo, apc]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: ISO/IEC 11801 | https://www.iso.org/standard/66182.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De juiste glasvezel, connectoren en modules combineren.

## Singlemode en multimode

| | Multimode | Singlemode |
| --- | --- | --- |
| Kern | 50 µm | ca. 9 µm |
| Afstanden | Tot enkele honderden meters | Kilometers |
| Lichtbron | Goedkopere VCSEL-lasers (850 nm) | Lasers (1310/1550 nm) |
| Kleur mantel (gebruikelijk) | Aqua (OM3/OM4), limoengroen (OM5) | Geel |
| Klassen | OM3, OM4, OM5 | OS2 |

Singlemode en multimode zijn niet uitwisselbaar: de modules (SR tegenover LR) en de kabel moeten bij elkaar passen.

## Connectoren

| Connector | Gebruik |
| --- | --- |
| LC | Klein, de standaard bij SFP-modules |
| SC | Groter, vaak bij providers en oudere installaties |
| MPO/MTP | Meerdere vezels in één connector, voor 40/100G en hoge dichtheid |

## Polijsting

- **UPC** (blauwe connector bij singlemode): recht gepolijst.
- **APC** (groene connector): schuin gepolijst, minder reflectie; veel gebruikt bij glasvezel naar huis en kantoor.
- **Nooit UPC en APC op elkaar aansluiten**: dat geeft hoge demping en kan de connectoren beschadigen.

## Let op

- Schoonmaken met speciale reinigers voor het aansluiten; vuil is de meest voorkomende oorzaak van problemen.
- Kijk nooit in een glasvezel of module; laserlicht is onzichtbaar en kan het oog beschadigen.

## Controle achteraf

- Controleer na aansluiten de optische waarden met `show interfaces transceiver` en vergelijk ze met de grenswaarden van de module.
