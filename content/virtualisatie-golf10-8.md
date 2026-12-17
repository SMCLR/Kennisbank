---
id: virt-xcpng-xen-orchestra-architectuur
title: XCP-ng en Xen Orchestra (XO) architectuur als alternatief voor VMware vSphere
category: virtualisatie
subcategory: Alternatieve Hypervisors
description: Uitleg over de architectuur van XCP-ng en Xen Orchestra (XO) als open-source alternatief voor VMware ESXi en vCenter Server.
kind: concept
platform: XCP-ng 8.2 / Xen Orchestra
difficulty: gemiddeld
tech: [XCP-ng, Xen Orchestra, Xen]
tags: [xcpng, xen-orchestra, xen, xapi, dom0, vmware-alternatief, hypervisor, pool, storage-repository]
wp: [B1-K2-W1, P2-K1-W1]
related: [vmware-migratie-naar-hyperv-proxmox-checklist, virt-nutanix-ahv-prism-architectuur, virt-v2v-virt-v2v-vmware-naar-kvm]
status: practice
errorcodes: []
source: XCP-ng Official Documentation | https://docs.xcp-ng.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe XCP-ng en Xen Orchestra (XO) samenwerken als volledig open-source virtualisatieplatform en hoe de componenten zich verhouden tot VMware vSphere. Deze architectuur is geschikt voor organisaties die zonder vendor lock-in of per-core licentiemodellen een gecentraliseerd, HA-geschikt VM-cluster willen beheren.

## Architectuur en kernbegrippen

XCP-ng is een Type-1 bare-metal hypervisor gebaseerd op het Xen-project en de XAPI-beheerstack (*XenServer API*). Op elke host draait de Xen-hypervisor direct op de hardware, met daarboven één geprivilegieerd beheerdomein (`dom0`) op Linux en geïsoleerde gast-VM's (`domU`). Meerdere hosts vormen samen een **Pool** met één *Pool Coordinator* die de gedeelde configuratiedatabase bijhoudt.

Waar ESXi wordt beheerd door vCenter Server, gebruik je voor XCP-ng **Xen Orchestra (XO)**. XO draait als losse web-appliance (of vanuit broncode) en communiceert via XAPI met één of meerdere pools. Naast VM-beheer biedt XO ingebouwde functies zoals *Delta Backups*, *Continuous Replication*, een VMware-importwizard en op rollen gebaseerde toegangscontrole (RBAC).

| XCP-ng / XO component | Rol in het platform | VMware vSphere equivalent |
| --- | --- | --- |
| `XCP-ng Host` | Bare-metal Xen hypervisor met `dom0` en XAPI | VMware ESXi host |
| `Pool` | Groep hosts met gedeelde opslag, netwerk en HA | vSphere Cluster |
| `Pool Coordinator` | Hoofdhost die pool-metadata en XAPI-verkeer coördineert | vCenter-coördinatie / HA Primary |
| `Storage Repository (SR)` | Opslagdoel voor virtuele schijven (NFS, iSCSI, LVM, XOSTOR) | Datastore (VMFS / NFS) |
| `Xen Orchestra (XO)` | Centrale webinterface voor beheer, back-ups en replicatie | vCenter Server + back-uptool |
| `PIF` / `VIF` | Fysieke en virtuele netwerkinterfaces op een bridge/OVS | vmnic / VM-netwerkadapter |

## Configuratie en commando's

Op een XCP-ng host inspecteer je via SSH de pool, hosts, opslag en VM's met de ingebouwde `xe`-CLI zonder wijzigingen aan te brengen:

```bash safe
xe pool-list
xe host-list params=name-label,address,software-version
xe sr-list type=nfs
xe vm-list is-control-domain=false
```

Een nieuwe host toevoegen aan een bestaande pool en een VM live migreren naar een andere host binnen dezelfde pool voer je uit met beheerrechten:

```bash change admin
xe pool-join master-address=10.10.20.11 master-username=root master-password=<wachtwoord>
xe vm-migrate vm=app-srv-01 host=xcpng-node02 live=true
```

## Voorbeeld

Voorbeelduitvoer van `xe host-list` en `xe sr-list` op een 3-node XCP-ng pool:

```text output
uuid ( RO)                : 4a9e8c12-71b0-4f3a-9c2d-01e4a6b8c910
          name-label ( RW): xcpng-node01
             address ( RO): 10.10.20.11
    software-version (MRO): product_version: 8.2.1; build_number: release/yangtze

uuid ( RO)                : 8f12d4b0-3e91-41c8-a5b7-92d1c4e8a302
          name-label ( RW): NFS-Prod-SR01
                type ( RO): nfs
        physical-size ( RO): 4398046511104
```

## Veelvoorkomende fouten

- **Heterogene CPU's in één pool zonder masking**: XCP-ng vereist gelijke CPU-families binnen een pool voor live migratie. Verschillende generaties veroorzaken een `HOST_INCOMPATIBLE_WITH_POOL`-fout tenzij CPU-feature masking of een aparte pool wordt gebruikt.
- **Te weinig RAM voor `dom0`**: Bij hosts met veel VM's of zware I/O kan een te krappe `dom0`-geheugenlimiet leiden tot trage XAPI-reacties of mislukte back-ups. Controleer `xl info` en pas zo nodig `dom0_mem` aan.
- **XOA vergeten te scheiden van productie-SR**: Als de Xen Orchestra-VM op een defecte gedeelde storage-pool staat, verlies je tijdelijk centraal beheer; plaats XOA bij voorkeur op onafhankelijke opslag met een geautomatiseerde configuratieback-up.
- **Verouderde Guest Tools in Windows-VM's**: Zonder XCP-ng PV-drivers werken live migratie, nette shutdowns en optimale netwerk- en schijfprestaties niet betrouwbaar.

## Controle achteraf

- `xe host-list params=name-label,enabled` toont alle pool-nodes met `enabled: true`.
- In Xen Orchestra onder **Home > Pools** staat de poolstatus op gezond zonder openstaande waarschuwingen over XAPI of gedeelde SR's.
- Een test-live-migratie tussen twee nodes slaagt zonder pakketverlies op de VM.
---
id: virt-nutanix-ahv-prism-architectuur
title: Nutanix AHV hypervisor, Controller VM (CVM) en Prism Central architectuur
category: virtualisatie
subcategory: Alternatieve Hypervisors
description: Overzicht van de Nutanix hyperconverged architectuur met de AHV-hypervisor, de Controller VM (CVM), Prism Element en Prism Central.
kind: concept
platform: Nutanix AOS / AHV
difficulty: gevorderd
tech: [Nutanix AHV, Nutanix AOS, KVM]
tags: [nutanix, ahv, cvm, prism-element, prism-central, hci, acli, ncli, storage-container]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-xcpng-xen-orchestra-architectuur, vmware-migratie-naar-hyperv-proxmox-checklist, kvm-libvirt-virsh-basis]
status: practice
errorcodes: []
source: Nutanix Bible & AHV Administration Guide | https://portal.nutanix.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe Nutanix een hyperconverged infrastructuur (HCI) opbouwt rond de eigen **AHV**-hypervisor (*Acropolis Hypervisor*), de **Controller VM (CVM)** en de beheerlaag **Prism**. Dit helpt beheerders om opslagstromen, high availability en dagelijks CLI-beheer op een Nutanix-cluster correct te interpreteren.

## Architectuur en kernbegrippen

Nutanix AHV is een geharde enterprise-hypervisor gebaseerd op Linux KVM en Open vSwitch. Op elke fysieke node draait verplicht één **Controller VM (CVM)** die via PCI-passthrough directe toegang heeft tot de lokale SSD- en NVMe-controller van die node. Alle CVM's in het cluster vormen samen het gedistribueerde opslagsysteem (**AOS Distributed Storage**), dat lokaal opslagverkeer via data-locality afhandelt en synchroon repliceert naar andere nodes (Replication Factor 2 of 3).

Gast-VM's draaien naast de CVM op AHV en lezen en schrijven virtuele schijven via de lokale CVM. Voor beheer gebruikt Nutanix twee niveaus: **Prism Element** (ingebouwd in elk cluster voor lokaal beheer) en **Prism Central** (een losse multi-cluster appliance voor centrale aansturing, Microsegmentation/Flow, analytics en self-service).

| Component | Functie binnen Nutanix HCI | Beheerinterface / CLI |
| --- | --- | --- |
| `AHV Host` | KVM-gebaseerde hypervisor voor rekenkracht en virtuele switches | `ssh root@<ahv-ip>`, `virsh` |
| `CVM` | Opslagcontroller-VM die lokale schijven bundelt in de storage pool | `ssh nutanix@<cvm-ip>`, `ncli`, `acli` |
| `Storage Container` | Logisch opslagbeleid (RF2/RF3, compressie, deduplicatie) binnen één pool | Prism Element / `ncli container` |
| `Prism Element` | Webinterface en API voor één specifiek cluster | `https://<cluster-vip>:9440` |
| `Prism Central` | Multi-cluster beheer, Flow-beveiliging, templates en lifecycle | `https://<pc-ip>:9440` |

## Configuratie en commando's

Na inloggen via SSH op een CVM controleer je de clusterstatus, opslagcontainers, netwerken en VM's met alleen-lezen commando's:

```bash safe
cluster status
ncli cluster info
ncli container ls
acli net.list
acli vm.list
```

Met `acli` (Acropolis CLI) maak je op de CVM een nieuwe VM aan, koppel je een schijf uit een image en voeg je een VLAN-netwerkadapter toe:

```bash change admin
acli vm.create web-prd-01 memory=8G num_vcpus=4
acli vm.disk_create web-prd-01 clone_from_image=ubuntu-2404-template
acli vm.nic_create web-prd-01 network=VLAN-20-Prod
acli vm.on web-prd-01
```

## Voorbeeld

Uitvoer van `acli vm.list` en een samenvatting van `ncli cluster info` op een 3-node AHV-cluster:

```text output
VM name            VM UUID
web-prd-01         9b42c1a0-5d8e-4c11-9a7f-21e0b8c3d412
db-prd-01          3e17f9c4-8a2b-4d09-b6c1-84a2f0e9c501

    Cluster Id                : 00061a2b-4c3d-5e6f-7890-abcdef123456::981234
    Cluster Name              : ntx-prod-ams01
    Cluster Version           : 6.10.1
    External IP address       : 10.20.10.50
    Redundancy Factor         : 2
```

## Veelvoorkomende fouten

- **Een AHV-host herstarten zonder CVM-onderhoudsmodus**: Direct rebooten van een node zonder de CVM netjes in maintenance mode te zetten kan opslag-resiliency tijdelijk verbreken en onnodige rebuilds veroorzaken.
- **Beheercommando's op de AHV-host in plaats van de CVM uitvoeren**: VM-wijzigingen via `virsh` op de AHV-host omzeilen de Acropolis-database en worden door het cluster overschreven of veroorzaken drift. Gebruik altijd Prism of `acli` op de CVM.
- **Te krappe CVM-geheugentoewijzing bij deduplicatie of Flow**: Onvoldoende RAM voor de CVM leidt tot hoge opslaglatency en instabiele services; volg altijd de Nutanix sizing-richtlijnen per feature.
- **Vergeten van Nutanix VirtIO-drivers bij Windows-migraties**: Zonder VirtIO-drivers start een geïmporteerde Windows-VM met een `INACCESSIBLE_BOOT_DEVICE`-fout op AHV.

## Controle achteraf

- `cluster status` op een CVM rapporteert alle services als `UP` op elke node.
- `ncc health_checks run_all` in Prism of op de CVM eindigt zonder `FAIL`-meldingen.
- In Prism Element staat de **Data Resiliency Status** op `OK` met voldoende vrije capaciteit voor minimaal één node-uitval.
---
id: virt-openstack-nova-neutron-cinder-overzicht
title: OpenStack kerncomponenten (Keystone, Nova, Neutron, Cinder, Glance) in een private cloud
category: virtualisatie
subcategory: Alternatieve Hypervisors
description: Uitleg over de samenwerking tussen Keystone, Nova, Neutron, Cinder en Glance binnen een OpenStack private cloud.
kind: concept
platform: OpenStack / Linux
difficulty: gevorderd
tech: [OpenStack, KVM, Linux]
tags: [openstack, keystone, nova, neutron, cinder, glance, private-cloud, iaas, cli]
wp: [B1-K2-W1, P2-K1-W1]
related: [openstack-nova-projectquota-diagnose, openstack-server-groups-affinity, kvm-libvirt-virsh-basis]
status: practice
errorcodes: []
source: OpenStack Documentation | https://docs.openstack.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe de vijf kernservices van OpenStack (**Keystone**, **Nova**, **Neutron**, **Cinder** en **Glance**) samenwerken om Infrastructure-as-a-Service (IaaS) in een private cloud te leveren. Dit overzicht helpt bij het ontwerpen, beheren en analyseren van VM-provisioning in OpenStack.

## Architectuur en kernbegrippen

OpenStack is geen losse hypervisor, maar een modulaire cloud-orchestratielaag die bovenop hypervisors (meestal KVM/libvirt), software-defined networking (OVN/OVS) en opslagbackends (zoals Ceph RBD of SAN) draait. Elke service heeft een eigen REST-API, communiceert asynchroon via een message broker (meestal RabbitMQ) en bewaart zijn status in een relationele database (zoals MariaDB).

Wanneer een gebruiker een nieuwe instance start, vraagt de client eerst een token aan bij **Keystone**. Vervolgens valideert **Nova** de quota en kiest via `nova-scheduler` een geschikte compute-node. Nova haalt de gekozen image op bij **Glance**, vraagt een virtuele netwerkpoort aan bij **Neutron** en koppelt optioneel persistente block-storage vanuit **Cinder**.

| Service | Projectnaam | Taak in de private cloud | Typische backend |
| --- | --- | --- | --- |
| Identity | `Keystone` | Authenticatie (tokens), autorisatie (RBAC), projecten en servicecatalogus | SQL / LDAP / OIDC |
| Compute | `Nova` | Lifecycle, scheduling en plaatsing van virtuele machines (instances) | KVM / libvirt |
| Networking | `Neutron` | Virtuele netwerken, subnets, routers, security groups en floating IP's | OVN / Open vSwitch |
| Block Storage | `Cinder` | Persistente virtuele volumes, snapshots en volume-types | Ceph RBD / iSCSI / LVM |
| Image | `Glance` | Opslag en distributie van VM-images (qcow2, raw) en metadata | Ceph / Swift / lokaal |

## Configuratie en commando's

Na het laden van je OpenStack-credentials (`source openrc.sh`) controleer je de servicecatalogus en de status van compute-, netwerk-, volume- en imageservices met alleen-lezen CLI-commando's:

```bash safe
openstack catalog list
openstack compute service list
openstack network agent list
openstack volume service list
openstack image list
```

Een nieuwe instance aanmaken met een Glance-image, flavor, Neutron-netwerk en een bestaand Cinder-volume:

```bash change admin
openstack volume create --size 50 --type ceph-ssd data-vol-01
openstack server create --image ubuntu-24.04 --flavor m1.medium --network prod-net-01 --key-name ops-key app-node-01
openstack server add volume app-node-01 data-vol-01
```

## Voorbeeld

Uitvoer van `openstack compute service list` in een werkend OpenStack-cluster met twee compute-nodes:

```text output
+----+----------------+-----------+----------+---------+-------+----------------------------+
| ID | Binary         | Host      | Zone     | Status  | State | Updated At                 |
+----+----------------+-----------+----------+---------+-------+----------------------------+
|  1 | nova-scheduler | ctrl-01   | internal | enabled | up    | 2026-12-10T10:15:02.000000 |
|  2 | nova-conductor | ctrl-01   | internal | enabled | up    | 2026-12-10T10:15:04.000000 |
|  5 | nova-compute   | comp-01   | nova     | enabled | up    | 2026-12-10T10:15:01.000000 |
|  6 | nova-compute   | comp-02   | nova     | enabled | up    | 2026-12-10T10:15:03.000000 |
+----+----------------+-----------+----------+---------+-------+----------------------------+
```

## Veelvoorkomende fouten

- **Foutmelding `No valid host was found` bij het starten van een instance**: Dit duidt vaak op onvoldoende vCPU/RAM op compute-nodes, een foutieve beschikbaarheidszone of een `nova-compute`-service met status `down`. Controleer `openstack compute service list` en de `nova-scheduler`-logs.
- **Tijdsverschil tussen controller en compute-nodes**: Zonder werkende NTP/Chrony-synchronisatie verlopen Keystone-tokens te vroeg en markeren services elkaar als `down`.
- **Instance blijft in status `BUILD` hangen op netwerkpoort**: Als Neutron of de OVN/OVS-agent de `network-vif-plugged`-notificatie niet terugstuurt naar Nova, faalt de boot. Controleer `openstack network agent list`.
- **Verkeerd image-formaat bij Ceph-backend**: Een `qcow2`-image in Glance op een Ceph RBD-backend dwingt volledige conversie en extra schrijfverkeer af; upload images bij voorkeur als `raw` voor snelle copy-on-write clones.

## Controle achteraf

- Alle verwachte services in `openstack compute service list`, `openstack network agent list` en `openstack volume service list` staan op `enabled` en `up`.
- `openstack server list` toont de nieuwe instance met status `ACTIVE` en een toegewezen IP-adres.
- `openstack volume show data-vol-01` meldt status `in-use` met een geldige koppeling aan de instance.
---
id: virt-virtualbox-headless-nat-hostonly-lab
title: VirtualBox geavanceerd gebruiken voor netwerklabs met Internal Networks, NAT Network en Headless mode
category: virtualisatie
subcategory: Alternatieve Hypervisors
description: Praktische handleiding voor het bouwen van geïsoleerde VirtualBox-netwerklabs met Internal Networks, NAT Network, Host-Only en Headless mode via VBoxManage.
kind: procedure
platform: Oracle VirtualBox 7
difficulty: gemiddeld
tech: [VirtualBox, VBoxManage, Netwerk]
tags: [virtualbox, vboxmanage, headless, nat-network, internal-network, host-only, labomgeving, vrde]
wp: [B1-K2-W1, B1-K2-W2]
related: [virtualbox-vboxmanage-basis, virtualisatie-nested-virtualisatie-labomgeving-opzetten, virt-lab-gns3-eve-ng-nested-hypervisor]
status: practice
errorcodes: []
source: Oracle VirtualBox User Manual | https://www.virtualbox.org/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een reproduceerbaar, geïsoleerd netwerklab opzetten in Oracle VirtualBox zonder de grafische interface open te hoeven houden. Door **NAT Network**, **Internal Network**, **Host-Only** en **Headless mode** slim te combineren, simuleer je realistische router-, firewall- en servertopologieën met laag geheugengebruik.

## Architectuur en netwerkmodi

Standaard staat een VirtualBox-VM op *NAT*, waarbij elke VM achter een eigen geïsoleerde router hangt en VM's onderling niet kunnen communiceren. Voor multi-VM labs gebruik je gespecialiseerde netwerkmodi per netwerkkaart (NIC):

| Netwerkmodus | VM naar internet | VM naar VM | Host naar VM | Typische toepassing in lab |
| --- | --- | --- | --- | --- |
| `NAT` | Ja | Nee | Alleen via port-forward | Losse VM met internettoegang |
| `NAT Network` | Ja (gedeelde NAT) | Ja | Alleen via port-forward | WAN-zijde van labrouter of servergroep |
| `Internal Network` | Nee | Ja (binnen segment) | Nee | Geïsoleerd LAN/DMZ achter een lab-firewall |
| `Host-Only` | Nee | Ja | Ja | Beheernetwerk voor SSH/RDP vanaf de host |

In **Headless mode** draaien VM's als achtergrondproces (`VBoxHeadless`) zonder GUI-venster. Dat spaart RAM en voorkomt dat je per ongeluk een draaiende router-VM afsluit. Beheer gebeurt via SSH/RDP over de Host-Only adapter of via VRDE (*VirtualBox Remote Desktop Extension*).

## Stappenplan

Controleer eerst de bestaande NAT-netwerken, Host-Only adapters en geregistreerde VM's:

```powershell safe
VBoxManage list natnetworks
VBoxManage list hostonlyifs
VBoxManage list vms
```

Maak daarna een gedeeld NAT Network aan voor de WAN-kant van een labrouter, koppel een Internal Network aan de LAN-kant en start de VM's in headless mode:

```powershell change admin
VBoxManage natnetwork add --netname LabWAN --network "10.99.0.0/24" --enable --dhcp on
VBoxManage modifyvm "lab-router" --nic1 natnetwork --nat-network1 "LabWAN"
VBoxManage modifyvm "lab-router" --nic2 intnet --intnet2 "LabLAN-10"
VBoxManage modifyvm "lab-router" --nic3 hostonly --hostonlyadapter3 "VirtualBox Host-Only Ethernet Adapter"
VBoxManage modifyvm "lab-srv01" --nic1 intnet --intnet1 "LabLAN-10"
VBoxManage startvm "lab-router" --type headless
VBoxManage startvm "lab-srv01" --type headless
```

Wil je een draaiende headless VM netjes afsluiten via ACPI in plaats van hard uitzetten:

```powershell change admin
VBoxManage controlvm "lab-srv01" acpipowerbutton
```

## Voorbeeld

Uitvoer van `VBoxManage list runningvms` en `VBoxManage list natnetworks` tijdens een actief lab:

```text output
"lab-router" {6c41a2b8-9d10-4f32-8a7e-1b2c3d4e5f60}
"lab-srv01" {9f82e1c3-4b5a-4d71-9c02-7a8b9c0d1e2f}

NetworkName:    LabWAN
IP:             10.99.0.1
Network:        10.99.0.0/24
IPv6 Enabled:   No
DHCP Enabled:   Yes
Enabled:        Yes
```

## Veelvoorkomende fouten

- **Internal Network-naam verkeerd gespeld**: Namen zoals `LabLAN-10` en `lablan-10` zijn hoofdlettergevoelig; VM's met een afwijkende spelling zitten op aparte virtuele switches en kunnen elkaar niet bereiken.
- **DHCP-conflict tussen VirtualBox en labrouter**: Op een NAT Network of Host-Only adapter kan de ingebouwde VirtualBox DHCP-server botsen met een eigen DHCP-server in het lab. Schakel overbodige DHCP uit met `--dhcp off`.
- **Host-Only subnet geblokkeerd in VirtualBox 7**: Vanaf VirtualBox 6.1.28/7.0 staat standaard alleen `192.168.56.0/21` toe voor Host-Only, tenzij extra bereiken zijn vrijgegeven in `/etc/vbox/networks.conf` (of `%USERPROFILE%\.VirtualBox\networks.conf`).
- **Vergeten dat `poweroff` data kan beschadigen**: Gebruik `acpipowerbutton` voor een nette shutdown; `poweroff` is gelijk aan het uittrekken van de stekker.

## Controle achteraf

- `VBoxManage list runningvms` toont alle gestarte lab-VM's.
- `VBoxManage showvminfo "lab-router" --machinereadable` bevestigt dat `nic1`, `nic2` en `nic3` aan de juiste netwerken gekoppeld zijn.
- Vanaf de host is `lab-router` bereikbaar via SSH op het Host-Only IP-adres, terwijl `lab-srv01` alleen via `lab-router` internettoegang heeft.
---
id: virt-qemu-emulatie-arm64-x86-cross
title: Cross-architecture virtualisatie en emulatie (ARM64 op x86_64) met QEMU user-mode en system-mode
category: virtualisatie
subcategory: KVM en libvirt
description: Uitleg en commando's voor het draaien van ARM64-binaries en volledige ARM64-VM's op een x86_64 Linux-host met QEMU user-mode (binfmt_misc) en system-mode (TCG).
kind: procedure
platform: Linux / QEMU
difficulty: gevorderd
tech: [QEMU, Linux, ARM64]
tags: [qemu, arm64, aarch64, emulatie, cross-architecture, binfmt-misc, tcg, user-mode, system-mode]
wp: [B1-K2-W1, P2-K1-W1]
related: [kvm-libvirt-virsh-basis, virt-firecracker-microvms-isolatie, virtualisatie-nested-virtualisatie-labomgeving-opzetten]
status: practice
errorcodes: []
source: QEMU Documentation | https://www.qemu.org/docs/master/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

ARM64 (`aarch64`) software, containers of volledige besturingssystemen bouwen en testen op een standaard `x86_64` Linux-server zonder fysieke ARM-hardware. Met QEMU kies je gericht tussen **user-mode emulatie** (snel voor binaries en containers) en **system-mode emulatie** (volledige virtuele machine met eigen kernel en UEFI-firmware).

## Architectuur en kernbegrippen

Hardware-acceleratie via KVM werkt alleen wanneer host en gast dezelfde CPU-architectuur delen. Bij cross-architecture uitvoering (ARM64 op `x86_64`) vertaalt QEMU CPU-instructies dynamisch via **TCG** (*Tiny Code Generator*).

QEMU biedt hiervoor twee fundamenteel verschillende modi:

| Modus | Binary op Debian/Ubuntu | Wat wordt geëmuleerd | Typische toepassing |
| --- | --- | --- | --- |
| `User-mode` | `qemu-aarch64-static` | Alleen gebruikersruimte-instructies; syscalls gaan naar host-kernel | ARM64 Docker-builds (`buildx`), chroot, CI/CD-tests |
| `System-mode` | `qemu-system-aarch64` | Volledige ARM64 CPU, VirtIO-apparaten, UEFI-firmware en eigen kernel | Volledige ARM64 Linux-VM, kernel- en image-ontwikkeling |

In user-mode koppelt de Linux-kernel via **`binfmt_misc`** automatisch elke ARM64 ELF-binary aan `qemu-aarch64-static`, waardoor je ARM64-containers en binaries transparant kunt uitvoeren alsof ze native zijn.

## Stappenplan

Installeer op een Debian- of Ubuntu-host de benodigde pakketten voor zowel user-mode (`qemu-user-static`) als system-mode (`qemu-system-arm` en `qemu-efi-aarch64`):

```bash change admin
apt-get update
apt-get install -y qemu-user-static binfmt-support qemu-system-arm qemu-efi-aarch64
```

Controleer of `binfmt_misc` de `aarch64`-handler correct heeft geregistreerd:

```bash safe
update-binfmts --display qemu-aarch64
uname -m
```

Start een volledige ARM64 system-mode VM met UEFI-firmware, een VirtIO-schijf en seriële console (zonder grafische overhead):

```bash change admin
qemu-system-aarch64 \
  -machine virt \
  -cpu cortex-a72 \
  -smp 4 \
  -m 4096 \
  -bios /usr/share/qemu-efi-aarch64/QEMU_EFI.fd \
  -drive if=virtio,file=/var/lib/libvirt/images/ubuntu-arm64.qcow2,format=qcow2 \
  -netdev user,id=net0,hostfwd=tcp::2222-:22 \
  -device virtio-net-pci,netdev=net0 \
  -nographic
```

## Voorbeeld

Uitvoer van `update-binfmts --display qemu-aarch64` op een `x86_64` host:

```text output
qemu-aarch64 (enabled):
     package = qemu-user-static
        type = magic
      offset = 0
       magic = \x7f\x45\x4c\x46\x02\x01\x01\x00\x00\x00\x00\x00\x00\x00\x00\x00\x02\x00\xb7\x00
 interpreter = /usr/libexec/qemu-binfmt/aarch64-binfmt-P
    detector =
```

## Veelvoorkomende fouten

- **`-enable-kvm` meegeven bij cross-architecture**: KVM ondersteunt geen kruislingse emulatie tussen `x86_64` en `aarch64`. QEMU weigert te starten met een KVM-fout; gebruik TCG (zonder `-enable-kvm`).
- **Ontbrekende UEFI-firmware (`QEMU_EFI.fd`)**: Zonder `-bios` of `pflash`-firmware boot een standaard ARM64 cloud- of ISO-image niet op het `virt`-machineprofiel.
- **Dynamische in plaats van statische `qemu-aarch64` in containers/chroots**: Binnen een geïsoleerde ARM64-container ontbreken de `x86_64` shared libraries van de host. Gebruik altijd `qemu-aarch64-static` (met `F`-flag in `binfmt_misc`).
- **Onrealistische prestatieverwachtingen**: TCG-emulatie is aanzienlijk trager dan native KVM (vaak 5x tot 15x langzamer). Gebruik system-mode voor functionele validatie en echte ARM64-nodes voor performance-benchmarks.

## Controle achteraf

- In een ARM64-container of in de gebootte system-mode VM geeft `uname -m` de waarde `aarch64` terug.
- `ss -tlnp | grep 2222` op de host bevestigt dat de SSH-portforward naar de geëmuleerde ARM64-VM actief is.
- In user-mode start `docker run --rm --platform linux/arm64 alpine uname -m` foutloos met uitvoer `aarch64`.
---
id: virt-firecracker-microvms-isolatie
title: MicroVM's met AWS Firecracker en Kata Containers voor snelle VM-isolatie
category: virtualisatie
subcategory: Containers
description: Uitleg over hoe microVM's met AWS Firecracker en Kata Containers de opstartsnelheid van containers combineren met hardware-virtualisatie via KVM.
kind: concept
platform: Linux / KVM / Firecracker
difficulty: gevorderd
tech: [Firecracker, Kata Containers, KVM]
tags: [firecracker, microvm, kata-containers, kvm, isolatie, serverless, containerd, multi-tenant]
wp: [B1-K2-W1, P2-K1-W1]
related: [kvm-libvirt-virsh-basis, virt-qemu-emulatie-arm64-x86-cross, virtualisatie-nested-virtualisatie-labomgeving-opzetten]
status: practice
errorcodes: []
source: Firecracker & Kata Containers Documentation | https://firecracker-microvm.github.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wat microVM's zijn, waarom ze sterker isoleren dan reguliere Linux-containers en hoe technologieën zoals **AWS Firecracker** en **Kata Containers** worden ingezet voor multi-tenant workloads, CI/CD-runners en serverless platforms.

## Architectuur en kernbegrippen

Standaard containers (Docker, containerd) delen allemaal dezelfde Linux-hostkernel en vertrouwen op namespaces, cgroups en seccomp voor isolatie. Een kernel-kwetsbaarheid kan daardoor leiden tot een *container escape*. Traditionele QEMU/KVM-VM's lossen dit op met een eigen gastkernel, maar hebben relatief veel geheugenoverhead en seconden opstarttijd door BIOS/UEFI en uitgebreide hardware-emulatie.

**Firecracker** is een minimalistische Virtual Machine Monitor (VMM) geschreven in Rust die direct op Linux **KVM** draait. Door alle legacy-apparaten (PCI, USB, BIOS, VGA) weg te laten en uitsluitend een handvol paravirtuele VirtIO-apparaten (netwerk, block, vsock, serial) te bieden, start een microVM in minder dan 125 milliseconden met circa 5 MiB geheugenoverhead. **Kata Containers** integreert dit model (via Firecracker, Cloud Hypervisor of QEMU) naadloos in OCI-runtimes zoals `containerd` en Kubernetes via een `RuntimeClass`.

| Eigenschap | Standaard container (`runc`) | MicroVM (Firecracker / Kata) | Traditionele VM (QEMU/KVM) |
| --- | --- | --- | --- |
| Isolatiegrens | Gedeelde hostkernel (namespaces) | Eigen gastkernel + KVM hardware-isolatie | Eigen gastkernel + volledige hardware-emulatie |
| Opstarttijd | ~50 - 150 ms | ~125 - 300 ms | ~5 - 30 seconden |
| Geheugenoverhead | Zeer laag (< 5 MiB) | Laag (~5 - 20 MiB per microVM) | Hoog (tientallen tot honderden MiB) |
| Aanvalsoppervlak | Hostkernel direct bereikbaar | Minimale Rust VMM + `jailer` | Grotere C-codebase met legacy-emulatie |
| Typisch gebruik | Vertrouwde microservices | Multi-tenant SaaS, serverless, CI-runners | Legacy OS, Windows, volledige servers |

## Configuratie en commando's

Controleer eerst op een Linux-host of KVM-hardwarevirtualisatie beschikbaar is voor Firecracker of Kata:

```bash safe
ls -l /dev/kvm
egrep -c '(vmx|svm)' /proc/cpuinfo
```

Een Firecracker-microVM wordt geconfigureerd via een lokale Unix-socket REST-API. Start eerst het Firecracker-proces en stel daarna kernel, rootfs en bootactie in:

```bash change admin
firecracker --api-sock /tmp/firecracker.socket &

curl --unix-socket /tmp/firecracker.socket -i -X PUT "http://localhost/boot-source" \
  -H "Content-Type: application/json" \
  -d '{"kernel_image_path":"/var/lib/firecracker/vmlinux","boot_args":"console=ttyS0 reboot=k panic=1 pci=off"}'

curl --unix-socket /tmp/firecracker.socket -i -X PUT "http://localhost/drives/rootfs" \
  -H "Content-Type: application/json" \
  -d '{"drive_id":"rootfs","path_on_host":"/var/lib/firecracker/rootfs.ext4","is_root_device":true,"is_read_only":false}'

curl --unix-socket /tmp/firecracker.socket -i -X PUT "http://localhost/actions" \
  -H "Content-Type: application/json" \
  -d '{"action_type":"InstanceStart"}'
```

Gebruik je Kata Containers met `containerd`, dan start je een OCI-container direct in een geïsoleerde microVM:

```bash change admin
ctr run --rm -t --runtime io.containerd.kata.v2 docker.io/library/alpine:latest kata-test uname -r
```

## Voorbeeld

Uitvoer van een geslaagde Firecracker API-aanroep (`InstanceStart`) en het kernelverschil bij Kata Containers:

```text output
HTTP/1.1 204 No Content
Server: Firecracker API
Connection: keep-alive

# Hostkernel: 6.8.0-45-generic
# Container via io.containerd.kata.v2:
6.1.90
```

## Veelvoorkomende fouten

- **Geen `/dev/kvm` beschikbaar in cloud-VM**: Firecracker vereist hardwarevirtualisatie (bare-metal of nested virtualization). Op standaard cloud-instances zonder nested KVM start Firecracker niet.
- **Firecracker in productie draaien zonder `jailer`**: In productie hoort elke Firecracker-instantie via de meegeleverde `jailer`-binary in een eigen chroot, cgroup en unprivileged UID te draaien voor maximale afscherming.
- **Vergeten dat Firecracker geen Windows of legacy BIOS ondersteunt**: Firecracker boot uitsluitend ongecomprimeerde Linux-kernels (`vmlinux`) zonder BIOS/UEFI; voor Windows-workloads is QEMU/KVM of Cloud Hypervisor vereist.
- **Te hoge opslag-IOPS zonder rate limiting**: Multi-tenant microVM's kunnen de hostschijf verzadigen als je geen `rate_limiter` instelt op de VirtIO-block- en netwerkinterfaces.

## Controle achteraf

- `curl --unix-socket /tmp/firecracker.socket http://localhost/` retourneert status `Running` voor de actieve microVM.
- Bij Kata Containers toont `uname -r` binnen de container de eigen Kata-gastkernel in plaats van de hostkernel.
- `ps aux | grep firecracker` laat per gestarte workload een afzonderlijk, geïsoleerd VMM-proces zien.
---
id: virt-v2v-virt-v2v-vmware-naar-kvm
title: Virtuele machines converteren van VMware naar KVM en Proxmox met virt-v2v en driver-injectie
category: virtualisatie
subcategory: KVM en libvirt
description: Praktisch stappenplan om VMware ESXi- en OVA-machines met virt-v2v om te zetten naar KVM of Proxmox VE inclusief automatische VirtIO-driver-injectie.
kind: procedure
platform: Linux / KVM / Proxmox VE
difficulty: gevorderd
tech: [virt-v2v, KVM, VMware vSphere]
tags: [virt-v2v, v2v, vmware, kvm, proxmox, virtio, migratie, ova, qcow2]
wp: [P2-K1-W1, P2-K2-W1]
related: [ha-dr-p2v-v2v-concept, vmware-migratie-naar-hyperv-proxmox-checklist, virtualisatie-ovf-ova-importeren-exporteren-valkuilen, virt-p2v-fysieke-server-virtualiseren]
status: practice
errorcodes: []
source: libguestfs / virt-v2v Manual | https://libguestfs.org/virt-v2v.1.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bestaande virtuele machines van VMware vSphere/ESXi geautomatiseerd converteren naar KVM/libvirt of Proxmox VE met **`virt-v2v`**. In tegenstelling tot een kale schijfconversie met `qemu-img convert` past `virt-v2v` ook het gastbesturingssysteem aan: het injecteert VirtIO-drivers, verwijdert conflicterende VMware-configuratie en herbouwt waar nodig de Linux `initramfs`.

## Architectuur en kernbegrippen

`virt-v2v` werkt op basis van een *input-methode* (`-i`) en een *output-methode* (`-o`). Tijdens de conversie inspecteert het via `libguestfs` het bestandssysteem van de uitgeschakelde bron-VM, detecteert het OS (Linux of Windows) en schrijft de benodigde VirtIO-stuurprogramma's direct in de gastschijf voordat de schijf naar `qcow2` of `raw` wordt geconverteerd.

| Onderdeel | Functie tijdens V2V-migratie | Aandachtspunt |
| --- | --- | --- |
| `-i ova` / `-i vmx` | Leest een geëxporteerde OVA of een VMX-map direct van NFS/lokaal | Schakel de bron-VM eerst netjes uit |
| `-o local` / `-o libvirt` | Schrijft geconverteerde schijf + XML naar map of direct in libvirt | Zorg voor voldoende vrije tussenopslag |
| `virtio-win.iso` | Levert Windows VirtIO storage- en netwerkdrivers voor injectie | Pad opgeven via variabele `VIRTIO_WIN` |
| `firstboot`-script | Voert na de eerste Windows-boot extra opruim- en driverstappen uit | Laat de VM volledig doorstarten na import |

## Stappenplan

Installeer op een Linux-conversiehost `virt-v2v` en inspecteer het bronbestand voordat je converteert:

```bash safe
virt-v2v --version
virt-inspector -a /mnt/migration/win2022-app.ova | head -n 30
```

Converteer een geëxporteerde VMware OVA (inclusief Windows VirtIO-driver-injectie) naar lokaal `qcow2`-formaat:

```bash change admin
export VIRTIO_WIN=/usr/share/virtio-win/virtio-win.iso
virt-v2v -i ova /mnt/migration/win2022-app.ova \
  -o local -os /var/tmp/v2v-out \
  -of qcow2
```

Importeer de geconverteerde schijf daarna op een Proxmox VE-node in een nieuwe VM met VirtIO SCSI-controller:

```bash change admin
qm create 310 --name win2022-app --memory 8192 --cores 4 --scsihw virtio-scsi-pci --net0 virtio,bridge=vmbr0 --bios ovmf
qm importdisk 310 /var/tmp/v2v-out/win2022-app-sda local-lvm
qm set 310 --scsi0 local-lvm:vm-310-disk-0 --boot order=scsi0
```

## Voorbeeld

Voortgangsuitvoer van een geslaagde `virt-v2v`-conversie:

```text output
[   0.0] Setting up the source: -i ova /mnt/migration/win2022-app.ova
[   8.4] Opening the source
[  14.2] Inspecting the source
[  22.7] Checking for sufficient free disk space in the guest
[  24.1] Converting Windows Server 2022 Standard to run on KVM
virt-v2v: This guest has virtio drivers installed.
[  39.5] Mapping filesystem data to avoid copying unused and blank areas
[  42.0] Closing the overlay
[  43.1] Assigning disks to buses
[  44.0] Copying disk 1/1
    (100.00/100%)
[ 186.3] Creating output metadata
[ 187.1] Finishing off
```

## Veelvoorkomende fouten

- **Windows-VM met BitLocker of actieve snapshots**: `virt-v2v` kan versleutelde volumes niet aanpassen en snapshots veroorzaken verouderde ketens. Schakel BitLocker uit en consolideer alle VMware-snapshots vóór export.
- **Vergeten van `VIRTIO_WIN` bij Windows-gasten**: Zonder toegang tot `virtio-win.iso` stopt `virt-v2v` met de fout dat VirtIO-drivers ontbreken of valt de VM terug op trage IDE/e1000-emulatie.
- **BIOS- versus UEFI-mismatch op doelplatform**: Een bron-VM die op VMware met UEFI bootte, start niet als de doel-VM op KVM/Proxmox op legacy SeaBIOS staat. Configureer `ovmf` (UEFI) op het doelplatform.
- **Verloren statisch IP-adres in Windows**: Omdat het virtuele NIC-type verandert van VMXNET3 naar VirtIO, maakt Windows een nieuwe netwerkadapter aan met DHCP. Noteer statische IP-instellingen vooraf en herstel ze na de eerste boot.

## Controle achteraf

- De VM start op KVM/Proxmox direct door zonder `INACCESSIBLE_BOOT_DEVICE` of `dracut`-noodshell.
- In Windows Apparaatbeheer (of `lspci` onder Linux) zijn de VirtIO SCSI- en VirtIO Network-apparaten actief zonder waarschuwingen.
- Oude VMware Tools zijn verwijderd en de QEMU Guest Agent (`qemu-guest-agent`) rapporteert status en IP-adres aan de hypervisor.
---
id: virt-p2v-fysieke-server-virtualiseren
title: Fysieke Windows- of Linux-server virtualiseren (P2V) met Disk2vhd of Clonezilla
category: virtualisatie
subcategory: Opslag
description: Stappenplan en aandachtspunten voor het omzetten van een fysieke Windows- of Linux-server naar een virtuele machine (P2V) met Disk2vhd of Clonezilla.
kind: procedure
platform: Windows Server / Linux / Hyper-V / KVM
difficulty: gemiddeld
tech: [Disk2vhd, Clonezilla, Hyper-V, KVM]
tags: [p2v, disk2vhd, clonezilla, migratie, vhdx, qcow2, vss, uefi, virtualisatie]
wp: [P2-K1-W1, P2-K2-W1]
related: [ha-dr-p2v-v2v-concept, virt-v2v-virt-v2v-vmware-naar-kvm, vmware-migratie-naar-hyperv-proxmox-checklist]
status: practice
errorcodes: []
source: Microsoft Sysinternals & Clonezilla Docs | https://learn.microsoft.com/en-us/sysinternals/downloads/disk2vhd | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een bestaande fysieke Windows- of Linux-server veilig omzetten naar een virtuele machine (**Physical-to-Virtual**, P2V). Dit wordt toegepast bij verouderde hardware, consolidatie naar een hypervisorcluster of het bewaren van legacy-applicaties die niet eenvoudig opnieuw geïnstalleerd kunnen worden.

## Architectuur en methoden

Bij een P2V-migratie zijn er twee hoofdroutes: **live (online) conversie** via snapshots (zoals Microsoft VSS) of **offline (cold) cloning** vanaf een bootmedium. Voor databases en domeincontrollers heeft een offline kloon of een volledige applicatie-stop altijd de voorkeur om dataconsistentie te garanderen.

| Methode / Tool | Geschikt voor | Online / Offline | Outputformaat | Beste doelhypervisor |
| --- | --- | --- | --- | --- |
| `Disk2vhd` (Sysinternals) | Windows Server / Client | Online (via VSS) | `.vhdx` of `.vhd` | Hyper-V (direct) of KVM/Proxmox na conversie |
| `Clonezilla Live` | Linux en Windows | Offline (USB/PXE boot) | Disk-image of device-to-device | Elke hypervisor (KVM, Proxmox, ESXi, Hyper-V) |
| `virt-p2v` | Linux en Windows | Offline (ISO/PXE boot) | Direct naar KVM/libvirt | KVM / Proxmox (met driver-injectie) |

## Stappenplan

Controleer op een fysieke Windows-server vooraf of alle *Volume Shadow Copy Service* (VSS)-writers gezond zijn en of de server met BIOS of UEFI boot:

```powershell safe
vssadmin list writers
Get-Disk | Select-Object Number, FriendlyName, PartitionStyle, Size
```

Stop applicatiediensten die veel schrijfverkeer genereren (zoals SQL-services) en maak met `Disk2vhd` een consistente `.vhdx` op een externe schijf of netwerkshare:

```powershell change admin
.\disk2vhd64.exe * \\fileserver01\p2v-export\erp-srv01.vhdx -accepteula
```

Wil je de geëxporteerde `.vhdx` gebruiken op KVM of Proxmox VE, converteer het schijfbestand dan op de Linux-host naar `qcow2`:

```bash change admin
qemu-img convert -p -f vhdx -O qcow2 /mnt/p2v-export/erp-srv01.vhdx /var/lib/libvirt/images/erp-srv01.qcow2
```

Bij een Linux-server via **Clonezilla Live** boot je de fysieke machine vanaf de Clonezilla-ISO, schrijf je een volledige `savedisk`-image naar een NFS/SSHFS-share en herstel je die met `restoredisk` in een lege VM met minimaal even grote virtuele schijf.

## Voorbeeld

Uitvoer van `qemu-img info` na conversie van de P2V-schijf naar `qcow2`:

```text output
image: /var/lib/libvirt/images/erp-srv01.qcow2
file format: qcow2
virtual size: 250 GiB (268435456000 bytes)
disk size: 84.3 GiB
cluster_size: 65536
Format specific information:
    compat: 1.1
    compression type: zlib
    refcount bits: 16
```

## Veelvoorkomende fouten

- **Verkeerde Hyper-V generatie kiezen**: Een GPT/UEFI-server (`PartitionStyle: GPT`) moet in Hyper-V als **Generation 2** VM worden aangemaakt; een MBR/BIOS-server vereist **Generation 1**. Een mismatch veroorzaakt `No operating system found`.
- **OEM-hardwarebeheersoftware laten staan**: Agents van HPE, Dell of RAID-controllers proberen op de VM niet-bestaande fysieke hardware te benaderen en veroorzaken hoge CPU-belasting of BSOD's. Verwijder deze direct na de eerste boot.
- **Zowel de fysieke server als de nieuwe VM tegelijk op het netwerk**: Dit veroorzaakt directe IP-, MAC- en Active Directory-conflicten. Test de nieuwe VM eerst in een geïsoleerd VLAN zonder netwerkbrug naar productie.
- **Linux `fstab` of `initramfs` verwijst naar oude controller-drivers**: Na Clonezilla-herstel naar VirtIO kan Linux in de `initramfs`-shell landen. Boot eerst via SATA/IDE, herbouw `initramfs` met VirtIO-modules en schakel daarna om naar VirtIO.

## Controle achteraf

- De gevirtualiseerde server start stabiel op en toont geen kritieke schijf- of stuurprogramma-fouten in Event Viewer of `journalctl -p err`.
- Netwerkconfiguratie, DNS-registratie en licentie-activatie (zoals Windows-activatie na hardwarewijziging) zijn geverifieerd.
- De fysieke bronserver is uitgeschakeld en pas na een volledige acceptatieperiode afgevoerd.
---
id: virt-vdi-non-persistent-golden-image
title: Non-persistent VDI-pools met golden image, MCS/Instant Clones en FSLogix-profielen ontwerpen
category: virtualisatie
subcategory: VMware vSphere
description: Architectuuruitleg over non-persistent VDI-pools met één golden image, klonen via Instant Clones of MCS en persistente gebruikersprofielen via FSLogix.
kind: concept
platform: VMware Horizon / Citrix DaaS / Windows
difficulty: gevorderd
tech: [VDI, FSLogix, VMware Horizon, Citrix MCS]
tags: [vdi, non-persistent, golden-image, instant-clone, mcs, fslogix, profielcontainer, sysprep]
wp: [B1-K2-W1, P2-K1-W1]
related: [vmware-horizon-vdi-concept, virtualisatie-ovf-ova-importeren-exporteren-valkuilen, ha-dr-p2v-v2v-concept]
status: practice
errorcodes: []
source: Microsoft FSLogix & VMware Horizon Documentation | https://learn.microsoft.com/en-us/fslogix/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe je een schaalbare **non-persistent VDI-omgeving** ontwerpt waarin honderden gebruikers werken op identieke, kortlevende desktops die vanuit één **golden image** worden gekloond, terwijl persoonlijke instellingen en data naadloos bewaard blijven via **FSLogix Profile Containers**.

## Architectuur en kernbegrippen

In een non-persistent VDI-pool krijgt elke gebruiker bij aanmelding een schone, tijdelijke Windows-VM. Na afmelding wordt de VM verwijderd en opnieuw aangemaakt vanuit het actuele golden image. Hierdoor blijft het besturingssysteem vrij van configuratiedrift, malware en vervuiling, en voer je Windows-updates maar op één plek uit.

De techniek achter het razendsnel uitrollen van desktops verschilt per platform: **VMware Horizon Instant Clones** forken een draaiende parent-VM op hypervisorniveau, terwijl **Citrix Machine Creation Services (MCS)** gebruikmaakt van een master-snapshot met per-VM delta-schijven. Omdat de VM zelf na uitloggen verdwijnt, koppelt **FSLogix** bij inloggen direct een persoonlijke `.vhdx`-profielcontainer vanaf een snelle SMB-fileshare (of Azure Files) aan `C:\Users\<gebruiker>`.

| Component | Rol in het VDI-ontwerp | Belangrijke ontwerpkeuze |
| --- | --- | --- |
| `Golden Image` | Enige bron-VM met OS, basisapplicaties en VDI-agents | Houd slank; optimaliseer met OS Optimization Tool |
| `Instant Clones / MCS` | Provisioninglaag die pools kloont vanuit een snapshot | Plan voldoende IOPS voor *boot storms* rond 08:30 |
| `FSLogix Profile Container` | Koppelt gebruikersprofiel (`.vhdx`) bij logon over SMB | Gebruik `VHDLocations` met Cloud Cache of HA-fileserver |
| `App Layering / MSIX` | Levert afdelingsspecifieke applicaties los van het image | Voorkomt wildgroei aan aparte golden images |
| `Connection Broker` | Authenticeert gebruikers en wijst een vrije VDI-sessie toe | Minimaal 2 brokers achter een load balancer |

## Configuratie en commando's

Controleer op een VDI-host of de FSLogix-service draait, welke SMB-locatie is ingesteld en of de profielshare bereikbaar is:

```powershell safe
Get-Service frxsvc
Get-ItemProperty -Path "HKLM:\SOFTWARE\FSLogix\Profiles" | Select-Object Enabled, VHDLocations, VolumeType, DeleteLocalProfileWhenVHDShouldApply
Test-Path "\\fs-vdi01.corp.local\FSLogixProfiles$"
```

Schakel FSLogix Profile Containers via PowerShell in op het golden image (meestal centraal beheerd via GPO):

```powershell change admin
New-Item -Path "HKLM:\SOFTWARE\FSLogix\Profiles" -Force | Out-Null
Set-ItemProperty -Path "HKLM:\SOFTWARE\FSLogix\Profiles" -Name "Enabled" -Type DWord -Value 1
Set-ItemProperty -Path "HKLM:\SOFTWARE\FSLogix\Profiles" -Name "VHDLocations" -Type MultiString -Value "\\fs-vdi01.corp.local\FSLogixProfiles$"
Set-ItemProperty -Path "HKLM:\SOFTWARE\FSLogix\Profiles" -Name "VolumeType" -Type String -Value "VHDX"
Set-ItemProperty -Path "HKLM:\SOFTWARE\FSLogix\Profiles" -Name "DeleteLocalProfileWhenVHDShouldApply" -Type DWord -Value 1
```

## Voorbeeld

Uitvoer van de FSLogix-statuscontrole en het actieve VHDX-profiel op een aangemelde VDI-desktop:

```text output
Status   Name               DisplayName
------   ----               -----------
Running  frxsvc             FSLogix Apps Services

Enabled                              : 1
VHDLocations                         : {\\fs-vdi01.corp.local\FSLogixProfiles$}
VolumeType                           : VHDX
DeleteLocalProfileWhenVHDShouldApply : 1

True
```

## Veelvoorkomende fouten

- **Antivirus scant `.vhdx`-containers op de fileserver en VDI-host**: Zonder FSLogix-uitsluitingen op de `.vhdx`-bestanden en `frxsvc` ontstaan zware file-locks en minutenlange inlogtijden.
- **Geen profiel-exclusies instellen (`redirections.xml`)**: Browsercaches, Teams-tijdelijke bestanden en crashdumps laten profielcontainers ongecontroleerd groeien tot ze vol raken.
- **Te weinig IOPS tijdens logon storm**: Wanneer 200 gebruikers tegelijk inloggen, pieken zowel de VDI-datastore als de FSLogix SMB-share. Dimensioneer opslag op piek-IOPS, niet op gemiddeld gebruik.
- **Golden image updaten zonder nieuwe snapshot en pool-push**: Wijzigingen in de bron-VM worden pas zichtbaar voor gebruikers nadat een nieuwe snapshot is genomen en de pool opnieuw is gepubliceerd.

## Controle achteraf

- Gebruikers melden binnen 20 tot 30 seconden aan en zien in `C:\ProgramData\FSLogix\Logs\Profile` status `LoadProfile successful`.
- Na afmelding wordt de non-persistent VM automatisch gerecycled en blijft het `.vhdx`-profiel netjes losgekoppeld (*unlocked*) op de fileshare.
- Een test-update op het golden image verschijnt na een pool-refresh op alle nieuw aangemaakte desktops.
---
id: virt-lab-gns3-eve-ng-nested-hypervisor
title: Netwerksimulatie met GNS3 of EVE-NG draaien op een hypervisor met nested KVM-acceleratie
category: virtualisatie
subcategory: KVM en libvirt
description: Stappenplan voor het configureren van nested KVM-acceleratie, CPU-passthrough en netwerkinstellingen om GNS3 of EVE-NG performant op een hypervisor te draaien.
kind: procedure
platform: Proxmox VE / VMware ESXi / Linux
difficulty: gemiddeld
tech: [GNS3, EVE-NG, KVM]
tags: [gns3, eve-ng, nested-virtualisatie, kvm, netwerklab, promiscuous-mode, qemu, hypervisor]
wp: [B1-K2-W1, B1-K2-W2]
related: [virtualisatie-nested-virtualisatie-labomgeving-opzetten, kvm-libvirt-virsh-basis, virt-virtualbox-headless-nat-hostonly-lab]
status: practice
errorcodes: []
source: GNS3 & EVE-NG Official Documentation | https://www.eve-ng.net/index.php/documentation/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een GNS3-server of EVE-NG-appliance draaien als virtuele machine op Proxmox VE, KVM of VMware ESXi met volledige **nested KVM-acceleratie**. Zonder hardware-acceleratie draaien virtuele routers, firewalls (zoals FortiGate, Palo Alto of Cisco IOSv/NX-OS) via trage software-emulatie en worden realistische netwerklabs onwerkbaar traag.

## Architectuur en kernbegrippen

GNS3 en EVE-NG starten moderne netwerk-appliances intern als QEMU/KVM-VM's binnen de GNS3/EVE-NG-VM zelf. Dat betekent twee lagen virtualisatie boven elkaar: de fysieke host (L0), de GNS3/EVE-NG-VM (L1) en de gesimuleerde routers of firewalls (L2). Om L2-nodes snel te laten werken, moet de L0-hypervisor CPU-virtualisatie-extensies (`vmx` voor Intel of `svm` voor AMD) doorgeven aan de L1-VM.

Daarnaast is netwerkbridging belangrijk als je gesimuleerde routers wilt koppelen aan je echte lab-VLAN (Cloud-node in GNS3 of `pnet0` in EVE-NG). De virtuele switch van de L0-hypervisor moet dan verkeer van onbekende MAC-adressen uit de L2-nodes doorlaten.

| Vereiste | Instelling op Proxmox VE / KVM | Instelling op VMware ESXi | Gevolg bij ontbreken |
| --- | --- | --- | --- |
| Nested KVM op host | `nested=1` op `kvm_intel` of `kvm_amd` | Standaard ondersteund op ESXi | Geen `/dev/kvm` in L1-VM |
| CPU-type van L1-VM | `--cpu host` (passthrough) | *Expose hardware assisted virtualization* | L2-routers vallen terug op trage TCG |
| L2-netwerkbridging | Linux bridge (`vmbr0`) zonder MAC-filter | *Promiscuous Mode* & *Forged Transmits* = Accept | L2-nodes krijgen geen DHCP of ping naar buiten |
| Geheugenbeheer | Ballooning uitschakelen (`--balloon 0`) | Geheugenreservering overwegen | Onstabiele of crashende grote router-images |

## Stappenplan

Controleer op een Proxmox VE- of Linux KVM-host of nested virtualisatie actief is op de kernelmodule:

```bash safe
cat /sys/module/kvm_intel/parameters/nested
# Voor AMD-processoren:
cat /sys/module/kvm_amd/parameters/nested
```

Schakel op Proxmox VE `cpu: host` in op de EVE-NG- of GNS3-VM (bijvoorbeeld VMID `201`) en schakel geheugen-ballooning uit:

```bash change admin
qm set 201 --cpu host --balloon 0
qm reboot 201
```

Log daarna in op de GNS3- of EVE-NG-VM (L1) en controleer of de CPU-virtualisatievlaggen en `/dev/kvm` daadwerkelijk beschikbaar zijn voor de gesimuleerde netwerkapparaten:

```bash safe
egrep -c '(vmx|svm)' /proc/cpuinfo
ls -l /dev/kvm
kvm-ok
```

## Voorbeeld

Uitvoer binnen de EVE-NG-VM wanneer nested KVM-acceleratie correct is doorgegeven:

```text output
8
crw-rw----+ 1 root kvm 10, 232 Dec 10 11:20 /dev/kvm
INFO: /dev/kvm exists
KVM acceleration can be used
```

## Veelvoorkomende fouten

- **`KVM acceleration can NOT be used` in GNS3 of EVE-NG**: De L1-VM gebruikt een generiek CPU-type zoals `kvm64` of `x86-64-v2-AES` in plaats van `host`. Zet de VM eerst volledig uit, wijzig het CPU-type naar `host` en start opnieuw op (een warme reboot volstaat niet).
- **L2-routers kunnen niet naar buiten pingen via de Cloud/Management-bridge**: Op VMware ESXi blokkeert een standaard vSwitch standaard *Forged Transmits* en *Promiscuous Mode*. Zet beide op *Accept* op de specifieke lab-portgroup.
- **Overcommitten van RAM bij zware firewall- of switch-images**: Images zoals Cisco Nexus 9000v of Palo Alto VM-Series vragen 4 tot 8 GB RAM per node. Zonder voldoende vrij fysiek geheugen grijpt de Linux OOM-killer in en stopt willekeurige labnodes.
- **Live migratie proberen op een L1-VM met actieve L2-nodes**: Nested KVM-VM's met `cpu: host` zijn slecht of niet live te migreren tussen verschillende CPU-generaties; stop het lab voordat je de appliance migreert.

## Controle achteraf

- `kvm-ok` in de GNS3/EVE-NG-VM meldt `KVM acceleration can be used`.
- Een gestarte QEMU-router (zoals een VyOS- of vIOS-node) boot binnen 30 tot 60 seconden met normale CPU-belasting op de L0-host.
- Een L2-node gekoppeld aan het management/cloud-netwerk ontvangt een IP-adres en kan de default gateway pingen.
