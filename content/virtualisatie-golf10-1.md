---
id: virt-pve-corosync-redundant-ring
title: Proxmox VE Corosync cluster-netwerk redundant inrichten met meerdere rings
category: virtualisatie
subcategory: Proxmox VE
description: Configureer meerdere Corosync-links (link0 en link1) in een Proxmox VE-cluster om quorumverlies bij netwerkuitval te voorkomen.
kind: procedure
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, Corosync, Linux]
tags: [proxmox, corosync, cluster, redundantie, kronosnet, knet, link0, link1, quorum, high-availability]
wp: [B1-K2-W1, P2-K1-W1]
related: [proxmox-storage-netwerk-cluster, virtualisatie-proxmox-ha-quorum-qdevice-twee-nodes, virt-pve-cluster-node-verwijderen-opschonen]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Proxmox VE-cluster gebruikt Corosync (via Kronosnet/knet) voor clustercommunicatie en quorumbeheer. Valt het enige Corosync-netwerk uit of raakt het verzadigd door back-up- of migratieverkeer, dan verliezen nodes quorum en kan High Availability onterecht herstarts (fencing) uitvoeren. Door minimaal twee gescheiden Corosync-links (`link0` en `link1`) in te richten, blijft het cluster actief als een switch, kabel of netwerkkaart uitvalt.

## Architectuur en kernbegrippen

Proxmox VE 8 gebruikt Corosync 3 met Kronosnet (`knet`) als transportlaag. In tegenstelling tot oudere versies ondersteunt `knet` tot acht redundante links met automatische failover en prioriteiten. De links moeten op volledig gescheiden subnetten en bij voorkeur op fysiek gescheiden NIC's en switches draaien.

| Parameter | Waarde / Voorbeeld | Functie binnen Corosync |
| --- | --- | --- |
| `link0` (`ring0_addr`) | `10.10.10.11` | Primaire dedicated Corosync-link met hoogste prioriteit |
| `link1` (`ring1_addr`) | `10.20.20.11` | Secundaire fallback-link via ander subnet en andere switch |
| `link_mode` | `passive` | Gebruikt de link met hoogste `knet_link_priority` en schakelt automatisch over bij uitval |
| `config_version` | Oplopend geheel getal | Verplicht verhogen bij elke wijziging in `/etc/pve/corosync.conf` |
| `netmtu` / latency | `< 2 ms` RTT | Corosync vereist lage latency; geen Jumbo Frames vereist |

## Configuratie en commando's

Bij het aanmaken van een nieuw cluster en het toevoegen van nodes geef je direct meerdere links mee via `pvecm`:

```bash change admin
# Op de eerste node (pve01) een nieuw cluster aanmaken met twee links
pvecm create prod-cluster --link0 10.10.10.11 --link1 10.20.20.11

# Op een tweede node (pve02) aansluiten met beide links
pvecm add 10.10.10.11 --link0 10.10.10.12 --link1 10.20.20.12
```

Wil je aan een bestaand cluster een tweede link toevoegen, maak dan eerst een kopie van `/etc/pve/corosync.conf`, bewerk het bestand op één node en verhoog `config_version` met 1:

```bash change admin
cp /etc/pve/corosync.conf /root/corosync.conf.bak
nano /etc/pve/corosync.conf
```

Voeg in `/etc/pve/corosync.conf` voor elke node `ring1_addr` toe en definieer `interface` met `linknumber: 1` onder `totem`:

```ini
totem {
  cluster_name: prod-cluster
  config_version: 4
  interface {
    knet_link_priority: 2
    linknumber: 0
  }
  interface {
    knet_link_priority: 1
    linknumber: 1
  }
  ip_version: ipv4-6
  link_mode: passive
  secauth: on
  version: 2
}

nodelist {
  node {
    name: pve01
    nodeid: 1
    quorum_votes: 1
    ring0_addr: 10.10.10.11
    ring1_addr: 10.20.20.11
  }
  node {
    name: pve02
    nodeid: 2
    quorum_votes: 1
    ring0_addr: 10.10.10.12
    ring1_addr: 10.20.20.12
  }
}
```

Controleer direct na het opslaan of alle links actief zijn zonder Corosync te herstarten:

```bash safe
corosync-cfgtool -s
pvecm status
```

## Voorbeeld

Uitvoer van `corosync-cfgtool -s` op een cluster met twee gezonde Corosync-links:

```text output
Local node ID 1, transport knet
LINK ID 0 udp
        addr    = 10.10.10.11
        status:
                nodeid:          1:     localhost
                nodeid:          2:     connected
                nodeid:          3:     connected
LINK ID 1 udp
        addr    = 10.20.20.11
        status:
                nodeid:          1:     localhost
                nodeid:          2:     connected
                nodeid:          3:     connected
```

## Veelvoorkomende fouten

- **`config_version` niet verhoogd**: Corosync verspreidt de gewijzigde configuratie pas naar andere nodes als `config_version` hoger is dan de huidige versie. Verhoog het nummer altijd met 1 bij elke edit.
- **Beide links in hetzelfde subnet plaatsen**: Als `link0` en `link1` in hetzelfde IP-subnet zitten, ontstaan asymmetrische routes via één NIC en vervalt de redundantie. Gebruik strikt gescheiden subnetten en VLAN's.
- **Corosync over druk opslag- of back-upnetwerk laten lopen**: Hoge netwerkbelasting door Ceph of PBS-back-ups op de enige link veroorzaakt token-timeouts. Geef `link0` een dedicated netwerk en gebruik een apart managementnetwerk als `link1`.
- **Typefout in `corosync.conf` zonder back-up**: Een syntaxfout kan `corosync.service` op alle nodes laten falen. Test wijzigingen zorgvuldig en bewaar altijd `/root/corosync.conf.bak`.

## Controle achteraf

- `corosync-cfgtool -s` toont zowel `LINK ID 0` als `LINK ID 1` met status `connected` voor alle nodes.
- `pvecm status` meldt `Quorate: Yes` en het juiste aantal verwachte stemmen.
- Een failover-test (kabels loskoppelen van `link0` op één node) laat in `journalctl -u corosync -n 30` zien dat verkeer naadloos doorschakelt naar `link1` zonder quorumverlies.

---
id: virt-pve-zfs-replication-pvesr
title: Proxmox VE asynchrone ZFS-replicatie (pvesr) tussen twee nodes instellen
category: virtualisatie
subcategory: Proxmox VE
description: Stel geplande ZFS-replicatie in met pvesr tussen Proxmox VE-nodes voor snelle failover en korte RPO zonder gedeelde opslag.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, ZFS, Linux]
tags: [proxmox, zfs, replicatie, pvesr, snapshot, failover, rpo, storage, cluster, high-availability]
wp: [B1-K2-W1, P2-K1-W2]
related: [proxmox-storage-netwerk-cluster, virtualisatie-proxmox-zfs-arc-geheugenbeheer, virtualisatie-proxmox-ha-quorum-qdevice-twee-nodes]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Asynchrone opslagreplicatie via `pvesr` (Proxmox VE Storage Replication) repliceert periodiek ZFS-snapshots van VM's en containers naar een andere node binnen hetzelfde cluster. Hiermee bereik je een korte Recovery Point Objective (RPO) en snelle migratie of failover zonder de kosten en complexiteit van een SAN of Ceph-cluster.

## Architectuur en kernbegrippen

Proxmox VE gebruikt `zfs send` en `zfs receive` over SSH om na de eerste volledige synchronisatie uitsluitend incrementele blokwijzigingen te versturen. Beide nodes moeten deel uitmaken van hetzelfde Proxmox VE-cluster en beschikken over een lokale ZFS-storage met exact dezelfde Storage-ID (bijvoorbeeld `local-zfs`).

| Onderdeel | Beschrijving | Aandachtspunt |
| --- | --- | --- |
| Job-ID (`<vmid>-<nr>`) | Unieke identificatie per replicatietaak, bijv. `101-0` | Eén VM kan naar meerdere doel-nodes repliceren |
| `--schedule` | Tijdschema in systemd-calendarformaat, bijv. `*/15` | Standaard elke 15 minuten; minimaal elke minuut |
| `--rate` | Bandbreedtelimiet in MB/s | Voorkomt verzadiging van het migratie- of cluster-netwerk |
| Replicatiesnapshots | Automatische snapshots met prefix `__replicate_` | Niet handmatig verwijderen; vereist voor incrementele sync |
| RPO (Recovery Point Objective) | Maximaal dataverlies bij plotselinge uitval | Gelijk aan het replicatie-interval (bijv. 15 minuten) |

## Stappenplan

Controleer eerst op beide nodes of de ZFS-storage dezelfde naam heeft en actief is:

```bash safe
pvesm status
zfs list
```

Maak op de bronnode een replicatietaak aan voor VM `101` richting doelnode `pve02` met een interval van 15 minuten en een snelheidslimiet van 50 MB/s:

```bash change admin
pvesr create-local-job 101-0 pve02 --schedule "*/15" --rate 50 --comment "Webserver replicatie naar pve02"
```

Start de eerste synchronisatie direct en volg de status en overdrachtsduur:

```bash change admin
pvesr schedule-now 101-0
```

Controleer daarna de status van alle replicatietaken en de aangemaakte ZFS-snapshots op zowel de bron- als de doelnode:

```bash safe
pvesr status
zfs list -t snapshot | grep replicate
```

## Voorbeeld

Uitvoer van `pvesr status` na een geslaagde replicatierun van VM `101` naar `pve02`:

```text output
JobID      Enabled    Target                           LastSync             NextSync   Duration  FailCount State
101-0      Yes        local/pve02           2026-12-10_14:15:02  2026-12-10_14:30:00      8.412          0 OK
```

## Veelvoorkomende fouten

- **Verschillende ZFS-storagenamen op bron en doel**: Heet de pool op `pve01` `local-zfs` en op `pve02` `zfs-ssd`, dan faalt de replicatie met `storage does not exist`. Gebruik identieke Storage-ID's in `/etc/pve/storage.cfg`.
- **Replicatie op niet-ZFS-opslag proberen**: `pvesr` werkt alleen voor schijven op ZFS-storage (`zfspool`). Schijven op `local-lvm` of `directory` worden overgeslagen of veroorzaken een foutmelding.
- **Replicatiesnapshots handmatig verwijderen**: Het verwijderen van `__replicate_101-0_...` snapshots op bron of doel breekt de incrementele keten, waardoor de volgende sync faalt of volledig opnieuw moet beginnen.
- **Te krap interval bij grote schrijfbelasting**: Als een replicatierun langer duurt dan het ingestelde `--schedule`, stapelen runs zich op. Verhoog het interval of beperk onnodige schrijfacties (zoals swap-bestanden in de VM).

## Controle achteraf

- `pvesr status` toont `State: OK` en `FailCount: 0` voor alle taken.
- Op de doelnode is de gerepliceerde zvol zichtbaar via `zfs list` met een recente `__replicate_`-snapshot.
- Een geplande live-migratie (`qm migrate 101 pve02 --online`) verplaatst alleen de laatste delta en rondt binnen enkele seconden af.

---
id: virt-pve-gpu-pci-passthrough-iommu
title: PCIe en GPU Passthrough (IOMMU en VFIO) configureren op Proxmox VE
category: virtualisatie
subcategory: Proxmox VE
description: Geef een fysieke GPU of PCIe-kaart rechtstreeks door aan een Proxmox VE-VM via IOMMU, VFIO-drivers en Q35-machineconfiguratie.
kind: procedure
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, KVM, VFIO, Linux]
tags: [proxmox, gpu-passthrough, pcie, iommu, vfio, q35, ovmf, hardware-acceleratie, vm, kernel]
wp: [B1-K2-W1, P2-K1-W1]
related: [virtualisatie-gpu-passthrough-vgpu-concept, proxmox-ve-basis-qm-pct, virt-pve-tpm-uefi-windows11-server2025]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met PCIe- en GPU Passthrough koppel je een fysieke grafische kaart (of netwerk-/HBA-kaart) direct aan een gast-VM op Proxmox VE. De VM krijgt bijna native hardwareprestaties voor AI-workloads, CAD, videotranscoding of remote desktops, terwijl de host-kernel het apparaat volledig loslaat via VFIO.

## Architectuur en kernbegrippen

PCIe Passthrough vereist hardware-ondersteuning in CPU en moederbord: **Intel VT-d** of **AMD-Vi (IOMMU)** moet in het BIOS/UEFI zijn ingeschakeld. De Linux-kernel verdeelt PCIe-apparaten in *IOMMU-groepen*; alle apparaten binnen één groep (zoals een GPU en zijn bijbehorende HDMI-audiocontroller) moeten samen aan `vfio-pci` worden gebonden.

| Component | Rol in Passthrough | Vereiste instelling |
| --- | --- | --- |
| BIOS/UEFI | Schakelt hardware-IOMMU in | `Intel VT-d` of `AMD-Vi` + `Above 4G Decoding` |
| Kernel-cmdline | Activeert IOMMU-remapping bij boot | `intel_iommu=on iommu=pt` (of `amd_iommu=on iommu=pt`) |
| `vfio-pci` | Claimt de GPU vóór host-drivers laden | Vendor:Device ID's in `/etc/modprobe.d/vfio.conf` |
| VM-machine & BIOS | Moderne PCIe-bus en UEFI-ondersteuning | `--machine q35` en `--bios ovmf` |

## Configuratie en commando's

Controleer eerst of de host met GRUB of `systemd-boot` start en zoek het PCI-adres plus Vendor:Device ID's van de GPU op:

```bash safe
proxmox-boot-tool status
lspci -nnk | grep -iA3 -E "vga|3d|audio"
```

Activeer IOMMU in `/etc/default/grub` (bij GRUB) of `/etc/kernel/cmdline` (bij systemd-boot op ZFS) en werk de bootloader bij:

```bash change admin
# Voorbeeld voor Intel CPU met GRUB: voeg intel_iommu=on iommu=pt toe aan GRUB_CMDLINE_LINUX_DEFAULT
sed -i 's/GRUB_CMDLINE_LINUX_DEFAULT="quiet"/GRUB_CMDLINE_LINUX_DEFAULT="quiet intel_iommu=on iommu=pt"/' /etc/default/grub
update-grub
```

Laad de VFIO-kernelmodules, koppel de GPU-ID's (vervang `10de:2206,10de:1aef` door jouw eigen ID's), zet host-GPU-drivers op de blacklist en vernieuw initramfs:

```bash change admin
cat << 'EOF' >> /etc/modules
vfio
vfio_iommu_type1
vfio_pci
EOF

echo "options vfio-pci ids=10de:2206,10de:1aef" > /etc/modprobe.d/vfio.conf
cat << 'EOF' > /etc/modprobe.d/blacklist-gpu.conf
blacklist nouveau
blacklist nvidia
blacklist radeon
blacklist amdgpu
EOF

update-initramfs -u -k all
reboot
```

Koppel na de herstart de GPU aan VM `105` (met Q35 en OVMF) via `qm set`:

```bash change admin
qm set 105 --machine q35 --bios ovmf
qm set 105 --hostpci0 0000:01:00,pcie=1,x-vga=1
```

## Voorbeeld

Uitvoer van `lspci -nnk -s 01:00` nadat `vfio-pci` de GPU en HDMI-audio succesvol heeft geclaimd:

```text output
01:00.0 VGA compatible controller [0300]: NVIDIA Corporation GA102 [GeForce RTX 3080] [10de:2206] (rev a1)
        Subsystem: Micro-Star International Co., Ltd. [MSI] Device [1462:3890]
        Kernel driver in use: vfio-pci
        Kernel modules: nvidiafb, nouveau
01:00.1 Audio device [0403]: NVIDIA Corporation GA102 High Definition Audio Controller [10de:1aef] (rev a1)
        Subsystem: Micro-Star International Co., Ltd. [MSI] Device [1462:3890]
        Kernel driver in use: vfio-pci
        Kernel modules: snd_hda_intel
```

## Veelvoorkomende fouten

- **GPU deelt IOMMU-groep met SATA- of netwerkcontroller**: Als een ander apparaat in dezelfde IOMMU-groep blijft hangen, weigert de VM te starten. Verplaats de GPU naar een PCIe-slot dat direct op de CPU is aangesloten.
- **Host-framebuffer houdt GPU bezet**: Zelfs met `blacklist nouveau` kan de UEFI-console (`efifb` of `simplefb`) de primaire GPU vasthouden. Gebruik bij voorkeur een aparte iGPU voor de hostconsole of configureer `initcall_blacklist=sysfb_init` indien nodig.
- **Vergeten `proxmox-boot-tool refresh` uit te voeren op ZFS-root**: Bij ZFS-installaties wordt `/etc/default/grub` niet gebruikt. Wijzig `/etc/kernel/cmdline` en draai altijd `proxmox-boot-tool refresh`.
- **AMD Reset Bug op oudere Radeon-kaarten**: Sommige AMD-GPU's resetten niet schoon bij een VM-herstart, waardoor de VM bij de tweede start vastloopt. Gebruik recente GPU-generaties of herstart de VM alleen via gecontroleerde shutdown.

## Controle achteraf

- `dmesg | grep -iE "DMAR|IOMMU"` bevestigt dat IOMMU-interrupt remapping actief is.
- `lspci -nnk -s 01:00` toont `Kernel driver in use: vfio-pci` voor alle functies van de GPU.
- In de gast-VM is de GPU zichtbaar (`nvidia-smi` op Linux of Apparaatbeheer op Windows) zonder Code 43-foutmelding.

---
id: virt-pve-lxc-bind-mounts-idmap
title: Host-mappen doorgeven aan unprivileged LXC-containers met bind mounts en ID-mapping
category: virtualisatie
subcategory: Proxmox VE
description: Koppel host-directories veilig aan unprivileged LXC-containers in Proxmox VE met bind mounts en aangepaste UID/GID-mapping.
kind: procedure
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, LXC, Linux]
tags: [proxmox, lxc, unprivileged, bind-mount, idmap, uid, gid, subuid, permissies, opslag]
wp: [B1-K2-W1, P2-K1-W1]
related: [virtualisatie-proxmox-lxc-unprivileged-vs-privileged, proxmox-ve-basis-qm-pct, proxmox-storage-netwerk-cluster]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Unprivileged LXC-containers bieden betere isolatie doordat container-UID's worden verschoven naar hoge host-UID's. Wanneer je een map vanaf de Proxmox-host (bijvoorbeeld een ZFS-dataset of NAS-mount) via een bind mount deelt met een unprivileged container, lopen lees- en schrijfrechten vaak stuk op deze UID-verschuiving. Met een gerichte `lxc.idmap` koppel je specifieke UID's en GID's 1-op-1 door zonder de veiligheid van een unprivileged container op te geven.

## Architectuur en kernbegrippen

Standaard mapt Proxmox VE container-UID `0` t/m `65535` naar host-UID `100000` t/m `165535`. Een bestand op de host van UID `1005` verschijnt daardoor in de container als `nobody:nogroup` (`65534`), zonder schrijfrechten. Met `lxc.idmap` knip je het bereik op zodat bijvoorbeeld UID `1005` in de container direct overeenkomt met UID `1005` op de host, terwijl alle overige UID's (inclusief `root`) verschoven blijven.

| Bereik in container | Host-UID/GID | Aantal ID's | Effect |
| --- | --- | --- | --- |
| `0` – `1004` | `100000` – `101004` | `1005` | Container-`root` blijft veilig gemapt naar `100000` |
| `1005` | `1005` | `1` | Directe 1-op-1 mapping voor gedeelde service-gebruiker |
| `1006` – `65535` | `101006` – `165535` | `64530` | Overige systeem- en gebruikers-ID's blijven verschoven |

## Configuratie en commando's

Koppel eerst de host-map `/mnt/shared-media` als bind mount aan container `110`:

```bash change admin
pct set 110 -mp0 /mnt/shared-media,mp=/mnt/media
```

Geef de host-gebruiker `root` toestemming in `/etc/subuid` en `/etc/subgid` om UID/GID `1005` te mogen mappen:

```bash change admin
echo "root:1005:1" >> /etc/subuid
echo "root:1005:1" >> /etc/subgid
```

Voeg daarna de `lxc.idmap`-regels toe aan `/etc/pve/lxc/110.conf`:

```ini
mp0: /mnt/shared-media,mp=/mnt/media
lxc.idmap: u 0 100000 1005
lxc.idmap: g 0 100000 1005
lxc.idmap: u 1005 1005 1
lxc.idmap: g 1005 1005 1
lxc.idmap: u 1006 101006 64530
lxc.idmap: g 1006 101006 64530
```

Herstart de container en controleer de eigenaar en schrijfrechten binnen de container:

```bash change admin
pct stop 110
pct start 110
pct exec 110 -- ls -ldn /mnt/media
```

## Voorbeeld

Uitvoer van `pct exec 110 -- ls -ldn /mnt/media` na een correcte ID-mapping voor UID/GID `1005`:

```text output
drwxrwxr-x 4 1005 1005 4096 Dec 10 13:40 /mnt/media
```

## Veelvoorkomende fouten

- **Rekenfout in het ID-bereik (`lxc.idmap`)**: De som van alle aantallen (`1005 + 1 + 64530 = 65536`) moet exact kloppen en bereiken mogen niet overlappen. Een fout veroorzaakt `newuidmap: uid range not allowed` bij het starten.
- **`/etc/subuid` of `/etc/subgid` vergeten aan te passen**: Zonder de regel `root:1005:1` in beide bestanden blokkeert LXC de mapping en start de container niet op.
- **UID `0` (root) 1-op-1 mappen**: Door `u 0 0 1` te mappen maak je container-`root` gelijk aan host-`root`, wat de beveiliging van een unprivileged container tenietdoet. Map alleen een specifieke applicatie-UID/GID.
- **Bind mounts gebruiken in een HA-cluster met lokale paden**: Een bind mount verwijst naar een lokaal hostpad. Migreert de container naar een andere node waar dat pad ontbreekt, dan start de container niet.

## Controle achteraf

- `pct status 110` meldt `status: running` zonder foutmeldingen in `journalctl -u pve-container@110`.
- `pct exec 110 -- ls -ln /mnt/media` toont UID/GID `1005` in plaats van `65534` (`nobody`).
- Een testbestand aanmaken als UID `1005` in `/mnt/media` slaagt en verschijnt op de host direct met eigenaar `1005:1005`.

---
id: virt-pve-qemu-guest-agent-fstrim
title: QEMU Guest Agent en Discard/fstrim configureren voor thin-provisioned opslag
category: virtualisatie
subcategory: Proxmox VE
description: Activeer de QEMU Guest Agent en SCSI Discard/fstrim in Proxmox VE voor schone snapshots, correcte IP-weergave en ruimteherwinning op thin storage.
kind: procedure
platform: Proxmox VE 8
difficulty: beginner
tech: [Proxmox VE, QEMU, LVM-thin, ZFS]
tags: [proxmox, qemu-guest-agent, fstrim, discard, thin-provisioning, lvm-thin, zfs, snapshots, storage, vm]
wp: [B1-K2-W1, B1-K2-W2]
related: [proxmox-ve-basis-qm-pct, proxmox-storage-netwerk-cluster, virt-pve-tpm-uefi-windows11-server2025]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij thin-provisioned opslag (LVM-thin, ZFS of Ceph RBD) groeit een virtuele schijf mee met data die de gast-VM wegschrijft, maar komt vrijgekomen ruimte na het verwijderen van bestanden niet vanzelf terug naar de opslagpool. Door de **QEMU Guest Agent** te combineren met **Discard** en `fstrim` geeft de VM ongebruikte blokken terug aan de hypervisor, worden bestandssystemen netjes gepauzeerd (`fs-freeze`) bij back-ups en toont Proxmox het actuele IP-adres van de VM.

## Architectuur en kernbegrippen

De QEMU Guest Agent draait als daemon binnen het gast-OS en communiceert via een VirtIO-seriële poort met de Proxmox-host. Voor het vrijgeven van lege blokken moet de virtuele schijf op een controller zitten die `UNMAP`/`TRIM` ondersteunt (bij voorkeur `VirtIO SCSI single`) met de optie `discard=on`.

| Instelling | Locatie | Functie |
| --- | --- | --- |
| `agent: enabled=1` | VM-configuratie (`qm set`) | Schakelt VirtIO-kanaal voor de QEMU Guest Agent in |
| `fstrim_cloned_disks=1` | VM-configuratie (`qm set`) | Voert automatisch `fstrim` uit na een live-migratie of disk-move |
| `discard=on` | Virtuele schijf (`scsi0`) | Geeft `TRIM`/`UNMAP`-commando's door aan de onderliggende storage |
| `ssd=1` | Virtuele schijf (`scsi0`) | Emuleert een SSD zodat het gast-OS periodieke TRIM-taken activeert |
| `qemu-guest-agent` | Gast-OS (Linux/Windows) | Voert `fs-freeze`, `fstrim`, nette shutdown en IP-rapportage uit |

## Configuratie en commando's

Schakel op de Proxmox-host de QEMU Guest Agent en `discard=on` in op VM `102` (voor een disk-optiewijziging is een volledige stop en start van de VM nodig):

```bash change admin
qm set 102 --agent enabled=1,fstrim_cloned_disks=1
qm set 102 --scsihw virtio-scsi-single
qm set 102 --scsi0 local-lvm:vm-102-disk-0,discard=on,ssd=1
```

Installeer en start de agent binnen een Debian/Ubuntu Linux-VM:

```bash change admin
apt update
apt install -y qemu-guest-agent
systemctl enable --now qemu-guest-agent
```

Test vanaf de Proxmox-host of de agent reageert en voer direct een `fstrim` uit op alle gemounte bestandssystemen van de VM:

```bash safe
qm agent 102 ping
qm agent 102 network-get-interfaces
```

```bash change admin
qm agent 102 fstrim
```

Controleer daarna het werkelijke verbruik op de host (LVM-thin of ZFS):

```bash safe
lvs -o lv_name,lv_size,data_percent pve/vm-102-disk-0
```

## Voorbeeld

Uitvoer van `qm agent 102 fstrim` waarbij de gast-VM ruim 14 GiB aan ongebruikte blokken teruggeeft aan de thin pool:

```text output
{
   "paths" : [
      {
         "minimum" : 0,
         "path" : "/",
         "trimmed" : 15328411648
      },
      {
         "minimum" : 0,
         "path" : "/boot/efi",
         "trimmed" : 524288000
      }
   ]
}
```

## Veelvoorkomende fouten

- **VM alleen herstarten vanuit het gast-OS na `qm set`**: Hardwarewijzigingen zoals `--agent enabled=1` of `discard=on` worden pas actief na een volledige *Stop* en *Start* vanuit Proxmox, niet na een `reboot` in de VM.
- **VirtIO Block (`virtio0`) gebruiken zonder SCSI-controller**: Hoewel moderne kernels `discard` deels ondersteunen op `virtio-blk`, biedt `virtio-scsi-single` de meest betrouwbare TRIM/UNMAP-ondersteuning op zowel Linux als Windows.
- **Agent ingeschakeld in Proxmox maar niet geïnstalleerd in de VM**: De webinterface toont dan `Guest Agent not running` en back-ups geven een waarschuwing dat `fs-freeze` is overgeslagen.
- **Windows-VM mist VirtIO Serial-driver**: Installeer op Windows altijd eerst de `virtio-win-guest-tools.exe` vanaf de VirtIO-ISO zodat zowel de serial-driver als de `QEMU-GA`-service actief worden.

## Controle achteraf

- `qm agent 102 ping` eindigt direct met exitcode 0 zonder foutmelding.
- In de Proxmox Web UI toont het tabblad **Summary** van VM `102` de actuele IP-adressen.
- Na het verwijderen van grote bestanden in de VM en het uitvoeren van `qm agent 102 fstrim` daalt `data_percent` in `lvs` of `USED` in `zfs list`.

---
id: virt-pve-cluster-node-verwijderen-opschonen
title: Een uitgevallen of afgeschreven node uit een Proxmox VE-cluster verwijderen
category: virtualisatie
subcategory: Proxmox VE
description: Verwijder een afgeschreven of permanent uitgevallen node veilig uit een Proxmox VE-cluster zonder quorum- of configuratieschade.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, Corosync, Linux]
tags: [proxmox, cluster, delnode, pvecm, corosync, quorum, opschonen, onderhoud, troubleshooting, node]
wp: [B1-K2-W2, P2-K2-W1]
related: [proxmox-storage-netwerk-cluster, virt-pve-corosync-redundant-ring, virtualisatie-proxmox-ha-quorum-qdevice-twee-nodes]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Proxmox VE-node permanent defect is of wordt uitgefaseerd, blijft deze als dode node in het cluster zichtbaar en telt zijn stem nog mee voor quorum. Door de node volgens de juiste volgorde te verwijderen met `pvecm delnode` en overgebleven configuratieresten op te ruimen, herstel je de clustergezondheid en voorkom je split-brain-problemen.

## Architectuur en kernbegrippen

Proxmox VE slaat clusterconfiguraties op in het gedistribueerde bestandssysteem `/etc/pve` (`pmxcfs`). Een verwijderde node mag daarna **nooit** meer in hetzelfde netwerk worden opgestart zonder volledige herinstallatie, omdat zijn oude Corosync-configuratie het actieve cluster kan verstoren.

| Stap | Actie | Waarom noodzakelijk |
| --- | --- | --- |
| 1. Workload verplaatsen | VM's, containers en HA-resources migreren | Voorkomt datavaak of geblokkeerde HA-status |
| 2. Node definitief uitschakelen | Server uitzetten en netwerk loskoppelen | Voorkomt dat oude node opnieuw verbinding maakt met Corosync |
| 3. `pvecm delnode` uitvoeren | Verwijdert node uit `corosync.conf` | Past `expected_votes` en ledenlijst clusterbreed aan |
| 4. `/etc/pve/nodes/<node>` opruimen | Verwijdert achtergebleven map na controle | Haalt spooknode uit de Proxmox Web UI weg |

## Stappenplan

Controleer op een gezonde node welke nodes lid zijn van het cluster en of er nog HA-resources of VM's aan de te verwijderen node (`pve03`) zijn gekoppeld:

```bash safe
pvecm nodes
ha-manager status
ls -la /etc/pve/nodes/pve03/qemu-server/ /etc/pve/nodes/pve03/lxc/
```

Zet `pve03` definitief uit en koppel de netwerkkabels los. Voer daarna vanaf een resterende gezonde node (`pve01`) het verwijdercommando uit:

```bash change admin
pvecm delnode pve03
```

Had je een 2-node cluster zonder QDevice en is het quorum door de uitval verloren gegaan, verlaag dan tijdelijk het verwachte aantal stemmen voordat je `pvecm delnode` uitvoert:

```bash change admin
pvecm expected 1
pvecm delnode pve02
```

Controleer of er geen VM- of containerconfiguraties meer staan onder `/etc/pve/nodes/pve03/` en verwijder daarna de lege nodemap (zodat deze uit de webinterface verdwijnt):

```bash change admin
rm -rf /etc/pve/nodes/pve03
```

Verifieer direct de nieuwe clusterstatus:

```bash safe
pvecm status
pvecm nodes
```

## Voorbeeld

Uitvoer van `pvecm delnode pve03` en controle via `pvecm nodes` op een 3-node cluster dat wordt teruggebracht naar 2 nodes:

```text output
Killing node 3
Could not kill node (error = CS_ERR_NOT_EXIST)

Membership information
----------------------
    Nodeid      Votes Name
         1          1 pve01 (local)
         2          1 pve02
```

## Veelvoorkomende fouten

- **Verwijderde node later toch weer aanzetten op het netwerk**: De oude node probeert met verouderde Corosync-sleutels te verbinden en veroorzaakt log-fouten of clusterinstabiliteit. Herinstalleer een verwijderde node altijd volledig voordat je hem hergebruikt.
- **`rm -rf /etc/pve/nodes/pve03` uitvoeren terwijl er nog VM-configuraties in staan**: Hiermee verwijder je de `.conf`-bestanden van VM's die nog op die node stonden. Verplaats eventuele `.conf`-bestanden eerst naar een andere node als de schijven op gedeelde opslag staan.
- **Node verwijderen terwijl Ceph MON/OSD of PBS-taken nog draaien**: Verwijder eerst Ceph Monitors, Managers en OSD's van de node voordat je `pvecm delnode` gebruikt, anders blijft Ceph in `HEALTH_WARN` hangen.
- **Vergeten SSH known_hosts op te schonen**: Bij hergebruik van dezelfde hostnaam of hetzelfde IP-adres kunnen migraties falen op een gewijzigde SSH-hostkey.

## Controle achteraf

- `pvecm status` toont `Quorate: Yes` en het juiste, bijgewerkte aantal `Total votes`.
- `pvecm nodes` vermeldt de verwijderde node niet meer.
- In de Proxmox Web UI is de verwijderde node verdwenen uit de datacentertree en tonen alle resterende nodes een groen vinkje.

---
id: virt-pve-no-subscription-repo-updates
title: Proxmox VE repositories, updates en kernel-pinning veilig beheren
category: virtualisatie
subcategory: Proxmox VE
description: Configureer Proxmox VE APT-repositories correct, voer veilige dist-upgrades uit en pin een stabiele kernel met proxmox-boot-tool.
kind: procedure
platform: Proxmox VE 8
difficulty: beginner
tech: [Proxmox VE, APT, Linux]
tags: [proxmox, apt, repositories, no-subscription, updates, dist-upgrade, kernel, proxmox-boot-tool, onderhoud, patches]
wp: [B1-K2-W2, P2-K2-W1]
related: [proxmox-ve-basis-qm-pct, virt-pve-gpu-pci-passthrough-iommu, virt-pve-cluster-node-verwijderen-opschonen]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een verse installatie van Proxmox VE gebruikt standaard de Enterprise-repository, die zonder betaalde licentiesleutel een `401 Unauthorized`-fout geeft tijdens `apt update`. Voor test-, lab- en onderwijsomgevingen schakel je over naar de `pve-no-subscription`-repository, voer je upgrades veilig uit met `apt dist-upgrade` en weet je hoe je bij een kernelregressie een eerdere kernel vastzet met `proxmox-boot-tool`.

## Architectuur en kernbegrippen

Proxmox VE is gebaseerd op Debian Bookworm met een aangepaste Ubuntu-gebaseerde Linux-kernel (`proxmox-kernel-*`). Omdat nieuwe Proxmox-pakketten soms afhankelijkheden aanpassen of vervangen, mag je nooit `apt upgrade` gebruiken; alleen `apt dist-upgrade` (of `apt full-upgrade`) handelt pakketvervangingen correct af.

| Repository | Doelgroep | Bestand / Bron |
| --- | --- | --- |
| `pve-enterprise` | Productie met support-subscriptie | `/etc/apt/sources.list.d/pve-enterprise.list` |
| `pve-no-subscription` | Lab, test en niet-kritieke omgevingen | `/etc/apt/sources.list.d/pve-no-subscription.list` |
| `ceph-squid` / `ceph-reef` | Hyperconverged Ceph-pakketten | `/etc/apt/sources.list.d/ceph.list` |
| `proxmox-boot-tool` | Kernel- en bootloaderbeheer (GRUB & systemd-boot) | Synchroniseert EFI-partities en kernel-pins |

## Configuratie en commando's

Schakel de Enterprise-repository uit (door de regel uit te commentariëren) en voeg de `pve-no-subscription`-repository toe voor Proxmox VE 8 (Debian Bookworm):

```bash change admin
sed -i 's/^deb /# deb /' /etc/apt/sources.list.d/pve-enterprise.list
echo "deb http://download.proxmox.com/debian/pve bookworm pve-no-subscription" > /etc/apt/sources.list.d/pve-no-subscription.list
```

Haal de pakketlijsten op en voer een veilige volledige systeemupdate uit:

```bash change admin
apt update
apt dist-upgrade
```

Controleer welke kernels zijn geïnstalleerd en zet indien nodig (bijvoorbeeld bij een driver- of hardwareprobleem na een kernelupdate) een specifieke kernel vast als standaard boot-kernel:

```bash safe
pveversion -v
proxmox-boot-tool kernel list
```

```bash change admin
# Pin een specifieke stabiele kernelversie
proxmox-boot-tool kernel pin 6.8.12-4-pve

# Later de pin weer opheffen zodat de nieuwste kernel start
proxmox-boot-tool kernel unpin
```

## Voorbeeld

Uitvoer van `proxmox-boot-tool kernel list` met een gepinde kernelversie:

```text output
Manually selected kernels:
None.

Automatically selected kernels:
6.8.12-4-pve
6.8.12-5-pve

Pinned kernel:
6.8.12-4-pve
```

## Veelvoorkomende fouten

- **`apt upgrade` gebruiken in plaats van `apt dist-upgrade`**: `apt upgrade` houdt pakketten tegen wanneer een nieuwe Proxmox-kernel of QEMU-versie nieuwe afhankelijkheden vereist, wat leidt tot een half bijgewerkt systeem.
- **Ceph Enterprise-repo vergeten uit te schakelen**: Zelfs als `pve-enterprise.list` is aangepast, blijft `/etc/apt/sources.list.d/ceph.list` een `401 Unauthorized`-melding geven tot ook die is uitgeschakeld of omgezet naar `no-subscription`.
- **Kernel-pin vergeten te verwijderen**: Na het oplossen van een bug blijft het systeem op een oude kernel zonder beveiligingspatches draaien als je `proxmox-boot-tool kernel unpin` vergeet.
- **Direct updaten zonder node in onderhoud te zetten**: In een cluster verplaats je eerst VM's naar een andere node voordat je een kernelupdate installeert en herstart.

## Controle achteraf

- `apt update` rondt af met exitcode 0 zonder `401 Unauthorized`-foutmeldingen.
- `pveversion` toont de verwachte actuele Proxmox VE 8-versie.
- `uname -r` bevestigt na een herstart dat de gewenste (of gepinde) kernel actief is.

---
id: virt-pve-pbs-sync-jobs-offsite-ransomware
title: Proxmox Backup Server pull-based sync jobs en namespaces tegen ransomware
category: virtualisatie
subcategory: Proxmox VE
description: Beveilig back-ups tegen ransomware door een offsite Proxmox Backup Server via pull-based sync jobs en namespaces back-ups te laten ophalen.
kind: procedure
platform: Proxmox Backup Server / Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox Backup Server, Proxmox VE, Linux]
tags: [pbs, proxmox, ransomware, sync-job, pull-backup, namespaces, offsite, 3-2-1, retentie, security]
wp: [B1-K2-W2, P2-K1-W2]
related: [proxmox-backup-vzdump-pbs, virtualisatie-proxmox-pbs-deduplicatie-prune-retentie, proxmox-storage-netwerk-cluster]
status: practice
errorcodes: []
source: Proxmox Backup Server Documentation | https://pbs.proxmox.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als een aanvaller toegang krijgt tot je Proxmox VE-cluster of primaire back-upserver, worden online back-ups vaak als eerste versleuteld of verwijderd. Met een **pull-based Sync Job** op een offsite Proxmox Backup Server (PBS) haalt de externe server zelf nieuwe back-upchunks op bij de primaire PBS, zonder dat de primaire omgeving enige rechten of toegang heeft om offsite back-ups te wissen.

## Architectuur en kernbegrippen

Bij een pull-architectuur initieert uitsluitend de offsite PBS een uitgaande HTTPS-verbinding (TCP 8007) naar de primaire PBS met een read-only API-token (`DatastoreReader` of `RemoteSyncOperator`). Met **Namespaces** scheid je back-ups van verschillende clusters of klanten logisch binnen dezelfde gededupliceerde datastore.

| Onderdeel | Locatie | Rechten / Instelling | Beveiligingswaarde |
| --- | --- | --- | --- |
| Sync API-token | Primaire PBS | Rol `DatastoreReader` op bron-datastore | Kan alleen lezen, nooit back-ups verwijderen |
| Remote-definitie | Offsite PBS | Vingerafdruk (TLS fingerprint) + API-token | Voorkomt man-in-the-middle bij synchronisatie |
| Sync Job (`remove-vanished: false`) | Offsite PBS | Haalt dagelijks nieuwe snapshots op | Verwijdert offsite niets, zelfs als bron-back-ups worden gewist |
| Namespace (`cluster-prod`) | Beide PBS-servers | Logische scheiding per omgeving | Voorkomt VMID-conflicten en vereenvoudigt retentie |

## Configuratie en commando's

Maak op de **primaire PBS** een aparte gebruiker en API-token aan met uitsluitend leesrechten op datastore `backup-pool`:

```bash change admin
proxmox-backup-manager user create sync-reader@pbs
proxmox-backup-manager user generate-token sync-reader@pbs offsite-pull
proxmox-backup-manager acl update /datastore/backup-pool DatastoreReader --auth-id 'sync-reader@pbs!offsite-pull'
```

Vraag op de **primaire PBS** de TLS-vingerafdruk op die je op de offsite server invult:

```bash safe
proxmox-backup-manager cert info | grep Fingerprint
```

Configureer op de **offsite PBS** de remote, maak een namespace aan en stel de pull-based sync job in met `--remove-vanished false` (vervang `<API-TOKEN-SECRET>` en `<TLS-FINGERPRINT>` door de werkelijke waarden):

```bash change admin
proxmox-backup-manager remote create pbs-primary \
  --host 198.51.100.10 \
  --auth-id 'sync-reader@pbs!offsite-pull' \
  --password '<API-TOKEN-SECRET>' \
  --fingerprint '<TLS-FINGERPRINT>'

proxmox-backup-manager sync-job create sync-prod-offsite \
  --store offsite-pool \
  --remote pbs-primary \
  --remote-store backup-pool \
  --ns prod-cluster \
  --remote-ns prod-cluster \
  --schedule '02:00' \
  --remove-vanished false
```

Start de sync job handmatig voor een eerste test en controleer de status:

```bash change admin
proxmox-backup-manager sync-job run sync-prod-offsite
```

```bash safe
proxmox-backup-manager sync-job list
```

## Voorbeeld

Uitvoer van `proxmox-backup-manager sync-job list` op de offsite PBS:

```text output
┌───────────────────┬──────────────┬──────────────┬─────────────┬──────────────┬──────────┬─────────────────┐
│ id                │ store        │ ns           │ remote      │ remote-store │ schedule │ remove-vanished │
╞═══════════════════╪══════════════╪══════════════╪═════════════╪══════════════╪══════════╪═════════════════╡
│ sync-prod-offsite │ offsite-pool │ prod-cluster │ pbs-primary │ backup-pool  │ 02:00    │ false           │
└───────────────────┴──────────────┴──────────────┴─────────────┴──────────────┴──────────┴─────────────────┘
```

## Veelvoorkomende fouten

- **`--remove-vanished true` inschakelen**: Als ransomware alle snapshots op de primaire PBS wist, spiegelt de offsite PBS die verwijdering bij de volgende sync. Houd `--remove-vanished` altijd op `false` en beheer retentie apart op de offsite PBS.
- **Hetzelfde wachtwoord gebruiken op beide PBS-servers**: Gebruik unieke root-wachtwoorden en schakel TOTP/2FA in op de offsite PBS zodat compromittering van het primaire netwerk niet leidt tot overname van de offsite omgeving.
- **Verify-jobs vergeten op de offsite datastore**: Zonder periodieke verificatie (`verify-job`) merk je stille bitrot of ontbrekende chunks pas op tijdens een noodherstel.
- **Namespace niet vooraf aangemaakt**: Als de doel-namespace `prod-cluster` nog niet bestaat op de offsite datastore, mislukt de eerste sync-run. Maak de namespace vooraf aan in de datastore.

## Controle achteraf

- `proxmox-backup-manager sync-job list` toont de taak met `remove-vanished: false`.
- In de offsite PBS-taaklogs eindigt de sync-run met `TASK OK` en zijn de gesynchroniseerde VM-snapshots zichtbaar onder namespace `prod-cluster`.
- Een periodieke `verify-job` en onafhankelijke `prune-job` zijn geactiveerd op de offsite datastore.

---
id: virt-pve-tpm-uefi-windows11-server2025
title: Windows 11 en Windows Server 2025 VM's met UEFI, TPM 2.0 en VirtIO-SCSI
category: virtualisatie
subcategory: Proxmox VE
description: Richt Windows 11 en Windows Server 2025 VM's optimaal in op Proxmox VE met OVMF UEFI, Secure Boot, TPM 2.0 en VirtIO-drivers.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, Windows Server, VirtIO, QEMU]
tags: [proxmox, windows-11, windows-server-2025, ovmf, uefi, secure-boot, tpm2, virtio-scsi, q35, vm]
wp: [B1-K2-W1, P2-K1-W1]
related: [virtualisatie-virtio-drivers-windows-vms-proxmox-kvm, virt-pve-qemu-guest-agent-fstrim, proxmox-ve-basis-qm-pct]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows 11 en Windows Server 2025 vereisen moderne virtuele hardware zoals UEFI met Secure Boot en een TPM 2.0-module, en presteren merkbaar beter met paravirtualiseerde VirtIO-drivers. Met een gestandaardiseerde Proxmox VE-configuratie voorkom je installatiefouten ("This PC can't run Windows 11") en behaal je hoge schijf- en netwerkprestaties.

## Architectuur en kernbegrippen

Proxmox VE emuleert UEFI via **OVMF** (met een aparte EFI-disk voor NVRAM-variabelen en Secure Boot-sleutels) en een softwarematige **TPM 2.0** via `swtpm` op een aparte TPM-state disk. De `q35`-machine ondersteunt PCIe-apparaten en `virtio-scsi-single` met `iothread=1` geeft elke schijf een eigen I/O-thread.

| VM-parameter | Aanbevolen waarde | Reden |
| --- | --- | --- |
| `--machine` / `--bios` | `q35` / `ovmf` | Moderne PCIe-architectuur en UEFI-ondersteuning |
| `--efidisk0` | `efitype=4m,pre-enrolled-keys=1` | Schakelt Microsoft Secure Boot-sleutels direct in |
| `--tpmstate0` | `version=v2.0` | Voldoet aan Windows 11 / BitLocker TPM 2.0-eis |
| `--cpu` | `host` (of `x86-64-v2-AES`) | Biedt vereiste CPU-instructies (POPCNT, SSE4.2) voor Windows 11 24H2 / Server 2025 |
| `--scsihw` | `virtio-scsi-single` | Hoogste schijfdoorvoer en volledige TRIM/discard-ondersteuning |
| `--net0` | `virtio,bridge=vmbr0` | Lage CPU-overhead en 10 Gbps+ virtuele netwerksnelheid |

## Configuratie en commando's

Maak via `qm` een volledig voorbereide Windows Server 2025 (of Windows 11) VM aan op `local-lvm` en koppel zowel de Windows-ISO als de VirtIO-driver-ISO (`virtio-win.iso`):

```bash change admin
qm create 201 \
  --name win2025-srv01 \
  --ostype win11 \
  --machine q35 \
  --bios ovmf \
  --cpu host \
  --cores 4 \
  --memory 8192 \
  --scsihw virtio-scsi-single \
  --net0 virtio,bridge=vmbr0 \
  --agent enabled=1,fstrim_cloned_disks=1

qm set 201 --efidisk0 local-lvm:1,efitype=4m,pre-enrolled-keys=1
qm set 201 --tpmstate0 local-lvm:1,version=v2.0
qm set 201 --scsi0 local-lvm:80,discard=on,iothread=1,ssd=1
qm set 201 --ide2 local:iso/WinServer2025.iso,media=cdrom
qm set 201 --ide0 local:iso/virtio-win.iso,media=cdrom
qm set 201 --boot order=ide2\;scsi0
```

Controleer de volledige VM-configuratie voordat je de installatie start:

```bash safe
qm config 201
```

Laad tijdens de Windows Setup bij *Load driver* de driver `vioscsi\2k25\amd64` (of `w11\amd64` voor Windows 11) vanaf de VirtIO-ISO zodat de 80 GB schijf zichtbaar wordt. Voer na de installatie `virtio-win-guest-tools.exe` uit voor de netwerk-, ballooning- en QEMU Guest Agent-drivers.

## Voorbeeld

Uitvoer van `qm config 201` op een correct ingerichte Windows Server 2025 VM:

```text output
agent: 1,fstrim_cloned_disks=1
bios: ovmf
boot: order=ide2;scsi0
cores: 4
cpu: host
efidisk0: local-lvm:vm-201-disk-0,efitype=4m,pre-enrolled-keys=1,size=4M
ide0: local:iso/virtio-win.iso,media=cdrom,size=708M
ide2: local:iso/WinServer2025.iso,media=cdrom,size=5612M
machine: pc-q35-9.0
memory: 8192
net0: virtio=BC:24:11:4A:92:10,bridge=vmbr0
ostype: win11
scsi0: local-lvm:vm-201-disk-2,discard=on,iothread=1,size=80G,ssd=1
scsihw: virtio-scsi-single
tpmstate0: local-lvm:vm-201-disk-1,size=4M,version=v2.0
```

## Veelvoorkomende fouten

- **CPU-type op standaard `kvm64` laten staan**: Windows 11 24H2 en Windows Server 2025 vereisen `POPCNT` en `SSE4.2`, die ontbreken in `kvm64`, waardoor de VM direct een BSOD of bootloop geeft. Gebruik `host` (of `x86-64-v2-AES` bij heterogene clusters).
- **Geen harde schijf zichtbaar in Windows Setup**: Windows bevat standaard geen VirtIO-SCSI-driver. Koppel altijd `virtio-win.iso` als tweede CD-ROM en laad de `vioscsi`-driver handmatig tijdens Setup.
- **`pre-enrolled-keys=1` vergeten bij `efidisk0`**: Zonder vooraf geladen Secure Boot-sleutels start Windows mogelijk in onbeveiligde modus of weigert de Windows 11-compatibiliteitscheck door te gaan.
- **Geen netwerk na eerste login**: Zonder `NetKVM`-driver herkent Windows de `virtio`-NIC niet. Installeer direct `virtio-win-guest-tools.exe` vanaf de VirtIO-ISO.

## Controle achteraf

- In PowerShell binnen de VM bevestigen `Confirm-SecureBootUEFI` (`True`) en `Get-Tpm` (`TpmPresent: True`, `TpmReady: True`) dat Secure Boot en TPM 2.0 actief zijn.
- In Apparaatbeheer staan geen onbekende apparaten en is de *Red Hat VirtIO Ethernet Adapter* actief.
- `qm agent 201 ping` op de Proxmox-host slaagt zonder foutmelding.

---
id: virt-pve-import-vmware-esxi-ovf-wizard
title: VMware ESXi-VM's rechtstreeks importeren naar Proxmox VE met de ESXi-importplugin
category: virtualisatie
subcategory: Proxmox VE
description: Migreer virtuele machines rechtstreeks vanaf VMware ESXi naar Proxmox VE 8.2+ via de ingebouwde ESXi Storage-importplugin of OVF-import.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, VMware ESXi, QEMU]
tags: [proxmox, vmware, esxi, migratie, import, storage-plugin, vmdk, ovf, live-import, v2v]
wp: [B1-K2-W1, P2-K1-W2]
related: [vmware-migratie-naar-hyperv-proxmox-checklist, virtualisatie-virtio-drivers-windows-vms-proxmox-kvm, virt-pve-tpm-uefi-windows11-server2025]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sinds Proxmox VE 8.2 beschikt Proxmox over een officiële **ESXi Storage-importplugin** waarmee je VM's rechtstreeks vanaf een VMware ESXi-host uitleest en omzet naar Proxmox VE, zonder handmatige OVF-exports of tussenopslag. Voor losse OVA/OVF-bestanden biedt Proxmox daarnaast `qm importovf`.

## Architectuur en kernbegrippen

De ESXi-plugin koppelt via de ESXi-API over HTTPS aan de bronhost en presenteert datastores als een speciale read-only opslag in Proxmox VE (via FUSE). Tijdens het importeren leest Proxmox de `.vmx`-configuratie en `.vmdk`-schijven direct uit, converteert de schijven naar de gekozen doelopslag (LVM-thin, ZFS of Ceph) en ondersteunt optioneel *Live Import* zodat de VM al tijdens het kopiëren kan starten.

| Migratiemethode | Wanneer gebruiken | Downtime |
| --- | --- | --- |
| ESXi Storage-plugin (koud) | Standaardmigratie vanaf ESXi 6.7 / 7.0 / 8.0 | Volledige duur van schijfoverdracht |
| ESXi Storage-plugin (`Live Import`) | Grote VM's die snel weer online moeten zijn | Alleen korte herstart; data stroomt op achtergrond binnen |
| `qm importovf` | Bestaande `.ovf`/`.ova`-export zonder directe ESXi-toegang | Afhankelijk van export + importduur |

## Stappenplan

Bereid de bron-VM op ESXi voor: maak een recente back-up, verwijder alle VMware-snapshots (voorkomt trage snapshot-ketens), noteer de netwerkinstellingen en schakel de VM netjes uit op ESXi.

Voeg op Proxmox VE de ESXi-host toe als import-storage (met `--password` vraagt `pvesm` interactief om het wachtwoord zonder dit in de shell-historie op te slaan):

```bash change admin
pvesm add esxi esxi-prod01 \
  --server 192.168.10.50 \
  --username root \
  --password \
  --skip-cert-verification 1
```

Controleer of Proxmox de ESXi-datastores en `.vmx`-bestanden kan uitlezen:

```bash safe
pvesm status --storage esxi-prod01
pvesm list esxi-prod01
```

Open daarna in de Proxmox Web UI de storage `esxi-prod01`, ga naar **VM Guests**, selecteer de gewenste `.vmx` en klik op **Import**. Kies in de wizard de doelopslag (`local-lvm` of `local-zfs`), de juiste netwerkbridge (`vmbr0`) en schakel voor snelle opstart optioneel **Live Import** in.

Heb je in plaats van directe ESXi-toegang een los `.ovf`-bestand gekopieerd naar de Proxmox-host, importeer dit dan via de CLI:

```bash change admin
qm importovf 301 /var/lib/vz/import/app01.ovf local-lvm --format raw
```

Verwijder na het opstarten op Proxmox VE de oude *VMware Tools*, installeer de *QEMU Guest Agent* en schakel de schijf- en netwerkadapters desgewenst over naar VirtIO.

## Voorbeeld

Uitvoer van `pvesm list esxi-prod01` na het koppelen van een ESXi 8-host:

```text output
Volid                                              Format  Type          Size VMID
esxi-prod01:ha-datacenter/datastore1/app01/app01.vmx vmx   import 42949672960
esxi-prod01:ha-datacenter/datastore1/db01/db01.vmx   vmx   import 107374182400
```

## Veelvoorkomende fouten

- **VM op ESXi nog ingeschakeld laten tijdens import**: De ESXi-import vereist dat de bron-VM uit staat om schijfcorruptie te voorkomen. Schakel de VM altijd eerst netjes uit op ESXi.
- **Koppelen aan vCenter in plaats van direct aan de ESXi-host**: De huidige importplugin werkt het snelst en betrouwbaarst wanneer je rechtstreeks verbindt met de ESXi-host waarop de VM geregistreerd staat (vCenter-verbindingen geven lagere doorvoer of beperkingen).
- **Windows-VM start met `INACCESSIBLE_BOOT_DEVICE` (BSOD)**: Als je tijdens de import direct overschakelt van SATA/LSI naar VirtIO-SCSI terwijl de VirtIO-driver nog niet in Windows staat, kan Windows niet booten. Importeer eerst met `SATA` of `SCSI (LSI 53C895A)`, installeer `virtio-win-guest-tools.exe` en schakel daarna over naar VirtIO-SCSI.
- **Netwerkkaart krijgt nieuwe naam in Linux-VM's**: Door de overgang van `vmxnet3` naar `virtio` verandert de interfacenaam (bijv. van `ens192` naar `ens18`). Pas `/etc/netplan/*.yaml` of `/etc/network/interfaces` aan via de noVNC-console.

## Controle achteraf

- De geïmporteerde VM start probleemloos op via `qm start <vmid>` en is bereikbaar op het verwachte IP-adres.
- In de VM zijn VMware Tools verwijderd en draait de `qemu-guest-agent` zonder foutmeldingen.
- Nadat alle VM's zijn gemigreerd, verwijder je de tijdelijke ESXi-storage met `pvesm remove esxi-prod01`.
