---
id: virt-vsphere-vmotion-netwerk-stack-tcpip
title: Dedicated vMotion TCP/IP-stack en multi-NIC vMotion configureren op ESXi-hosts
category: virtualisatie
subcategory: VMware vSphere
description: Handleiding voor het inrichten van een geïsoleerde vMotion TCP/IP-stack en multi-NIC vMotion op ESXi-hosts voor snelle en veilige live migraties.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, vMotion]
tags: [vmware, vsphere, esxi, vmotion, tcpip-stack, multi-nic, vmkernel, mtu, jumbo-frames, netwerk]
wp: [B1-K2-W1, P2-K1-W1]
related: [vsphere-vmotion-netwerk-diagnose, virt-vsphere-vss-naar-vds-migratie, vsphere-distributed-switch-host-migratie]
status: practice
errorcodes: []
source: Broadcom VMware vSphere Networking Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vsphere-networking-8-0.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een aparte `vmotion` TCP/IP-stack en multi-NIC vMotion configureren op ESXi-hosts zodat live migraties gebruikmaken van een eigen routingtabel, gescheiden DNS/gateway-instellingen en meerdere fysieke netwerkkaarten tegelijk. Dit voorkomt dat migratieverkeer het managementnetwerk verzadigt en versnelt het ontruimen van hosts bij onderhoud of DRS-balancering.

## Architectuur en kernbegrippen

Standaard delen alle VMkernel-adapters (vmk) de `defaultTcpipStack` en daarmee één enkele default gateway. Door de ingebouwde `vmotion` TCP/IP-stack te gebruiken krijgt vMotion een eigen geheugenheap, eigen ARP-tabel en een eigen default gateway, wat Layer 3-routed vMotion tussen datacenters of VLAN's mogelijk maakt.

Voor multi-NIC vMotion maak je twee VMkernel-poorten aan in hetzelfde subnet op twee aparte portgroups met omgekeerde Active/Standby-uplinktoewijzing. ESXi verdeelt gelijktijdige vMotion-streams (en bij 10/25 GbE ook losse grote VM-migraties) automatisch over beide actieve paden.

| Onderdeel | Functie | Aanbevolen instelling |
| --- | --- | --- |
| `vmotion` TCP/IP-stack | Isoleert routing, DNS en ARP voor migraties | Eigen default gateway in vMotion-VLAN |
| `vmk1` (`vMotion-A`) | Eerste vMotion VMkernel-interface | Active: `vmnic2`, Standby: `vmnic3` |
| `vmk2` (`vMotion-B`) | Tweede vMotion VMkernel-interface | Active: `vmnic3`, Standby: `vmnic2` |
| MTU (Jumbo Frames) | Vermindert CPU-overhead per verplaatst geheugenblok | `9000` (end-to-end op switch, vSwitch en vmk) |
| Congestion Control | Optimaliseert TCP-doorvoer bij hoge bandbreedte | `newreno` of `cubic` op de `vmotion` stack |

## Configuratie en commando's

Controleer eerst de huidige TCP/IP-stacks, VMkernel-adapters en routingtabellen op de ESXi-host zonder wijzigingen aan te brengen:

```bash safe
esxcli network ip netstack list
esxcli network ip interface list
esxcli network ip route ipv4 list -N vmotion
```

Maak vervolgens twee VMkernel-interfaces aan op de voorbereide portgroups `vMotion-A` en `vMotion-B` binnen de `vmotion` TCP/IP-stack, stel statische IP-adressen en MTU 9000 in, en configureer de dedicated default gateway:

```bash change admin
esxcli network ip interface add --interface-name=vmk1 --portgroup-name="vMotion-A" --netstack=vmotion
esxcli network ip interface ipv4 set --interface-name=vmk1 --ipv4=10.20.30.11 --netmask=255.255.255.0 --type=static
esxcli network ip interface set --interface-name=vmk1 --mtu=9000

esxcli network ip interface add --interface-name=vmk2 --portgroup-name="vMotion-B" --netstack=vmotion
esxcli network ip interface ipv4 set --interface-name=vmk2 --ipv4=10.20.30.12 --netmask=255.255.255.0 --type=static
esxcli network ip interface set --interface-name=vmk2 --mtu=9000

esxcli network ip route ipv4 add --gateway=10.20.30.1 --network=default --netstack=vmotion
```

Test de end-to-end MTU van 9000 bytes (8972 payload + 28 bytes IP/ICMP-header) met de `DF`-vlag (`-d`) naar een tweede ESXi-host:

```bash safe
vmkping -S vmotion -I vmk1 10.20.30.21 -d -s 8972 -c 4
vmkping -S vmotion -I vmk2 10.20.30.22 -d -s 8972 -c 4
```

## Voorbeeld

Uitvoer van `esxcli network ip route ipv4 list -N vmotion` en een geslaagde Jumbo Frame `vmkping`:

```text output
Network      Netmask        Gateway      Interface  Source
-----------  -------------  -----------  ---------  ------
default      0.0.0.0        10.20.30.1   vmk1       MANUAL
10.20.30.0   255.255.255.0  0.0.0.0      vmk1       MANUAL

PING 10.20.30.21 (10.20.30.21): 8972 data bytes
8980 bytes from 10.20.30.21: icmp_seq=0 ttl=64 time=0.284 ms
8980 bytes from 10.20.30.21: icmp_seq=1 ttl=64 time=0.241 ms
8980 bytes from 10.20.30.21: icmp_seq=2 ttl=64 time=0.256 ms
8980 bytes from 10.20.30.21: icmp_seq=3 ttl=64 time=0.239 ms
--- 10.20.30.21 ping statistics ---
4 packets transmitted, 4 packets received, 0% packet loss
```

## Veelvoorkomende fouten

- **vMotion-service aanzetten op `defaultTcpipStack` naast de `vmotion` stack**: Zodra een vmk aan de `vmotion` stack is gekoppeld, is de vMotion-dienst daar exclusief actief. Een extra vMotion-vinkje op `vmk0` in de standaardstack zorgt voor mislukte of trage migraties via het managementnetwerk.
- **MTU 9000 alleen op ESXi instellen en niet op fysieke switches**: Standaard pings werken dan wel, maar grote geheugenpagina's tijdens vMotion worden gedropt met time-outs op 14% of 65% voortgang.
- **Beide uplinks op Active zetten op één portgroup**: Voor multi-NIC vMotion moet elke portgroup exact één Active en één Standby uplink hebben (gespiegeld tussen `vMotion-A` en `vMotion-B`), anders kiest ESXi mogelijk dezelfde fysieke NIC voor beide vmk's.
- **Vergeten de `vmotion` gateway in te stellen bij L3-migratie**: Zonder expliciete default route op `-N vmotion` blijven migraties binnen hetzelfde subnet werken, maar falen cross-subnet migraties direct.

## Controle achteraf

- Controleer met `esxcli network ip netstack get -N vmotion` dat de stack actief is en het juiste aantal verbindingen ondersteunt.
- Verifieer met `vmkping -S vmotion -I vmk1 <doel-ip> -d -s 8972` en via `vmk2` dat beide paden 0% packet loss geven met MTU 9000.
- Voer een proefmigratie van een grote VM uit en controleer in `esxtop` (toets `n`) dat zowel `vmnic2` als `vmnic3` gelijktijdig bandbreedte verwerken.

---
id: virt-vsphere-vss-naar-vds-migratie
title: Zonder netwerkverlies migreren van vSphere Standard Switch (vSS) naar Distributed Switch (vDS)
category: virtualisatie
subcategory: VMware vSphere
description: Stappenplan om fysieke uplinks, VMkernel-adapters en VM-netwerken zonder onderbreking over te zetten van een vSphere Standard Switch naar een vSphere Distributed Switch.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, PowerCLI]
tags: [vmware, vsphere, vss, vds, distributed-switch, migratie, vmkernel, uplinks, powercli, netwerk]
wp: [B1-K2-W2, P2-K1-W2]
related: [vsphere-distributed-switch-host-migratie, virt-vsphere-vmotion-netwerk-stack-tcpip, vsphere-vmotion-netwerk-diagnose]
status: practice
errorcodes: []
source: Broadcom VMware vSphere Networking Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vsphere-networking-8-0.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ESXi-host migreren van lokale vSphere Standard Switches (vSS) naar een centraal beheerde vSphere Distributed Switch (vDS) zonder dat managementtoegang (`vmk0`), storageverkeer of actieve VM's hun netwerkverbinding verliezen.

## Architectuur en kernbegrippen

Bij een vSS-naar-vDS-migratie verplaats je netwerkcomponenten in een strikte volgorde terwijl er altijd minimaal één actieve fysieke uplink op zowel de bron- als de doelswitch blijft bestaan. Dit vereist minimaal twee redundante fysieke NIC's per switch-laag (bijvoorbeeld `vmnic0` en `vmnic1` op dezelfde trunk-VLAN's).

Een cruciaal veiligheidsmechanisme is de vDS Network Rollback: als vCenter na het verplaatsen van `vmk0` de verbinding met de ESXi-host verliest, draait ESXi de netwerkwijziging automatisch terug naar de laatst werkende vSS-configuratie. Voor vCenter Server zelf geldt dat deze tijdens de migratie op een **Ephemeral** portgroup of op een reeds gemigreerde host moet draaien zodat herstart zonder vCenter-controlplane mogelijk blijft.

| Migratiefase | Actie | Doel van de volgorde |
| --- | --- | --- |
| 1. Voorbereiding | Maak alle dvPortgroups met exacte VLAN-ID's en MTU aan | Voorkomt verkeerde tagging bij omzetten |
| 2. Eerste uplink | Verplaats één redundante uplink (`vmnic1`) van vSS naar vDS | Geeft de vDS fysieke connectiviteit terwijl vSS op `vmnic0` blijft draaien |
| 3. VMkernel & VM's | Migreer `vmk0`, overige vmk's en VM-adapters naar dvPortgroups | Verkeer schakelt direct over naar `vmnic1` op de vDS |
| 4. Tweede uplink | Verplaats de laatste uplink (`vmnic0`) van vSS naar vDS | Herstelt volledige NIC-redundantie op de vDS |
| 5. Opschonen | Verwijder de lege vSS (`vSwitch0`) na validatie | Voorkomt ongebruikte configuratieresten |

## Stappenplan en commando's

Controleer eerst de huidige vSS-koppelingen, uplinks en VMkernel-adapters op de ESXi-host via PowerCLI:

```powershell safe
$vmHost = Get-VMHost -Name "esxi01.lab.local"
Get-VirtualSwitch -VMHost $vmHost -Standard | Select-Object Name, Nic, Mtu
Get-VMHostNetworkAdapter -VMHost $vmHost -VMKernel | Select-Object Name, PortGroupName, IP, SubnetMask
Get-VDSwitch -Name "vDS-Prod" | Get-VDPortgroup | Select-Object Name, VlanConfiguration, PortBinding
```

Voeg de host toe aan de vDS, verplaats eerst de tweede uplink (`vmnic1`), migreer daarna `vmk0` en de VM's, en verplaats tot slot `vmnic0`. Voer elke stap gecontroleerd uit en verifieer tussendoor bereikbaarheid:

```powershell change admin
$vds = Get-VDSwitch -Name "vDS-Prod"
$vmHost = Get-VMHost -Name "esxi01.lab.local"

# Stap 1: Host aan vDS toevoegen
$vds | Add-VDSwitchVMHost -VMHost $vmHost

# Stap 2: Eerste redundante uplink (vmnic1) overzetten naar vDS
$vmnic1 = Get-VMHostNetworkAdapter -VMHost $vmHost -Physical -Name "vmnic1"
Add-VDSwitchPhysicalNetworkAdapter -DistributedSwitch $vds -VMHostPhysicalNic $vmnic1 -Confirm:$false

# Stap 3: Management VMkernel (vmk0) migreren naar dvPortgroup
$vmk0 = Get-VMHostNetworkAdapter -VMHost $vmHost -VMKernel -Name "vmk0"
Set-VMHostNetworkAdapter -VirtualNic $vmk0 -PortGroup (Get-VDPortgroup -VDSwitch $vds -Name "dvPG-Mgmt") -Confirm:$false

# Stap 4: VM's op deze host omzetten naar de bijbehorende dvPortgroup
Get-VM -Location $vmHost | Get-NetworkAdapter | Where-Object { $_.NetworkName -eq "VM-VLAN100" } |
  Set-NetworkAdapter -Portgroup (Get-VDPortgroup -VDSwitch $vds -Name "dvPG-VLAN100") -Confirm:$false

# Stap 5: Laatste uplink (vmnic0) overzetten naar vDS
$vmnic0 = Get-VMHostNetworkAdapter -VMHost $vmHost -Physical -Name "vmnic0"
Add-VDSwitchPhysicalNetworkAdapter -DistributedSwitch $vds -VMHostPhysicalNic $vmnic0 -Confirm:$false
```

## Voorbeeld

Uitvoer op de ESXi-host na migratie met `esxcli network vswitch dvs vmware list` die bevestigt dat beide uplinks en `vmk0` actief zijn op `vDS-Prod`:

```text output
vDS-Prod
   Name: vDS-Prod
   VDS ID: 50 1c 8a 44 12 9b 71 e2-3a 04 99 c1 4b 20 88 f1
   Class: cswitch
   Num Ports: 2450
   Used Ports: 14
   Configured Ports: 512
   MTU: 9000
   Max MTU: 9000
   Uplinks: vmnic1, vmnic0
   VMware Branded: true
   Client: vmk0
      DVPortgroup ID: dvportgroup-104
      Port ID: 12
```

## Veelvoorkomende fouten

- **Beide uplinks tegelijk naar de vDS verplaatsen voordat `vmk0` is gemigreerd**: Hierdoor verliest de vSS zijn enige fysieke verbinding en raakt de ESXi-host direct onbereikbaar vanuit vCenter.
- **Verkeerde VLAN-ID of ontbrekende trunking op de fysieke switchpoort van `vmnic1`**: Zodra `vmk0` naar de vDS gaat, valt de host weg en triggert de rollback-timer. Test altijd eerst of beide switchpoorten identieke VLAN's toelaten.
- **vCenter Server op een Static Binding dvPortgroup plaatsen zonder Ephemeral back-up**: Bij een volledige clusterherstart kan een ESXi-host geen nieuwe static dvPort toewijzen zolang vCenter zelf uitstaat; voorzie daarom een aparte `Ephemeral` management-portgroup voor herstel.
- **iSCSI VMkernel-poorten met port binding vergeten**: Bij Software iSCSI met port binding moet de portgroup op de vDS exact één Active en nul Standby/Unused uplinks hebben (1-op-1 mapping), anders verliest iSCSI-multipathing zijn paden.

## Controle achteraf

- Controleer in vCenter onder **Host > Configure > Virtual switches** dat `vDS-Prod` beide uplinks (`vmnic0` en `vmnic1`) als `Connected` toont.
- Verifieer met `esxcfg-vswitch -l` op de ESXi-host dat er geen VM's of vmk-interfaces meer op de oude `vSwitch0` staan voordat je die verwijdert.
- Voer een doorlopende `ping` uit op een gemigreerde VM en op `vmk0` tijdens het kort uitschakelen of testen van failover tussen de uplinks.

---
id: virt-vsphere-vcsa-vcenter-disk-full
title: Volle vCenter Server Appliance (VCSA) partities (/storage/log, /storage/seat, /storage/archive) opschonen
category: virtualisatie
subcategory: VMware vSphere
description: Diagnose en veilig opschonen of vergroten van volgelopen schijfpartities op de VMware vCenter Server Appliance (VCSA) om dienstuitval te voorkomen of te herstellen.
kind: troubleshooting
platform: VMware vSphere 8 / VCSA
difficulty: gemiddeld
tech: [VMware vSphere, vCenter, Linux]
tags: [vmware, vsphere, vcsa, vcenter, disk-full, storage-log, storage-seat, storage-archive, autogrow, troubleshooting]
wp: [P2-K2-W1, B1-K2-W2]
related: [virtualisatie-vmware-vcenter-vami-backup-beheer, esxi-logbestanden-log-bundle-syslog, virt-vsphere-esxi-scratch-location-syslog]
status: practice
errorcodes: []
source: Broadcom VMware vCenter Server Troubleshooting Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vcenter-server-and-host-management.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel achterhalen welke partitie op een vCenter Server Appliance (VCSA) volloopt en deze veilig opschonen of uitbreiden voordat kritieke diensten zoals `vmware-vpxd`, `vpostgres` of de vSphere Client (`vsphere-ui`) crashen met een `503 Service Unavailable`-fout.

## Architectuur en kernbegrippen

De VCSA (Photon OS) verdeelt data over meer dan een dozijn afzonderlijke VMDK-schijven en mountpoints. Zodra een partitie boven de 80% komt, genereert VAMI een waarschuwing; bij 95% of 100% stopt `vmware-vpxd` of de embedded PostgreSQL-database (`vmware-vpostgres`) met schrijven om databasecorruptie te voorkomen.

| Mountpoint | VMDK (standaard) | Inhoud | Typische oorzaak van vollopen |
| --- | --- | --- | --- |
| `/storage/log` | Hard disk 5 | Logs van SSO, vpxd, vSphere UI, SCA | Vastgelopen logrotatie of foutstorm van één service |
| `/storage/seat` | Hard disk 7 | vPostgres *Stats, Events, Alarms, Tasks* | Te lange retentie of overactieve ESXi-events |
| `/storage/archive` | Hard disk 8 | PostgreSQL WAL-bestanden (Write-Ahead Logs) | Mislukte VAMI-back-up of grote bulk-operaties |
| `/storage/db` | Hard disk 6 | Kern-database (`VCDB`) | Groei van inventory zonder diskuitbreiding |
| `/storage/core` | Hard disk 4 | Core dumps van gecrashte processen | Herhaalde service-crashes laten grote dumps achter |

## Diagnose en herstelcommando's

Log via SSH in op de VCSA, open de bash-shell (`shell`) en inspecteer eerst het schijfgebruik en de status van de vCenter-diensten:

```bash safe
df -h
service-control --status --all
du -xh /storage/log | sort -rh | head -n 15
du -xh /storage/seat | sort -rh | head -n 10
du -xh /storage/archive | sort -rh | head -n 10
```

Ruim bij een volle `/storage/log` alleen oude geroteerde of gecomprimeerde logbestanden op (verwijder nooit actieve `.log`-bestanden van draaiende processen zonder ze te truncaten, en maak eerst een snapshot of VAMI-back-up):

```bash change admin
# Inspecteer en verwijder oude geroteerde SSO- en vpxd-logs ouder dan 14 dagen
find /storage/log/vmware/sso/ -type f -name "*.log.*" -mtime +14 -delete
find /storage/log/vmware/vpxd/ -type f -name "*.gz" -mtime +14 -delete

# Verwijder oude core dumps indien /storage/core vol is
find /storage/core/ -type f -name "core.*" -mtime +7 -delete
```

Als een partitie structureel te klein is (zoals `/storage/seat` of `/storage/log`), vergroot je eerst de bijbehorende VMDK op de onderliggende ESXi-host of via vCenter (zonder snapshots op de VCSA) en laat je de VCSA het LVM-volume en bestandssysteem automatisch uitbreiden:

```bash change admin
/usr/lib/applmgmt/support/scripts/autogrow.sh
```

Herstart daarna eventueel gestopte vCenter-services:

```bash change admin
service-control --start --all
```

## Voorbeeld

Uitvoer van `df -h` en `du -xh` bij een volgelopen `/storage/log`-partitie door opgehoopte SSO-logs:

```text output
Filesystem                                Size  Used Avail Use% Mounted on
/dev/mapper/log_vg-log                    9.8G  9.7G   12M 100% /storage/log
/dev/mapper/db_vg-db                      9.8G  1.4G  7.9G  16% /storage/db
/dev/mapper/seat_vg-seat                   25G   11G   13G  46% /storage/seat
/dev/mapper/archive_vg-archive             50G  4.2G   43G   9% /storage/archive

6.8G    /storage/log/vmware/sso
1.9G    /storage/log/vmware/vpxd
410M    /storage/log/vmware/vsphere-ui
```

## Veelvoorkomende fouten

- **Handmatig bestanden verwijderen in `/storage/archive` of `/storage/db`**: Het direct verwijderen van WAL-bestanden met `rm` in `/storage/archive` kan de PostgreSQL-database onherstelbaar beschadigen. Gebruik bij `/storage/archive` altijd diskuitbreiding (`autogrow.sh`) en herstel de onderliggende back-up- of archiveringsfout.
- **Een lopend logbestand verwijderen zonder service-herstart**: Linux houdt de bestandsdescriptor open tot het proces herstart of logrotatie draait; `df -h` blijft dan 100% tonen ondanks `rm`. Gebruik `truncate -s 0 <bestand>` alleen als noodmaatregel en los daarna de logrotatie op.
- **VMDK vergroten terwijl de VCSA nog een snapshot heeft**: Op een VM met actieve snapshots kun je de VMDK niet vergroten of loop je risico op consolidatiefouten. Verwijder snapshots altijd eerst.
- **Alleen symptomen bestrijden zonder oorzaak**: Een volgelopen `/storage/seat` ontstaat vaak door een defecte ESXi-host of back-up-tool die duizenden events per uur genereert; los de bron op en stel de *Database Retention Policy* in vCenter scherp in.

## Controle achteraf

- Controleer met `df -h` dat alle `/storage/*`-partities ruim onder de 80% gebruik staan.
- Bevestig met `service-control --status --all` dat alle verwachte diensten (waaronder `vmware-vpxd`, `vmware-vpostgres` en `vsphere-ui`) onder `Running` staan.
- Log in op de VAMI (`https://<vcsa-fqdn>:5480`) onder **Monitor > Disks** en controleer dat alle schijfstatussen groen zijn en dat de geplande VAMI-back-up weer slaagt.

---
id: virt-vsphere-esxi-scratch-location-syslog
title: ESXi persistent scratch location op datastore en externe syslog configureren voor SD/USB-boot
category: virtualisatie
subcategory: VMware vSphere
description: Hoe je op ESXi-hosts met SD-kaart of USB-boot een persistente scratch-locatie op gedeelde opslag en externe syslog-forwarding inricht.
kind: procedure
platform: VMware vSphere 8 / ESXi
difficulty: gemiddeld
tech: [VMware vSphere, ESXi, Syslog]
tags: [vmware, vsphere, esxi, scratch, syslog, sd-boot, usb-boot, datastore, logging, troubleshooting]
wp: [B1-K2-W1, P2-K2-W1]
related: [esxi-logbestanden-log-bundle-syslog, virt-vsphere-vcsa-vcenter-disk-full, vsphere-apd-pdl-storage-diagnose]
status: practice
errorcodes: []
source: Broadcom VMware ESXi Installation and Setup Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/esxi-installation-and-setup.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zorgen dat een ESXi-host zijn logbestanden, vm-support bundles en core dumps persistent opslaat op een datastore en doorstuurt naar een centrale syslog-server. Dit voorkomt dat diagnostische gegevens na een herstart verloren gaan op hosts die vanaf SD-kaart, USB-stick of kleine bootmedia starten, en verhelpt de bekende vCenter-waarschuwing *System logs on host are stored on non-persistent storage*.

## Architectuur en kernbegrippen

ESXi gebruikt een `OSDATA`-volume (voorheen een aparte scratch-partitie) voor tijdelijke data, logbestanden en VMware Tools-images. Wanneer ESXi vanaf een SD-kaart of USB-stick draait, plaatst het besturingssysteem `/scratch` standaard in een RAM-disk (`/tmp/scratch`) om snelle slijtage van flashgeheugen te voorkomen. Bij een reboot of PSOD (Purple Screen of Death) verdwijnen alle lokale logs.

| Instelling | Betekenis | Aanbeveling |
| --- | --- | --- |
| `ScratchConfig.ConfiguredScratchLocation` | Geconfigureerd pad voor persistente scratch | Eigen submap per host op VMFS- of NFS-datastore |
| `ScratchConfig.CurrentScratchLocation` | Actueel actief pad (pas gewijzigd na reboot) | Moet overeenkomen met geconfigureerde pad |
| `Syslog.global.logHost` | Externe syslog-bestemming (UDP/TCP/SSL) | `tcp://syslog.lab.local:514` of `ssl://...:1514` |
| `Syslog.global.logDir` | Persistente logmap op datastore | `[] /vmfs/volumes/<ds>/logs/<host>` |
| Firewall ruleset `syslog` | Uitgaande firewallregel op ESXi | Moet op `enabled=true` staan |

## Configuratie en commando's

Controleer eerst de huidige scratch-locatie en syslog-configuratie via SSH op de ESXi-host:

```bash safe
vim-cmd hostsvc/advopt/view ScratchConfig.CurrentScratchLocation
vim-cmd hostsvc/advopt/view ScratchConfig.ConfiguredScratchLocation
esxcli system syslog config get
esxcli network firewall ruleset list --ruleset-id=syslog
```

Maak op een gedeelde VMFS-datastore een unieke map per ESXi-host aan en stel zowel de persistente scratch-locatie als de externe syslog-server in:

```bash change admin
mkdir -p /vmfs/volumes/DS-Shared-01/.locker-esxi01
mkdir -p /vmfs/volumes/DS-Shared-01/logs/esxi01

vim-cmd hostsvc/advopt/update ScratchConfig.ConfiguredScratchLocation string "/vmfs/volumes/DS-Shared-01/.locker-esxi01"

esxcli system syslog config set --loghost='tcp://syslog.lab.local:514'
esxcli system syslog config set --logdir='/vmfs/volumes/DS-Shared-01/logs/esxi01'

esxcli network firewall ruleset set --ruleset-id=syslog --enabled=true
esxcli network firewall ruleset refresh
esxcli system syslog reload
```

Stuur direct een testbericht naar de syslog-server om de verbinding te controleren:

```bash safe
esxcli system syslog mark --message="Syslog configuratietest vanaf esxi01"
```

Zet de ESXi-host daarna in *Maintenance Mode* en herstart de host zodat `ScratchConfig.CurrentScratchLocation` actief wordt.

## Voorbeeld

Uitvoer van `esxcli system syslog config get` na succesvolle configuratie:

```text output
   Default Network Retry Timeout: 180
   Dropped Log File Rotation Size: 100
   Dropped Log File Rotations: 10
   Enforce SSL Certificates: true
   Local Log Output: /vmfs/volumes/DS-Shared-01/logs/esxi01
   Local Log Output Is Configured: true
   Local Log Output Is Persistent: true
   Local Logging Default Rotation Size: 1024
   Local Logging Default Rotations: 8
   Log To Unique Subdirectory: false
   Message Queue Drop Mark: 90
   Remote Host: tcp://syslog.lab.local:514
```

## Veelvoorkomende fouten

- **Dezelfde scratch-map delen tussen meerdere ESXi-hosts**: Meerdere hosts die in exact dezelfde map schrijven veroorzaken lock-conflicten en corrupte logs. Gebruik altijd een unieke submap per hostnaam (zoals `.locker-esxi01`).
- **Vergeten de host te herstarten na het wijzigen van `ConfiguredScratchLocation`**: De instelling wordt pas bij het opstarten overgenomen in `CurrentScratchLocation`; de vCenter-waarschuwing verdwijnt pas na een reboot.
- **ESXi-firewall voor syslog niet openzetten**: Zelfs met een correct ingestelde `loghost` blokkeert ESXi uitgaand syslog-verkeer op poort 514/1514 zolang de `syslog`-ruleset uitstaat.
- **vSAN-datastore gebruiken als scratch-locatie**: Op vSAN-clusters kan een scratch-locatie op de lokale vSAN-datastore voor problemen zorgen tijdens boot of isolatie; gebruik daarvoor lokale NVMe/SSD-bootmedia (`OSDATA`) in plaats van SD/USB.

## Controle achteraf

- Controleer na de reboot met `vim-cmd hostsvc/advopt/view ScratchConfig.CurrentScratchLocation` dat het nieuwe datastore-pad actief is.
- Verifieer in `esxcli system syslog config get` dat `Local Log Output Is Persistent: true` staat.
- Bevestig op de centrale syslog-server dat het testbericht uit `esxcli system syslog mark` binnenkomt.

---
id: virt-vsphere-vm-snapshot-stun-time-beperken
title: VM stun-time tijdens snapshot-consolidatie en back-ups begrijpen en minimaliseren
category: virtualisatie
subcategory: VMware vSphere
description: Technische uitleg over hoe VM stun-time ontstaat bij snapshot-verwijdering en back-ups op VMware vSphere en welke maatregelen pauzes voor kritieke workloads minimaliseren.
kind: troubleshooting
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, PowerCLI]
tags: [vmware, vsphere, snapshot, stun-time, consolidatie, backup, vadp, sesparse, sql, latency]
wp: [P2-K2-W1, P2-K1-W2]
related: [vsphere-snapshots-consolidation-needed-oplossen, vsphere-vm-backup-vadp-cbt-concept, virt-vsphere-vmware-tools-quiesce-vss-fout]
status: practice
errorcodes: []
source: Broadcom VMware vSphere Virtual Machine Administration Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vsphere-virtual-machine-administration.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een virtuele machine kortstondig bevriest (*stun time*) tijdens het aanmaken of consolideren van VMware-snapshots en hoe je deze onderbreking voor I/O-intensieve workloads zoals SQL Server, Exchange of VoIP-servers tot een minimum beperkt.

## Architectuur en kernbegrippen

Tijdens een snapshot-consolidatie (het samenvoegen van delta-VMDK's terug in de basisdisk) blijft de VM draaien terwijl ESXi een extra *helper snapshot* aanmaakt om nieuwe schrijfacties op te vangen. ESXi voegt de oude delta iteratief samen en pauzeert (*stunt*) de VM aan het einde kortstondig om de allerlaatste geschreven blokken en de schijfdescriptor atomair om te schakelen.

Wanneer een VM tijdens die consolidatie extreem veel schrijfacties genereert (hoge *disk churn*) of wanneer de datastore-latency hoog is, groeit de helper-snapshot sneller dan ESXi deze kan verwerken. De uiteindelijke stun-time kan dan oplopen van enkele milliseconden naar tientallen seconden, wat netwerktime-outs, cluster-failovers (WSFC) of databasefouten veroorzaakt.

| Factor | Effect op stun-time | Mitigatie |
| --- | --- | --- |
| Snapshot-leeftijd en grootte | Grotere delta-bestanden verlengen de consolidatiecycli | Maximale leeftijd 24–72 uur; geen snapshots als back-up |
| Hoge write-churn tijdens back-up | Helper-snapshot groeit snel vlak voor de final switch | Back-up buiten piekuren plannen; tempdb/logs scheiden |
| Storage-latency (> 10–20 ms) | Vertraagt het kopiëren van delta-blokken naar de base disk | All-flash opslag, voldoende queue depth, geen overbelaste LUN |
| Memory snapshots | Extra stun-tijd voor het wegschrijven van RAM-state | Bij back-ups altijd *without memory* (alleen quiesce indien nodig) |
| SEsparse (VMFS6) | Efficiëntere space reclamation en minder fragmentatie | Gebruik VMFS6 of vSAN ESA in plaats van verouderde VMFS5 |

## Diagnose en commando's

Inspecteer via PowerCLI welke VM's oude of grote snapshots hebben of nog in de status `ConsolidationNeeded` staan:

```powershell safe
Get-VM | Get-Snapshot |
  Select-Object VM, Name, Created, @{N="SizeGB";E={[math]::Round($_.SizeGB,2)}} |
  Sort-Object Created

Get-VM | Where-Object { $_.ExtensionData.Runtime.ConsolidationNeeded } |
  Select-Object Name, PowerState
```

Controleer op de ESXi-host de historische stun-tijden in het `vmware.log`-bestand van een specifieke VM (let op `Checkpoint_Unstun` in microseconden):

```bash safe
grep -iE "Checkpoint_Unstun|SnapshotVMX|Consolidat" /vmfs/volumes/DS-Prod-01/SQL01/vmware.log | tail -n 20
ls -lh /vmfs/volumes/DS-Prod-01/SQL01/*-sesparse.vmdk
```

Start een achtergebleven consolidatie gecontroleerd buiten piekuren via PowerCLI:

```powershell change admin
(Get-VM -Name "SQL01").ExtensionData.ConsolidateVMDisks_Task()
```

## Voorbeeld

Uitvoer van `grep` op `vmware.log` waarbij een te hoge stun-time van 14,8 seconden zichtbaar wordt tijdens snapshot-verwijdering:

```text output
2026-12-10T02:14:03.112Z In(05) vmx - SnapshotVMX_Consolidate: starting online consolidate for SQL01
2026-12-10T02:18:41.408Z In(05) vmx - Checkpoint_Unstun: vm was stunned for 14823410 us
2026-12-10T02:18:41.519Z In(05) vmx - SnapshotVMX_Consolidate: consolidate completed successfully
```

## Veelvoorkomende fouten

- **Een vastgelopen of trage consolidatie-taak annuleren of de VM hard uitschakelen**: Dit kan de delta-keten beschadigen of ervoor zorgen dat ESXi de volledige consolidatie opnieuw moet beginnen. Volg de voortgang eerst via `vim-cmd vimsvc/task_list` en `esxtop`.
- **Database-schijven met hoge churn meenemen in frequente VM-snapshots**: Voor zeer drukke SQL- of Oracle-databases veroorzaken frequente snapshot-back-ups merkbare haperingen; gebruik daarvoor liever native applicatie-back-ups of storage-array snapshots.
- **Geen alarm instellen op snapshot-leeftijd en -grootte**: Vergeten snapshots van weken oud groeien uit tot honderden gigabytes en leiden onvermijdelijk tot extreme stun-tijden bij verwijdering.
- **Gelijktijdig tientallen VM's op dezelfde datastore back-uppen**: De gecombineerde lees- en schrijfbelasting jaagt de datastore-latency omhoog, waardoor elke individuele snapshot-commit veel langer duurt. Beperk het aantal gelijktijdige back-up-taken per datastore.

## Controle achteraf

- Verifieer met `Get-VM | Get-Snapshot` dat er geen verweesde snapshots meer op de productie-VM's staan.
- Controleer in `vmware.log` na de volgende geplande back-up dat `Checkpoint_Unstun` ruim onder de 1 tot 2 seconden (`< 2000000 us`) blijft.
- Bevestig dat `ConsolidationNeeded` voor alle VM's op `False` staat.

---
id: virt-vsphere-content-library-subscribed
title: Published en Subscribed Content Libraries opzetten tussen meerdere vCenter-locaties
category: virtualisatie
subcategory: VMware vSphere
description: Handleiding voor het centraal beheren en automatisch repliceren van VM-templates, OVF-images en ISO-bestanden tussen vCenter-locaties via Published en Subscribed Content Libraries.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, vCenter, PowerCLI]
tags: [vmware, vsphere, content-library, vcenter, templates, ovf, iso, replicatie, multi-site, powercli]
wp: [B1-K2-W1, P2-K1-W1]
related: [vsphere-templates-content-library, virt-vsphere-vcsa-vcenter-disk-full, virtualisatie-vmware-vcenter-vami-backup-beheer]
status: practice
errorcodes: []
source: Broadcom VMware vSphere Virtual Machine Administration Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vsphere-virtual-machine-administration.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Eén centrale bron van waarheid opzetten voor gestandaardiseerde OS-templates, ISO-bestanden en OVF-appliances door een **Published Content Library** op de hoofdlocatie te koppelen aan één of meer **Subscribed Content Libraries** op nevenvestigingen of DR-locaties.

## Architectuur en kernbegrippen

Een lokale Content Library op vCenter-A kan via HTTPS (`lib.json` op poort 443) worden gepubliceerd. Andere vCenter-instanties abonneren zich op deze URL en synchroniseren zowel metadata als (direct of *on-demand*) de onderliggende bestanden naar hun eigen datastore.

Sinds vSphere 7/8 ondersteunen Content Libraries naast OVF-templates ook **VM Templates** (`VMTX`) inclusief versiebeheer (*Check Out / Check In*). Let op: voor synchronisatie tussen twee losse vCenters via een Subscribed Library worden alleen OVF-templates en ISO/overige bestanden gesynchroniseerd, tenzij beide vCenters deel uitmaken van dezelfde Enhanced Linked Mode (ELM)-omgeving met ondersteuning voor VM-template-synchronisatie.

| Optie | Werking | Beste toepassing |
| --- | --- | --- |
| **Download immediately** | Kopieert direct alle bestanden na elke update op de publisher | Snelle uitrol op DR-locaties met voldoende opslag en WAN-bandbreedte |
| **Download when needed** | Synchroniseert alleen metadata; downloadt pas bij eerste deploy | Nevenvestigingen met beperkte WAN-capaciteit of kleine datastores |
| **Automatic sync** | Controleert periodiek op nieuwe versies bij de publisher | Standaard aanbevolen om image-drift te voorkomen |
| **Authentication (wachtwoord)** | Vereist basisauthenticatie op de gepubliceerde URL | Altijd inschakelen bij publicatie over WAN- of VLAN-grenzen |

## Configuratie en commando's

Bekijk eerst bestaande Content Libraries en items op de bron-vCenter via PowerCLI:

```powershell safe
Get-ContentLibrary | Select-Object Name, LibraryType, IsPublished, PublishUrl
Get-ContentLibraryItem -ContentLibrary "CL-HQ-Prod" | Select-Object Name, ItemType, SizeGB
```

Maak op de hoofdlocatie (`vc-hq`) een gepubliceerde Content Library aan (stel authenticatie en certificaatbeheer in via vSphere Client of koppel de verkregen `PublishUrl` daarna op de doellocatie `vc-dr`):

```powershell change admin
# Op vc-hq: gepubliceerde lokale library aanmaken
New-ContentLibrary -Name "CL-HQ-Prod" `
  -Datastore (Get-Datastore -Name "DS-CL-01") `
  -Published:$true `
  -Description "Centrale OVF-templates en ISO-images"

# Haal de PublishUrl op om te gebruiken op de doellocatie
(Get-ContentLibrary -Name "CL-HQ-Prod").PublishUrl
```

Maak op de tweede vCenter (`vc-dr`) de Subscribed Content Library aan met *on-demand* download en automatische synchronisatie, en rol daarna een VM uit vanuit de library:

```powershell change admin
New-ContentLibrary -Name "CL-DR-Sub" `
  -Datastore (Get-Datastore -Name "DS-DR-01") `
  -SubscriptionUrl "https://vc-hq.lab.local:443/cls/vcsp/lib/7c8b4e10-9a21-4f3b-8e21-51a4c9f10b22/lib.json" `
  -DownloadContentOnDemand:$true `
  -AutomaticSync:$true

New-VM -Name "web-dr-01" `
  -ContentLibraryItem (Get-ContentLibraryItem -ContentLibrary "CL-DR-Sub" -Name "Ubuntu-2404-Base") `
  -VMHost (Get-VMHost -Name "esxi-dr01.lab.local") `
  -Datastore (Get-Datastore -Name "DS-DR-01")
```

## Voorbeeld

Uitvoer van `Get-ContentLibrary` op de DR-vCenter na het koppelen van de Subscribed Content Library:

```text output
Name       LibraryType IsPublished PublishUrl
----       ----------- ----------- ----------
CL-DR-Sub  Subscribed  False       

Name             ItemType SizeGB
----             -------- ------
Ubuntu-2404-Base ovf        2.41
Win2022-Core-OVF ovf       11.85
ESXi-8.0U3-ISO   iso        0.64
```

## Veelvoorkomende fouten

- **TLS-certificaat niet vertrouwd tussen vCenters**: Als `vc-hq` een self-signed of eigen CA-certificaat gebruikt dat niet in de *Trusted Root Store* van `vc-dr` staat, weigert de synchronisatie tenzij je de thumbprint expliciet vertrouwt of de root-CA importeert.
- **Poort 443 geblokkeerd door firewall tussen vCenter-beheer-VLAN's**: Synchronisatie verloopt direct van de `vmware-content-library`-service op de abonnee naar HTTPS-poort 443 op de publisher (en niet via de browser van de beheerder).
- **Verwachten dat een Subscribed Library bewerkbaar is**: Een Subscribed Content Library is strikt read-only. Nieuwe images en updates worden uitsluitend op de Published Library doorgevoerd.
- **Te kleine datastore gekozen voor `Download immediately`**: Meerdere Windows-templates en ISO's vullen een kleine management-datastore snel; gebruik bij beperkte ruimte `DownloadContentOnDemand:$true`.

## Controle achteraf

- Controleer in de vSphere Client onder **Content Libraries > CL-DR-Sub > Summary** dat de status groen is en de laatste synchronisatietijd recent is.
- Verifieer met `Get-ContentLibraryItem -ContentLibrary "CL-DR-Sub"` dat alle verwachte OVF- en ISO-items zichtbaar zijn.
- Test een proefuitrol van een template naar een testhost op de DR-locatie om te bevestigen dat de bestandsdownload en uitrol foutloos werken.

---
id: virt-vsphere-esxcli-storage-core-path-list
title: SAN/iSCSI-paden, dead paths en ALUA-status op ESXi diagnosticeren met esxcli storage core
category: virtualisatie
subcategory: VMware vSphere
description: Praktische naslag en diagnosemethode voor het inspecteren van Fibre Channel- en iSCSI-multipathing, dead paths, SATP/PSP-beleid en ALUA-status op ESXi met esxcli.
kind: command
platform: VMware vSphere 8 / ESXi
difficulty: gevorderd
tech: [VMware vSphere, ESXi, SAN / iSCSI]
tags: [vmware, vsphere, esxi, esxcli, storage, multipathing, alua, round-robin, dead-path, san]
wp: [P2-K2-W1, B1-K2-W2]
related: [vsphere-apd-pdl-storage-diagnose, virt-vsphere-vsan-esa-vs-osa-architectuur, esxi-logbestanden-log-bundle-syslog]
status: practice
errorcodes: []
source: Broadcom VMware vSphere Storage Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vsphere-storage.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel de fysieke en logische padstatus van Fibre Channel-, FCoE- of iSCSI-LUN's op een ESXi-host uitlezen om *dead paths*, asymmetrische ALUA-paden en verkeerd ingestelde Path Selection Plugins (PSP) op te sporen voordat padverlies tot datastore-uitval leidt.

## Architectuur en kernbegrippen

ESXi gebruikt het Pluggable Storage Architecture (PSA)-raamwerk met standaard de Native Multipathing Plugin (`NMP`). Per storage-array kiest NMP een **SATP** (*Storage Array Type Plugin*, bijvoorbeeld `VMW_SATP_ALUA`) voor padgezondheid en failover, en een **PSP** (*Path Selection Plugin*, zoals `VMW_PSP_RR` voor Round Robin) voor loadbalancing over actieve paden.

Bij ALUA-arrays (*Asymmetric Logical Unit Access*) onderscheidt ESXi optimale paden (`active` via de eigenaar-controller) en niet-optimale paden (`active unoptimized` of `standby` via de partner-controller). Round Robin stuurt I/O standaard alleen over de *Active Optimized*-paden en schakelt bij controller-failover automatisch over.

| Status / Plugin | Betekenis | Actie bij afwijking |
| --- | --- | --- |
| `active` (Optimized) | Gezond primair pad met laagste latency | Normale bedrijfstoestand |
| `active unoptimized` / `standby` | Secundair pad via partner-controller | Normaal bij ALUA; controleer of er ook `active` paden zijn |
| `dead` | Pad reageert niet (kabel, SFP, zoning of target-fout) | Controleer switchpoort, HBA/iSCSI-sessie en controller |
| `VMW_PSP_RR` | Round Robin loadbalancing over actieve paden | Aanbevolen voor meeste moderne SAN/iSCSI-arrays |
| `iops=1` (RR-optie) | Wisselt na elke I/O van pad i.p.v. standaard 1000 | Vaak aanbevolen door storage-leveranciers voor betere doorvoer |

## Diagnose- en beheercommando's

Inspecteer alle paden, de NMP-configuratie van een specifieke LUN (`naa.*`) en de fouttellers per device zonder iets te wijzigen:

```bash safe
esxcli storage core path list -d naa.60002ac0000000000000001a00012345
esxcli storage nmp device list -d naa.60002ac0000000000000001a00012345
esxcli storage core device stats get -d naa.60002ac0000000000000001a00012345
```

Filter snel op alle paden die niet op `active` staan (handig op hosts met tientallen LUN's):

```bash safe
esxcli storage core path list | grep -E "Runtime Name:|Device:|State:" | grep -B 2 "State: dead"
```

Zet na het verhelpen van een kabel- of zoningprobleem een rescan in gang en pas desgewenst de PSP aan naar Round Robin met `iops=1` volgens leveranciersadvies:

```bash change admin
esxcli storage core adapter rescan --all
esxcli storage nmp device set -d naa.60002ac0000000000000001a00012345 --psp VMW_PSP_RR
esxcli storage nmp psp roundrobin deviceconfig set -d naa.60002ac0000000000000001a00012345 --iops=1 --type=iops
```

## Voorbeeld

Uitvoer van `esxcli storage nmp device list` op een LUN met twee actieve en twee standby ALUA-paden:

```text output
naa.60002ac0000000000000001a00012345
   Device Display Name: 3PARdata Fibre Channel Disk (naa.60002ac0000000000000001a00012345)
   Storage Array Type: VMW_SATP_ALUA
   Storage Array Type Device Config: {implicit_support=on; explicit_support=off; explicit_allow=on; alua_followover=on; action_OnRetryErrors=on; {TPG_id=0,TPG_state=AO}{TPG_id=1,TPG_state=ANO}}
   Path Selection Policy: VMW_PSP_RR
   Path Selection Policy Device Config: {policy=iops,iops=1,bytes=10485760,useANO=0; lastPathIndex=1: NumIOsPending=0,numBytesPending=0}
   Working Paths: vmhba1:C0:T0:L10, vmhba2:C0:T0:L10
```

## Veelvoorkomende fouten

- **LUN verwijderen aan de SAN-kant zonder eerst op ESXi te unmounten en detachen**: ESXi blijft dan proberen met de verdwenen LUN te communiceren, wat leidt tot een *All Paths Down* (APD)-toestand en trage host-reboots.
- **PSP handmatig per LUN wijzigen in plaats van via een SATP-claimrule**: Losse wijzigingen gelden niet automatisch voor nieuw aangeboden LUN's; configureer voor structureel gebruik een `esxcli storage nmp satp rule add`-regel.
- **Standaard `VMW_PSP_FIXED` laten staan op een Active/Active ALUA-array**: Al het verkeer loopt dan over slechts één HBA-poort, waardoor de helft van de beschikbare SAN-bandbreedte onbenut blijft.
- **`vmkernel.log` niet raadplegen naast `path list`**: Een pad kan afwisselend `active` en `dead` klapperen (path thrashing); in `/var/log/vmkernel.log` zie je exacte SCSI sense-codes (`H:0x2`, `D:0x28`, `P:0x0`).

## Controle achteraf

- Controleer met `esxcli storage core path list -d <naa>` dat alle verwachte paden op `active` (of `standby` voor secundaire ALUA-paden) staan en er 0 `dead` paden over zijn.
- Verifieer met `esxcli storage core device stats get -d <naa>` dat `Failed Commands` en `Aborted Commands` niet verder oplopen.
- Bevestig in `esxtop` (toets `u` voor devices of `d` voor adapters) dat de latency (`DAVG/cmd`) stabiel en laag is.

---
id: virt-vsphere-vmware-tools-quiesce-vss-fout
title: Mislukte application-aware back-ups door VMware Tools VSS-quiescing in Windows-gasten oplossen
category: virtualisatie
subcategory: VMware vSphere
description: Troubleshooting-gids voor het oplossen van mislukte quiesced snapshots en application-aware back-ups veroorzaakt door Windows VSS-writers en de VMware Tools VSS-provider.
kind: troubleshooting
platform: VMware vSphere 8 / Windows Server
difficulty: gemiddeld
tech: [VMware vSphere, VMware Tools, Windows Server]
tags: [vmware, vsphere, vmware-tools, vss, quiescing, backup, snapshot, windows-server, troubleshooting, vadp]
wp: [P2-K2-W1, B1-K2-W2]
related: [vsphere-vm-backup-vadp-cbt-concept, virt-vsphere-vm-snapshot-stun-time-beperken, vsphere-snapshots-consolidation-needed-oplossen]
status: practice
errorcodes: []
source: Broadcom VMware Tools Administration Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/tools/12-4-0/vmware-tools-administration.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Oorzaken achterhalen en verhelpen wanneer een VMware-back-up (zoals Veeam, Commvault of Rubrik) of een handmatige quiesced snapshot faalt met foutmeldingen zoals *Cannot create a quiesced snapshot because the create snapshot operation exceeded the time limit* of *An error occurred while saving the snapshot: Failed to quiesce the virtual machine*.

## Architectuur en kernbegrippen

Bij een quiesced snapshot stuurt ESXi een verzoek via VMware Tools (`VMTools`) naar de Windows-gast. De **VMware Snapshot Provider** (`vmvss`) roept vervolgens de Windows **Volume Shadow Copy Service (VSS)** aan, die alle geregistreerde applicatie-writers (zoals `SqlServerWriter`, `NTDS` voor Active Directory en `System Writer`) instrueert om in-memory buffers naar schijf weg te schrijven en I/O enkele seconden te bevriezen.

Als een VSS-writer in een foutstatus staat, er te weinig schijfruimte is voor shadow storage, of twee back-up-agenten tegelijk een VSS-provider aanspreken, mislukt het bevriezen en breekt vSphere de quiesced snapshot af.

| Component | Rol in het quiescing-proces | Veelvoorkomend knelpunt |
| --- | --- | --- |
| `VMTools` (`vmtoolsd.exe`) | Ontvangt quiesce-commando van ESXi | Verouderde versie of gestopte service |
| `VMware Snapshot Provider` (`vmvss`) | Koppelt VMware Tools aan Windows VSS | Conflict met back-up-agent of corrupte registratie |
| Windows `VSS`-service | Coördineert alle writers en shadow copies | Writer blijft hangen in `Failed` of `Waiting for completion` |
| `vssadmin` Shadow Storage | Slaat copy-on-write diff-area op tijdens freeze | Volume bijna vol (< 10% vrij) of maximumlimiet bereikt |
| `tools.conf` (`[vmbackup]`) | Bepaalt crash-consistent vs. app-consistent gedrag | Noodoplossing om app-quiescing selectief uit te schakelen |

## Diagnose en herstelcommando's

Controleer binnen de Windows-VM via PowerShell (als Administrator) de status van de VSS-writers, providers, services en recente VSS-fouten in het Application-eventlog:

```powershell safe
Get-Service -Name "VSS", "VMTools", "SWPRV"
vssadmin list writers
vssadmin list providers
vssadmin list shadowstorage
Get-WinEvent -FilterHashtable @{LogName='Application'; ProviderName='VSS'; StartTime=(Get-Date).AddHours(-24)} -MaxEvents 10 |
  Format-Table TimeCreated, Id, LevelDisplayName, Message -Wrap
```

Herstart bij vastgelopen writers de betrokken diensten (let op: bij `SqlServerWriter` of `NTDS` herstart je zo nodig alleen de specifieke writer-service in een onderhoudsvenster) en verruim eventueel de shadow storage op een volle schijf:

```powershell change admin
Restart-Service -Name "VSS", "SWPRV", "VMTools" -Force
vssadmin resize shadowstorage /for=C: /on=C: /maxsize=15%
```

Als een back-upproduct zelf al application-aware processing uitvoert via een eigen guest-agent (waardoor VMware Tools VSS dubbel draait), kun je VMware Tools application-level quiescing uitschakelen in `C:\ProgramData\VMware\VMware Tools\tools.conf` en daarna `VMTools` herstarten:

```ini
[vmbackup]
vss.disableAppQuiescing = true
```

## Voorbeeld

Uitvoer van `vssadmin list writers` met een defecte writer die de quiesced snapshot blokkeert:

```text output
Writer name: 'SqlServerWriter'
   Writer Id: {a65faa63-5ea8-4ebc-9dbd-a0c4db26912a}
   Writer Instance Id: {41b2c901-8d2e-4f10-a551-9b30c1a04412}
   State: [8] Failed
   Last error: Retryable error

Writer name: 'System Writer'
   Writer Id: {e8132975-6f93-4464-a53e-1050253ae220}
   Writer Instance Id: {90f4412a-1c3b-4920-b811-7e01f2349a80}
   State: [1] Stable
   Last error: No error
```

## Veelvoorkomende fouten

- **Zowel VMware Tools quiescing als native guest-agent VSS tegelijk actief laten**: Dubbele VSS-aanroepen binnen enkele seconden veroorzaken race conditions en `VSS Event ID 12289` of `8193`.
- **Vergeten dat de 100 MB–500 MB System Reserved- of EFI-partitie vol kan zitten**: Zelfs als `C:` genoeg ruimte heeft, kan een volle recovery-partitie een VSS-fout op `System Writer` veroorzaken.
- **VMware Tools upgraden zonder de VSS-component mee te installeren**: Bij een *Custom*-installatie van VMware Tools wordt de `Volume Shadow Copy Services Support`-module soms uitgeschakeld, waardoor alleen crash-consistente snapshots mogelijk blijven.
- **Te trage storage tijdens de 10-seconden VSS-freeze**: Windows breekt een VSS-freeze automatisch af als de freeze langer dan 10 seconden duurt; hoge datastore-latency veroorzaakt dan steeds weer *timed out*-fouten.

## Controle achteraf

- Verifieer met `vssadmin list writers` dat **alle** writers op `State: [1] Stable` en `Last error: No error` staan.
- Maak een handmatige quiesced test-snapshot in vCenter (vink *Quiesce guest file system* aan, *Snapshot the virtual machine's memory* uit) en verwijder deze direct weer.
- Controleer in het Application-eventlog dat er geen nieuwe `VSS`- of `vmvss`-foutmeldingen zijn gelogd tijdens de test-snapshot.

---
id: virt-vsphere-vsan-esa-vs-osa-architectuur
title: VMware vSAN Express Storage Architecture (ESA) versus Original Storage Architecture (OSA)
category: virtualisatie
subcategory: VMware vSphere
description: Architectuurvergelijking tussen VMware vSAN 8 Express Storage Architecture (ESA) en Original Storage Architecture (OSA) inclusief schijflayout, RAID-5/6 en hardware-eisen.
kind: concept
platform: VMware vSphere 8 / vSAN
difficulty: gevorderd
tech: [VMware vSphere, vSAN, ESXi]
tags: [vmware, vsphere, vsan, esa, osa, hci, nvme, raid5, opslagbeleid, architectuur]
wp: [B1-K2-W1, P2-K1-W1]
related: [vsan-concept-opslagbeleid, virt-vsphere-esxcli-storage-core-path-list, vsphere-apd-pdl-storage-diagnose]
status: practice
errorcodes: []
source: Broadcom VMware vSAN Planning and Deployment Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsan/vsan/8-0/vsan-planning.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De fundamentele architectuurverschillen tussen **vSAN Express Storage Architecture (ESA)** en **vSAN Original Storage Architecture (OSA)** begrijpen om bij nieuwbouw of hardware-vervanging de juiste keuze te maken voor prestaties, opslagefficiëntie en hardwarecompatibiliteit.

## Architectuur en kernbegrippen

In **vSAN OSA** (het oorspronkelijke ontwerp sinds vSAN 5.5) worden schijven per host ingedeeld in *Disk Groups* met een tweedelige structuur: één snelle **Cache-tier** schijf (SSD/NVMe) en één tot zeven **Capacity-tier** schijven (SSD of HDD). Alle schrijfacties landen eerst in de cache-tier en worden later naar de capacity-tier doorgeschreven (*destaging*).

**vSAN ESA** (geïntroduceerd in vSphere/vSAN 8) vervangt deze tweedeling door een **single-tier Storage Pool** op basis van uitsluitend gecertificeerde TLC NVMe-schijven. Elke NVMe-schijf draagt zowel capaciteit als prestaties bij. Dankzij het nieuwe *Log-Structured File System (LFS)* voert ESA compressie, encryptie en checksums bovenaan de I/O-stack uit (nog vóór netwerkreplicatie), waardoor netwerkverkeer afneemt en RAID-5/6 vrijwel dezelfde prestaties haalt als RAID-1.

| Kenmerk | vSAN OSA | vSAN ESA |
| --- | --- | --- |
| Schijfarchitectuur | Two-tier Disk Groups (Cache + Capacity) | Single-tier Storage Pool (alle schijven gelijk) |
| Ondersteunde media | SAS/SATA HDD, SAS/SATA SSD, NVMe | Uitsluitend gecertificeerde NVMe TLC-schijven |
| Fault domain bij schijfuitval | Uitval cache-disk schakelt hele Disk Group uit | Uitval treft alleen die ene individuele NVMe-schijf |
| RAID-5 (FTT=1) | Vereist 4 hosts (3+1); merkbare write-penalty | Vereist 3 hosts (2+1) of 6+ hosts (4+1); hoge snelheid |
| Compressie & encryptie | Onderaan stack (per host/disk group opnieuw) | Bovenaan stack (één keer, vóór netwerkreplicatie) |
| Snapshots | `vsanSparse` (prestatieverlies bij lange ketens) | Native ESA-snapshots (hoge prestaties, snelle consolidatie) |
| Netwerkvereiste | Minimaal 10 GbE (all-flash) | Minimaal 25 GbE (10 GbE alleen op kleine ReadyNodes) |

## Status en architectuur controleren

Op een ESXi-host controleer je via `esxcli` direct of het cluster op OSA (`storage list`) of ESA (`storagepool list`) draait en wat de clustergezondheid is:

```bash safe
esxcli vsan cluster get
esxcli vsan health cluster list
```

Gebruik op een **vSAN ESA**-host `storagepool list` om de single-tier NVMe-pool uit te lezen, en op een **vSAN OSA**-host `storage list` voor de disk groups:

```bash safe
# Voor vSAN ESA (single-tier Storage Pool)
esxcli vsan storagepool list

# Voor vSAN OSA (two-tier Disk Groups)
esxcli vsan storage list
```

## Voorbeeld

Uitvoer van `esxcli vsan storagepool list` op een vSAN 8 ESA-node met twee NVMe-schijven in de pool:

```text output
Device: t10.NVMe____KIOXIA_CM7_R______________________________0001
   Display Name: t10.NVMe____KIOXIA_CM7_R______________________________0001
   Is All Flash: true
   Disk Type: storagePool
   vSAN UUID: 52a89c14-3b20-771e-9a44-10c2e8f19901
   Disk Health: Healthy
   Capacity: 3840755982336 bytes

Device: t10.NVMe____KIOXIA_CM7_R______________________________0002
   Display Name: t10.NVMe____KIOXIA_CM7_R______________________________0002
   Is All Flash: true
   Disk Type: storagePool
   vSAN UUID: 52a89c14-3b20-771e-9a44-10c2e8f19902
   Disk Health: Healthy
   Capacity: 3840755982336 bytes
```

## Veelvoorkomende fouten

- **Proberen een bestaand OSA-cluster in-place te upgraden naar ESA**: Een directe conversie op dezelfde schijven bestaat niet. Migreren van OSA naar ESA vereist een nieuw ESA-cluster (of schone herinrichting) met vMotion/Storage vMotion.
- **Niet-gecertificeerde NVMe-schijven of controllers gebruiken voor ESA**: ESA stelt strikte HCL-eisen (vSAN ESA ReadyNodes). Niet-ondersteunde schijven of RAID-controllers in RAID-mode worden geweigerd of geven aanhoudende Skyline Health-fouten.
- **ESA uitrollen op 10 GbE voor zware workloads**: Door de hoge doorvoer van NVMe en het ontbreken van cache-bottlenecks raakt 10 GbE snel verzadigd bij rebuilds; ontwerp nieuwe ESA-clusters standaard met 25 GbE of hoger.
- **Vergeten dat ESA standaard compressie per opslagbeleid regelt**: Waar OSA compressie/deduplicatie op clusterniveau instelt, activeer of schakel je compressie in ESA fijnmazig uit per VM Storage Policy.

## Controle achteraf

- Controleer in vCenter onder **Cluster > Monitor > vSAN > Skyline Health** dat alle hardware-, netwerk- en opslagcontroles groen zijn.
- Verifieer met `esxcli vsan storagepool list` (ESA) of `esxcli vsan storage list` (OSA) dat alle fysieke schijven op `Healthy` staan.
- Controleer onder **Policies and Profiles > VM Storage Policies** dat VM's het gewenste FTT- en RAID-beleid (zoals `RAID-5` bij ESA) als *Compliant* rapporteren.

---
id: virt-vsphere-cpu-hot-add-memory-hot-add-numa
title: Risico's van vCPU Hot-Add voor vNUMA en wanneer je Hot-Add wel of niet aanzet
category: virtualisatie
subcategory: VMware vSphere
description: Uitleg over waarom vCPU Hot-Add virtuele NUMA-topologie (vNUMA) uitschakelt op VMware vSphere, wat de prestatie-impact is en hoe je Hot-Add veilig beheert.
kind: concept
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, PowerCLI]
tags: [vmware, vsphere, vnuma, numa, cpu-hot-add, memory-hot-add, performance, esxtop, powercli, optimalisatie]
wp: [P2-K1-W1, P2-K2-W1]
related: [virtualisatie-numa-cpu-ready-overcommit-uitleg, virt-vsphere-vm-snapshot-stun-time-beperken, virt-vsphere-vsan-esa-vs-osa-architectuur]
status: practice
errorcodes: []
source: Broadcom VMware vSphere Resource Management Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vsphere-resource-management.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe **vCPU Hot-Add** en **Memory Hot-Add** de virtuele NUMA-topologie (*vNUMA*) van een VM beïnvloeden op ESXi, zodat je voorkomt dat grote database- of applicatieservers ongemerkt prestatieverlies lijden door trage remote-geheugentoegang.

## Architectuur en kernbegrippen

Moderne dual-socket ESXi-hosts hebben meerdere fysieke NUMA-nodes: elke CPU-socket heeft direct gekoppeld lokaal RAM-geheugen. Toegang tot lokaal RAM is snel; toegang tot RAM op de andere socket (*remote memory* via Intel UPI of AMD Infinity Fabric) heeft hogere latency en lagere bandbreedte. Voor grote VM's (standaard vanaf meer dan 8 vCPU's of meer RAM dan één fysieke NUMA-node) presenteert ESXi daarom een **vNUMA-topologie** aan het gast-OS, zodat Windows, Linux en SQL Server geheugen lokaal bij de juiste CPU-cores kunnen plaatsen.

Zodra je **vCPU Hot-Add** inschakelt op een VM, schakelt ESXi vNUMA standaard uit (de gast ziet één grote platte UMA-node). Het gast-OS weet daardoor niet meer welke vCPU's bij welk geheugen horen, waardoor de ESXi-scheduler threads en geheugen vaker over fysieke NUMA-grenzen verspreidt. Ook bij **Memory Hot-Add** kan extra toegevoegd geheugen op een andere fysieke NUMA-node terechtkomen zonder dat de gast de nieuwe topologie opnieuw balanceert.

| Scenario | vCPU Hot-Add | Memory Hot-Add | Advies |
| --- | --- | --- | --- |
| Kleine VM (past binnen 1 fysieke NUMA-node) | Lage impact | Lage impact | Mag aan indien flexibiliteit gewenst is |
| Grote VM (> 1 fysieke NUMA-node, bijv. 24 vCPU / 128 GB) | Schakelt vNUMA uit | Kan remote RAM veroorzaken | **Uitschakelen**; schaal tijdens onderhoudsvenster |
| Database / ERP / SAP / SQL Server | Hoog prestatierisico | Onvoorspelbare latency | Altijd **uit**; laat ESXi vNUMA automatisch optimaliseren |
| Template-standaard | Vaak onbewust aangevinkt | Vaak onbewust aangevinkt | Standaard **uit** in VM-templates |

## Inspectie en aanpassing via PowerCLI en ESXi

Inventariseer via PowerCLI direct op welke VM's CPU Hot-Add of Memory Hot-Add actief is, gesorteerd op de grootste VM's:

```powershell safe
Get-VM | Select-Object Name, NumCpu, MemoryGB, PowerState,
  @{N="CpuHotAdd";E={$_.ExtensionData.Config.CpuHotAddEnabled}},
  @{N="MemHotAdd";E={$_.ExtensionData.Config.MemoryHotAddEnabled}} |
  Where-Object { $_.CpuHotAdd -or $_.MemHotAdd } |
  Sort-Object NumCpu -Descending
```

Controleer op de ESXi-host in `vmware.log` of vNUMA actief is voor een specifieke VM:

```bash safe
grep -i "vnuma\|numa" /vmfs/volumes/DS-Prod-01/SQL-PROD-01/vmware.log | head -n 20
```

Schakel CPU Hot-Add en Memory Hot-Add uit op een uitgeschakelde VM via PowerCLI (de VM moet `PoweredOff` zijn om deze eigenschappen te wijzigen):

```powershell change admin
$vm = Get-VM -Name "SQL-PROD-01"
$spec = New-Object VMware.Vim.VirtualMachineConfigSpec
$spec.CpuHotAddEnabled = $false
$spec.MemoryHotAddEnabled = $false
$vm.ExtensionData.ReconfigVM($spec)
```

## Voorbeeld

Uitvoer van PowerCLI waarbij twee grote productie-VM's met ingeschakelde Hot-Add naar voren komen:

```text output
Name         NumCpu MemoryGB PowerState CpuHotAdd MemHotAdd
----         ------ -------- ---------- --------- ---------
SQL-PROD-01      24      128 PoweredOn       True      True
SAP-APP-02       16       64 PoweredOn       True     False
WEB-FE-04         4        8 PoweredOn       True      True
```

## Veelvoorkomende fouten

- **Hot-Add standaard aanzetten in de basis-template**: Elke nieuw uitgerolde grote database-VM erft dan ongemerkt de uitgeschakelde vNUMA-instelling.
- **Alleen naar CPU-gebruik kijken en NUMA-locality vergeten**: Een SQL-server kan op 40% CPU al traag aanvoelen als de *NUMA Local Memory* (`N%L` in `esxtop`) door ontbrekende vNUMA onder de 70% zakt.
- **Verwachten dat je Hot-Add online kunt uitschakelen**: Zowel het in- als uitschakelen van CPU/Memory Hot-Add vereist dat de VM volledig is uitgeschakeld (`PoweredOff`).
- **vCPU's toevoegen zonder op fysieke socket-grenzen te letten**: Zelfs met Hot-Add uit is het belangrijk om een VM met bijv. 16 vCPU's niet onnodig over twee fysieke sockets te spreiden als één fysieke socket 24 of 32 cores heeft.

## Controle achteraf

- Verifieer met het PowerCLI-overzicht dat `CpuHotAdd` en `MemHotAdd` op `False` staan voor alle grote of latency-gevoelige VM's.
- Start de VM en controleer in `vmware.log` dat ESXi meerdere vNUMA-nodes aanmaakt voor VM's die groter zijn dan één fysieke NUMA-node.
- Open `esxtop` op de ESXi-host (toets `m`, daarna `f` en `g` voor NUMA-statistieken) en controleer dat `N%L` (percentage lokaal geheugen) dicht bij `100%` ligt.
