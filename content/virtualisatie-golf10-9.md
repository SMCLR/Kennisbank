---
id: virt-pve-linux-bond-lacp-vlan-aware
title: Linux Bond (802.3ad LACP) en VLAN-aware bridge (vmbr0) configureren in Proxmox VE
category: virtualisatie
subcategory: Proxmox VE
description: Configureer een redundante 802.3ad LACP Linux Bond onder een VLAN-aware vmbr0-bridge in Proxmox VE zonder netwerkonderbreking.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, Linux, Networking]
tags: [proxmox, lacp, 802-3ad, linux-bond, vmbr0, vlan-aware, ifupdown2, netwerk]
wp: [B1-K2-W1, P2-K1-W1]
related: [proxmox-storage-netwerk-cluster, virtualisatie-proxmox-sdn-vlan-vxlan-zones-concept, virt-pve-open-vswitch-ovs-configureren]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/pve-admin-guide.html#sysadmin_network_configuration | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een fysieke Proxmox VE-host via twee of meer netwerkpoorten redundant aansluiten op een switch met 802.3ad LACP, en daarboven een enkele VLAN-aware bridge (`vmbr0`) inrichten. Zo combineer je link-redundantie, hogere doorvoer voor meerdere VM-stromen en ondersteuning voor VLAN-tagging direct op virtuele netwerkkaarten zonder per VLAN een aparte bridge te hoeven aanmaken.

## Architectuur en kernbegrippen

Proxmox VE gebruikt standaard `ifupdown2` en `/etc/network/interfaces` voor netwerkbeheer. Een **Linux Bond** in modus `802.3ad` onderhandelt via LACP (*Link Aggregation Control Protocol*) met de aangesloten switch-poorten (die in dezelfde Port-Channel/LAG staan). De bond fungeert vervolgens als enige uplink-poort van de Linux-bridge `vmbr0`.

Door `bridge-vlan-aware yes` op `vmbr0` in te schakelen, verwerkt de Linux-kernel 802.1Q VLAN-tags rechtstreeks op de bridge. Het beheer-IP van de Proxmox-node plaats je op een aparte VLAN-subinterface (bijvoorbeeld `vmbr0.10`), terwijl VM's hun eigen VLAN-tag meekrijgen via de VM-hardwareconfiguratie.

| Parameter | Waarde / Voorbeeld | Functie binnen de configuratie |
| --- | --- | --- |
| `bond-mode` | `802.3ad` | Activeert dynamische LACP-aggregatie met de switch |
| `bond-xmit-hash-policy` | `layer2+3` of `layer3+4` | Bepaalt hoe verkeersstromen over fysieke links worden verdeeld |
| `bond-miimon` | `100` | Controleert elke 100 ms de fysieke linkstatus van de slave-poorten |
| `bridge-vlan-aware` | `yes` | Laat één bridge meerdere 802.1Q VLAN's tegelijk doorgeven |
| `bridge-vids` | `2-4094` | Toegestane VLAN-ID's op de bridge-poorten |
| `vmbr0.10` | `vlan-raw-device` via puntnotatie | Geeft de Proxmox-host een beheer-IP in VLAN 10 |

## Configuratie en commando's

Controleer eerst de actuele interface-namen en of `ifupdown2` aanwezig is:

```bash safe
ip -br link show
dpkg -l ifupdown2
```

Maak een back-up van het huidige netwerkbestand en pas `/etc/network/interfaces` aan (of gebruik de webinterface onder **Node > System > Network**). Onderstaande configuratie bundelt `eno1` en `eno2` in `bond0`, koppelt die aan `vmbr0` en plaatst het beheer-IP in VLAN 10:

```ini
auto lo
iface lo inet loopback

iface eno1 inet manual
iface eno2 inet manual

auto bond0
iface bond0 inet manual
    bond-slaves eno1 eno2
    bond-miimon 100
    bond-mode 802.3ad
    bond-xmit-hash-policy layer2+3

auto vmbr0
iface vmbr0 inet manual
    bridge-ports bond0
    bridge-stp off
    bridge-fd 0
    bridge-vlan-aware yes
    bridge-vids 2-4094

auto vmbr0.10
iface vmbr0.10 inet static
    address 10.10.10.11/24
    gateway 10.10.10.1
```

Pas de configuratie toe zonder de hele server te herstarten (zorg dat de switch-LAG al op LACP staat of werk via IPMI/iLO/iDRAC):

```bash change admin
cp /etc/network/interfaces /etc/network/interfaces.bak
ifreload -a
```

## Voorbeeld

Uitvoer van `cat /proc/net/bonding/bond0` wanneer beide LACP-links actief en gesynchroniseerd zijn met de switch:

```text output
Ethernet Channel Bonding Driver: v6.8.12-pve

Bonding Mode: IEEE 802.3ad Dynamic link aggregation
Transmit Hash Policy: layer2+3 (2)
MII Status: up
MII Polling Interval (ms): 100
802.3ad info
LACP active: on
LACP rate: slow
Aggregator selection policy (ad_select): stable
System priority: 65535
Active Aggregator Info:
        Aggregator ID: 1
        Number of ports: 2
        Actor Key: 17
        Partner Key: 17
        Partner Mac Address: 00:1c:73:4a:90:12

Slave Interface: eno1
MII Status: up
Speed: 10000 Mbps
Duplex: full
Aggregator ID: 1

Slave Interface: eno2
MII Status: up
Speed: 10000 Mbps
Duplex: full
Aggregator ID: 1
```

## Veelvoorkomende fouten

- **Switch staat op statische LAG in plaats van LACP**: `bond0` valt terug of blijft op `Number of ports: 1` staan met `Partner Mac Address: 00:00:00:00:00:00`. Zet de switch-poorten op actieve LACP (`mode active`).
- **Beheer-IP direct op `vmbr0` laten staan bij getagde trunk**: Als VLAN 10 getagd binnenkomt, is de host onbereikbaar via `vmbr0`. Gebruik `vmbr0.10` voor getagd beheerverkeer of configureer het native/untagged VLAN correct op de switch.
- **Verkeerde `bond-xmit-hash-policy` bij L2-verkeer**: Met `layer2` gaat verkeer naar dezelfde default gateway altijd over één fysieke kabel. Gebruik `layer2+3` of `layer3+4` voor betere spreiding over beide links.
- **Netwerkwijziging zonder console-toegang testen**: Een fout in `/etc/network/interfaces` sluit je direct buiten SSH en de webinterface. Gebruik altijd out-of-band beheer (iDRAC/iLO/IPMI) bij wijzigingen aan de management-uplink.

## Controle achteraf

- Controleer met `cat /proc/net/bonding/bond0` dat `Number of ports: 2` actief is en beide slaves dezelfde `Aggregator ID` en niet-nul `Partner Mac Address` hebben.
- Controleer met `bridge vlan show` dat `bond0` en `vmbr0` de verwachte VLAN-ID's doorgeven.
- Test failover door één fysieke kabel los te koppelen (of één switchpoort op `shutdown` te zetten) en verifieer met `ping` dat maximaal enkele pakketten verloren gaan.

---
id: virt-pve-open-vswitch-ovs-configureren
title: Open vSwitch (OVS) op Proxmox VE inrichten met interne poorten, bonds en RSTP
category: virtualisatie
subcategory: Proxmox VE
description: Installeer en configureer Open vSwitch op Proxmox VE met OVSBridge, OVSBond, OVSIntPort en RSTP voor geavanceerde netwerksegmentatie.
kind: procedure
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, Open vSwitch, Linux]
tags: [proxmox, ovs, open-vswitch, ovs-bridge, ovs-bond, ovsintport, rstp, netwerk]
wp: [B1-K2-W1, P2-K1-W1]
related: [proxmox-storage-netwerk-cluster, virt-pve-linux-bond-lacp-vlan-aware, virtualisatie-proxmox-sdn-vlan-vxlan-zones-concept]
status: practice
errorcodes: []
source: Proxmox VE Wiki - Open vSwitch | https://pve.proxmox.com/wiki/Open_vSwitch | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Open vSwitch (OVS) inzetten als alternatief voor de standaard Linux-bridge op Proxmox VE wanneer je geavanceerde functies nodig hebt zoals `balance-slb` (load-balancing zonder switch-LACP), RSTP (*Rapid Spanning Tree Protocol*), geïntegreerde VLAN-interne poorten (`OVSIntPort`), poort-mirroring (SPAN/RSPAN) of fine-grained QoS.

## Architectuur en kernbegrippen

In plaats van aparte kernel-modules voor bonding, bridging en VLAN's beheert de daemon `ovs-vswitchd` één virtuele multilayer-switch. Proxmox VE integreert OVS rechtstreeks in `/etc/network/interfaces` via specifieke `ovs_type`-richtlijnen. Mix binnen één bridge nooit standaard Linux-bonds met een `OVSBridge`; gebruik altijd bijbehorende OVS-objecten.

| OVS-object | `ovs_type` | Functie |
| --- | --- | --- |
| OVS Bridge | `OVSBridge` | Virtuele switch die uplinks, interne poorten en VM-NIC's verbindt |
| OVS Bond | `OVSBond` | Bundelt fysieke NIC's (`active-backup`, `balance-slb` of `balance-tcp` + LACP) |
| OVS IntPort | `OVSIntPort` | Virtuele L3-interface voor host-verkeer (beheer, Corosync, Ceph) met eigen VLAN-tag |
| `ovs_extra` | Extra OVSDB-commando | Stelt parameters in zoals RSTP (`rstp_enable=true`) of QoS-profielen |

## Configuratie en commando's

Installeer eerst het Open vSwitch-pakket op alle betrokken Proxmox-nodes:

```bash change admin
apt update
apt install -y openvswitch-switch
systemctl enable --now openvswitch-switch
```

Configureer vervolgens `/etc/network/interfaces` met een `OVSBridge` (`vmbr0`), een LACP-`OVSBond` (`bond0`), twee interne poorten (`vlan10` voor beheer en `vlan20` voor opslag/migratie) en RSTP:

```ini
auto lo
iface lo inet loopback

allow-vmbr0 bond0
iface bond0 inet manual
    ovs_bridge vmbr0
    ovs_type OVSBond
    ovs_bonds eno1 eno2
    ovs_options bond_mode=balance-tcp lacp=active other_config:lacp-time=fast

allow-vmbr0 vlan10
iface vlan10 inet static
    ovs_type OVSIntPort
    ovs_bridge vmbr0
    ovs_options tag=10
    address 10.10.10.11/24
    gateway 10.10.10.1

allow-vmbr0 vlan20
iface vlan20 inet static
    ovs_type OVSIntPort
    ovs_bridge vmbr0
    ovs_options tag=20
    address 10.10.20.11/24
    mtu 9000

auto vmbr0
iface vmbr0 inet manual
    ovs_type OVSBridge
    ovs_ports bond0 vlan10 vlan20
    ovs_extra set bridge ${IFACE} rstp_enable=true
```

Laad de netwerkconfiguratie in en inspecteer de OVS-topologie:

```bash change admin
ifreload -a
```

```bash safe
ovs-vsctl show
ovs-appctl bond/show bond0
ovs-appctl rstp/show vmbr0
```

## Voorbeeld

Uitvoer van `ovs-vsctl show` op een node met één OVS-bridge, een dual-10GbE bond en twee interne VLAN-poorten:

```text output
9c4f21a0-7d1e-4b3b-9e6c-112233445566
    Bridge vmbr0
        Port bond0
            Interface eno1
            Interface eno2
        Port vlan10
            tag: 10
            Interface vlan10
                type: internal
        Port vlan20
            tag: 20
            Interface vlan20
                type: internal
        Port vmbr0
            Interface vmbr0
                type: internal
    ovs_version: "3.1.0"
```

## Veelvoorkomende fouten

- **`balance-tcp` gebruiken zonder LACP op de switch**: `balance-tcp` vereist succesvolle LACP-onderhandeling. Gebruik `bond_mode=balance-slb` als de switch geen LACP ondersteunt.
- **Linux Bond en OVS Bridge combineren**: Het koppelen van een standaard Linux `bond0` in een `OVSBridge` veroorzaakt onvoorspelbare pakketverliezen en kapotte failover. Gebruik altijd `OVSBond`.
- **MTU vergeten op fysieke slaves en bridge**: Alleen `mtu 9000` op `vlan20` zetten werkt niet als `eno1` en `eno2` op 1500 blijven staan. Stel `mtu 9000` ook in op `bond0` en de onderliggende fysieke interfaces.
- **OVS gebruiken zonder noodzaak**: Voor eenvoudige VLAN-trunks en LACP is de standaard Linux-bridge (`vmbr0` VLAN-aware) lichter en makkelijker te troubleshooten. Kies OVS alleen als je specifieke OVS-functies benut.

## Controle achteraf

- Verifieer met `ovs-appctl lacp/show bond0` dat beide slave-interfaces de status `negotiated` hebben.
- Controleer met `ovs-appctl rstp/show vmbr0` dat RSTP actief is en geen onbedoelde geblokkeerde poorten toont.
- Controleer connectiviteit op zowel `vlan10` als `vlan20` (inclusief jumbo frames via `ping -M do -s 8972 <doel-ip>`).

---
id: virt-pve-ha-groups-fencing-watchdog
title: Proxmox VE HA Groups, prioriteiten, restricted-modus en hardware/softdog watchdog-fencing
category: virtualisatie
subcategory: Proxmox VE
description: Richt Proxmox VE High Availability-groepen, prioriteiten en betrouwbare watchdog-fencing in voor automatische VM-failover zonder split-brain.
kind: procedure
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, High Availability, Linux]
tags: [proxmox, ha, ha-groups, fencing, watchdog, softdog, ipmi-watchdog, quorum, failover]
wp: [B1-K2-W1, P2-K1-W2]
related: [virtualisatie-proxmox-ha-quorum-qdevice-twee-nodes, proxmox-storage-netwerk-cluster, virt-pve-live-migration-local-storage]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide - High Availability | https://pve.proxmox.com/pve-docs/pve-admin-guide.html#chapter_ha_manager | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VM's en containers automatisch laten herstarten op een gezonde cluster-node na hardware- of netwerkuitval, met volledige controle over plaatsingsvoorkeuren via HA Groups en waterdichte zelf-fencing via een hardware- of software-watchdog.

## Architectuur en kernbegrippen

Proxmox VE HA draait op twee services per node: de **CRM** (*Cluster Resource Manager*, één actieve master in het cluster) en de **LRM** (*Local Resource Manager*, op elke node). Zodra een node het Corosync-quorum verliest terwijl zij HA-resources draait, stopt de LRM met het vernieuwen van de watchdog-timer via `watchdog-mux`. Na 60 seconden forceert de watchdog een harde reset van de node (*self-fencing*). Pas nadat die tijd verstreken is en de lock veilig is overgenomen, start de CRM de VM op een andere node.

Met **HA Groups** bepaal je op welke nodes een VM bij voorkeur of uitsluitend mag draaien.

| Optie / Begrip | Waarde | Effect bij uitval en herstel |
| --- | --- | --- |
| Node-prioriteit | Bijv. `pve01:2,pve02:1` | Hogere waarde krijgt voorkeur bij starten en terugmigratie |
| `restricted` | `1` (aan) / `0` (uit) | Bij `1` draait de VM uitsluitend op nodes in de groep; bij `0` mag uitwijken naar andere nodes |
| `nofailback` | `1` (aan) / `0` (uit) | Bij `1` blijft de VM na herstel van een hogere-prioriteit node staan (geen automatische terugmigratie) |
| `ipmi_watchdog` | Hardware watchdog | Reset de server via BMC/IPMI, ook bij een vastgelopen Linux-kernel |
| `softdog` | Kernel software watchdog | Standaard fallback in Linux-kernel als er geen hardware-watchdog is geconfigureerd |

## Configuratie en commando's

Controleer eerst de huidige HA-status, quorum en actieve watchdog-module:

```bash safe
ha-manager status
pvecm status
lsmod | grep -E "softdog|ipmi_watchdog|iTCO_wdt"
systemctl status watchdog-mux pve-ha-crm pve-ha-lrm --no-pager
```

Schakel waar mogelijk de hardware-watchdog in (bijvoorbeeld `ipmi_watchdog` op enterprise-servers met BMC) door `/etc/default/pve-ha-manager` aan te passen:

```ini
WATCHDOG_MODULE=ipmi_watchdog
```

Herstart daarna op een veilig moment (zonder actieve HA-locks op de node, of na onderhoudsmodus) de watchdog-service, of herstart de node.

Maak vervolgens een HA Group aan met prioriteiten en voeg een VM toe aan HA:

```bash change admin
ha-manager groupadd prod-db --nodes "pve01:2,pve02:1" --restricted 1 --nofailback 1 --comment "Database nodes met lokale NVMe-replicatie"
ha-manager add vm:101 --group prod-db --state started --max_restart 2 --max_relocate 2
```

Om een node gepland te onderhouden zonder dat HA-VM's hard worden gereset, schakel je onderhoudsmodus in:

```bash change admin
ha-manager crm-command node-maintenance enable pve01
```

## Voorbeeld

Uitvoer van `ha-manager status` in een gezond 3-node cluster met twee bewaakte VM's:

```text output
quorum OK
master pve01 (active, Thu Dec 10 22:40:12 2026)
lrm pve01 (active, Thu Dec 10 22:40:14 2026)
lrm pve02 (active, Thu Dec 10 22:40:15 2026)
lrm pve03 (active, Thu Dec 10 22:40:14 2026)
service vm:101 (pve01, started)
service vm:102 (pve02, started)
```

## Veelvoorkomende fouten

- **HA inschakelen op VM's zonder gedeelde opslag of ZFS-replicatie**: Bij uitval kan de doel-node de virtuele schijf niet vinden, waardoor de failover faalt met status `error`.
- **Geen `nofailback` gebruiken bij zware database-VM's**: Zonder `nofailback` migreert een VM direct terug zodra een node met hogere prioriteit herstart is, wat extra I/O-belasting geeft tijdens herstel.
- **Fysieke stroomkabel trekken in een 2-node cluster zonder QDevice**: De overgebleven node verliest quorum (1 van 2 stemmen) en mag geen HA-VM's starten. Gebruik minimaal 3 nodes of een extern Corosync QDevice.
- **Node handmatig rebooten zonder onderhoudsmodus**: Zonder `node-maintenance enable` verplaatsen HA-VM's mogelijk onnodig of worden ze met de ingestelde `shutdown_policy` afgehandeld in plaats van netjes live gemigreerd.

## Controle achteraf

- `ha-manager status` toont `quorum OK`, één actieve `master` en voor elke node een actieve `lrm`.
- `ha-manager config` toont de juiste groep, `restricted`- en `nofailback`-vlaggen en VM-status `started`.
- Controleer met `journalctl -u watchdog-mux -n 20` dat de geconfigureerde watchdog-module zonder fouten is geopend.

---
id: virt-pve-pbs-garbage-collection-verify
title: Proxmox Backup Server (PBS) Verify Jobs, Prune en Garbage Collection plannen en monitoren
category: virtualisatie
subcategory: Proxmox VE
description: Plan en monitor Prune, Garbage Collection en Verify Jobs in Proxmox Backup Server om schijfruimte vrij te maken en bitrot tijdig te detecteren.
kind: procedure
platform: Proxmox Backup Server 3
difficulty: gemiddeld
tech: [Proxmox Backup Server, Proxmox VE, Linux]
tags: [pbs, proxmox-backup-server, verify, prune, garbage-collection, datastore, chunks, retentie]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-proxmox-pbs-deduplicatie-prune-retentie, virtualisatie-proxmox-backup-verificatie-restore-test, proxmox-backup-vzdump-pbs]
status: practice
errorcodes: []
source: Proxmox Backup Server Documentation | https://pbs.proxmox.com/docs/maintenance.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Proxmox Backup Server (PBS) datastore gezond, consistent en vrij van verweesde data houden door Prune Jobs, Garbage Collection (GC) en Verify Jobs in de juiste volgorde te plannen en actief te monitoren.

## Architectuur en kernbegrippen

PBS slaat back-ups op als gededupliceerde, gecomprimeerde **chunks** (tot 4 MiB) in `.chunks/`, terwijl elke back-up alleen indexbestanden (`.fidx`/`.didx`) met verwijzingen naar die chunks opslaat. Omdat meerdere snapshots dezelfde chunks delen, maakt het verwijderen van een snapshot niet direct schijfruimte vrij.

| Taak | Werking | Wanneer inplannen |
| --- | --- | --- |
| **Prune Job** | Verwijdert verlopen snapshot-indexen volgens retentiebeleid (`keep-daily`, `keep-weekly`, enz.) | Dagelijks na afloop van de nachtelijke back-ups |
| **Garbage Collection** | Fase 1 (*Mark*): werkt `atime` bij van alle gebruikte chunks. Fase 2 (*Sweep*): verwijdert ongebruikte chunks ouder dan 24u + 5m | Dagelijks of wekelijks ná de Prune Job |
| **Verify Job** | Leest chunks terug en controleert SHA-256 checksums tegen corruptie/bitrot | Wekelijks (met `ignore-verified=true` en `outdated-after=30`) |

De 24-uurs wachttijd in de *Sweep*-fase voorkomt dat chunks van nog lopende back-ups per ongeluk worden verwijderd. Daarom komt schijfruimte na een grote opschoonactie vaak pas na de tweede GC-run (meer dan 24 uur later) daadwerkelijk vrij.

## Configuratie en commando's

Bekijk eerst de bestaande datastores en geplande onderhoudstaken op de PBS-host:

```bash safe
proxmox-backup-manager datastore list
proxmox-backup-manager prune-job list
proxmox-backup-manager verify-job list
proxmox-backup-manager garbage-collection status pbs-store1
```

Maak een geplande Prune Job, stel het GC-schema op de datastore in en plan een Verify Job die snapshots elke 30 dagen opnieuw verifieert:

```bash change admin
proxmox-backup-manager prune-job create prune-daily --store pbs-store1 --schedule "03:30" --keep-daily 7 --keep-weekly 4 --keep-monthly 6
proxmox-backup-manager datastore update pbs-store1 --gc-schedule "04:00"
proxmox-backup-manager verify-job create verify-weekly --store pbs-store1 --schedule "sat 05:00" --ignore-verified true --outdated-after 30
```

Start indien nodig handmatig een Garbage Collection-run en volg de voortgang:

```bash change admin
proxmox-backup-manager garbage-collection start pbs-store1
```

## Voorbeeld

Uitvoer van `proxmox-backup-manager garbage-collection status pbs-store1` na een succesvolle run:

```text output
┌─────────────────────┬───────────────────────────────────────────────────────────────┐
│ key                 │ value                                                         │
╞═════════════════════╪═══════════════════════════════════════════════════════════════╡
│ upid                │ UPID:pbs01:00001A4C:023B8910:6939F100:garbage_collection:... │
├─────────────────────┼───────────────────────────────────────────────────────────────┤
│ disk-bytes          │ 1482910421504                                                 │
├─────────────────────┼───────────────────────────────────────────────────────────────┤
│ disk-chunks         │ 812450                                                        │
├─────────────────────┼───────────────────────────────────────────────────────────────┤
│ pending-bytes       │ 42949672960                                                   │
├─────────────────────┼───────────────────────────────────────────────────────────────┤
│ pending-chunks      │ 21400                                                         │
├─────────────────────┼───────────────────────────────────────────────────────────────┤
│ removed-bytes       │ 187904819200                                                  │
├─────────────────────┼───────────────────────────────────────────────────────────────┤
│ removed-chunks      │ 98120                                                         │
└─────────────────────┴───────────────────────────────────────────────────────────────┘
```

## Veelvoorkomende fouten

- **Datastore op een bestandssysteem met `noatime` zonder ondersteuning of trage HDD's**: GC vereist dat `atime` kan worden bijgewerkt op chunks. Op een ZFS-pool met veel draaiende schijven zonder special vdev (SSD) voor metadata kan de *Mark*-fase uren duren.
- **Verwachten dat Prune direct schijfruimte vrijmaakt**: Na een Prune staan de verwijderde blokken eerst als `pending-bytes` en worden ze pas na 24 uur en 5 minuten door GC verwijderd.
- **Verify Jobs nooit inplannen**: Zonder periodieke verificatie blijft een corrupte chunk onopgemerkt en faalt een latere restore precies tijdens een calamiteit.
- **Alle jobs tegelijk met de nachtelijke VM-back-ups starten**: Gelijktijdige back-ups, GC en Verify verzadigen de disk-IOPS. Spreid de tijdsloten over de nacht en het weekend.

## Controle achteraf

- Controleer via `proxmox-backup-manager task list --limit 10` dat de laatste `prune`, `garbage_collection` en `verificationjob` taken zijn geëindigd met `OK`.
- Controleer in de PBS-webinterface onder **Datastore > Content** dat alle snapshots een groen vinkje (`Verified`) hebben.
- Monitor `pending-bytes` en vrije schijfruimte via `proxmox-backup-manager datastore list` zodat de datastore ruim onder 80% bezetting blijft.

---
id: virt-pve-pbs-client-bare-metal-linux
title: Fysieke Linux-servers en specifieke mappen back-uppen naar PBS met proxmox-backup-client
category: virtualisatie
subcategory: Proxmox VE
description: Maak gededupliceerde en versleutelde back-ups van fysieke Linux-servers of specifieke mappen naar Proxmox Backup Server met proxmox-backup-client.
kind: procedure
platform: Linux / Proxmox Backup Server 3
difficulty: gemiddeld
tech: [Proxmox Backup Server, Linux]
tags: [pbs, proxmox-backup-client, bare-metal, pxar, backup, restore, api-token, encryptie]
wp: [B1-K2-W2, P2-K1-W2]
related: [proxmox-backup-vzdump-pbs, virt-pve-pbs-garbage-collection-verify, virtualisatie-proxmox-api-tokens-rollen-beheer]
status: practice
errorcodes: []
source: Proxmox Backup Server Documentation - Backup Client | https://pbs.proxmox.com/docs/backup-client.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet-gevirtualiseerde Linux-servers (bare-metal hosts, beheer-VM's buiten Proxmox VE of specifieke applicatiemappen zoals `/etc` en `/srv`) veilig, incrementeel en versleuteld back-uppen naar dezelfde Proxmox Backup Server die je al gebruikt voor je VM-cluster.

## Architectuur en kernbegrippen

De `proxmox-backup-client` verpakt bestandsstructuren in het **PXAR**-formaat (*Proxmox File Archive*), splitst deze client-side in dynamische chunks, versleutelt ze optioneel lokaal met AES-256-GCM en stuurt uitsluitend nieuwe chunks over TLS (poort 8007) naar PBS. Authenticatie verloopt bij voorkeur via een scoped PBS API-token met de rol `DatastoreBackup`.

| Component / Variabele | Functie |
| --- | --- |
| `PBS_REPOSITORY` | Doelpad in formaat `<gebruiker>@pbs!<token>@<host>:<poort>:<datastore>` |
| `PBS_PASSWORD` | Geheim van het PBS API-token (in een beveiligd env-bestand met `chmod 600`) |
| `PBS_FINGERPRINT` | SHA-256 certificaat-fingerprint van PBS (nodig bij self-signed TLS-certificaat) |
| `.pxar` archief | Bestandsarchief per map of mountpoint (bijv. `etc.pxar:/etc`) |
| `--keyfile` | Pad naar de lokale encryptiesleutel voor client-side versleuteling |

## Configuratie en commando's

Installeer op een Debian 12-client de officiële PBS-client repository en het pakket:

```bash change admin
wget -qO /etc/apt/trusted.gpg.d/proxmox-release-bookworm.gpg https://enterprise.proxmox.com/debian/proxmox-release-bookworm.gpg
echo "deb http://download.proxmox.com/debian/pbs-client bookworm main" > /etc/apt/sources.list.d/pbs-client.list
apt update
apt install -y proxmox-backup-client
```

Genereer een lokale encryptiesleutel (bewaar een papieren kopie of kopie in je wachtwoordkluis!) en sla de verbindingsgegevens op in `/root/.pbs-env` met strikte rechten:

```bash change admin
proxmox-backup-client key create --kdf none /etc/pbs-backup.enc
chmod 600 /etc/pbs-backup.enc

cat <<'EOF' > /root/.pbs-env
export PBS_REPOSITORY="backup@pbs!srv01@pbs01.voorbeeld.nl:8007:pbs-store1"
export PBS_PASSWORD="<API-TOKEN-SECRET>"
export PBS_FINGERPRINT="<SHA256-FINGERPRINT-VAN-PBS>"
EOF
chmod 600 /root/.pbs-env
```

Voer een back-up uit van `/etc` en `/srv/app`, waarbij tijdelijke cache-mappen worden uitgesloten:

```bash change admin
source /root/.pbs-env
proxmox-backup-client backup etc.pxar:/etc app.pxar:/srv/app \
  --keyfile /etc/pbs-backup.enc \
  --exclude /srv/app/cache \
  --ns bare-metal
```

Lijst bestaande snapshots op of mount een snapshot read-only om één enkel bestand terug te halen:

```bash safe
source /root/.pbs-env
proxmox-backup-client snapshot list --ns bare-metal
```

```bash change admin
source /root/.pbs-env
mkdir -p /mnt/pbs-restore
proxmox-backup-client mount host/srv01/2026-12-10T02:00:05Z app.pxar /mnt/pbs-restore --keyfile /etc/pbs-backup.enc --ns bare-metal
```

## Voorbeeld

Uitvoer van een incrementele back-up met `proxmox-backup-client`:

```text output
Starting backup: [bare-metal]:host/srv01/2026-12-10T02:00:05Z
Client name: srv01
Starting backup protocol: Thu Dec 10 02:00:05 2026
Using encryption key from '/etc/pbs-backup.enc'..
Encryption key fingerprint: 3a:7c:91:...:e4
Downloading previous manifest (Wed Dec  9 02:00:04 2026)
Upload directory '/etc' to 'backup@pbs!srv01@pbs01.voorbeeld.nl:8007:pbs-store1' as etc.pxar.didx
etc.pxar: had to backup 128.4 KiB of 14.2 MiB (compressed 41.2 KiB) in 0.18 s (average 713.3 KiB/s)
etc.pxar: backup was done incrementally, reused 14.07 MiB (99.1%)
Upload directory '/srv/app' to 'backup@pbs!srv01@pbs01.voorbeeld.nl:8007:pbs-store1' as app.pxar.didx
app.pxar: had to backup 4.8 MiB of 1.92 GiB (compressed 1.6 MiB) in 1.12 s (average 4.29 MiB/s)
app.pxar: backup was done incrementally, reused 1.91 GiB (99.7%)
Uploaded backup catalog (24.1 KiB)
Duration: 1.54s
End Time: Thu Dec 10 02:00:07 2026
```

## Veelvoorkomende fouten

- **Encryptiesleutel kwijtraken**: Omdat PBS client-side versleutelt, kan de server de data niet ontsleutelen zonder `/etc/pbs-backup.enc`. Maak altijd een offline kopie met `proxmox-backup-client key paperkey`.
- **Virtuele bestandssystemen (`/proc`, `/sys`, `/dev`) meenemen**: Back-up nooit `/` blind zonder uitsluitingen of mountpoint-grenzen; specificeer concrete datamappen of gebruik `--include-dev` bewust.
- **Te ruime rechten op het API-token**: Geef een client-token alleen `DatastoreBackup` op een eigen namespace (`--ns`), zodat een gecompromitteerde server geen bestaande snapshots kan verwijderen of overschrijven.
- **Namespace vergeten bij restore**: Als je met `--ns bare-metal` back-upt, moet je dezelfde `--ns`-vlag opgeven bij `snapshot list`, `restore` en `mount`.

## Controle achteraf

- Verifieer met `proxmox-backup-client snapshot list --ns bare-metal` dat de nieuwste timestamp aanwezig is.
- Test periodiek een restore naar `/tmp/restore-test` met `proxmox-backup-client restore` en controleer de bestandsinhoud.
- Koppel de back-up aan een `systemd` timer of cronjob en controleer de exitcode (`0`) in de logging.

---
id: virt-pve-ceph-dashboard-prometheus-metrics
title: Proxmox VE en Ceph monitoren met Metric Server (InfluxDB/Graphite) en Prometheus
category: virtualisatie
subcategory: Proxmox VE
description: Exporteer prestatie- en gezondheidsstatistieken van Proxmox VE en Ceph naar InfluxDB, Graphite en Prometheus voor centrale dashboards en alerting.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, Ceph, Prometheus, InfluxDB]
tags: [proxmox, ceph, monitoring, prometheus, influxdb, graphite, metric-server, telemetry]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-proxmox-ceph-hyperconverged-basisconcept, proxmox-storage-netwerk-cluster, virt-pve-pbs-garbage-collection-verify]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide - External Metric Server | https://pve.proxmox.com/pve-docs/pve-admin-guide.html#external_metric_server | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Centrale telemetrie opzetten voor zowel Proxmox VE-nodes/VM's als het onderliggende Ceph-storagecluster. Hiermee bewaar je langetermijn-trends (CPU, geheugen, disk-IOPS, Ceph OSD-latency) in InfluxDB of Prometheus en bouw je proactieve alarmering in Grafana/Alertmanager.

## Architectuur en kernbegrippen

Proxmox VE en Ceph leveren hun metrics op twee verschillende manieren aan:

| Bron | Protocol / Mechanisme | Poort | Typisch doel |
| --- | --- | --- | --- |
| Proxmox VE (`pvestatd`) | Push via External Metric Server (`/etc/pve/status.cfg`) | 8086 (InfluxDB HTTP) of 2003 (Graphite UDP) | InfluxDB v2 of Graphite |
| Ceph Manager (`ceph-mgr`) | Pull via ingebouwde `prometheus`-module | 9283 (HTTP `/metrics`) | Prometheus-server |
| Ceph Dashboard (`ceph-mgr`) | Ingebouwde web-UI met eigen HTTPS-endpoint | 8443 (HTTPS) | Directe Ceph-inspectie |

Omdat `pvestatd` een push-model gebruikt, hoef je op de Proxmox-nodes geen extra exporter te installeren voor InfluxDB. Voor Ceph activeer je simpelweg de officiële `prometheus`-module in de Ceph Manager; deze levert op de actieve MGR-node direct alle OSD-, PG-, MON- en pool-metrics.

## Configuratie en commando's

Koppel Proxmox VE aan een InfluxDB v2-server via de CLI (`pvesh`, opgeslagen in `/etc/pve/status.cfg`):

```bash change admin
pvesh create /cluster/metrics/server/influx-prod \
  --type influxdb \
  --influxdbproto https \
  --server monitoring.voorbeeld.nl \
  --port 8086 \
  --organization infra \
  --bucket proxmox-metrics \
  --token "<INFLUXDB-API-TOKEN>"
```

Activeer vervolgens de ingebouwde Prometheus-exporter op het Ceph-cluster:

```bash change admin
ceph mgr module enable prometheus
```

Controleer welke MGR-node actief is en test of het `/metrics`-endpoint antwoordt:

```bash safe
ceph mgr services
curl -s http://localhost:9283/metrics | head -n 15
```

Voeg alle Ceph MGR-nodes toe aan `prometheus.yml` op je Prometheus-server (alleen de actieve MGR levert metrics; standbys geven een lege of redirect-respons):

```yaml
scrape_configs:
  - job_name: 'ceph-cluster'
    scrape_interval: 15s
    static_configs:
      - targets:
          - '10.10.10.11:9283'
          - '10.10.10.12:9283'
          - '10.10.10.13:9283'
```

## Voorbeeld

Uitvoer van `curl -s http://localhost:9283/metrics | grep -E "^ceph_health_status|^ceph_osd_up"` op een gezonde Ceph MGR-node:

```text output
ceph_health_status 0.0
ceph_osd_up{ceph_daemon="osd.0"} 1.0
ceph_osd_up{ceph_daemon="osd.1"} 1.0
ceph_osd_up{ceph_daemon="osd.2"} 1.0
ceph_osd_up{ceph_daemon="osd.3"} 1.0
ceph_osd_up{ceph_daemon="osd.4"} 1.0
ceph_osd_up{ceph_daemon="osd.5"} 1.0
```

## Veelvoorkomende fouten

- **Alleen één MGR-node in `prometheus.yml` zetten**: Zodra de actieve MGR faalt en een standby het overneemt, stopt Prometheus met scrapen. Neem altijd alle MGR-nodes op in `targets`.
- **Zelfondertekend TLS-certificaat op InfluxDB niet accepteren**: Als `pvestatd` de CA niet vertrouwt, mislukken push-verzoeken stilzwijgend. Gebruik een geldig certificaat of stel `--verify-certificate 0` alleen in testomgevingen in.
- **Te korte `scrape_interval` op grote Ceph-clusters**: Vaker dan elke 15 seconden scrapen belast `ceph-mgr` onnodig bij honderden OSD's. Houd 15 tot 30 seconden aan.
- **Firewall-poort 9283 vergeten te openen**: Beperk toegang tot TCP/9283 in de Proxmox-firewall uitsluitend tot het IP-adres van de Prometheus-server.

## Controle achteraf

- Controleer `/etc/pve/status.cfg` en bekijk `journalctl -u pvestatd -n 30` op foutmeldingen over InfluxDB-verbindingen.
- Controleer in Prometheus onder **Status > Targets** dat de actieve Ceph MGR op `UP` staat.
- Verifieer in Grafana dat `ceph_health_status` (`0` = `HEALTH_OK`) en VM-CPU/RAM-reeksen uit InfluxDB actueel binnenkomen.

---
id: virt-pve-lvm-thin-uitbreiden-vol-herstellen
title: Volgelopen local-lvm (LVM-thin) in Proxmox VE uitbreiden of opschonen zonder VM-corruptie
category: virtualisatie
subcategory: Proxmox VE
description: Herstel een volgelopen LVM-thin pool of metadata-pool in Proxmox VE en voorkom terugkeer door ruimte uit te breiden en TRIM/discard in te schakelen.
kind: troubleshooting
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, LVM, Linux]
tags: [proxmox, lvm-thin, local-lvm, metadata, fstrim, discard, lvextend, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [proxmox-storage-netwerk-cluster, proxmox-ve-basis-qm-pct, virt-pve-live-migration-local-storage]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide - LVM-Thin | https://pve.proxmox.com/pve-docs/pve-admin-guide.html#storage_lvmthin | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een volgelopen `local-lvm` (`pve/data`) data- of metadata-pool op een Proxmox VE-node veilig herstellen zonder bestanden of VM-schijven te beschadigen, en vervolgens de pool uitbreiden of ongebruikte blokken terugwinnen via `discard`/`fstrim`.

## Architectuur en kernbegrippen

Bij een standaard Proxmox VE-installatie maakt de installer één volume group (`pve`) met daarin een root-volume (`pve/root`) en een LVM-thin pool (`pve/data`). Een thin pool kent twee afzonderlijke vulgraden: **Data%** (werkelijke VM-data) en **Meta%** (de administratieve tabel met blokverwijzingen en snapshots).

Zodra **Data%** of **Meta%** de 100% bereikt, zet de Linux-kernel de thin pool uit veiligheidsoverwegingen in **read-only** of pauzeert hij schrijvende VM's met I/O-fouten. Een volgelopen `Meta%` komt vaak voor bij veel snapshots of kleine blokken, zelfs wanneer `Data%` nog onder 50% staat.

| Kolom in `lvs -a` | Betekenis | Risicogrens |
| --- | --- | --- |
| `Data%` | Percentage toegewezen schijfblokken in de thin pool | Actie ondernemen boven 80% |
| `Meta%` | Percentage gebruikte metadata-ruimte (`data_tmeta`) | Direct uitbreiden boven 75% |
| `VFree` (in `vgs`) | Ongebruikte ruimte in de volume group `pve` | Nodig om `data` of `tmeta` direct te vergroten |

## Configuratie en commando's

Inspecteer eerst de exacte bezetting van de volume group en thin pool:

```bash safe
vgs
lvs -a -o +metadata_percent,data_percent
```

**Scenario 1: Metadata (`Meta%`) is bijna of helemaal vol** (en er is vrije ruimte in VG `pve`):

```bash change admin
lvextend --poolmetadatasize +2G pve/data
```

**Scenario 2: Data (`Data%`) is vol — nieuwe schijf `/dev/sdb` toevoegen en thin pool uitbreiden**:

```bash change admin
pvcreate /dev/sdb
vgextend pve /dev/sdb
lvextend -l +100%FREE pve/data
```

**Scenario 3: Ongebruikte ruimte binnen bestaande VM's/containers terugwinnen (TRIM/Discard)**:

Zorg dat op VM-schijven de optie `discard=on` actief is (via SCSI met `VirtIO SCSI single`) en voer daarna TRIM uit:

```bash change admin
qm set 101 --scsi0 local-lvm:vm-101-disk-0,discard=on,ssd=1
qm guest exec 101 -- fstrim -av
pct fstrim 201
```

Als de pool door een acute 100%-situatie niet meer activeert na het toevoegen van ruimte, controleer dan de status met `lvchange -ay pve/data`. Gebruik `lvconvert --repair pve/data` uitsluitend wanneer de metadata daadwerkelijk corrupt is en nadat je een volledige back-up hebt gecontroleerd.

## Voorbeeld

Uitvoer van `lvs -a -o lv_name,vg_name,lv_size,data_percent,metadata_percent` op een node waar `data` bijna volloopt:

```text output
  LV              VG  LSize   Data%  Meta%
  data            pve 400.00g 94.82  82.15
  [data_tdata]    pve 400.00g
  [data_tmeta]    pve   4.00g
  [lvol0_pmspare] pve   4.00g
  root            pve  96.00g
  swap            pve   8.00g
  vm-101-disk-0   pve 250.00g 68.40
  vm-102-disk-0   pve 200.00g 81.20
```

## Veelvoorkomende fouten

- **Proberen een LVM-thin pool te verkleinen**: LVM-thin pools kunnen niet online of offline worden verkleind. Verplaats overtollige VM-schijven naar een andere storage of breid de pool uit.
- **Snapshots laten opstapelen op thin-volumes**: Oude VM-snapshots houden gewijzigde blokken vast en laten zowel `Data%` als `Meta%` snel groeien. Ruim oude snapshots op met `qm delsnapshot`.
- **Vergeten dat `discard=on` bij een draaiende VM een cold-reboot vereist**: Het aanzetten van `discard=on` op een virtuele schijf wordt pas actief nadat de VM volledig is gestopt en opnieuw gestart (niet alleen een guest-reboot).
- **Alle vrije ruimte in VG `pve` toewijzen zonder reserve voor metadata**: Laat altijd enkele gigabytes `VFree` over in VG `pve`, zodat `dmeventd` (autoextend) de metadata-pool bij pieken automatisch kan vergroten.

## Controle achteraf

- `lvs -a -o lv_name,vg_name,lv_size,data_percent,metadata_percent` toont zowel `Data%` als `Meta%` ruim onder 80%.
- Alle VM's in `qm list` draaien weer met status `running` zonder I/O-fouten in `dmesg`.
- Controleer in `/etc/lvm/lvm.conf` dat `thin_pool_autoextend_threshold` (standaard `70` of `80`) actief is voor automatische bescherming.

---
id: virt-pve-acme-lets-encrypt-certificaat
title: Proxmox VE webinterface beveiligen met automatische ACME Let's Encrypt TLS-certificaten
category: virtualisatie
subcategory: Proxmox VE
description: Configureer automatische Let's Encrypt TLS-certificaten via ACME HTTP-01 of DNS-01 op elke Proxmox VE-node voor vertrouwde HTTPS-toegang.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, ACME, TLS]
tags: [proxmox, acme, lets-encrypt, tls, certificaat, dns-01, http-01, pvenode]
wp: [B1-K2-W1, P2-K1-W2]
related: [proxmox-ve-basis-qm-pct, virt-pve-ldap-ad-openid-authenticatie, virtualisatie-proxmox-api-tokens-rollen-beheer]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide - Certificate Management | https://pve.proxmox.com/pve-docs/pve-admin-guide.html#sysadmin_certificate_management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het standaard zelfondertekende TLS-certificaat van de Proxmox VE-webinterface (poort 8006) vervangen door een vertrouwd, automatisch vernieuwend Let's Encrypt-certificaat. Voor interne management-netwerken zonder publieke poort 80 gebruik je de ACME DNS-01 challenge.

## Architectuur en kernbegrippen

Proxmox VE heeft ingebouwde ACME-ondersteuning (`pvenode acme`) die gebruikmaakt van de `acme.sh`-DNS-plugins. Het ACME-account en de DNS-plugins worden clusterbreed opgeslagen in `/etc/pve/priv/acme/`, maar elke node vraagt en vernieuwt zijn eigen node-certificaat (`/etc/pve/nodes/<node>/pveproxy-ssl.pem`). De systemd-timer `pve-daily-update.timer` vernieuwt certificaten automatisch zodra ze binnen 30 dagen verlopen.

| Challenge-type | Vereiste | Beste toepassing |
| --- | --- | --- |
| **HTTP-01 (standalone)** | Publieke DNS-record + TCP poort 80 bereikbaar vanaf internet | Alleen bij direct publiek bereikbare nodes (zelden gewenst voor beheer) |
| **DNS-01 (API-plugin)** | API-sleutel bij DNS-provider (bijv. Cloudflare, Route53, TransIP) | Interne/RFC1918 Proxmox-clusters zonder open inkomende poorten |

## Configuratie en commando's

Registreer eerst een ACME-account bij Let's Encrypt (eenmalig per cluster):

```bash change admin
pvenode acme account register default beheer@voorbeeld.nl --directory https://acme-v02.api.letsencrypt.org/directory
```

Maak een bestand aan met de DNS-API-variabelen voor jouw provider (voorbeeld voor Cloudflare met een scoped Zone:DNS:Edit-token) en registreer de DNS-plugin:

```bash change admin
cat <<'EOF' > /tmp/cf-dns.env
CF_Token=<CLOUDFLARE-DNS-API-TOKEN>
EOF
chmod 600 /tmp/cf-dns.env

pvenode acme plugin add dns cf-dns --api cf --data /tmp/cf-dns.env
rm -f /tmp/cf-dns.env
```

Koppel het domein aan de huidige node en vraag het certificaat aan (herhaal deze twee stappen op elke node met zijn eigen FQDN):

```bash change admin
pvenode config set --acmedomain0 domain=pve01.voorbeeld.nl,plugin=cf-dns
pvenode acme cert order
```

Controleer de geïnstalleerde certificaten en de geldigheidsduur:

```bash safe
pvenode cert info
systemctl list-timers pve-daily-update.timer
```

## Voorbeeld

Uitvoer van `pvenode acme cert order` bij een geslaagde DNS-01 validatie:

```text output
Loading ACME account details
Placing ACME order
Order URL: https://acme-v02.api.letsencrypt.org/acme/order/123456789/987654321
Getting authorization details from 'https://acme-v02.api.letsencrypt.org/acme/authz-v3/55443322'
The validation for pve01.voorbeeld.nl is pending!
[Thu Dec 10 22:15:02 CET 2026] Adding record
[Thu Dec 10 22:15:04 CET 2026] Added, OK
Add TXT record: _acme-challenge.pve01.voorbeeld.nl
Sleeping 30 seconds to wait for TXT record propagation
Triggering validation
Sleeping for 5 seconds
Status is 'valid'!
Removing TXT record: _acme-challenge.pve01.voorbeeld.nl
All domains validated!
Creating CSR
Checking order status
Order is ready, finalizing order
Valid!
Downloading certificate
Setting pveproxy certificate and key
Restarting pveproxy
Task OK
```

## Veelvoorkomende fouten

- **Rate-limits van Let's Encrypt raken tijdens testen**: Test nieuwe DNS-plugins eerst met het staging-endpoint (`https://acme-staging-v02.api.letsencrypt.org/directory`) voordat je naar productie schakelt.
- **Te korte DNS-propagatietijd**: Bij trage DNS-providers is 30 seconden soms te kort. Verhoog de wachttijd met `--validation-delay 90` bij `pvenode acme plugin add`.
- **Vergeten dat elk clusterlid een eigen certificaat nodig heeft**: Een certificaat op `pve01` geldt niet voor `pve02`. Voer `pvenode config set --acmedomain0 ...` en `pvenode acme cert order` uit op elke node afzonderlijk.
- **Cluster-interne `pve-ssl.pem` overschrijven**: Overschrijf nooit `/etc/pve/nodes/<node>/pve-ssl.pem`; Proxmox gebruikt dat interne certificaat voor clustercommunicatie. ACME schrijft automatisch naar het juiste bestand `pveproxy-ssl.pem`.

## Controle achteraf

- `pvenode cert info` toont `pveproxy-ssl.pem` uitgegeven door Let's Encrypt met een geldigheid van 90 dagen en de juiste FQDN in `Subject Alternative Names`.
- Open `https://pve01.voorbeeld.nl:8006` in een browser en verifieer dat er geen certificaatwaarschuwing meer verschijnt.
- Controleer met `systemctl status pve-daily-update.timer` dat automatische vernieuwing actief staat.

---
id: virt-pve-ldap-ad-openid-authenticatie
title: Proxmox VE koppelen aan Active Directory (LDAPS) of OpenID Connect (Entra ID/Keycloak) met 2FA
category: virtualisatie
subcategory: Proxmox VE
description: Koppel Proxmox VE aan Active Directory via LDAPS of aan een OpenID Connect Identity Provider en wijs RBAC-rollen toe met 2FA.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, Active Directory, OpenID Connect]
tags: [proxmox, ldap, ldaps, active-directory, openid-connect, oidc, 2fa, rbac, realm]
wp: [B1-K2-W1, P2-K1-W2]
related: [virtualisatie-proxmox-api-tokens-rollen-beheer, virt-pve-acme-lets-encrypt-certificaat, proxmox-ve-basis-qm-pct]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide - User Management | https://pve.proxmox.com/pve-docs/pve-admin-guide.html#pveum_authentication_realms | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Centrale authenticatie en autorisatie inrichten op Proxmox VE via Active Directory (LDAPS) of OpenID Connect (zoals Microsoft Entra ID of Keycloak), zodat beheerders niet met gedeelde `root@pam`-wachtwoorden werken en rechten automatisch via groepen en 2FA worden beheerd.

## Architectuur en kernbegrippen

Proxmox VE scheidt **authenticatie** (*Realms*, opgeslagen in `/etc/pve/domains.cfg`) van **autorisatie** (*Users, Groups en ACL's* in `/etc/pve/user.cfg`). Een gebruiker uit een AD- of OIDC-realm heeft standaard **geen enkele permissie** totdat de gebruiker of een gesynchroniseerde groep via een ACL aan een rol (zoals `Administrator`, `PVEVMAdmin` of `PVEAuditor`) is gekoppeld.

| Authenticatiemethode | Protocol | Groepssynchronisatie | 2FA-afhandeling |
| --- | --- | --- | --- |
| **Active Directory (`ad`)** | LDAPS (TCP 636) of StartTLS | Ja, via `pveum realm sync` (gebruikers en AD-groepen) | Lokaal in Proxmox VE (TOTP/WebAuthn) |
| **OpenID Connect (`openid`)** | HTTPS / OAuth2 + OIDC | Gebruikers auto-aanmaken (`--autocreate 1`), groepen via claims/handmatig | Centraal bij de Identity Provider (Entra ID / Keycloak MFA) |

## Configuratie en commando's

**Optie A: Active Directory over LDAPS met periodieke groepssynchronisatie**

Voeg het domein-CA-certificaat toe aan `/usr/local/share/ca-certificates/` en voer `update-ca-certificates` uit zodat LDAPS-certificaten worden vertrouwd. Maak daarna het AD-realm aan en synchroniseer de beheergroep:

```bash change admin
pveum realm add corp-ad --type ad \
  --domain corp.voorbeeld.nl \
  --server1 dc01.corp.voorbeeld.nl \
  --server2 dc02.corp.voorbeeld.nl \
  --port 636 \
  --secure 1 \
  --verify 1 \
  --base-dn "OU=IT,DC=corp,DC=voorbeeld,DC=nl" \
  --bind-dn "CN=svc-pve-ldap,OU=ServiceAccounts,DC=corp,DC=voorbeeld,DC=nl" \
  --password "<LDAP-BIND-WACHTWOORD>" \
  --sync-defaults-options "scope=both,enable-new=1,remove-vanished=acl;entry;properties"

pveum realm sync corp-ad --dry-run 1
pveum realm sync corp-ad
```

**Optie B: OpenID Connect (bijv. Keycloak of Microsoft Entra ID)**

Configureer in de Identity Provider de Redirect URI `https://pve01.voorbeeld.nl:8006` en voeg het OIDC-realm toe:

```bash change admin
pveum realm add keycloak-sso --type openid \
  --issuer-url "https://sso.voorbeeld.nl/realms/infra" \
  --client-id "proxmox-ve" \
  --client-key "<OIDC-CLIENT-SECRET>" \
  --username-claim "preferred_username" \
  --autocreate 1 \
  --default 1
```

Wijs vervolgens een RBAC-rol toe aan de gesynchroniseerde groep (bijvoorbeeld `PVE-Admins`) en controleer de rechten:

```bash change admin
pveum acl modify / --groups PVE-Admins-corp-ad --roles Administrator
```

```bash safe
pveum realm list
pveum acl list
```

## Voorbeeld

Uitvoer van `pveum realm list` na het configureren van zowel een AD- als OIDC-realm:

```text output
┌──────────────┬────────┬─────────┬────────────────────────────────┐
│ realm        │ type   │ comment │ default                        │
╞══════════════╪════════╪═════════╪════════════════════════════════╡
│ corp-ad      │ ad     │         │                                │
├──────────────┼────────┼─────────┼────────────────────────────────┤
│ keycloak-sso │ openid │         │ 1                              │
├──────────────┼────────┼─────────┼────────────────────────────────┤
│ pam          │ pam    │         │                                │
├──────────────┼────────┼─────────┼────────────────────────────────┤
│ pve          │ pve    │         │                                │
└──────────────┴────────┴─────────┴────────────────────────────────┘
```

## Veelvoorkomende fouten

- **Verkeerde Redirect URI bij OpenID Connect**: De Redirect URI moet exact overeenkomen met de URL in de browser, inclusief `:8006` en zonder trailing slash. Bij een cluster met meerdere nodes voeg je de URL van elke node toe in de IdP.
- **Inloggen lukt, maar de gebruiker ziet een lege interface**: Authenticatie zonder ACL geeft geen leesrechten. Koppel de gebruiker of groep altijd aan een rol op `/` of op een specifieke `/pool/<naam>`.
- **LDAPS met `--verify 1` zonder geïnstalleerde interne CA**: De verbinding faalt met een TLS-verificatiefout. Plaats het root-CA-certificaat in `/usr/local/share/ca-certificates/` en draai `update-ca-certificates`.
- **Break-glass `root@pam` uitschakelen**: Houd `root@pam` altijd beschikbaar (met sterk uniek wachtwoord en hardware-2FA in een kluis) voor noodherstel wanneer AD of de OIDC-provider onbereikbaar is.

## Controle achteraf

- Log in een privé-browservenster in met een testaccount uit het nieuwe realm en controleer dat alleen de toegewezen VM's en menu's zichtbaar zijn.
- Controleer met `pveum user permissions <gebruiker>@corp-ad` of de effectieve permissies overeenkomen met het least-privilege principe.
- Verifieer dat 2FA (via OIDC IdP of via Proxmox TOTP/WebAuthn onder **Datacenter > Permissions > Two Factor**) daadwerkelijk wordt afgedwongen.

---
id: virt-pve-live-migration-local-storage
title: Live migration met lokale opslag (--with-local-disks) en netwerkkeuze in Proxmox VE
category: virtualisatie
subcategory: Proxmox VE
description: Migreer draaiende VM's met lokale opslag zonder downtime tussen Proxmox VE-nodes en stuur migratieverkeer over een dedicated netwerk.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, QEMU, Networking]
tags: [proxmox, live-migration, with-local-disks, qm-migrate, storage-migration, datacenter-cfg, cluster]
wp: [B1-K2-W1, P2-K1-W2]
related: [proxmox-storage-netwerk-cluster, proxmox-ve-basis-qm-pct, virt-pve-ha-groups-fencing-watchdog]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide - Qemu/KVM Virtual Machines Migration | https://pve.proxmox.com/pve-docs/pve-admin-guide.html#qm_migration | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een draaiende VM zonder downtime verplaatsen naar een andere node in een Proxmox VE-cluster, ook wanneer de virtuele schijven op lokale opslag (`local-lvm` of `local-zfs`) staan in plaats van op gedeelde SAN/Ceph-storage. Daarnaast stuur je het intensieve migratieverkeer over een apart, snel migratienetwerk zodat het beheer- en Corosync-netwerk niet overbelast raakt.

## Architectuur en kernbegrippen

Bij een live migration met lokale schijven (`--with-local-disks`) start Proxmox VE op de doel-node een tijdelijke QEMU-instantie met een NBD-server (*Network Block Device*). De bron-node kopieert eerst de volledige virtuele schijf en spiegelt tegelijk alle nieuwe schrijfacties (*drive-mirror*) naar het doel. Pas wanneer de schijven gesynchroniseerd zijn, kopieert QEMU het RAM-geheugen en schakelt de VM in enkele milliseconden over naar de doel-node.

| Instelling in `/etc/pve/datacenter.cfg` | Waarde | Effect |
| --- | --- | --- |
| `migration: type=secure` | Standaard (SSH-tunnel) | Versleutelt RAM- en NBD-verkeer; veiliger maar CPU-intensiever op 10+ GbE |
| `migration: type=insecure` | Ongencrypteerde TCP-stroom | Maximale doorvoer; alleen gebruiken op een fysiek/VLAN-geïsoleerd migratienetwerk |
| `network=10.10.20.0/24` | CIDR van dedicated VLAN | Routeert live-migratie en storage-replicatie weg van het management- en Corosync-netwerk |
| `--targetstorage` | Bijv. `local-lvm:local-zfs` | Map lokale bronopslag naar een anders genoemde opslagpool op de doel-node |

## Configuratie en commando's

Configureer eerst een dedicated migratienetwerk voor het hele cluster in `/etc/pve/datacenter.cfg` (of via **Datacenter > Options > Migration Settings**):

```bash change admin
pvesh set /cluster/options --migration "type=secure,network=10.10.20.0/24"
```

Controleer de actieve cluster-opties en de schijfconfiguratie van de te migreren VM:

```bash safe
cat /etc/pve/datacenter.cfg
qm config 101 | grep -E "scsi|virtio|sata|ide|hostpci"
```

Voer de live migration met lokale schijven uit naar `pve02` (met optionele bandbreedtelimiet in KiB/s en target-storage mapping):

```bash change admin
qm migrate 101 pve02 --online --with-local-disks --targetstorage local-lvm:local-zfs --bwlimit 204800
```

Let op: voor LXC-containers ondersteunt Proxmox VE geen live RAM-migratie; gebruik daarvoor een snelle herstart-migratie:

```bash change admin
pct migrate 201 pve02 --restart --target-storage local-zfs
```

## Voorbeeld

Uitvoer van `qm migrate 101 pve02 --online --with-local-disks`:

```text output
2026-12-10 22:30:01 starting migration of VM 101 to node 'pve02' (10.10.20.12)
2026-12-10 22:30:01 found local disk 'local-lvm:vm-101-disk-0' (attached)
2026-12-10 22:30:02 starting VM 101 on remote node 'pve02'
2026-12-10 22:30:04 start remote tunnel
2026-12-10 22:30:04 ssh tunnel ver 1
2026-12-10 22:30:04 starting storage migration
2026-12-10 22:30:04 scsi0: start migration to nbd:unix:/run/qemu-server/101_nbd.migrate:exportname=drive-scsi0
drive mirror is starting for drive-scsi0
drive-scsi0: transferred 32.0 GiB of 32.0 GiB (100.00%) in 1m 42s
2026-12-10 22:31:46 starting online/live migration on unix:/run/qemu-server/101.migrate
2026-12-10 22:31:48 migration active, transferred 1.8 GiB of 4.0 GiB VM-state, 980.2 MiB/s
2026-12-10 22:31:51 average migration speed: 1.1 GiB/s - downtime 48 ms
2026-12-10 22:31:51 migration status: completed
2026-12-10 22:31:53 migration finished successfully (duration 00:01:52)
```

## Veelvoorkomende fouten

- **Lokale ISO-image nog gekoppeld in virtuele CD-ROM**: Een gekoppelde ISO op `local:iso/...` blokkeert de migratie. Ontkoppel de ISO eerst via `qm set 101 --ide2 none,media=cdrom`.
- **CPU-type `host` bij ongelijke fysieke CPU's**: Migratie tussen verschillende CPU-generaties (of Intel en AMD) faalt of veroorzaakt guest-crashes bij `--cpu host`. Gebruik in heterogene clusters een generiek CPU-type zoals `x86-64-v2-AES`.
- **PCI-passthrough of USB-devices gekoppeld**: VM's met directe hardware-passthrough (`hostpci0`) kunnen niet live worden gemigreerd.
- **Migratie zonder `bwlimit` op gedeeld netwerk**: Zonder apart migratienetwerk of `--bwlimit` kan een 100 GiB disk-migratie het Corosync-netwerk verzadigen en nodeloos HA-fencing uitlokken.

## Controle achteraf

- Verifieer op de doel-node met `qm status 101` dat de VM draait (`status: running`) en dat de uptime binnen de guest ononderbroken is gebleven.
- Controleer met `pvesm list local-zfs` op de doel-node dat de schijf aanwezig is en dat de oude lokale schijf op de bron-node netjes is opgeruimd.
- Verifieer via `ss -tn` tijdens een testmigratie dat het dataverkeer daadwerkelijk over het ingestelde migratie-subnet (`10.10.20.0/24`) loopt.
