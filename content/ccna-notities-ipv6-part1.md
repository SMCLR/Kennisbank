---
id: ccna-notitie-ipv6-part1
title: "IPv6 deel 1: adresstructuur, inkorten en configureren"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: "Je leert waarom IPv6 nodig is, hoe een IPv6-adres is opgebouwd, hoe je adressen inkort en uitbreidt, het prefix bepaalt en een IPv6-adres op een Cisco-router configureert."
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [IPv6, hexadecimaal, prefix, global unicast, ipv6 unicast-routing]
tags: [ccna, cursusnotities, ipv6, hexadecimaal, hexadecimal, prefix, adres inkorten, global unicast, ipv4 uitputting, ipv6 unicast-routing]
wp: [B1-K2-W1]
related: [ccna-notitie-ipv6-part2, ccna-notitie-ipv6-part3, ccna-notitie-ipv4-addressing-part1, ccna-notitie-subnetting-part1]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

IPv6 is de opvolger van IPv4. In dit deel leer je waarom IPv6 nodig is, hoe een IPv6-adres eruitziet, hoe je het inkort of weer uitschrijft, hoe je het prefix vindt en hoe je een IPv6-adres op een router instelt.

## Hexadecimaal (herhaling)

IPv6-adressen zijn hexadecimaal geschreven. Een hexadecimaal cijfer gebruikt 16 waarden (0-9 en A-F) en past precies in 4 bits.

| Decimaal | Binair | Hex |
|----------|--------|-----|
| 0 | 0000 | 0 |
| 1 | 0001 | 1 |
| 2 | 0010 | 2 |
| 3 | 0011 | 3 |
| 4 | 0100 | 4 |
| 5 | 0101 | 5 |
| 6 | 0110 | 6 |
| 7 | 0111 | 7 |
| 8 | 1000 | 8 |
| 9 | 1001 | 9 |
| 10 | 1010 | A |
| 11 | 1011 | B |
| 12 | 1100 | C |
| 13 | 1101 | D |
| 14 | 1110 | E |
| 15 | 1111 | F |

- Binair naar hex: verdeel het binaire getal in groepjes van 4 bits (van rechts naar links) en zet elk groepje om naar één hex-cijfer.
- Hex naar binair: zet elk hex-cijfer om naar 4 bits en plak ze achter elkaar.

## Waarom IPv6?

- De **hoofdreden** is dat er simpelweg niet genoeg IPv4-adressen beschikbaar zijn.
- Er zijn 2^32 IPv4-adressen (4.294.967.296).
- Toen IPv4 30 jaar geleden werd ontworpen, had niemand door hoe groot het internet zou worden.
- VLSM, private IPv4-adressen en NAT worden gebruikt om IPv4-adresruimte te sparen. Dat zijn echter oplossingen voor de korte termijn.
- De oplossing voor de **lange termijn** is IPv6.

IPv4-adressen worden beheerd door **IANA** (Internet Assigned Numbers Authority). IANA verdeelt de IPv4-adresruimte over verschillende **RIR's** (Regional Internet Registries), die ze toewijzen aan bedrijven die ze nodig hebben.

- Op 24 september 2015 verklaarde ARIN dat de IPv4-adresvoorraad van ARIN uitgeput was.
- Op 21 augustus 2020 maakte LACNIC bekend dat het de laatste IPv4-toewijzing had gedaan.

## Basis van IPv6

Een IPv6-adres is **128 bits** lang: 8 "groepen" (groups) van 16 bits per groep, gescheiden door ":". Elk hex-cijfer is 4 bits, elke groep van 4 hex-cijfers is 16 bits.

```text
2001:0DB8:0000:0000:0000:0000:0000:0001
|--16--|--16--|--16--|--16--|--16--|--16--|--16--|--16--|  = 128 bits
```

Een IPv6-adres gebruikt, net als CIDR bij IPv4, een **/prefixlengte**.

## IPv6-adressen inkorten

Je kunt een IPv6-adres inkorten volgens twee regels:

1. Je mag **voorloopnullen** (leading zeros) in elke groep weglaten.
2. Je mag één reeks opeenvolgende groepen die helemaal uit nullen bestaan vervangen door `::`. Dit mag **maar één keer** in een adres.

> [!LET OP] Je mag alleen de voorloopnullen weglaten, niet de nullen aan het eind van een groep.

Voorbeeld:

```text
Volledig:   2001:0DB8:0000:0000:0000:0000:0000:0001
Stap 1:     2001:DB8:0:0:0:0:0:1
Stap 2:     2001:DB8::1
```

Een tweede voorbeeld met nullen in het midden:

```text
Volledig:   2001:0DB8:0001:0000:0000:0000:0000:0003
Ingekort:   2001:DB8:1::3
```

> [!TIP] Staan er meerdere reeksen nulgroepen in het adres, dan vervang je de langste met `::` (bij even lange reeksen de eerste). Gebruik `::` nooit twee keer, want dan is niet meer te herleiden hoeveel groepen elk vervangt.

## IPv6-adressen uitbreiden

Uitbreiden is het omgekeerde van inkorten:

1. Vul groepen die korter zijn dan 4 cijfers aan met voorloopnullen.
2. Vervang `::` door zoveel groepen `0000` dat het adres weer uit 8 groepen bestaat.

```text
Ingekort:   2001:DB8::1
Stap 1:     2001:0DB8::0001
Stap 2:     2001:0DB8:0000:0000:0000:0000:0000:0001
```

Tel de groepen die er al staan (hier 3) en vul `::` aan met het aantal groepen dat nog ontbreekt (hier 5).

## Het IPv6-prefix vinden (global unicast-adressen)

- Een bedrijf dat IPv6-adressen aanvraagt bij zijn ISP krijgt doorgaans een **/48-blok**.
- IPv6-subnets gebruiken doorgaans een **/64**-prefixlengte.
- Het bedrijf heeft dus 16 bits (64 min 48) om subnets te maken.
- De overige 64 bits kunnen worden gebruikt voor hosts.

```text
|<---------- 48 bits ---------->|<-- 16 bits -->|<---------- 64 bits ---------->|
|   Prefix van de ISP           |   Subnet      |   Host (interface ID)         |
|<------------------------ /64 prefix ---------->|
```

Elk cijfer is 4 bits en elk blok van 4 cijfers is 16 bits. Om het prefix te vinden, kopieer je de bits tot aan de prefixlengte en maak je alle bits daarachter 0.

> [!LET OP] Je kunt alleen de **voorloopnullen** weglaten.

Voorbeeld waarin de prefixlengte in het midden van een hex-cijfer valt:

```text
2001:0DB8:8B00:0001:FB89:017B:0020:0011  /93
```

- 93 bits = 5 groepen van 16 bits (80 bits) plus 13 bits uit de zesde groep.
- Omdat 93 midden in een hex-cijfer van 4 bits valt, moet je het laatste betrokken cijfer omzetten naar binair en "bits lenen" van het eerste binaire cijfer.
- In de zesde groep `017B` vallen 13 bits binnen het prefix: `017` (12 bits) en 1 bit van `B`.

```text
B = 11 (decimaal) = 1011 (binair)
Alleen de eerste bit blijft: 1000 (de rest wordt 0)
1000 (binair) = 8 (hex)
```

Het prefix is dus:

```text
2001:0DB8:8B00:0001:FB89:0178:0000:0000 /93
```

Ingekort: `2001:DB8:8B00:1:FB89:178::/93`.

## IPv6-adressen configureren

Eerst schakel je IPv6-routing in. Hierdoor kan de router IPv6 routeren:

```cisco
R1(config)# ipv6 unicast-routing
```

Een interface configureren met een IPv6-adres:

```cisco
R1(config)# interface g0/0
R1(config-if)# ipv6 address 2001:db8:0:0::1/64
R1(config-if)# no shutdown
```

Je kunt ook het volledige adres intypen als dat nodig is:

```cisco
R1(config-if)# ipv6 address 2001:0db8:0000:0000:0000:0000:0000:0001/64
```

Let op: het adres wordt altijd ingekort getoond in de configuratie en in de uitvoer.

```cisco
R1# show ipv6 interface brief
```

```text
GigabitEthernet0/0     [up/up]
    FE80::C801:EFF:FE0F:8
    2001:DB8::1
```

> [!INFO] **Link-local**-adressen worden automatisch toegevoegd als je een IPv6-interface maakt (zie het volgende deel, IPv6 deel 2).

## Onthoud

- IPv6 is er vooral omdat er te weinig IPv4-adressen zijn. 2^32 IPv4-adressen tegenover 128 bits bij IPv6.
- Een IPv6-adres is 128 bits: 8 groepen van 16 bits, gescheiden door `:`. Elk hex-cijfer is 4 bits.
- Inkorten: laat voorloopnullen weg en vervang één reeks nulgroepen door `::` (maar één keer).
- Uitbreiden: vul voorloopnullen aan en vervang `::` door `0000`-groepen tot er 8 groepen zijn.
- Een bedrijf krijgt meestal een /48 van de ISP, subnets zijn meestal /64: 16 bits voor subnets en 64 bits voor hosts.
- Prefix vinden: houd de bits tot de prefixlengte en zet de rest op 0, ook midden in een hex-cijfer.
- Configuratie: `ipv6 unicast-routing` (globaal) en `ipv6 address <adres>/<prefix>` op de interface.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 31: IPv6 (deel 1), uitleg](https://www.youtube.com/watch?v=ZNuXyOXae5U)
- [Dag 31: lab, IPv6 configureren (deel 1)](https://www.youtube.com/watch?v=BdsIahtrWIA)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
