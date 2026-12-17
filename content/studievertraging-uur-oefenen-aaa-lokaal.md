---
id: studievertraging-oefenen-aaa-lokaal
title: Onderwerp 39 oefenen (Lokale AAA en SSH): Persoonlijke accounts en SSH-login in eenvoudige taal
category: studievertraging-uur
subcategory: Beheer
description: Leer in simpele taal hoe je persoonlijke accounts met versleutelde wachtwoorden aanmaakt en veilig op afstand inlogt op een Cisco-router met SSH versie 2.
kind: procedure
platform: Cisco IOS op routers en switches (Packet Tracer)
version: Cisco IOS 15.x, SSHv2
difficulty: gemiddeld
tech: [SSH, AAA, Cisco IOS, VTY, RSA, Packet Tracer]
tags: [studieplan, studievertraging, oefenen, ssh, aaa, login local, username, secret, rsa, vty, beheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-aaa-lokaal-username-privilege, cisco-ssh-inschakelen-stap-voor-stap, cisco-ssh-aaa-tacacs-radius-beheer, cisco-line-vty-console-beveiligen]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een kantoorgebouw voor met een kluis waarin de netwerkapparatuur staat. Vroeger hing er naast de deur één briefje met een pincode voor alle beheerders samen. Dat geeft twee problemen: je weet nooit **wie** er binnen is geweest als er iets stukgaat, en zodra één collega weggaat moet je de code voor iedereen aanpassen.

Daarom werk je met **persoonlijke sleutelkaarten in plaats van één gedeeld wachtwoord**. Iedere beheerder krijgt een eigen gebruikersnaam en wachtwoord op het apparaat. Dat zijn **lokale gebruikers** (de basis van lokale AAA: *Authentication*, *Authorization*, *Accounting*). Gaat een collega weg? Dan trek je alleen die ene sleutelkaart in.

Daarnaast wil je niet dat iemand meeleest op het netwerk. Het oude **Telnet** stuurt je wachtwoord als gewone leesbare tekst over de lijn, alsof je de pincode door de gang roept. **SSH (Secure Shell)** doet hetzelfde werk, maar verpakt alles in een versleutelde envelop. Wie afluistert, ziet alleen onleesbare tekens.

> [!INFO] In dit onderwerp combineer je beide: elke beheerder krijgt een eigen account met `username ... secret`, en de router laat op afstand alleen versleutelde **SSH versie 2** toe.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Lokale database** | De gebruikerslijst die op de router of switch zelf staat. |
| **`username ... secret`** | Maakt een persoonlijk account aan en slaat het wachtwoord versleuteld (gehasht) op. |
| **`login local`** | Vertelt de inlogdeur (VTY) dat hij gebruikers moet controleren in de lokale database. |
| **VTY-lijnen (`line vty 0 4`)** | De digitale achterdeuren waarmee je via het netwerk op afstand inlogt. |
| **`ip domain-name`** | De achternaam van het apparaat (bijv. `lab.local`), verplicht om een RSA-sleutel te maken. |
| **RSA-sleutelpaar** | Het wiskundige slot (`crypto key generate rsa`) waarmee SSH de verbinding versleutelt. |
| **`transport input ssh`** | Laat op de VTY-lijnen alleen SSH toe en blokkeert onveilige Telnet-verbindingen. |
| **`ip ssh version 2`** | Dwingt het veiligere SSH versie 2 af in plaats van het verouderde SSH versie 1. |

> [!TIP] Gebruik altijd `secret` en liever nooit `password`. Met `secret` slaat Cisco IOS het wachtwoord als sterke hash op in de configuratie.

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw deze opstelling:

- **R1**: Cisco **2911**-router (of 1941-router).
- **PC1**: een gewone pc (beheerwerkstation).
- **Kabel**: verbind `GigabitEthernet0/0` van **R1** met `FastEthernet0` van **PC1** via een **Copper Cross-Over**-kabel (of zet er een 2960-switch tussen met rechte kabels).

| Apparaat | Interface | IP-adres | Subnetmasker | Default gateway |
|---|---|---|---|---|
| **R1** | `GigabitEthernet0/0` | `192.168.10.1` | `255.255.255.0` | - |
| **PC1** | `FastEthernet0` | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |

Stel op **PC1** eerst het IP-adres, subnetmasker en de default gateway in via *Desktop -> IP Configuration*.

### Oefening 1: Basis instellen en persoonlijke accounts maken

We geven R1 een naam en IP-adres en maken twee sleutelkaarten: **beheer** (direct beheerder via `privilege 15`) en **gebruiker** (gewone inlogger).

**Stap 1: Geef R1 een naam, een IP-adres en een enable-wachtwoord**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# enable secret WelkomAdmin123
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# exit
```

**Stap 2: Maak twee lokale gebruikers aan en zet `login local` op de VTY-lijnen**

```cisco change
R1(config)# username beheer privilege 15 secret SleutelBeheer!23
R1(config)# username gebruiker secret SleutelGebruiker!23
R1(config)# line vty 0 4
R1(config-line)# login local
R1(config-line)# end
```

**Stap 3: Controleer je gebruikers en de bereikbaarheid**

```cisco safe
R1# show running-config | include username
R1# ping 192.168.10.10
```

Je ziet bij `show running-config | include username` dat de wachtwoorden van `beheer` en `gebruiker` onleesbare hashes zijn (type `5` of `9`). De ping naar PC1 moet slagen (`!!!!!`).

***

### Oefening 2: SSH versie 2 inschakelen en Telnet dichtzetten

Nu zetten we het versleutelde slot op R1 met een **domeinnaam**, een **RSA-sleutel**, **SSH versie 2** en `transport input ssh`.

**Stap 1: Stel het domein in en maak de RSA-sleutel aan**

```cisco change
R1# configure terminal
R1(config)# ip domain-name lab.local
R1(config)# crypto key generate rsa
```

Bij `How many bits in the modulus [512]:` typ je **`1024`** en druk je op Enter. Voor SSH versie 2 is minimaal 768 bits verplicht; 1024 of 2048 bits is gebruikelijk.

**Stap 2: Dwing SSH versie 2 af en blokkeer Telnet**

```cisco change
R1(config)# ip ssh version 2
R1(config)# line vty 0 4
R1(config-line)# transport input ssh
R1(config-line)# end
```

**Stap 3: Controleer op R1 of SSH versie 2 actief is**

```cisco safe
R1# show ip ssh
```

```text output
SSH Enabled - version 2.0
Authentication timeout: 120 secs; Authentication retries: 3
```

**Stap 4: Log vanaf PC1 via SSH in als `beheer`**

Open op **PC1** *Desktop -> Command Prompt* en typ:

```cmd safe
ssh -l beheer 192.168.10.1
```

Typ `SleutelBeheer!23` (je ziet geen sterretjes). Omdat `beheer` `privilege 15` heeft, kom je direct op `R1#`.

> [!LET OP] In Packet Tracer werkt `ssh beheer@192.168.10.1` vaak niet in de PC-terminal. Gebruik daar altijd `ssh -l <gebruikersnaam> <ip-adres>`.

Kijk op de console van R1 (terwijl PC1 is ingelogd) wie er binnen is:

```cisco safe
R1# show ssh
```

```text output
Connection Version Mode Encryption  Hmac         State                 Username
0          2.0     IN   aes128-cbc  hmac-sha1    Session started       beheer
0          2.0     OUT  aes128-cbc  hmac-sha1    Session started       beheer
```

Je ziet direct versie `2.0`, de versleuteling én gebruiker `beheer`.

***

### Oefening 3: Verschil in rechten testen en één sleutelkaart intrekken

Eerst loggen we in als `gebruiker`, daarna trekken we haar account in terwijl `beheer` blijft werken.

**Stap 1: Log uit als `beheer` (`exit`) en log in als `gebruiker`**

```cmd safe
ssh -l gebruiker 192.168.10.1
```

Na `SleutelGebruiker!23` kom je op `R1>` in plaats van `R1#`. Gebruiker moet eerst `enable` typen om wijzigingen te mogen doen. Typ `exit` om uit te loggen.

**Stap 2: Verwijder alleen `gebruiker` op R1**

```cisco change
R1# configure terminal
R1(config)# no username gebruiker
R1(config)# end
```

**Stap 3: Test op PC1 beide accounts**

Met `ssh -l gebruiker 192.168.10.1` weigert R1 nu de toegang. Met `ssh -l beheer 192.168.10.1` komt Beheer nog steeds binnen.

## Mini-fout-experiment: wat als je `login` typt in plaats van `login local`?

Leer een veelgemaakte fout herkennen door hem zelf te veroorzaken en op te lossen.

1. Verander op R1 de inlogregel tijdelijk naar alleen `login`:

```cisco change
R1# configure terminal
R1(config)# line vty 0 4
R1(config-line)# login
R1(config-line)# end
```

2. Probeer vanaf **PC1** in te loggen met `ssh -l beheer 192.168.10.1`. Omdat er geen apart VTY-wachtwoord staat en R1 niet meer in de lokale database kijkt, wordt de verbinding geweigerd of direct verbroken.
3. Herstel de fout meteen weer:

```cisco change
R1# configure terminal
R1(config)# line vty 0 4
R1(config-line)# login local
R1(config-line)# end
```

Onthoud: `username ... secret` alleen is nooit genoeg. Zonder `login local` op de VTY-lijnen gebruikt de router die accounts niet.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst uit je hoofd te beantwoorden.

1. Waarom zijn persoonlijke accounts (`username ... secret`) beter dan één gedeeld VTY-wachtwoord?
2. Welke twee instellingen zijn verplicht voordat `crypto key generate rsa` werkt?
3. Waarom mag de RSA-sleutel niet op `512` bits blijven staan voor `ip ssh version 2`?
4. Wat doet `transport input ssh` op `line vty 0 4` met Telnet-verbindingen?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Je ziet **wie** inlogt (`show ssh`) en kunt één account intrekken zonder de rest te raken. |
| **Vraag 2** | Een eigen **hostname** (niet `Router`/`Switch`) en een **domeinnaam** via `ip domain-name`. |
| **Vraag 3** | SSH versie 2 vereist op Cisco IOS minimaal **768 bits** (in de praktijk `1024` of `2048` bits). |
| **Vraag 4** | **Telnet wordt geblokkeerd**; alleen versleutelde SSH-verbindingen mogen binnen. |

## Wat doe je als het niet werkt?

Lukt inloggen met SSH vanaf PC1 niet? Loop deze top 3 beginnersfouten langs:

1. **Geen hostname of domeinnaam ingesteld.** Zonder eigen `hostname` en `ip domain-name` maakt `crypto key generate rsa` geen sleutel. Controleer met `show running-config | include hostname|domain-name`.
2. **`login local` of `transport input ssh` ontbreekt op VTY.** Controleer met `show running-config | section line vty` of beide regels echt onder `line vty 0 4` staan.
3. **Geen basisverbinding of verkeerde SSH-opdracht.** Test eerst met `ping 192.168.10.1`. Gebruik in Packet Tracer op PC1 altijd `ssh -l beheer 192.168.10.1` en check op R1 met `show ip ssh` of versie `2.0` actief is.

> [!TIP] Test of Telnet echt dicht staat met `telnet 192.168.10.1` op PC1. Zie je `Connection refused by remote host`, dan doet `transport input ssh` zijn werk.

## Aftekenlijst (klaar met Onderwerp 39?)

Kun je alle vakjes eerlijk afvinken? Dan beheers je lokale gebruikers en SSH op Cisco IOS!

- [ ] Ik kan uitleggen waarom persoonlijke accounts beter zijn dan één gedeeld wachtwoord.
- [ ] Ik ken het verschil tussen Telnet (onversleuteld) en SSH (versleuteld).
- [ ] Ik kan accounts maken met `username ... secret` en activeren met `login local`.
- [ ] Ik kan een domeinnaam, RSA-sleutel (minstens 1024 bits) en `ip ssh version 2` instellen.
- [ ] Ik kan Telnet blokkeren met `transport input ssh` en inloggen vanaf PC1 met `ssh -l`.
- [ ] Ik kan met `show ip ssh` en `show ssh` controleren of SSH werkt en wie is ingelogd.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Uitgebreide uitleg: [Lokale AAA, username en privilege](cisco-aaa-lokaal-username-privilege)
- Stappenplan voor de praktijk: [SSH inschakelen stap voor stap](cisco-ssh-inschakelen-stap-voor-stap)
- Centrale AAA (TACACS+ en RADIUS): [SSH, AAA, TACACS+ en RADIUS beheer](cisco-ssh-aaa-tacacs-radius-beheer)
