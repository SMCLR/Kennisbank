---
id: ccna-notitie-cdp-and-lldp
title: CDP en LLDP - laag 2 discovery-protocollen
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe CDP en LLDP buurapparaten ontdekken, welke timers en multicastadressen ze gebruiken en hoe je ze configureert en controleert op Cisco-apparaten.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: beginner
tech: [CDP, LLDP, IEEE 802.1AB, neighbor table]
tags: [ccna, cursusnotities, cdp, lldp, discovery, neighbor, 802.1AB, holdtime, cdp neighbors]
wp: [B1-K2-W1]
related: [ccna-notitie-network-devices, ccna-notitie-ntp, ccna-notitie-intro-to-cli, ccna-notitie-security-fundamentals]
rights: Global configuration en interface configuration (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Layer 2 discovery-protocollen laten verbonden apparaten informatie over zichzelf delen en die van hun buren ontdekken. CDP is van Cisco, LLDP is een open standaard. Je leert hoe ze werken en hoe je ze instelt.

## Inleiding

- Layer 2 discovery-protocollen zoals CDP en LLDP delen informatie met naburige (direct verbonden) apparaten en ontdekken informatie over hen.
- De gedeelde informatie bevat onder meer:
  - hostname
  - IP-adres
  - apparaattype
  - enzovoort
- **CDP** is een Cisco-eigen protocol.
- **LLDP** is een industriestandaard (IEEE 802.1AB).
- Omdat ze informatie over de apparaten in het netwerk delen, kunnen ze als beveiligingsrisico gelden en worden ze vaak niet gebruikt. De netwerkengineer of beheerder beslist of ze in het netwerk gebruikt worden.

## Cisco Discovery Protocol (CDP)

- CDP is een Cisco-eigen protocol.
- Het staat standaard aan op Cisco-apparaten (routers, switches, firewalls, IP-telefoons enzovoort).

> [!INFO] CDP-berichten worden periodiek verstuurd naar het multicast-MAC-adres `0100.0CCC.CCCC`.

- Ontvangt een apparaat een CDP-bericht, dan verwerkt en verwijdert het dat bericht. Het stuurt het niet door naar andere apparaten.
- Standaard worden CDP-berichten elke **60 seconden** verstuurd.
- Standaard is de CDP holdtime **180 seconden**. Ontvangt een apparaat 180 seconden geen bericht van een buur, dan wordt die buur uit de CDP neighbor table verwijderd.
- Standaard worden CDPv2-berichten verstuurd.

### CDP neighbor table

```cisco
R1# show cdp neighbors
```

| Kolom | Betekenis |
|---|---|
| Device ID | Welke apparaten door CDP zijn ontdekt |
| Local Intrfce | Met welke lokale interface de buren verbonden zijn |
| Holdtime | Aftellende hold-time in seconden (bij 0 wordt het apparaat uit de tabel verwijderd) |
| Capability | Verwijst naar de tabel met capability codes (boven de uitvoer) |
| Platform | Het model van het naburige apparaat |
| Port ID | De poort van de buur waarmee het lokale apparaat verbonden is |

### Uitgebreidere uitvoer

```cisco
R1# show cdp neighbors detail
```

Hierin staat onder meer "Version": welke versie van Cisco IOS op het apparaat draait.

### Een specifiek CDP-neighbor entry tonen

```cisco
R1# show cdp entry hostname
```

### CDP-configuratiecommando's

- CDP staat standaard globaal aan.
- CDP staat standaard ook aan op elke interface.

```cisco
R1(config)# [no] cdp run
R1(config-if)# [no] cdp enable
R1(config)# cdp timer seconds
R1(config)# cdp holdtime seconds
R1(config)# [no] cdp advertise-v2
```

| Doel | Commando |
|---|---|
| CDP globaal in- of uitschakelen | `[no] cdp run` |
| CDP per interface in- of uitschakelen | `[no] cdp enable` |
| CDP-timer instellen | `cdp timer seconds` |
| CDP-holdtime instellen | `cdp holdtime seconds` |
| CDPv2 in- of uitschakelen | `[no] cdp advertise-v2` |

Handige show-commando's:

```cisco
R1# show cdp
R1# show cdp interface
R1# show cdp traffic
```

## Link Layer Discovery Protocol (LLDP)

- LLDP is een industriestandaard (IEEE 802.1AB).
- Het staat op Cisco-apparaten meestal standaard uit en moet handmatig worden ingeschakeld.
- Een apparaat kan CDP en LLDP tegelijk draaien.

> [!INFO] LLDP-berichten worden periodiek verstuurd naar het multicast-MAC-adres `0180.c200.000E`.

- Ontvangt een apparaat een LLDP-bericht, dan verwerkt en verwijdert het dat. Het stuurt het niet door naar andere apparaten.
- Standaard worden LLDP-berichten elke **30 seconden** verstuurd.
- Standaard is de LLDP holdtime **120 seconden**.
- LLDP heeft een extra timer, de "reinitialization delay". Als LLDP wordt ingeschakeld (globaal of op een interface), vertraagt deze timer de feitelijke initialisatie van LLDP (standaard **2 seconden**).

### LLDP-configuratiecommando's

- LLDP staat meestal standaard globaal uit.
- LLDP staat standaard ook uit op elke interface.

```cisco
R1(config)# lldp run
R1(config-if)# lldp transmit
R1(config-if)# lldp receive
R1(config)# lldp timer seconds
R1(config)# lldp holdtime seconds
R1(config)# lldp reinit seconds
```

| Doel | Commando |
|---|---|
| LLDP globaal inschakelen | `lldp run` |
| LLDP verzenden per interface (tx) | `lldp transmit` |
| LLDP ontvangen per interface (rx) | `lldp receive` |
| LLDP-timer instellen | `lldp timer seconds` |
| LLDP-holdtime instellen | `lldp holdtime seconds` |
| LLDP reinit-timer instellen | `lldp reinit seconds` |

> [!LET OP] Je moet zowel `lldp transmit` als `lldp receive` inschakelen om te kunnen verzenden en ontvangen, tenzij je bewust alleen verzenden of alleen ontvangen wilt.

### LLDP controleren

```cisco
R1# show lldp
R1# show lldp neighbors
R1# show lldp neighbors detail
R1# show lldp entry hostname
```

| Doel | Commando |
|---|---|
| LLDP-status tonen | `show lldp` |
| Alle LLDP-buren tonen | `show lldp neighbors` |
| LLDP-buren in detail tonen | `show lldp neighbors detail` |
| Specifiek LLDP-apparaat tonen | `show lldp entry hostname` |

## Vergelijking CDP en LLDP

| Eigenschap | CDP | LLDP |
|---|---|---|
| Type | Cisco-eigen | Industriestandaard (IEEE 802.1AB) |
| Standaard op Cisco | Aan | Uit |
| Multicast-MAC | 0100.0CCC.CCCC | 0180.c200.000E |
| Verzendinterval | 60 s | 30 s |
| Holdtime | 180 s | 120 s |
| Extra timer | - | reinit (2 s) |

## Onthoud

- CDP (Cisco) en LLDP (IEEE 802.1AB) ontdekken direct verbonden buren en delen hostname, IP-adres en apparaattype.
- Berichten worden verwerkt en niet doorgestuurd.
- CDP: standaard aan, 60 s timer, 180 s holdtime, multicast 0100.0CCC.CCCC.
- LLDP: standaard uit, 30 s timer, 120 s holdtime, 2 s reinit, multicast 0180.c200.000E.
- Beide kunnen tegelijk draaien en zijn mogelijk een beveiligingsrisico.
- CDP: `cdp run`, `cdp enable`, `show cdp neighbors [detail]`. LLDP: `lldp run`, `lldp transmit`, `lldp receive`, `show lldp neighbors [detail]`.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 36: CDP en LLDP, uitleg](https://www.youtube.com/watch?v=_hnMZBzXRRk)
- [Dag 36: lab, CDP en LLDP](https://www.youtube.com/watch?v=4s8qqL7R9W8)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
