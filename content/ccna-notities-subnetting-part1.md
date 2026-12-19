---
id: ccna-notitie-subnetting-part1
title: Subnetting deel 1 - classful, CIDR en subnetmaskers
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Van classful addressing naar CIDR, subnetmaskers berekenen, het aantal hosts bepalen en netwerk-ID en broadcast vinden met de cheatsheet en de magic octet-methode.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [subnetting, CIDR, subnetmasker, netwerk-ID, broadcast]
tags: [ccna, cursusnotities, subnetting, CIDR, subnet mask, classful, network ID, broadcast, hosts, magic octet]
wp: [B1-K2-W2]
related: [ccna-notitie-ipv4-addressing-part1, ccna-notitie-ipv4-addressing-part2, ccna-notitie-subnetting-part2, ccna-notitie-subnetting-vlsm-part3]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Subnetting is het opdelen van een groot IP-netwerk in kleinere netwerken. In deze notitie leer je waarom classful addressing verspilling gaf, hoe CIDR dat oploste en hoe je met een subnetmasker het netwerk-ID, de broadcast en het aantal hosts uitrekent.

## Classful addressing

Alleen adressen uit Class A, B en C kunnen als IP-adres aan een apparaat worden toegewezen.

| Class | Eerste octet | Prefixlengte |
| --- | --- | --- |
| A | 1 - 126 (0 en 127 gereserveerd) | /8 |
| B | 128 - 191 | /16 |
| C | 192 - 223 | /24 |
| D | 224 - 239 | Multicast, niet toewijsbaar aan een host |
| E | 240 - 255 | Experimenteel, niet toewijsbaar aan een host |

De **IANA** (Internet Assigned Numbers Authority) wijst IPv4-adressen en -netwerken toe aan bedrijven op basis van hun grootte.

Het probleem van classful toewijzing is dat het leidde tot verspilling van IP-adressen.

> [!INFO] Voorbeeld: een bedrijf dat 5000 adressen nodig had, kreeg een Class B-netwerk, waardoor meer dan 60.000 adressen ongebruikt bleven.

## CIDR

De **IETF** (Internet Engineering Task Force) introduceerde in 1993 **CIDR** (Classless Inter-Domain Routing) ter vervanging van het classful systeem.

- CIDR haalt de eisen van Class A, B en C over de grootte weg.
- Grotere netwerken kunnen daardoor worden opgesplitst in kleinere netwerken, wat efficienter is.
- Die kleinere netwerken heten **sub-networks** of **subnets**.

## Hoeveel bruikbare adressen heeft een netwerk?

```text
2^n - 2 = bruikbare adressen
n = aantal hostbits
```

De 2 die je aftrekt zijn het netwerkadres en het broadcastadres.

## CIDR-oefening met /25

Netwerk: `203.0.113.0/25`. De /25 betekent dat de eerste 25 bits het netwerkdeel vormen.

```text
203 . 0 . 113 . 0 in binair:
1100 1011 . 0000 0000 . 0111 0001 . 0 | 000 0000
(subnetprefix = de eerste 25 bits)
```

Zet alle netwerkbits op 1 en je krijgt het subnetmasker voor /25:

```text
1111 1111 . 1111 1111 . 1111 1111 . 1 | 000 0000
= 255.255.255.128   (laatste octet 1000 0000 = 128)
```

Aantal hosts: er zijn 7 hostbits, dus 2^7 = 128, min 2 = **126 hosts**.

## En /28?

```text
1100 1011 . 0000 0000 . 0111 0001 . 0000 | 0000
(subnetprefix = de eerste 28 bits)

Subnetmasker:
1111 1111 . 1111 1111 . 1111 1111 . 1111 | 0000
= 255.255.255.240   (128+64+32+16 = 240)
```

Het subnetmasker van /28 is `255.255.255.240`. Er zijn 4 hostbits, dus een groep heeft 2^4 = 16 adressen. Twee daarvan zijn gereserveerd voor het netwerkadres en het broadcastadres, dus 14 bruikbare hosts.

## Subnetting cheatsheet

| Group size | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Subnet mask | 128 | 192 | 224 | 240 | 248 | 252 | 254 | 255 |
| CIDR (4e octet) | /25 | /26 | /27 | /28 | /29 | /30 | /31 | /32 |
| CIDR (3e octet) | /17 | /18 | /19 | /20 | /21 | /22 | /23 | /24 |
| CIDR (2e octet) | /9 | /10 | /11 | /12 | /13 | /14 | /15 | /16 |
| CIDR (1e octet) | /1 | /2 | /3 | /4 | /5 | /6 | /7 | /8 |

### De cheatsheet gebruiken

1. Zoek met de gegeven CIDR of het subnetmasker de juiste kolom op. CIDR en subnetmasker horen bij elkaar.
2. Lees de group size af.
3. Tel op met de group size tot je **voorbij** het doel-IP komt (niet kleiner of gelijk).
4. Bereik je daarbij 256, verhoog dan indien nodig het octet ervoor met 1 en maak het huidige octet 0. Voorbeeld: `10.2.2.256` wordt `10.2.3.0`.

Daarna lees je af:

1. Het getal **voor** het doel-IP is het **netwerk-ID**.
2. Het getal **na** het doel-IP is het **volgende netwerk**.
3. Het adres vlak voor het volgende netwerk is het **broadcastadres**.
4. Het adres na het netwerk-ID is de **eerste host**.
5. Het adres vlak voor het broadcastadres is de **laatste host**.
6. De group size is het totale aantal IP-adressen. Trek er 2 af voor het aantal bruikbare adressen.

## Subnetten in het derde octet

Elk getal links van het derde octet is 255. Elk getal rechts ervan is 0.

Voorbeeld: `10.4.77.188/19` geeft subnetmasker `255.255.224.0`.

Je gebruikt dezelfde methode, maar het derde octet is nu je doel.

```text
256 - 224 = 32 (group size in het derde octet)
Stappen: 0, 32, 64, 96 ...
77 ligt tussen 64 en 96, dus dat is het bereik.

Netwerk:           10.4.64.0   (eerste blok)
Volgend netwerk:   10.4.96.0
Broadcast:         10.4.95.255
Aantal adressen:   2^(32-19) = 2^13 = 8192
```

Voor het tweede en eerste octet werkt het hetzelfde, waarbij je het octet van de kolom gebruikt om het doelgetal van het adres te controleren.

## Alternatieve methode - het magic octet

De bron geeft naast de cheatsheet een tweede methode. De afbeelding met de bitgrafiek is hier beschreven in stappen.

1. Zoek het **magic octet**, het octet waarin de prefix eindigt (de grensbits horen bij het octet ervoor).
2. Tel het aantal netwerkbits in dat octet (van links naar rechts). Tel hetzelfde aantal plaatsen op de rij 128, 64, 32, 16, 8, 4, 2, 1. Dat is je **group size**.
3. Trek de group size af van 256 voor het subnetmasker in het magic octet. Octetten links daarvan zijn 255, rechts zijn 0.
4. Deel het IP-getal in het magic octet door de group size.
   - Is er een rest, vermenigvuldig dan het gehele getal met de group size. Dat is je basis-netwerkadres, met alle octetten rechts daarvan op 0.
   - Is er geen rest, dan is het IP-getal zelf het basis-netwerkadres.
5. Het broadcastadres = netwerkgetal + group size - 1 in het magic octet, met alle octetten rechts daarvan op 255.
6. Aantal subnets = 2 tot de macht van het aantal netwerkbits in het magic octet (2^8 = 256 telt als 0 in de uitleg van de bron).
7. Totaal aantal bruikbare hosts = 2^(32 - prefixlengte) - 2.

### Voorbeeld 1

```text
154.219.154.180 /20

Derde octet = magic octet
Group size = 16 (4 netwerkbits in het octet)
256 - 16 = 240, dus subnetmasker 255.255.240.0

154 / 16 = 9 (met rest)
9 * 16 = 144   (basis-netwerkgetal)

Netwerk:    154.219.144.0
Broadcast-getal = 144 + 16 - 1 = 159
Broadcast:  154.219.159.255

Aantal subnets = 2^4 = 16
Bruikbare hosts = 2^(32-20) - 2 = 4094
```

### Voorbeeld 2

```text
84.75.21.6 /10

Tweede octet = magic octet
Group size = 64
256 - 64 = 192

Subnetmasker: 255.192.0.0

75 / 64 = 1 (met rest)
1 * 64 = 64   (basis-netwerkgetal)

Netwerk:    84.64.0.0
Broadcast-getal = 64 + 64 - 1 = 127
Broadcast:  84.127.255.255

Aantal subnets = 2^2 = 4
Bruikbare hosts = 2^(32-10) - 2 = 4194302
```

## Onthoud

- Classful addressing (Class A /8, B /16, C /24) verspilde adressen. CIDR (1993) laat netwerken in elke grootte toe.
- Bruikbare hosts = 2^n - 2, met n = aantal hostbits.
- /25 = 255.255.255.128 (126 hosts), /28 = 255.255.255.240 (14 hosts).
- Met de cheatsheet zoek je de group size, tel je op tot voorbij het doel-IP en lees je netwerk-ID, broadcast, eerste en laatste host af.
- Bij subnetten in het derde octet is alles links 255 en alles rechts 0. Aantal adressen = 2^(32 - CIDR).

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 13: Subnetting (deel 1), uitleg](https://www.youtube.com/watch?v=bQ8sdpGQu8c)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
