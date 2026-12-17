---
id: win-diag-windbg-bsod-minidump-lezen
title: BSOD-minidumps analyseren met WinDbg (!analyze -v)
category: windows
subcategory: Diagnostiek en Herstel
description: Open Windows-minidumps uit C:\Windows\Minidump in WinDbg en achterhaal met !analyze -v welke driver of kernelmodule een Blue Screen of Death veroorzaakte.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, WinDbg, BSOD, PowerShell]
tags: [windbg, bsod, minidump, analyze, bugcheck, crashdump, driver, kernel, diagnostiek, debugging]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-driver-verifier-bsod-onderzoek-risicos, windows-betrouwbaarheidsgeschiedenis-reliability-monitor, win-diag-eventlog-wer-crashdumps-localdumps]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-werkstation vastloopt met een Blue Screen of Death (BSOD), toont het blauwe scherm slechts kort een stopcode en start het systeem daarna opnieuw op. Om gericht de schuldige driver of hardwarecomponent te vinden, moet je het opgeslagen dumpbestand in `C:\Windows\Minidump` analyseren. Met **WinDbg** en het commando `!analyze -v` laad je automatisch de Microsoft-symbolen en lees je de exacte stopcode, aanroepstack en verdachte kernelmodule uit.

## Belangrijkste onderdelen en WinDbg-commando's

Een minidump (Small Memory Dump, 256 KB) bevat de stopcode, de lijst met geladen drivers en de kernelstack op het moment van de crash. Controleer eerst of minidumps worden weggeschreven en gebruik daarna de kerncommando's in WinDbg.

| Commando of instelling | Locatie | Functie |
| --- | --- | --- |
| `CrashDumpEnabled` = `3` | Register (`CrashControl`) | Schrijft een Small Memory Dump (256 KB) naar `C:\Windows\Minidump` |
| `.symfix` | WinDbg | Stelt de openbare Microsoft Symbol Server in voor leesbare stacktraces |
| `.reload` | WinDbg | Herlaadt de modulesymbolen voor het geopende dumpbestand |
| `!analyze -v` | WinDbg | Voert een automatische, uitgebreide crashanalyse uit |
| `lmvm <module>` | WinDbg | Toont bestandsnaam, versie, leverancier en tijdstempel van een driver |
| `kv` | WinDbg | Geeft de volledige call stack van de gecrashte thread weer |

## Stappenplan en commando's

Controleer eerst met PowerShell of er recente minidumps aanwezig zijn en of Windows correct is ingesteld om dumps te bewaren.

```powershell safe
# Recente minidumps opvragen en CrashControl-instelling controleren
Get-ChildItem -Path "C:\Windows\Minidump" -Filter "*.dmp" -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending |
    Select-Object Name, Length, LastWriteTime

Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\CrashControl" |
    Select-Object CrashDumpEnabled, MinidumpDir, Overwrite
```

Installeer de moderne WinDbg-app via `winget` (Microsoft Store-versie) als deze nog niet op je beheerwerkstation staat. Kopieer het `.dmp`-bestand naar een lokale map zoals `C:\Temp\Dumps` zodat je geen bestandsrechtenproblemen krijgt op `C:\Windows\Minidump`.

```powershell change admin
# WinDbg installeren via winget en dumpbestand kopieren voor analyse
winget install --id Microsoft.WinDbg --source winget --accept-package-agreements --accept-source-agreements

New-Item -Path "C:\Temp\Dumps" -ItemType Directory -Force | Out-Null
Copy-Item -Path "C:\Windows\Minidump\*.dmp" -Destination "C:\Temp\Dumps\" -Force
```

Open WinDbg, kies **File > Open dump file** en selecteer het gekopieerde `.dmp`-bestand. Voer daarna in het opdrachtvenster onderaan de volgende debuggercommando's uit.

```text
.symfix
.reload
!analyze -v
lmvm rtwlane601
```

## Voorbeeld

Hieronder zie je een ingekorte uitvoer van `!analyze -v` bij een netwerkdriver die een ongeldig geheugenadres aanspreekt (`DRIVER_IRQL_NOT_LESS_OR_EQUAL`).

```text output
BUGCHECK_CODE:  d1
BUGCHECK_P1: ffff8a014c210008
BUGCHECK_P2: 2
BUGCHECK_P3: 0
BUGCHECK_P4: fffff80572a43c10

PROCESS_NAME:  System
MODULE_NAME: rtwlane601
IMAGE_NAME:  rtwlane601.sys
FAILURE_BUCKET_ID:  AV_rtwlane601!unknown_function
OSPLATFORM_TYPE:  x64
```

Uit `IMAGE_NAME: rtwlane601.sys` blijkt dat de Realtek Wi-Fi-driver de crash direct veroorzaakte. Met `lmvm rtwlane601` controleer je de driverdatum en zoek je een nieuwere of stabielere versie bij de laptopfabrikant.

## Veelvoorkomende fouten

- **`ntoskrnl.exe` als schuldige aanzien**: wanneer `IMAGE_NAME` verwijst naar `ntoskrnl.exe`, ligt de oorzaak vaak bij een third-party driver die eerder op de stack staat of bij defect geheugen. Bekijk altijd `kv` en test het RAM met `mdsched.exe`.
- **Geen symbolen geladen (`WRONG_SYMBOLS`)**: zonder internettoegang of zonder `.symfix` kan WinDbg functienamen niet oplossen. Voer eerst `.symfix` en `.reload /f` uit.
- **Map `C:\Windows\Minidump` is leeg**: als het wisselbestand (`pagefile.sys`) op `C:` is uitgeschakeld of kleiner is dan 256 MB, kan Windows tijdens een crash geen dump wegschrijven.
- **Direct openen zonder beheerrechten**: bestanden in `C:\Windows\Minidump` vereisen administratorrechten om te lezen; kopieer ze daarom eerst naar een werkomgeving of start WinDbg als administrator.

## Controle achteraf

Nadat je de foutieve driver hebt bijgewerkt of teruggedraaid, controleer je de driverversie en houd je de komende dagen in de gaten of er nieuwe BugCheck-events (`Event ID 1001`) optreden.

```powershell safe
# Geinstalleerde driverversie controleren en recente BugCheck-events opvragen
Get-CimInstance Win32_PnPSignedDriver |
    Where-Object { $_.DeviceName -like "*Realtek*" -or $_.InfName -like "oem*" } |
    Select-Object DeviceName, DriverVersion, DriverDate

Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-WER-SystemErrorReporting'; Id = 1001 } -MaxEvents 5 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Message
```

---
id: win-diag-sysinternals-tcpview-handle-streams
title: Open bestanden, netwerkverbindingen en ADS onderzoeken met Handle, TCPView en Streams
category: windows
subcategory: Diagnostiek en Herstel
description: Achterhaal welk proces een bestand vergrendelt, welke netwerkpoorten actief zijn en of bestanden verborgen Alternate Data Streams bevatten met Sysinternals Handle, TCPView en Streams.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Sysinternals, PowerShell, Netwerk]
tags: [sysinternals, handle, tcpview, tcpvcon, streams, alternate data streams, vergrendeld bestand, netwerkpoort, diagnostiek, troubleshooting]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-sysinternals-procmon-procexp-overzicht, win-diag-sysinternals-sigcheck-strings-check, win-diag-sysinternals-rammap-vmmap-geheugen]
status: practice
errorcodes: []
source: Microsoft Learn Sysinternals-documentatie | https://learn.microsoft.com/en-us/sysinternals/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Windows-werkstations loop je geregeld tegen bestanden aan die niet verwijderd of hernoemd kunnen worden omdat een onbekend proces een lock vasthoudt. Daarnaast wil je bij netwerkproblemen of verdachte processen snel zien welk programma welke TCP/UDP-verbinding openhoudt, of dat gedownloade bestanden geblokkeerd worden door een NTFS Alternate Data Stream (`Zone.Identifier`). Met de Sysinternals-tools **Handle**, **TCPView** (`tcpvcon64.exe`) en **Streams** los je deze drie vraagstukken snel op vanaf de opdrachtregel.

## Belangrijkste tools en parameters

Alle drie de hulpprogramma's zijn onderdeel van de Microsoft Sysinternals Suite en werken zonder installatie vanaf een beheermap zoals `C:\Tools\Sysinternals`.

| Tool | Belangrijke vlaggen | Gebruik |
| --- | --- | --- |
| `handle64.exe` | `<zoekterm> -u -accepteula` | Toont procesnaam, PID, gebruiker en bestandspad dat openstaat |
| `handle64.exe` | `-c <handle-id> -p <pid> -y` | Sluit geforceerd een open bestandshandle (alleen als noodmaatregel) |
| `tcpvcon64.exe` | `-a -n -c -accepteula` | CLI-variant van TCPView; toont alle verbindingen zonder DNS-vertraging in CSV |
| `streams64.exe` | `-s <map> -accepteula` | Zoekt recursief naar NTFS Alternate Data Streams zoals `Zone.Identifier` |
| `streams64.exe` | `-d <bestand>` | Verwijdert alle Alternate Data Streams van een bestand |

## Stappenplan en commando's

Zoek eerst welk proces een specifieke map of bestand vergrendelt met `handle64.exe`. Voer dit uit in een verhoogde PowerShell- of CMD-sessie zodat ook systeemprocessen zichtbaar zijn.

```powershell safe
# Achterhalen welk proces een bestand of map vergrendelt
C:\Tools\Sysinternals\handle64.exe "C:\Data\Rapport2026.xlsx" -u -accepteula

# Alle actieve TCP- en UDP-verbindingen opvragen zonder trage DNS-resolutie
C:\Tools\Sysinternals\tcpvcon64.exe -a -n -accepteula
```

Wil je controleren waarom een gedownload script of executable door Windows SmartScreen of PowerShell wordt geblokkeerd, scan dan de map op Alternate Data Streams met `streams64.exe` of met ingebouwde PowerShell-cmdlets.

```powershell safe
# Alternate Data Streams (zoals Zone.Identifier) controleren in de map Downloads
C:\Tools\Sysinternals\streams64.exe -s "$env:USERPROFILE\Downloads" -accepteula

# Ingebouwd PowerShell-alternatief voor een enkel bestand
Get-Item -Path "$env:USERPROFILE\Downloads\install-tool.ps1" -Stream *
```

Om een veilige, geverifieerde download te deblokkeren gebruik je bij voorkeur `Unblock-File` of `streams64.exe -d`.

```powershell change admin
# Zone.Identifier veilig verwijderen van een geverifieerd script
Unblock-File -Path "$env:USERPROFILE\Downloads\install-tool.ps1"
```

## Voorbeeld

Hieronder zie je de uitvoer van `handle64.exe` bij een vergrendeld Excel-bestand en van `tcpvcon64.exe` bij een actieve HTTPS-sessie.

```text output
EXCEL.EXE          pid: 14288  type: File  CONTOSO\j.bakker   4A4: C:\Data\Rapport2026.xlsx

[TCP] msedge.exe
      PID:      9840
      State:    ESTABLISHED
      Local:    10.20.4.15:54122
      Remote:   20.190.159.4:443
```

In de eerste regel zie je direct dat `EXCEL.EXE` (PID `14288`) onder gebruiker `CONTOSO\j.bakker` het bestand openhoudt. In het tweede deel toont `tcpvcon64.exe` de exacte lokale en externe poort per proces.

## Veelvoorkomende fouten

- **Geen resultaten bij `handle64.exe`**: zonder administratorrechten kan Handle niet in systeemprocessen kijken en rapporteert het ten onrechte `No matching handles found`.
- **Geforceerd sluiten van handles (`-c`) veroorzaakt crashes**: het afbreken van een handle terwijl een applicatie schrijft kan leiden tot bestandscorruptie of een applicatiecrash. Sluit bij voorkeur eerst de applicatie netjes af.
- **Trage uitvoer bij `tcpvcon64.exe`**: zonder de vlag `-n` probeert TCPView elk extern IP-adres via reverse DNS op te lossen, wat seconden vertraging geeft.
- **Onbedoeld ADS verwijderen van onbekende bestanden**: `Zone.Identifier` is een beveiligingslaag. Verwijder streams pas nadat je de herkomst en handtekening van het bestand hebt geverifieerd.

## Controle achteraf

Controleer na het sluiten van het vergrendelende proces of het bestand vrij is en of de Alternate Data Stream is verdwenen.

```powershell safe
# Verifieren dat er geen handles meer openstaan op het bestand
C:\Tools\Sysinternals\handle64.exe "C:\Data\Rapport2026.xlsx" -accepteula

# Verifieren dat alleen de standaard $DATA-stream overblijft
Get-Item -Path "$env:USERPROFILE\Downloads\install-tool.ps1" -Stream * | Select-Object Stream, Length
```

---
id: win-diag-sysinternals-rammap-vmmap-geheugen
title: Onverklaarbaar hoog RAM-gebruik analyseren met RAMMap en VMMap
category: windows
subcategory: Diagnostiek en Herstel
description: Onderzoek hoog geheugengebruik dat niet zichtbaar is in Taakbeheer met Sysinternals RAMMap en VMMap, en herken lekkende Nonpaged Pool-drivers of groot Standby-geheugen.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Sysinternals, PowerShell]
tags: [rammap, vmmap, sysinternals, geheugenlek, nonpaged pool, standby, ram, memory leak, prestaties, diagnostiek]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-sysinternals-procmon-procexp-overzicht, windows-perfmon-processen-schijf-bottleneck-client, win-diag-windows-performance-recorder-wpr]
status: practice
errorcodes: []
source: Microsoft Learn Sysinternals-documentatie | https://learn.microsoft.com/en-us/sysinternals/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms geeft Taakbeheer aan dat 90% van het werkgeheugen in gebruik is, terwijl de som van alle zichtbare processen nog geen 4 GB bedraagt. Dat wijst vrijwel altijd op geheugengebruik buiten de normale processen om, zoals een lekkende kerneldriver in de **Nonpaged Pool**, een grote hoeveelheid **Mapped Files**, of **Driver Locked**-geheugen door virtualisatie. Met **Sysinternals RAMMap** maak je de exacte verdeling van het fysieke geheugen inzichtelijk, en met **VMMap** zoom je in op de virtuele geheugenindeling van een enkel proces.

## Belangrijkste geheugencategorieen in RAMMap

Op het tabblad **Use Counts** van RAMMap zie je per geheugentype hoeveel RAM actief is of in de cache staat.

| Categorie in RAMMap | Betekenis | Wanneer verdacht? |
| --- | --- | --- |
| `Process Private` | Privegeheugen van gebruikersprocessen | Als een enkel proces blijft groeien (onderzoek met VMMap) |
| `Nonpaged Pool` | Kernelgeheugen dat nooit naar schijf mag worden geswapt | Boven 500 MB tot 1 GB wijst vaak op een lekkende driver |
| `Paged Pool` | Kernelgeheugen dat wel naar `pagefile.sys` kan | Aanhoudende groei zonder daling bij idle systeem |
| `Mapped File` | Bestanden die via geheugenmapping zijn gecachet | Bij veel **Active** Mapped Files (bijv. grote databases of backups) |
| `Driver Locked` | Geheugen vastgezet door Hyper-V, WSL 2 of VMware | Normaal bij actieve VM's; verdacht als er geen VM's draaien |
| `Standby` | Gecachete data die direct vrijkomt als apps RAM nodig hebben | Normaal hoog op Windows; geen echt geheugentekort |

## Stappenplan en commando's

Meet eerst met PowerShell de kernwaarden van het fysieke geheugen en de kernelpools voordat je RAMMap opent.

```powershell safe
# Overzicht van fysiek RAM, Paged Pool en Nonpaged Pool opvragen
$os = Get-CimInstance Win32_OperatingSystem
$np = (Get-Counter '\Memory\Pool Nonpaged Bytes').CounterSamples.CookedValue
$pp = (Get-Counter '\Memory\Pool Paged Bytes').CounterSamples.CookedValue

[PSCustomObject]@{
    TotaalRAM_GB    = [math]::Round($os.TotalVisibleMemorySize / 1MB, 2)
    VrijRAM_GB      = [math]::Round($os.FreePhysicalMemory / 1MB, 2)
    NonpagedPool_MB = [math]::Round($np / 1MB, 1)
    PagedPool_MB    = [math]::Round($pp / 1MB, 1)
}
```

Start daarna `RAMMap64.exe` als administrator om de volledige geheugenkaart vast te leggen en sla desgewenst een snapshot op (`.rmp`) voor latere vergelijking.

```powershell change admin
# RAMMap starten als administrator voor volledige fysieke geheugenanalyse
Start-Process -FilePath "C:\Tools\Sysinternals\RAMMap64.exe" -Verb RunAs
```

Als juist een enkel gebruikersproces (zoals een .NET-applicatie of browser) extreem veel geheugen verbruikt, analyseer dat proces met `vmmap64.exe` om onderscheid te maken tussen **Heap**, **Managed Heap**, **Private Data** en **Mapped File**.

```powershell safe
# VMMap openen voor een specifiek proces op PID (bijv. 8412)
Start-Process -FilePath "C:\Tools\Sysinternals\vmmap64.exe" -ArgumentList "-p 8412 -accepteula"
```

## Voorbeeld

Hieronder zie je de PowerShell-uitvoer op een werkstation met een lekkende netwerk- of antivirusdriver in de Nonpaged Pool.

```text output
TotaalRAM_GB    : 16
VrijRAM_GB      : 1.42
NonpagedPool_MB : 6842.5
PagedPool_MB    : 412.8
```

Een `NonpagedPool_MB` van bijna 7 GB is sterk afwijkend (normaal is 150 tot 450 MB). De vervolgstap is het identificeren van de pooltag met `poolmon.exe` (uit de Windows Driver Kit) of het bijwerken van netwerk-, opslag- en beveiligingsdrivers.

## Veelvoorkomende fouten

- **Standby-geheugen als probleem zien**: veel beheerders klikken direct op **Empty > Empty Standby List** in RAMMap. Standby-geheugen is echter gezonde bestandscache die Windows automatisch vrijgeeft; het legen vertraagt juist het opnieuw openen van bestanden.
- **RAMMap zonder administratorrechten starten**: zonder verhoogde rechten kan RAMMap geen fysieke geheugenstructuren uitlezen en blijft het overzicht leeg of geeft het een toegangsfout.
- **Vergeten van WSL 2 of Hyper-V**: wanneer `Driver Locked` meerdere gigabytes inneemt, is vaak `vmmem` (WSL 2) actief. Beperk dit via `.wslconfig` met `memory=4GB` in plaats van te zoeken naar een driverlek.
- **Geen baseline nemen**: maak bij een vermoed geheugenlek twee snapshots met 30 minuten ertussen (`File > Save` in RAMMap) om objectief te zien welke categorie daadwerkelijk groeit.

## Controle achteraf

Na het bijwerken van een lekkende driver of het beperken van een proces controleer je na een herstart en een uur normaal gebruik of de Nonpaged Pool stabiel blijft.

```powershell safe
# Controleren of Nonpaged Pool en beschikbaar geheugen binnen normale grenzen blijven
Get-Counter -Counter '\Memory\Pool Nonpaged Bytes', '\Memory\Available MBytes' |
    Select-Object -ExpandProperty CounterSamples |
    Select-Object Path, @{ Name = 'WaardeMB'; Expression = {
        if ($_.Path -like '*Bytes*') { [math]::Round($_.CookedValue / 1MB, 1) } else { [math]::Round($_.CookedValue, 1) }
    }}
```

---
id: win-diag-sysinternals-sigcheck-strings-check
title: Verdachte binaries controleren op handtekening en VirusTotal-hash met Sigcheck
category: windows
subcategory: Beveiliging en Endpoint
description: Verifieer digitale handtekeningen, controleer bestands-hashes tegen VirusTotal en inspecteer leesbare strings in verdachte uitvoerbare bestanden met Sysinternals Sigcheck en Strings.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Sysinternals, Beveiliging, PowerShell]
tags: [sigcheck, strings, sysinternals, virustotal, code signing, malware, triage, authenticode, sha256, endpoint security]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-sysinternals-autoruns-opstartanalyse, win-diag-sysinternals-tcpview-handle-streams, windows-sysinternals-procmon-procexp-overzicht]
status: practice
errorcodes: []
source: Microsoft Learn Sysinternals-documentatie | https://learn.microsoft.com/en-us/sysinternals/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je op een werkstation een onbekende `.exe` of `.dll` aantreft in `AppData`, `ProgramData` of de opstartlijst, wil je snel vaststellen of het bestand legitiem is zonder het uit te voeren. Met **Sysinternals Sigcheck** controleer je in een keer de digitale Authenticode-handtekening, bestandsmetagegevens en de reputatie van de SHA256-hash op VirusTotal. Aanvullend kun je met **Sysinternals Strings** leesbare URL's, paden of commando's uit het binaire bestand filteren voor eerste triage.

## Belangrijkste parameters van Sigcheck en Strings

Sigcheck stuurt standaard **alleen de hash** van bestanden naar VirusTotal (tenzij je expliciet `-vs` gebruikt om onbekende bestanden te uploaden, wat je bij vertrouwelijke bedrijfsbestanden nooit moet doen).

| Tool | Parameter | Functie |
| --- | --- | --- |
| `sigcheck64.exe` | `-e` | Scant alleen uitvoerbare bestanden (ongeacht extensie, op basis van PE-header) |
| `sigcheck64.exe` | `-u` | Toont alleen niet-ondertekende bestanden of bestanden met VirusTotal-detecties |
| `sigcheck64.exe` | `-v -vt` | Controleert bestands-hashes op VirusTotal en accepteert de voorwaarden |
| `sigcheck64.exe` | `-s` | Scant recursief alle onderliggende submappen |
| `sigcheck64.exe` | `-h -a` | Toont MD5/SHA1/SHA256-hashes en uitgebreide versie-informatie |
| `strings64.exe` | `-n 8 -nobanner` | Extraheert ASCII- en Unicode-teksten van minimaal 8 tekens uit een binary |

## Stappenplan en commando's

Scan een verdachte map zoals `%LOCALAPPDATA%\Temp` of `C:\ProgramData` op niet-ondertekende uitvoerbare bestanden en controleer de hashes direct tegen VirusTotal.

```powershell safe
# Map scannen op niet-ondertekende executables en VirusTotal-hashstatus opvragen
C:\Tools\Sysinternals\sigcheck64.exe -e -u -v -vt -s -accepteula "$env:LOCALAPPDATA\Temp"
```

Wil je een enkel bestand diepgaand inspecteren inclusief SHA256-hash en certificaatketen, gebruik dan `-h -a -i` of de ingebouwde PowerShell-cmdlets.

```powershell safe
# Uitgebreide handtekening- en hashcontrole op een specifiek bestand
C:\Tools\Sysinternals\sigcheck64.exe -h -a -i -v -vt -accepteula "C:\ProgramData\Updater\syncsvc.exe"

# Ingebouwd PowerShell-alternatief zonder externe tools
Get-AuthenticodeSignature -FilePath "C:\ProgramData\Updater\syncsvc.exe" | Format-List Status, SignerCertificate, StatusMessage
Get-FileHash -Path "C:\ProgramData\Updater\syncsvc.exe" -Algorithm SHA256
```

Gebruik `strings64.exe` met `Select-String` om zonder het bestand uit te voeren te zoeken naar ingebedde URL's, IP-adressen of PowerShell-aanroepen.

```powershell safe
# Verdachte URL's of commando's uit een binary filteren voor triage
C:\Tools\Sysinternals\strings64.exe -n 8 -nobanner -accepteula "C:\ProgramData\Updater\syncsvc.exe" |
    Select-String -Pattern "http://|https://|powershell|cmd\.exe|RunOnce"
```

## Voorbeeld

Hieronder zie je de uitvoer van `sigcheck64.exe` bij een niet-ondertekende executable met detecties op VirusTotal.

```text output
c:\programdata\updater\syncsvc.exe:
        Verified:       Unsigned
        Link date:      14:22 10-11-2026
        Publisher:      n/a
        Company:        n/a
        Description:    n/a
        Product:        n/a
        VT detection:   18/72
        VT link:        https://www.virustotal.com/gui/file/9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08/detection
        SHA256:         9F86D081884C7D659A2FEAA0C55AD015A3BF4F1B2B0B822CD15D6C15B0F00A08
```

Een `Unsigned`-status gecombineerd met ontbrekende uitgeversgegevens en `18/72` VirusTotal-detecties is voldoende reden om het werkstation direct te isoleren en een incidentmelding te starten.

## Veelvoorkomende fouten

- **Gebruik van `-vs` op interne bedrijfssoftware**: de vlag `-vs` uploadt onbekende bestanden volledig naar VirusTotal, waardoor vertrouwelijke broncode of interne tools openbaar kunnen worden. Gebruik daarom standaard alleen `-v` (hash-only).
- **Vergeten van `-e` bij hernoemde binaries**: malware wordt soms opgeslagen als `.dat` of `.tmp`. Dankzij `-e` kijkt Sigcheck naar de interne bestandsheader in plaats van alleen de extensie.
- **Blind vertrouwen op `0/72` bij nieuwe malware**: een splinternieuwe payload heeft mogelijk nog geen bekende hash op VirusTotal (`Unknown`). Combineer de uitkomst altijd met handtekeningstatus, locatie en gedrag.
- **Uitvoeren van het verdachte bestand tijdens onderzoek**: open een verdacht bestand nooit dubbelklikkend; gebruik uitsluitend passieve inspectietools zoals `sigcheck64.exe` en `strings64.exe`.

## Controle achteraf

Na het in quarantaine plaatsen of verwijderen van een verdacht bestand start je een snelle Microsoft Defender-scan en controleer je of het bestand niet opnieuw wordt aangemaakt via geplande taken of opstartlocaties.

```powershell change admin
# Snelle Microsoft Defender-scan uitvoeren op de verdachte map
Start-MpScan -ScanType CustomScan -ScanPath "C:\ProgramData\Updater"

# Recent gedetecteerde bedreigingen controleren
Get-MpThreatDetection | Select-Object -First 5 ProcessName, InitialDetectionTime, Resources
```

---
id: win-diag-powercfg-sleepstudy-energy-rapport
title: Moderne slaapstand en acculekken onderzoeken met powercfg /sleepstudy en /energy
category: windows
subcategory: Diagnostiek en Herstel
description: Diagnoseer leeglopende laptopaccu's tijdens Modern Standby (S0) en spoor energieverslindende drivers of processen op met powercfg /sleepstudy en powercfg /energy.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Opdrachtprompt]
tags: [powercfg, sleepstudy, energy, modern standby, s0, batterij, acculek, slaapstand, laptop, diagnostiek]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-powercfg-batterij-slaapstand, win-diag-windows-performance-recorder-wpr, windows-betrouwbaarheidsgeschiedenis-reliability-monitor]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne Windows 10/11-laptops gebruiken vrijwel altijd **Modern Standby (S0 Low Power Idle)** in plaats van de klassieke S3-slaapstand. Als een laptop heet uit een tas komt of in een nacht 30% acculading verliest, blijft er vaak een netwerkadapter, USB-controller of achtergronddienst actief in de slaapstand. Met `powercfg /sleepstudy` breng je elke Modern Standby-sessie in kaart, terwijl `powercfg /energy` in 60 seconden concrete driverfouten en stroombeheerwaarschuwingen vastlegt.

## Belangrijkste powercfg-commando's voor slaapstandanalyse

Voer alle rapportcommando's uit in een verhoogde opdrachtprompt of PowerShell-sessie.

| Commando | Uitvoer / Functie | Wanneer gebruiken? |
| --- | --- | --- |
| `powercfg /a` | Toont ondersteunde slaapstanden (`S0 Low Power Idle` vs `S3`) | Eerste stap om te bepalen of het apparaat Modern Standby gebruikt |
| `powercfg /sleepstudy` | Genereert `sleepstudy-report.html` over de afgelopen 3 dagen (max. 28 dagen met `/duration`) | Bij hoog accuverbruik tijdens slaapstand op S0-laptops |
| `powercfg /energy` | Analyseert het systeem 60 seconden lang en maakt `energy-report.html` | Bij ontbrekende USB-suspend, hoog CPU-gebruik of timerresolutie-fouten |
| `powercfg /requests` | Toont actieve processen of drivers die slaapstand blokkeren | Wanneer het scherm of systeem helemaal niet in slaapstand gaat |
| `powercfg /lastwake` | Toont welk apparaat of welke timer het systeem laatst wakker maakte | Wanneer een laptop spontaan ontwaakt in een tas of op een dock |

## Stappenplan en commando's

Controleer eerst welke slaapstand het systeem ondersteunt en of er op dit moment actieve blokkades (`requests`) of wake-timers aanwezig zijn.

```powershell safe
# Beschikbare slaapstanden, actieve blokkades en laatste wake-bron opvragen
powercfg /a
powercfg /requests
powercfg /lastwake
```

Genereer vervolgens zowel het Sleep Study-rapport (over de laatste 7 dagen) als het 60-seconden Energy-rapport in een vaste diagnoselocatie zoals `C:\Temp`. Laat de laptop tijdens `powercfg /energy` 60 seconden met rust zonder apps te openen.

```powershell change admin
# Diagnoselocatie aanmaken en beide HTML-rapporten genereren
New-Item -Path "C:\Temp" -ItemType Directory -Force | Out-Null
powercfg /sleepstudy /duration 7 /output "C:\Temp\sleepstudy-report.html"
powercfg /energy /output "C:\Temp\energy-report.html"

# Rapporten openen in de standaardbrowser
Start-Process "C:\Temp\sleepstudy-report.html"
Start-Process "C:\Temp\energy-report.html"
```

## Voorbeeld

Hieronder zie je de console-uitvoer van `powercfg /a` en `powercfg /energy` op een Windows 11-laptop met Modern Standby en een problematische USB-hub.

```text output
The following sleep states are available on this system:
    Standby (S0 Low Power Idle) Network Connected
    Hibernate
    Fast Startup

Enabling tracing for 60 seconds...
Observing system behavior...
Analyzing trace data...
Analysis complete.

Energy efficiency problems were found.

4 Errors
9 Warnings
28 Informational

See C:\Temp\energy-report.html for more details.
```

In `sleepstudy-report.html` let je vooral op rood gemarkeerde sessies met een lage **SW DRIPS**- of **HW DRIPS**-waarde (Deepest Runtime Idle Platform State). Onder **Top Offenders** staat direct welk apparaat of proces (bijvoorbeeld `Intel(R) Wi-Fi` of `USB xHCI Compliant Host Controller`) de processor uit de diepe slaapstand hield.

## Veelvoorkomende fouten

- **`powercfg /sleepstudy` meldt dat het systeem niet ondersteund wordt**: Sleep Study werkt alleen op apparaten met Modern Standby (`S0 Low Power Idle`). Op oudere S3-systemen gebruik je `powercfg /energy` en `powercfg /batteryreport`.
- **Tijdens `powercfg /energy` blijven werken**: muisklikken, browsen of Teams-gesprekken vervuilen de 60-secondenmeting met hoge CPU-belasting. Laat het systeem volledig idle tijdens de meting.
- **Rapport niet kunnen vinden**: zonder `/output` slaat `powercfg` het HTML-bestand op in de huidige werkmap (vaak `C:\Windows\System32`). Geef daarom altijd expliciet `/output "C:\Temp\..."` mee.
- **Netwerkverbinding tijdens S0 negeren**: bij `Standby (S0 Low Power Idle) Network Connected` blijft Wi-Fi soms actief voor updates en mail. Schakel desgewenst netwerkverbinding op batterij uit via beleidsinstellingen of `powercfg`.

## Controle achteraf

Na het bijwerken van de chipset-, BIOS- of netwerkdriver controleer je na een nacht slaapstand opnieuw het Sleep Study-rapport om te bevestigen dat de **HW DRIPS**-waarde boven de 85% ligt en het accuverbruik onder 1-2% per uur blijft.

```powershell change admin
# Nieuw Sleep Study-rapport maken over de laatste 24 uur ter verificatie
powercfg /sleepstudy /duration 1 /output "C:\Temp\sleepstudy-verificatie.html"
powercfg /requests
```

---
id: win-diag-windows-performance-recorder-wpr
title: Vastlopers en trage opstart meten met Windows Performance Recorder (WPR)
category: windows
subcategory: Diagnostiek en Herstel
description: Leg korte vastlopers, hoge CPU-pieken en trage opstartsessies vast op kernelniveau met de ingebouwde Windows Performance Recorder (wpr.exe) en analyseer de trace in WPA.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, WPR, WPA, PowerShell]
tags: [wpr, wpa, etl, performance, tracing, vastloper, opstarttijd, windows performance toolkit, diagnostiek, cpu]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-perfmon-processen-schijf-bottleneck-client, windows-opstarttijd-analyseren-event-id-100, win-diag-sysinternals-rammap-vmmap-geheugen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-werkstation last heeft van korte freezes van 5 tot 15 seconden, haperingen in de interface of een onverklaarbaar trage opstart, is Taakbeheer te grof om de oorzaak te vangen. Met **Windows Performance Recorder (`wpr.exe`)** — standaard ingebouwd in Windows 10 en 11 — maak je een gedetailleerde ETW-trace (`.etl`) van CPU, schijf-I/O, drivers en threads. Daarna open je het `.etl`-bestand op je beheerwerkstation in **Windows Performance Analyzer (WPA)** om tot op de milliseconde te zien welk proces of welke driver de vertraging veroorzaakt.

## Belangrijkste WPR-commando's en profielen

Met `wpr.exe` werk je met voorgedefinieerde opnameprofielen zodat je geen handmatige ETW-providers hoeft te configureren.

| Commando of profiel | Functie | Toepassing |
| --- | --- | --- |
| `wpr -profiles` | Toont alle beschikbare ingebouwde opnameprofielen | Overzicht opvragen van profielnamen |
| `GeneralProfile` | Combineert CPU, schijf-I/O, bestands-I/O en basis-systeemactiviteit | Standaardkeuze voor algemene traagheid of freezes |
| `CPU` / `DiskIO` / `FileIO` | Gerichte deelprofielen met lagere overhead | Wanneer je al weet welk subsysteem hapert |
| `wpr -start <profiel> -filemode` | Start opname direct naar schijf in plaats van ringbuffer in RAM | Lange of intensieve metingen zonder RAM-druk |
| `wpr -stop <pad.etl> "<omschrijving>"` | Stopt de meting en slaat het gecomprimeerde ETL-bestand op | Direct uitvoeren zodra het probleem is gereproduceerd |
| `wpr -cancel` | Breekt een lopende opname direct af zonder opslaan | Als de meting mislukt of te lang doorloopt |

## Stappenplan en commando's

Start een verhoogde PowerShell-sessie en bekijk eerst de beschikbare profielen. Start daarna de opname met `GeneralProfile`, reproduceer de korte vastloper (bij voorkeur binnen 30 tot 60 seconden) en stop de opname direct.

```powershell change admin
# Beschikbare profielen tonen
wpr -profiles

# Opname starten voor algemene traagheid (schrijft naar bestand)
New-Item -Path "C:\Temp\Traces" -ItemType Directory -Force | Out-Null
wpr -start GeneralProfile -filemode

# Status van lopende opname controleren
wpr -status
```

Zodra de vastloper of vertraging is opgetreden, stop je de trace en sla je het `.etl`-bestand op.

```powershell change admin
# Opname stoppen en opslaan als ETL-bestand
wpr -stop "C:\Temp\Traces\freeze-analyse.etl" "Korte vastloper bij openen Verkenner"
```

Wil je een trage opstart meten, configureer dan een eenmalige boottrace met `wpr -boottrace` en herstart het werkstation.

```powershell change admin
# Eenmalige boottrace configureren (herstart daarna het systeem)
wpr -boottrace -addboot GeneralProfile

# Na het opnieuw aanmelden: boottrace stoppen en opslaan
wpr -boottrace -stopboot "C:\Temp\Traces\boot-analyse.etl"
```

Installeer op je beheerwerkstation **Windows Performance Analyzer** via `winget install Microsoft.WindowsPerformanceAnalyzer` (of via de Windows ADK) en open het `.etl`-bestand. Sleep in WPA onder **Computation** de grafiek **CPU Usage (Sampled)** en onder **Storage** de grafiek **Disk Usage** naar het analysevenster.

## Voorbeeld

Hieronder zie je de uitvoer van `wpr -status` tijdens een actieve meting met `GeneralProfile`.

```text output
WPR recording is in progress...
Collector Name: WPR_initiated_WprApp_WPR System Collector
  Buffer Size (KB): 1024
  Number of Buffers: 32
  Events Lost: 0
Collector Name: WPR_initiated_WprApp_WPR Event Collector
  Buffer Size (KB): 1024
  Number of Buffers: 16
  Events Lost: 0
```

Let op `Events Lost: 0`. Als dit getal sterk oploopt, is de schijf te traag voor de gekozen profielen en kies je beter een lichter deelprofiel zoals alleen `CPU` of `DiskIO`.

## Veelvoorkomende fouten

- **Opname te lang laten draaien**: een `GeneralProfile`-trace van 10 minuten levert snel bestanden van meerdere gigabytes op die nauwelijks te openen zijn in WPA. Houd een trace bij voorkeur tussen 20 en 90 seconden.
- **Vergeten de opname te stoppen**: als je een sessie vergeet af te sluiten blijft WPR op de achtergrond schrijven. Controleer bij twijfel altijd `wpr -status` en gebruik `wpr -cancel`.
- **Geen symbolen geconfigureerd in WPA**: zonder **Trace > Configure Symbol Paths** zie je alleen hexadecimale adressen in de stack in plaats van driver- en functienamen.
- **WPR zonder beheerrechten starten**: ETW-kerneltracing vereist altijd administratorrechten; zonder verhoogde rechten weigert `wpr.exe` te starten.

## Controle achteraf

Controleer na afloop dat er geen opnames meer actief zijn en ruim grote `.etl`-bestanden op zodra ze naar je beheerwerkstation zijn gekopieerd.

```powershell safe
# Bevestigen dat er geen actieve WPR-opname meer loopt
wpr -status

# Grootte van het opgeslagen tracebestand controleren
Get-Item -Path "C:\Temp\Traces\*.etl" | Select-Object Name, @{ Name = 'MB'; Expression = { [math]::Round($_.Length / 1MB, 1) } }
```

---
id: win-diag-eventlog-wer-crashdumps-localdumps
title: Lokale applicatie-crashdumps configureren via Windows Error Reporting (LocalDumps)
category: windows
subcategory: Diagnostiek en Herstel
description: Stel Windows Error Reporting (LocalDumps) in het register in om automatisch crashdumps van vastlopende applicaties lokaal op te slaan voor analyse in WinDbg.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Register]
tags: [wer, localdumps, crashdump, applicatiecrash, register, windows error reporting, dumpfolder, dumptype, event 1000, diagnostiek]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-eventlog-applicatiecrash-1000-1001-analyseren, win-diag-windbg-bsod-minidump-lezen, windows-betrouwbaarheidsgeschiedenis-reliability-monitor]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een bedrijfsapplicatie onverwacht afsluit, zie je in Logboeken meestal alleen Event ID `1000` (Application Error) met een uitzonderingscode zoals `0xc0000005`, maar geen dumpbestand om de exacte oorzaak aan de leverancier te overhandigen. Met de **LocalDumps**-registersleutel van **Windows Error Reporting (WER)** dwing je Windows af om bij elke onverwerkte crash van een specifieke applicatie automatisch een `.dmp`-bestand op een gekozen schijflocatie op te slaan.

## Belangrijkste registerwaarden onder LocalDumps

De instellingen staan onder `HKLM\SOFTWARE\Microsoft\Windows\Windows Error Reporting\LocalDumps`. Je kunt ze globaal toepassen of — veel beter — per uitvoerbaar bestand door een subsleutel aan te maken met de exacte bestandsnaam, bijvoorbeeld `MijnApp.exe`.

| Registerwaarde | Type | Betekenis |
| --- | --- | --- |
| `DumpFolder` | `REG_EXPAND_SZ` | Doelmap voor de `.dmp`-bestanden (standaard `%LOCALAPPDATA%\CrashDumps`) |
| `DumpCount` | `REG_DWORD` | Maximaal aantal bewaarde dumps per applicatie (standaard `10`; oudste wordt overschreven) |
| `DumpType` | `REG_DWORD` | `0` = Custom dump, `1` = Mini dump, `2` = Full dump (aanbevolen voor leveranciersanalyse) |
| `CustomDumpFlags` | `REG_DWORD` | Alleen gebruikt als `DumpType` op `0` staat (MINIDUMP_TYPE-vlaggen) |

## Stappenplan en commando's

Maak eerst een lokale map aan met schrijfrechten voor gebruikers (of gebruik `%LOCALAPPDATA%\CrashDumps`) en configureer daarna de registersleutel specifiek voor de crashende applicatie, bijvoorbeeld `FactuurClient.exe`.

```powershell change admin
# Doelmap aanmaken voor centrale lokale crashdumps
$dumpMap = "C:\CrashDumps"
New-Item -Path $dumpMap -ItemType Directory -Force | Out-Null

# LocalDumps configureren voor een specifieke applicatie (Full dump, max 5 bestanden)
$regPad = "HKLM:\SOFTWARE\Microsoft\Windows\Windows Error Reporting\LocalDumps\FactuurClient.exe"
New-Item -Path $regPad -Force | Out-Null

New-ItemProperty -Path $regPad -Name "DumpFolder" -PropertyType ExpandString -Value $dumpMap -Force | Out-Null
New-ItemProperty -Path $regPad -Name "DumpCount"  -PropertyType DWord        -Value 5        -Force | Out-Null
New-ItemProperty -Path $regPad -Name "DumpType"   -PropertyType DWord        -Value 2        -Force | Out-Null
```

Controleer of de service **Windows Error Reporting Service (`WerSvc`)** niet uitgeschakeld staat (standaard staat deze op `Manual`, wat voldoende is).

```powershell safe
# Status en starttype van de WER-service controleren
Get-Service -Name "WerSvc" | Select-Object Name, Status, StartType
```

Wanneer het onderzoek klaar is, verwijder je de registersleutel zodat de schijf niet onnodig volloopt met grote full dumps.

```powershell change admin
# Tijdelijke LocalDumps-configuratie na onderzoek weer opruimen
Remove-Item -Path "HKLM:\SOFTWARE\Microsoft\Windows\Windows Error Reporting\LocalDumps\FactuurClient.exe" -Recurse -Force
```

## Voorbeeld

Hieronder zie je de uitvoer na het configureren van de registersleutel en het opvragen van de gegenereerde crashdump na een gereproduceerde applicatiecrash.

```text output
DumpFolder : C:\CrashDumps
DumpCount  : 5
DumpType   : 2

Name                                SizeMB LastWriteTime
----                                ------ -------------
FactuurClient.exe.11844.dmp         248.6  15-12-2026 09:41:12
```

Het bestand `FactuurClient.exe.11844.dmp` (met het proces-ID in de naam) kan nu direct worden geopend in WinDbg (`!analyze -v`) of gecomprimeerd worden aangeleverd bij de softwareleverancier.

## Veelvoorkomende fouten

- **`DumpFolder` als `REG_SZ` aanmaken met omgevingsvariabelen**: als je `%LOCALAPPDATA%\CrashDumps` gebruikt, moet het type verplicht `ExpandString` (`REG_EXPAND_SZ`) zijn; bij een gewone `REG_SZ` wordt de variabele niet uitgebreid en mislukt het wegschrijven.
- **Ontbrekende schrijfrechten op `C:\CrashDumps`**: het gecrashte proces draait meestal onder het gebruikersaccount. Zorg dat de gebruiker of `Users` schrijfrechten heeft op de gekozen map, of gebruik `%LOCALAPPDATA%\CrashDumps`.
- **Schijf vol door globale `DumpType = 2`**: als je `DumpType = 2` (Full dump) rechtstreeks op `LocalDumps` zet zonder applicatiesubsleutel, schrijft elke crashende app (inclusief browsers) honderden megabytes weg. Configureer daarom altijd per `.exe`.
- **Eigen crashhandler van de applicatie**: sommige applicaties (zoals Chrome of bepaalde .NET-apps) vangen fouten zelf af voordat WER wordt aangeroepen. In dat geval is een tool zoals Sysinternals `ProcDump` nodig.

## Controle achteraf

Verifieer dat de registersleutel exact de juiste waarden en types bevat en controleer na een crash of zowel Event ID `1000` als het `.dmp`-bestand aanwezig zijn.

```powershell safe
# Registerinstellingen en eventuele nieuwe dumpbestanden controleren
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\Windows Error Reporting\LocalDumps\FactuurClient.exe" |
    Select-Object DumpFolder, DumpCount, DumpType

Get-ChildItem -Path "C:\CrashDumps" -Filter "*.dmp" -ErrorAction SilentlyContinue |
    Select-Object Name, @{ Name = 'SizeMB'; Expression = { [math]::Round($_.Length / 1MB, 1) } }, LastWriteTime
```

---
id: win-diag-sfc-dism-cbs-log-fouten-lezen
title: Corrupte systeembestanden terugvinden in CBS.log na een mislukte sfc /scannow
category: windows
subcategory: Diagnostiek en Herstel
description: Filter de exacte onherstelbare systeembestanden uit C:\Windows\Logs\CBS\CBS.log na een foutmelding van sfc /scannow en herstel de Component Store met DISM.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, SFC, DISM, PowerShell, Opdrachtprompt]
tags: [sfc, dism, cbs.log, scannow, component store, systeembestanden, herstel, restorehealth, corruptie, diagnostiek]
wp: [B1-K2-W2, P2-K2-W1]
related: [win-diag-bcdboot-efi-partitie-herstellen, windows-opstartproblemen-bcdedit-winre, windows-betrouwbaarheidsgeschiedenis-reliability-monitor]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer `sfc /scannow` eindigt met de melding *Windows Resource Protection found corrupt files but was unable to fix some of them*, verwijst Windows naar het enorme logbestand `C:\Windows\Logs\CBS\CBS.log`. Dat bestand bevat tienduizenden regels van Windows Update en Component-Based Servicing. Door gericht te filteren op de `[SR]`-tag (Servicing Repair) vind je binnen enkele seconden welke specifieke systeembestanden beschadigd zijn, zodat je de onderliggende Windows Component Store gericht kunt herstellen met **DISM**.

## Belangrijkste onderdelen van CBS.log en DISM

System File Checker (`sfc.exe`) haalt schone kopieen op uit de lokale Component Store (`C:\Windows\WinSxS`). Als die store zelf beschadigd is, kan SFC een bestand niet repareren en moet DISM eerst de store herstellen.

| Commando of patroon | Doel | Opmerking |
| --- | --- | --- |
| `[SR]` in `CBS.log` | Markeert elke regel van System File Checker | Filtert ruis van Windows Update weg |
| `Cannot repair member file` | Toont het exacte bestand dat SFC niet kon herstellen | Geeft ook aan of de bronkopie in de store corrupt is |
| `DISM /Online /Cleanup-Image /CheckHealth` | Snelle controle op reeds geregistreerde corruptievlaggen | Duurt enkele seconden, maakt geen wijzigingen |
| `DISM /Online /Cleanup-Image /ScanHealth` | Volledige integriteitscontrole van `WinSxS` | Duurt enkele minuten, alleen lezen |
| `DISM /Online /Cleanup-Image /RestoreHealth` | Herstelt de Component Store via Windows Update | Vereist internet of een lokale `/Source`-vlag |

## Stappenplan en commando's

Filter eerst alle `[SR]`-regels en specifiek de onherstelbare fouten uit `CBS.log` met PowerShell of `findstr`.

```powershell safe
# Alle SFC-regels ([SR]) exporteren naar een leesbaar tekstbestand
Select-String -Path "C:\Windows\Logs\CBS\CBS.log" -Pattern '\[SR\]' |
    Select-Object -ExpandProperty Line |
    Set-Content -Path "C:\Temp\sfcdetails.txt"

# Direct alleen de mislukte reparaties op het scherm tonen
Select-String -Path "C:\Windows\Logs\CBS\CBS.log" -Pattern '\[SR\].*(Cannot repair|Corrupt|Hashes for file member)' |
    Select-Object -Last 20 -ExpandProperty Line
```

Herstel daarna de Component Store met DISM en voer `sfc /scannow` opnieuw uit.

```cmd admin
DISM /Online /Cleanup-Image /RestoreHealth
sfc /scannow
```

Wanneer het werkstation geen toegang heeft tot Windows Update of DISM fout `0x800f081f` (bronbestanden niet gevonden) geeft, verwijs je naar een gekoppelde Windows-ISO (bijvoorbeeld op schijf `D:`) van dezelfde Windows-versie en build.

```cmd admin
REM Beschikbare edities in install.wim bekijken om de juiste index te kiezen
DISM /Get-WimInfo /WimFile:D:\sources\install.wim

REM Component Store herstellen met lokale WIM-bron (voorbeeld: index 6 = Windows 11 Pro)
DISM /Online /Cleanup-Image /RestoreHealth /Source:WIM:D:\sources\install.wim:6 /LimitAccess
sfc /scannow
```

## Voorbeeld

Hieronder zie je een realistisch fragment uit `CBS.log` nadat je op `[SR]` hebt gefilterd.

```text output
2026-12-15 10:12:04, Info  CSI  0000021c [SR] Cannot repair member file [l:16]'opencl.dll' of Microsoft-Windows-OpenCL, version 10.0.22621.3880 in the store, hash mismatch
2026-12-15 10:12:04, Info  CSI  0000021d [SR] This component was referenced by [l:152]'Package_1204_for_KB5040442~31bf3856ad364e35~amd64~~22621.3880.1.15'
2026-12-15 10:12:04, Info  CSI  0000021e [SR] Could not reproject corrupted file \??\C:\WINDOWS\System32\\opencl.dll; source file in store is also corrupted
```

De laatste regel verklaart precies waarom `sfc /scannow` faalde: *source file in store is also corrupted*. Na `DISM /RestoreHealth` wordt de bronkopie in `WinSxS` vervangen en slaagt de tweede `sfc /scannow`.

## Veelvoorkomende fouten

- **Verkeerde Windows-ISO als `/Source` gebruiken**: als de ISO een oudere of nieuwere Windows-build bevat dan het geinstalleerde systeem, geeft DISM alsnog `0x800f081f`. Controleer eerst `winver` of `Get-ComputerInfo`.
- **`install.esd` verwarren met `install.wim`**: Media Creation Tool-ISO's bevatten vaak `install.esd`. Gebruik dan `/Source:ESD:D:\sources\install.esd:<index>` in plaats van `WIM:`.
- **Oude fouten uit eerdere maanden lezen**: `CBS.log` wordt aangevuld tot het roteert naar `CbsPersist_*.cab`. Let altijd op de datum- en tijdstempel aan het begin van de regel.
- **SFC overslaan na DISM**: DISM repareert alleen de Component Store (`WinSxS`), niet de actieve bestanden in `C:\Windows\System32`. Draai na `DISM /RestoreHealth` altijd nog een keer `sfc /scannow`.

## Controle achteraf

Verifieer na de herstelactie dat zowel DISM als SFC geen integriteitsschendingen meer rapporteren.

```cmd admin
DISM /Online /Cleanup-Image /CheckHealth
sfc /scannow
```

---
id: win-diag-bcdboot-efi-partitie-herstellen
title: Beschadigde EFI System Partition (ESP) herstellen met diskpart en bcdboot
category: windows
subcategory: Diagnostiek en Herstel
description: Herstel een beschadigde of ontbrekende UEFI-opstartconfiguratie en EFI-partitie vanuit Windows Recovery Environment (WinRE) met diskpart en bcdboot.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, UEFI, WinRE, Opdrachtprompt]
tags: [bcdboot, diskpart, efi, esp, uefi, bcd, opstartproblemen, winre, bootrec, herstel]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-opstartproblemen-bcdedit-winre, win-diag-sfc-dism-cbs-log-fouten-lezen, windows-betrouwbaarheidsgeschiedenis-reliability-monitor]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows 10/11-werkstation met UEFI niet meer opstart en een foutmelding toont zoals `0xc000000f` (*The Boot Configuration Data for your PC is missing or contains errors*) of *No bootable device*, is vaak de **EFI System Partition (ESP)** of de BCD-opslag beschadigd. Oude MBR-commando's zoals `bootrec /fixboot` falen vaak op moderne UEFI/GPT-systemen met *Access is denied*. Met **diskpart** en **bcdboot** koppel je de verborgen FAT32-EFI-partitie tijdelijk aan een stationsletter en bouw je alle UEFI-opstartbestanden schoon opnieuw op vanuit `C:\Windows`.

## Belangrijkste onderdelen en parameters

Voer deze procedure uit vanuit de opdrachtprompt in **Windows Recovery Environment (WinRE)** of vanaf een Windows-installatie-USB (`Shift + F10` op het eerste scherm).

| Tool / Parameter | Functie | Let op |
| --- | --- | --- |
| `diskpart` -> `list volume` | Toont alle volumes inclusief bestandssysteem en grootte | Zoek de `FAT32`-partitie van ca. `100 MB` tot `260 MB` (System/Hidden) |
| `assign letter=S` | Wijst tijdelijk stationsletter `S:` toe aan de EFI-partitie | Nodig zodat `bcdboot` de doelpartitie kan beschrijven |
| `bcdboot <Windows-pad>` | Kopieert de opstartbestanden vanuit de Windows-installatie | Controleer in WinRE altijd welke letter de Windows-partitie heeft |
| `/s S:` | Geeft de doelpartitie (de gekoppelde ESP) op | Verplicht wanneer de EFI-partitie op een opgegeven letter staat |
| `/f UEFI` | Forceert het wegschrijven van UEFI-firmwarebestanden (`bootmgfw.efi`) | Voorkomt verwarring met legacy BIOS-opstartbestanden |
| `/l nl-NL` | Stelt de taal van het opstartmenu in (optioneel) | Gebruik `en-US` bij Engelstalige Windows-installaties |

## Stappenplan en commando's

Start de computer op vanaf WinRE of een Windows-installatiemedium, open de opdrachtprompt en identificeer met `diskpart` zowel de Windows-partitie als de verborgen EFI-partitie.

```cmd admin
diskpart
list disk
select disk 0
list volume
```

Selecteer het FAT32-volume van 100 tot 260 MB (in dit voorbeeld `Volume 2`), wijs letter `S:` toe en sluit `diskpart` af.

```cmd admin
select volume 2
assign letter=S
exit
```

Controleer nu op welke stationsletter de Windows-map staat (in WinRE kan dit `C:` of `D:` zijn), maak een back-up van een eventueel corrupte BCD-store en bouw de UEFI-opstartbestanden opnieuw op met `bcdboot`.

```cmd admin
REM Controleren of Windows op C:\Windows staat
dir C:\Windows\System32\winload.efi

REM Optioneel: bestaande beschadigde BCD veiligstellen
ren S:\EFI\Microsoft\Boot\BCD BCD.bak

REM Alle UEFI-opstartbestanden en BCD opnieuw aanmaken
bcdboot C:\Windows /s S: /f UEFI
```

## Voorbeeld

Hieronder zie je de verwachte uitvoer van `list volume` in `diskpart` en het succesvolle herstel via `bcdboot`.

```text output
  Volume ###  Ltr  Label        Fs     Type        Size     Status     Info
  ----------  ---  -----------  -----  ----------  -------  ---------  --------
  Volume 0     C   Windows      NTFS   Partition    475 GB  Healthy
  Volume 1                      NTFS   Partition    650 MB  Healthy    Hidden
  Volume 2         SYSTEM       FAT32  Partition    100 MB  Healthy    System

Boot files successfully created.
```

De melding `Boot files successfully created.` bevestigt dat zowel `S:\EFI\Microsoft\Boot\bootmgfw.efi` als de nieuwe `BCD`-database succesvol zijn aangemaakt.

## Veelvoorkomende fouten

- **Blind aannemen dat Windows op `C:` staat**: in WinRE krijgt de eerste zichtbare partitie soms `C:`, waardoor de echte Windows-partitie `D:` heet. Controleer daarom altijd eerst met `dir C:\Windows` of `dir D:\Windows`.
- **Verkeerde partitie formatteren**: formatteer de EFI-partitie alleen als het bestandssysteem zelf onleesbaar is (`RAW`). Bij dual-boot systemen staan op dezelfde ESP ook bootloaders van andere besturingssystemen (zoals GRUB voor Linux).
- **BitLocker-versleuteling niet ontgrendeld**: als het Windows-volume versleuteld is met BitLocker, kan `bcdboot` `C:\Windows` niet lezen. Ontgrendel de schijf eerst in WinRE met `manage-bde -unlock C: -RecoveryPassword <48-cijferige-sleutel>`.
- **Vergeten van `/f UEFI`**: zonder `/f UEFI` schrijft `bcdboot` mogelijk legacy BIOS-bestanden als je het installatiemedium per ongeluk in Legacy/CSM-modus hebt opgestart.

## Controle achteraf

Inspecteer de nieuw aangemaakte BCD-store op `S:` voordat je herstart, om te bevestigen dat zowel de Windows Boot Manager als de Windows Boot Loader aanwezig zijn.

```cmd admin
bcdedit /store S:\EFI\Microsoft\Boot\BCD /enum all
wpeutil reboot
```

---
id: win-diag-gpresult-rsop-beleidsconflicten
title: Conflicterende groepsbeleidsinstellingen uitpluizen met gpresult /h en rsop.msc
category: windows
subcategory: Register en Beleid
description: Achterhaal welke Group Policy Object (GPO) daadwerkelijk wint op een domein-client, spoor conflicten of uitgesloten filters op en vergelijk gpresult /h met rsop.msc.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Active Directory, Group Policy, PowerShell]
tags: [gpresult, rsop, gpo, group policy, beleidsconflicten, lsdou, wmi filter, loopback, active directory, diagnostiek]
wp: [B1-K1-W1, B1-K2-W2]
related: [gpupdate-gpresult, win-diag-eventlog-wer-crashdumps-localdumps, windows-betrouwbaarheidsgeschiedenis-reliability-monitor]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op domein-werkstations waar tientallen Group Policy Objects (GPO's) gekoppeld zijn op Site-, Domein- en OU-niveau, komt het geregeld voor dat een instelling niet doorkomt of onverwacht wordt overschreven. Om gericht te zien welke GPO uiteindelijk wint — en waarom een andere GPO is overgeslagen door beveiligingsfiltering, WMI-filters of Loopback Processing — gebruik je `gpresult /h` voor een volledig HTML-rapport en eventueel `rsop.msc` voor een boomstructuur van klassieke beleidsinstellingen.

## Belangrijkste onderdelen en keuzecriteria

Windows past GPO's toe in de volgorde **LSDOU** (*Local, Site, Domain, Organizational Unit*), waarbij de laatst toegepaste GPO wint (tenzij **Enforced** actief is).

| Tool / Vlag | Wat wordt getoond? | Voordeel of beperking |
| --- | --- | --- |
| `gpresult /r` | Korte samenvatting van toegepaste en geweigerde GPO's in de console | Snel voor eerste controle; toont geen individuele registerinstellingen |
| `gpresult /h <pad.html> /f` | Volledig HTML-rapport inclusief **Winning GPO**, GP Preferences en WMI-filters | Meest complete methode; aanbevolen standaard op Windows 10/11 |
| `gpresult /scope computer` | Beperkt uitvoer tot Computer Configuration (vereist adminrechten) | Handig om computerbeleid los van gebruikersbeleid te isoleren |
| `gpresult /z` | Super-verbose tekstuitvoer inclusief exacte registersleutels en bron-GPO | Ideaal voor CLI-filtering of logverzameling zonder browser |
| `rsop.msc` | Grafische MMC-module met Resultant Set of Policy per beleidspad | Verouderd: toont **geen** Group Policy Preferences (zoals schijfmapkoppelingen) |

## Stappenplan en commando's

Vernieuw eerst het beleid als dat nodig is, controleer daarna met `gpresult /r` welke GPO's zijn toegepast of geweigerd, en genereer direct een compleet HTML-rapport.

```powershell change admin
# Groepsbeleid verversen en volledig HTML-rapport voor computer en gebruiker genereren
gpupdate /force
New-Item -Path "C:\Temp" -ItemType Directory -Force | Out-Null
gpresult /h "C:\Temp\gpo-rapport.html" /f

# Rapport openen in de standaardbrowser
Start-Process "C:\Temp\gpo-rapport.html"
```

Wil je snel via de opdrachtregel zien waarom een bepaalde GPO is overgeslagen of welke instelling op computer- of gebruikersniveau actief is, gebruik dan `gpresult /r` of filter `gpresult /z` met PowerShell.

```powershell safe
# Overzicht van toegepaste en geweigerde GPO's voor zowel computer als gebruiker
gpresult /r

# In super-verbose uitvoer zoeken naar een specifieke beleidsnaam of registerpad
gpresult /z | Select-String -Pattern "Winning GPO|GPO:|ScreenSave|Loopback" -Context 1,1
```

Voor een snelle visuele blik op klassieke Administrative Templates (zoals Windows Update of AppLocker) kun je aanvullend `rsop.msc` starten.

```powershell safe
# Resultant Set of Policy (MMC) starten voor klassieke beleidsinstellingen
Start-Process "rsop.msc"
```

## Voorbeeld

Hieronder zie je een fragment uit `gpresult /r` waarop direct duidelijk wordt waarom een GPO niet actief is op het werkstation.

```text output
COMPUTER SETTINGS
------------------
    CN=WS-FIN-014,OU=Werkstations,OU=Financien,DC=contoso,DC=local
    Last time Group Policy was applied: 15-12-2026 at 09:15:42
    Group Policy was applied from:      DC01.contoso.local

    Applied Group Policy Objects
    -----------------------------
        Default Domain Policy
        WS-Security-Baseline-Win11
        WS-Financien-Printers

    The following GPOs were not applied because they were filtered out
    -------------------------------------------------------------------
        WS-Laptop-BitLocker
            Filtering:  Denied (WMI Filter)
        WS-Test-EdgePolicy
            Filtering:  Denied (Security)
```

In dit voorbeeld zie je direct dat `WS-Laptop-BitLocker` is tegengehouden door een WMI-filter (logisch op een desktop) en `WS-Test-EdgePolicy` door beveiligingsfiltering. In `C:\Temp\gpo-rapport.html` klap je onder **Settings** de sectie **Show all** uit om per instelling de kolom **Winning GPO** en **Precedence** te bekijken.

## Veelvoorkomende fouten

- **`gpresult /h` zonder administratorrechten uitvoeren**: als gewone gebruiker bevat het rapport alleen *User Configuration* en ontbreekt de volledige *Computer Configuration*. Start altijd een verhoogde sessie.
- **Alleen op `rsop.msc` vertrouwen**: `rsop.msc` ondersteunt geen Group Policy Preferences (GPP) zoals printers, register-items onder Preferences of netwerkstations. Gebruik altijd `gpresult /h` als primaire bron.
- **Vergeten van Computer-leesrechten bij Security Filtering**: sinds MS16-072 moet op elke GPO met aangepaste beveiligingsfiltering ook `Authenticated Users` of `Domain Computers` minimaal **Read**-rechten hebben, anders faalt de verwerking stilzwijgend.
- **Loopback Processing over het hoofd zien**: als gebruikersinstellingen plotseling veranderen op een gedeelde pc of RDS-server, controleer in het HTML-rapport onder *Computer Configuration > System > Group Policy* of **User Group Policy loopback processing mode** op `Replace` of `Merge` staat.

## Controle achteraf

Na het aanpassen van de GPO-volgorde, beveiligingsfiltering of WMI-filter op de domeincontroller forceer je een update op de client en controleer je het vernieuwde rapport en het GroupPolicy-logboek.

```powershell change admin
# Beleid opnieuw ophalen en verwerken controleren
gpupdate /force
gpresult /h "C:\Temp\gpo-rapport-na.html" /f

# Recente GroupPolicy-waarschuwingen of fouten (Event ID's met Level 2 of 3) controleren
Get-WinEvent -FilterHashtable @{ LogName = 'Microsoft-Windows-GroupPolicy/Operational'; Level = 2, 3 } -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```
