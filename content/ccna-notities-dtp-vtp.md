---
id: ccna-notitie-dtp-vtp
title: DTP en VTP - trunk-onderhandeling en VLAN-synchronisatie
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe DTP trunks en access ports automatisch onderhandelt, hoe je het uitschakelt en hoe VTP (server, client, transparent) VLAN-databases tussen switches synchroniseert.
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [DTP, VTP, trunk, VLAN-database, revision number]
tags: [ccna, cursusnotities, dtp, vtp, dynamic desirable, dynamic auto, trunk, vlan database, switchport nonegotiate]
wp: [B1-K2-W1]
related: [ccna-notitie-vlan-part2, ccna-notitie-vlan-part3, ccna-notitie-vlan-part1, ccna-notitie-security-fundamentals]
rights: Privileged EXEC (enable) en global configuration
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

DTP (Dynamic Trunking Protocol) laat switches automatisch onderhandelen of een poort een access port of trunk port wordt. VTP (VLAN Trunking Protocol) synchroniseert VLANs tussen switches. In de cursus staat dit onderwerp als "niet in de syllabus".

## DTP (Dynamic Trunking Protocol)

DTP is een protocol waarmee switches de status van hun switchports kunnen onderhandelen, zonder handmatige configuratie, om te worden:

- access ports
- trunk ports

DTP staat standaard **ingeschakeld** op alle Cisco-switchinterfaces.

Tot nu toe stelden we switchports handmatig in met:

```cisco
SW1(config-if)# switchport mode access
SW1(config-if)# switchport mode trunk
```

> [!TIP] `show interfaces <interface-id> switchport` toont de instellingen van een switchport.

Om beveiligingsredenen wordt **handmatige configuratie** aanbevolen. DTP hoort op ALLE switchports te worden uitgeschakeld.

### Dynamic desirable

- Deze modus probeert actief een trunk te vormen met andere Cisco-switches.
- Er komt een trunk als de andere switchpoort in een van deze modi staat:
  - `switchport mode trunk`
  - `switchport mode dynamic desirable`
  - `switchport mode dynamic auto`
- Maar... als de andere interface op "static access" (access mode) staat, wordt het GEEN trunk maar een access port.

### Dynamic auto

- Deze modus probeert NIET actief een trunk te vormen.
- Er komt alleen een trunk als de aangesloten switch actief probeert een trunk te vormen.
- Er komt een trunk met een switchpoort in deze modi:
  - `switchport mode trunk`
  - `switchport mode dynamic desirable`

### Overzicht van combinaties

| Modus | dynamic desirable | dynamic auto | trunk | access |
|-------|-------------------|--------------|-------|--------|
| **dynamic desirable** | Trunk | Trunk | Trunk | Access |
| **dynamic auto** | Trunk | Access | Trunk | Access |
| **trunk** | Trunk | Trunk | Trunk | Mismatch |
| **access** | Access | Access | Mismatch | Access |

Een verbinding tussen trunk en access werkt in een **mismatched mode**. Deze configuratie werkt NIET en hoort een foutmelding te geven. Het verkeer werkt niet.

### DTP vormt geen trunk met...

- een router
- een pc
- enzovoort

De switchpoort staat dan alleen in access mode.

### Standaardmodus

| Switchtype | Standaard administratieve modus |
|------------|---------------------------------|
| Oude switches | `switchport mode dynamic desirable` |
| Nieuwere switches | `switchport mode dynamic auto` |

### DTP-onderhandeling uitschakelen op een interface

```cisco
SW1(config-if)# switchport mode access
```

of, als de poort een trunk is:

```cisco
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport nonegotiate
```

> [!LET OP] Het is een beveiligingsaanbeveling om DTP op alle switchports uit te schakelen en ze handmatig als access of trunk in te stellen.

### Encapsulation

Switches die zowel 802.1Q als ISL ondersteunen, kunnen via DTP de trunk-encapsulation onderhandelen. Onderhandeling staat standaard aan.

```cisco
SW1(config-if)# switchport trunk encapsulation negotiate
```

- ISL heeft de voorkeur boven 802.1Q. Als BEIDE switches ISL ondersteunen, wordt ISL gekozen.
- DTP-frames worden verstuurd in:
  - VLAN 1 bij ISL
  - het native VLAN bij 802.1Q (het standaard native VLAN is VLAN 1)

## VTP (VLAN Trunking Protocol)

In Privileged EXEC mode:

```cisco
SW1# show vtp status
```

- Een protocol om VLANs te configureren op een centrale switch, een server waarmee andere switches synchroniseren (automatische configuratie door verbinding).
- Andere switches (VTP-clients) synchroniseren hun VLAN-database met de server.
- Ontworpen voor grote netwerken met veel VLANs (minder handmatige configuratie).
- Wordt zelden gebruikt. Het wordt aanbevolen het NIET te gebruiken.

### VTP-versies

| Versie | Eigenschappen |
|--------|---------------|
| v1 | Ondersteunt het extended VLAN-bereik 1006-4094 NIET |
| v2 | Ondersteunt het extended VLAN-bereik 1006-4094 NIET; ondersteunt Token Ring VLANs, verder vergelijkbaar met v1 |
| v3 | Ondersteunt het extended VLAN-bereik 1006-4094; clients slaan de VLAN-database op in NVRAM |

### VTP-modi

Er zijn **drie VTP-modi**: server, client en transparent. Cisco-switches draaien standaard in VTP-servermodus.

| Eigenschap | Server | Client | Transparent |
|------------|--------|--------|-------------|
| VLANs toevoegen/wijzigen/verwijderen | Ja | Nee | Ja (alleen lokaal) |
| VLAN-database in NVRAM | Ja | Nee (v3-clients wel) | Ja |
| Synchroniseert met VTP-domein | Ja | Ja | Nee |
| Adverteert eigen VLAN-database | Ja | Ja | Nee |
| Stuurt advertenties door | Ja | Ja | Ja |

### VTP-servers

- Kunnen VLANs toevoegen, wijzigen en verwijderen.
- Slaan de VLAN-database op in NVRAM.
- Verhogen het revision number elke keer dat een VLAN wordt toegevoegd, gewijzigd of verwijderd.
- Adverteren de **nieuwste versie** van de VLAN-database op trunk-interfaces.
- VTP-clients synchroniseren hun VLAN-database daarmee.
- **VTP-servers functioneren ook als VTP-clients.** Een VTP-server synchroniseert dus met een andere VTP-server met een hoger revision number.

> [!LET OP] Een gevaar van VTP: sluit je een oude switch met een hoger revision number aan op het netwerk (en komt de VTP-domeinnaam overeen), dan synchroniseren alle switches in het domein hun VLAN-database met die switch.

### VTP-clients

```cisco
SW1(config)# vtp mode client
```

- Kunnen geen VLANs toevoegen, wijzigen of verwijderen.
- Slaan de VLAN-database NIET op in NVRAM (**VTP v3-clients wel**).
- Synchroniseren hun VLAN-database met de server met het hoogste revision number in hun VTP-domein.
- Adverteren hun VLAN-database en sturen VTP-advertenties door naar andere clients via trunk ports.

### VTP transparent mode

```cisco
SW1(config)# vtp mode transparent
```

- Neemt NIET deel aan het VTP-domein (synchroniseert de VLAN-database niet).
- Onderhoudt een eigen VLAN-database in NVRAM.
- Kan VLANs toevoegen, wijzigen en verwijderen.
- Adverteert niet naar andere switches.
- Stuurt VTP-advertenties door naar switches in hetzelfde domein.

## VTP-domeinen

- Als een switch zonder VTP-domein (domein NULL) een VTP-advertentie met een domeinnaam ontvangt, sluit hij zich automatisch aan bij dat VTP-domein.
- Als een switch een VTP-advertentie in hetzelfde VTP-domein ontvangt met een hoger revision number, werkt hij zijn VLAN-database bij zodat die overeenkomt.

## Revision numbers

Er zijn twee manieren om een revision number terug te zetten naar 0:

- Het VTP-domein wijzigen naar een ongebruikt domein.
- De VTP-modus wijzigen naar transparent.

## VTP-versienummer

```cisco
SW1(config)# vtp version <versienummer>
```

Het wijzigen van het versienummer forceert alle verbonden switches om te synchroniseren/bij te werken naar het laatste versienummer.

## Onthoud

- DTP onderhandelt access/trunk automatisch en staat standaard aan; schakel het uit met `switchport mode access` of `switchport nonegotiate`.
- Dynamic desirable zoekt actief een trunk, dynamic auto wacht af. Twee keer dynamic auto geeft een access port.
- Trunk tegen access is een mismatch en werkt niet.
- DTP vormt nooit een trunk met een router of pc.
- VTP synchroniseert VLAN-databases: server, client en transparent; standaard is server.
- Een hoger revision number wint, en daarom is een oude switch met een hoog revision number gevaarlijk.
- Revision number terugzetten kan door het domein te wijzigen of naar transparent te gaan.
- VTP wordt zelden gebruikt en wordt afgeraden.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 19: DTP en VTP, uitleg](https://www.youtube.com/watch?v=JtQV_0Sjszg)
- [Dag 19: lab, DTP en VTP](https://www.youtube.com/watch?v=ngTns2vF_44)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
