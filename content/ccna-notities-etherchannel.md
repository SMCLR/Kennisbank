---
id: ccna-notitie-etherchannel
title: EtherChannel - meerdere links bundelen met PAgP, LACP of static
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe EtherChannel meerdere fysieke interfaces bundelt tot één logische interface, hoe load-balancing werkt en hoe je Layer 2 en Layer 3 EtherChannels met PAgP, LACP of static configureert.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gevorderd
tech: [EtherChannel, PAgP, LACP, port-channel, load-balancing]
tags: [ccna, cursusnotities, etherchannel, port channel, lacp, pagp, lag, load balancing, channel-group, layer 3 etherchannel]
wp: [B1-K2-W1]
related: [ccna-notitie-spanning-tree-protocol-part1, ccna-notitie-rapid-spanning-tree-protocol, ccna-notitie-vlan-part2, ccna-notitie-lan-architectures]
rights: Privileged EXEC (enable) en global configuration
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Met EtherChannel groepeer je meerdere fysieke interfaces tot één logische interface. Zo krijg je meer bandbreedte en redundantie, zonder dat Spanning Tree de extra links blokkeert.

## Wat is EtherChannel?

EtherChannel laat je meerdere fysieke interfaces groeperen tot een groep die als **één logische interface** werkt, zodat ze zich gedragen alsof ze één interface zijn.

- Een **Layer 2 EtherChannel** is een groep switchpoorten die als één interface werken.
- Een **Layer 3 EtherChannel** is een groep routed ports die als één interface werken waaraan je een IP-adres toewijst.

### Oversubscription

Als de bandbreedte van de interfaces naar end hosts groter is dan de bandbreedte van de verbinding naar de distribution switch(es), heet dat **oversubscription**. Enige oversubscription is acceptabel, maar te veel veroorzaakt congestie.

### Waarom STP een probleem is

Als je twee switches met meerdere links verbindt, worden ALLE links behalve één door Spanning Tree Protocol UITGESCHAKELD (groene en oranje lichtjes op ASW1 in het voorbeeld).

Waarom?

- Als alle interfaces van ASW1 zouden forwarden, zouden er Layer 2 loops ontstaan tussen ASW1 en DSW1, wat leidt tot een broadcast storm (slecht!).
- De andere links blijven ongebruikt tenzij de actieve link uitvalt. Dan gaat een van de inactieve links forwarden.

### De oplossing

- Een EtherChannel wordt in netwerkdiagrammen getekend als een cirkel rond de meerdere verbindingen.
- EtherChannel groepeert meerdere kanalen zodat ze als één interface werken.
- STP behandelt deze groep als **één interface**, zodat alle interfaces actief zijn (alles groen).
- Verkeer via de EtherChannel wordt **load-balanced** over de fysieke interfaces in de groep.
- Een algoritme bepaalt welk verkeer welke fysieke interface gebruikt (details volgen hieronder).

Andere namen voor een EtherChannel:

- Port Channel
- LAG (Link Aggregation Group)

## Hoe verdeelt een EtherChannel de belasting?

- EtherChannel verdeelt de belasting op basis van **"flows"**.
- Een "flow" is een communicatie tussen twee nodes in het netwerk.
- Frames in dezelfde "flow" worden via dezelfde fysieke interface doorgestuurd.
- Zouden frames in dezelfde "flow" via verschillende fysieke interfaces worden verstuurd, dan kunnen sommige frames in de verkeerde volgorde op de bestemming aankomen, wat problemen kan veroorzaken.
- Je kunt de **inputs** voor de interfaceselectie (voor "flows") wijzigen. Mogelijke inputs:
  - source MAC-adres
  - destination MAC-adres
  - source en destination MAC-adres
  - source IP-adres
  - destination IP-adres
  - source en destination IP-adres

De load-balancing methode bekijk je zo:

```cisco
SW1# show etherchannel load-balance
```

De load-balancing methode wijzig je zo:

```cisco
SW1(config)# port-channel load-balance src-dst-mac
```

## Layer 2 en Layer 3 EtherChannels configureren

Er zijn **drie methoden** om EtherChannel op Cisco-switches te configureren.

| Methode | Eigenschappen | Modi |
|---------|---------------|------|
| **PAgP** (Port Aggregation Protocol) | Cisco-eigen protocol. Onderhandelt dynamisch het maken en onderhouden van de EtherChannel (zoals DTP dat voor trunks doet) | auto, desirable |
| **LACP** (Link Aggregation Control Protocol) | Industriestandaard (IEEE 802.3ad). Onderhandelt dynamisch het maken en onderhouden van de EtherChannel | active, passive |
| **Static EtherChannel** | Er wordt geen protocol gebruikt om te bepalen of een EtherChannel moet worden gevormd. Interfaces worden statisch geconfigureerd | on |

Maximaal 8 interfaces kunnen in één EtherChannel worden gebundeld. LACP staat tot 16 toe, maar slechts 8 zijn ACTIEF; de andere 8 staan in standby en wachten tot een actieve interface uitvalt.

### PAgP-configuratie

> [!INFO] "auto" en "desirable" zijn de ENIGE beschikbare modi voor PAgP.

| Zijde A | Zijde B | Resultaat |
|---------|---------|-----------|
| desirable | desirable | EtherChannel |
| desirable | auto | EtherChannel |
| auto | auto | Geen EtherChannel |

```cisco
AWS1(config)# interface range g0/0 - 3
AWS1(config-if-range)# channel-group 1 mode desirable
Creating a port-channel interface Port-channel1
```

De EtherChannel verschijnt als interface "Port-channel1".

> [!TIP] Het "channel-group"-nummer moet overeenkomen voor de lidinterfaces op dezelfde switch. Het hoeft NIET overeen te komen met het "channel-group"-nummer op de andere switch. Channel-group 1 op AWS1 kan dus een EtherChannel vormen met channel-group 2 op DSW1.

### LACP-configuratie

> [!INFO] "active" en "passive" zijn de ENIGE beschikbare modi voor LACP.

| Zijde A | Zijde B | Resultaat |
|---------|---------|-----------|
| active | active | EtherChannel |
| active | passive | EtherChannel |
| passive | passive | Geen EtherChannel |

```cisco
AWS1(config)# interface range g0/0 - 3
AWS1(config-if-range)# channel-group 1 mode active
```

Ook hier moet het channel-group-nummer overeenkomen voor lidinterfaces op dezelfde switch, maar niet met het nummer op de andere switch.

### Static EtherChannel-configuratie

> [!INFO] "on" is de ENIGE beschikbare modus voor een static EtherChannel.

```cisco
AWS1(config-if-range)# channel-group 1 mode on
```

On-modus werkt alleen met on-modus:

- on + desirable = werkt NIET
- on + active = werkt NIET

### De onderhandelingsprotocol handmatig kiezen

Je kunt het protocol met `channel-protocol` handmatig instellen. Er zijn twee opties:

- LACP
- PAgP

```cisco
SW1(config-if-range)# channel-protocol lacp
SW1(config-if-range)# channel-group 1 mode desirable
```

Het bovenstaande geeft een protocolmismatch-fout, omdat LACP "desirable" niet ondersteunt (alleen PAgP).

```cisco
SW1(config-if-range)# channel-protocol lacp
SW1(config-if-range)# channel-group 1 mode active
```

`channel-group 1 mode active` werkt wel, omdat LACP "active" ondersteunt.

### Na het configureren van de EtherChannel-modus

Je kunt de port-channel-interface configureren, bijvoorbeeld als trunk:

```cisco
AWS1(config)# interface port-channel 1
AWS1(config-if)# switchport trunk encapsulation dot1q
AWS1(config-if)# switchport mode trunk
```

`show running-config` toont "interface Port-channel1" in de configuratie.

> [!TIP] De fysieke interfaces (g0/0 - g0/3) zijn automatisch geconfigureerd door de Port-channel1-configuratie.

## Belangrijke opmerkingen over EtherChannel-configuratie

- Lidinterfaces moeten overeenkomende configuraties hebben:
  - dezelfde duplex (full/half)
  - dezelfde speed
  - dezelfde switchport mode (access/trunk)
  - dezelfde toegestane VLANs en hetzelfde native VLAN (bij trunk-interfaces)
- Als de configuratie van een interface NIET overeenkomt met die van de andere, wordt de interface UITGESLOTEN van de EtherChannel.

## De status van een EtherChannel controleren

```cisco
SW1# show etherchannel summary
```

Let op de informatie onderaan de uitvoer:

```text
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)         LACP      Gi0/0(P)    Gi0/1(P)    Gi0/2(P)    Gi0/3(P)
```

- "SU" betekent S = Layer 2 en U = in use.
- Protocol = het protocol dat de EtherChannel gebruikt (hier LACP).
- "Ports" = de lijst met interfaces in de EtherChannel (P = bundled in port-channel).

### Andere flags

| Flag | Betekenis |
|------|-----------|
| D | Down |
| s | Suspended |
| R | Layer 3 |
| U | In use |
| P | Bundled in port-channel |

Als je één van de lidinterfaces wijzigt met `switchport mode access`, wijkt die af van de andere leden en verschijnt hij als "s" (suspended).

Een ander nuttig commando:

```cisco
SW1# show etherchannel port-channel
```

`show spanning-tree` toont de enkele EtherChannel-poortinterface.

## Layer 3 EtherChannels

Een Layer 3 EtherChannel configureer je vanuit een schone configuratie.

```cisco
SW1(config)# interface range g0/0 - 3
SW1(config-if-range)# no switchport
SW1(config-if-range)# channel-group 1 mode active
SW1(config-if-range)# interface port-channel 1
SW1(config-if)# ip address 192.168.1.2 255.255.255.252
```

In `show running-config` zie je dat er GEEN switchport en GEEN IP-interface op de lidpoorten staat.

Waar configureer je het IP-adres? Direct op de port-channel interface.

In de uitvoer van `show etherchannel summary` toont "RU" dat de EtherChannel Layer 3 is (R) en in use (U).

## Commando's uit dit hoofdstuk

```cisco
SW(config)# port-channel load-balance mode
```

Configureert de EtherChannel load-balancing methode op een switch.

```cisco
SW# show etherchannel load-balance
```

Toont informatie over de load-balancing instellingen.

```cisco
SW(config-if)# channel-group number mode {desirable | auto | active | passive | on}
```

Configureert een interface als ONDERDEEL van een EtherChannel.

```cisco
SW# show etherchannel summary
```

Toont een samenvatting van de EtherChannels op een switch.

```cisco
SW# show etherchannel port-channel
```

Toont informatie over de virtuele port-channel interfaces op een switch.

## Onthoud

- EtherChannel (port channel, LAG) bundelt meerdere fysieke interfaces tot één logische interface; STP ziet de groep als één interface, dus geen geblokkeerde links.
- Load-balancing gebeurt per flow, zodat frames van één flow niet in de verkeerde volgorde aankomen. De inputs zijn MAC- of IP-adressen (source, destination of beide).
- Drie methoden: PAgP (Cisco, auto/desirable), LACP (IEEE 802.3ad, active/passive) en static (on).
- Maximaal 8 actieve interfaces; LACP staat tot 16 toe met 8 in standby.
- Het channel-group-nummer hoeft alleen lokaal overeen te komen.
- Lidinterfaces moeten dezelfde duplex, speed, switchport mode en (bij trunks) VLAN-instellingen hebben, anders worden ze uitgesloten.
- Controleer met `show etherchannel summary` (SU = Layer 2 in use, RU = Layer 3 in use) en `show etherchannel port-channel`.
- Bij een Layer 3 EtherChannel configureer je het IP-adres op de port-channel interface.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 23: EtherChannel, uitleg](https://www.youtube.com/watch?v=xuo69Joy_Nc)
- [Dag 23: lab, EtherChannel configureren](https://www.youtube.com/watch?v=8gKF2fMMjA8)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
