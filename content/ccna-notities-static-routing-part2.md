---
id: ccna-notitie-static-routing-part2
title: Static routing deel 2 - static routes en default route
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Leer static routes configureren met een next-hop of exit-interface, een default route instellen en de routing table controleren op een Cisco router.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [ip route, static route, default route, next-hop, exit-interface]
tags: [ccna, cursusnotities, static routing, ip route, default route, next-hop, exit-interface, show ip route]
wp: [B1-K2-W1]
related: [ccna-notitie-routing-fundamentals-part1, ccna-notitie-dynamicrouting, ccna-notitie-life-of-a-packet, ccna-notitie-intro-to-cli]
rights: Global Configuration (configure terminal)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Een router kent standaard alleen de netwerken waar hij direct op is aangesloten. Voor alle andere netwerken heeft hij een route nodig. Bij static routing voeg je die routes zelf handmatig toe. In deze notitie zie je hoe dat werkt met een next-hop, met een exit-interface en met een default route.

> [!INFO] De bron bestaat voor dit onderwerp alleen uit afbeeldingen. Het voorbeeld hieronder is een illustratie van de aanpak uit de cursus, met eigen adressen.

## Herhaling

- Switches sturen verkeer door **binnen** LAN's.
- Routers sturen verkeer door **tussen** LAN's.
- Een **WAN** (Wide Area Network) is een netwerk dat over een groot gebied is verspreid.

## Voorbeeldtopologie

```text
192.168.1.0/24          192.168.12.0/24          192.168.23.0/24          192.168.3.0/24
 (LAN van R1)                                                              (LAN van R3)
PC1 --- [Gi0/0] R1 [Gi0/1] --- [Gi0/0] R2 [Gi0/1] --- [Gi0/0] R3 [Gi0/1] --- PC3
                                         |
                                       [Gi0/2]
                                         |
                                  192.168.2.0/24 (LAN van R2)

R1: Gi0/0 = 192.168.1.1/24   Gi0/1 = 192.168.12.1/24
R2: Gi0/0 = 192.168.12.2/24  Gi0/1 = 192.168.23.2/24  Gi0/2 = 192.168.2.1/24
R3: Gi0/0 = 192.168.23.3/24  Gi0/1 = 192.168.3.1/24
```

R1 kent alleen `192.168.1.0/24` en `192.168.12.0/24`, omdat die direct verbonden zijn. De netwerken `192.168.2.0/24`, `192.168.23.0/24` en `192.168.3.0/24` moet je met static routes toevoegen.

## Static routes

Een static route wordt handmatig op de router geconfigureerd. Een route heeft minimaal een bestemmingsnetwerk (met subnetmasker) en een manier om dat netwerk te bereiken (next-hop of exit-interface).

## Static route met next-hop configureren

Syntax:

```cisco
R1(config)# ip route <bestemmingsnetwerk> <subnetmasker> <next-hop-ip>
```

Voorbeelden op R1:

```cisco
R1(config)# ip route 192.168.2.0 255.255.255.0 192.168.12.2
R1(config)# ip route 192.168.23.0 255.255.255.0 192.168.12.2
R1(config)# ip route 192.168.3.0 255.255.255.0 192.168.12.2
```

Alle drie de routes gebruiken R2 (`192.168.12.2`) als next-hop, want R1 bereikt de rest van het netwerk via R2.

### Controleren

```cisco
R1# show ip route
```

```text
Codes: L - local, C - connected, S - static, ...

C    192.168.1.0/24 is directly connected, GigabitEthernet0/0
L    192.168.1.1/32 is directly connected, GigabitEthernet0/0
C    192.168.12.0/24 is directly connected, GigabitEthernet0/1
L    192.168.12.1/32 is directly connected, GigabitEthernet0/1
S    192.168.2.0/24 [1/0] via 192.168.12.2
S    192.168.3.0/24 [1/0] via 192.168.12.2
S    192.168.23.0/24 [1/0] via 192.168.12.2
```

| Code | Betekenis |
| --- | --- |
| C | Connected, direct verbonden netwerk |
| L | Local, het eigen IP-adres van de interface (/32) |
| S | Static, handmatig geconfigureerde route |
| S* | Static default route (candidate default) |

Het getal `[1/0]` bestaat uit de **administrative distance** (1 voor een static route) en de **metric** (0).

> [!LET OP] Routing werkt in twee richtingen. R3 en R2 hebben ook routes terug naar `192.168.1.0/24` nodig, anders komt het antwoord nooit terug bij PC1.

## Static route met exit-interface

In plaats van een next-hop-IP kun je ook de uitgaande interface opgeven.

```cisco
R1(config)# ip route 192.168.2.0 255.255.255.0 GigabitEthernet0/1
```

In de routing table verschijnt dan:

```text
S    192.168.2.0/24 is directly connected, GigabitEthernet0/1
```

Op een point-to-point-verbinding werkt dit prima. Op een Ethernet-interface moet de router het MAC-adres van de bestemming via ARP achterhalen en doet dat voor elk bestemmings-IP apart, wat niet efficient is. Daarom bestaat er ook een **fully specified static route**, waarbij je zowel de exit-interface als de next-hop opgeeft.

```cisco
R1(config)# ip route 192.168.2.0 255.255.255.0 GigabitEthernet0/1 192.168.12.2
```

## Default route

Een **default route** is een route naar `0.0.0.0/0`. Hij past bij elk IP-adres en wordt gebruikt als er geen specifiekere route is (de langste prefix wint altijd). Een default route wordt vaak gebruikt op een router die naar het internet leidt.

```cisco
R1(config)# ip route 0.0.0.0 0.0.0.0 192.168.12.2
```

In de routing table staat de default route met een sterretje:

```text
Gateway of last resort is 192.168.12.2 to network 0.0.0.0

S*   0.0.0.0/0 [1/0] via 192.168.12.2
```

## Onthoud

- Een router kent standaard alleen zijn direct verbonden netwerken (codes `C` en `L`).
- Static route met next-hop: `ip route <netwerk> <masker> <next-hop-ip>`.
- Static route met exit-interface: `ip route <netwerk> <masker> <interface>`.
- Een fully specified route bevat zowel interface als next-hop.
- De default route is `ip route 0.0.0.0 0.0.0.0 <next-hop>` en verschijnt als `S*`.
- Een static route heeft administrative distance 1.
- Controleer routes altijd met `show ip route` en denk aan de route terug.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 11: Statische routing, uitleg](https://www.youtube.com/watch?v=YCv4-_sMvYE)
- [Dag 11: lab, statische routes configureren](https://www.youtube.com/watch?v=XHxOtIav2k8)
- [Dag 11: lab, statische routes troubleshooten](https://www.youtube.com/watch?v=3z8YGEVFTiA)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
