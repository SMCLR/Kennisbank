---
id: virt-hyperv-vswitch-converged-nic-set
title: Converged networking op Hyper-V met Switch Embedded Teaming (SET) en host-vNIC's
category: virtualisatie
subcategory: Hyper-V
description: Configuratie van converged networking op Hyper-V met Switch Embedded Teaming (SET), host-vNIC's, VLAN-isolatie en team mapping via PowerShell.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, set, switch-embedded-teaming, converged-networking, vswitch, vnic, vlan, nic-teaming, powershell]
wp: [B1-K2-W1, P2-K1-W1]
related: [hyperv-virtual-switches, hyperv-vlan-host-vm-trunk-configuratie, virt-hyperv-rdma-smb-direct-csv-verkeer]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V Networking | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v-virtual-switch/rdma-and-switch-embedded-teaming | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een converged netwerkontwerp opzetten op een Hyper-V-host met Switch Embedded Teaming (SET). In plaats van aparte fysieke netwerkkaarten per verkeerstype bundel je twee of meer identieke 10/25 GbE-adapters in één SET-vSwitch en maak je logische host-vNIC's aan voor Management, CSV/SMB en Live Migration.

## Architectuur en kernbegrippen

Switch Embedded Teaming is de moderne opvolger van klassieke LBFO-teaming (*NIC Teaming*) voor Hyper-V. Sinds Windows Server 2022 wordt het koppelen van een Hyper-V vSwitch aan een LBFO-team niet langer ondersteund. SET integreert de teaming-laag rechtstreeks in de Hyper-V Virtual Switch, waardoor geavanceerde offload-functies zoals RDMA, VMMQ en SR-IOV behouden blijven.

| Onderdeel | Functie binnen SET | Belangrijke vereiste of richtlijn |
| --- | --- | --- |
| Fysieke NIC-leden | 1 tot 8 fysieke netwerkadapters in de SET-switch | Symmetrische adapters (zelfde merk, model, firmware en snelheid) |
| Load Balancing Algorithm | Verdeelt uitgaand verkeer over fysieke NIC's | `Dynamic` (standaard, aanbevolen) of `HyperVPort` |
| Host-vNIC (`-ManagementOS`) | Virtuele netwerkadapter voor het host-besturingssysteem | Aparte vNIC's voor Management, SMB1, SMB2 en LiveMigration |
| VLAN-tag op host-vNIC | Scheidt host-verkeer op laag 2 | Fysieke switchpoorten configureren als 802.1Q trunk |
| Team Mapping | Koppelt een SMB-vNIC aan een voorkeurs-NIC (affiniteit) | Voorkomt onnodige cross-NIC routing bij RDMA en SMB Multichannel |

## Configuratie en commando's

Controleer eerst de beschikbare fysieke adapters en bestaande switches op de Hyper-V-host:

```powershell safe
Get-NetAdapter | Select-Object Name, InterfaceDescription, Status, LinkSpeed
Get-VMSwitch | Select-Object Name, SwitchType, EmbeddedTeamingEnabled
```

Maak daarna de SET-vSwitch aan met twee identieke adapters, schakel de standaard host-vNIC uit (`-AllowManagementOS $false`) en voeg gecontroleerd aparte host-vNIC's met VLAN-tagging en team mapping toe:

```powershell change admin
New-VMSwitch -Name "SET-Switch" -NetAdapterName "NIC1","NIC2" -EnableEmbeddedTeaming $true -AllowManagementOS $false
Set-VMSwitchTeam -Name "SET-Switch" -LoadBalancingAlgorithm Dynamic

Add-VMNetworkAdapter -ManagementOS -Name "Management" -SwitchName "SET-Switch"
Set-VMNetworkAdapterVlan -ManagementOS -VMNetworkAdapterName "Management" -Access -VlanId 10

Add-VMNetworkAdapter -ManagementOS -Name "SMB1" -SwitchName "SET-Switch"
Add-VMNetworkAdapter -ManagementOS -Name "SMB2" -SwitchName "SET-Switch"
Set-VMNetworkAdapterVlan -ManagementOS -VMNetworkAdapterName "SMB1" -Access -VlanId 20
Set-VMNetworkAdapterVlan -ManagementOS -VMNetworkAdapterName "SMB2" -Access -VlanId 21

Set-VMNetworkAdapterTeamMapping -ManagementOS -VMNetworkAdapterName "SMB1" -NetAdapterName "NIC1"
Set-VMNetworkAdapterTeamMapping -ManagementOS -VMNetworkAdapterName "SMB2" -NetAdapterName "NIC2"
```

## Voorbeeld

Uitvoer van `Get-VMSwitchTeam` en `Get-VMNetworkAdapterTeamMapping -ManagementOS` na een geslaagde configuratie:

```text output
Name       : SET-Switch
NetAdapterInterfaceDescription : {Mellanox ConnectX-6 Lx #1, Mellanox ConnectX-6 Lx #2}
TeamingMode                    : SwitchIndependent
LoadBalancingAlgorithm         : Dynamic

ParentAdapter : Management
NetAdapterName:

ParentAdapter : SMB1
NetAdapterName: NIC1

ParentAdapter : SMB2
NetAdapterName: NIC2
```

## Veelvoorkomende fouten

- **LACP activeren op de fysieke switchpoorten**: SET ondersteunt uitsluitend `SwitchIndependent` teaming. Als LACP op de fysieke switch aanstaat, ontstaat pakketverlies of valt één uplink weg.
- **Verschillende typen NIC's combineren**: SET eist identieke netwerkadapters. Het mengen van bijvoorbeeld een Intel- en Broadcom-NIC wordt bij het aanmaken van de switch geweigerd.
- **Management-verbinding verliezen tijdens aanmaken**: Voer het aanmaken van de SET-switch en de `Management`-vNIC met IP-configuratie uit via een script of out-of-band console (iDRAC/iLO) als je de huidige beheer-NIC opneemt in de switch.
- **Geen VLAN-trunk op de fysieke switch**: Wanneer host-vNIC's VLAN-tags gebruiken maar de switchpoort alleen untagged verkeer toestaat, zijn Management en SMB niet bereikbaar.

## Controle achteraf

- Controleer met `Get-VMSwitchTeam -Name "SET-Switch"` dat alle fysieke leden actief zijn en `LoadBalancingAlgorithm` op `Dynamic` staat.
- Verifieer met `Get-VMNetworkAdapterVlan -ManagementOS` dat elke host-vNIC het juiste VLAN-ID heeft.
- Test failover door één fysieke netwerkkabel los te koppelen en te bevestigen dat Management en SMB-verkeer zonder sessieverlies doorgaan via de overgebleven NIC.

---
id: virt-hyperv-rdma-smb-direct-csv-verkeer
title: Hyper-V host-netwerken scheiden voor Management, CSV, Live Migration en SMB Direct (RDMA)
category: virtualisatie
subcategory: Hyper-V
description: Scheiden en prioriteren van Hyper-V-clusterverkeer (Management, CSV, Live Migration en SMB Direct/RDMA) met VLAN's, DCB/QoS en clusterrollen.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, rdma, smb-direct, csv, live-migration, dcb, qos, failover-clustering, pfc, netwerksegmentatie]
wp: [B1-K2-W1, P2-K1-W2]
related: [virt-hyperv-vswitch-converged-nic-set, virt-hyperv-live-migration-compression-smb, hyperv-replica-live-migration-cluster]
status: practice
errorcodes: []
source: Microsoft Learn Deploy SMB Direct | https://learn.microsoft.com/en-us/windows-server/storage/file-server/smb-direct | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Host-verkeer in een Hyper-V Failover Cluster netjes scheiden en prioriteren zodat opslagverkeer (CSV/SMB Direct), Live Migration en cluster-heartbeats elkaar niet verdringen. Met RDMA (RoCEv2 of iWARP) en Data Center Bridging (DCB) verlaag je de CPU-belasting en voorkom je packet drops bij hoge I/O.

## Architectuur en kernbegrippen

In een Hyper-V-cluster heeft elk verkeerstype eigen eisen aan latentie, bandbreedte en routering. Cluster Shared Volumes (CSV) en Storage Spaces Direct leunen zwaar op SMB 3.x met SMB Multichannel en SMB Direct (RDMA). Voor RoCEv2 is *Priority Flow Control* (PFC) en *Enhanced Transmission Selection* (ETS) op zowel de Windows-hosts als de fysieke Top-of-Rack-switches noodzakelijk.

| Verkeerstype | Aanbevolen subnet / routering | Cluster Network Role | Prioriteit / DCB (RoCEv2) |
| --- | --- | --- | --- |
| Management | Gerouteerd VLAN met default gateway | Cluster and Client | Standaard (Priority 0) |
| CSV / SMB Direct (RDMA) | Niet-gerouteerde aparte VLAN's (bijv. 2 subnetten) | Cluster Only | PFC op Priority 3, ETS bijv. 50% |
| Live Migration | Aparte niet-gerouteerde VLAN of gedeeld via SMB | Cluster Only | ETS bijv. 30-40% (of SMB Direct) |
| VM-netwerken | Gescheiden productie-VLAN's via vSwitch | Niet van toepassing | Bandbreedte-cap indien nodig |

## Configuratie en commando's

Inspecteer eerst de RDMA-status, SMB-interfaces en huidige cluster-netwerkrollen:

```powershell safe
Get-NetAdapterRdma | Select-Object Name, Enabled, OperationalState
Get-SmbServerNetworkInterface | Select-Object InterfaceIndex, IpAddress, LinkSpeed, RdmaCapable
Get-ClusterNetwork | Select-Object Name, Address, Role, Metric, AutoMetric
```

Schakel RDMA in op de SMB-host-vNIC's en configureer DCB/QoS met Priority Flow Control (PFC) op prioriteit 3 voor SMB Direct (poort 445) en bandbreedtereservering via ETS:

```powershell change admin
Enable-NetAdapterRdma -Name "SMB1","SMB2"

New-NetQosPolicy -Name "SMBDirect" -NetDirectPortMatchCondition 445 -PriorityValue8021Action 3
New-NetQosPolicy -Name "ClusterHeartbeat" -Cluster -PriorityValue8021Action 7

Enable-NetQosFlowControl -Priority 3
Disable-NetQosFlowControl -Priority 0,1,2,4,5,6,7

New-NetQosTrafficClass -Name "SMB" -Priority 3 -BandwidthPercentage 50 -Algorithm ETS
New-NetQosTrafficClass -Name "Cluster" -Priority 7 -BandwidthPercentage 2 -Algorithm ETS

Set-NetQosDcbxSetting -Willing $false
Enable-NetAdapterQos -Name "NIC1","NIC2"
```

Stel vervolgens de cluster-netwerkrol voor het SMB/CSV-netwerk expliciet in op `Cluster` (alleen intern clusterverkeer):

```powershell change admin
(Get-ClusterNetwork -Name "Cluster Network 2").Role = "Cluster"
```

## Voorbeeld

Uitvoer van `Get-SmbMultichannelConnection` tijdens actief CSV- of SMB-verkeer over RDMA:

```text output
Server Name  Selected  Client IP     Server IP     Client Interface Index  Server Interface Index  Client RSS Capable  Client RDMA Capable
-----------  --------  ---------     ---------     ----------------------  ----------------------  ------------------  -------------------
HV-NODE02    True      10.20.20.11   10.20.20.12   18                      18                      True                True
HV-NODE02    True      10.20.21.11   10.20.21.12   19                      19                      True                True
```

## Veelvoorkomende fouten

- **DCB-mismatch tussen host en fysieke switch**: Als PFC op prioriteit 3 wel op Windows maar niet op de switch staat (of omgekeerd), daalt de RDMA-doorvoer drastisch of valt SMB terug op standaard TCP.
- **Default gateway instellen op SMB- of Live Migration-NIC's**: Meerdere default gateways op een Hyper-V-host veroorzaken asymmetrische routering en verbroken clusterverbindingen. Alleen de Management-NIC krijgt een default gateway.
- **Beide SMB-vNIC's in hetzelfde subnet plaatsen**: SMB Multichannel werkt het meest voorspelbaar en fouttolerant wanneer elke SMB-vNIC een eigen subnet en VLAN gebruikt.
- **Vergeten DCBX Willing uit te zetten**: Als `Set-NetQosDcbxSetting -Willing $true` actief blijft zonder bijpassende switch-DCBX, kan de switch de lokale QoS-configuratie overschrijven.

## Controle achteraf

- Controleer met `Get-SmbMultichannelConnection` dat `Client RDMA Capable` op `True` staat voor alle SMB-paden.
- Verifieer met `Get-NetAdapterQos` dat `OperationalTrafficClasses` en `OperationalFlowControl` op beide fysieke NIC's overeenkomen met het ontwerp.
- Controleer in Failover Cluster Manager of via `Get-ClusterNetwork` dat het Management-netwerk op `ClusterAndClient` staat en de opslagnetwerken op `Cluster`.

---
id: virt-hyperv-vm-configuration-version-upgrade
title: Hyper-V VM Configuration Version controleren en veilig upgraden na host-upgrade
category: virtualisatie
subcategory: Hyper-V
description: Controleren van de Hyper-V VM Configuration Version en Cluster Functional Level, en het veilig uitvoeren van een eenrichtingsupgrade via Update-VMVersion.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, vm-configuration-version, update-vmversion, rolling-upgrade, cluster-functional-level, powershell, migratie]
wp: [B1-K2-W2, P2-K1-W2]
related: [hyperv-vm-aanmaken-powershell, hyperv-replica-live-migration-cluster, virt-hyperv-event-logs-vmms-worker]
status: practice
errorcodes: []
source: Microsoft Learn Upgrade VM Version | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/deploy/upgrade-virtual-machine-version-in-hyper-v-on-windows-or-windows-server | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een upgrade van Hyper-V-hosts (bijvoorbeeld van Windows Server 2019 naar 2022 of 2025) behouden bestaande VM's hun oude *Configuration Version*. Met deze procedure controleer je de ondersteunde versies en upgrade je VM's pas op het veilige moment, zodat nieuwe Hyper-V-functies beschikbaar komen zonder Live Migration te breken.

## Architectuur en kernbegrippen

De VM Configuration Version bepaalt de compatibiliteit van de virtuele hardware, het configuratieformaat (`.vmcx`/`.vmrs`) en de beschikbare Hyper-V-features. Een upgrade van de configuratieversie is een **eenrichtingsactie**: een VM met versie 10.0 kan niet meer worden gemigreerd of geïmporteerd naar een Windows Server 2019-host (maximaal versie 9.0).

| Windows Server-versie | Standaard VM-versie | Ondersteunde VM-versies | Belangrijke opmerking |
| --- | --- | --- | --- |
| Windows Server 2016 | 8.0 | 5.0 t/m 8.0 | Introductie binair `.vmcx`-formaat |
| Windows Server 2019 | 9.0 | 5.0 t/m 9.0 | Verbeterde Shielded VM en vTPM-functies |
| Windows Server 2022 | 10.0 | 5.0 t/m 10.0 | Ondersteuning voor geneste virtualisatie op AMD |
| Windows Server 2025 | 12.0 | 8.0 t/m 12.0 | Versies lager dan 8.0 worden niet meer ondersteund |

In een Failover Cluster bepaalt het *Cluster Functional Level* de standaardversie voor nieuwe VM's tijdens een Cluster OS Rolling Upgrade. Zolang het cluster nog in mixed-OS-modus draait, blijft de oude standaardversie actief.

## Configuratie en commando's

Controleer eerst welke versies de host ondersteunt, wat het huidige cluster-niveau is en welke versies de VM's draaien:

```powershell safe
Get-VMHostSupportedVersion | Select-Object Name, Version, IsDefault
Get-Cluster | Select-Object Name, ClusterFunctionalLevel
Get-VM | Select-Object Name, State, Version | Sort-Object Version, Name
```

Zodra **alle** cluster-nodes zijn bijgewerkt naar de nieuwe Windows Server-versie en stabiel draaien, verhoog je eerst het Cluster Functional Level (indien van toepassing). Schakel daarna de te upgraden VM netjes uit en voer de versie-upgrade uit:

```powershell change admin
Update-ClusterFunctionalLevel -Force

Stop-VM -Name "SRV-APP01"
Update-VMVersion -Name "SRV-APP01" -Confirm:$false
Start-VM -Name "SRV-APP01"
```

Wil je alle uitgeschakelde VM's op een host met een versie lager dan `10.0` in één keer bijwerken:

```powershell change admin
Get-VM | Where-Object { $_.State -eq 'Off' -and [version]$_.Version -lt [version]'10.0' } | Update-VMVersion -Force
```

## Voorbeeld

Uitvoer van `Get-VMHostSupportedVersion` op een Windows Server 2022 Hyper-V-host:

```text output
Name                                              Version IsDefault
----                                              ------- ---------
Microsoft Windows 10 Anniversary Update/Server 2016 8.0       False
Microsoft Windows Server 2019                     9.0       False
Microsoft Windows Server 2022                     10.0       True
```

## Veelvoorkomende fouten

- **VM upgraden tijdens een Cluster OS Rolling Upgrade**: Als nog één node op een oudere Windows Server draait, faalt Live Migration van de geüpgrade VM naar die node. Upgrade VM's pas nadat alle nodes zijn bijgewerkt.
- **Proberen te upgraden terwijl de VM draait**: `Update-VMVersion` vereist dat de VM in de status `Off` staat; een draaiende of gepauzeerde VM geeft een foutmelding.
- **Checkpoints (snapshots) negeren**: Bestaande checkpoints uit een oudere configuratieversie kunnen na een versie-upgrade problemen geven bij terugzetten of samenvoegen. Verwijder of merge oude checkpoints vooraf.
- **Hyper-V Replica-compatibiliteit vergeten**: Als de Replica-server nog op een oudere Windows Server-versie draait, kan replicatie stoppen zodra de primaire VM een hogere configuratieversie krijgt dan de Replica-host ondersteunt.

## Controle achteraf

- Verifieer met `Get-VM | Select-Object Name, State, Version` dat de VM op de verwachte doelversie draait en de status `Running` heeft.
- Test een Live Migration van de geüpgrade VM naar een andere node in het cluster.
- Controleer de Event Log `Microsoft-Windows-Hyper-V-VMMS-Admin` op waarschuwingen rond de configuratie-upgrade.

---
id: virt-hyperv-event-logs-vmms-worker
title: Hyper-V-storingen onderzoeken in Event Viewer (Microsoft-Windows-Hyper-V-VMMS en Worker)
category: virtualisatie
subcategory: Hyper-V
description: Gestructureerd analyseren van Hyper-V-fouten in de VMMS- en Worker-logboeken met PowerShell Get-WinEvent voor snelle root-cause-analyse.
kind: troubleshooting
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, troubleshooting, event-viewer, vmms, worker, get-winevent, logging, powershell, foutanalyse]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-hyperv-vm-configuration-version-upgrade, hyperv-powershell-direct, hyperv-replica-live-migration-cluster]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V Troubleshooting | https://learn.microsoft.com/en-us/troubleshoot/windows-server/virtualization/hyper-v-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel de oorzaak achterhalen van niet-startende VM's, mislukte Live Migrations, VHDX-toegangsfouten of onverwachte VM-crashes door gericht de juiste Hyper-V-logboeken uit te lezen. In plaats van handmatig door Event Viewer te klikken, filter je met PowerShell direct op VMMS-, Worker- en opslaggebeurtenissen.

## Architectuur en kernbegrippen

Hyper-V splitst zijn logboekregistratie op per subsysteem onder `Applications and Services Logs > Microsoft > Windows`. Elk kanaal richt zich op een specifiek onderdeel van de virtualisatiestack:

| Event Log-kanaal | Verantwoordelijk proces | Typische storingen in dit logboek |
| --- | --- | --- |
| `Microsoft-Windows-Hyper-V-VMMS-Admin` | `vmms.exe` (Management Service) | VM start niet, Live Migration-fouten, checkpoints, configuratiefouten |
| `Microsoft-Windows-Hyper-V-Worker-Admin` | `vmwp.exe` (VM Worker Process) | Gast-OS triple fault, vCPU-fouten, geheugentoewijzing, VHDX-I/O-fout |
| `Microsoft-Windows-Hyper-V-VmSwitch-Operational` | `vmswitch.sys` (Virtual Switch) | Netwerkdrops, VLAN- of SET-teamingfouten, MAC-conflicten |
| `Microsoft-Windows-Hyper-V-High-Availability-Admin` | Cluster-integratie | Mislukte failover, CSV-pad niet bereikbaar, cluster-resourcefout |
| `Microsoft-Windows-Hyper-V-Config-Admin` | Configuratiebeheer | Corrupte `.vmcx`-bestanden, ontbrekende rechten op VM-map |

Elke VM heeft een eigen `vmwp.exe`-proces dat draait onder het virtuele account `NT VIRTUAL MACHINE\<VM-GUID>`. Rechtenfouten op een VHDX-bestand verschijnen daardoor vaak als *General access denied error (0x80070005)* in `Hyper-V-Worker-Admin` of `Hyper-V-VMMS-Admin`.

## Configuratie en commando's

Controleer eerst de status van de kernservices en noteer de VM-GUID (handig voor het filteren van events en bestandsrechten):

```powershell safe
Get-Service vmms, vmcompute | Select-Object Name, Status, StartType
Get-VM | Select-Object Name, Id, State, Status
```

Haal fouten en waarschuwingen (`Level = 2` voor Error, `3` voor Warning) van de afgelopen 24 uur op uit de belangrijkste Hyper-V-logboeken:

```powershell safe
$start = (Get-Date).AddHours(-24)
Get-WinEvent -FilterHashtable @{
    LogName   = @(
        'Microsoft-Windows-Hyper-V-VMMS-Admin',
        'Microsoft-Windows-Hyper-V-Worker-Admin',
        'Microsoft-Windows-Hyper-V-High-Availability-Admin'
    )
    Level     = 2, 3
    StartTime = $start
} -ErrorAction SilentlyContinue |
Select-Object TimeCreated, LogName, Id, LevelDisplayName, Message |
Format-Table -AutoSize -Wrap
```

Filter specifiek op één VM-naam of GUID om ruis op drukke hosts weg te laten:

```powershell safe
Get-WinEvent -LogName 'Microsoft-Windows-Hyper-V-Worker-Admin' -MaxEvents 100 |
Where-Object { $_.Message -match 'SRV-APP01' } |
Select-Object TimeCreated, Id, Message
```

Als een beheeroperatie blijft hangen op de host, herstart je de managementservice (draaiende VM's blijven hierbij actief):

```powershell change admin
Restart-Service vmms -Force
```

## Voorbeeld

Uitvoer van `Get-WinEvent` bij een VHDX-rechtenprobleem op een VM:

```text output
TimeCreated          LogName                                Id LevelDisplayName Message
-----------          -------                                -- ---------------- -------
10-12-2026 14:12:08  Microsoft-Windows-Hyper-V-Worker-Admin 12544 Error         'SRV-APP01' failed to add device 'Microsoft Synthetic Disk Drive'.
10-12-2026 14:12:08  Microsoft-Windows-Hyper-V-VMMS-Admin   14098 Error         'SRV-APP01' failed to start. (Virtual machine ID 4A8B2C10-...)
                                                                                'SRV-APP01' cannot open attachment 'D:\VMs\SRV-APP01\disk0.vhdx'.
                                                                                Error: 'General access denied error' (0x80070005).
```

## Veelvoorkomende fouten

- **Alleen in het Windows System-logboek kijken**: De meeste VM-specifieke oorzaken staan niet in `System`, maar in de gespecialiseerde `Microsoft-Windows-Hyper-V-*`-kanalen.
- **VM-proces (`vmwp.exe`) verwarren met `vmms.exe`**: Het herstarten van `vmms` onderbreekt draaiende VM's niet, maar lost geen vastgelopen gast-OS op; daarvoor moet je de specifieke VM of diens `vmwp.exe` inspecteren.
- **Rechten op VHDX overschrijven met handmatige ACL's**: Als `NT VIRTUAL MACHINE\<VM-GUID>` ontbreekt op een gekopieerde VHDX, weigert de Worker het bestand te openen met `0x80070005`. Herstel de ACL met `icacls <pad> /grant "NT VIRTUAL MACHINE\<GUID>":(F)`.
- **Logboeken niet tijdgesynchroniseerd analyseren**: Bij cluster- of Live Migration-fouten moet je altijd de logboeken op zowel de bron- als de doelhost rond exact hetzelfde tijdstip vergelijken.

## Controle achteraf

- Controleer met `Get-Service vmms, vmcompute` dat beide services op `Running` staan.
- Herhaal de `Get-WinEvent`-query na de herstelactie om te bevestigen dat er geen nieuwe foutmeldingen (`Level 2`) meer optreden.
- Verifieer met `Get-VM` dat de getroffen VM de status `Running` en `Operating normally` rapporteert.

---
id: virt-hyperv-vhdx-blocksize-sector-uitlijning
title: VHDX-blokgrootte (32 MB vs 1 MB) en 4K-sectoruitlijning optimaliseren voor SQL en dynamische schijven
category: virtualisatie
subcategory: Hyper-V
description: Optimale keuze en configuratie van VHDX-blokgrootte (1 MB vs 32 MB) en 4K-sectoruitlijning voor SQL Server en dynamische schijven op Hyper-V.
kind: reference
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, vhdx, blocksize, 4k-alignment, sql-server, storage-performance, dynamic-disk, powershell]
wp: [B1-K2-W1, P2-K1-W1]
related: [hyperv-vhdx-beheer-powershell, hyperv-storage-qos-beheer, virt-hyperv-storage-migration-live-vhdx]
status: practice
errorcodes: []
source: Microsoft Learn VHDX Format | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/manage/manage-hyper-v-storage | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Opslagprestaties en capaciteitsgebruik van Hyper-V VHDX-schijven optimaliseren door de juiste blokgrootte (*BlockSizeBytes*) en 4K-sectoruitlijning te kiezen. Vooral bij databases zoals SQL Server op dynamische VHDX-schijven voorkomt een doordachte blokgrootte onnodige schijfexpansie en write amplification.

## Architectuur en kernbegrippen

Het VHDX-formaat ondersteunt schijven tot 64 TB, een ingebouwde metadata-log tegen stroomuitval en 4 KB logische/fysieke sectoren. Bij **dynamisch uitbreidende** en **differencing** VHDX-bestanden alloceert Hyper-V ruimte in blokken met een standaard blokgrootte van **32 MB**. Zodra het gast-OS één enkele 4 KB- of 8 KB-pagina schrijft naar een nieuw blok, wordt op de onderliggende opslag een volledig 32 MB-blok gereserveerd.

| Instelling | Standaard VHDX | Aanbevolen voor SQL / random I/O (Dynamic) | Fixed VHDX |
| --- | --- | --- | --- |
| `BlockSizeBytes` | `32 MB` | `1 MB` (minder over-allocatie en fragmentatie) | Niet van toepassing (direct volledig gealloceerd) |
| `PhysicalSectorSizeBytes` | `4096` (4K) | `4096` (sluit aan op moderne SSD/SAN) | `4096` |
| `LogicalSectorSizeBytes` | `512` (512e) | `512` (compatibel) of `4096` (4Kn indien ondersteund) | `512` of `4096` |
| Onderliggende NTFS/ReFS allocation unit | `4 KB` of `64 KB` | `64 KB` op CSV-volume en in SQL-gast-OS | `64 KB` |

Voor zware productie-databases blijft een **Fixed VHDX** vaak de meest voorspelbare keuze, omdat er tijdens runtime geen dynamische blokallocatie plaatsvindt. Gebruik je toch dynamische VHDX-schijven (bijvoorbeeld op thin-provisioned SAN/Storage Spaces Direct), dan voorkomt een blokgrootte van `1 MB` dat schijven onnodig snel opzwellen en dat TRIM/UNMAP minder effectief ruimte vrijgeeft.

## Configuratie en commando's

Inspecteer de huidige blokgrootte, sectorgrootte en uitlijning van een bestaande VHDX-schijf:

```powershell safe
Get-VHD -Path "C:\ClusterStorage\Volume1\SRV-SQL01\SQL-Data.vhdx" |
Select-Object Path, VhdFormat, VhdType, BlockSize, LogicalSectorSize, PhysicalSectorSize, Alignment, FragmentationPercentage
```

Maak een nieuwe dynamische VHDX-schijf aan met `1 MB` blokgrootte en 4K fysieke sectoruitlijning voor een database-workload:

```powershell change admin
New-VHD -Path "C:\ClusterStorage\Volume1\SRV-SQL01\SQL-Data.vhdx" `
    -SizeBytes 500GB `
    -Dynamic `
    -BlockSizeBytes 1MB `
    -LogicalSectorSizeBytes 512 `
    -PhysicalSectorSizeBytes 4096
```

Een bestaande dynamische VHDX met 32 MB-blokken omzetten naar 1 MB-blokken vereist een offline conversie met `Convert-VHD` (de VM of schijf moet ontkoppeld zijn):

```powershell change admin
Convert-VHD -Path "C:\ClusterStorage\Volume1\SRV-SQL01\SQL-Old.vhdx" `
    -DestinationPath "C:\ClusterStorage\Volume1\SRV-SQL01\SQL-New.vhdx" `
    -VHDType Dynamic `
    -BlockSizeBytes 1MB
```

## Voorbeeld

Uitvoer van `Get-VHD` voor een correct uitgelijnde 1 MB dynamische VHDX-schijf:

```text output
Path                    : C:\ClusterStorage\Volume1\SRV-SQL01\SQL-Data.vhdx
VhdFormat               : VHDX
VhdType                 : Dynamic
BlockSize               : 1048576
LogicalSectorSize       : 512
PhysicalSectorSize      : 4096
Alignment               : 1
FragmentationPercentage : 0
```

## Veelvoorkomende fouten

- **Blokgrootte proberen te wijzigen op een actieve schijf**: De `BlockSize` van een VHDX ligt vast bij creatie en kan niet live worden aangepast. Je moet een nieuwe schijf aanmaken of `Convert-VHD` uitvoeren.
- **4Kn (`LogicalSectorSizeBytes 4096`) kiezen zonder gast-OS-controle**: Oudere besturingssystemen of bepaalde back-upagents ondersteunen geen 4K native boot-disks. Gebruik `512` logisch met `4096` fysiek (`512e`) als veilige standaard.
- **Sequentiële workloads (zoals grote back-ups) op 1 MB zetten**: Voor grote sequentiële schrijfstromen is de standaard `32 MB` blokgrootte juist efficiënter doordat de Block Allocation Table (BAT) kleiner blijft.
- **NTFS-clusterformaat in de VM op 4 KB laten voor SQL Server**: Ook met een goed uitgelijnde VHDX adviseert Microsoft voor SQL Server-datavolumes binnen de VM een NTFS-allocatie-eenheid van `64 KB`.

## Controle achteraf

- Controleer met `Get-VHD` dat `BlockSize` gelijk is aan `1048576` (1 MB) en `PhysicalSectorSize` gelijk is aan `4096`.
- Verifieer dat `Alignment` de waarde `1` (uitgelijnd) rapporteert.
- Controleer na ingebruikname binnen het gast-OS met `fsutil fsinfo ntfsinfo <drive>:` of de *Bytes Per Cluster* op `65536` (64 KB) staat voor SQL-datavolumes.

---
id: virt-hyperv-live-migration-compression-smb
title: Hyper-V Live Migration prestatie-opties: TCP/IP, Compressie en SMB vergelijken
category: virtualisatie
subcategory: Hyper-V
description: Vergelijking en configuratie van Hyper-V Live Migration-opties (TCP/IP, Compressie en SMB/RDMA) voor optimale migratiesnelheid en lage CPU-belasting.
kind: concept
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, live-migration, compression, smb-direct, rdma, tcp-ip, failover-clustering, performance]
wp: [B1-K2-W1, P2-K1-W2]
related: [hyperv-replica-live-migration-cluster, virt-hyperv-rdma-smb-direct-csv-verkeer, virt-hyperv-storage-migration-live-vhdx]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V Live Migration | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/manage/set-up-hosts-for-live-migration-without-failover-clustering | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De juiste Live Migration-prestatieoptie kiezen voor jouw Hyper-V-omgeving. Door bewust te kiezen tussen TCP/IP, Compressie en SMB (met SMB Multichannel en SMB Direct/RDMA) verplaats je VM's sneller tussen hosts tijdens onderhoud of node-drain zonder netwerk- of CPU-knelpunten te veroorzaken.

## Architectuur en kernbegrippen

Tijdens een Live Migration kopieert Hyper-V het actieve RAM-geheugen van een VM iteratief naar de doelhost terwijl de VM blijft draaien. Hoe sneller de geheugenpagina's worden overgezet, hoe korter de totale migratietijd en hoe kleiner de kans dat een VM met veel geheugenmutaties (*dirty pages*) niet snel genoeg convergeert.

| Prestatie-optie | PowerShell-waarde | Werking | Beste inzetscenario | Aandachtspunt |
| --- | --- | --- | --- | --- |
| TCP/IP | `TCPIP` | Ongecomprimeerde overdracht over één TCP-verbinding | Alleen als CPU-capaciteit extreem schaars is en geen RDMA aanwezig is | Benut 10+ GbE slecht; langzaamste optie |
| Compressie | `Compression` | Comprimeert RAM-pagina's op de bronhost vóór verzending | Standaardkeuze voor 1 GbE en 10 GbE zonder RDMA | Verhoogt CPU-gebruik op de bronhost tijdelijk |
| SMB | `SMB` | Verstuurt RAM-pagina's via SMB 3.x (Multichannel + RDMA) | 10/25/100 GbE-clusters met SMB Multichannel en/of RDMA | Vereist goed werkende SMB-netwerken en Kerberos/CredSSP |

Sinds Windows Server 2012 R2 is **Compressie** de standaardinstelling, maar op moderne clusters met 25 GbE en RDMA-capabele netwerkkaarten levert **SMB** veruit de hoogste doorvoer bij de laagste CPU-overhead.

## Configuratie en commando's

Controleer de huidige Live Migration-instellingen en netwerkvolgorde op een Hyper-V-host:

```powershell safe
Get-VMHost | Select-Object VirtualMachineMigrationEnabled, VirtualMachineMigrationPerformanceOption, MaximumVirtualMachineMigrations, VirtualMachineMigrationAuthenticationType
Get-VMMigrationNetwork | Select-Object Subnet, Priority
```

Schakel over op `SMB` (voor hosts met RDMA/SMB Multichannel) of `Compression` (voor standaard TCP-netwerken) en stel het maximum aantal gelijktijdige migraties in:

```powershell change admin
Set-VMHost -VirtualMachineMigrationPerformanceOption SMB -MaximumVirtualMachineMigrations 4
```

Start een testmigratie van een VM binnen een cluster of tussen twee hosts om de doorvoer te verifiëren:

```powershell change admin
Move-VM -Name "SRV-WEB01" -DestinationHost "HV-NODE02"
```

## Voorbeeld

Uitvoer van `Get-VMHost` na het configureren van SMB Live Migration:

```text output
VirtualMachineMigrationEnabled            : True
VirtualMachineMigrationPerformanceOption  : SMB
MaximumVirtualMachineMigrations           : 4
VirtualMachineMigrationAuthenticationType : Kerberos
```

## Veelvoorkomende fouten

- **SMB kiezen zonder Kerberos Constrained Delegation (buiten een cluster)**: Voor standalone Live Migration met Kerberos en SMB moeten SPN's (`cifs` en `Microsoft Virtual System Migration Service`) correct gedelegeerd zijn in Active Directory, anders faalt de authenticatie.
- **Compressie aanzetten op 25 GbE RDMA-hosts**: Met Compressie wordt RDMA niet gebruikt en vormt de CPU een bottleneck, waardoor migraties merkbaar trager zijn dan met `SMB`.
- **`MaximumVirtualMachineMigrations` te hoog instellen**: Bij 10 gelijktijdige migraties op een 10 GbE-link concurreren alle VM's om dezelfde bandbreedte, waardoor geen enkele VM snel convergeert. Houd dit op 2 tot 4 (afhankelijk van de bandbreedte).
- **Vergeten de instelling op alle cluster-nodes gelijk te trekken**: Live Migration onderhandelt tussen bron en doel. Configureer `VirtualMachineMigrationPerformanceOption` identiek op iedere node in het cluster.

## Controle achteraf

- Verifieer met `Get-VMHost` op alle nodes dat `VirtualMachineMigrationPerformanceOption` en `MaximumVirtualMachineMigrations` consistent zijn ingesteld.
- Controleer tijdens een testmigratie met `Get-SmbMultichannelConnection` (bij optie `SMB`) of het verkeer daadwerkelijk over de RDMA-interfaces loopt.
- Meet de migratieduur van een representatieve VM (bijvoorbeeld 16 GB RAM) en controleer `Microsoft-Windows-Hyper-V-VMMS-Admin` op foutloze voltooiing.

---
id: virt-hyperv-host-guardian-service-concept
title: Host Guardian Service (HGS) en TPM-attestation voor Hyper-V Shielded VM's begrijpen
category: virtualisatie
subcategory: Hyper-V
description: Architectuur van de Host Guardian Service (HGS), TPM-attestation en de Key Protection Service voor het beveiligen van Hyper-V Shielded VM's.
kind: concept
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, hgs, host-guardian-service, shielded-vm, tpm-attestation, kps, bitlocker, security, vtpm]
wp: [P2-K1-W1, P2-K1-W2]
related: [hyperv-shielded-vm-sleutelbeheer, hyperv-gen2-secureboot-vtpm, virt-hyperv-event-logs-vmms-worker]
status: practice
errorcodes: []
source: Microsoft Learn Guarded Fabric and Shielded VMs | https://learn.microsoft.com/en-us/windows-server/security/guarded-fabric-shielded-vm/guarded-fabric-and-shielded-vms | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe de Host Guardian Service (HGS) een *Guarded Fabric* beveiligt zodat Hyper-V Shielded VM's uitsluitend kunnen starten op cryptografisch vertrouwde hosts. Zelfs een gecompromitteerde fabric- of opslagbeheerder kan een Shielded VM-schijf niet elders aankoppelen of het geheugen uitlezen.

## Architectuur en kernbegrippen

Een Guarded Fabric scheidt het beheer van de virtualisatiehosts van het sleutelbeheer. HGS draait bij voorkeur op een aparte, geharde Active Directory-forest (minimaal 3 fysieke nodes voor hoge beschikbaarheid) buiten de controle van de reguliere Hyper-V-beheerders.

| Component | Functie binnen de Guarded Fabric | Beveiligingsrol |
| --- | --- | --- |
| Attestation Service (AS) | Controleert de integriteit van een Hyper-V-host | Geeft een tijdelijk *Attestation Certificate* uit als de host gezond is |
| Key Protection Service (KPS) | Beheert en ontsleutelt de *Key Protector* van de VM | Geeft pas toegang tot de vTPM-sleutel na geldig Attestation Certificate |
| TPM-trusted Attestation | Valideert TPM 2.0-identiteit, Secure Boot en Code Integrity-beleid | Aanbevolen modus (vervangt verouderde Admin-trusted/AD-modus) |
| Shielded VM | Gen 2 VM met vTPM, BitLocker en geblokkeerde VMConnect/PS Direct | Beschermt data-at-rest en data-in-use tegen host-beheerders |
| Guarded Host | Hyper-V-host met de feature `HostGuardian` | Voert attestatie uit bij opstarten en periodiek tijdens runtime |

Bij het starten van een Shielded VM stuurt de Guarded Host eerst zijn TPM-metingen (PCR-waarden en Code Integrity-policy) naar de HGS Attestation Service. Alleen als de hardware-identiteit, firmware en geïnstalleerde stuurprogramma's overeenkomen met de goedgekeurde baselines, verstrekt de KPS de sleutel waarmee de vTPM de BitLocker-schijf van de VM ontgrendelt.

## Configuratie en commando's

Controleer op een Hyper-V Guarded Host de huidige HGS-koppeling en de beveiligingsstatus van een Shielded VM:

```powershell safe
Get-HgsClientConfiguration
Get-VMSecurity -VMName "SRV-SHIELD01"
```

Voer de ingebouwde HGS-diagnostiek uit om attestatie, DNS, certificaten en TPM-gezondheid end-to-end te testen:

```powershell safe
Get-HgsTrace -RunDiagnostics
```

Koppel een nieuwe Guarded Host aan een bestaande HGS-omgeving (met geldige HTTPS-endpoints van de HGS-servers):

```powershell change admin
Set-HgsClientConfiguration `
    -AttestationServerUrl "https://hgs.hgsdomain.local/Attestation" `
    -KeyProtectionServerUrl "https://hgs.hgsdomain.local/KeyProtection"
```

Op de HGS-server controleer je welke hosts en Code Integrity-policies zijn geregistreerd:

```powershell safe
Get-HgsAttestationTpmHost
Get-HgsAttestationCIPolicy
```

## Voorbeeld

Uitvoer van `Get-HgsClientConfiguration` op een gezonde Guarded Host met TPM-attestation:

```text output
IsHostGuarded                  : True
Mode                           : HostGuardianService
KeyProtectionServerUrl         : https://hgs.hgsdomain.local/KeyProtection
AttestationServerUrl           : https://hgs.hgsdomain.local/Attestation
AttestationOperationMode       : Tpm
AttestationStatus              : Passed
AttestationSubstatus           : NoInformation
FallbackKeyProtectionServerUrl :
FallbackAttestationServerUrl   :
```

## Veelvoorkomende fouten

- **Firmware- of BIOS-update uitvoeren zonder nieuwe TPM-baseline**: Een BIOS-update verandert de TPM-metingen (PCR's). Als de nieuwe baseline niet vooraf in HGS is geregistreerd, faalt de attestatie na herstart en starten Shielded VM's niet op.
- **HGS draaien als VM op dezelfde Hyper-V-hosts**: HGS moet op eigen, fysiek gescheiden hardware draaien. Anders ontstaat een kip-en-ei-probleem bij een volledige stroomuitval en verliezen Shielded VM's hun vertrouwensgrens.
- **Lokale HGS-modus gebruiken in productie**: `Mode : Local` is uitsluitend bedoeld voor lab- of testdoeleinden; de sleutels staan dan lokaal op de host, waardoor er geen bescherming is tegen host-beheerders.
- **Vergeten Code Integrity-policy bij te werken na driver-updates**: Niet-goedgekeurde stuurprogramma's op de Hyper-V-host breken de TPM-attestatie met status `Failed`.

## Controle achteraf

- Controleer met `Get-HgsClientConfiguration` op elke Guarded Host dat `IsHostGuarded` op `True` en `AttestationStatus` op `Passed` staat.
- Verifieer met `Get-HgsTrace -RunDiagnostics` dat er geen kritieke fouten of certificaatwaarschuwingen worden gerapporteerd.
- Test het starten en Live Migreren van een Shielded VM tussen twee Guarded Hosts om de werking van zowel AS als KPS te bevestigen.

---
id: virt-hyperv-storage-migration-live-vhdx
title: VHDX-bestanden zonder downtime verplaatsen tussen volumes of SMB-shares met Move-VMStorage
category: virtualisatie
subcategory: Hyper-V
description: Live verplaatsen van VM-opslag en losse VHDX-schijven tussen lokale schijven, CSV-volumes of SMB 3.0-shares zonder downtime met Move-VMStorage.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, storage-migration, move-vmstorage, vhdx, csv, smb, live-migration, powershell]
wp: [B1-K2-W2, P2-K1-W2]
related: [hyperv-vhdx-beheer-powershell, virt-hyperv-vhdx-blocksize-sector-uitlijning, virt-hyperv-live-migration-compression-smb]
status: practice
errorcodes: []
source: Microsoft Learn Move-VMStorage | https://learn.microsoft.com/en-us/powershell/module/hyper-v/move-vmstorage | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Virtuele harde schijven (`.vhdx`) en configuratiebestanden van een draaiende Hyper-V VM zonder enige downtime verplaatsen naar een ander lokaal volume, een nieuw Cluster Shared Volume (CSV) of een SMB 3.0-bestandsshare. Dit is onmisbaar bij SAN-migraties, het herschikken van volle volumes of het scheiden van OS- en dataschijven.

## Architectuur en kernbegrippen

Bij Hyper-V Live Storage Migration blijft de VM op dezelfde host draaien terwijl Hyper-V op de achtergrond een spiegelkopie maakt van de VHDX-bestanden. Nieuwe schrijfacties van het gast-OS worden tijdens het kopiëren tegelijkertijd naar zowel de bron- als de doellocatie weggeschreven (*mirroring*). Zodra de kopie synchroon is, schakelt Hyper-V atomisch over naar het doelbestand en verwijdert het oude bronbestand.

| Migratiescenario | Parameter bij `Move-VMStorage` | Wat wordt verplaatst |
| --- | --- | --- |
| Complete VM verplaatsen | `-DestinationStoragePath` | Configuratie, checkpoints, Smart Paging en alle VHDX-schijven |
| Alleen specifieke VHDX-schijf | `-VHDs @( @{ SourceFilePath=...; DestinationFilePath=... } )` | Alleen de opgegeven VHDX-bestanden; configuratie blijft op bron |
| Gesplitste paden instellen | `-VirtualMachinePath`, `-SnapshotFilePath`, `-SmartPagingFilePath` | Fijnmazige verdeling per bestandstype |

## Configuratie en commando's

Controleer eerst de huidige schijfpaden van de VM en het ingestelde maximum voor gelijktijdige opslagmigraties op de host:

```powershell safe
Get-VMHardDiskDrive -VMName "SRV-DB01" | Select-Object VMName, ControllerType, ControllerNumber, ControllerLocation, Path
Get-VMHost | Select-Object MaximumStorageMigrations
```

Pas indien nodig eerst de limiet voor gelijktijdige opslagmigraties aan (houd deze laag om opslag-I/O niet te overbelasten):

```powershell change admin
Set-VMHost -MaximumStorageMigrations 2
```

Verplaats alle bestanden van een draaiende VM in één keer naar een nieuw CSV-volume:

```powershell change admin
Move-VMStorage -VMName "SRV-DB01" -DestinationStoragePath "C:\ClusterStorage\Volume2\SRV-DB01"
```

Verplaats alleen een specifieke dataschijf naar een ander volume of SMB 3.0-share zonder de OS-schijf aan te raken:

```powershell change admin
Move-VMStorage -VMName "SRV-DB01" -VHDs @(
    @{
        SourceFilePath      = "C:\ClusterStorage\Volume1\SRV-DB01\SQL-Data.vhdx"
        DestinationFilePath = "C:\ClusterStorage\Volume2\SRV-DB01\SQL-Data.vhdx"
    }
)
```

## Voorbeeld

Uitvoer van `Get-VMHardDiskDrive` na het verplaatsen van de dataschijf naar `Volume2`:

```text output
VMName   ControllerType ControllerNumber ControllerLocation Path
------   -------------- ---------------- ------------------ ----
SRV-DB01 SCSI           0                0                  C:\ClusterStorage\Volume1\SRV-DB01\OS.vhdx
SRV-DB01 SCSI           0                1                  C:\ClusterStorage\Volume2\SRV-DB01\SQL-Data.vhdx
```

## Veelvoorkomende fouten

- **Onvoldoende vrije ruimte op het doelvolume**: Voor dynamische schijven moet minimaal de actuele bestandsgrootte plus groei tijdens de migratie vrij zijn; controleer vooraf de vrije ruimte op het doelvolume.
- **Ontbrekende SMB-rechten bij migratie naar een file share**: Zowel het computeraccount van de Hyper-V-host (`HV-NODE01$`) als het beheerdersaccount moeten *Full Control* hebben op zowel de SMB-share als de onderliggende NTFS-map.
- **Te veel opslagmigraties tegelijk starten**: Het parallel verplaatsen van vijf grote database-VHDX'en verzadigt de SAN- of S2D-opslag en verhoogt de schrijflatentie voor alle andere VM's op het cluster.
- **Back-upjob draait tegelijk met Storage Migration**: Een VSS-snapshot van een back-upoplossing tijdens een lopende `Move-VMStorage` kan ervoor zorgen dat de migratie of de back-up afbreekt. Plan migraties buiten het back-upvenster.

## Controle achteraf

- Verifieer met `Get-VMHardDiskDrive -VMName "SRV-DB01"` en `(Get-VM "SRV-DB01").Path` dat alle schijven en configuratiebestanden naar het nieuwe doelpad verwijzen.
- Controleer op het oude bronvolume dat de verplaatste VHDX-bestanden netjes zijn opgeruimd.
- Test een korte Live Migration van de VM naar een andere cluster-node om te bevestigen dat de nieuwe opslaglocatie op alle nodes bereikbaar is.

---
id: virt-hyperv-azure-local-hci-concept
title: Azure Local (voorheen Azure Stack HCI): architectuur, Storage Spaces Direct en Azure Arc-integratie
category: virtualisatie
subcategory: Hyper-V
description: Overzicht van Azure Local (voorheen Azure Stack HCI), met de hyperconverged architectuur op basis van Hyper-V, Storage Spaces Direct en Azure Arc.
kind: concept
platform: Azure Local / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, Azure Local, Storage Spaces Direct, Azure Arc]
tags: [azure-local, azure-stack-hci, hci, hyper-v, storage-spaces-direct, s2d, azure-arc, hybride-cloud, cluster]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-hyperv-vswitch-converged-nic-set, virt-hyperv-rdma-smb-direct-csv-verkeer, hyperv-replica-live-migration-cluster]
status: practice
errorcodes: []
source: Microsoft Learn Azure Local | https://learn.microsoft.com/en-us/azure/azure-local/overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe Azure Local (voorheen *Azure Stack HCI*) zich verhoudt tot klassieke Windows Server Hyper-V-clusters. Je leert hoe rekenkracht, software-defined storage (Storage Spaces Direct), netwerken en Azure Arc-beheer samenkomen in één hybride hyperconverged platform.

## Architectuur en kernbegrippen

Azure Local is een gespecialiseerd hyperconverged besturingssysteem van Microsoft dat als Azure-dienst wordt gelicentieerd (per fysieke core via een Azure-abonnement). Onder de motorkap gebruikt het bewezen Hyper-V-technologie, aangevuld met cloud-native beheer via Azure Arc, geautomatiseerde Lifecycle Manager-updates en ondersteuning voor Azure Kubernetes Service (AKS) op on-premises hardware.

| Bouwblok | Technologie in Azure Local | Taak binnen het platform |
| --- | --- | --- |
| Compute | Hyper-V (zonder volledige Desktop Experience) | Draait Windows/Linux VM's en AKS-cluster-nodes |
| Storage | Storage Spaces Direct (S2D) + ReFS + CSV | Bundelt lokale NVMe/SSD-schijven tot fouttolerante gedeelde opslag |
| Networking | Network ATC + Switch Embedded Teaming (SET) | Automatiseert en bewaakt intent-based host-netwerken (Management, Storage, Compute) |
| Cloud-beheer | Azure Arc Resource Bridge + Azure Portal | Centrale uitrol van VM's, beleid (Azure Policy), monitoring en facturatie |
| Updates | Lifecycle Manager (Solution Updates) | Georkestreerde updates van OS, agents én OEM-firmware/drivers |

In tegenstelling tot klassieke Windows Server (waar je zelf de Hyper-V- en Failover Clustering-rollen los configureert en via WSUS/SCCM patcht) stuurt Azure Local op *intent-based* configuratie en directe integratie met het Azure-portaal.

## Configuratie en commando's

Op een Azure Local-node controleer je de clusterstatus, Storage Spaces Direct-pool en virtuele schijven met de standaard Failover Clustering- en Storage-cmdlets:

```powershell safe
Get-ClusterNode | Select-Object Name, State
Get-StoragePool -FriendlyName "S2D*" | Select-Object FriendlyName, OperationalStatus, HealthStatus, Size, AllocatedSize
Get-VirtualDisk | Select-Object FriendlyName, ResiliencySettingName, OperationalStatus, HealthStatus
```

Controleer de registratiestatus bij Azure en de gezondheid van de Azure Arc Connected Machine-agent:

```powershell safe
Get-AzureStackHCI | Select-Object ConnectionStatus, RegistrationStatus, LastSync
azcmagent show
```

Forceer handmatig een synchronisatie met Azure wanneer je een registratie- of facturatiestatus wilt vernieuwen (vereist beheerrechten en uitgaande HTTPS-verbinding naar Azure):

```powershell change admin
Sync-AzureStackHCI
```

## Voorbeeld

Uitvoer van `Get-StoragePool` en `Get-VirtualDisk` op een gezond 3-node Azure Local-cluster:

```text output
FriendlyName            OperationalStatus HealthStatus          Size AllocatedSize
------------            ----------------- ------------          ---- -------------
S2D on AZL-CLUSTER01    OK                Healthy      34925868482560 12884901888000

FriendlyName            ResiliencySettingName OperationalStatus HealthStatus
------------            --------------------- ----------------- ------------
ClusterPerformanceHistory Mirror              OK                Healthy
Volume01-VMData         Mirror                OK                Healthy
```

## Veelvoorkomende fouten

- **Niet-gevalideerde hardware inzetten**: Azure Local vereist hardware uit de *Azure Local Catalog* (inclusief ondersteunde RDMA-NIC's en HBA's in pass-through/JBOD-modus, geen hardware-RAID).
- **Verbinding met Azure langer dan 30 dagen onderbreken**: Azure Local moet periodiek (minimaal eens per 30 dagen) synchroniseren met Azure voor licentie- en facturatievalidatie. Daarna kunnen nieuwe VM-deployments worden geblokkeerd.
- **Handmatige netwerkwijzigingen buiten Network ATC**: Wanneer Network ATC de netwerk-intents beheert, worden handmatige aanpassingen aan vSwitches of DCB automatisch teruggedraaid (drift-correctie).
- **Te weinig fouttolerantie bij 2-node clusters**: Een 2-node Azure Local-cluster vereist een externe *Witness* (Cloud Witness in Azure of een aparte file share) om quorum te behouden bij uitval van één node.

## Controle achteraf

- Controleer met `Get-StoragePool` en `Get-VirtualDisk` dat alle pools en volumes op `Healthy` en `OK` staan.
- Verifieer via `Get-AzureStackHCI` dat `RegistrationStatus` op `Registered` en `ConnectionStatus` op `Connected` staat.
- Controleer in de Azure Portal onder **Azure Local** dat alle nodes als `Connected` en zonder openstaande *Health faults* worden weergegeven.

---
id: virt-hyperv-wsl2-virtual-machine-platform
title: Architectuur van WSL 2 en Windows Sandbox bovenop de Hyper-V lichtgewicht utility-VM
category: virtualisatie
subcategory: Hyper-V
description: Technische architectuur van WSL 2 en Windows Sandbox bovenop het Windows Virtual Machine Platform en de Hyper-V lichtgewicht utility-VM.
kind: concept
platform: Windows 11 / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, WSL 2, Windows Sandbox, PowerShell]
tags: [hyper-v, wsl2, windows-sandbox, utility-vm, hcs, virtual-machine-platform, linux-kernel, nested-virtualization]
wp: [B1-K2-W1, P2-K1-W1]
related: [hyperv-virtual-switches, hyperv-gen2-secureboot-vtpm, hyperv-powershell-direct]
status: practice
errorcodes: []
source: Microsoft Learn WSL Architecture | https://learn.microsoft.com/en-us/windows/wsl/compare-versions | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe Windows Subsystem for Linux 2 (WSL 2) en Windows Sandbox onder de motorkap gebruikmaken van de Hyper-V-hypervisor zonder dat je reguliere Hyper-V-VM's hoeft te beheren. Deze kennis helpt bij het oplossen van geheugenverbruik, netwerkproblemen en conflicten met andere hypervisors op Windows-werkstations.

## Architectuur en kernbegrippen

Zowel WSL 2 als Windows Sandbox draaien op de **Host Compute Service (HCS)** (`vmcompute`) en het optionele Windows-onderdeel **Virtual Machine Platform**. Ze starten binnen enkele seconden een lichtgewicht *Utility VM* bovenop de Type-1 Hyper-V-hypervisor. Deze utility-VM's verschijnen niet in Hyper-V Manager omdat ze direct door HCS worden aangestuurd.

| Eigenschap | Reguliere Hyper-V VM | WSL 2 Utility VM | Windows Sandbox |
| --- | --- | --- | --- |
| Besturingssysteem | Vrij te installeren (ISO) | Door Microsoft onderhouden Linux-kernel | Tijdelijke Windows-kloon van het host-OS |
| Persistentie | Blijvende `.vhdx`-schijven | Per distributie een eigen `ext4.vhdx` | Volledig vluchtig (verwijderd bij sluiten) |
| Geheugenbeheer | Vast of Dynamic Memory | Dynamisch (standaard max. 50% host-RAM, vrijgave via `autoMemoryReclaim`) | Dynamisch geïsoleerd werkgeheugen |
| Netwerk | Zelfgekozen Hyper-V vSwitch | Interne `WSL`-vSwitch (NAT of `mirrored` networking) | Interne vSwitch met NAT naar host |
| Vereiste Windows-feature | `Microsoft-Hyper-V` | `VirtualMachinePlatform` | `Containers-DisposableClientVM` |

Omdat alle geïnstalleerde WSL 2-distributies dezelfde onderliggende Linux-utility-VM delen, delen ze één kernel en één gedeeld geheugen- en CPU-limiet (configureerbaar via `%UserProfile%\.wslconfig`).

## Configuratie en commando's

Controleer welke virtualisatie-features, services en WSL 2-distributies op het werkstation actief zijn:

```powershell safe
Get-WindowsOptionalFeature -Online |
Where-Object FeatureName -in @("VirtualMachinePlatform","Microsoft-Windows-Subsystem-Linux","Containers-DisposableClientVM","Microsoft-Hyper-V") |
Select-Object FeatureName, State

Get-Service vmcompute, LxssManager -ErrorAction SilentlyContinue | Select-Object Name, Status, StartType
wsl --status
wsl --list --verbose
```

Schakel het Virtual Machine Platform in (bijvoorbeeld als voorbereiding op WSL 2 zonder volledige Hyper-V-beheertools):

```powershell change admin
Enable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -NoRestart
```

Beperk het maximale RAM- en CPU-gebruik van de WSL 2 utility-VM en schakel moderne netwerkspiegeling in via het bestand `%UserProfile%\.wslconfig`:

```ini
[wsl2]
memory=8GB
processors=4
swap=2GB
networkingMode=mirrored

[experimental]
autoMemoryReclaim=gradual
```

Herstart de WSL 2 utility-VM om wijzigingen in `.wslconfig` direct actief te maken:

```powershell change admin
wsl --shutdown
```

## Voorbeeld

Uitvoer van `wsl --list --verbose` op een Windows 11-werkstation met twee WSL 2-distributies:

```text output
  NAME            STATE           VERSION
* Ubuntu-24.04    Running         2
  Debian          Stopped         2
```

## Veelvoorkomende fouten

- **Hoge RAM-consumptie door proces `VmmemWSL`**: De Linux-kernel gebruikt vrij geheugen agressief voor page cache. Stel een harde limiet (`memory=`) en `autoMemoryReclaim=gradual` in via `.wslconfig`.
- **VPN-conflicten met de standaard NAT-vSwitch van WSL 2**: Zakelijke VPN-clients blokkeren soms verkeer vanuit het interne WSL-subnet. Het instellen van `networkingMode=mirrored` (Windows 11 22H2+) lost veel DNS- en VPN-routeringsproblemen op.
- **Conflicten met oudere Type-2 hypervisors**: Zodra `VirtualMachinePlatform` actief is, draait Windows zelf onder de Hyper-V-hypervisor. Oudere versies van VirtualBox of VMware Workstation zonder Windows Hypervisor Platform (WHP)-ondersteuning starten dan niet of draaien zeer traag.
- **Vergeten hardware-virtualisatie in BIOS/UEFI in te schakelen**: Zonder Intel VT-x of AMD-V in de firmware kunnen noch de WSL 2 utility-VM noch Windows Sandbox opstarten.

## Controle achteraf

- Controleer met `wsl --status` dat de standaardversie op `2` staat en de kernelversie wordt weergegeven.
- Verifieer in Taakbeheer (of met `Get-Process VmmemWSL`) dat het geheugengebruik binnen de ingestelde `.wslconfig`-limiet blijft.
- Start een nieuwe sessie van Windows Sandbox of een WSL 2-terminal om te bevestigen dat netwerk- en DNS-resolutie probleemloos functioneren.
