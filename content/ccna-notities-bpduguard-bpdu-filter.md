---
id: ccna-notitie-bpduguard-bpdu-filter
title: BPDU Guard en BPDU Filter (STP Toolkit)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Leer hoe BPDU Guard en BPDU Filter poorten voor eindapparaten beschermen tegen ongewenste switches, hoe err-disabled poorten herstellen en wanneer je welke functie inzet.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [BPDU Guard, BPDU Filter, PortFast, ErrDisable, STP]
tags: [ccna, cursusnotities, bpduguard, bpdufilter, portfast, errdisable, stp, spanning-tree, err-disabled]
wp: [B1-K2-W1]
related: [ccna-notitie-portfast, ccna-notitie-rootguard, ccna-notitie-loopguard, ccna-notitie-spanning-tree-protocol-part1]
rights: Privileged EXEC (enable) en globale configuratiemodus
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

STP (Spanning Tree Protocol) wisselt informatie uit met BPDU's (Bridge Protocol Data Units). Op poorten voor eindapparaten (pc's, printers) wil je geen BPDU's zien. Twee onderdelen van de STP-toolkit regelen dit:

- **BPDU Guard**: zet een poort automatisch uit (err-disabled) als er een BPDU binnenkomt. Dit beschermt de STP-topologie tegen onbevoegde switches.
- **BPDU Filter**: voorkomt dat een poort BPDU's verstuurt of verwerkt.

## PortFast en BPDU's

PortFast laat een poort direct in de Forwarding-state starten zodra er iets wordt aangesloten. STP wordt op de poort niet uitgeschakeld.

- De poort blijft **elke 2 seconden** BPDU's versturen.
- Eindapparaten draaien geen STP en sturen dus geen BPDU's. Een PortFast-poort hoort daarom geen BPDU's te ontvangen.
- Ontvangt een PortFast-poort toch een STP BPDU, dan gedraagt hij zich weer als een gewone STP-poort (zonder PortFast).

PortFast hoort alleen aan te staan op poorten naar apparaten die geen switch zijn (eindhosts, routers).

## BPDU Guard: het probleem

Stel: alle switches hebben een Root Port richting SW1 (de Root Bridge), zodat frames efficiënt SW1 bereiken. Bob van Accounting sluit zijn eigen switch aan om zijn desktop, laptop en printer op aan te sluiten.

Wat als Bobs switch een **lagere** STP Bridge ID heeft dan de andere switches en de nieuwe Root Bridge wordt?

- De STP-topologie van het LAN verandert.
- De Root Port van elke switch wijst nu naar Bobs switch (de nieuwe Root Bridge).
- Dit is slecht als SW1 direct met de gateway-router verbonden was. SW2 moet dan het minst efficiënte pad nemen en frames eerst via SW3 sturen voordat ze SW1 bereiken.

```text
Voor:   SW2 --- SW1 (Root) --- Router
         \       /
          SW3 --/

Na:     Bobs switch (nieuwe Root)
          |
        SW2 --- SW3 --- SW1 --- Router   (omweg via SW3)
```

Een PortFast-poort verstuurt nog steeds BPDU's en werkt als gewone STP-poort zodra hij BPDU's van een buur ontvangt. Sluit een gebruiker onzorgvuldig een switch aan op een poort voor eindhosts, dan kan dat de STP-topologie beïnvloeden. **BPDU Guard** is de beveiliging hiertegen.

## BPDU Guard: de oplossing

BPDU Guard beschermt het netwerk tegen onbevoegde switches op poorten voor eindhosts.

- Het kan los van PortFast worden geconfigureerd, maar beide worden meestal samen gebruikt. Ze verbeteren allebei de werking van STP op poorten voor eindhosts.
- Een BPDU Guard-poort blijft BPDU's versturen, maar als hij er een **ontvangt**, gaat hij in de **error-disabled** state. In feite is de poort dan uitgeschakeld.

## BPDU Guard configureren

Net als PortFast kan BPDU Guard op twee manieren worden ingesteld.

**1. Per poort**

```cisco
SW1(config)# interface g0/2
SW1(config-if)# spanning-tree bpduguard enable
```

**2. Standaard (default)**

```cisco
SW1(config)# spanning-tree portfast [edge] bpduguard default
```

- Dit activeert BPDU Guard op **alle PortFast-poorten**.
- Schakel het op een specifieke poort uit met `spanning-tree bpduguard disable`.

> [!LET OP] Schakel BPDU Guard niet in op switchpoorten die bedoeld zijn om met andere switches te verbinden.

## ErrDisable

ErrDisable is een functie van Cisco-switches die een poort uitschakelt onder bepaalde omstandigheden, zoals een BPDU Guard-overtreding. Voor de CCNA-certificering leer je er een paar kennen:

- Power Policing-overtredingen
- Port Security-overtredingen
- DAI-overtredingen (Dynamic ARP Inspection)

Een err-disabled poort herstel je zo:

> [!LET OP] Los **eerst** het onderliggende probleem op. Zet je de poort weer aan zonder het probleem te verhelpen, dan wordt hij gewoon opnieuw err-disabled.

Er zijn twee manieren om de poort weer in te schakelen:

1. **Handmatig**: gebruik `shutdown` en daarna `no shutdown` op de poort.
2. **Automatisch**: ErrDisable Recovery.

```cisco
SW1(config)# interface g0/2
SW1(config-if)# shutdown
SW1(config-if)# no shutdown
```

## ErrDisable Recovery

ErrDisable Recovery zet err-disabled poorten na een bepaalde tijd automatisch weer aan. Gebruik `errdisable recovery cause <oorzaak>` om dit in te schakelen voor poorten die door een bepaalde oorzaak zijn uitgeschakeld.

```cisco
SW1(config)# errdisable recovery cause bpduguard
```

Met de volgende commando's controleer je de status en de instellingen:

```cisco
SW1# show interfaces status err-disabled
SW1# show errdisable recovery
```

## BPDU Filter: het probleem

Een switchpoort die met een eindhost verbonden is, blijft elke 2 seconden BPDU's versturen, ongeacht of PortFast en/of BPDU Guard aan staan.

Als de poort niet naar een switch verbindt, is het versturen van BPDU's onnodig en ongewenst:

- Het kost (weliswaar minimaal) bandbreedte en rekenkracht van de switch.
- BPDU's bevatten informatie over de STP-topologie van het LAN. Als maximale beveiliging belangrijk is, wil je die informatie niet naar gebruikersapparaten sturen.

## BPDU Filter: de oplossing

BPDU Filter voorkomt dat een poort BPDU's verstuurt. In tegenstelling tot BPDU Guard wordt de poort **niet** uitgeschakeld als hij een BPDU ontvangt.

BPDU Filter kan op **twee manieren** worden ingeschakeld:

| Methode | Commando | Gedrag |
|---|---|---|
| Per poort | `spanning-tree bpdufilter enable` | De poort verstuurt geen BPDU's en negeert ontvangen BPDU's. In feite staat STP op de poort uit. **Voorzichtig gebruiken!** |
| Default (globaal) | `spanning-tree portfast [edge] bpdufilter default` | Actief op alle PortFast-poorten. De poort verstuurt geen BPDU's. Ontvangt hij toch een BPDU, dan worden PortFast en BPDU Filter uitgeschakeld en werkt hij als gewone STP-poort. |

```cisco
SW3(config)# interface g0/2
SW3(config-if)# spanning-tree bpdufilter enable

SW3(config)# spanning-tree portfast [edge] bpdufilter default
SW3(config)# interface g0/3
SW3(config-if)# spanning-tree bpdufilter disable
```

Met `spanning-tree bpdufilter disable` schakel je BPDU Filter uit op specifieke poorten als je het default-commando gebruikt.

## Aanbeveling

> [!TIP] Schakel PortFast en BPDU Guard in zoals je zelf wilt (per poort of default). Schakel BPDU Filter alleen via de default-methode (globale configuratiemodus) in, tenzij je een heel goede reden hebt om het per poort te doen.

BPDU Guard en BPDU Filter kunnen tegelijk op dezelfde poort aan staan:

| BPDU Filter ingeschakeld in | Poort ontvangt een BPDU |
|---|---|
| Globale configuratiemodus | 1. BPDU Filter wordt uitgeschakeld. 2. BPDU Guard wordt geactiveerd en zet de interface err-disabled. |
| Interface-configuratiemodus | De BPDU wordt genegeerd. BPDU Guard wordt niet geactiveerd. |

## Onthoud

- PortFast hoort alleen op poorten naar apparaten die geen BPDU's sturen (eindhosts, routers). Een PortFast-poort blijft BPDU's versturen en wordt een gewone STP-poort als hij BPDU's ontvangt.
- **BPDU Guard**: een binnenkomende BPDU zet de poort in err-disabled.
  - Per poort: `spanning-tree bpduguard enable`
  - Default: `spanning-tree portfast [edge] bpduguard default` (alle PortFast-poorten); uitschakelen per poort met `spanning-tree bpduguard disable`.
- Een err-disabled poort herstel je handmatig (`shutdown` en `no shutdown`) of automatisch met ErrDisable Recovery (`errdisable recovery cause bpduguard`). Los altijd eerst het onderliggende probleem op.
- **BPDU Filter**: voorkomt het versturen van BPDU's en schakelt de poort niet uit bij ontvangst.
  - Per poort (`spanning-tree bpdufilter enable`): ontvangen BPDU's worden genegeerd, voorzichtig gebruiken.
  - Default (`spanning-tree portfast [edge] bpdufilter default`): bij een ontvangen BPDU worden PortFast en BPDU Filter uitgeschakeld.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 21: BPDU Guard en BPDU Filter (STP Toolkit), uitleg](https://www.youtube.com/watch?v=jfC_AeJnuhY)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
