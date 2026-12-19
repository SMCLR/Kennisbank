---
id: ccna-notitie-the-ipv4-header
title: De IPv4-header - alle velden uitgelegd
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Overzicht van alle velden in de IPv4-header, van Version en IHL tot TTL, Protocol en Options, met hun grootte in bits en wat elk veld doet bij routing.
kind: reference
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [IPv4, header, TTL, fragmentatie, MTU]
tags: [ccna, cursusnotities, IPv4, header, TTL, MTU, fragmentation, checksum, DSCP, routing]
wp: [B1-K2-W1]
related: [ccna-notitie-ipv4-addressing-part1, ccna-notitie-osi-model-tcpsuite, ccna-notitie-routing-fundamentals-part1, ccna-notitie-tcp-and-udp]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

De IPv4-header wordt op Layer 3 gebruikt om data te versturen tussen apparaten op verschillende netwerken, zelfs aan de andere kant van de wereld via het internet. Dat heet **routing**. De IPv4-header encapsuleert een TCP- of UDP-segment. Het resultaat is een **packet**.

```text
[ Ethernet header | IPv4 header | TCP/UDP segment (header + data) | Ethernet trailer ]
                    \_______ packet (Layer 3) _______/
```

## De velden van de IPv4-header

De header bestaat uit de volgende velden. De afbeelding in de bron toont ze in deze volgorde, 32 bits breed per rij.

| Veld | Aantal bits |
| --- | --- |
| Version | 4 |
| IHL | 4 |
| DSCP | 6 |
| ECN | 2 |
| Total Length | 16 |
| Identification | 16 |
| Flags | 3 |
| Fragment Offset | 13 |
| Time to Live | 8 |
| Protocol | 8 |
| Header Checksum | 16 |
| Source Address | 32 |
| Destination Address | 32 |
| Options | maximaal 320 |

## Version

- Lengte: 4 bits.
- Geeft aan welke IP-versie wordt gebruikt (IPv4 of IPv6).
  - IPv4 = `0100` binair (decimaal 4)
  - IPv6 = `0110` binair (decimaal 6)

## Internet Header Length (IHL)

- Lengte: 4 bits.
- Het laatste veld van de header (Options) heeft een variabele lengte. Daarom is dit veld nodig om de totale lengte van de header aan te geven.
- De lengte staat in stappen van **4 bytes**.
- Minimumwaarde is 5 (5 x 4 bytes = 20 bytes), met een leeg Options-veld.
- Maximumwaarde is 15 (15 x 4 bytes = 60 bytes).

> [!INFO] Minimale IPv4-headerlengte = 20 bytes. Maximale IPv4-headerlengte = 60 bytes.

## DSCP (Differentiated Services Code Point)

- Lengte: 6 bits.
- Wordt gebruikt voor QoS (Quality of Service).
- Dient om vertragingsgevoelige data te prioriteren, zoals streaming voice en video.

## ECN (Explicit Congestion Notification)

- Lengte: 2 bits.
- Geeft end-to-end (tussen twee endpoints) een melding van netwerkcongestie **zonder** packets te droppen.
- Optionele functie. Beide endpoints en de onderliggende netwerkinfrastructuur moeten het ondersteunen.

## Total Length

- Lengte: 16 bits.
- Geeft de totale lengte van het packet aan (Layer 3-header plus Layer 4-segment).
- Gemeten in bytes (dus niet in stappen van 4 bytes zoals IHL).
- Minimumwaarde is 20 bytes (een IPv4-header zonder ingekapselde data).
- Maximumwaarde is 65.535, de grootste 16-bits waarde (2^16 - 1).

## Identification

- Lengte: 16 bits.
- Als een packet wordt gefragmenteerd omdat het te groot is, geeft dit veld aan bij welk packet het fragment hoort.
- Alle fragmenten van hetzelfde packet krijgen elk hun eigen IPv4-header met dezelfde waarde in dit veld.
- Packets worden gefragmenteerd als ze groter zijn dan de **MTU** (Maximum Transmission Unit).
- De MTU is meestal 1500 bytes (de maximale grootte van de payload van een Ethernet-frame).
- De ontvangende host zet de fragmenten weer in elkaar (reassembly).

## Flags

- Lengte: 3 bits.
- Gebruikt om fragmenten te beheren en te herkennen.

| Bit | Naam | Betekenis |
| --- | --- | --- |
| Bit 0 | Reserved | Altijd 0 |
| Bit 1 | Don't Fragment (DF) | Geeft aan dat het packet niet gefragmenteerd mag worden |
| Bit 2 | More Fragments (MF) | 1 als er nog meer fragmenten volgen, 0 voor het laatste fragment of als er geen fragmentatie is |

## Fragment Offset

- Lengte: 13 bits.
- Geeft de positie van het fragment aan binnen het oorspronkelijke, niet-gefragmenteerde IP-packet.
- Hierdoor kunnen gefragmenteerde packets toch correct worden samengevoegd, ook als de fragmenten in de verkeerde volgorde aankomen.

## Time to Live (TTL)

- Lengte: 8 bits.
- Een router dropt een packet met een TTL van 0.
- Voorkomt oneindige loops.
- Oorspronkelijk bedoeld als maximale levensduur van een packet in seconden.
- In de praktijk is het een **hop count**: elke keer dat het packet bij een router aankomt, verlaagt de router de TTL met 1.
- De aanbevolen standaard-TTL is 64.

## Protocol

- Lengte: 8 bits.
- Geeft het protocol aan van de ingekapselde Layer 4 PDU (of ander protocol).

| Waarde | Protocol |
| --- | --- |
| 1 | ICMP |
| 6 | TCP |
| 17 | UDP |
| 89 | OSPF (dynamisch routingprotocol) |

Een volledige lijst staat in de lijst van IP-protocolnummers (List of IP Protocol Numbers op Wikipedia).

## Header Checksum

- Lengte: 16 bits.
- Een berekende checksum om fouten in de IPv4-header te ontdekken.
- Ontvangt een router een packet, dan berekent hij de checksum van de header en vergelijkt die met de waarde in dit veld.
- Komen ze niet overeen, dan dropt de router het packet.
- Controleert **alleen** de IPv4-header op fouten.
- IP vertrouwt op het ingekapselde protocol om fouten in de ingekapselde data te vinden. TCP en UDP hebben allebei hun eigen checksum-veld.

## Source en Destination Address

- Lengte: elk 32 bits.
- Source IP = het IPv4-adres van de afzender van het packet.
- Destination IP = het IPv4-adres van de beoogde ontvanger van het packet.

## Options

- Lengte: 0 tot 320 bits.
- Optioneel en zelden gebruikt.
- Is de IHL groter dan 5, dan zijn er Options aanwezig.

## Onthoud

- De IPv4-header is minimaal 20 en maximaal 60 bytes lang. IHL telt in stappen van 4 bytes.
- Total Length is 16 bits, dus maximaal 65.535 bytes, en telt in bytes.
- Fragmentatie gebeurt als een packet groter is dan de MTU (meestal 1500). Identification, Flags en Fragment Offset regelen de reassembly.
- TTL gaat per router met 1 omlaag. Bij 0 wordt het packet gedropt.
- Protocol-waarden om te kennen: 1 = ICMP, 6 = TCP, 17 = UDP, 89 = OSPF.
- De Header Checksum beschermt alleen de header. TCP en UDP controleren hun eigen data.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 10: De IPv4-header, uitleg](https://www.youtube.com/watch?v=aQB22y4liXA)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
