---
id: virtualisatie-storage-iops-latency-vm-traag-diagnosepad
title: Trage VM door storage-IOPS en latency diagnosticeren
category: virtualisatie
subcategory: Troubleshooting
description: Stapsgewijs diagnosepad om hoge schijflatency, IOPS-tekort en queue depth bij trage virtuele machines op te sporen.
kind: troubleshooting
platform: VMware vSphere / Hyper-V / Proxmox VE
difficulty: gemiddeld
tech: [Virtualisatie, Opslag, VMware, Hyper-V, Proxmox]
tags: [storage latency, IOPS, trage VM, disk queue, iowait, DAVG, KAVG, datastore, iSCSI, NVMe, troubleshooting, performance]
wp: [B1-K2-W2, P2-K1-W1]
related: [vm-troubleshooting, iscsi-nas-san-concepten, raid-niveaus-0-1-5-6-10-vergelijking, virtualisatie-capaciteit-overprovisioning-vuistregels-cpu-ram]
status: general
errorcodes: []
source: Virtualisatie- en opslagbeheerdocumentatie (VMware/Proxmox/Microsoft) | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Een trage virtuele machine (VM) wordt vaak ten onrechte toegeschreven aan CPU of geheugen, terwijl het echte knelpunt in de opslaglaag zit. Met dit diagnosepad stel je systematisch vast of schijflatency, een IOPS-limiet of een opgelopen wachtrij (queue depth) de oorzaak is in VMware vSphere, Hyper-V of Proxmox VE.

## Kernbegrippen en streefwaarden
Bij schijfprestaties draait het om drie samenhangende grootheden: **IOPS** (aantal lees- en schrijfbewerkingen per seconde), **doorvoer** (MB/s) en **latency** (reactietijd in milliseconden). Hoge latency ontstaat zodra het aantal openstaande verzoeken (**queue depth**) groter wordt dan de opslagarray of lokale schijf snel kan verwerken.

| Metriek | Gezond | Aandachtspunt | Kritiek | Betekenis |
| :--- | :--- | :--- | :--- | :--- |
| Gemiddelde schijflatency | onder 5 ms (SSD) | 10 tot 20 ms | boven 20 ms | Reactietijd per I/O-verzoek |
| Linux `%iowait` in gast-OS | onder 5% | 5% tot 15% | boven 15% | CPU wacht op schijf-I/O |
| Windows Avg. Disk Queue Length | onder 2 per LUN | 2 tot 4 | boven 4 | Openstaande I/O in wachtrij |
| ESXi `DAVG/cmd` | onder 5 ms | 10 tot 20 ms | boven 20 ms | Latency op storage-apparaat of SAN |
| ESXi `KAVG/cmd` | onder 1 ms | 1 tot 2 ms | boven 2 ms | Latency in hypervisor-wachtrij |

## Stapsgewijs diagnosepad
Werk altijd van binnen naar buiten: controleer eerst het gastbesturingssysteem, daarna de hypervisorhost en ten slotte het gedeelde opslagnetwerk (iSCSI, NFS of Fibre Channel).

1. **Meet in de VM**: controleer of de CPU echt rekent of wacht op schijf-I/O (`%iowait` op Linux of `Avg. Disk sec/Transfer` in Windows).
2. **Controleer of het probleem VM-specifiek of hostbreed is**: hebben andere VM's op dezelfde datastore of storagepool ook hoge latency, dan ligt de oorzaak vrijwel zeker op de opslaglaag of een luidruchtige buurman (*noisy neighbor*).
3. **Splits hypervisor- en opslaglatency**: in vSphere (`esxtop` met toets `u` en `d`) wijst een hoge `DAVG` op trage opslag of een overbelast SAN-pad, terwijl een hoge `KAVG` wijst op queuing in de host of HBA.
4. **Controleer snapshots, back-ups en RAID-rebuilds**: oude VM-snapshots, lopende back-ups of een gedegradeerde RAID-array verhogen de schrijflatency drastisch door extra metadata- en pariteitsbewerkingen.
5. **Beoordeel de I/O-karakteristiek**: veel kleine random 4K-schrijfacties (databases, logging) putten IOPS uit lang voordat de maximale MB/s-doorvoer is bereikt.

## Controlecommando's (alleen-lezen)
Op een Linux-VM of Proxmox VE-host bekijk je wachttijden en schijfbelasting met `iostat`:

```bash safe
iostat -xz 1 5
```

Op een Windows-VM of Hyper-V-host lees je de huidige schijflatency en wachtrij uit met PowerShell:

```powershell safe
Get-Counter '\LogicalDisk(*)\Avg. Disk sec/Read','\LogicalDisk(*)\Avg. Disk sec/Write','\LogicalDisk(*)\Current Disk Queue Length' -SampleInterval 2 -MaxSamples 3
```

Op een ESXi-host (via SSH) of Proxmox-node bekijk je direct de datastore- en ZFS/LVM-status:

```bash safe
zpool iostat -v 2 3
```

## Voorbeeld
Onderstaande uitvoer op een Proxmox VE-host laat zien dat een datastore onder zware schrijfdruk staat en dat `await` (totale reactietijd) oploopt naar ruim 48 ms.

```text output
Device            r/s     w/s     rkB/s     wkB/s   await  aqu-sz  %util
sda             42.00  618.00    672.00  24720.00   48.62   31.80  99.40
nvme0n1        180.00  210.00   2880.00   6720.00    0.85    0.34   6.20
```

De hoge `aqu-sz` (31,80 openstaande verzoeken) en `%util` van 99,40% op `sda` bevestigen dat de SATA-schijf verzadigd is, terwijl `nvme0n1` ruim binnen de norm blijft.

## Veelvoorkomende fouten
- **Alleen naar CPU-percentage kijken**: een VM voelt extreem traag aan terwijl CPU-gebruik op 10% staat, omdat processen geblokkeerd zijn op schijf-I/O.
- **Snapshots laten staan als back-up**: een lange snapshotketen veroorzaakt extra leesoperaties en hoge latency bij het consolideren.
- **IOPS en doorvoer door elkaar halen**: een NAS die 200 MB/s haalt bij grote bestanden kan bij random 4K-databaseverkeer al op 300 IOPS vastlopen.
- **Geen I/O-limieten op niet-kritieke VM's**: een enkele back-up- of virusscanjob op een test-VM kan een hele gedeelde datastore vertragen.

## Controle achteraf
- Verifieer na het verplaatsen van de VM, opschonen van snapshots of aanpassen van opslagbeleid dat `await` / `Avg. Disk sec/Transfer` duurzaam onder 5 tot 10 ms blijft.
- Controleer of de wachtrij (`aqu-sz` of `Current Disk Queue Length`) is gedaald en of andere VM's op dezelfde datastore stabiel presteren.
- Leg de gemeten baseline (IOPS, latency en tijdstip) vast in de beheerdocumentatie voor toekomstige capaciteitsplanning.
---
id: virtualisatie-vm-netwerk-jumbo-frames-vlan-troubleshooting
title: VM-netwerk met VLAN's en jumbo frames troubleshooten
category: virtualisatie
subcategory: Troubleshooting
description: Opsporen en verhelpen van pakketverlies, onbereikbare VM's en MTU-mismatch bij VLAN-tagging en jumbo frames op virtuele switches.
kind: troubleshooting
platform: VMware vSphere / Hyper-V / Proxmox VE
difficulty: gevorderd
tech: [Virtualisatie, Netwerk, VMware, Hyper-V, Proxmox]
tags: [VLAN, jumbo frames, MTU 9000, vSwitch, vmbr, 802.1Q, trunk, pakketverlies, ping DF, netwerk troubleshooting, iSCSI netwerk]
wp: [B1-K2-W2, P2-K1-W1]
related: [vm-troubleshooting, proxmox-storage-netwerk-cluster, vsphere-concepten-esxi-vcenter, iscsi-nas-san-concepten]
status: general
errorcodes: []
source: Virtualisatie- en opslagbeheerdocumentatie (VMware/Proxmox/Microsoft) | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Netwerkstoringen in een gevirtualiseerde omgeving zijn lastig omdat verkeer meerdere lagen passeert: de virtuele NIC in de VM, de virtuele switch (vSwitch, Hyper-V Virtual Switch of Linux bridge), de fysieke NIC en de fysieke switchpoort. Dit artikel helpt je om VLAN-tagfouten en jumbo-frame-mismatches (MTU 9000) snel en betrouwbaar te isoleren.

## Waar het misgaat in de virtuele netwerkketen
Bij **VLAN-tagging (802.1Q)** en **jumbo frames** moet elke schakel in het pad exact dezelfde configuratie delen. Een enkel apparaat dat nog op MTU 1500 staat of een VLAN niet op de trunk toestaat, veroorzaakt stille pakketdrops: kleine pings werken nog, maar grotere sessies (SMB, iSCSI, live migratie) hangen of breken af.

| Laag in het pad | VLAN-controle | MTU-controle (jumbo frames) | Typisch symptoom bij fout |
| :--- | :--- | :--- | :--- |
| Gast-OS (vNIC) | Meestal untagged (access via portgroup) | 1500 (standaard) of 9000 (storage) | Grote pakketten raken kwijt |
| Virtuele switch / bridge | Portgroup VLAN ID of `bridge-vlan-aware` | vSwitch / `vmbr` op MTU 9000 | Verkeer verlaat host niet in juist VLAN |
| Fysieke NIC op host | Trunk naar fysieke switch | Uplink-NIC op MTU 9000 | Host kan storage of gateway niet bereiken |
| Fysieke switchpoort | `allowed vlan` + juiste native VLAN | Poort-MTU minstens 9000 (vaak 9216) | Kleine pings slagen, iSCSI/SMB loopt vast |

## Stapsgewijs diagnosepad
1. **Test binnen dezelfde host**: ping tussen twee VM's in hetzelfde VLAN op dezelfde hypervisorhost. Werkt dit wel, maar naar buiten niet, dan zit het probleem op de uplink of de fysieke switch.
2. **Controleer VLAN-tagging dubbel-taggen**: als de portgroup op de hypervisor al VLAN 20 tagt, mag het gast-OS geen extra VLAN 20-tag toevoegen (tenzij bewust Virtual Guest Tagging / VGT wordt gebruikt).
3. **Verifieer de fysieke switchtrunk**: controleer of het benodigde VLAN-ID daadwerkelijk is toegestaan op alle uplinks van de NIC-teaming/LACP-bundel. Als een van de twee uplinks het VLAN mist, valt verkeer wisselend weg.
4. **Voer een DF-pingtest (Don't Fragment) uit voor MTU**: stuur een ICMP-pakket met payload 8972 bytes (+ 20 bytes IP-header + 8 bytes ICMP-header = 9000 bytes). Slaagt 1472 bytes wel maar 8972 bytes niet, dan beperkt een schakel onderweg de MTU tot 1500.

## Controlecommando's (alleen-lezen)
Op een Linux-host of Proxmox VE-node controleer je interface-MTU en VLAN-instellingen en test je jumbo frames zonder fragmentatie:

```bash safe
ip -d link show vmbr0
bridge vlan show
ping -M do -s 8972 -c 4 10.20.30.10
```

Op een Hyper-V-host controleer je VLAN-ID van een VM-adapter en test je een 9000-byte frame (fragmentatie uit met `-f`):

```powershell safe
Get-VMNetworkAdapterVlan -VMName "APP-SRV01"
ping -f -l 8972 10.20.30.10
```

Op ESXi gebruik je `vmkping` vanaf de juiste VMkernel-interface (bijvoorbeeld `vmk1` voor iSCSI):

```bash safe
vmkping -I vmk1 -d -s 8972 10.20.30.10
```

## Voorbeeld
Een beheerder ziet dat een iSCSI-target wel reageert op een gewone ping, maar geen datastores koppelt. De DF-pingtest toont direct de MTU-mismatch aan.

```text output
# Test met standaard MTU (1500 bytes totaal)
$ ping -M do -s 1472 -c 2 10.20.30.10
1480 bytes from 10.20.30.10: icmp_seq=1 ttl=64 time=0.41 ms
1480 bytes from 10.20.30.10: icmp_seq=2 ttl=64 time=0.39 ms

# Test met jumbo frames (9000 bytes totaal)
$ ping -M do -s 8972 -c 2 10.20.30.10
From 10.20.30.5 icmp_seq=1 Frag needed and DF set (mtu = 1500)
100% packet loss
```

Uit de melding `mtu = 1500` blijkt dat de tussenliggende switchpoort of uplink nog niet op MTU 9000 staat ingesteld.

## Veelvoorkomende fouten
- **Jumbo frames alleen op de VM of opslagarray aanzetten**: elke tussenliggende vSwitch, fysieke NIC en switchpoort (ook op redundante paden) moet MTU 9000 ondersteunen.
- **Te groot pakket testen met ping**: bij MTU 9000 gebruik je `-s 8972` (IPv4) vanwege 28 bytes IP+ICMP-overhead; `-s 9000` faalt altijd met Don't Fragment.
- **Asymmetrische VLAN-configuratie op NIC-teaming**: een ontbrekend VLAN op de tweede uplink blijft onopgemerkt totdat een failover of load-balancing verkeer over die poort stuurt.
- **Native VLAN verwisselen met tagged VLAN**: verkeer op het native VLAN verlaat de switch zonder tag; als de portgroup dat VLAN wel tagt, worden frames geweigerd.

## Controle achteraf
- Test de DF-ping met 8972 bytes over **alle** redundante uplinks en storagepaden (eventueel per VMkernel-poort).
- Verifieer dat de VM op het juiste subnet een ARP-reactie en gateway-bereikbaarheid heeft zonder pakketverlies.
- Controleer op de fysieke switch of poorttellers (`CRC errors`, `giants`, `input drops`) na de aanpassing niet meer oplopen.
---
id: virtualisatie-backup-application-aware-quiescing-vss
title: Application-aware VM-back-ups met quiescing en VSS
category: virtualisatie
subcategory: Opslag
description: Uitleg over het verschil tussen crash-consistente en applicatie-consistente VM-back-ups, de rol van VSS/guest agent en hoe je back-ups controleert.
kind: concept
platform: VMware vSphere / Hyper-V / Proxmox VE
difficulty: gemiddeld
tech: [Virtualisatie, Back-up, Opslag, VMware, Hyper-V, Proxmox]
tags: [back-up, quiescing, VSS, Volume Shadow Copy, application-aware, crash-consistent, QEMU guest agent, VMware Tools, snapshots, transactielogs, hersteltest]
wp: [B1-K2-W2, P2-K1-W1]
related: [vm-troubleshooting, vsphere-concepten-esxi-vcenter, proxmox-storage-netwerk-cluster, virtualisatie-storage-iops-latency-vm-traag-diagnosepad]
status: general
errorcodes: []
source: Virtualisatie- en opslagbeheerdocumentatie (VMware/Proxmox/Microsoft) | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Een VM-snapshot maken zonder samenwerking met het besturingssysteem levert hooguit een *crash-consistente* kopie op. Voor bedrijfskritische workloads zoals Active Directory, SQL Server of Exchange kan dat leiden tot beschadigde databases of achtergebleven transactielogs. In dit artikel leer je hoe **application-aware back-ups**, **quiescing** en **Microsoft VSS** werken en hoe je ze valideert.

## Crash-consistent versus applicatie-consistent
Wanneer een hypervisor een snapshot neemt, wordt de status van de virtuele schijf op een tijdstip bevroren. Zonder quiescing staan recente wijzigingen echter nog in het RAM-geheugen of de schrijfbuffer van een database.

| Niveau | Hoe het ontstaat | Wat zit in de back-up? | Geschikt voor |
| :--- | :--- | :--- | :--- |
| Crash-consistent | Alleen hypervisor-snapshot zonder gastagent | Schijfblokken zoals bij plotselinge stroomuitval | Eenvoudige bestands- of webservers |
| Bestandssysteem-consistent | Gastagent (`fsfreeze` / `sync`) spoelt OS-buffers weg | Schone schijfstructuur zonder kapotte inodes | Linux-servers zonder actieve SQL-engine |
| Applicatie-consistent | VSS (Windows) of pre/post-freeze scripts (Linux) | Geflushte databases + consistente transactielogs | Active Directory, SQL Server, Exchange, PostgreSQL |

## Hoe quiescing en VSS samenwerken
1. De back-upoplossing (bijv. Veeam, Proxmox Backup Server of Windows Server Backup) vraagt de hypervisor om een gequiesced snapshot.
2. De hypervisor schakelt de gastintegratie in: **VMware Tools**, **Hyper-V Integration Services** of de **QEMU Guest Agent** (`qemu-guest-agent`).
3. Binnen Windows roept de integratieservice de **Volume Shadow Copy Service (VSS)** aan. VSS-writers (zoals `SqlServerWriter` of `NTDS` voor Active Directory) schrijven lopende transacties weg naar schijf en pauzeren tijdelijk nieuwe schrijfacties.
4. De hypervisor maakt in enkele seconden de VM-snapshot en geeft het bestandssysteem direct weer vrij (*thaw*).
5. De back-upserver leest de bevroren schijfblokken (vaak via Changed Block Tracking / CBT) en verwijdert daarna de tijdelijke snapshot. Optioneel worden transactielogs afgekapt (*log truncation*) zodat de schijf niet volloopt.

## Controlecommando's (alleen-lezen)
Op een Windows-VM controleer je of alle VSS-writers gezond zijn (status `Stable` en `No error`):

```powershell safe
vssadmin list writers
Get-Service vmicheartbeat, vmicvss -ErrorAction SilentlyContinue
```

Op een Linux-VM (Proxmox VE) controleer je of de QEMU Guest Agent draait en op de host bereikbaar is:

```bash safe
systemctl status qemu-guest-agent --no-pager
```

```bash safe
qm agent 105 ping
```

## Voorbeeld
Onderstaande controle op een Windows SQL-server laat een defecte VSS-writer zien, waardoor de nachtelijke back-up terugviel op crash-consistent.

```text output
Writer name: 'NTDS'
   Writer Id: {b2014c9e-8711-4c5c-a5a9-3cf384484757}
   State: [1] Stable
   Last error: No error

Writer name: 'SqlServerWriter'
   Writer Id: {a65faa63-5ea8-4ebc-9dbd-a0c4db26912a}
   State: [8] Failed
   Last error: Non-retryable error
```

Doordat `SqlServerWriter` de status `Failed` heeft, kan de back-up geen applicatie-consistente kopie van de SQL-databases maken en moet eerst de oorzaak in het Windows Application-logboek worden verholpen.

## Veelvoorkomende fouten
- **Gastagent vergeten te installeren of bijwerken**: zonder VMware Tools, Integration Services of `qemu-guest-agent` slaagt quiescing niet of valt de back-up stilzwijgend terug op crash-consistent.
- **Snapshots verwarren met echte back-ups**: een snapshot staat op dezelfde datastore als de VM; bij opslaguitval ben je beide kwijt.
- **Transactielogs niet afkappen**: bij SQL of Exchange zonder application-aware log truncation groeit de schijf vol totdat de database stopt.
- **Nooit een hersteltest (restore) uitvoeren**: een groen vinkje in de back-upconsole bewijst nog niet dat de VM daadwerkelijk opstart en de database bruikbaar is.

## Controle achteraf
- Controleer in het back-uprapport expliciet of de taak met **Application-Aware / Quiesced** is geslaagd (zonder fallback-waarschuwing).
- Verifieer na de back-up dat er geen tijdelijke snapshots achterblijven op de VM.
- Plan periodiek een geisoleerde hersteltest (bijvoorbeeld in een test-VLAN) en controleer of applicaties en databases foutloos starten.
---
id: virtualisatie-host-onderhoudsmodus-evacuatie-checklist
title: Checklist hypervisorhost in onderhoudsmodus en evacuatie
category: virtualisatie
subcategory: Beheer en capaciteit
description: Praktische stap-voor-stap checklist om een ESXi-, Hyper-V- of Proxmox-host veilig leeg te migreren en in onderhoudsmodus te zetten.
kind: procedure
platform: VMware vSphere / Hyper-V / Proxmox VE
difficulty: gemiddeld
tech: [Virtualisatie, Clusterbeheer, VMware, Hyper-V, Proxmox]
tags: [onderhoudsmodus, maintenance mode, evacuatie, live migratie, vMotion, Hyper-V cluster, Proxmox onderhoud, host patching, HA, checklist]
wp: [B1-K2-W2, P2-K1-W1]
related: [vsphere-concepten-esxi-vcenter, proxmox-storage-netwerk-cluster, virtualisatie-capaciteit-overprovisioning-vuistregels-cpu-ram, virtualisatie-vm-netwerk-jumbo-frames-vlan-troubleshooting]
status: general
errorcodes: []
source: Virtualisatie- en opslagbeheerdocumentatie (VMware/Proxmox/Microsoft) | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Voordat je firmware bijwerkt, geheugen vervangt of beveiligingspatches installeert op een hypervisorhost, moet de host veilig worden ontruimd zonder onverwachte downtime voor draaiende VM's. Deze checklist beschrijft de voorbereiding, evacuatie en nazorg voor VMware vSphere, Hyper-V Failover Clustering en Proxmox VE.

## Voorwaarden vooraf (pre-flight)
Controleer voor het starten van onderhoud altijd of het cluster het tijdelijke verlies van een host aankan (*N+1-capaciteit*).

| Controlepunt | Waarop letten | Risico bij overslaan |
| :--- | :--- | :--- |
| Resterende RAM/CPU-capaciteit | Overige hosts moeten samen alle VM's ruim dragen | Migratie faalt of cluster raakt overbelast |
| Gedeelde opslag vs. lokale schijven | Geen VM's met lokale opslag zonder storage-migratie | VM kan niet live gemigreerd worden |
| Aangekoppelde ISO's / USB-passthrough | Lokale CD/DVD-images of fysieke USB-devices ontkoppelen | Live migratie wordt geblokkeerd |
| Cluster-quorum (stemmen) | Aantal resterende nodes houdt meerderheid (bijv. 2 van 3) | Cluster verliest quorum en stopt HA |
| Recente back-up & consoletoegang | iLO / iDRAC / IPMI getest en back-ups actueel | Geen herstel bij vastlopende reboot |

## Uitvoeringsprocedure (checklist)
Werk de onderstaande stappen in volgorde af binnen het afgesproken onderhoudsvenster:

```text safe
[ ] 1. Controleer clustergezondheid, opslagpaden en actuele waarschuwingen.
[ ] 2. Verifieer dat overige clusterhosts voldoende vrij RAM hebben (minimaal 15% marge).
[ ] 3. Ontkoppel lokale ISO-bestanden en controleer VM's met host-affinityregels.
[ ] 4. Zet monitoring voor deze host op gepland onderhoud (silence/maintenance) om valse alerts te voorkomen.
[ ] 5. Activeer onderhoudsmodus en laat het cluster VM's live migreren (of migreer handmatig bij stand-alone/Proxmox).
[ ] 6. Bevestig dat er 0 draaiende VM's of containers meer op de host staan.
[ ] 7. Voer updates, firmware-upgrades of hardwareonderhoud uit en herstart de host via out-of-band console.
[ ] 8. Controleer na opstarten of alle netwerk-uplinks, storagepaden en clusterlidmaatschap weer actief zijn.
[ ] 9. Verlaat onderhoudsmodus, herbalanceer workloads en schakel monitoring-alerts weer in.
```

## Controlecommando's per platform (alleen-lezen)
Op een **Proxmox VE**-node controleer je eerst de clusterstatus en welke VM's of containers op de node draaien:

```bash safe
pvecm status
qm list
pct list
```

Op een **Hyper-V Failover Cluster** controleer je de status van nodes en welke rollen op een specifieke node draaien:

```powershell safe
Get-ClusterNode
Get-ClusterGroup | Where-Object { $_.OwnerNode -eq "HV-NODE02" } | Format-Table Name, State, OwnerNode
```

Op **VMware ESXi** controleer je of de host al leeg is en of onderhoudsmodus actief staat:

```bash safe
esxcli system maintenanceMode get
esxcli vm process list
```

## Voorbeeld
Na het starten van de evacuatie op Hyper-V-node `HV-NODE02` controleert de beheerder of alle rollen netjes zijn verhuisd en de node op `Paused` staat.

```text output
Name        State
----        -----
HV-NODE01   Up
HV-NODE02   Paused
HV-NODE03   Up

# Controle op actieve rollen op HV-NODE02:
(geen uitvoer - alle VM's succesvol gemigreerd naar HV-NODE01 en HV-NODE03)
```

Pas wanneer `HV-NODE02` de status `Paused` heeft en geen eigen rollen meer draagt, start de beheerder de herstart of hardwarewissel.

## Veelvoorkomende fouten
- **Host herstarten terwijl een kritieke beheer-VM erop staat**: denk aan een vCenter Server, Domain Controller of lokale DNS-server zonder secundaire instantie op een andere host.
- **Quorum verliezen in een 2-node cluster zonder witness**: als een van de twee nodes uitvalt of herstart zonder witness-schijf of QDevice, blokkeert het cluster zichzelf.
- **Storage-onderhoud vergeten bij hyperconverged clusters (vSAN / Ceph)**: bij Ceph of vSAN moet vooraf ook de replicatiestatus gezond zijn (geen *degraded PGs*) voordat een node offline gaat.
- **Monitoring niet op onderhoud zetten**: onnodige storingsmeldingen wekken verwarring bij de servicedesk.

## Controle achteraf
- Verifieer dat de host weer `Up` / `Online` is, uit onderhoudsmodus is gehaald en alle netwerk- en opslagpaden redundant beschikbaar zijn.
- Controleer of VM's naar wens zijn teruggebalanceerd (DRS / cluster balancing) en of HA-bescherming weer volledig actief is.
- Sluit het wijzigingsverzoek af met versiegegevens (hypervisorbuild/firmware) en opmerkingen over eventuele bijzonderheden.
---
id: virtualisatie-capaciteit-overprovisioning-vuistregels-cpu-ram
title: Capaciteitsplanning en overprovisioning-vuistregels voor CPU en RAM
category: virtualisatie
subcategory: Beheer en capaciteit
description: Praktische richtlijnen voor vCPU-to-pCPU-ratio's, RAM-reservering, N+1-redundantie en het herkennen van CPU Ready en ballooning.
kind: concept
platform: VMware vSphere / Hyper-V / Proxmox VE
difficulty: gemiddeld
tech: [Virtualisatie, Capaciteitsbeheer, VMware, Hyper-V, Proxmox]
tags: [capaciteitsplanning, overprovisioning, overcommit, vCPU ratio, CPU Ready, ballooning, swapping, N+1 redundantie, RAM allocatie, sizing]
wp: [P2-K1-W1, B1-K2-W2]
related: [vsphere-concepten-esxi-vcenter, proxmox-storage-netwerk-cluster, virtualisatie-host-onderhoudsmodus-evacuatie-checklist, virtualisatie-storage-iops-latency-vm-traag-diagnosepad]
status: general
errorcodes: []
source: Virtualisatie- en opslagbeheerdocumentatie (VMware/Proxmox/Microsoft) | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Een groot voordeel van virtualisatie is het delen van fysieke hardware door meerdere VM's (**overprovisioning** of **overcommit**). Te zuinig toewijzen verspilt dure servercapaciteit, maar te agressief overboeken veroorzaakt onvoorspelbare traagheid en uitval bij piekbelasting of hostonderhoud. Dit artikel geeft heldere vuistregels voor CPU, RAM en clusterreserves.

## Vuistregels voor CPU- en RAM-overprovisioning
Reken voor CPU altijd met **fysieke cores (pCPU)**, niet met Hyper-Threading-threads (die leveren slechts beperkte extra speling). Voor productiegeheugen is voorzichtigheid geboden: schijf-swapping door de hypervisor maakt VM's vrijwel onwerkbaar traag.

| Workloadtype | Aanbevolen vCPU : pCPU-ratio | Aanbevolen RAM-overcommit | Opmerking |
| :--- | :--- | :--- | :--- |
| Latente / kritieke databases (SQL, ERP) | 1:1 tot 2:1 | 1:1 (geen overcommit) | Consistente reactietijd en NUMA-uitlijning |
| Algemene productieservers (AD, file, web) | 3:1 tot 4:1 | Maximaal 1:1 (of tot 1,1:1 met monitoring) | Houd ruimte voor pieken en patches |
| Test-, ontwikkel- en VDI-omgevingen | 5:1 tot 6:1 | 1,2:1 tot 1,5:1 | Alleen als geheugenpieken niet samenvallen |
| Clusterreservering (N+1) | Minimaal 1 host vrij rekenen | Minimaal 1 host + 15% overhead | Noodzakelijk voor HA-failover en onderhoud |

## Hoe herken je te veel overprovisioning?
- **CPU Ready / CPU Steal**: een VM wil rekenen, maar moet wachten op vrije fysieke cores. In vSphere is een `%RDY` boven 5% per vCPU een waarschuwing; in Linux/KVM zie je dit als `%st` (*steal time*).
- **Overmatige vCPU-toewijzing (right-sizing)**: een VM met 8 vCPU's op een drukke host wacht vaak langer op de scheduler dan dezelfde VM met 4 vCPU's (*co-stop*). Geef een VM alleen extra vCPU's als het huidige verbruik aantoonbaar hoog is.
- **Memory ballooning en host swapping**: bij RAM-tekort vraagt de hypervisor geheugen terug via de balloon-driver en schrijft daarna blokken naar schijf (swap). Zodra host-swapping optreedt, schiet de applicatielatency omhoog.

## Praktische N+1-rekenregel
Beschikt een cluster over 4 identieke hosts met elk 256 GB RAM (totaal 1024 GB), dan reken je voor productie met **3 actieve hosts** (768 GB) zodat een volledige host kan uitvallen zonder capaciteitstekort. Trek daar ongeveer 10% tot 15% af voor hypervisor-overhead en groei: de veilige netto RAM-grens voor alle VM's samen is dan circa **650 tot 690 GB**.

## Controlecommando's (alleen-lezen)
Op een Proxmox VE-node bekijk je direct fysieke cores, toegewezen geheugen en actief swapgebruik:

```bash safe
lscpu | grep -E "Model name|CPU\(s\)|Core\(s\) per socket"
free -h
```

Op een Hyper-V-host vergelijk je het totale toegewezen VM-geheugen en vCPU-aantal met de fysieke hostcapaciteit:

```powershell safe
$vmSummary = Get-VM | Where-Object { $_.State -eq 'Running' } | Measure-Object -Property ProcessorCount, MemoryAssigned -Sum
Get-CimInstance Win32_ComputerSystem | Select-Object NumberOfLogicalProcessors, TotalPhysicalMemory
$vmSummary | Format-Table Property, Count, Sum
```

## Voorbeeld
Een beheerder controleert een 3-node Proxmox-cluster voordat 4 nieuwe applicatie-VM's (elk 16 GB RAM, 4 vCPU) worden uitgerold.

```text output
Clusteroverzicht (3 nodes x 32 pCPU / 128 GB RAM):
- Totaal bruto:        96 pCPU  | 384 GB RAM
- Beschikbaar bij N+1: 64 pCPU  | 256 GB RAM (na uitval 1 node)
- Veilige limiet (85%):         | 217 GB RAM
- Huidig in gebruik:  140 vCPU  | 184 GB RAM (ratio 2,2:1 bij N+1)
- Na uitbreiding:     156 vCPU  | 248 GB RAM -> OVERSCHRIJDT N+1 RAM-limiet!
```

De CPU-ratio blijft gezond (2,4:1 bij N+1), maar het RAM-gebruik overschrijdt de veilige N+1-grens. De uitbreiding vraagt dus eerst om extra RAM per host of het verkleinen (*right-sizing*) van te ruim gedimensioneerde VM's.

## Veelvoorkomende fouten
- **Uitgaan van 100% clustercapaciteit zonder N+1**: zolang alle hosts draaien lijkt alles goed, totdat de eerste host herstart of uitvalt en VM's niet meer kunnen starten.
- **Blindelings extra vCPU's toekennen bij traagheid**: te veel vCPU's verergeren CPU-schedulingvertraging en NUMA-overschrijdingen in plaats van prestaties te verbeteren.
- **RAM-overcommit gebruiken bij productie-databases**: zodra de hypervisor gaat swappen, storten responstijden in.
- **Geen rekening houden met hypervisor-overhead**: ook ESXi, Hyper-V, Proxmox en software-defined storage (vSAN/Ceph) verbruiken zelf CPU en RAM.

## Controle achteraf
- Vergelijk na elke grotere uitbreiding de nieuwe vCPU:pCPU-ratio en RAM-bezetting tegen de N+1-norm.
- Monitor gedurende een volledige werkweek op `CPU Ready` / `%st`, memory ballooning en swap-activiteit tijdens piekuren.
- Pas te groot ingeschatte VM's (*over-allocated*) tijdig naar beneden aan op basis van gemeten verbruik over 14 tot 30 dagen.
