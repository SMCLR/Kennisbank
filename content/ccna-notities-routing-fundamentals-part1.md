---
id: ccna-notitie-routing-fundamentals-part1
title: Routing fundamentals deel 1 - routing table en routes
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Wat routing is, hoe een router met een routing table de beste route voor een packet kiest en wat het verschil is tussen dynamic routing en static routing.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [routing, routing table, next-hop, static routing, dynamic routing]
tags: [ccna, cursusnotities, routing, router, routing table, next-hop, static routing, dynamic routing, WAN]
wp: [B1-K2-W1]
related: [ccna-notitie-static-routing-part2, ccna-notitie-dynamicrouting, ccna-notitie-life-of-a-packet, ccna-notitie-network-devices]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Routing is het proces waarmee routers bepalen welk pad IP-packets over een netwerk moeten nemen om hun bestemming te bereiken. In deze notitie leer je wat een routing table is, welke twee manieren er zijn om routes te leren en wat een route een router precies vertelt.

## Wat is routing?

**Routing** is het proces dat routers gebruiken om het pad te bepalen dat IP-packets over een netwerk moeten volgen.

- Routers slaan routes naar al hun bekende bestemmingen op in een **routing table**.
- Ontvangt een router een packet, dan zoekt hij in de routing table naar de beste route om dat packet door te sturen.

Switches sturen verkeer door **binnen** een LAN. Routers sturen verkeer door **tussen** LAN's.

## Twee manieren om routes te leren

Er zijn twee hoofdmethoden waarmee een router routes leert.

| Methode | Hoe werkt het? |
| --- | --- |
| Dynamic routing | Routers gebruiken dynamic routing protocols (bijvoorbeeld OSPF) om automatisch routinginformatie met elkaar te delen en zo hun routing table op te bouwen. |
| Static routing | Een netwerkbeheerder configureert de routes handmatig op de router. |

## Wat vertelt een route de router?

Een route vertelt de router een van de volgende dingen.

1. **Next-hop**: om een packet naar bestemming X te sturen, moet je het naar de next-hop Y sturen.
2. **Direct verbonden**: als de bestemming direct met de router is verbonden, stuur het packet dan rechtstreeks naar de bestemming.
3. **Eigen IP-adres**: als de bestemming het eigen IP-adres van de router is, ontvang het packet dan zelf en stuur het niet door.

```text
Bestemming            Actie
------------------------------------------------------------
192.168.4.0/24        stuur naar next-hop 192.168.12.2
192.168.1.0/24        direct verbonden, stuur rechtstreeks
192.168.1.1/32        mijn eigen adres, ontvang zelf
```

> [!INFO] De drie voorbeelden hierboven zijn illustratief. De bron toont de topologie en tabellen alleen als afbeeldingen.

## Route kiezen bij meerdere matches

Als meerdere routes in de routing table bij de bestemming passen, kiest de router de route met de **langste prefix** (de meest specifieke route, longest prefix match). Een route naar `192.168.1.0/24` wint dus van een route naar `192.168.0.0/16` voor een bestemming in `192.168.1.0/24`.

## WAN

Een **WAN** (Wide Area Network) is een netwerk dat zich over een groot geografisch gebied uitstrekt. Routers verbinden de LAN's op verschillende locaties met elkaar via WAN-verbindingen. In de voorbeeldtopologieën van de cursus liggen de LAN's van bijvoorbeeld verschillende kantoren dus achter routers die onderling via een WAN-verbinding gekoppeld zijn.

## Onthoud

- Routing = de weg bepalen die IP-packets nemen. Routers gebruiken daarvoor de routing table.
- Routes komen uit dynamic routing (protocollen zoals OSPF) of static routing (handmatig ingesteld).
- Een route wijst naar een next-hop, een direct verbonden netwerk of het eigen adres van de router.
- Bij meerdere matches wint de langste prefix.
- Switches werken binnen LAN's, routers tussen LAN's.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 11: Routing fundamentals, uitleg](https://www.youtube.com/watch?v=aHwAm8GYbn8)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
