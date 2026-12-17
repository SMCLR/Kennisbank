---
id: win-trbl-hoge-cpu-wmi-provider-host
title: Hoge CPU-belasting door WMI Provider Host (WmiPrvSE.exe) herleiden
category: windows
subcategory: Diagnostiek en Herstel
description: Herleid aanhoudend hoog CPU-gebruik door WmiPrvSE.exe via het WMI-Activity-logboek in Event Viewer naar de exacte applicatie of service die foutieve WMI-query's uitvoert.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, WMI, Event Viewer]
tags: [wmiprvse, wmi-provider-host, hoge-cpu, event-viewer, event-id-5858, troubleshooting, prestaties, wmi-activity, clientprocessid]
wp: [B1-K1-W3, P2-K1-W2]
related: [taakbeheer-gebruiken-prestaties-diagnose, windows-wmi-repository-controleren-winmgmt, windows-resource-monitor-resmon-gebruik]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer het proces `WmiPrvSE.exe` (WMI Provider Host) langdurig 20% tot 100% van de processor bezet houdt, ligt de oorzaak vrijwel nooit bij Windows zelf. `WmiPrvSE.exe` voert namelijk alleen query's uit in opdracht van andere processen, zoals monitoring-agents, antivirussoftware, hardwaretools of beheerscripts. Door het logboek `Microsoft-Windows-WMI-Activity/Operational` te analyseren, achterhaal je via de `ClientProcessId` precies welke applicatie de overbelasting veroorzaakt.

## Belangrijkste onderdelen en parameters

Het WMI-subsysteem logt fouten en activiteit in een eigen operationeel kanaal. Onderstaande gebeurtenissen en velden zijn cruciaal tijdens de diagnose.

| Onderdeel | Waarde / Event ID | Betekenis tijdens diagnose |
| --- | --- | --- |
| Logboek | `Microsoft-Windows-WMI-Activity/Operational` | Bevat alle WMI-fouten, provider-loads en client-aanroepen |
| Event ID `5858` | Fout in WMI-operatie | Toont `ClientProcessId`, `Operation` (query) en `ResultCode` |
| Event ID `5857` | Provider geladen | Laat zien welke WMI-provider DLL in welke `WmiPrvSE.exe` draait |
| Event ID `5861` | Permanente event consumer | Detecteert achtergrond-abonnementen die WMI continu triggeren |
| `ClientProcessId` | PID (procesnummer) | Het proces-ID van de applicatie die de WMI-aanvraag deed |
| `ResultCode` | Bijv. `0x80041032` | WMI-foutcode die aangeeft waarom een query mislukte of vertraagde |

## Stappenplan en commando's

Controleer eerst welke `WmiPrvSE.exe`-instanties actief zijn en lees vervolgens de meest recente `Event ID 5858`-meldingen uit het WMI-Activity-logboek.

```powershell safe
# Actieve WmiPrvSE-processen en hun CPU-tijd tonen
Get-Process -Name WmiPrvSE -ErrorAction SilentlyContinue |
    Select-Object Id, ProcessName, CPU, WorkingSet64 |
    Format-Table -AutoSize

# Laatste 15 WMI-fouten (Event ID 5858) uitlezen met ClientProcessId
Get-WinEvent -LogName 'Microsoft-Windows-WMI-Activity/Operational' -FilterXPath "*[System[EventID=5858]]" -MaxEvents 15 |
    ForEach-Object {
        $xml = [xml]$_.ToXml()
        $data = $xml.Event.UserData.Operation_ClientFailure
        [PSCustomObject]@{
            Tijd            = $_.TimeCreated
            ClientProcessId = $data.ClientProcessId
            ResultCode      = $data.ResultCode
            Operation       = $data.Operation
        }
    } | Format-Table -AutoSize
```

Zodra je een terugkerende `ClientProcessId` ziet, koppel je dit nummer direct aan het draaiende proces en het uitvoerbare pad.

```powershell safe
# Veroorzakend proces opzoeken op basis van gevonden ClientProcessId (voorbeeld: 4812)
$clientPid = 4812
Get-CimInstance -ClassName Win32_Process -Filter "ProcessId = $clientPid" |
    Select-Object ProcessId, Name, ExecutablePath, CommandLine |
    Format-List
```

Als een specifieke service van derden de WMI-query's veroorzaakt, herstart of update je die applicatie eerst. Alleen als noodmaatregel om een vastgelopen provider vrij te geven, herstart je de WMI-service.

```powershell change admin
# Tijdelijke herstart van de Windows Management Instrumentation-service
Restart-Service -Name Winmgmt -Force
```

## Voorbeeld

Onderstaande uitvoer laat zien hoe herhaalde `5858`-gebeurtenissen direct wijzen naar proces-ID `4812`, wat in dit geval een verouderde hardware-monitoringagent blijkt te zijn.

```text output
Tijd                ClientProcessId ResultCode Operation
----                --------------- ---------- ---------
15-12-2026 09:14:02 4812            0x80041032 Start IWbemServices::ExecQuery - root\cimv2 : SELECT * FROM Win32_PerfFormattedData_PerfOS_Processor
15-12-2026 09:14:04 4812            0x80041032 Start IWbemServices::ExecQuery - root\cimv2 : SELECT * FROM Win32_PerfFormattedData_PerfOS_Processor
15-12-2026 09:14:06 4812            0x80041032 Start IWbemServices::ExecQuery - root\cimv2 : SELECT * FROM Win32_PerfFormattedData_PerfOS_Processor

ProcessId      : 4812
Name           : HardwareMonitorAgent.exe
ExecutablePath : C:\Program Files\VendorTools\HardwareMonitorAgent.exe
CommandLine    : "C:\Program Files\VendorTools\HardwareMonitorAgent.exe" --poll-interval 2
```

## Veelvoorkomende fouten

- **De service `Winmgmt` uitschakelen**: het permanent stoppen of uitschakelen van WMI breekt Windows Update, Group Policy, Defender en talloze beheertools. Herstart de service alleen tijdelijk en los de bronapplicatie op.
- **Meteen de WMI-repository resetten (`winmgmt /resetrepository`)**: een hoge CPU-belasting wordt meestal veroorzaakt door een opdringerige client-applicatie, niet door een corrupte repository. Controleer eerst de consistentie met `winmgmt /verifyrepository`.
- **Vergeten dat een PID dynamisch is**: als de fout uren eerder plaatsvond en de pc tussentijds is herstart, hoort de gevonden `ClientProcessId` mogelijk bij een ander proces of bestaat deze niet meer. Kijk altijd naar actuele events van de laatste minuten.
- **Alleen op fouten (5858) letten**: een applicatie die technisch geldige maar extreem zware query's uitvoert, genereert geen Event ID 5858. Stop in dat geval verdachte monitoring- of fabrikantservices één voor één om de daling in CPU te meten.

## Controle achteraf

Controleer na het bijwerken, herconfigureren of stoppen van de veroorzakende applicatie of het CPU-verbruik van `WmiPrvSE.exe` onder de enkele procenten blijft en of er geen nieuwe `5858`-meldingen meer binnenkomen.

```powershell safe
# Controleren of er de afgelopen 5 minuten nog WMI-fouten zijn opgetreden
$grens = (Get-Date).AddMinutes(-5)
Get-WinEvent -FilterHashtable @{
    LogName   = 'Microsoft-Windows-WMI-Activity/Operational'
    Id        = 5858
    StartTime = $grens
} -ErrorAction SilentlyContinue | Measure-Object | Select-Object Count
```

---
id: win-trbl-100-procent-schijfgebruik-windows
title: 100% schijfgebruik op een Windows-client opsporen en verhelpen
category: windows
subcategory: Opslag en Bestanden
description: Analyseer langdurig 100% schijfgebruik in Windows 10 en 11 door I/O-intensieve processen, achtergrondservices en mogelijke hardwarefouten systematisch uit te sluiten.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Opslag, Resource Monitor]
tags: [schijfgebruik, 100-procent-disk, sysmain, windows-search, opslag, smart, event-id-129, prestaties, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [taakbeheer-gebruiken-prestaties-diagnose, windows-resource-monitor-resmon-gebruik, win-trbl-hoge-cpu-antimalware-service]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Windows-werkstation dat vastloopt terwijl Taakbeheer continu 100% actieve tijd op de systeemschijf toont, is voor de gebruiker vrijwel onwerkbaar. Dit probleem ontstaat door achtergrondtaken zoals Windows Search, SysMain, Windows Update of Defender, maar kan net zo goed wijzen op een falende SSD of harde schijf. Met een gestructureerde diagnose stel je snel vast of de oorzaak softwarematig of hardwarematig is.

## Belangrijkste onderdelen en parameters

Onderstaande indicatoren en services bepalen waar je tijdens de analyse als eerste naar kijkt.

| Onderdeel | Wat controleer je | Typisch kenmerk bij problemen |
| --- | --- | --- |
| `Avg. Disk Queue Length` | Aantal wachtende I/O-verzoeken | Blijvend hoger dan `2` bij een enkele schijf |
| `WSearch` (Windows Search) | Bestandsindexering (`SearchIndexer.exe`) | Hoge schrijf-I/O na profielmigratie of corrupte index |
| `SysMain` | Voorladen van applicaties in RAM | Veroorzaakt vooral op oudere HDD's langdurige 100% belasting |
| `TiWorker.exe` / `MsMpEng.exe` | Windows Update en Defender-scans | Tijdelijke piek na Patch Tuesday of volledige scan |
| System Event ID `7`, `51`, `129`, `153` | Schijf- en controllerfouten | Wijst op slechte sectoren, kabel-/NVMe-fout of stervende schijf |

## Stappenplan en commando's

Meet eerst de werkelijke schijfbelasting en wachtrijlengte via performance counters, en open eventueel `resmon.exe` (tabblad Schijf) om per proces en bestandsnaam de I/O in bytes per seconde te zien.

```powershell safe
# Actuele schijfactiviteit en wachtrijlengte meten (5 metingen van 1 seconde)
Get-Counter -Counter '\PhysicalDisk(_Total)\% Disk Time', '\PhysicalDisk(_Total)\Avg. Disk Queue Length' -SampleInterval 1 -MaxSamples 5

# Status van veelvoorkomende achtergrondservices controleren
Get-Service -Name WSearch, SysMain, wuauserv, WinDefend |
    Select-Object Name, Status, StartType |
    Format-Table -AutoSize
```

Controleer direct daarna of de schijf zelf hardwarefouten of controller-resets rapporteert in het systeemlogboek en via de opslagteller.

```powershell safe
# Fysieke schijfstatus en betrouwbaarheidstellers uitlezen
Get-PhysicalDisk | Select-Object FriendlyName, MediaType, HealthStatus, OperationalStatus | Format-Table -AutoSize
Get-PhysicalDisk | Get-StorageReliabilityCounter |
    Select-Object DeviceId, ReadErrorsTotal, WriteErrorsTotal, Wear, Temperature |
    Format-Table -AutoSize

# Systeemlogboek doorzoeken op schijf- en controllerfouten van de laatste 7 dagen
$start = (Get-Date).AddDays(-7)
Get-WinEvent -FilterHashtable @{
    LogName   = 'System'
    Id        = 7, 51, 129, 153
    StartTime = $start
} -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, ProviderName, Message -First 10 |
    Format-Table -Wrap
```

Als blijkt dat `WSearch` of `SysMain` de oorzaak is op een trage schijf, kun je de service tijdelijk stoppen om het directe effect op de wachtrij te testen.

```powershell change admin
# Tijdelijk stoppen van SysMain om te testen of de 100% schijfbelasting direct zakt
Stop-Service -Name SysMain -Force
```

## Voorbeeld

In onderstaande uitvoer is de schijf zelf gezond (`Healthy`), maar laten herhaalde `Event ID 129`-meldingen zien dat de opslagcontroller (`stornvme`) de schijf telkens moet resetten, wat 100% actieve tijd met nul doorvoer verklaart.

```text output
FriendlyName            MediaType HealthStatus OperationalStatus
------------            --------- ------------ -----------------
SAMSUNG MZVLQ512HBLU    SSD       Healthy      OK

TimeCreated         Id  ProviderName Message
-----------         --  ------------ -------
15-12-2026 08:41:12 129 stornvme     Reset to device, \Device\RaidPort0, was issued.
15-12-2026 08:41:45 129 stornvme     Reset to device, \Device\RaidPort0, was issued.
15-12-2026 08:42:19 129 stornvme     Reset to device, \Device\RaidPort0, was issued.
```

## Veelvoorkomende fouten

- **Blind `SysMain` en `WSearch` permanent uitschakelen op moderne SSD's**: op een gezonde NVMe-SSD veroorzaken deze services zelden 100% belasting; uitschakelen verbergt dan alleen het symptoom van een onderliggende driver- of firmwarefout.
- **100% actieve tijd verwarren met hoge doorvoer**: wanneer Taakbeheer 100% actieve tijd toont maar slechts 0,1 MB/s lees- of schrijfsnelheid, wijst dat vrijwel altijd op een hangende schijf, slechte sectoren of een controller-reset (`Event ID 129`/`153`).
- **Onvoldoende RAM over het hoofd zien**: als het fysieke geheugen vol zit, schrijft Windows continu naar `pagefile.sys`. Controleer daarom altijd tegelijkertijd het geheugengebruik en de hard faults per seconde.
- **Geen back-up maken bij Event ID 7 of oplopende leesfouten**: bij fysieke leesfouten kan een uitgebreide schijfcontrole (`chkdsk /r`) de schijf definitief laten uitvallen. Stel eerst gebruikersdata veilig.

## Controle achteraf

Controleer na het bijwerken van de opslagdriver, het afronden van updates of het aanpassen van een service of de schijfwachtrij structureel onder de `1` blijft.

```powershell safe
# Verifiëren dat de gemiddelde wachtrijlengte genormaliseerd is
(Get-Counter '\PhysicalDisk(_Total)\Avg. Disk Queue Length' -SampleInterval 2 -MaxSamples 3).CounterSamples |
    Select-Object Timestamp, @{Name='QueueLength'; Expression={[math]::Round($_.CookedValue, 2)}}
```

---
id: win-trbl-hoge-cpu-antimalware-service
title: Hoge CPU- of schijfbelasting door MsMpEng.exe analyseren
category: windows
subcategory: Beveiliging en Endpoint
description: Gebruik New-MpPerformanceRecording en Get-MpPerformanceReport om precies te meten welke bestanden, mappen of processen Microsoft Defender (MsMpEng.exe) overbelasten.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Microsoft Defender]
tags: [msmpeng, defender, antimalware-service, get-mpperformancereport, new-mpperformancerecording, hoge-cpu, prestaties, troubleshooting]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-defender-mpcomputerstatus, win-trbl-100-procent-schijfgebruik-windows, taakbeheer-gebruiken-prestaties-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het proces `MsMpEng.exe` (Antimalware Service Executable) verzorgt de realtime bescherming van Microsoft Defender. Op ontwikkelwerkstations, build-machines of clients met zware databases kan realtime scannen zorgen voor hoge CPU-belasting en trage applicaties. In plaats van op de gok mappen uit te sluiten, biedt Windows een ingebouwde performance analyzer waarmee je exact meet welke paden, extensies en processen de scantijd veroorzaken.

## Belangrijkste onderdelen en parameters

Met twee PowerShell-cmdlets uit de standaard `Defender`-module neem je een korte ETL-trace op en genereer je een overzichtelijk prestatierapport.

| Cmdlet / Parameter | Functie |
| --- | --- |
| `New-MpPerformanceRecording -RecordTo` | Start een realtime opname van alle Defender-scans naar een `.etl`-bestand |
| `Get-MpPerformanceReport -Path` | Analyseert het opgenomen `.etl`-bestand |
| `-TopFiles <n>` | Toont de bestanden die gezamenlijk de meeste scantijd kostten |
| `-TopExtensions <n>` | Groepeert de scantijd per bestandsextensie (bijv. `.log`, `.tmp`, `.jar`) |
| `-TopProcesses <n>` | Laat zien welke processen de meeste scan-triggers veroorzaakten |
| `-TopScans <n>` | Toont de langzaamste individuele scanacties |

## Stappenplan en commando's

Start een PowerShell-sessie als administrator op het moment dat de vertraging optreedt. Maak een tijdelijke map aan en neem gedurende 30 tot 60 seconden het gedrag van `MsMpEng.exe` op terwijl de vertragende actie draait.

```powershell change admin
# Map aanmaken en Defender-prestatieopname starten (druk op Enter om te stoppen)
New-Item -Path 'C:\Temp' -ItemType Directory -Force | Out-Null
New-MpPerformanceRecording -RecordTo 'C:\Temp\DefenderPerf.etl'
```

Zodra je de opname hebt gestopt, analyseer je het ETL-bestand met `Get-MpPerformanceReport` om de grootste veroorzakers zichtbaar te maken.

```powershell safe
# Top 10 bestanden, extensies en processen met hoogste Defender-scantijd tonen
Get-MpPerformanceReport -Path 'C:\Temp\DefenderPerf.etl' -TopFiles 10 -TopExtensions 10 -TopProcesses 10
```

Controleer daarna welke uitsluitingen en instellingen momenteel al op de client actief zijn. Overleg met de securitybeheerder voordat je een gerichte uitsluiting toevoegt, of verplaats ontwikkelmappen bij voorkeur naar een Dev Drive met Performance Mode op Windows 11.

```powershell safe
# Huidige Defender-uitsluitingen en scaninstellingen controleren
Get-MpPreference | Select-Object ExclusionPath, ExclusionProcess, ExclusionExtension, ScanAvgCPULoadFactor | Format-List
```

## Voorbeeld

De onderstaande voorbeelduitvoer van `Get-MpPerformanceReport` maakt direct duidelijk dat een lokale build-tool duizenden tijdelijke `.obj`- en `.pdb`-bestanden genereert die telkens opnieuw door Defender worden gescand.

```text output
TopFiles:
Count TotalDuration MinDuration AverageDuration MaxDuration MedianDuration Path
----- ------------- ----------- --------------- ----------- -------------- ----
  412       8420 ms        5 ms           20 ms      184 ms          14 ms C:\Dev\ProjectA\build\temp\app.pdb
  389       6115 ms        4 ms           15 ms      112 ms          11 ms C:\Dev\ProjectA\build\temp\core.obj

TopExtensions:
Count TotalDuration MinDuration AverageDuration MaxDuration MedianDuration Extension
----- ------------- ----------- --------------- ----------- -------------- ---------
 1840      24510 ms        2 ms           13 ms      184 ms           9 ms .obj
  912      14230 ms        3 ms           15 ms      140 ms          11 ms .pdb

TopProcesses:
Count TotalDuration MinDuration AverageDuration MaxDuration MedianDuration ProcessPath
----- ------------- ----------- --------------- ----------- -------------- -----------
 2752      38740 ms        2 ms           14 ms      184 ms          10 ms \Device\HarddiskVolume3\Program Files\BuildTool\compiler.exe
```

## Veelvoorkomende fouten

- **Realtime beveiliging volledig uitschakelen**: dit lost de klacht schijnbaar op, maar laat de werkplek onbeschermd achter en wordt door Intune of GPO meestal binnen enkele minuten teruggedraaid.
- **Te brede uitsluitingen aanmaken (zoals `C:\` of `C:\Users`)**: brede pad-uitsluitingen vormen een ernstig beveiligingsrisico. Beperk uitsluitingen tot specifieke, door de leverancier gedocumenteerde paden of gebruik Dev Drive op Windows 11.
- **Lokaal uitsluitingen wijzigen terwijl Intune of GPO dit overschrijft**: in beheerde omgevingen met Tamper Protection of centraal beleid worden lokale `Add-MpPreference`-wijzigingen geblokkeerd of overschreven. Voer goedgekeurde uitsluitingen altijd door via het centrale beleid.
- **Vergeten het `.etl`-bestand op te ruimen**: opnamebestanden kunnen tientallen tot honderden megabytes groot worden. Verwijder `C:\Temp\DefenderPerf.etl` na de analyse.

## Controle achteraf

Verwijder het tijdelijke opnamebestand en controleer na het toepassen van de oplossing of het CPU-gebruik van `MsMpEng.exe` binnen normale grenzen blijft en of Defender volledig actief is.

```powershell safe
# Tijdelijk ETL-bestand verwijderen en Defender-status verifiëren
Remove-Item -Path 'C:\Temp\DefenderPerf.etl' -ErrorAction SilentlyContinue
Get-MpComputerStatus | Select-Object AMServiceEnabled, RealTimeProtectionEnabled, AntivirusSignatureLastUpdated
```

---
id: win-trbl-windows-update-fout-0x80070005-0x8024
title: Veelvoorkomende Windows Update-foutcodes gericht oplossen
category: windows
subcategory: Diagnostiek en Herstel
description: Los de Windows Update-foutcodes 0x80070005, 0x800f081f, 0x80240034 en 0x80070070 gericht op met de juiste herstelstappen voor rechten, component store, cache en schijfruimte.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Windows Update, DISM]
tags: [windows-update, 0x80070005, 0x800f081f, 0x80240034, 0x80070070, dism, sfc, softwaredistribution, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-update-client-logboek-reset, win-trbl-100-procent-schijfgebruik-windows]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Update-fouten worden vaak bestreden met een algemene herstart, terwijl de hexadecimale foutcode meestal direct aangeeft welk subsysteem faalt. Door foutcodes zoals `0x80070005`, `0x800f081f`, `0x80240034` en `0x80070070` eerst correct te classificeren, kies je meteen de juiste herstelactie en voorkom je onnodige herinstallaties.

## Belangrijkste onderdelen en parameters

Elke foutcode hoort bij een specifieke oorzaak en vraagt om een eigen aanpak.

| Foutcode | Betekenis | Meest waarschijnlijke oorzaak | Eerste herstelactie |
| --- | --- | --- | --- |
| `0x80070005` | `E_ACCESSDENIED` | Geblokkeerde map- of registerrechten, of beveiligingssoftware | Controleren van beheerrechten, security-agents en ACL's |
| `0x800f081f` | `CBS_E_SOURCE_MISSING` | Corrupte component store of ontbrekende installatiebron (bijv. .NET 3.5) | `DISM /RestoreHealth` (eventueel met ISO-bron) en `sfc /scannow` |
| `0x80240034` | `WU_E_DOWNLOAD_FAILED` | Onderbroken download, proxy/firewall of corrupte updatecache | Update-services stoppen en `SoftwareDistribution` hernoemen |
| `0x80070070` | `ERROR_DISK_FULL` | Te weinig vrije ruimte op `C:` of op de WinRE-/systeempartitie | Schijfruimte vrijmaken en partitiegrootte controleren |

## Stappenplan en commando's

Controleer bij `0x80070070` altijd eerst zowel het systeemvolume `C:` als eventuele kleine herstelpartities.

```powershell safe
# Vrije ruimte op station C en overzicht van alle partities op schijf 0 tonen
Get-Volume -DriveLetter C | Select-Object DriveLetter,
    @{Name='GrootteGB'; Expression={[math]::Round($_.Size / 1GB, 2)}},
    @{Name='VrijGB'; Expression={[math]::Round($_.SizeRemaining / 1GB, 2)}}

Get-Partition -DiskNumber 0 | Select-Object PartitionNumber, Type,
    @{Name='GrootteMB'; Expression={[math]::Round($_.Size / 1MB, 0)}} | Format-Table -AutoSize
```

Herstel bij `0x800f081f` de Windows Component Store met `DISM` en controleer daarna de systeembestanden met `sfc`. Als de client geen directe toegang tot Windows Update heeft (bijvoorbeeld bij WSUS), geef je een gemounte Windows-ISO als bron op.

```cmd admin
DISM /Online /Cleanup-Image /RestoreHealth
sfc /scannow
```

Reset bij `0x80240034` of hardnekkige cachefouten de updatecache door de services te stoppen en de mappen `SoftwareDistribution` en `catroot2` te hernoemen.

```powershell change admin
# Windows Update-services stoppen en cachemappen schoon hernoemen
Stop-Service -Name wuauserv, bits, cryptsvc -Force
Rename-Item -Path 'C:\Windows\SoftwareDistribution' -NewName 'SoftwareDistribution.old' -ErrorAction Stop
Rename-Item -Path 'C:\Windows\System32\catroot2' -NewName 'catroot2.old' -ErrorAction Stop
Start-Service -Name cryptsvc, bits, wuauserv
```

Bij `0x80070005` genereer je het leesbare Windows Update-logboek om te zien op welk pad of welke sleutel de toegang wordt geweigerd.

```powershell safe
# Leesbaar Windows Update-logboek aanmaken op het bureaublad en filteren op foutcodes
Get-WindowsUpdateLog -LogPath 'C:\Temp\WindowsUpdate.log'
Select-String -Path 'C:\Temp\WindowsUpdate.log' -Pattern '0x80070005|0x800f081f|0x80240034|0x80070070' |
    Select-Object -Last 10
```

## Voorbeeld

Hieronder zie je een succesvol herstel van de component store met `DISM` gevolgd door `sfc /scannow` nadat foutcode `0x800f081f` optrad bij een cumulatieve update.

```text output
Deployment Image Servicing and Management tool
Version: 10.0.22621.2792

Image Version: 10.0.22631.4317

[==========================100.0%==========================] The restore operation completed successfully.
The operation completed successfully.

Beginning verification phase of system scan.
Verification 100% complete.

Windows Resource Protection found corrupt files and successfully repaired them.
```

## Veelvoorkomende fouten

- **`SoftwareDistribution` verwijderen terwijl `wuauserv` nog draait**: dit mislukt door vergrendelde bestanden. Stop altijd eerst `wuauserv`, `bits` en `cryptsvc` voordat je de mappen hernoemt.
- **Alleen naar de vrije ruimte van `C:` kijken bij `0x80070070`**: cumulatieve updates voor WinRE kunnen ook falen als de verborgen Recovery-partitie minder dan 250 MB vrije ruimte heeft.
- **`DISM /RestoreHealth` draaien zonder bron in een afgesloten WSUS-netwerk**: zonder internettoegang faalt `DISM` vaak met dezelfde fout `0x800f081f`. Gebruik dan `/Source:WIM:D:\sources\install.wim:1 /LimitAccess` vanaf een gemounte ISO van exact dezelfde Windows-versie.
- **Oude `.old`-mappen laten staan**: nadat updates weer succesvol zijn geïnstalleerd, verwijder je `SoftwareDistribution.old` en `catroot2.old` om schijfruimte terug te winnen.

## Controle achteraf

Start handmatig een nieuwe updatecontrole en verifieer in de updategeschiedenis of de meest recente installatie zonder foutcode is afgerond.

```powershell safe
# Laatste 5 geïnstalleerde updates (hotfixes) en status van wuauserv controleren
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5 HotFixID, Description, InstalledOn
Get-Service -Name wuauserv, bits, cryptsvc | Select-Object Name, Status
```

---
id: win-trbl-msi-fout-1603-1618-installatie
title: MSI-installatiefouten (1603, 1618, 1625, 1722) herkennen en oplossen
category: windows
subcategory: Apparaatbeheer en Intune
description: Herken de meest voorkomende Windows Installer-foutcodes (1603, 1618, 1625 en 1722) en spoor de exacte oorzaak op via uitgebreide MSI-logbestanden.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, MSI, Windows Installer]
tags: [msiexec, fout-1603, fout-1618, fout-1625, fout-1722, windows-installer, installatielog, return-value-3, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-trbl-windows-update-fout-0x80070005-0x8024, taakbeheer-gebruiken-prestaties-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij software-uitrol via Intune, SCCM of handmatige installatie stopt Windows Installer (`msiexec.exe`) regelmatig met een numerieke foutcode. Zonder logboek blijft een melding als fout `1603` nietszeggend. Door de betekenis van de codes `1603`, `1618`, `1625` en `1722` te kennen en altijd een uitgebreid verbose logboek uit te lezen op `Return value 3`, vind je binnen enkele minuten de exacte oorzaak.

## Belangrijkste onderdelen en parameters

Onderstaande tabel vat de vier meest voorkomende MSI-foutcodes en hun directe aanpak samen.

| MSI-foutcode | Officiele naam | Betekenis in de praktijk | Eerste controle |
| --- | --- | --- | --- |
| `1603` | `ERROR_INSTALL_FAILURE` | Algemene fatale fout tijdens installatie (vergrendeld bestand, rechten, oude versie, te weinig ruimte) | Verbose logboek doorzoeken op `Return value 3` |
| `1618` | `ERROR_INSTALL_ALREADY_RUNNING` | Er loopt al een andere MSI-installatie of een vastgelopen `msiexec`-proces | Actieve `msiexec.exe`-processen en `msiserver`-service checken |
| `1625` | `ERROR_INSTALL_PACKAGE_REJECTED` | Installatie geblokkeerd door systeembeleid (GPO, AppLocker, WDAC of UAC) | Beleidsinstellingen en Event Viewer (`Application` / `AppLocker`) |
| `1722` | `ERROR_INSTALL_FAILURE` (Custom Action) | Een extern programma of script dat door het MSI-pakket wordt aangeroepen, faalt | Regels direct boven `Error 1722` in het MSI-logboek lezen |

## Stappenplan en commando's

Controleer bij fout `1618` eerst of er nog een andere installatie of een vastgelopen `msiexec`-proces op de achtergrond draait.

```powershell safe
# Controleren op actieve msiexec-processen en status van Windows Installer-service
Get-Process -Name msiexec -ErrorAction SilentlyContinue | Select-Object Id, StartTime, CPU
Get-Service -Name msiserver | Select-Object Name, Status, StartType
```

Start voor `1603`, `1625` of `1722` de installatie opnieuw met volledige verbose logging (`/l*v`) naar een lokale map zodat elk detail wordt vastgelegd.

```cmd admin
msiexec /i "C:\Temp\Applicatie.msi" /qn /l*v "C:\Temp\Applicatie-install.log"
```

Doorzoek het aangemaakte logboek vervolgens met PowerShell op `Return value 3`, de standaardmarkering van Windows Installer voor de stap waar de installatie is afgebroken, inclusief enkele regels context erboven.

```powershell safe
# Zoeken naar het exacte faalpunt (Return value 3) en foutcodes in het MSI-logboek
Select-String -Path 'C:\Temp\Applicatie-install.log' -Pattern 'Return value 3|Error 1722|Error 1625' -Context 6, 2
```

Controleer bij `1625` ook het Application-logboek op `MsiInstaller`-gebeurtenissen en eventuele Windows Installer-beleidssleutels in het register.

```powershell safe
# Laatste 5 MsiInstaller-meldingen uit het Application-logboek ophalen
Get-WinEvent -FilterHashtable @{ LogName = 'Application'; ProviderName = 'MsiInstaller' } -MaxEvents 5 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message | Format-List
```

## Voorbeeld

Onderstaande uitvoer van `Select-String` op het verbose logboek laat direct zien dat fout `1603` werd veroorzaakt doordat de doelmap geen schrijfrechten had voor de `SYSTEM`-account.

```text output
  C:\Temp\Applicatie-install.log:4821: MSI (s) (A4:1C) [10:12:04:112]: Executing op: FileCopy(SourceName=app.dll,DestName=app.dll)
  C:\Temp\Applicatie-install.log:4822: Error 1310. Error writing to file: C:\Program Files\VendorApp\app.dll. Verify that you have access to that directory.
  C:\Temp\Applicatie-install.log:4823: MSI (s) (A4:1C) [10:12:04:118]: Product: VendorApp 4.2 -- Error 1310. Error writing to file: C:\Program Files\VendorApp\app.dll.
> C:\Temp\Applicatie-install.log:4826: Action ended 10:12:04: InstallFinalize. Return value 3.
  C:\Temp\Applicatie-install.log:4827: MSI (s) (A4:1C) [10:12:04:120]: User policy value 'DisableRollback' is 0
  C:\Temp\Applicatie-install.log:4828: MSI (s) (A4:1C) [10:12:04:125]: MainEngineThread is returning 1603
```

## Veelvoorkomende fouten

- **Fout `1603` als één specifieke fout behandelen**: `1603` is slechts de verzamelcode voor een afgebroken installatie. De echte oorzaak staat altijd 5 tot 20 regels boven `Return value 3` in het verbose logboek.
- **Meteen alle `msiexec.exe`-processen geforceerd afsluiten bij `1618`**: wacht eerst enkele minuten tot een lopende Intune- of Windows-update-installatie netjes is afgerond, anders riskeer je een half geïnstalleerde applicatie.
- **Logbestand proberen weg te schrijven naar een niet-bestaande map**: `msiexec /l*v` maakt geen ontbrekende bovenliggende mappen aan. Zorg dat `C:\Temp` vooraf bestaat.
- **Vergeten dat een oudere versie nog geopend is**: openstaande applicatiebestanden of actieve services van een vorige versie veroorzaken vaak `1603` bij een stille upgrade (`/qn`).

## Controle achteraf

Controleer na het oplossen van de oorzaak en het opnieuw uitvoeren van de installatie of het logboek eindigt met `MainEngineThread is returning 0` (of `3010` bij een vereiste herstart) en of de applicatie correct is geregistreerd.

```powershell safe
# Controleren op succesvolle afsluitcode in het logboek
Select-String -Path 'C:\Temp\Applicatie-install.log' -Pattern 'MainEngineThread is returning' | Select-Object -Last 1
```

---
id: win-trbl-geluid-video-stutter-dpc-latency
title: Krakerig geluid en haperende video onderzoeken op DPC-latency
category: windows
subcategory: Diagnostiek en Herstel
description: Onderzoek krakerig geluid, audio-dropouts en haperende video op Windows 11 door hoge DPC- en ISR-latency van stuurprogramma's te meten met Windows Performance Recorder.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, WPR, Audio, Drivers]
tags: [dpc-latency, isr, geluid-kraakt, audio-stutter, wpr, performance-recorder, drivers, energiebeheer, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-audio-uitvoer-invoer-diagnose, win-trbl-scherm-flikkert-dwm-gpu-reset, win-trbl-usb-apparaat-descriptor-fout-43]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer audio op een Windows 11-werkstation kraakt, hapert of korte dropouts vertoont tijdens videovergaderingen of het afspelen van media, ligt de oorzaak vaak niet bij de luidsprekers of headset zelf. Een slecht geprogrammeerde kerneldriver (zoals een wifi-, GPU- of energiebeheerdriver) kan de processor te lang bezet houden met Deferred Procedure Calls (DPC's) of Interrupt Service Routines (ISR's), waardoor de realtime audiobuffer leegloopt. Met ingebouwde Windows-diagnosetools spoor je deze driver gericht op.

## Belangrijkste onderdelen en parameters

Onderstaande begrippen en standaard aanwezige Windows-tools helpen bij het isoleren van DPC-latency.

| Onderdeel | Functie | Relevantie bij audio/video-stutter |
| --- | --- | --- |
| `DPC` / `ISR` | Kernel-interruptafhandeling door drivers | Te lange uitvoertijd (> 1-2 ms) blokkeert realtime audiostreaming |
| `wpr.exe` | Windows Performance Recorder (ingebouwd) | Legt kernel- en audio-events vast in een `.etl`-trace |
| `powercfg /energy` | Energie-efficiëntierapport | Signaleert foutieve USB-suspend, processor-throttling en driver-waarschuwingen |
| `ndis.sys` / `nvlddmkm.sys` / `ACPI.sys` | Veelvoorkomende kerneldrivers | Bekende veroorzakers bij verouderde wifi-, GPU- of BIOS-firmware |
| `AudioSrv` / `Audiosrv` | Windows Audio-service | Verwerkt de audiobuffers die door DPC-pieken worden verstoord |

## Stappenplan en commando's

Inventariseer eerst het actieve energiebeheerschema en de geïnstalleerde driverversies van netwerk-, beeldscherm- en audioapparaten.

```powershell safe
# Actief energiebeheerschema en relevante driverversies opvragen
powercfg /getactivescheme

Get-CimInstance -ClassName Win32_PnPSignedDriver |
    Where-Object { $_.DeviceClass -in @('MEDIA', 'Net', 'Display') -and $_.DriverVersion } |
    Select-Object DeviceClass, DeviceName, DriverVersion, DriverDate |
    Sort-Object DeviceClass | Format-Table -AutoSize
```

Neem vervolgens tijdens het optreden van het gekraak een korte trace op van 20 tot 30 seconden met `wpr.exe` (Windows Performance Recorder). Dit `.etl`-bestand kun je daarna openen in Windows Performance Analyzer (`wpa.exe` uit de Windows ADK) onder *Computation -> DPC/ISR*.

```cmd admin
wpr -start GeneralProfile -start Audio -filemode
```

Laat de hapering optreden (bijvoorbeeld door een audio- of videostream af te spelen) en stop daarna de opname naar een `.etl`-bestand.

```cmd admin
wpr -stop C:\Temp\audio-dpc-trace.etl
```

Genereer aanvullend een 60-seconden energierapport om te controleren of energiebesparingsfuncties zoals PCI Express Link State Power Management of USB Selective Suspend verstoringen veroorzaken.

```cmd admin
powercfg /energy /output C:\Temp\energy-report.html /duration 60
```

## Voorbeeld

Hieronder zie je de uitvoer van de driverinventarisatie en de bevestiging van een geslaagde `wpr`-opname op een Windows 11-laptop waarbij een verouderde wifi-driver (`Netwtw10.sys`) DPC-pieken van ruim 4 milliseconden veroorzaakte.

```text output
Power Scheme GUID: 381b4222-f694-41f0-9685-ff5bb260df2e  (Balanced)

DeviceClass DeviceName                              DriverVersion   DriverDate
----------- ----------                              -------------   ----------
Display     Intel(R) Iris(R) Xe Graphics            31.0.101.4255   16-03-2023 01:00:00
MEDIA       Realtek(R) Audio                        6.0.9484.1      21-02-2023 01:00:00
Net         Intel(R) Wi-Fi 6E AX211 160MHz          22.170.0.3      12-09-2022 01:00:00

WPR: Trace saved successfully to C:\Temp\audio-dpc-trace.etl
```

## Veelvoorkomende fouten

- **Alleen de audiodriver herinstalleren**: het geluid kraakt weliswaar, maar in de praktijk is vaak de wifi-, Bluetooth-, Thunderbolt-dock- of GPU-driver de echte veroorzaker van de DPC-piek.
- **BIOS/UEFI- en chipset-updates overslaan**: hoge latency in `ACPI.sys` wordt bijna altijd veroorzaakt door een verouderd BIOS of een foutieve accubeheerdriver van de laptopfabrikant.
- **Te lang opnemen met `wpr.exe`**: een kerneltrace groeit snel in omvang. Houd de opname bij voorkeur tussen de 15 en 45 seconden terwijl het probleem hoorbaar is.
- **Audio-enhancements van derden vergeten**: schakel bij twijfel tijdelijk *Audioverbeteringen* (Audio Enhancements) uit in de geluidsinstellingen van Windows 11 om DSP-problemen uit te sluiten.

## Controle achteraf

Test na het bijwerken van de gevonden driver (of het uitschakelen van het verdachte apparaat ter verificatie) opnieuw met een geluids- of videostream en ruim de tijdelijke tracebestanden op.

```powershell safe
# Controleren of alle audio- en netwerkapparaten foutloos werken en trace opruimen
Get-PnpDevice -Class MEDIA, Net, Display | Where-Object { $_.Status -ne 'OK' } | Select-Object Class, FriendlyName, Status
Remove-Item -Path 'C:\Temp\audio-dpc-trace.etl', 'C:\Temp\energy-report.html' -ErrorAction SilentlyContinue
```

---
id: win-trbl-usb-apparaat-descriptor-fout-43
title: USB-apparaat wordt niet herkend (Code 43) oplossen
category: windows
subcategory: Apparaatbeheer en Intune
description: Los de foutmelding 'USB-apparaat wordt niet herkend' (Code 43 / Device Descriptor Request Failed) op via een hardware power-cycle, USB Root Hub-reset en drivercontrole.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, USB, PnP]
tags: [usb, code-43, device-descriptor-request-failed, root-hub, pnpdevice, pnputil, hardware, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-externe-monitor-dock-diagnose, win-trbl-geluid-video-stutter-dpc-latency]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De melding *USB-apparaat wordt niet herkend* met in Apparaatbeheer de status `Unknown USB Device (Device Descriptor Request Failed)` en foutcode `43` betekent dat Windows geen geldige hardware-identificatie (USB-descriptor) van het aangesloten apparaat terugkrijgt. Dit kan komen door een vastgelopen USB-controller, een stroomprobleem op de poort of een defecte kabel/dock. Met een vaste volgorde van fysieke en softwarematige resets verhelp je dit probleem snel.

## Belangrijkste onderdelen en parameters

Onderstaande commando's en statuswaarden helpen om het getroffen USB-apparaat en de bovenliggende controller te identificeren.

| Onderdeel | Functie | Gebruik bij Code 43 |
| --- | --- | --- |
| `Get-PnpDevice -Status Error` | Toont alle apparaten met een foutstatus | Vindt direct `Unknown USB Device` en de `InstanceId` |
| `DEVPKEY_Device_ProblemCode` | PnP-eigenschap met de numerieke probleemcode | Bevestigt foutcode `43` (`CM_PROB_FAILED_POST_START`) |
| `Disable-PnpDevice` / `Enable-PnpDevice` | Herstart een USB-apparaat of USB Root Hub | Reset de software-enumeratie zonder herstart |
| `pnputil /scan-devices` | Dwingt Windows opnieuw naar aangesloten hardware te scannen | Herkent het apparaat opnieuw na een reset |
| Hardware power-cycle | Volledige spanningsontlading van laptop/dock | Reset vastgelopen USB-C / xHCI-controllers |

## Stappenplan en commando's

Sluit eerst fysieke oorzaken uit: test het apparaat op een andere USB-poort rechtstreeks op de pc (zonder hub of dock) en met een andere kabel. Voer bij een laptop of USB-C-dock een volledige power-cycle uit door de voeding en alle USB-kabels los te koppelen en de aan/uit-knop 15 tot 20 seconden ingedrukt te houden.

Controleer daarna met PowerShell welke apparaten een foutcode rapporteren.

```powershell safe
# Alle apparaten met foutstatus en hun PnP-probleemcode tonen
Get-PnpDevice -Status Error | ForEach-Object {
    $code = (Get-PnpDeviceProperty -InstanceId $_.InstanceId -KeyName 'DEVPKEY_Device_ProblemCode').Data
    [PSCustomObject]@{
        Class        = $_.Class
        FriendlyName = $_.FriendlyName
        ProblemCode  = $code
        InstanceId   = $_.InstanceId
    }
} | Format-Table -AutoSize
```

Verwijder het foutieve spookapparaat of reset de bijbehorende USB-controller (`USB Root Hub`) via PowerShell en laat Windows opnieuw naar hardware scannen. Let op: bij het uitschakelen van een USB Root Hub vallen tijdelijk ook muis of toetsenbord op die hub uit; voer daarom disable en enable altijd in één opdrachtregel achter elkaar uit.

```powershell change admin
# Foutief USB-apparaat opnieuw initialiseren op basis van gevonden InstanceId
$id = 'USB\VID_0000&PID_0002\5&1A2B3C4D&0&3'
Disable-PnpDevice -InstanceId $id -Confirm:$false
Start-Sleep -Seconds 3
Enable-PnpDevice -InstanceId $id -Confirm:$false

# Nieuwe hardware-scan forceren
pnputil /scan-devices
```

Als het probleem vooral optreedt nadat de pc uit slaapstand komt, controleer dan de instelling voor USB Selective Suspend in het actieve energiebeheerschema.

```cmd safe
powercfg /query SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226
```

## Voorbeeld

De voorbeelduitvoer toont hoe het foutieve USB-apparaat met `ProblemCode 43` wordt geïdentificeerd voordat de reset en nieuwe scan worden uitgevoerd.

```text output
Class FriendlyName                                        ProblemCode InstanceId
----- ------------                                        ----------- ----------
USB   Unknown USB Device (Device Descriptor Request Failed)        43 USB\VID_0000&PID_0002\5&1A2B3C4D&0&3

Microsoft PnP Utility
Scanning the system for any hardware changes...
Scan completed successfully.
```

## Veelvoorkomende fouten

- **Een USB Root Hub uitschakelen zonder automatisch weer in te schakelen**: als je een Root Hub handmatig uitschakelt waarop je eigen muis en toetsenbord zitten, kun je het apparaat niet meer inschakelen zonder herstart. Combineer `Disable-PnpDevice` en `Enable-PnpDevice` altijd in één scriptregel.
- **Alleen 'Opnieuw opstarten' vergeten te onderscheiden van 'Afsluiten'**: door Snel opstarten (Fast Startup) in Windows blijft de kernelstatus bij normaal afsluiten bewaard. Kies altijd voor *Opnieuw opstarten* of een echte spanningsloze power-cycle.
- **Te zwakke USB-voeding negeren**: externe harde schijven, webcams of docks via een ongevoede USB-hub krijgen soms te weinig stroom om hun USB-descriptor te versturen, wat exact foutcode 43 oplevert.
- **Defect apparaat blijven troubleshooten in Windows**: als `VID_0000&PID_0002` ook op een tweede Windows-werkstation direct verschijnt, is de USB-controller of kabel van het apparaat zelf fysiek defect.

## Controle achteraf

Verifieer na de reset en hardware-scan dat er geen USB-apparaten meer in foutstatus staan en dat het apparaat met zijn echte naam en `Status = OK` wordt herkend.

```powershell safe
# Controleren of er nog USB-apparaten met fouten aanwezig zijn
Get-PnpDevice -Class USB | Where-Object { $_.Status -ne 'OK' } | Select-Object FriendlyName, Status, InstanceId
```

---
id: win-trbl-scherm-flikkert-dwm-gpu-reset
title: Grafische driver live resetten en DWM-crashes analyseren
category: windows
subcategory: Diagnostiek en Herstel
description: Herstel een bevroren of flikkerend beeldscherm zonder herstart met Win+Ctrl+Shift+B en onderzoek crashes van dwm.exe en grafische stuurprogramma's via Event Viewer.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, GPU, DWM, Event Viewer]
tags: [dwm, gpu-reset, win-ctrl-shift-b, scherm-flikkert, event-id-4101, event-id-1000, tdr, beeldschermdriver, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-externe-monitor-dock-diagnose, win-trbl-geluid-video-stutter-dpc-latency, taakbeheer-gebruiken-prestaties-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een zwart scherm, flikkerend beeld of vastgelopen gebruikersinterface op Windows 10 of 11 betekent niet altijd dat het hele besturingssysteem is gecrasht. Vaak hangt alleen het grafische stuurprogramma (WDDM) of Desktop Window Manager (`dwm.exe`). Met de ingebouwde sneltoets `Win+Ctrl+Shift+B` herstart je de grafische stack live zonder openstaande documenten te verliezen, waarna je de achterliggende oorzaak in de logboeken analyseert.

## Belangrijkste onderdelen en parameters

Onderstaande gebeurtenissen en componenten laten zien wat er misging in de grafische pijplijn.

| Onderdeel | Locatie / Event ID | Betekenis |
| --- | --- | --- |
| `Win+Ctrl+Shift+B` | Sneltoets in Windows | Herstart de grafische driver en ververst de display-uitvoer |
| Event ID `4101` (`Display`) | `System`-logboek | TDR-herstel: beeldschermstuurprogramma reageerde niet meer en is hersteld |
| Event ID `1000` (`Application Error`) | `Application`-logboek | Crash van een applicatie of `dwm.exe` (Desktop Window Manager) |
| `Win32_VideoController` | WMI / CIM-klasse | Toont actieve GPU's, driverversie, datum en huidige status |
| `TDR` (Timeout Detection and Recovery) | Windows grafische kernel | Reset de GPU automatisch als deze langer dan 2 seconden niet reageert |

## Stappenplan en commando's

Druk bij een zwart, bevroren of flikkerend scherm eerst op **Win + Ctrl + Shift + B**. Het scherm knippert ongeveer één seconde zwart en geeft een korte pieptoon zodra de grafische driver opnieuw is gestart. Geopende applicaties blijven behouden.

Onderzoek zodra je weer beeld hebt (of op afstand via PowerShell Remoting) de grafische drivers en de meest recente `4101`- en `dwm.exe`-fouten.

```powershell safe
# Geïnstalleerde GPU's en driverversies opvragen
Get-CimInstance -ClassName Win32_VideoController |
    Select-Object Name, DriverVersion, DriverDate, Status, CurrentHorizontalResolution, CurrentVerticalResolution |
    Format-Table -AutoSize

# Controleren op TDR-resets (Event ID 4101) in het System-logboek
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 4101 } -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, ProviderName, Message | Format-List
```

Controleer daarnaast of `dwm.exe` recent is gecrasht in het `Application`-logboek.

```powershell safe
# Zoeken naar recente crashes van dwm.exe (Event ID 1000)
Get-WinEvent -FilterHashtable @{ LogName = 'Application'; Id = 1000 } -MaxEvents 25 -ErrorAction SilentlyContinue |
    Where-Object { $_.Message -match 'dwm\.exe' } |
    Select-Object TimeCreated, Id, Message | Format-List
```

Als crashes samenhangen met corrupte systeembestanden of een defecte driverupdate, herstel je de systeembestanden en werk je de GPU-driver bij (of rol je een problematische driver terug via Apparaatbeheer).

```cmd admin
sfc /scannow
```

## Voorbeeld

Onderstaande uitvoer toont herhaalde `Event ID 4101`-gebeurtenissen voor de Intel-displaydriver (`igfxn`), wat direct aangeeft dat de grafische driver door TDR moest worden hersteld.

```text output
Name                         DriverVersion  DriverDate          Status CurrentHorizontalResolution CurrentVerticalResolution
----                         -------------  ----------          ------ --------------------------- -------------------------
Intel(R) Iris(R) Xe Graphics 31.0.101.4502  15-06-2023 02:00:00 OK     1920                        1080

TimeCreated  : 15-12-2026 09:05:14
ProviderName : Display
Message      : Display driver igfxn stopped responding and has successfully recovered.
```

## Veelvoorkomende fouten

- **Direct de aan/uit-knop ingedrukt houden bij zwart beeld**: een harde uitschakeling leidt tot dataverlies en mogelijke bestandssysteemfouten. Probeer altijd eerst `Win+Ctrl+Shift+B`.
- **Vergeten de dock-firmware en beeldschermkabel mee te nemen**: bij laptops op een USB-C- of Thunderbolt-dock wordt schermflikkering vaak veroorzaakt door bandbreedteproblemen of verouderde dock-firmware, zonder dat `Event ID 4101` optreedt.
- **Alleen de dedicated GPU updaten op hybride laptops**: laptops met zowel een geïntegreerde GPU (Intel/AMD) als een losse GPU (NVIDIA/AMD) sturen het bureaublad en `dwm.exe` meestal aan via de geïntegreerde GPU. Update daarom altijd beide drivers.
- **Hardwareversnelling in browsers of Teams negeren**: als `dwm.exe` of de GPU alleen crasht bij videobellen of specifieke websites, test dan of het tijdelijk uitschakelen van hardwareversnelling in die app het probleem stopt totdat een nieuwere driver beschikbaar is.

## Controle achteraf

Controleer na het bijwerken van de GPU-driver en een herstart of alle beeldschermadapters de status `OK` hebben en of er tijdens normaal gebruik geen nieuwe `4101`- of `dwm.exe`-meldingen meer verschijnen.

```powershell safe
# Status van Display-apparaten en actieve dwm-instantie verifiëren
Get-PnpDevice -Class Display | Select-Object FriendlyName, Status, InstanceId | Format-Table -AutoSize
Get-Process -Name dwm | Select-Object Id, ProcessName, WorkingSet64
```

---
id: win-trbl-aanmelden-traag-welkom-scherm
title: Traag aanmelden ('Welkom'-scherm) op domein-clients diagnosticeren
category: windows
subcategory: Register en Beleid
description: Diagnosticeer langdurige aanmeldtijden op domein-werkstations door Group Policy-verwerking, gebruikersprofielen, DNS-resolutie en aanmeldscripts systematisch te meten.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Active Directory, Group Policy, DNS]
tags: [traag-aanmelden, welkom-scherm, gpo, group-policy, event-id-8001, gpresult, dns, gebruikersprofiel, troubleshooting]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-opstarttijd-analyseren-event-id-100, gpupdate-gpresult]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker op een domein-lid werkstation minutenlang blijft hangen op het scherm *Welkom* of *Wachten op de Groepsbeleidsclient*, is de oorzaak zelden de lokale hardware. Meestal wacht Windows op een trage of onbereikbare domeincontroller, een foutief geconfigureerde DNS-server, een groot zwervend profiel (roaming profile) of een Group Policy-extensie zoals een netwerkschijf-koppeling naar een niet-bestaande share. Met de operationele logboeken meet je op de seconde nauwkeurig welke fase de vertraging veroorzaakt.

## Belangrijkste onderdelen en parameters

Onderstaande logboeken en commando's splitsen de aanmeldtijd op in meetbare onderdelen.

| Onderdeel | Logboek / Commando | Wat zie je hierin |
| --- | --- | --- |
| Event ID `8001` | `Microsoft-Windows-GroupPolicy/Operational` | Totale verwerkingstijd in seconden van gebruikers-GPO's bij aanmelden |
| Event ID `5016` | `Microsoft-Windows-GroupPolicy/Operational` | Verwerkingstijd per Client-Side Extension (CSE), zoals Drive Maps of Scripts |
| `User Profile Service/Operational` | Event Viewer | Laadtijd van het gebruikersprofiel en eventuele time-outs bij netwerkprofielen |
| `gpresult /h` | CMD / PowerShell | Overzicht van toegepaste GPO's, WMI-filters en verwerkingstijden |
| `nltest /dsgetdc:` | CMD / PowerShell | Controleert welke domeincontroller en AD-site de client gebruikt |

## Stappenplan en commando's

Begin met het controleren van de DNS-instellingen en de gevonden domeincontroller. Een client die via een verkeerde primaire DNS-server (bijvoorbeeld een publieke DNS) of een domeincontroller op een andere locatie aanmeldt, loopt direct tegen lange time-outs aan.

```powershell safe
# DNS-servers van actieve netwerkadapters controleren
Get-DnsClientServerAddress -AddressFamily IPv4 |
    Where-Object { $_.ServerAddresses.Count -gt 0 } |
    Select-Object InterfaceAlias, ServerAddresses | Format-Table -AutoSize

# Actieve domeincontroller en AD-site opvragen
nltest /dsgetdc:$env:USERDNSDOMAIN
```

Lees vervolgens de totale GPO-aanmeldtijd (`Event ID 8001`) en de traagste Group Policy-extensies (`Event ID 5016`) uit het `GroupPolicy/Operational`-logboek.

```powershell safe
# Laatste 5 totale gebruikers-GPO-aanmeldtijden (Event ID 8001) tonen
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-GroupPolicy/Operational'
    Id      = 8001
} -MaxEvents 5 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Message | Format-List

# Traagste Group Policy Client-Side Extensions (Event ID 5016) van vandaag tonen
Get-WinEvent -FilterHashtable @{
    LogName   = 'Microsoft-Windows-GroupPolicy/Operational'
    Id        = 5016
    StartTime = (Get-Date).Date
} -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Message -First 10 | Format-List
```

Genereer daarna een volledig HTML-rapport van de toegepaste GPO's om exact te zien welke policy, drive mapping of aanmeldscript de vertraging veroorzaakt.

```cmd safe
gpresult /h C:\Temp\gpo-aanmeldanalyse.html /f
```

## Voorbeeld

In de onderstaande uitvoer duurt de gebruikersbeleidsverwerking 94 seconden (`Event ID 8001`), en laat `Event ID 5016` direct zien dat de extensie `Group Policy Drive Maps` ruim 82 seconden wachtte op een onbereikbare netwerkshare.

```text output
TimeCreated : 15-12-2026 08:31:42
Message     : Completed user policy processing for CONTOSO\j.bakker in 94 seconds.

TimeCreated : 15-12-2026 08:31:38
Message     : Completed Group Policy Drive Maps Extension Processing in 82410 milliseconds.

TimeCreated : 15-12-2026 08:30:14
Message     : Completed Registry Extension Processing in 312 milliseconds.
```

## Veelvoorkomende fouten

- **Een publieke DNS-server (zoals `8.8.8.8`) als secundaire DNS op domein-clients instellen**: als de primaire DNS één pakket mist, schakelt Windows over naar de publieke DNS, waarna Active Directory SRV-records niet meer worden gevonden en aanmelden minutenlang vertraagt.
- **Synchrone logon-scripts of Drive Maps op onbereikbare shares**: oude netwerkkoppelingen via Group Policy Preferences (GPP) met de optie *Vervangen* (Replace) in plaats van *Bijwerken* (Update) zorgen bij iedere aanmelding voor lange SMB-time-outs als een server is uitgefaseerd.
- **Vergeten dat 'Uitgebreide statusberichten' direct inzicht geven**: door via GPO of register (`VerboseStatus = 1` onder `HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System`) uitgebreide statusmeldingen in te schakelen, toont het aanmeldscherm direct op welke stap het blijft hangen.
- **Zware WMI-filters op elke GPO**: een slecht geoptimaliseerd WMI-filter (zoals een query op `Win32_Product`) vertraagt elke aanmelding aanzienlijk.

## Controle achteraf

Meet na het opschonen van foutieve DNS-instellingen, verouderde drive mappings of trage scripts opnieuw de verwerkingstijd bij een verse aanmelding via `Event ID 8001`.

```powershell safe
# Nieuwste Event ID 8001 controleren na aanpassing en heraanmelding
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-GroupPolicy/Operational'
    Id      = 8001
} -MaxEvents 1 | Select-Object TimeCreated, Message
```

---
id: win-trbl-klok-tijd-verkeerd-dualboot-rtc
title: Verkeerde kloktijd na dual-boot met Linux of lege BIOS-batterij oplossen
category: windows
subcategory: Register en Beleid
description: Los een structureel tijdsverschil van één of twee uur na dual-boot met Linux (UTC vs Local Time in RTC) of een terugspringende klok door een lege CMOS-batterij definitief op.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Register, Linux, NTP]
tags: [kloktijd, dual-boot, rtc, utc, realtimeisuniversal, w32tm, bios-batterij, cmos, tijdsynchronisatie, troubleshooting]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-kloktijd-tijdsynchronisatie-controleren, win-trbl-aanmelden-traag-welkom-scherm]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onjuiste systeemtijd op een Windows-client veroorzaakt niet alleen verwarring in e-mail en agenda's, maar breekt ook Kerberos-authenticatie, TLS-certificaten en Windows Update. Wanneer de klok na elke wissel tussen Linux en Windows precies één of twee uur verschilt, komt dit door een conflict in hoe beide besturingssystemen de hardwareklok (RTC) interpreteren. Springt de klok na spanningsloos staan juist terug naar een oud jaartal, dan is de CMOS/BIOS-batterij leeg.

## Belangrijkste onderdelen en parameters

Onderstaande tabel maakt het onderscheid tussen een RTC-tijdzoneconflict (dual-boot) en een hardwareprobleem (lege batterij) direct duidelijk.

| Symptoom | Oorzaak | Structurele oplossing |
| --- | --- | --- |
| Klok staat exact 1 uur (winter) of 2 uur (zomer) verkeerd na Linux-boot | Linux gebruikt standaard UTC in de RTC; Windows gebruikt standaard Local Time | Windows instellen op UTC via `RealTimeIsUniversal = 1` |
| Klok springt na uitschakelen terug naar bijv. `01-01-2022` of `00:00` | Lege CMOS-batterij (meestal knoopcel CR2032) op het moederbord | Batterij vervangen, BIOS-tijd instellen en `w32tm /resync` uitvoeren |
| Klok loopt langzaam weg op een domein-pc | `w32time`-service gestopt of geen bereik naar NTP/PDC-emulator | `w32tm /query /status` controleren en tijdsynchronisatie herstellen |

## Stappenplan en commando's

Controleer eerst de huidige tijdzone, de status van de Windows Time-service (`w32time`) en of `RealTimeIsUniversal` al in het register staat.

```powershell safe
# Huidige tijd, tijdzone en status van tijdsynchronisatie controleren
Get-Date
Get-TimeZone | Select-Object Id, DisplayName, SupportsDaylightSavingTime
w32tm /query /status

# Controleren of RealTimeIsUniversal al is ingesteld
Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\TimeZoneInformation' -Name 'RealTimeIsUniversal' -ErrorAction SilentlyContinue
```

Stel voor een dual-boot systeem met Linux in dat Windows de hardwareklok (RTC) voortaan als **UTC** behandelt. Dit is de aanbevolen en meest stabiele methode omdat Linux standaard al UTC gebruikt en zomertijdwisselingen dan geen dubbele aanpassing veroorzaken.

```powershell change admin
# Windows instellen om de hardwareklok (RTC) als UTC te interpreteren
New-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\TimeZoneInformation' `
    -Name 'RealTimeIsUniversal' -Value 1 -PropertyType DWord -Force
```

Start na het wijzigen van het register (of na het vervangen van een lege CR2032-batterij) de Windows Time-service en forceer een directe tijdsynchronisatie.

```powershell change admin
# Windows Time-service starten en tijd direct synchroniseren
Set-Service -Name w32time -StartupType Automatic
Start-Service -Name w32time
w32tm /resync /force
```

## Voorbeeld

De onderstaande voorbeelduitvoer bevestigt dat `RealTimeIsUniversal` is ingesteld op `1` en dat de Windows Time-service succesvol synchroniseert met de tijdbron.

```text output
RealTimeIsUniversal : 1
PSPath              : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Control\TimeZoneInformation

Sending resync command to local computer
The command completed successfully.

Leap Indicator: 0(no warning)
Stratum: 3 (secondary reference - syncd by (S)NTP)
Source: time.windows.com,0x9
Last Successful Sync Time: 15-12-2026 09:22:18
```

## Veelvoorkomende fouten

- **Beide besturingssystemen tegelijk aanpassen**: als je in Windows `RealTimeIsUniversal = 1` instelt én tegelijk in Linux `timedatectl set-local-rtc 1` uitvoert, wissel je het probleem alleen om. Pas maar één kant aan (bij voorkeur Windows op UTC).
- **Vergeten dat Snel opstarten (Fast Startup) dual-boot verstoort**: schakel op dual-boot systemen Snel opstarten uit, anders kan Windows bij het hervatten oude klok- en schijfstatussen vasthouden.
- **Een lege BIOS-batterij proberen op te lossen met alleen `w32tm /resync`**: zolang de CR2032-batterij leeg is, verliest de pc de tijd bij elke stroomonderbreking en kunnen TLS- of Kerberos-aanmeldingen al mislukken voordat NTP kan synchroniseren.
- **Een te groot tijdsverschil proberen te synchroniseren zonder handmatige correctie**: als de tijd meer dan 15 uur of meerdere jaren afwijkt (zoals bij een lege CMOS-batterij), weigert `w32time` soms automatisch bij te stellen. Zet de datum eerst globaal goed in het BIOS of met `Set-Date` en voer daarna `w32tm /resync /force` uit.

## Controle achteraf

Herstart het werkstation (en start bij dual-boot één keer kort door naar Linux en weer terug naar Windows) om te verifiëren dat de kloktijd en tijdzone exact blijven kloppen.

```powershell safe
# Controleren of RealTimeIsUniversal actief is en laatste synchronisatie recent was
Get-ItemPropertyValue -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\TimeZoneInformation' -Name 'RealTimeIsUniversal'
w32tm /query /status | Select-String -Pattern 'Source:|Last Successful Sync Time:'
```
