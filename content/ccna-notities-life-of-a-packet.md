---
id: ccna-notitie-life-of-a-packet
title: Life of a packet - hoe een packet door het netwerk reist
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Volg stap voor stap hoe een packet van een host via switches en routers naar een andere host gaat, en waarom de IP-adressen gelijk blijven terwijl de MAC-adressen per hop veranderen.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [MAC-adres, ARP, default gateway, encapsulatie, routing]
tags: [ccna, cursusnotities, packet, MAC address, ARP, default gateway, encapsulation, router, switch, frame]
wp: [B1-K2-W1]
related: [ccna-notitie-routing-fundamentals-part1, ccna-notitie-ethernet-lan-switching-part1, ccna-notitie-the-ipv4-header, ccna-notitie-osi-model-tcpsuite]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Deze notitie volgt een packet op zijn weg van de ene host naar de andere via switches en routers. Je ziet welke adressen er in de headers staan en welke daarvan onderweg veranderen.

> [!INFO] De bron bestaat grotendeels uit afbeeldingen van een stapsgewijs voorbeeld. De stappen hieronder beschrijven het principe dat die afbeeldingen laten zien.

## Twee belangrijke regels

- Elke interface van een netwerkapparaat heeft een **uniek MAC-adres**.
- In een **IP-header** staat het source-IP voor het destination-IP. In een **Ethernet-header** staat juist het destination-MAC voor het source-MAC.

```text
IP-header:        [ Source IP     | Destination IP  ]
Ethernet-header:  [ Destination MAC | Source MAC    ]
```

## Het scenario

```text
PC1 ---- SW1 ---- R1 ----(WAN)---- R2 ---- SW2 ---- PC2
   LAN A                                   LAN B
```

PC1 wil een packet naar PC2 sturen. PC1 en PC2 zitten in verschillende netwerken, dus het packet moet door de routers.

## Stap voor stap

1. **Lokaal of extern?** PC1 vergelijkt het destination-IP van PC2 met zijn eigen IP-adres en subnetmasker. PC2 zit in een ander netwerk, dus PC1 moet het packet naar zijn **default gateway** (R1) sturen.
2. **ARP voor de gateway.** PC1 kent het MAC-adres van R1 nog niet. Hij stuurt een ARP Request (broadcast) en R1 antwoordt met een ARP Reply met zijn MAC-adres.
3. **Encapsulatie.** PC1 bouwt het packet en kapselt het in een frame:
   - IP-header: source = IP van PC1, destination = IP van PC2.
   - Ethernet-header: source = MAC van PC1, destination = MAC van R1 (de gateway, niet PC2).
4. **SW1** ontvangt het frame, leert het source-MAC van PC1 in zijn MAC address table en stuurt het frame uit de poort waar R1 op zit.
5. **R1** ontvangt het frame, ziet dat het destination-MAC van hemzelf is en verwijdert de Ethernet-header (de-encapsulatie). Daarna zoekt R1 het destination-IP op in zijn routing table, verlaagt de TTL met 1 en bepaalt de next-hop en de uitgaande interface.
6. **Opnieuw inkapselen.** R1 maakt een nieuwe Ethernet-header voor het volgende segment. Het source-MAC is nu het MAC-adres van de uitgaande interface van R1 en het destination-MAC is dat van de next-hop (R2). Daarvoor gebruikt R1 zo nodig ARP.
7. **R2** herhaalt dit. Het destination-IP is een direct verbonden netwerk (LAN B), dus R2 gebruikt ARP om het MAC-adres van PC2 te vinden en maakt een Ethernet-header met source = MAC van R2, destination = MAC van PC2.
8. **SW2** stuurt het frame naar PC2.
9. **PC2** ziet dat het destination-MAC en destination-IP van hemzelf zijn en verwerkt het packet.

## Wat verandert er en wat niet?

| Onderdeel | Verandert per hop? |
| --- | --- |
| Source IP | Nee |
| Destination IP | Nee |
| Source MAC | Ja, wordt het MAC van de zendende interface |
| Destination MAC | Ja, wordt het MAC van de volgende hop |
| TTL | Ja, elke router verlaagt hem met 1 |

> [!LET OP] Het source- en destination-IP veranderen niet wanneer een host een packet naar een andere host stuurt, ook al passen routers de Ethernet-header (source- en destination-MAC) onderweg aan.

## Onthoud

- Elke interface heeft een uniek MAC-adres.
- IP-header, source voor destination. Ethernet-header, destination voor source.
- Voor een extern netwerk stuurt een host het frame naar de default gateway en gebruikt hij daarvoor het MAC-adres van de gateway, ontdekt via ARP.
- Elke router verwijdert de Ethernet-header, zoekt de route op en bouwt een nieuwe Ethernet-header.
- IP-adressen blijven gelijk van host tot host, MAC-adressen veranderen per hop.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 12: Life of a Packet, uitleg](https://www.youtube.com/watch?v=4YrYV2io3as)
- [Dag 12: lab, life of a packet](https://www.youtube.com/watch?v=bfsEqDeHbpI)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
