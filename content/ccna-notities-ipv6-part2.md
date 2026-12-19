---
id: ccna-notitie-ipv6-part2
title: IPv6 deel 2 - EUI-64 en de IPv6-adrestypen
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe EUI-64 van een MAC-adres een IPv6 interface-ID maakt en welke IPv6-adrestypen bestaan, van global unicast en link-local tot multicast en anycast.
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [IPv6, EUI-64, link-local, multicast, anycast]
tags: [ccna, cursusnotities, ipv6, eui-64, link-local, unique local, multicast, anycast, global unicast, adrestypen]
wp: [B1-K2-W1]
related: [ccna-notitie-ipv6-part1, ccna-notitie-ipv6-part3, ccna-notitie-ipv4-addressing-part1]
rights: Global configuration en interface configuration (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

IPv6-adressen kun je handmatig invullen, maar een router kan het hostgedeelte ook zelf afleiden uit het MAC-adres. Die methode heet EUI-64. Daarnaast kent IPv6 meerdere soorten adressen met elk een eigen doel: global unicast, unique local, link-local, multicast en anycast.

## IPv6-adres configureren met EUI-64

- EUI staat voor Extended Unique Identifier.
- (Modified) EUI-64 is een methode om een MAC-adres (48 bits) om te zetten naar een 64-bit interface identifier.
- Die interface identifier wordt het hostgedeelte (de laatste 64 bits) van een /64 IPv6-adres.

De stappen:

1. Splits het MAC-adres in twee helften van elk 24 bits.
2. Plaats `FFFE` in het midden (16 bits extra, samen 64 bits).
3. Draai de 7e bit van het eerste byte om (de U/L-bit).

### Voorbeeld

```text
MAC-adres:            782B CBAC 0867
Splitsen:             782B CB  ||  AC 0867
FFFE invoegen:        782B CBFF FEAC 0867

Eerste byte = 78 = 0111 1000
7e bit omdraaien:  0111 1010 = 7A

EUI-64 interface ID:  7A2B CBFF FEAC 0867
```

In de bron staat dit zo uitgelegd: het cijfer 8 bevat de 7e bit, dus `1000` wordt omgedraaid naar `1010`, wat in hex `A` is. Het eerste byte `78` wordt zo `7A`.

### Configuratie

Je geeft alleen het prefix op en laat de router het hostgedeelte berekenen.

```cisco
R1(config)# interface g0/0
R1(config-if)# ipv6 address 2001:db8:0:12::/64 eui-64
R1(config-if)# no shutdown
```

> [!INFO] In het voorbeeld uit de cursus zie je dat een `e` in het adres een `c` wordt. Dat is de 7e bit die wordt omgedraaid (1110 wordt 1100, dat is 12 = hex `c`).

## Waarom wordt de 7e bit omgedraaid?

MAC-adressen zijn op te splitsen in twee typen:

| Type | Betekenis |
|---|---|
| UAA (Universally Administered Address) | Door de fabrikant uniek aan het apparaat toegewezen |
| LAA (Locally Administered Address) | Handmatig toegewezen door een beheerder (met het `mac-address` commando op de interface) of door een protocol. Hoeft niet wereldwijd uniek te zijn |

Je herkent UAA en LAA aan de 7e bit van het MAC-adres, de U/L-bit (Universal/Local):

- U/L-bit 0 = UAA
- U/L-bit 1 = LAA

In IPv6 en EUI-64 is de betekenis omgekeerd:

- U/L-bit 0 = het MAC-adres waarvan de EUI-64 interface ID is gemaakt, was een LAA.
- U/L-bit 1 = het MAC-adres waarvan de EUI-64 interface ID is gemaakt, was een UAA.

## IPv6-adrestypen

### 1. Global unicast

- Global unicast-adressen zijn publieke adressen die over het internet gebruikt kunnen worden.
- Je moet ze registreren om ze te mogen gebruiken.
- Ze zijn publiek en dus wereldwijd uniek.
- Oorspronkelijk gedefinieerd als het blok `2000::/3` (van `2000::` tot `3FFF:FFFF:FFFF:FFFF:FFFF:FFFF:FFFF:FFFF`).
- Nu: alle adressen die niet voor andere doeleinden gereserveerd zijn.

Een global unicast-adres bestaat uit drie delen: het global routing prefix, het subnet ID en het interface ID.

### 2. Unique local

- Unique local-adressen zijn privéadressen die niet over het internet gebruikt kunnen worden.
- Je hoeft ze niet te registreren.
- Je kunt ze vrij gebruiken binnen interne netwerken.
- Ze hoeven niet wereldwijd uniek te zijn (maar zie de opmerking hieronder).
- Ze kunnen niet over het internet worden gerouteerd.

> [!INFO] Adresblok `FC00::/7` (van `FC00::` tot `FDFF:FFFF:FFFF:FFFF:FFFF:FFFF:FFFF:FFFF`). Een latere aanpassing eist dat de 8e bit op 1 staat, dus de eerste twee cijfers zijn in de praktijk `FD`.

Het global ID hoort wel uniek te zijn, zodat adressen niet overlappen wanneer bedrijven fuseren. De opbouw is: `FD` + 40-bit global ID + 16-bit subnet ID + 64-bit interface ID.

### 3. Link-local

- Link-local-adressen worden automatisch gegenereerd op interfaces waarop IPv6 is ingeschakeld.
- Met `ipv6 enable` schakel je IPv6 in op een interface.

```cisco
R1(config-if)# ipv6 enable
```

> [!INFO] Adresblok `FE80::/10` (van `FE80::` tot `FEBF:FFFF:FFFF:FFFF:FFFF:FFFF:FFFF:FFFF`).

- De standaard bepaalt dat de 54 bits na `FE80/10` allemaal 0 zijn. Je ziet link-local-adressen dus niet beginnen met FE9, FEA of FEB, alleen met FE8 (in de praktijk `FE80::`).
- Het interface ID wordt gegenereerd volgens de EUI-64-regels.
- Link-local betekent dat deze adressen worden gebruikt voor communicatie binnen één link (subnet). Een router routeert geen packets met een link-local bestemmingsadres.

Veelvoorkomend gebruik:

- Routing protocol peerings (OSPFv3 gebruikt link-local-adressen voor neighbor adjacencies).
- Next-hop-adres voor statische routes.
- Neighbor Discovery Protocol (NDP, de IPv6-vervanger van ARP) gebruikt link-local-adressen om te werken.

In het schema uit de cursus gebruikt het netwerk link-local-adressen als next-hop voor routering tussen routers.

### 4. Multicast

| Type | Richting |
|---|---|
| Unicast | één-op-één: één bron naar één bestemming |
| Broadcast | één-op-alle: één bron naar alle bestemmingen in het subnet |
| Multicast | één-op-veel: één bron naar meerdere bestemmingen die lid zijn van de specifieke multicastgroep |

> [!INFO] IPv6 gebruikt het bereik `FF00::/8` voor multicast (van `FF00::` tot `FFFF:FFFF:FFFF:FFFF:FFFF:FFFF:FFFF:FFFF`).

> [!LET OP] IPv6 gebruikt geen broadcast. Er bestaat in IPv6 geen broadcastadres.

Je moet het multicastadres voor elk type router of protocol kennen. Het laatste cijfer is gelijk aan dat van het IPv4-equivalent.

| Doel | IPv6 | IPv4-equivalent |
|---|---|---|
| Alle nodes | FF02::1 | |
| Alle routers | FF02::2 | |
| OSPF-routers | FF02::5 | 224.0.0.5 |
| OSPF DR/BDR | FF02::6 | 224.0.0.6 |
| RIP-routers | FF02::9 | 224.0.0.9 |
| EIGRP-routers | FF02::A | 224.0.0.10 |
| PIM-routers | FF02::D | 224.0.0.13 |

### Multicast scopes

IPv6 definieert meerdere multicast scopes die aangeven hoe ver het packet doorgestuurd mag worden. De adressen hierboven gebruiken allemaal de link-local scope (`FF02`), die binnen het lokale subnet blijft.

| Scope | Prefix | Betekenis |
|---|---|---|
| Interface-local | FF01 | Het packet verlaat het lokale apparaat niet. Te gebruiken om verkeer naar een service binnen het lokale apparaat te sturen |
| Link-local | FF02 | Het packet blijft in het lokale subnet. Routers routeren het packet niet tussen subnets |
| Site-local | FF05 | Het packet kan door routers worden doorgestuurd. Beperkt tot één fysieke locatie (niet over een WAN) |
| Organization-local | FF08 | Breder dan site-local: een heel bedrijf of een hele organisatie |
| Global | FF0E | Geen grenzen. Kan over het internet worden gerouteerd |

### 5. Anycast

- Anycast is een nieuwe functie van IPv6.
- Anycast is "één-naar-één-van-vele".
- Meerdere routers krijgen hetzelfde IPv6-adres en adverteren dat adres met een routing protocol.
- Als hosts packets naar dat bestemmingsadres sturen, stuurt het netwerk ze door naar de dichtstbijzijnde router met dat adres (op basis van de routing metric).
- Er is geen specifiek adresbereik voor anycast. Je gebruikt een gewoon unicastadres (global unicast of unique local) en geeft aan dat het anycast is:

```cisco
R1(config-if)# ipv6 address 2000:db8:1:1::99/128 anycast
```

### 6. Overige IPv6-adressen

| Adres | Naam | Gebruik | IPv4-equivalent |
|---|---|---|---|
| `::` | Unspecified address | Wanneer een apparaat zijn IPv6-adres nog niet kent. IPv6 default routes worden geconfigureerd naar `::/0` | 0.0.0.0 |
| `::1` | Loopback address | Test de protocol stack op het lokale apparaat. Berichten naar dit adres worden binnen het lokale apparaat verwerkt en niet naar andere apparaten gestuurd | 127.0.0.0/8 |

## Onthoud

- EUI-64 maakt een 64-bit interface ID uit een 48-bit MAC-adres: splitsen, `FFFE` in het midden, 7e bit omdraaien.
- Commando: `ipv6 address <prefix>/64 eui-64`.
- Global unicast: publiek (`2000::/3` oorspronkelijk). Unique local: privé, `FC00::/7`, in de praktijk `FD`. Link-local: `FE80::/10`, alleen binnen de link.
- Multicast gebruikt `FF00::/8`. IPv6 heeft geen broadcast.
- Belangrijke multicasts: FF02::1 (alle nodes), FF02::2 (alle routers), FF02::5 en FF02::6 (OSPF), FF02::9 (RIP), FF02::A (EIGRP).
- Anycast: hetzelfde adres op meerdere routers, de dichtstbijzijnde wint.
- `::` is het unspecified adres, `::1` is de loopback.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 32: IPv6 (deel 2), uitleg](https://www.youtube.com/watch?v=BrTMMOXFhDU)
- [Dag 32: lab, IPv6 configureren (deel 2)](https://www.youtube.com/watch?v=Zfhpd7dl6QI)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
