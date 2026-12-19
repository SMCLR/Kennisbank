---
id: ccna-notitie-subnetting-vlsm-part3
title: Subnetting deel 3 - Class A en VLSM
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Subnetting van een Class A netwerk en uitleg van VLSM (Variable-Length Subnet Masks), met een uitgewerkt voorbeeld van vier LAN's en een point-to-point verbinding in 192.168.1.0/24.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gevorderd
tech: [VLSM, FLSM, subnetting, Class A, CIDR]
tags: [ccna, cursusnotities, subnetting, VLSM, FLSM, Class A, subnet mask, point-to-point, CIDR]
wp: [B1-K2-W2]
related: [ccna-notitie-subnetting-part1, ccna-notitie-subnetting-part2, ccna-notitie-ipv4-addressing-part2, ccna-notitie-routing-fundamentals-part1]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Het subnetten van Class A, Class B en Class C netwerken gaat op dezelfde manier. In deze notitie reken je eerst een Class A voorbeeld door en leer je daarna VLSM, waarmee je subnets van verschillende grootte maakt zodat je minder adressen verspilt.

## Class A netwerken subnetten

**Opdracht**: je hebt het netwerk `10.0.0.0/8` en moet 2000 subnets maken die aan verschillende ondernemingen worden uitgedeeld. Welke prefixlengte gebruik je?

- 2^10 = 1024, dus 2^11 = 2048. Je moet dus **11 bits lenen** (van links naar rechts) om genoeg subnets te krijgen.

```text
0000 1010 . 0000 0000 . 000 | 00000 . 0000 0000

8 bits + 8 bits + 3 bits = 19 bits

0000 1010 . 0000 0000 . 000 | 00000 . 0000 0000   (netwerk)
1111 1111 . 1111 1111 . 111 | 00000 . 0000 0000   (masker)

Subnetmasker: 255.255.224.0
```

Het antwoord is **/19** (/8 + /11 = /19).

Hosts per subnet: er blijven 13 hostbits over, dus 2^13 - 2 = **8190 hosts** per subnet.

## FLSM en VLSM

- Tot nu toe oefenden we met **FLSM** (Fixed-Length Subnet Masks). Alle subnets gebruiken dezelfde prefixlengte, bijvoorbeeld een Class C netwerk opdelen in 4 subnets met /26.
- **VLSM** (Variable-Length Subnet Masks) maakt subnets van verschillende grootte, zodat je de netwerkadressen efficienter gebruikt.
- VLSM is ingewikkelder dan FLSM, maar het is eenvoudig als je de stappen goed volgt.

## VLSM-voorbeeld

> [!INFO] De topologie staat in de bron als afbeelding. Het gaat om twee routers (Tokyo en Toronto), elk met twee LAN's, plus een point-to-point verbinding tussen de routers. Het beschikbare netwerk is `192.168.1.0/24`.

De vereisten, in volgorde van grootte (van groot naar klein):

```text
TOKYO LAN A     (110 hosts)
TORONTO LAN B   (45 hosts)
TORONTO LAN A   (29 hosts)
TOKYO LAN B     (8 hosts)
en
De point-to-point verbinding (tussen de twee routers)
```

Begin: `192.168.1.0/24` (254 bruikbare hosts).

```text
1100 0000 . 1010 1000 . 0000 0001 | 0000 0000
```

- De grens tussen netwerk- en hostbits een plek naar **links** schuiven (een bit minder lenen) **verdubbelt** het aantal hosts.
- De grens een plek naar **rechts** schuiven (een bit lenen) **halveert** het aantal hosts.

Begin altijd met het grootste subnet en wijs de subnets daarna op volgorde toe, zodat ze niet overlappen.

### Tokyo LAN A (110 hosts)

Je leent 1 bit, zodat er 7 hostbits overblijven: 2^7 = 128 adressen. Dat is genoeg voor 110 hosts.

```text
192.168.1.0/25 (netwerkadres)
1100 0000 . 1010 1000 . 0000 0001 . 0 | 000 0000

Hostbits op 1 zetten: 0111 1111 = 127
192.168.1.127/25 is het broadcastadres
```

```text
NETWERKADRES:           192.168.1.0/25
BROADCASTADRES:         192.168.1.127/25
EERSTE BRUIKBARE:       192.168.1.1/25
LAATSTE BRUIKBARE:      192.168.1.126/25
BRUIKBARE HOSTS:        126 (2^7 - 2)
```

Omdat Tokyo LAN A eindigt op 192.168.1.127, begint het volgende subnet op `192.168.1.128` (netwerkadres).

### Toronto LAN B (45 hosts)

Je hebt 6 hostbits nodig (2^6 = 64 adressen, 62 bruikbaar). Dat betekent /26.

| 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| netwerk | netwerk | host | host | host | host | host | host |

```text
1100 0000 . 1010 1000 . 0000 0001 . 10 | 00 0000
192 . 168 . 1 . 128

1100 0000 . 1010 1000 . 0000 0001 . 10 | 11 1111
192 . 168 . 1 . 191 (broadcastadres)
```

```text
NETWERKADRES:           192.168.1.128/26
BROADCASTADRES:         192.168.1.191/26
EERSTE BRUIKBARE:       192.168.1.129/26
LAATSTE BRUIKBARE:      192.168.1.190/26
BRUIKBARE HOSTS:        62 (2^6 - 2)
```

### Toronto LAN A (29 hosts)

Je hebt 5 hostbits nodig (2^5 = 32 adressen, 30 bruikbaar). Dat is /27.

| 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| netwerk | netwerk | netwerk | host | host | host | host | host |

```text
1100 0000 . 1010 1000 . 0000 0001 . 110 | 0 0000
192.168.1.192 (netwerkadres)

1100 0000 . 1010 1000 . 0000 0001 . 110 | 1 1111
192.168.1.223 (broadcastadres)
```

```text
NETWERKADRES:           192.168.1.192/27
BROADCASTADRES:         192.168.1.223/27
EERSTE BRUIKBARE:       192.168.1.193/27
LAATSTE BRUIKBARE:      192.168.1.222/27
BRUIKBARE HOSTS:        30 (2^5 - 2)
```

### Tokyo LAN B (8 hosts)

Onthoud dat het aantal bruikbare hosts gelijk is aan het aantal adressen min 2. Voor 8 hosts heb je dus 16 adressen nodig (2^4), met 14 bruikbare hosts. Dat is /28.

| 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| netwerk | netwerk | netwerk | netwerk | host | host | host | host |

```text
1100 0000 . 1010 1000 . 0000 0001 . 1110 | 0000
192.168.1.224 (netwerkadres)

1100 0000 . 1010 1000 . 0000 0001 . 1110 | 1111
192.168.1.239 (broadcastadres)
```

```text
NETWERKADRES:           192.168.1.224/28
BROADCASTADRES:         192.168.1.239/28
EERSTE BRUIKBARE:       192.168.1.225/28
LAATSTE BRUIKBARE:      192.168.1.238/28
BRUIKBARE HOSTS:        14 (2^4 - 2)
```

### Point-to-point verbinding

Tussen de twee routers zijn maar 2 adressen nodig. Voor 2 bruikbare hosts heb je 4 adressen nodig (2^2), dus /30.

| 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| netwerk | netwerk | netwerk | netwerk | netwerk | netwerk | host | host |

```text
1100 0000 . 1010 1000 . 0000 0001 . 1111 00 | 00
192.168.1.240 (netwerkadres)

1100 0000 . 1010 1000 . 0000 0001 . 1111 00 | 11
192.168.1.243 (broadcastadres)
```

```text
NETWERKADRES:           192.168.1.240/30
BROADCASTADRES:         192.168.1.243/30
EERSTE BRUIKBARE:       192.168.1.241/30
LAATSTE BRUIKBARE:      192.168.1.242/30
BRUIKBARE HOSTS:        2 (2^2 - 2)
```

### Eindresultaat

| Subnet | Prefix | Netwerk | Broadcast | Bruikbare hosts |
| --- | --- | --- | --- | --- |
| Tokyo LAN A | /25 | 192.168.1.0 | 192.168.1.127 | 126 |
| Toronto LAN B | /26 | 192.168.1.128 | 192.168.1.191 | 62 |
| Toronto LAN A | /27 | 192.168.1.192 | 192.168.1.223 | 30 |
| Tokyo LAN B | /28 | 192.168.1.224 | 192.168.1.239 | 14 |
| Point-to-point | /30 | 192.168.1.240 | 192.168.1.243 | 2 |

> [!TIP] Na 192.168.1.243 blijven de adressen 192.168.1.244 tot en met .255 ongebruikt en beschikbaar voor toekomstige subnets. Dat is het voordeel van VLSM.

## Extra oefenen

De bron noemt drie sites om subnetting te oefenen:

- subnettingquestions.com
- subnetting.org
- subnettingpractice.com (de voorkeurssite van de cursus)

## Onthoud

- Class A, B en C subnet je met hetzelfde proces. 10.0.0.0/8 met 2000 subnets leent 11 bits, wordt /19 (255.255.224.0) en geeft 8190 hosts per subnet.
- FLSM = alle subnets even groot. VLSM = subnets van verschillende grootte voor efficienter adresgebruik.
- Bij VLSM begin je met het grootste subnet en werk je naar het kleinste.
- Kies per subnet de kleinste blokgrootte waarin de hosts passen, rekening houdend met het netwerk- en broadcastadres.
- Een point-to-point verbinding tussen twee routers gebruikt /30 (2 bruikbare hosts).

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 15: Subnetting (deel 3, VLSM), uitleg](https://www.youtube.com/watch?v=z-JqCedc9EI)
- [Dag 15: lab, VLSM](https://www.youtube.com/watch?v=Rn_E1Qv8--I)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
