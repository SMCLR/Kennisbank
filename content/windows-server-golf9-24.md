---
id: wsrv-2025-ad-32k-database-page-size
title: Active Directory 32k database page size in Windows Server 2025
category: windows-server
subcategory: Active Directory
description: Activeer en controleer de optionele 32k database page size voor Active Directory in Windows Server 2025 voor betere schaalbaarheid.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, ESE]
tags: [active directory, windows server 2025, 32k page size, ntds.dit, ese database, forest functional level, optionele functie, powershell]
wp: [P2-K1-W1, P2-K1-W2]
related: [ad-functional-level-verhogen, ad-ntds-database-onderhoud, wsrv-2025-ad-numa-schaling-dc]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sinds Windows 2000 gebruikt de Active Directory-database (`ntds.dit`) standaard een paginagrootte van 8 KB in de Extensible Storage Engine (ESE). In grote omgevingen leidde dit tot harde limieten, zoals maximaal circa 1.200 waarden voor niet-gekoppelde multi-valued attributen en een beperkte maximale sleutelgrootte bij complexe queries. Windows Server 2025 introduceert ondersteuning voor een 32 KB database page size.

Nieuwe forests die op Windows Server 2025 worden aangemaakt gebruiken standaard direct 32 KB-pagina's. Bestaande geüpgradede forests blijven compatibel met 8 KB totdat alle domeincontrollers op Windows Server 2025 draaien, het Forest Functional Level op `Windows2025Forest` staat en je de optionele functie handmatig inschakelt.

| Eigenschap | 8 KB page size (legacy) | 32 KB page size (WS2025) |
| --- | --- | --- |
| Standaard bij nieuw WS2025-forest | Nee | Ja |
| Niet-gekoppelde multi-valued attributen | Circa 1.200 waarden | Circa 3.200+ waarden |
| Minimale DC-versie in forest | Windows Server 2016+ | Windows Server 2025 (alle DC's) |
| Omkeerbaar na activering | N.v.t. | Nee (permanent voor het forest) |

Voordat je de functie inschakelt, moet je zeker weten dat er geen oudere domeincontrollers meer in het forest aanwezig zijn en dat je back-up- en herstelprocedures getest zijn op Windows Server 2025.

## Stappenplan

Controleer eerst het huidige Forest Functional Level en verifieer dat elke domeincontroller in het forest op Windows Server 2025 draait.

```powershell safe
Import-Module ActiveDirectory
Get-ADForest | Select-Object Name, ForestMode, SchemaMaster
Get-ADDomainController -Filter * | Select-Object HostName, OperatingSystem, OperatingSystemVersion
```

Controleer daarna de status van de optionele 32k-functie in het forest. Als `EnabledScopes` leeg is, gebruikt het forest nog 8 KB-pagina's.

```powershell safe
Get-ADOptionalFeature -Filter 'Name -like "*32k*"' |
    Select-Object Name, FeatureGUID, RequiredForestMode, EnabledScopes
```

Activeer vervolgens de optionele functie op forestniveau. Deze actie vereist Enterprise Admins-rechten en kan niet ongedaan worden gemaakt.

```powershell danger admin
Enable-ADOptionalFeature `
    -Identity 'Database 32k pages feature' `
    -Scope ForestOrConfigurationSet `
    -Target 'contoso.local' `
    -Confirm:$true
```

## Voorbeeld

Onderstaande uitvoer laat de controle van het forest en de status van de optionele functie zien op domeincontroller `SRV-DC01.contoso.local` na activatie.

```text output
PS C:\> Get-ADForest | Select-Object Name, ForestMode

Name          ForestMode
----          ----------
contoso.local Windows2025Forest

PS C:\> Get-ADOptionalFeature -Filter 'Name -like "*32k*"' | Select-Object Name, RequiredForestMode, EnabledScopes

Name                       RequiredForestMode EnabledScopes
----                       ------------------ -------------
Database 32k pages feature Windows2025Forest  {CN=Partitions,CN=Configuration,DC=contoso,DC=local}
```

## Veelvoorkomende fouten

- **Oudere domeincontroller nog aanwezig in een child-domein:** De activatie mislukt zolang er nog een Windows Server 2019- of 2022-DC in het forest actief is. Demoteer of upgrade eerst alle DC's.
- **Forest Functional Level niet verhoogd:** Alleen het upgraden van het besturingssysteem is onvoldoende; het forest moet expliciet op `Windows2025Forest` staan via `Set-ADForestMode`.
- **Onvoldoende machtigingen bij `Enable-ADOptionalFeature`:** Domain Admins-rechten volstaan niet; voer de opdracht uit met een account dat lid is van Enterprise Admins.
- **Verwachting dat bestaande databasebestanden direct krimpen:** De overgang naar 32 KB-pagina's vergroot de capaciteit per pagina en vraagt voldoende vrije schijfruimte op het NTDS-volume voor interne conversie en transactielogboeken.

## Controle achteraf

Verifieer na de activering dat `EnabledScopes` de configuratiepartitie bevat en controleer de AD-replicatie tussen alle domeincontrollers.

```powershell safe
Get-ADOptionalFeature -Identity 'Database 32k pages feature' | Select-Object Name, EnabledScopes
Get-ADReplicationPartnerMetadata -Target * -Partition * |
    Select-Object Server, Partner, LastReplicationSuccess, LastReplicationResult
```

Controleer in de uitvoer dat `EnabledScopes` gevuld is met `CN=Partitions,CN=Configuration,...` en dat `LastReplicationResult` overal `0` teruggeeft zonder replicatiefouten in het `Directory Service`-gebeurtenislogboek.
---
id: wsrv-2025-ad-numa-schaling-dc
title: Active Directory NUMA-optimalisatie en multi-CPU-schaling in Windows Server 2025
category: windows-server
subcategory: Active Directory
description: Analyseer NUMA-topologie, processorgroepen en LSASS-belasting op Windows Server 2025 domeincontrollers voor optimale multi-CPU-schaling.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Hyper-V]
tags: [active directory, windows server 2025, numa, cpu schaling, processorgroepen, lsass, prestaties, hyper-v]
wp: [P2-K1-W1, P2-K2-W1]
related: [wsrv-2025-ad-32k-database-page-size, ad-ntds-database-onderhoud, ad-functional-level-verhogen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In eerdere versies van Windows Server was Active Directory Domain Services (AD DS) niet NUMA-bewust en bleef de werklast beperkt tot één processorgroep van maximaal 64 logische processors. Op zware fysieke of gevirtualiseerde domeincontrollers met meer dan 64 cores bleven extra CPU's daardoor onbenut tijdens piekbelasting door LDAP-queries en Kerberos-authenticaties.

Windows Server 2025 maakt AD DS volledig NUMA-bewust (Non-Uniform Memory Access) en benut meerdere processorgroepen. Hierdoor verdeelt `lsass.exe` threads en geheugentoegang efficiënter over lokale NUMA-knooppunten, wat geheugenlatentie verlaagt en de doorvoer van grote domeincontrollers sterk verhoogt.

| Aspect | Windows Server 2022 en ouder | Windows Server 2025 |
| --- | --- | --- |
| Maximale CPU-schaal AD DS | 1 processorgroep (max. 64 logical processors) | Meerdere processorgroepen (>64 logical processors) |
| NUMA-bewustzijn in AD DS | Beperkt / niet NUMA-bewust | Volledig NUMA-bewust voor threads en geheugen |
| Virtualisatie-aandachtspunt | vNUMA vaak secundair voor DC's | Correcte vNUMA-topologie in Hyper-V cruciaal |
| Primair doelproces | `lsass.exe` | `lsass.exe` (gespreid over NUMA-nodes) |

Hoewel de NUMA-optimalisatie automatisch actief is op Windows Server 2025, behaal je het maximale rendement alleen wanneer de fysieke BIOS/UEFI-instellingen en eventuele Hyper-V vNUMA-configuratie kloppen.

## Stappenplan

Inventariseer eerst het aantal fysieke sockets, cores, logische processors en beschikbare NUMA-geheugenknooppunten op de domeincontroller.

```powershell safe
Get-CimInstance -ClassName Win32_Processor |
    Select-Object DeviceID, Name, NumberOfCores, NumberOfLogicalProcessors

Get-Counter -Counter '\NUMA Node Memory(*)\Available MBytes' |
    Select-Object -ExpandProperty CounterSamples |
    Select-Object InstanceName, CookedValue
```

Meet daarna de actuele belasting van `lsass.exe` en de LDAP- en Kerberos-verwerking via Performance Counters om te bepalen of de belasting gelijkmatig over de processorcores verdeeld is.

```powershell safe
Get-Process -Name lsass | Select-Object Name, Id, @{Name='Threads';Expression={$_.Threads.Count}}, WorkingSet64

Get-Counter -Counter @(
    '\Processor Information(_Total)\% Processor Time',
    '\DirectoryServices(NTDS)\LDAP Searches/sec',
    '\DirectoryServices(NTDS)\LDAP Client Sessions'
) -SampleInterval 2 -MaxSamples 3
```

Draait de domeincontroller als virtuele machine op Hyper-V, controleer en aligneer dan de virtuele NUMA-topologie op de Hyper-V-host zodat de VM-configuratie aansluit op de fysieke NUMA-nodes.

```powershell change admin
# Uitvoeren op de Hyper-V-host terwijl de VM uitstaat
Get-VMProcessor -VMName "SRV-DC01" |
    Select-Object VMName, Count, MaximumCountPerNumaNode, MaximumCountPerNumaSocket

Set-VMProcessor -VMName "SRV-DC01" -Count 16 -MaximumCountPerNumaNode 8 -MaximumCountPerNumaSocket 1
```

## Voorbeeld

Onderstaande voorbeelduitvoer op een fysieke domeincontroller `SRV-DC01.contoso.local` met twee NUMA-knooppunten toont de processorindeling en beschikbaar geheugen per NUMA-node.

```text output
PS C:\> Get-CimInstance -ClassName Win32_Processor | Select-Object DeviceID, NumberOfCores, NumberOfLogicalProcessors

DeviceID NumberOfCores NumberOfLogicalProcessors
-------- ------------- -------------------------
CPU0                32                        64
CPU1                32                        64

PS C:\> (Get-Counter '\NUMA Node Memory(*)\Available MBytes').CounterSamples | Select-Object InstanceName, CookedValue

InstanceName CookedValue
------------ -----------
0                  58412
1                  59104
_total            117516
```

## Veelvoorkomende fouten

- **Dynamic Memory ingeschakeld op een virtuele DC:** Bij Hyper-V schakelt Dynamic Memory vaak een statische vNUMA-topologie uit. Gebruik voor grote domeincontrollers altijd vast toegewezen geheugen.
- **NUMA Node Interleaving ingeschakeld in BIOS/UEFI:** Wanneer hardware-interleaving actief is, ziet Windows slechts één groot geheugengebied en kan AD DS geen lokale NUMA-optimalisatie toepassen.
- **Te kleine VM zonder noodzaak over meerdere NUMA-nodes spreiden:** Geef een DC met 4 of 8 vCPU's niet kunstmatig meerdere virtuele NUMA-nodes; houd kleine VM's binnen één NUMA-node om cross-node latentie te vermijden.
- **Vergeten dat CPU-limieten van applicaties of monitoringtools niet meeschalen:** Oudere monitoring-agents lezen soms alleen processorgroep 0 uit; gebruik `\Processor Information(*)` in plaats van de verouderde `\Processor(*)`-counters.

## Controle achteraf

Controleer na het aanpassen van de VM- of serverconfiguratie of alle NUMA-nodes zichtbaar zijn en of de AD-services foutloos draaien.

```powershell safe
Get-Service -Name NTDS, Netlogon, Kdc | Select-Object Name, Status, StartType
Get-Counter '\Processor Information(*)\Processor Frequency' |
    Select-Object -ExpandProperty CounterSamples |
    Select-Object InstanceName, CookedValue |
    Select-Object -First 8
```

Verifieer dat de `InstanceName`-waarden bij `\Processor Information(*)` meerdere processorgroepen tonen (zoals `0,0` en `1,0` bij >64 threads) en dat `NTDS`, `Netlogon` en `Kdc` de status `Running` hebben.
---
id: wsrv-2025-smb-signing-standaard-afdwingen
title: SMB-signing standaard ingeschakeld in Windows Server 2025
category: windows-server
subcategory: Netwerk en Bestandsservices
description: Begrijp de standaard verplichte SMB-signing in Windows Server 2025, spoor incompatibele legacy-clients op en beheer uitzonderingen veilig.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, SMB, Netwerkbeveiliging]
tags: [smb signing, windows server 2025, smb3, relay attack, netwerkbeveiliging, fileserver, auditing, powershell]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-server-smb-signing-diagnose, windows-server-hardening-checklist, wsrv-2025-kerberos-aes-sha256-384-ondersteuning]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Windows Server 2025 is SMB-signing standaard verplicht voor alle uitgaande SMB-verbindingen op de client en wordt SMB-signing sterk afgedwongen om NTLM-relay-aanvallen en man-in-the-middle-manipulatie te blokkeren. Daarnaast is onveilige guest-fallback (`EnableInsecureGuestLogons`) standaard uitgeschakeld.

Voor moderne Windows-clients en -servers verloopt dit transparant, maar oudere NAS-apparaten, multifunctionele printers of Linux-Samba-servers zonder SMB-signing kunnen plotseling geen verbinding meer maken. Door eerst te auditeren en gericht te migreren voorkom je verstoringen zonder de algehele serverbeveiliging onnodig te verzwakken.

| Instelling | Cmdlet | Standaard WS2025 | Effect |
| --- | --- | --- | --- |
| `RequireSecuritySignature` (Client) | `Get-SmbClientConfiguration` | `True` | Vereist ondertekening voor uitgaande SMB-verbindingen |
| `RequireSecuritySignature` (Server) | `Get-SmbServerConfiguration` | `True` (DC/verhard) | Weigert clients die geen SMB-signing ondersteunen |
| `EnableInsecureGuestLogons` | `Get-SmbClientConfiguration` | `False` | Blokkeert anonieme guest-fallback naar shares |
| `AuditClientDoesNotSupportSigning` | `Get-SmbServerConfiguration` | `False` (optioneel) | Logt clients die geen SMB-signing ondersteunen |

Schakel verplichte SMB-signing nooit globaal uit voor een hele omgeving. Gebruik auditlogboeken om precies te zien welk legacy-apparaat problemen geeft en werk de configuratie bij voorkeur op het doelapparaat bij.

## Stappenplan

Controleer eerst de huidige SMB-client- en SMB-serverinstellingen op de Windows Server 2025-machine.

```powershell safe
Get-SmbClientConfiguration |
    Select-Object RequireSecuritySignature, EnableSecuritySignature, EnableInsecureGuestLogons

Get-SmbServerConfiguration |
    Select-Object RequireSecuritySignature, EnableSecuritySignature, EncryptData
```

Controleer vervolgens actieve uitgaande SMB-verbindingen en bekijk de SMB-beveiligingslogboeken om te zien of verbindingen geweigerd worden door ontbrekende ondertekening.

```powershell safe
Get-SmbConnection | Select-Object ServerName, ShareName, Dialect, Signed, Encrypted

Get-WinEvent -LogName 'Microsoft-Windows-SMBClient/Security' -MaxEvents 20 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Als een Windows Server 2025-server tijdelijk verbinding moet maken met een verouderde NAS die SMB-signing nog niet ondersteunt, kun je een tijdelijke uitzondering op de SMB-client configureren. Documenteer dit altijd als tijdelijke mitigatie.

```powershell change admin
# Tijdelijke uitzondering op SMB-client (alleen indien doel-NAS geen signing ondersteunt)
Set-SmbClientConfiguration -RequireSecuritySignature $false -Force

# SMB-signing op de fileserver zelf juist expliciet afdwingen
Set-SmbServerConfiguration -RequireSecuritySignature $true -Force
```

## Voorbeeld

Onderstaande uitvoer op fileserver `SRV-FS01.contoso.local` toont de SMB-status en een overzicht van actieve ondertekende verbindingen.

```text output
PS C:\> Get-SmbClientConfiguration | Select-Object RequireSecuritySignature, EnableInsecureGuestLogons

RequireSecuritySignature EnableInsecureGuestLogons
------------------------ -------------------------
                    True                     False

PS C:\> Get-SmbConnection | Select-Object ServerName, ShareName, Dialect, Signed, Encrypted

ServerName            ShareName Dialect Signed Encrypted
----------            --------- ------- ------ ---------
SRV-BK01.contoso.local Backups  3.1.1     True     False
SRV-DC01.contoso.local SYSVOL   3.1.1     True     False
```

## Veelvoorkomende fouten

- **Toegang geweigerd op een oudere NAS of scan-to-folder:** Oudere Samba- of NAS-firmware heeft SMB-signing vaak standaard uitstaan. Schakel `server signing = mandatory` of SMBv3-signing in op de NAS in plaats van Windows te verzwakken.
- **Verwarring tussen SMB-signing en SMB-encryptie:** Signing garandeert integriteit en authenticiteit van pakketten, maar versleutelt de inhoud niet. Gebruik voor vertrouwelijke shares daarnaast `Set-SmbShare -EncryptData $true`.
- **GPO overschrijft lokale PowerShell-wijziging:** Wanneer het beleid *Microsoft network client: Digitally sign communications (always)* via Group Policy wordt afgedwongen, herstelt `gpupdate` de lokale instelling weer.
- **Prestatie-impact verkeerd ingeschat:** Moderne CPU's met AES-NI ondersteunen AES-128-GMAC in SMB 3.1.1, waardoor de CPU-overhead van SMB-signing in Windows Server 2025 minimaal is.

## Controle achteraf

Controleer na het aanpassen van de NAS of het beleid of alle verbindingen ondertekend tot stand komen zonder nieuwe foutmeldingen in het beveiligingslogboek.

```powershell safe
Get-SmbConnection | Where-Object { -not $_.Signed }
Get-SmbServerConfiguration | Select-Object RequireSecuritySignature, EnableSecuritySignature
```

De eerste opdracht hoort geen resultaten terug te geven wanneer alle actieve verbindingen ondertekend zijn. Verifieer daarnaast dat `RequireSecuritySignature` op `True` staat op kritieke fileservers en domeincontrollers.
---
id: wsrv-2025-nvme-storage-prestaties-refs
title: Native NVMe-opslagprestaties en ReFS-deduplicatie in Windows Server 2025
category: windows-server
subcategory: Opslag en Bestandssystemen
description: Benut de nieuwe native NVMe-opslagstack en ReFS-deduplicatie en -compressie in Windows Server 2025 voor hoge IOPS en opslagbesparing.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, ReFS, NVMe, Storage]
tags: [windows server 2025, nvme, refs, deduplicatie, compressie, opslagprestaties, iops, powershell]
wp: [P2-K1-W1, P2-K2-W1]
related: [windows-server-storage-spaces-dedup, wsrv-2025-gpu-partitioning-hyperv, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server 2025 introduceert een herschreven native NVMe-opslagstack die de traditionele SCSI-vertaallaag omzeilt. Hierdoor dalen CPU-gebruik en I/O-latentie aanzienlijk en stijgt het aantal haalbare IOPS op moderne NVMe-schijven sterk, met name bij Hyper-V-clusters, databases en Storage Spaces Direct.

Daarnaast biedt Windows Server 2025 native deduplicatie en compressie voor het Resilient File System (ReFS). Waar deduplicatie voorheen vooral op NTFS werd ingezet, kun je nu ook ReFS-volumes voor VHDX-bestanden, back-ups en archieven automatisch ontdubbelen en comprimeren zonder verlies van ReFS-integriteitsfuncties.

| Functie | Voordeel in Windows Server 2025 | Typisch gebruiksscenario |
| --- | --- | --- |
| Native NVMe-stack | Hogere IOPS en lagere CPU-belasting | Hyper-V VM-opslag, SQL Server, S2D |
| ReFS Deduplicatie (`Dedup`) | Elimineert identieke datablokken | VHDX-bibliotheken, back-updoelen |
| ReFS Compressie (`Compress`) | Comprimeert koude of goed comprimeerbare data | Logbestanden, archieven |
| Gecombineerd (`DedupAndCompress`) | Maximale capaciteitsbesparing op ReFS | Gemengde virtualisatie- en archiefvolumes |

Let op dat ReFS-deduplicatie als achtergrondtaak draait; plan de verwerking buiten piekuren op zwaar belaste productieservers.

## Stappenplan

Controleer eerst welke fysieke NVMe-schijven en ReFS-volumes op de server aanwezig zijn.

```powershell safe
Get-PhysicalDisk | Select-Object FriendlyName, BusType, MediaType, HealthStatus, @{Name='SizeGB';Expression={[math]::Round($_.Size/1GB, 0)}}
Get-Volume | Where-Object { $_.DriveLetter } | Select-Object DriveLetter, FileSystemLabel, FileSystem, SizeRemaining, Size
```

Indien je een nieuwe schijf of partitie voor ReFS wilt voorbereiden, formatteer het doelvolume met ReFS en schakel vervolgens ReFS-deduplicatie en -compressie in.

```powershell change admin
# Alleen op een leeg of nieuw datavolume uitvoeren (niet op C:)
# Format-Volume -DriveLetter E -FileSystem ReFS -NewFileSystemLabel "VMData" -Confirm:$true

Enable-ReFSDedup -Volume "E:" -Type DedupAndCompress
Set-ReFSDedupSchedule -Volume "E:" -Start ([datetime]"02:00") -Duration ([timespan]::FromHours(4)) -Days Saturday, Sunday
```

Start desgewenst direct een eenmalige deduplicatietaak in een test- of onderhoudsvenster om de besparing te meten.

```powershell change admin
Start-ReFSDedupJob -Volume "E:" -Duration ([timespan]::FromHours(2))
```

## Voorbeeld

Onderstaande uitvoer op virtualisatieserver `SRV-HV01.contoso.local` toont de gedetecteerde NVMe-schijf en de status van ReFS-deduplicatie op volume `E:`.

```text output
PS C:\> Get-PhysicalDisk | Select-Object FriendlyName, BusType, MediaType, HealthStatus

FriendlyName             BusType MediaType HealthStatus
------------             ------- --------- ------------
NVMe Enterprise SSD 01   NVMe    SSD       Healthy
NVMe Enterprise SSD 02   NVMe    SSD       Healthy

PS C:\> Get-ReFSDedupStatus -Volume "E:"

Volume           : E:
DedupMode        : DedupAndCompress
SavingsRate      : 42.6
SavedSpace       : 682451206144
LastRunTime      : 06-12-2026 02:00:14
LastRunDuration  : 00:48:19
```

## Veelvoorkomende fouten

- **NVMe-schijf draait nog via een RAID-controller in SCSI-modus:** Een hardware-RAID-controller die NVMe-schijven als virtuele SCSI-schijven aanbiedt, voorkomt het gebruik van de native NVMe-stack. Gebruik HBA/passthrough-modus waar mogelijk.
- **ReFS-deduplicatie inschakelen op het systeemvolume:** Deduplicatie is bedoeld voor datavolumes, niet voor `C:`. Schakel de functie uitsluitend in op aparte datapartities.
- **Onvoldoende RAM tijdens deduplicatietaken:** Grote ReFS-volumes vereisen extra geheugen tijdens het berekenen van blokhashes. Monitor het beschikbare geheugen bij het plannen van grote jobs.
- **Verouderde NVMe-firmware of stuurprogramma's:** Gebruik gecertificeerde Windows Server 2025-stuurprogramma's en recente schijffirmware om stabiele prestaties onder de native NVMe-stack te garanderen.

## Controle achteraf

Controleer na het voltooien van de taak de bespaarde schijfruimte, de status van de planning en de schijfprestaties.

```powershell safe
Get-ReFSDedupStatus -Volume "E:"
Get-ReFSDedupSchedule -Volume "E:"
Get-Counter -Counter '\PhysicalDisk(*)\Avg. Disk sec/Transfer' -SampleInterval 2 -MaxSamples 2
```

Verifieer dat `SavedSpace` en `SavingsRate` toenemen zonder dat `Avg. Disk sec/Transfer` op het productievolume onacceptabel oploopt tijdens reguliere werktijden.
---
id: wsrv-2025-gpu-partitioning-hyperv
title: Hyper-V GPU Partitioning (GPU-P) en live migration in Windows Server 2025
category: windows-server
subcategory: Virtualisatie en Hyper-V
description: Configureer GPU Partitioning (GPU-P) voor Hyper-V virtuele machines in Windows Server 2025 inclusief voorbereiding voor live migration.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Hyper-V, GPU-P]
tags: [hyper-v, gpu-p, gpu partitioning, live migration, windows server 2025, virtualisatie, ai workloads, powershell]
wp: [P2-K1-W1, P2-K1-W2]
related: [wsrv-2025-nvme-storage-prestaties-refs, wsrv-2025-ad-numa-schaling-dc, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met GPU Partitioning (GPU-P) in Hyper-V deel je één fysieke datacenter-GPU veilig over meerdere virtuele machines, waarbij elke VM een eigen geïsoleerde GPU-partitie krijgt. Windows Server 2025 breidt deze technologie uit met volledige productieondersteuning voor Failover Clustering en Live Migration van VM's met een toegewezen GPU-partitie.

Dit is vooral waardevol voor VDI-omgevingen, grafische werkbelastingen en AI-inferentie op gedeelde Hyper-V-hosts. Om GPU-P en Live Migration succesvol te gebruiken, moeten de fysieke GPU's partitionering ondersteunen (via SR-IOV/GPU-P-stuurprogramma's) en moeten alle clusternodes identieke GPU-hardware en stuurprogrammaversies hebben.

| Vereiste | Instelling | Reden |
| --- | --- | --- |
| Dynamisch geheugen | Uitgeschakeld (`$false`) | GPU-P vereist een vaste geheugentoewijzing |
| MMIO-ruimte | Low 1 GB / High 32 GB (of hoger) | Nodig voor GPU-adresruimte in gast-VM |
| `GuestControlledCacheTypes` | `$true` | Vereist voor correcte GPU-geheugencaching |
| `AutomaticStopAction` | `TurnOff` | Voorkomt ongeldige save-state met GPU-toewijzing |

Controleer vooraf in de UEFI/BIOS van de Hyper-V-host dat IOMMU (Intel VT-d of AMD-Vi) en SR-IOV zijn ingeschakeld.

## Stappenplan

Controleer eerst op de Hyper-V-host of er een partitioneerbare GPU wordt herkend door Windows Server 2025.

```powershell safe
Get-VMHostPartitionableGpu |
    Select-Object Name, ValidPartitionCounts, TotalVRAM, AvailableVRAM, CurrentPartitionCount
```

Schakel de doel-VM uit en stel de vereiste VM-eigenschappen (vast geheugen, MMIO-ruimte en stopactie) in voordat je de GPU-partitieadapter toevoegt.

```powershell change admin
$vmNaam = "SRV-AI01"

Stop-VM -Name $vmNaam -Force -ErrorAction SilentlyContinue
Set-VMMemory -VMName $vmNaam -DynamicMemoryEnabled $false
Set-VM -Name $vmNaam `
    -GuestControlledCacheTypes $true `
    -LowMemoryMappedIoSpace 1GB `
    -HighMemoryMappedIoSpace 32GB `
    -AutomaticStopAction TurnOff

Add-VMGpuPartitionAdapter -VMName $vmNaam
```

Start daarna de VM en voer indien gewenst een Live Migration uit naar een tweede Hyper-V-host met identieke GPU-hardware en -stuurprogramma's.

```powershell change admin
Start-VM -Name "SRV-AI01"

# Voorbeeld van Live Migration naar een tweede host met dezelfde GPU
Move-VM -Name "SRV-AI01" -DestinationHost "SRV-HV02.contoso.local"
```

## Voorbeeld

Onderstaande uitvoer op Hyper-V-host `SRV-HV01.contoso.local` toont een herkende partitioneerbare GPU en de gekoppelde GPU-adapter van VM `SRV-AI01`.

```text output
PS C:\> Get-VMHostPartitionableGpu | Select-Object ValidPartitionCounts, TotalVRAM, AvailableVRAM, CurrentPartitionCount

ValidPartitionCounts TotalVRAM   AvailableVRAM CurrentPartitionCount
-------------------- ---------   ------------- ---------------------
{1, 2, 4, 8}         25769803776   19327352832                     2

PS C:\> Get-VMGpuPartitionAdapter -VMName "SRV-AI01" | Select-Object VMName, Id, PartitionId, PartitionVfLuid

VMName   Id                                       PartitionId PartitionVfLuid
------   --                                       ----------- ---------------
SRV-AI01 Microsoft:8B2F14A0-51C2-4E91-9A10-01     1           00000000-00012A40
```

## Veelvoorkomende fouten

- **`Get-VMHostPartitionableGpu` geeft geen resultaat terug:** De geïnstalleerde GPU of het stuurprogramma ondersteunt geen server-GPU-P, of SR-IOV/IOMMU staat uit in de server-BIOS.
- **VM start niet met MMIO-fout:** `HighMemoryMappedIoSpace` is te klein voor de VRAM-grootte van de toegewezen GPU-partitie. Verhoog de waarde naar 32 GB of 64 GB.
- **Live Migration mislukt tussen twee Hyper-V-hosts:** De GPU-stuurprogrammaversie of het GPU-model verschilt tussen bron- en doelhost, of de doelhost heeft geen vrije GPU-partitie beschikbaar.
- **Gast-VM ziet de GPU niet in Apparaatbeheer:** Installeer het juiste gast-stuurprogramma van de GPU-leverancier in de virtuele machine (of controleer of de VM op een ondersteunde Windows-versie draait).

## Controle achteraf

Controleer op de Hyper-V-host dat de GPU-partitie actief is gekoppeld en verifieer binnen de gast-VM dat de GPU foutloos wordt herkend.

```powershell safe
Get-VMGpuPartitionAdapter -VMName "SRV-AI01" | Select-Object VMName, PartitionId, MinPartitionVRAM, MaxPartitionVRAM
Get-VM -Name "SRV-AI01" | Select-Object Name, State, ComputerName
```

Controleer in de gast-VM via `Get-PnpDevice -Class Display` dat de virtuele GPU de status `OK` heeft zonder foutcodes in Apparaatbeheer.
---
id: wsrv-2025-winget-server-pakketbeheer
title: Pakketbeheer op Windows Server met winget
category: windows-server
subcategory: Systeembeheer en Automatisering
description: Gebruik Windows Package Manager (winget) op Windows Server 2025 om beheertools stil te installeren, bij te werken en te exporteren.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, WinGet]
tags: [winget, pakketbeheer, windows server 2025, automatisering, software installatie, powershell, serverbeheer, upgrades]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-core-sconfig, wsrv-2025-sudo-for-windows-server, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server 2025 levert Windows Package Manager (`winget`) standaard mee op Desktop Experience-installaties. Hiermee installeer en update je beheertools zoals PowerShell 7, Git, Sysinternals of OpenSSH snel vanaf de opdrachtregel zonder handmatig installatiebestanden te downloaden via een browser.

Op Windows Server gelden wel specifieke beperkingen ten opzichte van Windows 11. De Microsoft Store-bron (`msstore`) is op servers niet beschikbaar, waardoor je primair werkt met de openbare `winget`-bron of een eigen interne REST-bron. Bovendien moet je op servers vrijwel altijd stille installatievlaggen gebruiken om interactieve pop-ups te vermijden.

| Opdracht | Functie | Belangrijke server-vlaggen |
| --- | --- | --- |
| `winget search` | Zoekt pakketten in geconfigureerde bronnen | `--source winget` |
| `winget install` | Installeert een pakket | `--silent --accept-package-agreements` |
| `winget upgrade` | Toont of installeert beschikbare updates | `--id <Id> --silent` |
| `winget export` | Exporteert geïnstalleerde pakketlijst naar JSON | `-o <pad>` |

Beperk het gebruik van publieke pakketbronnen op productieservers altijd volgens je wijzigingsbeleid en controleer de uitgever en pakket-ID voordat je iets installeert.

## Stappenplan

Controleer eerst of `winget` beschikbaar is en welke pakketbronnen actief zijn. Als `winget` ontbreekt of verouderd is, herstel je de installatie via de officiële PowerShell-module `Microsoft.WinGet.Client`.

```powershell safe
winget --version
winget source list
```

Zoek daarna het exacte pakket-ID op in de `winget`-bron en installeer het pakket volledig stil zonder interactieve vragen.

```powershell change admin
winget search --id Microsoft.PowerShell --source winget

winget install --id Microsoft.PowerShell `
    --source winget `
    --silent `
    --accept-package-agreements `
    --accept-source-agreements
```

Wil je de lijst met beheertools op een referentieserver vastleggen om deze reproduceerbaar op andere servers toe te passen, exporteer dan een JSON-manifest.

```powershell change admin
New-Item -Path "C:\Beheer" -ItemType Directory -Force | Out-Null
winget export -o "C:\Beheer\server-tools.json" --source winget
```

## Voorbeeld

Onderstaande uitvoer op beheerserver `SRV-MGMT01.contoso.local` toont de beschikbare bronnen en een stille installatie van PowerShell 7 via `winget`.

```text output
PS C:\> winget source list
Name   Argument
-------------------------------------------------------
winget https://cdn.winget.microsoft.com/cache

PS C:\> winget install --id Microsoft.PowerShell --source winget --silent --accept-package-agreements --accept-source-agreements
Found PowerShell [Microsoft.PowerShell] Version 7.4.6
This application is licensed to you by its owner.
Microsoft is not responsible for, nor does it grant any licenses to, third-party packages.
Downloading https://github.com/PowerShell/PowerShell/releases/download/v7.4.6/PowerShell-7.4.6-win-x64.msi
  ██████████████████████████████  105 MB / 105 MB
Successfully verified installer hash
Starting package install...
Successfully installed
```

## Veelvoorkomende fouten

- **`winget` wordt niet herkend op een Server Core-installatie:** Installeer de module `Microsoft.WinGet.Client` vanuit PowerShell Gallery en voer `Repair-WinGetPackageManager -AllUsers` uit, of gebruik een offline MSIX-bundel.
- **Installatie blijft hangen in een sessie zonder GUI:** Vergeet nooit `--silent`, `--accept-package-agreements` en `--accept-source-agreements`, omdat een interactieve prompt in WinRM/SSH niet zichtbaar is.
- **Foutmelding op `msstore`-bron:** Op Windows Server ontbreekt de Microsoft Store-infrastructuur. Geef altijd expliciet `--source winget` mee of verwijder de `msstore`-bron met `winget source remove msstore`.
- **Proxy of firewall blokkeert downloads:** `winget` downloadt manifesten van `cdn.winget.microsoft.com` en installatiebestanden rechtstreeks van de leverancier. Gebruik in gesloten netwerken een eigen interne pakketbron of lokale repository.

## Controle achteraf

Controleer na de installatie of het pakket in de pakketlijst staat en of er openstaande updates zijn.

```powershell safe
winget list --id Microsoft.PowerShell
winget upgrade --source winget
```

Verifieer dat de gewenste versie onder `Version` verschijnt en dat de geïnstalleerde tool (zoals `pwsh --version`) zonder fouten start.
---
id: wsrv-2025-sudo-for-windows-server
title: Sudo for Windows op Windows Server 2025 configureren
category: windows-server
subcategory: Systeembeheer en Automatisering
description: Schakel Sudo for Windows in op Windows Server 2025 en kies de juiste configuratiemodus voor veilig verhoogd opdrachtregelbeheer.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, Sudo, CLI]
tags: [sudo, sudo for windows, windows server 2025, uac, elevatie, opdrachtregel, beveiliging, powershell]
wp: [B1-K2-W1, B1-K2-W2]
related: [wsrv-2025-winget-server-pakketbeheer, windows-server-core-sconfig, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server 2025 bevat een ingebouwde `sudo.exe`-opdracht waarmee je vanuit een niet-verhoogde console een enkel commando met administratorrechten uitvoert. Dit voorkomt dat je hele PowerShell- of CMD-sessies onnodig als administrator open laat staan en sluit aan bij de werkwijze van Linux-beheerders.

Om veiligheidsredenen staat Sudo for Windows standaard uitgeschakeld. Via `sudo config` bepaal je of het verhoogde proces in een nieuw venster opent, zonder invoer in het huidige venster draait, of volledig inline in dezelfde terminal werkt.

| Modus | Commando | Registerwaarde (`Enabled`) | Veiligheidsprofiel |
| --- | --- | --- | --- |
| Uitgeschakeld | `sudo config --enable disable` | `0` | Hoogste beperking (standaard) |
| Nieuw venster | `sudo config --enable forceNewWindow` | `1` | Meest geïsoleerd; voorkomt invoerinjectie vanuit niet-verhoogde sessie |
| Invoer uitgeschakeld | `sudo config --enable disableInput` | `2` | Uitvoer in huidig venster, maar geen toetsenbordinvoer mogelijk |
| Inline | `sudo config --enable normal` | `3` | Hoogste gebruiksgemak (zoals Linux `sudo`), lager isolatieniveau |

Kies op gedeelde beheerservers bij voorkeur `forceNewWindow` of `disableInput`. Gebruik `normal` (inline) alleen wanneer je bewust het risico op procesinteractie binnen dezelfde console accepteert.

## Stappenplan

Controleer eerst of `sudo.exe` aanwezig is en welke configuratiemodus momenteel actief is.

```powershell safe
sudo --version
sudo config
```

Schakel Sudo for Windows vervolgens vanuit een verhoogde PowerShell-sessie (Run as Administrator) in op de gewenste modus.

```powershell change admin
# Veilige standaard voor beheerservers: nieuw venster
sudo config --enable forceNewWindow

# Alternatief voor volledig inline gebruik (vergelijkbaar met Linux)
# sudo config --enable normal
```

Test daarna vanuit een reguliere (niet-verhoogde) console of een beheercommando via `sudo` correct wordt uitgevoerd.

```cmd safe
sudo ipconfig /flushdns
```

## Voorbeeld

Onderstaande uitvoer op `SRV-MGMT01.contoso.local` laat het controleren van de configuratie, het inschakelen van de inline-modus en het opvragen van de registerwaarde zien.

```text output
PS C:\> sudo config
Sudo is currently disabled.

PS C:\> sudo config --enable normal
Sudo is now enabled in normal mode.

PS C:\> Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Sudo" -Name Enabled | Select-Object Enabled

Enabled
-------
      3
```

## Veelvoorkomende fouten

- **Toegang geweigerd bij `sudo config --enable`:** Het wijzigen van de sudo-configuratie vereist zelf een verhoogde (Administrator) terminal. Start PowerShell eenmalig als administrator om de modus in te stellen.
- **Verwarring met PowerShell-cmdlets:** `sudo` voert uitvoerbare bestanden uit (zoals `ipconfig`, `netsh` of `pwsh`), geen directe PowerShell-cmdlets. Gebruik voor cmdlets `sudo powershell -Command "Restart-Service Spooler"`.
- **Onbedoeld `sudo` gebruiken via SSH-sessie zonder UAC-ondersteuning:** In een externe SSH-sessie kan een interactieve UAC-prompt niet worden weergegeven; een gebruiker moet daarvoor al met de juiste sessierechten zijn aangemeld.
- **Geen verschil met een permanent verhoogde sessie op accounts zonder UAC:** Als UAC volledig is uitgeschakeld, biedt `sudo` geen extra bescherming. Laat UAC op servers altijd actief.

## Controle achteraf

Controleer na het instellen zowel de uitvoer van `sudo config` als de onderliggende registersleutel om te bevestigen dat de gewenste modus actief is.

```powershell safe
sudo config
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Sudo" -Name Enabled -ErrorAction SilentlyContinue
```

Controleer dat de waarde van `Enabled` overeenkomt met het gekozen beleid (`1` voor nieuw venster, `2` voor invoer uitgeschakeld, `3` voor inline of `0` wanneer je Sudo weer uitschakelt).
---
id: wsrv-2025-bluetooth-wifi-server-uitzetten
title: Bluetooth en Wi-Fi uitschakelen op Windows Server via PowerShell
category: windows-server
subcategory: Beveiliging en Hardening
description: Verklein het aanvalsoppervlak op Windows Server 2025 door onnodige Bluetooth-, Wi-Fi- en netwerkinterfaces via PowerShell uit te schakelen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, Hardening, Netwerk]
tags: [hardening, windows server 2025, bluetooth, wifi, netwerkadapters, pnpdevice, services, powershell]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-server-hardening-checklist, windows-server-core-sconfig, wsrv-2025-smb-signing-standaard-afdwingen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server 2025 ondersteunt standaard Bluetooth en Wi-Fi (Wireless LAN) voor edge- en vestigingsscenario's waar bekabeld netwerk of randapparatuur niet vanzelfsprekend is. Op reguliere datacenter- en kantoorservers vormen actieve draadloze interfaces en ongebruikte netwerkkaarten echter een onnodig aanvalsoppervlak.

Door draadloze apparaten, ongebruikte netwerkadapters en bijbehorende Windows-services gestructureerd via PowerShell uit te schakelen, voorkom je ongewenste verbindingen, onbedoelde routering over verkeerde interfaces en onnodig geheugen- of energieverbruik.

| Onderdeel | Inventarisatie-cmdlet | Uitschakel-cmdlet |
| --- | --- | --- |
| Netwerkadapters (Wi-Fi / ongebruikt) | `Get-NetAdapter` | `Disable-NetAdapter` |
| Bluetooth-apparaten | `Get-PnpDevice -Class Bluetooth` | `Disable-PnpDevice` |
| Draadloze services (`bthserv`, `WlanSvc`) | `Get-Service` | `Stop-Service` + `Set-Service -StartupType Disabled` |
| Wireless LAN-functie | `Get-WindowsFeature Wireless-Networking` | `Uninstall-WindowsFeature` |

Wees bij het uitschakelen van netwerkadapters op externe servers altijd extra voorzichtig dat je nooit de actieve beheerinterface (waarover je RDP- of WinRM-sessie loopt) uitschakelt.

## Stappenplan

Inventariseer eerst alle netwerkadapters, Bluetooth-apparaten en relevante draadloze services op de server.

```powershell safe
Get-NetAdapter | Select-Object Name, InterfaceDescription, Status, LinkSpeed
Get-PnpDevice -Class Bluetooth -ErrorAction SilentlyContinue | Select-Object Status, FriendlyName, InstanceId
Get-Service -Name bthserv, WlanSvc -ErrorAction SilentlyContinue | Select-Object Name, Status, StartType
```

Schakel vervolgens specifiek de draadloze netwerkadapter en Bluetooth-apparaten uit en zet de bijbehorende services op `Disabled`.

```powershell change admin
# Schakel alleen Wi-Fi-adapters uit (controleer eerst de exacte naam)
Get-NetAdapter | Where-Object { $_.Name -like "*Wi-Fi*" -or $_.InterfaceDescription -like "*Wireless*" } |
    Disable-NetAdapter -Confirm:$false

# Schakel aanwezige Bluetooth-hardware uit
Get-PnpDevice -Class Bluetooth -Status OK -ErrorAction SilentlyContinue |
    Disable-PnpDevice -Confirm:$false

# Stop en blokkeer Bluetooth- en WLAN-services
foreach ($svc in @("bthserv", "WlanSvc")) {
    if (Get-Service -Name $svc -ErrorAction SilentlyContinue) {
        Stop-Service -Name $svc -Force -ErrorAction SilentlyContinue
        Set-Service -Name $svc -StartupType Disabled
    }
}
```

Als de optionele serverfunctie `Wireless-Networking` geïnstalleerd is en niet nodig is, verwijder deze dan volledig.

```powershell change admin
if ((Get-WindowsFeature -Name Wireless-Networking).Installed) {
    Uninstall-WindowsFeature -Name Wireless-Networking
}
```

## Voorbeeld

Onderstaande uitvoer op edge-server `SRV-BR01.contoso.local` toont de uitgeschakelde Wi-Fi-adapter en de status van de draadloze services na uitvoering.

```text output
PS C:\> Get-NetAdapter | Select-Object Name, InterfaceDescription, Status

Name       InterfaceDescription                  Status
----       --------------------                  ------
Ethernet0  Intel(R) I350 Gigabit Network         Up
Wi-Fi      Intel(R) Wi-Fi 6E AX210 160MHz        Disabled

PS C:\> Get-Service -Name bthserv, WlanSvc -ErrorAction SilentlyContinue | Select-Object Name, Status, StartType

Name     Status StartType
----     ------ ---------
bthserv Stopped  Disabled
WlanSvc Stopped  Disabled
```

## Veelvoorkomende fouten

- **Per ongeluk de actieve management-NIC uitschakelen:** Filter nooit blind op `Status -ne 'Up'` zonder eerst de namen te inspecteren; een tijdelijk losgekoppelde backup- of iSCSI-adapter kan later wel nodig zijn.
- **Hardware schakelt weer in na firmware-update of driverinstallatie:** Combineer het uitschakelen in Windows bij voorkeur met het uitschakelen van ongebruikte onboard-radio's in de UEFI/BIOS.
- **Foutmelding dat `WlanSvc` niet bestaat:** Op servers waar de functie `Wireless-Networking` niet is geïnstalleerd, bestaat de service `WlanSvc` niet. Gebruik daarom altijd `-ErrorAction SilentlyContinue`.
- **Bluetooth-services op `Manual` laten staan:** Een service met opstarttype `Manual` kan door een applicatie of apparaatgebeurtenis alsnog gestart worden; kies daarom expliciet `Disabled`.

## Controle achteraf

Verifieer dat uitsluitend de gewenste bekabelde netwerkinterfaces actief zijn en dat draadloze apparaten en services uitgeschakeld blijven.

```powershell safe
Get-NetAdapter | Select-Object Name, Status, LinkSpeed
Get-PnpDevice -Class Bluetooth -ErrorAction SilentlyContinue | Select-Object Status, FriendlyName
Get-Service -Name bthserv, WlanSvc -ErrorAction SilentlyContinue | Select-Object Name, Status, StartType
```

Controleer in de uitvoer dat `Wi-Fi` op `Disabled` staat, Bluetooth-apparaten op `Error` of `Disabled` staan (uitgeschakeld door beheerder) en beide services de status `Stopped` en `Disabled` hebben.
---
id: wsrv-2025-pay-as-you-go-arc-licentie
title: Pay-as-you-go licentiëring voor Windows Server via Azure Arc
category: windows-server
subcategory: Hybride Cloud en Azure Arc
description: Begrijp en activeer Windows Server 2025 Pay-as-you-go licentiëring via Azure Arc als flexibel alternatief voor vaste volumelicenties.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Azure Arc, Licentiëring]
tags: [windows server 2025, pay-as-you-go, azure arc, licentiering, azcmagent, hybride cloud, slmgr, kostenbeheer]
wp: [P2-K1-W1, P2-K2-W2]
related: [windows-server-arc-hybride-beheer-concept, windows-server-core-sconfig, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Pay-as-you-go (PAYG) licentiëring in Windows Server 2025 betaal je op basis van daadwerkelijk gebruik via een Azure-abonnement, in plaats van vooraf permanente volumelicenties (KMS of MAK) aan te schaffen. De licentie wordt beheerd en gefactureerd via Azure Arc zodra de server is gekoppeld met de Azure Connected Machine Agent (`azcmagent`).

Dit model is vooral aantrekkelijk voor tijdelijke projectservers, seizoensgebonden capaciteit, testomgevingen en hybride datacenters die geleidelijk naar de cloud migreren. Daarnaast krijg je via de Azure Arc-koppeling direct toegang tot hybride beheerfuncties zoals Azure Update Manager en centraal inventarisbeheer.

| Licentiemodel | Facturering | Activatiemethode | Beste toepassing |
| --- | --- | --- | --- |
| Volumelicentie (KMS/MAK) | Eenmalig / Software Assurance | KMS-host, Active Directory of MAK | Stabiele 24/7 langlopende productieservers |
| Pay-as-you-go via Azure Arc | Maandelijks per vCPU/core via Azure | Azure Arc (`azcmagent`) | Flexibele, tijdelijke of groeiende workloads |
| Azure Hybrid Benefit | Bestaande SA-licenties hergebruiken | Azure-portaal / Arc-licentie | Organisaties met bestaande Software Assurance |

Zorg dat de server uitgaande HTTPS-toegang (poort 443) heeft naar de vereiste Azure Arc-eindpunten, of configureer een goedgekeurde proxyserver voordat je het koppelen start.

## Stappenplan

Controleer eerst of de Azure Connected Machine Agent op de server aanwezig is en of de lokale licentiestatus momenteel actief is.

```powershell safe
Get-Service -Name himds, GCArcService, ExtensionService -ErrorAction SilentlyContinue |
    Select-Object Name, Status, StartType

Get-CimInstance -ClassName SoftwareLicensingProduct |
    Where-Object { $_.PartialProductKey } |
    Select-Object Name, Description, LicenseStatus
```

Test daarna de netwerkconnectiviteit naar Azure Arc en koppel de server aan het gewenste Azure-abonnement en de resourcegroep. De authenticatie verloopt interactief via device login zonder opgeslagen wachtwoorden.

```powershell change admin
# Controleer eerst of alle Azure Arc-eindpunten bereikbaar zijn
azcmagent check --location "westeurope"

# Koppel de server aan Azure Arc (vervang placeholders door eigen waarden)
azcmagent connect `
    --resource-group "rg-servers-prod" `
    --tenant-id "<tenant-guid>" `
    --location "westeurope" `
    --subscription-id "<subscription-guid>"
```

Activeer vervolgens in het Azure-portaal (onder *Azure Arc > Machines > License*) de Pay-as-you-go licentie voor deze server en controleer daarna lokaal het licentiekanaal.

```cmd safe
cscript //Nologo C:\Windows\System32\slmgr.vbs /dlv
```

## Voorbeeld

Onderstaande uitvoer op applicatieserver `SRV-APP04.contoso.local` toont een actieve Azure Arc-koppeling via `azcmagent show`.

```text output
PS C:\> azcmagent show
Resource Name                           : SRV-APP04
Resource Group Name                     : rg-servers-prod
Subscription ID                         : 00000000-0000-0000-0000-000000000000
Location                                : westeurope
Agent Status                            : Connected
Agent Version                           : 1.46.02815.1746
Last Heartbeat                          : 2026-12-09T16:10:05Z
```

## Veelvoorkomende fouten

- **Uitgaand HTTPS-verkeer naar Azure wordt geblokkeerd:** Wanneer `azcmagent check` fouten meldt, blokkeert een firewall of proxy de vereiste Microsoft-eindpunten. Stel de proxy in via `azcmagent config set proxy.url "http://proxy.contoso.local:8080"`.
- **Verkeerde Windows Server-editie of evaluatieversie:** Een evaluatie-editie van Windows Server moet eerst worden omgezet naar een volledige Standard- of Datacenter-editie voordat PAYG-licentiëring correct werkt.
- **Vergeten dat PAYG alleen geldt zolang de server verbonden blijft:** Als een server langdurig offline is of wordt losgekoppeld van Azure Arc zonder alternatieve licentie, raakt de licentiestatus ongeldig.
- **Dubbele kosten door gelijktijdige volumelicentie:** Controleer bij het inschakelen van PAYG dat je dezelfde host niet onnodig dubbel licentieert via zowel permanente core-licenties als Azure-facturering.

## Controle achteraf

Verifieer na activering in Azure dat de agent verbonden is en dat de Windows-licentiestatus actief (`LicenseStatus = 1`) rapporteert.

```powershell safe
azcmagent show | Select-String -Pattern "Agent Status|Resource Group|Last Heartbeat"
Get-CimInstance -ClassName SoftwareLicensingProduct |
    Where-Object { $_.PartialProductKey } |
    Select-Object Name, LicenseStatus
```

Controleer dat `Agent Status` op `Connected` staat, `Last Heartbeat` recent is en `LicenseStatus` de waarde `1` (Licensed) teruggeeft.
---
id: wsrv-2025-kerberos-aes-sha256-384-ondersteuning
title: Kerberos AES-SHA256/SHA384 en RC4-uitfasering in Windows Server 2025
category: windows-server
subcategory: Active Directory
description: Auditeer verouderd RC4-verkeer en stap over op moderne Kerberos AES-SHA256 en AES-SHA384 encryptietypen in Windows Server 2025.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Kerberos]
tags: [kerberos, aes-sha256, aes-sha384, rc4, active directory, windows server 2025, encryptie, beveiliging]
wp: [P2-K1-W2, P2-K2-W2]
related: [windows-server-ad-kerberos-encryption-aes-rc4-audit, wsrv-2025-smb-signing-standaard-afdwingen, ad-functional-level-verhogen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server 2025 breidt Kerberos uit met ondersteuning voor de moderne encryptietypen `AES128-CTS-HMAC-SHA256-128` en `AES256-CTS-HMAC-SHA384-192` (RFC 8009), terwijl zwakke RC4-HMAC-encryptie verder wordt uitgefaseerd. RC4 is kwetsbaar voor offline brute-force aanvallen (zoals Kerberoasting) en voldoet niet meer aan moderne beveiligingsrichtlijnen.

Voordat je RC4 via Group Policy of op domeincontrollers blokkeert, moet je in kaart brengen welke serviceaccounts, computeraccounts of legacy-applicaties nog RC4-tickets aanvragen. Met een gerichte audit op Event ID's `4768` en `4769` en het attribuut `msDS-SupportedEncryptionTypes` voorkom je aanmeldstoringen tijdens de migratie.

| Ticket Encryption Type (hex) | Encryptie-algoritme | Status in Windows Server 2025 |
| --- | --- | --- |
| `0x17` | RC4-HMAC | Verouderd; uitfaseren en blokkeren |
| `0x11` / `0x12` | AES128 / AES256-CTS-HMAC-SHA1 | Ondersteund en gangbaar |
| `0x13` | AES128-CTS-HMAC-SHA256-128 | Nieuw in WS2025 (aanbevolen) |
| `0x14` | AES256-CTS-HMAC-SHA384-192 | Nieuw in WS2025 (hoogste sterkte) |

Houd er rekening mee dat een serviceaccount na het inschakelen van AES pas nieuwe AES-sleutels in Active Directory heeft nadat het wachtwoord van dat account eenmaal is vernieuwd.

## Stappenplan

Controleer eerst op domeincontrollers welke recente Kerberos-tickets (TGT `4768` en TGS `4769`) nog met RC4 (`0x17`) zijn uitgegeven.

```powershell safe
Get-WinEvent -FilterHashtable @{LogName = 'Security'; Id = 4768, 4769} -MaxEvents 200 |
    Where-Object { $_.Message -match '0x17' } |
    Select-Object TimeCreated, Id, @{Name='Account';Expression={$_.Properties[0].Value}}, @{Name='Service';Expression={$_.Properties[2].Value}} |
    Select-Object -First 15
```

Inventariseer daarnaast serviceaccounts (accounts met een Service Principal Name) waarbij `msDS-SupportedEncryptionTypes` nog niet op AES is ingesteld.

```powershell safe
Import-Module ActiveDirectory
Get-ADUser -Filter 'ServicePrincipalName -like "*"' -Properties msDS-SupportedEncryptionTypes |
    Select-Object SamAccountName, msDS-SupportedEncryptionTypes
```

Schakel vervolgens AES-ondersteuning in voor een geïdentificeerd serviceaccount en vernieuw daarna het wachtwoord van het account zodat Active Directory de AES-sleutels genereert.

```powershell change admin
# Schakel AES128 en AES256 in op een serviceaccount (bitmask 24 = 0x18)
Set-ADUser -Identity "svc-erp01" -KerberosEncryptionType AES128, AES256

# Vernieuw daarna het wachtwoord veilig via interactieve invoer
$nieuwWachtwoord = Read-Host -Prompt "Voer nieuw wachtwoord in voor svc-erp01" -AsSecureString
Set-ADAccountPassword -Identity "svc-erp01" -Reset -NewPassword $nieuwWachtwoord
```

## Voorbeeld

Onderstaande uitvoer op een domeinlid toont via `klist` een actief Kerberos-ticket dat gebruikmaakt van moderne AES256-encryptie in plaats van RC4.

```text output
PS C:\> klist

Current LogonId is 0:0x1a4e20

Cached Tickets: (2)

#0>     Client: beheerder @ CONTOSO.LOCAL
        Server: krbtgt/CONTOSO.LOCAL @ CONTOSO.LOCAL
        KerbTicket Encryption Type: AES-256-CTS-HMAC-SHA384-192
        Ticket Flags 0x40e10000 -> forwardable renewable initial pre_authent name_canonicalize
        Start Time: 12/9/2026 16:05:12 (local)
        End Time:   12/10/2026 02:05:12 (local)
        Renew Time: 12/16/2026 16:05:12 (local)
        Session Key Type: AES-256-CTS-HMAC-SHA384-192
```

## Veelvoorkomende fouten

- **Wachtwoord van serviceaccount niet gereset na AES-activatie:** Zonder wachtwoordwijziging blijven de oude RC4-hashes in AD staan en kan de KDC geen geldige AES-sleutel voor het account afleiden.
- **RC4 te vroeg globaal uitschakelen via GPO:** Verouderde Linux-integraties, keytabs of Java-applicaties die alleen RC4 in hun keytab bevatten, kunnen niet meer authenticeren. Regenereer keytabs eerst met AES.
- **Vergeten dat trust-relaties ook encryptietypen hebben:** Controleer bij externe domeintrusts met `ksetup` of `Get-ADTrust` of AES op de trust zelf is ingeschakeld.
- **Geen auditbeleid voor Kerberos-events ingeschakeld:** Als Event ID `4768` en `4769` ontbreken in het Security-logboek, schakel dan *Audit Kerberos Authentication Service* en *Audit Kerberos Service Ticket Operations* in via Advanced Audit Policy.

## Controle achteraf

Controleer na de wijziging de eigenschappen van het serviceaccount en verifieer op een client dat nieuwe tickets met AES worden uitgegeven.

```powershell safe
Get-ADUser -Identity "svc-erp01" -Properties msDS-SupportedEncryptionTypes |
    Select-Object SamAccountName, msDS-SupportedEncryptionTypes
klist purge
```

Start na `klist purge` een nieuwe verbinding met de doelservice en controleer met `klist` dat `KerbTicket Encryption Type` een AES-algoritme toont en geen `RSADSI RC4-HMAC(NT)` meer.
