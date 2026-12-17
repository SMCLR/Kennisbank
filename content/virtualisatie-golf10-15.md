---
id: virt-san-fibre-channel-wwn-zoning
title: Fibre Channel SAN-basis voor virtualisatie: HBA, WWN, Fabric A/B, Single-Initiator Zoning en LUN-masking
category: virtualisatie
subcategory: Opslag
description: Uitleg en basisconfiguratie van Fibre Channel SAN-opslag voor hypervisors met HBA's, WWN-adressen, redundante fabrics, single-initiator zoning en LUN-masking.
kind: concept
platform: VMware vSphere 8 / Linux
difficulty: gevorderd
tech: [Fibre Channel, SAN, VMware vSphere, Linux]
tags: [fibre-channel, san, hba, wwn, wwpn, zoning, lun-masking, fabric, multipathing, opslag]
wp: [B1-K2-W1, P2-K1-W1]
related: [iscsi-nas-san-concepten, virt-san-alua-active-active-passive, virtualisatie-nvme-over-fabrics-san-concept, vsphere-apd-pdl-storage-diagnose]
status: practice
errorcodes: []
source: Broadcom Brocade Fabric OS Administration Guide | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe een Fibre Channel (FC) SAN block-storage betrouwbaar en met lage latency aanbiedt aan virtualisatiehosts. Fibre Channel vormt een volledig gescheiden opslagnetwerk dat met redundante fabrics, strikte zoning en LUN-masking voorkomt dat hosts elkaars datastores corrumperen.

## Architectuur en kernbegrippen

In een enterprise FC-omgeving bevat elke hypervisor minimaal twee fysieke Host Bus Adapters (HBA's) of een dual-port HBA. Poort 1 verbindt uitsluitend met **Fabric A** (SAN-switch A) en poort 2 met **Fabric B** (SAN-switch B). Beide fabrics blijven fysiek en logisch volledig gescheiden: er loopt nooit een kabel tussen switch A en switch B.

Elke HBA-poort en elke storage-controllerpoort heeft een wereldwijd uniek 64-bits adres: het **WWPN** (*World Wide Port Name*). Op de SAN-switch bepaal je via **Single-Initiator Zoning** welke initiator (één HBA-poort van een host) mag communiceren met een of meerdere target-poorten van de storage-array. Op de storage-array zelf koppel je via **LUN-masking** specifieke LUN's aan de WWPN's van de clusterhosts.

| Component | Functie in het FC-SAN | Best practice |
| --- | --- | --- |
| `HBA` | Fysieke FC-adapter in de hypervisor (16/32/64 Gbps) | Minimaal 2 poorten over 2 aparte fabrics |
| `WWNN / WWPN` | Unieke 64-bits node- en poortadressen | Gebruik WWPN voor zoning (nooit alleen poortnummer) |
| `Fabric A / B` | Twee volledig gescheiden SAN-switches | Geen ISL tussen Fabric A en Fabric B |
| `Single-Initiator Zoning` | Switch-regel tussen 1 host-HBA en storage-targets | Voorkomt RSCN-broadcaststormen tussen hosts |
| `LUN-masking` | Toegangscontrole op de storage-array per hostgroep | Presenteer gedeelde LUN's aan alle clusterhosts |

## Configuratie en commando's

Controleer eerst de WWPN's en linkstatus van de FC-HBA's op een Linux-hypervisor of ESXi-host:

```bash safe
cat /sys/class/fc_host/host*/port_name
cat /sys/class/fc_host/host*/port_state
esxcli storage san fc list
```

Maak op een Brocade SAN-switch (Fabric A) aliassen aan voor de initiator en target, plaats ze in een single-initiator zone en activeer de configuratie:

```text
alicreate "ESXI01_HBA1", "10:00:00:90:fa:12:34:01"
alicreate "ARRAY01_SPA_P1", "50:06:01:60:47:e0:11:01"
alicreate "ARRAY01_SPB_P1", "50:06:01:68:47:e0:11:01"
zonecreate "Z_ESXI01_HBA1_ARRAY01", "ESXI01_HBA1; ARRAY01_SPA_P1; ARRAY01_SPB_P1"
cfgadd "CFG_FABRIC_A", "Z_ESXI01_HBA1_ARRAY01"
cfgsave
cfgenable "CFG_FABRIC_A"
```

## Voorbeeld

Uitvoer van `esxcli storage san fc list` op een ESXi-host met twee actieve 32 Gbps FC-HBA-poorten:

```text output
Adapter: vmhba64
   Port ID: 010200
   Node Name: 20:00:00:90:fa:12:34:01
   Port Name: 10:00:00:90:fa:12:34:01
   Speed: 32 Gbps
   Port Type: NPort
   Port State: ONLINE

Adapter: vmhba65
   Port ID: 020200
   Node Name: 20:00:00:90:fa:12:34:02
   Port Name: 10:00:00:90:fa:12:34:02
   Speed: 32 Gbps
   Port Type: NPort
   Port State: ONLINE
```

## Veelvoorkomende fouten

- **Meerdere initiators in één zone plaatsen**: Wanneer meerdere ESXi- of KVM-hosts in dezelfde zone staan, zien ze elkaars RSCN-meldingen (*Registered State Change Notification*) bij een herstart, wat korte I/O-pauzes veroorzaakt. Maak altijd één zone per HBA-poort.
- **Fabric A en Fabric B aan elkaar koppelen**: Een onderlinge link (ISL) vernietigt de foutisolatie. Een fabric-brede verstoring legt dan direct alle paden naar de opslag plat.
- **Zoning wel aanmaken, maar `cfgenable` vergeten**: Zonder `cfgsave` en `cfgenable` blijft de nieuwe zone alleen in de opgeslagen definitie staan en wordt deze niet actief op de switch.
- **Inconsistente LUN-ID's binnen een cluster**: Als dezelfde LUN op host 1 als LUN 5 en op host 2 als LUN 8 wordt gepresenteerd, raken vSphere en multipath-beheer in de war. Gebruik altijd een hostgroep op de array.

## Controle achteraf

- Beide HBA-poorten melden `ONLINE` op de verwachte snelheid (bijv. 16 of 32 Gbps) zonder CRC-fouten.
- Elke LUN is na een HBA-rescan via minimaal twee paden zichtbaar (één pad via Fabric A en één via Fabric B).
- `cfgshow` op beide SAN-switches toont de actieve single-initiator zones in de *Effective configuration*.

---
id: virt-san-iscsi-chap-vlan-jumbo-frames
title: iSCSI-opslagnetwerk beveiligen en optimaliseren met dedicated VLAN, MTU 9000 en CHAP
category: virtualisatie
subcategory: Opslag
description: Stappenplan om een iSCSI-opslagnetwerk voor hypervisors te isoleren met een dedicated VLAN, te optimaliseren met jumbo frames (MTU 9000) en te beveiligen met CHAP-authenticatie.
kind: procedure
platform: Linux / KVM / VMware vSphere 8
difficulty: gemiddeld
tech: [iSCSI, Linux, VMware vSphere, Ethernet]
tags: [iscsi, chap, vlan, jumbo-frames, mtu-9000, opslagnetwerk, open-iscsi, vmkping, multipathing, san]
wp: [B1-K2-W2, P2-K1-W2]
related: [iscsi-nas-san-concepten, virt-san-alua-active-active-passive, virt-san-fibre-channel-wwn-zoning, virtualisatie-storage-iops-latency-vm-traag-diagnosepad]
status: practice
errorcodes: []
source: Open-iSCSI Documentation & VMware vSphere Storage Guide | https://www.open-iscsi.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een stabiel, snel en veilig iSCSI-opslagnetwerk inrichten voor virtualisatiehosts. Door opslagverkeer te scheiden in een dedicated VLAN, jumbo frames (MTU 9000) end-to-end te configureren en CHAP-authenticatie af te dwingen, verlaag je CPU-overhead en voorkom je ongeautoriseerde toegang tot LUN's.

## Architectuur en kernbegrippen

iSCSI transporteert SCSI-opslagcommando's over TCP/IP (standaard poort 3260). Omdat opslagverkeer extreem gevoelig is voor packet loss en latency, hoort iSCSI nooit in hetzelfde VLAN als regulier VM- of gebruikersverkeer en wordt het niet gerouteerd via een firewall of L3-router. Voor redundantie gebruik je idealiter twee aparte iSCSI-VLAN's en subnetten (bijvoorbeeld VLAN 201 en VLAN 202), zodat elke NIC-poort een eigen pad naar de storage-array heeft.

| Instelling | Aanbevolen waarde | Effect op stabiliteit en beveiliging |
| --- | --- | --- |
| Dedicated VLAN | Niet-gerouteerd L2-opslag-VLAN | Isoleert opslagverkeer van gebruikers- en beheernetwerken |
| MTU (Jumbo Frames) | `9000` bytes (end-to-end) | Minder pakketheaders en minder CPU-interrupts bij grote blokken |
| Flow Control | Conform advies storage-leverancier | Voorkomt buffer-overruns op switchpoorten bij microbursts |
| CHAP-authenticatie | Unidirectioneel of Mutual CHAP | Verifieert initiator (en optioneel target) bij sessie-opbouw |
| IQN-naamgeving | Uniek per host (`iqn.yyyy-mm...`) | Basis voor LUN-masking en toegangslijsten op de storage-array |

## Configuratie en commando's

Stel op een Linux-hypervisor MTU 9000 in op de opslaginterface en test direct of jumbo frames zonder fragmentatie de storage-array bereiken (`8972` bytes payload + `28` bytes IP/ICMP-header = `9000` bytes):

```bash change admin
ip link set dev ens2f0.201 mtu 9000
ping -M do -s 8972 -c 4 10.20.30.10
```

Op een VMware ESXi-host test je MTU 9000 vanaf de specifieke iSCSI VMkernel-adapter (`vmk2`):

```bash safe
vmkping -I vmk2 -d -s 8972 -c 4 10.20.30.10
```

Configureer CHAP in `/etc/iscsi/iscsid.conf` op Linux en voer daarna discovery en login uit naar het iSCSI-target:

```ini
node.session.auth.authmethod = CHAP
node.session.auth.username = iqn.2026-01.nl.lab:kvm01
node.session.auth.password = <CHAP_SECRET>
discovery.sendtargets.auth.authmethod = CHAP
discovery.sendtargets.auth.username = iqn.2026-01.nl.lab:kvm01
discovery.sendtargets.auth.password = <CHAP_SECRET>
```

```bash change admin
iscsiadm -m discovery -t sendtargets -p 10.20.30.10:3260
iscsiadm -m node -T iqn.2026-01.nl.lab:array01.lun01 -p 10.20.30.10:3260 --login
iscsiadm -m session -P 1
```

## Voorbeeld

Succesvolle jumbo-frame test met `ping -M do -s 8972` en actieve iSCSI-sessie:

```text output
PING 10.20.30.10 (10.20.30.10) 8972(9000) bytes of data.
8980 bytes from 10.20.30.10: icmp_seq=1 ttl=64 time=0.284 ms
8980 bytes from 10.20.30.10: icmp_seq=2 ttl=64 time=0.261 ms
8980 bytes from 10.20.30.10: icmp_seq=3 ttl=64 time=0.275 ms
8980 bytes from 10.20.30.10: icmp_seq=4 ttl=64 time=0.259 ms

--- 10.20.30.10 ping statistics ---
4 packets transmitted, 4 received, 0% packet loss, time 3052ms
```

## Veelvoorkomende fouten

- **MTU-mismatch op één schakel**: Als de host en storage op MTU 9000 staan, maar de switchpoort nog op MTU 1500, lukt een gewone ping wel maar hangen grote lees- en schrijfacties direct. Test altijd met de *Don't Fragment*-vlag (`-M do` of `-d`).
- **LACP/LAG gebruiken voor iSCSI-poorten**: Link aggregation verdeelt één TCP-sessie vaak niet over meerdere fysieke links. Gebruik voor iSCSI liever twee losse niet-gebundelde interfaces met Multipath I/O (MPIO).
- **CHAP-geheim korter dan 12 tekens**: Veel storage-arrays en iSCSI-implementaties vereisen een CHAP-wachtwoord van 12 tot 16 bytes. Kortere geheimen veroorzaken stille authenticatiefouten.
- **L3-routing tussen initiator en target**: Verkeer door een router of firewall verhoogt de latency en introduceert een onnodig faalpunt. Houd initiator en target altijd in hetzelfde L2-subnet.

## Controle achteraf

- `ping -M do -s 8972` (of `vmkping -d -s 8972`) slaagt op elk opslagpad met 0% packet loss en sub-milliseconde latency.
- `iscsiadm -m session` toont actieve sessies via alle verwachte paden naar de storage-controllers.
- De switchpoorttellers tonen geen stijgende `CRC`, `giant` of `drop` counters tijdens belasting.

---
id: virt-san-alua-active-active-passive
title: SAN Multipathing en ALUA (Asymmetric Logical Unit Access) begrijpen bij dual-controller arrays
category: virtualisatie
subcategory: Opslag
description: Uitleg over multipathing, Active/Optimized en Active/Non-Optimized paden bij ALUA op dual-controller SAN-arrays voor Linux en VMware vSphere.
kind: concept
platform: Linux / VMware vSphere 8
difficulty: gevorderd
tech: [SAN, Multipathing, ALUA, VMware vSphere]
tags: [alua, multipathing, mpio, san, dual-controller, active-optimized, round-robin, multipathd, esxcli, failover]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-san-fibre-channel-wwn-zoning, virt-san-iscsi-chap-vlan-jumbo-frames, vsphere-apd-pdl-storage-diagnose, virtualisatie-storage-iops-latency-vm-traag-diagnosepad]
status: practice
errorcodes: []
source: Red Hat Enterprise Linux DM Multipath Guide & VMware Storage Guide | https://docs.redhat.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe moderne dual-controller SAN-arrays via ALUA (*Asymmetric Logical Unit Access*) aan hypervisors doorgeven welke opslagpaden optimaal zijn. Correct geconfigureerde ALUA voorkomt onnodig controller-interconnectverkeer en zorgt voor een naadloze failover wanneer een storage-controller herstart of uitvalt.

## Architectuur en kernbegrippen

De meeste midrange SAN-arrays hebben twee controllers (Controller A en Controller B) in een **Active/Active Asymmetric**-ontwerp. Elke LUN heeft één primaire eigenaar (bijvoorbeeld Controller A). Hoewel beide controllers de LUN aanbieden, verwerkt alleen de eigenaar de I/O rechtstreeks. Verkeer dat binnenkomt via Controller B moet eerst over de interne interconnect worden doorgestuurd naar Controller A, wat extra latency kost.

Via het SCSI-standaardprotocol **ALUA** (TPGS, *Target Port Group Support*) rapporteert de array de status van elk pad aan de hypervisor. De multipath-laag (DM-Multipath op Linux of NMP op ESXi) stuurt normaal verkeer uitsluitend over de **Active/Optimized (AO)** paden met Round Robin en schakelt alleen bij een storing over naar **Active/Non-Optimized (ANO)**.

| ALUA-padstatus | Betekenis op de storage-array | Gedrag van de hypervisor |
| --- | --- | --- |
| `Active/Optimized (AO)` | Pad naar de controller die eigenaar is van de LUN | Primair gebruikt voor alle lees- en schrijf-I/O |
| `Active/Non-Optimized (ANO)` | Pad naar de partner-controller (via interne interconnect) | Alleen gebruikt als alle AO-paden uitvallen |
| `Standby` | Controller kan I/O overnemen na expliciete failover | Geen directe I/O tot controller-overname plaatsvindt |
| `Unavailable` | Pad of controller is tijdelijk niet bereikbaar | Uitgesloten van I/O tot herstel |
| `Transitioning` | LUN wisselt momenteel van eigenaar (failover/failback) | Hypervisor wacht kort met I/O-herpoging |

## Configuratie en commando's

Inspecteer op een Linux-hypervisor de multipath-topologie en de actuele ALUA-status van een LUN:

```bash safe
multipath -ll
sg_rtpg /dev/mapper/mpatha
```

Een veelgebruikt basisblok in `/etc/multipath.conf` voor een ALUA-array op Linux (KVM/Proxmox):

```ini
defaults {
    user_friendly_names yes
    find_multipaths yes
}

devices {
    device {
        vendor "NETAPP"
        product "LUN.*"
        path_grouping_policy group_by_prio
        prio alua
        path_checker tur
        hardware_handler "1 alua"
        failback immediate
        rr_weight uniform
    }
}
```

Controleer op VMware ESXi welke SATP (*Storage Array Type Plugin*) en PSP (*Path Selection Policy*) actief zijn per LUN:

```bash safe
esxcli storage nmp device list
esxcli storage core path list
```

## Voorbeeld

Uitvoer van `multipath -ll` op Linux waarbij `prio=50` de Active/Optimized paden toont en `prio=10` de Active/Non-Optimized paden:

```text output
mpatha (3600a0980383044374a2b4f4152303031) dm-2 NETAPP,LUN C-Mode
size=2.0T features='3 queue_if_no_path pg_init_retries 50' hwhandler='1 alua' wp=rw
|-+- policy='service-time 0' prio=50 status=active
| |- 1:0:0:1 sdb 8:16  active ready running
| `- 2:0:0:1 sdd 8:48  active ready running
`-+- policy='service-time 0' prio=10 status=enabled
  |- 1:0:1:1 sdc 8:32  active ready running
  `- 2:0:1:1 sde 8:64  active ready running
```

## Veelvoorkomende fouten

- **ALUA uitgeschakeld op de storage-array**: Als de hostgroep op de array niet op het juiste OS-type met ALUA staat, stuurt de hypervisor verkeer blind naar beide controllers. Dit veroorzaakt hoge interconnect-belasting en slechte latency.
- **Verkeerde `path_grouping_policy` zoals `multibus` gebruiken**: Met `multibus` negeert Linux de ALUA-prioriteiten en balanceert I/O over zowel AO- als ANO-paden. Gebruik altijd `group_by_prio` met `prio alua`.
- **Failover nooit getest vóór productie**: Een foutieve timeout of ontbrekende `queue_if_no_path` merk je pas tijdens een controller-firmware-update. Test een geplande controller-reboot altijd in een onderhoudsvenster.
- **Ongelijke LUN-verdeling over Controller A en B**: Als alle LUN's standaard op Controller A staan, doet Controller B vrijwel niets. Verdeel LUN's gelijkmatig over beide controllers.

## Controle achteraf

- `multipath -ll` toont per LUN twee prioriteitsgroepen (`prio=50` actief en `prio=10` enabled) met `hwhandler='1 alua'`.
- Op ESXi meldt `esxcli storage nmp device list` als SATP `VMW_SATP_ALUA` en als PSP `VMW_PSP_RR` (Round Robin).
- Tijdens een geplande controller-failover blijven VM's online zonder bestandssysteemfouten.

---
id: virt-storage-hba-it-mode-vs-hardware-raid
title: Hardware RAID-controller versus HBA in IT-mode (JBOD) voor ZFS, Ceph, vSAN en Storage Spaces Direct
category: virtualisatie
subcategory: Opslag
description: Vergelijking tussen hardware RAID-controllers en SAS HBA's in IT-mode (Initiator Target) voor moderne software-defined storage zoals ZFS, Ceph, vSAN en S2D.
kind: concept
platform: Linux / Proxmox VE 8 / VMware vSphere 8 / Windows Server
difficulty: gemiddeld
tech: [HBA, Hardware RAID, ZFS, Ceph]
tags: [hba, it-mode, jbod, hardware-raid, zfs, ceph, vsan, s2d, sds, smart]
wp: [B1-K2-W1, P2-K1-W1]
related: [raid-niveaus-0-1-5-6-10-vergelijking, virtualisatie-zfs-raidz-snapshots-send-receive-basis, virt-storage-block-size-ashift-4k-alignment, virt-storage-fio-benchmark-iops-latency]
status: practice
errorcodes: []
source: OpenZFS Hardware Documentation & Ceph Documentation | https://openzfs.github.io/openzfs-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De juiste opslagcontroller kiezen voor je virtualisatieplatform. Voor traditionele hypervisors met één lokale datastore kan hardware RAID volstaan, maar voor software-defined storage (ZFS, Ceph, VMware vSAN en Storage Spaces Direct) is een HBA in IT-mode vrijwel altijd verplicht om datacorruptie en prestatieproblemen te voorkomen.

## Architectuur en kernbegrippen

Een **Hardware RAID-controller** (IR-mode of RAID-mode) abstraheert fysieke schijven en biedt één of meerdere logische volumes aan het besturingssysteem aan. De controller beheert zelf de pariteit, rebuilds en schrijfcache (met BBU of flash-backed cache).

Een **HBA in IT-mode** (*Initiator Target*) geeft elke fysieke schijf rechtstreeks en ongewijzigd door aan het besturingssysteem. Het besturingssysteem ziet het exacte serienummer, de echte blokgrootte, SMART-telemetrie en directe I/O-fouten. Moderne opslaglagen zoals ZFS en Ceph hebben die directe toegang nodig om end-to-end checksums, bitrot-herstel en schrijfvolgorde (`fsync`) te garanderen.

| Eigenschap | Hardware RAID-controller | HBA in IT-mode (Pass-through) |
| --- | --- | --- |
| Zichtbaarheid schijven | Alleen logische virtuele schijf | Directe fysieke schijven (`/dev/sdX`, `/dev/nvmeXn1`) |
| SMART-monitoring | Vaak afgeschermd (speciale tool nodig) | Volledig en direct uitleesbaar via `smartctl` |
| End-to-end checksums | Alleen basis pariteitscontrole | Software (ZFS/Ceph/vSAN) verifieert elk datablok |
| Schrijfcache & stroomuitval | Afhankelijk van controller-BBU/supercap | Software beheert flush-commando's (enterprise SSD met PLP) |
| Geschikt voor | Lokale VMFS/NTFS-datastores | ZFS, Ceph, VMware vSAN, Storage Spaces Direct |
| Controller-vervanging | Zelfde merk/type controller vereist | Elke compatibele HBA kan schijven direct inlezen |

## Configuratie en commando's

Controleer op een Linux-host welke opslagcontroller aanwezig is, of schijven direct als fysieke modellen zichtbaar zijn en of SMART-gegevens zonder tussenlaag uit te lezen zijn:

```bash safe
lspci -nn | grep -i -E "sas|raid|scsi"
lsblk -o NAME,MODEL,SERIAL,TRAN,SIZE
smartctl -H /dev/sda
```

Op servers met een Broadcom/LSI-controller controleer je via `storcli` of de controller in JBOD/HBA-modus staat of dat er virtuele RAID-volumes (VD's) actief zijn:

```bash safe
storcli /c0 show all | grep -E "Product Name|Personality|JBOD|Virtual Drives"
```

## Voorbeeld

Uitvoer van `lsblk` op een Proxmox-node met een HBA in IT-mode: elke schijf toont zijn eigen fabrikantmodel en serienummer in plaats van een generieke `PERC H730P` of `LOGICAL VOLUME` naam:

```text output
NAME   MODEL                 SERIAL               TRAN   SIZE
sda    INTEL SSDSC2KB019T8   PHYF0123456A1P9DGN   sas    1.7T
sdb    INTEL SSDSC2KB019T8   PHYF0123456B1P9DGN   sas    1.7T
sdc    ST16000NM002G         ZL2A1234             sas   14.6T
sdd    ST16000NM002G         ZL2A5678             sas   14.6T
```

## Veelvoorkomende fouten

- **Elke schijf als losse RAID-0 aanbieden aan ZFS of Ceph**: Dit is een bekende anti-pattern. De RAID-controller schrijft eigen metadata op de schijf, maskeert leesfouten en blokkeert directe SMART-uitlezing, wat bij een defecte controller de hele pool onleesbaar kan maken.
- **Hardware RAID-cache combineren met ZFS**: Als de RAID-controller schrijfacties als voltooid meldt vanuit vluchtige cache terwijl ZFS op veilige opslag vertrouwt, kan een stroomstoring de ZFS-pool beschadigen.
- **Queue depth van goedkope SATA-controllers onderschatten**: Goedkope SATA-kaarten zonder SAS HBA-architectuur hebben een lage queue depth (bijv. 32), waardoor vSAN of Ceph onder belasting extreem traag wordt. Kies een bewezen SAS HBA (zoals Broadcom HBA 9400/9500-serie) met hoge queue depth.
- **Firmware-versie van de HBA negeren**: Verouderde IT-mode firmware kan timeouts of resets veroorzaken onder hoge NVMe/SAS-belasting. Controleer altijd de HCL van de hypervisor.

## Controle achteraf

- `lsblk -o NAME,MODEL,SERIAL` toont het daadwerkelijke schijfmodel en unieke serienummer van elke fysieke disk.
- `smartctl -a /dev/sda` levert zonder `-d megaraid` of soortgelijke workaround direct alle SMART-attributen op.
- Op vSAN of S2D slaagt de hardware-compatibiliteitscontrole voor de opslagcontroller en de queue depth.

---
id: virt-storage-block-size-ashift-4k-alignment
title: Schijfuitlijning, 512e vs 4Kn en ashift=12/ashift=13 begrijpen tegen write amplification
category: virtualisatie
subcategory: Opslag
description: Uitleg over fysieke sectorgroottes (512n, 512e, 4Kn), partitie-uitlijning en ZFS ashift-instellingen om prestatieverlies en SSD-slijtage door write amplification te voorkomen.
kind: concept
platform: Linux / Proxmox VE 8
difficulty: gevorderd
tech: [ZFS, Linux, SSD, NVMe]
tags: [ashift, 4kn, 512e, alignment, write-amplification, zfs, block-size, ssd, nvme, performance]
wp: [B1-K2-W1, P2-K1-W1]
related: [virtualisatie-zfs-raidz-snapshots-send-receive-basis, virt-storage-hba-it-mode-vs-hardware-raid, virt-storage-fio-benchmark-iops-latency, virtualisatie-storage-iops-latency-vm-traag-diagnosepad]
status: practice
errorcodes: []
source: OpenZFS Administration Guide | https://openzfs.github.io/openzfs-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat verkeerde schijfuitlijning of een te lage `ashift`-waarde leidt tot halve schrijfprestaties en versnelde SSD-slijtage (*write amplification*). Zeker bij ZFS-pools is dit cruciaal, omdat `ashift` bij het aanmaken van een vdev permanent wordt vastgelegd.

## Architectuur en kernbegrippen

Moderne HDD's en enterprise SSD's werken intern vrijwel altijd met fysieke sectoren van **4096 bytes (4K)** of pagina's van **8192 bytes (8K)**. Om compatibel te blijven met oudere besturingssystemen rapporteren veel schijven via **512e** (*512-byte emulation*) nog steeds logische sectoren van 512 bytes. Een **4Kn**-schijf (*4K native*) rapporteert zowel logisch als fysiek 4096 bytes.

Als een bestandssysteem of partitie niet op een veelvoud van 4096 bytes begint, of als ZFS denkt dat een schijf 512-byte sectoren heeft (`ashift=9`), veroorzaakt één logische schrijfactie van 4 KB een dure **Read-Modify-Write**-cyclus over twee fysieke sectoren. Bij ZFS bepaalt `ashift` de minimale blokgrootte als macht van twee (`2^ashift`).

| Parameter / Type | Logische sector | Fysieke sector / blok | Gebruik en advies |
| --- | --- | --- | --- |
| `512n` (legacy) | 512 bytes | 512 bytes | Verouderde schijven; `ashift=9` |
| `512e` (Advanced Format) | 512 bytes | 4096 bytes | Veelgebruikt op HDD/SSD; forceer altijd `ashift=12` |
| `4Kn` (4K native) | 4096 bytes | 4096 bytes | Moderne enterprise SAS/NVMe; `ashift=12` |
| `ashift=12` (`2^12`) | — | 4096 bytes (4 KB) | Standaard best practice voor bijna alle moderne schijven |
| `ashift=13` (`2^13`) | — | 8192 bytes (8 KB) | Specifieke SSD's met 8 KB interne pagina's (bijv. bepaalde Samsung/Intel enterprise modellen) |

## Configuratie en commando's

Controleer de gerapporteerde fysieke en logische sectorgrootte en de partitie-uitlijning op Linux:

```bash safe
lsblk -o NAME,PHY-SEC,LOG-SEC,ALIGNMENT,DISC-GRAN
blockdev --getpbsz --getss /dev/sdb
parted /dev/sdb align-check optimal 1
```

Maak een nieuwe ZFS-pool altijd expliciet aan met `-o ashift=12` (of `13` indien de SSD-datasheet 8K-pagina's voorschrijft) en verifieer de waarde achteraf met `zdb`:

```bash change admin
zpool create -o ashift=12 vm-pool mirror /dev/disk/by-id/wwn-0x5000c500a1111111 /dev/disk/by-id/wwn-0x5000c500a2222222
```

```bash safe
zdb -C vm-pool | grep -E "ashift|vdev_tree"
```

## Voorbeeld

Uitvoer van `lsblk` op een server met een 512e SSD (`sda`) en een 4Kn NVMe-schijf (`nvme0n1`), gevolgd door `zdb`-controle:

```text output
NAME      PHY-SEC LOG-SEC ALIGNMENT DISC-GRAN
sda          4096     512         0        4K
├─sda1       4096     512         0        4K
nvme0n1      4096    4096         0        4K
└─nvme0n1p1  4096    4096         0        4K

ashift: 12
```

## Veelvoorkomende fouten

- **Vertrouwen op automatische detectie van `ashift` bij 512e-schijven**: Sommige SSD's liegen tegen het besturingssysteem en melden zowel logisch als fysiek 512 bytes. ZFS kiest dan `ashift=9`, wat de random write IOPS drastisch verlaagt. Geef `-o ashift=12` altijd handmatig op.
- **Denken dat `ashift` achteraf te wijzigen is**: `ashift` is een eigenschap van de vdev en kan nooit live worden aangepast. De enige oplossing bij een foutieve `ashift=9` is data migreren, de pool vernietigen en opnieuw aanmaken.
- **`volblocksize` van zvols niet afstemmen op de workload**: Een ZFS zvol voor een VM met een SQL-database (8 KB of 16 KB pagina's) presteert veel beter wanneer `volblocksize` aansluit op de database-blokgrootte dan met een te grote `recordsize`.
- **Oude MBR-partities op sector 63 hergebruiken**: Sector 63 is niet deelbaar door 8 (4096 / 512), waardoor elke 4 KB-schrijfactie over twee fysieke sectoren valt. Gebruik GPT met standaard 1 MiB (sector 2048) uitlijning.

## Controle achteraf

- `parted /dev/sdX align-check optimal 1` meldt `1 aligned`.
- `zdb -C <poolnaam> | grep ashift` toont `ashift: 12` (of `13` bij 8K-SSD's) op elke vdev.
- Een 4K random write test met `fio` laat stabiele IOPS en lage latency zien zonder onverwachte schrijfpieken.

---
id: virt-storage-snapshots-vs-clones-vs-backups
title: Verschil tussen VM-snapshots, storage-snapshots, klonen en echte off-site back-ups
category: virtualisatie
subcategory: Opslag
description: Helder overzicht van de technische verschillen, risico's en juiste toepassingen van VM-snapshots, storage-snapshots, klonen en echte off-site back-ups.
kind: reference
platform: VMware vSphere 8 / Proxmox VE 8 / Hyper-V
difficulty: beginner
tech: [VMware vSphere, Proxmox VE, ZFS, Backup]
tags: [snapshots, clones, backups, disaster-recovery, 3-2-1-regel, delta-disk, zfs-snapshot, proxmox, vsphere, opslag]
wp: [B1-K2-W1, P2-K2-W1]
related: [virtualisatie-snapshot-keten-consolidatie-problemen, virt-storage-immutable-backup-hardened-repo, virt-storage-object-storage-minio-backup-target, virtualisatie-zfs-raidz-snapshots-send-receive-basis]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide & VMware vSphere VM Administration | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat beheerders snapshots verwarren met back-ups. Snapshots, storage-snapshots, klonen en off-site back-ups hebben elk een eigen technisch mechanisme en foutdomein. Alleen een echte, onafhankelijke back-up beschermt tegen datastore-corruptie, hardwarefalen en ransomware.

## Architectuur en kernbegrippen

Een **VM-snapshot** (hypervisor-niveau) bevriest de originele virtuele schijf als alleen-lezen en schrijft alle nieuwe wijzigingen naar een aparte delta-disk (zoals `-000001.vmdk` of `.avhdx`). Hoe langer een snapshot open blijft staan, hoe groter de delta-disk wordt en hoe trager leesacties worden.

Een **storage-snapshot** (op ZFS, Ceph of een SAN-array) werkt op blokniveau via *Copy-on-Write* of *Redirect-on-Write* zonder zware hypervisor-delta-ketens. Een **kloon** maakt een zelfstandige kopie van een VM (full clone) of deelt een basisimage (linked clone). Een **echte back-up** schrijft een onafhankelijke, herstelbare kopie naar een ander opslagsysteem en bij voorkeur een externe locatie (3-2-1-1-0-regel).

| Mechanisme | Zelfstandige kopie? | Beschermt tegen datastore-uitval? | Prestatie-impact over tijd | Juiste toepassing |
| --- | --- | --- | --- | --- |
| VM-snapshot | Nee (afhankelijk van basisdisk) | Nee | Hoog (groeiende delta-keten) | Korte rollback vóór OS-patch of upgrade (max. 24-72 uur) |
| Storage-snapshot (ZFS/SAN) | Nee (zelfde pool/array) | Nee | Laag (metadata-pointers) | Snelle bestandsherstel en bron voor replicatie (`zfs send`) |
| Full Clone | Ja | Alleen op andere datastore | Geen na aanmaken | Nieuwe VM uitrollen of testomgeving opzetten |
| Off-site Back-up | Ja (onafhankelijk systeem) | Ja | Alleen tijdens back-upvenster | Disaster Recovery, ransomware-herstel en retentie |

## Configuratie en commando's

Voorbeeld op Proxmox VE: maak een tijdelijke VM-snapshot vóór onderhoud, controleer de lijst en verwijder de snapshot na een geslaagde update. Maak daarnaast een echte back-up naar een aparte Proxmox Backup Server (PBS):

```bash change admin
qm snapshot 101 pre-patch --description "Voor kernel-update"
qm listsnapshot 101
qm delsnapshot 101 pre-patch
```

Een volledige kloon maken en een onafhankelijke back-up draaien naar externe opslag:

```bash change admin
qm clone 101 102 --name web01-staging --full 1
vzdump 101 --storage pbs-offsite --mode snapshot --compress zstd
```

Op ZFS-niveau controleer je storage-snapshots zonder de VM-configuratie aan te raken:

```bash safe
zfs list -t snapshot -o name,used,refer,creation
```

## Voorbeeld

Uitvoer van `qm listsnapshot 101` en `zfs list -t snapshot` tijdens een gepland onderhoudsvenster:

```text output
`-> pre-patch            2026-12-10 21:00:12    Voor kernel-update
    `-> current                                 You are here!

NAME                              USED  REFER  CREATION
vm-pool/vm-101-disk-0@pre-patch   148M  32.4G  Thu Dec 10 21:00 2026
```

## Veelvoorkomende fouten

- **VM-snapshots weken of maanden laten staan als 'back-up'**: De delta-disk kan groeien tot de datastore 100% volloopt, waardoor alle VM's pauzeren en consolidatie uren duurt.
- **Storage-snapshots op dezelfde array als enige bescherming gebruiken**: Als de SAN-controller, ZFS-pool of server defect raakt of door een aanvaller wordt gewist, zijn alle lokale snapshots direct mee weg.
- **Alleen een back-up maken zonder hersteltest**: Een back-up die nooit is teruggezet kan corrupte metadata of onvolledige database-transacties bevatten. Test herstel periodiek in een geïsoleerde omgeving.
- **Memory-snapshot vergeten uit te zetten bij databases**: Het opnemen van RAM in een snapshot bevriest de VM tijdelijk langer, wat timeouts in clusters of SQL-databases kan veroorzaken.

## Controle achteraf

- Na onderhoud zijn alle tijdelijke VM-snapshots verwijderd en bevestigt `qm listsnapshot` (of vSphere Snapshot Manager) dat alleen `current` actief is.
- De laatste off-site back-up staat als succesvol geregistreerd op een fysiek gescheiden back-updoel.
- Een periodieke restore-test bevestigt dat de VM vanaf de off-site back-up foutloos opstart.

---
id: virt-storage-immutable-backup-hardened-repo
title: Immutable back-uprepository op Linux (XFS reflinks, chattr +i, S3 Object Lock) tegen ransomware
category: virtualisatie
subcategory: Opslag
description: Uitleg en configuratie van een onveranderlijke (immutable) back-uprepository op Linux met XFS reflinks, bestandsvlaggen en S3 Object Lock als verdediging tegen ransomware.
kind: procedure
platform: Linux / Veeam / MinIO
difficulty: gevorderd
tech: [Linux, XFS, S3 Object Lock, Backup]
tags: [immutable, hardened-repository, ransomware, xfs, reflink, chattr, object-lock, compliance, backup, disaster-recovery]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-storage-snapshots-vs-clones-vs-backups, virt-storage-object-storage-minio-backup-target, virt-storage-block-size-ashift-4k-alignment]
status: practice
errorcodes: []
source: Veeam Backup & Replication Hardened Repository Guide & XFS Documentation | https://helpcenter.veeam.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Back-ups beschermen tegen verwijdering en versleuteling door ransomware, zelfs wanneer aanvallers beheerrechten op de hypervisor of back-upserver bemachtigen. Met een *Hardened Repository* op Linux (XFS + immutability) en S3 Object Lock in Compliance-modus zijn back-upbestanden gedurende de retentieperiode technisch niet te wijzigen of te wissen.

## Architectuur en kernbegrippen

Een Linux Hardened Repository combineert drie lagen:
1. **XFS met `reflink=1` en `crc=1`**: Ondersteunt *Fast Clone* (synthetische volledige back-ups zonder extra schijfruimte door blokreferenties te delen) en metadata-checksums.
2. **Linux Immutability (`chattr +i`)**: De back-upservice draait onder een niet-bevoorrecht service-account zonder `sudo`-rechten na initiële installatie en plaatst via een beperkte helper-service de immutable-vlag op back-upbestanden. Zelfs het service-account kan deze bestanden niet verwijderen totdat de retentietermijn verstrijkt.
3. **S3 Object Lock (Compliance Mode)**: Voor off-site kopieën voorkomt Object Lock op bucket-niveau dat zelfs de root-account van de S3-opslag objecten vóór de vervaldatum wist.

| Beveiligingslaag | Mechanisme | Wat wordt voorkomen? |
| --- | --- | --- |
| XFS `reflink=1,crc=1` | Copy-on-Write blokdeling + CRC | Hoge opslagkosten bij frequente full backups en stille corruptie |
| `chattr +i` (ext4/XFS) | Kernel-level immutable attribuut | Verwijderen of overschrijven van `.vbk`/`.vib` bestanden |
| SSH uit + geen `sudo` | Minimale aanvalsoppervlakte | Laterale beweging vanaf de back-upserver naar het OS |
| S3 Object Lock (`COMPLIANCE`) | WORM (*Write Once Read Many*) | Voortijdige verwijdering op off-site objectopslag, zelfs door admins |
| Hardware-tijd / NTP-beveiliging | Gesynchroniseerde, geharde klok | Misbruik door de systeemklok vooruit te zetten om retentie te omzeilen |

## Configuratie en commando's

Formatteer de opslagschijf op de Linux-repositoryserver met XFS, 4K-blokgrootte en reflinks ingeschakeld:

```bash change admin
mkfs.xfs -b size=4096 -m reflink=1,crc=1 /dev/sdb1
mkdir -p /mnt/backup-repo
mount -o noatime,nodiratime /dev/sdb1 /mnt/backup-repo
```

Controleer of `reflink=1` en `crc=1` actief zijn en inspecteer de immutable-vlag op een back-upbestand:

```bash safe
xfs_info /mnt/backup-repo
lsattr /mnt/backup-repo/job01/vm-backup.vbk
```

Voorbeeld van het handmatig plaatsen van een immutable-vlag (zoals de hardened repository service dit beheert) en het configureren van een off-site S3-bucket met Object Lock in Compliance-modus:

```bash change admin
chattr +i /mnt/backup-repo/job01/vm-backup.vbk
mc mb --with-lock offsites3/vm-backups-immutable
mc retention set --default compliance 30d offsites3/vm-backups-immutable
```

## Voorbeeld

Uitvoer van `xfs_info` en `lsattr` die bevestigen dat reflinks actief zijn en het back-upbestand de `i`-vlag draagt:

```text output
meta-data=/dev/sdb1              isize=512    agcount=4, agsize=65536000 blks
         =                       sectsz=4096  attr=2, projid32bit=1
         =                       crc=1        finobt=1, sparse=1, rmapbt=0
         =                       reflink=1    bigtime=1 inobtcount=1
data     =                       bsize=4096   blocks=262144000, imaxpct=25

----i---------e------- /mnt/backup-repo/job01/vm-backup.vbk
```

## Veelvoorkomende fouten

- **iDRAC/iLO op hetzelfde netwerk laten als productie**: Als een aanvaller via de out-of-band managementkaart bij de fysieke console komt, kan deze als root opstarten of de RAID-array wissen. Plaats BMC/iDRAC/iLO altijd in een strikt gescheiden management-VLAN met MFA.
- **SSH en `sudo`-rechten actief laten na installatie**: Bij een Veeam Hardened Repository horen SSH en eenmalige `sudo`-rechten na de koppeling direct te worden uitgeschakeld.
- **Governance-modus kiezen in plaats van Compliance-modus bij S3**: In *Governance Mode* kan een beheerder met de juiste IAM-permissie de lock alsnog opheffen. Gebruik voor ransomware-bescherming altijd *Compliance Mode*.
- **Te lange immutability-retentie kiezen zonder schijfruimteberekening**: Immutable bestanden kunnen niet vervroegd worden verwijderd om ruimte vrij te maken. Bereken de benodigde opslagcapaciteit inclusief blokgeneratie en retentiemarge.

## Controle achteraf

- `xfs_info /mnt/backup-repo` toont `reflink=1` en `crc=1`.
- Een poging om een immutable back-upbestand te verwijderen met het service-account faalt met `Operation not permitted`.
- `mc retention info --default offsites3/vm-backups-immutable` bevestigt `COMPLIANCE` met de gewenste retentieduur.

---
id: virt-storage-fio-benchmark-iops-latency
title: Hypervisor-opslag objectief meten met fio (4K random read/write, queue depth, p99 latency)
category: virtualisatie
subcategory: Opslag
description: Praktische handleiding om hypervisor- en VM-opslag betrouwbaar te benchmarken met fio op basis van 4K random IOPS, queue depth en p99-latency.
kind: command
platform: Linux / Proxmox VE 8 / KVM
difficulty: gemiddeld
tech: [fio, Linux, Storage, NVMe]
tags: [fio, benchmark, iops, latency, p99, queue-depth, 4k-random, direct-io, storage-performance, troubleshooting]
wp: [B1-K2-W2, P2-K1-W2]
related: [virtualisatie-storage-iops-latency-vm-traag-diagnosepad, virt-storage-block-size-ashift-4k-alignment, virt-storage-hba-it-mode-vs-hardware-raid, virt-san-iscsi-chap-vlan-jumbo-frames]
status: practice
errorcodes: []
source: fio Flexible I/O Tester Documentation | https://fio.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Objectief meten wat een datastore, ZFS-pool, Ceph-cluster of SAN-LUN daadwerkelijk presteert onder realistische virtualisatiebelasting. Met `fio` voorkom je misleidende resultaten uit RAM-cache en meet je naast IOPS en doorvoer (MB/s) vooral de cruciale **p99-latency**.

## Architectuur en kernbegrippen

Virtualisatie-workloads bestaan meestal uit kleine, willekeurige lees- en schrijfacties (4 KB tot 16 KB) van tientallen VM's tegelijk. Eenvoudige tests met `dd` meten alleen sequentiële doorvoer en raken vaak de Linux page cache in RAM.

Met `fio` schakel je de OS-cache uit via `--direct=1` en simuleer je meerdere gelijktijdige I/O-wachtrijen via `--iodepth` en `--numjobs`. Een lage gemiddelde latency zegt niet alles: als de **99e percentiel latency (p99)** uitschiet naar 50 ms, ervaren databases en Windows-VM's merkbaar haperende schijven.

| `fio`-parameter | Waarde | Betekenis voor de meting |
| --- | --- | --- |
| `--bs=4k` | `4k` / `16k` | Blokgrootte; `4k` simuleert typische OS- en kleine DB-I/O |
| `--rw=randrw` | `randread`, `randwrite`, `randrw` | Willekeurig I/O-patroon (met `--rwmixread=70` voor 70/30 mix) |
| `--direct=1` | `1` | Omzeilt de Linux page cache (O_DIRECT) voor echte schijfmeting |
| `--ioengine=libaio` | `libaio` | Asynchrone Linux I/O-engine, vereist voor `iodepth > 1` |
| `--iodepth=32` | `1`, `16`, `32`, `64` | Aantal uitstaande I/O-verzoeken per job (`1` voor pure latency) |
| `--size=8G` | Groter dan array-cache | Voorkomt dat de hele test in SSD/controller-cache blijft hangen |

## Configuratie en commando's

Meet eerst een realistische 70% read / 30% write 4K random workload op een testbestand op de datastore (gebruik nooit een ruwe schijf met data als `--filename`!):

```bash change admin
fio --name=virt-randrw-4k \
  --filename=/mnt/datastore/fio-test.bin \
  --size=8G \
  --bs=4k \
  --rw=randrw \
  --rwmixread=70 \
  --ioengine=libaio \
  --direct=1 \
  --iodepth=16 \
  --numjobs=4 \
  --runtime=60 \
  --time_based \
  --group_reporting
```

Meet vervolgens de pure enkelvoudige schrijflatency (`iodepth=1`, `numjobs=1`) met geforceerde `fsync` (relevant voor databases en Ceph/ZFS ZIL):

```bash change admin
fio --name=sync-write-latency \
  --filename=/mnt/datastore/fio-test.bin \
  --size=2G \
  --bs=4k \
  --rw=randwrite \
  --ioengine=sync \
  --direct=1 \
  --fsync=1 \
  --iodepth=1 \
  --numjobs=1 \
  --runtime=30 \
  --time_based \
  --group_reporting
```

Verwijder na afloop altijd het tijdelijke testbestand:

```bash change admin
rm -f /mnt/datastore/fio-test.bin
```

## Voorbeeld

Gekorte uitvoer van `fio` bij een 70/30 4K random test op een gezonde NVMe-datastore met lage p99-latency:

```text output
virt-randrw-4k: (groupid=0, jobs=4): err= 0: pid=18422
  read: IOPS=42.8k, BW=167MiB/s (175MB/s)(9.80GiB/60002msec)
    clat (usec): min=68, max=4120, avg=412.50, stdev=185.20
    clat percentiles (usec):
     | 50.00th=[  367], 95.00th=[  742], 99.00th=[ 1188], 99.90th=[ 2114]
  write: IOPS=18.3k, BW=71.6MiB/s (75.1MB/s)(4.20GiB/60002msec)
    clat (usec): min=82, max=5890, avg=524.10, stdev=240.80
    clat percentiles (usec):
     | 50.00th=[  461], 95.00th=[  938], 99.00th=[ 1549], 99.90th=[ 3163]
```

## Veelvoorkomende fouten

- **Direct naar `/dev/sdX` schrijven op een productieserver**: Een `fio`-schrijftest naar een block device overschrijft onherstelbaar de partitietabel en data. Gebruik op actieve systemen altijd een nieuw testbestand op een gemount bestandssysteem.
- **Compressie of deduplicatie op ZFS/SAN niet uitschakelen tijdens meting**: Standaard schrijft `fio` nul- of makkelijk comprimeerbare data. Voeg `--refill_buffers` en `--norandommap` toe om te voorkomen dat ZFS LZ4-compressie de cijfers kunstmatig opblaast.
- **Een te klein testbestand kiezen (`--size=512M`)**: Een klein bestand past volledig in de controller-cache of ZFS ARC, waardoor je RAM meet in plaats van schijven.
- **Alleen op piek-IOPS letten bij `iodepth=128`**: Hoge queue depth levert mooie marketingcijfers op, maar maskeert hoge latency. Beoordeel altijd de p99 `clat` in microseconden of milliseconden.

## Controle achteraf

- Het tijdelijke testbestand `/mnt/datastore/fio-test.bin` is verwijderd en de vrije ruimte is hersteld (`df -h`).
- Voor productieworkloads blijft de p99-latency bij 4K random I/O idealiter onder 5 ms (NVMe/all-flash) of onder 15 ms (hybride SAN).
- De resultaten zijn gedocumenteerd als baseline vóórdat productie-VM's worden gemigreerd.

---
id: virt-storage-thin-provisioning-out-of-space
title: Noodprocedure wanneer een thin-provisioned datastore 100% volloopt en VM's pauzeren
category: virtualisatie
subcategory: Opslag
description: Stap-voor-stap noodprocedure om gepauzeerde VM's veilig te herstellen wanneer een thin-provisioned datastore of LVM-thin pool 100% volloopt.
kind: troubleshooting
platform: VMware vSphere 8 / Proxmox VE 8
difficulty: gevorderd
tech: [Thin Provisioning, VMware vSphere, Proxmox VE, LVM]
tags: [thin-provisioning, out-of-space, datastore-full, vm-paused, lvm-thin, vmfs, unmap, noodprocedure, troubleshooting, opslag]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-thin-thick-provisioning-opslag, vsphere-vmfs-capaciteit-thin-provisioning, virtualisatie-snapshot-keten-consolidatie-problemen, vsphere-apd-pdl-storage-diagnose]
status: practice
errorcodes: []
source: VMware vSphere Storage Guide & Proxmox VE LVM-Thin Docs | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel en zonder dataverlies ingrijpen wanneer een overgeprovisioneerde thin datastore (VMFS, LVM-thin of ZFS) 100% volloopt. Hypervisors pauzeren VM's in zo'n situatie bewust om bestandssysteemcorruptie te voorkomen. Verkeerd handelen (zoals VM's hard uitzetten of snapshots geforceerd verwijderen zonder vrije ruimte) kan de schade verergeren.

## Architectuur en kernbegrippen

Bij *thin provisioning* wijs je meer virtuele schijfruimte toe dan fysiek aanwezig is. Als meerdere VM's tegelijk groeien (bijvoorbeeld door logbestanden, Windows-updates of vergeten snapshots), bereikt de onderliggende pool 100%.

Op **VMware ESXi** gaan VM's in een *Question / Paused*-status (`There is no more space for virtual disk...`). Op **Proxmox VE (LVM-thin)** worden schrijfacties geblokkeerd en kunnen VM's in `io-error` status komen. De eerste prioriteit is altijd **direct fysieke vrije ruimte creëren** (minimaal 10-15%) voordat je VM's hervat of snapshots consolideert.

| Actie in noodsituatie | Veilig? | Toelichting |
| --- | --- | --- |
| Datastore/LUN of LVM-thin pool uitbreiden | Zeer veilig | Snelste en schoonste oplossing als er vrije capaciteit is |
| Ongebruikte ISO's of templates verwijderen | Veilig | Maakt direct gigabytes vrij zonder VM-impact |
| Niet-kritieke VM uitzetten en Storage vMotion / migreren | Veilig | Verplaatst data naar een datastore met ruimte |
| Snapshot consolideren bij 0% vrije ruimte | Onveilig | Consolidatie vereist tijdelijk extra ruimte en faalt of corrumpeert |
| VM's met `kill -9` forceren terwijl pool 100% vol is | Onveilig | Risico op corrupte virtuele schijven en database-inconsistentie |

## Noodprocedure en commando's

**Stap 1 — Diagnose op VMware ESXi**: controleer welke datastore op 100% staat en welke VM's op een vraag wachten:

```bash safe
esxcli storage filesystem list
vim-cmd vmsvc/getallvms
vim-cmd vmsvc/message 14
```

**Stap 2 — Diagnose op Proxmox VE (LVM-thin)**: controleer `Data%` en `Meta%` van de thin pool (ook een volle metadata-pool legt de pool plat!):

```bash safe
lvs -a -o+seg_monitor
vgs
```

**Stap 3 — Direct ruimte vrijmaken of pool uitbreiden**: breid op Proxmox de thin pool uit vanuit vrije VG-ruimte (of voeg een nieuwe schijf toe aan de VG) en hervat daarna de VM:

```bash change admin
lvextend -L +100G pve/data
qm resume 101
```

**Stap 4 — Achteraf vrijgekomen blokken teruggeven (UNMAP / fstrim)**: zodra de ruimte weer onder 80% staat, geef je verwijderde blokken terug aan de thin pool of VMFS-datastore:

```bash change admin
esxcli storage vmfs unmap -l ds-prod-01
```

## Voorbeeld

Uitvoer van `lvs -a` op Proxmox VE waarbij de thin pool `data` kritiek vol staat (`99.84%`) en na uitbreiding weer gezond is:

```text output
  LV            VG  Attr       LSize   Pool Origin Data%  Meta%
  data          pve twi-aotz-- 500.00g             99.84  42.10
  vm-101-disk-0 pve Vwi-aotz-- 300.00g data        88.50
  vm-102-disk-0 pve Vwi-aotz-- 350.00g data        67.20
```

## Veelvoorkomende fouten

- **Vergeten dat LVM-thin ook een aparte metadata-pool heeft (`Meta%`)**: Zelfs als `Data%` op 60% staat, legt een 100% volle `Meta%` alle VM's stil. Breid metadata uit met `lvextend --poolmetadatasize +4G pve/data`.
- **De ESXi-vraag op `Cancel` klikken in plaats van `Retry`**: `Cancel` schakelt de VM abrupt uit (vergelijkbaar met stekker eruit). Maak altijd eerst ruimte vrij en kies daarna `Retry`.
- **Na het opruimen van bestanden in een VM geen `fstrim`/UNMAP draaien**: Een gast-OS markeert verwijderde bestanden intern als vrij, maar zonder `discard=on` (QEMU/KVM) of SCSI UNMAP geeft de hypervisor die blokken niet terug aan de datastore.
- **Geen waarschuwingsdrempels instellen**: Zonder monitoring-alarmen op 75% (warning) en 85% (critical) merk je overprovisioning pas als productie stilvalt.

## Controle achteraf

- Alle gepauzeerde VM's draaien weer normaal en vertonen geen bestandssysteemfouten in `dmesg` of Windows Event Viewer.
- De bezettingsgraad van de datastore (en bij LVM-thin zowel `Data%` als `Meta%`) ligt ruim onder 80%.
- Oude snapshots zijn pas geconsolideerd nadat er aantoonbaar voldoende vrije ruimte beschikbaar was.

---
id: virt-storage-object-storage-minio-backup-target
title: S3-compatibele objectopslag (MinIO / Wasabi / Azure Blob) inrichten als off-site back-updoel
category: virtualisatie
subcategory: Opslag
description: Praktisch stappenplan om S3-compatibele objectopslag met versioning, Object Lock, lifecycle-regels en gescheiden IAM-sleutels in te richten als off-site back-updoel.
kind: procedure
platform: Linux / MinIO / S3
difficulty: gemiddeld
tech: [S3, MinIO, Object Storage, Backup]
tags: [object-storage, s3, minio, wasabi, off-site-backup, object-lock, versioning, lifecycle, iam, disaster-recovery]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-storage-immutable-backup-hardened-repo, virt-storage-snapshots-vs-clones-vs-backups, iscsi-nas-san-concepten]
status: practice
errorcodes: []
source: MinIO Object Storage Documentation | https://min.io/docs/minio/linux/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

S3-compatibele objectopslag (zelf gehost via MinIO of als clouddienst zoals Wasabi of Azure Blob met S3-gateway) veilig inrichten als schaalbaar off-site back-updoel voor virtualisatieplatformen zoals Veeam, Proxmox Backup Server (via S3/sync) of restic.

## Architectuur en kernbegrippen

In tegenstelling tot block- (iSCSI/FC) en file-storage (NFS/SMB) werkt objectopslag via HTTPS-API's (`PUT`, `GET`, `DELETE`) met platte buckets en unieke object-ID's. Omdat er geen traditioneel bestandssysteem is dat door ransomware via SMB kan worden gemount, is objectopslag bij uitstek geschikt voor off-site archivering en de 3-2-1-1-0 back-upstrategie.

Voor een veilige productie-inrichting combineer je vier instellingen: **TLS-versleuteling**, **Bucket Versioning**, **Object Lock (WORM)** en een **dedicated service-account** met minimale rechten op één specifieke bucket.

| Component / Instelling | Doel | Best practice |
| --- | --- | --- |
| Bucket met `--with-lock` | Activeert S3 Object Lock (en automatisch versioning) | Direct bij aanmaken inschakelen; achteraf vaak niet mogelijk |
| Dedicated IAM-gebruiker | Scheidt back-upapplicatie van root-beheeraccount | Beperk policy tot exact één bucket (`readwrite`) |
| TLS / HTTPS (poort 443/9000) | Versleutelt dataverkeer tijdens transport | Geldig certificaat; nooit platte HTTP over WAN |
| Client-side encryptie | Versleutelt back-upblokken vóór upload | Sleutelbeheer apart opslaan (niet in dezelfde bucket) |
| Lifecycle-regels (ILM) | Ruimt verlopen niet-actuele objectversies op | Voorkomt onbeperkte kosten door oude versies |

## Configuratie en commando's

Koppel de MinIO Client (`mc`) aan je S3-server, maak een bucket aan met Object Lock ingeschakeld en stel standaard 30 dagen Compliance-retentie in:

```bash change admin
mc alias set minio-offsite https://s3.backup.local:9000 <ADMIN_ACCESS_KEY> <ADMIN_SECRET_KEY>
mc mb --with-lock minio-offsite/hypervisor-backups
mc retention set --default compliance 30d minio-offsite/hypervisor-backups
```

Maak een aparte service-gebruiker aan voor de back-upsoftware (gebruik nooit de root-credentials in Veeam of andere back-uptools) en voeg een lifecycle-regel toe voor verlopen versies:

```bash change admin
mc admin user add minio-offsite svc-backup <BACKUP_SECRET_KEY>
mc admin policy attach minio-offsite readwrite --user svc-backup
mc ilm rule add --noncurrent-expire-days 7 minio-offsite/hypervisor-backups
```

Controleer de bucketstatus, versioning en retentie-instellingen zonder wijzigingen aan te brengen:

```bash safe
mc version info minio-offsite/hypervisor-backups
mc retention info --default minio-offsite/hypervisor-backups
mc ilm rule ls minio-offsite/hypervisor-backups
```

## Voorbeeld

Uitvoer van de verificatiecommando's op een correct ingerichte immutable S3-bucket:

```text output
minio-offsite/hypervisor-backups versioning is enabled

Default object lock config on `minio-offsite/hypervisor-backups`:
Mode    : COMPLIANCE
Validity: 30 DAYS
```

## Veelvoorkomende fouten

- **Root-sleutels invullen in de back-upsoftware**: Als de back-upserver wordt gecompromitteerd, krijgt een aanvaller volledige beheertoegang tot alle buckets en gebruikers. Gebruik altijd een beperkt service-account per back-uptaak.
- **Object Lock vergeten bij het aanmaken van de bucket**: Bij veel S3-implementaties kan Object Lock niet eenvoudig achteraf op een bestaande bucket worden geactiveerd zonder nieuwe bucket-migratie.
- **Bandbreedte en egress-kosten onderschatten**: Bij een volledige Disaster Recovery vanuit een publieke cloud (zoals AWS S3 of Azure) kunnen downloadkosten (egress) en hersteltijd flink oplopen. Bereken vooraf de RTO bij beschikbare WAN-bandbreedte.
- **Geen client-side encryptie inschakelen**: Objectopslag-encryptie aan serverzijde beschermt alleen tegen fysieke schijfdiefstal, niet tegen een gecompromitteerd cloudaccount. Versleutel back-ups altijd aan de bron.

## Controle achteraf

- `mc version info` en `mc retention info --default` bevestigen dat versioning en Compliance Object Lock actief zijn.
- Een test-back-up vanaf de hypervisor of back-upserver schrijft succesvol objecten naar `minio-offsite/hypervisor-backups` via het beperkte `svc-backup` account.
- Een test-restore van een enkel bestand of kleine VM vanaf de S3-bucket slaagt binnen de gestelde RTO.
