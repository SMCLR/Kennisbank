---
id: win-sec-asr-regels-client-powershell
title: Microsoft Defender Attack Surface Reduction (ASR)-regels op Windows 11 testen en controleren
category: windows
subcategory: Beveiliging en Endpoint
description: Controleer, test in auditmodus en verifieer Microsoft Defender Attack Surface Reduction (ASR)-regels op een Windows 11-werkstation met PowerShell en Event Viewer.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Microsoft Defender, PowerShell]
tags: [asr, attack surface reduction, defender, powershell, get-mppreference, auditmodus, endpoint security, event viewer, hardening, windows 11]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-defender-mpcomputerstatus, win-sec-smart-app-control-status-gedrag, win-sec-powershell-executionpolicy-amsi-logging]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Attack Surface Reduction (ASR)-regels in Microsoft Defender Antivirus blokkeren risicovol gedrag zoals Office-macro's die kindprocessen starten, verdachte scripts of pogingen om inloggegevens uit `lsass.exe` te lezen. Voordat je ASR-regels via Intune of groepsbeleid in blokkeermodus uitrolt, moet je op een testclient kunnen controleren welke regels actief zijn, welke modus geldt en of legitieme bedrijfsapplicaties worden geraakt.

## Belangrijkste onderdelen en parameters

Elke ASR-regel heeft een vaste GUID en een numerieke actiewaarde in `Get-MpPreference`. Voor ASR zijn real-time bescherming en cloudbeveiliging (MAPS) vereist.

| Actiewaarde | Modus | Effect op het werkstation |
| --- | --- | --- |
| `0` | Disabled | Regel is volledig uitgeschakeld |
| `1` | Block | Verdacht gedrag wordt direct geblokkeerd en gelogd (Event ID `1121`) |
| `2` | Audit | Gedrag wordt toegestaan maar wel gelogd voor impactanalyse (Event ID `1122`) |
| `6` | Warn | Gebruiker krijgt een waarschuwing en kan tijdelijk doorgaan (Event ID `1125` / `1126`) |

Veelgebruikte ASR-regel-GUID's op werkstations zijn:

| ASR-regel-GUID | Beschrijving |
| --- | --- |
| `D4F940AB-401B-4EFC-AADC-AD5F3C50688A` | Blokkeer alle Office-toepassingen bij het maken van kindprocessen |
| `9E6C4E1F-7D60-472F-BA1A-A39EF669E4B2` | Blokkeer het stelen van referenties uit `lsass.exe` |
| `5BEB7EFE-FD9A-4556-801D-275E5FFC04CC` | Blokkeer de uitvoering van mogelijk versluierde scripts |
| `BE9BA2D9-53EA-4CDC-84E5-9B1EEEE46550` | Blokkeer uitvoerbare inhoud vanuit e-mailclients en webmail |

## Stappenplan en commando's

Controleer eerst welke ASR-regels en uitsluitingen momenteel op de client zijn geconfigureerd.

```powershell safe
# Huidige ASR-regels en bijbehorende acties overzichtelijk tonen
$pref = Get-MpPreference
$actieMap = @{ 0 = 'Disabled'; 1 = 'Block'; 2 = 'Audit'; 6 = 'Warn' }

for ($i = 0; $i -lt $pref.AttackSurfaceReductionRules_Ids.Count; $i++) {
    [PSCustomObject]@{
        RuleId = $pref.AttackSurfaceReductionRules_Ids[$i]
        Action = $actieMap[[int]$pref.AttackSurfaceReductionRules_Actions[$i]]
    }
}
```

Op een losse testmachine zonder centraal beleid kun je een regel in auditmodus (`AuditMode`) inschakelen om het effect veilig te meten.

```powershell change admin
# ASR-regel voor Office-kindprocessen op een testclient in auditmodus zetten
Add-MpPreference -AttackSurfaceReductionRules_Ids D4F940AB-401B-4EFC-AADC-AD5F3C50688A -AttackSurfaceReductionRules_Actions AuditMode
```

Lees vervolgens de Defender-logboeken uit om ASR-treffers (`1121` voor geblokkeerd, `1122` voor audit) direct op het werkstation te bekijken.

```powershell safe
# Recente ASR-gebeurtenissen ophalen uit het Defender-logboek
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-Windows Defender/Operational'
    Id      = 1121, 1122, 1125, 1126
} -MaxEvents 15 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message | Format-List
```

## Voorbeeld

Onderstaande uitvoer toont drie actieve ASR-regels op een beheerd Windows 11-werkstation.

```text output
RuleId                               Action
------                               ------
D4F940AB-401B-4EFC-AADC-AD5F3C50688A Audit
9E6C4E1F-7D60-472F-BA1A-A39EF669E4B2 Block
5BEB7EFE-FD9A-4556-801D-275E5FFC04CC Block
```

Hier draait de Office-regel nog in `Audit` om eerst macro's en invoegtoepassingen te inventariseren, terwijl LSASS-bescherming en versluierde scripts al in `Block` staan.

## Veelvoorkomende fouten

- **`Set-MpPreference` gebruiken in plaats van `Add-MpPreference`**: `Set-MpPreference` overschrijft de volledige lijst met ASR-regels en verwijdert bestaande regels. Gebruik `Add-MpPreference` om een regel toe te voegen.
- **ASR werkt niet terwijl regels wel zichtbaar zijn**: controleer met `Get-MpComputerStatus` of `RealTimeProtectionEnabled` en `AMRunningMode` op `Normal` staan; bij een derde antivirus in actieve modus zijn ASR-regels niet actief.
- **Lokaal beleid wordt teruggedraaid door Intune of GPO**: centraal beheerde ASR-instellingen overschrijven lokale PowerShell-wijzigingen bij de volgende beleidssynchronisatie.
- **Te ruime uitsluitingen toevoegen**: gebruik `AttackSurfaceReductionOnlyExclusions` alleen voor specifieke, geverifieerde paden en nooit voor hele schijven of `C:\Users`.

## Controle achteraf

Verifieer dat cloudbeveiliging actief is en dat de gewenste ASR-regels en eventuele uitsluitingen correct geregistreerd staan.

```powershell safe
Get-MpComputerStatus | Select-Object AMRunningMode, RealTimeProtectionEnabled, AntivirusEnabled
(Get-MpPreference).AttackSurfaceReductionOnlyExclusions
```
---
id: win-sec-smart-app-control-status-gedrag
title: Windows 11 Smart App Control (Evaluatie, Aan, Uit) begrijpen en beoordelen
category: windows
subcategory: Beveiliging en Endpoint
description: Controleer de huidige status van Smart App Control op Windows 11 via het register en Code Integrity-logboeken en beoordeel de gevolgen van elke modus.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows 11, Code Integrity, PowerShell]
tags: [smart app control, sac, windows 11, code integrity, applicatiebeveiliging, register, evaluatiemodus, endpoint security, event viewer, hardening]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-smartscreen-blokkade-onderzoeken, windows-applocker-beleid-lokaal-testen, win-sec-asr-regels-client-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Smart App Control (SAC) is een applicatiebeveiligingsfunctie in Windows 11 (22H2 en nieuwer) die niet-vertrouwde of ongesigneerde uitvoerbare bestanden blokkeert op basis van cloudreputatie en digitale handtekeningen. Voor werkplekbeheerders is het belangrijk om te weten in welke status SAC staat, waarom het in zakelijke omgevingen vaak botst met ongesigneerde interne tools en waarom uitschakelen meestal onomkeerbaar is zonder herinstallatie.

## Belangrijkste onderdelen en parameters

Windows 11 slaat de actuele status van Smart App Control op in de registerwaarde `VerifiedAndReputablePolicyState` onder `HKLM:\SYSTEM\CurrentControlSet\Control\CI\Policy`.

| Registerwaarde | Modus | Gedrag op Windows 11 |
| --- | --- | --- |
| `0` | Uit (Off) | Smart App Control is uitgeschakeld en controleert geen apps |
| `1` | Aan (Enforcement) | Niet-vertrouwde en ongesigneerde apps worden actief geblokkeerd |
| `2` | Evaluatie (Evaluation) | Windows bepaalt op basis van gebruiksgedrag of SAC geschikt is voor dit apparaat |

Belangrijke randvoorwaarden voor Smart App Control:
- Evaluatiemodus wordt alleen geactiveerd na een schone installatie van Windows 11 (22H2+), niet na een in-place upgrade vanaf Windows 10.
- Voor automatische evaluatie zijn optionele diagnostische gegevens vereist.
- Op standaard Windows 11-installaties kan SAC na uitschakelen (`0`) niet meer op `Aan` worden gezet zonder een Windows Reset of schone herinstallatie. In beheerde enterprise-omgevingen wordt daarom vaak gekozen voor App Control for Business (WDAC) of AppLocker.

## Stappenplan en commando's

Controleer via PowerShell de exacte status van Smart App Control in het register.

```powershell safe
# Huidige Smart App Control-status uitlezen uit het register
$pad = 'HKLM:\SYSTEM\CurrentControlSet\Control\CI\Policy'
$waarde = (Get-ItemProperty -Path $pad -Name VerifiedAndReputablePolicyState -ErrorAction SilentlyContinue).VerifiedAndReputablePolicyState

$statusMap = @{ 0 = 'Uit (Off)'; 1 = 'Aan (Enforcement)'; 2 = 'Evaluatie (Evaluation)' }
[PSCustomObject]@{
    RegisterWaarde = $waarde
    Status         = if ($null -ne $waarde) { $statusMap[[int]$waarde] } else { 'Niet aanwezig (geen ondersteunde Windows 11-installatie)' }
}
```

Wanneer een gebruiker meldt dat een applicatie of script wordt tegengehouden, inspecteer je het `CodeIntegrity/Operational`-logboek op recente audit- of blokkeerregels (`3076` en `3077`).

```powershell safe
# Code Integrity-gebeurtenissen (audit en blokkade) ophalen
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-CodeIntegrity/Operational'
    Id      = 3076, 3077
} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message | Format-List
```

## Voorbeeld

De onderstaande uitvoer toont een nieuw geïnstalleerde Windows 11-laptop waarbij Smart App Control nog in de evaluatiefase staat.

```text output
RegisterWaarde Status
-------------- ------
             2 Evaluatie (Evaluation)
```

Zolang de waarde `2` is, blokkeert SAC nog geen applicaties, maar kan Windows zelf besluiten om SAC naar `1` (Aan) of `0` (Uit) om te zetten.

## Veelvoorkomende fouten

- **SAC handmatig uitzetten tijdens het testen**: zodra een beheerder of gebruiker SAC op `Uit` zet, kan de functie niet meer worden hersteld zonder herinstallatie van Windows 11.
- **Verwarring tussen SmartScreen en Smart App Control**: SmartScreen laat een gebruiker meestal via *Meer informatie > Toch uitvoeren* doorgaan; Smart App Control in modus `Aan` biedt geen uitzondering of bypass-knop per app.
- **Ongesigneerde interne tools of ontwikkelaarscripts**: op ontwikkelwerkstations blokkeert SAC eigen builds en ongesigneerde scripts. Gebruik daar een beheerd WDAC- of AppLocker-beleid met expliciete uitzonderingen.
- **Verwachten dat SAC via Intune fijngmazig te beheren is**: voor zakelijke uitzonderingen per certificaat of pad is App Control for Business (WDAC) het aangewezen mechanisme, niet Smart App Control.

## Controle achteraf

Controleer na een inventarisatie of het systeem niet per ongeluk door een lokaal beleid of gebruiker is omgeschakeld en of er geen onverwachte blokkades in het logboek staan.

```powershell safe
Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\CI\Policy' -Name VerifiedAndReputablePolicyState
Get-WinEvent -LogName 'Microsoft-Windows-CodeIntegrity/Operational' -MaxEvents 5 | Select-Object TimeCreated, Id, LevelDisplayName
```
---
id: win-sec-kernel-dma-protection-thunderbolt
title: Kernel DMA Protection en BitLocker tegen fysieke Thunderbolt/USB4-aanvallen controleren
category: windows
subcategory: Beveiliging en Endpoint
description: Controleer of Kernel DMA Protection, IOMMU en BitLocker-DMA-beleid actief zijn op Windows 11-laptops om fysieke geheugenaanvallen via Thunderbolt en USB4 te voorkomen.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, BitLocker, UEFI, PowerShell]
tags: [kernel dma protection, thunderbolt, usb4, bitlocker, iommu, dma, fysieke beveiliging, device guard, laptops, hardening]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-bitlocker-schijfversleuteling, windows-secure-boot-controleren, win-sec-bitlocker-xts-aes-256-algoritme, win-sec-hvci-core-isolation-driver-blocklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Externe PCIe-poorten zoals Thunderbolt 3/4 en USB4 kunnen via Direct Memory Access (DMA) rechtstreeks het werkgeheugen van een laptop benaderen. Zonder bescherming kan een aanvaller met fysieke toegang het vergrendelde systeem uitlezen en zelfs BitLocker-sleutels uit het RAM halen. Met Kernel DMA Protection, hardware-IOMMU (Intel VT-d / AMD-Vi) en het juiste DMA-beleid blokkeer je deze aanvalsvector.

## Belangrijkste onderdelen en parameters

Kernel DMA Protection werkt samen met het beleid voor externe apparaten (`DeviceEnumerationPolicy`) en het BitLocker-beleid voor vergrendelde schermen.

| Onderdeel | Locatie / Waarde | Betekenis |
| --- | --- | --- |
| `DeviceEnumerationPolicy = 0` | `HKLM:\SOFTWARE\Policies\Microsoft\Windows\Kernel DMA Protection` | Blokkeert alle externe DMA-apparaten die niet compatibel zijn met DMA-remapping |
| `DeviceEnumerationPolicy = 1` | Zelfde sleutel (standaard) | Staat externe niet-compatibele DMA-apparaten alleen toe na aanmelding |
| `DeviceEnumerationPolicy = 2` | Zelfde sleutel | Staat alle externe DMA-apparaten altijd toe (afgeraden) |
| `DisableExternalDMAUnderLock = 1` | `HKLM:\SOFTWARE\Policies\Microsoft\FVE` | Schakelt externe DMA-poorten uit wanneer Windows vergrendeld is |

## Stappenplan en commando's

Controleer eerst via PowerShell de beschikbare beveiligingseigenschappen van Device Guard, aanwezige Thunderbolt/USB4-controllers en de geconfigureerde DMA-beleidsregels.

```powershell safe
# Hardware-beveiligingsfuncties en DMA-beleid op het werkstation controleren
Get-CimInstance -Namespace root\Microsoft\Windows\DeviceGuard -ClassName Win32_DeviceGuard |
    Select-Object VirtualizationBasedSecurityStatus, AvailableSecurityProperties, SecurityServicesRunning

Get-PnpDevice | Where-Object { $_.FriendlyName -match 'Thunderbolt|USB4' } |
    Select-Object Status, Class, FriendlyName
```

Controleer daarna of het groepsbeleid of Intune-beleid voor Kernel DMA Protection en BitLocker-vergrendeling in het register staat.

```powershell safe
# Registerwaarden voor Kernel DMA Protection en BitLocker DMA-blokkade uitlezen
Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\Kernel DMA Protection' -ErrorAction SilentlyContinue |
    Select-Object DeviceEnumerationPolicy

Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\FVE' -ErrorAction SilentlyContinue |
    Select-Object DisableExternalDMAUnderLock
```

Voor een snelle visuele bevestiging kun je `msinfo32` openen en direct het veld **Kernel DMA Protection** (`Aan` / `Uit`) nakijken, of de samenvatting exporteren via de opdrachtprompt.

```cmd safe
msinfo32 /report "%TEMP%\dma-check.txt"
findstr /I "DMA Virtualization" "%TEMP%\dma-check.txt"
```

## Voorbeeld

Hieronder zie je een voorbeeld van de gecontroleerde uitvoer op een zakelijke Windows 11-laptop met actieve USB4-ondersteuning en DMA-bescherming.

```text output
Status Class      FriendlyName
------ -----      ------------
OK     USB        USB4(TM) Host Router (Microsoft)
OK     USB        USB4(TM) Root Device Router (Microsoft)

DeviceEnumerationPolicy : 0
DisableExternalDMAUnderLock : 1
```

In dit voorbeeld zijn zowel het strikte enumeratiebeleid (`0`) als de DMA-blokkade op het vergrendelscherm (`1`) actief.

## Veelvoorkomende fouten

- **Kernel DMA Protection staat op Uit in `msinfo32`**: controleer in het UEFI/BIOS of Intel VT-d (of AMD-Vi) en *Kernel DMA Protection* / *Thunderbolt Security* zijn ingeschakeld en installeer de nieuwste BIOS-update.
- **Verouderde dockingstations werken niet op het vergrendelscherm**: docks zonder DMA-remapping worden bij `DeviceEnumerationPolicy = 1` pas na aanmelding geactiveerd; dit is gewenst beveiligingsgedrag en geen defect.
- **Alleen BitLocker aanzetten zonder DMA-bescherming**: als een laptop vergrendeld maar ingeschakeld is (of in Modern Standby staat), blijven sleutels in het geheugen aanwezig. Combineer BitLocker altijd met Kernel DMA Protection of `DisableExternalDMAUnderLock`.
- **Verkeerde waarde bij `DeviceEnumerationPolicy`**: waarde `2` schakelt de bescherming juist uit. Gebruik `0` (hoogste beveiliging) of `1` (standaard balans tussen veiligheid en gebruiksgemak).

## Controle achteraf

Bevestig dat zowel BitLocker op het systeemstation als de DMA-bescherming actief zijn.

```powershell safe
Get-BitLockerVolume -MountPoint C: | Select-Object MountPoint, ProtectionStatus, EncryptionMethod
```
---
id: win-sec-hvci-core-isolation-driver-blocklist
title: Core Isolation, HVCI (Memory Integrity) en Microsoft Vulnerable Driver Blocklist controleren
category: windows
subcategory: Beveiliging en Endpoint
description: Verifieer met PowerShell en WMI of Virtualization-based Security (VBS), Memory Integrity (HVCI) en de Microsoft Vulnerable Driver Blocklist actief zijn op Windows 11.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows 11, VBS, PowerShell]
tags: [hvci, core isolation, memory integrity, vbs, vulnerable driver blocklist, device guard, drivers, endpoint security, powershell, hardening]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-memory-integrity-drivercompatibiliteit, windows-credential-guard-status, windows-secure-boot-controleren, win-sec-kernel-dma-protection-thunderbolt]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Core Isolation met Memory Integrity (HVCI — Hypervisor-Protected Code Integrity) voorkomt dat kwaadaardige of ongesigneerde code in de Windows-kernel wordt geïnjecteerd. De Microsoft Vulnerable Driver Blocklist vult dit aan door bekende kwetsbare maar wel legitiem ondertekende drivers (BYOVD-aanvallen) te blokkeren. Als beheerder wil je snel kunnen controleren of beide lagen daadwerkelijk draaien op werkstations.

## Belangrijkste onderdelen en parameters

De status van VBS en HVCI vraag je op via `Win32_DeviceGuard` in de WMI/CIM-namespace `root\Microsoft\Windows\DeviceGuard`.

| Eigenschap / Waarde | Betekenis |
| --- | --- |
| `VirtualizationBasedSecurityStatus = 0` | VBS is niet ingeschakeld |
| `VirtualizationBasedSecurityStatus = 1` | VBS is geconfigureerd maar draait niet |
| `VirtualizationBasedSecurityStatus = 2` | VBS is actief en draait |
| `SecurityServicesRunning` bevat `1` | Credential Guard is actief |
| `SecurityServicesRunning` bevat `2` | HVCI (Memory Integrity) is actief |
| `VulnerableDriverBlocklistEnable = 1` | Microsoft Vulnerable Driver Blocklist is ingeschakeld |

## Stappenplan en commando's

Vraag eerst via CIM de actuele status van VBS, HVCI en andere Device Guard-services op.

```powershell safe
# VBS- en HVCI-status controleren via Win32_DeviceGuard
$dg = Get-CimInstance -Namespace root\Microsoft\Windows\DeviceGuard -ClassName Win32_DeviceGuard
[PSCustomObject]@{
    VBSStatus         = $dg.VirtualizationBasedSecurityStatus
    HVCIActief        = ($dg.SecurityServicesRunning -contains 2)
    CredentialGuard   = ($dg.SecurityServicesRunning -contains 1)
    ConfigServices    = ($dg.SecurityServicesConfigured -join ', ')
    RunningServices   = ($dg.SecurityServicesRunning -join ', ')
}
```

Controleer vervolgens de bijbehorende registersleutels voor Memory Integrity en de Vulnerable Driver Blocklist.

```powershell safe
# Registerinstellingen voor HVCI en Vulnerable Driver Blocklist controleren
Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\DeviceGuard\Scenarios\HypervisorEnforcedCodeIntegrity' -ErrorAction SilentlyContinue |
    Select-Object Enabled, WasEnabledBy

Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\CI\Config' -ErrorAction SilentlyContinue |
    Select-Object VulnerableDriverBlocklistEnable
```

Als een driver wordt tegengehouden door HVCI of de blocklist, vind je de details in het Code Integrity-logboek.

```powershell safe
# Geblokkeerde drivers in CodeIntegrity/Operational bekijken
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-CodeIntegrity/Operational'
    Id      = 3077
} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message | Format-List
```

## Voorbeeld

Een volledig gehardend Windows 11-werkstation geeft de volgende uitvoer terug.

```text output
VBSStatus       : 2
HVCIActief      : True
CredentialGuard : True
ConfigServices  : 1, 2
RunningServices : 1, 2

Enabled      : 1
WasEnabledBy : 2

VulnerableDriverBlocklistEnable : 1
```

Zowel VBS (`2`), HVCI (`True`), Credential Guard (`True`) als de Vulnerable Driver Blocklist (`1`) zijn hier actief.

## Veelvoorkomende fouten

- **HVCI staat op `Configured` maar niet op `Running`**: meestal blokkeert een verouderde, niet-compatibele kerneldriver (zoals een oude printer-, webcam- of VPN-driver) de activatie. Controleer incompatibele drivers via Windows-beveiliging of `pnputil /enum-drivers`.
- **Virtualisatie staat uit in het BIOS/UEFI**: zonder Intel VT-x/AMD-V en Secure Boot kan VBS niet starten.
- **Vulnerable Driver Blocklist handmatig uitzetten voor oude hardware**: het uitschakelen van de blocklist opent het systeem voor BYOVD-ransomware. Zoek altijd eerst een bijgewerkte driver bij de fabrikant.
- **Vergeten te herstarten na inschakelen**: wijzigingen aan HVCI en de Vulnerable Driver Blocklist worden pas van kracht na een volledige herstart van Windows.

## Controle achteraf

Controleer na het bijwerken van drivers en een herstart opnieuw of `HVCIActief` op `True` staat en of er geen driverfouten meer worden gelogd.

```powershell safe
(Get-CimInstance -Namespace root\Microsoft\Windows\DeviceGuard -ClassName Win32_DeviceGuard).SecurityServicesRunning -contains 2
```
---
id: win-sec-windows-laps-client-status-controle
title: Windows LAPS op een client controleren via Event Logs (Microsoft-Windows-LAPS/Operational) en register
category: windows
subcategory: Beveiliging en Endpoint
description: Controleer de werking, het actieve beleid en de laatste wachtwoordrotatie van ingebouwde Windows LAPS op een Windows 11-client via het register en Event Viewer.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows LAPS, PowerShell, Event Viewer]
tags: [windows laps, laps, lokaal beheerder, wachtwoordrotatie, event viewer, register, entra id, active directory, endpoint security, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-dsregcmd-apparaatstatus, win-sec-windows-hello-for-business-cert-cloud, win-sec-powershell-executionpolicy-amsi-logging]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ingebouwde Windows LAPS (Local Administrator Password Solution) beheert en roteert automatisch het wachtwoord van een lokaal beheerdersaccount en slaat dit veilig op in Active Directory of Microsoft Entra ID. Wanneer een wachtwoord niet in de directory verschijnt of niet wordt geroteerd, moet je op de client kunnen vaststellen of het beleid goed is ontvangen en welke fout tijdens de back-up optrad.

## Belangrijkste onderdelen en parameters

Windows LAPS schrijft gebeurtenissen naar het logboek `Microsoft-Windows-LAPS/Operational` en bewaart beleidsinstellingen via GPO (`Policies\LAPS`) of Intune CSP (`PolicyManager\current\device\LAPS`).

| Event ID | Betekenis in `Microsoft-Windows-LAPS/Operational` |
| --- | --- |
| `10003` | LAPS-beleidsverwerking succesvol afgerond |
| `10004` | LAPS-beleidsverwerking mislukt |
| `10018` | Wachtwoord succesvol opgeslagen in Microsoft Entra ID |
| `10019` | Wachtwoord succesvol opgeslagen in Active Directory |
| `10023` | LAPS-beleid is niet geconfigureerd (uitgeschakeld) |
| `10031` | Back-up van het nieuwe wachtwoord naar de directory is mislukt |

Belangrijke waarden voor `BackupDirectory`: `0` (Uitgeschakeld), `1` (Microsoft Entra ID), `2` (Active Directory).

## Stappenplan en commando's

Controleer eerst welke LAPS-beleidsinstellingen via groepsbeleid of Intune op het werkstation aanwezig zijn.

```powershell safe
# LAPS-beleid vanuit GPO en Intune (PolicyManager) uitlezen
$paden = @(
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\LAPS',
    'HKLM:\SOFTWARE\Microsoft\PolicyManager\current\device\LAPS'
)

foreach ($pad in $paden) {
    if (Test-Path $pad) {
        Write-Output "=== $pad ==="
        Get-ItemProperty -Path $pad | Select-Object BackupDirectory, AdministratorAccountName, PasswordAgeDays, PasswordLength, PasswordComplexity
    }
}
```

Lees daarna de meest recente gebeurtenissen uit `Microsoft-Windows-LAPS/Operational` om te zien of de laatste verwerking en back-up zijn geslaagd.

```powershell safe
# Laatste 15 gebeurtenissen uit het Windows LAPS-logboek tonen
Get-WinEvent -LogName 'Microsoft-Windows-LAPS/Operational' -MaxEvents 15 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, Message | Format-List
```

Wil je op de client direct een nieuwe beleidsverwerking afdwingen om een wijziging te testen, gebruik dan de ingebouwde LAPS-cmdlet als administrator.

```powershell change admin
# LAPS-beleidsverwerking direct handmatig starten
Invoke-LapsPolicyProcessing
```

## Voorbeeld

Hieronder zie je een geslaagde LAPS-configuratie voor Microsoft Entra ID met bijbehorende logboekmeldingen.

```text output
=== HKLM:\SOFTWARE\Microsoft\PolicyManager\current\device\LAPS ===
BackupDirectory          : 1
AdministratorAccountName : LapsAdmin
PasswordAgeDays          : 30
PasswordLength           : 16
PasswordComplexity       : 4

TimeCreated         Id LevelDisplayName Message
-----------         -- ---------------- -------
15-12-2026 09:12:04 10018 Information   LAPS successfully updated the password in Azure Active Directory.
15-12-2026 09:12:04 10003 Information   LAPS policy processing succeeded.
```

De client roteert het wachtwoord van `LapsAdmin` elke 30 dagen en meldt met Event ID `10018` dat de back-up in Entra ID is geslaagd.

## Veelvoorkomende fouten

- **Lokaal beheerdersaccount bestaat niet op de client**: als `AdministratorAccountName` verwijst naar een aangepast account (zoals `LapsAdmin`), moet dat account vooraf zijn aangemaakt (bijvoorbeeld via een Intune-beleid of Account Protection), anders mislukt de rotatie.
- **Event ID `10031` bij Active Directory-back-up**: het computerobject mist schrijfrechten op de LAPS-attributen (`msLAPS-Password` / `msLAPS-EncryptedPassword`) in de juiste OU.
- **Oude Legacy LAPS en ingebouwde Windows LAPS door elkaar gebruiken**: het tegelijk toepassen van verouderde AdmPwd-GPO's en nieuwe Windows LAPS-regels veroorzaakt conflicten en mislukte beleidsverwerking.
- **Vergeten dat Windows LAPS in Entra ID eerst op tenantniveau moet worden aangezet**: zonder inschakeling onder *Entra ID > Devices > Device settings* weigert de cloud de wachtwoordback-up.

## Controle achteraf

Verifieer dat het beheerde lokale account aanwezig en ingeschakeld is en dat de laatste LAPS-cyclus zonder waarschuwingen eindigde.

```powershell safe
Get-LocalUser | Select-Object Name, Enabled, PasswordLastSet
Get-WinEvent -LogName 'Microsoft-Windows-LAPS/Operational' -MaxEvents 5 | Select-Object TimeCreated, Id, LevelDisplayName
```
---
id: win-sec-ntlm-smbv1-uitzetten-client
title: Verouderde protocollen (SMBv1, LLMNR, NetBIOS, mDNS) uitschakelen op Windows-werkstations
category: windows
subcategory: Netwerk op de client
description: Controleer en schakel kwetsbare verouderde netwerkprotocollen zoals SMBv1, LLMNR, NetBIOS over TCP/IP, mDNS en zwakke NTLM-varianten uit op Windows 10/11-werkstations.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Netwerk, SMB, PowerShell]
tags: [smbv1, llmnr, netbios, mdns, ntlm, hardening, netwerkbeveiliging, powershell, register, endpoint security]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-sec-asr-regels-client-powershell, win-sec-powershell-executionpolicy-amsi-logging]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verouderde broadcast- en bestandsprotocollen zoals LLMNR, NetBIOS Name Service (NBT-NS), mDNS en SMBv1 vormen een bekend aanvalsoppervlak op interne netwerken. Aanvallers gebruiken tools zoals Responder om naamverzoeken te onderscheppen en NTLMv2-hashes te stelen. Door deze protocollen op Windows-werkstations uit te schakelen en NTLM-authenticatie aan te scherpen, verlaag je het risico op laterale verplaatsing aanzienlijk.

## Belangrijkste onderdelen en parameters

Elke verouderde netwerkcomponent wordt op een eigen plek in Windows beheerd.

| Protocol | Controle- of configuratielocatie | Gewenste waarde |
| --- | --- | --- |
| SMBv1 | Windows-onderdeel `SMB1Protocol` | `Disabled` |
| LLMNR | `HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient` (`EnableMulticast`) | `0` (Uit) |
| mDNS | `HKLM:\SYSTEM\CurrentControlSet\Services\Dnscache\Parameters` (`EnableMDNS`) | `0` (Uit) |
| NetBIOS over TCP/IP | `Win32_NetworkAdapterConfiguration` (`TcpipNetbiosOptions`) | `2` (Uitgeschakeld) |
| NTLM-niveau | `HKLM:\SYSTEM\CurrentControlSet\Control\Lsa` (`LmCompatibilityLevel`) | `5` (Alleen NTLMv2) |

## Stappenplan en commando's

Inventariseer eerst de huidige status van SMBv1, LLMNR, mDNS, NetBIOS en NTLM op het werkstation.

```powershell safe
# Status van SMBv1, LLMNR, mDNS, NTLM en NetBIOS controleren
Get-WindowsOptionalFeature -Online -FeatureName SMB1Protocol | Select-Object FeatureName, State

Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient' -Name EnableMulticast -ErrorAction SilentlyContinue
Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Services\Dnscache\Parameters' -Name EnableMDNS -ErrorAction SilentlyContinue
Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name LmCompatibilityLevel -ErrorAction SilentlyContinue

Get-CimInstance -ClassName Win32_NetworkAdapterConfiguration -Filter 'IPEnabled = True' |
    Select-Object Description, TcpipNetbiosOptions
```

Schakel vervolgens op een testclient of via een uitrolscript SMBv1, LLMNR, mDNS en NetBIOS over TCP/IP uit.

```powershell change admin
# SMBv1 uitschakelen (herstart vereist voor volledige verwijdering)
Disable-WindowsOptionalFeature -Online -FeatureName SMB1Protocol -NoRestart

# LLMNR uitschakelen
New-Item -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient' -Force | Out-Null
Set-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient' -Name EnableMulticast -Type DWord -Value 0

# mDNS uitschakelen
Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Services\Dnscache\Parameters' -Name EnableMDNS -Type DWord -Value 0

# NetBIOS over TCP/IP uitschakelen op alle actieve netwerkadapters (2 = Disable)
Get-CimInstance -ClassName Win32_NetworkAdapterConfiguration -Filter 'IPEnabled = True' |
    Invoke-CimMethod -MethodName SetTcpipNetbios -Arguments @{ TcpipNetbiosOptions = [uint32]2 }
```

## Voorbeeld

Na het toepassen van de instellingen geeft de controle de volgende status terug.

```text output
FeatureName  : SMB1Protocol
State        : Disabled

EnableMulticast      : 0
EnableMDNS           : 0
LmCompatibilityLevel : 5

Description                        TcpipNetbiosOptions
-----------                        -------------------
Intel(R) Wi-Fi 6E AX211 160MHz                       2
```

Alle vier verouderde naam- en bestandsprotocollen staan uit en de client accepteert uitsluitend NTLMv2 (`5`).

## Veelvoorkomende fouten

- **Oude printers of NAS-apparaten die alleen SMBv1 ondersteunen**: controleer vooraf of netwerkscanners of oudere bestandsservers SMBv2/SMBv3 ondersteunen voordat je SMBv1 bedrijfsbreed blokkeert.
- **NetBIOS opnieuw ingeschakeld via DHCP**: als een adapter op `TcpipNetbiosOptions = 0` (Default) staat, bepaalt de DHCP-server of NetBIOS actief is. Zet zowel DHCP-optie `001` (Microsoft Disable NetBIOS) als de clientinstelling op `2`.
- **Vergeten dat `EnableMDNS` soms mDNS-printers raakt**: thuisprinters of bepaalde vergaderschermen die uitsluitend via Bonjour/mDNS werken worden onbereikbaar als mDNS uit staat; gebruik op kantoor vaste DNS-records.
- **Onveilige gastverbindingen laten aanstaan**: controleer naast SMBv1 ook of `EnableInsecureGuestLogons` in `Get-SmbClientConfiguration` op `False` staat.

## Controle achteraf

Herstart het werkstation (of de DNS Client-service waar mogelijk) en verifieer de SMB-clientinstellingen en NetBIOS-status.

```powershell safe
Get-SmbClientConfiguration | Select-Object RequireSecuritySignature, EnableInsecureGuestLogons
Get-CimInstance -ClassName Win32_NetworkAdapterConfiguration -Filter 'IPEnabled = True' | Select-Object Description, TcpipNetbiosOptions
```
---
id: win-sec-powershell-executionpolicy-amsi-logging
title: PowerShell-beveiliging op clients: AMSI, Script Block Logging en ExecutionPolicy-beperkingen
category: windows
subcategory: PowerShell op de client
description: Controleer PowerShell-beveiligingslagen op Windows 11-clients waaronder ExecutionPolicy, Constrained Language Mode, AMSI-scriptscanning en Script Block Logging.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, AMSI, Microsoft Defender]
tags: [powershell, executionpolicy, amsi, script block logging, constrained language mode, event 4104, defender, hardening, endpoint security, logging]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-defender-mpcomputerstatus, windows-applocker-beleid-lokaal-testen, win-sec-asr-regels-client-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

PowerShell is onmisbaar voor werkplekbeheer, maar wordt ook veel misbruikt door aanvallers voor bestands-loze (fileless) aanvallen. Veel beheerders vertrouwen ten onrechte alleen op `ExecutionPolicy`, terwijl dat eenvoudig te omzeilen is. Echte beveiliging op clients bouw je in lagen: AMSI-scanning via Microsoft Defender, PowerShell Script Block Logging (Event ID `4104`) en waar mogelijk Constrained Language Mode via AppLocker of WDAC.

## Belangrijkste onderdelen en parameters

Onderstaande tabel toont de vier belangrijkste PowerShell-beveiligingslagen op een Windows-client en hun echte functie.

| Beveiligingslaag | Functie | Is het een beveiligingsgrens? |
| --- | --- | --- |
| `ExecutionPolicy` | Voorkomt onbedoeld uitvoeren van ongesigneerde `.ps1`-bestanden | Nee (eenvoudig te omzeilen met `-ExecutionPolicy Bypass`) |
| AMSI (Antimalware Scan Interface) | Scant scripts en versluierde commando's in het geheugen via Defender | Ja, onderdeel van antimalware-inspectie |
| Script Block Logging (`4104`) | Logt de volledige gedecodeerde inhoud van uitgevoerde scriptblokken | Detectielaag voor forensisch onderzoek en SIEM |
| Constrained Language Mode | Beperkt .NET-aanroepen en COM-objecten in niet-vertrouwde scripts | Ja, mits afgedwongen door AppLocker of WDAC |

## Stappenplan en commando's

Controleer eerst de huidige `ExecutionPolicy`-scopes, de actieve taalmodus en of AMSI-scriptscanning in Defender ingeschakeld staat.

```powershell safe
# ExecutionPolicy per scope, LanguageMode en Defender-scriptscanning controleren
Get-ExecutionPolicy -List
[PSCustomObject]@{
    LanguageMode          = $ExecutionContext.SessionState.LanguageMode
    DisableScriptScanning = (Get-MpPreference).DisableScriptScanning
}
```

Controleer daarna of Script Block Logging en Module Logging via beleid zijn ingeschakeld in het register.

```powershell safe
# Controleren of Script Block Logging is geconfigureerd
Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging' -ErrorAction SilentlyContinue |
    Select-Object EnableScriptBlockLogging, EnableScriptBlockInvocationLogging
```

Wil je op een testclient Script Block Logging inschakelen en daarna controleren of Event ID `4104` daadwerkelijk wordt vastgelegd, voer dan onderstaande commando's uit.

```powershell change admin
# Script Block Logging inschakelen via beleidssleutel
$pad = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging'
New-Item -Path $pad -Force | Out-Null
Set-ItemProperty -Path $pad -Name EnableScriptBlockLogging -Type DWord -Value 1
```

```powershell safe
# Recente Script Block Logging-events (Event ID 4104) bekijken
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-PowerShell/Operational'
    Id      = 4104
} -MaxEvents 5 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, @{ Name = 'Fragment'; Expression = { $_.Message.Substring(0, [Math]::Min(120, $_.Message.Length)) } }
```

## Voorbeeld

Hieronder zie je de verwachte controle-uitvoer op een goed beveiligd werkstation.

```text output
        Scope ExecutionPolicy
        ----- ---------------
MachinePolicy       AllSigned
   UserPolicy       Undefined
      Process       Undefined
  CurrentUser       Undefined
 LocalMachine    RemoteSigned

LanguageMode          : ConstrainedLanguage
DisableScriptScanning : False
```

`DisableScriptScanning : False` bevestigt dat AMSI-scanning door Defender actief is, en `ConstrainedLanguage` beperkt niet-vertrouwde scripts.

## Veelvoorkomende fouten

- **`ExecutionPolicy` zien als beveiligingsgrens**: een gebruiker kan `powershell.exe -ExecutionPolicy Bypass -File script.ps1` draaien zonder administratorrechten. Combineer altijd met AMSI, logging en AppLocker/WDAC.
- **PowerShell 2.0-engine nog geïnstalleerd laten**: PowerShell v2 ondersteunt geen AMSI en geen Script Block Logging, waardoor aanvallers met `powershell -Version 2` een downgrade-aanval kunnen uitvoeren. Verwijder `MicrosoftWindowsPowerShellV2Root`.
- **Logboekgrootte te klein laten**: `Microsoft-Windows-PowerShell/Operational` staat standaard op 15 MB en overschrijft snel bij intensief scriptgebruik. Verhoog de loggrootte via GPO (bijvoorbeeld 100 MB) of stuur events door naar een SIEM.
- **AMSI-detecties verwarren met fouten in het script**: als een script plotseling stopt met *This script contains malicious content and has been blocked by your antivirus software*, controleer dan Event ID `1116` in het Defender-logboek.

## Controle achteraf

Controleer ten slotte of PowerShell v2 is uitgeschakeld en of Script Block Logging actief gebeurtenissen vastlegt.

```powershell safe
Get-WindowsOptionalFeature -Online -FeatureName MicrosoftWindowsPowerShellV2Root | Select-Object FeatureName, State
Get-WinEvent -LogName 'Microsoft-Windows-PowerShell/Operational' -MaxEvents 3 | Select-Object TimeCreated, Id
```
---
id: win-sec-bitlocker-xts-aes-256-algoritme
title: BitLocker-encryptiemethode (XTS-AES 128 vs 256) en TPM+PIN-protector instellen op laptops
category: windows
subcategory: Beveiliging en Endpoint
description: Vergelijk XTS-AES 128 en XTS-AES 256 voor BitLocker op Windows 11-laptops, controleer de huidige versleuteling en voeg een TPM+PIN-keyprotector toe.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, BitLocker, TPM, PowerShell]
tags: [bitlocker, xts-aes-256, xts-aes-128, tpm, pin, schijfversleuteling, laptops, manage-bde, powershell, hardening]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-bitlocker-schijfversleuteling, windows-tpm-staat-controleren, win-sec-kernel-dma-protection-thunderbolt]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows versleutelt nieuwe laptops standaard met XTS-AES 128 en een TPM-only protector. Voor laptops met gevoelige bedrijfsgegevens of strenge compliancy-eisen (zoals ISO 27001 of BIO) kiezen organisaties vaak voor XTS-AES 256 en een opstart-PIN (TPM+PIN). Met PowerShell controleer je welk algoritme actief is en stel je een extra pre-boot PIN-protector in.

## Belangrijkste onderdelen en parameters

Het verschil tussen XTS-AES 128 en XTS-AES 256 zit in de sleutellengte en beleidskeuze. Op moderne laptops met AES-NI hardwareversnelling is het prestatieverschil in de praktijk verwaarloosbaar.

| Instelling | Registerwaarde onder `HKLM:\SOFTWARE\Policies\Microsoft\FVE` | Betekenis |
| --- | --- | --- |
| `EncryptionMethodWithXtsOs = 6` | XTS-AES 128-bit | Standaard Windows 11-algoritme voor OS-volumes |
| `EncryptionMethodWithXtsOs = 7` | XTS-AES 256-bit | Sterkere 256-bit sleutel voor OS-volumes |
| `UseTPMPIN = 1` / `2` | `1` = Vereist, `2` = Toegestaan | Staat pre-boot TPM+PIN toe of dwingt deze af |
| `UseEnhancedPin = 1` | Uitgebreide PIN toegestaan | Staat naast cijfers ook letters en symbolen toe |
| `MinimumPIN` | Bijvoorbeeld `6` of `8` | Minimale lengte van de BitLocker-opstart-PIN |

## Stappenplan en commando's

Controleer eerst de huidige versleutelingsmethode, de actieve protectors en het geconfigureerde BitLocker-beleid.

```powershell safe
# Huidige BitLocker-status en key protectors van station C: tonen
Get-BitLockerVolume -MountPoint C: |
    Select-Object MountPoint, VolumeStatus, ProtectionStatus, EncryptionMethod, EncryptionPercentage, KeyProtector

Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\FVE' -ErrorAction SilentlyContinue |
    Select-Object EncryptionMethodWithXtsOs, UseTPMPIN, UseEnhancedPin, MinimumPIN
```

Wil je op een nieuwe, nog niet versleutelde laptop direct met XTS-AES 256 starten en een herstelsleutel aanmaken, gebruik dan `Enable-BitLocker`.

```powershell change admin
# Station C: versleutelen met XTS-AES 256 en TPM-protector plus herstelwachtwoord
Enable-BitLocker -MountPoint C: -EncryptionMethod XtsAes256 -UsedSpaceOnly -TpmProtector
Add-BitLockerKeyProtector -MountPoint C: -RecoveryPasswordProtector
```

Om een TPM+PIN-protector toe te voegen (nadat het beleid `UseTPMPIN` is toegestaan), vraag je veilig een PIN op en koppel je deze aan station `C:`.

```powershell change admin
# TPM+PIN-protector toevoegen op een versleutelde laptop
$pin = Read-Host -Prompt 'Voer een BitLocker opstart-PIN in (minimaal 6 cijfers)' -AsSecureString
Add-BitLockerKeyProtector -MountPoint C: -TpmAndPinProtector -Pin $pin
```

## Voorbeeld

Met `manage-bde -status C:` controleer je overzichtelijk het algoritme en de actieve key protectors.

```text output
Volume C: [Windows]
[OS Volume]

    Size:                 475.69 GB
    BitLocker Version:    2.0
    Conversion Status:    Used Space Only Encrypted
    Percentage Encrypted: 100.0%
    Encryption Method:    XTS-AES 256
    Protection Status:    Protection On
    Lock Status:          Unlocked
    Key Protectors:
        TPM And PIN
        Numerical Password
```

Station `C:` gebruikt nu `XTS-AES 256` en vereist bij elke koude start zowel de TPM als de opstart-PIN.

## Veelvoorkomende fouten

- **Verwachten dat een GPO-wijziging naar XTS-AES 256 een bestaande schijf herversleutelt**: beleid geldt alleen voor *nieuwe* versleutelingen. Een al versleutelde XTS-AES 128-schijf blijft 128-bit totdat je `Disable-BitLocker` uitvoert en opnieuw versleutelt.
- **TPM+PIN toevoegen zonder beleid**: zonder `Require additional authentication at startup` (`UseTPMPIN`) geeft `Add-BitLockerKeyProtector -TpmAndPinProtector` een beleidsfoutmelding.
- **Vergeten de herstelsleutel te back-uppen naar Entra ID of AD**: zorg altijd dat de `Numerical Password`-protector is opgeslagen via `BackupToAAD-BitLockerKeyProtector` of `Backup-BitLockerKeyProtector` voordat je een laptop uitlevert.
- **Onbemande herstarts na Windows Updates met TPM+PIN**: laptops met pre-boot PIN blijven bij een herstart wachten op invoer. Plan updates bij voorkeur overdag of gebruik `Suspend-BitLocker -MountPoint C: -RebootCount 1` bij beheerde BIOS-updates.

## Controle achteraf

Verifieer dat de `TpmPin`-protector actief is en dat de herstelsleutel veilig staat geregistreerd.

```cmd admin
manage-bde -protectors -get C:
```
---
id: win-sec-windows-hello-for-business-cert-cloud
title: Windows Hello for Business op clients: PIN-beleid, TPM-sleutelopslag en dsregcmd-controles
category: windows
subcategory: Apparaatbeheer en Intune
description: Controleer de Windows Hello for Business-configuratie op een Windows 11-client met dsregcmd, certutil en het register voor TPM-sleutelopslag, PIN-beleid en Cloud Kerberos Trust.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Windows Hello for Business, Entra ID, TPM]
tags: [windows hello for business, whfb, dsregcmd, ngc, tpm, cloud kerberos trust, pin-beleid, certutil, authenticatie, intune]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-dsregcmd-apparaatstatus, windows-hello-pin-herstel, windows-tpm-staat-controleren, win-sec-windows-laps-client-status-controle]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Hello for Business (WHfB) vervangt wachtwoorden door asymmetrische sleutels die lokaal aan de TPM van het apparaat zijn gebonden en ontgrendeld worden met biometrie of een PIN. Wanneer WHfB-provisioning niet start, een PIN niet aan het beleid voldoet of on-premises toegang via Cloud Kerberos Trust hapert, moet je op de client de NGC-status, sleutelopslag en beleidssleutels gericht kunnen controleren.

## Belangrijkste onderdelen en parameters

De opdracht `dsregcmd /status` bevat een specifieke sectie **NgcPrerequisiteCheck** en **User State** die precies laat zien of een gebruiker klaar is voor WHfB.

| Veld in `dsregcmd /status` | Gewenste waarde | Betekenis |
| --- | --- | --- |
| `NgcSet` | `YES` | Gebruiker heeft een actieve WHfB-sleutel op dit apparaat |
| `PolicyEnabled` | `YES` | WHfB-beleid is via Intune of GPO ingeschakeld |
| `DeviceEligible` | `YES` | Apparaat ondersteunt WHfB (TPM en OS voldoen) |
| `SessionIsNotRemote` | `YES` | Gebruiker is lokaal aangemeld (geen RDP-sessie tijdens provisioning) |
| `PreReqResult` | `WillProvision` | Alle voorwaarden voor WHfB-activatie zijn vervuld |
| `OnPremTgt` | `YES` | Cloud Kerberos Trust heeft een geldige on-premises Kerberos TGT opgehaald |

## Stappenplan en commando's

Controleer eerst de volledige apparaat-, NGC- en SSO-status als de aangemelde gebruiker.

```cmd safe
dsregcmd /status
```

Inspecteer daarna de WHfB-beleidsinstellingen (inclusief TPM-vereiste, Cloud Kerberos Trust en PIN-complexiteit) in het register.

```powershell safe
# WHfB-hoofdbeleid en PIN-complexiteit uitlezen
Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\PassportForWork' -ErrorAction SilentlyContinue |
    Select-Object Enabled, RequireSecurityDevice, UseCloudTrustForOnPremAuth

Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\PassportForWork\PINComplexity' -ErrorAction SilentlyContinue |
    Select-Object MinimumPINLength, MaximumPINLength, Digits, LowercaseLetters, UppercaseLetters, SpecialCharacters, Expiration
```

Controleer met `certutil` of de persoonlijke WHfB-sleutels daadwerkelijk zijn aangemaakt in de `Microsoft Passport Key Storage Provider` (gekoppeld aan de TPM).

```cmd safe
certutil -csp "Microsoft Passport Key Storage Provider" -key -user
```

Lees bij provisioningfouten de gebeurtenissen uit het WHfB-logboek.

```powershell safe
# Recente Windows Hello for Business-gebeurtenissen bekijken
Get-WinEvent -LogName 'Microsoft-Windows-HelloForBusiness/Operational' -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, Message | Format-List
```

## Voorbeeld

Hieronder zie je de relevante delen van `dsregcmd /status` bij een correct werkende Cloud Kerberos Trust-configuratie.

```text output
+----------------------------------------------------------------------+
| User State                                                           |
+----------------------------------------------------------------------+
                   NgcSet : YES
                 NgcKeyId : {8a4f2c11-9d3b-4c72-a120-5e77f1c0b214}
           WorkplaceJoined : NO
             WamDefaultSet : YES

+----------------------------------------------------------------------+
| SSO State                                                            |
+----------------------------------------------------------------------+
                AzureAdPrt : YES
                 OnPremTgt : YES
```

Zowel `NgcSet : YES` als `OnPremTgt : YES` bevestigen dat WHfB actief is en dat de gebruiker naadloos toegang krijgt tot on-premises bestandsservers.

## Veelvoorkomende fouten

- **Provisioning proberen via Extern Bureaublad (RDP)**: in `dsregcmd /status` staat dan `SessionIsNotRemote : NO`, waardoor `PreReqResult` op `WillNotProvision` blijft. De eerste WHfB-registratie moet op de fysieke console plaatsvinden.
- **TPM niet gereed of uitgeschakeld**: als `RequireSecurityDevice` op `1` staat maar `Get-Tpm` meldt dat `TpmReady` `False` is, kan geen hardwaregebonden sleutel worden aangemaakt.
- **`OnPremTgt : NO` bij toegang tot netwerkshares**: controleer of `UseCloudTrustForOnPremAuth` op `1` staat, of de client een geldige `AzureAdPrt` heeft en of de gebruiker geen lid is van een beschermde AD-groep zonder ondersteuning of een verouderde domeincontroller gebruikt.
- **Conflicterend Intune- en GPO-beleid**: als zowel een Intune-accountbeschermingsbeleid als een domein-GPO verschillende PIN-eisen stellen, kunnen gebruikers vastlopen bij het wijzigen van hun PIN.

## Controle achteraf

Verifieer dat de TPM gereed is en dat de gebruiker een actieve Kerberos-ticket (`klist`) heeft ontvangen na aanmelding met Windows Hello.

```powershell safe
Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled
klist tgt
```
---
id: win-sec-usb-storage-device-control-defender
title: USB-opslagbeperking op endpoints met Defender Device Control versus groepsbeleid
category: windows
subcategory: Beveiliging en Endpoint
description: Vergelijk USB-opslagbeperkingen via Microsoft Defender Device Control en Windows-groepsbeleid en controleer actieve USB-blokkades en hardware-ID's met PowerShell.
kind: concept
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Microsoft Defender, Group Policy, PowerShell]
tags: [usb, device control, defender, groepsbeleid, removable storage, dlp, hardware id, endpoint security, powershell, hardening]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-defender-mpcomputerstatus, windows-bitlocker-schijfversleuteling, win-sec-asr-regels-client-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ongecontroleerde USB-sticks vormen een groot risico voor datalekken en malware-introductie op werkstations. In Windows 10/11 kun je USB-opslag beperken via klassiek groepsbeleid (Removable Storage Access of Device Installation Restrictions) of via Microsoft Defender for Endpoint Device Control. In dit artikel vergelijk je beide benaderingen en controleer je op een client welke beperkingen actief zijn en welke hardware-ID's aangesloten USB-schijven hebben.

## Belangrijkste onderdelen en parameters

De keuze tussen groepsbeleid en Defender Device Control hangt af van de gewenste fijnmazigheid, rapportage en uitzonderingen.

| Kenmerk | Groepsbeleid (Removable Storage Access) | Microsoft Defender Device Control |
| --- | --- | --- |
| Granulariteit | Per apparaatklasse (lezen/schrijven/uitvoeren blokkeren) | Per Vendor ID, Product ID, serienummer, bestandstype of BitLocker-status |
| Uitzonderingen voor goedgekeurde USB-sticks | Beperkt (via Device Installation Restrictions op hardware-ID) | Zeer flexibel met herbruikbare groepen (Intune / Defender-portal) |
| Auditmodus zonder blokkeren | Niet standaard aanwezig | Ja, volledig met auditgebeurtenissen en gebruikersmeldingen |
| Centrale rapportage | Alleen via lokale Event Logs / SIEM-forwarding | Direct zichtbaar in Microsoft Defender-portal |
| Registerlocatie op client | `HKLM:\SOFTWARE\Policies\Microsoft\Windows\RemovableStorageDevices` | Beheerd via Intune/Defender-beleid (`Get-MpPreference`) |

## Stappenplan en commando's

Controleer eerst of er klassiek groepsbeleid voor verwisselbare opslag of apparaatinstallatie op de client actief is.

```powershell safe
# Controleren op GPO-beleid voor verwisselbare schijven (Removable Disks GUID)
$guid = '{53f5630d-b6bf-11d0-94f2-00a0c91efb8b}'
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\RemovableStorageDevices\$guid" -ErrorAction SilentlyContinue |
    Select-Object Deny_Read, Deny_Write, Deny_Execute

Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\DeviceInstall\Restrictions' -ErrorAction SilentlyContinue |
    Select-Object DenyRemovableDevices
```

Om een zakelijke, goedgekeurde USB-stick op een uitzonderingslijst in Intune of Defender Device Control te plaatsen, haal je op de client de exacte Hardware ID en Instance ID op.

```powershell safe
# Aangesloten USB-schijven en hun InstanceId/HardwareId uitlezen
Get-Disk | Where-Object { $_.BusType -eq 'USB' } | Select-Object Number, FriendlyName, SerialNumber, Size

Get-PnpDevice -Class DiskDrive -Status OK | Where-Object { $_.InstanceId -like 'USBSTOR*' } | ForEach-Object {
    $hwIds = (Get-PnpDeviceProperty -InstanceId $_.InstanceId -KeyName 'DEVPKEY_Device_HardwareIds').Data
    [PSCustomObject]@{
        FriendlyName = $_.FriendlyName
        InstanceId   = $_.InstanceId
        HardwareId   = ($hwIds -join '; ')
    }
}
```

Controleer bij Microsoft Defender Device Control het Defender-logboek op audit- of blokkeermeldingen voor verwisselbare opslag (`1123` voor audit, `1124` voor blokkade).

```powershell safe
# Defender Device Control-events voor verwisselbare opslag ophalen
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-Windows Defender/Operational'
    Id      = 1123, 1124
} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message | Format-List
```

## Voorbeeld

Onderstaande uitvoer toont een aangesloten USB-stick waarvan de `InstanceId` en `HardwareId` worden uitgelezen voor een Defender Device Control-uitzondering, en een actief schrijfverbod via groepsbeleid.

```text output
Deny_Read    : 0
Deny_Write   : 1
Deny_Execute : 1

FriendlyName : Kingston DataTraveler 3.0 USB Device
InstanceId   : USBSTOR\DISK&VEN_KINGSTON&PROD_DATATRAVELER_3.0&REV_PMAP\001A2B3C4D5E&0
HardwareId   : USBSTOR\DiskKingstonDataTraveler_3.0PMAP; USBSTOR\DiskKingstonDataTraveler_3.0
```

Met `Deny_Write = 1` en `Deny_Execute = 1` mogen gebruikers bestanden nog wel lezen, maar niets naar de USB-stick schrijven of er direct programma's vanaf starten.

## Veelvoorkomende fouten

- **De `USBSTOR`-service handmatig uitschakelen in het register**: het op `4` (Disabled) zetten van `HKLM:\SYSTEM\CurrentControlSet\Services\USBSTOR` blokkeert alle USB-opslag zonder uitzonderingen, auditlogging of melding voor de gebruiker en wordt lastig te beheren.
- **GPO-blokkade en Defender Device Control tegelijk inschakelen**: als groepsbeleid een apparaat al blokkeert voordat Defender het inspecteert, werken uitzonderingen in Defender Device Control niet. Kies één beheermethode.
- **Alleen USB-schijven blokkeren maar WPD-apparaten vergeten**: smartphones en tablets koppelen vaak via MTP/PTP (Windows Portable Devices) in plaats van `USBSTOR`. Neem ook de WPD-klasse mee in het beleid als datalekpreventie vereist is.
- **Geen BitLocker To Go-eis koppelen aan toegestane USB-sticks**: als je schrijven naar specifieke USB-sticks toestaat, verplicht dan BitLocker To Go zodat verloren sticks versleuteld blijven.

## Controle achteraf

Bevestig dat het gewenste beleid zonder conflicten actief is en test met een niet-goedgekeurde USB-stick of de verwachte melding en event-ID worden vastgelegd.

```powershell safe
Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Services\USBSTOR' -Name Start | Select-Object Start
Get-WinEvent -FilterHashtable @{ LogName = 'Microsoft-Windows-Windows Defender/Operational'; Id = 1123, 1124 } -MaxEvents 5 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id
```
