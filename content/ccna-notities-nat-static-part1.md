---
id: ccna-notitie-nat-static-part1
title: "NAT (Static) deel 1: private adressen en statische NAT"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert waarom private IPv4-adressen en NAT bestaan, hoe statische NAT één-op-één private naar publieke adressen vertaalt en hoe je het op een Cisco-router configureert.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [NAT, Static NAT, RFC 1918, ip nat inside, ip nat outside]
tags: [ccna, cursusnotities, nat, static nat, private ip, rfc 1918, ipv4, inside local, inside global, vertaling]
wp: [B1-K2-W2]
related: [ccna-notitie-nat-dynamic-part2, ccna-notitie-ipv4-addressing-part1, ccna-notitie-subnetting-part1, ccna-notitie-ipv6-part1]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

IPv4 heeft te weinig adressen voor alle apparaten die vandaag een IP-adres nodig hebben. De oplossing voor de lange termijn is overstappen op IPv6. Op korte termijn zijn er drie belangrijke oplossingen:

- CIDR
- Private IPv4-adressen
- NAT

Dit artikel behandelt private adressen en statische NAT.

## Private IPv4-adressen (RFC 1918)

RFC 1918 wijst de volgende IPv4-bereiken aan als privé:

```text
10.0.0.0 /8       (10.0.0.0 tot 10.255.255.255)         Class A
172.16.0.0 /12    (172.16.0.0 tot 172.31.255.255)       Class B
192.168.0.0 /16   (192.168.0.0 tot 192.168.255.255)     Class C
```

Je mag deze adressen vrij in je eigen netwerken gebruiken. Ze hoeven niet wereldwijd uniek te zijn. Private adressen worden op het internet niet gerouteerd, dus hosts met zo'n adres kunnen niet rechtstreeks met het internet communiceren. Daarvoor is NAT nodig.

## Introductie tot NAT

- NAT (Network Address Translation) wijzigt het bron- en/of bestemmings-IP-adres van packets.
- Er zijn verschillende redenen om NAT te gebruiken. De meest voorkomende is dat hosts met private IP-adressen met andere hosts op het internet kunnen communiceren.
- Voor de CCNA-certificering moet je **source NAT** begrijpen en weten hoe je het op Cisco-routers configureert.

## Static NAT

Bij statische NAT stel je handmatig **één-op-één-koppelingen** in van private naar publieke IP-adressen.

Voorbeeld van de werking, met begrippen:

| Begrip | Uitleg |
|---|---|
| Inside local | Het (private) adres van de interne host, zoals de host het zelf ziet |
| Inside global | Het publieke adres waarmee de interne host naar buiten zichtbaar is |
| Inside | Het netwerk dat de eigen organisatie beheert |
| Outside | Het externe netwerk, zoals het internet |

Werking: een interne host stuurt een packet met bronadres 192.168.1.10. De router vertaalt het bronadres naar het geconfigureerde publieke adres, bijvoorbeeld 203.0.113.10, en stuurt het packet door. Het antwoord komt terug op het publieke adres en wordt door de router weer terugvertaald.

> [!LET OP] Een privé-IP-adres kan niet op hetzelfde globale IP-adres worden gekoppeld als een ander. Een tweede koppeling naar hetzelfde inside global adres wordt afgewezen.

## Static NAT-configuratie

De bron toont de configuratie als afbeeldingen. De stappen:

1. Geef de interface aan de binnenkant op met `ip nat inside`.
2. Geef de interface aan de buitenkant op met `ip nat outside`.
3. Maak de statische koppeling met `ip nat inside source static`.

```cisco
R1(config)# interface g0/0
R1(config-if)# ip nat inside
R1(config-if)# exit
R1(config)# interface g0/1
R1(config-if)# ip nat outside
R1(config-if)# exit
R1(config)# ip nat inside source static 192.168.0.167 203.0.113.1
```

Controleer de vertalingen met:

```cisco
R1# show ip nat translations
```

### clear ip nat translation

Met dit commando verwijder je dynamisch aangemaakte vertalingen uit de NAT-tabel:

```cisco
R1# clear ip nat translation *
```

### show ip nat statistics

Dit commando toont onder andere het aantal actieve vertalingen, het aantal hits en misses en welke interfaces als inside en outside zijn ingesteld.

```cisco
R1# show ip nat statistics
```

## Commando-overzicht

| Commando | Doel |
|---|---|
| `ip nat inside` | Markeert de interface naar het interne netwerk |
| `ip nat outside` | Markeert de interface naar het externe netwerk |
| `ip nat inside source static <inside local> <inside global>` | Maakt een statische één-op-één-koppeling |
| `show ip nat translations` | Toont de NAT-tabel |
| `show ip nat statistics` | Toont NAT-statistieken |
| `clear ip nat translation *` | Wist vertalingen uit de tabel |

## Onthoud

- IPv4-adressen raken op; oplossingen zijn CIDR, private adressen en NAT, op de lange termijn IPv6.
- Private bereiken: 10.0.0.0/8, 172.16.0.0/12 en 192.168.0.0/16.
- NAT wijzigt bron- en/of bestemmings-IP-adressen; meestal om private hosts toegang tot het internet te geven.
- Static NAT is een handmatige één-op-één-koppeling van privé naar publiek adres.
- Twee private adressen kunnen niet naar hetzelfde publieke adres worden gekoppeld.
- Zet `ip nat inside` en `ip nat outside` op de juiste interfaces.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 44: NAT (deel 1, statisch), uitleg](https://www.youtube.com/watch?v=2TZCfTgopeg)
- [Dag 44: lab, statische NAT](https://www.youtube.com/watch?v=vir6n_NVZFw)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
