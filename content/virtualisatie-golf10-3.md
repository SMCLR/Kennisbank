---
id: virt-hyperv-vm-connect-enhanced-clipboard
title: Hyper-V VMConnect, VMBus en Enhanced Session Mode voor Windows- en Linux-gasten
category: virtualisatie
subcategory: Hyper-V
description: Uitleg en configuratie van VMConnect, VMBus (HvSocket) en Enhanced Session Mode voor klembord, audio en schijfdeling in Windows- en Linux-VM's.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Linux, RDP]
tags: [hyper-v, vmconnect, vmbus, hvsocket, enhanced-session-mode, xrdp, klembord, rdp, console, linux]
wp: [B1-K2-W1, P2-K1-W1]
related: [virtualisatie-hyperv-enhanced-session-mode-gebruiken, hyperv-integration-services, virt-hyperv-linux-gasten-lis-modules, hyperv-manager-vs-powershell-cheatsheet]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/learn-more/use-local-resources-on-hyper-v-virtual-machine-with-vmconnect | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe Hyper-V VMConnect via VMBus en *Enhanced Session Mode* een directe grafische sessie opzet zonder dat de gast-VM een werkend IP-netwerk nodig heeft. Hiermee schakel je klemborddeling, dynamische schermresolutie, audio en lokale schijfomleiding in voor zowel Windows- als Linux-gasten.

## Architectuur en kernbegrippen

Standaard opent VMConnect een *Basic Session* over de virtuele videoadapter. Die modus biedt een vaste resolutie en geen ondersteuning voor knippen en plakken van bestanden of volledige tekstblokken. In *Enhanced Session Mode* tunnelt VMConnect het Remote Desktop Protocol (RDP) rechtstreeks over **VMBus** (via Hyper-V Sockets / `HvSocket`).

Doordat de communicatie over de hypervisorbus verloopt en niet via TCP/IP, blijft de geavanceerde console werken wanneer een VM nog geen IP-adres heeft of wanneer de firewall in het gast-OS netwerkverkeer blokkeert. Windows-gasten gebruiken hiervoor de ingebouwde Remote Desktop Services; Linux-gasten vereisen een geconfigureerde `xrdp`-daemon met `vsock`-ondersteuning.

| Modus / Component | Transportlaag | Vereisten in gast-OS | Mogelijkheden |
| --- | --- | --- | --- |
| Basic Session | Emulatie videoadapter | Geen extra agents vereist | Basisconsole, beperkte tekstinvoer, vaste resolutie |
| Enhanced Session (Windows) | VMBus (`HvSocket`) | Windows 8.1+ / Server 2012 R2+, RDS actief | Klembord, dynamische resolutie, audio, schijven, USB |
| Enhanced Session (Linux) | VMBus (`HvSocket` / `vsock`) | `hv_sock`-module, `xrdp` met `use_vsock=true` | Klembord, dynamische resolutie, lokale schijfdeling |
| `vmconnect.exe` | Host-clienttool | Hyper-V Management Tools op beheerstation | Start consoleverbinding vanaf host of beheer-pc |

## Configuratie en commando's

Controleer eerst op de Hyper-V-host of Enhanced Session Mode is ingeschakeld en welk transporttype de VM gebruikt:

```powershell safe
Get-VMHost | Select-Object ComputerName, EnableEnhancedSessionMode
Get-VM -Name "UBU-DESK01" | Select-Object Name, EnhancedSessionTransportType
```

Schakel Enhanced Session Mode in op hostniveau en stel voor een Linux-VM het transporttype in op `HvSocket` (de VM moet hiervoor uitgeschakeld zijn):

```powershell change admin
Set-VMHost -EnableEnhancedSessionMode $true
Set-VM -Name "UBU-DESK01" -EnhancedSessionTransportType HvSocket
```

Open daarna direct de VMConnect-console vanaf de host of een beheerstation:

```powershell safe
vmconnect.exe localhost "UBU-DESK01"
```

Controleer in de Linux-gast of de kernelmodule `hv_sock` geladen is en of `xrdp` op `vsock` luistert in `/etc/xrdp/xrdp.ini`:

```bash safe
lsmod | grep hv_sock
grep -E "^(port|use_vsock|security_layer)" /etc/xrdp/xrdp.ini
systemctl status xrdp --no-pager
```

## Voorbeeld

Uitvoer van de controlecommando's op de Hyper-V-host en in de Ubuntu-gast wanneer Enhanced Session Mode actief en correct ingesteld is:

```text output
ComputerName EnableEnhancedSessionMode
------------ -------------------------
HV-HOST01                         True

Name       EnhancedSessionTransportType
----       ----------------------------
UBU-DESK01                     HvSocket

# In Linux-gast:
hv_sock                20480  2
port=vsock://-1:3389
use_vsock=true
security_layer=rdp
```

## Veelvoorkomende fouten

- **Enhanced Session-knop blijft grijs bij een Linux-VM**: Het transporttype van de VM staat nog op `VMBus` in plaats van `HvSocket`, of `xrdp` in de gast-VM is niet ingesteld op `port=vsock://-1:3389`.
- **Zwart scherm na inloggen via xrdp**: De gebruiker is al lokaal aangemeld op de grafische console (TTY) binnen Linux. Meld de lokale sessie eerst af voordat je via Enhanced Session inlogt.
- **Geen klembord of lokale schijven zichtbaar**: In het VMConnect-verbindingsvenster zijn onder *Show Options* -> *Local Resources* de opties voor klembord of schijven uitgevinkt, of een Group Policy op de Windows-gast blokkeert RDP-omleiding.
- **Enhanced Session werkt niet op Windows Server Core**: Server Core biedt geen volledige desktopsessie via Enhanced Session; gebruik voor beheer van Core-servers bij voorkeur PowerShell Direct (`Enter-PSSession -VMName`).

## Controle achteraf

- `Get-VMHost` geeft `EnableEnhancedSessionMode : True` terug.
- Bij het openen van `vmconnect.exe` verschijnt het resolutie- en hulpbronnenvenster voordat het inlogscherm laadt.
- Tekst kopiëren tussen host en gast werkt in beide richtingen, ook wanneer de virtuele netwerkadapter van de VM is losgekoppeld.

---
id: virt-hyperv-linux-gasten-lis-modules
title: Linux Integration Services (LIS / hv_vmbus) en kernelmodules controleren in Linux-VM's op Hyper-V
category: virtualisatie
subcategory: Hyper-V
description: Controleren en beheren van ingebouwde Linux Integration Services (hv_vmbus, hv_netvsc, hv_storvsc) en Hyper-V-daemons in Linux-gasten.
kind: troubleshooting
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, Linux, PowerShell]
tags: [hyper-v, linux, lis, hv_vmbus, hv_netvsc, hv_storvsc, hv_balloon, kvp, integration-services, kernelmodules]
wp: [B1-K2-W2, P2-K1-W2]
related: [hyperv-integration-services, virt-hyperv-vm-connect-enhanced-clipboard, hyperv-dynamic-memory-capaciteit, hyperv-vm-aanmaken-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/supported-linux-and-freebsd-virtual-machines-for-hyper-v-on-windows | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vaststellen of een Linux-VM op Hyper-V optimaal gebruikmaakt van paravirtualisatie via de *Linux Integration Services* (LIS). Met deze controle verifieer je of synthetische netwerk- en opslagdrivers actief zijn en of host-gast-daemons voor tijdssynchronisatie, back-up (VSS) en KVP correct draaien.

## Architectuur en kernbegrippen

Moderne Linux-distributies (zoals Ubuntu, Debian, RHEL, Rocky Linux en SUSE) bevatten de Hyper-V-drivers standaard in de mainline Linux-kernel. Een los LIS-installatiepakket zoals bij oudere RHEL 6/7-systemen is niet meer nodig. Wel moeten de userspace-daemons apart geïnstalleerd zijn (`hyperv-daemons` op RHEL-derivaten of `linux-cloud-tools-virtual` op Ubuntu).

Zonder deze modules valt de VM terug op geëmuleerde apparaten of mist de Hyper-V-host vitale functies zoals netjes afsluiten (*Graceful Shutdown*), IP-rapportage in Hyper-V Manager en consistente online back-ups.

| Kernelmodule / Daemon | Functie | Invloed bij ontbreken |
| --- | --- | --- |
| `hv_vmbus` | Hoofdbus voor paravirtualisatie tussen host en gast | Geen synthetische apparaten of integratiediensten |
| `hv_storvsc` | Synthetische SCSI-opslagdriver | Trage disk-I/O of niet-herkende Generation 2-schijven |
| `hv_netvsc` | Synthetische netwerkadapterdriver | Geen netwerk bij standaard Hyper-V Network Adapter |
| `hv_balloon` | Dynamic Memory-communicatie | Geen dynamische geheugenschaalbaarheid |
| `hv_utils` | Heartbeat, tijdssynchronisatie en nette shutdown | Host ziet VM niet als actief of kan niet netjes afsluiten |
| `hv_kvp_daemon` / `hv_vss_daemon` | Key-Value Pair-uitwisseling en filesystem-freeze | Geen IP-weergave in host, geen applicatie-consistente back-up |

## Configuratie en commando's

Controleer op de Hyper-V-host welke integratiediensten per VM ingeschakeld en operationeel zijn:

```powershell safe
Get-VMIntegrationService -VMName "LNX-APP01" | Select-Object Name, Enabled, PrimaryStatusDescription
```

Schakel indien nodig de *Guest Service Interface* in op de host zodat bestandsoverdracht met `Copy-VMFile` mogelijk is:

```powershell change admin
Enable-VMIntegrationService -VMName "LNX-APP01" -Name "Guest Service Interface"
```

Controleer binnen de Linux-VM de geladen Hyper-V-kernelmodules, de versie-informatie van `hv_vmbus` en de status van de userspace-daemons:

```bash safe
lsmod | grep -E "^(hv_|hid_hyperv)"
modinfo hv_vmbus | grep -E "^(filename|description|vermagic)"
systemctl list-units --type=service --all | grep -iE "hv-|hyperv"
```

Installeer op RHEL/Rocky Linux (of Ubuntu) de ontbrekende userspace-daemons en start ze direct:

```bash change admin
# RHEL / Rocky / AlmaLinux:
sudo dnf install -y hyperv-daemons
sudo systemctl enable --now hypervkvpd hypervvssd hypervfcopyd

# Ubuntu (alternatief op Debian/Ubuntu-hosts):
# sudo apt-get update && sudo apt-get install -y linux-cloud-tools-virtual linux-cloud-tools-$(uname -r)
```

## Voorbeeld

Gezonde uitvoer van `Get-VMIntegrationService` op de host en `lsmod` binnen een Rocky Linux 9-gast:

```text output
Name                    Enabled PrimaryStatusDescription
----                    ------- ------------------------
Guest Service Interface    True OK
Heartbeat                  True OK
Key-Value Pair Exchange    True OK
Shutdown                   True OK
Time Synchronization       True OK
VSS                        True OK

# In Linux-gast (lsmod):
hv_balloon             36864  0
hv_utils               45056  3
hv_netvsc              98304  0
hv_storvsc             28672  2
hv_vmbus              143360  6 hv_balloon,hv_utils,hv_netvsc,hv_storvsc,hv_sock,hid_hyperv
```

## Veelvoorkomende fouten

- **VSS-status blijft leeg of `No Contact`**: De kernelmodule `hv_utils` is geladen, maar de userspace-daemon `hypervvssd` (`hv-vss-daemon`) ontbreekt of is gestopt. Hierdoor mislukken host-level back-ups of zijn ze niet crash-consistent.
- **Geen IP-adres zichtbaar in Hyper-V Manager**: De daemon `hypervkvpd` (`hv-kvp-daemon`) draait niet in het gast-OS, waardoor de host geen netwerkinformatie via KVP ontvangt.
- **Tijdsdrift door dubbele synchronisatie**: Zowel `chronyd`/`systemd-timesyncd` als de Hyper-V *Time Synchronization*-service corrigeren de klok tegelijk. Gebruik op productieservers bij voorkeur NTP (`chrony`) en zet de Hyper-V tijdssynchronisatie uit of configureer PTP (`/dev/ptp_hyperv`).
- **Kernel-update zonder bijpassende cloud-tools op Ubuntu**: Na een kernel-upgrade starten de `hv-*`-daemons niet meer als het bijbehorende `linux-cloud-tools-<kernelversie>`-pakket niet is meegeüpdatet.

## Controle achteraf

- Alle relevante services in `Get-VMIntegrationService` tonen `PrimaryStatusDescription : OK`.
- `Get-VMNetworkAdapter -VMName "LNX-APP01"` rapporteert het actuele IPv4-adres van de Linux-gast.
- Een test-shutdown met `Stop-VM -Name "LNX-APP01"` sluit Linux netjes af zonder geforceerde stroomonderbreking.

---
id: virt-hyperv-bandwidth-management-qos
title: Virtueel netwerkverkeer per VM begrenzen en garanderen met Hyper-V Bandwidth Management
category: virtualisatie
subcategory: Hyper-V
description: Maximale bandbreedte begrenzen en minimale bandbreedte garanderen per VM-netwerkadapter met Hyper-V QoS op de virtuele switch.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Networking]
tags: [hyper-v, qos, bandwidth-management, vmswitch, netwerk, throttling, weight, absolute, vmnetworkadapter]
wp: [B1-K2-W1, P2-K1-W1]
related: [hyperv-virtual-switches, virt-hyperv-port-mirroring-netwerk-diagnose, hyperv-vm-aanmaken-powershell, hyperv-manager-vs-powershell-cheatsheet]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vmnetworkadapter | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat één drukke VM (zoals een back-upserver of bestandsserver) de volledige fysieke netwerkverbinding van een Hyper-V-host verzadigt. Met Hyper-V Bandwidth Management (QoS) stel je per virtuele netwerkadapter zowel een bovengrens (*Maximum Bandwidth*) als een gegarandeerde ondergrens (*Minimum Bandwidth*) in.

## Architectuur en kernbegrippen

Bandbreedtebeheer in Hyper-V bestaat uit twee mechanismen op de virtuele switch:

- **Maximum Bandwidth (Cap)**: Begrenst het uitgaande netwerkverkeer van een VM-adapter hard in bits per seconde (bps). Dit werkt onafhankelijk van de switch-modus.
- **Minimum Bandwidth (Reservation)**: Garandeert een aandeel van de beschikbare uplink-capaciteit zodra er congestie ontstaat. Zolang de lijn niet vol zit, mogen andere VM's de ongebruikte capaciteit benutten.

De reserveringsmodus (`MinimumBandwidthMode`) wordt bij het **aanmaken** van de virtuele switch vastgelegd en kan achteraf niet meer worden gewijzigd zonder de switch opnieuw te bouwen.

| Modus (`MinimumBandwidthMode`) | Eenheid per VM-adapter | Gedrag bij congestie | Aanbevolen gebruik |
| --- | --- | --- | --- |
| `Weight` (standaard bij SET/PowerShell) | Relatief gewicht (`1` tot `100`) | Verdeling naar rato van toegekende gewichten | Flexibele multi-tenant of gemengde 10/25 GbE-hosts |
| `Absolute` | Vaste waarde in bps | Garandeert exact het opgegeven aantal bits/s | Strikte SLA-reserveringen met bekende fysieke lijnsnelheid |
| `None` | Geen minimum mogelijk | Alleen `MaximumBandwidth` wordt afgedwongen | Testomgevingen zonder garanties |

## Configuratie en commando's

Controleer eerst welke bandbreedtemodus je bestaande virtuele switches gebruiken en wat de huidige QoS-instellingen van een VM zijn:

```powershell safe
Get-VMSwitch | Select-Object Name, SwitchType, BandwidthReservationMode, DefaultFlowMinimumBandwidthWeight
Get-VMNetworkAdapter -VMName "BACKUP01" | Select-Object VMName, Name, SwitchName, BandwidthSetting
```

Maak indien nodig een nieuwe externe virtuele switch met gewichtsgebaseerde bandbreedtereservering:

```powershell change admin
New-VMSwitch -Name "vSwitch-Prod" -NetAdapterName "NIC-10GbE-1" -AllowManagementOS $false -MinimumBandwidthMode Weight
```

Begrens de back-up-VM op maximaal 500 Mbps (`500000000` bps) en ken een laag gewicht (`10`) toe, terwijl een bedrijfskritische SQL-VM een hoog gewicht (`50`) zonder maximumcap krijgt:

```powershell change admin
Set-VMNetworkAdapter -VMName "BACKUP01" -MaximumBandwidth 500000000 -MinimumBandwidthWeight 10
Set-VMNetworkAdapter -VMName "SQL01" -MaximumBandwidth 0 -MinimumBandwidthWeight 50
```

## Voorbeeld

Uitvoer van de controle op de switch en de toegepaste bandbreedte-instellingen op `BACKUP01`:

```text output
Name         SwitchType BandwidthReservationMode DefaultFlowMinimumBandwidthWeight
----         ---------- ------------------------ ---------------------------------
vSwitch-Prod   External                   Weight                                 1

VMName   Name            SwitchName   BandwidthSetting
------   ----            ----------   ----------------
BACKUP01 Network Adapter vSwitch-Prod Microsoft.HyperV.PowerShell.VMNetworkAdapterBandwidthSetting
```

Met `(Get-VMNetworkAdapter -VMName "BACKUP01").BandwidthSetting` lees je de exacte numerieke waarden uit:

```text output
MinimumBandwidthAbsolute : 0
MinimumBandwidthWeight   : 10
MaximumBandwidth         : 500000000
```

## Veelvoorkomende fouten

- **Megabits invullen in plaats van bits per seconde**: `Set-VMNetworkAdapter -MaximumBandwidth 500` begrenst de VM op 500 **bps** in plaats van 500 Mbps, waardoor de VM praktisch onbereikbaar wordt. Gebruik altijd bits per seconde (`500000000` of `500MB` vermijden omdat `MB` in bytes rekent).
- **Verkeerde parameter voor de switch-modus**: `-MinimumBandwidthWeight` gebruiken op een switch die met `-MinimumBandwidthMode Absolute` is aangemaakt levert een foutmelding op (en vice versa).
- **Inkomend verkeer verwachten te begrenzen**: Hyper-V VM-level QoS begrenst primair het **uitgaande** (egress) verkeer vanaf de virtuele netwerkadapter naar de switch; voor inkomend verkeer (ingress) is regulatie op de fysieke switch of firewall nodig.
- **SR-IOV gecombineerd met switch-QoS**: Wanneer SR-IOV actief is op een VM-adapter, omzeilt dataverkeer de virtuele switch, waardoor softwarematige Hyper-V Bandwidth Management niet wordt toegepast.

## Controle achteraf

- `(Get-VMNetworkAdapter -VMName "BACKUP01").BandwidthSetting` toont `MaximumBandwidth : 500000000` en `MinimumBandwidthWeight : 10`.
- Tijdens een doorvoertest (bijv. met `iperf3` vanaf `BACKUP01`) vlakt de uitgaande snelheid af rond 500 Mbps.
- De latentie en doorvoer van `SQL01` blijven stabiel tijdens gelijktijdige belasting vanaf `BACKUP01`.

---
id: virt-hyperv-numa-spanning-processor-compat
title: Processor Compatibility Mode en NUMA Spanning in Hyper-V clusters afstemmen
category: virtualisatie
subcategory: Hyper-V
description: Balans vinden tussen Live Migration-compatibiliteit en optimale geheugenlatentie door Processor Compatibility Mode en NUMA Spanning correct in te stellen.
kind: concept
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, PowerShell, Failover Clustering]
tags: [hyper-v, numa, numa-spanning, processor-compatibility, live-migration, cpu, cluster, prestaties, memory-latency]
wp: [P2-K1-W1, P2-K2-W1]
related: [virtualisatie-numa-cpu-ready-overcommit-uitleg, hyperv-replica-live-migration-cluster, hyperv-dynamic-memory-capaciteit, hyperv-vm-aanmaken-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/manage/hyper-v-virtual-machine-numa-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe **NUMA Spanning** en **Processor Compatibility Mode** de prestaties en mobiliteit van VM's in een Hyper-V-cluster beïnvloeden. Met de juiste afstemming voorkom je Live Migration-fouten tussen verschillende CPU-generaties en minimaliseer je geheugenlatentie voor zware workloads zoals SQL Server.

## Architectuur en kernbegrippen

In een fysieke server met meerdere processor-sockets heeft elke CPU-socket zijn eigen lokale geheugenbank (*NUMA-node*). Toegang tot lokaal geheugen is aanzienlijk sneller dan toegang over de interconnect naar een andere socket (*remote NUMA access*).

- **NUMA Spanning (host-instelling)**: Staat standaard aan (`$true`). Hyper-V mag een VM dan verdelen over meerdere fysieke NUMA-nodes als één node niet genoeg vrij RAM heeft. Dat verhoogt de kans dat een VM kan starten, maar kan bij latentiegevoelige workloads merkbare prestatiedaling veroorzaken.
- **Processor Compatibility Mode (VM-instelling)**: Maskeert nieuwere CPU-instructiesets (zoals specifieke AVX-uitbreidingen) zodat een draaiende VM via Live Migration kan verhuizen tussen hosts met verschillende CPU-generaties van **dezelfde fabrikant** (Intel naar Intel of AMD naar AMD).

| Instelling | Niveau | Voordeel | Nadeel / Beperking |
| --- | --- | --- | --- |
| `NumaSpanningEnabled = $true` | Host | Hogere VM-dichtheid, VM start ook bij gefragmenteerd RAM | Kans op remote NUMA-toegang en hogere geheugenlatentie |
| `NumaSpanningEnabled = $false` | Host | Strikte lokale NUMA-toewijzing, voorspelbare prestaties | VM start niet als geen enkele NUMA-node genoeg vrij RAM heeft |
| `CompatibilityForMigrationEnabled = $true` | VM | Live Migration mogelijk tussen verschillende CPU-generaties | Oudere gemeenschappelijke instructieset; iets lagere piekprestaties |
| `CompatibilityForMigrationEnabled = $false` | VM | Volledige benutting van moderne host-CPU-instructies | Live Migration faalt bij afwijkende CPU-generatie in het cluster |

## Configuratie en commando's

Inspecteer eerst de fysieke NUMA-topologie van de host, de huidige NUMA Spanning-status en de processorinstellingen van een VM:

```powershell safe
Get-VMHostNumaNode | Select-Object NodeId, ProcessorsAvailability, MemoryTotal, MemoryAvailable
Get-VMHost | Select-Object ComputerName, NumaSpanningEnabled
Get-VMProcessor -VMName "SQL01" | Select-Object VMName, Count, CompatibilityForMigrationEnabled, MaximumCountPerNumaNode, MaximumCountPerNumaSocket
```

Schakel Processor Compatibility Mode in voor een cluster-VM (de VM moet hiervoor uitgeschakeld zijn):

```powershell change admin
Stop-VM -Name "SQL01"
Set-VMProcessor -VMName "SQL01" -CompatibilityForMigrationEnabled $true
Start-VM -Name "SQL01"
```

Pas op een dedicated database-host eventueel NUMA Spanning aan en herstart de Hyper-V Virtual Machine Management Service (`vmms`; draaiende VM's blijven hierbij actief):

```powershell change admin
Set-VMHost -NumaSpanningEnabled $false
Restart-Service vmms
```

## Voorbeeld

Uitvoer van `Get-VMHostNumaNode` en `Get-VMProcessor` op een dual-socket Hyper-V-host met 256 GB RAM per socket:

```text output
NodeId ProcessorsAvailability MemoryTotal MemoryAvailable
------ ---------------------- ----------- ---------------
     0                     16      262144          184320
     1                     16      262144          196608

VMName Count CompatibilityForMigrationEnabled MaximumCountPerNumaNode MaximumCountPerNumaSocket
------ ----- -------------------------------- ----------------------- --------------------------
SQL01      8                             True                      16                          1
```

## Veelvoorkomende fouten

- **Live Migration proberen tussen Intel en AMD**: Processor Compatibility Mode werkt uitsluitend tussen CPU's van **dezelfde fabrikant**. Migratie tussen Intel Xeon en AMD EPYC wordt niet ondersteund.
- **Dynamic Memory combineren met strikte vNUMA**: Zodra Dynamic Memory actief is op een VM, schakelt Hyper-V de presentatie van virtuele NUMA-topologie aan het gast-OS uit en toont slechts één virtuele NUMA-node. Gebruik voor grote NUMA-bewuste database-VM's altijd vast geheugen (*Static Memory*).
- **NUMA Spanning uitschakelen zonder capaciteitsmarge**: Als een VM meer RAM vraagt dan vrij is binnen één fysieke NUMA-node, weigert Hyper-V de VM te starten met een geheugentekortmelding, zelfs wanneer het totale vrije RAM van de host voldoende lijkt.
- **Compatibility Mode wijzigen op een draaiende VM**: `Set-VMProcessor -CompatibilityForMigrationEnabled` vereist dat de VM in de status `Off` staat; op een actieve of gepauzeerde VM faalt het commando.

## Controle achteraf

- `Get-VMProcessor -VMName "SQL01"` bevestigt `CompatibilityForMigrationEnabled : True`.
- Een test met `Move-VM` (Live Migration) naar een cluster-node met een andere CPU-generatie van dezelfde fabrikant slaagt zonder foutmelding.
- Voor zware VM's overschrijdt het aantal toegekende vCPU's en RAM niet onnodig de grenzen van één fysieke NUMA-node uit `Get-VMHostNumaNode`.

---
id: virt-hyperv-vhdx-shared-guest-clustering
title: Shared VHDX en VHD Set (.vhds) gebruiken voor guest-level Failover Clustering in Hyper-V
category: virtualisatie
subcategory: Hyper-V
description: Gedeelde virtuele schijven configureren met VHD Set (.vhds) voor een Windows Failover Cluster binnen gast-VM's op Hyper-V.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, PowerShell, Failover Clustering, Storage]
tags: [hyper-v, vhds, vhd-set, shared-vhdx, guest-cluster, failover-clustering, scsi, csv, persistent-reservations]
wp: [B1-K2-W1, P2-K1-W1]
related: [hyperv-vhdx-beheer-powershell, hyperv-replica-live-migration-cluster, hyperv-checkpoints, hyperv-vm-aanmaken-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/deploy/deploy-a-guest-cluster-using-a-shared-virtual-hard-disk | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een *guest-level* Windows Failover Cluster (bijvoorbeeld voor SQL Server Failover Cluster Instances of een file server cluster) bouwen door één gedeelde virtuele schijf tegelijk aan meerdere VM's te koppelen via een **VHD Set (`.vhds`)**. Zo heb je geen directe Fibre Channel- of iSCSI-koppeling vanuit de gast-VM's naar het SAN nodig.

## Architectuur en kernbegrippen

Hyper-V ondersteunt twee formaten voor gedeelde virtuele schijven met SCSI Persistent Reservations: het oudere **Shared VHDX** (`.vhdx`) en de moderne opvolger **VHD Set** (`.vhds`). Beide moeten opgeslagen staan op gedeelde host-opslag: een **Cluster Shared Volume (CSV)** of een **Scale-Out File Server (SMB 3.0)**.

Een VHD Set bestaat op schijf uit twee bestanden: een klein metadata-bestand (`.vhds`) en een gekoppeld data-bestand (`.avhdx`). Dankzij deze splitsing ondersteunt `.vhds` functies die bij klassieke Shared VHDX ontbreken.

| Eigenschap | Legacy Shared VHDX (`.vhdx`) | VHD Set (`.vhds`) |
| --- | --- | --- |
| Online vergroten (`Resize-VHD`) | Niet ondersteund | Volledig ondersteund |
| Host-level back-up en checkpoints | Niet ondersteund | Ondersteund via VHD Set-snapshots |
| Hyper-V Replica-ondersteuning | Niet ondersteund | Ondersteund (inclusief guest-clusters) |
| Vereiste opslaglocatie | CSV of SMB 3.0 Scale-Out File Server | CSV of SMB 3.0 Scale-Out File Server |
| Controller-type in VM | Virtuele SCSI-controller | Virtuele SCSI-controller |

## Configuratie en commando's

Maak op een Cluster Shared Volume een nieuwe VHD Set aan door de extensie `.vhds` op te geven:

```powershell change admin
New-VHD -Path "C:\ClusterStorage\Volume1\Shared\SQL-Data.vhds" -SizeBytes 100GB -Dynamic
New-VHD -Path "C:\ClusterStorage\Volume1\Shared\SQL-Witness.vhds" -SizeBytes 1GB -Dynamic
```

Koppel beide VHD Sets met `-ShareVirtualDisk` aan de SCSI-controller van beide guest-cluster-nodes:

```powershell change admin
$Nodes = @("SQL-NODE1", "SQL-NODE2")
foreach ($VM in $Nodes) {
    Add-VMHardDiskDrive -VMName $VM -ControllerType SCSI -Path "C:\ClusterStorage\Volume1\Shared\SQL-Data.vhds" -ShareVirtualDisk
    Add-VMHardDiskDrive -VMName $VM -ControllerType SCSI -Path "C:\ClusterStorage\Volume1\Shared\SQL-Witness.vhds" -ShareVirtualDisk
}
```

Controleer daarna de gedeelde schijfkoppeling en de VHD Set-metadata:

```powershell safe
Get-VMHardDiskDrive -VMName "SQL-NODE1", "SQL-NODE2" | Where-Object { $_.SupportPersistentReservations -eq $true } | Select-Object VMName, ControllerType, ControllerNumber, ControllerLocation, Path, SupportPersistentReservations
Get-VHDSet -Path "C:\ClusterStorage\Volume1\Shared\SQL-Data.vhds"
```

## Voorbeeld

Uitvoer van `Get-VMHardDiskDrive` en `Get-VHDSet` na het koppelen aan beide cluster-VM's:

```text output
VMName    ControllerType ControllerNumber ControllerLocation Path                                              SupportPersistentReservations
------    -------------- ---------------- ------------------ ----                                              -----------------------------
SQL-NODE1           SCSI                0                  1 C:\ClusterStorage\Volume1\Shared\SQL-Data.vhds                             True
SQL-NODE1           SCSI                0                  2 C:\ClusterStorage\Volume1\Shared\SQL-Witness.vhds                          True
SQL-NODE2           SCSI                0                  1 C:\ClusterStorage\Volume1\Shared\SQL-Data.vhds                             True
SQL-NODE2           SCSI                0                  2 C:\ClusterStorage\Volume1\Shared\SQL-Witness.vhds                          True

Path               : C:\ClusterStorage\Volume1\Shared\SQL-Data.vhds
AllPaths           : {C:\ClusterStorage\Volume1\Shared\SQL-Data.vhds, C:\ClusterStorage\Volume1\Shared\SQL-Data_3F9A1C2B.avhdx}
SnapshotIdList     : {}
```

## Veelvoorkomende fouten

- **`.vhds` opslaan op lokale schijf in plaats van CSV/SMB 3.0**: De schijf kan wel worden aangemaakt, maar zodra je deze met `-ShareVirtualDisk` aan twee VM's koppelt of een VM wilt starten, meldt Hyper-V dat gedeelde schijven niet op lokale NTFS/ReFS-volumes worden ondersteund.
- **Vergeten van `-ShareVirtualDisk`**: De eerste VM start normaal, maar de tweede VM faalt met een toegangs- of vergrendelingsfout (*The process cannot access the file because it is being used by another process*).
- **Schijf in beide gasten tegelijk online zetten zonder Failover Clustering**: Zonder Windows Failover Clustering (SCSI Persistent Reservations) raakt het NTFS-bestandssysteem direct corrupt als beide VM's gelijktijdig schrijven.
- **Anti-affinity op het host-cluster vergeten**: Als `SQL-NODE1` en `SQL-NODE2` op dezelfde fysieke Hyper-V-host draaien, gaat het volledige guest-cluster down bij één host-storing. Configureer *AntiAffinityClassNames* op de clusterrollen van de VM's.

## Controle achteraf

- `SupportPersistentReservations` staat op `True` voor alle gedeelde schijven op beide VM's.
- Binnen het gast-OS slagen alle *Storage*-tests van `Test-Cluster -Node SQL-NODE1,SQL-NODE2` inclusief *Validate SCSI-3 Persistent Reservation*.
- Een online resize met `Resize-VHD -Path "C:\ClusterStorage\Volume1\Shared\SQL-Data.vhds" -SizeBytes 150GB` wordt zonder downtime herkend in het gast-OS.

---
id: virt-hyperv-replica-extended-replication
title: Hyper-V Extended Replication (A -> B -> C) en testfailover in een geïsoleerd netwerk
category: virtualisatie
subcategory: Hyper-V
description: Drietraps Hyper-V Replica (Extended Replication) configureren en een niet-verstorende testfailover uitvoeren in een geïsoleerde virtuele switch.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, PowerShell, Disaster Recovery]
tags: [hyper-v, replica, extended-replication, disaster-recovery, test-failover, dr, kerberos, failover, backup]
wp: [P2-K1-W1, P2-K2-W1]
related: [hyperv-replica-live-migration-cluster, hyperv-virtual-switches, virt-hyperv-export-snapshot-checkpoint-herstel, hyperv-checkpoints]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/manage/set-up-hyper-v-replica | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een bestaande Hyper-V Replica-koppeling (Primary A naar Replica B) uitbreiden met een derde locatie (Extended Replica C) voor extra uitwijkzekerheid, en vervolgens een **Test Failover** uitvoeren in een geïsoleerd netwerk zonder de productie-VM of lopende replicatie te verstoren.

## Architectuur en kernbegrippen

Bij standaard Hyper-V Replica wordt een VM op host **A** asynchroon gerepliceerd naar host **B** (met intervallen van 30 seconden, 5 minuten of 15 minuten). Met **Extended Replication** stuurt host **B** de ontvangen wijzigingslogboeken door naar een derde host **C** (bijvoorbeeld een off-site datacenter).

Voor Extended Replication gelden specifieke randvoorwaarden: het replicatie-interval tussen B en C is beperkt tot **5 minuten (`300` s)** of **15 minuten (`900` s)**, en het interval van B naar C moet gelijk zijn aan of groter dan het interval tussen A en B.

| Rol | Locatie | Taak | Ondersteunde frequentie |
| --- | --- | --- | --- |
| Primary Server (A) | Primair datacenter | Draait productie-VM en genereert replicatielogs | 30 s, 300 s of 900 s naar B |
| Replica Server (B) | Lokale uitwijk / tweede zaal | Ontvangt logs van A en stuurt ze door naar C | 300 s of 900 s naar C |
| Extended Replica (C) | Off-site / DR-locatie | Houdt derde kopie gereed voor rampenherstel | Ontvanger (eindpunt) |
| Test Failover-VM | Op B of C | Tijdelijke kloon (`<VM> - Test`) op geïsoleerde switch | Verstoort lopende replicatie niet |

## Configuratie en commando's

Schakel op Replica-server **B** de uitgebreide replicatie in richting Extended Replica-server **C** en start de initiële replicatie:

```powershell change admin
# Uitvoeren op Replica Server B (waar ERP01 al als Replica bestaat):
Enable-VMReplication -VMName "ERP01" -ReplicaServerName "HV-EXT01.corp.local" -ReplicaServerPort 80 -AuthenticationType Kerberos -ReplicationFrequencySec 900 -RecoveryHistory 12
Start-VMInitialReplication -VMName "ERP01"
```

Maak op de uitwijkhost (**B** of **C**) een geïsoleerde *Private* virtuele switch aan, koppel deze als testfailover-netwerk aan de replica-VM en start de testfailover:

```powershell change admin
New-VMSwitch -Name "vSwitch-DR-Isolated" -SwitchType Private
Set-VMNetworkAdapter -VMName "ERP01" -TestReplicaSwitchName "vSwitch-DR-Isolated"
Start-VMFailover -VMName "ERP01" -AsTest
```

Controleer de replicatiestatus en de aangemaakte test-VM:

```powershell safe
Get-VMReplication -VMName "ERP01" | Select-Object VMName, Mode, State, Health, PrimaryServer, ReplicaServer, FrequencySec
Get-VM -Name "ERP01*" | Select-Object Name, State, Status
```

Ruim de tijdelijke test-VM na afloop van de DR-test netjes op:

```powershell change admin
Stop-VMFailover -VMName "ERP01"
```

## Voorbeeld

Uitvoer op Replica Server B en na het starten van de testfailover:

```text output
VMName Mode            State       Health PrimaryServer       ReplicaServer       FrequencySec
------ ----            -----       ------ -------------       -------------       ------------
ERP01  Replica         Replicating Normal HV-PROD01.corp.local HV-DR01.corp.local          300
ERP01  ExtendedReplica Replicating Normal HV-DR01.corp.local   HV-EXT01.corp.local         900

Name         State   Status
----         -----   ------
ERP01        Off     Operating normally
ERP01 - Test Running Operating normally
```

## Veelvoorkomende fouten

- **Testfailover zonder geïsoleerde switch starten**: Als `TestReplicaSwitchName` niet is ingesteld, start de test-VM zonder netwerk of (bij handmatige koppeling aan de productieswitch) veroorzaakt direct IP- en Active Directory-conflicten met de draaiende productie-VM.
- **30-seconden-interval kiezen voor Extended Replication**: Hyper-V ondersteunt 30 seconden alleen tussen Primary (A) en Replica (B). Voor B -> C accepteert `Enable-VMReplication` uitsluitend `300` of `900` seconden.
- **Test-VM handmatig verwijderen in plaats van `Stop-VMFailover`**: Handmatig verwijderen laat de replicatiestatus soms in een afwijkende toestand achter; gebruik altijd `Stop-VMFailover -VMName` om de tijdelijke kloon en differencing disks schoon op te ruimen.
- **Firewallpoorten vergeten op Extended Replica-host C**: Zorg dat de Windows Firewall-regel *Hyper-V Replica HTTP Listener (TCP-In)* (poort 80) of HTTPS (poort 443) ook op host C is ingeschakeld.

## Controle achteraf

- `Get-VMReplication` rapporteert `State : Replicating` en `Health : Normal` voor zowel `Replica` als `ExtendedReplica`.
- Tijdens de testfailover start `ERP01 - Test` op in `vSwitch-DR-Isolated` zonder dat `ERP01` op de productiehost wordt geraakt.
- Na `Stop-VMFailover -VMName "ERP01"` is de tijdelijke VM `ERP01 - Test` volledig verdwenen.

---
id: virt-hyperv-automatic-start-stop-actions
title: Automatische startvertraging en gecontroleerde stop-acties per Hyper-V VM configureren
category: virtualisatie
subcategory: Hyper-V
description: Startvolgorde met opstartvertraging en nette afsluitacties per Hyper-V VM instellen om bootstorms en datacorruptie bij host-reboots te voorkomen.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: beginner
tech: [Hyper-V, PowerShell, Windows Server]
tags: [hyper-v, automatic-start, automatic-stop, startup-delay, shutdown, bootstorm, vm-beheer, patching, onderhoud]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-vm-aanmaken-powershell, hyperv-integration-services, virt-hyperv-smart-paging-geheugendruk, hyperv-manager-vs-powershell-cheatsheet]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vm | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheersen in welke volgorde VM's automatisch opstarten na een herstart van een stand-alone Hyper-V-host, en afdwingen dat VM's netjes worden afgesloten wanneer de host herstart voor updates of onderhoud. Dit voorkomt *bootstorms* en voorkomt dat applicatieservers eerder starten dan Domain Controllers of databases.

## Architectuur en kernbegrippen

Elke Hyper-V-VM heeft drie instellingen voor host-geïnitieerd opstarten en afsluiten: `AutomaticStartAction`, `AutomaticStartDelay` (in seconden) en `AutomaticStopAction`. Standaard zet Hyper-V de stop-actie op `Save`. Voor bedrijfskritische servers (met name Active Directory Domain Controllers en SQL-servers) is `Save` ongewenst vanwege kloksprongen, verbroken netwerkverbindingen en mogelijke USN-rollbackrisico's.

Let op: in een **Hyper-V Failover Cluster** worden startvolgorde en failback beheerd door de Cluster-service (via rollen en *Priority*), niet door de lokale VM-instelling `AutomaticStartAction`.

| Parameter | Waarde | Gedrag bij host-herstart | Aanbevolen toepassing |
| --- | --- | --- | --- |
| `AutomaticStartAction` | `Nothing` | VM blijft uit na herstart van host | Test-VM's of tijdelijke labservers |
| `AutomaticStartAction` | `StartIfRunning` | Start alleen als VM vóór host-stop actief was | Standaard voor de meeste productieservers |
| `AutomaticStartAction` | `Start` | Start altijd, ook als VM eerder uit stond | Kerninfrastructuur (DC, DNS, DHCP, firewall) |
| `AutomaticStopAction` | `ShutDown` | Stuurt netjes afsluitsignaal via Integration Services | Aanbevolen standaard voor Windows- en Linux-servers |
| `AutomaticStopAction` | `Save` | Schrijft RAM naar schijf en pauzeert VM | Alleen voor losse werkstations/labs zonder AD/DB |
| `AutomaticStopAction` | `TurnOff` | Harde stroomonderbreking zonder gast-shutdown | Vermijden in productie (risico op datacorruptie) |

## Configuratie en commando's

Controleer eerst de huidige start- en stop-instellingen van alle VM's op de host:

```powershell safe
Get-VM | Select-Object Name, AutomaticStartAction, AutomaticStartDelay, AutomaticStopAction | Format-Table -AutoSize
```

Configureer een gestaffelde opstartvolgorde: eerst de Domain Controller (`0` s), daarna de SQL-server (`60` s) en vervolgens de applicatieserver (`120` s), allemaal met nette `ShutDown`:

```powershell change admin
Set-VM -Name "DC01"  -AutomaticStartAction Start          -AutomaticStartDelay 0   -AutomaticStopAction ShutDown
Set-VM -Name "SQL01" -AutomaticStartAction StartIfRunning -AutomaticStartDelay 60  -AutomaticStopAction ShutDown
Set-VM -Name "APP01" -AutomaticStartAction StartIfRunning -AutomaticStartDelay 120 -AutomaticStopAction ShutDown
```

Wil je alle VM's op een host in één keer op `ShutDown` zetten (bijvoorbeeld als baseline-beleid):

```powershell change admin
Get-VM | Set-VM -AutomaticStopAction ShutDown
```

## Voorbeeld

Overzichtsuitvoer na het instellen van de gestaffelde startvertragingen en stop-acties:

```text output
Name  AutomaticStartAction AutomaticStartDelay AutomaticStopAction
----  -------------------- ------------------- -------------------
DC01                 Start                   0            ShutDown
SQL01       StartIfRunning                  60            ShutDown
APP01       StartIfRunning                 120            ShutDown
LAB01              Nothing                   0            ShutDown
```

## Veelvoorkomende fouten

- **Domain Controller op `Save` laten staan**: Na het hervatten van een opgeslagen status kan de systeemklok achterlopen en kunnen replicatietokens ongeldig zijn. Zet Domain Controllers altijd op `AutomaticStopAction ShutDown`.
- **ShutDown ingesteld terwijl Integration Services niet werken**: Als de *Operating System Shutdown*-service in het gast-OS niet reageert (bijvoorbeeld bij een vastgelopen OS of ontbrekende LIS-modules), valt Hyper-V na een time-out terug op een harde `TurnOff`.
- **Alle VM's op `AutomaticStartDelay 0` laten staan**: Bij 15+ VM's op één host veroorzaakt gelijktijdig opstarten een zware disk- en CPU-piek (*bootstorm*), waardoor services binnen het gast-OS in time-out gaan.
- **Verwachten dat `AutomaticStartDelay` in een cluster werkt**: Voor geclusterde VM's bepaalt Failover Clustering de startvolgorde; pas daarvoor de rolprioriteit (*Startup Priority*) in Failover Cluster Manager aan.

## Controle achteraf

- `Get-VM | Select-Object Name, AutomaticStartAction, AutomaticStartDelay, AutomaticStopAction` toont geen enkele productieserver meer op `Save` of `TurnOff`.
- `Get-VMIntegrationService -VMName * -Name "Shutdown"` toont `Enabled : True` en `PrimaryStatusDescription : OK` voor alle draaiende VM's.
- Een geplande herstart van de host sluit alle VM's netjes af en start ze in de gewenste volgorde weer op.

---
id: virt-hyperv-smart-paging-geheugendruk
title: Hyper-V Smart Paging begrijpen, opsporen en voorkomen door juiste Startup RAM-configuratie
category: virtualisatie
subcategory: Hyper-V
description: Hoe Hyper-V Smart Paging werkt tijdens VM-herstarts onder geheugendruk, hoe je actief gebruik opspoort en hoe je het voorkomt.
kind: troubleshooting
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Windows Server]
tags: [hyper-v, smart-paging, dynamic-memory, startup-ram, minimum-ram, geheugendruk, performance, bin-bestand, troubleshooting]
wp: [B1-K2-W2, P2-K1-W2]
related: [hyperv-dynamic-memory-capaciteit, virt-hyperv-automatic-start-stop-actions, virt-hyperv-numa-spanning-processor-compat, hyperv-vm-aanmaken-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/hh831766(v=ws.11) | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wanneer Hyper-V **Smart Paging** inschakelt, waarom een herstartende VM daardoor plotseling extreem traag kan worden en hoe je met de juiste verhouding tussen *Startup RAM* en *Minimum RAM* Smart Paging voorkomt.

## Architectuur en kernbegrippen

Smart Paging is een tijdelijk noodmechanisme binnen Hyper-V Dynamic Memory. Het wordt **uitsluitend** geactiveerd wanneer aan alle drie de onderstaande voorwaarden tegelijk wordt voldaan:

1. Een VM wordt **herstart** (niet bij een koude start).
2. De VM heeft `MinimumBytes` lager ingesteld dan `StartupBytes` (en draaide vlak voor de herstart met minder toegewezen RAM dan `StartupBytes`).
3. De Hyper-V-host heeft op dat moment onvoldoende vrij fysiek RAM (en kan onvoldoende geheugen terugvorderen van andere VM's) om `StartupBytes` toe te wijzen.

Om te voorkomen dat de herstart mislukt, gebruikt Hyper-V tijdelijk een schijfbestand (`.bin`) op de `SmartPagingFilePath` om het ontbrekende geheugen op te vangen. Zodra de VM volledig is opgestart en de Integration Services weer actief zijn, vordert Hyper-V het geheugen terug en verwijdert het Smart Paging-bestand. Omdat schijf-I/O vele malen trager is dan fysiek RAM, zakt de VM-prestatie tijdens Smart Paging sterk in.

| Situatie | Smart Paging actief? | Gevolg |
| --- | --- | --- |
| Koude start met te weinig host-RAM | Nee | VM start niet (foutmelding geheugentekort) |
| Herstart met `MinimumBytes == StartupBytes` | Nee | VM behoudt gegarandeerd genoeg fysiek RAM voor herstart |
| Herstart met `MinimumBytes < StartupBytes` en vrij host-RAM | Nee | Host kent direct fysiek RAM toe tot `StartupBytes` |
| Herstart met `MinimumBytes < StartupBytes` en volle host | Ja (tijdelijk) | Hoge disk-I/O en trage herstart tot boot is afgerond |

## Configuratie en commando's

Spoor direct op of een VM momenteel Smart Paging gebruikt en bekijk de geheugeninstellingen van alle VM's:

```powershell safe
Get-VM | Select-Object Name, DynamicMemoryEnabled,
    @{N='StartupGB';E={[math]::Round($_.MemoryStartup/1GB,2)}},
    @{N='MinGB';E={[math]::Round($_.MemoryMinimum/1GB,2)}},
    @{N='AssignedGB';E={[math]::Round($_.MemoryAssigned/1GB,2)}},
    MemoryStatus, SmartPagingFileInUse, SmartPagingFilePath | Format-Table -AutoSize
```

Voorkom Smart Paging op een gevoelige VM door `MinimumBytes` gelijk te zetten aan `StartupBytes` (of de RAM-overcommit op de host te verlagen):

```powershell change admin
Set-VMMemory -VMName "APP02" -DynamicMemoryEnabled $true -StartupBytes 4GB -MinimumBytes 4GB -MaximumBytes 8GB -Buffer 20
```

Wil je Smart Paging wel toestaan als vangnet voor minder kritische VM's, plaats de Smart Paging-locatie dan op een snelle SSD/NVMe-schijf met voldoende vrije ruimte (de VM moet hiervoor uit staan):

```powershell change admin
Stop-VM -Name "LAB02"
Set-VM -Name "LAB02" -SmartPagingFilePath "D:\HyperV\SmartPaging"
Start-VM -Name "LAB02"
```

## Voorbeeld

Uitvoer van het controlecommando waarop zichtbaar is dat `APP02` in `Low` geheugenstatus verkeert en actief Smart Paging gebruikt:

```text output
Name  DynamicMemoryEnabled StartupGB MinGB AssignedGB MemoryStatus SmartPagingFileInUse SmartPagingFilePath
----  -------------------- --------- ----- ---------- ------------ -------------------- -------------------
DC01                 False      4.00  4.00       4.00 OK                          False C:\ProgramData\Microsoft\Windows\Hyper-V
SQL01                False     32.00 32.00      32.00 OK                          False C:\ProgramData\Microsoft\Windows\Hyper-V
APP02                 True      4.00  1.00       2.45 Low                          True C:\ProgramData\Microsoft\Windows\Hyper-V
```

## Veelvoorkomende fouten

- **`MinimumBytes` veel te laag instellen (bijv. 512 MB bij 4 GB Startup RAM)**: De host laat extra VM's starten op basis van het lage verbruik, waardoor bij Windows Updates en herstarts meerdere VM's tegelijk in Smart Paging schieten.
- **Smart Paging op een volle C:-schijf laten staan**: Standaard wijst `SmartPagingFilePath` naar de systeem- of VM-map. Als meerdere VM's gelijktijdig paging-bestanden aanmaken, kan een krappe systeempartitie vollopen.
- **Smart Paging verwarren met de Windows pagefile (`pagefile.sys`)**: De `pagefile.sys` wordt beheerd door het gast-OS binnen de VM; Smart Paging wordt beheerd door de Hyper-V-host buiten het gast-OS en is alleen actief tijdens een herstart onder host-geheugendruk.
- **Onvoldoende fysiek host-RAM reserveren voor het host-OS**: Als de Hyper-V-host structureel minder dan 10-15% vrij RAM heeft, ontstaan geheugendruk en Smart Paging bij vrijwel elke patchronde.

## Controle achteraf

- `Get-VM | Where-Object { $_.SmartPagingFileInUse -eq $true }` geeft geen resultaten terug.
- Voor productieservers met Dynamic Memory geldt `MemoryMinimum -ge MemoryStartup`, of er is aantoonbaar voldoende vrij fysiek RAM op de host.
- Na een testherstart van `APP02` blijft `SmartPagingFileInUse` op `False` en start de VM zonder vertraging op.

---
id: virt-hyperv-port-mirroring-netwerk-diagnose
title: Hyper-V Virtual Switch Port Mirroring gebruiken om gast-VM-verkeer met Wireshark te analyseren
category: virtualisatie
subcategory: Hyper-V
description: Netwerkverkeer van een gast-VM spiegelen naar een aparte analyse-VM met Hyper-V Port Mirroring voor packet capture zonder agent in de doel-VM.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Networking, Wireshark]
tags: [hyper-v, port-mirroring, span, wireshark, tcpdump, vmswitch, packet-capture, troubleshooting, vlan-trunk]
wp: [B1-K2-W2, P2-K1-W2]
related: [hyperv-virtual-switches, virt-hyperv-bandwidth-management-qos, hyperv-vm-aanmaken-powershell, hyperv-manager-vs-powershell-cheatsheet]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vmnetworkadapter | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerkverkeer van een productie-VM of een gesloten appliance-VM analyseren met Wireshark of `tcpdump` zonder capture-software op de doel-VM zelf te installeren. Met **Hyper-V Port Mirroring** kopieert de virtuele switch alle pakketten van de bron-VM rechtstreeks naar een aparte analyse-VM op dezelfde host.

## Architectuur en kernbegrippen

Port Mirroring in Hyper-V werkt vergelijkbaar met een SPAN-poort op een fysieke netwerkswitch. De instelling wordt toegepast op de virtuele netwerkadapter van zowel de bron-VM (`Source`) als de ontvangende analyse-VM (`Destination`).

Beide VM's **moeten** aangesloten zijn op **dezelfde virtuele switch** op **dezelfde Hyper-V-host**. Het is best practice om de analyse-VM een tweede, dedicated virtuele netwerkadapter zonder IP-adres te geven voor de ontvangst van gespiegeld verkeer, zodat beheerverkeer en capture-verkeer gescheiden blijven.

| PortMirroring-modus | Rol van de VM-adapter | Gedrag op de virtuele switch |
| --- | --- | --- |
| `None` | Standaard | Geen spiegeling actief |
| `Source` | Te onderzoeken VM | Al het inkomende en uitgaande verkeer wordt gekopieerd |
| `Destination` | Analyse-VM (Wireshark / `tcpdump`) | Ontvangt een kopie van alle `Source`-adapters op dezelfde switch |

## Configuratie en commando's

Controleer eerst of beide VM's op dezelfde virtuele switch zitten en wat de namen van hun netwerkadapters zijn:

```powershell safe
Get-VMNetworkAdapter -VMName "WEB01", "SNIFFER01" | Select-Object VMName, Name, SwitchName, PortMirroringMode
```

Configureer `WEB01` als bron (`Source`) en de capture-adapter van `SNIFFER01` als bestemming (`Destination`):

```powershell change admin
Set-VMNetworkAdapter -VMName "WEB01" -PortMirroring Source
Set-VMNetworkAdapter -VMName "SNIFFER01" -Name "Capture-NIC" -PortMirroring Destination
```

Gebruikt de bron-VM VLAN-tagging (bijvoorbeeld VLAN 20), stel dan de capture-adapter van `SNIFFER01` in als VLAN-trunk zodat getagde pakketten niet door de switch worden gedropt:

```powershell change admin
Set-VMNetworkAdapterVlan -VMName "SNIFFER01" -VMNetworkAdapterName "Capture-NIC" -Trunk -AllowedVlanIdList 10,20,30 -NativeVlanId 1
```

Schakel Port Mirroring direct na het onderzoek weer uit om onnodige CPU- en switch-overhead te voorkomen:

```powershell change admin
Set-VMNetworkAdapter -VMName "WEB01" -PortMirroring None
Set-VMNetworkAdapter -VMName "SNIFFER01" -Name "Capture-NIC" -PortMirroring None
```

## Voorbeeld

Controle-uitvoer van alle VM-adapters op de host waarvoor Port Mirroring actief is:

```text output
VMName    Name            SwitchName   PortMirroringMode
------    ----            ----------   -----------------
WEB01     Network Adapter vSwitch-Prod            Source
SNIFFER01 Capture-NIC     vSwitch-Prod       Destination
```

## Veelvoorkomende fouten

- **Bron- en doel-VM zitten op verschillende hosts in een cluster**: Hyper-V Port Mirroring werkt niet over fysieke hosts heen. Migreer de analyse-VM eerst met Live Migration naar dezelfde host als de bron-VM.
- **Geen pakketten zichtbaar in Wireshark door VLAN-mismatch**: Als `WEB01` in Access-modus op VLAN 20 zit en `SNIFFER01` geen VLAN-configuratie heeft, filtert de virtuele switch het verkeer weg. Configureer `-Trunk` met de juiste `AllowedVlanIdList` op de `Destination`-adapter.
- **Promiscuous mode vergeten in Wireshark of `tcpdump`**: De netwerkkaart binnen de analyse-VM moet in promiscuous mode staan om pakketten te accepteren die voor het MAC-adres van `WEB01` bestemd zijn.
- **Port Mirroring aan laten staan na troubleshooting**: Langdurige spiegeling van een drukke VM belast de virtuele switch en de analyse-VM onnodig en kan bovendien gevoelig netwerkverkeer blootstellen.

## Controle achteraf

- Tijdens de analyse toont Wireshark of `tcpdump` op `SNIFFER01` daadwerkelijk verkeer van en naar het IP-adres van `WEB01`.
- Na afronding geeft `Get-VMNetworkAdapter -VMName * | Where-Object { $_.PortMirroringMode -ne "None" }` een lege uitvoer terug.

---
id: virt-hyperv-export-snapshot-checkpoint-herstel
title: Verwijderde of losgekoppelde Hyper-V VM's opnieuw registreren en AVHDX-ketens handmatig herstellen
category: virtualisatie
subcategory: Hyper-V
description: Een uit Hyper-V Manager verdwenen VM opnieuw registreren via het .vmcx-bestand en een verbroken of achtergebleven AVHDX-checkpointketen handmatig repareren en samenvoegen.
kind: troubleshooting
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, PowerShell, Storage]
tags: [hyper-v, import-vm, vmcx, avhdx, vhdx, merge-vhd, set-vhd, checkpoint, herstel, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [hyperv-checkpoints, hyperv-vhdx-beheer-powershell, virt-hyperv-vhdx-shared-guest-clustering, hyperv-manager-vs-powershell-cheatsheet]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/powershell/module/hyper-v/import-vm | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Hyper-V-VM herstellen die uit Hyper-V Manager is verwijderd terwijl de bestanden nog op schijf staan, of een beschadigde checkpoint-keten (`.avhdx` -> `.vhdx`) handmatig inspecteren, repareren en samenvoegen (*merge*) wanneer een back-upjob of mislukte samenvoeging losse differencing disks achterlaat.

## Architectuur en kernbegrippen

Sinds Windows Server 2016 slaat Hyper-V VM-configuraties op in binaire `.vmcx`-bestanden (met bijbehorende `.vmrs`-statusbestanden). Met `Import-VM` kun je een VM direct **in-place** opnieuw registreren zonder schijven te kopiëren.

Checkpoints gebruiken *differencing disks* (`.avhdx`) die elk verwijzen naar een bovenliggende schijf (*ParentPath*), tot aan de basisschijf (`.vhdx`). Als een map is verplaatst of hernoemd, kan de `ParentPath`-verwijzing breken waardoor de VM niet meer start. Maak **altijd eerst een bestandsniveau-kopie** van de `.vhdx`- en `.avhdx`-bestanden voordat je een handmatige `Merge-VHD` uitvoert.

| Commando | Functie | Risiconiveau |
| --- | --- | --- |
| `Import-VM -Path "<file>.vmcx"` | Registreert bestaande VM direct op huidige locatie (*Register in-place*) | Laag (geen kopie, behoudt VM-ID) |
| `Get-VHD` / `Test-VHD` | Leest `ParentPath`, schijftype en controleert ketenintegriteit | Veilig (alleen-lezen) |
| `Set-VHD -ParentPath` | Herstelt verbroken padverwijzing tussen `.avhdx` en parent-schijf | Gemiddeld (VM moet uit staan) |
| `Merge-VHD` | Voegt een `.avhdx` samen in de bovenliggende schijf | Hoog (wijzigt parent permanent; eerst kopiëren) |

## Configuratie en commando's

Controleer eerst de volledige keten vanaf het nieuwste `.avhdx`-bestand en test of alle koppelingen intact zijn:

```powershell safe
Get-VHD -Path "D:\HyperV\WEB01\Virtual Hard Disks\WEB01_A1B2C3D4.avhdx" | Select-Object Path, VhdType, ParentPath, FileSize
Test-VHD -Path "D:\HyperV\WEB01\Virtual Hard Disks\WEB01_A1B2C3D4.avhdx"
```

Is een VM per ongeluk uit Hyper-V Manager verwijderd maar staan de bestanden nog op schijf, registreer de VM dan opnieuw via het `.vmcx`-bestand:

```powershell change admin
Import-VM -Path "D:\HyperV\WEB01\Virtual Machines\8A1F2B3C-4D5E-6F70-8192-A3B4C5D6E7F8.vmcx"
```

Als een `.avhdx`-bestand zijn bovenliggende schijf niet meer vindt (bijvoorbeeld na verplaatsing van de map), herstel dan eerst de `ParentPath`-koppeling en voeg het bestand daarna samen met de basisschijf (terwijl de VM uitgeschakeld is):

```powershell change admin
Set-VHD -Path "D:\HyperV\WEB01\Virtual Hard Disks\WEB01_A1B2C3D4.avhdx" -ParentPath "D:\HyperV\WEB01\Virtual Hard Disks\WEB01.vhdx"
Merge-VHD -Path "D:\HyperV\WEB01\Virtual Hard Disks\WEB01_A1B2C3D4.avhdx" -DestinationPath "D:\HyperV\WEB01\Virtual Hard Disks\WEB01.vhdx"
```

Koppel na een handmatige merge de samengevoegde `.vhdx` als hoofdschijf aan de VM (indien de VM nog naar de oude `.avhdx` wees):

```powershell change admin
Set-VMHardDiskDrive -VMName "WEB01" -ControllerType SCSI -ControllerNumber 0 -ControllerLocation 0 -Path "D:\HyperV\WEB01\Virtual Hard Disks\WEB01.vhdx"
```

## Voorbeeld

Uitvoer van `Get-VHD` en `Test-VHD` op een intacte differencing-keten vóór het samenvoegen:

```text output
Path                                                    VhdType      ParentPath                                       FileSize
----                                                    -------      ----------                                       --------
D:\HyperV\WEB01\Virtual Hard Disks\WEB01_A1B2C3D4.avhdx Differencing D:\HyperV\WEB01\Virtual Hard Disks\WEB01.vhdx  4294967296

True
```

## Veelvoorkomende fouten

- **Handmatig een `.avhdx`-bestand verwijderen uit Verkenner**: De meest recente wijzigingen van de VM staan in het nieuwste `.avhdx`-bestand. Verwijderen zonder voorafgaande `Merge-VHD` leidt direct tot dataverlies of een niet-opstartbare VM.
- **Samenvoegen in verkeerde volgorde bij meerdere checkpoints**: Werk bij een keten van meerdere `.avhdx`-bestanden altijd van het **nieuwste** (bovenste) kindbestand naar beneden richting de basisschijf (`.vhdx`), of specificeer de basisschijf als `-DestinationPath` terwijl je vanaf het nieuwste kindbestand merget.
- **Onvoldoende vrije schijfruimte tijdens `Merge-VHD`**: Bij dynamische schijven groeit de basisschijf tijdens het samenvoegen voordat het `.avhdx`-bestand wordt vrijgegeven. Zorg voor voldoende vrije ruimte op het volume.
- **`-IgnoreIdMismatch` zonder noodzaak gebruiken**: Als een basisschijf per ongeluk is gewijzigd nadat een checkpoint werd gemaakt, kan forceren met `-IgnoreIdMismatch` ernstige bestandssysteemcorruptie veroorzaken. Gebruik dit alleen op een kopie in een noodscenario.

## Controle achteraf

- `Test-VHD -Path "D:\HyperV\WEB01\Virtual Hard Disks\WEB01.vhdx"` retourneert `True`.
- `Get-VMHardDiskDrive -VMName "WEB01"` wijst rechtstreeks naar de `.vhdx`-basisschijf en er staan geen onbedoelde `.avhdx`-bestanden meer in de keten.
- De VM start zonder foutmeldingen op en recente data (die vóór de merge in de `.avhdx` stond) is aanwezig in het gast-OS.
