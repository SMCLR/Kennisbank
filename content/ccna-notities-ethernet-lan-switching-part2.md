---
id: ccna-notitie-ethernet-lan-switching-part2
title: Ethernet LAN-switching deel 2 - minimale framegrootte, ARP en ping
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert de minimale grootte van een Ethernet-frame, hoe ARP een MAC-adres bij een IP-adres vindt, hoe ping werkt en welke show-commando's je voor ARP en MAC-tabel gebruikt.
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: beginner
tech: [ARP, ping, ICMP, MAC-adrestabel]
tags: [ccna, cursusnotities, Ethernet, ARP, ping, ICMP, MAC address-table, padding, broadcast, unicast]
wp: [B1-K2-W1]
related: [ccna-notitie-ethernet-lan-switching-part1, ccna-notitie-intro-to-cli, ccna-notitie-ipv4-addressing-part1, ccna-notitie-life-of-a-packet]
rights: Privileged EXEC (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Dit deel vult het Ethernet-frame aan met de minimale grootte en padding. Daarna leer je hoe **ARP** het MAC-adres bij een bekend IP-adres vindt, hoe **ping** reachability test en welke IOS-commando's je gebruikt.

## Het Ethernet-frame (herhaling)

```text
Ethernet Header --- DATA (Packet) --- Ethernet Trailer
```

De Ethernet-header bevat 5 velden:

| Veld | Lengte |
| --- | --- |
| Preamble | 7 bytes |
| SFD | 1 byte |
| Destination | 6 bytes |
| Source | 6 bytes |
| Type/Length | 2 bytes |

De Ethernet-trailer bevat 1 veld: **FCS** (Frame Check Sequence), 4 bytes.

De preamble en SFD worden meestal niet als onderdeel van de Ethernet-header gerekend. De grootte van header plus trailer is daarom **18 bytes**:

```text
6 + 6 + 2 + 4 = 18 bytes (de 4 bytes zijn de FCS)
```

## Minimale framegrootte en padding

- De minimale grootte van een Ethernet-frame (header + payload [packet] + trailer) is **64 bytes**.
- 64 bytes min 18 bytes (header + trailer) = **46 bytes**.
- De minimale data-payload (packet) is dus **46 bytes**.
- Is de payload kleiner dan 46 bytes, dan worden **padding bytes** (een reeks 0'en) toegevoegd totdat de payload 46 bytes is.

## ARP - Address Resolution Protocol

Wil een pc een packet sturen naar een bestemming waarvan hij het IP-adres kent maar het MAC-adres niet, dan stuurt hij eerst een **ARP Request** om het MAC-adres van die bestemming te leren.

- ARP staat voor Address Resolution Protocol.
- Het wordt gebruikt om het Layer 2-adres (MAC-adres) bij een bekend Layer 3-adres (IP-adres) te vinden.
- Het bestaat uit twee berichten: **ARP Request** (bron) en **ARP Reply** (bestemming).
- Een ARP Request is een **broadcast**: verstuurd naar alle hosts in het netwerk, behalve de host van wie het verzoek komt.

Een ARP Request-frame bevat:

- Source IP-adres
- Destination IP-adres
- Source MAC-adres
- Broadcast MAC-adres: `FFFF.FFFF.FFFF`

Een ARP Reply-frame bevat:

- Source IP-adres
- Destination IP-adres
- Source MAC-adres
- Destination MAC-adres

Een ARP Reply is een **known unicast**-frame: het gaat alleen naar de host die het ARP Request stuurde.

## Ping

- Een netwerkhulpmiddel om reachability te testen.
- Meet de round-trip time.
- Gebruikt twee berichten: **ICMP Echo Request** en **ICMP Echo Reply**.
- Is unicast.
- Commando: `ping <ip-adres>`

Standaard stuurt Cisco IOS 5 ICMP-requests/replies (standaardgrootte 100 bytes).

- Een punt (`.`) is een mislukte ping.
- Een uitroepteken (`!`) is een geslaagde ping.

## Nuttige Cisco IOS-commando's (vanuit Privileged EXEC)

De ARP-tabel van een host bekijk je met:

```cisco
PC1# show arp
```

De MAC-adrestabel van een switch bekijk je met:

```cisco
SW1# show mac address-table
```

De uitvoer toont de kolommen:

```text
Vlan --- MAC Address --- Type --- Ports (interfaces)
```

Vlan staat voor Virtual Local Area Network.

De MAC-adrestabel wissen:

```cisco
SW1# clear mac address-table dynamic
SW1# clear mac address-table dynamic address <mac-adres>
SW1# clear mac address-table dynamic interface <interface>
```

- Zonder opties wist het commando de hele MAC-tabel van de switch.
- Met een MAC-adres wist het alleen dat specifieke adres.
- Met een interfacenaam wist het de entries van die interface.

## Onthoud

- Header plus trailer zijn 18 bytes (zonder preamble en SFD). Minimale framegrootte is 64 bytes, minimale payload 46 bytes. Padding is een reeks 0'en.
- ARP vindt het MAC-adres bij een IP-adres. ARP Request is broadcast (`FFFF.FFFF.FFFF`), ARP Reply is unicast.
- Ping gebruikt ICMP Echo Request en Reply. Standaard 5 pings van 100 bytes. `!` is succes, `.` is mislukt.
- `show arp` toont de ARP-tabel, `show mac address-table` toont de MAC-tabel van de switch, `clear mac address-table dynamic` wist dynamische entries.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 6: Ethernet LAN-switching (deel 2), uitleg](https://www.youtube.com/watch?v=5q1pqdmdPjo)
- [Dag 6: lab, Ethernet-switching analyseren](https://www.youtube.com/watch?v=Ig0dSaOQDI8)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
