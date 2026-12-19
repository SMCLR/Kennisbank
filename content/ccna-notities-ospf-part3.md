---
id: ccna-notitie-ospf-part3
title: "OSPF deel 3: netwerktypes, DR/BDR, serial interfaces en LSA-types"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: "Je leert de OSPF-netwerktypes broadcast en point-to-point, hoe DR en BDR worden gekozen, wat neighbor-vereisten zijn en welke LSA-types je moet kennen."
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: gevorderd
tech: [OSPF, DR, BDR, loopback, LSA]
tags: [ccna, cursusnotities, ospf, dr, bdr, network type, broadcast, point-to-point, loopback, serial, lsa type, adjacency]
wp: [B1-K2-W1]
related: [ccna-notitie-ospf-part1, ccna-notitie-ospf-part2, ccna-notitie-dynamicrouting, ccna-notitie-interfaces-and-cables]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

In dit deel leer je over loopback interfaces, de OSPF-netwerktypes, de verkiezing van DR en BDR, serial interfaces, de voorwaarden om OSPF-neighbor te worden en de LSA-types die voor de CCNA-certificering van belang zijn.

## Loopback interfaces

- Een loopback interface is een **virtuele** interface in de router.
- Hij staat altijd up/up, tenzij je hem handmatig uitschakelt.
- Hij hangt niet af van een fysieke interface.
- Hij levert dus een vast IP-adres waarmee je de router kunt bereiken of identificeren.

```cisco
R1(config)# interface loopback 0
R1(config-if)# ip address 1.1.1.1 255.255.255.255
```

## OSPF-netwerktypes

Het OSPF "network type" gaat over het soort verbinding tussen OSPF-neighbors (Ethernet enzovoort). Er zijn drie hoofdtypes:

| Netwerktype | Standaard ingeschakeld op |
|-------------|---------------------------|
| Broadcast | Ethernet- en FDDI-interfaces (Fiber Distributed Data Interface) |
| Point-to-point | PPP- (Point-to-Point) en HDLC-interfaces (High-Level Data Link Control) |
| Non-broadcast | Frame Relay- en X.25-interfaces |

> [!INFO] De CCNA-certificering richt zich op de types broadcast en point-to-point.

## OSPF broadcast-netwerktype

- Standaard ingeschakeld op Ethernet- en FDDI-interfaces.
- Routers ontdekken neighbors *dynamisch* door OSPF "hello"-berichten te sturen en te ontvangen via multicastadres 224.0.0.5.
- Op elk subnet moet een **DR (Designated Router)** en **BDR (Backup Designated Router)** worden gekozen. Zijn er geen OSPF-neighbors (bijvoorbeeld op interface G1/0 van R1), dan is er alleen een DR.
- Routers die geen DR of BDR zijn, worden **DROther**.

### DR/BDR-verkiezing

Volgorde van prioriteit:

1. Hoogste **OSPF interface priority**.
2. Hoogste **OSPF Router ID**.

De nummer 1 wordt de DR voor het subnet, de nummer 2 wordt de BDR.

> [!INFO] De standaard OSPF interface priority is **1** op alle interfaces.

Je past de priority van een interface aan met:

```cisco
R2(config-if)# ip ospf priority 255
```

> [!LET OP] Is de OSPF priority "0", dan kan de router geen DR of BDR worden voor het subnet.

De DR/BDR-verkiezing is **non-preemptive**. Zodra DR en BDR zijn gekozen, houden ze hun rol totdat OSPF wordt gereset, de interface uitvalt, OSPF wordt uitgeschakeld enzovoort.

### Adjacencies bij het broadcast-type

> [!LET OP] In het broadcast-netwerktype vormen routers alleen een **full OSPF adjacency** met de DR en de BDR van het segment.

- Routers wisselen dus alleen LSA's uit met de DR en BDR.
- DROthers wisselen **geen** LSA's met elkaar uit.
- Alle routers hebben toch dezelfde LSDB, maar zo wordt het aantal LSA's dat het netwerk overspoelt kleiner.
- Berichten naar de DR/BDR worden als multicast verstuurd naar **224.0.0.6**.
- De DR en BDR vormen een full adjacency met **alle** routers in het subnet.
- DROthers vormen een full adjacency **alleen** met de DR en BDR.

## OSPF point-to-point-netwerktype

- Standaard ingeschakeld op **serial** interfaces met **PPP**- en **HDLC**-encapsulation.
- Routers ontdekken neighbors dynamisch met "hello"-berichten via multicastadres 224.0.0.5.
- Er wordt **geen** DR en BDR gekozen.
- Deze encapsulations worden gebruikt voor point-to-point verbindingen. Een DR en BDR hebben daar dus geen zin. De twee routers vormen een full adjacency met elkaar.

## Serial interfaces (zijspoor)

- Eén kant van een serial verbinding werkt als **DCE** (Data Communications Equipment), de andere kant als **DTE** (Data Terminal Equipment).
- Alleen de DCE-kant hoeft de **clock rate** (snelheid) van de verbinding op te geven.
- Ethernet-interfaces gebruiken het `speed`-commando voor de snelheid, serial interfaces gebruiken het `clock rate`-commando.
- Verander je de encapsulation, dan moet die aan **beide** kanten overeenkomen, anders gaat de interface down.

### Samenvatting serial interfaces

- De standaard encapsulation is **HDLC**.
- PPP-encapsulation stel je in met:

```cisco
R1(config-if)# encapsulation ppp
```

- Eén kant is DCE, de andere DTE. Zo zie je welke kant wat is:

```cisco
R1# show controllers serial 1/0
```

- Op de DCE-kant moet je de clock rate instellen:

```cisco
R1(config-if)# clock rate 128000
```

## Het OSPF-netwerktype instellen

Je stelt het OSPF-netwerktype van een interface in met:

```cisco
R1(config-if)# ip ospf network point-to-point
```

Het formaat is `ip ospf network <network type>`. Zijn twee routers bijvoorbeeld direct met een Ethernet-link verbonden, dan is een DR/BDR niet nodig en kun je in dat geval het point-to-point-netwerktype instellen.

> [!LET OP] Niet alle netwerktypes werken op alle linktypes. Een serial link kan bijvoorbeeld niet het broadcast-netwerktype gebruiken.

Overzicht van de netwerktypes:

| Netwerktype | DR/BDR | Hello-timer | Dead-timer |
|-------------|--------|-------------|------------|
| Broadcast | Ja | 10 | 40 |
| Point-to-point | Nee | 10 | 40 |
| Non-broadcast | Ja | 30 | 120 |

> [!INFO] Standaard timers van het non-broadcast-netwerktype: Hello 30, Dead 120.

## Vereisten voor OSPF-neighbors en -adjacencies

1. Het **area-nummer** moet overeenkomen.
2. De interfaces moeten in hetzelfde **subnet** zitten.
3. Het OSPF-proces mag niet **shutdown** zijn.
4. De OSPF **Router ID** moet uniek zijn.
5. De **hello- en dead-timers** moeten overeenkomen.
6. De **authenticatie-instellingen** moeten overeenkomen.

Speciale vereisten:

7. De **IP MTU**-instellingen moeten overeenkomen.
   - IP MTU is de maximale grootte van een IP-pakket dat vanaf een interface kan worden verstuurd.
   - Komen de instellingen niet overeen, dan kunnen de routers nog wel OSPF-neighbors worden, maar OSPF werkt dan niet goed.
8. Het **OSPF-netwerktype** moet overeenkomen.
   - Het lijkt dan te werken, maar de neighbor verschijnt niet in de routeringsinformatie.

## OSPF LSA-types

- De OSPF LSDB bestaat uit LSA's.
- Er zijn 11 LSA-types, maar voor de CCNA-certificering zijn er maar 3 om te kennen:
  - Type 1 (Router LSA)
  - Type 2 (Network LSA)
  - Type 5 (AS External LSA)

| Type | Naam | Beschrijving |
|------|------|--------------|
| 1 | Router LSA | Elke OSPF-router maakt deze aan. Identificeert de router met zijn Router ID en toont de netwerken die zijn aangesloten op de OSPF-geactiveerde interfaces van de router. |
| 2 | Network LSA | Gemaakt door de DR van elk *multi-access* netwerk (bijvoorbeeld het broadcast-netwerktype). Toont de routers die op het multi-access netwerk zijn aangesloten. |
| 5 | AS-External LSA | Gemaakt door ASBR's om routes naar bestemmingen buiten het AS (OSPF-domein) te beschrijven. |

## Onthoud

- Een loopback interface is virtueel en staat altijd up/up, handig als vast IP-adres.
- Broadcast-type (Ethernet): DR en BDR worden gekozen op basis van de hoogste priority en daarna de hoogste Router ID. Standaard priority 1, priority 0 = nooit DR/BDR. De verkiezing is non-preemptive.
- Alleen met DR en BDR wordt een full adjacency gevormd. Verkeer naar de DR/BDR gaat via 224.0.0.6, hello via 224.0.0.5.
- Point-to-point-type (serial PPP/HDLC): geen DR/BDR.
- Serial: standaard HDLC, DCE heeft `clock rate` nodig, `show controllers` toont wie DCE is.
- Het netwerktype stel je in met `ip ospf network`. Non-broadcast heeft timers 30/120.
- Voor een neighbor moeten area, subnet, timers, authenticatie en netwerktype overeenkomen. De Router ID moet uniek zijn en het proces mag niet shutdown zijn. De MTU moet ook overeenkomen.
- LSA-types voor de CCNA: 1 (Router), 2 (Network), 5 (AS External).

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 28: OSPF (deel 3), uitleg](https://www.youtube.com/watch?v=3ew26ujkiDI)
- [Dag 28: lab, OSPF configureren (3)](https://www.youtube.com/watch?v=Goekjm3bK5o)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
