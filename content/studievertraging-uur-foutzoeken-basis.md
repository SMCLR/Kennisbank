---
id: studievertraging-foutzoeken-basis
title: Fout zoeken bij Onderwerp 2: Basisconfiguratie switch: 5 kapotte netwerken repareren in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Fout zoeken
description: Oefen het opsporen en repareren van 5 veelvoorkomende fouten bij de basisconfiguratie van een Cisco-switch met een vaste 4-stappen-aanpak in simpele taal.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Basisconfiguratie van een Layer 2-switch (Catalyst 2960)
difficulty: beginner
tech: [Cisco IOS, Packet Tracer, SSH, Catalyst, SVI]
tags: [basisconfiguratie, troubleshooting, fout zoeken, ssh, svi, default gateway, startup-config, console, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-basis, cisco-ios-switch-basis, cisco-basis-switch-en-interface-diagnose]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom fouten zoeken je het meeste leert

Stel je voor dat je een fiets in elkaar zet met een boekje erbij. Alles lukt in één keer. Fijn, maar weet je ook hoe de rem werkt? Pas als je rem piept of niet pakt, kijk je pas echt hoe de kabel loopt.

Bij Cisco-switches is het precies zo. Commando's overtypen lukt iedereen. Maar zodra iets **niet** werkt, moet je zelf nadenken: wat heb ik ingesteld, wat doet de switch nu en welk puzzelstukje mist er? Door deze 5 kapotte situaties te repareren, snap je de basisconfiguratie pas echt goed.

> [!TIP] Lees steeds eerst het symptoom en de uitvoer. Probeer zelf de fout te vinden voordat je het antwoord openklapt!

## De vaste 4-stappen-aanpak

Een goede beheerder typt nooit zomaar commando's in het wilde weg. Gebruik altijd dezelfde vier rustige stappen:

1. **Eerst kijken:** Gebruik veilige `show`-commando's. Verander nog niets, verzamel alleen bewijs.
2. **Dan denken:** Lees de uitvoer rustig regel voor regel. Wat klopt er niet? Kies één waarschijnlijke oorzaak.
3. **Dan één ding veranderen:** Pas precies dat ene punt aan. Verander niet vijf dingen tegelijk, anders weet je niet wat hielp.
4. **Dan opnieuw controleren:** Test opnieuw met `show`, ping of SSH. Werkt het? Sla je werk direct op met `write memory`.

> [!INFO] Alle `show`-commando's zijn veilig. Ze lezen alleen uit en veranderen niets op de switch.

***

## Situatie 1: Het beheer-IP van de switch reageert niet op ping

**Symptoom (wat ziet de gebruiker?)**
Je gaf **SW1** een beheer-IP op VLAN 99 (`192.168.99.2`). Je beheer-pc zit ook in VLAN 99 (`192.168.99.10`) en het lampje brandt groen. Toch geeft ping naar `192.168.99.2` steeds `Request timed out`.

**Stap 1: Kijken op SW1**

```cisco safe
SW1# show ip interface brief
```

**Voorbeelduitvoer:**

```text output
Interface              IP-Address      OK? Method Status                Protocol
FastEthernet0/1        unassigned      YES unset  up                    up
FastEthernet0/2        unassigned      YES unset  down                  down
GigabitEthernet0/1     unassigned      YES unset  down                  down
Vlan1                  unassigned      YES unset  administratively down down
Vlan99                 192.168.99.2    YES manual administratively down down
```

Kijk heel goed naar de laatste regel bij `Vlan99`. Zie je waarom de switch geen antwoord geeft?

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:**
Bij `Vlan99` staat `administratively down`. Dat betekent: *deze interface staat handmatig uit*. Het huisnummer (`192.168.99.2`) staat op de deur, maar de deur zit nog dicht omdat je `no shutdown` vergat.

**De fix:**

```cisco change
SW1# configure terminal
SW1(config)# interface vlan 99
SW1(config-if)# no shutdown
SW1(config-if)# end
```

**Opnieuw controleren:**
Typ opnieuw `show ip interface brief`. Bij `Vlan99` staat nu `up / up`. Ping daarna opnieuw vanaf je pc naar `192.168.99.2`.

> [!LET OP] Blijft `Vlan99` op `up / down` staan? Dan bestaat VLAN 99 nog niet, of er zit nog geen actieve poort (of trunk) in VLAN 99. Pas dan gaat een SVI echt op `up / up`.

***

## Situatie 2: Ping werkt wel lokaal, maar niet vanuit een ander netwerk

**Symptoom (wat ziet de gebruiker?)**
Vanaf je eigen pc (`192.168.99.10`) kun je SW1 (`192.168.99.2`) prima pingen. Maar een collega in een ander netwerk (`192.168.10.50`) krijgt via de router (`192.168.99.1`) geen enkel antwoord van SW1.

**Stap 1: Kijken op SW1**

```cisco safe
SW1# show running-config
```

**Voorbeelduitvoer (onderste deel van de configuratie):**

```text output
interface Vlan99
 description Beheer-SVI
 ip address 192.168.99.2 255.255.255.0
!
ip default-gateway 192.168.98.1
!
line con 0
 password 7 0822455D0A16
 login
```

Kijk naar het IP-adres van `Vlan99` en naar de regel direct daaronder. Wat klopt er niet?

> [!LET OP] In echte Cisco IOS filter je vaak met `show running-config | include default-gateway`. In sommige versies van Packet Tracer werkt de pipe `|` niet op elke switch. Gebruik dan gewoon `show running-config` en blader met de spatiebalk.

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:**
Er zit een typefout in de **default gateway** (`192.168.98.1` in plaats van `192.168.99.1`). De default gateway is de voordeur naar andere netwerken. In zijn eigen straat (`192.168.99.x`) bezorgt SW1 de post zelf, maar antwoorden naar `192.168.10.50` stuurt hij nu naar een verkeerd routeradres.

**De fix:**

```cisco change
SW1# configure terminal
SW1(config)# ip default-gateway 192.168.99.1
SW1(config)# end
```

**Opnieuw controleren:**
Check met `show running-config` of er nu `ip default-gateway 192.168.99.1` staat en laat je collega opnieuw pingen.

***

## Situatie 3: SSH-verbinding wordt direct geweigerd

**Symptoom (wat ziet de gebruiker?)**
Ping naar SW1 (`192.168.99.2`) werkt prima. Maar als je inlogt met `ssh -l beheerder 192.168.99.2`, weigert de switch direct met `Connection refused by remote host`.

**Stap 1: Kijken op SW1**

```cisco safe
SW1# show ip ssh
SW1# show running-config
```

**Voorbeelduitvoer van `show ip ssh`:**

```text output
SSH Enabled - version 2.0
Authentication timeout: 120 secs; Authentication retries: 3
```

**Voorbeelduitvoer van het VTY-gedeelte in `show running-config`:**

```text output
username beheerder secret 5 $1$mERr$hx5rVt7rPNoS4wqbXKX7m0
!
line vty 0 4
 login local
 transport input telnet
line vty 5 15
 login local
 transport input telnet
```

SSH staat dus wel aan (versie 2.0) en de gebruiker `beheerder` bestaat ook. Waarom mag je toch niet via SSH naar binnen?

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:**
Onder `line vty 0 4` en `line vty 5 15` staat `transport input telnet`. De virtuele deurtjes (VTY-lijnen) laten alleen het oude, onveilige Telnet binnen. SSH staat wel aan op de switch, maar de portier bij de VTY-deur laat SSH niet door.

**De fix:**

```cisco change
SW1# configure terminal
SW1(config)# line vty 0 15
SW1(config-line)# transport input ssh
SW1(config-line)# login local
SW1(config-line)# end
```

**Opnieuw controleren:**
Kijk in `show running-config` of er nu overal `transport input ssh` staat. Typ op je pc opnieuw `ssh -l beheerder 192.168.99.2`: nu vraagt SW1 om je wachtwoord.

***

## Situatie 4: Iedereen loopt via de console zomaar naar binnen

**Symptoom (wat ziet de gebruiker?)**
Je hebt een wachtwoord op de console-poort gezet. Toch sta je na het inprikken van de kabel direct op `SW1>`, zonder dat de switch om een wachtwoord vraagt.

**Stap 1: Kijken op SW1**

```cisco safe
SW1# show running-config
```

**Voorbeelduitvoer (het stukje van de console-lijn):**

```text output
line con 0
 exec-timeout 5 0
 password 7 0822455D0A16
 logging synchronous
!
line vty 0 4
 login local
 transport input ssh
```

Er staat duidelijk een versleuteld wachtwoord onder `line con 0`. Waarom vraagt de switch er dan niet om?

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:**
Het commando `login` ontbreekt onder `line con 0`. Het slot (`password`) zit dus wel in de deur, maar niemand draait de sleutel om. Zonder `login` vraagt de switch nooit om het wachtwoord.

**De fix:**

```cisco change
SW1# configure terminal
SW1(config)# line console 0
SW1(config-line)# login
SW1(config-line)# end
```

**Opnieuw controleren:**
Typ `exit` vanaf `SW1#` en druk op Enter. Nu verschijnt er direct `User Access Verification` en `Password:`.

***

## Situatie 5: Na een stroomstoring is de hele switch weer leeg

**Symptoom (wat ziet de gebruiker?)**
Gisteren werkte alles op SW1: naam, wachtwoorden, SSH en beheer-IP. Vannacht viel de stroom uit. Vanochtend zie je weer `Switch>` en is alles weg!

**Stap 1: Kijken op de switch**

```cisco safe
Switch# show startup-config
```

**Voorbeelduitvoer:**

```text output
startup-config is not present
```

Wat vertelt deze ene korte regel je direct?

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:**
De kluis (`startup-config` in NVRAM) is leeg. Alles stond alleen op het kladblaadje (`running-config` in RAM). Na een herstart waait het kladblaadje weg en laadt de switch de lege kluis.

**De fix:**
Stel de basisconfiguratie opnieuw in en sla daarna direct op in de kluis:

```cisco change
SW1# copy running-config startup-config
```

Druk op Enter bij `Destination filename [startup-config]?`. Je kunt ook korter `write memory` typen.

**Opnieuw controleren:**
Check altijd met `show startup-config` of je hostname `SW1` en instellingen nu echt in de kluis staan.

> [!TIP] Maak er een reflex van: typ na elke geslaagde aanpassing direct `write memory`. Dat kost twee seconden en bespaart een hoop werk.

***

## Aftekenlijst

Kun je deze vijf punten afvinken? Dan ben je een sterke foutzoeker voor Onderwerp 2!

- [ ] Ik ken de 4-stappen-aanpak: kijken, denken, één ding veranderen, opnieuw controleren.
- [ ] Ik herken `administratively down` in `show ip interface brief` (`no shutdown` vergeten).
- [ ] Ik weet dat een foute of lege `ip default-gateway` beheer vanuit een ander netwerk blokkeert.
- [ ] Ik check met `show ip ssh` en `show running-config` of `transport input ssh` en `login local` goed staan.
- [ ] Ik weet dat `login` nodig is op `line con 0` en dat `show startup-config` mijn kluis controleert.

## Handige vervolgstappen

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Basisconfiguratie stap voor stap oefenen: [Onderwerp 2: Basisconfiguratie switch](studievertraging-oefenen-basis)
- Verdieping: [Cisco IOS basisconfiguratie van een switch](cisco-ios-switch-basis) en [Cisco-switch bootproces en interface-diagnose](cisco-basis-switch-en-interface-diagnose)
