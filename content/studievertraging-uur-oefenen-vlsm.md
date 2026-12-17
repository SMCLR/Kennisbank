---
id: studievertraging-oefenen-vlsm
title: 'Onderwerp 17 oefenen (VLSM): subnetten op maat maken voor een IP-plan in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Rekenen
description: Leer in simpele taal hoe je met VLSM een groot IP-blok opknipt in subnetten van verschillende grootte, zonder adressen te verspillen of te laten overlappen.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: IPv4 / VLSM (CIDR)
difficulty: gemiddeld
tech: [VLSM, Subnetting, CIDR, IPv4, Cisco IOS, Router, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, vlsm, subnetting, cidr, ip-plan, subnetmasker, prefix, router, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-ipv4-adressering-subnetting-vlsm, cisco-lab-sjabloon-vlsm-ip-plan, studievertraging-oefenen-statische-routes]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je hebt één grote zaal met 256 stoelen. Je wilt daar drie ruimtes van maken: een klaslokaal voor 50 mensen, een kantoor voor 20 mensen en een spreekkamertje voor 2 mensen. Hak je de zaal in gelijke stukken, dan krijgt het spreekkamertje ineens 64 stoelen. Zonde: 62 stoelen blijven altijd leeg!

**VLSM (Variable Length Subnet Mask)** lost dat op. Met VLSM knip je kamers van verschillende grootte uit één grote zaal. Het klaslokaal krijgt 64 stoelen, het kantoor 32 en het spreekkamertje maar 4. De rest van de zaal houd je over voor later.

De gouden regel: **knip altijd van groot naar klein**. Begin met de grootste kamer en schuif de muur daarna op voor de volgende. Doe je het andersom, dan komen je muren scheef uit en gaan kamers overlappen.

> [!INFO] In elke kamer zijn **2 adressen bezet**: het eerste is het naambordje (**netwerkadres**) en het laatste is de omroep (**broadcastadres**). Een kamer van 4 adressen biedt dus plek aan `4 - 2 = 2` apparaten.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **VLSM** | Subnetten van verschillende grootte knippen uit één IP-blok, zonder verspilling. |
| **Prefix (`/26`, `/27`, `/30`)** | Korte maat van de kamer. Hoe **hoger** het getal, hoe **kleiner** de kamer. |
| **Subnetmasker** | Lange maat van de kamer, zoals `255.255.255.192` (`/26`). Hieraan zien apparaten waar de muren staan. |
| **Blokgrootte** | Aantal adressen in één kamer (altijd een macht van 2: `4`, `8`, `16`, `32`, `64`, `128`, `256`). |
| **Netwerkadres** | Eerste adres van de kamer (de naam). Geef je nooit aan een pc. |
| **Broadcastadres** | Laatste adres van de kamer. Bereikt iedereen in die kamer tegelijk. |
| **Overlap** | Twee kamers claimen dezelfde adressen. Een Cisco-router weigert dit direct. |

> [!TIP] Kies de kleinste macht van 2 waarin `hosts + 2` past. Voor 50 pc's heb je 52 adressen nodig -> blok **64** (`/26`). Voor 2 routers heb je 4 adressen nodig -> blok **4** (`/30`).

## Stap voor stap oefenen (3 kleine opdrachten)

We krijgen de zaal **`192.168.10.0/24`** (`.0` t/m `.255`) en knippen drie kamers: **LAN A** (50 pc's), **LAN B** (20 pc's) en een **WAN-link** (2 router-interfaces).

Open **Packet Tracer** en plaats twee 2911-routers en twee pc's:

```text safe
PC1 ---- R1 ======= R2 ---- PC2
```

Verbind alles met het bliksem-icoontje (of drie kruiskabels / *Copper Cross-Over*):
- PC1 (`Fa0`) aan R1 `Gi0/0` (LAN A)
- R1 `Gi0/1` aan R2 `Gi0/1` (WAN-link)
- R2 `Gi0/0` aan PC2 (`Fa0`) (LAN B)

### Oefening 1: VLSM-plan uitrekenen en op de routers instellen

We knippen **`192.168.10.0/24`** van **groot naar klein**:

| Ruimte | Nodig | Blok | Prefix | Masker | Netwerk | Bruikbaar | Broadcast |
|---|---|---|---|---|---|---|---|
| **LAN A** | 50 | 64 | `/26` | `255.255.255.192` | `192.168.10.0` | `.1`–`.62` | `.63` |
| **LAN B** | 20 | 32 | `/27` | `255.255.255.224` | `192.168.10.64` | `.65`–`.94` | `.95` |
| **WAN** | 2 | 4 | `/30` | `255.255.255.252` | `192.168.10.96` | `.97`–`.98` | `.99` |

Elke muur sluit aan: na `.63` start `.64`, na `.95` start `.96`. Alles vanaf `.100` t/m `.255` (156 adressen) blijft vrij!

Dit IP-plan voeren we in:

| Apparaat | Interface | IP-adres | Masker | Gateway |
|---|---|---|---|---|
| **PC1** | Fa0 | `192.168.10.10` | `255.255.255.192` | `192.168.10.1` |
| **R1** | Gi0/0 (LAN A) | `192.168.10.1` | `255.255.255.192` | — |
| **R1** | Gi0/1 (WAN) | `192.168.10.97` | `255.255.255.252` | — |
| **R2** | Gi0/1 (WAN) | `192.168.10.98` | `255.255.255.252` | — |
| **R2** | Gi0/0 (LAN B) | `192.168.10.65` | `255.255.255.224` | — |
| **PC2** | Fa0 | `192.168.10.70` | `255.255.255.224` | `192.168.10.65` |

**Stap 1: Stel de VLSM-interfaces op R1 in**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.192
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ip address 192.168.10.97 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Stel de VLSM-interfaces op R2 in**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R2
R2(config)# interface gigabitethernet0/0
R2(config-if)# ip address 192.168.10.65 255.255.255.224
R2(config-if)# no shutdown
R2(config-if)# exit
R2(config)# interface gigabitethernet0/1
R2(config-if)# ip address 192.168.10.98 255.255.255.252
R2(config-if)# no shutdown
R2(config-if)# end
```

**Stap 3: Controleer op R1 dat hij meerdere maskers herkent**

```cisco safe
R1# show ip route
```

```text output
     192.168.10.0/24 is variably subnetted, 4 subnets, 3 masks
C       192.168.10.0/26 is directly connected, GigabitEthernet0/0
L       192.168.10.1/32 is directly connected, GigabitEthernet0/0
C       192.168.10.96/30 is directly connected, GigabitEthernet0/1
L       192.168.10.97/32 is directly connected, GigabitEthernet0/1
```

De regel `variably subnetted` is het bewijs van VLSM: R1 ziet `/26` op `Gi0/0` en `/30` op `Gi0/1` uit hetzelfde `/24`-blok.

***

### Oefening 2: Pc's instellen, routes toevoegen en pingen

Geef de pc's hun adres en vertel beide routers via `ip route` waar het andere VLSM-subnet ligt.

**Stap 1: Stel PC1 en PC2 in (Desktop > IP Configuration)**

- **PC1:** IP `192.168.10.10`, masker `255.255.255.192`, gateway `192.168.10.1`.
- **PC2:** IP `192.168.10.70`, masker `255.255.255.224`, gateway `192.168.10.65`.

**Stap 2: Voeg de statische routes toe op R1 en R2**

```cisco change
R1# configure terminal
R1(config)# ip route 192.168.10.64 255.255.255.224 192.168.10.98
R1(config)# end
```

```cisco change
R2# configure terminal
R2(config)# ip route 192.168.10.0 255.255.255.192 192.168.10.97
R2(config)# end
```

**Stap 3: Controleer op R1 en ping vanaf PC1**

```cisco safe
R1# show ip route static
```

```text output
     192.168.10.0/24 is variably subnetted, 5 subnets, 4 masks
S       192.168.10.64/27 [1/0] via 192.168.10.98
```

Open op **PC1** de **Command Prompt** en typ `ping 192.168.10.70`. Na hooguit één timeout (ARP) krijg je antwoord:

```text output
Reply from 192.168.10.70: bytes=32 time=1ms TTL=126
```

Alle drie je VLSM-kamers (`/26`, `/27` en `/30`) werken samen!

> [!TIP] Opfrissen hoe `ip route` werkt? Zie [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes).

***

### Oefening 3: Mini-fout-experiment — overlappende kamers testen

We maken bewust de bekendste VLSM-fout: een nieuw subnet aanmaken dat stiekem een stukje van LAN A inpikt.

**Stap 1: Geef op R1 een virtuele test-interface (`Loopback0`) een overlappend adres**

```cisco change
R1# configure terminal
R1(config)# interface loopback 0
R1(config-if)# ip address 192.168.10.50 255.255.255.224
```

Cisco IOS blokkeert dit meteen:

```text output
% 192.168.10.32 overlaps with GigabitEthernet0/0
```

`.50` met `/27` (blok 32) valt in `.32`–`.63`. Maar `Gi0/0` bezet al `.0`–`.63`! De kamers overlappen.

**Stap 2: Pak een vrij blok uit de restruimte (vanaf `.100`) en ruim daarna op**

Na `.99` is `.100` het eerste vrije `/30`-blok (`.100`–`.103`, deelbaar door 4). `.101` werkt wel:

```cisco change
R1(config-if)# ip address 192.168.10.101 255.255.255.252
R1(config-if)# end
```

```cisco safe
R1# show ip interface brief
```

Je ziet `Loopback0` op `192.168.10.101` met status `up / up`. Ruim hem daarna weer op met `no interface loopback 0` in `configure terminal`.

> [!LET OP] Een router waarschuwt direct bij overlap, maar een pc niet als je daar het verkeerde subnetmasker invult (zoals `255.255.255.0`). Controleer het masker dus altijd op zowel router als pc.

## Kleine testvragen (check of je het snapt)

Beantwoord deze 4 vragen eerst uit je hoofd.

1. Waarom reken je bij VLSM altijd van **groot naar klein**?
2. Een kantoor heeft **12 pc's**. Welke blokgrootte en prefix (`/..`) kies je?
3. Wat is het **broadcastadres** van `192.168.10.64/27`, en waar start het volgende subnet?
4. Waarom gebruikt een WAN-link tussen twee routers meestal een **`/30`**?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Dan sluiten alle blokgrenzen (machten van 2) netjes aan en voorkom je overlap. |
| **Vraag 2** | Blok **16** (**`/28`**, `255.255.255.240`): je hebt `12 + 2 = 14` adressen nodig. |
| **Vraag 3** | Broadcast is **`192.168.10.95`** (`64 + 32 - 1`); het volgende subnet start op **`192.168.10.96`**. |
| **Vraag 4** | Blok 4 geeft precies **2 bruikbare adressen** (één per router), zonder verspilling. |

## Wat doe je als het niet werkt?

Lukt het invoeren niet of faalt de ping? Check deze top 3 fouten:

1. **Vergeten `+ 2` op te tellen.** Voor 30 hosts past `/27` (32 adressen) nog net. Voor 31 hosts (of 30 pc's plus 1 router-gateway) heb je al `/26` (64 adressen) nodig.
2. **Verkeerd startadres gekozen.** Een blok van 32 mag alleen starten op een veelvoud van 32 (`.0`, `.32`, `.64`, `.96`). Start je op `.16`, dan schuift de router het terug en krijg je overlap of `Bad mask`.
3. **Verkeerd subnetmasker op een pc.** Packet Tracer vult bij `192.168.x.x` vanzelf `255.255.255.0` in. Pas dat altijd aan naar je VLSM-masker, anders stuurt de pc geen verkeer naar zijn gateway.

## Aftekenlijst (klaar voor het volgende onderwerp?)

Kun je alle vakjes afvinken? Dan kun je zelf een VLSM IP-plan maken!

- [ ] Ik kan uitleggen waarom VLSM adressen bespaart (kamers op maat knippen).
- [ ] Ik reken altijd van **groot naar klein** en tel **2 adressen** (netwerk + broadcast) mee.
- [ ] Ik kan blokgrootte, prefix, masker, bereik en broadcast uitrekenen voor `/26`, `/27` en `/30`.
- [ ] Ik heb het VLSM-plan in Packet Tracer ingesteld en succesvol van PC1 naar PC2 gepingd.
- [ ] Ik herken `overlaps with` en weet hoe ik een vrij blok uit de restruimte kies.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang over binair rekenen en VLSM: [IPv4, subnetting en VLSM (uitgebreid)](cisco-ipv4-adressering-subnetting-vlsm)
- Extra oefenen met een compleet kantoor-IP-plan: [Lab-sjabloon VLSM IP-plan](cisco-lab-sjabloon-vlsm-ip-plan)
