---
id: studievertraging-oefenen-vlan-troubleshooting
title: Onderwerp 24 oefenen (VLAN-troubleshooting): VLAN-problemen opsporen en oplossen in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Switching
description: Leer als een detective VLAN-problemen opsporen in Packet Tracer: verkeerd VLAN, ontbrekend VLAN en allowed vlan op trunks oplossen.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco IOS (Catalyst 2960 in Packet Tracer)
difficulty: gemiddeld
tech: [VLAN, Trunk, Switching, Troubleshooting, Cisco IOS, Packet Tracer]
tags: [vlan, troubleshooting, trunk, allowed vlan, show vlan brief, show interfaces trunk, show interfaces switchport, switching, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-vlan, studievertraging-oefenen-access-trunking, cisco-diagnose-geen-verbinding-tussen-vlans, cisco-trunk-allowed-vlan-beheren, cisco-vlan-verwijderen-inactieve-poorten]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor: twee collega's in hetzelfde team kunnen elkaar ineens niet meer pingen. In plaats van lukraak kabels los te trekken, werk je als een **detective met een afvinklijstje**.

Een detective gokt niet, maar loopt stap voor stap de drie klassieke verdachten na:

1. **Verkeerde kamer (poort in verkeerd VLAN):** de pc zit op de switch, maar de poort staat in VLAN 20 in plaats van VLAN 10.
2. **Verdwenen kamer (VLAN bestaat niet):** een poort verwijst naar VLAN 10, maar VLAN 10 is verwijderd of bestaat niet op die switch. De poort valt stil.
3. **Dichte deur op de gang (trunk laat VLAN niet toe):** de kabel tussen twee switches is wel een trunk, maar de gastenlijst (`allowed vlan`) houdt VLAN 10 tegen.

Met drie korte `show`-commando's vink je deze verdachten binnen twee minuten af en vind je de dader zonder te gokken.

> [!INFO] Werk altijd van dichtbij naar ver weg: controleer eerst de poort van de pc, daarna of het VLAN bestaat, en als laatste de trunk tussen de switches.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Access-poort** | Switchpoort voor één eindapparaat (zoals een pc). Hoort bij precies één VLAN. |
| **Trunk-poort** | Verbindingskabel tussen twee switches waar meerdere VLAN's overheen reizen. |
| **Allowed VLAN** | De gastenlijst op een trunk. Alleen VLAN's op deze lijst mogen eroverheen. |
| **Inactieve poort** | Een poort in een VLAN dat niet meer bestaat. De pc krijgt dan geen verkeer meer. |
| **`show vlan brief`** | Overzicht van alle bestaande VLAN's, hun status en gekoppelde access-poorten. |
| **`show interfaces trunk`** | Overzicht van actieve trunks en welke VLAN's zijn toegestaan. |
| **`show interfaces switchport`** | Detailoverzicht van één poort: modus (access/trunk) en ingesteld VLAN. |

> [!TIP] Wil je eerst opfrissen hoe je een VLAN en trunk maakt? Kijk bij [Onderwerp 3: VLAN's](studievertraging-oefenen-vlan) en [Onderwerp 4: Access en Trunking](studievertraging-oefenen-access-trunking).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw deze topologie:

- Twee Catalyst 2960-switches: **SW1** en **SW2**, verbonden via `GigabitEthernet0/1` op beide switches (trunk).
- **PC1** op **SW1** `FastEthernet0/1` en **PC2** op **SW2** `FastEthernet0/1`.

**IP-plan (beide pc's in VLAN 10 - DOCENTEN):**

| Apparaat | Poort | IP-adres | Subnetmasker | Doel-VLAN |
|---|---|---|---|---|
| **PC1** | SW1 `Fa0/1` | `192.168.10.10` | `255.255.255.0` | VLAN 10 (`DOCENTEN`) |
| **PC2** | SW2 `Fa0/1` | `192.168.10.20` | `255.255.255.0` | VLAN 10 (`DOCENTEN`) |

Stel de IP-adressen in op PC1 en PC2. Configureer op SW1 VLAN 10, VLAN 20, trunk `Gi0/1` en access-poort `Fa0/1` (herhaal de VLAN's en trunk ook op SW2):

```cisco change
SW1> enable
SW1# configure terminal
SW1(config)# vlan 10
SW1(config-vlan)# name DOCENTEN
SW1(config-vlan)# vlan 20
SW1(config-vlan)# name STUDENTEN
SW1(config-vlan)# exit
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# exit
SW1(config)# interface fastethernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# end
```

***

### Oefening 1: Poort in het verkeerde VLAN opsporen

We zetten PC2 op **SW2** expres in VLAN 20 in plaats van VLAN 10.

**Stap 1: Maak de fout op SW2 en ping vanaf PC1**

```cisco change
SW2# configure terminal
SW2(config)# interface fastethernet0/1
SW2(config-if)# switchport mode access
SW2(config-if)# switchport access vlan 20
SW2(config-if)# end
```

Ping vanaf PC1 naar `192.168.10.20`. Je krijgt `Request timed out`.

**Stap 2: Controleer SW2 als een detective**

```cisco safe
SW2# show vlan brief
SW2# show interfaces fastethernet0/1 switchport
```

Bij `show vlan brief` zie je meteen waar `Fa0/1` hangt:

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/2, Fa0/3, Fa0/4
10   DOCENTEN                         active
20   STUDENTEN                        active    Fa0/1
```

En `show interfaces fastethernet0/1 switchport` bevestigt het:

```text output
Name: Fa0/1
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 20 (STUDENTEN)
```

**Stap 3: Zet de poort in VLAN 10 en test opnieuw**

```cisco change
SW2# configure terminal
SW2(config)# interface fastethernet0/1
SW2(config-if)# switchport access vlan 10
SW2(config-if)# end
```

Ping vanaf PC1 naar `192.168.10.20`: zodra het lampje groen is, krijg je antwoord!

***

### Oefening 2: Een VLAN dat niet bestaat (inactieve poort)

Nu verwijderen we per ongeluk VLAN 10 op SW2. Poort `Fa0/1` wijst dan naar een verdwenen kamer.

**Stap 1: Verwijder VLAN 10 op SW2**

```cisco change
SW2# configure terminal
SW2(config)# no vlan 10
SW2(config-vlan)# end
```

Ping vanaf PC1 naar `192.168.10.20`: de ping stopt direct.

**Stap 2: Zoek de fout met `show vlan brief` en `show interfaces switchport`**

```cisco safe
SW2# show vlan brief
SW2# show interfaces fastethernet0/1 switchport
```

In `show vlan brief` is VLAN 10 weg en is `Fa0/1` nergens meer te zien. Kijk bij `show interfaces fastethernet0/1 switchport`:

```text output
Name: Fa0/1
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 10 (Inactive)
```

Het woord `(Inactive)` verraadt de dader: de poort zit in VLAN 10, maar dat VLAN bestaat niet op SW2.

**Stap 3: Maak VLAN 10 opnieuw aan**

```cisco change
SW2# configure terminal
SW2(config)# vlan 10
SW2(config-vlan)# name DOCENTEN
SW2(config-vlan)# end
```

Controleer met `show vlan brief`: `Fa0/1` staat weer netjes bij VLAN 10 en de ping werkt weer.

> [!LET OP] Typ je `switchport access vlan 10` terwijl VLAN 10 nog niet bestaat? Dan maakt Packet Tracer dat VLAN vaak zelf aan. Een `(Inactive)` poort ontstaat vooral na `no vlan 10`.

***

### Oefening 3: Trunk laat VLAN 10 niet toe (`allowed vlan`)

Beide pc's zitten in VLAN 10 en VLAN 10 bestaat overal. Nu blokkeren we VLAN 10 op de trunk.

**Stap 1: Beperk de trunk op SW1 tot VLAN 20**

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport trunk allowed vlan 20
SW1(config-if)# end
```

Test de ping vanaf PC1 naar `192.168.10.20`: weer `Request timed out`.

**Stap 2: Controleer de trunk met `show interfaces trunk`**

```cisco safe
SW1# show interfaces trunk
```

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gig0/1      on           802.1q         trunking      1

Port        Vlans allowed on trunk
Gig0/1      20

Port        Vlans allowed and active in management domain
Gig0/1      20
```

Bij `Vlans allowed on trunk` staat alleen `20`. VLAN 10 mag niet over de trunk!

**Stap 3: Laat VLAN 10 weer toe met `add`**

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport trunk allowed vlan add 10
SW1(config-if)# end
```

Controleer met `show interfaces trunk` (nu `10,20`) en ping vanaf PC1 naar PC2: het werkt weer!

## Kleine testvragen (check of je het snapt)

Beantwoord deze 4 vragen eerst uit je hoofd.

1. Met welk commando zie je snel alle bestaande VLAN's en hun access-poorten?
2. Wat betekent `Access Mode VLAN: 10 (Inactive)` bij `show interfaces fa0/1 switchport`?
3. Op een trunk staan VLAN 10 en 20 toegestaan. Welk woord mag je niet vergeten als je VLAN 30 wilt toevoegen?
4. Waarom zie je trunk-poort `Gi0/1` niet terug bij `show vlan brief`?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | `show vlan brief`. |
| **Vraag 2** | De poort is gekoppeld aan VLAN 10, maar VLAN 10 bestaat niet (meer) op die switch. |
| **Vraag 3** | Het woord **`add`** (`switchport trunk allowed vlan add 30`), anders overschrijf je de hele lijst. |
| **Vraag 4** | `show vlan brief` toont alleen **access-poorten**. Trunks bekijk je met `show interfaces trunk`. |

## Wat doe je als het niet werkt?

1. **Alleen op één switch gekeken.** Verkeer loopt over SW1 én SW2. Controleer beide switches met `show vlan brief` en `show interfaces trunk`.
2. **Poort uit of verkeerde kabel.** Check met `show ip interface brief` of de poort `up/up` is (niet `administratively down`).
3. **Typfout in IP-adres.** Kloppen beide switches? Controleer dan IP-adres en subnetmasker op PC1 en PC2.

## Mini-fout-experiment: `add` vergeten op een trunk

Probeer deze klassieke fout bewust één keer uit in Packet Tracer:

1. Zorg dat PC1 naar PC2 kan pingen (`10,20` staan op de trunk van SW1).
2. Typ op SW1 `Gi0/1` expres **zonder `add`**:

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport trunk allowed vlan 30
SW1(config-if)# end
```

3. Bekijk `show interfaces trunk`: VLAN 10 en 20 zijn direct weg en de ping stopt. Herstel het met `switchport trunk allowed vlan add 10,20`.

> [!TIP] Vuistregel: gebruik altijd `add` om een VLAN toe te voegen aan een trunk en `remove` om er eentje weg te halen.

## Aftekenlijst (klaar met VLAN-troubleshooting?)

- [ ] Ik ken de drie vaste verdachten bij een VLAN-storing.
- [ ] Ik kan met `show vlan brief` en `show interfaces switchport` een verkeerd VLAN opsporen.
- [ ] Ik herken een `(Inactive)` poort en weet hoe ik die herstel.
- [ ] Ik kan met `show interfaces trunk` controleren welke VLAN's zijn toegestaan.
- [ ] Ik weet waarom `add` onmisbaar is bij `switchport trunk allowed vlan`.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Verdieping: [Trunk allowed VLAN beheren](cisco-trunk-allowed-vlan-beheren)
- Verdieping: [VLAN verwijderen en inactieve poorten](cisco-vlan-verwijderen-inactieve-poorten)
- Diagnosegids: [Geen verbinding tussen VLAN's](cisco-diagnose-geen-verbinding-tussen-vlans)
