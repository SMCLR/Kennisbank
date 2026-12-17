---
id: virt-storage-zfs-pool-vdev-ontwerp
title: ZFS-opslagpools ontwerpen: Mirrors versus RAIDZ1/RAIDZ2, ashift=12 en hot spares
category: virtualisatie
subcategory: Opslag
description: Ontwerp een betrouwbare en snelle OpenZFS-opslagpool voor virtualisatie door de juiste keuze tussen Mirrors, RAIDZ, ashift en hot spares.
kind: concept
platform: Linux / OpenZFS
difficulty: gemiddeld
tech: [OpenZFS, Proxmox VE, Linux]
tags: [zfs, vdev, mirror, raidz1, raidz2, ashift, hot-spare, iops, storage-ontwerp, opslagpool]
wp: [B1-K2-W1, P2-K1-W1]
related: [virtualisatie-zfs-raidz-snapshots-send-receive-basis, virtualisatie-proxmox-zfs-arc-geheugenbeheer, virt-storage-zfs-slog-l2arc-special-vdev, virt-storage-zfs-scrub-smart-monitoring]
status: practice
errorcodes: []
source: OpenZFS Documentation | https://openzfs.github.io/openzfs-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een OpenZFS-opslagpool (`zpool`) correct ontwerpen voor virtualisatie-workloads. De gekozen VDEV-topologie, sectorgrootte (`ashift`) en uitbreidingsstrategie bepalen direct de haalbare IOPS, rebuild-tijd, opslagefficiëntie en uitbreidbaarheid van je hypervisor-opslag.

## Architectuur en kernbegrippen

Een ZFS-pool bestaat uit een of meer *Virtual Devices* (VDEV's) waarover data wordt gestriped. Redundantie bestaat altijd op VDEV-niveau, nooit over losse VDEV's heen: valt één hele VDEV uit, dan gaat de volledige pool offline.

Voor VM-opslag is random IOPS meestal de bottleneck. Een VDEV levert grofweg de random IOPS van één enkele schijf. Meerdere **Mirrors** (vergelijkbaar met RAID 10) schalen IOPS lineair met het aantal mirror-paren en herstellen snel bij schijfuitval. **RAIDZ1/RAIDZ2** biedt meer bruikbare capaciteit, maar lagere random IOPS, hogere *write amplification* bij kleine blokken (`volblocksize`) en langere resilver-tijden.

| VDEV-type | Min. schijven | Uitvaltolerantie | Random IOPS | Opslagefficiëntie | Geschikt voor |
| --- | --- | --- | --- | --- | --- |
| Striped Mirrors | 4 (2×2) | 1 per mirror-paar | Hoog (schaalt per VDEV) | 50% | VM-disks, databases, Proxmox-opslag |
| RAIDZ1 | 3 | 1 per VDEV | Laag (≈ 1 schijf per VDEV) | (N-1)/N | Alleen kleine schijven of testlabs |
| RAIDZ2 | 4 | 2 per VDEV | Laag (≈ 1 schijf per VDEV) | (N-2)/N | Back-ups, ISO-bibliotheken, archief |
| Hot Spare | 1+ | Vervangt defecte schijf | Geen actieve IOPS | 0% (reserve) | Snelle automatische resilver zonder fysieke swap |

De eigenschap `ashift` bepaalt de minimale blokgrootte waarmee ZFS schrijft ($2^{\text{ashift}}$ bytes). Gebruik voor moderne 4K-schijven en SSD's altijd `ashift=12` (4096 bytes) en voor sommige NVMe-SSD's met 8K-pagina's `ashift=13`. `ashift` ligt vast bij het aanmaken van de VDEV en kan later niet worden gewijzigd.

## Configuratie en commando's

Controleer eerst de fysieke schijf-ID's (gebruik altijd `/dev/disk/by-id/` in plaats van `/dev/sdX`, omdat apparaatnamen na herstart kunnen wijzigen):

```bash safe
ls -l /dev/disk/by-id/
zpool status
zpool list -v
```

Maak een high-IOPS VM-pool aan met twee mirror-VDEV's, één hot spare, `ashift=12`, LZ4-compressie en uitgeschakelde `atime`:

```bash change admin
zpool create -o ashift=12 \
  -O compression=lz4 \
  -O atime=off \
  -O xattr=sa \
  vm-pool \
  mirror /dev/disk/by-id/scsi-35000c500a000001 /dev/disk/by-id/scsi-35000c500a000002 \
  mirror /dev/disk/by-id/scsi-35000c500a000003 /dev/disk/by-id/scsi-35000c500a000004 \
  spare /dev/disk/by-id/scsi-35000c500a000005
```

Voor een back-up- of archiefpool met grotere capaciteit en dubbele pariteit maak je een RAIDZ2-pool aan:

```bash change admin
zpool create -o ashift=12 \
  -O compression=lz4 \
  -O atime=off \
  backup-pool \
  raidz2 \
  /dev/disk/by-id/ata-HDD_01 /dev/disk/by-id/ata-HDD_02 \
  /dev/disk/by-id/ata-HDD_03 /dev/disk/by-id/ata-HDD_04 \
  /dev/disk/by-id/ata-HDD_05 /dev/disk/by-id/ata-HDD_06
```

## Voorbeeld

Uitvoer van `zpool status vm-pool` na het aanmaken van de striped mirror-pool met hot spare:

```text output
  pool: vm-pool
 state: ONLINE
config:

        NAME                        STATE     READ WRITE CKSUM
        vm-pool                     ONLINE       0     0     0
          mirror-0                  ONLINE       0     0     0
            scsi-35000c500a000001   ONLINE       0     0     0
            scsi-35000c500a000002   ONLINE       0     0     0
          mirror-1                  ONLINE       0     0     0
            scsi-35000c500a000003   ONLINE       0     0     0
            scsi-35000c500a000004   ONLINE       0     0     0
        spares
          scsi-35000c500a000005     AVAIL

errors: No known data errors
```

## Veelvoorkomende fouten

- **`ashift=9` laten staan op 4K-schijven**: Sommige schijven rapporteren 512-byte emulatie (512e). Zonder expliciet `-o ashift=12` ontstaat read-modify-write overhead, wat de prestaties halveert en SSD-slijtage verhoogt.
- **Een losse schijf toevoegen aan een mirror-pool**: Een `zpool add vm-pool /dev/disk/by-id/...` zonder `mirror` maakt een niet-redundante VDEV. Valt die ene schijf uit, dan is de hele pool verloren.
- **ZFS draaien bovenop een hardware RAID-controller**: ZFS heeft directe schijftoegang nodig (HBA in IT-mode) voor checksums, foutdetectie en SMART-status. Hardware RAID maskeert stille datafouten.
- **Pool voorbij 80% vullen**: Boven circa 80% bezettingsgraad neemt fragmentatie sterk toe en schakelt de ZFS-allocator over op een tragere zoekstrategie, wat VM-latency merkbaar verhoogt.

## Controle achteraf

- Controleer met `zdb -C vm-pool | grep ashift` of elke VDEV exact `ashift: 12` (of `13`) gebruikt.
- Verifieer met `zpool status` dat alle VDEV's en schijven op `ONLINE` staan en de hot spare op `AVAIL`.
- Controleer met `zfs get compression,atime vm-pool` of `lz4` en `atime=off` actief zijn.

---
id: virt-storage-zfs-slog-l2arc-special-vdev
title: ZFS SLOG (ZIL), L2ARC en Special Metadata VDEV: wanneer ze helpen en wanneer ze vertragen
category: virtualisatie
subcategory: Opslag
description: Begrijp de exacte werking van SLOG, L2ARC en Special VDEV's in OpenZFS om versnelling te bereiken zonder extra risico of vertraging.
kind: concept
platform: Linux / OpenZFS
difficulty: gevorderd
tech: [OpenZFS, Proxmox VE, TrueNAS]
tags: [zfs, slog, zil, l2arc, special-vdev, plp, nvme, sync-writes, caching, latency]
wp: [B1-K2-W1, P2-K1-W2]
related: [virt-storage-zfs-pool-vdev-ontwerp, virtualisatie-proxmox-zfs-arc-geheugenbeheer, virtualisatie-storage-iops-latency-vm-traag-diagnosepad]
status: practice
errorcodes: []
source: OpenZFS Documentation | https://openzfs.github.io/openzfs-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De juiste ZFS-versnellingslagen kiezen voor virtualisatie-opslag. Veel beheerders voegen blind een SSD toe als SLOG of L2ARC, maar bij verkeerde hardware of workload vertragen deze componenten de pool of kosten ze kostbaar RAM-geheugen.

## Architectuur en kernbegrippen

ZFS kent drie bekende speciale VDEV-rollen naast reguliere data-VDEV's:

1. **SLOG (Separate Intent Log)**: Versnelt uitsluitend *synchrone* schrijfacties (`sync=standard` of `sync=always`, zoals NFS-mounts, databases en VM-guests die `fsync` aanroepen). ZFS schrijft synchrone data eerst naar de ZIL op de SLOG en bevestigt direct aan de client, terwijl de data later sequentieel naar de hoofdpool wordt weggeschreven. Asynchrone schrijfacties raken de SLOG nooit.
2. **L2ARC (Level 2 Adaptive Replacement Cache)**: Een leescache op SSD/NVMe voor data die uit de RAM-cache (ARC) wordt verdrongen. L2ARC verbruikt echter zelf RAM voor metadata-indexering; op systemen met weinig RAM (< 64 GiB) kan een grote L2ARC de ARC verkleinen en prestaties juist verslechteren.
3. **Special Allocation Class (Special VDEV)**: Slaat alle ZFS-metadata en optioneel kleine databestanden (`special_small_blocks`) op snelle SSD's/NVMe's op. Dit versnelt directory-scans, snapshots, deduplicatie en kleine random I/O enorm, maar is **pool-kritiek**: valt de Special VDEV uit, dan is de volledige pool verloren.

| VDEV-rol | Versnelt | Redundantie vereist? | Hardware-eis | Risiko bij uitval |
| --- | --- | --- | --- | --- |
| SLOG (`log`) | Alleen synchrone writes | Aanbevolen (mirror) | Enterprise NVMe met PLP en hoge DWPD | Verlies van laatste paar sec. niet-geflushte sync-writes bij dubbele uitval |
| L2ARC (`cache`) | Random reads buiten ARC | Nee (stripe/los) | Snelle NVMe; voldoende systeem-RAM | Geen dataverlies; valt terug op schijven |
| Special (`special`) | Metadata en kleine blokken | **Ja, verplicht** (min. zelfde redundantie als data-VDEV) | Enterprise SSD/NVMe mirror (2- of 3-weg) | **Volledig dataverlies van de hele pool** |

## Configuratie en commando's

Inspecteer eerst de huidige cache-effectiviteit, sync-instellingen en I/O per VDEV voordat je versnellings-VDEV's toevoegt:

```bash safe
zfs get sync,primarycache,secondarycache vm-pool
zpool iostat -v vm-pool 2 3
arcstat 1 3
```

Voeg een gespiegelde SLOG met PLP-NVMe's toe aan een bestaande pool voor synchrone NFS- of database-workloads:

```bash change admin
zpool add vm-pool log mirror \
  /dev/disk/by-id/nvme-INTEL_OPTANE_01 \
  /dev/disk/by-id/nvme-INTEL_OPTANE_02
```

Voeg een gespiegelde Special VDEV toe en laat kleine blokken tot 32 KiB op de Special VDEV landen voor een specifieke dataset:

```bash change admin
zpool add archive-pool special mirror \
  /dev/disk/by-id/nvme-ENT_SSD_01 \
  /dev/disk/by-id/nvme-ENT_SSD_02
zfs set special_small_blocks=32K archive-pool/vm-metadata
```

## Voorbeeld

Uitvoer van `zpool iostat -v vm-pool` waarop zichtbaar is dat synchrone schrijfbewerkingen via de gespiegelde `logs` VDEV lopen:

```text output
                              capacity     operations     bandwidth
pool                        alloc   free   read  write   read  write
--------------------------  -----  -----  -----  -----  -----  -----
vm-pool                     1.42T  2.21T     42    380  1.80M  28.4M
  mirror-0                   728G  1.10T     21    190   912K  14.2M
    scsi-35000c500a000001       -      -     10     95   456K  7.10M
    scsi-35000c500a000002       -      -     11     95   456K  7.10M
  mirror-1                   726G  1.11T     21    190   892K  14.2M
    scsi-35000c500a000003       -      -     10     95   446K  7.10M
    scsi-35000c500a000004       -      -     11     95   446K  7.10M
logs                            -      -      -      -      -      -
  mirror-2                  4.12M  57.9G      0    620      0  26.1M
    nvme-INTEL_OPTANE_01        -      -      0    310      0  13.0M
    nvme-INTEL_OPTANE_02        -      -      0    310      0  13.0M
--------------------------  -----  -----  -----  -----  -----  -----
```

## Veelvoorkomende fouten

- **Consumenten-SSD als SLOG gebruiken**: Schijven zonder *Power Loss Protection* (PLP) hebben extreem hoge `fsync`-latency en slijten binnen maanden op door constante ZIL-writes. Dit maakt de pool vaak trager dan zonder SLOG.
- **L2ARC toevoegen op een host met weinig RAM**: Voordat je L2ARC overweegt, breid je eerst het fysieke RAM uit voor een grotere ARC. Controleer met `arcstat` of de ARC hit-ratio daadwerkelijk onder de 85-90% zakt.
- **Special VDEV op één losse SSD plaatsen**: Omdat een Special VDEV essentiële pool-metadata bevat, leidt een enkele schijfuitval tot een onherstelbare pool. Spiegel een Special VDEV altijd met minimaal twee (of bij RAIDZ2 drie) enterprise-SSD's.
- **SLOG verwachten voor asynchrone kopieeracties**: SMB-kopieën of asynchrone back-ups gebruiken de SLOG niet; merk je geen snelheidswinst, controleer dan of de workload überhaupt synchrone writes uitvoert.

## Controle achteraf

- Verifieer met `zpool status` dat de `logs`, `cache` of `special` VDEV's `ONLINE` zijn en correct gespiegeld staan.
- Controleer met `zpool iostat -v 2` onder belasting of de SLOG daadwerkelijk write-operaties verwerkt en de latency laag blijft.
- Bevestig met `zfs get special_small_blocks` dat de drempelwaarde past bij de beschikbare capaciteit van de Special VDEV (houd deze ruim onder 75% bezetting).

---
id: virt-storage-zfs-scrub-smart-monitoring
title: ZFS-data-integriteit bewaken met periodieke zpool scrub, zpool status en SMART-controles
category: virtualisatie
subcategory: Opslag
description: Voorkom stille datacorruptie en onverwachte schijfuitval in ZFS-opslag door periodieke scrubs, ZED-meldingen en SMART-zelftests te automatiseren.
kind: procedure
platform: Linux / OpenZFS
difficulty: beginner
tech: [OpenZFS, smartmontools, Linux]
tags: [zfs, scrub, smartctl, zed, bitrot, checksum, monitoring, data-integriteit, schijfuitval]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-storage-zfs-pool-vdev-ontwerp, virt-storage-raid-rebuild-ure-risico, virtualisatie-zfs-raidz-snapshots-send-receive-basis]
status: practice
errorcodes: []
source: OpenZFS Documentation | https://openzfs.github.io/openzfs-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Stille datacorruptie (*bit rot*), latente sectorfouten en vroegtijdige schijfslijtage detecteren voordat een tweede schijf uitvalt. Met periodieke `zpool scrub`, `smartd` en de ZFS Event Daemon (`zed`) herstelt ZFS corrupte blokken automatisch en ontvang je direct waarschuwingen.

## Architectuur en kernbegrippen

ZFS bewaart voor elk datablok een cryptografische checksum in het bovenliggende metadatablok. Bij normaal lezen worden alleen gelezen blokken gecontroleerd. Koude data die maanden niet wordt aangesproken kan echter ongemerkt degraderen. Een **scrub** leest alle actieve data in de pool sequentieel uit, verifieert elke checksum en repareert afwijkende blokken direct vanuit een gezonde kopie (mirror of pariteit).

Daarnaast biedt **SMART** (*Self-Monitoring, Analysis and Reporting Technology*) inzicht in fysieke schijfindicatoren nog voordat ZFS lees- of schrijffouten registreert.

| Controlemiddel | Frequentie (richtlijn) | Wat wordt gecontroleerd | Automatisch herstel |
| --- | --- | --- | --- |
| `zpool scrub` | 1× per maand (SSD/HDD) of 2× per maand (HDD) | Alle ZFS-datablokken en checksums in de pool | Ja, bij mirror of RAIDZ |
| `smartctl -t short` | Dagelijks of wekelijks | Elektronica, mechaniek en kleine leesproef (2 min) | Nee (preventieve signalering) |
| `smartctl -t long` | 1× per maand (niet tegelijk met scrub) | Volledige oppervlaktescan van de fysieke schijf | Nee (markeert slechte sectoren) |
| `zfs-zed` | Continu (event-driven) | Pool-events, checksum-fouten, resilver, scrub-finish | Stuurt e-mail/syslog-alert |

Let bij SMART-attributen op HDD's vooral op `Reallocated_Sector_Ct`, `Current_Pending_Sector` en `Offline_Uncorrectable` (elke waarde boven 0 vereist aandacht). Bij NVMe-SSD's controleer je `Media and Data Integrity Errors`, `Percentage Used` en `Available Spare`.

## Stappenplan

Controleer eerst de huidige poolstatus, eventuele geplande scrub-timers en de SMART-gezondheid van schijven:

```bash safe
zpool status -v
systemctl list-timers '*scrub*'
smartctl -H /dev/sda
smartctl -A /dev/sda
```

Start handmatig een scrub op `vm-pool` en voer een korte SMART-zelftest uit:

```bash change admin
zpool scrub vm-pool
smartctl -t short /dev/sda
```

Configureer de ZFS Event Daemon (`zed`) zodat fouten en afgeronde scrubs per e-mail worden gemeld in `/etc/zfs/zed.d/zed.rc`:

```ini
ZED_EMAIL_ADDR="beheer@example.local"
ZED_EMAIL_PROG="mail"
ZED_NOTIFY_VERBOSE=1
ZED_NOTIFY_INTERVAL_SECS=3600
```

Herstart daarna `zfs-zed` en activeer de maandelijkse systemd-timer (op Debian/Proxmox vaak standaard aanwezig via `zfsutils-linux`):

```bash change admin
systemctl enable --now zfs-zed.service
systemctl enable --now smartmontools.service
```

## Voorbeeld

Uitvoer van `zpool status vm-pool` na een succesvol afgeronde scrub zonder fouten:

```text output
  pool: vm-pool
 state: ONLINE
  scan: scrub repaired 0B in 00:42:18 with 0 errors on Sun Dec  6 00:42:18 2026
config:

        NAME                        STATE     READ WRITE CKSUM
        vm-pool                     ONLINE       0     0     0
          mirror-0                  ONLINE       0     0     0
            scsi-35000c500a000001   ONLINE       0     0     0
            scsi-35000c500a000002   ONLINE       0     0     0

errors: No known data errors
```

## Veelvoorkomende fouten

- **Scrub en SMART Long Test tegelijk plannen**: Beide scans belasten de volledige schijfbandbreedte. Plan ze op verschillende weken of tijdstippen zodat VM-prestaties niet inzakken.
- **Alleen op `zpool status` vertrouwen zonder alerting**: Zonder `zed` of externe monitoring (zoals Prometheus/Zabbix) merk je een `DEGRADED` pool vaak pas op nadat ook de tweede schijf uitvalt.
- **Checksum-fouten negeren als `READ` en `WRITE` op 0 staan**: Oplopende `CKSUM`-tellers wijzen op defecte SATA/SAS-kabels, backplane-problemen, niet-ECC RAM-fouten of een stervende schijf.
- **ZFS-fouttellers blind resetten met `zpool clear`**: `zpool clear` wist de tellers maar lost het hardwareprobleem niet op. Onderzoek eerst de oorzaak met `smartctl -a` en `dmesg`.

## Controle achteraf

- `zpool status -x` geeft `all pools are healthy` terug.
- `smartctl -l selftest /dev/sda` toont `Completed without error` voor recente tests.
- `systemctl is-active zfs-zed.service` en `systemctl is-active smartmontools.service` geven beide `active` terug.

---
id: virt-storage-nfs-vs-iscsi-hypervisor
title: NFS versus iSCSI als gedeelde hypervisor-opslag vergelijken op locking, prestaties en beheer
category: virtualisatie
subcategory: Opslag
description: Maak een onderbouwde keuze tussen NFS en iSCSI voor VMware vSphere, Proxmox VE of Hyper-V op basis van protocol, locking en beheerlast.
kind: reference
platform: VMware vSphere / Proxmox VE
difficulty: gemiddeld
tech: [NFS, iSCSI, VMware vSphere, Proxmox VE]
tags: [nfs, iscsi, shared-storage, datastore, locking, multipath, vmfs, lvm, hypervisor, opslag]
wp: [B1-K2-W1, P2-K1-W1]
related: [iscsi-nas-san-concepten, virt-storage-iscsi-multipath-linux-dm, virt-storage-truenas-iscsi-nfs-virtualisatie, virtualisatie-thin-thick-provisioning-opslag]
status: practice
errorcodes: []
source: VMware vSphere Storage Guide | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gefundeerde architectuurkeuze maken tussen **NFS** (file-level storage) en **iSCSI** (block-level storage) als gedeelde opslag voor een virtualisatiecluster. Beide protocollen werken over standaard Ethernet/IP-netwerken, maar verschillen fundamenteel in bestandssysteembeheer, locking, multipath en snapshot-mogelijkheden.

## Architectuur en kernbegrippen

Bij **NFS** beheert de opslagserver (NAS) het bestandssysteem (bijvoorbeeld ZFS of XFS) en exporteert mappen. De hypervisor plaatst VM-schijven als bestanden (`.vmdk`, `.qcow2` of `.raw`) in die map. Hierdoor profiteer je direct van NAS-functies zoals compressie, thin provisioning en per-VM zichtbaarheid op bestandsniveau.

Bij **iSCSI** levert de opslagserver een ruw blokapparaat (LUN) over TCP/IP. De hypervisor formatteert deze LUN met een geclusterd bestandssysteem (zoals VMFS op ESXi of CSV op Hyper-V) of LVM op Proxmox VE. De hypervisor regelt zelf de bloktoewijzing en locking via SCSI-reserveringen of VAAI ATS (*Atomic Test and Set*).

| Eigenschap | NFS (v3 / v4.1) | iSCSI (Block LUN) |
| --- | --- | --- |
| Opslagniveau | File-level (NAS beheert filesystem) | Block-level (hypervisor beheert VMFS/LVM/CSV) |
| Locking-mechanisme | NLM/lock-files (NFSv3) of ingebouwde state (NFSv4.1) | SCSI-3 Persistent Reservations / VAAI ATS |
| Multipathing | NFSv4.1 session trunking (of LACP/VLANs) | Native MPIO / Linux `multipathd` (actief-actief/actief-passief) |
| Thin provisioning & snapshots | Direct via bestandssysteem (`qcow2`/sparse) | Afhankelijk van hypervisor (VMFS ondersteunt thin/snapshots; Proxmox LVM-over-iSCSI niet zonder extra laag) |
| Hyper-V ondersteuning | Niet ondersteund voor productie-VM's (gebruik SMB 3.0) | Volledig ondersteund (met MPIO en CSV) |
| Beheercomplexiteit | Laag (één export, eenvoudig uitbreidbaar) | Gemiddeld (IQN's, LUN-masking, MPIO, aparte subnetten) |

Let op voor **Proxmox VE**: standaard LVM bovenop een gedeelde iSCSI-LUN ondersteunt geen snapshots en geen thin provisioning in een cluster. Wil je in Proxmox VE snapshots op gedeelde NAS-opslag, dan is NFS (met `qcow2`) of Ceph vaak praktischer dan kale iSCSI + LVM.

## Configuratie en commando's

Controleer op een Linux/Proxmox-host eerst de beschikbare NFS-exports en actieve iSCSI-sessies:

```bash safe
showmount -e 10.10.20.10
nfsstat -m
iscsiadm -m session -P 3
```

Voeg op Proxmox VE een NFSv4.1-datastore toe voor VM-schijven en ISO's:

```bash change admin
pvesm add nfs nas-vms \
  --server 10.10.20.10 \
  --export /mnt/tank/vms \
  --content images,iso \
  --options vers=4.1
```

Controleer op VMware ESXi via SSH de gemounte NFS- en iSCSI-verbindingen:

```bash safe
esxcli storage nfs list
esxcli storage nfs41 list
esxcli iscsi session list
```

## Voorbeeld

Uitvoer van `nfsstat -m` op een Proxmox-node met een actieve NFSv4.1-datastore over een dedicated storage-VLAN:

```text output
/mnt/pve/nas-vms from 10.10.20.10:/mnt/tank/vms
 Flags: rw,relatime,vers=4.1,rsize=1048576,wsize=1048576,namlen=255,hard,proto=tcp,timeo=600,retrans=2,sec=sys,clientaddr=10.10.20.21,local_lock=none,addr=10.10.20.10
```

## Veelvoorkomende fouten

- **NFS mounten met `soft` in plaats van `hard`**: Een `soft`-mount geeft bij korte netwerkstoringen direct I/O-fouten terug aan de VM, wat leidt tot corrupte guest-bestandssystemen. Gebruik voor hypervisors altijd `hard`.
- **NFSv3 en NFSv4.1 door elkaar mounten op dezelfde export**: Verschillende locking-mechanismen tussen v3 en v4.1 kunnen leiden tot corrupte VM-schijven wanneer meerdere hosts dezelfde export benaderen.
- **LACP gebruiken voor iSCSI in plaats van MPIO**: Voor iSCSI biedt MPIO over twee gescheiden IP-subnetten snellere failover en betere padspreiding dan LACP-bonding.
- **Synchrone writes uitschakelen (`sync=disabled`) op een ZFS NFS-server**: Dit verhoogt de snelheid kunstmatig, maar veroorzaakt bij stroomuitval van de NAS directe VM-corruptie. Gebruik liever een PLP-SLOG.

## Controle achteraf

- Controleer met `pvesm status` of `esxcli storage filesystem list` dat de gedeelde datastore op **alle** clusternodes dezelfde capaciteit en status `active` toont.
- Test een live-migratie (vMotion of Proxmox live migrate) van een test-VM tussen twee hosts om te verifiëren dat locking en gedeelde toegang foutloos werken.
- Verifieer met `ping -M do -s 8972 10.10.20.10` (indien Jumbo Frames MTU 9000 zijn geconfigureerd) of het opslagpad geen fragmentatie kent.

---
id: virt-storage-iscsi-multipath-linux-dm
title: Linux multipathd (Device Mapper Multipath) en open-iscsi configureren voor redundante SAN-paden
category: virtualisatie
subcategory: Opslag
description: Configureer redundante iSCSI-opslagpaden op Linux en Proxmox VE met open-iscsi en Device Mapper Multipath (multipathd) voor failover en load balancing.
kind: procedure
platform: Linux / KVM
difficulty: gevorderd
tech: [Linux, open-iscsi, multipathd, Proxmox VE]
tags: [iscsi, multipath, multipathd, open-iscsi, san, wwid, failover, mpio, storage-network, linux]
wp: [B1-K2-W1, P2-K1-W2]
related: [iscsi-nas-san-concepten, virt-storage-nfs-vs-iscsi-hypervisor, virt-storage-truenas-iscsi-nfs-virtualisatie, virtualisatie-nvme-over-fabrics-san-concept]
status: practice
errorcodes: []
source: Red Hat Enterprise Linux Storage Administration Guide | https://docs.redhat.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Linux-hypervisor (zoals Proxmox VE of KVM) via twee fysiek gescheiden opslagpaden verbinden met een iSCSI-SAN. Met `open-iscsi` en `multipathd` bundel je dubbele `/dev/sdX`-apparaten tot één redundant `/dev/mapper/`-apparaat, zodat een defecte switch, kabel of SAN-controller geen VM-downtime veroorzaakt.

## Architectuur en kernbegrippen

Zonder multipath ziet Linux dezelfde SAN-LUN via twee netwerkpaden als twee losse schijven (bijvoorbeeld `/dev/sdb` en `/dev/sdc`). Mount je één van die apparaten rechtstreeks, dan valt de opslag weg zodra dat pad onderbroken raakt. **Device Mapper Multipath** (`multipathd`) herkent dat beide schijven dezelfde unieke *World Wide Identifier* (`WWID`) hebben en presenteert één virtueel blokapparaat in `/dev/mapper/`.

| Component / Parameter | Functie | Aanbevolen waarde voor SAN |
| --- | --- | --- |
| `open-iscsi` (`iscsiadm`) | Beheert iSCSI-discovery, logins en sessies | Twee gescheiden storage-subnetten (bijv. VLAN 20 en 21) |
| `WWID` | Wereldwijd uniek ID van een LUN | Opvragen met `/lib/udev/scsi_id --whitelisted` |
| `path_grouping_policy` | Hoe paden worden gegroepeerd | `group_by_prio` (ALUA) of `multibus` (actief-actief) |
| `path_checker` | Controleert of een pad nog bereikbaar is | `tur` (*Test Unit Ready*) |
| `no_path_retry` | Gedrag als alle paden tijdelijk wegvallen | `fail` (of beperkt aantal retries zoals `5`) om hangende I/O te sturen |
| `node.session.timeo.replacement_timeout` | iSCSI-timeout voordat pad als dood wordt gemeld | `15` seconden (lager dan standaard 120s voor snelle failover) |

## Stappenplan

Installeer de benodigde pakketten op de Linux-host en controleer de eigen InitiatorName in `/etc/iscsi/initiatorname.iscsi`:

```bash change admin
apt update
apt install -y open-iscsi multipath-tools
cat /etc/iscsi/initiatorname.iscsi
```

Voer iSCSI-discovery uit op beide SAN-portals (twee gescheiden subnetten), log in en zet automatisch inloggen bij opstarten aan:

```bash change admin
iscsiadm -m discovery -t sendtargets -p 10.10.20.10:3260
iscsiadm -m discovery -t sendtargets -p 10.10.21.10:3260
iscsiadm -m node --login
iscsiadm -m node -o update -n node.startup -v automatic
```

Vraag de unieke `WWID` van de gevonden LUN op (vervang `/dev/sdb` door het gevonden iSCSI-apparaat):

```bash safe
lsblk -S
/lib/udev/scsi_id --whitelisted --device=/dev/sdb
```

Configureer `/etc/multipath.conf` met de opgehaalde WWID en sluit lokale systeemschijven uit via `blacklist`:

```ini
defaults {
    polling_interval        2
    path_selector           "round-robin 0"
    path_grouping_policy    group_by_prio
    prio                    alua
    path_checker            tur
    failback                immediate
    no_path_retry           5
    user_friendly_names     yes
    find_multipaths         yes
}

blacklist {
    devnode "^(ram|raw|loop|fd|md|dm-|sr|scd|st|nvme)[0-9]*"
    devnode "^sda$"
}

multipaths {
    multipath {
        wwid    36001405a1b2c3d4e5f6000000000001
        alias   san_vm_lun01
    }
}
```

Activeer `multipathd` en controleer de opgebouwde topologie:

```bash change admin
systemctl enable --now multipathd
multipath -r
```

## Voorbeeld

Uitvoer van `multipath -ll` op een host met één LUN bereikbaar via twee actieve paden (`sdb` en `sdc`):

```text output
san_vm_lun01 (36001405a1b2c3d4e5f6000000000001) dm-3 LIO-ORG,LUN01
size=2.0T features='1 queue_if_no_path' hwhandler='1 alua' wp=rw
|-+- policy='round-robin 0' prio=50 status=active
| `- 7:0:0:0 sdb 8:16 active ready running
`-+- policy='round-robin 0' prio=10 status=enabled
  `- 8:0:0:0 sdc 8:32 active ready running
```

## Veelvoorkomende fouten

- **LVM of bestandssysteem op `/dev/sdb` aanmaken in plaats van `/dev/mapper/san_vm_lun01`**: Hiermee omzeil je multipath volledig. Gebruik altijd `/dev/mapper/<alias>` en stel in `/etc/lvm/lvm.conf` een `global_filter` in die losse `sd*`-paden blokkeert.
- **Lokale opstartschijf niet op de blacklist zetten**: Zonder blacklist kan `multipathd` de lokale OS-schijf claimen, wat tot opstart- of mountproblemen leidt.
- **Beide iSCSI-portals in hetzelfde subnet plaatsen**: Linux routeert al het verkeer naar hetzelfde subnet standaard via één NIC, waardoor het tweede fysieke pad ongebruikt blijft. Gebruik twee aparte subnetten/VLAN's of expliciete iSCSI-interfacebindings (`iscsiadm -m iface`).
- **Standaard `replacement_timeout` van 120 seconden laten staan**: Bij paduitval wacht iSCSI anders twee minuten voordat de fout naar `multipathd` wordt doorgestuurd, waardoor VM's intussen vastlopen.

## Controle achteraf

- `multipath -ll` toont voor elke LUN minimaal twee paden met status `active ready running`.
- `iscsiadm -m session` toont actieve sessies naar beide SAN-portals (`10.10.20.10` en `10.10.21.10`).
- Simuleer een paduitval (bijvoorbeeld één storage-poort tijdelijk down halen) en controleer of `multipath -ll` één pad op `failed faulty` zet terwijl I/O op `/dev/mapper/san_vm_lun01` zonder onderbreking doorloopt.

---
id: virt-storage-ceph-pg-autoscaler-crush-rules
title: Ceph CRUSH-regels (SSD vs HDD pools) en PG-autoscaler beheren in een HCI-cluster
category: virtualisatie
subcategory: Opslag
description: Scheid SSD- en HDD-workloads in Ceph via CRUSH device classes en stem de PG-autoscaler af voor stabiele prestaties in een hyperconverged cluster.
kind: procedure
platform: Proxmox VE 8 / Ceph
difficulty: gevorderd
tech: [Ceph, Proxmox VE, Linux]
tags: [ceph, crush-rule, device-class, pg-autoscaler, placement-groups, ssd, hdd, hci, pool]
wp: [B1-K2-W1, P2-K1-W2]
related: [virtualisatie-proxmox-ceph-hyperconverged-basisconcept, virt-storage-ceph-osd-vervangen-herstel, virtualisatie-storage-iops-latency-vm-traag-diagnosepad]
status: practice
errorcodes: []
source: Ceph Documentation | https://docs.ceph.com/en/latest/rados/operations/crush-map/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat snelle VM-opslag op SSD's of NVMe's wordt vertraagd door langzame HDD's in hetzelfde Ceph-cluster, en zorgen dat elke Ceph-pool het juiste aantal *Placement Groups* (PG's) krijgt via de PG-autoscaler.

## Architectuur en kernbegrippen

Standaard gebruikt elke nieuwe Ceph-pool de `replicated_rule`, die data verdeelt over **alle** OSD's in het cluster ongeacht schijftype. Meng je NVMe/SSD en HDD in één cluster, dan moet je pools koppelen aan eigen **CRUSH-regels** op basis van *device classes* (`nvme`, `ssd`, `hdd`). Ceph detecteert het schijftype meestal automatisch bij het aanmaken van de OSD.

Elke pool wordt opgedeeld in **Placement Groups (PG's)** om objecten gelijkmatig over OSD's te verdelen. Te weinig PG's veroorzaken scheve schijfbelasting en trage recovery; te veel PG's vreten RAM en CPU op de OSD's. De **PG-autoscaler** berekent automatisch het optimale aantal PG's op basis van daadwerkelijk gebruik of een opgegeven `target_size_ratio`.

| Parameter / Begrip | Functie | Richtlijn in productie |
| --- | --- | --- |
| `device class` | Labelt OSD als `hdd`, `ssd` of `nvme` | Controleer met `ceph osd crush class ls` |
| `crush_rule` | Bepaalt op welke hosts en device class replica's landen | Aparte regel per schijftype, failure domain `host` |
| `pg_autoscale_mode` | Modus van autoscaler (`on`, `warn`, `off`) | `on` voor regulier beheer; `warn` bij strikt wijzigingsbeheer |
| `target_size_ratio` | Verwacht aandeel van de pool in de totale clusterruimte | Geef vooraf op (bijv. `0.7` voor primaire VM-pool) |
| `pg_num_min` | Ondergrens voor het aantal PG's van een pool | Minimaal `32` of `64` voor actieve VM-pools |

## Configuratie en commando's

Inspecteer eerst de huidige OSD-boom met device classes, bestaande CRUSH-regels en de PG-autoscaler status:

```bash safe
ceph osd tree
ceph osd crush rule ls
ceph osd pool autoscale-status
```

Maak twee gescheiden CRUSH-regels aan voor SSD- en HDD-pools met `host` als failure domain (zodat replica's nooit op dezelfde server landen):

```bash change admin
ceph osd crush rule create-replicated replicated_ssd default host ssd
ceph osd crush rule create-replicated replicated_hdd default host hdd
```

Koppel een bestaande VM-pool aan de SSD-regel en configureer de PG-autoscaler met een realistische `target_size_ratio` om onnodige PG-splitsingen tijdens de groei te voorkomen:

```bash change admin
ceph osd pool set vm-ssd-pool crush_rule replicated_ssd
ceph osd pool set vm-ssd-pool pg_autoscale_mode on
ceph osd pool set vm-ssd-pool target_size_ratio 0.7
ceph osd pool set vm-ssd-pool pg_num_min 32
```

Herclassificeer een OSD handmatig als Ceph een NVMe- of SAS-SSD verkeerd heeft gelabeld:

```bash change admin
ceph osd crush rm-device-class osd.4
ceph osd crush set-device-class ssd osd.4
```

## Voorbeeld

Uitvoer van `ceph osd pool autoscale-status` op een cluster met een SSD VM-pool en een HDD archiefpool:

```text output
POOL          SIZE  TARGET SIZE  RATE  RAW CAPACITY   RATIO  TARGET RATIO  EFFECTIVE RATIO  BIAS  PG_NUM  NEW PG_NUM  AUTOSCALE  PROFILE
.mgr         576 KiB                3.0        5400G  0.0000                                  1.0       1              on         scale-up
vm-ssd-pool   420G                  3.0        5400G  0.2333        0.7000           0.7000   1.0     128              on         scale-up
backup-hdd    1.8T                  3.0       18000G  0.3000        0.8000           0.8000   1.0     128              on         scale-up
```

## Veelvoorkomende fouten

- **CRUSH-regel wijzigen op een volle pool tijdens kantooruren**: Het verplaatsen van een pool van `replicated_rule` naar `replicated_ssd` triggert direct grootschalige data-migratie (backfill). Voer dit uit buiten piekuren of zet eerst `osd_max_backfills` conservatief.
- **Geen `target_size_ratio` instellen bij een nieuwe pool**: Een lege pool start vaak met weinig PG's en gaat precies tijdens een grote VM-import splitsen, wat extra herverdelingsbelasting veroorzaakt.
- **Te weinig OSD's in een device class**: Voor `size=3` met failure domain `host` moeten er minimaal 3 verschillende hosts OSD's van die specifieke device class (`ssd` of `hdd`) hebben; anders blijven PG's eeuwig `undersized`.
- **De autoscaler op `off` zetten zonder handmatige herberekening**: Wanneer je het cluster uitbreidt met nieuwe schijven, blijft het PG-aantal dan te laag en ontstaat scheve opslagverdeling.

## Controle achteraf

- Verifieer met `ceph osd pool get vm-ssd-pool crush_rule` dat de juiste CRUSH-regel actief is.
- Controleer met `ceph -s` dat alle PG's na eventuele herverdeling terugkeren naar `active+clean`.
- Bevestig met `ceph osd pool autoscale-status` dat `NEW PG_NUM` leeg is (geen openstaande schaalacties meer).

---
id: virt-storage-ceph-osd-vervangen-herstel
title: Een defecte Ceph OSD veilig uit het cluster halen, vervangen en herbalanceren bewaken
category: virtualisatie
subcategory: Opslag
description: Volg een veilige stap-voor-stap procedure om een defecte Ceph OSD te verwijderen, de schijf te vervangen en de cluster-recovery te bewaken.
kind: procedure
platform: Proxmox VE 8 / Ceph
difficulty: gemiddeld
tech: [Ceph, Proxmox VE, Linux]
tags: [ceph, osd, recovery, backfill, degraded, schijfvervanging, noout, storage-beheer, hci]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-proxmox-ceph-hyperconverged-basisconcept, virt-storage-ceph-pg-autoscaler-crush-rules, virt-storage-zfs-scrub-smart-monitoring]
status: practice
errorcodes: []
source: Ceph Documentation | https://docs.ceph.com/en/latest/rados/operations/add-or-rm-osds/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een defecte of stervende fysieke schijf (OSD) in een Ceph-cluster gecontroleerd verwijderen en vervangen zonder dataverlies of onnodige verstoring van draaiende VM's.

## Architectuur en kernbegrippen

In Ceph heeft elke OSD twee onafhankelijke toestanden: **up/down** (draait de daemon en is de schijf bereikbaar?) en **in/out** (hoort de OSD nog bij de actieve data-verdeling in de CRUSH-map?).

Wanneer een schijf defect raakt, gaat de OSD eerst `down`. Na standaard 10 minuten (`mon_osd_down_out_interval`) markeert Ceph de OSD automatisch `out` en start **recovery/backfill** om de ontbrekende replica's op de overgebleven OSD's te herstellen. Als je de schijf binnen enkele minuten fysiek kunt vervangen, kun je tijdelijk `noout` zetten zodat Ceph niet onnodig dubbel data verplaatst; bij een permanent defecte schijf verwijder je de OSD juist netjes met `out` en `purge`.

| Fase | Status van OSD | Actie door Ceph / Beheerder |
| --- | --- | --- |
| 1. Signalering | `down` / `in` of SMART-fout | Inspecteer met `ceph health detail` en `ceph osd tree` |
| 2. Uit cluster halen | `down` / `out` | Data wordt gerepliceerd naar overige gezonde OSD's |
| 3. Opschonen (`purge`) | Verwijderd uit CRUSH & auth | OSD-ID en keys worden vrijgegeven |
| 4. Vervangen & aanmaken | Nieuwe OSD `up` / `in` | Schijf wissen (`zap`), nieuwe OSD maken, backfill bewaken |

## Stappenplan

Identificeer eerst exact welke OSD defect is, op welke host deze draait en welk fysiek blokapparaat erbij hoort:

```bash safe
ceph health detail
ceph osd tree
ceph-volume lvm list 3
```

Haal `osd.3` uit het cluster, stop de daemon op de betreffende node en verwijder de OSD-administratie schoon met `purge`:

```bash change admin
ceph osd out osd.3
systemctl stop ceph-osd@3
ceph osd purge 3 --yes-i-really-mean-it
```

Vervang nu de fysieke schijf (of controleer het apparaatpad van de nieuwe schijf met `lsblk`). Wis eventuele oude partitietabellen op de vervangende schijf `/dev/sdd` en maak een nieuwe OSD aan (op Proxmox VE via `pveceph`, op standaard Ceph via `ceph-volume`):

```bash change admin
ceph-volume lvm zap /dev/sdd --destroy
pveceph osd create /dev/sdd
```

Bewaak de voortgang van recovery en backfill tot alle PG's weer volledig gezond zijn:

```bash safe
ceph -s
ceph pg stat
```

## Voorbeeld

Uitvoer van `ceph -s` tijdens het herstellen (backfilling) nadat een vervangende OSD is toegevoegd:

```text output
  cluster:
    id:     7f3a1c9e-4b21-4d88-9c12-8a55e2c01f4a
    health: HEALTH_WARN
            Degraded data redundancy: 1420/55260 objects degraded (2.570%), 8 pgs degraded

  services:
    mon: 3 daemons, quorum pve01,pve02,pve03 (age 28d)
    mgr: pve01(active, since 28d), standbys: pve02, pve03
    osd: 6 osds: 6 up (since 4m), 6 in (since 4m); 8 remapped pgs

  data:
    pools:   2 pools, 129 pgs
    objects: 18.42k objects, 71 GiB
    usage:   214 GiB used, 5.2 TiB / 5.4 TiB avail
    pgs:     121 active+clean
             6 active+remapped+backfilling
             2 active+recovery_wait+degraded

  io:
    client:   3.8 MiB/s rd, 9.4 MiB/s wr, 110 op/s rd, 240 op/s wr
    recovery: 185 MiB/s, 48 objects/s
```

## Veelvoorkomende fouten

- **De verkeerde fysieke schijf trekken**: Controleer altijd het serienummer via `smartctl -i /dev/sdd` of laat het schijf-LED knipperen met `ledctl locate=/dev/sdd` voordat je een schijf uit de bay trekt.
- **Vlag `noout` vergeten uit te zetten**: Heb je tijdens onderhoud `ceph osd set noout` gebruikt, vergeet dan nooit `ceph osd unset noout`. Blijft `noout` actief, dan herstelt Ceph toekomstige schijfuitval niet automatisch.
- **Twee OSD's tegelijk vervangen in een klein cluster**: Wacht altijd tot `ceph -s` weer `HEALTH_OK` en 100% `active+clean` meldt voordat je een volgende schijf vervangt.
- **Een nieuwe schijf toevoegen zonder voldoende vrije capaciteit op de overige OSD's**: Zorg dat je cluster altijd onder 75% bezettingsgraad blijft zodat een uitgevallen schijf opgevangen kan worden zonder `nearfull` of `full` blokkades.

## Controle achteraf

- `ceph health detail` meldt `HEALTH_OK`.
- `ceph osd tree` toont de nieuwe OSD op de juiste host met status `up` en gewicht gelijk aan de andere schijven van hetzelfde formaat.
- Alle PG's in `ceph pg stat` staan op `active+clean` zonder `degraded`, `undersized` of `misplaced` objecten.

---
id: virt-storage-truenas-iscsi-nfs-virtualisatie
title: TrueNAS SCALE/CORE inrichten als gedeelde iSCSI- of NFS-datastore voor Proxmox, ESXi en Hyper-V
category: virtualisatie
subcategory: Opslag
description: Richt TrueNAS optimaal in als gedeelde virtualisatie-opslag met de juiste ZFS-blokgroottes, sync-instellingen en iSCSI- of NFS-configuratie.
kind: procedure
platform: TrueNAS SCALE / CORE
difficulty: gemiddeld
tech: [TrueNAS, OpenZFS, iSCSI, NFS]
tags: [truenas, zfs, zvol, dataset, iscsi, nfs, datastore, volblocksize, recordsize, virtualisatie]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-storage-zfs-pool-vdev-ontwerp, virt-storage-nfs-vs-iscsi-hypervisor, virt-storage-zfs-slog-l2arc-special-vdev, virt-storage-iscsi-multipath-linux-dm]
status: practice
errorcodes: []
source: TrueNAS Documentation Hub | https://www.truenas.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een TrueNAS SCALE- of CORE-server zodanig configureren dat deze stabiele, veilige en snelle gedeelde opslag levert aan Proxmox VE, VMware ESXi of Microsoft Hyper-V via NFS of iSCSI.

## Architectuur en kernbegrippen

TrueNAS bouwt volledig op OpenZFS. De keuze tussen een **ZFS Dataset** (voor NFS) en een **ZVOL** (voor iSCSI) vereist specifieke ZFS-parameters om *write amplification* en ruimteverlies te voorkomen:

- Voor **NFS** maak je een dataset aan. De `recordsize` bepaalt de maximale blokgrootte van bestanden (voor VM-images zoals `.qcow2` of `.vmdk` is `64K` of `128K` gebruikelijk; voor pure database-VM's vaak `16K`).
- Voor **iSCSI** maak je een ZVOL aan. De `volblocksize` staat vast bij creatie (`16K` is een sterke standaard voor VMFS/NTFS/ext4-VM's op mirrors). Houd een pool met iSCSI ZVOL's bij voorkeur onder de **50% tot 70%** bezetting om fragmentatie en trage writes te voorkomen.

| Hypervisor | Voorkeursprotocol op TrueNAS | ZFS-object | Aanbevolen blokgrootte | Aandachtspunt |
| --- | --- | --- | --- | --- |
| Proxmox VE | NFSv4.1 (of iSCSI met ZFS-over-iSCSI) | Dataset | `recordsize=64K` | `qcow2` geeft snapshots en thin provisioning |
| VMware ESXi | iSCSI (VMFS) of NFSv3/v4.1 | ZVOL of Dataset | `volblocksize=16K` / `recordsize=64K` | Gebruik PLP-SLOG voor ESXi sync-writes |
| Microsoft Hyper-V | iSCSI (CSV) of SMB 3.0 | ZVOL | `volblocksize=16K` | Configureer MPIO op Windows Server |

## Stappenplan

Maak op TrueNAS (via de Web UI onder *Datasets* of via CLI voor verificatie/automatisering) een geoptimaliseerde NFS-dataset aan voor VM-schijven:

```bash change admin
zfs create -o compression=lz4 -o atime=off -o recordsize=64K -o sync=standard tank/nfs-vms
```

Of maak een ZVOL van 2 TiB aan voor een iSCSI-LUN (gebruik `-s` voor thin/sparse provisioning als je dat bewust monitort, of laat `-s` weg voor gegarandeerde reservering):

```bash change admin
zfs create -V 2T -o volblocksize=16K -o compression=lz4 -o sync=standard tank/iscsi-lun01
```

Controleer op TrueNAS via `midclt` (de TrueNAS middleware-CLI) of de NFS-shares en iSCSI-targets actief zijn:

```bash safe
midclt call sharing.nfs.query
midclt call iscsi.target.query
```

Koppel op Windows Server / Hyper-V een TrueNAS iSCSI-target via PowerShell (met MPIO geactiveerd):

```powershell change admin
New-IscsiTargetPortal -TargetPortalAddress 10.10.20.10
Get-IscsiTarget | Connect-IscsiTarget -IsPersistent $true -IsMultipathEnabled $true
```

## Voorbeeld

Uitvoer van `zfs list -o name,used,avail,volblocksize,recordsize,compression,sync tank/nfs-vms tank/iscsi-lun01` op TrueNAS:

```text output
NAME              USED  AVAIL  VOLBLOCK  RECSIZE  COMPRESS  SYNC
tank/nfs-vms      312G  4.18T         -      64K       lz4  standard
tank/iscsi-lun01  2.06T 4.18T       16K        -       lz4  standard
```

## Veelvoorkomende fouten

- **`sync=disabled` aanzetten om trage ESXi/NFS-writes op te lossen**: ESXi forceert synchrone writes op NFS. Het uitschakelen van `sync` negeert deze veiligheidseis; bij een crash of stroomstoring van TrueNAS zijn draaiende VM's direct corrupt. Voeg in plaats daarvan een gespiegelde PLP-SLOG toe.
- **iSCSI ZVOL's op een RAIDZ-pool met kleine `volblocksize` plaatsen**: ZVOL's op RAIDZ veroorzaken flinke padding-overhead (soms 30-50% extra ruimteverlies) en slechte random IOPS. Gebruik voor iSCSI VM-opslag bij voorkeur striped Mirrors.
- **Geen `Maproot User: root` (of juiste rechten) bij NFS-export voor ESXi/Proxmox**: Zonder `no_root_squash` (in TrueNAS: `Maproot User = root`) mag de hypervisor geen VM-schijfbestanden aanmaken of eigenaar wijzigen op de export.
- **Geen aparte opslag-NIC of VLAN gebruiken**: Opslagverkeer delen met regulier LAN-verkeer zorgt voor pieklatency tijdens back-ups of grote bestandsoverdrachten.

## Controle achteraf

- Controleer in TrueNAS onder *System -> Services* dat `NFS` en/of `iSCSI` op `Running` en `Start Automatically` staan.
- Verifieer met `zpool status` en `zpool list` dat de pool gezond is en onder de 70-80% capaciteit blijft.
- Maak een test-VM aan op de gekoppelde datastore, voer een kleine schrijftest uit en controleer de latency in TrueNAS Reporting (*Disk* en *ZFS*).

---
id: virt-storage-veeam-backup-proxy-transport
title: Veeam Backup & Replication transportmodi (Direct SAN, HotAdd, NBD) en Immutable Linux Repository
category: virtualisatie
subcategory: Opslag
description: Optimaliseer back-upsnelheid en ransomware-bestendigheid met de juiste Veeam transportmodus en een Linux Hardened Repository met XFS immutability.
kind: concept
platform: Veeam Backup & Replication / Linux
difficulty: gemiddeld
tech: [Veeam, Linux, XFS, VMware vSphere]
tags: [veeam, backup-proxy, direct-san, hotadd, nbd, immutable-repository, xfs, reflink, ransomware, backup]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-backup-application-aware-quiescing-vss, virt-storage-raid-rebuild-ure-risico, virt-storage-nfs-vs-iscsi-hypervisor]
status: practice
errorcodes: []
source: Veeam Backup & Replication User Guide | https://helpcenter.veeam.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De snelste en minst belastende datastroom kiezen voor VM-back-ups met Veeam Backup & Replication en back-upbestanden beschermen tegen ransomware via een **Hardened Linux Repository** met onveranderlijkheid (*immutability*).

## Architectuur en kernbegrippen

Een **Veeam Backup Proxy** leest VM-schijven uit vanaf de hypervisor of het SAN, comprimeert en dedupliceert de data en stuurt deze naar de **Backup Repository**. De gekozen **transportmodus** bepaalt via welk pad de data wordt gelezen:

| Transportmodus | Datapad | Vereiste proxy-plaatsing | Prestaties | Netwerkbelasting ESXi-mgmt |
| --- | --- | --- | --- | --- |
| Direct Storage Access (Direct SAN / Direct NFS) | Rechtstreeks vanaf SAN-LUN (read-only) of NFS-export | Fysieke server (of VM met directe toegang) op storage-netwerk | Hoogst | Geen |
| Virtual Appliance (HotAdd) | Koppelt VM-snapshot tijdelijk aan de proxy-VM via SCSI | VM op hetzelfde hypervisor-cluster en dezelfde datastores | Hoog | Laag (loopt via hypervisor storage-pad) |
| Network (NBD / NBDSSL) | Leest via ESXi management-interface (NFC, poort 902) | Overal op het IP-netwerk | Laagst (begrensd door mgmt-NIC) | Hoog |

Om back-ups tegen ransomware en gekaapte beheerdersaccounts te beschermen, gebruik je een **Hardened Linux Repository**. Deze gebruikt het **XFS**-bestandssysteem met `reflink=1` (Fast Clone voor snelle synthetische fulls zonder extra schijfruimte) en zet het Linux `immutable`-attribuut (`chattr +i`) op back-upbestanden gedurende de ingestelde retentieperiode. Zelfs een aanvaller met volledige Veeam-consoletoegang kan deze bestanden niet verwijderen of versleutelen.

## Configuratie en commando's

Formatteer op de Linux Hardened Repository de back-upschijf met XFS, 4K-blokgrootte en `reflink=1` (vervang `/dev/sdb1` door de juiste partitie):

```bash change admin
mkfs.xfs -b size=4096 -m reflink=1,crc=1 /dev/sdb1
mkdir -p /mnt/veeam-repo
mount /dev/sdb1 /mnt/veeam-repo
```

Controleer na het uitvoeren van een back-upjob of Fast Clone (`reflink=1`) actief is en of het `i`-attribuut (immutable) daadwerkelijk op de `.vbk`- en `.vib`-bestanden staat:

```bash safe
xfs_info /mnt/veeam-repo
lsattr /mnt/veeam-repo/backups/prod-vms/
systemctl status ssh
```

Controleer op de Veeam Backup Server via PowerShell welke transportmodus de proxy's gebruiken en welke repositories actief zijn:

```powershell safe
Get-VBRViProxy | Select-Object Name, TransportMode, MaxTasksCount
Get-VBRBackupRepository | Select-Object Name, Type, Path
```

## Voorbeeld

Uitvoer van `lsattr` op een Veeam Hardened Linux Repository waarop de immutable-vlag (`i`) zichtbaar is op het back-upbestand:

```text output
----i---------e------- /mnt/veeam-repo/backups/prod-vms/prod-vmsD2026-12-09T220014.vbk
----i---------e------- /mnt/veeam-repo/backups/prod-vms/prod-vmsD2026-12-10T220011.vib
--------------e------- /mnt/veeam-repo/backups/prod-vms/prod-vms.vbm
```

## Veelvoorkomende fouten

- **SSH ingeschakeld laten op de Hardened Linux Repository**: Na het eenmalig koppelen met *single-use credentials* moet SSH worden uitgeschakeld (`systemctl disable --now ssh`) en root-toegang alleen nog fysiek of via streng afgeschermde out-of-band console beschikbaar zijn.
- **NTP/tijdsynchronisatie vergeten of onbeveiligd laten**: Een aanvaller die de systeemklok op de repository vooruit kan zetten, kan immutability vroegtijdig laten verlopen. Gebruik betrouwbare interne NTP-bronnen en bewaak tijdafwijkingen.
- **Direct SAN gebruiken zonder read-only SAN-masking of zonder Windows automount uit te zetten**: Als Windows op een fysieke SAN-proxy een VMFS-LUN automatisch probeert te initialiseren of van een schijfletter voorziet, raakt de VMFS-datastore beschadigd. Schakel `automount disable` in via `diskpart` voordat je LUN's presenteert.
- **HotAdd-proxy op een andere datastore-groep plaatsen**: Heeft de proxy-VM geen toegang tot de datastore van de doel-VM, dan valt Veeam stilzwijgend terug op trage NBD-modus.

## Controle achteraf

- Open de Veeam-jobstatistieken en controleer per VM of de regel `[san]` of `[hotadd]` verschijnt in plaats van ongewenste `[nbd]`-fallback.
- Controleer met `lsattr` op de Linux Repository dat `.vbk`- en `.vib`-bestanden de vlag `i` hebben en dat een verwijderpoging als niet-root gebruiker wordt geweigerd.
- Verifieer dat `xfs_info /mnt/veeam-repo` de waarde `reflink=1` toont.

---
id: virt-storage-raid-rebuild-ure-risico
title: RAID 5/6 rebuild-tijden, URE-risico bij grote schijven en waarom RAID geen back-up is
category: virtualisatie
subcategory: Opslag
description: Begrijp waarom RAID 5 risicovol is bij grote HDD's door lange rebuild-tijden en URE-fouten, en hoe je data echt beschermt met de 3-2-1-1-0 strategie.
kind: concept
platform: Linux / Hardware RAID
difficulty: beginner
tech: [RAID, mdadm, Linux, Back-up]
tags: [raid5, raid6, rebuild, ure, bit-error-rate, mdadm, backup, 3-2-1-1-0, beschikbaarheid, opslag]
wp: [B1-K2-W2, P2-K2-W1]
related: [raid-niveaus-0-1-5-6-10-vergelijking, virt-storage-zfs-scrub-smart-monitoring, virt-storage-veeam-backup-proxy-transport]
status: practice
errorcodes: []
source: Linux RAID Wiki | https://raid.wiki.kernel.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het verschil tussen **beschikbaarheid (RAID)** en **databescherming (back-up)** scherp krijgen, en kunnen onderbouwen waarom RAID 5 bij moderne grote harde schijven (4 TB tot 20+ TB) een onacceptabel risico vormt tijdens een schijfherstel (*rebuild*).

## Architectuur en kernbegrippen

Wanneer één schijf in een RAID 5-array uitvalt, moet de controller voor een **rebuild** elke bit op **alle overgebleven schijven** volledig uitlezen om de ontbrekende data via pariteit te herberekenen. Bij moderne schijven van 12 TB tot 18 TB duurt zo'n rebuild onder lichte productiebelasting vaak 24 tot 72 uur.

Tijdens dat volledige uitlezen loop je risico op een **URE** (*Unrecoverable Read Error*). Consumenten- en SATA-schijven specificeren vaak een URE-kans van $10^{-14}$ (gemiddeld 1 onleesbare bit per ~12,5 TB gelezen data); enterprise SAS/nearline-schijven zitten meestal op $10^{-15}$ (~125 TB). Treedt er tijdens een RAID 5-rebuild een enkele URE op, dan ontbreekt de dubbele pariteit en kan de rebuild mislukken of een bestand/volume beschadigd raken.

| Aspect | RAID 5 (enkele pariteit) | RAID 6 (dubbele pariteit) | RAID 10 (striped mirrors) | Back-up (3-2-1-1-0) |
| --- | --- | --- | --- | --- |
| Uitvaltolerantie | 1 schijf | 2 schijven | 1 schijf per mirror-paar | Beschermt hele locatie/dataset |
| Gevoeligheid voor URE tijdens rebuild | Hoog bij schijven > 2-4 TB | Laag (2e pariteit vangt URE op) | Laag (leest alleen mirror-partner) | Onafhankelijk van bron-array |
| Typische rebuild-duur (grote HDD's) | Lang (alle schijven lezen) | Lang (alle schijven lezen) | Kort (alleen mirror kopiëren) | Herstel afhankelijk van netwerk/media |
| Beschermt tegen ransomware / `rm -rf` | **Nee** | **Nee** | **Nee** | **Ja** (mits immutable/offline) |

**Waarom RAID geen back-up is**: RAID repliceert elke schrijfactie in milliseconden naar alle schijven. Verwijder je per ongeluk een VM, raakt een bestandssysteem corrupt, versleutelt ransomware de schijven of ontstaat er brand/overspanning in het serverrack, dan is de data op de RAID-array direct verloren. Gebruik daarom altijd de **3-2-1-1-0 regel**: 3 kopieën van data, op 2 verschillende media, 1 offsite, 1 offline of immutable, en 0 fouten na automatische hersteltests.

## Configuratie en commando's

Controleer op een Linux-server met software-RAID (`mdadm`) de actuele rebuild-status, snelheidslimieten en eventuele pariteitsafwijkingen:

```bash safe
cat /proc/mdstat
mdadm --detail /dev/md0
cat /sys/block/md0/md/mismatch_cnt
```

Start handmatig een preventieve pariteitscontrole (*patrol read* / scrub) om latente leesfouten op te sporen vóórdat een schijf uitvalt:

```bash change admin
echo check > /sys/block/md0/md/sync_action
```

Pas indien nodig tijdens een nachtelijk herstelvenster de minimale rebuild-snelheid van `mdadm` aan (in KiB/s) zodat een rebuild niet dagenlang blijft hangen:

```bash change admin
sysctl -w dev.raid.speed_limit_min=50000
sysctl -w dev.raid.speed_limit_max=200000
```

## Voorbeeld

Uitvoer van `cat /proc/mdstat` tijdens een actieve RAID 6-recovery op een Linux-opslagserver:

```text output
Personalities : [raid6] [raid5] [raid4]
md0 : active raid6 sde1[6] sdd1[3] sdc1[2] sdb1[1] sda1[0]
      23437501440 blocks super 1.2 level 6, 512k chunk, algorithm 2 [5/4] [UUUU_]
      [=====>...............]  recovery = 28.4% (2221489152/7812500480) finish=614.2min speed=151682K/sec
      bitmap: 2/59 pages [8KB], 65536KB chunk

unused devices: <none>
```

## Veelvoorkomende fouten

- **RAID 5 bouwen met grote SATA-schijven (8 TB+)**: De kans op een URE of een tweede schijfuitval tijdens een dagenlange rebuild is reëel. Kies voor grote HDD's altijd RAID 6, ZFS RAIDZ2 of RAID 10.
- **Nooit patrol reads of scrubs uitvoeren**: Zonder maandelijkse schijfcontroles stapelen onleesbare sectoren zich ongemerkt op en komen ze pas aan het licht tijdens een nood-rebuild.
- **Schijven uit exact dezelfde productiebatch kopen zonder spreiding**: Identieke schijven met gelijke draaiuren en belasting vallen statistisch vaker kort na elkaar uit tijdens de hoge belasting van een rebuild.
- **Alleen lokale snapshots of RAID als back-up beschouwen**: Snapshots staan op dezelfde pool/array; valt de storage-controller of pool uit, dan ben je zowel productie als snapshots kwijt.

## Controle achteraf

- `cat /proc/mdstat` toont alle array-leden als actief (bijv. `[5/5] [UUUUU]`) zonder lopende `recovery` of `resync`.
- `cat /sys/block/md0/md/mismatch_cnt` staat op `0` na een afgeronde `check`.
- Verifieer dat er naast RAID een geteste, off-host en immutable back-up bestaat volgens de 3-2-1-1-0 strategie.
