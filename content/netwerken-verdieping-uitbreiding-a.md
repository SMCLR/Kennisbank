---
id: bgp-sessie-states-peering-uitleg
title: BGP-sessiestaten en eBGP versus iBGP peering begrijpen
category: netwerken
subcategory: routing
description: Uitleg over de zes BGP-toestanden in de Finite State Machine, het verschil tussen eBGP en iBGP en het oplossen van vastgelopen BGP-sessies.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [BGP, TCP, FRRouting, Cisco IOS]
tags: [bgp, ebgp, ibgp, peering, finite state machine, active, idle, opensent, established, autonomous system, asn, routing]
wp: [P2-K1-W1, P2-K1-W2, B1-K2-W2]
related: [bgp-ospf-rip-routing-concepten, ospf-areas-lsa-buurrelaties-concept, sd-wan-mpls-wan-verbindingen-vergelijking, mtu-mss-fragmentatie-pmtud]
status: official
errorcodes: []
source: IETF RFC 4271 Border Gateway Protocol 4 | https://datatracker.ietf.org/doc/html/rfc4271 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je gebruikt deze kennis bij het opzetten, controleren en troubleshooten van Border Gateway Protocol (BGP) verbindingen tussen autonome systemen (ISP-koppelingen, datacenters, MPLS-uplinks of cloud-VPN's). Wanneer een BGP-peer blijft hangen in `Idle` of `Active`, kun je aan de hand van de BGP-sessiestaten direct herleiden of het probleem in de IP-routering, TCP-poort `179` of de BGP-parameters zit.

## BGP Finite State Machine en Peering-typen

BGP bouwt geen eigen transportlaag op via multicast zoals OSPF, maar gebruikt een expliciet geconfigureerde unicast TCP-sessie op poort `179`. Elke buurrelatie doorloopt zes vaste toestanden voordat prefixen worden uitgewisseld.

| BGP-status | Wat gebeurt er op dit moment | Veelvoorkomende oorzaak bij vastlopen |
| :--- | :--- | :--- |
| `Idle` | Startstatus; BGP zoekt in de routingtabel een pad naar het buur-IP | Geen route naar de peer, interface `down` of admin-shutdown / max-prefix bereikt |
| `Connect` | BGP wacht tot de drieweg TCP-handshake op poort `179` slaagt | Pakketverlies onderweg of trage retourroute |
| `Active` | Eerste TCP-poging mislukte; router probeert actief opnieuw te verbinden | Firewall blokkeert TCP `179`, verkeerd buur-IP of ontbrekende `update-source` |
| `OpenSent` | TCP is open; `OPEN`-bericht met ASN, Router-ID en timers is verstuurd | Verkeerd `remote-as` ingesteld, BGP-versieverschil of MD5-wachtwoordfout |
| `OpenConfirm` | `OPEN` geaccepteerd; router wacht op eerste `KEEPALIVE` of `NOTIFICATION` | Hold-timer mismatch of plotselinge sessie-reset door beleid |
| `Established` | Sessie is volledig actief; `UPDATE`-berichten met routes worden gewisseld | Niet vastgelopen; dit is de gewenste eindstatus |

### Verschil tussen eBGP en iBGP

Bij **eBGP** (External BGP) staan routers in verschillende Autonomous Systems (bijv. `AS 65001` en `AS 65002`). Standaard heeft een eBGP-pakket een IP-TTL van `1` (direct verbonden subnet), past de verzender `next-hop` automatisch aan naar zichzelf en heeft de route een lage Administrative Distance (vaak `20`).

Bij **iBGP** (Internal BGP) zitten beide routers in hetzelfde AS. De IP-TTL is `255`, peering gebeurt vrijwel altijd op stabiele Loopback-interfaces (zodat een enkele fysieke linkbreuk de sessie niet verbreekt) en het `next-hop` attribuut wordt standaard **niet** aangepast. Daarom gebruik je op edge-routers bijna altijd `next-hop-self` richting interne iBGP-buren, en voorkomt de iBGP split-horizon regel lussen door iBGP-geleerde routes niet door te sturen naar andere iBGP-peers (op te lossen met full-mesh of een Route Reflector).

> [!VERIFIEER] Syntaxis voor BGP verschilt tussen Cisco IOS-XE, FRRouting (Linux) en Juniper Junos. Controleer ook of jouw versie standaard `bgp ebgp-requires-policy` (RFC 8212) actief heeft staan, waardoor een `Established` sessie zonder route-map toch `0` prefixen adverteert of ontvangt.

```text safe
! Basisconfiguratie sjabloon (FRRouting / Cisco IOS-stijl) op RTR-EDGE-01
router bgp 65010
 bgp router-id 10.255.0.1
 ! eBGP sessie naar ISP-router op direct WAN-linknetwerk
 neighbor 198.51.100.1 remote-as 65000
 neighbor 198.51.100.1 password SterkGeheim2026
 ! iBGP sessie naar interne core-router via Loopback0
 neighbor 10.255.0.2 remote-as 65010
 neighbor 10.255.0.2 update-source Loopback0
 !
 address-family ipv4 unicast
  network 10.20.0.0 mask 255.255.0.0
  neighbor 198.51.100.1 route-map RM-ISP-IN in
  neighbor 198.51.100.1 route-map RM-ISP-OUT out
  neighbor 10.255.0.2 next-hop-self
 exit-address-family
```

## Voorbeeld

Op edge-router `RTR-EDGE-01` (`contoso.local`) controleer je twee BGP-sessies: de primaire ISP-peer (`198.51.100.1`) is gezond, maar de secundaire iBGP-peer (`10.255.0.2` op `RTR-CORE-02`) wisselt steeds tussen `Connect` en `Active` omdat een host-firewall TCP-poort `179` tegenhoudt.

```bash safe
vtysh -c "show ip bgp summary"
ss -tnp | grep 179
```

```text output
IPv4 Unicast Summary (VRF default):
BGP router identifier 10.255.0.1, local AS number 65010 vrf-id 0
Neighbor        V         AS   MsgRcvd   MsgSent   TblVer  InQ OutQ  Up/Down State/PfxRcd   PfxSnt
198.51.100.1    4      65000     14520     14518        0    0    0 05d04h12m            4        2
10.255.0.2      4      65010         0         0        0    0    0    never       Active        0

ESTAB  0      0      198.51.100.2:49218    198.51.100.1:179   users:(("bgpd",pid=1142,fd=19))
```

Zodra er een getal staat onder `State/PfxRcd` (zoals `4`), weet je zeker dat de sessie `Established` is en vier prefixen heeft ontvangen. Staat er een woord zoals `Active` of `Idle`, dan is de sessie nog niet tot stand gekomen.

## Veelvoorkomende fouten

- **Verwarren van `Active` met een werkende verbinding**: in BGP betekent `Active` juist dat de router nog **zoekende** is om TCP-poort `179` te openen en de sessie dus kapot is.
- **Ontbrekende `update-source` bij Loopback-peering**: als `RTR-EDGE-01` via fysiek IP `10.20.10.5` een pakket stuurt terwijl de buur een sessie vanaf Loopback `10.255.0.1` verwacht, weigert de buur het TCP-pakket direct.
- **eBGP op Loopbacks zonder `ebgp-multihop`**: omdat eBGP standaard `TTL=1` gebruikt, wordt een pakket naar een Loopback-adres van de overkant gedropt zodra de router het naar de interne loopback-interface moet routeren.
- **Vergeten van `next-hop-self` richting iBGP**: interne routers leren dan wel de externe prefixen, maar kennen het publieke WAN-transitnetwerk (`198.51.100.0/30`) niet, waardoor de route niet in de actieve routingtabel verschijnt.

## Controle achteraf

Controleer na het aanpassen van een BGP-sessie zowel de sessiestatus als de geadverteerde en ontvangen routes zonder de sessie hard te verbreken (gebruik bij voorkeur soft-reconfiguration / route-refresh):

```bash safe
vtysh -c "show ip bgp neighbors 198.51.100.1"
vtysh -c "show ip bgp neighbors 198.51.100.1 advertised-routes"
vtysh -c "show ip bgp neighbors 198.51.100.1 routes"
```
---
id: ospf-areas-lsa-buurrelaties-concept
title: OSPF-areas, LSA-typen en buurrelaties in bedrijfsnetwerken
category: netwerken
subcategory: routing
description: Overzicht van OSPF-buurrelatiestaten, DR/BDR-verkiezing, multi-area hierarchie met Area 0 en de belangrijkste LSA-typen voor interne routering.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [OSPF, OSPFv2, OSPFv3, FRRouting, Cisco IOS]
tags: [ospf, area 0, backbone, abr, asbr, lsa, link state, dr, bdr, exstart, full, two-way, igp]
wp: [P2-K1-W1, P2-K1-W2, B1-K2-W2]
related: [bgp-ospf-rip-routing-concepten, bgp-sessie-states-peering-uitleg, mtu-mss-fragmentatie-pmtud, fhrp-hsrp-vrrp-gateway-redundantie]
status: official
errorcodes: []
source: IETF RFC 2328 OSPF Version 2 | https://datatracker.ietf.org/doc/html/rfc2328 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je past dit concept toe bij het ontwerpen en beheren van dynamische interne routering (IGP) in middelgrote tot grote campus- en datacenternetwerken. Met OSPF verdeel je een groot netwerk in beheersbare gebieden (`Areas`), beperk je het opnieuw berekenen van het Dijkstra SPF-algoritme bij link-flaps en los je vastgelopen buurrelaties (zoals `ExStart` of `Init`) gericht op.

## OSPF-hierarchie, rollen en LSA-typen

OSPF is een link-state protocol op IP-protocolnummer `89` (multicast `224.0.0.5` voor alle OSPF-routers en `224.0.0.6` voor Designated Routers). Elke router binnen dezelfde Area bouwt een identieke Link-State Database (LSDB) op via Link-State Advertisements (LSA's).

Om de LSDB klein en stabiel te houden bij schaalvergroting, dwingt OSPF een twee-laags hierarchie af rondom **Area 0 (Backbone Area)**:
- **Internal Router**: alle interfaces vallen binnen een enkele Area.
- **ABR (Area Border Router)**: verbindt een reguliere of stub-area met `Area 0` en vat routes samen tussen gebieden.
- **ASBR (Autonomous System Boundary Router)**: herdistribueert externe routes (bijv. statische WAN-routes of BGP) het OSPF-domein in.

| LSA-type | Naam | Afzender en reikwijdte | Inhoud in de praktijk |
| :--- | :--- | :--- | :--- |
| `Type 1` | Router LSA | Elke router; blijft binnen de eigen Area | Eigen direct verbonden links, kosten en buur-ID's |
| `Type 2` | Network LSA | Designated Router (DR); blijft binnen de Area | Lijst van gekoppelde routers op een broadcast-segment (VLAN) |
| `Type 3` | Summary LSA | ABR; gaat tussen Areas via `Area 0` | Subnetten uit een andere Area zonder gedetailleerde topologie |
| `Type 4` | ASBR Summary LSA | ABR; naar andere Areas | Bereikbaarheid (Router-ID) van de ASBR |
| `Type 5` | Autonomous System External | ASBR; door het hele OSPF-domein (behalve Stub) | Externe routes van buiten OSPF (bijv. `E1` of `E2` default route) |
| `Type 7` | NSSA External LSA | ASBR in een Not-So-Stubby Area (NSSA) | Externe route binnen NSSA; ABR vertaalt deze naar `Type 5` richting `Area 0` |

### Buurrelatiestaten en DR/BDR-gedrag

Op broadcast-netwerken (Ethernet) verkiezen routers een **DR** en **BDR** op basis van hoogste OSPF-prioriteit (`1` standaard; `0` doet nooit mee) en bij gelijke stand hoogste `Router-ID`. Twee niet-DR routers (`DROTHER`) blijven onderling legitiem in de status `2-Way` staan en gaan alleen naar `Full` met de DR en BDR. Op directe router-naar-router verbindingen stel je bij voorkeur `ip ospf network point-to-point` in om 40 seconden DR-wachttijd over te slaan.

Voor een geldige buurrelatie moeten op beide zijden vier zaken exact overeenkomen: **Area-ID**, **Hello/Dead-timers**, **Authenticatie** en **Stub-area vlaggen**, plus een passend IP-subnet en gelijke IP-MTU.

> [!VERIFIEER] Standaard berekent OSPF padkosten als `100 Mbps / bandbreedte`, waardoor `1 Gbps`, `10 Gbps` en `40 Gbps` allemaal kost `1` krijgen. Pas op alle routers in het domein gelijktijdig `auto-cost reference-bandwidth 100000` (100 Gbps) toe.

```text safe
! Voorbeeldconfiguratie op ABR RTR-CORE-01 (FRRouting / Cisco IOS-stijl)
router ospf
 ospf router-id 10.255.0.11
 auto-cost reference-bandwidth 100000
 passive-interface default
 no passive-interface eth0
 no passive-interface eth1
 network 10.10.0.0/24 area 0
 network 10.20.10.0/24 area 10
 area 10 stub no-summary
!
interface eth0
 ip ospf network point-to-point
```

## Voorbeeld

Op kernrouter `RTR-CORE-01` controleer je twee OSPF-koppelingen: `RTR-CORE-02` op een point-to-point glasvezel (`eth0`) in `Area 0`, en twee distributieswitches op een gedeeld management-VLAN (`eth1`) in `Area 10`.

```bash safe
vtysh -c "show ip ospf neighbor"
vtysh -c "show ip ospf database summary"
```

```text output
Neighbor ID     Pri State           Dead Time Address         Interface            RXmtL RqstL DBsmL
10.255.0.12       1 Full/ -           36.412s 10.10.0.2       eth0:10.10.0.1           0     0     0
10.255.0.21     100 Full/DR           38.105s 10.20.10.5      eth1:10.20.10.1          0     0     0
10.255.0.22       0 2-Way/DROTHER     33.890s 10.20.10.6      eth1:10.20.10.1          0     0     0
```

Hier zie je dat `10.255.0.12` `Full/ -` is (geen DR-verkiezing vanwege point-to-point), `10.255.0.21` de `DR` is, en dat een `2-Way/DROTHER` tussen twee niet-DR routers op `eth1` normaal gedrag is als `RTR-CORE-01` zelf ook `DROTHER` is.

## Veelvoorkomende fouten

- **Blijven hangen in `ExStart` of `Exchange`**: in 90% van de gevallen wijkt de IP-MTU af tussen beide interfaces (bijv. `1500` aan de ene kant en `9000` jumbo frames aan de andere kant).
- **Onbedoeld OSPF spreken op gebruikers-VLAN's**: zonder `passive-interface default` verstuurt de router Hello-pakketten op client-netwerken, waardoor een aanvaller op een werkstation valse OSPF-routes kan injecteren.
- **Niet-aaneengesloten `Area 0` of vergeten backbone-koppeling**: een Area die alleen aan `Area 10` hangt zonder fysieke of virtuele link naar `Area 0` ontvangt geen inter-area routes.
- **Dubbele Router-ID of wisselende fysieke IP's**: als er geen vaste `router-id` of Loopback-interface is ingesteld, kan na een herstart een ander IP als Router-ID gekozen worden.

## Controle achteraf

Verifieer dat de LSDB gesynchroniseerd is, dat `passive-interface` actief staat op eindgebruikersnetwerken en dat de berekende OSPF-routes (`O`, `O IA`, `O E2`) met de verwachte kosten in de routingtabel staan:

```bash safe
vtysh -c "show ip ospf interface brief"
vtysh -c "show ip route ospf"
```
---
id: vlan-private-vlan-q-in-q-concept
title: VLAN-segmentatie, Private VLANs en 802.1ad Q-in-Q uitgelegd
category: netwerken
subcategory: switching
description: Vergelijking van reguliere 802.1Q VLANs, client-isolatie op Laag 2 met Private VLANs (PVLAN) en dubbele VLAN-tagging via IEEE 802.1ad Q-in-Q.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [IEEE 802.1Q, Private VLAN, IEEE 802.1ad, Linux Bridge, Cisco IOS]
tags: [vlan, 802.1q, pvlan, private vlan, isolated, community, promiscuous, q-in-q, 802.1ad, s-tag, c-tag, mtu]
wp: [P2-K1-W1, B1-K2-W1, P2-K1-W2]
related: [spanning-tree-stp-rstp-uitleg, etherchannel-lacp-link-aggregation, mtu-mss-fragmentatie-pmtud, firewall-zones-dmz-stateful-nat]
status: official
errorcodes: []
source: IEEE 802.1Q Bridges and Bridged Networks Standard | https://1.ieee802.org/tsn/802-1q/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je gebruikt deze technieken wanneer standaard `802.1Q` VLAN-segmentatie tekortschiet. Met **Private VLANs (PVLAN)** isoleer je servers of gasten binnen exact hetzelfde IP-subnet zonder voor elke machine een apart `/30`-subnet en VLAN te verspillen. Met **Q-in-Q (IEEE 802.1ad)** transporteer je als provider of datacenterbeheerder complete VLAN-trunks van klanten transparant over een gedeelde infrastructuur.

## Standaard VLAN versus PVLAN en Q-in-Q

Bij een standaard `802.1Q` VLAN voegt een switch een tag van `4 bytes` (EtherType `0x8100`, 12-bit VLAN-ID van `1` t/m `4094`) toe aan een Ethernet-frame op trunk-poorten. Alle hosts in hetzelfde VLAN zitten in een gedeeld broadcastdomein en kunnen op Laag 2 rechtstreeks met elkaar communiceren.

### Private VLAN (PVLAN) poortrollen

Een Private VLAN splitst een enkel IP-subnet (het **Primary VLAN**) op Laag 2 onderverdeeld in gekoppelde **Secondary VLANs**, zodat verkeer gedwongen via de upstream firewall of default gateway loopt:

| PVLAN-type / Poortrol | Communiceert met | Typische toepassing |
| :--- | :--- | :--- |
| **Promiscuous poort** (Primary VLAN) | Alle poorten binnen het PVLAN (`Isolated`, `Community` en andere `Promiscuous`) | Default gateway, firewall-interface of gedeelde backupserver |
| **Isolated VLAN** (max. 1 per Primary) | Uitsluitend `Promiscuous` poorten; **niet** met andere `Isolated` of `Community` hosts | DMZ-webservers, hotelkamers, publieke gastenpoorten |
| **Community VLAN** (meerdere mogelijk) | Eigen `Community`-groep en `Promiscuous` poorten; **niet** met andere communities | Geclusterde applicatieservers van een enkele klant in gedeeld subnet |

### IEEE 802.1ad Q-in-Q (Double Tagging)

Bij Q-in-Q zet de toegangs-switch van de serviceprovider een extra buitenste VLAN-tag voor het frame van de klant, zonder de oorspronkelijke klant-VLAN's te overschrijven:
- **C-Tag (Customer Tag)**: binnenste tag (`0x8100`), beheerd door de klant (bijv. VLAN `10`, `20`, `30`).
- **S-Tag (Service Tag)**: buitenste tag (`0x88a8` in `802.1ad`), beheerd door de provider om klant A (`S-VLAN 500`) strikt te scheiden van klant B (`S-VLAN 501`).

Elke extra tag voegt `4 bytes` toe aan het Ethernet-frame. Zonder verhoging van de systeem-MTU op het providernetwerk naar ten minste `1504` of `1508` bytes vallen maximale frames van `1500` bytes weg.

> [!VERIFIEER] Voor Private VLANs op Cisco Catalyst switches moet VTP in modus `transparent` of `off` staan. Onder Linux ondersteunt `ip link` standaard `802.1ad` en bridge port isolation (`isolated on`), maar verschilt de PVLAN-implementatie per NOS zoals Cumulus Linux of Arista EOS.

```bash change admin
# Linux-voorbeeld: 802.1ad S-VLAN 500 met daarbinnen 802.1Q C-VLAN 20 aanmaken op SRV-HV-01
ip link set dev eno1 mtu 1508
ip link add link eno1 name eno1.500 type vlan proto 802.1ad id 500
ip link add link eno1.500 name eno1.500.20 type vlan proto 802.1Q id 20
ip addr add 10.20.10.5/24 dev eno1.500.20
ip link set dev eno1.500 up
ip link set dev eno1.500.20 up
```

```text safe
! Cisco IOS-sjabloon voor Private VLAN (Primary 100, Isolated 101, Community 102)
vtp mode transparent
vlan 101
 private-vlan isolated
vlan 102
 private-vlan community
vlan 100
 private-vlan primary
 private-vlan association 101,102
!
interface GigabitEthernet1/0/1
 description Uplink naar Firewall FW-01
 switchport mode private-vlan promiscuous
 switchport private-vlan mapping 100 101,102
!
interface GigabitEthernet1/0/10
 description DMZ Webserver SRV-WEB-01
 switchport mode private-vlan host
 switchport private-vlan host-association 100 101
```

## Voorbeeld

Op Linux hypervisor `SRV-HV-01` controleer je met `ip -d link` of de dubbele Q-in-Q interface correct met `802.1ad` (buitenste tag `500`) en `802.1Q` (binnenste tag `20`) en passende MTU actief is.

```bash safe
ip -d link show dev eno1.500
ip -d link show dev eno1.500.20
```

```text output
6: eno1.500@eno1: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1504 qdisc noqueue state UP mode DEFAULT
    link/ether 00:50:56:9a:12:40 brd ff:ff:ff:ff:ff:ff promiscuity 0
    vlan protocol 802.1ad id 500 <REORDER_HDR> numtxqueues 1 numrxqueues 1
7: eno1.500.20@eno1.500: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc noqueue state UP mode DEFAULT
    link/ether 00:50:56:9a:12:40 brd ff:ff:ff:ff:ff:ff promiscuity 0
    vlan protocol 802.1Q id 20 <REORDER_HDR> numtxqueues 1 numrxqueues 1
```

De keten klopt: fysieke poort `eno1` heeft MTU `1508`, `eno1.500` houdt `1504` over voor de S-Tag, en de virtuele klantinterface `eno1.500.20` levert een schone `1500` byte MTU op voor `10.20.10.5`.

## Veelvoorkomende fouten

- **MTU niet verhogen op Q-in-Q transportswitches**: gewone `ping` werkt dan prima (kleine pakketten), maar grote TLS-handshakes of bestandsoverdrachten lopen vast door stille drops boven `1496` bytes.
- **Proxy ARP aan laten staan op de default gateway van een PVLAN**: als de router Proxy ARP beantwoordt, stuurt hij verkeer tussen twee `Isolated` hosts alsnog op Laag 3 naar elkaar terug zonder firewall-inspectie.
- **Native VLAN mismatch op Q-in-Q tunnels**: ongetagd L2-protocolverkeer (zoals STP, LACP of LLDP van de klant) wordt zonder `l2protocol-tunnel` opgeslokt door de switch van de provider in plaats van doorgestuurd.
- **Vergeten van PVLAN-mapping op SVIs of trunks**: tussen meerdere switches vereist PVLAN speciale PVLAN-trunkconfiguratie of EVPN/VXLAN-alternatieven.

## Controle achteraf

Test bij een Private VLAN vanaf `SRV-WEB-01` (`10.20.10.5`) of de default gateway wel bereikbaar is en een naburige isolated host (`10.20.10.6`) geblokkeerd wordt; controleer bij Q-in-Q altijd met een niet-gefragmenteerde ping van `1472` bytes payload (`1500` bytes IP-totaal):

```bash safe
ping -c 3 -M do -s 1472 10.20.10.1
```
---
id: nac-8021x-mab-radius-netwerktoegang
title: Netwerktoegangscontrole (NAC) met IEEE 802.1X, MAB en RADIUS
category: netwerken
subcategory: netwerkbeveiliging
description: Inrichting en werking van poortgebaseerde netwerktoegang met 802.1X, EAP-TLS, MAC Authentication Bypass (MAB), RADIUS CoA en dynamische VLAN-toewijzing.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [IEEE 802.1X, RADIUS, EAP-TLS, FreeRADIUS, Windows NPS]
tags: [nac, 802.1x, dot1x, radius, eap-tls, peap, mab, supplicant, authenticator, dynamic vlan, coa, netwerktoegang]
wp: [P2-K1-W2, B1-K2-W1, P2-K2-W2]
related: [wifi-wpa2-wpa3-enterprise-8021x, vlan-private-vlan-q-in-q-concept, firewall-zones-dmz-stateful-nat, poe-bekabeling-utp-glasvezel]
status: official
errorcodes: []
source: IEEE 802.1X Port-Based Network Access Control | https://1.ieee802.org/security/802-1x/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je zet Network Access Control (NAC) op basis van `IEEE 802.1X` in om te voorkomen dat onbekende laptops, rogue switches of ongeautoriseerde apparaten zomaar op een wandcontactdoos in een kantoor of school kunnen inprikken. Pas na succesvolle authenticatie opent de switchpoort en plaatst de switch het apparaat dynamisch in het juiste VLAN (bijvoorbeeld Werkplek, Printer of Quarantaine).

## Architectuur: de drie 802.1X-rollen en authenticatievormen

Zolang een poort nog niet geautoriseerd is, blokkeert de switch al het reguliere IP-verkeer en laat hij alleen `EAPOL` (EAP over LAN, EtherType `0x888e`) frames toe tussen client en switch. De switch verpakt die EAP-berichten vervolgens in `RADIUS` (UDP `1812` voor authenticatie, UDP `1813` voor accounting en UDP `3799` voor Change of Authorization / CoA) richting de centrale server.

| Component / Methode | Rol of werking | Sterkte en gebruik in de praktijk |
| :--- | :--- | :--- |
| **Supplicant** | Clientsoftware op werkstation (`Wired AutoConfig` op Windows, `wpa_supplicant` op Linux) | Initieert `EAPOL-Start` en levert certificaat of inloggegevens |
| **Authenticator** | Netwerkswitch of Wi-Fi Access Point (RADIUS-client / NAS) | Handhaaft poortstatus (`Unauthorized` / `Authorized`) en past VLAN of dACL toe |
| **Authentication Server** | Centrale RADIUS-server (Windows NPS, FreeRADIUS, PacketFence, Cisco ISE) | Controleert AD-groepen/PKI en stuurt `Access-Accept` of `Access-Reject` terug |
| **EAP-TLS** | Wederzijdse authenticatie met servercertificaat én clientcertificaat (PKI) | Hoogste veiligheid; standaardkeuze voor beheerde domein-werkplekken |
| **PEAP-MSCHAPv2** | TLS-tunnel met servercertificaat, daarbinnen gebruikersnaam/wachtwoord | Kwetsbaarder bij ontbrekende certificaatvalidatie op client; minder aanbevolen |
| **MAB (MAC Auth Bypass)** | Fallback voor domme apparaten zonder 802.1X; switch stuurt MAC-adres als login naar RADIUS | Alleen voor printers/IP-telefoons/camera's, altijd combineren met strikt IoT-VLAN en ACL! |

### Dynamische VLAN-toewijzing via RADIUS-attributen

Om een geauthenticeerde poort automatisch in bijvoorbeeld VLAN `20` te plaatsen zonder de switchconfiguratie per wandcontactdoos aan te passen, stuurt de RADIUS-server drie standaard IETF-attributen mee in het `Access-Accept` pakket:
- `Tunnel-Type = VLAN` (`13`)
- `Tunnel-Medium-Type = IEEE-802` (`6`)
- `Tunnel-Private-Group-Id = "20"`

> [!VERIFIEER] Op moderne Cisco IOS-XE switches vervangt **IBNS 2.0** (`access-session` en policy-maps) de verouderde `authentication port-control auto` commando's. Test bij uitrol altijd eerst in **Monitor Mode** (`authentication open`), zodat verkeer wel gelogd maar nog niet geblokkeerd wordt.

```text safe
! Switchpoort-sjabloon (klassieke/gangbare 802.1X + MAB volgorde op SW-ACC-01)
radius server RAD-NPS-01
 address ipv4 10.20.10.5 auth-port 1812 acct-port 1813
 key SterkeRadiusSleutel2026
!
interface GigabitEthernet1/0/15
 description Wandcontactdoos Ruimte 2.04
 switchport mode access
 switchport access vlan 999
 switchport voice vlan 50
 authentication host-mode multi-domain
 authentication order dot1x mab
 authentication priority dot1x mab
 authentication port-control auto
 mab
 dot1x pae authenticator
 dot1x timeout tx-period 10
 spanning-tree portfast
```

```text safe
# FreeRADIUS users-bestand voorbeeld voor MAB-printer naar VLAN 40
00-80-77-31-42-ab Cleartext-Password := "00-80-77-31-42-ab"
    Tunnel-Type = VLAN,
    Tunnel-Medium-Type = IEEE-802,
    Tunnel-Private-Group-Id = "40"
```

## Voorbeeld

Op access-switch `SW-ACC-01` (`contoso.local`) zit op poort `Gi1/0/15` een IP-telefoon (via MAB in Voice VLAN `50`) met daarachter doorgelust werkstation `WS-FIN-04` (via `802.1X` EAP-TLS in Data VLAN `20`), geautoriseerd door RADIUS-server `SRV-NPS-01` (`10.20.10.5`).

```text safe
show authentication sessions interface GigabitEthernet1/0/15 details
```

```text output
            Interface:  GigabitEthernet1/0/15
          MAC Address:  f875.a412.90c1
         IPv4 Address:  10.20.20.114
            User-Name:  host/WS-FIN-04.contoso.local
               Status:  Authorized
               Domain:  DATA
       Oper host mode:  multi-domain
     Oper control dir:  both
      Session timeout:  3600s (local), Remaining: 3142s
       Common Session ID:  0A140A100000012F04819B20
      Acct Session ID:  0x0000008A
         Vlan Policy:  20
      Method status list:
           Method           State
           dot1x            Authc Success
```

De sessie toont `Status: Authorized`, methode `dot1x Authc Success` met machine-identiteit `host/WS-FIN-04.contoso.local` en het dynamisch toegewezen `Vlan Policy: 20`.

## Veelvoorkomende fouten

- **Te lange `tx-period` bij MAB-apparaten**: als een printer geen `802.1X` spreekt en de switch 3x `30` seconden wacht op EAPOL voordat hij overschakelt naar MAB, krijgt de printer bij het opstarten een DHCP-timeout (`169.254.x.x`). Verkort `tx-period` naar `7-10` seconden of plaats `mab` parallel/eerst waar nodig.
- **MAB beschouwen als sterke authenticatie**: een MAC-adres staat op de sticker van een printer en is in enkele seconden te spoofen (`ip link set address`); geef MAB-sessies daarom uitsluitend toegang tot een streng gefilterd printer/IoT-VLAN.
- **`Wired AutoConfig` (`dot3svc`) staat uit op Windows**: op vaste Windows-pc's staat de bedrade 802.1X-service standaard uitgeschakeld totdat je deze via Group Policy activeert.
- **Verlopen servercertificaat op de RADIUS-server**: bij het verlopen van het NPS/FreeRADIUS-certificaat vallen in een klap alle `EAP-TLS` en `PEAP` werkplekken van het netwerk af.

## Controle achteraf

Controleer op een Windows-werkstation of de `dot3svc` draait en op de RADIUS-server of authenticatieverzoeken binnenkomen zonder gedeelde-sleutelfouten (`Shared Secret` mismatch):

```powershell safe
Get-Service -Name dot3svc
netsh lan show interfaces
```
---
id: sd-wan-mpls-wan-verbindingen-vergelijking
title: SD-WAN, MPLS en zakelijke internet-uplinks vergelijken
category: netwerken
subcategory: wan
description: Praktijkvergelijking tussen traditionele MPLS-netwerken, Software-Defined WAN (SD-WAN) overlays en IPsec over regulier zakelijk internet voor multi-site netwerken.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [SD-WAN, MPLS, IPsec, BGP, QoS]
tags: [sd-wan, mpls, wan, underlay, overlay, ipsec, dia, direct internet access, sla, jitter, packet loss, qos, sase]
wp: [P2-K1-W1, B1-K3-W1, P2-K1-W2]
related: [wireguard-openvpn-ipsec-vergelijking, bgp-sessie-states-peering-uitleg, firewall-zones-dmz-stateful-nat, mtu-mss-fragmentatie-pmtud]
status: general
errorcodes: []
source: MEF 70.1 SD-WAN Service Attributes and Services | https://www.mef.net/resources/mef-70-1-sd-wan-service-attributes-and-service-framework/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je gebruikt dit overzicht wanneer je een WAN-architectuur moet ontwerpen, beoordelen of migreren voor een organisatie met meerdere vestigingen, datacenters en SaaS-applicaties (zoals Microsoft 365 of cloudtelefonie). Het helpt je onderbouwen wanneer een gegarandeerde MPLS-verbinding nog meerwaarde heeft en wanneer een **SD-WAN** architectuur over dubbele internetverbindingen (bijv. zakelijk glasvezel + 5G) beter en kosteneffectiever aansluit.

## Underlay versus Overlay en vergelijkingstabel

Bij moderne WAN-ontwerpen maak je onderscheid tussen twee lagen:
- **Underlay**: het fysieke transportnetwerk dat pakketten van A naar B brengt (zakelijk glasvezel/DIA, kabel/DSL, 4G/5G mobiel of een private MPLS-lijn).
- **Overlay**: het virtuele, versleutelde tunnelnetwerk (meestal IPsec) dat bovenop een of meer underlays draait en centraal bestuurd wordt door een SD-WAN controller.

| Kenmerk | Traditioneel MPLS | Standaard Site-to-Site IPsec (DIA) | SD-WAN (Overlay over hybride links) |
| :--- | :--- | :--- | :--- |
| **Transport & SLA** | Privaat providernetwerk met harde end-to-end SLA op latency en jitter | Publiek internet (Best Effort; geen end-to-end QoS over het internet) | Combineert goedkoop internet, 5G en evt. MPLS actief-actief |
| **Encryptie** | Standaard **niet** versleuteld (wel gescheiden via VRF/labels bij ISP) | Volledig versleuteld met IPsec (IKEv2 / ESP) | Standaard end-to-end versleuteld met automatische sleutelrotatie |
| **Failover & Padkeuze** | Traag of passief backup-pad op basis van BGP-linkstatus (up/down) | Alleen op basis van tunnel up/down (DPD), ziet geen pakketverlies van 5% | **Application-aware**: meet continu latency, jitter en loss (BFD) per tunnel |
| **Cloud / SaaS-verkeer** | Vaak inefficiënt teruggeleid via centraal datacenter (*hairpinning*) | Lokaal uitbreken mogelijk, maar lastig centraal te beheren per app | Slimme **Local Internet Breakout** voor o.a. Teams/M365 op vestiging zelf |
| **Uitrol & Beheer** | Lange levertijd per locatie (weken/maanden); handmatige router-CLI | Handmatige tunnel-matrix (`N*(N-1)/2` tunnels bij full-mesh) | **Zero-Touch Provisioning (ZTP)** en centrale templates via orchestrator |
| **Kosten per Mbps** | Hoog bij hoge bandbreedtes | Laag | Laag tot gemiddeld (internetlijn + SD-WAN licentie) |

### Hoe Application-Aware Routing in SD-WAN werkt

Een klassieke router met BGP blijft verkeer over een glasvezellijn sturen zolang de poort `UP` is, ook als er door congestie bij een transit-ISP `8%` pakketverlies en `180 ms` jitter optreedt — funest voor VoIP en Teams. Een SD-WAN edge-appliance stuurt elke seconde BFD-probes over alle beschikbare tunnels (`WAN1-Fiber` en `WAN2-5G`) en verplaatst spraakverkeer zonder gespreksonderbreking zodra een SLA-drempel wordt overschreden.

> [!VERIFIEER] Licentiemodellen en benamingen verschillen sterk per fabrikant (zoals Fortinet Secure SD-WAN, Cisco Catalyst SD-WAN, VMware VeloCloud of Palo Alto Prisma SD-WAN). Controleer altijd of applicatieherkenning (DPI) en security-inspectie op lokale breakouts inbegrepen zijn.

```text safe
# Conceptueel SD-WAN SLA- en routeringsbeleid (FortiOS / generieke SD-WAN CLI-stijl op FW-BR-02)
config system sdwan
    set status enable
    config members
        edit 1
            set interface "wan1-fiber"
            set zone "virtual-wan-link"
        next
        edit 2
            set interface "wan2-5g"
            set zone "virtual-wan-link"
        next
    end
    config health-check
        edit "SLA_VOIP_DATACENTER"
            set server "10.20.10.5"
            set protocol twamp
            set interval 500
            config sla
                edit 1
                    set latency-threshold 80
                    set jitter-threshold 20
                    set packetloss-threshold 1
                next
            end
        next
    end
end
```

## Voorbeeld

Op nevenvestiging `FW-BR-02` (`contoso.local`) inspecteer je de live SD-WAN SLA-metingen richting de centrale hub `SRV-HUB-01` (`10.20.10.5`). De primaire glasvezellijn ondervindt tijdelijk pakketverlies door werkzaamheden in de wijkcentrale, waardoor real-time spraak automatisch naar de 5G-tunnel is overgeschakeld.

```text safe
diagnose sys sdwan health-check status SLA_VOIP_DATACENTER
```

```text output
Health Check(SLA_VOIP_DATACENTER):
Seq(1 wan1-fiber): state(alive), packet-loss(4.000%) latency(24.120), jitter(18.450), sla_map=0x0
Seq(2 wan2-5g):    state(alive), packet-loss(0.000%) latency(31.840), jitter(4.210),  sla_map=0x1
Active selected member for rule VOIP_RTP: Seq(2 wan2-5g) [SLA target 1 met]
```

Hoewel `wan1-fiber` nog steeds `state(alive)` is, faalt deze op `packet-loss(4.000%) > 1%` (`sla_map=0x0`). Het SD-WAN beleid kiest daarom direct `wan2-5g` (`sla_map=0x1`) voor VoIP, terwijl bulk-backups op `wan1-fiber` kunnen blijven lopen.

## Veelvoorkomende fouten

- **Twee internetlijnen bij dezelfde fysieke aanbieder/geul afnemen**: als een graafmachine de enige straatkabel raakt, vallen zowel de primaire als secundaire SD-WAN underlay tegelijk weg; combineer bij voorkeur gescheiden media (glasvezel + 5G of coax).
- **Local Internet Breakout openzetten zonder lokale firewall/NGFW-inspectie**: verkeer dat op de vestiging direct het internet op gaat passeert de centrale datacenter-firewall niet meer, dus de branch-edge moet zelf IPS/DNS-filtering of SASE-koppeling afdwingen.
- **Onrealistisch krappe SLA-timers op mobiele 4G/5G-verbindingen**: een drempel van `10 ms` latency op 5G veroorzaakt constant klapperen (*flapping*) tussen paden; stem drempels af op echte applicatie-eisen (VoIP verdraagt bijv. tot `150 ms` latency en `30 ms` jitter).
- **IPsec- en SD-WAN encapsulation-overhead vergeten**: verlaag `TCP MSS` op de tunnelinterfaces (bijv. naar `1360` bytes) om fragmentatie over internetpaden te voorkomen.

## Controle achteraf

Controleer na inrichting via een gecontroleerde simulatie of fail-over test of sessies behouden blijven en welk pad daadwerkelijk gekozen wordt per applicatietype:

```bash safe
mtr -r -c 10 10.20.10.5
```
---
id: http-https-tls-handshake-alpn-quic
title: HTTPS, TLS 1.3 handshake, ALPN en HTTP/3 over QUIC begrijpen
category: netwerken
subcategory: protocollen
description: Technische werking van de TLS 1.3 handshake, protocolonderhandeling met ALPN en het verschil tussen HTTP/1.1, HTTP/2 over TCP en HTTP/3 over QUIC (UDP).
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [HTTPS, TLS 1.3, HTTP/2, HTTP/3, QUIC]
tags: [http, https, tls 1.3, handshake, sni, alpn, http2, http3, quic, udp 443, head-of-line blocking, openssl, curl]
wp: [P2-K1-W2, B1-K2-W2, P2-K2-W2]
related: [osi-en-tcpip-model, dns-resolving-proces, wireshark-tcpdump-filters, firewall-zones-dmz-stateful-nat]
status: official
errorcodes: []
source: IETF RFC 8446 TLS 1.3 en RFC 9114 HTTP/3 | https://datatracker.ietf.org/doc/html/rfc8446 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je gebruikt deze kennis bij het inrichten van reverse proxies en webservers, het analyseren van trage paginalaadprocessen en het oplossen van certificaat-, firewall- of TLS-fouten. Begrip van **SNI**, **ALPN**, **TLS 1.3** en **QUIC** verklaart waarom een moderne browser soms UDP-poort `443` gebruikt en waarom firewalls zonder de juiste regels HTTP/3 blokkeren of terugdwingen naar TCP.

## Evolutie van HTTP/1.1 tot HTTP/3 en de rol van TLS 1.3 + ALPN

Wanneer een client verbindt met `https://portal.contoso.local` op poort `443`, moet hij vóór het eerste HTTP-verzoek drie zaken afhandelen: transportverbinding openen, versleuteling (TLS) opzetten met naamherkenning (**SNI - Server Name Indication**) en afspreken welke HTTP-versie beide kanten spreken (**ALPN - Application-Layer Protocol Negotiation**).

Met **TLS 1.3** (RFC 8446) is de handshake ingekort van twee netwerk-retourtjes (`2-RTT` in TLS 1.2) naar slechts **`1-RTT`**, omdat de client in het allereerste `ClientHello`-bericht al direct zijn Diffie-Hellman sleutelmateriaal (`key_share`), `SNI`-hostnaam en `ALPN`-lijst (`h2`, `http/1.1`) meestuurt. Verouderde algoritmes zonder Forward Secrecy (zoals statische RSA key-exchange) zijn in TLS 1.3 volledig verwijderd.

| Kenmerk | HTTP/1.1 over TLS | HTTP/2 (`h2`) over TLS | HTTP/3 (`h3`) over QUIC |
| :--- | :--- | :--- | :--- |
| **Transportlaag** | `TCP` poort `443` | `TCP` poort `443` | `UDP` poort `443` via **QUIC** (RFC 9000) |
| **Multiplexing** | Beperkt; browsers openen vaak 6 losse TCP-sessies | Volledige multiplexing van tientallen streams over 1 TCP-sessie | Onafhankelijke streams binnen 1 QUIC-verbinding |
| **Head-of-Line Blocking** | Ja, op HTTP-laag én TCP-laag | Opgelost op HTTP-laag, maar **wel** aanwezig op TCP-laag bij 1 verloren pakket | **Volledig opgelost**: verlies in stream A blokkeert stream B niet |
| **Handshake-snelheid** | TCP (`1-RTT`) + TLS 1.3 (`1-RTT`) = `2-RTT` | TCP (`1-RTT`) + TLS 1.3 (`1-RTT`) = `2-RTT` | Transport + ingebouwde TLS 1.3 samengevoegd in **`1-RTT`** (of `0-RTT` hervatting) |
| **Netwerkwissel (Wi-Fi -> 5G)** | Verbinding verbreekt bij nieuw client-IP | Verbinding verbreekt bij nieuw client-IP | Blijft in stand dankzij **Connection ID** los van IP/poort |

### Hoe een client ontdekt dat HTTP/3 beschikbaar is

Omdat browsers niet blind gokken of UDP `443` openstaat, haalt een client een site vaak eerst op via TCP (`h2`) of leest hij een `HTTPS` DNS-record (type `65`, met `alpn="h3"`). De webserver stuurt in het HTTP-antwoord de header `Alt-Svc: h3=":443"; ma=86400` mee, waarna volgende verzoeken over QUIC (`UDP/443`) lopen.

> [!VERIFIEER] Voor `curl --http3` heb je een curl-build nodig die met `nghttp3`/`quiche` of OpenSSL 3.2+ QUIC-ondersteuning is gecompileerd (controleer dit met `curl -V`). Standaard distro-pakketten op oudere Linux-servers missen soms nog de `HTTP3` feature-flag.

```bash safe
# Controleer TLS 1.3 handshake, SNI en gekozen ALPN-protocol op SRV-WEB-01 (10.20.10.5)
openssl s_client -connect 10.20.10.5:443 -servername portal.contoso.local -alpn h2,http/1.1 -tls1_3 </dev/null
```

```text safe
# Nginx-fragment voor TLS 1.3, HTTP/2 en HTTP/3 (QUIC op UDP 443)
server {
    listen 443 ssl;
    listen 443 quic reuseport;
    http2 on;
    server_name portal.contoso.local;

    ssl_protocols TLSv1.2 TLSv1.3;
    add_header Alt-Svc 'h3=":443"; ma=86400' always;
}
```

## Voorbeeld

Vanaf beheerstation `SRV-MGMT-01` voer je een verbose `curl`-test uit naar reverse proxy `SRV-WEB-01` (`portal.contoso.local`, IP `10.20.10.5`) om te verifiëren dat TLS 1.3, SNI, ALPN (`h2`) en de `Alt-Svc` advertentie voor HTTP/3 goed werken.

```bash safe
curl -Ivs --http2 --resolve portal.contoso.local:443:10.20.10.5 https://portal.contoso.local/ 2>&1 | grep -E "Connected|TLSv1.3|ALPN|subject:|alt-svc"
```

```text output
* Connected to portal.contoso.local (10.20.10.5) port 443
* ALPN: curl offers h2,http/1.1
* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384
* ALPN: server accepted h2
*  subject: CN=portal.contoso.local
< alt-svc: h3=":443"; ma=86400
```

De uitvoer bevestigt dat de verbinding op `10.20.10.5` versleuteld is met `TLSv1.3` (`TLS_AES_256_GCM_SHA384`), dat ALPN succesvol `h2` heeft onderhandeld en dat de server HTTP/3 over poort `443` aanbiedt.

## Veelvoorkomende fouten

- **Alleen TCP `443` openzetten in de firewall bij HTTP/3-configuratie**: voor QUIC moet expliciet ook **UDP poort `443`** geopend zijn op zowel de perimeter-firewall als de host-firewall (`ufw` / `nftables`), anders valt elke client na een korte vertraging terug op HTTP/2.
- **Testen op IP-adres zonder SNI (`https://10.20.10.5`)**: een reverse proxy met meerdere domeinen weet zonder `SNI` niet welk certificaat hij moet tonen en serveert dan het fallback/default-certificaat, wat een naamfout oplevert; gebruik altijd `curl --resolve` of `-servername` in OpenSSL.
- **Interne SSL-inspectie / proxy begrijpt geen QUIC**: veel zakelijke firewalls kunnen UDP-gebaseerd QUIC-verkeer niet ontsleutelen en blokkeren daarom bewust `UDP/443` op werkplek-VLAN's zodat browsers netjes terugvallen op inspecteerbaar `HTTPS` over TCP.
- **Ontbrekende intermediate CA-certificaten (incomplete chain)**: desktopbrowsers halen ontbrekende tussencertificaten soms zelf op via `AIA fetching`, maar `curl`, mobiele apps en API-clients weigeren de verbinding direct met `unable to verify the first certificate`.

## Controle achteraf

Verifieer na wijzigingen aan een webserver of reverse proxy altijd de volledige certificaatketen, de ondersteunde TLS-versies en de HTTP-responsstatus vanaf de commandoregel:

```bash safe
curl -Iv --tlsv1.3 https://portal.contoso.local/
```
