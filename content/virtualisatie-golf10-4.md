---
id: virt-kvm-virt-install-cloud-init-cli
title: Headless Linux-VM's geautomatiseerd uitrollen met virt-install en cloud-init
category: virtualisatie
subcategory: KVM en libvirt
description: Stappenplan om Linux-VM's zonder interactieve installatie volledig geautomatiseerd aan te maken met virt-install, cloud-images en cloud-init.
kind: procedure
platform: Linux / KVM
difficulty: gemiddeld
tech: [KVM, libvirt, cloud-init, QEMU]
tags: [kvm, libvirt, virt-install, cloud-init, headless, automatisering, qcow2, cloud-image]
wp: [B1-K2-W1, P2-K1-W1]
related: [kvm-libvirt-virsh-basis, vm-template-sysprep-cloud-init, virt-kvm-spice-vnc-serial-console, libvirt-qemu-guest-agent-beheer]
status: practice
errorcodes: []
source: libvirt virt-install Manual | https://virt-manager.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel en reproduceerbaar nieuwe Linux-VM's uitrollen op een KVM/libvirt-host zonder ISO-installatiescherm of handmatige configuratie. Door een officieel cloud-image te combineren met `virt-install` en `cloud-init` krijgt elke VM bij de eerste boot automatisch een hostnaam, SSH-sleutels, netwerkinstellingen en pakketten.

## Architectuur en kernbegrippen

Bij een traditionele installatie boot je een ISO en doorloop je een installer. Met cloud-images sla je die stap over: de distributie levert een vooraf geïnstalleerde QCOW2-schijf met `cloud-init` aan boord. Je maakt per VM een dunne overlay-schijf (backing file) of een kopie aan en geeft via een NoCloud-seed (virtuele cd-rom) de configuratie mee.

| Onderdeel | Functie | Voorbeeldwaarde |
| --- | --- | --- |
| Cloud-image | Vooraf geïnstalleerde basis-schijf (read-only) | `ubuntu-24.04-server-cloudimg-amd64.img` |
| Overlay QCOW2 | VM-specifieke schijf op basis van het basis-image | `web01.qcow2` (`20G`) |
| `user-data` | Cloud-config YAML met gebruikers, SSH-keys en pakketten | `#cloud-config` |
| `meta-data` | Unieke `instance-id` en `local-hostname` van de VM | `local-hostname: web01` |
| `network-config` | Statische IP-, gateway- en DNS-configuratie (v2) | Netplan-stijl YAML |
| `--cloud-init` | `virt-install`-optie die automatisch een NoCloud ISO genereert | `user-data=...,meta-data=...` |

## Stappenplan en configuratie

Maak eerst een `user-data`- en `meta-data`-bestand aan in een werkmap (bijvoorbeeld `/srv/cloudinit/web01/`):

```yaml
#cloud-config
hostname: web01
manage_etc_hosts: true
users:
  - name: beheer
    sudo: ALL=(ALL) NOPASSWD:ALL
    groups: sudo
    shell: /bin/bash
    ssh_authorized_keys:
      - ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIExampleKeyForDocumentationOnly beheer@werkstation
package_update: true
packages:
  - qemu-guest-agent
  - curl
runcmd:
  - systemctl enable --now qemu-guest-agent
```

Maak daarna een compact `meta-data`-bestand:

```yaml
instance-id: web01-202612
local-hostname: web01
```

Maak een nieuwe QCOW2-schijf aan op basis van het gedownloade cloud-image en start de uitrol met `virt-install`:

```bash change admin
qemu-img create -f qcow2 -F qcow2 \
  -b /var/lib/libvirt/images/base/ubuntu-24.04-cloudimg.qcow2 \
  /var/lib/libvirt/images/web01.qcow2 20G

virt-install \
  --name web01 \
  --memory 2048 \
  --vcpus 2 \
  --disk path=/var/lib/libvirt/images/web01.qcow2,format=qcow2,bus=virtio \
  --network network=default,model=virtio \
  --osinfo ubuntu24.04 \
  --import \
  --graphics none \
  --console pty,target_type=serial \
  --cloud-init user-data=/srv/cloudinit/web01/user-data,meta-data=/srv/cloudinit/web01/meta-data \
  --noautoconsole
```

Vraag na circa 30 seconden het toegewezen IP-adres op via de libvirt DHCP-leases of de guest-agent:

```bash safe
virsh domifaddr web01 --source agent
virsh domifaddr web01 --source lease
```

## Voorbeeld

Uitvoer van `virt-install` en `virsh domifaddr` na een geslaagde uitrol:

```text output
Starting install...
Creating domain...                                          |    0 B  00:00
Domain creation completed.

 Name       MAC address          Protocol     Address
-------------------------------------------------------------------------------
 enp1s0     52:54:00:8a:41:2c    ipv4         192.168.122.45/24
```

## Veelvoorkomende fouten

- **Verkeerde `#cloud-config`-kopregel**: Zonder exact `#cloud-config` op regel 1 van `user-data` negeert `cloud-init` het bestand stilzwijgend en worden geen gebruikers of SSH-sleutels aangemaakt.
- **Basis-image gewijzigd terwijl overlays actief zijn**: Een backing file mag nooit worden beschreven of verplaatst zolang VM-overlays ernaar verwijzen; zet het basis-image bij voorkeur read-only (`chmod 444`).
- **Onbekende `--osinfo`-waarde**: Oudere `osinfo-db`-pakketten kennen nieuwe OS-versies nog niet. Gebruik `virt-install --osinfo list` om beschikbare profielen op te vragen of val terug op `linux2022`.
- **Rechtenprobleem op het image-pad**: QEMU draait meestal onder gebruiker `libvirt-qemu` of `qemu`. Plaats schijven in `/var/lib/libvirt/images/` zodat AppArmor/SELinux en bestandsrechten direct kloppen.

## Controle achteraf

- Controleer met `virsh list --all` of de VM de status `running` heeft.
- Log in via SSH (`ssh beheer@192.168.122.45`) en controleer in de gast met `cloud-init status --wait` of het resultaat `status: done` is.
- Controleer `/var/log/cloud-init-output.log` in de VM als pakketten of `runcmd`-stappen niet zijn uitgevoerd.

---
id: virt-kvm-bridged-networking-netplan-nmcli
title: Linux Bridge (br0) voor KVM/libvirt opzetten met Netplan of NetworkManager
category: virtualisatie
subcategory: KVM en libvirt
description: Praktische handleiding om een Linux Bridge (br0) op de KVM-host in te richten via Netplan of nmcli zodat VM's direct op het fysieke LAN bereikbaar zijn.
kind: procedure
platform: Linux / KVM
difficulty: gemiddeld
tech: [KVM, libvirt, Netplan, NetworkManager]
tags: [kvm, libvirt, bridge, br0, netplan, nmcli, lan, netwerk]
wp: [B1-K2-W1, P2-K1-W2]
related: [kvm-libvirt-virsh-basis, virt-kvm-macvtap-vs-linux-bridge-ovs, libvirt-live-migratie-virsh]
status: practice
errorcodes: []
source: Netplan Documentation & Red Hat Networking Guide | https://netplan.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Linux Bridge (`br0`) op de KVM-host configureren zodat virtuele machines rechtstreeks aan het fysieke LAN worden gekoppeld. VM's krijgen een IP-adres uit hetzelfde subnet als de host (via de bestaande DHCP-server of statisch) en zijn zonder port-forwarding bereikbaar vanaf andere apparaten in het netwerk.

## Architectuur en kernbegrippen

Standaard gebruikt libvirt een NAT-netwerk (`default` op `virbr0`), waarbij VM's achter de host verborgen zitten. Een Linux Bridge werkt als een virtuele Layer-2-switch in de Linux-kernel: de fysieke netwerkkaart (bijvoorbeeld `enp3s0`) wordt een poort van `br0`, en het IP-adres van de host verhuist van de fysieke NIC naar `br0`. Elke VM-interface (`vnet0`, `vnet1`) wordt vervolgens ook aan `br0` gehangen.

| Onderdeel | Functie | Aandachtspunt |
| --- | --- | --- |
| Fysieke NIC (`enp3s0`) | Uplink-poort van de bridge | Mag geen eigen IP-adres meer hebben |
| Bridge-interface (`br0`) | Virtuele L2-switch + host-IP | Draagt het IPv4/IPv6-adres, gateway en DNS |
| `stp: false` | Spanning Tree Protocol uitschakelen | Voorkomt 15-30 seconden vertraging bij VM-boot als er geen lussen zijn |
| `forward-delay: 0` | Geen leertijd voor bridge-poorten | Versnelt netwerkinitialisatie van nieuwe VM's |
| Libvirt bridge-netwerk | Koppelt VM's op naam aan `br0` | Eenvoudiger te beheren dan losse bridge-verwijzingen |

## Configuratie met Netplan (Ubuntu)

Bewerk het Netplan-bestand (bijvoorbeeld `/etc/netplan/01-bridge.yaml`) en verplaats de IP-configuratie van de fysieke NIC naar `br0`:

```yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    enp3s0:
      dhcp4: false
      dhcp6: false
  bridges:
    br0:
      interfaces: [enp3s0]
      addresses: [192.168.10.20/24]
      routes:
        - to: default
          via: 192.168.10.1
      nameservers:
        addresses: [192.168.10.1, 1.1.1.1]
      parameters:
        stp: false
        forward-delay: 0
```

Test de configuratie veilig met `netplan try` (rolt automatisch terug na 120 seconden als je SSH-verbinding wegvalt):

```bash change admin
chmod 600 /etc/netplan/01-bridge.yaml
netplan try
```

## Configuratie met NetworkManager (RHEL, Rocky, Fedora, Debian)

Maak op systemen met NetworkManager de bridge en slave-koppeling aan met `nmcli`:

```bash change admin
nmcli con add type bridge con-name br0 ifname br0
nmcli con mod br0 bridge.stp no
nmcli con mod br0 ipv4.method manual ipv4.addresses 192.168.10.20/24 ipv4.gateway 192.168.10.1 ipv4.dns "192.168.10.1"
nmcli con add type ethernet slave-type bridge con-name br0-port1 ifname enp3s0 master br0
nmcli con up br0
```

Registreer `br0` optioneel als benoemd libvirt-netwerk (`/tmp/br0-net.xml`):

```xml
<network>
  <name>lan-bridge</name>
  <forward mode="bridge"/>
  <bridge name="br0"/>
</network>
```

```bash change admin
virsh net-define /tmp/br0-net.xml
virsh net-start lan-bridge
virsh net-autostart lan-bridge
```

## Voorbeeld

Controle van de actieve bridge-poorten en IP-toewijzing met `bridge link` en `ip -br addr`:

```text output
2: enp3s0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 master br0 state forwarding priority 32 cost 4
5: vnet0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 master br0 state forwarding priority 32 cost 100

lo               UNKNOWN        127.0.0.1/8 ::1/128
enp3s0           UP
br0              UP             192.168.10.20/24
```

## Veelvoorkomende fouten

- **SSH-verbinding kwijtraken bij het omzetten**: Voer bridge-wijzigingen op een externe server altijd uit met `netplan try` of via out-of-band beheer (IPMI/iLO/iDRAC) zodat een foutieve configuratie je niet buitensluit.
- **Bridge op een Wi-Fi-interface bouwen**: De meeste Wi-Fi-adapters en access points blokkeren vreemde MAC-adressen (geen 4-address mode/WDS). Gebruik voor `br0` een bekabelde Ethernet-interface.
- **IP-adres op zowel `enp3s0` als `br0` laten staan**: Dubbele IP-toewijzing veroorzaakt asymmetrische routing en verbroken verbindingen; de fysieke slave-interface mag geen IP-adres hebben.
- **Firewall blokkeert bridge-verkeer (`br_netfilter`)**: Als `net.bridge.bridge-nf-call-iptables=1` actief is (bijvoorbeeld door Docker of Kubernetes), kan de host-firewall VM-verkeer droppen. Controleer de `FORWARD`-keten in `nftables`/`iptables`.

## Controle achteraf

- Controleer met `ip -br addr` dat alleen `br0` het host-IP draagt en `enp3s0` geen IP-adres meer heeft.
- Controleer met `bridge link show` dat `enp3s0` en de VM-interfaces (`vnet*`) `master br0` en `state forwarding` tonen.
- Bevestig met `virsh net-list --all` dat `lan-bridge` op `active` en `autostart: yes` staat en test een ping van en naar een gekoppelde VM.

---
id: virt-kvm-macvtap-vs-linux-bridge-ovs
title: KVM-netwerkmodi vergelijken: NAT, Linux Bridge, MacVTap en Open vSwitch
category: virtualisatie
subcategory: KVM en libvirt
description: Technische vergelijking van de vier belangrijkste KVM/libvirt-netwerkmodi inclusief prestaties, beperkingen, VLAN-ondersteuning en keuzecriteria.
kind: concept
platform: Linux / KVM
difficulty: gemiddeld
tech: [KVM, libvirt, Open vSwitch, Linux Networking]
tags: [kvm, libvirt, nat, linux-bridge, macvtap, open-vswitch, ovs, netwerk]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-kvm-bridged-networking-netplan-nmcli, kvm-libvirt-virsh-basis, libvirt-live-migratie-virsh]
status: practice
errorcodes: []
source: libvirt Network XML Format | https://libvirt.org/formatnetwork.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De juiste virtuele netwerkmodus kiezen voor een KVM/libvirt-omgeving op basis van bereikbaarheid, prestaties, VLAN-behoeften en beheercomplexiteit. Een verkeerde netwerkkeuze leidt later tot beperkingen bij host-naar-gast verkeer, VLAN-segmentatie of live migratie.

## Architectuur en vergelijking

Libvirt ondersteunt vier veelgebruikte patronen om VM-interfaces aan het netwerk te koppelen:

- **NAT (`default` / `virbr0`)**: Libvirt maakt een interne bridge aan met `dnsmasq` voor DHCP/DNS en `iptables`/`nftables`-masquerading. Uitgaand verkeer werkt direct; inkomend verkeer vereist port-forwarding.
- **Linux Bridge (`br0`)**: Kernel-gebaseerde L2-switch. VM's zijn volwaardige netwerkdeelnemers op het LAN en kunnen probleemloos met de host en elkaar communiceren.
- **MacVTap (`direct`)**: Koppelt een virtuele NIC direct aan een fysieke NIC met een eigen MAC-adres, zonder software-bridge ertussen. Dit verlaagt CPU-overhead, maar door een Linux-kernelbeperking kan de host standaard **niet** met de gast communiceren via dezelfde fysieke NIC.
- **Open vSwitch (OVS)**: Programmeerbare virtuele switch met native VLAN-tagging per VM-poort, LACP-bonding, sFlow/NetFlow, QoS en SDN-integratie.

| Kenmerk | NAT (`virbr0`) | Linux Bridge (`br0`) | MacVTap (`bridge`-mode) | Open vSwitch (OVS) |
| --- | --- | --- | --- | --- |
| Direct bereikbaar vanaf LAN | Nee (alleen via NAT) | Ja | Ja | Ja |
| Host-naar-VM communicatie | Ja | Ja | Nee (standaard beperking) | Ja |
| VLAN-tagging per VM-poort | Beperkt | Via VLAN-aware bridge | Alleen op subinterface | Native per poort/trunk |
| CPU-overhead / latency | Gemiddeld | Laag | Zeer laag | Laag tot gemiddeld |
| Beheercomplexiteit | Zeer laag | Laag | Laag | Gemiddeld tot hoog |
| Beste toepassingsgebied | Lab / test / laptop | Productie-LAN zonder SDN | Hoge throughput, geen host-verkeer | Multi-VLAN clusters & SDN |

## Inspectie en configuratiecommando's

Bekijk de actieve libvirt-netwerken en de netwerkinterfaces van een draaiende VM:

```bash safe
virsh net-list --all
virsh domiflist app01
bridge link show
ovs-vsctl show
```

Een VM koppelen aan een MacVTap-interface (type `direct`, modus `bridge`) op fysieke NIC `enp3s0`:

```bash change admin
virsh attach-interface --domain app01 \
  --type direct --source enp3s0 --source-mode bridge \
  --model virtio --config --live
```

Voor een Open vSwitch-netwerk in libvirt met VLAN-portgroups definieer je het `virtualport`-type `openvswitch`:

```xml
<network>
  <name>ovs-trunk</name>
  <forward mode="bridge"/>
  <bridge name="ovsbr0"/>
  <virtualport type="openvswitch"/>
  <portgroup name="vlan20">
    <vlan>
      <tag id="20"/>
    </vlan>
  </portgroup>
</network>
```

## Voorbeeld

Uitvoer van `virsh domiflist app01` bij een VM met zowel een Linux Bridge- als een MacVTap-interface:

```text output
 Interface   Type      Source    Model    MAC
-------------------------------------------------------------
 vnet0       bridge    br0       virtio   52:54:00:4d:11:0a
 macvtap0    direct    enp3s0    virtio   52:54:00:4d:11:0b
```

## Veelvoorkomende fouten

- **MacVTap kiezen en daarna SSH vanaf de host proberen**: Omdat frames bij MacVTap direct richting de fysieke NIC gaan, bereikt verkeer tussen host en gast elkaar niet. Gebruik een Linux Bridge of voeg een tweede management-interface (NAT/isolated) toe.
- **Linux Bridge en Open vSwitch op dezelfde fysieke NIC mixen**: Een fysieke NIC kan niet tegelijk slave zijn van `br0` en poort van `ovsbr0`. Kies één dataplane per fysieke uplink.
- **VLAN-filtering vergeten bij Linux Bridge**: Zonder `vlan_filtering 1` op de bridge of aparte VLAN-subinterfaces (`enp3s0.20`) worden 802.1Q-tags niet per poort gescheiden.
- **NAT gebruiken voor productie-servers**: NAT bemoeilijkt monitoring, back-ups en live migratie tussen hosts omdat het IP-adres lokaal aan één hypervisor vastzit.

## Controle achteraf

- Controleer met `virsh domiflist <vm>` of het juiste `Type` (`network`, `bridge` of `direct`) en `Model` (`virtio`) actief is.
- Test bij Linux Bridge en OVS zowel connectiviteit naar de default gateway als tussen host en VM.
- Controleer bij OVS met `ovs-vsctl list-ports ovsbr0` en `ovs-vsctl list port vnet0` of de verwachte VLAN-tag op de virtuele poort staat.

---
id: virt-kvm-cpu-pinning-hugepages-tuning
title: Lage latency voor KVM-VM's met CPU pinning, HugePages en I/O-threads
category: virtualisatie
subcategory: KVM en libvirt
description: Geavanceerde KVM-prestatieoptimalisatie met vCPU-pinning, emulator-pinning, 2 MiB HugePages en dedicated QEMU I/O-threads voor stabiele lage latency.
kind: procedure
platform: Linux / KVM
difficulty: gevorderd
tech: [KVM, libvirt, QEMU, Linux Kernel]
tags: [kvm, libvirt, cpu-pinning, vcpupin, hugepages, iothreads, numa, latency]
wp: [P2-K1-W1, P2-K2-W1]
related: [libvirt-cpu-numa-afstemming, kvm-libvirt-virsh-basis, libvirt-storage-pools-volumes-beheer]
status: practice
errorcodes: []
source: libvirt Domain XML Format - CPU Tuning | https://libvirt.org/formatdomain.html#cpu-tuning | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De jitter en geheugen-/CPU-latency van kritieke KVM-workloads (zoals databases, VoIP/RTC of netwerk-appliances) drastisch verlagen. Met CPU pinning voorkom je dat de Linux-scheduler vCPU's verplaatst tussen fysieke cores en NUMA-nodes, terwijl HugePages TLB-misses verminderen en I/O-threads schijfverkeer loskoppelen van de hoofd-emulatiethread.

## Architectuur en kernbegrippen

Zonder tuning verplaatst de host-scheduler vCPU-threads continu over cores heen, waardoor L1/L2-caches koud worden. Daarnaast gebruikt Linux standaard 4 KiB geheugenpagina's, wat bij VM's met veel RAM leidt tot veel TLB (*Translation Lookaside Buffer*) misses.

| Techniek | Wat het doet | Belangrijkste voordeel |
| --- | --- | --- |
| `vcpupin` | Koppelt elke vCPU vast aan een specifieke fysieke CPU-thread | Betere cache-lokaliteit, geen core-migratie |
| `emulatorpin` | Plaatst QEMU-overhead op aparte host-cores | Voorkomt dat QEMU-taken de vCPU's verstoren |
| `iothreads` + `iothreadpin` | Wijst dedicated host-threads toe aan `virtio-blk`/`virtio-scsi` | Hogere IOPS en lagere schijflatency onder belasting |
| HugePages (2 MiB / 1 GiB) | Reserveert aaneengesloten grote geheugenpagina's op de host | Minder TLB-misses en geen swapping van VM-RAM |
| `cache='none' io='native'` | Omzeilt host page-cache met directe Linux AIO | Voorspelbare schijflatency zonder dubbele caching |

## Configuratie op host en in libvirt XML

Inspecteer eerst de CPU-topologie en NUMA-indeling van de host (let op welke threads bij dezelfde fysieke core en NUMA-node horen):

```bash safe
lscpu -e=CPU,NODE,SOCKET,CORE,ONLINE
numactl --hardware
```

Reserveer statische 2 MiB HugePages op de host (bijvoorbeeld 4096 pagina's = 8 GiB RAM) en maak de instelling persistent:

```bash change admin
sysctl -w vm.nr_hugepages=4096
echo "vm.nr_hugepages = 4096" > /etc/sysctl.d/99-kvm-hugepages.conf
grep -i HugePages /proc/meminfo
```

Pas de VM-definitie aan met `virsh edit db01` om 4 vCPU's te pinnen aan cores 2-5, de emulator en I/O-thread op cores 0-1 te plaatsen en HugePages te activeren:

```xml
<memory unit="GiB">8</memory>
<memoryBacking>
  <hugepages/>
</memoryBacking>
<vcpu placement="static">4</vcpu>
<iothreads>1</iothreads>
<cputune>
  <vcpupin vcpu="0" cpuset="2"/>
  <vcpupin vcpu="1" cpuset="3"/>
  <vcpupin vcpu="2" cpuset="4"/>
  <vcpupin vcpu="3" cpuset="5"/>
  <emulatorpin cpuset="0-1"/>
  <iothreadpin iothread="1" cpuset="1"/>
</cputune>
```

Koppel vervolgens de `virtio`-schijf aan `iothread='1'` in hetzelfde `<devices>`-blok:

```xml
<disk type="file" device="disk">
  <driver name="qemu" type="qcow2" cache="none" io="native" iothread="1"/>
  <source file="/var/lib/libvirt/images/db01.qcow2"/>
  <target dev="vda" bus="virtio"/>
</disk>
```

## Voorbeeld

Verificatie van de actieve pinning en I/O-threads met `virsh vcpuinfo` en `virsh iothreadinfo`:

```text output
VCPU:           0
CPU:            2
State:          running
CPU time:       142.8s
CPU Affinity:   --y-----

 IOThread ID     CPU Affinity
---------------------------------------------------
 1               -y------
```

## Veelvoorkomende fouten

- **Te weinig HugePages vrij bij het starten van de VM**: Als `HugePages_Free` kleiner is dan het VM-geheugen, weigert QEMU te starten met `cannot set up guest memory`. Reserveer iets meer HugePages dan de som van alle HugePages-VM's of configureer HugePages bij boot via kernelparameters.
- **vCPU's over meerdere NUMA-nodes pinnen zonder `<numatune>`**: Als vCPU's op NUMA-node 1 draaien terwijl het geheugen op NUMA-node 0 staat, stijgt de geheugenlatency aanzienlijk.
- **Host-core 0 exclusief aan een zware vCPU toewijzen**: Core 0 verwerkt veel kernel-interrupts en systeemtaken; houd core 0 bij voorkeur vrij voor de host en emulator-threads.
- **SMT/Hyper-Threading siblings verkeerd combineren**: Controleer met `lscpu -e` welke logische CPU's dezelfde fysieke `CORE` delen zodat twee kritieke vCPU's elkaar niet onbedoeld beconcurreren.

## Controle achteraf

- Controleer met `virsh vcpuinfo db01` en `virsh emulatorpin db01` of alle affiniteitsmaskers exact overeenkomen met de XML.
- Controleer met `grep HugePages_Free /proc/meminfo` dat het aantal vrije HugePages met de verwachte 4096 pagina's is gedaald na het starten van de VM.
- Controleer met `virsh iothreadinfo db01` of de I/O-thread actief en correct gepind is.

---
id: virt-kvm-qcow2-convert-shrink-sparsify
title: Virtuele schijven converteren en verkleinen met qemu-img en virt-sparsify
category: virtualisatie
subcategory: KVM en libvirt
description: Praktische handleiding voor het converteren van VMDK- en VHDX-schijven naar QCOW2 en het terugwinnen van vrije ruimte met fstrim, qemu-img en virt-sparsify.
kind: procedure
platform: Linux / KVM
difficulty: gemiddeld
tech: [QEMU, KVM, libguestfs, QCOW2]
tags: [qemu-img, qcow2, vmdk, vhdx, virt-sparsify, fstrim, conversie, opslag]
wp: [B1-K2-W2, P2-K1-W2]
related: [libvirt-storage-pools-volumes-beheer, virtualisatie-kvm-qcow2-snapshots-backing-files-uitleg, virtualisatie-virtio-drivers-windows-vms-proxmox-kvm]
status: practice
errorcodes: []
source: QEMU Disk Images Documentation | https://www.qemu.org/docs/master/tools/qemu-img.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Virtuele schijven van andere hypervisors (VMware VMDK, Hyper-V VHDX of raw) veilig omzetten naar QCOW2 voor KVM/libvirt, en opgeblazen QCOW2-bestanden weer verkleinen door verwijderde blokken terug te geven aan het host-bestandssysteem.

## Architectuur en kernbegrippen

Een QCOW2-schijf groeit dynamisch (*thin provisioning*) mee wanneer de gast data schrijft, maar krimpt niet automatisch als bestanden binnen de VM worden verwijderd. Zonder `discard`/`TRIM` blijft het QCOW2-bestand op de host groot. Met `qemu-img convert` of `virt-sparsify` (uit `guestfs-tools`/`libguestfs-tools`) verwijder je ongebruikte blokken en nul-sectoren.

| Tool / Optie | Doel | Wanneer gebruiken |
| --- | --- | --- |
| `qemu-img info` | Toont virtuele grootte, werkelijke schijfruimte en backing file | Altijd vóór en na conversie of verkleining |
| `qemu-img check` | Controleert QCOW2-metadata op fouten of gelekte clusters | Bij twijfel over integriteit na een crash |
| `qemu-img convert -O qcow2` | Converteert VMDK/VHDX/raw naar QCOW2 en maakt sparse | Migratie vanuit VMware/Hyper-V of handmatig compacten |
| `qemu-img convert -c` | Past zlib/zstd-compressie toe op bestaande blokken | Alleen voor read-only templates of archief-images |
| `virt-sparsify --in-place` | Geeft vrije bestandssysteemblokken direct vrij zonder kopie | Snel verkleinen zonder dubbele schijfruimte nodig te hebben |
| `discard='unmap'` + `fstrim` | Online ruimte vrijgeven vanuit een draaiende VM | Doorlopend onderhoud in productie |

## Commando's voor conversie en verkleining

Inspecteer eerst het bronbestand (zorg altijd dat de VM volledig is **uitgeschakeld**):

```bash safe
virsh domstate app01
qemu-img info /srv/import/app01.vmdk
```

Converteer een VMware VMDK of Hyper-V VHDX naar QCOW2 met voortgangsindicator (`-p`):

```bash change admin
qemu-img convert -p -f vmdk -O qcow2 \
  /srv/import/app01.vmdk \
  /var/lib/libvirt/images/app01.qcow2

qemu-img convert -p -f vhdx -O qcow2 \
  /srv/import/win-srv.vhdx \
  /var/lib/libvirt/images/win-srv.qcow2
```

Verklein een bestaande QCOW2-schijf van een uitgeschakelde VM in-place met `virt-sparsify` (of maak een compacte kopie met `qemu-img convert`):

```bash change admin
virt-sparsify --in-place /var/lib/libvirt/images/app01.qcow2
```

Voor doorlopend online ruimtebeheer zet je `discard='unmap'` op de schijf in de VM-XML (`virtio-scsi` of moderne `virtio-blk`) en voer je periodiek `fstrim -av` uit binnen de Linux-gast:

```xml
<driver name="qemu" type="qcow2" discard="unmap"/>
```

## Voorbeeld

Verschil in `disk size` vóór en na `virt-sparsify --in-place` zichtbaar via `qemu-img info`:

```text output
image: /var/lib/libvirt/images/app01.qcow2
file format: qcow2
virtual size: 60 GiB (64424509440 bytes)
disk size: 9.42 GiB
cluster_size: 65536
Format specific information:
    compat: 1.1
    compression type: zlib
    extended l2: false
```

## Veelvoorkomende fouten

- **`qemu-img convert` of `virt-sparsify` uitvoeren op een draaiende VM**: Dit veroorzaakt vrijwel zeker bestandssysteem- of QCOW2-corruptie. Controleer altijd eerst met `virsh domstate` dat de VM op `shut off` staat.
- **Compressie (`-c`) gebruiken op actieve productieschijven**: Gecomprimeerde clusters zijn read-only; bij elke schrijfactie moet QEMU een nieuw ongecomprimeerd cluster toewijzen, wat fragmentatie en prestatieverlies geeft.
- **VMDK-descriptor en `-flat.vmdk` verwarren**: Geef bij een ESXi-VMDK altijd het kleine descriptorbestand (`vm.vmdk`) op aan `qemu-img`, niet direct `vm-flat.vmdk` (tenzij je `-f raw` gebruikt).
- **VirtIO-drivers vergeten bij Windows-migraties**: Een geconverteerde Windows-VM start niet op een `virtio`-bus als de VirtIO-stuurprogramma's nog niet zijn geïnstalleerd; start eerst op SATA/IDE, installeer VirtIO en schakel daarna om.

## Controle achteraf

- Controleer met `qemu-img check /var/lib/libvirt/images/app01.qcow2` dat er `No errors were found on the image` wordt gemeld.
- Vergelijk `virtual size` en `disk size` via `qemu-img info` om te bevestigen dat vrije ruimte daadwerkelijk is teruggewonnen.
- Start de VM met `virsh start app01` en verifieer dat het besturingssysteem zonder schijffouten boot.

---
id: virt-kvm-virt-backup-virsh-blockcommit
title: Live KVM-back-ups maken met externe snapshots en virsh blockcommit
category: virtualisatie
subcategory: KVM en libvirt
description: Stappenplan om consistente live back-ups van draaiende KVM-VM's te maken met externe disk-only snapshots, QEMU Guest Agent quiesce en virsh blockcommit.
kind: procedure
platform: Linux / KVM
difficulty: gevorderd
tech: [KVM, libvirt, QEMU, QCOW2]
tags: [kvm, libvirt, backup, snapshot, blockcommit, quiesce, qemu-guest-agent, live-backup]
wp: [B1-K2-W2, P2-K2-W1]
related: [libvirt-snapshot-consistentie-beheer, libvirt-qemu-guest-agent-beheer, virtualisatie-kvm-qcow2-snapshots-backing-files-uitleg]
status: practice
errorcodes: []
source: libvirt Live Disk Backup Documentation | https://wiki.libvirt.org/Live-disk-backup-with-active-blockcommit.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een consistente back-up maken van een draaiende KVM-VM zonder downtime. Door een tijdelijke externe snapshot aan te maken wordt de originele schijf (*base image*) direct read-only en veilig kopieerbaar, waarna alle tussentijdse schrijfacties via `virsh blockcommit --active --pivot` live worden samengevoegd.

## Architectuur en kernbegrippen

Bij een externe disk-only snapshot bevriest `qemu-guest-agent` kortstondig de bestandssystemen in de gast (`--quiesce`), waarna QEMU een nieuw overlay-bestand aanmaakt. Alle nieuwe schrijfacties gaan naar de overlay, terwijl het oorspronkelijke basisbestand onveranderd blijft en gekopieerd kan worden.

| Fase | Actie | Status van schijven |
| --- | --- | --- |
| 1. Normaal | VM schrijft direct naar `web01.qcow2` | Actief: `web01.qcow2` |
| 2. Externe snapshot | `snapshot-create-as --disk-only --quiesce` | Read-only base: `web01.qcow2`; actief: `web01-snap.qcow2` |
| 3. Kopiëren | `rsync`/`cp` kopieert de bevroren `web01.qcow2` naar back-upopslag | Base verandert niet tijdens kopie |
| 4. Blockcommit + Pivot | `virsh blockcommit --active --pivot` | Delta's uit overlay worden teruggeschreven naar base; VM schakelt terug |
| 5. Opschonen | Tijdelijk overlay-bestand verwijderen | Alleen `web01.qcow2` actief |

## Stappenplan

Controleer eerst de schijfnaam (`vda`, `sda`) en het exacte pad van de draaiende VM:

```bash safe
virsh domblklist web01
```

Maak de externe disk-only snapshot aan met `--quiesce` en `--no-metadata` (zodat libvirt geen overbodige snapshot-metadata hoeft op te ruimen na de commit):

```bash change admin
virsh snapshot-create-as --domain web01 backup-tmp \
  --diskspec vda,file=/var/lib/libvirt/images/web01-snap.qcow2 \
  --disk-only --atomic --quiesce --no-metadata
```

Kopieer nu het bevroren basisbestand veilig naar de back-uplocatie:

```bash change admin
rsync -aS --progress /var/lib/libvirt/images/web01.qcow2 /mnt/backup/kvm/web01-$(date +%F).qcow2
```

Voeg de tijdelijke overlay live terug samen met het basisbestand en schakel de VM terug (`--pivot`), en verwijder daarna het lege overlay-bestand:

```bash change admin
virsh blockcommit web01 vda --active --verbose --pivot
rm -f /var/lib/libvirt/images/web01-snap.qcow2
```

## Voorbeeld

Uitvoer tijdens `snapshot-create-as`, `blockcommit` en de afsluitende controle met `virsh domblklist`:

```text output
Domain snapshot backup-tmp created
Block Commit: [100 %]
Successfully pivoted

 Target   Source
------------------------------------------------
 vda      /var/lib/libvirt/images/web01.qcow2
```

## Veelvoorkomende fouten

- **`--quiesce` faalt door ontbrekende guest-agent**: Zonder draaiende `qemu-guest-agent` in de gast meldt libvirt `QEMU guest agent is not connected`. Installeer en start de agent of laat `--quiesce` alleen weg als crash-consistentie acceptabel is.
- **Overlay verwijderen vóór een geslaagde `--pivot`**: Als `virsh domblklist` nog naar `web01-snap.qcow2` wijst, bevat dat bestand alle recente schrijfacties. Verwijder de overlay pas nadat `Successfully pivoted` is verschenen.
- **VM met meerdere schijven gedeeltelijk snapshotten**: Specificeer voor elke schijf een eigen `--diskspec` (of `--diskspec vdb,snapshot=no` voor een tijdelijke swap-schijf) zodat de back-up over alle datavolumes consistent blijft.
- **AppArmor/SELinux blokkeert overlay-pad**: Bewaar de tijdelijke overlay in dezelfde map als de originele schijf (`/var/lib/libvirt/images/`) om toestemmingsfouten bij het aanmaken te voorkomen.

## Controle achteraf

- Controleer met `virsh domblklist web01` dat `vda` weer direct naar `/var/lib/libvirt/images/web01.qcow2` wijst.
- Bevestig dat `/var/lib/libvirt/images/web01-snap.qcow2` niet meer bestaat.
- Controleer het back-upbestand op de back-uplocatie met `qemu-img check /mnt/backup/kvm/web01-YYYY-MM-DD.qcow2`.

---
id: virt-kvm-spice-vnc-serial-console
title: KVM-VM's beheren via seriële console, VNC over SSH-tunnel en SPICE
category: virtualisatie
subcategory: KVM en libvirt
description: Naslagwerk voor het benaderen van KVM-VM's via virsh console, veilige VNC SSH-tunnels en SPICE met remote-viewer en spice-vdagent.
kind: reference
platform: Linux / KVM
difficulty: beginner
tech: [KVM, libvirt, SPICE, VNC]
tags: [kvm, libvirt, virsh-console, serial, vnc, spice, ssh-tunnel, remote-viewer]
wp: [B1-K2-W1, B1-K2-W2]
related: [kvm-libvirt-virsh-basis, virt-kvm-virt-install-cloud-init-cli, virt-kvm-cockpit-machines-webbeheer]
status: practice
errorcodes: []
source: libvirt Graphics and Console Documentation | https://libvirt.org/formatdomain.html#graphical-framebuffers | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een veilige en efficiënte manier toegang krijgen tot het scherm of de terminal van een KVM-VM, ook wanneer SSH of het netwerk binnen de VM niet werkt. Afhankelijk van of je een headless Linux-server of een grafische desktop-VM beheert, kies je voor seriële console, VNC of SPICE.

## Vergelijking van console-protocollen

| Methode | Type | Bandbreedte | Extra functies | Aanbevolen gebruik |
| --- | --- | --- | --- | --- |
| Seriële console (`ttyS0`) | Tekst via PTY | Zeer laag | Kopiëren/plakken in terminal, geen GUI nodig | Headless Linux-servers, boot-logs, troubleshooting |
| VNC | Grafisch (framebuffer) | Gemiddeld | Breed ondersteund op elk OS | Universale noodconsole, Windows-installaties |
| SPICE | Grafisch (geoptimaliseerd) | Laag tot gemiddeld | Gedeeld klembord, auto-resize, audio, USB-redirectie | Linux/Windows desktop-VM's |

## Commando's en configuratie

### 1. Seriële console (`virsh console`)

Schakel binnen een Linux-gast de seriële getty in (en voeg `console=ttyS0,115200n8` toe aan `GRUB_CMDLINE_LINUX` in `/etc/default/grub` voor kernel- en boot-meldingen):

```bash change admin
systemctl enable --now serial-getty@ttyS0.service
```

Verbind vanaf de KVM-host met de seriële console (verlaat de sessie met `Ctrl + ]`):

```bash safe
virsh console web01
```

### 2. VNC veilig benaderen via een SSH-tunnel

Standaard luistert VNC op `127.0.0.1` (alleen lokaal op de KVM-host), zodat onversleuteld VNC-verkeer niet over het LAN gaat. Vraag op de host het display-nummer of poortnummer op:

```bash safe
virsh vncdisplay win11-lab
virsh domdisplay win11-lab
```

Maak vanaf je eigen werkstation een SSH-tunnel naar poort `5900 + displaynummer` (bij `:0` is dat `5900`) en verbind je VNC-client met `127.0.0.1:5900`:

```bash safe
ssh -N -L 5900:127.0.0.1:5900 beheer@kvm-host.intern
```

### 3. SPICE met `remote-viewer` en `spice-vdagent`

Met `virt-viewer` (`remote-viewer`) verbind je direct over SSH met een SPICE- of VNC-VM zonder handmatige tunnel:

```bash safe
virt-viewer --connect qemu+ssh://beheer@kvm-host.intern/system desktop01
```

Installeer `spice-vdagent` in de Linux-gast (of de SPICE Guest Tools in Windows) voor automatisch schalende schermresolutie en gedeeld klembord:

```bash change admin
apt install -y spice-vdagent
systemctl enable --now spice-vdagentd
```

## Voorbeeld

Uitvoer van `virsh domdisplay` en een actieve `virsh console`-verbinding:

```text output
spice://127.0.0.1:5901

Connected to domain 'web01'
Escape character is ^] (Ctrl + ])

Ubuntu 24.04.1 LTS web01 ttyS0

web01 login:
```

## Veelvoorkomende fouten

- **`virsh console` blijft leeg na `Escape character is ^]`**: Druk eenmaal op `Enter`. Verschijnt er nog niets, dan luistert er geen `serial-getty@ttyS0` in de gast of ontbreekt de `<serial>`/`<console>`-sectie in de VM-XML.
- **VNC laten luisteren op `0.0.0.0` zonder TLS of wachtwoord**: Hiermee kan iedereen op het netwerk het VM-scherm meekijken en bedienen. Houd `listen='127.0.0.1'` aan en gebruik een SSH-tunnel of `virt-viewer` over `qemu+ssh://`.
- **Geen klembord of verkeerde resolutie bij SPICE**: Dit vereist zowel het `spicevmc`-kanaal in de VM-XML als een draaiende `spice-vdagent` binnen het gast-OS.
- **Sessie niet kunnen verlaten in `virsh console`**: Op sommige toetsenbordindelingen werkt `Ctrl + ]` lastig; gebruik dan `virsh console --force` vanuit een andere sessie of geef een eigen escape-teken op met `-e`.

## Controle achteraf

- Test `virsh console <vm>` en bevestig dat een loginprompt verschijnt en dat `Ctrl + ]` je netjes terugbrengt op de host-shell.
- Controleer op de host met `ss -tlnp | grep 590` dat VNC/SPICE-poorten alleen aan `127.0.0.1` gebonden zijn.
- Controleer bij SPICE-gasten of het venster automatisch meeschaalt wanneer je het `virt-viewer`-venster groter of kleiner maakt.

---
id: virt-kvm-tpm-swtpm-secure-boot-ovmf
title: Software TPM (swtpm) en OVMF UEFI Secure Boot in libvirt/QEMU
category: virtualisatie
subcategory: KVM en libvirt
description: Handleiding om OVMF UEFI Secure Boot en een geëmuleerde TPM 2.0 (swtpm) te configureren in libvirt/QEMU voor Windows 11 en moderne Linux-VM's.
kind: procedure
platform: Linux / KVM
difficulty: gevorderd
tech: [KVM, libvirt, OVMF, swtpm]
tags: [kvm, libvirt, tpm, swtpm, uefi, ovmf, secure-boot, windows-11]
wp: [B1-K2-W1, P2-K1-W1]
related: [kvm-libvirt-virsh-basis, virtualisatie-virtio-drivers-windows-vms-proxmox-kvm, virt-kvm-virt-install-cloud-init-cli]
status: practice
errorcodes: []
source: libvirt TPM and BIOS/UEFI Firmware Documentation | https://libvirt.org/formatdomain.html#tpm-device | unverified | niet live gecontroleerd (2026-12)
---

## Doel

UEFI-firmware met Secure Boot (OVMF) en een virtuele TPM 2.0-chip (`swtpm`) inschakelen voor KVM-VM's. Dit is vereist voor Windows 11 en Windows Server-beveiligingsfuncties (zoals BitLocker en Credential Guard) én voor Linux-VM's met Secure Boot of LUKS2-ontgrendeling via TPM2.

## Architectuur en kernbegrippen

QEMU gebruikt **OVMF** (*Open Virtual Machine Firmware*, gebaseerd op EDK2) als UEFI-implementatie. Voor Secure Boot is daarnaast de `q35`-machinetype met SMM (*System Management Mode*) nodig, zodat het gast-OS de NVRAM-variabelen niet ongeautoriseerd kan overschrijven. De TPM-functionaliteit wordt verzorgd door `swtpm`, dat per VM een geïsoleerde, versleutelbare TPM-state opslaat onder `/var/lib/libvirt/swtpm/`.

| Component | Functie | Vereiste |
| --- | --- | --- |
| `ovmf` / `edk2-ovmf` | UEFI-firmware + vooraf gevulde Secure Boot-sleutels (`VARS`) | Firmware-bestanden op de host |
| `q35` + `<smm state='on'/>` | Chipset met System Management Mode | Verplicht voor echt afgedwongen Secure Boot |
| `swtpm` + `swtpm-tools` | Softwarematige TPM 2.0-emulator | Draait als apart proces per VM |
| `tpm-crb` | TPM Command Response Buffer-interface | Aanbevolen model voor TPM 2.0 (Windows 11 / Linux) |
| NVRAM-bestand | Opslag voor UEFI boot-entries en Secure Boot-keys per VM | `/var/lib/libvirt/qemu/nvram/<vm>_VARS.fd` |

## Installatie en configuratie

Installeer de benodigde OVMF- en `swtpm`-pakketten op de KVM-host:

```bash change admin
# Debian / Ubuntu
apt update && apt install -y ovmf swtpm swtpm-tools

# RHEL / Rocky / Alma / Fedora
dnf install -y edk2-ovmf swtpm swtpm-tools
```

Configureer bij een nieuwe VM UEFI Secure Boot en TPM 2.0 direct via `virt-install`:

```bash change admin
virt-install \
  --name win11-client \
  --memory 4096 \
  --vcpus 4 \
  --machine q35 \
  --osinfo win11 \
  --boot uefi,firmware.feature0.name=secure-boot,firmware.feature0.enabled=yes,firmware.feature1.name=enrolled-keys,firmware.feature1.enabled=yes \
  --tpm backend.type=emulator,backend.version=2.0,model=tpm-crb \
  --disk path=/var/lib/libvirt/images/win11-client.qcow2,size=64,bus=virtio \
  --cdrom /var/lib/libvirt/images/Win11_24H2.iso \
  --network network=default,model=virtio \
  --graphics spice
```

Voor een bestaande VM voeg je de automatische firmwareselectie, SMM en TPM 2.0 toe via `virsh edit`:

```xml
<os firmware="efi">
  <type arch="x86_64" machine="pc-q35-8.2">hvm</type>
  <firmware>
    <feature enabled="yes" name="enrolled-keys"/>
    <feature enabled="yes" name="secure-boot"/>
  </firmware>
</os>
<features>
  <acpi/>
  <apic/>
  <smm state="on"/>
</features>
<devices>
  <tpm model="tpm-crb">
    <backend type="emulator" version="2.0"/>
  </tpm>
</devices>
```

## Voorbeeld

Verificatie binnen een Linux-gast met `mokutil` en controle van het TPM2-apparaat:

```text output
$ mokutil --sb-state
SecureBoot enabled

$ ls -l /dev/tpm*
crw-rw---- 1 tss root 10, 224 Dec 10 21:14 /dev/tpm0
crw-rw---- 1 tss tss  253, 65536 Dec 10 21:14 /dev/tpmrm0
```

## Veelvoorkomende fouten

- **`i440fx`-machinetype gebruiken met Secure Boot**: Secure Boot vereist SMM, wat alleen op `q35` beschikbaar is. Schakel bij nieuwe VM's altijd `--machine q35` in.
- **Geen `enrolled-keys` geactiveerd**: Zonder vooraf geladen Microsoft/distributie-sleutels staat UEFI wel in Secure Boot-modus maar in *Setup Mode*, waardoor Secure Boot niet actief handhaaft.
- **VM verwijderen met `virsh undefine` mislukt door NVRAM**: Bij UEFI-VM's moet je `virsh undefine --nvram <vm>` gebruiken om ook het gekoppelde NVRAM-bestand netjes op te ruimen.
- **TPM-state vergeten bij handmatige migratie of back-up**: De TPM-sleutels staan in `/var/lib/libvirt/swtpm/<uuid>/`. Zonder die map verliest een versleutelde gast toegang tot zijn TPM-sealed keys (bijv. BitLocker recovery prompt).

## Controle achteraf

- Controleer in een Linux-gast met `mokutil --sb-state` dat `SecureBoot enabled` wordt gemeld en dat `/dev/tpmrm0` aanwezig is.
- Controleer in een Windows-gast via `tpm.msc` of PowerShell (`Get-Tpm` en `Confirm-SecureBootUEFI`) dat TPM 2.0 gereed is en Secure Boot op `True` staat.
- Verifieer op de host met `ls /var/lib/libvirt/swtpm/` dat de TPM-state voor de VM-UUID is aangemaakt.

---
id: virt-kvm-cockpit-machines-webbeheer
title: KVM/libvirt-hosts beheren via de browser met Cockpit en cockpit-machines
category: virtualisatie
subcategory: KVM en libvirt
description: Praktische handleiding voor het installeren, beveiligen en gebruiken van Cockpit met de cockpit-machines extensie voor webgebaseerd KVM-beheer.
kind: procedure
platform: Linux / KVM
difficulty: beginner
tech: [KVM, libvirt, Cockpit, Linux]
tags: [kvm, libvirt, cockpit, cockpit-machines, webbeheer, gui, console, storage-pools]
wp: [B1-K2-W1, B1-K2-W2]
related: [kvm-libvirt-virsh-basis, virt-kvm-spice-vnc-serial-console, libvirt-storage-pools-volumes-beheer]
status: practice
errorcodes: []
source: Cockpit Project Documentation | https://cockpit-project.org/guide/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een overzichtelijke, lichtgewicht webinterface inrichten voor het dagelijks beheer van één of meerdere KVM/libvirt-hosts. Met **Cockpit** en de module **`cockpit-machines`** beheer je VM's, storage pools, virtuele netwerken, snapshots en consoles direct vanuit de browser, zonder zware managementserver of losse desktop-client zoals `virt-manager`.

## Architectuur en kernbegrippen

Cockpit gebruikt socket-activatie via `systemd` (`cockpit.socket` op poort `9090/tcp`): wanneer niemand is ingelogd, verbruikt Cockpit geen RAM of CPU. Na het inloggen praat `cockpit-machines` rechtstreeks met de `libvirtd`- of `virtqemud`-daemon via D-Bus (`libvirt-dbus`), zodat wijzigingen direct synchroon blijven met `virsh`.

| Onderdeel | Functie | Detail |
| --- | --- | --- |
| `cockpit` | Basis-webinterface voor systeem-, netwerk- en opslagbeheer | Luistert op `9090/tcp` (HTTPS) |
| `cockpit-machines` | Uitbreiding voor KVM/libvirt VM-beheer | Gebruikt `libvirt-dbus` |
| Webconsole | Geïntegreerde grafische (VNC/SPICE) en seriële console | Werkt direct in de browser |
| Multi-host dashboard | Meerdere KVM-hosts vanuit één Cockpit-sessie beheren | Maakt verbinding via SSH |
| PAM-authenticatie | Gebruikt bestaande Linux-accounts en `sudo`-rechten | Geen aparte gebruikersdatabase |

## Installatie en basisbeveiliging

Installeer Cockpit en `cockpit-machines` en schakel de systemd-socket in:

```bash change admin
# Debian / Ubuntu
apt update && apt install -y cockpit cockpit-machines
systemctl enable --now cockpit.socket

# RHEL / Rocky / Alma / Fedora
dnf install -y cockpit cockpit-machines
systemctl enable --now cockpit.socket
```

Open poort `9090/tcp` bij voorkeur alleen vanaf het beheernetwerk (`192.168.10.0/24`):

```bash change admin
# UFW (Ubuntu/Debian)
ufw allow from 192.168.10.0/24 to any port 9090 proto tcp

# firewalld (RHEL/Rocky/Fedora)
firewall-cmd --permanent --add-rich-rule='rule family="ipv4" source address="192.168.10.0/24" port port="9090" protocol="tcp" accept'
firewall-cmd --reload
```

Blokkeer directe `root`-login in Cockpit door `root` op te nemen in `/etc/cockpit/disallowed-users` en log in met een reguliere beheeraccount met `sudo`-rechten:

```bash change admin
echo "root" >> /etc/cockpit/disallowed-users
```

Controleer daarna of de socket actief is en luistert:

```bash safe
systemctl status cockpit.socket --no-pager
ss -tlnp | grep 9090
```

## Voorbeeld

Uitvoer van `systemctl status cockpit.socket` op een correct ingerichte KVM-host:

```text output
● cockpit.socket - Cockpit Web Service Socket
     Loaded: loaded (/usr/lib/systemd/system/cockpit.socket; enabled)
     Active: active (listening) since Thu 2026-12-10 20:15:02 CET; 1h 12min ago
   Triggers: ● cockpit.service
     Listen: [::]:9090 (Stream)
```

## Veelvoorkomende fouten

- **Menu-item "Virtual machines" ontbreekt in Cockpit**: Het pakket `cockpit-machines` (of `libvirt-dbus`) is niet geïnstalleerd, of de browser laadt een oude sessie. Installeer `cockpit-machines` en ververs de pagina volledig.
- **Alleen-lezen weergave na inloggen**: De ingelogde gebruiker heeft nog niet op *Turn on administrative access* geklikt of is geen lid van de `sudo`/`wheel`- en `libvirt`-groep.
- **Poort 9090 open op internet of een publiek VLAN**: Cockpit geeft directe systeem- en VM-toegang. Beperk poort 9090 altijd via firewallregels of een VPN/management-VLAN.
- **Certificaatwaarschuwing in de browser**: Cockpit genereert standaard een zelfondertekend certificaat in `/etc/cockpit/ws-certs.d/`. Plaats hier een intern CA- of Let's Encrypt-certificaat (`.cert` + `.key`) voor vertrouwde HTTPS.

## Controle achteraf

- Open `https://<host-ip>:9090` vanaf een toegestaan beheerwerkstation, log in en schakel *Administrative access* in.
- Open links het tabblad **Virtual machines** en controleer of alle bestaande `virsh list --all`-VM's en storage pools zichtbaar zijn.
- Test zowel de grafische als seriële webconsole op een test-VM.

---
id: virt-kvm-virtiofs-gedeelde-mappen
title: Snelle gedeelde mappen tussen KVM-host en gast met virtiofs
category: virtualisatie
subcategory: KVM en libvirt
description: Stappenplan om met virtiofs en gedeeld geheugen snelle, POSIX-compatibele gedeelde mappen tussen een Linux KVM-host en gast-VM te configureren.
kind: procedure
platform: Linux / KVM
difficulty: gemiddeld
tech: [KVM, libvirt, QEMU, virtiofs]
tags: [kvm, libvirt, virtiofs, virtiofsd, gedeelde-mappen, shared-folder, fstab, fuse]
wp: [B1-K2-W1, P2-K1-W2]
related: [kvm-libvirt-virsh-basis, libvirt-storage-pools-volumes-beheer, virt-kvm-cpu-pinning-hugepages-tuning]
status: practice
errorcodes: []
source: libvirt Sharing Files with virtiofs | https://libvirt.org/kbase/virtiofs.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een lokale map op de KVM-host direct en met hoge prestaties delen met een Linux-gast zonder NFS- of SMB-netwerkserver op te zetten. **`virtiofs`** is de moderne opvolger van `9p` (virtfs) en biedt aanzienlijk betere prestaties en nauwkeurigere POSIX-bestandssysteemsemantiek.

## Architectuur en kernbegrippen

In tegenstelling tot `9p`, dat bestandssysteemverzoeken over een relatief trage virtio-ring serialiseert, maakt `virtiofs` gebruik van het FUSE-protocol over gedeeld geheugen tussen QEMU en een aparte host-daemon (`virtiofsd`). Hierdoor blijven de latency laag en de doorvoer hoog, ideaal voor gedeelde broncode, configuratiebestanden of mediabibliotheken.

| Onderdeel | Functie | Vereiste |
| --- | --- | --- |
| `virtiofsd` | Host-daemon die bestandsverzoeken voor de gast afhandelt | Geïnstalleerd op de KVM-host |
| `memfd` + `shared` | Gedeeld VM-geheugen zodat `virtiofsd` en QEMU buffers delen | Verplicht in `<memoryBacking>` |
| `<filesystem>` XML | Koppelt host-pad (`/srv/shared`) aan een mount-tag (`hostshare`) | `accessmode='passthrough'` |
| `mount -t virtiofs` | Koppelt de mount-tag in de Linux-gast op een mountpoint | Linux-kernel 5.4+ met `virtiofs`-module |

## Configuratie op host en in gast

Installeer `virtiofsd` op de KVM-host en maak de te delen map aan:

```bash change admin
# Debian / Ubuntu
apt install -y virtiofsd

# RHEL / Rocky / Alma / Fedora
dnf install -y virtiofsd

mkdir -p /srv/shared
```

Voeg met `virsh edit app01` eerst het gedeelde geheugen toe (verplicht voor `virtiofs`) en definieer daarna het `<filesystem>`-element onder `<devices>`:

```xml
<memoryBacking>
  <source type="memfd"/>
  <access mode="shared"/>
</memoryBacking>
```

```xml
<devices>
  <filesystem type="mount" accessmode="passthrough">
    <driver type="virtiofs"/>
    <source dir="/srv/shared"/>
    <target dir="hostshare"/>
  </filesystem>
</devices>
```

Start de VM opnieuw op (koude herstart via `virsh shutdown` en `virsh start`, omdat `<memoryBacking>` niet live gewijzigd kan worden) en mount de map binnen de Linux-gast:

```bash change admin
mkdir -p /mnt/shared
mount -t virtiofs hostshare /mnt/shared
```

Maak de mount persistent in `/etc/fstab` van de gast:

```text
hostshare /mnt/shared virtiofs defaults,_netdev 0 0
```

## Voorbeeld

Verificatie van de actieve `virtiofs`-mount binnen de gast met `findmnt` en een schrijfcontrole:

```text output
TARGET      SOURCE    FSTYPE   OPTIONS
/mnt/shared hostshare virtiofs rw,relatime
```

## Veelvoorkomende fouten

- **`<memoryBacking>` vergeten in de VM-XML**: Libvirt weigert de VM te starten met de melding `virtiofs requires shared memory`. Voeg `<source type='memfd'/>` en `<access mode='shared'/>` toe (of combineer met HugePages).
- **Verkeerd pad in `mount`-commando**: Het eerste argument bij `mount -t virtiofs` is de **tag** uit `<target dir='hostshare'/>`, niet het host-pad `/srv/shared`.
- **Rechten- of UID/GID-mismatch tussen host en gast**: Bestanden behouden hun numerieke UID/GID. Als gebruiker `1000` in de gast schrijft, wordt het bestand op de host eigendom van UID `1000`. Stem UID/GID af of gebruik een gedeelde groepsmap.
- **Live migratie proberen met actieve `virtiofs`-mount**: Live migratie met `virtiofs` kent strenge versie- en configuratievereisten en werkt in veel oudere setups niet. Gebruik voor clusters met live migratie liever NFS of CephFS.

## Controle achteraf

- Controleer in de gast met `findmnt -t virtiofs` of `/mnt/shared` actief gemount is.
- Maak een testbestand aan (`touch /mnt/shared/test.txt`) en controleer op de host in `/srv/shared/` of het bestand direct zichtbaar is met de verwachte rechten.
- Herstart de gast eenmaal om te bevestigen dat de `/etc/fstab`-regel zonder opstartvertraging werkt.
