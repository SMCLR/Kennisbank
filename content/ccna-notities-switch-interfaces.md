---
id: ccna-notitie-switch-interfaces
title: Switch interfaces - status, range, duplex en foutteller
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Leer hoe je de interfaces van een Cisco switch controleert, ongebruikte poorten uitschakelt, duplex en speed autonegotiation begrijpt en interface-fouten zoals runts en giants uitleest.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: beginner
tech: [show interfaces status, interface range, duplex, autonegotiation, CSMA/CD]
tags: [ccna, cursusnotities, switch, interface, duplex, half duplex, full duplex, CSMA/CD, runts, giants, CRC]
wp: [B1-K2-W1]
related: [ccna-notitie-intro-to-cli, ccna-notitie-ethernet-lan-switching-part1, ccna-notitie-interfaces-and-cables, ccna-notitie-network-devices]
rights: Privileged EXEC (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Een switch heeft veel poorten (interfaces). In deze notitie leer je hoe je de status van die interfaces bekijkt, hoe je er in één keer meerdere configureert, wat half en full duplex betekent, hoe speed en duplex automatisch worden afgesproken en hoe je fouten op een interface herkent.

## Interfaces bekijken op een switch

De Cisco CLI van een switch lijkt sterk op die van een router. Je gaat eerst naar Privileged EXEC mode:

```cisco
SW1> enable
SW1# show ip interface brief
```

Dit toont de interfaces van de switch met dezelfde opbouw als op een Cisco router.

- De kolommen **Status** (Layer 1) en **Protocol** (Layer 2) tonen hier `up/up`.
- Anders dan bij een router staan de interfaces van een switch **niet** standaard op `administratively down`. Ze zijn dus niet standaard uitgeschakeld (`shutdown`).
- Poorten waar geen apparaat op is aangesloten tonen `down` en `down`.

### show interfaces status

```cisco
SW1# show interfaces status
```

Dit commando geeft per poort een overzicht met deze kolommen:

| Kolom | Betekenis |
| --- | --- |
| Port | De naam van de poort |
| Name | De naam, oftewel de description die je hebt ingesteld |
| Status | De verbindingsstatus (bijvoorbeeld connected of notconnect) |
| Vlan | Het VLAN van de poort, waarmee je LAN's kunt opdelen. VLAN 1 is de standaard |
| Duplex | Kan de verbinding tegelijk zenden en ontvangen? Standaard is `auto` |
| Speed | De snelheid in bps. Standaard is `auto` |
| Type | Het medium en de snelheid van de interface |

## Interface range

Ongebruikte interfaces kunnen een beveiligingsrisico zijn, dus het is verstandig ze uit te schakelen. Maar als je 28 of meer ongebruikte poorten hebt, wil je die niet één voor één configureren. Met `interface range` pas je een configuratie op een reeks interfaces tegelijk toe.

Dit doe je in Global Configuration mode (`configure terminal`):

```cisco
SW1(config)# interface range f0/5 - 12
SW1(config-if-range)# description ## not in use ##
SW1(config-if-range)# shutdown
```

- `interface range f0/5 - 12` kiest alle interfaces van f0/5 tot en met f0/12.
- Na `shutdown` toont de switch de lijst met interfaces die administratief naar `down` gaan.

Controleer het resultaat met `show interfaces status` in Privileged EXEC mode. Zit je in configuratiemodus, gebruik dan `do`:

```cisco
SW1(config-if-range)# do show interfaces status
```

> [!TIP] Met `do` voer je een Privileged EXEC-commando uit zonder de configuratiemodus te verlaten.

## Half duplex en full duplex

| Modus | Gedrag |
| --- | --- |
| Half duplex | Het apparaat kan niet tegelijk zenden en ontvangen. Ontvangt het een frame, dan moet het wachten met zenden. |
| Full duplex | Het apparaat kan wel tegelijk zenden en ontvangen en hoeft dus niet te wachten. |

De meeste moderne switches ondersteunen full duplex.

### Waar wordt half duplex gebruikt?

Bijna nergens meer. Vroeger gebruikten LAN-hubs half duplex. Als een hub meerdere frames tegelijk ontving, overspoelde (flooded) hij alle verbindingen met frame-data. Daardoor ontstond een **collision** (botsing) op de interface en kwamen frames niet intact aan.

- Alle apparaten die aan een hub hangen vormen samen een **collision domain**.
- Ethernet-apparaten gebruiken **CSMA/CD** om met collisions om te gaan.

### CSMA/CD

CSMA/CD staat voor Carrier Sense Multiple Access with Collision Detection. Het werkt zo:

1. Voordat een apparaat frames verstuurt, luistert het naar het collision domain tot het merkt dat andere apparaten niet zenden.
2. Gebeurt er toch een collision, dan stuurt het apparaat een jamming signal om de anderen te laten weten dat er een botsing was.
3. Elk apparaat wacht een willekeurige tijd voordat het opnieuw gaat zenden.
4. Het proces herhaalt zich.

### Hub tegenover switch

| Apparaat | Laag | Collisions |
| --- | --- | --- |
| Hub | Layer 1 | Komen vaak voor, CSMA/CD is nodig |
| Switch | Layer 2 | Komen zelden voor |

Een switch is dus veel geavanceerder dan een hub.

## Speed en duplex autonegotiation

- Interfaces die op verschillende snelheden kunnen werken (10/100 of 10/100/1000) staan standaard op `speed auto` en `duplex auto`.
- De interfaces maken hun mogelijkheden bekend (advertise) aan het buurapparaat en onderhandelen over de beste speed en duplex die beide ondersteunen.

### Wat als autonegotiation is uitgeschakeld op het aangesloten apparaat?

- **Speed**: de switch probeert te zenden met de snelheid waarop het andere apparaat werkt. Lukt dat niet, dan gebruikt de switch de laagste ondersteunde snelheid, bijvoorbeeld 10 Mbps op een 10/100/1000-interface.
- **Duplex**: bij een snelheid van 10 of 100 Mbps gebruikt de switch half duplex. Bij 1000 Mbps of hoger gebruikt hij full duplex.

```text
Snelheid        Duplex bij uitgeschakelde autonegotiation
10 Mbps         half duplex
100 Mbps        half duplex
1000 Mbps+      full duplex
```

## Interface counters en fouten

Bekijk de details van een interface, inclusief foutstatistieken, met:

```cisco
SW1# show interfaces <interface name>
```

De foutstatistieken staan onderaan de uitvoer.

| Teller | Betekenis |
| --- | --- |
| Packets received / Total bytes received | Aantal ontvangen pakketten en totaal aantal ontvangen bytes |
| Runts | Frames die kleiner zijn dan de minimale framegrootte (64 bytes) |
| Giants | Frames die groter zijn dan de maximale framegrootte (1518 bytes) |
| CRC | Frames die de CRC-controle (in de Ethernet FCS-trailer) niet doorstonden |
| Frame | Frames met een onjuist formaat door een fout |
| Input errors | Het totaal van diverse tellers, zoals de vier hierboven |
| Output errors | Frames die de switch probeerde te verzenden, maar die mislukten door een fout |

## Onthoud

- Switch-interfaces staan standaard niet `shutdown`, in tegenstelling tot router-interfaces.
- `show ip interface brief` en `show interfaces status` geven een snel overzicht van alle poorten.
- Met `interface range` configureer je veel poorten tegelijk, bijvoorbeeld om ongebruikte poorten uit te zetten.
- Half duplex komt van hubs en gebruikt CSMA/CD. Switches werken (bijna altijd) in full duplex en hebben zelden collisions.
- Speed en duplex staan standaard op auto. Bij uitgeschakelde autonegotiation kiest de switch 10 Mbps als laatste redmiddel en half duplex bij 10 of 100 Mbps.
- Runts (kleiner dan 64 bytes), giants (groter dan 1518 bytes), CRC- en frame-fouten vind je met `show interfaces <interface>`.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 9: Switch interfaces, uitleg](https://www.youtube.com/watch?v=cCqluocfQe0)
- [Dag 9: lab, interfaces configureren](https://www.youtube.com/watch?v=rzDb5DoBKRk)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
