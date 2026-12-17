---
id: virtualisatie-hypervisor-type1-type2-uitleg
title: Type 1- en type 2-hypervisors: verschil, voorbeelden en toepassing
category: virtualisatie
subcategory: basisconcepten
description: Legt uit wat bare-metal en hosted hypervisors zijn en wanneer je welke kiest.
kind: concept
platform: VMware ESXi, Hyper-V, KVM, VirtualBox, VMware Workstation
difficulty: beginner
tech: [Hypervisor, ESXi, Hyper-V, KVM, VirtualBox]
tags: [hypervisor, type 1, type 2, bare-metal, hosted, esxi, workstation, virtualbox]
wp: [B1-K1-W1]
status: general
source: VMware | https://www.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een hypervisor verdeelt de fysieke hardware over virtuele machines. Je leert het verschil tussen een type 1- en een type 2-hypervisor en kiest de juiste voor je situatie.

## Het verschil

| Eigenschap | Type 1 (bare-metal) | Type 2 (hosted) |
| --- | --- | --- |
| Draait op | Direct op de hardware | Als programma op een gewoon besturingssysteem |
| Lagen tot de VM | Hardware, hypervisor, VM | Hardware, host-OS, hypervisor, VM |
| Voorbeelden | VMware ESXi, Microsoft Hyper-V, Xen, KVM (Proxmox VE) | VMware Workstation, VirtualBox, Parallels |
| Prestaties | Hoog en voorspelbaar | Lager door het host-OS ertussen |
| Typisch gebruik | Servers, clusters, productie | Laptop, lab, ontwikkeling en toetsen |
| Beheer | Vaak via webinterface of beheerserver | Via een gewone applicatie |

## Grensgevallen

- **KVM** is een kernelmodule van Linux. Het besturingssysteem zelf wordt de hypervisor, daarom rekent men KVM meestal tot type 1.
- **Hyper-V** draait ook op Windows Server of Windows 11. Zodra je de rol inschakelt, komt de hypervisor onder Windows te liggen en wordt Windows zelf een bevoorrechte VM (de root-partitie). Dat is dus type 1.

## Welke kies je?

1. Productie, meerdere VM's of hoge beschikbaarheid: type 1.
2. Een lab op je eigen laptop met een grafische omgeving: type 2.
3. Je wilt zware workloads met bijna alle hardware: type 1.

## Commando's om te controleren

Kijk in een Linux-VM of je in een hypervisor draait.

```bash safe
systemd-detect-virt
lscpu | grep -i hypervisor
```

Controleer op Windows of de Hyper-V-rol aanstaat.

```powershell safe
Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V-All
```

## Veelgemaakte fouten

- **Twee hypervisors naast elkaar.** VirtualBox of VMware Workstation naast ingeschakelde Hyper-V kan traag werken of niet starten; laat de programma's samenwerken via de Windows Hypervisor Platform-API of schakel Hyper-V uit.
- **Type 2 voor productie.** Het host-OS moet dan ook gepatcht en herstart worden, waardoor alle VM's uitvallen.

## Controle achteraf

1. Je kunt in eigen woorden zeggen waarom ESXi type 1 is en VirtualBox type 2.
2. `systemd-detect-virt` noemt in een Linux-VM de gebruikte hypervisor.
3. Je weet welke keuze past bij een server en welke bij een laptop-lab.

---
id: virtualisatie-volledige-para-hardware-assisted
title: Volledige virtualisatie, paravirtualisatie en hardware-assisted virtualisatie (VT-x, AMD-V, EPT)
category: virtualisatie
subcategory: basisconcepten
description: Beschrijft de drie virtualisatietechnieken en de rol van CPU-extensies.
kind: concept
platform: Linux, KVM, VMware, Hyper-V
difficulty: gemiddeld
tech: [VT-x, AMD-V, EPT, NPT, virtio]
tags: [volledige virtualisatie, paravirtualisatie, hardware-assisted, vt-x, amd-v, ept, npt, virtio]
wp: [B1-K1-W1]
status: general
source: Linux KVM | https://www.linux-kvm.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hypervisors gebruiken verschillende technieken om een gast-OS te laten draaien alsof het alleen op de hardware zit. Je leert wat elke techniek doet en hoe je op een host controleert wat beschikbaar is.

## De drie technieken

| Techniek | Werking | Gast aangepast? | Voorbeeld |
| --- | --- | --- | --- |
| Volledige virtualisatie (software) | Gevoelige CPU-instructies worden onderschept en vertaald (binary translation) | Nee | Oudere VMware-producten |
| Paravirtualisatie | De gast weet dat hij virtueel is en roept de hypervisor aan, of gebruikt speciale drivers | Ja, kernel of drivers | Xen PV, virtio, VMware Tools-drivers |
| Hardware-assisted | De CPU heeft aparte uitvoeringsmodi voor gast en hypervisor | Nee | KVM, ESXi, Hyper-V |

## CPU-extensies

- **Intel VT-x** (vlag `vmx`) en **AMD-V** (vlag `svm`) laten de gast rechtstreeks op de CPU draaien. Alleen gevoelige acties leiden tot een trap naar de hypervisor.
- **EPT** (Intel) en **NPT/RVI** (AMD) vertalen geheugenadressen van gast naar host in hardware. Dat scheelt veel overhead bij geheugenbeheer.
- **IOMMU** (VT-d, AMD-Vi) is een aparte extensie voor het doorgeven van PCI-apparaten.

In de praktijk combineert een moderne hypervisor hardware-assisted virtualisatie voor de CPU met paravirtuele drivers voor netwerk en schijf.

## Controleren op een Linux-host

```bash safe
grep -m1 -o -E 'vmx|svm' /proc/cpuinfo
grep -o -E 'ept|npt' /proc/cpuinfo | sort -u
lscpu | grep -i virtualization
```

Staat er niets, dan is de functie uitgeschakeld in de firmware of ontbreekt hij. De naam in de BIOS verschilt per fabrikant, bijvoorbeeld Intel Virtualization Technology of SVM Mode.

## Veelgemaakte fouten

- **BIOS-instelling vergeten.** Na een firmware-update staat virtualisatie soms weer uit. KVM meldt dan dat hardwareversnelling ontbreekt.
- **Paravirtuele drivers niet geïnstalleerd.** De VM draait wel, maar netwerk en schijf lopen via trage emulatie.

## Controle achteraf

1. De CPU toont `vmx` of `svm` in `/proc/cpuinfo`.
2. `ept` of `npt` staat in de vlaggenlijst.
3. Je kunt uitleggen welke van de drie technieken een gewone KVM-VM met virtio gebruikt: hardware-assisted met paravirtuele drivers.

---
id: virtualisatie-qemu-emulatie-tcg-versus-kvm
title: QEMU-emulatie (TCG) versus KVM-versnelling: waarom een VM soms extreem traag is
category: virtualisatie
subcategory: kvm-libvirt
description: Laat zien hoe je herkent dat QEMU emuleert in plaats van KVM gebruikt en hoe je dat oplost.
kind: troubleshooting
platform: Linux, KVM, libvirt, Proxmox VE
difficulty: gemiddeld
tech: [QEMU, KVM, libvirt, Proxmox VE]
tags: [qemu, tcg, kvm, emulatie, dev-kvm, libvirt, traag, nested]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: QEMU | https://www.qemu.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

QEMU kan een VM op twee manieren draaien. Met KVM gebruikt het de hardwarevirtualisatie van de CPU. Zonder KVM valt het terug op TCG, een softwarematige emulatie die vele malen trager is. Hier herken en herstel je die terugval.

## Symptomen

- Het opstarten van de VM duurt minuten.
- Een enkele vCPU zit op 100% op de host, ook als de VM bijna niets doet.
- In libvirt staat in de XML `type='qemu'` in plaats van `type='kvm'`.

## Diagnose

```bash safe
ls -l /dev/kvm
lsmod | grep kvm
virt-host-validate qemu
virsh dumpxml <vmnaam> | grep "<domain type"
ps aux | grep qemu | grep -o -E "accel=kvm|enable-kvm"
```

| Bevinding | Oorzaak |
| --- | --- |
| `/dev/kvm` bestaat niet | Virtualisatie uit in BIOS, of de module `kvm_intel` of `kvm_amd` is niet geladen |
| `/dev/kvm` bestaat, maar geen rechten | Gebruiker zit niet in de groep `kvm` |
| Host is zelf een VM | Nested virtualisatie staat niet aan op de bovenliggende hypervisor |
| `<domain type='qemu'>` | VM is zo gedefinieerd of KVM was niet beschikbaar bij het aanmaken |

## Oplossen

1. Zet virtualisatie aan in de firmware en start de host opnieuw.
2. Laad de module als hij ontbreekt (Intel; bij AMD gebruik je `kvm_amd`).

```bash change admin
modprobe kvm_intel
```

3. Zet in libvirt het domaintype goed met `virsh edit <vmnaam>` en wijzig de eerste regel naar `<domain type='kvm'>`.
4. In Proxmox VE staat de optie KVM-hardwarevirtualisatie bij de VM-opties. Controleer met:

```bash safe
qm config <vmid> | grep kvm
```

Staat daar `kvm: 0`, dan emuleert de VM bewust.

## Controle achteraf

1. `virsh dumpxml` toont `type='kvm'`.
2. De QEMU-commandoregel bevat `accel=kvm` of `-enable-kvm`.
3. De VM start binnen enkele seconden en het CPU-verbruik op de host is laag bij een rustende gast.

---
id: virtualisatie-virtuele-nic-typen-e1000-vmxnet3-virtio
title: Virtuele netwerkadaptertypen vergeleken: e1000, vmxnet3, virtio-net en Hyper-V synthetisch
category: virtualisatie
subcategory: virtuele hardware
description: Vergelijkt geëmuleerde en paravirtuele NIC's op prestaties en driverbehoefte.
kind: reference
platform: VMware, Proxmox VE, KVM, Hyper-V
difficulty: gemiddeld
tech: [e1000, vmxnet3, virtio-net, Hyper-V]
tags: [nic, e1000, vmxnet3, virtio, netvsc, driver, multiqueue, virtuele netwerkkaart]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke hypervisor biedt meerdere virtuele netwerkkaarten. Geëmuleerde modellen werken zonder extra drivers, paravirtuele modellen zijn sneller maar hebben een eigen driver nodig. Dit overzicht helpt bij de keuze.

## Vergelijking

| Type | Hypervisor | Soort | Driver in Windows | Driver in Linux |
| --- | --- | --- | --- | --- |
| e1000 / e1000e | VMware, KVM | Emulatie van een Intel-kaart | Meestal ingebouwd | Ingebouwd |
| vmxnet3 | VMware (ook kiesbaar in Proxmox) | Paravirtueel | Via VMware Tools | Ingebouwd (`vmxnet3`) |
| virtio-net | KVM, Proxmox VE | Paravirtueel | Aparte virtio-win-drivers | Ingebouwd (`virtio_net`) |
| Synthetische adapter | Hyper-V | Paravirtueel | Integration Services, ingebouwd in moderne Windows | Ingebouwd (`hv_netvsc`) |
| Legacy-adapter | Hyper-V generatie 1 | Emulatie | Ingebouwd | Ingebouwd |

## Keuzehulp

1. Installatie van een besturingssysteem zonder drivers: begin met e1000, of laad de virtio-driver tijdens de installatie.
2. Productie: schakel over op vmxnet3, virtio-net of de synthetische adapter. Emulatie kost CPU op de host.
3. Een snelheid van 10 Gbit/s die de gast meldt is geen limiet; de werkelijke doorvoer hangt af van host, switch en CPU.

## Commando's

Welke driver gebruikt een Linux-gast?

```bash safe
ethtool -i eth0
```

Welke adapter ziet een Windows-gast?

```powershell safe
Get-NetAdapter | Select-Object Name, InterfaceDescription, LinkSpeed
```

Op Proxmox zet je virtio met meerdere wachtrijen (queues, ongeveer gelijk aan het aantal vCPU's).

```bash change admin
qm set <vmid> --net0 virtio,bridge=vmbr0,queues=4
```

## Veelgemaakte fouten

- **Adaptertype wisselen bij een draaiende Windows-VM.** De nieuwe kaart is een nieuw apparaat en krijgt geen IP-instellingen van de oude. Noteer de instellingen eerst.
- **Windows zonder virtio-driver.** De kaart toont een geel uitroepteken in Apparaatbeheer.

## Controle achteraf

1. `ethtool -i` of `Get-NetAdapter` toont het verwachte type.
2. De gast heeft netwerk met de verwachte IP-instellingen.
3. Een doorvoertest met `iperf3` tussen twee VM's op dezelfde host laat met een paravirtueel type duidelijk meer zien dan met e1000.

---
id: virtualisatie-virtuele-schijfcontrollers-pvscsi-virtio-scsi-nvme
title: Virtuele schijfcontrollers kiezen: IDE, SATA, LSI SAS, PVSCSI, VirtIO SCSI en NVMe
category: virtualisatie
subcategory: virtuele hardware
description: Helpt de juiste virtuele storagecontroller te kiezen per besturingssysteem en workload.
kind: reference
platform: VMware vSphere, Proxmox VE, KVM, Hyper-V
difficulty: gemiddeld
tech: [PVSCSI, VirtIO SCSI, NVMe, SATA]
tags: [schijfcontroller, ide, sata, lsi logic sas, pvscsi, virtio-scsi, nvme, iothread]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De virtuele schijfcontroller bepaalt welke driver de gast nodig heeft en hoeveel I/O parallel verwerkt kan worden. Een verkeerde keuze remt een databaseserver of laat een VM niet starten.

## Overzicht

| Controller | Soort | Driver in de gast | Geschikt voor |
| --- | --- | --- | --- |
| IDE | Emulatie van een oud interface | Ingebouwd overal | Installatie-ISO, zeer oude systemen |
| SATA | Emulatie van AHCI | Ingebouwd | Eenvoudige VM's, compatibiliteit |
| LSI Logic SAS | Emulatie in VMware | Ingebouwd in veel Windows-versies | Standaard in VMware voor Windows |
| PVSCSI | Paravirtueel (VMware) | VMware Tools of ingebouwde `vmw_pvscsi` in Linux | I/O-zware VM's |
| VirtIO SCSI en VirtIO block | Paravirtueel (KVM) | virtio-win in Windows, ingebouwd in Linux | Proxmox- en KVM-productie |
| NVMe | Virtuele NVMe-controller | Ingebouwd in recente besturingssystemen | Lage latency, moderne gasten |

## Keuzeregels

1. Windows installeren op een paravirtuele controller kan alleen als je tijdens de setup de driver laadt (Stuurprogramma laden, vanaf de driver-ISO).
2. Linux heeft de paravirtuele drivers al in de kernel.
3. Meer I/O-parallellisme: aparte controllers per schijf en een IOThread op KVM.

## Voorbeeld op Proxmox

```bash change admin
qm set <vmid> --scsihw virtio-scsi-single
qm set <vmid> --scsi0 local-lvm:vm-<vmid>-disk-0,iothread=1
```

## Een bestaande Windows-VM omzetten

Zet nooit direct de systeemschijf op een andere controller; Windows start dan met de blauwe melding INACCESSIBLE_BOOT_DEVICE.

1. Voeg een tweede, kleine schijf toe op de nieuwe controller.
2. Start Windows en installeer de driver. Controleer in Apparaatbeheer dat de controller werkt.
3. Zet de VM uit, verplaats de systeemschijf naar de nieuwe controller en start opnieuw.
4. Verwijder de hulpschijf.

## Controle achteraf

1. De VM start zonder bootfout.
2. Apparaatbeheer (Windows) of `lsblk` en `lspci` (Linux) tonen de gekozen controller.
3. Een korte test met `fio` of CrystalDiskMark laat de verwachte verbetering zien ten opzichte van SATA.

---
id: virtualisatie-schijfformaten-converteren-qemu-img
title: Virtuele schijfformaten converteren tussen VMDK, VHDX, QCOW2 en RAW met qemu-img convert
category: virtualisatie
subcategory: opslag
description: Stappenplan om virtuele schijven tussen hypervisorformaten om te zetten en te controleren.
kind: procedure
platform: Linux, Windows, QEMU
difficulty: gemiddeld
tech: [qemu-img, VMDK, VHDX, QCOW2]
tags: [qemu-img, convert, vmdk, vhdx, qcow2, raw, migratie, schijfformaat]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: QEMU | https://www.qemu.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een migratie van VMware naar Proxmox of Hyper-V moet de virtuele schijf een ander formaat krijgen. `qemu-img` zet de gegevens om zonder de bron te wijzigen.

## Formaten

| Formaat | Gebruikt door | Naam bij `-f` of `-O` |
| --- | --- | --- |
| VMDK | VMware | `vmdk` |
| VHDX | Hyper-V | `vhdx` |
| VHD | Oudere Hyper-V | `vpc` |
| QCOW2 | KVM, Proxmox VE | `qcow2` |
| RAW | Alle hypervisors | `raw` |

## Voorbereiding

1. Zet de VM uit en consolideer of verwijder snapshots. Een schijf met snapshotketen bevat niet het laatste gedeelte van de data in één bestand.
2. Zorg voor voldoende vrije ruimte op de doellocatie.

## Stappen

Bekijk eerst de bron.

```bash safe
qemu-img info bron.vmdk
```

Converteer met voortgang.

```bash change
qemu-img convert -p -f vmdk -O qcow2 bron.vmdk doel.qcow2
```

Andere richtingen werken hetzelfde.

```bash change
qemu-img convert -p -f qcow2 -O vhdx doel.qcow2 doel.vhdx
qemu-img convert -p -f vhdx -O raw doel.vhdx doel.raw
```

Controleer het resultaat.

```bash safe
qemu-img info doel.qcow2
qemu-img check doel.qcow2
```

`qemu-img check` ondersteunt niet elk formaat; bij QCOW2 werkt het wel. Met `qemu-img compare bron.vmdk doel.qcow2` vergelijk je de inhoud van beide schijven.

## Op Proxmox importeren

```bash change admin
qm importdisk <vmid> doel.qcow2 local-lvm
```

Hang de schijf daarna aan de VM en pas de bootvolgorde aan. Op Windows met Hyper-V gebruik je voor VHD en VHDX ook `Convert-VHD`.

## Veelgemaakte fouten

- **Bronformaat niet opgegeven.** Dan raadt `qemu-img` het formaat; bij RAW is dat riskant. Geef altijd `-f` mee.
- **Doel op dezelfde schijf als de bron.** Dat vult de ruimte en maakt een mislukte run lastig te herstellen.

## Controle achteraf

1. `qemu-img info` toont het gewenste formaat en de juiste virtuele grootte.
2. De VM start met de nieuwe schijf; mogelijk moet je drivers voor de nieuwe controller installeren.
3. De bronschijf is ongewijzigd en blijft bewaard tot de nieuwe VM bevestigd goed werkt.

---
id: virtualisatie-kvm-machinetype-q35-i440fx-ovmf
title: KVM- en Proxmox-machinetype: i440fx versus q35 en SeaBIOS versus OVMF
category: virtualisatie
subcategory: kvm-libvirt
description: Legt het verschil uit tussen chipsetmodellen en firmwaretypen voor KVM-VM's.
kind: concept
platform: KVM, libvirt, Proxmox VE
difficulty: gevorderd
tech: [QEMU, q35, i440fx, OVMF, SeaBIOS]
tags: [machinetype, q35, i440fx, ovmf, seabios, uefi, pcie, efidisk]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

QEMU bootst een complete computer na. Het machinetype bepaalt de chipset en de firmware bepaalt hoe de VM opstart. Beide keuzes maak je bij het aanmaken van een VM en zijn achteraf lastig te wisselen.

## Machinetype

| Eigenschap | i440fx | q35 |
| --- | --- | --- |
| Nagebootste chipset | Oude Intel 440FX met PCI | Moderne Intel Q35 met PCI Express |
| Standaard in | Veel oudere VM's | Nieuwere installaties |
| PCIe-passthrough | Mogelijk, maar apparaat staat als PCI | Past beter bij PCIe-apparaten |
| Compatibiliteit | Zeer breed | Breed, voor moderne gasten |

## Firmware

| Firmware | Beschrijving |
| --- | --- |
| SeaBIOS | Klassieke BIOS; start vanaf een MBR-schijf |
| OVMF | UEFI-firmware; nodig voor Secure Boot en GPT-opstart. Windows 11 vraagt UEFI |

OVMF bewaart zijn instellingen in een apart EFI-schijfje (`efidisk0` in Proxmox of een NVRAM-bestand in libvirt).

## Instellen in Proxmox

```bash change admin
qm set <vmid> --machine q35 --bios ovmf --efidisk0 local-lvm:1,efitype=4m
```

Dit werkt voor een nieuwe, nog lege VM. Op een bestaande VM zet je de BIOS niet zomaar om.

## Niet zomaar wisselen

> [!WAARSCHUWING] Een gast die met SeaBIOS en een MBR-schijf is geïnstalleerd, start niet onder OVMF. Zet eerst de schijf om naar GPT en maak een EFI-partitie, of installeer opnieuw. Maak vooraf een back-up of snapshot.

Het wisselen van i440fx naar q35 verandert de PCI-indeling. Windows ziet de netwerkkaart dan als nieuw apparaat, en Linux kan de interfacenaam veranderen (bijvoorbeeld van `ens18` naar `enp6s18`).

## Bekijken

```bash safe
qm config <vmid> | grep -E "machine|bios|efidisk"
virsh dumpxml <vmnaam> | grep -E "machine=|firmware|loader"
```

## Controle achteraf

1. Het gewenste machinetype en de firmware staan in de configuratie.
2. De VM start en toont de firmware (in de console is bij OVMF de UEFI-boot te zien).
3. Netwerk en schijven werken na de eerste start; controleer de interfacenaam in de gast.

---
id: virtualisatie-kvm-cpu-model-host-x86-64-v
title: CPU-model in KVM en Proxmox kiezen: host versus x86-64-v2 en v3 voor live migration
category: virtualisatie
subcategory: kvm-libvirt
description: Bespreekt de afweging tussen maximale prestaties en migratiecompatibiliteit bij het CPU-type.
kind: concept
platform: KVM, libvirt, Proxmox VE
difficulty: gevorderd
tech: [QEMU, KVM, libvirt, Proxmox VE]
tags: [cpu type, host, x86-64-v2, x86-64-v3, live migration, cpu-model, host-passthrough, kvm64]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het CPU-model bepaalt welke processorfuncties de gast ziet. Kies je `host`, dan krijgt de gast alle functies van de fysieke CPU. Kies je een generiek model, dan werkt live migration tussen verschillende CPU-generaties.

## Opties vergeleken

| Optie | Wat de gast ziet | Live migration | Prestaties |
| --- | --- | --- | --- |
| `host` (libvirt: host-passthrough) | Alle functies van de fysieke CPU | Alleen tussen identieke of compatibele CPU's | Het hoogst |
| `x86-64-v2-AES` | Veilige basisset met AES | Breed | Goed |
| `x86-64-v3` | Basisset met onder meer AVX2 | Alleen als alle nodes AVX2 hebben | Hoger voor wiskundige code |
| `kvm64` | Zeer oud generiek model | Zeer breed | Lager; mist moderne instructies |

In libvirt heet het verwante model host-model: dat kopieert het hostmodel zo goed mogelijk en is soepeler dan host-passthrough.

## Afweging

1. Een enkele host zonder migratie: `host`.
2. Cluster met gelijke hardware: `host` kan, maar test de migratie.
3. Cluster met gemengde CPU's: kies het laagste gemeenschappelijke niveau, bijvoorbeeld `x86-64-v2-AES`.
4. Software die AVX2 vereist, zoals sommige databases en AI-bibliotheken, werkt niet op een te laag model.

## Controleren welk niveau je CPU ondersteunt

```bash safe
/lib64/ld-linux-x86-64.so.2 --help | grep supported
grep -o -E 'avx2|avx512f' /proc/cpuinfo | sort -u
```

De eerste regel werkt met een recente glibc en noemt de ondersteunde x86-64-niveaus.

## Instellen

```bash change admin
qm set <vmid> --cpu x86-64-v2-AES
```

De wijziging gaat in na een volledige uitschakeling en start van de VM, niet na een herstart vanuit de gast.

## Veelgemaakte fouten

- **Migratie mislukt met een CPU-fout.** De doelnode mist een functie die de bron-CPU aan de gast toonde. Kies een lager model.
- **Prestaties lager na het wisselen.** Het nieuwe model verbergt functies zoals AVX2; kies v3 als alle nodes dit hebben.

## Controle achteraf

1. `qm config <vmid>` toont het gekozen CPU-model.
2. In de gast toont `lscpu` de verwachte vlaggen.
3. Een testmigratie van de VM naar elke node slaagt.

---
id: virtualisatie-cpu-geheugen-hot-add-hotplug
title: CPU en geheugen hot-add en hotplug in VM's: werking en beperkingen
category: virtualisatie
subcategory: virtuele hardware
description: Beschrijft hoe je resources toevoegt zonder herstart en welke nadelen dat heeft.
kind: reference
platform: VMware vSphere, Proxmox VE, KVM, Hyper-V
difficulty: gevorderd
tech: [Hot-add, Hotplug, NUMA, Proxmox VE]
tags: [hot-add, hotplug, vcpu, geheugen, numa, vmware, proxmox, hyper-v, dynamic memory]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met hot-add voeg je vCPU's of geheugen toe aan een draaiende VM, zonder herstart. Het scheelt onderhoudstijd, maar het moet vooraf zijn ingeschakeld en heeft nadelen.

## Ondersteuning per platform

| Platform | CPU erbij | Geheugen erbij | Opmerking |
| --- | --- | --- | --- |
| VMware vSphere | Ja, met CPU Hot Add | Ja, met Memory Hot Plug | Instelling aanzetten kan alleen bij uitgeschakelde VM |
| Proxmox VE (KVM) | Ja | Ja | Vereist onder meer NUMA |
| Hyper-V | Nee | Ja, bij statisch geheugen op een draaiende VM of via Dynamic Memory | vCPU-aantal wijzigen kan alleen als de VM uit staat |

Verwijderen van CPU of geheugen in de gast werkt niet overal; reken op toevoegen.

## Proxmox instellen

```bash change admin
qm set <vmid> --hotplug disk,network,usb,memory,cpu
qm set <vmid> --numa 1
qm set <vmid> --sockets 1 --cores 8 --vcpus 4
```

`cores` bepaalt het maximum, `vcpus` het aantal dat nu actief is. Verhoog later live met:

```bash change admin
qm set <vmid> --vcpus 6
```

## Linux-gast: geheugen online zetten

Nieuw geheugen kan offline binnenkomen. Controleer en zet het online.

```bash safe
grep -l offline /sys/devices/system/memory/memory*/state
```

Een udev-regel in `/etc/udev/rules.d/99-hotplug.rules` doet dat automatisch.

```text
SUBSYSTEM=="memory", ACTION=="add", ATTR{state}=="offline", ATTR{state}="online"
```

## Nadelen

- **VMware:** CPU Hot Add schakelt vNUMA uit. Grote VM's met veel vCPU's krijgen daardoor een slechtere geheugenplaatsing.
- **Gast-OS en licentie:** niet elke Windows-editie of Linux-kernel ondersteunt het; controleer de documentatie.
- **Sommige toepassingen** lezen het CPU-aantal alleen bij het opstarten, en zien de toevoeging dus niet.

## Controle achteraf

1. De hypervisor toont het nieuwe aantal vCPU's of de nieuwe geheugengrootte.
2. In de gast zie je het met `nproc` en `free -h`, of in Windows via Taakbeheer.
3. De toepassing gebruikt de extra resources; zo niet, herstart de dienst.

---
id: virtualisatie-ksm-transparent-page-sharing
title: Kernel Samepage Merging (KSM) en Transparent Page Sharing: geheugendeduplicatie in hypervisors
category: virtualisatie
subcategory: geheugen
description: Legt uit hoe identieke geheugenpagina's worden gedeeld en welke beveiligingsafweging erbij hoort.
kind: concept
platform: Linux KVM, Proxmox VE, VMware ESXi
difficulty: gevorderd
tech: [KSM, TPS, KVM, ESXi]
tags: [ksm, tps, transparent page sharing, deduplicatie, geheugen, overcommit, ksmtuned, zijkanaal]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Linux KVM | https://www.linux-kvm.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel VM's draaien hetzelfde besturingssysteem, waardoor veel geheugenpagina's identiek zijn. Geheugendeduplicatie bewaart zo'n pagina één keer en laat de VM's hem delen. Dat bespaart RAM, maar kost CPU en brengt een beveiligingsrisico.

## Werking

| | KSM (Linux) | TPS (VMware) |
| --- | --- | --- |
| Wie doet het | Kernel-daemon `ksmd` | De ESXi-hypervisor |
| Welk geheugen | Regio's die QEMU als samenvoegbaar markeert | Pagina's van VM's |
| Gedeeld tussen VM's | Ja, standaard als KSM aanstaat | Standaard niet meer; alleen binnen één VM |

Wijzigt een VM een gedeelde pagina, dan wordt een eigen kopie gemaakt (copy-on-write). Grote pagina's (2 MB) delen pas als de host onder geheugendruk komt en ze opsplitst.

## Beveiliging

Een aanvaller in de ene VM kan aan schrijftijden meten of een bepaalde pagina in een andere VM voorkomt. Daarom heeft VMware het delen tussen VM's standaard uitgezet; met een eigen salt per VM (`sched.mem.pshare.salt` in het VMX-bestand) deel je alleen bij VM's met dezelfde waarde. Gebruik KSM niet op hosts waar niet-vertrouwde tenants draaien.

## KSM bekijken en beheren op Linux

```bash safe
cat /sys/kernel/mm/ksm/run
cat /sys/kernel/mm/ksm/pages_shared
cat /sys/kernel/mm/ksm/pages_sharing
echo $(( $(cat /sys/kernel/mm/ksm/pages_sharing) * 4 / 1024 )) MiB bespaard
```

Aan- of uitzetten (op Proxmox regelt de dienst `ksmtuned` dit automatisch op basis van geheugendruk):

```bash change admin
echo 1 > /sys/kernel/mm/ksm/run
systemctl status ksmtuned
```

Waarde 0 stopt het samenvoegen, 2 stopt en maakt alle gedeelde pagina's weer los. Dat laatste kan veel geheugen tegelijk vragen; doe het niet op een bijna volle host.

## Wanneer gebruiken?

1. Een labomgeving met veel gelijke VM's: ja.
2. Productie met gevoelige gegevens of meerdere klanten: liever niet.
3. Hosts met genoeg RAM: niet nodig; de CPU-kosten wegen dan zwaarder.

## Controle achteraf

1. `pages_sharing` is hoger dan `pages_shared`, dus er wordt echt gedeeld.
2. De berekende besparing komt overeen met je verwachting.
3. De CPU-belasting van `ksmd` blijft laag en de VM's merken geen vertraging.
