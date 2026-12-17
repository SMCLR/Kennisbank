---
id: virt-hw-vtx-amdv-slat-ept-concept
title: Hardware-virtualisatie uitgelegd: Intel VT-x, AMD-V, SLAT (EPT/RVI) en IOMMU (VT-d/AMD-Vi)
category: virtualisatie
subcategory: Hardware-virtualisatie
description: Uitleg over CPU- en chipset-extensies voor hardware-virtualisatie, waaronder Intel VT-x, AMD-V, SLAT en IOMMU, en hoe je ze op hypervisors controleert.
kind: concept
platform: Linux / KVM, VMware vSphere 8, Windows Server / Hyper-V
difficulty: gemiddeld
tech: [KVM, VMware vSphere, Hyper-V, Linux]
tags: [vt-x, amd-v, slat, ept, rvi, iommu, vt-d, amd-vi, hardware-virtualisatie, bios]
wp: [B1-K2-W1, P2-K1-W1]
related: [virtualisatie-numa-cpu-ready-overcommit-uitleg, virtualisatie-gpu-passthrough-vgpu-concept, virt-hw-sr-iov-vf-pf-netwerkkaarten, virt-hw-cpu-mitigaties-spectre-meltdown-impact]
status: practice
errorcodes: []
source: Intel 64 and IA-32 Architectures Software Developer Manual | https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen welke hardware-extensies in moderne x86-64-processors en chipsets nodig zijn om Type-1 en Type-2 hypervisors efficiënt en veilig te draaien. Met deze kennis beoordeel je serverhardware vóór aanschaf, stel je BIOS/UEFI-opties correct in en herken je ontbrekende CPU-vlaggen bij virtualisatiefouten.

## Architectuur en kernbegrippen

Zonder hardware-ondersteuning moet een hypervisor geprivilegieerde CPU-instructies van gast-besturingssystemen via trage softwarematige *binary translation* onderscheppen. Hardware-virtualisatie voegt extra uitvoeringsmodi toe (zoals VMX Root voor de hypervisor en VMX Non-Root voor VM's) waardoor gast-OS'en direct op de fysieke CPU draaien en alleen bij gevoelige operaties een *VM-Exit* naar de hypervisor veroorzaken.

Naast CPU-virtualisatie versnelt *Second Level Address Translation* (SLAT) de vertaling van gast-fysiek geheugen naar host-fysiek geheugen rechtstreeks in de MMU, waardoor dure softwarematige *shadow page tables* vervallen. Voor directe PCIe-toewijzing (zoals GPU passthrough en SR-IOV) zorgt de IOMMU voor DMA-remapping en geheugenisolatie, zodat een VM met directe hardwaretoegang nooit het geheugen van de host of andere VM's kan overschrijven.

| Functielaag | Intel-benaming | AMD-benaming | Technische rol op de hypervisor |
| --- | --- | --- | --- |
| CPU-virtualisatie | `VT-x` (`vmx`) | `AMD-V` (`svm`) | Scheidt hypervisor- en gastuitvoering zonder software-emulatie |
| Geheugenvertaling (SLAT) | `EPT` (*Extended Page Tables*) | `RVI` / `NPT` (*Nested Page Tables*) | Hardwarematige 2-laags adresvertaling, verlaagt CPU- en RAM-overhead |
| I/O-virtualisatie (IOMMU) | `VT-d` | `AMD-Vi` | DMA-remapping en interrupt-isolatie voor PCIe passthrough en SR-IOV |
| APIC-virtualisatie | `APICv` | `AVIC` | Verwerkt virtuele interrupts in hardware en vermindert VM-Exits |

## Configuratie en commando's

Controleer op een Linux/KVM- of Proxmox VE-host of CPU-virtualisatie, SLAT en IOMMU actief zijn in zowel de processor als de kernel:

```bash safe
lscpu | grep -E 'Model name|Virtualization|Flags'
grep -m 1 -oE 'vmx|svm|ept|npt' /proc/cpuinfo
cat /sys/module/kvm_intel/parameters/ept 2>/dev/null || cat /sys/module/kvm_amd/parameters/npt 2>/dev/null
dmesg | grep -iE 'DMAR: IOMMU enabled|AMD-Vi: Interrupt remapping enabled'
```

Op een Windows Server Hyper-V-host controleer je de firmware- en SLAT-ondersteuning via PowerShell:

```powershell safe
Get-CimInstance -ClassName Win32_Processor |
    Select-Object Name, VirtualizationFirmwareEnabled, SecondLevelAddressTranslationExtensions
```

Op VMware ESXi toon je de CPU-virtualisatiestatus via de ESXi-shell:

```bash safe
esxcli hardware cpu global get
```

Om IOMMU in Linux/Proxmox VE via GRUB in te schakelen (bijvoorbeeld voor PCIe passthrough op een Intel-host), voeg je `intel_iommu=on iommu=pt` toe aan `GRUB_CMDLINE_LINUX_DEFAULT` in `/etc/default/grub` en werk je de bootloader bij:

```bash change admin
update-grub
```

## Voorbeeld

Uitvoer van `lscpu` en de kernelparameter-controle op een Intel Xeon-host onder Proxmox VE 8:

```text output
Model name:                           Intel(R) Xeon(R) Gold 6338 CPU @ 2.00GHz
Virtualization:                       VT-x
vmx
ept
Y
[    0.412891] DMAR: IOMMU enabled
```

## Veelvoorkomende fouten

- **VT-x of AMD-V staat uit in het BIOS/UEFI**: Veel servers leveren virtualisatie standaard uitgeschakeld. De hypervisor start geen 64-bits VM's of meldt `KVM: disabled by BIOS`. Schakel *Intel Virtualization Technology* of *SVM Mode* in en voer een volledige *cold boot* (stroom kort eraf) uit.
- **IOMMU vergeten aan te zetten naast VT-x**: Zonder `VT-d` of `AMD-Vi` in het BIOS én kernelparameter `intel_iommu=on` (bij Intel; AMD activeert meestal automatisch) mislukt PCIe passthrough of SR-IOV met `No IOMMU detected`.
- **Nested virtualization niet geactiveerd in testlabs**: Als je een hypervisor binnen een VM draait, moet de buitenste hypervisor de `vmx`- of `svm`-vlag doorgeven (`cpu: host` in Proxmox of *Expose hardware assisted virtualization* in vSphere).

## Controle achteraf

- Controleer op Linux/KVM of `/dev/kvm` bestaat en `lsmod | grep kvm` de juiste module (`kvm_intel` of `kvm_amd`) toont.
- Controleer op Hyper-V of `systeminfo` onder *Hyper-V Requirements* meldt dat een hypervisor is gedetecteerd.
- Verifieer na het inschakelen van IOMMU of `/sys/kernel/iommu_groups/` gevulde groepen bevat.

---
id: virt-hw-sr-iov-vf-pf-netwerkkaarten
title: SR-IOV (Physical Functions en Virtual Functions) configureren voor maximale VM-netwerkdoorvoer
category: virtualisatie
subcategory: Hardware-virtualisatie
description: Stappenplan om Single Root I/O Virtualization (SR-IOV) met Physical Functions en Virtual Functions in te richten op Linux/KVM en Proxmox VE voor lage netwerklatency.
kind: procedure
platform: Linux / KVM, Proxmox VE 8, VMware vSphere 8
difficulty: gevorderd
tech: [SR-IOV, KVM, Proxmox VE, Linux]
tags: [sr-iov, vf, pf, pcie, netwerkkaart, iommu, doorvoer, latency, proxmox, kvm]
wp: [P2-K1-W1, P2-K1-W2]
related: [hyperv-sriov-concept, virt-hw-vtx-amdv-slat-ept-concept, virt-hw-nic-offloading-tso-lro-virtio, virtualisatie-gpu-passthrough-vgpu-concept]
status: practice
errorcodes: []
source: Linux Kernel PCI SR-IOV Documentation | https://docs.kernel.org/PCI/pci-iov-howto.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

SR-IOV configureren op een fysieke netwerkkaart (NIC) zodat kritieke VM's via eigen *Virtual Functions* (VF's) rechtstreeks met de NIC communiceren. Dit omzeilt de softwarematige virtual switch (zoals `vmbr0` of vSwitch), verlaagt het CPU-verbruik op de host aanzienlijk en biedt bijna bare-metal doorvoer en microseconde-latency voor firewalls, storage-nodes of NFV-workloads.

## Architectuur en kernbegrippen

Bij SR-IOV presenteert één fysieke PCIe-netwerkkaart zichzelf als één of meer volledige *Physical Functions* (PF's) en een instelbaar aantal lichtgewicht *Virtual Functions* (VF's). De hypervisor behoudt de controle over de PF (inclusief VLAN-tagging, MAC-adres en *spoof checking*), terwijl elke VF via IOMMU rechtstreeks als PCIe-apparaat aan een VM wordt toegewezen.

| Begrip | Rol | Beheerder | Beperking / aandachtspunt |
| --- | --- | --- | --- |
| `PF` (*Physical Function*) | Volledige PCIe-functie van de fysieke NIC-poort | Hypervisor-host | Beheert VF-aanmaak, VLAN's, rate-limiting en linkstatus |
| `VF` (*Virtual Function*) | Gescheiden PCIe-netwerkfunctie voor één VM | Gast-OS (via VF-driver) | Geen live-migratie zonder extra failover-bonding of vSphere-ondersteuning |
| `IOMMU` (`VT-d` / `AMD-Vi`) | Isoleert DMA-verkeer per VF in het hostgeheugen | BIOS + hypervisor-kernel | Verplicht ingeschakeld vóór het aanmaken van VF's |
| `Spoof Checking` | Voorkomt dat een VM pakketten met vreemd MAC stuurt | Host via `ip link set` | Zet uit als de VM zelf een router of bridge met meerdere MAC's draait |

## Stappenplan

Controleer eerst of de fysieke NIC SR-IOV ondersteunt en hoeveel VF's maximaal beschikbaar zijn op de interface (hier `ens1f0`):

```bash safe
lspci -nn | grep -i ethernet
cat /sys/class/net/ens1f0/device/sriov_totalvfs
cat /sys/class/net/ens1f0/device/sriov_numvfs
```

Activeer 8 Virtual Functions op `ens1f0` en wijs aan VF 0 een vast MAC-adres, VLAN 20 en anti-spoofing toe:

```bash change admin
echo 8 > /sys/class/net/ens1f0/device/sriov_numvfs
ip link set ens1f0 vf 0 mac 52:54:00:12:34:01 vlan 20 spoofchk on
```

Zoek het PCI-adres van de nieuwe VF's op en koppel VF 0 op een Proxmox VE-host aan VM 101:

```bash safe
lspci -nn | grep -i "Virtual Function"
```

```bash change admin
qm set 101 --hostpci0 0000:3b:02.0
```

Om de VF-configuratie na een herstart automatisch te herstellen, leg je een `udev`-regel vast in `/etc/udev/rules.d/70-sriov.rules`:

```ini
ACTION=="add", SUBSYSTEM=="net", KERNEL=="ens1f0", ATTR{device/sriov_numvfs}="8"
```

## Voorbeeld

Uitvoer van `ip link show ens1f0` na het aanmaken en configureren van VF 0 op een 25 GbE Intel E810-netwerkkaart:

```text output
4: ens1f0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc mq state UP mode DEFAULT group default qlen 1000
    link/ether b4:96:91:aa:10:00 brd ff:ff:ff:ff:ff:ff
    vf 0     link/ether 52:54:00:12:34:01 brd ff:ff:ff:ff:ff:ff, vlan 20, spoof checking on, link-state auto, trust off
    vf 1     link/ether 00:00:00:00:00:00 brd ff:ff:ff:ff:ff:ff, spoof checking on, link-state auto, trust off
```

## Veelvoorkomende fouten

- **Foutmelding `Cannot allocate memory` bij het schrijven naar `sriov_numvfs`**: SR-IOV staat uit in het BIOS/UEFI (*SR-IOV Global Enable* of *Above 4G Decoding*), of de PCIe-slot biedt onvoldoende ARI-ondersteuning. Controleer BIOS-instellingen en verplaats de NIC zo nodig naar een volwaardig x8/x16 PCIe-slot.
- **VM heeft geen netwerkverkeer na passthrough van een VF**: Het gast-OS mist de juiste VF-driver (zoals `iavf` voor Intel E810/X710 of `mlx5_core` voor NVIDIA Mellanox). Installeer de leveranciersdriver of gebruik een recente Linux-kernel.
- **Live-migratie van de VM mislukt**: Omdat een VF direct aan lokale PCIe-hardware hangt, kan een hypervisor een VM met een gekoppelde VF niet zomaar verplaatsen. Gebruik op Linux/KVM *VirtIO net_failover* of plan onderhoud met korte downtime.
- **Verkeer van VM-bridge of CARP/VRRP wordt gedropt**: Standaard staat `spoofchk on` en `trust off` op de VF. Schakel voor virtuele firewalls met virtuele IP/MAC-adressen `spoofchk off` en `trust on` in via `ip link set`.

## Controle achteraf

- Verifieer met `ip link show ens1f0` dat het juiste aantal VF's, VLAN-ID's en MAC-adressen actief zijn.
- Controleer binnen de VM met `lspci` en `ip a` of de VF zichtbaar is als netwerkinterface en pakketten verstuurt zonder `RX/TX dropped` tellers.
- Test na een geplande herstart van de host of de `udev`-regel de VF's opnieuw aanmaakt voordat VM's opstarten.

---
id: virt-hw-tpm-secure-boot-virtualisatie
title: Virtuele TPM 2.0 (vTPM) en UEFI Secure Boot over VMware, Hyper-V en Proxmox/KVM vergeleken
category: virtualisatie
subcategory: Hardware-virtualisatie
description: Overzicht en configuratiecommando's voor virtuele TPM 2.0 en UEFI Secure Boot op VMware vSphere, Hyper-V en Proxmox VE, inclusief sleutelbeheer en migratie-eisen.
kind: reference
platform: VMware vSphere 8, Windows Server / Hyper-V, Proxmox VE 8
difficulty: gemiddeld
tech: [VMware vSphere, Hyper-V, Proxmox VE, TPM]
tags: [vtpm, tpm2, secure-boot, uefi, ovmf, swtpm, bitlocker, windows-11, encryptie, hypervisor]
wp: [B1-K2-W2, P2-K1-W2]
related: [hyperv-gen2-secureboot-vtpm, virt-hw-vtx-amdv-slat-ept-concept, esxi-installatie-systeemeisen-checklist]
status: practice
errorcodes: []
source: Proxmox VE QEMU/KVM Virtual Machines Guide | https://pve.proxmox.com/pve-docs/chapter-qm.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

UEFI Secure Boot en een virtuele Trusted Platform Module (vTPM 2.0) correct configureren en vergelijken tussen de drie belangrijkste hypervisorplatformen. Moderne besturingssystemen zoals Windows 11, Windows Server 2022/2025 met *Credential Guard* en versleutelde Linux-VM's (LUKS met TPM-auto-unlock) vereisen beide componenten om de bootketen te beschermen en cryptografische sleutels veilig op te slaan.

## Architectuur en kernbegrippen

UEFI Secure Boot verifieert bij elke start de digitale handtekening van de bootloader en kernel tegen vertrouwde certificaten in de UEFI-variabelen (NVRAM). De vTPM 2.0 is een softwarematig geëmuleerde cryptoprocessor per VM die de TPM-status (PCR-registers en sleutels) versleuteld of geïsoleerd opslaat op de hypervisor-opslag.

| Platform | UEFI-firmware | vTPM-implementatie | Vereiste voor sleutelbeveiliging | Migratie-aandachtspunt |
| --- | --- | --- | --- | --- |
| VMware vSphere 8 | EFI + Secure Boot | vTPM 2.0 in `.nvram` | Native Key Provider (NKP) of externe KMS | Alle ESXi-hosts moeten toegang hebben tot dezelfde KMS/NKP |
| Hyper-V | Generation 2 VM | Virtuele TPM via Key Protector | Lokale Key Protector of Host Guardian Service (HGS) | Export/import vereist overdracht van de Key Protector-certificaten |
| Proxmox VE / KVM | OVMF (`efidisk0`) | `swtpm` (`tpmstate0`) | TPM-state op gedeelde of lokale opslag | Live-migratie werkt mits `swtpm`-state op gedeelde storage of meegemigreerd wordt |

## Configuratie en commando's

Op Proxmox VE 8 voorzie je een bestaande VM (ID 105) van OVMF UEFI met voorgeïnstalleerde Microsoft/UEFI Secure Boot-sleutels en een vTPM 2.0-state-schijf:

```bash change admin
qm set 105 --bios ovmf --machine q35
qm set 105 --efidisk0 local-lvm:1,efitype=4m,pre-enrolled-keys=1
qm set 105 --tpmstate0 local-lvm:1,version=v2.0
```

Op Windows Server Hyper-V schakel je Secure Boot en vTPM in op een uitgeschakelde Generation 2 VM via PowerShell:

```powershell change admin
Set-VMFirmware -VMName "WIN11-01" -EnableSecureBoot On -SecureBootTemplate "MicrosoftWindows"
Set-VMKeyProtector -VMName "WIN11-01" -NewLocalKeyProtector
Enable-VMTPM -VMName "WIN11-01"
```

Binnen een Windows-gast controleer je of zowel Secure Boot als de vTPM 2.0 actief zijn:

```powershell safe
Confirm-SecureBootUEFI
Get-Tpm | Select-Object TpmPresent, TpmReady, ManagedAuthLevel
```

Binnen een Linux-gast controleer je beide componenten met `mokutil` en `tpm2_getcap`:

```bash safe
mokutil --sb-state
ls -l /dev/tpmrm0
```

## Voorbeeld

Uitvoer van de statuscontrole in PowerShell op een Windows 11-VM met actieve UEFI Secure Boot en vTPM 2.0:

```text output
True

TpmPresent TpmReady ManagedAuthLevel
---------- -------- ----------------
      True     True             Full
```

## Veelvoorkomende fouten

- **Verkeerde Secure Boot-template gekozen voor Linux op Hyper-V**: De standaardtemplate `MicrosoftWindows` blokkeert de Linux-shim. Kies voor Linux-VM's op Hyper-V altijd `MicrosoftUEFICertificateAuthority` via `Set-VMFirmware -SecureBootTemplate MicrosoftUEFICertificateAuthority`.
- **Backup herstellen zonder TPM-state of KMS-sleutel**: Een herstelde VM met BitLocker of LUKS vraagt direct om de herstelsleutel als de vTPM-state (`tpmstate0`, `.nvram` of Key Protector) niet is meegenomen of als de vSphere Native Key Provider niet is geback-upt.
- **VM-hardware op BIOS/Legacy of Generation 1 laten staan**: Zowel Secure Boot als vTPM 2.0 werken uitsluitend met UEFI (OVMF op KVM, EFI op vSphere, Generation 2 op Hyper-V). Een bestaande Legacy BIOS-schijf moet eerst van MBR naar GPT worden geconverteerd (bijv. via `mbr2gpt`).

## Controle achteraf

- Controleer in Windows (`tpm.msc` of `Get-Tpm`) dat *Specification Version* op `2.0` staat en `TpmReady` gelijk is aan `True`.
- Verifieer in vSphere dat er een actieve back-up bestaat van de Native Key Provider voordat je vTPM-VM's in productie neemt.
- Test een herstart én een snapshot/backup-restore om te bevestigen dat de VM zonder BitLocker-herstelscherm opstart.

---
id: virt-hw-bmc-ipmi-ilo-idrac-hypervisor
title: Out-of-band serverbeheer (iLO, iDRAC, IPMI, Redfish) inzetten bij vastgelopen hypervisor-hosts
category: virtualisatie
subcategory: Hardware-virtualisatie
description: Praktische werkwijze om via IPMI en Redfish out-of-band toegang te houden tot HPE iLO, Dell iDRAC en andere BMC's wanneer een hypervisor niet meer reageert.
kind: procedure
platform: Linux / KVM, Proxmox VE 8, VMware vSphere 8
difficulty: gemiddeld
tech: [IPMI, Redfish, HPE iLO, Dell iDRAC]
tags: [bmc, ipmi, redfish, ilo, idrac, out-of-band, oob, ipmitool, fencing, hypervisor]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-hw-serial-over-lan-sol-kernel-panic, virt-hw-ecc-ram-scrubbing-hypervisor, esxi-psod-purple-screen-concept]
status: practice
errorcodes: []
source: DMTF Redfish Specification | https://www.dmtf.org/standards/redfish | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een volledig vastgelopen of onbereikbare hypervisor-host veilig diagnosticeren, een crashdump forceren of gecontroleerd herstarten zonder fysiek naar het datacenter te reizen. Via de *Baseboard Management Controller* (BMC) behoud je volledige hardwarecontrole zolang de server voeding heeft, zelfs wanneer het hypervisor-OS is uitgevallen.

## Architectuur en kernbegrippen

Een BMC (zoals HPE iLO, Dell iDRAC, Lenovo XClarity of Supermicro IPMI) is een zelfstandige processor op het moederbord met eigen netwerkpoort, firmware en sensoren. Omdat de BMC volledig losstaat van de hoofd-CPU en het besturingssysteem, kun je op afstand de stroomstatus schakelen, hardware-logs (*System Event Log*, SEL) uitlezen, virtuele ISO-media aankoppelen en een *Non-Maskable Interrupt* (NMI) versturen om een kerneldump of PSOD af te dwingen.

| Protocol / interface | Poort(en) | Sterke punten | Aandachtspunt voor beveiliging |
| --- | --- | --- | --- |
| `IPMI v2.0` (`lanplus`) | UDP 623 | Universeel ondersteund, ideaal voor CLI-scripting en HA-fencing | Gebruik altijd `lanplus` (RMCP+), schakel Cipher Suite 0 uit |
| `Redfish` (REST/JSON) | TCP 443 (HTTPS) | Moderne opvolger van IPMI, TLS-versleuteld, rijke JSON-uitvoer | Gebruik geldige TLS-certificaten en dedicated service-accounts |
| Web-UI + HTML5 KVM | TCP 443 | Grafische console voor BIOS/UEFI, PSOD-screenshots en ISO-mount | Vereist vaak een licentie (zoals iLO Advanced of iDRAC Enterprise) |
| Dedicated OOB-VLAN | Gescheiden NIC | Bereikbaar bij storing in productie-switches | Plaats achter jump-host/VPN; nooit direct aan internet hangen |

## Stappenplan

Controleer eerst via `ipmitool` de stroomstatus, hardwaresensoren en de meest recente meldingen uit het System Event Log (SEL). De optie `-a` vraagt interactief om het wachtwoord zodat dit niet in de shell-historie belandt:

```bash safe
ipmitool -I lanplus -H 10.10.99.21 -U oob-admin -a chassis power status
ipmitool -I lanplus -H 10.10.99.21 -U oob-admin -a sdr list
ipmitool -I lanplus -H 10.10.99.21 -U oob-admin -a sel elist | tail -n 15
```

Vraag dezelfde systeemstatus en hardwaregezondheid op via de moderne Redfish REST API:

```bash safe
curl -sk -u oob-admin https://10.10.99.21/redfish/v1/Systems/System.Embedded.1 | jq '{Model, PowerState, Status}'
```

Wanneer een hypervisor bevroren is maar je een diagnostische crashdump wilt vastleggen voordat je herstart, stuur je eerst een NMI (`diag`). Als de host daarna niet zelf herstart, voer je een harde `reset` uit (controleer eerst of HA-VM's veilig zijn gefenced):

```bash change admin
ipmitool -I lanplus -H 10.10.99.21 -U oob-admin -a chassis power diag
ipmitool -I lanplus -H 10.10.99.21 -U oob-admin -a chassis power reset
```

## Voorbeeld

Uitvoer van de Redfish API-aanvraag en de laatste regels van `ipmitool sel elist` op een hypervisor-host met een defecte voeding:

```text output
{
  "Model": "PowerEdge R750",
  "PowerState": "On",
  "Status": {
    "Health": "Warning",
    "State": "Enabled"
  }
}

  41 | 12/08/2026 | 04:12:09 | Power Supply PS2 Status | Power Supply AC lost | Asserted
  42 | 12/08/2026 | 04:12:10 | Power Supply Redundancy | Redundancy Lost | Asserted
```

## Veelvoorkomende fouten

- **BMC delen op de reguliere productienetwerkpoort (Shared LOM)**: Bij een foutieve VLAN-wijziging of switch-storing verlies je tegelijk met de hypervisor ook de out-of-band toegang. Gebruik altijd de dedicated BMC-poort op een apart management-VLAN.
- **Harde power-cycle uitvoeren zonder HA-status te checken**: Als een host in een cluster (Proxmox/Corosync of vSphere HA) nog actief naar gedeelde storage schrijft, kan een ongecoördineerde herstart datacorruptie of *split-brain* veroorzaken. Controleer eerst de clusterstatus op een gezonde node.
- **IPMI over LAN standaard uitgeschakeld op moderne servers**: Dell iDRAC en HPE iLO schakelen IPMI over LAN uit veiligheidsoverwegingen vaak standaard uit. Gebruik Redfish over HTTPS of activeer IPMI over LAN alleen op een strikt afgeschermd beheer-VLAN.

## Controle achteraf

- Verifieer met `chassis power status` of Redfish dat de host weer op `On` staat en `Status.Health` op `OK` meldt.
- Controleer na herstart op de hypervisor zelf of alle datastores, netwerken en clusterleden weer online zijn.
- Ruim eventueel aangekoppelde virtuele ISO-media in iLO/iDRAC direct weer los zodat de server bij een volgende herstart niet van ISO boot.

---
id: virt-hw-cpu-mitigaties-spectre-meltdown-impact
title: CPU-kwetsbaarheidsmitigaties (Spectre, Meltdown, MDS) en prestatie-impact op hypervisors
category: virtualisatie
subcategory: Hardware-virtualisatie
description: Inzicht in hardware- en softwaremitigaties voor speculatieve uitvoeringslekken zoals Spectre, Meltdown en MDS, en hoe je hun prestatie-impact op hypervisors beoordeelt.
kind: concept
platform: Linux / KVM, Proxmox VE 8, VMware vSphere 8
difficulty: gevorderd
tech: [KVM, VMware vSphere, Linux, CPU]
tags: [spectre, meltdown, mds, l1tf, smt, hyperthreading, microcode, cpu-security, prestatie, hypervisor]
wp: [B1-K2-W1, P2-K2-W1]
related: [virt-hw-vtx-amdv-slat-ept-concept, virtualisatie-numa-cpu-ready-overcommit-uitleg, virt-hw-firmware-driver-hcl-compatibiliteit]
status: practice
errorcodes: []
source: Linux Kernel Hardware Vulnerabilities Documentation | https://docs.kernel.org/admin-guide/hw-vuln/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe side-channel-kwetsbaarheden in moderne processors (zoals Spectre, Meltdown, L1TF, MDS en Retbleed) virtualisatieomgevingen bedreigen, welke mitigaties Linux/KVM en VMware ESXi toepassen en welke afweging bestaat tussen strikte isolatie en CPU-prestaties.

## Architectuur en kernbegrippen

Moderne CPU's gebruiken *speculative execution* en gedeelde caches om instructies sneller te verwerken. Side-channel-aanvallen misbruiken deze optimalisaties om vanuit een kwaadaardige VM gevoelige data uit het hypervisor-geheugen of uit een andere VM op dezelfde fysieke CPU-core (met name via Hyper-Threading / SMT) uit te lezen.

Hypervisors bestrijden deze lekken met een combinatie van BIOS/CPU-microcode-updates, kernelmitigaties (zoals KPTI, Retpoline, IBRS en L1D-cache-flushes bij elke VM-Entry) en scheduler-aanpassingen zoals *Core Scheduling* of VMware *Side-Channel-Aware Scheduler* (SCAv2). Vooral op oudere CPU-generaties (Intel Skylake/Broadwell en ouder) veroorzaken deze extra flushes bij veel *syscalls* en *VM-Exits* een merkbaar prestatieverlies van 5% tot 25%.

| Kwetsbaarheid | Aanvalsrichting | Belangrijkste mitigatie | Typische impact op hypervisors |
| --- | --- | --- | --- |
| `Meltdown` (CVE-2017-5754) | Gast/proces leest kernelgeheugen | `KPTI` (*Kernel Page Table Isolation*) | Hogere overhead bij intensieve I/O en syscalls |
| `Spectre v2` (CVE-2017-5715) | Branch-prediction beïnvloeden | `IBRS`, `IBPB`, `Retpoline`, `eIBRS` | Merkbaar op oudere CPU's; laag op moderne `eIBRS`-CPU's |
| `L1TF` / `MDS` | Data uitlezen uit L1-cache of CPU-buffers | L1D/buffer flush bij VM-Entry + SMT-beperking | Hoog bij uitschakelen SMT (`nosmt`) op multi-tenant hosts |
| `MMIO Stale Data` / `GDS` | Restdata uit gedeelde CPU-registers | Microcode-update + `VERW`-buffer clear | Zeer laag tot matig, afhankelijk van vector/AVX-gebruik |

## Configuratie en commando's

Controleer op een Linux/KVM- of Proxmox VE-host direct welke kwetsbaarheden de kernel detecteert en welke mitigaties actief zijn:

```bash safe
grep . /sys/devices/system/cpu/vulnerabilities/*
dmesg | grep -i microcode | head -n 5
```

Controleer op VMware ESXi de huidige status van de Side-Channel-Aware Scheduler en Hyper-Threading-mitigaties:

```bash safe
esxcli system settings kernel list -o hyperthreadingMitigation
esxcli system settings kernel list -o hyperthreadingMitigationIntraVM
```

Op een strikt multi-tenant Linux/KVM-cluster kun je via `/etc/default/grub` volledige SMT-mitigatie afdwingen met `mitigations=auto,nosmt` en de configuratie herladen (houd rekening met ~20-30% minder logische threads):

```bash change admin
update-grub
```

Op ESXi schakel je de Side-Channel-Aware Scheduler (SCAv2) in via `esxcli` (herstart van de host vereist):

```bash change admin
esxcli system settings kernel set -s hyperthreadingMitigation -v TRUE
esxcli system settings kernel set -s hyperthreadingMitigationIntraVM -v FALSE
```

## Voorbeeld

Uitvoer van `grep . /sys/devices/system/cpu/vulnerabilities/*` op een bijgewerkte Proxmox VE 8-host met een moderne Intel Xeon-processor:

```text output
/sys/devices/system/cpu/vulnerabilities/l1tf:Not affected
/sys/devices/system/cpu/vulnerabilities/mds:Not affected
/sys/devices/system/cpu/vulnerabilities/meltdown:Not affected
/sys/devices/system/cpu/vulnerabilities/mmio_stale_data:Mitigation: Clear CPU buffers; SMT vulnerable
/sys/devices/system/cpu/vulnerabilities/retbleed:Mitigation: Enhanced IBRS
/sys/devices/system/cpu/vulnerabilities/spectre_v1:Mitigation: usercopy/swapgs barriers and __user pointer sanitization
/sys/devices/system/cpu/vulnerabilities/spectre_v2:Mitigation: Enhanced / Automatic IBRS; IBPB: conditional; RSB filling; PBRSB-eIBRS: SW sequence
```

## Veelvoorkomende fouten

- **`mitigations=off` gebruiken op productie-hypervisors**: Het volledig uitschakelen van mitigaties levert prestatiewinst op, maar stelt de host en alle VM's bloot aan triviale geheugenlekken. Overweeg dit uitsluitend in volledig geïsoleerde lab-omgevingen zonder onvertrouwde workloads.
- **Alleen het OS patchen zonder BIOS- of microcode-updates**: Veel CPU-mitigaties werken pas nadat zowel de nieuwste `intel-microcode`/`amd64-microcode` (of server-BIOS) én de hypervisor-kernel zijn bijgewerkt.
- **Capaciteitsplanning niet aanpassen na het inschakelen van `nosmt` of SCAv2**: Door Hyper-Threading effectief te beperken stijgt de CPU Ready-tijd op drukbezette clusters direct. Meet eerst het werkelijke CPU-verbruik voordat je SMT-mitigaties activeert.

## Controle achteraf

- Controleer of geen enkele regel in `/sys/devices/system/cpu/vulnerabilities/*` de status `Vulnerable` toont zonder gedocumenteerde risicoacceptatie.
- Verifieer dat het pakket `intel-microcode` of `amd64-microcode` (op Linux/Proxmox) of de nieuwste ESXi-patch én server-BIOS zijn geïnstalleerd.
- Monitor CPU Ready (%RDY) en applicatielatency gedurende 48 uur na het wijzigen van scheduler- of mitigatie-instellingen.

---
id: virt-hw-ecc-ram-scrubbing-hypervisor
title: Waarom ECC-geheugen cruciaal is voor virtualisatiehosts en hoe je geheugenfouten uitleest (edac-util, SEL)
category: virtualisatie
subcategory: Hardware-virtualisatie
description: Uitleg over ECC-geheugen en memory scrubbing op virtualisatiehosts, plus commando's om gecorrigeerde en ongecorrigeerde geheugenfouten uit te lezen.
kind: troubleshooting
platform: Linux / KVM, Proxmox VE 8, VMware vSphere 8
difficulty: gemiddeld
tech: [ECC RAM, Linux, IPMI, Proxmox VE]
tags: [ecc, ram, edac, rasdaemon, sel, memory-scrubbing, dimm, hardwarefout, zfs, hypervisor]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-hw-bmc-ipmi-ilo-idrac-hypervisor, esxi-psod-purple-screen-concept, esxi-installatie-systeemeisen-checklist]
status: practice
errorcodes: []
source: Linux Kernel EDAC Subsystem Documentation | https://docs.kernel.org/admin-guide/ras.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat stille geheugencorruptie (bitflips) leidt tot vastlopende VM's, ZFS-poolcorruptie of plotselinge hypervisor-crashes (kernel panic / PSOD), en vroegtijdig een falende geheugenmodule (DIMM) identificeren voordat deze een ongecorrigeerde fout veroorzaakt.

## Architectuur en kernbegrippen

*Error-Correcting Code* (ECC) geheugen slaat extra pariteitsbits op per 64-bits datawoord (72 bits totaal). Hiermee herstelt de geheugencontroller elke 1-bits fout direct in hardware (*Correctable Error*, CE) en detecteert hij 2-bits fouten (*Uncorrectable Error*, UE) zodat de host gecontroleerd kan stoppen in plaats van corrupte data naar schijf of VM's te schrijven.

Moderne servers ondersteunen daarnaast *Patrol Scrubbing*: de geheugencontroller leest op de achtergrond periodiek het volledige RAM uit om slapende 1-bits fouten op te sporen en te corrigeren voordat een tweede bitflip op hetzelfde adres een fatale 2-bits fout veroorzaakt.

| Fouttype / mechanisme | Betekenis | Gedrag van de hypervisor | Vereiste actie van beheerder |
| --- | --- | --- | --- |
| `CE` (*Correctable Error*) | 1-bits fout gecorrigeerd door ECC | Host en VM's blijven normaal draaien | Monitor trend; vervang DIMM bij snel oplopende teller |
| `UE` (*Uncorrectable Error*) | 2-bits (of meer) fout | Kernel panic, ESXi PSOD of Machine Check Exception | Host in maintenance, DIMM direct vervangen |
| `Patrol Scrubbing` | Achtergrondcontrole van RAM door CPU | Corrigeert zelden gebruikte geheugenpagina's | Laat ingeschakeld in BIOS/UEFI (standaard op servers) |
| `PPR` (*Post Package Repair*) | Remapt defecte rij op de DIMM bij reboot | Verlengt levensduur tot gepland onderhoud | Controleer BMC-log en plan DIMM-vervanging |

## Configuratie en commando's

Controleer op een Linux/KVM- of Proxmox VE-host eerst of ECC actief is en welke DIMM-slots zijn gevuld:

```bash safe
dmidecode -t memory | grep -E 'Error Correction Type|Locator:|Size:|Part Number:'
```

Lees gecorrigeerde en ongecorrigeerde ECC-tellers uit via `edac-util` en `rasdaemon` (`ras-mc-ctl`):

```bash safe
edac-util -v
ras-mc-ctl --summary
ras-mc-ctl --errors
```

Controleer daarnaast het hardware-gebeurtenislogboek (SEL) van de BMC op specifieke DIMM-locaties (zoals `DIMM_A2`):

```bash safe
ipmitool sel elist | grep -iE 'ECC|Memory|DIMM'
```

Op VMware ESXi raadpleeg je het IPMI System Event Log en geheugeninformatie vanuit de ESXi-shell:

```bash safe
localcli hardware ipmi sel list | grep -iE 'Memory|ECC'
```

Om op een Debian/Proxmox-host continue monitoring en logging van ECC-fouten te activeren, installeer je `rasdaemon`:

```bash change admin
apt update && apt install -y rasdaemon edac-utils
systemctl enable --now rasdaemon
```

## Voorbeeld

Uitvoer van `edac-util -v` en `ipmitool sel elist` op een hypervisor met een degraderende DIMM in slot A2:

```text output
mc0: 0 Uncorrected Errors with no DIMM info
mc0: 0 Corrected Errors with no DIMM info
mc0: csrow0: 0 Uncorrected Errors
mc0: csrow0: ch0: 0 Corrected Errors
mc0: csrow1: ch0: 42 Corrected Errors

  88 | 12/09/2026 | 14:22:03 | Memory | Correctable ECC (@DIMM_A2) | Asserted
  89 | 12/09/2026 | 14:35:11 | Memory | Correctable ECC logging limit reached (@DIMM_A2) | Asserted
```

## Veelvoorkomende fouten

- **Niet-ECC consumenten-RAM gebruiken voor ZFS- of Ceph-hypervisors**: Zonder ECC kan een bitflip in de ARC-cache of page cache ongemerkt over schijven en snapshots worden weggeschreven. Gebruik voor productie-hypervisors altijd geregistreerd ECC-geheugen (RDIMM/LRDIMM).
- **Kleine aantallen Correctable Errors negeren tot een crash**: Een enkele incidentele CE per kwartaal door kosmische straling is normaal, maar tientallen CE's binnen uren of dagen op één specifieke DIMM zijn een sterke voorbode van een aanstaande UE-crash.
- **Alleen op `edac-util` vertrouwen wanneer de BMC fouten onderschept**: Bij sommige servers met *Firmware First* error handling (APEI/GHES) vangt de BMC/BIOS de ECC-fouten af voordat de Linux EDAC-driver ze ziet. Controleer daarom altijd zowel `ras-mc-ctl` als de BMC SEL.

## Controle achteraf

- Verifieer dat `dmidecode -t memory` `Multi-bit ECC` (of `Single-bit ECC`) rapporteert onder `Error Correction Type`.
- Controleer na het vervangen van een defecte DIMM of de SEL is opgeschoond of gearchiveerd en of `edac-util -v` na 24 uur onder belasting op `0` fouten blijft.
- Koppel de BMC via SNMP, Redfish of SMTP aan je monitoringsysteem zodat nieuwe ECC-meldingen direct een waarschuwing genereren.

---
id: virt-hw-nic-offloading-tso-lro-virtio
title: NIC-offloading (TSO, GSO, LRO, Checksum Offload) en VirtIO-netwerkproblemen op hypervisors oplossen
category: virtualisatie
subcategory: Hardware-virtualisatie
description: Troubleshooting-gids voor lage VM-netwerkdoorvoer, pakketverlies en hangende TCP-sessies veroorzaakt door defecte NIC-offloading in combinatie met VirtIO en Linux bridges.
kind: troubleshooting
platform: Linux / KVM, Proxmox VE 8, VMware vSphere 8
difficulty: gevorderd
tech: [VirtIO, Linux, Proxmox VE, NIC]
tags: [ethtool, tso, gso, gro, lro, checksum-offload, virtio, netwerk-troubleshooting, bridge, nic]
wp: [P2-K1-W2, P2-K2-W1]
related: [virtualisatie-vm-netwerk-jumbo-frames-vlan-troubleshooting, virt-hw-sr-iov-vf-pf-netwerkkaarten, virt-hw-firmware-driver-hcl-compatibiliteit]
status: practice
errorcodes: []
source: Red Hat Enterprise Linux Networking Guide | https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_and_managing_networking/index | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerkproblemen op hypervisors en VM's oplossen waarbij de verbinding wel tot stand komt, maar grote bestandsoverdrachten, SSH-sessies of firewall-VM's (zoals OPNsense/pfSense op VirtIO) extreem traag zijn, vastlopen of corrupte TCP-checksums veroorzaken door incompatibele NIC-offloading.

## Architectuur en kernbegrippen

Moderne netwerkkaarten nemen repetitieve netwerktaken van de CPU over, zoals het opsplitsen van grote TCP-segmenten (TSO/GSO), het samenvoegen van binnenkomende pakketten (LRO/GRO) en het berekenen van TCP/UDP-checksums. Op een hypervisor met virtuele bridges, VLAN-tagging, VXLAN-encapsulatie of BSD-gebaseerde router-VM's op VirtIO kan foutieve of dubbele offloading leiden tot ongeldige checksums, pakketten groter dan de MTU of volledig gedropt verkeer.

| Offload-functie | Volledige naam | Richting | Bekende valkuil op hypervisors |
| --- | --- | --- | --- |
| `TSO` / `GSO` | TCP / Generic Segmentation Offload | Uitgaand (TX) | Veroorzaakt TX-hangs op bepaalde Intel `e1000e` NIC's (`Detected Hardware Unit Hang`) |
| `LRO` | Large Receive Offload | Inkomend (RX) | Mag **nooit** aanstaan bij forwarding/bridging; breekt pakketgrenzen voor router-VM's |
| `GRO` | Generic Receive Offload | Inkomend (RX) | Veiliger opvolger van LRO, maar soms problematisch bij oudere VirtIO-gastdrivers |
| `TX/RX Checksum` | Hardware Checksum Offloading | TX & RX | Virtuele firewalls (FreeBSD/pfSense) kunnen pakketten met deels berekende checksum droppen |

## Configuratie en commando's

Inspecteer op de Linux/Proxmox-host de huidige offload-instellingen en fouttellers van de fysieke NIC (hier `eno1`):

```bash safe
ethtool -k eno1 | grep -E 'tcp-segmentation|generic-segmentation|generic-receive|large-receive|rx-checksumming|tx-checksumming'
ethtool -S eno1 | grep -iE 'err|drop|hang|miss|csum'
```

Schakel bij vermoeden van een offloading-bug (zoals `e1000e` TX-hangs of slechte doorvoer op een bridge) TSO, GSO, GRO en LRO tijdelijk uit om het effect direct te testen:

```bash change admin
ethtool -K eno1 tso off gso off gro off lro off
```

Om de wijziging op Debian/Proxmox VE blijvend te maken na een herstart, voeg je een `post-up` regel toe onder de interface in `/etc/network/interfaces`:

```ini
iface eno1 inet manual
    post-up /sbin/ethtool -K eno1 tso off gso off gro off lro off
```

Controleer in een Linux-VM met VirtIO-netwerkkaart of ook binnen de gast de juiste VirtIO-offloads en wachtrijen (*multiqueue*) actief zijn:

```bash safe
ethtool -l eth0
ethtool -k eth0 | grep -E 'tx-checksumming|tcp-segmentation-offload'
```

## Voorbeeld

Uitvoer van `ethtool -k eno1` nadat TSO, GSO en GRO op een Intel I219-LM NIC zijn uitgeschakeld om `Detected Hardware Unit Hang` op te lossen:

```text output
rx-checksumming: on
tx-checksumming: on
tcp-segmentation-offload: off
generic-segmentation-offload: off
generic-receive-offload: off
large-receive-offload: off [fixed]
```

## Veelvoorkomende fouten

- **`e1000e` NIC valt weg onder hoge belasting met `Detected Hardware Unit Hang` in `dmesg`**: Bekend probleem op Intel I219/82579-chips onder Linux/Proxmox. Het uitschakelen van `tso` en `gso` via `ethtool -K` (plus `post-up`) lost het direct op.
- **LRO actief op een host die als router of VM-bridge fungeert**: LRO voegt pakketten te agressief samen zonder alle headers intact te houden, wat leidt tot kapotte forwarding en hoge retransmits. Schakel LRO op hypervisor-bridges altijd uit.
- **Hardware Checksum Offload aan laten in FreeBSD/OPNsense-VM's op VirtIO**: In FreeBSD-gasten op KVM/Proxmox veroorzaakt ingeschakelde *Hardware Checksum Offloading* binnen de VM vaak dat doorgestuurde pakketten een ongeldige checksum krijgen. Schakel dit uit in de firewall-interface-instellingen van de VM.

## Controle achteraf

- Voer een doorvoertest uit met `iperf3` tussen twee VM's op verschillende hosts en controleer of het aantal `Retr` (retransmits) laag of `0` is.
- Controleer met `dmesg -T | tail -n 30` dat er geen nieuwe `Hardware Unit Hang` of link-resets verschijnen tijdens belasting.
- Herstart de host tijdens een onderhoudsvenster en bevestig met `ethtool -k` dat de persistente `post-up` instelling actief is gebleven.

---
id: virt-hw-nvme-namespaces-enterprise-plp
title: Enterprise NVMe SSD's (DWPD, PLP, namespaces) kiezen voor ZFS, Ceph en vSAN
category: virtualisatie
subcategory: Opslag
description: Technische richtlijnen voor het selecteren en controleren van enterprise NVMe SSD's met Power Loss Protection, voldoende DWPD en optimale LBA-formatting voor HCI-opslag.
kind: reference
platform: Linux / KVM, Proxmox VE 8, VMware vSphere 8
difficulty: gevorderd
tech: [NVMe, ZFS, Ceph, vSAN]
tags: [nvme, ssd, plp, dwpd, namespaces, zfs, ceph, vsan, fio, storage-selectie]
wp: [B1-K2-W1, P2-K1-W1]
related: [virtualisatie-proxmox-ceph-hyperconverged-basisconcept, virt-hw-firmware-driver-hcl-compatibiliteit, esxi-installatie-systeemeisen-checklist]
status: practice
errorcodes: []
source: NVM Express Base Specification | https://nvmexpress.org/specifications/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De juiste enterprise NVMe SSD's selecteren en inrichten voor hyperconverged en gedeelde virtualisatie-opslag zoals ZFS, Ceph en VMware vSAN. Consumenten-SSD's lijken op papier snel in benchmarks, maar storten onder synchrone hypervisor-schrijfbelasting volledig in en slijten binnen maanden kapot.

## Architectuur en kernbegrippen

Virtualisatie-opslag vertrouwt zwaar op synchrone schrijfacties (`fsync` / `O_SYNC`), bijvoorbeeld voor Ceph BlueStore WAL/DB, ZFS ZIL/SLOG en vSAN-metadata. Alleen een enterprise SSD met fysieke condensatoren voor *Power Loss Protection* (PLP) kan veilige synchrone schrijfacties direct vanuit zijn snelle DRAM-cache bevestigen zonder te wachten op traag NAND-geheugen. Daarnaast bepaalt de *Drive Writes Per Day* (DWPD)-waarde hoeveel schrijfbelasting de schijf gedurende de garantieperiode (meestal 5 jaar) aankan.

Met *NVMe Namespaces* kan één fysieke enterprise NVMe-schijf op hardwareniveau worden opgesplitst in meerdere geïsoleerde blokapparaten (bijvoorbeeld een eigen namespace per Ceph-DB of per dedicated VM), elk met een eigen LBA-blokgrootte (zoals 4096 bytes in plaats van 512 bytes voor betere uitlijning met ZFS `ashift=12`).

| Kenmerk | Consumenten NVMe SSD | Enterprise Read-Intensive (RI) | Enterprise Mixed-Use (MU) |
| --- | --- | --- | --- |
| `PLP` (condensatoren) | Afwezig | Aanwezig | Aanwezig |
| `DWPD` (5 jaar) | ~0.1 tot 0.3 | ~1 DWPD | ~3 DWPD |
| Synchrone 4K-latency | Hoog en grillig (ms-pieken) | Laag en stabiel (< 100 µs) | Zeer laag en constant |
| Geschikt voor | Alleen lab / tijdelijke scratch | Algemene VM-opslag, ZFS, Ceph OSD | ZFS SLOG, Ceph WAL/DB, zware databases |

## Configuratie en commando's

Inventariseer de aanwezige NVMe-schijven, controleer firmwareversie, aantal ondersteunde namespaces (`nn`), slijtage (`percentage_used`) en beschikbare LBA-formaten met `nvme-cli`:

```bash safe
nvme list
nvme smart-log /dev/nvme0n1 | grep -E 'critical_warning|temperature|available_spare|percentage_used|media_errors'
nvme id-ctrl /dev/nvme0 | grep -iE 'mn |sn |fr |nn |vwc'
nvme id-ns /dev/nvme0n1 -H | grep -E 'LBA Format|in use'
```

Meet de realistische synchrone 4K-schrijfprestaties (representatief voor Ceph/ZFS-sync) veilig op een leeg testbestand op een gemount testpad (nooit op een live raw-device):

```bash safe
fio --name=sync-4k-test --filename=/mnt/nvme-test/fio-sync.bin --ioengine=libaio --iodepth=1 --rw=write --bs=4k --direct=1 --fsync=1 --size=256M --runtime=30 --time_based
```

Om een nieuwe, lege enterprise NVMe-schijf om te zetten naar native 4K-sectoren (bijv. LBA Format 1, afhankelijk van de uitvoer van `nvme id-ns`) voordat je deze aan ZFS of Ceph toevoegt (let op: dit wist alle data op het device):

```bash change admin
nvme format /dev/nvme1n1 --lbaf=1
```

## Voorbeeld

Uitvoer van `nvme smart-log` en `nvme id-ns` op een gezonde enterprise NVMe-schijf met native 4K-sectoren:

```text output
critical_warning                        : 0
temperature                             : 38 C (311 K)
available_spare                         : 100%
percentage_used                         : 3%
media_errors                            : 0

LBA Format  0 : Metadata Size: 0   bytes - Data Size: 512 bytes - Relative Performance: 0x2 Good
LBA Format  1 : Metadata Size: 0   bytes - Data Size: 4096 bytes - Relative Performance: 0x1 Better (in use)
```

## Veelvoorkomende fouten

- **Consumenten-SSD's inzetten voor Ceph of ZFS SLOG**: Zonder PLP moet elke `fsync` fysiek naar NAND worden geschreven. Een dure consumenten-NVMe zakt daardoor vaak onder de 1000 synchrone IOPS en veroorzaakt hoge `iowait` op alle VM's.
- **QLC-schijven gebruiken voor write-heavy workloads**: QLC heeft een kleine SLC-cache; zodra die volloopt bij een Ceph-rebuild of ZFS-resilver stort de schrijfsnelheid in tot onder die van een mechanische harde schijf.
- **512-byte emulatie gebruiken terwijl de schijf native 4K ondersteunt**: Onnodige read-modify-write-cycli verhogen *write amplification* en verkorten de levensduur. Controleer altijd `nvme id-ns -H` vóór ingebruikname.

## Controle achteraf

- Controleer met `nvme smart-log` dat `critical_warning` en `media_errors` op `0` staan en dat de schijftemperatuur onder belasting binnen de fabrikantgrens blijft (doorgaans < 70 °C).
- Verifieer met `fio` dat de gemiddelde synchrone 4K-latency stabiel en laag blijft (typisch onder 0,2 ms voor enterprise NVMe).
- Monitor `percentage_used` en `available_spare` periodiek via Prometheus/Node Exporter of Zabbix.

---
id: virt-hw-firmware-driver-hcl-compatibiliteit
title: Hardware Compatibility List (HCL), HBA-firmware en NIC-drivers op elkaar afstemmen vóór upgrades
category: virtualisatie
subcategory: Hardware-virtualisatie
description: Werkwijze om PCI-ID's, driverversies en firmware van NIC's en HBA's te inventariseren en te toetsen aan de HCL voordat je een hypervisor-upgrade uitvoert.
kind: procedure
platform: VMware vSphere 8, Proxmox VE 8, Linux / KVM
difficulty: gemiddeld
tech: [VMware vSphere, Proxmox VE, Linux, Firmware]
tags: [hcl, firmware, driver, hba, nic, vmkchdev, esxcli, upgrade, compatibiliteit, lifecycle]
wp: [B1-K2-W2, P2-K1-W2]
related: [esxi-installatie-systeemeisen-checklist, virt-hw-nic-offloading-tso-lro-virtio, virt-hw-nvme-namespaces-enterprise-plp, virt-hw-cpu-mitigaties-spectre-meltdown-impact]
status: practice
errorcodes: []
source: Broadcom Compatibility Guide (VMware HCL) | https://compatibilityguide.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat een hypervisor-upgrade (zoals ESXi 7 naar 8 of een grote Linux-kernelupgrade op Proxmox VE) leidt tot verdwenen netwerkkaarten, wegvallende datastores of instabiele storage-controllers. Door vooraf de exacte PCI-ID's, driverversies en firmware op elkaar af te stemmen, houd je de omgeving ondersteund en voorspelbaar.

## Architectuur en kernbegrippen

Een hardwarecomponent wordt door het besturingssysteem niet op verkoopnaam herkend, maar via vier 16-bits hexadecimale PCI-identificaties: `VID` (*Vendor ID*), `DID` (*Device ID*), `SVID` (*Sub-Vendor ID*) en `SDID` (*Sub-Device ID*). Twee schijnbaar identieke kaarten van verschillende OEM-leveranciers (bijvoorbeeld Dell versus HPE) hebben vaak een andere `SVID:SDID` en vereisen daarom een andere firmware- en drivercombinatie.

| Laag | Wat het aanstuurt | Risico bij mismatch | Waar te controleren |
| --- | --- | --- | --- |
| Server BIOS / UEFI | CPU, PCIe, geheugen, ACPI | Instabiele PCIe-links, ontbrekende CPU-mitigaties | BMC (iLO/iDRAC) of `dmidecode -s bios-version` |
| HBA / RAID-firmware | Schijf- en SAN-communicatie | *All Paths Down* (APD), hoge latency, PSOD | `esxcli storage san` of OEM-tool (`storcli`, `perccli`) |
| NIC-firmware + driver | Netwerk-queues, offloads, SR-IOV | Link-flaps, pakketverlies, wegvallende vMotion | `esxcli network nic get` of `ethtool -i` |
| Hypervisor HCL / OEM-image | Gecertificeerde combinatie | Geen support bij storingen of driver verwijderd | Broadcom Compatibility Guide / OEM SPP of DUP |

## Stappenplan

Inventariseer op een VMware ESXi-host de exacte PCI-ID's (`VID:DID SVID:SDID`), huidige NIC-driver/firmware en geïnstalleerde VIB's:

```bash safe
vmkchdev -l | grep -E 'vmnic0|vmhba0'
esxcli network nic get -n vmnic0
esxcli software vib list | grep -iE 'icen|ixgbe|lsi|nvme'
```

Inventariseer op een Linux/KVM- of Proxmox VE-host de PCI-ID's, kerneldriver, NIC-firmware en server-BIOS:

```bash safe
lspci -nnk | grep -A 3 -iE 'Ethernet|SAS|RAID|Fibre'
ethtool -i ens1f0
dmidecode -s bios-version
```

Vergelijk de gevonden `VID:DID:SVID:SDID` en de doelversie van de hypervisor met de officiële Compatibility Guide (vSphere) of de hardware-release notes van de fabrikant (HPE SPP, Dell Lifecycle Controller / DUP). Voer firmware-updates altijd eerst uit in onderhoudsmodus op één host, gevolgd door de hypervisor- of driver-upgrade:

```bash change admin
esxcli system maintenanceMode set --enable true
```

## Voorbeeld

Uitvoer van `vmkchdev -l` en `esxcli network nic get -n vmnic0` op een ESXi-host ter voorbereiding op een HCL-controle:

```text output
0000:3b:00.0 8086:159b 1590:02d6 vmkernel vmnic0
0000:18:00.0 1000:00e6 1028:1fc9 vmkernel vmhba0

   Driver Info:
         Bus Info: 0000:3b:00:0
         Driver: icen
         Firmware Version: 4.30 0x80019a21 1.3429.0
         Version: 1.11.3.0
```

## Veelvoorkomende fouten

- **Alleen de hypervisor upgraden zonder HBA- en NIC-firmware bij te werken**: Nieuwere drivers (zoals `icen` of `lsi_mr3`) verwachten vaak een minimale firmwareversie. Een te oude firmware kan direct na de herstart leiden tot wegvallende datastores of netwerkdrops.
- **Generieke ESXi-ISO gebruiken in plaats van de OEM Custom ISO**: Leveranciers zoals HPE, Dell en Lenovo bundelen gecertificeerde drivers en beheeragents in hun Custom ISO. Een standaard ISO kan leiden tot driver-mismatches of ontbrekende hardware-sensoren.
- **Vergeten om alle cluster-hosts naar hetzelfde firmware- en driverniveau te brengen**: Ongelijke firmwareversies tussen hosts veroorzaken onvoorspelbare problemen bij vMotion, vSAN-gezondheidscontroles of LACP-uplinks.

## Controle achteraf

- Controleer in vCenter onder *vSAN / Skyline Health* (of via `esxcli network nic list` en `esxcli storage core path list`) dat alle NIC's en storage-paden actief zijn zonder waarschuwingen.
- Verifieer op Linux/Proxmox met `ethtool -i` en `dmesg -T --level=err,warn` dat alle drivers schoon laden zonder firmware-foutmeldingen.
- Documenteer de nieuwe BIOS-, HBA- en NIC-versies in het configuratiebeheer (CMDB) voordat je de volgende host in het cluster bijwerkt.

---
id: virt-hw-serial-over-lan-sol-kernel-panic
title: Kernel panics en PSOD's op headless hypervisors op afstand vastleggen met Serial-over-LAN (SOL)
category: virtualisatie
subcategory: Hardware-virtualisatie
description: Stappenplan om Serial-over-LAN (SOL) via IPMI en de Linux/GRUB-console in te richten zodat je volledige kernel panics en bootfouten op afstand kunt uitlezen en loggen.
kind: procedure
platform: Linux / KVM, Proxmox VE 8, VMware vSphere 8
difficulty: gevorderd
tech: [IPMI, Linux, Proxmox VE, VMware vSphere]
tags: [sol, serial-over-lan, ipmi, kernel-panic, psod, grub, ttys, console, troubleshooting, headless]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-hw-bmc-ipmi-ilo-idrac-hypervisor, esxi-psod-purple-screen-concept, virt-hw-ecc-ram-scrubbing-hypervisor]
status: practice
errorcodes: []
source: Linux Kernel Serial Console Documentation | https://docs.kernel.org/admin-guide/serial-console.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Volledige tekstuele uitvoer van BIOS/UEFI, bootloader, kernel panics en crashes op een headless hypervisor op afstand opvangen en loggen via *Serial-over-LAN* (SOL). Waar een grafische KVM-console slechts het laatste scherm toont en vaak een betaalde BMC-licentie vereist, laat SOL je de volledige *stack trace* kopiëren of automatisch wegschrijven naar een logbestand.

## Architectuur en kernbegrippen

Serial-over-LAN leidt de virtuele seriële poort van het moederbord (meestal `COM2` / `ttyS1`, soms `COM1` / `ttyS0`) via de BMC over het netwerk (IPMI v2.0 `lanplus`). Door zowel de BIOS Serial Redirection, GRUB als de hypervisor-kernel naar dezelfde seriële poort en baudrate (standaard `115200 8N1`) te sturen, blijft de console bruikbaar vanaf het eerste BIOS-scherm tot en met een fatale kernel panic.

| Laag | Instelling | Waarom nodig | Veelgebruikte waarde |
| --- | --- | --- | --- |
| BIOS / UEFI | Console Redirection | Maakt BIOS-menu en POST-meldingen bereikbaar via SOL | `COM2`, `115200`, `8N1`, `VT100+` |
| GRUB Bootloader | `GRUB_TERMINAL` + `GRUB_SERIAL_COMMAND` | Laat je op afstand een oudere kernel kiezen bij bootfouten | `unit=1` (`ttyS1`), `speed=115200` |
| Linux / Proxmox Kernel | `console=tty0 console=ttyS1,115200n8` | Stuurt bootlogs en volledige kernel panic naar scherm én SOL | Laatste `console=` krijgt `/dev/console` |
| Systemd Login | `serial-getty@ttyS1.service` | Biedt een interactieve inlogprompt als SSH niet meer werkt | `systemctl enable --now` |

## Stappenplan

Controleer op de Linux/Proxmox-host eerst welke seriële poorten de kernel herkent en controleer de SOL-instellingen op de BMC:

```bash safe
dmesg | grep -i ttyS
ipmitool -I lanplus -H 10.10.99.21 -U oob-admin -a sol info 1
```

Pas `/etc/default/grub` op de Linux/Proxmox-host aan zodat zowel GRUB als de kernel naar `ttyS1` (COM2) én de lokale console schrijven:

```ini
GRUB_CMDLINE_LINUX_DEFAULT="console=tty0 console=ttyS1,115200n8"
GRUB_TERMINAL="console serial"
GRUB_SERIAL_COMMAND="serial --speed=115200 --unit=1 --word=8 --parity=no --stop=1"
```

Werk GRUB bij en activeer de seriële login-service op `ttyS1`:

```bash change admin
update-grub
systemctl enable --now serial-getty@ttyS1.service
```

Verbind vanaf een beheerstation met de SOL-console en schrijf alle uitvoer direct weg naar een logbestand via `tee` (sluit de SOL-sessie af met de toetscombinatie `Enter`, daarna `~.`):

```bash safe
ipmitool -I lanplus -H 10.10.99.21 -U oob-admin -a sol activate | tee -a /var/log/sol-pve01.log
```

Op VMware ESXi activeer je seriële console-logging voor PSOD's en VMkernel-meldingen door in de ESXi-bootopties (via DCUI of `esxcli`) de seriële poort in te stellen op `com2`:

```bash change admin
esxcli system settings kernel set -s gdbPort -v none
esxcli system settings kernel set -s logPort -v com2
```

## Voorbeeld

Uitvoer van een vastgelegde Linux kernel panic via `ipmitool sol activate` op `ttyS1`:

```text output
[SOL Session operational.  Use ~? for help]
[ 48219.441022] BUG: kernel NULL pointer dereference, address: 0000000000000018
[ 48219.441890] #PF: supervisor read access in kernel mode
[ 48219.442411] RIP: 0010:nvme_queue_rq+0x74/0x1d0 [nvme]
[ 48219.443105] Kernel panic - not syncing: Fatal exception in interrupt
[ 48219.443980] ---[ end Kernel panic - not syncing: Fatal exception in interrupt ]---
```

## Veelvoorkomende fouten

- **Verkeerde COM-poort (`ttyS0` vs `ttyS1`) geconfigureerd**: Op veel Dell- en HPE-servers is de interne BMC-SOL gekoppeld aan `COM2` (`ttyS1`), terwijl `COM1` (`ttyS0`) de fysieke RS-232-poort op de achterkant is. Blijft de SOL-sessie leeg, controleer dan de BIOS Serial Redirection-instelling.
- **Baudrate komt niet overeen tussen BIOS, BMC en OS**: Als de BMC op `115200` staat maar GRUB op `9600`, verschijnen er onleesbare tekens. Stel alle drie de lagen exact in op `115200 8N1`.
- **SOL-sessie blijft hangen met `SOL payload already active`**: Een vorige sessie is niet netjes afgesloten met `~.`. Verbreek de oude sessie geforceerd met `ipmitool -I lanplus -H <ip> -U <user> -a sol deactivate`.

## Controle achteraf

- Open een SOL-sessie met `ipmitool sol activate`, druk op `Enter` en controleer of de inlogprompt van de hypervisor direct verschijnt.
- Test tijdens een gepland onderhoudsvenster een herstart en bevestig dat zowel het BIOS/UEFI-scherm, het GRUB-menu als de kernel-bootregels leesbaar voorbijkomen.
- Verifieer dat je de sessie schoon kunt afsluiten met `Enter` gevolgd door `~.` zonder dat de SSH-sessie naar je beheerstation wordt verbroken.
