---
id: virtualisatie-numa-cpu-ready-overcommit-uitleg
title: NUMA, CPU Ready en CPU-overcommit bij virtualisatie
category: virtualisatie
subcategory: Performance en CPU
description: Legt uit hoe CPU-overcommit, CPU Ready, Co-Stop en NUMA de prestaties van virtuele machines bepalen en hoe je knelpunten meet.
kind: concept
platform: VMware ESXi / Proxmox VE / Hyper-V
difficulty: gevorderd
tech: [VMware ESXi, Proxmox VE, Hyper-V, Linux KVM]
tags: [numa, vnuma, cpu-ready, co-stop, cpu-overcommit, vcpu, pcpu, esxtop, scheduling, performance, virtualisatie]
wp: [P2-K1-W2, P2-K2-W1, P2-K2-W2]
related: [virtualisatie-ballooning-memory-overcommit-risicos, esxi-cli-esxcli-vim-cmd, proxmox-ve-basis-qm-pct, vsphere-concepten-esxi-vcenter]
status: general
source: VMware vSphere Resource Management Documentation | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
errorcodes: []
---

## Doel

Gebruik dit referentieartikel wanneer virtuele machines traag reageren terwijl het CPU-gebruik op de host of binnen het gastbesturingssysteem laag lijkt. Je leert hoe de hypervisor-scheduler werkt met CPU-overcommit, CPU Ready, Co-Stop en NUMA-architectuur.

## Kernbegrippen en richtwaarden

Bij CPU-overcommit wijs je meer virtuele CPU's (`vCPU`) toe aan VM's dan er fysieke cores (`pCPU`) in de server zitten. Omdat servers zelden tegelijk op 100% draaien, is een gematigde ratio normaal. Zodra te veel VM's tegelijk rekentijd vragen, ontstaan wachtrijen bij de hypervisor-scheduler.

Daarnaast gebruiken servers met meerdere fysieke processors **NUMA** (Non-Uniform Memory Access). Elke fysieke CPU-socket heeft eigen lokaal RAM-geheugen. Wanneer een VM meer vCPU's of geheugen krijgt dan in een enkele NUMA-node past, moet data over de tragere interconnect naar een andere socket (remote memory access).

| Metriek of begrip | Betekenis | Gezonde richtwaarde | Actie bij overschrijding |
| --- | --- | --- | --- |
| vCPU-tot-pCPU ratio | Verhouding toegewezen vCPU's t.o.v. fysieke cores | 2:1 tot 4:1 (algemeen), 1:1 (zware DB) | Overbodige vCPU's verlagen of host toevoegen |
| CPU Ready (`%RDY`) | Tijd dat een VM wil rekenen maar wacht op een vrije pCPU | Lager dan 5% per vCPU | vCPU-aantal verkleinen of workload spreiden |
| Co-Stop (`%CSTP`) | Wachttijd omdat meerdere vCPU's van een VM tegelijk moeten starten | Lager dan 3% | Oversized VM's terugbrengen naar minder vCPU's |
| CPU Steal (`%st` in Linux) | KVM-equivalent van CPU Ready gezien vanuit de gast-VM | Lager dan 5% | Host-overcommit verminderen |
| NUMA-node overschrijding | VM past niet binnen een fysieke socket of bijbehorend RAM | VM-vCPU's gelijk aan of kleiner dan cores per socket | vNUMA activeren of VM binnen een node houden |

> [!VERIFIEER] Exacte drempelwaarden voor `%RDY`, `%CSTP` en automatische vNUMA-activering (bijvoorbeeld vanaf meer dan 8 vCPU's in vSphere) verschillen per hypervisorversie en workloadtype. Controleer de documentatie van jouw ESXi-, Proxmox- of Hyper-V-versie.

## Meten en configureren

Controleer op een Linux/Proxmox-host eerst de fysieke NUMA-topologie en schakel vNUMA in voor grote VM's:

```bash safe
lscpu | grep -E "Socket|Core|NUMA"
numactl --hardware
```

```bash change admin
qm set 101 --cores 8 --sockets 2 --numa 1
```

Op een VMware ESXi-host bekijk je live `%RDY` en `%CSTP` in `esxtop` (druk na het starten op `c` voor CPU en `f` om velden toe te voegen):

```bash safe
esxtop -b -n 1 -d 2 > /tmp/esxtop-cpu.csv
```

## Voorbeeld

Op host `ESX-01.contoso.local` (`10.20.10.5`, twee sockets met elk 12 cores) klaagt het beheerteam over trage queries op `DB-01` (16 vCPU's) terwijl het gast-CPU-gebruik slechts 35% is. Een controle van de host laat hoge CPU Ready en Co-Stop zien:

```text output
HOST: ESX-01.contoso.local (10.20.10.5) - 2 sockets x 12 pCPU = 24 pCPU
VM-NAAM       vCPU   %USED   %RDY    %CSTP   NUMA-NODES
DB-01         16     34.2%   12.8%   4.6%    0,1 (remote access actief)
APP-01        8      22.5%   6.1%    1.2%    0
WEB-01        4      15.0%   1.4%    0.0%    1
```

Na het terugbrengen van `DB-01` naar 8 vCPU's (passend binnen een enkele NUMA-node van 12 cores) daalt `%RDY` naar 1.8% en `%CSTP` naar 0.1%, waardoor de reactietijd halveert.

## Veelvoorkomende fouten

- **VM's preventief te veel vCPU's geven**: meer vCPU's maakt een VM vaak trager omdat de scheduler steeds gelijktijdig vrije pCPU's moet vinden (`%CSTP` stijgt).
- **Hyper-Threading meetellen als volledige pCPU's**: logische threads geven grofweg 15% tot 30% extra capaciteit, geen verdubbeling van fysieke cores.
- **NUMA negeren bij geheugenintensieve VM's**: een VM met meer RAM dan een enkele NUMA-node veroorzaakt blijvende remote-geheugenvertraging.
- **Alleen het CPU-percentage in Windows Taakbeheer bekijken**: gast-OS-tools tonen geen hypervisor-wachttijd zoals CPU Ready.

## Controle achteraf

Controleer na het aanpassen van vCPU-aantallen of NUMA-instellingen of de wachttijden onder piekbelasting structureel laag blijven:

```bash safe
qm config 101 | grep -E "cores|sockets|numa"
mpstat -P ALL 2 3
```
---
id: virtualisatie-ballooning-memory-overcommit-risicos
title: Memory overcommit, ballooning en geheugenrisico's in hypervisors
category: virtualisatie
subcategory: Geheugenbeheer
description: Beschrijft hoe memory overcommit en memory ballooning werken, welke prestatierisico's optreden en hoe je kritieke VM's beschermt.
kind: concept
platform: VMware ESXi / Proxmox VE / Hyper-V
difficulty: gevorderd
tech: [VMware ESXi, Proxmox VE, Hyper-V, VirtIO Balloon]
tags: [memory-overcommit, ballooning, dynamic-memory, swapping, ksm, tps, geheugenbeheer, hypervisor, performance, virtualisatie]
wp: [P2-K1-W2, P2-K2-W1, P2-K2-W2]
related: [virtualisatie-numa-cpu-ready-overcommit-uitleg, virtualisatie-virtio-drivers-windows-vms-proxmox-kvm, proxmox-ve-basis-qm-pct, esxi-cli-esxcli-vim-cmd]
status: general
source: Proxmox VE Administration Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
errorcodes: []
---

## Doel

Gebruik dit artikel bij het ontwerpen of troubleshooten van hypervisor-hosts waarop het totaal aan toegewezen VM-geheugen het fysieke RAM nadert of overschrijdt. Je leert hoe ballooning werkt en wanneer je geheugenreserveringen moet afdwingen.

## Hoe memory overcommit en ballooning werken

Bij memory overcommit krijgen alle VM's samen meer geconfigureerd RAM dan fysiek op de host aanwezig is. Zolang niet alle VM's hun volledige geheugen actief gebruiken, gaat dit goed. Zodra het vrije hostgeheugen onder een drempel zakt, grijpt de hypervisor gefaseerd in.

**Memory ballooning** gebruikt een speciale driver in het gastbesturingssysteem (`vmmemctl` bij VMware, `virtio_balloon` bij Proxmox/KVM, of Dynamic Memory bij Hyper-V). De hypervisor laat de balloon-driver binnen de VM geheugen claimen. Het gast-OS denkt dat dit geheugen bezet is en geeft minst gebruikte pagina's vrij, waarna de hypervisor dat fysieke RAM aan een andere VM toewijst.

| Terugwinningstechniek | Werking | Prestatie-impact | Vereiste |
| --- | --- | --- | --- |
| KSM / TPS | Dubbele geheugenpagina's delen tussen VM's | Zeer laag | Standaard of expliciet ingeschakeld |
| Ballooning | Driver in gast-OS claimt ongebruikt RAM terug | Laag tot gemiddeld | Guest tools of VirtIO-balloon-driver |
| Memory Compression | Hypervisor comprimeert geheugenpagina's in RAM | Gemiddeld | ESXi geheugencompressie actief |
| Hypervisor Swapping | Hypervisor schrijft VM-RAM naar schijf | Zeer hoog (ernstige vertraging) | Swap-bestand of swap-partitie |

> [!VERIFIEER] De exacte geheugendrempels waarop KSM, ballooning of swapping starten (bijvoorbeeld 80% RAM-gebruik in Proxmox voor KSM en de Clear/Soft/Hard/Low-staten in ESXi) kunnen per versie en configuratie verschillen. Controleer altijd de actuele hypervisordocumentatie.

## Configureren van veilige geheugengrenzen

Stel in Proxmox VE voor kritieke VM's (zoals databases) een vast minimumgeheugen in of schakel ballooning volledig uit (`--balloon 0`):

```bash change admin
qm set 102 --memory 16384 --balloon 0
```

Voor test- of VDI-VM's stel je een minimum (`balloon`) en maximum (`memory`) in:

```bash change admin
qm set 103 --memory 8192 --balloon 4096
```

In Hyper-V configureer je Dynamic Memory met een veilig startup- en minimumgeheugen via PowerShell:

```powershell change admin
Set-VMMemory -VMName "APP-02" -DynamicMemoryEnabled $true -StartupBytes 4GB -MinimumBytes 2GB -MaximumBytes 8GB
```

## Voorbeeld

Op Proxmox-host `PVE-01.contoso.local` (`10.20.10.11`, 64 GB fysiek RAM) draait `SQL-01` samen met tien andere VM's (totaal 84 GB toegewezen). Tijdens een nachtelijke rapportage stijgt het geheugengebruik en trekt ballooning 6 GB weg bij `SQL-01`, waardoor Windows de eigen pagefile volschrijft:

```text output
HOST: PVE-01.contoso.local (10.20.10.11) - RAM: 61.2 GiB / 64.0 GiB (95.6%)
VMID  NAAM     MEM-MAX   MEM-ACTIEF   BALLOON-MIN   SWAP-HOST
102   SQL-01   16384M    10240M       4096M         1.8 GiB
103   APP-02   8192M     7980M        4096M         0.4 GiB
104   WEB-01   8192M     7650M        2048M         0.2 GiB
```

Door `SQL-01` op `--balloon 0` te zetten en niet-kritieke VM's naar `PVE-02.contoso.local` te verplaatsen, verdwijnt de hypervisor-swap volledig.

## Veelvoorkomende fouten

- **Ballooning aanzetten op databaseservers**: SQL Server, PostgreSQL en Exchange claimen bewust veel cachegeheugen; ballooning dwingt het gast-OS tot traag swappen naar schijf.
- **Geen HA-capaciteit meerekenen**: een cluster met 90% geheugenbezetting op twee nodes kan bij uitval van een node alle VM's niet zonder zware swapping herstarten.
- **Balloon-driver niet installeren**: zonder `virtio_balloon` of VMware Tools kan de hypervisor geen netjes geheugen terugvragen en valt direct terug op schadelijke hypervisor-swap.
- **Host-OS en ZFS ARC vergeten**: op Proxmox met ZFS gebruikt de ARC-cache zelf ook RAM; reserveer hiervoor expliciet geheugen.

## Controle achteraf

Controleer op de host het actuele geheugen- en swapgebruik en verifieer de balloon-instelling van de VM:

```bash safe
free -h
qm config 102 | grep -E "memory|balloon"
```
---
id: virtualisatie-thin-thick-provisioning-opslag
title: Thin en thick provisioning bij virtuele schijven en opslag
category: virtualisatie
subcategory: Opslagbeheer
description: Vergelijkt thin provisioning en thick provisioning voor virtuele schijven en legt uit hoe je overprovisioning bewaakt en vrije ruimte terugwint met TRIM/UNMAP.
kind: reference
platform: VMware ESXi / Proxmox VE / Hyper-V
difficulty: gemiddeld
tech: [VMware VMFS, Proxmox ZFS, LVM-Thin, Hyper-V VHDX]
tags: [thin-provisioning, thick-provisioning, eager-zeroed, lazy-zeroed, trim, unmap, discard, opslag, datastore, overprovisioning, vhdx, vmdk]
wp: [B1-K1-W2, P2-K1-W1, P2-K2-W1]
related: [iscsi-nas-san-concepten, raid-niveaus-0-1-5-6-10-vergelijking, proxmox-storage-netwerk-cluster, hyperv-vm-aanmaken-powershell]
status: general
source: VMware vSphere Storage Guide | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
errorcodes: []
---

## Doel

Gebruik dit referentieoverzicht wanneer je virtuele schijven aanmaakt op ESXi, Proxmox VE of Hyper-V en de afweging maakt tussen maximale opslagefficientie (thin) en gegarandeerde capaciteit of voorspelbare schrijfprestaties (thick).

## Vergelijking van provisioning-typen

Bij **thin provisioning** groeit het schijfbestand of volume pas mee zodra het gastbesturingssysteem daadwerkelijk blokken beschrijft. Bij **thick provisioning** wordt de volledige schijfgrootte direct op de opslag gereserveerd.

| Type | Directe ruimteclaim | Eerste schrijfactie | Overprovisioning mogelijk | Typische toepassing |
| --- | --- | --- | --- | --- |
| Thin (VMDK / LVM-Thin / ZFS / Dynamic VHDX) | Alleen geschreven data | Blokken worden on-demand toegewezen | Ja (vereist monitoring) | Algemene VM's, testomgevingen, VDI |
| Thick Lazy Zeroed (ESXi) | Volledige capaciteit | Blokken worden bij eerste schrijf gewist | Nee | Standaard productieservers zonder cluster-lock |
| Thick Eager Zeroed / Fixed VHDX | Volledige capaciteit | Vooraf volledig met nullen gevuld | Nee | Zware databases, geclusterde schijven, lage latency |

> [!VERIFIEER] Ondersteuning voor automatische UNMAP/TRIM verschilt per bestandssysteem en storage-laag (VMFS-6 doet automatisch asynchrone UNMAP, terwijl LVM-Thin, ZFS en iSCSI-arrays expliciete `discard`-instellingen vereisen). Controleer de documentatie van jouw hypervisor en SAN/NAS-leverancier.

## Ruimte terugwinnen en schijven configureren

Wanneer je bestanden verwijdert in een VM met thin provisioning, krimpt de virtuele schijf niet vanzelf. Het gast-OS moet met `TRIM`/`UNMAP` melden welke blokken vrij zijn.

Schakel in Proxmox VE `discard=on` in op de virtuele SCSI-schijf en draai daarna `fstrim` in Linux (of Optimaliseren in Windows):

```bash change admin
qm set 104 --scsi0 local-lvm:vm-104-disk-0,discard=on,ssd=1
```

In een Linux-gast-VM geef je ongebruikte blokken terug met:

```bash change admin
fstrim -av
```

Op Hyper-V maak je expliciet een vaste (thick) of dynamische (thin) VHDX-schijf aan:

```powershell change admin
New-VHD -Path "D:\VMs\SRV-01\data.vhdx" -SizeBytes 200GB -Fixed
New-VHD -Path "D:\VMs\SRV-01\temp.vhdx" -SizeBytes 100GB -Dynamic
```

## Voorbeeld

Op Proxmox-node `PVE-01.contoso.local` (`10.20.10.20`) is een LVM-Thin pool (`data`) van 1 TB voor 86% gevuld terwijl de virtuele schijven samen 1.6 TB zijn toegewezen. Na het activeren van `discard=on` en uitvoeren van `fstrim -av` op `SRV-01` komt direct 185 GB vrij:

```text output
# Controle voor fstrim op PVE-01.contoso.local
LV              VG   Attr       LSize   Pool Origin Data%
data            pve  twi-aotz-- 1.00t               86.42
vm-104-disk-0   pve  Vwi-aotz-- 500.00g data        74.10

# Uitvoer binnen gast-VM SRV-01.contoso.local
/: 185.3 GiB (198964379648 bytes) trimmed on /dev/sda2

# Controle na fstrim op PVE-01.contoso.local
LV              VG   Attr       LSize   Pool Origin Data%
data            pve  twi-aotz-- 1.00t               68.15
vm-104-disk-0   pve  Vwi-aotz-- 500.00g data        37.04
```

## Veelvoorkomende fouten

- **Datastore of thin pool tot 100% laten vollopen**: zodra een thin pool vol raakt, pauzeren alle VM's op die opslag direct met risico op bestandssysteemcorruptie.
- **Snapshots vergeten bij capaciteitsplanning**: snapshots groeien bij elke schrijfactie en kunnen een thin-opslag onverwacht vullen.
- **Discard vergeten aan te zetten op de virtuele controller**: zonder VirtIO SCSI + `discard=on` negeert de hypervisor TRIM-commando's uit het gast-OS.
- **Zware database zonder ruimtegarantie op thin-opslag zetten**: bij plotselinge loggroei kan de hele datastore volraken.

## Controle achteraf

Controleer de actuele vullingsgraad van thin pools of datastores en stel monitoring-alerts in op 75% (waarschuwing) en 85% (kritiek):

```bash safe
lvs -o lv_name,vg_name,lv_size,data_percent
zfs list -o name,used,avail,refer
```
---
id: virtualisatie-virtio-drivers-windows-vms-proxmox-kvm
title: VirtIO-drivers installeren voor Windows-VMs op Proxmox en KVM
category: virtualisatie
subcategory: KVM en Drivers
description: Stappenplan om paravirtuele VirtIO-drivers en de QEMU Guest Agent correct te installeren op Windows-VMs binnen Proxmox VE en KVM.
kind: procedure
platform: Proxmox VE / Linux KVM / Windows Server 2022/2025
difficulty: gemiddeld
tech: [Proxmox VE, KVM, QEMU, VirtIO, Windows Server]
tags: [virtio, virtio-win, proxmox, kvm, qemu-guest-agent, windows-vm, viostor, vioscsi, netkvm, balloon, drivers, paravirtualisatie]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W1]
related: [proxmox-ve-basis-qm-pct, kvm-libvirt-virsh-basis, virtualisatie-ballooning-memory-overcommit-risicos, virtualisatie-thin-thick-provisioning-opslag]
status: practice
source: Proxmox VE Windows VirtIO Drivers Wiki | https://pve.proxmox.com/wiki/Windows_VirtIO_Drivers | unverified | niet live gecontroleerd (2026-12)
errorcodes: []
---

## Doel

Gebruik deze procedure bij het installeren of optimaliseren van Windows Server- of Windows 11-VM's op Proxmox VE of Linux KVM. Met VirtIO-drivers voorkom je trage hardware-emulatie (zoals IDE of Intel E1000) en krijg je volledige schijf- en netwerkdoorvoer plus schone shutdowns via de QEMU Guest Agent.

## Overzicht van benodigde VirtIO-drivers

Windows bevat standaard geen stuurprogramma's voor VirtIO-apparaten. Daarom koppel je tijdens de installatie de officiele `virtio-win.iso` als tweede CD-ROM naast de Windows-ISO.

| Apparaat in Proxmox/KVM | Driver-map op `virtio-win.iso` | Functie |
| --- | --- | --- |
| VirtIO SCSI Single (`virtio-scsi-single`) | `vioscsi` | Beste schijfprestaties plus TRIM/discard-ondersteuning |
| VirtIO Block (`virtio0`) | `viostor` | Alternatieve paravirtuele schijfcontroller |
| VirtIO Netwerk (`virtio`) | `NetKVM` | 10 Gbps+ netwerkdoorvoer met lage CPU-belasting |
| Memory Ballooning | `Balloon` | Geheugenrapportage en dynamisch geheugenbeheer |
| QEMU Guest Agent (`agent=1`) | `vioserial` + `guest-agent` | Schone shutdown, IP-weergave en VSS-snapshots |

> [!VERIFIEER] De exacte mapnamen voor de nieuwste Windows-versies (zoals `2k22`, `2k25` of `w11`) op `virtio-win.iso` worden door Fedora/Red Hat regelmatig bijgewerkt. Controleer de meest recente stabiele release op de Fedora People-downloadpagina.

## Procedure op Proxmox VE

1. Maak de VM aan met VirtIO SCSI Single, VirtIO-netwerkkaart, QEMU Guest Agent en beide ISO-bestanden gekoppeld:

```bash change admin
qm create 105 --name WIN-SRV01 --machine q35 --bios ovmf --cpu host --cores 4 --memory 8192 --net0 virtio,bridge=vmbr0 --scsihw virtio-scsi-single --scsi0 local-lvm:80,discard=on,iothread=1 --agent enabled=1
qm set 105 --ide2 local:iso/WinServer2022.iso,media=cdrom
qm set 105 --ide3 local:iso/virtio-win.iso,media=cdrom
```

2. Start de VM en kies tijdens Windows Setup bij de schijfkeuze voor **Load driver** (Stuurprogramma laden).
3. Blader op de VirtIO-CD naar `vioscsi\2k22\amd64` (of `2k25\amd64` voor Server 2025) en installeer de **Red Hat VirtIO SCSI pass-through controller**. De virtuele schijf verschijnt nu.
4. Installeer desgewenst direct `NetKVM\2k22\amd64` zodat de netwerkadapter meteen werkt.
5. Voer na de eerste aanmelding in Windows op de VirtIO-CD het installatiepakket `virtio-win-gt-x64.msi` uit en daarna `guest-agent\qemu-ga-x86_64.msi`.

## Voorbeeld

Na het voltooien van de installatie op `WIN-SRV01.contoso.local` (`10.20.10.30`) communiceert Proxmox-host `PVE-01` direct met de QEMU Guest Agent om het IP-adres en de schijfstatus uit te lezen:

```text output
root@PVE-01:~# qm agent 105 ping
root@PVE-01:~# qm agent 105 network-get-interfaces
[
   {
      "hardware-address" : "bc:24:11:4a:90:12",
      "ip-addresses" : [
         {
            "ip-address" : "10.20.10.30",
            "ip-address-type" : "ipv4",
            "prefix" : 24
         }
      ],
      "name" : "Ethernet"
   }
]
```

## Veelvoorkomende fouten

- **Geen schijf zichtbaar tijdens Windows Setup**: `vioscsi` (of `viostor`) is nog niet geladen via **Load driver**, of de verkeerde Windows-versiemap is gekozen.
- **Boot-BSOD (`INACCESSIBLE_BOOT_DEVICE`) na omzetten van SATA/IDE naar VirtIO**: een bestaande Windows-VM heeft de VirtIO-driver nog niet in de boot-keten; koppel eerst een tijdelijke kleine VirtIO-schijf zodat Windows de driver installeert voordat je de systeemschijf omzet.
- **Guest Agent staat wel aan in Proxmox maar reageert niet**: zowel de `vioserial`-driver als de Windows-service `QEMU Guest Agent` moeten actief zijn.
- **Vergeten de ISO's te ontkoppelen na installatie**: gekoppelde lokale ISO's blokkeren live migratie naar andere cluster-nodes.

## Controle achteraf

Controleer in Windows via PowerShell of alle VirtIO-drivers zonder fouten zijn geladen en of de Guest Agent-service draait:

```powershell safe
Get-PnpDevice -FriendlyName "*Red Hat*","*VirtIO*" | Select-Object Status, Class, FriendlyName
Get-Service -Name "QEMU-GA"
```
---
id: virtualisatie-gpu-passthrough-vgpu-concept
title: GPU Passthrough (VFIO) en vGPU-concepten bij virtualisatie
category: virtualisatie
subcategory: Hardware en Acceleratie
description: Legt het verschil uit tussen PCIe GPU Passthrough (VFIO) en vGPU, inclusief hardware-eisen zoals IOMMU, licenties en typische beperkingen.
kind: concept
platform: Proxmox VE / VMware ESXi / Linux KVM
difficulty: gevorderd
tech: [VFIO, IOMMU, NVIDIA vGPU, Proxmox VE, PCIe Passthrough]
tags: [gpu-passthrough, vgpu, vfio, iommu, vt-d, amd-vi, sriov, pcie, virtualisatie, vdi, ai-workload, proxmox]
wp: [P2-K1-W1, P2-K1-W2, P2-K2-W1]
related: [virtualisatie-numa-cpu-ready-overcommit-uitleg, proxmox-ve-basis-qm-pct, kvm-libvirt-virsh-basis, vsphere-concepten-esxi-vcenter]
status: general
source: Proxmox VE PCI(e) Passthrough Documentation | https://pve.proxmox.com/wiki/PCI_Passthrough | unverified | niet live gecontroleerd (2026-12)
errorcodes: []
---

## Doel

Gebruik dit artikel wanneer je grafische rekenkracht (voor CAD, VDI, video-encoding of AI-inferentie) beschikbaar wilt maken in virtuele machines. Je leert wanneer je kiest voor exclusieve GPU Passthrough en wanneer een gedeelde vGPU-oplossing nodig is.

## GPU Passthrough versus vGPU

Standaard krijgen VM's een eenvoudige geemuleerde videokaart zonder 3D- of CUDA-acceleratie. Om een fysieke GPU direct door de VM te laten gebruiken bestaan twee hoofdtechnieken:

- **PCIe GPU Passthrough (VFIO / DirectPath I/O)**: de hypervisor ontkoppelt de volledige fysieke GPU van de host en koppelt deze via **IOMMU** (`Intel VT-d` of `AMD-Vi`) exclusief aan een enkele VM. De VM gebruikt de normale leveranciersdriver.
- **vGPU (Virtual GPU)**: een ondersteunde datacenter-GPU wordt opgesplitst in meerdere geisoleerde virtuele GPU-profielen (via een hypervisor-driver of SR-IOV), zodat meerdere VM's tegelijk een deel van het VRAM en de rekenkernen delen.

| Kenmerk | PCIe GPU Passthrough | Datacenter vGPU (bijv. NVIDIA vGPU) |
| --- | --- | --- |
| Toewijzing | 1 fysieke GPU naar 1 VM | 1 fysieke GPU gedeeld over meerdere VM's |
| Hardware-eisen | CPU/moederbord met VT-d of AMD-Vi en schone IOMMU-groepen | Specifieke datacenter-GPU (bijv. L4, L40S, A16) + IOMMU |
| Licenties | Geen extra GPU-virtualisatielicentie nodig | Betaalde per-gebruiker of per-VM vGPU-licentie + licentieserver |
| Live migratie (vMotion) | Niet ondersteund (VM is fysiek gebonden aan host) | Ondersteund bij geschikte hypervisor en licentie |
| Typische toepassing | AI-trainingsnode, enkele CAD/render-server, lab | Grootschalige VDI-omgeving, gedeelde grafische werkplekken |

> [!VERIFIEER] Ondersteunde GPU-modellen, licentietiers (zoals NVIDIA vPC, vWS en vCS) en SR-IOV-compatibiliteit veranderen per driver- en hypervisorrelease. Controleer altijd de actuele Hardware Compatibility List (HCL) van de leverancier.

## Basisconfiguratie voor PCIe Passthrough op Proxmox/KVM

1. Schakel in het BIOS/UEFI **Intel VT-d** (of **AMD-Vi / SVM**) en **Above 4G Decoding** in.
2. Activeer IOMMU in de Linux-kernelparameters (GRUB `/etc/default/grub` of systemd-boot `/etc/kernel/cmdline`) en laad de VFIO-modules:

```ini change
# In /etc/default/grub (voor Intel-CPU; gebruik amd_iommu=on bij AMD)
GRUB_CMDLINE_LINUX_DEFAULT="quiet intel_iommu=on iommu=pt"
```

```bash change admin
printf "vfio\nvfio_iommu_type1\nvfio_pci\n" >> /etc/modules
update-grub
update-initramfs -u -k all
```

3. Koppel na een herstart het PCI-adres van de GPU (bijv. `0000:41:00`) aan de VM met machine-type `q35`:

```bash change admin
qm set 110 --machine q35 --hostpci0 0000:41:00,pcie=1,x-vga=1
```

## Voorbeeld

Op server `GPU-HOST01.contoso.local` (`10.20.10.40`) wordt gecontroleerd of de NVIDIA L4 in een eigen IOMMU-groep zit en door `vfio-pci` is overgenomen voordat deze aan `VDI-01` (VM 110) wordt gekoppeld:

```text output
root@GPU-HOST01:~# lspci -nnk -s 41:00
41:00.0 3D controller [0302]: NVIDIA Corporation AD104GL [L4] [10de:27b8] (rev a1)
        Subsystem: NVIDIA Corporation Device [10de:16da]
        Kernel driver in use: vfio-pci
        Kernel modules: nouveau

IOMMU Group 42:
        41:00.0 3D controller [0302]: NVIDIA Corporation AD104GL [L4] [10de:27b8]
```

## Veelvoorkomende fouten

- **IOMMU-groep gedeeld met andere PCIe-apparaten**: als de GPU in dezelfde IOMMU-groep zit als een netwerk- of SATA-controller, kun je de GPU niet veilig loskoppelen zonder de host te destabiliseren.
- **Host-driver (`nouveau` of `nvidia`) laadt eerder dan `vfio-pci`**: blacklist de GPU-driver op de host en bind het PCI-ID expliciet aan `vfio-pci`.
- **Verwachten dat HA en live migratie blijven werken bij passthrough**: een VM met directe GPU-passthrough kan niet live migreren en start alleen op een andere host als daar identieke hardware aanwezig is.
- **Consumentenkaart inzetten voor vGPU**: reguliere GeForce-kaarten ondersteunen geen officiele vGPU-profielen en mogen volgens de licentievoorwaarden niet als vGPU worden gedeeld.

## Controle achteraf

Verifieer op de host dat IOMMU actief is en controleer binnen de gast-VM of de GPU correct wordt herkend:

```bash safe
dmesg | grep -iE "DMAR|IOMMU"
lspci -nnk | grep -A 3 -iE "VGA|3D"
```
