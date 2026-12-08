---
id: virtualisatie-vmware-drs-affinity-anti-affinity-regels
title: "VMware DRS: Affinity- en Anti-Affinity-regels"
category: virtualisatie
subcategory: VMware vSphere
description: "Legt uit hoe je VM-VM en VM-Host affinity- en anti-affinity-regels in VMware DRS inricht voor hoge beschikbaarheid en licentiebeheer."
kind: procedure
platform: VMware vSphere
difficulty: gevorderd
tech:
  - VMware
  - vSphere
  - DRS
tags:
  - vmware
  - drs
  - affinity
  - anti-affinity
  - vsphere
  - cluster
  - vmotion
  - esxi
  - hoge beschikbaarheid
  - host group
  - vm group
  - licentiebeheer
wp:
  - B1-K2-W2
  - P2-K1-W1
related:
  - vsphere-concepten-esxi-vcenter
  - ha-dr-p2v-v2v-concept
  - virtualisatie-vmware-vcenter-vami-backup-beheer
  - virtualisatie-vm-sprawl-opruimen-lifecycle-beheer
status: general
errorcodes: []
source: "Broadcom/VMware vSphere DRS | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)"
---

## Doel

Distributed Resource Scheduler (DRS) verdeelt virtuele machines automatisch over ESXi-hosts binnen een cluster met behulp van vMotion. Met **affinity-** en **anti-affinity-regels** stuur je dit gedrag gericht bij, zodat redundante VM's niet op dezelfde fysieke host belanden of zodat gelicentieerde workloads binnen een vaste hostgroep blijven draaien.

## Regeltypen en sterkte

Binnen een vSphere-cluster onderscheid je vier hoofdtypen regels en twee gradaties van afdwinging (`Should` versus `Must`).

| Regeltype | Werking | Praktijkvoorbeeld |
| --- | --- | --- |
| Keep Virtual Machines Together (VM-VM Affinity) | Houdt geselecteerde VM's op dezelfde ESXi-host | Applicatieserver en lokale database met zeer lage latency-eis |
| Separate Virtual Machines (VM-VM Anti-Affinity) | Scheidt geselecteerde VM's over verschillende ESXi-hosts | Primaire en secundaire Domain Controller (`DC01`, `DC02`) |
| Virtual Machines to Hosts (`Should`) | Voorkeur voor een specifieke Host Group; HA mag regel breken | Linux-webservers bij voorkeur in rack A |
| Virtual Machines to Hosts (`Must`) | Strikte verplichting; DRS en HA negeren de regel nooit | Oracle- of SQL-VM's beperkt tot 2 gelicentieerde hosts |

***

## Stappenplan in vSphere Client en PowerCLI

Voor VM-Host regels maak je eerst een **VM Group** en een **Host Group** aan onder `Cluster -> Configure -> Configuration -> VM/Host Groups`. Daarna leg je de regel vast onder `VM/Host Rules`.

```text change admin
Cluster -> Configure -> Configuration -> VM/Host Rules -> Add
  Name: Separate-Domain-Controllers
  Type: Separate Virtual Machines
  Enable rule: aangevinkt
  Members: SRV-DC01, SRV-DC02
```

Met PowerCLI kun je bestaande regels opvragen en een anti-affinity-regel reproduceerbaar aanmaken of aanpassen.

```bash safe
# Huidige DRS-regels in het productiecluster controleren
pwsh -Command "Get-Cluster -Name 'CL-PROD-01' | Get-DrsRule | Format-Table Name, Type, Enabled, VMIds -AutoSize"
```

```bash change admin
# VM-VM anti-affinity-regel aanmaken voor twee Domain Controllers
pwsh -Command "New-DrsRule -Cluster 'CL-PROD-01' -Name 'Separate-DCs' -KeepTogether \$false -VM (Get-VM 'SRV-DC01','SRV-DC02')"
```

## Voorbeeld

Onderstaande uitvoer toont een clusteroverzicht waarin zowel een VM-VM anti-affinity-regel als een VM-Host regel actief zijn en gecontroleerd worden op naleving.

```text output
Cluster       : CL-PROD-01
DRS Enabled   : True
Automation    : FullyAutomated

Name                       Type            Enabled  Members / Groups
----                       ----            -------  ----------------
Separate-DCs               VMAntiAffinity  True     SRV-DC01 (esxi01), SRV-DC02 (esxi02)
SQL-Licensed-Hosts-Must    VMHostAffinity  True     VMGrp-SQL -> Must run on -> HostGrp-SQL-Lic

Compliance Check: 0 rule violations found.
```

## Veelvoorkomende fouten

- **`Must`-regel breekt vSphere HA-failover**: als alle hosts in een `Must run on`-Host Group uitvallen, start HA de VM niet op een andere host in het cluster. Gebruik `Should` tenzij een harde licentie-eis `Must` afdwingt.
- **Tegenstrijdige regels**: twee oudere en nieuwere regels kunnen elkaar tegenspreken (bijvoorbeeld een VM die zowel bij hostgroep A als bij een VM op hostgroep B moet staan). DRS schakelt de jongste regel uit of markeert een conflict.
- **Te weinig ESXi-hosts bij Anti-Affinity**: plaats je 4 VM's in een `Separate Virtual Machines`-regel op een 3-node cluster, dan blijft er altijd een regelschending openstaan.
- **Maintenance Mode blokkeert**: een strikte `Must`-regel op slechts een enkele host verhindert dat die host via DRS leeggehaald kan worden voor patching.

## Controle achteraf

1. Open in vSphere Client `Cluster -> Monitor -> vSphere DRS -> Summary` en controleer of het aantal **Rule Violations** op `0` staat.
2. Verifieer bij anti-affinity-regels in de kolom `Host` dat gekoppelde VM's daadwerkelijk op verschillende ESXi-hosts draaien.
3. Simuleer onderhoud op een ESXi-host (`Enter Maintenance Mode` met vMotion-aanbevelingen) om te testen of `Should`- en `Must`-regels geen onverwachte blokkade veroorzaken.
---
id: virtualisatie-vmware-vcenter-vami-backup-beheer
title: "VMware vCenter VAMI: Back-up en Appliance-beheer"
category: virtualisatie
subcategory: VMware vSphere
description: "Beschrijft hoe je de vCenter Server Appliance beheert via de VAMI-interface op poort 5480, inclusief file-based back-ups, schijfmonitoring en updates."
kind: procedure
platform: VMware vSphere
difficulty: gemiddeld
tech:
  - VMware
  - vSphere
  - vCenter
tags:
  - vcenter
  - vami
  - vcsa
  - backup
  - restore
  - poort 5480
  - sftp
  - appliance
  - vmware
  - updates
  - monitoring
  - ntp
wp:
  - B1-K2-W1
  - B1-K2-W2
  - P2-K1-W1
related:
  - vsphere-concepten-esxi-vcenter
  - ha-dr-p2v-v2v-concept
  - virtualisatie-vmware-drs-affinity-anti-affinity-regels
  - virtualisatie-vm-sprawl-opruimen-lifecycle-beheer
status: general
errorcodes: []
source: "Broadcom/VMware vCenter Server Management | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)"
---

## Doel

De **vCenter Server Management Interface (VAMI)** is de aparte beheerportal van de vCenter Server Appliance (VCSA) op `https://vcenter-fqdn:5480`. Via VAMI beheer je de appliance zelf — los van het virtualisatiecluster — zoals netwerkinstellingen, tijdssynchronisatie (NTP), opslaggebruik, services, updates en ingebouwde **file-based back-ups**.

## Belangrijkste onderdelen van VAMI

| VAMI-sectie | Functie | Beheeraandachtspunt |
| --- | --- | --- |
| Summary & Monitor | CPU-, geheugen-, netwerk- en databasegebruik | Controleer dat `/storage/seat` en `/storage/log` onder 80% blijven |
| Time | NTP-servers en tijdzone instellen | Afwijkende tijd veroorzaakt SSO- en certificaatfouten |
| Services | Status van vCenter-services (`vpxd`, `vpostgres`, `applmgmt`) | Herstart alleen gerichte services na storing |
| Update | Stage en installatie van VCSA-patches | Maak vooraf altijd een file-based back-up |
| Backup | Geplande en handmatige file-based back-ups | Ondersteunt SFTP, FTPS, HTTPS, NFS en SMB |

***

## File-based back-up configureren

VMware raadt de ingebouwde **file-based back-up** aan boven image-level snapshots, omdat deze consistent de PostgreSQL-database (`vpostgres`), configuratiebestanden en optioneel statistieken wegschrijft naar een externe opslaglocatie.

```text change admin
https://vcenter01.corp.local:5480 (aanmelden als root)
  Backup -> Backup Schedule -> Configure
    Backup location : sftp://backup01.corp.local/vcsa-backups/vcenter01
    Credentials     : svc_vcsa_backup
    Schedule        : Daily at 02:00
    Encrypt backup  : sterk wachtwoord uit wachtwoordkluis
    Retention       : 14 back-ups behouden
    Data            : Inventory and configuration (optioneel Stats/Events/Tasks)
```

Via de VCSA Appliance Shell (SSH) controleer je snel de schijfpartities en de status van de back-up- en beheerservices.

```bash safe
# Schijfgebruik van kritieke VCSA-mountpoints controleren
df -h /storage/core /storage/log /storage/seat /storage/db
```

```bash safe
# Status van vCenter-services opvragen via service-control
service-control --status --all
```

```bash change admin
# Alleen de vCenter-serverdienst herstarten bij een vastgelopen UI-taak
service-control --restart vmware-vpxd
```

## Voorbeeld

Hieronder staat voorbeelduitvoer van een schijfcontrole en het resultaat van een geslaagde file-based back-up in VAMI.

```text output
Filesystem                             Size  Used Avail Use% Mounted on
/dev/mapper/log_vg-log                  10G  3.2G  6.3G  34% /storage/log
/dev/mapper/db_vg-db                    10G  1.9G  7.6G  20% /storage/db
/dev/mapper/seat_vg-seat                25G  8.4G   16G  36% /storage/seat
/dev/mapper/core_vg-core                50G  1.1G   46G   3% /storage/core

VAMI Backup Activity:
  Type     : Scheduled (Daily)
  Location : sftp://backup01.corp.local/vcsa-backups/vcenter01/vCenter_8.0.3_20261206
  Status   : Completed (Duration: 00:04:18, Size: 2.1 GB, Encrypted: Yes)
```

## Veelvoorkomende fouten

- **Verlopen `root`-wachtwoord**: standaard verloopt het lokale `root`-wachtwoord van de VCSA na 90 dagen, waardoor inloggen op poort `5480` mislukt. Pas het verloopbeleid tijdig aan onder `Administration -> Password expiration settings`.
- **Volle `/storage/seat` of `/storage/log` partitie**: als een van deze partities 100% bereikt, stopt `vpostgres` of wordt vCenter onbereikbaar. Vergroot de bijbehorende VMDK en draai `vpxd_servicecfg` of `autogrow` via VAMI (`Monitor -> Disks`).
- **Encryptiewachtwoord niet gedocumenteerd**: een versleutelde file-based back-up is onbruikbaar bij een restore via de VCSA ISO-installer zonder het exacte wachtwoord.
- **Alleen op VM-snapshots vertrouwen**: het terugzetten van een verouderde VM-snapshot van vCenter kan leiden tot desynchronisatie met ESXi-hosts en SSO-partners.

## Controle achteraf

1. Controleer onder `Backup -> Activity` in VAMI dat de meest recente back-up de status **Completed** heeft en een realistische grootte toont.
2. Verifieer op de SFTP- of SMB-back-upserver dat de nieuwe tijdsmap met bestanden (`backup-metadata.json`, database-dump) daadwerkelijk is weggeschreven.
3. Controleer onder `Summary` dat **Overall Health**, **CPU**, **Memory** en **Storage** allemaal op **Good** staan en dat het `root`-wachtwoord niet binnenkort verloopt.
---
id: virtualisatie-zfs-raidz-snapshots-send-receive-basis
title: "ZFS RAIDZ, Snapshots en Send/Receive Basis"
category: virtualisatie
subcategory: Opslag
description: "Introduceert OpenZFS-pools met RAIDZ, copy-on-write snapshots en incrementele replicatie met zfs send en zfs receive voor virtualisatie-opslag."
kind: procedure
platform: Linux / ZFS
difficulty: gevorderd
tech:
  - ZFS
  - Opslag
  - Linux
tags:
  - zfs
  - openzfs
  - raidz
  - raidz1
  - raidz2
  - zpool
  - snapshot
  - zfs send
  - zfs receive
  - scrub
  - copy-on-write
  - replicatie
wp:
  - B1-K2-W1
  - B1-K2-W2
related:
  - raid-niveaus-0-1-5-6-10-vergelijking
  - proxmox-storage-netwerk-cluster
  - iscsi-nas-san-concepten
  - virtualisatie-nvme-over-fabrics-san-concept
status: general
errorcodes: []
source: "OpenZFS Documentation | https://openzfs.github.io/openzfs-docs/ | unverified | niet live gecontroleerd (2026-12)"
---

## Doel

**OpenZFS** combineert volume-management en een copy-on-write (CoW) bestandssysteem in een enkele laag. Voor hypervisors zoals Proxmox VE biedt ZFS dataintegriteit via eind-tot-eind checksums, softwarematige redundantie met **RAIDZ** of **mirrors**, directe **snapshots** zonder merkbare vertraging en blokniveau-replicatie via `zfs send` en `zfs receive`.

## Keuze tussen Mirror en RAIDZ-vdevs

Een ZFS-pool (`zpool`) bestaat uit een of meer `vdevs`. De gekozen indeling bepaalt opslagcapaciteit, fouttolerantie en IOPS-prestaties voor VM-schijven.

| Vdev-type | Minimale schijven | Uitvaltolerantie | Sterke en zwakke punten |
| --- | --- | --- | --- |
| Mirror (RAID 10 bij stripe) | 2 per mirror | 1 schijf per mirror | Hoogste random IOPS en snelle resilver; 50% bruikbare capaciteit |
| RAIDZ1 | 3 | 1 schijf per vdev | Efficiënte capaciteit; risico bij grote schijven tijdens rebuild |
| RAIDZ2 | 4 | 2 schijven per vdev | Goede balans tussen capaciteit en veiligheid voor back-ups/archief |
| RAIDZ3 | 5 | 3 schijven per vdev | Zeer hoge redundantie voor grote arrays; lagere schrijf-IOPS |

***

## Pool aanmaken, snapshots maken en repliceren

Gebruik voor betrouwbare schijfherkenning altijd paden onder `/dev/disk/by-id/` in plaats van `/dev/sdX`, omdat apparaatletters na een herstart kunnen verschuiven. Zet `ashift=12` voor moderne 4K-sectorschijven.

```bash change admin
# ZFS-pool aanmaken met RAIDZ1 en een dataset met LZ4-compressie
zpool create -o ashift=12 tank raidz1 \
  /dev/disk/by-id/ata-SSD_A /dev/disk/by-id/ata-SSD_B /dev/disk/by-id/ata-SSD_C
zfs create -o compression=lz4 -o atime=off tank/vm-disks
```

```bash change admin
# Eerste snapshot maken en volledig verzenden naar een remote ZFS-server
zfs snapshot tank/vm-disks@2026-12-06_01
zfs send tank/vm-disks@2026-12-06_01 | ssh root@backup-zfs.corp.local "zfs receive -F backup/vm-disks"
```

```bash change admin
# Tweede snapshot maken en alleen de gewijzigde blokken incrementeel verzenden
zfs snapshot tank/vm-disks@2026-12-06_02
zfs send -i tank/vm-disks@2026-12-06_01 tank/vm-disks@2026-12-06_02 \
  | ssh root@backup-zfs.corp.local "zfs receive backup/vm-disks"
```

```bash safe
# Poolgezondheid, fouttellers en bestaande snapshots inspecteren
zpool status -v tank
zfs list -t snapshot -o name,used,refer,creation
```

## Voorbeeld

Onderstaande uitvoer toont een gezonde RAIDZ1-pool na een periodieke `scrub` en een lijst met gemaakte snapshots.

```text output
  pool: tank
 state: ONLINE
  scan: scrub repaired 0B in 00:03:42 with 0 errors on Sun Dec  6 04:00:00 2026
config:

        NAME          STATE     READ WRITE CKSUM
        tank          ONLINE       0     0     0
          raidz1-0    ONLINE       0     0     0
            ata-SSD_A ONLINE       0     0     0
            ata-SSD_B ONLINE       0     0     0
            ata-SSD_C ONLINE       0     0     0

errors: No known data errors

NAME                          USED  REFER  CREATION
tank/vm-disks@2026-12-06_01  412M   18.4G  Sun Dec  6 01:00 2026
tank/vm-disks@2026-12-06_02    0B   18.6G  Sun Dec  6 02:00 2026
```

## Veelvoorkomende fouten

- **Pool boven 80% vullen**: door copy-on-write heeft ZFS vrije ruimte nodig om blokken efficiënt te herschrijven; boven 80-85% daalt de schrijfprestatie sterk door fragmentatie.
- **ZFS draaien bovenop een hardware-RAID-controller**: ZFS moet directe toegang tot losse schijven hebben (HBA in IT-mode), anders worden stille schijffouten verborgen en werkt zelfherstel via checksums niet goed.
- **Oude snapshots nooit opschonen**: snapshots blokkeren het vrijgeven van verwijderde data binnen de dataset, waardoor de pool ongemerkt volloopt.
- **Basis-snapshot verwijderen voor incrementele send**: voor `zfs send -i` moet de gemeenschappelijke bron-snapshot nog op zowel de bron- als de doelserver aanwezig zijn.

## Controle achteraf

1. Voer `zpool status -v` uit en controleer dat de status `ONLINE` is en de kolommen `READ`, `WRITE` en `CKSUM` overal op `0` staan.
2. Controleer met `zpool list` dat het capaciteitsgebruik (`CAP`) ruim onder 80% blijft.
3. Verifieer op de doelserver met `zfs list -t snapshot` dat de nieuwste gerepliceerde snapshot aanwezig is en plan een maandelijkse `zpool scrub`.
---
id: virtualisatie-nvme-over-fabrics-san-concept
title: "NVMe over Fabrics (NVMe-oF) in een SAN"
category: virtualisatie
subcategory: Opslag
description: "Verklaart de architectuur, transportlagen en voordelen van NVMe over Fabrics (NVMe-oF) vergeleken met traditionele iSCSI- en Fibre Channel-SAN's."
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech:
  - Opslag
  - SAN
  - NVMe-oF
tags:
  - nvme-of
  - nvme
  - san
  - storage
  - fc-nvme
  - rdma
  - rocev2
  - nvme-tcp
  - iscsi
  - fibre channel
  - multipath
  - latency
wp:
  - B1-K2-W1
  - P2-K1-W1
related:
  - iscsi-nas-san-concepten
  - raid-niveaus-0-1-5-6-10-vergelijking
  - vsphere-concepten-esxi-vcenter
  - virtualisatie-zfs-raidz-snapshots-send-receive-basis
status: general
errorcodes: []
source: "Broadcom/VMware vSphere Storage NVMe-oF | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)"
---

## Doel

Traditionele SAN-protocollen zoals **iSCSI** en klassiek **Fibre Channel (FCP)** vertalen opslagverkeer nog steeds naar het oudere SCSI-commandomodel met relatief weinig wachtrijen. **NVMe over Fabrics (NVMe-oF)** breidt het snelle, parallelle NVMe-protocol uit over een datacenternetwerk, zodat hypervisors flash-opslag in een SAN kunnen benaderen met bijna dezelfde lage latency als lokale NVMe-SSD's.

## Transportlagen van NVMe-oF vergeleken

NVMe-oF is geen enkel netwerktype, maar een protocol dat over verschillende fabric-transportlagen kan lopen.

| Transporttype | Onderliggend netwerk | Typische latency | Kenmerken en inzetbaarheid |
| --- | --- | --- | --- |
| NVMe/TCP | Standaard Ethernet (10/25/100 GbE) | Laag | Makkelijk uit te rollen zonder speciale switches; opvolger van iSCSI |
| NVMe/RDMA (RoCEv2) | Lossless Ethernet (DCB/PFC/ECN) | Zeer laag | Minimale CPU-belasting op host; vereist strakke switchconfiguratie |
| NVMe/FC (FC-NVMe) | Bestaande Fibre Channel-fabric | Zeer laag | Kan naast klassieke SCSI-FCP draaien op moderne FC-HBA's (32/64G) |

***

## Kernbegrippen in een NVMe-oF-architectuur

In plaats van SCSI-termen zoals *Initiator*, *Target* en *LUN* gebruikt NVMe-oF eigen begrippen die je terugziet in Linux (`nvme-cli`) en VMware vSphere (`esxcli nvme`):

- **Host NQN (NVMe Qualified Name)**: unieke identificatie van de hypervisor of server (vergelijkbaar met een iSCSI IQN).
- **Subsystem & Controller**: het logische opslagdoel op het SAN-array waaraan de host zich aanmeldt.
- **Namespace (NSID)**: het blokvolume dat aan de host wordt gepresenteerd (vergelijkbaar met een SCSI LUN).
- **ANA (Asymmetric Namespace Access)**: het moderne multipathing-mechanisme waarmee hosts optimale en niet-optimale paden herkennen voor failover en loadbalancing.

```bash safe
# Op een Linux-host beschikbare NVMe/TCP-doelen opvragen via discovery
nvme discover -t tcp -a 10.20.30.10 -s 4420
```

```bash change admin
# Verbinden met een NVMe/TCP-subsystem op de storage-array
nvme connect -t tcp -n nqn.2026-01.com.storage:subsys-prod01 -a 10.20.30.10 -s 4420
```

```bash safe
# In VMware ESXi (SSH) verbonden NVMe-controllers en namespaces tonen
esxcli nvme controller list
esxcli nvme namespace list
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont twee redundante NVMe/TCP-paden naar dezelfde namespace op een storage-array met actieve ANA-padstatus.

```text output
Subsystem         : nqn.2026-01.com.storage:subsys-prod01
Host NQN          : nqn.2014-08.org.nvmexpress:uuid:9a4e1c2b-7d10-4b88-91fa-112233445566

Controller  Transport  Address       Port  State  ANA State
----------  ---------  ------------  ----  -----  ---------
nvme0       tcp        10.20.30.10   4420  live   optimized
nvme1       tcp        10.20.31.10   4420  live   non-optimized

Namespace  Device     Size      Format   Multipath Policy
---------  ---------  --------  -------  ----------------
NSID 1     /dev/nvme0n1  4.00 TB  4096 B   ANA Round-Robin
```

## Veelvoorkomende fouten

- **RoCEv2 inschakelen zonder lossless Ethernet**: zonder correct ingestelde Priority Flow Control (PFC) en ECN op alle switches leiden pakketverliezen tot enorme retransmissies en instabiele verbindingen. Kies bij twijfel voor NVMe/TCP.
- **Slechts een enkel netwerkpad configureren**: net als bij iSCSI horen NVMe/TCP-verbindingen over twee fysiek gescheiden VLAN's of subnets en twee netwerkkaarten (NIC's) te lopen voor echte redundantie.
- **Verkeerde MTU-instelling langs het pad**: als jumbo frames (`MTU 9000`) wel op de host en storage staan, maar op een switchpoort nog op `1500` staan, mislukt grote blokoverdracht of daalt de doorvoer sterk.
- **Host NQN vergeten te autoriseren op het array**: als de NQN van de ESXi- of Linux-host niet aan de hostgroup op het SAN is gekoppeld, retourneert `discover` geen toegankelijke namespaces.

## Controle achteraf

1. Controleer dat elke host via minimaal twee onafhankelijke paden (`live`) verbonden is met het subsystem en dat zowel `optimized` als failover-paden zichtbaar zijn.
2. Verifieer met een gecontroleerde pad-test (een switchpoort of uplink tijdelijk uitschakelen) dat de hypervisor zonder datastorage-uitval overschakelt via ANA-multipathing.
3. Bevestig dat de gepresenteerde namespace zichtbaar is als datastore of blokdevice met de verwachte capaciteit en 4K-blokgrootte.
---
id: virtualisatie-vm-sprawl-opruimen-lifecycle-beheer
title: "VM-sprawl Voorkomen, Opruimen en Lifecycle-beheer"
category: virtualisatie
subcategory: Beheer en capaciteit
description: "Biedt een praktisch referentiekader om VM-sprawl, zombie-VM's en vergeten snapshots op te sporen, veilig op te ruimen en met lifecycle-beheer te voorkomen."
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech:
  - VMware
  - vSphere
  - Opslag
tags:
  - vm sprawl
  - lifecycle
  - capaciteitsbeheer
  - zombie vm
  - orphaned vmdk
  - snapshots
  - decommissioning
  - provisioning
  - rechtenbeheer
  - vsphere
  - opslag
  - kostenbeheer
wp:
  - B1-K2-W2
  - P2-K1-W1
related:
  - vsphere-concepten-esxi-vcenter
  - ha-dr-p2v-v2v-concept
  - virtualisatie-vmware-drs-affinity-anti-affinity-regels
  - virtualisatie-vmware-vcenter-vami-backup-beheer
status: general
errorcodes: []
source: "Broadcom/VMware vSphere Resource Management | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)"
---

## Doel

**VM-sprawl** ontstaat wanneer virtuele machines sneller worden aangemaakt dan ze worden beheerd, gepatched en buiten gebruik gesteld. Het gevolg is onnodig verbruik van RAM, CPU, opslag en besturingssysteemlicenties, plus een groter aanvalsoppervlak door vergeten testservers. Met gestructureerd **lifecycle-beheer** voorkom en ruim je sprawl gecontroleerd op.

## Signalen van VM-sprawl en passende maatregelen

| Signaal | Oorzaak in de praktijk | Risico | Aanpak |
| --- | --- | --- | --- |
| Zombie-VM's (lang uitgeschakeld) | Project afgerond zonder opruimticket | Verspilde opslag en vervuilde inventaris | Eigenaar benaderen, archiveren, na afkoelperiode verwijderen |
| Overprovisioned VM's | Standaard te veel vCPU/RAM toegekend | Hoge CPU Ready-tijd en onnodige hostkosten | Rightsizing op basis van 30 dagen prestatiemetingen |
| Verouderde snapshots (> 72 uur) | Vergeten snapshot na patch of test | Groeiende delta-bestanden en tragere schijf-I/O | Snapshot consolideren buiten piekuren |
| Verweesde bestanden (`orphaned VMDK`) | VM uit inventory gehaald zonder `Delete from Disk` | Onzichtbaar vollopende datastores | Datastore-audit uitvoeren en losse VMDK's opschonen |

***

## Vaste lifecycle-fasen voor elke VM

Een duurzaam virtualisatieplatform dwingt voor elke VM vijf vaste fasen af met verplichte metadata (eigenaar, applicatie, omgeving, vervaldatum):

1. **Aanvraag & goedkeuring**: verplichte aanvraag met zakelijke eigenaar en einddatum voor test/acceptatie-VM's.
2. **Provisioning via templates**: uitrol vanaf geharde golden images met standaard schijfgroottes en monitoring-agent.
3. **Beheer & rightsizing**: periodieke controle op CPU-, RAM- en schijfgebruik, back-updekking en patchstatus.
4. **Quarantaine (Scream Test)**: VM uitzetten, netwerk loskoppelen en 14-30 dagen laten staan voordat definitieve verwijdering plaatsvindt.
5. **Decommissioning**: VM verwijderen van schijf, DNS/AD/CMDB opschonen, back-upbeleid intrekken en licentie vrijgeven.

```bash safe
# PowerCLI-audit: vind VM's met snapshots ouder dan 3 dagen
pwsh -Command "Get-VM | Get-Snapshot | Where-Object { \$_.Created -lt (Get-Date).AddDays(-3) } | Select-Object VM, Name, Created, @{N='SizeGB';E={[math]::Round(\$_.SizeGB,2)}}"
```

```bash safe
# PowerCLI-audit: lijst uitgeschakelde VM's en ontbrekende eigenaar-tag
pwsh -Command "Get-VM | Where-Object { \$_.PowerState -eq 'PoweredOff' } | Select-Object Name, Folder, UsedSpaceGB, Notes"
```

```text change admin
Decommissioning-checklist (per goedgekeurde change):
  1. Verifieer laatste back-up of exporteer eenmalig archief (indien bewaarplicht geldt)
  2. Zet VM in quarantaine-map 'DECOM-HOLD' en ontkoppel vNIC (14 dagen)
  3. Verwijder VM definitief ('Delete from Disk') na uitblijven van meldingen
  4. Ruim AD-computeraccount, DNS-records, IPAM-reservering en monitoring op
```

## Voorbeeld

Onderstaand auditrapport vat de opgespoorde opslagverspilling binnen een middelgrote vSphere-omgeving samen.

```text output
=== VM Sprawl Audit Rapport (2026-12-06) ===

[1] Snapshots ouder dan 3 dagen:
VM             SnapshotName        Created     SizeGB
--             ------------        -------     ------
SRV-APP-04     Pre-Update-Nov      2026-11-18  84.60
SRV-TEST-ERP   Before-Migration    2026-10-02  142.15

[2] Uitgeschakelde VM's zonder einddatum (> 60 dagen):
Name           Folder              UsedSpaceGB Notes
----           ------              ----------- -----
VM-POC-OLD     Test-Lab            120.00      (leeg)
SRV-WEB-BAK    Legacy              64.50       "niet verwijderen?"

Totaal direct vrij te maken na goedkeuring: ~411 GB datastore-capaciteit.
```

## Veelvoorkomende fouten

- **Direct verwijderen zonder quarantaineperiode**: een uitgeschakelde VM kan een kwartaal- of jaarafsluitingsserver zijn. Een gedocumenteerde quarantaine voorkomt dataverlies en escalaties.
- **Alleen *Remove from Inventory* kiezen**: de VM verdwijnt uit het vCenter-overzicht, maar alle VMDK-bestanden blijven ongemerkt ruimte innemen op de datastore.
- **Geen verplichte eigenaar vastleggen**: bij een tekst als `"niet verwijderen?"` in het notitieveld weet na een jaar niemand meer of de server nog nodig is.
- **CMDB, DNS en AD vergeten op te schonen**: achtergebleven DNS-records en computeraccounts veroorzaken later IP-conflicten en onnodige meldingen in security-scans.

## Controle achteraf

1. Draai het snapshot- en sprawl-auditscript opnieuw en bevestig dat er geen snapshots ouder dan 72 uur meer openstaan.
2. Controleer op de betrokken datastores dat de vrijgekomen capaciteit overeenkomt met de verwijderde VM's en geconsolideerde snapshots.
3. Verifieer in CMDB, DNS, Active Directory en het monitoringsysteem dat de buiten gebruik gestelde VM's volledig zijn afgemeld en geen valse alarmen veroorzaken.
