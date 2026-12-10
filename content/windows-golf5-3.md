---
id: windows-appx-standaardapps-verwijderen-herstellen-powershell
title: Windows Appx-standaardapps verwijderen en herstellen met PowerShell
category: windows
subcategory: Werkplekbeheer & Apps
description: Beheer, verwijder en herstel ingebouwde Windows-standaardapps (Appx en provisioned packages) veilig via PowerShell.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows 11, PowerShell, Appx, DISM]
tags: [appx, get-appxpackage, remove-appxpackage, provisioned-package, standaardapps, bloatware, powershell, windows-store, herregistreren, werkplekbeheer, add-appxpackage, msix]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [wsrv-troubleshoot-sfc-dism-component-store, services-processen-beheren, gpupdate-gpresult, windows-werkplek-migratie-usmt-profieloverdracht-concept]
status: practice
errorcodes: []
source: Microsoft Learn - Appx PowerShell Module | https://learn.microsoft.com/en-us/powershell/module/appx/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je ongewenste standaardapps uit een zakelijke Windows-werkplek wilt verwijderen, wilt voorkomen dat ze bij nieuwe gebruikersprofielen opnieuw worden geïnstalleerd, of wanneer een beschadigde standaardapp zoals de Rekenmachine of Foto's hersteld moet worden.

## Verschil tussen geïnstalleerde en provisioned packages

In Windows bestaan moderne apps (MSIX/Appx) op twee niveaus. Als je alleen het gebruikerspakket verwijdert, krijgt een nieuwe gebruiker op dezelfde werkplek de app alsnog terug.

| Commando | Scope | Effect |
| --- | --- | --- |
| `Get-AppxPackage` | Huidige gebruiker (of `-AllUsers`) | Toont geïnstalleerde Appx-pakketten |
| `Remove-AppxPackage` | Huidige gebruiker (of `-AllUsers`) | Verwijdert pakket voor bestaande profielen |
| `Get-AppxProvisionedPackage -Online` | Windows-image (alle toekomstige gebruikers) | Toont voorgeïnstalleerde basispakketten |
| `Remove-AppxProvisionedPackage -Online` | Windows-image | Voorkomt installatie bij nieuwe gebruikers |
| `Add-AppxPackage -Register` | Huidige gebruiker | Herregistreert een beschadigde standaardapp |

> [!VERIFIEER] Pakketnamen zoals `Microsoft.BingNews` of `Microsoft.XboxGamingOverlay` verschillen per Windows 10/11-versie en build. Controleer altijd eerst met `Get-AppxPackage` welke exacte naam aanwezig is en verwijder nooit kritieke systeemcomponenten zoals `Microsoft.WindowsStore` of `Microsoft.DesktopAppInstaller` zonder beleidskeuze.

## Stappenplan

### 1. Inventariseer aanwezige standaardapps

Start PowerShell als administrator en bekijk zowel geïnstalleerde als provisioned pakketten:

```powershell safe
Get-AppxPackage -AllUsers | Select-Object Name, PackageFullName | Sort-Object Name
Get-AppxProvisionedPackage -Online | Select-Object DisplayName, PackageName | Sort-Object DisplayName
```

### 2. Verwijder een specifieke standaardapp voor alle gebruikers en nieuwe profielen

Gebruik de exacte pakketnaam uit stap 1. Onderstaand voorbeeld verwijdert de Clipchamp-app op een zakelijke werkplek:

```powershell change admin
Get-AppxPackage -AllUsers -Name "Clipchamp.Clipchamp" | Remove-AppxPackage -AllUsers
Get-AppxProvisionedPackage -Online | Where-Object DisplayName -eq "Clipchamp.Clipchamp" | Remove-AppxProvisionedPackage -Online
```

### 3. Herstel een defecte standaardapp via herregistratie

Start een ingebouwde app zoals de Windows Rekenmachine niet meer op? Herregistreer dan het manifest vanuit de installatiemap van het pakket:

```powershell change admin
Get-AppxPackage -AllUsers -Name "Microsoft.WindowsCalculator" | ForEach-Object {
    Add-AppxPackage -DisableDevelopmentMode -Register "$($_.InstallLocation)\AppXManifest.xml"
}
```

## Voorbeeld

Op werkplek `WS-01.contoso.local` (`10.20.10.25`) controleert een beheerder eerst de provisioned pakketten en verwijdert daarna een niet-zakelijke app:

```text output
PS C:\WINDOWS\system32> Get-AppxProvisionedPackage -Online | Where-Object DisplayName -like "*Clipchamp*"

DisplayName  : Clipchamp.Clipchamp
Version      : 3.1.10920.0
Architecture : neutral
ResourceId   : ~
PackageName  : Clipchamp.Clipchamp_3.1.10920.0_neutral_~_yxz26nhyzhsrt

PS C:\WINDOWS\system32> Get-AppxProvisionedPackage -Online | Where-Object DisplayName -eq "Clipchamp.Clipchamp" | Remove-AppxProvisionedPackage -Online

Path          :
Online        : True
RestartNeeded : False
```

## Veelvoorkomende fouten

- **Alleen `Remove-AppxPackage` uitvoeren zonder provisioned cleanup**: nieuwe gebruikers die daarna inloggen op de werkplek krijgen de app automatisch opnieuw.
- **Wildcards te ruim gebruiken (zoals `*Windows*` of `*Microsoft*`)**: dit kan essentiële systeemonderdelen zoals het Startmenu, Instellingen of de App Installer beschadigen.
- **PowerShell zonder administratorrechten starten**: commando's met `-AllUsers` of `-Online` falen met een `Access is denied`-foutmelding.
- **Herregistreren terwijl het proces nog actief is**: sluit eerst het hangende proces of log uit en weer in voordat je `Add-AppxPackage -Register` uitvoert.

## Controle achteraf

Controleer dat het pakket niet meer voorkomt bij bestaande profielen en in het image, of dat de herstelde app weer start:

```powershell safe
Get-AppxPackage -AllUsers -Name "Clipchamp.Clipchamp"
Get-AppxProvisionedPackage -Online | Where-Object DisplayName -eq "Clipchamp.Clipchamp"
```

---
id: windows-eventlog-applicatiecrash-1000-1001-analyseren
title: Applicatiecrashes analyseren via Event ID 1000 en 1001
category: windows
subcategory: Troubleshooting & Logging
description: Spoor de oorzaak van crashende Windows-applicaties op aan de hand van Application Error (Event ID 1000) en Windows Error Reporting (Event ID 1001).
kind: troubleshooting
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Event Log, PowerShell, Windows Error Reporting, Event Viewer]
tags: [event-id-1000, event-id-1001, application-error, wer, applicatiecrash, foutanalyse, get-winevent, exception-code, faulting-module, event-viewer, troubleshooting, crashdump]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W2]
related: [event-viewer-get-winevent-wevtutil, windows-opstarttijd-analyseren-event-id-100, wsrv-troubleshoot-sfc-dism-component-store, services-processen-beheren]
status: practice
errorcodes: []
source: Microsoft Learn - Windows Error Reporting | https://learn.microsoft.com/en-us/windows/win32/wer/windows-error-reporting | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze analysestappen wanneer een programma op een Windows-werkplek of server onverwacht afsluit zonder duidelijke foutmelding op het scherm. Met Event ID 1000 en 1001 in het `Application`-logboek achterhaal je welk proces crashte, welke DLL de fout veroorzaakte en waar het crashrapport is opgeslagen.

## Belangrijkste velden in Event ID 1000 en 1001

Een crash levert vrijwel altijd een koppel van twee gebeurtenissen op in het `Application`-logboek: eerst `Application Error` (1000), direct gevolgd door `Windows Error Reporting` (1001).

| Event ID | Bron (Provider) | Belangrijkste informatie | Wat je ermee vaststelt |
| --- | --- | --- | --- |
| `1000` | `Application Error` | `Faulting application name`, `Faulting module name`, `Exception code` | Welk programma en welke DLL of driver crashte |
| `1001` | `Windows Error Reporting` | `Event Name` (zoals `APPCRASH`), `Report Id`, pad naar `Report.wer` | Details voor leverancier of diepere crashanalyse |
| `1002` | `Application Hang` | Hangend proces en wachttijd | Onderscheid tussen vastlopen en echte crash |

Veelvoorkomende exception codes in Event ID 1000:
- `0xc0000005` (`ACCESS_VIOLATION`): geheugentoegangsfout, vaak door een defecte plug-in, verouderde driver of corrupte DLL.
- `0xc0000409` (`STATUS_STACK_BUFFER_OVERRUN`): beveiligings- of geheugenfout binnen de applicatie.
- `0xe0434352`: onafgehandelde .NET-uitzondering (controleer dan direct het voorafgaande Event ID `1026` van `.NET Runtime`).

> [!VERIFIEER] De exacte teksttaal van de velden in het logboek hangt af van de Windows-weergavetaal (Engels of Nederlands). De positie van de velden in het XML-element `EventData` blijft echter gelijk per Windows-versie.

## Crashgebeurtenissen opvragen met PowerShell

Filter de laatste 10 crash-events uit het `Application`-logboek met `Get-WinEvent`:

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName = 'Application'
    Id      = 1000, 1001, 1026
} -MaxEvents 10 | Format-List TimeCreated, Id, ProviderName, Message
```

Wil je gericht zoeken op één applicatienaam (bijvoorbeeld `OUTLOOK.EXE`) over de afgelopen 24 uur:

```powershell safe
$start = (Get-Date).AddHours(-24)
Get-WinEvent -FilterHashtable @{
    LogName   = 'Application'
    Id        = 1000
    StartTime = $start
} | Where-Object { $_.Message -match 'OUTLOOK\.EXE' } | Select-Object TimeCreated, Message
```

Bekijk het bijbehorende WER-rapport dat in Event ID 1001 wordt genoemd:

```powershell safe
Get-ChildItem -Path "C:\ProgramData\Microsoft\Windows\WER\ReportArchive" | Sort-Object LastWriteTime -Descending | Select-Object -First 5 Name, LastWriteTime
```

## Voorbeeld

Op server `SRV-01.contoso.local` (`10.20.10.5`) stopt een ERP-client herhaaldelijk. De beheerder vraagt Event ID 1000 en 1001 op:

```text output
TimeCreated  : 2-12-2026 09:42:18
Id           : 1000
ProviderName : Application Error
Message      : Faulting application name: ContosoERP.exe, version: 4.8.2.0
               Faulting module name: pdfexport.dll, version: 2.1.0.4
               Exception code: 0xc0000005
               Fault offset: 0x000000000004a120
               Faulting process id: 0x1b4c
               Faulting application path: C:\Program Files\ContosoERP\ContosoERP.exe
               Faulting module path: C:\Program Files\ContosoERP\plugins\pdfexport.dll

TimeCreated  : 2-12-2026 09:42:21
Id           : 1001
ProviderName : Windows Error Reporting
Message      : Fault bucket 184920145612, type 4
               Event Name: APPCRASH
               P1: ContosoERP.exe
               P4: pdfexport.dll
               Attached files: C:\ProgramData\Microsoft\Windows\WER\ReportArchive\AppCrash_ContosoERP.exe_a1b2c3\Report.wer
```

Uit de output blijkt direct dat niet het hoofdprogramma zelf, maar de module `pdfexport.dll` een `0xc0000005`-fout veroorzaakt.

## Veelvoorkomende fouten

- **Alleen naar de applicatienaam kijken en de faulting module negeren**: vaak crasht een invoegtoepassing, printerdriver of virusscanner-DLL in plaats van de hoofdtoepassing.
- **Event ID 1026 (.NET Runtime) overslaan bij `0xe0434352`**: de echte stacktrace van een .NET-crash staat vrijwel altijd één seconde eerder in Event ID 1026.
- **Logboek over het hoofd zien door automatische rotatie**: bij drukke RDS-servers kan het `Application`-logboek snel vollopen; exporteer relevante logs direct met `wevtutil epl`.
- **Geen tijdscorrelatie maken met updates**: vergelijk het crashmoment altijd met recent geïnstalleerde Windows-updates of applicatiepatches.

## Controle achteraf

Nadat je de defecte module hebt bijgewerkt of uitgeschakeld, test je de actie opnieuw en controleer je of er geen nieuwe Event ID 1000-meldingen verschijnen:

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName = 'Application'; Id = 1000; StartTime = (Get-Date).AddMinutes(-15) } -ErrorAction SilentlyContinue
```

---
id: windows-opstarttijd-analyseren-event-id-100
title: Windows-opstarttijd analyseren via Event ID 100
category: windows
subcategory: Prestaties & Diagnostiek
description: Meet en analyseer trage Windows-opstarttijden via het Diagnostics-Performance logboek met Event ID 100 en gerelateerde degradatie-events.
kind: troubleshooting
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Diagnostics-Performance, Event Viewer, PowerShell, Windows Boot]
tags: [event-id-100, opstarttijd, boot-performance, diagnostics-performance, event-id-101, traag-opstarten, get-winevent, prestaties, troubleshooting, drivers, services, windows-boot]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W1]
related: [event-viewer-get-winevent-wevtutil, windows-opstartproblemen-bcdedit-winre, services-processen-beheren, windows-eventlog-applicatiecrash-1000-1001-analyseren]
status: practice
errorcodes: []
source: Microsoft Learn - Get-WinEvent PowerShell | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-winevent | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze methode wanneer gebruikers klagen dat een Windows-werkplek of server steeds trager opstart. Met het operationele logboek `Microsoft-Windows-Diagnostics-Performance/Operational` meet je exact hoe lang het opstarten duurde (Event ID 100) en welke service, driver of opstartapp de vertraging veroorzaakt (Event ID 101 tot en met 110).

## Overzicht van opstart-events

Windows legt bij elke volledige start de opstartduur in milliseconden vast. De kritieke vervolg-events wijzen direct de vertragende component aan.

| Event ID | Betekenis | Waarop te letten |
| --- | --- | --- |
| `100` | Totale opstarttijd geregistreerd | `BootTime`, `MainPathBootTime` en `BootPostBootTime` (in ms) |
| `101` | Applicatie vertraagde opstarten | Naam van de opstartapp en extra vertraging in ms |
| `102` | Driver vertraagde opstarten | Drivernaam (`.sys`) tijdens kernel-initialisatie |
| `103` | Service vertraagde opstarten | Servicenaam die lang bleef hangen op `Starting` |
| `106` | Achtergrondtaak vertraagde opstarten | Geplande taak of agent tijdens logon |
| `200` | Totale afsluitduur geregistreerd | Handig wanneer herstarten lang duurt door traag afsluiten |

- **`MainPathBootTime`**: tijd totdat het bureaublad en aanmeldscherm gereed zijn.
- **`BootPostBootTime`**: tijd daarna totdat de CPU en schijf voldoende rustig zijn voor normaal gebruik.

> [!VERIFIEER] Wanneer Snel opstarten (Fast Startup / hybride afsluiten) actief is op Windows 10/11-werkplekken, wordt een gewone afsluit-en-startcyclus niet altijd als volledige cold boot gelogd. Gebruik altijd **Opnieuw opstarten** (`Restart-Computer`) om een zuivere Event ID 100-meting te forceren.

## Opstarttijden uitlezen met PowerShell

Lees de laatste 5 volledige opstartmetingen (Event ID 100) uit inclusief de onderliggende tijden uit de XML-eigenschappen:

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-Diagnostics-Performance/Operational'
    Id      = 100
} -MaxEvents 5 | ForEach-Object {
    $xml = [xml]$_.ToXml()
    $data = @{}
    foreach ($item in $xml.Event.EventData.Data) {
        $data[$item.Name] = $item.'#text'
    }
    [PSCustomObject]@{
        Tijdstip       = $_.TimeCreated
        TotaalSec      = [math]::Round(([int]$data['BootTime']) / 1000, 1)
        MainPathSec    = [math]::Round(([int]$data['MainPathBootTime']) / 1000, 1)
        PostBootSec    = [math]::Round(([int]$data['BootPostBootTime']) / 1000, 1)
        Degradatie     = $data['BootIsDegradation']
    }
} | Format-Table -AutoSize
```

Zoek vervolgens de exacte boosdoeners (Event ID 101 tot en met 110) van de afgelopen 7 dagen:

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName   = 'Microsoft-Windows-Diagnostics-Performance/Operational'
    Id        = 101, 102, 103, 106
    StartTime = (Get-Date).AddDays(-7)
} | Select-Object TimeCreated, Id, LevelDisplayName, Message | Format-List
```

## Voorbeeld

Na een klacht over een trage werkplek `WS-14.contoso.local` (`10.20.10.44`) blijkt uit Event ID 100 en 103 dat een verouderde backup-agent de start met 42 seconden vertraagt:

```text output
Tijdstip            TotaalSec MainPathSec PostBootSec Degradatie
--------            --------- ----------- ----------- ----------
2-12-2026 08:14:09       96,4        64,2        32,2 true
1-12-2026 08:09:51       94,8        62,9        31,9 true
28-11-2026 08:11:02      31,5        21,1        10,4 false

TimeCreated      : 2-12-2026 08:14:12
Id               : 103
LevelDisplayName : Warning
Message          : This service caused a delay in the system startup process:
                   File Name : ContosoBackupSvc.exe
                   Friendly Name : Contoso Workstation Backup Service
                   Total Time : 45812ms
                   Degradation Time : 42110ms
```

## Veelvoorkomende fouten

- **Verwachten dat elke start een Event ID 100 maakt**: bij Fast Startup of sluimerstand wordt de kernel niet volledig herstart; test altijd na een volledige reboot.
- **Alleen `BootTime` bekijken zonder splitsing**: een hoge `MainPathBootTime` wijst meestal op drivers, Group Policy of netwerkinitialisatie, terwijl een hoge `BootPostBootTime` wijst op zware opstartapps of antivirus-scans na aanmelding.
- **Logboek uitgeschakeld op minimale serverinstallaties**: controleer met `wevtutil gl Microsoft-Windows-Diagnostics-Performance/Operational` of `enabled: true` actief is.
- **Eén losse meting als conclusie nemen**: direct na Windows Update (Patch Tuesday) is de eerste herstart normaal gesproken langer; vergelijk altijd met minimaal drie eerdere starts.

## Controle achteraf

Herstart de machine nadat je de vertragende service op `Automatic (Delayed Start)` hebt gezet of de defecte driver hebt bijgewerkt, en controleer de nieuwste Event ID 100:

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-Diagnostics-Performance/Operational'
    Id      = 100
} -MaxEvents 1 | Select-Object TimeCreated, Message
```

---
id: windows-systeembestand-hash-controleren-get-filehash
title: Bestandsintegriteit en hash controleren met Get-FileHash
category: windows
subcategory: Beveiliging & Integriteit
description: Controleer of gedownloade installers, ISO-images of Windows-systeembestanden ongewijzigd en integer zijn met SHA256-hashes via Get-FileHash.
kind: command
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: beginner
tech: [PowerShell, SHA256, CertUtil, Windows Security]
tags: [get-filehash, sha256, hash, checksum, integriteit, bestandsverificatie, certutil, powershell, beveiliging, iso-verificatie, security, systeembestanden]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W3]
related: [wsrv-troubleshoot-sfc-dism-component-store, cmd-basiscommandos-naslag, ntfs-rechten-icacls, windows-bitlocker-schijfversleuteling]
status: official
errorcodes: []
source: Microsoft Learn - Get-FileHash | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/get-filehash | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `Get-FileHash` om cryptografisch te bewijzen dat een gedownload installatiebestand, ISO-image, script of Windows-systeembestand exact overeenkomt met het origineel en niet corrupt geraakt of gemanipuleerd is.

## Ondersteunde algoritmen en keuzehulp

Een hashfunctie berekent een unieke vingerafdruk over alle bytes van een bestand. Zelfs één gewijzigde bit levert een volledig andere hash op.

| Algoritme | Lengte (hex) | Aanbeveling | Typisch gebruik |
| --- | --- | --- | --- |
| `SHA256` | 64 tekens | **Standaard en aanbevolen** | ISO-images, installers, security-verificatie |
| `SHA384` | 96 tekens | Veilig alternatief | Leveranciers die hogere bitsterkte vereisen |
| `SHA512` | 128 tekens | Veilig alternatief | Linux/Open-source releases en backups |
| `SHA1` | 40 tekens | Verouderd (alleen legacy) | Oudere controlelijsten zonder SHA256 |
| `MD5` | 32 tekens | **Niet veilig tegen manipulatie** | Alleen snelle foutdetectie op beschadigde downloads |

> [!VERIFIEER] In Windows PowerShell 5.1 en PowerShell 7 is `SHA256` het standaardalgoritme van `Get-FileHash`. Controleer bij externe software altijd of de leverancier de hash publiceert via een vertrouwde HTTPS-pagina of gesigneerd checksum-bestand.

## Basiscommando's in PowerShell en CMD

Bereken de SHA256-hash van één bestand:

```powershell safe
Get-FileHash -Path "C:\Install\WinServer2025.iso" -Algorithm SHA256
```

Vergelijk een berekende hash automatisch met de verwachte waarde van de leverancier (hoofdletterongevoelig in PowerShell):

```powershell safe
$verwacht = "9F86D081884C7D659A2FEAA0C55AD015A3BF4F1B2B0B822CD15D6C15B0F00A08"
$actueel  = (Get-FileHash -Path "C:\Install\agent-setup.msi" -Algorithm SHA256).Hash
$actueel -eq $verwacht
```

Bereken in één keer hashes voor alle bestanden in een map en sla ze op als baseline-CSV voor latere integriteitscontrole:

```powershell safe
Get-ChildItem -Path "C:\Scripts\Productie" -File | Get-FileHash -Algorithm SHA256 | Export-Csv -Path "C:\Temp\baseline-hashes.csv" -NoTypeInformation
```

Heb je alleen een Command Prompt (CMD) beschikbaar, dan kun je hetzelfde doen met `certutil`:

```cmd safe
certutil -hashfile "C:\Install\agent-setup.msi" SHA256
```

## Voorbeeld

Op beheerserver `SRV-01.contoso.local` (`10.20.10.5`) controleert een beheerder een gedownload Windows-beheerscript en vergelijkt de hash met de vrijgegeven waarde uit de wijzigingsaanvraag:

```text output
PS C:\Install> Get-FileHash -Path "C:\Install\Contoso-Deploy.ps1" -Algorithm SHA256 | Format-List

Algorithm : SHA256
Hash      : 4A7D1ED414474E4033AC29CCB8653D9B3F2E8A9C6D4E1F0B82A1C7E3D5F9B204
Path      : C:\Install\Contoso-Deploy.ps1

PS C:\Install> (Get-FileHash "C:\Install\Contoso-Deploy.ps1" -Algorithm SHA256).Hash -eq "4a7d1ed414474e4033ac29ccb8653d9b3f2e8a9c6d4e1f0b82a1c7e3d5f9b204"
True
```

Omdat de uitkomst `True` is, is het bestand ongewijzigd aangekomen en mag het worden ingezet.

## Veelvoorkomende fouten

- **Handmatig op het oog vergelijken**: mensen missen snel één verwisseld teken in een 64-tekens lange SHA256-hash; laat PowerShell altijd vergelijken met `-eq`.
- **De hash van een onbetrouwbare mirror gebruiken**: als een aanvaller zowel de download als het checksum-bestand op dezelfde mirror aanpast, geeft een match valse zekerheid.
- **Verkeerde algoritmekeuze**: een MD5-hash vergelijken met een SHA256-waarde van de leverancier levert altijd `False` op door verschil in lengte en berekening.
- **Bestand nog in gebruik of half gedownload**: een onvolledige download of open lock geeft een foutmelding of afwijkende hash; wacht tot de overdracht volledig klaar is.

## Controle achteraf

Controleer bij het vergelijken van een opgeslagen baseline of er bestanden zijn gewijzigd sinds de referentiemeting:

```powershell safe
$baseline = Import-Csv "C:\Temp\baseline-hashes.csv"
$actueel  = Get-ChildItem -Path "C:\Scripts\Productie" -File | Get-FileHash -Algorithm SHA256
Compare-Object -ReferenceObject $baseline -DifferenceObject $actueel -Property Path, Hash
```

Geen output betekent dat alle bestanden nog exact overeenkomen met de opgeslagen baseline.

---
id: windows-werkplek-migratie-usmt-profieloverdracht-concept
title: Werkplekmigratie en gebruikersprofielen overzetten met USMT
category: windows
subcategory: Deployment & Migratie
description: Overzicht van het concept, de componenten en de fasen van User State Migration Tool (USMT) voor het migreren van Windows-gebruikersprofielen.
kind: concept
platform: Windows 10/11
difficulty: gemiddeld
tech: [USMT, Windows ADK, ScanState, LoadState]
tags: [usmt, scanstate, loadstate, werkplekmigratie, gebruikersprofiel, migratie, windows-adk, miguser, migapp, profieloverdracht, deployment, werkplekbeheer]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [windows-appx-standaardapps-verwijderen-herstellen-powershell, gpupdate-gpresult, ntfs-rechten-icacls, windows-bitlocker-schijfversleuteling]
status: general
errorcodes: []
source: Microsoft Learn - User State Migration Tool (USMT) | https://learn.microsoft.com/en-us/windows/deployment/usmt/usmt-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijp hoe de User State Migration Tool (USMT) uit de Windows Assessment and Deployment Kit (ADK) werkt wanneer je gebruikersprofielen, documenten en instellingen geautomatiseerd en reproduceerbaar moet verhuizen bij een hardwarevervanging (PC-refresh) of herinstallatie van Windows.

## Kerncomponenten van USMT

USMT is geen grafische wizard, maar een scriptbare command-line toolset die veel wordt gecombineerd met MDT, Configuration Manager (MECM) of eigen migratiescripts.

| Onderdeel | Type | Functie tijdens de migratie |
| --- | --- | --- |
| `ScanState.exe` | Uitvoerbaar bestand | Verzamelt gebruikersbestanden en instellingen op de oude werkplek naar een migration store |
| `LoadState.exe` | Uitvoerbaar bestand | Plaatst de opgeslagen profielgegevens terug op de nieuwe of opnieuw geïnstalleerde werkplek |
| `UsmtUtils.exe` | Hulpprogramma | Verifieert versleutelde stores, pakt gegevens uit en verwijdert hard-link stores veilig |
| `MigUser.xml` | Configuratiebestand | Bepaalt welke gebruikersmappen (Documenten, Bureaublad, Favorieten) mee worden genomen |
| `MigApp.xml` | Configuratiebestand | Bepaalt welke applicatie-instellingen en Windows-voorkeuren worden gemigreerd |
| `Config.xml` | Aangepast bestand | Gegenereerd met `/genconfig` om specifieke onderdelen uit te sluiten (zoals grote videomappen) |

## Migratiescenario's en opslagmethoden

Afhankelijk van of de gebruiker dezelfde pc behoudt of nieuwe hardware krijgt, kies je een andere opslagmethode:

1. **Side-by-side migratie (nieuwe hardware)**: `ScanState` schrijft een versleutelde en gecomprimeerde store naar een netwerkshare (bijvoorbeeld `\\SRV-01\MigStores$`) of externe schijf. Op de nieuwe pc leest `LoadState` deze store in.
2. **Wipe-and-load met Hard-Link Migration Store (dezelfde hardware)**: bestanden blijven fysiek op de NTFS-partitie staan via hard links (`/hardlink /nocompress`). Dit bespaart veel netwerkverkeer en migratietijd omdat gigabytes aan data niet gekopieerd hoeven te worden.

> [!VERIFIEER] Gebruik altijd de Windows ADK-versie van USMT die past bij het doelbesturingssysteem (zoals Windows 11). Installeer applicaties op de nieuwe werkplek bij voorkeur vóórdat `LoadState.exe` draait, zodat applicatie-instellingen uit `MigApp.xml` direct op de juiste plek landen.

## Voorbeeldcommando's (side-by-side scenario)

Profielen vastleggen op de oude werkplek (uitvoeren als administrator):

```cmd change admin
scanstate.exe \\SRV-01.contoso.local\MigStores$\WS-OLD /i:MigApp.xml /i:MigUser.xml /ue:*\* /ui:CONTOSO\* /encrypt /key:"TijdelijkeMigratieSleutel2026!" /l:C:\Temp\scanstate.log
```

Profielen terugzetten op de nieuwe werkplek nadat Windows en standaardapplicaties zijn geïnstalleerd:

```cmd change admin
loadstate.exe \\SRV-01.contoso.local\MigStores$\WS-OLD /i:MigApp.xml /i:MigUser.xml /ue:*\* /ui:CONTOSO\* /decrypt /key:"TijdelijkeMigratieSleutel2026!" /l:C:\Temp\loadstate.log
```

Met `/ue:*\* /ui:CONTOSO\*` sluit je lokale en oude testaccounts uit en migreer je uitsluitend domeinaccounts van `CONTOSO`.

## Voorbeeld

Samenvatting uit `loadstate.log` na een geslaagde profieloverdracht van `WS-OLD` naar `WS-NEW` via bestandsserver `SRV-01.contoso.local` (`10.20.10.5`):

```text output
2026-12-02 10:15:04, Info [0x000000] USMT Started at 2026/12/02:10:15:04.210
2026-12-02 10:15:05, Info [0x000000] Command line: loadstate.exe \\SRV-01.contoso.local\MigStores$\WS-OLD /i:MigApp.xml /i:MigUser.xml /ue:*\* /ui:CONTOSO\* /decrypt /l:C:\Temp\loadstate.log
2026-12-02 10:15:11, Info [0x000000] Selected user profile: CONTOSO\j.devries
2026-12-02 10:18:42, Info [0x000000] Restored 4.82 GB across 12.410 files (0 errors, 2 warnings)
2026-12-02 10:18:43, Info [0x000000] Success. Return code: 0
```

## Veelvoorkomende fouten

- **Verkeerde architectuur starten (x86 vs. amd64)**: gebruik op 64-bits Windows altijd de `amd64`-map van USMT om problemen met 64-bits registerpaden en systeemmappen te voorkomen.
- **Oude ongebruikte profielen meemigreren**: zonder filters zoals `/uel:90` (alleen gebruikers actief in de laatste 90 dagen) en `/ue` / `/ui` groeit de migration store onnodig met verouderde profielen.
- **Store niet versleutelen op een gedeelde netwerkmap**: een migration store bevat vertrouwelijke documenten; gebruik altijd `/encrypt` en strikte NTFS-rechten op de share.
- **Applicaties pas na `LoadState` installeren**: sommige programma's overschrijven bij de eerste installatie de teruggezette gebruikersinstellingen als ze niet vooraf aanwezig zijn.

## Controle achteraf

Controleer de return code (`0` = volledig geslaagd) in `loadstate.log`, verifieer de aanwezigheid van gebruikersmappen onder `C:\Users` en laat de gebruiker inloggen om bureaublad, documenten en applicatie-instellingen te bevestigen:

```powershell safe
Select-String -Path "C:\Temp\loadstate.log" -Pattern "Return code|Error|Warning" | Select-Object -Last 10
```
