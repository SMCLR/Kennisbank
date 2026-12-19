---
id: ccna-notitie-ospf-part1
title: "OSPF deel 1: link state, areas en basisconfiguratie"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: "Je leert hoe OSPF als link state protocol werkt met LSA's, LSDB en areas, en hoe je single-area OSPF configureert met network en passive-interface."
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [OSPF, LSA, LSDB, area, ABR]
tags: [ccna, cursusnotities, ospf, link state, lsa, lsdb, area 0, backbone, abr, dijkstra, passive-interface]
wp: [B1-K2-W1]
related: [ccna-notitie-dynamicrouting, ccna-notitie-ospf-part2, ccna-notitie-ospf-part3, ccna-notitie-rip-and-eigrp]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

OSPF (Open Shortest Path First) is een link state IGP. Elke router bouwt een kaart van het netwerk en berekent daarmee zelf de beste routes. In dit deel leer je de basis: hoe OSPF werkt, hoe areas het netwerk opdelen en hoe je OSPF in één area (area 0) configureert.

## Link state routing protocols

- Bij een link state routing protocol maakt elke router een "connectivity map" van het netwerk.
- Elke router adverteert daarvoor informatie over zijn interfaces (aangesloten netwerken) aan zijn neighbors. Die advertenties worden doorgegeven aan de andere routers, tot alle routers in het netwerk dezelfde kaart hebben.
- Elke router gebruikt die kaart zelfstandig om de beste routes naar elke bestemming te berekenen.
- Link state protocols gebruiken meer resources (CPU) van de router, omdat er meer informatie wordt gedeeld.
- Ze reageren meestal sneller op veranderingen in het netwerk dan distance vector protocols.

## Basiswerking van OSPF

- OSPF staat voor **Open Shortest Path First**.
- Het gebruikt het **Shortest Path First**-algoritme, bedacht door de Nederlandse computerwetenschapper Edsger Dijkstra. Het heet ook wel **Dijkstra's algoritme** (kan in een toets voorkomen).

Er zijn drie versies:

| Versie | Jaar | Gebruik |
|--------|------|---------|
| OSPFv1 | 1989 | Oud, wordt niet meer gebruikt |
| OSPFv2 | 1998 | Voor IPv4 |
| OSPFv3 | 2008 | Voor IPv6 (kan ook voor IPv4, maar meestal wordt v2 gebruikt) |

- Routers slaan informatie over het netwerk op in **LSA's** (Link State Advertisements). Die zijn georganiseerd in een structuur die de **LSDB** (Link State Database) heet.
- Routers **flooden** LSA's tot alle routers in de OSPF-*area* dezelfde kaart van het netwerk (LSDB) hebben.

> [!INFO] LSA's hebben standaard een aging timer van 30 minuten. Als de timer verloopt, wordt de LSA opnieuw geflood.

Het delen van LSA's en het bepalen van de beste route naar elke bestemming gaat in drie hoofdstappen:

1. **Neighbors worden**: een neighbor-relatie opbouwen met andere routers op hetzelfde segment.
2. **LSA's uitwisselen** met neighbor routers.
3. **De beste routes berekenen** naar elke bestemming en in de routetabel zetten.

## OSPF areas

- OSPF verdeelt het netwerk in **areas**.
- Kleine netwerken kunnen *single-area* zijn zonder nadelige gevolgen voor de prestaties.
- Bij grote netwerken heeft een single-area ontwerp nadelen:
  - het SPF-algoritme heeft meer tijd nodig om routes te berekenen;
  - het SPF-algoritme heeft exponentieel meer rekenkracht van de routers nodig;
  - een grotere LSDB neemt meer geheugen in beslag op de routers;
  - kleine veranderingen in het netwerk zorgen ervoor dat elke router LSA's floodt en het SPF-algoritme opnieuw draait.
- Door een groot OSPF-netwerk op te delen in meerdere kleinere *areas* vermijd je die nadelen. Het lijkt op VLAN's en broadcast domains.

### Wat is een OSPF area?

- Een **area** is een set routers en links die dezelfde LSDB delen.
- De **backbone area** (area 0) is een area waarmee alle andere areas verbonden moeten zijn.
- Routers met alle interfaces in dezelfde area heten **internal routers**.
- Routers met interfaces in meerdere areas heten **Area Border Routers (ABR's)**.
- Routers die met de backbone area (area 0) verbonden zijn, heten **backbone routers**.
- Een **intra-area route** is een route naar een bestemming binnen dezelfde OSPF-area.
- Een **inter-area route** is een route naar een bestemming in een andere OSPF-area.

> [!INFO] ABR's houden voor elke area waarmee ze verbonden zijn een aparte LSDB bij.

> [!TIP] Het is aan te raden een ABR met maximaal twee areas te verbinden. Een ABR met 3 of meer areas kan de router overbelasten.

## OSPF-regels

- OSPF-areas moeten aaneengesloten zijn (*contiguous*), dus geen gesplitste areas.
- Alle OSPF-areas moeten minstens één ABR hebben die met de backbone area is verbonden.
- OSPF-interfaces in hetzelfde subnet moeten in dezelfde area zitten.

## Basis OSPF-configuratie (area 0)

Voor de CCNA-certificering hoef je alleen single-area OSPF (area 0) te kunnen configureren.

```cisco
R1(config)# router ospf 1
R1(config-router)# network 10.0.12.0 0.0.0.3 area 0
R1(config-router)# network 10.0.13.0 0.0.0.3 area 0
R1(config-router)# network 172.16.1.0 0.0.0.15 area 0
```

- De OSPF **Process ID** is **lokaal van betekenis**. Routers met verschillende Process ID's kunnen toch OSPF-neighbors worden.
- Het OSPF network-commando vereist dat je de area opgeeft (hier "area 0").

Het network-commando zegt tegen OSPF:

- zoek alle interfaces met een IP-adres dat binnen het opgegeven bereik valt;
- activeer OSPF op die interface in de opgegeven area;
- de router probeert daarna OSPF-neighbors te worden met andere OSPF-geactiveerde neighbor routers.

### passive-interface

Je kent dit commando al van RIP en EIGRP.

```cisco
R1(config-router)# passive-interface g2/0
```

- Het commando zegt tegen de router dat hij geen OSPF "hello"-berichten meer uit de interface mag sturen.
- De router blijft wel LSA's sturen die zijn neighbors informeren over het subnet dat op de interface is ingesteld.
- Gebruik dit commando altijd op interfaces die geen OSPF-neighbors hebben.

## show ip protocols

```cisco
R1# show ip protocols
```

De uitvoer toont onder andere het OSPF Process ID, de Router ID, de area(s), de netwerken die worden geadverteerd, de passive interfaces en de routing information sources.

> [!INFO] Let op het woord "no" tussen vierkante haken in sommige regels. Dat geeft aan dat dit de standaardkeuze is.

De **distance** (AD) voor OSPF is standaard **110**. Je kunt dit veranderen met het `distance`-commando:

```cisco
R1(config-router)# distance 85
```

## Onthoud

- OSPF is een link state IGP dat het SPF-algoritme van Dijkstra gebruikt. OSPFv2 is voor IPv4, OSPFv3 voor IPv6.
- Routers flooden LSA's en bouwen zo dezelfde LSDB op. LSA's hebben een aging timer van 30 minuten.
- De drie stappen zijn: neighbors worden, LSA's uitwisselen, beste routes berekenen.
- Een area is een set routers en links met dezelfde LSDB. Area 0 is de backbone. Een ABR heeft interfaces in meerdere areas en houdt per area een eigen LSDB bij.
- Areas moeten aaneengesloten zijn, elke area heeft een ABR naar de backbone en interfaces in hetzelfde subnet horen in dezelfde area.
- De Process ID is lokaal van betekenis. Het network-commando heeft een wildcard mask en een area.
- Gebruik `passive-interface` op interfaces zonder OSPF-neighbors.
- De AD van OSPF is 110.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 26: OSPF (deel 1), uitleg](https://www.youtube.com/watch?v=pvuaoJ9YzoI)
- [Dag 26: lab, OSPF configureren (1)](https://www.youtube.com/watch?v=LeLRWjfylcs)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
