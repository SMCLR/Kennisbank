---
id: studievertraging-oefenen-basis
title: Stap 2 oefenen (Basis): Cisco-switch instellen in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Basis
description: Leer in simpele taal hoe je een lege Cisco-switch een naam, wachtwoorden, SSH, een beheer-IP en een gateway geeft en hoe je alles veilig opslaat.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Basisconfiguratie van een Layer 2-switch
difficulty: beginner
tech: [Cisco IOS, Packet Tracer, SSH, Catalyst]
tags: [studieplan, jip en janneke, oefenen, basis config, hostname, enable secret, ssh, svi, default gateway, write memory, studievertraging]
wp: [B1-K2-W1]
related: [studievertraging-studieplan, studievertraging-basisconfiguratie-switch, studievertraging-oefenen-lab, studievertraging-oefenen-switching]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco IOS Command Reference | https://www.cisco.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je een **splinternieuw huis** koopt. Er hangt nog geen naambordje bij de voordeur, er zit geen slot op de deur en de postbode weet het huisnummer nog niet. Iedereen kan zomaar naar binnen lopen.

Een lege Cisco-switch uit de doos is precies zo. Hij heet gewoon `Switch`, iedereen mag zonder wachtwoord binnenkomen en je kunt hem nog niet op afstand bereiken. In deze oefengids maak je jouw switch netjes klaar voor gebruik: je geeft hem een naam, zet sloten op de deuren, regelt veilige toegang op afstand en geeft hem een eigen adres.

Daarbij is er nog één gouden regel om te onthouden:
- De **running-config** is je **kladblaadje**. Alles wat je typt, staat eerst op dit kladblaadje. Valt de stroom uit? Dan waait het kladblaadje weg en ben je alles kwijt.
- De **startup-config** is je **kluis**. Pas als je jouw werk opslaat, kopieer je het kladblaadje naar de kluis. Na een herstart haalt de switch alles netjes uit de kluis terug.

> [!TIP] Zet Packet Tracer open met een 2960-switch, klik op het tabblad **CLI** en typ gezellig stap voor stap mee. Door het zelf te typen onthoud je het twee keer zo snel!

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat het betekent in gewone taal |
|---|---|
| **Running-config** | Het kladblaadje in het werkgeheugen (RAM). Hierin staan je actieve instellingen, maar ze verdwijnen als de stroom eraf gaat. |
| **Startup-config** | De kluis (NVRAM). Hieruit laadt de switch zijn instellingen als hij opnieuw opstart. |
| **Hostname** | Het naambordje van je switch (bijvoorbeeld `SW1`). Zo zie je meteen aan de prompt met welke switch je bezig bent. |
| **Enable secret** | Het hoofdwachtwoord om naar de beheermodus (`#`) te mogen. Het wordt veilig gehasht opgeslagen. |
| **Console** | De fysieke aansluiting op de switch waar je met een kabel direct op inprikt. |
| **VTY / SSH** | De virtuele deurtjes om op afstand in te loggen. Met **SSH** gaat dat versleuteld, zodat niemand je wachtwoord kan meelezen. |
| **SVI (beheer-IP)** | Het virtuele huisnummer van de switch (bijvoorbeeld op `vlan 99`), zodat je hem via het netwerk kunt bereiken. |
| **Default gateway** | De voordeur naar de buitenwereld (het IP-adres van de router). Nodig als de switch zelf iets buiten zijn eigen netwerk wil bereiken. |

## Stap voor stap oefenen (4 kleine opdrachten)

Open in Packet Tracer een **2960-switch**, klik op het tabblad **CLI** en druk op Enter. Vraagt de switch naar een initiële configuratie? Typ dan `no` en druk op Enter.

### Oefening 1: De switch wakker maken en een naam geven

Eerst ga je van de gewone kijkmodus (`Switch>`) naar de beheermodus (`Switch#`) en daarna naar de instellingenmodus (`Switch(config)#`). Daarna plak je een naambordje op de switch en zet je het irritante DNS-zoeken bij typefouten uit.

```cisco safe
Switch> enable
Switch# configure terminal
```

Nu zie je `Switch(config)#` staan. Dat betekent dat je dingen mag veranderen. Geef de switch een naam en voorkom dat hij bij een typefout gaat wachten op een DNS-server:

```cisco change
Switch(config)# hostname SW1
SW1(config)# no ip domain-lookup
```

Kijk naar je scherm: er staat nu meteen `SW1(config)#`. Het naambordje hangt!

> [!INFO] `no ip domain-lookup` is geen beveiliging, maar puur gemak. Typ je per ongeluk een commando verkeerd, dan hoef je nu niet tientallen seconden te wachten tot de switch is uitgezocht.

### Oefening 2: Slot op de deur zetten

Nu ga je de switch op slot doen. Je zet eerst een hoofdwachtwoord (`enable secret`) en zorgt dat losse wachtwoorden in de configuratie niet zomaar leesbaar zijn (`service password-encryption`). Daarna hang je een waarschuwingsbordje op (`banner motd`) en doe je de console-deur op slot.

```cisco change
SW1(config)# enable secret MijnGeheim123
SW1(config)# service password-encryption
SW1(config)# banner motd #Toegang alleen voor beheerders. Activiteit wordt vastgelegd.#
```

Nu beveilig je de fysieke console-poort:

```cisco change
SW1(config)# line console 0
SW1(config-line)# password ConsoleGeheim
SW1(config-line)# login
SW1(config-line)# logging synchronous
SW1(config-line)# exec-timeout 5 0
SW1(config-line)# exit
```

Even in het kort wat je net hebt gedaan:
- `enable secret` is het sterke slot voor de beheermodus. Gebruik altijd `enable secret` en niet `enable password`.
- `password` + `login` zetten samen het slot op de console-deur. Zonder `login` vraagt de switch nooit om het wachtwoord.
- `logging synchronous` voorkomt dat meldingen dwars door je getypte tekst heen lopen.
- `exec-timeout 5 0` logt je automatisch uit na 5 minuten niets doen.

> [!LET OP] `service password-encryption` maakt wachtwoorden onleesbaar voor iemand die over je schouder meekijkt (type 7), maar het is makkelijk terug te rekenen. Voor het echte hoofdwachtwoord gebruik je daarom altijd `enable secret`.

### Oefening 3: Veilig op afstand inloggen met SSH

Je wilt niet elke keer met een kabeltje naar de switch hoeven lopen. Daarom zet je **SSH** aan. Voor SSH heeft de switch drie dingen nodig: een **hostname** (die heb je al: `SW1`), een **domeinnaam** en een **RSA-sleutel**. Daarna maak je een gebruiker aan en stel je de VTY-lijnen (de virtuele deurtjes) zo in dat alleen SSH naar binnen mag.

```cisco change
SW1(config)# ip domain-name lab.local
SW1(config)# crypto key generate rsa modulus 2048
SW1(config)# ip ssh version 2
SW1(config)# username beheerder secret GebruikerGeheim
```

Nu stel je de 16 virtuele lijnen (`0` tot en met `15`) in voor SSH met je lokale gebruiker:

```cisco change
SW1(config)# line vty 0 15
SW1(config-line)# transport input ssh
SW1(config-line)# login local
SW1(config-line)# exec-timeout 5 0
SW1(config-line)# exit
```

Waarom deze commando's?
- `transport input ssh` laat alleen versleutelde SSH-verbindingen toe. Het onveilige Telnet staat nu uit.
- `login local` zegt tegen de switch: controleer de gebruikersnaam en het wachtwoord uit de lijst die je met `username ... secret` hebt gemaakt.

> [!TIP] Krijg je bij `crypto key generate rsa` in Packet Tracer een extra vraag over het aantal bits? Typ dan gewoon `2048` en druk op Enter.

### Oefening 4: Beheeradres geven, opslaan en het "stroom eraf"-experiment

Nu geven we de switch zijn eigen beheeradres (de SVI op `vlan 99`) en zijn voordeur naar andere netwerken (de default gateway).

```cisco change
SW1(config)# interface vlan 99
SW1(config-if)# description Beheer-SVI
SW1(config-if)# ip address 192.168.99.2 255.255.255.0
SW1(config-if)# no shutdown
SW1(config-if)# exit
SW1(config)# ip default-gateway 192.168.99.1
SW1(config)# exit
```

Controleer nu wat je hebt ingesteld:

```cisco safe
SW1# show ip interface brief
SW1# show ip default-gateway
```

Als VLAN 99 bestaat en actief is, ziet het overzicht er ongeveer zo uit:

```text output
Interface              IP-Address      OK? Method Status                Protocol
Vlan99                 192.168.99.2    YES manual up                    up
GigabitEthernet0/1     unassigned      YES unset  down                  down
```

> [!INFO] Zie je bij `Vlan99` nog `down` staan? Geen paniek! Een SVI wordt pas echt `up/up` als VLAN 99 ook echt bestaat en er een actieve poort in zit. Hoe je VLAN 99 aanmaakt, oefen je meteen in Stap 3 (Switching).

En nu het **"stroom eraf"-experiment** om het verschil tussen je kladblaadje en je kluis echt te voelen:

1. Kijk eerst in de kluis voordat je opslaat met `show startup-config`. Je ziet dat de kluis nog leeg is! Zou je nu de stroom van de switch afhalen, dan ben je `SW1`, alle wachtwoorden, SSH en je IP-adres in één klap kwijt.
2. Stop nu alles veilig in de kluis met `write memory`:

```cisco change
SW1# write memory
```

Je ziet direct deze bevestiging:

```text output
Building configuration...
[OK]
```

3. Controleer nu opnieuw met `show startup-config`. Alles staat veilig in de kluis! Als je de switch nu in Packet Tracer herstart (stroom uit en weer aan), komt hij gewoon weer netjes terug als `SW1` met alle sloten erop.

## Kleine testvragen (check of je het snapt)

Probeer de 4 vragen eerst uit je hoofd te beantwoorden en check daarna de antwoorden in de tabel.

1. Wat is het verschil tussen `running-config` en `startup-config`?
2. Je hebt `password ConsoleGeheim` ingesteld op `line console 0`, maar de switch vraagt nog steeds niet om een wachtwoord. Welk commando ben je vergeten?
3. Welke drie dingen heeft een switch nodig voordat SSH werkt?
4. Waarom heeft een Layer 2-switch een `ip default-gateway` nodig, terwijl een switch zelf niet routeert?

| Vraag | Antwoord |
|---|---|
| 1 | `running-config` is het kladblaadje (RAM, weg na herstart) en `startup-config` is de kluis (NVRAM, blijft bewaard na herstart). |
| 2 | Het commando `login` (op `line console 0`). Zonder `login` wordt het wachtwoord niet gecontroleerd. |
| 3 | Een `hostname` (niet meer `Switch`), een `ip domain-name` en een RSA-sleutel (`crypto key generate rsa modulus 2048`). |
| 4 | Alleen voor het eigen beheerverkeer van de switch, zodat je hem ook vanuit een ander netwerk kunt beheren of hij bijvoorbeeld logs naar een server in een ander netwerk kan sturen. |

## Wat doe je als het niet werkt?

Loop je vast? In 9 van de 10 gevallen is het een van deze drie klassiekers:

- **`login` of `login local` vergeten.** Je hebt netjes een wachtwoord of gebruiker aangemaakt, maar de deur controleert er niet op. Ga terug naar `line console 0` en typ `login`, of ga naar `line vty 0 15` en typ `login local`.
- **`no shutdown` vergeten op de SVI.** Een nieuwe `interface vlan 99` staat standaard uit (`administratively down`). Ga naar `interface vlan 99` en typ `no shutdown`.
- **`write memory` vergeten.** Alles werkte perfect, je herstart de switch en ineens heet hij weer `Switch`. Maak er een gewoonte van om na elk afgerond blokje direct `write memory` te typen.

## Aftekenlijst (klaar voor Stap 3?)

Kun je deze punten allemaal afvinken? Dan heb je de basisconfiguratie in de vingers!

- [ ] Ik kan uitleggen wat het verschil is tussen `running-config` en `startup-config`.
- [ ] Ik heb mijn switch een `hostname` gegeven en `no ip domain-lookup` aangezet.
- [ ] Ik heb `enable secret`, `service password-encryption`, een `banner motd` en console-beveiliging met `login` ingesteld.
- [ ] Ik heb SSH aangezet met een domeinnaam, 2048-bits RSA-sleutel, lokale gebruiker en `line vty 0 15` (`transport input ssh` + `login local`).
- [ ] Ik heb een beheer-IP op `interface vlan 99` met `no shutdown` en een `ip default-gateway` ingesteld.
- [ ] Ik heb alles opgeslagen met `write memory` en gecontroleerd met `show startup-config`.

Verder leren of nog even naslaan?
- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Alle details en extra uitleg nalezen: [Basisconfiguratie (uitgebreid)](studievertraging-basisconfiguratie-switch)
- Klaar voor de volgende stap? Ga door naar [Stap 3 oefenen: Switching](studievertraging-oefenen-switching)
