---
id: ccna-notitie-virtualization-vrf-part3
title: Virtualisatie met VRF (Virtual Routing and Forwarding)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe VRF één router opdeelt in meerdere virtuele routers met eigen routeringstabellen, waarom serviceproviders dit gebruiken en hoe je VRF's configureert en test.
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [VRF, VRF-Lite, routing table, MPLS, VRF leaking]
tags: [ccna, cursusnotities, VRF, VRF-Lite, routeringstabel, routing table, virtualisatie, MPLS, serviceprovider]
wp: [B1-K2-W1]
related: [ccna-notitie-virtualization-containers, ccna-notitie-virtualizations-and-cloud-part1, ccna-notitie-vlan-part1, ccna-notitie-routing-fundamentals-part1]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

**Virtual Routing and Forwarding (VRF)** verdeelt één fysieke router in meerdere virtuele routers. Zo kun je verkeer van verschillende klanten of afdelingen volledig gescheiden houden op hetzelfde apparaat.

## Wat is VRF?

- VRF deelt één router op in meerdere virtuele routers.
  - Vergelijkbaar met VLAN's, die één switch (LAN) opdelen in meerdere virtuele switches (VLAN's).
- Dit werkt doordat de router **meerdere gescheiden routeringstabellen** opbouwt.
  - Interfaces (alleen Layer 3) en routes worden toegewezen aan een specifieke VRF (ook *VRF instance* genoemd).
  - Routerinterfaces, SVI's en routed ports op multilayer switches kunnen in een VRF worden geplaatst.
- Verkeer in de ene VRF kan niet worden doorgestuurd via een interface in een andere VRF.
  - Uitzondering: met **VRF leaking** kun je verkeer toch tussen VRF's laten passeren.
- VRF wordt vaak gebruikt voor MPLS (Multiprotocol Label Switching).
  - Wij behandelen **VRF-Lite**, dus VRF zonder MPLS.
- Serviceproviders gebruiken VRF om één apparaat verkeer van meerdere klanten te laten vervoeren.
  - Het verkeer van elke klant is van de buitenwereld geïsoleerd.
  - IP-adressen van klanten mogen overlappen zonder problemen.

## VRF configureren

In de cursus staan drie schermafbeeldingen met de configuratie en controle. De werkwijze is als volgt.

1. VRF's maken en interfaces eraan koppelen.
2. De routeringstabel van een specifieke VRF bekijken.
3. Pingen binnen een VRF.

```cisco
Router(config)# ip vrf KLANT-A
Router(config-vrf)# exit
Router(config)# interface GigabitEthernet0/0
Router(config-if)# ip vrf forwarding KLANT-A
Router(config-if)# ip address 192.168.1.1 255.255.255.0
```

> [!INFO] Op nieuwere IOS-versies bestaat ook de syntaxis `vrf definition <naam>` met `vrf forwarding <naam>` op de interface. Voer het IP-adres altijd pas in na het koppelen aan de VRF, want het koppelen wist het IP-adres van de interface.

### Routeringstabel van een VRF bekijken

Het gewone `show ip route` toont alleen de globale routeringstabel. Voor een VRF geef je de VRF-naam mee.

```cisco
Router# show ip route
Router# show ip route vrf KLANT-A
```

### Pingen naar andere VRF's

Ook `ping` gebruikt standaard de globale tabel. Geef daarom de VRF mee.

```cisco
Router# ping vrf KLANT-A 192.168.1.10
```

Tussen VRF's is er zonder VRF leaking geen verbinding, dus een ping naar een adres in een andere VRF mislukt.

## Onthoud

- VRF = één router opdelen in meerdere virtuele routers met elk een eigen routeringstabel.
- Alleen Layer 3-interfaces (routerinterfaces, SVI's, routed ports) kunnen in een VRF.
- Verkeer in de ene VRF wordt niet via een interface in een andere VRF doorgestuurd, tenzij je VRF leaking configureert.
- VRF-Lite is VRF zonder MPLS.
- Serviceproviders isoleren hiermee klantverkeer, en klant-IP-adressen mogen overlappen.
- Gebruik `show ip route vrf <naam>` en `ping vrf <naam> <adres>` om per VRF te controleren.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 54: VRF (deel 3), uitleg](https://www.youtube.com/watch?v=Ge4644KUvh4)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
