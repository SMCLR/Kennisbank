---
id: studievertraging-oefenen-switch-hardening
title: Onderwerp 49 oefenen (Switch hardenen): je switch op slot zetten in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Beveiliging
description: Leer in simpele taal hoe je een Cisco-switch hardent: ongebruikte poorten uit, apart management-VLAN, SSH in plaats van Telnet, HTTP uit en een banner.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco IOS 15.x / Catalyst 2960
difficulty: gemiddeld
tech: [Switch Hardening, SSH, VLAN, SVI, Cisco IOS, Catalyst, Packet Tracer]
tags: [switch hardening, ssh, telnet, management vlan, vlan 1, banner, shutdown, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-netwerkbeveiliging-basis-hardening, cisco-svi-switch-beheerinterface, cisco-ssh-aaa-tacacs-radius-beheer, cisco-switch-beveiliging-l2-aanvallen]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat jij na schooltijd **de school moet afsluiten**. Je doet niet alleen de voordeur op slot, maar loopt een vaste ronde: je sluit lege lokalen af, draait ongebruikte ramen en achterdeuren dicht, hangt een bordje op de deur dat onbevoegden niet binnen mogen komen en zorgt dat de kamer van de directeur alleen via een aparte personeelsdeur bereikbaar is.

Een nieuwe Cisco-switch uit de doos is net een school waar alles nog openstaat. Alle poorten staan aan in **VLAN 1**, onveilige diensten zoals **Telnet** of een ingebouwde webserver kunnen openstaan, en er hangt geen waarschuwing. **Switch hardenen** betekent dat je dezelfde afsluitronde op je switch doet:

- **Ongebruikte poorten** zet je uit (`shutdown`) en parkeer je in een leeg VLAN.
- Je gebruikt **VLAN 1 niet meer**, maar maakt een apart **management-VLAN** voor beheer.
- Je vervangt **Telnet door SSH**, zodat wachtwoorden versleuteld over de lijn gaan.
- Je zet de onnodige **webserver uit** (`no ip http server`) en plaatst een **banner**.

> [!INFO] Hardening verkleint het aanvalsoppervlak: alles wat je niet nodig hebt gaat uit, en wat aan blijft krijgt een goed slot.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Hardening** | Een switch extra veilig maken door overbodige poorten en diensten uit te zetten. |
| **VLAN 1** | Het standaard-VLAN op elke Cisco-switch. Gebruik dit liever niet voor gebruikers of beheer, omdat iedereen weet dat het bestaat. |
| **Management-VLAN** | Een apart VLAN (bijv. VLAN 99) speciaal voor beheerders om op de switch in te loggen. |
| **SVI (`interface vlan 99`)** | Het virtuele IP-adres van de switch zelf in het management-VLAN. |
| **Parkeer-VLAN** | Een leeg VLAN (bijv. VLAN 999) waarin je ongebruikte poorten zet voordat ze op `shutdown` gaan. |
| **Telnet vs. SSH** | **Telnet** stuurt wachtwoorden leesbaar mee; **SSH** versleutelt de hele verbinding. |
| **Banner (`banner motd`)** | Een zakelijke waarschuwingstekst die verschijnt zodra iemand inlogt. |

> [!TIP] Eerst even opfrissen hoe een SVI op een switch werkt? Kijk bij [Cisco switch beheren via een SVI](cisco-svi-switch-beheerinterface).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw deze opstelling:

- Zet één Catalyst 2960-switch (**SW1**) en twee pc's (**PC-Beheer** en **PC-Leerling**) neer.
- Verbind **PC-Leerling** met `FastEthernet0/1` en **PC-Beheer** met `FastEthernet0/24` van **SW1**.
- Laat alle overige poorten (`Fa0/2` t/m `Fa0/23` en `Gi0/1` t/m `0/2`) leeg.

| Apparaat | Poort / Interface | VLAN | IP-adres | Subnetmasker | Gateway |
|---|---|---|---|---|---|
| **SW1** | `Vlan99` (SVI) | 99 (`BEHEER`) | `192.168.99.2` | `255.255.255.0` | `192.168.99.1` |
| **PC-Beheer** | op `Fa0/24` | 99 (`BEHEER`) | `192.168.99.10` | `255.255.255.0` | `192.168.99.1` |
| **PC-Leerling** | op `Fa0/1` | 10 (`GEBRUIKERS`) | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |

### Oefening 1: Weg van VLAN 1, apart management-VLAN en lege poorten uit

We verhuizen iedereen weg uit VLAN 1, zetten lege poorten op slot in VLAN 999 en maken VLAN 99 bereikbaar voor beheer.

**Stap 1: VLAN's aanmaken en gebruikte poorten indelen**

```cisco change
Switch> enable
Switch# configure terminal
Switch(config)# hostname SW1
SW1(config)# vlan 10
SW1(config-vlan)# name GEBRUIKERS
SW1(config-vlan)# vlan 99
SW1(config-vlan)# name BEHEER
SW1(config-vlan)# vlan 999
SW1(config-vlan)# name PARKEER
SW1(config-vlan)# exit
SW1(config)# interface fastethernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# exit
SW1(config)# interface fastethernet0/24
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 99
SW1(config-if)# exit
```

**Stap 2: Ongebruikte poorten parkeren in VLAN 999 en uitzetten**

```cisco change
SW1(config)# interface range fastethernet0/2 - 23
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 999
SW1(config-if-range)# shutdown
SW1(config-if-range)# exit
SW1(config)# interface range gigabitethernet0/1 - 2
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 999
SW1(config-if-range)# shutdown
SW1(config-if-range)# exit
```

**Stap 3: VLAN 1 uitzetten en management-VLAN 99 instellen**

```cisco change
SW1(config)# interface vlan 1
SW1(config-if)# shutdown
SW1(config-if)# exit
SW1(config)# interface vlan 99
SW1(config-if)# ip address 192.168.99.2 255.255.255.0
SW1(config-if)# no shutdown
SW1(config-if)# exit
SW1(config)# ip default-gateway 192.168.99.1
SW1(config)# end
```

**Stap 4: Controleren en testen**

```cisco safe
SW1# show vlan brief
SW1# show ip interface brief
```

```text output
Interface              IP-Address      OK? Method Status                Protocol
FastEthernet0/1        unassigned      YES unset  up                    up
FastEthernet0/2        unassigned      YES unset  administratively down down
FastEthernet0/24       unassigned      YES unset  up                    up
Vlan1                  unassigned      YES unset  administratively down down
Vlan99                 192.168.99.2    YES manual up                    up
```

Test vanaf **PC-Beheer** met `ping 192.168.99.2`. Krijg je antwoord? Dan werkt je aparte beheeringang.

***

### Oefening 2: SSH aanzetten in plaats van Telnet

Voor SSH heeft SW1 een `hostname` (al ingesteld), een domeinnaam, een gebruiker en een RSA-sleutel nodig.

**Stap 1: Wachtwoorden, domeinnaam, gebruiker en RSA-sleutel instellen**

```cisco change
SW1# configure terminal
SW1(config)# enable secret CiscoEn123!
SW1(config)# service password-encryption
SW1(config)# ip domain-name school.local
SW1(config)# username beheerder secret CiscoSsh123!
SW1(config)# crypto key generate rsa
```

Typ bij de vraag `How many bits in the modulus [512]:` het getal `1024` en druk op Enter (SSHv2 vereist minstens 768 bits).

**Stap 2: SSHv2 forceren en Telnet blokkeren**

```cisco change
SW1(config)# ip ssh version 2
SW1(config)# line vty 0 15
SW1(config-line)# transport input ssh
SW1(config-line)# login local
SW1(config-line)# exec-timeout 5 0
SW1(config-line)# end
```

**Stap 3: Controleren en inloggen vanaf PC-Beheer**

```cisco safe
SW1# show ip ssh
```

```text output
SSH Enabled - version 2.0
Authentication timeout: 120 secs; Authentication retries: 3
```

Open de Command Prompt op **PC-Beheer** en log in via SSH:

```cmd safe
ssh -l beheerder 192.168.99.2
```

Vul `CiscoSsh123!` in. Zodra je `SW1>` ziet, werkt je versleutelde verbinding.

***

### Oefening 3: Webserver uit, banner plaatsen en opslaan

De ingebouwde webserver gebruiken we niet, dus die gaat uit. Daarna hangen we de waarschuwingstekst op en slaan we alles op.

```cisco change
SW1# configure terminal
SW1(config)# no ip http server
SW1(config)# no ip http secure-server
SW1(config)# banner motd # Alleen toegang voor bevoegd personeel. Onbevoegde toegang is verboden. #
SW1(config)# end
SW1# copy running-config startup-config
```

> [!LET OP] In sommige Catalyst 2960-versies in Packet Tracer geeft `no ip http secure-server` een `% Invalid input`-melding. Dat ligt aan de simulatie: `no ip http server` werkt wel en op een echte switch zet je ze allebei uit.

Controleer je instellingen met `show running-config`:

```cisco safe
SW1# show running-config
```

Log daarna opnieuw via SSH in vanaf **PC-Beheer**. Je ziet nu direct jouw banner voordat je het wachtwoord invoert.

## Mini-fout-experiment: probeer zelf in te breken

Test of je sloten echt dicht zitten:

1. **Telnet proberen:** Typ in de Command Prompt van **PC-Beheer** het commando `telnet 192.168.99.2`. Je krijgt `Connection refused by remote host`: `transport input ssh` blokkeert Telnet direct.
2. **Inprikken op een dichte poort:** Sluit een extra pc aan op `FastEthernet0/5`. De lampjes blijven **rood** (`administratively down`), dus een onbekende laptop krijgt geen verbinding.

## Kleine testvragen (check of je het snapt)

1. Waarom zet je ongebruikte poorten niet alleen op `shutdown`, maar ook in een apart parkeer-VLAN (VLAN 999)?
2. Welke twee instellingen ontbreken meestal als `crypto key generate rsa` weigert te starten?
3. Waarom is `transport input ssh` veiliger dan `transport input telnet ssh`?
4. Waarom zet je liever geen *"Welkom!"* in je `banner motd`?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Als iemand de poort per ongeluk weer aanzet, blijft die toch geïsoleerd in het lege parkeer-VLAN en buiten VLAN 1 en het gebruikersnetwerk. |
| **Vraag 2** | Een aangepaste `hostname` (niet `Switch`) en een `ip domain-name`. |
| **Vraag 3** | Met `transport input ssh` staat Telnet helemaal uit; bij `telnet ssh` kan iemand nog steeds onversleuteld inloggen. |
| **Vraag 4** | *"Welkom"* klinkt juridisch als een uitnodiging; een korte waarschuwing maakt duidelijk dat onbevoegde toegang verboden is. |

## Wat doe je als het niet werkt?

Lukt inloggen via SSH vanaf **PC-Beheer** niet? Controleer deze top 3 fouten:

1. **PC-Beheer zit niet in VLAN 99.** Staat `Fa0/24` nog in VLAN 1, dan bereikt PC-Beheer `Vlan99` niet. Check met `show vlan brief`.
2. **`login local` of gebruiker vergeten.** Zonder `username ... secret ...` én `login local` onder `line vty 0 15` weigert de switch je SSH-login.
3. **RSA-sleutel te kort.** Heb je op Enter gedrukt bij `512` bits? Dan start SSHv2 niet. Draai `crypto key generate rsa` opnieuw en kies `1024`.

> [!TIP] Blijft `Vlan99` op `up / down` staan bij `show ip interface brief`? Een SVI wordt pas `up / up` als er minstens één actieve poort in VLAN 99 zit.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen waarom we VLAN 1 niet gebruiken voor gebruikers of beheer.
- [ ] Ik heb ongebruikte poorten in VLAN 999 geparkeerd en uitgezet met `shutdown`.
- [ ] Ik heb een apart management-VLAN (`Vlan99`) ingesteld en bereikt vanaf PC-Beheer.
- [ ] Ik heb SSHv2 ingesteld en getest dat Telnet wordt geweigerd.
- [ ] Ik heb `no ip http server` en een zakelijke `banner motd` ingesteld en opgeslagen.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang over apparaat-hardening: [Netwerkbeveiliging basis en Cisco IOS apparaat-hardening](cisco-netwerkbeveiliging-basis-hardening)
- Verder met veilig beheer: [Cisco veilig beheren met SSHv2 en AAA](cisco-ssh-aaa-tacacs-radius-beheer)
- Layer 2-aanvallen tegengaan: [Switch-beveiliging: Layer 2-aanvallen en mitigatie](cisco-switch-beveiliging-l2-aanvallen)
