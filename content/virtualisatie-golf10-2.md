---
id: virt-vsphere-vds-lacp-lag-configureren
title: LACP Link Aggregation Group (LAG) configureren op een vSphere Distributed Switch (vDS)
category: virtualisatie
subcategory: VMware vSphere
description: Stappenplan voor het inrichten, migreren en verifiëren van een LACP Link Aggregation Group (LAG) op een VMware vSphere Distributed Switch zonder netwerkonderbreking.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, vCenter, PowerCLI]
tags: [vsphere, vds, lacp, lag, link-aggregation, port-channel, teaming, netwerk, esxcli, failover]
wp: [B1-K2-W1, P2-K1-W1]
related: [vsphere-distributed-switch-host-migratie, vsphere-concepten-esxi-vcenter, esxi-cli-esxcli-vim-cmd, virt-vsphere-iscsi-port-binding-multipathing]
status: practice
errorcodes: []
source: VMware vSphere Networking Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Link Aggregation Group (LAG) met LACP (IEEE 802.3ad) configureren op een vSphere Distributed Switch (vDS) om meerdere fysieke uplinks van ESXi-hosts te bundelen tot één logische verbinding met hogere geaggregeerde bandbreedte en actieve failover richting fysieke ToR-switches.

## Architectuur en kernbegrippen

Een vSphere Standard Switch (vSS) ondersteunt geen dynamische LACP; hiervoor is minimaal een vSphere Distributed Switch met vSphere Enterprise Plus-licentie vereist. Op de fysieke switches moeten de bijbehorende switchpoorten in een LACP port-channel (of MLAG/vPC bij twee switches) staan. Tijdens de migratie van losse uplinks naar een LAG mag een portgroup nooit tegelijk zowel een LAG als losse uplinks in *Active* hebben.

| Instelling | Aanbevolen waarde | Functie | Aandachtspunt |
| --- | --- | --- | --- |
| LACP Mode | `Active` | ESXi initieert actief LACPDU-onderhandeling | Fysieke switch op `Active` of `Passive` |
| Load Balancing Mode | `Source and destination IP address, TCP/UDP port and VLAN` | Verdeelt flows over alle LAG-leden | Moet aansluiten op hash-algoritme van de switch |
| Aantal LAG-poorten | `2` of `4` (gelijk aan aantal uplinks) | Bepaalt het aantal fysieke NIC's in de bundel | Gebruik identieke snelheid en duplex per NIC |
| Teaming op portgroups | LAG = `Active`, losse uplinks = `Unused` | Voorkomt verkeerde hash-routering | Tijdens migratie tijdelijk via `Standby` schakelen |
| iSCSI / vMotion op LAG | Alleen vMotion; géén iSCSI Port Binding | iSCSI Port Binding vereist 1-op-1 uplink-mapping | Gebruik aparte niet-LACP uplinks voor iSCSI |

## Configuratie en commando's

Controleer vóór de wijziging de fysieke NIC's op de ESXi-host en de huidige LACP-status op de vDS:

```bash safe
esxcli network nic list
esxcli network vswitch dvs vmware lacp config get
esxcli network vswitch dvs vmware lacp status get
```

Maak in de vSphere Client onder **vDS > Configure > LACP** een nieuwe LAG (`lag1`) aan met modus **Active** en het gewenste aantal poorten. Migreer vervolgens per portgroup eerst de LAG naar **Standby**, wijs de fysieke uplinks via **Add and Manage Hosts** toe aan de LAG-poorten en zet daarna de LAG op **Active** (en losse uplinks op **Unused**). Met PowerCLI kun je het teaming-beleid voor alle portgroups op een vDS gecontroleerd bijwerken:

```powershell change admin
# Controleer eerst het huidige teaming-beleid
Get-VDSwitch -Name "vDS-Prod" | Get-VDPortgroup | Get-VDUplinkTeamingPolicy

# Zet lag1 als Active en verplaats losse uplinks naar Unused op VM-portgroups
Get-VDSwitch -Name "vDS-Prod" | Get-VDPortgroup |
  Where-Object { -not $_.IsUplink } |
  Get-VDUplinkTeamingPolicy |
  Set-VDUplinkTeamingPolicy -ActiveUplinkPort "lag1" -UnusedUplinkPort "Uplink 1","Uplink 2"
```

Controleer na het toewijzen van de fysieke adapters de LACP-tellerstatistieken op de ESXi-host:

```bash safe
esxcli network vswitch dvs vmware lacp stats get
```

## Voorbeeld

Uitvoer van `esxcli network vswitch dvs vmware lacp status get` op een ESXi-host met twee 10 GbE-uplinks (`vmnic2` en `vmnic3`) actief gebundeld in `lag1`:

```text output
vDS-Prod
   DVSwitch: vDS-Prod
   Flags: S - Device is sending Slow LACPDUs, F - Device is sending fast LACPDUs, A - Device is in active mode, P - Device is in passive mode
   LAGID: 1234567890
   Mode: Active
   Nic List:
         Local Information:
         Admin Key: 11
         Flags: SA
         Oper Key: 11
         Port Number: 32770
         Port Priority: 255
         Port State: ACT,AGG,SYNC,COL,DIST,
         Nic: vmnic2
         Partner Information:
         Age: 00:00:08
         Device ID: 4c:76:25:1a:90:00
         Flags: SA
         Oper Key: 20
         Port Number: 49
         Port Priority: 32768
         Port State: ACT,AGG,SYNC,COL,DIST,
         State: Bundled
```

## Veelvoorkomende fouten

- **Loss of management tijdens migratie**: Als `vmk0` op dezelfde vDS zit en je de fysieke uplinks direct naar de LAG verplaatst voordat de fysieke switchpoorten in LACP staan, verliest de host direct verbinding met vCenter. Configureer de port-channel op de switch met *LACP fallback* of migreer eerst één uplink.
- **LACP combineren met Software iSCSI Port Binding**: VMware ondersteunt geen LAG's in combinatie met iSCSI Port Binding. Verkeer raakt asymmetrisch of paden komen niet online.
- **Twee losse switches zonder MLAG/vPC**: LACP over twee niet-geclusterde switches faalt omdat de Partner Device ID niet overeenkomt; één van de twee uplinks blijft dan in `Standby` of `Down`.
- **Single-flow bandbreedte verwachten**: Eén enkele TCP-sessie gebruikt binnen een LAG altijd maximaal de snelheid van één fysieke uplink, niet de opgetelde snelheid van de hele bundel.

## Controle achteraf

- Alle NIC's in `esxcli network vswitch dvs vmware lacp status get` tonen `State: Bundled` en `Port State: ACT,AGG,SYNC,COL,DIST`.
- De ontvangen en verzonden LACPDU-tellers in `esxcli network vswitch dvs vmware lacp stats get` lopen op zonder `Errors`.
- Een failovertest (één fysieke switchpoort uitschakelen) geeft geen pakketverlies op een doorlopende ping naar `vmk0` en een test-VM.

---
id: virt-vsphere-iscsi-port-binding-multipathing
title: Software iSCSI Port Binding en Round Robin PSP (IOPS=1) configureren op ESXi
category: virtualisatie
subcategory: VMware vSphere
description: Configuratie van ESXi Software iSCSI met VMkernel Port Binding, 1-op-1 uplink-mapping en Round Robin Path Selection Policy met IOPS=1 voor optimale SAN-doorvoer.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, iSCSI, SAN]
tags: [esxi, iscsi, port-binding, multipathing, mpio, round-robin, psp, satp, iops, storage]
wp: [B1-K2-W1, P2-K1-W2]
related: [iscsi-nas-san-concepten, esxi-datastores-vmfs-nfs, esxi-cli-esxcli-vim-cmd, virt-vsphere-vmfs6-unmap-reclaim]
status: practice
errorcodes: []
source: VMware vSphere Storage Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Redundante en gebalanceerde opslagpaden configureren tussen een ESXi-host en een iSCSI SAN door Software iSCSI Port Binding te combineren met de Path Selection Policy `VMW_PSP_RR` (Round Robin) en een IOPS-limiet van `1` per padwissel.

## Architectuur en kernbegrippen

Bij iSCSI Port Binding koppel je meerdere VMkernel-adapters (bijvoorbeeld `vmk2` en `vmk3`) in hetzelfde Layer 2-subnet aan de Software iSCSI-adapter (`vmhba64`). Elke VMkernel-portgroup mag daarbij maar **één actieve** fysieke uplink hebben en moet alle overige uplinks op **Unused** zetten (niet op Standby). Zonder deze strikte 1-op-1 mapping kan de ESXi Pluggable Storage Architecture (PSA) geen onafhankelijke paden opbouwen.

| Component | Instelling | Waarom vereist |
| --- | --- | --- |
| VMkernel-adapters (`vmk2`, `vmk3`) | Zelfde IP-subnet als SAN-targets, MTU 9000 (optioneel) | Port Binding werkt alleen zonder L3-routing tussen host en target |
| Portgroup Teaming | `vmk2` -> `vmnic4` Active (`vmnic5` Unused); `vmk3` -> `vmnic5` Active (`vmnic4` Unused) | Garandeert deterministische paden voor MPIO |
| SATP (`VMW_SATP_ALUA`) | Storage Array Type Plugin | Beheert pad-failover en herkent Active/Optimized paden |
| PSP (`VMW_PSP_RR`) | Path Selection Policy: Round Robin | Verdeelt I/O over alle actieve geoptimaliseerde paden |
| `iops=1` | Wisselt van pad na elke I/O-operatie (standaard is `1000`) | Verhoogt doorvoer en verlaagt latency op moderne flash-arrays |

## Configuratie en commando's

Controleer eerst de naam van de Software iSCSI-adapter en de bestaande bindings:

```bash safe
esxcli iscsi adapter list
esxcli iscsi networkportal list -A vmhba64
```

Koppel de twee VMkernel-adapters aan `vmhba64`, voeg het SendTargets-adres van het SAN toe en scan de adapter opnieuw:

```bash change admin
esxcli iscsi networkportal add -n vmk2 -A vmhba64
esxcli iscsi networkportal add -n vmk3 -A vmhba64
esxcli iscsi adapter discovery sendtarget add -a 10.20.30.10:3260 -A vmhba64
esxcli storage core adapter rescan -A vmhba64
```

Stel voor een specifieke LUN direct Round Robin in met `iops=1`, of maak een permanente SATP-regel aan (vereist herstart of claimrule-herlaad voor nieuwe LUN's) zodat elke toekomstige LUN van dit array automatisch de juiste instelling krijgt:

```bash change admin
# Direct toepassen op een bestaande LUN
esxcli storage nmp device set -d naa.624a9370a1b2c3d400010001 -P VMW_PSP_RR
esxcli storage nmp psp roundrobin deviceconfig set -d naa.624a9370a1b2c3d400010001 -I 1 -t iops

# Permanente SATP-regel toevoegen voor toekomstige LUN's (voorbeeld: Pure FlashArray)
esxcli storage nmp satp rule add -s VMW_SATP_ALUA -V "PURE" -M "FlashArray" -P VMW_PSP_RR -O "iops=1"
```

## Voorbeeld

Uitvoer van `esxcli storage nmp device list -d naa.624a9370a1b2c3d400010001` na correcte configuratie van Port Binding en Round Robin met `iops=1`:

```text output
naa.624a9370a1b2c3d400010001
   Device Display Name: PURE iSCSI Disk (naa.624a9370a1b2c3d400010001)
   Storage Array Type: VMW_SATP_ALUA
   Storage Array Type Device Config: {implicit_support=on; explicit_support=off; explicit_allow=on; alua_followover=on; action_OnRetryErrors=on; {TPG_id=0,TPG_state=AO}}
   Path Selection Policy: VMW_PSP_RR
   Path Selection Policy Device Config: {policy=iops,iops=1,bytes=10485760,useANO=0; lastPathIndex=1: NumIOsPending=0,numBytesPending=0}
   Working Paths: vmhba64:C0:T0:L1, vmhba64:C1:T0:L1, vmhba64:C2:T0:L1, vmhba64:C3:T0:L1
```

## Veelvoorkomende fouten

- **Tweede uplink op `Standby` laten staan**: Bij Port Binding moet elke iSCSI-portgroup de niet-gebruikte uplink expliciet op `Unused` zetten. Bij `Standby` weigert ESXi de VMkernel-adapter te binden of faalt failover.
- **Port Binding gebruiken over gerouteerde subnets (L3)**: Als host en SAN-target niet in hetzelfde subnet zitten, is Port Binding niet ondersteund. Gebruik dan standaard IP-routering zonder Port Binding.
- **Jumbo Frames slechts aan één kant inschakelen**: MTU 9000 op `vmk2`/`vmk3` zonder MTU 9000 (of 9216) op de fysieke switchpoorten en het SAN veroorzaakt packet drops en plotselinge datastore-uitval (APD).
- **Vergeten de SATP-regel op alle hosts toe te passen**: Een SATP-regel is host-lokaal. Pas dezelfde regel via PowerCLI of Host Profiles op elke ESXi-host in het cluster toe.

## Controle achteraf

- `esxcli iscsi networkportal list -A vmhba64` toont `Compliant Status: compliant` voor zowel `vmk2` als `vmk3`.
- `esxcli storage core path list -d <naa-id>` toont meerdere paden met status `active` verspreid over beide uplinks.
- Test MTU 9000 end-to-end met `vmkping -I vmk2 10.20.30.10 -d -s 8972` (0% packet loss).

---
id: virt-vsphere-vmfs6-unmap-reclaim
title: Automatische en handmatige VMFS 6 UNMAP (space reclamation) voor thin-provisioned SAN-opslag
category: virtualisatie
subcategory: VMware vSphere
description: Vrijgekomen schijfruimte op thin-provisioned SAN-LUN's automatisch en handmatig teruggeven met VMFS 6 SCSI UNMAP in VMware vSphere.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, ESXi, VMFS, SAN]
tags: [vsphere, vmfs6, unmap, space-reclamation, thin-provisioning, vaai, san, esxcli, datastore, opslag]
wp: [B1-K2-W2, P2-K1-W2]
related: [vsphere-vmfs-capaciteit-thin-provisioning, esxi-datastores-vmfs-nfs, virt-vsphere-iscsi-port-binding-multipathing, virt-vsphere-storage-drs-sdrs-datastore-cluster]
status: practice
errorcodes: []
source: VMware vSphere Storage Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat thin-provisioned SAN-volumes vollopen met dode blokken (*dead space*) nadat VM's zijn verwijderd of gemigreerd met Storage vMotion, door automatische en handmatige SCSI UNMAP op VMFS 6-datastores correct in te stellen en te controleren.

## Architectuur en kernbegrippen

Wanneer je een VM verwijdert of verplaatst vanaf een VMFS-datastore, markeert ESXi de blokken in de VMFS-metadata als vrij. Een thin-provisioned SAN weet dit echter pas wanneer ESXi een SCSI `UNMAP`-commando stuurt (onderdeel van VAAI *Thin Provisioning*). VMFS 6 voert dit standaard asynchroon op de achtergrond uit (*Automatic UNMAP*), in tegenstelling tot VMFS 5 waar UNMAP altijd handmatig moest worden gestart.

| Parameter / Modus | Waarde | Werking | Wanneer gebruiken |
| --- | --- | --- | --- |
| `Reclaim Priority` = `low` | Standaard op VMFS 6 | Verwerkt UNMAP rustig met ~25 MB/s (afhankelijk van blokgrootte) | Standaard voor productie-datastores |
| `Reclaim Method` = `fixed` | `100` tot `2000` MB/s | Vaste bandbreedtelimiet voor UNMAP-verkeer | All-flash SAN's met hoge vrije capaciteit |
| `Reclaim Priority` = `none` | Uitgeschakeld | Geen automatische achtergrond-UNMAP | Arrays die slecht presteren tijdens UNMAP |
| Handmatige `vmfs unmap` | `-n` (blokken per iteratie) | Stuurt direct UNMAP-commando's over alle vrije ruimte | Direct na grote opschoonactie of Storage vMotion |
| Guest OS UNMAP | SCSI UNMAP vanuit VM (`fstrim` / `Optimize-Volume`) | Geeft vrije ruimte vanuit thin VMDK door naar VMFS en SAN | Vereist VM Hardware v11+ en SCSI-controller met UNMAP |

## Configuratie en commando's

Controleer eerst of de onderliggende LUN thin-provisioned is en VAAI `Delete` (UNMAP) ondersteunt, en bekijk de huidige reclaim-instellingen van de datastore:

```bash safe
esxcli storage filesystem list
esxcli storage core device list -d naa.60002ac0000000000000001500012345 | grep -E "Thin Provisioning|VAAI"
esxcli storage core device vaai status get -d naa.60002ac0000000000000001500012345
esxcli storage vmfs reclaim config get -l DS-VMFS6-Prod01
```

Pas op een all-flash array de automatische UNMAP-methode aan naar een vaste snelheid van 200 MB/s (of zet terug naar `priority` met `low`):

```bash change admin
esxcli storage vmfs reclaim config set -l DS-VMFS6-Prod01 -m fixed -b 200
```

Voer indien nodig direct een handmatige space reclamation uit op een datastore (met 200 blokken van 1 MB per iteratie om de array niet te overbelasten):

```bash change admin
esxcli storage vmfs unmap -l DS-VMFS6-Prod01 -n 200
```

## Voorbeeld

Uitvoer van `esxcli storage core device vaai status get` en `esxcli storage vmfs reclaim config get` op een VMFS 6-datastore die volledig geschikt is voor automatische UNMAP:

```text output
naa.60002ac0000000000000001500012345
   VAAI Plugin Name:
   ATS Status: supported
   Clone Status: supported
   Zero Status: supported
   Delete Status: supported

Reclaim Granularity: 1048576 Bytes
Reclaim Priority: low
Reclaim Method: fixed
Reclaim Bandwidth: 200 MB/s
```

## Veelvoorkomende fouten

- **`Delete Status: unsupported` over het hoofd zien**: Als het SAN-volume niet als thin-provisioned is aangeboden of geen VAAI UNMAP ondersteunt, heeft `esxcli storage vmfs unmap` geen enkel effect op de vrije ruimte op het SAN.
- **Te hoge UNMAP-bandbreedte op hybride arrays**: Een hoge `fixed`-waarde (bijv. 1000 MB/s) op spinning-disk of hybride arrays veroorzaakt hoge `DAVG`-latency voor draaiende VM's. Houd dit op `low` of test buiten kantooruren.
- **Verwachten dat verwijderde bestanden in Windows/Linux direct vrijkomen op het SAN**: Het verwijderen van bestanden binnen een gast-OS geeft de blokken pas terug aan VMFS als het gast-OS zelf `TRIM`/`UNMAP` verstuurt (bijv. `fstrim` in Linux of *Optimize Drives* in Windows) én de VMDK thin-provisioned is.
- **Verwarring tussen VMFS 5 en VMFS 6**: Automatische achtergrond-UNMAP werkt uitsluitend op VMFS 6. Een van VMFS 5 naar VMFS 6 gemigreerde datastore moet nieuw zijn geformatteerd; een in-place upgrade bestaat niet.

## Controle achteraf

- `esxcli storage vmfs reclaim config get -l <datastore>` toont de ingestelde `Reclaim Method` en bandbreedte.
- Op de beheerinterface van het SAN daalt het gealloceerde (*allocated/consumed*) verbruik van de LUN na afronding van de UNMAP-cyclus.
- In `esxtop` (weergave `u`) blijft de gemiddelde apparaatlatency (`DAVG/cmd`) onder de drempelwaarde tijdens achtergrond-reclamation.

---
id: virt-vsphere-esxtop-cpu-mem-disk-net
title: ESXi prestatieknelpunten diepgaand lezen in esxtop (%RDY, %CSTP, DAVG/KAVG, MCTLSZ)
category: virtualisatie
subcategory: VMware vSphere
description: Systematische analyse van CPU-, geheugen-, opslag- en netwerkknelpunten op ESXi-hosts met interactieve en batch-metingen in esxtop.
kind: troubleshooting
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, esxtop]
tags: [esxi, esxtop, performance, troubleshooting, cpu-ready, co-stop, davg, kavg, ballooning, latency]
wp: [B1-K2-W2, P2-K2-W1]
related: [vsphere-performance-troubleshooting-esxtop, esxi-cli-esxcli-vim-cmd, virt-vsphere-iscsi-port-binding-multipathing, virt-vsphere-storage-drs-sdrs-datastore-cluster]
status: practice
errorcodes: []
source: VMware vSphere Monitoring and Performance | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Realtime prestatieproblemen op een ESXi-host direct aan de bron diagnosticeren met `esxtop`, zodat je met harde drempelwaarden onderscheid maakt tussen CPU-contentie, geheugendruk, opslaglatency en netwerkverlies.

## Architectuur en kernbegrippen

Waar vCenter-grafieken standaard over intervallen van 20 seconden of 5 minuten middelen, meet `esxtop` standaard elke 5 seconden rechtstreeks in de VMkernel. Hierdoor vang je korte pieken (*microbursts*) die in vCenter worden uitgevlakt. Met sneltoetsen schakel je tussen schermen: `c` (CPU), `m` (Memory), `d` (Disk Adapter), `u` (Disk Device), `v` (Disk VM) en `n` (Network). Met `e` klap je een VM (GID) uit naar individuele vCPU-worlds.

| Domein | Teller in `esxtop` | Betekenis | Kritische drempelwaarde | Mogelijke oorzaak |
| --- | --- | --- | --- | --- |
| CPU | `%RDY` | Tijd dat een vCPU wil draaien maar wacht op fysieke core | `> 5%` per vCPU (of `> 10%` geaggregeerd) | Hoge CPU-overcommit of te veel vCPU's per VM |
| CPU | `%CSTP` | Co-stop: vCPU's wachten tot zuster-vCPU's tegelijk mogen starten | `> 3%` | Over-sized SMP-VM (bijv. 16 vCPU's op drukke host) |
| CPU | `%MLMTD` | Tijd geblokkeerd door een ingestelde CPU-limiet (MHz) | `> 0%` | Harde CPU-limit op VM of Resource Pool |
| Memory | `MCTLSZ` | Aantal MB teruggevorderd door VMware Tools balloon driver | `> 0` (aanhoudend) | Fysieke RAM-druk op host; controleer `SWCUR` (host swap) |
| Disk | `DAVG/cmd` | Latency in ms vanuit de fysieke opslag/SAN | `> 15-20 ms` (flash: `> 5 ms`) | Overbelaste SAN-array, trage paden of queue full |
| Disk | `KAVG/cmd` | Latency in ms binnen de ESXi VMkernel-wachtrij | `> 2 ms` | Te lage HBA/LUN queue depth of SIOC-throttling |
| Network | `%DRPTX` / `%DRPRX` | Percentage gedropte verzonden/ontvangen pakketten | `> 0%` | Verzadigde pNIC, kleine RX-ringbuffer of driverprobleem |

## Configuratie en commando's

Start `esxtop` interactief via SSH op de ESXi-host (met verversingsinterval van 2 seconden en alleen actieve VM-worlds in CPU-weergave via toets `V`):

```bash safe
esxtop -d 2
```

Verzamel voor diepgaande analyse of ondersteuning een batch-capture (60 metingen om de 5 seconden = 5 minuten) en comprimeer de CSV-uitvoer zodat de lokale `/tmp`-ramdisk niet volloopt:

```bash safe
esxtop -b -d 5 -n 60 | gzip -c > /vmfs/volumes/DS-Local-01/esxtop-esxi01.csv.gz
```

Controleer bij een hoge `KAVG/cmd` direct de actuele wachtrijdiepte (*Device Max Queue Depth*) van een specifieke LUN:

```bash safe
esxcli storage core device list -d naa.624a9370a1b2c3d400010001 | grep -i "Queue"
```

## Voorbeeld

Vereenvoudigde uitvoer van `esxtop` in CPU-weergave (`c`) met een duidelijke CPU-contentie en co-stop op `SQL-PRD-01`:

```text output
 14:22:10pm up 42 days  6:11, 842 worlds, 18 VMs, 64 vCPUs; CPU load average: 1.42, 1.38, 1.31
PCPU USED(%): 92.4 88.1 95.0 91.2 ... AVG: 91.6

   ID    GID NAME            NWLD   %USED    %RUN    %SYS   %WAIT    %RDY   %CSTP  %MLMTD
 4120   4120 SQL-PRD-01        12  612.40  620.10    1.20  540.00   18.45    4.80    0.00
 4285   4285 APP-PRD-02         4  145.20  148.00    0.40  245.10    6.90    0.10    0.00
 4310   4310 WEB-PRD-03         2   38.50   39.10    0.15  160.20    1.10    0.00    0.00
```

## Veelvoorkomende fouten

- **`%RDY` niet delen door het aantal vCPU's**: In de samengevatte VM-weergave is `%RDY` de som van alle vCPU's. Een 8-vCPU VM met `16%` geaggregeerde `%RDY` heeft `2%` per vCPU (acceptabel); klap de VM altijd uit met `e` om de waarde per vCPU te zien.
- **Batch-uitvoer naar `/tmp` schrijven**: Een ongecomprimeerde `esxtop -b` capture kan honderden MB's groot worden en het beperkte ramdisk-geheugen van `/tmp` vullen. Schrijf altijd gecomprimeerd naar een datastore.
- **KAVG en DAVG door elkaar halen**: Een hoge `DAVG/cmd` ligt buiten ESXi (SAN, fabric of netwerk), terwijl een hoge `KAVG/cmd` wijst op wachtrijvorming in de ESXi-host zelf. `GAVG/cmd` is simpelweg `DAVG + KAVG`.
- **Alleen naar `%USED` kijken bij geheugenproblemen**: Hoge `%USED` op host-RAM is normaal; echte geheugendruk herken je pas aan een lage vrije marge (`high`/`clear` state naar `soft`/`hard`), actieve `MCTLSZ` en vooral `SWCUR` / `SWR/s` > 0.

## Controle achteraf

- Na het aanpassen van vCPU-aantallen of het verplaatsen van VM's via vMotion daalt `%RDY` per vCPU onder `5%` en `%CSTP` onder `1%`.
- In de geheugenweergave (`m`) staat de host weer in `high` state met `SWCUR = 0` en `SWR/s = 0`.
- Opslagweergave (`u`) toont stabiele `DAVG/cmd` en `KAVG/cmd` onder de vastgestelde SLA-drempels.

---
id: virt-vsphere-vcenter-vcsa-certificaten-vernieuwen
title: vCenter Server Appliance (VCSA) STS- en Machine SSL-certificaten controleren en vernieuwen
category: virtualisatie
subcategory: VMware vSphere
description: Controleren van vervaldatums van VECS-certificaten op de vCenter Server Appliance en veilig vernieuwen met VMware Certificate Manager.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, vCenter, OpenSSL]
tags: [vcenter, vcsa, certificaten, ssl, sts, vmca, vecs-cli, certificate-manager, security, renewal]
wp: [B1-K2-W2, P2-K2-W1]
related: [vcenter-filebackup-herstelprocedure, vsphere-concepten-esxi-vcenter, virt-vsphere-vcenter-ha-vcha-concept, virt-vsphere-esxi-lockdown-mode-hardening]
status: practice
errorcodes: []
source: VMware vSphere Security Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verlopen certificaten op een vCenter Server Appliance (VCSA) vroegtijdig opsporen en op gecontroleerde wijze vernieuwen, zodat storingen zoals `503 Service Unavailable`, niet-startende vCenter-services en verbroken vertrouwensrelaties met ESXi-hosts en back-upsoftware worden voorkomen.

## Architectuur en kernbegrippen

VCSA beheert zijn certificaten via de **VMware Endpoint Certificate Store (VECS)** en de interne **VMware Certificate Authority (VMCA)**. Naast het zichtbare webcertificaat (`MACHINE_SSL_CERT`) gebruikt vCenter interne Solution User-certificaten en het kritische **Security Token Service (STS)**-certificaat voor SSO-authenticatie. Een verlopen STS-certificaat blokkeert het aanmelden volledig, ook als het Machine SSL-certificaat nog geldig is.

| VECS Store / Certificaat | Functie | Gevolg bij verlopen |
| --- | --- | --- |
| `MACHINE_SSL_CERT` | Reverse proxy (HTTPS 443) voor vSphere Client en API's | Browserfouten, API- en back-upfouten, uitval vCenter-koppelingen |
| `TRUSTED_ROOTS` | Vertrouwde Root CA's (VMCA en optioneel interne Enterprise CA) | Services vertrouwen elkaars certificaten niet meer |
| `machine`, `vpxd`, `vpxd-extension`, `vsphere-webclient` | Solution User-certificaten voor onderlinge VCSA-services | `vpxd` of andere kernservices weigeren te starten |
| `STS_INTERNAL_SSL_CERT` / STS Signing Cert | Ondertekent SAML-tokens voor vSphere SSO | Niemand kan nog inloggen; `503 Service Unavailable` |
| `BACKUP_STORE` | Automatische back-up van vorige certificaten door `certificate-manager` | Wordt gebruikt bij rollback; niet handmatig verwijderen |

## Configuratie en commando's

Maak **altijd eerst** een file-based back-up van VCSA (via VAMI poort 5480) en een offline snapshot (bij voorkeur met VCSA netjes uitgeschakeld; bij Enhanced Linked Mode tegelijk van alle gekoppelde vCenters).

Inspecteer vervolgens via SSH (Bash shell op VCSA) de vervaldatums van alle certificaten in elke VECS-store:

```bash safe
for store in $(/usr/lib/vmware-vmafd/bin/vecs-cli store list | grep -v TRUSTED_ROOT_CRLS); do
  echo "=== STORE: $store ==="
  /usr/lib/vmware-vmafd/bin/vecs-cli entry list --store "$store" --text | grep -E "Alias|Not After"
done
```

Controleer specifiek de details van het huidige Machine SSL-certificaat en de status van alle vCenter-services:

```bash safe
/usr/lib/vmware-vmafd/bin/vecs-cli entry list --store MACHINE_SSL_CERT --text | openssl x509 -noout -subject -issuer -dates
service-control --status --all
```

Start de ingebouwde **vSphere Certificate Manager** om certificaten te vernieuwen (kies bijvoorbeeld optie `1` voor een aangepast Machine SSL-certificaat vanaf een eigen CA, optie `3` om Machine SSL met VMCA te vernieuwen, of optie `8` om alle certificaten te resetten en opnieuw uit te geven via VMCA):

```bash change admin
/usr/lib/vmware-vmca/bin/certificate-manager
```

## Voorbeeld

Uitvoer van het VECS-controlescript op een VCSA 8-appliance waaruit blijkt dat alle stores nog geldig zijn:

```text output
=== STORE: MACHINE_SSL_CERT ===
Alias : __MACHINE_CERT
            Not After : Nov 14 10:22:18 2027 GMT
=== STORE: TRUSTED_ROOTS ===
Alias : 8f31c9a0e4b210d8a9c41234567890abcdef1234
            Not After : Nov 14 10:15:00 2034 GMT
=== STORE: vpxd ===
Alias : vpxd
            Not After : Nov 14 10:22:41 2027 GMT
=== STORE: vpxd-extension ===
Alias : vpxd-extension
            Not After : Nov 14 10:22:45 2027 GMT
=== STORE: STS_INTERNAL_SSL_CERT ===
Alias : __MACHINE_CERT
            Not After : Nov 14 10:22:18 2027 GMT
```

## Veelvoorkomende fouten

- **Geen volledige certificaatketen aanleveren bij optie 1**: Bij een eigen Enterprise CA moet het ketenbestand zowel de Issuing CA als de Root CA bevatten in PEM-formaat; anders faalt de herstart van `vmware-vpxd`.
- **SAN (Subject Alternative Name) vergeten in CSR**: Moderne browsers en vSphere 8 vereisen de FQDN (en optioneel IP) in het SAN-veld; alleen een Common Name (CN) wordt geweigerd.
- **Externe extensies niet opnieuw registreren**: Na het vervangen van het Machine SSL-certificaat of Root CA moeten gekoppelde oplossingen (zoals Veeam, NSX of Aria Operations) de nieuwe thumbprint accepteren.
- **Snapshot maken van slechts één vCenter in Enhanced Linked Mode (ELM)**: Een enkele rollback binnen ELM breekt de vmdir-replicatie. Snapshot altijd alle ELM-partners gelijktijdig in uitgeschakelde toestand.

## Controle achteraf

- `service-control --status --all` toont alle verwachte kernservices onder `Running:` zonder gestopte verplichte services.
- De vSphere Client (`https://<vcsa-fqdn>/ui`) laadt zonder certificaatfouten en toont de nieuwe vervaldatum.
- Alle ESXi-hosts staan als `Connected` in vCenter en het STS-certificaat toont onder **Administration > Certificates > Certificate Management** de status geldig.

---
id: virt-vsphere-host-profiles-config-drift
title: ESXi-hostconfiguraties standaardiseren en op drift controleren met vSphere Host Profiles
category: virtualisatie
subcategory: VMware vSphere
description: ESXi-hostinstellingen vastleggen vanuit een referentiehost, configuratiedrift detecteren en afwijkingen geautomatiseerd herstellen met vSphere Host Profiles en PowerCLI.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, ESXi, PowerCLI]
tags: [vsphere, host-profiles, config-drift, compliance, powercli, esxi, standaardisatie, automatisering, cluster]
wp: [B1-K2-W1, P2-K1-W1]
related: [vsphere-concepten-esxi-vcenter, esxi-hardening-checklist, virt-vsphere-esxi-lockdown-mode-hardening, virt-vsphere-vds-lacp-lag-configureren]
status: practice
errorcodes: []
source: VMware vSphere Host Profiles Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Uniforme configuratie afdwingen over alle ESXi-hosts in een cluster (NTP, DNS, syslog, firewall, vSwitch/vDS, opslag- en beveiligingsinstellingen) en configuratiedrift snel opsporen en verhelpen met vSphere Host Profiles.

## Architectuur en kernbegrippen

Een **Host Profile** (beschikbaar met vSphere Enterprise Plus) legt de volledige gewenste configuratie vast op basis van een volledig ingerichte *Reference Host*. Vervolgens koppel je dit profiel aan een cluster of individuele hosts. Met een *Compliance Check* vergelijkt vCenter de actuele hoststatus met het profiel en rapporteert elke afwijking (*drift*). Voor host-specifieke waarden zoals VMkernel IP-adressen en hostnamen gebruik je *Host Customization*.

| Fase | Actie | Doel | Impact op draaiende VM's |
| --- | --- | --- | --- |
| 1. Extract | Profiel aanmaken vanaf Reference Host | Baseline vastleggen (NTP, syslog, security, storage) | Geen |
| 2. Edit | Host-specifieke of overbodige secties uitschakelen | Voorkomt valse meldingen (bijv. lokale datastorenamen) | Geen |
| 3. Attach | Profiel koppelen aan cluster of hosts | Definieert welke hosts aan de baseline moeten voldoen | Geen |
| 4. Check Compliance | Drift-controle uitvoeren | Rapporteert `Compliant` of `Non-Compliant` per onderdeel | Geen |
| 5. Remediate | Profiel toepassen op afwijkende host | Herstelt drift automatisch naar de baseline | Vereist meestal Maintenance Mode (en soms reboot) |

## Configuratie en commando's

Maak met PowerCLI een nieuw Host Profile aan op basis van een geverifieerde referentiehost en exporteer het profiel direct als back-up (`.vpf`):

```powershell change admin
New-VMHostProfile -Name "HP-ESXi8-Prod" -ReferenceHost (Get-VMHost "esxi01.lab.local") -Description "Productie baseline ESXi 8"
Export-VMHostProfile -Profile "HP-ESXi8-Prod" -FilePath "C:\Backups\HP-ESXi8-Prod.vpf"
```

Koppel het profiel aan de overige hosts in het cluster (zonder direct wijzigingen door te voeren) en voer een compliance-controle uit:

```powershell safe
$hosts = Get-Cluster "Cluster-Prod" | Get-VMHost
Test-VMHostProfileCompliance -VMHost $hosts | Select-Object VMHost, Status, IncomplianceElementList
```

Plaats een afwijkende host eerst in Maintenance Mode (zodat DRS de VM's evacueert) en voer daarna de remediation uit:

```powershell change admin
Apply-VMHostProfile -Entity (Get-VMHost "esxi02.lab.local") -Profile "HP-ESXi8-Prod" -AssociateOnly
Set-VMHost -VMHost "esxi02.lab.local" -State Maintenance -Evacuate
Invoke-VMHostProfile -Entity (Get-VMHost "esxi02.lab.local") -Profile "HP-ESXi8-Prod" -Confirm:$false
```

## Voorbeeld

Uitvoer van `Test-VMHostProfileCompliance` op een cluster van drie ESXi-hosts waarbij `esxi02.lab.local` een afwijkende NTP- en syslog-instelling heeft:

```text output
VMHost            Status       IncomplianceElementList
------            ------       -----------------------
esxi01.lab.local  Compliant    {}
esxi02.lab.local  NonCompliant {Host's NTP configuration does not match, Syslog remote host mismatch}
esxi03.lab.local  Compliant    {}
```

## Veelvoorkomende fouten

- **Remediation starten zonder host-specifieke antwoorden**: Als VMkernel IP-adressen niet via *Host Customization* (of een CSV-import) zijn ingevuld, faalt `Invoke-VMHostProfile` of blijft de taak wachten op invoer.
- **Profiel te streng laten op hardware-afhankelijke onderdelen**: Verschillen in lokale schijven, USB-controllers of firmware veroorzaken blijvende `NonCompliant`-meldingen. Schakel niet-relevante subprofielen uit in de Host Profile Editor.
- **Handmatige wijzigingen op één host maken zonder het profiel bij te werken**: Na een wijziging (bijv. een nieuwe syslog-server) moet je het Host Profile bijwerken (of *Copy Settings from Host* gebruiken), anders draait de volgende remediation de wijziging terug.
- **Vergeten naar vSphere Configuration Profiles (vSphere 8) te kijken**: Voor nieuwe vSphere 8-clusters die via vSphere Lifecycle Manager (vLCM) Images worden beheerd, introduceert VMware *vSphere Configuration Profiles* als JSON-gebaseerde opvolger van Host Profiles; combineer beide methoden niet op hetzelfde cluster.

## Controle achteraf

- `Test-VMHostProfileCompliance -VMHost (Get-Cluster "Cluster-Prod" | Get-VMHost)` rapporteert `Compliant` voor elke host.
- De herstelde host verlaat Maintenance Mode zonder fouten en neemt weer normaal deel aan DRS en HA.
- De geëxporteerde `.vpf`-back-up staat opgeslagen in versiebeheer of de beheer-repository.

---
id: virt-vsphere-storage-drs-sdrs-datastore-cluster
title: Datastore Clusters en Storage DRS (SDRS) inrichten voor automatische capaciteits- en I/O-balans
category: virtualisatie
subcategory: VMware vSphere
description: Opzetten van een vSphere Datastore Cluster met Storage DRS (SDRS) en Storage I/O Control (SIOC) om capaciteitsgebruik en opslaglatency automatisch te balanceren.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, ESXi, PowerCLI, Storage DRS]
tags: [vsphere, sdrs, storage-drs, datastore-cluster, sioc, storage-vmotion, powercli, opslag, capaciteit, latency]
wp: [B1-K2-W1, P2-K1-W2]
related: [vsphere-drs-automatiseringsniveaus-werking, esxi-datastores-vmfs-nfs, vsphere-vmfs-capaciteit-thin-provisioning, virt-vsphere-vmfs6-unmap-reclaim]
status: practice
errorcodes: []
source: VMware vSphere Resource Management Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Meerdere gelijkwaardige datastores bundelen in een Datastore Cluster met Storage DRS (SDRS), zodat vCenter nieuwe VM-schijven intelligent plaatst en bestaande VMDK's automatisch herverdeelt via Storage vMotion bij dreigende capaciteits- of I/O-knelpunten.

## Architectuur en kernbegrippen

Storage DRS werkt op opslagniveau vergelijkbaar met Compute DRS op CPU/RAM-niveau. SDRS evalueert periodiek (standaard elke 8 uur) de vrije ruimte en — wanneer **I/O Metrics** en **Storage I/O Control (SIOC)** zijn ingeschakeld — de gemiddelde opslaglatency per datastore. Alle datastores in één Datastore Cluster moeten identieke eigenschappen hebben: hetzelfde protocol (allemaal VMFS 6 of allemaal NFS), vergelijkbare prestatieklasse (bijv. alleen NVMe/flash) en zichtbaar voor alle ESXi-hosts in het cluster.

| Parameter | Aanbevolen startwaarde | Werking |
| --- | --- | --- |
| Automation Level | `No Automation (Manual Mode)` bij uitrol, daarna `Fully Automated` | Bepaalt of aanbevelingen automatisch via Storage vMotion worden uitgevoerd |
| Utilized Space Threshold | `80%` | Triggert migratie zodra een datastore boven 80% gevuld raakt |
| I/O Latency Threshold | `15 ms` (voor all-flash vaak `5-10 ms`) | Triggert I/O-balancering zodra latency structureel boven deze grens ligt |
| Space Utilization Difference | `5%` | Minimale afwijking tussen datastores voordat SDRS ruimte herverdeelt |
| Affinity / Anti-Affinity Rules | *Keep VMDKs together* of *Separate VMDKs* | Houdt schijven van een VM samen of spreidt ze over verschillende datastores |

## Configuratie en commando's

Controleer eerst de beschikbare datastores, hun vrije capaciteit en of Storage I/O Control (SIOC) actief is:

```powershell safe
Get-Datastore -Name "DS-NVMe-*" |
  Select-Object Name, Type, CapacityGB, FreeSpaceGB, StorageIOControlEnabled, CongestionThresholdMillisecond
```

Maak een nieuw Datastore Cluster aan, verplaats de gelijkwaardige datastores erin en configureer de SDRS-drempelwaarden met PowerCLI:

```powershell change admin
New-DatastoreCluster -Name "DSC-Tier1-NVMe" -Location (Get-Datacenter "DC-AMS")

Move-Datastore -Datastore "DS-NVMe-01","DS-NVMe-02","DS-NVMe-03" -Destination (Get-DatastoreCluster "DSC-Tier1-NVMe")

Set-DatastoreCluster -DatastoreCluster "DSC-Tier1-NVMe" `
  -SdrsAutomationLevel FullyAutomated `
  -IOLoadBalanceEnabled $true `
  -SpaceUtilizationThresholdPercent 80 `
  -IOLatencyThresholdMillisecond 10
```

Controleer de actieve SDRS-configuratie van het Datastore Cluster:

```powershell safe
Get-DatastoreCluster -Name "DSC-Tier1-NVMe" |
  Select-Object Name, SdrsAutomationLevel, IOLoadBalanceEnabled, SpaceUtilizationThresholdPercent, IOLatencyThresholdMillisecond
```

## Voorbeeld

Uitvoer van `Get-DatastoreCluster` na het inrichten van `DSC-Tier1-NVMe`:

```text output
Name           : DSC-Tier1-NVMe
SdrsAutomationLevel : FullyAutomated
IOLoadBalanceEnabled : True
SpaceUtilizationThresholdPercent : 80
IOLatencyThresholdMillisecond : 10
```

## Veelvoorkomende fouten

- **Datastores van verschillende prestatieklassen mengen**: Het combineren van SSD- en SATA-datastores in één Datastore Cluster leidt tot onvoorspelbare prestaties en voortdurend heen-en-weer migreren van VM's.
- **I/O-balancering inschakelen op arrays met eigen auto-tiering of deduplicatie**: Bij sommige all-flash of auto-tiering SAN's kan SDRS I/O-balancering tegen het array-algoritme inwerken. Controleer altijd de aanbeveling van de opslagleverancier en schakel zo nodig alleen *Space Load Balancing* in.
- **VMFS en NFS combineren in één Datastore Cluster**: Dit wordt niet ondersteund door vSphere; maak aparte Datastore Clusters per protocol.
- **Geen rekening houden met Storage vMotion-belasting tijdens back-upvensters**: Als SDRS midden in een zwaar back-upvenster grote VMDK's gaat verplaatsen, stijgt de array-belasting verder. Gebruik SDRS-planningsregels of ruimere drempels tijdens back-ups.

## Controle achteraf

- Alle gekoppelde datastores zijn bereikbaar op elke host in het compute-cluster (`Accessible: True`).
- Onder **Datastore Cluster > Monitor > Storage DRS > Recommendations** verschijnen geen onopgeloste kritieke waarschuwingen.
- Bij het uitrollen van een nieuwe VM wordt het Datastore Cluster als doel gekozen en wijst SDRS automatisch de minst belaste datastore toe.

---
id: virt-vsphere-vcenter-ha-vcha-concept
title: vCenter High Availability (VCHA): active, passive en witness-architectuur en failover
category: virtualisatie
subcategory: VMware vSphere
description: Uitleg over de architectuur, netwerkvereisten, replicatie en failover-stappen van vCenter High Availability (VCHA) met active, passive en witness nodes.
kind: concept
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, vCenter, PowerCLI]
tags: [vcenter, vcha, high-availability, failover, active-passive, witness, quorum, replicatie, vcsa, architectuur]
wp: [B1-K2-W1, P2-K1-W1]
related: [vsphere-concepten-esxi-vcenter, vcenter-filebackup-herstelprocedure, virt-vsphere-vcenter-vcsa-certificaten-vernieuwen, vsphere-drs-automatiseringsniveaus-werking]
status: practice
errorcodes: []
source: VMware vSphere Availability Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe vCenter High Availability (VCHA) de beschikbaarheid van het vSphere-beheerplatform beschermt tegen host-, OS- en applicatie-uitval via een active-passive-witness architectuur, inclusief de netwerkvereisten en het uitvoeren van een gecontroleerde failover.

## Architectuur en kernbegrippen

Standaard beschermt vSphere HA een vCenter Server Appliance (VCSA) alleen tegen uitval van de onderliggende ESXi-host (door de VM opnieuw te starten). **vCenter HA (VCHA)** gaat verder en beschermt ook tegen applicatie- en gast-OS-storingen met een hersteltijd (RTO) van circa 5 minuten. vCenter kloont zichzelf daarvoor naar een **Passive** node en een lichtgewicht **Witness** node. De drie VM's moeten via DRS VM-VM Anti-Affinity-regels op drie verschillende ESXi-hosts draaien (en bij voorkeur op aparte datastores).

| Node-rol | Taak binnen VCHA | Netwerkinterfaces | Data-replicatie |
| --- | --- | --- | --- |
| **Active** | Draait alle vCenter-services en bedient `eth0` (beheer-IP) | `eth0` (Management) + `eth1` (VCHA) | Schrijft PostgreSQL-transacties en configuratiebestanden naar Passive |
| **Passive** | Ontvangt continu replicatie; neemt `eth0`-IP over bij failover | `eth0` (uit tot failover) + `eth1` (VCHA) | Synchrone PostgreSQL-replicatie + periodieke file-sync |
| **Witness** | Levert derde stem voor quorum tegen split-brain | Alleen `eth1` (VCHA) | Bevat geen vCenter-database of services |

Het VCHA-replicatienetwerk (`eth1`) moet een **apart subnet** zijn ten opzichte van het managementnetwerk (`eth0`) met een maximale round-trip latency (RTT) van **10 ms** tussen alle drie de nodes.

## Configuratie en commando's

Controleer op de Active VCSA via SSH of de `vmware-vcha`-service draait en of de dedicated VCHA-interface (`eth1`) lage latency heeft richting Passive en Witness:

```bash safe
service-control --status vmware-vcha
ip -br addr show eth1
ping -c 4 -I eth1 192.168.250.11
ping -c 4 -I eth1 192.168.250.12
```

Controleer via PowerCLI (`VMware.VimAutomation.Cis.Core`) de VCHA-clustergezondheid, replicatiestatus en node-rollen:

```powershell safe
Connect-CisServer -Server "vcenter.lab.local"
$vchaService = Get-CisService -Name "com.vmware.vcenter.vcha.cluster"
$vchaService.get($null, $true)
```

Voer tijdens een gepland onderhoudsvenster een **geplande failover** uit (parameter `$false` = gecontroleerde failover mét voorafgaande synchronisatie; `$true` = geforceerde failover zonder sync):

```powershell change admin
$vchaService = Get-CisService -Name "com.vmware.vcenter.vcha.cluster"
$vchaService.failover($false)
```

## Voorbeeld

Samengevatte uitvoer van `$vchaService.get($null, $true)` op een gezond VCHA-cluster:

```text output
config_state : CONFIGURED
health_state : HEALTHY
mode         : ENABLED
nodes        : {@{role=ACTIVE; ip=192.168.250.10; runtime_state=UP},
                @{role=PASSIVE; ip=192.168.250.11; runtime_state=UP},
                @{role=WITNESS; ip=192.168.250.12; runtime_state=UP}}
health_messages : {}
```

## Veelvoorkomende fouten

- **VCHA zien als vervanging voor back-ups**: VCHA repliceert fouten, corrupte configuraties en verwijderde objecten direct naar de Passive node. Dagelijkse file-based VCSA-back-ups blijven verplicht.
- **Latency boven 10 ms op het VCHA-netwerk**: Een trage WAN-verbinding tussen Active en Passive vertraagt synchrone database-commits en veroorzaakt valse failovers.
- **VCHA actief laten tijdens VCSA-upgrades of certificaatresets**: Grote updates of certificaatwijzigingen vereisen vaak dat VCHA tijdelijk in *Maintenance Mode* staat of wordt afgebroken en daarna opnieuw opgebouwd.
- **Alle drie de VCHA-VM's op dezelfde ESXi-host of datastore zetten**: Zonder strikte DRS Anti-Affinity-regels valt bij een enkele host- of datastorestoring het hele quorum weg.

## Controle achteraf

- De VCHA-status in de vSphere Client (**vCenter > Configure > vCenter HA**) en via CIS API rapporteert `HEALTHY` en `ENABLED`.
- De DRS VM-VM Anti-Affinity-regel houdt Active, Passive en Witness gescheiden over drie ESXi-hosts.
- Na een geplande failover zijn de rollen van Active en Passive netjes gewisseld en blijft `https://<vcsa-fqdn>/ui` bereikbaar op hetzelfde IP-adres.

---
id: virt-vsphere-esxi-lockdown-mode-hardening
title: ESXi Normal en Strict Lockdown Mode en uitzonderingsgebruikers veilig configureren
category: virtualisatie
subcategory: VMware vSphere
description: Verschil tussen Normal en Strict Lockdown Mode op ESXi, het beheren van Exception Users en DCUI.Access, en het veilig inschakelen via PowerCLI.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, ESXi, PowerCLI]
tags: [esxi, lockdown-mode, hardening, security, dcui, exception-users, powercli, vcenter, ssh, compliance]
wp: [B1-K2-W2, P2-K2-W1]
related: [esxi-hardening-checklist, esxi-cli-esxcli-vim-cmd, virt-vsphere-host-profiles-config-drift, virt-vsphere-vcenter-vcsa-certificaten-vernieuwen]
status: practice
errorcodes: []
source: VMware vSphere Security Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Directe toegang tot individuele ESXi-hosts via de Host Client, SSH en directe API's beperken met ESXi Lockdown Mode, zodat al het beheer gecentraliseerd en geaudit via vCenter Server verloopt zonder jezelf buiten te sluiten bij een vCenter-storing.

## Architectuur en kernbegrippen

ESXi kent drie standen voor Lockdown Mode. Bij **Normal** blijft de Direct Console User Interface (DCUI) bereikbaar voor noodherstel; bij **Strict** wordt ook de DCUI volledig gestopt. Accounts die buiten vCenter om directe toegang moeten houden (zoals bepaalde back-up- of monitoringagents) voeg je toe aan de lijst met **Exception Users**.

| Modus | vCenter-beheer | Host Client / API (`root`) | DCUI (fysieke console / iLO / iDRAC) | Risico bij vCenter-uitval |
| --- | --- | --- | --- | --- |
| `Disabled` | Toegestaan | Toegestaan | Toegestaan | Laag (maar groter aanvalsoppervlak) |
| `Normal` | Toegestaan | Geblokkeerd (behalve Exception Users) | Toegestaan voor `root` en `DCUI.Access` | Beheersbaar via DCUI |
| `Strict` | Toegestaan | Geblokkeerd (behalve Exception Users) | Volledig geblokkeerd (DCUI-service gestopt) | Hoog: bij vCenter-uitval zonder SSH/Exception Users is herinstallatie nodig |

## Configuratie en commando's

Controleer op de ESXi-host (vóór het inschakelen van Lockdown Mode) welke gebruikers in `DCUI.Access` staan en of SSH en ESXi Shell uitgeschakeld zijn:

```bash safe
esxcli system settings advanced list -o /DCUI/Access
vim-cmd hostsvc/hostsummary | grep -i lockdown
chkconfig --list | grep -E "SSH|ESXiShell"
```

Controleer via PowerCLI de actuele Lockdown-status en huidige Exception Users voor alle hosts in een cluster:

```powershell safe
Get-Cluster "Cluster-Prod" | Get-VMHost | ForEach-Object {
  $view = $_ | Get-View
  $accessMgr = Get-View $view.ConfigManager.HostAccessManager
  [PSCustomObject]@{
    VMHost         = $_.Name
    LockdownMode   = $view.Config.LockdownMode
    ExceptionUsers = ($accessMgr.QueryLockdownExceptions() -join ", ")
  }
}
```

Voeg eerst een noodzakelijke service-account toe aan Exception Users (indien nodig) en schakel daarna **Normal Lockdown Mode** in via PowerCLI:

```powershell change admin
$esxView = Get-VMHost "esxi01.lab.local" | Get-View
$accessMgr = Get-View $esxView.ConfigManager.HostAccessManager

# Voeg een bestaand lokaal ESXi-account toe als Exception User
$accessMgr.UpdateLockdownExceptions("svc-monitor")

# Schakel Normal Lockdown Mode in (opties: lockdownDisabled, lockdownNormal, lockdownStrict)
$esxView.ChangeLockdownMode("lockdownNormal")
```

## Voorbeeld

Uitvoer van het PowerCLI-overzicht na het inschakelen van `lockdownNormal` op twee hosts:

```text output
VMHost           LockdownMode   ExceptionUsers
------           ------------   --------------
esxi01.lab.local lockdownNormal svc-monitor
esxi02.lab.local lockdownNormal svc-monitor
```

## Veelvoorkomende fouten

- **`Strict` inschakelen terwijl vCenter op hetzelfde cluster draait**: Als vCenter uitvalt en niet via vSphere HA terugkomt, kun je niet meer via DCUI op de hosts inloggen om handmatig in te grijpen. Gebruik `Normal` tenzij strikte compliance `Strict` verplicht en je een extern managementcluster hebt.
- **`root` of beheerdersaccounts in Exception Users plaatsen**: Het toevoegen van reguliere admin-accounts aan Exception Users ondermijnt het hele doel van Lockdown Mode; gebruik hiervoor bij voorkeur alleen specifieke service-accounts met minimale rechten.
- **Exception User toevoegen die geen ESXi-rechten heeft**: Een gebruiker in de Exception Users-lijst krijgt niet automatisch beheerrechten; het account moet als lokaal ESXi- of AD-account ook een rol op de host hebben.
- **Lockdown Mode lokaal via DCUI uitzetten en vergeten terug te zetten**: Na noodonderhoud via de DCUI blijft de host onbeveiligd staan als Lockdown Mode niet opnieuw via vCenter of Host Profiles wordt geactiveerd.

## Controle achteraf

- Een directe HTTPS-inlogpoging op de ESXi Host Client (`https://esxi01.lab.local/ui`) met `root` wordt geweigerd met een melding over Lockdown Mode.
- Beheer via vCenter blijft volledig functioneel en de PowerCLI-rapportage toont `lockdownNormal` op alle beoogde hosts.
- De `DCUI.Access`-instelling en Lockdown Mode zijn vastgelegd in het Host Profile zodat drift direct zichtbaar wordt.

---
id: virt-vsphere-raw-device-mapping-rdm-vs-vmdk
title: Raw Device Mapping (RDM) versus VMDK in vSphere: wanneer nodig en beperkingen bij snapshots
category: virtualisatie
subcategory: VMware vSphere
description: Technische vergelijking tussen VMFS VMDK, virtual RDM (vRDM) en physical RDM (pRDM), inclusief commando's voor aanmaken, inspectie en perennially-reserved instelling.
kind: reference
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, SAN, VMFS]
tags: [vsphere, rdm, vmdk, prdm, vrdm, vmkfstools, wsfc, snapshots, san, perennially-reserved]
wp: [B1-K2-W1, P2-K1-W2]
related: [esxi-datastores-vmfs-nfs, vsphere-vmfs-capaciteit-thin-provisioning, esxi-cli-esxcli-vim-cmd, virt-vsphere-iscsi-port-binding-multipathing]
status: practice
errorcodes: []
source: VMware vSphere Storage Guide | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gefundeerde keuze maken tussen een reguliere VMFS VMDK, een Virtual Compatibility RDM (vRDM) en een Physical Compatibility RDM (pRDM), en de operationele beperkingen en best practices (zoals `perennially-reserved`) correct toepassen.

## Architectuur en kernbegrippen

Een **Raw Device Mapping (RDM)** is een kleine mapping-file (`.vmdk`) op een VMFS-datastore die fungeert als proxy naar een volledige fysieke SAN-LUN. In **Virtual Compatibility Mode (vRDM)** virtualiseert de VMkernel de opslag en geeft alleen lees-/schrijfcommando's door; VMware-snapshots blijven hierbij werken. In **Physical Compatibility Mode (pRDM)** geeft ESXi vrijwel alle SCSI-commando's rechtstreeks door aan het gast-OS (behalve `REPORT LUNs`), waardoor array-specifieke software en fysiek-naar-virtuele MSCS/WSFC-clusters mogelijk zijn — maar vSphere-snapshots en klonen vervallen.

| Eigenschap | VMFS VMDK (standaard) | Virtual RDM (vRDM) | Physical RDM (pRDM) |
| --- | --- | --- | --- |
| VMware Snapshots | Ondersteund | Ondersteund | **Niet ondersteund** |
| Klonen & Templates | Ondersteund | Ondersteund | **Niet ondersteund** |
| Storage vMotion | Volledig ondersteund | Ondersteund (ook conversie naar VMDK) | Alleen mapping-file verplaatsen of converteren |
| SAN-beheeragent in gast-OS | Niet mogelijk | Niet mogelijk | Ondersteund (SCSI pass-through) |
| WSFC / MSCS clustering | Ondersteund via Clustered VMDK (VMFS 6) | Alleen binnen enkele host (cluster-in-a-box) | Ondersteund (ook cluster-across-boxes en P2V) |
| Beheercomplexiteit | Laag (aanbevolen standaard) | Gemiddeld (1 LUN per RDM) | Hoog (aparte LUN-reserveringen en back-upaanpak) |

## Configuratie en commando's

Zoek op de ESXi-host de exacte NAA-identifier van de ongebruikte SAN-LUN op die je als RDM wilt aanbieden:

```bash safe
esxcli storage core device list | grep -E "^naa\.|Display Name:|Size:"
```

Maak (indien niet via de vSphere Client) via CLI een pRDM (`-z`) of vRDM (`-r`) mapping-file aan met `vmkfstools` en controleer daarna het doel van de mapping:

```bash change admin
# Physical Compatibility Mode RDM (-z) aanmaken
vmkfstools -z /vmfs/devices/disks/naa.60002ac0000000000000001a00012345 /vmfs/volumes/DS-Prod-01/SQL01/SQL01-rdm-p.vmdk
```

```bash safe
# Mapping-details en onderliggende LUN opvragen
vmkfstools -q /vmfs/volumes/DS-Prod-01/SQL01/SQL01-rdm-p.vmdk
```

Markeer gedeelde WSFC/MSCS RDM-LUN's op **elke** ESXi-host die de LUN ziet als `perennially-reserved=true`. Zonder deze vlag wacht ESXi bij een reboot minutenlang per LUN op SCSI-3 Persistent Reservations van actieve cluster-nodes:

```bash change admin
esxcli storage core device setconfig -d naa.60002ac0000000000000001a00012345 --perennially-reserved=true
```

## Voorbeeld

Uitvoer van `vmkfstools -q` en de verificatie van de `perennially-reserved`-vlag op een pRDM-schijf:

```text output
Disk /vmfs/volumes/DS-Prod-01/SQL01/SQL01-rdm-p.vmdk is a Passthrough Raw Device Mapping
Maps to: vml.020001000060002ac0000000000000001a0001234556560000

   Is Perennially Reserved: true
```

## Veelvoorkomende fouten

- **pRDM kiezen voor prestatiewinst**: Op moderne vSphere-versies is er geen merkbaar prestatieverschil tussen VMDK en pRDM. Gebruik VMDK (of Clustered VMDK op VMFS 6 voor WSFC) tenzij pRDM technisch verplicht is.
- **Back-ups via vSphere Storage APIs (VADP) proberen op een pRDM**: Omdat pRDM geen VMware-snapshots ondersteunt, slaan agentless back-ups zoals Veeam de pRDM-schijf over of falen ze. Maak hiervoor in-guest agent-back-ups of array-snapshots.
- **`--perennially-reserved=true` vergeten bij gedeelde WSFC-RDM's**: Een host-reboot of storage-rescan kan hierdoor 15 tot 45 minuten vertraging oplopen door SCSI-reservatieconflicten.
- **Een RDM-LUN per ongeluk met VMFS formatteren**: Omdat een RDM-LUN zichtbaar is als ongebruikte schijf op hosts, kan een beheerder deze per ongeluk toevoegen als nieuwe VMFS-datastore en alle data overschrijven. Documenteer en label RDM-LUN's strikt op het SAN.

## Controle achteraf

- `vmkfstools -q <pad-naar-rdm.vmdk>` bevestigt het verwachte type (*Passthrough Raw Device Mapping* voor pRDM of *Non-passthrough* voor vRDM) en de juiste LUN.
- `esxcli storage core device list -d <naa-id> | grep -i "Perennially"` toont `Is Perennially Reserved: true` op alle hosts bij gedeelde cluster-RDM's.
- De back-upstrategie voor de VM houdt expliciet rekening met de snapshot-beperking van pRDM's.
