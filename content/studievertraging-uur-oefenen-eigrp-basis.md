---
id: studievertraging-oefenen-eigrp-basis
title: 'Onderwerp 27 oefenen (EIGRP basis): buren maken en routes leren in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Routing
description: Leer in simpele taal hoe routers met EIGRP automatisch buren worden, snelle route-weetjes uitwisselen, en hoe je network, wildcard, passive-interface en no auto-summary gebruikt.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: Cisco IOS (Classic EIGRP)
difficulty: gemiddeld
tech: [EIGRP, Routing, Wildcard, Cisco IOS, Router, Packet Tracer]
tags: [eigrp, routing, wildcard, passive-interface, no auto-summary, show ip eigrp neighbors, show ip eigrp topology, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-eigrp-configuratie-troubleshooting, cisco-show-ip-eigrp-neighbors-topology, cisco-eigrp-auto-summary-discontiguous, studievertraging-oefenen-statische-routes]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat jij en je buurman allebei een eigen wijk goed kennen. In plaats van een dik routeboek over te schrijven, wisselen jullie over de schutting snelle weetjes uit: *"Naar de bakker? Snelst via mijn straat!"* Wordt een weg opgebroken, dan roep je meteen even dat die dicht is. Zo weet iedereen binnen een tel de beste route.

**EIGRP (Enhanced Interior Gateway Routing Protocol)** werkt precies zo. Gekoppelde routers zwaaien naar elkaar met een kort **Hello**-berichtje. Hebben ze hetzelfde groepsnummer (het **AS-nummer**), dan worden ze **buren (neighbors)** en delen ze razendsnel hun route-weetjes. Verandert er iets, dan sturen ze alleen dat ene nieuwtje door.

Je hoeft dus geen statische routes meer met de hand in te typen. Je vertelt alleen welke eigen netwerken meedoen; de routers berekenen zelf de snelste route en zetten die met de letter **D** in hun routingtabel.

> [!INFO] In `show ip route` herken je een geleerde EIGRP-route aan de letter **D** (van **DUAL**, het rekenalgoritme achter EIGRP).

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **EIGRP** | Een snel routingprotocol waarbij routers als buren route-weetjes uitwisselen. |
| **AS-nummer (`router eigrp 100`)** | Het groepsnummer. Alleen routers met exact hetzelfde nummer (hier `100`) worden buren. |
| **Wildcard-masker** | Het omgekeerde van een subnetmasker: `0` = moet kloppen, `255` = maakt niet uit (`/24` is `0.0.0.255`, `/30` is `0.0.0.3`). |
| **Neighbor (buur)** | Een direct aangesloten router waarmee EIGRP via Hello-berichten een buurrelatie heeft. |
| **Topology-tabel** | Het kladblok van EIGRP met alle bekende routes en reserveroutes. |
| **Passive-interface** | Zet EIGRP Hello-berichten stil op een poort (richting pc's), terwijl het netwerk wel wordt doorverteld aan buren. |
| **Auto-summary (`no auto-summary`)** | Oud gedrag waarbij routers netwerken grof samenvatten. Met `no auto-summary` voorkom je routefouten. |
| **D (in `show ip route`)** | Een route die via EIGRP is geleerd. |

> [!TIP] Wil je eerst het verschil met handmatige routes opfrissen? Kijk dan bij [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw dit netwerk met twee **2911**-routers (**R1**, **R2**) en twee pc's (**PC1**, **PC2**):

```text safe
PC1 ---- [Gi0/0] R1 [Gi0/1] ======= [Gi0/1] R2 [Gi0/0] ---- PC2
```

Verbind **PC1** (`FastEthernet0`) met **R1** (`Gi0/0`), **R1** (`Gi0/1`) met **R2** (`Gi0/1`) en **R2** (`Gi0/0`) met **PC2** (`FastEthernet0`) via kruiskabels (of de automatische kabel). Gebruik dit IP-plan:

| Apparaat | Interface | IP-adres | Subnetmasker | Gateway |
|---|---|---|---|---|
| **PC1** | `FastEthernet0` | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |
| **R1** | `Gi0/0` / `Gi0/1` | `192.168.10.1` / `10.0.12.1` | `/24` / `255.255.255.252` | n.v.t. |
| **R2** | `Gi0/1` / `Gi0/0` | `10.0.12.2` / `192.168.20.1` | `255.255.255.252` / `/24` | n.v.t. |
| **PC2** | `FastEthernet0` | `192.168.20.10` | `255.255.255.0` | `192.168.20.1` |

Stel eerst op **PC1** en **PC2** de IP-instellingen in via **Desktop > IP Configuration**.

### Oefening 1: IP-adressen en EIGRP aanzetten

We stellen de interfaces in en starten **EIGRP 100** met `no auto-summary` en `network` plus wildcard-masker.

**Stap 1: Configureer R1**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ip address 10.0.12.1 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# router eigrp 100
R1(config-router)# no auto-summary
R1(config-router)# network 192.168.10.0 0.0.0.255
R1(config-router)# network 10.0.12.0 0.0.0.3
R1(config-router)# end
```

**Stap 2: Configureer R2**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R2
R2(config)# interface gigabitethernet0/0
R2(config-if)# ip address 192.168.20.1 255.255.255.0
R2(config-if)# no shutdown
R2(config-if)# exit
R2(config)# interface gigabitethernet0/1
R2(config-if)# ip address 10.0.12.2 255.255.255.252
R2(config-if)# no shutdown
R2(config-if)# exit
R2(config)# router eigrp 100
R2(config-router)# no auto-summary
R2(config-router)# network 192.168.20.0 0.0.0.255
R2(config-router)# network 10.0.12.0 0.0.0.3
R2(config-router)# end
```

Direct daarna zie je een melding dat er een nieuwe buur is (`Neighbor 10.0.12.1 (GigabitEthernet0/1) is up: new adjacency`).

> [!LET OP] Op een 2911-router in Packet Tracer (IOS 15) staat `no auto-summary` vaak al standaard aan, zodat je het niet altijd ziet in `show running-config`. Op oudere routers (1841/2811 met IOS 12) staat `auto-summary` nog wel aan. Typ `no auto-summary` daarom altijd mee.

***

### Oefening 2: Buren, topologie en routes bekijken

Bekijk op **R1** of R2 als buur verschijnt en of het netwerk van PC2 is geleerd:

```cisco safe
R1# show ip eigrp neighbors
R1# show ip eigrp topology
R1# show ip route eigrp
```

Voorbeeld van `show ip eigrp neighbors`:

```text output
EIGRP-IPv4 Neighbors for AS(100)
H   Address         Interface       Hold Uptime   SRTT   RTO  Q  Seq
                                    (sec)         (ms)       Cnt Num
0   10.0.12.2       Gi0/1             13 00:01:42   12   200  0  5
```

Buur `10.0.12.2` (R2) is zichtbaar via `Gi0/1`. Voorbeeld van `show ip eigrp topology`:

```text output
EIGRP-IPv4 Topology Table for AS(100)/ID(192.168.10.1)
Codes: P - Passive, A - Active, U - Update, Q - Query, R - Reply,
       r - reply Status, s - sia Status

P 192.168.10.0/24, 1 successors, FD is 2816
        via Connected, GigabitEthernet0/0
P 10.0.12.0/30, 1 successors, FD is 2816
        via Connected, GigabitEthernet0/1
P 192.168.20.0/24, 1 successors, FD is 3072
        via 10.0.12.2 (3072/2816), GigabitEthernet0/1
```

De **P** (**Passive**) voor elke route is goed nieuws: de route is stabiel. Bij `show ip route eigrp` staat `192.168.20.0/24` nu met een **D**. Test dit vanaf **PC1** (Command Prompt):

```text safe
ping 192.168.20.10
```

Na een eventuele eerste time-out (ARP) krijg je direct antwoorden terug!

***

### Oefening 3: Onnodig geklets stoppen met `passive-interface`

R1 stuurt nu elke 5 seconden EIGRP Hello-berichten richting PC1. Een pc snapt dat niet en het is onveilig als iemand daar een eigen router inprikt. Zet daarom op **R1** én **R2** de LAN-poort `GigabitEthernet0/0` op passief:

```cisco change
R1# configure terminal
R1(config)# router eigrp 100
R1(config-router)# passive-interface gigabitethernet0/0
R1(config-router)# end
```

Voer exact dezelfde regels uit op **R2**. Controleer daarna op **R1**:

```cisco safe
R1# show ip protocols
R1# show ip eigrp neighbors
```

Bij `show ip protocols` staat nu `Passive Interface(s): GigabitEthernet0/0`. R2 blijft gewoon buur en een ping van PC1 naar PC2 werkt nog steeds.

## Mini-fout-experiment

Wil je zien wat er misgaat bij een verkeerd AS-nummer? Zet **R2** tijdelijk op AS `200`:

```cisco change
R2# configure terminal
R2(config)# no router eigrp 100
R2(config)# router eigrp 200
R2(config-router)# no auto-summary
R2(config-router)# network 192.168.20.0 0.0.0.255
R2(config-router)# network 10.0.12.0 0.0.0.3
R2(config-router)# end
```

Kijk op **R1** met `show ip eigrp neighbors`: R2 is weg en de ping naar PC2 faalt. Herstel R2 daarna met `no router eigrp 200` en zet `router eigrp 100` (inclusief `network`-regels en `passive-interface gigabitethernet0/0`) weer terug.

## Kleine testvragen (check of je het snapt)

1. R1 draait `router eigrp 100` en R2 draait `router eigrp 10`. Worden ze buren?
2. Wat is het wildcard-masker voor `/30` (`255.255.255.252`)?
3. Je ziet een **P** in `show ip eigrp topology`. Is dat goed of fout?
4. Leert R2 het netwerk `192.168.10.0/24` nog wel als `Gi0/0` op R1 een `passive-interface` is?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **Nee.** Het AS-nummer moet op beide routers exact gelijk zijn. |
| **Vraag 2** | **`0.0.0.3`** (`255.255.255.255` min `255.255.255.252`). |
| **Vraag 3** | **Goed!** **P** (Passive) betekent dat de route stabiel is. |
| **Vraag 4** | **Ja.** Alleen Hello-berichten op `Gi0/0` stoppen; het netwerk wordt gewoon gedeeld met buren. |

## Wat doe je als het niet werkt?

Geen buur in `show ip eigrp neighbors` of geen ping? Check deze top 3 fouten:

1. **Verkeerd AS-nummer.** Controleer met `show ip protocols` of beide routers echt op `eigrp 100` staan.
2. **Verkeerde `network`-regel of wildcard.** Staat de link `10.0.12.0 0.0.0.3` niet onder EIGRP, dan worden er geen Hello-berichten over die kabel gestuurd. Check met `show running-config`.
3. **Verkeerde poort op `passive-interface`.** Zet je per ongeluk `Gi0/1` (de router-link) op passief, dan klapt de buurrelatie direct weg. Check met `show ip protocols`.

> [!TIP] Controleer bij ping-problemen ook altijd of alle routerpoorten op `no shutdown` staan en of beide pc's de juiste gateway hebben.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen hoe EIGRP werkt als buren die snelle weetjes uitwisselen.
- [ ] Ik kan `router eigrp 100`, `no auto-summary` en `network` met wildcard instellen.
- [ ] Ik kan `show ip eigrp neighbors`, `show ip eigrp topology` en `show ip route eigrp` lezen.
- [ ] Ik weet waarom `passive-interface` op de LAN-poort hoort en niet op de router-link.
- [ ] Ik heb met het mini-fout-experiment gezien wat een verkeerd AS-nummer doet.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang en storingen oplossen: [EIGRP configuratie en troubleshooting](cisco-eigrp-configuratie-troubleshooting)
- Uitvoer verder uitdiepen: [show ip eigrp neighbors en topology lezen](cisco-show-ip-eigrp-neighbors-topology)
