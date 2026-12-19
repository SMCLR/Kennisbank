---
id: ccna-notitie-wireless-fundamentals
title: Wireless Fundamentals (Wi-Fi, radiofrequentie, kanalen en service sets)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert de basis van draadloze netwerken met 802.11, van signaalgedrag, frequentiebanden en kanalen tot service sets (IBSS, BSS, ESS, MBSS) en AP-modi.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [802.11, Wi-Fi, SSID, BSS, ESS]
tags: [ccna, cursusnotities, wireless, Wi-Fi, 802.11, SSID, BSSID, kanalen, access point, CSMA/CA, frequentie]
wp: [B1-K2-W2]
related: [ccna-notitie-wireless-architectures, ccna-notitie-wireless-security, ccna-notitie-wireless-configuration, ccna-notitie-vlan-part1]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Dit onderdeel behandelt draadloze LAN's (WLAN's) op basis van Wi-Fi. Je leert welke problemen draadloze netwerken hebben, hoe radiogolven en frequentiebanden werken, hoe kanalen worden gekozen en welke soorten service sets en AP-modi er bestaan.

- De standaarden voor draadloze LAN's staan in **IEEE 802.11**.
- **Wi-Fi** is een handelsmerk van de **Wi-Fi Alliance** en niet direct verbonden met de IEEE.
- De Wi-Fi Alliance test en certificeert apparatuur op naleving van de 802.11-standaarden.
- Wi-Fi is de gangbare term geworden voor 802.11 WLAN's en wordt in de cursus zo gebruikt.

## Problemen van draadloze netwerken

1. **Alle apparaten binnen bereik ontvangen alle frames**, net als apparaten op een Ethernet-hub.
   - Privacy van data in het LAN is daardoor een groter punt van aandacht.
   - **CSMA/CA** (Carrier Sense Multiple Access with Collision Avoidance) maakt half-duplex communicatie mogelijk.
   - In bekabelde netwerken gebruikt men CSMA/CD om collisions te detecteren en te herstellen. In draadloze netwerken gebruikt men CSMA/CA om collisions te vermijden.
   - Met CSMA/CA wacht een apparaat tot andere apparaten stoppen met zenden voordat het zelf data verstuurt.
2. Draadloze communicatie wordt gereguleerd door diverse internationale en nationale instanties.
3. Het **dekkingsgebied** van het signaal moet worden meegenomen: bereik en absorptie, reflectie, refractie, diffractie en scattering.
4. Andere apparaten op dezelfde kanalen veroorzaken **interferentie**, bijvoorbeeld het WLAN van de buren.

## Signaalgedrag

| Verschijnsel | Wat gebeurt er? | Voorbeeld |
|---|---|---|
| Absorptie | Het signaal gaat door een materiaal en wordt omgezet in warmte, waardoor het zwakker wordt | Muren en meubels |
| Reflectie | Het signaal kaatst terug van een materiaal zoals metaal | Slecht Wi-Fi-bereik in liften, want het signaal kaatst op het metaal en dringt nauwelijks binnen |
| Refractie | Een golf buigt af bij binnenkomst in een medium waarin het signaal met een andere snelheid reist | Glas en water |
| Diffractie | Een golf komt een obstakel tegen en reist eromheen, wat blinde vlekken achter het obstakel kan geven | Gebouwen, grote objecten |
| Scattering | Een materiaal laat het signaal in alle richtingen verstrooien | Stof, smog, oneffen oppervlakken |

## Radiofrequentie (RF)

- Om een draadloos signaal te verzenden, zet de zender een wisselstroom op een antenne. Dat levert elektromagnetische golven op die zich als golven verspreiden.
- Elektromagnetische golven kun je op meerdere manieren meten, bijvoorbeeld met amplitude en frequentie.
- **Amplitude** is de maximale sterkte van de elektrische en magnetische velden.
- **Frequentie** is het aantal op- en neergaande cycli per tijdseenheid. De gebruikelijkste eenheid is hertz:

| Eenheid | Betekenis |
|---|---|
| Hz (hertz) | 1 cyclus per seconde |
| kHz (kilohertz) | 1.000 cycli per seconde |
| MHz (megahertz) | 1.000.000 cycli per seconde |
| GHz (gigahertz) | 1.000.000.000 cycli per seconde |
| THz (terahertz) | 1.000.000.000.000 cycli per seconde |

- Voorbeeld: 4 cycli in 1 seconde = 4 Hz.
- De **periode** is de tijd van één cyclus. Bij een frequentie van 4 Hz is de periode 0,25 seconde.
- Het zichtbare frequentiebereik is ongeveer 400 THz tot 790 THz.
- Het radiofrequentiebereik is 30 Hz tot 300 GHz en wordt voor veel doeleinden gebruikt.

## Radiofrequentiebanden

Wi-Fi gebruikt twee hoofdbanden (frequentiebereiken).

**2,4 GHz-band**

- Bereik: 2,400 - 2,4835 GHz.

**5 GHz-band**

- Bereik: 5,150 - 5,825 GHz.
- Verdeeld in vier kleinere banden:
  - 5,150 - 5,250 GHz
  - 5,250 - 5,350 GHz
  - 5,470 - 5,725 GHz
  - 5,725 - 5,825 GHz

De 2,4 GHz-band geeft doorgaans meer bereik in open ruimte en betere penetratie van obstakels zoals muren. Er gebruiken echter meer apparaten de 2,4 GHz-band, dus interferentie is daar vaak een groter probleem dan op 5 GHz.

> [!INFO] Wi-Fi 6 (802.11ax) heeft het spectrum uitgebreid met een band in het 6 GHz-bereik.

## Kanalen

- Elke band is verdeeld in meerdere **kanalen**. Apparaten zenden en ontvangen op één of meer van deze kanalen.
- De 2,4 GHz-band is verdeeld in meerdere kanalen van elk 22 MHz breed.
- In een klein WLAN met één access point (AP) mag je elk kanaal gebruiken.
- In grotere WLAN's met meerdere AP's mogen naburige AP's geen overlappende kanalen gebruiken, om interferentie te voorkomen.
- In de 2,4 GHz-band worden **kanalen 1, 6 en 11** aanbevolen, want die overlappen niet.
- Met kanalen 1, 6 en 11 kun je AP's in een "honingraat"-patroon plaatsen voor volledige dekking zonder interferentie tussen kanalen.
- De 5 GHz-band bestaat uit niet-overlappende kanalen, dus interferentie tussen naburige AP's is veel makkelijker te vermijden.

```text
Honingraat-patroon met kanalen 1, 6 en 11

   [1]   [6]   [11]  [1]
     [11]  [1]   [6]
   [6]   [11]  [1]   [6]

(naburige AP's gebruiken nooit hetzelfde kanaal)
```

## Wi-Fi-standaarden (802.11)

Overzicht van de belangrijkste 802.11-standaarden (maximale snelheden zijn theoretisch):

| Standaard | Wi-Fi-naam | Jaar | Frequentieband | Max. snelheid |
|---|---|---|---|---|
| 802.11a | - | 1999 | 5 GHz | 54 Mbps |
| 802.11b | - | 1999 | 2,4 GHz | 11 Mbps |
| 802.11g | - | 2003 | 2,4 GHz | 54 Mbps |
| 802.11n | Wi-Fi 4 | 2009 | 2,4 en 5 GHz | 600 Mbps |
| 802.11ac | Wi-Fi 5 | 2013 | 5 GHz | 6,9 Gbps |
| 802.11ax | Wi-Fi 6 | 2021 | 2,4, 5 en 6 GHz | 9,6 Gbps |

Belangrijke aanvullingen uit deze notities:

- 802.11n staat bekend als High Throughput (HT) Wi-Fi.
- 802.11ac staat bekend als Very High Throughput (VHT) Wi-Fi.
- 802.11ax is Wi-Fi 6 en gebruikt ook de 6 GHz-band.

## Service sets

- 802.11 definieert **service sets**, groepen draadloze netwerkapparaten.
- Er zijn drie hoofdtypen: independent, infrastructure en mesh.
- Alle apparaten in een service set delen dezelfde **SSID** (Service Set Identifier).
- De SSID is een door mensen leesbare naam die de service set identificeert. De SSID hoeft niet uniek te zijn.

### IBSS (Independent Basic Service Set)

- Een draadloos netwerk waarin twee of meer draadloze apparaten rechtstreeks verbinden, zonder AP.
- Ook wel **ad-hoc netwerk** genoemd.
- Bruikbaar voor bestandsoverdracht, bijvoorbeeld AirDrop.
- Niet schaalbaar voorbij een paar apparaten.

### BSS (Basic Service Set)

- Een soort infrastructure service set waarin clients via een AP met elkaar verbinden, niet rechtstreeks.
- De **BSSID** (Basic Service Set ID) identificeert de AP uniek.
  - Andere AP's mogen dezelfde SSID gebruiken, maar niet dezelfde BSSID.
  - De BSSID is het MAC-adres van de radio van de AP.
- Draadloze apparaten vragen om te *associëren* met de BSS.
- Apparaten die met de BSS zijn geassocieerd heten **clients** of **stations**.
- Het gebied rond een AP waarin het signaal bruikbaar is, heet de **BSA** (Basic Service Area).

### ESS (Extended Service Set)

- Voor grotere WLAN's dan het bereik van één AP gebruik je een ESS.
- AP's met elk hun eigen BSS worden verbonden via een bekabeld netwerk.
  - Elke BSS gebruikt dezelfde SSID.
  - Elke BSS heeft een unieke BSSID.
  - Elke BSS gebruikt een ander kanaal om interferentie te voorkomen.
- Clients kunnen tussen AP's wisselen zonder opnieuw te verbinden, wat een naadloze Wi-Fi-ervaring geeft. Dit heet **roaming**.
- De BSA's moeten ongeveer 10-15% overlappen.

### MBSS (Mesh Basic Service Set)

- Bruikbaar als het moeilijk is om bij elke AP een Ethernet-verbinding aan te leggen.
- Mesh-AP's gebruiken twee radio's:
  - Eén biedt BSS aan draadloze clients.
  - Eén vormt een "backhaul-netwerk" dat verkeer van AP naar AP overbrugt.
- Minstens één AP is verbonden met het bekabelde netwerk: de **RAP** (Root Access Point).
- De andere AP's heten **MAP's** (Mesh Access Points).
- Een protocol bepaalt het beste pad door de mesh, vergelijkbaar met dynamische routeringsprotocollen die het beste pad naar een bestemming bepalen.

## Distribution System

- De meeste draadloze netwerken staan niet op zichzelf. Ze laten draadloze clients verbinden met de bekabelde netwerkinfrastructuur.
- In 802.11 heet het upstream bekabelde netwerk het **DS** (Distribution System).
- Elke draadloze BSS of ESS wordt gekoppeld aan een VLAN in het bekabelde netwerk.
- Een AP kan meerdere WLAN's aanbieden, elk met een unieke SSID.
  - Elk WLAN is gekoppeld aan een apart VLAN en via een trunk verbonden met het bekabelde netwerk.
  - Elk WLAN gebruikt een unieke BSSID, meestal door het laatste cijfer van de BSSID met één te verhogen.

## Extra AP-modi

- **Repeater-modus**: breidt het bereik van een BSS uit.
  - De repeater zendt elk signaal dat hij van de AP ontvangt opnieuw uit.
  - Een repeater met één radio moet op hetzelfde kanaal werken als de AP. Dat kan de totale throughput op het kanaal sterk verlagen.
  - Een repeater met twee radio's kan op één kanaal ontvangen en op een ander kanaal opnieuw zenden.
- **Workgroup Bridge (WGB)**: werkt als draadloze client van een andere AP en verbindt bekabelde apparaten met het draadloze netwerk.
  - Voorbeeld: PC1 heeft geen draadloze mogelijkheden en geen bekabelde verbinding met SW1. PC1 is bekabeld verbonden met de WGB, die draadloos verbonden is met de AP.
- **Outdoor bridge**: verbindt netwerken over lange afstanden zonder fysieke kabel.
  - De AP's gebruiken gespecialiseerde antennes die het meeste signaalvermogen in één richting richten, zodat de verbinding over grotere afstanden mogelijk is.
  - De verbinding kan point-to-point zijn of point-to-multipoint, waarbij meerdere locaties verbinden met één centrale locatie.

## Onthoud

- 802.11 is de IEEE-standaard voor WLAN's. Wi-Fi is het handelsmerk van de Wi-Fi Alliance.
- CSMA/CA vermijdt collisions in draadloze netwerken. CSMA/CD detecteert ze in bekabelde netwerken.
- Signaalproblemen: absorptie, reflectie, refractie, diffractie en scattering, plus interferentie.
- Frequentiebanden: 2,4 GHz (2,400 - 2,4835 GHz) en 5 GHz (5,150 - 5,825 GHz). Wi-Fi 6 voegt 6 GHz toe.
- Gebruik op 2,4 GHz de kanalen 1, 6 en 11. Een kanaal is 22 MHz breed.
- BSSID = MAC-adres van de AP-radio. De SSID is een naam en hoeft niet uniek te zijn.
- Service sets: IBSS (ad-hoc), BSS (één AP), ESS (meerdere AP's, roaming, 10-15% overlap) en MBSS (mesh met RAP en MAP's).
- Elk WLAN wordt gekoppeld aan een VLAN en loopt via een trunk naar het Distribution System.
- AP-modi: repeater, workgroup bridge en outdoor bridge.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 55: Wireless fundamentals, uitleg](https://www.youtube.com/watch?v=zuYiktLqNYQ)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
