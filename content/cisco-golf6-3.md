---
id: cisco-ios-snmpv3-gebruiker-groep-authpriv
title: SNMPv3 configureren met groep, gebruiker en authPriv
category: cisco
subcategory: Beveiliging
description: Veilige netwerkmonitoring inrichten op Cisco IOS met SNMPv3-groepen, gebruikers en versleuteling via authPriv.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, SNMPv3, Beveiliging, Monitoring]
tags: [snmp, snmpv3, authpriv, sha, aes, monitoring, nms, snmp-server, gebruiker, groep, beveiliging, acl]
wp: [B1-K2-W2, P2-K1-W2, P2-K2-W1]
related: [cisco-switch-hardening, cisco-ios-syslog-buffered-trap-logging-beheer, cisco-ssh-aaa-tacacs-radius-beheer, cisco-logging-klok-ntp]
status: practice
errorcodes: []
source: Cisco IOS System Management Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met SNMPv3 monitor je Cisco-switches en -routers vanuit een Network Management System (NMS) zonder onversleutelde community-strings zoals bij SNMPv1 of SNMPv2c. Met het beveiligingsniveau `authPriv` worden zowel de authenticatie als de SNMP-inhoud versleuteld.

| Beveiligingsniveau | Authenticatie | Versleuteling | Toepassing |
| --- | --- | --- | --- |
| `noAuthNoPriv` | Gebruikersnaam | Geen | Alleen voor afgesloten testomgevingen |
| `authNoPriv` | MD5 of SHA | Geen | Integriteit zonder vertrouwelijkheid |
| `authPriv` | SHA / SHA-2 | AES (128/256) | Standaard voor productieomgevingen |

### Configuratie van ACL, view, groep en gebruiker

Beperk SNMP-toegang altijd met een standaard ACL tot het IP-adres van de monitoringserver en schakel eventuele oude SNMPv2c-community's uit.

```cisco change
LAB-SW01# configure terminal
LAB-SW01(config)# ip access-list standard SNMP-NMS-ACL
LAB-SW01(config-std-nacl)# permit host 198.51.100.10
LAB-SW01(config-std-nacl)# deny any log
LAB-SW01(config-std-nacl)# exit
LAB-SW01(config)# snmp-server view MON-VIEW iso included
LAB-SW01(config)# snmp-server group NMS-GRP v3 priv read MON-VIEW access SNMP-NMS-ACL
LAB-SW01(config)# snmp-server user monuser NMS-GRP v3 auth sha AuthSleutel!2026 priv aes 128 PrivSleutel!2026
LAB-SW01(config)# no snmp-server community public
LAB-SW01(config)# end
```

> [!VERIFIEER] Ondersteuning voor sterkere algoritmen zoals `sha-2 256` en `aes 256` verschilt per Cisco IOS- en IOS XE-versie. Controleer met `?` achter `auth` en `priv` welke hash- en encryptiemethoden jouw image ondersteunt.

## Voorbeeld

Controleer na configuratie of de groep en gebruiker actief zijn. De gebruiker wordt uit veiligheidsoverwegingen niet getoond in `show running-config`.

```text output
LAB-SW01# show snmp user

User name: monuser
Engine ID: 800000090300AABBCC001000
storage-type: nonvolatile        active
Authentication Protocol: SHA
Privacy Protocol: AES128
Group-name: NMS-GRP

LAB-SW01# show snmp group
groupname: NMS-GRP                          security model:v3 priv
contextname: <no context specified>         storage-type: nonvolatile
readview : MON-VIEW                         writeview: <no writeview specified>
notifyview: <no notifyview specified>
row status: active      access-list: SNMP-NMS-ACL
```

## Veelvoorkomende fouten

- **Gebruiker niet zichtbaar in running-config**: `snmp-server user` wordt als hash opgeslagen in NVRAM en verschijnt niet in `show running-config`. Gebruik altijd `show snmp user`.
- **Algoritme-mismatch met NMS**: Als het NMS bijvoorbeeld `SHA-256` verwacht terwijl de switch op `SHA` (SHA-1) staat, mislukt elke poll zonder duidelijke foutmelding op de console.
- **EngineID achteraf aanpassen**: Het wijzigen van `snmp-server engineID local` maakt bestaande SNMPv3-gebruikers ongeldig; maak gebruikers daarna opnieuw aan.
- **Oude community-strings laten staan**: Zolang `snmp-server community public RO` actief blijft, kan het apparaat alsnog onversleuteld via SNMPv2c worden uitgelezen.

## Controle achteraf

```cisco safe
LAB-SW01# show snmp user
LAB-SW01# show snmp group
LAB-SW01# show snmp engineID
LAB-SW01# show running-config | include snmp-server
LAB-SW01# show access-lists SNMP-NMS-ACL
```
---
id: cisco-ios-syslog-buffered-trap-logging-beheer
title: Syslog, buffered logging en trap-niveaus beheren
category: cisco
subcategory: Beheer
description: Lokale RAM-buffers en externe syslog-servers op Cisco IOS inrichten met de juiste severity-niveaus en tijdstempels.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Syslog, Logging, Beheer]
tags: [syslog, logging, buffered, trap, severity, timestamps, monitor, console, logboek, monitoring, troubleshooting]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-logging-klok-ntp, cisco-ios-console-vty-exec-timeout-logging-sync, cisco-ios-snmpv3-gebruiker-groep-authpriv, cisco-switch-hardening]
status: practice
errorcodes: []
source: Cisco IOS System Management Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met gestructureerde syslog- en buffered logging leg je foutmeldingen, interface-wijzigingen en beveiligingsgebeurtenissen vast in lokaal RAM en op een centrale syslog-server, zodat storingen en incidenten betrouwbaar te analyseren zijn.

| Niveau | Naam | Betekenis | Praktijkvoorbeeld |
| --- | --- | --- | --- |
| 0 | `emergencies` | Systeem onbruikbaar | Kritieke systeemcrash |
| 1 | `alerts` | Directe actie vereist | Hardwaretemperatuur te hoog |
| 2 | `critical` | Kritieke fout | Voeding of ventilator uitgevallen |
| 3 | `errors` | Foutmelding | Interface-fout of geheugenprobleem |
| 4 | `warnings` | Waarschuwing | Mislukte login of drempelwaarde bereikt |
| 5 | `notifications` | Normale belangrijke gebeurtenis | Interface up/down, configuratiewijziging |
| 6 | `informational` | Informatieve melding | ACL-hits, sessie-info |
| 7 | `debugging` | Uitgebreide diagnose | Output van `debug`-commando's |

### Buffered logging en externe syslog-server instellen

Stel altijd nauwkeurige tijdstempels in, gebruik een vaste broninterface voor consistente logs en begrens het trap-niveau om de syslog-server niet te overbelasten.

```cisco change
LAB-RTR01# configure terminal
LAB-RTR01(config)# service timestamps log datetime msec localtime show-timezone
LAB-RTR01(config)# logging buffered 65536 informational
LAB-RTR01(config)# logging console warnings
LAB-RTR01(config)# logging monitor informational
LAB-RTR01(config)# logging trap notifications
LAB-RTR01(config)# logging facility local6
LAB-RTR01(config)# logging source-interface Loopback0
LAB-RTR01(config)# logging host 198.51.100.20
LAB-RTR01(config)# end
```

Om tijdens een actieve SSH-sessie live logregels te zien, schakel je tijdelijk terminal-monitoring in (en na afloop weer uit).

```cisco safe
LAB-RTR01# terminal monitor
LAB-RTR01# terminal no monitor
```

> [!VERIFIEER] Oudere Cisco IOS-versies gebruiken soms `logging 198.51.100.20` in plaats van `logging host 198.51.100.20`, en de maximale buffergrootte hangt af van het vrije RAM-geheugen op het specifieke model.

## Voorbeeld

Met `show logging` controleer je per doel (console, monitor, buffer, trap) welk niveau actief is en lees je recente berichten uit.

```text output
LAB-RTR01# show logging
Syslog logging: enabled (0 messages dropped, 2 messages rate-limited)
    Console logging: level warnings, 14 messages logged
    Monitor logging: level informational, 0 messages logged
    Buffer logging:  level informational, 48 messages logged
    Trap logging: level notifications, 39 message lines logged
        Logging to 198.51.100.20  (udp port 514, audit disabled, link up),
            39 message lines logged

Log Buffer (65536 bytes):
Dec  6 19:42:11.204 CET: %LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/1, changed state to up
Dec  6 19:44:05.812 CET: %SYS-5-CONFIG_I: Configured from console by beheerder on vty0 (198.51.100.5)
```

## Veelvoorkomende fouten

- **Geen NTP of tijdstempels**: Zonder gesynchroniseerde klok zijn logregels op de syslog-server niet te koppelen aan andere apparaten in het netwerk.
- **Buffer op debugging laten staan**: Niveau 7 vult de buffer razendsnel en overschrijft eerdere belangrijke foutmeldingen.
- **Vergeten dat RAM-buffer vluchtig is**: Na een herstart is de inhoud van `logging buffered` weg; een externe syslog-server blijft daarom essentieel.
- **Verkeerde broninterface**: Zonder `logging source-interface` kiest de router het IP-adres van de uitgaande interface, wat problemen geeft met firewalls en syslog-filters.

## Controle achteraf

```cisco safe
LAB-RTR01# show logging
LAB-RTR01# show clock detail
LAB-RTR01# show running-config | include logging|timestamps
```
---
id: cisco-ios-archive-config-rollback-replace
title: Configuratie-archivering, rollback en configure replace
category: cisco
subcategory: Beheer
description: Automatische configuratieback-ups bijhouden op Cisco IOS en veilig terugkeren naar een eerdere versie met rollback of configure replace.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, Archive, Rollback, Beheer]
tags: [archive, rollback, configure replace, config, backup, flash, revert, timer, herstel, configuratiebeheer, changemanagement]
wp: [B1-K2-W2, P2-K1-W2, P2-K2-W1]
related: [cisco-configuratie-opslaan-back-uppen, cisco-ios-kron-eem-basis-automatisering-concept, cisco-cli-modi-navigatie, cisco-ios-syslog-buffered-trap-logging-beheer]
status: practice
errorcodes: []
source: Cisco IOS System Management Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Cisco IOS Archive maak je automatisch opeenvolgende configuratie-snapshots op flash of een bestandsserver. In combinatie met `configure terminal revert timer` en `configure replace` draai je foutieve wijzigingen gecontroleerd terug zonder het apparaat te herstarten.

| Methode | Werking | Verwijdert nieuwe foutieve regels? | Gebruiksmoment |
| --- | --- | --- | --- |
| `copy startup-config running-config` | Voegt configuraties samen (merge) | Nee | Niet geschikt voor zuivere rollback |
| `configure replace` | Vervangt de volledige `running-config` | Ja | Exact terugkeren naar een archiefbestand |
| `configure terminal revert timer` | Automatische rollback bij uitblijven bevestiging | Ja | Risicovolle wijzigingen op afstand (ACL/routing) |

### Stap 1: Archive-functie activeren

Maak indien nodig eerst een map op flash (bijvoorbeeld `mkdir flash:archive`) en stel in dat bij elke `write memory` automatisch een nieuw snapshot wordt bewaard.

```cisco change
LAB-RTR01# configure terminal
LAB-RTR01(config)# archive
LAB-RTR01(config-archive)# path flash:archive/cfg-$h
LAB-RTR01(config-archive)# maximum 10
LAB-RTR01(config-archive)# write-memory
LAB-RTR01(config-archive)# time-period 1440
LAB-RTR01(config-archive)# log config
LAB-RTR01(config-archive-logcfg)# logging enable
LAB-RTR01(config-archive-logcfg)# hidekeys
LAB-RTR01(config-archive-logcfg)# end
LAB-RTR01# write memory
```

### Stap 2: Wijzigen met automatische revert-timer

Start een configuratiesessie met een timer van 5 minuten. Als je jezelf buitensluit, herstelt IOS automatisch de vorige werkende configuratie. Blijft het beheer bereikbaar, bevestig dan de wijziging.

```cisco change
LAB-RTR01# configure terminal revert timer 5
LAB-RTR01(config)# interface GigabitEthernet0/1
LAB-RTR01(config-if)# description Uplink naar distributieswitch
LAB-RTR01(config-if)# end
LAB-RTR01# configure confirm
```

### Stap 3: Handmatig terugzetten met configure replace

Wil je direct terug naar een eerder opgeslagen archiefbestand, gebruik dan `configure replace`. Controleer het bestandsnummer eerst via `show archive`.

```cisco danger
LAB-RTR01# configure replace flash:archive/cfg-LAB-RTR01-1 list force
```

> [!VERIFIEER] De ondersteuning voor `configure terminal revert timer`, de variabele `$h` in het archiefpad en het maximaal aantal archiefbestanden verschilt per Cisco IOS- en IOS XE-versie. Test de beschikbare opties altijd vooraf met `?`.

## Voorbeeld

Bekijk de opgeslagen snapshots en het verschil tussen de lopende en opgeslagen configuratie.

```text output
LAB-RTR01# show archive
The maximum archive configurations allowed is 10.
The next archive file will be named flash:archive/cfg-LAB-RTR01-3
 Archive #  Name
   1        flash:archive/cfg-LAB-RTR01-1
   2        flash:archive/cfg-LAB-RTR01-2 <- Most Recent

LAB-RTR01# show archive config differences nvram:startup-config system:running-config
!Contextual Config Diffs:
interface GigabitEthernet0/1
 +description Uplink naar distributieswitch
```

## Veelvoorkomende fouten

- **Doelmap bestaat niet**: Als `flash:archive` niet vooraf is aangemaakt met `mkdir`, mislukt het wegschrijven van archiefbestanden.
- **`copy` gebruiken in plaats van `configure replace`**: `copy startup-config running-config` voegt alleen regels toe en verwijdert geen foutieve nieuwe configuratieregels.
- **Vergeten te bevestigen**: Als je na een succesvolle wijziging geen `configure confirm` uitvoert, draait de timer de aanpassing onverwacht terug.
- **Volle flash-opslag**: Controleer de vrije ruimte met `dir flash:` en begrens het aantal versies met `maximum`.

## Controle achteraf

```cisco safe
LAB-RTR01# show archive
LAB-RTR01# show archive config differences nvram:startup-config system:running-config
LAB-RTR01# show archive log config all
LAB-RTR01# dir flash:archive
```
---
id: cisco-ios-kron-eem-basis-automatisering-concept
title: Basisautomatisering op Cisco IOS met Kron en EEM
category: cisco
subcategory: Beheer
description: Het verschil en de basistoepassing van tijdgestuurde Kron-taken en eventgestuurde Embedded Event Manager (EEM) applets op Cisco IOS.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, EEM, Kron, Automatisering]
tags: [kron, eem, embedded event manager, automatisering, applet, scheduler, event, policy, cli, beheer, scripting]
wp: [B1-K2-W2, P2-K1-W2]
related: [cisco-ios-archive-config-rollback-replace, cisco-configuratie-opslaan-back-uppen, cisco-ios-syslog-buffered-trap-logging-beheer, cisco-logging-klok-ntp]
status: practice
errorcodes: []
source: Cisco IOS System Management Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Cisco IOS kun je terugkerende beheertaken en automatische reacties op netwerkgebeurtenissen lokaal op het apparaat inrichten. Daarvoor bestaan twee ingebouwde mechanismen: **Kron** (tijdgestuurd) en **Embedded Event Manager (EEM)** (eventgestuurd).

| Kenmerk | Kron | EEM (applet) |
| --- | --- | --- |
| Trigger | Alleen tijdstip of interval | Syslog, interface-status, CLI-commando, timer, SNMP |
| Ondersteunde commando's | Alleen niet-interactieve EXEC-commando's | EXEC- en configuratiemodus, variabelen, logica |
| Foutafhandeling | Beperkt | Uitgebreid (voorwaarden, e-mail/syslog, patronen) |
| Typisch gebruik | Dagelijkse `write memory` | Automatische diagnose of melding bij link-down |

### Voorbeeld 1: Tijdgestuurde taak met Kron

Een Kron-configuratie bestaat uit twee delen: een `policy-list` met de uit te voeren EXEC-commando's en een `occurrence` die het tijdschema bepaalt.

```cisco change
LAB-SW01# configure terminal
LAB-SW01(config)# kron policy-list DAGELIJKS-OPSLAAN
LAB-SW01(config-kron-policy)# cli write memory
LAB-SW01(config-kron-policy)# exit
LAB-SW01(config)# kron occurrence NACHT-BACKUP at 03:00 recurring
LAB-SW01(config-kron-occurrence)# policy-list DAGELIJKS-OPSLAAN
LAB-SW01(config-kron-occurrence)# end
```

### Voorbeeld 2: Eventgestuurd applet met EEM

Een EEM-applet reageert direct op een gebeurtenis, zoals een syslog-melding wanneer een uplink wegvalt, en voert daarna genummerde acties uit.

```cisco change
LAB-SW01# configure terminal
LAB-SW01(config)# event manager applet UPLINK-DOWN-CHECK
LAB-SW01(config-applet)# event syslog pattern "LINEPROTO-5-UPDOWN.*GigabitEthernet0/1.*down"
LAB-SW01(config-applet)# action 1.0 cli command "enable"
LAB-SW01(config-applet)# action 2.0 cli command "show interfaces GigabitEthernet0/1"
LAB-SW01(config-applet)# action 3.0 syslog msg "EEM: Uplink Gi0/1 down gedetecteerd en status uitgelezen"
LAB-SW01(config-applet)# end
```

> [!VERIFIEER] De ondersteunde EEM-versie (bijvoorbeeld 3.0 of 4.0) en beschikbare event-detectors hangen af van het Cisco IOS/IOS XE-platform en de licentie. Kron ondersteunt geen configuratiemodus en geen commando's die om bevestiging vragen.

## Voorbeeld

Controleer na het inrichten of zowel de Kron-planning als het geregistreerde EEM-applet actief zijn.

```text output
LAB-SW01# show kron schedule
Kron Occurrence Schedule
NACHT-BACKUP inactive, will run again in 0 days 07:15:12 at 3 :00

LAB-SW01# show event manager policy registered
No.  Class     Type    Event Type          Trap  Time Registered           Name
1    applet    user    syslog              Off   Sun Dec 6 19:45:10 2026   UPLINK-DOWN-CHECK
 pattern {LINEPROTO-5-UPDOWN.*GigabitEthernet0/1.*down}
 maxrun 20.000
 action 1.0 cli command "enable"
 action 2.0 cli command "show interfaces GigabitEthernet0/1"
 action 3.0 syslog msg "EEM: Uplink Gi0/1 down gedetecteerd en status uitgelezen"
```

## Veelvoorkomende fouten

- **Interactieve commando's in Kron**: Commando's zoals `reload` of `copy` die om `[confirm]` vragen blijven hangen omdat Kron geen invoer kan bevestigen.
- **AAA-command-autorisatie blokkeert EEM**: Als TACACS+ command authorization actief is, moet je `event manager session cli username <account>` instellen zodat het applet CLI-commando's mag uitvoeren.
- **Oneindige syslog-lus in EEM**: Als een EEM-applet zelf een syslog-bericht schrijft dat weer voldoet aan zijn eigen `event syslog pattern`, triggert het applet zichzelf eindeloos.
- **Onjuiste systeemklok**: Zonder NTP draait een Kron-taak op een verkeerd tijdstip.

## Controle achteraf

```cisco safe
LAB-SW01# show kron schedule
LAB-SW01# show event manager policy registered
LAB-SW01# show event manager history events
LAB-SW01# show clock
```
---
id: cisco-ios-console-vty-exec-timeout-logging-sync
title: Console- en VTY-lijnen configureren met exec-timeout en logging synchronous
category: cisco
subcategory: Beheer
description: Beheersessies op console- en VTY-lijnen veilig en werkbaar inrichten met time-outs, logging synchronous en toegangsbeperking.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: beginner
tech: [Cisco IOS, CLI, Console, VTY]
tags: [console, vty, line, exec-timeout, logging synchronous, transport input, ssh, timeout, hardening, cli, beheer]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [cisco-cli-modi-navigatie, cisco-switch-hardening, cisco-ssh-aaa-tacacs-radius-beheer, cisco-ios-syslog-buffered-trap-logging-beheer]
status: practice
errorcodes: []
source: Cisco IOS System Management Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een correcte configuratie van de console-lijn (`line con 0`) en virtuele terminal-lijnen (`line vty`) sluit je inactieve beheersessies automatisch af, voorkom je dat syslog-berichten door je commando's heen lopen en laat je op afstand uitsluitend versleutelde SSH-verbindingen toe.

| Commando | Functie | Aanbevolen waarde (productie) |
| --- | --- | --- |
| `exec-timeout` | Sluit inactieve sessie automatisch af (minuten seconden) | `10 0` (of `5 0`) |
| `logging synchronous` | Herhaalt de prompt netjes na een syslog-melding | Altijd inschakelen |
| `transport input` | Bepaalt toegestane beheerprotocollen op VTY | `ssh` (geen `telnet`) |
| `login local` | Verplicht authenticatie met lokale gebruikersdatabase | Gebruiken met sterke accounts of AAA |
| `access-class` | Beperkt VTY-toegang tot specifieke beheer-IP's | Standaard ACL op `in` |

### Console- en VTY-lijnen configureren

Pas de instellingen toe op zowel de fysieke console als alle beschikbare VTY-lijnen. Zorg dat SSH en een lokaal beheeraccount werken voordat je `transport input ssh` activeert.

```cisco change
LAB-SW01# configure terminal
LAB-SW01(config)# ip access-list standard MGMT-SSH-ACL
LAB-SW01(config-std-nacl)# permit 198.51.100.0 0.0.0.255
LAB-SW01(config-std-nacl)# deny any log
LAB-SW01(config-std-nacl)# exit
LAB-SW01(config)# line con 0
LAB-SW01(config-line)# exec-timeout 10 0
LAB-SW01(config-line)# logging synchronous
LAB-SW01(config-line)# login local
LAB-SW01(config-line)# exit
LAB-SW01(config)# line vty 0 15
LAB-SW01(config-line)# exec-timeout 10 0
LAB-SW01(config-line)# logging synchronous
LAB-SW01(config-line)# transport input ssh
LAB-SW01(config-line)# login local
LAB-SW01(config-line)# access-class MGMT-SSH-ACL in
LAB-SW01(config-line)# end
```

> [!VERIFIEER] Het aantal VTY-lijnen verschilt per apparaat en IOS-versie: routers hebben standaard vaak `line vty 0 4`, terwijl Catalyst-switches meestal `line vty 0 15` aanbieden. Controleer alle aanwezige lijnen met `show line`.

## Voorbeeld

Met `show line` en `show users` controleer je welke lijnen beschikbaar zijn en welke beheersessies momenteel actief zijn.

```text output
LAB-SW01# show users
    Line       User       Host(s)              Idle       Location
   0 con 0     beheerder  idle                 00:04:12
* 18 vty 0     beheerder  idle                 00:00:00 198.51.100.5

LAB-SW01# show line
   Tty Line Typ     Tx/Rx    A Modem  Roty AccO AccI  Uses  Noise Overruns  Int
     0    0 CTY              -    -      -    -    -     1      0    0/0      -
*   18   18 VTY              -    -      -    -   10     4      0    0/0      -
    19   19 VTY              -    -      -    -   10     0      0    0/0      -
```

## Veelvoorkomende fouten

- **Alleen VTY 0 t/m 4 beveiligen**: Op switches met 16 VTY-lijnen blijven lijnen `5 15` zonder extra configuratie open of zonder ACL en time-out.
- **`exec-timeout 0 0` in productie laten staan**: Met `0 0` vervalt de automatische uitlogtijd volledig; gebruik dit hooguit kortstondig in een afgesloten oefenlab.
- **Buitensluiting door `transport input ssh`**: Als er nog geen RSA-sleutelpaar of domeinnaam is gegenereerd, weigert de switch daarna zowel Telnet als SSH.
- **`logging synchronous` vergeten**: Zonder deze optie verschijnen statusmeldingen midden in je getypte regel, wat tot typefouten leidt.

## Controle achteraf

```cisco safe
LAB-SW01# show running-config | section line
LAB-SW01# show line
LAB-SW01# show users
LAB-SW01# show access-lists MGMT-SSH-ACL
```
