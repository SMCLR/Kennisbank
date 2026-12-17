---
id: studievertraging-foutzoeken-etherchannel
title: 'Fout zoeken bij Onderwerp 10: EtherChannel: 5 kapotte netwerken repareren in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Fout zoeken
description: Repareer 5 kapotte EtherChannel-netwerken in simpele taal met een vaste 4-stappen-aanpak, echte show-uitvoer en heldere oplossingen.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco IOS 15.x (Catalyst 2960)
difficulty: gemiddeld
tech: [EtherChannel, LACP, PAgP, Port-channel, Trunk, STP, Cisco IOS, Catalyst, Packet Tracer]
tags: [etherchannel, lacp, pagp, port-channel, fout zoeken, troubleshooting, show etherchannel summary, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-etherchannel, cisco-etherchannel-troubleshooting-mismatch, cisco-etherchannel-lacp-configuratie]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom leer je het meeste van fouten zoeken?

Een werkend netwerk natypen is als koken met een video ernaast: je weet pas echt hoe het werkt als er iets misgaat. Door een kapot netwerk te repareren leer je lezen wat een switch je vertelt.

Bij **EtherChannel** bundel je kabels tussen twee switches (**SW1** en **SW2**) tot één brede snelweg: de **port-channel** (`Po1`). Gaat er iets mis, dan zie je de eerste aanwijzing bijna altijd in `show etherchannel summary`:

| Vlag | Betekenis in gewone taal |
|---|---|
| `Po1(SU)` | **S** = Layer 2, **U** = in gebruik. De snelweg is open. |
| `Po1(SD)` | **S** = Layer 2, **D** = down. De snelweg is dicht. |
| `(P)` | De kabel doet netjes mee in de bundel. |
| `(I)` | **Stand-alone**: de kabel staat los en doet niet mee. |
| `(s)` | **Suspended**: kabel staat op de reservebank door een verschil in instellingen. |
| `(D)` | **Down**: de poort staat uit of heeft geen verbinding. |

> [!INFO] In alle 5 situaties staan **SW1** en **SW2** (Catalyst 2960) gekoppeld met twee kabels op `GigabitEthernet0/1` en `GigabitEthernet0/2`.

## De vaste 4-stappen-aanpak

Ga nooit zomaar commando's gokken. Een monteur kijkt ook eerst onder de motorkap. Volg altijd deze 4 stappen:

1. **Eerst kijken:** lees de klacht en bekijk de status op **beide** switches met `show`-commando's. Verander nog niets.
2. **Dan denken:** vergelijk de uitvoer met de regels van EtherChannel. Kloppen de modi, het protocol en de poortinstellingen?
3. **Dan één ding veranderen:** pas alleen dat ene onderdeel aan. Zo weet je zeker wat het probleem oploste.
4. **Dan opnieuw controleren:** wacht even (in Packet Tracer ~30 seconden) en check opnieuw met `show etherchannel summary`.

> [!TIP] Zie je in Packet Tracer na een aanpassing nog oranje stippen? Wacht een halve minuut tot LACP en STP klaar zijn.

## 5 kapotte netwerken om te repareren

Lees eerst het symptoom en de uitvoer. Bedenk zelf de oorzaak **voordat** je het antwoord opent.

### Situatie 1: Twee kabels, maar maar één kabel werkt

**Symptoom:** Je hebt twee kabels gebundeld in `Po1`, maar de verbinding blijft traag. Bij `show spanning-tree` blokkeert STP nog steeds een kabel (`BLK`).

**Kijken:**

```cisco safe
SW1# show etherchannel summary
SW1# show running-config interface gigabitethernet0/1
SW2# show running-config interface gigabitethernet0/1
```

**Voorbeelduitvoer:**

```text output
SW1# show etherchannel summary
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-------------------------
1      Po1(SD)         LACP      Gi0/1(I)    Gi0/2(I)

SW1# show running-config interface gigabitethernet0/1
interface GigabitEthernet0/1
 channel-group 1 mode passive

SW2# show running-config interface gigabitethernet0/1
interface GigabitEthernet0/1
 channel-group 1 mode passive
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Beide switches staan op LACP **`passive`**. Net als twee verlegen mensen aan de telefoon die allebei wachten tot de ander iets zegt. Niemand start het gesprek, dus blijft de bundel `SD` en staan de poorten los (`I`).

**Fix (zet minstens één kant op `active`):**

```cisco change
SW1# configure terminal
SW1(config)# interface range gigabitethernet0/1 - 2
SW1(config-if-range)# channel-group 1 mode active
SW1(config-if-range)# end
```

Controleer met `show etherchannel summary`: nu zie je `Po1(SU)` met `Gi0/1(P)` en `Gi0/2(P)`.

***

### Situatie 2: De switches verstaan elkaar niet

**Symptoom:** Een collega stelde SW1 in en jij deed SW2. De kabels zijn groen, maar `Po1` komt aan geen enkele kant omhoog.

**Kijken:**

```cisco safe
SW1# show etherchannel summary
SW2# show etherchannel summary
```

**Voorbeelduitvoer:**

```text output
SW1# show etherchannel summary
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-------------------------
1      Po1(SD)         LACP      Gi0/1(I)    Gi0/2(I)

SW2# show etherchannel summary
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-------------------------
1      Po1(SD)         PAgP      Gi0/1(I)    Gi0/2(I)
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** SW1 spreekt **LACP** en SW2 spreekt **PAgP**. Dat is alsof iemand Nederlands praat tegen iemand die alleen Frans verstaat: ze komen nooit tot een afspraak.

**Fix (zet SW2 ook op LACP `active`):**

```cisco change
SW2# configure terminal
SW2(config)# interface range gigabitethernet0/1 - 2
SW2(config-if-range)# no channel-group 1
SW2(config-if-range)# channel-group 1 mode active
SW2(config-if-range)# end
```

> [!LET OP] Gebruik bij een wissel van PAgP naar LACP eerst `no channel-group 1`. Zonder die stap weigert IOS (en Packet Tracer) vaak het nieuwe protocol.

***

### Situatie 3: De ene kant zegt 'up', de andere 'down'

**Symptoom:** Op SW1 lijkt de bundel actief, maar het netwerk hapert of valt weg. Op SW2 blijft `Po1` op `down`.

**Kijken:**

```cisco safe
SW1# show etherchannel summary
SW2# show etherchannel summary
```

**Voorbeelduitvoer:**

```text output
SW1# show etherchannel summary
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-------------------------
1      Po1(SU)         -         Gi0/1(P)    Gi0/2(P)

SW2# show etherchannel summary
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-------------------------
1      Po1(SD)         LACP      Gi0/1(I)    Gi0/2(I)
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Het streepje (`-`) bij `Protocol` op SW1 betekent **`mode on`**. SW1 forceert de bundel zonder overleg. SW2 wacht op **LACP**-berichten die nooit komen. Meng `on` nooit met LACP of PAgP.

**Fix (zet SW1 ook op LACP `active`):**

```cisco change
SW1# configure terminal
SW1(config)# interface range gigabitethernet0/1 - 2
SW1(config-if-range)# no channel-group 1
SW1(config-if-range)# channel-group 1 mode active
SW1(config-if-range)# end
```

> [!LET OP] Echte Cisco-switches kunnen bij `on` tegenover LACP de poorten op slot zetten (`err-disabled`). Packet Tracer toont meestal alleen `SU` aan de ene kant en `SD` met `(I)` aan de andere kant, maar de bundel werkt niet.

***

### Situatie 4: Eén kabel staat op de reservebank

**Symptoom:** De bundel `Po1` is `SU`, maar maar één kabel werkt. De tweede kabel (`Gi0/2`) doet niet mee.

**Kijken:**

```cisco safe
SW1# show etherchannel summary
SW1# show interfaces status
```

**Voorbeelduitvoer:**

```text output
SW1# show etherchannel summary
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-------------------------
1      Po1(SU)         LACP      Gi0/1(P)    Gi0/2(s)

SW1# show interfaces status
Port   Name      Status     Vlan   Duplex  Speed Type
Gi0/1            connected  trunk  a-full a-1000 10/100/1000BaseTX
Gi0/2            connected  trunk    full    100 10/100/1000BaseTX
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Alle rijstroken van een snelweg moeten even snel zijn. `Gi0/1` draait op **1000 Mbps**, maar `Gi0/2` staat handmatig op **100 Mbps**. De switch zet `Gi0/2` daarom op de reservebank met `(s)` (*suspended*).

**Fix (zet `Gi0/2` terug op `auto` en herstart de poort kort):**

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/2
SW1(config-if)# speed auto
SW1(config-if)# duplex auto
SW1(config-if)# shutdown
SW1(config-if)# no shutdown
SW1(config-if)# end
```

> [!LET OP] In Packet Tracer krijgt een poort met een andere snelheid soms de vlag `(I)` of `(D)` in plaats van `(s)`. Check daarom bij twijfel altijd `show interfaces status`.

***

### Situatie 5: De bundel is groen, maar VLAN 10 komt niet aan

**Symptoom:** Beide switches tonen `Po1(SU)` met `Gi0/1(P)` en `Gi0/2(P)`. Toch kunnen pc's in **VLAN 10** op SW1 niet pingen naar VLAN 10 op SW2.

**Kijken:**

```cisco safe
SW1# show etherchannel summary
SW1# show interfaces trunk
SW1# show running-config interface port-channel 1
```

**Voorbeelduitvoer:**

```text output
SW1# show etherchannel summary
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-------------------------
1      Po1(SU)         LACP      Gi0/1(P)    Gi0/2(P)

SW1# show interfaces trunk
(geen uitvoer: er is geen actieve trunk)

SW1# show running-config interface port-channel 1
interface Port-channel1
!
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De snelweg is open, maar staat nog in de standaard **access-modus** (alleen VLAN 1). Zonder **trunk** op `Port-channel1` wordt verkeer van VLAN 10 tegengehouden.

**Fix (zet `switchport mode trunk` op `Po1` op SW1 én SW2):**

```cisco change
SW1# configure terminal
SW1(config)# interface port-channel 1
SW1(config-if)# switchport mode trunk
SW1(config-if)# end
```

Herhaal dit op SW2 en check met `show interfaces trunk`. Nu staat `Po1` als actieve trunk en werkt de ping in VLAN 10.

> [!TIP] Pas trunk-instellingen altijd aan op `interface port-channel 1`, niet op de losse poorten. Dan blijven alle kabels in de bundel gelijk.

## Aftekenlijst

- [ ] Ik volg de 4 stappen: kijken, denken, één ding veranderen, opnieuw controleren.
- [ ] Ik herken `SU`, `SD`, `(P)`, `(I)` en `(s)` in `show etherchannel summary`.
- [ ] Ik herken fouten met `passive` + `passive`, LACP tegenover PAgP en `on` tegenover LACP.
- [ ] Ik kan met `show interfaces status` een verschil in snelheid of duplex opsporen.
- [ ] Ik weet dat `Po1(SU)` nog steeds `switchport mode trunk` nodig heeft voor meerdere VLAN's.

## Handige vervolgstappen

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Basis nog even herhalen: [Onderwerp 10: EtherChannel](studievertraging-oefenen-etherchannel)
- Meer diepgang over storingen: [EtherChannel troubleshooting (uitgebreid)](cisco-etherchannel-troubleshooting-mismatch)
