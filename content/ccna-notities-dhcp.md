---
id: ccna-notitie-dhcp
title: DHCP - Dynamic Host Configuration Protocol
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe DHCP hosts automatisch een IP-configuratie geeft via DORA, wanneer een DHCP relay nodig is en hoe je een DHCP-server, relay en client op Cisco IOS instelt.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [DHCP, DORA, DHCP relay, ip helper-address, UDP 67/68]
tags: [ccna, cursusnotities, dhcp, dora, relay agent, ip helper-address, lease, dhcp pool, ipconfig renew]
wp: [B1-K2-W1]
related: [ccna-notitie-dns, ccna-notitie-dhcp-snooping, ccna-notitie-tcp-and-udp, ccna-notitie-ipv4-addressing-part1]
rights: Privileged EXEC en Global configuration (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

DHCP geeft hosts automatisch hun netwerkinstellingen, zoals IP-adres, subnetmask, default gateway en DNS-server. Je leert de vier DHCP-berichten, de relay agent voor gecentraliseerde servers en de IOS-configuratie.

## Het doel van DHCP

- DHCP laat hosts automatisch (dynamisch) verschillende onderdelen van hun netwerkconfiguratie leren, zonder handmatige of statische configuratie.
- Het is een essentieel onderdeel van moderne netwerken.
  - Als je een telefoon of laptop met wifi verbindt, vraag je dan aan de netwerkbeheerder welk IP-adres, subnetmask en default gateway het apparaat moet gebruiken?
- Wordt meestal gebruikt voor clientapparaten (werkstations, telefoons enzovoort).
- Apparaten zoals routers en servers worden meestal handmatig geconfigureerd.
- In kleine netwerken (zoals thuisnetwerken) is de router meestal de DHCP-server voor de hosts in het LAN.
- In grote netwerken is de DHCP-server meestal een Windows- of Linux-server.

## Basisfuncties van DHCP

Op een Windows-pc zie je met `ipconfig /all` wat DHCP heeft toegewezen: IP-adres, subnetmask, default gateway, DHCP-server en DNS-server, plus de lease (begin en einde).

```text
C:\> ipconfig /all
```

> [!INFO] In het voorbeeld uit de cursus zijn alle IP-adressen (gateway, DHCP-server, DNS-server) gelijk, omdat het de thuisrouter is die al deze diensten levert.

### ipconfig /release

Geeft het toegewezen IP-adres terug aan de DHCP-server. In een Wireshark-capture zie je een DHCP Release-bericht.

```text
C:\> ipconfig /release
```

### ipconfig /renew

Vraagt een nieuw adres aan.

```text
C:\> ipconfig /renew
```

## Het DHCP-proces (DORA)

Het vernieuwingsproces bestaat uit vier berichten:

| Stap | Bericht | Betekenis |
|---|---|---|
| 1 | DHCP Discover | Zijn er DHCP-servers in dit netwerk? Ik heb een IP-adres nodig |
| 2 | DHCP Offer | Wat dacht je van dit IP-adres? |
| 3 | DHCP Request | Ik wil het IP-adres gebruiken dat is aangeboden |
| 4 | DHCP Ack | Oké, je mag dat adres gebruiken |

```text
Client                          DHCP-server
  |------ DHCP Discover ------->|   (broadcast)
  |<----- DHCP Offer -----------|   (broadcast of unicast)
  |------ DHCP Request -------->|
  |<----- DHCP Ack -------------|
```

### 1. DHCP Discover

- De client stuurt een broadcast: "Zijn er DHCP-servers in dit netwerk? Ik heb een IP-adres nodig."
- Let op het gebruik van de gereserveerde DHCP-poorten: UDP **67** (server) en UDP **68** (client).

### 2. DHCP Offer

- "Wat dacht je van dit IP-adres?"
- Het DHCP Offer-bericht kan een broadcast of unicast zijn.
- In de opties onderaan staan onder meer Message Type, Server ID, Lease Time, Subnet Mask enzovoort.

### 3. DHCP Request

- "Ik wil het IP-adres gebruiken dat is aangeboden."

### 4. DHCP Ack

- "Oké! Je mag dat adres gebruiken."

## DHCP relay

- Sommige netwerkengineers laten elke router als DHCP-server optreden voor zijn aangesloten LAN's.
- Grote bedrijven kiezen vaak voor een gecentraliseerde DHCP-server.
- Bij een gecentraliseerde server ontvangt die de broadcast-DHCP-berichten van de clients niet.
- Om dit op te lossen configureer je een router als DHCP relay agent.
- De router stuurt de broadcast-DHCP-berichten van de clients als unicastberichten door naar de DHCP-server op afstand.

## DHCP configureren in Cisco IOS

### DHCP-server

```cisco
R1(config)# ip dhcp excluded-address 192.168.1.1 192.168.1.10
R1(config)# ip dhcp pool LAN1
R1(dhcp-config)# network 192.168.1.0 255.255.255.0
R1(dhcp-config)# default-router 192.168.1.1
R1(dhcp-config)# dns-server 8.8.8.8
R1(dhcp-config)# domain-name jeremysitlab.com
R1(dhcp-config)# lease 3 12 30
```

| Commando | Doel |
|---|---|
| `ip dhcp excluded-address low [high]` | Adressen uitsluiten van de pool (bijvoorbeeld voor de router en servers) |
| `ip dhcp pool naam` | Een DHCP-pool aanmaken |
| `network adres mask` | Het netwerk waaruit adressen worden uitgedeeld |
| `default-router adres` | De default gateway voor clients |
| `dns-server adres` | De DNS-server voor clients |
| `domain-name naam` | De domeinnaam voor clients |
| `lease dagen [uren] [minuten]` | De leaseduur (standaard 1 dag) |

### Controleren: show ip dhcp binding

```cisco
R1# show ip dhcp binding
```

De uitvoer toont welke IP-adressen aan welke MAC-adressen zijn toegewezen, plus het einde van de lease en het type.

### DHCP relay agent

Je configureert dit op de interface die naar de clients kijkt (de interface waar de broadcast binnenkomt).

```cisco
R1(config)# interface g0/0
R1(config-if)# ip helper-address 10.0.0.100
```

> [!LET OP] De relay agent moet connectiviteit hebben met de DHCP-server.

### DHCP-client

Een Cisco-apparaat (bijvoorbeeld een router met een interface naar een ISP) kan zelf een adres via DHCP ophalen.

```cisco
R1(config)# interface g0/1
R1(config-if)# ip address dhcp
R1(config-if)# no shutdown
```

## Commando's op een rij

| Doel | Commando |
|---|---|
| Adressen uitsluiten | `ip dhcp excluded-address` |
| Pool aanmaken | `ip dhcp pool naam` |
| Netwerk, gateway, DNS instellen | `network`, `default-router`, `dns-server` |
| Relay agent | `ip helper-address server-ip` |
| Interface als DHCP-client | `ip address dhcp` |
| Toewijzingen tonen | `show ip dhcp binding` |
| Windows: adres vrijgeven/vernieuwen | `ipconfig /release`, `ipconfig /renew` |

## Onthoud

- DHCP geeft clients automatisch IP-adres, subnetmask, default gateway, DNS enzovoort.
- DORA: Discover, Offer, Request, Acknowledge. Poorten: UDP 67 (server) en 68 (client).
- Discover is een broadcast. Offer kan broadcast of unicast zijn.
- Bij een centrale DHCP-server in een ander subnet is een relay agent nodig: `ip helper-address` zet de broadcast om in unicast.
- Servers en routers krijgen meestal een statisch adres. Sluit die adressen uit met `ip dhcp excluded-address`.
- Controleer met `show ip dhcp binding`.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 39: DHCP, uitleg](https://www.youtube.com/watch?v=hzkleGAC2_Y)
- [Dag 39: lab, DHCP](https://www.youtube.com/watch?v=cgMsoIQB9Wk)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
