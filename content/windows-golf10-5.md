---
id: win-stor-mbr2gpt-bios-naar-uefi
title: Een Windows-systeemschijf zonder dataverlies converteren van MBR naar GPT met mbr2gpt
category: windows
subcategory: Opslag en Bestanden
description: Converteer een bestaande Windows 10- of 11-systeemschijf van MBR naar GPT met mbr2gpt zodat je zonder herinstallatie kunt overstappen van Legacy BIOS naar UEFI en Secure Boot.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, UEFI, MBR2GPT, PowerShell]
tags: [mbr2gpt, mbr, gpt, uefi, bios, secure-boot, schijfconversie, opslag, windows-11, partitietabel]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-diskpart-schijfbeheer, windows-schijfbeheer-diskmgmt-stationsletters, win-stor-reagentc-winre-partitie-herstellen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor een upgrade naar Windows 11 of het inschakelen van Secure Boot en BitLocker met TPM 2.0 moet een werkstation opstarten in UEFI-modus vanaf een GPT-schijf. Oudere Windows-installaties gebruiken vaak nog een MBR-partitietabel in combinatie met Legacy BIOS. Met het ingebouwde hulpprogramma `mbr2gpt.exe` zet je de systeemschijf zonder dataverlies en zonder herinstallatie om van MBR naar GPT, inclusief het aanmaken van de EFI-systeempartitie (ESP).

## Belangrijkste onderdelen en parameters

`mbr2gpt.exe` controleert eerst of de schijf aan de voorwaarden voldoet (maximaal 3 primaire MBR-partities, geen uitgebreide/logische partities en voldoende vrije ruimte voor de GPT-header) en past daarna de partitietabel en BCD-opstartconfiguratie aan.

| Parameter | Functie | Wanneer gebruiken |
| --- | --- | --- |
| `/validate` | Controleert of de schijf geschikt is voor conversie zonder wijzigingen aan te brengen | Altijd uitvoeren vóór `/convert` |
| `/convert` | Voert de daadwerkelijke MBR-naar-GPT-conversie uit en maakt de EFI-partitie aan | Nadat `/validate` zonder fouten slaagt |
| `/allowFullOS` | Staat uitvoering toe vanuit een draaiende Windows-sessie in plaats van WinPE | Bij live conversie vanuit Windows 10/11 |
| `/disk:<nummer>` | Specificeert het schijfnummer (zoals in `Get-Disk`) als dit niet schijf 0 is | Bij systemen met meerdere interne schijven |
| `/logs:<pad>` | Schrijft `setupact.log` en `setuperr.log` naar een opgegeven map | Voor foutanalyse bij mislukte validatie |

## Stappenplan en commando's

Controleer eerst in PowerShell (als administrator) welke schijf de huidige MBR-systeemschijf is en of BitLocker tijdelijk moet worden onderbroken.

```powershell safe
# Huidige partitiestijl en partities van de systeemschijf controleren
Get-Disk | Select-Object Number, FriendlyName, PartitionStyle, Size, NumberOfPartitions
Get-Partition -DiskNumber 0 | Select-Object PartitionNumber, DriveLetter, Type, Size
```

Voer vervolgens de validatie en daarna de conversie uit vanuit een verhoogde opdrachtprompt of PowerShell-sessie. Onderbreek BitLocker vooraf indien actief.

```cmd admin
:: Stap 1: Valideer de systeemschijf vanuit het draaiende OS
mbr2gpt /validate /disk:0 /allowFullOS

:: Stap 2: Voer de conversie uit en sla logs op in C:\Temp
mbr2gpt /convert /disk:0 /allowFullOS /logs:C:\Temp
```

Herstart de computer direct na een geslaagde conversie, open de UEFI/BIOS-instellingen van de fabrikant en schakel de opstartmodus om van **Legacy BIOS / CSM** naar **UEFI** (en schakel eventueel **Secure Boot** in).

## Voorbeeld

Hieronder zie je de verwachte uitvoer wanneer validatie en conversie zonder problemen verlopen op een Windows 10-werkstation.

```text output
MBR2GPT will now attempt to convert disk 0.
If conversion is successful the disk can only be booted in GPT mode.
These changes cannot be undone!

MBR2GPT: Attempting to convert disk 0
MBR2GPT: Retrieving layout of disk
MBR2GPT: Validating layout, disk sector size is: 512 bytes
MBR2GPT: Trying to shrink the OS partition
MBR2GPT: Creating the EFI system partition
MBR2GPT: Installing the new boot files
MBR2GPT: Performing the layout conversion
MBR2GPT: Migrating default boot entry
MBR2GPT: Adding recovery boot entry
MBR2GPT: Fixing drive letter mapping
MBR2GPT: Conversion completed successfully
Call the WinReReapir to repair WinRE
MBR2GPT: Updating the BCD boot entry
MBR2GPT: Before the new system can boot properly you need to switch the firmware to boot to UEFI mode!
```

De laatste regel herinnert eraan dat Windows pas weer opstart nadat de firmware op UEFI-modus is ingesteld.

## Veelvoorkomende fouten

- **Disk layout validation failed for disk 0**: de schijf bevat 4 primaire partities of een uitgebreide partitie. Verwijder een overbodige herstel- of OEM-partitie (na back-up) of schakel WinRE tijdelijk uit met `reagentc /disable` voordat je opnieuw valideert.
- **Cannot find OS partition(s) for disk 0**: het verkeerde schijfnummer is opgegeven of de actieve systeempartitie staat op een andere fysieke schijf. Controleer de indeling met `Get-Partition`.
- **Vergeten firmware naar UEFI te zetten**: na herstart verschijnt `Operating System not found` of `No bootable device`. Open het BIOS/UEFI-menu en schakel CSM/Legacy uit en UEFI in.
- **BitLocker-herstelprompt na herstart**: als BitLocker niet vooraf is gepauzeerd, vraagt Windows na het inschakelen van UEFI om de 48-cijferige herstelsleutel. Pauzeer BitLocker vooraf met `Suspend-BitLocker -MountPoint "C:" -RebootCount 1`.

## Controle achteraf

Controleer na het opstarten in UEFI-modus of de schijf als GPT wordt herkend en of UEFI en Secure Boot actief zijn.

```powershell safe
# Partitiestijl en Secure Boot-status verifiëren
Get-Disk -Number 0 | Select-Object Number, PartitionStyle
Confirm-SecureBootUEFI
reagentc /info
```

---
id: win-stor-ntfs-symbolic-links-junctions-client
title: Symbolic links, Directory Junctions en Hard Links maken en herkennen met mklink en dir /al
category: windows
subcategory: Opslag en Bestanden
description: Maak en inspecteer NTFS Symbolic Links, Directory Junctions en Hard Links op Windows 10/11 met mklink, dir /al en fsutil om mappen veilig om te leiden zonder bestanden te dupliceren.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, NTFS, CMD, PowerShell]
tags: [mklink, symbolic-link, junction, hard-link, ntfs, reparse-point, dir, fsutil, bestandssysteem, opslag]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-opslag-ntfs-compressie-alternatieve-datastreams, windows-fsutil-schijfinfo-bestandsgrootte-testbestand, win-stor-robocopy-profiel-backup-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een Windows-werkstation wil je soms grote applicatiemappen of projectbestanden verplaatsen naar een tweede schijf zonder dat programma's hun vaste pad kwijtraken. Ook gebruikt Windows zelf koppelingen in gebruikersprofielen (zoals `Application Data` naar `AppData\Roaming`). Met `mklink` maak je op NTFS-volumes Symbolic Links, Directory Junctions en Hard Links aan, en met `dir /al` of PowerShell herken je bestaande koppelingen zodat back-upscripts niet in oneindige lussen terechtkomen.

## Belangrijkste onderdelen en parameters

NTFS ondersteunt drie soorten koppelingen, elk met eigen rechten, reikwijdte en gedrag bij het verwijderen.

| Type koppeling | `mklink`-vlag | Doeltype | Over volumes / UNC? | Rechten vereist |
| --- | --- | --- | --- | --- |
| File Symbolic Link | *(geen vlag)* | Bestand | Ja (lokaal en UNC) | Administrator of Developer Mode |
| Directory Symbolic Link | `/D` | Map | Ja (lokaal en UNC) | Administrator of Developer Mode |
| Directory Junction | `/J` | Map | Alleen lokale volumes | Standaardgebruiker |
| Hard Link | `/H` | Bestand | Alleen zelfde NTFS-volume | Standaardgebruiker |

Een **Directory Junction** (`/J`) is ideaal voor het lokaal omleiden van een map op de C-schijf naar een D-schijf zonder administratorrechten. Een **Hard Link** (`/H`) verwijst direct naar dezelfde MFT-entry op hetzelfde NTFS-volume; het bestand blijft bestaan zolang minstens één hard link overblijft.

## Stappenplan en commando's

Gebruik `mklink` vanuit de opdrachtprompt (`cmd.exe`), omdat `mklink` een ingebouwd CMD-commando is en geen los uitvoerbaar bestand.

```cmd admin
:: Directory Junction maken: C:\Tools verwijst naar D:\WerkplekTools
mklink /J "C:\Tools" "D:\WerkplekTools"

:: Directory Symbolic Link maken naar een netwerkshare
mklink /D "C:\Projecten\Archief" "\\fileserver01\projecten\archief"

:: Hard Link maken op hetzelfde NTFS-volume
mklink /H "C:\Scripts\config-actief.json" "C:\Scripts\config-prod.json"
```

Om alle Symbolic Links en Junctions in een map of gebruikersprofiel zichtbaar te maken, gebruik je `dir /al` in CMD of `Get-ChildItem` in PowerShell.

```cmd safe
:: Alle reparse points (SYMLINK, SYMLINKD, JUNCTION) in het gebruikersprofiel tonen
dir /al /a "%USERPROFILE%"

:: Exacte doelpad van een junction opvragen via fsutil
fsutil reparsepoint query "C:\Tools"

:: Alle hard links naar hetzelfde bestand tonen
fsutil hardlink list "C:\Scripts\config-actief.json"
```

```powershell safe
# Alle links in een map tonen inclusief LinkType en Target
Get-ChildItem -Path "C:\Users\j.bakker" -Force -ErrorAction SilentlyContinue |
    Where-Object { $_.LinkType } |
    Select-Object Name, LinkType, Target
```

## Voorbeeld

Hieronder zie je de uitvoer van `dir /al` op een gebruikersprofiel met zowel standaard Windows-junctions als een zelf aangemaakte directory link.

```text output
 Volume in drive C is Windows
 Directory of C:\Users\j.bakker

15-12-2026  09:12    <JUNCTION>     Application Data [C:\Users\j.bakker\AppData\Roaming]
15-12-2026  09:12    <JUNCTION>     Cookies [C:\Users\j.bakker\AppData\Local\Microsoft\Windows\INetCookies]
15-12-2026  09:12    <JUNCTION>     Local Settings [C:\Users\j.bakker\AppData\Local]
15-12-2026  09:12    <JUNCTION>     My Documents [C:\Users\j.bakker\Documents]
15-12-2026  09:20    <SYMLINKD>     Archief [\\fileserver01\projecten\archief]
               0 File(s)              0 bytes
               5 Dir(s)  142.810.226.688 bytes free
```

Aan de labels `<JUNCTION>` en `<SYMLINKD>` zie je direct welke mappen geen fysieke data bevatten maar doorverwijzen.

## Veelvoorkomende fouten

- **`mklink` direct in PowerShell uitvoeren**: `mklink` geeft in PowerShell een foutmelding omdat het een CMD-builtin is. Gebruik in PowerShell `New-Item -ItemType Junction -Path ... -Target ...` of roep `cmd /c mklink ...` aan.
- **Onvoldoende rechten voor Symbolic Links**: zonder administratorrechten of ingeschakelde Windows Developer Mode meldt `mklink` `You do not have sufficient privilege to perform this operation`. Gebruik `/J` voor lokale mappen of start CMD als administrator.
- **Verkeerde verwijdermethode kiezen**: gebruik voor het veilig verwijderen van een Directory Junction of Symbolic Link altijd `rmdir "C:\Tools"` (zonder `/S`), nooit `del` of `rmdir /S`, zodat de doelbestanden op de andere schijf onaangeroerd blijven.
- **Oneindige lussen bij kopiëren**: kopieertools die junctions volgen kunnen vastlopen in gebruikersprofielen. Gebruik bij `robocopy` altijd de schakelaar `/XJ`.

## Controle achteraf

Verifieer dat de koppeling naar het juiste doel verwijst en dat een mapkoppeling zonder dataverlies kan worden verwijderd indien nodig.

```powershell safe
# Controleren of C:\Tools als Junction naar D:\WerkplekTools verwijst
Get-Item -Path "C:\Tools" | Select-Object FullName, LinkType, Target
```

---
id: win-stor-vhd-vhdx-mounten-beheren-client
title: Virtuele schijven (.vhd/.vhdx) aanmaken, koppelen en loskoppelen op Windows 11 met Mount-VHD
category: windows
subcategory: Opslag en Bestanden
description: Maak, koppel en ontkoppel VHD- en VHDX-bestanden op Windows 10/11 met Mount-VHD, Mount-DiskImage en diskpart voor geïsoleerde dataopslag, testomgevingen en back-upinspectie.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Hyper-V, VHDX]
tags: [vhd, vhdx, mount-vhd, dismount-vhd, new-vhd, mount-diskimage, virtuele-schijf, diskpart, opslag, powershell]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-diskpart-schijfbeheer, windows-schijfbeheer-diskmgmt-stationsletters, win-stor-exfat-ntfs-fat32-usb-keuze]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Virtuele harde schijven (`.vhd` en `.vhdx`) zijn ideaal op een Windows-werkstation om projectdata geïsoleerd op te slaan, een back-upimage te inspecteren of een tweede schijf te simuleren zonder fysieke hardware toe te voegen. Windows 10 en 11 ondersteunen het koppelen van virtuele schijven standaard, en met de Hyper-V PowerShell-module (`New-VHD`, `Mount-VHD`, `Dismount-VHD`) automatiseer je het volledige beheer vanuit scripts.

## Belangrijkste onderdelen en parameters

Kies voor moderne Windows-clients vrijwel altijd het **VHDX**-formaat: dit ondersteunt schijven tot 64 TB, biedt betere bescherming tegen stroomuitval en voorkomt datablok-uitlijningsproblemen.

| Cmdlet / Tool | Vereiste | Functie |
| --- | --- | --- |
| `New-VHD` | Hyper-V PowerShell-module | Maakt een nieuwe vaste (`-Fixed`) of dynamisch groeiende (`-Dynamic`) VHD/VHDX aan |
| `Mount-VHD` | Hyper-V PowerShell-module | Koppelt een VHD/VHDX aan het besturingssysteem (optioneel `-ReadOnly`) |
| `Dismount-VHD` | Hyper-V PowerShell-module | Ontkoppelt een virtuele schijf veilig zodat het bestand verplaatst of gekopieerd kan worden |
| `Get-VHD` | Hyper-V PowerShell-module | Toont formaat, type, maximale grootte en werkelijke bestandsgrootte |
| `Mount-DiskImage` / `Dismount-DiskImage` | Standaard in Windows | Koppelt en ontkoppelt bestaande `.vhd`/`.vhdx`/`.iso`-bestanden zonder Hyper-V-module |
| `diskpart` (`create vdisk`) | Standaard in Windows | Alternatief om een VHDX aan te maken wanneer de Hyper-V-module niet is geïnstalleerd |

## Stappenplan en commando's

Met de Hyper-V PowerShell-module maak je een dynamisch groeiende VHDX van 20 GB aan, koppel je deze, initialiseer je de schijf met GPT en formatteer je een NTFS-volume met stationsletter `V:`.

```powershell change admin
# Nieuwe dynamische VHDX van 20 GB aanmaken en direct koppelen
$pad = "C:\VHD\ProjectData.vhdx"
New-Item -Path "C:\VHD" -ItemType Directory -Force | Out-Null
New-VHD -Path $pad -SizeBytes 20GB -Dynamic

# Koppelen, initialiseren als GPT en formatteren als NTFS
$disk = Mount-VHD -Path $pad -PassThru | Get-Disk
Initialize-Disk -Number $disk.Number -PartitionStyle GPT
New-Partition -DiskNumber $disk.Number -UseMaximumSize -DriveLetter V |
    Format-Volume -FileSystem NTFS -NewFileSystemLabel "ProjectData" -Confirm:$false
```

Wanneer je klaar bent of het VHDX-bestand wilt kopiëren, ontkoppel je de virtuele schijf netjes. Heb je geen Hyper-V-module op de client, gebruik dan `Mount-DiskImage` en `Dismount-DiskImage`.

```powershell change admin
# Virtuele schijf veilig loskoppelen (Hyper-V-module)
Dismount-VHD -Path "C:\VHD\ProjectData.vhdx"

# Bestaande VHDX alleen-lezen koppelen om een back-up te inspecteren
Mount-VHD -Path "C:\VHD\ProjectData.vhdx" -ReadOnly

# Alternatief zonder Hyper-V-module (standaard in Windows 10/11)
Mount-DiskImage -ImagePath "C:\VHD\ProjectData.vhdx"
Dismount-DiskImage -ImagePath "C:\VHD\ProjectData.vhdx"
```

## Voorbeeld

Hieronder zie je de uitvoer van `Get-VHD` voor een gekoppelde, dynamisch groeiende VHDX-schijf.

```text output
ComputerName            : WKS-NL-042
Path                    : C:\VHD\ProjectData.vhdx
VhdFormat               : VHDX
VhdType                 : Dynamic
FileSize                : 150994944
Size                    : 21474836480
MinimumSize             : 21472739328
LogicalSectorSize       : 512
PhysicalSectorSize      : 4096
BlockSize               : 33554432
Attached                : True
DiskNumber              : 2
```

Hoewel de schijf een maximale capaciteit van 20 GB heeft, neemt het bestand fysiek slechts ongeveer 144 MB in beslag op de hostschijf.

## Veelvoorkomende fouten

- **`Mount-VHD` wordt niet herkend**: de Windows-functie `Microsoft-Hyper-V-Management-PowerShell` is niet geïnstalleerd (of de client draait Windows Home). Gebruik `Mount-DiskImage` voor bestaande images of `diskpart` (`create vdisk`) om een nieuwe VHDX te maken.
- **Bestand in gebruik bij kopiëren of verwijderen**: een gekoppelde VHDX blijft vergrendeld door de kernel. Ontkoppel altijd eerst met `Dismount-VHD` of `Dismount-DiskImage`.
- **Virtuele schijf verdwijnt na herstart**: handmatig gekoppelde VHDX-bestanden worden bij een herstart niet automatisch opnieuw aangekoppeld. Gebruik een geplande taak bij opstarten als persistente koppeling nodig is.
- **VHDX groeit maar krimpt niet automatisch**: na het verwijderen van bestanden blijft `FileSize` groot. Gebruik `Optimize-VHD -Path $pad -Mode Full` (in ontkoppelde of alleen-lezen toestand) om lege blokken terug te winnen.

## Controle achteraf

Controleer de actuele koppelstatus en het gekoppelde volume in PowerShell.

```powershell safe
# Gekoppelde VHDX-eigenschappen en stationsletter controleren
Get-VHD -Path "C:\VHD\ProjectData.vhdx" | Select-Object Path, VhdFormat, Attached, DiskNumber
Get-Volume -DriveLetter V -ErrorAction SilentlyContinue | Select-Object DriveLetter, FileSystemLabel, FileSystem, SizeRemaining
```

---
id: win-stor-reagentc-winre-partitie-herstellen
title: Windows Recovery Environment (WinRE) status controleren, verplaatsen en herstellen met reagentc
category: windows
subcategory: Diagnostiek en Herstel
description: Controleer, herregistreer en herstel de Windows Recovery Environment (WinRE) met reagentc wanneer updates falen met fout 0x80070643 of Opstartherstel ontbreekt.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, WinRE, Diskpart, PowerShell]
tags: [reagentc, winre, herstelpartitie, recovery, 0x80070643, diskpart, gpt, bitlocker, herstel, opstartherstel]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-winre-opstartherstel-opdrachtprompt, windows-diskpart-schijfbeheer, win-stor-mbr2gpt-bios-naar-uefi]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Windows Recovery Environment (WinRE) levert geavanceerde herstelopties zoals Opstartherstel, Systeemherstel en de herstel-opdrachtprompt. Wanneer de WinRE-partitie te klein is (bijvoorbeeld bij Windows-beveiligingsupdates voor WinRE die falen met `0x80070643`) of de registratie na het klonen van een schijf kapot is gegaan, schakelt Windows WinRE uit. Met `reagentc.exe` controleer je de status, schakel je WinRE veilig uit en koppel je het `Winre.wim`-image opnieuw aan een geldige herstelpartitie.

## Belangrijkste onderdelen en parameters

`reagentc.exe` beheert de koppeling tussen Windows en het `Winre.wim`-bestand. Wanneer je `reagentc /disable` uitvoert, verplaatst Windows `Winre.wim` terug naar `C:\Windows\System32\Recovery`.

| Commando | Functie |
| --- | --- |
| `reagentc /info` | Toont of WinRE is ingeschakeld, op welke schijf/partitie het staat en waar het image zich bevindt |
| `reagentc /disable` | Schakelt WinRE uit en verplaatst `Winre.wim` naar `C:\Windows\System32\Recovery` |
| `reagentc /enable` | Zoekt een geldige herstelpartitie, plaatst `Winre.wim` terug en registreert WinRE in de BCD |
| `reagentc /setreimage /path <pad>` | Stelt handmatig het pad in naar de map met `Winre.wim` (bijv. `R:\Recovery\WindowsRE`) |
| `reagentc /boottore` | Configureert Windows om bij de eerstvolgende herstart direct in WinRE op te starten |

## Stappenplan en commando's

Controleer eerst de huidige WinRE-status en de grootte van de herstelpartitie. Microsoft adviseert minimaal 250 MB vrije ruimte op de herstelpartitie (in de praktijk is een partitie van 750 MB tot 1 GB toekomstbestendig).

```cmd admin
:: Huidige WinRE-status en locatie controleren
reagentc /info
```

```powershell safe
# Bestaande partities en type op schijf 0 inspecteren
Get-Partition -DiskNumber 0 | Select-Object PartitionNumber, DriveLetter, Type, @{N="SizeMB";E={[math]::Round($_.Size/1MB,0)}}
```

Als de herstelpartitie te klein is voor een WinRE-update, schakel je WinRE eerst uit, vergroot je de herstelpartitie via `diskpart` (op een GPT-schijf) en schakel je WinRE daarna weer in.

```cmd admin
:: Stap 1: WinRE uitschakelen zodat Winre.wim veilig op C: staat
reagentc /disable
```

Voer daarna in `diskpart` (als administrator) de herindeling uit. Vervang partitienummers door de waarden uit `Get-Partition`.

```text
select disk 0
select partition 3
shrink desired=500 minimum=250
select partition 4
delete partition override
create partition primary id=de94bba4-06d1-4d40-a16a-bfd50179d6ac
gpt attributes=0x8000000000000001
format quick fs=ntfs label="Windows RE tools"
exit
```

Schakel WinRE tot slot weer in zodat Windows `Winre.wim` terugplaatst op de nieuwe, grotere herstelpartitie.

```cmd admin
:: Stap 3: WinRE opnieuw inschakelen en controleren
reagentc /enable
reagentc /info
```

## Voorbeeld

Hieronder zie je een gezonde uitvoer van `reagentc /info` na het opnieuw inschakelen op een GPT-schijf.

```text output
Windows Recovery Environment (Windows RE) and system reset configuration
Information:

    Windows RE status:         Enabled
    Windows RE location:       \\?\GLOBALROOT\device\harddisk0\partition4\Recovery\WindowsRE
    Boot Configuration Data (BCD) identifier: 9b4c2e10-8a1f-11ef-b312-00155d012345
    Recovery image location:
    Recovery image index:      0
    Custom image location:
    Custom image index:        0

REAGENTC.EXE: Operation Successful.
```

De status `Enabled` en een geldige `harddisk0\partition4`-locatie bevestigen dat WinRE correct is gekoppeld.

## Veelvoorkomende fouten

- **REAGENTC.EXE: The Windows RE image was not found**: `Winre.wim` ontbreekt in `C:\Windows\System32\Recovery`. Extraheer het bestand uit een bijpassende Windows ISO (`install.wim`, pad `\Windows\System32\Recovery\Winre.wim`) en plaats het terug voordat je `/enable` uitvoert.
- **Verkeerd partitie-ID op GPT-schijf**: zonder `id=de94bba4-06d1-4d40-a16a-bfd50179d6ac` en `gpt attributes=0x8000000000000001` herkent Windows de partitie niet als verborgen herstelpartitie en krijgt deze een stationsletter in Verkenner.
- **BitLocker blijft aan tijdens herindeling**: pas een herstelpartitie niet aan zonder te weten of de BitLocker-herstelsleutel veilig is opgeslagen, zeker als je ook aan de OS-partitie krimpt.
- **Niet genoeg aaneengesloten ruimte om C: te verkleinen**: als niet-verplaatsbare bestanden (zoals `pagefile.sys` of `hiberfil.sys`) achteraan het volume staan, mislukt `shrink`. Schakel slaapstand tijdelijk uit met `powercfg /h off` en probeer opnieuw.

## Controle achteraf

Controleer via `reagentc /info` dat WinRE weer op `Enabled` staat en controleer dat de nieuwe herstelpartitie geen stationsletter heeft gekregen.

```powershell safe
Get-Partition -DiskNumber 0 | Where-Object { $_.Type -eq "Recovery" } |
    Select-Object PartitionNumber, DriveLetter, @{N="SizeMB";E={[math]::Round($_.Size/1MB,0)}}
```

---
id: win-stor-vssadmin-schaduwkopie-ruimte-client
title: Schaduwkopie-opslag (System Protection) op een client beperken en opschonen met vssadmin
category: windows
subcategory: Opslag en Bestanden
description: Beheer, begrens en schoon de schijfruimte van Volume Shadow Copies en systeemherstelpunten op Windows 10/11 op met vssadmin om een volle C-schijf te verhelpen.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, VSS, CMD, PowerShell]
tags: [vssadmin, shadowstorage, schaduwkopie, systeemherstel, system-protection, schijfruimte, vss, opslag, clientbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-vss-vorige-versies-schaduwkopieen-client, win-stor-disk-cleanup-cleanmgr-sageset, windows-storage-sense-profielen-opruimen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-werkstation plotseling tientallen gigabytes aan schijfruimte kwijt is terwijl gebruikersmappen klein zijn, ligt de oorzaak vaak in `System Volume Information`. Daar bewaart de Volume Shadow Copy Service (VSS) systeemherstelpunten en schaduwkopieën. Met `vssadmin` bekijk je exact hoeveel ruimte is gereserveerd, begrens je de maximale opslagruimte en verwijder je verouderde schaduwkopieën zonder Systeembeveiliging volledig uit te schakelen.

## Belangrijkste onderdelen en parameters

Op Windows-clients beheert `vssadmin` de opslagtoewijzing (`shadowstorage`) en bestaande kopieën (`shadows`) per volume.

| Commando | Functie | Impact |
| --- | --- | --- |
| `vssadmin list shadowstorage` | Toont gebruikte, toegewezen en maximale VSS-ruimte per volume | Alleen-lezen |
| `vssadmin list shadows` | Lijst alle aanwezige schaduwkopieën inclusief aanmaakdatum en Shadow Copy ID | Alleen-lezen |
| `vssadmin resize shadowstorage` | Stelt een nieuwe bovengrens (`/maxsize=`) in GB of percentage in | Oude kopieën boven de limiet worden verwijderd |
| `vssadmin delete shadows /oldest` | Verwijdert alleen de oudste schaduwkopie op een volume | Veilig voor stapsgewijs ruimte vrijmaken |
| `vssadmin delete shadows /all` | Verwijdert alle schaduwkopieën en herstelpunten op een volume | Onomkeerbaar, herstelpunten verdwijnen |

## Stappenplan en commando's

Inventariseer eerst het actuele VSS-ruimtegebruik en de aanwezige herstelpunten vanuit een verhoogde opdrachtprompt of PowerShell-sessie.

```cmd admin
:: Huidig VSS-ruimtegebruik per volume bekijken
vssadmin list shadowstorage

:: Overzicht van alle aanwezige schaduwkopieën op C:
vssadmin list shadows /for=C:
```

Begrens daarna de maximale opslagruimte op een redelijke waarde (bijvoorbeeld `10GB` of `5%` van de C-schijf) of verwijder gericht de oudste schaduwkopieën om direct ruimte terug te winnen.

```cmd admin
:: Maximale schaduwkopie-opslag voor C: beperken tot 10 GB
vssadmin resize shadowstorage /for=C: /on=C: /maxsize=10GB

:: Alleen de oudste schaduwkopie verwijderen (meest recente blijft behouden)
vssadmin delete shadows /for=C: /oldest

:: In noodgevallen alle schaduwkopieën op C: opschonen
vssadmin delete shadows /for=C: /all /quiet
```

Wil je ook de gekoppelde Windows-herstelpunten inzien of na het opschonen direct één nieuw herstelpunt aanmaken, gebruik dan PowerShell.

```powershell change admin
# Bestaande systeemherstelpunten bekijken
Get-ComputerRestorePoint | Select-Object SequenceNumber, CreationTime, Description

# Nieuw herstelpunt aanmaken na het opschonen
Checkpoint-Computer -Description "Na VSS-opschoning" -RestorePointType "MODIFY_SETTINGS"
```

## Voorbeeld

Hieronder zie je de uitvoer van `vssadmin list shadowstorage` vóór het begrenzen van een volle C-schijf.

```text output
vssadmin 1.1 - Volume Shadow Copy Service administrative command-line tool
(C) Copyright 2001-2013 Microsoft Corp.

Shadow Copy Storage association
   For volume: (C:)\\?\Volume{7a9c12e4-0000-0000-0000-300300000000}\
   Shadow Copy Storage volume: (C:)\\?\Volume{7a9c12e4-0000-0000-0000-300300000000}\
   Used Shadow Copy Storage space: 48.72 GB (19%)
   Allocated Shadow Copy Storage space: 49.15 GB (19%)
   Maximum Shadow Copy Storage space: UNBOUNDED (100%)
```

Omdat `Maximum Shadow Copy Storage space` op `UNBOUNDED` stond, groeide de opslag ongemerkt door tot bijna 50 GB.

## Veelvoorkomende fouten

- **Opdracht uitvoeren zonder administratorrechten**: `vssadmin` geeft direct `Error: You don't have the correct permissions to run this command`. Start PowerShell of CMD altijd als administrator.
- **`No items found that satisfy the query` bij `list shadowstorage`**: Systeembeveiliging staat uit voor het volume of er is nog geen opslagassociatie aangemaakt. Controleer in `SystemPropertiesProtection.exe` of met `Enable-ComputerRestore -Drive "C:\"`.
- **Limiet te laag instellen (onder 300 MB)**: Windows weigert `resize shadowstorage` met een foutmelding over de minimale grootte, of maakt geen nieuwe herstelpunten meer aan. Gebruik minimaal 5 GB of 3–5% van een systeemschijf.
- **Vergeten dat back-upagents VSS gebruiken**: lokale endpoint-back-uptools maken tijdelijke snapshots aan. Verwijder geen schaduwkopieën terwijl een actieve back-up draait.

## Controle achteraf

Controleer of de nieuwe limiet actief is en hoeveel schijfruimte er is vrijgekomen op de C-schijf.

```cmd admin
vssadmin list shadowstorage /for=C:
```

```powershell safe
Get-Volume -DriveLetter C | Select-Object DriveLetter, @{N="VrijGB";E={[math]::Round($_.SizeRemaining/1GB,2)}}
```

---
id: win-stor-long-paths-260-tekens-inschakelen
title: De 260-tekens padlimiet (LongPathsEnabled) in Windows 10/11 opheffen via register en GPO
category: windows
subcategory: Register en Beleid
description: Schakel Win32 lange paden in via LongPathsEnabled in het Windows-register of via Group Policy zodat diepe mappenstructuren en OneDrive- of Git-repositories geen padfouten meer geven.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Register, Group Policy, PowerShell]
tags: [longpathsenabled, max-path, 260-tekens, register, gpo, bestandssysteem, onedrive, git, powershell, windows-11]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-stor-onedrive-files-on-demand-attrib, win-stor-robocopy-profiel-backup-client, win-stor-ntfs-symbolic-links-junctions-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Windows geldt van oudsher de Win32-limiet `MAX_PATH` van 260 tekens voor volledige bestandspaden. Bij gebruikers met diepe SharePoint- of OneDrive-mappenstructuren, Node.js-projecten (`node_modules`) of Git-repositories leidt dit tot foutmeldingen zoals `The filename or extension is too long` of `PathTooLongException`. Sinds Windows 10 versie 1607 kun je deze limiet op systeemniveau opheffen met de registerwaarde `LongPathsEnabled` of het bijbehorende Group Policy-object.

## Belangrijkste onderdelen en parameters

Het inschakelen van `LongPathsEnabled` heft de 260-tekensgrens op voor alle Win32-applicaties die in hun applicatiemanifest als `longPathAware` zijn gemarkeerd (zoals PowerShell 7, Python, moderne .NET-apps en Git).

| Methode | Locatie / Sleutel | Vereiste waarde |
| --- | --- | --- |
| Windows-register | `HKLM\SYSTEM\CurrentControlSet\Control\FileSystem` | DWORD `LongPathsEnabled` = `1` |
| Lokale GPO / AD GPO | `Computer Configuration\Administrative Templates\System\Filesystem\Enable Win32 long paths` | `Enabled` |
| Git-client (aanvullend) | Globale Git-configuratie | `git config --system core.longpaths true` |

## Stappenplan en commando's

Controleer eerst de huidige waarde in het register en schakel `LongPathsEnabled` direct in met PowerShell als administrator.

```powershell safe
# Huidige status van LongPathsEnabled opvragen
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "LongPathsEnabled"
```

```powershell change admin
# Win32 lange paden inschakelen via het register
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" `
    -Name "LongPathsEnabled" -Value 1 -Type DWord
```

Voor beheerde werkstations in een Active Directory-domein configureer je dezelfde instelling centraal via Group Policy (`gpmc.msc` of lokaal via `gpedit.msc`):

1. Open **Computer Configuration** > **Administrative Templates** > **System** > **Filesystem**.
2. Open het beleid **Enable Win32 long paths** en zet dit op **Enabled**.
3. Vernieuw het groepsbeleid op de client met onderstaand commando.

```cmd admin
:: Groepsbeleid direct bijwerken op de client
gpupdate /force
```

## Voorbeeld

Hieronder zie je de registercontrole en een praktische test waarbij PowerShell een bestandspad langer dan 260 tekens aanmaakt zonder foutmelding.

```text output
LongPathsEnabled : 1
PSPath           : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Control\FileSystem

Mode                 LastWriteTime         Length Name
----                 -------------         ------ ----
-a---          15-12-2026    10:15             12 test-lang-pad.txt

Padlengte: 289 tekens
```

Met `LongPathsEnabled = 1` lukt het aanmaken en lezen van het 289 tekens lange pad zonder `PathTooLongException`.

## Veelvoorkomende fouten

- **Verwachten dat Windows Verkenner altijd lange paden ondersteunt**: `explorer.exe` heeft ondanks `LongPathsEnabled` nog steeds beperkingen bij sommige bewerkingen op paden boven 260 tekens. Gebruik voor probleemgevallen PowerShell, `robocopy` of het `\\?\`-voorvoegsel.
- **Oudere applicaties negeren de instelling**: een programma moet `longPathAware` ondersteunen in het eigen manifest. Verouderde Office-add-ins of 32-bits legacy-software blijven soms gebonden aan 260 tekens.
- **Vergeten een werkstation of proces te herstarten**: reeds draaiende processen lezen de instelling pas opnieuw in na een herstart van het proces of de computer.
- **SharePoint/OneDrive URL-limiet verwarren met Win32-limiet**: SharePoint Online hanteert een eigen limiet van 400 tekens voor gecodeerde URL-paden; die limiet wordt niet opgeheven door een lokale registerwijziging.

## Controle achteraf

Verifieer dat de registerwaarde op `1` staat en test eventueel het aanmaken van een pad langer dan 260 tekens in een tijdelijke map.

```powershell safe
# Registerwaarde en effectief beleid controleren
(Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem").LongPathsEnabled
```

---
id: win-stor-exfat-ntfs-fat32-usb-keuze
title: Bestandssysteem kiezen voor externe schijven en USB-sticks: NTFS, exFAT en FAT32 vergeleken
category: windows
subcategory: Opslag en Bestanden
description: Vergelijk NTFS, exFAT en FAT32 op bestandsgrootte, platformcompatibiliteit en beveiliging, en formatteer of converteer externe schijven correct op Windows 10/11.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, NTFS, exFAT, FAT32, PowerShell]
tags: [ntfs, exfat, fat32, usb, externe-schijf, formatteren, format-volume, convert, bestandssysteem, opslag]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-schijfbeheer-diskmgmt-stationsletters, windows-diskpart-schijfbeheer, win-stor-vhd-vhdx-mounten-beheren-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het inrichten van een USB-stick voor een Windows-installatiemedium, het uitwisselen van grote videobestanden met macOS of het aansluiten van een externe back-upschijf bepaalt de keuze van het bestandssysteem of alles probleemloos werkt. Een verkeerde keuze leidt tot foutmeldingen zoals `The file is too large for the destination file system` of alleen-lezen toegang op andere besturingssystemen. Dit referentieartikel helpt je direct het juiste bestandssysteem te kiezen en toe te passen.

## Vergelijking van NTFS, exFAT en FAT32

| Eigenschap | NTFS | exFAT | FAT32 |
| --- | --- | --- | --- |
| Maximale bestandsgrootte | 16 TB+ (afhankelijk van clustergrootte) | Praktisch onbeperkt (tot 16 EiB) | 4 GB (exact 4 GiB minus 1 byte) |
| Maximale volumegrootte (Windows GUI) | 256 TB+ | 128 PiB | 32 GB in Windows Verkenner (tot 2 TB via spec) |
| Windows / macOS / Linux-ondersteuning | Windows volledig; macOS standaard alleen-lezen | Windows, macOS en moderne Linux volledig lezen/schrijven | Universeel op vrijwel alle apparaten en UEFI-firmware |
| Rechten (ACL), compressie, BitLocker | Ja (volledige NTFS-functies) | Nee (wel BitLocker To Go mogelijk) | Nee (wel BitLocker To Go mogelijk) |
| Journaling (crashbestendigheid) | Ja | Nee | Nee |
| Beste toepassing | Externe Windows-back-upschijven, grote datadragers | USB-sticks en SSD's tussen Windows en macOS met bestanden > 4 GB | UEFI-opstartsticks, firmware-updates, oudere apparatuur |

## Stappenplan en commando's

Controleer eerst het juiste stationsletter en de huidige indeling van de aangesloten USB-schijf voordat je formatteert.

```powershell safe
# Alle verwisselbare en externe volumes tonen
Get-Volume | Where-Object { $_.DriveType -in @("Removable", "Fixed") -and $_.DriveLetter } |
    Select-Object DriveLetter, FileSystemLabel, FileSystem, DriveType, @{N="GrootteGB";E={[math]::Round($_.Size/1GB,2)}}
```

Formatteer het volume (vervang `E` door de juiste stationsletter; alle data op dat volume wordt gewist).

```powershell change admin
# USB-stick formatteren als exFAT voor Windows + macOS met grote bestanden
Format-Volume -DriveLetter E -FileSystem exFAT -NewFileSystemLabel "UITWISSEL" -Confirm:$false

# Externe back-upschijf formatteren als NTFS
Format-Volume -DriveLetter E -FileSystem NTFS -NewFileSystemLabel "BACKUP_WIN" -Confirm:$false
```

Wil je een bestaande FAT32-schijf omzetten naar NTFS **zonder** gegevens te wissen, gebruik dan het ingebouwde `convert.exe` in CMD. (Andersom, van NTFS naar FAT32 of exFAT, vereist altijd formatteren.)

```cmd admin
:: Bestaand FAT32-volume zonder dataverlies converteren naar NTFS
convert E: /fs:ntfs
```

## Voorbeeld

Hieronder zie je de uitvoer na het formatteren van een 64 GB USB-stick als `exFAT` via PowerShell.

```text output
DriveLetter FriendlyName FileSystemType DriveType HealthStatus OperationalStatus SizeRemaining      Size
----------- ------------ -------------- --------- ------------ ----------------- -------------      ----
E           UITWISSEL    exFAT          Removable Healthy      OK                     57.62 GB  57.64 GB
```

De USB-stick accepteert nu ISO-bestanden groter dan 4 GB en is direct lees- en schrijfbaar op zowel Windows als macOS.

## Veelvoorkomende fouten

- **ISO-bestand van 5 GB kopiëren naar FAT32**: Windows meldt dat het bestand te groot is, ondanks voldoende vrije ruimte. Formatteer de stick als exFAT of NTFS, of splits `install.wim` voor een UEFI-bootstick.
- **USB-stick veilig verwijderen vergeten bij exFAT**: omdat exFAT geen journaling heeft, veroorzaakt plotseling lostrekken tijdens schrijfacties sneller bestandssysteemcorruptie. Gebruik altijd **Hardware veilig verwijderen** en herstel fouten met `chkdsk E: /f`.
- **NTFS kiezen voor uitwisseling met macOS**: macOS kan NTFS standaard alleen lezen, niet schrijven. Gebruik exFAT voor cross-platform schijven.
- **Verkeerde stationsletter formatteren**: controleer altijd eerst met `Get-Volume` en `Get-Disk` of je het juiste USB-apparaat hebt geselecteerd voordat je `Format-Volume` uitvoert.

## Controle achteraf

Controleer na het formatteren of converteren het nieuwe bestandssysteem en de beschikbare capaciteit.

```powershell safe
Get-Volume -DriveLetter E | Select-Object DriveLetter, FileSystemLabel, FileSystem, HealthStatus, @{N="VrijGB";E={[math]::Round($_.SizeRemaining/1GB,2)}}
```

---
id: win-stor-disk-cleanup-cleanmgr-sageset
title: Schijfopruiming automatiseren met cleanmgr /sageset en DISM /Online /Cleanup-Image /StartComponentCleanup
category: windows
subcategory: Windows 11 Beheer
description: Automatiseer periodieke schijfopruiming op Windows-clients met cleanmgr /sageset en /sagerun en verklein de WinSxS-componentenopslag veilig met DISM.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, DISM, Cleanmgr, PowerShell]
tags: [cleanmgr, sageset, sagerun, dism, winsxs, schijfopruiming, startcomponentcleanup, schijfruimte, onderhoud, opslag]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-storage-sense-profielen-opruimen, win-stor-vssadmin-schaduwkopie-ruimte-client, win-stor-robocopy-profiel-backup-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na maanden van Windows-updates en tijdelijke bestanden kunnen de map `C:\Windows\WinSxS` en oude updatecaches gigabytes aan schijfruimte innemen op laptops met een kleine SSD. Door `cleanmgr` te combineren met opgeslagen profielen (`/sageset` en `/sagerun`) en de ingebouwde WinSxS-opschoning van `DISM`, automatiseer je het vrijmaken van schijfruimte op een veilige en herhaalbare manier.

## Belangrijkste onderdelen en parameters

`cleanmgr.exe` slaat selecties op in het register onder `HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer\VolumeCaches` als `StateFlagsNNNN`-waarden, zodat je een eenmaal gekozen profiel stil kunt herhalen. `DISM` ruimt verouderde versies van systeemcomponenten in `WinSxS` op.

| Commando | Functie | Let op |
| --- | --- | --- |
| `cleanmgr /sageset:<n>` | Opent de GUI om categorieën op te slaan onder profielnummer `n` (0–65535) | Vereist administratorrechten voor systeemcategorieën |
| `cleanmgr /sagerun:<n>` | Voert het opgeslagen profiel `n` automatisch en zonder bevestigingsvragen uit | Geschikt voor scripts en geplande taken |
| `DISM /Online /Cleanup-Image /AnalyzeComponentStore` | Analyseert de werkelijke grootte van `WinSxS` en of opschoning nodig is | Alleen-lezen diagnose |
| `DISM /Online /Cleanup-Image /StartComponentCleanup` | Verwijdert verouderde versies van bijgewerkte Windows-componenten | Veilig; laat meest recente updates intact |
| `... /StartComponentCleanup /ResetBase` | Verwijdert alle verouderde basiscomponenten voor maximale ruimtewinst | Geïnstalleerde updates zijn daarna niet meer te de-installeren |

## Stappenplan en commando's

Stel eerst eenmalig een opruimprofiel (bijvoorbeeld nummer `10`) samen en voer dit daarna geautomatiseerd uit.

```cmd admin
:: Stap 1: Opruimcategorieën eenmalig selecteren en opslaan als profiel 10
cleanmgr /sageset:10

:: Stap 2: Profiel 10 direct stil uitvoeren op alle lokale volumes
cleanmgr /sagerun:10
```

Wil je profiel `10` zonder GUI op meerdere werkstations klaarzetten via PowerShell, dan kun je de bijbehorende `StateFlags0010`-registerwaarden voor geselecteerde categorieën direct op `2` (ingeschakeld) zetten.

```powershell change admin
# Specifieke cleanmgr-categorieën inschakelen voor profiel 10
$categorieen = @(
    "Temporary Files",
    "Update Cleanup",
    "Delivery Optimization Files",
    "Windows Error Reporting Files",
    "Recycle Bin"
)
$basis = "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer\VolumeCaches"

foreach ($cat in $categorieen) {
    $pad = Join-Path $basis $cat
    if (Test-Path $pad) {
        Set-ItemProperty -Path $pad -Name "StateFlags0010" -Value 2 -Type DWord
    }
}
Start-Process -FilePath "cleanmgr.exe" -ArgumentList "/sagerun:10" -Wait
```

Analyseer en schoon daarna de Windows-componentenopslag (`WinSxS`) op met `DISM`.

```cmd admin
:: Componentenopslag analyseren
DISM /Online /Cleanup-Image /AnalyzeComponentStore

:: Verouderde componenten veilig opschonen
DISM /Online /Cleanup-Image /StartComponentCleanup
```

## Voorbeeld

Hieronder zie je de uitvoer van `DISM /Online /Cleanup-Image /AnalyzeComponentStore` op een Windows 11-client vóór opschoning.

```text output
Deployment Image Servicing and Management tool
Version: 10.0.22621.2792

Image Version: 10.0.22621.4317

[==========================100.0%==========================]

Component Store (WinSxS) information:

Windows Explorer Reported Size of Component Store : 12.48 GB
Actual Size of Component Store : 11.92 GB
    Shared with Windows : 6.14 GB
    Backups and Disabled Features : 5.41 GB
    Cache and Temporary Data : 378.12 MB

Date of Last Cleanup : 2026-08-14 03:12:41
Number of Reclaimable Packages : 4
Component Store Cleanup Recommended : Yes

The operation completed successfully.
```

De melding `Component Store Cleanup Recommended : Yes` en 4 terugwinbare pakketten geven aan dat `StartComponentCleanup` merkbaar schijfruimte oplevert.

## Veelvoorkomende fouten

- **Handmatig bestanden uit `C:\Windows\WinSxS` verwijderen**: dit beschadigt Windows en breekt Windows Update. Gebruik uitsluitend `DISM` voor het verkleinen van `WinSxS`.
- **Vergeten dat `/ResetBase` terugdraaien blokkeert**: gebruik `/ResetBase` pas wanneer het werkstation stabiel draait en je zeker weet dat recente cumulatieve updates niet meer verwijderd hoeven te worden.
- **`cleanmgr /sageset` starten zonder verhoogde rechten**: systeemcategorieën zoals *Windows Update-opschoning* ontbreken dan in de lijst. Start altijd als administrator.
- **Verwachten dat gebruikersprofielen worden opgeruimd**: `cleanmgr` ruimt alleen tijdelijke bestanden en systeemcaches op, geen oude gebruikersprofielen of grote downloads. Combineer dit met Opslaginzicht (Storage Sense).

## Controle achteraf

Controleer na het uitvoeren van `cleanmgr` en `DISM` de nieuwe vrije schijfruimte en verifieer dat `AnalyzeComponentStore` aangeeft dat opschoning niet langer nodig is.

```cmd admin
DISM /Online /Cleanup-Image /AnalyzeComponentStore
```

```powershell safe
Get-Volume -DriveLetter C | Select-Object DriveLetter, @{N="VrijGB";E={[math]::Round($_.SizeRemaining/1GB,2)}}
```

---
id: win-stor-onedrive-files-on-demand-attrib
title: OneDrive Files On-Demand bestandskenmerken (P pinned, U unpinned) bekijken en wijzigen met attrib
category: windows
subcategory: Opslag en Bestanden
description: Inspecteer en wijzig de OneDrive Files On-Demand status van bestanden en mappen met attrib (+P, +U) om schijfruimte vrij te maken of data lokaal offline beschikbaar te houden.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, OneDrive, CMD, PowerShell]
tags: [onedrive, files-on-demand, attrib, pinned, unpinned, schijfruimte, bestandskenmerken, cloudopslag, opslag, clientbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-onedrive-on-demand-status, windows-storage-sense-profielen-opruimen, win-stor-long-paths-260-tekens-inschakelen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met OneDrive Files On-Demand zien gebruikers al hun cloudbestanden in Windows Verkenner zonder dat alles fysiek schijfruimte inneemt. Wanneer een laptop bijna vol zit omdat grote mappen lokaal zijn gedownload, of wanneer een gebruiker vóór een reis een hele projectmap gegarandeerd offline beschikbaar wil hebben, kun je de status snel en scriptbaar beheren met `attrib`. Dat is veel sneller en betrouwbaarder dan handmatig klikken op tientallen submappen in Verkenner.

## Belangrijkste onderdelen en parameters

Windows gebruikt speciale NTFS-bestandskenmerken om aan de OneDrive-syncclient door te geven of een bestand lokaal bewaard of alleen online gehouden moet worden.

| Kenmerk / Vlag | Betekenis in OneDrive | Effect |
| --- | --- | --- |
| `P` (`+P`) | **Pinned** (Altijd op dit apparaat bewaren) | OneDrive downloadt het bestand en houdt het lokaal beschikbaar |
| `U` (`+U`) | **Unpinned** (Ruimte vrijmaken / Alleen online) | OneDrive verwijdert de lokale kopie en laat een placeholder achter |
| `O` | **Offline** (niet direct lokaal aanwezig) | Alleen-lezen statusindicator voor cloud-only placeholders |
| `/S` | Past `attrib` toe op bestanden in alle submappen | Combineer met `/D` om mappen zelf ook mee te nemen |
| `/D` | Past `attrib` ook toe op mapobjecten (alleen in combinatie met `/S`) | Zorgt dat nieuwe bestanden in de map de status erven |

## Stappenplan en commando's

Bekijk eerst de huidige kenmerken van een OneDrive-map of -bestand met `attrib`.

```cmd safe
:: Huidige OneDrive-kenmerken van bestanden in een projectmap bekijken
attrib "%OneDrive%\Projecten\*"
```

Om schijfruimte vrij te maken (bestanden omzetten naar **Alleen online**), zet je `+U` en verwijder je eventueel `-P`. Om bestanden juist **Altijd op dit apparaat** te bewaren, zet je `+P` en verwijder je `-U`.

```cmd safe
:: Ruimte vrijmaken voor een volledige map en submappen (Unpin)
attrib +U -P "%OneDrive%\Archief\*" /S /D

:: Projectmap lokaal offline beschikbaar maken en vasthouden (Pin)
attrib +P -U "%OneDrive%\Klantbezoek\*" /S /D
```

Wil je via PowerShell snel een overzicht maken van alle lokaal vastgepinde (`Pinned`) bestanden binnen OneDrive die schijfruimte verbruiken, gebruik dan `Get-ChildItem`.

```powershell safe
# Alle vastgepinde (Pinned) bestanden in OneDrive opsporen en sorteren op grootte
Get-ChildItem -Path $env:OneDrive -File -Recurse -ErrorAction SilentlyContinue |
    Where-Object { $_.Attributes -band [System.IO.FileAttributes]::Pinned } |
    Sort-Object Length -Descending |
    Select-Object -First 10 Name, @{N="GrootteMB";E={[math]::Round($_.Length/1MB,2)}}, DirectoryName
```

## Voorbeeld

Hieronder zie je de uitvoer van `attrib` voor een OneDrive-map met een mix van vastgepinde, lokaal beschikbare en alleen-online bestanden.

```text output
A        P           C:\Users\j.bakker\OneDrive - Contoso\Projecten\Offerte-2026.docx
A        U   O       C:\Users\j.bakker\OneDrive - Contoso\Projecten\Video-Demo.mp4
A                    C:\Users\j.bakker\OneDrive - Contoso\Projecten\Notities.txt
```

`Offerte-2026.docx` heeft kenmerk `P` (altijd lokaal), `Video-Demo.mp4` heeft `U` en `O` (alleen online, neemt geen lokale schijfruimte in) en `Notities.txt` is tijdelijk lokaal geopend zonder pin.

## Veelvoorkomende fouten

- **`+U` instellen zonder `-P` (of andersom)**: `P` en `U` sluiten elkaar uit. Als een bestand al `P` heeft, mislukt `attrib +U` met `Parameter format not correct` of een conflict. Gebruik altijd de combinatie `+U -P` of `+P -U`.
- **OneDrive-client draait niet of is gepauzeerd**: `attrib` past het kenmerk aan, maar pas wanneer de OneDrive-syncclient actief is worden bestanden daadwerkelijk gedownload of vrijgegeven.
- **Ruimte vrijmaken terwijl een bestand nog niet is gesynchroniseerd**: bestanden met nog niet geüploade wijzigingen worden niet omgezet naar alleen-online om dataverlies te voorkomen. Wacht tot OneDrive volledig bijgewerkt is.
- **Verkeerde omgevingsvariabele bij OneDrive voor Bedrijven**: op sommige werkstations heet de variabele `$env:OneDriveCommercial` in plaats van `$env:OneDrive`. Controleer dit met `Get-ChildItem Env:OneDrive*`.

## Controle achteraf

Controleer met `attrib` of het nieuwe kenmerk (`U` + `O` of `P`) is toegepast en of de vrije ruimte op `C:` is toegenomen.

```cmd safe
attrib "%OneDrive%\Archief\*"
```

```powershell safe
Get-Volume -DriveLetter C | Select-Object DriveLetter, @{N="VrijGB";E={[math]::Round($_.SizeRemaining/1GB,2)}}
```

---
id: win-stor-robocopy-profiel-backup-client
title: Gebruikersdata veilig kopiëren bij laptopvervanging met robocopy (exclusies, logging en hervatting)
category: windows
subcategory: Opslag en Bestanden
description: Kopieer een Windows-gebruikersprofiel betrouwbaar bij een werkplekmigratie met robocopy inclusief junction-exclusie (/XJ), filteropties, hervatbare modus en uitgebreide logging.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Robocopy, CMD, PowerShell]
tags: [robocopy, gebruikersprofiel, laptopvervanging, migratie, backup, exclusies, logging, xj, opslag, clientbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [robocopy-bestanden-kopieren, win-stor-ntfs-symbolic-links-junctions-client, win-stor-long-paths-260-tekens-inschakelen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het vervangen van een defecte of verouderde laptop moet je gebruikersbestanden (zoals `Desktop`, `Documents`, `Downloads`, `Pictures` en specifieke applicatiedata) volledig en aantoonbaar veiligstellen. Kopiëren via Windows Verkenner stopt vaak bij vergrendelde bestanden, lange paden of systeemjunctions. Met `robocopy` kopieer je gebruikersdata betrouwbaar met automatische herhaling, uitsluiting van cache- en systeembestanden, multi-threading en een volledig logboek als bewijs van overdracht.

## Belangrijkste onderdelen en parameters

Voor een schone profielkopie zonder oneindige lussen of vastlopers op vergrendelde registerbestanden zijn de juiste uitsluitingen essentieel.

| Parameter | Functie | Waarom nodig bij profielback-up |
| --- | --- | --- |
| `/E` | Kopieert alle submappen, inclusief lege mappen | Behoudt de volledige mappenstructuur van de gebruiker |
| `/XJ` | Sluit NTFS Junction Points uit | Voorkomt oneindige lussen in `Application Data` en `Local Settings` |
| `/COPY:DAT` / `/DCOPY:DAT` | Kopieert data, kenmerken en tijdstempels | Behoudt originele aanmaak- en wijzigingsdatums zonder oude SID-ACL's mee te nemen |
| `/R:2 /W:5` | Maximaal 2 herpogingen met 5 seconden wachttijd | Voorkomt dat `robocopy` uren blijft hangen (standaard is 1 miljoen pogingen) |
| `/MT:16` | Kopieert met 16 gelijktijdige threads | Versnelt kopiëren van duizenden kleine bestanden aanzienlijk |
| `/Z` | Hervatbare modus bij onderbroken verbinding | Hervat grote bestanden bij kopie naar netwerkshare of instabiele USB |
| `/XD` en `/XF` | Sluit opgegeven mappen en bestanden uit | Slaat `NTUSER.DAT`, browsercaches en `Temp` veilig over |
| `/LOG+:<pad>` / `/TEE` | Schrijft resultaat naar logbestand én scherm | Levert controleerbaar bewijs van gekopieerde en mislukte bestanden |

## Stappenplan en commando's

Maak eerst een doelmap aan op de externe schijf of netwerkshare en voer een proefdraai (`/L`) uit of start direct de volledige kopie vanuit een verhoogde sessie.

```cmd admin
:: Gebruikersprofiel veilig kopiëren naar een externe schijf met exclusies en logging
robocopy "C:\Users\j.bakker" "E:\Migratie\j.bakker" /E /COPY:DAT /DCOPY:DAT /XJ /R:2 /W:5 /MT:16 /NP /TEE ^
  /XD "AppData\Local\Temp" "AppData\Local\Microsoft\Windows\INetCache" "AppData\Local\Packages" "AppData\Local\CrashDumps" ^
  /XF "NTUSER.DAT*" "UsrClass.dat*" "*.tmp" "desktop.ini" "thumbs.db" ^
  /LOG:"E:\Migratie\j.bakker-backup.log"
```

Kopieer je over het netwerk naar een fileserver, vervang dan `/MT:16` eventueel door `/Z` (of combineer met een lager aantal threads zoals `/MT:8 /Z`) zodat grote bestanden bij een korte netwerkonderbreking kunnen hervatten.

```powershell safe
# Robocopy-exitcode interpreteren in een PowerShell-migratiescript
# Exitcodes 0 t/m 7 betekenen succes; 8 of hoger duidt op kopieerfouten
$bron = "C:\Users\j.bakker\Documents"
$doel = "E:\Migratie\j.bakker\Documents"
robocopy $bron $doel /E /COPY:DAT /DCOPY:DAT /XJ /R:2 /W:5 /MT:8 /NP /LOG:"E:\Migratie\documents.log"

if ($LASTEXITCODE -le 7) {
    Write-Output "Kopie geslaagd (Robocopy exitcode: $LASTEXITCODE)"
} else {
    Write-Warning "Er zijn fouten opgetreden (Robocopy exitcode: $LASTEXITCODE). Controleer het logboek."
}
```

## Voorbeeld

Hieronder zie je de samenvatting onderaan het Robocopy-logboek na een geslaagde profielkopie.

```text output
               Total    Copied   Skipped  Mismatch    FAILED    Extras
    Dirs :      1248      1248         0         0         0         0
   Files :     18432     18429         3         0         0         0
   Bytes :  24.61 g   24.60 g   11.42 m         0         0         0
   Times :   0:04:18   0:03:52                       0:00:00   0:00:26

   Ended : dinsdag 15 december 2026 10:42:19
```

De kolom `FAILED` staat op `0` voor zowel mappen als bestanden; de 3 overgeslagen bestanden zijn uitgesloten of ongewijzigde bestanden.

## Veelvoorkomende fouten

- **`/XJ` vergeten bij een gebruikersprofiel**: `robocopy` volgt dan Windows-junctions zoals `C:\Users\j.bakker\Application Data`, wat leidt tot een eindeloze herhaling van submappen en een volle doelschijf.
- **`/MIR` gebruiken bij het terugzetten op een nieuwe laptop**: `/MIR` verwijdert bestanden in de doelmap die niet in de bron staan, waardoor nieuwe standaardmappen of OneDrive-bestanden op de nieuwe laptop gewist kunnen worden. Gebruik bij migratie `/E` in plaats van `/MIR`.
- **Standaard `/R` en `/W` niet aanpassen**: zonder `/R:2 /W:5` probeert `robocopy` een vergrendeld bestand 1.000.000 keer met 30 seconden pauze, waardoor het script lijkt te hangen.
- **Exitcode 1 als fout behandelen**: bij `robocopy` betekent exitcode `1` dat bestanden succesvol zijn gekopieerd (en `0` dat alles al synchroon was). Pas vanaf exitcode `8` is er sprake van een echte fout.

## Controle achteraf

Controleer het logboek op eventuele foutregels (`ERROR`) en vergelijk het aantal gekopieerde bestanden en de samenvatting.

```powershell safe
# Eventuele foutmeldingen en de eindtabel uit het logboek uitlezen
Select-String -Path "E:\Migratie\j.bakker-backup.log" -Pattern "ERROR" | Select-Object -First 20
Get-Content -Path "E:\Migratie\j.bakker-backup.log" -Tail 12
```
