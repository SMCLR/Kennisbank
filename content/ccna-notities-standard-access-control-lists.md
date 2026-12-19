---
id: ccna-notitie-standard-access-control-lists
title: Standard Access Control Lists (ACL)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe standard ACL's verkeer filteren op bron-IP-adres, hoe numbered en named ACL's worden geconfigureerd en waarom je ze dicht bij de bestemming plaatst.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [ACL, standard ACL, wildcard mask, implicit deny, ACE]
tags: [ccna, cursusnotities, acl, access list, standard acl, wildcard mask, packet filter, implicit deny, named acl]
wp: [B1-K2-W2]
related: [ccna-notitie-extended-access-control-lists, ccna-notitie-security-fundamentals, ccna-notitie-ipv4-addressing-part1, ccna-notitie-ospf-part1]
rights: Global configuration en interface configuration (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Access Control Lists (ACL's) zijn regels waarmee een router bepaalt welk verkeer wordt doorgelaten of geblokkeerd. In dit deel leer je de standard ACL, die alleen naar het bronadres van een packet kijkt.

## Wat zijn ACL's?

- ACL's (Access Control Lists) hebben meerdere toepassingen.
- In deze en de volgende les kijken we naar ACL's vanuit beveiligingsoogpunt.
- ACL's werken als een "packet filter": ze geven de router de opdracht specifiek verkeer toe te staan (permit) of te weigeren (deny).
- ACL's kunnen verkeer filteren op basis van:
  - bron- en bestemmings-IP-adressen
  - bron- en bestemmings-laag 4-poorten
  - enzovoort

## Hoe werken ACL's?

Voorbeeld van de eisen:

- Hosts in 192.168.1.0/24 moeten toegang hebben tot het netwerk 10.0.1.0/24.
- Hosts in 192.168.2.0/24 mogen geen toegang hebben tot het netwerk 10.0.1.0/24.

Belangrijke eigenschappen:

- ACL's worden globaal op de router geconfigureerd (in global config mode).
- Ze zijn een geordende reeks van ACE's (Access Control Entries).
- Een ACL configureren in global config mode zorgt er niet voor dat hij werkt. De ACL moet op een interface worden toegepast.
  - ACL's worden toegepast als inbound of outbound.
- ACL's bestaan uit één of meer ACE's.
- Als een router een packet met de ACL vergelijkt, verwerkt hij de ACE's in volgorde, van boven naar beneden.
- Komt het packet overeen met een ACE, dan voert de router de actie uit en stopt hij met het verwerken van de ACL. Alle regels onder de overeenkomende regel worden genegeerd.

## Implicit deny

- Wat gebeurt er als een packet met geen enkele regel in de ACL overeenkomt?
- Aan het einde van alle ACL's staat een impliciete deny.
- Die zegt tegen de router al het verkeer te weigeren dat met geen enkele geconfigureerde regel overeenkomt.

> [!LET OP] Een ACL met alleen deny-regels blokkeert dus alles. Zet er een `permit any` aan het eind bij als je de rest wilt doorlaten.

## ACL-typen

| Type | Kijkt naar | Nummerbereik |
|---|---|---|
| Standard | Alleen het bron-IP-adres | 1-99 en 1300-1999 |
| Extended | Protocol, bron, bestemming, poorten | 100-199 en 2000-2699 |

Beide typen bestaan als numbered en als named ACL. Extended ACL's komen in de volgende les.

## Standard numbered ACL's

- Vergelijken verkeer alleen op het bron-IP-adres van het packet.
- Numbered ACL's worden herkend aan een nummer (bijvoorbeeld ACL 1, ACL 2).
- Verschillende ACL-typen hebben verschillende nummerbereiken.

> [!INFO] Standard ACL's gebruiken 1-99 en 1300-1999.

Het basiscommando:

```cisco
R1(config)# access-list number {deny | permit} ip wildcard-mask
```

### Voorbeelden

Een specifieke host weigeren. Onthoud dat een wildcard-mask 0.0.0.0 gelijkstaat aan een host (/32).

```cisco
R1(config)# access-list 1 deny 1.1.1.1 0.0.0.0
R1(config)# access-list 1 deny 1.1.1.1
R1(config)# access-list 1 deny host 1.1.1.1
```

Alle drie de regels zijn identiek.

Alle verkeer van elke bron toestaan:

```cisco
R1(config)# access-list 1 permit any
R1(config)# access-list 1 permit 0.0.0.0 255.255.255.255
```

Een beschrijving (remark) bij een ACL zetten:

```cisco
R1(config)# access-list 1 remark ## BLOCK BOB FROM ACCOUNTING ##
```

> [!INFO] De volgorde is belangrijk. Regels worden van boven naar beneden verwerkt, dus specifiekere regels moeten bovenaan staan.

## Een ACL op een interface toepassen

```cisco
R1(config-if)# ip access-group number {in | out}
```

Voorbeeld:

```cisco
R1(config)# interface g0/2
R1(config-if)# ip access-group 1 out
```

In het voorbeeld uit de cursus staat de regel op G0/2 outbound. Waarom?

> [!TIP] Standard ACL's plaats je zo dicht mogelijk bij de bestemming. Ze kijken alleen naar het bronadres. Zou je ze dicht bij de bron plaatsen, dan blokkeer je ook verkeer van die bron naar andere bestemmingen dat je juist wilt toestaan.

## Standard named ACL's

- Standard ACL's vergelijken verkeer alleen op het bron-IP-adres van het packet.
- Named ACL's worden herkend aan een naam (bijvoorbeeld `BLOCK_BOB`).
- Je configureert ze door de "standard named ACL config mode" in te gaan en daarbinnen elke regel in te voeren.

```cisco
R1(config)# ip access-list standard acl-name
R1(config-std-nacl)# [entry-number] {deny | permit} ip wildcard-mask
```

Voorbeeld:

```cisco
R1(config)# ip access-list standard BLOCK_BOB
R1(config-std-nacl)# 10 deny host 192.168.1.10
R1(config-std-nacl)# 20 permit any
R1(config-std-nacl)# exit
R1(config)# interface g0/2
R1(config-if)# ip access-group BLOCK_BOB out
```

### Waarom verandert de volgorde bij het weergeven?

Wanneer je de ACL's met `show access-lists` bekijkt, kan de volgorde van de regels anders zijn dan hoe je ze invoerde. IOS kan bij standard ACL's de regels voor specifieke hosts verplaatsen om de verwerking efficiënter te maken. Dit verandert de uitkomst niet, omdat host-regels elkaar niet overlappen.

```cisco
R1# show access-lists
```

> [!INFO] De simulator van Cisco herschikt deze regels niet.

## Onthoud

- Een ACL is een geordende lijst van ACE's, van boven naar beneden verwerkt. De eerste match wint.
- Aan het eind van elke ACL staat een impliciete deny.
- Een ACL doet niets totdat je hem op een interface toepast met `ip access-group <acl> {in | out}`.
- Standard ACL's: alleen bronadres, nummers 1-99 en 1300-1999.
- `host x.x.x.x` en wildcard `0.0.0.0` betekenen één host. `any` is elk adres.
- Plaats standard ACL's zo dicht mogelijk bij de bestemming.
- Named ACL's gebruik je met `ip access-list standard <naam>`.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 34: Standaard ACL's, uitleg](https://www.youtube.com/watch?v=z023_eRUtSo)
- [Dag 34: lab, standaard ACL's](https://www.youtube.com/watch?v=sJ8PXmiAkvs)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
