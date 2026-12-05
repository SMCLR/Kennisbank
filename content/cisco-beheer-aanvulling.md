---
id: cisco-terminal-tips-pipes-do
title: Cisco IOS terminal-tips: pipes, do, sneltoetsen en logging synchronous
category: cisco
subcategory: Beheer
description: Efficiënt werken in de Cisco IOS-CLI met pipe-filters (include, exclude, begin, section), het do-commando, sneltoetsen, terminal length en logging synchronous.
kind: reference
platform: Cisco IOS en IOS XE (routers en switches)
difficulty: beginner
tech: [Cisco IOS, Cisco IOS XE, CLI]
tags: [cisco, ios, cli, terminal, pipe, include, exclude, begin, section, count, do, logging synchronous, no ip domain-lookup, terminal length 0, terminal width, sneltoetsen, shortcuts, ctrl-a, ctrl-e, ctrl-z, ctrl-shift-6, command line, beheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-cli-modi-navigatie, cisco-show-commandos-spiekbrief, cisco-show-commando-overzicht-switch, cisco-terminalprogrammas-console, cisco-logging-klok-ntp]
status: practice
errorcodes: []
source: Cisco IOS Configuration Fundamentals Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een grote switch- of routerconfiguratie verlies je snel overzicht als je door honderden regels moet bladeren. Met pipe-filters (`|`), het `do`-commando, CLI-sneltoetsen en een paar terminal-instellingen werk je sneller en voorkom je dat consolemeldingen je getypte commando onderbreken.

## Uitvoer filteren met pipes (`|`)

Achter vrijwel elk `show`-commando kun je een pipe (`|`) plaatsen om de uitvoer direct te filteren. De filters zijn **hoofdlettergevoelig**.

| Filter | Werking | Voorbeeld |
|---|---|---|
| `include <tekst>` | Toont alleen regels die de tekst bevatten | `show running-config \| include ^interface` |
| `exclude <tekst>` | Verbergt regels die de tekst bevatten | `show ip interface brief \| exclude unassigned` |
| `begin <tekst>` | Begint de uitvoer vanaf de eerste passende regel | `show running-config \| begin line vty` |
| `section <tekst>` | Toont hele configuratieblokken rond de treffer | `show running-config \| section router ospf` |
| `count <tekst>` | Telt het aantal regels dat overeenkomt | `show interfaces status \| count connected` |

```cisco safe
show running-config | include hostname|username
show running-config | section interface GigabitEthernet0/1
show ip interface brief | exclude unassigned
show running-config | begin line con
show interfaces status | include connected
```

Binnen de zoektekst ondersteunt IOS eenvoudige reguliere expressies, zoals `^` (begin van een regel) en `|` (OF). Zo vindt `include ^interface` alleen kopregels van interfaces en niet willekeurige beschrijvingen met het woord `interface`.

> [!VERIFIEER] Niet alle oudere IOS-versies ondersteunen `| section` en `| count` op elk `show`-commando. Gebruik `show running-config | ?` op het apparaat om te zien welke pipe-opties beschikbaar zijn.

## EXEC-commando's uitvoeren met `do`

Normaal werken `show`, `ping`, `clear` en `write memory` alleen in privileged EXEC (`Switch#`). Als je midden in een configuratiemodus zit (`Switch(config-if)#`), hoef je niet telkens terug te springen met `end`. Zet simpelweg `do` voor het commando.

```cisco safe
do show ip interface brief
do show vlan brief
do ping 192.0.2.1
```

```cisco change
do write memory
```

Let op twee beperkingen van `do`:

- Contextgevoelige hulp (`?`) en Tab-aanvulling werken in veel IOS-versies niet achter `do`. Typ het commando dus volledig of gebruik unieke afkortingen (`do sh ip int br`).
- `do` werkt in alle configuratiemodi (`config`, `config-if`, `config-line`, `config-router`).

## Sneltoetsen en bewerkingstoetsen

Met deze toetscombinaties corrigeer je lange commando's zonder alles opnieuw te typen:

| Sneltoets | Werking |
|---|---|
| `Ctrl+A` | Springt naar het begin van de regel |
| `Ctrl+E` | Springt naar het einde van de regel |
| `Ctrl+U` | Wist de volledige regel vanaf de cursor naar links |
| `Ctrl+W` | Wist het woord direct links van de cursor |
| `Pijl-omhoog` of `Ctrl+P` | Haalt het vorige commando terug uit de geschiedenis |
| `Pijl-omlaag` of `Ctrl+N` | Gaat vooruit in de commandogeschiedenis |
| `Ctrl+Z` | Springt vanuit elke configuratiemodus terug naar privileged EXEC (`#`) |
| `Ctrl+C` | Breekt het huidige commando af of keert terug uit configuratiemodus |
| `Ctrl+Shift+6` | Onderbreekt een vastgelopen `ping`, `traceroute` of DNS-lookup |

## Terminal-instellingen voor een rustige sessie

Twee instellingen voor de **huidige sessie** (niet opgeslagen in `running-config`):

```cisco safe
terminal length 0
terminal width 132
```

- `terminal length 0` schakelt paginering (`--More--`) uit. Handig als je de volledige uitvoer van `show running-config` of `show tech-support` wilt kopiëren of loggen in PuTTY. Zet het terug naar de standaard met `terminal length 24`.
- `terminal width 132` voorkomt dat brede tabellen (zoals `show interfaces status`) worden afgebroken over twee regels.

Drie blijvende instellingen in de configuratie die veel ergernis voorkomen:

```cisco change
configure terminal
no ip domain-lookup
line console 0
 logging synchronous
 exec-timeout 15 0
line vty 0 15
 logging synchronous
 exec-timeout 15 0
end
```

- `no ip domain-lookup` voorkomt dat een typfout in EXEC-modus een DNS-lookup naar `255.255.255.255` start die tientallen seconden hangt.
- `logging synchronous` zorgt dat syslog-meldingen op een nieuwe regel verschijnen en je half getypte commando netjes opnieuw wordt getoond.
- `exec-timeout 15 0` sluit een inactieve sessie na 15 minuten. Gebruik in productie nooit `exec-timeout 0 0` (nooit uitloggen).

## Voorbeelduitvoer

Voorbeeld van gefilterde uitvoer op een fictieve switch `SW-LAB-01`:

```output
SW-LAB-01#show ip interface brief | exclude unassigned
Interface              IP-Address      OK? Method Status                Protocol
Vlan99                 192.0.2.10      YES manual up                    up

SW-LAB-01#show running-config | section line vty
line vty 0 4
 exec-timeout 15 0
 logging synchronous
 login local
 transport input ssh
line vty 5 15
 exec-timeout 15 0
 logging synchronous
 login local
 transport input ssh
```

## Veelvoorkomende fouten

- **Geen resultaten bij een pipe-filter door hoofdletters**: `| include vlan` vindt `Vlan99` niet. Gebruik `| include Vlan` of een deel dat zeker klopt (`| include lan99`).
- **Session hangt na een typfout**: als `ip domain-lookup` nog aanstaat, probeert IOS het fout getypte woord op te lossen via DNS. Breek af met `Ctrl+Shift+6` (soms gevolgd door `x`).
- **`length 0` per ongeluk op de line gezet**: `terminal length 0` geldt alleen voor je huidige sessie; het commando `length 0` onder `line console 0` of `line vty` is permanent voor iedereen. Gebruik bij voorkeur de tijdelijke `terminal`-variant.
- **Vergeten op te slaan na `logging synchronous`**: configuratiewijzigingen op `line console` en `line vty` verdwijnen bij herstart zonder `copy running-config startup-config`.

## Controle achteraf

```cisco safe
show terminal | include Length|Width
show running-config | include domain-lookup
show running-config | section line con|line vty
```

---
id: cisco-show-interfaces-foutteller
title: Cisco show interfaces en fouttellers (CRC, input/output errors, collisions)
category: cisco
subcategory: Troubleshooting
description: Interface-status en fouttellers lezen en interpreteren met show interfaces en show interfaces counters errors: CRC, runts, giants, input/output errors, collisions en drops.
kind: troubleshooting
platform: Cisco IOS en IOS XE (routers en switches)
difficulty: gemiddeld
tech: [Cisco IOS, Cisco IOS XE, Ethernet, Layer 1, Layer 2]
tags: [cisco, show interfaces, counters, errors, fouttellers, crc, input errors, output errors, runts, giants, frame, overrun, collisions, late collisions, duplex mismatch, speed, err-disabled, clear counters, laag 1, bekabeling, troubleshooting]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-show-commando-overzicht-switch, cisco-show-commandos-spiekbrief, cisco-l2-troubleshooting-diagnosepad, cisco-logging-klok-ntp, cisco-terminal-tips-pipes-do]
status: practice
errorcodes: []
source: Cisco Troubleshooting Switch Port and Interface Problems | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een netwerkpoort kan `up/up` zijn en toch klachten veroorzaken zoals traagheid, wegvallende VoIP-gesprekken of packet loss. De fouttellers in `show interfaces` en `show interfaces counters errors` laten zien of er op laag 1 of laag 2 frames beschadigd raken, botsen of worden gedropt.

## Statusregel: fysiek versus lijnprotocol

De eerste regel van `show interfaces` toont twee statussen: **fysieke laag (laag 1)** en **lijnprotocol (laag 2)**.

| Status | Lijnprotocol | Betekenis |
|---|---|---|
| `up` | `up` | Poort werkt normaal op laag 1 en laag 2 |
| `down` | `down` | Geen linksignaal: kabel los/defect, apparaat uit of verkeerde SFP |
| `administratively down` | `down` | Poort staat handmatig uit (`shutdown`) |
| `up` | `down` | Fysiek signaal aanwezig, maar laag 2 faalt (bijv. keepalive of encapsulatie) |
| `down` (`err-disabled`) | `down` | Poort automatisch geblokkeerd door beveiliging (bijv. port-security of BPDU Guard) |

## Belangrijkste commando's

```cisco safe
show interfaces GigabitEthernet0/1
show interfaces counters errors
show interfaces status
show interfaces status err-disabled
```

Om te meten of fouttellers **nu nog oplopen** in plaats van historisch zijn, kun je de tellers op nul zetten nadat je de oude waarden hebt genoteerd:

```cisco change
clear counters GigabitEthernet0/1
```

> [!TIP] Noteer of kopieer altijd eerst de huidige tellers en controleer `Last clearing of "show interface" counters` voordat je `clear counters` uitvoert. Anders verlies je de historische context.

## Fouttellers en waarschijnlijke oorzaken

| Teller | Betekenis | Meest waarschijnlijke oorzaak |
|---|---|---|
| `input errors` | Totaal aantal foutieve ontvangen frames | Verzamelpost van onder meer CRC, runts, giants en frame errors |
| `CRC` | Frame-checksum klopt niet | Slechte UTP/glasvezelkabel, kapotte connector, elektromagnetische storing, duplex mismatch |
| `runts` | Frames kleiner dan 64 bytes met foute CRC | Collisions (half-duplex), duplex mismatch of defecte NIC |
| `giants` | Frames groter dan maximale MTU (1518 bytes) | Verkeerde MTU/jumbo-frame-instelling aan de overkant |
| `frame` | Frame eindigt niet op een heel aantal bytes | Bekabeling, storing of half/full-duplex mismatch |
| `overrun` | Ontvangstbuffer van de interface raakte vol | Tijdelijke overbelasting van CPU of interface-hardware |
| `output errors` | Fouten bij het verzenden van frames | Duplex mismatch, hardwareprobleem of excessieve collisions |
| `collisions` | Botsingen tijdens verzenden | Half-duplex link (op moderne full-duplex Ethernet hoort dit 0 te zijn) |
| `late collisions` | Botsing nadat de eerste 512 bits al zijn verstuurd | Bijna altijd **duplex mismatch** (ene kant half, andere kant full) of te lange kabel (>100 m UTP) |
| `total output drops` | Verzonden frames gedropt door volle wachtrij | Congestie (bijv. 1 Gbps uplink die veel verkeer naar een 100 Mbps poort duwt) |

## Diagnosepad bij oplopende fouttellers

Volg deze stappen om systematisch de oorzaak te vinden:

1. **Overzicht ophalen**: draai `show interfaces counters errors`. Kijk welke poorten waarden boven 0 hebben.
   - *Beslismoment*: zijn alle tellers 0? Dan ligt het probleem waarschijnlijk niet bij laag 1/2-fouten op deze switch. Controleer VLAN, routing of hogere lagen.
2. **Nulmeting en tijdstip controleren**: draai `show interfaces <poort>` en bekijk `Last clearing of "show interface" counters`.
   - *Beslismoment*: zijn de tellers al maanden niet gereset? Noteer de waarden, voer `clear counters <poort>` uit en wacht 2 tot 5 minuten onder belasting. Lopen de tellers opnieuw op? Ga door naar stap 3. Blijven ze op 0? Dan ging het om een oud incident.
3. **Speed en duplex controleren**: bekijk de regel met `Full-duplex` of `Half-duplex` in `show interfaces <poort>` en `show interfaces status`.
   - *Beslismoment*: staat de poort op `Half-duplex` of `a-half` terwijl het een switch- of serverpoort is? Controleer beide kanten van de link. Een veelvoorkomende fout is dat één kant vast op `100 full` staat en de andere op `auto`, waardoor de auto-kant terugvalt op `half-duplex`. Zet bij voorkeur beide kanten op `auto`.
4. **Fysieke laag (laag 1) testen**: bij stijgende `CRC`- en `frame`-fouten op een `Full-duplex` link.
   - Vervang eerst de patchkabel aan beide kanten.
   - Controleer bij glasvezel de SFP-module, patchcord en vervuiling op de connector.
   - Test indien mogelijk een andere switchpoort om een defecte poort uit te sluiten.
5. **Congestie en drops beoordelen**: zie je vooral `output drops` zonder `CRC`-fouten?
   - Dan is de kabel gezond, maar raakt de poortbuffer vol tijdens verkeerspieken (`5 minute output rate`). Onderzoek bandbreedte, QoS of een mogelijke loop/broadcaststorm.

## Voorbeelduitvoer

Fictieve uitvoer van een switchpoort met een duplex mismatch:

```output
SW-ACC-02#show interfaces GigabitEthernet0/12
GigabitEthernet0/12 is up, line protocol is up (connected)
  Hardware is Gigabit Ethernet, address is 0050.56ab.120c (bia 0050.56ab.120c)
  Description: Printer-Verdieping-2
  MTU 1500 bytes, BW 100000 Kbit/sec, DLY 100 usec,
     reliability 255/255, txload 1/255, rxload 1/255
  Encapsulation ARPA, loopback not set
  Keepalive set (10 sec)
  Half-duplex, 100Mb/s, media type is 10/100/1000BaseTX
  Last clearing of "show interface" counters 00:05:12
  Input queue: 0/75/0/0 (size/max/drops/flushes); Total output drops: 0
     14820 packets input, 11204500 bytes, 0 no buffer
     184 input errors, 142 CRC, 42 frame, 0 overrun, 0 ignored
     12110 packets output, 3450200 bytes, 0 underruns
     38 output errors, 95 collisions, 27 interface resets
     0 unknown protocol drops
     0 babbles, 38 late collision, 112 deferred
```

```output
SW-ACC-02#show interfaces counters errors

Port        Align-Err    FCS-Err   Xmit-Err    Rcv-Err UnderSize OutDiscards
Gi0/12             42        142         38        184         9           0

Port      Single-Col Multi-Col  Late-Col Excess-Col Carri-Sen     Runts    Giants
Gi0/12            61        34        38          0         0         9         0
```

In dit voorbeeld wijzen `Half-duplex`, `Late-Col` (38) en oplopende `CRC`/`FCS-Err` binnen vijf minuten sterk op een duplex mismatch tussen de switchpoort en de printer.

## Veelvoorkomende fouten

- **Oude fouttellers als actieve storing behandelen**: een switch die 400 dagen draait kan fouten bevatten van een eenmalig losgetrokken kabel. Controleer altijd of tellers actief toenemen.
- **Alleen naar `show ip interface brief` kijken**: een poort met `up/up` kan duizenden CRC-fouten per minuut hebben.
- **Speed/duplex aan één kant hard instellen**: dit veroorzaakt bijna altijd een duplex mismatch aan de overkant. Zet beide kanten op `speed auto` en `duplex auto`, of configureer beide kanten identiek.

## Controle achteraf

Na het vervangen van de kabel of het herstellen van duplex:

```cisco change
clear counters GigabitEthernet0/12
```

Wacht enkele minuten onder normaal netwerkverkeer en controleer:

```cisco safe
show interfaces GigabitEthernet0/12 | include line protocol|duplex|CRC|errors|collisions
show interfaces counters errors
```

De poort moet op `Full-duplex` staan en de fouttellers moeten op `0` blijven.

---
id: cisco-logging-klok-ntp
title: Cisco logging, tijd (clock) en NTP configureren
category: cisco
subcategory: Beheer
description: Betrouwbare tijdstempels en logbeheer op Cisco IOS: klok en tijdzone instellen, NTP-client configureren, syslog-niveaus (0-7), logging buffered en externe syslog-server.
kind: procedure
platform: Cisco IOS en IOS XE (routers en switches)
difficulty: gemiddeld
tech: [Cisco IOS, NTP, Syslog]
tags: [cisco, logging, syslog, ntp, clock, timezone, summer-time, timestamps, service timestamps, logging buffered, logging host, logging trap, severity, show logging, show ntp status, show ntp associations, show clock, tijd, tijdsynchronisatie]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-terminal-tips-pipes-do, cisco-show-interfaces-foutteller, cisco-switch-hardening, cisco-configuratie-opslaan-back-uppen, logbeheer-siem-concept]
status: practice
errorcodes: []
source: Cisco IOS Network Management Configuration Guide (NTP & System Message Logging) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder juiste tijd op je switches en routers zijn logregels tijdens een storing of beveiligingsincident nauwelijks te koppelen aan serverlogs of firewalllogs. Met NTP houd je de klok automatisch gelijk en met syslog-instellingen bewaar je meldingen zowel lokaal in het geheugen als centraal op een syslog-server.

## Stap 1: Tijdzone, zomertijd en tijdstempels instellen

Stel eerst de Nederlandse tijdzone (CET/CEST) in en zorg dat logregels echte datum- en tijdstempels krijgen in plaats van alleen uptime.

```cisco change
configure terminal
clock timezone CET 1 0
clock summer-time CEST recurring last Sun Mar 2:00 last Sun Oct 3:00
service timestamps log datetime msec localtime show-timezone
service timestamps debug datetime msec localtime show-timezone
end
```

Heb je tijdelijk nog geen NTP-server bereikbaar (bijvoorbeeld in een los lab), dan kun je de klok handmatig zetten in privileged EXEC:

```cisco change
clock set 10:30:00 1 Dec 2026
```

> [!INFO] `clock set` is een EXEC-commando en wordt niet opgeslagen in `running-config`. Na een herstart zonder batterijgevoede RTC of NTP staat de klok weer verkeerd.

## Stap 2: NTP-client configureren

Verwijs het apparaat naar een of meer betrouwbare interne NTP-servers (zoals een domeincontroller of centrale NTP-server). Gebruik bij voorkeur een vaste broninterface (zoals een management-SVI of Loopback).

```cisco change
configure terminal
ntp source Vlan99
ntp server 192.0.2.10 prefer
ntp server 192.0.2.11
end
```

- NTP gebruikt **UDP-poort 123**.
- Synchronisatie kan enkele minuten duren, zeker als het tijdsverschil groot is.
- `prefer` geeft aan welke NTP-server de voorkeur heeft zolang beide bereikbaar zijn.

## Stap 3: Syslog-ernstniveaus (severity 0 t/m 7)

Cisco gebruikt de standaard syslog-niveaus. Als je bijvoorbeeld niveau `informational` (6) kiest, worden alle niveaus van `0` tot en met `6` gelogd.

| Niveau | Naam | Betekenis / gebruik |
|---|---|---|
| `0` | `emergencies` | Systeem is onbruikbaar |
| `1` | `alerts` | Directe actie vereist |
| `2` | `critical` | Kritieke fouten |
| `3` | `errors` | Foutmeldingen |
| `4` | `warnings` | Waarschuwingen |
| `5` | `notifications` | Normale maar belangrijke gebeurtenissen (bijv. link up/down) |
| `6` | `informational` | Algemene informatieve meldingen |
| `7` | `debugging` | Uitgebreide debug-uitvoer (alleen tijdelijk bij troubleshooten) |

## Stap 4: Lokale buffer en externe syslog-server instellen

Standaard logt IOS alleen naar de console en raak je meldingen kwijt als er geen sessie openstaat. Met `logging buffered` bewaar je meldingen in het RAM-geheugen; met `logging host` stuur je ze naar een centrale syslog-server (standaard **UDP-poort 514**).

```cisco change
configure terminal
logging buffered 16384 informational
logging console warnings
logging monitor debugging
logging trap informational
logging source-interface Vlan99
logging host 192.0.2.20
end
```

Werk je via SSH (VTY) en wil je logmeldingen tijdelijk live op je scherm zien? Schakel dat per sessie in (en daarna weer uit):

```cisco safe
terminal monitor
terminal no monitor
```

> [!WAARSCHUWING] Zet `logging console debugging` nooit blijvend aan op een druk productieapparaat. De trage seriële consolepoort kan de CPU zwaar belasten bij veel logregels.

## Voorbeelduitvoer

Fictieve uitvoer na het configureren van NTP en logging:

```output
SW-CORE-01#show clock detail
10:34:18.412 CET Tue Dec 1 2026
Time source is NTP
Summer time starts 02:00:00 CET Sun Mar 29 2026
Summer time ends 03:00:00 CEST Sun Oct 25 2026

SW-CORE-01#show ntp status
Clock is synchronized, stratum 3, reference is 192.0.2.10
nominal freq is 250.0000 Hz, actual freq is 250.0000 Hz, precision is 2**10
reference time is EEB12C1A.4B200000 (10:28:10.293 CET Tue Dec 1 2026)
clock offset is 0.4210 msec, root delay is 3.12 msec

SW-CORE-01#show ntp associations

  address         ref clock       st   when   poll reach  delay  offset   disp
*~192.0.2.10      198.51.100.5     2     41     64   377  1.210   0.421  0.350
+~192.0.2.11      198.51.100.6     2     18     64   377  1.540   0.612  0.410
 * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured
```

Let bij `show ntp associations` op het sterretje (`*`) voor de gekozen NTP-server (`sys.peer`) en `reach 377` (octaal voor 8 geslaagde polls op rij).

## Veelvoorkomende fouten

- **Klok blijft `unsynchronized`**: controleer of UDP-poort 123 openstaat, of de switch de NTP-server kan pingen vanaf de ingestelde `ntp source` en geef NTP enkele minuten de tijd.
- **Logs staan in UTC in plaats van lokale tijd**: je hebt wel `clock timezone` ingesteld, maar `localtime` weggelaten bij `service timestamps log datetime msec localtime show-timezone`.
- **Geen live logs zichtbaar via SSH**: standaard gaan live logs alleen naar de console, niet naar VTY-sessies. Gebruik `terminal monitor`.
- **Logbuffer leeg na herstart**: `logging buffered` staat in RAM. Voor blijvende opslag heb je een externe syslog-server (`logging host`) nodig.

## Controle achteraf

```cisco safe
show clock detail
show ntp status
show ntp associations
show logging | include Log Buffer|Trap logging|logging host
```

Sla de configuratie daarna op met `copy running-config startup-config`.

---
id: cisco-factory-reset-write-erase
title: Cisco switch of router terugzetten naar fabrieksinstellingen (write erase)
category: cisco
subcategory: Beheer
description: Stappenplan om een Cisco IOS-router of Catalyst-switch volledig schoon op te leveren met write erase, delete vlan.dat en reload, inclusief aandachtspunten voor opslag en herstart.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches en ISR-routers)
difficulty: beginner
tech: [Cisco IOS, NVRAM, Flash]
tags: [cisco, factory reset, fabrieksinstellingen, write erase, erase startup-config, delete vlan.dat, reload, nvram, flash, terugzetten, reset, schoonmaken, hergebruik, lab, switch resetten, router resetten]
wp: [B1-K2-W1, B1-K1-W3]
related: [cisco-configuratie-opslaan-back-uppen, cisco-wachtwoordherstel-rommon-concept, cisco-config-register-uitleg, cisco-ios-switch-basis, cisco-terminalprogrammas-console]
status: practice
errorcodes: []
source: Cisco Catalyst Switch Reset to Factory Defaults | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je een Cisco-switch of -router hergebruikt in een nieuw project, inlevert voor een lab of veilig afvoert, wis je de bestaande configuratie. Op switches is alleen `write erase` niet genoeg: ook `vlan.dat` in het flash-geheugen moet worden verwijderd.

## Voorbereiding

Voer vooraf deze drie controles uit:

1. **Maak eerst een back-up** van de huidige configuratie als het apparaat nog uit een bestaande omgeving komt.
2. **Werk via de consolekabel**: na een `reload` zonder configuratie heeft het apparaat geen IP-adres en geen SSH meer.
3. **Controleer de opslag en het config-register** zodat je weet waar `vlan.dat` staat en of het apparaat normaal opstart (`0x2102`).

```cisco safe
dir flash:
show version | include register
```

## Stappenplan: router of switch wissen

### Stap 1: Startup-config wissen uit NVRAM

In privileged EXEC (`#`) wis je de opgeslagen opstartconfiguratie. Beide commando's doen hetzelfde:

```cisco danger
write erase
```

Alternatief:

```cisco danger
erase startup-config
```

Bevestig de vraag met `Enter`. De actieve `running-config` blijft in het RAM staan tot je herstart.

### Stap 2: VLAN-database verwijderen (alleen op switches)

Switches bewaren VLAN-namen en -nummers (bij standaard VTP server/client-modus) in het bestand `flash:vlan.dat`. Dat bestand wordt **niet** gewist door `write erase`.

```cisco danger
delete flash:vlan.dat
```

Bevestig zowel de bestandsnaam als de verwijdering met `Enter`. Bestaat `vlan.dat` niet (bijvoorbeeld op een router of als VTP op transparent stond), dan krijg je een melding dat het bestand niet bestaat en kun je door naar stap 3.

> [!GEVAAR] Gebruik nooit `delete flash:*` of `format flash:`. Daarmee verwijder je ook het Cisco IOS-image, waardoor het apparaat niet meer normaal kan opstarten.

### Stap 3: Optioneel lokale sleutels of restbestanden opruimen

Staan er op het apparaat nog lokale RSA-sleutels (voor SSH) of oude back-upbestanden in `flash:` die weg moeten voor hergebruik?

```cisco danger
configure terminal
crypto key zeroize rsa
end
```

Controleer met `dir flash:` of er eigen `.cfg`- of `.txt`-bestanden op de flash staan en verwijder alleen die specifieke bestanden.

### Stap 4: Herstarten zonder op te slaan

Start het apparaat opnieuw op:

```cisco danger
reload
```

Als IOS vraagt: `System configuration has been modified. Save? [yes/no]:`, antwoord dan **altijd `no`**. Antwoord je `yes`, dan schrijf je de oude `running-config` direct weer terug naar NVRAM en is het wissen voor niets geweest. Bevestig daarna `Proceed with reload? [confirm]` met `Enter`.

## Voorbeelduitvoer

Fictieve uitvoer van een volledige reset op een Catalyst-switch:

```output
SW-LAB-01#write erase
Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]
[OK]
Erase of nvram: complete

SW-LAB-01#delete flash:vlan.dat
Delete filename [vlan.dat]?
Delete flash:/vlan.dat? [confirm]

SW-LAB-01#reload
System configuration has been modified. Save? [yes/no]: no
Proceed with reload? [confirm]
```

Na het opstarten verschijnt de melding:

```output
Would you like to enter the initial configuration dialog? [yes/no]: no
Switch>
```

## Verschil per platform

| Onderdeel | Cisco IOS Router | Cisco IOS Switch | Nieuwere IOS XE (bijv. Catalyst 9000) |
|---|---|---|---|
| Opstartconfiguratie | `write erase` | `write erase` | `write erase` of `factory-reset` |
| VLAN-database | Niet van toepassing | `delete flash:vlan.dat` | `delete flash:vlan.dat` (indien aanwezig) |
| Config-register | Controleer `0x2102` | Meestal niet instelbaar | Afhankelijk van platform |

> [!VERIFIEER] Moderne IOS XE-switches (zoals Catalyst 9000) beschikken vaak over het commando `factory-reset all` of `factory-reset config` voor grondige opschoning (inclusief logs en sleutels). Raadpleeg de platformhandleiding voordat je `factory-reset all` gebruikt, omdat dit afhankelijk van de optie ook systeemgegevens kan wissen.

## Veelvoorkomende fouten

- **`yes` typen bij `Save? [yes/no]:`**: de oude configuratie staat na de herstart gewoon weer terug.
- **`vlan.dat` vergeten op een switch**: de hostnaam en IP-adressen zijn weg, maar alle oude VLAN's (zoals VLAN 10, 20, 30) blijken nog steeds aanwezig in `show vlan brief`.
- **Resetten via SSH in plaats van console**: zodra de herstart begint verlies je permanent de netwerkverbinding met het apparaat.
- **Vergeten dat `reload` ook nodig is**: zolang je niet herstart blijft de oude configuratie actief in het werkgeheugen.

## Controle achteraf

Na het herstarten (beantwoord de initial configuration dialog met `no` en ga naar `enable`):

```cisco safe
show startup-config
show vlan brief
show ip interface brief
```

- `show startup-config` moet melden `startup-config is not present`.
- `show vlan brief` (op een switch) toont alleen VLAN 1 en de standaard systeem-VLAN's (1002-1005).
- `show ip interface brief` toont geen geconfigureerde IP-adressen meer (`unassigned`).

---
id: cisco-netwerkdocumentatie-sjabloon
title: Cisco netwerkdocumentatie: sjabloon voor apparaten, poorten en configuratie
category: cisco
subcategory: Ontwerp en documentatie
description: Praktisch documentatiesjabloon voor Cisco-netwerken: apparaatinventaris, VLAN- en subnetoverzicht, poortbezetting (patchlijst), routing/beheeroverzicht en controlecommando's.
kind: template
platform: Cisco IOS en IOS XE (netwerkomgevingen)
difficulty: beginner
tech: [Cisco IOS, Documentatie, Netwerkontwerp]
tags: [cisco, documentatie, sjabloon, template, inventaris, poortbezetting, patchlijst, vlan-tabel, ip-plan, beheerdocumentatie, overdracht, topologie, configuratiebeheer, netwerkdocumentatie]
wp: [B1-K1-W2, B1-K2-W1, B1-K3-W1]
related: [ip-adresplan-sjabloon, netwerkdocumentatie-kabelplan, netwerkdiagram-tekenen-conventies, beheerhandleiding-overdracht-checklist, cisco-configuratie-opslaan-back-uppen, cisco-cdp-lldp]
status: general
errorcodes: []
source: Cisco Enterprise Campus Design & Operations Documentation | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Goede netwerkdocumentatie zorgt ervoor dat een collega (of jijzelf een half jaar later) tijdens een storing direct weet welk apparaat waar hangt, welke poort op welk VLAN zit en hoe de routing en beheertoegang zijn ingericht. Gebruik dit sjabloon voor projecten, overdrachtsdossiers en bestaande Cisco-netwerken.

## 1. Apparaatinventaris

Leg voor elke switch en router de basisgegevens vast:

| Hostname | Rol | Model | Serienummer | IOS/IOS XE-versie | Locatie / Rack | Management-IP |
|---|---|---|---|---|---|---|
| `RTR-WAN-01` | Edge router | ISR 4321 | `FDO00000001` | `17.x` (voorbeeld) | Patchkast A, U12 | `192.0.2.1/24` |
| `SW-CORE-01` | Core/L3-switch | Catalyst 9200 | `FDO00000002` | `17.x` (voorbeeld) | Patchkast A, U14 | `192.0.2.2/24` |
| `SW-ACC-01` | Access-switch | Catalyst 2960-X | `FDO00000003` | `15.2` (voorbeeld) | Patchkast B, U04 | `192.0.2.11/24` |

## 2. VLAN- en subnetoverzicht

| VLAN-ID | VLAN-naam | Subnet (CIDR) | Default gateway | DHCP-bereik / Opmerking |
|---|---|---|---|---|
| `10` | `MEDEWERKERS` | `198.51.100.0/25` | `198.51.100.1` | DHCP `.20 - .120` |
| `20` | `SERVERS` | `198.51.100.128/26` | `198.51.100.129` | Statisch toegewezen |
| `30` | `GASTEN` | `203.0.113.0/25` | `203.0.113.1` | Geïsoleerd, alleen internet |
| `99` | `MANAGEMENT` | `192.0.2.0/24` | `192.0.2.1` | Alleen beheer-SSH/SNMP/Syslog |
| `999` | `PARKEER` | n.v.t. | n.v.t. | Ongebruikte poorten (`shutdown`) |

## 3. Poortbezetting per apparaat

Maak per switch of router een poorttabel aan. Houd de kolom *Beschrijving* gelijk aan het `description`-commando op de interface zelf.

| Interface | Admin/Status | Modus | VLAN(s) | Beschrijving (`description`) | Aangesloten op / Patchpaneel |
|---|---|---|---|---|---|
| `Gi0/1` | Up | Access | `10` | `Werkplek-A01` | Patchpaneel P1-01 |
| `Gi0/2` | Up | Access | `10` / Voice `15` | `Werkplek-A02-VoIP` | Patchpaneel P1-02 |
| `Gi0/3 - Gi0/22` | Shutdown | Access | `999` | `ONGEBRUIKT` | Niet gepatcht |
| `Gi0/23` | Up | Trunk | `10,20,30,99` | `AP-Verdieping-1` | Plafondpunt AP-01 |
| `Gi0/24` | Up | Trunk | `10,20,30,99` | `UPLINK-SW-CORE-01-Gi1/0/1` | Glasvezel OM3 #1 |

## 4. Routing, beheer en wijzigingslog

Documenteer per netwerk de overkoepelende instellingen kort maar eenduidig:

- **Routing**: statische default route naar ISP (`0.0.0.0/0`) of dynamisch protocol (bijv. OSPFv2 area 0, router-ID's, geadverteerde netwerken).
- **Beheertoegang**: alleen SSHv2 op VTY, welke ACL (`access-class`) beheer toestaat, en waar wachtwoorden veilig worden opgeslagen (password manager, **nooit** in het document zelf).
- **Centrale diensten**: IP-adressen van NTP-servers, syslog-server, DNS-servers en locatie van configuratieback-ups.
- **Wijzigingslog**:

| Datum | Auteur | Apparaat | Korte omschrijving wijziging | Back-up opgeslagen? |
|---|---|---|---|---|
| `2026-12-01` | Beheerder A | `SW-ACC-01` | VLAN 30 toegevoegd aan uplink `Gi0/24` | Ja (`SW-ACC-01_20261201.cfg`) |

## 5. Gegevens ophalen uit een bestaand Cisco-apparaat

Met deze alleen-lezen commando's verzamel je direct alle feiten voor de tabellen hierboven:

```cisco safe
show version
show inventory
show ip interface brief
show vlan brief
show interfaces description
show interfaces status
show interfaces trunk
show cdp neighbors detail
show ip route
```

> [!TIP] Zet eerst `terminal length 0` en schakel sessielogging in PuTTY of Tera Term in voordat je de commando's draait. Zo heb je direct een complete snapshot als bijlage bij je documentatie.

## Voorbeelduitvoer

Voorbeeld van `show interfaces description` op de fictieve switch `SW-ACC-01` die netjes aansluit op de poorttabel:

```output
SW-ACC-01#show interfaces description
Interface                      Status         Protocol Description
Vl99                           up             up       MGMT-SVI
Gi0/1                          up             up       Werkplek-A01
Gi0/2                          up             up       Werkplek-A02-VoIP
Gi0/3                          admin down     down     ONGEBRUIKT
Gi0/23                         up             up       AP-Verdieping-1
Gi0/24                         up             up       UPLINK-SW-CORE-01-Gi1/0/1
```

## Veelvoorkomende fouten

- **Wachtwoorden of pre-shared keys in het document zetten**: verwijs altijd naar een versleutelde wachtwoordkluis.
- **Alleen op papier documenteren en niet in de switch**: zonder `description` op de interfaces zelf kost het tijdens een storing veel tijd om de juiste poort te herkennen.
- **Documentatie vergeten na een spoedwijziging**: verouderde documentatie is vaak erger dan geen documentatie, omdat beheerders op verkeerde aannames vertrouwen.
- **Alleen logische opbouw zonder fysieke locatie**: vermeld altijd patchkast, rack-unit en patchpaneelnummer.

## Controle achteraf

- Komt elke hostname, VLAN-ID en gateway in het sjabloon overeen met `show running-config`?
- Hebben alle actieve uplinks en serverpoorten een kloppende `description` op het apparaat?
- Is er een actuele back-up van elke `running-config` gearchiveerd met datum en hostname?
- Staan er geen wachtwoorden of geheime sleutels in platte tekst in het document?

---
id: cisco-ios-iosxe-nxos-verschillen
title: Cisco IOS, IOS XE en NX-OS: belangrijkste verschillen voor beheer
category: cisco
subcategory: Basis
description: Overzicht van de verschillen tussen Cisco IOS, IOS XE en NX-OS in architectuur, hardwareplatformen, CLI-commando's, functie-activatie en configuratiebeheer.
kind: concept
platform: Cisco IOS, Cisco IOS XE en Cisco NX-OS
difficulty: gemiddeld
tech: [Cisco IOS, Cisco IOS XE, Cisco NX-OS]
tags: [cisco, ios, ios xe, ios-xe, nx-os, nxos, catalyst, nexus, isr, architectuur, verschillen, vergelijking, feature, show version, copy running-config, install mode, bundle mode, besturingssysteem, netwerk-os]
wp: [B1-K1-W2, B1-K2-W1]
related: [cisco-cli-modi-navigatie, cisco-ios-image-upgraden, cisco-configuratie-opslaan-back-uppen, cisco-show-commandos-spiekbrief, cisco-terminal-tips-pipes-do]
status: general
errorcodes: []
source: Cisco IOS, IOS XE and NX-OS Platform Documentation | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In de praktijk kom je drie bekende Cisco-besturingssystemen tegen: klassiek **IOS**, **IOS XE** en **NX-OS**. Hoewel de CLI op het eerste gezicht sterk op elkaar lijkt, verschillen ze in architectuur, doelplatform, manier van upgraden en een aantal veelgebruikte commando's. Dit overzicht voorkomt verrassingen wanneer je van een Catalyst-switch naar een Nexus-switch of moderne IOS XE-router overstapt.

## Architectuur en doelplatformen

| Kenmerk | Cisco IOS | Cisco IOS XE | Cisco NX-OS |
|---|---|---|---|
| **Architectuur** | Monolithisch (één enkel besturingssysteem en geheugenruimte) | Linux-kernel met IOS als los proces (`IOSd`) naast andere services | Modulair Linux-gebaseerd datacenter-OS met gescheiden processen |
| **Typische hardware** | Oudere Catalyst 2960/3560, ISR G2 (1900/2900) | Catalyst 9200/9300/9500, ISR 4000, Catalyst 8000 | Cisco Nexus 3000/5000/7000/9000 (datacenter) |
| **Foutisolatie** | Crash van een proces raakt vaak het hele systeem | Andere Linux-processen draaien los van `IOSd` | Processen kunnen vaak afzonderlijk herstarten |
| **Automatisering / API** | Beperkt (vooral CLI, SNMP) | Moderne API's zoals NETCONF, RESTCONF, gNMI | Uitgebreide API's (NX-API, NETCONF/RESTCONF, Linux-shell) |
| **Image-opbouw** | Eén `.bin`-bestand | **Bundle mode** (één `.bin`) of **Install mode** (`packages.conf` + `.pkg`) | Eén systeemimage (oudere versies: los `kickstart`- en `system`-image) |

## Belangrijke CLI- en beheerverschillen

| Onderwerp | Cisco IOS / IOS XE | Cisco NX-OS |
|---|---|---|
| **Functies aanzetten** | Meestal direct beschikbaar (afhankelijk van licentie) | Eerst expliciet inschakelen met `feature <naam>` (bijv. `feature ospf`, `feature lacp`, `feature interface-vlan`) |
| **Configuratie opslaan** | `copy running-config startup-config` of `write memory` | `copy running-config startup-config` (`write memory` bestaat standaard niet, tenzij als alias ingesteld) |
| **`show` in configuratiemodus** | `do` is verplicht: `do show ip route` | `do` is niet nodig: `show ip route` werkt direct in `(config)#` |
| **Interfacenamen** | `GigabitEthernet0/1`, `TenGigabitEthernet1/0/1` | `Ethernet1/1` (kortweg `eth1/1`) |
| **Interface-range** | `interface range GigabitEthernet0/1 - 8` | `interface ethernet 1/1-8` (zonder het woord `range`) |
| **Routing / VRF** | `show ip route` (standaard globale tabel) | `show ip route` (beheerpoort `mgmt0` zit standaard in aparte `vrf management`) |

> [!INFO] Op Nexus (NX-OS) staat de aparte out-of-band managementpoort `mgmt0` standaard in de VRF `management`. Als je vanaf een Nexus wilt pingen via die poort, gebruik je `ping 192.0.2.1 vrf management`.

## Voorbeeld: SVI en LACP inschakelen (IOS/IOS XE vs. NX-OS)

Op **Cisco IOS / IOS XE** maak je direct een SVI aan zonder eerst een feature te activeren:

```cisco change
configure terminal
vlan 20
 name SERVERS
interface Vlan20
 ip address 198.51.100.129 255.255.255.192
 no shutdown
end
```

Op **Cisco NX-OS** moet je eerst de benodigde features inschakelen voordat de commando's voor SVI's (`interface vlan`) of LACP beschikbaar zijn:

```cisco change
configure terminal
feature interface-vlan
feature lacp
vlan 20
 name SERVERS
interface vlan 20
 ip address 198.51.100.129/26
 no shutdown
end
```

Let op dat NX-OS op veel plekken direct CIDR-notatie (`/26`) accepteert bij `ip address`, terwijl klassiek IOS en IOS XE het volledige subnetmasker (`255.255.255.192`) verwachten.

## Voorbeelduitvoer

Fictieve, ingekorte `show version`-regels waaraan je het besturingssysteem direct herkent:

```output
! Voorbeeld 1: Klassiek Cisco IOS
Cisco IOS Software, C2960X Software (C2960X-UNIVERSALK9-M), Version 15.2(7)E, RELEASE SOFTWARE

! Voorbeeld 2: Cisco IOS XE
Cisco IOS XE Software, Version 17.09.04a
Cisco IOS Software [Cupertino], Catalyst L3 Switch Software (CAT9K_LITE_IOSXE), Version 17.9.4a

! Voorbeeld 3: Cisco NX-OS
Cisco Nexus Operating System (NX-OS) Software
Software
  BIOS: version 05.47
  NXOS: version 10.2(5)
```

## Veelvoorkomende fouten

- **Op NX-OS direct `router ospf` of `interface vlan` typen zonder `feature`**: het apparaat geeft een syntaxisfout omdat het proces nog niet is ingeschakeld. Gebruik eerst `show feature` om te zien wat actief is.
- **`packages.conf` en `.pkg`-bestanden verwijderen op IOS XE**: in *Install mode* zijn dit de actieve systeemonderdelen van IOS XE. Verwijder ze nooit handmatig zonder de officiële upgrade-procedure (`install remove inactive`).
- **Vergeten op te slaan op NX-OS door `wr` te typen**: als `write memory` niet als alias bestaat, krijg je een foutmelding en blijft de configuratie onopgeslagen. Gebruik altijd `copy running-config startup-config` — dat werkt op alle drie de platformen.
- **IOS- en NX-OS-templates door elkaar halen**: poortnamen (`Gi0/1` versus `Eth1/1`) en default gedrag verschillen. Controleer altijd eerst `show version`.

## Controle achteraf

Controleer op welk besturingssysteem je werkt en (op NX-OS) welke features actief zijn:

```cisco safe
show version
```

Alleen op Cisco NX-OS:

```cisco safe
show feature | include enabled
```

---
id: cisco-terminalprogrammas-console
title: Verbinding maken met Cisco via console: PuTTY, Tera Term en seriële instellingen
category: cisco
subcategory: Basis
description: Fysiek verbinden met een Cisco-switch of -router via de consolepoort (RJ-45 of USB): COM-poort vinden in Windows, seriële instellingen (9600 8N1) en werken met PuTTY, Tera Term of Linux screen.
kind: procedure
platform: Windows 10/11, Linux, Cisco IOS / IOS XE
difficulty: beginner
tech: [Cisco IOS, PuTTY, Tera Term, RS-232, USB-Console]
tags: [cisco, console, serieel, serial, putty, tera term, com-poort, com port, 9600, 8n1, baudrate, rollover, rj45, usb console, apparaatbeheer, device manager, screen, minicom, terminalprogramma, out-of-band]
wp: [B1-K1-W3, B1-K2-W1, B1-K2-W2]
related: [cisco-cli-modi-navigatie, cisco-terminal-tips-pipes-do, cisco-factory-reset-write-erase, cisco-wachtwoordherstel-rommon-concept, cisco-ios-switch-basis]
status: practice
errorcodes: []
source: Cisco Applying Correct Terminal Emulator Settings for Console Connections | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een nieuwe of geresette Cisco-switch of -router heeft nog geen IP-adres en geen SSH. Ook tijdens een netwerkstoring of wachtwoordherstel (ROMMON) heb je directe **out-of-band**-toegang nodig via de fysieke consolepoort. In dit artikel lees je welke kabel, driver en seriële instellingen je gebruikt.

## Benodigde kabels en aansluitingen

Cisco-apparaten hebben doorgaans een van deze twee consolepoorten (vaak herkenbaar aan de **lichtblauwe** markering met het label `CONSOLE`):

- **RJ-45 consolepoort**: gebruik een lichtblauwe Cisco rollover-kabel in combinatie met een USB-naar-serieel (RS-232) adapter, of een directe USB-naar-RJ-45 consolekabel.
- **Mini-USB of USB-C consolepoort**: direct aan te sluiten op je laptop. Op Windows is hiervoor soms de Cisco USB Console-driver of een chipset-driver (zoals FTDI of Silicon Labs) nodig.

> [!LET OP] Sluit een consolekabel nooit aan op een gewone Ethernet-poort of op de `AUX`-poort. Alleen de poort met het label `CON` of `CONSOLE` geeft direct toegang tot de console-CLI.

## Standaard seriële instellingen voor Cisco

Vrijwel alle Cisco IOS-, IOS XE- en NX-OS-apparaten gebruiken standaard **9600 8N1** zonder flow control:

| Instelling | Standaardwaarde |
|---|---|
| Speed (baudrate) | `9600` |
| Data bits | `8` |
| Stop bits | `1` |
| Parity | `None` |
| Flow control | `None` |

## Stap 1: COM-poort achterhalen in Windows

Sluit eerst de USB-consolekabel aan op je laptop en op het Cisco-apparaat. Zoek daarna welk COM-nummer Windows heeft toegekend:

- **Via Apparaatbeheer (Device Manager)**: open *Apparaatbeheer* -> vouw **Poorten (COM & LPT)** open -> noteer het nummer, bijvoorbeeld `USB Serial Port (COM3)`.
- **Via PowerShell**:

```powershell safe
Get-CimInstance Win32_PnPEntity | Where-Object { $_.Name -match 'COM\d+' } | Select-Object Name, Status
```

Zie je een geel uitroepteken bij *Overige apparaten* in Apparaatbeheer? Installeer dan eerst de bijbehorende USB-to-Serial driver (meestal FTDI, Prolific of de Cisco USB Console-driver).

## Stap 2: Verbinden met PuTTY (Windows)

1. Open **PuTTY**.
2. Kies bij *Connection type* voor **Serial**.
3. Vul bij *Serial line* de gevonden poort in, bijvoorbeeld `COM3`.
4. Vul bij *Speed* `9600` in.
5. Controleer desgewenst links onder **Connection -> Serial** of *Data bits* op `8`, *Stop bits* op `1`, *Parity* op `None` en *Flow control* op `None` staat.
6. *Aanrader voor documentatie*: ga links naar **Session -> Logging**, kies **All session output** en sla een logbestand op (bijv. `SW-ACC-01_console.log`).
7. Klik op **Open**. Het venster begint vaak zwart; druk een- of tweemaal op **Enter** om de Cisco-prompt op te roepen.

## Alternatief: Tera Term (Windows) of `screen` (Linux)

- **Tera Term**: kies bij opstarten voor **Serial**, selecteer de juiste `COM`-poort in de dropdown en controleer via **Setup -> Serial port...** dat de snelheid op `9600` (8N1, Flow control `none`) staat. Tera Term is handig bij lange configuraties plakken omdat je onder *Serial port* eenvoudig een korte *Transmit delay* per regel (bijv. 10-20 ms) kunt instellen.
- **Linux (`screen`)**: controleer het seriële apparaat (vaak `/dev/ttyUSB0` of `/dev/ttyACM0`) en verbind:

```bash safe
ls -l /dev/ttyUSB* /dev/ttyACM* 2>/dev/null
screen /dev/ttyUSB0 9600
```

Om `screen` netjes af te sluiten druk je `Ctrl+A`, daarna `k` en bevestig je met `y`.

> [!INFO] Op Linux heb je toegang tot de groep `dialout` (Debian/Ubuntu) nodig om `/dev/ttyUSB0` zonder `sudo` te openen.

## Voorbeelduitvoer

Voorbeeld van het opzoeken van de COM-poort in PowerShell:

```output
Name                               Status
----                               ------
USB Serial Port (COM3)             OK
```

Voorbeeld van de console-uitvoer in PuTTY nadat je op `Enter` drukt:

```output
SW-ACC-01 con0 is now available

Press RETURN to get started.

SW-ACC-01>
```

## Veelvoorkomende fouten

- **Venster blijft volledig zwart**: druk eerst 2x op `Enter`. Blijft het leeg? Controleer of het apparaat stroom heeft, of je de `CONSOLE`-poort gebruikt en of je het juiste COM-nummer hebt gekozen.
- **Onleesbare tekens op het scherm (bijv. `~x?#`)**: de baudrate staat verkeerd. Meestal staat PuTTY niet op `9600`, of is op de switch ooit een andere consolesnelheid ingesteld (zoals `115200` in ROMMON of na een eerdere wijziging).
- **Foutmelding `Unable to open connection to COM3`**: de COM-poort is al in gebruik door een ander openstaand PuTTY- of Tera Term-venster, of de kabel is tussendoor losgetrokken. Sluit andere terminalsessies en controleer Apparaatbeheer.
- **Typen lukt niet maar tekst lezen wel**: *Flow control* staat vaak nog op `XON/XOFF` in plaats van `None`. Zet *Flow control* op `None` en verbind opnieuw.
- **Grote configuratie plakken gaat mis (ontbrekende tekens)**: een seriële verbinding op 9600 baud is traag. Plak in kleinere blokken of stel in Tera Term een regelvertraging in.

## Controle achteraf

- Verschijnt de prompt (`Switch>`, `Router>` of de ingestelde hostnaam) na een druk op `Enter`?
- Reageren toetsaanslagen direct zonder vertraging of vreemde tekens?
- Wordt de sessie desgewenst gelogd als je aan een wijziging of diagnose werkt?
