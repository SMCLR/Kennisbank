---
id: ccna-notitie-subnetting-part2
title: Subnetting deel 2 - Class C en Class B netwerken opdelen
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Leer een Class C en een Class B netwerk in gelijke subnets opdelen door hostbits te lenen, met subnetmaskers, blokgroottes en aantallen hosts per subnet.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [subnetting, Class C, Class B, subnetmasker, hostbits lenen]
tags: [ccna, cursusnotities, subnetting, Class C, Class B, subnet mask, borrowing bits, FLSM, prefix]
wp: [B1-K2-W2]
related: [ccna-notitie-subnetting-part1, ccna-notitie-subnetting-vlsm-part3, ccna-notitie-ipv4-addressing-part1, ccna-notitie-ipv4-addressing-part2]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

In deze notitie deel je een Class C en een Class B netwerk op in kleinere, gelijke subnets. Je leert hoeveel bits je moet lenen, welk subnetmasker je krijgt en hoe groot elk subnet is.

> [!INFO] De bron bevat voor dit onderwerp alleen afbeeldingen (Class C en Class B netwerken). De uitwerking hieronder volgt de methode van de cursus met eigen rekenvoorbeelden.

## Het principe

- Je hebt een netwerk met een vaste prefix, bijvoorbeeld /24 (Class C) of /16 (Class B).
- Om meer subnets te maken, **leen** je bits van het hostdeel. De prefix wordt langer.
- Aantal subnets = 2^(geleende bits).
- Aantal bruikbare hosts per subnet = 2^(overgebleven hostbits) - 2.
- Alle subnets hebben dezelfde prefixlengte (Fixed-Length Subnet Masks, FLSM).

## Class C netwerken

Voorbeeld: `192.168.1.0/24` opdelen in 4 subnets.

- 4 subnets = 2^2, dus je leent 2 bits. De nieuwe prefix is /26.
- Subnetmasker: `255.255.255.192` (het laatste octet is `1100 0000`).
- Group size: 256 - 192 = 64 adressen per subnet.
- Hosts per subnet: 2^6 - 2 = 62.

| Subnet | Netwerk-ID | Eerste host | Laatste host | Broadcast |
| --- | --- | --- | --- | --- |
| 1 | 192.168.1.0/26 | 192.168.1.1 | 192.168.1.62 | 192.168.1.63 |
| 2 | 192.168.1.64/26 | 192.168.1.65 | 192.168.1.126 | 192.168.1.127 |
| 3 | 192.168.1.128/26 | 192.168.1.129 | 192.168.1.190 | 192.168.1.191 |
| 4 | 192.168.1.192/26 | 192.168.1.193 | 192.168.1.254 | 192.168.1.255 |

Overzicht van een Class C netwerk (/24) bij het lenen van bits:

| Geleende bits | Aantal subnets | Prefix | Subnetmasker | Adressen per subnet | Bruikbare hosts |
| --- | --- | --- | --- | --- | --- |
| 1 | 2 | /25 | 255.255.255.128 | 128 | 126 |
| 2 | 4 | /26 | 255.255.255.192 | 64 | 62 |
| 3 | 8 | /27 | 255.255.255.224 | 32 | 30 |
| 4 | 16 | /28 | 255.255.255.240 | 16 | 14 |
| 5 | 32 | /29 | 255.255.255.248 | 8 | 6 |
| 6 | 64 | /30 | 255.255.255.252 | 4 | 2 |

## Class B netwerken

Voorbeeld: `172.16.0.0/16` opdelen in 4 subnets.

- Je leent 2 bits uit het derde octet. De nieuwe prefix is /18.
- Subnetmasker: `255.255.192.0`.
- Group size in het derde octet: 256 - 192 = 64.
- Hosts per subnet: 14 hostbits, dus 2^14 - 2 = 16.382.

| Subnet | Netwerk-ID | Broadcast |
| --- | --- | --- |
| 1 | 172.16.0.0/18 | 172.16.63.255 |
| 2 | 172.16.64.0/18 | 172.16.127.255 |
| 3 | 172.16.128.0/18 | 172.16.191.255 |
| 4 | 172.16.192.0/18 | 172.16.255.255 |

Overzicht van een Class B netwerk (/16) bij het lenen van bits:

| Geleende bits | Aantal subnets | Prefix | Subnetmasker | Bruikbare hosts per subnet |
| --- | --- | --- | --- | --- |
| 1 | 2 | /17 | 255.255.128.0 | 32.766 |
| 2 | 4 | /18 | 255.255.192.0 | 16.382 |
| 3 | 8 | /19 | 255.255.224.0 | 8.190 |
| 4 | 16 | /20 | 255.255.240.0 | 4.094 |
| 8 | 256 | /24 | 255.255.255.0 | 254 |

> [!TIP] Het proces is bij Class A, B en C identiek. Alleen de plek waar je bits leent (welk octet) verschilt.

## Werkwijze in stappen

1. Bepaal hoeveel subnets (of hosts per subnet) je nodig hebt.
2. Bereken hoeveel bits je moet lenen: 2^geleende bits is minstens het aantal subnets.
3. Nieuwe prefix = oude prefix + geleende bits.
4. Bepaal het subnetmasker en de group size (256 minus de maskerwaarde in het octet waar je leent).
5. Tel op met de group size vanaf het begin van het netwerk om alle netwerk-ID's te vinden.

## Onthoud

- Subnetten maken doe je door hostbits te lenen. Elk geleend bit verdubbelt het aantal subnets en halveert het aantal hosts per subnet.
- Aantal subnets = 2^(geleende bits). Hosts per subnet = 2^(hostbits) - 2.
- Class C /24 in 4 subnets geeft /26 met 62 hosts. Class B /16 in 4 subnets geeft /18 met 16.382 hosts.
- Netwerk-ID's liggen een group size uit elkaar.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 14: Subnetting (deel 2), uitleg](https://www.youtube.com/watch?v=IGhd-0di0Qo)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
