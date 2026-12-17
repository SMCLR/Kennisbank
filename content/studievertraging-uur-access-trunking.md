---
id: studievertraging-access-trunking
title: Access- en trunkpoorten uitgelegd: 802.1Q, native VLAN, allowed VLAN's en DTP
category: studievertraging-uur
subcategory: Switching
description: Het verschil tussen een access-poort (één VLAN, ongetagd) en een trunk-poort (meerdere VLAN's, getagd met 802.1Q), met de native VLAN, de allowed-lijst, DTP en de meest voorkomende storingen.
kind: procedure
platform: Cisco IOS op Catalyst-switches; Packet Tracer ondersteunt access en trunk
version: IEEE 802.1Q VLAN-tagging, Cisco DTP
difficulty: gemiddeld
tech: [802.1Q, Trunk, Access, DTP, Cisco IOS, Catalyst, Packet Tracer]
tags: [access, trunk, switchport mode access, switchport mode trunk, switchport access vlan, switchport trunk native vlan, switchport trunk allowed vlan, dtp, dynamic auto, dynamic desirable, nonegotiate, 802.1q, tagging, native vlan mismatch, show interfaces trunk, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-vlan, studievertraging-vtp, studievertraging-neighbour-discovery, pt-trunking-8021q-en-native-vlan, cisco-vlans-8021q-en-dtp-matrix, vlan-trunking-cisco-ios]
rights: Wijzigen van poortmodes vraagt configuratierechten; een verkeerde trunk op een productielink kan het verkeer van meerdere VLAN's stilleggen
status: practice
errorcodes: []
source: IEEE 802.1Q-2018 (VLAN-tagging) | https://standards.ieee.org/ | official | standaard; Cisco DTP-gedrag en defaults per platform controleren
---

## Doel

Een poort kan op twee manieren gebruikt worden:

- **Access**: de poort hoort bij **één** VLAN. Het verkeer gaat er ongetagd in en uit. Dit is voor een pc, printer of telefoon.
- **Trunk**: de poort draagt **meerdere** VLAN's tegelijk over één kabel, en elk frame krijgt een label dat zegt tot welk VLAN het hoort. Dit is voor een verbinding tussen switches, of tussen een switch en een router of server die meerdere VLAN's moet bedienen.

Het verschil tussen access en trunk is het belangrijkste ding in dit hele onderwerp. Als je dat verwart, werkt het netwerk niet, en dat ziet er vaak uit als een willekeurige storing.

## Kernbegrippen

- **802.1Q-tag**: een extra label van 4 bytes in het Ethernet-frame. Het bevat het VLAN-ID. Een trunk zet die tag erop; een access-poort haalt hem er af en stuurt het frame ongetagd naar de pc.
- **Tagged**: een frame met een 802.1Q-label. Typisch op een trunk.
- **Untagged**: een frame zonder label. Typisch op een access-poort. Ook het native VLAN op een trunk gaat ongetagd.
- **Native VLAN**: het VLAN dat op een trunk ongetagd wordt verstuurd. Standaard VLAN 1. Beide kanten van de trunk moeten hetzelfde native VLAN hebben.
- **Allowed VLAN's**: de lijst VLAN's die over de trunk mogen. Standaard zijn dat alle VLAN's (1-4094).
- **DTP (Dynamic Trunking Protocol)**: Cisco-protocol dat probeert automatisch een trunk te onderhandelen. Het is handig, maar onvoorspelbaar en een beveiligingsrisico.

## Access-poort

```cisco change
SW1(config)# interface fastethernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# spanning-tree portfast
SW1(config-if)# no shutdown
```

- `switchport mode access` maakt de poort vast access. Dit voorkomt dat DTP er een trunk van maakt.
- `switchport access vlan 10` bepaalt het VLAN.
- `spanning-tree portfast` is alleen op eindapparaten: zie [studievertraging-vlan](studievertraging-vlan).

## Trunk-poort

```cisco change
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# description Trunk naar SW2
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,20,99
SW1(config-if)# no shutdown
```

- `switchport mode trunk` maakt de poort vast trunk.
- `switchport trunk native vlan 99` kiest het native VLAN. Gebruik niet VLAN 1 voor het native VLAN; dat is een bekende beveiligingszwakte.
- `switchport trunk allowed vlan 10,20,99` beperkt de VLAN's die over de trunk mogen. Alleen wat je nodig hebt.

Een VLAN toevoegen aan de allowed-lijst zonder de rest te wissen:

```cisco change
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport trunk allowed vlan add 30
```

[!VERIFIEER] Op oudere Catalyst-switches moet je eerst de encapsulatie kiezen met `switchport trunk encapsulation dot1q`. Nieuwere modellen ondersteunen alleen 802.1Q en accepteren deze opdracht niet. Controleer je platform.

## DTP: waarom je het uitzet

DTP stuurt berichten om een trunk te onderhandelen. De uitkomst hangt af van de modi aan beide kanten:

| Kant A | Kant B | Resultaat |
|---|---|---|
| `dynamic auto` | `dynamic auto` | **Access** (beide wachten, niemand begint) |
| `dynamic desirable` | `dynamic auto` | **Trunk** |
| `dynamic desirable` | `dynamic desirable` | **Trunk** |
| `trunk` | `dynamic auto` | **Trunk** |
| `trunk` | `access` | **Geen verbinding** (mismatch) |
| `access` | `dynamic desirable` | **Access** (de access-kant wint) |

Het gevaar: een poort die per ongeluk een trunk onderhandelt, geeft verkeer van meerdere VLAN's aan een pc die dat niet verwacht. Of, omgekeerd, een switch-verbinding die als access werkt, waardoor alleen één VLAN doorgaat.

De aanbevolen aanpak: zet altijd expliciet `switchport mode access` of `switchport mode trunk`, en zet DTP uit op trunks met:

```cisco change
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport nonegotiate
```

- `switchport nonegotiate` zet DTP uit op de poort. De poort wordt dan een vaste trunk zonder onderhandeling. De andere kant moet ook `trunk` zijn.

[!LET OP] `switchport nonegotiate` werkt alleen als beide kanten van de link ook vast ingesteld zijn. Anders blijft de verbinding dood.

## Verificatie

```cisco safe
SW1# show interfaces trunk
SW1# show interfaces gigabitethernet0/1 switchport
SW1# show interfaces fastethernet0/1 switchport
SW1# show vlan brief
SW1# show dtp interface gigabitethernet0/1
```

Voorbeeld van `show interfaces trunk` (`output`):

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gi0/1       on           802.1q         trunking      99

Port        Vlans allowed on trunk
Gi0/1       10,20,99

Port        Vlans allowed and active in management domain
Gi0/1       10,20,99

Port        Vlans in spanning tree forwarding state and not pruned
Gi0/1       10,20,99
```

Lees zo:

- **Mode** en **Status**: `trunking` betekent dat de link werkt als trunk.
- **Native vlan**: moet aan beide kanten gelijk zijn.
- **Vlans allowed on trunk**: als het gewenste VLAN hier niet bij staat, komt het verkeer niet over de trunk.
- **Vlans in spanning tree forwarding state**: als een VLAN hier niet staat, is het verkeer geblokkeerd door STP.

Voor een access-poort kijk je of de `Access Mode VLAN` klopt in `show interfaces ... switchport`.

## Native VLAN-mismatch

Staat de native VLAN aan de ene kant op 99 en aan de andere op 1, dan krijg je een melding in de logs:

```text output
%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on GigabitEthernet0/1 (99), with SW2 GigabitEthernet0/1 (1).
```

Het verkeer van de native VLAN wordt dan verkeerd gekoppeld. Het gevolg: pc's in VLAN 1 kunnen opeens verkeer zien van VLAN 99, of andersom. Dat is een stille fout die moeilijk te vinden is.

Oplossing: zet dezelfde native VLAN op beide kanten van de trunk:

```cisco change
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport trunk native vlan 99
```

En op SW2 hetzelfde.

## Stap-voor-stap lab (Packet Tracer)

1. Zet twee switches (SW1, SW2) en vier pc's. pc1 en pc2 op SW1 Fa0/1 en Fa0/2 in VLAN 10; pc3 en pc4 op SW2 Fa0/1 en Fa0/2 in VLAN 20.
2. Verbind SW1 Gig0/1 met SW2 Gig0/1.
3. Maak op beide switches VLAN 10 en 20 aan.
4. Zet de access-poorten op de juiste VLAN's.
5. Zet de trunk op SW1 en SW2: `switchport mode trunk` en `switchport trunk native vlan 99` (op beide).
6. Controleer met `show interfaces trunk`.
7. Ping van pc1 naar pc2 (moet werken, zelfde VLAN, andere switch). Ping van pc1 naar pc3 (moet niet werken: andere VLAN, zonder router).
8. Zet op SW2 de native VLAN op 1 en lees de melding in de logs.

## Veelgemaakte fouten

- **Trunk aan de ene kant, access aan de andere.** Geen verbinding, of een onvoorspelbaar gedrag.
- **Native VLAN niet gelijk aan beide kanten.** Melding in de logs, en verkeer dat op het verkeerde VLAN terecht komt.
- **VLAN ontbreekt in allowed-lijst.** Het VLAN bestaat, maar het verkeer gaat niet over de trunk.
- **VLAN bestaat niet op de andere switch.** De trunk is goed, maar het VLAN is er niet. Maak het aan, of gebruik VTP.
- **DTP laten staan op een productielink.** Onvoorspelbaar. Zet vast en gebruik `nonegotiate`.
- **Een pc op een trunk.** Een pc begrijpt geen 802.1Q-tags en werkt niet. Een pc hoort op een access-poort.
- **Verwarring tussen `show interfaces trunk` en `show vlan brief`.** `show vlan brief` laat zien welke poorten in welk VLAN zitten. `show interfaces trunk` laat zien welke VLAN's over de trunk mogen.

## Samenhang met andere onderwerpen

- De VLAN's zelf maak je aan in [studievertraging-vlan](studievertraging-vlan).
- VTP verspreidt VLAN's over trunks; zie [studievertraging-vtp](studievertraging-vtp).
- CDP/LLDP laten zien welke switch aan welke trunk hangt, en waarschuwen bij een native VLAN-mismatch; zie [studievertraging-neighbour-discovery](studievertraging-neighbour-discovery).
- Een ACL op een trunk of op een SVI is een apart onderwerp; zie [studievertraging-acl](studievertraging-acl).

## Checklist

- [ ] Ik zet elke poort expliciet op `access` of op `trunk`.
- [ ] Ik weet dat een pc op een access-poort hoort en een switch-naar-switch link op een trunk.
- [ ] Ik kies een native VLAN ongelijk aan VLAN 1 en zet het aan beide kanten gelijk.
- [ ] Ik beperk de allowed-lijst tot de VLAN's die over de trunk moeten.
- [ ] Ik zet DTP uit met `switchport nonegotiate` op vaste trunks.
- [ ] Ik controleer met `show interfaces trunk` en lees de logs op native VLAN-mismatch.
