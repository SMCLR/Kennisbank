---
id: ccna-notitie-ipv6-part3
title: IPv6 deel 3 - header, NDP, SLAAC en statische routes
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert de IPv6-header, solicited-node multicast, Neighbor Discovery (NDP), SLAAC, DAD en het configureren van IPv6 statische routes op een Cisco-router.
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [IPv6, NDP, SLAAC, DAD, statische routes]
tags: [ccna, cursusnotities, ipv6, ndp, slaac, dad, ipv6 header, static route, neighbor discovery, solicited-node]
wp: [B1-K2-W1]
related: [ccna-notitie-ipv6-part2, ccna-notitie-ipv6-part1, ccna-notitie-the-ipv4-header, ccna-notitie-static-routing-part2]
rights: Global configuration (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Dit deel rondt IPv6 af. Je ziet de officiële schrijfregels voor IPv6-adressen, de vaste IPv6-header, hoe NDP het werk van ARP overneemt, hoe hosts zichzelf met SLAAC configureren en hoe je statische routes aanmaakt.

## Correctie op eerdere lessen: schrijfregels voor IPv6-adressen

De RFC-eisen voor het weergeven van IPv6-adressen:

- Voorloopnullen MOETEN worden weggelaten.
  - Dit: `2001:0db8:0000:0001:0f2a:4fff:fea3:00b1`
  - Wordt: `2001:db8:0:1:f2a:4fff:fea3:b1`
- `::` MOET worden gebruikt om de langste reeks quartets die alleen uit nullen bestaat te verkorten.
  - Is er maar één quartet met alleen nullen, gebruik dan geen `::`.
  - Dit: `2001:0000:0000:0000:0f2a:0000:0000:00b1`
  - Wordt: `2001::f2a:0:0:b1`
- Zijn er twee even lange reeksen om te verkorten, gebruik `::` dan voor de linker.
  - Dit: `2001:0db8:0000:0000:0f2a:0000:0000:00b1`
  - Wordt: `2001:db8::f2a:0:0:b1`
- De hexadecimale tekens a, b, c, d, e en f MOETEN in kleine letters worden geschreven, niet in hoofdletters.

## IPv6-header

De lengte is altijd 40 bytes (vaste header).

| Veld | Grootte | Uitleg |
|---|---|---|
| Version | 4 bits | Geeft de IP-versie aan. Vaste waarde 6 (`0b0110`) voor IPv6 |
| Traffic Class | 8 bits | Voor QoS (Quality of Service), om verkeer met hoge prioriteit aan te geven, bijvoorbeeld IP-telefoonverkeer of live videogesprekken |
| Flow Label | 20 bits | Identificeert specifieke verkeersstromen ("flows") tussen bron en bestemming |
| Payload Length | 16 bits | Lengte van de payload (het ingekapselde laag 4-segment) in bytes. De IPv6-header zelf telt niet mee, want die is altijd 40 bytes |
| Next Header | 8 bits | Type van de volgende header (de header van het ingekapselde segment), bijvoorbeeld TCP of UDP. Zelfde functie als het veld Protocol in de IPv4-header |
| Hop Limit | 8 bits | Wordt met 1 verlaagd telkens als een router het packet doorstuurt. Bij 0 wordt het packet weggegooid (vergelijkbaar met het IPv4 TTL-veld) |
| Source Address | 128 bits | Bronadres van het packet |
| Destination Address | 128 bits | Bestemmingsadres van het packet |

## Solicited-node multicast-adres

Een IPv6 solicited-node multicast-adres wordt berekend uit een unicastadres.

Zo genereer je het:

1. Neem het prefix `FF02::1:FF00:0/104`.
2. Plak de laatste 24 bits (de laatste 6 hex-cijfers) van het unicastadres erachter.

```text
Unicast:          2001:db8:0:1:0:ff:fe12:3456
Laatste 24 bits:                       12:3456
Solicited-node:   FF02::1:FF12:3456
```

Op een IPv6-interface treed je automatisch toe tot een aantal groepen (zoals alle nodes `FF02::1` en het solicited-node-adres), die je in de uitvoer van `show ipv6 interface` terugziet.

## Neighbor Discovery Protocol (NDP)

- NDP is een protocol dat bij IPv6 hoort.
- Het heeft meerdere functies. Eén daarvan is het vervangen van ARP, dat in IPv6 niet meer wordt gebruikt.
- De ARP-achtige functie van NDP gebruikt ICMPv6 en solicited-node multicast-adressen om het MAC-adres van andere hosts te leren. ARP in IPv4 gebruikt broadcastberichten.

Er worden twee berichttypen gebruikt:

1. Neighbor Solicitation (NS), ICMPv6 Type 135.
2. Neighbor Advertisement (NA), ICMPv6 Type 136.

De NS vraagt naar het MAC-adres bij een IPv6-adres, de NA bevat het antwoord. De uitkomst wordt opgeslagen in de IPv6 neighbor table.

```cisco
R1# show ipv6 neighbors
```

### Routers ontdekken

Een andere functie van NDP laat hosts automatisch routers op het lokale netwerk ontdekken. Daarvoor worden twee berichten gebruikt.

Router Solicitation (RS):

- ICMPv6 Type 133.
- Verstuurd naar multicast-adres `FF02::2` (alle routers).
- Vraagt alle routers op de lokale link zich bekend te maken.
- Wordt verstuurd wanneer een interface wordt ingeschakeld of een host op het netwerk wordt aangesloten.

Router Advertisement (RA):

- ICMPv6 Type 134.
- Verstuurd naar multicast-adres `FF02::1` (alle nodes).
- De router kondigt zijn aanwezigheid aan, plus andere informatie over de link.
- Wordt verstuurd als antwoord op RS-berichten.
- Wordt ook periodiek verstuurd, ook als de router geen RS heeft ontvangen.

## SLAAC

SLAAC staat voor Stateless Address Auto-Configuration.

- Hosts gebruiken de RS/RA-berichten om het IPv6-prefix van de lokale link te leren (bijvoorbeeld `2000:db8::/64`) en genereren daarna automatisch een IPv6-adres.
- Met `ipv6 address <prefix>/<prefix-length> eui-64` moet je het prefix handmatig invoeren.
- Met `ipv6 address autoconfig` hoef je het prefix niet in te voeren. Het apparaat leert het prefix van de lokale link via NDP.
- Het apparaat gebruikt EUI-64 voor het interface ID of genereert het willekeurig (afhankelijk van apparaat en fabrikant).

```cisco
R1(config-if)# ipv6 address autoconfig
```

## Duplicate Address Detection (DAD)

Nog een laatste punt over NDP. DAD laat hosts controleren of andere apparaten op de lokale link hetzelfde IPv6-adres gebruiken.

- Elke keer dat een IPv6-interface start (commando `no shutdown`) of er een IPv6-adres op een interface wordt geconfigureerd (op welke manier dan ook: handmatig, SLAAC enzovoort), voert die DAD uit.
- DAD gebruikt twee berichten die je al kent: NS en NA.
- De host stuurt een NS naar zijn eigen IPv6-adres.
  - Krijgt hij geen antwoord, dan weet hij dat het adres uniek is.
  - Krijgt hij wel een antwoord, dan gebruikt een andere host op het netwerk dat adres al.

## IPv6 statische routering

- IPv6-routering werkt hetzelfde als IPv4-routering.
- De twee processen op de router zijn echter gescheiden, en de twee routeringstabellen ook.
- IPv4-routering staat standaard aan.
- IPv6-routering staat standaard uit en moet worden ingeschakeld met `ipv6 unicast-routing`.
- Staat IPv6-routering uit, dan kan de router wel IPv6-verkeer verzenden en ontvangen, maar routeert hij het niet (hij stuurt het niet door tussen netwerken).

```cisco
R1(config)# ipv6 unicast-routing
```

- Voor elk verbonden netwerk wordt automatisch een connected network route (C) toegevoegd.
- Voor elk adres dat op de router is ingesteld wordt automatisch een local host route (L) toegevoegd.
- Routes voor link-local-adressen komen niet in de routeringstabel.

```cisco
R1# show ipv6 route
```

Alles wordt geconfigureerd zoals bij gewone statische routes in IPv4. De waarde [AD] (Administrative Distance) staat in de routeringstabel bij elke route.

### Directly attached static route

Alleen de exit interface wordt opgegeven.

```cisco
R1(config)# ipv6 route <bestemming>/<prefix-length> <exit-interface>
R1(config)# ipv6 route 2001:db8:0:3::/64 g0/0
```

> [!LET OP] In IPv6 kun je geen directly attached static routes gebruiken als de interface een Ethernet-interface is.

### Recursive static route

Alleen de next hop wordt opgegeven.

```cisco
R1(config)# ipv6 route <bestemming>/<prefix-length> <next-hop>
R1(config)# ipv6 route 2001:db8:0:3::/64 2001:db8:0:12::2
```

### Fully specified static route

Zowel de exit interface als de next hop worden opgegeven.

```cisco
R1(config)# ipv6 route <bestemming>/<prefix-length> <exit-interface> <next-hop>
R1(config)# ipv6 route 2001:db8:0:3::/64 g0/0 2001:db8:0:12::2
```

## Soorten statische routes (voorbeelden)

De routes hieronder zijn allemaal recursive: ze geven de next hop op.

### Network route

```cisco
R1(config)# ipv6 route 2001:db8:0::/64 2001:db8:0:12::2
```

Dit is een route naar het netwerk van R3/PC2 via de G0/0-interface van R2 (gedaan in de lab van dag 32).

### Host route

```cisco
R2(config)# ipv6 route 2001:db8:0:1::100/128 2001:db8:0:12::1
R2(config)# ipv6 route 2001:db8:0:3::100/128 2001:db8:0:23::2
```

Dit zijn routes van R2 naar PC1 en PC2 met als next hop de G0/0-adressen van R1 en R3. Let op het prefix /128: zo schrijf je een specifiek IPv6-adres.

### Default route

```cisco
R3(config)# ipv6 route ::/0 2001:db8:0:23::1
```

`::/0` is het IPv6-equivalent van `0.0.0.0/0` in IPv4.

### Floating static route

Hiervoor verhoog je de [AD]-waarde tot boven de AD-waarde van het gebruikte IGP in het netwerk, zodat de route pas actief wordt als de primaire route wegvalt.

```cisco
R1(config)# ipv6 route 2001:db8:0:3::/64 2001:db8:0:13::3 200
```

### Link-local next hops

Je moet de interfacenaam opgeven als je een link-local-adres als next hop gebruikt. Dat is precies zoals een fully specified static route.

```cisco
R1(config)# ipv6 route 2001:db8:0:3::/64 g0/0 fe80::2
```

## Onthoud

- Schrijfregels: voorloopnullen weg, `::` voor de langste nulreeks (bij gelijkspel de linker), kleine letters.
- De IPv6-header is altijd 40 bytes met 8 velden. Next Header lijkt op Protocol, Hop Limit op TTL.
- NDP vervangt ARP met NS (type 135) en NA (type 136), en vindt routers met RS (type 133, naar FF02::2) en RA (type 134, naar FF02::1).
- SLAAC leert het prefix via RA. `ipv6 address autoconfig` hoeft het prefix niet te kennen.
- DAD stuurt een NS naar het eigen adres. Een antwoord betekent een duplicaat.
- IPv6-routering staat standaard uit: schakel in met `ipv6 unicast-routing`.
- Statische routes: directly attached (niet op Ethernet), recursive en fully specified. Default route is `::/0`, host route is `/128`.
- Bij een link-local next hop moet je ook de exit interface opgeven.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 33: IPv6 (deel 3), uitleg](https://www.youtube.com/watch?v=rwkHfsWQwy8)
- [Dag 33: lab, IPv6 configureren (deel 3)](https://www.youtube.com/watch?v=WSBEVFANMmc)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
