---
id: virt-perf-cpu-ready-steal-time-vergelijken
title: CPU Ready, CPU Wait en CPU Steal vergelijken en oplossen
category: virtualisatie
subcategory: Prestaties en Capaciteit
description: Uitleg en diagnose van CPU-wachttijd door overcommit op VMware vSphere (CPU Ready), Hyper-V (CPU Wait) en Linux/KVM (CPU Steal).
kind: troubleshooting
platform: VMware vSphere 8 / Hyper-V / Linux KVM
difficulty: gevorderd
tech: [VMware vSphere, Hyper-V, KVM]
tags: [cpu-ready, cpu-wait, cpu-steal, esxtop, mpstat, overcommit, numa, prestaties, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-numa-cpu-ready-overcommit-uitleg, vsphere-performance-troubleshooting-esxtop, virt-diag-datastore-latency-noisy-neighbor, vm-troubleshooting]
status: practice
errorcodes: []
source: VMware vSphere Performance Best Practices | https://docs.vmware.com/en/VMware-vSphere/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Herkennen wanneer een VM traag reageert door CPU-contentie op de hypervisor in plaats van door gebrek aan rekenkracht binnen het gast-OS. Door CPU Ready (VMware), CPU Wait (Hyper-V) en CPU Steal (KVM/Linux) correct te meten en te interpreteren voorkom je dat je onnodig extra vCPU's toekent die het probleem juist verergeren.

## Architectuur en kernbegrippen

Wanneer meer virtuele CPU's (vCPU's) actief willen rekenen dan er fysieke cores (pCPU's) beschikbaar zijn, plaatst de hypervisor-scheduler de VM kort in een wachtrij. Vanuit het gast-OS lijkt de CPU soms normaal belast, terwijl interactieve sessies en databases merkbaar haperen. Bij VM's met veel vCPU's speelt daarnaast co-scheduling mee: de hypervisor moet meerdere fysieke cores tegelijk vrijmaken, wat de wachttijd sterk verhoogt.

| Hypervisor | Metriek | Waar meten | Gezond | Waarschuwing / Kritiek |
| --- | --- | --- | --- | --- |
| VMware ESXi | `%RDY` / `%CSTP` | `esxtop` (toets `c`), vCenter Performance | `< 5%` per vCPU (`%CSTP < 3%`) | `5–10%` aandacht, `> 10%` merkbaar traag |
| Microsoft Hyper-V | `CPU Wait Time Per Dispatch` | Performance Monitor / `Get-Counter` | `< 50.000 ns` (`< 0,05 ms`) | `> 100.000 ns` (`> 0,1 ms`) contentie |
| Linux KVM / Proxmox | `%st` (Steal Time) | `mpstat`, `top`, `vmstat` binnen Linux-gast | `< 3%` | `5–10%` overcommit, `> 10%` ernstige vertraging |
| Host-algemeen | vCPU:pCPU-ratio | Host-inventaris / Cluster-overzicht | `3:1` tot `4:1` (productie) | `> 6:1` bij actieve workloads |

## Configuratie en commando's

Controleer op een ESXi-host live de `%RDY`- en `%CSTP`-waarden per VM (druk op `c` voor CPU en `V` voor alleen VM's, of gebruik batchmodus):

```bash safe
esxtop -b -d 2 -n 5 > /tmp/esxtop-cpu.csv
```

Meet op een Hyper-V-host de wachttijd per dispatch voor alle virtuele processors via PowerShell:

```powershell safe
Get-Counter '\Hyper-V Hypervisor Virtual Processor(*)\CPU Wait Time Per Dispatch' -SampleInterval 2 -MaxSamples 5
```

Controleer binnen een Linux-VM op KVM of Proxmox de steal-time (`%steal`) per seconde en bekijk op de KVM-host de vCPU-verdeling:

```bash safe
mpstat 1 5
virsh vcpuinfo vm-app01
```

Verlaag bij structurele overcommit het aantal vCPU's van een overgedimensioneerde VM op Proxmox (na uitschakelen of met hot-unplug ondersteuning) en stel indien nodig CPU-shares of -limieten bij:

```bash change admin
qm set 105 --cores 4 --sockets 1
```

## Voorbeeld

Uitvoer van `mpstat 1 5` binnen een Linux-VM op een overbelaste KVM-host waarbij `%steal` oploopt tot boven 12%:

```text output
Linux 6.8.0-45-generic (app01)  10-12-2026  _x86_64_  (8 CPU)

14:12:01     CPU    %usr   %nice    %sys %iowait    %irq   %soft  %steal  %guest  %gnice   %idle
14:12:02     all   21.40    0.00    4.12    1.05    0.00    0.35   12.84    0.00    0.00   60.24
14:12:03     all   19.85    0.00    3.90    0.80    0.00    0.25   14.10    0.00    0.00   61.10
14:12:04     all   22.10    0.00    4.05    0.95    0.00    0.30   11.95    0.00    0.00   60.65
Average:     all   21.12    0.00    4.02    0.93    0.00    0.30   12.96    0.00    0.00   60.67
```

## Veelvoorkomende fouten

- **Extra vCPU's toekennen aan een trage VM**: Meer vCPU's verhogen de co-scheduling-druk (`%CSTP`) en verergeren CPU Ready op zowel deze VM als de buur-VM's.
- **CPU-limieten (`Limit` in MHz of `cpulimit`) vergeten**: Een vergeten CPU-limiet veroorzaakt hoge `%MLMTD` (ESXi) of kunstmatige throttling, ook wanneer de host verder rustig is.
- **vCenter-waarden in milliseconden verkeerd omrekenen**: In vCenter wordt CPU Ready over een 20-secondeninterval in milliseconden getoond; deel door `200` voor het percentage (bijv. `1000 ms = 5%`).
- **Power management op BIOS-niveau op Power Saver laten staan**: Energiebesparende CPU-frequenties verlagen de daadwerkelijke verwerkingssnelheid en laten wachtrijen sneller oplopen.

## Controle achteraf

- `%RDY` blijft op ESXi onder 5% per vCPU en `%CSTP` blijft onder 3% tijdens piekuren.
- `%steal` in `mpstat` daalt structureel onder 3% op Linux-gasten.
- Op Hyper-V blijft `CPU Wait Time Per Dispatch` onder `50.000 ns` en zijn VM's gelijkmatig over clusterhosts verdeeld.

---
id: virt-perf-memory-balloon-swap-compression
title: Geheugendruk op hypervisors herkennen: Ballooning, TPS, Compression en Host Swap
category: virtualisatie
subcategory: Prestaties en Capaciteit
description: Overzicht van geheugenbeheermechanismen op hypervisors en hoe je geheugendruk tijdig herkent voordat host-swapping optreedt.
kind: concept
platform: VMware vSphere 8 / Proxmox VE 8 / Hyper-V
difficulty: gevorderd
tech: [VMware vSphere, Proxmox VE, Hyper-V]
tags: [memory-ballooning, tps, memory-compression, host-swap, ksm, dynamic-memory, overcommit, geheugendruk]
wp: [B1-K2-W1, P2-K2-W1]
related: [virtualisatie-ballooning-memory-overcommit-risicos, vsphere-performance-troubleshooting-esxtop, virt-perf-cpu-ready-steal-time-vergelijken, vm-troubleshooting]
status: practice
errorcodes: []
source: VMware vSphere Resource Management Guide | https://docs.vmware.com/en/VMware-vSphere/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen in welke volgorde hypervisors geheugen terugwinnen bij geheugen-overcommit en aan welke signalen je herkent dat een host richting prestatie-afbraak gaat. Zodra een hypervisor overschakelt op host-level swapping daalt de responsiviteit van VM's dramatisch.

## Architectuur en kernbegrippen

Hypervisors gebruiken een getrapte strategie om fysiek RAM te delen tussen VM's. Eerst worden lichte, nauwelijks merkbare technieken ingezet zoals page sharing (TPS op ESXi, KSM op KVM). Loopt het vrije geheugen verder terug, dan vraagt de hypervisor via een balloon-driver geheugen terug aan het gast-OS. Pas in noodgevallen comprimeert de hypervisor geheugenpagina's of schrijft deze weg naar schijf (host swap), wat duizenden keren trager is dan RAM.

| Mechanisme | Hypervisor-equivalent | Werking | Prestatie-impact |
| --- | --- | --- | --- |
| Page Sharing | TPS (ESXi), KSM (KVM/Proxmox) | Dedupliceert identieke 4 KB-geheugenpagina's | Laag (lichte CPU-overhead) |
| Ballooning | `vmmemctl` (ESXi), `virtio_balloon` (KVM), Dynamic Memory (Hyper-V) | Gast-driver claimt ongebruikt RAM en geeft dit vrij aan de host | Laag tot gemiddeld (hoog als gast zelf gaat swappen) |
| Memory Compression | ESXi Compression Cache, Linux `zswap` | Comprimeert pagina's in RAM in plaats van naar schijf | Gemiddeld (sneller dan disk swap) |
| Host Swap | `.vswp` (ESXi), Linux swap-partitie (KVM) | Schrijft VM-geheugen direct naar datastore of host-schijf | Zeer hoog (ernstige latency en timeouts) |

## Configuratie en commando's

Controleer op een ESXi-host de geheugenstatus (kijk in `esxtop` onder toets `m` naar `MCTLSZ` voor ballooning, `SWCUR` en `SWR/s` voor swap, en `ZIP/s` voor compressie):

```bash safe
esxtop -b -d 2 -n 3 > /tmp/esxtop-mem.csv
vsish -e get /memory/comprehensive
```

Controleer op een Proxmox VE-host het KSM-geheugengebruik en de swap-activiteit van de host:

```bash safe
free -h
grep -H . /sys/kernel/mm/ksm/pages_shared /sys/kernel/mm/ksm/pages_sharing
vmstat 1 5
```

Controleer op Hyper-V per VM het toegewezen geheugen versus de actuele vraag (*Memory Demand*) via PowerShell:

```powershell safe
Get-VM | Select-Object Name, DynamicMemoryEnabled, MemoryAssigned, MemoryDemand, MemoryStatus | Format-Table -AutoSize
```

Beperk geheugen-overcommit voor een kritieke database-VM op Proxmox door ballooning uit te schakelen en vast geheugen te reserveren:

```bash change admin
qm set 110 --memory 16384 --balloon 0
```

## Voorbeeld

Uitvoer van `Get-VM` geheugencontrole op een Hyper-V-host waar één VM onder geheugendruk staat (`Low`):

```text output
Name        DynamicMemoryEnabled MemoryAssigned MemoryDemand MemoryStatus
----        -------------------- -------------- ------------ ------------
DC01                        True     4294967296   3124756480 OK
SQL01                      False    17179869184  16106127360 OK
APP02                       True     8589934592  10737418240 Low
WEB01                       True     4294967296   2894069760 OK
```

## Veelvoorkomende fouten

- **Balloon-driver ontbreekt in het gast-OS**: Zonder VMware Tools of `virtio_balloon` kan de hypervisor niet netjes geheugen terugvragen en valt direct terug op host swapping.
- **Database-VM's (SQL, PostgreSQL, Java) met ballooning draaien**: Databases vullen bewust bijna al het beschikbare RAM als buffer cache; ballooning dwingt het gast-OS om actieve databasepagina's te swappen.
- **Alleen kijken naar gemiddeld RAM-gebruik op clusterniveau**: Een cluster van 3 nodes op 75% gemiddeld kan bij uitval van één node (N+1) direct boven 100% uitkomen en massaal gaan swappen.
- **Geen geheugenlimiet of verkeerde reservatie**: Een vergeten *Memory Limit* op ESXi dwingt een individuele VM om te balloonen of te swappen terwijl de host voldoende vrij RAM heeft.

## Controle achteraf

- `SWR/s` en `SWW/s` (ESXi) of `si`/`so` in `vmstat` (KVM/Proxmox) blijven op `0` tijdens normale belasting.
- `MCTLSZ` (ballooning) blijft nul of minimaal voor productie-VM's en kritieke workloads hebben een vaste geheugenreservatie.
- Bij simulatie van één uitgevallen clusterhost (N-1) blijft het totale geheugengebruik onder 85% van de overgebleven capaciteit.

---
id: virt-perf-storage-queue-depth-latency
title: Storage-prestaties op hypervisors: Queue Depth, IOPS versus Throughput en latency
category: virtualisatie
subcategory: Opslag
description: Technische uitleg van storage-latency, queue depth, IOPS en throughput op hypervisors met praktische drempelwaarden en meetcommando's.
kind: concept
platform: VMware vSphere 8 / Proxmox VE 8 / Linux KVM
difficulty: gevorderd
tech: [VMware vSphere, Proxmox VE, SAN/NVMe]
tags: [storage-latency, queue-depth, iops, throughput, davgrcmd, kavgrcmd, esxtop, iostat, fio]
wp: [B1-K2-W1, P2-K2-W1]
related: [virtualisatie-storage-iops-latency-vm-traag-diagnosepad, virt-diag-datastore-latency-noisy-neighbor, vsphere-performance-troubleshooting-esxtop]
status: practice
errorcodes: []
source: VMware vSphere Storage Guide | https://docs.vmware.com/en/VMware-vSphere/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe IOPS, throughput, blocksize en Queue Depth samen de storage-latency bepalen in een virtualisatieomgeving. Hiermee herken je snel of vertraging ontstaat in de VM-queue, de hypervisor-HBA of het onderliggende storage-array.

## Architectuur en kernbegrippen

Storage-prestaties draaien om de balans tussen drie grootheden: **IOPS** (aantal lees-/schrijfacties per seconde, vooral bepalend bij kleine random blocks van 4–16 KB zoals databases), **Throughput** (MB/s, bepalend bij grote sequentiële blocks van 64 KB–1 MB zoals back-ups) en **Latency** (reactietijd per I/O in milliseconden). De relatie volgt grofweg: `Throughput = IOPS × Blocksize`.

De **Queue Depth** bepaalt hoeveel gelijktijdige I/O-verzoeken in behandeling mogen zijn op de virtuele schijfcontroller, de fysieke HBA en de SAN-LUN. Wanneer het aantal openstaande I/O's de beschikbare Queue Depth overschrijdt, ontstaan wachttijden in de kernel (`KAVG`) nog voordat het verzoek het storage-array bereikt (`DAVG`).

| Metriek | Betekenis | Gezond (SSD / NVMe) | Waarschuwing / Kritiek |
| --- | --- | --- | --- |
| `DAVG/cmd` (ESXi) | Device latency (netwerk + storage-array) | `< 2 ms` (NVMe `< 1 ms`) | `> 5 ms` aandacht, `> 15 ms` traag |
| `KAVG/cmd` (ESXi) | Kernel latency (wachtrij in hypervisor) | `< 1 ms` (`0.0–0.5 ms`) | `> 2 ms` duidt op volle Queue Depth |
| `GAVG/cmd` (ESXi) | Totale gast-latency (`DAVG + KAVG`) | `< 5 ms` | `> 10 ms` merkbaar, `> 20 ms` timeouts |
| `await` (Linux `iostat`) | Gemiddelde I/O-wacht- en servicetijd | `< 5 ms` | `> 10 ms` op SSD/NVMe is afwijkend |
| `aqu-sz` (Linux `iostat`) | Gemiddelde wachtrijlengte op het device | Passend bij NVMe/SSD | Langdurig hoog + hoge `await` = verzadiging |

## Configuratie en commando's

Bekijk op ESXi de actuele Queue Depth van een storage-device en inspecteer live latency via `esxtop` (toetsen `d`, `u` of `v`):

```bash safe
esxcli storage core device list -d naa.6000c29a1b2c3d4e
esxcli storage core device queueinfo get -d naa.6000c29a1b2c3d4e
```

Meet op een Proxmox- of KVM-host realtime IOPS, throughput, `await` en `aqu-sz` per blokapparaat:

```bash safe
iostat -xz 2 5
```

Voer op een test-datastore of test-VM een gecontroleerde 4K random lees-/schrijftest uit met `fio` (gebruik altijd een los testbestand, nooit een raw productiedisk):

```bash change admin
fio --name=randrw-4k --filename=/var/tmp/fio-test.bin --size=2G --rw=randrw --rwmixread=70 --bs=4k --ioengine=libaio --iodepth=32 --direct=1 --runtime=30 --group_reporting
```

## Voorbeeld

Uitvoer van `iostat -xz 2 1` op een KVM-host waarbij `nvme0n1` gezond is (`await` 0,68 ms) en `sdb` overbelast raakt (`await` 28,45 ms, `%util` 99,2%):

```text output
Device            r/s     rkB/s   r_await    w/s     wkB/s   w_await  aqu-sz  %util
nvme0n1        412.50  16500.00      0.42 185.00   7400.00      1.25    0.40   8.40
sdb            190.00  12160.00     24.10 310.00  19840.00     31.12   14.22  99.20
```

## Veelvoorkomende fouten

- **IOPS en throughput door elkaar halen**: Een back-upjob met 1 MB-blokken kan een 10 GbE iSCSI-link volledig verzadigen met slechts 1.000 IOPS, terwijl een database bij 4 KB-blokken amper 40 MB/s verbruikt maar 10.000 IOPS vraagt.
- **Default Queue Depth op HBA of LUN niet afstemmen**: Een standaard `DSNRO` (ESXi) van 32 per LUN kan bij tientallen actieve VM's op één datastore zorgen voor hoge `KAVG`-wachttijden terwijl het SAN nog capaciteit over heeft.
- **Testen met gebufferde I/O (zonder `--direct=1`)**: Zonder Direct I/O meet je het page cache van het host-RAM in plaats van de echte schijfprestaties.
- **Latency gemiddeld over 24 uur bekijken**: Korte pieken van 40 ms tijdens een database-checkpoint of back-up verdwijnen in een daggemiddelde maar veroorzaken wel applicatie-timeouts.

## Controle achteraf

- `DAVG/cmd` en `await` blijven op SSD/NVMe-opslag tijdens piekbelasting onder `5 ms`.
- `KAVG/cmd` blijft rond `0 ms`, wat bevestigt dat verzoeken niet ophopen in de hypervisor-queue.
- Verwijder na benchmarken altijd het tijdelijke testbestand (`/var/tmp/fio-test.bin`).

---
id: virt-perf-virtio-vs-vmxnet3-vs-e1000
title: Virtuele netwerkkaarten vergelijken: vmxnet3, virtio-net en Synthetic NIC versus e1000
category: virtualisatie
subcategory: Prestaties en Capaciteit
description: Vergelijking tussen paravirtuele netwerkadapters (vmxnet3, virtio-net, Hyper-V Synthetic) en geëmuleerde adapters (e1000, RTL8139) op prestaties en CPU-belasting.
kind: reference
platform: VMware vSphere 8 / Proxmox VE 8 / Hyper-V
difficulty: gemiddeld
tech: [VMware vSphere, KVM, Hyper-V]
tags: [vmxnet3, virtio-net, e1000, synthetic-nic, paravirtualisatie, rss, tso, netwerkprestaties]
wp: [B1-K2-W1, P2-K1-W2]
related: [virt-diag-guest-agent-tools-reageert-niet, vsphere-vmotion-netwerk-diagnose, virt-perf-cpu-ready-steal-time-vergelijken]
status: practice
errorcodes: []
source: QEMU / KVM & VMware Virtual Networking Documentation | https://www.qemu.org/docs/master/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De juiste virtuele netwerkadapter (vNIC) kiezen per hypervisor en gast-OS om maximale doorvoersnelheid, lage CPU-overhead en moderne offloading-functies te benutten. Geëmuleerde adapters zoals `e1000` of `Legacy Network Adapter` zijn alleen bedoeld voor installatie of oude besturingssystemen zonder paravirtuele drivers.

## Architectuur en kernbegrippen

Een **geëmuleerde NIC** (`e1000`, `e1000e`, `RTL8139`, Hyper-V Legacy) bootst een fysieke netwerkchip register voor register na in software. Dat kost bij hoog netwerkverkeer veel hypervisor-CPU (VM-exits) en beperkt functies zoals multiqueue en checksum offloading. Een **paravirtuele NIC** (`vmxnet3`, `virtio-net`, Hyper-V Synthetic Network Adapter) communiceert direct via gedeelde geheugenringen met de hypervisor en ondersteunt *Receive Side Scaling (RSS)*, *TCP Segmentation Offload (TSO)* en link-snelheden boven 10 Gbps.

| Adaptertype | Hypervisor | Type | Maximale linksnelheid | Vereiste in gast-OS |
| --- | --- | --- | --- | --- |
| `vmxnet3` | VMware vSphere | Paravirtueel | 10 / 25 / 100 Gbps (afh. van host) | VMware Tools / Linux `vmxnet3` in kernel |
| `virtio-net` | KVM / Proxmox VE | Paravirtueel | Virtueel ongelimiteerd (host-gebonden) | Linux kernel standaard; Windows `virtio-win` |
| Synthetic NIC | Microsoft Hyper-V | Paravirtueel (VMBus) | 10+ Gbps + VMQ / RSS / SR-IOV | Hyper-V Integration Services (ingebouwd) |
| `e1000` / `e1000e` | ESXi / KVM | Geëmuleerd (Intel) | 1 Gbps | Ingebouwde Intel-driver (nood/legacy) |
| Legacy Network Adapter | Microsoft Hyper-V | Geëmuleerd (DEC 21140) | 100 Mbps | Alleen voor PXE op Gen 1 VM's |

## Configuratie en commando's

Controleer binnen een Linux-VM welke netwerkdriver actief is en of multiqueue/offloading ingeschakeld staat:

```bash safe
ethtool -i eth0
ethtool -l eth0
ethtool -k eth0 | grep -E "tcp-segmentation-offload|generic-receive-offload"
```

Pas op Proxmox VE een bestaande VM aan van `e1000` naar `virtio` met 4 queues (afgestemd op 4 vCPU's) voor betere schaling bij hoog pakketverkeer:

```bash change admin
qm set 108 --net0 virtio,bridge=vmbr0,queues=4,firewall=1
```

Controleer op een Hyper-V-host het type netwerkadapter (Synthetic versus Legacy) en VMQ/SR-IOV-instellingen via PowerShell:

```powershell safe
Get-VMNetworkAdapter -VMName "APP01" | Select-Object Name, IsLegacy, SwitchName, VmqWeight, IovWeight
```

Controleer op VMware ESXi via PowerCLI welke VM's nog draaien op `E1000` of `E1000e` in plaats van `Vmxnet3`:

```powershell safe
Get-VM | Get-NetworkAdapter | Where-Object { $_.Type -ne "Vmxnet3" } | Select-Object Parent, Name, Type
```

## Voorbeeld

Uitvoer van `ethtool -i` en `ethtool -l` op een Linux-VM met `virtio_net` en 4 actieve RX/TX-queues:

```text output
driver: virtio_net
version: 1.0.0
firmware-version: 
bus-info: 0000:00:12.0

Channel parameters for ens18:
Pre-set maximums:
RX:		n/a
TX:		n/a
Other:		n/a
Combined:	4
Current hardware settings:
RX:		n/a
TX:		n/a
Other:		n/a
Combined:	4
```

## Veelvoorkomende fouten

- **Overschakelen naar `virtio` op Windows zonder driver**: Installeer eerst de `virtio-win` NetKVM-driver voordat je de adapter wisselt, anders verliest de VM alle netwerkconnectiviteit.
- **Vast IP-adres kwijtraken bij adapterwissel**: Windows ziet een nieuwe vNIC met een nieuw MAC-adres als een nieuwe netwerkkaart en zet het IP terug op DHCP; noteer het MAC-adres en zet dit handmatig terug of pas het IP direct aan.
- **Multiqueue op een waarde hoger dan het aantal vCPU's zetten**: Meer queues dan vCPU's (bijv. 8 queues op 2 vCPU's) levert geen snelheidswinst op en veroorzaakt extra context switches.
- **Gen 1 Hyper-V VM's op Legacy Adapter laten staan na PXE-installatie**: De Legacy-adapter blijft beperkt tot 100 Mbps en belast de host-CPU onnodig zwaar.

## Controle achteraf

- `ethtool -i <iface>` (Linux) of `Get-NetAdapter` (Windows) toont `virtio_net`, `vmxnet3` of `Microsoft Hyper-V Network Adapter`.
- Netwerkdoorvoer en pakketverlies zijn getest met `iperf3` en `ip -s link show` toont geen stijgende RX/TX-drops.
- Firewallregels, VLAN-tags en statische IP-configuratie werken zoals vóór de wijziging.

---
id: virt-perf-time-drift-clocksource-tsc-kvm
title: Klokafwijking (time drift) in Linux- en Windows-VM's oplossen
category: virtualisatie
subcategory: Troubleshooting
description: Oorzaken en oplossingen voor tijdsverschuiving in gevirtualiseerde Linux- en Windows-systemen, inclusief kvm-clock, TSC, chrony en Hyper-V Time Sync.
kind: troubleshooting
platform: Linux / KVM / VMware vSphere 8 / Hyper-V
difficulty: gevorderd
tech: [KVM, VMware vSphere, Hyper-V]
tags: [time-drift, kvm-clock, tsc, chrony, ntp, w32tm, hyper-v-timesync, kerberos]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-vm-tijdsynchronisatie-host-vs-ntp, virt-diag-guest-agent-tools-reageert-niet, hyperv-integration-services]
status: practice
errorcodes: []
source: Red Hat Virtualization Tuning and Optimization Guide | https://docs.redhat.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Klokafwijkingen (*time drift*) in virtuele machines definitief verhelpen. Een tijdsafwijking van meer dan 5 minuten breekt Kerberos-authenticatie (Active Directory), verstoort TLS-certificaatcontroles en maakt logcorrelatie en clusterreplicatie onbetrouwbaar.

## Architectuur en kernbegrippen

Een fysieke server leest tijd af van een stabiele hardwareklok, maar een VM deelt CPU's en kan kort gepauzeerd worden door CPU-contentie, snapshots of Live Migration. Daardoor mist een traditionele interrupt-klok tikken. Moderne hypervisors bieden daarom paravirtuele klokbronnen (`kvm-clock`, Hyper-V reference TSC) of stabiele *Invariant TSC*.

Een veelvoorkomende oorzaak van heen-en-weer springende klokken is **dubbele synchronisatie**: zowel de hypervisor-tools (VMware Tools / Hyper-V Time Synchronization) als een NTP-client (`chronyd` of `w32tm`) proberen tegelijk de klok te corrigeren vanuit verschillende bronnen.

| Omgeving | Aanbevolen clocksource | Primaire tijdsbron | Hypervisor-tijdsync |
| --- | --- | --- | --- |
| Linux op KVM / Proxmox | `kvm-clock` (of `tsc` bij invariant TSC) | `chronyd` (NTP) | Alleen bij boot/resume |
| Linux op VMware vSphere | `tsc` (invariant) of `hpet` | `chronyd` (NTP) | Uitschakelen (`periodic sync off`) |
| Windows Domain Member / DC | Hyper-V / VMware paravirtuele timer | Active Directory (`w32tm` / NTP) | Uitschakelen op DC's (alleen host-sync uitzetten) |
| Standalone VM zonder NTP | Standaard paravirtuele klok | Hypervisor-host (die zelf NTP gebruikt) | Ingeschakeld |

## Configuratie en commando's

Controleer op een Linux-VM welke clocksource actief is en hoe groot de huidige afwijking in `chrony` is:

```bash safe
cat /sys/devices/system/clocksource/clocksource0/current_clocksource
cat /sys/devices/system/clocksource/clocksource0/available_clocksource
chronyc tracking
chronyc sources -v
```

Controleer op een Windows-VM de actuele NTP-bron, offset en status van de Windows Time-service:

```powershell safe
w32tm /query /status
w32tm /query /source
```

Schakel op een Hyper-V-host de Time Synchronization Integration Service uit voor een Active Directory Domain Controller (zodat deze uitsluitend via NTP/PDC synchroniseert):

```powershell change admin
Disable-VMIntegrationService -VMName "DC01" -Name "Time Synchronization"
```

Forceer op een Linux-VM met grote kloksprong een eenmalige stapcorrectie via `chronyc` (nadat de juiste NTP-servers zijn ingesteld):

```bash change admin
chronyc makestep
```

## Voorbeeld

Uitvoer van `chronyc tracking` op een gezonde Linux-VM met `kvm-clock` en minder dan 1 milliseconde afwijking:

```text output
Reference ID    : C0A8010A (ntp01.intern.local)
Stratum         : 3
Ref time (UTC)  : Thu Dec 10 13:45:12 2026
System time     : 0.000241812 seconds fast of NTP time
Last offset     : +0.000018442 seconds
RMS offset      : 0.000112904 seconds
Frequency       : 1.421 ppm slow
Residual freq   : +0.002 ppm
Skew            : 0.048 ppm
Root delay      : 0.004120112 seconds
Root dispersion : 0.001842105 seconds
Update interval : 64.2 seconds
Leap status     : Normal
```

## Veelvoorkomende fouten

- **Zowel host-tijdsync als NTP actief laten**: Wanneer de ESXi- of Hyper-V-host zelf enkele seconden achterloopt, trekt de guest-agent de VM-klok terug terwijl `chronyd` of `w32tm` die weer vooruitzet.
- **Hypervisor-hosts zelf niet synchroniseren met NTP**: Bij herstart of hervatting na een snapshot neemt een VM initieel de hosttijd over; een verkeerde hostklok verspreidt zich direct naar alle VM's.
- **CPU-contentie negeren als oorzaak van drift**: Extreme CPU Ready of `%steal` kan ervoor zorgen dat timer-interrupts structureel te laat worden verwerkt.
- **Terugzetten van de klok op databases**: Plotseling achteruitzetten van de tijd kan transactielogs of clusters verstoren; gebruik geleidelijke bijsturing (*slewing*) waar mogelijk.

## Controle achteraf

- `current_clocksource` op KVM-gasten staat op `kvm-clock` of `tsc` (niet op langzame `acpi_pm` of `jiffies`).
- `chronyc tracking` of `w32tm /query /status` toont een offset onder enkele milliseconden en een geldige stratum-bron.
- Op Domain Controllers en NTP-gestuurde VM's is periodieke hypervisor-tijdsynchronisatie uitgeschakeld.

---
id: virt-diag-vm-bevriest-tijdens-backup
title: Diagnosepad: VM bevriest of verliest netwerk tijdens nachtelijke back-ups
category: virtualisatie
subcategory: Troubleshooting
description: Systematisch diagnosepad voor VM's die tijdens back-ups kortstondig bevriezen, pings missen of applicatie-timeouts veroorzaken door snapshot stun time en quiescing.
kind: troubleshooting
platform: VMware vSphere 8 / Proxmox VE 8 / Hyper-V
difficulty: gevorderd
tech: [VMware vSphere, Proxmox VE, Hyper-V]
tags: [backup, snapshot, stun-time, quiesce, vss, fsfreeze, consolidatie, netwerkverlies]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-snapshot-keten-consolidatie-problemen, virt-perf-storage-queue-depth-latency, virt-diag-guest-agent-tools-reageert-niet, vm-troubleshooting]
status: practice
errorcodes: []
source: VMware vSphere Backup and Snapshot Best Practices | https://docs.vmware.com/en/VMware-vSphere/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vaststellen waarom een VM tijdens nachtelijke image-based back-ups (zoals Veeam, Proxmox Backup Server of Hyper-V Checkpoints) secondenlang bevriest, netwerkverbindingen verliest of zelfs een cluster-failover uitlokt, en dit gericht oplossen.

## Architectuur en kernbegrippen

Bij een back-up maakt de hypervisor een snapshot (of checkpoint) om een consistent punt-in-de-tijd vast te leggen. Daarbij treden twee kritieke momenten op: **quiescing** (VSS op Windows of `fsfreeze` via QEMU Guest Agent op Linux om open transacties naar schijf te schrijven) en **snapshot-consolidatie** (het terugschrijven van de delta-disk aan het einde van de back-up).

Tijdens het laatste consolidatiemoment pauzeert de hypervisor de VM kort (*stun time*). Als de VM tijdens de back-up veel data heeft gewijzigd (hoge *change rate*, bijvoorbeeld door een database-indexering) of als de datastore hoge latency heeft, kan deze stun time oplopen van enkele milliseconden tot 15–60 seconden.

| Symptoomtijdstip | Waarschijnlijke oorzaak | Waar te controleren |
| --- | --- | --- |
| Start van back-up (0–2 min) | VSS-writer timeout of trage `fsfreeze` in gast-OS | Windows Event Viewer (`Application`, VSS), `journalctl` |
| Tijdens hele back-upduur | Storage-verzadiging door back-up proxy / datastore-I/O | `esxtop`, `iostat`, storage-array latency |
| Einde van back-up | Lange *stun time* bij snapshot-verwijdering / consolidatie | `vmware.log` (`Checkpoint_Unstun`), Proxmox task log |
| Terugkerend elke nacht | Gelijktijdige database-maintenance of anti-virus scan | Geplande taken / cronjobs binnen de VM |

## Configuratie en commando's

Controleer op een ESXi-host in de `vmware.log` van de betreffende VM hoe lang de VM exact gepauzeerd (*stunned*) is geweest tijdens de laatste back-up:

```bash safe
grep -E "Checkpoint_Unstun|SnapshotVMXTakeSnapshotComplete" /vmfs/volumes/datastore01/SQL01/vmware.log | tail -n 10
```

Controleer binnen een Windows-VM de status van alle VSS-writers en zoek naar VSS-fouten in het logboek:

```powershell safe
vssadmin list writers
Get-WinEvent -FilterHashtable @{LogName='Application'; ProviderName='VSS'; Level=2,3} -MaxEvents 10 | Format-Table TimeCreated, Id, Message -Wrap
```

Controleer op een Proxmox VE-host de recente back-uptaken en controleer of `vzdump` snelheidslimieten nodig heeft om storage-verzadiging te voorkomen:

```bash safe
pvesh get /nodes/$(hostname)/tasks --typefilter vzdump --limit 5
```

Stel op Proxmox VE een bandbreedtelimiet (bijvoorbeeld `150 MiB/s`) in voor `vzdump` zodat de datastore responsief blijft voor productie-VM's:

```bash change admin
sed -i 's/^#bwlimit:.*/bwlimit: 153600/' /etc/vzdump.conf
```

## Voorbeeld

Uitvoer van `grep Checkpoint_Unstun` in `vmware.log`, waaruit blijkt dat een database-VM 24,8 seconden bevroor bij snapshot-consolidatie:

```text output
2026-12-10T02:14:03.112Z In(05) vcpu-0 - Checkpoint_Unstun: vm stopped for 312400 us
2026-12-10T02:41:58.904Z In(05) vcpu-0 - Checkpoint_Unstun: vm stopped for 24812450 us
```

## Veelvoorkomende fouten

- **Back-up en database-onderhoud op hetzelfde tijdstip plannen**: Index-rebuilds of `VACUUM`-taken tijdens de back-up laten de delta-disk razendsnel groeien, wat de eindconsolidatie extreem vertraagt.
- **Meerdere zware VM's tegelijk back-uppen op één datastore**: Parallelle back-ups duwen `DAVG/cmd` boven 20 ms waardoor ook niet-geback-upte VM's timeouts krijgen.
- **Vastgelopen VSS-writers negeren**: Een writer in status `Failed` of `Retryable error` laat de back-up wachten tot de timeout (vaak 60 seconden) verstrijkt.
- **VM-schijven met veel tijdelijke data (swap, tempdb) meenemen in de back-up**: Plaats `tempdb` of swap op een uitgesloten *Independent Nonpersistent* of aparte uitgesloten disk zodat de delta klein blijft.

## Controle achteraf

- `Checkpoint_Unstun` in `vmware.log` (of de freeze-tijd in Proxmox/Hyper-V logs) blijft onder `1–2 seconden`.
- Alle VSS-writers tonen `State: [1] Stable` en `Last error: No error`.
- Monitoring registreert geen gemiste pings, TCP-resets of cluster-failovers meer tijdens het nachtelijke back-upvenster.

---
id: virt-diag-cluster-split-brain-herstellen
title: Diagnosepad: split-brain in een 2- of 3-node virtualisatiecluster herkennen en herstellen
category: virtualisatie
subcategory: Troubleshooting
description: Herkennen, isoleren en veilig herstellen van een split-brain situatie in een Proxmox VE-, Hyper-V- of VMware-cluster zonder dataverlies.
kind: troubleshooting
platform: Proxmox VE 8 / Windows Server Failover Clustering / VMware vSphere
difficulty: gevorderd
tech: [Proxmox VE, Hyper-V, VMware vSphere]
tags: [split-brain, quorum, corosync, qdevice, fencing, witness, high-availability, cluster]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-diag-live-migration-mislukt-checklist, vm-troubleshooting, virt-diag-vm-bevriest-tijdens-backup]
status: practice
errorcodes: []
source: Proxmox VE Cluster Manager & Corosync Documentation | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een split-brain in een virtualisatiecluster direct herkennen, voorkomen dat dezelfde VM op twee hosts tegelijk schrijft naar gedeelde opslag, en het cluster op gecontroleerde wijze terugbrengen naar gezond quorum.

## Architectuur en kernbegrippen

Een **split-brain** ontstaat wanneer clusternodes de onderlinge communicatie verliezen (bijvoorbeeld door een switchstoring, VLAN-fout of overbelast Corosync-netwerk), maar elke node of partitie denkt dat de andere uitgevallen is. Zonder goed ingericht **quorum** en **fencing** kunnen beide kanten dezelfde VM starten op gedeelde opslag (SAN/NFS/Ceph), met directe bestandssysteemcorruptie als gevolg.

Een 3-node cluster vereist minimaal 2 stemmen (`(N/2) + 1`) voor quorum. Een 2-node cluster heeft altijd een externe derde stem nodig: een **QDevice** (Proxmox/Corosync) of een **File Share / Cloud Witness** (Windows Failover Clustering).

| Clusterplatform | Quorum-mechanisme | Derde stem bij 2 nodes | Bescherming tegen dubbele start |
| --- | --- | --- | --- |
| Proxmox VE | Corosync + `pve-ha-lrm` | `corosync-qdevice` (externe host) | Hardware/softdog Watchdog (zelf-reboot bij quorumverlies) |
| Hyper-V Failover Cluster | WSFC Dynamic Quorum | File Share Witness / Disk / Cloud Witness | Persistent Reservations (SCSI-3 PR) op CSV |
| VMware vSphere HA | FDM (Primary/Secondary) | Datastore Heartbeating (min. 2 datastores) | VMFS-disk locks + Host Isolation Response |

## Configuratie en commando's

Controleer op **alle** Proxmox VE-nodes de quorumstatus en de actieve Corosync-links voordat je enige herstelactie uitvoert:

```bash safe
pvecm status
corosync-cfgtool -s
journalctl -u corosync -n 40 --no-pager
```

Controleer op een Hyper-V Failover Cluster welke nodes actief zijn, welke rol de Witness heeft en of er netwerkpartities zijn:

```powershell safe
Get-ClusterNode
Get-ClusterQuorum
Get-ClusterNetwork | Select-Object Name, State, Role
```

Herstel **eerst** het clusternetwerk (switchpoort, VLAN, firewall UDP 5405–5412 voor Corosync). Alleen in een noodgeval — wanneer een 2-node Proxmox-cluster zonder QDevice definitief één uitgevallen node heeft en je 100% zeker weet dat die node fysiek uitstaat — mag je tijdelijk de verwachte stemmen verlagen op de overlevende node:

```bash change admin
pvecm expected 1
```

## Voorbeeld

Uitvoer van `pvecm status` op een 3-node Proxmox-cluster waarin één node geïsoleerd is geraakt (`Quorate: No`):

```text output
Cluster information
-------------------
Name:             prod-cluster
Config Version:   12
Transport:        knet
Secure auth:      on

Quorum information
------------------
Date:             Thu Dec 10 15:02:18 2026
Quorum provider:  corosync_votequorum
Nodes:            1
Node ID:          0x00000003
Ring ID:          3.48
Quorate:          No

Votequorum information
----------------------
Expected votes:   3
Highest expected: 3
Total votes:      1
Quorum:           2 Activity blocked
```

## Veelvoorkomende fouten

- **`pvecm expected 1` uitvoeren terwijl de andere node nog draait**: Dit heft de quorumbeveiliging op en creëert een actieve split-brain met ernstig risico op datacorruptie.
- **Corosync delen met back-up-, storage- of migratieverkeer**: Hoge netwerkbelasting op hetzelfde interface veroorzaakt gemiste heartbeats en onterechte node-isolatie.
- **Een 2-node cluster zonder QDevice of Witness in productie nemen**: Zodra één node herstart, verliest het hele cluster direct quorum en blokkeren beheeracties.
- **Automatisch herstarten van geïsoleerde nodes uitzetten zonder datastore-locks**: Bij netwerkisolatie kan een VM blijven draaien terwijl HA deze elders probeert te starten.

## Controle achteraf

- `pvecm status` toont `Quorate: Yes` en alle verwachte nodes hebben dezelfde `Ring ID`.
- `corosync-cfgtool -s` rapporteert alle geconfigureerde links als `connected` zonder packet loss.
- Elke kritieke VM draait aantoonbaar op exact één host en gedeelde opslag toont geen lock-fouten.

---
id: virt-diag-live-migration-mislukt-checklist
title: Diagnosepad: Live Migration of vMotion mislukt (checklist)
category: virtualisatie
subcategory: Troubleshooting
description: Praktische checklist om mislukte Live Migrations en vMotion-acties op VMware vSphere, Proxmox VE en Hyper-V snel te diagnosticeren en op te lossen.
kind: troubleshooting
platform: VMware vSphere 8 / Proxmox VE 8 / Hyper-V
difficulty: gemiddeld
tech: [VMware vSphere, Proxmox VE, Hyper-V]
tags: [live-migration, vmotion, evc, cpu-compatibiliteit, mtu, jumbo-frames, shared-storage, iso]
wp: [B1-K2-W2, P2-K2-W1]
related: [vsphere-vmotion-netwerk-diagnose, virt-diag-cluster-split-brain-herstellen, virt-perf-virtio-vs-vmxnet3-vs-e1000]
status: practice
errorcodes: []
source: VMware vSphere vMotion & Proxmox Live Migration Docs | https://docs.vmware.com/en/VMware-vSphere/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel de oorzaak vinden wanneer een VM niet live gemigreerd kan worden tussen twee hosts (vMotion op VMware, Live Migration op Hyper-V of Proxmox VE). Met een vaste controlelijst sluit je in enkele minuten CPU-, netwerk-, opslag- en apparaatblokkades uit.

## Architectuur en kernbegrippen

Bij een Live Migration kopieert de bronhost het actieve RAM-geheugen en de CPU-status van een draaiende VM over het migratienetwerk naar de doelhost, terwijl de opslag (meestal gedeelde storage) en netwerkverbindingen op de doelhost identiek beschikbaar moeten zijn. Elke afwijking in CPU-instructieset, MTU-grootte, VLAN-naam of gekoppelde lokale media laat de pre-check of de overdracht halverwege falen.

| Controlepunt | Typische foutmelding | Oplossing |
| --- | --- | --- |
| CPU-compatibiliteit | `CPU is incompatible with host` | EVC (vSphere), *Migrate to a physical computer with a different processor version* (Hyper-V) of `x86-64-v2-AES` CPU-type (Proxmox) |
| Netwerk & MTU | Time-out bij 14% of 65% (vMotion) | Test `vmkping` met DF-bit (`-d -s 8972` voor Jumbo Frames of `1472` voor standaard) |
| Lokale media / ISO | `Virtual device CD/DVD is backed by local ISO` | Koppel lokale ISO/CD-ROM of USB-passthrough los |
| Gedeelde opslag | Datastore / Storage niet gemount op doelhost | Controleer identieke storage-ID, rechten en mount-status op beide hosts |
| Netwerkbrug / Portgroup | `Network label not found on destination` | Maak exact dezelfde bridge (`vmbr0`), VLAN of vSwitch/portgroup-naam aan |

## Configuratie en commando's

Test op een ESXi-host de vMotion-VMkernel-verbinding inclusief Jumbo Frames (MTU 9000) zonder fragmentatie:

```bash safe
esxcli network ip interface list | grep -E "vmk|MTU"
vmkping -I vmk1 -d -s 8972 10.20.30.12
```

Controleer op een Proxmox VE-host vóór migratie of de VM lokale ISO's, PCI-passthrough of afwijkende CPU-flags gebruikt en test een live migratie met uitgebreide uitvoer:

```bash safe
qm config 104 | grep -E "ide|sata|hostpci|cpu|net"
```

```bash change admin
qm migrate 104 pve02 --online
```

Controleer op Hyper-V de Live Migration-instellingen en de netwerkprioriteit via PowerShell:

```powershell safe
Get-VMHost | Select-Object VirtualMachineMigrationEnabled, VirtualMachineMigrationAuthenticationType, MaximumVirtualMachineMigrations
Get-VMMigrationNetwork
```

## Voorbeeld

Uitvoer van `vmkping` op ESXi waarbij een MTU-mismatch op de switch direct zichtbaar wordt (1472 bytes lukt, 8972 bytes faalt met 100% packet loss):

```text output
PING 10.20.30.12 (10.20.30.12): 8972 data bytes
--- 10.20.30.12 ping statistics ---
3 packets transmitted, 0 packets received, 100% packet loss
```

## Veelvoorkomende fouten

- **MTU 9000 op de host instellen maar niet end-to-end op de fysieke switch**: Kleine pingpakketten en poortchecks slagen, maar zodra grote geheugenpagina's worden overgezet blijft vMotion hangen.
- **CPU-type op `host` laten staan in een gemengd Proxmox-cluster**: Zodra een nieuwere Intel- of AMD-node wordt toegevoegd, mislukt Live Migration tussen verschillende CPU-generaties.
- **Gekoppelde installatie-ISO vergeten op lokale opslag**: Een VM met een gekoppelde ISO van lokale schijf kan niet naar een andere host worden verplaatst.
- **Kerberos/Constrained Delegation niet ingericht op Hyper-V**: Live Migration vanaf een externe beheer-PC met Kerberos-authenticatie faalt zonder *Constrained Delegation* in Active Directory.

## Controle achteraf

- De live migratie slaagt zonder merkbare onderbreking (maximaal 1–2 gemiste pings bij de eind-switchover).
- De VM heeft op de doelhost direct netwerkconnectiviteit (ARP/RARP bijgewerkt op de fysieke switch).
- Terugmigratie naar de oorspronkelijke host slaagt eveneens, waarmee symmetrische configuratie bewezen is.

---
id: virt-diag-datastore-latency-noisy-neighbor
title: Diagnosepad: Noisy Neighbor vertraagt alle VM's op een host of datastore
category: virtualisatie
subcategory: Troubleshooting
description: Opsporen en begrenzen van één VM (Noisy Neighbor) die door excessief I/O-, netwerk- of CPU-gebruik alle andere VM's op dezelfde host of datastore vertraagt.
kind: troubleshooting
platform: VMware vSphere 8 / Proxmox VE 8 / Linux KVM
difficulty: gevorderd
tech: [VMware vSphere, Proxmox VE, KVM]
tags: [noisy-neighbor, datastore-latency, sioc, iops-limit, io-throttling, esxtop, iotop, prestaties]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-storage-iops-latency-vm-traag-diagnosepad, virt-perf-storage-queue-depth-latency, vsphere-performance-troubleshooting-esxtop, virt-perf-cpu-ready-steal-time-vergelijken]
status: practice
errorcodes: []
source: VMware vSphere Storage I/O Control & KVM cgroups Docs | https://docs.vmware.com/en/VMware-vSphere/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel identificeren welke enkele VM verantwoordelijk is voor plotselinge vertraging op een gedeelde datastore of hypervisor-host (*Noisy Neighbor*), en deze gecontroleerd begrenzen zonder productie-VM's te onderbreken.

## Architectuur en kernbegrippen

In een gedeelde virtualisatieomgeving delen tientallen VM's dezelfde fysieke opslagcontrollers, netwerkkaarten en CPU-cores. Eén ontspoorde VM — bijvoorbeeld door een verkeerd geconfigureerde virusscan, een massale database-export, log-flooding of ransomware-encryptie — kan de volledige storage Queue Depth of IOPS-capaciteit opeisen. Daardoor stijgt de latency (`DAVG/cmd` of `await`) voor **alle** andere VM's op dezelfde LUN of opslagpool.

| Bron van verstoring | Herkenning op hypervisor | Directe maatregel (mitigatie) | Structurele oplossing |
| --- | --- | --- | --- |
| Storage I/O (meest voorkomend) | Hoge `CMDS/s`, `MBREAD/s`, `MBWRTN/s` bij één VM | IOPS- of MB/s-limiet instellen op vDisk | Storage I/O Control (SIOC) / aparte storage tier |
| CPU-verzadiging | Hoge `%USED` op één VM + stijgende `%RDY` bij buren | CPU-shares verlagen of VM migreren | DRS / HA-balancering en vCPU-rightsizing |
| Netwerk-flooding | Verzadigde uplink (`100%` TX/RX op vSwitch/bridge) | Rate-limit op vNIC instellen | Netwerksegmentatie (VLAN/QoS) / NIOC |

## Configuratie en commando's

Spoor op een Proxmox VE- of KVM-host direct op welk QEMU-proces (VMID) de meeste schijf-I/O genereert:

```bash safe
iotop -o -b -n 3
pidstat -d 2 3 | grep kvm
```

Beperk op Proxmox VE direct de schrijf- en leessnelheid van de veroorzakende VM-schijf (`scsi0` van VM 112) zonder de VM te herstarten:

```bash change admin
qm set 112 --scsi0 local-lvm:vm-112-disk-0,iops_rd=1000,iops_wr=500,mbps_rd=100,mbps_wr=50
```

Controleer op VMware ESXi via `esxtop` (druk op `v` voor VM-diskview, sorteer op `CMDS/s` met toets `R` of `W`) welke VM de datastore overbelast, en bekijk de huidige IOPS-limieten via PowerCLI:

```powershell safe
Get-VM | Get-HardDisk | Select-Object Parent, Name, Filename
Get-VMResourceConfiguration -VM "BATCH01" | Select-Object VM, DiskResourceConfiguration
```

Stel via PowerCLI direct een tijdelijke IOPS-limiet in op een ontspoorde VM om de datastore te ontlasten:

```powershell change admin
Get-VM "BATCH01" | Get-VMResourceConfiguration | Set-VMResourceConfiguration -Disk (Get-HardDisk -VM "BATCH01") -DiskLimitIOPerSecond 1000
```

## Voorbeeld

Uitvoer van `iotop -o -b -n 1` op een KVM-host waar VM `112` met 480 MB/s schrijfacties de lokale opslagpool volledig verzadigt:

```text output
Total DISK READ :       4.12 M/s | Total DISK WRITE :     486.45 M/s
Actual DISK READ:       4.12 M/s | Actual DISK WRITE:     482.10 M/s
  TID  PRIO  USER     DISK READ  DISK WRITE  SWAPIN     IO>    COMMAND
 8412 be/4 root        0.00 B/s  480.22 M/s  0.00 % 94.18 % /usr/bin/kvm -id 112 -name batch-etl01
 3210 be/4 root        2.15 M/s    3.40 M/s  0.00 %  6.12 % /usr/bin/kvm -id 101 -name sql-prod01
```

## Veelvoorkomende fouten

- **De klagende VM onderzoeken in plaats van de datastore**: De gebruiker meldt dat `sql-prod01` traag is, maar de oorzaak zit vaak bij een heel andere VM (`batch-etl01`) op dezelfde LUN.
- **Alleen een statische IOPS-limiet zetten en vergeten**: Zonder documentatie of dynamisch beleid (zoals SIOC) blijft een legitieme VM later onnodig afgeknepen.
- **Niet controleren op kwaadaardige oorzaak**: Plotselinge extreem hoge schrijfacties op een bestandsserver kunnen duiden op actieve ransomware-encryptie; inspecteer altijd welk proces *binnen* de VM de I/O veroorzaakt.
- **Monitoring zonder per-VM IOPS-alerts**: Zonder alarmering op datastore-latency ontdek je een Noisy Neighbor pas wanneer gebruikers bellen.

## Controle achteraf

- De datastore-latency (`DAVG/cmd` op ESXi of `await` in `iostat`) zakt binnen enkele seconden terug onder `5 ms`.
- De oorzaak binnen de veroorzakende VM (bijv. cronjob, antivirus, query of incident) is geïdentificeerd en structureel opgelost.
- Eventuele tijdelijke throttling-limieten zijn geëvalueerd of vervangen door een duurzaam QoS-/SIOC-beleid.

---
id: virt-diag-guest-agent-tools-reageert-niet
title: Diagnosepad: VMware Tools, QEMU Guest Agent of Hyper-V Integration Services reageert niet
category: virtualisatie
subcategory: Troubleshooting
description: Stappenplan om niet-reagerende guest-agents op VMware vSphere, Proxmox/KVM en Hyper-V te diagnosticeren en te herstellen voor veilige shutdowns en consistente back-ups.
kind: troubleshooting
platform: VMware vSphere 8 / Proxmox VE 8 / Hyper-V
difficulty: gemiddeld
tech: [VMware vSphere, Proxmox VE, Hyper-V]
tags: [vmware-tools, open-vm-tools, qemu-guest-agent, integration-services, virtio-serial, vss, guest-agent]
wp: [B1-K2-W2, P2-K1-W2]
related: [libvirt-qemu-guest-agent-beheer, hyperv-integration-services, virt-diag-vm-bevriest-tijdens-backup, virt-perf-time-drift-clocksource-tsc-kvm]
status: practice
errorcodes: []
source: QEMU Guest Agent, open-vm-tools & Hyper-V Docs | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Herstellen van de communicatie tussen de hypervisor en het gastbesturingssysteem wanneer VMware Tools, QEMU Guest Agent of Hyper-V Integration Services als *Not Running* of *Unresponsive* worden gemeld. Zonder werkende guest-agent falen nette shutdowns, IP-rapportage en consistente back-ups (`fsfreeze` / VSS).

## Architectuur en kernbegrippen

Guest-agents draaien als een achtergrondservice binnen het gast-OS en communiceren via een virtueel kanaal (dus **niet** over het normale IP-netwerk) met de hypervisor. Bij KVM/Proxmox verloopt dit via een `virtio-serial` kanaal, bij Hyper-V via de `VMBus` en bij VMware via de VMCI/backdoor-interface. De agent kan falen door een gestopte service, ontbrekende driver in het gast-OS of een uitgeschakelde optie in de VM-configuratie.

| Hypervisor | Service in Linux | Service in Windows | Communicatiekanaal |
| --- | --- | --- | --- |
| VMware vSphere | `vmtoolsd` (`open-vm-tools`) | `VMTools` | VMCI / hypervisor backdoor |
| Proxmox VE / KVM | `qemu-guest-agent` | `QEMU-GA` (`qemu-ga`) | `virtio-serial` (`org.qemu.guest_agent.0`) |
| Microsoft Hyper-V | `hv_kvp_daemon`, `hv_vss_daemon`, `hv_fcopy_daemon` | `vmicheartbeat`, `vmicshutdown`, `vmicvss` | Hyper-V VMBus |

## Configuratie en commando's

Test op een Proxmox VE-host of de QEMU Guest Agent bereikbaar is en controleer of de optie in de VM-configuratie aanstaat:

```bash safe
qm config 103 | grep agent
qm agent 103 ping
```

Controleer en herstart binnen een Linux-VM de `qemu-guest-agent` of `open-vm-tools` service en verifieer het virtio-serial apparaat:

```bash safe
systemctl status qemu-guest-agent open-vm-tools --no-pager
ls -l /dev/virtio-ports/org.qemu.guest_agent.0
```

```bash change admin
systemctl enable --now qemu-guest-agent
```

Controleer op een Hyper-V-host de status van alle Integration Services voor een VM via PowerShell:

```powershell safe
Get-VMIntegrationService -VMName "APP01" | Select-Object Name, Enabled, PrimaryStatusDescription
```

Controleer en herstart op een Windows-VM de VMware Tools- of Hyper-V Heartbeat-service:

```powershell change admin
Get-Service -Name "VMTools","QEMU-GA","vmicheartbeat" -ErrorAction SilentlyContinue | Restart-Service -PassThru
```

## Voorbeeld

Uitvoer van `Get-VMIntegrationService` op Hyper-V waarbij de services ingeschakeld zijn en de VM gezond communiceert via VMBus:

```text output
Name                    Enabled PrimaryStatusDescription
----                    ------- ------------------------
Guest Service Interface    True OK
Heartbeat                  True OK
Key-Value Pair Exchange    True OK
Shutdown                   True OK
Time Synchronization       True OK
VSS                        True OK
```

## Veelvoorkomende fouten

- **QEMU Guest Agent aangezet op Proxmox zonder koude herstart**: Het toevoegen van het `virtio-serial` hardwarekanaal wordt pas actief nadat de VM volledig is gestopt en opnieuw gestart (*Stop* + *Start*, niet alleen *Reboot* vanuit het gast-OS).
- **Ontbrekende `vioserial`-driver op Windows (KVM/Proxmox)**: Zonder de VirtIO Serial driver uit `virtio-win` blijft de `QEMU-GA` service hangen of start niet op.
- **Verouderde tar-installatie van VMware Tools op moderne Linux-distributies**: Gebruik op Linux altijd het distro-pakket `open-vm-tools` (en `open-vm-tools-desktop` voor GUI) in plaats van de verouderde ISO-installer.
- **Verstopte `/var` of `C:`-schijf blokkeert de agent**: Wanneer het gast-OS 100% vol zit, crashen achtergrondservices en reageert de guest-agent niet meer op pings of freeze-verzoeken.

## Controle achteraf

- `qm agent <vmid> ping` (Proxmox) geeft zonder foutmelding direct exitcode `0` terug en het IP-adres verschijnt in de Proxmox-samenvatting.
- In vCenter staat *VMware Tools* op `Running (Current)` of `Running (Guest Managed)`.
- Op Hyper-V melden `Heartbeat`, `Shutdown` en `VSS` in `Get-VMIntegrationService` allemaal status `OK`.
