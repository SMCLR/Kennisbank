---
id: windows-diskpart-schijfbeheer
title: Schijfbeheer en partitioneren met DiskPart en PowerShell
category: windows
subcategory: Opslag en schijven
description: Schijven initialiseren, partitioneren, formatteren, vergroten en opschonen in Windows met DiskPart en de PowerShell Storage-module.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows, DiskPart, PowerShell, Storage]
tags: [diskpart, schijfbeheer, disk management, diskmgmt.msc, partitie, partitioneren, gpt, mbr, volume, formatteren, format, ntfs, fat32, exfat, clean, shrink, extend, assign, driveletter, schijfletter, Get-Disk, Get-Partition, Get-Volume, Initialize-Disk, New-Partition, Format-Volume, usb]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-opstartproblemen-bcdedit-winre, windows-bitlocker-schijfversleuteling, schijf-vol-windows-diagnosepad, wsrv-troubleshoot-sfc-dism-component-store, linux-schijfbeheer-lsblk-df-du]
rights: Administratorrechten vereist voor DiskPart en schijfbeheer-cmdlets
status: general
errorcodes: [Virtual Disk Service error, Clean is not allowed, Not enough usable space]
source: Microsoft Learn - diskpart | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/diskpart | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Storage module (PowerShell) | https://learn.microsoft.com/en-us/powershell/module/storage/ | official | niet live gecontroleerd (2026-12)
---
## Doel / Wanneer gebruik je dit

Met DiskPart (`diskpart.exe`) en de PowerShell-module `Storage` beheer je fysieke schijven, partities en volumes rechtstreeks vanaf de opdrachtregel. Dat is handig op werkplekken en servers wanneer de grafische tool Schijfbeheer (`diskmgmt.msc`) te beperkt is, of helemaal niet beschikbaar is.

Gebruik deze aanpak in de volgende situaties:

- Een nieuwe interne SSD/HDD of virtuele schijf initialiseren, partitioneren en formatteren.
- Een USB-stick volledig opschonen (inclusief verborgen of niet-Windows-partities) voor een installatiemedium.
- Een volume uitbreiden of verkleinen wanneer de schijfruimte opraakt of opnieuw verdeeld moet worden.
- Een ontbrekende schijfletter toekennen of een schijf vanuit de Windows Recovery Environment (WinRE) of Windows PE inspecteren.
- Schijfconfiguratie herhaalbaar automatiseren in een PowerShell-script.

## MBR versus GPT en keuze van hulpmiddel

Voordat je een nieuwe schijf initialiseert, kies je de partitiestijl. Op moderne Windows 10/11-systemen met UEFI is **GPT** vrijwel altijd de juiste keuze.

| Eigenschap | MBR (Master Boot Record) | GPT (GUID Partition Table) |
| --- | --- | --- |
| Maximale schijfgrootte | 2 TB | Praktisch onbeperkt (tot in zettabytes) |
| Maximaal aantal primaire partities | 4 (of 3 primair + 1 uitgebreid) | 128 in Windows |
| Firmware-modus voor opstartschijf | Legacy BIOS | UEFI |
| Redundantie partitietabel | Nee (een kopie vooraan op de schijf) | Ja (kopie vooraan en achteraan, met CRC-controle) |
| Aanbevolen voor | Oudere BIOS-systemen of oude media | Alle moderne Windows 10/11 en Server-systemen |

Ook het hulpmiddel kies je op basis van je situatie:

| Hulpmiddel | Sterk punt | Beperking |
| --- | --- | --- |
| Schijfbeheer (`diskmgmt.msc`) | Visueel overzicht, veilig voor standaardacties | Kan beschermde herstelpartities niet verwijderen; werkt niet in WinRE |
| DiskPart (`diskpart.exe`) | Werkt overal (ook in WinRE/WinPE en Server Core), kan alles opschonen | Interactief, minder geschikt voor objectgerichte scripts, foutgevoelig bij verkeerd schijfnummer |
| PowerShell (`Storage`-module) | Objectgericht, leesbaar, ideaal voor scripts en rapportage | Niet altijd volledig beschikbaar in kale WinPE-omgevingen |

## Werkwijze en commando's

### 1. Veilig inspecteren voordat je iets wijzigt

Controleer altijd eerst welke schijven, partities en volumes aanwezig zijn en welk nummer bij de doelschijf hoort. Let op de grootte en of een schijf de opstart- of systeempartitie bevat.

Inspectie in PowerShell (alleen lezen):

```powershell safe admin
Get-Disk | Select-Object Number, FriendlyName, PartitionStyle, OperationalStatus, @{Name='SizeGB';Expression={[math]::Round($_.Size/1GB,1)}}
Get-Partition | Sort-Object DiskNumber, PartitionNumber
Get-Volume | Select-Object DriveLetter, FileSystemLabel, FileSystem, HealthStatus, @{Name='SizeGB';Expression={[math]::Round($_.Size/1GB,1)}}, @{Name='FreeGB';Expression={[math]::Round($_.SizeRemaining/1GB,1)}}
```

Inspectie in DiskPart (start eerst `diskpart` vanuit een verhoogde opdrachtprompt; onderstaande opdrachten typ je bij de `DISKPART>`-prompt):

```cmd safe admin
diskpart
list disk
list volume
select disk 1
detail disk
list partition
exit
```

Belangrijkste inspectie-opties in DiskPart:

- `list disk`: toont alle aangesloten schijven met nummer, status, grootte en of de schijf GPT is (`*` in de kolom `Gpt`).
- `list volume`: toont alle volumes met schijfletter, label, bestandssysteem en type (zoals `System`, `Boot`, `Hidden`).
- `detail disk`: toont hardwaremodel, schijf-ID, alleen-lezenstatus en gekoppelde volumes op de geselecteerde schijf.

### 2. Nieuwe of hergebruikte schijf volledig opschonen en inrichten met DiskPart

Gebruik dit stappenplan alleen op een lege schijf of een schijf waarvan alle gegevens weg mogen (bijvoorbeeld een nieuwe tweede SSD of een USB-stick).

```cmd danger admin
diskpart
list disk
select disk 1
clean
convert gpt
create partition primary
format fs=ntfs quick label="Data"
assign letter=D
exit
```

Uitleg van de opdrachten:

- `select disk 1`: maakt schijf 1 actief voor alle vervolgcommando's. Controleer het nummer dubbel met `list disk`.
- `clean`: wist alle partitie- en volume-informatie van de geselecteerde schijf direct, zonder bevestigingsvraag. Met `clean all` wordt elke sector met nullen overschreven (duurt lang).
- `convert gpt`: zet de schijf om naar GPT (voor USB-sticks op oudere apparaten kun je `convert mbr` en `fs=fat32` of `fs=exfat` kiezen).
- `create partition primary`: maakt een primaire partitie over alle beschikbare ruimte. Met `size=51200` geef je een vaste grootte in MB op (50 GB).
- `format fs=ntfs quick label="Data"`: voert een snelle NTFS-formattering uit met volumelabel `Data`.
- `assign letter=D`: koppelt een specifieke vrije schijfletter (laat `letter=D` weg voor automatische toewijzing).

### 3. Hetzelfde proces met PowerShell (aanbevolen voor scripts)

Met de `Storage`-cmdlets kun je een nieuwe, nog niet geinitialiseerde schijf (`RAW`) in een paar overzichtelijke stappen inrichten.

```powershell change admin
# Schijf 1 initialiseren als GPT
Initialize-Disk -Number 1 -PartitionStyle GPT

# Partitie aanmaken met maximale grootte en automatisch een schijfletter toewijzen
$part = New-Partition -DiskNumber 1 -UseMaximumSize -AssignDriveLetter

# Volume formatteren als NTFS
Format-Volume -Partition $part -FileSystem NTFS -NewFileSystemLabel "Data" -Confirm:$false
```

Bestaande partitie uitbreiden nadat er niet-toegewezen ruimte direct achter de partitie beschikbaar is (bijvoorbeeld na het vergroten van een virtuele schijf):

```powershell change admin
$size = Get-PartitionSupportedSize -DriveLetter D
Resize-Partition -DriveLetter D -Size $size.SizeMax
```

Schijfletter wijzigen of een partitie verkleinen in DiskPart:

```cmd change admin
diskpart
select volume 3
assign letter=E
shrink desired=20480
exit
```

> [!INFO] Bij `shrink desired=20480` wordt geprobeerd 20480 MB (20 GB) aan het einde van het volume vrij te maken. Voer eerst `shrink querymax` uit om te zien hoeveel ruimte Windows veilig kan losmaken zonder onverplaatsbare bestanden te raken.

## Voorbeeld / Voorbeelduitvoer

Voorbeelduitvoer van `list disk` en `list volume` in DiskPart op een werkstation met een opstart-SSD en een nieuw toegevoegde dataschijf:

```text output
DISKPART> list disk

  Disk ###  Status         Size     Free     Dyn  Gpt
  --------  -------------  -------  -------  ---  ---
  Disk 0    Online          238 GB      0 B        *
  Disk 1    Online          500 GB   500 GB

DISKPART> list volume

  Volume ###  Ltr  Label        Fs     Type        Size     Status     Info
  ----------  ---  -----------  -----  ----------  -------  ---------  --------
  Volume 0     C   Windows      NTFS   Partition    237 GB  Healthy    Boot
  Volume 1         SYSTEM       FAT32  Partition    100 MB  Healthy    System
  Volume 2         Recovery     NTFS   Partition    650 MB  Healthy    Hidden
```

Voorbeelduitvoer van `Get-Disk` in PowerShell nadat schijf 1 als GPT is geinitialiseerd:

```text output
Number FriendlyName         PartitionStyle OperationalStatus SizeGB
------ ------------         -------------- ----------------- ------
     0 NVMe SSD 256GB       GPT            Online             238.5
     1 Virtual Data Disk    GPT            Online             500.0
```

## Veelvoorkomende fouten

- **Verkeerde schijf gewist met `clean`.** DiskPart vraagt geen bevestiging na `clean`. Kijk altijd naar zowel het schijfnummer als de exacte capaciteit (`Size`) en voer eerst `detail disk` uit.
- **Volume uitbreiden lukt niet ondanks vrije ruimte.** In Windows moet niet-toegewezen ruimte direct *rechts* naast de partitie liggen. Vaak zit de Windows-herstelpartitie (`Recovery`) ertussen. Verplaats of herbouw de herstelpartitie alleen met een getest plan en recente back-up.
- **Schijf staat op Alleen-lezen (`Read-only`) of `Offline`.** Nieuwe SAN- of iSCSI-schijven en sommige USB-sticks komen soms offline of alleen-lezen binnen. Gebruik in DiskPart `online disk` en `attributes disk clear readonly` (of in PowerShell `Set-Disk -Number 1 -IsOffline $false -IsReadOnly $false`).
- **`Virtual Disk Service error: Clean is not allowed on the disk containing the current boot...`** Windows blokkeert `clean` op de schijf waarvan het besturingssysteem op dat moment draait. Dat is een beveiliging; controleer of je het juiste schijfnummer hebt geselecteerd.
- **Schijf boven 2 TB toont maar 2 TB bruikbare ruimte.** De schijf gebruikt MBR in plaats van GPT. Maak een back-up van eventuele data, wis de schijf (`clean`) en zet deze om met `convert gpt`.
- **USB-stick of schijf is wel zichtbaar in Schijfbeheer maar niet in Verkenner.** Het volume heeft geen schijfletter. Wijs er een toe met `assign` in DiskPart of `Add-PartitionAccessPath` in PowerShell.

## Controle achteraf

1. Controleer met `Get-Volume` (of `list volume`) dat het nieuwe volume de status `Healthy`, het juiste bestandssysteem (`NTFS` of `exFAT`) en de verwachte schijfletter heeft.
2. Test of je een testbestand kunt aanmaken en verwijderen op het nieuwe volume.
3. Controleer bij een uitgebreid volume of de vrije ruimte in Verkenner en `Get-Volume` daadwerkelijk is toegenomen.

> [!GEVAAR] De opdrachten `clean`, `clean all`, `delete partition override` en `Clear-Disk` verwijderen data onomkeerbaar. Maak bij twijfel altijd eerst een back-up of VM-snapshot voordat je partities aanpast.

---
id: windows-bitlocker-schijfversleuteling
title: BitLocker-schijfversleuteling beheren met manage-bde en PowerShell
category: windows
subcategory: Beveiliging en versleuteling
description: Stations versleutelen met BitLocker, de status en TPM controleren, herstelsleutels veiligstellen in Active Directory of Entra ID, en bescherming tijdelijk pauzeren bij onderhoud.
kind: procedure
platform: Windows 10/11 Pro/Enterprise/Education
difficulty: gemiddeld
tech: [Windows, BitLocker, TPM, PowerShell, CMD]
tags: [bitlocker, versleuteling, encryptie, encryption, manage-bde, Get-BitLockerVolume, Enable-BitLocker, Suspend-BitLocker, Resume-BitLocker, Disable-BitLocker, Backup-BitLockerKeyProtector, herstelsleutel, recovery key, tpm, Get-Tpm, xts-aes, bios update, laptop beveiligen, winre]
wp: [B1-K1-W3, P2-K2-W1, B1-K1-W1]
related: [windows-diskpart-schijfbeheer, windows-opstartproblemen-bcdedit-winre, hardening-checklist-windows-linux, intune-apparaatbeheer-concept, password-hashing-encryptie-symmetrisch-asymmetrisch]
rights: Administratorrechten vereist voor manage-bde en BitLocker-cmdlets
status: general
errorcodes: [BitLocker recovery, TPM is not ready, The volume is locked]
source: Microsoft Learn - manage-bde | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/manage-bde | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - BitLocker PowerShell-module | https://learn.microsoft.com/en-us/powershell/module/bitlocker/ | official | niet live gecontroleerd (2026-12)
---
## Doel / Wanneer gebruik je dit

BitLocker versleutelt volledige volumes (standaard het besturingssysteemstation `C:`, maar ook vaste dataschijven en verwisselbare media met BitLocker To Go). Als een laptop wordt gestolen of verloren raakt, kan niemand de bestanden lezen door de SSD in een andere computer te plaatsen of vanaf een USB-stick op te starten.

Gebruik deze procedure en commando's wanneer je:

- Controleert of werkplekken en laptops voldoen aan het beveiligings- en AVG-beleid.
- BitLocker inschakelt op een Windows Pro/Enterprise-werkplek en de 48-cijferige herstelsleutel veiligstelt.
- BitLocker tijdelijk moet pauzeren voor een BIOS/UEFI-update, moederbordwissel of opstartherstel.
- Een vergrendeld station moet ontgrendelen vanuit de Windows Recovery Environment (WinRE).

## Vereisten en sleutelbeschermers

Voor volledig BitLocker-beheer gelden een paar randvoorwaarden:

- **Windows-editie:** Volledig BitLocker-beheer via GPO, Intune, `manage-bde` en PowerShell is beschikbaar op Windows 10/11 Pro, Enterprise en Education.
- **Hardware:** Een ingeschakelde TPM (bij voorkeur TPM 2.0) en UEFI-opstartmodus met Secure Boot zijn de standaard voor moderne apparaten.
- **Herstelopslag:** Sla de 48-cijferige herstelsleutel altijd centraal op in Active Directory, Microsoft Entra ID (via Intune) of een goedgekeurde wachtwoordkluis.

> [!VERIFIEER] Op Windows 11 (onder andere vanaf versie 24H2) kan Microsoft op geschikte hardware automatisch Apparaatversleuteling (Device Encryption) inschakelen na aanmelding met een Microsoft- of werkaccount, ook op Home-edities. Controleer voor jouw Windows-build en organisatiebeleid hoe automatische versleuteling en sleutelescrow in Entra ID zijn ingericht.

BitLocker kan meerdere sleutelbeschermers (key protectors) tegelijk aan een volume koppelen:

| Beschermer | Werking | Praktijkgebruik |
| --- | --- | --- |
| `Tpm` | Ontgrendelt automatisch als opstartintegriteit en hardware kloppen | Standaard op zakelijke laptops |
| `TpmPin` | Combineert TPM met een opstart-PIN voor het laden van Windows | Extra beveiliging voor laptops met zeer gevoelige data |
| `RecoveryPassword` | 48-cijferige herstelsleutel voor noodtoegang | Altijd toevoegen en centraal back-uppen |
| `ExternalKey` | Sleutelbestand op USB-stick | Minder gangbaar op laptops; soms voor servers zonder TPM |

## Commando's

### 1. Status van BitLocker en TPM controleren

Controleer eerst of de TPM klaar is voor gebruik en wat de huidige versleutelingsstatus is.

```powershell safe admin
Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled, TpmActivated, ManufacturerIdTxt
Get-BitLockerVolume | Select-Object MountPoint, VolumeStatus, ProtectionStatus, EncryptionPercentage, EncryptionMethod
```

Hetzelfde overzicht met `manage-bde` (werkt ook in CMD en WinRE):

```cmd safe admin
manage-bde -status
```

### 2. Herstelsleutel opvragen en back-uppen naar Active Directory of Entra ID

Zorg vooraf dat het groepsbeleid herstelgegevens in AD laat opslaan (*Computerconfiguratie > Beheersjablonen > Windows-onderdelen > BitLocker-stationsversleuteling*), anders mislukt de back-up naar AD of ontbreekt de sleutel bij het computerobject.

Bekijk alle gekoppelde sleutelbeschermers (inclusief de Key Protector ID en de 48-cijferige herstelsleutel):

```cmd safe admin
manage-bde -protectors -get C:
```

Of via PowerShell:

```powershell safe admin
(Get-BitLockerVolume -MountPoint 'C:').KeyProtector | Select-Object KeyProtectorId, KeyProtectorType, RecoveryPassword
```

Back-up de herstelsleutel van een domeinlid naar Active Directory (vervang het ID door de waarde van het type `RecoveryPassword`):

```powershell change admin
$vol = Get-BitLockerVolume -MountPoint 'C:'
$rp = $vol.KeyProtector | Where-Object { $_.KeyProtectorType -eq 'RecoveryPassword' }
Backup-BitLockerKeyProtector -MountPoint 'C:' -KeyProtectorId $rp.KeyProtectorId
```

Voor apparaten die aan Microsoft Entra ID (Azure AD) zijn gekoppeld:

```powershell change admin
$vol = Get-BitLockerVolume -MountPoint 'C:'
$rp = $vol.KeyProtector | Where-Object { $_.KeyProtectorType -eq 'RecoveryPassword' }
BackupToAAD-BitLockerKeyProtector -MountPoint 'C:' -KeyProtectorId $rp.KeyProtectorId
```

### 3. BitLocker inschakelen

Schakel BitLocker in op `C:` met een herstelwachtwoord en TPM-beschermer. `-UsedSpaceOnly` versleutelt op een nieuwe pc alleen gebruikte sectoren en is daardoor veel sneller; kies op een eerder gebruikte pc liever volledige schijfversleuteling (laat `-UsedSpaceOnly` weg).

```powershell change admin
# Eerst een 48-cijferige herstelsleutel toevoegen en opslaan
Add-BitLockerKeyProtector -MountPoint 'C:' -RecoveryPasswordProtector

# Versleuteling starten met TPM en XtsAes256
Enable-BitLocker -MountPoint 'C:' -EncryptionMethod XtsAes256 -UsedSpaceOnly -TpmProtector
```

> [!TIP] Op nieuw ingerichte werkplekken kan `Enable-BitLocker` vragen om een herstart voor de hardwaretest (`-SkipHardwareTest` slaat die test over, maar een eenmalige test na uitrol voorkomt verrassingen).

### 4. Tijdelijk pauzeren voor BIOS/UEFI-update of onderhoud

Pauzeren (`Suspend`) ontsleutelt de schijf niet, maar stelt de bescherming tijdelijk beschikbaar in ongecodeerde vorm zodat een firmware-update geen BitLocker-herstelscherm veroorzaakt. Met `-RebootCount 1` wordt de bescherming na een herstart automatisch weer actief.

```powershell change admin
Suspend-BitLocker -MountPoint 'C:' -RebootCount 1
```

Handmatig hervatten als de bescherming nog gepauzeerd staat:

```powershell change admin
Resume-BitLocker -MountPoint 'C:'
```

### 5. Vergrendeld station ontgrendelen in WinRE of uitschakelen

Als Windows niet meer opstart en WinRE om de sleutel vraagt, ontgrendel je het volume vanaf de WinRE-opdrachtprompt met de 48-cijferige herstelsleutel:

```cmd change admin
manage-bde -unlock C: -RecoveryPassword 111111-222222-333333-444444-555555-666666-777777-888888
```

BitLocker volledig uitschakelen en de schijf ontsleutelen (kan lang duren en verwijdert de beveiliging tegen fysieke diefstal):

```powershell danger admin
Disable-BitLocker -MountPoint 'C:'
```

## Voorbeeld / Voorbeelduitvoer

Voorbeelduitvoer van `manage-bde -status` op laptop `LAPTOP-042`:

```text output
BitLocker Drive Encryption: Configuration Tool version 10.0.22621
Copyright (C) 2013 Microsoft Corporation. All rights reserved.

Volume C: [Windows]
[OS Volume]

    Size:                 475.81 GB
    BitLocker Version:    2.0
    Conversion Status:    Used Space Only Encrypted
    Percentage Encrypted: 100.0%
    Encryption Method:    XTS-AES 256
    Protection Status:    Protection On
    Lock Status:          Unlocked
    Identification Field: Unknown
    Key Protectors:
        TPM
        Numerical Password
```

## Veelvoorkomende fouten

- **BitLocker-herstelscherm na BIOS/UEFI-update of dockingstation-wijziging.** Firmware-updates veranderen PCR-waarden in de TPM. Pauzeer BitLocker voortaan vooraf met `Suspend-BitLocker -MountPoint 'C:' -RebootCount 1`.
- **Herstelsleutel wordt niet geaccepteerd.** Controleer of de eerste 8 tekens van de **Recovery Key ID** op het blauwe herstelscherm overeenkomen met de Key ID in Active Directory of Microsoft Entra ID. Een apparaat kan meerdere historische sleutels in het portaal hebben.
- **`Protection Status: Protection Off` terwijl `Percentage Encrypted: 100.0%`.** De schijf is wel versleuteld, maar BitLocker staat gepauzeerd (bijvoorbeeld na een uitrol of onafgemaakte wachtstand). Activeer de bescherming met `Resume-BitLocker -MountPoint 'C:'` en controleer of er een `RecoveryPassword`-beschermer gekoppeld is.
- **`TPM is not ready` of geen TPM gevonden.** Controleer in de UEFI/BIOS-instellingen of `TPM` (Intel PTT of AMD fTPM) is ingeschakeld. Op virtuele machines (Hyper-V/VMware) moet een virtuele TPM aan de VM worden toegevoegd.
- **Herstelsleutel kwijt.** Zonder geldige herstelsleutel of werkende TPM-ontgrendeling is de data op een BitLocker-station cryptografisch niet terug te halen.

## Controle achteraf

1. Voer `Get-BitLockerVolume -MountPoint 'C:'` uit en controleer dat `VolumeStatus` op `FullyEncrypted` staat, `EncryptionPercentage` op `100` en `ProtectionStatus` op `On`.
2. Controleer met `manage-bde -protectors -get C:` dat zowel `TPM` als `Numerical Password` aanwezig zijn.
3. Controleer in Active Directory (tabblad **BitLocker Recovery** op het computerobject) of in Microsoft Entra ID / Intune dat de Key ID overeenkomt met het apparaat.

> [!GEVAAR] Bewaar een BitLocker-herstelsleutel nooit als tekstbestand op het versleutelde station zelf. Zonder externe kopie in Active Directory, Entra ID of een beheerde kluis leidt een hardwarestoring tot definitief gegevensverlies.

---
id: windows-register-reg-commando
title: Windows-register beheren met reg.exe, Regedit en PowerShell
category: windows
subcategory: Systeembeheer
description: Registersleutels en -waarden veilig back-uppen, opvragen, aanpassen en verwijderen met reg.exe en PowerShell, inclusief root-hives, waardetypen en 32/64-bit omleiding.
kind: reference
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows, Registry, CMD, PowerShell]
tags: [register, registry, regedit, reg.exe, reg query, reg add, reg delete, reg export, reg import, hklm, hkcu, hkcr, hku, hkcc, reg_sz, reg_dword, reg_qword, reg_expand_sz, Get-ItemProperty, Set-ItemProperty, New-ItemProperty, Remove-ItemProperty, wow6432node, sleutel, waarde, policies]
wp: [B1-K1-W3, B1-K1-W1, P2-K1-W2]
related: [gpupdate-gpresult, gpo-beheer-powershell, gebruikersprofiel-corrupt-tijdelijk-profiel, cmd-basiscommandos-naslag, windows-opstartproblemen-bcdedit-winre]
rights: Standaardgebruiker voor HKCU; Administratorrechten vereist voor HKLM en systeemwijde sleutels
status: general
errorcodes: [ERROR: Access is denied, Unable to find the specified registry key]
source: Microsoft Learn - reg commands | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/reg | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Working with Registry Entries (PowerShell) | https://learn.microsoft.com/en-us/powershell/scripting/samples/working-with-registry-entries | official | niet live gecontroleerd (2026-12)
---
## Doel / Wanneer gebruik je dit

Het Windows-register is een hierarchische database waarin Windows, stuurprogramma's, services en applicaties hun configuratie opslaan. In de praktijk pas je het register vooral via Groepsbeleid (GPO) of Intune aan, maar tijdens troubleshooting, inventarisatie en scripting gebruik je vaak `reg.exe` of PowerShell.

Gebruik dit overzicht wanneer je:

- Wilt controleren of een GPO- of Intune-instelling daadwerkelijk op de client is doorgevoerd (bijvoorbeeld onder `Policies`).
- Een registerinstelling snel, foutloos en reproduceerbaar via de opdrachtregel wilt uitlezen of aanpassen.
- Een sleutel wilt back-uppen voordat je een wijziging test.
- Opstartitems, geinstalleerde software-ingangen of gebruikersprofielpaden (`ProfileList`) wilt inspecteren.

## Root-hives en waardetypen

Het register is opgebouwd uit vijf hoofdtakken (root-hives):

| Afkorting | Volledige naam | PowerShell-drive | Doel |
| --- | --- | --- | --- |
| `HKLM` | `HKEY_LOCAL_MACHINE` | `HKLM:\` | Systeemwijde instellingen voor alle gebruikers, hardware en services |
| `HKCU` | `HKEY_CURRENT_USER` | `HKCU:\` | Instellingen van de momenteel aangemelde gebruiker |
| `HKCR` | `HKEY_CLASSES_ROOT` | (via `New-PSDrive`) | Bestandskoppelingen en COM-registraties (samengesteld uit HKLM en HKCU) |
| `HKU` | `HKEY_USERS` | (via `New-PSDrive`) | Alle geladen gebruikersprofielen op het systeem (op basis van SID) |
| `HKCC` | `HKEY_CURRENT_CONFIG` | (via `New-PSDrive`) | Huidig actief hardwareprofiel (verwijzing naar een deel van HKLM) |

Veelgebruikte waardetypen in het register:

| Type in `reg.exe` | Type in PowerShell | Betekenis en voorbeeld |
| --- | --- | --- |
| `REG_SZ` | `String` | Gewone tekst, zoals een pad of servernaam |
| `REG_EXPAND_SZ` | `ExpandString` | Tekst met omgevingsvariabelen zoals `%SystemRoot%` |
| `REG_DWORD` | `DWord` | 32-bits geheel getal (vaak `0` = uit, `1` = aan) |
| `REG_QWORD` | `QWord` | 64-bits geheel getal |
| `REG_MULTI_SZ` | `MultiString` | Meerdere tekstregels in een waarde |
| `REG_BINARY` | `Binary` | Ruwe hexadecimale binaire gegevens |

## Commando's

### 1. Veilig uitlezen en zoeken

Een sleutel en alle waarden bekijken met `reg query` (voeg `/s` toe om subsleutels mee te nemen, of `/v Naam` voor een specifieke waarde):

```cmd safe
reg query "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Run"
reg query "HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate" /s
```

Zoeken naar een tekst of waardenaam binnen een deel van het register (`/f` = zoekterm):

```cmd safe
reg query "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList" /s /f "j.jansen"
```

Hetzelfde uitlezen in PowerShell:

```powershell safe
Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run'
Get-ItemPropertyValue -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' -Name 'ProductName'
```

### 2. Altijd eerst een back-up maken (`reg export`)

Exporteer altijd de te wijzigen sleutel naar een `.reg`-bestand voordat je iets aanpast of verwijdert.

```cmd safe admin
mkdir C:\Temp 2>nul
reg export "HKLM\SOFTWARE\Contoso\ClientApp" "C:\Temp\ClientApp-backup.reg" /y
```

Terugzetten van die back-up als een wijziging ongewenste gevolgen heeft:

```cmd change admin
reg import "C:\Temp\ClientApp-backup.reg"
```

### 3. Sleutels en waarden toevoegen of wijzigen

Een DWORD-waarde toevoegen of bijwerken met `reg add` (`/v` = waardenaam, `/t` = type, `/d` = gegevens, `/f` = overschrijven zonder vraag):

```cmd change admin
reg add "HKLM\SOFTWARE\Contoso\ClientApp" /v "LogLevel" /t REG_DWORD /d 2 /f
reg add "HKLM\SOFTWARE\Contoso\ClientApp" /v "ServerUrl" /t REG_SZ /d "https://app.contoso.local" /f
```

Hetzelfde in PowerShell (maak eerst de sleutel aan als die nog niet bestaat):

```powershell change admin
$path = 'HKLM:\SOFTWARE\Contoso\ClientApp'
if (-not (Test-Path -Path $path)) {
    New-Item -Path $path -Force | Out-Null
}
New-ItemProperty -Path $path -Name 'LogLevel' -Value 2 -PropertyType DWord -Force
Set-ItemProperty -Path $path -Name 'ServerUrl' -Value 'https://app.contoso.local'
```

### 4. Waarde of sleutel verwijderen

Verwijder bij voorkeur alleen een losse waarde (`/v`). Het weglaten van `/v` verwijdert de hele sleutel inclusief subsleutels.

```cmd danger admin
reg delete "HKLM\SOFTWARE\Contoso\ClientApp" /v "LogLevel" /f
```

In PowerShell:

```powershell danger admin
Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Contoso\ClientApp' -Name 'LogLevel'
```

### 5. 32-bit versus 64-bit registerweergave

Op 64-bits Windows worden 32-bits programma's onder `HKLM\SOFTWARE` omgeleid naar `HKLM\SOFTWARE\WOW6432Node`. Gebruik bij `reg.exe` zo nodig `/reg:64` of `/reg:32` om expliciet de gewenste weergave te raadplegen, bijvoorbeeld als je vanuit een 32-bits script-engine werkt:

```cmd safe
reg query "HKLM\SOFTWARE\Contoso\ClientApp" /reg:64
reg query "HKLM\SOFTWARE\Contoso\ClientApp" /reg:32
```

## Voorbeeld / Voorbeelduitvoer

Voorbeelduitvoer van `reg query` op een eigen applicatiesleutel op werkstation `WKS-BEHEER01`:

```text output
HKEY_LOCAL_MACHINE\SOFTWARE\Contoso\ClientApp
    LogLevel    REG_DWORD    0x2
    ServerUrl    REG_SZ    https://app.contoso.local
```

Voorbeelduitvoer van `Get-ItemProperty` in PowerShell:

```text output
LogLevel     : 2
ServerUrl    : https://app.contoso.local
PSPath       : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SOFTWARE\Contoso\ClientApp
PSParentPath : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SOFTWARE\Contoso
PSChildName  : ClientApp
PSDrive      : HKLM
PSProvider   : Microsoft.PowerShell.Core\Registry
```

## Veelvoorkomende fouten

- **Handmatige aanpassing verdwijnt na 90 minuten of na `gpupdate`.** Sleutels onder `SOFTWARE\Policies` worden door Groepsbeleid beheerd en bij de volgende verversing overschreven. Pas de instelling in de GPO of Intune-policy aan in plaats van lokaal.
- **`ERROR: Access is denied.`** Je probeert `HKLM` te wijzigen zonder verhoogde opdrachtprompt/PowerShell, of de sleutel is eigendom van `TrustedInstaller` of beschermd door Tamper Protection.
- **Waarde is niet terug te vinden na installatie van 32-bits software.** Controleer `HKLM\SOFTWARE\WOW6432Node\...` in plaats van alleen `HKLM\SOFTWARE\...`.
- **Verkeerde hive gebruikt bij werken als beheerder.** Als je PowerShell start met *Als administrator uitvoeren* onder een apart beheeraccount, wijst `HKCU` naar het profiel van het beheeraccount en niet naar dat van de ingelogde eindgebruiker.
- **Wijziging lijkt geen effect te hebben.** Veel Windows-onderdelen en services lezen het register alleen bij het starten. Herstart de betrokken service, meld de gebruiker opnieuw aan of herstart het systeem.

## Controle achteraf

1. Lees de gewijzigde sleutel opnieuw uit met `reg query` of `Get-ItemProperty` en controleer zowel het waardetype (`REG_DWORD`, `REG_SZ`) als de exacte waarde.
2. Controleer of de applicatie of Windows-functie het verwachte gedrag vertoont (zo nodig na herstart van service of werkplek).
3. Verwijder tijdelijke `.reg`-back-ups op een publieke map of bewaar ze op een veilige beheerlocatie met logboekvermelding.

> [!GEVAAR] Verkeerde wijzigingen in `HKLM\SYSTEM`, `HKLM\SAM` of `HKLM\SECURITY` kunnen ervoor zorgen dat Windows niet meer opstart. Exporteer altijd eerst de betrokken sleutel met `reg export` en wijzig niets waarvan je de functie niet kent.

---
id: windows-opstartproblemen-bcdedit-winre
title: Windows-opstartproblemen herstellen met WinRE, bcdedit en bcdboot
category: windows
subcategory: Opstarten en herstel
description: Diagnosepad en herstelcommando's voor een Windows-systeem dat niet meer opstart, met WinRE, bcdedit, bcdboot, bootrec en offline sfc.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, WinRE, bcdedit, bcdboot, UEFI]
tags: [opstartproblemen, boot, winre, recovery, bcdedit, bcdboot, bootrec, fixmbr, fixboot, rebuildbcd, uefi, efi, esp, bcd, boot configuration data, inaccessible boot device, bootmgr, veilig opstarten, safe mode, reagentc, startup repair, opstartherstel]
wp: [B1-K1-W1, B1-K1-W3]
related: [blauw-scherm-stopcodes, wsrv-troubleshoot-sfc-dism-component-store, windows-diskpart-schijfbeheer, windows-bitlocker-schijfversleuteling, windows-update-fouten-diagnosepad]
rights: Administratorrechten in Windows of toegang tot WinRE / Windows-installatiemedium
status: general
errorcodes: [0xc000000e, 0xc000000f, 0xc0000034, INACCESSIBLE_BOOT_DEVICE, BOOTMGR is missing]
source: Microsoft Learn - bcdedit | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/bcdedit | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Windows Hardware Manufacture (BCDboot en WinRE) | https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel / Wanneer gebruik je dit

Wanneer Windows niet meer doorstart en blijft hangen op een zwart scherm, een blauw herstelscherm (`0xc000000e`, `0xc000000f`, `0xc0000034`) of een fout over ontbrekende opstartbestanden, is vaak de Boot Configuration Data (BCD) of de EFI-systeempartitie beschadigd. Dit gebeurt bijvoorbeeld na een mislukte Windows-update, een schijfkloon, een partitiewijziging of een firmware-instelling die is teruggesprongen.

Gebruik dit diagnosepad wanneer je:

- Een werkstation vanuit de Windows Recovery Environment (WinRE) of vanaf een Windows-installatie-USB weer opstartbaar wilt maken.
- De BCD-configuratie wilt inspecteren, back-uppen of opnieuw opbouwen op een UEFI/GPT-systeem.
- Veilige modus vanaf de opdrachtregel wilt forceren of uitschakelen.
- Wilt controleren of WinRE op een gezonde werkplek wel is ingeschakeld (`reagentc`).

## UEFI/GPT versus Legacy BIOS/MBR

Bepaal altijd eerst of de computer via **UEFI (GPT)** of **Legacy BIOS (MBR)** opstart, want de herstelcommando's verschillen:

| Kenmerk | UEFI (standaard op moderne pc's) | Legacy BIOS (oudere pc's) |
| --- | --- | --- |
| Partitiestijl | GPT (`*` in `list disk`) | MBR |
| Opstartpartitie | EFI-systeempartitie (ESP), FAT32, meestal 100-260 MB | System Reserved (NTFS, actief gemarkeerd) of direct op `C:` |
| Opstartlader | `\EFI\Microsoft\Boot\bootmgfw.efi` | `bootmgr` in de root van de actieve partitie |
| BCD-locatie | `\EFI\Microsoft\Boot\BCD` op de ESP | `\Boot\BCD` op de actieve partitie |
| Aanbevolen herstelcommando | `bcdboot C:\Windows /s S: /f UEFI` | `bootrec /fixmbr`, `bootrec /fixboot`, `bootrec /rebuildbcd` |

## Diagnosepad met beslismomenten

1. **Kom in WinRE:** Als Windows drie keer achter elkaar niet doorstart, opent WinRE vaak automatisch. Lukt dat niet, start dan op vanaf een Windows 10/11-installatie-USB en druk in het eerste scherm op `Shift + F10` (of kies **Uw computer herstellen > Problemen oplossen > Geavanceerde opties > Opdrachtprompt**).
2. **Controleer of BitLocker actief is:** Is het Windows-volume vergrendeld? Ontgrendel het eerst met `manage-bde -unlock C: -RecoveryPassword ...` (zie het BitLocker-artikel). Zonder ontgrendeling kun je geen Windows-map lezen.
3. **Stel schijfletters en opstartmodus vast:** In WinRE kunnen schijfletters verschoven zijn (Windows kan bijvoorbeeld op `D:` staan). Controleer dit altijd met `diskpart` (`list disk` en `list volume`).
4. **Beslismoment — ziet DiskPart de SSD helemaal niet?**
   - **Nee (schijf ontbreekt):** Controleer UEFI/BIOS op opslagmodus (AHCI vs RAID / Intel VMD). Voor Intel VMD-controllers moet soms eerst de opslagdriver worden geladen, of de controllerinstelling is na een BIOS-reset teruggesprongen (veroorzaakt vaak `INACCESSIBLE_BOOT_DEVICE`).
   - **Ja (schijf is zichtbaar):** Ga door naar het opbouwen van de BCD en controle van het bestandssysteem.
5. **Beslismoment — start het systeem met UEFI of Legacy BIOS?**
   - **UEFI (GPT + FAT32 EFI-partitie):** Gebruik `bcdboot` (stap 3 hieronder). Vermijd het vertrouwen op `bootrec /fixboot`, omdat dit op UEFI-systemen vaak `Access is denied` geeft.
   - **Legacy BIOS (MBR):** Gebruik `bootrec` (stap 4 hieronder).

## Commando's

### 1. In werkend Windows: WinRE en BCD controleren en back-uppen

Controleer of de herstelomgeving actief is en bekijk de huidige opstartvermeldingen:

```cmd safe admin
reagentc /info
bcdedit /enum all
```

Maak altijd eerst een back-up van de BCD-store voordat je opstartinstellingen wijzigt:

```cmd safe admin
mkdir C:\Temp 2>nul
bcdedit /export C:\Temp\bcd-backup
```

Een eerdere BCD-back-up terugzetten:

```cmd change admin
bcdedit /import C:\Temp\bcd-backup
```

### 2. Veilige modus forceren en weer uitschakelen via bcdedit

Handig als een driver of beveiligingsagent voorkomt dat je normaal kunt aanmelden:

```cmd change admin
bcdedit /set {current} safeboot minimal
```

Voor Veilige modus met netwerkondersteuning gebruik je `network` in plaats van `minimal`. Zet de normale opstartmodus altijd weer terug zodra het probleem is opgelost:

```cmd change admin
bcdedit /deletevalue {current} safeboot
```

### 3. Opstartbestanden en BCD opnieuw opbouwen op UEFI/GPT (vanuit WinRE)

Stel eerst met `diskpart` vast welke letter de Windows-partitie heeft (hieronder `C:`) en geef de verborgen FAT32 EFI-systeempartitie (meestal 100 MB, `System`) tijdelijk letter `S:`:

```cmd change admin
diskpart
list disk
list volume
select volume 1
assign letter=S
exit
```

Controleer met `dir C:\Windows` dat `C:` echt de Windows-installatie bevat (pas de letter aan als Windows in WinRE op `D:` staat). Herbouw daarna de UEFI-opstartbestanden en BCD:

```cmd change admin
bcdboot C:\Windows /s S: /f UEFI
```

Uitleg van de vlaggen van `bcdboot`:

- `C:\Windows`: pad naar de bestaande Windows-map waarvan de opstartbestanden worden gekopieerd.
- `/s S:`: doelschijfletter van de EFI-systeempartitie.
- `/f UEFI`: maakt expliciet UEFI-opstartbestanden aan (gebruik `/f ALL` alleen als een schijf zowel UEFI als BIOS moet ondersteunen).

### 4. Herstel op Legacy BIOS / MBR-systemen (vanuit WinRE)

```cmd change admin
bootrec /fixmbr
bootrec /fixboot
bootrec /scanos
bootrec /rebuildbcd
```

### 5. Bestandssysteem en systeembestanden offline controleren vanuit WinRE

Als de BCD in orde is maar Windows nog steeds niet doorstart, controleer dan het bestandssysteem en de systeembestanden offline (vervang `C:` als Windows een andere letter heeft in WinRE):

```cmd change admin
chkdsk C: /f
sfc /scannow /offbootdir=C:\ /offwindir=C:\Windows
```

## Voorbeeld / Voorbeelduitvoer

Voorbeelduitvoer van `reagentc /info` op werkstation `WKS-BEHEER01`:

```text output
Windows Recovery Environment (Windows RE) and system reset configuration
Information:

    Windows RE status:         Enabled
    Windows RE location:       \\?\GLOBALROOT\device\harddisk0\partition4\Recovery\WindowsRE
    Boot Configuration Data (BCD) identifier: a1b2c3d4-1111-2222-3333-444455556666
    Recovery image location:
    Recovery image index:      0
    Custom image location:
    Custom image index:        0

REAGENTC.EXE: Operation Successful.
```

Voorbeelduitvoer van `bcdedit /enum` (ingekort):

```text output
Windows Boot Manager
--------------------
identifier              {bootmgr}
device                  partition=\Device\HarddiskVolume1
path                    \EFI\Microsoft\Boot\bootmgfw.efi
description             Windows Boot Manager
default                 {current}
timeout                 30

Windows Boot Loader
-------------------
identifier              {current}
device                  partition=C:
path                    \Windows\system32\winload.efi
description             Windows 11
osdevice                partition=C:
systemroot              \Windows
```

## Veelvoorkomende fouten

- **`bootrec /fixboot` geeft `Access is denied` op een UEFI-pc.** Dit is een bekend gedrag op moderne Windows 10/11 UEFI-installaties. Gebruik in plaats daarvan `bcdboot C:\Windows /s S: /f UEFI`.
- **Verkeerde schijfletter gebruikt in WinRE.** WinRE kent schijfletters dynamisch toe; daardoor is `C:` soms de herstelpartitie en staat Windows op `D:`. Controleer altijd eerst met `list volume` in DiskPart en `dir D:\Windows`.
- **`INACCESSIBLE_BOOT_DEVICE` na BIOS-update of batterijwissel op moederbord.** De SATA/NVMe-modus is vaak teruggezet tussen `AHCI` en `RAID/VMD`. Zet de opslagmodus terug naar de oorspronkelijke instelling en controleer Secure Boot.
- **Pc blijft na foutoplossing opstarten in Veilige modus.** Vergeten `bcdedit /deletevalue {current} safeboot` uit te voeren (of in `msconfig` staat **Opstarten in veilige modus** nog aangevinkt).
- **Herstel zonder BitLocker-sleutel.** Als het OS-volume versleuteld is en je hebt geen 48-cijferige herstelsleutel bij de hand, kun je de BCD niet repareren tegen het vergrendelde volume.

## Controle achteraf

1. Herstart het systeem zonder de installatie-USB (`wpeutil reboot` vanuit WinRE) en controleer of Windows normaal doorstart tot het aanmeldscherm.
2. Controleer in werkend Windows met `bcdedit /enum` dat `winload.efi` (bij UEFI) en de juiste partitie staan ingesteld en dat `safeboot` niet meer actief is.
3. Controleer met `reagentc /info` dat `Windows RE status` op `Enabled` staat (anders zo nodig opnieuw inschakelen met `reagentc /enable`).

> [!WAARSCHUWING] Formatteer de EFI-systeempartitie nooit zonder noodzaak als er meerdere besturingssystemen (dual-boot) op dezelfde schijf staan; je verwijdert dan ook de bootloader van het andere OS (zoals GRUB voor Linux).

---
id: windows-netsh-wlan-interface
title: Netwerk- en Wi-Fi-beheer op Windows met netsh wlan en netsh interface
category: windows
subcategory: Netwerk
description: Draadloze netwerken, Wi-Fi-profielen en signaalkwaliteit inspecteren, een WLAN-diagnoserapport maken, en IP-instellingen of de TCP/IP- en Winsock-stack resetten met netsh.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, netsh, Wi-Fi, TCP/IP, PowerShell]
tags: [netsh, netsh wlan, netsh interface, wifi, wlan, draadloos, wireless, profiel, wifi wachtwoord, key=clear, wlanreport, show profiles, show interfaces, show networks, bssid, ipv4, statisch ip, dns, winsock, ip reset, netwerkadapter, NetTCPIP]
wp: [B1-K1-W1, B1-K1-W3, B1-K2-W2]
related: [ipconfig-ip-configuratie, wifi-problemen-diagnosepad, wifi-basis, windows-firewall-regels, geen-internet-diagnosepad]
rights: Lezen meestal zonder admin; wlanreport, IP/DNS-wijzigingen en netwerkstack-resets vereisen Administratorrechten
status: general
errorcodes: [There is no wireless interface on the system, Wireless AutoConfig Service is not running]
source: Microsoft Learn - Netsh Command Syntax, Contexts, and Formatting | https://learn.microsoft.com/en-us/windows-server/networking/technologies/netsh/netsh-contexts | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Netsh (WLAN en Interface overzicht) | https://learn.microsoft.com/en-us/windows-server/networking/technologies/netsh/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel / Wanneer gebruik je dit

`netsh` (Network Shell) is een krachtig opdrachtregelhulpmiddel in Windows voor het inspecteren en configureren van netwerkadapters, Wi-Fi-profielen en de TCP/IP-stack. Vooral bij draadloze storingen biedt `netsh wlan` details die je in de standaard Windows-instellingen niet ziet, zoals het exacte BSSID van het access point, het kanaal, de gebruikte Wi-Fi-standaard en een uitgebreid HTML-diagnoserapport over de laatste drie dagen.

Gebruik `netsh` wanneer je:

- Wilt controleren met welk access point (BSSID), kanaal en signaalsterkte een laptop is verbonden.
- Zichtbare Wi-Fi-netwerken en overlappende kanalen in de omgeving wilt meten.
- Opgeslagen Wi-Fi-profielen wilt bekijken, exporteren, importeren of opruimen.
- Bij onverklaarbare Wi-Fi-uitval een compleet WLAN-rapport wilt genereren.
- Snel een statisch IP-adres wilt zetten of een beschadigde TCP/IP- of Winsock-stack wilt resetten.

## Belangrijkste `netsh wlan`-commando's

### 1. Huidige verbinding, driver en omgeving inspecteren

```cmd safe
netsh wlan show interfaces
netsh wlan show networks mode=bssid
netsh wlan show drivers
```

Waar kijk je op bij deze uitvoer:

- `show interfaces`: toont SSID, BSSID (MAC-adres van het gekoppelde access point), radiotype (bijv. `802.11ax` / Wi-Fi 6), authenticatie (`WPA2-Personal`, `WPA2-Enterprise`), kanaal, ontvangst-/zendsnelheid en signaalpercentage.
- `show networks mode=bssid`: laat alle gedetecteerde access points per SSID zien met kanaal en signaalsterkte. Handig om te zien of een client op 2,4 GHz in plaats van 5 GHz zit of tussen AP's pendelt.
- `show drivers`: toont de stuurprogrammaversie en welke radiotypen (zoals `802.11ac`, `802.11ax`) de Wi-Fi-kaart ondersteunt.

> [!VERIFIEER] Vanaf nieuwere Windows 11-versies (onder andere 24H2) vereist Windows mogelijk dat **Locatieservices** voor bureaubladapps zijn ingeschakeld voordat `netsh wlan show networks` of BSSID-informatie wordt vrijgegeven. Controleer dit bij Windows 11-privacyinstellingen als een scan geen netwerken of een leeg BSSID teruggeeft.

### 2. Wi-Fi-profielen beheren (bekijken, exporteren, importeren, verwijderen)

Opgeslagen Wi-Fi-profielen weergeven en details van een profiel opvragen:

```cmd safe
netsh wlan show profiles
netsh wlan show profile name="Contoso-Gast" key=clear
```

> [!LET OP] `key=clear` toont de opgeslagen WPA2/WPA3-PSK-sleutel in leesbare tekst. Bij bedrijfsnetwerken met 802.1X (`WPA2-Enterprise` / `WPA3-Enterprise`) staat er geen gedeelde netwerksleutel in het profiel.

Een Wi-Fi-profiel exporteren naar XML (bijvoorbeeld om op meerdere stand-alone laptops te importeren; voeg `key=clear` alleen toe als het wachtwoord leesbaar in het XML-bestand mee moet):

```cmd change admin
mkdir C:\Temp\Wlan 2>nul
netsh wlan export profile name="Contoso-Gast" folder="C:\Temp\Wlan" key=clear
```

Een XML-profiel importeren op een andere werkplek (voor alle gebruikers) en verbinden of een oud profiel verwijderen:

```cmd change admin
netsh wlan add profile filename="C:\Temp\Wlan\Wi-Fi-Contoso-Gast.xml" user=all
netsh wlan connect name="Contoso-Gast"
netsh wlan delete profile name="Oud-Kantoor-WiFi"
```

### 3. Uitgebreid WLAN-diagnoserapport genereren

Dit commando bouwt een interactief HTML-rapport met alle verbindingswisselingen, roaming-events, foutcodes en slaapstandovergangen van de afgelopen drie dagen:

```cmd safe admin
netsh wlan show wlanreport
```

Het rapport wordt standaard opgeslagen als `C:\ProgramData\Microsoft\Windows\WlanReport\wlan-report-latest.html`. Open dit bestand in een browser om tijdslijnen en verbrekingsredenen te analyseren.

## `netsh interface` en netwerkstack resetten

### 1. Interfaces en IPv4-configuratie bekijken of instellen

```cmd safe
netsh interface show interface
netsh interface ipv4 show config
```

Een statisch IP-adres, gateway en DNS-server instellen (bijvoorbeeld tijdens het inrichten van een netwerkapparaat in een testsegment `192.0.2.0/24`):

```cmd change admin
netsh interface ipv4 set address name="Ethernet" source=static address=192.0.2.50 mask=255.255.255.0 gateway=192.0.2.1
netsh interface ipv4 set dnsservers name="Ethernet" source=static address=192.0.2.10 validate=no
```

Terugzetten naar DHCP:

```cmd change admin
netsh interface ipv4 set address name="Ethernet" source=dhcp
netsh interface ipv4 set dnsservers name="Ethernet" source=dhcp
```

### 2. TCP/IP- en Winsock-stack resetten bij hardnekkige storingen

Wanneer een pc wel een geldig IP-adres heeft maar geen enkele applicatie netwerkverkeer kan opbouwen (bijvoorbeeld na een corrupte VPN-client of verwijderde malware), reset je de netwerkstack en herstart je de pc:

```cmd change admin
netsh winsock reset
netsh int ip reset
```

### Vergelijking met PowerShell (`NetTCPIP`)

Microsoft raadt voor nieuwe scripts voor TCP/IP-configuratie de PowerShell-module `NetTCPIP` aan; voor Wi-Fi-beheer blijft `netsh wlan` in de praktijk onmisbaar.

| Actie | `netsh` | PowerShell-alternatief |
| --- | --- | --- |
| Adapters tonen | `netsh interface show interface` | `Get-NetAdapter` |
| IP-configuratie tonen | `netsh interface ipv4 show config` | `Get-NetIPConfiguration` |
| Statisch IP instellen | `netsh interface ipv4 set address ...` | `New-NetIPAddress` |
| DNS instellen | `netsh interface ipv4 set dnsservers ...` | `Set-DnsClientServerAddress` |
| Wi-Fi BSSID / rapport | `netsh wlan show interfaces` / `show wlanreport` | Geen directe ingebouwde cmdlet |

## Voorbeeld / Voorbeelduitvoer

Voorbeelduitvoer van `netsh wlan show interfaces` op laptop `LAPTOP-042`:

```text output
There is 1 interface on the system:

    Name                   : Wi-Fi
    Description            : Intel(R) Wi-Fi 6E AX211 160MHz
    GUID                   : 11223344-5566-7788-99aa-bbccddeeff00
    Physical address       : 02:11:22:33:44:55
    State                  : connected
    SSID                   : Contoso-Corp
    BSSID                  : 02:aa:bb:cc:dd:10
    Network type           : Infrastructure
    Radio type             : 802.11ax
    Authentication         : WPA2-Enterprise
    Cipher                 : CCMP
    Channel                : 36
    Receive rate (Mbps)    : 1201
    Transmit rate (Mbps)   : 1201
    Signal                 : 86%
    Profile                : Contoso-Corp
```

## Veelvoorkomende fouten

- **`The Wireless AutoConfig Service (wlansvc) is not running.`** De Windows-service `WlanSvc` staat uit (bijvoorbeeld op een desktop of na een service-storing). Controleer met `Get-Service WlanSvc` en start de service zo nodig.
- **Geen herstart uitgevoerd na `netsh winsock reset` of `netsh int ip reset`.** De reset wordt pas volledig actief na een herstart van Windows.
- **Verkeerde interfacenaam gebruikt.** Op Nederlandse of aangepaste installaties heet de adapter soms `"Ethernet 2"` of `"Wi-Fi 2"`. Controleer altijd eerst de exacte naam met `netsh interface show interface` en zet namen met spaties tussen aanhalingstekens.
- **Geexporteerde XML-bestanden met `key=clear` achterlaten.** Verwijder tijdelijke XML-bestanden met Wi-Fi-wachtwoorden direct na het importeren uit `C:\Temp`.
- **Verbinding schakelt terug naar 2,4 GHz.** Controleer via `show interfaces` het kanaalnummer (1-13 = 2,4 GHz; 36 en hoger = 5 GHz). Een laag kanaal met zwakke doorvoer wijst op interferentie of te weinig 5 GHz-dekking.

## Controle achteraf

1. Controleer met `netsh wlan show interfaces` dat `State` op `connected` staat, de juiste SSID en een goed signaalpercentage aanwezig zijn.
2. Controleer na IP-wijzigingen of een netwerkreset met `ipconfig /all` en een verbindingstest (`ping` of `Test-NetConnection`) of de gateway en DNS weer bereikbaar zijn.
3. Ruim tijdelijk geexporteerde Wi-Fi-XML-bestanden op.

---
id: windows-taakplanner-schtasks
title: Windows Taakplanner en geplande taken beheren met schtasks
category: windows
subcategory: Systeembeheer en automatisering
description: Geplande taken in Windows inspecteren, starten, uitschakelen, aanmaken, exporteren naar XML en troubleshooten met schtasks.exe, Task Scheduler en het taaklogboek.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows, Task Scheduler, schtasks, PowerShell]
tags: [taakplanner, task scheduler, taskschd.msc, schtasks, geplande taken, scheduled tasks, trigger, actie, system, xml export, import, resultaatcode, last run result, 0x0, 0x1, 0x41301, 0x80070005, Get-ScheduledTask, Get-ScheduledTaskInfo, logging, beheer]
wp: [B1-K1-W3, B1-K1-W1, P2-K1-W2]
related: [geplande-taak-powershell, event-viewer-get-winevent-wevtutil, services-processen-beheren, exitcodes-foutafhandeling, powershell-logging-transcript-functies]
rights: Standaardgebruiker voor eigen taken; Administratorrechten vereist voor systeemtaken, SYSTEM-context en beheer van taken van andere accounts
status: general
errorcodes: [0x0, 0x1, 0x41301, 0x41303, 0x80070005, 0x8007010B]
source: Microsoft Learn - schtasks commands | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/schtasks | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - ScheduledTasks PowerShell-module | https://learn.microsoft.com/en-us/powershell/module/scheduledtasks/ | official | niet live gecontroleerd (2026-12)
---
## Doel / Wanneer gebruik je dit

De Windows Taakplanner (`taskschd.msc`) voert programma's en scripts automatisch uit op basis van een tijdstip of gebeurtenis (zoals systeemstart, aanmelding of een specifiek Event ID). Met `schtasks.exe` beheer je deze taken vanaf CMD of PowerShell, ook op servers zonder grafische schil of op externe computers.

> [!INFO] Voor het volledig scriptmatig bouwen van complexe taken met PowerShell-objecten (`Register-ScheduledTask`) zie het aparte artikel over geplande taken in PowerShell. Dit artikel richt zich op dagelijks beheer, `schtasks.exe`, XML-overdracht en troubleshooting van bestaande taken.

Gebruik deze commando's wanneer je:

- Wilt controleren welke geplande taken op een werkplek of server actief zijn en wanneer ze voor het laatst zijn geslaagd of mislukt.
- Een onderhoudstaak handmatig wilt starten, stoppen of tijdelijk wilt uitschakelen.
- Een taakconfiguratie wilt exporteren als XML en identiek op een andere computer wilt importeren.
- Moet uitzoeken waarom een geplande taak een foutcode geeft in plaats van `0x0`.

## Opbouw en beveiligingscontext van een taak

Elke taak in Taakplanner bestaat uit vijf onderdelen:

1. **Algemeen (beveiligingsopties):** Onder welk account de taak draait (`SYSTEM`, een lokaal account of een domein-serviceaccount), of de gebruiker aangemeld moet zijn, en of **Met hoogste bevoegdheden uitvoeren** (elevated) actief is.
2. **Triggers:** Wanneer de taak start (schema, bij opstarten, bij aanmelden, bij inactiviteit of op een Event Log-gebeurtenis).
3. **Acties:** Wat er wordt gestart (bijv. `powershell.exe` met argumenten `-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "C:\Scripts\LogCleanup.ps1"`) en de optionele map **Beginnen in** (`Start in`).
4. **Voorwaarden:** Extra voorwaarden, zoals alleen starten op netstroom of als netwerk beschikbaar is (belangrijk op laptops!).
5. **Instellingen:** Gedrag bij gemiste start, maximale looptijd (standaard vaak 72 uur) en wat te doen als de taak al draait.

## Commando's

### 1. Taken inspecteren met `schtasks` en PowerShell

Alle taken in de hoofdmap en submappen opvragen, of gedetailleerde informatie van een specifieke taak bekijken:

```cmd safe
schtasks /query /fo TABLE
schtasks /query /tn "\Beheer\LogCleanup" /v /fo LIST
```

In PowerShell snel controleren welke eigen taken (buiten de standaard `\Microsoft\`-map) recent een foutcode gaven:

```powershell safe
Get-ScheduledTask | Where-Object { $_.TaskPath -notlike '\Microsoft\*' } |
  Get-ScheduledTaskInfo |
  Select-Object TaskPath, TaskName, LastRunTime, LastTaskResult, NextRunTime
```

### 2. Taak aanmaken, starten, stoppen, uitschakelen en verwijderen

Een dagelijkse onderhoudstaak om 03:00 uur aanmaken die onder `SYSTEM` met hoogste rechten een PowerShell-script draait:

```cmd change admin
schtasks /create /tn "\Beheer\LogCleanup" /tr "powershell.exe -NoProfile -NonInteractive -File \"C:\Scripts\LogCleanup.ps1\"" /sc DAILY /st 03:00 /ru SYSTEM /rl HIGHEST
```

Uitleg van veelgebruikte parameters van `schtasks /create`:

| Parameter | Betekenis |
| --- | --- |
| `/tn` | Taaknaam inclusief optioneel mappad, bijvoorbeeld `"\Beheer\LogCleanup"` |
| `/tr` | Uit te voeren opdracht (Task Run) met argumenten |
| `/sc` | Schema: `MINUTE`, `HOURLY`, `DAILY`, `WEEKLY`, `MONTHLY`, `ONCE`, `ONSTART`, `ONLOGON` |
| `/st` | Starttijd in 24-uursformaat (`HH:mm`) |
| `/ru` | Gebruikersaccount waaronder de taak draait (bijv. `SYSTEM` of `CONTOSO\svc_backup`) |
| `/rl` | Uitvoeringsniveau: `LIMITED` of `HIGHEST` |

Een taak direct testen, een vastgelopen taak stoppen, tijdelijk uitschakelen of definitief verwijderen:

```cmd change admin
schtasks /run /tn "\Beheer\LogCleanup"
schtasks /end /tn "\Beheer\LogCleanup"
schtasks /change /tn "\Beheer\LogCleanup" /disable
schtasks /change /tn "\Beheer\LogCleanup" /enable
```

Taak verwijderen:

```cmd danger admin
schtasks /delete /tn "\Beheer\LogCleanup" /f
```

### 3. Taak exporteren en importeren via XML

XML-export bewaart alle gedetailleerde instellingen (zoals meerdere triggers, voorwaarden en `Start in`-map) die je via losse CLI-parameters niet allemaal kunt opgeven:

```cmd safe admin
mkdir C:\Temp 2>nul
schtasks /query /tn "\Beheer\LogCleanup" /xml > C:\Temp\LogCleanup.xml
```

Importeren op een andere machine:

```cmd change admin
schtasks /create /tn "\Beheer\LogCleanup" /xml C:\Temp\LogCleanup.xml
```

### 4. Uitvoeringsgeschiedenis opvragen uit het Event Log

Het logboek `Microsoft-Windows-TaskScheduler/Operational` staat standaard vaak uit. Schakel het zo nodig in via Taakplanner (**Alle taakgeschiedenis inschakelen**) of met `wevtutil`, en lees de laatste gebeurtenissen uit:

```powershell change admin
wevtutil sl "Microsoft-Windows-TaskScheduler/Operational" /e:true
```

```powershell safe admin
Get-WinEvent -LogName 'Microsoft-Windows-TaskScheduler/Operational' -MaxEvents 20 |
  Select-Object TimeCreated, Id, Message
```

## Veelvoorkomende resultaatcodes (`Last Run Result`)

| Resultaatcode | Betekenis | Waarschijnlijke oorzaak / oplossing |
| --- | --- | --- |
| `0x0` | Geslaagd | De taak en het gestarte programma eindigden met exitcode `0`. |
| `0x1` | Onjuiste functie / scriptfout | Fout in het script zelf, verkeerd pad, of PowerShell ExecutionPolicy blokkeerde het script. Log de uitvoer naar een bestand. |
| `0x41301` | Taak wordt momenteel uitgevoerd | De taak draait nog, of wacht op gebruikersinvoer (bijv. een interactieve prompt). |
| `0x41303` | Taak is nog niet uitgevoerd | Nieuwe taak wacht op eerste trigger. |
| `0x80070005` | Toegang geweigerd (`Access Denied`) | Het opgegeven account heeft geen rechten op het script, de doelmap of mist het recht *Log on as a batch job*. |
| `0x8007010B` | Mapnaam is ongeldig | Het veld **Beginnen in** (`Start in`) bevat een niet-bestaand pad of aanhalingstekens. |

## Voorbeeld / Voorbeelduitvoer

Voorbeelduitvoer van `schtasks /query /tn "\Beheer\LogCleanup" /v /fo LIST` (ingekort) op `WKS-BEHEER01`:

```text output
HostName:                             WKS-BEHEER01
TaskName:                             \Beheer\LogCleanup
Next Run Time:                        02-12-2026 03:00:00
Status:                               Ready
Last Run Time:                        01-12-2026 03:00:01
Last Result:                          0
Author:                               CONTOSO\admin.beheer
Task To Run:                          powershell.exe -NoProfile -NonInteractive -File "C:\Scripts\LogCleanup.ps1"
Run As User:                          SYSTEM
Schedule Type:                        Daily
Start Time:                           03:00:00
```

## Veelvoorkomende fouten

- **Script werkt wel handmatig, maar niet via Taakplanner.** Meestal ontbreekt een expliciet volledig pad in het script, verwijst het script naar een gekoppelde netwerkschijf (`Z:`) die onder `SYSTEM` niet bestaat (gebruik een UNC-pad zoals `\\SRV-FILE01\Shares\Logs` met een domeinaccount), of wacht een cmdlet op invoer.
- **Taak blijft oneindig op `Running` (`0x41301`) staan.** Voeg bij PowerShell altijd `-NonInteractive` toe en voorkom prompts (`-Confirm:$false` of `-Force` waar passend). Stel op het tabblad **Instellingen** een realistische maximale looptijd in.
- **Taak start niet op laptops op batterij.** Standaard staat onder **Voorwaarden** de optie *Taak alleen starten als de computer op netstroom werkt* aangevinkt. Schakel deze uit als de taak ook op accu moet draaien.
- **Onveilige scriptrechten bij een `SYSTEM`-taak.** Als een gewone gebruiker `C:\Scripts\LogCleanup.ps1` kan aanpassen terwijl de taak als `SYSTEM` draait, ontstaat een ernstig beveiligingslek (privilege escalation).

## Controle achteraf

1. Start de taak eenmalig handmatig met `schtasks /run /tn "\Beheer\LogCleanup"`.
2. Controleer na afloop met `schtasks /query /tn "\Beheer\LogCleanup" /v /fo LIST` (of `Get-ScheduledTaskInfo`) dat `Last Result` gelijk is aan `0` (`0x0`) en dat `Next Run Time` correct staat gepland.
3. Controleer het eigen logbestand van het script en `Microsoft-Windows-TaskScheduler/Operational` om te bevestigen dat de gewenste actie echt is uitgevoerd.

> [!WAARSCHUWING] Controleer altijd de NTFS-rechten op scripts die door een geplande taak onder `SYSTEM` of een beheeraccount worden uitgevoerd: alleen `Administrators` en `SYSTEM` mogen schrijfrechten hebben.

---
id: windows-defender-mpcomputerstatus
title: Microsoft Defender Antivirus beheren en controleren met PowerShell
category: windows
subcategory: Beveiliging en antivirus
description: De status van Microsoft Defender Antivirus, handtekeningen en realtime-beveiliging uitlezen met Get-MpComputerStatus, scans en updates starten, detecties onderzoeken en uitsluitingen beheren.
kind: command
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows, Microsoft Defender, PowerShell]
tags: [defender, windows defender, microsoft defender, antivirus, Get-MpComputerStatus, Get-MpPreference, Set-MpPreference, Add-MpPreference, Remove-MpPreference, Start-MpScan, Update-MpSignature, Get-MpThreat, Get-MpThreatDetection, MpCmdRun, realtime protection, tamper protection, uitsluitingen, exclusions, quarantaine, virusscan]
wp: [B1-K1-W3, P2-K2-W1, P2-K2-W2]
related: [malware-ransomware-incident-procedure, edr-xdr-antivirus-detectie, hardening-checklist-windows-linux, windows-firewall-regels, verdachte-processen-netwerkverbindingen]
rights: Status en detecties lezen kan vaak als standaardgebruiker; scans, definitie-updates en configuratiewijzigingen vereisen Administratorrechten
status: general
errorcodes: [0x800704ec, Tamper Protection, RealTimeProtectionEnabled: False]
source: Microsoft Learn - Defender PowerShell-module | https://learn.microsoft.com/en-us/powershell/module/defender/ | official | niet live gecontroleerd (2026-12)
---
## Doel / Wanneer gebruik je dit

Microsoft Defender Antivirus is standaard ingebouwd in Windows 10, Windows 11 en Windows Server. Via de PowerShell-module `Defender` en de tool `MpCmdRun.exe` kun je zonder grafische interface controleren of een werkplek goed beschermd is, direct definities bijwerken, een scan aftrappen of recente malwaredetecties onderzoeken.

Gebruik deze commando's wanneer je:

- Snel wilt controleren of realtime-beveiliging, cloudbescherming en handtekeningen up-to-date zijn.
- Een melding van een gebruiker over geblokkeerde software of mogelijke malware onderzoekt.
- Handmatig een snelle, volledige of gerichte mapscan wilt starten.
- Wilt controleren welke (mogelijk onveilige) uitsluitingen op een systeem staan ingesteld.

## Belangrijkste velden van `Get-MpComputerStatus`

| Eigenschap | Gewenste waarde | Betekenis |
| --- | --- | --- |
| `AMServiceEnabled` | `True` | Antimalware-service (`WinDefend`) draait |
| `AntivirusEnabled` | `True` | Antivirusbeveiliging is ingeschakeld |
| `RealTimeProtectionEnabled` | `True` | Bestanden en processen worden direct gescand bij openen/uitvoeren |
| `BehaviorMonitorEnabled` | `True` | Gedragsanalyse tegen verdachte activiteiten is actief |
| `IoavProtectionEnabled` | `True` | Gedownloade bestanden en bijlagen worden gescand |
| `NISEnabled` | `True` | Network Inspection System is actief |
| `IsTamperProtected` | `True` | Bescherming tegen ongewenst uitschakelen (Tamper Protection) staat aan |
| `AMRunningMode` | `Normal` | Actieve modus (`Passive Mode` of `Disabled` betekent dat een andere AV het heeft overgenomen) |
| `AntivirusSignatureAge` | `0` of `1` (dagen) | Leeftijd van de virusdefinities; hoger wijst op updateproblemen |

## Commando's

### 1. Beschermingsstatus en voorkeuren controleren

```powershell safe
Get-MpComputerStatus | Select-Object AMServiceEnabled, AntivirusEnabled, RealTimeProtectionEnabled, BehaviorMonitorEnabled, IsTamperProtected, AMRunningMode, AntivirusSignatureVersion, AntivirusSignatureAge, QuickScanEndTime
```

Ingestelde uitsluitingen (paden, extensies, processen) inspecteren — belangrijk bij beveiligingscontroles en incidentrespons:

```powershell safe admin
Get-MpPreference | Select-Object ExclusionPath, ExclusionExtension, ExclusionProcess, PUAProtection, MAPSReporting
```

### 2. Recente detecties en bedreigingsgeschiedenis opvragen

```powershell safe admin
Get-MpThreat
Get-MpThreatDetection | Select-Object InitialDetectionTime, ThreatID, ProcessName, Resources, ActionSuccess
```

Ook het Defender-logboek in Event Viewer geeft waardevolle details (onder andere Event ID `1116` voor detectie en `1117` voor genomen actie zoals quarantaine):

```powershell safe admin
Get-WinEvent -LogName 'Microsoft-Windows-Windows Defender/Operational' -MaxEvents 15 |
  Where-Object { $_.Id -in 1116, 1117, 1118, 1119, 5001 } |
  Select-Object TimeCreated, Id, Message
```

### 3. Definities bijwerken en een scan starten

Werk altijd eerst de definities bij voordat je een gerichte of volledige scan draait:

```powershell change admin
Update-MpSignature
Start-MpScan -ScanType QuickScan
```

Een specifieke map of USB-stick scannen (`CustomScan`) of een volledige systeemscan (`FullScan`) starten:

```powershell change admin
Start-MpScan -ScanType CustomScan -ScanPath 'D:\Downloads'
Start-MpScan -ScanType FullScan
```

### 4. Uitsluitingen toevoegen of verwijderen (alleen na goedkeuring)

Gebruik uitsluitingen zo spaarzaam en specifiek mogelijk (liever een exact pad of proces dan een hele schijf of extensie zoals `.exe`):

```powershell change admin
Add-MpPreference -ExclusionPath 'C:\Program Files\ContosoApp\Data'
```

Een onnodige of verdachte uitsluiting direct verwijderen:

```powershell change admin
Remove-MpPreference -ExclusionPath 'C:\Temp'
```

### 5. Beheer via `MpCmdRun.exe` (quarantaine en diagnose)

Het opdrachtregelhulpmiddel `MpCmdRun.exe` staat in `%ProgramFiles%\Windows Defender\`:

```cmd safe admin
"%ProgramFiles%\Windows Defender\MpCmdRun.exe" -Restore -ListAll
```

Definities bijwerken via `MpCmdRun.exe` of een diagnosebundel genereren voor verdere analyse:

```cmd change admin
"%ProgramFiles%\Windows Defender\MpCmdRun.exe" -SignatureUpdate
"%ProgramFiles%\Windows Defender\MpCmdRun.exe" -GetFiles
```

> [!VERIFIEER] In zakelijke omgevingen met Microsoft Defender for Endpoint (MDE) en Microsoft Intune worden functies zoals Attack Surface Reduction (ASR)-regels, Tamper Protection en uitsluitingen centraal afgedwongen. Lokale PowerShell-wijzigingen worden daar geblokkeerd of overschreven; controleer het geldende licentieniveau en Intune-beleid van je organisatie.

## Voorbeeld / Voorbeelduitvoer

Voorbeelduitvoer van `Get-MpComputerStatus` (geselecteerde velden) op `WKS-BEHEER01`:

```text output
AMServiceEnabled          : True
AntivirusEnabled          : True
RealTimeProtectionEnabled : True
BehaviorMonitorEnabled    : True
IsTamperProtected         : True
AMRunningMode             : Normal
AntivirusSignatureVersion : 1.421.812.0
AntivirusSignatureAge     : 0
QuickScanEndTime          : 01-12-2026 08:15:22
```

## Veelvoorkomende fouten

- **`Set-MpPreference` faalt of heeft geen effect (`Tamper Protection`).** Als `IsTamperProtected` op `True` staat, blokkeert Windows het uitschakelen van beveiligingsfuncties via PowerShell, CMD en register. Dat is bewust ontworpen tegen malware; wijzigingen lopen via de Windows-beveiligingsapp of centraal via Intune/Defender-portal.
- **`0x800704ec` (geblokkeerd door groepsbeleid).** Defender-instellingen of handmatige scans worden aangestuurd via GPO of Intune. Controleer toegepast beleid met `gpresult /r` voordat je lokaal zoekt.
- **`AMRunningMode` staat op `Passive Mode` of `Not Running`.** Er is waarschijnlijk een andere antivirusoplossing geregistreerd, of de `WinDefend`-service is gestopt.
- **`AntivirusSignatureAge` loopt op (bijv. > 3 dagen).** De werkplek kan Microsoft Update of de interne WSUS-/proxyserver niet bereiken. Test met `Update-MpSignature` en controleer proxy- en WSUS-instellingen.
- **Aanvallers plaatsen uitsluitingen.** Zie je tijdens een incident onverklaarbare uitsluitingen zoals `C:\`, `C:\Users` of `.exe` in `(Get-MpPreference).ExclusionPath`? Behandel dit als mogelijke compromittering en volg de malware-incidentprocedure.

## Controle achteraf

1. Controleer met `Get-MpComputerStatus` dat `RealTimeProtectionEnabled`, `AntivirusEnabled` en `IsTamperProtected` op `True` staan en `AntivirusSignatureAge` `0` of `1` is.
2. Controleer via `(Get-MpPreference).ExclusionPath` dat er geen tijdelijke of te brede uitsluitingen zijn achtergebleven.
3. Bevestig bij een afgehandelde dreiging met `Get-MpThreatDetection` dat `ActionSuccess` op `True` staat.

> [!WAARSCHUWING] Schakel `RealTimeProtection` nooit blijvend uit tijdens troubleshooting. Zet geen brede uitsluitingen zoals `C:\` of `C:\Users\`; een enkele foute uitsluiting maakt het hele werkstation blind voor malware op die locatie.

---
id: windows-wsl2-basis
title: WSL 2 (Windows Subsystem for Linux) installeren en beheren
category: windows
subcategory: Ontwikkel- en Linux-omgeving
description: Windows Subsystem for Linux (WSL 2) installeren, distributies beheren, exporteren en importeren, en geheugen of netwerk instellen via .wslconfig en wsl.conf.
kind: procedure
platform: Windows 10 (versie 2004+), Windows 11
difficulty: gemiddeld
tech: [Windows, WSL2, Linux, PowerShell, Virtualisatie]
tags: [wsl, wsl2, windows subsystem for linux, ubuntu, distro, distributie, wsl --install, wsl --list, wsl --shutdown, wsl --export, wsl --import, wsl --unregister, wslconfig, wsl.conf, virtual machine platform, vhdx, linux op windows, bash op windows]
wp: [B1-K1-W3, B1-K3-W1, P2-K1-W2]
related: [linux-bash-navigatie-bestanden, linux-apt-pakketbeheer, docker-basis-run-ps-logs, containers-versus-vms, hyperv-vm-aanmaken-powershell]
rights: Administratorrechten vereist voor eerste installatie van Windows-onderdelen; dagelijks gebruik als standaardgebruiker
status: general
errorcodes: [0x80370102, 0x800701bc, WslRegisterDistribution failed]
source: Microsoft Learn - Windows Subsystem for Linux Documentation | https://learn.microsoft.com/en-us/windows/wsl/ | official | niet live gecontroleerd (2026-12)
---
## Doel / Wanneer gebruik je dit

Met Windows Subsystem for Linux 2 (WSL 2) draai je een volledige Linux-distributie (zoals Ubuntu of Debian) direct naast Windows, zonder zelf een zware virtuele machine te hoeven inrichten. Onder water gebruikt WSL 2 een lichtgewicht Hyper-V utility-VM met een echte Linux-kernel.

Gebruik WSL 2 op een werkplek wanneer je:

- Linux-beheertools zoals `bash`, `ssh`, `grep`, `awk`, `rsync` of `ansible` lokaal wilt gebruiken op een Windows-laptop.
- Scripts of Docker-containers (via Docker Desktop met WSL 2-backend) wilt testen in een echte Linux-omgeving.
- Snel een schone testdistributie wilt opzetten, klonen (`--export`/`--import`) en weer opruimen.

## WSL 1 versus WSL 2 en vereisten

| Eigenschap | WSL 1 | WSL 2 (standaard) |
| --- | --- | --- |
| Architectuur | Systeemaanroep-vertaallaag op de Windows-kernel | Lichtgewicht VM met echte Linux-kernel en virtuele schijf (`ext4.vhdx`) |
| Systeemaanroep-compatibiliteit | Beperkt (geen Docker-daemon, beperkte kernelmodules) | Volledig (ondersteunt Docker, `systemd`, meeste Linux-tools) |
| Prestaties binnen `/home` | Goed | Zeer snel |
| Prestaties op Windows-schijf (`/mnt/c`) | Snel | Merkbaar trager door 9P-bestandsvertaling |
| Geheugengebruik | Zeer laag | Dynamisch via `vmmem`-proces (te begrenzen met `.wslconfig`) |

Vereisten voor WSL 2:

- Windows 10 versie 2004 (build 19041) of nieuwer, of Windows 11.
- Hardwarevirtualisatie (Intel VT-x of AMD-V) ingeschakeld in UEFI/BIOS.
- Windows-onderdelen **Windows Subsystem for Linux** en **Virtual Machine Platform** (worden door `wsl --install` automatisch geactiveerd).

## Commando's

### 1. Beschikbare distributies bekijken en WSL 2 installeren

Bekijk welke Linux-distributies beschikbaar zijn en installeer WSL 2 (standaard Ubuntu; na eerste installatie is een herstart van Windows nodig):

```powershell safe
wsl --list --online
```

```powershell change admin
wsl --install -d Ubuntu
```

Na de herstart opent het installatievenster en maak je een Linux-gebruikersnaam en -wachtwoord aan (dit staat los van je Windows-account).

### 2. Status, versies en draaiende distributies beheren

```powershell safe
wsl --status
wsl --list --verbose
```

Een specifieke distributie starten, als standaard instellen, de WSL-engine bijwerken, een distro stoppen of alle WSL-instanties en de onderliggende VM volledig afsluiten:

```powershell change
wsl -d Ubuntu
wsl --set-default Ubuntu
wsl --terminate Ubuntu
wsl --shutdown
```

De WSL-kernel en -componenten bijwerken (aanbevolen na installatie of bij fouten):

```powershell change admin
wsl --update
```

### 3. Back-uppen, klonen en verwijderen (`--export`, `--import`, `--unregister`)

Een distributie opslaan als `.tar`-archief (handig als back-up of om naar een andere schijf te verplaatsen):

```powershell change
New-Item -Path 'D:\WSL\Backups' -ItemType Directory -Force
wsl --shutdown
wsl --export Ubuntu D:\WSL\Backups\ubuntu-backup.tar
```

Importeren op een eigen locatie (bijvoorbeeld op `D:\` om ruimte op `C:` te besparen):

```powershell change
New-Item -Path 'D:\WSL\UbuntuLab' -ItemType Directory -Force
wsl --import UbuntuLab D:\WSL\UbuntuLab D:\WSL\Backups\ubuntu-backup.tar --version 2
```

Een niet langer benodigde testdistributie volledig verwijderen (wist de volledige virtuele Linux-schijf):

```powershell danger
wsl --unregister UbuntuLab
```

### 4. Geheugen, CPU en systemd configureren

Begrens het RAM- en CPU-gebruik van WSL 2 voor alle distributies via het bestand `%USERPROFILE%\.wslconfig` op Windows (herstart daarna met `wsl --shutdown`):

```ini change
[wsl2]
memory=4GB
processors=2
swap=2GB
```

Binnen een distributie zelf stel je opties in via `/etc/wsl.conf` (bijvoorbeeld om `systemd` in te schakelen voor services):

```ini change
[boot]
systemd=true
```

> [!VERIFIEER] In recente WSL-releases op Windows 11 bestaan aanvullende `.wslconfig`-opties zoals `networkingMode=mirrored` (voor betere VPN- en IPv6-compatibiliteit) en `autoMemoryReclaim=gradual`. Controleer met `wsl --version` en op Microsoft Learn welke opties door jouw geinstalleerde WSL-versie worden ondersteund.

### 5. Bestanden uitwisselen tussen Windows en Linux

- Vanuit Linux bereik je Windows-stations onder `/mnt/c`, `/mnt/d`, enzovoort.
- Vanuit Windows Verkenner bereik je de Linux-bestanden veilig via `\\wsl$\Ubuntu\home\gebruiker` (of door in de Linux-shell `explorer.exe .` uit te voeren).
- Bewerk Linux-bestanden **nooit** rechtstreeks in verborgen `AppData\Local\Packages\...`-mappen vanuit Windows; dat beschadigt Linux-bestandsrechten.

## Voorbeeld / Voorbeelduitvoer

Voorbeelduitvoer van `wsl --list --verbose` en `wsl --status` op werkstation `WKS-DEV01`:

```text output
  NAME      STATE           VERSION
* Ubuntu    Running         2
  Debian    Stopped         2
```

```text output
Default Distribution: Ubuntu
Default Version: 2
```

## Veelvoorkomende fouten

- **`WslRegisterDistribution failed with error: 0x80370102`.** Hardwarevirtualisatie staat uit in UEFI/BIOS, of je draait Windows in een VM zonder nested virtualization. Schakel Intel VT-x/AMD-V (of nested virtualization op de hypervisor) in en controleer dat het Windows-onderdeel `VirtualMachinePlatform` is geactiveerd.
- **`0x800701bc` (WSL 2 vereist een update van de kernelcomponent).** Voer `wsl --update` uit vanuit een verhoogde PowerShell-sessie.
- **Projecten of `git`-commando's zijn extreem traag.** De bestanden staan in `/mnt/c/...` (Windows NTFS). Verplaats je werkmap naar het Linux-bestandssysteem (bijv. `~/projecten`) voor normale prestaties.
- **`vmmem` gebruikt te veel werkgeheugen.** Maak `%USERPROFILE%\.wslconfig` aan met een `memory=`-limiet en herstart WSL via `wsl --shutdown`.
- **Geen DNS of internet in WSL achter een zakelijke VPN.** De standaard NAT-modus botst soms met VPN-DNS of MTU. Controleer `/etc/resolv.conf` in Linux of onderzoek mirrored networking op Windows 11.

## Controle achteraf

1. Controleer met `wsl --list --verbose` dat je distributie op `VERSION 2` staat.
2. Start de distro met `wsl` en test netwerk en pakketbeheer (bijvoorbeeld `uname -a`, `ip a` en `sudo apt update`).
3. Controleer bij gebruik van `.wslconfig` in Taakbeheer dat `vmmemWSL` binnen de ingestelde geheugenlimiet blijft.

> [!GEVAAR] `wsl --unregister Naam` verwijdert de volledige virtuele schijf (`ext4.vhdx`) en alle bestanden binnen die distributie zonder prullenbak. Maak vooraf altijd een export met `wsl --export` als er nog belangrijke bestanden of scripts in staan.

---
id: windows-printerbeheer-powershell
title: Printers, poorten en printwachtrijen beheren met PowerShell
category: windows
subcategory: Printers en randapparatuur
description: Netwerkprinters, TCP/IP-poorten, printerdrivers en printwachtrijen op Windows inventariseren, installeren, opschonen en verwijderen met de PrintManagement-module.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows, PowerShell, PrintManagement, Spooler]
tags: [printer, printers, printbeheer, printmanagement, Get-Printer, Add-Printer, Add-PrinterPort, Add-PrinterDriver, Remove-Printer, Remove-PrinterPort, Get-PrintJob, Remove-PrintJob, Restart-PrintJob, Set-PrintConfiguration, spooler, print spooler, tcp/ip poort, 9100, netwerkprinter, wachtrij, pnputil]
wp: [B1-K1-W3, B1-K1-W1, P2-K1-W2]
related: [printerproblemen-diagnosepad, services-processen-beheren, windows-register-reg-commando, gpo-beheer-powershell, test-netconnection]
rights: Printers en taken bekijken kan als gebruiker; poorten, drivers, lokale printers toevoegen en de Print Spooler beheren vereisen Administratorrechten
status: general
errorcodes: [0x0000011b, 0x00000709, Print spooler service is not running]
source: Microsoft Learn - PrintManagement PowerShell-module | https://learn.microsoft.com/en-us/powershell/module/printmanagement/ | official | niet live gecontroleerd (2026-12)
---
## Doel / Wanneer gebruik je dit

Met de PowerShell-module `PrintManagement` richt je netwerkprinters consistent en zonder klikwerk in op werkplekken en printservers. Daarnaast kun je vastgelopen printwachtrijen snel inspecteren en legen, ook op afstand op een printserver (`-ComputerName`).

> [!INFO] Voor het brede servicedesk-diagnosepad bij printstoringen (papierstoring, netwerk, gebruiker) zie het artikel over printer- en driverproblemen. Dit artikel geeft de concrete PowerShell-commando's voor beheer en uitrol.

## De drie bouwstenen van een lokale/TCP-IP netwerkprinter

In Windows is een direct aangesloten TCP/IP-netwerkprinter altijd opgebouwd uit drie onderdelen die je in vaste volgorde inricht:

| Laag | PowerShell-cmdlets | Functie |
| --- | --- | --- |
| 1. Driver | `pnputil /add-driver`, `Add-PrinterDriver`, `Get-PrinterDriver` | Vertaalt documenten naar de printertaal (PCL6, PostScript, IPP Class Driver) |
| 2. Poort | `Add-PrinterPort`, `Get-PrinterPort`, `Remove-PrinterPort` | Bepaalt het doeladres, bij voorkeur Standard TCP/IP op vast IP-adres (poort 9100) |
| 3. Printerobject | `Add-Printer`, `Get-Printer`, `Set-PrintConfiguration` | Koppelt naam, poort en driver; hierop landen afdruktaken (`Get-PrintJob`) |

## Commando's

### 1. Bestaande printers, poorten, drivers en wachtrijen inventariseren

```powershell safe
Get-Printer | Select-Object Name, ComputerName, DriverName, PortName, PrinterStatus, Shared
Get-PrinterPort | Select-Object Name, PrinterHostAddress, PortNumber
Get-PrinterDriver | Select-Object Name, PrinterEnvironment, MajorVersion
```

Printers en wachtrijen op een printserver op afstand opvragen:

```powershell safe
Get-Printer -ComputerName 'SRV-PRINT01' | Select-Object Name, ShareName, PortName, PrinterStatus, JobCount
```

### 2. Netwerkprinter volledig installeren via TCP/IP-poort

Stap 1: Zet eerst het uitgepakte `.inf`-driverpakket in de Windows Driver Store met `pnputil`, en registreer daarna de exacte drivernaam (zoals vermeld in het `.inf`-bestand) met `Add-PrinterDriver`:

```powershell change admin
pnputil.exe /add-driver "C:\Drivers\Printer\oemsetup.inf" /install
Add-PrinterDriver -Name "Contoso Universal PCL6"
```

Stap 2: Maak een Standard TCP/IP-poort aan op het vaste IP-adres van de printer (standaard RAW poort `9100`):

```powershell change admin
Add-PrinterPort -Name "IP_10.10.20.50" -PrinterHostAddress "10.10.20.50" -PortNumber 9100
```

Stap 3: Maak het printerobject aan en stel direct standaardopties in (zoals dubbelzijdig afdrukken):

```powershell change admin
Add-Printer -Name "PRN-Kantoor-01" -DriverName "Contoso Universal PCL6" -PortName "IP_10.10.20.50" -Location "Verdieping 2 - Werkruimte"
Set-PrintConfiguration -PrinterName "PRN-Kantoor-01" -DuplexingMode TwoSidedLongEdge -Color $false
```

### 3. Gedeelde printer van een printserver koppelen

Als een werkplek via een Windows-printserver afdrukt, koppel je de gedeelde wachtrij in gebruikerscontext:

```powershell change
Add-Printer -ConnectionName "\\SRV-PRINT01\PRN-Kantoor-01"
```

### 4. Printwachtrij beheren en vastgelopen taken opruimen

Taken bekijken, een taak pauzeren, herstarten of verwijderen:

```powershell safe
Get-PrintJob -PrinterName "PRN-Kantoor-01" | Select-Object Id, DocumentName, UserName, JobStatus, Size, SubmittedTime
```

```powershell change admin
# Enkele taak verwijderen (gebruik het ID uit Get-PrintJob)
Remove-PrintJob -PrinterName "PRN-Kantoor-01" -ID 14

# Alle vastgelopen taken in een wachtrij verwijderen
Get-PrintJob -PrinterName "PRN-Kantoor-01" | Remove-PrintJob
```

Als een taak hardnekkig op `Deleting` blijft hangen, stop je de `Spooler`-service, leeg je de spoolmap en start je de service opnieuw (let op: dit wist alle lopende afdruktaken op deze computer of printserver):

```powershell danger admin
Stop-Service -Name Spooler -Force
Remove-Item -Path 'C:\Windows\System32\spool\PRINTERS\*' -Force
Start-Service -Name Spooler
```

### 5. Printer en poort netjes verwijderen

Verwijder altijd eerst het printerobject en pas daarna de onderliggende poort:

```powershell change admin
Remove-Printer -Name "PRN-Kantoor-01"
Remove-PrinterPort -Name "IP_10.10.20.50"
```

## Voorbeeld / Voorbeelduitvoer

Voorbeelduitvoer van `Get-Printer` en `Get-PrintJob` op printserver `SRV-PRINT01`:

```text output
Name           DriverName             PortName      PrinterStatus Shared
----           ----------             --------      ------------- ------
PRN-Kantoor-01 Contoso Universal PCL6 IP_10.10.20.50 Normal        True
PRN-Receptie   Contoso Universal PCL6 IP_10.10.20.51 Offline       True
```

```text output
Id DocumentName       UserName JobStatus Size   SubmittedTime
-- ------------       -------- --------- ----   -------------
14 Factuur-2026.pdf   j.jansen Printing  428192 01-12-2026 09:41:10
```

## Veelvoorkomende fouten

- **Printer staat op een WSD-poort en gaat steeds "Offline".** Automatische Windows-detectie kiest vaak een WSD-poort in plaats van een vaste TCP/IP-poort. Maak een Standard TCP/IP-poort met vast IP-adres (of DHCP-reservering) aan en koppel de printer daarop.
- **`Add-PrinterDriver` meldt dat het stuurprogramma niet is gevonden.** Het pakket moet eerst met `pnputil /add-driver` in de Driver Store zijn geladen, en `-Name` moet teken-voor-teken overeenkomen met de exacte drivernaam uit het `.inf`-bestand.
- **Poort kan niet worden verwijderd (`resource is in use`).** Er is nog een printerobject gekoppeld aan de poort, of er staat nog een taak in de wachtrij. Verwijder eerst de taken en het printerobject (`Remove-Printer`).
- **Fout `0x0000011b` of `0x00000709` bij koppelen van een gedeelde netwerkprinter.** Deze fouten hangen vaak samen met aangescherpte RPC-authenticatie en Point and Print-beveiligingsupdates (na PrintNightmare) op Windows-printservers en clients. Controleer Windows-updates aan beide kanten en gebruik bij voorkeur Type 4 (v4) drivers of goedgekeurde Point and Print-GPO's.

> [!VERIFIEER] In Windows 11 (vanaf versie 24H2) introduceert Microsoft **Windows Protected Print Mode** (WPP), waarbij legacy third-party printerdrivers worden uitgeschakeld ten gunste van moderne IPP/Mopria-printers. Controleer of WPP op jouw werkplekken actief is voordat je oudere fabrikantdrivers uitrolt.

## Controle achteraf

1. Test netwerkbereikbaarheid naar de printer op poort 9100: `Test-NetConnection -ComputerName 10.10.20.50 -Port 9100`.
2. Controleer met `Get-Printer -Name "PRN-Kantoor-01"` dat `PrinterStatus` op `Normal` staat.
3. Controleer dat de `Spooler`-service draait (`Get-Service Spooler`) en druk een testpagina af (via **Printereigenschappen** of vanuit een applicatie).

---
id: windows-powercfg-batterij-slaapstand
title: Energiebeheer, batterijrapport en slaapstand analyseren met powercfg
category: windows
subcategory: Hardware en energiebeheer
description: Laptopaccu's controleren met /batteryreport, stroomverbruik in slaapstand onderzoeken met /sleepstudy en /energy, en ongewenst ontwaken of sluimerstand beheren met powercfg.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, powercfg, CMD, PowerShell]
tags: [powercfg, energiebeheer, batterij, accu, batteryreport, sleepstudy, energy, slaapstand, sleep, sluimerstand, hibernate, hiberfil, modern standby, s0, s3, wake, lastwake, requests, wake_armed, waketimers, energiebeheerschema, laptop accu, leeglopen]
wp: [B1-K1-W1, B1-K1-W3]
related: [systeeminformatie-drivers, trage-pc-diagnosepad, schijf-vol-windows-diagnosepad, event-viewer-get-winevent-wevtutil, cmd-basiscommandos-naslag]
rights: Basisrapporten zoals /batteryreport en /list werken vaak als gebruiker; /energy, /sleepstudy, /requests, /hibernate en wijzigingen vereisen Administratorrechten
status: general
errorcodes: [Kernel-Power 41, Power-Troubleshooter 1]
source: Microsoft Learn - Powercfg command-line options | https://learn.microsoft.com/en-us/windows-hardware/design/device-experiences/powercfg-command-line-options | official | niet live gecontroleerd (2026-12)
---
## Doel / Wanneer gebruik je dit

`powercfg.exe` is het standaard Windows-hulpmiddel om energiebeheer, slaapstanden en batterijgezondheid diepgaand te analyseren en in te stellen. Het is vooral nuttig bij servicedeskmeldingen over laptops waarvan de accu snel leegloopt, die warm worden in een laptoptas, niet in slaapstand gaan of steeds uit zichzelf ontwaken.

Gebruik `powercfg` wanneer je:

- Objectief wilt vaststellen of een laptopaccu versleten is en vervangen moet worden (`/batteryreport`).
- Wilt onderzoeken waarom een laptop tijdens slaapstand veel batterij verliest (`/sleepstudy`).
- Wilt achterhalen welk apparaat, proces of welke driver de pc wakker houdt of spontaan laat ontwaken (`/requests`, `/lastwake`, `/devicequery wake_armed`).
- Sluimerstand (`hiberfil.sys`) of het actieve energiebeheerschema wilt aanpassen.

## Slaapstanden in Windows (S0, S3 en S4)

| Stand | Naam in Windows | Werking | Kenmerkend gedrag |
| --- | --- | --- | --- |
| `S0 Low Power Idle` | Modern Standby | Laag-vermogen-toestand vergelijkbaar met een smartphone; netwerk kan beperkt actief blijven | Snel ontwaken; kan bij foutieve drivers of achtergrondtaken accu verbruiken |
| `S3` | Traditionele slaapstand (Sleep) | CPU en apparaten uit, alleen werkgeheugen (RAM) blijft onder spanning | Zeer laag verbruik; op veel moderne laptops door fabrikant vervangen door S0 |
| `S4` | Sluimerstand (Hibernate) | Inhoud van RAM wordt naar `C:\hiberfil.sys` geschreven; pc gaat helemaal uit | Geen accuverlies in tas; start iets langzamer op |
| Fast Startup | Snel opstarten | Hybride afsluiten (kerneltoestand opgeslagen in `hiberfil.sys`) | Vereist dat sluimerstand is ingeschakeld |

> [!VERIFIEER] Of een laptop Modern Standby (S0) of traditionele slaapstand (S3) ondersteunt, wordt bepaald door de hardware en UEFI-firmware van de fabrikant. Controleer dit altijd per apparaat met `powercfg /a`.

## Diagnosepad en commando's

### 1. Beschikbare slaapstanden controleren

Controleer direct welke slaapstanden op het systeem actief of geblokkeerd zijn:

```cmd safe
powercfg /a
```

### 2. Batterijgezondheid en capaciteitsverlies meten

Genereer het HTML-batterijrapport (maak eerst de map `C:\Temp` aan als die nog niet bestaat):

```cmd safe
mkdir C:\Temp 2>nul
powercfg /batteryreport /output "C:\Temp\battery-report.html"
```

Open het rapport in een browser en let op drie kerngetallen:

- **DESIGN CAPACITY**: oorspronkelijke fabriekscapaciteit in mWh.
- **FULL CHARGE CAPACITY**: huidige maximaal haalbare capaciteit in mWh. Is deze bijvoorbeeld gezakt onder 60-70% van de ontwerpcapaciteit, dan is de accu merkbaar versleten.
- **CYCLE COUNT**: aantal laadcycli (indien door de batterijcontroller gerapporteerd).

### 3. Energie-efficiëntie en Modern Standby analyseren

Voor systemen met **Modern Standby (S0)** toont `sleepstudy` exact welke apps, drivers of hardwarecomponenten tijdens slaapstand actief bleven en stroom verbruikten:

```cmd safe admin
powercfg /sleepstudy /output "C:\Temp\sleepstudy.html"
```

Voor een 60-seconden-meting van stroomproblemen (zoals te hoge CPU-activiteit, ontbrekende USB-suspend of foutieve timer-resolutie):

```cmd safe admin
powercfg /energy /duration 60 /output "C:\Temp\energy-report.html"
```

### 4. Uitzoeken waarom een pc niet slaapt of spontaan ontwaakt

**Beslismoment:** Gaat de pc helemaal niet in slaapstand, of ontwaakt hij steeds ongevraagd?

- **Pc gaat niet in slaapstand:** Controleer actieve blokkades (bijv. een audiostream, open netwerkshare of lopende back-up):

```cmd safe admin
powercfg /requests
```

- **Pc ontwaakt spontaan:** Controleer de laatste ontwaakbron, geplande wake-timers en alle apparaten die de pc mogen wekken:

```cmd safe admin
powercfg /lastwake
powercfg /waketimers
powercfg /devicequery wake_armed
```

Een storend apparaat (zoals een gevoelige USB-muis of een netwerkkaart die op verkeer ontwaakt) het wekrecht ontnemen (gebruik de exacte naam uit `wake_armed`):

```cmd change admin
powercfg /devicedisablewake "HID-compliant mouse (001)"
```

### 5. Energiebeheerschema's en sluimerstand (`hiberfil.sys`) beheren

Bekijk beschikbare schema's (`*` geeft het actieve schema aan) en activeer een ander schema op basis van GUID:

```cmd safe
powercfg /list
```

```cmd change admin
powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e
```

Sluimerstand uitschakelen om ruimte van `C:\hiberfil.sys` vrij te maken op bijvoorbeeld een desktop of VM (schakelt ook Snel opstarten uit), of juist weer inschakelen:

```cmd change admin
powercfg /hibernate off
```

```cmd change admin
powercfg /hibernate on
```

## Voorbeeld / Voorbeelduitvoer

Voorbeelduitvoer van `powercfg /a` en `powercfg /lastwake` op laptop `LAPTOP-042`:

```text output
The following sleep states are available on this system:
    Standby (S0 Low Power Idle) Network Connected
    Hibernate
    Fast Startup

The following sleep states are not available on this system:
    Standby (S1)
        The system firmware does not support this standby state.
        This standby state is disabled when S0 low power idle is supported.
    Standby (S2)
        The system firmware does not support this standby state.
        This standby state is disabled when S0 low power idle is supported.
    Standby (S3)
        The system firmware does not support this standby state.
        This standby state is disabled when S0 low power idle is supported.
```

```text output
Wake History Count - 1
Wake History [0]
  Wake Source Count - 1
  Wake Source [0]
    Type: Device
    Instance Path: PCI\VEN_8086&DEV_15FB&SUBSYS_00008086&REV_11\3&11583659&0&FE
    Friendly Name: Intel(R) Ethernet Controller
    Description: Intel(R) Ethernet Controller
    Manufacturer: Intel
```

## Veelvoorkomende fouten

- **Laptop wordt warm en loopt leeg in de laptoptas.** Bij Modern Standby (`S0`) kan de laptop soms nog actief blijven op accu wanneer de klep gesloten wordt terwijl de netadapter nog aangesloten was, of door een netwerk- of driverprobleem. Analyseer `sleepstudy.html`, update BIOS en chipsetdrivers, en stel bij vervoer eventueel sluimerstand (`Hibernate`) in bij sluiten van de klep op accu.
- **`powercfg /batteryreport` mislukt met een padfout.** De doelmap in `/output` (zoals `C:\Temp`) moet al bestaan; `powercfg` maakt geen nieuwe mappen aan.
- **Alleen het schema `Balanced` zichtbaar bij `powercfg /list`.** Op systemen met Modern Standby (S0) verbergt Windows standaard extra traditionele schema's zoals `High Performance`; energieprestaties regel je dan via de Windows-energiemodus (**Instellingen > Systeem > Aan/uit en accu**).
- **`powercfg /hibernate off` op een laptop gebruikt om schijfruimte te winnen.** Houd er rekening mee dat een laptop dan niet meer kan sluimeren bij kritiek laag accuniveau; data in open programma's gaan dan verloren als de accu helemaal leeg raakt.
- **`/requests` toont een actieve `SRVNET`- of `Legacy Kernel Caller`-blokkade.** Een open SMB-share op de pc of een audiodriver houdt de slaapstand tegen. Sluit actieve sessies of werk het betreffende stuurprogramma bij.

## Controle achteraf

1. Controleer na het uitschakelen van een wekapparaat met `powercfg /devicequery wake_armed` dat het apparaat niet meer in de lijst staat.
2. Test slaapstand handmatig en controleer na het ontwaken met `powercfg /lastwake` en in Event Viewer (`System`-logboek, bron `Power-Troubleshooter`, Event ID `1`) of de ontwaakbron klopt.
3. Ruim tijdelijke HTML-rapporten in `C:\Temp` op nadat je de bevindingen in het ticket of de documentatie hebt vastgelegd.

> [!TIP] Combineer `powercfg /batteryreport` met een korte notitie van `DESIGN CAPACITY` en `FULL CHARGE CAPACITY` in je serviceticket: zo onderbouw je een aanvraag voor accuvervanging direct met meetbare cijfers.
