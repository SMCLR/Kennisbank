---
id: virt-proxmox-qm-disk-import
title: Losse schijfimages importeren in een Proxmox-VM met qm disk import
category: virtualisatie
subcategory: Proxmox VE
description: Een qcow2-, vmdk- of raw-bestand aan een VM koppelen en als bootschijf instellen.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, qm, qcow2]
tags: [proxmox, qm, disk-import, qcow2, vmdk, raw, migratie]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Proxmox VE Administration Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Heb je een kant-en-klaar schijfimage, bijvoorbeeld een cloudimage of een VMDK uit een andere hypervisor, dan hoef je geen nieuwe installatie te doen. Met `qm disk import` zet je het bestand om naar een volume op een Proxmox-storage en hang je het aan een VM.

## Voorbereiding

1. Maak een lege VM zonder schijf, met de juiste firmware (SeaBIOS of OVMF) en het juiste netwerk.
2. Zet het imagebestand op de Proxmox-host, bijvoorbeeld in `/root`.
3. Noteer de naam van de doelstorage (`pvesm status`).

```bash
# Lege VM 120 aanmaken
qm create 120 --name import-test --memory 2048 --cores 2 --net0 virtio,bridge=vmbr0 --scsihw virtio-scsi-pci
```

## Importeren

```bash
# Image importeren naar storage local-lvm
qm disk import 120 /root/server.qcow2 local-lvm

# Eventueel een doelformaat kiezen (bij bestandsgebaseerde storage)
qm disk import 120 /root/server.vmdk local --format qcow2
```

In Proxmox VE 7 heet het commando `qm importdisk`. De schijf verschijnt daarna als `unused0` bij de VM-instellingen.

## Schijf koppelen en bootvolgorde instellen

```bash
# Het ongebruikte volume als SCSI-schijf koppelen
qm set 120 --scsi0 local-lvm:vm-120-disk-0

# Deze schijf als eerste opstartapparaat gebruiken
qm set 120 --boot order=scsi0
```

Gebruik de exacte volumenaam uit `qm config 120`. Heeft het image UEFI nodig, zet dan `--bios ovmf` en voeg een EFI-schijf toe met `qm set 120 --efidisk0 local-lvm:1`.

| Symptoom na starten | Waarschijnlijke oorzaak |
| --- | --- |
| Geen opstartapparaat | Bootvolgorde niet gezet, of BIOS/UEFI past niet bij het image |
| Schijf niet gevonden in gast | Besturingssysteem mist de virtio-driver; kies tijdelijk `sata0` |
| Netwerk werkt niet | Netwerkinterfacenaam in de gast is veranderd |

## Controle achteraf

- `qm config 120` toont de schijf bij `scsi0` en geen `unused0` meer.
- De VM start via `qm start 120` en de console toont het besturingssysteem.
- Na het testen kun je het bronbestand in `/root` verwijderen om ruimte vrij te maken.

---
id: virt-proxmox-zfs-bootschijf-vervangen
title: Een defecte bootschijf vervangen in een Proxmox ZFS-mirror met proxmox-boot-tool
category: virtualisatie
subcategory: Proxmox VE
description: Partities kopiëren, zpool replace uitvoeren en de bootloader op de nieuwe schijf zetten.
kind: procedure
platform: Proxmox VE 7 en 8 met ZFS-root
difficulty: gevorderd
tech: [Proxmox VE, ZFS, proxmox-boot-tool]
tags: [proxmox, zfs, rpool, mirror, bootloader, sgdisk, resilver]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: Proxmox VE Administration Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een ZFS-installatie van Proxmox VE staat het systeem op de pool `rpool`. Valt één schijf van een mirror uit, dan moet de nieuwe schijf niet alleen in de pool, maar ook een bootloader krijgen. Anders start de host niet meer als de overgebleven schijf later uitvalt.

## Voorbereiding

```bash
# Toestand van de pool en namen van de schijven bekijken
zpool status rpool
lsblk -o NAME,SIZE,MODEL,SERIAL
ls -l /dev/disk/by-id/
```

De nieuwe schijf moet minstens even groot zijn als de gezonde schijf. Bij een standaardinstallatie is partitie 1 een BIOS-bootpartitie, partitie 2 de ESP en partitie 3 de ZFS-partitie.

## Stappen

WAARSCHUWING: `sgdisk -R` overschrijft de partitietabel van het doelapparaat. Controleer de volgorde van bron en doel nauwkeurig.

```bash
# 1. Partitietabel van de gezonde schijf naar de nieuwe schijf kopiëren
sgdisk /dev/disk/by-id/<gezonde-schijf> -R /dev/disk/by-id/<nieuwe-schijf>

# 2. Nieuwe unieke GUID's genereren
sgdisk -G /dev/disk/by-id/<nieuwe-schijf>

# 3. ZFS-partitie vervangen
zpool replace -f rpool <oude-zfs-partitie> /dev/disk/by-id/<nieuwe-schijf>-part3

# 4. Bootloader op de ESP van de nieuwe schijf zetten
proxmox-boot-tool format /dev/disk/by-id/<nieuwe-schijf>-part2
proxmox-boot-tool init /dev/disk/by-id/<nieuwe-schijf>-part2
```

Gebruikt het systeem GRUB in plaats van systemd-boot, voeg dan `grub` toe aan het `init`-commando. De status zie je met `proxmox-boot-tool status`.

## Resilver volgen

```bash
zpool status -v rpool
```

Tijdens het resilveren staat de pool op `DEGRADED`. Wacht tot de nieuwe schijf `ONLINE` is en de melding `resilvered` zonder fouten verschijnt.

## Controle achteraf

- `zpool status rpool` meldt `ONLINE` voor beide mirrordelen en geen bekende data-errors.
- `proxmox-boot-tool status` toont beide ESP's als geconfigureerd.
- Optioneel: start de host een keer met alleen de nieuwe schijf via de BIOS-bootkeuze om te bewijzen dat hij opstart.

---
id: virt-proxmox-vm-locked-qm-unlock
title: Vergrendelde VM in Proxmox VE oplossen: lock-statussen en qm unlock
category: virtualisatie
subcategory: Proxmox VE
description: Betekenis van locks zoals backup, snapshot en migrate, en wanneer ontgrendelen veilig is.
kind: troubleshooting
platform: Proxmox VE 7 en 8
difficulty: gemiddeld
tech: [Proxmox VE, qm, vzdump]
tags: [proxmox, lock, qm-unlock, backup, snapshot, migratie, troubleshooting]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Proxmox VE Administration Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Proxmox zet een lock op een VM zolang een bewerking bezig is, zodat niemand tegelijk iets anders doet. Na een afgebroken taak blijft die lock soms staan en krijg je de melding `VM is locked (backup)`. Dit artikel legt uit hoe je de lock leest en wanneer ontgrendelen veilig is.

## Lock bekijken

```bash
qm config 105 | grep lock
```

| Lock | Veroorzaakt door | Eerst controleren |
| --- | --- | --- |
| `backup` | Back-uptaak (vzdump) | Draait de taak nog? |
| `snapshot` | Snapshot wordt gemaakt | Taaklog in de GUI |
| `snapshot-delete` | Snapshot wordt verwijderd | Taaklog, opslagstatus |
| `rollback` | Terugzetten van een snapshot | Taaklog |
| `migrate` | Migratie naar andere node | Staat de VM op beide nodes? |
| `clone` | Kloon wordt aangemaakt | Is de kloon compleet? |

## Eerst nagaan of de taak nog loopt

```bash
# Lopende taken en vzdump-processen
ps aux | grep -E 'vzdump|qmrestore|qm '
```

Controleer ook Datacenter, Node en Task Log in de webinterface. Ontgrendel nooit terwijl het proces nog schrijft naar de schijf; dat kan de VM-schijf beschadigen.

## Ontgrendelen

```bash
qm unlock 105
```

Voor containers gebruik je `pct unlock <ctid>`.

Na een mislukte back-up kan de VM gestopt zijn of een tijdelijke snapshot hebben achtergelaten. Bekijk `qm listsnapshot 105` en start de VM zo nodig met `qm start 105`. Is een migratie halverwege afgebroken, controleer dan met `qm list` op beide nodes waar de VM echt staat, voordat je ontgrendelt.

Blijft de lock terugkomen, kijk dan in `/var/log/syslog` of de storage vol zit (`pvesm status`) of de back-upbestemming onbereikbaar is.

## Controle achteraf

- `qm config 105` toont geen regel `lock:` meer.
- De VM laat zich starten en stoppen via de GUI.
- De volgende geplande back-up slaagt zonder nieuwe lock.

---
id: virt-proxmox-disk-resize-move
title: VM-schijven in Proxmox VE vergroten en naar andere storage verplaatsen
category: virtualisatie
subcategory: Proxmox VE
description: Resize en move disk uitvoeren via GUI en CLI, en de partitie daarna in de gast vergroten.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, qm, Linux, LVM]
tags: [proxmox, resize, move-disk, storage, growpart, lvm, schijfruimte]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Proxmox VE Administration Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een VM heeft meer schijfruimte nodig, of de schijf moet naar snellere of ruimere storage. Dit artikel laat beide zien, inclusief het vergroten van de partitie in het gastsysteem; dat laatste doet Proxmox niet voor je.

## Voorbereiding

Maak eerst een back-up of snapshot. Een schijf kun je alleen vergroten, nooit verkleinen.

```bash
qm config 110 | grep -E 'scsi|virtio|sata'
pvesm status
```

## Schijf vergroten

In de GUI: kies de VM, Hardware, selecteer de schijf, dan Disk Action en Resize. Via de CLI:

```bash
# 10 GiB erbij op scsi0
qm resize 110 scsi0 +10G

# Of naar een absolute grootte
qm resize 110 scsi0 60G
```

## Partitie in de gast vergroten

| Gast | Opdrachten |
| --- | --- |
| Linux, ext4 op partitie 1 | `growpart /dev/sda 1` en `resize2fs /dev/sda1` |
| Linux, XFS | `growpart /dev/sda 1` en `xfs_growfs /` |
| Linux met LVM | `growpart /dev/sda 3`, `pvresize /dev/sda3`, `lvextend -r -l +100%FREE /dev/<vg>/<lv>` |
| Windows | Schijfbeheer, rechtermuisknop op het volume, Volume uitbreiden |

`growpart` zit op Debian en Ubuntu in het pakket `cloud-guest-utils`.

## Schijf naar andere storage verplaatsen

In de GUI: Hardware, de schijf, Disk Action, Move Storage. Via de CLI:

```bash
# Schijf verplaatsen en het oude volume daarna verwijderen
qm move-disk 110 scsi0 nvme-pool --delete 1
```

Zonder `--delete 1` blijft het oude volume als `unused` staan. De VM mag blijven draaien; de gegevens worden live gekopieerd, wat extra belasting geeft.

## Controle achteraf

- `qm config 110` toont de nieuwe grootte en de juiste storage.
- In de gast tonen `lsblk` en `df -h` (of Schijfbeheer) de extra ruimte.
- Er staat geen `unused`-schijf meer in de hardwarelijst.

---
id: virt-bhyve-freebsd-jails
title: bhyve en jails: virtualisatie en isolatie op FreeBSD
category: virtualisatie
subcategory: Alternatieve Hypervisors
description: Verschil tussen de bhyve-hypervisor en jails, en waar je ze tegenkomt, zoals in TrueNAS CORE en pfSense-omgevingen.
kind: concept
platform: FreeBSD 13 en 14
difficulty: gemiddeld
tech: [FreeBSD, bhyve, jails]
tags: [freebsd, bhyve, jail, vmm, truenas-core, isolatie]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: FreeBSD Handbook | https://docs.freebsd.org/en/books/handbook/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

FreeBSD kent twee eigen manieren om workloads te scheiden: bhyve voor volledige virtuele machines en jails voor lichte isolatie op OS-niveau. Wie TrueNAS CORE of een op FreeBSD gebaseerd firewallplatform beheert, komt beide begrippen tegen.

## Verschil in het kort

| Eigenschap | bhyve | Jail |
| --- | --- | --- |
| Type | Hypervisor met eigen virtuele hardware | Procesisolatie in één kernel |
| Gastbesturingssysteem | Eigen kernel, bijvoorbeeld Linux of Windows | Altijd FreeBSD-userland op de hostkernel |
| Overhead | Hoger, een volledige VM | Zeer laag |
| Vereiste | Hardwarevirtualisatie (VT-x/AMD-V) | Geen |
| Vergelijkbaar met | KVM | Linux-containers |

## bhyve gebruiken

De kernelmodule heet `vmm`. Los gebruik van `bhyve` is lastig; in de praktijk gebruik je een beheertool zoals `vm-bhyve` of de GUI van TrueNAS CORE.

```bash
# Is de module geladen?
kldstat | grep vmm
kldload vmm
```

## Jails gebruiken

Een jail definieer je in `/etc/jail.conf`:

```text
web {
    host.hostname = "web.example.local";
    path = "/jails/web";
    interface = "em0";
    ip4.addr = 192.0.2.10;
    mount.devfs;
    exec.start = "/bin/sh /etc/rc";
    exec.stop = "/bin/sh /etc/rc.shutdown";
}
```

```bash
sysrc jail_enable="YES"
service jail start web
jls
jexec web /bin/sh
```

## Waar kom je het tegen

- TrueNAS CORE (FreeBSD-gebaseerd) biedt jails en bhyve-VM's. TrueNAS SCALE is op Linux gebaseerd en gebruikt daar andere technieken voor.
- pfSense draait op FreeBSD, dus FreeBSD-kennis helpt bij het begrijpen van het platform. Voer op een firewall geen extra workloads uit zonder dat de leverancier dat ondersteunt.

## Controle achteraf

- `jls` toont de jail met een JID en het juiste pad.
- In de jail antwoordt `ifconfig` met het toegewezen adres.
- `kldstat` toont `vmm` zodra je bhyve gebruikt.

---
id: virt-systemd-nspawn-containers
title: Lichtgewicht systeemcontainers met systemd-nspawn en machinectl
category: virtualisatie
subcategory: Containers
description: Een container met een volledig Linux-systeem starten en beheren met ingebouwde systemd-tools.
kind: procedure
platform: Debian 12, Ubuntu 22.04 en 24.04
difficulty: gemiddeld
tech: [systemd, systemd-nspawn, Linux]
tags: [nspawn, machinectl, systemd, container, debootstrap, linux]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: systemd documentatie | https://systemd.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`systemd-nspawn` start een volledig Linux-systeem in een map als container. Het is lichter dan een VM en handig voor tests, bouwomgevingen en het proberen van een andere distributie, zonder extra software zoals Docker.

## Installeren

```bash
sudo apt install systemd-container debootstrap
```

## Een container maken en starten

```bash
# Debian-basissysteem in de standaardmap voor machines
sudo debootstrap stable /var/lib/machines/demo

# Rootwachtwoord instellen (voer het commando uit en volg de prompt)
sudo systemd-nspawn -D /var/lib/machines/demo passwd

# Volledig opstarten met init (-b)
sudo systemd-nspawn -D /var/lib/machines/demo -b
```

Afsluiten doe je met Ctrl+] drie keer snel achter elkaar, of met `poweroff` in de container.

## Beheren met machinectl

Staat de map onder `/var/lib/machines`, dan beheer je de container als service:

```bash
sudo machinectl start demo
machinectl list
sudo machinectl shell demo
sudo machinectl poweroff demo
sudo machinectl enable demo    # starten bij het opstarten van de host
```

## Netwerk en instellingen

Standaard deelt `systemd-nspawn` het netwerk van de host. Voor een eigen virtuele interface zet je in `/etc/systemd/nspawn/demo.nspawn`:

```text
[Network]
VirtualEthernet=yes
```

Zonder `VirtualEthernet` heeft de container dezelfde netwerkpoorten als de host; poortconflicten zijn dan mogelijk.

WAARSCHUWING: `machinectl remove demo` verwijdert het image met alle gegevens. Maak eerst een kopie als je iets wilt bewaren.

## Controle achteraf

- `machinectl list` toont `demo` als `running`.
- `machinectl status demo` toont de processtructuur van de container.
- Na een herstart van de host start `demo` vanzelf als je `enable` hebt gebruikt.

---
id: virt-synology-vmm-container-manager
title: Virtualisatie op een Synology-NAS: Virtual Machine Manager en Container Manager
category: virtualisatie
subcategory: Alternatieve Hypervisors
description: Mogelijkheden, hardware-eisen en beperkingen van VM's en containers op een Synology-NAS.
kind: reference
platform: Synology DSM 7
difficulty: beginner
tech: [Synology DSM, Virtual Machine Manager, Container Manager]
tags: [synology, nas, vmm, container-manager, docker, compose]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Synology | https://www.synology.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Synology-NAS kan naast bestandsopslag ook een paar kleine workloads draaien. Dit artikel geeft een overzicht van de twee pakketten, wat je ervoor nodig hebt en waar de grenzen liggen.

## Twee pakketten

| Pakket | Doel | Typisch gebruik |
| --- | --- | --- |
| Virtual Machine Manager (VMM) | Volledige VM's, onder andere Linux en Windows | Een testserver, een kleine domeincontroller in een lab |
| Container Manager | Docker-containers en Compose-projecten (vroeger het pakket Docker) | Kleine diensten zoals een DNS-filter of monitoringtool |

Beide installeer je via Package Center.

## Hardware-eisen en beperking

- Niet elk model ondersteunt beide pakketten. Controleer op de productpagina van je model en in Synology's compatibiliteitsinformatie of VMM en Container Manager worden ondersteund.
- VMM heeft een processor met hardwarevirtualisatie nodig. Veel instapmodellen met ARM-processor vallen daarom af.
- Meer werkgeheugen is bijna altijd nodig; de NAS-diensten zelf blijven daarnaast draaien.
- Een NAS is geen vervanger voor een hypervisorcluster: er is geen hoge beschikbaarheid zoals bij Proxmox of vSphere, en zware VM-belasting vertraagt de bestandsdiensten.
- Zet VM-schijven bij voorkeur op SSD-opslag; draaiende VM's op trage HDD's voelen traag aan.

## Een containerproject uit Compose

In Container Manager maak je onder Project een nieuw project aan en plak je een Compose-bestand:

```yaml
services:
  web:
    image: nginx:stable
    ports:
      - "8080:80"
    restart: unless-stopped
```

## Praktische tips

- Maak een snapshot of back-up van de VM voor je DSM bijwerkt.
- Bewaar containergegevens in gedeelde mappen met een duidelijke naam, zodat je ze kunt meenemen in je back-ups.
- Publiceer geen containerpoorten rechtstreeks naar internet zonder firewallregel of reverse proxy.

## Controle achteraf

- Het pakket staat als Actief in Package Center.
- De testcontainer of VM start en is bereikbaar op het toegewezen IP-adres en de poort.
- Het resourcegebruik van CPU en geheugen in Resource Monitor blijft onder de grenzen die je voor de NAS-diensten wilt aanhouden.

---
id: virt-multipass-ubuntu-vms
title: Snel Ubuntu-VM's starten met Canonical Multipass
category: virtualisatie
subcategory: Alternatieve Hypervisors
description: Multipass installeren op Windows, macOS of Linux en test-VM's met cloud-init aanmaken.
kind: procedure
platform: Windows 10 en 11, macOS, Ubuntu
difficulty: beginner
tech: [Multipass, Ubuntu, cloud-init]
tags: [multipass, ubuntu, cloud-init, testomgeving, snapshot, lab]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Canonical Multipass | https://multipass.run/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Multipass is een hulpmiddel van Canonical om razendsnel Ubuntu-VM's te starten voor tests en ontwikkeling. Het gebruikt per platform een bestaande hypervisor, zodat je geen installatieproces hoeft te doorlopen.

## Installeren

| Platform | Installatie |
| --- | --- |
| Windows | Installer van multipass.run; kies een backend zoals Hyper-V of VirtualBox |
| macOS | `brew install --cask multipass` of de installer van de website |
| Ubuntu en andere Linux | `sudo snap install multipass` |

## Een VM maken en gebruiken

```bash
# Beschikbare images bekijken
multipass find

# VM met eigen resources
multipass launch 24.04 --name test1 --cpus 2 --memory 2G --disk 20G

multipass list
multipass shell test1
multipass exec test1 -- uname -a
```

Zonder opties krijgt de VM standaardwaarden, die voor serieuzer werk vaak te krap zijn.

## Configureren met cloud-init

Maak een bestand `init.yaml`:

```yaml
#cloud-config
package_update: true
packages:
  - nginx
runcmd:
  - systemctl enable --now nginx
```

```bash
multipass launch 24.04 --name web1 --cloud-init init.yaml
multipass info web1
```

Het IP-adres staat in de uitvoer van `multipass info`.

## Beheer en opruimen

```bash
multipass stop test1
multipass start test1
multipass mount ./project test1:/home/ubuntu/project
```

WAARSCHUWING: `multipass delete --purge test1` verwijdert de VM met alle gegevens definitief. Zonder `--purge` blijft hij herstelbaar tot `multipass purge`.

## Controle achteraf

- `multipass list` toont de VM met status `Running` en een IP-adres.
- Bij het cloud-init-voorbeeld antwoordt `curl http://<ip-adres>` met de nginx-startpagina.
- `multipass exec web1 -- cloud-init status` meldt `done`.

---
id: virt-hashicorp-nomad-orkestratie
title: HashiCorp Nomad: containers en VM's orkestreren zonder Kubernetes
category: virtualisatie
subcategory: Containers
description: Concept van Nomad met jobs, drivers en clients als eenvoudiger alternatief voor Kubernetes.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [HashiCorp Nomad, Docker]
tags: [nomad, orkestratie, hashicorp, jobs, drivers, scheduler]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: HashiCorp Nomad | https://www.nomadproject.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Nomad is een scheduler van HashiCorp die workloads over een groep servers verdeelt. Het is één programma, wat het eenvoudiger op te zetten maakt dan Kubernetes. Nomad draait niet alleen containers, maar ook losse programma's en VM's.

## Begrippen

| Term | Betekenis |
| --- | --- |
| Server | Houdt de clusterstatus bij en plant jobs in |
| Client | Machine waarop taken daadwerkelijk draaien |
| Job | Beschrijving van de gewenste workload in een HCL-bestand |
| Group | Taken die samen op één client draaien |
| Task | Eén proces of container binnen een group |
| Driver | Manier van uitvoeren, onder andere `docker`, `exec`, `java` en `qemu` |

Het `qemu`-stuurprogramma is wat Nomad geschikt maakt voor VM's.

## Een job uitvoeren

Voor een test start je een lokale agent in dev-modus. Die is niet bedoeld voor productie.

```bash
nomad agent -dev
```

In een tweede venster:

```text
job "web" {
  datacenters = ["dc1"]

  group "app" {
    count = 1

    network {
      port "http" {
        to = 80
      }
    }

    task "nginx" {
      driver = "docker"

      config {
        image = "nginx:stable"
        ports = ["http"]
      }
    }
  }
}
```

```bash
nomad job run web.nomad.hcl
nomad job status web
nomad node status
```

De webinterface bereik je standaard op poort 4646 van de server.

## Nomad of Kubernetes

Kies Nomad bij een klein team, gemengde workloads of weinig behoefte aan het grote Kubernetes-ecosysteem. Kies Kubernetes als je veel standaardtools, operators of een beheerd platform bij een cloudprovider wilt gebruiken.

## Controle achteraf

- `nomad job status web` toont een allocation met status `running`.
- `nomad node status` meldt de client als `ready`.
- De nginx-container is bereikbaar op de dynamisch toegewezen poort uit `nomad alloc status`.

---
id: virt-openstack-componenten-overzicht
title: OpenStack-componenten in het kort: Nova, Neutron, Cinder, Glance en Keystone
category: virtualisatie
subcategory: Cloud-Virtualisatie
description: Welke rol elk kernproject speelt bij het leveren van VM's in een private cloud.
kind: concept
platform: OpenStack
difficulty: gemiddeld
tech: [OpenStack, Nova, Neutron, Cinder, Glance, Keystone]
tags: [openstack, nova, neutron, cinder, glance, keystone, private-cloud]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: OpenStack | https://www.openstack.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

OpenStack bouwt een private cloud uit losse projecten die samen VM's als dienst leveren. Voor beheer en troubleshooting moet je weten welk project waarvoor zorgt, zodat je bij een probleem de juiste laag onderzoekt.

## Kernprojecten

| Project | Rol | Vergelijkbaar met |
| --- | --- | --- |
| Keystone | Identiteit, authenticatie en servicecatalogus | Aanmelden en rechten |
| Nova | Compute: maakt VM's aan en plaatst ze op hosts | Hypervisorbeheer |
| Neutron | Netwerken, subnetten, routers en floating IP's | Virtueel netwerk |
| Cinder | Blokopslag (volumes) voor VM's | Virtuele schijven |
| Glance | Beheert images waarvan VM's starten | Templatebibliotheek |
| Horizon | Webdashboard | Beheerportaal |

Swift (objectopslag) en andere projecten zijn optioneel.

## Hoe een VM tot stand komt

1. De gebruiker meldt zich aan; Keystone geeft een token.
2. Nova vraagt Glance om het image en Neutron om een netwerkpoort.
3. Nova kiest een host en start de VM, meestal via KVM.
4. Optioneel hangt Cinder een extra volume eraan.

## Voorbeeldcommando's

```bash
openstack token issue
openstack image list
openstack network list
openstack volume create --size 10 data1

openstack server create --flavor m1.small --image ubuntu-24.04 \
  --network private --key-name mijnsleutel vm1

openstack server list
openstack server show vm1
```

De namen van flavors, images en netwerken verschillen per omgeving. Haal ze eerst op met de lijstcommando's.

## Vaste aanpak bij problemen

| Symptoom | Eerst kijken naar |
| --- | --- |
| Aanmelden of tokens mislukken | Keystone |
| VM blijft in status ERROR | Nova, met `openstack server show` voor de foutmelding |
| Geen netwerk of floating IP | Neutron en beveiligingsgroepen |
| Volume kan niet worden gekoppeld | Cinder en de storagebackend |

## Controle achteraf

- `openstack server list` toont `vm1` met status `ACTIVE`.
- `openstack volume list` toont het volume als `available` of `in-use`.
- Je kunt de VM benaderen op het toegewezen IP-adres met de juiste beveiligingsgroep.
