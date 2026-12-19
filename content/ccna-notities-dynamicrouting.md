---
id: ccna-notitie-dynamicrouting
title: "Dynamic routing: protocollen, metrics en Administrative Distance"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: "Je leert hoe dynamic routing werkt, het verschil tussen IGP en EGP, distance vector en link state, en hoe metric en Administrative Distance de beste route bepalen."
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [dynamic routing, IGP, metric, Administrative Distance, ECMP]
tags: [ccna, cursusnotities, dynamic routing, dynamisch routeren, IGP, EGP, distance vector, link state, metric, administrative distance, floating static route]
wp: [B1-K2-W1]
related: [ccna-notitie-routing-fundamentals-part1, ccna-notitie-static-routing-part2, ccna-notitie-rip-and-eigrp, ccna-notitie-ospf-part1]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Bij dynamic routing stel je op een router een routingprotocol in en laat je de router zelf de beste routes naar bestemmingsnetwerken zoeken. Het werkt op Layer 3 en is niet vast: het past zich aan veranderingen in het netwerk aan.

Deze notitie legt uit hoe dat werkt, welke soorten protocollen er zijn en hoe een router kiest als hij meerdere routes naar dezelfde bestemming kent.

## Network routes en host routes

- Een **network route** is een route naar een netwerk of subnet (maskerlengte kleiner dan /32).
- Een **host route** is een route naar één specifieke host (masker /32).

Voorbeeld: in de topologie uit de les zijn 10.0.12.0/30 en 10.0.13.0/30 network routes. 10.0.12.1/32 en 10.0.13.1/32 zijn host routes. Beide soorten werden automatisch toegevoegd voor de interfaces G0/0 en G1/0 van R1.

## Hoe werkt dynamic routing?

Voorbeeld met vier routers (R1 tot en met R4):

- R4 adverteert (kondigt aan) zijn netwerk aan R2.
- R2 adverteert het door aan R1.
- R1 adverteert het door aan R3.
- Alle routers voegen de network route naar R4 toe aan hun routetabel.

Als de route kapotgaat, wordt de route dynamisch uit de routetabel verwijderd. R1 haalt dan bijvoorbeeld de route naar R4 uit zijn tabel.

Bij **static routing** is dat anders. Een router die uitvalt, krijgt nog steeds verkeer toegestuurd, want de routetabellen veranderen niet. R1 heeft een static route naar R4 en stuurt verkeer voor dat netwerk door, ongeacht de status van R4.

Dynamic routing is goed, maar je hebt nog steeds redundantie nodig. Daarom voeg je een extra verbinding toe tussen R3 en R4:

- Er komt een tweede dynamische route naar R4, van R1 via R3. De routetabel wordt netjes bijgewerkt.
- Valt de route via R2 naar interface G0/0 van R4 uit, dan loopt het verkeer automatisch via R3.
- De route via R2 heeft de voorkeur boven die via R3 vanwege de **cost** (kosten). Dit lijkt op hoe Spanning Tree werkt bij switches.

## Dynamic routing protocols

- Routers gebruiken dynamic routing protocols om informatie over de routes die ze kennen te adverteren aan andere routers.
- Ze vormen **adjacencies**, ook wel neighbor relationships of neighborships genoemd, met aangrenzende routers om die informatie uit te wisselen.
- Leert een router meerdere routes naar dezelfde bestemming, dan bepaalt hij welke route superieur is en zet die in de routetabel. Hij gebruikt daarvoor de **metric** van de route: een lagere metric is beter.

## Soorten dynamic routing protocols

Er zijn twee hoofdcategorieën:

| Type | Betekenis | Gebruik |
|------|-----------|---------|
| IGP | Interior Gateway Protocol | Routes delen binnen één autonomous system (AS), dat is één organisatie, bijvoorbeeld een bedrijf |
| EGP | Exterior Gateway Protocol | Routes delen tussen verschillende autonomous systems |

Bij de IGP- en EGP-protocollen horen verschillende algoritmen:

| Protocol | Algoritme | Type |
|----------|-----------|------|
| RIP | Distance vector | IGP |
| EIGRP | Advanced distance vector | IGP |
| OSPF | Link state | IGP |
| IS-IS | Link state | IGP |
| BGP | Path vector | EGP |

> [!LET OP] Je moet voor de CCNA-certificering uit je hoofd weten welk algoritme bij welk protocol hoort.

## Distance vector routing protocols

- Ze heten distance vector omdat routers alleen de **distance** (de metric) en de **vector** (de richting, dus de next-hop router) van elke route leren.
- Distance vector protocols zijn ouder dan link state protocols. Vroege voorbeelden zijn RIPv1 en Cisco's IGRP (later vernieuwd tot EIGRP).
- Ze sturen aan hun direct verbonden neighbors:
  - de bestemmingsnetwerken die ze kennen;
  - hun metric om die bestemmingsnetwerken te bereiken.
- Deze manier van routes delen heet vaak **routing by rumor**. De router kent het netwerk voorbij zijn neighbors niet en weet alleen wat die neighbors hem vertellen.

## Metrics van dynamic routing protocols

De routetabel van een router bevat de beste route naar elk bestemmingsnetwerk dat hij kent. Als een router via een dynamic routing protocol twee verschillende routes naar dezelfde bestemming leert, bepaalt de **metric** welke de beste is. Een lagere metric is beter, net als bij STP.

Elk routingprotocol gebruikt een eigen metric:

| Protocol | Metric |
|----------|--------|
| RIP | Hop count (aantal routers onderweg) |
| EIGRP | Bandwidth en delay (standaard) |
| OSPF | Cost, gebaseerd op bandwidth |
| IS-IS | Cost (wordt niet in detail behandeld) |

Voorbeeld uit de les: de gekozen route loopt via R2 G1/0 en R4 G0/0 (GigabitEthernet), omdat de cost van de route via R3 F2/0 en R4 F2/0 (FastEthernet) hoger is.

Wat als beide verbindingen GigabitEthernet zijn en dus dezelfde metric hebben? Dan komen beide routes in de routetabel.

> [!INFO] Leert een router via hetzelfde routingprotocol twee of meer routes naar dezelfde bestemming (zelfde netwerkadres, zelfde subnetmasker) met dezelfde metric, dan komen ze alle in de routetabel. Het verkeer wordt over beide routes **load-balanced**.

In de routetabel ziet dat er zo uit (schematisch):

```text
O    192.168.4.0/24 [110/3] via 10.0.12.2
                    [110/3] via 10.0.13.2
```

- De "O" naast de routes betekent OSPF.
- In `[110/3]` is de 3 de metric.
- De 110 is de Administrative Distance (zie verderop).

Omdat beide routes dezelfde metric hebben, heet dit **ECMP** (Equal Cost Multi-Path). ECMP kan ook met static routes, maar die gebruiken geen metric.

### Voorbeeld van verschillende metrics

In een topologie waarin R1 twee routes naar een bestemming heeft:

- Met RIP komen beide routes in de routetabel van R1 (het aantal hops is gelijk).
- Met OSPF komt alleen de route R1 > R2 > R4 in de routetabel, vanwege de totale cost van elke link.

Beide metrics willen hetzelfde bereiken: de router de beste route naar de bestemming laten kiezen.

## Administrative Distance (AD)

- In de meeste gevallen gebruikt een bedrijf maar één IGP, meestal OSPF of EIGRP.
- In zeldzame gevallen worden er twee gebruikt. Bijvoorbeeld als twee bedrijven hun netwerken koppelen om informatie te delen.
- De metric vergelijkt routes die via **hetzelfde** routingprotocol zijn geleerd.
- Verschillende protocollen gebruiken totaal verschillende metrics, dus die zijn onderling niet te vergelijken. Een OSPF-route naar 192.168.4.0/24 kan metric 30 hebben, terwijl een EIGRP-route naar dezelfde bestemming metric 33280 heeft. Welke is beter?
- De **Administrative Distance (AD)** bepaalt welk routingprotocol de voorkeur heeft. Een lagere AD heeft de voorkeur en betekent dat het protocol als betrouwbaarder wordt gezien (kiest waarschijnlijk betere routes).

### AD-waarden

Gebruik flashcards om deze waarden te onthouden.

| Routebron | AD |
|-----------|----|
| Directly connected | 0 |
| Static route | 1 |
| EIGRP summary route | 5 |
| eBGP | 20 |
| EIGRP (internal) | 90 |
| IGRP | 100 |
| OSPF | 110 |
| IS-IS | 115 |
| RIP | 120 |
| EIGRP (external) | 170 |
| iBGP | 200 |
| Unusable | 255 |

> [!LET OP] Bij een AD van 255 vertrouwt de router de bron van de route niet en zet hij de route niet in de routetabel.

### Hoe AD en metric samenwerken

De metric vergelijkt routes uit hetzelfde routingprotocol. Maar voordat metrics worden vergeleken, kiest de router eerst op basis van AD. De beste route is dan bijvoorbeeld: "next hop 192.168.3.1, geleerd via OSPF (lagere AD dan RIP), metric 10".

Je kunt de AD van een routingprotocol veranderen (dat zie je bij de OSPF-configuratie). Je kunt ook de AD van een static route veranderen, door de AD als laatste getal achter het static route-commando te zetten:

```cisco
R1(config)# ip route 192.168.4.0 255.255.255.0 10.0.13.2 130
```

## Floating static routes

- Door de AD van een static route te veranderen kun je hem minder voorkeur geven dan routes die via een dynamic routing protocol naar dezelfde bestemming zijn geleerd. Zorg dat de AD **hoger** is dan de AD van het routingprotocol.
- Zo'n route heet een **floating static route**.
- De route is inactief (niet in de routetabel) zolang de route van het dynamic routing protocol bestaat.
- Verdwijnt die route, dan wordt de floating static route actief. Bijvoorbeeld als de remote router de route niet meer adverteert, of als een interfacestoring ervoor zorgt dat de adjacency met een neighbor verloren gaat.

## Link state routing protocols

- Bij een link state routing protocol maakt elke router een "connectivity map" (verbindingskaart) van het netwerk.
- Elke router adverteert daarvoor informatie over zijn interfaces (aangesloten netwerken) aan zijn neighbors. Die advertenties worden doorgegeven aan de andere routers, tot alle routers in het netwerk dezelfde kaart hebben.
- Elke router gebruikt die kaart zelfstandig om de beste routes naar elke bestemming te berekenen.
- Link state protocols gebruiken meer resources (CPU) van de router, omdat er meer informatie wordt gedeeld.
- Ze reageren meestal sneller op veranderingen in het netwerk dan distance vector protocols.

## Onthoud

- Dynamic routing laat routers zelf de beste route zoeken en past zich aan veranderingen aan. Static routing doet dat niet.
- Een network route heeft een masker kleiner dan /32, een host route heeft /32.
- IGP werkt binnen één AS, EGP tussen autonomous systems.
- RIP is distance vector, EIGRP is advanced distance vector, OSPF en IS-IS zijn link state, BGP is path vector.
- Metric (lager is beter) vergelijkt routes binnen hetzelfde protocol. Elk protocol heeft een eigen metric.
- Routes met dezelfde metric via hetzelfde protocol worden allemaal geïnstalleerd (ECMP, load balancing).
- AD bepaalt welk protocol voorrang krijgt. Lager is beter, 255 betekent "niet gebruiken". Onthoud: OSPF 110, RIP 120, EIGRP 90 (internal) en 170 (external), static 1, connected 0.
- Een floating static route heeft een hogere AD dan het routingprotocol en dient als back-up.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 24: Dynamische routering, uitleg](https://www.youtube.com/watch?v=xSTgb8JLkvs)
- [Dag 24: lab, zwevende statische routes](https://www.youtube.com/watch?v=KuKC0G3LZc8)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
