---
id: studievertraging-oefenen-floating-static-route
title: 'Onderwerp 30 oefenen (Floating static route): een reserve-route bouwen in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Routing
description: Leer in simpele taal hoe een floating static route werkt als reserve-route met administratieve afstand, hoe je ip route ... 5 instelt en hoe je failover test in Packet Tracer.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: Cisco IOS (syntaxis van ip route met administratieve afstand is stabiel)
difficulty: gemiddeld
tech: [Floating static route, Statische routes, Administratieve afstand, Failover, Cisco IOS, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, floating static route, backup-route, administratieve afstand, ip route, failover, tracert, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-statische-routes, cisco-floating-static-route, cisco-routing-concepten-cef-ad-lpm]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je rijdt elke dag over de snelweg naar je werk. Is de snelweg dicht door een ongeluk, dan pak je de provinciale weg als **reserve-route**. Zolang de snelweg open is, gebruik je die niet. Pas bij een blokkade schakel je over.

Een **floating static route** werkt precies zo. Je geeft een router twee wegen naar hetzelfde netwerk: een hoofdroute en een backup-route. De **administratieve afstand (AD)** bepaalt welke route wint: **hoe lager het getal, hoe liever de router hem kiest**.

Een gewone statische route heeft AD `1`. Zet je achter je reserve-route het getal `5` (`ip route ... 5`), dan blijft die route onzichtbaar op de achtergrond wachten. Valt de hoofdlink uit, dan "drijft" de reserve-route vanzelf naar boven in de routingtabel.

> [!INFO] Zolang de hoofdroute werkt, zie je de floating static route **niet** in `show ip route`. Hij staat wel in `show running-config` en springt pas in beeld als de hoofdroute wegvalt.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Floating static route** | Een reserve-route met een hoger AD-getal die pas actief wordt als de hoofdroute uitvalt. |
| **Administratieve afstand (AD)** | Het voorkeurscijfer van een route. Lager wint altijd: connected = `0`, statisch = `1`, OSPF = `110`. |
| **Hoofdroute / Backup-route** | De normale "snelweg" en de "provinciale weg" die het verkeer bij een storing overneemt. |
| **Failover / Failback** | Automatisch overschakelen naar de backup bij uitval, en weer terugschakelen na herstel. |
| **`[1/0]` en `[5/0]`** | De getallen in `show ip route`. Het eerste getal is de **AD**, het tweede de metric (`0`). |

> [!TIP] Eerst statische routes opfrissen? Kijk terug bij [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en plaats twee **Cisco 2911-routers** (die hebben standaard `Gi0/0`, `Gi0/1` en `Gi0/2`) en twee pc's:

```text safe
                    --- Gi0/1 (hoofdlink: 10.0.1.0/30) ---
PC1 ---- Gi0/0 [ R1 ]                                    [ R2 ] Gi0/0 ---- PC2
                    --- Gi0/2 (backuplink: 10.0.2.0/30) --
```

Verbind PC1 met R1 `Gi0/0`, PC2 met R2 `Gi0/0`, R1 `Gi0/1` met R2 `Gi0/1` (hoofdlink) en R1 `Gi0/2` met R2 `Gi0/2` (backuplink) met kruiskabels (of de automatische kabel). Stel de pc's in via **Desktop > IP Configuration**:

| Apparaat | Interface | IP-adres | Masker | Default gateway |
|---|---|---|---|---|
| PC1 | FastEthernet0 | `192.168.1.10` | `255.255.255.0` | `192.168.1.1` |
| R1 | Gi0/0 (LAN 1) | `192.168.1.1` | `255.255.255.0` | niet nodig |
| R1 | Gi0/1 (hoofdlink) | `10.0.1.1` | `255.255.255.252` | niet nodig |
| R1 | Gi0/2 (backuplink) | `10.0.2.1` | `255.255.255.252` | niet nodig |
| R2 | Gi0/1 (hoofdlink) | `10.0.1.2` | `255.255.255.252` | niet nodig |
| R2 | Gi0/2 (backuplink) | `10.0.2.2` | `255.255.255.252` | niet nodig |
| R2 | Gi0/0 (LAN 2) | `192.168.2.1` | `255.255.255.0` | niet nodig |
| PC2 | FastEthernet0 | `192.168.2.10` | `255.255.255.0` | `192.168.2.1` |

### Oefening 1: Hoofdroute en floating static route instellen

We zetten eerst alle poorten aan en maken op **beide** routers een hoofdroute (AD `1`) en een reserve-route (AD `5`). Vergeet R2 niet: een ping moet ook weer terug kunnen als de hoofdlink kapot is!

**Stap 1: Stel R1 in met hoofdroute en backup-route (`5`)**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.1.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# interface gigabitethernet0/1
R1(config-if)# ip address 10.0.1.1 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# interface gigabitethernet0/2
R1(config-if)# ip address 10.0.2.1 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.1.2
R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.2.2 5
R1(config)# end
```

**Stap 2: Stel R2 in met hoofdroute en backup-route (`5`) voor de terugweg**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R2
R2(config)# interface gigabitethernet0/0
R2(config-if)# ip address 192.168.2.1 255.255.255.0
R2(config-if)# no shutdown
R2(config-if)# interface gigabitethernet0/1
R2(config-if)# ip address 10.0.1.2 255.255.255.252
R2(config-if)# no shutdown
R2(config-if)# interface gigabitethernet0/2
R2(config-if)# ip address 10.0.2.2 255.255.255.252
R2(config-if)# no shutdown
R2(config-if)# exit
R2(config)# ip route 192.168.1.0 255.255.255.0 10.0.1.1
R2(config)# ip route 192.168.1.0 255.255.255.0 10.0.2.1 5
R2(config)# end
```

**Stap 3: Controleer routingtabel en configuratie**

```cisco safe
R1# show ip route static
R1# show running-config | include ip route
```

In `show ip route static` staat **alleen** de hoofdroute met `[1/0]`:

```text output
S    192.168.2.0/24 [1/0] via 10.0.1.2
```

In `show running-config | include ip route` staan ze **allebei**. De route met `5` wacht op de achtergrond.

***

### Oefening 2: Failover en failback testen

**Stap 1: Test het normale pad vanaf PC1**

Open op **PC1** de **Command Prompt**:

```text safe
ping 192.168.2.10
tracert 192.168.2.10
```

`tracert` laat zien dat het verkeer via `192.168.1.1` en `10.0.1.2` (hoofdlink) gaat.

**Stap 2: Zet de hoofdlink op R1 uit (kabelbreuk)**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/1
R1(config-if)# shutdown
R1(config-if)# end
```

**Stap 3: Check de routingtabel van R1 en test vanaf PC1**

```cisco safe
R1# show ip route static
```

De floating static route drijft nu naar boven met `[5/0]`:

```text output
S    192.168.2.0/24 [5/0] via 10.0.2.2
```

Voer op **PC1** opnieuw `ping 192.168.2.10` en `tracert 192.168.2.10` uit. De ping werkt nog steeds en loopt nu via `10.0.2.2`!

**Stap 4: Zet de hoofdlink weer aan (failback)**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/1
R1(config-if)# no shutdown
R1(config-if)# end
```

Check `show ip route static`: omdat `1` lager is dan `5`, schakelt R1 vanzelf terug naar `[1/0] via 10.0.1.2`.

***

### Oefening 3: Mini-fout-experiment: het cijfer `5` vergeten

Wat gebeurt er als je bij de backup-route geen AD invult?

**Stap 1: Vervang op R1 de backup-route door een route zonder `5`**

```cisco change
R1# configure terminal
R1(config)# no ip route 192.168.2.0 255.255.255.0 10.0.2.2 5
R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.2.2
R1(config)# end
```

**Stap 2: Bekijk nu de routingtabel van R1**

```cisco safe
R1# show ip route static
```

Je ziet opeens **twee** routes tegelijk actief:

```text output
S    192.168.2.0/24 [1/0] via 10.0.1.2
                    [1/0] via 10.0.2.2
```

Omdat beide routes nu AD `1` hebben, ziet R1 ze als even goed en verdeelt hij pakketjes over beide kabels (load balancing). Je hebt nu geen rustige reserve-route meer! Dat is vervelend als je backup-link een trage of dure verbinding is.

**Stap 3: Zet de floating static route weer netjes terug**

```cisco change
R1# configure terminal
R1(config)# no ip route 192.168.2.0 255.255.255.0 10.0.2.2
R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.2.2 5
R1(config)# end
```

Controleer met `show ip route static`: nu staat alleen `[1/0] via 10.0.1.2` er weer in.

## Kleine testvragen (check of je het snapt)

1. Een router heeft twee statische routes naar `192.168.2.0/24`: één met AD `1` en één met AD `5`. Welke staat in `show ip route`?
2. Met welk commando controleer je of je backup-route goed is ingesteld zolang de hoofdlink nog werkt?
3. Je stelt de backup-route wel in op R1, maar vergeet hem op R2. Wat gebeurt er met een ping vanaf PC1 als de hoofdlink uitvalt?
4. Waarom geef je een backup-route achter OSPF (AD `110`) bijvoorbeeld AD `120` en geen `5`?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | De route met **AD `1`**. Een lager getal wint altijd. |
| **Vraag 2** | `show running-config \| include ip route`. In `show ip route` staat alleen de actieve route. |
| **Vraag 3** | `Request timed out`. Het pakket bereikt PC2, maar R2 heeft geen terugroute via de backup-link. |
| **Vraag 4** | Anders wint AD `5` van OSPF (`110`) en wordt je backup per ongeluk de hoofdroute. |

## Wat doe je als het niet werkt?

Loop bij problemen deze top 3 fouten langs:

1. **Backup-route op R2 vergeten.** Beide routers hebben een `5`-route nodig voor de heen- én terugweg. Check op beide routers met `show running-config | include ip route`.
2. **AD vergeten of te laag.** Zonder getal krijgt de backup AD `1` en gebruikt de router beide links tegelijk. Achter OSPF moet de AD hoger zijn dan `110`.
3. **Verkeerde next-hop of poort nog down.** Controleer met `show ip interface brief` of `Gi0/2` aan beide kanten `up/up` is en of `10.0.2.2` / `10.0.2.1` zonder typefout is ingevoerd.

> [!LET OP] In Packet Tracer gaat de poort bij `shutdown` direct naar `down/down` omdat R1 en R2 rechtstreeks verbonden zijn. Zit er een switch of modem tussen, dan blijft je routerpoort soms `up/up` en schakelt de router niet om. In echte netwerken los je dat op met **IP SLA** (in Packet Tracer maar beperkt ondersteund).

## Aftekenlijst

- [ ] Ik kan uitleggen wat een floating static route is (reserve-route als de snelweg dicht is).
- [ ] Ik weet dat administratieve afstand (AD) de voorkeur bepaalt en dat een lager getal wint.
- [ ] Ik kan op beide routers een hoofdroute (`1`) en backup-route (`5`) instellen.
- [ ] Ik heb failover en failback in Packet Tracer getest met `shutdown`, `show ip route static` en `tracert`.
- [ ] Ik weet wat er gebeurt als je het AD-getal vergeet.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang: [Floating static route (uitgebreid)](cisco-floating-static-route)
- Basis opfrissen: [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes)
