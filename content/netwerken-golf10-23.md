---
id: wifi-dfs-kanalen-radar
title: DFS-kanalen in de 5 GHz-band: extra ruimte met een radarrisico
category: netwerken
subcategory: Draadloos
description: Legt uit welke 5 GHz-kanalen onder Dynamic Frequency Selection vallen, wat er gebeurt als een access point radar detecteert, welke problemen dat geeft en hoe je bewust kiest wel of geen DFS-kanalen te gebruiken.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [dfs, radar, 5-ghz, kanaalplanning, cac, kanaalwissel, unii-2, regelgeving, wifi]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom 5 GHz-wifi soms plotseling van kanaal wisselt of even wegvalt.

## Wat DFS is

Een deel van de 5 GHz-band wordt ook gebruikt door radar (weer- en luchtvaartradar). Op die kanalen moeten access points **Dynamic Frequency Selection** toepassen:

- Voor gebruik moeten ze een tijd luisteren of er radar is (Channel Availability Check, vaak 60 seconden, bij sommige kanalen langer).
- Detecteren ze tijdens gebruik radar, dan moeten ze binnen korte tijd het kanaal verlaten en mogen ze er een tijd niet terug.

In Europa zijn de kanalen 52–64 en 100–140 DFS-kanalen. Kanalen 36–48 zijn dat niet.

## Gevolgen

- Een radardetectie (echt of vals) laat alle clients op dat access point kort de verbinding verliezen.
- Sommige clients ondersteunen niet alle DFS-kanalen en zien het netwerk dan niet.
- Na een herstart duurt het langer voordat het access point uitzendt.

## Afwegen

| Zonder DFS | Met DFS |
| --- | --- |
| Alleen 4 kanalen van 20 MHz (36–48) | Veel meer kanalen, minder overlap |
| Geen radaronderbrekingen | Kans op onderbrekingen, vooral bij een vliegveld of weerstation |

Veel organisaties gebruiken DFS-kanalen wel, maar houden ze uit de buurt van locaties met veel radardetecties.

## Controle achteraf

- Bekijk in het log van de controller hoe vaak radar is gedetecteerd per access point. Bij veel meldingen: zet dat access point vast op een niet-DFS-kanaal.
---
id: wifi-kanaalbreedte-kiezen
title: De juiste kanaalbreedte kiezen: 20, 40, 80 of 160 MHz
category: netwerken
subcategory: Draadloos
description: Legt uit waarom bredere kanalen sneller zijn per apparaat maar in drukke omgevingen meer storing en minder totale capaciteit geven, met richtwaarden per band en per soort omgeving.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [kanaalbreedte, 20-mhz, 40-mhz, 80-mhz, 160-mhz, co-channel-interference, kanaalplanning, 2-4-ghz, 5-ghz]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een kanaalbreedte kiezen die het beste resultaat geeft voor alle gebruikers, niet alleen voor een snelheidstest.

## De afweging

- **Breder kanaal:** meer doorvoer per apparaat.
- **Maar:** minder kanalen beschikbaar, dus meer access points op hetzelfde kanaal die op elkaar moeten wachten (co-channel interference). Ook neemt de ruis toe, waardoor de SNR daalt.

## Aantal kanalen (Europa, ongeveer)

| Band | 20 MHz | 40 MHz | 80 MHz | 160 MHz |
| --- | --- | --- | --- | --- |
| 2,4 GHz | 3 niet-overlappend (1, 6, 11) | Niet aan te raden | – | – |
| 5 GHz (met DFS) | ca. 19 | ca. 9 | ca. 4 | ca. 2 |
| 6 GHz | Veel meer | | | |

## Richtwaarden

| Omgeving | Advies |
| --- | --- |
| 2,4 GHz overal | 20 MHz |
| Druk kantoor, school, evenement (5 GHz) | 20 of 40 MHz |
| Kantoor met weinig access points (5 GHz) | 40 of 80 MHz |
| Huis zonder buren dichtbij | 80 MHz |
| 6 GHz | 80 of 160 MHz kan, door de vele kanalen |

## Let op

Veel controllers kiezen automatisch. Controleer of ze in drukke gebieden terugschalen; zo niet, stel een maximum in.

## Controle achteraf

- Bekijk met een wifi-scanner hoeveel access points (ook van buren) op elk kanaal te horen zijn, en vergelijk de kanaalbezetting voor en na een wijziging.
---
id: point-to-point-draadloze-brug-gebouwen
title: Twee gebouwen draadloos verbinden met een point-to-point-straalverbinding
category: netwerken
subcategory: Draadloos
description: Legt uit hoe je twee gebouwen koppelt met een richtantenne-straalverbinding, waar je op let bij zichtlijn, Fresnelzone, frequentie en uitlijning, en hoe je de verbinding test en beveiligt.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, Draadloos, WAN]
tags: [point-to-point, ptp, straalverbinding, fresnelzone, zichtlijn, richtantenne, 60-ghz, uitlijnen, gebouwkoppeling]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een bijgebouw of loods aansluiten op het netwerk als graven voor een glasvezelkabel te duur of onmogelijk is.

## Voorwaarden

- **Vrije zichtlijn** tussen de twee antennes: geen bomen, gebouwen of heuvels ertussen.
- **Fresnelzone:** het gebied rond de rechte lijn moet ook grotendeels vrij zijn. Bij langere afstanden is dat een flinke ellips; daarom komen antennes vaak hoog te hangen.
- **Bevestiging:** een stevige mast; bij wind mag de antenne niet bewegen.

## Frequentie kiezen

| Band | Kenmerken |
| --- | --- |
| 5 GHz | Gangbaar, enkele kilometers, last van storing in drukke omgevingen |
| 60 GHz | Zeer hoge snelheid, korte afstand (honderden meters), gevoelig voor zware regen |
| Gelicentieerd | Gegarandeerd vrij kanaal, wel kosten en vergunning |

## Uitvoering

1. Bereken het verwachte signaal met de planningstool van de fabrikant.
2. Monteer beide kanten en lijn ze ruw uit op kompasrichting.
3. Lijn fijn uit met de signaalwaarde in de webinterface of het piepsignaal, eerst de ene kant, dan de andere.
4. Zet een sterk wachtwoord en eigen versleuteling op de verbinding; wijzig de standaard beheerwachtwoorden.
5. Zet de beheerinterfaces in het beheer-VLAN.

## Controle achteraf

- Meet de doorvoer in beide richtingen en volg een week lang het signaal en het pakketverlies, ook bij slecht weer.
---
id: wifi-2-4-ghz-storingsbronnen
title: Storing op 2,4 GHz: magnetrons, Bluetooth en andere bronnen herkennen
category: netwerken
subcategory: Draadloos
description: Een overzicht van niet-wifi-bronnen die de 2,4 GHz-band verstoren, hoe je ze herkent aan het patroon van de klachten en welke maatregelen helpen.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [2-4-ghz, storing, magnetron, bluetooth, babyfoon, draadloze-camera, spectrumanalyse, ruis, interferentie]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wifi-klachten die op bepaalde momenten of plekken optreden koppelen aan een storingsbron.

## Bekende storingsbronnen

| Bron | Patroon |
| --- | --- |
| Magnetron | Klachten rond lunchtijd, vlak bij de kantine of keuken |
| Bluetooth-apparaten | Lichte, wisselende storing; veel headsets tegelijk in een ruimte |
| Draadloze camera's of videozenders (analoog) | Constante storing op een deel van de band |
| Babyfoons, draadloze telefoons (oudere types) | Storing in specifieke kamers |
| Slechte verlichting of voedingen | Breedbandige ruis |
| Buren met veel netwerken | Volle kanalen, vooral in appartementen |

## Herkennen

- Komt de klacht steeds op hetzelfde tijdstip of op dezelfde plek terug?
- Daalt de SNR terwijl het signaal gelijk blijft? Dan is er extra ruis.
- Met een spectrumanalyser zie je niet-wifi-signalen die een gewone wifi-scanner niet toont. Veel zakelijke access points hebben zo'n functie ingebouwd.

## Maatregelen

1. Verplaats apparaten met 2,4 GHz naar 5 of 6 GHz waar mogelijk (band steering).
2. Kies een ander kanaal (1, 6 of 11) dat minder last heeft.
3. Verplaats de storingsbron of het access point.
4. Vervang oude apparatuur die de band blijvend bezet.

## Controle achteraf

- Meet de SNR op de probleemplek op het probleemtijdstip, voor en na de maatregel.
---
id: ppsk-private-psk-per-apparaat
title: Private PSK (PPSK): per apparaat of groep een eigen wifi-wachtwoord
category: netwerken
subcategory: Draadloze beveiliging
description: Legt uit hoe Private of Identity PSK op één SSID verschillende wachtwoorden toestaat, elk met een eigen VLAN of beleid, wat dat oplevert voor IoT en studentenhuizen en welke beperkingen het heeft.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Beveiliging, VLAN]
tags: [ppsk, private-psk, ipsk, dppsk, iot, vlan-toewijzing, wpa2-personal, intrekken, studentenhuisvesting]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Apparaten die geen 802.1X ondersteunen (printers, IoT, spelcomputers) toch individueel toegang geven en kunnen intrekken.

## Het probleem met één wachtwoord

Met gewone WPA2/WPA3-Personal deelt iedereen hetzelfde wachtwoord. Vertrekt iemand of raakt een apparaat zoek, dan moet je het wachtwoord op **alle** apparaten wijzigen.

## Hoe PPSK werkt

- Eén netwerknaam (SSID).
- Elk apparaat of elke groep krijgt een **eigen wachtwoord**.
- Het access point of de controller (vaak met hulp van RADIUS) herkent welk wachtwoord is gebruikt en past daarop het beleid toe: een eigen VLAN, bandbreedtelimiet of toegangsregels.
- Een wachtwoord intrekken raakt alleen dat ene apparaat.

Leveranciers gebruiken verschillende namen, zoals PPSK, iPSK of DPSK.

## Toepassingen

- IoT-apparaten in een eigen VLAN, zonder extra SSID's.
- Studentenhuisvesting: elke kamer een eigen wachtwoord en een eigen netwerksegment.
- Tijdelijke toegang voor leveranciers.

## Beperkingen

- Niet gestandaardiseerd; werkt alleen met apparatuur die het ondersteunt.
- Werkt doorgaans met WPA2-Personal. Met WPA3-SAE is het lastiger; controleer wat je leverancier ondersteunt.
- Een wachtwoord blijft een gedeeld geheim; voor beheerde laptops blijft 802.1X beter.

## Controle achteraf

- Verbind twee apparaten met verschillende wachtwoorden en controleer dat ze in het juiste VLAN terechtkomen.
---
id: wifi-diagnosepad-traag-of-wegvallend
title: Diagnosepad: wifi is traag of valt weg bij één gebruiker
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan om een wifi-klacht van één gebruiker te herleiden tot het apparaat, de plek, het access point of het netwerk achter de wifi, met concrete metingen per stap.
kind: troubleshooting
platform: Windows en algemeen
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Troubleshooting]
tags: [wifi-traag, wifi-valt-weg, diagnosepad, rssi, roaming, stuurprogramma, energiebeheer, wlan-report, access-point]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een vage klacht ("de wifi is slecht") gestructureerd onderzoeken.

## Stap 1: afbakenen

- Alleen deze gebruiker, of meer mensen op dezelfde plek?
- Alleen op deze plek, of overal?
- Altijd, of op bepaalde tijden?
- Werkt het bekabeld wel goed?

## Stap 2: meten op de plek

```powershell
netsh wlan show interfaces
```

Noteer signaal, band, kanaal, ontvangst- en zendsnelheid en het BSSID (welk access point).

| Bevinding | Richting |
| --- | --- |
| Signaal laag (onder ongeveer 60 %) | Dekking: andere plek, extra access point |
| Signaal goed, snelheid laag | Storing, druk kanaal of verouderde client |
| Verbonden met een ver access point terwijl er een dichtbij is | Roamingprobleem (*sticky client*) |

## Stap 3: het apparaat

- Werk het wifi-stuurprogramma bij.
- Zet energiebesparing van de wifi-adapter uit in Apparaatbeheer of via het energieplan.
- Maak een rapport van de afgelopen dagen:

```powershell
netsh wlan show wlanreport
```

Het rapport laat verbreekmomenten en de redenen zien.

## Stap 4: het access point en de controller

- Hoeveel clients zitten er op het access point?
- Zijn er meldingen over radar (DFS), kanaalwissels of herstarts?

## Stap 5: achter de wifi

Werkt de wifi-verbinding zelf goed maar is internet traag, test dan bekabeld op dezelfde switch. Is het daar ook traag, dan ligt het probleem niet aan de wifi.

## Controle achteraf

- Herhaal de meting van stap 2 na de oplossing en noteer de bevindingen in het ticket.
