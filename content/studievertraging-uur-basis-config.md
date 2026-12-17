---
id: studievertraging-basisconfiguratie-switch
title: Basisconfiguratie van een Cisco-switch (stap voor stap, uitgelegd)
category: studievertraging-uur
subcategory: Basis
description: Wat je op een nieuwe Cisco-switch eerst instelt (hostname, wachtwoorden, SSH, management-IP, default gateway, opslaan) en waarom elke stap nodig is. Met verificatie per stap.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer; opdrachten kunnen per model en IOS-versie verschillen
version: Basisconfiguratie van een Layer 2-switch
difficulty: beginner
tech: [Cisco IOS, Packet Tracer, SSH, Catalyst]
tags: [basis config, hostname, enable secret, enable password, service password-encryption, banner, console, vty, ssh, domain name, crypto key, svi, management ip, default gateway, write memory, running-config, startup-config, studievertraging]
wp: [B1-K2-W1]
related: [cisco-cli-modi-navigatie, cisco-ios-switch-basis, cisco-configuratie-opslaan-back-uppen, studievertraging-vlan, studievertraging-vtp]
rights: Voor privileged EXEC en configuratie is het enable-wachtwoord nodig; op een lab-switch is dat meestal leeg of vooraf ingesteld
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12); exacte syntaxis per platform en IOS-versie controleren
---

## Doel

Een nieuwe switch is "leeg": iedereen die fysiek of via het netwerk bij de CLI kan, komt in het apparaat, en de switch heeft nog geen naam, geen beheeradres en geen manier om met andere netwerken te praten. De basisconfiguratie maakt de switch **herkenbaar, beveiligd en beheerbaar**. Dit artikel loopt de stappen in de juiste volgorde door en legt bij elke stap uit waarom hij er is.

## Kernbegrippen

- **Running-config**: de configuratie die nu actief is in het werkgeheugen (RAM). Verdwijnt bij een herstart als je hem niet opslaat.
- **Startup-config**: de configuratie die bij het opstarten wordt geladen (NVRAM). Opslaan doe je met `write memory`, `wr` of `copy running-config startup-config`.
- **Hostname**: de naam van het apparaat. Die verschijnt in de prompt (`SW1#`) en in logs. Een goede naam zegt wat het apparaat is en waar het staat.
- **Enable-wachtwoord**: bepaalt wie naar privileged EXEC (`Switch#`) en naar configuratiemodus mag. Gebruik altijd `enable secret`, niet `enable password`.
- **Console**: de fysieke seriële poort. Wie er fysiek bij is, komt er in. Die poort beveilig je met een wachtwoord en `login`.
- **VTY-lijnen**: de virtuele lijnen voor Telnet en SSH op afstand. Cisco-switches hebben meestal `0 15` (16 sessies).
- **SSH**: versleutelde externe toegang. Vervangt Telnet, dat wachtwoorden in platte tekst verstuurt.
- **SVI (Switch Virtual Interface)**: een logische interface, zoals `interface vlan 99`. Daaraan geef je het IP-adres waarmee je de switch op afstand beheert.
- **Default gateway**: het adres van de router waar de switch naartoe stuurt als hij een adres buiten zijn eigen netwerk moet bereiken (bijvoorbeeld een TFTP-server of een syslog-server). Een Layer 2-switch routeert niet, dus de gateway is alleen voor het beheerverkeer van de switch zelf.

## Waarom deze volgorde

1. **Eerst naam en beveiliging, dan pas beheer op afstand.** Zet je SSH aan voordat er een gebruiker en een sleutel zijn, dan kun je jezelf buitensluiten.
2. **Eerst opslaan wanneer het werkt.** Een lange configuratie die je niet opslaat, is na een stroomstoring weg.
3. **Het beheer-IP hoort op een VLAN dat je bewust kiest** (vaak VLAN 99 of een apart beheer-VLAN). Dit wordt later in het artikel over VLAN's uitgewerkt.

## Stap 1: inloggen en de modi doorlopen

```cisco safe
Switch> enable
Switch# configure terminal
Switch(config)#
```

Zonder `enable` kom je niet in de configuratiemodus. Zonder `configure terminal` kun je geen instellingen wijzigen. De prompt verandert telkens, en dat is je controle: zie je `(config)#`, dan wijzig je het apparaat.

## Stap 2: naam en DNS-zoekgedrag

```cisco change
Switch(config)# hostname SW1
SW1(config)# no ip domain-lookup
```

- `hostname SW1` verandert de naam in de prompt en in de logs.
- `no ip domain-lookup` zorgt dat een typefout in een commando niet eerst een DNS-zoekactie start. Zonder dit commando wacht je bij een typefout soms tientallen seconden voordat de melding verschijnt. Dit is een gemak, geen beveiliging.

## Stap 3: wachtwoorden

```cisco change
SW1(config)# enable secret <enable-geheim>
SW1(config)# service password-encryption
```

- `enable secret` slaat het wachtwoord op als hash. Dit is het enige enable-wachtwoord dat je gebruikt. Als je beide instelt, wint `enable secret`.
- `service password-encryption` versleutelt de wachtwoorden die in de configuratie staan (type 7). Dit is **geen echte beveiliging**: type 7 is eenvoudig terug te rekenen. Het voorkomt alleen dat iemand die meekijkt over je schouder of in een uitdraai het wachtwoord in platte tekst leest.

[!VERIFIEER] Een `enable secret` met type 5 (MD5) of type 9 (scrypt) is sterker dan type 7. Welk type je krijgt hangt af van het platform en de IOS-versie. Controleer dit met `show running-config`.

## Stap 4: banner

```cisco change
SW1(config)# banner motd #Toegang alleen voor beheerders. Activiteit wordt vastgelegd.#
```

De banner verschijnt bij elke inlog. Dit is juridisch relevant: wie onbevoegd inlogt, is gewaarschuwd. Het scheidingsteken (`#` in dit voorbeeld) mag je kiezen, maar het mag niet voorkomen in de tekst zelf.

## Stap 5: console en vty beveiligen

```cisco change
SW1(config)# line console 0
SW1(config-line)# password <console-wachtwoord>
SW1(config-line)# login
SW1(config-line)# logging synchronous
SW1(config-line)# exec-timeout 5 0
SW1(config-line)# exit
```

- `password` + `login` vragen om een wachtwoord bij de console. Zonder `login` gebeurt er niets, ook al heb je een wachtwoord ingesteld.
- `logging synchronous` zorgt dat logmeldingen je getypte tekst niet in de war sturen. Dit maakt het typen veel prettiger.
- `exec-timeout 5 0` logt de sessie na 5 minuten inactiviteit uit. De `0` is het aantal seconden extra: `0` betekent geen extra seconden.

Daarna de vty-lijnen (externe toegang):

```cisco change
SW1(config)# line vty 0 15
SW1(config-line)# transport input ssh
SW1(config-line)# login local
SW1(config-line)# exec-timeout 5 0
SW1(config-line)# exit
```

- `transport input ssh` staat alleen SSH toe. Telnet is daarmee uitgeschakeld.
- `login local` betekent: controleer de gebruikersnaam en het wachtwoord uit de lokale gebruikerslijst (zie stap 6). Dit is de koppeling die vaak vergeten wordt: zonder `login local` (of `login` met een `password`) mislukt de inlog terwijl je denkt dat alles goed staat.

## Stap 6: lokale gebruiker en SSH

SSH heeft een hostnaam, een domeinnaam en een RSA-sleutel nodig. Zonder die drie werkt `ip ssh version 2` niet.

```cisco change
SW1(config)# ip domain-name lab.local
SW1(config)# crypto key generate rsa modulus 2048
SW1(config)# ip ssh version 2
SW1(config)# username beheerder secret <gebruiker-geheim>
```

- `ip domain-name` is de domeinnaam die bij de sleutel hoort. De sleutel heet dus `SW1.lab.local`.
- `crypto key generate rsa modulus 2048` maakt de sleutel. Een modulus van 2048 bits is de huidige minimumwaarde voor nieuwe installaties. Kleinere sleutels worden door moderne clients geweigerd.
- `username ... secret` maakt de gebruiker met een gehashte wachtwoord.

[!LET OP] Het genereren van een RSA-sleutel vereist eerst een hostnaam en een domeinnaam. Op een apparaat zonder die twee krijg je een melding dat de sleutel niet gemaakt kan worden.

[!VERIFIEER] In Packet Tracer of op oudere IOS-versies kan `crypto key generate rsa` extra vragen stellen of de modulus-keuze anders zijn. Lees de melding die de switch geeft.

## Stap 7: management-IP en default gateway

```cisco change
SW1(config)# interface vlan 99
SW1(config-if)# description Beheer-SVI
SW1(config-if)# ip address 192.168.99.2 255.255.255.0
SW1(config-if)# no shutdown
SW1(config-if)# exit
SW1(config)# ip default-gateway 192.168.99.1
```

- De SVI `vlan 99` bestaat pas als VLAN 99 bestaat. Het artikel over VLAN's laat zien hoe je dat maakt. Zonder VLAN 99 blijft de SVI `down`.
- `no shutdown` zet de interface aan. Dit is op veel switches de vergeten stap: een nieuwe SVI staat standaard uit.
- `ip default-gateway` is nodig omdat de switch zelf geen routing doet. Heeft de switch al `ip routing` ingeschakeld (zeldzaam op een Layer 2-switch), dan gebruik je een default-route in plaats van deze opdracht.

## Stap 8: opslaan

```cisco change
SW1# write memory
Building configuration...
[OK]
```

Dit is de enige stap die de configuratie na een herstart bewaart. Doe het na elke geslaagde groep wijzigingen.

## Verificatie

```cisco safe
SW1# show running-config
SW1# show ip interface brief
SW1# show ip default-gateway
SW1# show users
SW1# show version
```

| Opdracht | Wat je controleert |
|---|---|
| `show running-config` | Alle actieve instellingen: naam, wachtwoorden (gehasht), banner, lijnen, SVI. |
| `show ip interface brief` | Of `vlan 99` `up/up` is en het juiste IP-adres heeft. |
| `show ip default-gateway` | Het gateway-adres dat de switch gebruikt. |
| `show users` | Wie er nu is ingelogd, op welke lijn. |
| `show version` | Versie van het besturingssysteem en de hostnaam. |

Verwachte uitvoer van `show ip interface brief` (voorbeeld, `output`):

```text output
Interface              IP-Address      OK? Method Status                Protocol
Vlan99                 192.168.99.2    YES manual up                    up
GigabitEthernet0/1     unassigned      YES unset  down                  down
```

De SVI moet `up` en `up` zijn. `down` bij de SVI betekent meestal dat het VLAN niet bestaat of dat er geen poort in dat VLAN actief is.

## Stap-voor-stap lab (Packet Tracer)

1. Zet een switch (2960) en een PC in het werkvenster en verbind ze met een kabel die "Automatically Choose Connection Type" is, of een straight-through kabel.
2. Klik op de switch, open het tabblad CLI en druk op Enter. Antwoord op de vraag over de initiële configuratie met `no`.
3. Voer de stappen 1 t/m 8 hierboven uit. Gebruik zelf wachtwoorden die je onthoudt.
4. Start de PC en open de Command Prompt. Ping `192.168.99.2` na de SVI-configuratie. Het antwoord komt pas na de STP-wachttijd (zie het artikel over devices aanmaken).
5. Test de console: open op de PC de Terminal (Desktop → Terminal) met 9600 baud, 8 data bits, geen pariteit, 1 stopbit (de standaardwaarden). Log in met het console-wachtwoord.
6. Test SSH: vanaf de PC `ssh -l beheerder 192.168.99.2`. Als de SVI nog niet bestaat of het IP ontbreekt, krijg je een time-out.

## Veelgemaakte fouten

- **Opslaan vergeten.** Na een reload zijn alle wijzigingen weg. Controleer altijd met `show startup-config` als je twijfelt.
- **`login` vergeten.** Het wachtwoord staat er wel, maar de inlog vraagt er niet om.
- **`login local` vergeten op de vty-lijnen**, terwijl je `username` hebt aangemaakt. Dan lijkt SSH kapot.
- **SVI niet op `no shutdown`.** De SVI blijft `administratively down`.
- **Het verkeerde VLAN voor beheer.** Het beheer-IP zit op VLAN 99, maar je PC zit op VLAN 10. Dan bereik je de switch niet.
- **Te korte RSA-sleutel of te late SSH-activatie.** SSH start pas na `crypto key generate`.
- **Packet Tracer-verwachting.** Direct na het aansluiten van een kabel is de link oranje (STP). Pas na enkele seconden wordt hij groen.

## Samenhang met andere onderwerpen

- De modi en navigatie staan in [cisco-cli-modi-navigatie](cisco-cli-modi-navigatie).
- Opslaan, back-ups en herstel staan in [cisco-configuratie-opslaan-back-uppen](cisco-configuratie-opslaan-back-uppen).
- Het beheer-VLAN en de SVI hangen samen met het artikel over [VLAN's](studievertraging-vlan).
- De SVI en de gateway zijn ook nodig om vanaf de switch zelf andere netwerken te bereiken, bijvoorbeeld voor een syslog-server.

## Checklist

- [ ] Hostname ingesteld en zichtbaar in de prompt.
- [ ] `enable secret` ingesteld; geen `enable password` meer.
- [ ] Console met `password` en `login`.
- [ ] VTY met `transport input ssh` en `login local`.
- [ ] Domeinnaam, RSA-sleutel (2048 bits), `ip ssh version 2`.
- [ ] Gebruiker met `username ... secret`.
- [ ] Beheer-SVI met IP, `no shutdown`, en `ip default-gateway`.
- [ ] `show ip interface brief` toont de SVI als `up/up`.
- [ ] `write memory` uitgevoerd.
