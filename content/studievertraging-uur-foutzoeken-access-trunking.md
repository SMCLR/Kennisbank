---
id: studievertraging-foutzoeken-access-trunking
title: "Fout zoeken bij Onderwerp 4: Access en Trunk: 5 kapotte netwerken repareren in Jip-en-Janneke taal"
category: studievertraging-uur
subcategory: Fout zoeken
description: Oefen in simpele taal met het opsporen en repareren van 5 veelvoorkomende fouten bij access-poorten, 802.1Q-trunks, native VLAN's en DTP in Packet Tracer.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: IEEE 802.1Q VLAN-tagging en Cisco DTP
difficulty: gemiddeld
tech: [802.1Q, Trunk, Access, DTP, VLAN, Cisco IOS, Packet Tracer]
tags: [access, trunk, 802.1q, native vlan, allowed vlan, dtp, fout zoeken, troubleshooting, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-access-trunking, studievertraging-access-trunking, cisco-trunk-8021q-native-vlan, cisco-native-vlan-mismatch-troubleshooting, cisco-trunk-allowed-vlan-beheren]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom fouten zoeken je het meeste leert

Een netwerk bouwen volgens een stappenplan is net als een IKEA-kast in elkaar zetten met het boekje ernaast. Je leert pas echt hoe het werkt als één deurtje scheef hangt en je zelf moet uitzoeken welk schroefje niet klopt. Bij switches werkt dat precies zo: door kapotte situaties op te lossen leer je `show`-uitvoer lezen als een detective.

> [!INFO] We werken in deze 5 situaties met twee Catalyst 2960-switches (**SW1** en **SW2**) en pc's in **VLAN 10 (DOCENTEN)**, **VLAN 20 (STUDENTEN)** en **VLAN 30 (GASTEN)**. **VLAN 99** is het **native VLAN**.

## De 4-stappen-aanpak: zo zoek je een fout

Ga bij een storing nooit zomaar commando's intypen. Gebruik altijd deze vier stappen:

1. **Eerst kijken** — Verander nog niets. Lees de status uit met veilige `show`-commando's (`show interfaces trunk`, `show interfaces <poort> switchport`, `show vlan brief`).
2. **Dan denken** — Vergelijk wat je ziet met hoe het hoort te zijn. Welke regel klopt niet?
3. **Dan één ding veranderen** — Los alleen die ene fout op. Verander geen vijf dingen tegelijk.
4. **Dan opnieuw controleren** — Draai het `show`-commando opnieuw en test met `ping`.

> [!LET OP] Gebruik je in Packet Tracer een Layer 3-switch (zoals een 3560) in plaats van een 2960? Typ dan eerst `switchport trunk encapsulation dot1q` vóór `switchport mode trunk`. Wacht na een aanpassing even (of klik op **Fast Forward Time**) voordat je pingt, zodat Spanning Tree klaar is.

***

## Situatie 1: VLAN 10 komt niet over de trunk, VLAN 20 wel

### Symptoom
**PC1** (`192.168.10.10`, VLAN 10 op SW1) kan **PC2** (`192.168.10.20`, VLAN 10 op SW2) niet pingen. Pc's in **VLAN 20** op SW1 en SW2 kunnen elkaar wél pingen.

### Eerst kijken
Je bekijkt de trunk op **SW1**:

```cisco safe
SW1# show interfaces trunk
```

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gi0/1       on           802.1q         trunking      99

Port        Vlans allowed on trunk
Gi0/1       20,99

Port        Vlans allowed and active in management domain
Gi0/1       20,99
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De trunk staat aan (`trunking`), maar **VLAN 10 ontbreekt op de gastenlijst** (`Vlans allowed on trunk` toont alleen `20,99`). Waarschijnlijk heeft iemand eerder VLAN 20 toegevoegd en daarbij het woordje `add` vergeten, waardoor VLAN 10 is overschreven.

**De fix op SW1:** Voeg VLAN 10 toe met `add`:

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport trunk allowed vlan add 10
SW1(config-if)# end
```

**Opnieuw controleren:** Typ `show interfaces trunk` op SW1 (en controleer ook SW2) en ping van PC1 naar PC2.

> [!TIP] Gebruik altijd `switchport trunk allowed vlan add <nummer>`. Zonder `add` wis je alle eerdere VLAN's uit de lijst.

***

## Situatie 2: Steeds een waarschuwing in de console en vreemd verkeer

### Symptoom
Verkeer tussen SW1 en SW2 gedraagt zich vreemd. Op de console van **SW1** verschijnt steeds deze melding:

```text output
%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on GigabitEthernet0/1 (99), with SW2 GigabitEthernet0/1 (1).
```

### Eerst kijken
Je controleert de trunk op **SW1** en **SW2**:

```cisco safe
SW1# show interfaces trunk
```

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gi0/1       on           802.1q         trunking      99
```

```cisco safe
SW2# show interfaces trunk
```

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gi0/1       on           802.1q         trunking      1
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Een **native VLAN-mismatch**. Het native VLAN reist zonder naamkaartje (untagged) over de trunk. SW1 stuurt ongelabelde pakketjes uit **VLAN 99**, maar SW2 denkt dat ze bij **VLAN 1** horen. Zo worden twee VLAN's per ongeluk aan elkaar geknoopt.

**De fix op SW2:** Zet het native VLAN op SW2 ook op **99**:

```cisco change
SW2# configure terminal
SW2(config)# interface gigabitethernet0/1
SW2(config-if)# switchport trunk native vlan 99
SW2(config-if)# end
```

**Opnieuw controleren:** Controleer met `show interfaces trunk` op SW2 of **Native vlan** nu op `99` staat. De console-waarschuwing stopt vanzelf.

***

## Situatie 3: De nieuwe laptop op SW1 kan niemand pingen

### Symptoom
Een docent sluit **PC3** (`192.168.10.30/24`, VLAN 10) aan op `FastEthernet0/5` van **SW1**. Het poortlampje is groen, maar PC3 kan zelfs PC1 (`192.168.10.10`) op dezelfde switch niet pingen.

### Eerst kijken
Je bekijkt de VLAN-lijst en de poortinstellingen van `Fa0/5`:

```cisco safe
SW1# show vlan brief
SW1# show interfaces fastethernet0/5 switchport
```

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/2, Fa0/3, Fa0/4, Fa0/6
10   DOCENTEN                         active    Fa0/1
20   STUDENTEN                        active    Fa0/10
```

```text output
Name: Fa0/5
Switchport: Enabled
Administrative Mode: trunk
Operational Mode: trunk
Access Mode VLAN: 10 (DOCENTEN)
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Poort `Fa0/5` staat op **trunk** (`Operational Mode: trunk`). Een trunk-poort verdwijnt uit `show vlan brief` en plakt 802.1Q-naamkaartjes op pakketjes. Een gewone pc snapt die tags niet en gooit het verkeer weg.

**De fix op SW1:** Zet `Fa0/5` terug op access-poort in VLAN 10:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/5
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# end
```

**Opnieuw controleren:** Kijk met `show vlan brief` of `Fa0/5` weer bij `10 DOCENTEN` staat en ping van PC3 naar PC1.

***

## Situatie 4: De kabel tussen SW1 en SW2 wordt geen trunk

### Symptoom
Je legt een nieuwe kabel tussen `Gi0/2` van **SW1** en `Gi0/2` van **SW2**. Verkeer van VLAN 10 en 20 komt niet aan de overkant.

### Eerst kijken
Je typt `show interfaces trunk` op SW1, maar de uitvoer blijft **leeg**. Daarom bekijk je poort `Gi0/2` op beide switches:

```cisco safe
SW1# show interfaces gigabitethernet0/2 switchport
```

```text output
Name: Gi0/2
Switchport: Enabled
Administrative Mode: dynamic auto
Operational Mode: static access
Negotiation of Trunking: On
Access Mode VLAN: 1 (default)
```

Op **SW2** geeft `show interfaces gigabitethernet0/2 switchport` exact hetzelfde aan (`dynamic auto` en `static access`).

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Beide switches zijn "verlegen". Met **DTP `dynamic auto`** wacht een poort tot de overkant een trunk voorstelt. Omdat SW1 én SW2 allebei wachten, worden ze samen een gewone **access-poort** in VLAN 1.

**De fix op SW1 én SW2:** Maak er aan beide kanten handmatig een vaste trunk van en zet DTP uit met `switchport nonegotiate`:

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/2
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,20,99
SW1(config-if)# switchport nonegotiate
SW1(config-if)# end
```

Voer dezelfde commando's ook op **SW2** uit voor `Gi0/2`.

**Opnieuw controleren:** Typ op beide switches `show interfaces trunk`. Nu zie je `Gi0/2` met status `trunking` en native VLAN `99`.

***

## Situatie 5: VLAN 30 mag over de trunk, maar werkt toch niet op SW2

### Symptoom
Je maakt een nieuw **VLAN 30 (GASTEN)** aan op SW1 en voegt het toe aan de trunk op SW1 en SW2. **PC4** (`192.168.30.10`, op SW1) kan **PC5** (`192.168.30.20`, op SW2) toch niet pingen.

### Eerst kijken
Je controleert de trunk en de VLAN-database op **SW2**:

```cisco safe
SW2# show interfaces trunk
SW2# show vlan brief
```

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gi0/1       on           802.1q         trunking      99

Port        Vlans allowed on trunk
Gi0/1       10,20,30,99

Port        Vlans allowed and active in management domain
Gi0/1       10,20,99
```

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/2, Fa0/3, Fa0/4
10   DOCENTEN                         active    Fa0/1
20   STUDENTEN                        active    Fa0/10
99   NATIVE                           active
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** VLAN 30 staat wel op de gastenlijst (`Vlans allowed on trunk`), maar **VLAN 30 bestaat nog niet op SW2** (het mist bij `Vlans allowed and active` en in `show vlan brief`). Het is alsof de postbode een brief bezorgt voor Kamer 30 in een gebouw waar Kamer 30 niet bestaat: SW2 gooit het pakketje weg.

**De fix op SW2:** Maak VLAN 30 aan op SW2 en zet de poort van PC5 (bijvoorbeeld `Fa0/8`) in VLAN 30:

```cisco change
SW2# configure terminal
SW2(config)# vlan 30
SW2(config-vlan)# name GASTEN
SW2(config-vlan)# exit
SW2(config)# interface fastethernet0/8
SW2(config-if)# switchport mode access
SW2(config-if)# switchport access vlan 30
SW2(config-if)# end
```

**Opnieuw controleren:** Check `show vlan brief` en `show interfaces trunk` op SW2 (nu staat `30` ook onder `active`) en ping opnieuw van PC4 naar PC5.

***

## Aftekenlijst

- [ ] Ik gebruik altijd de 4-stappen-aanpak: kijken, denken, één ding veranderen, opnieuw controleren.
- [ ] Ik herken in `show interfaces trunk` wanneer een VLAN ontbreekt in de allowed-lijst of niet bestaat op de switch.
- [ ] Ik herken een native VLAN-mismatch in de console en kan die gelijkzetten.
- [ ] Ik zie met `show interfaces <poort> switchport` of een pc op een trunk staat of dat DTP (`dynamic auto`) geen trunk opbouwt.
- [ ] Ik gebruik `switchport trunk allowed vlan add <nummer>` om veilig een VLAN toe te voegen.

## Handige vervolgstappen

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- De basis nog een keer oefenen: [Onderwerp 4: Access en Trunk](studievertraging-oefenen-access-trunking)
- Meer achtergrond: [Access- en trunkpoorten uitgelegd](studievertraging-access-trunking)
