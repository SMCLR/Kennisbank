---
id: ccna-notitie-extended-access-control-lists
title: Extended Access Control Lists (ACL)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert extended ACL's configureren die op protocol, bron, bestemming en poortnummers filteren, ACL's bewerken met sequence numbers en controleren waar ze actief zijn.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [extended ACL, ACE, sequence number, TCP, UDP, ICMP]
tags: [ccna, cursusnotities, acl, extended acl, access list, poortnummers, sequence number, resequence, ip access-group]
wp: [B1-K2-W2]
related: [ccna-notitie-standard-access-control-lists, ccna-notitie-tcp-and-udp, ccna-notitie-security-fundamentals, ccna-notitie-the-ipv4-header]
rights: Global configuration en interface configuration (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Extended ACL's zijn nauwkeuriger dan standard ACL's: ze kunnen naast het bronadres ook naar bestemming, protocol en poortnummers kijken. In dit deel leer je ook hoe je ACL's bewerkt en hoe je controleert waar ze zijn toegepast.

## Nog een manier om numbered ACL's te configureren

- In de vorige les leerde je dat numbered ACL's in global config mode worden geconfigureerd:

```cisco
R1(config)# access-list 1 deny 1.1.1.1
R1(config)# access-list 1 permit any
```

- Named ACL's configureer je met subcommando's in een aparte config mode:

```cisco
R1(config)# ip access-list standard BLOCK_BOB
R1(config-std-nacl)# deny host 1.1.1.1
R1(config-std-nacl)# permit any
```

- In moderne IOS-versies kun je numbered ACL's ook op precies dezelfde manier configureren als named ACL's:

```cisco
R1(config)# ip access-list standard 1
R1(config-std-nacl)# deny host 1.1.1.1
R1(config-std-nacl)# permit any
```

## Voordelen van de named ACL config mode

- Je kunt afzonderlijke regels in de ACL eenvoudig verwijderen met `no entry-number` (het sequence number).

```cisco
R1(config)# ip access-list standard BLOCK_BOB
R1(config-std-nacl)# no 10
```

- Dit werkt niet met numbered access lists die in global config mode zijn aangemaakt.
- Je kunt nieuwe regels tussen andere regels invoegen door het sequence number op te geven.

```cisco
R1(config-std-nacl)# 15 deny host 2.2.2.2
```

## ACL's hernummeren (resequencing)

Er is een resequencing-functie die helpt bij het bewerken van ACL's.

```cisco
R1(config)# ip access-list resequence acl-id starting-seq-num increment
R1(config)# ip access-list resequence BLOCK_BOB 10 10
```

Zo krijgen de regels weer netjes de nummers 10, 20, 30 enzovoort, zodat je weer ruimte hebt om regels in te voegen.

## Extended numbered en named ACL's

- Extended ACL's werken grotendeels hetzelfde als standard ACL's.
- Ze kunnen numbered of named zijn, net als standard ACL's.
  - Numbered ACL's gebruiken de bereiken **100-199** en **2000-2699**.
- Ze worden van boven naar beneden verwerkt, net als standard ACL's.
- Ze kunnen verkeer op meer parameters vergelijken en zijn daarom nauwkeuriger (en complexer) dan standard ACL's.
- We richten ons op deze hoofdparameters:
  - laag 4-protocol en poort
  - bronadres
  - bestemmingsadres

### Syntax

Extended numbered ACL:

```cisco
R1(config)# access-list number [permit | deny] protocol src-ip dest-ip
```

Extended named ACL:

```cisco
R1(config)# ip access-list extended {name | number}
R1(config-ext-nacl)# {seq-num} {permit | deny} protocol src-ip dest-ip
```

## Het protocol vergelijken

Je kunt op een protocolnaam of op het IP-protocolnummer vergelijken. Het IP-protocolnummer is het nummer in het veld Protocol van de IPv4-header.

| Protocol | Nummer |
|---|---|
| ICMP | 1 |
| TCP | 6 |
| UDP | 17 |
| EIGRP | 88 |
| OSPF | 89 |

Met `ip` vergelijk je alle protocollen.

## Het bron- en bestemmings-IP-adres vergelijken

Je kunt een adres opgeven met een wildcard-mask, met `host` (één adres) of met `any` (elk adres).

Dit commando:

```cisco
R1(config-ext-nacl)# deny tcp any 10.0.0.0 0.0.0.255
```

Weigert alle packets die een TCP-segment bevatten van elke bron naar bestemming 10.0.0.0/24.

## Oefenvragen 1

1. Al het verkeer toestaan (`ip` wordt gebruikt voor "alle protocollen"):

```cisco
R1(config-ext-nacl)# permit ip any any
```

2. Voorkomen dat 10.0.0.0/16 UDP-verkeer naar 192.168.1.1/32 stuurt:

```cisco
R1(config-ext-nacl)# deny udp 10.0.0.0 0.0.255.255 host 192.168.1.1
```

3. Voorkomen dat 172.16.1.1/32 hosts in 192.168.0.0/24 kan pingen:

```cisco
R1(config-ext-nacl)# deny icmp host 172.16.1.1 192.168.0.0 0.0.0.255
```

## TCP- en UDP-poortnummers vergelijken

Bij TCP of UDP kun je optioneel de bron- en/of bestemmingspoortnummers opgeven. De poort staat direct na het adres waar hij bij hoort.

```cisco
R1(config-ext-nacl)# permit tcp src-ip [operator src-port] dest-ip [operator dest-port]
```

| Operator | Betekenis |
|---|---|
| eq | gelijk aan (equal) |
| gt | groter dan (greater than) |
| lt | kleiner dan (less than) |
| neq | niet gelijk aan (not equal) |
| range | een bereik van poorten |

Je kunt het poortnummer gebruiken of de naam van de service die een bekend poortnummer heeft (bijvoorbeeld `www`, `telnet`, `ftp`).

## Oefenvragen 2

1. Verkeer van 10.0.0.0/16 toestaan naar de server 2.2.2.2/32 via HTTPS:

```cisco
R1(config-ext-nacl)# permit tcp 10.0.0.0 0.0.255.255 host 2.2.2.2 eq 443
```

2. Alle hosts die UDP-bronpoorten van 20000 tot 30000 gebruiken de toegang tot de server 3.3.3.3/32 weigeren:

```cisco
R1(config-ext-nacl)# deny udp any range 20000 30000 host 3.3.3.3
```

3. Hosts in 172.16.1.0/24 met een TCP-bronpoort groter dan 9999 toegang geven tot alle TCP-poorten op server 4.4.4.4/32, behalve poort 23:

```cisco
R1(config-ext-nacl)# permit tcp 172.16.1.0 0.0.0.255 gt 9999 host 4.4.4.4 neq 23
```

## Voorbeeldnetwerk

Het netwerk heeft R1 met drie interfaces: G0/0 naar de 10.0.x.x-netwerken met SRV1 (10.0.1.100), G0/1 naar 192.168.1.0/24 en G0/2 naar 192.168.2.0/24.

Eisen:

- Hosts in 192.168.1.0/24 mogen SRV1 niet via HTTPS benaderen.
- Hosts in 192.168.2.0/24 mogen 10.0.2.0/24 niet benaderen.
- Geen enkele host in 192.168.1.0/24 of 192.168.2.0/24 mag 10.0.1.0/24 of 10.0.2.0/24 pingen.

### Extended ACL 1 (toegepast op R1 G0/1 inbound)

```cisco
R1(config)# ip access-list extended HTTP_SRV1
R1(config-ext-nacl)# deny tcp 192.168.1.0 0.0.0.255 host 10.0.1.100 eq 443
R1(config-ext-nacl)# permit ip any any
R1(config-ext-nacl)# int g0/1
R1(config-if)# ip access-group HTTP_SRV1 in
```

### Extended ACL 2 (toegepast op R1 G0/2 inbound)

```cisco
R1(config)# ip access-list extended BLOCK_10.0.2.0
R1(config-ext-nacl)# deny ip 192.168.2.0 0.0.0.255 10.0.2.0 0.0.0.255
R1(config-ext-nacl)# permit ip any any
R1(config-ext-nacl)# int g0/2
R1(config-if)# ip access-group BLOCK_10.0.2.0 in
```

### Extended ACL 3 (toegepast op R1 G0/0 outbound)

```cisco
R1(config)# ip access-list extended BLOCK_ICMP
R1(config-ext-nacl)# deny icmp 192.168.1.0 0.0.0.255 10.0.1.0 0.0.0.255
R1(config-ext-nacl)# deny icmp 192.168.1.0 0.0.0.255 10.0.2.0 0.0.0.255
R1(config-ext-nacl)# deny icmp 192.168.2.0 0.0.0.255 10.0.1.0 0.0.0.255
R1(config-ext-nacl)# permit ip any any
R1(config-ext-nacl)# int g0/0
R1(config-if)# ip access-group BLOCK_ICMP out
```

> [!TIP] Extended ACL's plaats je normaal gesproken zo dicht mogelijk bij de bron, omdat ze precies genoeg kunnen filteren om geen ander verkeer te raken. Standard ACL's plaats je dicht bij de bestemming.

## Zien welke ACL's op een interface zijn toegepast

Gebruik `show ip interface` om te zien welke ACL's op een interface zijn toegepast (inbound en outbound), en `show access-lists` om de inhoud en het aantal matches per regel te zien.

```cisco
R1# show access-lists
R1# show ip access-lists
R1# show ip interface g0/1
R1# show running-config | section access-list
```

## Onthoud

- Extended ACL's: nummers 100-199 en 2000-2699, of een naam met `ip access-list extended`.
- Syntax: `{permit | deny} protocol src dest [poort-operator poort]`.
- Protocolnummers: ICMP 1, TCP 6, UDP 17, EIGRP 88, OSPF 89. `ip` = alle protocollen.
- Poortoperatoren: `eq`, `gt`, `lt`, `neq`, `range`.
- Met named (of named-stijl numbered) ACL's kun je regels verwijderen met `no <seq>` en invoegen met een sequence number. Met `ip access-list resequence` hernummer je.
- Vergeet de `permit ip any any` niet aan het eind, anders blokkeert de impliciete deny al het andere verkeer.
- Pas ACL's toe met `ip access-group <naam> {in | out}`.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 35: Uitgebreide ACL's, uitleg](https://www.youtube.com/watch?v=dUttKY_CNXE)
- [Dag 35: lab, uitgebreide ACL's](https://www.youtube.com/watch?v=1cuMzWBrEYs)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
