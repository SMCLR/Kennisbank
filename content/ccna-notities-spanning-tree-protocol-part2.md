---
id: ccna-notitie-spanning-tree-protocol-part2
title: Spanning Tree Protocol (STP) deel 2 - poortstatussen, timers, PortFast en configuratie
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert de STP-poortstatussen (blocking, listening, learning, forwarding), de timers, de BPDU-indeling, PortFast en BPDU Guard, en hoe je root bridges en poortinstellingen configureert.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [STP, PortFast, BPDU Guard, PVST+, root bridge]
tags: [ccna, cursusnotities, stp, spanning tree, portfast, bpdu guard, pvst+, root primary, forward delay, max age]
wp: [B1-K2-W1]
related: [ccna-notitie-spanning-tree-protocol-part1, ccna-notitie-rapid-spanning-tree-protocol, ccna-notitie-portfast, ccna-notitie-bpduguard-bpdu-filter]
rights: Privileged EXEC (enable) en global configuration
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Dit deel gaat verder met STP. Je leert hoe een poort van blocking naar forwarding gaat, welke timers daarbij een rol spelen, wat PortFast en BPDU Guard doen en hoe je STP op een Cisco-switch configureert.

## STP-statussen

- Root- en designated ports blijven **stabiel** in de forwarding state.
- Non-designated ports blijven **stabiel** in de blocking state.
- Listening en learning zijn **transitional** (tijdelijke) statussen. Een interface doorloopt ze als hij wordt geactiveerd, of als een blocking poort door een topologiewijziging naar forwarding moet.

### 1) Blocking (stabiel)

- Non-designated ports staan in blocking state.
- Interfaces in blocking state zijn feitelijk uitgeschakeld om loops te voorkomen.
- Ze sturen of ontvangen GEEN gewoon netwerkverkeer.
- Ze sturen geen STP-BPDU's door.
- Ze leren GEEN MAC-adressen.

### 2) Listening (transitional)

- Na de blocking state gaan interfaces met de rol designated of root naar de listening state.
- ALLEEN designated of root ports komen in de listening state (non-designated ports blokkeren ALTIJD).
- De listening state duurt standaard 15 seconden, bepaald door de **forward delay timer**.
- Ze sturen of ontvangen geen gewoon netwerkverkeer.
- Ze sturen/ontvangen ALLEEN STP-BPDU's.
- Ze leren geen MAC-adressen van gewoon verkeer.

### 3) Learning (transitional)

- Na de listening state komt een designated of root port in de learning state.
- De learning state duurt standaard 15 seconden, bepaald door dezelfde forward delay timer als bij listening.
- Ze sturen of ontvangen geen gewoon netwerkverkeer.
- Ze sturen/ontvangen alleen STP-BPDU's.
- Ze **leren** wel MAC-adressen van gewoon verkeer dat op de interface binnenkomt.

### 4) Forwarding (stabiel)

- Root en designated ports staan in forwarding state.
- Een poort in forwarding werkt normaal.
- Hij stuurt/ontvangt gewoon netwerkverkeer.
- Hij stuurt/ontvangt STP-BPDU's.
- Hij **leert** MAC-adressen.

### Samenvatting

| Status | Type | Duur | Gewoon verkeer | BPDU's | MAC-adressen leren |
|--------|------|------|----------------|--------|--------------------|
| Blocking | Stabiel | | Nee | Alleen ontvangen | Nee |
| Listening | Transitional | 15 s | Nee | Ja | Nee |
| Learning | Transitional | 15 s | Nee | Ja | Ja |
| Forwarding | Stabiel | | Ja | Ja | Ja |

## STP-timers

| Timer | Standaardwaarde | Betekenis |
|-------|-----------------|-----------|
| Hello | 2 seconden | Interval tussen BPDU's |
| Forward delay | 15 seconden | Duur van listening en van learning |
| Max age | 20 seconden (10 hello's) | Hoe lang een switch zonder nieuwe BPDU wacht voordat hij de opgeslagen BPDU-informatie als verlopen beschouwt |

> [!INFO] Switches sturen BPDU's NIET uit hun root ports en non-designated ports door, ALLEEN uit hun designated ports.

### Max age timer

- Als er een nieuwe BPDU binnenkomt voordat de max age timer op 0 staat, wordt de timer teruggezet naar 20 seconden en verandert er niets.
- Komt er geen BPDU, dan telt de max age timer af naar 0 en evalueert de switch zijn STP-keuzes opnieuw, inclusief root bridge, local root, designated en non-designated ports.
- Wordt een non-designated poort gekozen als designated of root port, dan gaat hij van blocking naar listening (15 seconden), learning (15 seconden) en uiteindelijk forwarding.
- Het kan dus **50 seconden** duren voordat een blocking interface naar forwarding gaat (max age timer 20 + listening 15 + learning 15).
- Deze timers en transitional statussen zorgen ervoor dat er niet per ongeluk loops ontstaan doordat een interface te vroeg naar forwarding gaat.

> [!TIP] Een forwarding interface kan DIRECT naar blocking (er is geen risico op een loop). Een blocking interface kan NIET direct naar forwarding; hij MOET eerst door listening en learning.

## STP BPDU (Bridge Protocol Data Unit)

De Ethernet-header van een BPDU gebruikt een speciaal multicast bestemmingsadres:

| Protocol | Bestemmings-MAC |
|----------|-----------------|
| PVST+ (Cisco) | 01:00:0c:cc:cc:cd |
| Gewone STP (niet Cisco's PVST+) | 01:80:c2:00:00:00 |

- PVST = alleen ISL trunk encapsulation.
- PVST+ = ondersteunt 802.1Q.

> [!INFO] De STP-timers op de root bridge bepalen ALLE STP-timers voor het hele netwerk.

## STP-optionele functies (STP toolkit)

### PortFast

- Kan worden ingeschakeld op interfaces die met **end hosts** zijn verbonden.
- PortFast laat een poort direct naar de forwarding state gaan en slaat listening en learning over.
- Als je het gebruikt, MOET het alleen zijn ingeschakeld op poorten naar end hosts.
- Staat het aan op een poort naar een andere switch, dan kan dat een Layer 2 loop veroorzaken.

```cisco
SW1(config)# interface g0/1
SW1(config-if)# spanning-tree portfast
```

Je kunt PortFast ook globaal inschakelen:

```cisco
SW1(config)# spanning-tree portfast default
```

Dit schakelt PortFast in op ALLE access ports (niet op trunk ports).

### BPDU Guard

- Als een interface met BPDU Guard een BPDU van een andere switch ontvangt, wordt de interface UITGESCHAKELD (shut down) om te voorkomen dat er loops ontstaan.

```cisco
SW1(config)# interface g0/1
SW1(config-if)# spanning-tree bpduguard enable
```

Je kunt BPDU Guard ook globaal inschakelen:

```cisco
SW1(config)# spanning-tree portfast bpduguard default
```

Dit schakelt BPDU Guard in op alle interfaces waarop PortFast is ingeschakeld.

### Root Guard en Loop Guard

Dit zijn twee andere optionele functies uit de STP-toolkit. Je hoeft deze optionele STP-functies (en andere zoals UplinkFast en BackboneFast) waarschijnlijk niet te kennen voor de CCNA-certificering.

> [!LET OP] Zorg dat je PortFast en BPDU Guard wel kent.

## STP-configuratie

### STP-modus instellen

```cisco
SW1(config)# spanning-tree mode {pvst | rapid-pvst | mst}
```

In de cursus draaien moderne Cisco-switches standaard **rapid-pvst**.

### De primaire root bridge configureren

```cisco
SW3(config)# spanning-tree vlan 1 root primary
```

Controleer met `show spanning-tree` (of `do show spanning-tree` in de configuratiemodus). In het voorbeeld is SW3 de "root" geworden.

- Het commando `spanning-tree vlan <vlan-nummer> root primary` zet de STP-priority op **24576**. Heeft een andere switch al een lagere priority dan 24576, dan zet het de priority van deze switch op **4096 lager** dan die van de andere switch (zie deel 1).

### De secundaire root bridge (back-up root bridge)

```cisco
SW2(config)# spanning-tree vlan 1 root secondary
```

- Het commando `spanning-tree vlan <vlan-nummer> root secondary` zet de STP-priority op **28672** (precies 4096 hoger dan 24576).

### Topologie per VLAN (PVST+)

In de VLAN 1-topologie met PVST+ was SW1 eerst de primaire root bridge. Daarna is SW3 als primair en SW2 als secundair geconfigureerd.

De topologie voor VLAN 2 is echter niet hetzelfde. Die blijft de oude topologie. Waarom? Omdat we de wijzigingen alleen voor de topologie van VLAN 1 hebben gedaan (zie de gebruikte commando's).

### STP-poortinstellingen configureren

```cisco
SW1(config-if)# spanning-tree cost <waarde>
SW1(config-if)# spanning-tree port-priority <waarde>
```

- "cost" = root cost
- "port-priority" = port priority

## Onthoud

- Stabiele statussen: blocking en forwarding. Transitional: listening (15 s) en learning (15 s).
- Een blocking poort kan niet direct naar forwarding; een forwarding poort kan wel direct naar blocking.
- Max age 20 s + listening 15 s + learning 15 s = 50 seconden voor blocking naar forwarding.
- Alleen designated ports sturen BPDU's door. De timers van de root bridge gelden voor het hele netwerk.
- PortFast slaat listening en learning over en hoort alleen op poorten naar end hosts.
- BPDU Guard zet een interface uit zodra er een BPDU binnenkomt.
- `root primary` zet de priority op 24576 (of 4096 lager dan de huidige root), `root secondary` op 28672.
- Met PVST+ stel je root bridge-instellingen per VLAN in.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 21: Spanning Tree Protocol (deel 2), uitleg](https://www.youtube.com/watch?v=nWpldCc8msY)
- [Dag 21: lab, STP configureren (PVST+)](https://www.youtube.com/watch?v=5rpaeJNig2o)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
