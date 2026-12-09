---
id: wifi-6-6e-7-verschillen
title: Wi-Fi 6, 6E en 7: wat is er anders en wat heb je eraan
category: netwerken
subcategory: Draadloos
description: Vergelijkt Wi-Fi 5, 6, 6E en 7 op frequentiebanden, kanaalbreedte en technieken zoals OFDMA, MU-MIMO, 6 GHz en Multi-Link Operation, en legt uit wanneer een upgrade zinvol is.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [wifi-6, wifi-6e, wifi-7, 802-11ax, 802-11be, ofdma, 6-ghz, mlo, upgrade]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een organisatie adviseren of nieuwe access points zinvol zijn en welke generatie.

## Vergelijking

| Generatie | Standaard | Banden | Max. kanaalbreedte | Belangrijkste toevoeging |
| --- | --- | --- | --- | --- |
| Wi-Fi 5 | 802.11ac | 5 GHz | 160 MHz | MU-MIMO downlink |
| Wi-Fi 6 | 802.11ax | 2,4 en 5 GHz | 160 MHz | OFDMA, BSS coloring, Target Wake Time |
| Wi-Fi 6E | 802.11ax | + 6 GHz | 160 MHz | Veel extra ruimte in de 6 GHz-band |
| Wi-Fi 7 | 802.11be | 2,4, 5 en 6 GHz | 320 MHz | Multi-Link Operation (MLO), 4096-QAM |

## Wat het in de praktijk betekent

- **OFDMA (Wi-Fi 6):** een kanaal wordt verdeeld over meerdere apparaten tegelijk. Dat helpt vooral in drukke ruimtes zoals klaslokalen en kantines.
- **6 GHz (6E en 7):** veel vrije kanalen, weinig storing van oude apparaten. Bereik is wel kleiner en muren dempen meer. Alleen nieuwe apparaten ondersteunen het.
- **MLO (Wi-Fi 7):** een apparaat kan tegelijk over meerdere banden verbinden, voor hogere snelheid en betrouwbaarheid.
- In 6 GHz is **WPA3** verplicht.

## Wanneer upgraden

- Veel gelijktijdige gebruikers per ruimte: Wi-Fi 6 of hoger levert merkbaar winst.
- Veel nieuwe laptops en telefoons: 6E of 7 benut de 6 GHz-band.
- Vergeet de bekabeling niet: snelle access points hebben multigig-poorten en voldoende PoE nodig.

## Controle achteraf

- Controleer na de upgrade in de controller hoeveel clients in welke band en met welke standaard verbinden.
---
id: wifi-site-survey-uitvoeren
title: Een wifi-site-survey uitvoeren: predictief, passief en actief
category: netwerken
subcategory: Draadloos
description: Legt de soorten site-surveys uit en geeft een werkwijze om dekking, signaal-ruisverhouding, kanaaloverlap en capaciteit te meten en te documenteren, voor en na het plaatsen van access points.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [site-survey, heatmap, dekking, rssi, snr, kanaaloverlap, capaciteit, plattegrond, access-point-plaatsing]
wp: [B1-K1-W3, B1-K2-W2, P2-K1-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bepalen waar access points moeten komen, of aantonen dat een bestaand netwerk voldoet.

## Soorten surveys

| Soort | Hoe | Wanneer |
| --- | --- | --- |
| Predictief | Software berekent dekking op een plattegrond met muurtypen | Ontwerp, voor de installatie |
| Passief | Rondlopen en alle signalen meten | Na installatie of bij klachten |
| Actief | Rondlopen met een verbonden apparaat en doorvoer, verlies en roaming meten | Validatie van prestaties |

## Werkwijze

1. **Eisen vastleggen:** welke toepassingen (spraak, video, gewoon werk), hoeveel gebruikers per ruimte, welke apparaten.
2. **Plattegrond** op schaal in de surveysoftware zetten.
3. **Meten** in een vast looppatroon, inclusief trappenhuizen, vergaderzalen en buitenruimtes.
4. **Beoordelen** op de doelwaarden (zie hieronder).
5. **Rapport** met heatmaps, gevonden problemen en aanbevelingen.

## Veelgebruikte doelwaarden

| Meting | Data | Spraak over wifi |
| --- | --- | --- |
| Signaalsterkte (RSSI) | −70 dBm of beter | −67 dBm of beter |
| SNR | 20 dB of meer | 25 dB of meer |
| Overlap tussen cellen | Voldoende voor roaming | Op elke plek minimaal twee access points op −67 dBm |

## Let op

- Meet met het apparaat dat het slechtst ontvangt (vaak een telefoon of scanner), niet met een goede laptop.
- Meet bij normale omstandigheden: deuren, meubels en mensen dempen het signaal.

## Controle achteraf

- Bewaar het rapport bij de netwerkdocumentatie en herhaal de survey na verbouwingen.
---
id: wifi-rssi-snr-ruisvloer-interpreteren
title: Wifi-meetwaarden lezen: RSSI, ruisvloer, SNR en datasnelheid
category: netwerken
subcategory: Draadloos
description: Legt uit wat RSSI, ruisvloer en signaal-ruisverhouding (SNR) betekenen, hoe je ze uitleest op Windows, macOS en Linux, en welke waarden goed, matig of slecht zijn.
kind: reference
platform: Windows, macOS, Linux
difficulty: beginner
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [rssi, snr, ruisvloer, dbm, signaalsterkte, netsh-wlan, wdutil, iw, datasnelheid]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een klacht over wifi de signaalkwaliteit meten en goed interpreteren.

## Begrippen

- **RSSI:** ontvangen signaalsterkte in dBm. Altijd negatief; dichter bij 0 is sterker.
- **Ruisvloer:** het achtergrondgeruis, bijvoorbeeld −95 dBm.
- **SNR:** het verschil tussen signaal en ruis. Bij −65 dBm signaal en −95 dBm ruis is de SNR 30 dB.

Elke 3 dB is een halvering of verdubbeling van het vermogen; 10 dB is een factor tien.

## Waarden

| RSSI | Beoordeling |
| --- | --- |
| −30 tot −50 dBm | Uitstekend |
| −50 tot −67 dBm | Goed, geschikt voor spraak en video |
| −67 tot −75 dBm | Matig, gewoon werk lukt |
| Zwakker dan −75 dBm | Slecht: lage snelheid, verlies |

| SNR | Beoordeling |
| --- | --- |
| 40 dB of meer | Uitstekend |
| 25–40 dB | Goed |
| 15–25 dB | Matig |
| Minder dan 15 dB | Slecht |

## Uitlezen

Windows (geeft het signaal als percentage en de snelheid):

```powershell
netsh wlan show interfaces
```

macOS:

```bash
sudo wdutil info
```

Linux:

```bash
iw dev wlan0 link
```

## Let op

Een goede RSSI met een slechte SNR betekent storing (andere netwerken op hetzelfde kanaal, of niet-wifi-bronnen). Een hogere signaalsterkte lost dat niet op; een ander kanaal wel.

## Controle achteraf

- Noteer bij elke wifi-klacht de RSSI, SNR, band en het kanaal op de plek van de gebruiker.
---
id: wifi-mesh-versus-bekabelde-access-points
title: Mesh-wifi of bekabelde access points: wanneer kies je wat
category: netwerken
subcategory: Draadloos
description: Legt uit hoe mesh-systemen draadloze backhaul gebruiken, wat dat kost aan capaciteit en vertraging, en waarom bekabelde access points voor kantoren de voorkeur hebben, met de situaties waarin mesh toch een goede keuze is.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Wi-Fi, Draadloos]
tags: [mesh, backhaul, bekabelde-backhaul, access-point, repeater, capaciteit, thuisnetwerk, klein-kantoor, hops]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Advies geven bij een groot huis, klein kantoor of locatie waar geen kabels liggen.

## Hoe mesh werkt

Een mesh-systeem bestaat uit meerdere knooppunten. Eén zit aan de router; de andere maken **draadloos** verbinding met elkaar (de backhaul) en geven ook wifi aan apparaten.

## Nadelen van draadloze backhaul

- Een deel van de zendtijd gaat op aan het doorsturen tussen knooppunten.
- Elke extra stap (hop) verlaagt de doorvoer en verhoogt de vertraging.
- Is het signaal tussen twee knooppunten zwak, dan is alles daarachter traag.

Systemen met een aparte radio voor de backhaul (tri-band) hebben daar minder last van.

## Vergelijking

| | Mesh draadloos | Bekabelde access points |
| --- | --- | --- |
| Installatie | Eenvoudig, geen kabels | Kabels nodig |
| Capaciteit | Beperkt door backhaul | Volle capaciteit per access point |
| Betrouwbaarheid | Afhankelijk van verbindingen tussen knooppunten | Hoog |
| Geschikt voor | Huis, tijdelijke locatie, monumentaal pand | Kantoor, school, bedrijf |

## Tussenvorm

Veel mesh-systemen ondersteunen **bekabelde backhaul**: dan gedragen ze zich als gewone access points met centrale beheer. Als je ergens wel een kabel kunt trekken, doe dat.

## Controle achteraf

- Bekijk in de app van het mesh-systeem de verbindingskwaliteit tussen knooppunten en meet de snelheid bij het verste knooppunt.
---
id: verborgen-ssid-geen-beveiliging
title: Een verborgen SSID is geen beveiliging
category: netwerken
subcategory: Draadloze beveiliging
description: Legt uit waarom het verbergen van een netwerknaam geen bescherming biedt, welke nadelen het heeft voor clients en privacy, en welke maatregelen wel helpen.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Wi-Fi, Beveiliging]
tags: [verborgen-ssid, hidden-ssid, beacon, probe-request, privacy, wpa3, wifi-beveiliging, mythe, roaming]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een veelvoorkomende misvatting weerleggen bij het inrichten van wifi.

## Waarom het niet beschermt

- De netwerknaam staat nog steeds in de pakketten wanneer een apparaat verbinding maakt. Met een eenvoudige wifi-scanner is hij binnen korte tijd zichtbaar.
- Het netwerk zelf blijft zichtbaar in scanners, alleen zonder naam.

## Nadelen

- **Privacy van gebruikers:** apparaten moeten actief roepen naar de verborgen naam (probe requests), ook als ze ergens anders zijn. Zo verraden ze welke netwerken ze kennen.
- **Verbindingsproblemen:** sommige apparaten verbinden trager of roamen slechter.
- **Gebruikersgemak:** gasten en nieuwe medewerkers moeten de naam handmatig invoeren.

## Wat wel helpt

| Maatregel | Effect |
| --- | --- |
| WPA3 (of WPA2 met een sterk wachtwoord) | Versleuteling en toegangscontrole |
| WPA2/WPA3-Enterprise met 802.1X | Eigen inlog per gebruiker of apparaat |
| Gastnetwerk gescheiden van het bedrijfsnetwerk | Gasten kunnen niet bij interne systemen |
| Protected Management Frames (PMF) | Bescherming tegen deauthenticatie-aanvallen |

## Controle achteraf

- Kun je uitleggen hoe een aanvaller een verborgen SSID toch ontdekt?
---
id: wifi-protected-management-frames-pmf
title: Protected Management Frames (802.11w): bescherming tegen deauth-aanvallen
category: netwerken
subcategory: Draadloze beveiliging
description: Legt uit hoe aanvallers met nep-deauthenticatieberichten clients van het netwerk gooien, hoe Protected Management Frames dat voorkomen, en welke instellingen (optioneel of verplicht) je kiest met het oog op oudere apparaten.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Beveiliging]
tags: [pmf, 802-11w, deauth-aanval, management-frames, wpa3, wpa2, compatibiliteit, wifi-beveiliging, mfp]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wifi beter beveiligen tegen verstoring en tegen het onderscheppen van inlogpogingen.

## Het probleem

Wifi-beheerberichten, zoals *deauthentication*, waren lange tijd niet beveiligd. Een aanvaller kan zulke berichten vervalsen en daarmee:

- clients steeds van het netwerk gooien (verstoring);
- clients laten opnieuw verbinden, om de handshake op te vangen en daarna het wachtwoord offline te proberen te kraken;
- clients naar een nep-access point lokken.

## De oplossing

**Protected Management Frames (PMF, 802.11w)** beveiligen beheerberichten nadat de verbinding is opgezet. Nepberichten worden genegeerd.

## Instellingen

| Instelling | Betekenis |
| --- | --- |
| Uit | Geen bescherming |
| Optioneel (capable) | Apparaten die PMF ondersteunen gebruiken het, oude apparaten kunnen nog verbinden |
| Verplicht (required) | Alleen apparaten met PMF kunnen verbinden |

- Bij **WPA3** is PMF verplicht.
- Bij **WPA2** kies je meestal *optioneel*, omdat sommige oudere apparaten (printers, scanners) PMF niet ondersteunen.
- In een overgangsmodus (WPA2/WPA3 gemengd) is PMF optioneel.

## Controle achteraf

- Controleer in de controller per client of PMF actief is, en test of oudere apparaten nog verbinden na het wijzigen van de instelling.
