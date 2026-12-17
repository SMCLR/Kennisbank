---
id: virt-ref-proxmox-vs-esxi-vs-hyperv-cli
title: Hypervisor CLI-spiekbriefje voor Proxmox, ESXi, KVM en Hyper-V
category: virtualisatie
subcategory: Beheer en Referentie
description: Overzichtelijk CLI-spiekbriefje met vergelijkbare beheercommando's voor Proxmox VE (qm/pct), VMware ESXi (esxcli/vim-cmd), KVM (virsh) en Hyper-V (PowerShell).
kind: reference
platform: Multi-platform (Proxmox VE / ESXi / KVM / Hyper-V)
difficulty: gemiddeld
tech: [Proxmox VE, VMware ESXi, KVM, Hyper-V]
tags: [cli, spiekbriefje, qm, pct, esxcli, vim-cmd, virsh, powershell, hypervisor]
wp: [B1-K2-W1, P2-K1-W1]
related: [proxmox-ve-basis-qm-pct, esxi-cli-esxcli-vim-cmd, kvm-libvirt-virsh-basis, hyperv-manager-vs-powershell-cheatsheet]
status: practice
errorcodes: []
source: Proxmox VE, VMware vSphere, libvirt & Microsoft Hyper-V Docs | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel schakelen tussen de vier meest gebruikte hypervisorplatformen zonder de exacte syntaxis kwijt te raken. Wanneer je in hybride omgevingen of tijdens migraties werkt met Proxmox VE, VMware ESXi, Linux KVM en Windows Hyper-V, helpt dit spiekbriefje om veelvoorkomende beheertaken direct en foutloos via de commandoregel uit te voeren.

## Commando-overzicht per hypervisor

Elke hypervisor hanteert een eigen objectmodel en CLI-structuur: Proxmox scheidt VM's (`qm`) en LXC-containers (`pct`), ESXi gebruikt `vim-cmd` voor VM-levenscyclus en `esxcli` voor hostbeheer, KVM werkt via libvirt (`virsh`), en Hyper-V gebruikt PowerShell-cmdlets uit de `Hyper-V`-module.

| Beheertaak | Proxmox VE (`qm` / `pct`) | VMware ESXi (`vim-cmd` / `esxcli`) | KVM / libvirt (`virsh`) | Hyper-V (PowerShell) |
| --- | --- | --- | --- | --- |
| Alle VM's tonen | `qm list` | `vim-cmd vmsvc/getallvms` | `virsh list --all` | `Get-VM` |
| VM starten | `qm start 101` | `vim-cmd vmsvc/power.on 12` | `virsh start web01` | `Start-VM -Name web01` |
| Netjes afsluiten | `qm shutdown 101` | `vim-cmd vmsvc/power.shutdown 12` | `virsh shutdown web01` | `Stop-VM -Name web01` |
| Geforceerd uitzetten | `qm stop 101` | `vim-cmd vmsvc/power.off 12` | `virsh destroy web01` | `Stop-VM -Name web01 -TurnOff` |
| Snapshot maken | `qm snapshot 101 pre-upd` | `vim-cmd vmsvc/snapshot.create 12 pre-upd` | `virsh snapshot-create-as web01 pre-upd` | `Checkpoint-VM -Name web01 -SnapshotName pre-upd` |
| VM-configuratie bekijken | `qm config 101` | `vim-cmd vmsvc/get.summary 12` | `virsh dumpxml web01` | `Get-VM -Name web01 \| Format-List *` |
| Hostversie en status | `pveversion -v` | `esxcli system version get` | `virsh version` | `Get-VMHost` |
| Opslagoverzicht | `pvesm status` | `esxcli storage filesystem list` | `virsh pool-list --all` | `Get-Volume` |

## Configuratie en commando's

Inspecteer op Linux-gebaseerde hypervisors (Proxmox VE, ESXi en KVM) eerst altijd de actuele status zonder wijzigingen aan te brengen:

```bash safe
# Proxmox VE: VM's en LXC-containers opvragen
qm list
pct list

# VMware ESXi: VM-ID's en actieve processen opvragen
vim-cmd vmsvc/getallvms
esxcli vm process list

# KVM / libvirt: alle domeinen en netwerken tonen
virsh list --all
virsh net-list --all
```

Op een Windows Server met Hyper-V gebruik je de overeenkomstige PowerShell-cmdlets voor inspectie en een gecontroleerde herstart:

```powershell safe
Get-VM | Select-Object Name, State, CPUUsage, MemoryAssigned, Uptime
Get-VMSwitch | Select-Object Name, SwitchType, NetAdapterInterfaceDescription
```

Voor het netjes herstarten of aanmaken van een snapshot (checkpoint) zijn verhoogde beheerrechten nodig:

```powershell change admin
Checkpoint-VM -Name "app01" -SnapshotName "voor-patching"
Restart-VM -Name "app01" -Force
```

## Voorbeeld

Uitvoer van een snelle inventarisatie op een Proxmox VE-host (`qm list`) gevolgd door een KVM-host (`virsh list --all`):

```text output
# Proxmox VE
      VMID NAME                 STATUS     MEM(MB)    BOOTDISK(GB) PID
       101 dc01-prod            running    4096             60.00 18422
       102 app01-prod           running    8192            100.00 19014
       103 lab-test             stopped    2048             32.00 0

# KVM / libvirt
 Id   Name         State
------------------------------
 4    dc01-prod    running
 7    app01-prod   running
 -    lab-test     shut off
```

## Veelvoorkomende fouten

- **`virsh destroy` verwarren met verwijderen**: `virsh destroy` trekt direct de stekker uit een draaiende VM (zoals `qm stop`), maar verwijdert de VM niet. Voor volledig verwijderen gebruik je `virsh undefine`.
- **Verkeerde ID gebruiken in ESXi**: `vim-cmd` gebruikt de `Vmid` uit `vim-cmd vmsvc/getallvms`, terwijl `esxcli vm process kill` het `World ID` uit `esxcli vm process list` vereist.
- **Guest agent ontbreekt bij `shutdown`**: Zonder QEMU Guest Agent, VMware Tools of Hyper-V Integration Services reageert een VM soms niet op een nette `shutdown`-opdracht en blijft hij hangen.
- **Snapshots via CLI vergeten op te ruimen**: Een snel aangemaakte CLI-snapshot voor onderhoud blijft vaak weken staan en vult de datastore of vertraagt schijf-I/O.

## Controle achteraf

- Controleer met `qm status <vmid>`, `vim-cmd vmsvc/power.getstate <vmid>`, `virsh domstate <naam>` of `Get-VM -Name <naam>` of de gewenste energiestatus daadwerkelijk is bereikt.
- Verifieer na onderhoud dat tijdelijke snapshots zijn verwijderd met `qm listsnapshot <vmid>`, `vim-cmd vmsvc/snapshot.get <vmid>`, `virsh snapshot-list <naam>` of `Get-VMSnapshot -VMName <naam>`.
- Controleer op hostniveau of er geen foutmeldingen zijn gelogd in `journalctl -xe`, `/var/log/vmkernel.log` of het Hyper-V Event Log.

---
id: virt-ref-disk-formaten-vmdk-vhdx-qcow2-raw
title: Virtuele schijfformaten vergeleken (VMDK, VHDX, QCOW2, RAW en VDI)
category: virtualisatie
subcategory: Opslag
description: Vergelijking van VMDK, VHDX, QCOW2, RAW en VDI op basis van prestaties, thin provisioning, snapshot-ondersteuning en conversie met qemu-img.
kind: reference
platform: Multi-platform (Proxmox VE / ESXi / KVM / Hyper-V)
difficulty: gemiddeld
tech: [QEMU, VMware vSphere, Hyper-V, VirtualBox]
tags: [vmdk, vhdx, qcow2, raw, vdi, qemu-img, thin-provisioning, snapshots, conversie]
wp: [B1-K2-W1, P2-K1-W2]
related: [ha-dr-p2v-v2v-concept, vsphere-vs-hyper-v-vergelijking, virt-ref-proxmox-vs-esxi-vs-hyperv-cli]
status: practice
errorcodes: []
source: QEMU Disk Images Documentation | https://www.qemu.org/docs/master/system/images.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het juiste virtuele schijfformaat kiezen voor productie-VM's, migraties (V2V) en opslagplatformen. De keuze tussen VMDK, VHDX, QCOW2, RAW en VDI bepaalt direct de schrijfprestaties, snapshot-mogelijkheden, maximale capaciteit en de benodigde conversiestappen bij een overstap tussen hypervisors.

## Vergelijking van virtuele schijfformaten

Een RAW-image bevat uitsluitend ruwe blokdata zonder metadata-laag en haalt daardoor vrijwel native schijfprestaties, vooral op blokopslag zoals ZFS zvols, Ceph RBD of LVM-thin. Formaten zoals QCOW2, VMDK en VHDX voegen een metadata- en allocatietabel toe voor functies als thin provisioning, ingebouwde snapshots en compressie, tegen een kleine I/O-overhead.

| Formaat | Primair platform | Max. grootte | Thin provisioning | Ingebouwde snapshots | Relatieve prestaties | Typisch gebruik |
| --- | --- | --- | --- | --- | --- | --- |
| `RAW` | KVM, Proxmox (LVM/ZFS/Ceph) | Beperkt door FS/volume | Via onderliggende opslag (sparse/thin) | Nee (wel via ZFS/LVM/Ceph) | Hoogst (geen metadata-overhead) | Productie-VM's op blokopslag |
| `QCOW2` | KVM, QEMU, Proxmox (dir/NFS) | Praktisch onbeperkt (64-bit) | Ja (dynamisch groeiend) | Ja (intern en extern) | Hoog (lichte CoW-overhead) | Bestandsgebaseerde KVM/Proxmox-storage |
| `VMDK` | VMware ESXi / vSphere | 62 TiB (VMFS6) | Ja (Thin, Lazy/Eager Zeroed Thick) | Ja (delta-VMDK / SESparse) | Hoog (native op VMFS) | VMware-omgevingen en OVA/OVF-export |
| `VHDX` | Microsoft Hyper-V | 64 TiB | Ja (Dynamic en Fixed) | Ja (AVHDX differencing disks) | Hoog (4K-uitlijning en log-bescherming) | Moderne Hyper-V-clusters |
| `VDI` | Oracle VirtualBox | Praktisch onbeperkt (64-bit) | Ja (Dynamic en Fixed) | Ja (differencing images) | Gemiddeld | Desktop-labs en lokale ontwikkeling |

## Configuratie en commando's

Inspecteer altijd eerst het huidige formaat, de virtuele grootte en het werkelijke schijfgebruik van een image met `qemu-img info`:

```bash safe
qemu-img info /var/lib/vz/images/101/vm-101-disk-0.qcow2
qemu-img check /var/lib/vz/images/101/vm-101-disk-0.qcow2
```

Voor V2V-migraties converteer je virtuele schijven tussen formaten met `qemu-img convert`. Gebruik `-p` voor voortgang en zorg dat de bron-VM volledig is uitgeschakeld:

```bash change admin
# VMDK converteren naar QCOW2 voor KVM of Proxmox op NFS/directory storage
qemu-img convert -p -f vmdk -O qcow2 /mnt/import/app01-flat.vmdk /var/lib/vz/images/105/vm-105-disk-0.qcow2

# VHDX converteren naar RAW voor import op LVM-thin of ZFS
qemu-img convert -p -f vhdx -O raw /mnt/import/filesrv.vhdx /mnt/staging/filesrv.raw
```

Op Hyper-V kun je VHD naar VHDX converteren of een dynamische schijf omzetten naar fixed met PowerShell:

```powershell change admin
Convert-VHD -Path "D:\VMs\app01.vhd" -DestinationPath "D:\VMs\app01.vhdx" -VHDType Dynamic
Optimize-VHD -Path "D:\VMs\app01.vhdx" -Mode Full
```

## Voorbeeld

Uitvoer van `qemu-img info` op een thin-provisioned QCOW2-schijf van 100 GiB waarvan slechts 18,4 GiB fysiek op schijf is geschreven:

```text output
image: /var/lib/vz/images/105/vm-105-disk-0.qcow2
file format: qcow2
virtual size: 100 GiB (107374182400 bytes)
disk size: 18.4 GiB
cluster_size: 65536
Format specific information:
    compat: 1.1
    compression type: zlib
    lazy refcounts: false
    refcount bits: 16
    corrupt: false
    extended l2: false
```

## Veelvoorkomende fouten

- **Descriptor-VMDK verwarren met `-flat.vmdk`**: Bij VMware ESXi bestaat een VMDK uit een klein tekstbestand (`vm.vmdk`) en het grote databestand (`vm-flat.vmdk`). Geef bij `qemu-img convert` het descriptorbestand op (mits beide in dezelfde map staan) of specificeer expliciet `-f raw` als je alleen een losse `-flat.vmdk` hebt.
- **QCOW2 op een CoW-bestandssysteem zoals ZFS of Btrfs plaatsen**: Dubbele *Copy-on-Write* veroorzaakt sterke schrijfversterking en fragmentatie. Gebruik op ZFS bij voorkeur RAW op een zvol.
- **Geen TRIM/discard inschakelen op thin-schijven**: Zonder `discard=on` (Proxmox/KVM) of UNMAP (ESXi/Hyper-V) blijft een thin-schijf op de host groeien, ook wanneer je bestanden binnen het gast-OS verwijdert.
- **Draaiende VM converteren**: Het kopiëren of converteren van een actief beschreven disk-image levert een corrupt bestandssysteem op. Schakel de VM altijd eerst uit.

## Controle achteraf

- Voer na elke conversie `qemu-img check <doelbestand>` uit en verifieer dat `No errors were found on the image` wordt gemeld.
- Controleer met `qemu-img info <doelbestand>` of het doelformaat en de virtuele schijfgrootte exact overeenkomen met het origineel.
- Koppel de geconverteerde schijf aan een test-VM met de juiste controller (VirtIO SCSI, LSI Logic of IDE/SCSI) en controleer of het besturingssysteem zonder bootfouten opstart.

---
id: virt-ref-type1-vs-type2-vs-containers-keuze
title: Kiezen tussen Type-1, Type-2 hypervisor, LXC en OCI-containers
category: virtualisatie
subcategory: Architectuur
description: Beslisgids voor het kiezen tussen een Type-1 hypervisor, Type-2 hypervisor, LXC-systeemcontainers en OCI-applicatiecontainers (Docker/Podman).
kind: concept
platform: Multi-platform (Linux / Windows / Containers)
difficulty: beginner
tech: [Proxmox VE, KVM, LXC, Docker]
tags: [type-1, type-2, bare-metal, lxc, oci, containers, docker, isolatie, architectuur]
wp: [B1-K2-W1, P2-K1-W1]
related: [containers-versus-vms, vsphere-vs-hyper-v-vergelijking, virt-ref-vm-sizing-anti-patterns-checklist]
status: practice
errorcodes: []
source: Linux Containers & OCI Runtime Specification | https://linuxcontainers.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onderbouwde architectuurkeuze maken tussen volledige hardwarevirtualisatie (Type-1 en Type-2) en OS-niveau virtualisatie (LXC-systeemcontainers en OCI-applicatiecontainers). De juiste laag voorkomt zowel onnodige resource-overhead als zwakke isolatie in productieomgevingen.

## Architectuur en vergelijking

Het kernverschil zit in de isolatiegrens en of de workload een eigen kernel draait. Type-1 hypervisors (ESXi, Proxmox VE/KVM, Hyper-V) draaien direct op de fysieke hardware en bieden volledige kernel-isolatie voor zowel Linux- als Windows-gasten. Type-2 hypervisors (VirtualBox, VMware Workstation) draaien als applicatie bovenop een bestaand desktop-OS. LXC- en OCI-containers delen de Linux-kernel van de host via namespaces en cgroups, wat extreem lage overhead en snelle opstarttijden geeft, maar beperkt is tot compatibele Linux-workloads.

| Eigenschap | Type-1 hypervisor | Type-2 hypervisor | LXC-systeemcontainer | OCI-container (Docker/Podman) |
| --- | --- | --- | --- | --- |
| Voorbeelden | Proxmox VE, ESXi, Hyper-V | VirtualBox, VMware Workstation | Proxmox CT, Incus/LXC | Docker, Podman, containerd |
| Kernel | Eigen kernel per VM | Eigen kernel per VM | Deelt host-Linux-kernel | Deelt host-Linux-kernel |
| Gast-OS ondersteuning | Linux, Windows, BSD | Linux, Windows, BSD | Alleen Linux | Alleen Linux (of Windows op Windows-host) |
| Isolatieniveau | Zeer hoog (hardware-assisted) | Hoog (via host-OS) | Gemiddeld (unprivileged aanbevolen) | Gemiddeld (proces- en namespace-isolatie) |
| Opstarttijd en overhead | Seconden tot minuut; eigen RAM/OS | Seconden tot minuut; extra host-OS laag | < 2 seconden; minimale overhead | Milliseconden tot seconden; minimaal |
| Typisch gebruiksdoel | Productieservers, multi-tenant, HA | Lokale labs, testen op werkstation | Lichtgewicht Linux-servers (DNS, proxy) | Microservices, CI/CD, immutable apps |

## Beslisregels en inspectiecommando's

Gebruik deze vuistregels bij de keuze:
- Kies een **Type-1 hypervisor** voor productie-infrastructuur, gemengde Windows/Linux-omgevingen, strenge multi-tenant isolatie of wanneer je live-migratie en cluster-HA nodig hebt.
- Kies een **Type-2 hypervisor** uitsluitend voor lokale ontwikkel- en testomgevingen op een laptop of werkstation.
- Kies een **LXC-systeemcontainer** als je een lichtgewicht, langdraaiende Linux-machine wilt beheren zoals een klassieke server (met `systemd`, SSH en pakketbeheer).
- Kies een **OCI-container** als je één applicatieproces per container verpakt, reproduceerbare images bouwt en wilt schalen met Compose of Kubernetes.

Controleer op een Linux-host of hardwarevirtualisatie (Intel VT-x / AMD-V) en kernel-ondersteuning voor containers beschikbaar zijn:

```bash safe
# Controleer hardwarevirtualisatie-extensies (moet > 0 zijn)
grep -E -c '(vmx|svm)' /proc/cpuinfo

# Controleer of KVM-module geladen is
lsmod | grep kvm

# Controleer cgroups v2 en container-runtime
stat -fc %T /sys/fs/cgroup
docker info --format '{{.ServerVersion}} | CgroupVersion={{.CgroupVersion}}'
```

## Voorbeeld

Uitvoer van de controle op een moderne Linux-server die geschikt is voor zowel KVM (Type-1) als OCI-containers:

```text output
16
kvm_intel             380928  4
kvm                  1146880  1 kvm_intel
cgroup2fs
27.3.1 | CgroupVersion=2
```

## Veelvoorkomende fouten

- **Type-2 hypervisor inzetten voor 24/7 productie**: Updates of herstarts van het onderliggende desktop-OS (zoals Windows 11) schakelen alle VM's mee uit en bieden geen betrouwbare HA.
- **Privileged LXC-containers gebruiken zonder noodzaak**: Een *privileged* container mapt `root` (UID 0) direct op host-`root`. Een container-escape geeft dan direct volledige controle over de hypervisor. Gebruik standaard *unprivileged* containers.
- **OCI-containers behandelen als kleine VM's**: Meerdere daemons (SSH, cron, database en webserver) in één Docker-container stoppen breekt het immutable-principe en bemoeilijkt logging en updates.
- **Windows-applicaties proberen te draaien in Linux-LXC**: Omdat LXC de Linux-kernel van de host deelt, kun je er geen Windows-VM in draaien; hiervoor is altijd een hypervisor nodig.

## Controle achteraf

- Controleer bij elke nieuwe workload of het benodigde besturingssysteem en de vereiste isolatiegrens overeenkomen met de gekozen technologie.
- Verifieer bij LXC-containers op Proxmox met `pct config <ctid> | grep unprivileged` dat `unprivileged: 1` actief is.
- Controleer bij OCI-containers met `docker ps` en `docker inspect` dat containers niet onnodig met `--privileged` draaien.

---
id: virt-ref-ha-ft-replica-backup-verschil
title: Verschil tussen HA, Fault Tolerance, replicatie, snapshots en back-ups
category: virtualisatie
subcategory: High Availability
description: Helder overzicht van de verschillen tussen High Availability (HA), Fault Tolerance (FT), VM-replicatie, snapshots en back-ups op basis van RTO, RPO en databeveiliging.
kind: concept
platform: Multi-platform (Proxmox VE / ESXi / Hyper-V)
difficulty: beginner
tech: [VMware vSphere, Proxmox VE, Hyper-V, Backup]
tags: [high-availability, fault-tolerance, replicatie, snapshots, backup, rto, rpo, disaster-recovery]
wp: [B1-K2-W2, P2-K2-W1]
related: [ha-dr-p2v-v2v-concept, virt-ref-cluster-quorum-2-3-5-nodes, virt-ref-hypervisor-upgrade-checklist-generiek]
status: practice
errorcodes: []
source: VMware vSphere Availability & Proxmox VE HA Docs | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat beschikbaarheidsmechanismen en databescherming door elkaar worden gehaald. In de praktijk worden snapshots vaak ten onrechte als back-up gezien en wordt High Availability verward met zero-downtime Fault Tolerance of disaster recovery. Dit referentieartikel zet alle vijf mechanismen naast elkaar met duidelijke RTO- en RPO-verwachtingen.

## Vergelijking van beschermingsmechanismen

Elk mechanisme beschermt tegen een ander faalscenario. **HA** en **FT** richten zich op hardware-uitval van een fysieke host. **VM-replicatie** kopieert periodiek wijzigingen naar een tweede host of locatie. **Snapshots** leggen een tijdelijk terugkeerpunt vast op dezelfde opslag. Alleen een **back-up** (bij voorkeur volgens de 3-2-1-1-0-regel met een onveranderlijke of offline kopie) beschermt tegen ransomware, per ongeluk verwijderen en logische datacorruptie.

| Mechanisme | Beschermt tegen | Typische RTO | Typische RPO | Opslagvereiste | Vervangt back-up? |
| --- | --- | --- | --- | --- | --- |
| `High Availability (HA)` | Uitval fysieke hypervisor-host | 1 – 5 minuten (VM herstart) | 0 (gedeelde opslag) | Gedeelde storage (SAN/Ceph/NFS) | Nee |
| `Fault Tolerance (FT)` | Uitval fysieke host zonder sessieverlies | 0 seconden (lockstep/checkpoint) | 0 (synchroon RAM + disk) | Gedeelde storage + snelle 10GbE+ link | Nee |
| `VM-replicatie` | Host- of site-uitval zonder gedeelde storage | Minuten (handmatige/geautomatiseerde failover) | 1 – 15 minuten (interval) | Lokale of externe doelopslag | Nee (corruptie repliceert mee) |
| `Snapshot` | Mislukte update of korte wijziging | Seconden (rollback) | Tijdstip van snapshot | Zelfde datastore als VM | Nee (afhankelijk van basisschijf) |
| `Back-up` | Ransomware, gebruikersfout, brand, corruptie | Minuten tot uren (restore) | Uren tot 24 uur (schema) | Gescheiden opslag / offsite / immutable | Ja (primaire databeveiliging) |

## Status en configuratie controleren

Controleer op Proxmox VE de actuele status van HA-resources, ZFS-replicatietaken en geplande back-uptaken:

```bash safe
# Proxmox VE: HA-clusterstatus en geregistreerde VM's
ha-manager status

# Proxmox VE: ZFS-replicatiestatus bekijken
pvesr status

# Proxmox VE: controleer of back-ups recent succesvol zijn gedraaid
grep -E "INFO: Finished Backup|ERROR:" /var/log/vzdump/*.log | tail -n 10
```

Op een Hyper-V-host controleer je de replicatiestatus van VM's met PowerShell:

```powershell safe
Measure-VMReplication | Select-Object VMName, State, ReplicationHealth, LastReplicationTime
Get-VMSnapshot -VMName * | Select-Object VMName, Name, CreationTime
```

## Voorbeeld

Uitvoer van `ha-manager status` en `pvesr status` op een gezond Proxmox VE-cluster:

```text output
# ha-manager status
quorum OK
master pve01 (active, Thu Dec 10 22:10:04 2026)
lrm pve01 (active, Thu Dec 10 22:10:05 2026)
lrm pve02 (active, Thu Dec 10 22:10:05 2026)
lrm pve03 (active, Thu Dec 10 22:10:05 2026)
service vm:101 (pve01, started)
service vm:102 (pve02, started)

# pvesr status
JobID      Enabled    Target                           LastSync             NextSync   Duration  FailCount State
103-0      Yes        local/pve02           2026-12-10_22:00:01  2026-12-10_22:15:00   12.41234          0 OK
```

## Veelvoorkomende fouten

- **Snapshots gebruiken als back-up**: Een snapshot is een delta-bestand dat afhankelijk blijft van de originele schijf. Als de datastore crasht of wordt versleuteld door ransomware, zijn zowel de VM als alle snapshots verloren.
- **Denken dat HA beschermt tegen OS-corruptie of verwijderen**: Als een beheerder een bestand verwijdert of een OS-patch mislukt, herstart HA de VM niet en herstelt het geen data.
- **Fault Tolerance inzetten voor elke VM**: VMware FT verdubbelt het CPU- en RAM-gebruik, legt een zware belasting op het netwerk en ondersteunt slechts een beperkt aantal vCPU's. Gebruik FT alleen voor extreem kritieke applicaties die geen herstart verdragen.
- **Back-ups nooit testen met een restore**: Een groene back-upmelding garandeert niet dat een VM daadwerkelijk opstart of dat applicatiedata consistent is.

## Controle achteraf

- Documenteer per applicatiecategorie de afgesproken RTO en RPO en koppel daar de juiste combinatie aan (bijvoorbeeld HA + dagelijkse immutable back-up).
- Controleer maandelijks of er geen verouderde snapshots (> 72 uur) openstaan op productie-VM's.
- Voer periodiek een gecontroleerde test-restore uit naar een geïsoleerd netwerk om de herstelprocedure en back-upintegriteit te bewijzen.

---
id: virt-ref-cluster-quorum-2-3-5-nodes
title: Quorum-rekenregels voor 2-, 3-, 4- en 5-node clusters
category: virtualisatie
subcategory: High Availability
description: Uitleg over cluster-quorum, de meerderheidsformule, split-brain-preventie en de rol van een witness of QDevice bij 2-, 3-, 4- en 5-node virtualisatieclusters.
kind: concept
platform: Multi-platform (Proxmox VE / VMware vSphere / Hyper-V)
difficulty: gemiddeld
tech: [Corosync, Proxmox VE, Hyper-V Failover Clustering, VMware vSphere]
tags: [quorum, split-brain, witness, qdevice, corosync, failover-cluster, odd-numbers, high-availability]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-proxmox-ha-quorum-qdevice-twee-nodes, virt-ref-ha-ft-replica-backup-verschil, virt-ref-hypervisor-upgrade-checklist-generiek]
status: practice
errorcodes: []
source: Proxmox VE Cluster Manager & Microsoft Failover Clustering Docs | https://pve.proxmox.com/pve-docs/chapter-pvecm.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe quorum werkt in een virtualisatiecluster zodat je split-brain voorkomt en het juiste aantal nodes of witness-stemmen ontwerpt. Onjuiste quorum-configuraties zijn een van de meest voorkomende oorzaken van onverwachte cluster-uitval tijdens onderhoud of netwerkstoringen.

## De quorumformule en tabel per clustergrootte

Quorum betekent dat een clusterpartitie strikt meer dan de helft van het totaal aantal stemmen bezit: `floor(N / 2) + 1`. Zonder quorum blokkeert een cluster configuratiewijzigingen en HA-acties (of schakelt nodes uit via fencing/watchdog) om te voorkomen dat twee geïsoleerde helften dezelfde VM tegelijk opstarten (*split-brain*).

Daarom werkt een **even aantal stemmen** ongunstig: een 4-node cluster zonder witness heeft 3 stemmen nodig en verdraagt dus maximaal 1 uitval — precies evenveel als een 3-node cluster. Voeg je aan een even cluster een onafhankelijke stem toe (zoals een Corosync QDevice in Proxmox of een File Share/Cloud Witness in Hyper-V), dan wordt het totaal aantal stemmen oneven en verbetert de fouttolerantie.

| Aantal nodes | Witness / QDevice | Totaal stemmen | Nodig voor quorum | Max. toegestane uitval | Beoordeling |
| --- | --- | --- | --- | --- | --- |
| `2 nodes` | Geen | 2 | 2 | 0 nodes | Ongeschikt voor HA (1 uitval = verlies quorum) |
| `2 nodes` | Ja (+1 stem) | 3 | 2 | 1 node (of witness) | Minimaal bruikbaar voor kleine HA-clusters |
| `3 nodes` | Geen | 3 | 2 | 1 node | Standaard aanbevolen minimum voor productie |
| `4 nodes` | Geen | 4 | 3 | 1 node | Inefficiënt; 2 tegen 2 geeft geen meerderheid |
| `4 nodes` | Ja (+1 stem) | 5 | 3 | 2 nodes (of 1 node + witness) | Goede uitbreiding voor even clustergrootte |
| `5 nodes` | Geen | 5 | 3 | 2 nodes | Hoge beschikbaarheid; 1 node in onderhoud + 1 storing |

## Quorumstatus controleren

Op een Proxmox VE-cluster (Corosync) controleer je het aantal verwachte stemmen, actieve stemmen en de QDevice-status met `pvecm status`:

```bash safe
pvecm status
corosync-quorumtool -s
```

Op een Windows Server Failover Cluster (Hyper-V) bekijk je de quorumconfiguratie en witness-resource via PowerShell:

```powershell safe
Get-ClusterQuorum
Get-ClusterNode | Select-Object Name, State, NodeWeight, DynamicWeight
```

Voor het instellen van een File Share Witness op een 2- of 4-node Hyper-V-cluster (met beheerrechten):

```powershell change admin
Set-ClusterQuorum -NodeAndFileShareMajority "\\filesrv01.intern.local\cluster-witness"
```

## Voorbeeld

Uitvoer van `pvecm status` op een 2-node Proxmox VE-cluster met een externe QDevice (totaal 3 stemmen, quorum bij 2):

```text output
Cluster information
-------------------
Name:             pve-prod
Config Version:   4
Transport:        knet
Secure auth:      on

Quorum information
------------------
Date:             Thu Dec 10 22:18:11 2026
Quorum provider:  corosync_votequorum
Nodes:            2
Node ID:          0x00000001
Ring ID:          1.28
Quorate:          Yes

Votequorum information
----------------------
Expected votes:   3
Highest expected: 3
Total votes:      3
Quorum:           2
Flags:            Quorate Qdevice
```

## Veelvoorkomende fouten

- **De witness/QDevice als VM binnen hetzelfde cluster draaien**: Als het cluster zijn quorum verliest of de host met de witness-VM uitvalt, is de tie-breaker onbereikbaar op het moment dat je hem nodig hebt. Plaats een QDevice of witness altijd op een fysiek gescheiden host of locatie.
- **Permanent `pvecm expected 1` gebruiken op een 2-node cluster**: Dit schakelt split-brain-bescherming uit. Gebruik `pvecm expected 1` uitsluitend als tijdelijke noodmaatregel nadat je zeker weet dat de andere node fysiek uitstaat.
- **Corosync-verkeer delen met druk opslag- of back-upverkeer**: Hoge netwerklatentie (> enkele milliseconden) laat cluster-heartbeats timen-outen, waardoor gezonde nodes uit het quorum worden gezet en zichzelf herstarten.
- **Geen rekening houden met onderhoudsvensters**: In een 3-node cluster heb je tijdens het patchen van 1 node geen enkele foutmarge meer over. Kritieke omgevingen kiezen daarom vaak voor 5 nodes (N+2).

## Controle achteraf

- Verifieer dat `Quorate: Yes` (Proxmox) of een gezonde `QuorumResource` (Hyper-V) actief is en het totaal aantal stemmen oneven is.
- Test in een onderhoudsvenster of het herstarten van één node het quorum intact laat zonder dat draaiende VM's op andere nodes worden beïnvloed.
- Controleer of het clusternetwerk redundant is uitgevoerd (bijvoorbeeld twee Corosync-ringen op gescheiden fysieke NIC's).

---
id: virt-ref-netwerk-switch-modellen-vergelijken
title: Virtuele switches vergeleken (vSS, vDS, Hyper-V vSwitch, Linux Bridge en OVS)
category: virtualisatie
subcategory: Netwerk
description: Technische vergelijking van virtuele switchmodellen in VMware (vSS/vDS), Hyper-V (vSwitch/SET), Linux Bridge en Open vSwitch voor VLAN's, teaming en schaalbaarheid.
kind: reference
platform: Multi-platform (VMware vSphere / Hyper-V / Linux / Proxmox VE)
difficulty: gemiddeld
tech: [VMware vSphere, Hyper-V, Linux Bridge, Open vSwitch]
tags: [vswitch, vss, vds, set, linux-bridge, open-vswitch, vlan, lacp, netwerk]
wp: [B1-K2-W1, P2-K1-W2]
related: [vsphere-vs-hyper-v-vergelijking, virt-ref-proxmox-vs-esxi-vs-hyperv-cli, virt-ref-hypervisor-upgrade-checklist-generiek]
status: practice
errorcodes: []
source: VMware vSphere Networking, Microsoft Hyper-V & Open vSwitch Docs | https://docs.openvswitch.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De mogelijkheden en beperkingen van virtuele switchmodellen op verschillende hypervisors naast elkaar zetten. Een goed gekozen virtuele switch voorkomt netwerk-bottlenecks, vereenvoudigt VLAN-beheer over meerdere hosts en zorgt voor betrouwbare NIC-teaming zonder switch-lussen.

## Vergelijking van virtuele switchmodellen

Elke virtuele switch verbindt virtuele netwerkkaarten (vNIC's) van VM's met één of meer fysieke uplinks (pNIC's). Eenvoudige host-gebonden switches (vSS, standaard Linux Bridge) worden per server geconfigureerd. Geavanceerde modellen zoals VMware vDS, Hyper-V SET en Open vSwitch bieden centraal beheer, moderne offload-technieken of SDN-functionaliteit (zoals VXLAN en NetFlow/sFlow).

| Kenmerk | VMware vSS (Standard) | VMware vDS (Distributed) | Hyper-V vSwitch met SET | Linux Bridge (`vmbr` / `br`) | Open vSwitch (OVS) |
| --- | --- | --- | --- | --- | --- |
| Beheerniveau | Per ESXi-host | Centraal via vCenter | Per host (of via SCVMM/WAC) | Per host (of via Proxmox SDN) | Per host (of SDN-controller) |
| VLAN-ondersteuning | Ja (port groups, 802.1Q) | Ja (incl. Private VLAN) | Ja (Access en Trunk per vNIC) | Ja (`bridge-vlan-aware`) | Ja (Access, Trunk, QinQ) |
| NIC-teaming / LACP | Statisch teaming (geen LACP) | Ja (incl. LACP en Load-Based Teaming) | Switch Independent (SET; geen LACP nodig) | Via Linux bonding (`mode 4` LACP / active-backup) | OVS Bond (`balance-slb`, `lacp=active`) |
| SDN / Overlay (VXLAN) | Nee | Ja (met NSX) | Ja (met SDN / HNV) | Ja (met Proxmox SDN / VXLAN) | Ja (native VXLAN/GRE/GENEVE) |
| Licentie / complexiteit | Basislicentie; laag | Enterprise Plus; gemiddeld | Inbegrepen in Windows Server; laag-gemiddeld | Open source in Linux-kernel; laag | Open source; gemiddeld-hoog |

## Inspectiecommando's per platform

Bekijk de actuele virtuele switch-, uplink- en VLAN-configuratie zonder het netwerkverkeer te verstoren:

```bash safe
# Linux / Proxmox VE: Linux bridges en VLAN-tabel tonen
bridge link show
bridge vlan show

# Open vSwitch: switches, poorten en bonds bekijken
ovs-vsctl show

# VMware ESXi: standaard en gedistribueerde switches tonen
esxcli network vswitch standard list
esxcli network vswitch dvs vmware list
```

Op een Hyper-V-host inspecteer je een Switch Embedded Teaming (SET) vSwitch en de gekoppelde fysieke adapters via PowerShell:

```powershell safe
Get-VMSwitch | Select-Object Name, SwitchType, EmbeddedTeamingEnabled
Get-VMSwitchTeam -Name "vSwitch-SET" | Select-Object Name, TeamingMode, LoadBalancingAlgorithm, NetAdapterInterfaceDescription
```

## Voorbeeld

Uitvoer van `bridge vlan show` op een Proxmox VE-host met een VLAN-aware Linux Bridge (`vmbr0`) en gekoppelde VM-interfaces:

```text output
port              vlan-id
bond0             1 PVID Egress Untagged
                  10
                  20
                  30
vmbr0             1 PVID Egress Untagged
tap101i0          10 PVID Egress Untagged
tap102i0          20 PVID Egress Untagged
```

## Veelvoorkomende fouten

- **LACP activeren op de hypervisor zonder LACP op de fysieke switch**: Een LACP-bond (`802.3ad`) faalt of valt terug op één link als de fysieke switchpoorten niet in een overeenkomstige port-channel (en bij twee switches via MLAG/vPC) staan.
- **LBFO-teaming combineren met moderne Hyper-V vSwitches**: Sinds Windows Server 2022 is LBFO-teaming gekoppeld aan een Hyper-V vSwitch verouderd. Gebruik altijd Switch Embedded Teaming (SET) met identieke netwerkkaarten.
- **Vergeten VLAN-aware aan te zetten op een Linux Bridge**: Zonder `bridge-vlan-aware yes` op `vmbr0` werken VLAN-tags op individuele VM-interfaces niet zoals verwacht en ontstaat onbereikbaarheid.
- **Beheernetwerk en VM-uplink tegelijk wijzigen zonder terugval**: Een foutieve VLAN-tag of MTU-wijziging op een management-interface snijdt je direct af van SSH of vCenter. Gebruik bij wijzigingen altijd out-of-band toegang (iDRAC/iLO/IPMI) of een automatische rollback-timer.

## Controle achteraf

- Controleer of alle fysieke uplinks in de team of bond op `UP` staan met de verwachte lijnsnelheid (bijvoorbeeld `10000Mb/s` via `ethtool <nic>` of `Get-NetAdapter`).
- Test de connectiviteit van zowel het management-VLAN als minimaal één productie-VLAN met `ping` en controleer de MTU bij jumbo frames (`ping -M do -s 8972 <doel-ip>` op Linux).
- Verifieer dat een gecontroleerde link-failover (één uplink uitschakelen) geen blijvend pakketverlies veroorzaakt.

---
id: virt-ref-vm-sizing-anti-patterns-checklist
title: Veelgemaakte VM-sizing fouten en anti-patterns vermijden
category: virtualisatie
subcategory: Capaciteit en Sizing
description: Praktische checklist om veelvoorkomende VM-sizing anti-patterns zoals te veel vCPU's, vergeten snapshots, ontbrekende guest agents en NUMA-overschrijding te herkennen en op te lossen.
kind: reference
platform: Multi-platform (Proxmox VE / ESXi / KVM / Hyper-V)
difficulty: gemiddeld
tech: [VMware vSphere, Proxmox VE, Hyper-V, KVM]
tags: [sizing, anti-patterns, vcpu, cpu-ready, numa, guest-agent, snapshots, performance]
wp: [B1-K2-W1, P2-K1-W2]
related: [virtualisatie-capaciteit-overprovisioning-vuistregels-cpu-ram, virt-ref-type1-vs-type2-vs-containers-keuze, virt-ref-disk-formaten-vmdk-vhdx-qcow2-raw]
status: practice
errorcodes: []
source: VMware Performance Best Practices & Proxmox VE Admin Guide | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Prestatieproblemen en verspilling van clusterresources voorkomen door de bekendste VM-sizing anti-patterns vroegtijdig op te sporen. In veel virtualisatieclusters ontstaan vertragingen niet door te weinig hardware, maar door te ruim toegewezen VM's, verkeerde virtuele hardwarekeuzes of achterstallig onderhoud.

## Overzicht van VM-sizing anti-patterns

Meer resources toewijzen maakt een VM niet automatisch sneller. Een VM met 16 vCPU's die maar 2 cores gebruikt, dwingt de hypervisor-scheduler om steeds 16 fysieke cores gelijktijdig vrij te maken (co-scheduling), wat leidt tot hoge **CPU Ready**-tijden en tragere prestaties voor alle VM's op de host.

| Anti-pattern | Gevolg in productie | Richtlijn / best practice |
| --- | --- | --- |
| Overmatige vCPU-toewijzing | Hoge CPU Ready / Steal-time; trage respons ondanks laag CPU-gebruik | Start klein (2–4 vCPU's) en schaal pas op bij aanhoudend > 80% gebruik |
| NUMA-grens overschrijden | Geheugentoegang via langzame inter-socket verbinding (hoge latency) | Houd vCPU's en vRAM binnen één fysieke NUMA-node waar mogelijk |
| Verouderde of gestapelde snapshots | Groeiende delta-bestanden, trage disk-I/O, volle datastore | Verwijder snapshots binnen 24–72 uur; nooit als back-up gebruiken |
| Geen Guest Agent / VMware Tools | Geen nette shutdown, geen IP-rapportage, geen filesystem freeze bij back-up | Installeer altijd `qemu-guest-agent`, `open-vm-tools` of Integration Services |
| Emulated hardware (e1000 / IDE) | Hoge CPU-overhead voor netwerk en opslag, lage doorvoer | Gebruik paravirtualiseerde drivers: `VirtIO` / `vmxnet3` / `PVSCSI` / Gen2 SCSI |
| Onbeperkte RAM-overcommit | Ballooning en host-swapping veroorzaken extreme vertraging | Houd actief RAM-gebruik onder 85% van fysiek RAM met N+1 capaciteit |

## Anti-patterns opsporen via CLI

Controleer op een Proxmox VE-host snel of alle draaiende VM's een guest agent hebben, welke VM's oude snapshots bevatten en hoe de CPU- en geheugenverhouding is:

```bash safe
# Controleer NUMA-topologie van de fysieke host
lscpu | grep -E "Model name|Socket|Core|NUMA"

# Controleer op Proxmox welke VM's snapshots hebben
for vmid in $(qm list | awk 'NR>1 {print $1}'); do
  snaps=$(qm listsnapshot "$vmid" 2>/dev/null | grep -v "current")
  if [ -n "$snaps" ]; then echo "VM $vmid heeft snapshots:"; echo "$snaps"; fi
done

# Controleer of QEMU Guest Agent reageert voor VM 101
qm agent 101 ping
```

Op Hyper-V spoor je met PowerShell snel te groot gedimensioneerde VM's, oude checkpoints en ontbrekende Integration Services op:

```powershell safe
Get-VM | Select-Object Name, ProcessorCount, @{N='RAM_GB';E={[math]::Round($_.MemoryAssigned/1GB,1)}}, Generation, IntegrationServicesVersion
Get-VMSnapshot -VMName * | Where-Object { $_.CreationTime -lt (Get-Date).AddDays(-3) } | Select-Object VMName, Name, CreationTime
```

## Voorbeeld

Uitvoer van een NUMA- en snapshot-audit op een Linux-hypervisor:

```text output
Model name:          AMD EPYC 7313P 16-Core Processor
Core(s) per socket:  16
Socket(s):           1
NUMA node(s):        1
VM 104 heeft snapshots:
 `-> voor-upgrade-2026-10        2026-10-14 09:22:10     Tijdelijke snapshot
```

## Veelvoorkomende fouten

- **Blind de leveranciers-specificaties van een fysieke server overnemen**: Leveranciers specificeren vaak ruime piekwaarden voor losse fysieke hardware. In een gevirtualiseerde omgeving leidt dit tot massale overdimensionering en CPU-contentie.
- **CPU-type op generiek (`kvm64`) laten staan bij moderne workloads**: Zonder `host` (of een passende CPU-baseline in een heterogeen cluster) missen VM's instructiesets zoals AES-NI en AVX, wat versleuteling en databases vertraagt.
- **Dynamic Memory zonder grenzen instellen voor databases**: SQL Server, PostgreSQL en Java-applicaties reserveren geheugen agressief; ongecontroleerde geheugen-ballooning veroorzaakt interne OS-swapping en zware vertraging.
- **Prestatieproblemen oplossen door steeds extra vCPU's bij te prikken**: Als de oorzaak eigenlijk disk-latency of hoge CPU Ready is, verergert extra vCPU's toevoegen het probleem.

## Controle achteraf

- Controleer per host dat CPU Ready (VMware `esxtop` `%RDY` < 5%) of CPU Steal (`mpstat` `%steal` < 2%) binnen gezonde grenzen blijft.
- Verifieer dat elke productie-VM paravirtualiseerde netwerk- en schijfcontrollers gebruikt en dat de guest agent actief reageert.
- Plan een maandelijkse rightsizing-review om VM's met langdurig < 15% CPU-piekbelasting en > 8 vCPU's gecontroleerd terug te schalen.

---
id: virt-ref-hypervisor-upgrade-checklist-generiek
title: Universele voorbereidings- en terugvalchecklist voor hypervisor-upgrades
category: virtualisatie
subcategory: Onderhoud en Upgrades
description: Platformonafhankelijke stappenplan- en terugvalchecklist voor het veilig upgraden van Proxmox VE-, VMware vSphere-, Hyper-V- en KVM-clusters zonder downtime.
kind: procedure
platform: Multi-platform (Proxmox VE / ESXi / KVM / Hyper-V)
difficulty: gevorderd
tech: [Proxmox VE, VMware vSphere, Hyper-V, KVM]
tags: [upgrade, checklist, rollback, onderhoudsmodus, evacueren, cluster, patching, dr]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-host-onderhoudsmodus-evacuatie-checklist, virt-ref-cluster-quorum-2-3-5-nodes, virt-ref-ha-ft-replica-backup-verschil]
status: practice
errorcodes: []
source: Proxmox VE Upgrade Guide, VMware Lifecycle Manager & Microsoft CAU Docs | https://pve.proxmox.com/wiki/Upgrade_from_7_to_8 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een hypervisorcluster gecontroleerd en herhaalbaar upgraden met minimale risico's op dataverlies of ongeplande downtime. Deze universele checklist geldt voor zowel minor-patches als major-versie-upgrades op Proxmox VE, VMware vSphere, Hyper-V en KVM-clusters.

## Fasering van een veilige cluster-upgrade

Een hypervisor-upgrade voer je altijd **rolling** uit: één host tegelijk, pas doorgaan naar de volgende host nadat de eerste volledig is gevalideerd. Controleer vooraf altijd de Hardware Compatibility List (HCL), firmware-versies (BIOS, NIC, HBA/RAID) en de compatibiliteit met back-upsoftware (zoals Veeam of Proxmox Backup Server).

| Fase | Kernactiviteiten | Go / No-Go criterium |
| --- | --- | --- |
| `1. Voorbereiding` | Release notes, HCL, firmware, back-up van VM's én hostconfiguratie | Recente geverifieerde back-up aanwezig; geen openstaande clusterwaarschuwingen |
| `2. Gezondheidscheck` | Quorum, opslaggezondheid (Ceph/vSAN/SAN), vrije N+1 capaciteit | Alle nodes `online`, storage `HEALTH_OK`, voldoende RAM voor evacuatie |
| `3. Evacuatie (Node 1)` | Onderhoudsmodus inschakelen, VM's live migreren, lokale ISO's afkoppelen | 0 draaiende VM's op doelnode; out-of-band console (iDRAC/iLO) getest |
| `4. Upgrade en reboot` | Pakketten/image installeren, herstarten, nieuwe versie en drivers controleren | Host komt schoon terug in cluster zonder kernel-, NIC- of storagefouten |
| `5. Validatie en vervolg` | Test-VM terugmigreren, 15–30 min monitoren, daarna pas volgende node | Netwerk, opslag-I/O en live-migratie heen en terug functioneren foutloos |
| `6. Terugval (Rollback)` | Bij blokkerende fout: stop rolling upgrade, herstel host of installeer oude versie | Overige nodes blijven ongewijzigd zodat productie op gezonde hosts doordraait |

## Stappenplan en pre-flight commando's

Voer voorafgaand aan elke upgrade altijd een pre-flight controle uit en maak een configuratieback-up van de host. Voor Proxmox VE:

```bash safe
# Cluster-, opslag- en versiestatus controleren
pveversion -v
pvecm status
pvesm status
lsblk -o NAME,SIZE,FSTYPE,MOUNTPOINT
```

Maak een lokale back-up van `/etc/pve` en netwerkconfiguratie voordat je onderhoudsmodus start en upgrades uitvoert:

```bash change admin
# Hostconfiguratie veiligstellen naar externe locatie
tar -czf /mnt/backup/pve01-config-$(date +%F).tar.gz /etc/network/interfaces /etc/hosts /etc/corosync/corosync.conf

# Onderhoudsmodus inschakelen voor Proxmox HA op node pve01
ha-manager crm-command node-maintenance enable pve01

# Pakketten bijwerken na controle van repositories
apt update && apt dist-upgrade
```

Op een Hyper-V Failover Cluster verplaats je eerst veilig alle rollen van de doelnode met `Suspend-ClusterNode -Drain`:

```powershell change admin
Suspend-ClusterNode -Name "HV01" -Drain -Wait
Get-VM -ComputerName "HV01" | Select-Object Name, State
```

## Voorbeeld

Uitvoer van een gezonde pre-flight controle op een Proxmox VE-node vlak voor het starten van de upgrade:

```text output
proxmox-ve: 8.2.0 (running kernel: 6.8.12-4-pve)
pve-manager: 8.2.7 (running version: 8.2.7/3e0176e6bb2ade3b)
Quorate:          Yes
Expected votes:   3
Total votes:      3
Name             Type     Status           Total            Used       Available        %
local            dir      active        98497780        14210432        79237800   14.43%
ceph-vm          rbd      active      5482910420       219316416      5263594004    4.00%
```

## Veelvoorkomende fouten

- **Alle hosts tegelijk of zonder validatie upgraden**: Als een nieuwe kernel of NIC-driver een bug bevat, breng je het hele cluster onderuit. Valideer altijd eerst één host met niet-kritieke test-VM's.
- **Vergeten dat back-upsoftware vaak als eerste moet worden geüpgraded**: Oudere versies van back-upagents of Veeam ondersteunen een nieuwe ESXi- of Proxmox-versie soms niet, waardoor back-ups na de upgrade direct falen.
- **Live-migratie mislukt door gekoppelde lokale ISO's of CPU-verschillen**: Een gemounte lokale ISO blokkeert migratie; ontkoppel ISO's vooraf en zorg voor compatibele CPU-modi (zoals EVC bij VMware).
- **Geen terugvalplan voor major upgrades**: Major hypervisor-upgrades (zoals ESXi 7 naar 8 of Proxmox 7 naar 8) zijn zelden via een simpele `downgrade` terug te draaien. Zorg daarom voor een installatie-ISO van de oude versie en een verse configuratieback-up.

## Controle achteraf

- Schakel na een geslaagde herstart de onderhoudsmodus uit (`ha-manager crm-command node-maintenance disable <node>` of `Resume-ClusterNode -Name "HV01" -Failback NoFailback`).
- Migreer een test-VM naar de geüpgradede host en weer terug om te verifiëren dat live-migratie tussen oude en nieuwe versie probleemloos werkt.
- Controleer op alle nodes na afronding van het gehele cluster of versies gelijk zijn, opslagpools volledig gezond zijn (`HEALTH_OK` / geen resync) en de eerstvolgende geplande back-up foutloos slaagt.
