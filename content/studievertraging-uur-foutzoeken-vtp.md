---
id: studievertraging-foutzoeken-vtp
title: Fout zoeken bij Onderwerp 5: VTP: 5 kapotte netwerken repareren in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Fout zoeken
description: Oefen in gewone taal met 5 kapotte VTP-netwerken: leer stap voor stap fouten vinden in domeinnamen, trunks, VTP-modi en revisienummers.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco VTP v1, v2 en v3
difficulty: gemiddeld
tech: [VTP, VLAN, Trunk, Cisco IOS, Catalyst, Packet Tracer]
tags: [vtp, fout zoeken, troubleshooting, vtp domain, vtp mode, revisienummer, vlan, trunk, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-vtp, cisco-vtp-vlan-trunking-protocol, cisco-vtp-revision-risico-herstel]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom fouten zoeken je het meeste leert

Commando's overtypen lukt bijna iedereen. Maar op de toets en op stage krijg je vaak een netwerk dat **al gebouwd is, maar stuk is**. Iemand maakte een typfout, vergat een trunk of prikte een oude switch in.

Fouten zoeken is net als dokter spelen voor je netwerk: eerst goed kijken wat er mis is, pas daarna ingrijpen. Met deze 5 kapotte VTP-netwerken leer je pas echt hoe VTP werkt en waarom VLAN's soms niet doorkomen of opeens verdwijnen.

> [!INFO] Nog niet helemaal zeker wat Server, Client, Transparent en revisienummer betekenen? Kijk eerst even in [Onderwerp 5: VTP](studievertraging-oefenen-vtp).

## De vaste 4-stappen-aanpak

Volg bij **elke** storing deze vier stappen. Zo blijf je rustig en maak je niets extra kapot:

1. **Eerst kijken:** Verander nog niets! Gebruik alleen veilige `show`-commando's.
2. **Dan denken:** Vergelijk wat je ziet met hoe het hoort te zijn (domeinnaam, trunk, modus, revisienummer).
3. **Dan één ding veranderen:** Pas precies één oorzaak aan, nooit vijf dingen tegelijk.
4. **Dan opnieuw controleren:** Typ opnieuw je `show`-commando's en check of de VLAN's nu kloppen.

> [!LET OP] In Cisco Packet Tracer werken VTP v1 en v2 goed op Catalyst 2960-switches. VTP v3 en `vtp mode off` worden in Packet Tracer meestal niet ondersteund; controleer dat eventueel met `vtp version ?` of `vtp mode ?`.

***

## Situatie 1: Het nieuwe VLAN komt niet aan op SW2

### Symptoom

Op hoofdswitch **SW1** (VTP Server) heb je VLAN 10 (`DOCENTEN`) aangemaakt. Er loopt een trunk tussen SW1 en **SW2** (VTP Client), maar op SW2 verschijnt VLAN 10 niet.

### Wat je eerst bekijkt

```cisco safe
SW1# show interfaces trunk
SW1# show vtp status
```

Uitvoer op **SW1**:

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gig0/1      on           802.1q         trunking      1

VTP version running             : 1
VTP Domain Name                 : SCHOOL
VTP Operating Mode              : Server
Configuration Revision          : 1
Number of existing VLANs        : 6
```

Daarna kijk je op **SW2**:

```cisco safe
SW2# show vtp status
```

Uitvoer op **SW2**:

```text output
VTP version running             : 1
VTP Domain Name                 : school
VTP Operating Mode              : Client
Configuration Revision          : 0
Number of existing VLANs        : 5
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De domeinnaam is **hoofdlettergevoelig**: SW1 heeft `SCHOOL` en SW2 heeft `school`. Voor VTP zijn dat twee verschillende scholen, dus SW2 negeert de berichten van SW1.

**De fix op SW2:**

```cisco change
SW2# configure terminal
SW2(config)# vtp domain SCHOOL
SW2(config)# end
```

Check daarna op SW2 met `show vlan brief` en `show vtp status` of VLAN 10 binnen is en `Configuration Revision` op `1` staat.

***

## Situatie 2: Zelfde domein, maar toch lege VLAN-lijst op SW2

### Symptoom

Op **SW1** (Server) staan VLAN 10 (`DOCENTEN`) en VLAN 20 (`STUDENTEN`). Op **SW2** (Client) staat het domein exact goed (`LAB`), maar de VLAN's komen niet door.

### Wat je eerst bekijkt

```cisco safe
SW1# show vtp status
SW1# show interfaces trunk
SW1# show interfaces gigabitethernet0/1 switchport
```

Uitvoer op **SW1**:

```text output
VTP Domain Name                 : LAB
VTP Operating Mode              : Server
Configuration Revision          : 2

SW1# show interfaces trunk
(geen uitvoer)

Name: Gig0/1
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Poort `Gig0/1` is een **access-poort** in plaats van een **trunk**. VTP-berichten reizen alleen over trunks — net zoals een bezorgbus alleen over de snelweg (trunk) mag rijden en niet over een fietspad (access-poort).

**De fix op SW1 én SW2:**

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# no shutdown
SW1(config-if)# end
```

Doe ditzelfde op `Gig0/1` van **SW2**. Controleer daarna met `show interfaces trunk` en op SW2 met `show vlan brief`.

***

## Situatie 3: SW3 krijgt het nieuwe VLAN wel, maar SW2 niet!

### Symptoom

Drie switches staan op een rij via trunks: **SW1** (Server) naar **SW2**, en SW2 naar **SW3** (Client). Je maakt op SW1 VLAN 30 (`GASTEN`) aan. SW3 krijgt VLAN 30 netjes binnen, maar **SW2** niet!

### Wat je eerst bekijkt

```cisco safe
SW2# show vtp status
SW2# show vlan brief
```

Uitvoer op **SW2**:

```text output
VTP version running             : 1
VTP Domain Name                 : LAB
VTP Operating Mode              : Transparent
Configuration Revision          : 0
Number of existing VLANs        : 5

VLAN Name                             Status    Ports
---- -------------------------------- --------- -----------------
1    default                          active    Fa0/1, Fa0/2
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** SW2 staat op **`Transparent`**. Zo'n eigenwijze switch werkt als postbode: hij geeft de envelop van SW1 netjes door aan SW3, maar maakt hem zelf niet open. Daarom blijft zijn eigen VLAN-lijst leeg.

**De fix op SW2:**

```cisco change
SW2# configure terminal
SW2(config)# vtp mode client
SW2(config)# end
```

> [!TIP] Zie je VLAN 30 niet direct? Wacht heel even op de volgende VTP-advertentie (of klik in Packet Tracer op Fast Forward Time) en check opnieuw met `show vlan brief`.

***

## Situatie 4: De switch weigert een nieuw VLAN aan te maken

### Symptoom

Een collega wil VLAN 40 (`PRINTERS`) aanmaken op **SW2**, maar krijgt meteen een foutmelding.

### Wat je eerst bekijkt

```cisco safe
SW2# show vtp status
```

Uitvoer op **SW2**:

```text output
SW2(config)# vlan 40
VTP VLAN configuration not allowed when device is in CLIENT mode.

VTP Domain Name                 : LAB
VTP Operating Mode              : Client
Configuration Revision          : 3
Number of existing VLANs        : 8
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** SW2 is een **VTP Client**. Een Client mag alleen de klassenlijst van de Server overnemen en mag zelf geen VLAN's aanmaken. De foutmelding beschermt het netwerk.

**De fix (op SW1, niet op SW2!):** Maak VLAN 40 aan op de **VTP Server (SW1)**.

```cisco change
SW1# configure terminal
SW1(config)# vlan 40
SW1(config-vlan)# name PRINTERS
SW1(config-vlan)# end
```

Controleer daarna op **SW2** met `show vlan brief`: VLAN 40 verschijnt nu vanzelf.

***

## Situatie 5: Paniek! Alle VLAN's zijn opeens verdwenen

### Symptoom

Het netwerk in domein `LAB` draaide goed met VLAN 10, 20 en 30 (revisienummer `4`). Iemand prikt een oude reserve-switch (**SW9**) met een trunk in **SW1**. Binnen vijf seconden zijn alle zelfgemaakte VLAN's op SW1 en SW2 verdwenen!

### Wat je eerst bekijkt

```cisco safe
SW1# show vtp status
SW1# show vlan brief
```

Uitvoer op **SW1**:

```text output
VTP Domain Name                 : LAB
VTP Operating Mode              : Server
Configuration Revision          : 15
Number of existing VLANs        : 5

VLAN Name                             Status    Ports
---- -------------------------------- --------- -----------------
1    default                          active    Fa0/1, Fa0/2
```

En op de oude switch **SW9**:

```cisco safe
SW9# show vtp status
```

Uitvoer op **SW9**:

```text output
VTP Domain Name                 : LAB
VTP Operating Mode              : Client
Configuration Revision          : 15
Number of existing VLANs        : 5
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De **revisienummer-valkuil**! SW9 had nog hetzelfde domein (`LAB`), maar met een **hoger revisienummer (`15` in plaats van `4`)** en een lege VLAN-lijst. In VTP v1 en v2 wint het hoogste nummer **altijd** — zelfs van een Client. SW1 gooide dus zijn hele eigen lijst weg.

**De fix in twee stappen:**

1. Zet de uplink van **SW9** uit en reset zijn revisienummer naar `0`:

```cisco change
SW9# configure terminal
SW9(config)# interface gigabitethernet0/1
SW9(config-if)# shutdown
SW9(config-if)# exit
SW9(config)# vtp mode transparent
SW9(config)# vtp domain RESET
SW9(config)# vtp domain LAB
SW9(config)# vtp mode client
SW9(config)# end
```

Check op SW9 met `show vtp status` dat `Configuration Revision` echt op `0` staat.

2. Maak op **SW1** de VLAN's opnieuw aan. Het revisienummer stijgt boven `15` uit (`16`, `17`, `18`), zodat alle switches de goede lijst weer overnemen:

```cisco change
SW1# configure terminal
SW1(config)# vlan 10
SW1(config-vlan)# name DOCENTEN
SW1(config-vlan)# vlan 20
SW1(config-vlan)# name STUDENTEN
SW1(config-vlan)# vlan 30
SW1(config-vlan)# name GASTEN
SW1(config-vlan)# end
```

Zet daarna de uplink op SW9 weer aan (`no shutdown`) en check op alle switches met `show vlan brief`. De poorttoewijzingen werken vanzelf weer zodra de VLAN's terug zijn.

***

## Aftekenlijst

Kun je deze vijf punten afvinken? Dan kun je VTP-fouten zelfstandig vinden en oplossen!

- [ ] Ik gebruik de 4-stappen-aanpak: eerst kijken, dan denken, dan één ding veranderen, dan opnieuw controleren.
- [ ] Ik herken een typfout of verkeerde hoofdletter in `VTP Domain Name` via `show vtp status`.
- [ ] Ik controleer altijd met `show interfaces trunk` of er wel een trunk actief is.
- [ ] Ik snap waarom `Transparent` geen VLAN's overneemt en waarom een `Client` `vlan`-commando's weigert.
- [ ] Ik weet hoe een te hoog revisienummer VLAN's wist en hoe ik een switch veilig terugzet naar `0`.

## Handige vervolgstappen

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- De basis van VTP nog eens rustig oefenen: [Onderwerp 5: VTP](studievertraging-oefenen-vtp)
- Meer diepgang over revisienummers en herstel: [Cisco VTP: revisienummer, overschrijven van VLAN's en herstel](cisco-vtp-revision-risico-herstel)
