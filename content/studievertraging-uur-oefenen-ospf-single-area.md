---
id: studievertraging-oefenen-ospf-single-area
title: 'Onderwerp 25 oefenen (OSPF single-area): routers zelf de weg laten vinden in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Routing
description: Leer in simpele taal hoe OSPFv2 routers automatisch routes laat delen in area 0, hoe je router-id en passive-interface instelt en hoe je buren en routes controleert.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: Cisco IOS (OSPFv2 voor IPv4)
difficulty: gemiddeld
tech: [OSPF, OSPFv2, Routing, Cisco IOS, Router, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, ospf, ospfv2, single-area, area 0, router-id, wildcard mask, passive-interface, show ip ospf neighbor, show ip route ospf, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-statische-routes, cisco-single-area-ospfv2-configuratie, cisco-ospf-neighbor-troubleshooting]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Bij statische routes moet je elke router met de hand de weg wijzen. Met twee routers gaat dat nog prima, maar met twintig routers wordt het gekkenwerk. Komt er een afdeling bij of gaat er een kabel stuk, dan moet je overal zelf de wegwijzers aanpassen.

**OSPF (Open Shortest Path First)** lost dat op. Zie het als **buren die elkaar de kaart van de buurt laten zien**. Elke router schrijft eerst op welke straten (netwerken) er direct aan zijn eigen voordeur liggen. Daarna zwaait hij naar zijn buur-routers en wisselen ze hun kaartjes uit. Binnen een paar seconden heeft elke router dezelfde complete plattegrond en berekent hij zelf de snelste route.

Hier oefenen we **OSPFv2 single-area**. *v2* betekent dat we IPv4 gebruiken. *Single-area* betekent dat alle routers in één wijk zitten: **area 0**.

> [!INFO] Verandert er iets in het netwerk? OSPF-routers vertellen dat vanzelf aan hun buren en passen hun routingtabel automatisch aan.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **OSPFv2** | Een routingprotocol voor IPv4 waarmee routers automatisch routes delen. |
| **Proces-ID (`router ospf 1`)** | Het lokale volgnummer van OSPF op deze router. Hoeft op buren niet gelijk te zijn. |
| **Area 0** | De hoofdwijk. Bij single-area OSPF stop je alle netwerken in `area 0`. |
| **Router-ID** | De unieke naam van een router binnen OSPF, in de vorm van een IP-adres (zoals `1.1.1.1`). |
| **Wildcard mask** | Omgekeerd subnetmasker bij `network`: `0` moet kloppen, `255` maakt niet uit (`0.0.0.255` = `/24`). |
| **Neighbor (buur)** | Een OSPF-router aan dezelfde kabel waarmee deze router kaarten uitwisselt. |
| **Hello-pakket** | Kort "Hallo, ik ben er nog!"-bericht om buren te vinden. |
| **Passive-interface** | Poort die wel op de kaart komt, maar geen Hello-berichten meer stuurt (voor LAN-poorten). |
| **O (in `show ip route`)** | Geeft aan dat een route is geleerd via **O**SPF. |

> [!TIP] Snel een wildcard mask uitrekenen? Trek elk getal van het subnetmasker af van `255`. Zo wordt `255.255.255.0` gelijk aan `0.0.0.255`, en `255.255.255.252` wordt `0.0.0.3`.

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw dit netwerkje met twee routers (bijvoorbeeld 2911) en twee pc's:

```text safe
PC1 ---- R1 ======= R2 ---- PC2
```

Verbind de apparaten met een kruiskabel (of de automatische bliksemschicht-kabel):

- PC1 (`FastEthernet0`) naar R1 `GigabitEthernet0/0` (LAN 1).
- R1 `GigabitEthernet0/1` naar R2 `GigabitEthernet0/1` (link tussen de routers).
- R2 `GigabitEthernet0/0` naar PC2 (`FastEthernet0`) (LAN 2).

Dit is het IP-plan:

| Apparaat | Interface | IP-adres | Subnetmasker | Default gateway |
|---|---|---|---|---|
| PC1 | FastEthernet0 | `192.168.1.10` | `255.255.255.0` | `192.168.1.1` |
| R1 | Gi0/0 (LAN 1) | `192.168.1.1` | `255.255.255.0` | niet nodig |
| R1 | Gi0/1 (naar R2) | `10.0.0.1` | `255.255.255.252` | niet nodig |
| R2 | Gi0/1 (naar R1) | `10.0.0.2` | `255.255.255.252` | niet nodig |
| R2 | Gi0/0 (LAN 2) | `192.168.2.1` | `255.255.255.0` | niet nodig |
| PC2 | FastEthernet0 | `192.168.2.10` | `255.255.255.0` | `192.168.2.1` |

Stel PC1 en PC2 eerst in via **Desktop** en dan **IP Configuration**.

### Oefening 1: Interfaces aanzetten en OSPF opstarten

We geven beide routers hun IP-adressen, zetten OSPF aan, kiezen een duidelijke `router-id` en geven met `network` aan welke netwerken meedoen in `area 0`.

**Stap 1: Stel R1 in**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.1.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ip address 10.0.0.1 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# router ospf 1
R1(config-router)# router-id 1.1.1.1
R1(config-router)# network 192.168.1.0 0.0.0.255 area 0
R1(config-router)# network 10.0.0.0 0.0.0.3 area 0
R1(config-router)# end
```

**Stap 2: Stel R2 in**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R2
R2(config)# interface gigabitethernet0/0
R2(config-if)# ip address 192.168.2.1 255.255.255.0
R2(config-if)# no shutdown
R2(config-if)# exit
R2(config)# interface gigabitethernet0/1
R2(config-if)# ip address 10.0.0.2 255.255.255.252
R2(config-if)# no shutdown
R2(config-if)# exit
R2(config)# router ospf 1
R2(config-router)# router-id 2.2.2.2
R2(config-router)# network 192.168.2.0 0.0.0.255 area 0
R2(config-router)# network 10.0.0.0 0.0.0.3 area 0
R2(config-router)# end
```

Wacht een paar seconden (of klik op **Fast Forward Time**). Je ziet vanzelf een melding dat R1 en R2 buur zijn geworden (`Loading to Full`).

> [!LET OP] Heb je `router-id` pas ná de `network`-regels getypt? Voer dan in privileged mode `clear ip ospf process` uit en bevestig met `yes` om de nieuwe Router-ID actief te maken.

***

### Oefening 2: Buren en geleerde routes controleren

Nu kijken we of de buren elkaar zien en of ze elkaars buurtkaart hebben overgenomen.

**Stap 1: Bekijk de OSPF-buren op R1**

```cisco safe
R1# show ip ospf neighbor
```

```text output
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   FULL/DR         00:00:38    10.0.0.2        GigabitEthernet0/1
```

`Neighbor ID` is `2.2.2.2` (R2) en `State` begint met `FULL`. De buren zijn dus klaar met kaarten delen via `GigabitEthernet0/1`.

**Stap 2: Bekijk alleen de OSPF-routes op R1**

```cisco safe
R1# show ip route ospf
```

```text output
O    192.168.2.0/24 [110/2] via 10.0.0.2, 00:01:14, GigabitEthernet0/1
```

R1 kent nu vanzelf `192.168.2.0/24` via buurman `10.0.0.2`. De **O** staat voor OSPF, `110` is de betrouwbaarheid (Administrative Distance) en `2` is de routekost (hoe lager, hoe sneller).

**Stap 3: Test met ping vanaf PC1**

Open de **Command Prompt** op PC1 en ping `192.168.2.10`. Na de eerste ARP-aanvraag krijg je direct antwoord (`Reply from 192.168.2.10`). Ook het terugpad werkt vanzelf, want R2 leerde `192.168.1.0/24` van R1.

***

### Oefening 3: Passive-interface en het mini-fout-experiment

R1 stuurt nu elke 10 seconden OSPF Hello-berichten naar PC1. PC1 is geen router en doet daar niets mee, en een neprouter op het LAN zou zomaar buur kunnen worden. Met `passive-interface` stop je de Hello-berichten op de LAN-poort, terwijl het netwerk wel bereikbaar blijft.

**Stap 1: Maak de LAN-poort passief op R1 en R2**

```cisco change
R1# configure terminal
R1(config)# router ospf 1
R1(config-router)# passive-interface gigabitethernet0/0
R1(config-router)# end
```

```cisco change
R2# configure terminal
R2(config)# router ospf 1
R2(config-router)# passive-interface gigabitethernet0/0
R2(config-router)# end
```

Ping vanaf PC1 naar `192.168.2.10`: alles werkt nog precies zoals eerst.

**Stap 2: Mini-fout-experiment: zet de verkeerde poort op passief**

Zet nu op R1 expres de link **naar R2** (`GigabitEthernet0/1`) op `passive-interface`:

```cisco change
R1# configure terminal
R1(config)# router ospf 1
R1(config-router)# passive-interface gigabitethernet0/1
R1(config-router)# end
```

Controleer meteen op R1:

```cisco safe
R1# show ip ospf neighbor
R1# show ip route ospf
```

Beide lijstjes zijn leeg! Zonder Hello-berichtjes verbreekt de buurrelatie direct en verdwijnt de route naar `192.168.2.0/24`. Een ping vanaf PC1 faalt nu (`Destination host unreachable`). Herstel de fout weer:

```cisco change
R1# configure terminal
R1(config)# router ospf 1
R1(config-router)# no passive-interface gigabitethernet0/1
R1(config-router)# end
```

Na een paar seconden is buur `2.2.2.2` terug op `FULL` en werkt de ping weer.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst uit je hoofd te beantwoorden.

1. Wat is het juiste wildcard mask voor subnetmasker `255.255.255.0`?
2. Waarom zet je `passive-interface` op de LAN-poort richting pc's?
3. Bij `show ip ospf neighbor` staat `State: FULL/DR`. Is de buurrelatie gelukt?
4. Moeten R1 en R2 bij `router ospf <nummer>` verplicht hetzelfde procesnummer hebben?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | `0.0.0.255` (elk getal van `255.255.255.0` aftrekken van `255`). |
| **Vraag 2** | Dan stuurt de router geen onnodige Hello-berichten naar pc's en voorkom je vreemde OSPF-buren op het LAN. |
| **Vraag 3** | **Ja!** `FULL` betekent dat de buren elkaars buurtkaart hebben gedeeld. |
| **Vraag 4** | **Nee.** Het procesnummer is lokaal. Het **area-nummer** (`area 0`) moet wel gelijk zijn. |

## Wat doe je als het niet werkt?

Geen buur in `show ip ospf neighbor` of geen **O**-routes in `show ip route ospf`? Check deze top 3 fouten:

1. **Verkeerde wildcard mask of area.** Typ je `255.255.255.252` in plaats van `0.0.0.3`, of `area 1` in plaats van `area 0`? Dan worden routers geen buren.
2. **Router-link op `passive-interface`.** Check met `show ip protocols` onder `Passive Interface(s)` of alleen LAN-poorten passief zijn.
3. **Dezelfde Router-ID of poort staat uit.** Twee routers met allebei `1.1.1.1` worden geen buren. Check de `Router ID` met `show ip protocols` en check met `show ip interface brief` of elke poort `up/up` is.

```cisco safe
R1# show ip protocols
R1# show ip interface brief
```

> [!LET OP] In sommige Packet Tracer-versies werkt `show running-config | section ospf` niet. Gebruik dan gewoon `show running-config` of `show ip protocols`.

## Aftekenlijst (klaar voor Onderwerp 26?)

Kun je alle vakjes hieronder afvinken? Dan snap je single-area OSPFv2 en kun je door!

- [ ] Ik kan uitleggen hoe OSPF werkt (buren die elkaar de buurtkaart laten zien).
- [ ] Ik kan `router ospf 1`, `router-id` en `network ... area 0` met wildcard mask instellen.
- [ ] Ik kan met `show ip ospf neighbor` zien of een buur op `FULL` staat.
- [ ] Ik kan met `show ip route ospf` geleerde **O**-routes aflezen.
- [ ] Ik weet wat `passive-interface` doet en wat er misgaat als je hem op een router-link zet.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang over OSPF: [Single-Area OSPFv2 (uitgebreid)](cisco-single-area-ospfv2-configuratie)
- Vergelijken met handmatige routes: [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes)
