---
id: windows-schijfbeheer-diskmgmt-stationsletters
title: Schijfbeheer (diskmgmt.msc) en stationsletters beheren
category: windows
subcategory: Opslagbeheer
description: Schijven initialiseren, partities aanmaken, verkleinen of uitbreiden en stationsletters of koppelpunten beheren met Schijfbeheer en PowerShell.
kind: procedure
platform: Windows 10/11 en Windows Server
difficulty: beginner
tech: [Windows, Disk Management, NTFS, GPT, PowerShell]
tags: [schijfbeheer, diskmgmt, stationsletter, drive letter, partitie, volume, gpt, mbr, koppelpunt, mount point, uitbreiden, verkleinen]
wp: [B1-K1-W1, B1-K1-W2]
related: [windows-diskpart-schijfbeheer, windows-bitlocker-schijfversleuteling, ntfs-rechten-icacls, windows-storage-sense-profielen-opruimen]
status: practice
errorcodes: []
source: Microsoft Learn - Disk Management overview | https://learn.microsoft.com/en-us/windows-server/storage/disk-management/overview-of-disk-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Schijfbeheer (`diskmgmt.msc`) of de PowerShell-module `Storage` wanneer je op een Windows-werkstation of server een nieuwe schijf wilt initialiseren, volumes wilt partitioneren of formatteren, bestaande partities wilt verkleinen of uitbreiden, of een conflicterende stationsletter wilt aanpassen.

## Kernconcepten en veelgebruikte acties

Een nieuwe fysieke of virtuele schijf is in Windows eerst **Offline** of **Niet-geïnitialiseerd**. Pas na initialisatie met een partitiestijl (bij voorkeur **GPT**) kun je volumes aanmaken en formatteren met een bestandssysteem zoals **NTFS** of **ReFS**.

| Actie in Schijfbeheer | Wanneer toepassen | Belangrijke voorwaarde |
| --- | --- | --- |
| Schijf initialiseren (GPT/MBR) | Nieuwe, lege schijf in gebruik nemen | Kies GPT voor UEFI en schijven groter dan 2 TB |
| Nieuw eenvoudig volume | Vrije ruimte indelen en formatteren | Vereist niet-toegewezen ruimte op de schijf |
| Volume verkleinen | Vrije ruimte vrijmaken voor een extra partitie | Begrensd door niet-verplaatsbare systeembestanden |
| Volume uitbreiden | Bestaand volume vergroten na schijfuitbreiding | Niet-toegewezen ruimte moet direct rechts grenzen |
| Stationsletter en paden wijzigen | Conflicten oplossen of vaste letter toewijzen | Geen open programma's of services op dat pad |

> [!VERIFIEER] In Windows 11 kun je basisbeheer van schijven en volumes ook uitvoeren via **Instellingen > Systeem > Opslag > Geavanceerde opslaginstellingen > Schijven en volumes**. Exacte menunamen verschillen per Windows-build.

## Stappen en commando's

Open Schijfbeheer als beheerder via `Win + R` met `diskmgmt.msc`, of voer dezelfde handelingen reproduceerbaar uit in een verhoogde PowerShell-sessie.

```powershell safe
# Alle fysieke schijven en huidige partities met stationsletters bekijken
Get-Disk | Select-Object Number, FriendlyName, PartitionStyle, OperationalStatus, Size
Get-Partition | Where-Object DriveLetter | Select-Object DiskNumber, PartitionNumber, DriveLetter, Size
```

```powershell change admin
# Nieuwe schijf 1 initialiseren als GPT, volledig toewijzen aan D: en formatteren als NTFS
Initialize-Disk -Number 1 -PartitionStyle GPT
New-Partition -DiskNumber 1 -UseMaximumSize -DriveLetter D |
    Format-Volume -FileSystem NTFS -NewFileSystemLabel "Data" -Confirm:$false

# Stationsletter wijzigen van E: naar M: (bijvoorbeeld bij conflict met netwerkstation)
Set-Partition -DriveLetter E -NewDriveLetter M
```

Als alle stationsletters bezet zijn of je een extra schijf onder een bestaande map wilt hangen, gebruik je een **koppelpunt** (mount point), bijvoorbeeld `C:\Data\Archief`. De doelmap moet leeg zijn en op een NTFS-volume staan.

## Voorbeeld

Op werkstation `WS-01.contoso.local` (`10.20.10.15`) is een tweede SSD van 500 GB toegevoegd en als `D:` ingericht voor lokale projectdata.

```text output
PS C:\Windows\system32> Get-Disk | Select-Object Number, FriendlyName, PartitionStyle, OperationalStatus

Number FriendlyName            PartitionStyle OperationalStatus
------ ------------            -------------- -----------------
     0 NVMe Samsung SSD 980    GPT            Online
     1 NVMe Crucial P3 500GB   GPT            Online

PS C:\Windows\system32> Get-Volume -DriveLetter C, D | Select-Object DriveLetter, FileSystemLabel, FileSystem, SizeRemaining, Size

DriveLetter FileSystemLabel FileSystem SizeRemaining         Size
----------- --------------- ---------- -------------         ----
C           Windows         NTFS        124851290112 254987632640
D           Data            NTFS        499712344064 500091023360
```

## Veelvoorkomende fouten

- **Uitbreiden is uitgegrijsd**: Tussen het te vergroten volume (vaak `C:`) en de niet-toegewezen ruimte staat een kleine herstelpartitie. Schijfbeheer kan partities niet verplaatsen; verplaats of herconfigureer de herstelpartitie eerst met `reagentc` en `diskpart`.
- **Stationsletter wijzigen van een systeem- of programmavolume**: Het wijzigen van de letter waarop applicaties, pagefile of services draaien breekt snelkoppelingen en services. Controleer eerst lopende processen en geplande taken.
- **Per ongeluk MBR kiezen bij een grote schijf**: MBR ondersteunt maximaal 2 TB en vier primaire partities; de resterende ruimte blijft onbruikbaar totdat de schijf opnieuw wordt geconverteerd naar GPT.
- **Verwarring met netwerkstations**: Een netwerkmap (`G:`) is per gebruiker gekoppeld en verschijnt niet in `diskmgmt.msc`, maar kan wel botsen met een lokale USB-schijf of partitie.

## Controle achteraf

Controleer na het aanmaken of wijzigen van een volume of het bestandssysteem gezond is (`Healthy`), de juiste stationsletter is gekoppeld en je schrijfrechten hebt.

```powershell safe
# Status van alle volumes controleren en testen of D: bereikbaar is
Get-Volume | Select-Object DriveLetter, FileSystemLabel, FileSystem, HealthStatus, OperationalStatus
Test-Path -Path "D:\"
```
---
id: windows-vss-vorige-versies-schaduwkopieen-client
title: VSS, Vorige versies en schaduwkopieën op Windows-clients
category: windows
subcategory: Herstel en back-up
description: Schaduwkopieën via Volume Shadow Copy Service (VSS) en Systeembeveiliging inzetten om vorige versies van bestanden en mappen op Windows-clients te herstellen.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, VSS, System Protection, NTFS, vssadmin]
tags: [vss, schaduwkopie, shadow copy, vorige versies, previous versions, vssadmin, systeembeveiliging, herstelpunt, herstel, bestandsbeheer]
wp: [B1-K2-W2, B1-K3-W2]
related: [windows-winre-opstartherstel-opdrachtprompt, windows-schijfbeheer-diskmgmt-stationsletters, ntfs-rechten-icacls, event-viewer-get-winevent-wevtutil]
status: practice
errorcodes: []
source: Microsoft Learn - Volume Shadow Copy Service | https://learn.microsoft.com/en-us/windows-server/storage/file-server/volume-shadow-copy-service | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Volume Shadow Copy Service (**VSS**) en **Vorige versies** op Windows-clients wanneer een gebruiker per ongeluk een bestand heeft overschreven of verwijderd en je snel een oudere momentopname vanaf het lokale NTFS-volume of een Windows-fileshare wilt terugzetten.

## Hoe VSS op clients werkt

Op een Windows-client worden lokale schaduwkopieën niet via een eigen VSS-schema beheerd zoals op Windows Server, maar via **Systeembeveiliging** (System Protection / systeemherstelpunten). Elke keer dat Windows een herstelpunt maakt, legt VSS een copy-on-write momentopname vast. Alleen gewijzigde blokken nemen schijfruimte in beslag.

| Onderdeel | Functie op Windows-client | Beheertool |
| --- | --- | --- |
| Systeembeveiliging | Schakelt herstelpunten en lokale schaduwkopieën in op `C:` | `SystemPropertiesProtection.exe` / PowerShell |
| `vssadmin` | Inspecteert schaduwkopieën, schrijvers (writers) en opslaglimiet | Opdrachtprompt / PowerShell (beheerder) |
| Tabblad Vorige versies | Herstelt losse bestanden of mappen vanuit een momentopname | Verkenner > Eigenschappen > Vorige versies |
| VSS-writers | Zorgen dat open databases of systeembestanden consistent worden vastgelegd | `vssadmin list writers` |

> [!VERIFIEER] Op standaard Windows 10/11-installaties staat Systeembeveiliging op `C:` niet altijd automatisch ingeschakeld en zijn oudere Windows-versies minder vaak voorzien van automatische herstelpunten. Controleer de status per werkstation of GPO.

## Commando's voor beheer en inspectie

Controleer eerst of Systeembeveiliging actief is, hoeveel opslagruimte gereserveerd is en of de VSS-writers foutloos werken.

```powershell safe
# Huidige schaduwkopieën, opslaglimiet en status van VSS-writers bekijken
vssadmin list shadows
vssadmin list shadowstorage
vssadmin list writers
```

```powershell change admin
# Systeembeveiliging op C: inschakelen, maximaal 5% reserveren en direct een herstelpunt maken
Enable-ComputerRestore -Drive "C:\"
vssadmin resize shadowstorage /for=C: /on=C: /maxsize=5%
Checkpoint-Computer -Description "Voor onderhoud WS-01" -RestorePointType "MODIFY_SETTINGS"
```

Om een bestand terug te zetten opent de gebruiker of beheerder in Verkenner de bovenliggende map, kiest **Eigenschappen > Vorige versies**, klikt op **Openen** om de inhoud veilig te controleren en kopieert het gewenste bestand terug in plaats van direct de hele map te overschrijven.

## Voorbeeld

Op werkstation `WS-01.contoso.local` wordt gecontroleerd of er schaduwkopieën op `C:` aanwezig zijn voordat een beschadigd document wordt teruggezet.

```text output
PS C:\Windows\system32> vssadmin list shadowstorage
vssadmin 1.1 - Volume Shadow Copy Service administrative command-line tool
(C) Copyright 2001-2013 Microsoft Corp.

Shadow Copy Storage association
   For volume: (C:)\\?\Volume{8b2c4e10-3f4a-4b11-91d2-5a7c0e91b102}\
   Shadow Copy Storage volume: (C:)\\?\Volume{8b2c4e10-3f4a-4b11-91d2-5a7c0e91b102}\
   Used Shadow Copy Storage space: 1.84 GB (0%)
   Allocated Shadow Copy Storage space: 2.15 GB (0%)
   Maximum Shadow Copy Storage space: 11.88 GB (5%)
```

## Veelvoorkomende fouten

- **VSS verwarren met een volwaardige back-up**: Schaduwkopieën staan op dezelfde schijf. Bij schijfuitval of ransomware (die vaak direct `vssadmin delete shadows /all` uitvoert) ben je alle versies kwijt. Gebruik altijd een aparte 3-2-1 back-up.
- **Tabblad Vorige versies is leeg**: Systeembeveiliging staat uit, de schijf is bijna vol waardoor oude kopieën zijn weggedrukt, of de gebruiker kijkt op een schijf met `FAT32`/`exFAT` (VSS vereist NTFS).
- **Direct op Herstellen klikken op een hele map**: Hiermee overschrijf je mogelijk ook nieuwere, goede bestanden in die map. Gebruik eerst **Openen** en kopieer alleen de benodigde bestanden terug.
- **Meerdere herstelpunten binnen 24 uur maken**: Windows beperkt standaard het handmatig aanmaken van herstelpunten tot één per 24 uur via `SystemRestorePointCreationFrequency`, waardoor een tweede `Checkpoint-Computer` stilzwijgend kan worden overgeslagen.

## Controle achteraf

Verifieer dat de nieuwe schaduwkopie zichtbaar is, het teruggezette bestand intact opent en de VSS-writers geen foutstatus (`Failed`) tonen.

```powershell safe
# Controleren of herstelpunten geregistreerd zijn en geen VSS-writer in foutstatus staat
Get-ComputerRestorePoint | Select-Object SequenceNumber, CreationTime, Description
vssadmin list writers | Select-String -Pattern "Writer name|State"
```
---
id: windows-storage-sense-profielen-opruimen
title: Storage Sense en gebruikersprofielen veilig opruimen
category: windows
subcategory: Opslagbeheer
description: Schijfruimte op Windows-werkstations automatisch vrijmaken met Storage Sense en verouderde gebruikersprofielen veilig opschonen zonder het register te beschadigen.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Storage Sense, GPO, Intune, PowerShell]
tags: [storage sense, opslaginzicht, schijfopruiming, gebruikersprofielen, temp, profiel verwijderen, win32_userprofile, c-schijf vol, gpo, onedrive]
wp: [B1-K1-W2, B1-K2-W1]
related: [windows-schijfbeheer-diskmgmt-stationsletters, gpupdate-gpresult, wsrv-troubleshoot-sfc-dism-component-store, windows-vss-vorige-versies-schaduwkopieen-client]
status: practice
errorcodes: []
source: Microsoft Learn - Manage drive space with Storage Sense | https://learn.microsoft.com/en-us/windows/client-management/manage-drive-space-with-storage-sense | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik **Storage Sense** (Opslaginzicht) en gecontroleerd profielbeheer wanneer de `C:`-schijf van gedeelde of intensief gebruikte Windows-werkstations volloopt met tijdelijke bestanden, prullenbakbestanden, OneDrive-cache of achtergebleven gebruikersprofielen.

## Overzicht van opruimmethoden

Storage Sense vervangt grotendeels het oudere `cleanmgr.exe` en kan centraal via Groepsbeleid (GPO) of Microsoft Intune worden afgedwongen. Voor oude gebruikersprofielen gebruik je altijd Windows-profielbeheer of CIM/WMI, nooit handmatig verwijderen in Verkenner.

| Onderdeel | Wat wordt opgeruimd | Aanbevolen instelling op werkstations |
| --- | --- | --- |
| Storage Sense (tijdelijk) | Tijdelijke app-bestanden en oude Windows-installaties | Automatisch uitvoeren bij weinig schijfruimte of wekelijks |
| Prullenbak en Downloads | Oude verwijderde items; Downloads optioneel | Prullenbak na 30 dagen; Downloads standaard op `Nooit` laten |
| OneDrive Files On-Demand | Lokaal gedownloade cloudbestanden weer alleen-online maken | Na 30 of 60 dagen niet geopend (dehydreren) |
| Profielopruiming (GPO/CIM) | Profielen van gebruikers die lang niet zijn aangemeld | GPO: profielen ouder dan 60-90 dagen verwijderen op gedeelde pc's |

> [!VERIFIEER] De exacte GPO-paden voor Storage Sense (`Computerconfiguratie > Beheersjablonen > Systeem > Opslaginzicht`) en profielopruiming (`Systeem > Gebruikersprofielen`) vereisen recente ADMX-sjablonen voor Windows 10/11.

## Profielen inspecteren en veilig verwijderen

Bekijk eerst welke profielen de meeste ruimte innemen en wanneer ze voor het laatst gebruikt zijn. Sluit systeemprofielen en het huidige actieve profiel altijd uit.

```powershell safe
# Alle lokale niet-systeemprofielen met laatste gebruikstijd opvragen
Get-CimInstance -ClassName Win32_UserProfile |
    Where-Object { -not $_.Special -and -not $_.Loaded } |
    Select-Object LocalPath, LastUseTime, SID |
    Sort-Object LastUseTime
```

```powershell change admin
# Een specifiek inactief gebruikersprofiel netjes verwijderen inclusief registerverwijzing
$profiel = Get-CimInstance -ClassName Win32_UserProfile |
    Where-Object { $_.LocalPath -eq "C:\Users\oud.student" -and -not $_.Loaded }

if ($profiel) {
    Remove-CimInstance -InputObject $profiel
}
```

Je kunt dit ook grafisch doen via `SystemPropertiesAdvanced.exe` (**Geavanceerd > Gebruikersprofielen > Instellingen**). Op gedeelde klaslokaal- of flexwerkstations voorkom je herhaling door via GPO het beleid **Gebruikersprofielen die ouder zijn dan een opgegeven aantal dagen verwijderen bij opnieuw opstarten** in te schakelen.

## Voorbeeld

Op een gedeeld werkstation `WS-LAB-04.contoso.local` wordt gecontroleerd welke niet-geladen profielen al maanden niet zijn gebruikt voordat ze worden verwijderd.

```text output
PS C:\Windows\system32> Get-CimInstance -ClassName Win32_UserProfile | Where-Object { -not $_.Special -and -not $_.Loaded } | Select-Object LocalPath, LastUseTime

LocalPath              LastUseTime
---------              -----------
C:\Users\stage2025     14-05-2026 16:42:10
C:\Users\oud.student   22-06-2026 11:18:04
C:\Users\j.bakker      01-12-2026 09:05:31
```

## Veelvoorkomende fouten

- **De map `C:\Users\<naam>` handmatig in Verkenner verwijderen**: De bijbehorende sleutel onder `HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList` blijft achter. Als die gebruiker later weer inlogt, krijgt die een tijdelijk profiel (`TEMP`) en verliest nieuwe instellingen bij uitloggen.
- **Map Downloads automatisch laten legen zonder communicatie**: Veel eindgebruikers bewaren belangrijke bestanden in `Downloads`. Zet Storage Sense voor `Downloads` alleen aan als dit organisatorisch is gecommuniceerd.
- **Een geladen profiel proberen te verwijderen**: Zolang een gebruiker nog aangemeld is (ook op een vergrendelde sessie), staat `Loaded` op `True` en mislukt verwijdering. Laat de gebruiker eerst afmelden of herstart het werkstation.
- **Alleen op bestandsdatum vertrouwen bij GPO-profielopruiming**: Antivirusscans of back-upagents kunnen `NTUSER.DAT` aanraken waardoor een profiel jonger lijkt dan het is; controleer dit na het instellen van de GPO.

## Controle achteraf

Controleer na het opruimen de vrijgekomen schijfruimte op `C:` en bevestig dat het verwijderde profiel zowel uit `C:\Users` als uit `Win32_UserProfile` is verdwenen.

```powershell safe
# Vrije schijfruimte op C: en resterende profielen controleren
Get-Volume -DriveLetter C | Select-Object DriveLetter, @{N="VrijGB";E={[math]::Round($_.SizeRemaining/1GB,2)}}, @{N="TotaalGB";E={[math]::Round($_.Size/1GB,2)}}
Test-Path -Path "C:\Users\oud.student"
```
---
id: windows-winre-opstartherstel-opdrachtprompt
title: Windows Herstelomgeving (WinRE): Opstartherstel en Opdrachtprompt
category: windows
subcategory: Opstartherstel
description: Windows Recovery Environment (WinRE) controleren met reagentc en inzetten voor Opstartherstel en offline reparaties via de opdrachtprompt.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, WinRE, reagentc, BitLocker, Opdrachtprompt]
tags: [winre, herstelomgeving, opstartherstel, startup repair, reagentc, opdrachtprompt, herstelpartitie, bitlocker, srttrail, boot]
wp: [B1-K3-W1, B1-K3-W2]
related: [windows-opstartproblemen-bcdedit-winre, wsrv-troubleshoot-sfc-dism-component-store, windows-bitlocker-schijfversleuteling, windows-driver-verifier-bsod-onderzoek-risicos]
status: practice
errorcodes: []
source: Microsoft Learn - Windows Recovery Environment (Windows RE) | https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/windows-recovery-environment--windows-re--technical-reference | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik de **Windows Herstelomgeving (WinRE)** wanneer Windows niet meer normaal doorstart, je na een defecte update herstelopties nodig hebt, of je offline bestanden, stuurprogramma's en opstartgegevens moet herstellen via de WinRE-opdrachtprompt.

## Toegang tot WinRE en beschikbare opties

WinRE draait vanaf een afzonderlijke herstelpartitie (`winre.wim`) los van de Windows-installatie. Je bereikt WinRE vanuit een werkend systeem via `Shift + Opnieuw opstarten` of `shutdown /r /o /t 0`, automatisch na meerdere mislukte opstartpogingen, of door op te starten vanaf een Windows-installatiemedium (**Uw computer herstellen**).

| Optie in WinRE (Problemen oplossen > Geavanceerde opties) | Waarvoor gebruiken |
| --- | --- |
| Opstartherstel (Startup Repair) | Automatisch herstellen van beschadigde opstartbestanden; logt naar `SrtTrail.txt` |
| Opdrachtprompt | Offline onderhoud met `diskpart`, `bcdedit`, `sfc`, `dism` en `manage-bde` |
| Updates verwijderen | Laatste kwaliteits- of onderdelenupdate terugdraaien na een opstartstoring |
| Opstartinstellingen | Opstarten in Veilige modus of handtekeningcontrole voor stuurprogramma's uitschakelen |
| Systeemherstel | Terugkeren naar een eerder aangemaakt herstelpunt zonder persoonlijke bestanden te wissen |

> [!VERIFIEER] Voor toegang tot de WinRE-opdrachtprompt op een met BitLocker versleuteld systeem is de 48-cijferige BitLocker-herstelsleutel vereist. Zorg dat je deze sleutel uit Active Directory of Microsoft Entra ID paraat hebt.

## Status controleren en offline herstellen

Controleer op een werkend systeem met `reagentc` of WinRE actief en gekoppeld is aan een gezonde herstelpartitie.

```cmd safe
:: Status en locatie van de Windows Herstelomgeving controleren
reagentc /info
```

```cmd change admin
:: WinRE inschakelen als deze op Disabled staat en direct herstarten naar het herstelmenu
reagentc /enable
shutdown /r /o /t 0
```

In de WinRE-opdrachtprompt draait Windows vanaf RAM-schijf `X:\`. De echte Windows-partitie krijgt daardoor vaak een andere letter (bijvoorbeeld `D:` in plaats van `C:`). Controleer eerst de stationsletters en ontgrendel indien nodig BitLocker.

```cmd change admin
:: Binnen WinRE-opdrachtprompt: volumes bekijken, BitLocker ontgrendelen en offline SFC uitvoeren
echo list volume | diskpart
manage-bde -unlock D: -RecoveryPassword 123456-123456-123456-123456-123456-123456-123456-123456
sfc /scannow /offbootdir=D:\ /offwindir=D:\Windows
```

## Voorbeeld

Op werkstation `WS-01.contoso.local` wordt gecontroleerd of WinRE correct geconfigureerd is op harddisk 0, partitie 4.

```text output
C:\Windows\system32>reagentc /info
Windows Recovery Environment (Windows RE) and system reset configuration
Information:

    Windows RE status:         Enabled
    Windows RE location:       \\?\GLOBALROOT\device\harddisk0\partition4\Recovery\WindowsRE
    Boot Configuration Data (BCD) identifier: 4f9a1c02-71b8-11ef-9c3a-00155d0a1405
    Recovery image location:
    Recovery image index:      0
    Custom image location:
    Custom image index:        0

REAGENTC.EXE: Operation Successful.
```

## Veelvoorkomende fouten

- **Blindelings `C:` gebruiken in de WinRE-opdrachtprompt**: In WinRE is `C:` regelmatig de kleine systeempartitie of een USB-stick. Controleer altijd eerst met `diskpart` en `list volume` welke letter de Windows-map bevat.
- **`SrtTrail.txt` niet uitlezen wanneer Opstartherstel faalt**: Als Opstartherstel meldt dat de pc niet hersteld kan worden, staat de concrete oorzaak (zoals een beschadigde driver of opstartpartitie) vaak onderaan in `D:\Windows\System32\Logfiles\Srt\SrtTrail.txt`.
- **WinRE-partitie te klein na beveiligingsupdates**: Sommige Windows-updates voor WinRE mislukken als de herstelpartitie minder dan 250 MB vrije ruimte heeft. Vergroot de herstelpartitie alleen met een getest stappenplan en voorafgaande back-up.
- **BitLocker-sleutel niet opgezocht vóór onderhoud**: Zonder herstelsleutel kun je het versleutelde systeemvolume vanuit WinRE niet lezen of repareren.

## Controle achteraf

Controleer na herstel dat Windows normaal opstart zonder foutmeldingen, verifieer opnieuw `reagentc /info` en controleer het opstartlogboek op resterende waarschuwingen.

```cmd safe
:: Verifiëren dat WinRE actief is en eventueel het laatste Startup Repair-log bekijken
reagentc /info
type C:\Windows\System32\Logfiles\Srt\SrtTrail.txt
```
---
id: windows-driver-verifier-bsod-onderzoek-risicos
title: Driver Verifier inzetten bij BSOD-onderzoek en de risico's
category: windows
subcategory: Troubleshooting
description: Instabiele kernel-stuurprogramma's gericht opsporen met Driver Verifier bij blauwe schermen (BSOD), inclusief voorzorgsmaatregelen en herstel bij een opstartlus.
kind: troubleshooting
platform: Windows 10/11 en Windows Server
difficulty: gevorderd
tech: [Windows, Driver Verifier, BSOD, Minidump, WinRE]
tags: [driver verifier, verifier, bsod, blauw scherm, stopcode, stuurprogramma, kernel, minidump, bootloop, veilige modus, crashdump]
wp: [B1-K3-W1, B1-K3-W2]
related: [windows-winre-opstartherstel-opdrachtprompt, event-viewer-get-winevent-wevtutil, services-processen-beheren, wsrv-troubleshoot-sfc-dism-component-store]
status: practice
errorcodes: []
source: Microsoft Learn - Driver Verifier | https://learn.microsoft.com/en-us/windows-hardware/drivers/devtest/driver-verifier | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik **Driver Verifier** (`verifier.exe`) uitsluitend bij hardnekkige blauwe schermen (**BSOD**) waarbij de crashdump alleen een algemeen systeemproces zoals `ntoskrnl.exe` aanwijst en je wilt achterhalen welk kernel-stuurprogramma van derden geheugen corrupt maakt of illegale aanroepen doet.

## Werking en risico's

Driver Verifier plaatst extra controles op geselecteerde kernel-stuurprogramma's. Zodra een gecontroleerde driver een regel overtreedt, forceert Windows bewust direct een BSOD (vaak `DRIVER_VERIFIER_DETECTED_VIOLATION`) zodat de exacte boosdoener in de minidump (`C:\Windows\Minidump`) wordt vastgelegd.

| Aspect | Wat je moet weten | Risicobeheersing |
| --- | --- | --- |
| Opstartlus (bootloop) | Een fout stuurprogramma crasht al tijdens het opstarten | Zorg voor toegang tot Veilige modus of WinRE en BitLocker-sleutel |
| Prestatieverlies | Zware geheugen- en I/O-controles vertragen het systeem sterk | Alleen tijdelijk aanzetten op test- of probleemwerkstation |
| Scope van drivers | Alle Microsoft-drivers meenemen geeft vaak valse of irrelevante stress | Beperk selectie tot verdachte of niet-Microsoft-stuurprogramma's |
| Productieservers | Ongeplande crash veroorzaakt directe downtime | Nooit zomaar op een actieve productieserver (`SRV-01`) inschakelen |

> [!VERIFIEER] Microsoft heeft de standaardset van Driver Verifier-vlaggen en aanbevelingen per Windows 10/11-versie aangescherpt. Controleer vooraf met `verifier /?` welke opties op jouw systeemversie ondersteund worden.

## Verplichte voorbereiding en commando's

Maak vóór het inschakelen altijd een herstelpunt of back-up, noteer de BitLocker-herstelsleutel en controleer of kleine geheugendumps (minidumps) aan staan.

```cmd safe
:: Controleren of Driver Verifier momenteel actief is en welke crashdump-instelling geldt
verifier /querysettings
wmic recoveros get DebugInfoType, MiniDumpDirectory
```

```cmd change admin
:: Standaardcontroles inschakelen voor specifieke verdachte drivers (vervang bestandsnamen)
verifier /standard /driver netadapterx.sys vendorflt.sys

:: Na het verzamelen van de minidump ALTIJD direct uitschakelen en herstarten
verifier /reset
```

Komt het systeem in een opstartlus terecht, start dan op in **Veilige modus** (waar Driver Verifier niet actief is) of open de **WinRE-opdrachtprompt** en voer `verifier /reset` uit. Verwijder of update daarna het schuldige stuurprogramma.

## Voorbeeld

Op werkstation `WS-01.contoso.local` wordt na een reeks onverklaarbare BSOD's gecontroleerd welke instellingen voor Driver Verifier actief zijn nadat een specifieke netwerkdriver is geselecteerd.

```text output
C:\Windows\system32>verifier /querysettings
Verifier Flags: 0x000209bb
  Standard Flags:
    [X] 0x00000001 Special pool.
    [X] 0x00000002 Force IRQL checking.
    [X] 0x00000008 Pool tracking.
    [X] 0x00000010 I/O verification.
    [X] 0x00000020 Deadlock detection.
    [X] 0x00000080 DMA checking.
    [X] 0x00000100 Security checks.
    [X] 0x00000800 Miscellaneous checks.
    [X] 0x00020000 DDI compliance checking.

Verified Drivers:
  netadapterx.sys
```

## Veelvoorkomende fouten

- **Driver Verifier vergeten uit te schakelen na de test**: Het werkstation blijft extreem traag en blijft onverwacht crashen totdat `verifier /reset` is uitgevoerd en de pc opnieuw is opgestart.
- **Alle stuurprogramma's inclusief Microsoft-drivers aanvinken**: Dit vergroot de kans op een directe opstartlus en levert onnodige vertraging op; richt je eerst op drivers van derden (`driverquery /v`).
- **Geen minidumps ingeschakeld**: Als crashdumps uit staan, forceert Driver Verifier wel een BSOD maar blijft er geen `.dmp`-bestand achter in `C:\Windows\Minidump` om met WinDbg te analyseren.
- **Geen herstelplan bij BitLocker**: Zonder BitLocker-herstelsleutel kom je bij een bootloop niet in de WinRE-opdrachtprompt om `verifier /reset` uit te voeren.

## Controle achteraf

Na het vastleggen van de dump en het bijwerken of verwijderen van het probleemstuurprogramma moet je altijd verifiëren dat Driver Verifier volledig is uitgeschakeld.

```cmd safe
:: Bevestigen dat er geen actieve Driver Verifier-instellingen meer staan (na herstart)
verifier /querysettings
dir C:\Windows\Minidump
```
