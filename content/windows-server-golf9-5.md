---
id: wsrv-hyperv-nested-virtualization
title: Nested Virtualization inschakelen en configureren op Hyper-V voor testlabs
category: windows-server
subcategory: Hyper-V
description: Schakel Nested Virtualization in op een Hyper-V gast-VM om een volledige Hyper-V-testomgeving of labcluster binnen een enkele fysieke host te draaien.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Hyper-V, PowerShell, Virtualisatie]
tags: [nested virtualization, hyper-v, set-vmprocessor, exposevirtualizationextensions, mac address spoofing, testlab, virtualisatie, powershell, vswitch]
wp: [P2-K1-W1, B1-K2-W1]
related: [wsrv-hyperv-dynamic-memory-numa, wsrv-hyperv-vhdx-compact-resize-merge, windows-server-hyper-v-set-qos-netwerk]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Nested Virtualization draai je Hyper-V binnen een Hyper-V virtuele machine. Hierdoor bouw je op een enkele fysieke server (L0-host) meerdere virtuele Hyper-V-hosts (L1-VM's) waarin weer gast-VM's (L2-VM's) of Failover Clusters draaien. Dit is ideaal voor testlabs, toetsomgevingen en het veilig testen van updates of migraties zonder extra fysieke hardware.

Nested Virtualization vereist een fysieke Intel-processor met VT-x en EPT of een AMD-processor met AMD-V (EPYC/Ryzen op Windows Server 2022/2025). Op de L1-VM moeten specifieke processor- en netwerkinstellingen worden aangepast voordat de Hyper-V-rol in het gastbesturingssysteem kan worden geïnstalleerd.

| Instelling | Cmdlet / Parameter | Vereiste waarde | Reden |
| --- | --- | --- | --- |
| Hardware-virtualisatie doorgeven | `Set-VMProcessor -ExposeVirtualizationExtensions` | `$true` | Geeft VT-x/AMD-V door aan de L1-VM |
| Dynamic Memory | `Set-VMMemory -DynamicMemoryEnabled` | `$false` | Voorkomt instabiliteit bij geneste hypervisors |
| MAC Address Spoofing | `Set-VMNetworkAdapter -MacAddressSpoofing` | `On` | Nodig zodat L2-VM's netwerkverkeer kunnen sturen |
| VM-configuratieversie | `Get-VM` (`Version`) | `8.0` of hoger (`9.3+` voor AMD) | Ondersteuning voor geneste virtualisatie-extensies |

Houd er rekening mee dat functies zoals runtime memory resize, opslaan/herstellen van VM-status (Saved State) en Live Migration op de L0-host beperkt zijn of uitvallen zodra `ExposeVirtualizationExtensions` actief is op een L1-VM.

## Stappenplan

Controleer eerst op de fysieke L0-host de huidige status, configuratieversie en processorinstellingen van de beoogde L1-VM.

```powershell safe
Get-VM -Name "LAB-HV01" | Select-Object Name, State, Version, DynamicMemoryEnabled
Get-VMProcessor -VMName "LAB-HV01" | Select-Object VMName, Count, ExposeVirtualizationExtensions
Get-VMNetworkAdapter -VMName "LAB-HV01" | Select-Object Name, SwitchName, MacAddressSpoofing
```

Zet de L1-VM volledig uit (`Off`), schakel Nested Virtualization in, schakel Dynamic Memory uit met voldoende vast geheugen (minimaal 8 GB voor een labhost) en activeer MAC Address Spoofing op de virtuele netwerkadapter.

```powershell change admin
Stop-VM -Name "LAB-HV01" -Force

Set-VMProcessor -VMName "LAB-HV01" -Count 4 -ExposeVirtualizationExtensions $true
Set-VMMemory -VMName "LAB-HV01" -DynamicMemoryEnabled $false -StartupBytes 8GB
Set-VMNetworkAdapter -VMName "LAB-HV01" -MacAddressSpoofing On

Start-VM -Name "LAB-HV01"
```

Log daarna in op de L1-VM (`LAB-HV01`) en installeer de Hyper-V-rol inclusief beheertools. De L1-VM start automatisch opnieuw op om de geneste hypervisor te activeren.

```powershell change admin
Install-WindowsFeature -Name Hyper-V -IncludeManagementTools -Restart
```

Als de L0-host zich in een netwerk bevindt waar MAC Address Spoofing niet is toegestaan op de fysieke switch, maak dan op de L1-VM een interne vSwitch met `New-NetNat` zodat L2-VM's via NAT naar buiten kunnen communiceren.

## Voorbeeld

Onderstaande voorbeelduitvoer op testserver `SRV-HV01.contoso.local` toont de configuratie van L1-VM `LAB-HV01` en de verificatie van de virtualisatie-extensies.

```text output
PS C:\> Set-VMProcessor -VMName "LAB-HV01" -Count 4 -ExposeVirtualizationExtensions $true
PS C:\> Set-VMNetworkAdapter -VMName "LAB-HV01" -MacAddressSpoofing On
PS C:\> Get-VMProcessor -VMName "LAB-HV01" | Select-Object VMName, Count, ExposeVirtualizationExtensions

VMName   Count ExposeVirtualizationExtensions
------   ----- ------------------------------
LAB-HV01     4                           True

PS C:\> Get-VMNetworkAdapter -VMName "LAB-HV01" | Select-Object VMName, SwitchName, MacAddressSpoofing

VMName   SwitchName   MacAddressSpoofing
------   ----------   ------------------
LAB-HV01 vSwitch-Lab                  On
```

## Veelvoorkomende fouten

- **Foutmelding bij `Set-VMProcessor` dat de VM nog draait:** De eigenschap `ExposeVirtualizationExtensions` kan uitsluitend worden gewijzigd wanneer de VM de status `Off` heeft (niet `Saved` of `Paused`).
- **L2-VM's krijgen geen DHCP-adres of hebben geen netwerk:** MAC Address Spoofing staat nog op `Off` op de vNIC van de L1-VM op de L0-host, waardoor pakketten met het MAC-adres van de L2-VM worden gedropt.
- **L1-VM start niet op of Hyper-V-installatie faalt met ontbrekende CPU-functies:** Controleer of de VM-configuratieversie hoog genoeg is (gebruik eventueel `Update-VMVersion`) en of op AMD-hosts Windows Server 2022 of nieuwer met configuratieversie 9.3+ wordt gebruikt.
- **Onvoldoende RAM of geheugenfouten bij starten van L2-VM's:** Dynamic Memory staat nog actief op de L1-VM of er is te weinig statisch geheugen toegewezen. Wijs vast geheugen toe aan de L1-VM.
- **L0-host overbelasten:** Meerdere L1-labs met veel statisch geheugen brengen de fysieke host in geheugennood. Houd minimaal 4 GB vrij voor de L0-host en documenteer de toegewezen geheugen- en netwerkinstellingen zodat het lab reproduceerbaar blijft.

## Controle achteraf

Controleer op de L0-host de VM-instellingen en voer binnen de L1-VM `systeminfo` of `Get-WindowsFeature` uit om te bevestigen dat de hypervisor actief is.

```powershell safe
# Op de fysieke L0-host
Get-VMProcessor -VMName "LAB-HV01" | Select-Object VMName, ExposeVirtualizationExtensions
Get-VMMemory -VMName "LAB-HV01" | Select-Object VMName, DynamicMemoryEnabled, Startup

# Binnen de L1-VM (LAB-HV01)
Get-WindowsFeature -Name Hyper-V | Select-Object Name, InstallState
Get-Service -Name vmms | Select-Object Name, Status, StartType
```

Controleer in de uitvoer dat `ExposeVirtualizationExtensions` op `True` staat, `DynamicMemoryEnabled` op `False` en dat binnen de L1-VM de Hyper-V-rol de status `Installed` heeft en de service `vmms` draait (`Running`).
---
id: wsrv-hyperv-dynamic-memory-numa
title: Hyper-V Dynamic Memory en vNUMA-topologie afstemmen voor serverworkloads
category: windows-server
subcategory: Hyper-V
description: Stem Dynamic Memory en virtuele NUMA-topologie op Hyper-V correct af voor zowel hoge VM-dichtheid als geheugenintensieve serverworkloads.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Hyper-V, PowerShell, Performance]
tags: [hyper-v, dynamic memory, vnuma, numa spanning, set-vmmemory, set-vmprocessor, performance, sql server, geheugenbeheer]
wp: [P2-K1-W1, P2-K2-W1]
related: [wsrv-hyperv-nested-virtualization, wsrv-hyperv-vhdx-compact-resize-merge, windows-server-hyper-v-set-qos-netwerk]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op fysieke Hyper-V-hosts met meerdere processorsockets bepaalt de Non-Uniform Memory Access (NUMA)-architectuur welke geheugenbanken lokaal bij welke CPU-cores horen. Wanneer een virtuele machine een correcte virtuele NUMA-topologie (vNUMA) krijgt gepresenteerd, kunnen workloads zoals SQL Server en Exchange geheugen lokaal benaderen met aanzienlijk lagere latency.

Dynamic Memory biedt daarentegen een hogere VM-dichtheid door ongebruikt RAM automatisch tussen VM's te herverdelen. Een cruciale ontwerpkeuze is dat Hyper-V **vNUMA uitschakelt zodra Dynamic Memory op een VM is ingeschakeld**; de gast-VM ziet dan altijd slechts een enkele vNUMA-node. Voor zware database- en applicatieservers kies je daarom statisch geheugen met vNUMA, terwijl Dynamic Memory geschikt is voor lichtere infrastructuur-VM's.

| Parameter / Instelling | Aanbevolen bij kleine/lichte VM's | Aanbevolen bij grote workloads (SQL/ERP) | Effect |
| --- | --- | --- | --- |
| `DynamicMemoryEnabled` | `$true` | `$false` | Schakelt RAM-ballooning in of uit |
| `vNUMA` (`MaximumCountPerNumaNode`) | Niet actief (1 node) | Afgestemd op fysieke NUMA-node | Houdt CPU- en RAM-toegang lokaal |
| `MemoryBuffer` | `20` (%) | N.v.t. | Extra geheugenmarge boven actueel verbruik |
| `NumaSpanningEnabled` (Host) | `$true` (standaard) | `$false` bij strikte isolatie | Staat toe of verbiedt dat een VM over NUMA-nodes spant |

Controleer altijd eerst de fysieke NUMA-topologie van de Hyper-V-host voordat je het aantal vCPU's en de RAM-toewijzing van een zware VM bepaalt.

## Stappenplan

Inventariseer eerst de fysieke NUMA-nodes en het beschikbare geheugen per node op de Hyper-V-host.

```powershell safe
Get-VMHostNumaNode | Select-Object NodeId, ProcessorsAvailability, MemoryAvailable, MemoryTotal
Get-VMHost | Select-Object ComputerName, LogicalProcessorCount, MemoryCapacity, NumaSpanningEnabled
```

Configureer voor een lichte infrastructuur-VM (zoals een management- of fileserver) Dynamic Memory met een veilig start-, minimum- en maximumgeheugen.

```powershell change admin
Set-VMMemory -VMName "SRV-UTIL01" `
    -DynamicMemoryEnabled $true `
    -StartupBytes 4GB `
    -MinimumBytes 2GB `
    -MaximumBytes 8GB `
    -Buffer 20 `
    -Priority 50
```

Configureer voor een geheugenintensieve workload (zoals `SRV-SQL01`) statisch geheugen en stem de vNUMA-grenzen af op de fysieke NUMA-node (in dit voorbeeld een host met 16 logische processors en 64 GB RAM per fysieke NUMA-node). De VM moet hiervoor uitgeschakeld zijn (`Off`).

```powershell change admin
Stop-VM -Name "SRV-SQL01"

Set-VMMemory -VMName "SRV-SQL01" `
    -DynamicMemoryEnabled $false `
    -StartupBytes 48GB

Set-VMProcessor -VMName "SRV-SQL01" `
    -Count 8 `
    -MaximumCountPerNumaNode 8 `
    -MaximumCountPerNumaSocket 1

Start-VM -Name "SRV-SQL01"
```

Schakel `NumaSpanningEnabled` op de host alleen uit (`Set-VMHost -NumaSpanningEnabled $false`) als je strikte NUMA-lokaliteit wilt afdwingen en accepteert dat een VM niet start wanneer er op een enkele fysieke node niet genoeg vrij RAM is.

## Voorbeeld

Onderstaande uitvoer op testserver `SRV-HV01.contoso.local` toont een dual-socket host met twee fysieke NUMA-nodes en de bijbehorende vNUMA-instellingen van `SRV-SQL01`.

```text output
PS C:\> Get-VMHostNumaNode | Select-Object NodeId, MemoryTotal, MemoryAvailable

NodeId MemoryTotal MemoryAvailable
------ ----------- ---------------
     0       65536           58120
     1       65536           61440

PS C:\> Get-VMProcessor -VMName "SRV-SQL01" | Select-Object VMName, Count, MaximumCountPerNumaNode, MaximumCountPerNumaSocket

VMName    Count MaximumCountPerNumaNode MaximumCountPerNumaSocket
------    ----- ----------------------- -------------------------
SRV-SQL01     8                       8                         1

PS C:\> Get-VMMemory -VMName "SRV-SQL01" | Select-Object VMName, DynamicMemoryEnabled, Startup

VMName    DynamicMemoryEnabled     Startup
------    --------------------     -------
SRV-SQL01                False 51539607552
```

## Veelvoorkomende fouten

- **Dynamic Memory aanzetten op een SQL- of Active Directory-server:** Hierdoor verdwijnt vNUMA en kan SQL Server geheugen blijven claimen tot het maximum, terwijl ballooning prestatiepieken of paging veroorzaakt.
- **VM start niet na uitschakelen van NUMA Spanning:** Als `NumaSpanningEnabled` op `$false` staat en een VM meer RAM vraagt dan vrij is binnen een enkele fysieke NUMA-node, weigert Hyper-V de VM te starten.
- **Te laag `MinimumBytes` bij Dynamic Memory:** Als `MinimumBytes` lager staat dan wat het gast-OS nodig heeft voor de kernel en basisservices, treedt overmatige swapping op in de gast-VM.
- **vNUMA-topologie niet opnieuw afgestemd na hardware-migratie:** Wanneer een VM is verplaatst naar een host met kleinere NUMA-nodes, blijven oude vNUMA-grenzen behouden tot je ze handmatig aanpast of op `Use Hardware Topology` reset.

## Controle achteraf

Controleer de actuele geheugendruk, toegewezen RAM en NUMA-status van draaiende VM's met onderstaande read-only commando's.

```powershell safe
Get-VM | Select-Object Name, State, DynamicMemoryEnabled,
    @{Name='AssignedMB';Expression={[math]::Round($_.MemoryAssigned / 1MB)}},
    @{Name='DemandMB';Expression={[math]::Round($_.MemoryDemand / 1MB)}},
    MemoryStatus

Get-VMProcessor -VMName "SRV-SQL01" | Select-Object VMName, Count, MaximumCountPerNumaNode, MaximumCountPerNumaSocket
```

Controleer dat `MemoryStatus` voor alle productie-VM's `OK` is (niet `Low` of `Warning`) en dat voor zware VM's `DynamicMemoryEnabled` op `False` staat met passende vNUMA-grenzen.
---
id: wsrv-hyperv-vhdx-compact-resize-merge
title: VHDX-schijven vergroten, verkleinen, comprimeren en checkpoints samenvoegen
category: windows-server
subcategory: Hyper-V
description: Beheer de schijfruimte van Hyper-V VHDX-bestanden door virtuele schijven veilig te vergroten, verkleinen, comprimeren en avhdx-bestanden samen te voegen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Hyper-V, PowerShell, Storage]
tags: [vhdx, avhdx, optimize-vhd, resize-vhd, merge-vhd, hyper-v, storage, checkpoints, schijfruimte, powershell]
wp: [B1-K2-W1, P2-K2-W1]
related: [wsrv-hyperv-production-checkpoints, wsrv-hyperv-dynamic-memory-numa, windows-server-hyperv-cluster-shared-volumes-csv-beheer]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dynamisch groeiende VHDX-bestanden nemen op de Hyper-V-host alleen ruimte in voor daadwerkelijk geschreven datablokken, maar krimpen niet automatisch wanneer je bestanden binnen het gastbesturingssysteem verwijdert. Daarnaast kunnen achtergebleven checkpoint-bestanden (`.avhdx`) ongemerkt een volume vullen.

Met de Hyper-V PowerShell-cmdlets `Resize-VHD`, `Optimize-VHD` en `Merge-VHD` beheer je de capaciteit en het daadwerkelijke schijfgebruik van virtuele schijven gecontroleerd. Online vergroten is bij SCSI-schijven op Generation 2 VM's vaak zonder downtime mogelijk, terwijl comprimeren en handmatig samenvoegen offline plaatsvinden.

| Bewerking | Cmdlet | VM-status vereist | Belangrijke voorwaarde |
| --- | --- | --- | --- |
| VHDX vergroten | `Resize-VHD` | Online (SCSI) of Offline | Daarna partitie in gast-OS uitbreiden |
| VHDX verkleinen | `Resize-VHD` | Offline of Online (SCSI) | Eerst partitie in gast-OS verkleinen |
| VHDX comprimeren | `Optimize-VHD -Mode Full` | Offline (ontkoppeld of read-only) | Vrije blokken worden fysiek vrijgegeven |
| Losse `.avhdx` samenvoegen | `Merge-VHD` | Offline | Alleen voor losse differencing disks zonder actief checkpoint |

Verwijder reguliere checkpoints altijd via `Remove-VMSnapshot` in Hyper-V, zodat Hyper-V de merge veilig zelf orkestreert. Gebruik `Merge-VHD` uitsluitend bij verweesde `.avhdx`-bestanden of offline herstelacties.

## Stappenplan

Controleer eerst de huidige grootte, fysieke bestandsgrootte, het schijftype en eventuele parent-relaties (`.avhdx`-keten) van de virtuele schijf.

```powershell safe
Get-VHD -Path "D:\Hyper-V\Virtual Hard Disks\SRV-FS01-Data.vhdx" |
    Select-Object Path, VhdFormat, VhdType,
        @{Name='FileSizeGB';Expression={[math]::Round($_.FileSize / 1GB, 2)}},
        @{Name='SizeGB';Expression={[math]::Round($_.Size / 1GB, 2)}},
        ParentPath
```

Om een VHDX te vergroten (bijvoorbeeld van 200 GB naar 300 GB) voer je `Resize-VHD` uit op de host en breid je vervolgens binnen de gast-VM de partitie uit.

```powershell change admin
# Op de Hyper-V-host
Resize-VHD -Path "D:\Hyper-V\Virtual Hard Disks\SRV-FS01-Data.vhdx" -SizeBytes 300GB

# Binnen de gast-VM (voorbeeld voor schijfletter E)
$maxGrootte = (Get-PartitionSupportedSize -DriveLetter E).SizeMax
Resize-Partition -DriveLetter E -Size $maxGrootte
```

Om een dynamische VHDX te comprimeren en vrijgekomen NTFS-ruimte terug te winnen op de host, stop je de VM, koppel je de VHDX read-only aan zodat `Optimize-VHD` NTFS-blokken herkent, en voer je een volledige optimalisatie uit.

```powershell change admin
Stop-VM -Name "SRV-FS01"

$vhdPad = "D:\Hyper-V\Virtual Hard Disks\SRV-FS01-Data.vhdx"
Mount-VHD -Path $vhdPad -ReadOnly
Optimize-VHD -Path $vhdPad -Mode Full
Dismount-VHD -Path $vhdPad

Start-VM -Name "SRV-FS01"
```

Wanneer een verweesde `.avhdx` offline handmatig moet worden samengevoegd met de bovenliggende `.vhdx`, controleer je eerst de `ParentPath` en voer je daarna `Merge-VHD` uit (maak vooraf altijd een kopie).

```powershell danger admin
Merge-VHD -Path "D:\Hyper-V\Virtual Hard Disks\SRV-FS01-Data_A1B2C3D4.avhdx" `
    -DestinationPath "D:\Hyper-V\Virtual Hard Disks\SRV-FS01-Data.vhdx"
```

## Voorbeeld

Onderstaande voorbeelduitvoer op testserver `SRV-HV01.contoso.local` laat zien hoe een dynamische schijf van 142,80 GB fysiek verbruik wordt gecomprimeerd naar 64,15 GB na het verwijderen van oude logbestanden in de gast-VM.

```text output
PS C:\> Get-VHD -Path "D:\Hyper-V\Virtual Hard Disks\SRV-FS01-Data.vhdx" | Select-Object VhdType, @{N='FileSizeGB';E={[math]::Round($_.FileSize/1GB,2)}}, @{N='SizeGB';E={[math]::Round($_.Size/1GB,2)}}

VhdType FileSizeGB SizeGB
------- ---------- ------
Dynamic     142.80 300.00

PS C:\> Mount-VHD -Path "D:\Hyper-V\Virtual Hard Disks\SRV-FS01-Data.vhdx" -ReadOnly
PS C:\> Optimize-VHD -Path "D:\Hyper-V\Virtual Hard Disks\SRV-FS01-Data.vhdx" -Mode Full
PS C:\> Dismount-VHD -Path "D:\Hyper-V\Virtual Hard Disks\SRV-FS01-Data.vhdx"
PS C:\> Get-VHD -Path "D:\Hyper-V\Virtual Hard Disks\SRV-FS01-Data.vhdx" | Select-Object VhdType, @{N='FileSizeGB';E={[math]::Round($_.FileSize/1GB,2)}}, @{N='SizeGB';E={[math]::Round($_.Size/1GB,2)}}

VhdType FileSizeGB SizeGB
------- ---------- ------
Dynamic      64.15 300.00
```

## Veelvoorkomende fouten

- **`Resize-VHD` weigert te verkleinen:** Een VHDX kan niet kleiner worden gemaakt dan de minimale grootte (`MinimumSize`) van de partities erin. Verklein eerst het volume binnen de gast-VM met `Resize-Partition`.
- **`Optimize-VHD` wint nauwelijks ruimte terug:** Zonder `Mount-VHD -ReadOnly` (of zonder vooraf `Optimize-Volume -DriveLetter E -ReTrim` in de gast-VM) kan Hyper-V verwijderde NTFS-blokken niet altijd als leeg herkennen.
- **VHDX aanpassen terwijl er nog checkpoints bestaan:** `Resize-VHD` werkt niet op een basis-VHDX met actieve checkpoints. Verwijder eerst de checkpoints met `Remove-VMSnapshot` en wacht tot de samenvoeging klaar is.
- **Handmatig verwijderen van een `.avhdx`-bestand in Verkenner:** Dit vernietigt alle wijzigingen sinds het checkpoint en maakt de VM onbruikbaar. Gebruik altijd `Remove-VMSnapshot` of (alleen offline) `Merge-VHD`.

## Controle achteraf

Verifieer na de bewerking de integriteit, nieuwe grootte en de schijfkoppeling van de VM.

```powershell safe
Test-VHD -Path "D:\Hyper-V\Virtual Hard Disks\SRV-FS01-Data.vhdx"
Get-VHD -Path "D:\Hyper-V\Virtual Hard Disks\SRV-FS01-Data.vhdx" |
    Select-Object Path, FileSize, Size, MinimumSize, ParentPath
Get-VMHardDiskDrive -VMName "SRV-FS01" | Select-Object ControllerType, ControllerNumber, ControllerLocation, Path
```

Controleer dat `Test-VHD` de waarde `True` teruggeeft, dat `ParentPath` leeg is (geen achtergebleven `.avhdx`) en dat de VM-schijf direct naar de `.vhdx` verwijst.
---
id: wsrv-hyperv-production-checkpoints
title: Hyper-V Production Checkpoints versus Standard Checkpoints en VSS-integratie
category: windows-server
subcategory: Hyper-V
description: Begrijp het verschil tussen Production Checkpoints en Standard Checkpoints in Hyper-V en configureer VSS-integratie voor applicatieconsistente herstelpunten.
kind: concept
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, Hyper-V, PowerShell, VSS]
tags: [hyper-v, production checkpoints, standard checkpoints, vss, checkpoint-vm, snapshot, active directory, disaster recovery, backup]
wp: [B1-K2-W1, B1-K2-W2]
related: [wsrv-hyperv-vhdx-compact-resize-merge, hyperv-replica-failover-procedure, wsrv-hyperv-shielded-vm-vtpm]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hyper-V Checkpoints (vroeger Snapshots) leggen de staat van een virtuele machine op een specifiek tijdstip vast in een differencing disk (`.avhdx`), zodat je snel kunt terugkeren na een mislukte update of configuratiewijziging. Het kiezen van het juiste checkpoint-type is echter essentieel voor productieomgevingen.

Standard Checkpoints slaan zowel de schijfstatus als de volledige werkgeheugeninhoud (RAM) op, waardoor de VM bij herstel exact doorgaat waar deze was gebleven. Production Checkpoints gebruiken daarentegen de Volume Shadow Copy Service (VSS) in Windows-gasten (of file system freeze in Linux-gasten) om een applicatieconsistente schijfstatus vast te leggen zonder geheugeninhoud. Bij het terugzetten start de VM schoon op alsof een back-up is hersteld, wat door Microsoft ondersteund wordt voor productieworkloads zoals SQL Server en Active Directory (mits `VM-GenerationID` wordt ondersteund).

| Eigenschap | Production Checkpoint | ProductionOnly | Standard Checkpoint |
| --- | --- | --- | --- |
| Mechanisme | VSS / file system freeze | VSS / file system freeze | Geheugen- en schijfstatus |
| Geheugenstatus opgeslagen | Nee | Nee | Ja |
| Terugval bij VSS-fout | Valt terug op Standard | Faalt zonder Standard te maken | N.v.t. |
| Geschikt voor productie | Ja (kortdurend, voor updates) | Ja (strikte controle) | Nee (alleen dev/test) |

Checkpoints vervangen nooit een volwaardige back-up: de `.avhdx`-bestanden staan op dezelfde opslag als de basis-VHDX en groeien bij langdurig gebruik uit tot prestatie- en capaciteitsproblemen.

## Stappenplan

Controleer op de Hyper-V-host welk checkpoint-type momenteel per VM is ingesteld en of de VSS-integratieservice actief is.

```powershell safe
Get-VM | Select-Object Name, CheckpointType
Get-VMIntegrationService -VMName "SRV-APP01" -Name "VSS" |
    Select-Object VMName, Name, Enabled, PrimaryStatusDescription
```

Configureer een productie-VM op `ProductionOnly` wanneer je wilt voorkomen dat Hyper-V ongemerkt terugvalt op een Standard Checkpoint bij een VSS-probleem, en schakel de VSS-integratieservice in als deze uit staat.

```powershell change admin
Enable-VMIntegrationService -VMName "SRV-APP01" -Name "VSS"
Set-VM -Name "SRV-APP01" -CheckpointType ProductionOnly
```

Maak voorafgaand aan een wijziging een Production Checkpoint met een duidelijke naam, test de wijziging en verwijder het checkpoint zodra het onderhoud is geslaagd zodat de `.avhdx` direct wordt samengevoegd.

```powershell change admin
Checkpoint-VM -Name "SRV-APP01" -SnapshotName "Voor-CU-Update-2026-12"

# Alleen indien herstel nodig is:
# Restore-VMSnapshot -VMName "SRV-APP01" -Name "Voor-CU-Update-2026-12" -Confirm:$false

# Na succesvol onderhoud checkpoint opruimen:
Remove-VMSnapshot -VMName "SRV-APP01" -Name "Voor-CU-Update-2026-12"
```

## Voorbeeld

Onderstaande voorbeelduitvoer op testserver `SRV-HV01.contoso.local` toont het controleren van de VSS-integratieservice en het aanmaken van een Production Checkpoint.

```text output
PS C:\> Get-VMIntegrationService -VMName "SRV-APP01" -Name "VSS" | Select-Object VMName, Enabled, PrimaryStatusDescription

VMName    Enabled PrimaryStatusDescription
------    ------- ------------------------
SRV-APP01    True OK

PS C:\> Checkpoint-VM -Name "SRV-APP01" -SnapshotName "Voor-CU-Update-2026-12"
PS C:\> Get-VMSnapshot -VMName "SRV-APP01" | Select-Object VMName, Name, SnapshotType, CreationTime

VMName    Name                  SnapshotType CreationTime
------    ----                  ------------ ------------
SRV-APP01 Voor-CU-Update-2026-12 Production   9-12-2026 16:40:12
```

## Veelvoorkomende fouten

- **Production Checkpoint valt stilzwijgend terug op Standard:** Bij `CheckpointType = Production` maakt Hyper-V een Standard Checkpoint als de VSS-service in de gast-VM niet reageert. Gebruik `ProductionOnly` op kritieke servers zodat een fout direct zichtbaar wordt.
- **VSS-fouten in de gast-VM door ontbrekende schijfruimte of haperende writers:** Controleer binnen de gast-VM met `vssadmin list writers` of alle VSS-writers de status `Stable` en `No error` hebben.
- **Checkpoints wekenlang laten staan als "back-up":** De `.avhdx`-bestanden groeien continu, vertragen I/O door lange differencing-ketens en kunnen het hostvolume vol schrijven waardoor alle VM's pauzeren.
- **Standard Checkpoint herstellen op een Domain Controller:** Hoewel moderne Windows Server-versies `VM-GenerationID` ondersteunen, blijft een Standard Checkpoint risicovol voor tijdgevoelige services; gebruik altijd `ProductionOnly` en een reguliere System State-back-up.

## Controle achteraf

Controleer na het opruimen of er geen oude checkpoints meer actief zijn op de host en of de schijfpaden van de VM weer direct naar de `.vhdx` wijzen.

```powershell safe
Get-VMSnapshot -VMName * | Select-Object VMName, Name, SnapshotType, CreationTime
Get-VMHardDiskDrive -VMName "SRV-APP01" | Select-Object VMName, Path
```

Bevestig in de uitvoer dat `Get-VMSnapshot` geen onbedoelde oude checkpoints toont en dat het pad bij `Get-VMHardDiskDrive` eindigt op `.vhdx` in plaats van `.avhdx`.
---
id: wsrv-hyperv-live-migration-kerberos-constrained
title: Hyper-V Live Migration zonder cluster met Kerberos Constrained Delegation
category: windows-server
subcategory: Hyper-V
description: Configureer Shared-Nothing Live Migration tussen losse Hyper-V-hosts met Kerberos Constrained Delegation voor veilig en beheersbaar VM-verkeer zonder failovercluster.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Hyper-V, Active Directory, Kerberos, PowerShell]
tags: [live migration, shared-nothing, kerberos constrained delegation, move-vm, hyper-v, active directory, set-adcomputer, enable-vmmigration, spn]
wp: [P2-K1-W1, P2-K1-W2]
related: [wsrv-hyperv-shielded-vm-vtpm, windows-server-hyper-v-set-qos-netwerk, hyperv-replica-failover-procedure]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Shared-Nothing Live Migration verplaats je een draaiende virtuele machine inclusief geheugenstatus en VHDX-opslag tussen twee zelfstandige Hyper-V-hosts in hetzelfde Active Directory-domein, zonder dat gedeelde opslag of een Failover Cluster nodig is. Dit is bijzonder praktisch bij hardwarevervanging of onderhoud aan standalone hosts.

Standaard gebruikt Live Migration het CredSSP-protocol, wat vereist dat je lokaal op de bronhost inlogt. Wil je Live Migrations op afstand starten vanaf een beheerwerkstation of via PowerShell Remoting, dan moet je Kerberos als authenticatieprotocol kiezen en Kerberos Constrained Delegation (KCD) configureren tussen de computeraccounts van beide Hyper-V-hosts in Active Directory.

| Authenticatieprotocol | Beheer op afstand mogelijk | Active Directory-configuratie nodig | Beveiligingsniveau |
| --- | --- | --- | --- |
| CredSSP | Nee (alleen lokale sessie op bronhost) | Nee | Lager (wachtwoorddelegatie) |
| Kerberos (met KCD) | Ja (vanaf beheer-PC of RSAT) | Ja (`msDS-AllowedToDelegateTo`) | Hoog (beperkt tot specifieke SPN's) |

Voor Shared-Nothing Live Migration heeft elke host twee SPN-diensten nodig op de doelhost: `cifs` (voor het verplaatsen van de VM-bestanden en VHDX-opslag) en `Microsoft Virtual System Migration Service` (voor het migreren van de draaiende VM-status).

## Stappenplan

Controleer eerst op beide Hyper-V-hosts (`SRV-HV01` en `SRV-HV02`) of Live Migration al actief is en welk netwerk en authenticatieprotocol zijn ingesteld.

```powershell safe
Get-VMHost -ComputerName "SRV-HV01", "SRV-HV02" |
    Select-Object ComputerName, VirtualMachineMigrationEnabled,
        VirtualMachineMigrationAuthenticationType, VirtualMachineMigrationPerformanceOption
Get-VMMigrationNetwork -ComputerName "SRV-HV01", "SRV-HV02"
```

Schakel op beide hosts Live Migration in met Kerberos-authenticatie, schakel compressie in voor snellere overdracht en wijs een dedicated migratiesubnet toe (indien beschikbaar).

```powershell change admin
$hosts = @("SRV-HV01", "SRV-HV02")
foreach ($h in $hosts) {
    Enable-VMMigration -ComputerName $h
    Set-VMHost -ComputerName $h `
        -VirtualMachineMigrationAuthenticationType Kerberos `
        -VirtualMachineMigrationPerformanceOption Compression `
        -MaximumVirtualMachineMigrations 2 `
        -MaximumStorageMigrations 2
    Add-VMMigrationNetwork -ComputerName $h -Subnet "10.20.30.0/24" -Priority 1
}
```

Configureer vervolgens op een Domain Controller of beheerstation met de Active Directory-module Kerberos Constrained Delegation in beide richtingen (zodat je zowel van `SRV-HV01` naar `SRV-HV02` als terug kunt migreren).

```powershell change admin
Import-Module ActiveDirectory

# Delegatie van SRV-HV01 naar SRV-HV02
$spnsNaarHV02 = @(
    "cifs/SRV-HV02",
    "cifs/SRV-HV02.contoso.local",
    "Microsoft Virtual System Migration Service/SRV-HV02",
    "Microsoft Virtual System Migration Service/SRV-HV02.contoso.local"
)
Set-ADComputer -Identity "SRV-HV01" -Add @{'msDS-AllowedToDelegateTo' = $spnsNaarHV02}

# Delegatie van SRV-HV02 naar SRV-HV01
$spnsNaarHV01 = @(
    "cifs/SRV-HV01",
    "cifs/SRV-HV01.contoso.local",
    "Microsoft Virtual System Migration Service/SRV-HV01",
    "Microsoft Virtual System Migration Service/SRV-HV01.contoso.local"
)
Set-ADComputer -Identity "SRV-HV02" -Add @{'msDS-AllowedToDelegateTo' = $spnsNaarHV01}
```

Start daarna een Shared-Nothing Live Migration op afstand met `Move-VM` en `-IncludeStorage`.

```powershell change admin
Move-VM -ComputerName "SRV-HV01" `
    -Name "SRV-WEB01" `
    -DestinationHost "SRV-HV02" `
    -IncludeStorage `
    -DestinationStoragePath "D:\Hyper-V\SRV-WEB01"
```

## Voorbeeld

Onderstaande voorbeelduitvoer op testserver `SRV-DC01.contoso.local` toont de ingestelde Kerberos-delegatielijst voor `SRV-HV01` en de succesvolle verplaatsing van `SRV-WEB01`.

```text output
PS C:\> (Get-ADComputer -Identity "SRV-HV01" -Properties msDS-AllowedToDelegateTo).'msDS-AllowedToDelegateTo'
cifs/SRV-HV02
cifs/SRV-HV02.contoso.local
Microsoft Virtual System Migration Service/SRV-HV02
Microsoft Virtual System Migration Service/SRV-HV02.contoso.local

PS C:\> Move-VM -ComputerName "SRV-HV01" -Name "SRV-WEB01" -DestinationHost "SRV-HV02" -IncludeStorage -DestinationStoragePath "D:\Hyper-V\SRV-WEB01"
PS C:\> Get-VM -ComputerName "SRV-HV02" -Name "SRV-WEB01" | Select-Object ComputerName, Name, State, Uptime

ComputerName Name      State   Uptime
------------ ----      -----   ------
SRV-HV02     SRV-WEB01 Running 4.02:14:38
```

## Veelvoorkomende fouten

- **Fout 0x8009030E (No credentials are available in the security package):** Kerberos-delegatie is nog niet gerepliceerd of het Kerberos-ticket van de host is nog gecached. Voer `klist -li 0x3e7 purge` uit op de Hyper-V-hosts of herstart de `vmms`-service na het aanpassen van AD.
- **Migratie faalt door ontbrekende virtuele switch op doelhost:** Als de vSwitch op `SRV-HV02` een andere naam heeft dan op `SRV-HV01`, kan de VM niet direct worden gekoppeld. Zorg voor identieke vSwitch-namen op beide hosts.
- **Incompatibele CPU-instructiesets tussen hosts:** Bij verschillende generaties Intel- of AMD-CPU's faalt Live Migration tenzij je `Processor Compatibility` inschakelt (`Set-VMProcessor -CompatibilityForMigrationEnabled $true` terwijl de VM uit staat).
- **Vergeten van de `cifs`-SPN bij Shared-Nothing:** Zonder `cifs/<doelhost>` werkt een Live Migration met gedeelde opslag wel, maar faalt het kopiëren van de VHDX-bestanden bij `-IncludeStorage`.

## Controle achteraf

Controleer de AD-delegatie-instellingen en de gebeurtenislogboeken van Hyper-V op beide hosts om te verifiëren dat de migratie foutloos met Kerberos is afgerond.

```powershell safe
Get-ADComputer -Identity "SRV-HV01" -Properties msDS-AllowedToDelegateTo |
    Select-Object Name, msDS-AllowedToDelegateTo

Get-WinEvent -ComputerName "SRV-HV02" -LogName "Microsoft-Windows-Hyper-V-VMMS-Admin" -MaxEvents 10 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Controleer in de uitvoer dat alle vier de SPN's (zowel korte naam als FQDN voor `cifs` en `Microsoft Virtual System Migration Service`) aanwezig zijn en dat het VMMS-logboek geen Kerberos- of delegatiefouten bevat.
---
id: wsrv-hyperv-shielded-vm-vtpm
title: Hyper-V vTPM en BitLocker in gast-VM's configureren voor VM-beveiliging
category: windows-server
subcategory: Hyper-V
description: Beveilig Generation 2 Hyper-V virtuele machines met een virtuele TPM, versleuteld migratieverkeer en BitLocker-schijfversleuteling in het gastbesturingssysteem.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Hyper-V, BitLocker, PowerShell, Security]
tags: [vtpm, shielded vm, bitlocker, hyper-v, key protector, secure boot, enable-vmtpm, encryptstate, hgs, vm-beveiliging]
wp: [P2-K1-W2, B1-K2-W2]
related: [windows-server-bitlocker-datavolumes-autounlock, wsrv-hyperv-live-migration-kerberos-constrained, wsrv-hyperv-production-checkpoints]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een virtuele machine op schijf bestaat uiteindelijk uit VHDX- en configuratiebestanden. Zonder aanvullende bescherming kan een aanvaller die toegang krijgt tot de opslag of back-ups een VHDX kopiëren en offline uitlezen. Met een virtuele Trusted Platform Module (vTPM) in Hyper-V geef je een Generation 2 VM een cryptografische chip waarmee je BitLocker en Credential Guard binnen het gastbesturingssysteem inschakelt.

Hyper-V kent twee beveiligingsniveaus rond vTPM: een **Encryption-Supported VM** (met een lokale Key Protector of Host Guardian Service) waarbij beheerders nog consoletoegang hebben, en een **Shielded VM** (met een volwaardige Host Guardian Service, HGS) waarbij zelfs de Hyper-V-hostbeheerder de VM-console niet kan openen. In dit artikel richt je een Encryption-Supported VM met lokale Key Protector, vTPM, versleuteld Live Migration-verkeer en BitLocker in de gast-VM in.

| Onderdeel | Cmdlet | Vereiste | Functie |
| --- | --- | --- | --- |
| Generation 2 + Secure Boot | `Set-VMFirmware -EnableSecureBoot On` | Gen 2 VM | Beschermt het opstartproces tegen rootkits |
| Key Protector | `Set-VMKeyProtector -NewLocalKeyProtector` | VM uitgeschakeld | Slaat vTPM-sleutels op via lokale Host Guardian |
| Virtuele TPM | `Enable-VMTPM` | Key Protector aanwezig | Biedt TPM 2.0-functionaliteit aan het gast-OS |
| Versleuteld verkeer | `Set-VMSecurity -EncryptStateAndVmMigrationTraffic` | Key Protector aanwezig | Versleutelt saved states en Live Migration |

Zorg dat je de certificaten van de lokale `UntrustedGuardian` back-upt (exporteert naar een veilige kluis) voordat je een VM met vTPM naar een andere Hyper-V-host verplaatst; zonder de Guardian-certificaten kan de doelhost de vTPM niet ontsleutelen.

## Stappenplan

Controleer eerst op de Hyper-V-host of de VM een Generation 2 VM is en of Secure Boot is ingeschakeld.

```powershell safe
Get-VM -Name "SRV-SEC01" | Select-Object Name, Generation, State
Get-VMFirmware -VMName "SRV-SEC01" | Select-Object VMName, SecureBoot, SecureBootTemplate
Get-VMSecurity -VMName "SRV-SEC01"
```

Zet de VM uit, controleer of maak een lokale Guardian aan, wijs een Key Protector toe en schakel zowel vTPM als versleuteling van state- en migratieverkeer in.

```powershell change admin
Stop-VM -Name "SRV-SEC01"

Set-VMFirmware -VMName "SRV-SEC01" -EnableSecureBoot On -SecureBootTemplate "MicrosoftWindows"
Set-VMKeyProtector -VMName "SRV-SEC01" -NewLocalKeyProtector
Enable-VMTPM -VMName "SRV-SEC01"
Set-VMSecurity -VMName "SRV-SEC01" -EncryptStateAndVmMigrationTraffic $true

Start-VM -Name "SRV-SEC01"
```

Log vervolgens in op de gast-VM (`SRV-SEC01`), controleer dat de vTPM herkend wordt, installeer de BitLocker-feature en versleutel het besturingssysteemvolume met een herstelwachtwoord.

```powershell change admin
# Binnen de gast-VM (SRV-SEC01)
Install-WindowsFeature -Name BitLocker -IncludeAllSubFeature -IncludeManagementTools -Restart
```

Voer na de herstart van de gast-VM onderstaande commando's uit om BitLocker op `C:` met de vTPM en een herstelwachtwoord te activeren.

```powershell change admin
# Binnen de gast-VM na herstart
Enable-BitLocker -MountPoint "C:" -EncryptionMethod XtsAes256 -UsedSpaceOnly -TpmProtector
Add-BitLockerKeyProtector -MountPoint "C:" -RecoveryPasswordProtector

# Herstelwachtwoord uitlezen om veilig op te slaan in AD of wachtwoordkluis
(Get-BitLockerVolume -MountPoint "C:").KeyProtector |
    Where-Object { $_.KeyProtectorType -eq "RecoveryPassword" } |
    Select-Object KeyProtectorId, RecoveryPassword
```

## Voorbeeld

Onderstaande voorbeelduitvoer op testserver `SRV-HV01.contoso.local` toont de geactiveerde vTPM-status op de host en de actieve TPM-status in gast-VM `SRV-SEC01`.

```text output
PS C:\> Get-VMSecurity -VMName "SRV-SEC01" | Select-Object TpmEnabled, EncryptStateAndVmMigrationTraffic, Shielded

TpmEnabled EncryptStateAndVmMigrationTraffic Shielded
---------- --------------------------------- --------
      True                              True    False

PS C:\> # Binnen gast-VM SRV-SEC01:
PS C:\> Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled, TpmActivated

TpmPresent TpmReady TpmEnabled TpmActivated
---------- -------- ---------- ------------
      True     True       True         True
```

## Veelvoorkomende fouten

- **`Enable-VMTPM` mislukt op een Generation 1 VM:** Alleen Generation 2 VM's met UEFI en Secure Boot ondersteunen een virtuele TPM.
- **VM start niet op na verplaatsing naar een andere Hyper-V-host:** De lokale Guardian-certificaten (`UntrustedGuardian` uit `Cert:\LocalMachine\Shielded VM Local Certificates`) ontbreken op de nieuwe host. Exporteer en importeer deze certificaten, of zet een centrale Host Guardian Service (HGS) in voor clusters.
- **Herstelwachtwoord van BitLocker niet opgeslagen:** Wanneer een firmware- of configuratiewijziging de vTPM-meting ongeldig maakt, vraagt Windows om de 48-cijferige BitLocker Recovery Key. Sla deze altijd op in Active Directory (`Backup-BitLockerKeyProtector`) of een kluis.
- **Verwarring tussen Encryption-Supported en Shielded VM:** Een lokale Key Protector beschermt de VHDX op schijf, maar stopt geen malafide hostbeheerder; voor volledige isolatie tegen hostbeheerders is een externe HGS-server met hardware-attestatie vereist.

## Controle achteraf

Controleer zowel op de Hyper-V-host als binnen de gast-VM dat vTPM, migratieversleuteling en BitLocker volledig actief zijn.

```powershell safe
# Op de Hyper-V-host
Get-VMSecurity -VMName "SRV-SEC01" | Select-Object TpmEnabled, EncryptStateAndVmMigrationTraffic, KsdEnabled

# Binnen de gast-VM (SRV-SEC01)
Get-BitLockerVolume -MountPoint "C:" | Select-Object MountPoint, VolumeStatus, EncryptionPercentage, ProtectionStatus
```

Bevestig dat `TpmEnabled` en `EncryptStateAndVmMigrationTraffic` op `True` staan en dat binnen de gast-VM `ProtectionStatus` de waarde `On` en `VolumeStatus` de waarde `FullyEncrypted` toont.
---
id: wsrv-cluster-cloud-witness-azure
title: Azure Cloud Witness configureren voor een Windows Server Failover Cluster
category: windows-server
subcategory: Failover Clustering
description: Configureer een Azure Storage Account als Cloud Witness om een betrouwbare quorum-stem te bieden zonder lokale fileshare of extra servers.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Failover Clustering, Azure, PowerShell]
tags: [cloud witness, failover cluster, quorum, azure storage, set-clusterquorum, split-brain, high availability, powershell]
wp: [P2-K1-W1, P2-K2-W2]
related: [failover-clustering-concept-quorum, windows-server-failover-cluster-quorum-witness-keuze, windows-cluster-status-nodes, wsrv-cluster-validation-report-analyseren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Windows Server Failover Cluster met een even aantal nodes (zoals een 2-node Hyper-V-cluster of een multi-site stretch cluster) heeft een quorum-witness nodig om bij netwerkonderbrekingen een split-brain situatie te voorkomen. Een traditionele Disk Witness vereist gedeelde opslag en een File Share Witness vereist een aparte derde server op een onafhankelijke locatie.

Azure Cloud Witness gebruikt een lichtgewicht blob-bestand in een Azure Storage Account via HTTPS (poort 443) als onafhankelijke derde stem. De kosten zijn minimaal (slechts enkele kilobytes aan opslag en periodieke API-calls), er is geen VPN vereist en meerdere clusters kunnen veilig hetzelfde Storage Account delen omdat elk cluster een unieke container aanmaakt op basis van de Cluster-ID.

| Vereiste | Instelling / Waarde | Toelichting |
| --- | --- | --- |
| Azure Storage Account Type | General-purpose v2 (Standard LRS of ZRS) | Premium Page Blob of GRS is niet aanbevolen voor Cloud Witness |
| Netwerktoegang | Uitgaand HTTPS (TCP 443) vanaf alle clusternodes | Naar `<accountnaam>.blob.core.windows.net` |
| Authenticatie | Storage Account Name + Access Key | Sleutel wordt versleuteld opgeslagen in de clusterdatabase |
| Redundantie | LRS of ZRS | Voorkom GRS/RA-GRS zodat failover geen verouderde witness-data oplevert |

Controleer vooraf of alle clusternodes via TCP 443 verbinding kunnen maken met het Azure Storage-eindpunt en of eventuele proxy-instellingen op systeemniveau (`netsh winhttp`) correct zijn geconfigureerd.

## Stappenplan

Controleer eerst de huidige quorumconfiguratie, de status van alle clusternodes en de HTTPS-bereikbaarheid van het Azure Storage Account vanaf de clusternodes.

```powershell safe
Get-ClusterQuorum
Get-ClusterNode | Select-Object Name, State, NodeWeight
Test-NetConnection -ComputerName "stcontosowitness01.blob.core.windows.net" -Port 443
```

Lees de Azure Storage Account Key veilig in via `Read-Host -AsSecureString` (zodat de sleutel niet als platte tekst in je PowerShell-historie belandt) en configureer Cloud Witness met `Set-ClusterQuorum`.

```powershell change admin
$storageAccount = "stcontosowitness01"
$secureKey = Read-Host -Prompt "Voer de Azure Storage Account Access Key in" -AsSecureString
$plainKey = [System.Net.NetworkCredential]::new("", $secureKey).Password

Set-ClusterQuorum -CloudWitness -AccountName $storageAccount -AccessKey $plainKey

# Variabele direct uit geheugen wissen
Remove-Variable plainKey, secureKey -ErrorAction SilentlyContinue
```

Als de clusternodes achter een zakelijke proxy staan, configureer dan de WinHTTP-proxy op elke node (bijvoorbeeld met `netsh winhttp set proxy proxy.contoso.local:8080`) voordat je `Set-ClusterQuorum` uitvoert.

## Voorbeeld

Onderstaande voorbeelduitvoer op testcluster `CLU-HV01.contoso.local` laat zien dat de HTTPS-verbinding slaagt en de Cloud Witness succesvol online komt.

```text output
PS C:\> Test-NetConnection -ComputerName "stcontosowitness01.blob.core.windows.net" -Port 443 | Select-Object ComputerName, RemotePort, TcpTestSucceeded

ComputerName                             RemotePort TcpTestSucceeded
------------                             ---------- ----------------
stcontosowitness01.blob.core.windows.net        443             True

PS C:\> Get-ClusterQuorum

Cluster  QuorumResource
-------  --------------
CLU-HV01 Cloud Witness

PS C:\> Get-ClusterResource -Name "Cloud Witness" | Select-Object Name, State, OwnerGroup, ResourceType

Name          State  OwnerGroup    ResourceType
----          -----  ----------    ------------
Cloud Witness Online Cluster Group Cloud Witness
```

## Veelvoorkomende fouten

- **Cloud Witness komt niet online door firewall of proxy:** Clusternodes gebruiken het lokale `SYSTEM`-account voor uitgaand verkeer naar Azure. Gebruikersproxy-instellingen werken niet; stel WinHTTP in of sta direct uitgaand TCP 443 toe naar `*.blob.core.windows.net`.
- **Storage Account Key geroteerd in Azure zonder het cluster bij te werken:** Wanneer de gebruikte Access Key in Azure wordt vernieuwd, verliest het cluster toegang tot de witness. Voer opnieuw `Set-ClusterQuorum -CloudWitness` uit met de nieuwe sleutel voordat je de oude intrekt.
- **Verkeerde Storage-redundantie (GRS) gekozen:** Geo-redundant storage repliceert asynchroon; bij een Azure-regiostoring kan een verouderde witness-status ontstaan. Gebruik altijd LRS of ZRS.
- **Tijdsverschil tussen clusternodes en Azure:** Azure Storage-verzoeken worden ondertekend met een tijdstempel. Bij een klokafwijking van meer dan enkele minuten weigert Azure de authenticatie; controleer `w32tm /query /status`.

## Controle achteraf

Controleer de quorumstatus, de Cloud Witness-resourceparameters en het Failover Clustering-logboek op foutloze werking.

```powershell safe
Get-ClusterQuorum
Get-ClusterResource -Name "Cloud Witness" | Get-ClusterParameter |
    Select-Object Name, Value
Get-WinEvent -LogName "Microsoft-Windows-FailoverClustering/Operational" -MaxEvents 10 |
    Where-Object { $_.Message -like "*Witness*" -or $_.Message -like "*Quorum*" } |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Controleer in de uitvoer dat `Cloud Witness` de status `Online` heeft, dat `AccountName` overeenkomt met het juiste Azure Storage Account en dat er geen authenticatie- of verbindingsfouten in het clusterlogboek staan.
---
id: wsrv-cluster-cau-updating
title: Cluster-Aware Updating inrichten voor geautomatiseerd patchen zonder downtime
category: windows-server
subcategory: Failover Clustering
description: Richt Cluster-Aware Updating (CAU) in self-updating mode in om clusternodes automatisch en gefaseerd te patchen zonder onderbreking van gehoste VM's of services.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Failover Clustering, PowerShell, Patchbeheer]
tags: [cau, cluster-aware updating, failover cluster, patchen, add-cauclusterrole, invoke-caurun, zero downtime, windows update, onderhoud]
wp: [P2-K1-W2, P2-K2-W1]
related: [windows-server-clusternode-drain-onderhoud, windows-cluster-status-nodes, wsrv-cluster-validation-report-analyseren, wsrv-cluster-cloud-witness-azure]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het handmatig patchen van een Windows Server Failover Cluster kost veel tijd en is foutgevoelig: per node moet je rollen draineren, de node pauzeren, updates installeren, herstarten, wachten tot opslag en netwerk stabiel zijn en de node weer hervatten. Cluster-Aware Updating (CAU) automatiseert deze volledige cyclus voor alle nodes in het cluster, node voor node, zonder downtime voor geclusterde VM's of fileshares.

CAU ondersteunt twee werkingsmodi: **Remote-Updating Mode** (aangestuurd vanaf een aparte beheerserver) en **Self-Updating Mode** (aanbevolen, waarbij een eigen geclusterde CAU-rol op het cluster zelf de updates volgens een schema orkestreert). Zodra de node met de CAU-rol aan de beurt is om te herstarten, verplaatst de CAU-rol zichzelf eerst naar een andere node.

| CAU-onderdeel / Parameter | Waarde (voorbeeld) | Functie |
| --- | --- | --- |
| `Add-CauClusterRole` | Self-Updating Mode | Maakt geclusterde CAU-rol en taakschema aan |
| `CauPluginName` | `Microsoft.WindowsUpdatePlugin` | Gebruikt Windows Update of WSUS als bron |
| `MaxFailedNodes` | `0` | Stopt de updaterun direct bij de eerste nodefout |
| `RequireAllNodesOnline` | `$true` | Voorkomt patchen als het cluster al gedegradeerd is |
| `Test-CauSetup` | Voorafgaande controle | Valideert firewall, WinRM, AD-rechten en clusterstatus |

Controleer vooraf in Active Directory of het Cluster Name Object (CNO) de machtiging `Create Computer objects` heeft in dezelfde OU, of maak het virtuele computerobject (VCO) voor de CAU-rol vooraf aan.

## Stappenplan

Controleer eerst of de clusterbeheertools aanwezig zijn en voer `Test-CauSetup` uit om alle randvoorwaarden (WinRM, firewallregels, WMI en clusterstatus) op alle nodes te controleren.

```powershell safe
Get-WindowsFeature -Name RSAT-Clustering-PowerShell | Select-Object Name, InstallState
Test-CauSetup -ClusterName "CLU-HV01"
```

Voeg daarna de CAU-clusterrol toe in Self-Updating Mode met een maandelijks schema (bijvoorbeeld elke derde zondag om 03:00 uur) en de standaard Windows Update-plug-in.

```powershell change admin
$schema = Invoke-CauScan -ClusterName "CLU-HV01" -CauPluginName "Microsoft.WindowsUpdatePlugin" -ErrorAction SilentlyContinue

Add-CauClusterRole -ClusterName "CLU-HV01" `
    -Force `
    -CauPluginName "Microsoft.WindowsUpdatePlugin" `
    -MaxRetriesPerNode 3 `
    -MaxFailedNodes 0 `
    -RequireAllNodesOnline `
    -EnableFirewallRules `
    -VirtualComputerObjectName "CLU-HV01-CAU" `
    -DaysOfWeek Sunday `
    -WeeksOfMonth 3 `
    -StartDate "2026-12-20 03:00:00"
```

Wil je buiten het schema om direct een gecontroleerde patchronde starten, gebruik dan `Invoke-CauRun`.

```powershell change admin
Invoke-CauRun -ClusterName "CLU-HV01" `
    -CauPluginName "Microsoft.WindowsUpdatePlugin" `
    -MaxFailedNodes 0 `
    -RequireAllNodesOnline `
    -Force
```

## Voorbeeld

Onderstaande voorbeelduitvoer op testcluster `CLU-HV01.contoso.local` toont een geslaagde `Test-CauSetup`-controle en de status van de ingerichte CAU-clusterrol.

```text output
PS C:\> Test-CauSetup -ClusterName "CLU-HV01"

Passed : True
ClusterName : CLU-HV01
Tests : {BestPractices, ClusterName, FirewallRules, NodeAccessibility, WmiAccess}

PS C:\> Get-CauClusterRole -ClusterName "CLU-HV01" | Select-Object ClusterName, ResourceGroupName, CauPluginName, MaxFailedNodes, DaysOfWeek

ClusterName ResourceGroupName CauPluginName                   MaxFailedNodes DaysOfWeek
----------- ----------------- -------------                   -------------- ----------
CLU-HV01    CLU-HV01-CAU      Microsoft.WindowsUpdatePlugin                0     Sunday
```

## Veelvoorkomende fouten

- **`Add-CauClusterRole` faalt met `Access Denied` in Active Directory:** Het Cluster Name Object (`CLU-HV01$`) heeft geen rechten om een computerobject (`CLU-HV01-CAU`) in de OU aan te maken. Pre-stage het VCO in AD en geef het CNO `Full Control` op dat object.
- **Node blijft in `Paused` staan na een afgebroken CAU-run:** Als een update of herstart mislukt, laat CAU de node uit voorzorg gepauzeerd. Los de oorzaak op en hervat de node met `Resume-ClusterNode -Name "SRV-HV01" -Failback Immediate`.
- **Firewall blokkeert remote shutdown of WMI:** Gebruik `-EnableFirewallRules` bij `Add-CauClusterRole` of activeer de voorgedefinieerde firewallgroep `Remote Shutdown` en `Windows Management Instrumentation (WMI)` via GPO op alle clusternodes.
- **Te weinig reservecapaciteit in een 2-node cluster:** Wanneer een node wordt gedraineerd, moet de overgebleven node alle VM's kunnen dragen. Controleer vooraf het vrije RAM per node zodat Live Migrations tijdens CAU niet falen.

## Controle achteraf

Controleer na een patchronde het laatste CAU-rapport en verifieer dat alle clusternodes weer de status `Up` hebben.

```powershell safe
Get-CauRun -ClusterName "CLU-HV01"
Get-CauReport -ClusterName "CLU-HV01" -Last -Detailed
Get-ClusterNode | Select-Object Name, State
```

Controleer in de uitvoer dat alle nodes `Succeeded` rapporteren in `Get-CauReport` en dat elke node bij `Get-ClusterNode` weer op `Up` staat.
---
id: wsrv-cluster-validation-report-analyseren
title: Failover Cluster Validation Wizard uitvoeren en waarschuwingen analyseren
category: windows-server
subcategory: Failover Clustering
description: Voer de Failover Cluster Validation-tests uit met Test-Cluster en interpreteer fouten en waarschuwingen voor een door Microsoft ondersteund cluster.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Failover Clustering, PowerShell, Troubleshooting]
tags: [test-cluster, cluster validation, failover clustering, troubleshooting, storage, network, mht report, powershell, support]
wp: [P2-K2-W2, P2-K1-W1]
related: [windows-cluster-status-nodes, wsrv-cluster-cloud-witness-azure, wsrv-cluster-cau-updating, windows-server-storage-spaces-direct-s2d-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je een Windows Server Failover Cluster in productie neemt of na grote hardware-, driver- of opslagwijzigingen, moet je de Failover Cluster Validation-tests uitvoeren met `Test-Cluster`. Microsoft ondersteunt een Failover Cluster uitsluitend wanneer alle relevante validatietests zonder `Failed`-status slagen.

In de praktijk levert het validatierapport vaak meerdere `Warning`-meldingen op. Het is belangrijk om gericht onderscheid te maken tussen onschuldige waarschuwingen (zoals een ontbrekende optionele update op een node of een enkele netwerkinterface in een testlab) en kritieke fouten (zoals niet-ondersteunde SCSI-3 Persistent Reservations op gedeelde opslag of dubbele IP-adressen).

| Testcategorie | Wat wordt gecontroleerd | Veelvoorkomende Warning | Kritieke Failed-oorzaak |
| --- | --- | --- | --- |
| `Inventory` | Hardware, BIOS, OS, drivers | Kleine driverversieverschillen | Geen (informatief) |
| `Network` | Subnets, latency, NIC-binding, firewall | Enkele NIC (geen redundantie) | Dubbel IP, pakketverlies, geblokkeerde poort 3343 |
| `Storage` | SCSI-3 PR, failover, disk-arbitration | Ongeformatteerde of offline testdisks | Storage ondersteunt geen Persistent Reservations |
| `System Configuration` | Updates, AD-lidmaatschap, rollen, tijd | Verschil in geinstalleerde KB-updates | Verschillende OS-edities of tijdsverschil |

Let op bij een bestaand productiecluster: de categorie `Storage` voert standaard geen destructieve schijftests uit op schijven die al online in gebruik zijn door het cluster, maar schijven die beschikbaar maar niet toegewezen zijn worden wel actief getest.

## Stappenplan

Controleer eerst op de beoogde nodes of de Failover Clustering-feature aanwezig is en of de nodes elkaar kunnen bereiken via WinRM en poort 3343 (UDP/TCP).

```powershell safe
$nodes = @("SRV-HV01", "SRV-HV02")
Invoke-Command -ComputerName $nodes -ScriptBlock {
    Get-WindowsFeature -Name Failover-Clustering | Select-Object PSComputerName, Name, InstallState
}
Test-NetConnection -ComputerName "SRV-HV02" -Port 3343
```

Voer een volledige validatietest uit op de nodes en sla het HTML/MHT-rapport op een overzichtelijke locatie op. Gebruik `-Include` als je op een bestaand cluster gericht alleen netwerk- en systeemconfiguratie wilt hercontroleren zonder opslagtests.

```powershell safe
# Volledige validatie voorafgaand aan clustercreatie
Test-Cluster -Node "SRV-HV01", "SRV-HV02" `
    -ReportName "C:\ClusterReports\Validatie-2026-12"

# Gerichte hertest zonder Storage-categorie op een actief productiecluster
Test-Cluster -Node "SRV-HV01", "SRV-HV02" `
    -Include "Inventory", "Network", "System Configuration", "Cluster Configuration" `
    -ReportName "C:\ClusterReports\Validatie-Netwerk-2026-12"
```

Wanneer een test waarschuwingen geeft over ontbrekende updates of netwerkinstellingen, vergelijk je de geinstalleerde hotfixes en netwerkadapters direct tussen de nodes via PowerShell.

```powershell safe
$hf1 = (Get-HotFix -ComputerName "SRV-HV01").HotFixID
$hf2 = (Get-HotFix -ComputerName "SRV-HV02").HotFixID
Compare-Object -ReferenceObject $hf1 -DifferenceObject $hf2
```

## Voorbeeld

Onderstaande voorbeelduitvoer op testserver `SRV-HV01.contoso.local` toont de uitvoer van `Test-Cluster` en het controleren van de gegenereerde rapportbestanden.

```text output
PS C:\> Test-Cluster -Node "SRV-HV01", "SRV-HV02" -Include "Inventory","Network","System Configuration" -ReportName "C:\ClusterReports\Validatie-Netwerk-2026-12"

WARNING: System Configuration - Validate Software Update Levels: Node SRV-HV02 is missing update KB5046617.
WARNING: Network - Validate Network Communication: Only one network interface pair is configured between nodes.

Mode                 LastWriteTime         Length Name
----                 -------------         ------ ----
-a----         9-12-2026     17:05         482910 Validatie-Netwerk-2026-12.mht
```

## Veelvoorkomende fouten

- **Storage-tests falen op gedeelde iSCSI- of FC-schijven:** Multipath I/O (MPIO) is niet op alle nodes geconfigureerd, waardoor dezelfde LUN meerdere keren zichtbaar is. Installeer en configureer de feature `Multipath-IO` op elke node.
- **Netwerkvalidatie geeft `Failed` op UDP/TCP 3343:** De Windows Defender Firewall-regels voor Failover Clustering staan uit of een tussenliggende firewall blokkeert cluster-heartbeats. Controleer de firewallregels op beide nodes.
- **Waarschuwingen negeren zonder oorzaak te beoordelen:** Hoewel een cluster met warnings aangemaakt kan worden, wijst een warning op `Validate Network Communication` (hoge latency of pakketverlies) vaak op toekomstige onverwachte failovers.
- **Rapport niet kunnen vinden na uitvoering:** Zonder `-ReportName` slaat `Test-Cluster` het rapport standaard op in `%SystemRoot%\Cluster\Reports` op de node waar het commando is gestart.

## Controle achteraf

Controleer de gegenereerde rapporten in de uitvoermap en controleer of het clusterlogboek geen resterende configuratiefouten meldt.

```powershell safe
Get-ChildItem -Path "C:\ClusterReports" -Filter "*.mht" |
    Select-Object Name, LastWriteTime, Length
Get-ClusterNetwork | Select-Object Name, State, Role, Address, AddressMask
```

Open het `.mht`-rapport in Microsoft Edge (IE-modus indien nodig) of bekijk de bijbehorende `.xml`-samenvatting en bevestig dat alle verplichte categorieën op `Success` staan en eventuele `Warning`-meldingen gedocumenteerd of opgelost zijn.
---
id: wsrv-windows-containers-process-hyperv-isolation
title: Windows Server Containers: Process Isolation versus Hyper-V Isolation en beheer
category: windows-server
subcategory: Containers
description: Vergelijk Process Isolation en Hyper-V Isolation voor Windows Server Containers en beheer containers, netwerken en isolatiemodi via PowerShell en CLI.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Containers, Hyper-V, PowerShell]
tags: [windows containers, process isolation, hyper-v isolation, containerd, hns, nanoserver, servercore, virtualisatie, powershell]
wp: [P2-K1-W1, B1-K2-W1]
related: [wsrv-hyperv-nested-virtualization, wsrv-hyperv-dynamic-memory-numa, windows-server-hyper-v-set-qos-netwerk]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server ondersteunt twee isolatiemodi voor het draaien van Windows Containers: **Process Isolation** en **Hyper-V Isolation**. Beide modi gebruiken dezelfde containerimages (zoals `nanoserver` en `servercore`) en dezelfde beheercommando's, maar verschillen sterk in kerneldeling, versiecompatibiliteit en beveiligingsgrens.

Bij Process Isolation delen alle containers de Windows-kernel van de hostserver, vergelijkbaar met Linux-containers. Dit biedt maximale dichtheid en minimale overhead, maar vereist dat de host-OS-versie compatibel is met de containerimage-versie. Bij Hyper-V Isolation draait elke container in een eigen lichtgewicht, geoptimaliseerde utility-VM met een eigen Windows-kernel. Dat geeft een hardware-afgedwongen beveiligingsgrens (geschikt voor multi-tenant workloads) en maakt het mogelijk om oudere containerimages (zoals Windows Server 2019-images) op een Windows Server 2022/2025-host te draaien.

| Eigenschap | Process Isolation | Hyper-V Isolation |
| --- | --- | --- |
| Kernel | Gedeeld met de host | Eigen kernel in lichtgewicht utility-VM |
| Host-rollen vereist | `Containers` | `Containers` + `Hyper-V` |
| OS-versiecompatibiliteit | Moet overeenkomen (LTSC-match) | Neerwaarts compatibel met oudere images |
| Opstartsnelheid en geheugen | Zeer snel, laag RAM-verbruik | Iets trager, extra RAM-overhead per container |
| Beveiligingsgrens | Namespace- en procesisolatie | Hardwarematige hypervisor-isolatie |

Op moderne Windows Server-installaties wordt `containerd` (vaak in combinatie met Kubernetes of `nerdctl`) of Docker Engine als container-runtime ingezet boven op de Host Compute Service (`vmcompute`) en Host Networking Service (`hns`).

## Stappenplan

Controleer eerst welke container-gerelateerde Windows-features en services op de server aanwezig zijn.

```powershell safe
Get-WindowsFeature -Name Containers, Hyper-V | Select-Object Name, InstallState
Get-Service -Name vmcompute, hns, containerd, docker -ErrorAction SilentlyContinue |
    Select-Object Name, Status, StartType
```

Installeer de benodigde Windows-features. Voor uitsluitend Process Isolation volstaat `Containers`; voor Hyper-V Isolation installeer je ook `Hyper-V`.

```powershell change admin
Install-WindowsFeature -Name Containers, Hyper-V -IncludeManagementTools -Restart
```

Na het installeren van een container-runtime (zoals Docker Engine of `containerd`) start je een container met Process Isolation of expliciet met Hyper-V Isolation. Onderstaand voorbeeld gebruikt de standaard Docker CLI-vlag `--isolation`.

```cmd admin
:: Container starten met Process Isolation (gedeelde host-kernel)
docker run -d --name web-process --isolation=process -p 8080:80 mcr.microsoft.com/windows/servercore/iis:windowsservercore-ltsc2022

:: Container starten met Hyper-V Isolation (eigen utility-VM)
docker run -d --name web-hyperv --isolation=hyperv -p 8081:80 mcr.microsoft.com/windows/servercore/iis:windowsservercore-ltsc2022
```

Inspecteer op hostniveau de actieve Host Networking Service (HNS)-netwerken en draaiende compute-processen via Windows-beheertools.

```powershell safe
Get-HnsNetwork | Select-Object Name, Type, Subnets
hcsdiag list
```

## Voorbeeld

Onderstaande voorbeelduitvoer op testserver `SRV-CNT01.contoso.local` toont de geïnstalleerde features, actieve container-services en het verschil in isolatiemodus bij `docker inspect`.

```text output
PS C:\> Get-WindowsFeature -Name Containers, Hyper-V | Select-Object Name, InstallState

Name       InstallState
----       ------------
Containers    Installed
Hyper-V       Installed

PS C:\> docker inspect -f "{{.Name}} -> {{.HostConfig.Isolation}}" web-process web-hyperv
/web-process -> process
/web-hyperv -> hyperv

PS C:\> Get-HnsNetwork | Select-Object Name, Type

Name Type
---- ----
nat  NAT
```

## Veelvoorkomende fouten

- **Foutmelding `The container operating system does not match the host operating system`:** Je probeert een containerimage van een andere Windows Server-versie (bijvoorbeeld LTSC 2019) te starten met `--isolation=process` op een LTSC 2022/2025-host. Gebruik `--isolation=hyperv` of kies een image met bijpassende LTSC-tag.
- **Hyper-V Isolation start niet binnen een VM:** Als de containerhost zelf een virtuele machine is, moet Nested Virtualization (`ExposeVirtualizationExtensions`) zijn ingeschakeld op de onderliggende hypervisor.
- **Geen netwerkverkeer van of naar containers:** De service `hns` draait niet of de interne `nat`-switch heeft een subnetconflict met het bedrijfsnetwerk. Controleer met `Get-HnsNetwork` en configureer zo nodig een custom subnet.
- **Container-runtime niet aanwezig na `Install-WindowsFeature Containers`:** De Windows-feature installeert alleen de OS-primitieven (`vmcompute` en `hns`), niet automatisch `containerd` of Docker Engine. Installeer de gewenste runtime apart.

## Controle achteraf

Controleer dat de container-services draaien, dat containers gezond actief zijn en dat de gewenste isolatiemodus wordt toegepast.

```powershell safe
Get-Service -Name vmcompute, hns | Select-Object Name, Status, StartType
Get-HnsEndpoint | Select-Object Name, IPAddress, MacAddress, State
```

Controleer in de uitvoer dat `vmcompute` en `hns` de status `Running` hebben en dat elke draaiende container een actief HNS-endpoint met een geldig IP-adres heeft gekregen.
