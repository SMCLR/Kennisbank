---
id: ccna-notitie-vlan-part1
title: VLANs deel 1 - broadcast domains, access ports en VLAN-configuratie
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert wat een LAN en een broadcast domain zijn, waarom VLANs de prestaties en beveiliging verbeteren en hoe je VLANs en access ports configureert op een Cisco-switch.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: beginner
tech: [VLAN, broadcast domain, access port, switchport, show vlan brief]
tags: [ccna, cursusnotities, vlan, broadcast domain, access port, switchport, layer 2, netwerksegmentatie]
wp: [B1-K2-W1]
related: [ccna-notitie-vlan-part2, ccna-notitie-ethernet-lan-switching-part1, ccna-notitie-switch-interfaces, ccna-notitie-ipv4-addressing-part1]
rights: Privileged EXEC (enable) en global configuration
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Een VLAN (Virtual LAN) verdeelt één fysiek netwerk in meerdere logisch gescheiden netwerken op Layer 2. In dit deel leer je waarom dat nodig is, hoe een VLAN werkt en hoe je het instelt op een Cisco-switch.

## Wat is een LAN?

Een LAN is één enkel **broadcast domain**, inclusief alle apparaten in dat broadcast domain.

## Broadcast domains

Een broadcast domain is de groep apparaten die een **broadcast frame** ontvangt (bestemmings-MAC FFFF.FFFF.FFFF) dat door één van de leden wordt verstuurd.

Het voorbeeld uit de cursus is een LAN met vier broadcast domains, alle in subnet 192.168.1.0/24. Zonder VLANs bereikt een broadcast van één PC alle apparaten in alle afdelingen.

### Probleem 1 - prestaties

Veel onnodig broadcast-verkeer kan de netwerkprestaties verlagen. Een broadcast frame overspoelt (flooding) alle subnetten met verkeer dat de meeste apparaten niet nodig hebben.

### Probleem 2 - beveiliging

Ook binnen hetzelfde kantoor wil je beperken wie toegang heeft tot wat. Je kunt beveiligingsregels instellen op een router of firewall. Omdat het één LAN is, kunnen pc's elkaar echter rechtstreeks bereiken zonder dat het verkeer langs de router gaat. Je beveiligingsregels hebben dan geen enkel effect.

## Wat is een VLAN?

VLANs:

- scheiden end hosts logisch op Layer 2
- worden per interface ingesteld op Layer 2 switches
- elke end host die op die interface is aangesloten, hoort bij dat VLAN

### Doel van VLANs

| Doel | Uitleg |
|------|--------|
| Netwerkprestaties | Minder onnodig broadcast-verkeer voorkomt congestie en verbetert de prestaties |
| Netwerkbeveiliging | Beperkt broadcast en onbekend unicast-verkeer, zodat berichten niet door apparaten buiten het VLAN worden ontvangen |

### Verkeer tussen VLANs

Switches sturen verkeer niet rechtstreeks door tussen hosts in verschillende VLANs. Wil een host een packet naar een ander VLAN sturen, dan moet dat via een router (in het voorbeeld R1) worden gerouteerd.

Een broadcast van PC1 via 255.255.255.255 (FFFF.FFFF.FFFF) bereikt dus alleen R1 en de hosts in VLAN 10, en niet de hosts in andere VLANs.

## VLANs configureren op Cisco-switches

### Bestaande VLANs bekijken

```cisco
Switch# show vlan brief
```

Dit toont welke VLANs op de switch bestaan en welke interfaces in elk VLAN zitten.

> [!INFO] VLAN 1 (default) en VLAN 1002 tot en met 1005 bestaan standaard en kunnen niet worden verwijderd. Dat zijn 5 VLANs.

### Interfaces aan een VLAN toewijzen

1. Gebruik het commando `interface range` om alle interfaces in één keer te selecteren.
2. Gebruik `switchport mode access` om de interface als access port in te stellen.
3. Gebruik `switchport access vlan` om een VLAN aan de poort toe te wijzen.

```cisco
SW1(config)# interface range g0/1 - 2
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 10
```

### Wat is een access port?

Een **access port** is een switchport die bij één enkel VLAN hoort en meestal een end host zoals een pc aansluit.

Switchports die meerdere VLANs vervoeren heten **trunk ports** (zie het volgende deel).

### Een VLAN aanmaken en een naam geven

Met `vlan <nummer>` ga je naar de configuratiemodus van dat VLAN. Dit kan het VLAN ook aanmaken. Met `name <naam>` geef je het VLAN een naam.

```cisco
SW1(config)# vlan 10
SW1(config-vlan)# name Engineering
SW1(config-vlan)# vlan 20
SW1(config-vlan)# name Marketing
```

Controleer je VLAN-configuratie met:

```cisco
SW1# show vlan brief
```

### VLAN 10 testen

Pingen vanaf PC1 naar 255.255.255.255 (broadcast) stuurt de broadcast packets alleen naar R1 en de hosts in VLAN 10.

## Onthoud

- Een LAN is één broadcast domain.
- Een broadcast frame gebruikt bestemmings-MAC FFFF.FFFF.FFFF en bereikt alle apparaten in het broadcast domain.
- VLANs scheiden hosts logisch op Layer 2, per switchinterface.
- VLANs verminderen onnodige broadcasts (prestaties) en beperken wie verkeer kan ontvangen (beveiliging).
- Switches sturen verkeer niet rechtstreeks tussen VLANs door, daarvoor is een router nodig.
- VLAN 1 en 1002-1005 bestaan standaard en kunnen niet worden verwijderd.
- Een access port hoort bij één VLAN en sluit meestal een end host aan.
- Configuratiestappen: `interface range`, `switchport mode access`, `switchport access vlan`, en `vlan <nummer>` met `name <naam>`.
- Controleren doe je met `show vlan brief`.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 16: VLAN's (deel 1), uitleg](https://www.youtube.com/watch?v=cjFzOnm6u1g)
- [Dag 16: lab, VLAN's (deel 1)](https://www.youtube.com/watch?v=-tq7f3xtyLQ)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
