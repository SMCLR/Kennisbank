---
id: studievertraging-oefenen-wachtwoorden-banner
title: Onderwerp 38 oefenen (Wachtwoorden en banner): Sloten, time-outs en waarschuwingsborden instellen in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Beheer
description: Leer in simpele taal hoe je Cisco-apparaten op slot zet met enable secret, line console/vty, exec-timeout, wachtwoordversleuteling en een banner motd.
kind: procedure
platform: Cisco IOS op routers en switches in Packet Tracer
version: Cisco IOS 15.x / Packet Tracer
difficulty: beginner
tech: [Cisco IOS, Wachtwoorden, Banner MOTD, Console, VTY, Packet Tracer]
tags: [wachtwoorden, banner, enable secret, enable password, service password-encryption, line console, line vty, exec-timeout, banner motd, security passwords min-length, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-enable-secret-type7-wachtwoorden, cisco-line-vty-console-beveiligen, cisco-ios-banner-motd-login-exec-beheren, cisco-ios-console-vty-exec-timeout-logging-sync]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een nieuw kantoorgebouw voor zonder sloten op de deuren. Iedereen kan zo naar binnen lopen en zelfs de kluis opentrekken. Precies zo werkt een nieuwe Cisco-router of -switch uit de doos: er zit standaard **geen enkel wachtwoord** op.

Daarom zet je sloten op alle deuren. De **consolepoort** is de voordeur waar je met een kabel naast staat. De **VTY-lijnen** zijn de achterdeurtjes via het netwerk (Telnet of SSH). Met **`enable secret`** zet je een zwaar cijferslot op de directiekamer (`#`-modus). En **`exec-timeout`** is de deurdranger die de deur vanzelf op slot gooit als je even wegloopt.

Tot slot hang je bij de ingang een bordje **'Verboden toegang'**. Op Cisco heet dat een **`banner motd`**. Iedereen die inlogt ziet deze waarschuwing nog voordat er een wachtwoord wordt gevraagd.

> [!INFO] Zet nooit 'Welkom' in een banner. Een waarschuwingsbord moet duidelijk maken dat alleen bevoegde beheerders toegang hebben.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **`enable secret`** | Sterk hoofdwachtwoord voor beheermodus (`#`). Wordt direct gehasht opgeslagen (type 5). |
| **`enable password`** | Oude, zwakke variant. Staat leesbaar in de config. Als beide bestaan, wint `enable secret` altijd. |
| **`service password-encryption`** | Versleutelt gewone wachtwoorden (console/VTY) licht (type 7), tegen meekijkers op je scherm. |
| **`line console 0`** | De fysieke consolepoort op het apparaat voor je blauwe consolekabel. |
| **`line vty 0 4`** | Virtuele ingangen voor beheer via het netwerk (Telnet/SSH); 5 sessies tegelijk. |
| **`login`** | Opdracht op een lijn: vraag echt om het ingestelde wachtwoord bij het inloggen. |
| **`exec-timeout`** | Automatische uitlogtimer (minuten en seconden) bij geen toetsaanslag. |
| **`banner motd`** | *Message of the Day*: het waarschuwingsbord dat verschijnt zodra iemand verbindt. |
| **`security passwords min-length`** | Regel die te korte wachtwoorden weigert (bijvoorbeeld korter dan 10 tekens). |

> [!TIP] In productie gebruik je SSH op VTY-lijnen. Hier testen we kort met Telnet om direct je VTY-slot en banner te zien werken.

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw deze opstelling:

- Plaats router **R1** (model **2911**) en **PC1**.
- **Console-kabel** van `RS 232` op PC1 naar `Console` op R1.
- **Copper Cross-Over**-kabel van `FastEthernet0` op PC1 naar `GigabitEthernet0/0` op R1.

| Apparaat | Poort | IP-adres | Subnetmasker | Default Gateway |
|---|---|---|---|---|
| **R1** | `GigabitEthernet0/0` | `192.168.10.1` | `255.255.255.0` | n.v.t. |
| **PC1** | `FastEthernet0` | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |

Stel het IP-adres in op PC1 (**Desktop > IP Configuration**) en open daarna **Desktop > Terminal** voor de console van R1.

### Oefening 1: Minimale lengte, `enable secret` vs `enable password` en versleuteling

**Stap 1: Stel een minimale lengte van 10 tekens in en test een te kort wachtwoord**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# security passwords min-length 10
R1(config)# enable password cisco
R1(config)# enable password OudSlot1234
R1(config)# enable secret SterkSlot!234
R1(config)# end
```

Bij `enable password cisco` weigert R1 het wachtwoord met `% Password too short - must be at least 10 characters`.

> [!LET OP] `security passwords min-length` werkt in Packet Tracer op routers (zoals 2911/1941), maar niet op elke switch (zoals de 2960 in Packet Tracer). Krijg je op een switch `% Invalid input detected`, dan klopt dat.

**Stap 2: Zet `service password-encryption` aan en vergelijk beide regels**

```cisco change
R1# configure terminal
R1(config)# service password-encryption
R1(config)# end
```

```cisco safe
R1# show running-config | include enable
```

```text output
enable secret 5 $1$mERr$9cTjUIEqNGurQiFU.ZeCi1
enable password 7 0802454B0A160B1710585B
```

Type `5` (`enable secret`) is een echte hash. Type `7` (`enable password`) is makkelijk terug te rekenen en beschermt alleen tegen meekijken. Gebruik in het echt dus altijd `enable secret`.

***

### Oefening 2: Console- en VTY-lijnen op slot zetten met `login` en `exec-timeout`

**Stap 1: Beveilig console en VTY en geef `GigabitEthernet0/0` een IP-adres**

```cisco change
R1# configure terminal
R1(config)# line console 0
R1(config-line)# password ConsoleSlot1
R1(config-line)# login
R1(config-line)# exec-timeout 5 0
R1(config-line)# exit
R1(config)# line vty 0 4
R1(config-line)# password VtySlot12345
R1(config-line)# login
R1(config-line)# exec-timeout 5 0
R1(config-line)# exit
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# end
```

`exec-timeout 5 0` logt je na **5 minuten en 0 seconden** niets doen automatisch uit.

**Stap 2: Controleer de lijnen**

```cisco safe
R1# show running-config | section line
```

```text output
line con 0
 exec-timeout 5 0
 password 7 0802454B0A160B1710585B0F
 login
line vty 0 4
 exec-timeout 5 0
 password 7 062506324F41584951404150
 login
```

***

### Oefening 3: Een `banner motd` ophangen en beide deuren testen

**Stap 1: Stel het waarschuwingsbord in en sla op**

Het teken `#` is het **scheidingsteken**: gebruik dat teken niet in de tekst zelf.

```cisco change
R1# configure terminal
R1(config)# banner motd #VERBODEN TOEGANG: Alleen voor bevoegde beheerders!#
R1(config)# end
R1# copy running-config startup-config
```

**Stap 2: Test de console en daarna VTY vanaf PC1**

Typ `exit` op R1 en druk op Enter. Je ziet de banner en de vraag om `ConsoleSlot1`. Tik `enable`: `OudSlot1234` werkt niet, **`SterkSlot!234`** wel.

```text output
VERBODEN TOEGANG: Alleen voor bevoegde beheerders!

User Access Verification

Password: 
R1> enable
Password: 
R1#
```

Open op **PC1** de **Command Prompt** en test VTY met `VtySlot12345`:

```bash safe
telnet 192.168.10.1
```

> [!INFO] Tijdens het intikken van wachtwoorden zie je op Cisco geen letters en ook geen sterretjes. Dat is normaal.

## Kleine testvragen (check of je het snapt)

1. Zowel `enable password OudSlot1234` als `enable secret SterkSlot!234` staan in de config. Welk wachtwoord werkt?
2. Wat doet `exec-timeout 3 30` op `line console 0`?
3. Je typt `banner motd #Let op: netwerk #1 is prive!#`. Wat gaat er mis?
4. Maakt `service password-encryption` van `enable password` een veilig wachtwoord?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **`SterkSlot!234`**. Zodra `enable secret` bestaat, negeert IOS `enable password`. |
| **Vraag 2** | Na **3 minuten en 30 seconden** niets doen wordt de sessie automatisch uitgelogd. |
| **Vraag 3** | De banner kapt af bij de tweede `#` na `netwerk`, omdat `#` het scheidingsteken is. |
| **Vraag 4** | **Nee.** Type 7 is zwak en snel terug te rekenen. Gebruik altijd `enable secret`. |

## Wat doe je als het niet werkt?

1. **Vergeten om `login` op de lijn in te tikken.** Zonder `login` vraagt de console niet om het wachtwoord.
2. **Geen wachtwoord op VTY terwijl `login` wel aanstaat.** Telnet weigert dan met `Password required, but none set`.
3. **Te kort wachtwoord bij `security passwords min-length`.** Kijk naar de foutmelding: een te kort wachtwoord wordt niet opgeslagen.

> [!TIP] `exec-timeout 0 0` zet de timer uit. Gebruik dat alleen tijdelijk in een oefenlab, nooit in een echt netwerk.

## Mini-fout-experiment: wat gebeurt er zonder wachtwoord op VTY?

Haal tijdelijk het wachtwoord weg op `line vty 0 4` terwijl `login` blijft staan:

```cisco change
R1# configure terminal
R1(config)# line vty 0 4
R1(config-line)# no password
R1(config-line)# end
```

Probeer vanaf PC1 opnieuw `telnet 192.168.10.1`. Je ziet nu:

```text output
VERBODEN TOEGANG: Alleen voor bevoegde beheerders!

Password required, but none set

[Connection to 192.168.10.1 closed by foreign host]
```

Herstel het slot meteen weer:

```cisco change
R1# configure terminal
R1(config)# line vty 0 4
R1(config-line)# password VtySlot12345
R1(config-line)# login
R1(config-line)# end
```

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik ken het verschil tussen `enable secret` (type 5) en `enable password` (type 0/7).
- [ ] Ik weet wat `service password-encryption` wel en niet beschermt.
- [ ] Ik heb in Packet Tracer `line console 0` en `line vty 0 4` beveiligd met wachtwoord, `login` en `exec-timeout`.
- [ ] Ik kan een `banner motd` instellen en controleren via console en Telnet.
- [ ] Ik weet wat `security passwords min-length` doet en herken `Password required, but none set`.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer over wachtwoordtypes: [Enable secret en type 7 wachtwoorden](cisco-enable-secret-type7-wachtwoorden)
- Dieper ingaan op console en VTY: [Line VTY en console beveiligen](cisco-line-vty-console-beveiligen)
- Alles over banners: [Banner MOTD, login en exec beheren](cisco-ios-banner-motd-login-exec-beheren)
