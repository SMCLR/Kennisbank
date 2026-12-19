---
id: ccna-notitie-ftp-and-tftp
title: "FTP en TFTP voor bestandsoverdracht en IOS-upgrades"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert de verschillen tussen FTP en TFTP, hoe poorten en verbindingen werken, wat active en passive mode zijn en hoe je bestanden kopieert naar en van een Cisco-apparaat.
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [FTP, TFTP, UDP 69, TCP 20/21, IOS]
tags: [ccna, cursusnotities, ftp, tftp, bestandsoverdracht, ios upgrade, active mode, passive mode, sftp, ftps, flash]
wp: [B1-K2-W1]
related: [ccna-notitie-tcp-and-udp, ccna-notitie-ssh, ccna-notitie-intro-to-cli, ccna-notitie-dhcp]
rights: Privileged EXEC (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

FTP (File Transfer Protocol) en TFTP (Trivial File Transfer Protocol) zijn industriestandaard protocollen om bestanden over een netwerk over te dragen. Beide werken volgens het client-servermodel:

- Clients kunnen bestanden **van** een server kopiëren.
- Clients kunnen bestanden **naar** een server kopiëren.

Voor een netwerkengineer is het meest voorkomende gebruik het **upgraden van het besturingssysteem** van een netwerkapparaat. Je downloadt de nieuwere IOS-versie van een server en start het apparaat opnieuw op met de nieuwe IOS-image.

## TFTP

- Voor het eerst gestandaardiseerd in 1981.
- "Trivial" omdat het eenvoudig is en slechts basisfuncties heeft ten opzichte van FTP. Een client kan alleen bestanden naar of van een server kopiëren.
- Het kwam uit na FTP maar is geen vervanger. Het is een extra hulpmiddel voor als lichte eenvoud belangrijker is dan functionaliteit.
- **Geen authenticatie** (gebruikersnaam en wachtwoord), dus servers reageren op alle verzoeken.
- **Geen encryptie**. Alle data gaat in platte tekst.
- Het best te gebruiken in een gecontroleerde omgeving om kleine bestanden snel over te dragen.
- TFTP-servers luisteren op **UDP-poort 69**.
- UDP is connectionless en biedt zelf geen betrouwbaarheid met hertransmissies. TFTP heeft vergelijkbare functies echter in het protocol zelf ingebouwd.

### Betrouwbaarheid in TFTP

- Elk TFTP-databericht wordt bevestigd (acknowledged).
  - Verstuurt de client een bestand naar de server, dan stuurt de server ACK-berichten.
  - Verstuurt de server een bestand naar de client, dan stuurt de client ACK-berichten.
- Er worden timers gebruikt. Komt een verwacht bericht niet op tijd binnen, dan stuurt het wachtende apparaat zijn vorige bericht opnieuw.

### TFTP-"verbindingen"

De bron toont een schema van de berichtenuitwisseling. In grote lijnen: de client stuurt een leesverzoek of schrijfverzoek, waarna de data in genummerde blokken wordt verstuurd en elk blok een ACK krijgt.

### TFTP TID (niet nodig voor de CCNA-certificering)

- Bij het eerste bericht van de client naar de server is de bestemmingspoort UDP 69 en de bronpoort een willekeurige ephemeral poort.
- Die "willekeurige poort" heet een **Transfer Identifier (TID)** en identificeert de gegevensoverdracht.
- De server kiest ook een willekeurige TID als bronpoort voor zijn antwoord, dus niet UDP 69.
- Bij het volgende bericht van de client is de bestemmingspoort de TID van de server, niet UDP 69.

> [!INFO] UDP-poort 69 wordt alleen gebruikt bij het eerste verzoekbericht.

## FTP

- Voor het eerst gestandaardiseerd in 1971.
- Gebruikt **TCP-poorten 20 en 21**.
- Gebruikersnamen en wachtwoorden worden gebruikt voor authenticatie, maar er is **geen encryptie**.
- Voor meer veiligheid kun je **FTPS** (FTP over SSL/TLS, een upgrade van FTP) gebruiken.
- **SFTP** (SSH File Transfer Protocol) is een ander, nieuw protocol voor meer veiligheid.
- FTP is complexer dan TFTP. Clients kunnen niet alleen bestanden overdragen maar ook:
  - Door mappen navigeren
  - Bestanden toevoegen en verwijderen
  - Bestanden weergeven
  - Enzovoort
- De client stuurt FTP-**commando's** naar de server om dit te doen.

### FTP-controleverbinding en dataverbinding

FTP gebruikt twee typen verbindingen:

| Verbinding | Poort | Doel |
|---|---|---|
| Control | TCP 21 | Versturen van FTP-commando's en antwoorden |
| Data | TCP 20 | Overdracht van bestanden of data; wordt per behoefte opgezet en weer afgebroken |

### Active mode

De standaardmethode voor dataverbindingen is **active mode**: de **server** start de TCP-verbinding naar de client.

### Passive mode

In **passive mode** start de **client** de dataverbinding. Dit is vaak nodig als de client achter een firewall zit, die de inkomende verbinding van de server zou kunnen blokkeren.

## FTP versus TFTP

| Eigenschap | FTP | TFTP |
|---|---|---|
| Eerste standaard | 1971 | 1981 |
| Transportprotocol | TCP (poort 20 en 21) | UDP (poort 69) |
| Authenticatie | Ja (gebruikersnaam en wachtwoord) | Nee |
| Encryptie | Nee (wel met FTPS of SFTP) | Nee |
| Functionaliteit | Mappen, bestanden toevoegen, verwijderen, weergeven | Alleen bestanden kopiëren |
| Betrouwbaarheid | Via TCP | Via ACK's en timers in het protocol |
| Complexiteit | Hoger | Laag |

## IOS-bestandssystemen

- Een bestandssysteem bepaalt hoe data wordt opgeslagen en teruggevonden.
- Bekijk het bestandssysteem van een Cisco IOS-apparaat met:

```cisco
R1# show file systems
```

De uitvoer toont onder andere de grootte, vrije ruimte, het type en de rechten van elk bestandssysteem, zoals `flash:` en `nvram:`.

## FTP en TFTP gebruiken in IOS

Bekijk de huidige IOS-versie:

```cisco
R1# show version
```

Bekijk de inhoud van flash:

```cisco
R1# show flash
```

## Bestanden kopiëren met TFTP

De bron toont de stappen als afbeeldingen. In grote lijnen:

1. Kopieer het bestand van de TFTP-server naar flash van het apparaat.

```cisco
R1# copy tftp: flash:
Address or name of remote host []? 192.168.1.100
Source filename []? c2900-universalk9-mz.SPA.155-3.M4a.bin
Destination filename [c2900-universalk9-mz.SPA.155-3.M4a.bin]?
```

2. Pas de boot-instelling aan zodat het nieuwe image wordt gebruikt.

```cisco
R1(config)# boot system flash:c2900-universalk9-mz.SPA.155-3.M4a.bin
```

3. Sla de configuratie op en herstart het apparaat.

```cisco
R1# write memory
R1# reload
```

## Bestanden kopiëren met FTP

Stap 1 verschilt: je moet eerst de gebruikersnaam en het wachtwoord voor de FTP-server instellen.

```cisco
R1(config)# ip ftp username jeremy
R1(config)# ip ftp password wachtwoord123
R1# copy ftp: flash:
```

Stap 2 en 3 zijn identiek aan TFTP hierboven.

## Onthoud

- FTP en TFTP dragen bestanden over, vooral voor IOS-upgrades.
- TFTP: UDP 69, geen authenticatie, geen encryptie, eenvoudig; betrouwbaarheid via ACK's en timers.
- FTP: TCP 21 (control) en TCP 20 (data), authenticatie maar geen encryptie.
- Veiliger alternatieven: FTPS en SFTP.
- Active mode: server start de dataverbinding. Passive mode: client start die (handig achter een firewall).
- `show file systems`, `show version` en `show flash` helpen bij voorbereiding op een upgrade.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 43: FTP en TFTP, uitleg](https://www.youtube.com/watch?v=50hcfsoBf4Q)
- [Dag 43: lab, FTP en TFTP](https://www.youtube.com/watch?v=W9PLvA2wZ28)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
