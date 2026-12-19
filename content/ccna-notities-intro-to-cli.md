---
id: ccna-notitie-intro-to-cli
title: Inleiding tot de Cisco CLI
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert verbinden met een Cisco-apparaat via de console, werken met User EXEC, Privileged EXEC en Global Configuration, wachtwoorden instellen en de configuratie opslaan.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: beginner
tech: [Cisco IOS, CLI, enable secret, running-config]
tags: [ccna, cursusnotities, CLI, Cisco IOS, console, enable secret, running-config, startup-config, password-encryption]
wp: [B1-K2-W2]
related: [ccna-notitie-ethernet-lan-switching-part2, ccna-notitie-ipv4-addressing-part2, ccna-notitie-ssh, ccna-notitie-switch-interfaces]
rights: Privileged EXEC (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Cisco-apparaten configureer je via de **CLI** (Command-line Interface). Je leert hoe je verbinding maakt, door de modi navigeert, wachtwoorden instelt en de configuratie opslaat.

Een **GUI** is daarentegen een Graphical User Interface.

## Verbinden met een Cisco-apparaat

Bij de eerste configuratie van een apparaat moet je verbinden via de **console poort**.

- Gebruik een **rollover-kabel** (DB9-serieel naar RJ-45) of een DB9-serieel naar USB-kabel.
- Je gebruikt een **terminal emulator** (bijvoorbeeld PuTTY) en verbindt via "Serial" met de standaardinstellingen.

### Standaardinstellingen van Cisco

| Instelling | Waarde |
| --- | --- |
| Speed (baud) | 9600 bits/seconde |
| Data bits | 8 |
| Stop bits | 1 (verstuurd na de 8 databits) |
| Parity | None |
| Flow control | None |

## Modi van de CLI

### User EXEC-modus

Bij de eerste keer inloggen kom je standaard in **User EXEC**-modus (ook "User Mode"). De prompt ziet er zo uit:

```text
Router>
```

- User EXEC is sterk beperkt.
- Je kunt sommige dingen bekijken, maar **geen** wijzigingen aan de configuratie maken.

Met het commando `enable` ga je naar Privileged EXEC.

### Privileged EXEC-modus

```text
Router#
```

- Geeft volledige toegang om de configuratie van het apparaat te bekijken, het apparaat te herstarten enzovoort.
- Je kunt hier de configuratie niet wijzigen, maar wel bijvoorbeeld de tijd op het apparaat aanpassen en het configuratiebestand opslaan.

### Hulp en aanvullen

- Gebruik het vraagteken `?` om in elke modus de beschikbare commando's te zien. Combineer `?` met een letter of een deel van een commando om alle commando's met die letters te zien.
- Gebruik de **TAB**-toets om een gedeeltelijk ingevoerd commando aan te vullen, als het commando bestaat.

### Global Configuration-modus

Gebruik in Privileged EXEC het commando `configure terminal` (of `conf t`):

```cisco
Router# configure terminal
Router(config)#
```

De prompt verandert. Met `exit` ga je terug naar Privileged EXEC.

## Wachtwoorden instellen

### enable password

```cisco
Router(config)# enable password <wachtwoord>
```

- Wachtwoorden zijn hoofdlettergevoelig.
- Dit wachtwoord staat in leesbare tekst in het configuratiebestand, tenzij je `service password-encryption` gebruikt.

> [!INFO] Het wachtwoord is bedoeld voor toegang tot Privileged EXEC vanuit User EXEC.

### service password-encryption

Dit commando versleutelt wachtwoorden die als leesbare tekst in de configuratie staan, met eenvoudige versleuteling:

```cisco
Router(config)# service password-encryption
```

Als je `service password-encryption` **inschakelt**:

- Bestaande wachtwoorden worden versleuteld.
- Toekomstige wachtwoorden worden versleuteld.
- Het `enable secret` wordt niet beïnvloed.

Als je het **uitschakelt** (met `no`):

- Bestaande wachtwoorden worden **niet** weer ontsleuteld.
- Toekomstige wachtwoorden worden niet versleuteld.
- Het `enable secret` wordt niet beïnvloed.

### enable secret

```cisco
Router(config)# enable secret <wachtwoord>
```

- Dit stelt het wachtwoord voor Privileged EXEC in.
- `enable secret` is **altijd** versleuteld (type 5).
- Zodra je `enable secret` gebruikt, overschrijft dat `enable password`.

### Type 7 en type 5

- Het getal **7** bij een wachtwoord in de configuratie staat voor Cisco's eigen, zwakke versleuteling. Die is vrij eenvoudig te kraken.
- Het getal **5** staat voor MD5-hashing. Ook die is te kraken, maar is veel sterker.
- Gebruik voor sterkere bescherming dus `enable secret`.

Zodra je `service password-encryption` inschakelt, staat het wachtwoord niet meer in leesbare tekst in de configuratie.

## Een commando ongedaan maken

Gebruik het sleutelwoord `no` om een ingevoerd commando te annuleren of te verwijderen:

```cisco
Router(config)# no service password-encryption
```

Gevolg hiervan:

- Bestaande wachtwoorden worden niet ontsleuteld (blijven zoals ze zijn).
- Toekomstige wachtwoorden worden niet versleuteld.
- Het `enable secret` wordt niet beïnvloed.

## Running-config en startup-config

Er staan twee configuratiebestanden tegelijk op het apparaat.

| Bestand | Betekenis |
| --- | --- |
| Running-config | De huidige, **actieve** configuratie. Elk commando dat je invoert, wijzigt de actieve configuratie. |
| Startup-config | De configuratie die wordt geladen bij een **herstart** van het apparaat. |

Bekijken in Privileged EXEC:

```cisco
Router# show running-config
Router# show startup-config
```

### Configuratie opslaan

Je kunt de running-config op drie manieren opslaan:

```cisco
Router# write
Router# write memory
Router# copy running-config startup-config
```

Voorbeelduitvoer:

```text
Router# write
Building configuration...
[OK]

Router# copy running-config startup-config
Destination filename [startup-config]?
Building configuration...
[OK]
```

## Wachtwoorden versleutelen - samengevat

```cisco
Router# conf t
Router(config)# service password-encryption
```

- Alle bestaande wachtwoorden worden versleuteld.
- Toekomstige wachtwoorden worden ook versleuteld.
- `enable secret` blijft ongewijzigd (is altijd versleuteld).

## Onthoud

- Eerste configuratie gaat via de console poort, met een terminal emulator op 9600 baud, 8 databits, 1 stopbit, geen parity en geen flow control.
- User EXEC (`>`) is beperkt. `enable` brengt je naar Privileged EXEC (`#`). `configure terminal` brengt je naar Global Configuration (`(config)#`).
- `?` toont hulp, TAB vult aan, `no` maakt een commando ongedaan.
- `enable secret` is altijd versleuteld (type 5, MD5) en wint van `enable password`. Type 7 is zwak.
- `service password-encryption` versleutelt bestaande en nieuwe wachtwoorden. Uitschakelen ontsleutelt niets.
- Running-config is actief, startup-config wordt bij herstart geladen. Opslaan met `write`, `write memory` of `copy running-config startup-config`.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 4: Introductie tot de CLI, uitleg](https://www.youtube.com/watch?v=IYbtai7Nu2g)
- [Dag 4: lab, basisbeveiliging van apparaten](https://www.youtube.com/watch?v=SDocmq1c05s)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
