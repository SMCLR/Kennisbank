---
id: windows-terminal-profielen-tabbladen-beheer
title: Windows Terminal profielen, tabbladen en deelvensters beheren
category: windows
subcategory: Beheer & Tools
description: Beheren van profielen, tabbladen, deelvensters en settings.json in Windows Terminal voor dagelijks systeembeheer.
kind: procedure
platform: Windows 10/11 en Windows Server 2025
difficulty: beginner
tech: [Windows Terminal, PowerShell, CMD, JSON]
tags: [windows terminal, wt.exe, profielen, settings.json, tabbladen, deelvensters, split panes, powershell, cmd, ssh, sneltoetsen, cli]
wp: [B1-K1-W2, B1-K2-W1]
related: [cmd-basiscommandos-naslag, services-processen-beheren, ipconfig-ip-configuratie, gpupdate-gpresult]
status: general
errorcodes: []
source: Microsoft Learn - Windows Terminal documentation | https://learn.microsoft.com/en-us/windows/terminal/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Windows Terminal om PowerShell, Opdrachtprompt, WSL en SSH-sessies vanuit één venster met tabbladen en deelvensters (panes) te beheren. Voor systeembeheerders versnelt een vast `settings.json`-profiel het werken met terugkerende beheertaken op lokale werkstations en servers.

## Belangrijkste parameters en sneltoetsen

| Onderdeel | Commando of sneltoets | Werking |
| :--- | :--- | :--- |
| Nieuw tabblad openen | `wt nt -p "PowerShell"` of `Ctrl+Shift+T` | Opent een nieuw tabblad met het opgegeven profiel |
| Venster splitsen | `wt sp -V -p "Command Prompt"` of `Alt+Shift+Plus` | Splitst het actieve venster verticaal in twee deelvensters |
| Horizontaal splitsen | `wt sp -H` of `Alt+Shift+Minus` | Splitst het actieve venster horizontaal |
| Startmap opgeven | `wt -d "C:\Beheer\Scripts"` | Start de shell direct in de opgegeven werkmap |
| Instellingen openen | `Ctrl+,` | Opent de grafische instellingen van Windows Terminal |
| JSON-bestand openen | `Ctrl+Shift+,` | Opent `settings.json` direct in de standaard teksteditor |

> [!VERIFIEER] Op Windows 11 en Windows Server 2025 is Windows Terminal doorgaans standaard aanwezig. Op Windows 10 moet het pakket vaak eerst via Microsoft Store of `winget install Microsoft.WindowsTerminal` worden geïnstalleerd; beschikbare JSON-velden kunnen per versie licht verschillen.

## Profielen aanpassen via settings.json

Maak eerst een back-up van de bestaande configuratie voordat je een aangepast profiel (zoals een snelle SSH-verbinding naar `SRV-01.contoso.local`) toevoegt.

```powershell change
$settingsPath = "$env:LOCALAPPDATA\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json"
Copy-Item -Path $settingsPath -Destination "$settingsPath.bak" -Force
```

Voeg daarna een profielobject toe binnen `profiles.list` in `settings.json`:

```json change
{
  "guid": "{2c4de342-38b7-51cf-b940-2309a097f518}",
  "name": "SSH SRV-01 (Contoso)",
  "commandline": "ssh.exe beheerder@10.20.10.5",
  "startingDirectory": "C:\\Beheer",
  "colorScheme": "One Half Dark",
  "tabTitle": "SRV-01 SSH",
  "hidden": false
}
```

Met `wt.exe` open je in één opdracht een complete beheerwerkruimte met meerdere tabbladen en deelvensters (gebruik `\;` in PowerShell zodat puntkomma's aan `wt.exe` worden doorgegeven):

```powershell safe
wt -w 0 nt -p "Windows PowerShell" -d "C:\Beheer" --title "Lokaal Beheer" \; sp -V -p "Command Prompt" -d "C:\Beheer" \; nt -p "SSH SRV-01 (Contoso)"
```

## Voorbeeld

Een beheerder op `WS-BEHEER-01.contoso.local` controleert welk standaardprofiel en welke aangepaste profielen actief zijn in `settings.json` voordat een nieuwe sessie wordt gestart.

```powershell safe
$cfg = Get-Content "$env:LOCALAPPDATA\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json" -Raw | ConvertFrom-Json
$cfg.profiles.list | Select-Object name, commandline, startingDirectory
```

```text output
name                   commandline                        startingDirectory
----                   -----------                        -----------------
Windows PowerShell     powershell.exe                     C:\Users\beheerder
Command Prompt         cmd.exe                            C:\Users\beheerder
SSH SRV-01 (Contoso)   ssh.exe beheerder@10.20.10.5       C:\Beheer
```

## Veelvoorkomende fouten

- **Ongeldige JSON-syntaxis in `settings.json`**: Een vergeten komma of enkele backslash (`C:\Beheer` in plaats van `C:\\Beheer`) zorgt ervoor dat Windows Terminal terugvalt op standaardinstellingen.
- **`wt` wordt niet herkend**: Controleer onder Windows-instellingen bij App-uitvoeringsaliassen of `wt.exe` is ingeschakeld of herstart de shell na installatie.
- **Puntkomma niet ge-escaped in PowerShell**: Zonder `\;` splitst PowerShell zelf het commando in plaats van de deelopdracht naar `wt.exe` te sturen.
- **Administrator- en standaardtabbladen mengen**: Windows Terminal ondersteunt in standaardconfiguratie geen gemengde rechten binnen hetzelfde venster; verhoogde tabbladen openen in een apart verhoogd venster.

## Controle achteraf

Valideer de JSON-structuur en controleer of `wt.exe` correct in het pad staat:

```powershell safe
Get-Command wt.exe | Select-Object Name, Source, Version
$null = Get-Content "$env:LOCALAPPDATA\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json" -Raw | ConvertFrom-Json
Write-Output "settings.json is geldig JSON."
```
---
id: windows-sysinternals-procmon-procexp-overzicht
title: Sysinternals Process Monitor en Process Explorer inzetten
category: windows
subcategory: Sysinternals & Diagnostiek
description: Praktisch gebruik van Process Explorer en Process Monitor voor het opsporen van vastgelopen processen, vergrendelde bestanden en toegangsproblemen.
kind: troubleshooting
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Sysinternals, Process Monitor, Process Explorer, Windows]
tags: [sysinternals, procmon, procexp, process monitor, process explorer, handle, dll, access denied, troubleshooting, register, bestandsvergrendeling, diagnostiek]
wp: [B1-K2-W2, B1-K3-W1, P2-K1-W2]
related: [windows-sysinternals-autoruns-opstartanalyse, services-processen-beheren, event-viewer-get-winevent-wevtutil, ntfs-rechten-icacls]
status: general
errorcodes: []
source: Microsoft Learn - Sysinternals Utilities | https://learn.microsoft.com/en-us/sysinternals/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Process Explorer (`procexp64.exe`) wanneer Windows Taakbeheer onvoldoende detail biedt over procesbomen, geladen DLL's en vergrendelde bestands-handles. Gebruik Process Monitor (`procmon64.exe`) om realtime bestands-, register- en netwerkactiviteit van applicaties op te nemen en fouten zoals `ACCESS DENIED` of `NAME NOT FOUND` te vinden.

## Vergelijking en kernfuncties

| Tool | Primair doel | Belangrijke sneltoets of filter | Typische praktijkvraag |
| :--- | :--- | :--- | :--- |
| Process Explorer | Diepgaande procesboom, handles en DLL's | `Ctrl+F` (Find Handle or DLL) | Welk proces houdt een bestand of map vergrendeld? |
| Process Explorer | Eigenschappen en digitale handtekening | `Options` -> `Verify Image Signatures` | Is een verdacht proces ondertekend door een betrouwbare uitgever? |
| Process Monitor | Realtime spoor van bestand, register en proces | `Ctrl+L` (Filter), `Ctrl+E` (Capture aan/uit) | Welk registerpad of bestand mist of weigert toegang? |
| Process Monitor | Opslagbeheer bij langere opname | `Filter` -> `Drop Filtered Events` | Hoe voorkom je dat het werkgeheugen volloopt tijdens meten? |

> [!VERIFIEER] Gebruik op 64-bits Windows bij voorkeur `procexp64.exe` en `procmon64.exe` uit de actuele Sysinternals Suite. Functies zoals VirusTotal-controle sturen bestandshashes naar internet en mogen alleen worden gebruikt als het organisatiebeleid dit toestaat.

## Werkwijze en opstartparameters

Start Process Explorer als administrator om ook systeemprocessen en services volledig te zien, of start Process Monitor direct met een backing file zodat gebeurtenissen naar schijf worden geschreven in plaats van alleen naar RAM.

```powershell change admin
Start-Process "C:\Tools\Sysinternals\procexp64.exe" -ArgumentList "/accepteula"
```

Start een kortdurende, gerichte Procmon-opname op schijf en stop deze na het reproduceren van de fout:

```powershell change admin
& "C:\Tools\Sysinternals\procmon64.exe" /AcceptEula /Quiet /Minimized /BackingFile "C:\Logs\procmon_appfout.pml"
# Reproduceer nu de applicatiefout op het werkstation en stop daarna netjes:
& "C:\Tools\Sysinternals\procmon64.exe" /Terminate
```

Pas na het openen van het `.pml`-bestand direct gerichte filters toe via `Ctrl+L`:
- `Process Name` `is` `ContosoApp.exe` -> `Include`
- `Result` `is` `ACCESS DENIED` -> `Include` (of `NAME NOT FOUND` bij ontbrekende bestanden/DLL's)

## Voorbeeld

Op werkstation `WS-01.contoso.local` kan een gebruiker `ContosoApp.exe` niet starten. Na het starten en stoppen van een korte Procmon-capture en het exporteren naar CSV filtert de beheerder op `ACCESS DENIED`.

```powershell safe
Import-Csv "C:\Logs\procmon_appfout.csv" |
  Where-Object { $_."Process Name" -eq "ContosoApp.exe" -and $_.Result -eq "ACCESS DENIED" } |
  Select-Object -First 3 "Time of Day", Operation, Path, Result |
  Format-Table -AutoSize
```

```text output
Time of Day    Operation  Path                                     Result
-----------    ---------  ----                                     ------
10:14:22,418   CreateFile C:\ProgramData\ContosoApp\config.ini     ACCESS DENIED
10:14:22,421   CreateFile C:\ProgramData\ContosoApp\logs\app.log   ACCESS DENIED
10:14:22,435   RegOpenKey HKLM\SOFTWARE\ContosoApp\Settings        ACCESS DENIED
```

Met deze uitvoer is direct zichtbaar dat NTFS- en registerrechten op `C:\ProgramData\ContosoApp` en `HKLM\SOFTWARE\ContosoApp\Settings` ontbreken voor het gebruikersaccount.

## Veelvoorkomende fouten

- **Procmon zonder filter lang laten draaien**: Binnen enkele minuten ontstaan miljoenen events, waardoor het geheugen of de systeemschijf volloopt. Schakel altijd `Drop Filtered Events` in of gebruik `/BackingFile`.
- **Starten zonder administratorrechten**: Zonder verhoogde rechten zijn systeemhandles, services en beveiligde proceseigenschappen niet zichtbaar.
- **Opname vergeten te pauzeren tijdens analyse**: Stop eerst de opname (`Ctrl+E` of `/Terminate`) voordat je uitgebreid door gebeurtenissen zoekt.
- **Processen direct forceren te sluiten in Process Explorer**: Controleer eerst via de procesboom en open handles welke service of gebruikerssessie afhankelijk is van het proces.

## Controle achteraf

Controleer na het onderzoek of er geen Procmon-opname meer op de achtergrond draait en ruim tijdelijke `.pml`-bestanden op wanneer ze niet meer nodig zijn:

```powershell safe
Get-Process -Name "Procmon*" -ErrorAction SilentlyContinue
Get-ChildItem "C:\Logs\procmon_appfout.*" | Select-Object Name, Length, LastWriteTime
```
---
id: windows-sysinternals-autoruns-opstartanalyse
title: Opstartitems analyseren en opschonen met Sysinternals Autoruns
category: windows
subcategory: Sysinternals & Diagnostiek
description: Inspecteren, verifiëren en uitschakelen van automatisch startende programma's, services en geplande taken met Autoruns en autorunsc.
kind: troubleshooting
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Sysinternals, Autoruns, Windows Register, PowerShell]
tags: [sysinternals, autoruns, autorunsc, opstarten, startup, persistence, register, scheduled tasks, services, malware analyse, handtekening, diagnostiek]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W1]
related: [windows-sysinternals-procmon-procexp-overzicht, services-processen-beheren, windows-opstartproblemen-bcdedit-winre, event-viewer-get-winevent-wevtutil]
status: general
errorcodes: []
source: Microsoft Learn - Autoruns for Windows | https://learn.microsoft.com/en-us/sysinternals/downloads/autoruns | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Sysinternals Autoruns (`autoruns64.exe`) en de command-line variant (`autorunsc64.exe`) om alle opstartlocaties van Windows in één overzicht te controleren. Dit is veel completer dan het tabblad Opstart-apps in Taakbeheer en onmisbaar bij trage aanmeldingen, foutmeldingen na het inloggen en onderzoek naar ongewenste persistentie.

## Belangrijkste tabbladen en kleurcodes

| Element in Autoruns | Betekenis | Praktische toepassing |
| :--- | :--- | :--- |
| `Logon` | Standaard Run-sleutels en Opstarten-mappen | Opsporen van programma's die bij aanmelden meedraaien |
| `Scheduled Tasks` | Geplande taken met trigger op boot of logon | Controleren van verborgen taken buiten Taakbeheer |
| `Services` en `Drivers` | Windows-services en kernelstuurprogramma's | Controleren van achtergronddiensten van derden |
| `Image Hijacks` | IFEO-registeromleidingen | Detecteren van omgeleide uitvoerbare bestanden |
| Gele markering | `File not found` (doelbestand ontbreekt) | Opruimen van restanten na onvolledige de-installatie |
| Roze of rode markering | Niet-ondertekend bestand of ontbrekende uitgever | Extra aandachtspunt bij beveiligings- en stabiliteitsonderzoek |

> [!VERIFIEER] Schakel in de GUI via `Options` -> `Scan Options` de opties `Verify Code Signatures` en `Hide Windows Entries` in om veilig te filteren. De CLI-vlag `-v` voor VirusTotal-controle vereist internettoegang en toestemming binnen het beveiligingsbeleid.

## Opstartlocaties exporteren met autorunsc

Met `autorunsc64.exe` maak je snel een reproduceerbare CSV-export met digitale handtekeningcontrole (`-s`), hashes (`-h`) en uitsluiting van standaard Microsoft-onderdelen (`-m`).

```powershell change admin
& "C:\Tools\Sysinternals\autorunsc64.exe" -accepteula -a * -c -h -s -m -o "C:\Logs\autoruns_WS04.csv"
```

Filter de export vervolgens in PowerShell op niet-ondertekende items of ontbrekende bestanden:

```powershell safe
Import-Csv "C:\Logs\autoruns_WS04.csv" |
  Where-Object { $_.Signer -notlike "(Verified)*" -or $_."Image Path" -like "File not found*" } |
  Select-Object Entry, Category, Signer, "Image Path" |
  Format-Table -AutoSize
```

## Voorbeeld

Op werkstation `WS-04.contoso.local` duurt het inloggen ruim twee minuten en verschijnt een foutmelding over een ontbrekende updater. De beheerder draait `autorunsc64.exe` en bekijkt verdachte of verweesde items.

```text output
Entry                Category        Signer          Image Path
-----                --------        ------          ----------
OldPrinterHelper     Logon           (Not verified)  File not found: C:\Program Files\OldPrint\helper.exe
ContosoSyncTask      Scheduled Tasks (Not verified)  C:\Users\Public\Tools\sync_client.exe
LegacyTrayTool       Logon           (Not verified)  C:\Program Files (x86)\LegacyApp\tray.exe
```

In `autoruns64.exe` vinkt de beheerder `OldPrinterHelper` en `LegacyTrayTool` uit (niet direct verwijderen) en onderzoekt `ContosoSyncTask` verder omdat een uitvoerbaar bestand in `C:\Users\Public` afwijkt van het standaard softwarebeleid.

## Veelvoorkomende fouten

- **Direct verwijderen in plaats van uitvinken**: Uitvinken verplaatst een item veilig naar een tijdelijke back-upsleutel zodat je de wijziging eenvoudig kunt terugdraaien als een applicatie stukgaat.
- **Systeemservices of stuurprogramma's uitschakelen**: Laat `Hide Windows Entries` actief en schakel nooit onbekende drivers onder `Drivers` of `Boot Execute` uit zonder zekerheid.
- **Zonder administratorrechten draaien**: Wijzigingen in `HKLM` en systeemtaken worden geweigerd wanneer Autoruns als standaardgebruiker is gestart.
- **Geen nulmeting opslaan**: Sla via `File` -> `Save` eerst een `.arn`-bestand op zodat je later met `File` -> `Compare` verschillen kunt vergelijken.

## Controle achteraf

Herstart het werkstation, controleer of de foutmelding wegblijft en vergelijk de nieuwe export met het oorspronkelijke overzicht:

```powershell safe
& "C:\Tools\Sysinternals\autorunsc64.exe" -accepteula -a l,t -c -s -m | ConvertFrom-Csv |
  Where-Object { $_.Entry -in @("OldPrinterHelper", "LegacyTrayTool") } |
  Select-Object Entry, Enabled, "Image Path"
```
---
id: windows-perfmon-dataverzamelaar-client
title: Prestaties meten met Performance Monitor en dataverzamelaars
category: windows
subcategory: Prestaties & Diagnostiek
description: Inrichten van prestatietellers en Data Collector Sets in Performance Monitor en logman voor gestructureerde belastinganalyse op Windows-clients.
kind: procedure
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Performance Monitor, perfmon, logman, PowerShell]
tags: [perfmon, performance monitor, prestatiemeter, dataverzamelaar, data collector set, logman, typeperf, blg, cpu, geheugen, schijf, bottleneck]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [windows-sysinternals-procmon-procexp-overzicht, services-processen-beheren, event-viewer-get-winevent-wevtutil, windows-psr-stappenbeschrijving-foutopname]
status: general
errorcodes: []
source: Microsoft Learn - Windows Performance Monitor and logman | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/logman | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Performance Monitor (`perfmon.exe`) met een Data Collector Set (dataverzamelaar) wanneer een client incidenteel traag wordt en een momentopname in Taakbeheer onvoldoende bewijs levert. Door prestatietellers over een langere periode vast te leggen in een `.blg`-logbestand kun je CPU-, geheugen-, schijf- en netwerkknelpunten objectief aantonen.

## Kernprestatietellers voor clientanalyse

| Prestatieteller (EN) | Onderdeel | Indicatie van knelpunt |
| :--- | :--- | :--- |
| `\Processor(_Total)\% Processor Time` | CPU | Langdurig boven 80 tot 85 procent tijdens normaal gebruik |
| `\Memory\Available MBytes` | Geheugen | Blijvend onder 10 procent van het fysieke RAM |
| `\Memory\Pages/sec` | Geheugen | Aanhoudend hoge pieken gecombineerd met trage schijfrespons |
| `\PhysicalDisk(_Total)\Avg. Disk Queue Length` | Opslag | Gemiddeld boven 2 wachtende I/O-verzoeken per fysieke schijf |
| `\PhysicalDisk(_Total)\Avg. Disk sec/Transfer` | Opslag | Waarden boven 0,020 s (20 ms) op SSD duiden op opslagvertraging |

> [!VERIFIEER] Op een Nederlandstalige Windows-installatie kunnen tellernamen gelokaliseerd zijn in `perfmon.exe` en `logman`. Controleer de exacte lokale namen altijd vooraf met `Get-Counter -ListSet *` of `typeperf -q`.

## Dataverzamelaar maken en beheren via logman

Maak via `logman` een reproduceerbare dataverzamelaar aan die elke 15 seconden meet en wegschrijft naar `C:\PerfLogs\ClientBaseline` met een maximale bestandsgrootte van 100 MB.

```powershell change admin
New-Item -Path "C:\PerfLogs\ClientBaseline" -ItemType Directory -Force | Out-Null

logman create counter ClientBaseline `
  -f bin `
  -si 00:00:15 `
  -max 100 `
  -v mmddhhmm `
  -o "C:\PerfLogs\ClientBaseline\WS12_perf" `
  -c "\Processor(_Total)\% Processor Time" "\Memory\Available MBytes" "\PhysicalDisk(_Total)\Avg. Disk Queue Length" "\PhysicalDisk(_Total)\Avg. Disk sec/Transfer"

logman start ClientBaseline
```

Stop de meting na het meetvenster (bijvoorbeeld na 30 minuten of na een klachtmoment) en open het `.blg`-bestand in `perfmon.exe` of lees het direct uit met PowerShell:

```powershell change admin
logman stop ClientBaseline
```

```powershell safe
Import-Counter "C:\PerfLogs\ClientBaseline\WS12_perf_*.blg" |
  Select-Object -First 3 -ExpandProperty CounterSamples |
  Select-Object Path, CookedValue |
  Format-Table -AutoSize
```

## Voorbeeld

Een gebruiker op `WS-12.contoso.local` meldt haperingen bij het openen van grote bestanden vanaf `\\SRV-01.contoso.local` (`10.20.10.5`). De beheerder controleert de status van de draaiende dataverzamelaar en leest een korte samenvatting uit.

```powershell safe
logman query ClientBaseline
```

```text output
Name:                 ClientBaseline
Status:               Running
Root Path:            C:\PerfLogs\ClientBaseline
Segment:              Off
Schedules:            None

Name:                 ClientBaseline\ClientBaseline
Type:                 Counter
Output Location:      C:\PerfLogs\ClientBaseline\WS12_perf_12021015.blg
Append:               Off
Circular:             Off
Overwrite:            Off
Sample Interval:      15 second(s)
```

## Veelvoorkomende fouten

- **Te kort meetinterval zonder groottelimiet**: Elke seconde loggen zonder `-max` kan de C-schijf snel vullen bij langdurige metingen.
- **Taalverschil in tellernamen negeren**: Een script met Engelse tellernamen faalt op een Nederlandstalige Windows-client als de lokale tellernamen niet zijn gecontroleerd.
- **Dataverzamelaar vergeten te stoppen**: Een blijvend actieve verzamelaar belast de opslag onnodig en kan logbestanden vergrendelen.
- **Alleen gemiddelden bekijken**: Korte schijf- of CPU-pieken vallen weg in daggemiddelden; inspecteer ook maximale waarden en tijdstippen in Performance Monitor.

## Controle achteraf

Verifieer dat de dataverzamelaar netjes op `Stopped` staat en dat het `.blg`-bestand aanwezig en gevuld is:

```powershell safe
logman query ClientBaseline | Select-String "Status:|Output Location:"
Get-ChildItem "C:\PerfLogs\ClientBaseline\*.blg" | Select-Object Name, Length, LastWriteTime
```
---
id: windows-psr-stappenbeschrijving-foutopname
title: Gebruikershandelingen vastleggen met Stappenbeschrijving (PSR)
category: windows
subcategory: Servicedesk & Diagnostiek
description: Opnemen en analyseren van gebruikersstappen met Steps Recorder (psr.exe) voor foutreproductie, inclusief alternatieven op nieuwere Windows 11-versies.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Steps Recorder, psr.exe, Windows 10, Windows 11]
tags: [psr, psr.exe, stappenbeschrijving, steps recorder, problem steps recorder, foutopname, servicedesk, reproductie, mht, screenshot, knipprogramma, diagnostiek]
wp: [B1-K3-W1, B1-K3-W2, P2-K1-W2]
related: [windows-perfmon-dataverzamelaar-client, event-viewer-get-winevent-wevtutil, windows-sysinternals-procmon-procexp-overzicht, wsrv-troubleshoot-sfc-dism-component-store]
status: general
errorcodes: []
source: Microsoft Support - Record steps to reproduce a problem | https://support.microsoft.com/en-us/windows/record-steps-to-reproduce-a-problem-46582a9b-620f-2e36-00c9-04e25d784e47 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Stappenbeschrijving (`psr.exe`, in het Engels Steps Recorder) wanneer een eindgebruiker een fout moeilijk mondeling kan beschrijven. De tool legt elke muisklik, venstertitel, tijdstempel en schermafbeelding automatisch vast in één compact `.zip`-bestand met daarin een `.mht`-rapport voor de tweede lijn.

## Belangrijkste psr.exe parameters en opties

| Parameter | Voorbeeldwaarde | Werking |
| :--- | :--- | :--- |
| `/start` | `psr /start` | Start de opname direct zonder op de startknop te klikken |
| `/stop` | `psr /stop` | Stopt een lopende opname en schrijft het archief weg |
| `/output` | `/output "C:\Temp\fout.zip"` | Bepaalt het doelpad en de bestandsnaam van het `.zip`-bestand |
| `/sc` | `/sc 1` | Schakelt schermafbeeldingen in (`1`) of uit (`0`) |
| `/maxsc` | `/maxsc 50` | Stelt het maximumaantal bewaarde schermafbeeldingen in (standaard 25) |
| `/gui` | `/gui 1` | Toont de werkbalk aan de gebruiker (`1`) of verbergt deze (`0`) |

> [!VERIFIEER] Microsoft heeft Steps Recorder (`psr.exe`) uitgefaseerd vanaf Windows 11 23H2/24H2 en toont een melding om over te stappen op de schermopnamefunctie van het Knipprogramma (Snipping Tool). Controleer op nieuwere Windows 11-builds of `psr.exe` nog aanwezig is of gebruik Knipprogramma als alternatief.

## Foutopname starten en opslaan

Start een opname met verhoogd schermafbeeldingenlimiet zodat langere handelingen niet worden afgekapt. De gebruiker kan tussendoor op `Opmerking toevoegen` klikken om foutmeldingen te markeren.

```powershell safe
New-Item -Path "C:\Temp\PSR" -ItemType Directory -Force | Out-Null
psr.exe /start /output "C:\Temp\PSR\ticket_4821_WS07.zip" /sc 1 /maxsc 50 /gui 1
```

Stop de opname via de knop `Opname stoppen` in de werkbalk of via de opdrachtregel:

```powershell safe
psr.exe /stop
```

Pak het archief op het beheerstation uit om het `.mht`-rapport te controleren voordat je het aan het ticket koppelt:

```powershell safe
Expand-Archive -Path "C:\Temp\PSR\ticket_4821_WS07.zip" -DestinationPath "C:\Temp\PSR\uitgepakt" -Force
```

## Voorbeeld

Een medewerker op `WS-07.contoso.local` krijgt een fout bij het verbinden met een netwerkprinter op `\\SRV-01.contoso.local`. De servicedesk laat de handeling opnemen met `psr.exe` en controleert direct de inhoud van het aangemaakte archief.

```powershell safe
Get-ChildItem "C:\Temp\PSR\uitgepakt" | Select-Object Name, Length, LastWriteTime
```

```text output
Name                               Length LastWriteTime
----                               ------ -------------
Recording_20261202_1042.mht        482914 2-12-2026 10:44:12
```

In het `.mht`-rapport ziet de beheerder per stap de exacte venstertitel, het aangeklikte dialoogonderdeel en de foutcode in het verbindingsvenster, zonder dat toetsaanslagen van wachtwoorden zijn meegeschreven.

## Veelvoorkomende fouten

- **Standaardlimiet van 25 schermafbeeldingen bereiken**: Bij langere reproducties worden de oudste stappen automatisch overschreven; verhoog altijd `/maxsc` of stel het aantal in via de instellingen van PSR.
- **Gevoelige gegevens in schermafbeeldingen opnemen**: Hoewel getypte tekst niet als platte tekst wordt gelogd, blijven openstaande e-mails, klantdata of zichtbare tabbladen wel op de screenshots staan. Laat de gebruiker vertrouwelijke vensters eerst sluiten.
- **Vergeten de opname te stoppen**: Zolang `Opname stoppen` of `psr.exe /stop` niet is uitgevoerd, wordt het `.zip`-bestand niet weggeschreven.
- **Problemen met openen van `.mht`-bestanden**: Moderne browsers openen `.mht` soms niet direct; open het rapport in Microsoft Edge (eventueel via IE-modus indien beleid dit vereist) of zet het om naar PDF voor archivering in het ticketsysteem.

## Controle achteraf

Controleer of het `.zip`-bestand bestaat, niet leeg is en geen actieve `psr.exe`-instantie meer openstaat:

```powershell safe
Get-Process -Name "psr" -ErrorAction SilentlyContinue
Get-Item "C:\Temp\PSR\ticket_4821_WS07.zip" | Select-Object Name, Length, LastWriteTime
```
