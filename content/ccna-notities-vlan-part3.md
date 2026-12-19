---
id: ccna-notitie-vlan-part3
title: VLANs deel 3 - native VLAN op een router en Layer 3 (multilayer) switches met SVI's
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe je het native VLAN op een router instelt en hoe een multilayer switch met SVI's inter-VLAN routing doet, inclusief de voorwaarden voor een SVI die up/up is.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [native VLAN, multilayer switch, SVI, ip routing, routed port]
tags: [ccna, cursusnotities, vlan, native vlan, layer 3 switch, multilayer switch, svi, inter-vlan routing, ip routing]
wp: [B1-K2-W1]
related: [ccna-notitie-vlan-part2, ccna-notitie-vlan-part1, ccna-notitie-routing-fundamentals-part1, ccna-notitie-static-routing-part2]
rights: Privileged EXEC (enable) en global configuration
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Dit deel maakt VLAN-routing af. Eerst het native VLAN op een router (bij router on a stick), daarna de Layer 3 (multilayer) switch, die zowel kan switchen als routeren met behulp van Switch Virtual Interfaces (SVI's).

## Native VLAN op een router (ROAS)

Untagged frames van het native VLAN zijn sneller en efficiënter (kleiner) dan getagde frames.

In het voorbeeld worden alle switches (SW1 en SW2) teruggezet naar native VLAN 10.

```cisco
SW1(config)# interface g0/0
SW1(config-if)# switchport trunk native vlan 10
SW2(config)# interface range g0/0 - 1
SW2(config-if-range)# switchport trunk native vlan 10
```

Er zijn **twee methoden** om het native VLAN op een router te configureren.

### Methode 1 - encapsulation op de sub-interface

Gebruik het commando `encapsulation dot1q <vlan-id> native` op een sub-interface:

```cisco
R1(config)# interface g0/0.10
R1(config-subif)# encapsulation dot1q 10 native
R1(config-subif)# ip address 192.168.1.62 255.255.255.192
```

### Methode 2 - IP-adres op de fysieke interface

Configureer het IP-adres voor het native VLAN op de fysieke interface van de router. Het commando `encapsulation dot1q <vlan-id>` is dan niet nodig.

```cisco
R1(config)# interface g0/0
R1(config-if)# ip address 192.168.1.62 255.255.255.192
```

Je ziet het resultaat in de uitvoer van `show running-config` voor de G0/0-interface.

## Layer 3 (multilayer) switches

Een **multilayer switch** kan zowel switchen als routeren. Hij is Layer 3 aware.

- Je kunt IP-adressen toewijzen aan zijn Layer 3 virtuele interfaces, zoals bij een router.
- Je kunt voor elk VLAN een virtuele interface maken en daaraan IP-adressen toewijzen.
- Je kunt routes op de switch configureren, net als op een router.
- Hij kan worden gebruikt voor inter-VLAN routing.

### Voorbeeld

In het voorbeeld wordt SW2 vervangen door een Layer 3 switch. De multi-VLAN-verbindingen naar R1 worden verwijderd en vervangen door een point-to-point Layer 3 verbinding.

- **SVI's** (Switch Virtual Interfaces) zijn de virtuele interfaces waaraan je IP-adressen toewijst in een multilayer switch.
- Configureer elke host zo dat die de SVI (dus NIET router R1) als gateway-adres gebruikt.
- Om verkeer naar andere subnetten of VLANs te sturen, sturen de pc's het verkeer naar de switch, en de switch routeert het.

### R1 opschonen voor de Layer 3 point-to-point verbinding

```cisco
R1(config)# no interface g0/0.10
R1(config)# no interface g0/0.20
R1(config)# no interface g0/0.30
R1(config)# default interface g0/0
R1(config)# interface g0/0
R1(config-if)# ip address 192.168.1.194 255.255.255.252
R1(config-if)# no shutdown
```

- `no interface <sub-interface-id>` verwijdert de sub-interface.
- `default interface g0/0` zet de g0/0-interface terug naar de standaardinstellingen.
- Daarna krijgt de default interface G0/0 van R1 het IP-adres 192.168.1.194 (volgens het netwerkdiagram).

### SW2 configureren voor SVI en de Layer 3 point-to-point verbinding

```cisco
SW2(config)# ip routing
SW2(config)# interface g0/0
SW2(config-if)# no switchport
SW2(config-if)# ip address 192.168.1.193 255.255.255.252
SW2(config-if)# no shutdown
SW2(config-if)# exit
SW2(config)# ip route 0.0.0.0 0.0.0.0 192.168.1.194
```

- `default interface <interface-id>` zet de instellingen van de opgegeven interface terug naar de standaardwaarden.
- `ip routing` is een **BELANGRIJK** commando dat Layer 3 routing op de switch inschakelt.
- `no switchport` zet de interface van een Layer 2 switchport om naar een Layer 3 "routed port".
- De laatste regel stelt de default route in naar R1 (192.168.1.194), zodat al het verkeer dat het netwerk verlaat via R1 wordt gerouteerd (Gateway of Last Resort, ofwel de default gateway).

### SVI-configuratie op SW2

SVI's zijn virtuele Layer 3 routeringsinterfaces.

```cisco
SW2(config)# interface vlan 10
SW2(config-if)# ip address 192.168.1.62 255.255.255.192
SW2(config-if)# no shutdown
SW2(config-if)# interface vlan 20
SW2(config-if)# ip address 192.168.1.126 255.255.255.192
SW2(config-if)# no shutdown
SW2(config-if)# interface vlan 30
SW2(config-if)# ip address 192.168.1.190 255.255.255.192
SW2(config-if)# no shutdown
```

> [!LET OP] SVI's staan standaard **uitgeschakeld** (shutdown). Vergeet `no shutdown` dus niet.

Een SVI voor een onbekend VLAN (bijvoorbeeld VLAN 40) krijgt de status/protocol "down/down".

### Voorwaarden voor een SVI die "up/up" is

- Het VLAN moet op de switch bestaan.
- De switch moet minstens één access port in het VLAN hebben die "up/up" is, EN/OF één trunk port die het VLAN toestaat en "up/up" is.
- Het VLAN mag niet zijn uitgeschakeld (met het commando `shutdown` kun je een VLAN uitschakelen).
- De SVI mag niet zijn uitgeschakeld (SVI's zijn standaard uitgeschakeld).

### Resultaat

De VLAN-trunk is succesvol vervangen door een Layer 3 SVI op de switch. Alle hosts kunnen elkaar bereiken (getest met `ping`) en ook het externe internet (via het wolkensymbool dat aan R1 hangt).

## Onthoud

- Op een router stel je het native VLAN in met `encapsulation dot1q <id> native` op een sub-interface, of met het IP-adres op de fysieke interface.
- Een multilayer switch kan switchen en routeren en gebruikt SVI's als gateway voor de hosts per VLAN.
- Zonder `ip routing` routeert de switch niet.
- `no switchport` maakt van een switchport een routed port.
- SVI's staan standaard in shutdown; gebruik `no shutdown`.
- Een SVI is alleen up/up als het VLAN bestaat, niet is uitgeschakeld en er een actieve access port of trunk voor het VLAN is.
- Hosts gebruiken de SVI als default gateway, niet de router.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 18: VLAN's (deel 3), uitleg](https://www.youtube.com/watch?v=OkPB028l2eE)
- [Dag 18: lab, VLAN's (deel 3)](https://www.youtube.com/watch?v=MQcCr3QW1vE)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
