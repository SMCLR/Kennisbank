---
id: ccna-notitie-interfaces-and-cables
title: Interfaces en kabels - Ethernet, UTP en glasvezel
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe Ethernet werkt, welke koperstandaarden en glasvezeltypen er zijn, welke pinnen zenden en ontvangen en wanneer je straight-through of crossover gebruikt.
kind: reference
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [Ethernet, UTP, RJ-45, glasvezel, SFP]
tags: [ccna, cursusnotities, interfaces, kabels, cables, Ethernet, UTP, fiber, straight-through, crossover, SFP]
wp: [B1-K2-W1]
related: [ccna-notitie-network-devices, ccna-notitie-osi-model-tcpsuite, ccna-notitie-ethernet-lan-switching-part1]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Switches hebben veel poorten (meestal 24) waarop je apparaten aansluit. Deze poorten zijn meestal **RJ-45**-poorten (Registered Jack). In dit artikel zie je welke standaarden en kabels er zijn en hoe apparaten via hun pinnen met elkaar praten.

## Wat is Ethernet?

Ethernet is een verzameling netwerkprotocollen en standaarden.

Waarom zijn netwerkprotocollen en standaarden nodig?

- Ze bieden gemeenschappelijke communicatiestandaarden over netwerken.
- Ze bieden gemeenschappelijke hardwarestandaarden, zodat apparaten met elkaar kunnen verbinden.

### Snelheid en bits

Verbindingen werken op een vaste snelheid. Die snelheid meet je in "bits per second" (bps).

- Een **bit** is de waarde 0 of 1.
- Een **byte** is 8 bits.

| Grootte | Aantal bits |
| --- | --- |
| 1 kilobit (Kb) | 1.000 |
| 1 megabit (Mb) | 1.000.000 |
| 1 gigabit (Gb) | 1.000.000.000 |
| 1 terabit (Tb) | 1.000.000.000.000 |

Ethernet-standaarden zijn vastgelegd in de **IEEE 802.3**-standaard uit 1983. IEEE staat voor Institute of Electrical and Electronics Engineers.

## Ethernet-standaarden (koper)

| Snelheid | Gangbare naam | Standaard | Kabeltype | Maximale afstand |
| --- | --- | --- | --- | --- |
| 10 Mbps | Ethernet | 802.3i | 10BASE-T | 100 m |
| 100 Mbps | Fast Ethernet | 802.3u | 100BASE-T | 100 m |
| 1 Gbps | Gigabit Ethernet | 802.3ab | 1000BASE-T | 100 m |
| 10 Gbps | 10 Gigabit Ethernet | 802.3an | 10GBASE-T | 100 m |

- **BASE** verwijst naar Baseband Signaling.
- **T** staat voor Twisted Pair.

De meeste Ethernet-verbindingen gebruiken koperkabel, namelijk **UTP** (Unshielded Twisted Pair, zonder metalen afscherming). De draaiing van de draden beschermt tegen **EMI** (Electromagnetic Interference).

De meeste kabels gebruiken 8 draden (4 paren). 10BASE-T en 100BASE-T gebruiken slechts 2 paren (4 draden).

## Hoe communiceren apparaten via hun verbinding?

Elke Ethernet-kabel heeft aan de uiteinden een RJ-45-plug met 8 pinnen.

### PC naar switch

- Een pc zendt (TX) data op pin 1 en 2.
- Een switch ontvangt (RX) data op pin 1 en 2.
- Een pc ontvangt (RX) data op pin 3 en 6.
- Een switch zendt (TX) data op pin 3 en 6.

Zo is **full-duplex** transmissie mogelijk (tegelijk zenden en ontvangen).

### Router naar switch

- Een router zendt (TX) op pin 1 en 2 en ontvangt (RX) op pin 3 en 6.
- Een switch zendt (TX) op pin 3 en 6 en ontvangt (RX) op pin 1 en 2.

Routers en pc's verbinden dus op dezelfde manier met een switch. De kabel die je hiervoor gebruikt heet een **straight-through**-kabel.

### Gelijksoortige apparaten verbinden

Wil je gelijksoortige apparaten met elkaar verbinden (bijvoorbeeld switch met switch), dan kun je **geen** straight-through-kabel gebruiken. Dan heb je een **crossover**-kabel nodig. Die verwisselt de pinnen aan één kant, zodat de verbinding werkt:

```text
Pin 1 -----> Pin 3
Pin 2 -----> Pin 6

Pin 3 -----> Pin 1
Pin 6 -----> Pin 2
```

### Overzicht TX- en RX-pinnen

| Apparaattype | Transmit (TX) pinnen | Receive (RX) pinnen |
| --- | --- | --- |
| Router | 1 en 2 | 3 en 6 |
| Firewall | 1 en 2 | 3 en 6 |
| PC | 1 en 2 | 3 en 6 |
| Switch | 3 en 6 | 1 en 2 |

### Auto MDI-X

De meeste moderne apparatuur heeft **Auto MDI-X**. Daarmee detecteert het apparaat automatisch op welke pinnen de buur zendt en past het de pinnen waarop het zelf ontvangt aan.

### 4 paren (1000BASE-T en 10GBASE-T)

1000BASE-T en 10GBASE-T gebruiken 4 paren (8 draden). Elk draadpaar is **bidirectioneel**, dus kan zenden en ontvangen. Daardoor zijn ze veel sneller dan 10/100BASE-T.

## Glasvezel (fiber-optic)

- Glasvezel is gedefinieerd in de IEEE 802.3ae-standaard.
- Een **SFP**-transceiver (Small Form-Factor Pluggable) laat glasvezelkabels aansluiten op switches en routers.
- Voor zenden en ontvangen zijn aparte kabels (vezels) nodig.
- Een glasvezelkabel bestaat uit 4 onderdelen, van binnen naar buiten:

```text
Core (kern, voert het licht)
 -> Cladding (mantel, houdt het licht in de kern)
   -> Buffer (beschermlaag)
     -> Jacket (buitenmantel)
```

Er zijn twee soorten glasvezelkabel.

### Single-mode

- Smaller dan multimode.
- Het licht komt onder één enkele hoek (mode) binnen, afkomstig van een laserzender.
- Maakt langere kabels mogelijk dan UTP en multimode-vezel.
- Duurder dan multimode, door de duurdere laser-SFP-zenders.

### Multimode

- De kern is breder dan bij single-mode.
- Lichtgolven kunnen onder meerdere hoeken (modes) de kern binnenkomen.
- Maakt langere kabels mogelijk dan UTP, maar kortere dan single-mode.
- Goedkoper dan single-mode, door de goedkopere LED-SFP-zenders.

### Glasvezelstandaarden

| Standaardnaam | IEEE | Snelheid | Ondersteunde mode | Maximale afstand |
| --- | --- | --- | --- | --- |
| 1000BASE-LX | 802.3z | 1 Gbps | Multimode en single-mode | 550 m (multimode) / 5 km (single-mode) |
| 10GBASE-SR | 802.3ae | 10 Gbps | Multimode | 400 m |
| 10GBASE-LR | 802.3ae | 10 Gbps | Single-mode | 10 km |
| 10GBASE-ER | 802.3ae | 10 Gbps | Single-mode | 30 km |

## UTP versus glasvezel

| Eigenschap | UTP | Glasvezel |
| --- | --- | --- |
| Kosten | Lager | Hoger |
| Maximale afstand | Korter (ongeveer 100 m) | Langer |
| EMI | Kan gevoelig zijn | Niet gevoelig |
| Poorten | RJ-45-poorten zijn goedkoper | SFP-poorten zijn duurder (single-mode duurder dan multimode) |
| Signaal buiten de kabel | Straalt een zwak signaal uit dat gekopieerd kan worden (beveiligingsrisico) | Straalt geen signaal uit buiten de kabel (geen beveiligingsrisico) |

## Onthoud

- Ethernet is vastgelegd in IEEE 802.3. Koper (UTP) haalt maximaal 100 m.
- PC, router en firewall zenden op pin 1 en 2 en ontvangen op pin 3 en 6. Een switch doet het omgekeerd.
- Verschillende apparaten verbind je met een straight-through-kabel, gelijksoortige apparaten met een crossover-kabel. Auto MDI-X regelt dit meestal automatisch.
- 10/100BASE-T gebruikt 2 paren, 1000BASE-T en 10GBASE-T gebruiken 4 bidirectionele paren.
- Glasvezel gebruikt SFP. Single-mode (laser) gaat verder en is duurder dan multimode (LED).
- Glasvezel is niet gevoelig voor EMI en lekt geen signaal.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 2: Interfaces en kabels, uitleg](https://www.youtube.com/watch?v=ieTH5lVhNaY)
- [Dag 2: lab, apparaten verbinden](https://www.youtube.com/watch?v=K6Qt23sY68Y)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
