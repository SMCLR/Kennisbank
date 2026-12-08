---
id: windows-cmd-findstr-logbestanden-doorzoeken
title: findstr gebruiken om logbestanden en tekst te doorzoeken
category: windows
subcategory: Opdrachtprompt
description: Doorzoek logbestanden en commando-uitvoer gericht op foutmeldingen en patronen met findstr in Windows CMD.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD]
tags: [findstr, logbestanden, tekst zoeken, grep windows, foutopsporing, regex, cmd, command prompt, filteren, loganalyse]
wp: [B1-K1-W3]
related: [cmd-basiscommandos-naslag, windows-cmd-netstat-poorten-processen-client, windows-cmd-whoami-rechten-sid-groepen-lezen, services-processen-beheren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Commands Reference | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/windows-commands | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `findstr` zoek je in Windows CMD snel naar woorden, tekstfragmenten of eenvoudige reguliere expressies in een of meerdere tekst- en logbestanden. Je gebruikt dit commando bij incidentanalyse om uit duizenden logregels alleen relevante foutmeldingen, tijdstempels of statusregels te filteren, of om uitvoer van een ander commando via een pipe (`|`) te verkleinen.

## Werking en schakelopties

De basisvorm is `findstr [opties] "zoektekst" [bestanden]`. Zonder extra schakelopties is `findstr` hoofdlettergevoelig en ziet het spaties in de zoekterm als een OF-scheiding (elke losse term levert een treffer op).

| Schakeloptie | Werking | Praktisch gebruik |
| :--- | :--- | :--- |
| `/I` | Hoofdletterongevoelig zoeken | Vindt zowel `Error`, `ERROR` als `error` |
| `/N` | Toont het regelnummer voor elke treffer | Snel de juiste plek in een groot logbestand terugvinden |
| `/S` | Zoekt recursief in de huidige map en alle submappen | Meerdere applicatielogs tegelijk doorzoeken |
| `/C:"tekst"` | Behandelt de volledige tekst met spaties als een zoekterm | Zoeken op een exacte melding zoals `"Access denied"` |
| `/L` | Behandelt de zoektekst letterlijk (geen regex) | Voorkomt dat punten of tekens als wildcard worden gezien |
| `/R` | Interpreteert de zoektekst als reguliere expressie | Zoeken op patronen zoals `^2026-12-` aan het regelbegin |
| `/V` | Toont alleen regels die de zoektekst niet bevatten | Ruis zoals `INFO` of `DEBUG` wegfilteren |
| `/M` | Toont alleen de bestandsnamen met een treffer | Overzicht krijgen welke logbestanden fouten bevatten |

## Veelgebruikte commando's

### Zoeken in een logbestand of map

```cmd safe
findstr /I /N /C:"Access denied" C:\Logs\applicatie.log
findstr /I /S /N "error warning" C:\Logs\*.log
findstr /I /S /M /L "0x80070005" C:\Logs\*.log
```

### Uitvoer filteren en opslaan

Je kunt `findstr` achter een pipe (`|`) zetten om alleen relevante regels uit een ander commando over te houden, of ruis te verbergen met `/V`. Wil je het gefilterde resultaat bewaren voor een ticket, schrijf het dan weg naar een nieuw bestand.

```cmd safe
ipconfig /all | findstr /I /C:"IPv4" /C:"DNS Servers"
findstr /I /V "INFO DEBUG" C:\Logs\applicatie.log
```

```cmd change
findstr /I /N /C:"ERROR" C:\Logs\applicatie.log > C:\Temp\fouten-overzicht.txt
```

## Voorbeeld

Hieronder doorzoek je een applicatielog hoofdletterongevoelig met regelnummers op het woord `ERROR` en sla je niets op de schijf op.

```text output
C:\>findstr /I /N /C:"ERROR" C:\Logs\applicatie.log
42:2026-12-06 09:14:02 [ERROR] Verbinding met fileserver \\SRV-FS01 geweigerd (5)
118:2026-12-06 09:18:45 [ERROR] Time-out bij ophalen configuratiebestand
204:2026-12-06 09:22:11 [ERROR] Service kon poort 8443 niet binden
```

Het cijfer voor de eerste dubbele punt (`42`, `118`, `204`) is het regelnummer in het logbestand. Daarmee open je het bestand direct op de juiste plek om ook de omliggende contextregels te lezen.

## Veelvoorkomende fouten

- **Spaties vergeten af te schermen met `/C:`**: `findstr "Access denied" app.log` zoekt naar regels met `Access` OF `denied`. Gebruik `findstr /C:"Access denied" app.log` voor de volledige woordcombinatie.
- **Geen treffers door hoofdletters**: `findstr "error" app.log` mist `ERROR`. Voeg bijna altijd `/I` toe bij loganalyse.
- **Lege uitvoer bij UTF-16LE bestanden**: sommige Windows-logs of bestanden gemaakt door PowerShell gebruiken UTF-16LE (Unicode). `findstr` herkent die tekens vaak niet goed; gebruik in dat geval `find` of PowerShell `Select-String`.
- **Verkeerde interpretatie van punten of haken**: een punt `.` geldt standaard als reguliere-expressie-wildcard. Gebruik `/L` bij IP-adressen zoals `192.168.10.5` zodat de punten letterlijk worden gezocht.

## Controle achteraf

Controleer na het zoeken de exitcode en tel eventueel hoeveel regels zijn gevonden.

```cmd safe
echo %ERRORLEVEL%
findstr /I /C:"ERROR" C:\Logs\applicatie.log | find /C /V ""
```

- `%ERRORLEVEL%` is `0` wanneer minimaal een overeenkomst is gevonden.
- `%ERRORLEVEL%` is `1` wanneer geen overeenkomst is gevonden.
- `%ERRORLEVEL%` is `2` bij een ongeldige optie of een ontbrekend bestandspad.
---
id: windows-cmd-xcopy-versus-robocopy-verschillen
title: xcopy versus robocopy: verschillen en wanneer welk commando
category: windows
subcategory: Opdrachtprompt
description: Vergelijk xcopy en robocopy op betrouwbaarheid, opties en exitcodes zodat je het juiste kopieercommando kiest.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD]
tags: [xcopy, robocopy, bestanden kopieren, backup, synchroniseren, migratie, cmd, mirroring, ntfs rechten, netwerkcopy]
wp: [B1-K1-W1, B1-K1-W3]
related: [robocopy-bestanden-kopieren, cmd-basiscommandos-naslag, windows-cmd-findstr-logbestanden-doorzoeken, windows-cmd-whoami-rechten-sid-groepen-lezen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Commands Reference | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/windows-commands | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zowel `xcopy` als `robocopy` kopieert mappen en submappen vanaf de opdrachtprompt, maar ze zijn bedoeld voor verschillende situaties. Dit naslagartikel helpt je om bewust het juiste gereedschap te kiezen voor back-ups, profielmigraties en netwerkkopieen zonder dataverlies of vastlopende scripts.

## Vergelijking tussen xcopy en robocopy

Microsoft beschouwt `xcopy` als verouderd voor serieus beheerwerk en raadt `robocopy` aan als standaard op moderne Windows-systemen.

| Kenmerk | `xcopy` | `robocopy` |
| :--- | :--- | :--- |
| Netwerkonderbreking | Stopt of mislukt bij een wegvallende verbinding | Herprobeert automatisch (`/R` en `/W`) en kan hervatten (`/Z`) |
| Mappen spiegelen | Niet ondersteund (verwijdert geen oude doelbestanden) | Wel ondersteund via `/MIR` of `/PURGE` |
| Multithreading | Enkelvoudige thread (traag bij veel kleine bestanden) | Ondersteunt meerdere threads met `/MT:n` (standaard 8) |
| Lange paden (meer dan 260 tekens) | Loopt vaak vast op `Insufficient memory` of padfouten | Ondersteunt lange paden standaard zonder problemen |
| NTFS-rechten en eigenaar | Beperkte ondersteuning (`/O`, `/X`) | Volledige controle met `/COPY:` en `/COPYALL` |
| Logging en rapportage | Alleen standaard uitvoer omleiden met `>` | Ingebouwde logopties (`/LOG:`, `/TEE`, `/NP`) met samenvatting |
| Aanbevolen gebruik | Alleen snelle, kleine lokale kopieen | Back-ups, servermigraties, netwerkshares en scripts |

## Belangrijke schakelopties vergeleken

| Doel | `xcopy` | `robocopy` |
| :--- | :--- | :--- |
| Alle submappen inclusief lege mappen | `/E` | `/E` |
| Proefrun zonder echt te kopieren | `/L` | `/L` |
| Verborgen en systeembestanden meenemen | `/H` | Standaard meegenomen |
| Doorgaan na een fout | `/C` | Standaard met `/R:2 /W:5` te begrenzen |
| Alleen nieuwere bestanden kopieren | `/D` | Standaardgedrag (met `/XO` expliciet oudere overslaan) |
| Doelmap exact gelijk maken aan bron | Niet beschikbaar | `/MIR` (let op: verwijdert extra bestanden op doel) |

## Praktijkcommando's

Test een kopieeractie eerst met `/L` zodat je ziet wat er zou gebeuren zonder bestanden aan te passen.

```cmd safe
robocopy "C:\Data\Projecten" "D:\Backup\Projecten" /E /L
xcopy "C:\Data\Sjablonen" "D:\Backup\Sjablonen" /E /I /L
```

Voer daarna de echte kopie uit. Bij `robocopy` begrens je altijd `/R` (aantal pogingen) en `/W` (wachttijd in seconden), omdat standaard 1 miljoen pogingen met 30 seconden wachttijd een script uren kan laten hangen.

```cmd change
xcopy "C:\Data\Sjablonen" "D:\Backup\Sjablonen" /E /I /H /Y
robocopy "C:\Data\Projecten" "\\SRV-FS01\Backup\Projecten" /E /Z /R:2 /W:5 /MT:8 /NP /LOG:"C:\Temp\robocopy.log"
```

## Voorbeeld

Een proefrun met `robocopy ... /L` toont precies welke bestanden nieuw zijn of afwijken, zonder iets te overschrijven.

```text output
-------------------------------------------------------------------------------
   ROBOCOPY     ::     Robust File Copy for Windows
-------------------------------------------------------------------------------
  Source : C:\Data\Projecten\
    Dest : D:\Backup\Projecten\
 Options : *.* /L /S /E /DCOPY:DA /COPY:DAT /R:1000000 /W:30

                  New File                12480  rapport.docx
        *EXTRA File                        4096  oud-concept.txt

               Total    Copied   Skipped  Mismatch    FAILED    Extras
    Dirs :         4         1         3         0         0         0
   Files :        18         1        17         0         0         1
```

De regel `*EXTRA File` laat zien dat `oud-concept.txt` alleen in de doelmap staat. Met `/E` blijft dat bestand behouden; met `/MIR` zou het worden verwijderd.

## Veelvoorkomende fouten

- **`/MIR` gebruiken zonder proefrun (`/L`)**: als bron en doel per ongeluk worden omgedraaid, wist `/MIR` de volledige bronmap.
- **Robocopy-exitcodes verkeerd beoordelen**: bij `xcopy` betekent `0` succes, maar bij `robocopy` geven codes `0` tot en met `7` een geslaagde uitvoering aan (bijvoorbeeld `1` = bestanden gekopieerd). Pas vanaf exitcode `8` is er een kopieerfout opgetreden.
- **Backslash direct voor een sluitend aanhalingsteken**: `"C:\Data\"` wordt door de Windows-parser als een ge-escapet aanhalingsteken gezien. Laat de laatste backslash weg (`"C:\Data"`).
- **Vergeten `/R` en `/W` in te stellen**: een vergrendeld bestand blokkeert `robocopy` standaard vrijwel eindeloos.

## Controle achteraf

Controleer de exitcode direct na het commando en doorzoek het robocopy-logbestand op foutregels.

```cmd safe
echo %ERRORLEVEL%
findstr /I "ERROR FAILED" C:\Temp\robocopy.log
```

Controleer in de samenvattingstabel van het logbestand of de kolom `FAILED` op `0` staat en of het aantal gekopieerde bestanden aansluit bij de verwachting.
---
id: windows-cmd-whoami-rechten-sid-groepen-lezen
title: whoami gebruiken om gebruiker, groepen, SID en privileges te lezen
category: windows
subcategory: Opdrachtprompt
description: Controleer met whoami onder welk account, welke groepen, SID en UAC-rechten een opdrachtprompt draait.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD]
tags: [whoami, sid, privileges, gebruikersrechten, groepslidmaatschap, uac, administrator, toegangsbeheer, cmd, security]
wp: [B1-K1-W1, B1-K1-W3]
related: [lokale-gebruikers-groepen, cmd-basiscommandos-naslag, windows-cmd-findstr-logbestanden-doorzoeken, services-processen-beheren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Commands Reference | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/windows-commands | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `whoami` zie je direct onder welke gebruikerscontext je werkt en welke beveiligingstokens actief zijn in de huidige sessie. Dit is onmisbaar bij toegangsproblemen ("Access is denied"), het controleren van Active Directory- of lokale groepslidmaatschappen en het vaststellen of CMD echt met verhoogde UAC-rechten (Administrator) is geopend.

## Werking en schakelopties

`whoami` leest het huidige toegangstoken (access token) van het proces uit. Het commando maakt geen wijzigingen op het systeem en is daarom altijd veilig uit te voeren.

| Schakeloptie | Werking | Praktisch gebruik |
| :--- | :--- | :--- |
| *(geen)* | Toont `domein\gebruiker` of `computernaam\gebruiker` | Snel zien met welk account de shell draait |
| `/USER` | Toont de gebruikersnaam en bijbehorende SID | SID opzoeken voor registerpaden (`HKU`) of machtigingen |
| `/GROUPS` | Toont alle groepen, attributen en het Mandatory Level | Controleren of groepslidmaatschap en UAC-verhoging actief zijn |
| `/PRIV` | Toont systeemprivileges en status (`Enabled` of `Disabled`) | Zien of rechten zoals `SeShutdownPrivilege` aanwezig zijn |
| `/ALL` | Combineert `/USER`, `/GROUPS` en `/PRIV` in een overzicht | Volledige diagnose van rechten in een keer |
| `/UPN` | Toont de User Principal Name (`naam@domein.nl`) | Handig in Active Directory- en hybride omgevingen |
| `/FO LIST` | Formatteert de uitvoer als lijst (ook `TABLE` of `CSV`) | Beter leesbaar maken bij lange groepsnamen |

## Veelgebruikte commando's

### Account, SID en rechten controleren

```cmd safe
whoami
whoami /user
whoami /groups
whoami /priv
whoami /all
```

### Gericht controleren op Administrator-status en specifieke groepen

Met een pipe naar `findstr` zie je in een seconde of de huidige CMD verhoogd is (`High Mandatory Level`) of normaal (`Medium Mandatory Level`).

```cmd safe
whoami /groups | findstr /I "Mandatory Administrators"
whoami /all /fo list | findstr /I "User Name SID"
```

## Voorbeeld

Hieronder zie je het verschil in uitvoer bij een verhoogde opdrachtprompt (`Als administrator uitvoeren`).

```text output
C:\>whoami /user

USER INFORMATION
----------------

User Name         SID
================= ==============================================
werkstation01\ict S-1-5-21-3623811015-3361044348-30300820-1001

C:\>whoami /groups | findstr /I "Administrators Mandatory"
BUILTIN\Administrators         Alias  S-1-5-32-544 Enabled group, Group owner
Mandatory Label\High Mandatory Level  Label  S-1-16-12288

C:\>whoami /priv | findstr /I "Shutdown Backup"
SeBackupPrivilege       Back up files and directories       Disabled
SeShutdownPrivilege     Shut down the system                Enabled
```

Zie je `Mandatory Label\High Mandatory Level` en `BUILTIN\Administrators` als `Enabled group`, dan draait het venster echt met beheerdersrechten. Bij een gewone CMD staat daar `Medium Mandatory Level` en `Group used for deny only`.

## Veelvoorkomende fouten

- **Nieuwe groep niet zichtbaar in `whoami /groups`**: nadat een gebruiker aan een lokale groep of AD-groep is toegevoegd, werkt Windows het bestaande toegangstoken niet live bij. De gebruiker moet eerst afmelden en opnieuw aanmelden.
- **Denken dat je Administrator bent op basis van groepslidmaatschap alleen**: door UAC is de groep `BUILTIN\Administrators` in een normale CMD standaard `Group used for deny only`. Start CMD expliciet met **Als administrator uitvoeren**.
- **`Disabled` bij `/PRIV` verwarren met geen recht hebben**: een privilege met status `Disabled` zit wel in het token en kan door een programma worden ingeschakeld zodra het nodig is. Alleen een volledig ontbrekend privilege heb je niet.
- **Lokaal account verwarren met domeinaccount**: let op het deel voor de backslash (`PC01\beheer` is lokaal; `BEDRIJF\beheer` is een domeinaccount).

## Controle achteraf

Bevestig na het aanpassen van groepslidmaatschap of het opnieuw openen van een verhoogde CMD dat het token klopt:

```cmd safe
whoami /groups | findstr /I /C:"High Mandatory Level" /C:"Enabled group"
```

Verschijnt `High Mandatory Level` en staat de gewenste beveiligingsgroep als `Enabled group` vermeld, dan zijn de rechten daadwerkelijk actief in deze sessie.
---
id: windows-cmd-netstat-poorten-processen-client
title: netstat gebruiken om open poorten en processen op een client te controleren
category: windows
subcategory: Opdrachtprompt
description: Spoor open poorten, actieve netwerkverbindingen en bijbehorende processen op met netstat op Windows 10/11.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD]
tags: [netstat, poorten, tcp, udp, pid, processen, netwerkverbindingen, listening, troubleshooting, cmd]
wp: [B1-K1-W3]
related: [netstat-ss, services-processen-beheren, windows-cmd-findstr-logbestanden-doorzoeken, cmd-basiscommandos-naslag]
status: practice
errorcodes: []
source: Microsoft Learn Windows Commands Reference | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/windows-commands | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `netstat` bekijk je op een Windows-client welke TCP- en UDP-poorten openstaan, welke externe verbindingen actief zijn en welk proces (via het PID) een poort bezet houdt. Je gebruikt dit commando bij poortconflicten, het testen of een lokale service luistert en het opsporen van onverwachte netwerkverbindingen.

## Werking en schakelopties

Op Windows combineer je schakelopties meestal achter een minteken, zoals `netstat -ano`. Voeg vrijwel altijd `-n` toe zodat `netstat` IP-adressen en poortnummers direct toont zonder tijdrovende DNS-lookups.

| Schakeloptie | Werking | Praktisch gebruik |
| :--- | :--- | :--- |
| `-a` | Toont alle verbindingen en luisterende (`LISTENING`) poorten | Volledig overzicht van open poorten en sessies |
| `-n` | Toont adressen en poorten numeriek | Snelle uitvoer zonder vertraging door naamomzetting |
| `-o` | Toont het proces-ID (PID) per verbinding | Koppelen aan een proces via `tasklist` of Taakbeheer |
| `-b` | Toont het uitvoerbare bestand (`.exe`) per verbinding | Direct de applicatienaam zien (vereist Administrator-CMD) |
| `-p TCP` | Filtert op protocol (`TCP`, `UDP`, `TCPv6` of `UDPv6`) | Alleen relevante protocolregels weergeven |
| `-r` | Toont de lokale routeringstabel | Controleren van default gateway en statische routes |
| `-s` | Toont protocolstatistieken per protocol | Controleren op pakketfouten of resets |

## Veelgebruikte commando's

### Open poorten en PID's opvragen

```cmd safe
netstat -ano
netstat -ano -p TCP | findstr LISTENING
netstat -ano | findstr :3389
```

### Procesnaam achter een PID opzoeken

Zodra je het PID uit de laatste kolom van `netstat -ano` hebt gevonden, zoek je met `tasklist` het bijbehorende programma of de draaiende service op. In een verhoogde CMD kan `netstat -abno` ook direct het uitvoerbare bestand tonen.

```cmd safe
tasklist /FI "PID eq 1844"
tasklist /SVC /FI "PID eq 1844"
netstat -abno -p TCP
```

## Voorbeeld

Stel dat een lokale webapplicatie klaagt dat poort `8080` al in gebruik is. Je zoekt eerst welk PID op poort `8080` luistert en koppelt dat daarna aan het proces.

```text output
C:\>netstat -ano | findstr :8080
  TCP    0.0.0.0:8080           0.0.0.0:0              LISTENING       6240
  TCP    [::]:8080              [::]:0                 LISTENING       6240

C:\>tasklist /FI "PID eq 6240"

Image Name                     PID Session Name        Session#    Mem Usage
========================= ======== ================ =========== ============
node.exe                      6240 Console                    1     58.412 K
```

Uit deze uitvoer blijkt dat `node.exe` (PID `6240`) op alle netwerkinterfaces (`0.0.0.0` en `[::]`) op poort `8080` luistert.

## Veelvoorkomende fouten

- **`netstat -b` draaien zonder beheerdersrechten**: dit geeft `The requested operation requires elevation`. Gebruik zonder beheerdersrechten `netstat -ano` in combinatie met `tasklist`.
- **`-n` vergeten**: zonder `-n` probeert Windows elk IP-adres om te zetten naar een hostnaam, waardoor het commando tientallen seconden lijkt vast te lopen.
- **Lokale en externe poort verwarren**: kolom 2 (`Local Address`) is jouw client; kolom 3 (`Foreign Address`) is de externe host. Bij `findstr :443` kunnen beide kolommen overeenkomen.
- **`127.0.0.1` en `0.0.0.0` door elkaar halen**: een service op `127.0.0.1:8080` is alleen vanaf de eigen pc bereikbaar; `0.0.0.0:8080` accepteert verbindingen op alle IPv4-interfaces (mits de Windows Firewall dit toestaat).

## Controle achteraf

Controleer na het starten of stoppen van een applicatie of de poortstatus daadwerkelijk is veranderd.

```cmd safe
netstat -ano | findstr :8080
```

Blijft de uitvoer leeg (en is `%ERRORLEVEL%` gelijk aan `1`), dan is de poort vrijgegeven. Verschijnt de status `LISTENING` met het verwachte PID, dan draait de service actief op die poort.
---
id: windows-cmd-shutdown-herstarten-timers-afbreken
title: shutdown gebruiken voor herstarten, uitschakelen, timers en afbreken
category: windows
subcategory: Opdrachtprompt
description: Schakel Windows-clients gecontroleerd uit, plan herstarts met melding en breek een lopende timer veilig af met shutdown.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD]
tags: [shutdown, herstarten, reboot, uitschakelen, timer, afbreken, fast startup, bios, uefi, cmd]
wp: [B1-K1-W1, B1-K1-W3]
related: [cmd-basiscommandos-naslag, services-processen-beheren, windows-cmd-whoami-rechten-sid-groepen-lezen, windows-cmd-netstat-poorten-processen-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows Commands Reference | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/windows-commands | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met het commando `shutdown` schakel je een Windows 10/11-systeem gecontroleerd uit, herstart je direct naar de UEFI-firmware of plan je een herstart met een afteltimer en melding voor de gebruiker. Ook kun je een geplande uitschakeling op tijd annuleren voordat de timer afloopt.

## Werking en schakelopties

In tegenstelling tot de knop **Afsluiten** in het startmenu voert `shutdown /s /t 0` een volledige afsluiting uit zonder Fast Startup (hybride afsluiten). Daardoor is dit commando handig wanneer updates, drivers of netwerkadapters een schone herstart vereisen.

| Schakeloptie | Werking | Praktisch gebruik |
| :--- | :--- | :--- |
| `/s` | Sluit de computer volledig af | Volledige shutdown zonder Fast Startup |
| `/r` | Herstart de computer volledig | Na updates, configuratiewijzigingen of driverinstallatie |
| `/a` | Breekt een lopende afsluit- of herstarttimer af | Foutieve of te vroege geplande herstart annuleren |
| `/t <sec>` | Stelt de wachttijd in seconden in (`0` tot `315360000`) | Gebruikers tijd geven om werk op te slaan (bijv. `/t 300`) |
| `/f` | Sluit actieve programma's geforceerd zonder waarschuwing | Voorkomen dat een open app de herstart blokkeert |
| `/c "tekst"` | Toont een toelichting aan de gebruiker (max. 512 tekens) | Reden van onderhoud melden aan ingelogde gebruiker |
| `/fw` | Start bij herstart direct door naar de UEFI-firmware | BIOS/UEFI openen zonder tijdens boot op een toets te drukken |
| `/o` | Opent het menu Geavanceerde opstartopties (met `/r`) | Veilige modus of herstelomgeving openen |
| `/m \\pc` | Voert de actie uit op een externe computer in het netwerk | Beheer op afstand binnen hetzelfde domein of netwerk |

## Veelgebruikte commando's

### Herstart of uitschakeling plannen en afbreken

```cmd change
shutdown /r /t 300 /c "Gepland onderhoud: sla je werk binnen 5 minuten op."
shutdown /a
shutdown /s /t 0
shutdown /r /fw /t 0
shutdown /r /m \\PC-BALIE02 /t 120 /c "Beheerder herstart deze pc over 2 minuten."
```

### Opties of recente herstartgebeurtenissen bekijken

Met `shutdown /?` toon je de volledige helptekst. Met `wevtutil` controleer je veilig de laatste geregistreerde shutdown- en herstartredenen (Event ID `1074`) in het Systeemlogboek.

```cmd safe
shutdown /?
wevtutil qe System /c:3 /rd:true /f:text /q:"*[System[(EventID=1074)]]"
```

## Voorbeeld

Hieronder plan je een herstart over 180 seconden met een melding en breek je die direct daarna weer af.

```text output
C:\>shutdown /r /t 180 /c "Testonderhoud: herstart over 3 minuten."

C:\>shutdown /a

C:\>shutdown /a
Unable to abort the system shutdown because no shutdown was in progress.(1116)
```

De eerste `shutdown /a` slaagt stilzwijgend (op het scherm verschijnt een Windows-melding dat het afmelden is geannuleerd). De tweede aanroep geeft melding `1116` omdat er geen afsluiting meer actief is.

## Veelvoorkomende fouten

- **Timer proberen af te breken na `/t 0`**: bij een wachttijd van `0` start Windows het afsluitproces direct; `shutdown /a` komt dan te laat. Gebruik tijdens het testen altijd een ruime timer zoals `/t 120`.
- **Onverwacht dataverlies door impliciete `/f`**: zodra je `/t` instelt op een waarde groter dan `0`, voegt Windows automatisch `/f` toe. Niet-opgeslagen documenten worden bij het aflopen van de timer geforceerd gesloten.
- **`/fw` werkt niet**: voor `/r /fw` moet het systeem in UEFI-modus opstarten (geen Legacy BIOS) en moet de opdrachtprompt met Administrator-rechten zijn geopend.
- **Toegang geweigerd bij `/m \\computer`**: externe herstarts vereisen beheerrechten op de doelcomputer, actieve bestands- en printerdeling en doorgelaten RPC/WMI-verkeer in de firewall.

## Controle achteraf

Controleer na het annuleren van een timer of `%ERRORLEVEL%` gelijk is aan `0` en controleer na een uitgevoerde herstart de laatste opstarttijd van het systeem.

```cmd safe
echo %ERRORLEVEL%
systeminfo | findstr /I /C:"System Boot Time" /C:"Opstarttijd"
```

Zie je na het opnieuw opstarten het recente tijdstip bij `System Boot Time` (of `Opstarttijd`), dan is de volledige herstart correct uitgevoerd.
