---
id: studievertraging-oefenen-rip-v2
title: 'Onderwerp 28 oefenen (RIPv2): automatisch routes delen met sprongen in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Routing
description: Leer in simpele taal hoe RIPv2 automatisch routes uitwisselt met router rip, version 2, network en no auto-summary, wat de hop count van 15 betekent en hoe je dit controleert met show ip protocols.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: Cisco IOS (RIPv2, RFC 2453)
difficulty: gemiddeld
tech: [RIPv2, Dynamische routing, Routingtabel, Cisco IOS, Router, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, rip, ripv2, router rip, version 2, no auto-summary, hop count, show ip protocols, routing, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-statische-routes, cisco-ripv2-basis, cisco-routing-concepten-cef-ad-lpm]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je op een groot schoolplein staat met vrienden op een rij. Niemand overziet het hele plein, dus jullie vertellen elkaar door wie waar staat. Jij roept naar je buurman: *"De glijbaan is naast mij!"* Hij roept door: *"Via mij is het 1 sprong naar de glijbaan!"* En de volgende roept: *"Via mij is het 2 sprongen!"* Zo kent iedereen de weg zonder handmatige wegwijzers.

**RIPv2 (Routing Information Protocol versie 2)** werkt precies zo. Routers sturen elkaar elke 30 seconden hun lijst met bekende netwerken door. Bij elke router komt er **1 sprong (hop)** bij. RIP kijkt niet naar kabelsnelheid; hij kiest altijd het pad met de minste sprongen.

Na **15 sprongen** stopt het. Een netwerk op **16 sprongen** vindt RIP te ver weg en noemt hij **onbereikbaar**. Zo blijven berichten nooit oneindig rondjes rennen. Met `version 2` en `no auto-summary` geven routers ook het precieze subnetmasker netjes mee.

> [!INFO] Bij statische routes typ je elke wegwijzer zelf in. Bij **RIPv2** vertel je alleen welke netwerken aan de router zelf hangen; de rest leren routers van elkaar.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **RIPv2** | Dynamisch routingprotocol dat elke 30 seconden routes doorvertelt via multicast (`224.0.0.9`). |
| **Hop count** | Het aantal routers (sprongen) dat een pakketje moet nemen naar een netwerk. |
| **Max 15 hops** | Maximale afstand in RIP. Tot en met 15 is geldig; **16 hops** betekent onbereikbaar. |
| **`router rip`** | Zet RIP aan op een Cisco-router en opent de RIP-instellingen. |
| **`version 2`** | Zet RIP op versie 2, zodat de router ook subnetmaskers meestuurt. |
| **`network`** | Vertelt RIP welke directe netwerken meedoen en mogen worden doorverteld. |
| **`no auto-summary`** | Voorkomt dat subnetten zoals `172.16.10.0/24` en `172.16.20.0/24` op één grote hoop (`172.16.0.0/16`) worden gegooid. |
| **Code `R` en `[120/2]`** | In `show ip route`: **R** = geleerd via RIP, **120** = betrouwbaarheid (AD), **2** = aantal sprongen. |
| **`show ip protocols`** | Belangrijkste controlecommando: toont RIP-versie, timers, netwerken en buren. |

> [!TIP] Twijfel je nog over `show ip route`? Kijk dan eerst terug bij [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw een rijtje van **drie routers** (`2911`) met twee pc's, zodat je straks **1 hop** en **2 hops** ziet:

```text safe
PC1 ---- R1 ======= R2 ======= R3 ---- PC2
```

Verbind PC1 (`Fa0`) met R1 `Gi0/0`, R1 `Gi0/1` met R2 `Gi0/0`, R2 `Gi0/1` met R3 `Gi0/0`, en R3 `Gi0/1` met PC2 (`Fa0`). Gebruik dit IP-plan:

| Apparaat | Interface | IP-adres | Masker | Default gateway |
|---|---|---|---|---|
| PC1 | FastEthernet0 | `172.16.10.10` | `255.255.255.0` | `172.16.10.1` |
| R1 | Gi0/0 (LAN 1) | `172.16.10.1` | `255.255.255.0` | niet nodig |
| R1 | Gi0/1 (naar R2) | `10.0.12.1` | `255.255.255.252` | niet nodig |
| R2 | Gi0/0 (naar R1) | `10.0.12.2` | `255.255.255.252` | niet nodig |
| R2 | Gi0/1 (naar R3) | `10.0.23.1` | `255.255.255.252` | niet nodig |
| R3 | Gi0/0 (naar R2) | `10.0.23.2` | `255.255.255.252` | niet nodig |
| R3 | Gi0/1 (LAN 2) | `172.16.20.1` | `255.255.255.0` | niet nodig |
| PC2 | FastEthernet0 | `172.16.20.10` | `255.255.255.0` | `172.16.20.1` |

### Oefening 1: Interfaces instellen en RIPv2 aanzetten

Bij `network` typ je in RIP het **hoofdnetwerk** (zonder masker): `172.16.0.0` voor `172.16.x.0/24` en `10.0.0.0` voor `10.0.x.0/30`.

**Stap 1: Stel R1 in**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 172.16.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# interface gigabitethernet0/1
R1(config-if)# ip address 10.0.12.1 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# router rip
R1(config-router)# version 2
R1(config-router)# no auto-summary
R1(config-router)# network 172.16.0.0
R1(config-router)# network 10.0.0.0
R1(config-router)# end
```

**Stap 2: Stel R2 in (middelste router)**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R2
R2(config)# interface gigabitethernet0/0
R2(config-if)# ip address 10.0.12.2 255.255.255.252
R2(config-if)# no shutdown
R2(config-if)# interface gigabitethernet0/1
R2(config-if)# ip address 10.0.23.1 255.255.255.252
R2(config-if)# no shutdown
R2(config-if)# exit
R2(config)# router rip
R2(config-router)# version 2
R2(config-router)# no auto-summary
R2(config-router)# network 10.0.0.0
R2(config-router)# end
```

**Stap 3: Stel R3 in**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R3
R3(config)# interface gigabitethernet0/0
R3(config-if)# ip address 10.0.23.2 255.255.255.252
R3(config-if)# no shutdown
R3(config-if)# interface gigabitethernet0/1
R3(config-if)# ip address 172.16.20.1 255.255.255.0
R3(config-if)# no shutdown
R3(config-if)# exit
R3(config)# router rip
R3(config-router)# version 2
R3(config-router)# no auto-summary
R3(config-router)# network 10.0.0.0
R3(config-router)# network 172.16.0.0
R3(config-router)# end
```

***

### Oefening 2: Hop count, routingtabel en `show ip protocols` bekijken

Wacht ~30 seconden (of klik in Packet Tracer op **Fast Forward Time**) zodat de routers routes uitwisselen.

**Stap 1: Bekijk de RIP-routes op R1**

```cisco safe
R1# show ip route rip
```

```text output
     10.0.0.0/8 is variably subnetted, 3 subnets, 2 masks
R       10.0.23.0/30 [120/1] via 10.0.12.2, 00:00:14, GigabitEthernet0/1
     172.16.0.0/16 is variably subnetted, 3 subnets, 2 masks
R       172.16.20.0/24 [120/2] via 10.0.12.2, 00:00:14, GigabitEthernet0/1
```

Kijk naar de getallen tussen haken: `10.0.23.0/30` heeft `[120/1]` (**1 sprong**, via R2) en `172.16.20.0/24` heeft `[120/2]` (**2 sprongen**, via R2 naar R3).

**Stap 2: Controleer de instellingen met `show ip protocols`**

```cisco safe
R1# show ip protocols
```

```text output
Routing Protocol is "rip"
  Sending updates every 30 seconds, next due in 18 seconds
  Invalid after 180 seconds, hold down 180, flushed after 240
  Default version control: send version 2, receive 2
    Interface             Send  Recv  Triggered RIP  Key-chain
    GigabitEthernet0/0    2     2
    GigabitEthernet0/1    2     2
  Automatic network summarization is not in effect
  Routing for Networks:
    10.0.0.0
    172.16.0.0
  Routing Information Sources:
    Gateway         Distance      Last Update
    10.0.12.2            120      00:00:12
  Distance: (default is 120)
```

Let op vier regels: `send version 2, receive 2`, `Automatic network summarization is not in effect`, de lijst onder `Routing for Networks` en buurman `10.0.12.2` onder `Routing Information Sources`.

**Stap 3: Test de ping van PC1 naar PC2**

Open op **PC1** de **Command Prompt** en typ:

```text safe
ping 172.16.20.10
```

Na eventueel één time-out (ARP) krijg je `Reply from 172.16.20.10`, helemaal zonder statische routes!

***

### Oefening 3: Mini-fout-experiment — een versie-botsing maken

Wat als één kind op het schoolplein een andere taal spreekt? Zet op **R2** tijdelijk `version 1` aan:

```cisco change
R2# configure terminal
R2(config)# router rip
R2(config-router)# version 1
R2(config-router)# end
```

Wis op **R1** de oude routes zodat je niet 3 minuten hoeft te wachten, klik op **Fast Forward Time** en controleer:

```cisco change
R1# clear ip route *
```

```cisco safe
R1# show ip route rip
R2# show ip protocols
```

Op R1 is `show ip route rip` nu **leeg** en de ping vanaf PC1 faalt. Op R2 zie je `send version 1, receive 1`: R1 (v2) en R2 (v1) verstaan elkaar niet meer.

> [!LET OP] In Packet Tracer ververst RIP elke 30 seconden en duurt het zonder `clear ip route *` tot 240 seconden voordat een oude route verdwijnt. Gebruik daarom **Fast Forward Time** of `clear ip route *`.

Herstel R2 nu weer naar `version 2`:

```cisco change
R2# configure terminal
R2(config)# router rip
R2(config-router)# version 2
R2(config-router)# end
```

Klik op **Fast Forward Time** en ping opnieuw vanaf PC1: de `R`-routes zijn terug en de ping werkt weer.

## Kleine testvragen (check of je het snapt)

1. Hoeveel sprongen mag een pad in RIPv2 maximaal hebben, en wat betekent `16` hops?
2. In `show ip route` staat `R 172.16.20.0/24 [120/2]`. Wat betekenen `R` en `2`?
3. Waarom typ je bij RIPv2 vrijwel altijd zowel `version 2` als `no auto-summary`?
4. Met welk `show`-commando zie je RIP-versie, samenvatting, netwerken en buren tegelijk?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Maximaal **15 hops**. **16 hops** betekent dat het netwerk **onbereikbaar** is. |
| **Vraag 2** | **R** = geleerd via RIP; **2** = het netwerk ligt **2 sprongen (routers)** ver weg. |
| **Vraag 3** | `version 2` stuurt subnetmaskers mee; `no auto-summary` voorkomt dat gesplitste subnetten op één hoop worden gegooid. |
| **Vraag 4** | `show ip protocols`. |

## Wat doe je als het niet werkt?

1. **Versie-mismatch.** Staat één router op versie 1 en de buur op versie 2, dan negeren ze elkaar. Check op elke router met `show ip protocols` of er `send version 2, receive 2` staat.
2. **`no auto-summary` vergeten.** Bij gesplitste subnetten (`172.16.10.0/24` en `172.16.20.0/24`) raken pakketjes dan de weg kwijt. Check of `Automatic network summarization is not in effect` er staat.
3. **Verkeerd `network`-commando of interface nog uit.** Controleer `Routing for Networks` in `show ip protocols` en check met `show ip interface brief` of elke interface `up/up` is.

```cisco safe
R1# show ip protocols
R1# show ip route rip
R1# show ip interface brief
```

> [!TIP] Zie je geen `Routing Information Sources` in `show ip protocols`? Ping dan eerst het IP-adres van de directe buurrouter (zoals `ping 10.0.12.2`).

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen hoe RIPv2 routes doorvertelt en waarom **15 hops** het maximum is.
- [ ] Ik kan `router rip`, `version 2`, `no auto-summary` en `network` zelf instellen in Packet Tracer.
- [ ] Ik kan in `show ip route rip` de code **R** en de **hop count** aflezen.
- [ ] Ik kan met `show ip protocols` versie, samenvatting, netwerken en buren controleren.
- [ ] Ik heb zelf een versie-mismatch (`version 1` tegen `version 2`) gemaakt, gezien en hersteld.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang over RIPv2: [RIPv2 basisconfiguratie](cisco-ripv2-basis)
- Vergelijken met handmatige routes: [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes)
- Hoe routers de beste route kiezen: [Routing-concepten (CEF, AD en LPM)](cisco-routing-concepten-cef-ad-lpm)
