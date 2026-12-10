---
id: windows-ntfs-overerving-blokkeren-icacls-reset
title: NTFS-overerving blokkeren en rechten resetten met icacls
category: windows
subcategory: Bestandssysteem en Rechten
description: Legt uit hoe je NTFS-overerving veilig blokkeert, een ACL-back-up maakt en beschadigde maprechten reset met icacls.
kind: procedure
platform: Windows 10/11, Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, NTFS, icacls, PowerShell]
tags: [ntfs, icacls, overerving, inheritance, acl, rechten, reset, permissies, bestandsbeheer, security, mappen, troubleshooting]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [ntfs-rechten-icacls, windows-netwerkshare-offline-beschikbaarheid-beheren, cmd-basiscommandos-naslag, event-viewer-get-winevent-wevtutil]
status: practice
errorcodes: []
source: Microsoft Learn - icacls opdrachtregelreferentie | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/icacls | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een submap op een bestandsserver afwijkende NTFS-rechten nodig heeft (zoals een map voor HR of Directie) of wanneer verkeerd aangepaste rechten op een mappenstructuur teruggezet moeten worden naar de standaard overgeerfde rechten.

## Overzicht icacls-opties voor overerving en reset

| Parameter | Werking | Wanneer gebruiken |
| :--- | :--- | :--- |
| `/inheritance:d` | Schakelt overerving uit en kopieert huidige rechten als expliciet | Standaardkeuze bij het afschermen van een submap |
| `/inheritance:r` | Schakelt overerving uit en verwijdert alle overgeerfde rechten | Alleen als je direct daarna eigen rechten toevoegt |
| `/inheritance:e` | Schakelt overerving weer in op de doelmap | Bij het ongedaan maken van geblokkeerde overerving |
| `/reset` | Vervangt expliciete rechten door overgeerfde rechten van bovenliggende map | Herstellen van beschadigde of inconsistente maprechten |
| `/save` en `/restore` | Exporteert of herstelt ACL-lijsten naar en uit een tekstbestand | Verplichte back-up voor grote rechtenwijzigingen |
| `/t` en `/c` | Past recursief toe op submappen (`/t`) en gaat door bij fouten (`/c`) | Grote mappenstructuren met mogelijke toegangsweigeringen |

## Stappenplan met icacls

Maak altijd eerst een ACL-back-up voordat je overerving wijzigt of rechten reset:

```cmd safe admin
mkdir C:\Backup\ACL
icacls "D:\Shares\Afdelingen\HR" /save "C:\Backup\ACL\hr_acl_backup.txt" /t /c
```

Blokkeer overerving veilig met `/inheritance:d`, verwijder daarna de ongewenste groep en ken de juiste beveiligingsgroep rechten toe:

```cmd change admin
icacls "D:\Shares\Afdelingen\HR" /inheritance:d
icacls "D:\Shares\Afdelingen\HR" /remove:g "CONTOSO\GG_AlleMedewerkers"
icacls "D:\Shares\Afdelingen\HR" /grant:r "CONTOSO\DL_HR_Modify:(OI)(CI)M"
```

Moet je een beschadigde mappenstructuur terugzetten naar de overgeerfde rechten van de bovenliggende map, of een eerdere back-up terugplaatsen, gebruik dan een van deze commando's:

```cmd change admin
icacls "D:\Shares\Projecten\Archief" /reset /t /c
icacls "D:\Shares\Afdelingen" /restore "C:\Backup\ACL\hr_acl_backup.txt" /c
```

> [!VERIFIEER] Controleer op Nederlandstalige of gemengde Windows-installaties of ingebouwde groepsnamen afwijken (`Users` vs. `Gebruikers`). Gebruik bij scripts bij voorkeur bekende SID-notaties zoals `*S-1-5-32-544` (Administrators). Als zelfs Administrators geen leesrechten meer hebben, moet je mogelijk eerst eigenaarschap opeisen met `takeown`.

## Voorbeeld

Op bestandsserver `SRV-01` (`contoso.local`, `10.20.10.5`) wordt overerving op `D:\Shares\Afdelingen\HR` geblokkeerd en wordt gecontroleerd of `(I)` (Inherited) is verdwenen:

```text output
C:\Windows\System32> icacls "D:\Shares\Afdelingen\HR" /inheritance:d
processed file: D:\Shares\Afdelingen\HR
Successfully processed 1 files; Failed processing 0 files

C:\Windows\System32> icacls "D:\Shares\Afdelingen\HR" /remove:g "CONTOSO\GG_AlleMedewerkers"
processed file: D:\Shares\Afdelingen\HR
Successfully processed 1 files; Failed processing 0 files

C:\Windows\System32> icacls "D:\Shares\Afdelingen\HR"
D:\Shares\Afdelingen\HR BUILTIN\Administrators:(OI)(CI)(F)
                        NT AUTHORITY\SYSTEM:(OI)(CI)(F)
                        CONTOSO\DL_HR_Modify:(OI)(CI)(M)

Successfully processed 1 files; Failed processing 0 files
```

## Veelvoorkomende fouten

- `/inheritance:r` gebruiken in plaats van `/inheritance:d`, waardoor direct ook `SYSTEM` en `Administrators` verdwijnen en je jezelf buitensluit.
- Geen `/save`-back-up maken voorafgaand aan `/reset /t`, waardoor handmatige uitzonderingen in diepere submappen verloren gaan.
- Bij `/restore` het volledige pad van de submap opgeven in plaats van de bovenliggende map waarin `/save` relatieve paden heeft opgeslagen.
- Vergeten dat SMB-sharerechten en NTFS-rechten samen de effectieve toegang bepalen (`Meest beperkende recht wint`).

## Controle achteraf

Controleer zowel met `icacls` als via PowerShell of overerving daadwerkelijk is uitgeschakeld (`AreAccessRulesProtected : True`) en of alleen de bedoelde groepen toegang hebben:

```powershell safe
icacls "D:\Shares\Afdelingen\HR"
(Get-Acl "D:\Shares\Afdelingen\HR").AreAccessRulesProtected
```
---
id: windows-netwerkshare-offline-beschikbaarheid-beheren
title: Offline bestanden en caching op netwerkshares beheren
category: windows
subcategory: Netwerkshares en Opslag
description: Beschrijft hoe je SMB-sharecaching (Offline Files) instelt, beperkt of uitschakelt op Windows-servers en clients via PowerShell en GPO.
kind: procedure
platform: Windows 10/11, Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, SMB, PowerShell, Group Policy]
tags: [smb, share, offline bestanden, offline files, caching, csc, netwerkshare, set-smbshare, gpo, synchronisatie, laptop, bestandsserver]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [windows-ntfs-overerving-blokkeren-icacls-reset, ntfs-rechten-icacls, gpupdate-gpresult, windows-bitlocker-schijfversleuteling]
status: practice
errorcodes: []
source: Microsoft Learn - Set-SmbShare en Offline Files | https://learn.microsoft.com/en-us/powershell/module/smbshare/set-smbshare | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding om te bepalen welke netwerkshares lokaal op Windows-clients gecachet mogen worden via Offline bestanden (Client-Side Caching, CSC). Voor gevoelige afdelingsshares of gedeelde databases schakel je offline caching uit om datalekken op gestolen laptops en synchronisatieconflicten te voorkomen.

## Caching-modi op SMB-shares

| CachingMode | Gedrag op de client | Aanbevolen gebruik |
| :--- | :--- | :--- |
| `None` | Geen enkel bestand wordt offline beschikbaar gemaakt | Gevoelige shares (HR, Financien), PST- of databaseshares |
| `Manual` | Gebruiker kiest handmatig welke mappen offline komen (standaard) | Algemene afdelingsshares waar selectief offline werken nodig is |
| `Documents` | Alle geopende bestanden worden automatisch offline gecachet | Persoonlijke thuismappen (alleen indien BitLocker actief is) |
| `Programs` | Bestanden en uitvoerbare programma's worden automatisch gecachet | Alleen-lezen distributieshares met stabiele tools |
| `BranchCache` | Cachet bestanden lokaal voor vestigingen met trage WAN-lijn | Nevenvestigingen met Windows Enterprise/Education clients |

## Share-caching configureren met PowerShell en GPO

Bekijk op de bestandsserver eerst de huidige `CachingMode` van alle gedeelde mappen:

```powershell safe
Get-SmbShare | Where-Object { $_.Name -notlike "*$" } | Select-Object Name, Path, CachingMode
```

Schakel offline caching uit op vertrouwelijke shares en zet een algemene share bewust op handmatige selectie:

```powershell change admin
Set-SmbShare -Name "Financien" -CachingMode None -Force
Set-SmbShare -Name "Algemeen" -CachingMode Manual -Force
```

Wil je Offline bestanden op werkstations centraal uitschakelen of versleuteling afdwingen, stel dan dit GPO-pad in via `gpmc.msc`:

```text safe
Computer Configuration > Policies > Administrative Templates > Network > Offline Files
- Allow or disallow use of the Offline Files feature: Disabled (om geheel uit te schakelen)
- Encrypt the Offline Files cache: Enabled (verplicht als offline werken wel is toegestaan)
```

> [!VERIFIEER] Controleer de Windows-versie en het werkplekbeleid: in moderne Windows 11-omgevingen met Microsoft 365 wordt Offline Files (CSC) vaak vervangen door OneDrive Known Folder Move. Daarnaast vereist `BranchCache` een Windows Enterprise- of Education-editie op de clients.

## Voorbeeld

Op bestandsserver `SRV-01` (`contoso.local`, `10.20.10.5`) wordt `CachingMode` van de share `Financien` gewijzigd van `Manual` naar `None` en direct gecontroleerd:

```text output
PS C:\> Get-SmbShare | Where-Object { $_.Name -notlike "*$" } | Select-Object Name, Path, CachingMode

Name      Path                CachingMode
----      ----                -----------
Algemeen  D:\Shares\Algemeen  Manual
Financien D:\Shares\Financien Manual

PS C:\> Set-SmbShare -Name "Financien" -CachingMode None -Force
PS C:\> Get-SmbShare -Name "Financien" | Select-Object Name, Path, CachingMode

Name      Path                CachingMode
----      ----                -----------
Financien D:\Shares\Financien None
```

## Veelvoorkomende fouten

- De standaardwaarde `Manual` laten staan op gevoelige shares, waardoor gebruikers ongemerkt vertrouwelijke documenten lokaal kunnen opslaan.
- `Documents` inschakelen op gedeelde projectmappen waar meerdere collega's tegelijk in werken, wat leidt tot synchronisatieconflicten in Sync Center.
- Offline caching toestaan op laptops zonder schijfversleuteling (BitLocker) of zonder de GPO `Encrypt the Offline Files cache`.
- Vergeten om na het aanpassen van een Offline Files-GPO de client te herstarten (een losse `gpupdate /force` past niet altijd lopende CSC-services aan).

## Controle achteraf

Verifieer op de server de ingestelde `CachingMode` en controleer op een testclient of de service `CscService` en het toegepaste beleid overeenkomen met de gewenste situatie:

```powershell safe
Get-SmbShare -Name "Financien" | Select-Object Name, CachingMode
Get-Service -Name CscService | Select-Object Name, Status, StartType
```
---
id: windows-rdp-klembord-schijven-omleiding-beveiligen
title: RDP-omleiding van klembord en lokale schijven beveiligen
category: windows
subcategory: Remote Beheer en Beveiliging
description: Laat zien hoe je klembord-, schijf- en printeromleiding in Remote Desktop (RDP) beperkt via Group Policy en het register om datalekken te voorkomen.
kind: procedure
platform: Windows 10/11 Pro/Enterprise, Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, RDP, Group Policy, PowerShell]
tags: [rdp, remote desktop, klembord, clipboard, schijfomleiding, drive redirection, hardening, gpo, register, datalek, terminal services, beveiliging]
wp: [B1-K1-W2, B1-K2-W2, P2-K2-W1]
related: [gpupdate-gpresult, event-viewer-get-winevent-wevtutil, windows-defender-uitsluitingen-beoordelen-risico-client, services-processen-beheren]
status: practice
errorcodes: []
source: Microsoft Learn - Remote Desktop Services Device and Resource Redirection | https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/clients/rdp-files | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure om Remote Desktop-sessies op beheerservers, jumphosts en RDS-hosts te harden. Door schijfomleiding (`\\tsclient\C`) en klemborddeling uit te schakelen verklein je het risico op datalekken en voorkom je dat malware vanaf een besmette client naar een server wordt gekopieerd.

## Overzicht RDP-omleidingsinstellingen

Alle onderstaande beleidsinstellingen bevinden zich in Group Policy onder `Computer Configuration > Policies > Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Device and Resource Redirection` en schrijven naar `HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services`.

| GPO-instelling | Registerwaarde (DWORD = 1) | Beveiligingseffect |
| :--- | :--- | :--- |
| Do not allow drive redirection | `fDisableCdm` | Blokkeert toegang tot lokale client-schijven (`\\tsclient`) |
| Do not allow Clipboard redirection | `fDisableClip` | Blokkeert kopieren en plakken tussen client en host |
| Do not allow client printer redirection | `fDisableCpm` | Voorkomt doorsturen van lokale printers in de RDP-sessie |
| Do not allow supported Plug and Play device redirection | `fDisablePNPRedir` | Blokkeert USB- en PnP-apparaten zoals camera's en opslag |
| Do not allow COM port redirection | `fDisableCcm` | Voorkomt toegang tot lokale seriele poorten |

## Beperken via Group Policy of PowerShell

Pas in een Active Directory-domein de instellingen altijd centraal toe via een GPO die gekoppeld is aan de OU met servers of RDS-hosts:

```text safe
GPO: SEC-SRV-RDP-Hardening
Pad: Computer Configuration > Policies > Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Device and Resource Redirection
- Do not allow drive redirection: Enabled
- Do not allow Clipboard redirection: Enabled
- Do not allow supported Plug and Play device redirection: Enabled
```

Controleer op een server welke omleidingswaarden op dit moment actief zijn in het beleid:

```powershell safe
$path = "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services"
Get-ItemProperty -Path $path -ErrorAction SilentlyContinue | Select-Object fDisableCdm, fDisableClip, fDisableCpm, fDisablePNPRedir
```

Voor een standalone beheerhost zonder domein-GPO kun je de beleidswaarden direct vastleggen via PowerShell en direct herladen:

```powershell change admin
$path = "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services"
if (-not (Test-Path $path)) { New-Item -Path $path -Force | Out-Null }
Set-ItemProperty -Path $path -Name "fDisableCdm" -Type DWord -Value 1
Set-ItemProperty -Path $path -Name "fDisableClip" -Type DWord -Value 1
Set-ItemProperty -Path $path -Name "fDisablePNPRedir" -Type DWord -Value 1
gpupdate /force
```

> [!VERIFIEER] Op domeinleden overschrijft een actieve domein-GPO handmatige registerwijzigingen onder `SOFTWARE\Policies` bij de volgende verversing. In Azure Virtual Desktop of Windows 365 zijn aanvullende instellingen beschikbaar waarmee je klembordomleiding slechts in een richting toestaat.

## Voorbeeld

Na het koppelen van de GPO `SEC-SRV-RDP-Hardening` aan de OU van `SRV-01` (`contoso.local`, `10.20.10.5`) wordt `gpupdate /force` uitgevoerd en worden de registerwaarden gecontroleerd:

```text output
PS C:\> gpupdate /force
Updating policy...

Computer Policy update has completed successfully.
User Policy update has completed successfully.

PS C:\> Get-ItemProperty "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services" | Select-Object fDisableCdm, fDisableClip, fDisablePNPRedir

fDisableCdm fDisableClip fDisablePNPRedir
----------- ------------ ----------------
          1            1                1
```

## Veelvoorkomende fouten

- Testen binnen een al geopende RDP-sessie; nieuwe omleidingsregels worden pas actief nadat de gebruiker zich volledig afmeldt en opnieuw aanmeldt.
- Klembord- en schijfomleiding blokkeren zonder een veilig alternatief te regelen (zoals een gecontroleerde staging-share) voor legitieme beheerbestanden.
- Alleen het lokale `.rdp`-bestand op de client aanpassen; een gebruiker kan die clientinstelling zelf wijzigen als de server-GPO ontbreekt.
- Vergeten om naast schijfomleiding ook Plug and Play-omleiding uit te schakelen, waardoor externe USB-opslag alsnog doorgegeven kan worden.

## Controle achteraf

Meld je af en start een nieuwe RDP-sessie naar `SRV-01`. Controleer met `gpresult` of de GPO is toegepast en verifieer in Verkenner of `\\tsclient` onbereikbaar is en plakken vanaf het lokale klembord niet werkt:

```powershell safe
gpresult /r /scope computer
Test-Path "\\tsclient\c"
```
---
id: windows-defender-uitsluitingen-beoordelen-risico-client
title: Windows Defender-uitsluitingen inventariseren en beoordelen op risico
category: windows
subcategory: Endpoint Beveiliging
description: Beschrijft hoe je Microsoft Defender Antivirus-uitsluitingen op Windows-clients uitleest, beoordeelt op misbruikrisico en onveilige uitzonderingen verwijdert.
kind: troubleshooting
platform: Windows 10/11, Windows Server 2022/2025
difficulty: gemiddeld
tech: [Microsoft Defender, PowerShell, Windows Security, Group Policy]
tags: [defender, windows defender, uitsluitingen, exclusions, antivirus, beveiliging, risico, malware, get-mppreference, powershell, hardening, client]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W1]
related: [windows-rdp-klembord-schijven-omleiding-beveiligen, event-viewer-get-winevent-wevtutil, gpupdate-gpresult, services-processen-beheren]
status: practice
errorcodes: []
source: Microsoft Learn - Configure and validate exclusions for Microsoft Defender Antivirus | https://learn.microsoft.com/en-us/defender-endpoint/configure-exclusions-microsoft-defender-antivirus | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze controle om op Windows-clients en -servers te inventariseren welke mappen, extensies of processen zijn uitgesloten van Microsoft Defender Antivirus. Aanvallers en te ruime tijdelijke workarounds gebruiken uitsluitingen vaak als blinde vlek waarin kwaadaardige scripts of executables ongemerkt kunnen draaien.

## Risicomatrix voor uitsluitingstypen

| Uitsluitingstype | Voorbeeld hoog risico (vermijden) | Aanvaardbaar alternatief (indien echt nodig) |
| :--- | :--- | :--- |
| `ExclusionPath` | `C:\`, `C:\Users`, `C:\Temp`, `%APPDATA%` | Alleen specifiek niet-beschrijfbaar pad onder `C:\Program Files\App\Data` |
| `ExclusionExtension` | `.exe`, `.dll`, `.ps1`, `.bat`, `.zip` | Alleen unieke, niet-uitvoerbare database-extensie met documentatie |
| `ExclusionProcess` | `powershell.exe`, `cmd.exe`, `explorer.exe` | Volledig pad naar gesigneerde applicatie-binary zonder wildcards |
| `ExclusionIpAddress` | Brede subnetten zoals `0.0.0.0/0` of `10.0.0.0/8` | Specifiek intern IP-adres van goedgekeurde beheerserver |

## Uitsluitingen uitlezen en opschonen met PowerShell

Lees met administratorrechten alle actieve uitsluitingen en controleer of lokale samenvoeging (`DisableLocalAdminMerge`) is geblokkeerd:

```powershell safe admin
Get-MpPreference | Select-Object ExclusionPath, ExclusionExtension, ExclusionProcess, ExclusionIpAddress, DisableLocalAdminMerge
```

Controleer in het Microsoft Defender-logboek (Event ID `5007`) wanneer en welke configuratiewijzigingen recent zijn doorgevoerd:

```powershell safe admin
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-Windows Defender/Operational'; Id=5007} -MaxEvents 10 | Select-Object TimeCreated, Message
```

Verwijder onnodige of gevaarlijke uitsluitingen direct en start aansluitend een snelle scan om eventueel verborgen bestanden op te sporen:

```powershell change admin
Remove-MpPreference -ExclusionPath "C:\Users\Public\Downloads"
Remove-MpPreference -ExclusionExtension ".ps1"
Start-MpScan -ScanType QuickScan
```

> [!VERIFIEER] Sinds recente Windows 11-updates kunnen niet-beheerders geen Defender-uitsluitingen meer uitlezen (PowerShell toont dan lege velden). Daarnaast blokkeert Tamper Protection of een Intune/GPO-beleid met `DisableLocalAdminMerge` lokale aanpassingen via `Remove-MpPreference`; verwijder de uitsluiting in dat geval centraal in Intune of Group Policy.

## Voorbeeld

Tijdens een beveiligingscontrole op werkstation `PC-014` (`contoso.local`, `10.20.10.42`) wordt een risicovolle pad- en extensie-uitsluiting aangetroffen en verwijderd:

```text output
PS C:\> Get-MpPreference | Select-Object ExclusionPath, ExclusionExtension, ExclusionProcess

ExclusionPath                ExclusionExtension ExclusionProcess
-------------                ------------------ ----------------
{C:\Users\Public\Downloads}  {.ps1}

PS C:\> Remove-MpPreference -ExclusionPath "C:\Users\Public\Downloads"
PS C:\> Remove-MpPreference -ExclusionExtension ".ps1"
PS C:\> Get-MpPreference | Select-Object ExclusionPath, ExclusionExtension

ExclusionPath ExclusionExtension
------------- ------------------
```

## Veelvoorkomende fouten

- Gebruikersmappen zoals `Downloads`, `Temp` of `C:\Users\Public` uitsluiten, waardoor elke gedownloade bijlage zonder scan kan worden uitgevoerd.
- Standaard systeemprocessen zoals `powershell.exe` of `mshta.exe` uitsluiten; malware misbruikt juist deze processen (Living off the Land).
- Vergeten te controleren via Event ID `5007` hoe een verdachte uitsluiting is ontstaan, waardoor een onderliggende besmetting onopgemerkt blijft.
- Een door de leverancier vereiste applicatie-uitsluiting zonder overleg verwijderen zonder eerst het incident- of wijzigingsdossier te raadplegen.

## Controle achteraf

Controleer na het opschonen dat de ongewenste uitsluitingen leeg zijn en dat realtime-beveiliging en handtekeningen actief en actueel zijn:

```powershell safe admin
Get-MpPreference | Select-Object ExclusionPath, ExclusionExtension, ExclusionProcess
Get-MpComputerStatus | Select-Object AMServiceEnabled, RealTimeProtectionEnabled, AntivirusSignatureLastUpdated
```
---
id: windows-update-wushowhide-driverupdate-blokkeren
title: Problematische driverupdate via Windows Update blokkeren
category: windows
subcategory: Updates en Stuurprogrammabeheer
description: Legt uit hoe je een defecte stuurprogramma-update via Windows Update terugdraait en gericht blokkeert met wushowhide, Group Policy of Apparaatbeheer.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows Update, wushowhide, Group Policy, PowerShell]
tags: [windows update, wushowhide, driverupdate, stuurprogramma, blokkeren, rollback, hardware-id, gpo, bsod, pnputil, troubleshooting, apparaatbeheer]
wp: [B1-K2-W2, B1-K3-W1, B1-K3-W2]
related: [wsrv-troubleshoot-sfc-dism-component-store, event-viewer-get-winevent-wevtutil, gpupdate-gpresult, windows-opstartproblemen-bcdedit-winre]
status: practice
errorcodes: []
source: Microsoft Learn - Manage device installations with Group Policy | https://learn.microsoft.com/en-us/windows/client-management/manage-device-installation-with-group-policy | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze troubleshooting-procedure wanneer Windows Update automatisch een nieuwer stuurprogramma (zoals voor Wi-Fi, video of audio) installeert dat stabiliteitsproblemen, zwarte schermen of BSOD's veroorzaakt. Je draait de defecte driver terug en voorkomt dat Windows Update dezelfde versie direct opnieuw aanbiedt.

## Methoden om driverupdates te blokkeren

| Methode | Reikwijdte | Geschikte editie | Wanneer kiezen |
| :--- | :--- | :--- | :--- |
| Rollback in Apparaatbeheer | Alleen dit apparaat | Alle Windows-edities | Eerste snelle herstelstap na een recente update |
| `wushowhide.diagcab` | Specifieke driverversie op 1 pc | Windows 10/11 Home en Pro | Losse client zonder domein-GPO of Intune |
| GPO Hardware-ID blokkeren | Alleen dit specifieke apparaatmodel | Windows 10/11 Pro/Enterprise | Beheerde omgeving waar alleen 1 driver vastgezet moet worden |
| GPO Geen drivers via Windows Update | Alle drivers op het systeem | Windows 10/11 Pro/Enterprise | Alleen als drivers via SCCM, Intune of leverancierstool komen |

## Stappenplan driver identificeren, terugdraaien en blokkeren

Achterhaal eerst het problematische apparaat, de huidige driverversie, het `.inf`-pakket en de Hardware-ID:

```powershell safe
Get-PnpDevice -Class Net | Select-Object Status, FriendlyName, InstanceId
Get-PnpDeviceProperty -InstanceId "PCI\VEN_8086&DEV_2725&SUBSYS_00248086&REV_1A\4&1A2B3C4D&0&00E0" -KeyName "DEVPKEY_Device_HardwareIds"
pnputil /enum-drivers
```

Draai in Apparaatbeheer (`devmgmt.msc`) de driver terug via Eigenschappen, tabblad Stuurprogramma, knop Vorig stuurprogramma. Als de defecte versie in de Driver Store blijft staan, verwijder het betreffende OEM-pakket dan gericht met `pnputil`:

```cmd change admin
pnputil /delete-driver oem42.inf /uninstall /force
```

Blokkeer daarna herinstallatie via Windows Update. Op een los werkstation gebruik je Microsofts troubleshooter `wushowhide.diagcab` (optie `Hide updates` en de betreffende driver aanvinken). In een beheerde omgeving gebruik je bij voorkeur een gerichte GPO op Hardware-ID:

```text safe
Pad in gpedit.msc of gpmc.msc:
Computer Configuration > Administrative Templates > System > Device Installation > Device Installation Restrictions
- Prevent installation of devices that match any of these device IDs: Enabled
- Klik op Show en voeg de exacte Hardware-ID toe (bijv. PCI\VEN_8086&DEV_2725&SUBSYS_00248086)
- Vink "Also apply to matching devices that are already installed" NIET aan
```

Pas het groepsbeleid direct toe:

```cmd change admin
gpupdate /force
```

> [!VERIFIEER] `wushowhide.diagcab` is een verouderd Microsoft-hulpprogramma dat op nieuwere Windows 11-versies (zoals 24H2 en hoger) niet meer officieel wordt doorontwikkeld en alleen de exacte aangeboden update-ID verbergt. Gebruik in zakelijke omgevingen bij voorkeur Group Policy, WSUS of Windows Update for Business Driver Management (Intune).

## Voorbeeld

Op laptop `LT-022` (`contoso.local`, `10.20.10.55`) veroorzaakt Intel Wi-Fi-driver `oem42.inf` verbindingsuitval. De Hardware-ID wordt uitgelezen en het defecte pakket verwijderd:

```text output
PS C:\> Get-PnpDeviceProperty -InstanceId "PCI\VEN_8086&DEV_2725&SUBSYS_00248086&REV_1A\4&1A2B3C4D&0&00E0" -KeyName "DEVPKEY_Device_HardwareIds"

Data
----
{PCI\VEN_8086&DEV_2725&SUBSYS_00248086&REV_1A, PCI\VEN_8086&DEV_2725&SUBSYS_00248086}

C:\Windows\System32> pnputil /delete-driver oem42.inf /uninstall /force
Microsoft PnP Utility

Driver package uninstalled.
Driver package deleted successfully.
```

## Veelvoorkomende fouten

- Alle driverupdates systeembreed blokkeren terwijl slechts een specifiek apparaat problemen geeft, waardoor belangrijke beveiligings- en firmware-updates uitblijven.
- De optie `Also apply to matching devices that are already installed` aanvinken bij de Hardware-ID-GPO, waardoor het werkende apparaat zelf wordt uitgeschakeld.
- `wushowhide.diagcab` downloaden van onbetrouwbare websites in plaats van een gecontroleerde interne beheermap of officiele bron.
- Vergeten om een tijdelijke blokkade te documenteren in het ticketsysteem, zodat een latere gerepareerde driverversie nooit meer wordt getest of vrijgegeven.

## Controle achteraf

Controleer na een herstart en een handmatige Windows Update-controle of de stabiele driverversie actief blijft en het geblokkeerde pakket niet opnieuw is geinstalleerd:

```powershell safe
Get-CimInstance Win32_PnPSignedDriver | Where-Object { $_.DeviceName -like "*Wi-Fi*" } | Select-Object DeviceName, DriverVersion, DriverDate, InfName
```
