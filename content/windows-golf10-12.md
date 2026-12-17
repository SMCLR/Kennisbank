---
id: win-cmd-robocopy-mirror-log-exitcodes
title: Robocopy-exitcodes, /MIR-risico's, /MT en exclusies beheersen
category: windows
subcategory: Opdrachtprompt
description: Beheers Robocopy-exitcodes (0-7 geslaagd, 8+ fout), voorkom dataverlies met /MIR en combineer multithreading (/MT) met /XD- en /XF-exclusies in scripts.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD, Robocopy]
tags: [robocopy, exitcodes, mirror, multithreading, exclusies, backup, batch, cmd, synchronisatie]
wp: [B1-K1-W3, P2-K1-W2]
related: [robocopy-bestanden-kopieren, windows-cmd-xcopy-versus-robocopy-verschillen, cmd-basiscommandos-naslag, win-cmd-forfiles-oude-bestanden-opruimen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Robocopy is het standaardgereedschap op Windows voor robuuste bestandsmigraties en back-ups, maar bij foutief gebruik kan `/MIR` onbedoeld gegevens in de doelmap wissen. Daarnaast geeft Robocopy bitmask-exitcodes terug waarbij waarden zoals `1`, `2` of `3` geen fout maar een geslaagde synchronisatie betekenen. In dit artikel leer je hoe je Robocopy veilig test met `/L`, multithreading (`/MT`) en exclusies (`/XD`, `/XF`) inzet en exitcodes betrouwbaar afhandelt in batchscripts.

## Belangrijkste onderdelen en parameters

Robocopy combineert statusvlaggen tot één exitcode. Alle waarden van `0` tot en met `7` duiden op een geslaagde uitvoering; vanaf `8` is er daadwerkelijk iets misgegaan.

| Parameter of exitcode | Betekenis | Praktijkadvies |
| --- | --- | --- |
| `/MIR` | Spiegelt bron naar doel (`/E` + `/PURGE`) | Verwijdert extra bestanden in doel; test altijd eerst met `/L` |
| `/L` | Dry-run (alleen tonen, niets schrijven) | Verplicht bij het testen van nieuwe `/MIR`-opdrachten |
| `/MT[:n]` | Multithreaded kopiëren (standaard 8, max 128) | Gebruik `/MT:16` voor veel kleine bestanden op SSD/netwerk |
| `/XD` / `/XF` | Sluit specifieke mappen of bestanden uit | Handig voor `Temp`, `Cache` of `.tmp`-bestanden |
| `/R:2 /W:5` | Maximaal 2 herpogingen met 5 seconden wachttijd | Voorkomt vastlopen (standaard is 1.000.000 pogingen) |
| `/LOG+:pad` / `/TEE` | Schrijft logbestand en toont uitvoer op scherm | Combineer met `/NP` om voortgangspercentages te verbergen |
| Exitcode `0` t/m `7` | Geen fout (0=gelijk, 1=gekopieerd, 2=extra, 4=mismatch) | Behandel `< 8` in scripts als geslaagd |
| Exitcode `8` of hoger | Kopieerfout (`8`) of fatale fout (`16`) | Laat script bij `>= 8` alarmeren of afbreken |

## Stappenplan en commando's

Voer bij een spiegelopdracht altijd eerst een proefrun uit met `/L`. Zo zie je exact welke bestanden worden gekopieerd of als `*EXTRA File` zouden worden verwijderd.

```cmd safe
:: Proefrun (dry-run) zonder wijzigingen op schijf
robocopy "D:\Projecten" "E:\Backup\Projecten" /MIR /L /XD "Temp" "node_modules" /XF "*.tmp" "*.bak" /R:2 /W:5 /NP /TEE /LOG:"C:\Logs\robocopy_test.log"
```

Als de lijst uit de proefrun klopt, verwijder je `/L` en voeg je `/MT:16` toe voor hogere doorvoersnelheid. Verwerk de exitcode in een batchscript altijd met `GEQ 8` in plaats van `NEQ 0`.

```cmd admin
:: Definitieve spiegelsynchronisatie met exitcode-controle in een batchscript
@echo off
robocopy "D:\Projecten" "E:\Backup\Projecten" /MIR /MT:16 /XD "Temp" "node_modules" /XF "*.tmp" "*.bak" /R:2 /W:5 /NP /TEE /LOG+:"C:\Logs\robocopy_prod.log"
if %ERRORLEVEL% GEQ 8 (
    echo [FOUT] Robocopy is mislukt met exitcode %ERRORLEVEL%.
    exit /b %ERRORLEVEL%
) else (
    echo [OK] Synchronisatie geslaagd met exitcode %ERRORLEVEL%.
    exit /b 0
)
```

## Voorbeeld

Onderstaande samenvatting toont de uitvoer van een geslaagde Robocopy-run waarbij bestanden zijn bijgewerkt en oude bestanden uit de doelmap zijn verwijderd (exitcode `3` = `1` gekopieerd + `2` extra verwijderd).

```text output
               Total    Copied   Skipped  Mismatch    FAILED    Extras
    Dirs :        42         3        39         0         0         1
   Files :       618        14       604         0         0         2
   Bytes :  412.50 m   18.40 m  394.10 m         0         0    1.15 m
   Times :   0:00:04   0:00:02                       0:00:00   0:00:01

   Ended : dinsdag 15 december 2026 09:14:22
[OK] Synchronisatie geslaagd met exitcode 3.
```

## Veelvoorkomende fouten

- **Bron- en doelmap omwisselen bij `/MIR`**: als de doelmap leeg is en je per ongeluk bron en doel omdraait, wist `/MIR` de volledige bronmap. Test altijd eerst met `/L`.
- **Controleren op `ERRORLEVEL 1` als fout**: geplande taken (Task Scheduler) en CI-scripts markeren code `1`, `2` of `3` onterecht als mislukt wanneer je niet expliciet op `< 8` controleert en afsluit met `exit /b 0`.
- **Afsluitende backslash voor een aanhalingsteken**: `"D:\Data\"` wordt door CMD als geëscapet aanhalingsteken gelezen, waardoor paden samenvloeien en Robocopy exitcode `16` geeft. Schrijf `"D:\Data"` zonder afsluitende backslash.
- **Geen `/R` en `/W` instellen**: bij één vergrendeld bestand blijft Robocopy standaard dagenlang hangen omdat de standaardwaarde `/R:1000000 /W:30` is.

## Controle achteraf

Controleer het logbestand op de regel `FAILED` en bevestig dat er geen foutregels (`ERROR`) in staan.

```cmd safe
:: Zoek naar foutmeldingen en de samenvatting in het Robocopy-logbestand
findstr /I /C:"ERROR" /C:"FAILED" "C:\Logs\robocopy_prod.log"
```

---
id: win-cmd-forfiles-oude-bestanden-opruimen
title: Oude bestanden vinden en veilig opruimen met forfiles
category: windows
subcategory: Opdrachtprompt
description: Zoek bestanden ouder dan een opgegeven aantal dagen op de Windows-opdrachtprompt met forfiles en verwerk of verwijder ze veilig via een dry-run.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD]
tags: [forfiles, opruimen, retentie, logbestanden, cmd, batch, schijfruimte, beheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [cmd-basiscommandos-naslag, win-cmd-robocopy-mirror-log-exitcodes, windows-cmd-findstr-logbestanden-doorzoeken]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Logmappen, tijdelijke exportbestanden en oude back-ups vullen op Windows-werkstations en servers geruisloos de schijf. Met het ingebouwde commando `forfiles` selecteer je bestanden op basis van hun wijzigingsdatum (bijvoorbeeld ouder dan 30 dagen) en voer je per bestand een actie uit, zoals archiveren of verwijderen. Omdat een foutief verwijdercommando direct dataverlies veroorzaakt, werk je altijd eerst met een veilige weergave (`echo`).

## Belangrijkste onderdelen en parameters

`forfiles` gebruikt specifieke schakelopties om het zoekbereik te bepalen en `@`-variabelen binnen het `/C`-commando om bestandsgegevens op te vragen.

| Onderdeel | Type | Functie |
| --- | --- | --- |
| `/P <pad>` | Optie | Startmap waarin gezocht wordt (standaard de huidige map) |
| `/S` | Optie | Doorzoekt ook alle onderliggende submappen recursief |
| `/M <masker>` | Optie | Filtert op bestandsnaam of extensie, bijv. `*.log` (standaard `*`) |
| `/D -<dagen>` | Optie | Selecteert bestanden laatst gewijzigd op of vóór `vandaag - dagen` |
| `/C "<cmd>"` | Optie | Commando dat voor elk gevonden item wordt uitgevoerd |
| `@path` / `@file` | Variabele | Volledig pad of alleen bestandsnaam, automatisch tussen aanhalingstekens |
| `@isdir` | Variabele | Geeft `TRUE` bij een map en `FALSE` bij een bestand |
| `@fdate` / `@fsize` | Variabele | Laatste wijzigingsdatum en bestandsgrootte in bytes |

## Stappenplan en commando's

Start altijd met een veilige inventarisatie (dry-run) om te zien welke `.log`-bestanden ouder zijn dan 30 dagen, inclusief datum en grootte.

```cmd safe
:: Dry-run: toon alle .log-bestanden ouder dan 30 dagen zonder ze te verwijderen
forfiles /P "C:\Logs\App" /S /M *.log /D -30 /C "cmd /c if @isdir==FALSE echo @fdate @fsize @path"
```

Pas nadat je hebt gecontroleerd dat de uitvoer alleen de bedoelde bestanden bevat, vervang je `echo` door `del /q` om ze daadwerkelijk op te ruimen.

```cmd admin
:: Verwijder definitief alle .log-bestanden ouder dan 30 dagen (alleen bestanden, geen mappen)
forfiles /P "C:\Logs\App" /S /M *.log /D -30 /C "cmd /c if @isdir==FALSE del /q @path"
```

Moet je bestanden op een netwerkshare (`UNC`-pad) opruimen? `forfiles` ondersteunt geen directe UNC-paden, maar met `pushd` koppel je tijdelijk een stationsletter.

```cmd safe
:: Netwerkshare tijdelijk koppelen en oude bestanden inventariseren
pushd \\fileserver\logs$
forfiles /S /M *.log /D -60 /C "cmd /c if @isdir==FALSE echo @fdate @path"
popd
```

## Voorbeeld

Hieronder zie je de uitvoer van de dry-run op een lokale logmap voordat de opschoning wordt uitgevoerd.

```text output
14-10-2026 248912 "C:\Logs\App\sync-2026-10-14.log"
15-10-2026 310455 "C:\Logs\App\sync-2026-10-15.log"
02-11-2026 198204 "C:\Logs\App\Archief\sync-2026-11-02.log"
```

## Veelvoorkomende fouten

- **`@isdir==FALSE` vergeten**: zonder deze controle probeert `forfiles` het verwijdercommando ook op oude mappen toe te passen, wat onbedoeld hele submappen kan leegmaken.
- **Direct een UNC-pad opgeven bij `/P`**: `forfiles /P \\server\share` geeft de foutmelding `ERROR: UNC paths (\\machine\share) are not supported`. Gebruik `pushd` en `popd`.
- **Geen overeenkomende bestanden geeft exitcode 1**: als er geen bestanden ouder dan N dagen bestaan, meldt `forfiles` `ERROR: No files found with the specified search criteria` met exitcode `1`. Vang dit op in geplande taken zodat de taak niet onterecht rood kleurt.
- **Dubbele aanhalingstekens verkeerd escapen in `/C`**: gebruik binnen `/C "..."` indien nodig `0x22` voor letterlijke aanhalingstekens, of vertrouw erop dat `@path` al automatisch aanhalingstekens bevat.

## Controle achteraf

Voer de dry-run nogmaals uit om te bevestigen dat er geen bestanden ouder dan de opgegeven retentietermijn meer aanwezig zijn.

```cmd safe
:: Verifieer dat er geen .log-bestanden ouder dan 30 dagen meer zijn
forfiles /P "C:\Logs\App" /S /M *.log /D -30 /C "cmd /c if @isdir==FALSE echo @path"
```

---
id: win-cmd-where-clip-tree-compact-tools
title: Ingebouwde Windows CLI-tools: where, clip, tree, compact en fc
category: windows
subcategory: Opdrachtprompt
description: Gebruik vijf onmisbare standaard Windows CLI-tools (where, clip, tree, compact en fc) voor snelle diagnose, bestandsvergelijking en schijfruimtebeheer.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD]
tags: [where, clip, tree, compact, fc, cmd, cli, ntfs-compressie, diagnostiek]
wp: [B1-K1-W3, B1-K1-W1]
related: [cmd-basiscommandos-naslag, windows-cmd-findstr-logbestanden-doorzoeken, win-cmd-curl-tar-ingebouwd-windows11]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een beheerde Windows-werkplek mag je vaak geen losse externe tools installeren, terwijl je toch snel wilt uitzoeken welke versie van een executable wordt gestart, een mappenstructuur wilt documenteren, twee configuratiebestanden wilt vergelijken of schijfruimte wilt besparen. Windows 10 en 11 bevatten vijf krachtige, vaak vergeten CLI-tools (`where`, `clip`, `tree`, `compact` en `fc`) die direct vanaf de opdrachtprompt werken.

## Belangrijkste onderdelen en parameters

Elke tool heeft een duidelijke, afgebakende taak en werkt uitstekend samen met pijplijnen (`|`) en omleidingen (`>`).

| Tool | Hoofdfunctie | Veelgebruikte schakelopties |
| --- | --- | --- |
| `where` | Zoekt uitvoerbare bestanden in `PATH` en huidige map | `/R <pad>` (recursief), `/T` (grootte, datum en tijd) |
| `clip` | Kopieert standaarduitvoer of bestand direct naar klembord | Geen opties nodig; gebruik via pipe (`\| clip`) of `< bestand` |
| `tree` | Toont een visuele boomstructuur van mappen en bestanden | `/F` (toon ook bestanden), `/A` (gebruik ASCII-tekens) |
| `compact` | Beheert NTFS-bestandscompressie en Compact OS | `/C` (comprimeren), `/U` (decomprimeren), `/S` (recursief), `/CompactOS:query` |
| `fc` | Vergelijkt twee bestanden op tekst- of byteniveau | `/N` (regelnummers), `/L` (ASCII-tekst), `/B` (binair), `/C` (case-insensitive) |

## Stappenplan en commando's

Gebruik `where` om PATH-conflicten op te sporen (bijvoorbeeld meerdere versies van Python, Git of OpenSSL) en stuur lange uitvoer met `clip` direct naar je klembord voor een ticket of e-mail.

```cmd safe
:: Controleer welke versie van python.exe of curl.exe als eerste wordt gevonden
where /T curl.exe

:: Kopieer volledige netwerkconfiguratie direct naar het Windows-klembord
ipconfig /all | clip
```

Documenteer een mappenstructuur leesbaar in een tekstbestand met `tree /F /A` en vergelijk twee versies van een configuratiebestand met `fc`.

```cmd safe
:: Exporteer mappen- en bestandsstructuur in schone ASCII-opmaak
tree "C:\Projecten\AppConfig" /F /A > "C:\Temp\structuur.txt"

:: Vergelijk twee configuratiebestanden met regelnummers
fc /N /L "C:\Projecten\app.old.ini" "C:\Projecten\app.new.ini"
```

Bespaar schijfruimte op mappen met veel tekst- of logbestanden via NTFS-compressie met `compact` en controleer de status van Compact OS.

```cmd admin
:: Comprimeer alle logbestanden in een map en submappen met NTFS-compressie
compact /C /S:"C:\Logs\Archief" *.log

:: Controleer of het Windows-besturingssysteem zelf gecomprimeerd is
compact /CompactOS:query
```

## Voorbeeld

Hieronder zie je de uitvoer van `where /T curl.exe` gevolgd door een bestandsvergelijking met `fc /N /L`.

```text output
     720896   12-11-2026      04:18:10  C:\Windows\System32\curl.exe

Comparing files C:\Projecten\app.old.ini and C:\PROJECTEN\APP.NEW.INI
***** C:\Projecten\app.old.ini
    4:  TimeoutSeconds=30
    5:  LogLevel=Info
***** C:\PROJECTEN\APP.NEW.INI
    4:  TimeoutSeconds=60
    5:  LogLevel=Warning
*****
```

## Veelvoorkomende fouten

- **`where` of `fc` zonder `.exe` uitvoeren in PowerShell**: in Windows PowerShell is `where` een alias voor `Where-Object` en `fc` een alias voor `Format-Custom`. Typ in PowerShell altijd `where.exe` en `fc.exe`.
- **`tree` zonder `/A` omleiden naar een tekstbestand**: zonder `/A` schrijft `tree` uitgebreide OEM-lijntekens die in Kladblok of ticketsystemen als vreemde symbolen verschijnen.
- **Al gecomprimeerde bestanden comprimeren met `compact`**: NTFS-compressie op `.zip`-, `.jpg`- of `.mp4`-bestanden levert vrijwel geen ruimtewinst op, maar kost wel extra CPU-belasting.
- **Vergeten dat `clip` het hele klembord overschrijft**: voorgaande inhoud op het klembord wordt zonder waarschuwing vervangen.

## Controle achteraf

Controleer de compressieratio van de gecomprimeerde logmap zonder nieuwe wijzigingen door te voeren.

```cmd safe
:: Toon de huidige compressiestatus en bespaarde ruimte
compact /Q /S:"C:\Logs\Archief"
```

---
id: win-cmd-tasklist-filters-modules-services
title: Processen, DLL-modules en services inspecteren met tasklist
category: windows
subcategory: Diagnostiek en Herstel
description: Analyseer actieve processen, gekoppelde Windows-services en geladen DLL-modules op de opdrachtprompt met tasklist /svc, /m en /fi.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD]
tags: [tasklist, processen, svchost, dll, modules, services, filters, diagnostiek, cmd]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-taskkill-stop-process-vastgelopen-apps, cmd-basiscommandos-naslag, win-cmd-openfiles-vergrendelde-bestanden]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-client traag wordt, een `svchost.exe`-proces veel geheugen verbruikt of een update mislukt omdat een DLL-bestand in gebruik is, geeft Taakbeheer niet altijd direct het volledige beeld via de opdrachtregel of een externe sessie. Met `tasklist` vraag je gericht processen, de bijbehorende Windows-services (`/SVC`) en geladen DLL-bestanden (`/M`) op, en filter je de uitvoer met `/FI`.

## Belangrijkste onderdelen en parameters

`tasklist` ondersteunt diverse weergavemodi en filteroperatoren (`eq`, `ne`, `gt`, `lt`, `ge`, `le`).

| Parameter | Functie | Voorbeeldgebruik |
| --- | --- | --- |
| `/SVC` | Toont welke Windows-services binnen elk proces draaien | Onmisbaar om `svchost.exe` per PID te herleiden |
| `/M [patroon]` | Toont geladen DLL-modules of zoekt processen met een specifieke DLL | `tasklist /M user32.dll` of `tasklist /M *ssl*` |
| `/V` | Uitgebreide uitvoer met gebruiker, CPU-tijd en venstertitel | Handig bij meerdere gebruikerssessies of vastgelopen apps |
| `/FI "<filter>"` | Filtert op status, geheugen, procesnaam, PID of service | `/FI "STATUS eq NOT RESPONDING"` of `/FI "MEMUSAGE gt 200000"` |
| `/FO <formaat>` | Bepaalt uitvoerformaat: `TABLE`, `LIST` of `CSV` | Combineer `/FO CSV /NH` voor verwerking in scripts |

## Stappenplan en commando's

Achterhaal eerst welke services in een specifiek `svchost.exe`-proces draaien, of zoek het PID dat hoort bij een bepaalde service zoals `Spooler` of `wuauserv`.

```cmd safe
:: Toon alle svchost.exe-processen met de gehoste Windows-services
tasklist /SVC /FI "IMAGENAME eq svchost.exe"

:: Zoek het proces dat de Print Spooler-service draait
tasklist /SVC /FI "SERVICES eq Spooler"
```

Controleer welke processen een specifiek DLL-bestand vasthouden (bijvoorbeeld bij een mislukte applicatie-update) of welke programma's niet meer reageren of veel geheugen verbruiken.

```cmd admin
:: Zoek alle processen die een specifieke DLL hebben geladen
tasklist /M "vcruntime140.dll"

:: Toon processen die niet reageren of meer dan 300 MB (300000 KB) geheugen gebruiken
tasklist /V /FI "STATUS eq NOT RESPONDING"
tasklist /FI "MEMUSAGE gt 300000" /FO TABLE
```

## Voorbeeld

De onderstaande uitvoer laat zien hoe `tasklist /SVC` direct duidelijk maakt welke services achter een PID van `svchost.exe` schuilgaan.

```text output
Image Name                     PID Services
========================= ======== ============================================
svchost.exe                   1248 BrokerInfrastructure, DcomLaunch, Power,
                                   SystemEventsBroker
svchost.exe                   1612 RpcEptMapper, RpcSs
svchost.exe                   2480 Dhcp, EventLog, lmhosts, Wcmsvc
svchost.exe                   3916 wuauserv
```

## Veelvoorkomende fouten

- **`/SVC`, `/M` en `/V` tegelijk combineren**: deze drie schakelopties sluiten elkaar uit. Combineer je ze in één commando, dan meldt `tasklist` een ongeldige syntaxis.
- **Zonder administratorrechten zoeken naar DLL-modules**: zonder verhoogde rechten kan `tasklist /M` de modules van systeemprocessen en processen van andere gebruikers niet uitlezen, waardoor de lijst onvolledig blijft.
- **Geheugen in MB in plaats van KB opgeven bij `MEMUSAGE`**: de filterwaarde van `MEMUSAGE` is altijd in kilobytes (`KB`). Voor 500 MB gebruik je dus `500000`, niet `500`.
- **Spaties in filterwaarden vergeten te citeren**: zet het volledige filter altijd tussen dubbele aanhalingstekens, zoals `/FI "STATUS eq NOT RESPONDING"`.

## Controle achteraf

Nadat je een vastgelopen proces of service hebt herstart (bijvoorbeeld met `taskkill` of `sc`), controleer je met `tasklist` of het proces weer schoon draait of is verdwenen.

```cmd safe
:: Controleer of een specifieke applicatie nog actief is en welk PID deze nu heeft
tasklist /V /FI "IMAGENAME eq spoolsv.exe"
```

---
id: win-cmd-net-share-session-file-beheer
title: Lokale shares, actieve sessies en bestanden beheren met net
category: windows
subcategory: Netwerk op de client
description: Bekijk en beheer lokale SMB-shares, verbonden clients en vergrendelde netwerkbestanden op de opdrachtprompt met net share, net session en net file.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD, SMB]
tags: [net-share, net-session, net-file, smb, netwerkshares, vergrendeling, cmd, bestandsbeheer]
wp: [B1-K1-W3, B1-K2-W2]
related: [netwerkshares-net-use-smbshare, win-cmd-openfiles-vergrendelde-bestanden, cmd-basiscommandos-naslag]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-werkstation of kleine bestandsserver mappen deelt via SMB, moet je snel kunnen zien welke shares actief zijn, welke netwerkgebruikers zijn verbonden en wie een bestand vergrendeld houdt. Met de klassieke `net`-subcommando's (`net share`, `net session` en `net file`) voer je deze inspecties en ingrepen direct uit vanaf een verhoogde opdrachtprompt, zonder de grafische module Computerbeheer (`fsmgmt.msc`) te openen.

## Belangrijkste onderdelen en parameters

De drie subcommando's richten zich elk op een andere laag van de lokale SMB-serverdienst (`LanmanServer`).

| Commando | Benodigde rechten | Functie |
| --- | --- | --- |
| `net share` | Standaardgebruiker (lezen) / Admin (wijzigen) | Toont, maakt of verwijdert lokale gedeelde mappen |
| `net share <naam>` | Standaardgebruiker | Toont details, pad, rechten en opmerking van één share |
| `net session` | Administrator | Toont actieve inkomende SMB-sessies vanaf andere pc's |
| `net session \\<host> /DELETE` | Administrator | Verbreekt geforceerd de SMB-sessie van één client |
| `net file` | Administrator | Toont alle via lokale shares geopende bestanden met ID en locks |
| `net file <ID> /CLOSE` | Administrator | Sluit een enkel vergrendeld netwerkbestand geforceerd |

## Stappenplan en commando's

Inventariseer eerst alle gedeelde mappen op het lokale systeem, inclusief de verborgen administratieve shares (`C$`, `ADMIN$`, `IPC$`).

```cmd safe
:: Toon alle lokale shares en vraag details van een specifieke share op
net share
net share Projecten
```

Open daarna een opdrachtprompt als administrator om te zien welke clients momenteel verbonden zijn en welke bestanden zij open hebben staan.

```cmd admin
:: Bekijk actieve inkomende SMB-sessies en geopende bestanden
net session
net file
```

Moet een vergrendeld bestand worden vrijgegeven omdat een gebruiker zijn werkstation heeft afgesloten of een applicatie is vastgelopen, sluit dan gericht alleen het betreffende bestands-ID.

```cmd admin
:: Sluit alleen bestand met ID 4812 zonder andere sessies te onderbreken
net file 4812 /CLOSE

:: Maak indien nodig een nieuwe share met leesrechten of verwijder een oude share
net share Export="D:\Export" /GRANT:Gebruikers,READ /REMARK:"Tijdelijke exportmap"
net share Export /DELETE
```

## Voorbeeld

Hieronder zie je een realistische uitvoer van `net session` en `net file` op een Windows-systeem met een gedeelde projectmap.

```text output
Computer               User name            Client Type       Opens Idle time
-------------------------------------------------------------------------------
\\192.168.10.42        M.DEVRIES                                  2 00:04:18
The command completed successfully.

ID         Path                                    User name            # Locks
-------------------------------------------------------------------------------
4812       D:\Projecten\Planning\rooster.xlsx      M.DEVRIES            1
4815       D:\Projecten\Planning\~rooster.xlsx     M.DEVRIES            0
The command completed successfully.
```

## Veelvoorkomende fouten

- **`System error 5 has occurred. Access is denied.`**: `net session` en `net file` vereisen altijd een verhoogde opdrachtprompt (Als administrator uitvoeren).
- **Bestand sluiten terwijl de gebruiker nog wijzigingen opslaat**: `net file <ID> /CLOSE` verbreekt de bestandshandle direct; niet-opgeslagen wijzigingen bij de gebruiker kunnen verloren gaan. Stem dit eerst af.
- **Lange padnamen worden afgekapt in `net file`**: bij diepe mappenstructuren kort `net file` het pad in. Gebruik in dat geval `openfiles /Query /V` of PowerShell `Get-SmbOpenFile` voor het volledige pad.
- **Vergeten NTFS-machtigingen te controleren**: `net share /GRANT` regelt alleen de share-rechten; de gebruiker heeft op de onderliggende map ook NTFS-lees- of schrijfrechten nodig.

## Controle achteraf

Controleer met `net file` en `net share` dat de bestandsvergrendeling is verdwenen of de gewijzigde share correct zichtbaar is.

```cmd admin
:: Bevestig dat het bestand niet langer vergrendeld is
net file
```

---
id: win-cmd-powercfg-guid-schema-beheren
title: Energiebeheerschema's en timers beheren met powercfg
category: windows
subcategory: Windows 11 Beheer
description: Wissel, dupliceer, hernoem en exporteer Windows-energiebeheerschema's met GUID's en pas beeldscherm- en slaapstandtimers aan via powercfg.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD, Powercfg]
tags: [powercfg, energiebeheer, guid, slaapstand, timers, beeldscherm, cmd, werkplekbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powercfg-batterij-slaapstand, cmd-basiscommandos-naslag, win-cmd-tasklist-filters-modules-services]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op werkstations in een vergaderruimte, kioskomgeving of beheeropstelling moeten beeldscherm- en slaapstandtimers vaak strak en herhaalbaar worden ingesteld. Via het klassieke Configuratiescherm kost dit meerdere klikken en op moderne Windows 11-laptops met Modern Standby (S0 Low Power Idle) zijn bovendien niet alle standaardschema's direct zichtbaar. Met `powercfg` beheer je energiebeheerschema's nauwkeurig via hun GUID, maak je maatwerkschema's aan en rol je ze uit via `.pow`-bestanden.

## Belangrijkste onderdelen en parameters

Elke energiebeheerregeling in Windows heeft een unieke GUID. De onderstaande opties en standaard-GUID's vormen de basis voor beheer vanaf de opdrachtregel.

| Optie of GUID | Betekenis | Toepassing |
| --- | --- | --- |
| `/LIST` (of `/L`) | Toont alle beschikbare schema's en GUID's | Actief schema is gemarkeerd met `*` |
| `/GETACTIVESCHEME` | Toont alleen de GUID en naam van het actieve schema | Handig voor controle in scripts |
| `/SETACTIVE <GUID>` | Activeert het opgegeven energiebeheerschema | Direct wisselen zonder herstart |
| `/DUPLICATESCHEME <GUID>` | Kopieert een bestaand schema naar een nieuwe GUID | Basis voor eigen bedrijfsschema of Ultimate Performance |
| `/CHANGENAME <GUID> "Naam"` | Wijzigt de weergavenaam en beschrijving van een schema | Duidelijke herkenning op de client |
| `/CHANGE <instelling> <min>` | Past timers aan (waarde in minuten; `0` = nooit) | `monitor-timeout-ac`, `standby-timeout-ac`, `standby-timeout-dc` |
| `/EXPORT` en `/IMPORT` | Slaat schema op als `.pow`-bestand of importeert het | Herhaalbare uitrol naar andere pc's |

## Stappenplan en commando's

Bekijk eerst welke energiebeheerschema's op het systeem staan en welk schema momenteel actief is.

```cmd safe
:: Toon alle energiebeheerschema's en het huidige actieve schema
powercfg /LIST
powercfg /GETACTIVESCHEME
```

Dupliceer het standaard Gebalanceerd-schema (`381b4222-f694-41f0-9685-ff5bb260df2e`), geef de nieuwe kopie een duidelijke naam en activeer deze. Vervang `<NIEUWE-GUID>` door de GUID die `powercfg /DUPLICATESCHEME` teruggeeft.

```cmd admin
:: Dupliceer Gebalanceerd naar een nieuw maatwerkschema
powercfg /DUPLICATESCHEME 381b4222-f694-41f0-9685-ff5bb260df2e

:: Hernoem en activeer het nieuwe schema (vul de teruggegeven GUID in)
powercfg /CHANGENAME <NIEUWE-GUID> "Werkplek Presentatie" "Scherm 30 min, nooit in slaapstand op netstroom"
powercfg /SETACTIVE <NIEUWE-GUID>
```

Pas vervolgens de timers voor netstroom (`-ac`) en batterij (`-dc`) aan op het actieve schema en exporteer het resultaat als back-up of voor uitrol.

```cmd admin
:: Scherm uit na 30 min op netstroom, 10 min op batterij; slaapstand uit op netstroom, 20 min op batterij
powercfg /CHANGE monitor-timeout-ac 30
powercfg /CHANGE monitor-timeout-dc 10
powercfg /CHANGE standby-timeout-ac 0
powercfg /CHANGE standby-timeout-dc 20

:: Exporteer het actieve schema naar een .pow-bestand
powercfg /EXPORT "C:\Temp\Werkplek-Presentatie.pow" <NIEUWE-GUID>
```

## Voorbeeld

Hieronder zie je de uitvoer van `powercfg /LIST` nadat het nieuwe maatwerkschema is aangemaakt en geactiveerd.

```text output
Existing Power Schemes (* Active)
-----------------------------------
Power Scheme GUID: 381b4222-f694-41f0-9685-ff5bb260df2e  (Balanced)
Power Scheme GUID: 7f4a21c0-9b34-4a8e-8f12-51e8d39a44b1  (Werkplek Presentatie) *
```

## Veelvoorkomende fouten

- **Hoge prestaties of Energiebesparing ontbreekt op moderne laptops**: systemen met Modern Standby (S0) tonen standaard alleen `Balanced`. Gebruik `powercfg /a` om te controleren of S0 actief is; pas bij voorkeur timers binnen een kopie van `Balanced` aan.
- **Minuten en seconden door elkaar halen**: `powercfg /CHANGE` verwacht altijd **minuten** (bijv. `15`), terwijl onderliggende `powercfg /SETACVALUEINDEX`-commando's in seconden rekenen.
- **Groepsbeleid overschrijft lokale wijzigingen**: als een domein-GPO of Intune-beleid het energiebeheerschema afdwingt, weigert `powercfg /SETACTIVE` de wissel of wordt deze bij de volgende beleidsvernieuwing teruggezet.
- **Verkeerde GUID meegeven bij `/DELETE`**: je kunt het momenteel actieve schema niet verwijderen; activeer eerst een ander schema voordat je `/DELETE <GUID>` uitvoert.

## Controle achteraf

Vraag de actieve instellingen voor beeldscherm en slaapstand op met `/QUERY` om te verifiëren dat de timers (in hexadecimale seconden) kloppen.

```cmd safe
:: Controleer actief schema en de ingestelde beeldscherm- en slaapstandwaarden
powercfg /GETACTIVESCHEME
powercfg /QUERY SCHEME_CURRENT SUB_VIDEO VIDEOIDLE
powercfg /QUERY SCHEME_CURRENT SUB_SLEEP STANDBYIDLE
```

---
id: win-cmd-openfiles-vergrendelde-bestanden
title: Lokaal en via netwerk geopende bestanden inspecteren met openfiles
category: windows
subcategory: Diagnostiek en Herstel
description: Spoor zowel via het netwerk als lokaal vergrendelde bestanden op met openfiles /Query en /Local, en verbreek netwerkvergrendelingen veilig.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD]
tags: [openfiles, vergrendelde-bestanden, file-locks, smb, diagnostiek, cmd, troubleshooting]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-cmd-net-share-session-file-beheer, win-cmd-tasklist-filters-modules-services, cmd-basiscommandos-naslag]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een bestand verwijderen, verplaatsen of hernoemen mislukt op Windows vaak met de melding dat het bestand in gebruik is door een ander proces of een netwerkgebruiker. Met de ingebouwde tool `openfiles` bekijk je niet alleen welke bestanden via lokale netwerkshares zijn geopend, maar kun je na het inschakelen van de lokale objectlijst ook achterhalen welk lokaal proces een bestand vergrendeld houdt.

## Belangrijkste onderdelen en parameters

`openfiles` werkt met drie hoofdmodi: opvragen (`/Query`), verbreken (`/Disconnect`) en het in- of uitschakelen van lokale tracking (`/Local`).

| Subcommando / optie | Functie | Belangrijke opmerking |
| --- | --- | --- |
| `/Query` | Toont geopende bestanden (netwerk, en lokaal indien ingeschakeld) | Vereist administratorrechten |
| `/Query /V` | Uitgebreide weergave inclusief volledig pad en openmodus | Voorkomt afgekorte paden |
| `/Query /FO CSV` | Exporteert lijst in CSV-formaat | Ideaal om te filteren met `findstr` |
| `/Local ON` / `OFF` | Schakelt `Maintain Objects List` in of uit voor lokale bestanden | Vereist een herstart van Windows |
| `/Disconnect /ID <id>` | Verbreekt een via het netwerk geopend bestand op ID | Werkt alleen voor netwerkhandles, niet voor lokale handles |
| `/Disconnect /A <user>` | Verbreekt alle netwerkbestanden van één gebruiker | Voorzichtig inzetten bij actieve gebruikers |

## Stappenplan en commando's

Controleer eerst zonder herstart welke bestanden via het netwerk (SMB) geopend zijn op het huidige systeem.

```cmd admin
:: Bekijk via het netwerk geopende bestanden in uitgebreide tabelvorm
openfiles /Query /V /FO TABLE

:: Filter direct op een specifieke bestandsnaam of map
openfiles /Query /V /FO CSV | findstr /I "factuur.xlsx"
```

Wil je een specifieke netwerkvergrendeling opheffen, gebruik dan het ID uit de uitvoer van `openfiles /Query`.

```cmd admin
:: Verbreek alleen het vergrendelde netwerkbestand met ID 20491
openfiles /Disconnect /ID 20491
```

Heb je een hardnekkige **lokale** bestandsvergrendeling en mag je geen externe tools (zoals Sysinternals Handle) installeren? Schakel dan tijdelijk lokale tracking in, herstart de computer, spoor het proces op en schakel de optie daarna weer uit.

```cmd admin
:: Controleer huidige status van lokale objecttracking en schakel in (herstart vereist)
openfiles /Local
openfiles /Local ON
```

Na het oplossen van het probleem schakel je `/Local` altijd weer uit om onnodige geheugen- en prestatiebelasting te voorkomen.

```cmd admin
:: Schakel lokale objecttracking weer uit (wordt actief na volgende herstart)
openfiles /Local OFF
```

## Voorbeeld

Hieronder zie je de uitvoer van `openfiles /Query` op een systeem waar zowel lokale tracking als een gedeelde map actief is.

```text output
Files Opened Locally:
---------------------
ID       Process Name         Open File (Path\executable)
======== ==================== =================================================
244      EXCEL.EXE            C:\Users\j.bakker\Documents\begroting-2026.xlsx
892      Acrobat.exe          C:\Users\j.bakker\Downloads\contract.pdf

Files Opened Remotely via local share points:
---------------------------------------------
ID       Accessed By          Type       Open File (Path\executable)
======== ==================== ========== ======================================
20491    K.JANSEN             Windows    D:\Shares\Financien\factuur.xlsx
```

## Veelvoorkomende fouten

- **`INFO: The system global flag 'maintain objects list' needs to be enabled`**: standaard toont `openfiles /Query` alleen netwerkbestanden. Voor lokale bestanden moet je eerst `openfiles /Local ON` uitvoeren én Windows herstarten.
- **Proberen een lokaal geopend bestand te verbreken met `/Disconnect`**: `openfiles /Disconnect` werkt uitsluitend op via het netwerk geopende bestanden. Voor een lokaal proces moet je de applicatie netjes sluiten of beëindigen met `taskkill`.
- **`/Local ON` permanent aan laten staan op productiesystemen**: de globale kernelvlag `Maintain Objects List` zorgt voor extra overhead bij bestandsbewerkingen. Schakel de optie na troubleshooting altijd uit met `openfiles /Local OFF`.
- **Commando zonder verhoogde rechten uitvoeren**: `openfiles` geeft dan `ERROR: Access is denied`.

## Controle achteraf

Controleer na het verbreken van een netwerkvergrendeling met `openfiles /Query` of het bestand vrij is en verifieer met `openfiles /Local` dat lokale tracking weer op uit staat.

```cmd admin
:: Controleer of het bestand vrij is en bekijk de status van lokale tracking
openfiles /Query /FO CSV | findstr /I "factuur.xlsx"
openfiles /Local
```

---
id: win-cmd-mountvol-volumes-guid-koppelen
title: Volumes, EFI-partities en Volume GUID's beheren met mountvol
category: windows
subcategory: Opslag en Bestanden
description: Koppel volumes zonder stationsletter of de EFI-systeempartitie met mountvol en beheer NTFS-mapkoppelingen via Volume GUID's op Windows.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, CMD, UEFI]
tags: [mountvol, volume-guid, efi, partities, opslag, stationsletter, ntfs, herstel]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-diskpart-schijfbeheer, cmd-basiscommandos-naslag, win-cmd-robocopy-mirror-log-exitcodes]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elk volume op een Windows-schijf heeft een stationsletter. Denk aan de verborgen EFI-systeempartitie (ESP) die je nodig hebt bij opstartherstel, een herstelpartitie of een dataschijf die je als submap op `C:\` wilt koppelen. Met het ingebouwde commando `mountvol` bekijk je alle Volume GUID's, koppel je een volume aan een stationsletter of lege NTFS-map en mount je op UEFI-systemen direct de EFI-partitie met één regel.

## Belangrijkste onderdelen en parameters

Elke partitie met een ondersteund bestandssysteem heeft een stabiele Volume GUID (`\\?\Volume{...}\`), onafhankelijk van eventuele wijzigingen in stationsletters.

| Parameter | Functie | Praktijktoepassing |
| --- | --- | --- |
| `mountvol` (zonder opties) | Toont alle beschikbare Volume GUID's en koppelpunten | Inventarisatie van gekoppelde en niet-gekoppelde volumes |
| `mountvol <letter>: /S` | Koppelt de EFI-systeempartitie aan de opgegeven letter | Snel toegang tot `\EFI\Microsoft\Boot` bij opstartherstel |
| `mountvol <pad> <GUID>` | Koppelt een volume aan een letter of lege NTFS-map | Extra opslag koppelen onder bijv. `C:\Mounts\Data` |
| `mountvol <pad> /D` | Verwijdert alleen het koppelpunt (letter of map) | Ontkoppelt veilig zonder data op het volume te wissen |
| `mountvol /R` | Verwijdert koppelingsinstellingen van verwijderde volumes | Opruimen na schijfwissel |
| `mountvol /N` / `/E` | Schakelt automatisch koppelen van nieuwe volumes uit of in | Handig op beheer- of forensische werkstations |

## Stappenplan en commando's

Start een verhoogde opdrachtprompt en vraag eerst alle volumes met hun GUID en huidige koppelpunten op.

```cmd admin
:: Toon alle Volume GUID's en huidige stationsletters of mapkoppelingen
mountvol
```

Moet je op een UEFI-systeem de EFI-systeempartitie inspecteren of opstartbestanden herstellen? Koppel de EFI-partitie dan tijdelijk aan een vrije letter zoals `S:` en ontkoppel deze direct na je werkzaamheden.

```cmd admin
:: Koppel de EFI-systeempartitie aan S:
mountvol S: /S

:: Controleer de inhoud van de bootmap op de EFI-partitie
dir S:\EFI\Microsoft\Boot

:: Ontkoppel S: zodra je klaar bent
mountvol S: /D
```

Wil je een extra dataschijf zonder stationsletter koppelen in een lege NTFS-map (mount point), maak dan eerst de lege map aan en koppel het volume via zijn GUID.

```cmd admin
:: Maak een lege doelmap aan en koppel het volume via zijn exacte Volume GUID
mkdir "C:\Mounts\Archief"
mountvol "C:\Mounts\Archief" \\?\Volume{8a2f4c10-6b2e-11f1-9c12-806e6f6e6963}\
```

## Voorbeeld

Hieronder zie je een deel van de uitvoer van `mountvol` met een systeemvolume (`C:\`), een gekoppelde dataschijf en een volume zonder stationsletter.

```text output
Possible values for VolumeName along with current mount points are:

    \\?\Volume{41d8a920-6b2e-11f1-9c12-806e6f6e6963}\
        *** NO MOUNT POINTS ***

    \\?\Volume{41d8a921-6b2e-11f1-9c12-806e6f6e6963}\
        C:\

    \\?\Volume{8a2f4c10-6b2e-11f1-9c12-806e6f6e6963}\
        C:\Mounts\Archief\
```

## Veelvoorkomende fouten

- **Koppelen aan een niet-lege map**: `mountvol` weigert een volume aan een map te koppelen als er al bestanden of submappen in staan (`The directory is not empty`). Maak altijd een volledig lege NTFS-map.
- **Afsluitende backslash vergeten bij de Volume GUID**: het volume moet exact eindigen op `\`, dus `\\?\Volume{...}\`. Zonder afsluitende backslash meldt `mountvol` dat de parameter ongeldig is.
- **`/P` verwarren met `/D`**: `/D` verwijdert alleen de stationsletter of mapkoppeling, terwijl `/P` het volume ook direct dismount en offline zet, wat actieve processen op dat volume afbreekt.
- **EFI-partitie gekoppeld laten na onderhoud**: laat `S:` nooit permanent gekoppeld na herstelwerk, zodat gebruikers of software niet per ongeluk opstartbestanden wijzigen.

## Controle achteraf

Voer `mountvol` opnieuw uit en controleer dat `S:` niet meer gekoppeld is of dat het nieuwe koppelpunt zichtbaar is onder de juiste Volume GUID.

```cmd admin
:: Verifieer de actuele koppelpunten en vrije ruimte op het gekoppelde pad
mountvol
dir "C:\Mounts\Archief"
```

---
id: win-cmd-certreq-csr-aanvragen-client
title: Een CSR aanmaken en certificaat installeren met certreq
category: windows
subcategory: Beveiliging en Endpoint
description: Genereer een Certificate Signing Request (CSR) met Subject Alternative Names via een .inf-bestand en installeer het ondertekende certificaat met certreq.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, CMD, PKI]
tags: [certreq, csr, pkcs10, certificaten, san, pki, tls, beveiliging, cmd]
wp: [B1-K1-W3, B1-K2-W2]
related: [certutil-certificaten-beheer-windows, cmd-basiscommandos-naslag, win-cmd-curl-tar-ingebouwd-windows11]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-client of interne dienst een TLS- of clientcertificaat nodig heeft van een interne Certificate Authority (AD CS) of een publieke CA, moet je eerst een Certificate Signing Request (CSR) genereren met een veilige privésleutel en geldige Subject Alternative Names (SAN). Met het ingebouwde Windows-commando `certreq` maak je reproduceerbare CSR's op basis van een `.inf`-bestand en koppel je het ondertekende certificaat achteraf direct aan de privésleutel in de Windows-certificaatopslag.

## Belangrijkste onderdelen en parameters

Een `certreq`-workflow bestaat uit een `.inf`-configuratiebestand en twee tot drie korte opdrachten.

| Onderdeel | Functie | Belangrijke instelling of optie |
| --- | --- | --- |
| `[NewRequest]` | Bepaalt onderwerp, sleutellengte en opslaglocatie | `KeyLength = 2048`, `MachineKeySet = TRUE`, `RequestType = PKCS10` |
| `[Extensions]` | Voegt SAN-waarden toe via OID `2.5.29.17` | `_continue_ = "dns=host.voorbeeld.local&"` |
| `certreq -new <inf> <req>` | Maakt privésleutel en genereert CSR-bestand | Slaat aanvraag op in de map `Certificate Enrollment Requests` |
| `certreq -submit <req> <cer>` | Dient CSR in bij een interne Windows Enterprise CA | Combineer met `-attrib "CertificateTemplate:WebServer"` |
| `certreq -accept <cer>` | Installeert certificaat en koppelt de privésleutel | Verplaatst certificaat naar `LocalMachine\My` (Persoonlijk) |

## Stappenplan en commando's

Maak eerst een configuratiebestand `C:\Temp\cert-aanvraag.inf` met de gewenste gegevens. Moderne browsers en Windows-clients vereisen altijd het `[Extensions]`-blok met SAN (`dns=`).

```ini
[Version]
Signature="$Windows NT$"

[NewRequest]
Subject = "CN=werkplek01.voorbeeld.local, O=Voorbeeld BV, L=Utrecht, C=NL"
KeySpec = 1
KeyLength = 2048
Exportable = FALSE
MachineKeySet = TRUE
SMIME = FALSE
PrivateKeyArchive = FALSE
UserProtected = FALSE
UseExistingKeySet = FALSE
ProviderName = "Microsoft Software Key Storage Provider"
ProviderType = 12
RequestType = PKCS10
KeyUsage = 0xa0
HashAlgorithm = SHA256

[Extensions]
2.5.29.17 = "{text}"
_continue_ = "dns=werkplek01.voorbeeld.local&"
_continue_ = "dns=werkplek01"
```

Genereer vervolgens de CSR vanuit een verhoogde opdrachtprompt. Verstuur het bestand `aanvraag.req` naar de CA (of dien het direct in bij een interne AD CS).

```cmd admin
:: Genereer de privésleutel en het CSR-bestand op basis van het .inf-bestand
certreq -new "C:\Temp\cert-aanvraag.inf" "C:\Temp\aanvraag.req"

:: Optioneel: direct indienen bij een interne Windows Enterprise CA
certreq -submit -attrib "CertificateTemplate:WebServer" "C:\Temp\aanvraag.req" "C:\Temp\certificaat.cer"
```

Zodra je het ondertekende certificaat (`certificaat.cer`) hebt ontvangen, voer je `certreq -accept` uit op **dezelfde machine** waar de CSR is gemaakt.

```cmd admin
:: Koppel het ondertekende certificaat aan de privésleutel in de computeropslag
certreq -accept "C:\Temp\certificaat.cer"
```

## Voorbeeld

Na het uitvoeren van `certreq -new` kun je de gegenereerde CSR direct inspecteren met `certutil -dump` om het onderwerp en de SAN-extensie te controleren.

```text output
Active Directory Enrollment Policy
  {00000000-0000-0000-0000-000000000000}
RequestId: 0
CSR succesvol geschreven naar C:\Temp\aanvraag.req.

Subject:
    CN=werkplek01.voorbeeld.local
    O=Voorbeeld BV
    L=Utrecht
    C=NL
Subject Alternative Name:
    DNS Name=werkplek01.voorbeeld.local
    DNS Name=werkplek01
```

## Veelvoorkomende fouten

- **`certreq -accept` uitvoeren op een andere machine**: de bijbehorende privésleutel staat uitsluitend op de computer waar `certreq -new` is gedraaid. Zonder die sleutel meldt `certreq` dat er geen bijbehorende aanvraag is gevonden.
- **Geen SAN (`2.5.29.17`) opnemen in het `.inf`-bestand**: moderne browsers negeren de `CN=`-waarde voor hostnaamvalidatie en geven een certificaatfout als de domeinnaam niet in de SAN-extensie staat.
- **Vergeten `&` tussen meerdere `_continue_`-regels**: bij meerdere DNS-namen in `[Extensions]` moet elke regel behalve de laatste eindigen op `&`, anders worden de namen aan elkaar geplakt.
- **Onjuiste sleutelopslag (`MachineKeySet = FALSE`)**: voor computerservices (zoals IIS of WinRM) moet `MachineKeySet = TRUE` zijn, anders komt het certificaat in de gebruikersopslag terecht.

## Controle achteraf

Controleer via PowerShell of `certutil` of het certificaat in `LocalMachine\My` staat én over een gekoppelde privésleutel (`HasPrivateKey = True`) beschikt.

```powershell safe
# Controleer het geïnstalleerde certificaat en de aanwezigheid van de privésleutel
Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.Subject -like "*werkplek01.voorbeeld.local*" } |
    Select-Object Subject, Thumbprint, NotAfter, HasPrivateKey
```

---
id: win-cmd-curl-tar-ingebouwd-windows11
title: Ingebouwde curl.exe en tar.exe (bsdtar) gebruiken op Windows
category: windows
subcategory: Opdrachtprompt
description: Download bestanden, test HTTP-endpoints en pak .zip- of .tar.gz-archieven in en uit met de standaard meegeleverde curl.exe en tar.exe op Windows 10 en 11.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD, curl, tar]
tags: [curl, tar, bsdtar, zip, targz, downloads, http, cmd, windows-11]
wp: [B1-K1-W3, B1-K1-W1]
related: [cmd-basiscommandos-naslag, win-cmd-where-clip-tree-compact-tools, win-cmd-certreq-csr-aanvragen-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor het downloaden van installatiebestanden, testen van webendpoints of uitpakken van archieven hoef je op Windows 10 (build 1803+) en Windows 11 geen 7-Zip of extra downloadtools meer te installeren. Zowel `curl.exe` als `tar.exe` (gebaseerd op `bsdtar`/`libarchive`) staan standaard in `C:\Windows\System32`. Daarmee verwerk je op de opdrachtprompt én in scripts moeiteloos HTTP-verzoeken, `.tar.gz`-archieven en zelfs gewone `.zip`-bestanden.

## Belangrijkste onderdelen en parameters

Onderstaande opties dekken het overgrote deel van de dagelijkse beheertaken met `curl.exe` en `tar.exe`.

| Tool | Optie | Functie |
| --- | --- | --- |
| `curl.exe` | `-L` | Volgt HTTP-redirects (301/302) automatisch |
| `curl.exe` | `-o <pad>` / `-O` | Slaat download op onder eigen bestandsnaam of originele naam |
| `curl.exe` | `-f -sS` | Geeft foutcode bij HTTP 4xx/5xx en toont alleen foutmeldingen |
| `curl.exe` | `-I` | Haalt alleen de HTTP-responseheaders op (snelle bereikbaarheidstest) |
| `tar.exe` | `-a -c -f <archief> <bron>` | Maakt archief; `-a` kiest formaat automatisch uit extensie (`.zip`, `.tar.gz`) |
| `tar.exe` | `-x -f <archief> -C <doel>` | Pakt `.zip`, `.tar` of `.tar.gz` uit in de opgegeven doelmap |
| `tar.exe` | `-t -f <archief>` | Toont de inhoud van een archief zonder uit te pakken |

## Stappenplan en commando's

Test eerst een HTTP-endpoint met `curl.exe -I` en download daarna een bestand met redirect-ondersteuning en foutafhandeling.

```cmd safe
:: Controleer alleen de HTTP-status en headers van een endpoint
curl.exe -I https://learn.microsoft.com

:: Download een bestand veilig, volg redirects en faal bij HTTP-fouten (bijv. 404)
curl.exe -f -sS -L -o "C:\Temp\release.zip" "https://example.org/downloads/release.zip"
```

Inspecteer de inhoud van het gedownloade `.zip`- of `.tar.gz`-archief met `tar.exe` voordat je het uitpakt in een schone doelmap.

```cmd safe
:: Bekijk de inhoud van een .zip-archief zonder uit te pakken
tar.exe -t -f "C:\Temp\release.zip"

:: Maak doelmap aan en pak het .zip-archief uit
mkdir "C:\Temp\ReleaseUitgepakt"
tar.exe -x -f "C:\Temp\release.zip" -C "C:\Temp\ReleaseUitgepakt"
```

Om een map in te pakken als `.zip` of `.tar.gz` gebruik je `-a` (`--auto-compress`), zodat `bsdtar` het juiste formaat direct uit de extensie afleidt.

```cmd safe
:: Pak een logmap in als .zip en als .tar.gz
tar.exe -a -c -f "C:\Temp\logs-export.zip" -C "C:\Logs" App
tar.exe -c -z -f "C:\Temp\logs-export.tar.gz" -C "C:\Logs" App
```

## Voorbeeld

Hieronder zie je de uitvoer van een headercheck met `curl.exe -I` en het bekijken van een `.zip`-archief met `tar.exe -t -f`.

```text output
HTTP/2 200
content-type: text/html; charset=utf-8
strict-transport-security: max-age=31536000; includeSubDomains
date: Tue, 15 Dec 2026 09:22:14 GMT

app/
app/config.json
app/service.exe
app/readme.txt
```

## Veelvoorkomende fouten

- **`curl` zonder `.exe` gebruiken in Windows PowerShell 5.1**: in PowerShell 5.1 is `curl` een alias voor `Invoke-WebRequest`, waardoor vlaggen zoals `-L` of `-o` direct foutmeldingen geven. Gebruik altijd `curl.exe`.
- **Vergeten `-C <doelmap>` eerst aan te maken**: `tar.exe` maakt de doelmap achter `-C` niet automatisch aan en geeft dan de foutmelding `could not chdir to ...`.
- **SSL-revocationfout achter een bedrijfsproxy**: als een strikte firewall CRL-controles blokkeert, meldt `curl.exe` `CRYPT_E_NO_REVOCATION_CHECK`. Los bij voorkeur de proxy- of CRL-toegang op; gebruik `--ssl-no-revoke` alleen tijdelijk tijdens diagnose.
- **Zonder `-L` downloaden van een redirect-URL**: zonder `-L` slaat `curl.exe` een klein HTML-redirectbestand op in plaats van het echte `.zip`-bestand, waarna `tar.exe` klaagt over een ongeldig archief.

## Controle achteraf

Controleer de bestandsgrootte van het gemaakte archief en verifieer de inhoud met `tar.exe -t -f`.

```cmd safe
:: Controleer grootte en inhoud van het gemaakte archief
dir "C:\Temp\logs-export.zip"
tar.exe -t -f "C:\Temp\logs-export.zip"
```
