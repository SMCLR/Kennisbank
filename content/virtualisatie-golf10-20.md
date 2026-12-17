---
id: virt-kvm-virsh-xml-dumpxml-edit-patronen
title: Libvirt domein-XML veilig inspecteren en aanpassen met virsh dumpxml, virsh edit en virt-xml
category: virtualisatie
subcategory: KVM en libvirt
description: Praktische patronen om libvirt domein-XML veilig te bekijken, te back-uppen, te valideren en zonder corruptie aan te passen.
kind: procedure
platform: Linux / KVM
difficulty: gemiddeld
tech: [KVM, libvirt, QEMU]
tags: [kvm, libvirt, virsh, xml, dumpxml, virt-xml, domain-xml, configuratiebeheer]
wp: [B1-K2-W1, P2-K1-W2]
related: [kvm-libvirt-virsh-basis, virt-kvm-disaster-recovery-xml-disk-restore, libvirt-cpu-numa-afstemming]
status: practice
errorcodes: []
source: libvirt Domain XML format | https://libvirt.org/formatdomain.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke KVM-VM onder libvirt wordt beschreven door een domein-XML-bestand. Rechtstreeks bewerken van bestanden onder `/etc/libvirt/qemu/` wordt sterk afgeraden, omdat `libvirtd` of `virtqemud` die wijzigingen niet automatisch inleest of zelfs overschrijft. Met `virsh dumpxml`, `virsh edit`, `virt-xml-validate` en `virt-xml` pas je VM-definities veilig, gevalideerd en reproduceerbaar aan.

## Live versus inactieve XML en gereedschappen

Libvirt beheert twee weergaven van een draaiende VM: de **live XML** (huidige runtime-toestand inclusief dynamische poorten, aliassen en hotplugged apparaten) en de **inactive XML** (de persistente configuratie die bij de volgende koude start actief wordt).

| Commando of optie | Werking | Validatie | Wanneer gebruiken |
| --- | --- | --- | --- |
| `virsh dumpxml <vm>` | Toont huidige live XML van draaiende VM (of persistent bij uitgeschakelde VM) | Alleen lezen | Inspectie van actuele runtime-instellingen |
| `virsh dumpxml --inactive <vm>` | Toont persistente definitie zonder runtime-velden | Alleen lezen | Back-ups, versiebeheer en vergelijken |
| `virsh edit <vm>` | Opent persistente XML in `$EDITOR` en definieert deze opnieuw bij opslaan | Automatische schemacontrole | Handmatige aanpassingen op één VM |
| `virt-xml <vm> --edit ...` | Past specifieke XML-velden scriptbaar aan via CLI-vlaggen | Automatisch via libvirt API | Automatisering, Ansible en bulk-wijzigingen |
| `virt-xml-validate <bestand>` | Controleert een XML-bestand tegen het libvirt RelaxNG-schema | Strikt schema | Controle vóór `virsh define` |

## Configuratie en commando's

Maak altijd eerst een back-up van de persistente domein-XML en inspecteer een specifiek onderdeel met `--xpath`:

```bash safe
virsh dumpxml --inactive app01 > /tmp/app01-backup.xml
virsh dumpxml app01 --xpath '//devices/disk'
virt-xml-validate /tmp/app01-backup.xml
```

Pas de XML interactief aan met `virsh edit` of geautomatiseerd met `virt-xml`. Met `--print-diff` zie je eerst exact welke regels wijzigen voordat je ze toepast:

```bash change admin
virt-xml app01 --edit --vcpus 4 --print-diff --dry-run
virt-xml app01 --edit --vcpus 4 --confirm
virsh edit app01
```

Herstel een back-up of pas een extern gevalideerd XML-bestand toe via `virsh define`:

```bash change admin
virt-xml-validate /tmp/app01-backup.xml
virsh define /tmp/app01-backup.xml
```

## Voorbeeld

Uitvoer van `virt-xml --print-diff` bij het verhogen van vCPU's en inschakelen van `discard='unmap'` op een schijf:

```text output
--- Original XML
+++ Altered XML
@@ -6,7 +6,7 @@
   <memory unit='KiB'>4194304</memory>
   <currentMemory unit='KiB'>4194304</currentMemory>
-  <vcpu placement='static'>2</vcpu>
+  <vcpu placement='static'>4</vcpu>
   <os>
     <type arch='x86_64' machine='pc-q35-8.2'>hvm</type>
   </os>
```

## Veelvoorkomende fouten

- **Rechtstreeks `/etc/libvirt/qemu/app01.xml` bewerken met `vi`**: De libvirt-daemon houdt de definitie in het geheugen en overschrijft handmatige bestandsbewerkingen zodra de VM wordt aangepast of gestopt.
- **Vergeten dat wijzigingen pas na een volledige power-off actief worden**: Een gewone `reboot` binnen het gast-OS laadt de nieuwe persistente XML niet opnieuw in. Voer `virsh shutdown` gevolgd door `virsh start` uit (of gebruik `--update` waar hotplug ondersteund is).
- **Live XML terugzetten op een andere host**: Een dump zonder `--inactive` bevat runtime-attributen zoals `id='7'` en dynamische SPICE/VNC-poorten die conflicten geven bij `virsh define`.
- **Onbekende elementen toevoegen zonder schemacontrole**: Als `virsh edit` een validatiefout meldt, sla je met `y` (opnieuw bewerken) geen kapotte definitie op; negeer schemacontroles niet.

## Controle achteraf

- `virt-xml-validate` retourneert `validates` voor je geëxporteerde XML-back-up.
- `diff -u /tmp/app01-backup.xml <(virsh dumpxml --inactive app01)` toont uitsluitend de bedoelde wijziging.
- Na een volledige herstart (`virsh shutdown` en `virsh start`) komen de waarden in `virsh dominfo app01` overeen met de nieuwe persistente configuratie.

---
id: virt-kvm-storage-lvm-thin-vs-qcow2-raw
title: Opslagbackends in KVM vergelijken: raw, QCOW2, LVM-thin en ZFS zvols
category: virtualisatie
subcategory: Opslag
description: Technische vergelijking tussen raw-bestanden, QCOW2, LVM-thin logical volumes en ZFS zvols voor KVM-schijfprestaties, snapshots en thin provisioning.
kind: concept
platform: Linux / KVM
difficulty: gemiddeld
tech: [KVM, libvirt, LVM, ZFS]
tags: [kvm, storage, raw, qcow2, lvm-thin, zfs, zvol, thin-provisioning, snapshots]
wp: [B1-K2-W1, P2-K1-W1]
related: [libvirt-storage-pools-volumes-beheer, virtualisatie-kvm-qcow2-snapshots-backing-files-uitleg, virt-kvm-virtio-blk-vs-virtio-scsi]
status: practice
errorcodes: []
source: libvirt Storage Management | https://libvirt.org/storage.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De keuze van de opslagbackend bepaalt direct de IOPS, latency, schijfruimte-efficiëntie en snapshotmogelijkheden van KVM-VM's. Dit artikel vergelijkt de vier meest gebruikte opslagvormen op een Linux KVM-host: bestandgebaseerde **raw**- en **QCOW2**-images versus blockgebaseerde **LVM-thin**-volumes en **ZFS zvols**.

## Architectuur en kernbegrippen

Bestandgebaseerde opslag (`raw` en `qcow2`) draait op een host-bestandssysteem zoals XFS of ext4. Dat maakt kopiëren en migreren eenvoudig, maar voegt een extra bestandssysteemlaag toe. Blockgebaseerde opslag (`LVM-thin` en `ZFS zvol`) presenteert direct een blockdevice (`/dev/vg0/vm-disk` of `/dev/zvol/rpool/vm-disk`) aan QEMU, wat overhead vermindert en snapshots op opslaglaagniveau mogelijk maakt.

| Eigenschap | Raw-bestand | QCOW2-bestand | LVM-thin LV | ZFS zvol |
| --- | --- | --- | --- | --- |
| Type opslag | Bestand (XFS/ext4) | Bestand (XFS/ext4) | Blockdevice (dm-thin) | Blockdevice (ZFS) |
| Thin provisioning | Alleen via sparse file | Ja (standaard) | Ja (thin pool) | Ja (`-s` sparse) |
| Snapshots | Nee (extern via host-FS) | Ja (intern en extern) | Ja (instant CoW) | Ja (atomair, `zfs send`) |
| I/O-overhead | Zeer laag | Gemiddeld (metadata-lookup) | Laag | Laag tot gemiddeld (ARC/CoW) |
| Compressie / Checksums | Nee | Optioneel (alleen compressie) | Nee | Ja (LZ4/ZSTD + end-to-end) |
| Beste inzetgebied | Maximale eenvoud op FS | Labs, templates, backing files | Productie-VM's op lokale RAID | Dataintegriteit, replicatie |

## Configuratie en commando's

Inspecteer bestaande images, LVM-thin pools en ZFS zvols op de KVM-host:

```bash safe
qemu-img info /var/lib/libvirt/images/web01.qcow2
lvs -a -o vg_name,lv_name,lv_size,data_percent,metadata_percent
zfs list -t volume -o name,volsize,used,volblocksize,compression
```

Maak naar keuze een QCOW2-image met vooraf toegewezen metadata, een LVM-thin volume of een ZFS zvol aan voor een KVM-gast:

```bash change admin
qemu-img create -f qcow2 -o preallocation=metadata,cluster_size=64k /var/lib/libvirt/images/db01.qcow2 80G
lvcreate -V 80G -T vg_vm/thinpool0 -n db01-root
zfs create -s -V 80G -o volblocksize=16k -o compression=lz4 tank/vm/db01-root
```

## Voorbeeld

Uitvoer van `lvs` en `zfs list` op een KVM-host waar LVM-thin en ZFS naast elkaar draaien:

```text output
  VG    LV        LSize   Data%  Meta%
  vg_vm thinpool0 500.00g 24.60  11.20
  vg_vm db01-root  80.00g 18.45

NAME               VOLSIZE  USED  VOLBLOCKSIZE  COMPRESSION
tank/vm/db01-root      80G 14.2G           16K          lz4
```

## Veelvoorkomende fouten

- **LVM-thin pool tot 100% laten vollopen**: Wanneer de onderliggende thin pool of metadata-LV volraakt, raken alle gekoppelde VM's direct in read-only of I/O-error. Stel `thin_pool_autoextend_threshold` in `/etc/lvm/lvm.conf` in en monitor `Data%` en `Meta%`.
- **Verkeerde `volblocksize` bij ZFS zvols**: Een standaard 8K of 16K `volblocksize` op RAIDZ met grote records kan aanzienlijke *write amplification* en ruimteverlies veroorzaken; stem `volblocksize` af op de workload (bijv. 8K voor PostgreSQL, 16K voor InnoDB) en RAID-topologie.
- **QCOW2 op een Copy-on-Write bestandssysteem (zoals Btrfs of ZFS) plaatsen**: Dubbele CoW veroorzaakt ernstige fragmentatie en slechte schrijfprestaties. Gebruik op ZFS liever een `zvol` of schakel op Btrfs `chattr +C` in voor de image-map.
- **Verkeerde cachemodus kiezen**: Gebruik bij blockdevices (`LVM-thin` en `raw`) bij voorkeur `cache='none'` en `io='native'` voor directe I/O zonder dubbele page-cache op de host.

## Controle achteraf

- Controleer in `virsh dumpxml <vm> --xpath '//devices/disk'` of `type='block'` wordt gebruikt voor LVM-thin/zvol en `type='file'` voor raw/QCOW2.
- Verifieer met `lvs` of `zpool list` dat er voldoende vrije ruimte overblijft voor thin provisioning en snapshots (minimaal 20% vrij op ZFS).
- Test met `fio` in de gast of random 4K IOPS en latency binnen de verwachting van de onderliggende schijven vallen.

---
id: virt-kvm-ballooning-virtio-mem-geheugen
title: Geheugen dynamisch aanpassen in KVM met virtio-balloon en modern virtio-mem
category: virtualisatie
subcategory: KVM en libvirt
description: Verschil tussen virtio-balloon en virtio-mem in KVM en hoe je VM-geheugen veilig en granulair dynamisch schaalt met libvirt.
kind: concept
platform: Linux / KVM
difficulty: gevorderd
tech: [KVM, QEMU, libvirt]
tags: [kvm, qemu, virtio-balloon, virtio-mem, geheugenbeheer, memory-hotplug, overcommit, libvirt]
wp: [B1-K2-W2, P2-K1-W2]
related: [virtualisatie-ballooning-memory-overcommit-risicos, virt-kvm-hugepages-transparent-vs-static, virt-kvm-virsh-xml-dumpxml-edit-patronen]
status: practice
errorcodes: []
source: QEMU virtio-mem Documentation | https://www.qemu.org/docs/master/system/devices/virtio-mem.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In virtualisatie-omgevingen verandert de geheugenbehoefte van werkbelastingen over tijd. Traditioneel loste KVM dit op met `virtio-balloon`, maar modernere Linux- en QEMU-versies ondersteunen `virtio-mem`. Dit artikel legt het architecturale verschil uit en laat zien hoe je beide mechanismen configureert en veilig gebruikt.

## Architectuur en kernbegrippen

Bij **virtio-balloon** alloceert een driver in het gast-OS geheugenpagina's (4 KiB) en geeft deze terug aan de host. De gast blijft echter denken dat het totale fysieke RAM-geheugen groot is, waardoor de Linux-kernel en applicaties hun cache- en OOM-berekeningen op een vertekend totaal baseren. Daarnaast werkt `virtio-balloon` slecht samen met HugePages en NUMA.

**virtio-mem** is een paravirtueel geheugenapparaat dat per NUMA-node in vaste blokken (bijvoorbeeld 2 MiB) geheugen daadwerkelijk online of offline brengt via de Linux memory hotplug-subsysteem. De gast ziet exact het beschikbare geheugen, NUMA-lokaliteit blijft behouden en HugePages blijven ondersteund.

| Kenmerk | `virtio-balloon` | `virtio-mem` |
| --- | --- | --- |
| Mechanisme | Driver claimt pagina's binnen bestaande RAM | Hotplug/unplug van geheugenblokken per apparaat |
| Zichtbaar RAM in gast (`free -h`) | Blijft gelijk (balloon telt als 'used') | Groeit en krimpt realistisch mee |
| NUMA-ondersteuning | Beperkt / niet NUMA-bewust | Volledig per NUMA-node toewijsbaar |
| Compatibiliteit met HugePages | Slecht (breekt 2M/1G pagina's op) | Goed (werkt met blokgrootte >= 2 MiB) |
| Gast-OS ondersteuning | Linux en Windows (virtio-win) | Moderne Linux-kernels (>= 5.8) |
| Libvirt commando | `virsh setmem` | `virsh update-memory-device` |

## Configuratie en commando's

Controleer de actuele geheugen- en balloon-statistieken van een draaiende VM:

```bash safe
virsh dommemstat app01
virsh dumpxml app01 --xpath '//devices/memballoon | //devices/memory'
```

Voor `virtio-balloon` kun je geheugen live terugbrengen of verhogen tot het geconfigureerde maximum:

```bash change admin
virsh setmem app01 4G --live
```

Voor `virtio-mem` voeg je in de domein-XML (via `virsh edit app01`) `<maxMemory>` en een `<memory model='virtio-mem'>` apparaat toe, gekoppeld aan NUMA-node 0:

```xml
<maxMemory slots='16' unit='GiB'>16</maxMemory>
<memory model='virtio-mem'>
  <target>
    <size unit='GiB'>8</size>
    <node>0</node>
    <block unit='MiB'>2</block>
    <requested unit='GiB'>2</requested>
  </target>
</memory>
```

Pas het gevraagde `virtio-mem`-geheugen daarna live aan zonder herstart:

```bash change admin
virsh update-memory-device app01 --requested-size 4G --live
```

## Voorbeeld

Uitvoer van `virsh dommemstat app01` bij een VM met actieve memory-statistieken (`<stats period='10'/>`):

```text output
actual 4194304
swap_in 0
swap_out 0
major_fault 142
minor_fault 892310
unused 1945600
available 4012032
usable 2610176
last_update 1796941210
rss 2418688
```

## Veelvoorkomende fouten

- **Geheugen met `virtio-balloon` agressief onder het actieve werkgeheugen drukken**: Als de balloon-driver meer geheugen claimt dan vrij is, triggert het gast-OS swap-storms of de OOM-killer waardoor databases crashen.
- **`virtio-mem` toevoegen zonder `<cpu><numa>`-topologie**: Libvirt vereist een expliciete NUMA-celdefinitie in de domein-XML voordat een `virtio-mem`-apparaat aan `<node>0</node>` gekoppeld kan worden.
- **Onjuiste blokgrootte kiezen bij HugePages**: Als de host 2 MiB HugePages gebruikt, moet `<block unit='MiB'>2</block>` (of een veelvoud) zijn ingesteld om memory-unplug te laten slagen.
- **`stats period` vergeten bij `virtio-balloon`**: Zonder `<stats period='10'/>` in het `<memballoon>`-element rapporteert `virsh dommemstat` geen `unused` of `usable` gastgeheugen.

## Controle achteraf

- Controleer in de gast met `free -h` en `lsmem` of het nieuwe geheugenblok als `online` wordt weergegeven (bij `virtio-mem`).
- Controleer op de host met `virsh dumpxml app01 --xpath '//devices/memory/target'` of `<current>` gelijk is geworden aan `<requested>`.
- Verifieer met `dmesg | grep -i -E 'virtio_mem|oom'` in de gast dat er geen OOM-meldingen zijn opgetreden.

---
id: virt-kvm-hugepages-transparent-vs-static
title: Static HugePages versus Transparent HugePages (THP) voor KVM-hosts met zware databases
category: virtualisatie
subcategory: KVM en libvirt
description: Hoe je Static HugePages configureert op een KVM-host, waarom dit beter is dan THP voor database-VM's en hoe je dit koppelt in libvirt.
kind: procedure
platform: Linux / KVM
difficulty: gevorderd
tech: [KVM, Linux, libvirt]
tags: [kvm, hugepages, thp, transparent-hugepages, static-hugepages, tlb, performance, database]
wp: [B1-K2-W2, P2-K1-W2]
related: [libvirt-cpu-numa-afstemming, virt-kvm-ballooning-virtio-mem-geheugen, virt-kvm-virt-top-domstats-monitoring]
status: practice
errorcodes: []
source: Linux Kernel HugeTLB Pages | https://docs.kernel.org/admin-guide/mm/hugetlbpage.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard beheert Linux geheugen in pagina's van 4 KiB. Bij grote KVM-VM's met 64 GiB of meer RAM (zoals PostgreSQL-, Oracle- of SAP-databases) veroorzaakt dat miljoenen paginatabel-entries en veel *TLB misses* (*Translation Lookaside Buffer*). Door **Static HugePages** (2 MiB of 1 GiB) te gebruiken in plaats van alleen **Transparent HugePages (THP)** verlaag je de CPU-overhead en voorkom je latency-pieken door geheugendefragmentatie.

## Architectuur en kernbegrippen

**Transparent HugePages (THP)** proberen automatisch 4 KiB-pagina's samen te voegen tot 2 MiB-pagina's via de `khugepaged`-kernelthread. Dat werkt zonder configuratie, maar bij hoge geheugendruk veroorzaakt synchrone defragmentatie merkbare *stalls* in database-VM's. **Static HugePages** worden bij voorkeur al bij het opstarten van de host gereserveerd in een aparte pool (`hugetlbfs`), worden nooit naar swap geschreven en zijn direct aaneengesloten beschikbaar voor QEMU.

| Aspect | Transparent HugePages (THP) | Static HugePages (2 MiB / 1 GiB) |
| --- | --- | --- |
| Reservering | Dynamisch door kernel (`khugepaged`) | Vooraf gereserveerd bij boot of via sysctl |
| Paginagrootte | Alleen 2 MiB (op x86_64) | 2 MiB of 1 GiB |
| Swap-gedrag | Kan worden gesplitst en geswapt | Nooit geswapt (gepind in fysiek RAM) |
| Latency-voorspelbaarheid | Kans op stalls door defragmentatie | Zeer hoog en voorspelbaar |
| Flexibiliteit / overcommit | Hoog (host kan RAM hergebruiken) | Laag (gereserveerd RAM is exclusief voor HugePages) |
| Aanbevolen voor | Algemene werkbelastingen (`madvise`) | Zware databases, DPDK, low-latency VM's |

## Stappenplan

Controleer eerst de huidige HugePages- en THP-status op de KVM-host:

```bash safe
grep -i huge /proc/meminfo
cat /sys/kernel/mm/transparent_hugepage/enabled
cat /sys/kernel/mm/transparent_hugepage/defrag
```

Reserveer bijvoorbeeld 32 GiB aan 1 GiB Static HugePages persistent via de kernel-bootparameters in `/etc/default/grub` en zet THP op `madvise` om ongewenste defragmentatie voor andere processen te beperken:

```bash change admin
sed -i 's/GRUB_CMDLINE_LINUX="\(.*\)"/GRUB_CMDLINE_LINUX="\1 default_hugepagesz=1G hugepagesz=1G hugepages=32 transparent_hugepage=madvise"/' /etc/default/grub
update-grub
```

Voor 2 MiB HugePages zonder directe herstart kun je een pool ook via `sysctl` configureren (bijv. 16384 pagina's = 32 GiB):

```bash change admin
echo "vm.nr_hugepages = 16384" > /etc/sysctl.d/90-kvm-hugepages.conf
sysctl --system
```

Koppel de Static HugePages aan een specifieke VM in de domein-XML via `virsh edit db01`:

```xml
<memory unit='GiB'>32</memory>
<memoryBacking>
  <hugepages>
    <page size='1' unit='GiB'/>
  </hugepages>
  <locked/>
</memoryBacking>
```

Herstart de libvirt-daemon indien de hugetlbfs-mount nieuw is aangemaakt, en start daarna de VM:

```bash change admin
systemctl restart libvirtd
virsh start db01
```

## Voorbeeld

Uitvoer van `/proc/meminfo` op een host waar 32 GiB aan 1 GiB Static HugePages is gereserveerd en volledig door `db01` wordt gebruikt:

```text output
AnonHugePages:         0 kB
ShmemHugePages:        0 kB
HugePages_Total:      32
HugePages_Free:        0
HugePages_Rsvd:        0
HugePages_Surp:        0
Hugepagesize:    1048576 kB
Hugetlb:        33554432 kB
```

## Veelvoorkomende fouten

- **Te veel RAM reserveren als Static HugePages**: Static HugePages zijn onbeschikbaar voor het host-OS, ZFS ARC en gewone processen. Laat altijd voldoende regulier RAM over voor de host (minimaal 8-16 GiB op grote servers).
- **1 GiB HugePages via `sysctl` proberen te reserveren na boot**: Door geheugenfragmentatie lukt het reserveren van aaneengesloten 1 GiB-blokken meestal alleen via kernel-bootparameters (`hugepagesz=1G hugepages=32`).
- **NUMA-balans vergeten**: Als een 2-socket host 32 GiB HugePages gelijk verdeelt (16 GiB per NUMA-node), kan een VM van 24 GiB zonder gesplitste NUMA-configuratie mislukken bij het starten.
- **VM start niet met `unable to map backing store`**: Controleer of `HugePages_Free` groot genoeg is en of het `<page size='...'/>` exact overeenkomt met een geconfigureerde `hugetlbfs`-grootte.

## Controle achteraf

- `grep HugePages_ /proc/meminfo` laat zien dat `HugePages_Free` na het starten van de VM exact met het toegewezen aantal pagina's is gedaald.
- `cat /sys/kernel/mm/transparent_hugepage/enabled` toont `[madvise]` als actief.
- `virsh dumpxml db01 --xpath '//memoryBacking'` bevestigt dat `<hugepages>` actief is in de draaiende VM.

---
id: virt-kvm-virtio-blk-vs-virtio-scsi
title: VirtIO-blk versus VirtIO-SCSI (met TRIM/discard en multi-queue) kiezen voor KVM-schijven
category: virtualisatie
subcategory: Opslag
description: Wanneer kies je VirtIO-blk en wanneer VirtIO-SCSI in KVM, inclusief configuratie van discard/unmap, IOThreads en multi-queue.
kind: concept
platform: Linux / KVM
difficulty: gemiddeld
tech: [KVM, QEMU, libvirt]
tags: [kvm, virtio-blk, virtio-scsi, discard, trim, unmap, iothread, multi-queue, storage]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-kvm-storage-lvm-thin-vs-qcow2-raw, libvirt-storage-pools-volumes-beheer, virt-kvm-virsh-xml-dumpxml-edit-patronen]
status: practice
errorcodes: []
source: libvirt Domain XML Disks | https://libvirt.org/formatdomain.html#hard-drives-floppy-disks-cdroms | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor hoge schijfprestaties onder KVM gebruik je paravirtuele drivers in plaats van geëmuleerde IDE- of SATA-controllers. De twee moderne keuzes zijn **VirtIO-blk** (`vd*`) en **VirtIO-SCSI** (`sd*`). Dit artikel helpt je de juiste controller te kiezen en correct in te richten voor TRIM/discard en multi-queue I/O.

## Architectuur en kernbegrippen

**VirtIO-blk** koppelt elke virtuele schijf als een eigen PCI-apparaat rechtstreeks aan de virtio-laag. Dit zorgt voor een zeer kort I/O-pad met minimale CPU-overhead. Sinds QEMU 4.0+ en Linux 5.0+ ondersteunt ook VirtIO-blk `discard='unmap'` en meerdere queues (`queues`), maar elke schijf gebruikt een eigen PCI-slot (beperkt tot circa 28-32 apparaten zonder extra PCIe-bridges).

**VirtIO-SCSI** biedt een volledige paravirtuele SCSI-controller waaraan honderden schijven en LUN's kunnen hangen. Het ondersteunt het volledige SCSI-commando-arsenaal, zoals SCSI-passthrough (`lun`), geavanceerde UNMAP/WRITE SAME-commando's, en consistente `/dev/sd*`-naamgeving met `wwn`- of `serial`-identificatie.

| Eigenschap | VirtIO-blk (`vda`) | VirtIO-SCSI (`sda`) |
| --- | --- | --- |
| I/O-pad en overhead | Zeer kort, laagste CPU-overhead | Iets meer overhead (SCSI-laag) |
| Maximaal aantal schijven | Beperkt door PCI-slots (~28) | Honderden schijven per controller |
| TRIM / `discard='unmap'` | Ja (moderne QEMU/Linux) | Ja (volwassen en breed ondersteund) |
| Multi-queue en IOThreads | Per schijf (`queues` + `iothread`) | Op controller (`queues` + `iothread`) |
| SCSI passthrough / CD-ROM | Nee | Ja |
| Aanbevolen keuze | Standaard voor 1-4 snelle NVMe-achtige schijven | Veel schijven, thin-provisioning met TRIM, SAN/LUN |

## Configuratie en commando's

Controleer welke bus, controller en discard-opties een bestaande VM gebruikt:

```bash safe
virsh dumpxml app01 --xpath '//devices/controller[@type="scsi"] | //devices/disk'
```

Voorbeeld van een geoptimaliseerde **VirtIO-SCSI**-configuratie met IOThread, multi-queue (gelijk aan het aantal vCPU's, bijvoorbeeld 4) en `discard='unmap'` in de domein-XML (`virsh edit app01`):

```xml
<iothreads>1</iothreads>
<devices>
  <controller type='scsi' index='0' model='virtio-scsi'>
    <driver queues='4' iothread='1'/>
  </controller>
  <disk type='block' device='disk'>
    <driver name='qemu' type='raw' cache='none' io='native' discard='unmap'/>
    <source dev='/dev/vg_vm/app01-data'/>
    <target dev='sda' bus='scsi'/>
  </disk>
</devices>
```

Test na het herstarten van de VM binnen het gast-OS of TRIM/discard door de kernel wordt herkend en werkt:

```bash change admin
lsblk --discard
fstrim -av
```

## Voorbeeld

Uitvoer van `lsblk --discard` in een Linux-gast met correct geconfigureerde VirtIO-SCSI-schijf (`DISC-GRAN` en `DISC-MAX` zijn groter dan 0):

```text output
NAME   DISC-ALN DISC-GRAN DISC-MAX DISC-ZERO
sda           0        4K       1G         0
├─sda1        0        4K       1G         0
└─sda2        0        4K       1G         0
```

## Veelvoorkomende fouten

- **Vergeten dat overstappen van `vda` naar `sda` de bootloader of `/etc/fstab` kan breken**: Als de gast nog apparaatnamen zoals `/dev/vda1` gebruikt in plaats van `UUID=` of `PARTUUID=`, start het OS niet op na het wijzigen van `bus='virtio'` naar `bus='scsi'`.
- **`discard='unmap'` vergeten op het `<driver>`-element**: Zonder expliciete `discard='unmap'` negeert QEMU de TRIM-commando's uit het gast-OS, waardoor LVM-thin pools, ZFS zvols en QCOW2-bestanden blijven groeien na het verwijderen van bestanden.
- **IOThread toewijzen zonder `<iothreads>` bovenaan de XML**: Als `<driver iothread='1'/>` verwijst naar een niet-gedefinieerde IOThread, weigert libvirt de domeinconfiguratie op te slaan.
- **Windows-gast zonder `vioscsi`-driver overzetten**: Installeer eerst de `virtio-win`-drivers in Windows (of koppel tijdelijk een kleine dummy-SCSI-schijf) voordat je de opstartschijf omzet naar VirtIO-SCSI.

## Controle achteraf

- `lsblk --discard` in de gast toont niet-nul waarden onder `DISC-GRAN` en `DISC-MAX`.
- `virsh iothreadinfo app01` toont de actieve IOThread gekoppeld aan de VM.
- Na `fstrim -av` in de gast daalt `Data%` op een LVM-thin volume of `USED` op een ZFS zvol op de host.

---
id: virt-kvm-nested-kvm-intel-amd-parameters
title: Nested KVM inschakelen via kvm_intel en kvm_amd kernelparameters en controleren in de gast
category: virtualisatie
subcategory: KVM en libvirt
description: Stappenplan om nested hardwarevirtualisatie op Intel- en AMD-hosts permanent in te schakelen en door te geven aan KVM-gasten.
kind: procedure
platform: Linux / KVM
difficulty: gemiddeld
tech: [KVM, Linux, libvirt]
tags: [kvm, nested-virtualisatie, kvm-intel, kvm-amd, modprobe, host-passthrough, vmx, svm]
wp: [B1-K2-W1, P2-K1-W1]
related: [virtualisatie-nested-virtualisatie-labomgeving-opzetten, kvm-libvirt-virsh-basis, virt-kvm-virsh-xml-dumpxml-edit-patronen]
status: practice
errorcodes: []
source: Linux Kernel KVM Nested Virtualization | https://docs.kernel.org/virt/kvm/x86/nested-vmx.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Nested KVM** draai je een hypervisor (zoals KVM, Proxmox VE of ESXi) binnen een KVM-VM met volledige hardwareversnelling. Dit is onmisbaar voor testclusters, CI/CD-omgevingen en labopstellingen. Hiervoor moeten zowel de host-kernelmodule (`kvm_intel` of `kvm_amd`) als de CPU-configuratie van de gast-VM correct zijn ingesteld.

## Architectuur en kernbegrippen

Bij nested virtualisatie onderscheiden we drie lagen: **L0** (de fysieke KVM-host), **L1** (de gast-VM die zelf als hypervisor fungeert) en **L2** (de VM's die binnen L1 draaien). De L0-host moet de CPU-virtualisatie-extensies (`vmx` bij Intel, `svm` bij AMD) doorgeven aan L1. Dat gebeurt via de moduleparameter `nested=1` op L0 en de CPU-modus `host-passthrough` (of een specifiek model met expliciete `vmx`/`svm`-feature) in de libvirt-definitie van L1.

| Laag / Parameter | Intel (VT-x) | AMD (AMD-V) | Functie |
| --- | --- | --- | --- |
| Kernelmodule (L0) | `kvm_intel` | `kvm_amd` | Hardwarevirtualisatie-driver in Linux |
| Statusbestand (L0) | `/sys/module/kvm_intel/parameters/nested` | `/sys/module/kvm_amd/parameters/nested` | Geeft `Y`/`1` of `N`/`0` terug |
| CPU-vlag in gast (L1) | `vmx` | `svm` | Zichtbaar in `/proc/cpuinfo` van L1 |
| Aanbevolen libvirt CPU-mode | `host-passthrough` | `host-passthrough` | Geeft alle host-CPU-functies 1-op-1 door |

## Stappenplan

Controleer eerst op de L0-host welke CPU-module actief is en of `nested` al aan staat:

```bash safe
lscpu | grep -E 'Vendor ID|Virtualization'
cat /sys/module/kvm_intel/parameters/nested 2>/dev/null || cat /sys/module/kvm_amd/parameters/nested
```

Schakel nested virtualisatie permanent in via `/etc/modprobe.d/` (kies het juiste blok voor Intel of AMD). Zorg dat alle draaiende VM's op de host eerst gestopt zijn als je de module live wilt herladen:

```bash change admin
# Voor Intel-hosts:
echo "options kvm_intel nested=1" > /etc/modprobe.d/kvm-nested.conf
modprobe -r kvm_intel
modprobe kvm_intel

# Voor AMD-hosts:
echo "options kvm_amd nested=1" > /etc/modprobe.d/kvm-nested.conf
modprobe -r kvm_amd
modprobe kvm_amd
```

Stel de CPU-modus van de L1-gast (`lab-pve01`) in op `host-passthrough` met `virt-xml` (of via `virsh edit`):

```bash change admin
virt-xml lab-pve01 --edit --cpu host-passthrough
virsh shutdown lab-pve01
virsh start lab-pve01
```

Controleer vervolgens binnen de L1-gast of `/dev/kvm` aanwezig is en hardwarevirtualisatie werkt:

```bash safe
grep -E -c '(vmx|svm)' /proc/cpuinfo
ls -l /dev/kvm
virt-host-validate qemu
```

## Voorbeeld

Uitvoer van `virt-host-validate qemu` binnen de L1-gast zodra nested KVM actief is:

```text output
  QEMU: Checking for hardware virtualization                                 : PASS
  QEMU: Checking if device /dev/kvm exists                                   : PASS
  QEMU: Checking if device /dev/kvm is accessible                            : PASS
  QEMU: Checking if device /dev/vhost-net exists                             : PASS
  QEMU: Checking if device /dev/net/tun exists                               : PASS
```

## Veelvoorkomende fouten

- **`modprobe -r kvm_intel` faalt met `Module kvm_intel is in use`**: Er draait nog minstens één QEMU/KVM-proces op de host. Stop eerst alle VM's (`virsh list`) of herstart de L0-host na het aanmaken van `/etc/modprobe.d/kvm-nested.conf`.
- **Alleen `nested=1` op L0 aanzetten, maar gast op `host-model` of generieke `qemu64` laten staan**: Zonder `host-passthrough` (of expliciete `<feature policy='require' name='vmx'/>`) krijgt L1 de CPU-vlag niet te zien en ontbreekt `/dev/kvm`.
- **Live-migratie proberen met `host-passthrough` tussen ongelijke CPU's**: `host-passthrough` bindt de L1-VM aan de exacte CPU-functies van de L0-host; live-migratie vereist identieke CPU-modellen op bron en doel.
- **L2-prestaties onderschatten**: Nested virtualisatie introduceert extra VM-exits. Gebruik altijd VirtIO-drivers voor schijf en netwerk in zowel L1 als L2 om overhead te beperken.

## Controle achteraf

- Op L0 retourneert `/sys/module/kvm_intel/parameters/nested` (of `kvm_amd`) de waarde `Y` of `1`.
- Binnen L1 geeft `grep -E -c '(vmx|svm)' /proc/cpuinfo` het aantal vCPU's terug (> 0).
- Binnen L1 bestaat `/dev/kvm` en start een L2-test-VM zonder terug te vallen op trage software-emulatie (TCG).

---
id: virt-kvm-hook-scripts-libvirt-qemu
title: Libvirt QEMU-hooks (/etc/libvirt/hooks/qemu) gebruiken voor automatische portforwarding en firewallregels
category: virtualisatie
subcategory: KVM en libvirt
description: Hoe je met /etc/libvirt/hooks/qemu automatisch nftables-portforwarding of firewallregels toepast en opruimt bij het starten en stoppen van KVM-VM's.
kind: procedure
platform: Linux / KVM
difficulty: gevorderd
tech: [KVM, libvirt, nftables]
tags: [kvm, libvirt, hooks, qemu-hook, portforwarding, nftables, nat, automatisering]
wp: [B1-K2-W2, P2-K1-W2]
related: [kvm-libvirt-virsh-basis, virt-kvm-virsh-xml-dumpxml-edit-patronen, libvirt-live-migratie-virsh]
status: practice
errorcodes: []
source: libvirt Hooks for specific system management | https://libvirt.org/hooks.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard geeft een libvirt NAT-netwerk (`default`, meestal `192.168.122.0/24`) VM's wel uitgaande internettoegang, maar zijn diensten op de VM niet bereikbaar vanaf het externe netwerk. Met een **libvirt QEMU-hook** onder `/etc/libvirt/hooks/qemu` voeg je automatisch portforwarding- en firewallregels (via `nftables`) toe zodra een VM start, en ruim je die weer netjes op zodra de VM stopt of wanneer `libvirtd` herstart.

## Architectuur en kernbegrippen

Libvirt roept bij levenscyclusgebeurtenissen van een QEMU-domein het uitvoerbare script `/etc/libvirt/hooks/qemu` aan met vaste argumenten: `$1` (VM-naam), `$2` (operatie), `$3` (sub-operatie) en `$4` (extra argument). De volledige domein-XML wordt via `stdin` aangeboden.

| Argument / Operatie | Moment van aanroep | Typische actie in hook-script |
| --- | --- | --- |
| `prepare` / `begin` | Vóórdat het QEMU-proces start | Voorbereiden van apparaten, VFIO-binding |
| `start` / `begin` | Net voordat de VM daadwerkelijk opstart | Toevoegen van `nftables` DNAT- en forward-regels |
| `started` / `begin` | Direct nadat het QEMU-proces draait | Logging, externe registratie of monitoring-API |
| `stopped` / `end` | Nadat de VM volledig is gestopt | Verwijderen van firewall- en NAT-regels |
| `reconnect` / `begin` | Bij herstart van `libvirtd` met draaiende VM's | Herstellen van regels zodat verbindingen blijven werken |

## Stappenplan

Controleer eerst of de hook-map bestaat en of `nftables` actief is op de host:

```bash safe
ls -ld /etc/libvirt/hooks
systemctl is-active nftables
```

Maak de map aan, schrijf een idempotent hook-script in `/etc/libvirt/hooks/qemu` dat TCP-poort 8443 op de host doorstuurt naar `192.168.122.50:443` voor VM `web01`, en maak het uitvoerbaar:

```bash change admin
mkdir -p /etc/libvirt/hooks
cat <<'EOF' > /etc/libvirt/hooks/qemu
#!/usr/bin/env bash
set -euo pipefail

GUEST_NAME="$1"
OPERATION="$2"
TABLE="ip libvirt_portfwd"
HOST_PORT="8443"
GUEST_IP="192.168.122.50"
GUEST_PORT="443"

if [[ "$GUEST_NAME" != "web01" ]]; then
  exit 0
fi

ensure_table() {
  nft list table $TABLE >/dev/null 2>&1 || {
    nft add table $TABLE
    nft add chain $TABLE prerouting '{ type nat hook prerouting priority dstnat - 10; }'
    nft add chain $TABLE forward '{ type filter hook forward priority filter - 10; }'
  }
}

remove_rules() {
  nft list table $TABLE >/dev/null 2>&1 || return 0
  nft flush chain $TABLE prerouting
  nft flush chain $TABLE forward
}

case "$OPERATION" in
  start|reconnect)
    ensure_table
    remove_rules
    nft add rule $TABLE prerouting tcp dport $HOST_PORT dnat to ${GUEST_IP}:${GUEST_PORT}
    nft add rule $TABLE forward ip daddr $GUEST_IP tcp dport $GUEST_PORT accept
    ;;
  stopped)
    remove_rules
    ;;
esac
EOF
chmod 0755 /etc/libvirt/hooks/qemu
systemctl restart libvirtd
```

## Voorbeeld

Uitvoer van `nft list table ip libvirt_portfwd` nadat `virsh start web01` de hook automatisch heeft uitgevoerd:

```text output
table ip libvirt_portfwd {
	chain prerouting {
		type nat hook prerouting priority dstnat - 10; policy accept;
		tcp dport 8443 dnat to 192.168.122.50:443
	}

	chain forward {
		type filter hook forward priority filter - 10; policy accept;
		ip daddr 192.168.122.50 tcp dport 443 accept
	}
}
```

## Veelvoorkomende fouten

- **Libvirt-commando's (`virsh`) aanroepen binnen een hook-script**: Omdat de daemon wacht tot de hook eindigt, veroorzaakt een `virsh`-aanroep vanuit de hook een deadlock waardoor de VM blijft hangen.
- **Vergeten om `libvirtd` of `virtqemud` te herstarten na het aanmaken van het allereerste hook-script**: Libvirt controleert bij het starten of `/etc/libvirt/hooks/qemu` bestaat; daarna worden wijzigingen wel direct opgepikt.
- **Niet-idempotente regels schrijven**: Als je bij `start` en `reconnect` steeds `nft add rule` uitvoert zonder eerst op te schonen of een eigen tabel/chain te gebruiken, ontstaan dubbele firewallregels.
- **Syntaxfout of niet-nul exitcode in het script**: Als een `prepare`- of `start`-hook faalt (exitcode != 0), weigert libvirt de VM te starten. Test het script altijd handmatig met `bash -n /etc/libvirt/hooks/qemu`.

## Controle achteraf

- Start de VM met `virsh start web01` en controleer met `nft list table ip libvirt_portfwd` of beide regels actief zijn.
- Stop de VM met `virsh shutdown web01` en bevestig dat de chains weer leeg zijn.
- Controleer `journalctl -u libvirtd -n 30` op eventuele hook-foutmeldingen.

---
id: virt-incus-lxd-system-containers-vms
title: Incus (opvolger van LXD): systeemcontainers en KVM-VM's beheren vanuit één CLI en API
category: virtualisatie
subcategory: Containers
description: Architectuur en praktijkcommando's om met Incus zowel lichtgewicht Linux-systeemcontainers als volledige KVM-VM's te beheren.
kind: procedure
platform: Linux / Incus
difficulty: gemiddeld
tech: [Incus, LXC, KVM, Linux]
tags: [incus, lxd, systeemcontainers, kvm, vm, lxc, profiles, storage-pool]
wp: [B1-K2-W1, P2-K1-W1]
related: [kvm-libvirt-virsh-basis, virt-kvm-storage-lvm-thin-vs-qcow2-raw, libvirt-storage-pools-volumes-beheer]
status: practice
errorcodes: []
source: Incus Official Documentation | https://linuxcontainers.org/incus/docs/main/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

**Incus** is de door de Linux Containers-community onderhouden opvolger van LXD. Waar Docker zich richt op losse applicatiecontainers, beheert Incus **systeemcontainers** (volledige Linux-omgevingen met `systemd`, SSH en eigen init op de gedeelde host-kernel) én volwaardige **KVM/QEMU-VM's** vanuit één consistente CLI (`incus`), REST-API, profielsysteem en opslaglaag.

## Architectuur en kernbegrippen

De `incusd`-daemon orkestreert onder de motorkap `LXC` voor systeemcontainers en `QEMU/KVM` voor virtuele machines. Beide instantietypen delen dezelfde netwerkbridges (`incusbr0`), opslagpools (ZFS, LVM, Btrfs, Ceph of `dir`), snapshots en cloud-init-profielen.

| Aspect | Incus Systeemcontainer | Incus Virtuele Machine (`--vm`) |
| --- | --- | --- |
| Isolatielaag | Linux namespaces, cgroups, AppArmor/SELinux | Hardwarevirtualisatie via KVM/QEMU |
| Kernel | Deelt de host-kernel | Eigen gast-kernel (Linux of Windows) |
| Opstarttijd en overhead | < 2 seconden, vrijwel geen RAM-overhead | 5-15 seconden, vast gereserveerd RAM |
| Beheercommando | `incus launch images:debian/12 c1` | `incus launch images:debian/12 vm1 --vm` |
| Live toegang zonder SSH | `incus exec c1 -- bash` | `incus exec vm1 -- bash` (via `incus-agent`) |
| Beste inzetgebied | Hoge dichtheid Linux-services en labs | Andere OS'en, eigen kernelmodules, strikte isolatie |

## Stappenplan

Initialiseer Incus op een nieuw geïnstalleerde Linux-host (bijvoorbeeld met een ZFS- of LVM-pool en een standaard bridge-netwerk) en controleer de status:

```bash change admin
incus admin init --minimal
```

Inspecteer beschikbare pools, netwerken en profielen:

```bash safe
incus storage list
incus network list
incus profile show default
```

Start een Debian-systeemcontainer en een KVM-VM met aangepaste limieten, en maak direct een snapshot:

```bash change admin
incus launch images:debian/12 app-ct -c limits.cpu=2 -c limits.memory=2GiB
incus launch images:debian/12 db-vm --vm -c limits.cpu=4 -c limits.memory=4GiB -d root,size=40GiB
incus snapshot create db-vm pre-upgrade
```

Open een shell in een container of VM en bekijk het overzicht van alle instanties:

```bash safe
incus list
incus exec app-ct -- hostnamectl
```

## Voorbeeld

Uitvoer van `incus list` met een draaiende systeemcontainer en KVM-VM naast elkaar:

```text output
+--------+---------+----------------------+-----------------------------------------------+-----------------+-----------+
|  NAME  |  STATE  |         IPV4         |                     IPV6                      |      TYPE       | SNAPSHOTS |
+--------+---------+----------------------+-----------------------------------------------+-----------------+-----------+
| app-ct | RUNNING | 10.42.18.14 (eth0)   | fd42:1a2b:3c4d:5e6f:216:3eff:fe11:2233 (eth0) | CONTAINER       | 0         |
+--------+---------+----------------------+-----------------------------------------------+-----------------+-----------+
| db-vm  | RUNNING | 10.42.18.29 (enp5s0) | fd42:1a2b:3c4d:5e6f:216:3eff:fe44:5566 (enp5s0)| VIRTUAL-MACHINE | 1         |
+--------+---------+----------------------+-----------------------------------------------+-----------------+-----------+
```

## Veelvoorkomende fouten

- **`incus exec` werkt niet op een nieuwe VM**: Voor `incus exec` op een `--vm` is de `incus-agent` in het gast-OS nodig. Images van `images:` hebben deze standaard, maar bij zelf geïnstalleerde ISO's moet de agent handmatig worden gemount vanaf de virtuele config-drive.
- **Unprivileged container probeert kernelmodules te laden of NFS te mounten**: Systeemcontainers draaien standaard unprivileged (`idmap`); voor eigen kernelmodules of zware opslagdrivers gebruik je een `--vm` in plaats van `security.privileged=true`.
- **Firewall (UFW/firewalld) blokkeert DHCP/DNS op `incusbr0`**: Als instanties geen IPv4-adres krijgen, controleer dan of verkeer op `incusbr0` (poorten 53 en 67 en forwarding) is toegestaan door de host-firewall.
- **Gebruiker krijgt `permission denied` op de Incus-socket**: Voeg de beheergebruiker toe aan de groep `incus-admin` (`usermod -aG incus-admin <user>`) en log opnieuw in.

## Controle achteraf

- `incus list` toont zowel `CONTAINER` als `VIRTUAL-MACHINE` met status `RUNNING` en een geldig IP-adres.
- `incus info db-vm` bevestigt de aanwezigheid van de aangemaakte snapshot en toont actuele CPU- en geheugenstatistieken.
- `incus exec db-vm -- uname -r` toont de eigen kernel van de VM, terwijl `incus exec app-ct -- uname -r` overeenkomt met de host-kernel.

---
id: virt-kvm-virt-top-domstats-monitoring
title: Live CPU-, geheugen- en schijfstatistieken van KVM-gasten bekijken met virt-top en virsh domstats
category: virtualisatie
subcategory: KVM en libvirt
description: Snel prestatieknelpunten van KVM-VM's opsporen via de terminal met virt-top en gestructureerde virsh domstats-commando's.
kind: command
platform: Linux / KVM
difficulty: gemiddeld
tech: [KVM, libvirt, Linux]
tags: [kvm, libvirt, virt-top, virsh-domstats, monitoring, performance, cpu-steal, io-statistieken]
wp: [B1-K2-W2, P2-K2-W1]
related: [kvm-libvirt-virsh-basis, libvirt-qemu-guest-agent-beheer, virt-kvm-hugepages-transparent-vs-static]
status: practice
errorcodes: []
source: libvirt virsh Manual | https://libvirt.org/manpages/virsh.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een KVM-host traag aanvoelt of een applicatie klachten meldt over hoge latency, wil je direct kunnen zien welke gast-VM CPU, geheugen, schijf-I/O of netwerkbandbreedte verbruikt. Met `virt-top` krijg je een interactief realtime overzicht vergelijkbaar met `top`, terwijl `virsh domstats` exacte, scriptbare tellers per VM en per apparaat levert.

## Belangrijkste metingen en vlaggen

`virt-top` gebruikt de libvirt-API om alle actieve domeinen periodiek uit te lezen en kan direct naar CSV schrijven voor kortlopende incidentanalyse. `virsh domstats` haalt alle geselecteerde metergroepen in één enkele API-aanroep op, wat efficiënter is dan losse `domblkstat`- en `domifstat`-commando's in een loop.

| Commando / Vlag | Meting of functie | Praktisch gebruik |
| --- | --- | --- |
| `virt-top` | Interactief overzicht van CPU%, MEM%, en aantal vCPU's | Snel vinden van de drukste VM's |
| `virt-top -1` / toets `2`, `3` | Wisselt tussen vCPU-, netwerk- en schijfweergave | Isoleren of knelpunt bij CPU, NIC of disk ligt |
| `virt-top --csv <pad> -d 5` | Logt elke 5 seconden alle VM-metrics naar CSV | Vastleggen van pieken tijdens batch- of backupvensters |
| `virsh domstats --cpu-total --vcpu` | Totale CPU-tijd, user/system-tijd en vCPU-toestand | Opsporen van CPU-overcommit en vCPU-wachttijd (`wait`) |
| `virsh domstats --block --balloon` | Schijf-IOPS, bytes, `rd.times`/`wr.times` en RAM-gebruik | Meten van gemiddelde schijflatency en geheugendruk |
| `virsh domstats --interface` | Pakketten, bytes, `rx.drop` en `tx.drop` per vNIC | Opsporen van netwerkverzadiging of packet drops |

## Configuratie en commando's

Start `virt-top` interactief of draai een korte niet-interactieve batch-opname (bijvoorbeeld 3 metingen om de 2 seconden):

```bash safe
virt-top --script -d 2 -n 3
```

Haal gedetailleerde CPU-, schijf- en netwerkstatistieken op voor één specifieke VM of voor alle draaiende VM's met `virsh domstats`:

```bash safe
virsh domstats app01 --cpu-total --balloon --block --interface
virsh domstats --state-running --vcpu --block
```

Bereken snel het verschil in schijfoperaties over een interval van 5 seconden of log met `virt-top` naar een CSV-bestand:

```bash safe
virt-top --stream -d 5 -n 12 --csv /tmp/kvm-metrics.csv
```

## Voorbeeld

Uitvoer van `virsh domstats app01 --cpu-total --balloon --block`:

```text output
Domain: 'app01'
  cpu.time=48291044312000
  cpu.user=42108812000000
  cpu.system=6182232312000
  balloon.current=8388608
  balloon.maximum=8388608
  balloon.unused=3124096
  balloon.available=8152320
  balloon.usable=4821504
  balloon.rss=5412864
  block.count=1
  block.0.name=sda
  block.0.path=/dev/vg_vm/app01-root
  block.0.rd.reqs=418920
  block.0.rd.bytes=12849102848
  block.0.rd.times=389102400000
  block.0.wr.reqs=982140
  block.0.wr.bytes=34192834560
  block.0.wr.times=1420918000000
```

## Veelvoorkomende fouten

- **Cumulatieve tellers van `domstats` verwarren met actuele snelheden**: Waarden zoals `cpu.time`, `block.0.rd.reqs` en `net.0.rx.bytes` zijn oplopende tellers sinds VM-start (in nanoseconden of bytes). Neem altijd twee metingen en deel het verschil door het tijdsinterval.
- **CPU% boven 100% verkeerd interpreteren**: In `virt-top` wordt `%CPU` standaard uitgedrukt als percentage van alle fysieke host-cores samen (dus een VM met 4 vCPU's op een 16-core host kan maximaal 25% tonen), tenzij je overschakelt naar vCPU-weergave.
- **Ontbrekende `balloon.unused` en `balloon.usable` velden**: Deze gaststatistieken verschijnen alleen als de `virtio-balloon`-driver in de gast draait én `<stats period='10'/>` is ingesteld in de domein-XML.
- **Host-level `steal time` vergeten te controleren**: Check naast `virsh domstats` ook `mpstat 1` binnen de gast (`%steal`) en `vcpu.*.wait` in `domstats` om te bevestigen of een VM moet wachten op fysieke host-CPU's.

## Controle achteraf

- `virt-top --script -n 1` toont alle verwachte draaiende domeinen zonder foutmeldingen over ontbrekende rechten op de libvirt-socket.
- De verhouding `block.0.wr.times / block.0.wr.reqs` (in nanoseconden gedeeld door 1.000.000) geeft een realistische gemiddelde schrijflatency in milliseconden.
- Eventuele `net.0.rx.drop` of `net.0.tx.drop` tellers blijven stabiel op 0 onder normale belasting.

---
id: virt-kvm-disaster-recovery-xml-disk-restore
title: Een KVM-VM op een schone host herstellen met alleen de XML-definitie en schijfimage
category: virtualisatie
subcategory: KVM en libvirt
description: Stappenplan om een KVM-VM volledig te herstellen op een nieuwe Linux-host wanneer alleen de domein-XML, schijfimage en optionele UEFI NVRAM-back-up beschikbaar zijn.
kind: procedure
platform: Linux / KVM
difficulty: gemiddeld
tech: [KVM, libvirt, QEMU]
tags: [kvm, libvirt, disaster-recovery, restore, xml, qcow2, nvram, virsh-define]
wp: [P2-K1-W2, P2-K2-W1]
related: [virt-kvm-virsh-xml-dumpxml-edit-patronen, libvirt-snapshot-consistentie-beheer, virt-kvm-storage-lvm-thin-vs-qcow2-raw]
status: practice
errorcodes: []
source: libvirt virsh Manual | https://libvirt.org/manpages/virsh.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een hardwarestoring of volledige herinstallatie van een KVM-host heb je voor een schone restore in principe slechts twee of drie artefacten nodig: het **schijfimage** (QCOW2 of raw), de **persistente domein-XML** en — bij UEFI-VM's — het bijbehorende **OVMF NVRAM-bestand** (`*_VARS.fd`). Dit artikel beschrijft hoe je een VM foutloos terugzet op een schone doelhost, inclusief aanpassing van paden, netwerken en machine-type.

## Architectuur en kernbegrippen

De domein-XML verwijst naar hostspecifieke bronnen zoals het volledige pad van de schijf, de naam van de netwerkbridge of het libvirt-netwerk, de QEMU-binary en het exacte `machine`-type (bijvoorbeeld `pc-q35-7.2`). Op een schone of nieuwere host kunnen die namen of paden afwijken. Door eerst de image-integriteit te controleren en de XML aan te passen voordat je `virsh define` uitvoert, voorkom je opstartfouten.

| Onderdeel | Standaardlocatie op host | Wat controleren bij restore |
| --- | --- | --- |
| Schijfimage | `/var/lib/libvirt/images/<vm>.qcow2` | Integriteit (`qemu-img check`), eigenaar (`libvirt-qemu` / `qemu`) |
| Domein-XML | Back-up van `virsh dumpxml --inactive` | Schijfpad, `<interface>`-bridge/netwerk, `<emulator>` en `machine=` |
| UEFI NVRAM | `/var/lib/libvirt/qemu/nvram/<vm>_VARS.fd` | Kopiëren vóór eerste start; anders ontbreken UEFI boot-entries |
| Storage Pool | `/var/lib/libvirt/images` (`default`) | Pool verversen met `virsh pool-refresh default` |

## Stappenplan

Kopieer het schijfimage en (indien UEFI) het NVRAM-bestand naar de nieuwe host en controleer de integriteit en rechten:

```bash change admin
cp /backup/kvm/app01.qcow2 /var/lib/libvirt/images/app01.qcow2
cp /backup/kvm/app01_VARS.fd /var/lib/libvirt/qemu/nvram/app01_VARS.fd
chown libvirt-qemu:kvm /var/lib/libvirt/images/app01.qcow2 /var/lib/libvirt/qemu/nvram/app01_VARS.fd
chmod 0640 /var/lib/libvirt/images/app01.qcow2
```

Controleer de consistentie van het QCOW2-image en bekijk welke netwerken en machine-types de nieuwe host ondersteunt:

```bash safe
qemu-img check /var/lib/libvirt/images/app01.qcow2
virsh net-list --all
qemu-system-x86_64 -machine help | grep q35 | head -n 10
```

Controleer in de XML-back-up of schijfpad, netwerknaam, `<emulator>` en NVRAM-pad overeenkomen met de nieuwe host, valideer het bestand en definieer de VM:

```bash change admin
virt-xml-validate /backup/kvm/app01.xml
virsh define /backup/kvm/app01.xml
virsh pool-refresh default
virsh autostart app01
virsh start app01
```

## Voorbeeld

Uitvoer van `qemu-img check`, `virt-xml-validate` en het succesvol definiëren en starten van de herstelde VM:

```text output
No errors were found on the image.
198432/1310720 = 15.14% allocated, 2.31% fragmented, 0.00% compressed clusters
Image end offset: 13011484672
/backup/kvm/app01.xml validates
Domain 'app01' defined from /backup/kvm/app01.xml
Pool default refreshed
Domain 'app01' marked as autostarted
Domain 'app01' started
```

## Veelvoorkomende fouten

- **Ontbrekende UEFI NVRAM-file (`*_VARS.fd`)**: Zonder NVRAM start een UEFI-VM soms in de `UEFI Interactive Shell` omdat de boot-entry ontbreekt. Herstel altijd het `*_VARS.fd`-bestand mee of herstel de boot-entry via de UEFI Boot Manager (`\EFI\<distro>\grubx64.efi`).
- **Verouderd `machine`-type op een andere distributie**: Een XML van Ubuntu (bijv. `pc-q35-jammy`) werkt niet op Debian of Rocky Linux. Vervang het `machine`-attribuut in de XML door een ondersteund generiek type zoals `q35` of `pc-q35-8.2`.
- **Backing file vergeten bij QCOW2-snapshots**: Als `qemu-img info app01.qcow2` een `backing file` toont, is het schijfimage niet zelfstandig. Kopieer de volledige keten mee of maak tijdens de back-up een zelfstandige kopie met `qemu-img convert`.
- **SELinux-context of bestandsrechten niet hersteld**: Op RHEL/Rocky/AlmaLinux kan QEMU na `cp` een `Permission denied` krijgen; herstel de context met `restorecon -Rv /var/lib/libvirt/images /var/lib/libvirt/qemu/nvram`.

## Controle achteraf

- `virsh list` toont `app01` als `running` en `virsh dominfo app01` bevestigt `Autostart: enable`.
- Via `virsh console app01` of SSH is het gast-OS bereikbaar en zijn alle diensten en mounts actief.
- `virsh domifaddr app01` (of `ip a` in de gast) toont dat de netwerkinterface correct is verbonden en verkeer doorgeeft.
