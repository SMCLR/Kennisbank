---
id: ccna-notitie-spanning-tree-protocol-part1
title: Spanning Tree Protocol (STP) deel 1 - redundantie, loops en root bridge-verkiezing
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert waarom redundantie Layer 2 loops en broadcast storms kan veroorzaken en hoe STP (802.1D) een root bridge, root ports en designated ports kiest om loops te voorkomen.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [STP, 802.1D, BPDU, root bridge, bridge ID]
tags: [ccna, cursusnotities, stp, spanning tree, 802.1d, bpdu, root bridge, root port, designated port, broadcast storm, layer 2 loop]
wp: [B1-K2-W1]
related: [ccna-notitie-spanning-tree-protocol-part2, ccna-notitie-rapid-spanning-tree-protocol, ccna-notitie-etherchannel, ccna-notitie-ethernet-lan-switching-part1]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Redundantie maakt een netwerk betrouwbaar, maar kan in een Layer 2 netwerk ook loops veroorzaken. Spanning Tree Protocol (STP) lost dit op door redundante poorten te blokkeren. Dit deel behandelt het probleem en de manier waarop STP kiest welke poorten forwarden en welke blokkeren.

## Redundantie in netwerken

- Redundantie is essentieel in netwerkontwerp.
- Moderne netwerken moeten 24/7/365 draaien; zelfs korte downtime kan rampzalig zijn voor een bedrijf.
- Als één netwerkcomponent uitvalt, moet je zorgen dat andere componenten het overnemen met weinig of geen downtime.
- Implementeer redundantie zoveel mogelijk op elk mogelijk punt in het netwerk.

Een slecht ontworpen netwerk heeft veel **single points of failure** (enkele verbindingen). Een beter ontwerp heeft meerdere paden en meerdere switches.

> [!INFO] De meeste pc's hebben maar één netwerkkaart (NIC) en kunnen dus maar op één switch worden aangesloten. Belangrijke servers hebben meestal meerdere NIC's en kunnen voor redundantie op meerdere switches worden aangesloten.

## Hoe kan redundantie slecht zijn?

### Broadcast storms

Met redundante verbindingen kan een broadcast frame (bijvoorbeeld een ARP-request) eindeloos in cirkels ronddraaien, zowel met de klok mee als tegen de klok in. Switches blijven het frame flooden. Het netwerk raakt overspoeld met ARP-requests.

### MAC address flapping

Netwerkcongestie is niet het enige probleem. Elke keer dat een frame op een switchpoort aankomt, gebruikt de switch het source MAC address-veld om het MAC-adres te "leren" en zijn MAC address table bij te werken.

Als frames met hetzelfde source MAC-adres herhaaldelijk op verschillende interfaces aankomen, werkt de switch de interface in zijn MAC address table continu bij. Dit heet **MAC address flapping**.

Hoe ontwerp je dus een netwerk met redundante paden dat niet leidt tot Layer 2 loops? Spanning Tree Protocol is één oplossing.

## STP (Spanning Tree Protocol) - 802.1D

- "Classic Spanning Tree Protocol" is IEEE **802.1D**.
- Switches van ALLE fabrikanten draaien STP standaard.
- STP voorkomt Layer 2 loops door redundante poorten in een **blocking** state te zetten, waarmee de interface in feite wordt uitgeschakeld.
- Die interfaces fungeren als back-up en kunnen in een **forwarding** state komen als een actieve (momenteel forwardende) interface uitvalt.
- Interfaces in een blocking state sturen of ontvangen alleen STP-berichten, genaamd **BPDU's** (Bridge Protocol Data Units).

> [!INFO] STP gebruikt nog steeds de term "bridge". Als we "bridge" zeggen, bedoelen we eigenlijk "switch". Bridges worden niet meer gebruikt in moderne netwerken.

Een geblokkeerde interface (in de cursus oranje weergegeven) doorbreekt de loops. Veranderen er verbindingen, dan past STP de topologie aan.

- Door te kiezen welke poorten forwarden en welke blokkeren, maakt STP één enkel pad naar en van elk punt in het netwerk. Dit voorkomt Layer 2 loops.
- STP volgt een vast proces om te bepalen welke poorten forwarden en welke blokkeren.
- STP-switches sturen en ontvangen "Hello BPDU's" op alle interfaces. De standaardtimer is **eenmaal per twee seconden per interface**.
- Ontvangt een switch een "Hello BPDU" op een interface, dan weet hij dat die interface met een andere switch is verbonden. Routers, pc's enzovoort gebruiken geen STP en sturen dus geen Hello BPDU's.

## Waarvoor worden BPDU's gebruikt?

- Switches gebruiken één veld in de STP-BPDU, het **Bridge ID**-veld, om een **root bridge** voor het netwerk te kiezen.
- De switch met de **laagste Bridge ID** wordt de root bridge.
- ALLE poorten op de root bridge staan in forwarding state, en andere switches in de topologie moeten een pad naar de root bridge hebben.

### Bridge ID

De Bridge ID bestaat uit:

| Onderdeel | Grootte | Uitleg |
|-----------|---------|--------|
| Bridge priority | 4 bits | Standaardwaarde 32768 (in stappen van 4096) |
| Extended System ID | 12 bits | VLAN ID (bij PVST+ per VLAN); samen met de priority 16 bits |
| MAC-adres | 48 bits | MAC-adres van de switch |

Op VLAN 1 is de standaard priority in de Bridge ID dus 32768 + 1 = 32769.

> [!TIP] Je kunt de bridge priority alleen verlagen in stappen van 4096.

In het voorbeeld wordt SW1 de root bridge omdat zijn MAC-adres het laagst is (hex "A" = 10).

Alle interfaces op de root bridge zijn **designated ports**. Designated ports staan in een **forwarding** state.

### Root bridge

- Als een switch wordt aangezet, gaat hij ervan uit dat hij de root bridge is.
- Hij geeft zijn positie alleen op als hij een "superieure" BPDU ontvangt (lagere Bridge ID).
- Zodra de topologie is geconvergeerd en alle switches het eens zijn over de root bridge, stuurt alleen de root bridge BPDU's.
- Andere switches in het netwerk sturen deze BPDU's door, maar genereren geen eigen originele BPDU's.

## Stappen van Spanning Tree Protocol

### Stap 1 - de root bridge kiezen

Eén switch wordt gekozen als root bridge. Alle poorten op de root bridge zijn designated ports (forwarding).

Volgorde voor de keuze van de root bridge:

1. Laagste Bridge ID
2. Laagste MAC-adres (bij een gelijke Bridge ID)

### Stap 2 - elke overige switch kiest een root port

Elke overige switch kiest één van zijn interfaces als **root port** (forwarding). De poorten tegenover de root port zijn altijd designated ports.

Volgorde voor de keuze van de root port:

1. Laagste root cost (zie de STP cost chart)
2. Laagste neighbour Bridge ID
3. Laagste neighbour Port ID

### Stap 3 - elk overig collision domain kiest een designated port

Elk overig collision domain kiest één interface als **designated port** (forwarding). De andere poort in het collision domain wordt **non-designated** (blocking).

Volgorde voor de keuze van de designated port:

1. Interface op de switch met de laagste root cost
2. Interface op de switch met de laagste Bridge ID

## STP cost chart

> [!INFO] Alleen UITGAANDE interfaces richting de root bridge hebben een STP cost, ontvangende interfaces niet. Tel alle uitgaande poortkosten op tot je de root bridge bereikt.

| Snelheid | STP cost (802.1D) |
|----------|-------------------|
| 10 Mbps | 100 |
| 100 Mbps | 19 |
| 1 Gbps | 4 |
| 10 Gbps | 2 |

- SW1 is de root bridge en heeft dus een STP cost van 0 op ALLE interfaces.
- De poorten die verbonden zijn met de root port van een andere switch MOETEN designated (D) zijn. De root port is het pad van de switch naar de root bridge, dus een andere switch mag die niet blokkeren.

### Port ID als tiebreaker

De Port ID is opgebouwd uit een port priority (standaard 128) en het poortnummer. De interface met de laagste Port ID wint. Bij de root port-keuze telt de Port ID van de **neighbour** switch.

Notatie in de diagrammen: (D) = designated port, (R) = root port.

### Welke poort wordt geblokkeerd?

Bij elke verbinding waarbij beide kanten geen root port zijn, wint de poort op de switch met de laagste root cost (en dan de laagste Bridge ID) als designated port. De andere poort wordt non-designated en blokkeert, zodat de Layer 2 loop wordt doorbroken.

## Oefenopgaven

Bepaal de root bridge en de rol van elke interface (root, designated, non-designated).

### Opgave 1

- Alle switches hebben dezelfde priority (32769).
- De tiebreaker is het laagste MAC-adres. SW3 heeft het laagste en is dus de root bridge. Al zijn interfaces worden designated.
- De verbindingen van SW1 (G0/1) en SW4 (G0/0) naar SW3 worden root ports.
- SW2 heeft twee verbindingen met SW1. Beide ontvangende interfaces van SW1 worden designated.
- SW2 G0/2 wordt de root port, omdat G0/0 van SW1 lager is dan zijn G0/2-interface.
- De overige interfaces op SW2 worden non-designated, omdat SW2 de hoogste root cost heeft (12 = 4 x 1 Gb-verbinding). De interfaces op andere switches waarmee ze verbonden zijn, worden designated.

### Opgave 2

- SW4 heeft het laagste prioriteitsnummer en is de root bridge. Alle interfaces van SW4 worden designated.
- SW2 G0/0 wordt root port, omdat de SW4 G0/0-verbinding een lager nummer is dan G0/1.
- SW3 G0/1 wordt root port.
- SW1 G0/1 wordt root port, omdat de cost van G0/1 lager is dan die van Fa1/0 en Fa2/0.
- Elke overige poort wordt designated of non-designated.
- SW1 Fa1/0 en Fa2/0 worden non-designated omdat ze een hogere STP cost hebben (38) dan de uitgaande poorten van SW2 (8). SW2 Fa1/0 en Fa2/0 worden daardoor designated.
- De resterende verbinding van SW2, G0/1, wordt non-designated.

## Onthoud

- Redundantie kan Layer 2 loops, broadcast storms en MAC address flapping veroorzaken.
- STP (IEEE 802.1D) blokkeert redundante poorten en laat ze alleen BPDU's ontvangen.
- Hello BPDU's worden standaard elke 2 seconden verstuurd.
- De root bridge heeft de laagste Bridge ID (priority, dan MAC-adres). Alle poorten ervan zijn designated en forwarding.
- Root port per overige switch: laagste root cost, dan laagste neighbour Bridge ID, dan laagste neighbour Port ID.
- Designated port per collision domain: laagste root cost, dan laagste Bridge ID. De andere poort is non-designated en blokkeert.
- Priority verander je in stappen van 4096. Cost wordt opgeteld over de uitgaande poorten richting de root bridge.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 20: Spanning Tree Protocol (deel 1), uitleg](https://www.youtube.com/watch?v=j-bK-EFt9cY)
- [Dag 20: lab, STP analyseren](https://www.youtube.com/watch?v=Ev9gy7B5hx0)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
