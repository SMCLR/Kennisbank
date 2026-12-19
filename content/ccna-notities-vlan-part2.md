---
id: ccna-notitie-vlan-part2
title: VLANs deel 2 - trunk ports, 802.1Q-tagging, native VLAN en router on a stick
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe trunk ports meerdere VLANs over één link vervoeren, hoe de 802.1Q-tag is opgebouwd en hoe je trunks en router on a stick (ROAS) configureert.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [trunk port, 802.1Q, native VLAN, router on a stick, sub-interface]
tags: [ccna, cursusnotities, vlan, trunk, 802.1q, dot1q, native vlan, router on a stick, roas, inter-vlan routing]
wp: [B1-K2-W1]
related: [ccna-notitie-vlan-part1, ccna-notitie-vlan-part3, ccna-notitie-dtp-vtp, ccna-notitie-ipv4-addressing-part2]
rights: Privileged EXEC (enable) en global configuration
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

In deel 1 zat alles op één switch. In echte netwerken staan VLANs verspreid over meerdere switches, en moet een router verkeer tussen VLANs routeren. Daarvoor gebruik je trunk ports, 802.1Q-tags en router on a stick.

In de voorbeeldtopologie zijn er twee switches (SW1 en SW2) en heeft ENGINEERING (VLAN 10) twee afzonderlijke locaties in het netwerk.

## Trunk ports

- In een klein netwerk met weinig VLANs kun je voor elk VLAN een aparte interface gebruiken bij het verbinden van switch met switch en switch met router.
- Als het aantal VLANs groeit, is dat niet houdbaar. Het verspilt interfaces en routers hebben vaak niet genoeg interfaces voor elk VLAN.
- Met **trunk ports** vervoer je verkeer van meerdere VLANs over één enkele interface.

### Hoe weet een frame bij welk VLAN het hoort?

Via **VLAN-tags**. Switches "taggen" alle frames die ze over een trunk link versturen, zodat de ontvangende switch weet bij welk VLAN het frame hoort.

| Poorttype | Tagging |
|-----------|---------|
| Trunk port | "Tagged" |
| Access port | "Untagged" |

## VLAN-tagging

Er zijn twee belangrijke trunkprotocollen:

- **ISL** (Inter-Switch Link)
- **IEEE 802.1Q** (ook wel "dot1q")

ISL is een oud, Cisco-eigen protocol dat is gemaakt voordat de industriestandaard IEEE 802.1Q bestond. IEEE 802.1Q is een industriestandaard van de IEEE (Institute of Electrical and Electronics Engineers).

> [!INFO] Je gebruikt ISL in de praktijk vrijwel nooit; zelfs moderne Cisco-apparatuur gebruikt het niet. Voor de CCNA-certificering hoef je alleen 802.1Q te kennen.

## Ethernet-header met 802.1Q

- De 802.1Q-tag wordt ingevoegd tussen het Source-veld en het Type/Length-veld van het Ethernet-frame.
- De tag is 4 bytes (32 bits) lang.
- De tag bestaat uit twee hoofdvelden: **TPID** (Tag Protocol Identifier) en **TCI** (Tag Control Information).
- TCI bestaat uit drie subvelden.

```text
Ethernet-frame met 802.1Q-tag

| Preamble | SFD | Destination | Source | 802.1Q-tag (4 bytes) | Type/Length | Data | FCS |

802.1Q-tag (32 bits)
| TPID (16 bits) | TCI (16 bits)                     |
|                | PCP (3) | DEI (1) | VID (12)     |
```

| Veld | Lengte | Uitleg |
|------|--------|--------|
| TPID (Tag Protocol Identifier) | 16 bits (2 bytes) | Altijd 0x8100. Dit geeft aan dat het frame een 802.1Q-tag heeft |
| TCI / PCP (Priority Code Point) | 3 bits | Gebruikt voor Class of Service (CoS), dat belangrijk verkeer voorrang geeft in congestie |
| TCI / DEI (Drop Eligible Indicator) | 1 bit | Geeft frames aan die mogen worden weggegooid bij congestie |
| TCI / VID (VLAN ID) | 12 bits | Identificeert het VLAN waar het frame bij hoort |

### VLAN ID

- 12 bits geven 4096 VLANs (2^12), met een bereik van 0 tot 4095.
- VLAN 0 en 4095 zijn gereserveerd en kunnen niet worden gebruikt.
- Het bruikbare bereik is dus 1 tot 4094.

> [!INFO] Het VLAN-bereik van Cisco's ISL was ook 1 tot 4094.

## VLAN-bereiken

| Bereik | Type | Opmerking |
|--------|------|-----------|
| 1 | Default VLAN | Bestaat standaard, kan niet worden verwijderd |
| 2 - 1001 | Normal range | Normale VLANs |
| 1002 - 1005 | Gereserveerd | Bestaan standaard (legacy Token Ring en FDDI), kunnen niet worden verwijderd |
| 1006 - 4094 | Extended range | Uitgebreid VLAN-bereik |

## Native VLAN

Het native VLAN is het VLAN waarvan de frames **zonder tag** over een 802.1Q-trunk worden verstuurd. Een frame zonder tag dat op een trunk binnenkomt, wordt door de ontvangende switch aan het native VLAN toegewezen. Standaard is het native VLAN VLAN 1. Beide kanten van de trunk moeten hetzelfde native VLAN gebruiken.

## Trunk-configuratie

Veel moderne switches ondersteunen Cisco's ISL helemaal niet en gebruiken alleen 802.1Q (dot1q). Switches die beide ondersteunen (zoals de switch in dit voorbeeld) hebben standaard trunk encapsulation "auto".

Om de interface handmatig als trunk in te stellen, moet je eerst de encapsulation op "802.1Q" of "ISL" zetten. Op switches die alleen 802.1Q ondersteunen is dat niet nodig.

1. Selecteer de interface die je wilt configureren.
2. Zet de encapsulation op 802.1Q.
3. Zet de interface handmatig in trunk mode.

```cisco
SW1(config)# interface g0/0
SW1(config-if)# switchport trunk encapsulation dot1q
SW1(config-if)# switchport mode trunk
```

Controleer welke interfaces trunk zijn:

```cisco
SW1# show interfaces trunk
```

### VLANs op een trunk toestaan en native VLAN wijzigen

```cisco
SW1(config-if)# switchport trunk allowed vlan 10,20,30
SW1(config-if)# switchport trunk allowed vlan add 40
SW1(config-if)# switchport trunk allowed vlan remove 20
SW1(config-if)# switchport trunk native vlan 1001
```

### Trunks instellen voor dit netwerk

Je moet configureren:

- SW1: interface g0/0 (hierboven al geconfigureerd)
- SW2: interfaces g0/0 en g0/1

```cisco
SW2(config)# interface g0/0
SW2(config-if)# switchport trunk encapsulation dot1q
SW2(config-if)# switchport mode trunk
SW2(config-if)# interface g0/1
SW2(config-if)# switchport trunk encapsulation dot1q
SW2(config-if)# switchport mode trunk
```

Wat doe je met de router R1?

## Router on a stick (ROAS)

Met router on a stick routeer je tussen meerdere VLANs via één interface op de router en één op de switch.

- De switchinterface wordt als gewone trunk geconfigureerd.
- De routerinterface wordt met **sub-interfaces** geconfigureerd. Op elke sub-interface stel je de VLAN-tag en het IP-adres in.
- De router gedraagt zich alsof frames met een bepaalde VLAN-tag zijn aangekomen op de sub-interface die met die VLAN-tag is geconfigureerd.
- De router tagt frames die uit elke sub-interface gaan met de VLAN-tag die op die sub-interface is ingesteld.

```cisco
R1(config)# interface g0/0
R1(config-if)# no shutdown
R1(config-if)# interface g0/0.10
R1(config-subif)# encapsulation dot1q 10
R1(config-subif)# ip address 192.168.1.62 255.255.255.192
R1(config-subif)# interface g0/0.20
R1(config-subif)# encapsulation dot1q 20
R1(config-subif)# ip address 192.168.1.126 255.255.255.192
R1(config-subif)# interface g0/0.30
R1(config-subif)# encapsulation dot1q 30
R1(config-subif)# ip address 192.168.1.190 255.255.255.192
```

> [!TIP] Let op de namen van de sub-interfaces (zoals in het netwerkdiagram) 0.10, 0.20 en 0.30. Je geeft ze IP-adressen net als bij een gewone interface, met het laatste bruikbare IP-adres van het subnet van het betreffende VLAN.

Sub-interfaces verschijnen in `show ip interface brief`:

```cisco
R1# show ip interface brief
```

Ze verschijnen ook in de routeringstabel (`show ip route`):

```cisco
R1# show ip route
```

## Onthoud

- Trunk ports vervoeren meerdere VLANs over één interface; access ports vervoeren één VLAN.
- Trunk = tagged, access = untagged.
- Twee trunkprotocollen: ISL (oud, Cisco-eigen) en IEEE 802.1Q. Voor de CCNA-certificering is 802.1Q genoeg.
- De 802.1Q-tag is 4 bytes en staat tussen Source en Type/Length. TPID is 0x8100, PCP 3 bits, DEI 1 bit, VID 12 bits.
- VLAN-bereik 1 tot 4094; 0 en 4095 zijn gereserveerd.
- Trunk instellen met `switchport trunk encapsulation dot1q` (alleen waar nodig) en `switchport mode trunk`; controleren met `show interfaces trunk`.
- Router on a stick gebruikt één trunk naar de switch en per VLAN een sub-interface met `encapsulation dot1q <vlan>` en een IP-adres.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 17: VLAN's (deel 2), uitleg](https://www.youtube.com/watch?v=Jl9OOzNaBDU)
- [Dag 17: lab, VLAN's (deel 2)](https://www.youtube.com/watch?v=iRkFE_lpYgc)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
