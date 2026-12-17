---
id: studievertraging-oefenen-ipv6-statische-routes
title: Onderwerp 44 oefenen (IPv6-routes): statische routes en default route instellen in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: IPv6
description: Leer in simpele taal hoe je statische IPv6-routes en de default route ::/0 instelt, hoe een link-local next-hop werkt en hoe je controleert met show ipv6 route.
kind: procedure
platform: Cisco IOS op routers (zoals 2911) en Packet Tracer
version: Cisco IOS 15.x / IOS XE (IPv6)
difficulty: gemiddeld
tech: [IPv6, Statische routing, Default route, Link-Local, Cisco IOS, Packet Tracer]
tags: [ipv6, statische routes, default route, ipv6 route, link-local, show ipv6 route, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-statische-routes, cisco-statische-routing-ipv4-ipv6, cisco-ipv6-configuratie-statisch-ospfv3, cisco-troubleshooting-statische-en-default-routes]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat heel Nederland overstapt op een gloednieuw postcodesysteem met langere codes. Dat is **IPv6**. De postbodes — jouw **routers** — kennen standaard alleen de straten die direct aan hun eigen postkantoor vastzitten. Voor een brief naar een andere wijk hebben ze **wegwijzers in het nieuwe postcodesysteem** nodig.

Zo'n handmatige wegwijzer heet een **statische IPv6-route**. Je vertelt router R1: "Pakketjes voor wijk `2001:db8:2::/64`? Geef die via deur `GigabitEthernet0/1` door aan buurrouter R2." Zonder bordje gooit de router het pakketje weg.

Wil je niet voor elke verre wijk een apart bordje ophangen? Hang dan één verzamelwegwijzer op: **Alle overige postcodes -> die kant op!** In IPv6 schrijf je die **default route** als **`::/0`**.

> [!INFO] Een Cisco-router stuurt standaard **geen** IPv6-verkeer door. Zet het IPv6-postkantoor altijd eerst open met `ipv6 unicast-routing`.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **`ipv6 unicast-routing`** | De hoofdschakelaar die IPv6-routing aanzet op een Cisco-router. |
| **Statische route (`ipv6 route`)** | Een handmatige wegwijzer naar een specifiek IPv6-netwerk. |
| **Default route (`::/0`)** | De vangnet-wegwijzer voor "alle andere bestemmingen" (zoals `0.0.0.0 0.0.0.0` in IPv4). |
| **Global Unicast (`2001:...`)** | Het volledige, unieke IPv6-adres van een netwerk of pc. |
| **Link-Local (`fe80::...`)** | Een kort buurtadres dat alleen op één kabel geldt, ideaal als vaste naam voor je buurrouter. |
| **Next-hop** | Het adres van de volgende router. Bij een `fe80::`-adres **moet** je altijd de uitgaande poort meenoemen. |

> [!TIP] Eerst even opfrissen hoe statische routes in IPv4 werken? Kijk bij [Statische routes oefenen](studievertraging-oefenen-statische-routes).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en plaats twee Cisco **2911**-routers (**R1**, **R2**) en twee pc's (**PC1**, **PC2**).

**Topologie:** `PC1 (Fa0)` <-> `R1 (Gi0/0)` | `R1 (Gi0/1)` <-> `R2 (Gi0/1)` | `R2 (Gi0/0)` <-> `PC2 (Fa0)`. Gebruik de bliksem-kabel (*Automatic*) of crossover-kabels.

**IPv6-adresplan:**

| Apparaat | Interface | IPv6 Global Unicast | Link-Local / Gateway |
|---|---|---|---|
| **PC1** | FastEthernet0 | `2001:db8:1::10/64` | Gateway: `fe80::1` |
| **R1** | GigabitEthernet0/0 | `2001:db8:1::1/64` | `fe80::1` |
| **R1** | GigabitEthernet0/1 | `2001:db8:12::1/64` | `fe80::1` |
| **R2** | GigabitEthernet0/1 | `2001:db8:12::2/64` | `fe80::2` |
| **R2** | GigabitEthernet0/0 | `2001:db8:2::1/64` | `fe80::2` |
| **PC2** | FastEthernet0 | `2001:db8:2::10/64` | Gateway: `fe80::2` |
| **R2** (Oef. 3) | Loopback0 | `2001:db8:99::1/64` | Testnetwerk buitenwereld |

### Oefening 1: IPv6 aanzetten en adressen instellen

We geven R1 overal `fe80::1` en R2 overal `fe80::2`. Dat mag, omdat link-local adressen maar op één kabel tegelijk gelden.

**Stap 1: Configureer R1**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# ipv6 unicast-routing
R1(config)# interface gigabitethernet0/0
R1(config-if)# ipv6 address 2001:db8:1::1/64
R1(config-if)# ipv6 address fe80::1 link-local
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ipv6 address 2001:db8:12::1/64
R1(config-if)# ipv6 address fe80::1 link-local
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Configureer R2**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R2
R2(config)# ipv6 unicast-routing
R2(config)# interface gigabitethernet0/1
R2(config-if)# ipv6 address 2001:db8:12::2/64
R2(config-if)# ipv6 address fe80::2 link-local
R2(config-if)# no shutdown
R2(config-if)# exit
R2(config)# interface gigabitethernet0/0
R2(config-if)# ipv6 address 2001:db8:2::1/64
R2(config-if)# ipv6 address fe80::2 link-local
R2(config-if)# no shutdown
R2(config-if)# end
```

**Stap 3: Stel PC1 en PC2 in en controleer de poorten**

Vul op **PC1** (*Desktop -> IP Configuration -> IPv6 Static*) `2001:db8:1::10`, prefix `/64` en gateway `fe80::1` in. Doe op **PC2** hetzelfde met `2001:db8:2::10`, `/64` en gateway `fe80::2`. Controleer op R1 of beide poorten op `up / up` staan:

```cisco safe
R1# show ipv6 interface brief
```

***

### Oefening 2: Statische routes met link-local next-hop en ping tussen twee LAN's

Nu hangen we de wegwijzers op met het link-local adres van de buurrouter. Omdat elke poort een buur met `fe80::2` kan hebben, **moet** de uitgaande poort (`gigabitethernet0/1`) erbij.

**Stap 1: Voeg op R1 de route naar LAN 2 toe en op R2 de retourroute naar LAN 1**

```cisco change
R1# configure terminal
R1(config)# ipv6 route 2001:db8:2::/64 gigabitethernet0/1 fe80::2
R1(config)# end
```

```cisco change
R2# configure terminal
R2(config)# ipv6 route 2001:db8:1::/64 gigabitethernet0/1 fe80::1
R2(config)# end
```

**Stap 2: Controleer de routetabel met `show ipv6 route`**

```cisco safe
R1# show ipv6 route
```

Let op de **`S`** (*Static*) in de uitvoer:

```text output
IPv6 Routing Table - 6 entries
Codes: C - Connected, L - Local, S - Static, R - RIP, B - BGP
       O - OSPF intra, OI - OSPF inter, OE1 - OSPF ext 1, OE2 - OSPF ext 2
       D - EIGRP, EX - EIGRP external
S   2001:DB8:2::/64 [1/0]
     via FE80::2, GigabitEthernet0/1
C   2001:DB8:1::/64 [0/0]
     via GigabitEthernet0/0, directly connected
L   2001:DB8:1::1/128 [0/0]
     via GigabitEthernet0/0, receive
C   2001:DB8:12::/64 [0/0]
     via GigabitEthernet0/1, directly connected
L   2001:DB8:12::1/128 [0/0]
     via GigabitEthernet0/1, receive
L   FF00::/8 [0/0]
     via Null0, receive
```

**Stap 3: Ping van PC1 naar PC2**

Open op **PC1** de **Command Prompt** en test de verbinding naar LAN 2:

```text safe
ping 2001:db8:2::10
```

Je krijgt `Reply from 2001:DB8:2::10` terug (de allereerste ping kan soms wegvallen door Neighbor Discovery).

***

### Oefening 3: Een IPv6 default route (`::/0`) instellen

We bootsen een onbekend internetnetwerk na met `Loopback0` op R2 en hangen op R1 één default route (`::/0`) op.

**Stap 1: Maak `Loopback0` op R2 aan en stel `::/0` in op R1**

```cisco change
R2# configure terminal
R2(config)# interface loopback0
R2(config-if)# ipv6 address 2001:db8:99::1/64
R2(config-if)# end
```

```cisco change
R1# configure terminal
R1(config)# ipv6 route ::/0 gigabitethernet0/1 fe80::2
R1(config)# end
```

**Stap 2: Controleer met `show ipv6 route static` en ping vanaf PC1**

```cisco safe
R1# show ipv6 route static
```

```text output
S   ::/0 [1/0]
     via FE80::2, GigabitEthernet0/1
S   2001:DB8:2::/64 [1/0]
     via FE80::2, GigabitEthernet0/1
```

Ping vanaf **PC1** naar `2001:db8:99::1`. Dat lukt nu direct via het vangnet `::/0`!

> [!LET OP] Werkt `show ipv6 route static` in jouw Packet Tracer-versie niet met het filter? Gebruik dan gewoon `show ipv6 route`.

## Kleine testvragen (check of je het snapt)

Beantwoord deze 4 vragen eerst uit je hoofd.

1. Waarom moet je op elke router `ipv6 unicast-routing` intikken?
2. Wat doet de route `ipv6 route ::/0 gigabitethernet0/1 fe80::2`?
3. Waarom geeft `ipv6 route 2001:db8:2::/64 fe80::2` (zonder poortnaam) een foutmelding?
4. Welke codeletter zie je bij een statische route in `show ipv6 route`?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Standaard staat IPv6-routing uit op Cisco-routers; zonder dit commando sturen ze geen IPv6-pakketjes door. |
| **Vraag 2** | Het is de **IPv6 default route**: alle onbekende bestemmingen gaan via `Gi0/1` naar `fe80::2`. |
| **Vraag 3** | Een link-local adres geldt alleen op één kabel. Zonder uitgaande interface weet de router niet welke poort hij moet nemen. |
| **Vraag 4** | De letter **`S`** (*Static*). Direct aangesloten netwerken krijgen een `C`. |

## Wat doe je als het niet werkt?

Werkt je ping tussen PC1 en PC2 niet? Check deze top 3 fouten:

1. **`ipv6 unicast-routing` vergeten.** Controleer met `show running-config` op **beide** routers of deze regel bovenaan staat.
2. **Retourroute vergeten op R2.** Ping is tweerichtingsverkeer: zonder route op R2 terug naar `2001:db8:1::/64` komt het antwoord nooit aan.
3. **Verkeerde uitgaande interface of link-local adres.** Vergelijk `show ipv6 route` op R1 met `show ipv6 interface brief` op R2.

### Mini-fout-experiment: zet de hoofdschakelaar even uit

Test zelf hoe deze klassieke fout eruitziet. Schakel IPv6-routing op R1 tijdelijk uit:

```cisco change
R1# configure terminal
R1(config)# no ipv6 unicast-routing
R1(config)# end
```

Ping nu vanaf **PC1** naar `2001:db8:2::10`: de ping faalt direct! Probeer voor de grap ook eens `ipv6 route 2001:db8:2::/64 fe80::2` zonder interface; IOS meldt dan `% Interface has to be specified for a link-local nexthop`. Zet daarna `ipv6 unicast-routing` weer aan en zie dat de ping direct herstelt.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik weet waarom `ipv6 unicast-routing` verplicht is op elke IPv6-router.
- [ ] Ik heb R1, R2, PC1 en PC2 in Packet Tracer van IPv6- en link-local adressen voorzien.
- [ ] Ik kan een statische IPv6-route met link-local next-hop én uitgaande interface instellen.
- [ ] Ik kan de IPv6 default route (`ipv6 route ::/0`) instellen en testen.
- [ ] Ik kan `show ipv6 route` lezen en twee IPv6-LAN's naar elkaar laten pingen.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Uitgebreide uitleg: [Statische routing in IPv4 en IPv6](cisco-statische-routing-ipv4-ipv6)
- Storingen oplossen: [Troubleshooting statische en default routes](cisco-troubleshooting-statische-en-default-routes)
- Eerder onderwerp: [Statische routes (IPv4) oefenen](studievertraging-oefenen-statische-routes)
