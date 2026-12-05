---
id: cisco-show-commandos-spiekbrief
title: Cisco show-commando's spiekbrief
category: cisco
subcategory: Beheer
description: Overzicht van de belangrijkste show-commando's op Cisco IOS en IOS XE, met wat elk commando laat zien, wanneer je het gebruikt en welke uitvoer je mag verwachten.
kind: reference
platform: Cisco IOS en IOS XE (router en Catalyst-switch); uitvoer verschilt per platform en versie
version: Algemeen; exacte uitvoer afhankelijk van model en IOS-versie
difficulty: beginner
tech: [Cisco IOS, IOS XE]
tags: [cisco, show, show running-config, show startup-config, show version, show interfaces, show ip interface brief, show inventory, show tech-support, show logging, show clock, show users, show flash, dir flash, spiekbrief, cheat sheet, naslag, reference, status controleren, uptime, serienummer, serial number]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-terminal-tips-pipes-do, cisco-show-interfaces-foutteller, cisco-logging-klok-ntp, cisco-ios-switch-basis]
rights: User EXEC of Privileged EXEC (enable); een deel van de commando's werkt alleen in Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een compacte spiekbrief met show-commando's voor dagelijks beheer en troubleshooting. Alle commando's in dit artikel lezen alleen en wijzigen niets. De exacte kolommen en meldingen verschillen per model en IOS-versie; de voorbeelduitvoer is een illustratie.

## Overzicht

| Commando | Wat zie je? | Wanneer gebruik je het? |
|---|---|---|
| `show running-config` | Actieve configuratie in het RAM | Controleren wat er nu daadwerkelijk ingesteld is |
| `show startup-config` | Opgeslagen configuratie in NVRAM | Vergelijken met running-config; wat komt er na een herstart? |
| `show version` | IOS-versie, uptime, image, geheugen, config-register, reden laatste herstart | Eerste controle bij elk apparaat |
| `show interfaces` | Uitgebreide status en tellers per interface | Foutentellers, speed/duplex, MTU, bandbreedte |
| `show ip interface brief` | Een regel per interface met IP-adres en status | Snelle blik: welke interface is up en welk adres heeft hij |
| `show inventory` | Onderdelen met productnaam en serienummer | Documentatie, garantie, supportaanvraag |
| `show tech-support` | Zeer lange verzameluitvoer van veel show-commando's | Aanleveren aan Cisco TAC of een leverancier |
| `show logging` | Logbuffer en logginginstellingen | Wat gebeurde er recent (linkwissels, fouten) |
| `show clock` | Systeemtijd | Logregels correct kunnen duiden |
| `show users` | Wie is er nu ingelogd (console, vty) | Controle op andere beheerders en sessies |
| `show flash:` of `dir flash:` | Bestanden in flash, inclusief IOS-image | Ruimte controleren voor upgrade of back-up |

## Voorbeelden

```cisco safe
show version
show ip interface brief
show running-config
show startup-config
show inventory
show users
show clock
show logging
dir flash:
```

Voorbeeld van een korte uitvoer van `show ip interface brief` (illustratie):

```text output
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.1.1     YES manual up                    up
GigabitEthernet0/1     unassigned      YES unset  administratively down down
Vlan1                  unassigned      YES unset  up                    down
```

## Hoe lees je de status?

- `up/up`: laag 1 en laag 2 zijn in orde.
- `up/down`: de fysieke link is er, maar laag 2 werkt niet (bijvoorbeeld encapsulatie- of keepalive-probleem; bij een VLAN-interface: geen actieve poort in dat VLAN).
- `down/down`: geen fysieke link (kabel, andere zijde uit of defect).
- `administratively down/down`: de interface is met `shutdown` uitgezet.

## Controle achteraf en tips

- Gebruik `show running-config` met filters (zie het artikel over terminal-tips) in plaats van door de volledige configuratie te scrollen.
- Bij `show tech-support` eerst `terminal length 0` instellen en de uitvoer door je terminalprogramma laten loggen.
- Vergelijk `show running-config` met `show startup-config` voordat je herstart: verschillen betekenen niet-opgeslagen wijzigingen.

## Veelvoorkomende fouten

- `% Invalid input detected` bij een show-commando: je zit in een configuratiemodus. Gebruik `do show ...` of ga met `end` terug naar Privileged EXEC.
- Het commando bestaat niet op dit platform: sommige show-commando's zijn platformafhankelijk (bijvoorbeeld voor stacking of PoE).
- `show running-config` is leeg of kort: er is een nieuw apparaat of de configuratie is gewist.

> [!INFO] Deze uitvoer is een illustratie. De exacte opmaak verschilt per IOS-versie en platform.

---
id: cisco-configuratie-opslaan-back-uppen
title: Cisco configuratie opslaan en back-uppen (NVRAM, TFTP, SCP, USB)
category: cisco
subcategory: Beheer
description: Hoe je de running-config opslaat in startup-config en een back-up maakt naar een externe server of USB-stick, en hoe je een configuratie terugzet.
kind: procedure
platform: Cisco IOS en IOS XE; beschikbare protocollen en USB-naam verschillen per platform
version: Algemeen; syntaxis voor SCP en USB per platform controleren
difficulty: beginner
tech: [Cisco IOS, TFTP, SCP, USB]
tags: [cisco, copy running-config startup-config, copy run start, write memory, wr, tftp, scp, usb, usbflash0, back-up, backup, configuratie opslaan, restore, terugzetten, config back-up, nvram, flash]
wp: [B1-K2-W2, B1-K2-W1]
related: [cisco-show-commandos-spiekbrief, cisco-factory-reset-write-erase, cisco-ios-image-upgraden, cisco-netwerkdocumentatie-sjabloon]
rights: Privileged EXEC (enable); schrijfrechten op de doelserver
status: practice
errorcodes: []
source: Cisco IOS Configuration Fundamentals Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Cisco-apparaat gebruikt twee configuraties: de **running-config** (actief, in RAM, weg na een herstart) en de **startup-config** (opgeslagen, in NVRAM of flash, wordt bij het opstarten geladen). Wijzigingen blijven alleen bewaard als je ze opslaat. Een back-up op een externe plek voorkomt dat je na een defect of fout opnieuw moet beginnen.

## Opslaan in startup-config

```cisco change
copy running-config startup-config
```

De bevestiging vraagt om de bestandsnaam (Enter accepteert de standaard `startup-config`). Daarna volgt `[OK]`. Het oudere `write memory` (kort `wr`) doet hetzelfde en werkt op de meeste platformen nog.

## Back-up naar een TFTP-server

```cisco safe
copy running-config tftp:
```

IOS vraagt interactief om het adres van de TFTP-server en de bestandsnaam. Een voorbeeld van de dialoog (illustratie):

```text output
Address or name of remote host []? 192.168.1.50
Destination filename [r1-confg]? R1-2026-12-01.cfg
!!
1234 bytes copied in 0.5 secs
```

TFTP is ongeversleuteld en kent geen authenticatie. Gebruik het alleen in een vertrouwd beheernetwerk of lab.

## Back-up met SCP

```cisco safe
copy running-config scp://beheer@192.168.1.50/R1-2026-12-01.cfg
```

> [!VERIFIEER] SCP als clientprotocol voor `copy` en de exacte URL-syntaxis zijn platform- en versieafhankelijk. Controleer in de documentatie van je IOS-versie, en of de server een SSH/SCP-service met gebruiker en schrijfrechten heeft.

## Back-up naar USB

```cisco safe
dir usbflash0:
copy running-config usbflash0:R1-2026-12-01.cfg
```

> [!VERIFIEER] Niet elk apparaat heeft een USB-poort en de apparaatnaam (`usbflash0:`, `usbflash1:`) verschilt per platform. Controleer eerst met `show file systems` welke bestandssystemen er zijn.

## Configuratie terugzetten

```cisco change
copy tftp: running-config
copy usbflash0:R1-2026-12-01.cfg startup-config
```

> [!WAARSCHUWING] Kopieer je een bestand naar `running-config`, dan wordt het **samengevoegd** met de bestaande actieve configuratie en niet vervangen. Opdrachten die in het bestand ontbreken blijven dus actief. Een volledige vervanging vergt een herstart met de nieuwe startup-config of een gericht vervangcommando (platformafhankelijk, zie documentatie).

## Controle achteraf

```cisco safe
show startup-config
show running-config
dir flash:
```

Controleer dat de back-up op de server bestaat en niet leeg is. Een back-up die nooit is teruggelezen is niet getest.

## Veelvoorkomende fouten

- Na een stroomstoring is de configuratie weg: `copy running-config startup-config` is vergeten.
- `%Error opening tftp://...`: server niet bereikbaar, TFTP-dienst niet actief of firewall blokkeert UDP 69.
- Bestand is niet te schrijven op de TFTP-server: veel TFTP-servers vereisen dat het bestand vooraf bestaat of dat schrijven is toegestaan.
- Een back-up bevat wachtwoorden (hashes en eventueel leesbare `password 7`-waarden): bewaar het bestand beveiligd.

> [!LET OP] Back-upbestanden bevatten gevoelige configuratie zoals SNMP-communities en wachtwoordhashes. Zet ze niet op een openbare plek en niet in een ticket.

---
id: cisco-ios-image-upgraden
title: Cisco IOS-image upgraden (algemene procedure)
category: cisco
subcategory: Beheer
description: Algemene stappen en waarschuwingen om een Cisco IOS-image te controleren, naar flash te kopiëren, te laten opstarten en na te controleren, met aanwijzingen waar platformdetails verschillen.
kind: procedure
platform: Cisco IOS (klassiek); IOS XE werkt deels anders
version: Algemene procedure; details per platform en versie
difficulty: gevorderd
tech: [Cisco IOS, TFTP, flash, boot system]
tags: [cisco, ios upgrade, firmware, image, flash, copy tftp flash, boot system, verify md5, show boot, reload, software upgrade, ios xe, install mode, bundle mode]
wp: [B1-K2-W2, B1-K2-W1]
related: [cisco-configuratie-opslaan-back-uppen, cisco-config-register-uitleg, cisco-wachtwoordherstel-rommon-concept, cisco-ios-iosxe-nxos-verschillen]
rights: Privileged EXEC (enable); fysieke toegang is aan te raden
status: unverified
errorcodes: []
source: Cisco release notes en upgradehandleiding van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een nieuwere IOS-versie installeren om bugs of beveiligingslekken op te lossen of een functie beschikbaar te maken. Dit artikel beschrijft de algemene aanpak. De exacte stappen verschillen per platform; de release notes en de upgradehandleiding van jouw model zijn leidend.

> [!VERIFIEER] Dit artikel is een algemene procedure. Bestandsnamen, het gedrag van `boot system`, de aanwezigheid van install mode (IOS XE) en de ondersteunde upgradepaden moeten per platform en versie worden gecontroleerd.

## Voor je begint

- Lees de release notes: ondersteunde hardware, minimaal geheugen (DRAM en flash), bekende problemen en het upgradepad.
- Controleer of er genoeg vrije ruimte in flash is voor de nieuwe image.
- Maak een back-up van de configuratie (zie het artikel over opslaan en back-uppen).
- Plan een onderhoudsvenster: een upgrade vergt meestal een herstart, waarbij het apparaat tijdelijk niet beschikbaar is.
- Zorg dat je consoletoegang hebt voor het geval het apparaat niet normaal opstart.

## Huidige situatie vastleggen

```cisco safe
show version
show boot
dir flash:
show running-config
```

Noteer de huidige imagenaam (`System image file is ...`), versie en vrije ruimte.

## Procedure (klassieke IOS-aanpak, illustratie)

```cisco change
copy tftp: flash:
verify /md5 flash:<imagebestand>.bin
configure terminal
boot system flash:<imagebestand>.bin
end
copy running-config startup-config
reload
```

- `copy tftp: flash:` vraagt interactief om serveradres en bestandsnaam. Een snellere en veiligere variant is vaak een bestandsserver met SCP, FTP of HTTP waar het platform dat toestaat.
- `verify /md5` berekent de hash; vergelijk die met de waarde op de downloadpagina van Cisco. Een afwijking betekent een corrupte of onjuiste download: niet gebruiken.
- `boot system` bepaalt welke image bij de volgende start wordt geladen. Zonder dit commando kiest het apparaat zelf een image volgens platformregels.

> [!GEVAAR] Een herstart (`reload`) onderbreekt het netwerkverkeer via dit apparaat. Een onjuiste of beschadigde image kan ertoe leiden dat het apparaat niet meer opstart en in ROMMON terechtkomt. Zorg voor consoletoegang en een geteste terugvalmogelijkheid voor je `reload` uitvoert.

## Bij IOS XE

Veel IOS XE-platformen (bijvoorbeeld Catalyst 9000) kennen **install mode**, waarbij pakketten worden toegevoegd, geactiveerd en bevestigd met `install`-commando's. De flow en de ondersteunde modi verschillen per versie.

> [!VERIFIEER] Controleer de exacte install-mode-syntaxis in de upgradehandleiding van je IOS XE-versie voordat je begint. Dit artikel geeft die niet omdat ze niet live is gecontroleerd.

## Controle achteraf

```cisco safe
show version
show boot
dir flash:
show running-config
show ip interface brief
```

Controleer:

1. De nieuwe versie wordt getoond bij `System image file` en in de versieregel.
2. De configuratie is intact (`show running-config` vs. je back-up).
3. Interfaces zijn weer `up/up` en bereikbaarheid is hersteld.
4. Routing- en spanning-treestatus zijn zoals voor de upgrade.

## Veelvoorkomende fouten

- Niet genoeg ruimte in flash: oude, ongebruikte images verwijderen is een wijziging die je alleen doet als je zeker weet welke image actief is.
- Apparaat start in ROMMON: de image ontbreekt, is beschadigd of de bootvolgorde klopt niet (`boot system`, config-register).
- Onverwacht oude versie na herstart: `boot system` is niet opgeslagen met `copy running-config startup-config`.
- Licentie- of featureset-conflicten: de nieuwe image bevat niet de benodigde licentie of featureset.

---
id: cisco-wachtwoordherstel-rommon-concept
title: Cisco wachtwoordherstel en ROMMON (concept en algemene stappen)
category: cisco
subcategory: Beheer
description: Hoe wachtwoordherstel op een Cisco-apparaat in principe werkt via ROMMON en het config-register, met de algemene stappen voor een router en een Catalyst-switch en de risico's.
kind: procedure
platform: Cisco IOS-router en Catalyst-switch; stappen verschillen per model en hardware
version: Concept; exacte ROMMON-commando's per platform
difficulty: gevorderd
tech: [Cisco IOS, ROMMON, config-register]
tags: [cisco, wachtwoordherstel, password recovery, rommon, confreg, config-register, 0x2142, 0x2102, enable secret vergeten, break, ctrl+break, flash_init, mode-knop, recovery]
wp: [B1-K2-W2, P2-K2-W1]
related: [cisco-config-register-uitleg, cisco-terminalprogrammas-console, cisco-factory-reset-write-erase, cisco-configuratie-opslaan-back-uppen]
rights: Fysieke toegang en consoleverbinding tot het apparaat
status: unverified
errorcodes: []
source: Cisco Password Recovery-procedures per platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als het enable-wachtwoord of beheerwachtwoord is vergeten, kun je met fysieke toegang meestal de toegang herstellen door het apparaat zonder startup-config te laten starten. Dit is bedoeld voor eigen apparatuur of apparatuur waarvoor je toestemming hebt.

> [!VERIFIEER] Wachtwoordherstel verschilt sterk per platform en IOS-versie (router, Catalyst 2960/3560/9000, ISR, enz.). De stappen hieronder zijn het algemene concept. Volg de officiële procedure voor je exacte model. Sommige apparaten kunnen herstel uitschakelen (bijvoorbeeld via `no service password-recovery`); dan is herstel alleen mogelijk met het wissen van de configuratie.

> [!WAARSCHUWING] Wachtwoordherstel vereist fysieke toegang en dat is ook de reden dat het kan. Beperk daarom fysieke toegang tot netwerkapparatuur. Gebruik deze procedure niet op apparaten waarvoor je geen toestemming hebt.

## Concept

1. Verbind met de console (zie het artikel over terminalprogramma's).
2. Onderbreek het opstarten om in **ROMMON** te komen (een minimale bootloader met een eigen prompt, vaak `rommon 1 >`). Op routers gebeurt dat met een Break-signaal tijdens het opstarten; op Catalyst-switches vaak door tijdens het opstarten de Mode-knop in te houden.
3. Zorg dat het apparaat de opgeslagen configuratie niet laadt (router: config-register `0x2142`; switch: configuratiebestand tijdelijk hernoemen).
4. Start op, kom zonder wachtwoord in Privileged EXEC.
5. Laad de oude configuratie handmatig terug, stel een nieuw wachtwoord in, herstel het normale gedrag en sla op.

## Algemeen voorbeeld voor een router (illustratie)

In ROMMON:

```text output
rommon 1 > confreg 0x2142
rommon 2 > reset
```

Na het opstarten, zonder de setup-dialoog:

```cisco change admin
enable
copy startup-config running-config
configure terminal
enable secret <nieuw-wachtwoord>
config-register 0x2102
end
copy running-config startup-config
reload
```

> [!LET OP] Het commando `copy startup-config running-config` laadt de oude configuratie, inclusief `shutdown` op interfaces als die er stonden. Controleer daarna met `show ip interface brief` of interfaces `no shutdown` nodig hebben (op routers zijn interfaces standaard uit zodra de configuratie ontbreekt).

> [!VERIFIEER] De exacte ROMMON-commando's (`confreg`, `reset` of `i`) en de toegang tot ROMMON verschillen per router. Controleer ze voor jouw model.

## Algemeen voorbeeld voor een Catalyst-switch (illustratie)

Het concept is: in ROMMON-achtige modus het bestandssysteem initialiseren, het configuratiebestand hernoemen, opstarten, het bestand terugzetten en nieuwe wachtwoorden instellen.

> [!VERIFIEER] De commando's (onder andere `flash_init`, `dir flash:` en `rename`) en de naam van het configuratiebestand verschillen per switchmodel en versie. Gebruik de officiële Cisco-procedure voor jouw platform.

## Controle achteraf

```cisco safe
show version
show running-config
show startup-config
```

Controleer dat de `Configuration register` weer `0x2102` is (of de gebruikelijke waarde voor jouw platform), dat de configuratie compleet is en dat het nieuwe wachtwoord bewaard is in de startup-config.

## Veelvoorkomende fouten

- Config-register niet teruggezet: de volgende herstart laadt de startup-config niet en het apparaat lijkt "leeg".
- Opgeslagen vóór de oude configuratie terug was: de oude configuratie wordt overschreven met een lege.
- Toegang tot ROMMON lukt niet: verkeerde Break-toetscombinatie in het terminalprogramma of verkeerde console-instellingen.

---
id: cisco-config-register-uitleg
title: Cisco config-register (0x2102 en 0x2142) uitgelegd
category: cisco
subcategory: Beheer
description: Wat het config-register van een Cisco-router is, wat de waarden 0x2102 en 0x2142 betekenen, hoe je de waarde leest en wijzigt en welke risico's er zijn.
kind: concept
platform: Cisco IOS-routers; schakelaars en nieuwere platforms kunnen anders omgaan met het register
version: Concept; details per platform controleren
difficulty: gevorderd
tech: [Cisco IOS, ROMMON]
tags: [cisco, config-register, configuration register, 0x2102, 0x2142, rommon, confreg, boot field, ignore nvram, show version, bootvolgorde]
wp: [B1-K2-W2]
related: [cisco-wachtwoordherstel-rommon-concept, cisco-ios-image-upgraden, cisco-show-commandos-spiekbrief]
rights: Privileged EXEC (enable); voor wijzigen configuratiemodus
status: unverified
errorcodes: []
source: Cisco documentatie over het config-register van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het config-register is een 16-bits waarde die bepaalt hoe een Cisco-router opstart: welke image wordt geladen, of de opgeslagen configuratie wordt gebruikt en soms de consolesnelheid. Je komt het tegen bij wachtwoordherstel en problemen met opstarten.

> [!VERIFIEER] Betekenis van individuele bits en de standaardwaarde verschillen per platform. De hieronder genoemde waarden gelden voor veel klassieke IOS-routers; controleer ze voor jouw model.

## Veelvoorkomende waarden

| Waarde | Gebruikelijke betekenis |
|---|---|
| `0x2102` | Normale standaardwaarde: laadt IOS uit flash en gebruikt de startup-config |
| `0x2142` | Slaat de startup-config in NVRAM over (wachtwoordherstel); IOS start normaal |

Het laatste cijfer (het boot field) bepaalt de bootmodus; de rest regelt onder andere het negeren van NVRAM en de consolesnelheid.

## Waarde lezen

```cisco safe
show version
```

Zoek in de uitvoer de regel `Configuration register is 0x2102`. Staat er twee waarden (bijvoorbeeld `0x2102 (will be 0x2142 at next reload)`), dan is de waarde gewijzigd maar de herstart nog niet uitgevoerd.

## Waarde wijzigen

```cisco change admin
configure terminal
config-register 0x2102
end
copy running-config startup-config
```

De wijziging werkt pas na de volgende herstart. In ROMMON kun je het register met `confreg` instellen.

> [!WAARSCHUWING] Een foutieve waarde kan ervoor zorgen dat de router in ROMMON blijft hangen of de startup-config niet meer laadt. Noteer de oorspronkelijke waarde voor je iets wijzigt.

## Controle achteraf

```cisco safe
show version
show startup-config
```

## Veelvoorkomende fouten

- Na wachtwoordherstel `0x2142` laten staan: bij de volgende herstart wordt de configuratie overgeslagen.
- Waarde ingesteld maar niet herstart en dan denken dat het niet werkt.
- Het register wordt verward met `startup-config`: het register bepaalt of de startup-config wordt gelezen, niet wat erin staat.


---
id: cisco-debug-veilig-gebruiken
title: Cisco debug-commando's veilig gebruiken (undebug all, terminal monitor)
category: cisco
subcategory: Troubleshooting
description: Hoe je debug op een Cisco-apparaat inzet zonder de productie te raken, met een ACL-filter, terminal monitor, logging en altijd een snelle uitweg met undebug all.
kind: procedure
platform: Cisco IOS en IOS XE; beschikbare debug-opties verschillen per platform en versie
version: Algemeen; debug-onderwerpen per IOS-versie controleren
difficulty: gevorderd
tech: [Cisco IOS, debug]
tags: [cisco, debug, undebug all, no debug all, debug ip packet, terminal monitor, terminal no monitor, show debugging, logging buffered, cpu, productie, debug ip icmp, troubleshooten, risico, veilig debuggen]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-troubleshooting-osi-methode, cisco-show-commandos-spiekbrief, cisco-logging-klok-ntp, cisco-terminal-tips-pipes-do]
rights: Privileged EXEC (enable); privilege level 15 is in de praktijk nodig
status: practice
errorcodes: []
source: Cisco IOS Debug Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `debug` laat een apparaat realtime zien wat het proces intern doet: pakketten, protocolberichten, statuswijzigingen. Dat is krachtig, maar debug kost CPU-tijd en de uitvoer kan een apparaat onbereikbaar maken. Gebruik eerst `show`-commando's. Pak debug alleen erbij als een show-commando het antwoord niet geeft.

## Gevaren

- Elke gedebugde gebeurtenis wordt als logregel naar de console of sessie gestuurd. Op een drukke router kan `debug ip packet` zo veel regels geven dat de CPU hoog oploopt en de console of je SSH-sessie niet meer reageert.
- Console-uitvoer is traag (9600 baud). Veel logregels naar de console vertragen het apparaat extra.
- Debug zonder filter zet alles aan wat onder dat onderwerp valt, ook verkeer van andere gebruikers.

> [!GEVAAR] Gebruik `debug ip packet` nooit zonder ACL op een productieapparaat. Het kan het apparaat dermate belasten dat je niet meer kunt inloggen om het uit te zetten. Houd daarom altijd een console- of tweede sessie open en kijk eerst naar de CPU-belasting.

## Voorbereiding

```cisco safe
show processes cpu
show debugging
show users
```

`show debugging` toont welke debugs al aanstaan. Zo voorkom je dat een eerdere beheerder een debug heeft laten staan.

## Werkwijze in stappen

1. Controleer de CPU met `show processes cpu`. Is die al hoog, debug dan niet.
2. Schakel logging naar de console terug of uit, zodat de console het apparaat niet vertraagt.
3. Zet logging naar de buffer aan, zodat je de uitvoer later rustig kunt lezen.
4. Gebruik bij SSH of Telnet `terminal monitor` om de uitvoer in je eigen sessie te zien.
5. Zet de debug aan met een zo smal mogelijk onderwerp en, waar mogelijk, een ACL-filter.
6. Reproduceer het probleem, lees de uitvoer en zet daarna direct alles uit.

```cisco change
configure terminal
no logging console
logging buffered 64000
end
terminal monitor
```

`terminal monitor` geldt alleen voor je huidige sessie en verdwijnt bij uitloggen. De vorm `terminal no monitor` zet het weer uit.

## Voorbeeld met filter

Een smalle debug op alleen ICMP:

```cisco change
debug ip icmp
```

Een pakketdebug beperkt met een ACL die alleen verkeer tussen twee hosts toestaat (voorbeeldadressen):

```cisco change
configure terminal
access-list 150 permit ip host 192.168.10.10 host 192.168.20.20
access-list 150 permit ip host 192.168.20.20 host 192.168.10.10
end
debug ip packet 150
```

> [!VERIFIEER] Of `debug ip packet` ook verkeer toont dat in hardware (CEF) wordt doorgestuurd verschilt per platform. Op veel apparaten zie je alleen pakketten die via de CPU gaan (process switching). Controleer dit in de documentatie van je model.

## Alles uitzetten

```cisco change
undebug all
```

Gelijkwaardig zijn `no debug all` en de afkorting `u all`. Controleer daarna:

```cisco safe
show debugging
```

Verwachte uitvoer als alles uit staat (illustratie):

```text output
(geen regels, of een melding dat er geen debugs actief zijn)
```

## Controle achteraf

```cisco safe
show processes cpu
show logging
```

- De CPU is weer op een normaal niveau.
- De logbuffer bevat de debuguitvoer die je nodig had; bewaar de relevante regels in je ticket (zonder wachtwoorden of publieke IP-adressen van klanten).

## Veelvoorkomende fouten

- `debug ip packet` zonder ACL aanzetten en de sessie kwijtraken.
- Vergeten te `undebug all` na afloop, waardoor de debug uren doorloopt.
- Geen `terminal monitor` gebruiken en dan denken dat er geen uitvoer is: bij SSH zie je debug pas na `terminal monitor`.
- Logging naar de console laten staan tijdens een grote debug.
- Debug aanzetten op de verkeerde laag: eerst `show interfaces` of `show ip route` bekijken is vaak voldoende.

> [!TIP] Zijn er geen show-commando's die je verder helpen, overweeg dan een packet capture (bijvoorbeeld SPAN naar een laptop). Dat belast het apparaat doorgaans minder dan een uitgebreide debug.

---
id: cisco-troubleshooting-osi-methode
title: Cisco troubleshooting met het OSI-model: bottom-up, top-down en divide and conquer
category: cisco
subcategory: Troubleshooting
description: Drie systematische methoden om netwerkproblemen te zoeken op Cisco-apparatuur, met per OSI-laag de show-commando's die je daarbij gebruikt.
kind: concept
platform: Cisco IOS en IOS XE; methode geldt voor elk netwerk
version: Algemeen
difficulty: beginner
tech: [Cisco IOS, OSI, TCP/IP]
tags: [cisco, troubleshooting, osi, osi-model, bottom-up, top-down, divide and conquer, verdeel en heers, methode, diagnose, laag 1, laag 2, laag 3, layered troubleshooting, foutzoeken, systematisch]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-show-commandos-spiekbrief, cisco-diagnose-ping-werkt-niet, cisco-l2-troubleshooting-diagnosepad, cisco-routing-diagnosepad, cisco-show-interfaces-foutteller]
rights: User EXEC of Privileged EXEC (enable) voor de genoemde show-commando's
status: general
errorcodes: []
source: Algemene troubleshootingmethodiek (OSI-model), Cisco-trainingsmateriaal | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel storingen duren lang omdat de beheerder op goed geluk dingen probeert. Een vaste methode voorkomt dat je stappen overslaat en maakt je bevindingen overdraagbaar. Dit artikel beschrijft drie veelgebruikte aanpakken en koppelt de OSI-lagen aan show-commando's op Cisco IOS.

## De drie methoden

| Methode | Hoe | Wanneer geschikt |
|---|---|---|
| Bottom-up | Begin bij laag 1 (kabel, poort) en werk omhoog | Totale uitval, nieuwe installatie, vermoeden van fysiek probleem |
| Top-down | Begin bij de applicatie (laag 7) en werk omlaag | Eén applicatie of dienst werkt niet, rest van het netwerk wel |
| Divide and conquer | Begin in het midden (meestal laag 3, ping) en ga omhoog of omlaag, afhankelijk van het resultaat | Je hebt ervaring en een vermoeden; snelste methode bij gemengde symptomen |

Een vierde, aanvullende aanpak is **vergelijken**: zet een werkend systeem naast een falend systeem en zoek het verschil in configuratie.

## Lagen en bijbehorende commando's

| Laag | Vraag | Commando's |
|---|---|---|
| 1 Fysiek | Is er link? Kabel, optiek, poort heel? | `show interfaces status`, `show ip interface brief`, `show interfaces` (tellers) |
| 2 Datalink | Juiste VLAN, trunk, MAC-adres geleerd, STP in orde? | `show vlan brief`, `show interfaces trunk`, `show mac address-table`, `show spanning-tree` |
| 3 Netwerk | Juist IP-adres, masker, gateway, route? | `show ip interface brief`, `show ip route`, `ping`, `traceroute`, `show ip arp` |
| 4 Transport | Poort open, ACL of NAT in de weg? | `show access-lists`, `show ip nat translations` |
| 5-7 | Werkt de dienst zelf (DNS, DHCP, HTTP)? | Controle op de server, `show ip dhcp binding`, logs |

## Bottom-up in de praktijk

1. Controleer de poort: `show ip interface brief` en `show interfaces status`.
2. Staat de poort `up/up`? Zo niet, kijk naar kabel, tegenpartij en foutmeldingen in `show logging`.
3. Controleer VLAN en trunk.
4. Controleer IP-configuratie en route.
5. Controleer daarna ACL's, NAT en de applicatie.

```cisco safe
show ip interface brief
show interfaces status
show vlan brief
show interfaces trunk
show ip route
show access-lists
```

## Divide and conquer in de praktijk

Start met een ping van de ene eindhost naar de andere.

- **Ping lukt**: laag 1 tot 3 werken. Het probleem zit hoger, bijvoorbeeld een poortfilter, DNS of de applicatie zelf. Ga omhoog.
- **Ping mislukt**: probeer een ping naar de eigen default gateway. Lukt dat, dan zit het probleem voorbij de gateway (routering, ACL, andere kant). Lukt dat niet, dan zit het op laag 1 of 2 tussen host en gateway. Ga omlaag.

## Documenteer tijdens het werk

Schrijf op wat je test en wat het resultaat was, ook de mislukte stappen. Zo voorkom je dubbel werk en kun je het ticket overdragen.

## Veelvoorkomende fouten

- Meerdere wijzigingen tegelijk doorvoeren, waardoor je niet weet wat het probleem oploste.
- Niet bevestigen dat de klacht echt het apparaat betreft (DNS of wachtwoord van de gebruiker kan de oorzaak zijn).
- Uit gewoonte laag 1 overslaan en uren zoeken naar een loszittende patchkabel.
- Alleen de ene richting testen: ook het retourverkeer moet terug kunnen.
- Een oplossing niet verifiëren met een test die het oorspronkelijke probleem reproduceert.

> [!TIP] Vraag altijd: wat is er veranderd? Een recente wijziging in configuratie, kabel of firmware is bij veel storingen de oorzaak.

---
id: cisco-diagnose-geen-verbinding-tussen-vlans
title: Diagnosepad: geen verbinding tussen twee VLAN's op Cisco
category: cisco
subcategory: Troubleshooting
description: Stappenplan met beslismomenten voor als hosts in verschillende VLAN's elkaar niet bereiken, voor router-on-a-stick en Layer 3-switch (SVI).
kind: troubleshooting
platform: Cisco IOS en IOS XE (router en Layer 3-switch)
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, VLAN, inter-VLAN routing, SVI]
tags: [cisco, inter-vlan, inter vlan routing, vlan, geen verbinding, svi, router on a stick, subinterface, ip routing, default gateway, trunk, native vlan, diagnosepad, ping werkt niet tussen vlans]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-router-subinterfaces-inter-vlan, cisco-layer3-switch-ip-routing-svi, cisco-show-vlan-trunk-status, cisco-trunk-8021q-native-vlan, cisco-diagnose-ping-werkt-niet]
rights: Privileged EXEC (enable)
status: practice
errorcodes: []
source: Cisco IOS-documentatie voor inter-VLAN routing en VLAN's | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Symptoom

Host A in VLAN 10 (bijvoorbeeld 192.168.10.10/24) kan wel hosts in het eigen VLAN bereiken maar niet host B in VLAN 20 (bijvoorbeeld 192.168.20.10/24). Alle voorbeeldadressen hier zijn illustraties.

## Stap 1: werkt het binnen het eigen VLAN?

Ping vanaf host A naar een andere host in VLAN 10 en naar de default gateway (192.168.10.1).

- **Gateway onbereikbaar**: het probleem zit in laag 1 of 2 tussen host en gateway. Ga naar stap 2.
- **Gateway bereikbaar**: ga naar stap 4.

## Stap 2: juist VLAN op de toegangspoort

```cisco safe
show vlan brief
show interfaces status
show interfaces GigabitEthernet0/1 switchport
```

Controleer of de poort van de host in het verwachte VLAN zit (access VLAN) en `up` is. Een host in het verkeerde VLAN heeft een IP-adres uit een ander subnet dan zijn poort.

## Stap 3: trunk naar router of Layer 3-switch

```cisco safe
show interfaces trunk
```

- Staat het VLAN in de lijst `allowed` en in `forwarding`/actief op de trunk?
- Komen native VLAN's overeen aan beide kanten?
- Bestaat het VLAN op alle switches in het pad (`show vlan brief`)?

## Stap 4: gateway-configuratie

Router-on-a-stick:

```cisco safe
show ip interface brief
show running-config interface GigabitEthernet0/0.10
```

Controleer dat de subinterface `encapsulation dot1Q 10` heeft, het juiste IP-adres en dat de fysieke interface `no shutdown` heeft.

Layer 3-switch met SVI:

```cisco safe
show ip interface brief
show running-config | include ip routing
show running-config interface Vlan10
```

- De SVI staat alleen op `up/up` als het VLAN bestaat en er minstens een actieve poort in dat VLAN is.
- Zonder `ip routing` routeert een Layer 3-switch niet.

## Stap 5: routingtabel

```cisco safe
show ip route
```

Beide subnetten (192.168.10.0/24 en 192.168.20.0/24) moeten als `C` (connected) voorkomen. Ontbreekt er een, dan is de bijbehorende interface down of heeft hij geen IP-adres.

## Stap 6: hosts zelf

- Staat de default gateway op de host goed (het IP-adres van de SVI of subinterface)?
- Klopt het subnetmasker?
- Blokkeert de hostfirewall ICMP van andere subnetten? Windows-firewall blokkeert standaard vaak inkomende ping.

## Stap 7: ACL's

```cisco safe
show access-lists
show ip interface Vlan10
```

Een ACL op een SVI of subinterface kan verkeer tussen VLAN's stoppen. In `show ip interface` staat welke ACL inkomend of uitgaand is gekoppeld.

## Beslismomenten samengevat

| Waarneming | Waarschijnlijke oorzaak |
|---|---|
| Host kan eigen gateway niet pingen | Verkeerd VLAN, trunk, poort down |
| Gateway wel bereikbaar, ander VLAN niet | Routering, ACL, hostfirewall |
| Alleen één richting werkt | Ontbrekende route of firewall in de andere kant |
| Ping lukt, applicatie niet | Poortfilter of ACL op laag 4 |

## Controle achteraf

Ping van host A naar de gateway, daarna naar host B, en terug. Controleer `show ip arp` op de gateway: beide hosts moeten daar voorkomen.

```cisco safe
show ip arp
```

## Veelvoorkomende fouten

- `ip routing` vergeten op een Layer 3-switch.
- Het VLAN is niet aangemaakt op de switch, waardoor de SVI `down` blijft.
- De subinterface mist `encapsulation dot1Q <vlan>`.
- Het VLAN is niet toegestaan op de trunk (`switchport trunk allowed vlan`).
- Hosts hebben een statisch IP-adres met verkeerde gateway.

---
id: cisco-diagnose-geen-internet-via-router
title: Diagnosepad: geen internet via de Cisco-router
category: cisco
subcategory: Troubleshooting
description: Stappenplan met beslismomenten voor als clients achter een Cisco-router geen internet bereiken: van uplink en default route tot NAT en DNS.
kind: troubleshooting
platform: Cisco IOS en IOS XE (router)
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, routing, NAT, DNS]
tags: [cisco, geen internet, internet werkt niet, default route, nat, pat, dns, uplink, isp, ping 8.8.8.8, ip route 0.0.0.0, diagnosepad, wan, gateway of last resort]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-nat-troubleshooting, cisco-statische-routes-default-route, cisco-nat-pat-overload, cisco-diagnose-ping-werkt-niet, cisco-routingtabel-show-ip-route-lezen]
rights: Privileged EXEC (enable)
status: practice
errorcodes: []
source: Cisco IOS-documentatie voor IP-routering en NAT | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Symptoom

Clients in het LAN (voorbeeld 192.168.1.0/24) bereiken geen websites. De router is zelf wel bereikbaar. In dit artikel gebruiken we de documentatieadressen 203.0.113.0/24 voor de WAN-kant; ze komen in werkelijkheid van je provider.

## Stap 1: zit het probleem op de client of de router?

Ping vanaf de client naar de LAN-gateway van de router (192.168.1.1). Lukt dat niet, volg dan eerst het artikel over ping-problemen. Lukt het wel, ga verder.

## Stap 2: is de uplink up?

```cisco safe
show ip interface brief
show interfaces GigabitEthernet0/1
```

De WAN-interface moet `up/up` zijn en een IP-adres hebben (statisch of via DHCP). Bij DHCP op de WAN-kant: staat er een adres, of `unassigned`?

## Stap 3: kan de router zelf het internet bereiken?

```cisco safe
ping 203.0.113.1
ping 8.8.8.8
```

- Ping naar de ISP-gateway mislukt: probleem tussen router en provider (kabel, modem, VLAN-tag, providerstoring).
- Ping naar de gateway lukt, naar 8.8.8.8 niet: route of providerprobleem.
- Beide lukken: de router heeft internet. Ga naar stap 4.

## Stap 4: default route

```cisco safe
show ip route
show ip route 0.0.0.0
```

Zoek `Gateway of last resort is ... to network 0.0.0.0`. Staat er `not set`, dan mist de default route. Voorbeeld:

```cisco change
configure terminal
ip route 0.0.0.0 0.0.0.0 203.0.113.1
end
```

## Stap 5: NAT

Clients met private adressen (192.168.x.x) mogen nooit ongewijzigd het internet op. Controleer NAT:

```cisco safe
show ip nat translations
show ip nat statistics
show running-config | section nat
```

- Zijn `ip nat inside` en `ip nat outside` op de juiste interfaces gezet?
- Staat de NAT-regel met de juiste ACL en de uitgaande interface (`overload`)?
- Verloopt de ACL het juiste LAN-subnet?

Wordt er niets vertaald, dan matcht de ACL niet of staan inside/outside verkeerd. Zie het artikel over NAT-troubleshooting voor details.

## Stap 6: pingt de client een IP-adres, maar geen hostnaam?

Als `ping 8.8.8.8` vanaf de client werkt en `ping www.example.com` niet, ligt het aan DNS. Controleer:

- DNS-server op de client of in de DHCP-scope.
- Dat de router UDP/TCP 53 niet filtert.

> [!INFO] `ip domain-lookup` en `ip name-server` op de router gelden alleen voor DNS-opzoekingen door de router zelf, niet voor de clients.

## Stap 7: ACL's op de uplink

```cisco safe
show access-lists
show ip interface GigabitEthernet0/1
```

Een uitgaande of inkomende ACL op de WAN-interface kan retourverkeer blokkeren. Een ACL die alleen uitgaand verkeer toestaat maar geen retourverkeer (bijvoorbeeld zonder `established`-regel of stateful firewall) breekt de verbinding.

## Beslismomenten samengevat

| Waarneming | Waarschijnlijke oorzaak |
|---|---|
| WAN-interface down | Kabel, modem, provider |
| Router bereikt gateway, niet internet | Providerprobleem of ontbrekende route |
| Router bereikt internet, client niet | NAT, ACL, client-instelling |
| IP werkt, hostnaam niet | DNS |

## Controle achteraf

- Ping vanaf een client naar 8.8.8.8 en naar een hostnaam.
- `show ip nat translations` toont een nieuwe vertaling voor die client.

## Veelvoorkomende fouten

- NAT-ACL gebruikt een verkeerd wildcardmasker.
- `ip nat inside` en `outside` omgedraaid.
- Default route wijst naar een gateway die niet in het WAN-subnet ligt.
- Op de WAN-interface staat `shutdown`.
- DNS-server wijst naar een intern adres dat niet bereikbaar is.

---
id: cisco-diagnose-ping-werkt-niet
title: Diagnosepad: ping werkt niet op Cisco (beslismomenten)
category: cisco
subcategory: Troubleshooting
description: Stappenplan voor als een ping tussen twee apparaten mislukt, met beslismomenten per uitkomst: ARP, interface, route, ACL en hostfirewall.
kind: troubleshooting
platform: Cisco IOS en IOS XE; clientcommando's voorbeeld voor Windows
version: Algemeen
difficulty: beginner
tech: [Cisco IOS, ICMP, ARP]
tags: [cisco, ping, ping werkt niet, request timed out, destination host unreachable, icmp, arp, diagnosepad, timeout, unreachable, bereikbaarheid, connectivity, beslismoment]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-troubleshooting-osi-methode, cisco-ping-traceroute-uitvoer-lezen, cisco-diagnose-geen-verbinding-tussen-vlans, cisco-diagnose-geen-internet-via-router, cisco-l2-troubleshooting-diagnosepad]
rights: Privileged EXEC (enable); ping zelf werkt ook in User EXEC
status: practice
errorcodes: []
source: Cisco IOS-documentatie voor ping en IP-troubleshooting | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Symptoom

Een ping van A naar B mislukt (timeout of unreachable). Dit pad leidt je met beslismomenten naar de oorzaak. Voorbeeldadressen: A = 192.168.1.10, gateway = 192.168.1.1, B = 10.0.0.20.

## Stap 1: lees het type fout

- **Request timed out** (Windows) of `.` in IOS: er kwam geen antwoord. Pakket weggegooid, geen route terug of firewall.
- **Destination host unreachable**: het apparaat dat dit meldt, kan het pakket niet doorsturen of de host niet via ARP vinden. Kijk wie het meldt: de eigen host (geen ARP-antwoord) of een router onderweg.
- **U** in IOS: een router meldt unreachable.

## Stap 2: ping de eigen gateway

- **Lukt niet**: laag 1 of 2 of verkeerde IP-instelling. Ga naar stap 3.
- **Lukt**: ga naar stap 5.

## Stap 3: lokale controle (laag 1 en 2)

Op de switch:

```cisco safe
show interfaces status
show vlan brief
show mac address-table
show interfaces GigabitEthernet0/1
```

- Is de poort `connected` en in het goede VLAN?
- Staat het MAC-adres van de host in de tabel op de verwachte poort?
- Veel input errors of CRC-fouten wijzen op kabel of duplexprobleem.

Op de client: controleer IP-adres, masker en gateway (`ipconfig /all` op Windows). Een 169.254.x.x-adres betekent dat de client geen DHCP-antwoord kreeg.

## Stap 4: ARP

Op de router of Layer 3-switch:

```cisco safe
show ip arp
```

Een vermelding `Incomplete` voor het adres van de host betekent dat de router een ARP-verzoek stuurde maar geen antwoord kreeg.

## Stap 5: route naar het doel

```cisco safe
show ip route 10.0.0.20
show ip route
```

- Geen route: voeg een route toe of corrigeer het routeringsprotocol.
- Wel route naar het doel: controleer ook of het **retourpad** een route naar 192.168.1.0/24 heeft. Een ontbrekende terugroute geeft timeouts, terwijl de heenweg werkt.

## Stap 6: traceroute

```cisco safe
traceroute 10.0.0.20
```

De laatste hop die antwoordt is de grens van het probleem; de volgende hop is vaak de schuldige.

## Stap 7: ACL, NAT en firewall

```cisco safe
show access-lists
show ip interface GigabitEthernet0/0
```

Controleer of een ACL ICMP blokkeert. Controleer ook de hostfirewall op het doel: Windows blokkeert inkomende echo-verzoeken standaard in veel profielen.

## Stap 8: test vanaf het apparaat zelf

Ping vanaf de router met een bepaald bronadres, om te zien of het retourpad klopt:

```cisco safe
ping 10.0.0.20 source GigabitEthernet0/0
```

## Beslismomenten samengevat

| Uitkomst | Betekenis | Volgende stap |
|---|---|---|
| Gateway niet bereikbaar | Laag 1/2 of hostconfiguratie | Poort, VLAN, kabel, IP-instelling |
| ARP `Incomplete` | Doel antwoordt niet op laag 2 | Doel aan, VLAN, firewall, kabel |
| Gateway ja, doel nee, geen route | Routering | Route toevoegen |
| Route aanwezig, nog timeout | Retourpad of ACL | Terugroute en ACL's |
| IP-ping ok, applicatie niet | Laag 4-7 | Poort, ACL, service |

## Controle achteraf

Herhaal de ping die oorspronkelijk faalde, in beide richtingen. Test daarna de echte applicatie.

## Veelvoorkomende fouten

- Alleen vanaf één kant testen.
- De hostfirewall niet in de beoordeling meenemen.
- Een ping van de router zonder `source` testen terwijl clients een ander bronadres gebruiken.
- Timeouts als bewijs voor een kabelfout zien terwijl het een ontbrekende route is.

---
id: cisco-ping-traceroute-uitvoer-lezen
title: Cisco ping en traceroute: uitvoer en symbolen lezen
category: cisco
subcategory: Troubleshooting
description: Wat de tekens in een IOS-ping (!, ., U) en de regels in traceroute betekenen, hoe je een uitgebreide ping gebruikt en hoe je een MTU-probleem opspoort.
kind: reference
platform: Cisco IOS en IOS XE; opties van extended ping verschillen per versie
version: Algemeen
difficulty: beginner
tech: [Cisco IOS, ICMP, traceroute]
tags: [cisco, ping, traceroute, extended ping, uitgebreide ping, source, repeat, size, df-bit, mtu, uitvoer, symbolen, uitroepteken, punt, U, ttl, hop]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-diagnose-ping-werkt-niet, cisco-troubleshooting-osi-methode, cisco-diagnose-geen-internet-via-router]
rights: User EXEC of Privileged EXEC; extended ping vraagt Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS Network Management Command Reference (ping, traceroute) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Basisgebruik

```cisco safe
ping 192.168.1.1
traceroute 10.0.0.20
```

Voorbeelduitvoer van een geslaagde ping (illustratie):

```text output
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 192.168.1.1, timeout is 2 seconds:
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms
```

## Betekenis van de tekens

| Teken | Betekenis |
|---|---|
| `!` | Antwoord ontvangen |
| `.` | Timeout: geen antwoord binnen de tijd |
| `U` | Destination unreachable ontvangen |
| `N` | Network unreachable |
| `P` | Protocol unreachable |
| `M` | Pakket kon niet gefragmenteerd worden (DF-bit gezet) |
| `Q` | Source quench |
| `?` | Onbekend pakkettype |

Het eerste pakket van een ping geeft vaak `.` terwijl de rest `!` is: het apparaat moest eerst ARP doen. `.!!!!` is dus meestal normaal.

## Uitgebreide ping

Een extended ping begint met `ping` zonder argumenten en vraagt interactief om opties zoals protocol, doeladres, aantal herhalingen, pakketgrootte en bronadres. Een compactere vorm:

```cisco safe
ping 10.0.0.20 source GigabitEthernet0/0 repeat 100 size 1400
```

> [!VERIFIEER] De volledige trefwoorden op de commandoregel (`repeat`, `size`, `df-bit`) zijn versie- en platformafhankelijk. Gebruik de interactieve vorm of controleer met `ping ?`.

Toepassingen:

- **Bronadres kiezen** (`source`): controleert of het doel terug kan routeren naar het juiste subnet, niet alleen naar de uitgaande interface.
- **Grote pakketten** met de DF-bit controleren op MTU-problemen: groeit de grootte en verschijnt `M`, dan is de MTU onderweg kleiner.
- **Langdurig testen** met veel herhalingen om pakketverlies op te sporen.

## Traceroute lezen

Voorbeeld (illustratie):

```text output
Type escape sequence to abort.
Tracing the route to 10.0.0.20
  1 192.168.1.1 1 msec 1 msec 1 msec
  2 172.16.0.2 3 msec 2 msec 2 msec
  3 * * *
```

- Elke regel is een hop. Drie tijden zijn drie probes.
- `* * *` betekent dat die hop niet antwoordt. Dat is een probleem of een router die niet op TTL-verlopen antwoordt of ICMP filtert.
- Zie je `!H`, `!N` of `!P` achter een hop, dan meldt die hop host, netwerk of protocol onbereikbaar.

> [!VERIFIEER] Controleer de exacte betekenis van de `!`-symbolen in traceroute in de documentatie van je IOS-versie.

## Controle achteraf

Gebruik dezelfde test voor en na je wijziging en vergelijk de uitvoer. Noteer het succespercentage en de tijden.

## Veelvoorkomende fouten

- Een ping naar het eigen interfaceadres als bewijs voor connectiviteit zien: dat test alleen de lokale stack.
- `* * *` aan het eind van een traceroute als bewijs zien dat het doel stuk is; het doel kan ICMP filteren terwijl de applicatie werkt.
- De test met een andere bronkant uitvoeren dan de client gebruikt.

---
id: cisco-loopbescherming-stp-storm-control
title: Loopbescherming op Cisco-switches: STP, BPDU guard en storm control
category: cisco
subcategory: Troubleshooting
description: Hoe je een Layer 2-loop herkent en beperkt, met STP, PortFast met BPDU guard, loop guard en storm control, en wat de symptomen en controles zijn.
kind: concept
platform: Cisco IOS en IOS XE (Catalyst-switch)
version: Algemeen; ondersteuning van storm control en loop guard per model
difficulty: gevorderd
tech: [Cisco IOS, STP, BPDU guard, storm control]
tags: [cisco, loop, layer 2 loop, broadcast storm, spanning tree, stp, portfast, bpdu guard, loop guard, root guard, storm-control, errdisable, mac flapping, switching loop, beveiliging]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-show-spanning-tree-lezen, cisco-l2-troubleshooting-diagnosepad, cisco-err-disabled-diagnose, cisco-unused-ports-beveiligen, cisco-switch-hardening]
rights: Privileged EXEC; Global configuration voor wijzigingen
status: practice
errorcodes: []
source: Cisco Catalyst Layer 2 Configuration Guide (STP en Storm Control) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Probleem

Ethernet-frames hebben geen TTL. Als er een lus bestaat tussen switches (bijvoorbeeld een patchkabel tussen twee poorten van dezelfde switch) blijven broadcasts eeuwig rondgaan. Het resultaat is een **broadcast storm**: het netwerk wordt traag of valt uit, switch-CPU's lopen vol en MAC-tabellen raken in beweging (MAC flapping).

## Symptomen

- Het hele VLAN of netwerk wordt plotseling zeer traag of onbereikbaar.
- Switch-LED's knipperen op alle poorten tegelijk.
- Hoge CPU: `show processes cpu`.
- Logmeldingen over MAC-adressen die tussen poorten verspringen.
- Tellers voor broadcasts lopen snel op in `show interfaces`.

## Beschermingslagen

| Mechanisme | Doel |
|---|---|
| Spanning Tree Protocol (STP) | Blokkeert redundante paden zodat er geen lus ontstaat |
| PortFast + BPDU guard | Toegangspoort zet zichzelf uit als er onverwacht een switch (BPDU) wordt aangesloten |
| Root guard | Voorkomt dat een poort een andere switch als root accepteert |
| Loop guard | Voorkomt dat een poort doorschakelt als BPDU's plotseling ontbreken |
| Storm control | Begrenst broadcast-, multicast- of unicasttrafiek op een poort |

## Controle van de huidige situatie

```cisco safe
show spanning-tree summary
show spanning-tree
show processes cpu
show interfaces GigabitEthernet0/1 | include broadcasts
```

## PortFast en BPDU guard op toegangspoorten

```cisco change admin
configure terminal
interface range FastEthernet0/1 - 24
 switchport mode access
 spanning-tree portfast
 spanning-tree bpduguard enable
end
```

Alleen op poorten naar eindapparaten gebruiken, nooit naar andere switches.

## Storm control

```cisco change admin
configure terminal
interface FastEthernet0/1
 storm-control broadcast level 20
end
```

Het getal is een percentage van de linkcapaciteit. Boven dat niveau worden broadcasts op de poort afgeknepen. Een waarde van 20 is een illustratie; kies een waarde die past bij je netwerk.

> [!VERIFIEER] De opties van `storm-control` (actie `shutdown` of `trap`, eenheden) verschillen per platform. Controleer `storm-control ?` op je model.

## Herstellen bij een actieve loop

1. Zoek de lus: koppel recent toegevoegde kabels los, of zet verdachte poorten uit.
2. Als de switch niet meer bereikbaar is, gebruik de console.
3. Zet een verdachte poort uit:

```cisco change admin
configure terminal
interface GigabitEthernet0/3
 shutdown
end
```

4. Controleer daarna de STP-topologie en herstel pas aan het einde.

## Controle achteraf

```cisco safe
show spanning-tree summary
show interfaces status
show logging
```

- CPU weer normaal.
- Geen MAC-flapmeldingen meer.
- Een poort met `err-disabled` herstel je pas als de oorzaak is weggenomen (zie het artikel over err-disabled).

## Veelvoorkomende fouten

- BPDU guard op een poort naar een switch of access point: de poort gaat uit.
- STP uitzetten omdat het "problemen geeft". Daarmee haal je de lusbescherming weg.
- PortFast op een trunk naar een andere switch.
- Een niet-gedocumenteerde patchkabel tussen twee wandpoorten (vooral bij kleine desktop-switches).

> [!WAARSCHUWING] `spanning-tree bpduguard enable` zet een poort in err-disabled bij ontvangst van een BPDU. Controleer voor activering dat er geen switch of access point met STP aan de poort hangt.

---
id: cisco-err-disabled-diagnose
title: Cisco poort in err-disabled: oorzaak vinden en herstellen
category: cisco
subcategory: Troubleshooting
description: Wat err-disabled betekent, hoe je de oorzaak uit de logs en show-commando's haalt en hoe je een poort veilig herstelt, inclusief automatisch herstel.
kind: troubleshooting
platform: Cisco IOS en IOS XE (Catalyst-switch)
version: Algemeen; beschikbare oorzaken verschillen per model
difficulty: gemiddeld
tech: [Cisco IOS, errdisable, port security, BPDU guard]
tags: [cisco, err-disabled, errdisable, poort uit, port security violation, bpduguard, psecure-violation, link-flap, udld, errdisable recovery, shutdown, no shutdown, poort herstellen, show interfaces status err-disabled]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-loopbescherming-stp-storm-control, cisco-port-security-dhcp-snooping-dai, cisco-show-commandos-spiekbrief, cisco-interface-flapping-diagnose]
rights: Privileged EXEC (enable); Global configuration voor herstel
status: practice
errorcodes: []
source: Cisco Catalyst Layer 2 Configuration Guide (errdisable) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Symptoom

Een switchpoort is uit, de LED is uit of oranje en `show interfaces status` toont `err-disabled`. De switch heeft de poort zelf uitgezet omdat een beveiligingsfunctie of foutdetectie iets afwijkends zag.

## Stap 1: bevestig de status

```cisco safe
show interfaces status err-disabled
show interfaces status
```

Voorbeeld (illustratie):

```text output
Port      Name   Status       Reason               Err-disabled Vlans
Fa0/7            err-disabled psecure-violation
```

## Stap 2: bepaal de oorzaak

```cisco safe
show logging
show errdisable recovery
```

De logregel bij het moment van uitschakelen noemt de reden. Veelvoorkomende redenen:

| Reden | Betekenis |
|---|---|
| psecure-violation | Port security: te veel of onbekende MAC-adressen |
| bpduguard | BPDU ontvangen op een PortFast-poort |
| link-flap | Poort wisselde te vaak tussen up en down |
| udld | Eenrichtingsverbinding gedetecteerd |
| loopback | Lus gedetecteerd op de poort |

## Stap 3: neem de oorzaak weg

Herstel de poort **pas nadat** de oorzaak weg is:

- Port security: verwijder het onbekende apparaat of pas de toegestane MAC-adressen aan.
- BPDU guard: haal de onverwachte switch of het access point weg, of zet PortFast uit als dit een bewuste uplink is.
- Link-flap: vervang kabel of controleer het aangesloten apparaat.

## Stap 4: poort herstellen

```cisco change admin
configure terminal
interface FastEthernet0/7
 shutdown
 no shutdown
end
```

Zet de poort eerst uit en dan weer aan: dat is de gebruikelijke manier om `err-disabled` te wissen. Komt de poort direct weer in err-disabled, dan is de oorzaak niet weggenomen.

## Optioneel: automatisch herstel

```cisco change admin
configure terminal
errdisable recovery cause bpduguard
errdisable recovery interval 300
end
```

De poort wordt na het interval (hier 300 seconden) automatisch weer ingeschakeld. Is de oorzaak er nog, dan valt de poort weer uit. Gebruik dit niet voor port security op poorten waar een inbreuk echt onderzocht moet worden.

> [!VERIFIEER] De beschikbare `errdisable recovery cause`-opties en het standaardinterval verschillen per platform. Controleer `errdisable recovery cause ?`.

## Controle achteraf

```cisco safe
show interfaces status
show interfaces FastEthernet0/7
show errdisable recovery
```

De poort moet `connected` zijn. Controleer na enkele minuten opnieuw dat hij niet terugvalt.

## Veelvoorkomende fouten

- Alleen `no shutdown` zonder voorafgaande `shutdown`: dat wist de err-disabled-status niet altijd.
- De poort herstellen zonder de oorzaak op te lossen.
- Automatisch herstel aanzetten en daardoor een terugkerende loop of beveiligingsinbreuk niet opmerken.
- De logging niet bekijken en blind gokken naar de oorzaak.

---
id: cisco-interface-flapping-diagnose
title: Diagnosepad: Cisco-interface flapt (up en down)
category: cisco
subcategory: Troubleshooting
description: Een link die steeds wisselt tussen up en down opsporen: kabel, optiek, duplex, STP, tegenpartij en energiebeheer, met de controles in de logs en tellers.
kind: troubleshooting
platform: Cisco IOS en IOS XE
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, Ethernet, SFP]
tags: [cisco, flapping, link flap, up down, interface resets, carrier transitions, kabel, sfp, glasvezel, optiek, link-flap, linkstatus, show logging, line protocol, instabiele verbinding]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-err-disabled-diagnose, cisco-duplex-speed-mismatch, cisco-show-interfaces-foutteller, cisco-troubleshooting-osi-methode]
rights: Privileged EXEC (enable)
status: practice
errorcodes: []
source: Cisco IOS Interface and Hardware Component Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Symptoom

Een interface gaat herhaaldelijk omlaag en omhoog. Gebruikers merken haperende verbindingen, verbroken sessies of regelmatig hernieuwd DHCP.

## Stap 1: bevestig in de logs

```cisco safe
show logging
```

Zoek herhaalde regels met `%LINK-3-UPDOWN` en `%LINEPROTO-5-UPDOWN` voor dezelfde interface en let op de tijdstippen. Controleer eerst of de klok klopt (`show clock`), anders zijn de tijden niet te vergelijken.

## Stap 2: tellers van de interface

```cisco safe
show interfaces GigabitEthernet0/1
```

Kijk naar:

- `carrier transitions`, `interface resets`: hoe vaak de link veranderde.
- `input errors`, `CRC`: slechte signaalkwaliteit.
- Last input / last output: lange tijden wijzen op een stil of dood pad.

Wis de tellers en meet opnieuw, zodat je alleen nieuwe gebeurtenissen ziet:

```cisco change
clear counters GigabitEthernet0/1
```

## Stap 3: laag 1

- Kabel: vervang door een bewezen goede, en test met een andere poort.
- Glasvezel en SFP: controleer of beide kanten dezelfde golflengte en fibertype hebben en of de connectoren schoon zijn. Gebruik `show interfaces transceiver` indien ondersteund.
- Afstand: koperkabel mag niet over de maximale lengte heen.
- Het aangesloten apparaat: een NIC met energiebesparing of een defecte voeding kan de link laten wegvallen.

> [!VERIFIEER] `show interfaces transceiver` en de getoonde waarden (zoals optisch vermogen) zijn platform- en moduleafhankelijk.

## Stap 4: speed, duplex en negotiation

Controleer dat beide kanten dezelfde instellingen hebben (zie het speed/duplex-artikel).

```cisco safe
show interfaces status
```

## Stap 5: automatische uitschakeling

Flapt de poort zo vaak dat de switch hem uitzet (link-flap), dan staat hij in `err-disabled`. Zie het err-disabled-artikel.

## Stap 6: bovenliggende oorzaken

- STP-topologiewijzigingen kunnen een poort laten wisselen tussen `blocking` en `forwarding`; dat lijkt op flapping maar is het niet. Controleer met `show spanning-tree`.
- Op een EtherChannel: controleer of de lidpoorten in dezelfde modus staan.

## Beslismomenten samengevat

| Waarneming | Waarschijnlijke oorzaak |
|---|---|
| Link flapt, veel CRC | Kabel, connector, optiek |
| Link flapt, geen fouten | Tegenpartij, voeding, negotiation |
| Flapt op één poort, andere poorten goed | Poort of kabel naar dat apparaat |
| Flapt op alle poorten tegelijk | Stroom, hardware of stackprobleem |

## Controle achteraf

Laat de interface minstens een kwartier meten. Het aantal `carrier transitions` mag niet meer stijgen.

## Veelvoorkomende fouten

- De kabel testen op één mooie ping en denken dat het opgelost is.
- Tijdstippen in logs vergelijken zonder dat de klok klopt.
- De tegenpartij vergeten (switch, server-NIC, access point).

---
id: cisco-diagnose-ssh-beheer-niet-bereikbaar
title: Diagnosepad: Cisco-apparaat niet bereikbaar via SSH of Telnet
category: cisco
subcategory: Troubleshooting
description: Stappenplan voor als je een Cisco-router of switch niet via SSH kunt bereiken: IP, vty-lijnen, transport input, login, sleutels en ACL's, met console als vangnet.
kind: troubleshooting
platform: Cisco IOS en IOS XE
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, SSH, vty, AAA]
tags: [cisco, ssh, telnet, vty, beheer, geen toegang, connection refused, connection timed out, transport input ssh, login local, access-class, crypto key generate rsa, ip domain-name, show ip ssh, show line, bereikbaar]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-ssh-aaa-tacacs-radius-beheer, cisco-acl-vty-access-class, cisco-terminalprogrammas-console, cisco-diagnose-ping-werkt-niet]
rights: Privileged EXEC; console-toegang als vangnet
status: practice
errorcodes: []
source: Cisco IOS Security Configuration Guide (SSH) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Symptoom

SSH of Telnet naar het apparaat lukt niet. Typische meldingen op de client: connection timed out, connection refused, of de inlog wordt geweigerd.

## Stap 1: laag 3

Ping het beheeradres vanaf je laptop. Lukt dat niet, volg het ping-diagnosepad. Bereik het apparaat dan via de console (zie het artikel over console-verbinding) en ga verder met de volgende stappen.

## Stap 2: onderscheid de melding

| Melding | Betekenis |
|---|---|
| Connection timed out | Verkeer komt niet aan: route, ACL, firewall |
| Connection refused | Apparaat bereikbaar, maar geen service of verkeerde `transport input` |
| Inlog geweigerd | Gebruikersnaam, wachtwoord, AAA of `login`-instelling |

## Stap 3: SSH-service en sleutels

```cisco safe
show ip ssh
show running-config | include ip domain|hostname
```

SSH vereist een hostname, een domeinnaam en een RSA-sleutel. Bij `SSH Disabled` ontbreekt de sleutel of zijn de instellingen incompleet.

```cisco change admin
configure terminal
ip domain-name lab.local
crypto key generate rsa modulus 2048
ip ssh version 2
end
```

> [!LET OP] Het genereren van een nieuwe RSA-sleutel vervangt een bestaande sleutel. Clients zien daarna een gewijzigde hostsleutel en vragen om bevestiging. Doe dit niet zonder reden op een werkend productieapparaat.

## Stap 4: vty-lijnen

```cisco safe
show running-config | section line vty
show line vty 0 15
show users
```

Controleer:

- `transport input ssh` (of `telnet ssh`): met `none` of `telnet` terwijl je SSH gebruikt krijg je een melding dat de verbinding is geweigerd.
- `login local` of AAA, met een bestaande gebruiker (`username ... secret ...`).
- `access-class` op de vty-lijnen: een ACL kan je bronadres blokkeren.
- Alle vty-lijnen kunnen bezet zijn: `show users` toont actieve sessies.

## Stap 5: ACL's en bronadres

```cisco safe
show access-lists
show ip interface GigabitEthernet0/0
```

Controleer of het beheeradres vanaf je netwerk bereikbaar is en niet door een interface-ACL wordt gefilterd.

## Stap 6: authenticatie

Is AAA ingesteld (TACACS+ of RADIUS), dan kan de server onbereikbaar zijn. Controleer of er een lokale terugvaloptie is geconfigureerd en test die via de console.

## Controle achteraf

Maak een nieuwe SSH-sessie vanaf een tweede venster terwijl je de console-sessie open houdt.

## Veelvoorkomende fouten

- `transport input` op `none` of alleen `telnet` laten staan.
- Domeinnaam of hostname vergeten, waardoor sleutelgeneratie niet kan.
- Een `access-class` die alleen het oude beheernetwerk toestaat.
- Wijziging doorvoeren en de console-sessie sluiten voordat je de nieuwe toegang hebt getest.

> [!WAARSCHUWING] Houd tijdens het wijzigen van vty-instellingen altijd een tweede sessie (bij voorkeur console) open, zodat je jezelf niet buitensluit.

---
id: cisco-show-tech-support-gebruiken
title: Cisco show tech-support gebruiken en veilig delen
category: cisco
subcategory: Beheer
description: Hoe en wanneer je show tech-support uitvoert, de uitvoer naar een bestand wegschrijft en wat je moet controleren voordat je het bestand met een leverancier of Cisco TAC deelt.
kind: procedure
platform: Cisco IOS en IOS XE; omvang en inhoud verschillen per platform
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, TAC]
tags: [cisco, show tech-support, tac, support, diagnose, verzamelen, redirect, terminal length 0, gevoelige gegevens, wachtwoorden, case, supportaanvraag, logbestand]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-show-commandos-spiekbrief, cisco-configuratie-opslaan-back-uppen, cisco-terminal-tips-pipes-do]
rights: Privileged EXEC (enable)
status: practice
errorcodes: []
source: Cisco IOS Configuration Fundamentals Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`show tech-support` voert achter elkaar een groot aantal show-commando's uit en toont het resultaat in een lange uitvoer. Cisco TAC en leveranciers vragen er vaak om. Het commando wijzigt niets, maar kan lang duren en veel uitvoer geven.

## Voorbereiding

- Zet de uitvoer niet in een venster dat je met de hand moet kopieren; laat je terminalprogramma de sessie loggen, of schrijf naar een bestand.
- Zorg dat paginering (`--More--`) de uitvoer niet stopt:

```cisco change
terminal length 0
```

`terminal length 0` geldt alleen voor je huidige sessie. Zet daarna terug met `terminal length 24` indien gewenst.

## Uitvoeren

```cisco safe
show tech-support
```

Naar een bestand in flash (voorbeeldnaam):

```cisco safe
show tech-support | redirect flash:tech-2026-12-01.txt
```

> [!VERIFIEER] `| redirect` en de beschikbare bestandssystemen verschillen per platform. Controleer eerst met `show file systems` en `dir flash:` of er ruimte is.

Daarna haal je het bestand met `copy flash:tech-2026-12-01.txt tftp:` of een ander kopieerprotocol van het apparaat (zie het back-uppen-artikel).

## Op een druk apparaat

Een volledige `show tech-support` kan de CPU enige tijd belasten. Voer het liever niet uit tijdens een piekmoment als het apparaat al overbelast is.

## Controleer vóór je het deelt

De uitvoer bevat veel gegevens over je netwerk:

- IP-adressen, hostnamen, VLAN-namen;
- Delen van de configuratie, soms met wachtwoordhashes of SNMP-communities.

Gevoelige gegevens verwijder of vervang je voor je het bestand buiten je organisatie deelt. Overleg met je security-beleid.

> [!LET OP] Zet een tech-supportbestand nooit zomaar in een openbaar ticket of chatkanaal. Gebruik een beveiligd kanaal van de leverancier.

## Controle achteraf

```cisco safe
dir flash:
```

Controleer dat het bestand bestaat en een redelijke grootte heeft. Verwijder het van flash zodra het is overgebracht.

```cisco danger
delete flash:tech-2026-12-01.txt
```

## Veelvoorkomende fouten

- De uitvoer in het terminalvenster laten staan en de buffer laten overschrijven.
- Een leeg of afgekapt bestand versturen.
- Het bestand op flash laten staan en zo ruimte kwijtraken.
- Gevoelige configuratie delen zonder controle.

---
id: cisco-cpu-geheugen-controleren
title: Cisco CPU en geheugen controleren (show processes cpu en memory)
category: cisco
subcategory: Beheer
description: Hoe je de CPU-belasting en het geheugengebruik van een Cisco-router of switch beoordeelt, wat de getallen betekenen en wat je doet bij een hoge belasting.
kind: reference
platform: Cisco IOS en IOS XE; uitvoer verschilt per platform
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, CPU, geheugen]
tags: [cisco, cpu, hoge cpu, geheugen, memory, show processes cpu, show processes memory, show memory statistics, belasting, load, performance, monitoring, traag apparaat]
wp: [B1-K2-W2]
related: [cisco-show-commandos-spiekbrief, cisco-debug-veilig-gebruiken, cisco-loopbescherming-stp-storm-control, cisco-show-tech-support-gebruiken]
rights: Privileged EXEC (enable)
status: practice
errorcodes: []
source: Cisco IOS Configuration Fundamentals Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een apparaat met een hoge CPU reageert traag, laat pakketten vallen of verliest protocolbuurschappen. Dit artikel laat zien hoe je de belasting meet en waar je als eerste naar kijkt.

## Commando's

```cisco safe
show processes cpu
show processes cpu sorted
show processes cpu history
show processes memory
show memory statistics
```

Voorbeeld van de eerste regel (illustratie):

```text output
CPU utilization for five seconds: 3%/1%; one minute: 2%; five minutes: 2%
```

De twee getallen na `five seconds` zijn de totale CPU en het deel dat door interrupts komt (verkeer dat via de CPU wordt doorgestuurd). Een hoog interruptdeel betekent veel verkeer dat de CPU zelf moet afhandelen.

## Interpretatie

| Waarneming | Mogelijke oorzaak |
|---|---|
| Hoge CPU door een proces | Een specifiek proces (routeringsprotocol, SNMP, debug) |
| Hoge CPU door interrupts | Veel verkeer via de CPU, broadcast storm, ontbrekende hardware-switching |
| Plotselinge piek | Loop, scan, DoS, topologiewijziging |
| Geheugen steeds minder vrij | Mogelijk geheugenlek of een zeer grote routingtabel |

Een piek van enkele seconden is normaal; let op de waarde over vijf minuten.

## Werkwijze bij hoge CPU

1. Noteer de drie waarden (5 sec, 1 min, 5 min).
2. Bekijk de top-processen met `show processes cpu sorted`.
3. Controleer of er debugs aanstaan: `show debugging`.
4. Controleer op loops en broadcast: `show interfaces` en `show spanning-tree`.
5. Vergelijk met de normale waarde van dit apparaat. Leg die daarom vast in je documentatie als basislijn.

```cisco safe
show debugging
show spanning-tree summary
```

## Geheugen

`show memory statistics` en `show processes memory` tonen totaal, gebruikt en vrij geheugen. Op IOS XE-platforms kunnen de gegevens in een ander formaat staan.

> [!VERIFIEER] De exacte kolommen en de beschikbare commando's voor geheugen verschillen sterk per platform (classic IOS versus IOS XE). Controleer de documentatie van je model.

## Controle achteraf

Herhaal na de maatregel de meting en vergelijk. Bij een terugkerend probleem is monitoring met SNMP nuttig om trends te zien.

## Veelvoorkomende fouten

- Een korte piek als structureel probleem zien.
- Geen basislijn kennen en dus niet weten wat "hoog" is.
- Een debug laten staan.
- Alleen naar de CPU kijken en niet naar de interfacefouten die de oorzaak kunnen zijn.

---
id: cisco-reload-plannen-veilig-wijzigen
title: Cisco reload plannen en veilig wijzigen met reload in (terugval)
category: cisco
subcategory: Beheer
description: Hoe je een Cisco-apparaat gepland herstart met reload in en reload at, en hoe je reload in gebruikt als vangnet bij risicovolle wijzigingen zodat je jezelf niet buitensluit.
kind: procedure
platform: Cisco IOS en IOS XE; syntaxis en gedrag per platform controleren
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, reload]
tags: [cisco, reload, reload in, reload at, reload cancel, show reload, herstart, geplande herstart, vangnet, rollback, buitengesloten, wijziging, change window, startup-config]
wp: [B1-K2-W2, B1-K2-W1]
related: [cisco-configuratie-opslaan-back-uppen, cisco-wijzigingsprocedure-checklist, cisco-ios-image-upgraden, cisco-config-register-uitleg]
rights: Privileged EXEC (enable)
status: practice
errorcodes: []
source: Cisco IOS Configuration Fundamentals Command Reference (reload) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een wijziging aan beheertoegang, routering of VLAN's kan je buitensluiten. Met `reload in <minuten>` plan je een herstart. Als je niet binnen de tijd bevestigt dat alles werkt, herstart het apparaat zelf naar de laatst opgeslagen startup-config. De wijziging is dan ongedaan gemaakt.

## Principe

1. De startup-config is de bekende, werkende configuratie.
2. Plan een reload over bijvoorbeeld 10 minuten.
3. Voer je wijziging uit **zonder** op te slaan.
4. Werkt alles? Annuleer de reload en sla op.
5. Werkt het niet en ben je buitengesloten? Wacht tot de reload. Het apparaat start met de oude configuratie.

## Stappen

```cisco change admin
reload in 10
```

IOS vraagt mogelijk om te bevestigen en kan vragen of je de gewijzigde configuratie wilt opslaan:

```text output
System configuration has been modified. Save? [yes/no]:
```

Antwoord hier **no** als je de wijziging nog niet wilt vastleggen. Antwoord je yes, dan wordt de huidige running-config opgeslagen en heeft het vangnet geen zin.

Voer daarna de wijziging uit. Werkt het correct:

```cisco change admin
reload cancel
```

En sla daarna op:

```cisco change
copy running-config startup-config
```

## Plannen en controleren

```cisco safe
show reload
```

Toont of er een reload gepland is en wanneer. Een geplande reload op een vaste tijd:

```cisco change admin
reload at 02:00
```

> [!VERIFIEER] De exacte tijdnotatie voor `reload at` (uren:minuten en eventueel een datum) en de aanwezigheid van een bevestigingsvraag verschillen per versie. Controleer `reload ?`.

## Een directe herstart

```cisco danger admin
reload
```

Een directe `reload` verbreekt alle verbindingen en de uitval duurt tot het apparaat is opgestart. Controleer eerst of de startup-config gewenst is.

> [!GEVAAR] Een reload herstart het hele apparaat. Weet zeker dat dit het juiste apparaat is (kijk naar de prompt en hostname) en dat er geen onopgeslagen configuratie is die je nog wilt behouden.

## Controle achteraf

```cisco safe
show reload
show clock
show version
```

Controleer na afloop dat er geen reload meer gepland staat en dat de uptime klopt met je verwachting.

## Veelvoorkomende fouten

- Tijdens de wijziging al `copy running-config startup-config` uitvoeren: het vangnet is dan weg.
- Vergeten `reload cancel` uit te voeren en het apparaat midden in de werkdag laten herstarten.
- De reload te kort plannen voor een langzaam apparaat.
- Een reload plannen op het verkeerde apparaat.

---
id: cisco-bestandssystemen-verify-md5
title: Cisco bestandssystemen en integriteitscontrole (show file systems, verify /md5)
category: cisco
subcategory: Beheer
description: Hoe je bestandssystemen op een Cisco-apparaat bekijkt, vrije ruimte controleert, bestanden kopieert en de integriteit van een IOS-image controleert met verify /md5.
kind: procedure
platform: Cisco IOS en IOS XE; namen van bestandssystemen verschillen per platform
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, flash, MD5]
tags: [cisco, flash, bootflash, nvram, usbflash0, show file systems, dir, verify /md5, md5, hash, integriteit, vrije ruimte, delete, copy, image, bestandssysteem]
wp: [B1-K2-W2, B1-K2-W1]
related: [cisco-ios-image-upgraden, cisco-configuratie-opslaan-back-uppen, cisco-show-commandos-spiekbrief, cisco-show-tech-support-gebruiken]
rights: Privileged EXEC (enable)
status: practice
errorcodes: []
source: Cisco IOS Configuration Fundamentals Command Reference (file systems) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor een IOS-upgrade of configuratieback-up moet je weten waar bestanden staan en of er genoeg ruimte is. Na het kopiëren van een image controleer je met een hash of het bestand onbeschadigd is.

## Bestandssystemen bekijken

```cisco safe
show file systems
dir
dir flash:
```

`show file systems` toont de beschikbare systemen met grootte en vrije ruimte. Een asterisk (`*`) markeert het huidige bestandssysteem. Namen die je kunt tegenkomen: `flash:`, `bootflash:`, `nvram:`, `usbflash0:`, `tftp:`, `scp:` (de laatste twee zijn netwerkprotocollen, geen opslag).

Voorbeeld (illustratie):

```text output
Directory of flash:/

    1  -rw-    75432960  Dec 1 2026 10:00:00 +00:00  c2960-lanbasek9-mz.150-2.SE11.bin
    2  -rw-        1234  Dec 1 2026 10:05:00 +00:00  R1-backup.cfg

124530688 bytes total (49120768 bytes free)
```

De getallen in dit voorbeeld zijn fictief.

## Vrije ruimte controleren

Een nieuwe image heeft ruimte nodig naast de oude. Is er te weinig vrije ruimte, dan moet je een oude image verwijderen (pas nadat de nieuwe is geverifieerd en je zeker weet dat het apparaat er niet van opstart).

## Integriteit controleren met MD5

De fabrikant publiceert bij een image een hash. Na het kopiëren vergelijk je die met de hash op het apparaat:

```cisco safe
verify /md5 flash:c2960-lanbasek9-mz.150-2.SE11.bin
```

De uitvoer is een lange hexadecimale waarde. Vergelijk die tekenreeks voor teken met de waarde op de downloadpagina. Een afwijking betekent een beschadigd of gewijzigd bestand.

> [!VERIFIEER] Of `verify /md5` (en eventueel SHA-opties) op je platform beschikbaar is, en welke hashwaarde de fabrikant publiceert (MD5, SHA512), verschilt per apparaat en versie. Controleer ook de bestandsnaam: de naam hierboven is een illustratie.

## Bestanden kopieren en verwijderen

```cisco change
copy tftp: flash:
```

IOS vraagt interactief om het serveradres en de bestandsnaam.

```cisco danger
delete flash:oud-bestand.bin
```

> [!WAARSCHUWING] Verwijder nooit de image waarvan het apparaat nu opstart en geen enkel bestand waarvan je de functie niet kent. Op sommige platformen staat de actieve image in een pakket-structuur; verwijder daar niets met de hand zonder de documentatie.

## Controle achteraf

```cisco safe
dir flash:
show version
```

Controleer dat de nieuwe image bestaat, de juiste grootte heeft en dat `show version` de verwachte image toont.

## Veelvoorkomende fouten

- Niet op vrije ruimte controleren en een half bestand overhouden.
- De hash niet vergelijken en een beschadigde image gebruiken.
- Een ouder bestand verwijderen terwijl het het enige werkende bestand is.
- Het verkeerde bestandssysteem als bestemming kiezen (`nvram:` in plaats van `flash:`).

---
id: cisco-wijzigingsprocedure-checklist
title: Cisco wijzigingsprocedure: checklist voor een veilige configuratiewijziging
category: cisco
subcategory: Beheer
description: Een herhaalbare werkwijze voor het doorvoeren van wijzigingen op Cisco-apparatuur: voorbereiding, back-up, uitvoering, verificatie, terugdraaien en vastleggen.
kind: template
platform: Cisco IOS en IOS XE; proces geldt voor elk netwerk
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, change management]
tags: [cisco, wijziging, change, change management, checklist, back-up, rollback, terugdraaien, verificatie, voor en na, onderhoudsvenster, maintenance window, documentatie, procedure, sjabloon]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-configuratie-opslaan-back-uppen, cisco-reload-plannen-veilig-wijzigen, cisco-show-commandos-spiekbrief, cisco-netwerkdocumentatie-sjabloon]
rights: Privileged EXEC (enable); Global configuration
status: general
errorcodes: []
source: Algemene change-managementpraktijk (ITIL-principes), geen Cisco-specifieke bron | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een sjabloon om een wijziging op een router of switch gecontroleerd uit te voeren en zo uitval te voorkomen. Pas het aan op de regels van je organisatie.

## Voor de wijziging

1. **Beschrijf de wijziging**: wat, waarom, welk apparaat, wie en wanneer.
2. **Beoordeel het risico**: kan het beheer of een belangrijke dienst onderbreken?
3. **Plan een onderhoudsvenster** als er impact kan zijn en informeer de betrokkenen.
4. **Stel de teruggangprocedure vast**: hoe draai je de wijziging terug?
5. **Schrijf de exacte commando's uit** en laat ze zo mogelijk door een collega nalezen.

## Meetpunt voor de wijziging ("voor")

```cisco safe
show clock
show version
show running-config
show ip interface brief
show ip route
show interfaces status
```

Bewaar de uitvoer (bijvoorbeeld via de logfunctie van je terminalprogramma). Dit is je vergelijkingsmateriaal.

## Back-up

```cisco safe
copy running-config tftp:
```

Of een andere methode uit het back-uppen-artikel. Controleer dat het bestand is aangekomen.

## Vangnet

Bij een wijziging die je kan buitensluiten: plan een reload in (zie het reload-artikel) en houd een tweede sessie of de console open.

## Uitvoeren

- Voer de commando's stap voor stap in, in volgorde.
- Controleer de uitvoer na elk blok.
- Sla pas op als de controle slaagt.

```cisco change
copy running-config startup-config
```

## Verificatie ("na")

```cisco safe
show running-config
show ip interface brief
show ip route
show interfaces status
```

Vergelijk met het meetpunt vooraf. Test de functionele werking met een eindgebruiker of testhost.

## Terugdraaien

- Nog niet opgeslagen: wacht op de geplande reload of herstart met `reload` naar de oude startup-config.
- Al opgeslagen: zet de back-up terug of voer de omgekeerde commando's uit. Zie de waarschuwing bij het terugzetten naar `running-config`: die samenvoeging vervangt niets.

## Na de wijziging

- Werk de documentatie bij (adresplan, poortlijst, configuratie-archief).
- Noteer datum, uitvoerder en resultaat.
- Sluit het ticket met een korte beschrijving van wat er is gedaan.

## Veelvoorkomende fouten

- Geen back-up voor de wijziging.
- Opslaan voordat de controle is gedaan.
- Meerdere wijzigingen in een keer, waardoor de oorzaak van een probleem onduidelijk is.
- Geen teruggangplan.
- Documentatie niet bijwerken.

---
id: cisco-lab-sjabloon-vlan-router-on-a-stick
title: CCNA-labsjabloon: twee VLAN's met router-on-a-stick
category: cisco
subcategory: Labs
description: Labopdracht met topologie, IP-plan, configuratie en verificatiestappen voor twee VLAN's met inter-VLAN routing via subinterfaces op een router.
kind: template
platform: Cisco IOS (Packet Tracer, GNS3 of fysiek lab); interfacenamen aanpassen aan je apparatuur
version: Algemeen
difficulty: beginner
tech: [Cisco IOS, VLAN, 802.1Q, inter-VLAN routing]
tags: [cisco, lab, labopdracht, ccna, vlan, router on a stick, subinterface, dot1q, inter-vlan, packet tracer, oefening, sjabloon, topologie, ip-plan]
wp: [B1-K2-W1]
related: [cisco-router-subinterfaces-inter-vlan, cisco-vlan-aanmaken-toewijzen, cisco-trunk-8021q-native-vlan, cisco-diagnose-geen-verbinding-tussen-vlans]
rights: Privileged EXEC en Global configuration op alle labapparaten
status: practice
errorcodes: []
source: Eigen labsjabloon op basis van Cisco IOS-documentatie voor VLAN's en inter-VLAN routing | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Twee afdelingen (Admin en Sales) zitten op een switch in aparte VLAN's. Een router verbindt ze via een enkele trunk (router-on-a-stick). Na afloop kunnen PC1 en PC2 elkaar pingen.

## Topologie

```text
PC1 ---- Fa0/2 [SW1] Fa0/1 ======trunk====== Gi0/0 [R1]
PC2 ---- Fa0/3 [SW1]
```

## IP-plan

| Apparaat | Interface | VLAN | IP-adres | Masker | Gateway |
|---|---|---|---|---|---|
| R1 | Gi0/0.10 | 10 | 192.168.10.1 | 255.255.255.0 | |
| R1 | Gi0/0.20 | 20 | 192.168.20.1 | 255.255.255.0 | |
| PC1 | NIC | 10 | 192.168.10.10 | 255.255.255.0 | 192.168.10.1 |
| PC2 | NIC | 20 | 192.168.20.10 | 255.255.255.0 | 192.168.20.1 |

Controle van de berekening: een /24 heeft 256 adressen. Netwerkadres 192.168.10.0 en broadcast 192.168.10.255 zijn niet bruikbaar, dus 254 hosts. Gateway en PC liggen binnen 192.168.10.1 tot 192.168.10.254. Hetzelfde geldt voor 192.168.20.0/24.

## Configuratie SW1

```cisco change admin
configure terminal
hostname SW1
vlan 10
 name Admin
vlan 20
 name Sales
interface FastEthernet0/2
 switchport mode access
 switchport access vlan 10
interface FastEthernet0/3
 switchport mode access
 switchport access vlan 20
interface FastEthernet0/1
 switchport mode trunk
end
```

> [!VERIFIEER] Op sommige switches moet je eerst `switchport trunk encapsulation dot1q` instellen voor je `switchport mode trunk` kunt gebruiken. Dat hangt af van het model.

## Configuratie R1

```cisco change admin
configure terminal
hostname R1
interface GigabitEthernet0/0
 no shutdown
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
interface GigabitEthernet0/0.20
 encapsulation dot1Q 20
 ip address 192.168.20.1 255.255.255.0
end
```

## Verificatiestappen

```cisco safe
show vlan brief
show interfaces trunk
show ip interface brief
show ip route
```

1. Op SW1: VLAN 10 bevat Fa0/2, VLAN 20 bevat Fa0/3.
2. Op SW1: Fa0/1 staat als trunk met VLAN 10 en 20 toegestaan.
3. Op R1: de twee subinterfaces zijn `up/up`.
4. Op R1: `C 192.168.10.0/24` en `C 192.168.20.0/24` staan in de routingtabel.
5. Ping PC1 naar 192.168.10.1, daarna naar PC2 (192.168.20.10).

## Controle achteraf

Sla op met `copy running-config startup-config` op SW1 en R1 (zie het opslaan-artikel).

## Veelvoorkomende fouten

- `no shutdown` op de fysieke interface vergeten: de subinterfaces blijven down.
- `encapsulation dot1Q` met een verkeerd VLAN-nummer.
- PC met verkeerde gateway.
- Trunk niet ingesteld op de switch.

## Uitbreidingsopdrachten

- Voeg VLAN 99 (Management) toe met 192.168.99.0/24.
- Plaats een standaard ACL die Sales verbiedt naar Admin te pingen en test het resultaat.

---
id: cisco-lab-sjabloon-ospf-drie-routers
title: CCNA-labsjabloon: OSPF single area met drie routers
category: cisco
subcategory: Labs
description: Labopdracht met drie routers in een lijn, /30-koppelnetten, OSPF area 0 en verificatiestappen, met alle adressen uitgerekend.
kind: template
platform: Cisco IOS (Packet Tracer, GNS3 of fysiek lab)
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, OSPF]
tags: [cisco, lab, labopdracht, ccna, ospf, area 0, router-id, wildcard, passive-interface, show ip ospf neighbor, sjabloon, topologie, ip-plan, /30, point-to-point]
wp: [B1-K2-W1]
related: [cisco-ospfv2-single-area-config, cisco-ospf-multiarea-areas, cisco-routing-lab-topologie, cisco-acl-wildcard-masker-rekenen]
rights: Privileged EXEC en Global configuration
status: practice
errorcodes: []
source: Eigen labsjabloon op basis van Cisco IOS OSPF-documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Drie routers (R1, R2, R3) in een lijn leren elkaars netwerken via OSPF. Het LAN achter R1 en het LAN achter R3 moeten elkaar bereiken.

## Topologie

```text
[LAN1]--Gi0/1 [R1] Gi0/0 ---- Gi0/0 [R2] Gi0/1 ---- Gi0/0 [R3] Gi0/1--[LAN3]
```

## IP-plan

| Link of LAN | Netwerk | Masker | Adressen |
|---|---|---|---|
| R1-R2 | 10.0.12.0/30 | 255.255.255.252 | R1 10.0.12.1, R2 10.0.12.2 |
| R2-R3 | 10.0.23.0/30 | 255.255.255.252 | R2 10.0.23.1, R3 10.0.23.2 |
| LAN1 | 192.168.1.0/24 | 255.255.255.0 | R1 Gi0/1 192.168.1.1 |
| LAN3 | 192.168.3.0/24 | 255.255.255.0 | R3 Gi0/1 192.168.3.1 |

Controle van de berekening: een /30 heeft 4 adressen. In 10.0.12.0/30 is .0 het netwerk, .1 en .2 zijn de twee hosts en .3 is de broadcast. Hetzelfde geldt voor 10.0.23.0/30. Het wildcardmasker van een /30 is 0.0.0.3, van een /24 is het 0.0.0.255.

Router-ID's (handmatig): R1 1.1.1.1, R2 2.2.2.2, R3 3.3.3.3.

## Configuratie R1

```cisco change admin
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 10.0.12.1 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 192.168.1.1 255.255.255.0
 no shutdown
router ospf 1
 router-id 1.1.1.1
 network 10.0.12.0 0.0.0.3 area 0
 network 192.168.1.0 0.0.0.255 area 0
 passive-interface GigabitEthernet0/1
end
```

## Configuratie R2

```cisco change admin
configure terminal
hostname R2
interface GigabitEthernet0/0
 ip address 10.0.12.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 10.0.23.1 255.255.255.252
 no shutdown
router ospf 1
 router-id 2.2.2.2
 network 10.0.12.0 0.0.0.3 area 0
 network 10.0.23.0 0.0.0.3 area 0
end
```

## Configuratie R3

```cisco change admin
configure terminal
hostname R3
interface GigabitEthernet0/0
 ip address 10.0.23.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 192.168.3.1 255.255.255.0
 no shutdown
router ospf 1
 router-id 3.3.3.3
 network 10.0.23.0 0.0.0.3 area 0
 network 192.168.3.0 0.0.0.255 area 0
 passive-interface GigabitEthernet0/1
end
```

## Verificatiestappen

```cisco safe
show ip ospf neighbor
show ip route ospf
show ip protocols
show ip interface brief
```

1. Op R2: twee buren (1.1.1.1 en 3.3.3.3) in de status `FULL`.
2. Op R1: een `O`-route naar 192.168.3.0/24 en 10.0.23.0/30.
3. Op R3: een `O`-route naar 192.168.1.0/24 en 10.0.12.0/30.
4. Ping vanaf een host in LAN1 naar een host in LAN3.

> [!INFO] Staat een router-ID net aangepast, dan wordt de nieuwe waarde pas gebruikt na een herstart van het OSPF-proces of een reload.

## Veelvoorkomende fouten

- Een wildcardmasker gebruiken in plaats van een subnetmasker, of andersom.
- Interface staat `shutdown`.
- Verschillende area-nummers aan de twee kanten van een link.
- Hello- en dead-timers die niet overeenkomen (bij handmatige wijziging).
- LAN-hosts zonder default gateway.

## Uitbreidingsopdrachten

- Maak R2 een default-route-bron naar een gesimuleerd internet.
- Voeg een tweede area toe en bekijk de routetypes.

---
id: cisco-lab-sjabloon-pat-internet
title: CCNA-labsjabloon: PAT en default route naar een gesimuleerd internet
category: cisco
subcategory: Labs
description: Labopdracht met een LAN, een router met PAT, een /30-uplink en een gesimuleerde provider, met IP-plan, configuratie en controle van NAT-vertalingen.
kind: template
platform: Cisco IOS (Packet Tracer, GNS3 of fysiek lab)
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, NAT, PAT, default route]
tags: [cisco, lab, labopdracht, ccna, nat, pat, overload, default route, ip nat inside, ip nat outside, show ip nat translations, sjabloon, internet, provider, 203.0.113.0]
wp: [B1-K2-W1]
related: [cisco-nat-pat-overload, cisco-statische-routes-default-route, cisco-nat-troubleshooting, cisco-diagnose-geen-internet-via-router]
rights: Privileged EXEC en Global configuration
status: practice
errorcodes: []
source: Eigen labsjabloon op basis van Cisco IOS NAT-documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Clients in een privé-LAN bereiken een "internet"-host via PAT. De provider-router (ISP) is een tweede router in het lab met een loopback die het internet voorstelt.

## Topologie

```text
[PC1] --- [SW1] --- Gi0/0 [R1] Gi0/1 ---- Gi0/0 [ISP] Lo0 (internet-host)
```

## IP-plan

| Apparaat | Interface | IP-adres | Masker |
|---|---|---|---|
| PC1 | NIC | 192.168.1.10 | 255.255.255.0 (gateway 192.168.1.1) |
| R1 | Gi0/0 (inside) | 192.168.1.1 | 255.255.255.0 |
| R1 | Gi0/1 (outside) | 203.0.113.2 | 255.255.255.252 |
| ISP | Gi0/0 | 203.0.113.1 | 255.255.255.252 |
| ISP | Loopback0 | 198.51.100.1 | 255.255.255.255 |

Controle van de berekening: 203.0.113.0/30 heeft vier adressen: .0 netwerk, .1 en .2 hosts, .3 broadcast. R1 (.2) en de ISP (.1) liggen dus beide in hetzelfde /30. Documentatieadressen (RFC 5737) zijn gebruikt, zodat er in het lab geen echte internetadressen in staan.

## Configuratie R1

```cisco change admin
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.1.1 255.255.255.0
 ip nat inside
 no shutdown
interface GigabitEthernet0/1
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 no shutdown
access-list 1 permit 192.168.1.0 0.0.0.255
ip nat inside source list 1 interface GigabitEthernet0/1 overload
ip route 0.0.0.0 0.0.0.0 203.0.113.1
end
```

## Configuratie ISP

```cisco change admin
configure terminal
hostname ISP
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
interface Loopback0
 ip address 198.51.100.1 255.255.255.255
end
```

De ISP heeft geen route naar 192.168.1.0/24 nodig, omdat PAT het bronadres vertaalt naar 203.0.113.2, dat direct verbonden is.

## Verificatiestappen

```cisco safe
show ip nat translations
show ip nat statistics
show ip route
```

1. Ping van PC1 naar 192.168.1.1, daarna naar 203.0.113.1, daarna naar 198.51.100.1.
2. Op R1: `show ip nat translations` toont een vertaling van 192.168.1.10 naar 203.0.113.2.
3. `show ip route` toont `S*` met 0.0.0.0/0 via 203.0.113.1.

## Veelvoorkomende fouten

- `ip nat inside` en `outside` omgewisseld.
- ACL gebruikt een subnetmasker (`255.255.255.0`) in plaats van een wildcardmasker.
- Default route ontbreekt.
- Het ISP-apparaat is niet bereikbaar omdat de interface `shutdown` staat.

## Uitbreidingsopdrachten

- Voeg een statische NAT toe voor een webserver in het LAN.
- Beperk met een ACL welke clients het internet op mogen.

---
id: cisco-lab-sjabloon-dhcp-relay
title: CCNA-labsjabloon: DHCP-server op een router en relay via ip helper-address
category: cisco
subcategory: Labs
description: Labopdracht waarin een router DHCP uitdeelt aan een ander subnet via een relay, met IP-plan, configuratie en de terugroute die vaak vergeten wordt.
kind: template
platform: Cisco IOS (Packet Tracer, GNS3 of fysiek lab)
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, DHCP, DHCP relay]
tags: [cisco, lab, labopdracht, ccna, dhcp, relay, ip helper-address, dhcp pool, excluded-address, sjabloon, terugroute, show ip dhcp binding, topologie, ip-plan]
wp: [B1-K2-W1]
related: [cisco-dhcp-server-relay-ip-helper, cisco-dhcp-troubleshooting-diagnosepad, cisco-statische-routes-default-route]
rights: Privileged EXEC en Global configuration
status: practice
errorcodes: []
source: Eigen labsjabloon op basis van Cisco IOS-documentatie voor DHCP | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

R2 is de DHCP-server. R1 is de gateway voor het client-LAN en stuurt DHCP-verzoeken door naar R2. PC1 krijgt automatisch een adres uit 192.168.10.0/24.

## Topologie

```text
[PC1] --- [SW1] --- Gi0/0 [R1] Gi0/1 ---- Gi0/0 [R2 DHCP-server]
```

## IP-plan

| Apparaat | Interface | IP-adres | Masker |
|---|---|---|---|
| R1 | Gi0/0 (client-LAN) | 192.168.10.1 | 255.255.255.0 |
| R1 | Gi0/1 | 10.0.0.1 | 255.255.255.252 |
| R2 | Gi0/0 | 10.0.0.2 | 255.255.255.252 |

Controle van de berekening: 10.0.0.0/30 heeft hostadressen .1 en .2 (.0 netwerk, .3 broadcast), dus R1 en R2 passen in dit koppelnet. De DHCP-pool 192.168.10.0/24 reserveert 192.168.10.1 tot 192.168.10.20 (excluded); clients krijgen vanaf 192.168.10.21.

## Configuratie R1 (relay)

```cisco change admin
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.10.1 255.255.255.0
 ip helper-address 10.0.0.2
 no shutdown
interface GigabitEthernet0/1
 ip address 10.0.0.1 255.255.255.252
 no shutdown
end
```

## Configuratie R2 (DHCP-server)

```cisco change admin
configure terminal
hostname R2
interface GigabitEthernet0/0
 ip address 10.0.0.2 255.255.255.252
 no shutdown
ip route 192.168.10.0 255.255.255.0 10.0.0.1
ip dhcp excluded-address 192.168.10.1 192.168.10.20
ip dhcp pool LAN10
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 8.8.8.8
end
```

De statische route op R2 is belangrijk: het DHCP-antwoord moet terug naar het relay-adres 192.168.10.1, dat R2 niet kent zonder route.

## Verificatiestappen

```cisco safe
show ip dhcp binding
show ip dhcp pool
show ip dhcp server statistics
```

1. Zet PC1 op DHCP.
2. Controleer dat PC1 een adres vanaf 192.168.10.21 heeft, met gateway 192.168.10.1.
3. `show ip dhcp binding` op R2 toont het adres en het MAC-adres van PC1.
4. Ping van PC1 naar 192.168.10.1 en naar 10.0.0.2.

## Veelvoorkomende fouten

- Geen route op R2 naar het client-subnet.
- `ip helper-address` op de verkeerde interface van R1.
- Excluded-address vergeten, waardoor het gateway-adres wordt uitgedeeld.
- DHCP-pool met verkeerd netwerk of masker.

---
id: cisco-lab-sjabloon-port-security
title: CCNA-labsjabloon: Port Security op een toegangspoort
category: cisco
subcategory: Labs
description: Labopdracht voor het beveiligen van een switchpoort met Port Security, sticky MAC en violation-modus, met verificatie van een geforceerde schending.
kind: template
platform: Cisco IOS (Catalyst-switch of Packet Tracer)
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, Port Security]
tags: [cisco, lab, labopdracht, ccna, port security, sticky, violation, shutdown, restrict, protect, err-disabled, show port-security, sjabloon, switchbeveiliging]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-port-security-dhcp-snooping-dai, cisco-err-disabled-diagnose, cisco-unused-ports-beveiligen, cisco-switch-hardening]
rights: Privileged EXEC en Global configuration
status: practice
errorcodes: []
source: Eigen labsjabloon op basis van Cisco Catalyst-documentatie voor Port Security | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op poort Fa0/1 van SW1 mag maximaal een apparaat actief zijn. Sluit je een ander apparaat aan, dan moet de poort reageren volgens de ingestelde violation-modus.

## Topologie

```text
[PC1] --- Fa0/1 [SW1] Fa0/24 --- [Router of beheer-PC]
[PC2] (wordt later aangesloten op Fa0/1)
```

## Plan

| Onderdeel | Instelling |
|---|---|
| Poort | FastEthernet0/1, access, VLAN 10 |
| Maximaal aantal MAC-adressen | 1 |
| MAC-adres leren | sticky |
| Violation | shutdown |

## Configuratie

```cisco change admin
configure terminal
vlan 10
 name Admin
interface FastEthernet0/1
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 1
 switchport port-security mac-address sticky
 switchport port-security violation shutdown
end
```

> [!INFO] Een poort moet statisch als access (of trunk) staan voor je Port Security kunt inschakelen; met een dynamische modus (`dynamic auto`) wordt de opdracht geweigerd.

## Verificatiestappen

```cisco safe
show port-security
show port-security interface FastEthernet0/1
show port-security address
show interfaces status
```

1. Sluit PC1 aan en genereer verkeer (ping). In `show port-security address` verschijnt het MAC-adres van PC1 als `SecureSticky`.
2. Koppel PC1 los, sluit PC2 aan op Fa0/1 en pingen. De poort moet naar `err-disabled` gaan (violation shutdown).
3. `show port-security interface FastEthernet0/1` toont `Security Violation Count` verhoogd en de status als `Secure-shutdown`.

## Herstellen

Verwijder PC2, sluit PC1 weer aan en herstel de poort:

```cisco change admin
configure terminal
interface FastEthernet0/1
 shutdown
 no shutdown
end
```

Wil je het geleerde MAC-adres verwijderen (nieuw toestel toestaan), pas dan de sticky-configuratie aan; zie het artikel over Port Security.

## Controle achteraf

Sla de configuratie op. Sticky-adressen staan alleen na het opslaan in de startup-config.

```cisco change
copy running-config startup-config
```

## Veelvoorkomende fouten

- Poort in `dynamic auto`, waardoor Port Security niet aan wil.
- Geen verkeer gegenereerd, dus geen MAC-adres geleerd.
- Sticky-adres niet opgeslagen en na herstart weer weg.
- Een telefoon plus pc op dezelfde poort met maximum 1: de tweede schendt.

## Uitbreidingsopdrachten

- Probeer `violation restrict` en `violation protect` en vergelijk het gedrag.
- Zet DHCP snooping aan op hetzelfde VLAN.

---
id: cisco-lab-sjabloon-etherchannel-stp
title: CCNA-labsjabloon: LACP-EtherChannel en STP-rootbrug tussen twee switches
category: cisco
subcategory: Labs
description: Labopdracht met twee switches, een LACP-bundel van twee links, trunking en een vaste STP-rootbrug, met verificatie van de bundel en de rootrol.
kind: template
platform: Cisco IOS (Catalyst-switch of Packet Tracer)
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, EtherChannel, LACP, STP]
tags: [cisco, lab, labopdracht, ccna, etherchannel, lacp, port-channel, stp, root primary, spanning-tree, trunk, show etherchannel summary, sjabloon, topologie]
wp: [B1-K2-W1]
related: [cisco-etherchannel-lacp-configuratie, cisco-show-spanning-tree-lezen, cisco-trunk-8021q-native-vlan, cisco-vlan-aanmaken-toewijzen]
rights: Privileged EXEC en Global configuration
status: practice
errorcodes: []
source: Eigen labsjabloon op basis van Cisco Catalyst-documentatie voor EtherChannel en STP | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Twee switches zijn met twee parallelle kabels verbonden. Die kabels vormen een LACP-bundel die als trunk werkt. SW1 wordt vast de root van het spanning-tree.

## Topologie

```text
[SW1] Gi0/1 ======== Gi0/1 [SW2]
[SW1] Gi0/2 ======== Gi0/2 [SW2]
```

## Plan

| Onderdeel | Waarde |
|---|---|
| Bundel | Port-channel 1 (LACP, `active` aan beide kanten) |
| Trunk | VLAN 10 en 20 toegestaan |
| VLAN's | 10 (Admin), 20 (Sales) op beide switches |
| STP | SW1 root primary voor VLAN 10 en 20 |

## Configuratie SW1 (SW2 gelijk, zonder root primary)

```cisco change admin
configure terminal
hostname SW1
vlan 10
 name Admin
vlan 20
 name Sales
interface range GigabitEthernet0/1 - 2
 channel-group 1 mode active
interface Port-channel1
 switchport mode trunk
 switchport trunk allowed vlan 10,20
spanning-tree vlan 10,20 root primary
end
```

Op SW2 geef je dezelfde `channel-group 1 mode active` en dezelfde trunk-instellingen, maar zonder het commando `root primary`.

> [!VERIFIEER] Of je voor `switchport mode trunk` eerst `switchport trunk encapsulation dot1q` moet instellen, hangt af van het switchmodel. Het is ook gebruikelijk om de trunk-instellingen op het Port-channel-interface te zetten en niet op de losse poorten. Controleer je platform.

## Verificatiestappen

```cisco safe
show etherchannel summary
show interfaces trunk
show spanning-tree vlan 10
show spanning-tree root
```

1. `show etherchannel summary`: Po1 heeft vlag `SU` (Layer 2, in gebruik) en de poorten `Gi0/1` en `Gi0/2` hebben vlag `P` (in de bundel).
2. `show interfaces trunk`: Po1 staat als trunk met VLAN 10 en 20.
3. `show spanning-tree vlan 10`: op SW1 staat "This bridge is the root".
4. Koppel een van de twee kabels los: de bundel blijft actief en ping blijft werken.

## Veelvoorkomende fouten

- Twee keer `passive` vormt geen bundel: minstens een kant moet `active` zijn. Ook `on` aan de ene kant en LACP aan de andere kant werkt niet.
- Verschillende instellingen (speed, duplex, trunk) op de lidpoorten.
- Poorten in `suspended` of `s`-status door een niet-overeenkomende configuratie.
- `root primary` op beide switches.

## Uitbreidingsopdrachten

- Voeg een derde switch toe en bekijk welke poorten blokkeren.
- Stel PortFast en BPDU guard in op de toegangspoorten.

---
id: cisco-lab-sjabloon-vlsm-ip-plan
title: CCNA-labsjabloon: IP-plan met VLSM uitrekenen en controleren
category: cisco
subcategory: Labs
description: Voorbeeld van een VLSM-indeling van een /24 voor drie LAN's en twee point-to-point-links, met de berekening per subnet, maskers en wildcardmaskers en een controle op overlap.
kind: template
platform: Algemeen; geschikt voor elk Cisco-lab
version: Algemeen
difficulty: gemiddeld
tech: [Subnetting, VLSM, IPv4]
tags: [cisco, lab, ccna, vlsm, subnetting, ip-plan, /26, /27, /28, /30, wildcardmasker, subnetmasker, adresplan, sjabloon, rekenen, netwerkadres, broadcast]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-acl-wildcard-masker-rekenen, cisco-netwerkdocumentatie-sjabloon, cisco-lab-sjabloon-ospf-drie-routers, cisco-route-summarization]
rights: Geen
status: general
errorcodes: []
source: Algemene IPv4-subnettingregels (RFC 950 en RFC 4632) | https://www.rfc-editor.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Opdracht

Verdeel het netwerk 192.168.100.0/24 voor deze eisen:

- LAN A: 50 hosts
- LAN B: 25 hosts
- LAN C: 10 hosts
- Twee point-to-point-links tussen routers (elk 2 hosts)

## Werkwijze

1. Sorteer van groot naar klein.
2. Kies per eis het kleinste blok dat past: hosts plus 2 (netwerk en broadcast) moet kleiner dan of gelijk aan de blokgrootte zijn.
3. Begin elk blok op een grens die een veelvoud van de blokgrootte is.

## Berekening

| Eis | Hosts nodig | Blok | Prefix | Subnetmasker | Wildcard |
|---|---|---|---|---|---|
| LAN A | 50 | 64 | /26 | 255.255.255.192 | 0.0.0.63 |
| LAN B | 25 | 32 | /27 | 255.255.255.224 | 0.0.0.31 |
| LAN C | 10 | 16 | /28 | 255.255.255.240 | 0.0.0.15 |
| Link 1 | 2 | 4 | /30 | 255.255.255.252 | 0.0.0.3 |
| Link 2 | 2 | 4 | /30 | 255.255.255.252 | 0.0.0.3 |

Controle: een /26 heeft 2 tot de macht 6 is 64 adressen, dus 62 hosts (genoeg voor 50). Een /27 heeft 32 adressen, 30 hosts (genoeg voor 25). Een /28 heeft 16 adressen, 14 hosts (genoeg voor 10). Een /30 heeft 4 adressen, 2 hosts.

## Resultaat

| Subnet | Netwerkadres | Eerste host | Laatste host | Broadcast |
|---|---|---|---|---|
| LAN A | 192.168.100.0/26 | 192.168.100.1 | 192.168.100.62 | 192.168.100.63 |
| LAN B | 192.168.100.64/27 | 192.168.100.65 | 192.168.100.94 | 192.168.100.95 |
| LAN C | 192.168.100.96/28 | 192.168.100.97 | 192.168.100.110 | 192.168.100.111 |
| Link 1 | 192.168.100.112/30 | 192.168.100.113 | 192.168.100.114 | 192.168.100.115 |
| Link 2 | 192.168.100.116/30 | 192.168.100.117 | 192.168.100.118 | 192.168.100.119 |

Gebruikt: 192.168.100.0 tot en met .119. Vrij: 192.168.100.120 tot en met .255 (136 adressen) voor uitbreiding.

## Controle op overlap

Elk volgend blok begint direct na het vorige blok: .0-.63, .64-.95, .96-.111, .112-.115, .116-.119. Er is geen overlap en er zit geen gat. Controleer of het startadres een veelvoud van de blokgrootte is: 64 is een veelvoud van 32, 96 van 16, 112 en 116 van 4.

## Toepassen op de apparaten

Voorbeeld voor een interface met het eerste hostadres van LAN B:

```cisco change admin
configure terminal
interface GigabitEthernet0/1
 ip address 192.168.100.65 255.255.255.224
 no shutdown
end
```

En een OSPF-netwerkopdracht voor dit subnet gebruikt het wildcardmasker:

```cisco change admin
configure terminal
router ospf 1
 network 192.168.100.64 0.0.0.31 area 0
end
```

## Controle achteraf

```cisco safe
show ip interface brief
show ip route connected
```

Controleer dat elk subnet verschijnt met het verwachte prefix.

## Veelvoorkomende fouten

- Beginnen met het kleinste subnet, waardoor grote blokken niet meer passen.
- Vergeten dat netwerk- en broadcastadres niet als hostadres bruikbaar zijn.
- Een blok starten op een adres dat geen veelvoud van de blokgrootte is.
- Wildcard en subnetmasker door elkaar halen.

---
id: cisco-topologie-ontdekken-met-cdp
title: Een Cisco-netwerktopologie ontdekken met CDP en LLDP
category: cisco
subcategory: Troubleshooting
description: Stapsgewijs een onbekend Cisco-netwerk in kaart brengen met CDP en LLDP: buren uitlezen, doorklikken naar het volgende apparaat en de bevindingen vastleggen.
kind: procedure
platform: Cisco IOS en IOS XE; CDP is Cisco-eigen, LLDP is een open standaard
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, CDP, LLDP]
tags: [cisco, cdp, lldp, topologie, netwerk in kaart brengen, show cdp neighbors, show cdp neighbors detail, show lldp neighbors, buren, neighbor discovery, documentatie, onbekend netwerk, inventarisatie, overname]
wp: [B1-K2-W2, B1-K2-W1]
related: [cisco-cdp-lldp, cisco-netwerkdocumentatie-sjabloon, cisco-show-commandos-spiekbrief, cisco-switch-hardening]
rights: Privileged EXEC (enable) op elk apparaat; CDP of LLDP moet actief zijn
status: practice
errorcodes: []
source: Cisco IOS-documentatie voor CDP en LLDP | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een overname of storing in een onbekend netwerk wil je weten welke apparaten er zijn en hoe ze aan elkaar hangen. CDP (Cisco Discovery Protocol) en LLDP (Link Layer Discovery Protocol) laten direct aangesloten buren elkaar informatie over zichzelf delen. Je loopt apparaat voor apparaat door het netwerk.

## Wat deze protocollen delen

- Naam (hostname) en platform van de buur;
- Lokale poort en poort aan de andere kant;
- Beheeradres en IOS-versie (in de detail-uitvoer van CDP);
- Capabilities (router, switch, telefoon).

Het werkt alleen op laag 2 tussen direct verbonden apparaten en gaat niet door een router of ongemanaged switch heen.

## Werkwijze

1. Begin bij een apparaat waar je toegang toe hebt (bij voorkeur de core).
2. Lees de buren uit.
3. Noteer per buur: eigen poort, buurnaam, buurpoort en platform.
4. Pak het beheeradres uit de detail-uitvoer en maak verbinding met de volgende buur.
5. Herhaal tot je alle apparaten hebt gezien.
6. Teken of documenteer het resultaat.

```cisco safe
show cdp neighbors
show cdp neighbors detail
show lldp neighbors
show lldp neighbors detail
```

Voorbeeld van `show cdp neighbors` (illustratie):

```text output
Device ID    Local Intrfce   Holdtme  Capability  Platform    Port ID
SW2          Gig 0/1         150      S I         WS-C2960    Gig 0/24
R1           Gig 0/2         160      R B         ISR4331     Gi0/0/0
```

Met `show cdp neighbors detail` zie je onder meer het IP-adres en de softwareversie van de buur.

## Niet-Cisco apparaten

LLDP wordt ook door veel andere fabrikanten ondersteund. Staat LLDP op een Cisco-apparaat uit, dan zet je het aan:

```cisco change admin
configure terminal
lldp run
end
```

> [!VERIFIEER] LLDP is op sommige platformen standaard uit. Controleer op je model of `lldp run` globaal en per interface (`lldp transmit`, `lldp receive`) nodig is.

## Beveiligingsaspecten

CDP deelt model, versie en IP-adres. Dat is nuttig voor beheer maar ook voor een aanvaller. Schakel CDP uit op poorten naar eindgebruikers en externe partijen, bij voorkeur nadat je de topologie hebt vastgelegd:

```cisco change admin
configure terminal
interface FastEthernet0/5
 no cdp enable
end
```

## Controle achteraf

Vergelijk je tekening met een tweede bron (kabelplan of patchpaneeladministratie). Controleer op poorten die `up` zijn maar geen buur tonen: dat is een eindapparaat of een niet-Cisco apparaat zonder LLDP.

## Veelvoorkomende fouten

- Aannemen dat een ontbrekende buur betekent dat er niets aan hangt: CDP of LLDP kan uit staan.
- Alleen de ene richting documenteren.
- Het resultaat niet vastleggen, waardoor het volgende incident weer begint met zoeken.
- Per ongeluk CDP op de uplinks uitzetten.

---
id: cisco-ios-foutmeldingen-invalid-input
title: Cisco IOS-foutmeldingen: Invalid input, Incomplete command en Ambiguous command
category: cisco
subcategory: Troubleshooting
description: Betekenis en oplossing van de meest voorkomende CLI-meldingen op Cisco IOS, met een uitleg van het ^-teken, afkortingen, de verkeerde modus en onbedoelde DNS-opzoekingen.
kind: reference
platform: Cisco IOS en IOS XE; exacte meldingen kunnen per versie licht verschillen
version: Algemeen
difficulty: beginner
tech: [Cisco IOS, CLI]
tags: [cisco, foutmelding, % Invalid input detected, % Incomplete command, % Ambiguous command, invalid input, incomplete command, ambiguous command, unknown command, translating, domain lookup, no ip domain-lookup, modus, configuratiemodus, caret, ^]
wp: [B1-K1-W1, B1-K1-W2]
related: [cisco-terminal-tips-pipes-do, cisco-cli-modi-navigatie, cisco-show-commandos-spiekbrief, cisco-ios-switch-basis]
rights: Alle modi
status: practice
errorcodes: []
source: Cisco IOS Configuration Fundamentals Configuration Guide (CLI) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De IOS-CLI geeft korte meldingen die beginnen met een procentteken. Ze zeggen vaak precies wat er mis is, maar niet iedereen leest ze goed. Dit artikel legt de meest voorkomende uit.

## Overzicht

| Melding | Betekenis |
|---|---|
| `% Invalid input detected at '^' marker.` | Het commando of een deel ervan is onbekend of staat in de verkeerde modus |
| `% Incomplete command.` | Het commando is geldig, maar er ontbreekt een verplicht argument |
| `% Ambiguous command: "..."` | Je afkorting past op meerdere commando's |
| `% Unknown command or computer name, or unable to find computer address` | IOS begrijpt het niet als commando en probeerde het als hostnaam |

## Invalid input detected

Het caret-teken `^` staat onder de plek waar IOS het niet meer begrijpt. Voorbeeld (illustratie):

```text output
R1(config)#shwo ip route
          ^
% Invalid input detected at '^' marker.
```

Mogelijke oorzaken:

- Typefout.
- Verkeerde modus: een `show`-commando in configuratiemodus werkt niet zonder `do`. Of een configuratiecommando in Privileged EXEC.
- Het commando bestaat niet op deze versie of dit platform (bijvoorbeeld een functie die dit model niet ondersteunt).
- Een argument is in het verkeerde formaat of buiten het bereik.

Oplossing: kijk waar het `^` staat, gebruik `?` voor de geldige opties op die plek, en controleer de modus aan de prompt.

```cisco safe
show ip ?
```

Een show-commando in een configuratiemodus voer je uit met `do`:

```cisco safe
do show ip interface brief
```

## Incomplete command

```text output
R1(config-if)#ip address 192.168.1.1
% Incomplete command.
```

Er ontbreekt een argument, hier het subnetmasker. Typ het commando met een spatie en daarna `?` om te zien wat verwacht wordt.

## Ambiguous command

Met afkortingen werk je snel, maar een afkorting moet uniek zijn.

```text output
R1#s
% Ambiguous command: "s"
```

Voeg tekens toe tot er maar een commando overblijft (`sh` is voor `show` meestal uniek), of gebruik `?` direct achter de letters (zonder spatie) om de opties te zien.

## Onbedoelde DNS-opzoeking

Typ je een niet-bestaand woord in Privileged EXEC, dan probeert IOS dat als hostnaam te benaderen (Telnet) en wacht je even:

```text output
R1#shw
Translating "shw"...domain server (255.255.255.255)
% Unknown command or computer name, or unable to find computer address
```

Dit voorkom je op een apparaat waarop je geen DNS gebruikt:

```cisco change admin
configure terminal
no ip domain-lookup
end
```

Onderbreek een lopende opzoeking met de toetsencombinatie Ctrl+Shift+6, daarna `x`.

## Meer meldingen

| Melding | Mogelijke oorzaak |
|---|---|
| `% Access denied` of authenticatie mislukt | Verkeerd wachtwoord of onvoldoende rechten |
| Melding dat een adres overlapt met een andere interface | Twee interfaces met IP-adressen in hetzelfde subnet |
| Melding bij het opslaan of kopieren van bestanden | Server of pad onbereikbaar, geen ruimte |

> [!VERIFIEER] De precieze tekst van deze meldingen verschilt per versie. Gebruik ze als aanwijzing en lees de melding zelf op je apparaat.

## Controle achteraf

Herhaal het commando na de correctie en controleer met een show-commando dat de wijziging zichtbaar is:

```cisco safe
show running-config interface GigabitEthernet0/0
```

## Veelvoorkomende fouten

- Meldingen negeren en toch verdergaan met de configuratie: een mislukt commando heeft dan geen effect.
- Een lange configuratie plakken zonder de uitvoer te controleren op `%`-meldingen.
- Een configuratiecommando in de verkeerde modus (en het niet merken aan de prompt).

---
id: cisco-interface-status-up-down-betekenis
title: Cisco interface-status uitgelegd: up/up, up/down, down/down en administratively down
category: cisco
subcategory: Troubleshooting
description: Wat de twee statuswoorden in show ip interface brief betekenen (status en line protocol) en welke oorzaak bij elke combinatie hoort.
kind: reference
platform: Cisco IOS en IOS XE
version: Algemeen
difficulty: beginner
tech: [Cisco IOS, Ethernet]
tags: [cisco, interface status, up up, up down, down down, administratively down, line protocol, show ip interface brief, show interfaces, no shutdown, shutdown, laag 1, laag 2, link, carrier]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-show-commandos-spiekbrief, cisco-show-interfaces-foutteller, cisco-interface-flapping-diagnose, cisco-err-disabled-diagnose]
rights: User EXEC of Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS Interface and Hardware Component Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In `show ip interface brief` en `show interfaces` staan twee statuswaarden: de **status** (laag 1, fysiek) en het **line protocol** (laag 2). De combinatie zegt veel over de oorzaak.

```cisco safe
show ip interface brief
show interfaces GigabitEthernet0/0
```

Eerste regel van `show interfaces` (illustratie):

```text output
GigabitEthernet0/0 is up, line protocol is up
```

## Betekenis per combinatie

| Status | Line protocol | Betekenis en veelvoorkomende oorzaak |
|---|---|---|
| up | up | Werkt op laag 1 en 2 |
| up | down | Link is er, maar laag 2 werkt niet: encapsulatie of keepalive niet passend, klokprobleem op een seriële link |
| down | down | Geen signaal: kabel los of defect, tegenpartij uit, verkeerd kabeltype, SFP-probleem |
| administratively down | down | Poort is met `shutdown` uitgezet |
| err-disabled (switch) | down | Door de switch uitgezet vanwege een beveiligingsfunctie |

## Per geval

### up/up

De interface werkt. Dat zegt niets over IP-instellingen of routering. Controleer verder op laag 3.

### down/down

1. Controleer de kabel en de tegenpartij.
2. Controleer of de tegenpartij aan staat en de poort niet uit staat.
3. Probeer een andere kabel en een andere poort.
4. Bij glasvezel: controleer type, golflengte en polariteit.

### administratively down

De poort is uitgezet in de configuratie. Zet hem aan als dat de bedoeling is:

```cisco change admin
configure terminal
interface GigabitEthernet0/1
 no shutdown
end
```

### up/down

Op een Ethernet-poort van een switch komt dit zelden voor. Bij een routerinterface kan het wijzen op een niet-passende encapsulatie of dat de tegenpartij geen keepalives beantwoordt. Bij een subinterface of een SVI staat de status afhankelijk van de onderliggende poort of het VLAN.

> [!INFO] Een SVI (`interface Vlan10`) is pas `up/up` als het VLAN bestaat en er minstens een actieve poort in dat VLAN (of een trunk met dat VLAN) is.

## Controle achteraf

Na het oplossen moet de interface `up/up` zijn en de foutteller niet meer stijgen:

```cisco safe
show interfaces GigabitEthernet0/1
```

## Veelvoorkomende fouten

- Alleen kijken naar de LED en niet naar de configuratie.
- `no shutdown` vergeten na een nieuwe routerinterface.
- Een up/up interface als bewijs zien dat het IP-adres goed staat.
- Een interface die `down/down` is met software proberen op te lossen terwijl de kabel losligt.

---
id: cisco-syslog-meldingen-severity-lezen
title: Cisco logmeldingen lezen: formaat en severity-niveaus (0 tot 7)
category: cisco
subcategory: Troubleshooting
description: Hoe een Cisco-syslogmelding is opgebouwd, wat de severity-niveaus betekenen en hoe je logging naar buffer en syslogserver instelt en filtert.
kind: reference
platform: Cisco IOS en IOS XE
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, syslog]
tags: [cisco, syslog, logging, severity, emergencies, alerts, critical, errors, warnings, notifications, informational, debugging, logging buffered, logging host, logging trap, timestamps, mnemonic, facility, logregel]
wp: [B1-K2-W2]
related: [cisco-logging-klok-ntp, cisco-debug-veilig-gebruiken, cisco-interface-flapping-diagnose, cisco-show-commandos-spiekbrief]
rights: Privileged EXEC; Global configuration voor instellen
status: practice
errorcodes: []
source: Cisco IOS System Message Guide en Configuration Fundamentals Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Opbouw van een logmelding

Voorbeeld (illustratie):

```text output
*Dec  1 10:15:32.123: %LINK-3-UPDOWN: Interface GigabitEthernet0/1, changed state to down
```

| Deel | Betekenis |
|---|---|
| `*Dec  1 10:15:32.123` | Tijdstempel. Een asterisk betekent dat de klok niet is gesynchroniseerd met een betrouwbare bron |
| `%LINK` | Facility: het onderdeel dat de melding geeft |
| `3` | Severity (0 tot en met 7) |
| `UPDOWN` | Mnemonic: korte code voor het soort melding |
| Rest | De beschrijving |

## Severity-niveaus

| Niveau | Naam | Betekenis |
|---|---|---|
| 0 | emergencies | Systeem onbruikbaar |
| 1 | alerts | Directe actie nodig |
| 2 | critical | Kritieke toestand |
| 3 | errors | Foutmelding |
| 4 | warnings | Waarschuwing |
| 5 | notifications | Normale, maar belangrijke gebeurtenis |
| 6 | informational | Informatie |
| 7 | debugging | Debuguitvoer |

Een lager getal is ernstiger. Stel je een niveau in, dan zie je dat niveau en alle ernstiger niveaus.

## Logging bekijken

```cisco safe
show logging
show clock
```

## Logging instellen

```cisco change admin
configure terminal
service timestamps log datetime msec
logging buffered 16384 informational
logging host 192.168.1.50
logging trap warnings
end
```

- `logging buffered` bewaart meldingen in het RAM, tot de herstart.
- `logging host` stuurt meldingen naar een syslogserver (voorbeeldadres).
- `logging trap warnings` beperkt de verzonden meldingen naar de server tot niveau 4 en lager.

> [!VERIFIEER] Het gedrag van de standaardwaarden (bijvoorbeeld de standaardgrootte van de buffer en het consoleniveau) verschilt per platform. Controleer `show logging` na het instellen.

## Filteren

```cisco safe
show logging | include UPDOWN
show logging | include %SPANTREE
```

## Tijd is belangrijk

Zonder juiste klok zijn de tijdstempels onbetrouwbaar. Stel NTP in (zie het artikel over logging en NTP) en controleer `show clock`.

## Controle achteraf

Veroorzaak een kleine, ongevaarlijke gebeurtenis (bijvoorbeeld een poort aan en uit in een lab) en controleer dat de melding in de buffer en op de syslogserver terechtkomt.

## Veelvoorkomende fouten

- Logging naar het RAM als enige bewijs bewaren: na een herstart is het weg.
- Een te lage severity op de syslogserver, waardoor de server overspoeld wordt.
- Geen NTP, waardoor logregels van verschillende apparaten niet te vergelijken zijn.
- Het consoleniveau te hoog zetten (debugging) op een drukke router.

---
id: cisco-running-config-structuur-lezen
title: Een Cisco running-config lezen: opbouw en handige filters
category: cisco
subcategory: Beheer
description: Hoe een Cisco-configuratiebestand is opgebouwd, hoe je snel de relevante sectie vindt met show running-config en | section, | include en | begin, en wat je moet controleren.
kind: reference
platform: Cisco IOS en IOS XE
version: Algemeen
difficulty: beginner
tech: [Cisco IOS, running-config]
tags: [cisco, running-config, configuratie lezen, show running-config, section, include, begin, exclude, interface, line vty, hostname, enable secret, uitgang, opbouw, configuratiebestand, config lezen]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-terminal-tips-pipes-do, cisco-show-commandos-spiekbrief, cisco-configuratie-opslaan-back-uppen, cisco-netwerkdocumentatie-sjabloon]
rights: Privileged EXEC (enable)
status: practice
errorcodes: []
source: Cisco IOS Configuration Fundamentals Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een configuratie van enkele honderden regels lees je niet van boven naar beneden. Als je de vaste opbouw kent en filters gebruikt, vind je binnen een minuut wat je zoekt.

## Opbouw (globaal)

De volgorde in `show running-config` is vrijwel altijd:

1. Versie- en servicegegevens (`version`, `service ...`);
2. `hostname`, wachtwoorden (`enable secret`) en AAA;
3. Globale instellingen (`ip domain-name`, `ip routing`, VLAN's, spanning-tree);
4. Interfaces, van laag naar hoog;
5. Routeringsprotocollen en statische routes;
6. ACL's, NAT en andere services;
7. Lijnen (`line con 0`, `line vty 0 15`), banner;
8. `end`.

Een uitroepteken `!` is een scheidingsregel of commentaar.

Voorbeeldfragment (illustratie, ingekort):

```text output
hostname R1
!
interface GigabitEthernet0/0
 ip address 192.168.1.1 255.255.255.0
 no shutdown
!
router ospf 1
 network 192.168.1.0 0.0.0.255 area 0
!
line vty 0 4
 login local
 transport input ssh
end
```

## Filters

```cisco safe
show running-config | section interface
show running-config | section router ospf
show running-config | include ip route
show running-config | begin line vty
show running-config | exclude !
show running-config interface GigabitEthernet0/0
```

| Filter | Gebruik |
|---|---|
| `section` | Toont blokken die beginnen met de zoekterm, inclusief de onderliggende regels |
| `include` | Alleen regels die de zoekterm bevatten |
| `exclude` | Alles behalve regels met de zoekterm |
| `begin` | Alles vanaf de eerste regel met de zoekterm |

## Controlepunten bij het lezen

- Staat elke gebruikte interface op `no shutdown` en heeft hij een adres?
- Bestaan de VLAN's waarnaar de poorten verwijzen?
- Zijn er `access-group`-regels op interfaces (en bestaat die ACL)?
- Staan er statische routes die naar niet-bestaande next-hops wijzen?
- Zijn de wachtwoorden versleuteld (`secret`) en is beheer via SSH beperkt?

## Vergelijken met de opgeslagen configuratie

```cisco safe
show running-config
show startup-config
```

Verschillen betekenen dat niet-opgeslagen wijzigingen bestaan. Een vergelijkingshulpmiddel op een computer helpt bij lange bestanden.

> [!LET OP] Een running-config kan wachtwoordhashes en SNMP-communities bevatten. Deel de uitvoer nooit ongeschoond in een openbaar ticket of chat.

## Controle achteraf

Controleer na een wijziging alleen de relevante sectie, bijvoorbeeld `show running-config interface <naam>`, en bevestig dat de wijziging precies zo staat als bedoeld.

## Veelvoorkomende fouten

- Een configuratiesectie missen doordat de zoekterm een spatie of hoofdletter anders heeft.
- Denken dat `show running-config` ook de niet-standaardwaarden toont: standaardwaarden worden meestal niet getoond.
- Pas uitgevoerde wijzigingen niet opslaan.

---
id: cisco-woordenlijst-afkortingen
title: Cisco-woordenlijst: afkortingen en begrippen voor beheer en troubleshooting
category: cisco
subcategory: Naslag
description: Alfabetische lijst met veelgebruikte Cisco- en netwerkafkortingen (ACL, CDP, DTP, HSRP, SVI, VLAN en meer) met een korte uitleg en verwijzing naar verdiepende artikelen.
kind: reference
platform: Cisco IOS en IOS XE; algemene netwerkterminologie
version: Algemeen
difficulty: beginner
tech: [Cisco IOS, netwerken]
tags: [cisco, woordenlijst, afkortingen, glossary, begrippen, acl, arp, bpdu, cdp, cef, dai, dhcp, dtp, hsrp, lacp, lldp, nat, pat, ospf, rommon, stp, svi, vlan, vty, spiekbrief, uitleg]
wp: [B1-K1-W2, B1-K2-W2]
related: [cisco-ios-switch-basis, cisco-router-switch-l3-switch-vergelijking, cisco-ios-iosxe-nxos-verschillen, cisco-cli-modi-navigatie]
rights: Geen
status: general
errorcodes: []
source: Algemene netwerkterminologie en Cisco-documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een snelle naslag voor afkortingen die je tegenkomt in Cisco-documentatie, CLI-uitvoer en examens.

## Lijst

| Afkorting | Betekenis | Korte uitleg |
|---|---|---|
| ACL | Access Control List | Lijst met permit- en deny-regels om verkeer te filteren |
| ARP | Address Resolution Protocol | Koppelt een IPv4-adres aan een MAC-adres |
| BPDU | Bridge Protocol Data Unit | Bericht waarmee switches STP uitwisselen |
| CDP | Cisco Discovery Protocol | Cisco-eigen protocol om buren te ontdekken |
| CEF | Cisco Express Forwarding | Snelle doorstuurmethode op basis van een forwardingtabel |
| CLI | Command-Line Interface | De opdrachtregel van IOS |
| DAI | Dynamic ARP Inspection | Controleert ARP-berichten op een switch |
| DHCP | Dynamic Host Configuration Protocol | Deelt automatisch IP-instellingen uit |
| DTP | Dynamic Trunking Protocol | Onderhandelt automatisch over trunking |
| EIGRP | Enhanced Interior Gateway Routing Protocol | Cisco-routeringsprotocol |
| FHRP | First Hop Redundancy Protocol | Familie voor gateway-redundantie (zoals HSRP) |
| HSRP | Hot Standby Router Protocol | Cisco-protocol voor een virtuele gateway |
| IOS | Internetwork Operating System | Besturingssysteem van Cisco-apparatuur |
| IOS XE | IOS XE (Cisco) | Opvolger van IOS op nieuwere platformen |
| LACP | Link Aggregation Control Protocol | Standaardprotocol voor EtherChannel (802.3ad) |
| LLDP | Link Layer Discovery Protocol | Open standaard voor het ontdekken van buren |
| MAC | Media Access Control | Hardware-adres van een netwerkkaart |
| NAT | Network Address Translation | Vertaalt IP-adressen |
| NTP | Network Time Protocol | Synchroniseert de klok |
| NVRAM | Non-Volatile RAM | Geheugen voor de startup-config |
| OSPF | Open Shortest Path First | Link-state routeringsprotocol |
| PAT | Port Address Translation | NAT-variant met poortnummers (overload) |
| PoE | Power over Ethernet | Voeding via de netwerkkabel |
| PVST+ | Per-VLAN Spanning Tree Plus | Cisco-variant van STP per VLAN |
| RSTP | Rapid Spanning Tree Protocol | Snellere versie van STP (802.1w) |
| ROMMON | ROM Monitor | Minimale opstartomgeving voor herstel |
| SFP | Small Form-factor Pluggable | Verwisselbare transceivermodule |
| SNMP | Simple Network Management Protocol | Protocol voor monitoring en beheer |
| SPAN | Switched Port Analyzer | Poortspiegeling voor packet capture |
| SSH | Secure Shell | Versleutelde beheerverbinding |
| STP | Spanning Tree Protocol | Voorkomt lussen in laag 2 |
| SVI | Switched Virtual Interface | Virtuele laag 3-interface op een VLAN (`interface Vlan10`) |
| TAC | Technical Assistance Center | Supportafdeling van Cisco |
| TFTP | Trivial File Transfer Protocol | Eenvoudig bestandsoverdrachtsprotocol |
| TTL | Time To Live | Teller die voorkomt dat IP-pakketten eindeloos rondgaan |
| VLAN | Virtual LAN | Logisch gescheiden laag 2-netwerk |
| VRF | Virtual Routing and Forwarding | Aparte routingtabel op hetzelfde apparaat |
| VTP | VLAN Trunking Protocol | Verspreidt VLAN-gegevens tussen switches |
| VTY | Virtual Teletype | Virtuele lijnen voor Telnet en SSH |
| WLC | Wireless LAN Controller | Beheert access points |

## Veelgebruikte termen

- **Running-config**: de actieve configuratie in het RAM.
- **Startup-config**: de opgeslagen configuratie die bij het opstarten wordt geladen.
- **Access-poort**: poort voor een eindapparaat in een enkel VLAN.
- **Trunk**: poort die meerdere VLAN's doorgeeft.
- **Native VLAN**: het VLAN dat op een 802.1Q-trunk ongetagd wordt verstuurd.
- **Gateway of last resort**: de default route in de routingtabel.
- **Administrative distance**: betrouwbaarheidswaarde van een routebron.
- **Metric**: kostenmaat waarmee een routeringsprotocol het beste pad kiest.
- **Next hop**: het volgende apparaat op het pad naar een bestemming.

## Controle achteraf

Gebruik de lijst om afkortingen in documentatie en tickets te verklaren. Ontbreekt een term, voeg die dan toe aan je eigen teamdocumentatie.

## Veelvoorkomende fouten

- PAT en NAT als twee los staande dingen zien: PAT is een variant van NAT.
- SVI verwarren met een fysieke interface.
- LACP en PAgP door elkaar halen: LACP is een open standaard, PAgP is Cisco-eigen.
- Denken dat CDP en LLDP onderling compatibel zijn zonder instelling.

---
id: cisco-router-switch-l3-switch-vergelijking
title: Router, switch en Layer 3-switch vergeleken
category: cisco
subcategory: Concepten
description: Wat een router, een Layer 2-switch en een Layer 3-switch doen, waarin ze verschillen en wanneer je welk apparaat kiest in een kantoornetwerk.
kind: concept
platform: Cisco-apparatuur; principes gelden voor elk merk
version: Algemeen
difficulty: beginner
tech: [Cisco IOS, routing, switching]
tags: [cisco, router, switch, layer 3 switch, l3 switch, multilayer switch, vergelijking, routeren, schakelen, broadcast domein, collision domain, vlan, inter-vlan routing, svi, keuze, apparaat kiezen]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-layer3-switch-ip-routing-svi, cisco-router-subinterfaces-inter-vlan, cisco-ios-switch-basis, cisco-woordenlijst-afkortingen]
rights: Geen
status: general
errorcodes: []
source: Algemene netwerkkennis (OSI-model, switching en routing) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Kern

| Eigenschap | Layer 2-switch | Router | Layer 3-switch |
|---|---|---|---|
| Beslist op basis van | MAC-adres | IP-adres | MAC-adres en IP-adres |
| OSI-laag | 2 | 3 | 2 en 3 |
| Breekt het broadcastdomein | Nee (per VLAN gescheiden) | Ja, per interface | Ja, per VLAN (routering tussen VLAN's) |
| Poorten | Veel Ethernet-poorten | Weinig poorten, soms WAN | Veel Ethernet-poorten |
| Typische taak | Eindapparaten aansluiten | Koppelen van netwerken en WAN, NAT, VPN | Snelle routering tussen VLAN's in het LAN |
| Routeren tussen VLAN's | Nee | Ja (router-on-a-stick) | Ja (SVI's) |

## Layer 2-switch

Leert MAC-adressen en stuurt frames door naar de juiste poort. Zonder VLAN's vormt het hele apparaat een broadcastdomein. Met VLAN's maak je meerdere gescheiden domeinen, maar zonder routering kunnen ze niet met elkaar praten.

## Router

Verbindt verschillende IP-netwerken en kiest het pad op basis van de routingtabel. Een router doet vaak ook NAT, VPN, firewallfuncties en routeringsprotocollen. Elk poort is een apart broadcastdomein. Het aantal poorten is meestal beperkt en de doorvoer per poort lager dan bij een switch.

## Layer 3-switch

Combineert de snelheid van een switch met routering. Met `ip routing` en SVI's routeert hij verkeer tussen VLAN's, vaak in hardware. In een groter kantoornetwerk is dit de gebruikelijke manier om inter-VLAN routing te doen. Een Layer 3-switch heeft doorgaans minder WAN-functies dan een router.

```cisco change admin
configure terminal
ip routing
interface Vlan10
 ip address 192.168.10.1 255.255.255.0
 no shutdown
end
```

## Wanneer kies je wat?

- **Klein kantoor, een of twee VLAN's, een internetaansluiting:** een router (of een router met geintegreerde switchpoorten) voldoet; router-on-a-stick is mogelijk.
- **Meerdere VLAN's met veel intern verkeer:** een Layer 3-switch als gateway voor de VLAN's.
- **WAN, VPN en NAT naar internet:** een router of firewall aan de rand.
- **Toegangslaag:** Layer 2-switches met VLAN's en trunks naar de core.

> [!INFO] Dit zijn vuistregels. De echte keuze hangt af van doorvoer, aantal poorten, functies, licenties en budget. Controleer de datasheet van het model.

## Uitleg collision en broadcast

- Een switch maakt van elke poort een eigen collision domain.
- Een broadcast gaat naar alle poorten in hetzelfde VLAN.
- Een router stuurt broadcasts niet door tussen netwerken.

## Controle achteraf

Controleer of een apparaat daadwerkelijk routeert:

```cisco safe
show ip route
show ip interface brief
show running-config | include ip routing
```

Een switch zonder `ip routing` vult de routingtabel niet voor transitverkeer.

## Veelvoorkomende fouten

- Denken dat een switch met VLAN's automatisch tussen VLAN's routeert.
- Een Layer 3-switch gebruiken voor taken die een router (of firewall) vereisen, zoals VPN of NAT, zonder te controleren of het model dat kan.
- Vergeten `ip routing` aan te zetten.
- De routerpoort als bottleneck bij router-on-a-stick niet inschatten.

---
id: cisco-certificeringen-overzicht
title: Cisco-certificeringen: algemeen overzicht van niveaus
category: cisco
subcategory: Naslag
description: Feitelijk, algemeen overzicht van de Cisco-certificeringsniveaus (Associate, Professional, Expert) en waar je voor actuele examens en voorwaarden terecht kunt.
kind: reference
platform: Algemeen
version: Algemeen; certificeringsstructuur wijzigt periodiek
difficulty: beginner
tech: [Cisco]
tags: [cisco, certificering, certificeringen, ccna, ccnp, ccie, cct, examen, associate, professional, expert, studiepad, loopbaan, 200-301]
wp: [B1-K1-W2]
related: [cisco-woordenlijst-afkortingen, cisco-lab-sjabloon-vlsm-ip-plan, cisco-ios-switch-basis]
rights: Geen
status: unverified
errorcodes: []
source: Cisco Learning and Certifications | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een korte, algemene oriëntatie op de Cisco-certificeringsniveaus. De exacte examens, codes, voorwaarden en kosten wijzigen regelmatig. Raadpleeg daarom altijd de actuele officiële pagina van Cisco.

> [!VERIFIEER] Dit artikel beschrijft alleen de algemene structuur. Examencodes, examenonderwerpen, geldigheidsduur en prijzen zijn niet gecontroleerd tegen de actuele bron. Controleer ze op de officiële Cisco-site voordat je een studiepad kiest.

## Niveaus in grote lijnen

| Niveau | Doel | Typisch voor |
|---|---|---|
| Entry | Basisvaardigheden voor technici | Eerste stappen in IT-support of installatie |
| Associate (CCNA) | Brede basis in netwerken: switching, routing, IP-diensten, beveiliging, automatisering | Netwerkbeheerders en studenten in opleiding |
| Professional (CCNP) | Verdieping op een specialisatie, bijvoorbeeld enterprise-netwerken, beveiliging, datacenter of service provider | Ervaren netwerkbeheerders en engineers |
| Expert (CCIE) | Hoogste technisch niveau met een praktijkexamen op een specialisatie | Senior-engineers en architecten |

## CCNA in de praktijk

Het CCNA-niveau dekt de onderwerpen waar deze kennisbank veel over bevat: IP-adressering en subnetting, VLAN's en trunks, STP en EtherChannel, routering (statisch en OSPF), NAT, DHCP, ACL's, basisbeveiliging en een inleiding in automatisering. Veel labopdrachten in dit hoofdstuk zijn bedoeld om deze onderwerpen te oefenen.

## Werkwijze voor een studiepad

1. Bepaal je doel: beheer, ontwerp of beveiliging.
2. Controleer op de officiële site welke examens daarbij horen en wat het examenprofiel is.
3. Bouw ervaring met labs in een simulator of op fysieke apparatuur.
4. Maak oefentoetsen en noteer zwakke onderwerpen.
5. Plan het examen en controleer de voorwaarden (identiteitsbewijs, examencentrum, online toezicht).

## Controle achteraf

Houd de geldigheidsdatum van je certificering bij en plan tijdig verlenging of een vervolgstap.

## Veelvoorkomende fouten

- Een studieboek van een oudere examenversie gebruiken zonder te controleren wat er is veranderd.
- Alleen theorie leren en niet oefenen in een lab.
- Aannemen dat een certificaat een vervanging is voor praktijkervaring: beide vullen elkaar aan.
- Informatie over examenvoorwaarden van een niet-officiële bron overnemen.
