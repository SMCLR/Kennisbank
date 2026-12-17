---
id: studievertraging-oefenen-vtp
title: Onderwerp 5 oefenen (VTP): VLAN's delen en de revisie-valkuil in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Switching
description: Leer in simpele taal hoe VTP VLAN-lijsten deelt tussen switches, wat Server, Client en Transparent doen en hoe je de revisienummer-valkuil voorkomt.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco VTP v1, v2 en v3
difficulty: gemiddeld
tech: [VTP, VLAN, Trunk, Cisco IOS, Catalyst, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, vtp, vtp domain, vtp mode, server, client, transparent, revisienummer, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-vtp, studievertraging-oefenen-access-trunking, studievertraging-oefenen-lldp]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco IOS VTP Configuration Guide | https://www.cisco.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat er één schoolbestuur is met tien scholen. Op elke school moeten precies dezelfde klassen bestaan: groep 10 (Docenten), groep 20 (Studenten) en groep 30 (Gasten). Zonder hulp moet je naar alle tien de scholen fietsen om die klassenlijst met de hand over te schrijven. Dat kost tijd en je maakt snel een foutje.

**VTP (VLAN Trunking Protocol)** lost dat op. Eén hoofdmeester op de hoofdschool houdt de klassenlijst bij. Zodra hij een nieuwe klas opschrijft of weghaalt, kopieert hij de lijst automatisch naar alle andere scholen. In een netwerk doet de hoofdswitch (de **Server**) precies dat: hij stuurt zijn VLAN-lijst via de trunk-kabels naar alle andere switches.

Bovenaan elk papier van de klassenlijst staat een versienummer, bijvoorbeeld *Versie 4*. Dat is het **revisienummer**. Zodra een school een lijst krijgt met een *hoger* versienummer, gooit die school zijn eigen lijst weg en neemt de nieuwe over. Superhandig, maar ook link: als iemand een oude switch uit de kast trekt waar per ongeluk *Versie 12* op staat met een lege lijst, nemen alle andere switches die lege lijst over. Dan ligt het hele netwerk plat!

> [!INFO] VTP stuurt alleen de **namen en nummers van VLAN's** door via trunk-poorten. Welke pc in welk VLAN zit, stel je nog steeds per switchpoort in.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **VTP-domein** | De groepsnaam van de switches die samen een lijst delen. Let op: hoofdletters tellen mee (`LAB` is iets anders dan `lab`). |
| **Server** | De hoofdmeester. Hier mag je VLAN's aanmaken, veranderen en verwijderen. Hij stuurt de nieuwe lijst naar de rest. |
| **Client** | Een volg-switch. Hij luistert naar de Server en neemt de lijst over. Je mag hier zelf **geen** VLAN's aanmaken of weghalen. |
| **Transparent** | De eigenwijze switch. Hij doet zijn eigen ding met zijn eigen VLAN's, maar geeft VTP-berichten wel netjes door aan de volgende switch (bij VTP v1 en v2). |
| **Off** | VTP staat helemaal uit (alleen bij VTP v3). Hij doet zijn eigen ding en geeft ook geen VTP-berichten door. |
| **Revisienummer (`Configuration Revision`)** | Het versienummer van de VLAN-lijst. Bij elke wijziging op de Server gaat dit getal met 1 omhoog. Het hoogste nummer wint altijd. |

> [!TIP] Twijfel je nog hoe je een trunk-kabel instelt tussen twee switches? Kijk dan eerst even terug bij [Onderwerp 4: Access en Trunking](studievertraging-oefenen-access-trunking).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en zet twee Catalyst 2960-switches neer: **SW1** en **SW2**. Verbind poort `GigabitEthernet0/1` van SW1 met poort `GigabitEthernet0/1` van SW2 met een netwerkkabel.

### Oefening 1: SW1 als Server en SW2 als Client instellen

VTP werkt alleen als er een **trunk** tussen de switches loopt en als ze precies dezelfde **domeinnaam** hebben. Dat regelen we eerst.

**Stap 1: Maak op SW1 de trunk en stel hem in als VTP Server**

```cisco change
SW1> enable
SW1# configure terminal
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# no shutdown
SW1(config-if)# exit
SW1(config)# vtp domain LAB
SW1(config)# vtp mode server
SW1(config)# end
```

**Stap 2: Maak op SW2 de trunk en stel hem in als VTP Client**

```cisco change
SW2> enable
SW2# configure terminal
SW2(config)# interface gigabitethernet0/1
SW2(config-if)# switchport mode trunk
SW2(config-if)# no shutdown
SW2(config-if)# exit
SW2(config)# vtp domain LAB
SW2(config)# vtp mode client
SW2(config)# end
```

**Stap 3: Controleer op beide switches of de trunk en VTP goed staan**

```cisco safe
SW1# show interfaces trunk
SW1# show vtp status
```

Doe ditzelfde op SW2. Kijk bij `show vtp status` vooral naar `VTP Domain Name` (moet `LAB` zijn), `VTP Operating Mode` (`Server` op SW1, `Client` op SW2) en `Configuration Revision` (begint meestal op `0`).

***

### Oefening 2: Een VLAN maken op SW1 en zien dat SW2 meebeweegt

Nu gaan we testen of de hoofdmeester zijn klassenlijst echt automatisch doorgeeft aan SW2.

**Stap 1: Maak op SW1 een nieuw VLAN aan (VLAN 10)**

```cisco change
SW1# configure terminal
SW1(config)# vlan 10
SW1(config-vlan)# name DOCENTEN
SW1(config-vlan)# end
```

**Stap 2: Kijk op SW2 zonder daar iets te veranderen**

```cisco safe
SW2# show vlan brief
SW2# show vtp status
```

Als het goed is, zie je bij `show vlan brief` op SW2 ineens **VLAN 10 (DOCENTEN)** staan, terwijl je dat nooit op SW2 hebt ingetikt! Kijk nu ook naar `show vtp status` op SW2. Je ziet iets zoals dit:

```text output
VTP Version capable             : 1 to 3
VTP version running             : 1
VTP Domain Name                 : LAB
VTP Operating Mode              : Client
VTP Pruning Mode                : Disabled
VTP V2 Mode                     : Disabled
VTP Traps Generation            : Disabled
Configuration Revision          : 1
Number of existing VLANs        : 6
```

Zie je dat `Configuration Revision` is gestegen? Elke keer dat je op SW1 een VLAN toevoegt, hernoemt of verwijdert, gaat dat getal omhoog op zowel SW1 als SW2.

**Stap 3 (extra check): Probeer op SW2 een VLAN aan te maken**

```cisco change
SW2# configure terminal
SW2(config)# vlan 20
```

Je krijgt direct een melding dat dit niet mag (`VTP VLAN configuration not allowed when device is in CLIENT mode`). Dat is geen fout: SW2 beschermt zichzelf omdat hij een Client is.

***

### Oefening 3: Een oude switch veilig op revisienummer 0 zetten

Stel je voor dat je een gebruikte switch (**SW9**) uit de voorraadkast pakt. In zijn oude netwerk zat hij ook in domein `LAB`, maar hij heeft daar revisienummer `12` opgebouwd met heel andere VLAN's. Als je hem nu direct met een trunk aansluit op SW1 (revisienummer `1`), dan wint nummer `12`. SW1 gooit dan jouw VLAN 10 weg!

Daarom zet je het revisienummer van een oude switch **altijd eerst op 0** voordat je de netwerkkabel inprikt.

**Methode A: Snel resetten via `vtp mode transparent` (of een tijdelijk domein)**

```cisco change
SW9> enable
SW9# configure terminal
SW9(config)# vtp mode transparent
SW9(config)# vtp domain TIJDELIJK
SW9(config)# end
```

Zodra een switch naar `transparent` gaat of van domeinnaam wisselt, springt het revisienummer terug naar `0`. Daarna kun je hem veilig instellen voor het echte domein (bijvoorbeeld `vtp domain LAB` en `vtp mode client`).

**Methode B: De hele VLAN-database wissen (grondige schoonmaak in het lab)**

```cisco change
SW9# configure terminal
SW9(config)# vtp mode transparent
SW9(config)# end
SW9# delete flash:vlan.dat
SW9# reload
```

> [!LET OP] Controleer na het resetten **altijd** met `show vtp status` of er echt `Configuration Revision : 0` staat, voordat je de switch op het netwerk aansluit.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst even uit je hoofd te beantwoorden.

1. Op welke modus kun je een switch zetten als je wilt dat hij **geen** VLAN's van andere switches overneemt, maar VTP-berichten wel doorgeeft?
2. SW1 heeft revisienummer `4` met VLAN 10, 20 en 30. SW9 komt nieuw in hetzelfde domein `LAB` met revisienummer `9` en alleen VLAN 1. Wat gebeurt er met VLAN 10, 20 en 30 op SW1?
3. Je hebt op SW1 het domein `School` ingesteld en op SW2 het domein `school`. Waarom krijgt SW2 de nieuwe VLAN's niet binnen?
4. Mag je op een switch in **Client**-modus zelf met `vlan 30` een nieuw VLAN aanmaken?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **Transparent** (`vtp mode transparent`). Hij beheert zijn eigen VLAN's lokaal en fungeert als doorgeefluik. |
| **Vraag 2** | Ze worden **verwijderd**! Omdat revisienummer `9` hoger is dan `4`, neemt SW1 de lijst van SW9 over. |
| **Vraag 3** | VTP-domeinnamen zijn **hoofdlettergevoelig**. `School` en `school` zijn twee verschillende domeinen. |
| **Vraag 4** | **Nee.** Een Client mag alleen luisteren naar een Server en weigert lokale VLAN-wijzigingen. |

## Wat doe je als het niet werkt?

Komen de VLAN's niet door op SW2? Loop dan deze top 3 beginnersfouten langs:

1. **Er staat geen trunk tussen de switches.** VTP-berichten reizen alleen over trunk-poorten, nooit over access-poorten. Controleer op beide switches met `show interfaces trunk` of de kabel echt als trunk actief is.
2. **Spelfout of verkeerde hoofdletter in het VTP-domein.** Controleer met `show vtp status` op beide switches of `VTP Domain Name` letter voor letter gelijk is (en of een eventueel wachtwoord met `show vtp password` ook klopt).
3. **Vergeten het revisienummer te checken.** Zie je ineens dat jouw VLAN's verdwenen zijn of niet gelijk lopen? Vergelijk `Configuration Revision` op alle switches met `show vtp status`. Een oude switch met een hoger nummer kan jouw hele lijst hebben overschreven.

> [!TIP] Zie je bij `show vtp status` dat een switch nog op `Transparent` staat? Dan neemt hij bewust geen VLAN's over. Zet hem op `vtp mode client` als hij moet meedoen.

## Aftekenlijst (klaar voor Onderwerp 6?)

Kun je alle vakjes hieronder met een gerust hart afvinken? Dan snap je VTP en ben je helemaal klaar voor het volgende onderwerp!

- [ ] Ik kan in mijn eigen woorden uitleggen wat VTP doet en waarom een trunk verplicht is.
- [ ] Ik ken het verschil tussen **Server**, **Client**, **Transparent** en **Off**.
- [ ] Ik heb in Packet Tracer een VLAN aangemaakt op SW1 en met `show vlan brief` gezien dat het vanzelf op SW2 verscheen.
- [ ] Ik kan met `show vtp status` het domein, de modus en het revisienummer aflezen.
- [ ] Ik weet waarom een hoog revisienummer gevaarlijk is en hoe ik een oude switch eerst terugzet naar revisienummer `0`.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang en VTP v3 bekijken: [VTP (uitgebreid)](studievertraging-vtp)
- Door naar het volgende oefenonderwerp: [Onderwerp 6: LLDP](studievertraging-oefenen-lldp)
