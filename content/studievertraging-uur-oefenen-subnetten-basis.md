---
id: studievertraging-oefenen-subnetten-basis
title: Onderwerp 16 oefenen (Subnetten): /24, /25 en /26 rekenen en bouwen in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Rekenen
description: Leer in simpele taal hoe je een /24-netwerk opdeelt in /25 en /26, hoe je netwerkadres, broadcast en bruikbare hosts berekent en hoe je dit test in Packet Tracer.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: IPv4 (CIDR /24, /25 en /26)
difficulty: beginner
tech: [IPv4, Subnetting, CIDR, Cisco IOS, Packet Tracer]
tags: [subnetten, subnetmasker, cidr, netwerkadres, broadcast, bruikbare hosts, rekenen, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-ipv4-adressering-subnetting-vlsm, cisco-lab-sjabloon-vlsm-ip-plan, subnetten-uit-het-hoofd-magic-number]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je een grote **flat** hebt met 256 kamers, genummerd van `0` tot en met `255`. Dat is een standaard `/24`-netwerk, zoals `192.168.10.0/24`. Vaak wil je die flat **opdelen in losse appartementen**: één voor administratie, één voor de werkplaats en één voor gasten.

Dat opdelen heet **subnetten**. Je zet muren in de flat. Hoe vaker je een muur zet, hoe meer appartementen je krijgt, maar met minder kamers per appartement. Met `/25` zet je één muur in het midden: **2 appartementen** van 128 nummers. Met `/26` maak je **4 appartementen** van 64 nummers.

In elk appartement mag je twee nummers **nooit** aan een pc geven: het eerste nummer is het bordje op de voordeur (**netwerkadres**) en het laatste is de intercom naar alle kamers tegelijk (**broadcastadres**). De nummers ertussen zijn de **bruikbare hosts**.

> [!INFO] Bruikbare hosts bereken je altijd met **blokgrootte min 2** (het netwerkadres en broadcastadres gaan eraf).

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Subnetten** | Een groot netwerk (de flat) opdelen in kleinere deelnetwerken (appartementen). |
| **Subnetmasker** | Geeft aan welk deel van het IP bij het appartement hoort en welk deel bij de kamer, zoals `255.255.255.128`. |
| **CIDR (`/24`, `/25`, `/26`)** | Korte schrijfwijze voor het subnetmasker: het aantal bits dat vaststaat voor het netwerkdeel. |
| **Netwerkadres** | Eerste IP van een subnet (bordje op de voordeur). Geef je nooit aan een pc of routerpoort. |
| **Broadcastadres** | Laatste IP van een subnet (intercom naar alle kamers). Geef je nooit aan een apparaat. |
| **Bruikbare hosts** | Alle IP-adressen tussen netwerkadres en broadcastadres in. Deze deel je uit aan apparaten. |
| **Default gateway** | De voordeur van je appartement richting de router om met andere subnetten te praten. |

### Spiekbrief voor `/24`, `/25` en `/26`

| CIDR | Subnetmasker | Subnetten (uit `/24`) | Blokgrootte | Bruikbare hosts |
|---|---|---|---|---|
| **`/24`** | `255.255.255.0` | 1 | 256 | 254 |
| **`/25`** | `255.255.255.128` | 2 | 128 | 126 |
| **`/26`** | `255.255.255.192` | 4 | 64 | 62 |

> [!TIP] Subnetmasker snel vinden? Trek de blokgrootte af van `256`. Voor `/25`: `256 - 128 = 128` (`255.255.255.128`). Voor `/26`: `256 - 64 = 192` (`255.255.255.192`).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw deze topologie met **1 router** (**R1**, Cisco 1941 of 2911), **2 switches** (**SW1** en **SW2**, Catalyst 2960, geen config nodig) en **2 pc's** (**PC1** en **PC2**). Verbind met rechte kabels: `R1 G0/0` <-> `SW1` <-> `PC1` en `R1 G0/1` <-> `SW2` <-> `PC2`.

### Oefening 1: De flat in tweeën splitsen (`/25`) en op R1 instellen

We delen `192.168.10.0/24` in tweeën met `/25` (`255.255.255.128`, blokgrootte `128`):

| Onderdeel | Subnet A (`192.168.10.0/25`) | Subnet B (`192.168.10.128/25`) |
|---|---|---|
| **Netwerkadres** | `192.168.10.0` | `192.168.10.128` |
| **Bruikbare hosts** | `192.168.10.1` t/m `.126` | `192.168.10.129` t/m `.254` |
| **Broadcastadres** | `192.168.10.127` | `192.168.10.255` |
| **Router R1 (gateway)** | `G0/0`: `192.168.10.1` | `G0/1`: `192.168.10.129` |
| **PC-adres** | `PC1`: `192.168.10.10` | `PC2`: `192.168.10.130` |

**Stap 1: Stel beide routerpoorten in op R1**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.128
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ip address 192.168.10.129 255.255.255.128
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Stel PC1 en PC2 in (Desktop -> IP Configuration)**

- **PC1**: IP `192.168.10.10`, Mask `255.255.255.128`, Gateway `192.168.10.1`.
- **PC2**: IP `192.168.10.130`, Mask `255.255.255.128`, Gateway `192.168.10.129`.

**Stap 3: Controleer op R1 de twee `/25`-subnetten**

```cisco safe
R1# show ip interface brief
R1# show ip route
```

In `show ip route` zie je beide `/25`-subnetten staan (`C` = *Connected*):

```text output
      192.168.10.0/24 is variably subnetted, 4 subnets, 2 masks
C        192.168.10.0/25 is directly connected, GigabitEthernet0/0
L        192.168.10.1/32 is directly connected, GigabitEthernet0/0
C        192.168.10.128/25 is directly connected, GigabitEthernet0/1
L        192.168.10.129/32 is directly connected, GigabitEthernet0/1
```

***

### Oefening 2: De flat in vieren splitsen (`/26`)

Met `/26` (`255.255.255.192`, blokgrootte `64`) krijg je **4 appartementen** uit `192.168.10.0/24`: `.0`, `.64`, `.128` en `.192`. We bouwen de eerste twee:

| Onderdeel | Subnet 1 (`192.168.10.0/26`) | Subnet 2 (`192.168.10.64/26`) |
|---|---|---|
| **Netwerk / Broadcast** | `.0` / `.63` | `.64` / `.127` |
| **Bruikbare hosts** | `.1` t/m `.62` | `.65` t/m `.126` |
| **Router R1 (gateway)** | `G0/0`: `192.168.10.1` | `G0/1`: `192.168.10.65` |
| **PC-adres** | `PC1`: `192.168.10.10` | `PC2`: `192.168.10.70` |

**Stap 1: Pas R1 aan naar `/26`**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.192
R1(config-if)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ip address 192.168.10.65 255.255.255.192
R1(config-if)# end
```

**Stap 2: Pas PC1 en PC2 aan**

- **PC1**: IP `192.168.10.10`, Mask `255.255.255.192`, Gateway `192.168.10.1`.
- **PC2**: IP `192.168.10.70`, Mask `255.255.255.192`, Gateway `192.168.10.65`.

**Stap 3: Controleer de routeringstabel op R1**

```cisco safe
R1# show ip route connected
```

```text output
C        192.168.10.0/26 is directly connected, GigabitEthernet0/0
C        192.168.10.64/26 is directly connected, GigabitEthernet0/1
```

> [!LET OP] Oudere routers in Packet Tracer tonen soms alleen `C`-regels en geen `L`-regels (`/32`). Dat is normaal.

***

### Oefening 3: Testen met ping tussen beide `/26`-appartementen

**Stap 1: Ping vanaf R1 naar beide pc's**

```cisco safe
R1# ping 192.168.10.10
R1# ping 192.168.10.70
```

```text output
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 192.168.10.70, timeout is 2 seconds:
.!!!!
Success rate is 80 percent (4/5), round-trip min/avg/max = 0/0/1 ms
```

Het eerste puntje `.` is normaal (ARP zoekt eerst het MAC-adres op). De tweede keer zie je `!!!!!` (100%).

**Stap 2: Ping vanaf PC1 (Desktop -> Command Prompt) naar gateway en PC2**

```cmd safe
ping 192.168.10.1
ping 192.168.10.70
```

Krijg je `Reply from 192.168.10.70`? Dan kloppen je `/26`-maskers, host-adressen en gateways!

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst zonder rekenmachine te beantwoorden.

1. Hoeveel **bruikbare hosts** passen er in één `/25`-subnet?
2. Wat is het **broadcastadres** van subnet `192.168.10.64/26`?
3. Mag je het IP-adres `192.168.10.128` met masker `255.255.255.128` aan een pc geven? Waarom wel of niet?
4. Welke **CIDR-notatie** hoort bij het subnetmasker `255.255.255.192`?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **126 bruikbare hosts.** De blokgrootte van `/25` is `128`, min `2` (netwerkadres en broadcastadres) = `126`. |
| **Vraag 2** | **`192.168.10.127`.** Het volgende `/26`-subnet begint bij `.128`, dus het laatste adres van dit subnet is altijd 1 lager: `.127`. |
| **Vraag 3** | **Nee.** Bij `/25` is `192.168.10.128` precies het **netwerkadres** van het tweede subnet. Het eerste bruikbare adres is `.129`. |
| **Vraag 4** | **`/26`.** Want `256 - 64 = 192` (vier subnetten van elk 64 adressen). |

## Wat doe je als het niet werkt?

Lukt de ping tussen PC1 en PC2 niet? Loop deze top 3 beginnersfouten langs:

1. **Verkeerd subnetmasker op pc of router.** Staat PC1 nog op `255.255.255.0` (`/24`) terwijl R1 op `/26` zit, dan denkt PC1 dat PC2 in hetzelfde subnet zit en stuurt het pakket niet naar de router.
2. **Gateway vergeten of uit het verkeerde subnet.** De gateway van PC2 (`192.168.10.64/26`) moet in dát subnet liggen (`192.168.10.65`), niet `192.168.10.1`.
3. **Routerpoort staat nog uit.** Controleer met `show ip interface brief` of `G0/0` en `G0/1` op `up` en `up` staan (anders: `no shutdown`).

### Mini-fout-experiment: Netwerkadres op de router invullen

Probeer op **R1** bewust het netwerkadres (`192.168.10.64`) op `GigabitEthernet0/1` in te stellen:

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/1
R1(config-if)# ip address 192.168.10.64 255.255.255.192
```

Je krijgt direct een foutmelding:

```text output
Bad mask /26 for address 192.168.10.64
```

De router weigert `.64` meteen, omdat dit het bordje op de voordeur (netwerkadres) is. Hetzelfde gebeurt bij broadcastadres `.127`. Typ `end`; het oude, goede adres blijft gewoon staan.

> [!TIP] Krijg je `overlaps with GigabitEthernet0/0`? Dan overlappen twee routerpoorten in hetzelfde subnet. Check je blokgrootte en masker!

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen wat **subnetmasker**, **netwerkadres**, **broadcastadres** en **bruikbare hosts** zijn.
- [ ] Ik ken de blokgrootte, het masker en het aantal hosts van **`/24`**, **`/25`** en **`/26`**.
- [ ] Ik kan voor elk `/25`- en `/26`-subnet in `192.168.10.0/24` netwerk-, host- en broadcastadressen berekenen.
- [ ] Ik heb in Packet Tracer `/25` en `/26` gebouwd en succesvol gepingd tussen PC1 en PC2.
- [ ] Ik weet waarom Cisco IOS `Bad mask` geeft bij een netwerk- of broadcastadres.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Uitgebreide theorie en VLSM: [IPv4-adressering, subnetting en VLSM](cisco-ipv4-adressering-subnetting-vlsm)
- Sneller hoofdrekenen: [Subnetten uit het hoofd (magic number)](subnetten-uit-het-hoofd-magic-number)
- Groter IP-plan oefenen: [Lab-sjabloon VLSM en IP-plan](cisco-lab-sjabloon-vlsm-ip-plan)
