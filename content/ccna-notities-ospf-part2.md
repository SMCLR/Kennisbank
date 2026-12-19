---
id: ccna-notitie-ospf-part2
title: "OSPF deel 2: cost, neighbor states en extra configuratie"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: "Je leert hoe OSPF cost berekent, hoe routers stap voor stap OSPF-neighbors worden (Down tot Full) en welke extra configuratiecommando's er zijn."
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [OSPF, cost, reference bandwidth, hello, LSDB]
tags: [ccna, cursusnotities, ospf, cost, reference bandwidth, neighbor, hello, dead timer, lsa, lsu, lsr, dbd, full state]
wp: [B1-K2-W1]
related: [ccna-notitie-ospf-part1, ccna-notitie-ospf-part3, ccna-notitie-dynamicrouting, ccna-notitie-interfaces-and-cables]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

In dit deel leer je hoe OSPF de metric (cost) berekent en hoe je die aanpast. Daarna volgt het belangrijkste onderdeel van OSPF: de stappen waarmee twee routers OSPF-neighbors worden en hun LSDB's synchroniseren. Aan het eind staan een paar extra configuratiecommando's.

## OSPF metric (cost)

- De metric van OSPF heet **cost**.
- Die wordt automatisch berekend op basis van de bandwidth (snelheid) van de interface.
- De berekening is: **reference bandwidth / interface bandwidth**.
- De standaard reference bandwidth is 100 Mbps.

| Reference bandwidth | Interface bandwidth | Cost |
|---------------------|---------------------|------|
| 100 Mbps | 10 Mbps | 10 |
| 100 Mbps | 100 Mbps | 1 |
| 100 Mbps | 1000 Mbps | 1 |
| 100 Mbps | 10000 Mbps | 1 |

- Alle cost-waarden kleiner dan 1 worden omgezet naar 1.
- FastEthernet (100 Mbps), Gigabit Ethernet (1000 Mbps), 10 Gig Ethernet enzovoort zijn dus gelijk en hebben allemaal cost 1.

### Reference bandwidth aanpassen

Je kunt (en moet) de reference bandwidth aanpassen met dit commando:

```cisco
R1(config-router)# auto-cost reference-bandwidth 100000
```

- Het commando wordt ingevoerd in megabits per seconde (standaard is "100").
- Voorbeeld met waarde 100000:
  - 100000 / 100 = cost 1000 voor FastEthernet;
  - 100000 / 1000 = cost 100 voor Gigabit Ethernet.
- Stel een reference bandwidth in die **hoger** is dan de snelste links in je netwerk, zodat toekomstige upgrades mogelijk blijven.
- Een nieuwe reference bandwidth moet op **alle** OSPF-routers in het netwerk worden ingesteld.

### Totale cost en loopback

- De OSPF-cost naar een bestemming is de **totale cost van de uitgaande (exit) interfaces** onderweg.
- Loopback interfaces hebben cost 1.

### De cost van een interface veranderen

Er zijn drie manieren om de OSPF-cost aan te passen:

1. De *reference bandwidth* veranderen:

```cisco
R1(config-router)# auto-cost reference-bandwidth megabits-per-second
```

2. Handmatig de cost instellen op de interface:

```cisco
R1(config-if)# ip ospf cost 10
```

3. De *interface bandwidth* veranderen:

```cisco
R1(config-if)# bandwidth kilobits-per-second
```

- Handmatig ingestelde costs gaan voor op automatisch berekende costs.
- De bandwidth komt standaard overeen met de interfacesnelheid, maar het veranderen van de bandwidth verandert **niet** de snelheid waarmee de interface werkt. Het is alleen een waarde voor berekeningen zoals de OSPF-cost en de EIGRP-metric.
- De echte snelheid verander je met het `speed`-commando.
- Omdat de bandwidthwaarde ook in andere berekeningen wordt gebruikt, is het niet aan te raden de bandwidth te veranderen om de OSPF-cost aan te passen.

> [!TIP] Aanbevolen aanpak: verander eerst de reference bandwidth en gebruik daarna zo nodig `ip ospf cost` om de cost van individuele interfaces aan te passen.

## OSPF-neighbors worden

- Zorgen dat routers met succes OSPF-neighbors worden is de **hoofdtaak** bij het configureren en troubleshooten van OSPF.
- Zodra routers neighbors zijn, doen ze automatisch het werk van netwerkinformatie delen, routes berekenen enzovoort.
- Als OSPF op een interface wordt geactiveerd, stuurt de router met vaste tussenpozen OSPF **"hello"**-berichten uit de interface (bepaald door de **hello timer**). Hiermee stelt de router zich voor aan mogelijke OSPF-neighbors.
- De standaard **hello timer** is **10 seconden** op een Ethernet-verbinding.
- Hello-berichten worden als multicast verstuurd naar **224.0.0.5** (het multicastadres voor alle OSPF-routers).
- OSPF-berichten zitten in een IP-header met de waarde **89** in het protocol-veld.

### Down state

- OSPF wordt geactiveerd op interface G0/0 van R1.
- R1 stuurt een OSPF "hello" naar 224.0.0.5.
- R1 kent nog geen OSPF-neighbors, dus de huidige neighbor state is **Down**.

### Init state

- Als R2 het "hello"-pakket ontvangt, voegt R2 een entry voor R1 toe aan zijn OSPF neighbor table.
- In de neighbor table van R2 staat de relatie met R1 nu in de **Init** state.
- Init state = "hello"-pakket ontvangen, maar de eigen Router ID staat niet in het "hello"-pakket.

### 2-Way state

- R2 stuurt een "hello"-pakket met de RID van **beide** routers.
- R1 voegt R2 toe aan zijn OSPF neighbor table in de **2-Way** state.
- R1 stuurt nog een "hello"-bericht, nu met de RID van R2.
- Beide routers zijn nu in de 2-Way state.

De 2-Way state betekent dat de router een "hello"-pakket heeft ontvangen met zijn eigen RID erin. Als beide routers 2-Way bereiken, is aan alle voorwaarden voldaan om OSPF-neighbors te worden. Ze kunnen nu LSA's delen om een gemeenschappelijke LSDB op te bouwen.

> [!INFO] In sommige netwerktypes worden op dit punt een DR (Designated Router) en BDR (Backup Designated Router) gekozen. De OSPF-netwerktypes en DR/BDR-verkiezingen komen aan bod in OSPF deel 3.

### ExStart state

- De twee routers bereiden zich voor op het uitwisselen van informatie over hun LSDB.
- Eerst moeten ze kiezen wie de uitwisseling **start**. Dat gebeurt in de ExStart state:
  - de router met de **hogere** RID wordt de **master** en begint de uitwisseling;
  - de router met de **lagere** RID wordt de **slave**.
- Om master en slave te bepalen wisselen ze **DBD**-pakketten (Database Description) uit.

### Exchange state

- In de Exchange state wisselen de routers DBD's uit met een **lijst** van de LSA's in hun LSDB.
- Die DBD's bevatten geen gedetailleerde informatie over de LSA's, alleen basisinformatie.
- De routers vergelijken de ontvangen DBD met hun eigen LSDB om te bepalen welke LSA's ze van hun neighbor moeten ontvangen.

### Loading state

- In de Loading state sturen routers **Link State Request (LSR)**-berichten om hun neighbors te vragen LSA's te sturen die ze nog niet hebben.
- LSA's worden verstuurd in **Link State Update (LSU)**-berichten.
- De routers sturen **LSAck**-berichten om te bevestigen dat ze de LSA's hebben ontvangen.

### Full state

- In de Full state hebben de routers een volledige OSPF-adjacency en identieke LSDB's.
- Ze blijven "hello"-pakketten sturen en ontvangen (standaard elke 10 seconden) om de neighbor adjacency te onderhouden.
- Elke keer dat een "hello"-pakket binnenkomt, wordt de **dead timer** (standaard 40 seconden) gereset.
- Telt de dead timer af tot 0 zonder dat er een "hello" is ontvangen, dan wordt de neighbor verwijderd.
- De routers blijven LSA's delen als het netwerk verandert, zodat elke router een volledige en juiste kaart (LSDB) van het netwerk heeft.

## Samenvatting OSPF-neighbors

| Stap | Fase | States |
|------|------|--------|
| 1 | Neighbors worden | Down, Init, 2-Way (en eventueel DR/BDR-verkiezing) |
| 2 | LSA's uitwisselen | ExStart, Exchange, Loading |
| 3 | Klaar | Full |

## OSPF-berichttypes

| Type | Naam | Doel |
|------|------|------|
| 1 | Hello | Neighbors ontdekken en de adjacency onderhouden |
| 2 | Database Description (DBD) | Lijst van de LSA's in de LSDB samenvatten |
| 3 | Link State Request (LSR) | Een specifieke LSA opvragen |
| 4 | Link State Update (LSU) | LSA's versturen |
| 5 | Link State Acknowledgement (LSAck) | De ontvangst van een LSA bevestigen |

## Meer OSPF-configuratie

### OSPF direct op een interface activeren

```cisco
R1(config-if)# ip ospf 1 area 0
```

Het formaat is `ip ospf process-id area area`.

### Alle interfaces passive maken

```cisco
R1(config-router)# passive-interface default
```

Daarna kun je specifieke interfaces weer uit de passive-status halen:

```cisco
R1(config-router)# no passive-interface g0/0
```

Als je OSPF direct op interfaces activeert, ziet de uitvoer van `show ip protocols` er anders uit. Die interfaces staan onder "Routing on Interfaces Configured Explicitly (Area 0):".

### De OSPF LSDB tonen

```cisco
R1# show ip ospf database
```

## Onthoud

- OSPF-cost = reference bandwidth / interface bandwidth. Standaard reference bandwidth is 100 Mbps, waarbij alles vanaf FastEthernet cost 1 krijgt. Pas dit aan op alle routers met `auto-cost reference-bandwidth`.
- De totale cost naar een bestemming is de som van de cost van de uitgaande interfaces. Loopback = cost 1.
- Cost aanpassen kan met reference bandwidth, `ip ospf cost` (heeft voorrang) of `bandwidth` (niet aan te raden).
- Hello gaat naar 224.0.0.5, elke 10 seconden. Dead timer is 40 seconden. OSPF zit in IP-protocol 89.
- Volgorde van states: Down, Init, 2-Way, ExStart, Exchange, Loading, Full.
- De hogere RID wordt master in ExStart.
- DBD = lijst van LSA's, LSR = vragen, LSU = sturen, LSAck = bevestigen.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 27: OSPF (deel 2), uitleg](https://www.youtube.com/watch?v=VtzfTA21ht0)
- [Dag 27: lab, OSPF configureren (2)](https://www.youtube.com/watch?v=UEyQW-EcnY8)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
