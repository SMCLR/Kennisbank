---
id: win-mdm-autopilot-hardware-hash-ophalen
title: Windows Autopilot Hardware Hash (4K HH) verzamelen met Get-WindowsAutopilotInfo
category: windows
subcategory: Apparaatbeheer en Intune
description: Verzamel de 4K Hardware Hash van een Windows 10- of 11-werkstation met Get-WindowsAutopilotInfo of CIM en exporteer deze naar CSV voor import in Microsoft Intune.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Intune, Autopilot]
tags: [autopilot, hardware-hash, 4k-hh, get-windowsautopilotinfo, intune, csv-export, mdm, oobe, grouptag]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-mdm-autopilot-esp-timeout-diagnose, windows-werkplek-schoon-opleveren-autopilot-reset-client, windows-mdm-inschrijving-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Om een bestaand Windows-apparaat of een nieuw werkstation zonder leverancierskoppeling te registreren voor Windows Autopilot, heeft Microsoft Intune de unieke hardware-identificatie nodig: de 4K Hardware Hash (4K HH). Met het PowerShell-script `Get-WindowsAutopilotInfo` lees je het serienummer en de hardware-hash uit via WMI/CIM en schrijf je deze direct weg naar een CSV-bestand of upload je ze rechtstreeks naar de tenant.

## Belangrijkste onderdelen en parameters

De hardware-hash wordt opgeslagen in de lokale WMI-namespace `root\cimv2\mdm\dmmap` onder de klasse `MDM_DevDetail_Ext01`. Het community- en Microsoft-script `Get-WindowsAutopilotInfo` automatiseert het uitlezen en opmaken in het exacte CSV-formaat dat Intune verwacht.

| Parameter / Onderdeel | Functie | Wanneer gebruiken |
| --- | --- | --- |
| `-OutputFile` | Slaat de uitvoer op als CSV-bestand met vereiste kolommen | Offline import via Intune Admin Center of verzamelen op USB |
| `-Append` | Voegt het apparaat toe aan een bestaand CSV-bestand | Bulkverzameling van meerdere laptops op één USB-stick |
| `-GroupTag` | Vult de kolom `Group Tag` in voor dynamische Entra ID-groepen | Direct toewijzen aan het juiste Autopilot-profiel (bijv. `Werkplek-NL`) |
| `-Online` | Uploadt de hash direct via Microsoft Graph naar Intune | Snelle registratie met internetverbinding en Intune-beheerdersaccount |
| `-Assign` | Wacht bij `-Online` tot het Autopilot-profiel is toegewezen | Verificatie tijdens OOBE voordat de gebruiker inlogt |
| `MDM_DevDetail_Ext01` | Onderliggende CIM-klasse met eigenschap `DeviceHardwareData` | Handmatige controle zonder externe PowerShell Gallery-verbinding |

## Stappenplan en commando's

Open een verhoogde PowerShell-sessie (of druk in OOBE op `Shift+F10` en start `powershell`). Sta scriptuitvoering tijdelijk toe voor het huidige proces en installeer het script uit de PowerShell Gallery.

```powershell change admin
# Uitvoeringsbeleid alleen voor deze sessie aanpassen en script installeren
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
Install-PackageProvider -Name NuGet -MinimumVersion 2.8.5.201 -Force
Install-Script -Name Get-WindowsAutopilotInfo -Force
```

Exporteer vervolgens de hardware-hash naar een lokale map of USB-stick. Met `-Append` verzamel je meerdere apparaten in één bestand en met `-GroupTag` koppel je direct een profieltag.

```powershell change admin
# Hardware hash exporteren naar CSV met Group Tag
New-Item -Path "C:\Temp" -ItemType Directory -Force | Out-Null
Get-WindowsAutopilotInfo -OutputFile "C:\Temp\AutopilotHWID.csv" -GroupTag "Werkplek-NL" -Append
```

Wil je alleen controleren of het systeem überhaupt een geldige 4K Hardware Hash genereert zonder iets te installeren, lees de CIM-klasse dan rechtstreeks uit.

```powershell safe
# Controleren of DeviceHardwareData aanwezig is via CIM
$hash = (Get-CimInstance -Namespace root/cimv2/mdm/dmmap -ClassName MDM_DevDetail_Ext01).DeviceHardwareData
$serial = (Get-CimInstance -ClassName Win32_BIOS).SerialNumber

[PSCustomObject]@{
    SerialNumber = $serial
    HashLengte   = $hash.Length
    HashGeldig   = ($hash.Length -ge 4000)
}
```

## Voorbeeld

Hieronder zie je de controle-uitvoer van het geëxporteerde CSV-bestand en de CIM-validatie op een Windows 11-laptop.

```text output
SerialNumber HashLengte HashGeldig
------------ ---------- ----------
5CD2148K9M         4000       True

Device Serial Number,Windows Product ID,Hardware Hash,Group Tag
5CD2148K9M,,T0GoAQEAHAAAAAoA...<ingekort>...,Werkplek-NL
```

Het CSV-bestand bevat de verplichte kopregel (`Device Serial Number,Windows Product ID,Hardware Hash,Group Tag`) en een hash van circa 4000 tekens. Upload dit bestand in Intune via **Devices > Enrollment > Windows Autopilot > Devices > Import**.

## Veelvoorkomende fouten

- **Foutmelding `NuGet provider is required` of TLS-fout tijdens installatie**: Op oudere Windows 10-builds staat TLS 1.2 niet standaard actief in PowerShell 5.1. Voer eerst `[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12` uit voordat je `Install-Script` start.
- **Lege `Hardware Hash` bij virtuele machines of zonder TPM**: De 4K Hardware Hash vereist een actieve TPM 2.0 (of virtuele TPM in Hyper-V/VMware) en een geldig SMBIOS-serienummer. Controleer TPM-status met `Get-Tpm`.
- **CSV wordt geweigerd in Intune door verkeerde scheidingstekens**: Wanneer je de CSV opent en opslaat in een Nederlandstalige Excel, verandert de komma (`,`) in een puntkomma (`;`). Open en bewerk het bestand altijd in Kladblok of VS Code, nooit in Excel.
- **Apparaat bestaat al in een andere tenant (fout 806 / ZtdDeviceAlreadyAssigned)**: De hardware-hash is nog gekoppeld aan een eerdere organisatie of leverancier. Verwijder het apparaat eerst uit de oude tenant of vraag de leverancier om ontkoppeling.

## Controle achteraf

Verifieer dat de CSV een geldige kopregel heeft, komma-gescheiden is en geen lege hash bevat voordat je het bestand uploadt.

```powershell safe
# CSV-structuur en aantal ingelezen apparaten controleren
$csv = Import-Csv -Path "C:\Temp\AutopilotHWID.csv"
$csv | Select-Object "Device Serial Number", "Group Tag", @{Name="HashLengte";Expression={$_."Hardware Hash".Length}}
```

---
id: win-mdm-intune-ime-logs-analyseren
title: Intune Management Extension (IME) logbestanden op een client lezen
category: windows
subcategory: Apparaatbeheer en Intune
description: Analyseer IntuneManagementExtension.log en AppWorkload.log op een Windows-client om falende Win32-apps, PowerShell-scripts en Remediations te diagnosticeren.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Intune]
tags: [ime, intune-management-extension, intunemanagementextension-log, appworkload, win32app, troubleshooting, logs, remediations, sidecar]
wp: [B1-K1-W1, P2-K2-W1]
related: [win-mdm-company-portal-sync-troubleshoot, win-mdm-mdmdiagnostics-cab-rapport-genereren, windows-mdm-handmatige-synchronisatie]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows-clients die via Microsoft Intune worden beheerd gebruiken de Intune Management Extension (IME, intern ook wel Sidecar genoemd) voor het uitrollen van Win32-applicaties, PowerShell-scripts en Proactive Remediations. Wanneer een applicatie blijft hangen op *Installeren* of faalt met een foutcode, bieden de lokale IME-logbestanden het exacte download-, detectie- en installatieverloop.

## Belangrijkste onderdelen en parameters

Alle IME-logs staan standaard in `C:\ProgramData\Microsoft\IntuneManagementExtension\Logs` en zijn opgeslagen in het CMTrace-formaat. Sinds recente IME-versies is de logging opgesplitst in meerdere gespecialiseerde bestanden.

| Logbestand | Inhoud | Gebruiken bij |
| --- | --- | --- |
| `IntuneManagementExtension.log` | Hoofdlog van de IME-service, check-ins en algemene fouten | Service start niet, authenticatie- of check-in-problemen |
| `AppWorkload.log` | Download, decodering, detectieregels en installatie van Win32-apps | Win32-app faalt, verkeerde exitcode of detectieregel klopt niet |
| `AgentExecutor.log` | Uitvoering van PowerShell-scripts en detectiescripts | Platformscripts en custom detection scripts debuggen |
| `HealthScripts.log` | Uitvoering van Intune Remediations (detectie en herstel) | Controleren of een Remediation-script is gedraaid en wat de uitvoer was |
| `ClientHealth.log` | Gezondheidscontroles van de IME-agent zelf | Vaststellen of de agent zichzelf kan bijwerken |

## Stappenplan en commando's

Controleer eerst of de IME-service draait en bekijk welke logbestanden het meest recent zijn bijgewerkt.

```powershell safe
# Status van de IME-service en recente logbestanden opvragen
Get-Service -Name IntuneManagementExtension | Select-Object Name, Status, StartType

Get-ChildItem -Path "C:\ProgramData\Microsoft\IntuneManagementExtension\Logs" -Filter "*.log" |
    Sort-Object LastWriteTime -Descending |
    Select-Object Name, LastWriteTime, @{Name="GrootteKB";Expression={[math]::Round($_.Length / 1KB, 1)}}
```

Filter vervolgens direct in `AppWorkload.log` op foutmeldingen, exitcodes of een specifieke applicatie-ID (GUID uit het Intune Admin Center).

```powershell safe
# Zoeken naar Win32-app fouten en exitcodes in AppWorkload.log
$logPad = "C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\AppWorkload.log"
Select-String -Path $logPad -Pattern "ExitCode|Detection|Failed|Error|Win32App" |
    Select-Object -Last 25 |
    ForEach-Object { $_.Line }
```

Wil je de laatste fouten uit `AgentExecutor.log` live volgen terwijl je een nieuwe check-in forceert, herstart dan de IME-service en lees het logbestand met `-Wait`.

```powershell change admin
# Nieuwe IME-check-in forceren door de service te herstarten
Restart-Service -Name IntuneManagementExtension -Force
```

```powershell safe
# Live meelezen met AppWorkload.log (stoppen met Ctrl+C)
Get-Content -Path "C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\AppWorkload.log" -Tail 20 -Wait
```

## Voorbeeld

Hieronder zie je een representatief fragment uit `AppWorkload.log` waarbij een Win32-installatie wel exitcode `0` teruggeeft, maar de detectieregel het bestand niet vindt.

```text output
<![LOG[[Win32App] Installation is done, collecting result]LOG]!><time="10:14:22.118" date="12-10-2026">
<![LOG[[Win32App] lpExitCode is defined as 0]LOG]!><time="10:14:22.121" date="12-10-2026">
<![LOG[[Win32App] Checked File/Folder detection rule: C:\Program Files\ContosoApp\app.exe -> Not Detected]LOG]!><time="10:14:22.340" date="12-10-2026">
<![LOG[[Win32App] EnforcementStateMessage: Detection failed after install. ErrorCode: 0x87D1041C]LOG]!><time="10:14:22.345" date="12-10-2026">
```

De foutcode `0x87D1041C` betekent dat de installer succesvol afsloot (`ExitCode 0`), maar dat de detectieregel de applicatie daarna niet aantrof. Vaak wijst het pad naar `Program Files` in plaats van `Program Files (x86)`, of was het een 32-bits installer op een 64-bits systeem.

## Veelvoorkomende fouten

- **Alleen in `IntuneManagementExtension.log` zoeken naar Win32-apps**: Op moderne clients staat het merendeel van de Win32-app-details in `AppWorkload.log`. Als je alleen het hoofdlog controleert, mis je de exitcode en detectieresultaten.
- **Logbestanden openen in Kladblok zonder filter**: IME-logs groeien snel tot enkele megabytes met CMTrace-metadata. Gebruik `Select-String`, `CMTrace.exe` of PowerShell-filters om gericht op de App-GUID te zoeken.
- **Vergeten dat geroteerde logs (`-YYYYMMDD-HHMMSS.log`) bestaan**: Zodra een logbestand circa 2 tot 4 MB bereikt, roteert IME het bestand. Een fout van eerder die dag staat daarom vaak in het vorige archiefbestand in dezelfde map.
- **IME is nog helemaal niet geïnstalleerd**: De IME-agent wordt pas automatisch uitgerold zodra er minstens één Win32-app, PowerShell-script of Remediation aan het apparaat of de gebruiker is toegewezen.

## Controle achteraf

Controleer na het herstarten van de service of het aanpassen van een detectieregel of de IME-agent foutloos draait en de gewenste app als *Detected* wordt gemarkeerd.

```powershell safe
# Controleren op recente detectiesuccessen in AppWorkload.log
Select-String -Path "C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\AppWorkload.log" -Pattern "Detected|EnforcementStateMessage" |
    Select-Object -Last 10
```

---
id: win-mdm-mdmdiagnostics-cab-rapport-genereren
title: MDM-diagnoserapport (MdmDiagnosticsTool.exe) genereren voor Intune-analyse
category: windows
subcategory: Apparaatbeheer en Intune
description: Gebruik MdmDiagnosticsTool.exe om een HTML-rapport of CAB-archief met Intune-beleid, CSP-instellingen en MDM-gebeurtenislogboeken op een Windows-client te verzamelen.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Intune, MDM]
tags: [mdmdiagnosticstool, mdm, intune, csp, cab, troubleshooting, diagnoserapport, policy-manager, device-enrollment]
wp: [B1-K1-W1, P2-K2-W1]
related: [win-mdm-intune-ime-logs-analyseren, win-mdm-autopilot-esp-timeout-diagnose, windows-mdm-inschrijving-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Intune-beleidsinstellingen (Configuration Profiles, Compliance Policies of Security Baselines) niet of slechts gedeeltelijk aankomen op een Windows-client, is het lastig om losse registersleutels en logboeken handmatig door te spitten. Met het ingebouwde hulpprogramma `MdmDiagnosticsTool.exe` genereer je in één keer een overzichtelijk HTML-rapport (`MDMDiagReport.html`) of een volledig CAB-diagnosepakket voor diepgaande analyse.

## Belangrijkste onderdelen en parameters

`MdmDiagnosticsTool.exe` staat standaard in `C:\Windows\System32` op elke Windows 10- en 11-client en ondersteunt twee hoofdfuncties: een leesbaar beleidsrapport exporteren of een compleet logpakket per diagnosegebied (`-area`) samenstellen.

| Parameter | Voorbeeldwaarde | Functie |
| --- | --- | --- |
| `-out` | `C:\Temp\MDMReport` | Genereert `MDMDiagReport.html` en `MDMDiagReport.xml` in de doelmap |
| `-area` | `DeviceEnrollment;DeviceProvisioning;Autopilot;TPM` | Kiest welke MDM-onderdelen en logboeken in het pakket komen |
| `-cab` | `C:\Temp\MDMDiag.cab` | Verpakt alle verzamelde logs, registerexports en rapporten in één CAB-bestand |
| `-zip` | `C:\Temp\MDMDiag.zip` | Alternatief voor `-cab` op nieuwere Windows 10/11-versies (maakt een ZIP-archief) |
| `MDMDiagReport.html` | Onderdeel van `-out` | Toont beheerde CSP-beleidsregels, laatste sync-tijd en foutcodes |
| `MDMDiagReport_RegistryDump.reg` | Onderdeel van `-cab` | Export van `PolicyManager` en `Enrollments` uit het register |

## Stappenplan en commando's

Maak eerst een uitvoermap aan en genereer het snelle HTML-rapport om direct toegepaste Intune-beleidsregels en CSP-waarden te bekijken.

```cmd admin
mkdir C:\Temp\MDMReport
MdmDiagnosticsTool.exe -out C:\Temp\MDMReport
```

Voor diepgaande analyse van inschrijvingsfouten, Autopilot of TPM-attestatie verzamel je een volledig CAB-pakket met meerdere gebieden en pak je dit uit voor inspectie.

```cmd admin
MdmDiagnosticsTool.exe -area DeviceEnrollment;DeviceProvisioning;Autopilot;TPM -cab C:\Temp\MDMDiag.cab
mkdir C:\Temp\MDMDiagUnpacked
expand C:\Temp\MDMDiag.cab -F:* C:\Temp\MDMDiagUnpacked
```

Met PowerShell kun je daarna snel de belangrijkste bestanden en eventuele MDM-fouten uit de XML-uitvoer filteren.

```powershell safe
# Overzicht van uitgepakte diagnosebestanden bekijken
Get-ChildItem -Path "C:\Temp\MDMDiagUnpacked" | Select-Object Name, Length | Sort-Object Name

# Fouten uit het MDM-gebeurtenislogboek direct naast het rapport opvragen
Get-WinEvent -LogName "Microsoft-Windows-DeviceManagement-Enterprise-Diagnostics-Provider/Admin" -MaxEvents 15 |
    Where-Object { $_.LevelDisplayName -in @("Error", "Warning") } |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

## Voorbeeld

Hieronder zie je de typische bestanden die na het uitpakken van `MDMDiag.cab` beschikbaar zijn voor analyse.

```text output
Name                                                              Length
----                                                              ------
AutopilotDDSZTDFile.json                                             842
MDMDiagHtmlReport.html                                            184520
MDMDiagReport.xml                                                 312410
MDMDiagReport_RegistryDump.reg                                    498112
microsoft-windows-devicemanagement-enterprise-diagnostics-prov... 262144
microsoft-windows-moderndeployment-diagnostics-provider-autopi...  65536
TpmHliInfo_Output.txt                                               2418
```

In `MDMDiagHtmlReport.html` zie je onder **Managed Policies** precies welke CSP-instellingen (zoals BitLocker, Defender of Windows Update) actief zijn, welke waarde is ingesteld en welke beleidsbron de instelling afdwingt.

## Veelvoorkomende fouten

- **Commando uitvoeren zonder administratorrechten**: Zonder verhoogde rechten ontbreken kritieke registerexports en eventlogs in het CAB-bestand, waardoor het rapport onvolledig blijft.
- **Gebieden scheiden met spaties in plaats van puntkomma's**: Bij `-area` moeten meerdere gebieden worden gescheiden door een puntkomma (`DeviceEnrollment;Autopilot`). In PowerShell moet je de lijst tussen aanhalingstekens zetten (`-area "DeviceEnrollment;Autopilot"`), omdat `;` anders als commando-scheiding wordt gezien.
- **Vergeten een doelmap aan te maken bij `-out`**: Als het bovenliggende pad niet bestaat, kan de tool een fout geven bij het wegschrijven van het rapport.
- **CAB-bestand delen zonder gevoelige gegevens te beseffen**: Het pakket bevat apparaatnamen, gebruikers-UPN's en beleidsinstellingen. Deel het alleen via beveiligde beheerkanalen en verwijder `C:\Temp\MDMDiag*` na afloop.

## Controle achteraf

Controleer of het HTML-rapport daadwerkelijk is aangemaakt en recent is bijgewerkt, en open het desgewenst in de standaardbrowser.

```powershell safe
# Controleren of het HTML-rapport compleet is gegenereerd
Get-Item -Path "C:\Temp\MDMReport\MDMDiagReport.html" | Select-Object FullName, Length, LastWriteTime
```

---
id: win-mdm-company-portal-sync-troubleshoot
title: Intune Bedrijfsportaal (Company Portal) synchronisatie- en app-fouten onderzoeken
category: windows
subcategory: Apparaatbeheer en Intune
description: Los synchronisatieproblemen, vastgelopen app-downloads en inlogfouten in het Microsoft Intune Bedrijfsportaal (Company Portal) op Windows 10/11 gestructureerd op.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Intune]
tags: [company-portal, bedrijfsportaal, intune, sync, app-installatie, troubleshooting, appx, enterprise-mgmt, mdm]
wp: [B1-K1-W1, B1-K2-W2]
related: [win-mdm-intune-ime-logs-analyseren, windows-mdm-handmatige-synchronisatie, windows-prt-problemen-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers installeren beschikbare bedrijfsapplicaties en controleren hun apparaatstatus via de app Bedrijfsportaal (Company Portal). Wanneer de knop **Synchroniseren** geen effect heeft, applicaties op *In behandeling* blijven staan of de app foutmeldingen geeft bij het aanmelden, moet je gericht vaststellen of de oorzaak ligt bij de Store-app, de MDM-sync-taak, de IME-service of het Entra ID-token.

## Belangrijkste onderdelen en parameters

Het Bedrijfsportaal is een Store-app (`Microsoft.CompanyPortal`) die zelf geen installaties uitvoert, maar opdrachten doorgeeft aan het Windows MDM-kanaal en de Intune Management Extension.

| Onderdeel | Locatie / Naam | Rol bij synchronisatie en apps |
| --- | --- | --- |
| Bedrijfsportaal-app | `Microsoft.CompanyPortal` (AppxPackage) | Gebruikersinterface voor zelfbediening en compliance-status |
| Lokale app-logs | `%LOCALAPPDATA%\Packages\Microsoft.CompanyPortal_8wekyb3d8bbwe\LocalState` | Bevat diagnosebestanden van de Company Portal-interface |
| MDM Sync-taak | `\Microsoft\Windows\EnterpriseMgmt\<GUID>\PushLaunch` | Voert de daadwerkelijke MDM-beleidssynchronisatie met Intune uit |
| IME-service | `IntuneManagementExtension` | Downloadt en installeert Win32-apps uit het Bedrijfsportaal |
| Entra ID PRT | `dsregcmd /status` (`AzureAdPrt`) | Verzorgt Single Sign-On voor het Bedrijfsportaal |

## Stappenplan en commando's

Controleer eerst of het Bedrijfsportaal correct is geïnstalleerd, of de IME-service actief is en of er een geldige Primary Refresh Token (PRT) aanwezig is.

```powershell safe
# Controleren van Company Portal-pakket, IME-service en MDM-sync-taken
Get-AppxPackage -Name "Microsoft.CompanyPortal" | Select-Object Name, Version, Status
Get-Service -Name "IntuneManagementExtension" | Select-Object Name, Status
Get-ScheduledTask -TaskPath "\Microsoft\Windows\EnterpriseMgmt\*" -TaskName "PushLaunch" -ErrorAction SilentlyContinue |
    Select-Object TaskPath, TaskName, State
```

Forceer daarna zowel een MDM-synchronisatie als een nieuwe IME-check-in zodat vastgelopen app-statussen opnieuw worden geëvalueerd.

```powershell change admin
# MDM PushLaunch-taak starten en IME-service herstarten
Get-ScheduledTask -TaskPath "\Microsoft\Windows\EnterpriseMgmt\*" -TaskName "PushLaunch" -ErrorAction SilentlyContinue |
    Start-ScheduledTask

Restart-Service -Name "IntuneManagementExtension" -Force
```

Blijft de Bedrijfsportaal-app zelf crashen of leeg laden, reset dan de lokale app-cache (voor de aangemelde gebruiker) en controleer de lokale logmap.

```powershell safe
# Recente Company Portal-logbestanden van de huidige gebruiker bekijken
$cpLogs = Join-Path $env:LOCALAPPDATA "Packages\Microsoft.CompanyPortal_8wekyb3d8bbwe\LocalState"
Get-ChildItem -Path $cpLogs -File -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 10 Name, LastWriteTime, Length
```

```powershell change
# Bedrijfsportaal-app resetten zonder gegevens van andere apps te raken
Get-AppxPackage -Name "Microsoft.CompanyPortal" | Reset-AppxPackage
```

## Voorbeeld

Hieronder zie je de uitvoer van de statuscontrole op een werkstation waarop het Bedrijfsportaal goed is geïnstalleerd en de MDM-taak gereed staat.

```text output
Name                    Version         Status
----                    -------         ------
Microsoft.CompanyPortal 11.2.1045.0     Ok

Name                      Status
----                      ------
IntuneManagementExtension Running

TaskPath                                                         TaskName   State
--------                                                         --------   -----
\Microsoft\Windows\EnterpriseMgmt\A1B2C3D4-E5F6-4789-ABCD-0123\  PushLaunch Ready
```

Als `PushLaunch` ontbreekt, is het apparaat niet correct ingeschreven in Intune. Als `IntuneManagementExtension` gestopt is, blijven Win32-apps in het Bedrijfsportaal eindeloos op *In behandeling* staan.

## Veelvoorkomende fouten

- **App-installatie blijft hangen terwijl MDM-sync wel werkt**: Bedrijfsportaal gebruikt IME voor Win32-apps. Als een eerdere Win32-installer op de achtergrond wacht op gebruikersinvoer (geen stille installatieparameter), blokkeert die de hele wachtrij. Controleer `AppWorkload.log` en lopende `msiexec.exe`-processen.
- **Melding *Kan geen verbinding maken* door verlopen PRT of klokafwijking**: Wanneer `AzureAdPrt` op `NO` staat in `dsregcmd /status` of de systeemtijd meer dan 5 minuten afwijkt, weigert Entra ID het token. Synchroniseer de tijd met `w32tm /resync` en meld opnieuw aan.
- **Gebruiker heeft geen Intune-licentie**: Zonder geldige Microsoft Intune-licentie op het gebruikersaccount toont het Bedrijfsportaal de melding dat het apparaat niet kan worden geopend of gesynchroniseerd.
- **Proxy of firewall blokkeert Intune-eindpunten**: SSL-inspectie op Microsoft-eindpunten (`*.manage.microsoft.com` en `*.delivery.mp.microsoft.com`) veroorzaakt stille synchronisatiefouten in het Bedrijfsportaal.

## Controle achteraf

Controleer in het MDM-gebeurtenislogboek of de meest recente synchronisatiesessie zonder foutcodes (zoals Event ID `208` of `209` voor succesvolle afronding) is voltooid.

```powershell safe
# Laatste 10 MDM-synchronisatiegebeurtenissen controleren
Get-WinEvent -LogName "Microsoft-Windows-DeviceManagement-Enterprise-Diagnostics-Provider/Admin" -MaxEvents 10 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

---
id: win-mdm-autopilot-esp-timeout-diagnose
title: Windows Autopilot Enrollment Status Page (ESP) blijft hangen: diagnose met Shift+F10
category: windows
subcategory: Apparaatbeheer en Intune
description: Diagnosticeer een vastgelopen Windows Autopilot Enrollment Status Page (ESP) met Shift+F10, registerstatus, MdmDiagnosticsTool en IME-logs.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, Intune, Autopilot]
tags: [autopilot, esp, enrollment-status-page, timeout, shift-f10, oobe, troubleshooting, mdmdiagnosticstool, intune]
wp: [B1-K1-W1, P2-K2-W1]
related: [win-mdm-autopilot-hardware-hash-ophalen, win-mdm-mdmdiagnostics-cab-rapport-genereren, win-mdm-intune-ime-logs-analyseren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een Windows Autopilot-inrichting houdt de Enrollment Status Page (ESP) de gebruiker tegen totdat vereiste certificaten, beveiligingsbeleid en verplichte applicaties zijn geïnstalleerd. Wanneer de ESP blijft hangen op *Apparaatvoorbereiding*, *Apparaatinstallatie* of *Accountinstallatie* en uiteindelijk een time-out geeft (vaak foutcode `0x800705b4`), moet je rechtstreeks vanuit OOBE achterhalen welke specifieke app of beleidsregel de voortgang blokkeert.

## Belangrijkste onderdelen en parameters

Tijdens de ESP draait Windows nog in de OOBE-fase. Met `Shift+F10` (op sommige laptops `Shift+Fn+F10`) open je een verhoogde opdrachtprompt als `SYSTEM` om direct logs en registerstatus uit te lezen.

| Diagnosebron | Pad / Commando | Wat je ermee vaststelt |
| --- | --- | --- |
| Opdrachtprompt in OOBE | `Shift+F10` → `powershell` | Directe toegang tot diagnosecommando's tijdens de ESP |
| ESP-registerstatus | `HKLM:\SOFTWARE\Microsoft\Windows\Autopilot\EnrollmentStatusTracking` | Welke verplichte apps nog op *In Progress* of *Error* staan |
| Autopilot-logboek | `Microsoft-Windows-ModernDeployment-Diagnostics-Provider/Autopilot` | Fouten bij profieldownload, TPM-attestatie en ESP-fasen |
| IME AppWorkload-log | `C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\AppWorkload.log` | Vastgelopen Win32-installaties of onverwachte herstarts tijdens ESP |
| CAB-export | `MdmDiagnosticsTool.exe -area Autopilot;TPM -cab C:\Temp\ESP.cab` | Volledig diagnosepakket voor analyse op een ander werkstation |

## Stappenplan en commando's

Druk zodra de ESP blijft hangen op `Shift+F10`, typ `powershell` en controleer eerst de ESP-voortgang in het register om te zien welke applicatie of taak nog niet is afgerond.

```powershell safe
# ESP-trackingstatus voor apparaat-apps (Sidecar / Win32) uitlezen
$espPad = "HKLM:\SOFTWARE\Microsoft\Windows\Autopilot\EnrollmentStatusTracking\Device\Setup\Apps\Tracking\Sidecar"
if (Test-Path $espPad) {
    Get-ItemProperty -Path $espPad | Format-List
} else {
    Write-Output "Sidecar-trackingpad nog niet aangemaakt; controleer Device Preparation."
}
```

Controleer vervolgens de meest recente Autopilot-gebeurtenissen en kijk of er een installer vastzit in `AppWorkload.log` of in de proceslijst.

```powershell safe
# Recente fouten uit het Autopilot-gebeurtenislogboek opvragen
Get-WinEvent -LogName "Microsoft-Windows-ModernDeployment-Diagnostics-Provider/Autopilot" -MaxEvents 20 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message

# Lopende installatieprocessen controleren (zoals msiexec of setup.exe)
Get-Process -Name msiexec, setup, IntuneManagementExtension -ErrorAction SilentlyContinue |
    Select-Object Name, Id, StartTime, CPU
```

Verzamel tot slot een compleet Autopilot-diagnosepakket op een USB-stick (bijvoorbeeld `D:\`) zodat je het rustig op een beheerwerkstation kunt analyseren.

```cmd admin
mkdir C:\Temp
MdmDiagnosticsTool.exe -area Autopilot;TPM -cab C:\Temp\AutopilotESP.cab
```

## Voorbeeld

Hieronder zie je een typische uitvoer bij het inspecteren van het Autopilot-logboek en het Sidecar-registerpad tijdens een ESP-time-out.

```text output
InstallationState : 2
{9f8a12b4-4c31-4a7d-9b10-1234567890ab} : 4

TimeCreated         Id LevelDisplayName Message
-----------         -- ---------------- -------
12/10/2026 09:42:11 100 Information     Autopilot policy downloaded successfully.
12/10/2026 09:58:14 503 Error           ESP timeout reached while waiting for Device Setup apps (0x800705b4).
```

In het Sidecar-registerpad staat de waarde `1` voor *Not installed*, `2` voor *In progress*, `3` voor *Completed* en `4` voor *Error*. Hier blokkeert de Win32-app met GUID `9f8a12b4-...` (status `4`) de afronding van de ESP. Zoek die GUID op in `AppWorkload.log` om de exacte oorzaak te zien.

## Veelvoorkomende fouten

- **Mixen van LOB-apps (.msi) en Win32-apps (.intunewin) tijdens ESP**: Beide installatietypen gebruiken Windows Installer (`msiexec.exe`) los van elkaar, wat leidt tot vergrendelingen en ESP-time-outs. Verpak MSI-installaties daarom altijd als Win32-app (`.intunewin`).
- **Onverwachte herstart door een verplichte app**: Wanneer een Win32-app tijdens de ESP een harde herstart afdwingt zonder dat Intune dit beheert, breekt de ESP-sessie af. Gebruik altijd parameters zoals `/norestart` en laat Intune de herstart regelen.
- **Gebruikers-apps toewijzen aan een apparaatgroep (of andersom) met blokkerende ESP**: Te veel zware applicaties als *verplicht blokkerend* instellen in het ESP-profiel overschrijdt de standaard time-out van 60 minuten. Houd het aantal blokkerende ESP-apps beperkt tot de kern (bijv. VPN, Office, browser).
- **TPM-attestatie faalt tijdens *Apparaatvoorbereiding***: Bij verouderde BIOS/UEFI-firmware of geblokkeerde toegang tot fabrikant-EK-certificaatservers blijft *Securing your hardware* hangen. Controleer `TpmHliInfo_Output.txt` in het CAB-pakket.

## Controle achteraf

Nadat je de problematische app hebt gecorrigeerd of uit de blokkerende ESP-lijst hebt gehaald, verifieer je op een nieuw ingericht testtoestel dat alle ESP-fasen binnen de time-out zijn afgerond.

```powershell safe
# Controleren of de laatste Autopilot-gebeurtenissen geen fouten meer tonen
Get-WinEvent -LogName "Microsoft-Windows-ModernDeployment-Diagnostics-Provider/Autopilot" -MaxEvents 10 |
    Where-Object { $_.LevelDisplayName -eq "Error" }
```

---
id: win-mdm-shared-pc-mode-onderwijs-zorg
title: Windows Shared PC Mode inrichten voor gedeelde les- en zorgwerkplekken
category: windows
subcategory: Apparaatbeheer en Intune
description: Configureer en controleer Windows Shared PC Mode voor gedeelde computers in het onderwijs of de zorg met automatische profielopruiming en snelle aanmelding.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Intune, MDM]
tags: [shared-pc, gedeelde-werkplek, onderwijs, zorg, profielopruiming, account-manager, csp, intune, opslagbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-mdm-provisioning-packages-icd-ppkg, windows-assigned-access-kiosk-plannen, win-mdm-mdmdiagnostics-cab-rapport-genereren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op gedeelde werkstations in klaslokalen, verpleegposten of balies loggen tientallen gebruikers per week in. Zonder speciaal beheer loopt de systeempartitie snel vol met oude gebruikersprofielen en vertraagt het aanmelden. Windows Shared PC Mode optimaliseert Windows 10/11 (Pro, Education en Enterprise) voor wisselende gebruikers door automatisch profielen op te ruimen, slaapstand en onderhoud te regelen en OneDrive-synchronisatie op gedeelde pc's te beperken.

## Belangrijkste onderdelen en parameters

Shared PC Mode wordt ingericht via Microsoft Intune (profieltype **Shared multi-user device** of de **Settings Catalog** onder `Shared PC`) of met een Provisioning Package (`.ppkg`). Onder water schrijft Windows deze instellingen naar de `SharedPC` Configuration Service Provider (CSP).

| CSP-instelling | Mogelijke waarden | Praktische betekenis |
| --- | --- | --- |
| `EnableSharedPCMode` | `1` (Aan) / `0` (Uit) | Activeert Shared PC Mode en bijbehorende optimalisaties |
| `AccountModel` | `0` (Guest), `1` (Domain), `2` (Domain+Guest) | Bepaalt of Entra ID/AD-accounts en/of een tijdelijk gastaccount mogen inloggen |
| `EnableAccountManager` | `1` (Aan) | Schakelt automatische verwijdering van oude gebruikersprofielen in |
| `DeletionPolicy` | `0` (Direct), `1` (Schijfruimte), `2` (Schijfruimte of inactiviteit) | Bepaalt wanneer profielen worden opgeruimd |
| `DiskLevelDeletion` | Bijv. `25` (procent vrije ruimte) | Start profielverwijdering zodra vrije schijfruimte onder deze drempel zakt |
| `DiskLevelCaching` | Bijv. `50` (procent vrije ruimte) | Stopt met verwijderen zodra dit percentage vrije ruimte weer is bereikt |
| `InactiveThreshold` | Aantal dagen (bijv. `14`) | Verwijdert profielen die langer dan X dagen niet zijn gebruikt (bij beleid `2`) |
| `SignInOnResume` | `1` (Aan) | Dwingt nieuw aanmeldscherm af na slaapstand (essentieel in de zorg) |

## Stappenplan en commando's

Controleer op een ingericht werkstation eerst of het Shared PC-beleid vanuit Intune of een Provisioning Package daadwerkelijk is geland in het register onder `PolicyManager`.

```powershell safe
# Actieve Shared PC CSP-instellingen op de client uitlezen
$sharedPcPad = "HKLM:\SOFTWARE\Microsoft\PolicyManager\current\device\SharedPC"
if (Test-Path $sharedPcPad) {
    Get-ItemProperty -Path $sharedPcPad |
        Select-Object EnableSharedPCMode, AccountModel, EnableAccountManager, DeletionPolicy, DiskLevelDeletion, DiskLevelCaching, InactiveThreshold, SignInOnResume
} else {
    Write-Output "Shared PC Mode is niet geconfigureerd via PolicyManager."
}
```

Inventariseer daarna hoeveel gebruikersprofielen er momenteel op de schijf staan en hoeveel vrije ruimte de C:-schijf nog heeft.

```powershell safe
# Aantal niet-systeemprofielen en vrije schijfruimte op C: controleren
$profielen = Get-CimInstance -ClassName Win32_UserProfile | Where-Object { -not $_.Special }
$schijf = Get-Volume -DriveLetter C

[PSCustomObject]@{
    AantalGebruikersprofielen = $profielen.Count
    VrijeRuimteGB             = [math]::Round($schijf.SizeRemaining / 1GB, 2)
    VrijeRuimtePercentage     = [math]::Round(($schijf.SizeRemaining / $schijf.Size) * 100, 1)
}
```

Wil je zien welke profielen het langst inactief zijn en dus als eerste in aanmerking komen voor automatische opschoning door Account Manager, sorteer dan op `LastUseTime`.

```powershell safe
# Oudste gebruikersprofielen op het gedeelde werkstation tonen
Get-CimInstance -ClassName Win32_UserProfile |
    Where-Object { -not $_.Special } |
    Select-Object LocalPath, Loaded, LastUseTime |
    Sort-Object LastUseTime |
    Select-Object -First 10
```

## Voorbeeld

Hieronder zie je de controle-uitvoer op een gedeelde zorgwerkplek waar Shared PC Mode actief is met automatische opruiming op basis van schijfruimte en inactiviteit.

```text output
EnableSharedPCMode   : 1
AccountModel         : 1
EnableAccountManager : 1
DeletionPolicy       : 2
DiskLevelDeletion    : 25
DiskLevelCaching     : 50
InactiveThreshold    : 14
SignInOnResume       : 1

AantalGebruikersprofielen : 18
VrijeRuimteGB             : 112.4
VrijeRuimtePercentage     : 47.2
```

Zodra de vrije schijfruimte onder 25% zakt, of een profiel langer dan 14 dagen niet is gebruikt, ruimt de ingebouwde Account Manager-service de oudste profielen automatisch op tijdens afmelden of in het onderhoudsvenster.

## Veelvoorkomende fouten

- **Verwachten dat profielen direct verdwijnen bij `DeletionPolicy = 1`**: Bij opruiming op schijfruimte worden profielen pas verwijderd wanneer de vrije schijfruimte onder `DiskLevelDeletion` zakt. Kies `DeletionPolicy = 0` als elk profiel direct na afmelden moet worden gewist (bijv. bij toetswerkplekken).
- **Lokaal opslaan door gebruikers niet uitschakelen**: Zonder duidelijke afspraken of `RestrictLocalStorage` bewaren leerlingen of medewerkers bestanden op het bureaublad, die bij profielverwijdering definitief verloren gaan.
- **Snel opstarten of slaapstand zonder `SignInOnResume`**: In de zorg of aan een balie mag een werkplek nooit hervatten in de sessie van de vorige medewerker. Zet `SignInOnResume` altijd op `1` en stel een korte schermvergrendelingstijd in.
- **Shared PC Mode achteraf uitschakelen zonder schone reset**: Het uitschakelen van het Intune-profiel draait niet alle eerder toegepaste lokale optimalisaties terug. Wil je een gedeelde pc omzetten naar een persoonlijke werkplek, voer dan een Autopilot Reset of schone herinstallatie uit.

## Controle achteraf

Verifieer dat de geplande onderhoudstaak van Shared PC Account Manager actief is en controleer of het lokale gastaccount (indien niet gewenst) uitgeschakeld blijft.

```powershell safe
# Controleren of Account Manager-taken aanwezig zijn en het beleid actief is
Get-ScheduledTask -TaskPath "\Microsoft\Windows\SharedPC\*" -ErrorAction SilentlyContinue |
    Select-Object TaskName, State
```

---
id: win-mdm-provisioning-packages-icd-ppkg
title: Windows Configuration Designer en Provisioning Packages (.ppkg) gebruiken
category: windows
subcategory: Apparaatbeheer en Intune
description: Pas snelle werkplekinrichting toe met Windows Configuration Designer en Provisioning Packages (.ppkg) en beheer pakketten via PowerShell op Windows 10/11.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, MDM, Intune]
tags: [provisioning-package, ppkg, wcd, icd, windows-configuration-designer, bulk-enrollment, oobe, deployment, mdm]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-mdm-shared-pc-mode-onderwijs-zorg, win-mdm-autopilot-hardware-hash-ophalen, sysprep-generaliseren-windows]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je een grote partij nieuwe Windows-werkstations snel wilt voorzien van wifi-profielen, een naamgevingsconventie, Shared PC-instellingen of een bulk-inschrijving in Entra ID en Intune zonder een volledig OS-image te bouwen, gebruik je Provisioning Packages (`.ppkg`). Met Windows Configuration Designer (WCD, voorheen ICD) bouw je zo'n pakket, waarna je het tijdens OOBE via een USB-stick of op een draaiende client via PowerShell kunt toepassen.

## Belangrijkste onderdelen en parameters

Windows 10 en 11 bevatten standaard de PowerShell-module `Provisioning`, waarmee je pakketten kunt installeren, inventariseren en verwijderen.

| Cmdlet / Onderdeel | Functie | Belangrijke parameters |
| --- | --- | --- |
| `Windows Configuration Designer` | Microsoft Store / ADK-tool om `.ppkg`-bestanden te maken | Wizards voor Desktop, Kiosk en Shared PC |
| `Install-ProvisioningPackage` | Past een `.ppkg`-pakket toe op een draaiende client | `-PackagePath`, `-QuietInstall`, `-ForceInstall` |
| `Get-ProvisioningPackage` | Toont welke Provisioning Packages actief zijn op de pc | `-AllInstalledPackages` |
| `Uninstall-ProvisioningPackage` | Verwijdert een eerder geïnstalleerd pakket | `-PackageId` |
| `Microsoft-Windows-Provisioning-Diagnostics-Provider/Admin` | Gebeurtenislogboek voor pakketverwerking | Foutanalyse bij mislukte CSP-instellingen |
| `C:\ProgramData\Microsoft\Provisioning` | Systeemmap voor verwerkte pakketten | Controle van lokaal opgeslagen `.ppkg`-data |

## Stappenplan en commando's

In OOBE steek je een USB-stick met het `.ppkg`-bestand in de hoofdmap in het apparaat (of druk vijf keer op de Windows-toets) om het pakket automatisch te laten inlezen. Op een reeds ingerichte Windows-client installeer je een pakket stil via een verhoogde PowerShell-sessie.

```powershell change admin
# Provisioning Package stil installeren op een bestaande Windows-client
Install-ProvisioningPackage -PackagePath "D:\WerkplekInrichting.ppkg" -QuietInstall -ForceInstall
```

Controleer daarna welke pakketten op het systeem zijn geïnstalleerd en wat hun pakket-ID en versie zijn.

```powershell safe
# Alle geïnstalleerde Provisioning Packages opvragen
Get-ProvisioningPackage -AllInstalledPackages |
    Select-Object PackageName, PackageId, Version, IsInstalled, LastResult
```

Moet een foutief pakket worden verwijderd, gebruik dan het `PackageId` uit de vorige stap.

```powershell change admin
# Een specifiek Provisioning Package verwijderen op basis van PackageId
Uninstall-ProvisioningPackage -PackageId "1a2b3c4d-5e6f-4789-abcd-ef0123456789"
```

## Voorbeeld

Hieronder zie je de uitvoer van `Get-ProvisioningPackage -AllInstalledPackages` nadat een pakket voor wifi en bulk-inschrijving succesvol is toegepast.

```text output
PackageName         : WerkplekInrichting
PackageId           : 1a2b3c4d-5e6f-4789-abcd-ef0123456789
Version             : 1.2
IsInstalled         : True
LastResult          : 0_Succeeded
```

De waarde `0_Succeeded` bevestigt dat alle onderdelen in het pakket foutloos zijn verwerkt. Bij fouten toont `LastResult` een foutcode die je verder uitzoekt in het Provisioning-gebeurtenislogboek.

## Veelvoorkomende fouten

- **Verlopen Bulk Enrollment Token (BPRT) in het `.ppkg`-pakket**: Een Entra ID bulk-token is standaard maximaal 180 dagen geldig. Als je een ouder pakket hergebruikt, mislukt de Entra ID-koppeling stilzwijgend; genereer in WCD een nieuw token.
- **Pakket plaatsen in een submap op de USB-stick voor OOBE**: Tijdens OOBE zoekt Windows alleen in de hoofdmap (`root`) van het verwisselbare station naar `.ppkg`-bestanden.
- **Verwachten dat `Uninstall-ProvisioningPackage` alle wijzigingen terugdraait**: Sommige acties in een pakket, zoals het wijzigen van de computernaam, Entra ID-join of geïnstalleerde applicaties, blijven bestaan nadat je het `.ppkg`-bestand verwijdert.
- **Pakket niet versleutelen of beveiligen**: Een `.ppkg` kan wifi-wachtwoorden of inschrijvingstokens bevatten. Stel in WCD altijd een wachtwoord of certificaatondertekening in en laat de USB-stick niet onbeheerd achter.

## Controle achteraf

Controleer het Provisioning-gebeurtenislogboek op fouten of waarschuwingen tijdens het toepassen van het pakket.

```powershell safe
# Laatste gebeurtenissen van de Provisioning-provider controleren
Get-WinEvent -LogName "Microsoft-Windows-Provisioning-Diagnostics-Provider/Admin" -MaxEvents 15 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

---
id: win-mdm-delivery-optimization-peering-lan
title: Delivery Optimization configureren voor LAN-peering op Windows-clients
category: windows
subcategory: Apparaatbeheer en Intune
description: Configureer en verifieer Delivery Optimization LAN-peering op Windows 10/11 zodat werkstations updates en Intune-apps onderling delen en internetbandbreedte besparen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Intune, Netwerk]
tags: [delivery-optimization, lan-peering, bandbreedte, windows-update, intune, poort-7680, do-config, optimalisatie]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-delivery-optimization-monitor, win-mdm-windows-update-for-business-rings, win-mdm-mdmdiagnostics-cab-rapport-genereren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer tientallen of honderden Windows-werkstations op dezelfde vestiging tegelijk maandelijkse cumulatieve updates, Microsoft 365-updates of grote Intune Win32-apps downloaden, raakt de internetlijn snel verzadigd. Met Delivery Optimization (DO) in LAN- of Group-modus delen clients gedownloade bestandsblokken rechtstreeks via het lokale netwerk, waardoor het externe dataverkeer vaak met 60% tot 85% afneemt.

## Belangrijkste onderdelen en parameters

Delivery Optimization wordt op beheerde werkstations meestal ingesteld via Microsoft Intune (**Settings Catalog > Delivery Optimization**) of Groepsbeleid. De belangrijkste instelling is `DODownloadMode`.

| Download Mode (`DODownloadMode`) | Naam | Gedrag van de Windows-client |
| --- | --- | --- |
| `0` | HTTP only | Geen peering; downloads komen uitsluitend van Microsoft-servers |
| `1` | LAN | Peering met andere clients achter hetzelfde publieke IP-adres (NAT) |
| `2` | Group | Peering binnen hetzelfde AD-site-, domein- of aangepaste Group ID (ideaal bij meerdere VLAN's) |
| `3` | Internet | Peering op LAN én met externe internet-peers (afgeraden op zakelijke netwerken) |
| `99` | Simple | Alleen HTTP zonder Delivery Optimization-cloudservice |
| `100` | Bypass | Schakelt DO uit en valt terug op BITS |

Voor onderlinge LAN-peering gebruiken clients standaard **TCP- en UDP-poort 7680**.

## Stappenplan en commando's

Controleer op de client eerst welke Delivery Optimization-configuratie momenteel actief is en via welke bron (Intune PolicyManager, GPO of standaard) deze is ingesteld.

```powershell safe
# Huidige Delivery Optimization-configuratie opvragen
Get-DOConfig
```

Bekijk vervolgens hoeveel data deze maand is binnengehaald via Microsoft-servers versus lokale LAN-peers, en controleer de status van actieve of recente downloads.

```powershell safe
# Maandelijkse besparing door LAN-peering bekijken
Get-DeliveryOptimizationPerfSnapThisMonth |
    Select-Object TotalBytesDownloaded, DownloadHttpBytes, DownloadLanBytes, DownloadGroupBytes, NumberOfPeers

# Actieve en recente DO-downloads tonen
Get-DeliveryOptimizationStatus |
    Select-Object FileId, Status, FileSize, BytesFromPeers, BytesFromHttp, PercentPeerCaching
```

Wil je controleren of de Windows Firewall-regels voor poort 7680 actief zijn en of er bereikbaarheid is naar een andere client op het subnet, test dan direct met PowerShell.

```powershell safe
# Firewallregels voor Delivery Optimization controleren
Get-NetFirewallRule -DisplayName "*Delivery Optimization*" |
    Select-Object DisplayName, Direction, Action, Enabled

# Peering-poort 7680 testen richting een buur-werkstation in hetzelfde subnet
Test-NetConnection -ComputerName "10.20.10.45" -Port 7680
```

## Voorbeeld

Hieronder zie je een realistische uitvoer van `Get-DOConfig` en `Get-DeliveryOptimizationPerfSnapThisMonth` op een kantoorwerkplek met actieve LAN-peering.

```text output
DownloadMode         : LAN (1)
DownloadModeProvider : MDM
GroupId              :
MinFileSizeToCache   : 100 MB
MaxCacheSize         : 20 %

TotalBytesDownloaded : 6442450944
DownloadHttpBytes    : 1932735283
DownloadLanBytes     : 4509715661
DownloadGroupBytes   : 0
NumberOfPeers        : 12
```

In dit voorbeeld kwam ruim 4,5 GB van de 6,4 GB (ongeveer 70%) van 12 lokale peers in het netwerk in plaats van over de internetverbinding.

## Veelvoorkomende fouten

- **Geen peering tussen verschillende VLAN's bij modus `1` (LAN)**: Als kantoor-VLAN's achter verschillende publieke IP-adressen zitten of broadcast/peering niet is gegroepeerd, vinden clients elkaar niet. Gebruik bij meerdere subnetten op één locatie modus `2` (Group) met een gedeelde `DOGroupId` (GUID) via Intune.
- **Interne firewall of client-isolatie op wifi blokkeert poort 7680**: Op zakelijke wifi-netwerken staat soms *Client Isolation* aan, of blokkeert een firewall verkeer op TCP/UDP 7680 tussen clients. Dan blijft `DownloadLanBytes` op `0`.
- **Minimale bestandsgrootte (`MinFileSizeToCache`) te hoog ingesteld**: Kleine updates en Intune-apps worden niet gedeeld als de drempelwaarde te hoog staat. Voor kleine kantoren is `10 MB` tot `50 MB` praktischer dan `100 MB`.
- **Accu-limieten op laptops over het hoofd zien**: Standaard uploadt Delivery Optimization niet naar peers wanneer een laptop op de accu draait (`DOMinBatteryPercentageAllowedToUpload`). Dat is gewenst voor accuduur, maar verklaart waarom losgekoppelde laptops minder delen.

## Controle achteraf

Verifieer na een beleidsupdate en de eerstvolgende Windows Update-ronde of `DownloadModeProvider` op `MDM` of `GP` staat en of `DownloadLanBytes` (of `DownloadGroupBytes`) oploopt.

```powershell safe
# Controleren of het DO-beleid via MDM/PolicyManager is doorgekomen
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\PolicyManager\current\device\DeliveryOptimization" -ErrorAction SilentlyContinue |
    Select-Object DODownloadMode, DOGroupId, DOMinFileSizeToCache, DOMaxCacheAge
```

---
id: win-mdm-windows-update-for-business-rings
title: Windows Update for Business (WUfB) uitsteltermijnen en doelversie controleren
category: windows
subcategory: Apparaatbeheer en Intune
description: Controleer op een Windows 10/11-client of Windows Update for Business-uitsteltermijnen, deadlines en TargetReleaseVersion correct vanuit Intune zijn toegepast.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Intune, Windows Update]
tags: [wufb, windows-update-for-business, update-rings, deferral, deadline, targetreleaseversion, feature-update, intune, patchbeheer]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-update-actieve-uren-client, win-mdm-delivery-optimization-peering-lan, win-mdm-mdmdiagnostics-cab-rapport-genereren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Windows Update for Business (WUfB) verdeel je werkstations in updateringen (zoals Pilot, Breed en Kritiek) met vaste uitsteltermijnen, installatiedeadlines en een maximale Windows-versie (`TargetReleaseVersion`). Wanneer een werkstation onverwacht een upgrade naar een nieuwere Windows-versie aanbiedt of juist achterblijft met maandelijkse beveiligingsupdates, controleer je op de client zelf welke WUfB-instellingen daadwerkelijk actief zijn.

## Belangrijkste onderdelen en parameters

WUfB-beleid vanuit Microsoft Intune wordt weggeschreven onder `HKLM:\SOFTWARE\Microsoft\PolicyManager\current\device\Update`. Bij Groepsbeleid staan de waarden onder `HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate`.

| Registerwaarde | Functie | Voorbeeldwaarde |
| --- | --- | --- |
| `DeferQualityUpdatesPeriodInDays` | Aantal dagen uitstel voor maandelijkse beveiligingsupdates | `7` (7 dagen na Patch Tuesday) |
| `DeferFeatureUpdatesPeriodInDays` | Aantal dagen uitstel voor jaarlijkse onderdelenupdates | `0` (bij gebruik van Feature Update-beleid) |
| `TargetReleaseVersion` | Zet de doelversie-vergrendeling aan (`1`) | `1` |
| `TargetReleaseVersionInfo` | Exacte Windows-versie waarop het apparaat blijft of naartoe gaat | `24H2` |
| `ProductVersion` | Doelproduct (voorkomt ongewenste overstap van Win10 naar Win11) | `Windows 11` |
| `ConfigureDeadlineForQualityUpdates` | Aantal dagen voordat herstart verplicht wordt | `5` |
| `ConfigureDeadlineGracePeriod` | Extra respijtperiode na deadline bij uitgeschakelde pc | `2` |
| `PauseQualityUpdatesStartTime` | Datum waarop kwaliteitsupdates gepauzeerd zijn | ISO-datumstring of leeg |

## Stappenplan en commando's

Controleer eerst de huidige Windows-versie en build van de client en vergelijk deze met het actieve WUfB-beleid uit `PolicyManager`.

```powershell safe
# Huidige Windows-versie en build opvragen
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion" |
    Select-Object ProductName, DisplayVersion, CurrentBuild, UBR

# Actieve WUfB-instellingen vanuit Intune (PolicyManager) uitlezen
$wufbPad = "HKLM:\SOFTWARE\Microsoft\PolicyManager\current\device\Update"
if (Test-Path $wufbPad) {
    Get-ItemProperty -Path $wufbPad |
        Select-Object DeferQualityUpdatesPeriodInDays, DeferFeatureUpdatesPeriodInDays,
                      TargetReleaseVersion, ProductVersion, TargetReleaseVersionInfo,
                      ConfigureDeadlineForQualityUpdates, ConfigureDeadlineGracePeriod,
                      PauseQualityUpdatesStartTime, PauseFeatureUpdatesStartTime
}
```

Controleer ook of er conflicterend Groepsbeleid (GPO) aanwezig is, zoals een oude WSUS-verwijzing (`UseWUServer`), waardoor WUfB-instellingen genegeerd worden.

```powershell safe
# Controleren op conflicterende GPO- of WSUS-instellingen
$gpoUpdate = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate"
$gpoAU = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate\AU"

if (Test-Path $gpoUpdate) {
    Get-ItemProperty -Path $gpoUpdate | Select-Object WUServer, TargetReleaseVersion, TargetReleaseVersionInfo, DoNotConnectToWindowsUpdateInternetLocations
}
if (Test-Path $gpoAU) {
    Get-ItemProperty -Path $gpoAU | Select-Object UseWUServer, NoAutoUpdate
}
```

## Voorbeeld

Hieronder zie je de uitvoer op een Windows 11-client in de updatestatusring *Breed* met 7 dagen uitstel, een deadline van 5 dagen en een vergrendeling op Windows 11 24H2.

```text output
ProductName    : Windows 10 Enterprise
DisplayVersion : 24H2
CurrentBuild   : 26100
UBR            : 2605

DeferQualityUpdatesPeriodInDays    : 7
DeferFeatureUpdatesPeriodInDays    : 0
TargetReleaseVersion               : 1
ProductVersion                     : Windows 11
TargetReleaseVersionInfo           : 24H2
ConfigureDeadlineForQualityUpdates : 5
ConfigureDeadlineGracePeriod       : 2
PauseQualityUpdatesStartTime       :
PauseFeatureUpdatesStartTime       :
```

Let op dat `ProductName` in het register op Windows 11 om compatibiliteitsredenen nog `Windows 10` kan tonen; de echte Windows 11-versie herken je aan `CurrentBuild` (`22000` of hoger) en `DisplayVersion` (`24H2`).

## Veelvoorkomende fouten

- **Feature Update-beleid combineren met `DeferFeatureUpdatesPeriodInDays > 0`**: Wanneer je in Intune een Feature Update-beleid gebruikt om naar een specifieke versie te sturen, moet de feature-update-uitsteltermijn in de Update Ring op `0` staan. Anders vertraagt de uitsteltermijn de geplande uitrol onnodig.
- **Oude WSUS-GPO blokkeert WUfB**: Als `UseWUServer = 1` of `DoNotConnectToWindowsUpdateInternetLocations = 1` nog via Active Directory wordt uitgerold, negeert de client het Intune WUfB-beleid (Dual Scan-probleem).
- **Vergeten dat updates gepauzeerd staan**: Een beheerder heeft eerder op *Pauzeren* geklikt in Intune. Zolang `PauseQualityUpdatesStartTime` gevuld is, ontvangt de client tot 35 dagen geen kwaliteitsupdates.
- **Diagnostische gegevens staan uit**: Voor WUfB-rapportage en Feature Update-beheer via de cloud moeten Windows Diagnostic Data op minimaal *Vereist* (Required) staan en moet de `DiagTrack`-service draaien.

## Controle achteraf

Controleer wanneer de laatste beveiligingsupdates zijn geïnstalleerd om te verifiëren dat het apparaat binnen de ingestelde uitsteltermijn en deadline blijft.

```powershell safe
# Laatst geïnstalleerde updates (HotFixes) controleren
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5 HotFixID, Description, InstalledOn
```

---
id: win-mdm-entraid-join-vs-hybrid-join-client
title: Entra ID Joined versus Hybrid Entra ID Joined op een Windows 11-client vergelijken
category: windows
subcategory: Apparaatbeheer en Intune
description: Herken het verschil tussen Entra ID Joined en Hybrid Entra ID Joined op een Windows 11-client met dsregcmd en PowerShell en begrijp de gevolgen voor beheer en aanmelding.
kind: concept
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Entra ID, Active Directory, Intune]
tags: [entra-id-join, hybrid-entra-id-join, dsregcmd, active-directory, cloud-native, werkplekbeheer, sso, prt, intune]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-dsregcmd-apparaatstatus, windows-prt-problemen-diagnose, windows-mdm-inschrijving-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne Windows-omgevingen kom je twee zakelijke koppelingsmodellen tegen: **Entra ID Joined** (volledig cloud-native) en **Hybrid Entra ID Joined** (zowel lid van on-premises Active Directory als geregistreerd in Microsoft Entra ID). Bij storingen met aanmelden, toegang tot netwerkschijven, Groepsbeleid of Intune moet je op de client direct kunnen herkennen welk model actief is en wat de technische gevolgen daarvan zijn.

## Belangrijkste onderdelen en parameters

Het verschil tussen beide modellen zit in de identiteitsbron, de manier van beleid toepassen en de afhankelijkheid van een on-premises domeincontroller (lijnzicht / VPN).

| Kenmerk | Entra ID Joined (Cloud-native) | Hybrid Entra ID Joined |
| --- | --- | --- |
| `AzureAdJoined` in `dsregcmd` | `YES` | `YES` |
| `DomainJoined` in `dsregcmd` | `NO` | `YES` |
| Primair beheer | Microsoft Intune (MDM / CSP) | Groepsbeleid (GPO) + vaak Co-management / Intune |
| Lijnzicht naar Domeincontroller | Niet nodig bij inrichting of aanmelden | Wel nodig bij domeinjoin en voor GPO/wachtwoordwijziging |
| Toegang tot on-premises shares | Mogelijk via Cloud Kerberos Trust / SSO | Direct via Active Directory Kerberos |
| Aanbevolen voor | Nieuwe werkplekken, thuiswerkers, Autopilot | Bestaande AD-werkplekken tijdens migratie naar cloud |

## Stappenplan en commando's

Controleer de koppelingsstatus direct vanuit PowerShell of de opdrachtprompt met `dsregcmd /status`.

```cmd safe
dsregcmd /status
```

Met PowerShell filter je de belangrijkste regels van `dsregcmd /status` en combineer je ze met de lokale domeinstatus uit `Win32_ComputerSystem` voor een snel overzicht.

```powershell safe
# Compact overzicht van Entra ID- en AD-koppelingsstatus op de client
$cs = Get-CimInstance -ClassName Win32_ComputerSystem
$dsreg = dsregcmd /status

$status = [PSCustomObject]@{
    ComputerName  = $cs.Name
    PartOfDomain  = $cs.PartOfDomain
    Domain        = $cs.Domain
    AzureAdJoined = ($dsreg | Select-String "AzureAdJoined\s*:").ToString().Split(":")[1].Trim()
    DomainJoined  = ($dsreg | Select-String "DomainJoined\s*:").ToString().Split(":")[1].Trim()
    TenantName    = ($dsreg | Select-String "TenantName\s*:").ToString().Split(":")[1].Trim()
    AzureAdPrt    = ($dsreg | Select-String "AzureAdPrt\s*:").ToString().Split(":")[1].Trim()
}

$status | Format-List
```

Wil je vaststellen waarom een Hybrid-koppeling vastzit in *Pending* (wel `DomainJoined : YES`, maar `AzureAdJoined : NO`), bekijk dan het registratielogboek.

```powershell safe
# Registratiegebeurtenissen voor Entra ID / Hybrid Join controleren
Get-WinEvent -LogName "Microsoft-Windows-User Device Registration/Admin" -MaxEvents 15 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

## Voorbeeld

Hieronder zie je het verschil in uitvoer tussen een volledig cloud-native werkstation en een Hybrid Entra ID Joined-werkstation.

```text output
# Voorbeeld 1: Entra ID Joined (Cloud-native)
ComputerName  : LPT-NL-042
PartOfDomain  : False
Domain        : WORKGROUP
AzureAdJoined : YES
DomainJoined  : NO
TenantName    : Contoso B.V.
AzureAdPrt    : YES

# Voorbeeld 2: Hybrid Entra ID Joined
ComputerName  : PC-KANT-118
PartOfDomain  : True
Domain        : corp.contoso.local
AzureAdJoined : YES
DomainJoined  : YES
TenantName    : Contoso B.V.
AzureAdPrt    : YES
```

Bij een Entra ID Joined-werkstation toont `Win32_ComputerSystem` altijd `PartOfDomain : False` en `Domain : WORKGROUP`. Dat is normaal en betekent niet dat het apparaat onbeheerd is: de koppeling zit in `AzureAdJoined : YES` en het Intune-beheer.

## Veelvoorkomende fouten

- **Denken dat `WORKGROUP` betekent dat de laptop niet zakelijk gekoppeld is**: Op Entra ID Joined-apparaten staat bij systeemeigenschappen geen klassiek AD-domein. Controleer altijd `dsregcmd /status` in plaats van alleen `sysdm.cpl`.
- **Groepsbeleid (`gpupdate /force`) proberen uit te voeren op een Entra ID Joined-client**: Cloud-native apparaten verwerken geen Active Directory-GPO's. Beleidsaanpassingen verlopen via Intune-synchronisatie.
- **Hybrid Join mislukt buiten kantoor**: Een Hybrid Entra ID Joined-apparaat heeft tijdens de initiële domeinjoin en het bijwerken van het computerobject verbinding met een on-premises domeincontroller nodig. Zonder VPN of kantoornetwerk blijft `AzureAdJoined` op `NO` hangen.
- **Conflicterend beleid bij Hybrid Join met Intune**: Wanneer zowel GPO als Intune dezelfde instelling beheren (bijv. Windows Update of BitLocker), wint standaard GPO tenzij het MDMWinsOverGP-beleid expliciet is ingeschakeld.

## Controle achteraf

Controleer na het vaststellen van het koppelingsmodel of Single Sign-On (`AzureAdPrt : YES`) actief is en of het apparaat de juiste MDM-URL van Intune toont in `dsregcmd /status`.

```powershell safe
# Controleren op actieve MDM-koppeling en PRT-status in dsregcmd
dsregcmd /status | Select-String -Pattern "AzureAdJoined|DomainJoined|AzureAdPrt|MdmUrl|TenantName"
```
