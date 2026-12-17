---
id: virt-pve-quorum-verloren-expected-votes
title: Proxmox VE cluster quorum verloren: veilige nooddiagnose en risico's van pvecm expected 1
category: virtualisatie
subcategory: Proxmox VE
description: Veilige diagnose bij quorumverlies in een Proxmox VE-cluster en de risico's en voorwaarden van noodherstel met pvecm expected 1.
kind: troubleshooting
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, Corosync, Linux]
tags: [proxmox, quorum, corosync, pvecm, pmxcfs, split-brain, cluster, troubleshooting, ha]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-proxmox-ha-quorum-qdevice-twee-nodes, proxmox-storage-netwerk-cluster, virt-pve-cluster-certificaten-pvecm-updatecerts]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe je een Proxmox VE-cluster zonder quorum veilig onderzoekt en wanneer je wel of niet mag ingrijpen met `pvecm expected 1`. Zodra een cluster quorum verliest, schakelt het clusterbestandssysteem `pmxcfs` (`/etc/pve`) naar alleen-lezen om configuratieconflicten en dataverlies te voorkomen.

## Architectuur en kernbegrippen

Proxmox VE gebruikt Corosync voor clusterlidmaatschap en stemtelling. Een cluster heeft quorum wanneer strikt meer dan de helft van de verwachte stemmen online is (`(totaal / 2) + 1`). Zonder quorum weigert `pmxcfs` alle schrijfacties in `/etc/pve`, waardoor je geen VM's meer kunt starten, stoppen, migreren of configureren.

Het commando `pvecm expected 1` verlaagt tijdelijk het benodigde aantal stemmen naar 1 in het geheugen van Corosync. Dit herstelt de schrijftoegang op de overgebleven node, maar schakelt de split-brain-bescherming uit. Gebruik dit uitsluitend als aantoonbaar zeker is dat de overige nodes volledig uitstaan of permanent defect zijn.

| Begrip / Status | Betekenis | Gevolg bij uitval | Veilige actie |
| --- | --- | --- | --- |
| `Quorate: No` | Minder dan meerderheid van stemmen bereikbaar | `/etc/pve` is read-only; geen VM-start mogelijk | Eerst netwerk, Corosync en andere nodes controleren |
| `pmxcfs` | Proxmox Cluster File System (`/etc/pve`) | Blokkeert wijzigingen bij quorumverlies | Wacht op quorumherstel of herstel uitgevallen node |
| Split-brain | Twee losse clusterdelen denken beide quorate te zijn | Dubbel gestarte VM's op gedeelde opslag en datacorruptie | Voer `pvecm expected 1` nooit uit terwijl andere nodes nog draaien |
| HA Watchdog | Self-fencing mechanisme van `pve-ha-lrm` | Herstart node na verlies van quorum bij actieve HA-VM's | Controleer HA-status vóór handmatige quorumoverride |

## Diagnose en veilig noodherstel

Controleer eerst de huidige quorumstatus, netwerklinks van Corosync en recente foutmeldingen zonder iets te wijzigen:

```bash safe
pvecm status
corosync-quorumtool -s
corosync-cfgtool -s
systemctl status corosync pve-cluster --no-pager
journalctl -u corosync -n 40 --no-pager
```

Controleer of de ontbrekende nodes via ICMP/SSH bereikbaar zijn of daadwerkelijk zijn uitgeschakeld (bijvoorbeeld via IPMI/iDRAC/iLO). Alleen als vaststaat dat de uitgevallen nodes definitief uitstaan en niet zelfstandig aan gedeelde opslag schrijven, mag je tijdelijk het verwachte aantal stemmen verlagen op de overlevende node:

```bash change admin
pvecm expected 1
pvecm status
```

Als een uitgevallen node permanent uit het cluster moet worden verwijderd nadat je weer schrijftoegang hebt, verwijder je de node netjes uit de configuratie (vervang `pve02` door de defecte nodenaam):

```bash change admin
pvecm delnode pve02
```

## Voorbeeld

Uitvoer van `pvecm status` op een 2-node cluster waarvan één node is uitgevallen (zonder QDevice):

```text output
Cluster information
-------------------
Name:             pve-prod
Config Version:   4
Transport:        knet
Secure auth:      on

Quorum information
------------------
Date:             Thu Dec 10 21:14:02 2026
Quorum provider:  corosync_votequorum
Nodes:            1
Node ID:          0x00000001
Ring ID:          1.18
Quorate:          No

Votequorum information
----------------------
Expected votes:   2
Highest expected: 2
Total votes:      1
Quorum:           2 Activity blocked
Flags:            

Membership information
----------------------
    Nodeid      Votes Name
0x00000001          1 pve01 (local)
```

## Veelvoorkomende fouten

- **`pvecm expected 1` uitvoeren bij een netwerkstoring**: Als het Corosync-netwerk onderbroken is maar de andere nodes nog draaien, kunnen beide kanten dezelfde VM op gedeelde opslag starten met directe schijfcorruptie tot gevolg.
- **Vergeten dat `pvecm expected 1` niet persistent is**: De instelling geldt tot de volgende Corosync-herstart of totdat de andere node terugkeert; bouw voor een 2-node cluster een QDevice in om dit structureel te voorkomen.
- **Corosync op een overbelast 1 Gbps netwerk draaien**: Back-up- of migratiestromen op dezelfde interface veroorzaken token-timeouts, waardoor gezonde nodes uit het quorum vallen.
- **HA-services negeren tijdens noodherstel**: Als `pve-ha-lrm` actief is zonder quorum, kan de watchdog de node plots herstarten tijdens je diagnose.

## Controle achteraf

- `pvecm status` toont `Quorate: Yes` en alle actieve nodes staan onder `Membership information`.
- `corosync-cfgtool -s` meldt voor elke ring `status = connected` zonder pakketverlies.
- `/etc/pve` is weer beschrijfbaar en de webinterface toont alle nodes met een groen vinkje.

---
id: virt-pve-vm-lock-backup-vrijgeven
title: Vastgelopen VM-lock (VM is locked backup/migrate) in Proxmox VE veilig onderzoeken en opheffen met qm unlock
category: virtualisatie
subcategory: Proxmox VE
description: Hoe je een geblokkeerde VM- of LXC-lock in Proxmox VE onderzoekt, actieve achtergrondtaken uitsluit en veilig opheft met qm unlock of pct unlock.
kind: troubleshooting
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, QEMU/KVM, Linux]
tags: [proxmox, qm-unlock, pct-unlock, vm-lock, backup, vzdump, troubleshooting, task]
wp: [B1-K2-W2, P2-K2-W1]
related: [proxmox-ve-basis-qm-pct, proxmox-backup-vzdump-pbs, virt-pve-backup-bandwidth-ionice-throttling]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een vastgelopen vergrendeling op een virtuele machine of container (`VM is locked (backup)`, `migrate`, `snapshot` of `rollback`) veilig analyseren en opheffen. Een lock beschermt VM-configuraties en schijven tegen gelijktijdige wijzigingen, dus je mag een lock nooit blind verwijderen voordat je zeker weet dat de onderliggende taak echt gestopt is.

## Architectuur en kernbegrippen

Wanneer Proxmox VE een kritieke operatie start — zoals een `vzdump`-back-up, live migratie, snapshot of disk-clone — schrijft het systeem een regel `lock: <type>` in het configuratiebestand `/etc/pve/qemu-server/<vmid>.conf` (of `/etc/pve/lxc/<ctid>.conf`). Na een succesvolle afronding verwijdert de taak deze regel automatisch.

Als een node onverwacht herstart, een back-upstorage wegvalt of een proces crasht, kan de `lock:`-regel achterblijven. Nieuwe acties geven dan direct de foutmelding `TASK ERROR: VM is locked (backup)`.

| Lock-type | Oorzaak | Risico bij te vroeg unlocken | Eerste controlepunt |
| --- | --- | --- | --- |
| `backup` | Actieve of afgebroken `vzdump`-taak | Corrupte snapshot of dubbele back-up-I/O | `ps aux \| grep vzdump` en PBS/NFS-verbinding |
| `migrate` | Live of offline migratie naar andere node | VM draait mogelijk deels op doelnode | Taaklog op bron- én doelnode controleren |
| `snapshot` / `snapshot-delete` | Snapshot aanmaken of samenvoegen (merge) | Beschadigde qcow2-keten of ZFS-snapshot | `qm listsnapshot <vmid>` en actieve qemu-taken |
| `clone` / `create` | Klonen of schijfkopie bezig | Onvolledige schijfkopie of corrupte target | Opslag-I/O en actieve Proxmox-tasks |

## Onderzoek en veilig opheffen

Controleer eerst de configuratie van de VM, de actieve Proxmox-taken en draaiende processen op de host zonder iets te wijzigen:

```bash safe
qm config 101 | grep -E '^lock:|^name:'
qm status 101 --verbose
pvesh get /nodes/$(hostname)/tasks --limit 15
ps aux | grep -E 'vzdump|qm |pct ' | grep -v grep
```

Als een taak daadwerkelijk vaststaat in het task-overzicht (bijvoorbeeld op een onbereikbare NFS-share), stop je eerst de taak via de taak-UPID of beëindig je het hangende `vzdump`-proces. Pas wanneer er geen enkel proces meer actief is op VM 101, hef je de lock op:

```bash change admin
qm unlock 101
```

Voor een LXC-container (bijvoorbeeld CT 201) gebruik je het analoge commando:

```bash change admin
pct unlock 201
```

Controleer daarna of er nog een tijdelijke back-upsnapshot of openstaande storage-mount is achtergebleven.

## Voorbeeld

Foutmelding bij een vergrendelde VM en het opheffen na verificatie:

```text output
root@pve01:~# qm start 101
VM is locked (backup)

root@pve01:~# qm config 101 | grep -E '^lock:|^name:'
lock: backup
name: app-srv-01

root@pve01:~# ps aux | grep vzdump | grep -v grep

root@pve01:~# qm unlock 101

root@pve01:~# qm status 101
status: stopped
```

## Veelvoorkomende fouten

- **`qm unlock` uitvoeren terwijl `vzdump` nog loopt**: Een trage back-up lijkt soms vastgelopen. Het vroegtijdig verwijderen van de lock maakt gelijktijdige snapshots of migraties mogelijk en kan schijfdata beschadigen.
- **Handmatig `/etc/pve/qemu-server/101.conf` bewerken zonder clusterquorum**: Zonder quorum is `/etc/pve` alleen-lezen en zal ook `qm unlock` falen met een quorumfout.
- **Oorzaak op de back-upstorage niet oplossen**: Als een hangende NFS- of SMB-share de lock veroorzaakte, zal de volgende geplande back-up exact hetzelfde probleem opnieuw veroorzaken.
- **Achtergebleven snapshots vergeten**: Na een afgebroken snapshot-back-up op qcow2 of LVM-thin kan een rest-snapshot schijfruimte blijven innemen totdat je deze opruimt.

## Controle achteraf

- `qm config 101 | grep '^lock:'` geeft geen uitvoer meer terug.
- `qm status 101` en reguliere beheeracties (start, stop of snapshot) werken weer zonder lock-foutmelding.
- De oorspronkelijke foutoorzaak in de tasklog van de webinterface of via `journalctl -u pvedaemon -n 30` is verklaard en verholpen.

---
id: virt-pve-cpu-type-host-vs-x86-64-v2
title: Proxmox VE CPU-typen kiezen: host, x86-64-v2-AES of x86-64-v3 bij heterogene clusters
category: virtualisatie
subcategory: Proxmox VE
description: Keuzehulp voor het juiste QEMU CPU-type in Proxmox VE 8 om optimale prestaties en probleemloze live migratie in clusters te combineren.
kind: concept
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, QEMU/KVM, Linux]
tags: [proxmox, cpu-type, x86-64-v2-aes, x86-64-v3, host-cpu, live-migratie, kvm, cluster]
wp: [B1-K2-W1, P2-K1-W1]
related: [proxmox-ve-basis-qm-pct, proxmox-storage-netwerk-cluster, virt-pve-disk-cache-writeback-none-discard]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het juiste virtuele CPU-type selecteren voor VM's in Proxmox VE 8. De keuze tussen `host`, `x86-64-v2-AES` en `x86-64-v3` bepaalt direct of moderne besturingssystemen (zoals RHEL 9, Windows Server 2022/2025 en recente databases) soepel draaien én of live migratie tussen verschillende fysieke servers slaagt.

## Architectuur en kernbegrippen

QEMU/KVM kan de fysieke processor van de host direct doorgeven (`host`) of een gestandaardiseerde instructieset emuleren (`x86-64-v2-AES`, `x86-64-v3`). Het standaardtype in Proxmox VE 8 is `x86-64-v2-AES`. Dit biedt AES-NI hardware-encryptie en alle instructies die moderne 64-bit Linux-distributies vereisen, zonder vast te zitten aan één specifiek processormodel.

In een cluster met verschillende CPU-generaties (bijvoorbeeld een oudere Intel Xeon naast een nieuwere AMD EPYC of Intel Xeon Scalable) leidt `host` bij live migratie vaak tot crashes of geweigerde migraties, omdat het gast-OS CPU-vlaggen gebruikt die op de doelnode ontbreken.

| CPU-type | Instructieset / kenmerken | Live migratie (heterogeen) | Aanbevolen gebruiksscenario |
| --- | --- | --- | --- |
| `host` | Alle vlaggen van fysieke host-CPU | Alleen veilig bij identieke CPU's | Standalone host, homogeen cluster, nested virtualisatie |
| `x86-64-v2-AES` | SSE4.2, POPCNT, AES-NI (standaard in PVE 8) | Zeer hoog (Intel én AMD) | Algemene productieworkloads in gemengde clusters |
| `x86-64-v3` | Voegt AVX, AVX2, BMI1/2, FMA toe | Hoog (alle moderne CPU's vanaf ~2015) | Databases, compressie, AI/analytics op nieuwere nodes |
| `kvm64` | Basis x86-64 zonder moderne vlaggen | Maximaal (verouderd) | Alleen legacy OS; faalt op RHEL 9 / moderne kernels |

## Ondersteuning controleren en CPU-type instellen

Controleer op elke node in het cluster welk x86-64 microarchitectuurniveau door de fysieke CPU wordt ondersteund en wat de huidige VM-configuratie is:

```bash safe
/lib64/ld-linux-x86-64.so.2 --help | grep -A 5 'Subdirectories of glibc-hwcaps'
lscpu | grep -E 'Model name|Vendor ID|Flags'
qm config 101 | grep -E '^cpu:|^cores:|^sockets:'
```

Stel voor een VM in een heterogeen cluster met moderne CPU's `x86-64-v2-AES` of `x86-64-v3` in. De wijziging wordt actief na een volledige stop en start van de VM (niet na een gast-reboot):

```bash change admin
qm set 101 --cpu x86-64-v2-AES
```

Voor maximale prestaties en nested virtualisatie op een standalone node of identiek cluster kies je `host`:

```bash change admin
qm set 102 --cpu host
```

## Voorbeeld

Uitvoer van `ld-linux-x86-64.so.2 --help` op een Proxmox VE 8-node met ondersteuning tot `x86-64-v3`:

```text output
Subdirectories of glibc-hwcaps directories, in priority order:
  x86-64-v4
  x86-64-v3 (supported, searched)
  x86-64-v2 (supported, searched)
```

En controle van de gegenereerde QEMU-vlag voor VM 101:

```text output
root@pve01:~# qm showcmd 101 --pretty | grep -A 1 -- '-cpu'
  -cpu 'x86-64-v2-AES,+kvm_pv_eoi,+kvm_pv_unhalt' \
```

## Veelvoorkomende fouten

- **Op `kvm64` blijven staan bij nieuwe Linux-VM's**: Distributies zoals RHEL 9, AlmaLinux 9 en Rocky Linux 9 vereisen minimaal `x86-64-v2` en starten niet op met `kvm64` (`Fatal glibc error: CPU does not support x86-64-v2`).
- **`host` gebruiken in een Intel/AMD-gemengd cluster**: Live migratie faalt of het gast-OS crasht direct met een *Invalid Opcode* omdat CPU-instructies verschillen.
- **Verwachten dat een reboot binnen de VM de CPU-wijziging toepast**: QEMU bouwt de virtuele CPU alleen opnieuw op na een volledige *Stop* en *Start* vanuit Proxmox VE.
- **CPU-type `x86-64-v3` kiezen op een oudere node zonder AVX2**: De VM weigert te starten op de oudere node; kies altijd het hoogste niveau dat door de zwakste node in het cluster wordt ondersteund.

## Controle achteraf

- Na een koude herstart van de VM bevestigt `lscpu` binnen een Linux-gast (of Taakbeheer in Windows) de verwachte CPU-vlaggen zoals `aes` of `avx2`.
- Een test van live migratie tussen twee verschillende clusternodes verloopt zonder fouten of gast-crash.
- `qm pending 101` toont geen openstaande `cpu`-wijziging meer.

---
id: virt-pve-disk-cache-writeback-none-discard
title: Proxmox VE schijfcache-modi (none, writeback, writethrough), iothread en aio=io_uring kiezen
category: virtualisatie
subcategory: Proxmox VE
description: Praktische richtlijn voor optimale schijfprestaties en dataveiligheid in Proxmox VE met de juiste cache-modus, VirtIO SCSI Single, iothread en discard.
kind: reference
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, QEMU/KVM, ZFS]
tags: [proxmox, disk-cache, writeback, iothread, io-uring, discard, virtio-scsi, storage]
wp: [B1-K2-W1, P2-K1-W2]
related: [proxmox-ve-basis-qm-pct, proxmox-storage-netwerk-cluster, virt-pve-cpu-type-host-vs-x86-64-v2]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De juiste schijfinstellingen kiezen voor VM's in Proxmox VE 8 zodat je een gezonde balans bereikt tussen I/O-prestaties, lage latency, ruimtebesparing (thin provisioning) en dataveiligheid bij stroomuitval.

## Architectuur en kernbegrippen

Proxmox VE gebruikt bij voorkeur de controller `VirtIO SCSI single` in combinatie met `iothread=1`. Elke virtuele schijf krijgt dan een eigen I/O-thread op de host, waardoor schijfverkeer niet op de hoofdthread van QEMU wacht. Met `aio=io_uring` (standaard in Proxmox VE 8) worden asynchrone I/O-aanroepen met minimale syscall-overhead verwerkt.

De instelling `discard=on` geeft TRIM/UNMAP-commando's vanuit het gast-OS door aan de onderliggende storage (LVM-thin, ZFS of Ceph), zodat verwijderde bestanden ook echt schijfruimte vrijgeven op de host.

| Cache-modus | Host page cache | Dataveiligheid bij hostcrash | Beste toepassing |
| --- | --- | --- | --- |
| `none` (Default) | Uitgeschakeld (`O_DIRECT`) | Hoog (geen dubbele cache) | ZFS, Ceph RBD, LVM-thin met goede SSD/NVMe |
| `writeback` | Aan (schrijft naar RAM-cache) | Lager zonder UPS/PLP | Lokale schijven waar snelheid belangrijker is dan direct flushen |
| `writethrough` | Alleen leescache | Zeer hoog | Oudere setups met strikte directe schrijfbevestiging |
| `unsafe` | Negeert guest flushes | Zeer laag (risico op corruptie) | Uitsluitend tijdelijke test- of build-VM's |

## Schijfconfiguratie inspecteren en optimaliseren

Inspecteer eerst de huidige controller- en schijfinstellingen van een VM zonder wijzigingen aan te brengen:

```bash safe
qm config 101 | grep -E '^(scsihw|scsi|virtio|sata|ide)'
```

Configureer een VM voor `virtio-scsi-single` met `iothread=1`, `discard=on`, `ssd=1`, `cache=none` en `aio=io_uring` (pas de storage-naam en schijf-ID aan naar je eigen omgeving):

```bash change admin
qm set 101 --scsihw virtio-scsi-single
qm set 101 --scsi0 local-lvm:vm-101-disk-0,cache=none,iothread=1,discard=on,ssd=1,aio=io_uring
```

Activeer binnen een Linux-gast de periodieke TRIM-timer zodat vrijgekomen blokken automatisch worden teruggegeven aan de storage-pool:

```bash change admin
systemctl enable --now fstrim.timer
fstrim -av
```

## Voorbeeld

Geoptimaliseerde schijfregels in `qm config 101` en uitvoer van `fstrim -av` in de gast-VM:

```text output
root@pve01:~# qm config 101 | grep -E '^(scsihw|scsi0)'
scsihw: virtio-scsi-single
scsi0: local-lvm:vm-101-disk-0,aio=io_uring,cache=none,discard=on,iothread=1,size=64G,ssd=1

root@vm101:~# fstrim -av
/boot: 218.4 MiB (229011456 bytes) trimmed on /dev/sda2
/: 14.2 GiB (15247134720 bytes) trimmed on /dev/sda3
```

## Veelvoorkomende fouten

- **`writeback` gebruiken op ZFS zonder rekening te houden met ARC**: ZFS gebruikt zelf al de ARC-cache in RAM. Extra host-caching met `writeback` kost dubbel geheugen en verhoogt het risico op dataverlies bij een stroomstoring.
- **`iothread=1` aanzetten met de standaard `VirtIO SCSI`-controller**: De optie `iothread` werkt uitsluitend met `VirtIO SCSI single` of `VirtIO Block`.
- **`discard=on` vergeten bij thin-provisioned storage**: Zonder `discard=on` blijft een LVM-thin volume of ZFS zvol groeien tot de maximale grootte, zelfs als bestanden binnen de VM zijn verwijderd.
- **Windows-VM zonder VirtIO-drivers omzetten naar VirtIO SCSI**: Windows kan niet opstarten van een VirtIO-schijf voordat de `vioscsi`-driver uit de VirtIO-ISO in het gast-OS is geïnstalleerd.

## Controle achteraf

- `qm config 101` toont `scsihw: virtio-scsi-single` en de gewenste schijfparameters zonder openstaande wijzigingen in `qm pending 101`.
- Binnen een Linux-VM toont `lsblk --discard` waarden groter dan `0B` bij `DISC-GRAN` en `DISC-MAX`.
- Op de host neemt het werkelijke ruimtegebruik (`lvs` of `zfs list`) af na het uitvoeren van `fstrim -av` in de VM.

---
id: virt-pve-usb-serial-passthrough-domotica
title: USB-dongles (Zigbee, UPS, licentiedongles) stabiel doorgeven aan VM's en LXC's in Proxmox VE
category: virtualisatie
subcategory: Proxmox VE
description: USB- en seriële apparaten zoals Zigbee-coördinatoren, UPS-kabels en licentiedongles betrouwbaar koppelen aan Proxmox VM's en unprivileged LXC's.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, Linux, LXC]
tags: [proxmox, usb-passthrough, zigbee, serial, lxc, qm, udev, domotica]
wp: [B1-K2-W1, P2-K1-W2]
related: [proxmox-ve-basis-qm-pct, virtualisatie-proxmox-lxc-unprivileged-vs-privileged, virt-pve-lxc-nesting-docker-in-lxc]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Fysieke USB- en seriële dongles — zoals een Zigbee-stick voor Home Assistant, een USB-UPS voor NUT of een hardware-licentiedongle — stabiel doorgeven aan een VM of unprivileged LXC-container in Proxmox VE 8, zodat het apparaat ook na herstarts van de host zijn vaste pad behoudt.

## Architectuur en kernbegrippen

In Linux kunnen dynamische apparaatnamen zoals `/dev/ttyUSB0` en `/dev/ttyUSB1` na een reboot van volgorde wisselen. Voor stabiele passthrough gebruik je daarom altijd de Vendor/Product-ID (`lsusb`) bij QEMU-VM's of het unieke symlink-pad onder `/dev/serial/by-id/` bij LXC-containers.

Sinds Proxmox VE 8.1 ondersteunt `pct set` de optie `-dev0`, waarmee je een apparaat veilig aan een unprivileged container kunt koppelen inclusief rechten (`gid` of `mode`), zonder handmatig foutgevoelige `cgroup2`-regels te schrijven.

| Methode | Doeltype | Identificatie | Voordeel / aandachtspunt |
| --- | --- | --- | --- |
| `qm set --usb0 host=VID:PID` | QEMU VM | Vendor:Product ID (bijv. `10c4:ea60`) | Blijft werken bij wisselende USB-poort; let op bij twee identieke sticks |
| `qm set --usb0 host=bus-port` | QEMU VM | Fysieke USB-poort (bijv. `1-2.3`) | Noodzakelijk bij twee identieke dongles met dezelfde VID:PID |
| `pct set -dev0 /dev/...` | Unprivileged LXC | `/dev/serial/by-id/...` of `/dev/ttyACM0` | Ondersteund in PVE 8.1+; vereist juiste `gid` (vaak `dialout` = 20) |
| Cluster Resource Mapping | Cluster VM's | Logische naam via Datacenter → Resource Mappings | Laat USB-passthrough per node netjes beheren en documenteren |

## USB-apparaat identificeren en koppelen

Identificeer het aangesloten USB-apparaat en het stabiele seriële pad op de Proxmox-host zonder iets te wijzigen:

```bash safe
lsusb
ls -l /dev/serial/by-id/
stat -c '%n %a %G (%g)' /dev/ttyUSB0
```

Koppel een Zigbee-dongle (bijvoorbeeld Silicon Labs CP210x met ID `10c4:ea60`) aan een Home Assistant-VM (VM 105):

```bash change admin
qm set 105 --usb0 host=10c4:ea60
```

Koppel een seriële USB-stick aan een unprivileged LXC-container (CT 205) met behoud van groepsrechten voor `dialout` (`gid=20`):

```bash change admin
pct set 205 -dev0 /dev/serial/by-id/usb-ITead_Sonoff_Zigbee_3.0_USB_Dongle_Plus_01-if00-port0,gid=20,mode=0660
```

Herstart daarna de container zodat het device-node correct in `/dev/` binnen de container wordt aangemaakt.

## Voorbeeld

Uitvoer van `lsusb` en `/dev/serial/by-id/` op de Proxmox-host:

```text output
root@pve01:~# lsusb | grep -i cp210
Bus 001 Device 004: ID 10c4:ea60 Silicon Labs CP210x UART Bridge

root@pve01:~# ls -l /dev/serial/by-id/
total 0
lrwxrwxrwx 1 root root 13 Dec 10 19:20 usb-ITead_Sonoff_Zigbee_3.0_USB_Dongle_Plus_01-if00-port0 -> ../../ttyUSB0

root@pve01:~# qm config 105 | grep '^usb0:'
usb0: host=10c4:ea60
```

## Veelvoorkomende fouten

- **Verwijzen naar `/dev/ttyUSB0` in plaats van `/dev/serial/by-id/...`**: Zodra je een tweede USB-stick aansluit of de host herstart, kan de dongle verschuiven naar `/dev/ttyUSB1` en verliest de applicatie verbinding.
- **Live migratie proberen met gekoppelde USB-hardware**: Een VM met lokale USB-passthrough kan niet live migreren naar een andere node; maak een bewuste keuze of gebruik netwerk-coördinatoren (PoE) in een HA-cluster.
- **Rechtenfout (`Permission denied`) in unprivileged LXC**: Door UID/GID-mapping heeft de gebruiker in de container geen toegang tot `root:dialout` op de host zonder `gid=20` of `mode=0660` bij `-dev0`.
- **USB 3.0-interferentie bij Zigbee-dongles**: Direct inpluggen op een USB 3.0-poort stoort het 2,4 GHz Zigbee-signaal; gebruik altijd een korte USB 2.0-verlengkabel.

## Controle achteraf

- Binnen een Linux-VM toont `lsusb` het doorgestuurde apparaat en `dmesg | tail -n 15` laat een geladen seriële driver zien.
- Binnen een LXC-container is het apparaat zichtbaar en leesbaar voor de service-gebruiker (`ls -l /dev/serial/by-id/` of `ls -l /dev/ttyUSB0`).
- Na een volledige herstart van de Proxmox-host komt de dongle automatisch terug in de VM of container.

---
id: virt-pve-cloud-init-snippets-vendor-data
title: Geavanceerde Proxmox cloud-init met cicustom snippets voor automatische pakket- en SSH-configuratie
category: virtualisatie
subcategory: Proxmox VE
description: Hoe je Proxmox VE cloud-init uitbreidt met cicustom vendor-data YAML-snippets om automatisch qemu-guest-agent, pakketten en SSH-hardening uit te rollen.
kind: procedure
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, Cloud-Init, Linux]
tags: [proxmox, cloud-init, cicustom, snippets, vendor-data, automatisering, yaml, ssh]
wp: [B1-K2-W1, P2-K1-W2]
related: [virtualisatie-proxmox-cloud-init-template-ubuntu-bouwen, proxmox-ve-basis-qm-pct, virt-pve-cpu-type-host-vs-x86-64-v2]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De standaard cloud-init opties in de Proxmox-webinterface uitbreiden met eigen `cicustom` YAML-snippets. Hiermee installeert elke nieuw gekloonde VM bij de eerste boot automatisch `qemu-guest-agent`, tijdzone, beveiligingsupdates en geharde SSH-instellingen, zonder dat je het basis-image handmatig hoeft aan te passen.

## Architectuur en kernbegrippen

Proxmox VE genereert standaard een cloud-init `user-data` bestand op basis van de GUI-velden (gebruiker, wachtwoord, SSH-key en IP-configuratie). Als je `cicustom` met `user=` gebruikt, overschrijft dat de volledige GUI-configuratie. Door in plaats daarvan `vendor=` te gebruiken, behoud je alle Proxmox GUI-instellingen voor gebruiker en netwerk én voeg je jouw eigen gestandaardiseerde YAML-configuratie toe.

Snippets worden opgeslagen op een Proxmox-storage waarop het content-type `snippets` is ingeschakeld (standaard map `/var/lib/vz/snippets/` voor `local`).

| `cicustom`-parameter | Invloed op Proxmox GUI-velden | Typisch gebruik |
| --- | --- | --- |
| `vendor=<storage>:snippets/<file>` | Behoudt GUI user/SSH/IP-velden | Standaard pakketten (`qemu-guest-agent`), tijdzone, SSH-hardening |
| `user=<storage>:snippets/<file>` | Overschrijft alle GUI user/SSH-velden | Volledig declaratieve IaC-uitrol (bijv. via Terraform/OpenTofu) |
| `network=<storage>:snippets/<file>` | Overschrijft GUI IP-configuratie | Complexe VLAN-, bonding- of dual-stack netwerkconfiguratie |
| `meta=<storage>:snippets/<file>` | Overschrijft instance-id en metadata | Aangepaste instance-identificatie voor externe orkestratie |

## Snippet activeren en koppelen aan template

Controleer eerst of de storage `local` het content-type `snippets` ondersteunt:

```bash safe
pvesm status
grep -A 4 '^dir: local' /etc/pve/storage.cfg
```

Schakel `snippets` in op `local` (behoud bestaande content-types) en maak de snippet-map aan als deze nog niet bestaat:

```bash change admin
pvesm set local --content iso,vztmpl,backup,snippets
mkdir -p /var/lib/vz/snippets
```

Plaats een `vendor-base.yaml` bestand in `/var/lib/vz/snippets/vendor-base.yaml`:

```yaml
#cloud-config
timezone: Europe/Amsterdam
package_update: true
packages:
  - qemu-guest-agent
  - curl
  - htop
runcmd:
  - systemctl enable --now qemu-guest-agent
  - sed -i 's/^#\?PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
  - sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
  - systemctl reload ssh || systemctl reload sshd
```

Koppel het vendor-snippet aan je cloud-init template (bijvoorbeeld VM 9000) en verifieer de uitvoer:

```bash change admin
qm set 9000 --cicustom "vendor=local:snippets/vendor-base.yaml"
qm cloudinit update 9000
```

## Voorbeeld

Controle van de samengestelde vendor-configuratie met `qm cloudinit dump`:

```text output
root@pve01:~# qm cloudinit dump 9000 vendor
#cloud-config
timezone: Europe/Amsterdam
package_update: true
packages:
  - qemu-guest-agent
  - curl
  - htop
runcmd:
  - systemctl enable --now qemu-guest-agent
  - sed -i 's/^#\?PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
  - sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
  - systemctl reload ssh || systemctl reload sshd
```

## Veelvoorkomende fouten

- **Eerste regel `#cloud-config` vergeten**: Zonder deze exacte header negeert cloud-init het YAML-bestand volledig zonder duidelijke foutmelding in de Proxmox GUI.
- **Lokale storage gebruiken in een cluster voor `cicustom`**: Als `/var/lib/vz/snippets` alleen op `pve01` staat, faalt de start of migratie van de VM op `pve02`. Gebruik gedeelde storage (NFS/CephFS) of synchroniseer snippets naar alle nodes.
- **`user=` in plaats van `vendor=` gebruiken**: Alle via de Proxmox-GUI ingevoerde gebruikersnamen en SSH-keys worden dan genegeerd, waardoor je niet meer kunt inloggen.
- **YAML-inspringfouten in het snippet**: Eén verkeerde spatie of tab breekt het parsen van de hele vendor-data. Controleer de syntaxis altijd vooraf in de gast via `cloud-init schema --system`.

## Controle achteraf

- Na het klonen en starten van een test-VM meldt `cloud-init status --wait` binnen de gast `status: done`.
- `systemctl is-active qemu-guest-agent` geeft `active` terug en de Proxmox-webinterface toont direct het IP-adres van de VM.
- `/var/log/cloud-init-output.log` binnen de gast bevat geen YAML-parsefouten of mislukte `runcmd`-stappen.

---
id: virt-pve-backup-bandwidth-ionice-throttling
title: Proxmox vzdump back-upbelasting begrenzen met bwlimit, ionice en fleecing storage
category: virtualisatie
subcategory: Proxmox VE
description: Voorkom hoge disk-latency en vastlopende productie-VM's tijdens Proxmox VE back-ups door bwlimit, ionice en backup fleecing correct in te stellen.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, Proxmox Backup Server, Linux]
tags: [proxmox, vzdump, bwlimit, ionice, fleecing, backup, performance, storage]
wp: [B1-K2-W2, P2-K1-W2]
related: [proxmox-backup-vzdump-pbs, virtualisatie-proxmox-backup-verificatie-restore-test, virt-pve-vm-lock-backup-vrijgeven]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De belasting van nachtelijke `vzdump`-back-ups op netwerk en opslag begrenzen zodat productie-VM's (zoals databases en bestandsservers) geen hoge I/O-wait of timeouts ervaren. Met `bwlimit`, `ionice` en `fleecing` (vanaf Proxmox VE 8.2) stuur je zowel de doorvoersnelheid als de schijfprioriteit en tijdelijke schrijfbuffer.

## Architectuur en kernbegrippen

Tijdens een snapshot-back-up onderschept QEMU nieuwe schrijfacties van de VM totdat de oorspronkelijke blokken naar de back-upserver zijn verstuurd. Als de back-updoelopslag (bijvoorbeeld een trage NAS of PBS over een 1 Gbps link) het tempo niet bijhoudt, blokkeren schrijfacties van de VM en stijgt de gast-latency sterk.

Met **backup fleecing** schrijft QEMU tijdelijk oude blokken naar een snelle lokale storage (zoals NVMe of LVM-thin) in plaats van de VM te laten wachten op de trage back-upbestemming. De productie-VM blijft daardoor responsief terwijl de back-up op een begrensde snelheid doorloopt.

| Parameter | Eenheid / Bereik | Werking | Praktijkrichtlijn |
| --- | --- | --- | --- |
| `bwlimit` | KiB/s (`0` = onbegrensd) | Begrenst lees-/netwerksnelheid van `vzdump` | Bijv. `51200` (50 MiB/s) op 1 Gbps link |
| `ionice` | `0` t/m `8` (`8` = idle) | I/O-prioriteit van het back-upproces (CFQ/BFQ) | `7` (laagste best-effort) of `8` (idle) |
| `fleecing` | `enabled=1,storage=<id>` | Tijdelijke snelle buffer voor copy-before-write | Snelle lokale thin-storage met voldoende vrije ruimte |
| `zstd` threads | `0` (half aantal cores) of getal | Beperkt CPU-gebruik tijdens compressie | Bijv. `2` of `4` op drukke hosts |

## Back-upbegrenzing configureren

Controleer eerst de huidige standaardinstellingen in `/etc/vzdump.conf` en bestaande back-uptaken:

```bash safe
cat /etc/vzdump.conf
pvesh get /cluster/backup
```

Pas `/etc/vzdump.conf` aan als standaardbeleid voor de node (of stel per back-uptaak in via Datacenter → Backup → Performance):

```ini
bwlimit: 51200
ionice: 7
fleecing: enabled=1,storage=local-lvm
```

Test de instellingen handmatig op één niet-kritieke VM (bijvoorbeeld VM 101) naar Proxmox Backup Server (`pbs-prod`):

```bash change admin
vzdump 101 --storage pbs-prod --mode snapshot --compress zstd --bwlimit 51200 --ionice 7 --fleecing enabled=1,storage=local-lvm
```

## Voorbeeld

Fragment uit een `vzdump`-log met actieve bandbreedtebegrenzing en fleecing op `local-lvm`:

```text output
INFO: starting new backup job: vzdump 101 --bwlimit 51200 --compress zstd --fleecing enabled=1,storage=local-lvm --ionice 7 --mode snapshot --storage pbs-prod
INFO: Starting Backup of VM 101 (qemu)
INFO: backup mode: snapshot
INFO: bandwidth limit: 51200 KiB/s
INFO: ionice priority: 7
INFO: creating Proxmox Backup Server archive 'vm/101/2026-12-10T22:15:01Z'
INFO: enabling backup fleecing on storage 'local-lvm' for drive 'scsi0'
INFO: issuing guest-agent 'fs-freeze' command
INFO: issuing guest-agent 'fs-thaw' command
INFO: transferred 12.40 GiB in 254 seconds (50.0 MiB/s)
INFO: Finished Backup of VM 101 (00:04:15)
```

## Veelvoorkomende fouten

- **`bwlimit` in MB/s in plaats van KiB/s invullen**: De waarde `50` betekent 50 KiB/s en laat een back-up uren of dagen duren. Voor 50 MiB/s vul je `51200` in.
- **Fleecing op een volle of te kleine storage plaatsen**: Als de fleecing-storage volloopt tijdens hoge schrijfbelasting in een database-VM, breekt de back-up af. Reserveer voldoende vrije thin-ruimte.
- **Geen `qemu-guest-agent` actief bij snapshot-back-ups**: Zonder `fs-freeze` en `fs-thaw` is de back-up slechts crash-consistent in plaats van bestandssysteem-consistent.
- **Alle nodes tegelijk laten starten zonder spreiding**: Zelfs met `bwlimit` per node kunnen vijf gelijktijdige jobs de back-upserver of uplink verzadigen; spreid schema's in tijd.

## Controle achteraf

- De taaklog van `vzdump` bevestigt de ingestelde `bandwidth limit`, `ionice priority` en `backup fleecing`.
- Tijdens de back-up blijft `iowait` in `top` of de Proxmox-nodegrafieken laag en melden productie-VM's geen disk-timeouts.
- Na afloop van de back-up zijn de tijdelijke fleecing-images automatisch opgeruimd (`pvesm list local-lvm`).

---
id: virt-pve-cluster-certificaten-pvecm-updatecerts
title: Verlopen of ongeldige Proxmox cluster-certificaten herstellen met pvecm updatecerts
category: virtualisatie
subcategory: Proxmox VE
description: Verlopen of niet-gesynchroniseerde SSL-certificaten op Proxmox VE-nodes opsporen en veilig vernieuwen met pvecm updatecerts.
kind: troubleshooting
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, OpenSSL, Linux]
tags: [proxmox, certificaten, ssl, tls, pvecm-updatecerts, pveproxy, cluster, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [proxmox-storage-netwerk-cluster, virt-pve-quorum-verloren-expected-votes, virt-pve-host-upgrade-7-naar-8-checklist]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

SSL/TLS-fouten tussen Proxmox VE-nodes of in de webinterface (`596 tls_process_server_certificate: certificate verify failed` of verlopen `pve-ssl.pem`) veilig diagnosticeren en herstellen met `pvecm updatecerts`.

## Architectuur en kernbegrippen

Elk Proxmox VE-cluster beheert een eigen interne Certificate Authority (`pve-root-ca.pem` in `/etc/pve/`). Elke node heeft een eigen nodecertificaat (`/etc/pve/nodes/<nodenaam>/pve-ssl.pem`, gesymlinkt via `/etc/pve/local/pve-ssl.pem`) dat door deze cluster-CA wordt ondertekend. De diensten `pveproxy` en `pvedaemon` gebruiken dit certificaat voor zowel de webinterface (poort 8006) als interne cluster-API-aanroepen tussen nodes.

Wanneer een node langere tijd offline was, de systeemklok verkeerd stond, de hostnaam of het IP-adres is gewijzigd, of het certificaat is verlopen, weigeren andere nodes de TLS-verbinding en verschijnen grijze vraagtekens in de clusterboom.

| Bestand / Component | Pad | Functie |
| --- | --- | --- |
| Cluster Root CA | `/etc/pve/pve-root-ca.pem` | Ondertekent alle interne nodecertificaten in het cluster |
| Node SSL-certificaat | `/etc/pve/local/pve-ssl.pem` | Standaard certificaat voor `pveproxy` en inter-node API |
| Aangepast certificaat | `/etc/pve/local/pveproxy-ssl.pem` | Optioneel eigen CA- of ACME/Let's Encrypt-certificaat |
| Certificaatbeheer | `pvecm updatecerts` | Controleert, genereert en synchroniseert interne certificaten |

## Certificaten controleren en vernieuwen

Controleer eerst de geldigheid, SAN-vermeldingen (Subject Alternative Names), systeemtijd en clusterquorum op de getroffen node:

```bash safe
pvenode cert info
openssl x509 -in /etc/pve/local/pve-ssl.pem -noout -subject -issuer -dates
timedatectl status
pvecm status
```

Als het certificaat verlopen is, een verouderd IP-adres bevat of niet meer overeenkomt met de cluster-CA, forceer je op de betreffende node het opnieuw genereren en herstart je de Proxmox-webservices:

```bash change admin
pvecm updatecerts --force
systemctl restart pveproxy pvedaemon
```

Voer op overige nodes indien nodig `pvecm updatecerts` (zonder `--force`) uit om `known_hosts` en certificaten in het cluster gelijk te trekken.

## Voorbeeld

Uitvoer van `openssl x509` vóór herstel en vernieuwing met `pvecm updatecerts --force`:

```text output
root@pve02:~# openssl x509 -in /etc/pve/local/pve-ssl.pem -noout -subject -dates
subject=OU = PVE Cluster Node, O = Proxmox Virtual Environment, CN = pve02.lab.local
notBefore=Dec 10 08:00:00 2024 GMT
notAfter=Dec 10 08:00:00 2026 GMT

root@pve02:~# pvecm updatecerts --force
(re)generate node files
generate new node certificate
merge authorized SSH keys and known hosts

root@pve02:~# systemctl restart pveproxy pvedaemon
```

## Veelvoorkomende fouten

- **`pvecm updatecerts` uitvoeren zonder clusterquorum**: Omdat `/etc/pve` alleen-lezen is zonder quorum, mislukt het wegschrijven van het nieuwe certificaat. Herstel altijd eerst het quorum.
- **Verkeerde systeemtijd (NTP niet gesynchroniseerd)**: Als de klok van een node achterloopt, lijkt een vers gegenereerd certificaat "nog niet geldig" (`notBefore` in de toekomst). Controleer altijd `chronyc tracking` of `timedatectl`.
- **Vergeten een verlopen `pveproxy-ssl.pem` (ACME/custom) op te ruimen**: `pveproxy` geeft voorrang aan `pveproxy-ssl.pem` boven `pve-ssl.pem`. Als een aangepast certificaat is verlopen, helpt `pvecm updatecerts` alleen nadat het custom certificaat is vernieuwd of verwijderd.
- **IP-adres gewijzigd in `/etc/network/interfaces` maar niet in `/etc/hosts`**: `pvecm updatecerts` leest het node-IP uit `/etc/hosts`; een oud IP daar levert opnieuw een ongeldige SAN op.

## Controle achteraf

- `pvenode cert info` toont een geldige `Not After`-datum in de toekomst en de juiste hostnaam en IP-adressen onder `SAN`.
- In de Proxmox-webinterface op een andere node zijn de statistieken, console en shell van de herstelde node weer zonder TLS-fout 596 bereikbaar.
- `journalctl -u pveproxy -n 20 --no-pager` meldt geen certificaat- of SSL-handshakemeldingen meer.

---
id: virt-pve-lxc-nesting-docker-in-lxc
title: Docker draaien in een Proxmox VM versus unprivileged LXC met nesting: risico's en best practice
category: virtualisatie
subcategory: Proxmox VE
description: Technische vergelijking tussen Docker in een Proxmox VM en in een unprivileged LXC-container met nesting, inclusief risico's en configuratie.
kind: concept
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, LXC, Docker]
tags: [proxmox, lxc, nesting, docker, unprivileged, vm, containers, security]
wp: [B1-K2-W1, P2-K1-W1]
related: [virtualisatie-proxmox-lxc-unprivileged-vs-privileged, proxmox-ve-basis-qm-pct, virt-pve-usb-serial-passthrough-domotica]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onderbouwde architectuurkeuze maken tussen het draaien van Docker in een volwaardige Proxmox-VM of in een unprivileged LXC-container met `nesting=1`. De officiële Proxmox-aanbeveling voor productieomgevingen is een VM, terwijl LXC met nesting alleen geschikt is voor specifieke, goed begrepen test- of lichtgewicht scenario's.

## Architectuur en kernbegrippen

Een LXC-container deelt de Linux-kernel van de Proxmox-host. Wanneer je Docker binnen LXC draait (*nested containers*), moet LXC extra kernel-namespaces, `proc`/`sys`-mounts en `overlay2`-toegang toestaan via `features: nesting=1,keyctl=1`. Hierdoor wordt de container afhankelijk van kernelupdates, AppArmor-profielen en het onderliggende bestandssysteem (zoals ZFS) van de Proxmox-host.

Een QEMU-VM draait daarentegen een volledig geïsoleerde gastkernel. Host-updates, live migratie binnen een cluster, Docker-storage drivers en netwerkregels (`iptables`/`nftables`) blijven strikt gescheiden van de hypervisor.

| Criterium | Docker in QEMU VM (Best practice) | Docker in unprivileged LXC (`nesting=1`) |
| --- | --- | --- |
| Kernel-isolatie | Volledige eigen gastkernel | Gedeelde Proxmox-hostkernel |
| Live migratie in cluster | Volledig ondersteund (geen downtime) | Niet ondersteund (altijd stop/start nodig) |
| Stabiliteit bij PVE-upgrades | Zeer hoog (onafhankelijk van host-AppArmor) | Gevoelig voor kernel-, cgroup2- en ZFS-wijzigingen |
| RAM- en schijfoverhead | Iets hoger (~250-512 MiB voor gast-OS) | Zeer laag (direct gedeeld met host) |
| Aanbevolen inzet | Productie, zakelijke omgevingen, clusters | Homelab of tijdelijke testomgeving met krappe RAM |

## Configuratie controleren en nesting inschakelen (test/lab)

Controleer eerst de huidige eigenschappen van een bestaande unprivileged LXC-container (bijvoorbeeld CT 210):

```bash safe
pct config 210 | grep -E '^(unprivileged|features|ostype|rootfs)'
```

Als je bewust kiest voor Docker in een unprivileged LXC op een test- of labnode, schakel je `nesting=1` en `keyctl=1` in en herstart je de container:

```bash change admin
pct set 210 --features nesting=1,keyctl=1
pct reboot 210
```

Controleer binnen de container na installatie van Docker welke storage-driver actief is:

```bash safe
pct exec 210 -- docker info --format '{{.Driver}} | {{.CgroupDriver}} | {{.CgroupVersion}}'
```

## Voorbeeld

Vergelijkende uitvoer van `pct config 210` en `docker info` in een correct werkende unprivileged LXC met nesting op ext4/LVM-thin:

```text output
root@pve01:~# pct config 210 | grep -E '^(unprivileged|features|rootfs)'
features: keyctl=1,nesting=1
rootfs: local-lvm:vm-210-disk-0,size=20G
unprivileged: 1

root@pve01:~# pct exec 210 -- docker info --format '{{.Driver}} | {{.CgroupDriver}} | {{.CgroupVersion}}'
overlay2 | systemd | 2
```

## Veelvoorkomende fouten

- **Een privileged LXC aanmaken om Docker-rechtenproblemen te omzeilen**: Een privileged container met Docker doorbreekt vrijwel elke isolatiegrens richting de Proxmox-host; een breakout betekent direct root op de hypervisor.
- **Docker in LXC op ZFS gebruiken met trage `vfs`-driver**: Als `overlay2` op ZFS niet goed functioneert, valt Docker terug op `vfs`, wat extreem veel schijfruimte en I/O verbruikt. Gebruik bij ZFS liever een VM met een eigen ext4-schijf.
- **Verwachten dat live migratie werkt met LXC**: Containers kunnen niet live migreren in Proxmox VE; bij hostonderhoud ontstaat altijd downtime.
- **Kernelmodules of VPN-tunnels (`wireguard`, `tun`) nodig hebben in LXC**: Extra kernelmodules en `/dev/net/tun` vereisen handmatige host-aanpassingen, terwijl dit in een VM standaard zonder risico werkt.

## Controle achteraf

- Voor productie draait Docker in een lichtgewicht Linux-VM (bijvoorbeeld Debian of Ubuntu Cloud-Init) met `qemu-guest-agent` actief.
- Indien toch voor LXC is gekozen, toont `pct config 210` `unprivileged: 1` en `features: keyctl=1,nesting=1`, en gebruikt Docker `overlay2` in plaats van `vfs`.
- Back-ups via `vzdump` en een proefherstel (restore) van de container of VM slagen zonder fouten.

---
id: virt-pve-host-upgrade-7-naar-8-checklist
title: Proxmox VE major upgrade veilig voorbereiden met pve7to8 en node-voor-node uitvoeren
category: virtualisatie
subcategory: Proxmox VE
description: Stapsgewijze checklist om een Proxmox VE 7-host of cluster veilig te controleren met pve7to8 en zonder dataverlies te upgraden naar Proxmox VE 8.
kind: procedure
platform: Proxmox VE 7 / 8
difficulty: gevorderd
tech: [Proxmox VE, Debian, Linux]
tags: [proxmox, upgrade, pve7to8, bookworm, apt, cluster, onderhoud, checklist]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-host-onderhoudsmodus-evacuatie-checklist, proxmox-storage-netwerk-cluster, virt-pve-cluster-certificaten-pvecm-updatecerts]
status: practice
errorcodes: []
source: Proxmox VE Wiki Upgrade 7 to 8 | https://pve.proxmox.com/wiki/Upgrade_from_7_to_8 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Proxmox VE 7.4-server (Debian 11 Bullseye) gecontroleerd upgraden naar Proxmox VE 8 (Debian 12 Bookworm). Door vooraf `pve7to8 --full` te draaien, recente back-ups te verifiëren en nodes één voor één te evacueren en upgraden, voorkom je downtime en gebroken pakketafhankelijkheden.

## Architectuur en kernbegrippen

Een major upgrade vervangt niet alleen Proxmox-pakketten, maar ook de volledige onderliggende Debian-release, kernel, QEMU, Corosync en (indien aanwezig) Ceph. Proxmox levert het diagnosetool `pve7to8` mee om bekende valkuilen — zoals verouderde Ceph-versies (moet eerst op Quincy), te weinig vrije ruimte op `/`, of conflicterende repositories — vooraf aan het licht te brengen.

In een cluster voer je de upgrade altijd **node voor node** uit terwijl alle VM's en containers naar andere nodes zijn gemigreerd. Zorg dat alle nodes eerst op de nieuwste Proxmox VE 7.4-updates staan voordat je de eerste node overzet naar versie 8.

| Fase | Kritieke voorwaarde | Controlecommando |
| --- | --- | --- |
| 1. Voorbereiding | Alle VM's geback-upt, laatste PVE 7.4 geïnstalleerd | `pveversion -v` en back-uplogs |
| 2. Pre-flight check | `0 FAILURES` in `pve7to8 --full` | `pve7to8 --full` |
| 3. Evacuatie | Node leeg (VM's gemigreerd) en HA in maintenance | `ha-manager crm-command node-maintenance enable <node>` |
| 4. Repo & Upgrade | Bullseye vervangen door Bookworm + `non-free-firmware` | `apt update && apt dist-upgrade` |
| 5. Afronding | Herstart naar nieuwe kernel + clusterstatus gezond | `uname -r`, `pveversion`, `pvecm status` |

## Stappenplan voor een veilige upgrade

Controleer eerst de huidige versie, vrije schijfruimte (minimaal 5 GiB op `/`) en draai de volledige pre-flight controle:

```bash safe
pveversion -v
df -h / /boot
pvecm status
pve7to8 --full
```

Los alle gerapporteerde `FAIL`-meldingen van `pve7to8 --full` op. Werk daarna de node eerst volledig bij binnen PVE 7.4 en zet in een HA-cluster de node in onderhoudsmodus (vervang `pve01` door de nodenaam):

```bash change admin
apt update
apt dist-upgrade
ha-manager crm-command node-maintenance enable pve01
```

Pas de Debian- en Proxmox-repositories aan van `bullseye` naar `bookworm` (voeg voor Debian 12 ook `non-free-firmware` toe waar nodig) en start de upgrade in een `tmux`- of lokale consolesessie zodat een verbroken SSH-verbinding de upgrade niet afbreekt:

```bash change admin
sed -i 's/bullseye/bookworm/g' /etc/apt/sources.list
sed -i 's/bullseye/bookworm/g' /etc/apt/sources.list.d/pve-enterprise.list
apt update
apt dist-upgrade
```

Herstart de node na afronding, verifieer de nieuwe kernel en hef de onderhoudsmodus op:

```bash change admin
systemctl reboot
```

Na de herstart:

```bash change admin
ha-manager crm-command node-maintenance disable pve01
```

## Voorbeeld

Samenvatting van `pve7to8 --full` op een upgrade-klare node:

```text output
= SUMMARY =

TOTAL:    42
PASSED:   40
SKIPPED:  2
WARNINGS: 0
FAILURES: 0
```

En verificatie van de geüpgradede versie na herstart:

```text output
root@pve01:~# pveversion
pve-manager/8.3.2/3e76eec21c4a14a7 (running kernel: 6.8.12-5-pve)
```

## Veelvoorkomende fouten

- **Upgraden zonder `tmux` of fysieke console (IPMI/iDRAC)**: Als netwerkinterfaces tijdens `apt dist-upgrade` kort herstarten en SSH wegvalt, blijft `dpkg` halverwege hangen.
- **Ceph Pacific niet eerst naar Quincy upgraden**: Proxmox VE 8 vereist minimaal Ceph 17 (Quincy). Een directe upgrade vanaf Ceph 16 (Pacific) wordt geblokkeerd en kan Ceph-daemons ontregelen.
- **Vergeten de `pve-no-subscription` of Ceph-repository aan te passen**: Een gemengde `bullseye`/`bookworm` configuratie in `/etc/apt/sources.list.d/` leidt tot gebroken pakketten of verwijdering van `proxmox-ve`.
- **Ongezien `Enter` drukken bij configuratieprompts (`/etc/issue`, `lvm.conf`, `sshd_config`)**: Lees elke `ucf`/`dpkg`-prompt zorgvuldig; eigen aangepaste netwerk- of SSH-instellingen mogen niet blind worden overschreven.

## Controle achteraf

- `pveversion` toont een 8.x-versie met een bijbehorende 6.x PVE-kernel (`uname -r`).
- `pvecm status` bevestigt dat de node weer lid is van het cluster met `Quorate: Yes`.
- `systemctl --failed` geeft geen mislukte systeemdiensten terug en een testmigratie van een VM terug naar de geüpgradede node slaagt foutloos.
