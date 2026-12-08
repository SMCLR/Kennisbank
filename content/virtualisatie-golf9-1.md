---
id: virtualisatie-proxmox-ceph-hyperconverged-basisconcept
title: Proxmox VE Ceph hyperconverged storage basisconcept
category: virtualisatie
subcategory: Proxmox VE
description: Uitleg over hyperconverged storage met Ceph in een Proxmox VE-cluster, inclusief MON, MGR, OSD, pools en replicatie.
kind: concept
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, Linux]
tags: [proxmox, ceph, hyperconverged, hci, osd, mon, mgr, rbd, cluster-storage, replicatie, quorum, storage-pool]
wp: [B1-K2-W1, P2-K1-W1]
related: [proxmox-storage-netwerk-cluster, proxmox-ve-basis-qm-pct, iscsi-nas-san-concepten, virtualisatie-proxmox-sdn-vlan-vxlan-zones-concept]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe hyperconverged storage (HCI) met Ceph werkt binnen een Proxmox VE 8-cluster. Met Ceph combineer je rekenkracht (VM's en containers) en gedeelde opslag op dezelfde fysieke servers, zonder aparte SAN- of NAS-hardware.

## Architectuur en kerncomponenten

In een hyperconverged Proxmox VE-cluster leveren minimaal drie nodes zowel CPU/RAM als lokale schijven (bij voorkeur enterprise SSD's of NVMe's). Ceph bundelt deze lokale schijven tot één gedistribueerde object-opslaglaag (RADOS) en biedt die via RBD (*RADOS Block Device*) als gedeelde block-storage aan voor VM-schijven.

Via het CRUSH-algoritme verdeelt Ceph data in *Placement Groups* (PG's) en schrijft standaard drie kopieën (`size=3`) over verschillende nodes. Valt één node of schijf uit, dan blijven VM's bereikbaar (`min_size=2`) en herstelt Ceph automatisch de ontbrekende replica's op de overgebleven schijven.

| Component | Volledige naam | Taak binnen het Ceph-cluster | Richtlijn |
| --- | --- | --- | --- |
| `MON` | Monitor | Bewaakt clusterstatus, quorum en CRUSH-map | Oneven aantal (minimaal 3) |
| `MGR` | Manager | Verzamelt metrics, dashboard-data en status | Minimaal 2 (actief/standby) |
| `OSD` | Object Storage Daemon | Beheert één fysieke schijf en repliceert data | 1 OSD per dedicated disk |
| `Pool` / `RBD` | RADOS Block Device | Logische opslagpool voor VM- en CT-disks | `size=3`, `min_size=2` |
| Cluster Network | Replicatienetwerk | Scheidt Ceph-replicatie van VM- en beheerdataverkeer | Minimaal 10 GbE (dedicated) |

## Status controleren en pool aanmaken

Met de volgende commando's controleer je de gezondheid van het Ceph-cluster zonder iets te wijzigen:

```bash safe
ceph -s
ceph osd tree
ceph df
pvesm status
```

Een nieuwe OSD en een gerepliceerde pool toevoegen op een node (met directe koppeling als Proxmox-storage) vereist beheerrechten en past de clusterconfiguratie aan:

```bash change admin
pveceph osd create /dev/sdb
pveceph pool create vm-ceph-pool --size 3 --min_size 2 --add_storages 1
```

## Voorbeeld

Uitvoer van `ceph -s` op een gezond 3-node Proxmox VE-cluster met zes OSD's:

```text output
  cluster:
    id:     7f3a1c9e-4b21-4d88-9c12-8a55e2c01f4a
    health: HEALTH_OK

  services:
    mon: 3 daemons, quorum pve01,pve02,pve03 (age 14d)
    mgr: pve01(active, since 14d), standbys: pve02, pve03
    osd: 6 osds: 6 up (since 14d), 6 in (since 14d)

  data:
    pools:   2 pools, 65 pgs
    objects: 18.42k objects, 71 GiB
    usage:   214 GiB used, 5.2 TiB / 5.4 TiB avail
    pgs:     65 active+clean

  io:
    client:   4.2 MiB/s rd, 11 MiB/s wr, 145 op/s rd, 310 op/s wr
```

## Veelvoorkomende fouten

- **Cluster bouwen met 2 nodes**: Voor Ceph-quorum en 3-voudige replicatie zijn minimaal 3 nodes vereist. Met 2 nodes leidt een enkele uitval direct tot geblokkeerde schrijfacties.
- **Te traag of gedeeld netwerk**: Ceph over 1 Gbps delen met VM- en Corosync-verkeer veroorzaakt hoge disk-latency en kan Corosync-quorumverlies uitlokken.
- **Consumenten-SSD's zonder PLP gebruiken**: Schijven zonder *Power Loss Protection* forceren trage `fsync`-bevestigingen, waardoor Ceph-schrijfprestaties extreem laag worden.
- **Replicatie op `size=2` en `min_size=1` zetten**: Bij een schijfuitval plus herstart van een tweede node ontstaat direct risico op inconsistentie of dataverlies.

## Controle achteraf

- `ceph health detail` meldt `HEALTH_OK` zonder waarschuwingen over `degraded` of `undersized` PG's.
- Alle verwachte OSD's staan in `ceph osd tree` op `up` en `in`.
- De pool staat in `pvesm status` als `active` en is zichtbaar op alle nodes in het cluster.
- Een live-migratie van een test-VM met schijf op `vm-ceph-pool` slaagt zonder opslagkopie over het netwerk.
---
id: virtualisatie-proxmox-sdn-vlan-vxlan-zones-concept
title: Proxmox VE SDN met VLAN- en VXLAN-zones
category: virtualisatie
subcategory: Proxmox VE
description: Overzicht van Software-Defined Networking (SDN) in Proxmox VE 8 met Simple-, VLAN- en VXLAN-zones, VNets en subnets.
kind: concept
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, Linux]
tags: [proxmox, sdn, vlan, vxlan, vnet, zone, subnet, overlay-netwerk, mtu, linux-bridge, netwerksegmentatie, cluster]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [proxmox-storage-netwerk-cluster, proxmox-ve-basis-qm-pct, virtualisatie-proxmox-ceph-hyperconverged-basisconcept, virtualisatie-proxmox-api-tokens-rollen-beheer]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe Software-Defined Networking (SDN) in Proxmox VE 8 werkt om virtuele netwerken centraal op clusterniveau te definiëren. Zo scheid je klant-, lab- of applicatieomgevingen met VLAN- of VXLAN-zones zonder op elke node apart `/etc/network/interfaces` aan te passen.

## Zones, VNets en Subnets

Proxmox VE SDN (standaard ingebouwd vanaf PVE 8.1) gebruikt drie lagen:

1. **Zone**: bepaalt hoe verkeer wordt getransporteerd (lokaal op één node, via 802.1Q VLAN-tags op een fysieke switch, of als VXLAN-tunnel over een bestaand Layer 3-netwerk).
2. **VNet**: een virtuele bridge met eigen naam (bijvoorbeeld `appnet`) en tag/VNI die je direct als netwerkkaart aan VM's en containers koppelt.
3. **Subnet**: een optionele IP-reeks (CIDR) met gateway, SNAT of IPAM/DHCP-koppeling binnen een VNet.

| Zone-type | Reikwijdte | Fysieke switch-vereiste | MTU-aandachtspunt | Typisch gebruik |
| --- | --- | --- | --- | --- |
| `Simple` | Eén losse node | Geen extra configuratie | Standaard 1500 | Geïsoleerde test- of NAT-netwerken |
| `VLAN` | Hele cluster | Trunkpoorten met juiste VLAN-ID's | Standaard 1500 | Koppeling met bestaande bedrijfs-VLAN's |
| `VXLAN` | Hele cluster (over L3) | Alleen IP-bereikbaarheid tussen nodes | 1450 (of 1550+ op fysieke NIC) | Meerdere geïsoleerde tenants zonder switch-aanpassing |
| `EVPN` | Hele cluster + routing | BGP-ondersteuning (optioneel FRR) | 1450 (of jumbo frames) | Grootschalige multi-tenant datacenternetwerken |

## SDN-configuratie inspecteren en aanmaken

Met `pvesh` lees je de huidige SDN-zones en VNets veilig uit en controleer je het gegenereerde netwerkbestand op een node:

```bash safe
pvesh get /cluster/sdn/zones
pvesh get /cluster/sdn/vnets
cat /etc/network/interfaces.d/sdn
```

Onderstaande commando's maken een VXLAN-zone tussen drie nodes, voegen een VNet met VNI `10100` toe en rollen de wijziging via `Apply` uit over het hele cluster:

```bash change admin
pvesh create /cluster/sdn/zones --zone vxlanlab --type vxlan --peers 10.10.0.11,10.10.0.12,10.10.0.13 --mtu 1450
pvesh create /cluster/sdn/vnets --vnet appnet --zone vxlanlab --tag 10100 --alias "Applicatie-overlay"
pvesh set /cluster/sdn
```

## Voorbeeld

Uitvoer van `pvesh get /cluster/sdn/vnets` nadat een VLAN-VNet en een VXLAN-VNet zijn aangemaakt en toegepast:

```text output
┌────────┬────────────────────┬───────┬──────┬──────────┐
│ vnet   │ alias              │ tag   │ type │ zone     │
╞════════╪════════════════════╪═══════╪══════╪══════════╡
│ appnet │ Applicatie-overlay │ 10100 │ vnet │ vxlanlab │
├────────┼────────────────────┼───────┼──────┼──────────┤
│ dmznet │ DMZ VLAN 20        │    20 │ vnet │ vlanprod │
└────────┴────────────────────┴───────┴──────┴──────────┘
```

## Veelvoorkomende fouten

- **Vergeten om SDN toe te passen (`Apply`)**: Nieuwe zones en VNets blijven in `pending`-status totdat je in Datacenter -> SDN op *Apply* klikt of `pvesh set /cluster/sdn` uitvoert.
- **Ontbrekende `source`-regel in `/etc/network/interfaces`**: Zonder `source /etc/network/interfaces.d/*` leest `ifupdown2` het gegenereerde SDN-bestand niet in.
- **Geen `bridge-vlan-aware yes` bij VLAN-zones**: De onderliggende Linux bridge (zoals `vmbr0`) moet VLAN-aware zijn; anders worden getagde pakketten niet doorgelaten.
- **MTU-mismatch bij VXLAN**: VXLAN voegt 50 bytes header-overhead toe. Laat je de VNet-MTU op 1500 terwijl het fysieke netwerk ook 1500 is, dan vallen grote TCP-pakketten (zoals HTTPS of SMB) weg.

## Controle achteraf

- In de Proxmox webinterface onder **Datacenter -> SDN** staat elke zone op alle nodes op status `ok`.
- `ip -br link show appnet` toont op alle nodes de aangemaakte VNet-interface met status `UP`.
- Twee VM's op verschillende nodes in `appnet` bereiken elkaar via `ping`, inclusief een MTU-test met `ping -M do -s 1422 192.168.50.20` (voor MTU 1450).
---
id: virtualisatie-proxmox-api-tokens-rollen-beheer
title: Proxmox VE API-tokens, rollen en rechtenbeheer
category: virtualisatie
subcategory: Proxmox VE
description: Stappenplan voor het veilig inrichten van Proxmox VE API-tokens, custom rollen en ACL-paden volgens het least-privilege principe.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, Linux]
tags: [proxmox, api-token, rbac, acl, pveum, rollen, permissies, least-privilege, automatisering, rest-api, privsep, beveiliging]
wp: [B1-K2-W2, P2-K1-W1]
related: [proxmox-ve-basis-qm-pct, proxmox-storage-netwerk-cluster, virtualisatie-proxmox-sdn-vlan-vxlan-zones-concept, virtualisatie-proxmox-ceph-hyperconverged-basisconcept]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Externe tools zoals monitoring, back-upscripts, Ansible of Terraform veilig toegang geven tot de Proxmox VE REST API. Met dedicated gebruikers, maatwerkrollen en API-tokens pas je het *least-privilege* principe toe zonder het `root@pam`-wachtwoord te delen.

## RBAC-model en Privilege Separation

Proxmox VE gebruikt *Role-Based Access Control* (RBAC) op basis van vier bouwstenen. Een API-token hoort altijd bij een gebruiker (bij voorkeur in de interne realm `@pve`), maar krijgt met **Privilege Separation** (`--privsep 1`) eigen, smallere rechten dan de gebruiker zelf. Het effectieve recht is dan de doorsnede van de gebruikersrechten en de tokenrechten.

| Onderdeel | Voorbeeld | Functie |
| --- | --- | --- |
| Gebruiker + Realm | `svc-monitor@pve` | Serviceaccount zonder Linux-shelltoegang |
| Rol | `MonitorRO` | Bundelt specifieke privileges zoals `VM.Audit` en `Sys.Audit` |
| ACL-pad | `/`, `/vms/101`, `/pool/web` | Bepaalt op welk deel van het cluster de rol geldt |
| API-token | `svc-monitor@pve!prometheus` | Lange-termijn authenticatiesleutel voor REST API-aanroepen |
| `privsep` | `1` (aanbevolen) | Scheidt tokenrechten van gebruikersrechten voor extra veiligheid |

## Rol, gebruiker, API-token en ACL instellen

Maak op een Proxmox VE-node via `pveum` een alleen-lezen rol, een serviceaccount, een API-token met `privsep 1` en de benodigde ACL-toewijzingen aan:

```bash change admin
pveum role add MonitorRO -privs "VM.Audit Sys.Audit Datastore.Audit"
pveum user add svc-monitor@pve --comment "Read-only monitoring serviceaccount"
pveum user token add svc-monitor@pve prometheus --privsep 1
pveum acl modify / -user svc-monitor@pve -role MonitorRO
pveum acl modify / -token 'svc-monitor@pve!prometheus' -role MonitorRO
```

Bewaar de getoonde token-waarde (UUID) direct in een wachtwoordkluis; Proxmox toont deze slechts eenmaal. Controleer daarna de ACL-lijst en test een alleen-lezen API-aanroep (vervang `TOKEN_SECRET` door je eigen UUID):

```bash safe
pveum acl list
curl -s -k -H "Authorization: PVEAPIToken=svc-monitor@pve!prometheus=TOKEN_SECRET" \
  https://127.0.0.1:8006/api2/json/nodes | head -c 250
```

## Voorbeeld

Uitvoer van `pveum user token add` en `pveum acl list` na het configureren van het monitoring-token:

```text output
┌──────────────┬──────────────────────────────────────┐
│ key          │ value                                │
╞══════════════╪══════════════════════════════════════╡
│ full-tokenid │ svc-monitor@pve!prometheus           │
├──────────────┼──────────────────────────────────────┤
│ info         │ {"privsep":"1"}                      │
├──────────────┼──────────────────────────────────────┤
│ value        │ 8b4d2e10-9c31-4f7a-b612-3e90a1c4d8f2 │
└──────────────┴──────────────────────────────────────┘

path  type   ugid                         role       propagate
/     token  svc-monitor@pve!prometheus   MonitorRO  1
/     user   svc-monitor@pve              MonitorRO  1
```

## Veelvoorkomende fouten

- **`403 Permission check failed` bij `privsep 1`**: Wanneer Privilege Separation aan staat, moeten zowel de gebruiker als het token zelf een ACL op het doelpad hebben.
- **Token aanmaken onder `root@pam` met `privsep 0`**: Het token erft dan alle root-rechten over het volledige cluster. Gebruik altijd een apart `@pve`-account met een beperkte rol.
- **Verkeerde `Authorization`-header**: De juiste vorm is exact `PVEAPIToken=user@realm!tokenid=secret` met een uitroepteken tussen gebruiker en tokennaam en een `=` voor het geheim.
- **Vergeten een vervaldatum of rotatie in te plannen**: Zonder rotatie blijven gelekte tokens onbeperkt geldig. Stel waar mogelijk `--expire` in of roteer tokens periodiek.

## Controle achteraf

- `pveum user token list svc-monitor@pve` toont het token `prometheus` met `privsep` gelijk aan `1`.
- Een `GET`-aanroep naar `/api2/json/nodes` retourneert HTTP `200` met JSON-data van de nodes.
- Een `POST`-aanroep die schrijfrechten vereist (zoals het stoppen van een VM) wordt geweigerd met HTTP `403`.
---
id: virtualisatie-hyperv-storage-qos-iops-limieten
title: Hyper-V Storage QoS en IOPS-limieten instellen
category: virtualisatie
subcategory: Hyper-V
description: Configureren van Hyper-V Storage QoS om met minimum- en maximum-IOPS per virtuele schijf het noisy-neighbor probleem te voorkomen.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, storage-qos, iops, vhdx, powershell, noisy-neighbor, disk-throttling, performance, windows-server, storage-beheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-vm-aanmaken-powershell, iscsi-nas-san-concepten, hyperv-virtual-switches, virtualisatie-hyperv-discrete-device-assignment-concept]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat één schijfintensieve VM (een *noisy neighbor*) alle schijfbandbreedte van een Hyper-V-host opeist. Met Storage QoS stel je per virtuele harde schijf (VHDX) een maximum- en minimumlimiet in genormaliseerde IOPS in, zodat bedrijfskritische VM's voorspelbaar blijven reageren.

## Werking van genormaliseerde IOPS en Storage QoS

Hyper-V meet Storage QoS in **genormaliseerde IOPS** met een vaste blokgrootte van **8 KB**. Een lees- of schrijfbewerking van 8 KB of kleiner telt als 1 IOPS; een grote bewerking van 64 KB telt als 8 genormaliseerde IOPS.

Op een losse Hyper-V-host stel je limieten direct per VHDX in. In een Windows Server Failover Cluster met Scale-Out File Server (SOFS) of Storage Spaces Direct (S2D) kun je daarnaast centrale Storage QoS-policies over meerdere VM's en hosts heen beheren.

| Instelling | Betekenis | Effect op standalone Hyper-V-host |
| --- | --- | --- |
| `MaximumIops` | Plafond aan genormaliseerde 8 KB-IOPS | Begrenst (throttlet) de VHDX zodra deze boven de limiet uitkomt |
| `MinimumIops` | Ondergrens voor prestatiebewaking | Reserveert geen hardware, maar logt een waarschuwing bij onderschrijding |
| `0` (standaard) | Ongelimiteerd / uitgeschakeld | Geen QoS-begrenzing of drempelwaarschuwing actief |
| Resource Metering | Statistiekverzameling per VM | Maakt gemiddeld IOPS-verbruik inzichtelijk via `Measure-VM` |

## IOPS-limieten instellen en controleren met PowerShell

Bekijk eerst de huidige schijfconfiguratie en QoS-instellingen van de VM zonder wijzigingen aan te brengen:

```powershell safe
Get-VMHardDiskDrive -VMName "APP-SRV01" |
  Select-Object VMName, ControllerType, ControllerNumber, ControllerLocation, Path, MinimumIops, MaximumIops
```

Stel vervolgens een minimum van 100 en een maximum van 500 genormaliseerde IOPS in op de eerste SCSI-schijf van `APP-SRV01` en schakel Resource Metering in om het daadwerkelijke verbruik te meten:

```powershell change admin
Set-VMHardDiskDrive -VMName "APP-SRV01" -ControllerType SCSI -ControllerNumber 0 -ControllerLocation 0 -MinimumIops 100 -MaximumIops 500
Enable-VMResourceMetering -VMName "APP-SRV01"
```

Meet na een representatieve belasting het gemiddelde genormaliseerde IOPS-verbruik:

```powershell safe
Measure-VM -Name "APP-SRV01" |
  Select-Object VMName, AggregatedAverageNormalizedIOPS, AggregatedAverageLatency, AggregatedDiskDataRead, AggregatedDiskDataWritten
```

## Voorbeeld

Uitvoer van `Get-VMHardDiskDrive` en `Measure-VM` nadat de limiet op `APP-SRV01` actief is geworden:

```text output
VMName             : APP-SRV01
ControllerType     : SCSI
ControllerNumber   : 0
ControllerLocation : 0
Path               : D:\Hyper-V\APP-SRV01\app-srv01-os.vhdx
MinimumIops        : 100
MaximumIops        : 500

VMName                          : APP-SRV01
AggregatedAverageNormalizedIOPS : 482
AggregatedAverageLatency        : 4210
AggregatedDiskDataRead          : 1480
AggregatedDiskDataWritten       : 690
```

## Veelvoorkomende fouten

- **`MaximumIops` te krap instellen**: Een waarde zoals `50` of `100` op een Windows OS-schijf zorgt ervoor dat opstarten, antivirus-scans en Windows Updates extreem traag verlopen of time-outs geven.
- **Ruwe IOPS verwarren met genormaliseerde 8 KB-IOPS**: Back-up- of SQL-verkeer gebruikt vaak grote blokken (64 KB–256 KB), waardoor een limiet van `500` genormaliseerde IOPS al bereikt wordt bij veel minder fysieke bewerkingen.
- **Denken dat `MinimumIops` bandbreedte afdwingt op een losse host**: Op een standalone host genereert onderschrijding van `MinimumIops` alleen een event in `Microsoft-Windows-Hyper-V-VMMS-Admin`; het knijpt geen andere VM's af.
- **Alleen de OS-schijf limiteren**: Heeft een VM een aparte data-VHDX (bijvoorbeeld op SCSI `0:1`), dan moet je de QoS-instelling per afzonderlijke schijf toepassen.

## Controle achteraf

- `Get-VMHardDiskDrive -VMName "APP-SRV01"` toont de gewenste `MinimumIops` en `MaximumIops` op de juiste controller-locatie.
- Tijdens een schijfbelastingstest blijft `AggregatedAverageNormalizedIOPS` in `Measure-VM` onder of rond het ingestelde maximum.
- Andere VM's op hetzelfde fysieke opslagvolume behouden normale reactietijden zonder merkbare schijfvertraging.
---
id: virtualisatie-hyperv-discrete-device-assignment-concept
title: Hyper-V Discrete Device Assignment (DDA) concept
category: virtualisatie
subcategory: Hyper-V
description: Uitleg over PCIe-passthrough met Discrete Device Assignment (DDA) in Hyper-V, inclusief vereisten, voorbereiding en beperkingen.
kind: concept
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, dda, discrete-device-assignment, pcie-passthrough, gpu, nvme, iommu, vt-d, amd-vi, powershell, windows-server]
wp: [B1-K2-W1, P2-K1-W1]
related: [hyperv-vm-aanmaken-powershell, hyperv-virtual-switches, virtualisatie-hyperv-storage-qos-iops-limieten, iscsi-nas-san-concepten]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe Discrete Device Assignment (DDA) in Hyper-V een fysiek PCIe-apparaat rechtstreeks en exclusief doorgeeft aan één virtuele machine. DDA wordt gebruikt voor workloads die bijna-native hardwareprestaties vereisen, zoals GPU-versnelling (AI, CAD, VDI) of directe NVMe-opslag.

## Werking, hardwarevereisten en beperkingen

Bij DDA maakt Hyper-V gebruik van de hardware-IOMMU (**Intel VT-d** of **AMD-Vi**) en **ACS** (*Access Control Services*) op de PCIe-rootports. Je koppelt het apparaat eerst los van het host-besturingssysteem (`Dismount`), waarna het volledig exclusief in de gast-VM verschijnt en daar de eigen fabrikantdriver gebruikt.

Omdat de VM direct met fysieke hardware praat, vervallen enkele bekende virtualisatievoordelen. De VM moet een vaste hoeveelheid geheugen krijgen (geen Dynamic Memory) en `AutomaticStopAction` moet op `TurnOff` staan.

| Eigenschap | Standaard virtuele hardware | Discrete Device Assignment (DDA) |
| --- | --- | --- |
| Prestaties en latency | Goed, via hypervisor-emulatie/VMBus | Bijna-native, directe PCIe-toegang |
| Delen tussen meerdere VM's | Ja | Nee, 1-op-1 exclusief aan één VM |
| Live Migration | Ondersteund | Niet ondersteund |
| Checkpoints (snapshots) en Saved State | Ondersteund | Niet ondersteund |
| Typisch gebruik | Algemene servers, AD, web, fileserver | GPU-rekenwerk, VDI-rendering, directe NVMe |

## Apparaat opzoeken en toewijzen met PowerShell

Zoek eerst op de Hyper-V-host het juiste PCIe-apparaat en het bijbehorende `LocationPath` op zonder iets te wijzigen:

```powershell safe
Get-PnpDevice -PresentOnly |
  Where-Object { $_.Class -in 'Display','SCSIAdapter' } |
  Format-Table FriendlyName, InstanceId, Status -AutoSize

Get-PnpDeviceProperty -InstanceId "PCI\VEN_10DE&DEV_2230&SUBSYS_145910DE&REV_A1\4&1A2B3C4D&0&0018" `
  -KeyName DEVPKEY_Device_LocationInfo
```

Bereid daarna de uitgeschakelde Generation 2-VM voor (MMIO-geheugenruimte en stopactie), schakel het apparaat uit op de host, ontkoppel het en wijs het toe aan de VM:

```powershell change admin
Set-VM -Name "GPU-VM01" -AutomaticStopAction TurnOff
Set-VM -Name "GPU-VM01" -GuestControlledCacheTypes $true -LowMemoryMappedIoSpace 3GB -HighMemoryMappedIoSpace 32GB

Disable-PnpDevice -InstanceId "PCI\VEN_10DE&DEV_2230&SUBSYS_145910DE&REV_A1\4&1A2B3C4D&0&0018" -Confirm:$false
Dismount-VMHostAssignableDevice -LocationPath "PCIROOT(0)#PCI(0300)#PCI(0000)" -Force
Add-VMAssignableDevice -LocationPath "PCIROOT(0)#PCI(0300)#PCI(0000)" -VMName "GPU-VM01"
```

## Voorbeeld

Uitvoer van `Get-VMAssignableDevice -VMName "GPU-VM01"` nadat de PCIe-GPU aan de VM is gekoppeld:

```text output
VMName       : GPU-VM01
InstanceID   : PCIP\VEN_10DE&DEV_2230&SUBSYS_145910DE&REV_A1\4&1A2B3C4D&0&0018
LocationPath : PCIROOT(0)#PCI(0300)#PCI(0000)
Name         : PCI Express Standard Root Port
```

## Veelvoorkomende fouten

- **`AutomaticStopAction` nog op `Save`**: Een DDA-VM mag niet in *Saved State* worden gezet; Hyper-V weigert de VM te starten zolang dit niet op `TurnOff` staat.
- **Te kleine `HighMemoryMappedIoSpace` voor een GPU**: Moderne datacenter-GPU's vragen vaak 16 GB tot 64 GB MMIO-ruimte. Is de waarde te laag, dan meldt Windows in de gast-VM *Code 12 (niet genoeg bronnen)*.
- **Dynamic Memory aan laten staan**: DDA vereist vast toegewezen statisch RAM (`Set-VMMemory -DynamicMemoryEnabled $false`).
- **Host-kritiek apparaat ontkoppelen**: Het dismounten van de boot-NVMe of de enige beheer-NIC of video-adapter zonder out-of-band toegang (iDRAC/iLO) maakt de host onbereikbaar.

## Controle achteraf

- `Get-VMAssignableDevice -VMName "GPU-VM01"` toont het gekoppelde apparaat met het juiste `LocationPath`.
- De VM start foutloos op zonder meldingen over MMIO, Dynamic Memory of stopacties.
- Binnen de gast-VM is het fysieke PCIe-apparaat zichtbaar in Apparaatbeheer (Windows) of `lspci` (Linux) en werkt het correct na installatie van de officiële fabrikantdriver.
