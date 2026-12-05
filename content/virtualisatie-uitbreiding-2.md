---
id: hyperv-replica-live-migration-cluster
title: Hyper-V Replica, Live Migration en Failover Clustering
category: virtualisatie
subcategory: Hyper-V
description: Verschil tussen Hyper-V Replica, Live Migration en Failover Clustering, inclusief PowerShell-commando's voor replicatie, live migratie, quorum en Cluster Shared Volumes (CSV).
kind: procedure
platform: Windows Server 2019/2022/2025 (Hyper-V-rol)
version: Windows Server 2019, 2022 en 2025 (Hyper-V en Failover Clustering PowerShell-modules)
difficulty: gevorderd
tech: [Hyper-V, Failover Clustering, PowerShell, Windows Server, CSV]
tags: [hyper-v, replica, hyper-v replica, live migration, failover cluster, cluster, csv, cluster shared volume, shared-nothing, ha, high availability, dr, disaster recovery, failover, test failover, planned failover, enable-vmreplication, move-vm, new-cluster, kerberos, credssp, quorum, witness, vm migreren]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [hyperv-vm-aanmaken-powershell, hyperv-vhdx-beheer-powershell, ha-dr-p2v-v2v-concept, iscsi-nas-san-concepten, high-availability-beschikbaarheid-sla-rekenen, disaster-recovery-plan-bcp-sjabloon]
rights: Domein- of lokale Administrator op alle betrokken Hyper-V-hosts
status: official
errorcodes: [0x80070005, 0x8009030E, Event ID 32022, Event ID 21502]
source: Microsoft Learn - Set up Hyper-V Replica | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/manage/set-up-hyper-v-replica | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Live Migration Overview | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/manage/live-migration-overview | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Failover Clustering Overview | https://learn.microsoft.com/en-us/windows-server/failover-clustering/failover-clustering-overview | official | niet live gecontroleerd (2026-12)
---
## Doel

In een productieomgeving wil je onderhoud uitvoeren zonder dat gebruikers uitval merken, en voorkomen dat een defecte server of brand alle virtuele machines stillegt. Hyper-V biedt hiervoor drie verschillende technieken: **Hyper-V Replica**, **Live Migration** en **Failover Clustering**. Dit artikel legt uit wanneer je welke techniek inzet en hoe je ze met PowerShell inricht en controleert.

## Wanneer gebruik je dit?

- Je wilt een VM zonder downtime verplaatsen naar een andere host voor Windows-updates of hardwareonderhoud (**Live Migration**).
- Je wilt dat VM's automatisch herstarten op een andere host als een fysieke Hyper-V-server uitvalt (**Failover Cluster / HA**).
- Je wilt een kopie van belangrijke VM's op een tweede locatie (uitwijk/DR) bijhouden zonder dure gedeelde opslag (**Hyper-V Replica**).

## Vergelijking: Replica, Live Migration en Failover Cluster

| Kenmerk | Hyper-V Replica | Live Migration | Failover Cluster (HA) |
|---|---|---|---|
| Doel | Disaster Recovery (DR / uitwijk) | Gepland onderhoud zonder downtime | High Availability (HA) bij hostuitval |
| Gedeelde opslag vereist? | Nee (lokale opslag per host) | Nee bij Shared-Nothing; sneller met gedeelde opslag | Ja (SAN/iSCSI, SMB 3.0 of Storage Spaces Direct + CSV) |
| Downtime | Korte tot langere onderbreking (handmatige omschakeling) | Geen merkbaar verlies (enkele milliseconden bij cutover) | Korte onderbreking (VM herstart op overgebleven node) |
| RPO (dataverlies) | 30 seconden, 5 minuten of 15 minuten (asynchroon) | Nul (geheugen en schijf blijven synchroon) | Nul tot enkele seconden (crash-consistent bij plotse uitval) |
| Active Directory vereist? | Aanbevolen (Kerberos), of certificaten zonder domein | Domein nodig voor Kerberos; anders CredSSP | Ja (of Workgroup/Multi-domain cluster met certificaten) |

> [!LET OP] Hyper-V Replica en Failover Clustering vervangen geen back-up. Verwijderde bestanden of ransomware worden door replicatie en op gedeelde opslag direct meegenomen.

## Deel 1: Hyper-V Replica instellen

Hyper-V Replica kopieert asynchroon de schijfwijzigingen (`.hrl`-logbestanden) van een primaire host (`SRV-HV01`) naar een secundaire replica-host (`SRV-HV02`).

### 1. Ontvangende replica-host configureren

Voer onderstaande stappen uit op de **secundaire host** (`SRV-HV02`). Kerberos gebruikt standaard TCP-poort `80`; certificaatverificatie (HTTPS) gebruikt TCP-poort `443` en is verplicht wanneer verkeer over een niet-vertrouwd netwerk gaat.

```powershell change admin
Set-VMReplicationServer -ReplicationEnabled $true -AllowedAuthenticationType Kerberos -ReplicationAllowedFromAnyServer $false
New-VMReplicationAuthorizationEntry -AllowedPrimaryServer "SRV-HV01.contoso.local" -ReplicaStorageLocation "D:\Hyper-V\Replica" -TrustGroup "Productie"
Get-NetFirewallRule -DisplayName "*Replica*" | Enable-NetFirewallRule
```

> [!VERIFIEER] De weergavenaam (`-DisplayName`) van de firewallregel voor Hyper-V Replica kan verschillen op een Nederlandstalige Windows Server-installatie. Controleer de exacte regelnaam vooraf met `Get-NetFirewallRule -Name "*VIRT-HVR*"` of `Get-NetFirewallRule | Where-Object Name -like "*Replica*"`.

### 2. Replicatie inschakelen voor een VM

Voer dit uit op de **primaire host** (`SRV-HV01`) om `SRV-APP01` elke 5 minuten (300 seconden) te repliceren, inclusief extra herstelpunten (recovery points):

```powershell change admin
Enable-VMReplication -VMName "SRV-APP01" -ReplicaServerName "SRV-HV02.contoso.local" -ReplicaServerPort 80 -AuthenticationType Kerberos -ReplicationFrequencySec 300 -RecoveryHistory 4 -CompressionEnabled $true
Start-VMInitialReplication -VMName "SRV-APP01"
```

### 3. Failover-typen bij Hyper-V Replica

| Type failover | Wanneer gebruiken | Gedrag |
|---|---|---|
| **Test Failover** | Periodieke uitwijktest | Start een tijdelijke kopie van de replica-VM (bij voorkeur op een los test-VLAN); productie op `SRV-HV01` blijft ongestoord draaien |
| **Planned Failover** | Geplande omschakeling (bijv. onderhoud datacenter) | Primaire VM eerst uitzetten, laatste wijzigingen synchroniseren, daarna replica starten zonder dataverlies |
| **Unplanned Failover** | Noodgeval (primaire locatie uitgevallen) | Start de replica-VM vanaf het laatst ontvangen herstelpunt op `SRV-HV02` |

Test failover starten en daarna weer opruimen op `SRV-HV02`:

```powershell change admin
Start-VMFailover -VMName "SRV-APP01" -AsTest -Confirm:$false
Stop-VMFailover -VMName "SRV-APP01"
```

Na een geslaagde geplande of ongeplande failover kun je replicatie terug naar de oorspronkelijke host omdraaien met `Set-VMReplication -VMName "SRV-APP01" -Reverse`.

## Deel 2: Live Migration (zonder downtime)

Met **Live Migration** verplaats je een draaiende VM van `SRV-HV01` naar `SRV-HV02`. Bij **Shared-Nothing Live Migration** worden zowel het geheugen als de VHDX-bestanden via het netwerk gekopieerd.

### Vereisten en inschakelen

1. Beide hosts gebruiken dezelfde CPU-familie (Intel of AMD). Verschilt de generatie binnen dezelfde fabrikant, schakel dan **Processor Compatibility** in op de VM (VM moet hiervoor kort uit): `Set-VMProcessor -VMName "SRV-APP01" -CompatibilityForMigrationEnabled $true`.
2. De naam van de gebruikte Virtual Switch komt op bron- en doelhost overeen.
3. Voor Live Migration vanaf een beheerwerkstation met Kerberos is **Constrained Delegation** in Active Directory nodig voor de services `cifs` en `Microsoft Virtual System Migration Service`.

Live Migration inschakelen en een apart migratienetwerk (`10.10.30.0/24`) toewijzen op beide hosts:

```powershell change admin
Enable-VMMigration
Set-VMHost -VirtualMachineMigrationAuthenticationType Kerberos -VirtualMachineMigrationPerformanceOption Compression -MaximumVirtualMachineMigrations 2 -UseAnyNetworkForMigration $false
Add-VMMigrationNetwork -Subnet "10.10.30.0/24" -Priority 1
```

Een draaiende VM verplaatsen (Shared-Nothing inclusief opslag):

```powershell change admin
Move-VM -Name "SRV-APP01" -DestinationHost "SRV-HV02.contoso.local" -IncludeStorage -DestinationStoragePath "D:\Hyper-V\VMs\SRV-APP01"
```

## Deel 3: Failover Cluster en Cluster Shared Volumes (CSV)

Een **Windows Server Failover Cluster** groepeert meerdere Hyper-V-hosts (nodes) met gedeelde opslag (zoals iSCSI-LUN's of SMB 3.0). Valt een node uit, dan start het cluster de VM's automatisch op een andere node.

### Stappen om een cluster op te bouwen

1. **Feature installeren** op alle cluster-nodes (`SRV-HV01` en `SRV-HV02`):

```powershell change admin
Install-WindowsFeature -Name Failover-Clustering -IncludeManagementTools
```

2. **Cluster valideren** (verplicht voor ondersteuning door Microsoft; controleert netwerk, opslag en OS-versie):

```powershell safe admin
Test-Cluster -Node "SRV-HV01", "SRV-HV02"
```

3. **Cluster aanmaken** en een **Quorum Witness** instellen (bij een even aantal nodes is een File Share Witness, Disk Witness of Cloud Witness essentieel om **split-brain** te voorkomen):

```powershell change admin
New-Cluster -Name "CLU-HV01" -Node "SRV-HV01", "SRV-HV02" -StaticAddress "10.10.20.50"
Set-ClusterQuorum -FileShareWitness "\\SRV-FS01.contoso.local\ClusterWitness$"
```

4. **Cluster Shared Volume (CSV)** toevoegen, zodat alle nodes tegelijkertijd veilig VM's op dezelfde LUN kunnen draaien (beschikbaar onder `C:\ClusterStorage\Volume1`):

```powershell change admin
Get-ClusterAvailableDisk | Add-ClusterDisk
Add-ClusterSharedVolume -Name "Cluster Disk 1"
```

5. **VM hoog-beschikbaar maken** en een host veilig legen voor onderhoud (**Drain**):

```powershell change admin
Add-ClusterVirtualMachineRole -VMName "SRV-APP01"
Move-ClusterVirtualMachineRole -Name "SRV-APP01" -Node "SRV-HV02" -MigrationType Live
Suspend-ClusterNode -Name "SRV-HV01" -Drain
```

Na onderhoud en herstart neem je de node weer in productie met `Resume-ClusterNode -Name "SRV-HV01" -Failback Immediate`.

> [!VERIFIEER] Op een Hyper-V-cluster moet het beheeraccount schrijfrechten hebben op de OU in Active Directory om het Cluster Name Object (CNO) aan te maken. Controleer bij een Cloud Witness de benodigde Azure Storage-toegang en firewallregels op TCP-poort 443.

## Voorbeelduitvoer

Status van Hyper-V Replica op `SRV-HV01` (`Measure-VMReplication`):

```text output
Name      State       Health LastReplicationTime  AvgLatency AvgSize(M)
----      -----       ------ -------------------  ---------- ----------
SRV-APP01 Replicating Normal 01-12-2026 10:15:04  00:00:03   18,40
```

Status van het cluster en geclusterde VM's (`Get-ClusterNode` en `Get-ClusterGroup`):

```text output
Name     ID State
----     -- -----
SRV-HV01  1 Up
SRV-HV02  2 Up

Name                OwnerNode State
----                --------- -----
Cluster Group       SRV-HV01  Online
Available Storage   SRV-HV01  Online
SRV-APP01           SRV-HV02  Online
```

## Veelvoorkomende fouten

- **Live Migration mislukt met fout `0x8009030E` (No credentials available) of Event ID 21502:** Kerberos Constrained Delegation is niet geconfigureerd in Active Directory wanneer je de migratie vanaf een externe beheer-pc start. Start de migratie vanaf de bronhost zelf of richt Constrained Delegation in voor `cifs` en `Microsoft Virtual System Migration Service`.
- **Migratie geblokkeerd door gekoppelde ISO:** Een VM met een lokaal gekoppelde ISO op de host kan niet live gemigreerd worden. Koppel eerst de ISO los met `Set-VMDvdDrive -VMName "SRV-APP01" -Path $null`.
- **2-node cluster gaat volledig offline bij uitval van 1 node:** Er is geen Quorum Witness ingesteld, waardoor de overgebleven node geen meerderheid (>50%) haalt. Voeg altijd een File Share Witness of Cloud Witness toe.
- **Lokaal `Move-VM` gebruiken op een geclusterde VM:** Gebruik voor geclusterde VM's `Move-ClusterVirtualMachineRole`, niet `Move-VM`.
- **Replicatiestatus `Warning` of `Critical`:** Vaak veroorzaakt door te krappe schijfruimte op de replica-host, geblokkeerde firewallpoort (`80`/`443`) of een afgebroken netwerkverbinding. Controleer het logboek `Microsoft-Windows-Hyper-V-VMMS-Admin`.

## Controle achteraf

Voer onderstaande alleen-lezen controles uit na inrichting of onderhoud:

```powershell safe admin
Get-VMReplication
Measure-VMReplication
Get-ClusterNode
Get-ClusterSharedVolume
Get-ClusterQuorum
Get-ClusterGroup
```

1. Bevestig dat `Health` bij `Measure-VMReplication` op `Normal` staat en voer periodiek een **Test Failover** uit.
2. Controleer dat alle clusternodes op `Up` staan, de CSV `Online` is en dat een gecontroleerde `Suspend-ClusterNode -Drain` alle VM's zonder fouten verplaatst.

---
id: hyperv-vhdx-beheer-powershell
title: Hyper-V virtuele schijven (VHDX) beheren met PowerShell
category: virtualisatie
subcategory: Hyper-V
description: Virtuele harde schijven (.vhdx) aanmaken, vergroten, compacteren, converteren, samenvoegen en offline mounten met de Hyper-V PowerShell-cmdlets.
kind: procedure
platform: Windows 10/11 Pro/Enterprise; Windows Server 2019/2022/2025 (Hyper-V)
version: Windows 10/11 en Windows Server 2019 en nieuwer (Hyper-V-module)
difficulty: gemiddeld
tech: [Hyper-V, VHDX, PowerShell, Storage]
tags: [hyper-v, vhdx, vhd, avhdx, new-vhd, resize-vhd, convert-vhd, optimize-vhd, merge-vhd, mount-vhd, dismount-vhd, get-vhd, test-vhd, add-vmharddiskdrive, dynamisch, fixed, differencing, virtuele schijf, virtual disk, compact, krimpen, vergroten, schijfbeheer]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [hyperv-vm-aanmaken-powershell, hyperv-checkpoints, hyperv-replica-live-migration-cluster, windows-diskpart-schijfbeheer, vm-troubleshooting]
rights: Administrator of lid van de groep Hyper-V Administrators
status: official
errorcodes: [0x80070020, 0xC03A001A, 0x80070005]
source: Microsoft Learn - Hyper-V PowerShell Module (VHD cmdlets) | https://learn.microsoft.com/en-us/powershell/module/hyper-v/ | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Resize-VHD | https://learn.microsoft.com/en-us/powershell/module/hyper-v/resize-vhd | official | niet live gecontroleerd (2026-12)
---
## Doel

Virtuele machines in Hyper-V slaan hun besturingssysteem en data op in virtuele harde schijven, meestal in het formaat **`.vhdx`**. In het dagelijks beheer moet je schijven vaak inspecteren, vergroten wanneer een server vol raakt, ongebruikte ruimte terugwinnen, oude `.vhd`-bestanden converteren of een schijf offline koppelen voor noodherstel. Met de VHD-cmdlets in PowerShell voer je dit sneller en nauwkeuriger uit dan via de grafische wizard.

## Wanneer gebruik je dit?

- Een virtuele server raakt vol op de `C:`- of `D:`-schijf en je wilt de VHDX uitbreiden.
- Een dynamische VHDX blijft groot op de host terwijl je veel bestanden in de VM hebt verwijderd.
- Je wilt een oude `.vhd`-schijf omzetten naar het modernere `.vhdx`-formaat of van Dynamic naar Fixed.
- Een VM start niet meer op en je wilt bestanden of logboeken uit de VHDX ophalen vanaf de Hyper-V-host.

## VHD versus VHDX en de drie schijftypen

| Formaat | Maximale grootte | Bescherming bij stroomuitval | Aanbevolen gebruik |
|---|---|---|---|
| **VHD** | 2040 GB (2 TB) | Beperkt (gevoeliger voor corruptie) | Alleen legacy-systemen of verplichte Azure-upload (Generation 1) |
| **VHDX** | 64 TB | Ja (ingebouwde metadata-logging) | Standaardkeuze voor alle moderne Hyper-V VM's (Gen 1 en Gen 2) |

| Schijftype | Ruimtegebruik op host | Prestaties | Typisch gebruik |
|---|---|---|---|
| **Fixed** | Neemt direct volledige maximale grootte in | Hoogst, minste fragmentatie | Productiedatabases, druk belaste fileservers |
| **Dynamic** | Begint klein (~4 MB) en groeit mee met data | Goed voor reguliere workloads | Algemene servers, test- en ontwikkelomgevingen |
| **Differencing** | Slaat alleen wijzigingen op t.o.v. een parent-VHDX | Lager bij diepe ketens | Labs met veel identieke VM's op één alleen-lezen basisschijf |

> [!INFO] Wanneer je een Hyper-V checkpoint maakt, maakt Hyper-V automatisch een differentieel bestand met de extensie `.avhdx` aan. Verwijder of verplaats `.avhdx`-bestanden nooit handmatig in Windows Verkenner.

## Stappen en commando's

### 1. Schijf inspecteren en integriteit testen

Bekijk eerst het type, de huidige bestandsgrootte (`FileSize`), de maximale grootte (`Size`) en controleer of de VHDX-structuur gezond is:

```powershell safe admin
Get-VMHardDiskDrive -VMName "SRV-FS01"
Get-VHD -Path "D:\Hyper-V\VHDs\SRV-FS01-Data.vhdx"
Test-VHD -Path "D:\Hyper-V\VHDs\SRV-FS01-Data.vhdx"
```

### 2. Nieuwe VHDX aanmaken en koppelen aan een VM

Dynamische schijf, vaste schijf of differencing-schijf maken en als extra SCSI-schijf aan een VM koppelen:

```powershell change admin
New-VHD -Path "D:\Hyper-V\VHDs\SRV-FS01-Data.vhdx" -SizeBytes 100GB -Dynamic
New-VHD -Path "D:\Hyper-V\VHDs\SRV-DB01-Data.vhdx" -SizeBytes 200GB -Fixed
New-VHD -Path "D:\Hyper-V\VHDs\LAB-WEB01.vhdx" -ParentPath "D:\Hyper-V\Templates\Win2022-Base.vhdx" -Differencing
Add-VMHardDiskDrive -VMName "SRV-FS01" -Path "D:\Hyper-V\VHDs\SRV-FS01-Data.vhdx"
```

> [!LET OP] Zet een basisschijf (parent) van differencing-schijven altijd op **Alleen-lezen (Read-only)**. Als de parent-VHDX ooit wordt gewijzigd, worden alle afhankelijke child-VHDX'en direct onbruikbaar.

### 3. VHDX vergroten (en daarna partitie in de gast uitbreiden)

Een VHDX op een SCSI-controller (standaard bij Generation 2 VM's) kun je online vergroten zolang de VM **geen actieve checkpoints** heeft. Op een IDE-controller (Generation 1 OS-schijf) moet de VM eerst uit.

```powershell change admin
Resize-VHD -Path "D:\Hyper-V\VHDs\SRV-FS01-Data.vhdx" -SizeBytes 150GB
```

Daarna ziet het besturingssysteem **in de VM** 50 GB niet-toegewezen ruimte. Breid in een Windows-gast de partitie uit (bijvoorbeeld schijfletter `E`):

```powershell change admin
Update-HostStorageCache
$max = (Get-PartitionSupportedSize -DriveLetter E).SizeMax
Resize-Partition -DriveLetter E -Size $max
```

### 4. Ruimte terugwinnen (compacteren) en verkleinen

Een dynamische VHDX groeit mee maar krimpt niet automatisch als je data in de VM wist. Met `Optimize-VHD` geef je lege blokken terug aan de host. De VM moet hiervoor **uit** staan.

```powershell change admin
Mount-VHD -Path "D:\Hyper-V\VHDs\SRV-FS01-Data.vhdx" -ReadOnly
Optimize-VHD -Path "D:\Hyper-V\VHDs\SRV-FS01-Data.vhdx" -Mode Full
Dismount-VHD -Path "D:\Hyper-V\VHDs\SRV-FS01-Data.vhdx"
```

> [!VERIFIEER] Het vooraf alleen-lezen mounten (`Mount-VHD -ReadOnly`) helpt `Optimize-VHD -Mode Full` bij NTFS-partities om ongebruikte blokken betrouwbaarder te herkennen. Bij andere bestandssystemen (zoals ext4) of oudere gast-OS'en kan het nodig zijn eerst vrije ruimte in de gast te trimmen (`fstrim`) of te overschrijven met nullen.

Wil je de **maximale grootte** van een VHDX verlagen (krimpen), verklein dan altijd **eerst** de partitie binnen het gast-OS (via Schijfbeheer of `Resize-Partition`), schakel de VM uit en verklein pas daarna het VHDX-bestand:

```powershell danger admin
Resize-VHD -Path "D:\Hyper-V\VHDs\SRV-FS01-Data.vhdx" -ToMinimumSize
```

### 5. Converteren en samenvoegen (`Convert-VHD` en `Merge-VHD`)

Een oude `.vhd` omzetten naar een dynamische `.vhdx` (maakt een nieuw bestand aan; het origineel blijft behouden):

```powershell change admin
Convert-VHD -Path "D:\Hyper-V\VHDs\OudeServer.vhd" -DestinationPath "D:\Hyper-V\VHDs\OudeServer.vhdx" -VHDType Dynamic
```

Een differencing-schijf samenvoegen in de parent (destructief voor de oorspronkelijke parent-schijf):

```powershell danger admin
Merge-VHD -Path "D:\Hyper-V\VHDs\LAB-WEB01.vhdx" -DestinationPath "D:\Hyper-V\Templates\Win2022-Base.vhdx"
```

### 6. VHDX offline mounten op de host voor herstel

Wanneer een Windows-VM niet meer opstart en je logs of configuratiebestanden wilt redden (VM moet uit staan):

```powershell change admin
Mount-VHD -Path "D:\Hyper-V\VHDs\SRV-FS01-OS.vhdx" -ReadOnly
```

Na het kopiëren van de benodigde bestanden koppel je de schijf altijd weer los voordat je de VM start:

```powershell change admin
Dismount-VHD -Path "D:\Hyper-V\VHDs\SRV-FS01-OS.vhdx"
```

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-VHD` en `Test-VHD` op host `SRV-HV01`:

```text output
ComputerName            : SRV-HV01
Path                    : D:\Hyper-V\VHDs\SRV-FS01-Data.vhdx
VhdFormat               : VHDX
VhdType                 : Dynamic
FileSize                : 68719476736
Size                    : 161061273600
MinimumSize             : 107372085760
LogicalSectorSize       : 512
PhysicalSectorSize      : 4096
BlockSize               : 33554432
ParentPath              :
FragmentationPercentage : 2
Alignment               : 1
Attached                : True

True
```

In dit voorbeeld heeft de schijf een maximale grootte (`Size`) van 150 GiB, neemt op de host momenteel 64 GiB in (`FileSize`) en kan zonder partitie-aanpassing niet kleiner gemaakt worden dan ~100 GiB (`MinimumSize`). `Test-VHD` geeft `True` terug als de schijf gezond is.

## Veelvoorkomende fouten

- **VM start niet met fout `0x80070020` (proces heeft geen toegang tot het bestand):** De VHDX is nog gemount op de host of in gebruik door een back-upproces. Voer `Dismount-VHD` uit op de host.
- **`Resize-VHD` mislukt met een fout over snapshots of ketens:** De VM heeft nog een of meer checkpoints (`.avhdx`). Verwijder eerst de checkpoints via Hyper-V Manager of `Remove-VMSnapshot` en wacht tot het samenvoegen klaar is.
- **VHDX vergroot, maar in de VM blijft de schijf vol:** `Resize-VHD` vergroot alleen de virtuele hardware-schijf, niet de partitie. Gebruik in Windows `Resize-Partition` of Schijfbeheer, en in Linux `growpart` / `lvextend` en `resize2fs`.
- **`Optimize-VHD` maakt de VHDX nauwelijks kleiner:** De schijf stond nog aan of is niet alleen-lezen gemount voor `-Mode Full`, of er staan nog oude checkpoints/schaduwkopieën in het gast-OS.
- **Onvoldoende schijfruimte bij overprovisioning van dynamische schijven:** Als meerdere dynamische VHDX'en op dezelfde hostschijf volgroeien, pauzeert Hyper-V automatisch alle VM's op dat volume. Monitor daarom vrije ruimte op de host.

## Controle achteraf

```powershell safe admin
Get-VHD -Path "D:\Hyper-V\VHDs\SRV-FS01-Data.vhdx" | Select-Object Path, VhdFormat, VhdType, @{N='FileSizeGB';E={[math]::Round($_.FileSize/1GB,2)}}, @{N='MaxSizeGB';E={[math]::Round($_.Size/1GB,2)}}, Attached
Test-VHD -Path "D:\Hyper-V\VHDs\SRV-FS01-Data.vhdx"
```

1. Controleer dat `Attached` op `False` staat (of `True` wanneer de VM draait en de schijf niet meer op de host gemount is).
2. Controleer in de VM zelf met `Get-Volume` (Windows) of `df -h` (Linux) dat de nieuwe schijfruimte zichtbaar en schrijfbaar is.

---
id: proxmox-storage-netwerk-cluster
title: Proxmox VE: storage-typen, netwerk (bridges/VLAN) en clusterbeheer
category: virtualisatie
subcategory: Proxmox VE
description: Praktische naslag voor Proxmox VE storage-backends (LVM-thin, ZFS, NFS, iSCSI, Ceph), Linux bridges met VLAN/bonding en clusteropbouw met Corosync, quorum en HA.
kind: reference
platform: Proxmox VE 8.x (Debian Linux)
version: Proxmox VE 8.x (pvesm, pvecm, ifupdown2, Corosync 3)
difficulty: gevorderd
tech: [Proxmox VE, ZFS, LVM-thin, Corosync, Linux Bridge]
tags: [proxmox, pve, storage, pvesm, lvm-thin, zfs, nfs, iscsi, ceph, directory, vmbr0, linux bridge, vlan, vlan-aware, bond, lacp, /etc/network/interfaces, cluster, pvecm, corosync, quorum, qdevice, ha, ha-manager, live migration, split-brain]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [proxmox-ve-basis-qm-pct, proxmox-backup-vzdump-pbs, iscsi-nas-san-concepten, ha-dr-p2v-v2v-concept, vlan-trunking-cisco-ios, etherchannel-lacp-link-aggregation]
rights: Root-toegang op de Proxmox VE-nodes (SSH of console)
status: official
errorcodes: [quorum not met, cfs-lock failed, got timeout, cannot mount /etc/pve]
source: Proxmox VE Administration Guide - Storage | https://pve.proxmox.com/pve-docs/chapter-pvesm.html | official | niet live gecontroleerd (2026-12)
source: Proxmox VE Administration Guide - Network Configuration | https://pve.proxmox.com/pve-docs/chapter-sysadmin.html | official | niet live gecontroleerd (2026-12)
source: Proxmox VE Administration Guide - Cluster Manager | https://pve.proxmox.com/pve-docs/chapter-pvecm.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Een enkele Proxmox VE-host werkt direct na installatie met `local`, `local-lvm` en bridge `vmbr0`. Zodra je echter meerdere VLAN's gebruikt, gedeelde opslag koppelt of meerdere hosts samenvoegt tot een hoog-beschikbaar cluster, moet je begrijpen hoe **storage-backends**, **netwerkbridges/bonds** en **Corosync-quorum** in Proxmox samenwerken.

## Wanneer gebruik je dit?

- Je kiest een geschikte opslaglaag voor een nieuwe Proxmox-server of cluster (LVM-thin, ZFS, NFS, iSCSI of Ceph).
- Je wilt VM's in verschillende VLAN's plaatsen of netwerkkaarten redundant bundelen (LACP / active-backup).
- Je bouwt een Proxmox-cluster voor live migratie en High Availability (HA) of lost een quorumprobleem op.

## Deel 1: Storage-typen en `pvesm`

Proxmox onderscheidt **file-level storage** (slaat bestanden op zoals `.qcow2`, `.iso`, container-templates en back-ups) en **block-level storage** (biedt ruwe schijfblokken voor VM-schijven en LXC-volumes). De configuratie staat clusterbreed in `/etc/pve/storage.cfg`.

| Type | Niveau | Gedeeld (shared)? | Snapshots | Thin provisioning | Typisch gebruik |
|---|---|---|---|---|---|
| **Directory (`dir`)** | Bestand | Nee (lokaal) | Ja (via qcow2) | Ja (qcow2) | ISO-images, LXC-templates, lokale back-ups |
| **LVM-thin (`lvmthin`)** | Blok | Nee (lokaal) | Ja | Ja | Standaard lokale VM/LXC-opslag op losse hosts |
| **ZFS (`zfspool`)** | Blok | Nee (wel ZFS-replicatie via `pvesr`) | Ja | Ja | Lokale redundantie (mirror/RAID-Z), compressie, snelle replicatie |
| **NFS / CIFS** | Bestand | Ja | Ja (via qcow2) | Ja | Gedeelde NAS voor VM-schijven, ISO's en back-ups |
| **iSCSI + LVM** | Blok | Ja | Nee (standaard LVM) | Nee | Bestaand SAN voor gedeelde VM-opslag in clusters |
| **Ceph RBD** | Blok | Ja (hyperconverged) | Ja | Ja | HA-clusters vanaf 3 nodes met 10 GbE+ netwerk |

> [!VERIFIEER] ZFS gebruikt RAM voor zijn leescache (ARC). Op nieuwere Proxmox VE 8.1+-installaties is de standaard ARC-limiet verlaagd naar 10% van het hostgeheugen (voorheen tot 50%). Controleer op bestaande hosts altijd `/etc/modprobe.d/zfs.conf` en stem de limiet af zodat VM's voldoende RAM overhouden.

### Belangrijke `pvesm`-commando's

Overzicht van opslagpools, inhoud bekijken en een NFS-export scannen:

```bash safe admin
pvesm status
pvesm list local-lvm
pvesm nfsscan 10.10.40.10
```

Een gedeelde NFS-storage toevoegen voor VM-schijven en ISO's:

```bash change admin
pvesm add nfs nas-vms --server 10.10.40.10 --export /volume1/pve-vms --content images,iso,vztmpl --options vers=4.2
```

## Deel 2: Netwerkconfiguratie (`vmbr0`, VLAN-aware bridge en bonding)

Proxmox gebruikt Debian's `/etc/network/interfaces` en het pakket `ifupdown2` om wijzigingen live toe te passen (via de webinterface met *Apply Configuration* of CLI `ifreload -a`).

### Aanbevolen netwerkscheiding

Scheid op productieclusters verkeer zoveel mogelijk over eigen NIC's of VLAN's:
1. **Management & VM-verkeer:** toegang tot poort `8006`/SSH en productie-VLAN's via een **VLAN-aware bridge**.
2. **Corosync (cluster):** lage latency vereist; meng dit bij voorkeur **niet** met druk storage- of back-upverkeer.
3. **Storage / Live Migration:** eigen subnet (bijv. 10 GbE) voor NFS, iSCSI, Ceph en migraties.

### Voorbeeld `/etc/network/interfaces` met LACP-bond en VLAN-aware bridge

In dit voorbeeld bundelt `bond0` twee fysieke NIC's (`eno1` en `eno2`) via LACP (`802.3ad`), hangt `vmbr0` daarboven als VLAN-aware bridge en krijgt het beheer-VLAN (`vlan10`) het host-IP `10.10.10.11/24`. VM's krijgen vervolgens per virtuele NIC eenvoudig een VLAN-tag (bijv. `20` of `30`) in Proxmox.

```text change admin
auto lo
iface lo inet loopback

iface eno1 inet manual
iface eno2 inet manual

auto bond0
iface bond0 inet manual
    bond-slaves eno1 eno2
    bond-miimon 100
    bond-mode 802.3ad
    bond-xmit-hash-policy layer2+3

auto vmbr0
iface vmbr0 inet manual
    bridge-ports bond0
    bridge-stp off
    bridge-fd 0
    bridge-vlan-aware yes
    bridge-vids 2-4094

auto vmbr0.10
iface vmbr0.10 inet static
    address 10.10.10.11/24
    gateway 10.10.10.1
```

Wijzigingen veilig testen en herladen (zorg voor console/IPMI-toegang als terugvaloptie):

```bash change admin
ifreload -a
```

> [!WAARSCHUWING] Pas netwerkinstellingen op een externe Proxmox-host nooit aan zonder console-toegang (iLO/iDRAC/IPMI of fysieke monitor). Een typefout in `/etc/network/interfaces` maakt de hele host onbereikbaar.

## Deel 3: Cluster opzetten, Corosync, Quorum en HA

Een Proxmox-cluster synchroniseert alle configuraties automatisch via het clusterbestandssysteem **pmxcfs** onder `/etc/pve` en bewaakt de gezondheid van de nodes met **Corosync**.

### Cluster maken en nodes toevoegen

Op de eerste node (`pve-01`, met apart Corosync-netwerk op `10.10.50.11`):

```bash change admin
pvecm create clu-contoso --link0 10.10.50.11
```

Op een **lege** tweede en derde node (`pve-02` en `pve-03`, mogen nog geen bestaande VM's/CT's hebben):

```bash change admin
pvecm add 10.10.50.11 --link0 10.10.50.12
```

### Quorum en het 2-node probleem

Proxmox vereist een **strikte meerderheid (quorum)** om wijzigingen toe te staan en HA-acties uit te voeren: meer dan de helft van de stemmen (`floor(N / 2) + 1`).
- **3 nodes:** quorum = 2 (1 node mag uitvallen).
- **2 nodes:** quorum = 2 (valt 1 node uit, dan verliest de overgebleven node direct quorum, wordt `/etc/pve` **alleen-lezen** en starten er geen VM's meer).

Heb je maar twee fysieke servers, voeg dan een extern **Corosync QDevice** toe (een lichte Linux-host buiten het cluster met `corosync-qnetd` en op de PVE-nodes `corosync-qdevice`), zodat die als derde stem fungeert.

### High Availability (HA) inschakelen

Voor automatische failover van een VM is nodig: een geldig quorum, gedeelde opslag (of geconfigureerde ZFS-replicatie) en een werkende hardware/software watchdog.

```bash safe admin
ha-manager status
```

```bash change admin
ha-manager add vm:101 --state started --max_restart 1 --max_relocate 1
```

Live migratie van VM `101` naar `pve-02` testen vanaf de CLI:

```bash change admin
qm migrate 101 pve-02 --online
```

## Voorbeelduitvoer

Voorbeeld van `pvesm status` en `pvecm status` op node `pve-01`:

```text output
Name             Type     Status           Total            Used       Available        %
local             dir     active       102400000        18432000        83968000   18.00%
local-lvm     lvmthin     active       858993459       312475648       546517811   36.38%
nas-vms           nfs     active      4294967296      1503238553      2791728743   35.00%
```

```text output
Cluster information
-------------------
Name:             clu-contoso
Config Version:   3
Transport:        knet
Secure auth:      on

Quorum information
------------------
Date:             Tue Dec  1 10:25:12 2026
Quorum provider:  corosync_votequorum
Nodes:            3
Node ID:          0x00000001
Ring ID:          1.14
Quorate:          Yes

Votequorum information
----------------------
Expected votes:   3
Highest expected: 3
Total votes:      3
Quorum:           2
Flags:            Quorate

Membership information
----------------------
    Nodeid      Votes Name
0x00000001          1 pve-01 (local)
0x00000002          1 pve-02
0x00000003          1 pve-03
```

## Veelvoorkomende fouten

- **Cluster-join geweigerd op een node met bestaande VM's:** Een node die lid wordt van een cluster mag geen lokale VM's of containers bevatten, omdat `/etc/pve` wordt overschreven door de clusterconfiguratie. Maak eerst een back-up van die VM's, verwijder ze lokaal, join het cluster en zet ze terug.
- **Nodes herstarten spontaan tijdens grote back-ups of migraties (fencing):** Corosync deelt dezelfde netwerklink als zwaar back-up- of storageverkeer, waardoor heartbeats te laat aankomen en de HA-watchdog de node herstart. Geef Corosync een eigen NIC of tweede redundante link (`--link1`).
- **Verkeerde tijd tussen nodes:** Tijdsverschillen verstoren clusterauthenticatie, certificaten en logs. Controleer `chronyc tracking` of `timedatectl` op alle nodes.
- **Noodcommando `pvecm expected 1` ondoordacht gebruiken:** Als beide nodes van een 2-node cluster nog aanstaan maar elkaar niet zien, veroorzaakt het forceren van quorum **split-brain** (dezelfde VM start op beide nodes en beschadigt de schijf). Gebruik `pvecm expected 1` uitsluitend als je fysiek zeker weet dat de andere node uit staat.
- **VM heeft geen netwerk na VLAN-tag instellen:** De fysieke switchpoort waarop `eno1`/`eno2` zit is geen 802.1Q-trunk of mist het betreffende VLAN, of `bridge-vlan-aware yes` staat uit op `vmbr0`.

## Controle achteraf

```bash safe admin
pvesm status
pvecm status
ha-manager status
ip -br addr
bridge vlan show
```

1. Controleer dat alle opslagpools op `active` staan en dat `Quorate: Yes` zichtbaar is.
2. Test een live migratie (`qm migrate <vmid> <doelnode> --online`) van een test-VM heen en terug tussen twee nodes.
3. Controleer dat de NTP-tijdsynchronisatie actief is op elke node (`timedatectl status`).

---
id: proxmox-backup-vzdump-pbs
title: Proxmox back-ups maken en herstellen met vzdump en Proxmox Backup Server (PBS)
category: virtualisatie
subcategory: Proxmox VE
description: VM's en LXC-containers back-uppen en herstellen met vzdump, qmrestore en pct restore, en incrementele, gedupliceerde back-ups inrichten met Proxmox Backup Server (PBS).
kind: procedure
platform: Proxmox VE 8.x; Proxmox Backup Server (PBS) 3.x
version: Proxmox VE 8.x en Proxmox Backup Server 3.x
difficulty: gemiddeld
tech: [Proxmox VE, PBS, vzdump, Back-up, Deduplicatie]
tags: [proxmox, pve, vzdump, pbs, proxmox backup server, backup, restore, qmrestore, pct restore, snapshot, suspend, stop, zstd, deduplicatie, dirty bitmap, incrementeel, verify, prune, garbage collection, sync job, immutable, ransomware, hersteltest, 3-2-1]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [proxmox-ve-basis-qm-pct, proxmox-storage-netwerk-cluster, backup-herstelprocedure, back-ups-beschermen-tegen-ransomware, backup-testen-hersteltest-draaiboek]
rights: Root-toegang op Proxmox VE en (beperkte) beheer-/back-uprechten op PBS
status: official
errorcodes: [VM is locked (backup), got timeout, backup failed, 403 Permission check failed]
source: Proxmox VE Administration Guide - Backup and Restore | https://pve.proxmox.com/pve-docs/chapter-vzdump.html | official | niet live gecontroleerd (2026-12)
source: Proxmox Backup Server Documentation | https://pbs.proxmox.com/docs/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Snapshots op een Proxmox-host zijn handig voor een korte rollback, maar vormen **geen back-up**: als de opslag of host uitvalt ben je zowel de VM als de snapshots kwijt. Voor echte databeveiliging gebruikt Proxmox het ingebouwde back-upgereedschap **`vzdump`** (naar bijvoorbeeld NFS of lokale schijf) of bij voorkeur **Proxmox Backup Server (PBS)** met deduplicatie, encryptie, incrementele blokoverdracht en geautomatiseerde integriteitscontrole.

## Wanneer gebruik je dit?

- Je maakt een eenmalige back-up vóór een grote upgrade of migratie van een VM of LXC-container.
- Je wilt een back-up veilig terugzetten naar een nieuwe VMID voor een hersteltest of incidentherstel.
- Je wilt een centrale, ransomware-bestendige back-upomgeving inrichten met Proxmox Backup Server.

## De drie back-upmodi van `vzdump`

| Modus | Downtime | Consistentie | Wanneer kiezen |
|---|---|---|---|
| **snapshot** | Geen (live) | Hoog bij actieve `qemu-guest-agent` (`fs-freeze`); anders crash-consistent | Standaardkeuze voor productie-VM's en LXC op snapshot-capabele opslag |
| **suspend** | Kort (tijdens tijdelijke kopie) | Gemiddeld | LXC-containers op opslag zonder snapshot-ondersteuning (zoals standaard NFS) |
| **stop** | Gemiddeld (VM stopt en herstart) | Hoogst (schone shutdown) | Kritieke databases of legacy-systemen die niet goed omgaan met live snapshots |

> [!TIP] Installeer in elke VM de `qemu-guest-agent` en vink *QEMU Guest Agent* aan bij de VM-opties. Tijdens een `snapshot`-back-up stuurt Proxmox dan eerst een `fs-freeze`-signaal zodat lopende schijfschrijfacties netjes worden afgerond.

## Deel 1: Back-ups en restore met `vzdump`, `qmrestore` en `pct restore`

### 1. Eenmalige back-up maken naar een NFS-opslag (`nfs-backup`)

Gebruik compressie `zstd` (snel en goed gecomprimeerd) en `--notes-template` zodat in het overzicht direct de hostnaam zichtbaar is:

```bash change admin
vzdump 101 --storage nfs-backup --mode snapshot --compress zstd --notes-template "{{guestname}}"
```

Beschikbare back-upbestanden op een storage bekijken:

```bash safe admin
pvesm list nfs-backup --content backup
```

### 2. Herstellen naar een nieuwe VMID (veilige hersteltest)

Overschrijf een draaiende productie-VM bij twijfel nooit direct (`--force`), maar zet de back-up eerst terug onder een vrij test-ID (bijvoorbeeld `901`), eventueel zonder direct aan het productienetwerk te koppelen:

```bash change admin
qmrestore /mnt/pve/nfs-backup/dump/vzdump-qemu-101-2026_12_01-02_00_05.vma.zst 901 --storage local-lvm --unique true
```

Voor een LXC-container gebruik je `pct restore`:

```bash change admin
pct restore 902 /mnt/pve/nfs-backup/dump/vzdump-lxc-201-2026_12_01-02_05_12.tar.zst --storage local-lvm --unprivileged 1
```

| Optie | Betekenis |
|---|---|
| `--storage` | Doelopslag waarop de schijven van de herstelde VM/CT worden aangemaakt |
| `--unique true` | Genereert nieuwe unieke MAC-adressen voor de herstelde VM zodat er geen MAC-conflict ontstaat met het origineel |
| `--unprivileged 1` | Herstelt de LXC-container als unprivileged container (veiliger) |

## Deel 2: Proxmox Backup Server (PBS) koppelen en beheren

Waar `vzdump` telkens een volledig nieuw `.vma.zst`-archief wegschrijft, verdeelt **Proxmox Backup Server** (standaard webinterface op `https://<pbs-ip>:8007`) alle data in kleine blokken (*chunks*).

### Belangrijkste voordelen van PBS

- **Chunk-deduplicatie:** Identieke blokken over meerdere dagen en meerdere VM's worden maar één keer opgeslagen, wat enorm veel schijfruimte bespaart.
- **Incrementeel via QEMU dirty bitmaps:** Zolang een VM blijft draaien weet QEMU exact welke blokken sinds de vorige back-up zijn gewijzigd en verstuurt Proxmox alleen die blokken.
- **Client-side encryptie:** Data kan al op de PVE-host worden versleuteld voordat deze het netwerk over gaat.
- **Verify Jobs:** PBS controleert periodiek de checksums van opgeslagen chunks op bitrot en stille schijfcorruptie.
- **Prune & Garbage Collection (GC):** Retentiebeleid (bijv. 7 dagelijks, 4 wekelijks, 6 maandelijks) markeert oude snapshots met *Prune*; pas tijdens *Garbage Collection* worden niet meer gebruikte chunks daadwerkelijk van schijf verwijderd.

### PBS toevoegen aan Proxmox VE

Maak op PBS eerst een aparte back-upgebruiker of API-token aan met **uitsluitend** de rol `DatastoreBackup` (zie beveiligingstip hieronder). Koppel de PBS-datastore daarna op PVE (met de TLS-fingerprint van PBS):

```bash change admin
pvesm add pbs pbs-backup --server 10.10.40.20 --datastore ds-prod --username "pve-backup@pbs!pve01" --password "VervangDoorTokenSecret" --fingerprint "AA:BB:CC:11:22:33:..."
```

> [!VERIFIEER] Controleer met `pvesm help add` op jouw Proxmox VE-versie de actuele opties zoals `--namespace` (om back-ups per cluster of klant te scheiden) en `--encryption-key autogen`. De exacte rolnamen in PBS (`DatastoreBackup`, `DatastoreAudit`, `DatastoreAdmin`) zijn na te zien onder *Access Control* in de PBS-webinterface.

### Bescherming tegen ransomware met PBS (Pull-architectuur)

1. **Minimale rechten op PVE:** Geef het API-token waarmee PVE naar PBS schrijft alleen `DatastoreBackup` (en **geen** `DatastoreAdmin` of `DatastorePowerUser`). Zo kan een aanvaller die PVE overneemt wel nieuwe back-ups toevoegen, maar bestaande back-ups **niet** wissen of prunen.
2. **Prune en Verify op PBS zelf:** Laat de PBS-server zelfstandig *Prune Jobs*, *Verify Jobs* en *Garbage Collection* draaien.
3. **Off-site kopie via Pull Sync Job:** Laat een tweede PBS op een andere locatie (3-2-1-1-0 strategie) de back-ups **ophalen** (*pull*) vanaf de primaire PBS. De primaire PBS heeft dan geen enkele inloggegevens voor de uitwijk-PBS.

### Handige onderhoudscommando's op de PBS-server zelf

```bash safe admin
proxmox-backup-manager datastore list
proxmox-backup-manager verify-job list
proxmox-backup-manager garbage-collection status ds-prod
```

```bash change admin
proxmox-backup-manager garbage-collection start ds-prod
```

> [!WAARSCHUWING] Als je client-side encryptie op PVE inschakelt, bewaar de gegenereerde encryptiesleutel (`.enc` of papieren recovery key) veilig **buiten** het Proxmox-cluster (bijvoorbeeld in een wachtwoordkluis of kluis op papier). Zonder die sleutel zijn de back-ups op PBS definitief onleesbaar.

## Voorbeelduitvoer

Samenvatting van een geslaagde `vzdump`-taak naar `pbs-backup`:

```text output
INFO: starting new backup job: vzdump 101 --storage pbs-backup --mode snapshot
INFO: Starting Backup of VM 101 (qemu)
INFO: status = running
INFO: VM Name: srv-app01
INFO: backup mode: snapshot
INFO: issuing guest-agent 'fs-freeze' command
INFO: issuing guest-agent 'fs-thaw' command
INFO: using fast incremental mode (dirty-bitmap), 1.42 GiB dirty of 80.00 GiB total
INFO: transferred 1.42 GiB in 9 seconds (161.5 MiB/s)
INFO: Finished Backup of VM 101 (00:00:11)
INFO: Backup job finished successfully
```

## Veelvoorkomende fouten

- **PBS-schijf blijft vol nadat oude back-ups zijn verwijderd (gepruned):** Prune verwijdert alleen de snapshot-index, niet de onderliggende chunks. Start *Garbage Collection* en houd rekening met de ingebouwde veiligheidsmarge van circa 24 uur waarbinnen recent geschreven chunks nog niet worden opgeruimd.
- **`VM is locked (backup)` blijft hangen na een storing:** Een eerdere back-uptaak is abrupt afgebroken. Controleer eerst met `ps aux | grep vzdump` dat er geen taak meer loopt en hef de vergrendeling pas daarna op met `qm unlock 101` (of `pct unlock 201`).
- **`403 Permission check failed` bij koppelen van PBS:** De gebruikte gebruiker of het API-token mist de rol `DatastoreBackup` op het exacte pad `/datastore/ds-prod` (of de betreffende namespace).
- **Restore overschrijft onbedoeld netwerkidentiteit van draaiende VM:** Start een herstelde test-VM nooit in hetzelfde productie-VLAN terwijl het origineel nog draait; koppel de NIC eerst los of plaats de VM in een geïsoleerd test-VLAN.
- **Nooit een Verify-job of hersteltest uitgevoerd:** Een groene back-upjob garandeert niet dat een VM ook echt opstart. Plan zowel automatische PBS Verify-jobs als periodieke hersteltests.

## Controle achteraf

```bash safe admin
pvesm status
pvesm list pbs-backup --vmid 101
```

1. Controleer in de PVE-taakgeschiedenis en in PBS dat de back-upjob zonder fouten is afgerond en `fs-freeze`/`fs-thaw` succesvol heeft gedraaid.
2. Controleer dat in PBS zowel een **Verify Job**, **Prune Job** als **Garbage Collection** periodiek zijn ingepland.
3. Voer een hersteltest uit naar een aparte test-VMID in een afgeschermd VLAN en controleer of het besturingssysteem en de applicatie schoon opstarten.

---
id: kvm-libvirt-virsh-basis
title: KVM en libvirt: virtuele machines beheren met virsh en virt-install
category: virtualisatie
subcategory: KVM en Linux-virtualisatie
description: Werking van KVM, QEMU en libvirt op Linux, virtuele schijven beheren met qemu-img en virtuele machines aanmaken en beheren vanaf de CLI met virt-install en virsh.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS, Debian 12, RHEL/Rocky Linux 9
version: QEMU/KVM met libvirt (virsh, virt-install, qemu-img)
difficulty: gemiddeld
tech: [KVM, QEMU, libvirt, virsh, Linux]
tags: [kvm, qemu, libvirt, virsh, virt-install, qemu-img, qcow2, raw, virtio, xml, dumpxml, define, console, snapshot, net-list, pool-list, vol-list, hypervisor, linux virtualisatie, vt-x, amd-v, vmx, svm]
wp: [B1-K2-W1, B1-K2-W2]
related: [proxmox-ve-basis-qm-pct, containers-versus-vms, linux-netwerk-ip-ss-netplan, linux-lvm-basis-oefenen, vm-template-sysprep-cloud-init]
rights: Root of lid van de groepen libvirt en kvm
status: official
errorcodes: [KVM acceleration can NOT be used, failed to connect to the hypervisor, Domain not found, Requested operation is not valid]
source: libvirt Documentation - virsh manual | https://libvirt.org/manpages/virsh.html | official | niet live gecontroleerd (2026-12)
source: QEMU Documentation - qemu-img | https://www.qemu.org/docs/master/tools/qemu-img.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Onder motorkappen van veel Linux-virtualisatieplatformen (zoals Proxmox VE, OpenStack en OpenShift) draait **KVM/QEMU**. Op een standaard Linux-server (Ubuntu, Debian of RHEL/Rocky) kun je ook direct zonder zware webinterface virtuele machines draaien met **libvirt** en het CLI-gereedschap **`virsh`**. Dit artikel legt de lagen uit en biedt de belangrijkste commando's voor dagelijks beheer.

## Wanneer gebruik je dit?

- Je wilt op een bestaande Linux-server lichtgewicht en scriptbaar VM's draaien zonder apart hypervisor-OS te installeren.
- Je moet een VM-schijf converteren (`qemu-img convert`) of vergroten (`qemu-img resize`) tijdens een migratie.
- Je wilt via SSH de status, IP-adressen, console of XML-configuratie van KVM-VM's bekijken en aanpassen.

## Hoe KVM, QEMU en libvirt samenwerken

| Component | Rol |
|---|---|
| **KVM** (Kernel-based Virtual Machine) | Kernelmodule in Linux die hardwarevirtualisatie van de CPU (Intel VT-x / AMD-V) benut |
| **QEMU** | Emuleert virtuele hardware (schijfcontrollers, NIC's, BIOS/UEFI) en gebruikt KVM voor bijna-native snelheid |
| **libvirt (`libvirtd`)** | Beheerlaag en achtergronddienst; bewaart VM-definities ("domains") als XML en beheert virtuele netwerken en opslagpools |
| **`virsh` / `virt-install`** | Opdrachtregeltools waarmee beheerders via libvirt VM's aanmaken en beheren |
| **`qemu-img`** | Tool om virtuele schijven (`.qcow2`, `.raw`, `.vmdk`, `.vhdx`) te maken, inspecteren, vergroten en converteren |

## Stap 1: Hardware-ondersteuning en installatie controleren

Controleer eerst of de processor hardwarevirtualisatie ondersteunt (`vmx` bij Intel, `svm` bij AMD; de uitvoer moet groter zijn dan `0`) en of de KVM-kernelmodules geladen zijn:

```bash safe
grep -Ec '(vmx|svm)' /proc/cpuinfo
lscpu | grep -i virtualization
lsmod | grep kvm
```

KVM, libvirt en `virt-install` installeren op Ubuntu/Debian en je eigen gebruiker toegang geven:

```bash change admin
sudo apt update
sudo apt install qemu-kvm libvirt-daemon-system libvirt-clients virtinst
sudo usermod -aG libvirt,kvm "$USER"
sudo systemctl enable --now libvirtd
```

Meld daarna opnieuw aan zodat het groepslidmaatschap actief wordt.

## Stap 2: Virtuele schijven beheren met `qemu-img`

In KVM zijn **`.qcow2`** (Copy-on-Write: groeit dynamisch mee, ondersteunt interne snapshots en backing files) en **`.raw`** (vaste grootte, minimale overhead) de meest gebruikte schijfformaten.

Schijf aanmaken, inspecteren, vergroten en een VMware-schijf (`.vmdk`) omzetten naar `.qcow2`:

```bash safe
qemu-img info /var/lib/libvirt/images/srv-web01.qcow2
```

```bash change admin
sudo qemu-img create -f qcow2 /var/lib/libvirt/images/srv-web01.qcow2 40G
sudo qemu-img resize /var/lib/libvirt/images/srv-web01.qcow2 +20G
sudo qemu-img convert -f vmdk -O qcow2 /srv/import/oud.vmdk /var/lib/libvirt/images/nieuw.qcow2
```

> [!LET OP] `qemu-img resize` vergroot alleen de virtuele schijf; breid daarna binnen het gast-OS nog de partitie en het bestandssysteem uit (bijvoorbeeld met `growpart`, `lvextend` en `resize2fs`). Voer `qemu-img resize` bij voorkeur uit als de VM uit staat.

## Stap 3: VM aanmaken met `virt-install`

Onderstaand commando maakt een headless Ubuntu Server-VM aan met 2 vCPU's, 2048 MiB RAM, een 30 GB `qcow2`-schijf via de snelle VirtIO-driver, gekoppeld aan het standaard NAT-netwerk (`default`) met tekstconsole:

```bash change admin
sudo virt-install \
  --name srv-web01 \
  --virt-type kvm \
  --memory 2048 \
  --vcpus 2 \
  --disk path=/var/lib/libvirt/images/srv-web01.qcow2,size=30,format=qcow2,bus=virtio \
  --osinfo detect=on,require=off \
  --network network=default,model=virtio \
  --cdrom /var/lib/libvirt/images/ubuntu-24.04-live-server-amd64.iso \
  --graphics none \
  --console pty,target_type=serial
```

> [!VERIFIEER] De exacte `--osinfo`-varianten (zoals `ubuntu24.04` of `debian12`) hangen af van de geinstalleerde `osinfo-db` op de host. Bekijk de lijst met beschikbare profielen via `osinfo-query os`.

## Stap 4: Dagelijks beheer met `virsh`

Let op de URI: zonder rootrechten verbindt `virsh` soms met `qemu:///session` in plaats van het systeembeheer `qemu:///system`. Gebruik `sudo virsh` of stel `export LIBVIRT_DEFAULT_URI="qemu:///system"` in.

### Status, IP-adressen, netwerken en opslag bekijken

```bash safe admin
sudo virsh list --all
sudo virsh dominfo srv-web01
sudo virsh domifaddr srv-web01
sudo virsh net-list --all
sudo virsh pool-list --all
sudo virsh vol-list default
```

### Starten, afsluiten, console, autostart en snapshots

```bash change admin
sudo virsh start srv-web01
sudo virsh shutdown srv-web01
sudo virsh reboot srv-web01
sudo virsh autostart srv-web01
sudo virsh console srv-web01
sudo virsh snapshot-create-as --domain srv-web01 --name voor-update --description "Voor kernel-update"
sudo virsh snapshot-list srv-web01
```

De seriële console van `virsh console` verlaat je met de toetscombinatie `Ctrl+]` (op sommige toetsenborden `Ctrl+5`).

### XML-configuratie exporteren of bewerken

Bewerk VM-XML-bestanden in `/etc/libvirt/qemu/` **nooit** rechtstreeks met een teksteditor, maar gebruik altijd `virsh edit` (dat valideert de XML en meldt de wijziging direct aan `libvirtd`):

```bash safe admin
sudo virsh dumpxml srv-web01 > /tmp/srv-web01.xml
```

```bash change admin
sudo virsh edit srv-web01
```

### Hard stoppen, snapshot terugzetten en VM verwijderen

Let scherp op het verschil tussen **`virsh destroy`** (trekt direct de virtuele stekker eruit, maar laat de VM en schijven staan) en **`virsh undefine`** (verwijdert de VM-definitie):

```bash danger admin
sudo virsh destroy srv-web01
sudo virsh snapshot-revert srv-web01 voor-update
sudo virsh undefine srv-web01 --remove-all-storage
```

## Voorbeelduitvoer

Voorbeelduitvoer van `virsh list --all`, `virsh domifaddr` en `qemu-img info`:

```text output
 Id   Name        State
----------------------------
 2    srv-web01   running
 -    srv-db01    shut off

 Name       MAC address          Protocol     Address
-------------------------------------------------------------------------------
 vnet0      52:54:00:4a:12:8c    ipv4         192.168.122.45/24

image: /var/lib/libvirt/images/srv-web01.qcow2
file format: qcow2
virtual size: 30 GiB (32212254720 bytes)
disk size: 4.18 GiB
cluster_size: 65536
```

## Veelvoorkomende fouten

- **`virsh list --all` is leeg terwijl er wel VM's draaien:** Je draait `virsh` als gewone gebruiker zonder `LIBVIRT_DEFAULT_URI=qemu:///system` en kijkt daardoor in je persoonlijke sessie (`qemu:///session`). Gebruik `sudo virsh list --all` of `virsh -c qemu:///system list --all`.
- **`virsh destroy` verwarren met verwijderen:** `destroy` zet een vastgelopen VM hard uit (zoals `qm stop` in Proxmox); om de VM echt te verwijderen gebruik je `virsh undefine` (eventueel met `--remove-all-storage`).
- **`virsh console` toont een leeg scherm:** In het gast-OS is geen seriële console (`ttyS0`) geactiveerd. Schakel in de Linux-gast `systemctl enable --now serial-getty@ttyS0.service` in of voeg `console=ttyS0` toe aan GRUB.
- **`default` netwerk niet actief (`network 'default' is not active`):** Start het NAT-netwerk en zet autostart aan met `sudo virsh net-start default` en `sudo virsh net-autostart default`.
- **Geen KVM-versnelling in een geneste VM:** Als de Linux-host zelf een VM is (bijv. in VMware of Hyper-V), moet **Nested Virtualization** op de bovenliggende hypervisor ingeschakeld zijn; anders valt QEMU terug op extreem trage software-emulatie.

## Controle achteraf

```bash safe admin
sudo systemctl status libvirtd --no-pager
sudo virsh list --all
sudo virsh net-list --all
sudo virsh domifaddr srv-web01
```

Controleer dat `libvirtd` op `active (running)` staat, de VM op `running` staat en via SSH op het IP-adres uit `virsh domifaddr` bereikbaar is.

---
id: docker-netwerken-volumes-persistentie
title: Docker netwerken, volumes en gegevenspersistentie
category: virtualisatie
subcategory: Containers
description: Gegevens veilig bewaren met named volumes, bind mounts en tmpfs, een volume back-uppen en containernetwerken (bridge, host, none, macvlan) met interne DNS inrichten.
kind: procedure
platform: Linux (Docker Engine); Windows/macOS (Docker Desktop)
version: Docker Engine 24+ (Docker CLI en Compose V2)
difficulty: gemiddeld
tech: [Docker, Containers, Netwerken, Volumes]
tags: [docker, docker network, docker volume, bridge, host, none, macvlan, overlay, dns, embedded dns, persistentie, persistence, named volume, bind mount, tmpfs, -v, --mount, /var/lib/docker/volumes, backup volume, container netwerk, poortmapping]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [docker-basis-run-ps-logs, docker-compose-applicatiestack, docker-dockerfile-image-bouwen, containers-versus-vms, kubernetes-basisbegrippen-pods-services]
rights: Lid van de groep docker (Linux) of Docker Desktop-gebruiker
status: official
errorcodes: [Permission denied, pool overlaps with other one on this address space, network not found, volume is in use]
source: Docker Docs - Manage data in Docker (Volumes and Bind Mounts) | https://docs.docker.com/engine/storage/ | official | niet live gecontroleerd (2026-12)
source: Docker Docs - Networking overview | https://docs.docker.com/engine/network/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Standaard is het bestandssysteem van een Docker-container vluchtig: zodra je een container verwijdert of vervangt door een nieuwe imageversie, ben je alle wijzigingen in de container kwijt. Daarnaast wil je containers veilig met elkaar laten communiceren op naam (zonder vaste IP-adressen) terwijl databases afgeschermd blijven van het buitennetwerk. Dit artikel behandelt **gegevenspersistentie (mounts/volumes)** en **Docker-netwerken**.

## Wanneer gebruik je dit?

- Je draait een database of applicatie in Docker waarvan gegevens na een update of herstart bewaard moeten blijven.
- Je wilt configuratiebestanden vanaf de host alleen-lezen in een container aanbieden.
- Je wilt meerdere containers (zoals reverse proxy, app en database) in een eigen gescheiden subnet op containernaam met elkaar laten praten.
- Je moet een betrouwbare back-up maken van een Docker named volume.

## Deel 1: Gegevenspersistentie — de drie mount-typen

| Type | Waar staat de data? | Beheerd door | Voordelen | Typisch gebruik |
|---|---|---|---|---|
| **Named Volume** | Docker-opslagmap (Linux: `/var/lib/docker/volumes/<naam>/_data`) | Docker | Makkelijk verplaatsbaar, werkt op Linux/Windows, minder rechtenproblemen | Databases (`mysql`, `postgres`), uploads, persistente appdata |
| **Bind Mount** | Willekeurig pad op de host (bijv. `/srv/nginx/conf.d`) | Beheerder / host-OS | Direct bewerkbaar vanaf host met eigen editor of Git | Configuratiebestanden (bij voorkeur `:ro`), lokale ontwikkeling |
| **tmpfs Mount** | Alleen in het RAM-geheugen van de Linux-host | Linux-kernel | Zeer snel, niets op schijf geschreven, weg na stoppen | Tijdelijke cache, gevoelige runtime-bestanden/secrets |

> [!INFO] Docker kent twee vlaggen: de kortere `-v bron:doel[:ro]` en de explicietere `--mount type=volume,source=...,target=...`. Voor scripts en duidelijke documentatie wordt `--mount` aangeraden omdat fouten in paden sneller opvallen.

### Volumes aanmaken, inspecteren en koppelen

```bash safe
docker volume ls
docker volume inspect pg_data
```

```bash change
docker volume create pg_data
docker run -d --name srv-db01 \
  --mount type=volume,source=pg_data,target=/var/lib/postgresql/data \
  -e POSTGRES_PASSWORD="VervangDoorSterkWachtwoord!" \
  postgres:16-alpine
```

Een configuratiemap vanaf de host **alleen-lezen (`readonly`)** koppelen met een bind mount:

```bash change
docker run -d --name srv-web01 \
  -p 127.0.0.1:8080:80 \
  --mount type=bind,source=/srv/web/html,target=/usr/share/nginx/html,readonly \
  nginx:1.27-alpine
```

### Back-up maken en herstellen van een named volume

Stop idealiter eerst de container (of maak bij databases altijd een logische dump met `mysqldump`/`pg_dump` voor consistente data). Met een tijdelijke `alpine`-container archiveer je een volume naar de hostmap `/srv/backups`:

```bash change
docker run --rm \
  --mount type=volume,source=pg_data,target=/bron,readonly \
  --mount type=bind,source=/srv/backups,target=/backup \
  alpine:3.20 tar czf /backup/pg_data-2026-12-01.tar.gz -C /bron .
```

Herstellen in een nieuw volume `pg_data_restore`:

```bash change
docker volume create pg_data_restore
docker run --rm \
  --mount type=volume,source=pg_data_restore,target=/doel \
  --mount type=bind,source=/srv/backups,target=/backup,readonly \
  alpine:3.20 tar xzf /backup/pg_data-2026-12-01.tar.gz -C /doel
```

Een ongebruikt volume definitief verwijderen (onherroepelijk dataverlies!):

```bash danger
docker volume rm pg_data_restore
```

## Deel 2: Docker-netwerken en interne DNS

### Overzicht van netwerkdrivers

| Driver | Werking | Wanneer gebruiken |
|---|---|---|
| **`bridge` (user-defined)** | Geïsoleerd virtueel L2-netwerk op één host **met ingebouwde DNS** op containernaam | Standaardkeuze voor vrijwel alle productie- en ontwikkelcontainers |
| **`bridge` (standaard `docker0`)** | Standaardnetwerk als je geen `--network` opgeeft; **geen** automatische DNS op naam | Alleen voor losse testcontainers; vermijd voor multi-container stacks |
| **`host`** | Container deelt rechtstreeks de netwerkinterfaces van de Linux-host (geen `-p` nodig) | Hoge netwerkprestaties of monitoringtools die host-NIC's moeten zien |
| **`none`** | Alleen loopback (`lo`), volledig afgesloten van netwerk | Batch-verwerking of offline scripts zonder netwerkbehoefte |
| **`macvlan`** | Container krijgt een eigen MAC-adres en IP op het fysieke LAN/VLAN | Legacy-applicaties die rechtstreeks op het fysieke LAN moeten verschijnen |
| **`overlay`** | Versleuteld multi-host netwerk over meerdere Docker-nodes | Docker Swarm-clusters |

> [!TIP] Gebruik altijd een **user-defined bridge** (via `docker network create` of via Docker Compose). Alleen op een zelfgemaakte bridge lost Docker's interne DNS (`127.0.0.11`) automatisch containernamen op naar hun huidige IP-adres.

### Netwerken aanmaken, koppelen en inspecteren

Netwerken bekijken:

```bash safe
docker network ls
docker network inspect app-net
```

Een eigen bridge-netwerk aanmaken met een gekozen subnet (handig om conflicten met bedrijfs-VLAN's te voorkomen) en containers koppelen:

```bash change
docker network create --driver bridge --subnet 172.28.10.0/24 app-net
docker run -d --name app-db --network app-net -e POSTGRES_PASSWORD="SterkWachtwoord!" postgres:16-alpine
docker run -d --name app-web --network app-net -p 127.0.0.1:8080:80 nginx:1.27-alpine
```

Een bestaande draaiende container achteraf aan een tweede netwerk toevoegen of loskoppelen (bijvoorbeeld een reverse proxy die zowel in `frontend-net` als `backend-net` hangt):

```bash change
docker network connect backend-net app-web
docker network disconnect backend-net app-web
```

> [!WAARSCHUWING] Op Linux schrijft Docker rechtstreeks `iptables`/`nftables`-regels waardoor een poortmapping zoals `-p 5432:5432` standaard op `0.0.0.0` luistert en lokale UFW-firewallregels kan omzeilen. Publiceer poorten die alleen voor een lokale reverse proxy bedoeld zijn expliciet op loopback (`-p 127.0.0.1:8080:80`) en publiceer databasepoorten helemaal niet naar buiten.

## Voorbeelduitvoer

Overzicht van volumes, netwerken en gekoppelde mounts op een Docker-host (`docker volume ls`, `docker network ls` en `docker inspect`):

```text output
DRIVER    VOLUME NAME
local     pg_data

NETWORK ID     NAME      DRIVER    SCOPE
8f2a1c4b9e10   app-net   bridge    local
3c9b7d2e1a04   bridge    bridge    local
7a1e5f8c2d91   host      host      local
9d4c2b6a0f33   none      null      local
```

IP-adres en mounts van een container gericht opvragen:

```bash safe
docker inspect --format '{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}' app-db
docker inspect --format '{{range .Mounts}}{{.Type}}: {{.Source}} -> {{.Destination}}{{println}}{{end}}' srv-db01
```

```text output
172.28.10.2
volume: /var/lib/docker/volumes/pg_data/_data -> /var/lib/postgresql/data
```

## Veelvoorkomende fouten

- **Containers kunnen elkaar niet bereiken op naam (`bad address 'app-db'`):** Beide containers draaien op de standaard `bridge` (`docker0`) in plaats van op een zelfgemaakte bridge, of zitten in verschillende netwerken. Controleer met `docker network inspect <netwerk>`.
- **`Permission denied` bij een bind mount:** Het proces in de container draait onder een ander UID/GID (bijv. UID `1000` of `999`) dan de eigenaar van de hostmap. Controleer het verwachte UID met `docker exec <container> id` en pas de rechten op de hostmap gericht aan met `chown`.
- **Onbedoeld legen van een map in de container door een lege bind mount:** Een lege hostmap gekoppeld als bind mount verbergt de bestanden die oorspronkelijk in het containerimage op dat pad stonden. Een leeg **named volume** kopieert bij de eerste start juist wel de begininhoud uit het image mee.
- **`pool overlaps with other one on this address space`:** Het opgegeven `--subnet` overlapt met een bestaand Docker-netwerk of een route op de host (vaak `172.17.0.0/16` t/m `172.31.0.0/16` bij VPN's). Kies een vrij RFC1918-subnet.
- **Dataverlies door `docker compose down -v` of `docker volume prune`:** De vlag `-v` verwijdert alle benoemde volumes uit de stack; `volume prune` wist alle volumes die op dat moment niet aan een draaiende of gestopte container hangen.

## Controle achteraf

```bash safe
docker volume ls
docker network inspect app-net
docker exec app-web getent hosts app-db
```

1. Bevestig met `getent hosts app-db` vanuit `app-web` dat de interne Docker-DNS de containernaam oplost naar het juiste IP-adres in `172.28.10.0/24`.
2. Test persistentie door een testbestand in het volume aan te maken, de container te verwijderen en opnieuw te starten op hetzelfde volume, en te controleren dat het bestand blijft bestaan.
3. Controleer op de host met `ss -tulpn` welke poorten echt op `0.0.0.0` versus `127.0.0.1` luisteren.

---
id: docker-dockerfile-image-bouwen
title: Docker-images bouwen met een Dockerfile (inclusief multi-stage builds)
category: virtualisatie
subcategory: Containers
description: Een eigen containerimage bouwen met een Dockerfile en .dockerignore, build-cache en lagen optimaliseren, veilig draaien als non-root en kleine images maken met multi-stage builds.
kind: procedure
platform: Linux (Docker Engine); Windows/macOS (Docker Desktop)
version: Docker Engine 24+ met BuildKit
difficulty: gemiddeld
tech: [Docker, Dockerfile, Containers, OCI]
tags: [docker, dockerfile, docker build, image, layer, laag, cache, multi-stage, .dockerignore, from, workdir, copy, run, cmd, entrypoint, expose, user, healthcheck, non-root, alpine, tag, registry, docker push, container bouwen]
wp: [B1-K3-W1, B1-K3-W2, P2-K1-W2]
related: [docker-basis-run-ps-logs, docker-netwerken-volumes-persistentie, docker-compose-applicatiestack, kubernetes-basisbegrippen-pods-services, ci-cd-github-actions-basis]
rights: Lid van de groep docker (Linux) of Docker Desktop-gebruiker
status: official
errorcodes: [COPY failed: file not found in build context, failed to solve, denied: requested access to the resource is denied]
source: Docker Docs - Dockerfile reference | https://docs.docker.com/reference/dockerfile/ | official | niet live gecontroleerd (2026-12)
source: Docker Docs - Multi-stage builds | https://docs.docker.com/build/building/multi-stage/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een **Dockerfile** is een recept waarmee Docker automatisch en reproduceerbaar een containerimage bouwt. Door instructies in de juiste volgorde te zetten, overbodige bestanden uit te sluiten met **`.dockerignore`**, de container als **non-root** gebruiker te draaien en **multi-stage builds** te gebruiken, krijg je kleine, snelle en veilige images voor test en productie.

## Wanneer gebruik je dit?

- Je verpakt een eigen applicatie (Python, Node.js, Go, PHP of statische website) tot een herbruikbaar Docker-image.
- Je wilt een bestaand basisimage (zoals `nginx`) voorzien van eigen configuratie of certificaten.
- Een bestaand containerimage is honderden MB's te groot of bouwt traag omdat de build-cache steeds opnieuw moet starten.

## Hoe lagen (layers) en build-cache werken

Een Docker-image bestaat uit gestapelde, alleen-lezen **lagen (layers)**. Instructies zoals `FROM`, `RUN` en `COPY` maken elk een nieuwe laag aan. Bij een volgende `docker build` hergebruikt Docker ongewijzigde lagen uit de cache — **totdat** één laag verandert, waarna alle daaropvolgende lagen opnieuw worden gebouwd.

**Vuistregel voor laagvolgorde:** zet zaken die weinig veranderen (basisimage, OS-pakketten, `requirements.txt` of `package.json` installeren) **bovenaan**, en kopieer de applicatiecode die vaak wijzigt (`COPY . .`) pas helemaal **onderaan**.

## Belangrijkste Dockerfile-instructies

| Instructie | Functie | Praktijktip |
|---|---|---|
| `FROM` | Kiest het basisimage (en optioneel een stagenaam met `AS`) | Gebruik een vaste versie-tag (bijv. `python:3.12-slim`), nooit `:latest` |
| `WORKDIR` | Stelt de werkmap in de container in (maakt deze ook aan) | Gebruik `WORKDIR /app` in plaats van `RUN cd /app` |
| `COPY` | Kopieert bestanden uit de build-context naar het image | Geef de voorkeur aan `COPY` boven `ADD` (voorspelbaarder, pakt niet stiekem uit) |
| `RUN` | Voert commando's uit tijdens het **bouwen** (build-time) | Combineer gerelateerde `apt-get`-stappen met `&&` en ruim cache op in dezelfde laag |
| `ENV` / `ARG` | Omgevingsvariabelen (`ENV` ook tijdens runtime; `ARG` alleen tijdens build) | Bewaar **nooit** wachtwoorden of API-sleutels in `ENV` of `ARG` |
| `EXPOSE` | Documenteert op welke poort de app luistert | Publiceert de poort **niet** naar de host; daarvoor blijft `-p` nodig |
| `USER` | Stelt de gebruiker in waaronder het proces draait | Maak een eigen non-root gebruiker aan (*least privilege*) |
| `ENTRYPOINT` / `CMD` | Bepaalt het startcommando bij `docker run` | Gebruik de JSON exec-vorm `["python", "app.py"]` zodat `SIGTERM` netjes aankomt |
| `HEALTHCHECK` | Controleert periodiek of de app binnen de container nog reageert | Helpt Docker en Compose gezonde containers te herkennen |

## Stap 1: `.dockerignore` aanmaken

Plaats altijd een `.dockerignore`-bestand naast de `Dockerfile`. Dit voorkomt dat `.git`, lokale virtual environments, logs en gevoelige `.env`-bestanden naar de Docker-daemon worden gestuurd of per ongeluk in het image belanden.

```text change
.git
.gitignore
.env
.env.*
__pycache__/
*.pyc
.venv/
node_modules/
logs/
README.md
```

## Stap 2: Praktijkvoorbeeld — Python-API als non-root

Voorbeeld van een nette `Dockerfile` met geoptimaliseerde cachevolgorde (eerst `requirements.txt`, pas daarna de broncode) en een eigen non-root gebruiker (`appuser`):

```text change
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

RUN useradd --create-home --uid 10001 --shell /usr/sbin/nologin appuser

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY --chown=appuser:appuser src/ ./src/

USER appuser
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health')" || exit 1

CMD ["python", "src/app.py"]
```

## Stap 3: Multi-stage build (klein en veilig productie-image)

Bij gecompileerde of gebundelde applicaties (zoals een frontend met Node.js of een Go/Java/.NET-applicatie) heb je tijdens het bouwen compilers en build-tools nodig, maar tijdens het draaien alleen het eindproduct. Met een **multi-stage build** gebruik je een eerste stage (`AS builder`) om te bouwen en kopieer je uitsluitend het resultaat naar een minimaal runtime-image:

```text change
# Stage 1: bouwen (bevat Node.js en dev-dependencies)
FROM node:22-alpine AS builder
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: draaien (bevat alleen nginx en de gebouwde statische bestanden)
FROM nginx:1.27-alpine
COPY --from=builder /build/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Resultaat: de Node.js-runtime, broncode en `node_modules` komen **niet** in het uiteindelijke productie-image terecht. Het image blijft tientallen MB's in plaats van honderden MB's en heeft veel minder kwetsbaarheden.

## Stap 4: Bouwen, inspecteren, taggen en pushen

Image bouwen vanuit de huidige map (`.`), taggen met een duidelijke versienummering en de lagen en grootte bekijken:

```bash change
docker build -t registry.contoso.local/intranet/api:1.2.0 .
```

Bouwen zonder cache (bijvoorbeeld om recente OS-beveiligingsupdates in een `RUN apt-get` af te dwingen):

```bash change
docker build --no-cache -t registry.contoso.local/intranet/api:1.2.0 .
```

Images en opbouw per laag bekijken:

```bash safe
docker images registry.contoso.local/intranet/api
docker history registry.contoso.local/intranet/api:1.2.0
```

Aanmelden bij een eigen container registry en het image publiceren:

```bash change
docker login registry.contoso.local
docker push registry.contoso.local/intranet/api:1.2.0
```

Oude, ongebruikte build-cache opruimen wanneer de schijf vol raakt:

```bash danger
docker builder prune
```

## Voorbeelduitvoer

Voorbeelduitvoer van `docker build` (BuildKit met cache-hit op dependencies) en `docker images`:

```text output
[+] Building 4.2s (11/11) FINISHED
 => [internal] load build definition from Dockerfile                       0.0s
 => [internal] load .dockerignore                                          0.0s
 => [1/5] FROM docker.io/library/python:3.12-slim                          0.0s
 => CACHED [2/5] WORKDIR /app                                              0.0s
 => CACHED [3/5] RUN useradd --create-home --uid 10001 ...                 0.0s
 => CACHED [4/5] COPY requirements.txt .                                   0.0s
 => CACHED [5/5] RUN pip install --no-cache-dir -r requirements.txt        0.0s
 => [6/6] COPY --chown=appuser:appuser src/ ./src/                         0.1s
 => exporting to image                                                     0.3s
 => => naming to registry.contoso.local/intranet/api:1.2.0                 0.0s

REPOSITORY                           TAG     IMAGE ID       CREATED          SIZE
registry.contoso.local/intranet/api  1.2.0   4e8b2c1a9f03   12 seconds ago   148MB
```

## Veelvoorkomende fouten

- **Gevoelige bestanden (`.env`, SSH-sleutels) gekopieerd en in een latere `RUN rm`-laag verwijderd:** Elke laag blijft bewaard in de imagegeschiedenis. Een bestand dat in laag 4 staat en in laag 5 met `rm` wordt gewist, is nog steeds uit het image terug te halen. Sluit geheimen altijd uit met `.dockerignore` en geef secrets pas tijdens runtime mee.
- **Tag `:latest` gebruiken in `FROM`:** De build van vandaag kan morgen ongemerkt een nieuwe hoofdversie binnenhalen en je applicatie breken. Pin minimaal op `major.minor` (zoals `python:3.12-slim` of `nginx:1.27-alpine`).
- **Shell-vorm bij `CMD` (`CMD python src/app.py`):** Docker start het proces dan via `/bin/sh -c`, waardoor `docker stop` (`SIGTERM`) het hoofdproces vaak niet bereikt en de container pas na 10 seconden hard wordt gedood (`SIGKILL`). Gebruik de exec-vorm `CMD ["python", "src/app.py"]`.
- **Container draait als `root`:** Zonder `USER` draait het proces als UID `0`. Gebruik een aparte niet-bevoorrechte gebruiker en geef mappen alleen waar nodig schrijfrechten.
- **`COPY failed: file not found in build context`:** Het bestand staat buiten de map die je als laatste argument aan `docker build` meegaf (meestal `.`) of wordt tegengehouden door een regel in `.dockerignore`.

## Controle achteraf

```bash safe
docker images registry.contoso.local/intranet/api
docker run --rm registry.contoso.local/intranet/api:1.2.0 id
docker history --no-trunc registry.contoso.local/intranet/api:1.2.0
```

1. Controleer met `id` dat de container daadwerkelijk als `appuser` (non-root) draait.
2. Start de container kortstondig op een testpoort en verifieer dat de applicatie reageert en `docker ps` de status `(healthy)` toont.
3. Controleer de totale bestandsgrootte en `docker history` op onbedoeld meegekopieerde bestanden of caches.

---
id: kubernetes-basisbegrippen-pods-services
title: Kubernetes basisbegrippen: architectuur, Pods, Deployments, Services en kubectl
category: virtualisatie
subcategory: Containers
description: Inleiding in containerorchestratie met Kubernetes: Control Plane en Worker Nodes, Pods, Deployments, Services, ConfigMaps, Secrets en dagelijkse kubectl-commando's.
kind: concept
platform: Linux (Kubernetes / k3s / kubeadm / managed Kubernetes)
version: Kubernetes 1.28+ (apps/v1, core/v1, kubectl)
difficulty: gevorderd
tech: [Kubernetes, kubectl, Containers, YAML]
tags: [kubernetes, k8s, kubectl, pod, deployment, replicaset, service, clusterip, nodeport, loadbalancer, ingress, namespace, configmap, secret, control plane, worker node, kubelet, etcd, api server, scheduler, container orchestratie, manifest, yaml]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [containers-versus-vms, docker-basis-run-ps-logs, docker-netwerken-volumes-persistentie, docker-dockerfile-image-bouwen, ha-dr-p2v-v2v-concept, reverse-proxy-load-balancing-concept]
rights: Geldige kubeconfig met RBAC-rechten op de betreffende namespace of cluster
status: official
errorcodes: [ImagePullBackOff, CrashLoopBackOff, Pending, OOMKilled, ErrImagePull]
source: Kubernetes Documentation - Kubernetes Components | https://kubernetes.io/docs/concepts/overview/components/ | official | niet live gecontroleerd (2026-12)
source: Kubernetes Documentation - Pods, Deployments and Services | https://kubernetes.io/docs/concepts/workloads/ | official | niet live gecontroleerd (2026-12)
source: Kubernetes Documentation - kubectl Quick Reference | https://kubernetes.io/docs/reference/kubectl/quick-reference/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Met Docker en Docker Compose draai je containers op één server. Zodra applicaties automatisch over **meerdere servers** moeten worden verdeeld, zelf moeten herstellen bij uitval (*self-healing*) en zonder downtime bijgewerkt moeten worden (*rolling updates*), komt **Kubernetes (K8s)** in beeld. Dit artikel legt de bouwstenen van een Kubernetes-cluster uit en laat zien hoe je met YAML-manifesten en **`kubectl`** werkt.

## Wanneer gebruik je dit?

- Je beheert een bestaande Kubernetes-omgeving (bijv. k3s, kubeadm, AKS, EKS of GKE) en wilt status, logs en fouten van workloads kunnen uitlezen.
- Je moet kiezen tussen een losse Docker Compose-host en een Kubernetes-cluster bij een infrastructuurontwerp.
- Je wilt begrijpen waarom een applicatie niet direct op een losse Pod draait maar via een Deployment en een Service wordt aangeboden.

## Clusterarchitectuur: Control Plane en Worker Nodes

Een Kubernetes-cluster werkt declaratief: jij beschrijft de **gewenste staat** (*desired state*) in YAML en de Control Plane zorgt continu dat de werkelijkheid daarmee overeenkomt.

| Onderdeel | Locatie | Taak |
|---|---|---|
| **`kube-apiserver`** | Control Plane | Centrale REST-API; alle commando's van `kubectl` en interne componenten lopen hierlangs |
| **`etcd`** | Control Plane | Gedistribueerde key-value database met de volledige clusterconfiguratie en -status (essentieel om te back-uppen!) |
| **`kube-scheduler`** | Control Plane | Kiest een geschikte Worker Node voor nieuwe Pods op basis van CPU, RAM en regels |
| **`kube-controller-manager`** | Control Plane | Bewaakt gewenste staat (bijv. ontbrekende Pods opnieuw aanmaken als een node uitvalt) |
| **`kubelet`** | Worker Node | Agent op elke node die zorgt dat de toegewezen containers daadwerkelijk draaien |
| **`kube-proxy`** | Worker Node | Verzorgt netwerkregels (iptables/IPVS) zodat verkeer naar Services bij de juiste Pods uitkomt |
| **Container runtime** | Worker Node | Draait de containers zelf (meestal `containerd` of `CRI-O`) |

## Kernobjecten in Kubernetes

| Object | Betekenis | Belangrijk kenmerk |
|---|---|---|
| **Namespace** | Logische scheiding binnen één cluster (bijv. `productie`, `acceptatie`, `kube-system`) | Voorkomt naamconflicten en scheidt rechten (RBAC) en quota's |
| **Pod** | Kleinste uitrolbare eenheid; bevat één (of enkele nauw gekoppelde) containers | Vluchtig: bij herstart ontstaat een nieuwe Pod met een **nieuw IP-adres** |
| **ReplicaSet** | Houdt een vast aantal identieke Pods actief | Wordt in de praktijk automatisch beheerd door een Deployment |
| **Deployment** | Beheert stateless Pods via ReplicaSets, inclusief **rolling updates** en **rollbacks** | Standaard manier om webapps en API's uit te rollen |
| **Service** | Stabiel intern IP-adres en DNS-naam voor een dynamische groep Pods | Koppelt aan Pods via **labels** en **selectors** (bijv. `app: intranet-web`) |
| **Ingress** | HTTP/HTTPS-routering op hostnaam/pad met TLS-certificaten naar Services | Vereist een Ingress Controller (zoals NGINX of Traefik); nieuwer alternatief is de Gateway API |
| **ConfigMap / Secret** | Configuratie (`ConfigMap`) en wachtwoorden/sleutels (`Secret`) los van het image | Een `Secret` is standaard slechts base64-gecodeerd; schakel etcd-encryptie en strikte RBAC in |

### De drie bekendste Service-typen

- **`ClusterIP` (standaard):** Alleen bereikbaar binnen het cluster (bijv. via `intranet-web.web-demo.svc.cluster.local`). Ideaal voor databases en interne backends.
- **`NodePort`:** Opent een vaste poort (`30000`-`32767`) op het IP-adres van elke Worker Node. Handig voor labs en tests.
- **`LoadBalancer`:** Vraagt automatisch een externe load balancer aan bij de cloudprovider (of on-premises via een oplossing zoals MetalLB).

## Declaratieve YAML-manifesten

In de praktijk sla je de configuratie op in YAML-bestanden onder versiebeheer (Git). Hieronder staan een `Deployment` en een bijbehorende `Service` voor een interne webserver in namespace `web-demo`.

Bestand `deployment.yaml` (bevat 2 replica's, resourcelimieten en een readiness-probe):

```yaml change
apiVersion: apps/v1
kind: Deployment
metadata:
  name: intranet-web
  namespace: web-demo
spec:
  replicas: 2
  selector:
    matchLabels:
      app: intranet-web
  template:
    metadata:
      labels:
        app: intranet-web
    spec:
      containers:
        - name: nginx
          image: nginx:1.27-alpine
          ports:
            - containerPort: 80
          resources:
            requests:
              cpu: "100m"
              memory: "64Mi"
            limits:
              cpu: "250m"
              memory: "128Mi"
          readinessProbe:
            httpGet:
              path: /
              port: 80
            initialDelaySeconds: 5
            periodSeconds: 10
```

Bestand `service.yaml` (biedt de Pods stabiel aan op poort 80 binnen het cluster):

```yaml change
apiVersion: v1
kind: Service
metadata:
  name: intranet-web
  namespace: web-demo
spec:
  type: ClusterIP
  selector:
    app: intranet-web
  ports:
    - name: http
      port: 80
      targetPort: 80
```

> [!INFO] Let op de koppeling tussen beide bestanden: de `selector` (`app: intranet-web`) in `service.yaml` moet exact overeenkomen met de `labels` onder `spec.template.metadata.labels` in `deployment.yaml`.

## Veelgebruikte `kubectl`-commando's

### Cluster, Pods, Services en logs bekijken (alleen lezen)

Controleer altijd eerst op welk cluster (`context`) je werkt voordat je wijzigingen uitvoert:

```bash safe
kubectl config current-context
kubectl get nodes -o wide
kubectl get namespaces
kubectl get deploy,rs,pods,svc -n web-demo
kubectl describe pod -l app=intranet-web -n web-demo
kubectl logs -l app=intranet-web -n web-demo --tail=50
kubectl get events -n web-demo --sort-by=.metadata.creationTimestamp
```

### Manifesten toepassen, schalen, testen en terugdraaien

```bash change
kubectl create namespace web-demo
kubectl apply -f deployment.yaml
kubectl apply -f service.yaml
kubectl rollout status deployment/intranet-web -n web-demo
kubectl scale deployment intranet-web --replicas=3 -n web-demo
kubectl rollout undo deployment/intranet-web -n web-demo
```

Een interne `ClusterIP`-service tijdelijk vanaf je eigen werkstation testen op `http://localhost:8080`:

```bash safe
kubectl port-forward svc/intranet-web 8080:80 -n web-demo
```

### Resources verwijderen

```bash danger
kubectl delete -f service.yaml
kubectl delete -f deployment.yaml
```

> [!WAARSCHUWING] Verwijder nooit een losse Pod als je de applicatie permanent wilt stoppen: de Deployment maakt binnen seconden automatisch een nieuwe Pod aan. Verwijder of schaal de `Deployment` zelf (bijv. `--replicas=0` of `kubectl delete deployment`).

## Voorbeelduitvoer

Voorbeelduitvoer van `kubectl get nodes` en `kubectl get pods,svc -n web-demo` in een 3-node cluster (`k8s-cp01`, `k8s-wk01`, `k8s-wk02`):

```text output
NAME       STATUS   ROLES           AGE   VERSION
k8s-cp01   Ready    control-plane   42d   v1.31.2
k8s-wk01   Ready    worker          42d   v1.31.2
k8s-wk02   Ready    worker          42d   v1.31.2

NAME                                READY   STATUS    RESTARTS   AGE
pod/intranet-web-6d9f4c8b7f-4k2lm   1/1     Running   0          3m12s
pod/intranet-web-6d9f4c8b7f-9x7qp   1/1     Running   0          3m12s

NAME                   TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)   AGE
service/intranet-web   ClusterIP   10.96.142.18    <none>        80/TCP    3m10s
```

## Veelvoorkomende fouten en statussen

- **`ImagePullBackOff` / `ErrImagePull`:** Kubernetes kan het opgegeven containerimage niet ophalen. Controleer op tikfouten in imagenaam/tag en of een `imagePullSecret` voor de privé-registry is gekoppeld (`kubectl describe pod <naam>`).
- **`CrashLoopBackOff`:** De container start, maar het proces crasht direct en Kubernetes blijft herstarten. Bekijk de logs van de vorige crash met `kubectl logs <pod> -n web-demo --previous`.
- **`Pending`:** De scheduler vindt geen Worker Node met voldoende vrije CPU/RAM, of een PersistentVolumeClaim (PVC) wacht op opslag. Kijk onderaan bij `Events` in `kubectl describe pod <naam>`.
- **`OOMKilled` (exitcode 137):** De container overschreed zijn `limits.memory`. Onderzoek of er een geheugenlek is of verhoog de limiet gericht.
- **Service is onbereikbaar (lege Endpoints):** De `selector` van de Service komt niet overeen met de `labels` van de Pods, of de `readinessProbe` faalt waardoor Pods uit het verkeer worden gehouden. Controleer `kubectl get endpoints intranet-web -n web-demo`.
- **Verkeerde context of namespace:** Een commando op de verkeerde context kan een productiecluster raken. Controleer altijd `kubectl config current-context` en geef `-n <namespace>` expliciet mee.

## Controle achteraf

```bash safe
kubectl get deploy,pods,svc,endpoints -n web-demo
kubectl rollout status deployment/intranet-web -n web-demo
```

1. Controleer dat alle Pods op `Running` staan en `READY 1/1` tonen (geen toenemend aantal `RESTARTS`).
2. Controleer dat `kubectl get endpoints intranet-web -n web-demo` de IP-adressen van alle actieve Pods toont.
3. Test via `kubectl port-forward` en `curl -I http://localhost:8080` dat de applicatie HTTP `200 OK` teruggeeft.

---
id: raid-niveaus-0-1-5-6-10-vergelijking
title: RAID-niveaus vergelijken: RAID 0, 1, 5, 6 en 10 in de praktijk
category: virtualisatie
subcategory: Opslag
description: Vergelijking van RAID 0, 1, 5, 6 en 10 op fouttolerantie, netto capaciteit, write penalty, rebuild-risico, en het verschil tussen hardware-RAID en software-RAID/ZFS.
kind: reference
platform: Platformonafhankelijk (Hardware-RAID, Linux mdadm, ZFS, Windows Storage Spaces)
version: Algemene opslagstandaarden (SNIA RAID-niveaus)
difficulty: gemiddeld
tech: [RAID, Opslag, Storage, Hardware-RAID, Software-RAID]
tags: [raid, raid 0, raid 1, raid 5, raid 6, raid 10, raid10, striping, mirroring, pariteit, parity, fouttolerantie, redundantie, rebuild, ure, write hole, hot spare, opslagcapaciteit, capaciteit berekenen, iops, hardware raid, software raid, zfs, storage]
wp: [P2-K1-W1, B1-K2-W1, B1-K2-W2]
related: [capaciteitsplanning, linux-mdadm-software-raid, iscsi-nas-san-concepten, backup-herstelprocedure, windows-server-storage-spaces-dedup, ha-dr-p2v-v2v-concept]
rights: Geen speciale rechten voor ontwerp; beheerder voor RAID-controller of OS-statuscommando's
status: general
errorcodes: [Degraded, Foreign Configuration, Predictive Failure, Rebuild Failed]
source: SNIA Dictionary - RAID Definitions | https://www.snia.org/education/online-dictionary | general | niet live gecontroleerd (2026-12)
source: Linux RAID Wiki (mdadm) | https://raid.wiki.kernel.org/ | general | niet live gecontroleerd (2026-12)
---
## Doel

**RAID** (*Redundant Array of Independent Disks*) combineert meerdere fysieke schijven (HDD of SSD) tot één logisch volume om **beschikbaarheid (redundantie)**, **prestaties** of beide te verbeteren. Een verkeerde RAID-keuze leidt bij grote schijven of zware VM-workloads tot trage schrijfprestaties of zelfs volledig dataverlies tijdens een rebuild. Dit artikel vergelijkt **RAID 0, 1, 5, 6 en 10** en helpt bij het maken van een onderbouwde keuze.

## Wanneer gebruik je dit?

- Je ontwerpt de schijfindeling voor een nieuwe hypervisor-host, fileserver, NAS of databaseserver.
- Je moet de netto bruikbare opslagcapaciteit berekenen in een offerte of capaciteitsplan.
- Je wilt beoordelen of een bestaande RAID 5-array veilig is bij schijven van 8 TB of groter, of wanneer je beter voor RAID 6 of RAID 10 kiest.

## De drie bouwstenen van RAID

- **Striping:** Data wordt in blokken (*stripes*) verdeeld over meerdere schijven tegelijk. Dit verhoogt de lees- en schrijfsnelheid, maar biedt op zichzelf **geen redundantie**.
- **Mirroring:** Elke schrijfoperatie wordt identiek naar twee (of meer) schijven geschreven. Hoge veiligheid en snelle rebuild, maar kost 50% van de ruwe capaciteit.
- **Pariteit (parity):** Extra herstelgegevens (berekend uit de datablokken) worden verspreid over de schijven opgeslagen. Als een schijf uitvalt, wordt de ontbrekende data herberekend uit de overige schijven en pariteit.

## Vergelijking van RAID 0, 1, 5, 6 en 10

In onderstaande tabel staat `N` voor het totaal aantal gelijke schijven en `S` voor de grootte per schijf.

| RAID-niveau | Techniek | Min. schijven | Netto capaciteit | Max. schijfuitval | Write penalty (random write) | Rebuild-snelheid | Typische toepassing |
|---|---|---|---|---|---|---|---|
| **RAID 0** | Striping | 2 | `N × S` (100%) | **0** (1 defect = alles weg) | 1× (snelst) | N.v.t. | Tijdelijke scratch/cache-data; **nooit** voor productie |
| **RAID 1** | Mirroring | 2 | `S` (50% bij 2 schijven) | 1 (bij 2 schijven) | 2× | Snel (kopie) | OS-schijven van hypervisor of server (2× SSD) |
| **RAID 5** | Striping + enkele pariteit | 3 | `(N - 1) × S` | **1** | 4× (lezen + berekenen + schrijven) | Traag (hoge belasting) | Kleine SSD-arrays met vooral leesverkeer; **afgeraden** bij grote HDD's |
| **RAID 6** | Striping + dubbele pariteit | 4 | `(N - 2) × S` | **2** willekeurige schijven | 6× (zwaarst) | Traag, maar veilig bij 2e fout | NAS, fileserver, back-upserver, arrays met grote schijven (≥ 4 TB) |
| **RAID 10 (1+0)** | Stripe over mirrors | 4 (even aantal) | `(N / 2) × S` (50%) | 1 per mirrorpaar (max `N / 2` in gunstigste geval) | 2× (snel) | Zeer snel (alleen mirror-kopie) | Drukke VM-datastores, SQL-databases, veel random I/O |

> [!GEVAAR] **RAID is geen back-up.** RAID vangt uitsluitend fysieke schijfuitval op. Als een beheerder per ongeluk een map wist, een database corrupt raakt of ransomware bestanden versleutelt, wordt dat direct naar alle schijven in de RAID-array geschreven.

## Rekenvoorbeelden netto capaciteit (TB versus TiB)

Fabrikanten geven schijven op in decimale **terabytes (TB = 10^12 bytes)**, terwijl besturingssystemen vaak rekenen in binaire **tebibytes (TiB = 2^40 bytes)**. De omrekenfactor is ongeveer `× 0,909` (een 4 TB-schijf is circa `3,64 TiB`). Gebruik je ongelijke schijven in klassieke RAID, dan bepaalt de **kleinste schijf** de bruikbare grootte per schijf.

### Voorbeeld 1: 4 schijven van 4 TB (16 TB ruw)

- **RAID 10:** `(4 / 2) × 4 TB = 8 TB` ruw bruikbaar → circa `7,27 TiB` in het OS.
- **RAID 5:** `(4 - 1) × 4 TB = 12 TB` ruw bruikbaar → circa `10,91 TiB` in het OS.
- **RAID 6:** `(4 - 2) × 4 TB = 8 TB` ruw bruikbaar → circa `7,27 TiB` in het OS (evenveel ruimte als RAID 10, maar overleeft **elke** combinatie van 2 defecte schijven, tegen lagere schrijfsnelheid).

### Voorbeeld 2: 6 schijven van 8 TB in een back-upserver (48 TB ruw)

- **RAID 6:** `(6 - 2) × 8 TB = 32 TB` ruw bruikbaar → circa `29,10 TiB` in het OS.
- **RAID 10:** `(6 / 2) × 8 TB = 24 TB` ruw bruikbaar → circa `21,83 TiB` in het OS.

## Waarom RAID 5 riskant is bij grote schijven

Als één schijf in een RAID 5-array uitvalt, raakt de array **degraded**. Tijdens de **rebuild** (heropbouw op de vervangende schijf) moet elke overgebleven schijf van begin tot eind volledig worden uitgelezen.
1. Bij moderne HDD's van 8 tot 18 TB duurt een rebuild vaak **vele uren tot dagen**.
2. Alle schijven zijn meestal even oud (uit dezelfde batch) en worden tijdens de rebuild zwaar belast, waardoor de kans op een tweede schijfuitval sterk stijgt.
3. Daarnaast bestaat de kans op een **URE (Unrecoverable Read Error)**: een onleesbare sector op een van de overgebleven schijven. In RAID 5 breekt de rebuild dan af of ontstaat dataverlies; in **RAID 6** vangt de tweede pariteit dit probleem op.

**Praktijkadvies:** gebruik voor grote capaciteit en sequentiële workloads (NAS/back-up) **RAID 6**, en voor hoge IOPS en veel random writes (VM's/databases) **RAID 10**.

## Hardware-RAID versus Software-RAID en moderne alternatieven

| Aspect | Hardware-RAID (bijv. PERC, Smart Array) | Software-RAID / Copy-on-Write (`mdadm`, ZFS, Storage Spaces) |
|---|---|---|
| Verwerking | Eigen RAID-processor op insteekkaart | Host-CPU (op moderne servers vrijwel verwaarloosbare overhead) |
| Cache en write hole | Eigen RAM-cache met batterij/supercapacitor (**BBU/FBWC**) voorkomt corruptie bij stroomuitval | ZFS gebruikt Copy-on-Write (geen klassieke write hole); `mdadm` gebruikt bitmap/journal |
| Uitwisselbaarheid | Bij defecte controller vaak exact zelfde merk/serie controller nodig | Schijven zijn direct op andere Linux/Windows-hardware te importeren |
| Integriteitscontrole | Alleen op schijfniveau (beperkte bescherming tegen bitrot) | ZFS (RAID-Z1/Z2/mirror) controleert elk blok met checksums tegen stille corruptie |

> [!WAARSCHUWING] Zet **ZFS**, **Ceph**, **VMware vSAN** of **Storage Spaces Direct** nooit bovenop een hardware-RAID-volume. Deze softwarematige opslaglagen moeten directe toegang hebben tot de afzonderlijke schijven via een **HBA in IT-mode (JBOD/pass-through)** om schijffouten, checksums en SMART-status correct af te handelen.

## Hot spare en status controleren in de praktijk

Een **hot spare** is een extra, ingebouwde reserveschijf die niets doet totdat een actieve schijf uitvalt; de controller start dan direct automatisch de rebuild zonder te wachten op een monteur.

RAID-status uitlezen (alleen lezen) op Linux (`mdadm` of `ZFS`) en Windows Server (`Storage Spaces`):

```bash safe
cat /proc/mdstat
```

```bash safe admin
zpool status
```

```powershell safe admin
Get-VirtualDisk | Select-Object FriendlyName, ResiliencySettingName, OperationalStatus, HealthStatus, Size
Get-PhysicalDisk | Select-Object DeviceId, FriendlyName, MediaType, OperationalStatus, HealthStatus
```

## Voorbeelduitvoer

Voorbeeld van een gezonde (`[UU]`) en een gedegradeerde (`[U_]`) Linux `mdadm`-array in `/proc/mdstat`, gevolgd door een `zpool status` met een defecte schijf in een RAIDZ2-pool:

```text output
Personalities : [raid1] [raid6] [raid5] [raid4]
md0 : active raid1 sda1[0] sdb1[1]
      1047552 blocks super 1.2 [2/2] [UU]

md1 : active raid10 sdc[0] sdd[1] sde[2] sdf[3](F)
      3906762752 blocks super 1.2 512K chunks 2 near-copies [4/3] [UUU_]
```

```text output
  pool: tank-vm
 state: DEGRADED
status: One or more devices could not be opened. Sufficient replicas exist for
        the pool to continue functioning in a degraded state.
config:

        NAME        STATE     READ WRITE CKSUM
        tank-vm     DEGRADED     0     0     0
          raidz2-0  DEGRADED     0     0     0
            sda     ONLINE       0     0     0
            sdb     ONLINE       0     0     0
            sdc     ONLINE       0     0     0
            sdd     FAULTED      0     0     0
            sde     ONLINE       0     0     0
            sdf     ONLINE       0     0     0
```

## Veelvoorkomende fouten

- **Geen monitoring of alerting op de RAID-status:** Een enkele schijf valt ongemerkt uit en de server draait maandenlang `Degraded` door. Zodra maanden later de tweede schijf sterft, is alle data verloren. Stel altijd e-mail/SNMP-alerts in via iDRAC/iLO, `mdadm --monitor` of ZFS `zed`.
- **Write-back cache inschakelen zonder werkende BBU/FBWC:** Als de stroom uitvalt terwijl data nog in het vluchtige cachegeheugen van de controller zit, raakt het bestandssysteem corrupt. Gebruik write-back uitsluitend met een gezonde batterij/capacitor en UPS.
- **Verkeerde fysieke schijf trekken bij vervanging:** Noteer altijd eerst het serienummer en laat het identificatielampje (locator LED) van het defecte schijfslot knipperen voordat je een schijf uit het rack trekt.
- **RAID 0 gebruiken voor productiedata "omdat het sneller is":** Eén defecte schijf betekent onmiddellijk 100% dataverlies.
- **Vergeten dat RAID 10 wel kapot gaat als beide schijven van hetzelfde mirrorpaar uitvallen:** RAID 10 overleeft gegarandeerd 1 defecte schijf, maar slechts bij gunstige verdeling meerdere defecte schijven. Vervang een defecte schijf daarom altijd zo snel mogelijk.

## Controle achteraf

1. Controleer dat de RAID-status `Optimal`, `Clean` of `ONLINE` is en dat alle schijven gezond zijn (SMART zonder reallocated/pending sectors).
2. Verifieer dat de gerapporteerde netto capaciteit in TiB overeenkomt met het ontwerp en dat een eventuele hot spare zichtbaar is.
3. Controleer dat monitoring/alerting bij schijfuitval daadwerkelijk meldingen verstuurt (test-alert vanuit iDRAC/iLO, `mdadm` of monitoringtool).
4. Bevestig dat er naast RAID een onafhankelijke **3-2-1 back-up** draait voor de data op het volume.
