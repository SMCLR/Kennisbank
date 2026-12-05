---
id: virtualisatie-vm-tijdsynchronisatie-host-vs-ntp
title: VM-tijdsynchronisatie kiezen tussen host-sync en NTP
category: virtualisatie
subcategory: Beheer
description: Vergelijkt tijdssynchronisatie via de hypervisor-host met directe NTP-synchronisatie in virtuele machines en voorkomt klokdrift.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [VMware ESXi, Hyper-V, Proxmox VE, NTP, Active Directory]
tags: [tijdsynchronisatie, time sync, ntp, chrony, w32time, klokdrift, clock drift, hypervisor, kerberos, vmware tools, hyper-v integration services, domain controller]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [vsphere-concepten-esxi-vcenter, hyperv-vm-aanmaken-powershell, proxmox-ve-basis-qm-pct, virtualisatie-snapshot-keten-consolidatie-problemen]
status: practice
errorcodes: []
source: VMware Timekeeping Best Practices & Microsoft Time Sync | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Virtuele machines delen CPU-tijd op een fysieke host en missen een eigen hardwareklok die altijd exact doorloopt. Hierdoor ontstaat sneller klokdrift, zeker na snapshots, vMotion of hoge CPU-belasting. Dit artikel helpt je kiezen tussen host-tijdsynchronisatie en directe NTP-synchronisatie (of Active Directory-tijd) zodat authenticatie, logging en certificaten betrouwbaar blijven werken.

## Host-sync versus directe NTP-synchronisatie

Het grootste risico in gevirtualiseerde omgevingen is het **tegelijkertijd** actief laten van host-sync en NTP/AD-tijd. Beide bronnen corrigeren de klok dan tegen elkaar in, wat leidt tot verspringende timestamps en mislukte Kerberos-tickets (maximale afwijking is standaard 5 minuten).

| Methode | Bron van de tijd | Geschikt voor | Risico bij foutief gebruik |
| :--- | :--- | :--- | :--- |
| Host-tijdsynchronisatie | Hypervisor-host via VMware Tools, Hyper-V Integration Services of QEMU Guest Agent | Geisoleerde lab-VM's zonder netwerktoegang tot NTP, of eenmalige sync bij opstarten en hervatten | Conflicteert met Active Directory (`NT5DS`) en `chrony`, zeker op Domain Controllers |
| Directe NTP / Chrony | Interne NTP-server (bijv. `10.20.10.5`) of externe pool | Linux-servers, standalone Windows-servers en appliances | Vereist open UDP-poort 123 en een bereikbare betrouwbare tijdbron |
| Active Directory (`NT5DS`) | PDC Emulator-rol in het AD-domein | Alle domain-joined Windows-servers en werkstations | Als de PDC Emulator zelf host-sync gebruikt en de host afwijkt, schuift het hele domein mee |

> [!VERIFIEER] In Hyper-V (Windows Server 2016 en nieuwer) kan de Time Synchronization-integratieservice voor domain-joined VM's vaak aan blijven staan als secundaire bron na een hervatting, mits de PDC Emulator correct op een externe NTP-bron staat ingesteld. Controleer altijd het actuele leveranciersadvies voor jouw hypervisorversie.

### Hyper-V host-sync uitschakelen voor een Domain Controller

```powershell change admin
# Schakel de Hyper-V Time Synchronization-integratieservice uit voor DC-01
Disable-VMIntegrationService -VMName "DC-01" -Name "Time Synchronization"

# Controleer de status van de integratieservices
Get-VMIntegrationService -VMName "DC-01" | Select-Object Name, Enabled, PrimaryStatusDescription
```

### VMware vSphere host-sync uitschakelen via PowerCLI

```powershell change admin
# Periodieke host-sync uitschakelen zodat AD of NTP exclusief de klok beheert
$vm = Get-VM -Name "DC-01"
$spec = New-Object VMware.Vim.VirtualMachineConfigSpec
$spec.Tools = New-Object VMware.Vim.ToolsConfigInfo
$spec.Tools.SyncTimeWithHost = $false
$vm.ExtensionData.ReconfigVM_Task($spec)
```

### Linux-VM instellen op interne NTP-server met chrony

```bash change admin
# Configureer een vaste interne NTP-server in /etc/chrony/chrony.conf
sudo sed -i 's/^pool /# pool /g' /etc/chrony/chrony.conf
echo "server 10.20.10.5 iburst" | sudo tee -a /etc/chrony/chrony.conf
sudo systemctl restart chrony
```

## Voorbeeld

Op een Linux-applicatieserver (`SRV-01.contoso.local`) controleer je na het uitschakelen van host-sync of `chrony` stabiel synchroniseert met de interne tijdsbron `10.20.10.5`.

```text output
$ chronyc tracking
Reference ID    : 0A140A05 (10.20.10.5)
Stratum         : 3
Ref time (UTC)  : Wed Dec 02 10:42:18 2026
System time     : 0.000142819 seconds fast of NTP time
Last offset     : +0.000018410 seconds
RMS offset      : 0.000089124 seconds
Frequency       : 4.112 ppm slow
Update interval : 64.2 seconds
Leap status     : Normal
```

Een `System time`-afwijking onder enkele milliseconden en `Leap status: Normal` bevestigen dat de klok niet meer wordt teruggezet door de hypervisor.

## Veelvoorkomende fouten

- **Twee tijdbronnen tegelijk actief laten**: VMware Tools `SyncTimeWithHost` en `w32time` of `chrony` corrigeren de tijd om de beurt, waardoor logbestanden gaten of dubbele tijden vertonen.
- **ESXi- of Hyper-V-hosts niet aan NTP koppelen**: Zelfs als gast-VM's NTP gebruiken, moeten de hypervisor-hosts zelf ook exact lopen voor clustering, vSAN, certificaatcontrole en storingsanalyse.
- **PDC Emulator op lokale CMOS-klok laten staan**: Zonder expliciete `manualpeerlist` op de PDC Emulator blijft het hele Windows-domein langzaam weglopen.
- **Vergeten van UDP-poort 123 op de firewall**: Een nieuwe VLAN of DMZ-VM krijgt geen tijd binnen waardoor `chrony` op `Stratum 0` of `unsynchronised` blijft hangen.

## Controle achteraf

Controleer zowel op Windows als op Linux welke bron daadwerkelijk leidend is en hoe groot de afwijking is:

```powershell safe
# Windows-VM: controleer actieve tijdbron en laatste synchronisatie
w32tm /query /status
w32tm /query /source
```

```bash safe
# Linux-VM: controleer verbonden NTP-bronnen en offset
chronyc sources -v
timedatectl status
```

---
id: virtualisatie-snapshot-keten-consolidatie-problemen
title: Snapshot-ketens beheren en consolidatieproblemen oplossen
category: virtualisatie
subcategory: Storage & Snapshots
description: Legt uit hoe VM-snapshotketens werken, waarom oude snapshots opslag en prestaties schaden en hoe je consolidatiefouten veilig herstelt.
kind: troubleshooting
platform: VMware vSphere / Hyper-V / Proxmox VE
difficulty: gevorderd
tech: [VMware ESXi, Hyper-V, Proxmox VE, VMDK, VHDX]
tags: [snapshot, checkpoint, snapshot keten, snapshot chain, consolidate, consolidatie, delta disk, avhdx, datastore vol, performance, vmdk, storage]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W1]
related: [vsphere-concepten-esxi-vcenter, esxi-cli-esxcli-vim-cmd, iscsi-nas-san-concepten, virtualisatie-vm-tijdsynchronisatie-host-vs-ntp]
status: practice
errorcodes: []
source: VMware Snapshot Best Practices & Hyper-V Checkpoints | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een VM-snapshot (of checkpoint in Hyper-V) bevriest de oorspronkelijke virtuele schijf als alleen-lezen en schrijft alle nieuwe wijzigingen naar een aparte delta-schijf. Dat is handig vlak voor een risicovolle update, maar een snapshot is **geen back-up**. Wanneer snapshots te lang blijven staan of een back-uptool een snapshot niet netjes verwijdert, groeit de keten dicht en ontstaan consolidatiefouten of volle datastores.

## Hoe een snapshot-keten werkt en wat er misgaat

Elke nieuwe snapshot legt een extra delta-bestand (`-000001.vmdk` in ESXi of `.avhdx` in Hyper-V) bovenop de vorige laag. Bij elke leesactie moet de hypervisor meerdere schijfbestanden raadplegen, en bij het verwijderen (consolideren) moeten alle wijzigingen blok voor blok worden teruggeschreven in de bovenliggende schijf.

| Hypervisor | Basisbestand | Delta-bestand | Risico bij lange keten |
| :--- | :--- | :--- | :--- |
| VMware ESXi | `SRV-01.vmdk` | `SRV-01-000001-delta.vmdk` of `-sesparse.vmdk` | Hoge I/O-latency, waarschuwing `Virtual machine disks consolidation is needed` |
| Hyper-V | `SRV-01.vhdx` | `SRV-01_GUID.avhdx` | Mislukte achtergrond-merge, grote groei op CSV-volume |
| Proxmox VE | `vm-101-disk-0.qcow2` | Interne QCOW2-snapshot of ZFS/LVM-thin snapshot | Hoge write-amplification en vollopende thin pool |

> [!VERIFIEER] De maximale ketendiepte en het standaard delta-formaat (`vmfsSparse` versus `seSparse` op VMFS6) verschillen per vSphere- en Hyper-V-versie. Controleer voor een consolidatie altijd de vrije ruimte op de datastore of het CSV-volume.

### Snapshot-keten en locks controleren op ESXi

```bash safe
# Zoek alle delta- en snapshotbestanden in de VM-map op de datastore
ls -lh /vmfs/volumes/DS-PROD-01/SRV-01/

# Controleer de actuele snapshot-status via vim-cmd
vim-cmd vmsvc/getallvms | grep -i SRV-01
vim-cmd vmsvc/snapshot.get 14
```

### Consolidatie starten op ESXi en Hyper-V

```bash change admin
# Start schijfconsolidatie op ESXi voor VM-ID 14 (voorkeur: eerst buiten piekuren)
vim-cmd vmsvc/get.summary 14 | grep consolidationNeeded
vim-cmd vmsvc/snapshot.consolidate 14
```

```powershell change admin
# Controleer verborgen checkpoints op Hyper-V en verwijder ze netjes
Get-VMSnapshot -VMName "SRV-01" | Select-Object Name, SnapshotType, CreationTime
Get-VMSnapshot -VMName "SRV-01" | Remove-VMSnapshot
```

## Voorbeeld

Na een afgebroken back-up meldt vCenter dat consolidatie nodig is op `SRV-01`. Op de ESXi-host blijkt een wees-snapshot van 84 GB aanwezig terwijl de datastore nog 140 GB vrij heeft.

```text output
$ ls -lh /vmfs/volumes/DS-PROD-01/SRV-01/*.vmdk
-rw------- 1 root root 120.0G Nov 10 08:15 SRV-01-flat.vmdk
-rw------- 1 root root  84.2G Dec 02 11:05 SRV-01-000001-sesparse.vmdk
-rw------- 1 root root   542B Dec 02 02:10 SRV-01-000001.vmdk
-rw------- 1 root root   518B Nov 10 08:15 SRV-01.vmdk

$ vim-cmd vmsvc/get.summary 14 | grep consolidationNeeded
   consolidationNeeded = true,
```

Na het vrijgeven van het lock op de back-upproxy en het uitvoeren van `vim-cmd vmsvc/snapshot.consolidate 14` wordt de delta-schijf samengevoegd zonder de VM te herstarten.

## Veelvoorkomende fouten

- **Delta-bestanden handmatig weggooien via `rm`**: Hiermee vernietig je direct alle recente wijzigingen en start de VM niet meer op. Consolideer altijd via de hypervisor.
- **Consolideren op een bijna volle datastore**: Tijdens het samenvoegen heeft de hypervisor tijdelijk extra schijfruimte nodig voor nieuwe schrijfacties (helper-snapshot). Houd minimaal 15-20% vrije ruimte aan.
- **Back-upproxy vergeten bij lock-fouten**: Als een back-upappliance via HotAdd de VMDK nog gekoppeld heeft, faalt consolidatie met een file-lock melding. Ontkoppel de schijf eerst netjes van de proxy (zonder deze te verwijderen van disk).
- **Snapshots wekenlang laten staan voor patches**: Verwijder snapshots standaard binnen 24 tot 72 uur nadat een wijziging is goedgekeurd.

## Controle achteraf

Verifieer dat er geen delta-bestanden of openstaande checkpoints meer aanwezig zijn en dat de VM direct op de basisschijf werkt:

```bash safe
# Controleer dat alleen de basisschijf overblijft en consolidatie op false staat
ls -lh /vmfs/volumes/DS-PROD-01/SRV-01/*.vmdk
vim-cmd vmsvc/get.summary 14 | grep consolidationNeeded
```

```powershell safe
# Hyper-V: verifieer dat de VM aan de .vhdx hangt en niet aan een .avhdx
Get-VMHardDiskDrive -VMName "SRV-01" | Select-Object ControllerType, Path
```

---
id: virtualisatie-vlan-tagging-vst-est-vgt-verschil
title: VLAN-tagging in virtualisatie VST, EST en VGT vergeleken
category: virtualisatie
subcategory: Netwerken
description: Verklaart het verschil tussen External Switch Tagging (EST), Virtual Switch Tagging (VST) en Virtual Guest Tagging (VGT) op hypervisors.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [VMware vSphere, Hyper-V, Proxmox VE, IEEE 802.1Q, VLAN]
tags: [vlan, tagging, vst, est, vgt, 802.1q, trunk, access port, vswitch, portgroup, hyper-v switch, proxmox bridge]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [vsphere-netwerk-vswitch-portgroup, hyperv-virtual-switches, proxmox-storage-netwerk-cluster, kvm-libvirt-virsh-basis]
status: general
errorcodes: []
source: VMware VLAN Configuration Best Practices & IEEE 802.1Q | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een gevirtualiseerde omgeving delen tientallen VM's vaak een paar fysieke netwerkkaarten (uplinks) op de host. Met IEEE 802.1Q VLAN-tagging scheid je netwerkverkeer zoals Management, Productie en DMZ over dezelfde kabels. Dit referentieartikel legt de drie tagging-modi (`EST`, `VST` en `VGT`) naast elkaar zodat je op fysieke switches, virtuele switches en gast-OS'en de juiste instellingen kiest.

## Vergelijking tussen EST, VST en VGT

Het verschil tussen de drie modi draait om een simpele vraag: **welke laag plaatst en verwijdert de 802.1Q VLAN-tag?**

| Modus | Voluit | Wie tagt en untagt | Fysieke switchpoort | Virtuele switch / portgroup | Typisch gebruik |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **EST** | External Switch Tagging | Fysieke switch | Access-poort (untagged) in 1 VLAN | VLAN ID `0` (geen tag) | Eenvoudige opstelling met losse NIC per netwerk |
| **VST** | Virtual Switch Tagging | Hypervisor (vSwitch / bridge) | Trunk-poort met toegestane VLAN's | Specifiek VLAN ID (`1-4094`, bijv. `20`) | Standaard in bijna elke productieomgeving |
| **VGT** | Virtual Guest Tagging | Gast-OS in de VM zelf | Trunk-poort met toegestane VLAN's | Trunk / VLAN `4095` (ESXi) of Trunk-mode (Hyper-V) | Virtuele firewalls, routers, IDS/IPS of container-nodes |

> [!VERIFIEER] In VMware ESXi betekent VLAN ID `4095` op een standaard portgroup dat alle tags worden doorgelaten (VGT), terwijl je op een Distributed Switch een expliciet VLAN-bereik opgeeft. In Hyper-V en Proxmox VE stel je trunk-VLAN's per virtuele netwerkadapter of VLAN-aware bridge in.

### VST en VGT instellen in PowerShell (Hyper-V)

```powershell change admin
# VST: VM SRV-01 krijgt toegang tot VLAN 20, het gast-OS ziet untagged verkeer
Set-VMNetworkAdapterVlan -VMName "SRV-01" -Access -VlanId 20

# VGT: Virtuele firewall FW-01 ontvangt getagd verkeer voor VLAN 10, 20 en 30
Set-VMNetworkAdapterVlan -VMName "FW-01" -Trunk -AllowedVlanIdList "10,20,30" -NativeVlanId 1
```

### VST en VGT instellen op ESXi via esxcli

```bash change admin
# VST: koppel portgroup PG-PROD-VLAN20 op vSwitch0 aan VLAN 20
esxcli network vswitch standard portgroup set -p "PG-PROD-VLAN20" -v 20

# VGT: laat alle 802.1Q VLAN-tags door naar de virtuele firewall op PG-TRUNK
esxcli network vswitch standard portgroup set -p "PG-TRUNK" -v 4095
```

### VLAN-aware bridge voor VST/VGT in Proxmox VE

```text safe
# Fragment uit /etc/network/interfaces op een Proxmox VE-host
auto vmbr0
iface vmbr0 inet manual
    bridge-ports eno1
    bridge-stp off
    bridge-fd 0
    bridge-vlan-aware yes
    bridge-vids 2-4094
```

## Voorbeeld

Na het inrichten van een standaard VST-portgroup voor `SRV-01` (VLAN 20) en een VGT-trunk voor `FW-01` (VLAN 4095) controleer je de tabel op de ESXi-host.

```text output
$ esxcli network vswitch standard portgroup list
Name                Virtual Switch  Active Clients  VLAN ID
------------------  --------------  --------------  -------
Management Network  vSwitch0                     1       10
PG-PROD-VLAN20      vSwitch0                     4       20
PG-DMZ-VLAN30       vSwitch0                     2       30
PG-TRUNK            vSwitch0                     1     4095
```

De fysieke switchpoort waarop de uplink van `vSwitch0` zit aangesloten, is hierbij een 802.1Q-trunk waarop VLAN 10, 20 en 30 zijn toegestaan.

## Veelvoorkomende fouten

- **Dubbel taggen (VST combineren met tags in het gast-OS)**: Als de portgroup al op VLAN 20 staat en je configureert in Linux ook nog `eth0.20`, worden pakketten gedropt omdat de switch geen dubbele tag (QinQ) verwacht.
- **Native VLAN mismatch op de fysieke trunk**: Als de fysieke switch VLAN 10 untagged als native VLAN verstuurt terwijl de portgroup op de hypervisor VLAN 10 verwacht als getagd, verlies je beheertoegang.
- **VLAN vergeten toe te staan op de fysieke switchpoort**: De portgroup op de hypervisor klopt, maar `switchport trunk allowed vlan` op de top-of-rack switch blokkeert het nieuwe VLAN stilzwijgend.
- **Bridge niet VLAN-aware maken in Proxmox VE**: Zonder `bridge-vlan-aware yes` op `vmbr0` werken VLAN-tags per VM-NIC niet zoals verwacht.

## Controle achteraf

Controleer de toegewezen VLAN-configuratie op de hypervisor en test vervolgens bereikbaarheid naar de default gateway van het betreffende VLAN (bijv. `10.20.20.1`):

```powershell safe
# Hyper-V: controleer VLAN-modus en toegestane VLAN-ID's per VM
Get-VMNetworkAdapterVlan -VMName "SRV-01","FW-01"
```

```bash safe
# ESXi: verifieer portgroups en fysieke uplink-koppeling
esxcli network vswitch standard list
```

---
id: virtualisatie-nested-virtualisatie-labomgeving-opzetten
title: Nested virtualisatie inschakelen voor een labomgeving
category: virtualisatie
subcategory: Hypervisors & Labs
description: Laat stap voor stap zien hoe je hardware-virtualisatie doorgeeft aan een gast-VM voor het bouwen van een test- of oefenlab.
kind: procedure
platform: Windows Server / Linux / VMware vSphere
difficulty: gemiddeld
tech: [Hyper-V, VMware ESXi, Proxmox VE, KVM, Intel VT-x / AMD-V]
tags: [nested virtualisatie, nested virtualization, vt-x, amd-v, labomgeving, hyper-v, proxmox, esxi, mac address spoofing, promiscuous mode, testlab]
wp: [B1-K1-W2, B1-K1-W3, P2-K1-W1]
related: [hyperv-vm-aanmaken-powershell, hyperv-virtual-switches, proxmox-ve-basis-qm-pct, kvm-libvirt-virsh-basis]
status: practice
errorcodes: []
source: Microsoft Nested Virtualization & Proxmox Nested Documentation | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met nested virtualisatie draai je een hypervisor (zoals Hyper-V, Proxmox VE of ESXi) **in** een virtuele machine, zodat die gast-hypervisor zelf weer VM's (L2-VM's) kan starten. Dit is ideaal voor een MBO- of bedrijfs-labomgeving waarin je clustering, migraties of netwerksegmentatie wilt testen op een enkele fysieke server of krachtige werkstation-pc.

## Voorwaarden en verschillen per platform

Standaard verbergt een L0-hypervisor de CPU-virtualisatie-extensies (`Intel VT-x` of `AMD-V`) voor gast-VM's. Daarnaast blokkeren virtuele switches standaard netwerkverkeer van onbekende MAC-adressen afkomstig van L2-VM's.

| L0-hypervisor | CPU-extensies doorgeven | Netwerkinstelling voor L2-VM's | Aandachtspunt |
| :--- | :--- | :--- | :--- |
| Hyper-V | `Set-VMProcessor -ExposeVirtualizationExtensions $true` | `MacAddressSpoofing On` op de virtuele NIC | Schakel Dynamic Memory uit op de L1-VM |
| VMware ESXi | `Expose hardware assisted virtualization to the guest OS` | Promiscuous Mode + Forged Transmits op `Accept` | Alleen gebruiken op een aparte lab-portgroup |
| Proxmox VE / KVM | CPU-type instellen op `host` en nested kernel-module aan | Linux bridge of Open vSwitch ondersteunt L2-MAC's | Apart inschakelen voor `kvm_intel` of `kvm_amd` |

> [!VERIFIEER] AMD-ondersteuning voor nested Hyper-V vereist minimaal Windows Server 2022 of Windows 11 met een compatibele AMD EPYC/Ryzen-processor. Controleer bij ESXi en Proxmox altijd of BIOS-opties `Intel VT-x` / `SVM Mode` op de fysieke host actief staan.

### Stap 1: Nested virtualisatie inschakelen op Hyper-V (L0)

```powershell change admin
# Stop de L1-labhost LAB-HV01 voordat je CPU-eigenschappen wijzigt
Stop-VM -Name "LAB-HV01" -Force

# Geef VT-x / AMD-V door, zet Dynamic Memory uit en sta MAC-spoofing toe
Set-VMProcessor -VMName "LAB-HV01" -ExposeVirtualizationExtensions $true
Set-VMMemory -VMName "LAB-HV01" -DynamicMemoryEnabled $false -StartupBytes 16GB
Get-VMNetworkAdapter -VMName "LAB-HV01" | Set-VMNetworkAdapter -MacAddressSpoofing On

Start-VM -Name "LAB-HV01"
```

### Stap 2: Nested virtualisatie inschakelen op Proxmox VE / KVM (L0)

```bash change admin
# Voor Intel-CPU: activeer nested KVM blijvend en herlaad de module (zonder draaiende VM's)
echo "options kvm-intel nested=Y" | sudo tee /etc/modprobe.d/kvm-intel.conf
sudo modprobe -r kvm_intel
sudo modprobe kvm_intel

# Stel het CPU-type van L1-VM 105 in op host zodat vmx/svm zichtbaar is in de gast
sudo qm set 105 --cpu host
```

## Voorbeeld

Na het herstarten van de L1-VM `LAB-PVE01` op een Proxmox-host controleer je of de kernelmodule op L0 nested toestaat en of de L1-VM de virtualisatievlag (`vmx` of `svm`) daadwerkelijk ziet.

```text output
# Op de fysieke L0-host (Intel)
$ cat /sys/module/kvm_intel/parameters/nested
Y

# Binnen de L1-VM LAB-PVE01 (10.20.10.50)
$ egrep -c '(vmx|svm)' /proc/cpuinfo
8
$ ls -l /dev/kvm
crw-rw---- 1 root kvm 10, 232 Dec 02 11:18 /dev/kvm
```

Omdat `/dev/kvm` aanwezig is en 8 virtuele cores de `vmx`-vlag tonen, kunnen L2-VM's nu met hardwareversnelling starten.

## Veelvoorkomende fouten

- **MAC Address Spoofing of Forged Transmits vergeten**: De L1-hypervisor heeft wel netwerk, maar elke L2-VM daarbinnen krijgt geen DHCP-adres en kan de gateway niet pingen.
- **Dynamic Memory aan laten staan in Hyper-V**: Als het geheugen van een L1-hypervisor krimpt of groeit terwijl er L2-VM's draaien, ontstaan instabiliteit en opstartfouten.
- **Standaard CPU-model `kvm64` gebruiken in Proxmox**: Met `kvm64` worden virtualisatie-instructies niet doorgegeven; zet het CPU-type expliciet op `host`.
- **Promiscuous Mode aanzetten op een productienetwerk**: Beperk `Accept` voor Promiscuous Mode en Forged Transmits altijd tot een geisoleerde lab-portgroup om onnodig verkeer en veiligheidsrisico's te voorkomen.

## Controle achteraf

Controleer op de L0-host de ingestelde eigenschappen en verifieer binnen de L1-VM dat de hypervisor-rol zonder foutmelding start:

```powershell safe
# Controleer op Hyper-V (L0) of virtualisatie-extensies en MAC-spoofing actief zijn
Get-VMProcessor -VMName "LAB-HV01" | Select-Object VMName, ExposeVirtualizationExtensions
Get-VMNetworkAdapter -VMName "LAB-HV01" | Select-Object VMName, MacAddressSpoofing
```

```bash safe
# Controleer binnen een Linux/Proxmox L1-VM of hardware-virtualisatie werkt
lscpu | grep -i virtualization
```

---
id: virtualisatie-ovf-ova-importeren-exporteren-valkuilen
title: OVF- en OVA-templates importeren en exporteren zonder fouten
category: virtualisatie
subcategory: Migratie & Packaging
description: Beschrijft het verschil tussen OVF en OVA, veilige export- en importstappen en oplossingen voor veelvoorkomende checksum- en hardwarefouten.
kind: procedure
platform: VMware vSphere / Proxmox VE / VirtualBox
difficulty: gemiddeld
tech: [OVF, OVA, VMware OVF Tool, Proxmox VE, QEMU]
tags: [ovf, ova, ovftool, importeren, exporteren, appliance, template, manifest, sha256, vmdk, qm importovf, migratie]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W3]
related: [vsphere-concepten-esxi-vcenter, proxmox-ve-basis-qm-pct, kvm-libvirt-virsh-basis, virtualisatie-snapshot-keten-consolidatie-problemen]
status: practice
errorcodes: []
source: DMTF Open Virtualization Format & Proxmox qm importovf | https://www.dmtf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het Open Virtualization Format (`OVF` en `OVA`) is de standaardmanier om kant-en-klare appliances en VM-templates uit te wisselen tussen hypervisors of vestigingen. In de praktijk lopen imports regelmatig vast op verouderde SHA1-manifesten, aangekoppelde ISO-bestanden of afwijkende virtuele hardwareversies. Deze procedure laat zien hoe je schoon exporteert, importeert en foutmeldingen snel oplost.

## Verschil tussen OVF en OVA en belangrijkste onderdelen

Een OVF-pakket bestaat uit meerdere losse bestanden in een map, terwijl een OVA precies dezelfde bestanden inpakt in een enkel `.tar`-archief voor makkelijker transport.

| Bestandsdeel | Extensie | Functie | Bekende valkuil |
| :--- | :--- | :--- | :--- |
| Descriptor | `.ovf` | XML-bestand met CPU, RAM, schijven en NIC-configuratie | Te nieuwe hardwareversie (`vmx-21`) weigert op oudere ESXi-host |
| Virtuele schijf | `.vmdk` | Gecomprimeerde `streamOptimized` schijfdata | Niet direct bruikbaar zonder conversie op sommige hypervisors |
| Manifest | `.mf` | Bevat `SHA256` (of `SHA1`) hashes van elk bestand | Bewerken van `.ovf` maakt het manifest ongeldig |
| Certificaat | `.cert` | Optionele digitale handtekening van de leverancier | Verlopen certificaat geeft waarschuwing tijdens import |
| Enkel archief | `.ova` | Ongecomprimeerde TAR-bundel van bovenstaande bestanden | Uitpakken vereist tijdelijk extra schijfruimte |

> [!VERIFIEER] Nieuwere versies van vSphere en OVF Tool weigeren soms oudere `SHA1`-manifesten of vereisen een bijgewerkte versie van `ovftool`. Controleer bij leveranciersappliances altijd of er een actuele SHA256-OVA beschikbaar is.

### Stap 1: Schoon exporteren en importeren met VMware OVF Tool

```bash change admin
# Verwijder eerst ISO-koppelingen en snapshots op SRV-01, exporteer daarna naar OVA
ovftool --shaAlgorithm=SHA256 \
  "vi://admin@vcenter.contoso.local/DC01/vm/Productie/SRV-01" \
  "/srv/exports/SRV-01.ova"

# Importeer de OVA naar een andere ESXi-host met thin provisioning en netwerkmapping
ovftool --diskMode=thin --network="PG-PROD-VLAN20" --datastore="DS-PROD-01" \
  --name="SRV-01-NEW" "/srv/exports/SRV-01.ova" \
  "vi://admin@vcenter.contoso.local/DC01/host/esxi-02.contoso.local"
```

### Stap 2: Een OVA uitpakken en importeren in Proxmox VE

```bash change admin
# Pak het OVA-archief uit in een tijdelijke werkmap met voldoende schijfruimte
mkdir -p /tmp/import-srv01
tar -xvf /srv/exports/SRV-01.ova -C /tmp/import-srv01

# Importeer het OVF-bestand als nieuwe VM 210 op storage local-lvm
qm importovf 210 /tmp/import-srv01/SRV-01.ovf local-lvm --format qcow2
```

## Voorbeeld

Bij een export met `ovftool` op een beheerserver (`MGMT-01.contoso.local`) zie je na het loskoppelen van de CD/DVD-drive een nette voltooiing met voortgang en SHA256-verificatie.

```text output
$ ovftool --shaAlgorithm=SHA256 vi://admin@vcenter.contoso.local/DC01/vm/Productie/SRV-01 /srv/exports/SRV-01.ova
Opening VI source: vi://admin@vcenter.contoso.local:443/DC01/vm/Productie/SRV-01
Opening OVA target: /srv/exports/SRV-01.ova
Writing OVA package: /srv/exports/SRV-01.ova
Transfer Completed
Completed successfully
```

Wanneer je de `.ovf` toch moet aanpassen (bijvoorbeeld om een CD-ROM-verwijzing weg te halen), bereken je daarna de SHA256-hash opnieuw in het `.mf`-bestand voordat je opnieuw importeert.

## Veelvoorkomende fouten

- **ISO-image aangekoppeld laten bij export**: De `.ovf` verwijst naar een lokale datastore-ISO die op de doelomgeving niet bestaat, waardoor de import afbreekt met `Device 'CD/DVD drive 1' cannot be backed by...`.
- **Handmatig de `.ovf` bewerken zonder het `.mf`-bestand bij te werken**: De import faalt direct met een checksum- of manifestfout (`Invalid manifest`). Werk de SHA256-regel bij met `sha256sum` of verwijder `.mf` en `.cert` bij eigen interne templates.
- **Netwerkkaart en storage-controller niet controleren na cross-hypervisor import**: Na `qm importovf` in Proxmox mist de VM vaak een netwerkadapter en moet je zelf een `VirtIO`- of `E1000`-NIC toevoegen en de opstartvolgorde instellen.
- **VM exporteren terwijl deze aanstaat of snapshots heeft**: Een draaiende VM kan niet consistent worden geexporteerd en openstaande snapshots maken het pakket onnodig groot of veroorzaken exportfouten.

## Controle achteraf

Verifieer de integriteit van het archief voor distributie en controleer na import de schijf-, netwerk- en opstartinstellingen van de nieuwe VM:

```bash safe
# Controleer de SHA256-checksums uit het manifestbestand (na uitpakken)
sha256sum SRV-01.ovf SRV-01-disk1.vmdk
cat SRV-01.mf

# Proxmox VE: controleer de aangemaakte VM-configuratie voor de eerste start
qm config 210
```
