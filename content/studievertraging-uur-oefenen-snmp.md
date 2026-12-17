---
id: studievertraging-oefenen-snmp
title: Onderwerp 35 oefenen (SNMP): netwerkapparaten uitlezen en bewaken in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Diensten
description: Leer in simpele taal hoe SNMP werkt met community strings (RO en RW), traps via snmp-server host en waarom SNMPv3 veel veiliger is dan v1 en v2c.
kind: procedure
platform: Cisco IOS op routers/switches en Packet Tracer
version: SNMPv1, SNMPv2c en SNMPv3 op Cisco IOS
difficulty: beginner
tech: [SNMP, Cisco IOS, Packet Tracer, Monitoring]
tags: [snmp, community string, snmp-server, traps, snmpv2c, snmpv3, monitoring, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-snmp-v2c-v3-basis-waarschuwingen, cisco-snmpv3-polling-configureren, cisco-beheerdiensten-acl-snmp-ntp-http, snmp-concept]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een groot gebouw voor met tientallen kamers. Als beheerder wil je weten of de deuren dicht zijn en of het niet te warm wordt, zonder elk uur zelf rond te lopen. Daarom zet je op elke verdieping een **bewaker** neer. Die bewaker **rapporteert op verzoek** als jij hem opbelt met een vraag, én hij **belt jou zelf** als er plotseling een deur openbreekt.

**SNMP (Simple Network Management Protocol)** werkt precies zo. Op elke router of switch draait de **SNMP-agent** (de bewaker). Op de beheer-pc draait het **NMS** (de meldkamer). Het NMS stuurt een **Get-verzoek** om cijfers op te vragen, zoals poortstatus of CPU-gebruik. Valt er een poort uit? Dan stuurt de router zelf een alarmmelding: een **trap**. Bij SNMPv1 en v2c spreken ze een simpel codewoord af: de **community string**.

> [!INFO] SNMP gebruikt **UDP-poort 161** als de beheerder iets opvraagt, en **UDP-poort 162** als de router zelf een trap (alarmmelding) verstuurt.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **NMS (Manager)** | De meldkamer op de beheer-pc die gegevens opvraagt en meldingen ontvangt. |
| **SNMP-agent** | De bewaker op de router of switch die alle statusgegevens bijhoudt. |
| **MIB / OID** | Het notitieblok van de bewaker. Elk gegeven heeft daarin een eigen nummer (OID). |
| **Community string** | Het codewoord bij SNMPv1 en v2c om met de bewaker te mogen praten. |
| **RO (Read-Only)** | Alleen lezen: het NMS mag gegevens opvragen, maar niets aanpassen. |
| **RW (Read-Write)** | Lezen én schrijven: het NMS mag ook instellingen wijzigen (riskant!). |
| **Trap** | Een alarmmelding die de router uit zichzelf naar het NMS stuurt. |
| **SNMPv3** | De moderne versie met gebruikersnamen, controle (authenticatie) en versleuteling. |

> [!TIP] Gebruik nooit de standaardnamen `public` (RO) of `private` (RW). Aanvallers proberen die twee altijd als eerste.

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en plaats twee apparaten:
- **R1**: een router (bijvoorbeeld `2911` of `1941`).
- **PC-NMS**: een pc als meldkamer. Verbind `GigabitEthernet0/0` van **R1** met `FastEthernet0` van **PC-NMS**.

| Apparaat | Interface | IP-adres | Subnetmask |
|---|---|---|---|
| **R1** | `GigabitEthernet0/0` | `192.168.10.1` | `255.255.255.0` |
| **PC-NMS** | `FastEthernet0` | `192.168.10.10` | `255.255.255.0` |

Stel op **PC-NMS** (*Desktop > IP Configuration*) eerst `192.168.10.10`, mask `255.255.255.0` en gateway `192.168.10.1` in.

### Oefening 1: De bewaker aanzetten met Read-Only (`RO`)

We geven R1 zijn IP-adres en zetten SNMP aan met een eigen **Read-Only (`RO`)** codewoord: `LAB-LEZEN-2026`.

**Stap 1: Configureer de interface en SNMPv2c op R1**

```cisco change
R1> enable
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# snmp-server community LAB-LEZEN-2026 RO
R1(config)# snmp-server location Lokaal-204-Kast-A
R1(config)# snmp-server contact beheer@school.local
R1(config)# end
```

**Stap 2: Test de verbinding en lees R1 uit via de MIB Browser**

1. Typ op **PC-NMS** in *Command Prompt*: `ping 192.168.10.1`. Controleer of je antwoord krijgt.
2. Open op **PC-NMS** *Desktop > MIB Browser*, klik op **Advanced** en vul in: *Address* `192.168.10.1`, *Read Community* `LAB-LEZEN-2026`, *SNMP Version* `v2c` (of `v1`).
3. Klik op **OK**, blader links naar `router_std_MIBs` > `iso` > `org` > `dod` > `internet` > `mgmt` > `mib-2` > `system` en kies `.sysName` of `.sysLocation`.
4. Zet *Operations* op **Get** en klik op **Go**. Je ziet `R1` of `Lokaal-204-Kast-A` verschijnen!

**Stap 3: Bekijk de tellers op R1**

```cisco safe
R1# show snmp
```

```text output
Chassis: FTX152400KS
Contact: beheer@school.local
Location: Lokaal-204-Kast-A
4 SNMP packets input
    0 Bad SNMP version errors
    0 Unknown community name
    0 Illegal operation for community name supplied
    4 Get-request PDUs
4 SNMP packets output
    4 Get-response PDUs
    0 Trap PDUs
```

Zie je `Get-request PDUs` en `Get-response PDUs`? Dat zijn de vragen van PC-NMS en de antwoorden van jouw bewaker.

***

### Oefening 2: Traps instellen (`snmp-server host`) en RO vs. RW

Nu vertellen we de bewaker naar welk IP-adres hij zelf alarmmeldingen (traps) moet sturen als een kabel losraakt.

**Stap 1: Stel PC-NMS in als trap-ontvanger op R1**

```cisco change
R1# configure terminal
R1(config)# snmp-server host 192.168.10.10 version 2c LAB-LEZEN-2026
R1(config)# snmp-server enable traps snmp linkdown linkup
R1(config)# end
```

Met `RO` mag het NMS alleen lezen. Met `RW` (`snmp-server community ... RW`) mag het NMS ook instellingen op de router aanpassen via Set-verzoeken.

> [!LET OP] Gebruik in echte netwerken bijna altijd **RO (Read-Only)**. Als een **RW**-string uitlekt, kan een aanvaller op afstand je router aanpassen of poorten uitschakelen.

**Stap 2: Controleer je SNMP-regels op R1**

```cisco safe
R1# show running-config | include snmp-server
```

```text output
snmp-server community LAB-LEZEN-2026 RO
snmp-server location Lokaal-204-Kast-A
snmp-server contact beheer@school.local
snmp-server enable traps snmp linkdown linkup
snmp-server host 192.168.10.10 version 2c LAB-LEZEN-2026
```

***

### Oefening 3: Waarom SNMPv3 veel beter is dan v1 en v2c

Kijk naar de uitvoer hierboven: het codewoord `LAB-LEZEN-2026` staat **gewoon leesbaar** in de configuratie. Nog erger: bij SNMPv1 en v2c gaat de community string ook **onversleuteld** over de kabel. Iedereen die meeluistert (bijvoorbeeld met Wireshark) leest hem zo af.

| Versie | Aanmelden met | Versleuteld op kabel? | Advies |
|---|---|---|---|
| **SNMPv1** | Community string | Nee (leesbare tekst) | Niet meer gebruiken |
| **SNMPv2c** | Community string | Nee (leesbare tekst) | Alleen RO + ACL in apart beheernetwerk |
| **SNMPv3** | Gebruiker + wachtwoord | Ja, bij `authPriv` | Aanbevolen standaard |

SNMPv3 kent drie niveaus: **noAuthNoPriv** (geen controle, geen versleuteling), **authNoPriv** (wel controle van de afzender, maar leesbaar) en **authPriv** (zowel controle via bv. SHA als versleuteling via bv. AES). Op een echte Cisco IOS-router ziet dat er zo uit:

```cisco change
R1(config)# snmp-server group BEHEER-GRP v3 priv
R1(config)# snmp-server user nmsbeheer BEHEER-GRP v3 auth sha SterkAuthWW1 priv aes 128 SterkPrivWW2
```

> [!LET OP] In een labomgeving ondersteunen niet alle routers de volledige SNMPv3-syntax met `auth sha priv aes 128`. Test gerust met `snmp-server group ?` wat jouw versie kent. Voor je toets en de praktijk is het vooral belangrijk dat je weet waarom **SNMPv3 (`authPriv`)** veiliger is.

## Kleine testvragen (check of je het snapt)

1. Wat is het verschil tussen een **Get-verzoek** en een **Trap**?
2. Waarom mag je `public` en `RW` (Read-Write) beter niet gebruiken in een echt netwerk?
3. Waarom zijn SNMPv1 en SNMPv2c onveilig op een netwerk waar anderen kunnen meeluisteren?
4. Welk SNMPv3-niveau biedt zowel authenticatie als versleuteling?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Bij een **Get-verzoek** vraagt het NMS actief iets op (UDP 161). Bij een **Trap** stuurt de router zelf een alarmmelding (UDP 162). |
| **Vraag 2** | `public` is het eerste codewoord dat aanvallers raden. Met `RW` kan iemand je routerconfiguratie op afstand wijzigen. |
| **Vraag 3** | De community string wordt onversleuteld (in leesbare tekst) over het netwerk verstuurd en is makkelijk af te luisteren. |
| **Vraag 4** | **authPriv** (`priv` in Cisco IOS). |

## Wat doe je als het niet werkt?

Krijg je een *Timeout* in de MIB Browser? Loop deze top 3 fouten langs:

1. **Hoofdletter- of typfout in de community string.** `LAB-LEZEN-2026` is iets anders dan `lab-lezen-2026`. Check met `show running-config | include snmp-server`.
2. **Geen IP-verbinding.** Werkt `ping 192.168.10.1` niet? Controleer IP-adres, subnetmask en `show ip interface brief` op R1.
3. **Verkeerde SNMP-versie of geblokkeerde UDP-poort.** Check in *Advanced* of de versie klopt (`v2c`/`v1`) en of geen ACL **UDP 161/162** blokkeert.

### Mini-fout-experiment: expres het verkeerde codewoord invullen

1. Verander in de **MIB Browser** onder *Advanced* de *Read Community* expres in `FOUT-WOORD` en klik op **Go** bij `.sysName` (je krijgt een timeout).
2. Voer op **R1** `show snmp` uit:

```cisco safe
R1# show snmp
```

Je ziet dat de teller `Unknown community name` is opgelopen! Zo herken je in de praktijk meteen foutieve of ongewenste aanvragen. Zet daarna de *Read Community* terug op `LAB-LEZEN-2026` en test opnieuw.

## Aftekenlijst (klaar met Onderwerp 35?)

- [ ] Ik kan met de bewaker-vergelijking uitleggen wat **NMS**, **SNMP-agent**, **Get** en **Trap** doen.
- [ ] Ik ken het verschil tussen **RO** en **RW** en weet waarom `public`/`private` onveilig zijn.
- [ ] Ik heb in Packet Tracer `snmp-server community` en `snmp-server host` ingesteld en via de MIB Browser uitgelezen.
- [ ] Ik heb via `show snmp` in het mini-fout-experiment gezien dat `Unknown community name` oploopt.
- [ ] Ik kan uitleggen waarom **SNMPv3 (`authPriv`)** veiliger is dan v1 en v2c.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Verdieping v2c/v3 en risico's: [Cisco SNMP: v2c en v3 basis en de beveiligingsrisico's](cisco-snmp-v2c-v3-basis-waarschuwingen)
- Uitgebreid SNMPv3 configureren: [SNMPv3 polling configureren](cisco-snmpv3-polling-configureren)
- Meer over het protocol: [SNMP concept](snmp-concept)
