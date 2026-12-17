---
id: studievertraging-devices-aanmaken
title: Devices aanmaken in Packet Tracer: van lege werkplaats tot werkend labnetwerk
category: studievertraging-uur
subcategory: Lab
description: Hoe je in Packet Tracer apparaten plaatst, de juiste kabels kiest, poorten herkent, eindapparaten adresseert, de switch via console of CLI bereikt en waarom een link oranje is voordat hij groen wordt.
kind: procedure
platform: Cisco Packet Tracer (Logical en Physical werkveld), met Cisco IOS-apparaten; mogelijkheden per PT-versie verschillen
version: Packet Tracer 8.x; controleer de modellen en menu's in jouw versie
difficulty: beginner
tech: [Packet Tracer, Cisco IOS, Catalyst 2960, ISR, PC, Console]
tags: [packet tracer, devices, apparaten plaatsen, kabels, straight-through, cross-over, console, rs232, poortnamen, linklampje, stp oranje, fast forward time, ip configuration, command prompt, desktop, terminal, simulation mode, labtopologie, studievertraging]
wp: [B1-K1-W3, B1-K2-W1]
related: [studievertraging-basisconfiguratie-switch, studievertraging-vlan, studievertraging-access-trunking, studievertraging-neighbour-discovery, pt-storing-vlan-trunk-en-intervlan]
rights: Packet Tracer is een simulator; er zijn geen echte gevolgen buiten het lab
status: practice
errorcodes: []
source: Cisco Packet Tracer documentatie en gebruikershandleiding | https://www.netacad.com/ | unverified | niet live gecontroleerd (2026-12); menu's, modellen en kabelnamen per versie controleren
---

## Doel

Voordat je een VLAN of ACL kunt testen, moet de topologie kloppen. Een labfout begint bijna altijd bij de bekabeling: de verkeerde poort, een kruiskabel waar een rechte hoort, of een router waarvan de interface nog niet aan staat. Die fouten lijken daarna op configuratiefouten. Dit artikel laat zien hoe je een lab in een vaste volgorde opbouwt, zodat je dat soort fouten vermijdt.

## Kernbegrippen

- **Logical werkveld**: het standaardoverzicht waarin je apparaten en kabels plaatst.
- **Physical werkveld**: een gebouw- en rackweergave. Hier voeg je modules toe.
- **Realtime / Simulation**: in Realtime loopt het verkeer door; in Simulation zie je pakketten stap voor stap, inclusief CDP, DTP, ARP en ICMP. Simulation is de beste manier om te begrijpen wat er gebeurt.
- **Apparaatkeuze**: linksonder. Network Devices bevat switches en routers. End Devices bevat PC's, laptops en servers.
- **Apparaattabbladen**:
  - **Physical**: modules toevoegen. Het apparaat moet daarvoor uit.
  - **Config**: GUI-configuratie. Onderaan zie je de equivalente IOS-opdrachten, wat erg leerzaam is.
  - **CLI**: de IOS-console van een switch of router.
  - **Desktop** (alleen eindapparaten): IP Configuration, Command Prompt, Terminal en Web Browser.
- **Display name en hostname**: het label onder het icoon is de display name. De hostname stel je in IOS in. Maak ze gelijk, dan is verwarring in de CDP-uitvoer uitgesloten.

## Kabels

| Kabel | Gebruik | Let op |
|---|---|---|
| Copper Straight-Through | Ongelijk: PC–switch, switch–router, server–switch | Standaard voor eindapparaten |
| Copper Cross-Over | Gelijk: switch–switch, router–router, PC–PC | Gebruik deze tussen twee switches |
| Console | PC RS-232 naar de Console-poort van een switch of router | Voor de eerste configuratie |
| Serial DCE/DTE | WAN-link tussen twee routers | De DCE-kant heeft `clock rate` nodig |
| Fiber | Glasvezelpoorten | Alleen op apparaten met die poorten |
| Automatisch (bliksemschicht) | PT kiest zelf | Vermijd dit tijdens het leren; je weet dan niet wat je krijgt |

[!LET OP] Dat straight-through tussen twee switches in PT vaak niet werkt, is een veelvoorkomende verwarring. Echte moderne apparaten herkennen de kabel zelf (Auto-MDIX). Gebruik in PT voor switch–switch de cross-over, zodat je niets hoeft te raden.

[!VERIFIEER] Of PT Auto-MDIX op alle modellen simuleert, verschilt per versie.

## Poortnamen

| Apparaat | Poorten |
|---|---|
| 2960-24TT | Fa0/1 t/m Fa0/24, Gi0/1 en Gi0/2 |
| 2911 | G0/0, G0/1, G0/2 |
| 1941 | G0/0, G0/1 |
| PC (PT) | FastEthernet0, RS 232 |

Poortnamen zie je in het linkermenu van de CLI en op het label in het werkveld (zet Port Labels aan in de opties).

## Linklampjes

| Kleur | Betekenis | Wat je doet |
|---|---|---|
| Groen | Up en forwarding | Niets; goed |
| Oranje | Up, maar STP is nog bezig (listening/learning, ca. 30 s) | Wachten, of Fast Forward Time gebruiken |
| Rood | Down | Kabel controleren; bij een router `no shutdown` |

Switchpoorten staan standaard aan. Routerinterfaces staan standaard uit.

## Stap-voor-stap: een labtopologie opbouwen

Dit is de volgorde die je altijd gebruikt. Sla geen stap over.

1. **Plannen.** Maak op papier het adresplan en de poorttabel. Zonder plan bouw je fouten in.
2. **Plaatsen.** Zet de apparaten op het werkveld en geef elk een display name.
3. **Bekabelen.** Kies de kabel bewust, niet de bliksemschicht. Controleer per verbinding de poorten tegen je plan.
4. **Lampjes controleren.** Een rode router-link is correct totdat je `no shutdown` geeft. Oranje is normaal tijdens STP.
5. **Labels toevoegen.** Gebruik het Note-gereedschap om het adresplan als tekst op het werkveld te zetten.
6. **Eindapparaten adresseren.** Via Desktop, IP Configuration.
7. **Basisconfiguratie.** Op elke switch en router (zie [studievertraging-basisconfiguratie-switch](studievertraging-basisconfiguratie-switch)).
8. **Functionaliteit.** VLAN's, trunks, routing en ACL's, in die volgorde.
9. **Opslaan.** `copy running-config startup-config` op elk apparaat, en daarna File > Save.
10. **Testen.** In Simulation Mode het pad van een ping volgen.

## Configuratie

### PC-IP-adres

PC1 > Desktop > IP Configuration > Static:

```text output
IPv4 Address:     192.168.10.10
Subnet Mask:      255.255.255.0
Default Gateway:  192.168.10.1
DNS Server:       (leeg)
```

Controleer in PC1 > Desktop > Command Prompt:

```cisco safe
C:\> ipconfig
C:\> ping 192.168.10.1
C:\> tracert 192.168.20.10
C:\> arp -a
```

Voorbeeld van `ping` (`output`):

```text output
Reply from 192.168.10.1: bytes=32 time<1ms TTL=255
```

### Console-toegang

1. Verbind een consolekabel van PC1 (RS 232) naar S1 (Console).
2. Open PC1 > Desktop > Terminal. Laat de instellingen op de standaard: 9600 baud, 8 data bits, geen pariteit, 1 stopbit, geen flow control.
3. Druk op Enter. Je ziet `Switch>`.

Bij de eerste start vraagt de switch: `Would you like to enter the initial configuration dialog? [yes/no]:`. Antwoord `no`.

### Routerinterface aanzetten

```cisco change
R1(config)# interface gigabitethernet0/0
R1(config-if)# no shutdown
```

Verwachte melding:

```text output
%LINK-5-CHANGED: Interface GigabitEthernet0/0, changed state to up
```

### Module toevoegen

Voor een serial-interface op een 1941 heb je een HWIC-module nodig:

1. Ga naar het Physical-tabblad.
2. Zet het apparaat uit met de aan/uit-knop.
3. Sleep de module naar een lege sleuf.
4. Zet het apparaat weer aan.

### Configuratie bewaren

- In IOS: `copy running-config startup-config`.
- In PT: File > Save (`.pkt`).

[!LET OP] Een `.pkt` bewaart de configuratie van de apparaten niet automatisch als startup-config. Sla altijd beide op, anders verlies je werk na een herstart.

## Verificatie

Op elke switch:

```cisco safe
S1# show interfaces status
S1# show cdp neighbors
```

Voorbeeld van `show interfaces status` (`output`):

```text output
Port      Name               Status       Vlan       Duplex  Speed Type
Fa0/1     Trunk naar S2      connected    trunk      a-full  a-100 10/100BaseTX
Fa0/6     PC1 - Studenten    connected    10         a-full  a-100 10/100BaseTX
```

Controleer of de buren in `show cdp neighbors` overeenkomen met je tekening. Zie [studievertraging-neighbour-discovery](studievertraging-neighbour-discovery).

## Stap-voor-stap lab: complete topologie

**Doel:** R1 (2911), S1 en S2 (2960-24TT), PC1, PC2, PC3 en Server0 met de volgende bekabeling:

- S1 Fa0/1 naar S2 Fa0/1: cross-over.
- S1 Gi0/1 naar R1 G0/0: straight-through.
- PC1 naar S1 Fa0/6, PC2 naar S2 Fa0/6, PC3 naar S2 Fa0/11, Server0 naar S2 Fa0/18: straight-through.
- Een consolekabel van PC1 naar S1, voor de eerste configuratie.

Daarna:

1. Bouw alles, controleer de lampjes.
2. Geef de eindapparaten IP-adressen volgens het plan.
3. Configureer de basis op S1, S2 en R1.
4. Ga verder met VTP, trunks, VLAN's en ACL's, in de volgorde van de overzichtsartikelen.
5. Sla alles op.
6. Test in Simulation Mode een ping van PC1 naar PC2: het pad gaat via S1, over de trunk, terug via S2.

## Veelgemaakte fouten en hoe je ze herkent

| Fout | Symptoom |
|---|---|
| Straight-through tussen twee switches | Vaak geen link; oplossing: cross-over |
| Kabel op de verkeerde poort | De configuratie klopt maar werkt niet; controleer met `show cdp neighbors` |
| Routerinterface zonder `no shutdown` | Rode link; `show ip interface brief` toont `administratively down` |
| PC zonder gateway | Ping binnen het eigen subnet werkt, naar een ander subnet niet |
| Verkeerd subnetmasker op de PC | Sommige adressen zijn onbereikbaar |
| Eerste ping faalt | Normaal: de eerste ping wacht op ARP. Stuur de ping opnieuw. |
| Testen terwijl de lampjes oranje zijn | Wacht op STP of gebruik Fast Forward Time |
| Module toevoegen terwijl het apparaat aan staat | Physical-tab laat het niet toe; zet eerst uit |
| Alleen het .pkt opslaan | Na een herstart ontbreekt de startup-config |

## Samenhang met andere onderwerpen

- Dit is het fundament. Zonder de juiste bekabeling werken basisconfiguratie, VLAN's, trunks en ACL's niet.
- De kabelkeuze bepaalt of een trunk fysiek up komt; zie [studievertraging-access-trunking](studievertraging-access-trunking).
- Het adresplan is de basis voor de wildcards in de ACL's.
- Simulation Mode laat VTP-, DTP-, CDP- en ACL-gedrag zien. Gebruik dat om te begrijpen wat er gebeurt, niet alleen om te zien dat het werkt.

## Checklist

- [ ] Ik heb eerst het adresplan en de poorttabel getekend.
- [ ] Ik heb de kabels bewust gekozen: cross-over tussen switches, straight-through voor eindapparaten.
- [ ] Ik heb de poorten gecontroleerd tegen het plan.
- [ ] Ik heb de router-interfaces met `no shutdown` aangezet.
- [ ] Ik heb de PC's een IP-adres, masker en gateway gegeven en gepingd.
- [ ] Ik heb op elk apparaat `copy running-config startup-config` gedaan, en het .pkt opgeslagen.
