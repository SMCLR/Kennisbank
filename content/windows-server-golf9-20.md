---
id: wsrv-cluster-live-migration-netwerk-prioriteit
title: Failover Cluster-netwerken scheiden en Live Migration-prioriteit instellen
category: windows-server
subcategory: Failover Clustering
description: Scheid Management-, Cluster/CSV- en Live Migration-verkeer in een Windows Server Failover Cluster en stel netwerkrollen, metrics en migratieprioriteit in.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Failover Clustering, Hyper-V, Netwerkbeheer]
tags: [failover cluster, live migration, cluster network, csv verkeer, netwerkprioriteit, metric, migrationnetworkorder, hyper-v]
wp: [P2-K1-W1, P2-K2-W1]
related: [windows-cluster-status-nodes, windows-server-hyperv-cluster-shared-volumes-csv-beheer, wsrv-cluster-csv-block-cache-tuning]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een productie-Failover Cluster lopen verschillende soorten netwerkverkeer over dezelfde hosts: beheer- en clientverkeer, cluster-heartbeats, Cluster Shared Volumes (CSV) SMB-verkeer en Hyper-V Live Migrations. Wanneer al dit verkeer over één netwerkadapter loopt, kan een zware Live Migration de bandbreedte verzadigen waardoor cluster-heartbeats te laat aankomen en nodes ten onrechte uit het cluster worden gezet.

Door netwerken logisch te scheiden met aparte VLAN's of fysieke NIC's en de juiste `Role`, `Metric` en Live Migration-volgorde in te stellen, houd je clustercommunicatie stabiel en haal je voorspelbare migratiesnelheden. De `Cluster`-service berekent standaard automatisch een `Metric` op basis van linksnelheid en RDMA-ondersteuning, maar voor strikte scheiding stuur je dit expliciet bij.

| Netwerkfunctie | Aanbevolen `Role` | Clientverkeer toegestaan | Typische `Metric` | Doel |
| --- | --- | --- | --- | --- |
| Management / Client | `ClusterAndClient` (3) | Ja | Hoog (bijv. `70000`) | Beheer, AD/DNS, RDP en fallback voor cluster-heartbeats |
| Cluster / CSV (SMB) | `Cluster` (1) | Nee | Laag (bijv. `1000`) | Primaire cluster-heartbeats en CSV-opslagverkeer |
| Live Migration | `Cluster` (1) | Nee | Middel (bijv. `5000`) | Dedicated Hyper-V Live Migration-verkeer |
| iSCSI / Storage | `None` (0) | Nee | N.v.t. | Alleen block-storage; uitgesloten van clusterverkeer |

Let op dat `Metric`-waarden lager zijn voor voorkeursnetwerken: een lagere metric geeft een hogere prioriteit voor intern cluster- en CSV-verkeer. Zodra je handmatig een `Metric` instelt, zet Windows Server `AutoMetric` voor dat clusternetwerk automatisch op `False`.

## Stappenplan

Inventariseer eerst de gedetecteerde clusternetwerken, hun huidige naam, rol, subnet en metric.

```powershell safe
Import-Module FailoverClusters
Get-ClusterNetwork | Select-Object Name, Role, State, Address, AddressMask, Metric, AutoMetric | Format-Table -AutoSize
Get-ClusterNetworkInterface | Select-Object Node, Name, Network, Address, State | Format-Table -AutoSize
```

Geef de clusternetwerken duidelijke namen, stel de juiste `Role` in en ken handmatige metrics toe zodat het CSV-netwerk de hoogste prioriteit krijgt voor intern clusterverkeer en het iSCSI-netwerk wordt uitgesloten.

```powershell change admin
# Clusternetwerken hernoemen op basis van huidige naam
(Get-ClusterNetwork "Cluster Network 1").Name = "Net-Management"
(Get-ClusterNetwork "Cluster Network 2").Name = "Net-Cluster-CSV"
(Get-ClusterNetwork "Cluster Network 3").Name = "Net-LiveMigration"
(Get-ClusterNetwork "Cluster Network 4").Name = "Net-iSCSI"

# Rollen toekennen: 0 = None, 1 = Cluster, 3 = ClusterAndClient
(Get-ClusterNetwork "Net-Management").Role = 3
(Get-ClusterNetwork "Net-Cluster-CSV").Role = 1
(Get-ClusterNetwork "Net-LiveMigration").Role = 1
(Get-ClusterNetwork "Net-iSCSI").Role = 0

# Prioriteit sturen via Metric (lager = hogere voorkeur voor CSV/Cluster)
(Get-ClusterNetwork "Net-Cluster-CSV").Metric = 1000
(Get-ClusterNetwork "Net-LiveMigration").Metric = 5000
(Get-ClusterNetwork "Net-Management").Metric = 70000
```

Stel daarna op clusterniveau de voorkeursvolgorde voor Hyper-V Live Migration in via het `Virtual Machine`-resourcetype, zodat Live Migration primair `Net-LiveMigration` gebruikt en alleen bij uitval terugvalt op `Net-Cluster-CSV`.

```powershell change admin
$lmNet = (Get-ClusterNetwork "Net-LiveMigration").Id
$csvNet = (Get-ClusterNetwork "Net-Cluster-CSV").Id
$mgmtNet = (Get-ClusterNetwork "Net-Management").Id

# Volgorde van Live Migration-netwerken instellen en Management uitsluiten
Get-ClusterResourceType -Name "Virtual Machine" | Set-ClusterParameter -Name MigrationNetworkOrder -Value "$lmNet;$csvNet"
Get-ClusterResourceType -Name "Virtual Machine" | Set-ClusterParameter -Name MigrationExcludeNetworks -Value "$mgmtNet"
```

## Voorbeeld

Onderstaande voorbeelduitvoer op clusterhost `SRV-HV01.contoso.local` toont de geconfigureerde clusternetwerken en de ingestelde Live Migration-parameters.

```text output
PS C:\> Get-ClusterNetwork | Select-Object Name, Role, State, Address, Metric, AutoMetric | Format-Table -AutoSize

Name              Role             State Address      Metric AutoMetric
----              ----             ----- -------      ------ ----------
Net-Management    ClusterAndClient Up    10.10.10.0    70000      False
Net-Cluster-CSV   Cluster          Up    10.10.20.0     1000      False
Net-LiveMigration Cluster          Up    10.10.30.0     5000      False
Net-iSCSI         None             Up    10.10.40.0    79840       True

PS C:\> Get-ClusterResourceType -Name "Virtual Machine" | Get-ClusterParameter -Name Migration* | Format-Table Name, Value -AutoSize

Name                     Value
----                     -----
MigrationExcludeNetworks a14b2c10-9f12-4a8e-9b21-112233445566
MigrationNetworkOrder    c90e4d22-3b71-41f0-a211-998877665544;b52d1a09-7e44-4d12-8c33-556677889900
```

## Veelvoorkomende fouten

- **Live Migration-netwerk op `Role = None` zetten:** Wanneer je `Net-LiveMigration` op `Role = 0` (`None`) zet, gebruikt het cluster dit netwerk niet meer voor Live Migration. Laat de rol op `1` (`Cluster`) staan en stuur de voorkeur via `MigrationNetworkOrder`.
- **Alleen Hyper-V Host-instellingen aanpassen in plaats van clusterparameters:** In een Failover Cluster overschrijft het cluster de lokale Hyper-V Live Migration-netwerklijst. Configureer de volgorde altijd op clusterniveau via `Get-ClusterResourceType -Name "Virtual Machine"` of Failover Cluster Manager.
- **Default gateway geconfigureerd op CSV- of iSCSI-NIC's:** Meerdere default gateways op interne clusternetwerken veroorzaken asymmetrische routering en verbroken heartbeats. Configureer alleen een default gateway op het Management-netwerk.
- **DNS-registratie ingeschakeld op interne clusternetwerken:** Als CSV- of Live Migration-IP's zich in DNS registreren, proberen clients verbinding te maken met niet-routeerbare subnetten. Schakel `Register this connection's addresses in DNS` uit op interne NIC's met `Set-DnsClient -RegisterThisConnectionsAddress $false`.

## Controle achteraf

Verifieer de clusternetwerkrollen, metrics en Live Migration-parameters en test daarna een Live Migration van een test-VM tussen twee nodes.

```powershell safe
Get-ClusterNetwork | Sort-Object Metric | Format-Table Name, Role, State, Metric, AutoMetric -AutoSize
Get-ClusterResourceType -Name "Virtual Machine" | Get-ClusterParameter -Name MigrationNetworkOrder, MigrationExcludeNetworks
```

Controleer dat `Net-Cluster-CSV` de laagste `Metric` heeft, dat `Net-iSCSI` op `None` staat en dat tijdens een test-`Move-ClusterVirtualMachineRole` het netwerkverkeer zichtbaar over `Net-LiveMigration` loopt.
---
id: wsrv-cluster-preferred-owners-anti-affinity
title: Failover Cluster Preferred Owners, Possible Owners en AntiAffinityClassNames instellen
category: windows-server
subcategory: Failover Clustering
description: Stuur op welke nodes geclusterde VM's en rollen draaien met Preferred Owners, Possible Owners en AntiAffinityClassNames voor maximale beschikbaarheid.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Failover Clustering, Hyper-V]
tags: [preferred owners, possible owners, antiaffinityclassnames, clusterenforcedantiaffinity, failover cluster, hyper-v, beschikbaarheid, failback]
wp: [P2-K1-W1, P2-K2-W1]
related: [windows-cluster-status-nodes, windows-server-clusternode-drain-onderhoud, wsrv-cluster-stretch-cluster-site-awareness]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder plaatsingsregels kiest een Windows Server Failover Cluster zelf op welke node een rol of virtuele machine start. Dat kan ertoe leiden dat twee redundante workloads — zoals twee virtuele domeincontrollers of twee SQL Server Always On-replica's — op dezelfde fysieke host terechtkomen, waardoor de uitval van één host direct beide instanties raakt.

Failover Clustering biedt drie complementaire mechanismen om plaatsing te sturen: **Preferred Owners** bepaalt de voorkeursvolgorde van een rol, **Possible Owners** beperkt op welke nodes een resource überhaupt mag starten, en **AntiAffinityClassNames** zorgt ervoor dat rollen met dezelfde klassenaam bij voorkeur (of verplicht) over verschillende hosts worden verspreid.

| Instelling | Niveau | Werking | Typisch gebruik |
| --- | --- | --- | --- |
| Preferred Owners | Cluster Group (rol) | Volgorde van voorkeursnodes; stuurt failover en failback | Werkbelasting verdelen over hosts of licentiebinding |
| Possible Owners | Cluster Resource | Harde lijst van toegestane nodes voor een resource | Voorkomen dat VM op node zonder GPU/FC-HBA start |
| `AntiAffinityClassNames` | Cluster Group (rol) | Verspreidt rollen met identieke klassenaam over aparte nodes | Twee DC's, DHCP-servers of loadbalanced webservers scheiden |
| `ClusterEnforcedAntiAffinity` | Cluster (`0` of `1`) | `0` = soft (best effort), `1` = hard (weigert start op zelfde node) | Strenge scheiding eisen bij hoge beschikbaarheid |

Standaard staat `ClusterEnforcedAntiAffinity` op `0` (soft): het cluster houdt rollen gescheiden zolang er voldoende nodes beschikbaar zijn, maar laat ze wel samen op één node draaien als andere hosts zijn uitgevallen. Zet deze waarde alleen op `1` wanneer je liever hebt dat een tweede instantie offline blijft dan dat beide instanties op dezelfde host draaien.

## Stappenplan

Controleer eerst de huidige eigenaarschap- en anti-affinity-instellingen van de doelrollen in het cluster.

```powershell safe
Import-Module FailoverClusters
Get-ClusterGroup | Where-Object { $_.Name -like "VM-DC*" } |
    Select-Object Name, OwnerNode, State, AntiAffinityClassNames | Format-Table -AutoSize

Get-ClusterOwnerNode -Group "VM-DC01"
(Get-Cluster).ClusterEnforcedAntiAffinity
```

Stel vervolgens Preferred Owners in op groepsniveau en configureer `AntiAffinityClassNames` zodat `VM-DC01` en `VM-DC02` standaard op verschillende Hyper-V-hosts landen.

```powershell change admin
# Preferred Owners instellen (volgorde bepaalt voorkeur)
Set-ClusterOwnerNode -Group "VM-DC01" -Owners "SRV-HV01", "SRV-HV02", "SRV-HV03"
Set-ClusterOwnerNode -Group "VM-DC02" -Owners "SRV-HV02", "SRV-HV03", "SRV-HV01"

# Anti-affinity-klasse toekennen aan beide domeincontrollers
(Get-ClusterGroup "VM-DC01").AntiAffinityClassNames = "DomainControllers"
(Get-ClusterGroup "VM-DC02").AntiAffinityClassNames = "DomainControllers"

# Optioneel: soft (0) of hard (1) anti-affinity op clusterniveau
(Get-Cluster).ClusterEnforcedAntiAffinity = 0
```

Wil je een specifieke VM hard uitsluiten van een node (bijvoorbeeld omdat `SRV-HV03` geen juiste licentie of lokale hardware heeft), beperk dan de **Possible Owners** op de onderliggende VM-resources.

```powershell change admin
$resources = Get-ClusterGroup -Name "VM-SQL01" | Get-ClusterResource
foreach ($res in $resources) {
    Set-ClusterOwnerNode -Resource $res.Name -Owners "SRV-HV01", "SRV-HV02"
}
```

## Voorbeeld

Onderstaande uitvoer op `SRV-HV01.contoso.local` toont de toegepaste Preferred Owners, AntiAffinityClassNames en de controle van Possible Owners op de resources van `VM-SQL01`.

```text output
PS C:\> Get-ClusterGroup VM-DC01, VM-DC02 | Select-Object Name, OwnerNode, State, AntiAffinityClassNames | Format-Table -AutoSize

Name    OwnerNode State  AntiAffinityClassNames
----    --------- -----  ----------------------
VM-DC01 SRV-HV01  Online {DomainControllers}
VM-DC02 SRV-HV02  Online {DomainControllers}

PS C:\> Get-ClusterOwnerNode -Group "VM-DC01"

ClusterObject OwnerNodes
------------- ----------
VM-DC01       {SRV-HV01, SRV-HV02, SRV-HV03}

PS C:\> Get-ClusterGroup "VM-SQL01" | Get-ClusterResource | Get-ClusterOwnerNode

ClusterObject                      OwnerNodes
-------------                      ----------
Virtual Machine Configuration ...  {SRV-HV01, SRV-HV02}
Virtual Machine VM-SQL01           {SRV-HV01, SRV-HV02}
```

## Veelvoorkomende fouten

- **Alleen `Virtual Machine`-resource aanpassen bij Possible Owners:** Een geclusterde VM bestaat uit zowel `Virtual Machine` als `Virtual Machine Configuration`. Als je Possible Owners slechts op één van beide beperkt, mislukt de failover of verplaatsing.
- **Vergeten dat Possible Owners onderhoud blokkeren:** Als een rol maar één Possible Owner heeft, faalt `Suspend-ClusterNode -Drain` op die node omdat de rol nergens anders mag starten. Zorg altijd voor minimaal twee Possible Owners waar mogelijk.
- **Typefouten of hoofdletterverschillen in `AntiAffinityClassNames`:** De strings moeten exact overeenkomen tussen de rollen die je wilt scheiden (bijvoorbeeld overal `"DomainControllers"`). Controleer de waarde met `Select-Object -ExpandProperty AntiAffinityClassNames`.
- **`ClusterEnforcedAntiAffinity = 1` in een 2-node cluster:** Bij harde anti-affinity in een 2-node cluster blijft de tweede VM offline wanneer één host in onderhoud gaat. Gebruik in kleine clusters de standaardwaarde `0` (soft).

## Controle achteraf

Controleer alle groepen met anti-affinity en test het gedrag door een rol handmatig te verplaatsen of een node tijdelijk te legen in een onderhoudsvenster.

```powershell safe
Get-ClusterGroup | Where-Object { $_.AntiAffinityClassNames.Count -gt 0 } |
    Select-Object Name, OwnerNode, State, @{Name='AntiAffinity';Expression={$_.AntiAffinityClassNames -join ','}} |
    Format-Table -AutoSize

Get-ClusterOwnerNode -Group "VM-DC01"
```

Controleer in de uitvoer dat rollen met dezelfde `AntiAffinity`-klasse op verschillende `OwnerNode`-hosts draaien en dat de `OwnerNodes`-volgorde overeenkomt met het ontwerp.
---
id: wsrv-cluster-csv-block-cache-tuning
title: Cluster Shared Volumes (CSV) Block Cache inschakelen en afstemmen voor Hyper-V
category: windows-server
subcategory: Failover Clustering
description: Schakel de CSV Block Cache in voor Hyper-V-clusters, stem de geheugenallocatie af en controleer de cache-hitratio met Performance Counters.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Failover Clustering, Hyper-V, Storage]
tags: [csv, block cache, cluster shared volumes, hyper-v, storage prestaties, blockcachesize, enableblockcache, perfmon]
wp: [P2-K1-W2, P2-K2-W1]
related: [windows-server-hyperv-cluster-shared-volumes-csv-beheer, windows-server-storage-spaces-direct-s2d-concept, wsrv-cluster-live-migration-netwerk-prioriteit]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Cluster Shared Volumes (CSV) Block Cache reserveert op elke clusternode een deel van het fysieke RAM-geheugen als read-only write-through cache voor ongebufferde I/O (zoals VHDX-bestanden van Hyper-V-VM's). Omdat leesoperaties direct uit het lokale geheugen van de host worden bediend in plaats van over het storage-netwerk (iSCSI, Fibre Channel of SMB), daalt de leeslatentie merkbaar bij leesintensieve workloads zoals VDI, boot storms en gedeelde applicatieservers.

De CSV-cache werkt op twee niveaus: een globale geheugenlimiet per node via de clustereigenschap `BlockCacheSize` (in MB) en een schakelaar per CSV-volume via de parameter `EnableBlockCache`. Op Windows Server 2022 en 2025 is `BlockCacheSize` standaard `1024` MB bij Storage Spaces Direct-clusters en vaak `0` MB bij klassieke SAN-clusters; voor VDI- of Hyper-V-omgevingen met veel RAM is 2048 MB tot 4096 MB een veelgebruikte richtwaarde, zolang voldoende geheugen overblijft voor de VM's en het besturingssysteem.

| Instelling | Bereik / Waarde | Niveau | Effect |
| --- | --- | --- | --- |
| `BlockCacheSize` | `0` t/m max ~20% fysiek RAM (in MB) | Cluster | Stelt per node het gereserveerde RAM-geheugen voor CSV-cache in (`0` = uit) |
| `EnableBlockCache` | `0` (uit) of `1` (aan) | CSV-volume (`Physical Disk`) | Schakelt caching in of uit op een specifiek CSV-volume |
| `Cache IO Read - Bytes/sec` | Performance Counter | Per CSV-volume per node | Meet hoeveel leesverkeer direct uit RAM wordt geserveerd |
| `IO Read - Bytes/sec` | Performance Counter | Per CSV-volume per node | Meet totale leesdoorvoer naar het volume (cache + schijf) |

Schrijfoperaties worden niet gecached in de CSV Block Cache maar direct weggeschreven naar het onderliggende storage (write-through), waardoor er bij een node-crash geen risico op dataverlies ontstaat. Gebruik de CSV Block Cache primair voor Hyper-V- en VDI-volumes en schakel deze uit op volumes die vrijwel uitsluitend sequentieel schrijven (zoals SQL-transactielogs of back-updoelen).

## Stappenplan

Controleer eerst de huidige `BlockCacheSize` van het cluster en de `EnableBlockCache`-status per CSV-volume.

```powershell safe
Import-Module FailoverClusters
(Get-Cluster).BlockCacheSize

Get-ClusterSharedVolume | ForEach-Object {
    $param = $_ | Get-ClusterParameter -Name EnableBlockCache
    [PSCustomObject]@{
        CSVName          = $_.Name
        OwnerNode        = $_.OwnerNode.Name
        EnableBlockCache = $param.Value
    }
} | Format-Table -AutoSize
```

Stel vervolgens de gewenste geheugengrootte in op clusterniveau (bijvoorbeeld 2048 MB per node) en schakel `EnableBlockCache` in op de gewenste CSV-volumes. De wijziging op `BlockCacheSize` wordt direct actief zonder herstart van het cluster of de VM's.

```powershell change admin
# 2048 MB RAM per clusternode reserveren voor CSV Block Cache
(Get-Cluster).BlockCacheSize = 2048

# Block Cache inschakelen op specifieke Hyper-V CSV's
Get-ClusterSharedVolume -Name "Cluster Disk 1" | Set-ClusterParameter -Name EnableBlockCache -Value 1
Get-ClusterSharedVolume -Name "Cluster Disk 2" | Set-ClusterParameter -Name EnableBlockCache -Value 1

# Eventueel uitschakelen op een schrijintensief back-upvolume
Get-ClusterSharedVolume -Name "Cluster Disk 3" | Set-ClusterParameter -Name EnableBlockCache -Value 0
```

Controleer of de CSV-volumes in `Direct` I/O-modus blijven draaien, want alleen in Direct-modus (of niet-redirected) profiteert een node optimaal van lokale caching.

```powershell safe
Get-ClusterSharedVolumeState | Select-Object Node, VolumeName, StateInfo, FileSystemRedirectedIOReason | Format-Table -AutoSize
```

## Voorbeeld

Onderstaande uitvoer op `SRV-HV01.contoso.local` toont een geconfigureerde cache van 2048 MB en een live-meting van de CSV-cachecounters.

```text output
PS C:\> (Get-Cluster).BlockCacheSize
2048

PS C:\> Get-ClusterSharedVolume | ForEach-Object {
>>     [PSCustomObject]@{
>>         CSVName = $_.Name
>>         EnableBlockCache = ($_ | Get-ClusterParameter -Name EnableBlockCache).Value
>>     }
>> } | Format-Table -AutoSize

CSVName        EnableBlockCache
-------        ----------------
Cluster Disk 1                1
Cluster Disk 2                1
Cluster Disk 3                0

PS C:\> Get-Counter -Counter '\Cluster CSVFS Block Cache(*)\Cache Read Bytes/sec' -SampleInterval 2 -MaxSamples 1

Timestamp                 CounterSamples
---------                 --------------
9-12-2026 14:22:10        \\srv-hv01\cluster csvfs block cache(volume1)\cache read bytes/sec :
                          184520704
```

## Veelvoorkomende fouten

- **Te hoge `BlockCacheSize` instellen bij geheugenkrapte:** De CSV-cache gebruikt niet-wisselbaar kernelgeheugen (non-paged memory). Reserveer nooit meer dan ~20% van het fysieke RAM per host, anders kunnen VM's niet meer starten of faalt een Live Migration door geheugentekort.
- **`BlockCacheSize` instellen maar `EnableBlockCache` op `0` laten:** Op klassieke SAN-clusters kan `EnableBlockCache` per volume nog op `0` staan. Zonder beide instellingen actief blijft de cache ongebruikt.
- **CSV in Redirected Access-modus:** Wanneer een CSV door netwerkproblemen, back-upsoftware of Storage-filters in `FileSystemRedirected` draait, gaat I/O via de Coordinator Node en zakt de lokale cache-effectiviteit sterk in.
- **Prestatiewinst verwachten op write-heavy SQL-logs:** Omdat de CSV Block Cache alleen leesoperaties versnelt, levert caching op puur sequentiële schrijfvolumes geen voordeel op en verspilt het geheugen.

## Controle achteraf

Meet gedurende enkele intervallen de CSV Block Cache-counters op elke host om te bevestigen dat leesverkeer daadwerkelijk uit de cache wordt geserveerd.

```powershell safe
(Get-Cluster).BlockCacheSize
Get-Counter -Counter @(
    '\Cluster CSVFS Block Cache(*)\Cache Read Bytes/sec',
    '\Cluster CSVFS Block Cache(*)\Cache IO Read - Bytes/sec'
) -SampleInterval 2 -MaxSamples 3
```

Controleer dat de waarden boven `0` uitkomen tijdens VM-activiteit (zoals opstarten of lezen) en dat op alle hosts ruim voldoende beschikbaar fysiek geheugen overblijft voor een failover.
---
id: wsrv-cluster-dynamic-quorum-node-weight
title: Dynamic Quorum, Dynamic Witness en handmatige NodeWeight-aanpassing
category: windows-server
subcategory: Failover Clustering
description: Begrijp hoe Dynamic Quorum en Dynamic Witness stemmen herberekenen en pas NodeWeight handmatig aan voor geplande uitval of noodherstel.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Failover Clustering]
tags: [dynamic quorum, dynamic witness, nodeweight, dynamicweight, quorum, failover cluster, split-brain, noodherstel]
wp: [P2-K1-W1, P2-K2-W2]
related: [failover-clustering-concept-quorum, windows-server-failover-cluster-quorum-witness-keuze, wsrv-cluster-force-quorum-disaster-recovery]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Windows Server Failover Cluster vereist een meerderheid aan stemmen (quorum) om online te blijven en split-brain te voorkomen. Met **Dynamic Quorum** (standaard ingeschakeld) past het cluster de stemtoewijzing (`DynamicWeight`) automatisch aan wanneer nodes op een nette manier worden uitgeschakeld of uitvallen, zodat het cluster zelfs tot de laatste overgebleven node ("last man standing") kan blijven draaien.

In combinatie met **Dynamic Witness** schakelt het cluster de stem van de geconfigureerde witness (`WitnessDynamicWeight`) automatisch aan of uit op basis van het aantal actieve stemmende nodes: bij een even aantal stemmende nodes krijgt de witness `1` stem, bij een oneven aantal `0`. Bij multi-site clusters of noodherstel kan het nodig zijn om via handmatige aanpassing van `NodeWeight` bepaalde nodes (zoals een DR-site) permanent `0` stemmen te geven zodat de primaire site niet afhankelijk is van de WAN-verbinding.

| Eigenschap | Waarde | Beheerd door | Betekenis |
| --- | --- | --- | --- |
| `(Get-Cluster).DynamicQuorum` | `1` (aan) / `0` (uit) | Beheerder (standaard `1`) | Schakelt automatische herberekening van quorumstemmen in |
| `(Get-Cluster).WitnessDynamicWeight` | `1` of `0` | Cluster (read-only) | Geeft aan of de witness op dit moment een stem heeft |
| `(Get-ClusterNode).NodeWeight` | `1` of `0` | Beheerder | Geconfigureerde statische stem van een node (`0` = nooit stemrecht) |
| `(Get-ClusterNode).DynamicWeight` | `1` of `0` | Cluster (read-only) | Actuele stem van de node na Dynamic Quorum-herberekening |

Een node waarvan je `NodeWeight` handmatig op `0` zet, krijgt ook via Dynamic Quorum nooit een stem (`DynamicWeight` blijft `0`). Dat is vooral nuttig in een 2-site cluster zonder derde witness-locatie, waarbij je voorkomt dat de secundaire site bij een WAN-breuk quorum kan opeisen.

## Stappenplan

Bekijk eerst de actuele quorumconfiguratie, de Dynamic Quorum-status en de verdeling tussen `NodeWeight` en `DynamicWeight` per node.

```powershell safe
Import-Module FailoverClusters
Get-Cluster | Select-Object Name, DynamicQuorum, WitnessDynamicWeight
Get-ClusterQuorum
Get-ClusterNode | Select-Object Name, State, NodeWeight, DynamicWeight | Format-Table -AutoSize
```

Wil je een specifieke node (bijvoorbeeld een passieve DR-node `SRV-DR01`) uitsluiten van quorumstemming, zet dan `NodeWeight` op `0`. Controleer vooraf dat het resterende cluster met deze wijziging voldoende stemmen behoudt.

```powershell change admin
# NodeWeight van DR-node op 0 zetten
(Get-ClusterNode -Name "SRV-DR01").NodeWeight = 0

# Controleer direct of Dynamic Quorum en Dynamic Witness zich hebben aangepast
Get-ClusterNode | Select-Object Name, State, NodeWeight, DynamicWeight | Format-Table -AutoSize
Get-Cluster | Select-Object Name, DynamicQuorum, WitnessDynamicWeight
```

Moet je bij herstel of herontwerp de stem weer teruggeven aan de node, zet `NodeWeight` dan terug op `1` zodra de node gezond en verbonden is.

```powershell change admin
(Get-ClusterNode -Name "SRV-DR01").NodeWeight = 1
```

## Voorbeeld

Onderstaande uitvoer op een 4-node cluster (`SRV-HV01` t/m `SRV-HV03` op de primaire site en `SRV-DR01` op de DR-site) laat zien hoe `WitnessDynamicWeight` automatisch naar `0` gaat zodra `SRV-DR01` op `NodeWeight = 0` staat en er een oneven aantal (3) stemmende nodes overblijft.

```text output
PS C:\> Get-ClusterNode | Select-Object Name, State, NodeWeight, DynamicWeight | Format-Table -AutoSize

Name     State NodeWeight DynamicWeight
----     ----- ---------- -------------
SRV-HV01 Up             1             1
SRV-HV02 Up             1             1
SRV-HV03 Up             1             1
SRV-DR01 Up             0             0

PS C:\> Get-Cluster | Select-Object Name, DynamicQuorum, WitnessDynamicWeight

Name     DynamicQuorum WitnessDynamicWeight
----     ------------- --------------------
CLU-HV01             1                    0
```

## Veelvoorkomende fouten

- **Dynamic Quorum verwarren met bescherming tegen gelijktijdige uitval:** Dynamic Quorum herrekent stemmen sequentieel (node voor node). Als in een 4-node cluster zonder witness plotseling 2 of 3 nodes tegelijk uitvallen, verliest het cluster alsnog direct quorum.
- **Geen witness configureren bij 2-node clusters:** Zelfs met Dynamic Quorum heeft een 2-node cluster een witness (Cloud Witness of File Share Witness) nodig; zonder witness kiest het cluster willekeurig één node als `DynamicWeight = 0`, waardoor uitval van de verkeerde node het hele cluster platlegt.
- **Vergeten `NodeWeight` terug te zetten na DR-test:** Als je tijdens een failover-oefening nodes op `NodeWeight = 0` hebt gezet en dit niet terugdraait, draait het cluster blijvend met minder stemmen dan bedoeld.
- **Witness op een van de clusternodes hosten:** Een File Share Witness op een geclusterde node of VM binnen hetzelfde cluster maakt quorum afhankelijk van datzelfde cluster en ondermijnt de werking van Dynamic Witness.

## Controle achteraf

Controleer na elke aanpassing van `NodeWeight` de som van alle actieve stemmen (`DynamicWeight` + `WitnessDynamicWeight`) en verifieer dat het cluster gezond is.

```powershell safe
$nodes = Get-ClusterNode
$cluster = Get-Cluster
$totaalStemmen = ($nodes | Measure-Object -Property DynamicWeight -Sum).Sum + $cluster.WitnessDynamicWeight

$nodes | Select-Object Name, State, NodeWeight, DynamicWeight | Format-Table -AutoSize
[PSCustomObject]@{
    Cluster              = $cluster.Name
    DynamicQuorum        = $cluster.DynamicQuorum
    WitnessDynamicWeight = $cluster.WitnessDynamicWeight
    ActieveStemmenTotaal = $totaalStemmen
}
```

Bevestig dat `ActieveStemmenTotaal` een oneven getal is (of passend bij het gewenste DR-ontwerp) en dat er geen waarschuwingen verschijnen in het `FailoverClustering/Operational`-logboek.
---
id: wsrv-cluster-stretch-cluster-site-awareness
title: Multi-site (Stretch) Failover Cluster met Fault Domains en Site Awareness inrichten
category: windows-server
subcategory: Failover Clustering
description: Configureer Site-faultdomains, PreferredSite en cross-site heartbeat-drempels in een Windows Server Stretch Failover Cluster.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Failover Clustering, Storage Replica]
tags: [stretch cluster, site awareness, fault domains, preferredsite, crosssitedelay, crosssitethreshold, multi-site, failover cluster]
wp: [P2-K1-W1, P2-K2-W2]
related: [windows-server-storage-replica-synchroon-asynchroon, wsrv-cluster-preferred-owners-anti-affinity, wsrv-cluster-dynamic-quorum-node-weight]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Stretch Failover Cluster verspreidt clusternodes over twee fysieke datacenters (sites) om een volledige site-uitval op te vangen, vaak in combinatie met synchrone replicatie zoals Storage Replica of SAN-replicatie. Zonder **Site Awareness** behandelt Windows Server alle nodes echter als gelijkwaardig, wat kan leiden tot onnodige cross-site failovers, verkeerde voorkeurslocaties en valse node-uitval door hogere WAN-latentie.

Met **Fault Domains** (`Type = Site`) vertel je het cluster welke nodes bij welke fysieke locatie horen. Zodra sites zijn gedefinieerd, activeert Failover Clustering automatisch site-bewust gedrag: rollen verkiezen failover binnen hun eigen site boven een overstap naar de andere site, elke rol kan een `PreferredSite` krijgen en voor cross-site heartbeats gelden aparte, ruimere netwerkdrempels (`CrossSiteDelay` en `CrossSiteThreshold`).

| Parameter / Cmdlet | Standaardwaarde | Functie |
| --- | --- | --- |
| `New-ClusterFaultDomain -Type Site` | Geen | Maakt een logische site aan (bijv. `Site-AMS`, `Site-RTM`) |
| `Set-ClusterFaultDomain -Parent` | Geen | Koppelt elke clusternode aan een specifieke site |
| `(Get-ClusterGroup).PreferredSite` | Leeg | Bepaalt de voorkeurssite voor een geclusterde rol of VM |
| `(Get-Cluster).CrossSiteDelay` | `1000` ms | Interval tussen heartbeats tussen nodes in verschillende sites |
| `(Get-Cluster).CrossSiteThreshold` | `20` | Aantal gemiste heartbeats voordat een remote-site node als down geldt |

Zorg in een 2-site Stretch Cluster altijd voor een onafhankelijke **Cloud Witness** of een File Share Witness op een **derde locatie**. Staat de witness in een van de twee datacenters, dan verliest de overblijvende site bij uitval van dat datacenter direct quorum.

## Stappenplan

Controleer eerst of er al Fault Domains zijn gedefinieerd en bekijk de huidige cross-site heartbeat-instellingen.

```powershell safe
Import-Module FailoverClusters
Get-ClusterFaultDomain
Get-Cluster | Select-Object Name, SameSubnetDelay, SameSubnetThreshold, CrossSubnetDelay, CrossSubnetThreshold, CrossSiteDelay, CrossSiteThreshold
```

Maak vervolgens de twee sites aan, wijs de clusternodes toe aan hun respectievelijke site en stel `PreferredSite` in op de kritieke VM-rollen.

```powershell change admin
# Twee sites aanmaken als Fault Domains
New-ClusterFaultDomain -Name "Site-AMS" -Type Site -Location "Datacenter Amsterdam"
New-ClusterFaultDomain -Name "Site-RTM" -Type Site -Location "Datacenter Rotterdam"

# Nodes koppelen aan de juiste site
Set-ClusterFaultDomain -Name "SRV-HV01" -Parent "Site-AMS"
Set-ClusterFaultDomain -Name "SRV-HV02" -Parent "Site-AMS"
Set-ClusterFaultDomain -Name "SRV-HV03" -Parent "Site-RTM"
Set-ClusterFaultDomain -Name "SRV-HV04" -Parent "Site-RTM"

# Voorkeurssite instellen voor een geclusterde VM-rol
(Get-ClusterGroup -Name "VM-ERP01").PreferredSite = "Site-AMS"
(Get-ClusterGroup -Name "VM-WEB01").PreferredSite = "Site-RTM"
```

Stem indien nodig de cross-site heartbeat-drempels af wanneer de WAN-verbinding korte pieken kent (houd rekening met een hogere failovertijd bij ruimere waarden).

```powershell change admin
(Get-Cluster).CrossSiteDelay = 1000
(Get-Cluster).CrossSiteThreshold = 20
```

## Voorbeeld

Onderstaande voorbeelduitvoer op `SRV-HV01.contoso.local` toont de ingerichte Fault Domains en de `PreferredSite`-toewijzing van de rollen.

```text output
PS C:\> Get-ClusterFaultDomain | Format-Table Name, Type, ParentName, Location -AutoSize

Name     Type ParentName Location
----     ---- ---------- --------
Site-AMS Site            Datacenter Amsterdam
Site-RTM Site            Datacenter Rotterdam
SRV-HV01 Node Site-AMS
SRV-HV02 Node Site-AMS
SRV-HV03 Node Site-RTM
SRV-HV04 Node Site-RTM

PS C:\> Get-ClusterGroup VM-ERP01, VM-WEB01 | Select-Object Name, OwnerNode, PreferredSite, State | Format-Table -AutoSize

Name     OwnerNode PreferredSite State
----     --------- ------------- -----
VM-ERP01 SRV-HV01  Site-AMS      Online
VM-WEB01 SRV-HV03  Site-RTM      Online
```

## Veelvoorkomende fouten

- **Witness geplaatst in Site A of Site B:** Valt het datacenter met de witness uit, dan mist het overgebleven datacenter de meerderheid aan stemmen en stopt het hele cluster. Plaats de witness altijd op een derde locatie of gebruik een Azure Cloud Witness.
- **Te hoge WAN-latentie bij synchrone Storage Replica:** Synchrone opslagreplicatie vereist een lage round-trip latency (doorgaans onder 5 ms). Hoge latentie vertraagt alle VM-schrijfoperaties in de primaire site.
- **Vergeten subnets en DNS-TTL aan te passen bij multi-subnet:** In een multi-subnet Stretch Cluster moet de cluster- of rolnaam een lage `HostRecordTTL` hebben (bijvoorbeeld 300 seconden) zodat clients na een site-failover snel naar het nieuwe IP-adres verbinden.
- **Handmatige Preferred Owners die botsen met `PreferredSite`:** Controleer dat de Preferred Owners van een rol niet uitsluitend op nodes in de andere site staan, anders werken beide regels elkaar tegen.

## Controle achteraf

Exporteer de XML-structuur van de Fault Domains en controleer dat alle nodes aan een site hangen en de cross-site parameters actief zijn.

```powershell safe
Get-ClusterFaultDomainXML
Get-ClusterGroup | Where-Object { $_.PreferredSite } | Select-Object Name, OwnerNode, PreferredSite, State
```

Controleer in de XML-uitvoer dat elke node onder de juiste `<Site>`-tag valt en test tijdens een gepland onderhoudsvenster een gecontroleerde site-failover.
---
id: wsrv-cluster-rolling-os-upgrade
title: Cluster Operating System Rolling Upgrade uitvoeren naar Windows Server 2022/2025
category: windows-server
subcategory: Failover Clustering
description: Upgrade een Failover Cluster stapsgewijs van Windows Server 2019 naar 2022 of 2025 met minimale downtime via Cluster OS Rolling Upgrade.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Failover Clustering, Hyper-V]
tags: [rolling upgrade, clusterfunctionallevel, update-clusterfunctionallevel, update-vmversion, failover cluster, upgrade, mixed-os mode, windows server]
wp: [P2-K1-W2, P2-K2-W1]
related: [windows-server-clusternode-drain-onderhoud, windows-server-in-place-upgrade-vs-migratie, windows-cluster-status-nodes]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Cluster Operating System Rolling Upgrade** vervang je het besturingssysteem van clusternodes één voor één — bijvoorbeeld van Windows Server 2019 naar 2022, of van 2022 naar 2025 — zonder het hele cluster stil te leggen of een nieuw cluster te bouwen. Tijdens de upgrade draait het cluster tijdelijk in **Mixed-OS mode**, waarbij nieuwe en oude nodes samenwerken op het oude `ClusterFunctionalLevel`.

De aanbevolen werkwijze per node is: pauzeren en leegtrekken (`Drain`), de node uit het cluster verwijderen (`Evict`), een schone installatie van het nieuwe besturingssysteem uitvoeren (inclusief identieke netwerk-, storage- en Hyper-V-configuratie), en de node weer toevoegen aan het cluster. Zodra alle nodes op de nieuwe OS-versie draaien, verhoog je het functionele niveau met `Update-ClusterFunctionalLevel` en werk je de Hyper-V VM-configuratieversies bij.

| ClusterFunctionalLevel | Besturingssysteemversie | Opmerking |
| --- | --- | --- |
| `9` | Windows Server 2016 | Minimale basis voor rolling upgrade naar 2019 |
| `10` | Windows Server 2019 | Ondersteunt rolling upgrade naar Windows Server 2022 |
| `11` | Windows Server 2022 | Ondersteunt rolling upgrade naar Windows Server 2025 |
| `12` | Windows Server 2025 | Nieuwste clusterniveau met volledige 2025-functionaliteit |

Houd de Mixed-OS-fase zo kort mogelijk (Microsoft adviseert maximaal 4 weken) en voer tijdens deze fase geen grote structuurwijzigingen uit zoals het aanmaken van nieuwe CSV's of Storage Spaces Direct-pools. Let erop dat `Update-ClusterFunctionalLevel` **onomkeerbaar** is: daarna kunnen nodes met het oude OS niet meer worden toegevoegd.

## Stappenplan

Controleer vooraf de gezondheid van het cluster, de huidige OS-versies en het actuele `ClusterFunctionalLevel`, en zorg dat er actuele back-ups zijn van alle workloads en de clusterconfiguratie.

```powershell safe
Import-Module FailoverClusters
Get-Cluster | Select-Object Name, ClusterFunctionalLevel, ClusterUpgradeVersion
Get-ClusterNode | Select-Object Name, State, MajorVersion, MinorVersion, BuildNumber | Format-Table -AutoSize
```

Pauzeer de eerste node (`SRV-HV01`) met `-Drain` zodat alle VM's via Live Migration naar andere nodes verhuizen, en verwijder de node daarna uit het cluster.

```powershell change admin
# Alle rollen verplaatsen van SRV-HV01 naar andere nodes
Suspend-ClusterNode -Name "SRV-HV01" -Drain -Wait

# Controleer dat er geen rollen meer op SRV-HV01 draaien
Get-ClusterGroup | Where-Object { $_.OwnerNode.Name -eq "SRV-HV01" }

# Node uit het cluster verwijderen
Remove-ClusterNode -Name "SRV-HV01" -Force
```

Voer nu op `SRV-HV01` een schone installatie van Windows Server 2022 of 2025 uit, installeer de vereiste rollen (`Hyper-V`, `Failover-Clustering`, `MPIO`) en herstel netwerk-, vSwitch- en storage-koppelingen. Voeg de node daarna vanaf een bestaande node (of vanaf de nieuwe node zelf) weer toe aan het cluster.

```powershell change admin
# Nieuwe node toevoegen aan het bestaande cluster (in Mixed-OS mode)
Add-ClusterNode -Name "SRV-HV01" -Cluster "CLU-HV01"
```

Herhaal deze cyclus voor elke resterende node. Pas wanneer **alle** nodes op de nieuwe Windows Server-versie draaien en gezond zijn, verhoog je het `ClusterFunctionalLevel` en optioneel de Hyper-V VM-versies.

```powershell danger admin
# ONOMKEERBAAR: verhoogt het cluster naar het nieuwe OS-niveau
Update-ClusterFunctionalLevel -Force

# Optioneel: Hyper-V VM-configuratieversies bijwerken (alleen bij uitgeschakelde VM's)
Get-VM | Where-Object { $_.State -eq 'Off' } | Update-VMVersion -Force
```

## Voorbeeld

Onderstaande uitvoer op `CLU-HV01` laat het controleren van de nodeversies en het verhogen van `ClusterFunctionalLevel` van `10` (2019) naar `11` (2022) zien.

```text output
PS C:\> Get-ClusterNode | Select-Object Name, State, MajorVersion, BuildNumber | Format-Table -AutoSize

Name     State MajorVersion BuildNumber
----     ----- ------------ -----------
SRV-HV01 Up              10       20348
SRV-HV02 Up              10       20348
SRV-HV03 Up              10       20348

PS C:\> Update-ClusterFunctionalLevel -Force
PS C:\> Get-Cluster | Select-Object Name, ClusterFunctionalLevel, ClusterUpgradeVersion

Name     ClusterFunctionalLevel ClusterUpgradeVersion
----     ---------------------- ---------------------
CLU-HV01                     11                     0
```

## Veelvoorkomende fouten

- **Twee OS-generaties overslaan in één rolling upgrade:** Een directe rolling upgrade van Windows Server 2016 naar 2022 of van 2019 naar 2025 wordt niet ondersteund; voer per stap maximaal één generatieverschil uit of migreer naar een nieuw cluster.
- **Virtuele switch-naam wijkt af op de opnieuw geïnstalleerde node:** Als de Hyper-V Virtual Switch op de nieuwe node niet exact dezelfde naam heeft als op de overige hosts, mislukt Live Migration terug naar de nieuwe node.
- **VM-versie bijwerken vóórdat alle nodes zijn geüpgraded:** Een VM met een hogere configuratieversie kan niet meer terugmigreren naar een node met een ouder besturingssysteem. Voer `Update-VMVersion` altijd pas uit ná `Update-ClusterFunctionalLevel`.
- **Cluster-validatie overslaan:** Draai na het toevoegen van de nieuwe nodes altijd `Test-Cluster` om firmware-, driver- of MPIO-verschillen direct op te sporen.

## Controle achteraf

Verifieer het nieuwe `ClusterFunctionalLevel`, de status van alle nodes en CSV's, en voer een clustervalidatierapport uit.

```powershell safe
Get-Cluster | Select-Object Name, ClusterFunctionalLevel, ClusterUpgradeVersion
Get-ClusterNode | Format-Table Name, State, MajorVersion, BuildNumber -AutoSize
Get-ClusterSharedVolume | Format-Table Name, State, OwnerNode -AutoSize
Test-Cluster -Include "Inventory", "Network", "System Configuration"
```

Controleer dat alle nodes dezelfde `BuildNumber` tonen, dat `ClusterFunctionalLevel` is bijgewerkt naar `11` (2022) of `12` (2025) en dat het validatierapport geen fouten meldt.
---
id: wsrv-cluster-sofs-vs-general-file-server
title: Scale-Out File Server (SOFS) versus klassieke General Use File Server Cluster
category: windows-server
subcategory: Failover Clustering
description: Kies de juiste geclusterde File Server-rol door Scale-Out File Server (SOFS) en File Server for General Use te vergelijken op architectuur, protocollen en beheer.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Failover Clustering, SMB 3.0, File Services]
tags: [sofs, scale-out file server, file server cluster, smb continuous availability, csv, active-active, active-passive, storage]
wp: [P2-K1-W1, B1-K2-W2]
related: [windows-server-hyperv-cluster-shared-volumes-csv-beheer, windows-server-storage-spaces-direct-s2d-concept, windows-cluster-status-nodes]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server Failover Clustering biedt twee fundamenteel verschillende rollen voor hoogbeschikbare bestandsopslag: **File Server for General Use** (klassiek) en **Scale-Out File Server for Application Data (SOFS)**. Hoewel beide SMB-shares aanbieden, zijn ze ontworpen voor totaal andere workloads en geeft een verkeerde keuze direct beperkingen in functies of prestaties.

Een klassieke **General Use File Server** werkt **Active-Passive** op een reguliere geclusterde schijf (geen CSV): slechts één node bedient de share op een gegeven moment, en bij een failover neemt een andere node de schijf over met een korte onderbreking. Een **Scale-Out File Server (SOFS)** werkt **Active-Active** bovenop **Cluster Shared Volumes (CSV)**: alle nodes publiceren dezelfde SMB 3.0-shares tegelijkertijd met *SMB Transparent Failover* en *SMB Multichannel*, ideaal voor grote, lang geopende bestanden zoals Hyper-V VHDX'en en SQL Server-databases.

| Kenmerk | File Server for General Use | Scale-Out File Server (SOFS) |
| --- | --- | --- |
| Architectuur | Active-Passive (één eigenaar per schijf) | Active-Active (alle nodes tegelijk actief) |
| Opslaglaag | Klassieke Clustered Disk (NTFS/ReFS) | Cluster Shared Volumes (CSV) |
| Ondersteunde protocollen | SMB 2/3 en NFS | Alleen SMB 3.0 en hoger |
| Doelworkload | Gebruikersmappen, homedrives, afdelingsdata | Hyper-V VHDX, SQL Server-data, applicatieopslag |
| FSRM, DFS-R, Shadow Copies | Volledig ondersteund | Niet ondersteund op SOFS-shares |
| Failover-ervaring | Korte herverbinding (seconden) | Vrijwel transparant (SMB Continuous Availability) |

Gebruik **File Server for General Use** zodra gebruikers rechtstreeks Office-documenten openen of wanneer je functies als File Server Resource Manager (FSRM-quota/screening), DFS Replication, Volume Shadow Copies (Vorige versies) of NFS nodig hebt. Kies **SOFS** uitsluitend voor server-naar-server applicatieopslag waar hoge bandbreedte en zero-downtime onderhoud centraal staan.

## Stappenplan

Controleer eerst welke File Server-rollen, geclusterde schijven en CSV's al aanwezig zijn in het cluster.

```powershell safe
Import-Module FailoverClusters
Get-ClusterGroup | Where-Object { $_.GroupType -in @('FileServer', 'ScaleOutFileServer') } |
    Select-Object Name, GroupType, OwnerNode, State | Format-Table -AutoSize

Get-ClusterSharedVolume | Select-Object Name, State, OwnerNode
```

Voor het inrichten van een **Scale-Out File Server** (op een reeds aanwezig CSV-volume) voeg je de SOFS-rol toe en maak je een Continuously Available SMB-share aan.

```powershell change admin
# Scale-Out File Server-rol aanmaken (heeft geen vast IP nodig; gebruikt node-IP's)
Add-ClusterScaleOutFileServerRole -Name "SOFS-APP01"

# Map op CSV aanmaken en SMB 3.0 Continuously Available share publiceren
New-Item -Path "C:\ClusterStorage\Volume1\HyperV-VMs" -ItemType Directory -Force | Out-Null
New-SmbShare -Name "HyperV-VMs" `
    -Path "C:\ClusterStorage\Volume1\HyperV-VMs" `
    -ScopeName "SOFS-APP01" `
    -FullAccess "CONTOSO\Cluster-HV-Nodes$" `
    -ContinuouslyAvailable $true
```

Kies je daarentegen voor een **klassieke General Use File Server** voor afdelingsdata, gebruik dan een beschikbare (niet-CSV) geclusterde schijf en een statisch IP-adres.

```powershell change admin
# Klassieke File Server-rol aanmaken met eigen IP en geclusterde schijf
Add-ClusterFileServerRole -Name "FS-DATA01" -Storage "Cluster Disk 2" -StaticAddress "10.10.20.50"

# Share aanmaken binnen de geclusterde scope
New-SmbShare -Name "Afdeling-Finance" `
    -Path "E:\Shares\Finance" `
    -ScopeName "FS-DATA01" `
    -FullAccess "CONTOSO\GG-Finance-Modify" `
    -EncryptData $true
```

## Voorbeeld

Onderstaande uitvoer toont het verschil in `ScopeName`, `ContinuouslyAvailable` en roltype wanneer beide typen geclusterde shares worden geïnspecteerd.

```text output
PS C:\> Get-ClusterGroup SOFS-APP01, FS-DATA01 | Select-Object Name, GroupType, OwnerNode, State | Format-Table -AutoSize

Name       GroupType          OwnerNode State
----       ---------          --------- -----
SOFS-APP01 ScaleOutFileServer SRV-FS01  Online
FS-DATA01  FileServer         SRV-FS02  Online

PS C:\> Get-SmbShare -ScopeName "SOFS-APP01" | Select-Object Name, ScopeName, Path, ContinuouslyAvailable | Format-Table -AutoSize

Name       ScopeName  Path                                   ContinuouslyAvailable
----       ---------  ----                                   ---------------------
HyperV-VMs SOFS-APP01 C:\ClusterStorage\Volume1\HyperV-VMs                    True
```

## Veelvoorkomende fouten

- **SOFS inzetten voor duizenden kleine Office-bestanden:** Omdat SOFS metadata-operaties (openen, sluiten, hernoemen) via de CSV Coordinator Node moet synchroniseren, presteert SOFS slechter dan een klassieke File Server bij intensieve gebruikersshares met veel kleine bestanden.
- **FSRM-quota of Vorige versies proberen in te schakelen op SOFS:** Deze functies worden niet ondersteund op CSV's met SOFS. Migreer gebruikersdata in dat geval naar een General Use File Server-rol.
- **`-ScopeName` vergeten bij `New-SmbShare`:** Zonder `-ScopeName` wordt een lokale share op één specifieke node aangemaakt in plaats van een geclusterde share die meebeweegt of op alle SOFS-nodes zichtbaar is.
- **Oude SMB 1.0/2.0-clients laten verbinden met SOFS:** SOFS vereist SMB 3.0 of nieuwer; oudere clients zonder SMB 3.0-ondersteuning kunnen geen verbinding maken met SOFS-shares.

## Controle achteraf

Controleer de geclusterde shares, de Continuous Availability-status en de actieve SMB-verbindingen op de nodes.

```powershell safe
Get-SmbShare | Where-Object { $_.Scoped -eq $true } |
    Select-Object ScopeName, Name, Path, ContinuouslyAvailable, EncryptData | Format-Table -AutoSize

Get-SmbWitnessClient | Format-Table ClientName, FileServerNodeName, State -AutoSize
```

Controleer dat de SOFS-share `ContinuouslyAvailable = True` toont en dat SMB Witness-clients netjes worden geregistreerd zodra applicatieservers verbinden.
---
id: wsrv-cluster-diagnostic-logs-get-clusterlog
title: Failover Cluster-logs genereren en analyseren met Get-ClusterLog
category: windows-server
subcategory: Failover Clustering
description: Genereer gedetailleerde clusterlogs met Get-ClusterLog en spoor de oorzaak van onverwachte failovers, quorumverlies of mislukte resources snel op.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Failover Clustering, Troubleshooting]
tags: [get-clusterlog, cluster.log, troubleshooting, failover, rcm, rhs, event log, failover cluster]
wp: [P2-K2-W1, P2-K2-W2]
related: [windows-cluster-status-nodes, wsrv-cluster-force-quorum-disaster-recovery, wsrv-cluster-vm-monitoring-health-detection]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een clusternode onverwacht uit het cluster valt of een geclusterde VM plotseling een failover uitvoert, geven de standaard Event Viewer-meldingen (zoals Event ID 1135 of 1069) vaak alleen het symptoom weer. Voor de exacte root cause — zoals gemiste heartbeats, een vertraagde opslagreactie of een vastgelopen resource-DLL — heb je het gedetailleerde **Cluster Log** nodig.

De PowerShell-cmdlet `Get-ClusterLog` verzamelt de ETW-traces van de Cluster-service op alle (of geselecteerde) nodes en schrijft ze weg als leesbare tekstbestanden (`<NodeNaam>_cluster.log`). Standaard zijn tijdstempels in UTC; met `-UseLocalTime` komen de tijden direct overeen met de lokale Event Viewer, wat correlatie tijdens een incident veel sneller maakt.

| Component in `cluster.log` | Volledige naam | Waar let je op bij foutanalyse |
| --- | --- | --- |
| `[RCM]` | Resource Control Manager | Beslissingen over failover, herstart en afhankelijkheden van rollen |
| `[RHS]` | Resource Hosting Subsystem | Uitvoering van IsAlive/LooksAlive-checks en resource-timeouts |
| `[NM]` / `[NETFT]` | Node Manager / NetFT | Verbroken cluster-heartbeats en netwerkroute-uitval |
| `[QUORUM]` / `[GUM]` | Quorum / Global Update Manager | Quorumverlies, witness-fouten en database-synchronisatie |
| `ERR` / `WARN` | Log-niveau | Direct filterpunt voor foutmeldingen rond het incidenttijdstip |

Beperk de loggrootte altijd met `-TimeSpan` (in minuten) wanneer je een recent incident onderzoekt. Zonder tijdslimiet kan een volledig clusterlog op een druk cluster honderden megabytes groot worden en onnodig lang duren om te genereren.

## Stappenplan

Controleer eerst de meest recente kritieke gebeurtenissen in het `FailoverClustering/Operational`-logboek om het exacte tijdstip van het incident vast te stellen.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName   = 'Microsoft-Windows-FailoverClustering/Operational'
    Level     = 1, 2, 3
    StartTime = (Get-Date).AddHours(-4)
} | Select-Object TimeCreated, Id, LevelDisplayName, Message -First 15 | Format-Table -Wrap
```

Genereer daarna voor alle clusternodes de clusterlogs van de afgelopen 60 minuten in lokale tijd naar een centrale analyse-map.

```powershell change admin
Import-Module FailoverClusters
$logPad = "C:\Temp\ClusterLogs"
New-Item -Path $logPad -ItemType Directory -Force | Out-Null

# Logs van alle nodes ophalen (laatste 60 minuten, lokale tijd)
Get-ClusterLog -TimeSpan 60 -UseLocalTime -Destination $logPad
```

Filter de gegenereerde logs direct met `Select-String` op foutmeldingen, quorumgebeurtenissen, RHS-timeouts en netwerkuitval.

```powershell safe
Select-String -Path "C:\Temp\ClusterLogs\*_cluster.log" `
    -Pattern " ERR | WARN |lost quorum|IsAlive|LooksAlive|NetFT|Deadlock|failover" |
    Select-Object -First 40 | Format-Table Filename, LineNumber, Line -Wrap
```

## Voorbeeld

Onderstaande uitvoer op `SRV-HV01.contoso.local` toont het genereren van de logs en een typisch fragment uit `SRV-HV01_cluster.log` waarbij een verbroken heartbeat via NetFT leidt tot het verwijderen van node `SRV-HV02` uit het cluster.

```text output
PS C:\> Get-ClusterLog -TimeSpan 30 -UseLocalTime -Destination "C:\Temp\ClusterLogs"

Mode                 LastWriteTime         Length Name
----                 -------------         ------ ----
-a----         9-12-2026     15:10       14820412 SRV-HV01_cluster.log
-a----         9-12-2026     15:10       13904118 SRV-HV02_cluster.log

PS C:\> Select-String -Path "C:\Temp\ClusterLogs\SRV-HV01_cluster.log" -Pattern "ERR |NetFT" | Select-Object -First 3

SRV-HV01_cluster.log:14201:00001a24.00001c10::2026/12/09-14:58:11.402 WARN  [IM] got event: Remote endpoint 10.10.20.12:~3343~ unreachable from 10.10.20.11:~3343~
SRV-HV01_cluster.log:14219:00001a24.00001c10::2026/12/09-14:58:21.415 ERR   [NM] Node 2 (SRV-HV02) missed consecutive heartbeats; initiating regroup.
SRV-HV01_cluster.log:14284:00001a24.00002104::2026/12/09-14:58:22.008 INFO  [RCM] Initiating failover for group VM-ERP01 from node 2 to node 1.
```

## Veelvoorkomende fouten

- **Tijdsverschil door vergeten van `-UseLocalTime`:** Zonder `-UseLocalTime` staan de clusterlogs in UTC, waardoor je in Nederland 1 of 2 uur naast het tijdstip uit de Event Viewer zoekt en de oorzaak mist.
- **Alleen op de getroffen node zoeken:** Als een node plotseling crasht (BSOD of stroomuitval), staat het laatste stuk niet altijd in het lokale log van die node. Lees altijd óók het `cluster.log` van de overgebleven nodes om te zien wat zij waarnamen.
- **Niet-bereikbare node veroorzaakt fout in `Get-ClusterLog`:** Als één node offline is, meldt `Get-ClusterLog` een waarschuwing voor die node maar haalt nog steeds de logs van de actieve nodes op. Specificeer eventueel `-Node "SRV-HV01"` om gericht op één node te draaien.
- **Te kleine `-TimeSpan` gebruiken bij een vertraagde melding:** Wanneer een incident pas uren later wordt gemeld, vergroot je `-TimeSpan` (bijvoorbeeld `480` voor 8 uur) en gebruik je `-Destination` op een schijf met voldoende vrije ruimte.

## Controle achteraf

Controleer na het oplossen van de oorzaak of er geen nieuwe kritieke clusterfouten meer optreden en ruim grote tijdelijke logbestanden op.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName   = 'Microsoft-Windows-FailoverClustering/Operational'
    Level     = 1, 2
    StartTime = (Get-Date).AddMinutes(-30)
} -ErrorAction SilentlyContinue | Select-Object TimeCreated, Id, Message

Get-ClusterNode | Select-Object Name, State
```

Bevestig dat er in de laatste 30 minuten geen nieuwe `Critical`- of `Error`-events zijn bijgekomen en dat alle verwachte clusternodes weer op `Up` staan.
---
id: wsrv-cluster-force-quorum-disaster-recovery
title: Failover Cluster starten met Force Quorum (/fq) bij noodherstel
category: windows-server
subcategory: Failover Clustering
description: Herstel een uitgevallen Failover Cluster wanneer de meerderheid van de nodes en de witness niet beschikbaar zijn door veilig Force Quorum toe te passen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Failover Clustering, Disaster Recovery]
tags: [force quorum, fixquorum, preventquorum, disaster recovery, split-brain, clussvc, quorum, failover cluster]
wp: [P2-K2-W2, P2-K1-W1]
related: [failover-clustering-concept-quorum, wsrv-cluster-dynamic-quorum-node-weight, wsrv-cluster-diagnostic-logs-get-clusterlog]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer door een grote storing — zoals uitval van een volledig datacenter — minder dan de helft van de quorumstemmen overblijft en ook de witness onbereikbaar is, stopt de Cluster-service automatisch op de overgebleven nodes om split-brain te voorkomen. In zo'n noodsituatie kan het cluster niet uit zichzelf starten, zelfs niet als de overgebleven hosts en opslag op de DR-site volledig operationeel zijn.

Met **Force Quorum** (`Start-ClusterNode -FixQuorum` of `net start clussvc /fq`) dwing je een overgebleven node om de Cluster-service toch te starten zonder meerderheid aan stemmen. Deze ingreep is krachtig maar risicovol: je mag Force Quorum **uitsluitend** gebruiken wanneer je absoluut zeker weet dat de uitgevallen nodes echt uit staan of volledig gescheiden zijn, anders ontstaat een split-brain waarbij twee clusterhelften tegelijk op dezelfde gedeelde opslag schrijven.

| Commando / Parameter | Doel | Wanneer gebruiken |
| --- | --- | --- |
| `Start-ClusterNode -FixQuorum` | Start Cluster-service in Force Quorum-modus | Op de eerste overgebleven DR-node tijdens noodherstel |
| `net start clussvc /fq` | CMD-equivalent van `-FixQuorum` | Wanneer PowerShell-clusterbeheer niet beschikbaar is |
| `(Get-ClusterNode).NodeWeight = 0` | Ontneemt stemrecht van uitgevallen nodes | Direct ná Force Quorum, zodat het cluster normaal quorum bereikt |
| `Start-ClusterNode -PreventQuorum` | Start herstelde node zonder eigen quorum te vormen | Bij het terugbrengen van de oude meerderheid om split-brain te voorkomen |

Zodra de eerste node met `-FixQuorum` online is, draait het cluster in *Force Quorum state*. Je moet daarna de stemmen (`NodeWeight`) van de uitgevallen nodes op `0` zetten of de overige gezonde nodes laten aansluiten, zodat het cluster de Force Quorum-toestand verlaat en weer op reguliere wijze quorum heeft.

## Stappenplan

Verifieer eerst dat de Cluster-service op de doelnode gestopt is en bevestig fysiek of via out-of-band management (iDRAC/iLO) dat de uitgevallen primaire nodes daadwerkelijk uitgeschakeld zijn.

```powershell safe
Get-Service -Name ClusSvc
```

Start de Cluster-service op één overgebleven node (`SRV-DR01`) met `-FixQuorum`. Gebruik PowerShell of de klassieke CMD-variant.

```powershell danger admin
Import-Module FailoverClusters

# Cluster geforceerd starten op de overgebleven DR-node
Start-ClusterNode -Name "SRV-DR01" -FixQuorum
```

Alternatief via een verhoogde Opdrachtprompt (`cmd`):

```cmd admin
net stop clussvc
net start clussvc /fq
```

Pas direct nadat het cluster bereikbaar is de `NodeWeight` van de uitgevallen primaire nodes aan naar `0` (en zorg dat de overgebleven DR-nodes `NodeWeight = 1` hebben), zodat het cluster weer een geldige meerderheid vormt. Start eventueel andere gezonde DR-nodes gewoon op met `Start-ClusterNode`.

```powershell change admin
# Uitgevallen primaire nodes tijdelijk stemrecht ontnemen
(Get-ClusterNode -Name "SRV-HV01").NodeWeight = 0
(Get-ClusterNode -Name "SRV-HV02").NodeWeight = 0

# Zekerstellen dat overgebleven DR-nodes een stem hebben
(Get-ClusterNode -Name "SRV-DR01").NodeWeight = 1
(Get-ClusterNode -Name "SRV-DR02").NodeWeight = 1

# Eventuele tweede DR-node normaal starten
Start-ClusterNode -Name "SRV-DR02"
```

Wanneer later de uitgevallen primaire nodes (`SRV-HV01` en `SRV-HV02`) weer worden hersteld en opgestart, voorkom je dat zij een eigen cluster vormen door de Cluster-service op die nodes te starten met `-PreventQuorum` (of `/pq`), zodat ze zich netjes bij het actieve DR-cluster voegen.

```powershell change admin
# Uitvoeren op de herstelde oude nodes bij terugkeer in het cluster
Start-ClusterNode -Name "SRV-HV01" -PreventQuorum
Start-ClusterNode -Name "SRV-HV02" -PreventQuorum
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DR01.contoso.local` toont het geforceerd starten van het cluster en de controle van de resulterende node- en stemstatus.

```text output
PS C:\> Start-ClusterNode -Name "SRV-DR01" -FixQuorum

Name     ID State Type
----     -- ----- ----
SRV-DR01  3 Up    Node

PS C:\> Get-ClusterNode | Select-Object Name, State, NodeWeight, DynamicWeight | Format-Table -AutoSize

Name     State NodeWeight DynamicWeight
----     ----- ---------- -------------
SRV-HV01 Down           0             0
SRV-HV02 Down           0             0
SRV-DR01 Up             1             1
SRV-DR02 Up             1             1
```

## Veelvoorkomende fouten

- **Force Quorum starten terwijl de primaire site alleen netwerk-geïsoleerd is:** Als de primaire nodes nog draaien en dezelfde opslag of Active Directory-database bijwerken, veroorzaakt Force Quorum een split-brain met ernstige datacorruptie. Bevestig altijd eerst volledige uitval of isolatie.
- **Vergeten de oude nodes met `-PreventQuorum` terug te brengen:** Als de oude meerderheid terugkomt zonder `-PreventQuorum` en hun oude clusterdatabase is leidend, kunnen zij het DR-cluster overschrijven of een tweede partitie vormen.
- **Vergeten een nieuwe witness of `NodeWeight` te herstellen na DR:** Zodra alle nodes weer gezond terug zijn, zet je `NodeWeight` op `1` en herstel je de witness zodat de normale quorumarchitectuur weer actief is.
- **Storage-replicatie niet eerst als primaire kopie gepromoveerd:** Bij Storage Replica of SAN-replicatie blijven gerepliceerde schijven op de DR-site vaak read-only totdat je de replicatierichting omdraait. Promoveer opslag voordat je VM's en rollen start.

## Controle achteraf

Controleer na het starten met Force Quorum dat de Cluster-service stabiel draait, dat de kritieke rollen online zijn en dat er in Event Viewer geen actieve Force Quorum-waarschuwing meer blijft hangen nadat de gewichten zijn bijgewerkt.

```powershell safe
Get-ClusterNode | Select-Object Name, State, NodeWeight, DynamicWeight | Format-Table -AutoSize
Get-ClusterGroup | Select-Object Name, OwnerNode, State | Format-Table -AutoSize
Get-WinEvent -FilterHashtable @{
    LogName   = 'Microsoft-Windows-FailoverClustering/Operational'
    Id        = 1177, 1564, 1641
    StartTime = (Get-Date).AddMinutes(-30)
} -ErrorAction SilentlyContinue | Select-Object TimeCreated, Id, Message
```

Controleer dat de gewenste rollen op `Online` staan en dat de actieve DR-nodes `DynamicWeight = 1` hebben.
---
id: wsrv-cluster-vm-monitoring-health-detection
title: Hyper-V VM Monitoring en Guest Service Health Detection configureren
category: windows-server
subcategory: Failover Clustering
description: Bewaak Windows-services en Event ID's binnen geclusterde Hyper-V-VM's zodat het Failover Cluster een vastgelopen applicatie automatisch herstelt.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Failover Clustering, Hyper-V]
tags: [vm monitoring, health detection, add-clustervmmonitoreditem, hyper-v, failover cluster, heartbeat, services, automatische herstart]
wp: [P2-K1-W2, P2-K2-W1]
related: [windows-cluster-status-nodes, wsrv-cluster-preferred-owners-anti-affinity, wsrv-cluster-diagnostic-logs-get-clusterlog]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard Hyper-V Failover Cluster bewaakt de gezondheid van de fysieke hosts en de VM-heartbeat, maar ziet niet of een kritieke applicatieservice *binnen* de gast-VM is gecrasht of vastgelopen. Wanneer bijvoorbeeld de SQL Server- of IIS-service binnen een Windows-VM stopt terwijl het besturingssysteem zelf nog reageert, grijpt het cluster zonder extra configuratie niet in.

Met **Hyper-V VM Monitoring** kan het Failover Cluster specifieke Windows-services en Event Log-gebeurtenissen in de gast-VM bewaken. Zodra een bewaakte service stopt (en niet zelf via Windows Service Recovery herstart) of een geconfigureerde Event ID optreedt, meldt de gast-VM dit aan het cluster. Het cluster logt een waarschuwing (`Event ID 1250`), herstart de VM standaard eerst op dezelfde host en verplaatst de VM bij aanhoudende fouten naar een andere clusternode.

| Voorwaarde / Onderdeel | Locatie | Vereiste configuratie |
| --- | --- | --- |
| Domeinlidmaatschap | Host en gast-VM | Beide lid van hetzelfde AD-domein (of vertrouwd domein) |
| Integratieservices | Hyper-V VM | `Heartbeat`-integratieservice ingeschakeld |
| Firewallregels | Gast-VM | Firewallgroep `Virtual Machine Monitoring` ingeschakeld |
| Beheerrechten | Gast-VM | Beheeraccount dat monitoring instelt is lid van lokale `Administrators` in de VM |
| Recovery-actie | Gast-VM (service) | Service Recovery-acties op `Take No Action` of eerst eenmaal herstarten vóór VM-reset |

Configureer VM Monitoring bewust en test het herstelgedrag eerst op een test-VM. Als een service crasht door een corrupte configuratie, lost het herstarten of verplaatsen van de hele VM de fout niet op en ontstaat anders een herstartlus.

## Stappenplan

Controleer eerst op de Hyper-V-host of de `Heartbeat`-integratieservice actief is op de doel-VM (`VM-SQL01`) en schakel daarna **binnen de gast-VM** de vereiste Windows Firewall-regels in.

```powershell safe
# Uitvoeren op de Hyper-V clusternode
Get-VMIntegrationService -VMName "VM-SQL01" -Name "Heartbeat" | Select-Object VMName, Name, Enabled, PrimaryStatusDescription
```

Schakel de firewallregels in **op de gast-VM** (bijvoorbeeld via PowerShell Direct of een sessie in de VM):

```powershell change admin
# Uitvoeren IN de gast-VM (VM-SQL01)
Enable-NetFirewallRule -DisplayGroup "Virtual Machine Monitoring"
Get-NetFirewallRule -DisplayGroup "Virtual Machine Monitoring" | Select-Object DisplayName, Enabled, Profile
```

Voeg vervolgens op de **Hyper-V clusternode** de te bewaken Windows-service en eventueel een kritieke Event ID toe met `Add-ClusterVMMonitoredItem`.

```powershell change admin
Import-Module FailoverClusters

# Windows-service binnen de gast-VM bewaken (gebruik de korte ServiceName, bijv. Spooler of MSSQLSERVER)
Add-ClusterVMMonitoredItem -VirtualMachine "VM-SQL01" -Service "MSSQLSERVER"

# Optioneel: specifieke Event ID in het Application-logboek bewaken
Add-ClusterVMMonitoredItem -VirtualMachine "VM-SQL01" `
    -EventLog "Application" `
    -EventSource "MSSQLSERVER" `
    -EventID 17052
```

## Voorbeeld

Onderstaande uitvoer op `SRV-HV01.contoso.local` toont het toevoegen en verifiëren van een bewaakte service en gebeurtenis voor `VM-SQL01`.

```text output
PS C:\> Get-ClusterVMMonitoredItem -VirtualMachine "VM-SQL01"

ClusterObject : Virtual Machine VM-SQL01
Type          : Service
Name          : MSSQLSERVER
EventLog      :
EventSource   :
EventID       :

ClusterObject : Virtual Machine VM-SQL01
Type          : Event
Name          :
EventLog      : Application
EventSource   : MSSQLSERVER
EventID       : 17052
```

## Veelvoorkomende fouten

- **Firewallgroep `Virtual Machine Monitoring` niet ingeschakeld in de gast-VM:** Zonder deze RPC/DCOM-regels mislukt `Add-ClusterVMMonitoredItem` met een verbindings- of RPC-fout (`The RPC server is unavailable`).
- **DisplayName gebruiken in plaats van ServiceName:** Geef bij `-Service` altijd de technische servicenaam op (zoals `W3SVC` of `MSSQLSERVER` uit `Get-Service`), niet de weergavenaam.
- **Geen lokale administratorrechten in de gast-VM:** Het account waarmee je `Add-ClusterVMMonitoredItem` uitvoert, moet tijdens de configuratie beheerrechten hebben op zowel het cluster als binnen de gast-VM.
- **Geen onderscheid maken tussen service-herstel en VM-herstel:** Laat Windows eerst 1 of 2 keer de service zelf herstarten (via de Recovery-tab van de service) en pas bij blijvende uitval het cluster de VM resetten, zodat een korte hik niet direct een volledige VM-reboot veroorzaakt.

## Controle achteraf

Controleer alle geconfigureerde bewaakte items voor de VM en verifieer in de `FailoverClustering/Operational`-logs dat er geen verbindingsfouten met de gast-VM worden gemeld.

```powershell safe
Get-ClusterVMMonitoredItem -VirtualMachine "VM-SQL01" | Format-Table Type, Name, EventLog, EventSource, EventID -AutoSize
Get-ClusterResource -Name "Virtual Machine VM-SQL01" | Select-Object Name, State, OwnerNode, RestartAction, RestartThreshold
```

Controleer in de uitvoer dat alle gewenste services en Event ID's worden weergegeven en dat `RestartAction` en `RestartThreshold` aansluiten op het gewenste herstelbeleid van de VM.
