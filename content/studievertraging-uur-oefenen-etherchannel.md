---
id: studievertraging-oefenen-etherchannel
title: 'Onderwerp 10 oefenen (EtherChannel): kabels bundelen in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Switching
description: Leer in simpele taal hoe je met EtherChannel twee kabels tussen switches bundelt tot één snelle verbinding, het verschil tussen LACP, PAgP en on, en hoe je de bundel controleert met show etherchannel summary.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco IOS 15.x (Catalyst 2960)
difficulty: gemiddeld
tech: [EtherChannel, LACP, PAgP, Port-channel, STP, Trunk, Cisco IOS, Catalyst, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, etherchannel, lacp, pagp, port-channel, channel-group, active, passive, desirable, auto, show etherchannel summary, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-access-trunking, cisco-etherchannel-lacp-configuratie]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat er twee dorpen zijn met één weg ertussen. Op drukke dagen staat iedereen in de file. Dus leg je een tweede weg ernaast. Maar nu denkt de verkeersregelaar: "Twee wegen tussen dezelfde dorpen? Dan rijdt het verkeer misschien rondjes!" Hij zet een van de twee wegen dicht met een slagboom. Je hebt dus twee wegen aangelegd, maar je mag er maar één gebruiken.

In een netwerk gebeurt precies dit. Twee switches met twee kabels ertussen? Dan sluit **STP (Spanning Tree Protocol)** een van die kabels af. Hij is bang voor een **loop** (verkeer dat eindeloos rondjes draait). De tweede kabel doet niets, tot de eerste kapotgaat.

**EtherChannel** lost dat op. Je zegt tegen de switches: "Deze twee wegen horen bij elkaar. Maak er samen één brede snelweg van." Nu ziet STP maar **één** verbinding en sluit niets meer af. Alle kabels werken tegelijk. Gaat er één kabel stuk, dan blijft de snelweg open met de andere kabel.

Die ene brede snelweg heet in IOS een **port-channel**. Het is een soort nep-poort die uit meerdere echte poorten bestaat.

> [!INFO] Een bundel is niet "dubbel zo snel voor één gesprek". Het verkeer wordt verdeeld over de kabels, per verbinding. Met veel verbindingen tegelijk gebruik je dus alle kabels. Eén download gebruikt meestal één kabel.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **EtherChannel** | Meerdere kabels bundelen tot één logische verbinding. |
| **Port-channel** | De "nep-poort" die de hele bundel voorstelt. Je stelt hem in met `interface port-channel 1`. |
| **channel-group** | Het commando op een echte poort dat zegt: "jij hoort bij bundel 1". |
| **LACP** | De open standaard (IEEE) om te onderhandelen over een bundel. Werkt ook met andere merken. Standen: `active` en `passive`. |
| **PAgP** | De Cisco-eigen variant van LACP. Standen: `desirable` en `auto`. |
| **`on`** | Geen onderhandeling. De poort wordt gewoon in de bundel gezet. Alleen `on` met `on` werkt. |
| **active / desirable** | "Ik begin zelf het gesprek en vraag of we een bundel maken." |
| **passive / auto** | "Ik wacht af. Vraagt de ander het, dan doe ik mee." |

Welke combinaties werken? Zo onthoud je het:

- LACP: `active` + `active` werkt. `active` + `passive` werkt. `passive` + `passive` werkt **niet**, want niemand begint het gesprek.
- PAgP: `desirable` + `desirable` werkt. `desirable` + `auto` werkt. `auto` + `auto` werkt **niet**.
- `on` + `on` werkt. Meng `on` nooit met LACP of PAgP.

> [!TIP] Kies in de praktijk gewoon `active` aan beide kanten. LACP is de standaard die bijna overal werkt, en `active` + `active` is de veiligste combinatie.

**De gouden regel:** alle poorten in dezelfde bundel moeten **precies dezelfde instellingen** hebben. Dus dezelfde snelheid (`speed`), dezelfde duplex, dezelfde modus (allemaal access of allemaal trunk) en dezelfde VLAN's. Het is net als twee wegen die samen één snelweg worden: ze moeten even breed en even snel zijn, anders past het niet.

> [!TIP] Twijfel je nog hoe een trunk werkt? Kijk dan eerst even terug bij [Onderwerp 4: Access en Trunking](studievertraging-oefenen-access-trunking).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en zet twee Catalyst 2960-switches neer: **SW1** en **SW2**. Verbind ze met **twee** kabels: `GigabitEthernet0/1` van SW1 met `GigabitEthernet0/1` van SW2, en `GigabitEthernet0/2` van SW1 met `GigabitEthernet0/2` van SW2. Wacht even tot alle lampjes groen zijn.

### Oefening 1: Eerst zien wat STP doet, dan de bundel maken

**Stap 1: Kijk eerst hoe het er zonder bundel uitziet**

```cisco safe
SW1# show spanning-tree
SW2# show spanning-tree
```

Kijk bij de poorten `Gi0/1` en `Gi0/2`. Op één van de twee switches zie je bij een van de poorten de rol `Altn` en de status `BLK` (blocking). Dat is de afgesloten kabel: de slagboom staat dicht.

**Stap 2: Maak de bundel op SW1 (LACP, active)**

```cisco change
SW1> enable
SW1# configure terminal
SW1(config)# interface range gigabitethernet0/1 - 2
SW1(config-if-range)# channel-group 1 mode active
SW1(config-if-range)# exit
SW1(config)# end
```

Met `interface range` stel je beide poorten in één keer in. Zo weet je zeker dat ze dezelfde instellingen krijgen.

**Stap 3: Doe hetzelfde op SW2**

```cisco change
SW2> enable
SW2# configure terminal
SW2(config)# interface range gigabitethernet0/1 - 2
SW2(config-if-range)# channel-group 1 mode active
SW2(config-if-range)# exit
SW2(config)# end
```

Het commando `channel-group` maakt vanzelf de interface `Port-channel1` aan. Wacht een halve minuut, want de onderhandeling en STP hebben even tijd nodig.

**Stap 4: Controleer de bundel**

```cisco safe
SW1# show etherchannel summary
```

Je ziet iets zoals dit:

```text output
Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        H - Hot-standby (LACP only)
        R - Layer3      S - Layer2
        U - in use      f - failed to allocate aggregator

Number of channel-groups in use: 1
Number of aggregators:           1

Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)         LACP      Gi0/1(P)    Gi0/2(P)
```

Zo lees je het:

- **`Po1(SU)`**: de bundel zelf. **S** = Layer 2 (switch-modus), **U** = in gebruik. Dit is goed.
- **`Gi0/1(P)` en `Gi0/2(P)`**: **P** = deze poort zit in de bundel. Ook goed.
- **`SD`**: de bundel is **down**. Er is iets mis.
- **`I`** (stand-alone): de poort doet niet mee en staat los. Er is iets mis.

***

### Oefening 2: De port-channel als trunk instellen

De bundel is nu één logische poort. Een trunk stel je daarom in op de **port-channel**, niet op de losse poorten. De losse poorten nemen de instelling dan vanzelf over.

**Stap 1: Zet de trunk op de port-channel (SW1 én SW2)**

```cisco change
SW1# configure terminal
SW1(config)# interface port-channel 1
SW1(config-if)# switchport mode trunk
SW1(config-if)# end
```

Doe op SW2 precies hetzelfde:

```cisco change
SW2# configure terminal
SW2(config)# interface port-channel 1
SW2(config-if)# switchport mode trunk
SW2(config-if)# end
```

**Stap 2: Maak een VLAN en kijk of het door de bundel gaat**

```cisco change
SW1# configure terminal
SW1(config)# vlan 10
SW1(config-vlan)# name DOCENTEN
SW1(config-vlan)# end
SW2# configure terminal
SW2(config)# vlan 10
SW2(config-vlan)# name DOCENTEN
SW2(config-vlan)# end
```

**Stap 3: Controleer de trunk en STP**

```cisco safe
SW1# show interfaces trunk
SW1# show spanning-tree vlan 10
```

Bij `show interfaces trunk` zie je nu de **`Po1`** als trunk staan, en niet meer de losse poorten `Gi0/1` en `Gi0/2`. Bij `show spanning-tree vlan 10` verschijnt ook `Po1`. STP ziet nog maar één verbinding, dus er is geen kabel meer met de status `BLK`.

> [!TIP] Wil je later iets aanpassen, bijvoorbeeld welke VLAN's door de trunk mogen? Doe dat dan altijd op `interface port-channel 1`. Zo krijgen alle kabels in de bundel dezelfde instelling.

***

### Oefening 3: Mini-fout-experiment (twee keer passive)

Nu gaan we expres iets stuk maken. Zo leer je hoe een fout eruitziet. Je zet beide kanten op **`passive`**. Dan wacht iedereen op de ander, en niemand begint het gesprek.

**Stap 1: Zet beide switches op passive**

```cisco change
SW1# configure terminal
SW1(config)# interface range gigabitethernet0/1 - 2
SW1(config-if-range)# channel-group 1 mode passive
SW1(config-if-range)# end
```

```cisco change
SW2# configure terminal
SW2(config)# interface range gigabitethernet0/1 - 2
SW2(config-if-range)# channel-group 1 mode passive
SW2(config-if-range)# end
```

**Stap 2: Kijk wat er gebeurt**

```cisco safe
SW1# show etherchannel summary
```

Na een halve minuut zie je ongeveer dit:

```text output
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SD)         LACP      Gi0/1(I)    Gi0/2(I)
```

De bundel is `SD` (down) en de poorten zijn `I` (los). Daarmee werkt de bundel niet meer en gaat STP weer één kabel afsluiten. Dat is precies wat je wilde voorkomen!

**Stap 3: Repareer het door één kant op active te zetten**

```cisco change
SW1# configure terminal
SW1(config)# interface range gigabitethernet0/1 - 2
SW1(config-if-range)# channel-group 1 mode active
SW1(config-if-range)# end
```

Wacht weer een halve minuut en controleer met `show etherchannel summary`. Je ziet nu weer `Po1(SU)` met `Gi0/1(P)` en `Gi0/2(P)`. Eén kant `active` is genoeg, want SW2 (`passive`) antwoordt dan op de vraag van SW1.

> [!LET OP] Pakt de switch de nieuwe modus niet over? Haal dan eerst op beide switches de poorten uit de bundel met `no channel-group 1` op de `interface range`. Zet ze daarna opnieuw in de bundel met de gewenste modus.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst even uit je hoofd te beantwoorden.

1. Waarom sluit STP een van de twee kabels af als je geen EtherChannel gebruikt, en wat verandert er met EtherChannel?
2. SW1 staat op LACP `passive` en SW2 staat ook op LACP `passive`. Komt de bundel op? Waarom wel of niet?
3. In `show etherchannel summary` zie je `Po1(SD)` en `Gi0/1(I)`. Wat betekent dat?
4. Eén poort in de bundel staat op 100 Mbps en de andere op 1000 Mbps. Gaat dat goed?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | STP is bang voor een loop en blokkeert daarom de extra kabel. Met EtherChannel ziet STP de hele bundel als **één** verbinding, dus alle kabels blijven actief. |
| **Vraag 2** | **Nee.** Bij `passive` + `passive` begint niemand de onderhandeling. Zet minstens één kant op `active`. |
| **Vraag 3** | De bundel is **down** (`SD`) en de poort staat **los** (`I`, stand-alone). De poort doet niet mee in de bundel. |
| **Vraag 4** | **Nee.** Alle poorten in een bundel moeten dezelfde `speed`, duplex, modus en VLAN's hebben. De poort met afwijkende instellingen valt uit de bundel. |

## Wat doe je als het niet werkt?

Komt de bundel niet op of zie je `SD` en `I`? Loop dan deze top 3 beginnersfouten langs:

1. **De modi passen niet bij elkaar.** `passive` + `passive` (LACP) of `auto` + `auto` (PAgP) werkt niet. Je mengt ook niet `on` met `active`, of LACP met PAgP. Controleer beide kanten met `show etherchannel summary` en `show running-config`. Zet bij twijfel beide kanten op `channel-group 1 mode active`.
2. **De poorten hebben ongelijke instellingen.** Eén poort heeft een andere `speed`, duplex, modus of andere VLAN's. Zo'n poort valt uit de bundel (je ziet bijvoorbeeld de vlag `s` voor suspended). Vergelijk de poorten met `show running-config interface gigabitethernet0/1` en `show running-config interface gigabitethernet0/2`. Maak ze gelijk.
3. **De trunk staat niet op de port-channel.** Alleen de losse poorten ingesteld op trunk, of op één switch vergeten. Controleer met `show interfaces trunk` of `Po1` als trunk verschijnt, en stel `switchport mode trunk` in op `interface port-channel 1` van **beide** switches.

> [!TIP] Zie je een gele of oranje stip op de kabel in Packet Tracer? Wacht dan even. De bundel en STP hebben een halve minuut nodig. Pas daarna zijn de lampjes groen.

## Aftekenlijst (klaar voor Onderwerp 11?)

Kun je alle vakjes hieronder met een gerust hart afvinken? Dan snap je EtherChannel en ben je helemaal klaar voor het volgende onderwerp!

- [ ] Ik kan in mijn eigen woorden uitleggen waarom STP anders een van de kabels afsluit en wat EtherChannel daaraan doet.
- [ ] Ik ken het verschil tussen **LACP** (`active`/`passive`), **PAgP** (`desirable`/`auto`) en **on**, en weet welke combinaties werken.
- [ ] Ik heb in Packet Tracer met `interface range` en `channel-group 1 mode active` een bundel gemaakt en `switchport mode trunk` op `interface port-channel 1` gezet.
- [ ] Ik kan in `show etherchannel summary` de vlaggen `SU`, `SD`, `P` en `I` aflezen.
- [ ] Ik weet dat alle poorten in een bundel dezelfde speed, duplex, modus en VLAN's moeten hebben.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang over EtherChannel met LACP: [EtherChannel uitgebreid](cisco-etherchannel-lacp-configuratie)
- Het vorige oefenonderwerp: [Onderwerp 9: STP](studievertraging-oefenen-stp)
- Door naar het volgende oefenonderwerp: [Onderwerp 11: Inter-VLAN routing](studievertraging-oefenen-inter-vlan)
