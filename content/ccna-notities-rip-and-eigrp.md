---
id: ccna-notitie-rip-and-eigrp
title: "RIP en EIGRP: distance vector routingprotocollen"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: "Je leert hoe RIP en EIGRP werken, hoe je ze configureert (network, passive-interface, wildcard mask) en hoe EIGRP zijn metric en load balancing bepaalt."
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [RIP, EIGRP, wildcard mask, feasible successor, variance]
tags: [ccna, cursusnotities, rip, eigrp, distance vector, wildcard mask, passive-interface, feasible distance, successor, variance, load balancing]
wp: [B1-K2-W1]
related: [ccna-notitie-dynamicrouting, ccna-notitie-ospf-part1, ccna-notitie-static-routing-part2, ccna-notitie-routing-fundamentals-part1]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

RIP en EIGRP zijn beide IGP's (Interior Gateway Protocols) van het type distance vector. Ze gebruiken "routing by rumor" om routes te leren en te delen. In deze notitie zie je hoe ze werken, hoe je ze configureert en hoe EIGRP zijn metric berekent.

## Routing Information Protocol (RIP)

- RIP is een industriestandaard.
- Het is een distance vector IGP en gebruikt routing-by-rumor logica om routes te leren en te delen.
- De metric is **hop count** (één router = één hop). Bandwidth speelt geen rol.
- Het maximum is **15 hops**. Alles daarboven wordt als onbereikbaar gezien.
- Er zijn drie versies:
  - RIPv1 en RIPv2 voor IPv4;
  - RIPng (RIP Next Generation) voor IPv6.
- RIP gebruikt twee berichttypes:
  - **Request**: vraagt RIP-enabled neighbor routers om hun routetabel te sturen;
  - **Response**: stuurt de routetabel van de lokale router naar neighbor routers.

> [!INFO] Standaard delen RIP-enabled routers hun routetabel elke 30 seconden.

### RIPv1 en RIPv2

**RIPv1**

- Adverteert alleen *classful* adressen (Class A, B, C).
- Ondersteunt geen VLSM en geen CIDR.
- Neemt geen subnetmasker op in de advertenties (Response-berichten). Voorbeelden:
  - 10.1.1.0/24 wordt 10.0.0.0 (Class A, dus /8 aangenomen);
  - 172.16.192.0/18 wordt 172.16.0.0 (Class B, dus /16 aangenomen);
  - 192.168.1.40/30 wordt 192.168.1.0 (Class C, dus /24 aangenomen).
- Berichten worden **broadcast** naar 255.255.255.255.

**RIPv2**

- Ondersteunt VLSM en CIDR.
- Neemt wel subnetmasker-informatie op in de advertenties.
- Berichten worden **multicast** naar **224.0.0.9**.
  - Broadcastberichten worden afgeleverd bij alle apparaten op het lokale netwerk.
  - Multicastberichten worden alleen afgeleverd bij apparaten die zich bij die specifieke *multicast group* hebben aangesloten.

## RIP configureren

Een typische RIP-configuratie op R1:

```cisco
R1(config)# router rip
R1(config-router)# version 2
R1(config-router)# no auto-summary
R1(config-router)# network 10.0.0.0
R1(config-router)# network 172.16.0.0
```

Het **network**-commando zegt tegen de router:

- zoek interfaces met een IP-adres dat in het opgegeven bereik valt;
- activeer RIP op de interfaces die in dat bereik vallen;
- vorm adjacencies met aangesloten RIP-neighbors;
- adverteer het **netwerkprefix van de interface** (NIET het prefix uit het network-commando).

De network-commando's van OSPF en EIGRP werken op dezelfde manier.

Omdat het RIP network-commando *classful* is, wordt het automatisch omgezet naar een classful netwerk:

- 10.0.0.0 wordt gezien als 10.0.0.0/8.
- R1 zoekt interfaces met een IP-adres binnen 10.0.0.0/8. Omdat het /8 is, hoeven alleen de eerste 8 bits te kloppen.
- 10.0.12.1 en 10.0.13.1 passen allebei, dus RIP wordt geactiveerd op G0/0 en G0/1.
- R1 vormt adjacencies met zijn neighbors R2 en R3.
- R1 adverteert 10.0.12.0/30 en 10.0.13.0/30 (NIET 10.0.0.0/8) aan zijn RIP-neighbors.

Voor het tweede network-commando geldt:

- 172.16.0.0 wordt gezien als 172.16.0.0/16.
- R1 zoekt interfaces die bij 172.16.0.0/16 passen.
- 172.16.1.14 past, dus RIP wordt geactiveerd op G2/0.
- Er zijn geen RIP-neighbors op G2/0, dus er komen geen nieuwe adjacencies.
- R1 blijft toch advertenties uit G2/0 sturen. Dat is onnodig verkeer, dus G2/0 moet een **passive interface** worden.

### passive-interface

```cisco
R1(config-router)# passive-interface g2/0
```

- Het commando zegt tegen de router dat hij geen RIP-advertenties meer uit de opgegeven interface (G2/0) mag sturen.
- De router blijft wel het netwerkprefix van die interface (172.16.1.0/28) adverteren aan zijn RIP-neighbors (R2, R3).
- Gebruik dit commando altijd op interfaces zonder RIP-neighbors.
- EIGRP en OSPF hebben dezelfde passive-interfacefunctie met hetzelfde commando.

## Een default route adverteren in RIP

Stel dat R1 een default route naar het internet heeft (bijvoorbeeld via een ISP-router). Je configureert die als static route:

```cisco
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.2
```

Om die default route te delen met de RIP-neighbors van R1 gebruik je dit commando:

```cisco
R1(config-router)# default-information originate
```

Bij de neighbors verschijnt de route dan als RIP-route naar 0.0.0.0/0.

RIP kijkt niet naar de snelheid van interfaces, alleen naar het aantal hops (de AD van RIP is 120). Hebben twee paden hetzelfde aantal hops, dan verschijnen beide paden in de default route (Gateway of Last Resort).

## show ip protocols (RIP)

```cisco
R1# show ip protocols
```

De uitvoer toont onder andere de RIP-versie, de timers, de netwerken waarvoor RIP is geactiveerd, de passive interfaces en de neighbors (routing information sources).

- **Maximum path: 4** is de standaardwaarde (aantal ECMP-paden). Je past dit aan met:

```cisco
R1(config-router)# maximum-paths 8
```

- **Distance** (AD) is standaard 120. Je past dit aan met:

```cisco
R1(config-router)# distance 85
```

## Enhanced Interior Gateway Routing Protocol (EIGRP)

- EIGRP is een distance vector IGP.
- Het was Cisco proprietary, maar Cisco heeft het openbaar gemaakt zodat andere fabrikanten het ook kunnen implementeren.
- Het wordt gezien als een "advanced" of "hybrid" distance vector routingprotocol.
- Het reageert veel sneller op veranderingen in het netwerk dan RIP.
- Het kent de limiet van 15 hops van RIP niet.
- Het verstuurt berichten via multicastadres **224.0.0.10** (onthoud dit getal).
- Het is het **enige** IGP dat **unequal-cost** load balancing kan doen. Standaard doet EIGRP net als RIP ECMP load balancing over 4 paden.

## EIGRP configureren

Een typische configuratie:

```cisco
R1(config)# router eigrp 1
R1(config-router)# no auto-summary
R1(config-router)# network 10.0.0.0 0.0.255.255
R1(config-router)# network 172.16.1.0 0.0.0.15
R1(config-router)# passive-interface g2/0
```

Let op bij `router eigrp <Autonomous System number>`:

- Het AS-nummer **moet overeenkomen** tussen routers, anders vormen ze geen adjacency en delen ze geen routeinformatie.
- Auto-summary staat, afhankelijk van router en IOS-versie, standaard aan of uit. Staat het aan, zet het dan uit.
- Het **network**-commando gaat uit van een classful adres als je het subnetmasker niet opgeeft.
- EIGRP gebruikt een *wildcard mask* in plaats van een gewoon subnetmasker.

### Wildcard mask

Een wildcard mask is een "omgekeerd" subnetmasker:

- Alle 1-bits in het subnetmasker zijn 0 in het bijbehorende wildcard mask.
- Alle 0-bits in het subnetmasker zijn 1 in het bijbehorende wildcard mask.

| Prefix | Subnetmasker | Wildcard mask |
|--------|--------------|---------------|
| /8 | 255.0.0.0 | 0.255.255.255 |
| /16 | 255.255.0.0 | 0.0.255.255 |
| /24 | 255.255.255.0 | 0.0.0.255 |
| /28 | 255.255.255.240 | 0.0.0.15 |
| /30 | 255.255.255.252 | 0.0.0.3 |

- Een **0** in het wildcard mask betekent: deze bits moeten overeenkomen.
- Een **1** in het wildcard mask betekent: deze bits hoeven niet overeen te komen.

## show ip protocols (EIGRP)

```cisco
R1# show ip protocols
```

De uitvoer toont onder andere het AS-nummer, de K-waarden, de maximum paths, de netwerken en de **Router ID**.

**Router ID**, volgorde van prioriteit:

1. Handmatige configuratie.
2. Hoogste IP-adres op een loopback interface.
3. Hoogste IP-adres op een fysieke interface.

**Distance** (AD): EIGRP heeft twee waarden.

- Internal = **90**
- External = **170**

> [!LET OP] Onthoud deze waarden.

## show ip route (EIGRP)

EIGRP-routes staan in de routetabel met de letter D. Let op de grote metric-getallen, ook op kleine netwerken. Dat is een nadeel van EIGRP.

```text
D    192.168.4.0/24 [90/30720] via 10.0.12.2, 00:05:12, GigabitEthernet0/0
```

## EIGRP metric

- Standaard gebruikt EIGRP **bandwidth** en **delay** om de metric te berekenen.
- De standaard "K"-waarden zijn: K1 = 1, K2 = 0, K3 = 1, K4 = 0, K5 = 0.

> [!INFO] Vereenvoudigde berekening: metric = bandwidth (van de langzaamste link) + delay (van alle links).

## EIGRP-terminologie

- **Feasible Distance (FD)**: de metric van deze router naar de bestemming van de route.
- **Reported Distance (RD)**, ook wel **Advertised Distance** genoemd: de metric van de neighbor naar de bestemming van de route.
- **Successor**: de route met de laagste metric naar de bestemming (de beste route).
- **Feasible Successor**: een alternatieve route naar de bestemming (niet de beste) die voldoet aan de *feasibility condition*.

> [!INFO] **Feasibility condition**: een route is een Feasible Successor als zijn **Reported Distance lager is dan de Feasible Distance** van de Successor-route.

## EIGRP unequal-cost load balancing

Je stelt de variance in met:

```cisco
R1(config-router)# maximum-paths 4
R1(config-router)# variance 2
```

- "Maximum metric variance 1" is de standaardwaarde. Variance 1 betekent dat alleen ECMP (Equal-Cost Multiple Path) load balancing wordt gedaan.
- Bij variance 2 kunnen *feasible successor* routes met een FD tot 2x de FD van de *successor*-route worden gebruikt voor load balancing.

> [!LET OP] EIGRP doet unequal-cost load balancing alleen over *feasible successor* routes. Voldoet een route niet aan de *feasibility condition*, dan wordt hij NOOIT gekozen voor load balancing, ongeacht de **variance**.

## Onthoud

- RIP: distance vector, hop count, max 15 hops, update elke 30 seconden, AD 120, RIPv2 multicast naar 224.0.0.9, RIPv1 broadcast.
- RIPv1 kent geen VLSM/CIDR en stuurt geen masker mee. RIPv2 wel.
- Het network-commando activeert het protocol op passende interfaces en adverteert het prefix van de interface.
- Gebruik `passive-interface` op interfaces zonder neighbors.
- EIGRP: advanced distance vector, multicast 224.0.0.10, AD 90 (internal) en 170 (external), het AS-nummer moet overeenkomen.
- EIGRP gebruikt een wildcard mask. 0 = moet overeenkomen, 1 = hoeft niet.
- EIGRP-metric: standaard bandwidth en delay (K1 = 1, K3 = 1).
- Successor = beste route. Feasible Successor = reserveroute met RD lager dan FD van de Successor.
- Alleen EIGRP kan unequal-cost load balancing, en alleen over feasible successors via `variance`.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 25: RIP en EIGRP, uitleg](https://www.youtube.com/watch?v=N8PiZDld6Zc)
- [Dag 25: lab, EIGRP configureren](https://www.youtube.com/watch?v=ffnJ5oBIObY)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
