---
id: windows-wmi-repository-controleren-winmgmt
title: WMI-repository controleren en herstellen met winmgmt
category: windows
subcategory: Systeembeheer & Herstel
description: Controleer en herstel een beschadigde Windows Management Instrumentation (WMI) repository met het hulpprogramma winmgmt en PowerShell.
kind: troubleshooting
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gevorderd
tech: [WMI, CIM, winmgmt, PowerShell]
tags: [wmi, winmgmt, verifyrepository, salvagerepository, resetrepository, cim, repository, corruptie, systeembeheer, troubleshooting, windows-service]
wp: [B1-K2-W2, P2-K1-W2]
related: [services-processen-beheren, event-viewer-get-winevent-wevtutil, wsrv-troubleshoot-sfc-dism-component-store, cmd-basiscommandos-naslag]
status: practice
errorcodes: []
source: Microsoft Learn - WMI Troubleshooting | https://learn.microsoft.com/en-us/windows/win32/wmisdk/wmi-troubleshooting | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Management Instrumentation (WMI) levert systeemgegevens aan PowerShell, monitoringagents, Group Policy WMI-filters en beheertools. Wanneer WMI-query's mislukken, monitoring wegvalt of beheerconsoles foutmeldingen tonen, controleer en herstel je de WMI-repository met `winmgmt`.

## Overzicht van winmgmt-opties

| Parameter | Werking | Risiconiveau |
| :--- | :--- | :--- |
| `/verifyrepository` | Controleert de consistentie van de WMI-repository zonder wijzigingen aan te brengen | Veilig (alleen-lezen) |
| `/backup <pad>` | Maakt een handmatige back-up van de huidige repository in een bestand | Veilig |
| `/restore <pad> <modus>` | Herstelt een eerder gemaakte back-up van de repository | Hoog (stopt WMI tijdelijk) |
| `/salvagerepository` | Controleert en probeert inconsistente onderdelen te herstellen uit MOF-bestanden | Gemiddeld |
| `/resetrepository` | Bouwt de volledige repository opnieuw op vanaf de standaard Windows-basis | Hoog (laatste redmiddel) |

> [!VERIFIEER] Het uitvoeren van `winmgmt /resetrepository` kan eigen WMI-namespaces van derden (zoals monitoringagents, SCCM/MECM of antivirussoftware) verwijderen. Controleer per Windows-versie en geïnstalleerde software of MOF-bestanden opnieuw gecompileerd moeten worden met `mofcomp`.

## Stappenplan controleren en herstellen

Werk altijd van licht naar zwaar. Voer eerst een controle en back-up uit voordat je een herstelactie start.

```cmd safe
winmgmt /verifyrepository
```

Maak een back-up van de repository en probeer daarna een zacht herstel met `/salvagerepository`:

```cmd change admin
mkdir C:\Backup\WMI
winmgmt /backup C:\Backup\WMI\wmi-backup.rec
winmgmt /salvagerepository
```

Als `/salvagerepository` geen oplossing biedt en WMI-query's blijven falen, controleer je eerst de status van de service `Winmgmt` en voer je alleen in uiterste nood een reset uit:

```powershell change admin
Stop-Service -Name Winmgmt -Force
winmgmt /resetrepository
Start-Service -Name Winmgmt
```

## Voorbeeld

Op server `SRV-01` binnen domein `contoso.local` (`10.20.10.5`) meldt de monitoringagent dat CIM-query's vastlopen. De beheerder controleert en herstelt de repository:

```text output
C:\Windows\System32>winmgmt /verifyrepository
WMI repository is inconsistent

C:\Windows\System32>winmgmt /backup C:\Backup\WMI\SRV-01-wmi.rec
WMI repository backup succeeded

C:\Windows\System32>winmgmt /salvagerepository
WMI repository has been salvaged

C:\Windows\System32>winmgmt /verifyrepository
WMI repository is consistent
```

## Veelvoorkomende fouten

- **Direct `/resetrepository` gebruiken:** Hierdoor verdwijnen vaak namespaces van beheersoftware zoals monitoringagents of Endpoint Manager. Gebruik altijd eerst `/verifyrepository` en `/salvagerepository`.
- **De map `C:\Windows\System32\wbem\Repository` handmatig verwijderen:** Dit wordt afgeraden door Microsoft en veroorzaakt vaak blijvende schade aan geregistreerde WMI-providers.
- **Zonder administratorrechten uitvoeren:** Zonder verhoogde opdrachtprompt geeft `winmgmt` een toegangsweigering terug.
- **Afhankelijke services negeren:** Services zoals `iphlpsvc` en `SecurityCenter` zijn afhankelijk van `Winmgmt`. Forceer een herstart van `Winmgmt` daarom bij voorkeur buiten piekuren.

## Controle achteraf

Verifieer na herstel zowel de repository-consistentie als een daadwerkelijke CIM-query en controleer het logboek op recente WMI-fouten:

```powershell safe
winmgmt /verifyrepository
Get-CimInstance -ClassName Win32_OperatingSystem | Select-Object CSName, Caption, LastBootUpTime
Get-WinEvent -LogName 'Microsoft-Windows-WMI-Activity/Operational' -MaxEvents 10
```
---
id: windows-dism-offline-image-drivers-toevoegen
title: Stuurprogramma's integreren in een offline Windows-image met DISM
category: windows
subcategory: Deployment & Imaging
description: Voeg netwerk-, opslag- en chipsetdrivers toe aan een gemounte WIM-image met DISM of PowerShell voor probleemloze OS-deployment.
kind: procedure
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gevorderd
tech: [DISM, WIM, Windows ADK, PowerShell]
tags: [dism, wim, offline-image, drivers, stuurprogrammas, mount-wim, add-driver, unmount, commit, deployment, winpe, imaging]
wp: [B1-K1-W2, B1-K1-W3, P2-K1-W1]
related: [wsrv-troubleshoot-sfc-dism-component-store, windows-opstartproblemen-bcdedit-winre, windows-diskpart-schijfbeheer, cmd-basiscommandos-naslag]
status: official
errorcodes: []
source: Microsoft Learn - Add and Remove Drivers to an Offline Windows Image | https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/add-and-remove-drivers-to-an-offline-windows-image | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het uitrollen van Windows op nieuwe hardware ontbreken vaak specifieke netwerk- (NIC) of opslagdrivers (NVMe/RAID) in de standaard `boot.wim` of `install.wim`. Met DISM (Deployment Image Servicing and Management) integreer je uitgepakte `.inf`-stuurprogramma's vooraf in een offline image.

## Overzicht van DISM-parameters

| Parameter | Functie | Toepassing |
| :--- | :--- | :--- |
| `/Get-WimInfo` | Toont indexnummers en edities binnen een `.wim`-bestand | Bepaal de juiste index (bijv. Pro of Enterprise) |
| `/Mount-Wim` | Koppelt een specifieke image-index aan een lege lokale map | Vereist voor offline aanpassingen |
| `/Add-Driver` | Integreert een enkel `.inf`-bestand of een hele map met drivers | Gebruik `/Recurse` voor submappen |
| `/ForceUnsigned` | Staat het toevoegen van niet-ondertekende drivers toe | Alleen gebruiken in testomgevingen |
| `/Unmount-Wim /Commit` | Slaat alle wijzigingen op en ontkoppelt de mountmap | Definitief vastleggen van drivers |
| `/Unmount-Wim /Discard` | Ontkoppelt de map en gooit wijzigingen weg | Terugdraaien bij fouten |

> [!VERIFIEER] Op 64-bits Windows-versies met Driver Signature Enforcement en Secure Boot worden niet-ondertekende stuurprogramma's die met `/ForceUnsigned` zijn toegevoegd bij het opstarten doorgaans geweigerd. Controleer per leverancier of WHQL-ondertekende `.inf`-pakketten beschikbaar zijn.

## Stappenplan met DISM

Controleer eerst welke indexnummers in het WIM-bestand aanwezig zijn:

```cmd safe
dism /Get-WimInfo /WimFile:C:\Images\install.wim
```

Maak een lege mountmap aan, koppel de gewenste index, voeg alle drivers recursief toe en sla het resultaat op:

```cmd change admin
mkdir C:\Mount
dism /Mount-Wim /WimFile:C:\Images\install.wim /Index:1 /MountDir:C:\Mount
dism /Image:C:\Mount /Add-Driver /Driver:C:\Drivers\HP-ProBook /Recurse
dism /Unmount-Wim /MountDir:C:\Mount /Commit
```

Hetzelfde proces in PowerShell met de ingebouwde DISM-module:

```powershell change admin
Mount-WindowsImage -ImagePath 'C:\Images\install.wim' -Index 1 -Path 'C:\Mount'
Add-WindowsDriver -Path 'C:\Mount' -Driver 'C:\Drivers\HP-ProBook' -Recurse
Dismount-WindowsImage -Path 'C:\Mount' -Save
```

## Voorbeeld

Op deploymentserver `SRV-MDT01` (`10.20.10.5`) voegt een beheerder opslag- en netwerkdrivers toe aan `install.wim` voor nieuwe laptops van `contoso.local`:

```text output
C:\Windows\System32>dism /Image:C:\Mount /Add-Driver /Driver:C:\Drivers\NIC-NVMe /Recurse

Deployment Image Servicing and Management tool
Version: 10.0.20348.2400

Image Version: 10.0.22631.3880

Searching for driver packages to install...
Found 2 driver package(s) to install.
Installing 1 of 2 - C:\Drivers\NIC-NVMe\e1d68x64.inf: The driver package was successfully installed.
Installing 2 of 2 - C:\Drivers\NIC-NVMe\iaStorVD.inf: The driver package was successfully installed.
The operation completed successfully.
```

## Veelvoorkomende fouten

- **Uitvoerbare `.exe`-installers in de drivermap plaatsen:** DISM verwerkt uitsluitend uitgepakte `.inf`-bestanden (met bijbehorende `.sys`- en `.cat`-bestanden). Pak driverpakketten van fabrikanten eerst uit.
- **Mountmap open laten in Verkenner of opdrachtprompt:** Als een venster of antivirusscanner de map `C:\Mount` vergrendelt, mislukt `/Unmount-Wim /Commit` met foutcode `0xc1420117`. Sluit eerst alle vensters en gebruik zo nodig `dism /Cleanup-Wim`.
- **Verkeerde architectuur injecteren:** Voeg geen x86- of ARM64-drivers toe aan een x64-image; DISM slaat ze over of veroorzaakt opstartproblemen.
- **Alleen `install.wim` bijwerken bij PXE/WinPE-boot:** Als de schijf of netwerkkaart al in WinPE niet wordt herkend, moeten de drivers ook in `boot.wim` (index 2 voor Windows Setup) worden geïntegreerd.

## Controle achteraf

Controleer voordat je de image ontkoppelt (of na opnieuw mounten) of alle toegevoegde third-party drivers daadwerkelijk in de image staan en of er geen achtergebleven mounts zijn:

```cmd safe
dism /Image:C:\Mount /Get-Drivers
dism /Get-MountedWimInfo
```
---
id: windows-kiosk-enkele-app-toewijzen-client
title: Kioskmodus met een enkele app instellen op een Windows-client
category: windows
subcategory: Clientbeheer
description: Configureer Assigned Access op een Windows-werkstation zodat een lokaal account uitsluitend een enkele toegewezen app zoals Microsoft Edge kan gebruiken.
kind: procedure
platform: Windows 10/11 Pro, Enterprise en Education
difficulty: gemiddeld
tech: [Assigned Access, Windows Kiosk, PowerShell, Microsoft Edge]
tags: [kiosk, assigned-access, single-app, clientbeheer, powershell, microsoft-edge, uwp, vergrendeling, balie-pc, windows-11, kioskmodus]
wp: [B1-K1-W2, B1-K1-W3, B1-K3-W1]
related: [gpupdate-gpresult, ntfs-rechten-icacls, services-processen-beheren, windows-virtuele-bureaubladen-vensterbeheer-sneltoetsen]
status: official
errorcodes: []
source: Microsoft Learn - Set up a single-app kiosk on Windows | https://learn.microsoft.com/en-us/windows/configuration/assigned-access/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met de kioskmodus (Assigned Access) vergrendel je een Windows-client voor een specifiek lokaal gebruikersaccount tot precies één applicatie, bijvoorbeeld voor een ontvangstbalie, bezoekersregistratie of digitaal mededelingenbord. De gebruiker kan het bureaublad, Instellingen en andere programma's niet openen.

## Beheermethoden in overzicht

| Methode | Geschikt voor | Ondersteuning |
| :--- | :--- | :--- |
| Instellingen-app (Accounts > Andere gebruikers > Kiosk) | Enkele losse pc handmatig inrichten | Single-app UWP en Microsoft Edge |
| PowerShell (`Set-AssignedAccess`) | Herhaalbare inrichting en scripting | Single-app UWP en Microsoft Edge |
| Provisioning Package (WCD) | Meerdere werkstations zonder MDM | Single-app en multi-app |
| Microsoft Intune / MDM-profiel | Centraal beheer op schaal | Single-app, multi-app en Shell Launcher |

> [!VERIFIEER] Assigned Access is beschikbaar vanaf Windows 10/11 Pro, Enterprise en Education (niet in Home). Voor klassieke Win32-desktopapplicaties in single-app modus volstaat `Set-AssignedAccess` doorgaans niet; daarvoor zijn Shell Launcher (Enterprise/Education) of een multi-app Assigned Access XML-configuratie nodig.

## Stappenplan met PowerShell

Maak eerst een lokaal standaardaccount aan (geen administrator) en zoek het exacte `AppUserModelId` (AUMID) van de gewenste app op:

```powershell change admin
$Wachtwoord = ConvertTo-SecureString 'WelkomKiosk!2026' -AsPlainText -Force
New-LocalUser -Name 'KioskGebruiker' -Password $Wachtwoord -PasswordNeverExpires
Add-LocalGroupMember -Group 'Users' -Member 'KioskGebruiker'
```

Zoek de app-ID op en koppel het account via `Set-AssignedAccess`:

```powershell safe
Get-StartApps | Where-Object { $_.Name -like '*Edge*' }
```

```powershell change admin
Set-AssignedAccess -AppName 'Microsoft.MicrosoftEdge.Stable_8wekyb3d8bbwe!App' -UserName 'KioskGebruiker'
```

Wil je de kioskconfiguratie later weer opheffen op het werkstation, voer dan uit:

```powershell change admin
Clear-AssignedAccess
```

## Voorbeeld

Op balie-pc `KIOSK-01` bij `contoso.local` (`10.20.10.25`) richt de beheerder het account `KioskGebruiker` in met Microsoft Edge en verifieert direct de actieve Assigned Access-koppeling:

```text output
PS C:\Windows\System32> Get-StartApps | Where-Object { $_.Name -like '*Edge*' }

Name           AppID
----           -----
Microsoft Edge MSEdge

PS C:\Windows\System32> Set-AssignedAccess -AppUserModelId 'Microsoft.MicrosoftEdge.Stable_8wekyb3d8bbwe!App' -UserName 'KioskGebruiker'
PS C:\Windows\System32> Get-AssignedAccess

AppUserModelId : Microsoft.MicrosoftEdge.Stable_8wekyb3d8bbwe!App
UserSID        : S-1-5-21-3891042211-1182940021-4092817712-1004
```

## Veelvoorkomende fouten

- **Een administratoraccount koppelen aan Assigned Access:** Kioskmodus vereist een standaardgebruiker. Een lokaal administratoraccount kan niet veilig als kioskaccount worden ingesteld.
- **App niet geïnstalleerd voor het kioskaccount:** Een UWP-app moet voor het doelaccount beschikbaar (provisioned) zijn; meld het kioskaccount zo nodig eerst één keer aan of installeer het pakket systeemwijd.
- **Geen apart beheeraccount of herstelpad voorzien:** Zorg altijd voor een lokaal beheeraccount met sterk wachtwoord en test het uitloggen via `Ctrl + Alt + Del` om te voorkomen dat je jezelf buitensluit.
- **Automatisch vergrendelen en schermbeveiliging vergeten:** Zonder aangepast energiebeheer gaat een informatiezuil na enkele minuten in slaapstand of op het vergrendelscherm.

## Controle achteraf

Controleer de opgeslagen kioskconfiguratie met PowerShell, herstart het werkstation en meld aan met `KioskGebruiker` om te testen dat uitsluitend de toegewezen app start:

```powershell safe
Get-AssignedAccess
Get-LocalUser -Name 'KioskGebruiker' | Select-Object Name, Enabled, PasswordRequired
```
---
id: windows-virtuele-bureaubladen-vensterbeheer-sneltoetsen
title: Virtuele bureaubladen en vensterbeheer met Windows-sneltoetsen
category: windows
subcategory: Gebruik & Productiviteit
description: Werk gestructureerd met meerdere virtuele bureaubladen, Snap Layouts en sneltoetsen voor efficiënt vensterbeheer op Windows 10 en 11.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows Desktop, Snap Layouts, Task View, Virtual Desktops]
tags: [sneltoetsen, shortcuts, virtuele-bureaubladen, virtual-desktops, snap-assist, snap-layouts, vensterbeheer, task-view, windows-11, productiviteit]
wp: [B1-K1-W1, B1-K2-W1]
related: [windows-kiosk-enkele-app-toewijzen-client, cmd-basiscommandos-naslag, services-processen-beheren, event-viewer-get-winevent-wevtutil]
status: general
errorcodes: []
source: Microsoft Support - Keyboard shortcuts in Windows | https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens beheer- en supportwerkzaamheden heb je vaak tegelijk terminals, Remote Desktop-sessies, documentatie en monitoring open. Met virtuele bureaubladen en Snap-sneltoetsen scheid je taken per werkruimte en plaats je vensters razendsnel naast elkaar zonder muis.

## Overzicht van sneltoetsen

| Sneltoets | Categorie | Werking |
| :--- | :--- | :--- |
| `Win + Tab` | Virtuele bureaubladen | Opent Taakweergave (Task View) om vensters naar andere bureaubladen te slepen |
| `Win + Ctrl + D` | Virtuele bureaubladen | Maakt direct een nieuw virtueel bureaublad aan |
| `Win + Ctrl + Pijl-links / rechts` | Virtuele bureaubladen | Schakelt tussen actieve virtuele bureaubladen |
| `Win + Ctrl + F4` | Virtuele bureaubladen | Sluit het huidige virtuele bureaublad (vensters verhuizen naar het vorige) |
| `Win + Pijl-links / rechts` | Vensterbeheer (Snap) | Plaatst het actieve venster op de linker- of rechterhelft van het scherm |
| `Win + Pijl-omhoog / omlaag` | Vensterbeheer (Snap) | Maximaliseert, zet in kwadrant of minimaliseert het actieve venster |
| `Win + Z` | Vensterbeheer (Snap) | Opent het Snap Layouts-rastermenu voor snelle indeling (Windows 11) |
| `Win + Shift + Pijl-links / rechts` | Meerdere schermen | Verplaatst het actieve venster direct naar een andere monitor |
| `Win + D` | Bureaublad | Toont of verbergt direct het bureaublad |

> [!VERIFIEER] De sneltoets `Win + Z` voor Snap Layouts en het hernoemen of geven van een eigen achtergrond per virtueel bureaublad zijn specifiek voor Windows 11. Op Windows 10 werken de basis-Snap-toetsen en virtuele bureaubladen wel, maar zonder Snap Layouts-menu.

## Snap- en bureaubladinstellingen controleren via PowerShell

Op beheerde werkstations kan Snap Assist of vensterindeling door beleid zijn uitgeschakeld. Controleer de huidige gebruikersinstellingen in het register:

```powershell safe
Get-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'WindowArrangementActive'
Get-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' -Name 'SnapAssist', 'EnableSnapBar' -ErrorAction SilentlyContinue
```

Om Snap-vensterbeheer voor de huidige gebruiker in te schakelen (waarde `1` is actief):

```powershell change
Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'WindowArrangementActive' -Value '1'
Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' -Name 'SnapAssist' -Value 1
```

## Voorbeeld

Op beheerwerkstation `ADM-PC01` (`contoso.local`) verdeelt een systeembeheerder het werk over drie bureaubladen: Bureaublad 1 voor ticketing en e-mail, Bureaublad 2 voor SSH/PowerShell richting `SRV-01` (`10.20.10.5`) en Bureaublad 3 voor monitoring. Met PowerShell controleert de beheerder of Snap actief staat:

```text output
PS C:\Users\beheerder> Get-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'WindowArrangementActive'

WindowArrangementActive : 1
PSPath                  : Microsoft.PowerShell.Core\Registry::HKEY_CURRENT_USER\Control Panel\Desktop
PSParentPath            : Microsoft.PowerShell.Core\Registry::HKEY_CURRENT_USER\Control Panel
PSChildName             : Desktop
PSDrive                 : HKCU
PSProvider              : Microsoft.PowerShell.Core\Registry
```

## Veelvoorkomende fouten

- **Sneltoetsen in een Remote Desktop-sessie werken op de lokale pc:** Standaard vangt de lokale Windows-pc `Win`-combinaties op zolang RDP niet op volledig scherm draait. Pas in `mstsc` onder *Lokale bronnen > Toetsenbord* aan waar Windows-toetscombinaties worden toegepast.
- **Denken dat `Win + Ctrl + F4` programma's afsluit:** Het sluiten van een virtueel bureaublad sluit de geopende vensters niet; ze worden verplaatst naar het overgebleven bureaublad links ervan.
- **Snap werkt niet op oudere applicaties:** Sommige applicaties met een vaste venstergrootte ondersteunen geen Snap Layouts en kunnen alleen handmatig worden verplaatst.
- **Wijziging in `WindowArrangementActive` niet direct zichtbaar:** Na aanpassing via het register moet je eerst afmelden en opnieuw aanmelden (of `explorer.exe` herstarten) voordat het effect merkbaar is.

## Controle achteraf

Test de werking direct met het toetsenbord (`Win + Ctrl + D` om een bureaublad aan te maken, `Win + Pijl-links` om een venster vast te klikken en `Win + Ctrl + F4` om het testbureaublad weer te sluiten) en verifieer de instelling in Windows:

```powershell safe
Start-Process 'ms-settings:multitasking'
```
---
id: windows-opslag-ntfs-compressie-alternatieve-datastreams
title: NTFS-compressie en Alternate Data Streams (ADS) beheren
category: windows
subcategory: Opslag & Bestandssystemen
description: Bespaar schijfruimte met NTFS-compressie via compact en inspecteer of verwijder verborgen Alternate Data Streams zoals Zone.Identifier.
kind: command
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [NTFS, compact, PowerShell, Alternate Data Streams]
tags: [ntfs, compressie, compact, ads, alternate-data-streams, zone-identifier, unblock-file, opslag, security, forensics, powershell]
wp: [B1-K2-W2, B1-K3-W1, P2-K1-W2]
related: [ntfs-rechten-icacls, windows-diskpart-schijfbeheer, windows-bitlocker-schijfversleuteling, cmd-basiscommandos-naslag]
status: official
errorcodes: []
source: Microsoft Learn - compact command reference | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/compact | unverified | niet live gecontroleerd (2026-12)
---

## Doel

NTFS ondersteunt transparante bestandscompressie en Alternate Data Streams (ADS). Met NTFS-compressie bespaar je opslagruimte op mappen met tekst- en logbestanden zonder applicaties aan te passen. Met ADS-commando's controleer je verborgen metadata-streams zoals `Zone.Identifier` (Mark of the Web) die gedownloade scripts kunnen blokkeren of bij incidentonderzoek relevant zijn.

## Overzicht van commando's

| Commando | Onderdeel | Werking |
| :--- | :--- | :--- |
| `compact /q <pad>` | NTFS-compressie | Toont de huidige compressiestatus en compressieratio |
| `compact /c /s:<map>` | NTFS-compressie | Comprimeert een map inclusief alle submappen en bestanden |
| `compact /u /s:<map>` | NTFS-compressie | Decomprimeert een map en verwijdert de compressievlag |
| `dir /r` | ADS (CMD) | Toont bestanden inclusief alle gekoppelde Alternate Data Streams |
| `Get-Item -Path <pad> -Stream *` | ADS (PowerShell) | Somt alle datastreams van een bestand op (inclusief `:$DATA`) |
| `Unblock-File -Path <pad>` | ADS (PowerShell) | Verwijdert de `Zone.Identifier`-stream van een gedownload bestand |

> [!VERIFIEER] De optie `compact /c /exe:lzx` biedt sterkere compressie voor alleen-lezen systeembestanden en uitvoerbare bestanden vanaf Windows 10/Server 2016, maar wordt ongedaan gemaakt zodra het bestand wordt gewijzigd. Gebruik voor groeiende logmappen de standaard NTFS-compressie (`compact /c`).

## NTFS-compressie toepassen

Comprimeer een logmap inclusief submappen en negeer bestanden die tijdelijk in gebruik zijn (`/i`):

```cmd change admin
compact /c /s:D:\Logs\IIS /i
```

Schakel compressie later weer uit op dezelfde map:

```cmd change admin
compact /u /s:D:\Logs\IIS /i
```

## Alternate Data Streams inspecteren en opschonen

Controleer welke extra datastreams aan een gedownload beheerscript hangen en lees de `Zone.Identifier`-stream uit:

```powershell safe
Get-Item -Path 'C:\Scripts\deploy-srv01.ps1' -Stream *
Get-Content -Path 'C:\Scripts\deploy-srv01.ps1' -Stream 'Zone.Identifier'
```

Als het script afkomstig is van een vertrouwde bron, verwijder je de Mark of the Web-stream veilig met `Unblock-File`:

```powershell change
Unblock-File -Path 'C:\Scripts\deploy-srv01.ps1'
```

## Voorbeeld

Op server `SRV-01` (`10.20.10.5`, domein `contoso.local`) comprimeert de beheerder oude webserverlogs en inspecteert een geblokkeerd PowerShell-script:

```text output
C:\Windows\System32>compact /q D:\Logs\IIS\*

 Listing D:\Logs\IIS\
 New files added to this directory will be compressed.

  52428800 :   9437184 = 5.6 to 1 C u_ex261201.log
  41943040 :   7340032 = 5.7 to 1 C u_ex261202.log

Of 2 files within 1 directories
2 are compressed and 0 are not compressed.
94.371.840 total bytes of data are stored in 16.777.216 bytes.
The compression ratio is 5.6 to 1.

PS C:\Scripts> Get-Item -Path '.\deploy-srv01.ps1' -Stream * | Select-Object Stream, Length

Stream          Length
------          ------
:$DATA            4812
Zone.Identifier     26
```

## Veelvoorkomende fouten

- **NTFS-compressie combineren met EFS-versleuteling:** Een bestand kan op NTFS niet tegelijk gecomprimeerd en met EFS versleuteld zijn; het inschakelen van de ene optie schakelt de andere uit.
- **Al gecomprimeerde bestanden comprimeren:** Op mappen met `.zip`-, `.jpg`-, `.mp4`- of `.vhdx`-bestanden levert NTFS-compressie nauwelijks ruimtewinst op, terwijl het wel extra CPU-belasting geeft.
- **ADS vergeten bij bestandsverplaatsing naar FAT32/exFAT:** Alternate Data Streams bestaan alleen op NTFS en ReFS (gedeeltelijk); bij kopiëren naar een FAT32- of exFAT-USB-stick gaan extra streams verloren.
- **Blindelings `Unblock-File` uitvoeren op onbekende bestanden:** De `Zone.Identifier`-stream beschermt tegen onbedoelde uitvoering van internetbestanden. Verifieer altijd eerst de herkomst en integriteit van een script voordat je het deblokkeert.

## Controle achteraf

Controleer na het comprimeren de behaalde besparing met `compact /q` en verifieer na `Unblock-File` dat uitsluitend de hoofdstream `:$DATA` overblijft:

```powershell safe
compact /q D:\Logs\IIS
Get-Item -Path 'C:\Scripts\deploy-srv01.ps1' -Stream * | Select-Object Stream, Length
```
