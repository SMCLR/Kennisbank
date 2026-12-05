---
id: spanning-tree-stp-rstp-uitleg
title: Spanning Tree Protocol (STP en RSTP): werking, poortrollen en beveiliging
category: netwerken
subcategory: Switching
description: Uitleg van STP (802.1D) en RSTP (802.1w): hoe Layer 2-lussen en broadcaststorms worden voorkomen, Root Bridge-verkiezing, poortrollen, convergentie en BPDU Guard.
kind: concept
platform: Platformonafhankelijk; CLI-voorbeelden voor Cisco IOS en Linux bridge
version: IEEE 802.1D (STP), IEEE 802.1w (RSTP), IEEE 802.1s (MSTP); Cisco PVST+/Rapid-PVST+
difficulty: gemiddeld
tech: [STP, RSTP, MSTP, Ethernet, Switching, Cisco IOS]
tags: [stp, rstp, mstp, pvst, rapid-pvst, spanning tree, spanning-tree, 802.1d, 802.1w, 802.1s, layer 2 loop, broadcast storm, bpdu, root bridge, root port, designated port, alternate port, portfast, bpdu guard, root guard, redundantie, switching]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-show-spanning-tree-lezen, etherchannel-lacp-link-aggregation, vlan-trunking-cisco-ios, cisco-l2-troubleshooting-diagnosepad, cisco-switch-hardening, netwerkontwerp-3-tier-collapsed-core]
rights: Privileged EXEC (enable) voor switchconfiguratie; geen rechten nodig voor concept
status: general
errorcodes: [ERR_DISABLE bpduguard, Root Inconsistent, MACFLAP]
source: IEEE 802.1 Working Group (802.1Q / STP en RSTP) | https://www.ieee802.org/1/ | official | niet live gecontroleerd (2026-12)
source: Cisco IOS Spanning Tree Documentatie (hoofdpagina) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een bedrijfsnetwerk koppel je switches vaak redundant aan elkaar met dubbele uplinks, zodat het netwerk blijft werken als een kabel of switch uitvalt. Zonder beveiliging veroorzaakt een fysieke ring op Layer 2 direct een **switching loop**: Ethernet-frames hebben geen TTL (Time to Live) zoals IP-pakketten. Broadcasts blijven eindeloos rondcirkelen (een **broadcast storm**), de MAC-adrestabel klappert voortdurend (**MAC flapping**) en switches raken binnen seconden overbelast.

**Spanning Tree Protocol (STP)** en de snellere opvolger **Rapid Spanning Tree Protocol (RSTP)** voorkomen lussen door automatisch één lusvrije logische boomstructuur te berekenen. Overtollige paden worden logisch geblokkeerd en pas actief gemaakt wanneer de primaire verbinding uitvalt.

## Wanneer gebruik je dit?

- Je ontwerpt of beheert een netwerk met meerdere switches en redundante uplinks (bijvoorbeeld 3-tier of collapsed core).
- Je wilt bepalen welke switch de **Root Bridge** wordt, in plaats van dat aan het toeval over te laten.
- Je onderzoekt een plotselinge netwerkvertraging, hoge CPU op switches of uitgeschakelde poorten door `bpduguard`.
- Je wilt begrijpen waarom een net aangesloten clientpoort zonder PortFast pas na 30 seconden een DHCP-adres krijgt.

## Hoe STP en RSTP een lusvrije boom bouwen

Switches wisselen elke 2 seconden **BPDU's** (Bridge Protocol Data Units) uit om de topologie in kaart te brengen. Het algoritme verloopt in drie vaste stappen:

1. **Kies één Root Bridge**: de switch met de laagste **Bridge ID (BID)** wint. De BID bestaat uit de prioriteit (standaard `32768`, instelbaar in stappen van `4096`), eventueel het VLAN-ID (Extended System ID) en het laagste MAC-adres van de switch.
2. **Kies één Root Port (RP) per niet-Root switch**: de poort met de laagste cumulatieve **padkosten (Root Path Cost)** naar de Root Bridge. Bij gelijke kosten wint achtereenvolgens de laagste zender-BID, de laagste zender-poort-ID en de laagste lokale poort-ID.
3. **Kies Designated Ports (DP) per netwerksegment**: op elke verbinding tussen switches wordt één kant Designated Port (de kant met het kortste pad naar de Root). Alle poorten op de Root Bridge zijn altijd Designated Ports. Overgebleven poorten gaan in een blokkerende rol (**Alternate** of **Backup**) om de lus te breken.

### Padkosten (IEEE)

| Linksnelheid | Korte padkost (802.1D-1998) | Lange padkost (802.1t / 802.1Q) |
|---|---|---|
| 10 Mbps | 100 | 2.000.000 |
| 100 Mbps | 19 | 200.000 |
| 1 Gbps | 4 | 20.000 |
| 10 Gbps | 2 | 2.000 |
| 40 Gbps / 100 Gbps | 1 (geen onderscheid meer) | 500 / 200 |

> [!TIP] Op moderne netwerken met 10G-, 25G- of 100G-uplinks verdient de lange padkostmethode (32-bits) de voorkeur, omdat bij korte kosten alle snelle links anders dezelfde waarde krijgen.

## Vergelijking: STP (802.1D) versus RSTP (802.1w) en varianten

Klassiek STP (IEEE 802.1D) vertrouwt op vaste timers (Hello 2 s, Forward Delay 15 s, Max Age 20 s). Daardoor duurt herstel na een linkbreuk vaak **30 tot 50 seconden**. RSTP (IEEE 802.1w, later opgenomen in IEEE 802.1Q) vervangt dat door een direct **Proposal/Agreement**-handdrukmechanisme op point-to-point-links, waardoor failover meestal binnen **1 tot 2 seconden** slaagt.

| Eigenschap | Klassiek STP (802.1D) | RSTP (802.1w / 802.1Q) | MSTP (802.1s) | Rapid-PVST+ (Cisco) |
|---|---|---|---|---|
| Convergentietijd | 30 tot 50 seconden | Vaak onder 1 tot 2 seconden | Onder 1 tot 2 seconden | Onder 1 tot 2 seconden |
| Poortstatussen | Disabled, Blocking, Listening, Learning, Forwarding | Discarding, Learning, Forwarding | Discarding, Learning, Forwarding | Discarding, Learning, Forwarding |
| Poortrollen | Root, Designated, Non-designated | Root, Designated, Alternate, Backup | Root, Designated, Alternate, Backup | Root, Designated, Alternate, Backup |
| Aantal instanties | Eén boom voor alle VLAN's (CST) | Eén boom voor alle VLAN's | Meerdere VLAN's gegroepeerd per instantie | Eén aparte RSTP-boom per VLAN |
| Standaard | Open (IEEE) | Open (IEEE) | Open (IEEE) | Cisco-specifiek |

### Poortrollen in RSTP

- **Root Port (RP)**: beste pad naar de Root Bridge (status: `Forwarding`).
- **Designated Port (DP)**: de doorsturende poort op een segment (status: `Forwarding`).
- **Alternate Port**: alternatief pad naar de Root Bridge via een andere switch; direct inzetbaar als de Root Port wegvalt (status: `Discarding`).
- **Backup Port**: tweede verbinding naar hetzelfde segment via een gedeeld medium/hub (status: `Discarding`).
- **Edge Port (PortFast)**: access-poort waarop een eindapparaat (pc, server, printer) zit en geen andere switch; gaat direct naar `Forwarding` zonder wachttijd en triggert geen Topology Change Notification (TCN) bij in- of uitpluggen.

## Configuratie en beveiliging in de praktijk

Zet altijd expliciet je core- of distributieswitches als primaire en secundaire Root Bridge in, schakel RSTP in en bescherm access-poorten met **PortFast (Edge)** en **BPDU Guard**.

Voorbeeld op een Cisco Catalyst core-switch (`SW-CORE-01`) voor VLAN 10 en 20:

```cisco change admin
configure terminal
spanning-tree mode rapid-pvst
spanning-tree vlan 10 root primary
spanning-tree vlan 20 root secondary
end
```

Voorbeeld van een beveiligde access-poort op een access-switch (`SW-ACC-01`) met PortFast en BPDU Guard, plus Root Guard op een poort richting een nevenlocatie waar nooit een Root Bridge mag ontstaan:

```cisco change admin
configure terminal
interface GigabitEthernet1/0/10
 description Werkplek-Kantoor
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpduguard enable
exit
interface GigabitEthernet1/0/22
 description Uplink-Testlab
 spanning-tree guard root
end
```

| Commando / maatregel | Werking |
|---|---|
| `spanning-tree mode rapid-pvst` | Schakelt snelle convergentie (RSTP per VLAN) in |
| `spanning-tree vlan 10 root primary` | Verlaagt de prioriteit (meestal naar `24576` of lager dan de huidige Root) |
| `spanning-tree portfast` | Markeer eindgebruikerspoort als Edge Port (direct Forwarding, geen TCN) |
| `spanning-tree bpduguard enable` | Zet de poort in `err-disabled` zodra er onverwacht een BPDU binnenkomt |
| `spanning-tree guard root` | Blokkeert een poort (`root-inconsistent`) als een aangesloten switch zich als betere Root meldt |

Op een Linux-host met een software-bridge controleer je de STP-status zonder iets te wijzigen:

```bash safe
ip -d link show type bridge
bridge link show
```

> [!VERIFIEER] Exacte STP-syntaxis verschilt per leverancier en IOS-versie. Op nieuwere Cisco IOS XE-switches gebruikt PortFast vaak `spanning-tree portfast edge`. Op Aruba/HPE, Juniper of UniFi heten de functies bijvoorbeeld `admin-edge-port` en `bpdu-protection`. Controleer de handleiding van het gebruikte platform.

## Voorbeelduitvoer

Voorbeelduitvoer van `show spanning-tree vlan 10` op access-switch `SW-ACC-01` (met `SW-CORE-01` als Root Bridge via `Gi1/0/24` en een redundante uplink `Gi1/0/23` in Alternate/Blocking):

```text output
VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    24586
             Address     0050.5600.0101
             Cost        4
             Port        24 (GigabitEthernet1/0/24)
             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec

  Bridge ID  Priority    32778  (priority 32768 sys-id-ext 10)
             Address     0050.5600.0205
             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec

Interface           Role Sts Cost      Prio.Nbr Type
------------------- ---- --- --------- -------- --------------------------------
Gi1/0/10            Desg FWD 4         128.10   P2p Edge
Gi1/0/23            Altn BLK 4         128.23   P2p
Gi1/0/24            Root FWD 4         128.24   P2p
```

Let op de som in `Priority`: `24586 = 24576 + 10` (VLAN-ID 10). `Gi1/0/10` toont `Edge`, wat bevestigt dat PortFast actief is. Zie ook het artikel over `show spanning-tree` lezen voor verdere analyse.

## Veelvoorkomende fouten

- **Root Bridge niet vastgelegd**: alle switches staan op standaardprioriteit `32768`. De oudste access-switch op een uithoek van het gebouw heeft vaak het laagste MAC-adres en wordt Root Bridge, waardoor al het verkeer omrijdt via smalle uplinks.
- **PortFast op een trunk tussen switches**: hierdoor kan tijdelijk een lus ontstaan tijdens het aansluiten van een kabel. Gebruik PortFast uitsluitend op poorten voor eindapparaten.
- **Onbeheerde miniswitch onder een bureau**: iemand sluit een eigen 5-poortsswitch aan met een lus. Zonder BPDU Guard (of loop-guard/storm-control) kan dit een hele afdeling platleggen. Met BPDU Guard gaat alleen die ene poort in `err-disabled`.
- **Geen DHCP-adres op nieuwe clientpoorten**: PortFast staat uit op klassiek STP; Windows of Linux geeft de DHCP Discover al op voordat de poort na 30 seconden `Forwarding` bereikt.
- **Poort blijft uit na BPDU Guard**: na het weghalen van de oorzaak moet een poort in `err-disabled` eerst hersteld worden met `shutdown` gevolgd door `no shutdown` (tenzij `errdisable recovery` is ingesteld).

## Controle achteraf

Voer op elke switch deze alleen-lezen controles uit:

```cisco safe
show spanning-tree summary
show spanning-tree root
show spanning-tree vlan 10
show interfaces status err-disabled
```

- Controleer of de beoogde core-switch de Root Bridge is voor elk VLAN (en bij HSRP/VRRP samenvalt met de actieve gateway voor dat VLAN).
- Controleer of elke uplink het type `P2p` heeft (full-duplex) en clientpoorten als `Edge` staan gemarkeerd.
- Test een geplande failover in een onderhoudsvenster door een primaire uplink los te koppelen en controleer dat de Alternate Port binnen enkele seconden `Root FWD` wordt.

> [!WAARSCHUWING] Wijzig de STP-modus (bijvoorbeeld van PVST naar MSTP) of Root-prioriteit op productieswitches altijd binnen een onderhoudsvenster. Een herberekening van de topologie kan een korte onderbreking van het netwerkverkeer veroorzaken.

---
id: etherchannel-lacp-link-aggregation
title: EtherChannel en LACP (Link Aggregation / 802.3ad / 802.1AX)
category: netwerken
subcategory: Switching
description: Meerdere fysieke netwerkpoorten bundelen tot één logische verbinding met Link Aggregation (LAG/EtherChannel) en LACP, inclusief load-balancing, compatibiliteitsregels en voorbeelden.
kind: concept
platform: Platformonafhankelijk; voorbeelden voor Cisco IOS, Linux Netplan en Windows Server
version: IEEE 802.1AX (voorheen 802.3ad); Ubuntu Netplan, Cisco IOS/IOS XE, Windows Server
difficulty: gemiddeld
tech: [LACP, EtherChannel, LAG, 802.1AX, Cisco IOS, Linux]
tags: [etherchannel, lacp, link aggregation, lag, 802.3ad, 802.1ax, port-channel, pagp, bonding, nic teaming, lbfo, load balancing, hashing, bundelen, uplink, redundantie, active, passive, mlag, vpc, netplan]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-etherchannel-lacp-configuratie, spanning-tree-stp-rstp-uitleg, vlan-trunking-cisco-ios, netwerkontwerp-3-tier-collapsed-core, bandbreedte-berekeningen, linux-netwerk-ip-ss-netplan]
rights: Beheerrechten (enable op switch, sudo op Linux, Administrator op Windows Server) voor configuratie
status: general
errorcodes: [EC-5-CANNOT_BUNDLE2, ERR_DISABLE channel-misconfig, LACP Partner not responding]
source: IEEE 802.1AX Link Aggregation (IEEE 802.1 Working Group) | https://www.ieee802.org/1/ | official | niet live gecontroleerd (2026-12)
source: Linux Kernel Documentation - Ethernet Bonding Driver | https://www.kernel.org/doc/html/latest/networking/bonding.html | official | niet live gecontroleerd (2026-12)
source: Netplan Documentation | https://netplan.readthedocs.io/ | official | niet live gecontroleerd (2026-12)
---

## Doel

Als je twee losse kabels tussen twee switches aansluit, blokkeert Spanning Tree (STP/RSTP) automatisch één van de twee om een lus te voorkomen. Je hebt dan wel redundantie, maar de helft van je poortcapaciteit ligt stil. Met **Link Aggregation** (ook **LAG**, **Port-Channel**, **Bonding**, **NIC Teaming** of bij Cisco **EtherChannel** genoemd) bundel je 2 tot 8 fysieke poorten tot **één logische interface**.

STP ziet de hele bundel als één enkele link. Daardoor zijn alle gekoppelde kabels tegelijk actief voor verkeer én vangt de bundel het uitvallen van een kabel of SFP-module naadloos op.

## Wanneer gebruik je dit?

- Je wilt uplinks tussen access-, distributie- en core-switches zowel redundant als breder maken (bijvoorbeeld `2 x 10 Gbps`).
- Je sluit een virtualisatiehost (ESXi, Proxmox, Hyper-V) of fileserver met meerdere netwerkkaarten aan op de switch voor hogere totale doorvoer en link-failover.
- Je wilt voorkomen dat STP één van de parallelle uplinks blokkeert.

## Protocollen en modi vergeleken

Om veilig een bundel te vormen zonder verkeersverlies of lussen, spreken beide kanten bij voorkeur een onderhandelingsprotocol af.

| Protocol | Standaard | Modi | Aanbeveling |
|---|---|---|---|
| **LACP** (IEEE 802.1AX / 802.3ad) | Open standaard (alle leveranciers) | `Active` (initieert) en `Passive` (wacht af) | **Standaardkeuze** in vrijwel elke omgeving |
| **PAgP** (Cisco) | Cisco-specifiek | `Desirable` en `Auto` | Alleen legacy Cisco-naar-Cisco |
| **Statisch (`On` / `mode 0`)** | Geen onderhandeling | Beide kanten geforceerd aan | Vermijden tenzij apparatuur geen LACP ondersteunt; hoog risico op lussen bij foutconfiguratie |

### Compatibiliteitsmatrix voor LACP

| Kant A | Kant B | Bundel actief? | Toelichting |
|---|---|---|---|
| `Active` | `Active` | Ja | Beide kanten sturen LACPDU's; meest robuuste keuze |
| `Active` | `Passive` | Ja | Kant A neemt initiatief, kant B antwoordt |
| `Passive` | `Passive` | **Nee** | Beide kanten wachten op elkaar; er ontstaat geen LAG |
| `Active` | `On` (statisch) | **Nee** | Mismatch; poorten worden vaak opgeschort of veroorzaken storing |

## Hoe load-balancing echt werkt (en het grootste misverstand)

Een bundel van `2 x 1 Gbps` levert een gecombineerde bandbreedte van `2 Gbps` op, maar **één enkele TCP-sessie** (bijvoorbeeld één SMB-bestandsoverdracht tussen één client en één server) gebruikt altijd maar **één fysieke kabel** (maximaal `1 Gbps`).

De switch of server bepaalt namelijk per **flow** via een hash-algoritme welke fysieke poort een pakket krijgt, zodat pakketten van dezelfde sessie niet door elkaar (out-of-order) aankomen. De bundel benut je dus optimaal zodra er **veel gelijktijdige verbindingen** lopen (veel gebruikers, VM's of sessies).

Veelgebruikte hash-methoden:

- `src-dst-mac`: kijkt alleen naar MAC-adressen (werkt slecht achter een router, want het router-MAC blijft steeds gelijk).
- `src-dst-ip`: verdeelt op bron- en doel-IP (goed voor routering en serververkeer).
- `layer3+4` (`src-dst-ip` + TCP/UDP-poorten): beste verdeling bij veel sessies tussen dezelfde twee servers of via NAT.

## Vereisten voor lidpoorten en MLAG

Alle fysieke poorten binnen één bundel moeten aan beide kanten identieke instellingen hebben:

- Dezelfde snelheid en duplex (bijvoorbeeld `1000 Mbps full-duplex`).
- Dezelfde switchport-modus (`access` met hetzelfde VLAN, of `trunk` met exact dezelfde toegestane VLAN's en native VLAN).
- Dezelfde MTU-grootte.

Standaard eindigen alle kabels van een LAG op dezelfde switch. Wil je ook tegen het uitvallen van een **hele switch** beveiligd zijn, dan gebruik je switch-stacking of **Multi-Chassis LAG (MLAG)** (zoals Cisco vPC of Aruba VSX), waarbij twee fysieke switches zich als één LACP-partner gedragen.

## Configuratievoorbeelden

### Linux-server met Netplan (Ubuntu Server)

Stel op een Linux-server (`SRV-APP01`) twee interfaces (`ens192` en `ens224`) in als LACP-bond (`bond0`) in `/etc/netplan/01-bond.yaml`:

```yaml change admin
network:
  version: 2
  ethernets:
    ens192: {}
    ens224: {}
  bonds:
    bond0:
      interfaces: [ens192, ens224]
      addresses: [10.10.20.15/24]
      routes:
        - to: default
          via: 10.10.20.1
      parameters:
        mode: 802.3ad
        lacp-rate: fast
        mii-monitor-interval: 100
        transmit-hash-policy: layer3+4
```

Toepassen met een automatische terugvaltimer (zodat je jezelf bij een fout niet buitensluit):

```bash change admin
sudo netplan try
```

| Parameter | Betekenis |
|---|---|
| `mode: 802.3ad` | Gebruikt dynamische LACP-onderhandeling |
| `lacp-rate: fast` | Vraagt LACPDU's elke 1 seconde in plaats van elke 30 seconden (snellere foutdetectie) |
| `mii-monitor-interval: 100` | Controleert elke 100 ms of de fysieke link nog up is |
| `transmit-hash-policy: layer3+4` | Verdeelt verkeer op IP-adressen en TCP/UDP-poorten |

### Cisco IOS en Windows Server (overzicht)

Op een Cisco-switch bundel je poorten in `Active`-modus (zie het aparte artikel voor de uitgebreide Cisco-configuratie en trunk-instellingen):

```cisco change admin
interface range GigabitEthernet1/0/23 - 24
 channel-group 1 mode active
exit
interface Port-channel1
 switchport mode trunk
```

Op Windows Server controleer je een bestaande NIC Team (LBFO) met PowerShell:

```powershell safe
Get-NetLbfoTeam
Get-NetLbfoTeamMember
```

> [!VERIFIEER] Op Windows Server met Hyper-V (vanaf Windows Server 2016/2022) wordt voor virtuele switches **Switch Embedded Teaming (SET)** gebruikt in plaats van klassiek LBFO; SET werkt met Switch Independent-modus en gebruikt geen LACP. Controleer op Cisco-switches de exacte hash-opdracht (`port-channel load-balance`) per platform.

## Voorbeelduitvoer

Voorbeelduitvoer van `cat /proc/net/bonding/bond0` op `SRV-APP01` met twee actieve 1 Gbps LACP-links naar `SW-CORE-01`:

```text output
Ethernet Channel Bonding Driver: v6.8.0

Bonding Mode: IEEE 802.3ad Dynamic link aggregation
Transmit Hash Policy: layer3+4 (1)
MII Status: up
MII Polling Interval (ms): 100
LACP active: on
LACP rate: fast
Aggregator ID: 1
Number of ports: 2

Slave Interface: ens192
MII Status: up
Speed: 1000 Mbps
Duplex: full
Aggregator ID: 1

Slave Interface: ens224
MII Status: up
Speed: 1000 Mbps
Duplex: full
Aggregator ID: 1
```

Beide interfaces hebben `MII Status: up` en dezelfde `Aggregator ID: 1`: dat bewijst dat ze samen in één actieve LACP-bundel zitten.

## Veelvoorkomende fouten

- **Beide kanten op `Passive`**: de link blijft fysiek `up`, maar LACP onderhandelt nooit een bundel. Gebruik aan minstens één kant (liefst beide) `Active`.
- **Statisch (`On`) aan de ene kant en LACP aan de andere kant**: de switch zet poorten in `suspended` of `err-disabled`, of er ontstaat pakketverlies.
- **Ongelijke VLAN- of trunklijst op fysieke poorten**: als één poort een extra VLAN toestaat, weigert de switch die poort te bundelen (`EC-5-CANNOT_BUNDLE2`). Pas trunkinstellingen daarom altijd aan op de logische `Port-channel`-interface, niet op losse poorten.
- **LACP geconfigureerd op de server, maar niet op de switch**: verkeer valt weg zodra de server LACP activeert. Configureer eerst de switch (of via console/out-of-band beheer).
- **Verwachten dat één kopieeractie dubbele snelheid haalt**: één sessie blijft gebonden aan de snelheid van één fysieke link.

## Controle achteraf

Controleer op Linux of alle poorten actief zijn en dezelfde Aggregator ID delen:

```bash safe
cat /proc/net/bonding/bond0
ip -br link show
```

Controleer op Cisco IOS de bundelstatus (`(SU)` voor Layer 2 of `(RU)` voor Layer 3, en `(P)` bij elke lidpoort):

```cisco safe
show etherchannel summary
show lacp neighbor
show etherchannel load-balance
```

Test de redundantie door één kabel van de bundel los te trekken terwijl een continue `ping` draait: de verbinding moet zonder (of met hooguit één gemist pakket) blijven doorlopen.

---
id: fhrp-hsrp-vrrp-gateway-redundantie
title: FHRP: HSRP, VRRP en GLBP voor redundante standaardgateways
category: netwerken
subcategory: Redundantie
description: Hoe First Hop Redundancy Protocols (HSRP, VRRP, GLBP en CARP) een virtuele standaardgateway bieden zodat clients online blijven als een router of firewall uitvalt.
kind: concept
platform: Platformonafhankelijk; voorbeelden voor Linux (keepalived), Cisco IOS en BSD/firewalls
version: VRRPv2 (RFC 3768), VRRPv3 (RFC 5798), Cisco HSRPv1/v2, GLBP, CARP
difficulty: gemiddeld
tech: [FHRP, HSRP, VRRP, GLBP, CARP, Keepalived, Cisco IOS]
tags: [fhrp, hsrp, vrrp, glbp, carp, gateway redundantie, default gateway, vip, virtueel ip, virtual mac, active standby, master backup, preempt, tracking, failover, high availability, keepalived, gratuite arp, garp]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-hsrp-configuratie-verificatie, spanning-tree-stp-rstp-uitleg, cisco-ip-sla-track-concept, cisco-layer3-switch-ip-routing-svi, high-availability-beschikbaarheid-sla-rekenen, opnsense-pfsense-basisconfiguratie]
rights: Root/sudo (Linux) of Privileged EXEC (router/switch) voor configuratie
status: general
errorcodes: [HSRP-5-STATECHANGE, VRRP state transition, Duplicate IP address]
source: RFC 5798 Virtual Router Redundancy Protocol (VRRP) Version 3 | https://www.rfc-editor.org/rfc/rfc5798 | official | niet live gecontroleerd (2026-12)
source: Keepalived Documentation | https://www.keepalived.org/manpage.html | official | niet live gecontroleerd (2026-12)
source: Cisco IOS First Hop Redundancy Protocols (hoofdpagina) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een client op een LAN heeft maar één **standaardgateway (default gateway)** in zijn IP-configuratie staan. Als die router, Layer 3-switch of firewall uitvalt, verliezen alle werkplekken en servers in dat VLAN direct hun verbinding met andere subnetten en het internet — zelfs als er een tweede router naast staat.

Een **First Hop Redundancy Protocol (FHRP)** lost dit op door twee of meer routers samen één **virtueel IP-adres (VIP)** en één **virtueel MAC-adres (vMAC)** te laten delen. Clients gebruiken het VIP (bijvoorbeeld `10.10.10.1`) als gateway. Valt de actieve router uit, dan neemt de reserve-router het VIP en vMAC binnen enkele seconden automatisch over, zonder dat je iets op clients hoeft aan te passen.

## Wanneer gebruik je dit?

- Je ontwerpt een kantoor- of servernetwerk met hoge beschikbaarheid (twee core-switches of twee firewalls in HA-opstelling).
- Je wilt onderhoud uitvoeren (firmware-update of herstart) op de primaire router zonder dat gebruikers hun netwerkverbinding kwijtraken.
- Je wilt de verkeersbelasting per VLAN verdelen over twee routers (bijvoorbeeld router 1 actief voor VLAN 10, router 2 actief voor VLAN 20).

## Hoe FHRP werkt

1. **Echte IP's plus één VIP**: `RTR-GW-01` krijgt eigen IP `10.10.10.2`, `RTR-GW-02` krijgt `10.10.10.3`. Samen beheren ze het gedeelde VIP `10.10.10.1`.
2. **Verkiezing via prioriteit**: de router met de hoogste **prioriteit** (bij gelijke prioriteit: het hoogste fysieke IP-adres) wordt **Active** (HSRP) of **Master** (VRRP).
3. **ARP en virtueel MAC**: alleen de actieve router beantwoordt ARP-verzoeken voor `10.10.10.1` met het virtuele MAC-adres.
4. **Heartbeats en failover**: de actieve router stuurt periodiek hello-berichten (standaard elke 1 tot 3 seconden). Blijven die uit (hold/dead timer verstreken), dan neemt de Standby/Backup-router het VIP en vMAC over en stuurt een **Gratuitous ARP (GARP)** zodat switches direct hun MAC-adrestabel bijwerken naar de nieuwe poort.

## Vergelijking: HSRP, VRRP, GLBP en CARP

| Eigenschap | HSRP (v1 / v2) | VRRP (v2 / v3) | GLBP | CARP |
|---|---|---|---|---|
| Standaard | Cisco-specifiek | Open standaard (RFC 3768 / 5798) | Cisco-specifiek | Open (OpenBSD / FreeBSD) |
| Rollen | Active / Standby | Master / Backup | AVG + max. 4 AVF's | Master / Backup |
| Verkeersverdeling | Active/Standby per groep | Active/Standby per groep | Active/Active binnen één subnet | Active/Standby per VIP |
| Transport | UDP 1985 (`224.0.0.2` of `224.0.0.102`) | IP-protocol 112 (`224.0.0.18` / `ff02::12`) | UDP 3222 (`224.0.0.102`) | IP-protocol 112 (`224.0.0.18`, versleuteld) |
| Standaardprioriteit | 100 (hoogste wint) | 100 (hoogste wint; 255 = eigenaar VIP) | 100 | Advskew (laagste wint) |
| Preempt standaard | Uit (handmatig aanzetten) | Aan | Uit voor AVG | Aan |
| Virtueel MAC (IPv4) | `0000.0c07.acXX` (v1) / `0000.0c9f.fXXX` (v2) | `0000.5e00.01XX` | `0007.b400.XXYY` | `0000.5e00.01XX` |
| Typisch gebruik | Cisco-netwerken | Multi-vendor routers, Linux (`keepalived`) | Cisco-omgevingen met load-sharing | OPNsense, pfSense, OpenBSD |

## Belangrijke ontwerpprincipes

- **Preemption en vertraging**: met *preemption* neemt de herstelde primaire router de actieve rol automatisch weer terug. Stel bij voorkeur een **preempt delay** in (bijvoorbeeld 30 tot 60 seconden), zodat de router eerst volledig opgestart is en zijn routeringstabel (OSPF/BGP) heeft opgebouwd voordat hij het verkeer weer overneemt.
- **Uplink tracking**: als de WAN-uplink van `RTR-GW-01` uitvalt terwijl zijn LAN-poort nog `up` is, blijft hij zonder tracking de actieve gateway en verdwijnt al het internetverkeer in een zwart gat. Met interface- of IP SLA-tracking verlaagt de router zijn eigen prioriteit (bijvoorbeeld `-30`) zodra de uplink wegvalt, zodat `RTR-GW-02` direct overneemt.
- **Uitlijnen met Spanning Tree (STP)**: maak de actieve HSRP/VRRP-gateway voor VLAN 10 ook de STP Root Bridge voor VLAN 10. Zo loopt verkeer van clients direct naar de actieve gateway zonder onnodige omweg over de inter-switch link.

## Configuratievoorbeeld: VRRP op Linux met Keepalived

Voor Cisco-specifieke HSRP-configuratie bestaat een apart naslagartikel (`cisco-hsrp-configuratie-verificatie`). Hieronder zie je hoe je VRRP op twee Linux-gateways of reverse proxies instelt met `keepalived` (`/etc/keepalived/keepalived.conf` op `RTR-GW-01`):

```ini change admin
vrrp_instance VI_VLAN10 {
    state MASTER
    interface eth0
    virtual_router_id 10
    priority 120
    advert_int 1
    authentication {
        auth_type PASS
        auth_pass LabVrrp99
    }
    virtual_ipaddress {
        10.10.10.1/24
    }
}
```

Op de back-upnode (`RTR-GW-02`) gebruik je exact dezelfde `virtual_router_id 10` en `virtual_ipaddress`, maar stel je `state BACKUP` en `priority 100` in.

| Instelling | Betekenis |
|---|---|
| `virtual_router_id 10` | Groepsnummer (1–255); moet op Master en Backup identiek zijn |
| `priority 120` | Hogere waarde wint de verkiezing boven `100` |
| `advert_int 1` | Interval van 1 seconde voor VRRP-advertenties |
| `virtual_ipaddress` | Het gedeelde VIP dat alleen actief op de Master-interface verschijnt |

Dienst herladen en status op Linux bekijken:

```bash change admin
sudo systemctl enable --now keepalived
```

```bash safe
ip -br addr show dev eth0
systemctl status keepalived --no-pager
```

> [!VERIFIEER] In VRRPv3 (RFC 5798) maakt de oude plaintext-authenticatie uit VRRPv2 geen deel meer uit van het protocol. Controleer bij `keepalived` (versie 2.x) en bij netwerkapparatuur of je VRRPv2 of VRRPv3 gebruikt en stel beide nodes gelijk in.

## Voorbeelduitvoer

Voorbeelduitvoer van `show standby brief` op een Cisco Layer 3-switch (`SW-CORE-01`) die Active is voor VLAN 10 en Standby voor VLAN 20 (load-sharing per VLAN):

```text output
                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Vl10        10   120 P Active  local           10.10.10.3      10.10.10.1
Vl20        20   100 P Standby 10.10.20.2      local           10.10.20.1
```

De `P` bevestigt dat preemption aan staat. `SW-CORE-01` is actief voor `10.10.10.1` en fungeert als reserve voor `10.10.20.1`.

## Veelvoorkomende fouten

- **Split-brain (twee Active/Master routers tegelijk)**: een lokale firewall blokkeert IP-protocol 112 (VRRP) of UDP 1985 (HSRP), of de trunk tussen beide switches laat het VLAN niet door. Beide routers zien elkaars hello's niet en claimen allebei het VIP, wat ernstig pakketverlies geeft.
- **Geen uplink tracking ingesteld**: de WAN-lijn van de primaire router valt uit, maar omdat de LAN-interface nog actief is blijft hij Master. Clients verliezen internet terwijl de back-upverbinding onbenut blijft.
- **Verkeerde gateway in DHCP-scope**: de DHCP-server deelt het fysieke IP van router 1 (`10.10.10.2`) uit in plaats van het VIP (`10.10.10.1`). Bij uitval van router 1 werkt failover dan helemaal niet.
- **HSRP-versie mismatch**: router 1 draait HSRPv1 (`224.0.0.2`) en router 2 draait HSRPv2 (`224.0.0.102`). Ze vinden elkaar niet en worden beide Active.
- **Preemption zonder vertraging**: een herstartende router claimt direct de actieve rol voordat OSPF of BGP routes heeft geleerd, waardoor verkeer 10 tot 20 seconden wordt gedropt.

## Controle achteraf

Controleer op Cisco-apparatuur:

```cisco safe
show standby brief
show vrrp brief
```

Controleer op een Windows-client dat de DHCP-gateway het VIP is en het ARP-adres overeenkomt met het virtuele MAC:

```cmd safe
ipconfig
arp -a 10.10.10.1
```

Voer tijdens een onderhoudsmoment een echte failover-test uit: laat een continue `ping -t 198.51.100.10` lopen vanaf een client, schakel de primaire uplink of router uit en verifieer dat het verkeer binnen enkele seconden herstelt zonder dat het gateway-IP op de client verandert.

---
id: firewall-zones-dmz-stateful-nat
title: Firewall-architectuur: zones, DMZ, stateful inspectie en NAT
category: netwerken
subcategory: Firewall
description: Praktische uitleg van moderne firewallconcepten: stateful inspectie versus stateless filters, beveiligingszones en DMZ-ontwerp, SNAT/DNAT en veelvoorkomende valkuilen.
kind: concept
platform: Platformonafhankelijk (OPNsense, pfSense, Fortinet, Palo Alto, Cisco, Linux nftables)
version: Algemeen concept; exacte regelvolgorde en termen verschillen per leverancier
difficulty: gemiddeld
tech: [Firewall, DMZ, NAT, Stateful Inspection, NGFW, Segmentatie]
tags: [firewall, zones, dmz, wan, lan, stateful, stateless, packet filter, ngfw, nat, snat, dnat, port forwarding, masquerade, nat reflection, default deny, implicit deny, asymmetrische routering, state table, segmentatie]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [opnsense-pfsense-basisconfiguratie, arp-nat-pat-uitleg, cisco-acl-standaard-uitgebreid, zero-trust-netwerksegmentatie-microsegmentatie, linux-nftables-iptables-basis, windows-firewall-regels]
rights: Geen rechten nodig voor concept; beheerrechten vereist voor firewallbeheer en state-inspectie
status: general
errorcodes: [Default deny rule, Asymmetric routing drop, State table full]
source: NIST SP 800-41 Rev. 1 Guidelines on Firewalls and Firewall Policy | https://csrc.nist.gov/publications/detail/sp/800-41/rev-1/final | official | niet live gecontroleerd (2026-12)
source: RFC 2663 IP Network Address Translator (NAT) Terminology and Considerations | https://www.rfc-editor.org/rfc/rfc2663 | official | niet live gecontroleerd (2026-12)
---

## Doel

Een netwerkfirewall is het centrale controlepunt tussen netwerken met verschillende vertrouwensniveaus. In plaats van per los IP-adres te bedenken wat wel en niet mag, groepeer je netwerken in **beveiligingszones** (zoals WAN, DMZ, LAN en SERVERS) en pas je daar **stateful inspectie** en **NAT** op toe. Goed begrip van deze bouwstenen voorkomt gevaarlijke "any-to-any"-regels en maakt het oplossen van geblokkeerd verkeer veel sneller.

## Wanneer gebruik je dit?

- Je ontwerpt de scheiding tussen publiek bereikbare diensten (webserver, reverse proxy, mailrelay) en het interne bedrijfsnetwerk.
- Je moet firewallregels en port-forwardings (DNAT) opstellen op een appliance zoals OPNsense, pfSense, FortiGate of een Linux-gateway.
- Je onderzoekt waarom een verbinding wel aankomt op de server maar het antwoord wordt tegengehouden.

## Stateless, Stateful en Next-Generation Firewall (NGFW)

| Type | Werking | Retourverkeer | Typische toepassing |
|---|---|---|---|
| **Stateless packet filter** | Controleert elk pakket los op IP, protocol en poort (bijv. standaard/extended Cisco ACL) | Moet je expliciet in omgekeerde richting toestaan | Snelle basisfiltering op routers en L3-switches |
| **Stateful firewall** | Houdt actieve sessies bij in een **state table** (5-tuple: bron-IP, bronpoort, doel-IP, doelpoort, protocol + status) | Antwoordverkeer van een toegestane sessie mag automatisch terug | Standaard voor perimeter- en zone-firewalls (OPNsense, pfSense, nftables) |
| **Next-Generation Firewall (NGFW)** | Stateful inspectie uitgebreid met L7-applicatieherkenning, IPS/IDS, gebruikersidentiteit en TLS-inspectie | Automatisch via state table plus diepe inspectie | Bedrijfsperimeter en strenge interne segmentatie |

De gouden regel op elke stateful firewall is **Default Deny** (Implicit Deny): alles wat niet expliciet is toegestaan, wordt aan het einde van de regellijst geblokkeerd en bij voorkeur gelogd.

## Beveiligingszones en DMZ-ontwerp

Een **DMZ (Demilitarized Zone)** is een afgeschermde bufferzone voor servers die vanaf het internet bereikbaar moeten zijn (zoals een reverse proxy of publieke webserver). Mocht een aanvaller een server in de DMZ overnemen, dan voorkomt de firewall dat de aanvaller vrij toegang heeft tot het interne LAN of Active Directory.

```text output
                    [ Internet / WAN ]
                            |
                     [ FW-EDGE-01 ]
              +-------------+-------------+-------------+
              |                           |             |
      [ Zone: DMZ ]               [ Zone: LAN ]  [ Zone: SERVERS ]
     172.16.50.0/24               10.10.10.0/24   10.10.20.0/24
  (SRV-PROXY01: .10)             (Werkplekken)   (DC, DB, Files)
```

### Basisverkeersmatrix voor een klassieke DMZ

| Bronzone | Doelzone | Standaardbeleid | Toelichting |
|---|---|---|---|
| `WAN` | `DMZ` | Alleen specifieke poorten | Bijv. alleen TCP 443 naar `172.16.50.10` (`SRV-PROXY01`) |
| `WAN` | `LAN` / `SERVERS` | **Blokkeren** | Nooit direct interne servers op het internet publiceren |
| `DMZ` | `WAN` | Beperkt toestaan | Alleen noodzakelijk uitgaand verkeer (bijv. OS-updates, DNS) |
| `DMZ` | `LAN` / `SERVERS` | **Blokkeren** (uiterste uitzondering smal openen) | Alleen strikt noodzakelijke applicatiepoort naar één backend; geen SMB, RDP of volledig AD-verkeer |
| `LAN` | `DMZ` | Gericht toestaan | Gebruikers naar webdienst (443); beheer alleen vanaf beheer-VLAN (`MGMT`) |
| `LAN` | `SERVERS` | Gericht toestaan | Alleen benodigde diensten (DNS, AD, SMB, applicatiepoorten) volgens least privilege |
| `LAN` | `WAN` | Toestaan (eventueel gefilterd) | Uitgaand internetverkeer via SNAT/PAT |

> [!WAARSCHUWING] Plaats een server in de DMZ niet zomaar als gewoon domeinlid in het interne Active Directory-domein. Een gecompromitteerde DMZ-server biedt dan via LDAP, Kerberos en SMB een directe opstap naar het hele bedrijfsnetwerk.

## NAT-vormen op een firewall

Naast basis-PAT (zie het artikel over ARP en NAT/PAT) kom je op firewalls vier concrete NAT-termen tegen:

| Term | Richting | Wat wordt vertaald? | Voorbeeld |
|---|---|---|---|
| **SNAT (Source NAT / Outbound NAT / Masquerade)** | Uitgaand (`LAN` -> `WAN`) | Bron-IP (en vaak bronpoort) | `10.10.10.42:51234` -> `198.51.100.2:51234` |
| **DNAT (Destination NAT / Port Forwarding)** | Inkomend (`WAN` -> `DMZ`) | Doel-IP (en optioneel doelpoort) | `198.51.100.2:443` -> `172.16.50.10:443` |
| **1:1 NAT (Static NAT)** | Tweerichtingsverkeer | Eén publiek IP vast gekoppeld aan één privé-IP | `198.51.100.5` <-> `172.16.50.20` |
| **NAT Reflection (Hairpin NAT)** | `LAN` -> eigen WAN-IP -> `DMZ` | Zowel doel- als bron-IP herschreven | Interne client benadert publieke DNS-naam via het WAN-IP |

> [!TIP] Geef bij interne toegang tot eigen webdiensten in de DMZ de voorkeur aan **Split-Horizon DNS** (intern lost `portal.contoso.local` of `portal.example.com` direct op naar `172.16.50.10`) boven NAT Reflection. Split-Horizon DNS houdt verkeer efficiënter en behoudt het echte bron-IP van interne gebruikers in webserverlogs.

### Volgorde van NAT en firewallregels

Een klassieke bron van fouten is de vraag of je in de firewallregel het **publieke WAN-IP** of het **interne DMZ-IP** invult als doel bij een port-forwarding:

- Op **OPNsense, pfSense (pf) en Linux (nftables/iptables PREROUTING)**: DNAT gebeurt **vóór** de filterregel. In de firewallregel op WAN zet je dus het **interne DMZ-IP** (`172.16.50.10`) als doel.
- Op sommige andere enterprise firewalls (zoals oudere Cisco ASA of bepaalde policy-weergaven): je verwijst soms naar het pre-NAT-adres of een NAT-object.

> [!VERIFIEER] De exacte verwerkingsvolgorde tussen DNAT, routering en filterregels verschilt per firewallplatform. Controleer altijd de pakketstroomdiagrammen in de documentatie van de gebruikte leverancier.

## State table inspecteren op Linux en BSD

Op een Linux-firewall of -router met `conntrack-tools` bekijk je live sessies in de state table:

```bash safe admin
sudo conntrack -L -p tcp --dport 443
```

Op een FreeBSD-gebaseerde firewall (zoals OPNsense of pfSense) bekijk je de `pf`-state table:

```bash safe admin
pfctl -ss | grep 172.16.50.10
```

## Voorbeelduitvoer

Voorbeelduitvoer van een `pf`-state table op `FW-EDGE-01` bij een HTTPS-verbinding vanaf externe client `203.0.113.55` naar publiek WAN-IP `198.51.100.2:443`, vertaald (DNAT) naar `SRV-PROXY01` (`172.16.50.10:443`):

```text output
vtnet0 tcp 172.16.50.10:443 (198.51.100.2:443) <- 203.0.113.55:54812 ESTABLISHED:ESTABLISHED
vtnet2 tcp 203.0.113.55:54812 -> 172.16.50.10:443 ESTABLISHED:ESTABLISHED
```

De eerste regel toont de inkomende sessie op WAN (`vtnet0`) inclusief de vertaling van `198.51.100.2:443` naar `172.16.50.10:443`. De tweede regel toont de doorgestuurde sessie naar de DMZ-interface (`vtnet2`). Beide staan op `ESTABLISHED:ESTABLISHED`.

## Veelvoorkomende fouten

- **Asymmetrische routering**: een client bereikt een server via de firewall, maar de server stuurt het antwoord direct via een L3-switch terug zonder langs de firewall te gaan. De firewall ziet alleen de TCP `SYN` (geen `SYN-ACK`) en laat vervolgpakketten vallen. Zorg altijd voor symmetrische paden langs stateful firewalls.
- **DNAT aangemaakt zonder filterregel**: de port-forwarding vertaalt het adres, maar zonder bijbehorende `allow`-regel op de WAN-interface blokkeert de default deny het verkeer alsnog.
- **Te ruime regel boven een specifieke blokkeerregel**: firewalls lezen regels van boven naar beneden (first match wins). Een brede `LAN -> Any` boven een `LAN -> MGMT deny` maakt de blokkade krachteloos.
- **Vergeten van tijdelijke testregels**: een tijdens troubleshooting gemaakte `permit any any` blijft staan en vormt een ernstig beveiligingslek.
- **Geen logging op de default deny**: zonder logregels op geblokkeerd verkeer blijft het bij storingen gissen welke poort of regel blokkeert.

## Controle achteraf

- Test vanaf een client buiten de doelzone zowel een **toegestane** als een **geweigerde** poort (bijvoorbeeld met `Test-NetConnection -ComputerName 172.16.50.10 -Port 443` en `-Port 3389`).
- Controleer in de firewall-live logs of toegestane sessies op de juiste regel matchen en ongewenst verkeer op de `Default deny` landt.
- Controleer of de DMZ-server geen ongeautoriseerde verbinding kan opzetten richting `LAN` of `SERVERS`.
- Documenteer elke regel met bron, doel, poort, eigenaar en zakelijke reden (change- of ticketnummer).

---
id: opnsense-pfsense-basisconfiguratie
title: OPNsense en pfSense: basisconfiguratie van een open-source firewall
category: netwerken
subcategory: Firewall
description: Stapsgewijze basisinrichting van een OPNsense- of pfSense-firewall: interfaces, LAN/WAN/DMZ, aliassen, firewallregels, NAT, Unbound DNS, DHCP en configuratieback-up.
kind: procedure
platform: OPNsense (FreeBSD) en pfSense CE/Plus (FreeBSD)
version: OPNsense 24.x/25.x en pfSense CE 2.7.x; menupaden en standaardinstellingen kunnen per versie wijzigen
difficulty: gemiddeld
tech: [OPNsense, pfSense, FreeBSD, pf, Firewall, VLAN, NAT, DHCP]
tags: [opnsense, pfsense, firewall, freebsd, pf, pfctl, wan, lan, opt1, dmz, vlan, aliases, firewall rules, nat, port forward, unbound, dns, dhcp, config.xml, backup, basisconfiguratie, hardening]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [firewall-zones-dmz-stateful-nat, wireguard-openvpn-ipsec-vergelijking, arp-nat-pat-uitleg, vlan-trunking-cisco-ios, fhrp-hsrp-vrrp-gateway-redundantie, backup-herstelprocedure]
rights: Beheerdersaccount (root/admin) op console en webinterface
status: practice
errorcodes: [Default deny / state violation rule, Block private networks, Anti-Lockout]
source: OPNsense Official Documentation | https://docs.opnsense.org/ | official | niet live gecontroleerd (2026-12)
source: Netgate pfSense Documentation | https://docs.netgate.com/pfsense/en/latest/ | official | niet live gecontroleerd (2026-12)
---

## Doel

OPNsense en pfSense zijn veelgebruikte open-source firewalls gebaseerd op FreeBSD en het stateful packetfilter **pf**. Ze draaien zowel op fysieke appliances als in virtuele machines (Hyper-V, VMware, Proxmox) en zijn ideaal voor mkb-netwerken, filialen en realistische stage- en examenoefenomgevingen. Deze procedure brengt een vers geïnstalleerde firewall naar een veilige, werkbare basisconfiguratie met WAN, LAN en een gesegmenteerde DMZ.

## Wanneer gebruik je dit?

- Je zet een nieuwe perimeterfirewall op voor een klein kantoor, labomgeving of virtuele testopstelling.
- Je wilt de verschillen en overeenkomsten tussen OPNsense en pfSense snel paraat hebben tijdens installatie en beheer.
- Je wilt een bestaande OPNsense- of pfSense-configuratie gestructureerd controleren op veelgemaakte fouten.

## OPNsense versus pfSense in het kort

| Kenmerk | OPNsense | pfSense (CE / Plus) |
|---|---|---|
| Basis | FreeBSD + `pf` | FreeBSD + `pf` |
| Webinterface | Moderne zoekbare zijbalk, ingebouwde REST-API | Klassieke bovenbalk, veel bekende menu's uit de praktijk |
| Releasecyclus | Twee grote releases per jaar (bijv. 24.7, 25.1) + regelmatige updates | Minder frequente grote releases (CE 2.7.x / Plus) |
| Configuratieopslag | Eén XML-bestand (`/conf/config.xml`) | Eén XML-bestand (`/cf/conf/config.xml`) |
| HA / Failover | CARP + `pfsync` + XMLRPC-sync | CARP + `pfsync` + XMLRPC-sync |

## Basisconfiguratie stap voor stap

In dit voorbeeld richten we `FW-EDGE-01` in met drie netwerkinterfaces: `vtnet0` (WAN via DHCP of statisch publiek IP), `vtnet1` (LAN `10.10.10.1/24`) en `vtnet2` (DMZ `172.16.50.1/24`).

### Stap 1: Interfaces toewijzen via de console

1. Start de firewall op met minstens twee netwerkkaarten (WAN en LAN). Gebruik in een VM bij voorkeur VirtIO- of VMXNET3-adapters.
2. Log in op de lokale console en kies optie **1 (Assign interfaces)** om `WAN` en `LAN` aan de juiste fysieke/virtuele adapters te koppelen (let op het MAC-adres als je twijfelt welke NIC bij welk netwerk hoort).
3. Kies optie **2 (Set interface IP address)** voor `LAN`:
   - IPv4-adres: `10.10.10.1`, subnetmasker: `24` (`255.255.255.0`).
   - Laat de upstream gateway op LAN **leeg** (alleen WAN krijgt een default gateway!).
   - Schakel desgewenst de DHCP-server op LAN in (bijvoorbeeld bereik `10.10.10.100` tot `10.10.10.200`).

### Stap 2: Eerste login en basis-hardening via de Web GUI

1. Verbind een beheer-pc met het LAN-netwerk en open `https://10.10.10.1` in de browser.
2. Rond de eerste wizard af en stel direct in:
   - **Hostname en domein**: `FW-EDGE-01` en `lab.local`.
   - **Tijdzone en NTP**: `Europe/Amsterdam` en betrouwbare NTP-servers (belangrijk voor logs en TLS/VPN).
   - **Beheerderswachtwoord**: wijzig direct het standaardwachtwoord (`opnsense` / `pfsense`), of maak een eigen persoonlijk beheeraccount aan en schakel het standaard `root`/`admin`-account voor webtoegang uit.
3. Controleer bij **System -> Settings -> Administration** (OPNsense) of **System -> Advanced -> Admin Access** (pfSense):
   - Web GUI uitsluitend via **HTTPS** en alleen bereikbaar op `LAN` of `MGMT`, nooit op `WAN`.
   - Laat de **Anti-Lockout Rule** actief totdat je zeker weet dat je eigen beheerregel op LAN/MGMT werkt.
   - Schakel SSH alleen in indien nodig en beperk dit tot het beheernetwerk met SSH-sleutels.

### Stap 3: WAN-instellingen en RFC 1918-valkuil

Controleer op de `WAN`-interface de twee bekende beveiligingsvinkjes:

- **Block private networks (RFC 1918)** (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`): **AAN** op een directe publieke internetlijn. **UIT** in een lab of achter een providermodem (dubbele NAT) waarbij de WAN zelf een `192.168.x.x`- of `10.x.x.x`-adres krijgt!
- **Block bogon networks**: **AAN** op publieke WAN-verbindingen.

### Stap 4: Extra zone of VLAN toevoegen (bijvoorbeeld DMZ)

1. Wijs de derde NIC (`vtnet2`) of een 802.1Q-VLAN (bijvoorbeeld VLAN 50 op de LAN-trunk) toe als nieuwe interface.
2. Open de nieuwe interface, vink **Enable Interface** aan, geef de naam `DMZ` en stel statisch IPv4 `172.16.50.1/24` in (zonder gateway).
3. Besef dat een nieuwe interface op OPNsense en pfSense standaard **geen enkele pass-regel** heeft: al het verkeer vanuit `DMZ` wordt direct door de onzichtbare Default Deny geblokkeerd totdat je regels aanmaakt.

### Stap 5: Aliassen en firewallregels opzetten

Maak eerst **Aliases** aan (bijvoorbeeld `ALIAS_RFC1918` met `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, en `ALIAS_WEB_PORTS` met `80`, `443`). Aliassen maken je regellijst leesbaar en foutarm.

Onthoud de belangrijkste regel van `pf`: **regels worden toegepast op het moment dat een pakket een interface BINNENKOMT (inbound)** en worden van **boven naar beneden** verwerkt (eerste match wint).

Voorbeeld van een nette DMZ-regellijst (toegepast op tabblad `DMZ`):

| Volgorde | Actie | Protocol | Bron | Doel | Poort | Doel van de regel |
|---|---|---|---|---|---|---|
| 1 | Pass | UDP/TCP | `DMZ net` | `DMZ address` | 53 (DNS) | DMZ-servers mogen DNS opvragen bij de firewall |
| 2 | Block | Any | `DMZ net` | `ALIAS_RFC1918` | Any | Blokkeer toegang vanuit DMZ naar LAN, SERVERS en andere interne netwerken (loggen aan) |
| 3 | Pass | TCP | `DMZ net` | `Any` | `80, 443` | Sta uitgaande OS-updates richting internet toe |

### Stap 6: Outbound NAT, Port Forward, DNS en DHCP

- **Outbound NAT**: staat standaard op *Automatic*, waardoor `LAN` en `DMZ` via PAT naar buiten kunnen. Schakel alleen over naar *Hybrid* of *Manual* als je specifieke NAT-uitzonderingen nodig hebt (zoals voor IPsec of meerdere publieke IP's).
- **Port Forward (DNAT)**: maak op `WAN` een Port Forward aan (bijv. `WAN address:443` -> `172.16.50.10:443`) en laat automatisch een gekoppelde filterregel aanmaken (*Add associated filter rule*).
- **DNS (Unbound)**: controleer dat Unbound DNS luistert op `LAN` en `DMZ` en gebruik **Host Overrides** voor interne DNS-namen (Split-Horizon DNS).
- **Back-up maken**: download direct na de basisinrichting én vóór elke grote wijziging de configuratie (`config.xml`) via **System -> Configuration -> Backups** (OPNsense) of **Diagnostics -> Backup & Restore** (pfSense).

> [!VERIFIEER] Menupaden, namen van de DHCP-dienst (ISC DHCP versus Kea DHCP of Dnsmasq in OPNsense 24.x/25.x en pfSense 2.7.x+) en standaard inloggegevens verschillen per versie. Raadpleeg de officiële release-documentatie van jouw versie.

## Handige shell-commando's voor diagnose

Via console-optie **8 (Shell)** of via SSH kun je alleen-lezen controles uitvoeren met de onderliggende FreeBSD- en `pf`-tools:

```bash safe admin
ifconfig -a
netstat -rn
pfctl -sn
pfctl -sr | head -n 40
pfctl -ss | grep 172.16.50.10
```

Live pakketten controleren op een interface (bijvoorbeeld testen of verkeer op poort 443 überhaupt op WAN binnenkomt):

```bash safe admin
tcpdump -ni vtnet0 tcp port 443
```

| Commando | Wat het toont |
|---|---|
| `ifconfig -a` | Alle interfaces, linkstatus, MTU en IP-adressen |
| `netstat -rn` | Actieve IPv4- en IPv6-routeringstabel op FreeBSD |
| `pfctl -sn` | Actieve NAT- en redirect-regels (SNAT en DNAT) |
| `pfctl -sr` | Actieve filterregels inclusief regelnummers |
| `pfctl -ss` | Actieve stateful verbindingen (state table) |
| `tcpdump -ni vtnet0` | Live verkeer op interface `vtnet0` zonder DNS-resolutie |

## Voorbeelduitvoer

Voorbeelduitvoer van `pfctl -sn` op `FW-EDGE-01` met automatische Outbound NAT voor LAN (`10.10.10.0/24`) en DMZ (`172.16.50.0/24`) plus een DNAT-regel voor HTTPS naar `172.16.50.10`:

```text output
no nat proto carp all
nat on vtnet0 inet from 10.10.10.0/24 to any port 500 -> (vtnet0:0) static-port
nat on vtnet0 inet from 10.10.10.0/24 to any -> (vtnet0:0) port 1024:65535
nat on vtnet0 inet from 172.16.50.0/24 to any -> (vtnet0:0) port 1024:65535
rdr on vtnet0 inet proto tcp from any to (vtnet0) port = 443 -> 172.16.50.10 port 443
```

De `nat on vtnet0`-regels verzorgen uitgaande PAT; de `rdr`-regel (redirect) stuurt inkomend HTTPS-verkeer door naar de DMZ-server.

## Veelvoorkomende fouten

- **Geen internet of GUI-toegang in een lab door "Block private networks"**: als de WAN-poort in een oefenomgeving op `192.168.1.x` zit, blokkeert deze optie inkomend verkeer vanaf je hostnetwerk. Zet de optie alleen in de labomgeving uit.
- **Firewallregel op de verkeerde interface geplaatst**: verkeer van `LAN` naar `DMZ` regel je op het tabblad **`LAN`** (waar het pakket binnenkomt), niet op het tabblad `DMZ`.
- **Vergeten een gateway op LAN weg te laten**: als je per ongeluk een gateway invult op een LAN- of DMZ-interface, behandelt OPNsense/pfSense die interface als een WAN-verbinding en gaat routering en automatische NAT stuk.
- **Bestaande sessies blijven open na een nieuwe Block-regel**: omdat `pf` stateful werkt, blijven reeds geopende verbindingen in de state table bestaan totdat ze sluiten of je de betreffende states wist (**Diagnostics -> States** / **Firewall -> Diagnostics -> States**).
- **Nieuwe VLAN of OPT-interface werkt niet**: er staan nog geen firewallregels op de nieuwe interface, of de DHCP-server op die interface is nog niet ingeschakeld.

## Controle achteraf

- Controleer in het dashboard dat WAN een geldig IP en een groene gatewaystatus heeft, en dat CPU, geheugen en tijd (NTP) kloppen.
- Test vanaf een LAN-client of DHCP, DNS (`nslookup example.com 10.10.10.1`) en internettoegang werken.
- Test vanaf een DMZ-host dat toegang tot een LAN-adres (`10.10.10.50`) wordt **geblokkeerd** en zichtbaar is in de firewall-live logs.
- Controleer dat je een recente, versleutelde back-up van `config.xml` buiten de firewall hebt opgeslagen.

> [!WAARSCHUWING] Verwijder nooit de Anti-Lockout Rule op LAN voordat je een geteste eigen beheerregel actief hebt, en klik altijd op **Apply Changes** nadat je firewallregels hebt aangepast.

---
id: wireguard-openvpn-ipsec-vergelijking
title: WireGuard, OpenVPN en IPsec (IKEv2) vergeleken: architectuur, keuze en praktijk
category: netwerken
subcategory: VPN
description: Diepgaande vergelijking van WireGuard, OpenVPN en IPsec (IKEv2) op architectuur, cryptografie, snelheid, firewalldoorgang en keuzecriteria, inclusief WireGuard-voorbeeld en diagnose.
kind: reference
platform: Platformonafhankelijk (Linux, Windows, OPNsense/pfSense, enterprise firewalls)
version: WireGuard (Linux kernel 5.6+), OpenVPN 2.6, IPsec/IKEv2 (RFC 7296)
difficulty: gemiddeld
tech: [WireGuard, OpenVPN, IPsec, IKEv2, VPN, Cryptografie]
tags: [wireguard, openvpn, ipsec, ikev2, esp, vpn, vergelijking, tunnel, site-to-site, remote access, udp 51820, udp 1194, udp 500, udp 4500, nat-t, wg, wg-quick, chacha20, aes-gcm, phase 1, phase 2, mtu]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [vpn-typen, vpn-problemen-diagnosepad, mtu-mss-fragmentatie-pmtud, opnsense-pfsense-basisconfiguratie, firewall-zones-dmz-stateful-nat, pki-certificaten-uitleg]
rights: Root/sudo of firewall-beheerrechten voor tunnelconfiguratie en diagnose
status: general
errorcodes: [No proposal chosen, Handshake did not complete, TLS handshake failed, Peer not found]
source: WireGuard Official Website and Protocol Whitepaper | https://www.wireguard.com/ | official | niet live gecontroleerd (2026-12)
source: OpenVPN Community Documentation | https://openvpn.net/community-resources/ | official | niet live gecontroleerd (2026-12)
source: RFC 7296 Internet Key Exchange Protocol Version 2 (IKEv2) | https://www.rfc-editor.org/rfc/rfc7296 | official | niet live gecontroleerd (2026-12)
---

## Doel

Waar het basisartikel `vpn-typen` de hoofdvormen van VPN's introduceert, helpt dit naslagartikel je bij het **kiezen, beoordelen en troubleshooten** van de drie belangrijkste moderne VPN-protocollen in de praktijk: **WireGuard**, **OpenVPN** en **IPsec (IKEv2)**. Elk protocol heeft eigen sterke punten op het gebied van snelheid, compatibiliteit met enterprise-apparatuur, firewalldoorgang en gebruikersbeheer.

## Wanneer gebruik je dit?

- Je ontwerpt een site-to-site-koppeling tussen twee vestigingen of naar een cloudomgeving (Azure, AWS) en moet het beste protocol kiezen.
- Je adviseert over een remote-access-VPN voor beheerders of thuiswerkers.
- Je onderzoekt waarom een bestaande VPN-tunnel traag is, niet opkomt achter NAT of vastloopt bij grote pakketten.

## Technische vergelijking

| Kenmerk | WireGuard | OpenVPN | IPsec (IKEv2 + ESP) |
|---|---|---|---|
| **Uitvoeringslaag** | Kernel-space (Linux 5.6+, FreeBSD/OPNsense) | User-space (met optionele DCO kernel-offload in 2.6+) | Kernel-space (vaak met AES-NI hardwareversnelling) |
| **Transport en poorten** | Alleen UDP (veelgebruikt: `51820`, vrij kiesbaar) | UDP `1194` (aanbevolen) of TCP `443` | IKE: UDP `500`, NAT-T: UDP `4500`, ESP: IP-protocol `50` |
| **Cryptografie** | Vaste moderne set (Noise, Curve25519, ChaCha20-Poly1305, BLAKE2s); geen onderhandeling | Flexibel via OpenSSL/TLS (bijv. AES-256-GCM, ChaCha20) | Onderhandeld in Phase 1 (IKE SA) en Phase 2 (ESP SA, bijv. AES-GCM) |
| **Prestaties en latency** | Zeer hoog en lage latency; minimale overhead | Gemiddeld (hoger met DCO); traag bij TCP-over-TCP | Hoog op moderne firewalls met crypto-offload |
| **Roaming (wifi -> 4G/5G)** | Uitstekend en vrijwel direct (stateless handshakes) | Trager; heropbouw van TLS-sessie nodig | Goed met IKEv2 + MOBIKE |
| **Strenge firewalls (gastnetwerk)** | Kan geblokkeerd worden als UDP uitgaand dicht staat | Sterk: kan over **TCP 443** (lijkt op HTTPS) | Vaak geblokkeerd als UDP 500/4500 of ESP dicht staat |
| **Authenticatie en schaal** | Statische publieke sleutels per peer (extra tooling nodig voor AD/MFA) | Ingebouwde X.509-certificaten + gebruikersnaam/wachtwoord + RADIUS/LDAP/MFA | Certificaten (PKI), EAP-TLS/EAP-MSCHAPv2 of Pre-Shared Key (PSK) |
| **Enterprise- en cloudsteun** | Groeiend (OPNsense, MikroTik, Linux); beperkt op klassieke enterprise-appliances | Breed op firewalls en clients; zelden standaard voor cloud-gateways | **Universale standaard** (Cisco, Fortinet, Palo Alto, Azure, AWS) |
| **Typische overhead / MTU** | ~60 bytes (IPv4) / 80 bytes (IPv6); typische MTU `1420` | ~40 tot 70 bytes; vaak MTU `1400`–`1450` | ~50 tot 80+ bytes (afhankelijk van NAT-T/cipher); typische MTU `1380`–`1400` |

## Architectuurverschillen die je moet kennen

### WireGuard: cryptokey routing en stilte bij scannen

WireGuard kent geen langdurige cipher-onderhandeling zoals IPsec. Elke peer heeft een sleutelpaar (vergelijkbaar met SSH). Een cruciaal begrip is **`AllowedIPs`**: dat veld bepaalt tegelijkertijd (1) welke bestemmingen de host de tunnel in routeert en (2) welke bron-IP's uit de tunnel geaccepteerd worden. Een onbekend pakket zonder geldige sleutel wordt stilzwijgend genegeerd, waardoor WireGuard-poorten niet reageren op simpele UDP-scans.

### IPsec: Phase 1, Phase 2 en Policy-based versus Route-based (VTI)

IPsec bouwt een tunnel in twee fasen:

1. **Phase 1 (IKE SA)**: authenticeert beide gateways en bouwt een versleuteld beheerkanaal op (UDP 500, of UDP 4500 zodra NAT wordt gedetecteerd via NAT-T).
2. **Phase 2 (IPsec / Child SA)**: onderhandelt de sleutels voor het daadwerkelijke dataverkeer over ESP.

Moderne ontwerpen verkiezen **route-based IPsec (VTI — Virtual Tunnel Interface)** boven klassiek policy-based IPsec, omdat je met een VTI normale routering (inclusief OSPF of BGP) over de tunnel kunt draaien.

### OpenVPN: flexibiliteit versus TCP-over-TCP

OpenVPN draait bij voorkeur over **UDP**. Wanneer een streng gastennetwerk alleen uitgaand TCP 443 toelaat, kan OpenVPN terugvallen op TCP. Let daarbij op het **TCP-over-TCP meltdown**-effect: bij pakketverlies gaan zowel de binnenste als de buitenste TCP-laag opnieuw verzenden, wat de doorvoer flink kan laten instorten. Gebruik TCP dus alleen als terugvaloptie.

## Keuzehulp: welk protocol kies je wanneer?

| Praktijkscenario | Aanbevolen protocol | Reden |
|---|---|---|
| Site-to-site naar Azure, AWS of leverancier met Cisco/FortiGate | **IPsec (IKEv2, route-based)** | Universele interoperabiliteit tussen merken en clouds |
| Site-to-site tussen twee eigen Linux- of OPNsense-locaties | **WireGuard** | Eenvoudiger beheer, zeer hoge snelheid, snel herstel bij lijnonderbreking |
| Beheerders-VPN naar een klein servernetwerk | **WireGuard** | Snel, klein aanvalsoppervlak, direct actief |
| Thuiswerkers die vaak op hotel- of gastwifi zitten met AD/MFA | **OpenVPN (of IKEv2 / leveranciers-SSL-VPN)** | Ingebouwde certificaat- en MFA-integratie, fallback naar TCP 443 mogelijk |

## Praktijkvoorbeeld: WireGuard-configuratie en diagnose

Voorbeeld van `/etc/wireguard/wg0.conf` op een Linux VPN-gateway (`GW-VPN-01`, tunnel-IP `10.99.0.1/24`) die verbinding maakt met filiaal `GW-BRANCH-02` (`10.99.0.2/32` met achterliggend LAN `10.10.20.0/24`):

```ini change admin
[Interface]
Address = 10.99.0.1/24
ListenPort = 51820
PrivateKey = VERVANG_DOOR_GEGENEREERDE_PRIVATE_KEY
MTU = 1420

[Peer]
# GW-BRANCH-02
PublicKey = VERVANG_DOOR_PUBLIC_KEY_VAN_PEER
AllowedIPs = 10.99.0.2/32, 10.10.20.0/24
Endpoint = 198.51.100.20:51820
PersistentKeepalive = 25
```

Sleutelpaar veilig aanmaken (met strikte bestandsrechten) en de tunnel starten op Linux:

```bash change admin
umask 077
wg genkey | tee /etc/wireguard/private.key | wg pubkey > /etc/wireguard/public.key
sudo systemctl enable --now wg-quick@wg0
```

Status controleren voor WireGuard, IPsec (strongSwan) en luisterende VPN-poorten op Linux:

```bash safe admin
sudo wg show
sudo ss -lunp | grep -E "51820|1194|500|4500"
ip route show dev wg0
```

Voor een Linux IPsec-gateway met strongSwan (`swanctl`):

```bash safe admin
sudo swanctl --list-sas
```

> [!VERIFIEER] WireGuard-beheer en IPsec-commando's verschillen per distributie en daemon (bijvoorbeeld `swanctl` op modern strongSwan versus ouder `ipsec statusall`, of de webinterface in OPNsense/pfSense). Vergeet bij een routerende Linux-gateway niet `net.ipv4.ip_forward = 1` in `/etc/sysctl.conf` in te schakelen.

## Voorbeelduitvoer

Voorbeelduitvoer van `wg show` op `GW-VPN-01` bij een gezonde tunnel met `GW-BRANCH-02`:

```text output
interface: wg0
  public key: 9kR4xExamplePublicKeyOnlyForDocs0123456789A=
  private key: (hidden)
  listening port: 51820

peer: mP7zExamplePeerPublicKeyOnlyForDocs98765432=
  endpoint: 198.51.100.20:51820
  allowed ips: 10.99.0.2/32, 10.10.20.0/24
  latest handshake: 42 seconds ago
  transfer: 14.28 MiB received, 19.64 MiB sent
  persistent keepalive: every 25 seconds
```

Een recente `latest handshake` (minder dan 3 minuten geleden) en oplopende `received`- en `sent`-tellers bevestigen dat versleuteld verkeer in beide richtingen slaagt.

## Veelvoorkomende fouten

- **WireGuard: vergeten van `AllowedIPs` voor achterliggende subnetten**: alleen `10.99.0.2/32` opnemen werkt voor pingen van de gateway, maar pakketten voor `10.10.20.0/24` worden gedropt.
- **WireGuard achter NAT zonder `PersistentKeepalive`**: de NAT-sessie op de router verloopt na 30–60 seconden stilte, waardoor inkomend verkeer vanaf de server de client niet meer bereikt. Zet `PersistentKeepalive = 25` aan de NAT-kant.
- **IPsec: Phase 1 of Phase 2 proposal mismatch**: één verschil in versleuteling (AES-256 vs AES-128), hashing, Diffie-Hellman-groep (DH-groep), PFS of sleutellooptijd voorkomt dat de tunnel opkomt (`No proposal chosen`).
- **Overlappende IP-bereiken aan beide kanten**: zowel hoofdkantoor als filiaal gebruikt `192.168.1.0/24`. Heradresseer één kant of pas (als noodoplossing) 1:1 NAT over de tunnel toe.
- **MTU-problemen over de VPN-tunnel**: ping werkt wel, maar RDP, SMB of HTTPS hangt door extra tunnelheaders. Stel MTU en TCP MSS clamping juist in (zie het artikel over MTU, MSS en PMTUD).

## Controle achteraf

- Controleer bij WireGuard dat `latest handshake` recent is en beide byte-tellers (`received` en `sent`) toenemen.
- Controleer bij IPsec dat zowel de IKE SA (Phase 1) als de Child SA (Phase 2) op `ESTABLISHED` / `INSTALLED` staan.
- Test verkeer van een interne client aan kant A naar een server aan kant B met `ping`, `Test-NetConnection` en een grote bestandsoverdracht om ook de MTU/MSS-instelling te valideren.

> [!WAARSCHUWING] Verzend een private key (WireGuard of TLS) of een IPsec Pre-Shared Key nooit via gewone e-mail of onbeveiligde chat, en zet echte sleutels nooit in Git of tickets.

---
id: ipv6-subnetting-slaac-dhcpv6
title: IPv6-subnetting, SLAAC, NDP en DHCPv6 (stateless en stateful)
category: netwerken
subcategory: IPv6
description: Praktische gids voor IPv6-subnetten op nibble-grenzen, Neighbor Discovery (NDP), de RA-vlaggen (A, M, O), SLAAC, stateless en stateful DHCPv6 en Prefix Delegation.
kind: concept
platform: Platformonafhankelijk; commando's voor Windows, Linux en Cisco IOS
version: RFC 4291, RFC 4861 (NDP), RFC 4862 (SLAAC), RFC 8415 (DHCPv6)
difficulty: gevorderd
tech: [IPv6, SLAAC, DHCPv6, NDP, ICMPv6, EUI-64, Subnetting]
tags: [ipv6, ipv6 subnetting, nibble, /48, /56, /64, /127, slaac, dhcpv6, stateless, stateful, ndp, router advertisement, ra, rs, m-flag, o-flag, a-flag, rdnss, eui-64, privacy extensions, dad, prefix delegation, icmpv6]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [ipv6-basis, cisco-ipv6-configuratie-statisch-ospfv3, subnetting-cidr, dhcp-dora, ip-adresplan-sjabloon, wireshark-tcpdump-filters]
rights: Geen rechten nodig voor uitlezen; Administrator/root/enable vereist voor router- en interfaceconfiguratie
status: official
errorcodes: [Duplicate Address Detected, No IPv6 default route, ICMPv6 blocked]
source: RFC 4861 Neighbor Discovery for IP version 6 (IPv6) | https://www.rfc-editor.org/rfc/rfc4861 | official | niet live gecontroleerd (2026-12)
source: RFC 4862 IPv6 Stateless Address Autoconfiguration (SLAAC) | https://www.rfc-editor.org/rfc/rfc4862 | official | niet live gecontroleerd (2026-12)
source: RFC 8415 Dynamic Host Configuration Protocol for IPv6 (DHCPv6) | https://www.rfc-editor.org/rfc/rfc8415 | official | niet live gecontroleerd (2026-12)
source: RFC 6164 Using 127-Bit IPv6 Prefixes on Inter-Router Links | https://www.rfc-editor.org/rfc/rfc6164 | official | niet live gecontroleerd (2026-12)
---

## Doel

In `ipv6-basis` heb je gezien hoe IPv6-notatie en adresbereiken werken. In een echt bedrijfsnetwerk moet je vervolgens twee keuzes maken: hoe verdeel je een toegewezen IPv6-prefix netjes over je VLAN's (**IPv6-subnetting**), en hoe krijgen clients automatisch hun IPv6-adres, standaardgateway en DNS-servers (**SLAAC** en **DHCPv6**)? Dit artikel legt beide onderdelen uit met concrete reken- en praktijkvoorbeelden.

## Wanneer gebruik je dit?

- Je stelt een dual-stack IP-adresplan op voor een organisatie die een `/48` of `/56` van de ISP heeft gekregen.
- Je configureert een router of firewall voor IPv6 op meerdere VLAN's en kiest tussen SLAAC, stateless DHCPv6 en stateful DHCPv6.
- Je onderzoekt waarom IPv6-clients wel een adres hebben maar geen DNS kunnen oplossen, of waarom Android-toestellen geen IPv6-adres krijgen op een stateful DHCPv6-netwerk.

## IPv6-subnetting op nibble-grenzen

Een IPv6 Global Unicast-adres van 128 bits bestaat in de praktijk uit drie delen:

1. **Global Routing Prefix**: toegewezen door de provider, meestal een **`/48`** (bedrijf/locatie) of **`/56`** (klein kantoor/thuis).
2. **Subnet ID**: de bits tussen de providerprefix en bit 64. Bij een `/48` zijn dat **16 bits** (= één heel hexadecimaal blok = **65.536 subnetten** van `/64`). Bij een `/56` zijn dat **8 bits** (= **256 subnetten** van `/64`).
3. **Interface ID**: vrijwel altijd **64 bits** (`::/64`).

Omdat elk hexadecimaal teken (**nibble**) precies **4 bits** voorstelt, subnet je in IPv6 bij voorkeur op veelvouden van 4 (`/48`, `/52`, `/56`, `/60`, `/64`). Dat voorkomt binair rekenwerk zoals bij IPv4-VLSM.

### Voorbeeld-adresplan met `2001:db8:abcd::/48`

Met een `/48` kun je het vierde blok rechtstreeks koppelen aan je **VLAN-nummer**:

| VLAN | Naam | IPv6-prefix | Gateway-adres | Opmerking |
|---|---|---|---|---|
| VLAN 10 | Werkplekken | `2001:db8:abcd:0010::/64` | `2001:db8:abcd:10::1` | Standaard `/64` voor SLAAC |
| VLAN 20 | Servers | `2001:db8:abcd:0020::/64` | `2001:db8:abcd:20::1` | Statische adressen of DHCPv6 |
| VLAN 50 | DMZ | `2001:db8:abcd:0050::/64` | `2001:db8:abcd:50::1` | Gesegmenteerde publieke diensten |
| VLAN 99 | Beheer (MGMT) | `2001:db8:abcd:0099::/64` | `2001:db8:abcd:99::1` | Netwerkapparatuur |
| P2P | Router-naar-router | `2001:db8:abcd:ff00::/127` | `::0` en `::1` | `/127` volgens RFC 6164 (gereserveerd uit blok `ff00::/64`) |

> [!INFO] Maak een client-LAN **altijd `/64`**. Een kleiner subnet (zoals `/80` of `/96`) breekt SLAAC, omdat RFC 4862 een 64-bits Interface ID vereist. Alleen voor point-to-point-routerlinks (zonder clients) adviseert RFC 6164 een `/127` (en reserveer dan alsnog de hele `/64` voor die link om aggregatie schoon te houden).

## Neighbor Discovery Protocol (NDP) en ICMPv6

IPv6 gebruikt geen ARP en geen broadcast, maar **NDP (RFC 4861)** bovenop **ICMPv6** en multicast:

| ICMPv6-type | Bericht | Functie |
|---|---|---|
| Type 133 | **RS** (Router Solicitation) | Client vraagt bij opstarten aan `ff02::2` (alle routers): "Welke routers en prefixes zijn hier?" |
| Type 134 | **RA** (Router Advertisement) | Router antwoordt (en zendt periodiek naar `ff02::1`) met prefix, MTU, standaardgateway (`fe80::...`) en vlaggen (`A`, `M`, `O`) |
| Type 135 | **NS** (Neighbor Solicitation) | Vervangt ARP Request én voert **DAD** (Duplicate Address Detection) uit |
| Type 136 | **NA** (Neighbor Advertisement) | Vervangt ARP Reply (koppelt IPv6-adres aan MAC-adres) |

> [!WAARSCHUWING] Blokkeer op een firewall nooit blindelings alle ICMPv6. Zonder ICMPv6-typen 133–136 (NDP) en Type 2 (Packet Too Big voor PMTUD) werkt een IPv6-netwerk niet.

## SLAAC, Stateless DHCPv6 en Stateful DHCPv6

De **Router Advertisement (RA)** van de lokale router bepaalt met drie vlaggen hoe clients hun configuratie ophalen:

- **`A`-vlag (Autonomous)**: mag de client zelf een adres maken uit de geadverteerde `/64`-prefix (SLAAC)?
- **`O`-vlag (Other Configuration)**: moet de client aanvullende opties (zoals DNS-servers) opvragen bij een DHCPv6-server?
- **`M`-vlag (Managed Address Configuration)**: moet de client zijn IPv6-adres (en opties) aanvragen bij een stateful DHCPv6-server?

| Methode | RA-vlaggen | Hoe krijgt client IPv6-adres? | Hoe krijgt client DNS? | Hoe krijgt client Default Gateway? |
|---|---|---|---|---|
| **SLAAC (puur)** | `A=1, M=0, O=0` | Zelf uit RA-prefix (64-bits Interface ID) | Via **RDNSS** in RA (RFC 8106) | Altijd via de RA (link-local `fe80::...` van de router) |
| **Stateless DHCPv6** | `A=1, M=0, O=1` | Zelf via SLAAC uit RA-prefix | Via DHCPv6-server (UDP 546/547) | Altijd via de RA |
| **Stateful DHCPv6** | `A=0, M=1, O=0/1` | Van DHCPv6-server (SARR: Solicit, Advertise, Request, Reply) | Via DHCPv6-server | **Nog steeds via de RA!** (DHCPv6 geeft geen gateway!) |

### Hoe kiest een client zijn 64-bits Interface ID bij SLAAC?

1. **Privacy Extensions (RFC 8981)** (standaard op moderne Windows, macOS, Linux, mobiel): genereert periodiek een tijdelijk willekeurig adres voor uitgaand internetverkeer, zodat je MAC-adres niet wereldwijd te volgen is.
2. **Stabiele ondoorzichtige Interface ID (RFC 7217)**: vast per netwerk zonder het MAC-adres bloot te geven.
3. **EUI-64** (ouder, vooral nog op routers/switches): splitst het 48-bits MAC-adres in tweeën, voegt `ff:fe` in het midden in en draait het 7e bit (Universal/Local-bit) om. Voorbeeld: MAC `00:50:56:ab:cd:ef` wordt Interface ID `0250:56ff:feab:cdef`.

### DHCPv6 Prefix Delegation (DHCPv6-PD)

Een ISP gebruikt **DHCPv6-PD** om een heel IPv6-blok (bijvoorbeeld een `/56` of `/48`) toe te wijzen aan de klantrouter of firewall (zoals OPNsense). De firewall snijdt daar vervolgens automatisch `/64`-subnetten uit voor de achterliggende LAN- en VLAN-interfaces.

## Configuratie en diagnose in de praktijk

### RA-vlaggen instellen op Cisco IOS (kort voorbeeld)

Voor volledige statische IPv6- en OSPFv3-configuratie op Cisco bestaat het aparte artikel `cisco-ipv6-configuratie-statisch-ospfv3`. Met onderstaande vlaggen stuur je het gedrag van clients op een routerinterface:

```cisco change admin
ipv6 unicast-routing
interface GigabitEthernet0/0.10
 ipv6 address 2001:db8:abcd:10::1/64
 ipv6 nd other-config-flag
```

Voor **stateful DHCPv6** (met een aparte DHCPv6-server) schakel je de `M`-vlag in en zet je de `A`-vlag (autoconfig) uit op de geadverteerde prefix:

```cisco change admin
interface GigabitEthernet0/0.10
 ipv6 nd managed-config-flag
 ipv6 nd prefix 2001:db8:abcd:10::/64 no-autoconfig
```

> [!VERIFIEER] Syntaxis voor `ipv6 nd ra dns server` (RDNSS) en `ipv6 nd prefix` verschilt per Cisco IOS/IOS XE-versie. Op Linux-routers worden RA's meestal verstuurd via `radvd` (`/etc/radvd.conf`) of `systemd-networkd`. Controleer de exacte opties in de documentatie van jouw platform.

### Controleren op Windows en Linux

Op Windows (PowerShell):

```powershell safe
Get-NetIPAddress -AddressFamily IPv6
Get-NetRoute -AddressFamily IPv6
Get-NetNeighbor -AddressFamily IPv6
```

Op Linux (Bash):

```bash safe
ip -6 addr show
ip -6 route show
ip -6 neigh show
```

Op een Linux-client met het pakket `ndisc6` kun je actief een Router Advertisement opvragen en de `A`/`M`/`O`-vlaggen direct uitlezen:

```bash safe admin
sudo rdisc6 eth0
```

## Voorbeelduitvoer

Voorbeelduitvoer van `ip -6 addr show dev eth0` en `ip -6 route show` op server `SRV-WEB01` in VLAN 20 (`2001:db8:abcd:20::/64`):

```text output
2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP qlen 1000
    inet6 2001:db8:abcd:20::20/64 scope global
       valid_lft forever preferred_lft forever
    inet6 fe80::250:56ff:feab:cdef/64 scope link
       valid_lft forever preferred_lft forever

2001:db8:abcd:20::/64 dev eth0 proto kernel metric 256 pref medium
fe80::/64 dev eth0 proto kernel metric 256 pref medium
default via fe80::1 dev eth0 proto ra metric 1024 expires 1785sec pref medium
```

Let op de laatste regel: de standaardgateway is het **link-local adres** (`fe80::1`) van de router, geleerd via `proto ra` (Router Advertisement).

## Veelvoorkomende fouten

- **Verwachten dat DHCPv6 een default gateway uitdeelt**: DHCPv6 heeft bewust geen optie voor een standaardgateway. Als de router geen RA's verstuurt (bijvoorbeeld omdat `ipv6 unicast-routing` vergeten is), heeft een stateful DHCPv6-client wel een IP-adres maar geen `::/0`-route.
- **Alleen Stateful DHCPv6 op een wifi-netwerk met mobiele telefoons**: Android ondersteunt geen stateful DHCPv6 (alleen SLAAC). Op wifi- en BYOD-VLAN's moet je dus altijd **SLAAC** (`A=1`) met RDNSS aanbieden.
- **Een client-VLAN kleiner maken dan `/64`**: bij bijvoorbeeld `/96` weigeren SLAAC-clients een adres te genereren.
- **ICMPv6 volledig dichtzetten op de firewall**: DAD, Neighbor Discovery en PMTUD falen direct; het netwerk lijkt willekeurig onbereikbaar.
- **Vergeten van UDP-poorten 546/547 bij DHCPv6**: de client luistert op UDP `546`, de server op UDP `547` (met multicast `ff02::1:2`).

## Controle achteraf

- Controleer op een client dat er zowel een geldig Global/ULA-adres (`/64`), een link-local adres (`fe80::...`), een standaardroute (`::/0` via `fe80::...`) als werkende DNS-servers aanwezig zijn.
- Test lokale en externe bereikbaarheid met `ping -6 2001:db8:abcd:10::1` (gateway) en een AAAA-opvraging (`nslookup -type=AAAA example.com`).
- Inspecteer bij problemen een packetcapture in Wireshark met het display filter `icmpv6.type == 133 || icmpv6.type == 134 || dhcpv6` om exact de `A`-, `M`- en `O`-vlaggen in de RA te controleren.

---
id: bgp-ospf-rip-routing-concepten
title: Dynamische routering: RIP, OSPF en BGP vergeleken (IGP, EGP en werking)
category: netwerken
subcategory: Routing
description: Diepgaande uitleg van dynamische routeringsprotocollen: IGP versus EGP, Distance Vector (RIP), Link-State (OSPF), Path Vector (BGP), luspreventie, convergentie en diagnose.
kind: concept
platform: Platformonafhankelijk (routers, Layer 3-switches, Linux FRRouting, firewalls)
version: RIPv2 (RFC 2453), OSPFv2 (RFC 2328) / OSPFv3 (RFC 5340), BGP-4 (RFC 4271)
difficulty: gevorderd
tech: [BGP, OSPF, RIP, Routing, IGP, EGP, FRRouting]
tags: [routing, dynamische routering, rip, ripv2, ospf, ospfv2, ospfv3, bgp, bgp-4, igp, egp, distance vector, link-state, path vector, autonomous system, asn, ebgp, ibgp, dijkstra, spf, area 0, cost, metric, convergentie, split horizon, frr, vtysh]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-routingprotocollen-vergelijking, cisco-ospfv2-single-area-config, cisco-administrative-distance-metric, cisco-longest-prefix-match, cisco-statische-routes-default-route, arp-route-ip-neigh]
rights: Geen rechten nodig voor uitleg; root/sudo of enable vereist voor routerdiagnose
status: official
errorcodes: [EXSTART/EXCHANGE stuck, BGP Idle/Active, Hop count 16 unreachable]
source: RFC 2328 OSPF Version 2 | https://www.rfc-editor.org/rfc/rfc2328 | official | niet live gecontroleerd (2026-12)
source: RFC 4271 A Border Gateway Protocol 4 (BGP-4) | https://www.rfc-editor.org/rfc/rfc4271 | official | niet live gecontroleerd (2026-12)
source: RFC 2453 RIP Version 2 | https://www.rfc-editor.org/rfc/rfc2453 | official | niet live gecontroleerd (2026-12)
source: FRRouting User Guide | https://docs.frrouting.org/ | official | niet live gecontroleerd (2026-12)
---

## Doel

In een klein netwerk met één router volstaan statische routes. Zodra een organisatie meerdere locaties, VLAN's en redundante verbindingen heeft, wordt handmatig bijhouden foutgevoelig en valt het netwerk stil bij een lijnbreuk. **Dynamische routeringsprotocollen** wisselen bereikbare netwerken automatisch uit tussen routers en herberekenen het beste pad zodra een link uitvalt.

Dit artikel legt leveranciersonafhankelijk de drie hoofdklassen uit — **Distance Vector (RIP)**, **Link-State (OSPF)** en **Path Vector (BGP)** — zodat je begrijpt hoe ze werken, hoe ze lussen voorkomen en wanneer je welk protocol inzet.

## Wanneer gebruik je dit?

- Je ontwerpt de routering binnen een campus- of bedrijfsnetwerk (IGP) of koppelt twee internetproviders of een cloudomgeving zoals Azure/AWS (EGP).
- Je wilt begrijpen waarom OSPF een andere route kiest dan verwacht, of waarom een BGP-sessie op `Active` blijft hangen.
- Je leest routeringstabellen en neighbor-overzichten uit op Cisco, OPNsense/pfSense of een Linux-router met FRRouting (FRR).

## IGP versus EGP en Autonomous Systems

Een **Autonomous System (AS)** is een verzameling netwerken onder één technisch beheer (bijvoorbeeld een internetprovider, cloudleverancier of grote onderneming), herkenbaar aan een **AS-nummer (ASN)** (publiek toegewezen door RIR's zoals RIPE NCC; privé-ASN's voor intern gebruik liggen in `64512`–`65534` voor 16-bits).

- **IGP (Interior Gateway Protocol)**: routeert **binnen** één AS. Focus op snelle convergentie en het kortste/snelste pad. Voorbeelden: **OSPF**, **IS-IS**, **EIGRP** en **RIP**.
- **EGP (Exterior Gateway Protocol)**: routeert **tussen** verschillende AS'en (zoals op het internet of richting een cloud-gateway). Focus op beleid (policy), schaalbaarheid en stabiliteit. De enige actuele standaard is **BGP-4**.

## De drie protocolfamilies uitgelegd

### 1. RIP (Distance Vector)

**RIPv2** (IPv4) en **RIPng** (IPv6) werken volgens het *Distance Vector*-principe (Bellman-Ford): elke router kent alleen wat zijn directe buren hem vertellen ("routing by rumor").

- **Metriek**: aantal hops (routers), met een hard maximum van **15 hops** (`16` betekent onbereikbaar).
- **Updates**: stuurt periodiek (elke 30 seconden) routes naar buren (RIPv2 via multicast `224.0.0.9`, UDP poort `520`).
- **Luspreventie**: **Split Horizon** (stuur een geleerde route niet terug over dezelfde interface), **Route Poisoning** (markeer uitgevallen route met hop count 16), **Poison Reverse** en **Hold-down timers**.
- **Praktijk**: trage convergentie en beperkte schaal; in moderne netwerken vrijwel volledig vervangen door OSPF, maar belangrijk voor examenkennis en legacy-apparatuur.

### 2. OSPF (Link-State)

**OSPFv2** (IPv4, RFC 2328) en **OSPFv3** (IPv6, RFC 5340) werken met *Link-State*-informatie: elke router binnen een area verzamelt **LSA's** (Link-State Advertisements) van alle andere routers, bouwt een identieke topologiekaart (**LSDB**) en berekent zelfstandig de kortste boom met **Dijkstra's SPF-algoritme**.

- **Metriek (Cost)**: berekend als `referentiebandbreedte / interfacebandbreedte`. Let op: op veel routers staat de standaard referentiebandbreedte op `100 Mbps`, waardoor 100 Mbps, 1 Gbps en 10 Gbps allemaal kost `1` krijgen als je deze niet aanpast!
- **Hiërarchie (Areas)**: alle extra area's moeten verbonden zijn met backbone **Area 0**. Een **ABR** (Area Border Router) koppelt area's en kan routes samenvatten; een **ASBR** importeert externe routes.
- **Buren en DR/BDR**: buren vinden elkaar met Hello-pakketten over IP-protocol `89` (multicast `224.0.0.5` en `224.0.0.6`). Op gedeelde Ethernet-segmenten kiezen routers een **DR** (Designated Router) en **BDR** (Backup DR) om het aantal volledige buurrelaties te beperken.
- **Praktijk**: de standaard open IGP voor mkb-, campus-, datacenter- en multi-vendor bedrijfsnetwerken.

### 3. BGP (Path Vector)

**BGP-4** (RFC 4271) is het routeringsprotocol van het internet én van redundante koppelingen naar cloudproviders (Azure ExpressRoute/VPN, AWS Direct Connect) en multi-homed internetlijnen.

- **Transport**: draait betrouwbaar over **TCP poort 179** (buren worden altijd expliciet geconfigureerd, geen automatische multicast-discovery).
- **eBGP versus iBGP**: **eBGP** draait tussen verschillende AS'en (bijv. jouw firewall naar ISP A en ISP B); **iBGP** verspreidt externe routes binnen je eigen AS.
- **Luspreventie via AS_PATH**: elke router zet zijn eigen ASN vooraan in het `AS_PATH`-attribuut bij het doorgeven via eBGP. Ontvangt een router een route waarin zijn eigen ASN al staat, dan weigert hij die direct.
- **Beleidsgestuurde padkeuze (Attributes)**: BGP kiest niet simpelweg op linksnelheid, maar via een vaste volgorde van padattributen, waaronder **Local Preference** (uitgaand verkeer binnen eigen AS sturen), kortste **AS_PATH**, **Origin** en **MED** (hint voor inkomend verkeer vanaf een buur-AS).

## Vergelijkingstabel

| Eigenschap | RIPv2 | OSPFv2 / OSPFv3 | BGP-4 |
|---|---|---|---|
| Type | IGP (Distance Vector) | IGP (Link-State) | EGP (Path Vector) |
| Algoritme | Bellman-Ford | Dijkstra (SPF) | Best-Path Selection op attributen |
| Metriek / selectie | Hop count (max. 15) | Cost (bandbreedte) | Policy-attributen (Local Pref, AS_PATH, MED) |
| Transport / poort | UDP 520 (`224.0.0.9`) | IP-protocol 89 (`224.0.0.5`/`.6`) | TCP 179 (unicast) |
| Convergentiesnelheid | Traag (seconden tot minuten) | Snel (seconden of sub-seconde) | Bewust gematigd (stabiliteit voorop) |
| Schaalbaarheid | Klein (max. 15 hops) | Groot (met areas) | Zeer groot (hele internet: 900.000+ prefixes) |
| Typische inzet | Lab / legacy | Intern bedrijfs- en datacenternetwerk | ISP-peering, multi-homing, cloud-VPN |

## Diagnosecommando's (Linux FRRouting en Cisco)

Veel open-source routers en firewalls (OPNsense/pfSense FRR-plugin, Linux-routers) gebruiken **FRRouting (FRR)** met een CLI (`vtysh`) die sterk lijkt op Cisco IOS.

Alleen-lezen controle in Linux FRR (`vtysh`) en de Linux-kernel:

```bash safe admin
sudo vtysh -c "show ip ospf neighbor"
sudo vtysh -c "show ip bgp summary"
sudo vtysh -c "show ip route"
ip route show
```

Vergelijkbare alleen-lezen controle op Cisco IOS (zie voor configuratie het artikel over OSPFv2 single-area):

```cisco safe
show ip ospf neighbor
show ip bgp summary
show ip route
show ip protocols
```

> [!VERIFIEER] Op nieuwere Cisco IOS XE- en FRR-versies is `show bgp ipv4 unicast summary` vaak de aanbevolen modernere vorm naast `show ip bgp summary`. Controleer bij het configureren van referentiebandbreedte in OSPF de eenheid (`auto-cost reference-bandwidth` in Mbps) en stel die op **alle** OSPF-routers gelijk in.

## Voorbeelduitvoer

Voorbeelduitvoer op edge-router `RTR-EDGE-01` (documentatie-ASN `64500`, RFC 5398) van zowel een OSPF-buurrelatie met core-switch `SW-CORE-01` als twee eBGP-sessies naar twee gesimuleerde ISP's (`64501` en `64502`):

```text output
--- show ip ospf neighbor ---
Neighbor ID     Pri   State           Dead Time   Address         Interface
10.255.0.2        1   FULL/DR         00:00:36    10.10.254.2     eth1

--- show ip bgp summary ---
BGP router identifier 10.255.0.1, local AS number 64500
Neighbor        V    AS   MsgRcvd MsgSent   Up/Down  State/PfxRcd
198.51.100.1    4 64501      1420    1395   2d04h12m            1
203.0.113.1     4 64502         0      18   00:04:15       Active
```

De OSPF-buur staat op `FULL/DR` (gezond). De eerste BGP-buur (`198.51.100.1`) is `Established` en levert `1` prefix aan (bijvoorbeeld de default route `0.0.0.0/0`). De tweede buur (`203.0.113.1`) staat op **`Active`**: let op, in BGP is `Active` juist een **foutstatus** (de router probeert een TCP-verbinding op poort 179 op te bouwen, maar slaagt daar nog niet in).

## Veelvoorkomende fouten

- **OSPF-buren blijven hangen op `EXSTART/EXCHANGE`**: vrijwel altijd een **MTU-mismatch** tussen beide kanten van de link (bijvoorbeeld 1500 versus 1492 of jumbo frames aan één kant).
- **OSPF-buren zien elkaar helemaal niet**: ongelijk Area-ID, ongelijke Hello/Dead-timers, ongelijk subnetmasker op een broadcast-link of een verkeerd geplaatste `passive-interface` op de uplink.
- **OSPF-referentiebandbreedte op standaard 100 Mbps laten staan**: een 1 Gbps-back-uplink en een 10 Gbps-hoofdlink krijgen beide kost `1`, waardoor verkeer onbedoeld over de langzamere lijn loopt.
- **BGP blijft op `Idle` of `Active` hangen**: firewall blokkeert TCP `179`, verkeerd buur-IP of ASN ingevuld, of bij eBGP over loopback-adressen ontbreekt `ebgp-multihop` (eBGP gebruikt standaard TTL `1`).
- **Geen prefix-filters op eBGP**: zonder uitgaande prefix-lists kun je per ongeluk geleerde routes van ISP A doorgeven aan ISP B en ongewenst transitverkeer voor derden aantrekken (route leak).

## Controle achteraf

- Verifieer dat OSPF-buren op `FULL` staan (of `2WAY` tussen twee DROTHER-routers op hetzelfde LAN, wat normaal is).
- Verifieer dat BGP-sessies een **getal** (aantal ontvangen prefixes) in de kolom `State/PfxRcd` tonen in plaats van `Idle`, `Connect` of `Active`.
- Controleer met `show ip route` (of `ip route`) of geleerde routes de verwachte next-hop en metriek hebben, en test met `traceroute` of het echte datapad klopt.

---
id: mtu-mss-fragmentatie-pmtud
title: MTU, MSS, IP-fragmentatie en Path MTU Discovery (PMTUD)
category: netwerken
subcategory: Protocollen
description: Waarom grote pakketten over VPN of PPPoE vastlopen terwijl ping werkt: uitleg van MTU, TCP MSS, fragmentatie, PMTUD-blackholes, MSS clamping en stapsgewijze meting.
kind: troubleshooting
platform: Platformonafhankelijk (Windows, Linux, Cisco IOS, firewalls)
version: IPv4 (RFC 791, RFC 1191), IPv6 (RFC 8200, RFC 8201); Ethernet II
difficulty: gevorderd
tech: [MTU, MSS, PMTUD, ICMP, TCP, IPv4, IPv6, VPN]
tags: [mtu, mss, mss clamping, fragmentatie, fragmentation, pmtud, path mtu discovery, jumbo frames, 1500, 1460, 1492, 1420, pppoe, vpn, don't fragment, df-bit, icmp type 3 code 4, packet too big, blackhole, ping -f -l, ping -M do -s, tracepath]
wp: [B1-K2-W2, B1-K1-W1, B1-K2-W1]
related: [osi-en-tcpip-model, wireguard-openvpn-ipsec-vergelijking, ping-tracert-pathping-traceroute, wireshark-tcpdump-filters, vpn-problemen-diagnosepad, ipv6-subnetting-slaac-dhcpv6]
rights: Geen rechten nodig voor ping/tracepath; Administrator/root/enable vereist voor MTU- of MSS-aanpassingen
status: official
errorcodes: [DF set (fragmentation needed), Message too long, ICMP Type 3 Code 4, ICMPv6 Packet Too Big]
source: RFC 1191 Path MTU Discovery (IPv4) | https://www.rfc-editor.org/rfc/rfc1191 | official | niet live gecontroleerd (2026-12)
source: RFC 8201 Path MTU Discovery for IP version 6 | https://www.rfc-editor.org/rfc/rfc8201 | official | niet live gecontroleerd (2026-12)
source: RFC 8200 Internet Protocol, Version 6 (IPv6) Specification | https://www.rfc-editor.org/rfc/rfc8200 | official | niet live gecontroleerd (2026-12)
---

## Doel

Een van de lastigste netwerkstoringen in de praktijk ziet er zo uit: `ping` werkt prima, DNS werkt, een SSH- of HTTPS-verbinding begint met verbinden — maar zodra er echte data (TLS-certificaat, webpagina, RDP-scherm, SMB-bestand) over de lijn gaat, **hangt de verbinding of treedt een time-out op**. Vrijwel altijd is dan een **MTU- of PMTUD-probleem** de oorzaak, vooral over **VPN-tunnels**, **PPPoE-internetlijnen** of VLAN's met **Jumbo Frames**.

Dit artikel legt het exacte verband uit tussen **MTU**, **MSS**, **fragmentatie** en **Path MTU Discovery**, en geeft je een direct toepasbaar diagnosepad om de echte Path MTU op de byte nauwkeurig te meten.

## Wanneer gebruik je dit?

- Verbindingen via een WireGuard-, IPsec- of OpenVPN-tunnel werken wel voor kleine pings, maar HTTPS, RDP of SMB-shares blijven hangen.
- Gebruikers achter een PPPoE- of 4G/5G-verbinding kunnen bepaalde websites niet openen terwijl andere sites wel laden.
- Een storage-netwerk (iSCSI/NFS) met Jumbo Frames (MTU 9000) vertoont pakketverlies of lage prestaties, of OSPF blijft vastzitten in `EXSTART`.

## MTU, MSS en header-rekenwerk

- **MTU (Maximum Transmission Unit)**: het grootste Layer 3 IP-pakket (IP-header plus payload) dat in één Layer 2-frame past. Voor standaard Ethernet II is de MTU **1500 bytes** (de 14 bytes Ethernet-header, 4 bytes FCS en eventuele 4 bytes 802.1Q VLAN-tag vallen erbuiten).
- **MSS (Maximum Segment Size)**: het grootste stuk **TCP-payload** dat in één TCP-segment past. Clients en servers melden hun eigen MSS tijdens de TCP 3-way handshake (in het `SYN`- en `SYN-ACK`-pakket).

Formules bij standaard headers (zonder opties):

- **IPv4 TCP MSS**: `MTU - 20 (IPv4-header) - 20 (TCP-header) = MTU - 40` (bij MTU 1500 dus **1460 bytes**).
- **IPv6 TCP MSS**: `MTU - 40 (IPv6-header) - 20 (TCP-header) = MTU - 60` (bij MTU 1500 dus **1440 bytes**).
- **Maximale ping-payload (IPv4)**: `MTU - 20 (IPv4-header) - 8 (ICMP-header) = MTU - 28` (bij MTU 1500 dus **1472 bytes**).
- **Maximale ping-payload (IPv6)**: `MTU - 40 (IPv6-header) - 8 (ICMPv6-header) = MTU - 48` (bij MTU 1500 dus **1452 bytes**).

### Veelvoorkomende MTU- en MSS-waarden in de praktijk

| Verbinding / technologie | Typische MTU | TCP MSS (IPv4) | Max. IPv4 ping-payload (`-l` / `-s`) | Oorzaak van lagere MTU |
|---|---|---|---|---|
| Standaard Ethernet | `1500` | `1460` | `1472` | Basis Ethernet II |
| PPPoE (DSL / glasvezel) | `1492` | `1452` | `1464` | 8 bytes PPPoE + PPP-header |
| GRE-tunnel | `1476` | `1436` | `1448` | 20 bytes extra IP + 4 bytes GRE |
| WireGuard (over IPv4) | `1420` | `1380` | `1392` | ~60 bytes UDP/WireGuard-overhead (80 bytes over IPv6) |
| IPsec ESP (+ NAT-T) | `1380`–`1400` | `1340`–`1360` | `1352`–`1372` | Extra IP-, UDP- en ESP-headers + padding |
| IPv6 minimumvereiste | `1280` | `1220` (IPv6) | `1232` (IPv6) | RFC 8200 minimum-MTU voor elke IPv6-link |
| Jumbo Frames (storage/SAN) | `9000` | `8960` | `8972` | Alleen end-to-end binnen toegewijd LAN/VLAN |

## IP-fragmentatie, PMTUD en het PMTUD-blackhole

Wanneer een router een pakket van 1500 bytes moet doorsturen over een VPN-link met MTU 1420, gebeurt het volgende:

1. **IPv4 zonder DF-bit**: de router kan het pakket in kleinere fragmenten knippen (kost CPU en verhoogt kans op pakketverlies).
2. **IPv4 met DF-bit (`Don't Fragment = 1`)** — standaard bij modern TCP: de router **mag niet fragmenteren**, gooit het pakket weg en stuurt **ICMP Type 3 Code 4 (`Fragmentation Needed`)** terug naar de afzender, met daarin de lagere Next-Hop MTU (`1420`). De afzender verlaagt zijn pakketgrootte en verstuurt opnieuw. Dit heet **Path MTU Discovery (PMTUD)**.
3. **IPv6**: tussenliggende routers **fragmenteren nooit** (RFC 8200). De router stuurt altijd **ICMPv6 Type 2 (`Packet Too Big`)** terug met de nieuwe MTU.

**Wat is een PMTUD-blackhole?** Als een te streng ingestelde firewall onderweg **alle ICMP of ICMPv6 blokkeert**, bereikt het `Fragmentation Needed`- of `Packet Too Big`-bericht de afzender nooit. De afzender blijft pakketten van 1500 bytes sturen, de tunnelrouter blijft ze stilzwijgend droppen en de sessie bevriest.

## Diagnosepad: de echte Path MTU meten

Meet met `ping` met de **Don't Fragment**-vlag aan. Gebruik een binaire zoekmethode (steeds halveren tussen de hoogste werkende en laagste falende waarde):

1. Begin op **Windows (CMD)** met `1472` bytes (test MTU `1500`):

```cmd safe
ping -f -l 1472 198.51.100.10
```

2. Krijg je `Packet needs to be fragmented but DF set.` of een time-out terwijl een normale ping (`ping 198.51.100.10`) wel werkt? Verlaag de grootte stapsgewijs (`1464` voor PPPoE, `1392` voor WireGuard, `1352` voor IPsec) tot de ping slaagt:

```cmd safe
ping -f -l 1392 198.51.100.10
ping -f -l 1393 198.51.100.10
```

3. Tel bij de **hoogste werkende payload** precies **28** op (voor IPv4) om de exacte Path MTU te vinden (`1392 + 28 = 1420`).

Op **Linux (Bash)** gebruik je `-M do` (DF-bit aan) en `-s` (payloadgrootte), of `tracepath` dat PMTUD per hop automatisch toont:

```bash safe
ping -M do -s 1472 -c 3 198.51.100.10
ping -M do -s 1392 -c 3 198.51.100.10
tracepath -n 198.51.100.10
```

Huidige interface-MTU bekijken op Windows en Linux:

```cmd safe
netsh interface ipv4 show subinterfaces
```

```bash safe
ip link show
```

## Oplossingen: ICMP toestaan en TCP MSS Clamping

1. **Los de oorzaak op**: sta op firewalls expliciet **ICMP Type 3 Code 4** (IPv4) en **ICMPv6 Type 2** (IPv6) toe zodat PMTUD werkt.
2. **Stel TCP MSS Clamping in op de router of firewall**: de router verlaagt onderweg het MSS-veld in passerende TCP `SYN`-pakketten (bijvoorbeeld naar `1360` of `1380`), zodat beide eindpunten uit zichzelf kleinere TCP-segmenten sturen en nooit fragmentatie triggeren.

Voorbeeld van MSS clamping op een Cisco IOS-tunnelinterface:

```cisco change admin
interface Tunnel0
 ip mtu 1400
 ip tcp adjust-mss 1360
```

> [!VERIFIEER] Op OPNsense/pfSense stel je MSS clamping in via de webinterface onder de interface-instellingen (veld **MSS**) of via **Firewall -> Settings -> Normalization**. Op Linux gebruik je `nftables` (`tcp flags syn tcp option maxseg size set rt mtu`) of `iptables --clamp-mss-to-pmtu`. Controleer de juiste plek per platform.

## Voorbeelduitvoer

Voorbeelduitvoer op een Windows-werkplek die via een WireGuard-tunnel (MTU `1420`) test richting `198.51.100.10`:

```text output
C:\> ping -f -l 1472 -n 2 198.51.100.10

Pinging 198.51.100.10 with 1472 bytes of data:
Packet needs to be fragmented but DF set.
Packet needs to be fragmented but DF set.

C:\> ping -f -l 1392 -n 2 198.51.100.10

Pinging 198.51.100.10 with 1392 bytes of data:
Reply from 198.51.100.10: bytes=1392 time=18ms TTL=62
Reply from 198.51.100.10: bytes=1392 time=17ms TTL=62
```

Payload `1392` slaagt (en `1393` faalt), dus de Path MTU bedraagt `1392 + 28 = 1420` bytes.

## Veelvoorkomende fouten

- **De 28 bytes header vergeten bij het aflezen van `ping -l`**: als `ping -f -l 1472` slaagt, is de MTU niet `1472`, maar `1500` (`1472 + 20 IP + 8 ICMP`).
- **MTU op één losse client omlaag zetten als pleister**: dit lost het probleem voor andere clients en servers niet op; regel het centraal via werkende PMTUD en MSS clamping op de gateway/tunnel.
- **Jumbo Frames (MTU 9000) half uitrollen**: als de storage-server op MTU `9000` staat maar één tussenliggende switchpoort nog op `1500`, worden grote frames stilzwijgend weggegooid als *giants*. Elk apparaat op dat hele L2-segment moet MTU 9000 ondersteunen.
- **Verwachten dat TCP MSS clamping UDP-verkeer oplost**: MSS bestaat alleen in TCP. Voor UDP-protocollen (DNSSEC, QUIC/HTTP3, VoIP, NFS over UDP) blijft een werkende PMTUD (ICMP niet blokkeren) essentieel.

## Controle achteraf

- Controleer met `ping -f -l` (Windows) of `ping -M do -s` (Linux) dat de gemeten Path MTU klopt met het ontwerp van de link of VPN-tunnel.
- Test de probleemtoepassing (bijvoorbeeld grote HTTPS-download, RDP-sessie of SMB-kopie) over het volledige pad.
- Controleer eventueel in Wireshark tijdens een nieuwe verbinding het `SYN`-pakket op `tcp.options.mss_val` en zoek naar PMTUD-berichten met `icmp.type == 3 && icmp.code == 4` of `icmpv6.type == 2`.

---
id: poe-bekabeling-utp-glasvezel
title: Bekabeling, PoE, UTP en glasvezel: standaarden, afstanden en selectie
category: netwerken
subcategory: Fysieke laag
description: Naslagwerk voor Layer 1 in bedrijfsnetwerken: UTP/S/FTP-categorieën (Cat5e–Cat6a), T568A/B, single-mode versus multi-mode glasvezel, SFP-transceivers en PoE-budgetberekening.
kind: reference
platform: Platformonafhankelijk; diagnosecommando's voor Cisco IOS en Linux (ethtool)
version: TIA/EIA-568, ISO/IEC 11801, IEEE 802.3af/at/bt (PoE)
difficulty: beginner
tech: [Ethernet, UTP, Glasvezel, PoE, SFP, RJ45, Layer 1]
tags: [bekabeling, utp, ftp, s/ftp, cat5e, cat6, cat6a, cat7, rj45, t568a, t568b, poe, poe+, poe++, 802.3af, 802.3at, 802.3bt, poe budget, glasvezel, fiber, single-mode, multi-mode, om3, om4, os2, sfp, sfp+, lc, dac, ethtool, layer 1]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [netwerkdocumentatie-kabelplan, osi-en-tcpip-model, bandbreedte-berekeningen, cisco-show-interfaces-foutteller, cisco-voice-vlan, wifi-basis]
rights: Geen rechten nodig voor naslag; enable (switch) of sudo (Linux) voor poort- en transceiverdiagnose
status: official
errorcodes: [Power-deny, Inline power budget exceeded, CRC/Input errors, No link]
source: IEEE 802.3 Ethernet Working Group (o.a. 802.3af/at/bt) | https://www.ieee802.org/3/ | official | niet live gecontroleerd (2026-12)
source: Cisco Catalyst PoE en Interface Command Reference (hoofdpagina) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een groot deel van alle netwerkstoringen begint op **Layer 1 (de fysieke laag)**: een slecht afgemonteerde RJ45-stekker, een overschreden kabellengte, een verkeerde glasvezel-SFP of een switch waarvan het **PoE-budget** op is. Dit naslagartikel bundelt de belangrijkste koper-, glasvezel- en PoE-standaarden zodat je bij aanleg, advies en storingzoeken direct de juiste keuzes maakt.

## Wanneer gebruik je dit?

- Je maakt een materiaal- of kabeladvies voor nieuwe werkplekken, access points, IP-camera's of switch-uplinks.
- Je moet uitrekenen of een PoE-switch voldoende vermogen heeft voor alle aangesloten telefoons en wifi-access points.
- Je diagnosticeert een poort die blijft hangen op 100 Mbps, geen link opbouwt op glasvezel of een access point dat telkens herstart.

## Koperbekabeling: UTP, afscherming en categorieën

Twisted-pair koperkabel bestaat uit vier getwiste aderparen (8 draden) om elektromagnetische interferentie en overspraak (crosstalk) te verminderen. De **maximale kanaallengte** voor Ethernet over koper is **100 meter**: maximaal **90 meter** vaste kabel met massieve kern (solid core, tussen patchpaneel en wandcontactdoos) plus in totaal **10 meter** soepele patchkabels (stranded).

| Categorie | Frequentie | 1 Gbps (1000BASE-T) | 2,5 / 5 Gbps (NBASE-T) | 10 Gbps (10GBASE-T) | Praktijkadvies |
|---|---|---|---|---|---|
| **Cat5e** | 100 MHz | Tot 100 m | Tot 100 m (2,5G) | Niet gespecificeerd | Bestaande bouw; niet meer kiezen bij nieuwbouw |
| **Cat6** | 250 MHz | Tot 100 m | Tot 100 m | Tot 55 m (afhankelijk van overspraak) | Prima voor 1 Gbps-werkplekken |
| **Cat6a** | 500 MHz | Tot 100 m | Tot 100 m | **Tot 100 m** | **Standaard voor nieuwbouw**, Wi-Fi 6/7 AP's en server-uplinks |
| **Cat7 / Cat8** | 600 / 2000 MHz | Tot 100 m | Tot 100 m | Cat8: 25/40 Gbps tot 30 m | Specifiek datacenter (korte afstanden); Cat7 gebruikt officieel geen RJ45-standaard |

### Afscherming (UTP versus F/UTP en S/FTP)

- **U/UTP (Unshielded)**: geen folie of vlechtwerk; soepel en het makkelijkst af te monteren in normale kantoren.
- **F/UTP of S/FTP (Shielded)**: folie om de kabel en/of per aderpaar (S/FTP) tegen storing in fabrieken, naast krachtstroom of bij Cat6a 10G. **Let op**: afgeschermde kabel werkt pas goed als ook de connectoren en het patchpaneel correct zijn **geaard**.

### T568A en T568B aansluitvolgorde (RJ45)

Gebruik binnen één organisatie overal dezelfde standaard (in Nederland en Europa is **T568B** veruit het meest gebruikelijk). Een rechte (straight-through) kabel heeft aan beide kanten exact dezelfde volgorde. Door **Auto-MDI-X** zijn crosskabels op Gigabit-apparatuur vrijwel overbodig geworden.

| Pin | T568B (meest gebruikt) | T568A |
|---|---|---|
| 1 | Wit-Oranje | Wit-Groen |
| 2 | Oranje | Groen |
| 3 | Wit-Groen | Wit-Oranje |
| 4 | Blauw | Blauw |
| 5 | Wit-Blauw | Wit-Blauw |
| 6 | Groen | Oranje |
| 7 | Wit-Bruin | Wit-Bruin |
| 8 | Bruin | Bruin |

> [!WAARSCHUWING] Vermijd goedkope **CCA-kabels** (Copper Clad Aluminum — aluminium met een dun koperlaagje). CCA voldoet niet aan de Ethernet-standaard, breekt sneller en heeft een hogere elektrische weerstand, wat bij **PoE** leidt tot spanningsval en oververhitting. Gebruik altijd 100% puur koper.

## Glasvezel: Multi-Mode versus Single-Mode en SFP-transceivers

Glasvezel verstuurt lichtpulsen in plaats van elektriciteit. Het is volledig ongevoelig voor elektromagnetische storing, overbrugt veel grotere afstanden en biedt hoge bandbreedte voor switch-uplinks en gebouwverbindingen.

| Eigenschap | Multi-Mode Fiber (MMF: OM3 / OM4 / OM5) | Single-Mode Fiber (SMF: OS2) |
|---|---|---|
| Kerndiameter | `50 / 125` micrometer | `9 / 125` micrometer |
| Mantelkleur (standaard) | Aqua (OM3/OM4), violet (OM4-variant), limoengroen (OM5) | **Geel** |
| Lichtbron / golflengte | VCSEL / LED (`850 nm`) | Laser (`1310 nm` of `1550 nm`) |
| 10 Gbps-afstand | OM3 tot ~300 m (`10GBASE-SR`), OM4 tot ~400 m | `10GBASE-LR` tot **10 km** (ER tot 40 km) |
| Kosten transceivers | Lager | Iets hoger (verschil is tegenwoordig klein) |
| Typisch gebruik | Binnen één gebouw of datacenter | Tussen gebouwen, campussen en toekomstbestendige backbones |

### Connectoren en transceivers

- **LC (duplex)**: compacte klikconnector, de standaard voor vrijwel alle moderne SFP-modules.
- **SC / ST**: oudere of telecom-specifieke connectoren (SC vierkant, ST bajonetsluiting).
- **MPO / MTP**: meervoudige vezelconnector voor 40G/100G-datacenterlinks.
- **Transceivers**: **SFP** (1 Gbps), **SFP+** (10 Gbps), **SFP28** (25 Gbps), **QSFP+/QSFP28** (40/100 Gbps). Voor korte 10G/25G-verbindingen binnen hetzelfde patchrack (1–5 meter) is een **DAC-kabel** (Direct Attach Copper / Twinax) vaak goedkoper en energiezuiniger dan twee losse SFP's met glasvezel.

> [!GEVAAR] Kijk nooit direct in een aangesloten glasvezelkabel of actieve SFP-module. Het laserlicht van `850 nm` of `1310 nm` is onzichtbaar voor het menselijk oog maar kan blijvende oogschade veroorzaken.

## Power over Ethernet (PoE) en budgetberekening

Met **PoE** levert een switch (**PSE** — Power Sourcing Equipment) of een losse PoE-injector zowel netwerkdata als gelijkspanning (circa 48–57 V DC) over één netwerkkabel aan een eindapparaat (**PD** — Powered Device).

| Standaard | Marketingnaam | Max. vermogen bij switch (PSE) | Max. gegarandeerd bij apparaat (PD) | Typische apparaten |
|---|---|---|---|---|
| **IEEE 802.3af** | PoE (Type 1) | `15,4 W` | `12,95 W` | VoIP-telefoon, eenvoudige IP-camera |
| **IEEE 802.3at** | PoE+ (Type 2) | `30,0 W` | `25,5 W` | Zakelijk Wi-Fi 6/6E access point, PTZ-camera |
| **IEEE 802.3bt** | PoE++ (Type 3) | `60,0 W` | `51,0 W` | High-density Wi-Fi 7 AP, buiten-PTZ-camera met verwarming, PoE-verlichting |
| **IEEE 802.3bt** | PoE++ (Type 4) | `90,0 W` | `71,3 W` | Thin clients, digitale displays, zware PTZ-camera's |

### Rekenvoorbeeld: PoE-budget van een switch controleren

Een veelgemaakte fout is denken dat een 24-poorts PoE+-switch op alle 24 poorten tegelijk 30 W kan leveren (`720 W`). In werkelijkheid heeft een gangbare 24-poorts PoE+-switch vaak een totaal **PoE-budget van 370 W**.

Stel dat je op `SW-ACC-02` (budget `370 W`) wilt aansluiten:

- `10` Wi-Fi 6 access points van `22 W` (PSE-vraag) = `220 W`
- `12` VoIP-telefoons van `7 W` = `84 W`
- **Totaal benodigd**: `220 + 84 = 304 W`
- **Resterende marge**: `370 - 304 = 66 W` (~18% reserve — gezond ontwerp; reken altijd met het maximale verbruik en minstens 15–20% reserve).

Zouden daar nog 4 PoE+-camera's van `25 W` (`100 W`) bijkomen, dan stijgt de vraag naar `404 W` en weigert de switch de laatst aangesloten poorten van stroom te voorzien (`Power-deny`).

## Diagnosecommando's (Cisco IOS en Linux)

Alleen-lezen controle van PoE-verbruik, linkstatus en glasvezel-SFP (DOM/lichtniveaus) op een Cisco-switch:

```cisco safe
show power inline
show interfaces status
show interfaces transceiver detail
```

Kabelmeting met de ingebouwde TDR-functie (Time Domain Reflectometer) op ondersteunde Catalyst-switches om een kabelbreuk of kortsluiting op de meter nauwkeurig te meten:

```cisco safe admin
test cable-diagnostics tdr interface GigabitEthernet1/0/5
show cable-diagnostics tdr interface GigabitEthernet1/0/5
```

Link- en SFP-diagnose op een Linux-server:

```bash safe admin
sudo ethtool eth0
sudo ethtool -m eth0
```

> [!VERIFIEER] De ondersteuning van `test cable-diagnostics tdr`, `show interfaces transceiver detail` en `ethtool -m` hangt af van het switchmodel, de SFP-module (DOM/DDM-ondersteuning) en de netwerkkaartdriver. Raadpleeg bij afwijkingen de leveranciersdocumentatie.

## Voorbeelduitvoer

Voorbeelduitvoer van `show power inline` op access-switch `SW-ACC-02` (totaal PoE-budget `370.0 W`):

```text output
Module   Available     Used     Remaining
          (Watts)     (Watts)    (Watts)
------   ---------   --------   ---------
1           370.0      304.0        66.0

Interface Admin  Oper       Power   Device              Class Max
                            (Watts)
--------- ------ ---------- ------- ------------------- ----- ----
Gi1/0/1   auto   on         22.0    AP-VERDIEPING1-01   4     30.0
Gi1/0/2   auto   on          7.0    IP-Phone-104        2     30.0
Gi1/0/3   auto   off         0.0    n/a                 n/a   30.0
Gi1/0/4   auto   power-deny  0.0    n/a                 n/a   30.0
```

Let op `Gi1/0/4`: de status `power-deny` geeft aan dat het aangesloten apparaat meer vermogen vroeg dan de switch op dat moment kon of mocht leveren (bijvoorbeeld door een overschreden budget of handmatige poortlimiet).

## Veelvoorkomende fouten

- **Poort zakt terug naar 100 Mbps in plaats van 1 Gbps**: Gigabit gebruikt alle **vier** aderparen; 100 Mbps slechts twee paren (pins 1-2 en 3-6). Eén slecht geknepen draad in paar 4-5 of 7-8 zorgt ervoor dat de link op 100 Mbps blijft hangen.
- **MMF-transceiver op een SMF-kabel aansluiten (of omgekeerd)**: een gele OS2-kabel op een `10GBASE-SR` (850 nm) SFP geeft hoge demping, geen link of ernstige CRC-fouten. Controleer altijd dat kabeltype en transceiver bij elkaar horen.
- **Verkeerde polariteit op duplex glasvezel (Tx-op-Tx)**: de zendvezel (Tx) van kant A moet op de ontvangstkant (Rx) van kant B uitkomen. Blijft een glasvezellink down ondanks passende SFP's, controleer dan de Tx/Rx-kruising van de patchkabel.
- **Vervuilde glasvezelconnectoren**: een onzichtbaar stofdeeltje op een `9 um` single-mode kern kan het volledige signaal blokkeren. Gebruik altijd stofkapjes en een goedgekeurde fiber-cleaner.
- **LLDP uitgeschakeld bij PoE+/PoE++-apparaten**: sommige access points starten zonder LLDP-MED op in een energiezuinige modus (bijv. 15,4 W) waarbij 5 GHz/6 GHz radio's gedeeltelijk uitschakelen. Zorg dat LLDP op de switchpoort aan staat.

## Controle achteraf

- Controleer bij koperbekabeling de gecertificeerde linkstatus (`1000 Full` of `10G Full`), nul oplopende CRC- of input-errors (`show interfaces`), en een kabellengte ruim binnen 100 meter.
- Controleer bij glasvezel via `show interfaces transceiver detail` of `ethtool -m` dat het ontvangen lichtniveau (Rx Power in dBm) binnen de drempelwaarden van de SFP ligt.
- Controleer bij PoE met `show power inline` dat elk aangesloten apparaat de juiste klasse/wattage krijgt en dat het resterende switchbudget voldoende reserve overhoudt.
- Werk na elke fysieke wijziging het kabelplan en poortlabel direct bij.
