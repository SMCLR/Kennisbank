---
id: win-adm-mmc-aangepaste-consoles-msc
title: Aangepaste MMC-beheerconsoles (.msc) bouwen voor servicedesk- en werkplekbeheerders
category: windows
subcategory: Windows 11 Beheer
description: Bouw een herbruikbare Microsoft Management Console (.msc) met gerichte snap-ins, gebruikersmodi en beveiligde snelkoppelingen voor servicedesk- en werkplekbeheer.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, MMC, PowerShell]
tags: [mmc, msc, snap-in, beheerconsole, servicedesk, werkplekbeheer, author-mode, user-mode, delegatie, windows-beheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-godmode-beheertools-msc-overzicht, win-adm-quick-launch-powershell-run-dialoog, win-adm-event-viewer-taken-koppelen-filter]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Servicedesk- en werkplekbeheerders openen dagelijks meerdere losse beheertools, zoals Services, Lokale gebruikers en groepen, Certificaten en Logboeken. Met de Microsoft Management Console (`mmc.exe`) bundel je precies de benodigde snap-ins in één aangepast `.msc`-bestand, eventueel direct gekoppeld aan een externe client of beheerserver. Door de console in een beperkte gebruikersmodus op te slaan, voorkom je dat collega's per ongeluk de structuur aanpassen of onbedoelde snap-ins toevoegen.

## Belangrijkste onderdelen en consolemodi

Een `.msc`-bestand is een XML-gebaseerde consoledefinitie die bepaalt welke snap-ins worden geladen en welke rechten de gebruiker binnen het MMC-venster heeft.

| Consolemodus | Wijzigen structuur | Nieuwe vensters openen | Typisch gebruik |
| --- | --- | --- | --- |
| Author mode | Ja | Ja | Ontwikkelen en onderhouden van de `.msc`-console |
| User mode - full access | Nee | Ja | Senior werkplekbeheerders die flexibel willen werken |
| User mode - limited access, multiple window | Nee | Alleen bestaande vensters | Servicedesk met meerdere overzichtsvensters tegelijk |
| User mode - limited access, single window | Nee | Nee (één vast venster) | Gedelegeerde taken met minimale afleiding |

Veelgebruikte snap-ins voor werkplekbeheer zijn **Services**, **Event Viewer**, **Certificates (Computer account)**, **Local Users and Groups**, **Device Manager** en **Task Scheduler**. Voor veel snap-ins kun je bij het toevoegen aanvinken dat het doelapparaat via de opdrachtregel mag worden overschreven.

## Stappenplan en commando's

1. Start een lege MMC-console in de bewerkingsmodus als administrator.
2. Kies **Bestand > Module toevoegen of verwijderen** (`Ctrl+M`), voeg de gewenste snap-ins toe (bijvoorbeeld *Services*, *Certificaten > Computeraccount* en *Logboeken*) en klik op **OK**.
3. Open **Bestand > Opties**, stel de **Consolemodus** in op *Gebruikersmodus - beperkte toegang, één venster* en vink **Wijzigingen in deze console niet opslaan** aan.
4. Sla de console op als bijvoorbeeld `C:\Beheer\Servicedesk-Werkplek.msc`.

Met de onderstaande commando's start je MMC in auteursmodus om een bestaande console aan te passen, open je een console op een externe werkplek of maak je een gestandaardiseerde bureaubladsnelkoppeling aan.

```cmd admin
:: Lege MMC-console openen om een nieuwe .msc te bouwen
mmc.exe

:: Bestaande .msc-console geforceerd openen in auteursmodus voor aanpassingen
mmc.exe /a "C:\Beheer\Servicedesk-Werkplek.msc"

:: Aangepaste console starten onder een apart beheeraccount
runas /user:CONTOSO\adm-werkplek "mmc.exe C:\Beheer\Servicedesk-Werkplek.msc"
```

Via PowerShell kun je een beheerconsole met bijbehorende snelkoppeling gestandaardiseerd uitrollen naar de map voor alle gebruikers of naar het profiel van de beheerder.

```powershell change admin
# Map voor beheerconsoles aanmaken en snelkoppeling op het bureaublad plaatsen
$beheerMap = "C:\Beheer"
New-Item -Path $beheerMap -ItemType Directory -Force | Out-Null

$wsh = New-Object -ComObject WScript.Shell
$shortcut = $wsh.CreateShortcut("$env:USERPROFILE\Desktop\Servicedesk Console.lnk")
$shortcut.TargetPath = "$env:SystemRoot\System32\mmc.exe"
$shortcut.Arguments = "`"$beheerMap\Servicedesk-Werkplek.msc`""
$shortcut.WorkingDirectory = $beheerMap
$shortcut.Description = "Gecombineerde MMC-console voor werkplekbeheer"
$shortcut.Save()
```

## Voorbeeld

Wanneer je een opgeslagen `.msc`-bestand controleert vanuit PowerShell, zie je direct de naam, grootte en of het bestand in XML-formaat geldig is opgebouwd.

```text output
Name                      Length LastWriteTime
----                      ------ -------------
Servicedesk-Werkplek.msc   48120 14-12-2026 10:18:42

ConsoleMode : UserModeLimitedSingleWindow
SnapIns     : Services, Event Viewer, Certificates (Local Computer)
```

## Veelvoorkomende fouten

- **Console niet meer kunnen bewerken na opslaan in User mode**: open het bestand altijd met de parameter `mmc.exe /a pad\naar\console.msc` om tijdelijk terug te keren naar Author mode.
- **Snap-ins ontbreken op Windows 11 Home**: bepaalde snap-ins zoals *Local Users and Groups* (`lusrmgr.msc`) en *Local Group Policy Editor* (`gpedit.msc`) zijn alleen beschikbaar op Windows 10/11 Pro, Enterprise of Education.
- **Verkeerde architectuur bij oudere snap-ins**: wanneer een verouderde 32-bits snap-in niet laadt, start de console dan expliciet met `mmc.exe /32`.
- **Geen beheerrechten bij het openen**: een `.msc`-bestand dat zonder verhoging wordt gestart, toont wel de console maar blokkeert wijzigingen in Services of Certificaten met *Access Denied*.

## Controle achteraf

Controleer of de `.msc`-console foutloos opent zonder schrijfmeldingen bij het sluiten en verifieer de aanwezigheid van de bestanden en snelkoppeling.

```powershell safe
# Controleren of het .msc-bestand en de snelkoppeling aanwezig zijn
Get-Item -Path "C:\Beheer\Servicedesk-Werkplek.msc", "$env:USERPROFILE\Desktop\Servicedesk Console.lnk" |
    Select-Object Name, Length, LastWriteTime
```

Sluit de console na het testen en controleer dat Windows niet vraagt om console-instellingen op te slaan; dat bevestigt dat de gebruikersmodus correct is vergrendeld.

---
id: win-adm-windows-terminal-json-settings
title: Windows Terminal settings.json aanpassen voor profielen, SSH en kleurenschema's
category: windows
subcategory: Windows 11 Beheer
description: Configureer Windows Terminal via settings.json om standaardprofielen, SSH-verbindingen, sessielogging en herkenbare kleurenschema's gestandaardiseerd in te richten.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows Terminal, PowerShell, OpenSSH]
tags: [windows-terminal, settings-json, profielen, ssh, kleurenschema, logging, start-transcript, wt, cli, beheerwerkplek]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-terminal-profielen-tabbladen-beheer, win-adm-quick-launch-powershell-run-dialoog, win-adm-windows-11-24h2-nieuwe-beheerfuncties]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Terminal is op Windows 11 de standaardomgeving voor PowerShell, Opdrachtprompt, WSL en SSH. Alle instellingen worden opgeslagen in één overzichtelijk JSON-bestand (`settings.json`). Door dit bestand gericht aan te passen kun je voor beheerders direct een standaardprofiel vastleggen, speciale SSH-profielen met herkenbare achtergrondkleuren toevoegen en sessies automatisch loggen via PowerShell-transcriptie of SSH-logging.

## Belangrijkste onderdelen in settings.json

Het configuratiebestand staat standaard in `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json`. Onderstaande sleutels worden het meest gebruikt in een beheeromgeving.

| JSON-sleutel | Niveau | Functie |
| --- | --- | --- |
| `defaultProfile` | Root | GUID van het profiel dat standaard opent bij nieuwe tabbladen |
| `copyOnSelect` | Root | Kopieert geselecteerde tekst direct naar het klembord |
| `profiles.defaults` | Profielen | Standaardinstellingen voor alle profielen (lettertype, `historySize`, startmap) |
| `profiles.list` | Profielen | Lijst met individuele profielen zoals PowerShell, CMD en SSH |
| `commandline` | Profiel | Uitvoerbaar commando en argumenten bij het starten van het profiel |
| `elevate` | Profiel | Start het profiel automatisch als administrator (`true` of `false`) |
| `colorScheme` | Profiel | Naam van het kleurenschema uit het `schemes`-blok |

## Stappenplan en commando's

Maak altijd eerst een back-up van `settings.json` voordat je het bestand bewerkt, zodat je bij een syntaxfout direct kunt terugvallen.

```powershell safe
# Pad naar settings.json lokaliseren en back-up maken
$wtSettings = Join-Path $env:LOCALAPPDATA "Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json"
Copy-Item -Path $wtSettings -Destination "$wtSettings.bak" -Force

# Huidige profielen en hun GUID's uitlezen
$json = Get-Content -Path $wtSettings -Raw | ConvertFrom-Json
$json.profiles.list | Select-Object name, guid, commandline
```

Voeg in `settings.json` een herkenbaar kleurenschema toe (bijvoorbeeld rood getint voor productie-SSH) en definieer profielen voor beheer met automatische sessielogging via `Start-Transcript` of `ssh -E`.

```ini
{
    "defaultProfile": "{574e775e-4f2a-5b96-ac1e-a2962a402336}",
    "copyOnSelect": true,
    "profiles": {
        "defaults": {
            "historySize": 15000,
            "startingDirectory": "C:\\Beheer",
            "font": {
                "face": "Cascadia Mono",
                "size": 10
            }
        },
        "list": [
            {
                "guid": "{2b1a8e41-4c22-4f9e-9c10-100000000001}",
                "name": "PowerShell Beheer (Met Log)",
                "commandline": "powershell.exe -NoExit -Command \"Start-Transcript -Path C:\\Logs\\PS-Sessie.log -Append\"",
                "elevate": true,
                "colorScheme": "Beheer Donker"
            },
            {
                "guid": "{2b1a8e41-4c22-4f9e-9c10-100000000002}",
                "name": "SSH Linux-Beheerserver",
                "commandline": "ssh.exe -E C:\\Logs\\ssh-beheer.log beheerder@srv-app01.intern",
                "colorScheme": "Productie Waarschuwing"
            }
        ]
    },
    "schemes": [
        {
            "name": "Productie Waarschuwing",
            "background": "#2A0F12",
            "foreground": "#F3F3F3"
        }
    ]
}
```

Open de configuratie desgewenst direct vanuit Windows Terminal met `Ctrl+Shift+,` of start een specifiek profiel via de opdrachtregel met `wt.exe`.

```cmd safe
:: Specifiek profiel direct starten in Windows Terminal
wt.exe -p "PowerShell Beheer (Met Log)"
```

## Voorbeeld

Na het uitlezen van het bijgewerkte configuratiebestand met PowerShell zie je de toegevoegde profielen en het ingestelde standaardprofiel.

```text output
name                         guid                                   elevate
----                         ----                                   -------
Windows PowerShell           {61c54bbd-c2c6-5271-96e7-009a87ff44bf}
PowerShell Beheer (Met Log)  {2b1a8e41-4c22-4f9e-9c10-100000000001}    True
SSH Linux-Beheerserver       {2b1a8e41-4c22-4f9e-9c10-100000000002}
```

## Veelvoorkomende fouten

- **Ongeldige JSON-syntaxis**: een vergeten komma of enkele backslash (`C:\Logs` in plaats van `C:\\Logs`) zorgt ervoor dat Windows Terminal een foutmelding geeft en terugvalt op standaardinstellingen.
- **Dubbele GUID's gebruiken**: elk profiel in `profiles.list` vereist een unieke GUID. Genereer nieuwe GUID's eenvoudig met `[guid]::NewGuid()` in PowerShell.
- **Logmap bestaat nog niet**: `Start-Transcript` en `ssh.exe -E` falen als `C:\Logs` niet bestaat. Maak de map vooraf aan met `New-Item -Path C:\Logs -ItemType Directory -Force`.
- **Verkeerde package-map op niet-Store installaties**: bij een unpackaged installatie van Windows Terminal staat `settings.json` in `%LOCALAPPDATA%\Microsoft\Windows Terminal\settings.json`.

## Controle achteraf

Valideer de JSON-structuur met PowerShell zodat je zeker weet dat Windows Terminal de configuratie zonder fouten inlaadt.

```powershell safe
# JSON-syntaxis van settings.json valideren
$wtSettings = Join-Path $env:LOCALAPPDATA "Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json"
$config = Get-Content -Path $wtSettings -Raw | ConvertFrom-Json
"Geldige JSON. Aantal profielen: $($config.profiles.list.Count)"
```

Open daarna een nieuw tabblad van elk aangepast profiel en controleer of het kleurenschema, de startmap en het logbestand in `C:\Logs` direct actief zijn.

---
id: win-adm-event-viewer-taken-koppelen-filter
title: Opgeslagen aangepaste weergaven en taaktriggers koppelen aan Windows-events
category: windows
subcategory: Diagnostiek en Herstel
description: Maak opgeslagen aangepaste weergaven in Windows Logboeken en koppel geautomatiseerde taaktriggers aan specifieke Event ID's met Task Scheduler en schtasks.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Event Viewer, Task Scheduler, PowerShell]
tags: [event-viewer, logboeken, custom-view, event-trigger, taakplanner, schtasks, get-winevent, xml-filter, monitoring, automatisering]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-eventvwr-aangepaste-weergave-filter-xml, windows-taakplanner-schtasks, win-adm-mmc-aangepaste-consoles-msc]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Windows Logboeken staan duizenden meldingen verspreid over verschillende kanalen. Met een **Aangepaste weergave (Custom View)** bundel je kritieke gebeurtenissen in één herbruikbaar filter dat je als XML kunt delen met collega's. Nog krachtiger wordt het wanneer je een **Taaktrigger op een event** koppelt: zodra een specifiek Event ID optreedt (zoals een onverwachte herstart of mislukte aanmelding), voert Windows automatisch een PowerShell-diagnosescript of meldingsactie uit.

## Belangrijkste onderdelen en parameters

Opgeslagen aangepaste weergaven staan als XML-bestanden in `C:\ProgramData\Microsoft\Event Viewer\Views`. Voor event-gestuurde taken gebruik je XPath-queries in Task Scheduler of `schtasks.exe`.

| Onderdeel | Waarde / Locatie | Functie |
| --- | --- | --- |
| Aangepaste weergave | `C:\ProgramData\Microsoft\Event Viewer\Views` | Opslaglocatie van herbruikbare XML-filters voor Logboeken |
| `/SC ONEVENT` | `schtasks /Create` | Stelt een taaktrigger in op basis van een Windows-logboekevent |
| `/EC` | Bijvoorbeeld `System` of `Security` | Geeft het logboekkanaal (Event Channel) op |
| `/MO` | XPath-query zoals `*[System[(EventID=41)]]` | Filtert op specifieke Event ID's, bronnen of niveaus |
| `Get-WinEvent -FilterXml` | PowerShell-cmdlet | Test dezelfde XML-query rechtstreeks vanuit PowerShell |

## Stappenplan en commando's

Test eerst het XML-filter in PowerShell met `Get-WinEvent` voordat je het opslaat als aangepaste weergave of koppelt aan een taaktrigger.

```powershell safe
# XML-filter testen op onverwachte herstarts (Event ID 41) en schijffouten (Event ID 7)
$filterXml = @"
<QueryList>
  <Query Id="0" Path="System">
    <Select Path="System">*[System[(Level=1 or Level=2) and (EventID=41 or EventID=7)]]</Select>
  </Query>
</QueryList>
"@

Get-WinEvent -FilterXml $filterXml -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, ProviderName, Message
```

Koppel vervolgens een geplande taak aan een specifiek event met `schtasks.exe`. In het voorbeeld wordt bij Event ID `41` (Kernel-Power onverwachte herstart) een lokaal logscript gestart onder het `SYSTEM`-account.

```cmd admin
:: Taak aanmaken die automatisch draait bij Kernel-Power Event ID 41 in het System-logboek
schtasks /Create /TN "Beheer\Log-Onverwachte-Herstart" ^
  /TR "powershell.exe -NoProfile -ExecutionPolicy Bypass -File C:\Beheer\Scripts\Collect-CrashInfo.ps1" ^
  /SC ONEVENT /EC System /MO "*[System[(EventID=41)]]" /RU SYSTEM /F
```

Wil je in de grafische interface een aangepaste weergave exporteren voor andere werkstations, open dan `eventvwr.msc`, klik met rechts op de aangepaste weergave en kies **Aangepaste weergave exporteren** om het XML-bestand op te slaan.

## Voorbeeld

Hieronder zie je de uitvoer bij het opvragen van de zojuist aangemaakte event-gestuurde taak via `schtasks /Query`.

```text output
TaskName:                             \Beheer\Log-Onverwachte-Herstart
Status:                               Ready
Schedule Type:                        On Event
Event Channel:                        System
Event Query:                          *[System[(EventID=41)]]
Task To Run:                          powershell.exe -NoProfile -ExecutionPolicy Bypass -File C:\Beheer\Scripts\Collect-CrashInfo.ps1
Run As User:                          SYSTEM
```

## Veelvoorkomende fouten

- **Foutieve XPath-syntaxis in `/MO`**: XPath is hoofdlettergevoelig (`EventID`, niet `eventid`). Test de query altijd eerst in `eventvwr.msc` op het tabblad *XML* of via `Get-WinEvent -FilterXml`.
- **Taak blijft in een lus draaien**: als het gekoppelde script zelf weer hetzelfde event genereert waarop de taak triggert, ontstaat een oneindige lus. Trigger nooit op generieke informatie-events zonder strakke filtervoorwaarden.
- **Script start niet door ExecutionPolicy of gebruikerscontext**: zonder `-ExecutionPolicy Bypass` en zonder `/RU SYSTEM` (of een dienstaccount met *Log on as a batch job*) faalt een PowerShell-taak wanneer niemand is aangemeld.
- **Beperkte rechten op het Security-logboek**: een taak die luistert naar events in het `Security`-kanaal vereist beheerrechten om aan te maken en toegang tot het beveiligingslog.

## Controle achteraf

Controleer de registratie van de taak in PowerShell en simuleer indien mogelijk een testevent (in een eigen testkanaal of met `Write-EventLog` voor het Application-log) om de werking te bevestigen.

```powershell safe
# Gekoppelde taak en laatste uitvoeringsresultaat controleren
Get-ScheduledTask -TaskPath "\Beheer\" -TaskName "Log-Onverwachte-Herstart" |
    Get-ScheduledTaskInfo | Select-Object TaskName, LastRunTime, LastTaskResult
```

Een `LastTaskResult` van `0` geeft aan dat het gekoppelde script zonder fouten is uitgevoerd.

---
id: win-adm-godmode-shell-commands-snelkoppelingen
title: Handige shell:-commando's en GodMode voor snel werkplekbeheer
category: windows
subcategory: Windows 11 Beheer
description: Gebruik Windows shell:-commando's zoals shell:startup, shell:appsfolder en de GodMode-map om direct verborgen systeemmappen en beheeropties te openen.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Windows Explorer, PowerShell]
tags: [shell-commands, shell-startup, shell-appsfolder, godmode, snelkoppelingen, verkenner, werkplekbeheer, clsid, known-folders, shortcuts]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-godmode-beheertools-msc-overzicht, win-adm-quick-launch-powershell-run-dialoog, win-adm-mmc-aangepaste-consoles-msc]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens het inrichten of oplossen van problemen op Windows 10/11-werkplekken moet je regelmatig bij diep geneste of verborgen mappen, zoals de opstartmap voor alle gebruikers, de lijst met geïnstalleerde UWP/Store-apps of het SendTo-menu. Met `shell:`-commando's in het dialoogvenster Uitvoeren (`Win+R`), de adresbalk van Verkenner of `explorer.exe` spring je zonder klikpaden direct naar de juiste systeemlocatie.

## Belangrijkste shell:-commando's

Windows koppelt `shell:`-aliassen aan geregistreerde Known Folders in het register onder `HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer\FolderDescriptions`.

| Commando | Doellocatie / Functie | Typisch beheerdoel |
| --- | --- | --- |
| `shell:startup` | Opstartmap van de huidige gebruiker | Controleren of toevoegen van gebruikerspecifieke autostart-items |
| `shell:common startup` | Opstartmap voor alle gebruikers (`ProgramData`) | Uitrollen of opschonen van systeemwijde opstartsnelkoppelingen |
| `shell:appsfolder` | Virtuele map met alle Win32- en Store-apps | Snelkoppelingen maken naar UWP/MSIX-apps zonder `.exe`-pad |
| `shell:programs` | Startmenu-programma's van huidige gebruiker | Opschonen van kapotte Startmenu-snelkoppelingen |
| `shell:common programs` | Startmenu-programma's voor alle gebruikers | Controleren van uitgerolde applicatiesnelkoppelingen |
| `shell:sendto` | Contextmenu *Kopiëren naar* | Eigen snelkoppelingen of scripts toevoegen aan het rechtermuismenu |
| `shell:administrative tools` | Map met Windows-systeembeheertools | Snel overzicht van lokale `.msc`- en `.lnk`-beheertools |
| `shell:Local AppData` | `%LOCALAPPDATA%` van de huidige gebruiker | Snel naar applicatiecaches zoals Teams, Edge of Windows Terminal |

## Stappenplan en commando's

Je kunt elk `shell:`-commando direct intypen na `Win+R`, of aanroepen via `explorer.exe` vanuit een script of terminal.

```cmd safe
:: Opstartmap van alle gebruikers direct openen in Verkenner
explorer.exe "shell:common startup"

:: Virtuele map met alle geïnstalleerde apps (inclusief Store-apps) openen
explorer.exe shell:appsfolder
```

Daarnaast kun je met de bekende CLSID van het Configuratiescherm een **GodMode-map** (Alle taken) aanmaken waarin meer dan 200 klassieke Windows-beheerinstellingen alfabetisch gegroepeerd staan.

```powershell change
# GodMode-map aanmaken op het bureaublad van de huidige gebruiker
$godModePad = Join-Path $env:USERPROFILE "Desktop\GodMode.{ED7BA470-8E54-465E-825C-99712043E01C}"
New-Item -Path $godModePad -ItemType Directory -Force | Out-Null

# Alle beschikbare shell:-namen rechtstreeks uit het register uitlezen
Get-ChildItem "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer\FolderDescriptions" |
    ForEach-Object { (Get-ItemProperty $_.PSPath).Name } |
    Sort-Object | Select-Object -First 25
```

## Voorbeeld

Het opvragen van de geregistreerde Known Folder-namen uit het register toont exact welke sleutelwoorden je achter `shell:` kunt gebruiken.

```text output
AccountPictures
AddNewProgramsFolder
Administrative Tools
AppDataDesktop
AppDataDocuments
AppDataFavorites
AppDataProgramData
Application Shortcuts
AppsFolder
AppUpdatesFolder
Cache
Camera Roll
Common Administrative Tools
Common Desktop
Common Documents
Common Programs
Common Start Menu
Common Startup
```

## Veelvoorkomende fouten

- **Aanhalingstekens vergeten bij spaties**: bij commando's met een spatie zoals `shell:common startup` moet je in CMD of PowerShell aanhalingstekens gebruiken (`explorer.exe "shell:common startup"`), anders opent Verkenner alleen de standaardmap.
- **Gebruikersmap verwarren met systeemmap**: `shell:startup` opent de map van de aangemelde gebruiker, niet die van alle gebruikers. Gebruik `shell:common startup` voor machinebrede opstartitems (beheerrechten vereist voor wijzigingen).
- **GodMode-CLSID verkeerd overtypen**: een ontbrekende accolade of punt zorgt voor een gewone lege map in plaats van de speciale systeemweergave.
- **Verwachten dat `shell:appsfolder` gewone bestanden bevat**: dit is een virtuele map; je kunt er geen losse `.exe`-bestanden uit kopiëren, maar wel via rechtsklikken een snelkoppeling op het bureaublad maken.

## Controle achteraf

Controleer via PowerShell welke opstartitems daadwerkelijk in beide opstartmappen aanwezig zijn, zodat je zeker weet dat je op de juiste locatie hebt gewerkt.

```powershell safe
# Inhoud van zowel persoonlijke als systeemwijde opstartmap controleren
$paden = @(
    "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup",
    "$env:ProgramData\Microsoft\Windows\Start Menu\Programs\StartUp"
)
Get-ChildItem -Path $paden -ErrorAction SilentlyContinue | Select-Object DirectoryName, Name, LastWriteTime
```

---
id: win-adm-windows-11-24h2-nieuwe-beheerfuncties
title: Belangrijke beheerfuncties in Windows 11 24H2 voor werkplekbeheerders
category: windows
subcategory: Windows 11 Beheer
description: Overzicht van nieuwe beheerfuncties in Windows 11 24H2, waaronder Sudo voor Windows, Energy Saver, Wi-Fi 7, Checkpoint Cumulative Updates en aangescherpte SMB-signing.
kind: concept
platform: Windows 11
difficulty: gemiddeld
tech: [Windows 11, PowerShell, SMB, Wi-Fi 7]
tags: [windows-11-24h2, sudo, energy-saver, wifi-7, checkpoint-updates, smb-signing, build-26100, beveiliging, werkplekbeheer, updatebeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-adm-windows-terminal-json-settings, win-adm-quick-launch-powershell-run-dialoog, win-adm-taalpakketten-lxp-powershell-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows 11 versie 24H2 (OS-build 26100) introduceert belangrijke wijzigingen voor werkplekbeheerders, zowel op het gebied van dagelijkse CLI-productiviteit als beveiliging en updatebeheer. Wie werkstations migreert naar 24H2 moet weten hoe functies zoals **Sudo voor Windows**, **Energy Saver**, **Wi-Fi 7**, **Checkpoint Cumulative Updates** en **verplichte SMB-signing** werken en hoe je hun status op de client controleert.

## Belangrijkste nieuwe functies in Windows 11 24H2

| Functie | Wat is er veranderd in 24H2? | Impact voor beheerders |
| --- | --- | --- |
| Sudo voor Windows (`sudo.exe`) | Verhoogde opdrachten direct uitvoeren vanuit een niet-verhoogde console | Sneller beheer in drie modi: `normal` (inline), `forceNewWindow` en `disableInput` |
| Energy Saver | Vervangt Battery Saver en werkt nu ook op desktops zonder accu | Centrale energiebesparing mogelijk via Intune/GPO voor zowel laptops als desktops |
| Wi-Fi 7 (802.11be) | Ondersteuning voor Multi-Link Operation (MLO) en 320 MHz-kanalen | Hogere doorvoer en lagere latentie mits driver en access point Wi-Fi 7 ondersteunen |
| Checkpoint Cumulative Updates | Cumulatieve updates bouwen voort op periodieke checkpoints | Kleinere maandelijkse downloads; bij offline servicing moeten checkpoint-pakketten op volgorde worden geïnstalleerd |
| SMB-signing en gasttoegang | SMB-signing standaard vereist; onveilige gastlogons standaard geblokkeerd | Oudere NAS-apparaten zonder SMB-signing weigeren verbinding zonder aanpassing |

## Stappenplan en commando's

Controleer eerst of de client daadwerkelijk op Windows 11 24H2 (build 26100 of hoger) draait en inspecteer de SMB- en Wi-Fi-configuratie.

```powershell safe
# Windows-versie en buildnummer controleren
Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion" |
    Select-Object ProductName, DisplayVersion, CurrentBuild, UBR

# SMB-clientbeveiliging controleren (signing en gasttoegang)
Get-SmbClientConfiguration | Select-Object RequireSecuritySignature, EnableInsecureGuestLogons
```

Controleer op een client met moderne draadloze hardware of de Wi-Fi-driver 802.11be (Wi-Fi 7) ondersteunt en configureer indien gewenst Sudo voor Windows (vereist beheerrechten).

```cmd admin
:: Ondersteunde radiotypen van de Wi-Fi-adapter controleren (zoek naar 802.11be)
netsh wlan show drivers

:: Sudo voor Windows inschakelen in inline-modus (alleen op beheerwerkplekken indien toegestaan)
sudo config --enable normal
```

Wanneer een oude interne netwerkshare (zoals een legacy NAS) tijdelijk geen SMB-signing ondersteunt, kun je dit in een gecontroleerde uitzonderingssituatie per client aanpassen, al heeft het inschakelen van SMB-signing op de server altijd de voorkeur.

```powershell change admin
# Alleen als tijdelijke uitzondering: SMB-signing op client niet afdwingen
Set-SmbClientConfiguration -RequireSecuritySignature $false -Force
```

## Voorbeeld

Hieronder zie je een voorbeeld van de versie- en SMB-controle op een standaard ingerichte Windows 11 24H2-werkplek.

```text output
ProductName    : Windows 10 Enterprise
DisplayVersion : 24H2
CurrentBuild   : 26100
UBR            : 2605

RequireSecuritySignature  : True
EnableInsecureGuestLogons : False
```

Merk op dat `ProductName` in het register om compatibiliteitsredenen nog `Windows 10` kan tonen; `CurrentBuild` (`26100`) en `DisplayVersion` (`24H2`) zijn leidend voor Windows 11 24H2.

## Veelvoorkomende fouten

- **Netwerkshares breken na upgrade naar 24H2**: door verplichte SMB-signing en geblokkeerde gastlogons mislukken verbindingen naar oude NAS-systemen met foutmeldingen over ongeldige aanmelding of beleid. Schakel bij voorkeur SMB-signing in op de NAS zelf.
- **Sudo werkt niet standaard**: Sudo voor Windows staat standaard uit en moet eerst worden ingeschakeld via *Instellingen > Systeem > Voor ontwikkelaars* of `sudo config --enable` (of via beleid).
- **Offline updates falen bij WIM-images**: bij Checkpoint Cumulative Updates moet het meest recente checkpoint-pakket aanwezig zijn voordat een nieuwere cumulatieve update met DISM wordt toegevoegd.
- **Verwachten dat Wi-Fi 7 werkt met oude drivers**: naast Windows 11 24H2 zijn een Wi-Fi 7-netwerkkaart (zoals Intel BE200) en bijgewerkte OEM-drivers noodzakelijk.

## Controle achteraf

Verifieer de actieve Sudo-status en de geïnstalleerde updates op het systeem om vast te stellen dat de 24H2-configuratie overeenkomt met het beheerbeleid.

```powershell safe
# Actieve Sudo-modus en recente Windows-updates opvragen
sudo config
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5 HotFixID, InstalledOn
```

---
id: win-adm-quick-launch-powershell-run-dialoog
title: Snelste Windows Win+R Run-commando's voor beheerders
category: windows
subcategory: Windows 11 Beheer
description: Overzicht van de snelste Win+R Run-commando's zoals ncpa.cpl, appwiz.cpl, lusrmgr.msc, certlm.msc en services.msc inclusief verhoogd starten en PowerShell-equivalenten.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Run-dialoog, PowerShell]
tags: [win-r, run-commando, ncpa-cpl, appwiz-cpl, lusrmgr-msc, certlm-msc, services-msc, cpl, msc, sneltoetsen]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-godmode-beheertools-msc-overzicht, win-adm-godmode-shell-commands-snelkoppelingen, win-adm-mmc-aangepaste-consoles-msc]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door menu's in Windows Instellingen en het Configuratiescherm klikken kost bij incidentafhandeling onnodig veel tijd, zeker via een trage remote-supportverbinding. Met het dialoogvenster Uitvoeren (`Win+R`) open je in één seconde direct de gewenste `.cpl`-applet, `.msc`-console of `ms-settings:`-pagina. Door `Ctrl+Shift+Enter` te gebruiken start je het commando direct met administratorrechten.

## Belangrijkste Win+R commando's voor beheerders

| Commando | Type | Opent direct | Veelgebruikte situatie |
| --- | --- | --- | --- |
| `ncpa.cpl` | Control Panel | Netwerkverbindingen (adapters) | IPv4/DNS-instellingen, VPN-adapters en netwerkkaart resetten |
| `appwiz.cpl` | Control Panel | Programma's en onderdelen | Klassieke applicaties verwijderen of Windows-onderdelen aanpassen |
| `sysdm.cpl` | Control Panel | Systeemeigenschappen | Computernaam, domeinlidmaatschap en omgevingsvariabelen |
| `lusrmgr.msc` | MMC-console | Lokale gebruikers en groepen | Lokale beheerdersgroep (`Administrators`) beheren |
| `certlm.msc` | MMC-console | Certificaten (Lokale computer) | Machinecertificaten, VPN/802.1X-certificaten en vertrouwde CA's |
| `certmgr.msc` | MMC-console | Certificaten (Huidige gebruiker) | Persoonlijke gebruikers- en S/MIME-certificaten |
| `services.msc` | MMC-console | Services | Windows-services herstarten en opstarttype controleren |
| `eventvwr.msc` | MMC-console | Logboeken (Event Viewer) | Systeem-, toepassings- en beveiligingsfouten analyseren |
| `devmgmt.msc` | MMC-console | Apparaatbeheer | Drivers, gele uitroeptekens en hardware-ID's controleren |
| `diskmgmt.msc` | MMC-console | Schijfbeheer | Partities, schijfletters en niet-toegewezen ruimte beheren |
| `msinfo32` | Diagnostiek | Systeeminformatie | BIOS-versie, Secure Boot-status, modelnummer en hardwareoverzicht |
| `ms-settings:windowsupdate` | URI-schema | Windows Update-instellingen | Updates forceren en updategeschiedenis inzien |

## Stappenplan en commando's

1. Druk op `Win+R` om het dialoogvenster **Uitvoeren** te openen.
2. Typ het gewenste commando (bijvoorbeeld `certlm.msc` of `ncpa.cpl`).
3. Druk op `Enter` voor normaal starten, of op `Ctrl+Shift+Enter` om het venster direct als administrator te starten.

Alle Run-commando's werken ook direct vanuit PowerShell of CMD. Met `Start-Process` kun je ze bovendien verhoogd starten zonder het dialoogvenster te gebruiken.

```powershell safe
# Netwerkadapters en apparaatbeheer openen vanuit PowerShell
Start-Process ncpa.cpl
Start-Process devmgmt.msc

# Systeeminformatie exporteren naar een tekstbestand voor een incidentticket
Start-Process msinfo32.exe -ArgumentList "/report `"C:\Temp\systeeminfo.txt`"" -Wait
```

Om een beheerconsole vanuit een gewone PowerShell-sessie direct met verhoogde rechten te starten, gebruik je `-Verb RunAs`.

```powershell change admin
# Certificaten voor lokale computer verhoogd openen
Start-Process mmc.exe -ArgumentList "certlm.msc" -Verb RunAs

# Windows Update-pagina openen via ms-settings URI
Start-Process "ms-settings:windowsupdate"
```

## Voorbeeld

Je kunt in PowerShell eenvoudig controleren welke `.msc`- en `.cpl`-bestanden in `C:\Windows\System32` beschikbaar zijn op het betreffende werkstation.

```text output
Name            Length LastWriteTime
----            ------ -------------
appwiz.cpl       74240 01-04-2024 08:12:10
ncpa.cpl        120832 01-04-2024 08:12:14
sysdm.cpl       261632 01-04-2024 08:12:18
certlm.msc       59214 01-04-2024 08:11:55
lusrmgr.msc      52488 01-04-2024 08:11:58
services.msc    138240 01-04-2024 08:12:02
```

## Veelvoorkomende fouten

- **`certmgr.msc` en `certlm.msc` door elkaar halen**: `certmgr.msc` toont alleen de gebruikerscertificaten; voor computercertificaten (zoals Wi-Fi/802.1X of VPN) heb je altijd `certlm.msc` nodig.
- **`lusrmgr.msc` start met een foutmelding op Windows Home**: op Windows 10/11 Home is deze snap-in niet ondersteund; gebruik daar de opdrachten in PowerShell of *Instellingen > Accounts*.
- **Vergeten met `Ctrl+Shift+Enter` te starten**: bij `services.msc` of `diskmgmt.msc` krijg je zonder verhoging een alleen-lezen weergave wanneer je bent aangemeld als standaardgebruiker.
- **Typefout in `ms-settings:` URI**: zonder dubbele punt of met een spatie opent Windows een zoekvenster in plaats van de instellingenpagina.

## Controle achteraf

Controleer via PowerShell of de gewenste systeemapplets aanwezig zijn in `System32` en of een eventueel gegenereerd `msinfo32`-rapport compleet is.

```powershell safe
# Aanwezigheid van veelgebruikte beheerbestanden controleren
Get-ChildItem "$env:SystemRoot\System32" -Include "ncpa.cpl","appwiz.cpl","lusrmgr.msc","certlm.msc","services.msc" -Recurse -Depth 0 |
    Select-Object Name, Length
```

---
id: win-adm-systeemherstel-schaduwkopie-cli
title: Systeemherstelpunten aanmaken en terugzetten met Checkpoint-Computer en rstrui.exe
category: windows
subcategory: Diagnostiek en Herstel
description: Beheer Windows Systeemherstel en Volume Shadow Copy via de opdrachtregel met Enable-ComputerRestore, Checkpoint-Computer, vssadmin en rstrui.exe.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, VSS]
tags: [systeemherstel, checkpoint-computer, rstrui, restore-computer, vssadmin, schaduwkopie, shadowstorage, herstelpunt, terugzetten, herstel]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-systeemherstel-herstelpunt, win-adm-windows-backup-cloud-vs-lokaal, windows-backup-status-controleren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je ingrijpende driverupdates, registerwijzigingen of applicatie-installaties uitvoert op een Windows-client, is een lokaal systeemherstelpunt een snelle vangnetmaatregel. Systeemherstel maakt gebruik van Volume Shadow Copy Service (VSS) om systeembestanden, drivers en het register vast te leggen zonder persoonlijke gebruikersbestanden te overschrijven. Via PowerShell en `vssadmin` automatiseer je het inschakelen, aanmaken en beheren van herstelpunten.

## Belangrijkste cmdlets en commando's

| Commando | Functie | Beheerrechten |
| --- | --- | --- |
| `Enable-ComputerRestore -Drive "C:\"` | Schakelt Systeembeveiliging in op het systeemstation | Ja |
| `Checkpoint-Computer` | Maakt direct een nieuw systeemherstelpunt aan | Ja |
| `Get-ComputerRestorePoint` | Toont alle beschikbare herstelpunten met volgnummer | Ja |
| `Restore-Computer -RestorePoint <nr>` | Start herstel naar het gekozen volgnummer (herstart vereist) | Ja |
| `rstrui.exe` | Opent de grafische wizard voor Systeemherstel | Ja |
| `vssadmin list shadowstorage` | Toont het gereserveerde schijfquotum voor schaduwkopieën | Ja |

## Stappenplan en commando's

Controleer eerst of Systeembeveiliging op `C:\` is ingeschakeld en hoeveel opslagruimte VSS mag gebruiken. Op veel moderne Windows 11-installaties staat Systeembeveiliging standaard uit.

```powershell change admin
# Systeemherstel inschakelen op station C:
Enable-ComputerRestore -Drive "C:\"

# Nieuw herstelpunt aanmaken vóór een wijziging
Checkpoint-Computer -Description "Voor-Driverupdate-Dockingstation" -RestorePointType "MODIFY_SETTINGS"

# Beschikbare herstelpunten bekijken
Get-ComputerRestorePoint | Select-Object SequenceNumber, CreationTime, Description, RestorePointType
```

Controleer of pas het schijfquotum voor schaduwkopieën aan met `vssadmin`, en start indien nodig een terugzetactie via `rstrui.exe` of PowerShell.

```cmd admin
:: Huidige schijfopslag voor schaduwkopieën controleren
vssadmin list shadowstorage /for=C:

:: Maximaal 10% van station C: reserveren voor schaduwkopieën en herstelpunten
vssadmin resize shadowstorage /for=C: /on=C: /maxsize=10%

:: Grafische wizard Systeemherstel starten
rstrui.exe
```

Als een wijziging mislukt en je vanuit PowerShell direct wilt terugkeren naar bijvoorbeeld volgnummer `14`, gebruik je `Restore-Computer`. Let op: het werkstation start hierna direct opnieuw op.

```powershell change admin
# Systeem terugzetten naar herstelpunt met SequenceNumber 14 (start pc opnieuw op)
Restore-Computer -RestorePoint 14
```

## Voorbeeld

Hieronder zie je de uitvoer van `Get-ComputerRestorePoint` en `vssadmin list shadowstorage` na het aanmaken van een herstelpunt.

```text output
SequenceNumber CreationTime          Description                      RestorePointType
-------------- ------------          -----------                      ----------------
            14 20261214091522.000000 Voor-Driverupdate-Dockingstation               12

Shadow Copy Storage association
   For volume: (C:)\\?\Volume{8a4f1c20-0000-0000-0000-100000000000}\
   Shadow Copy Storage volume: (C:)\\?\Volume{8a4f1c20-0000-0000-0000-100000000000}\
   Used Shadow Copy Storage space: 1.42 GB (0%)
   Allocated Shadow Copy Storage space: 2.15 GB (0%)
   Maximum Shadow Copy Storage space: 47.61 GB (10%)
```

## Veelvoorkomende fouten

- **24-uurs limiet van `Checkpoint-Computer`**: Windows voorkomt standaard dat binnen 24 uur een tweede herstelpunt wordt aangemaakt en geeft dan een waarschuwing. Voor test- of onderhoudsscenario's kun je de DWORD-waarde `SystemRestorePointCreationFrequency` onder `HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\SystemRestore` tijdelijk op `0` zetten.
- **Te weinig gereserveerde VSS-ruimte**: wanneer `Maximum Shadow Copy Storage space` op 1% of enkele honderden MB staat, worden oude herstelpunten direct gewist bij de eerste Windows Update.
- **Systeemherstel verwarren met bestandsback-up**: Systeemherstel herstelt geen verwijderde documenten in `Documents` of `Desktop`; gebruik daarvoor OneDrive of een aparte back-up.
- **Antivirus blokkeert `rstrui.exe`**: sommige endpoint-beveiligingsoplossingen beschermen hun eigen services tegen wijziging, waardoor een herstelactie kan mislukken. Voer herstel in dat geval uit vanuit Veilige modus of Windows RE.

## Controle achteraf

Controleer na het aanmaken of terugzetten de status van de laatste herstelactie in PowerShell en verifieer dat het nieuwe herstelpunt zichtbaar blijft.

```powershell safe
# Laatste herstelstatus en aanwezige herstelpunten verifiëren
Get-ComputerRestorePoint | Sort-Object SequenceNumber -Descending | Select-Object -First 3 SequenceNumber, Description
```

---
id: win-adm-windows-backup-cloud-vs-lokaal
title: Verschil tussen Windows Backup, Bestandsgeschiedenis en volledige systeemimages
category: windows
subcategory: Opslag en Bestanden
description: Vergelijk Windows Backup (OneDrive en instellingen), Bestandsgeschiedenis (File History) en volledige systeemimages (wbadmin) om de juiste back-upstrategie per werkplek te kiezen.
kind: concept
platform: Windows 10/11
difficulty: beginner
tech: [Windows, OneDrive, File History, wbadmin]
tags: [windows-backup, onedrive, bestandsgeschiedenis, file-history, systeemimage, wbadmin, sdclt, disaster-recovery, kfm, backup-strategie]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-backup-status-controleren, windows-file-history-herstel, win-adm-systeemherstel-schaduwkopie-cli]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Windows 10 en Windows 11 bestaan meerdere ingebouwde back-upmechanismen met vergelijkbare namen, wat vaak tot verwarring leidt bij gebruikers en beginnende beheerders. **Windows Backup** synchroniseert gebruikersmappen en instellingen naar de cloud, **Bestandsgeschiedenis** bewaart lokale bestandsversies op een externe schijf of NAS, en een **volledige systeemimage** maakt een bare-metal kopie van hele schijfpartities. Door de verschillen scherp te kennen kies je de juiste methode per werkplekscenario.

## Vergelijking van de drie Windows-back-upmethoden

| Kenmerk | Windows Backup (Cloud) | Bestandsgeschiedenis (File History) | Volledige systeemimage (`wbadmin` / `sdclt`) |
| --- | --- | --- | --- |
| Doelopslag | OneDrive + Microsoft-account / Entra ID | Externe USB-schijf of netwerkshare (SMB) | Externe schijf of netwerkshare (VHDX-image) |
| Wat wordt geback-upt? | Desktop, Documents, Pictures, Windows-instellingen, applijst | Versies van bestanden in gebruikersbibliotheken | Complete partities (OS, programma's, register en data) |
| Bare-metal herstel | Nee (herstel via Autopilot/herinstallatie + sync) | Nee (alleen persoonlijke bestanden) | Ja (volledige machine herstellen via Windows RE) |
| Versiebeheer | Ja (OneDrive-versiegeschiedenis en prullenbak) | Ja (meerdere tijdstippen per bestand) | Beperkt (per volledige image-snapshot) |
| Best geschikt voor | Moderne Intune/Entra ID-werkplekken | Stand-alone werkstations zonder cloudopslag | Productie-pc's met complexe lokale legacy-software |

## Stappenplan en commando's

Controleer op een Windows-werkplek welke van deze drie mechanismen daadwerkelijk actief zijn. Begin met het controleren van OneDrive Known Folder Move (mapomleiding) en de geplande taken voor Bestandsgeschiedenis.

```powershell safe
# Controleren of Desktop en Documents naar OneDrive zijn omgeleid
Get-ItemProperty "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders" |
    Select-Object Desktop, Personal, "My Pictures"

# Status van de geplande taak voor Bestandsgeschiedenis controleren
Get-ScheduledTask -TaskPath "\Microsoft\Windows\FileHistory\" -ErrorAction SilentlyContinue |
    Select-Object TaskName, State
```

Voor een volledige systeemimage op een werkstation met lokale legacy-applicaties gebruik je `wbadmin` vanuit een verhoogde opdrachtprompt (of het klassieke *Back-up en herstel (Windows 7)* via `sdclt.exe`).

```cmd admin
:: Bestaande systeemimage-back-ups opvragen
wbadmin get versions

:: Eenmalige volledige systeemimage maken naar externe schijf E:
wbadmin start backup -backupTarget:E: -include:C: -allCritical -quiet
```

## Voorbeeld

Hieronder zie je de uitvoer op een zakelijke werkplek waar OneDrive Known Folder Move actief is en een eenmalige lokale systeemimage is gecontroleerd.

```text output
Desktop     : C:\Users\m.deboer\OneDrive - Contoso\Desktop
Personal    : C:\Users\m.deboer\OneDrive - Contoso\Documents
My Pictures : C:\Users\m.deboer\OneDrive - Contoso\Pictures

wbadmin 1.0 - Backup command-line tool
Backup time: 14-12-2026 08:30
Backup target: Fixed Disk labeled BACKUP-USB(E:)
Version identifier: 12/14/2026-07:30
Can recover: Volume(s), File(s), Application(s), Bare Metal Recovery, System State
```

## Veelvoorkomende fouten

- **Denken dat OneDrive een volledige systeemback-up is**: Windows Backup via OneDrive bewaart geen lokaal geïnstalleerde Win32-programma's, licentiesleutels of mappen buiten het gebruikersprofiel (zoals `C:\Data`).
- **OneDrive-synchronisatie verwarren met offline back-up**: bestanden die lokaal door ransomware worden versleuteld worden gesynchroniseerd naar OneDrive; voor herstel vertrouw je dan op OneDrive-versiegeschiedenis of *Bestanden herstellen*.
- **Systeemimage op dezelfde fysieke schijf plaatsen**: `wbadmin` weigert het bronvolume als doel te gebruiken; een systeemimage hoort altijd op een aparte fysieke schijf of netwerkshare.
- **Vergeten dat systeemimages door Microsoft als verouderd zijn gemarkeerd**: voor moderne zakelijke omgevingen heeft een combinatie van Intune/Autopilot + OneDrive KFM + professionele back-upsoftware de voorkeur boven `sdclt.exe`.

## Controle achteraf

Controleer na het inrichten van een back-upmethode of de meest recente taak zonder fouten is voltooid en test periodiek een proefherstel van een enkel bestand.

```cmd admin
:: Status van een lopende of laatst afgeronde wbadmin-taak controleren
wbadmin get status
```

---
id: win-adm-taalpakketten-lxp-powershell-client
title: Windows-weergavetaal en taalpakketten beheren met Install-Language en Set-WinUILanguageOverride
category: windows
subcategory: Windows 11 Beheer
description: Installeer taalpakketten (LXP), wijzig de weergavetaal en kopieer taalinstellingen naar het welkomstscherm en nieuwe gebruikers met PowerShell op Windows 11.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, LanguagePackManagement]
tags: [taalpakket, lxp, install-language, set-winuilanguageoverride, set-systempreferreduilanguage, weergavetaal, international, nl-nl, en-us, werkplekbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-toetsenbordindeling-taal-wisselen, win-adm-timezone-tzutil-regio-instellingen, win-adm-windows-11-24h2-nieuwe-beheerfuncties]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In internationale organisaties worden Windows-images vaak in het Engels (`en-US`) uitgerold, waarna medewerkers in Nederland of andere vestigingen een Nederlandse weergavetaal (`nl-NL`) en spellingscontrole nodig hebben. Sinds Windows 11 en Windows 10 22H2 biedt de ingebouwde PowerShell-module `LanguagePackManagement` samen met de module `International` een volledig scriptbare manier om taalpakketten (Language Experience Packs) te installeren, als standaard in te stellen en door te voeren naar het aanmeldscherm.

## Belangrijkste cmdlets voor taalbeheer

| Cmdlet | Module | Functie |
| --- | --- | --- |
| `Get-InstalledLanguage` | `LanguagePackManagement` | Toont alle geïnstalleerde taalpakketten en bijbehorende functies |
| `Install-Language -Language nl-NL` | `LanguagePackManagement` | Downloadt en installeert taalpakket plus basisonderdelen (FOD's) |
| `Set-SystemPreferredUILanguage` | `LanguagePackManagement` | Stelt de systeemwijde standaardweergavetaal in |
| `Set-WinUILanguageOverride` | `International` | Overschrijft de Windows-weergavetaal voor de huidige gebruiker |
| `Get-WinUserLanguageList` / `Set-WinUserLanguageList` | `International` | Beheert de voorkeurslijst met talen en toetsenbordindelingen |
| `Copy-UserInternationalSettingsToSystem` | `International` | Kopieert taal- en regio-instellingen naar het welkomstscherm en nieuwe gebruikers |

## Stappenplan en commando's

Controleer eerst welke talen al op het systeem aanwezig zijn en welke weergavetaal momenteel actief is voor de aangemelde gebruiker.

```powershell safe
# Geïnstalleerde taalpakketten en huidige gebruikersinstellingen opvragen
Get-InstalledLanguage
Get-WinUILanguageOverride
Get-WinUserLanguageList | Select-Object LanguageTag, Autonym, InputMethodTips
```

Installeer vervolgens het Nederlandse taalpakket (`nl-NL`), stel dit in als systeem- en gebruikersweergavetaal en kopieer de instellingen naar het aanmeldscherm en toekomstige gebruikersprofielen.

```powershell change admin
# Nederlands taalpakket installeren (vereist internetverbinding met Windows Update)
Install-Language -Language nl-NL

# Systeemwijde standaardtaal instellen op Nederlands
Set-SystemPreferredUILanguage -Language nl-NL

# Weergavetaal voor de huidige gebruiker instellen
Set-WinUILanguageOverride -Language nl-NL

# Instellingen doorvoeren naar het welkomstscherm en nieuwe gebruikersaccounts (Windows 11 22H2+)
Copy-UserInternationalSettingsToSystem -WelcomeScreen $true -NewUser $true
```

Wil je de toetsenbordindeling bewust op **Verenigde Staten (Internationaal)** houden terwijl Windows in het Nederlands staat, voeg dan de juiste input method tip (`0413:00020409`) toe aan de taallijst.

```powershell change
# Nederlands met VS-Internationaal toetsenbord instellen voor huidige gebruiker
$lijst = New-WinUserLanguageList -Language nl-NL
$lijst[0].InputMethodTips.Clear()
$lijst[0].InputMethodTips.Add("0413:00020409")
Set-WinUserLanguageList -LanguageList $lijst -Force
```

## Voorbeeld

Na het uitvoeren van `Get-InstalledLanguage` zie je dat zowel `en-US` als `nl-NL` volledig met taalonderdelen zijn geïnstalleerd.

```text output
LanguageId     LanguagePacks   LanguageFeatures
----------     -------------   ----------------
en-US          CabPack         BasicTyping, Handwriting, Speech, TextToSpeech, OCR
nl-NL          LxpPack         BasicTyping, Handwriting, Speech, TextToSpeech, OCR
```

## Veelvoorkomende fouten

- **Weergavetaal verandert niet direct**: wijzigingen via `Set-WinUILanguageOverride` en `Set-SystemPreferredUILanguage` worden pas zichtbaar nadat de gebruiker afmeldt en opnieuw aanmeldt (of na een herstart voor het welkomstscherm).
- **Download faalt door WSUS-beleid**: op werkstations die updates via WSUS ophalen zonder internettoegang naar Windows Update kan `Install-Language` falen met foutcode `0x800F0954`. Gebruik in dat geval het beleid *Specify settings for optional component installation and component repair* of installeer via een lokale FOD/LXP-bron.
- **Verkeerde toetsenbordindeling na taalwissel**: het installeren van `nl-NL` voegt soms het Nederlandse toetsenbord (`0413:00000413`) toe in plaats van VS-Internationaal (`0413:00020409`), waardoor tekens zoals `@` en `"` verschuiven.
- **Taal op het aanmeldscherm blijft Engels**: zonder `Copy-UserInternationalSettingsToSystem -WelcomeScreen $true -NewUser $true` blijft het inlogscherm de oorspronkelijke imagetaal tonen.

## Controle achteraf

Controleer na het opnieuw aanmelden of de systeemtaal en gebruikersweergavetaal overeenkomen met de gewenste taalcode.

```powershell safe
# Systeemtaal en gebruikersweergavetaal verifiëren
Get-SystemPreferredUILanguage
Get-WinUILanguageOverride
```

---
id: win-adm-timezone-tzutil-regio-instellingen
title: Tijdzone, regionale indeling en zomertijd op Windows-clients beheren met tzutil en Set-TimeZone
category: windows
subcategory: Windows 11 Beheer
description: Configureer de tijdzone, zomertijd en regionale datum- en getalnotatie op Windows 10/11-clients met tzutil, Set-TimeZone en Set-Culture.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, CMD]
tags: [tzutil, set-timezone, get-timezone, tijdzone, zomertijd, set-culture, set-winhomelocation, regio, w-europe-standard-time, clientbeheer]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-kloktijd-tijdsynchronisatie-controleren, win-adm-taalpakketten-lxp-powershell-client, windows-toetsenbordindeling-taal-wisselen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onjuiste tijdzone of regionale indeling op een Windows-client leidt tot verkeerde tijdstempels in Outlook-agenda's, verwarring bij datumnotaties (`MM/dd/yyyy` versus `dd-MM-yyyy`) en problemen met logboekanalyse. Met `tzutil.exe` en de PowerShell-cmdlets `Set-TimeZone`, `Set-Culture` en `Set-WinHomeLocation` stel je de tijdzone, zomertijdregels en regionale notatie snel en foutloos in — zowel handmatig als via uitrolscripts.

## Belangrijkste commando's en parameters

| Commando | Omgeving | Functie |
| --- | --- | --- |
| `tzutil /g` | CMD / PowerShell | Toont de momenteel ingestelde tijdzone-ID |
| `tzutil /l` | CMD / PowerShell | Geeft een lijst van alle geldige Windows tijdzone-ID's |
| `tzutil /s "<ID>"` | CMD / PowerShell (Admin) | Stelt de tijdzone in (bijvoorbeeld `"W. Europe Standard Time"`) |
| `Get-TimeZone` / `Set-TimeZone` | PowerShell | PowerShell-equivalent voor uitlezen en wijzigen van de tijdzone |
| `Get-Culture` / `Set-Culture` | PowerShell | Beheert regionale datum-, tijd-, valuta- en getalnotatie (bijv. `nl-NL`) |
| `Get-WinHomeLocation` / `Set-WinHomeLocation` | PowerShell | Stelt het land/regio in via GeoID (Nederland = `176`, België = `21`) |

## Stappenplan en commando's

Controleer eerst de huidige tijdzone, zomertijdstatus en regionale indeling van de client.

```powershell safe
# Huidige tijdzone, cultuur en landinstelling opvragen
Get-TimeZone | Select-Object Id, DisplayName, SupportsDaylightSavingTime
Get-Culture | Select-Object Name, DisplayName
Get-WinHomeLocation
```

Stel vervolgens de Nederlandse tijdzone (`W. Europe Standard Time`, inclusief automatische zomertijd) en de regionale indeling in. Voor `Set-TimeZone` en `tzutil /s` zijn beheerrechten vereist.

```powershell change admin
# Tijdzone instellen op Amsterdam, Berlijn, Bern, Rome, Stockholm, Wenen (met zomertijd)
Set-TimeZone -Id "W. Europe Standard Time"

# Regionale notatie (datum, tijd, decimaalteken) en land (Nederland = GeoID 176) instellen
Set-Culture -CultureInfo nl-NL
Set-WinHomeLocation -GeoId 176
```

In batchscripts of oudere beheeromgevingen gebruik je `tzutil.exe`. Voeg eventueel `_dstoff` toe achter de ID als automatische zomertijd op een specifiek systeem uitgeschakeld moet blijven (voor Nederland is standaard mét zomertijd gewenst).

```cmd admin
:: Huidige tijdzone opvragen en instellen op West-Europese tijd
tzutil /g
tzutil /s "W. Europe Standard Time"

:: Controleren of de automatische tijdzone-service (tzautoupdate) actief is
sc query tzautoupdate
```

## Voorbeeld

Hieronder zie je de uitvoer na het correct instellen van de tijdzone en regionale instellingen op een Nederlandse Windows 11-werkplek.

```text output
Id                         : W. Europe Standard Time
DisplayName                : (UTC+01:00) Amsterdam, Berlin, Bern, Rome, Stockholm, Vienna
SupportsDaylightSavingTime : True

Name        DisplayName
----        -----------
nl-NL       Nederlands (Nederland)

GeoId HomeLocation
----- ------------
  176 Nederland
```

## Veelvoorkomende fouten

- **DisplayName gebruiken in plaats van TimeZone ID**: `Set-TimeZone -Id "Amsterdam"` of `"(UTC+01:00) Amsterdam..."` werkt niet; gebruik altijd de exacte ID zoals `"W. Europe Standard Time"`, op te vragen via `Get-TimeZone -ListAvailable`.
- **Tijdzone verspringt terug na herstart**: wanneer de service *Automatische tijdzone-updater* (`tzautoupdate`) aan staat in combinatie met VPN of onnauwkeurige IP-locatie, kan Windows de tijdzone automatisch terugzetten naar de locatie van de VPN-exitnode.
- **Tijdzone verwarren met systeemtijd (NTP)**: een verkeerde tijdzone geeft een vaste afwijking in hele uren, terwijl een verkeerde kloktijd (minuten verschil) wijst op een probleem met Windows Time (`w32tm`).
- **Culture-wijziging geldt per gebruiker**: `Set-Culture` past alleen het profiel van de huidige gebruiker aan; voor nieuwe gebruikers en het aanmeldscherm kopieer je de instellingen met `Copy-UserInternationalSettingsToSystem`.

## Controle achteraf

Controleer zowel de ingestelde tijdzone als de actuele lokale tijd en de NTP-synchronisatiestatus op de client.

```powershell safe
# Tijdzone, lokale tijd en huidige datumnotatie controleren
Get-TimeZone | Select-Object Id, BaseUtcOffset, SupportsDaylightSavingTime
Get-Date -Format "F"
w32tm /query /status | Select-String "Source|Last Successful Sync Time"
```
