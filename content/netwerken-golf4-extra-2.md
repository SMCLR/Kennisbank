---
id: netwerk-bfd-bidirectional-forwarding-detection
title: BFD (Bidirectional Forwarding Detection) voor snelle fail-over
category: netwerken
subcategory: Routing & Redundantie
description: Legt uit hoe Bidirectional Forwarding Detection link- en padstoringen binnen milliseconden detecteert voor routingprotocollen zoals OSPF en BGP.
kind: concept
platform: Platformonafhankelijk (routers en Linux FRR)
difficulty: gevorderd
tech: [BFD, OSPF, BGP, FRR, Routing]
tags: [bfd, bidirectional forwarding detection, failover, routing, ospf, bgp, high availability, redundantie, milliseconden, rfc 5880, netwerkbeheer, frr]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [bgp-ospf-rip-routing-concepten, fhrp-hsrp-vrrp-gateway-redundantie, netwerk-ecmp-equal-cost-multipath-routing, etherchannel-lacp-link-aggregation]
status: general
errorcodes: []
source: IETF RFC 5880 Bidirectional Forwarding Detection (BFD) | https://datatracker.ietf.org/doc/html/rfc5880 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard timers van routingprotocollen zoals OSPF (standaard 40 seconden dead-interval) en BGP (standaard 90 tot 180 seconden hold-time) zijn te traag voor bedrijfskritische verbindingen zoals VoIP, VDI en datacenterkoppelingen. Wanneer er een mediaconverter, switch of L2-providernetwerk tussen twee routers staat, blijft de fysieke link vaak `up` terwijl het pad defect is. Met BFD detecteer je zo een storing binnen 150 tot 300 milliseconden en schakel je direct over naar een back-uppad.

## Werking en kernparameters

BFD is een lichtgewicht protocol (UDP-poort 3784 voor single-hop en 4784 voor multi-hop) dat losstaat van het onderliggende routingprotocol. Zodra een BFD-sessie wegvalt, geeft BFD direct een signaal aan gekoppelde cliënten zoals OSPF, BGP of statische routes.

| Parameter of modus | Standaardwaarde / uitleg | Praktijkadvies |
| :--- | :--- | :--- |
| `Asynchronous mode` | Beide routers sturen continu BFD-controlpakketten | Standaardmodus voor vrijwel alle routerkoppelingen |
| `Echo mode` | Lokale router stuurt pakketten die door de buur direct worden teruggestuurd | Verlaagt CPU-belasting bij hardware-offloading |
| `Desired Min TX` | Gewenste verzendinterval in milliseconden | Begin veilig met `50` tot `100` ms |
| `Required Min RX` | Minimale ontvangstinterval dat de router aankan | Gelijk houden aan TX voor symmetrische detectie |
| `Detect Multiplier` | Aantal gemiste pakketten voordat sessie `Down` gaat | Meestal `3` (bij 100 ms geeft dit 300 ms fail-over) |

## Configuratievoorbeeld (router en Linux FRR)

Op een zakelijke router stel je de BFD-timers op de interface in en koppel je BFD aan OSPF of BGP:

```text change admin
interface GigabitEthernet0/0/1
 description Uplink naar RTR-CORE-02
 ip address 10.20.10.1 255.255.255.252
 bfd interval 100 min_rx 100 multiplier 3
!
router ospf 10
 bfd all-interfaces
```

Op een Linux-router met FRRouting (FRR) maak je via `vtysh` een profiel aan en koppel je dit aan een BGP-buur:

```bash change admin
vtysh -c "configure terminal" \
  -c "bfd" \
  -c "profile CORE-FAST" \
  -c "detect-multiplier 3" \
  -c "transmit-interval 100" \
  -c "receive-interval 100" \
  -c "exit" \
  -c "router bgp 65010" \
  -c "neighbor 10.20.10.2 bfd profile CORE-FAST"
```

> [!VERIFIEER] De exacte commando-syntaxis, ondersteuning voor hardware-offloading en minimale timerwaarden verschillen per routerleverancier, OS-versie (IOS-XE, NX-OS, Junos, FRR) en licentieniveau. Controleer altijd de maximale BFD-sessies van het platform voordat je timers onder 50 ms instelt.

## Voorbeeld

Onderstaande uitvoer op `RTR-CORE-01` (`contoso.local`) toont een actieve BFD-sessie richting buur `10.20.10.2` via `GigabitEthernet0/0/1`, waarbij OSPF als geregistreerde cliënt is gekoppeld:

```text output
RTR-CORE-01# show bfd neighbors details
NeighAddr       LD/RD    RH/RS     State     Int
10.20.10.2      4097/4098 Up       Up        Gi0/0/1
Session state is UP and using echo function with 100 ms interval.
Local Diag: 0, Demand mode: 0, Poll bit: 0
MinTxInt: 100000, MinRxInt: 100000, Multiplier: 3
Received MinRxInt: 100000, Received Multiplier: 3
Holddown (hits): 0(0), Hello (hits): 100(48210)
Registered protocols: OSPF
```

## Veelvoorkomende fouten

- **Te agressieve timers zonder hardware-offloading**: Een interval van 10 ms op een CPU-gedreven router of virtuele appliance veroorzaakt valse fail-overs (`flapping`) bij korte CPU-pieken.
- **BFD maar aan één kant geactiveerd**: Beide buren moeten BFD ondersteunen en ingeschakeld hebben, anders blijft de sessie op `Down` of `Init` staan.
- **Firewall blokkeert UDP 3784 of 4784**: Control-plane policing (CoPP) of een tussenliggende firewall blokkeert BFD-verkeer waardoor sessies nooit opkomen.
- **L2-MTU of QoS-verwaarlozing**: Bij linkverzadiging zonder prioriteit voor control-plane verkeer raken BFD-pakketten vertraagd en klapt de routingtabel onterecht om.

## Controle achteraf

Controleer na configuratie of alle BFD-sessies op `Up` staan en test gecontroleerd een padonderbreking tijdens een onderhoudsvenster:

```bash safe
vtysh -c "show bfd peers brief"
```
---
id: netwerk-ecmp-equal-cost-multipath-routing
title: ECMP (Equal-Cost Multi-Path) routing en verkeersverdeling
category: netwerken
subcategory: Routing & Redundantie
description: Behandelt hoe routers bij gelijke routekosten verkeer over meerdere paden verdelen via flow-hashing en hoe je ECMP controleert.
kind: concept
platform: Platformonafhankelijk (Linux en L3-routers)
difficulty: gemiddeld
tech: [ECMP, OSPF, BGP, Linux iproute2, Routing]
tags: [ecmp, equal cost multipath, load balancing, routing, ospf, bgp, hashing, 5-tuple, nexthop, redundantie, bandbreedte, iproute2]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [bgp-ospf-rip-routing-concepten, netwerk-bfd-bidirectional-forwarding-detection, etherchannel-lacp-link-aggregation, netwerk-pbr-policy-based-routing-concept]
status: general
errorcodes: []
source: IETF RFC 2991 Multipath Issues in Unicast and Multicast Next-Hop Selection | https://datatracker.ietf.org/doc/html/rfc2991 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een router via twee of meer gelijkwaardige uplinks hetzelfde doelnetwerk kan bereiken, wil je zowel hogere totale bandbreedte als directe redundantie benutten. Met Equal-Cost Multi-Path (ECMP) plaatst de router meerdere next-hops met exact dezelfde metrische kosten in de routingtabel (RIB en FIB) en verdeelt het verkeer automatisch over de beschikbare paden.

## Hoe ECMP verkeer verdeelt

Om te voorkomen dat pakketten van één TCP-sessie uit volgorde aankomen (`out-of-order delivery`), gebruikt moderne netwerkapparatuur vrijwel altijd flow-gebaseerde hashing in plaats van per-packet verdeling.

| Methode / begrip | Werking | Kenmerk in de praktijk |
| :--- | :--- | :--- |
| `L3-hash (bron/doel IP)` | Berekent pad op basis van bron- en doel-IP | Eenvoudig, maar één drukke server gebruikt maar één pad |
| `L4 5-tuple hash` | Gebruikt bron-IP, doel-IP, protocol, bronpoort en doelpoort | Beste spreiding bij veel gelijktijdige sessies |
| `Per-packet` | Stuurt elk los pakket om en om over een ander pad | Veroorzaakt TCP-retransmissies, vrijwel nooit gewenst |
| `Maximum-paths` | Limiet aan aantal gelijktijdige ECMP-paden per bestemming | OSPF vaak standaard 4; BGP standaard 1 tot je het verhoogt |
| `Hash-polarisatie` | Meerdere routers gebruiken dezelfde hash-seed en kiezen steeds hetzelfde pad | Opgelost door per router een unieke hash-seed te gebruiken |

## Configuratievoorbeeld (Linux en router)

Op een Linux-router of -host voeg je een statische ECMP-route naar subnet `10.20.30.0/24` toe via twee next-hops met gelijk gewicht (`weight 1`):

```bash change admin
sudo ip route replace 10.20.30.0/24 \
  nexthop via 10.20.10.2 dev eth0 weight 1 \
  nexthop via 10.20.10.6 dev eth1 weight 1
```

Controleer op Linux dat L4-hashing actief is voor een betere verdeling over TCP- en UDP-sessies:

```bash change admin
sudo sysctl -w net.ipv4.fib_multipath_hash_policy=1
```

Op een OSPF- of BGP-router verhoog je zo nodig het maximum aantal gelijke paden:

```text change admin
router bgp 65010
 maximum-paths 4
```

> [!VERIFIEER] Bij BGP moeten alle vergeleken pad-attributen (zoals Weight, Local Preference, AS-Path lengte, Origin en MED) exact gelijk zijn voordat `maximum-paths` meerdere routes installeert. Ook verschilt de standaardwaarde van `fib_multipath_hash_policy` per Linux-kernelversie.

## Voorbeeld

Op `RTR-EDGE-01` binnen `contoso.local` toont de Linux-routingtabel dat verkeer richting de applicatieservers (`10.20.30.0/24`, waaronder `SRV-01` op `10.20.30.15`) evenredig over twee core-uplinks wordt verdeeld:

```text output
admin@RTR-EDGE-01:~$ ip route show 10.20.30.0/24
10.20.30.0/24 proto static
	nexthop via 10.20.10.2 dev eth0 weight 1
	nexthop via 10.20.10.6 dev eth1 weight 1

admin@RTR-EDGE-01:~$ ip route get 10.20.30.15
10.20.30.15 via 10.20.10.2 dev eth0 src 10.20.10.1 uid 1000
    cache
```

## Veelvoorkomende fouten

- **Asymmetrische routing door stateful firewalls**: Als uitgaand verkeer via firewall A loopt en retourverkeer via firewall B, dropt de stateful firewall het retourpakket omdat de sessietabel onbekend is.
- **Ongelijke OSPF-kosten vergeten**: Een verschil in interface-bandbreedte of `reference-bandwidth` zorgt voor andere kosten, waardoor maar één pad in de routingtabel komt.
- **Verwachten dat één kopieeractie dubbele snelheid haalt**: Eén enkele TCP-stroom (bijvoorbeeld één SMB-overdracht van `SRV-01`) blijft door flow-hashing altijd op één pad en haalt dus maximaal de snelheid van één link.
- **Geen snelle faaldetectie**: Zonder BFD blijft een router tijdelijk verkeer sturen naar een next-hop waarvan het achterliggende pad al is uitgevallen.

## Controle achteraf

Verifieer het gekozen pad, de interface-tellers op beide uplinks en het actieve hash-beleid:

```bash safe
ip -s link show eth0 && ip -s link show eth1 && sysctl net.ipv4.fib_multipath_hash_policy
```
---
id: netwerk-pbr-policy-based-routing-concept
title: Policy-Based Routing (PBR) concept en toepassing
category: netwerken
subcategory: Routing & Verkeerssturing
description: Laat zien hoe je met Policy-Based Routing verkeer afwijkend van de standaard routingtabel stuurt op basis van bron-IP, protocol of poort.
kind: procedure
platform: Linux (iproute2) en L3-routers
difficulty: gevorderd
tech: [PBR, Policy Routing, iproute2, Route-Map, Routing]
tags: [pbr, policy based routing, ip rule, route-map, dual wan, verkeerssturing, routingtabel, bron-ip, next-hop, firewall, netwerkbeheer, failover]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [bgp-ospf-rip-routing-concepten, firewall-zones-dmz-stateful-nat, netwerk-ecmp-equal-cost-multipath-routing, wireguard-openvpn-ipsec-vergelijking]
status: practice
errorcodes: []
source: Linux ip-rule en Policy Routing documentatie | https://man7.org/linux/man-pages/man8/ip-rule.8.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard IP-routing kijkt uitsluitend naar het bestemmingsadres van een pakket. In de praktijk wil je soms een uitzondering maken, bijvoorbeeld om het gasten-VLAN via een goedkope secundaire internetlijn te sturen terwijl bedrijfsverkeer over de primaire glasvezellijn gaat, of om specifiek verkeer langs een inspectie-appliance te leiden. Policy-Based Routing (PBR) maakt routering op basis van beleidsregels mogelijk.

## Vergelijking standaard routing en PBR

PBR wordt geëvalueerd vóórdat de router de reguliere bestemmingsgebaseerde routingtabel gebruikt. Als geen enkele beleidsregel overeenkomt, valt het pakket terug op de normale routingtabel.

| Aspect | Standaard routing | Policy-Based Routing (PBR) |
| :--- | :--- | :--- |
| Selectiecriterium | Alleen doel-IP (longest prefix match) | Bron-IP, doel-IP, protocol, poort, DSCP of inkomende interface |
| Evaluatievolgorde | Direct in de hoofd-FIB | Eerst beleidsregels (ACL / `ip rule`), daarna fallback naar hoofd-FIB |
| Toepassing | Regulier LAN/WAN-verkeer | Dual-WAN per VLAN, verkeer naar VPN-tunnel of proxy sturen |
| Beheerlast | Laag en voorspelbaar | Hoger; documentatie is verplicht om foutzoeken beheersbaar te houden |

## Configuratievoorbeeld (Linux en router)

Op een Linux-gateway (`GW-01`) maak je een aparte routingtabel `200` (`isp2`) voor het gastennetwerk `10.20.40.0/24`, zodat alleen dat subnet via de tweede ISP-gateway `198.51.100.1` naar buiten gaat:

```bash change admin
echo "200 isp2" | sudo tee -a /etc/iproute2/rt_tables
sudo ip route add default via 198.51.100.1 dev eth2 table isp2
sudo ip rule add from 10.20.40.0/24 lookup isp2 priority 100
```

Op een zakelijke router bereik je hetzelfde met een ACL, een `route-map` en koppeling op de inkomende VLAN-interface:

```text change admin
ip access-list extended ACL-GAST-WAN2
 permit ip 10.20.40.0 0.0.0.255 any
!
route-map PBR-GAST permit 10
 match ip address ACL-GAST-WAN2
 set ip next-hop verify-availability 198.51.100.1 10 track 1
!
interface Vlan40
 ip policy route-map PBR-GAST
```

> [!VERIFIEER] Op sommige routers of firewalls dwingt PBR pakketten naar de CPU als de gekozen match-criteria niet in TCAM-hardware passen. Ook moet je voor blijvende Linux-regels na herstart de configuratie vastleggen in Netplan, NetworkManager of `systemd-networkd`.

## Voorbeeld

Op `GW-01` (`contoso.local`) zie je na het instellen van de policy-regel dat verkeer vanaf `10.20.40.25` (gastennetwerk) via `eth2` (`198.51.100.1`) gaat, terwijl verkeer vanaf `SRV-01` (`10.20.10.5`) gewoon de standaard gateway blijft gebruiken:

```text output
admin@GW-01:~$ ip rule show
0:	from all lookup local
100:	from 10.20.40.0/24 lookup isp2
32766:	from all lookup main
32767:	from all lookup default

admin@GW-01:~$ ip route get 1.1.1.1 from 10.20.40.25
1.1.1.1 from 10.20.40.25 via 198.51.100.1 dev eth2 table isp2 uid 0
    cache
```

## Veelvoorkomende fouten

- **Inter-VLAN verkeer per ongeluk naar internet sturen**: Als de ACL `permit ip 10.20.40.0/24 any` bevat zonder eerdere uitzondering voor interne RFC 1918-subnetten, wordt ook lokaal verkeer richting de ISP-gateway gestuurd.
- **Geen beschikbaarheidscontrole (tracking) op de next-hop**: Wanneer de secundaire ISP uitvalt zonder `track` of health-check, blijft PBR pakketten in een zwart gat (`blackhole`) sturen.
- **Reverse Path Filtering (`rp_filter`) dropt pakketten op Linux**: Bij strikte `rp_filter=1` kunnen asymmetrische retourpaden worden geblokkeerd; controleer daarom `rp_filter=2` (loose mode) op dual-WAN interfaces.
- **Vergeten van NAT op de tweede WAN-interface**: Zonder uitgaande SNAT/masquerade voor het doorgestuurde subnet op `eth2` komt er geen enkel antwoord terug.

## Controle achteraf

Test de routebeslissing gericht met een bronadres uit het PBR-subnet én uit een regulier subnet:

```bash safe
ip rule show && ip route show table isp2 && ip route get 8.8.8.8 from 10.20.40.25
```
---
id: netwerk-qinq-metro-ethernet-wan
title: QinQ (IEEE 802.1ad) VLAN-stacking op Metro Ethernet WAN
category: netwerken
subcategory: WAN & Switching
description: Beschrijft hoe dubbel getagde Ethernet-frames met S-TAG en C-TAG klant-VLANs transparant over een provider-WAN vervoeren.
kind: reference
platform: Managed L2/L3-switches en provider-routers
difficulty: gevorderd
tech: [QinQ, IEEE 802.1ad, IEEE 802.1Q, Metro Ethernet, VLAN]
tags: [qinq, 802.1ad, vlan stacking, s-tag, c-tag, metro ethernet, wan, tpid, mtu, l2vpn, trunk, switching]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W1]
related: [mtu-mss-fragmentatie-pmtud, spanning-tree-stp-rstp-uitleg, etherchannel-lacp-link-aggregation, poe-bekabeling-utp-glasvezel]
status: general
errorcodes: []
source: IEEE 802.1Q / 802.1ad Provider Bridges standaardoverzicht | https://standards.ieee.org/ieee/802.1Q/10323/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een organisatie meerdere vestigingen op laag 2 wil koppelen over een Metro Ethernet-dienst van een telecomprovider, wil de klant zijn eigen VLAN-nummering (bijvoorbeeld VLAN 10, 20 en 30) behouden zonder conflicten met andere klanten op hetzelfde providernetwerk. Met QinQ (IEEE 802.1ad, ook wel VLAN-stacking genoemd) plakt de provider een buitenste Service-VLAN tag (`S-TAG`) om de oorspronkelijke klanttag (`C-TAG`) heen.

## Opbouw van een QinQ-frame en varianten

Een standaard 802.1Q-tag voegt 4 bytes toe aan de Ethernet-header. Bij QinQ komt daar een tweede 4-byte tag bij, waardoor het frame in totaal 8 bytes aan VLAN-tags bevat.

| Veld of variant | Waarde / werking | Praktische betekenis |
| :--- | :--- | :--- |
| `Outer S-TAG` | TPID `0x88A8` (4 bytes), beheerd door provider | Scheidt klanten op het Metro Ethernet-netwerk |
| `Inner C-TAG` | TPID `0x8100` (4 bytes), beheerd door klant | Blijft ongewijzigd van vestiging A naar vestiging B |
| `Frame-overhead` | Minimaal `1522` bytes L2-frame (payload 1500 + 18 + 4) | Switch-MTU op provider- en randpoorten moet omhoog |
| `Port-based QinQ` | Alle frames op de klantpoort krijgen dezelfde S-TAG | Eenvoudigst voor een transparante L2-point-to-point lijn |
| `Selective QinQ` | Kiest de S-TAG op basis van het binnenkomende C-VLAN | Handig om klantverkeer naar verschillende doelen te splitsen |
| `L2PT` | Layer 2 Protocol Tunneling voor STP, CDP en LLDP | Voorkomt dat klant-BPDU's de provider-switch verstoren |

## Configuratievoorbeeld op een randswitch

Op de provider-randswitch krijgt de klantpoort (`dot1q-tunnel`) S-VLAN 500 toegewezen, terwijl de uplink naar het Metro Ethernet-netwerk een normale trunk met verhoogde MTU is:

```text change admin
system mtu 1508
!
vlan 500
 name KLANT-CONTOSO-SVLAN
!
interface GigabitEthernet1/0/1
 description Klantpoort Contoso Vestiging A
 switchport access vlan 500
 switchport mode dot1q-tunnel
 l2protocol-tunnel stp
 l2protocol-tunnel lldp
!
interface TenGigabitEthernet1/1/1
 description Uplink Metro Ethernet Core
 switchport mode trunk
 switchport trunk allowed vlan 500
```

> [!VERIFIEER] Oudere switches gebruiken soms TPID `0x8100` voor zowel de S-TAG als de C-TAG in plaats van de officiële IEEE 802.1ad-waarde `0x88A8`. Stem de exacte TPID, toegestane L2-MTU (bijvoorbeeld 1508 of 9000 bytes) en L2PT-instellingen altijd af met de WAN-provider.

## Voorbeeld

Op `SW-EDGE-01` voor de koppeling van `contoso.local` controleer je welke poorten in `dot1q-tunnel` staan en of de klant-VLANs (10, 20 en 30) transparant binnen S-VLAN 500 worden doorgegeven:

```text output
SW-EDGE-01# show dot1q-tunnel interface GigabitEthernet1/0/1
dot1q-tunnel mode LAN Port(s)
-----------------------------
Gi1/0/1

SW-EDGE-01# show l2protocol-tunnel interface GigabitEthernet1/0/1
COS for Encapsulated Packets: 5
Port                Protocol    Shutdown  Drop      Encapsulation Decapsulation
                                Threshold Threshold Counter       Counter
------------------- ----------- --------- --------- ------------- -------------
Gi1/0/1             stp         ----      ----      1428          1425
                    lldp        ----      ----      312           310
```

## Veelvoorkomende fouten

- **Vergeten de system-MTU te verhogen**: Blijft de switch op 1500 bytes L3-MTU zonder ruimte voor de extra 4-byte S-TAG, dan worden maximale Ethernet-frames van 1500 bytes stilletjes weggegooid (`baby giants`).
- **TPID-mismatch tussen provider en eigen switch**: Als de ene zijde `0x88A8` verwacht en de andere `0x8100` verstuurt, herkent de ontvangende switch de buitenste tag niet.
- **Spanning Tree-lussen of geblokkeerde poorten**: Zonder L2PT kunnen STP-BPDU's van de klant botsen met het providernetwerk of juist niet aankomen aan de overkant, wat tot L2-lussen leidt.
- **Native VLAN verkeerd ingesteld op klanttrunk**: Ongemarkeerd verkeer op de klanttrunk kan zonder duidelijke afspraak in het verkeerde VLAN op de tegenlocatie belanden.

## Controle achteraf

Controleer de MTU op het hele L2-pad, de tunnelstatus van de klantpoort en test met een `ping` van 1472 bytes met Don't Fragment-bit tussen beide vestigingen:

```text safe
show system mtu
show interfaces GigabitEthernet1/0/1 counters errors
```
---
id: netwerk-jumbo-frames-opslagnetwerken
title: Jumbo frames (MTU 9000) in opslagnetwerken
category: netwerken
subcategory: Opslag & Datacenternetwerken
description: Legt uit hoe je jumbo frames met MTU 9000 end-to-end configureert en verifieert voor iSCSI- en NFS-opslagnetwerken zonder pakketverlies.
kind: procedure
platform: Windows Server 2022/2025, Linux en datacenter-switches
difficulty: gemiddeld
tech: [Jumbo Frames, MTU 9000, iSCSI, NFS, Ethernet]
tags: [jumbo frames, mtu 9000, iscsi, nfs, storage netwerk, opslagnetwerk, san, fragmentatie, ping df, ethernet, datacenter, throughput]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [mtu-mss-fragmentatie-pmtud, etherchannel-lacp-link-aggregation, netwerk-qinq-metro-ethernet-wan, wireshark-tcpdump-filters]
status: practice
errorcodes: []
source: Microsoft Learn Ethernet en Jumbo Packet configuratie | https://learn.microsoft.com/en-us/windows-server/networking/technologies/network-subsystem/net-sub-performance-tuning-nics | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Opslagprotocollen zoals iSCSI en NFS verplaatsen grote blokken data tussen hypervisors, servers en een SAN of NAS. Met de standaard Ethernet-MTU van 1500 bytes zijn er zes keer zoveel pakketten en interrupts nodig als bij jumbo frames van 9000 bytes. Door op een toegewijd opslag-VLAN end-to-end MTU 9000 in te schakelen, verlaag je CPU-overhead en verbeter je doorvoersnelheid en stabiliteit.

## Standaard frames versus jumbo frames

Jumbo frames werken alleen betrouwbaar als elke schakel in het pad (server-NIC, virtuele switch, fysieke switchpoort en opslagcontroller) de verhoogde grootte ondersteunt.

| Instelling | Standaard Ethernet | Jumbo Frames (opslag) | Opmerking |
| :--- | :--- | :--- | :--- |
| `L3 IP MTU` | `1500` bytes | `9000` bytes | Maximale grootte van het IP-pakket |
| `Switch L2 MTU` | `1518` tot `1522` bytes | `9216` bytes | Ruimte voor Ethernet-header, VLAN-tag en FCS |
| `IPv4 ping payload (DF)` | `1472` bytes | `8972` bytes | `9000` minus 20 bytes IP-header en 8 bytes ICMP |
| `IPv6 ping payload (DF)` | `1452` bytes | `8952` bytes | `9000` minus 40 bytes IPv6-header en 8 bytes ICMPv6 |

## End-to-end configuratie

Stel eerst op de opslagswitch een ruime L2-MTU in (vaak `9216` bytes) op alle relevante toegangspoorten en trunks:

```text change admin
interface range TenGigabitEthernet1/0/1 - 12
 description SAN- en Hypervisor-opslagpoorten
 switchport access vlan 50
 mtu 9216
```

Stel daarna op een Windows Server-host (`SRV-01`) de `JumboPacket`-eigenschap in op de dedicated opslag-NIC:

```powershell change admin
Get-NetAdapterAdvancedProperty -Name "NIC-Storage-A" -RegistryKeyword "*JumboPacket"
Set-NetAdapterAdvancedProperty -Name "NIC-Storage-A" -RegistryKeyword "*JumboPacket" -RegistryValue 9014
```

Op een Linux-opslagclient pas je de interface-MTU tijdelijk aan met `ip` (en blijvend in Netplan of `nmcli`):

```bash change admin
sudo ip link set dev ens224 mtu 9000
```

> [!VERIFIEER] Op Windows Server tonen sommige NIC-drivers `9014` (inclusief 14-byte Ethernet-header) en andere drivers `9000` of `9088` als geldige `*JumboPacket`-waarde. Controleer altijd eerst de toegestane waarden met `Get-NetAdapterAdvancedProperty` voordat je de waarde wijzigt.

## Voorbeeld

Vanaf hypervisor `SRV-01` (`contoso.local`) test je met een niet-fragmenteerbare ICMP-echo van `8972` bytes of het volledige pad naar opslagcontroller `SAN-01` (`10.20.50.10`) zonder fragmentatie werkt:

```text output
PS C:\> ping 10.20.50.10 -f -l 8972 -n 3

Pingen naar 10.20.50.10 met 8972 bytes aan gegevens:
Antwoord van 10.20.50.10: bytes=8972 tijd<1 ms TTL=64
Antwoord van 10.20.50.10: bytes=8972 tijd<1 ms TTL=64
Antwoord van 10.20.50.10: bytes=8972 tijd<1 ms TTL=64

Ping-statistieken voor 10.20.50.10:
    Pakketten: verzonden = 3, ontvangen = 3, verloren = 0 (0% verlies)
```

## Veelvoorkomende fouten

- **Eén schakel in het pad vergeten**: Als de virtuele switch (vSwitch) of de inter-switch trunk nog op 1500 bytes staat, slagen kleine pings wel maar hangen iSCSI-schrijfopdrachten met vreemde time-outs.
- **Jumbo frames activeren op een gedeeld management- of gebruikers-VLAN**: Clients op 1500 bytes en routers zonder goede PMTUD krijgen dan verbindingsproblemen; beperk MTU 9000 tot een gescheiden opslag-VLAN.
- **Testen met `ping -l 9000` in plaats van `8972`**: Door de 28 bytes aan IP- en ICMP-headers overschrijdt een payload van 9000 bytes de MTU van 9000 en faalt de DF-test onterecht.
- **Korte link-onderbreking vergeten**: Het wijzigen van `*JumboPacket` reset de netwerkadapter op Windows Server kortstondig; voer dit altijd per multipathing-pad (MPIO) of in een onderhoudsvenster uit.

## Controle achteraf

Verifieer de effectieve MTU-instelling op de host en voer vanaf elke opslag-NIC een DF-ping uit naar elk target-IP:

```powershell safe
Get-NetIPInterface -InterfaceAlias "NIC-Storage-A" -AddressFamily IPv4 | Select-Object InterfaceAlias, NlMtu
```

```bash safe
ping -M do -s 8972 -c 3 10.20.50.10
```
