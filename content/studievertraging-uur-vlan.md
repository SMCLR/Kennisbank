---
id: studievertraging-vlan
title: VLAN's uitgelegd: aanmaken, benoemen, poorten toewijzen en controleren
category: studievertraging-uur
subcategory: Switching
description: Wat een VLAN is (een aparte broadcast-domein op een switch), hoe je VLAN's aanmaakt en aan poorten koppelt, wat het native VLAN en VLAN 1 zijn, en hoe je het controleert en oplost als het niet werkt.
kind: procedure
platform: Cisco IOS op Catalyst-switches (Layer 2) en Packet Tracer; VLAN-ID's 1-1005 normaal, 1006-4094 extended
version: IEEE 802.1Q VLAN-tagging, Cisco IOS VLAN-configuratie
difficulty: beginner
tech: [VLAN, Cisco IOS, 802.1Q, Catalyst, Packet Tracer]
tags: [vlan, vlan id, name, switchport mode access, switchport access vlan, show vlan brief, native vlan, vlan 1, svi, interface vlan, broadcast domein, inactive, extended vlan, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-access-trunking, studievertraging-vtp, studievertraging-basisconfiguratie-switch, pt-vlans-en-accesspoorten, vlan-trunking-cisco-ios, cisco-vlans-8021q-en-dtp-matrix]
rights: VLAN's aanmaken en wijzigen vraagt configuratierechten; een VLAN verwijderen op een productie-switch heeft direct gevolgen voor de poorten
status: practice
errorcodes: []
source: IEEE 802.1Q-2018 (VLAN-tagging) | https://standards.ieee.org/ | official | standaard; Cisco VLAN-configuratie per platform en IOS-versie controleren
---

## Doel

Een switch zonder VLAN's is één groot blok: alle poorten zitten in hetzelfde broadcast-domein. Een broadcast van de ene pc bereikt dan iedere andere pc in het gebouw. Met VLAN's verdeel je de switch in **logische, gescheiden netwerken**. Poorten in VLAN 10 zien alleen andere poorten in VLAN 10 op Layer 2. Poorten in VLAN 20 zien VLAN 10 niet, tenzij er een router tussen zit.

Dat is de basis van nagenoeg elke netwerkopzet: afdelingen, gasten, beheer en telefonie krijgen elk een eigen VLAN.

## Kernbegrippen

- **VLAN (Virtual Local Area Network)**: een logisch, afgeschermd Layer 2-netwerk op een switch of over meerdere switches.
- **VLAN-ID**: een getal tussen 1 en 4094. De normale reeks is 1 t/m 1005. De extended reeks 1006 t/m 4094 is alleen in sommige modi en met VTP v3 beschikbaar.
- **VLAN-naam**: een tekstlabel. Het verandert niets aan het gedrag, maar het maakt je configuratie leesbaar.
- **Access-poort**: een poort die aan **één** VLAN hangt. Het verkeer gaat ongetagd. Dat is de poort voor een pc of printer. Zie [studievertraging-access-trunking](studievertraging-access-trunking).
- **Native VLAN**: het VLAN dat op een trunk-poort ongetagd verstuurd wordt. Standaard VLAN 1.
- **VLAN 1**: het standaard-VLAN waar alle poorten bij de start in zitten. Je kunt het niet verwijderen, en het is veiligheidstechnisch niet ideaal voor gebruikersverkeer. Het gebruik je het liefst niet voor beheer of voor gebruikers.
- **SVI (Switch Virtual Interface)**: een logische interface `interface vlan N` die een IP-adres krijgt, zodat je de switch op dat VLAN kunt bereiken. Zonder bestaand VLAN blijft de SVI `down`.
- **Inactive**: een poort die aan een VLAN is gekoppeld dat niet bestaat of verwijderd is. De poort doet niets, en `show vlan brief` toont hem als `inactive`.

## Stap 1: VLAN's aanmaken

```cisco change
SW1(config)# vlan 10
SW1(config-vlan)# name Docenten
SW1(config-vlan)# exit
SW1(config)# vlan 20
SW1(config-vlan)# name Studenten
SW1(config-vlan)# exit
SW1(config)# vlan 99
SW1(config-vlan)# name Beheer
SW1(config-vlan)# exit
```

- `vlan 10` maakt het VLAN aan (of gaat ernaartoe als het al bestaat) en zet je in de VLAN-configuratiemodus.
- `name` is optioneel. Gebruik altijd een naam, zodat niemand later hoeft te raden wat VLAN 20 is.
- Alle drie de VLAN's bestaan op deze switch. Ze verschijnen nog niet op de poorten.

[!VERIFIEER] Op sommige IOS-versies gebeurt VLAN-beheer via `vlan database`. Dat is verouderd en wordt niet meer aanbevolen; de configuratiemodus hierboven is de gangbare manier.

## Stap 2: poorten toewijzen aan VLAN's

Een enkele poort:

```cisco change
SW1(config)# interface fastethernet0/1
SW1(config-if)# description Pc docent 1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# spanning-tree portfast
SW1(config-if)# no shutdown
SW1(config-if)# exit
```

Meerdere poorten tegelijk, met `interface range`:

```cisco change
SW1(config)# interface range fastethernet0/2 - 5
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 20
SW1(config-if-range)# spanning-tree portfast
SW1(config-if-range)# no shutdown
SW1(config-if-range)# exit
```

- `switchport mode access` zet de poort vast op access. Zonder dit commando kan de poort onderhandelen om een trunk te worden (zie DTP in het artikel over access en trunk).
- `switchport access vlan 10` koppelt de poort aan VLAN 10.
- `spanning-tree portfast` zorgt dat een pc-poort direct doorgeeft zodra de link `up` is, zonder de STP-wachttijd. Gebruik dit **alleen op poorten naar eindapparaten**, nooit naar andere switches.
- `no shutdown` zet de poort aan.

[!LET OP] Bij sommige IOS-versies, als je een poort toewijst aan een VLAN dat nog niet bestaat, maakt de switch het VLAN automatisch aan met een melding (`Access VLAN does not exist. Creating vlan 30`). Dat is handig in het lab, maar in productie wil je de VLAN-lijst zelf in de hand houden.

## Stap 3: VLAN-naam wijzigen of VLAN verwijderen

```cisco change
SW1(config)# vlan 20
SW1(config-vlan)# name Gastenstudenten
SW1(config-vlan)# exit
SW1(config)# no vlan 20
```

- Een naam wijzigen heeft geen effect op het verkeer.
- Een VLAN verwijderen maakt **alle poorten** die erin zitten **inactive**. Het verkeer stopt direct.

[!GEVAAR] Een VLAN verwijderen op een productie-switch kan een afdeling uit het netwerk halen. Controleer eerst met `show vlan id 20` welke poorten erin zitten, en verplaats die naar een ander VLAN voordat je verwijdert.

## Stap 4: beheer-SVI op een VLAN

Om de switch op afstand te beheren, zet je het IP-adres op een SVI in het beheer-VLAN:

```cisco change
SW1(config)# interface vlan 99
SW1(config-if)# ip address 192.168.99.2 255.255.255.0
SW1(config-if)# no shutdown
SW1(config-if)# exit
```

Deze stap is uitgebreid in [studievertraging-basisconfiguratie-switch](studievertraging-basisconfiguratie-switch).

## Verificatie

```cisco safe
SW1# show vlan brief
SW1# show vlan id 10
SW1# show interfaces fastethernet0/1 switchport
SW1# show mac address-table vlan 10
SW1# show interfaces status
```

Voorbeeld van `show vlan brief` (`output`):

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Gi0/2, Gi0/3, Gi0/4
10   Docenten                         active    Fa0/1
20   Studenten                        active    Fa0/2, Fa0/3, Fa0/4, Fa0/5
99   Beheer                           active
1002 fddi-default                     act/unsup
1003 token-ring-default               act/unsup
1004 fddinet-default                  act/unsup
1005 trnet-default                    act/unsup
```

Lees zo:

- Alle poorten die in `Ports` staan, zijn aan dat VLAN gekoppeld.
- `Status active` betekent dat het VLAN bestaat en gebruikt kan worden.
- `Status act/unsup` komt bij de oude standaard-VLAN's 1002-1005 voor. Die laat je staan.
- Een VLAN zonder poorten (zoals VLAN 99 hierboven) is wel actief, maar heeft alleen de SVI of de trunk.

## Stap-voor-stap lab (Packet Tracer)

1. Zet een switch (2960) met vier pc's. Verbind pc1 en pc2 op Fa0/1 en Fa0/2, pc3 en pc4 op Fa0/3 en Fa0/4.
2. Maak VLAN 10 (Docenten) en VLAN 20 (Studenten) aan.
3. Zet Fa0/1 en Fa0/2 op access VLAN 10. Zet Fa0/3 en Fa0/4 op access VLAN 20.
4. Geef de pc's IP-adressen in het zelfde subnet: pc1 en pc2 `192.168.10.x/24`, pc3 en pc4 `192.168.20.x/24`.
5. Ping van pc1 naar pc2 (moet werken). Ping van pc1 naar pc3 (moet niet werken: andere VLAN, zonder router).
6. Zet Fa0/2 terug op VLAN 1 en kijk wat er gebeurt met de ping van pc1 naar pc2.

## Veelgemaakte fouten

- **Poort in het verkeerde VLAN.** De pc zit in VLAN 1 terwijl je dacht dat hij in VLAN 10 zat. Controleer `show vlan brief`.
- **VLAN bestaat niet op de tweede switch.** Een VLAN dat je op SW1 maakt, bestaat niet automatisch op SW2. Maak het daar ook, of gebruik VTP (zie [studievertraging-vtp](studievertraging-vtp)).
- **Vergeten `switchport mode access`.** De poort onderhandelt mogelijk over een trunk, met onverwacht gedrag.
- **Beheer-IP op een VLAN waar je zelf niet in zit.** Je PC zit op VLAN 10, je switch-IP zit op VLAN 99. Je komt niet bij de switch.
- **`spanning-tree portfast` op een switch-naar-switch-poort.** Dat geeft lussen. Alleen op eindapparaten.
- **VLAN verwijderd, poorten vergeten.** Na `no vlan` zijn de poorten inactive. Dit wordt pas zichtbaar als een pc geen verbinding meer heeft.
- **VLAN 1 voor gebruikers.** Het werkt, maar het is de standaard. Gebruik een eigen VLAN.

## Samenhang met andere onderwerpen

- Access en trunk, en het verschil tussen de twee, staan in [studievertraging-access-trunking](studievertraging-access-trunking).
- VLAN's verspreiden over meerdere switches gebeurt met VTP, of handmatig. Zie [studievertraging-vtp](studievertraging-vtp).
- De basisconfiguratie van de switch, inclusief het beheer-VLAN, staat in [studievertraging-basisconfiguratie-switch](studievertraging-basisconfiguratie-switch).
- Verkeer tussen VLAN's gaat via een router of Layer 3-switch. Dat is inter-VLAN routing, een apart onderwerp.

## Checklist

- [ ] Ik maak VLAN's aan met een duidelijke naam.
- [ ] Ik zet elke gebruikerspoort op `switchport mode access` en koppel hem aan één VLAN.
- [ ] Ik gebruik `spanning-tree portfast` alleen op eindapparaten.
- [ ] Ik controleer met `show vlan brief` welke poorten in welk VLAN zitten.
- [ ] Ik maak het VLAN op alle switches waar het nodig is.
- [ ] Ik verwijder geen VLAN zonder eerst de poorten te controleren.
