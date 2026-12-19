---
id: ccna-notitie-ssh
title: "SSH (Secure Shell) en Telnet voor beheer op afstand"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe je de console beveiligt, een switch een beheer-IP geeft en Telnet vervangt door het veilige SSH, inclusief RSA-sleutels en VTY-line-configuratie.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [SSH, Telnet, RSA, VTY, SVI]
tags: [ccna, cursusnotities, ssh, telnet, rsa, vty, console, beheer op afstand, remote access, encryptie]
wp: [B1-K2-W1]
related: [ccna-notitie-intro-to-cli, ccna-notitie-syslog, ccna-notitie-security-fundamentals, ccna-notitie-switch-interfaces]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Om een Cisco-apparaat te beheren heb je toegang tot de CLI nodig. Lokaal kan dat via de console-poort, op afstand via Telnet of SSH. Telnet stuurt alles onversleuteld, SSH is de veilige opvolger.

## Console-poortbeveiliging

- Standaard is er **geen wachtwoord** nodig om via de console-poort in de CLI van een Cisco IOS-apparaat te komen.
- Je kunt een wachtwoord instellen op de console line. Een gebruiker moet dan een wachtwoord invoeren om de CLI te bereiken.

```cisco
R1(config)# line console 0
R1(config-line)# password cisco
R1(config-line)# login
```

- Als alternatief laat je de console line gebruikers inloggen met een van de op het apparaat geconfigureerde gebruikersnamen:

```cisco
R1(config)# username jeremy secret wachtwoord123
R1(config)# line console 0
R1(config-line)# login local
```

## Beheer-IP op een Layer 2-switch

- Layer 2-switches routeren geen packets en bouwen geen routing table op. Ze zijn niet IP-routing-aware.
- Je kunt wel een IP-adres toewijzen aan een **SVI** (Switch Virtual Interface), zodat je op afstand (Telnet of SSH) de CLI van de switch kunt bereiken.

```cisco
SW1(config)# interface vlan 1
SW1(config-if)# ip address 192.168.1.11 255.255.255.0
SW1(config-if)# no shutdown
SW1(config-if)# exit
SW1(config)# ip default-gateway 192.168.1.1
```

## Telnet

- Telnet (Teletype Network) is een protocol om de CLI van een andere host op afstand te bereiken.
- Ontwikkeld in 1969.
- Grotendeels vervangen door SSH, dat veiliger is.
- Telnet verstuurt data in **platte tekst**. Er is **geen encryptie**.

> [!INFO] Telnet-servers luisteren op **TCP-poort 23**.

Een basisconfiguratie van Telnet op de VTY lines:

```cisco
R1(config)# line vty 0 15
R1(config-line)# password cisco
R1(config-line)# login
```

### Telnet controleren

De bron toont de verificatie als afbeelding. Je kunt de VTY-instellingen en actieve sessies bekijken met bijvoorbeeld:

```cisco
R1# show running-config | section line vty
R1# show users
```

## SSH

- SSH (Secure Shell) is ontwikkeld in 1995 om minder veilige protocollen zoals Telnet te vervangen.
- SSHv2, een grote herziening van SSHv1, kwam uit in 2006.
- Ondersteunt een apparaat zowel v1 als v2, dan zegt men dat het "versie 1.99" draait.
- SSH biedt beveiligingsfuncties zoals **data-encryptie** en **authenticatie**.

### SSH-ondersteuning controleren

Controleer eerst of de IOS-image SSH ondersteunt:

```cisco
R1# show ip ssh
```

Staat daar bijvoorbeeld `SSH Disabled - version 1.99`, dan wordt SSH ondersteund maar is het nog niet geactiveerd. Zie je "Unknown" of een melding dat het commando niet bestaat, dan ondersteunt het image geen SSH.

### RSA-sleutels

Om SSH in te schakelen moet je eerst een **RSA public/private-sleutelpaar** genereren. De sleutels worden gebruikt voor versleuteling en ontsleuteling van data, authenticatie, enzovoort.

Voor het genereren zijn een hostname en domeinnaam nodig:

```cisco
R1(config)# hostname R1
R1(config)# ip domain name example.com
R1(config)# crypto key generate rsa
```

Bij de vraag naar de modulus kies je een grootte, bijvoorbeeld 2048 bits (voor SSHv2 minimaal 768).

### VTY lines

Configureer daarna de VTY lines voor SSH:

```cisco
R1(config)# username jeremy secret wachtwoord123
R1(config)# line vty 0 15
R1(config-line)# login local
R1(config-line)# transport input ssh
R1(config-line)# exit
R1(config)# ip ssh version 2
```

- `login local` laat gebruikers inloggen met een lokale gebruikersnaam.
- `transport input ssh` staat alleen SSH toe en blokkeert Telnet.
- `ip ssh version 2` dwingt SSHv2 af.

> [!TIP] Een `crypto key generate rsa` is verplicht. Zonder sleutelpaar werkt SSH niet.

## Samenvatting SSH-configuratie

De stappen op een rij:

1. Geef het apparaat een hostname en een domeinnaam.
2. Genereer de RSA-sleutels met `crypto key generate rsa`.
3. Maak lokale gebruikers aan met `username ... secret ...`.
4. Stel de VTY lines in met `login local` en `transport input ssh`.
5. Zorg dat een switch een beheer-IP heeft op een SVI en een default gateway.

## Onthoud

- Console-toegang heeft standaard geen wachtwoord; stel er een in of gebruik `login local`.
- Een Layer 2-switch krijgt een beheer-IP op een SVI.
- Telnet (1969): platte tekst, TCP 23, onveilig.
- SSH (1995, SSHv2 in 2006): versleuteld, met authenticatie; SSH-server luistert op TCP 22.
- Voor SSH heb je een RSA-sleutelpaar nodig.
- `transport input ssh` op de VTY lines blokkeert Telnet.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 42: SSH, uitleg](https://www.youtube.com/watch?v=AvgYqI2qSD4)
- [Dag 42: lab, SSH](https://www.youtube.com/watch?v=QnHq7iCOtTc)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
