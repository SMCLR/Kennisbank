---
id: ccna-notitie-ipv4-addressing-part1
title: IPv4-adressering deel 1 - binair, octetten, klassen en netmask
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe een router netwerken scheidt, hoe je binair en decimaal omrekent, wat de IPv4-klassen en het prefix zijn en wat netwerk- en broadcastadres betekenen.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [IPv4, binair, netmask, prefixlengte]
tags: [ccna, cursusnotities, IPv4, binair, binary, octet, netmask, prefix, klassen, broadcast, network address]
wp: [B1-K2-W1]
related: [ccna-notitie-ipv4-addressing-part2, ccna-notitie-the-ipv4-header, ccna-notitie-subnetting-part1, ccna-notitie-routing-fundamentals-part1]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

De Network-laag (Layer 3) van het OSI-model verzorgt de verbinding tussen end hosts op **verschillende** netwerken. Daarbij horen logische adressen (IP-adressen) en path selection tussen bron en bestemming. **Routers** werken op Layer 3.

## Routing

Switches (Layer 2) scheiden geen netwerken. Ze verbinden en breiden netwerken uit binnen hetzelfde LAN.

Zet je tussen twee switches een **router**, dan splits je het netwerk in twee delen, elk met een eigen netwerkadres. Voorbeeld:

```text
192.168.1.0/24 (255.255.255.0)
192.168.2.0/24 (255.255.255.0)
```

Een router heeft een uniek IP-adres voor **elke** interface, afhankelijk van waar die op aansluit:

```text
Router G0/0: 192.168.1.254/24
Router G0/1: 192.168.2.254/24
```

Het IP-adres hangt af van het netwerkadres van het LAN waarop de interface zit. Het **netwerkdeel** van een IP-adres is gelijk voor alle hosts in een bepaald LAN. Voorbeeld:

```text
192.168.1.100
192.168.1.105
192.168.1.205
```

Al deze adressen zitten in hetzelfde netwerk, omdat het netwerkdeel (192.168.1) gelijk is. Het hostdeel (100, 105, 205) is uniek.

> [!INFO] Een broadcastbericht gaat niet verder dan een router. Het blijft binnen het lokale LAN (switch en hosts).

## De IPv4-header

IP (Internet Protocol) is het belangrijkste Layer 3-protocol. Versie 4 wordt in de meeste netwerken gebruikt.

- De IPv4-header bevat meer velden dan de Ethernet-header.
- De header bevat een Source IP-adres en een Destination IP-adres.
- Elk veld is 32 bits (4 bytes) lang (bit 0 tot 31).

Elk decimaal getal in `192.168.1.254` staat voor 8 bits. In binair:

```text
11000000 . 10101000 . 00000001 . 11111110
```

Elke groep van 8 bits heet een **octet**. Binair is moeilijk leesbaar, daarom gebruiken we de **dotted decimal**-notatie.

## Herhaling decimaal en hexadecimaal

Decimaal (grondtal 10), bijvoorbeeld:

```text
3294 = (3 * 1000) + (2 * 100) + (9 * 10) + (4 * 1)
```

Hexadecimaal (grondtal 16): 3294 decimaal is `CDE` hexadecimaal.

```text
C = 12 -> 12 * 256 = 3072   (256-positie)
D = 13 -> 13 * 16  = 208    (16-positie)
E = 14 -> 14 * 1   = 14     (1-positie)
3072 + 208 + 14 = 3294
```

## Binair naar decimaal

Dit werkt op dezelfde manier. De positiewaarden in een octet zijn 128, 64, 32, 16, 8, 4, 2, 1.

Voorbeeld 1: `10001111`

```text
1 * 128 = 128
1 * 8   = 8
1 * 4   = 4
1 * 2   = 2
1 * 1   = 1
128 + 8 + 4 + 2 + 1 = 143
```

Voorbeeld 2: `01110110`

```text
64 + 32 + 16 + 4 + 2 = 118
```

Voorbeeld 3: `11101100`

```text
128 + 64 + 32 + 8 + 4 = 236
```

## Decimaal naar binair

Trek van links naar rechts de waarde van elke positie af.

Voorbeeld: 221

```text
221 - 128 = 93  -> 1 in de "128"-positie
93 - 64 = 29    -> 1 in de "64"-positie
29 - 32 kan niet -> 0 in de "32"-positie
29 - 16 = 13    -> 1 in de "16"-positie
13 - 8 = 5      -> 1 in de "8"-positie
5 - 4 = 1       -> 1 in de "4"-positie
1 - 2 kan niet  -> 0 in de "2"-positie
1 - 1 kan       -> 1 in de "1"-positie
```

Resultaat: 221 = `11011101`.

Voorbeeld: 127

```text
127 - 128 kan niet -> 0 in "128"
127 - 64 kan  -> 1 in "64"
63 - 32 kan   -> 1 in "32"
31 - 16 kan   -> 1 in "16"
15 - 8 kan    -> 1 in "8"
7 - 4 kan     -> 1 in "4"
3 - 2 kan     -> 1 in "2"
1 kan         -> 1 in "1"
```

127 is binair `0111 1111`.

### Alternatieve methode

Trek het getal af van 255 (`11111111`). Met het verschil vind je waar de 0'en staan.

Voorbeeld: 207

```text
255 - 207 = 48 = 32 + 16
1 1 0 0 1 1 1 1
```

207 is binair `11001111`.

## IPv4-adressen en prefixlengte

Een IPv4-adres is de dotted decimal-weergave van een binair getal, opgedeeld in 4 octetten, bijvoorbeeld `192.168.1.254/24`.

De `/24` betekent dat de **eerste 24 bits** het **netwerkdeel** van het adres vormen:

- `192.168.1` is het netwerkdeel (de eerste 3 octetten).
- `.254` is het hostdeel (het laatste octet).

### Binair naar IPv4-adres omzetten

Voorbeeld 1: `10011010010011100110111100100000`

```text
10011010 . 01001110 . 01101111 . 00100000

1. 128 + 16 + 8 + 2 = 154
2. 64 + 8 + 4 + 2 = 78
3. 64 + 32 + 8 + 4 + 2 + 1 = 111
4. 32
```

Het adres is `154.78.111.32/16`. Het netwerkdeel is 154.78, het hostdeel is 111.32.

Voorbeeld 2: `00001100100000001111101100010111`

```text
00001100 . 10000000 . 11111011 . 00010111

1. 8 + 4 = 12
2. 128
3. 255 - 4 = 251
4. 16 + 4 + 2 + 1 = 23
```

Het adres is `12.128.251.23/8`. Het netwerkdeel is 12, het hostdeel is 128.251.23.

## IPv4-klassen

IPv4-adressen zijn verdeeld in 5 klassen. De klasse hangt af van het **eerste octet** van het adres.

| Klasse | Eerste octet (binair) | Eerste octet (decimaal) |
| --- | --- | --- |
| A | 0xxxxxxx | 0-126 (en 127 voor loopback) |
| B | 10xxxxxx | 128-191 |
| C | 110xxxxx | 192-223 |
| D | 1110xxxx | 224-239 |
| E | 1111xxxx | 240-255 |

Begint het eerste octet met een 0, dan ligt de decimale waarde tussen 0 en 127.

- We richten ons op klasse A tot en met C.
- Klasse D is gereserveerd voor **multicast**-adressen.
- Klasse E is gereserveerd voor **experimentele** adressen.

### Waarom loopt klasse A van 1 tot 126?

127 is gereserveerd voor **loopback**-adressen. `127.0.0.0` tot `127.255.255.255` worden gebruikt om het netwerk te testen, namelijk de netwerkstack (OSI en TCP/IP) op het lokale apparaat.

### Prefixlengte per klasse

De **prefixlengte** is de lengte van het netwerkdeel van het adres.

| Adres | Klasse |
| --- | --- |
| 12.128.251.23/8 | A |
| 154.78.111.32/16 | B |
| 192.168.1.254/24 | C |

- Het netwerkdeel van klasse A is kort, dus zijn er veel meer mogelijke hosts.
- Het netwerkdeel van klasse C is lang, dus zijn er minder mogelijke hosts.

## Netmask

Een netmask schrijf je als een dotted decimal IP-adres:

| Klasse | Prefix | Netmask |
| --- | --- | --- |
| A | /8 | 255.0.0.0 |
| B | /16 | 255.255.0.0 |
| C | /24 | 255.255.255.0 |

## Netwerkadres en broadcastadres

Is het hostdeel van een IP-adres **helemaal 0**, dan is het het **netwerkadres**, de identificatie van het netwerk zelf.

- Voorbeeld: `192.168.1.0/24` is een netwerkadres.
- Een netwerkadres kan niet aan een host worden toegewezen.
- Het netwerkadres is het eerste adres van het netwerk.

Is het hostdeel van een IP-adres **helemaal 1**, dan is het het **broadcastadres** van het netwerk.

- Een broadcastadres kan niet aan een host worden toegewezen.
- Een broadcast bevat bijvoorbeeld:

```text
DESTINATION IP  : 192.168.1.255 (broadcast IP-adres)
DESTINATION MAC : FFFF.FFFF.FFFF (broadcast MAC-adres)
```

Door deze twee gereserveerde adressen is het bereik van bruikbare hostadressen in een /24-netwerk 1 tot en met 254.

## Onthoud

- Een router splitst netwerken. Elke routerinterface heeft een eigen IP-adres in het netwerk waarop hij zit. Broadcasts passeren een router niet.
- Een IPv4-adres is 32 bits, 4 octetten, geschreven in dotted decimal. Positiewaarden per octet: 128, 64, 32, 16, 8, 4, 2, 1.
- Prefixlengte (bijvoorbeeld /24) geeft het aantal netwerkbits aan. Klasse A is /8 (255.0.0.0), B is /16 (255.255.0.0), C is /24 (255.255.255.0).
- Klasse A 0-126 (127 is loopback), B 128-191, C 192-223, D 224-239 (multicast), E 240-255 (experimenteel).
- Hostdeel allemaal 0 is het netwerkadres, allemaal 1 is het broadcastadres. Beide zijn niet aan een host toe te wijzen.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 7: IPv4-adressering (deel 1), uitleg](https://www.youtube.com/watch?v=3ROdsfEUuhs)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
