---
id: wsrv-vss-shadowstorage-grootte-beheren
title: VSS Shadow Storage op een apart volume plaatsen en maximale grootte beheren met vssadmin
category: windows-server
subcategory: Opslag en Back-up
description: Verplaats Volume Shadow Copy-opslag naar een apart volume en begrens de maximale grootte met vssadmin om schijfverzadiging te voorkomen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, VSS, vssadmin, PowerShell, NTFS]
tags: [vss, shadowstorage, vssadmin, volume shadow copy, vorige versies, opslagbeheer, ntfs, schijfruimte, snapshots]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-shadow-copies-vorige-versies, windows-server-vss-writers-diagnose, wsrv-wbadmin-bare-metal-recovery-bmr]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Volume Shadow Copy Service (VSS) slaat standaard de wijzigingsblokken (diff area) van schaduwkopieën op hetzelfde volume op als de bronbestanden. Op drukke fileservers veroorzaakt dat extra lees- en schrijfbelasting op dezelfde schijf en kan een plotselinge groei van snapshots het datavolume volledig vullen of bestaande schaduwkopieën voortijdig verwijderen.

Door de VSS Shadow Storage naar een apart NTFS-volume op een eigen fysieke schijf of LUN te verplaatsen en een vaste bovengrens in te stellen, scheid je de I/O-belasting en houd je volledige controle over de retentie van Vorige versies en back-upsnapshots.

| Commando / optie | Functie | Wanneer gebruiken |
| --- | --- | --- |
| `vssadmin list shadowstorage` | Toont alle bestaande opslagkoppelingen en verbruik | Eerste inventarisatie voor wijziging |
| `vssadmin add shadowstorage` | Koppelt een bronvolume aan een nieuw opslagvolume | Nieuwe Shadow Storage op apart volume aanmaken |
| `vssadmin resize shadowstorage` | Past `/maxsize` aan van een bestaande koppeling | Groei begrenzen of uitbreiden zonder snapshots te wissen |
| `vssadmin delete shadowstorage` | Verwijdert de opslagkoppeling | Noodzakelijk voordat je opslag naar een ander volume verplaatst |
| `vssadmin delete shadows` | Verwijdert bestaande schaduwkopieën op een volume | Vereist als oude snapshots een verplaatsing blokkeren |

Houd er rekening mee dat een opslagvolume voor klassieke VSS Shadow Copies geformatteerd moet zijn met NTFS en voldoende vrije ruimte moet bieden voor minimaal 10 tot 20 procent van het bronvolume.

## Stappenplan

Controleer eerst de huidige Shadow Storage-koppelingen, bestaande schaduwkopieën en de beschikbare vrije ruimte op het beoogde doelvolume (in dit voorbeeld `S:` voor bronvolume `D:`).

```cmd safe
vssadmin list shadowstorage
vssadmin list shadows /for=D:
```

Wil je alleen de maximale grootte van een bestaande koppeling op hetzelfde volume aanpassen, dan volstaat `resize shadowstorage`. Zowel percentages (`20%`) als vaste groottes (`100GB` of `UNBOUNDED`) worden ondersteund.

```cmd admin
vssadmin resize shadowstorage /for=D: /on=D: /maxsize=150GB
```

Om Shadow Storage voor `D:` te verplaatsen naar een apart volume `S:`, moeten bestaande schaduwkopieën voor `D:` eerst worden verwijderd. Verwijder daarna de oude koppeling en maak de nieuwe associatie op `S:` aan.

```cmd danger admin
REM Let op: verwijdert alle bestaande schaduwkopieen van D:
vssadmin delete shadows /for=D: /all /quiet
vssadmin delete shadowstorage /for=D: /on=D: /quiet

REM Nieuwe Shadow Storage voor D: op apart volume S: met limiet van 200 GB
vssadmin add shadowstorage /for=D: /on=S: /maxsize=200GB
```

Maak daarna direct een eerste schaduwkopie aan (of wacht op het geplande schema) zodat je kunt verifiëren dat het nieuwe opslagvolume daadwerkelijk wordt gebruikt.

```powershell change admin
Invoke-CimMethod -ClassName Win32_ShadowCopy -MethodName Create -Arguments @{
    Volume  = "D:\"
    Context = "ClientAccessible"
}
```

## Voorbeeld

Onderstaande uitvoer op fileserver `SRV-FS01` laat zien hoe de nieuwe koppeling van datavolume `D:` naar snapshotvolume `S:` wordt aangemaakt en direct zichtbaar is.

```text output
C:\> vssadmin add shadowstorage /for=D: /on=S: /maxsize=200GB
vssadmin 1.1 - Volume Shadow Copy Service administrative command-line tool
(C) Copyright 2001-2013 Microsoft Corp.

Successfully added the shadow copy storage association

C:\> vssadmin list shadowstorage /for=D:
vssadmin 1.1 - Volume Shadow Copy Service administrative command-line tool
(C) Copyright 2001-2013 Microsoft Corp.

Shadow Copy Storage association
   For volume: (D:)\\?\Volume{8b2c4e10-91a4-4f12-b310-77aa12bc9011}\
   Shadow Copy Storage volume: (S:)\\?\Volume{3e91a7c2-55d0-41e9-8c12-1044ff20ab88}\
   Used Shadow Copy Storage space: 320 MB (0%)
   Allocated Shadow Copy Storage space: 640 MB (0%)
   Maximum Shadow Copy Storage space: 200 GB (40%)
```

## Veelvoorkomende fouten

- **Foutmelding "The specified volume shadow copy storage association is in use":** Er staan nog actieve schaduwkopieën op het bronvolume. Verwijder deze eerst met `vssadmin delete shadows /for=D: /all` voordat je de koppeling verwijdert en op een ander volume aanmaakt.
- **Shadow Storage op een ReFS-volume plaatsen:** Klassieke VSS Shadow Copies voor gedeelde mappen ondersteunen geen ReFS als opslagvolume. Gebruik altijd een NTFS-volume voor de diff area.
- **Te kleine `/maxsize` tijdens drukke back-upvensters:** Wanneer de limiet lager is dan de schrijfintensiteit tijdens een back-up of defragmentatie, verwijdert Windows automatisch de oudste schaduwkopieën (Event ID 36 in het System-logboek). Monitor het verbruik regelmatig en ruim minimaal 15% marge in.
- **Volume-ID in plaats van stationsletter bij mountpoints:** Voor volumes zonder stationsletter gebruik je het volledige volume-GUID (`\\?\Volume{...}\`), op te vragen met `mountvol`.

## Controle achteraf

Controleer via PowerShell en `vssadmin` of de nieuwe koppeling actief is, hoeveel ruimte er is toegewezen en of er geen VSS-fouten in het gebeurtenislogboek staan.

```powershell safe
vssadmin list shadowstorage /for=D:
Get-CimInstance -ClassName Win32_ShadowStorage |
    Select-Object Volume, DiffVolume,
        @{Name='UsedGB';Expression={[math]::Round($_.UsedSpace / 1GB, 2)}},
        @{Name='MaxGB';Expression={[math]::Round($_.MaxSpace / 1GB, 2)}}
Get-WinEvent -FilterHashtable @{LogName='System'; ProviderName='volsnap'; Level=2,3} -MaxEvents 10 -ErrorAction SilentlyContinue
```

Controleer in de uitvoer dat `DiffVolume` naar het aparte volume `S:` verwijst, dat `MaxGB` overeenkomt met de ingestelde limiet en dat `volsnap` geen nieuwe fouten of waarschuwingen over ruimtegebrek meldt.
---
id: wsrv-wbadmin-bare-metal-recovery-bmr
title: Bare Metal Recovery (BMR) back-up maken en herstellen met Windows Server Backup
category: windows-server
subcategory: Back-up en Herstel
description: Maak een volledige Bare Metal Recovery-back-up met Windows Server Backup en herstel een server naar kaal ijzer of een nieuwe VM.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Windows Server Backup, wbadmin, PowerShell, WinRE]
tags: [bmr, bare metal recovery, wbadmin, windows server backup, disaster recovery, system state, winre, herstel, backup]
wp: [B1-K2-W2, P2-K2-W2]
related: [windows-server-backup-wbadmin, windows-server-vss-writers-diagnose, wsrv-vss-shadowstorage-grootte-beheren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Bare Metal Recovery (BMR) back-up bevat alles wat nodig is om een fysieke of virtuele Windows Server volledig vanaf nul te herstellen: de EFI- of systeempartitie, het besturingssysteemvolume (`C:`), de System State (register, Active Directory, certificaatdiensten, IIS-metabase) en alle overige kritieke volumes. Zonder BMR-back-up moet je bij een defecte systeemschijf of ransomware-incident eerst Windows opnieuw installeren en alle rollen handmatig herconfigureren.

Met Windows Server Backup (`wbadmin` en de PowerShell-module `WindowsServerBackup`) maak je zowel eenmalige als geplande BMR-back-ups naar een lokale schijf, een aparte back-uppartitie of een netwerkshare.

| Optie / Cmdlet | Doel | Opmerking |
| --- | --- | --- |
| `wbadmin start backup -allCritical` | Maakt eenmalige BMR-back-up van alle kritieke volumes | Bevat automatisch OS, EFI en System State |
| `-vssFull` | Voert volledige VSS-back-up uit en knipt applicatielogs af | Gebruik `-vssCopy` als er ook een andere back-uptools draait |
| `Add-WBBareMetalRecovery` | Voegt BMR toe aan een PowerShell-back-upbeleid | Geschikt voor herhaalbare en geplande taken |
| `wbadmin get versions` | Toont beschikbare herstelpunten op het back-updoel | Nodig om de juiste `-version` identifier op te vragen |
| `wbadmin start sysrecovery` | Start volledig systeemherstel vanuit WinRE | Alleen uitvoerbaar in Windows Recovery Environment |

Let erop dat een netwerkshare (`\\SRV-BKP01\Backups`) bij `wbadmin` per server slechts één versie bewaart (elke nieuwe run overschrijft de vorige), terwijl een toegewezen lokale back-upschijf meerdere incrementele herstelpunten via VSS vasthoudt.

## Stappenplan

Installeer eerst de functie Windows Server Backup als deze nog niet op de server aanwezig is.

```powershell change admin
Install-WindowsFeature -Name Windows-Server-Backup
Get-WindowsFeature -Name Windows-Server-Backup
```

Start een eenmalige Bare Metal Recovery-back-up naar een dedicated back-upvolume `E:`. Voeg eventuele extra datavolumes toe met `-include:` als je die ook in dezelfde back-up wilt opnemen.

```cmd admin
wbadmin start backup -backupTarget:E: -allCritical -vssFull -quiet
```

Wil je de BMR-back-up liever scriptbaar via PowerShell configureren en uitvoeren (bijvoorbeeld naar een externe schijf of netwerkpad), gebruik dan de `WBPolicy`-cmdlets.

```powershell change admin
$beleid = New-WBPolicy
Add-WBBareMetalRecovery -Policy $beleid
$doel = New-WBBackupTarget -VolumePath "E:"
Add-WBBackupTarget -Policy $beleid -Target $doel
Set-WBVssBackupOptions -Policy $beleid -VssFullBackup

Start-WBBackup -Policy $beleid
```

Voor het herstellen start je de doelserver op vanaf de Windows Server ISO in de Windows Recovery Environment (WinRE). Kies **Repair your computer** > **Troubleshoot** > **Command Prompt** (of **System Image Recovery**) en voer onderstaand herstelcommando uit met de gewenste versie-ID.

```cmd danger admin
REM Uitvoeren in WinRE (niet op een draaiende productie-OS!)
wbadmin get versions -backupTarget:E:
wbadmin start sysrecovery -version:12/09/2026-02:00 -backupTarget:E: -restoreAllVolumes -recreateDisks -quiet
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01` toont het opvragen van de gemaakte BMR-herstelpunten op volume `E:` en de gedetailleerde status van de laatste back-uptaak.

```text output
C:\> wbadmin get versions -backupTarget:E:
wbadmin 1.0 - Backup command-line tool
(C) Copyright Microsoft Corporation. All rights reserved.

Backup time: 12/9/2026 2:00 AM
Backup target: Fixed Disk labeled BACKUP-E(E:)
Version identifier: 12/09/2026-02:00
Can recover: Volume(s), File(s), Application(s), Bare Metal Recovery, System State
Snapshot ID: {9a4f1c20-7b12-4e88-a341-5521bb09e412}

PS C:\> Get-WBSummary | Select-Object LastSuccessfulBackupTime, LastBackupResultHR, NumberOfVersions

LastSuccessfulBackupTime LastBackupResultHR NumberOfVersions
------------------------ ------------------ ----------------
9-12-2026 02:14:38                        0               14
```

## Veelvoorkomende fouten

- **Te kleine doelschijf bij herstel met `-recreateDisks`:** De fysieke of virtuele doelschijf moet minimaal even groot zijn als de originele schijf in de back-up; een enkele megabyte kleiner laat het herstel direct falen.
- **BIOS versus UEFI-mismatch:** Een BMR-back-up van een UEFI/GPT-server kun je alleen herstellen naar een systeem dat eveneens in UEFI-modus opstart (voor Hyper-V: Generation 2 VM).
- **Gebruik van `-vssFull` naast een derde partij back-upoplossing:** `-vssFull` knipt transactielogs van SQL of Exchange af, waardoor incrementele ketens van bijvoorbeeld Veeam breken. Gebruik in dat geval `-vssCopy`.
- **Onbereikbare netwerkshare in WinRE:** In WinRE is de netwerkadapter soms niet automatisch geconfigureerd. Gebruik `wpeinit` en `netsh interface ip set address` voordat je een BMR-herstel vanaf een UNC-pad start.

## Controle achteraf

Controleer na elke back-up de resultaatcode (`0` betekent geslaagd), de aanwezigheid van `Bare Metal Recovery` in de versie-eigenschappen en de status van de VSS-writers.

```powershell safe
Get-WBSummary
Get-WBJob -Previous 5 | Select-Object JobType, StartTime, EndTime, JobState, HResult
wbadmin get versions -backupTarget:E:
```

Controleer dat `LastBackupResultHR` en `HResult` gelijk zijn aan `0`, dat `Can recover` de tekst `Bare Metal Recovery` bevat en test het herstel periodiek in een geïsoleerde test-VM.
---
id: wsrv-storage-bus-cache-stand-alone
title: Storage Bus Cache inschakelen op standalone Windows Server voor NVMe/SSD-versnelling
category: windows-server
subcategory: Opslag en Bestandsbeheer
description: Versnel harde schijven op een standalone Windows Server door NVMe- of SSD-cache te configureren met de StorageBusCache-module.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Storage Bus Cache, Storage Spaces, NVMe]
tags: [storage bus cache, nvme, ssd, hdd, storage spaces, powershell, opslagprestaties, caching, standalone server]
wp: [P2-K1-W1, P2-K1-W2]
related: [windows-server-disk-initialiseren-powershell, wsrv-diskpart-gpt-mbr-dynamische-schijven, wsrv-storage-qos-hyperv-sofs]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een standalone Windows Server zonder Failover Cluster was de krachtige Storage Bus Layer (SBL)-caching lange tijd exclusief voorbehouden aan Storage Spaces Direct (S2D). Vanaf Windows Server 2022 biedt Microsoft echter **Storage Bus Cache** voor standalone servers, waarmee je snelle NVMe- of SSD-schijven als lees- en schrijfcache voor tragere HDD-capaciteitsschijven inzet.

De cachelaag wordt transparant gekoppeld tussen de fysieke capaciteitsschijven en Storage Spaces. Schrijfacties en veelgelezen blokken worden opgevangen door de NVMe/SSD-laag en op de achtergrond efficiënt naar de HDD's doorgeschreven, wat de random IOPS-prestaties drastisch verhoogt tegen een fractie van de kosten van all-flash opslag.

| Cmdlet | Functie | Toepassing |
| --- | --- | --- |
| `Get-PhysicalDisk` | Controleert `MediaType`, `CanPool` en `HealthStatus` | Voorbereidende hardwarecontrole |
| `Enable-StorageBusCache` | Activeert de Storage Bus Layer en bindt cache aan capaciteit | Eenmalige inrichting op standalone server |
| `Get-StorageBusBinding` | Toont welke capaciteitsschijf aan welke cacheschijf hangt | Verificatie van de koppelingen en verhouding |
| `Get-StorageBusCache` | Toont globale cache-instellingen en status | Controle op `ProvisionMode` en `CacheMode` |
| `Set-StorageBusProfile` | Past cachemodus aan (bijv. ReadWrite of WriteOnly) | Fijnafstemming van lees-/schrijfgedrag |

Zorg dat zowel de cache- als de capaciteitsschijven leeg zijn (`CanPool = True`), aangesloten zijn via een HBA in IT-modus (geen hardware-RAID) en dat het aantal capaciteitsschijven bij voorkeur een veelvoud is van het aantal cacheschijven voor een gelijke verdeling.

## Stappenplan

Controleer eerst welke schijven aanwezig zijn, welk `MediaType` ze hebben (`SSD` of `HDD`) en of ze schoon zijn om op te nemen in de Storage Bus Cache.

```powershell safe
Get-PhysicalDisk | Select-Object Number, FriendlyName, MediaType, BusType, Size, CanPool, HealthStatus | Format-Table -AutoSize
Get-Module -ListAvailable StorageBusCache
```

Als een beoogde data- of cacheschijf nog oude partities bevat (uiteraard NOOIT de OS-schijf!), maak deze dan eerst leeg met `Clear-Disk`. Controleer altijd dubbel het schijfnummer.

```powershell danger admin
# Vervang de nummers door de daadwerkelijke lege cache- en capaciteitsschijven
Clear-Disk -Number 1, 2, 3, 4 -RemoveData -RemoveOEM -Confirm:$false
```

Importeer de module `StorageBusCache`, schakel de cachelaag in en laat Windows automatisch de NVMe/SSD-schijven aan de HDD-schijven binden. Maak daarna een Storage Pool en virtuele schijf aan op de versnelde capaciteitsschijven.

```powershell change admin
Import-Module StorageBusCache

# Activeer Storage Bus Cache met standaardinstellingen (ReadWrite voor HDD)
Enable-StorageBusCache

# Maak daarna een Storage Pool op de gecachete HDD's
$poolDisks = Get-PhysicalDisk -CanPool $true | Where-Object MediaType -eq "HDD"
New-StoragePool -FriendlyName "Pool-CachedData" `
    -StorageSubSystemFriendlyName "Windows Storage*" `
    -PhysicalDisks $poolDisks
```

## Voorbeeld

Onderstaande uitvoer op `SRV-STOR01` (met 1 NVMe-cacheschijf en 4 SATA-HDD's) toont de actieve Storage Bus-koppelingen na het inschakelen van de cache.

```text output
PS C:\> Get-StorageBusBinding

DeviceGuid                             DeviceNumber CacheDeviceGuid                        CacheDeviceNumber IsDirty
----------                             ------------ ---------------                        ----------------- -------
{1a2b3c4d-0001-4a2b-9c00-111111111111}            2 {9f8e7d6c-0000-4a2b-9c00-000000000000}                 1   False
{1a2b3c4d-0002-4a2b-9c00-222222222222}            3 {9f8e7d6c-0000-4a2b-9c00-000000000000}                 1   False
{1a2b3c4d-0003-4a2b-9c00-333333333333}            4 {9f8e7d6c-0000-4a2b-9c00-000000000000}                 1   False
{1a2b3c4d-0004-4a2b-9c00-444444444444}            5 {9f8e7d6c-0000-4a2b-9c00-000000000000}                 1   False

PS C:\> Get-StorageBusCache

ProvisionMode         : Shared
SharedCachePercent    : 15
CacheMetadataReserve  : 32 GB
CacheModeHDD          : ReadWrite
CacheModeSSD          : WriteOnly
```

## Veelvoorkomende fouten

- **Schijven worden als `Unspecified` herkend:** Als de HBA-controller het mediatype niet doorgeeft, weet `Enable-StorageBusCache` niet welke schijven cache of capaciteit zijn. Stel het type vooraf in met `Set-PhysicalDisk -FriendlyName "..." -MediaType SSD` of `HDD`.
- **Hardware-RAID-controller tussen OS en schijven:** Storage Bus Cache vereist directe toegang tot fysieke schijven (JBOD/HBA). Achter een RAID-controller ontbreken unieke schijf-ID's en SMART/cache-eigenschappen.
- **Minder dan twee cacheschijven bij productie-schrijfcache:** Als een enkele NVMe-cacheschijf met vuile schrijfcache (`IsDirty = True`) uitvalt, ontstaat dataverlies op de onderliggende HDD's. Gebruik in productie altijd minimaal twee cacheschijven met een Mirror- of Parity-resiliency in Storage Spaces.
- **Uitvoeren op een geclusterde server:** `Enable-StorageBusCache` is bedoeld voor standalone servers; op een Failover Cluster gebruik je in plaats daarvan `Enable-ClusterStorageSpacesDirect`.

## Controle achteraf

Controleer de status van alle koppelingen, de gezondheid van de fysieke schijven en of de Storage Bus Cache zonder fouten draait.

```powershell safe
Get-StorageBusCache
Get-StorageBusBinding | Format-Table DeviceNumber, CacheDeviceNumber, IsDirty -AutoSize
Get-StoragePool -FriendlyName "Pool-CachedData" | Select-Object FriendlyName, HealthStatus, OperationalStatus, Size
```

Controleer in de uitvoer dat elke HDD gekoppeld is aan een `CacheDeviceNumber`, dat de `HealthStatus` van de pool `Healthy` is en dat er geen gedegradeerde schijven worden gemeld.
---
id: wsrv-diskpart-gpt-mbr-dynamische-schijven
title: Schijven beheren met diskpart en PowerShell: GPT versus MBR en online volume-uitbreiding
category: windows-server
subcategory: Schijfbeheer
description: Converteer schijven veilig tussen MBR en GPT, breid volumes online uit zonder downtime en voorkom verouderde dynamische schijven.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, diskpart, Storage, GPT, MBR]
tags: [diskpart, gpt, mbr, mbr2gpt, dynamische schijven, resize-partition, schijfbeheer, volume uitbreiden, storage]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-disk-initialiseren-powershell, windows-server-chkdsk-repair-volume, wsrv-storage-bus-cache-stand-alone]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het inrichten of uitbreiden van virtuele en fysieke Windows Servers kom je regelmatig schijven tegen die nog met Master Boot Record (MBR) zijn gepartitioneerd of onnodig naar een dynamische schijf zijn geconverteerd. MBR ondersteunt maximaal 2 TB per schijf en slechts vier primaire partities, terwijl GUID Partition Table (GPT) schijven tot 9,4 ZB en 128 primaire partities ondersteunt en bovendien redundante partitietabellen bijhoudt.

Dynamische schijven (Dynamic Disks) zijn door Microsoft uitgefaseerd en worden afgeraden ten gunste van Basic Disks met GPT en Storage Spaces. Met PowerShell en `diskpart` breid je bestaande NTFS-volumes direct online uit nadat een virtuele schijf (VHDX/VMDK) of SAN-LUN is vergroot, zonder de server te herstarten.

| Kenmerk | MBR (Basic) | GPT (Basic) | Dynamische schijf |
| --- | --- | --- | --- |
| Maximale schijfgrootte | 2 TB | > 2 TB (tot 9,4 ZB) | Afhankelijk van MBR/GPT |
| Max. primaire partities | 4 (of 3 + uitgebreid) | 128 in Windows | Onbeperkt (LDM-volumes) |
| Vereist voor UEFI-boot | Nee (BIOS/Legacy) | Ja (UEFI) | Niet aanbevolen |
| Online uitbreiden | Ja (tot 2 TB grens) | Ja | Ja, maar lastig te herstellen |
| Aanbeveling Windows Server | Verouderd | Standaardkeuze | Uitgefaseerd (gebruik Storage Spaces) |

Gebruik PowerShell (`Storage`-module) als voorkeursmethode voor automatisering en `diskpart` wanneer je in WinRE werkt of snelle interactieve controles uitvoert.

## Stappenplan

Controleer eerst alle aangesloten schijven, hun partitiestijl (`MBR` of `GPT`), de maximale uitbreidbare grootte en laat Windows eventueel vergrote SAN- of VM-schijven opnieuw inlezen.

```powershell safe
Update-HostStorageCache
Get-Disk | Select-Object Number, FriendlyName, PartitionStyle, @{Name='SizeGB';Expression={[math]::Round($_.Size/1GB,1)}}, OperationalStatus
Get-PartitionSupportedSize -DriveLetter E |
    Select-Object @{Name='MinGB';Expression={[math]::Round($_.SizeMin/1GB,1)}},
                  @{Name='MaxGB';Expression={[math]::Round($_.SizeMax/1GB,1)}}
```

Breid een bestaand basisvolume (`E:`) online uit naar de volledige beschikbare vrije ruimte achter de partitie met PowerShell.

```powershell change admin
$maxGrootte = (Get-PartitionSupportedSize -DriveLetter E).SizeMax
Resize-Partition -DriveLetter E -Size $maxGrootte
```

Wil je een lege schijf (bijvoorbeeld schijf 2) van MBR naar GPT converteren met `diskpart`, dan kan dat alleen als de schijf geen partities bevat. Voor een bestaande Windows-systeemschijf zonder dataverlies gebruik je `mbr2gpt.exe` (daarna schakel je de firmware om van BIOS naar UEFI).

```cmd danger admin
REM Alleen voor een lege of te wissen dataschijf (schijf 2)
diskpart
select disk 2
clean
convert gpt
create partition primary
format fs=ntfs quick label="Data"
assign letter=F
exit
```

Om te testen of een OS-schijf (schijf 0) veilig zonder dataverlies van MBR naar GPT kan worden geconverteerd, valideer je deze eerst met `mbr2gpt`.

```cmd safe
mbr2gpt /validate /disk:0 /allowFullOS
```

## Voorbeeld

Onderstaande uitvoer op `SRV-APP01` toont het online uitbreiden van dataschijf `E:` nadat de virtuele schijf in Hyper-V van 100 GB naar 250 GB is vergroot.

```text output
PS C:\> Get-Volume -DriveLetter E | Select-Object DriveLetter, FileSystemLabel, @{Name='SizeGB';Expression={[math]::Round($_.Size/1GB,1)}}, @{Name='FreeGB';Expression={[math]::Round($_.SizeRemaining/1GB,1)}}

DriveLetter FileSystemLabel SizeGB FreeGB
----------- --------------- ------ ------
E           Applicaties      100.0   12.4

PS C:\> $max = (Get-PartitionSupportedSize -DriveLetter E).SizeMax
PS C:\> Resize-Partition -DriveLetter E -Size $max
PS C:\> Get-Volume -DriveLetter E | Select-Object DriveLetter, FileSystemLabel, @{Name='SizeGB';Expression={[math]::Round($_.Size/1GB,1)}}, @{Name='FreeGB';Expression={[math]::Round($_.SizeRemaining/1GB,1)}}

DriveLetter FileSystemLabel SizeGB FreeGB
----------- --------------- ------ ------
E           Applicaties      250.0  162.4
```

## Veelvoorkomende fouten

- **Herstelpartitie blokkeert uitbreiden van `C:`:** Een volume kan alleen worden uitgebreid met aaneengesloten niet-toegewezen ruimte direct rechts naast de partitie. Staat de Windows Recovery Partition tussen `C:` en de vrije ruimte in, verplaats of verwijder/herbouw die herstelpartitie dan eerst zorgvuldig.
- **Volume niet uit te breiden voorbij 2 TB:** De onderliggende schijf gebruikt nog MBR. Converteer de schijf eerst naar GPT (voor dataschijven via back-up/migratie of lege conversie; voor OS-schijven via `mbr2gpt`).
- **Per ongeluk naar een dynamische schijf geconverteerd:** Windows kan een dynamische schijf met meerdere volumes niet zonder dataverlies terugzetten naar Basic. Maak een volledige back-up, verwijder alle dynamische volumes en converteer terug naar Basic/GPT.
- **Vergrote VM-schijf nog niet zichtbaar in Windows:** Draai eerst `Update-HostStorageCache` (of `rescan` in `diskpart`) zodat het besturingssysteem de nieuwe schijfgrootte herkent.

## Controle achteraf

Verifieer na de wijziging de partitiestijl, de nieuwe volumegrootte en de integriteit van het bestandssysteem.

```powershell safe
Get-Disk | Select-Object Number, PartitionStyle, IsOffline, HealthStatus
Get-Volume -DriveLetter E | Select-Object DriveLetter, FileSystem, HealthStatus,
    @{Name='SizeGB';Expression={[math]::Round($_.Size/1GB,2)}},
    @{Name='FreeGB';Expression={[math]::Round($_.SizeRemaining/1GB,2)}}
```

Controleer dat `PartitionStyle` op `GPT` staat, `HealthStatus` op `Healthy` staat en de nieuwe `SizeGB` en `FreeGB` overeenkomen met de geplande capaciteit.
---
id: wsrv-robocopy-fileserver-migratie-rechten
title: Bestandsmigratie tussen Windows File Servers met Robocopy met behoud van NTFS-ACL's en tijdstempels
category: windows-server
subcategory: File Server
description: Migreer grote hoeveelheden bestanden tussen Windows File Servers met Robocopy inclusief NTFS-machtigingen, eigenaren en maptijdstempels.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Robocopy, PowerShell, NTFS, SMB]
tags: [robocopy, fileserver migratie, ntfs acl, bestandsmigratie, rechten behouden, delta sync, smb shares, backup mode]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-storage-migration-service-concept, fileserver-agdlp-smbshare, wsrv-smb-bandwidth-limits-throttling]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het vervangen of consolideren van een Windows File Server is het cruciaal dat niet alleen de bestanden zelf worden gekopieerd, maar ook alle NTFS Access Control Lists (ACL's), eigenaren, auditinstellingen en oorspronkelijke wijzigingsdatums van zowel bestanden als mappen. Een standaard Windows Verkenner-kopie of verkeerd ingestelde kopieeropdracht verliest deze metadata of blijft urenlang hangen op vergrendelde bestanden.

Met `robocopy.exe` voer je een gefaseerde migratie uit: eerst een volledige initiële kopie (pre-seed) tijdens kantooruren en vervolgens een of meer snelle delta-synchronisaties tijdens het onderhoudsvenster voordat gebruikers naar de nieuwe server worden omgeschakeld.

| Robocopy-vlag | Betekenis | Waarom belangrijk bij migratie |
| --- | --- | --- |
| `/MIR` | Spiegelt brondirectory exact naar doel (incl. verwijderingen) | Zorgt dat verwijderde bronbestanden ook op doel verdwijnen |
| `/COPYALL` | Kopieert Data, Attributes, Timestamps, Security, Owner, Auditing | Behoudt volledige NTFS-ACL's en eigenaarschap |
| `/DCOPY:DAT` | Kopieert Data, Attributes en Timestamps van mappen | Voorkomt dat alle mappen de huidige datum krijgen |
| `/B` | Gebruikt Backup-modus (`SeBackupPrivilege`/`SeRestorePrivilege`) | Kopieert ook mappen waar Administrators geen NTFS-rechten op hebben |
| `/R:2 /W:3` | Maximaal 2 herpogingen met 3 seconden wachttijd | Voorkomt standaard 1 miljoen herpogingen op open bestanden |
| `/MT:16` | Kopieert met 16 parallelle threads | Versnelt migratie van veel kleine bestanden aanzienlijk |
| `/SECFIX` | Werkt NTFS-rechten bij op reeds gekopieerde bestanden | Onmisbaar bij de finale delta-sync na rechtenwijzigingen |
| `/XJ` | Sluit junction points en symbolische links uit | Voorkomt oneindige lussen en dubbele data |

Exporteer vooraf ook de SMB-shareconfiguratie van de bronserver, omdat Robocopy alleen bestanden en NTFS-rechten kopieert en geen SMB-sharedefinities aanmaakt.

## Stappenplan

Inventariseer eerst de bronshares en exporteer de share-instellingen en share-machtigingen naar CSV zodat je ze op de doelserver exact kunt nabouwen.

```powershell safe
Get-SmbShare | Where-Object { $_.Special -eq $false } |
    Select-Object Name, Path, Description, FolderEnumerationMode, EncryptData |
    Export-Csv -Path "C:\Logs\SmbShares-Export.csv" -NoTypeInformation

Get-SmbShare | Where-Object { $_.Special -eq $false } | ForEach-Object {
    Get-SmbShareAccess -Name $_.Name
} | Export-Csv -Path "C:\Logs\SmbShareAccess-Export.csv" -NoTypeInformation
```

Voer tijdens de voorbereiding de initiële kopie uit vanaf de doelserver (`SRV-FS02`) naar de bronserver (`SRV-FS01`). Maak eerst de logmap aan. Gebruik `/L` als je eerst een proefrun (dry-run) wilt doen zonder iets te schrijven.

```cmd admin
mkdir C:\Logs\Migratie
robocopy "\\SRV-FS01\D$\Afdelingen" "D:\Afdelingen" /E /COPYALL /DCOPY:DAT /B /XJ /R:2 /W:3 /MT:16 /NP /NFL /NDL /LOG:"C:\Logs\Migratie\preseed.log"
```

Zet tijdens het cutover-venster de bronshare op alleen-lezen (of stop de Server-service / sluit open sessies) en draai de finale delta-synchronisatie met `/MIR` en `/SECFIX` zodat verwijderingen en laatst gewijzigde rechten exact worden overgenomen.

```cmd danger admin
REM Let op: /MIR verwijdert bestanden op D:\Afdelingen die niet meer op de bron bestaan
robocopy "\\SRV-FS01\D$\Afdelingen" "D:\Afdelingen" /MIR /COPYALL /DCOPY:DAT /SECFIX /B /XJ /R:2 /W:3 /MT:16 /NP /LOG:"C:\Logs\Migratie\cutover.log"
```

## Voorbeeld

Onderstaande samenvatting aan het einde van het Robocopy-logbestand op `SRV-FS02` toont een geslaagde cutover-delta zonder fouten (`Failed = 0`).

```text output
-------------------------------------------------------------------------------
   ROBOCOPY     ::     Robust File Copy for Windows
-------------------------------------------------------------------------------

  Started : Wednesday, December 9, 2026 21:05:12
   Source : \\SRV-FS01\D$\Afdelingen\
     Dest : D:\Afdelingen\

                Total    Copied   Skipped  Mismatch    FAILED    Extras
     Dirs :     14820        42     14778         0         0         5
    Files :    284910       618    284292         0         0        19
    Bytes : 412.84 g    1.92 g  410.92 g         0         0  184.20 m
    Times :   0:04:18   0:01:44                       0:00:00   0:00:11

    Speed :            20,012,450 Bytes/sec.
    Speed :             1,145.121 MegaBytes/min.
    Ended : Wednesday, December 9, 2026 21:07:07
```

## Veelvoorkomende fouten

- **Geen `/B` gebruiken bij privé- of gebruikersmappen:** Zonder Backup-modus krijg je `ERROR 5 (0x00000005) Access is denied` op mappen waar gebruikers de Administrators-groep hebben verwijderd. Start de prompt als Administrator (lid van Backup Operators of Administrators) en gebruik `/B`.
- **Verkeerde interpretatie van Robocopy exitcodes in scripts:** Robocopy retourneert exitcodes `0` t/m `7` bij succesvolle runs (bijvoorbeeld `1` als bestanden zijn gekopieerd, `3` bij gekopieerde en extra bestanden). Pas vanaf exitcode `8` of hoger is er daadwerkelijk een fout opgetreden.
- **`/MT` te hoog instellen over een trage WAN-lijn of drukke opslag:** `/MT:64` of hoger kan schijf-I/O en SMB-bandbreedte volledig verzadigen. Houd `/MT:8` tot `/MT:16` aan of combineer met SMB Bandwidth Limits.
- **Lokale groepen in bron-ACL's:** Rechten toegekend aan lokale groepen van `SRV-FS01` worden als onbekende SID's overgenomen op `SRV-FS02`. Gebruik daarom altijd domeingroepen volgens AGDLP.

## Controle achteraf

Controleer het logbestand op mislukte kopieeracties en vergelijk steekproefsgewijs de NTFS-ACL's en maptijdstempels tussen bron en doel.

```powershell safe
Select-String -Path "C:\Logs\Migratie\cutover.log" -Pattern "ERROR|FAILED"
(Get-Acl "\\SRV-FS01\D$\Afdelingen\Financien").Access | Select-Object IdentityReference, FileSystemRights, AccessControlType
(Get-Acl "D:\Afdelingen\Financien").Access | Select-Object IdentityReference, FileSystemRights, AccessControlType
```

Controleer dat de kolom `FAILED` in de Robocopy-samenvatting op `0` staat en dat de NTFS-machtigingen op bron en doel exact overeenkomen voordat je de nieuwe SMB-shares vrijgeeft.
---
id: wsrv-fsrm-file-management-tasks-automatiseren
title: FSRM File Management Tasks inrichten voor automatisch archiveren van verouderde bestanden
category: windows-server
subcategory: File Server
description: Verplaats verouderde bestanden automatisch naar een archiefmap met File Server Resource Manager (FSRM) File Management Tasks en PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, FSRM, PowerShell, File Server]
tags: [fsrm, file management tasks, archiveren, expiration, file server, powershell, opslagbeheer, verouderde bestanden, automatisering]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-fsrm-quota-file-screening, fileserver-agdlp-smbshare, wsrv-robocopy-fileserver-migratie-rechten]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op vrijwel elke fileserver blijft een groot deel van de opgeslagen documenten jarenlang onaangeroerd, terwijl deze bestanden wel dure primaire opslagruimte en back-upcapaciteit innemen. Met **File Management Tasks** in File Server Resource Manager (FSRM) laat je Windows Server automatisch periodiek bestanden controleren op leeftijd of classificatie en verouderde bestanden verplaatsen naar een aparte archiefmap (Expiration).

In tegenstelling tot handmatige opschoonscripts bewaart FSRM bij een File Expiration-taak automatisch de originele mappenstructuur en NTFS-rechten in de archiefmap, genereert het overzichtelijke rapporten en kan het gebruikers vooraf via e-mail waarschuwen voordat bestanden worden verplaatst.

| Cmdlet | Functie | Belangrijke parameters |
| --- | --- | --- |
| `New-FsrmFMJAction` | Definieert de actie van de taak | `-Type Expiration`, `-ExpirationFolder` |
| `New-FsrmScheduledTask` | Maakt het uitvoeringsschema | `-Time`, `-Weekly`, `-Monthly` |
| `New-FsrmFileManagementJob` | Maakt de File Management Task aan | `-Name`, `-Namespace`, `-Action`, `-DaysSinceFileLastModified` |
| `Start-FsrmFileManagementJob` | Start een taak direct voor test of handmatige run | `-Name` |
| `Get-FsrmFileManagementJob` | Toont status, laatste run en fouten van taken | `-Name` |

Let op: kies bij voorkeur `-DaysSinceFileLastModified` in plaats van `-DaysSinceFileLastAccessed`, omdat op moderne Windows-servers het bijwerken van `LastAccessTime` om prestatieredenen vaak is uitgeschakeld (`fsutil behavior query DisableLastAccess`).

## Stappenplan

Installeer eerst de FSRM-rolfunctie (indien nog niet aanwezig) en controleer of de archiefmap bestaat.

```powershell change admin
Install-WindowsFeature -Name FS-Resource-Manager -IncludeManagementTools
New-Item -Path "E:\Archief\Projecten" -ItemType Directory -Force | Out-Null
```

Maak daarna via PowerShell een actie (verplaatsen naar `E:\Archief\Projecten`), een maandelijks schema en de daadwerkelijke File Management Task aan voor bestanden in `D:\Shares\Projecten` die langer dan 730 dagen (2 jaar) niet zijn gewijzigd.

```powershell change admin
$actie = New-FsrmFMJAction -Type Expiration -ExpirationFolder "E:\Archief\Projecten"
$schema = New-FsrmScheduledTask -Time (Get-Date "03:00") -Monthly @(1)

New-FsrmFileManagementJob -Name "Archiveer-Projecten-2Jaar" `
    -Description "Verplaatst projectbestanden ouder dan 730 dagen naar E:\Archief\Projecten" `
    -Namespace @("D:\Shares\Projecten") `
    -Action $actie `
    -DaysSinceFileLastModified 730 `
    -Schedule $schema `
    -ReportEnabled $true
```

Start de taak eenmalig handmatig (of test eerst op een kleine testmap) en wacht op voltooiing om het resultaat te controleren.

```powershell change admin
Start-FsrmFileManagementJob -Name "Archiveer-Projecten-2Jaar"
Wait-FsrmFileManagementJob -Name "Archiveer-Projecten-2Jaar" -TimeOut 300
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01` toont de geconfigureerde taak en de bevestiging dat de eerste uitvoering zonder fouten is afgerond.

```text output
PS C:\> Get-FsrmFileManagementJob -Name "Archiveer-Projecten-2Jaar" |
>>     Select-Object Name, Namespace, DaysSinceFileLastModified, LastRun, LastError, RunningStatus

Name                      : Archiveer-Projecten-2Jaar
Namespace                 : {D:\Shares\Projecten}
DaysSinceFileLastModified : 730
LastRun                   : 9-12-2026 03:00:04
LastError                 :
RunningStatus             : None

PS C:\> Get-ChildItem -Path "E:\Archief\Projecten" -Directory

    Directory: E:\Archief\Projecten

Mode                 LastWriteTime         Length Name
----                 -------------         ------ ----
d-----        9-12-2026      03:00                Archiveer-Projecten-2Jaar_2026-12-09_03-00-04
```

## Veelvoorkomende fouten

- **Geen bestanden verplaatst bij filter op `DaysSinceFileLastAccessed`:** Standaard staat NTFS Last Access Timestamp-update in Windows Server op `System Managed` of `Disabled`, waardoor de laatste toegangsdatum niet betrouwbaar wordt bijgewerkt. Gebruik daarom `DaysSinceFileLastModified`.
- **Archiefmap ligt binnen de bron-namespace:** Plaats `ExpirationFolder` nooit in een submap van `Namespace`; FSRM weigert dit of raakt in een lus. Gebruik bij voorkeur een apart volume (`E:\Archief`).
- **Onvoldoende schrijfrechten voor SYSTEM op de archiefmap:** De FSRM-service draait onder het `SYSTEM`-account. Zorg dat `NT AUTHORITY\SYSTEM` altijd Full Control heeft op zowel de bronmap als de archiefmap.
- **Vergrendelde bestanden worden overgeslagen:** Bestanden die tijdens de run geopend zijn door gebruikers worden niet verplaatst maar gelogd in het FSRM-rapport (`C:\StorageReports\Incident` of `Scheduled`). Plan de taak daarom buiten kantooruren.

## Controle achteraf

Controleer de status van de File Management Task en bekijk de gegenereerde FSRM-rapporten om te zien hoeveel bestanden en megabytes zijn verplaatst.

```powershell safe
Get-FsrmFileManagementJob | Select-Object Name, LastRun, LastError, RunningStatus
Get-ChildItem -Path "C:\StorageReports" -Recurse -Filter "*.html" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 5 FullName, LastWriteTime
```

Controleer in de uitvoer dat `LastError` leeg is, dat `LastRun` recent is bijgewerkt en open het nieuwste HTML-rapport om te verifiëren dat alleen de beoogde verouderde bestanden zijn verplaatst.
---
id: wsrv-nfs-server-windows-linux-clients
title: Server for NFS op Windows Server configureren voor Linux-clients met gebruikersmapping
category: windows-server
subcategory: File Server
description: Richt Server for NFS in op Windows Server en koppel Linux UID/GID-identiteiten aan Active Directory-accounts voor veilige toegang.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, NFS, PowerShell, Active Directory, Linux]
tags: [nfs, server for nfs, linux clients, uid, gid, identity mapping, active directory, nfs share, powershell]
wp: [P2-K1-W1, P2-K1-W2]
related: [fileserver-agdlp-smbshare, wsrv-robocopy-fileserver-migratie-rechten, wsrv-smb-bandwidth-limits-throttling]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In gemengde omgevingen met zowel Windows- als Linux-servers of VMware/container-hosts is SMB niet altijd het meest geschikte opslagprotocol. Met de rolfunctie **Server for NFS** bied je mappen op een Windows File Server aan via NFSv3 en NFSv4.1, zodat Linux-clients deze rechtstreeks kunnen mounten met behoud van POSIX-machtigingen.

Omdat Windows met SID's werkt en Linux met numerieke UID's en GID's, is correcte identiteitsmapping (Identity Mapping) essentieel. In een Active Directory-domein gebruik je bij voorkeur AD Lookup via de standaard UNIX-attributen `uidNumber` en `gidNumber` op AD-gebruikers en -groepen, zodat bestandsrechten eenduidig tussen Windows en Linux worden vertaald.

| Cmdlet | Functie | Opmerking |
| --- | --- | --- |
| `Install-WindowsFeature FS-NFS-Service` | Installeert Server for NFS-rolfunctie | Opent automatisch de benodigde NFS-firewallregels |
| `Set-NfsMappingStore` | Configureert bron voor UID/GID-mapping | Kies `-EnableADLookup $true` in AD-omgevingen |
| `New-NfsShare` | Maakt een nieuwe NFS-share aan | Stelt authenticatie, rechten en root-toegang in |
| `Grant-NfsSharePermission` | Beperkt toegang per client-IP of netwerkgroep | Voorkomt ongewenste anonieme of open toegang |
| `Get-NfsSession` | Toont actieve Linux-clientsessies | Handig voor beheer en troubleshooting |

Gebruik NFSv4.1 waar mogelijk (TCP-poort 2049), omdat dit protocol minder firewallpoorten nodig heeft en betere vergrendeling (locking) biedt dan NFSv3.

## Stappenplan

Installeer eerst de Server for NFS-functie inclusief beheertools en controleer de huidige serverconfiguratie.

```powershell change admin
Install-WindowsFeature -Name FS-NFS-Service -IncludeManagementTools
Get-NfsServerConfiguration | Select-Object EnableNFSV3, EnableNFSV4, State
```

Configureer Active Directory als mapping store en ken op een domeincontroller (of met RSAT) een `uidNumber` en `gidNumber` toe aan de relevante AD-gebruiker en -groep.

```powershell change admin
Set-NfsMappingStore -EnableADLookup $true -ADDomainName "contoso.local"

# Voorbeeld: UNIX-attributen instellen voor een Linux-serviceaccount in AD
Set-ADUser -Identity "svc_linuxapp" -Replace @{ uidNumber = 10050; gidNumber = 10050 }
Set-ADGroup -Identity "GRP-LinuxApp" -Replace @{ gidNumber = 10050 }
```

Maak de doelmap aan, maak de NFS-share aan met `AUTH_SYS` (of `krb5` bij Kerberos) zonder standaard root-squash te omzeilen, en beperk de toegang tot het specifieke Linux-subnet.

```powershell change admin
New-Item -Path "D:\NfsData\AppLogs" -ItemType Directory -Force | Out-Null

New-NfsShare -Name "AppLogs" `
    -Path "D:\NfsData\AppLogs" `
    -Authentication sys `
    -Permission noaccess `
    -AllowRootAccess $false `
    -EnableUnmappedAccess $false

Grant-NfsSharePermission -Name "AppLogs" `
    -ClientName "10.20.30.0/24" `
    -ClientType "network" `
    -Permission readwrite `
    -AllowRootAccess $false
```

Test de koppeling vervolgens vanaf een Linux-client (bijvoorbeeld Ubuntu of RHEL) via NFSv4.1.

```bash safe
sudo mkdir -p /mnt/applogs
sudo mount -t nfs4 -o vers=4.1 srv-fs01.contoso.local:/AppLogs /mnt/applogs
ls -la /mnt/applogs
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01` laat de geconfigureerde NFS-share, de ingestelde clientpermissies en de actieve AD-mapping zien.

```text output
PS C:\> Get-NfsShare -Name "AppLogs" | Select-Object Name, Path, Authentication, AllowRootAccess, EnableUnmappedAccess

Name    Path               Authentication AllowRootAccess EnableUnmappedAccess
----    ----               -------------- --------------- --------------------
AppLogs D:\NfsData\AppLogs {sys}                    False                False

PS C:\> Get-NfsSharePermission -Name "AppLogs"

Name    ClientName    ClientType Permission AllowRootAccess LanguageEncoding
----    ----------    ---------- ---------- --------------- ----------------
AppLogs 10.20.30.0/24 network    READ+WRITE False           ANSI
AppLogs All Machines  builtin    NO ACCESS  False           ANSI
```

## Veelvoorkomende fouten

- **`mount.nfs4: access denied by server while mounting`:** De Linux-client valt buiten het toegestane IP-subnet in `Grant-NfsSharePermission` of gebruikt een niet-ingeschakelde NFS-versie. Controleer `Get-NfsSharePermission` en `Get-NfsServerConfiguration`.
- **Bestanden worden aangemaakt met foutieve eigenaar of `Permission denied` bij schrijven:** Het `uidNumber` of `gidNumber` van de Linux-gebruiker komt niet overeen met de AD-attributen, of het gekoppelde AD-account heeft geen NTFS-schrijfrechten op `D:\NfsData\AppLogs`.
- **Root-gebruiker op Linux kan niet schrijven op de share:** Met `-AllowRootAccess $false` (root squash) wordt Linux `root` (UID 0) geblokkeerd of gemapt naar anoniem. Schrijf bij voorkeur onder een reguliere applicatie-UID in plaats van root-toegang open te zetten.
- **Geblokkeerde firewallpoorten voor NFSv3:** NFSv4.1 gebruikt uitsluitend TCP 2049, maar NFSv3 vereist ook portmapper (TCP/UDP 111) en mountd. Controleer de regels met `Get-NetFirewallRule -DisplayGroup "Server for NFS"`.

## Controle achteraf

Controleer op de Windows Server de mapping-instellingen, open sessies en de actieve firewallregels voor NFS.

```powershell safe
Get-NfsMappingStore
Get-NfsSession
Get-NetFirewallRule -DisplayGroup "Server for NFS" | Where-Object Enabled -eq "True" | Select-Object DisplayName, Profile, Action
```

Controleer dat `ADLookupEnabled` op `True` staat, dat de Linux-client zichtbaar is in `Get-NfsSession` na het mounten en dat een testbestand vanaf Linux met de juiste AD-eigenaar op het NTFS-volume verschijnt.
---
id: wsrv-dfsr-database-rebuild-dirty-shutdown
title: DFS Replication herstellen na een Dirty Shutdown (Event ID 2213) of corrupte DFSR-database
category: windows-server
subcategory: DFS Replication
description: Hervat DFS Replication veilig na een onverwachte herstart (Event ID 2213) of herbouw een beschadigde ESE-database op het volume.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, DFSR, PowerShell, CIM, Event Viewer]
tags: [dfsr, event id 2213, dirty shutdown, dfs replication, database rebuild, resumereplication, troubleshooting, ese database]
wp: [B1-K2-W2, P2-K2-W2]
related: [windows-server-dfsr-backlog-onderzoek, windows-server-dfs-replication-staging-conflicten, windows-server-chkdsk-repair-volume]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows Server met DFS Replication (DFSR) onverwacht uitvalt door een stroomstoring of BSOD, kan de onderliggende ESE-database (`dfsr.db`) niet netjes worden afgesloten. Windows Server stopt de replicatie op dat volume dan preventief met **Event ID 2213** om te voorkomen dat conflicterende of verouderde bestanden zich onbedoeld over andere servers verspreiden.

In de meeste gevallen kun je de replicatie na een controle van de eventlogs veilig hervatten via de WMI/CIM-methode `ResumeReplication`. Pas wanneer de DFSR-database daadwerkelijk corrupt is (bijvoorbeeld Event ID 2104 met Jet-databasefouten) en hervatting mislukt, verwijder je de verborgen DFSR-databasemap zodat de service een schone herbouw uitvoert.

| Event ID | Betekenis | Aanbevolen actie |
| --- | --- | --- |
| `2213` | DFSR heeft replicatie op volume gepauzeerd na dirty shutdown | Hervat replicatie met `ResumeReplication` via CIM |
| `2214` | DFSR heeft herstel na dirty shutdown succesvol voltooid | Geen actie nodig; replicatie loopt weer |
| `2104` / `2106` | Onherstelbare fout in DFSR ESE-database (`dfsr.db`) | Stop DFSR, verwijder DFSR-databasemap en laat herbouwen |
| `4104` | Initiële synchronisatie van gerepliceerde map voltooid | Bevestiging dat herbouw en sync zijn afgerond |

Gebruik nooit direct het verwijderen van de DFSR-database als eerste stap bij Event ID 2213; een volledige rebuild veroorzaakt een zware initiële synchronisatie over alle gerepliceerde mappen op dat volume.

## Stappenplan

Controleer eerst het `DFS Replication`-logboek op Event ID 2213 of databasefouten en vraag de `VolumeGuid` op van het getroffen volume.

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='DFS Replication'; Id=2213,2214,2104,2106,4104} -MaxEvents 15 |
    Format-Table TimeCreated, Id, LevelDisplayName, Message -Wrap

Get-CimInstance -Namespace "root\MicrosoftDFS" -ClassName DfsrVolumeConfig |
    Select-Object VolumePath, VolumeGuid, State
```

Voer bij Event ID 2213 de methode `ResumeReplication` uit op het gepauzeerde volume (vervang de `VolumeGuid` door de waarde uit de vorige stap of de melding in Event ID 2213).

```powershell change admin
$vol = Get-CimInstance -Namespace "root\MicrosoftDFS" -ClassName DfsrVolumeConfig |
    Where-Object { $_.VolumePath -eq "\\.\D:" }

Invoke-CimMethod -InputObject $vol -MethodName ResumeReplication
```

Alleen wanneer de database onherstelbaar corrupt blijft (Event ID 2104/2106), stop je de DFSR-service, neem je eigenaarschap over de verborgen map `D:\System Volume Information\DFSR` en verwijder je deze zodat DFSR bij het herstarten een nieuwe database aanmaakt.

```cmd danger admin
REM Alleen uitvoeren bij aantoonbaar corrupte DFSR-database op volume D:
net stop dfsr
takeown /F "D:\System Volume Information\DFSR" /A /R /D Y
icacls "D:\System Volume Information\DFSR" /grant Administrators:F /T
rmdir /S /Q "D:\System Volume Information\DFSR"
net start dfsr
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS02` toont het opvragen van het gepauzeerde DFSR-volume en het succesvol aanroepen van `ResumeReplication` (`ReturnValue = 0`).

```text output
PS C:\> $vol = Get-CimInstance -Namespace "root\MicrosoftDFS" -ClassName DfsrVolumeConfig | Where-Object { $_.VolumePath -eq "\\.\D:" }
PS C:\> $vol | Select-Object VolumePath, VolumeGuid, State

VolumePath VolumeGuid                           State
---------- ----------                           -----
\\.\D:     8B2C4E10-91A4-4F12-B310-77AA12BC9011     5

PS C:\> Invoke-CimMethod -InputObject $vol -MethodName ResumeReplication

ReturnValue PSComputerName
----------- --------------
          0
```

## Veelvoorkomende fouten

- **`wmic` gebruiken op Windows Server 2025:** In het bericht van Event ID 2213 wordt soms nog het verouderde `wmic`-commando genoemd, terwijl `wmic` in nieuwere Windows-versies is verwijderd of optioneel is. Gebruik daarom altijd `Get-CimInstance` en `Invoke-CimMethod` in PowerShell.
- **Database herbouwen terwijl het volume zelf NTFS-fouten heeft:** Als de dirty shutdown is ontstaan door schijfproblemen, draai dan eerst een schijfcontrole (`Repair-Volume -DriveLetter D -Scan`) voordat je DFSR opnieuw start.
- **Onvoldoende vrije ruimte voor de staging-map tijdens rebuild:** Na een database-rebuild herberekent DFSR hashes voor alle bestanden en vult de staging-map. Zorg voor voldoende vrije schijfruimte op het volume om vastlopers te voorkomen.
- **Vergeten dat SYSVOL ook via DFSR repliceert:** Op domeincontrollers raakt een dirty shutdown op `C:` ook `SYSVOL`. Gebruik bij SYSVOL-corruptie de specifieke non-authoritative of authoritative SYSVOL-herstelprocedure in plaats van zomaar de map te wissen.

## Controle achteraf

Controleer in het gebeurtenislogboek of Event ID 2214 (herstel voltooid) verschijnt en verifieer dat de replicatie-achterstand (backlog) netjes afloopt.

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='DFS Replication'; Id=2214,2004,4104} -MaxEvents 10 |
    Select-Object TimeCreated, Id, Message
Get-DfsrState | Select-Object FileName, UpdateState, Inbound -First 10
Get-Service -Name DFSR
```

Controleer dat de DFSR-service op `Running` staat, dat Event ID 2214 is gelogd voor het herstelde volume en dat de backlog richting de replicatiepartners geleidelijk terugloopt naar `0`.
---
id: wsrv-smb-bandwidth-limits-throttling
title: SMB Bandwidth Limits instellen om replicatie- en back-upverkeer te begrenzen
category: windows-server
subcategory: SMB en Opslag
description: Begrens uitgaand SMB-netwerkverkeer per verkeerscategorie met FS-SMBBW zodat back-ups en migraties de productie niet overbelasten.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, SMB, PowerShell, Netwerkbeheer]
tags: [smb, bandwidth limit, throttling, fs-smbbw, live migration, powershell, back-upverkeer, qos, netwerk]
wp: [P2-K1-W1, P2-K1-W2]
related: [wsrv-robocopy-fileserver-migratie-rechten, wsrv-storage-qos-hyperv-sofs, fileserver-agdlp-smbshare]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Grote bestandsmigraties met Robocopy, Hyper-V Live Migrations over SMB of netwerkback-ups kunnen een 1 Gbps- of 10 Gbps-netwerkverbinding binnen enkele seconden volledig verzadigen. Daardoor merken gebruikers direct vertraging bij het openen van bestanden of raken andere kritieke diensten op dezelfde netwerkinterface verstoord.

Met de Windows Server-functie **SMB Bandwidth Limits** (`FS-SMBBW`) begrens je het SMB-verkeer direct op de server per verkeerscategorie, zonder complexe switch-QoS of externe firewalls te hoeven aanpassen. Je kunt afzonderlijke limieten instellen voor regulier SMB-verkeer (`Default`), virtuele machines (`VirtualMachine`) en `LiveMigration`.

| Categorie | Welk verkeer valt hieronder | Typische limiet (voorbeeld 10 GbE) |
| --- | --- | --- |
| `Default` | Bestandsshares, Robocopy, netwerkback-ups | `200MB` (ca. 1,6 Gbps) |
| `VirtualMachine` | Hyper-V VHDX-opslag via SOFS/SMB | `500MB` (ca. 4 Gbps) |
| `LiveMigration` | Hyper-V Live Migration over SMB | `300MB` (ca. 2,4 Gbps) |

Let goed op de eenheid: de parameter `-BytesPerSecond` verwacht **bytes** per seconde (niet bits). Een waarde van `50MB` komt dus overeen met circa 400 Mbps aan netwerkbandbreedte. De minimaal toegestane waarde is `1MB` (1.048.576 bytes/sec).

## Stappenplan

Installeer eerst de functie `FS-SMBBW` op de Windows Server waar het SMB-verkeer vandaan komt of wordt beperkt. Een herstart is hiervoor niet nodig.

```powershell change admin
Install-WindowsFeature -Name FS-SMBBW
Get-SmbBandwidthLimit
```

Stel daarna de gewenste bandbreedtelimieten in per categorie. In dit voorbeeld begrenzen we regulier SMB-verkeer (`Default`, zoals Robocopy en back-ups) tot 50 MB/s en Hyper-V Live Migration tot 250 MB/s.

```powershell change admin
Set-SmbBandwidthLimit -Category Default -BytesPerSecond 50MB
Set-SmbBandwidthLimit -Category LiveMigration -BytesPerSecond 250MB
```

Wil je de beperking na een onderhoudsvenster of migratie weer volledig opheffen, verwijder dan de limiet voor die categorie met `Remove-SmbBandwidthLimit`.

```powershell change admin
Remove-SmbBandwidthLimit -Category Default
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01` toont het instellen en uitlezen van de actieve SMB-bandbreedtelimieten in bytes per seconde.

```text output
PS C:\> Set-SmbBandwidthLimit -Category Default -BytesPerSecond 50MB
PS C:\> Set-SmbBandwidthLimit -Category LiveMigration -BytesPerSecond 250MB
PS C:\> Get-SmbBandwidthLimit | Select-Object Category,
>>     BytesPerSecond,
>>     @{Name='MBps';Expression={[math]::Round($_.BytesPerSecond / 1MB, 1)}},
>>     @{Name='MbpsApprox';Expression={[math]::Round(($_.BytesPerSecond * 8) / 1000000, 0)}}

Category      BytesPerSecond MBps MbpsApprox
--------      -------------- ---- ----------
Default             52428800 50.0        419
LiveMigration      262144000 250.0       2097
```

## Veelvoorkomende fouten

- **Bits en bytes door elkaar halen:** Wie voor een 1 Gbps-lijn `100MB` instelt, staat circa 800 Mbps toe in plaats van 100 Mbps. Reken gewenste Mbps altijd om door te delen door 8 (100 Mbps ≈ `12.5MB`, dus `13107200` bytes).
- **Functie `FS-SMBBW` niet geïnstalleerd:** Zonder deze feature geeft `Set-SmbBandwidthLimit` een foutmelding (`Not supported` of `The requested operation is not supported`). Installeer altijd eerst `FS-SMBBW`.
- **Vergeten de `Default`-limiet na migratie te verwijderen:** Een blijvende limiet van 25 MB/s op `Default` remt overdag ook alle reguliere gebruikers op de fileserver af. Verwijder tijdelijke migratielimieten of automatiseer ze via een geplande taak (bijv. lager overdag, hoger 's nachts).
- **Limiet lager dan 1 MB/s instellen:** Windows accepteert geen waarden onder 1.048.576 bytes per seconde (`1MB`) en weigert het commando met een parameterfout.

## Controle achteraf

Controleer de ingestelde limieten en meet tijdens een testkopie het daadwerkelijke SMB-verkeer via de Windows-prestatietellers.

```powershell safe
Get-SmbBandwidthLimit
Get-Counter -Counter "\SMB Client Shares(_Total)\Data Bytes/sec", "\SMB Server Shares(_Total)\Data Bytes/sec" -SampleInterval 2 -MaxSamples 5
```

Controleer in de uitvoer dat de gemeten `Data Bytes/sec` netjes onder of rond de ingestelde `BytesPerSecond`-grens blijft en dat overige netwerkdiensten responsief blijven.
---
id: wsrv-storage-qos-hyperv-sofs
title: Storage QoS (IOPS-limieten en -reserveringen) configureren voor Hyper-V op SOFS of CSV
category: windows-server
subcategory: Opslag en Bestandsbeheer
description: Bescherm bedrijfskritische VM's tegen noisy neighbors door Storage QoS-beleid met min- en max-IOPS toe te passen op Hyper-V-clusters.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Storage QoS, Hyper-V, Failover Clustering, PowerShell]
tags: [storage qos, iops, hyper-v, sofs, csv, noisy neighbor, failover cluster, powershell, vhdx]
wp: [P2-K1-W1, P2-K1-W2]
related: [wsrv-smb-bandwidth-limits-throttling, wsrv-storage-bus-cache-stand-alone, windows-server-disk-initialiseren-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer meerdere Hyper-V virtuele machines dezelfde gedeelde opslag gebruiken — zoals een Cluster Shared Volume (CSV) of een Scale-Out File Server (SOFS) — kan één zwaar belaste VM (een zogeheten *noisy neighbor*) alle beschikbare IOPS opslokken. Gevolg is dat andere kritieke VM's op hetzelfde opslagvolume onacceptabele schijflatentie oplopen.

Met **Storage Quality of Service (Storage QoS)** in Windows Server Failover Clustering definieer je centraal op het cluster beleid met een maximale IOPS-limiet, maximale bandbreedte en een gegarandeerde minimale IOPS-reservering. Dit beleid koppel je vervolgens direct aan specifieke VHDX-bestanden van je VM's.

| PolicyType | Gedrag van het beleid | Praktijkvoorbeeld |
| --- | --- | --- |
| `Dedicated` | Elke gekoppelde virtuele schijf krijgt eigen min/max IOPS | SQL-dataschijven die elk minimaal 500 en max 2000 IOPS mogen |
| `Aggregated` | Alle gekoppelde schijven delen samen één IOPS-budget | Een test- of klantengroep die samen max 1500 IOPS mag gebruiken |

Let op: centraal Storage QoS-beleid (`New-StorageQosPolicy`) werkt op een Windows Server Failover Cluster met CSV (hyperconverged) of op een SOFS-cluster. Voor een losse standalone Hyper-V-host zonder cluster kun je wel per VHDX basislimieten zetten met `Set-VMHardDiskDrive -MinimumIops -MaximumIops`.

## Stappenplan

Controleer eerst op een clusternode of de Storage QoS-service actief is en welke beleidsregels en volumes al bekend zijn.

```powershell safe
Get-StorageQosPolicy
Get-StorageQosVolume | Select-Object VolumeId, MountPoint, Status, Limit, Reservation
```

Maak twee centrale beleidsregels aan op het cluster: een `Dedicated`-beleid voor bedrijfskritische database-VM's en een `Aggregated`-beleid om een groep test-VM's samen te begrenzen.

```powershell change admin
# Dedicated beleid: elke gekoppelde VHDX krijgt eigen min 500 / max 2500 IOPS en max 150 MB/s
$goldPolicy = New-StorageQosPolicy -Name "Gold-Database" `
    -PolicyType Dedicated `
    -MinimumIops 500 `
    -MaximumIops 2500 `
    -MaximumIOBandwidth 150MB

# Aggregated beleid: alle gekoppelde VHDX'en delen samen max 1000 IOPS
$bronzePolicy = New-StorageQosPolicy -Name "Bronze-Testgroep" `
    -PolicyType Aggregated `
    -MinimumIops 100 `
    -MaximumIops 1000
```

Koppel het `Gold-Database`-beleid aan de tweede SCSI-schijf van virtuele machine `VM-SQL01` via het unieke `PolicyId`.

```powershell change admin
$beleid = Get-StorageQosPolicy -Name "Gold-Database"

Get-VMHardDiskDrive -VMName "VM-SQL01" -ControllerType SCSI -ControllerNumber 0 -ControllerLocation 1 |
    Set-VMHardDiskDrive -QoSPolicyID $beleid.PolicyId
```

## Voorbeeld

Onderstaande uitvoer op clusternode `SRV-HV01` toont het aangemaakte Storage QoS-beleid en de actuele doorvoer van de gekoppelde virtuele schijf via `Get-StorageQosFlow`.

```text output
PS C:\> Get-StorageQosPolicy | Format-Table Name, PolicyType, MinimumIops, MaximumIops, MaximumIOBandwidth, Status -AutoSize

Name             PolicyType MinimumIops MaximumIops MaximumIOBandwidth Status
----             ---------- ----------- ----------- ------------------ ------
Gold-Database    Dedicated          500        2500          157286400 Ok
Bronze-Testgroep Aggregated         100        1000                  0 Ok

PS C:\> Get-StorageQosFlow | Select-Object InitiatorName, FilePath, StorageNodeIOPS, StorageNodeLatency, Status | Format-Table -AutoSize

InitiatorName FilePath                                   StorageNodeIOPS StorageNodeLatency Status
------------- --------                                   --------------- ------------------ ------
VM-SQL01      C:\ClusterStorage\Volume1\VM-SQL01\Data.vhdx            1420                1.8 Ok
```

## Veelvoorkomende fouten

- **Status `InsufficientThroughput` bij te hoge `MinimumIops`:** Als het totaal aan gereserveerde `MinimumIops` hoger is dan wat het onderliggende opslagvolume fysiek aankan, markeert Storage QoS het beleid als `InsufficientThroughput`. Reserveer nooit meer dan ca. 70-80% van de gemeten schijfcapaciteit.
- **Vergeten dat IOPS op basis van 8 KB-blokken wordt genormaliseerd:** Storage QoS normaliseert grote I/O-blokken (bijvoorbeeld 64 KB) naar 8 KB-eenheden. Eén fysieke 64 KB-schrijfactie telt daardoor als 8 genormaliseerde IOPS; houd hier rekening mee bij het bepalen van `MaximumIops`.
- **Beleid koppelen aan een VM op lokale schijf in plaats van CSV/SOFS:** Storage QoS-beleid via `PolicyId` werkt alleen voor VHDX-bestanden op CSV of een Scale-Out File Server. Op lokale schijven blijft de status op `Unknown` of mislukt de toepassing.
- **`MaximumIOBandwidth` te krap instellen voor back-up- of SQL-scans:** Sequentiële leestaken verbruiken weinig IOPS maar veel MB/s. Laat `MaximumIOBandwidth` op `0` (onbeperkt) als je alleen op IOPS wilt sturen.

## Controle achteraf

Controleer de status van alle beleidsregels, de gekoppelde VM-schijven en de realtime IOPS en latentie per flow.

```powershell safe
Get-StorageQosPolicy | Select-Object Name, PolicyType, MinimumIops, MaximumIops, Status
Get-VMHardDiskDrive -VMName "VM-SQL01" | Select-Object VMName, Path, QoSPolicyID
Get-StorageQosFlow | Sort-Object StorageNodeIOPS -Descending | Select-Object -First 10 InitiatorName, StorageNodeIOPS, StorageNodeLatency, Status
```

Controleer in de uitvoer dat `Status` zowel bij het beleid als bij de actieve flows op `Ok` staat en dat `StorageNodeIOPS` netjes binnen de ingestelde grenzen blijft.
