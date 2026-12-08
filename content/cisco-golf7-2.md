---
id: cisco-ios-ospf-stub-totally-stubby-area-concept
title: Cisco IOS OSPF Stub en Totally Stubby Area: werking en configuratie
category: cisco
subcategory: Routing
description: Legt uit hoe OSPF Stub en Totally Stubby Area de LSDB en routingtabel op vestigingsrouters verkleinen door LSA-typen te filteren.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, OSPF, Routing]
tags: [ospf, stub area, totally stubby, no-summary, abr, lsa type 3, lsa type 5, lsdb, multi-area ospf, default route, routingtabel]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-ospfv2-single-area-config, cisco-routing-diagnosepad, cisco-administrative-distance-metric, cisco-ios-vrf-lite-basisconfiguratie-verificatie]
status: practice
errorcodes: []
source: Cisco IOS IP Routing & NetFlow Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een groot multi-area OSPF-netwerk ontvangen kleine vestigingsrouters standaard alle externe routes en alle inter-area netwerken in hun Link-State Database (LSDB). Met een **Stub Area** of **Totally Stubby Area** laat je de Area Border Router (ABR) overbodige Link-State Advertisements (LSA's) blokkeren en vervangen door een enkele default route (`0.0.0.0/0`). Dit verlaagt het CPU- en geheugengebruik en houdt de routingtabel overzichtelijk.

## Werking en LSA-filtering

Een Stub Area mag geen externe routes (zoals herverdeelde BGP- of statische routes) bevatten en dus ook geen Autonomous System Boundary Router (ASBR). De ABR filtert binnenkomende LSA's en injecteert automatisch een Type 3 default route met een standaardkostenwaarde van `1`.

| Area-type | LSA Type 1 & 2 (Intra-area) | LSA Type 3 (Inter-area) | LSA Type 4 & 5 (Extern) | Default route door ABR |
| --- | --- | --- | --- | --- |
| Standaard area | Toegestaan | Toegestaan | Toegestaan | Niet automatisch |
| Stub area | Toegestaan | Toegestaan | Geblokkeerd | Ja (LSA Type 3 `0.0.0.0/0`) |
| Totally Stubby area | Toegestaan | Geblokkeerd (behalve default) | Geblokkeerd | Ja (LSA Type 3 `0.0.0.0/0`) |

Belangrijke spelregels voor ontwerp en beheer:
- De backbone (`area 0`) kan nooit een Stub Area zijn.
- Elke router in de Stub Area moet `area <id> stub` geconfigureerd hebben, omdat de Stub-flag (`E-bit`) in OSPF Hello-pakketten exact moet overeenkomen om een buurrelatie op te bouwen.
- Voor een Totally Stubby Area voeg je het sleutelwoord `no-summary` uitsluitend toe op de ABR; interne routers in die area blijven gewoon geconfigureerd als normale stub.

## Configuratie

Configureer eerst de ABR zodat deze area 10 als Totally Stubby behandelt en optioneel een specifieke kostprijs meegeeft voor de default route:

```cisco change
configure terminal
router ospf 1
 area 10 stub no-summary
 area 10 default-cost 10
end
```

Configureer daarna elke interne router binnen area 10 met het standaard stub-commando:

```cisco change
configure terminal
router ospf 1
 area 10 stub
end
```

Controleer de area-eigenschappen, de OSPF-buurrelaties en de ontvangen routes op de interne router:

```cisco safe
show ip ospf
show ip ospf neighbor
show ip ospf database
show ip route ospf
```

> [!VERIFIEER]
> Het sleutelwoord `no-summary` is een Cisco-specifieke uitbreiding voor Totally Stubby Areas, al wordt deze door veel andere vendors overgenomen. Controleer op IOS XE bij gebruik van OSPFv3 (`router ospfv3`) dat de stub-instelling binnen `address-family ipv4 unicast` of `ipv6 unicast` wordt geplaatst.

## Voorbeeld

Op een interne router in Totally Stubby Area 10 zie je uitsluitend intra-area routes (`O`) en de door de ABR gegenereerde inter-area default route (`O*IA`):

```text output
R-BRANCH# show ip route ospf
Codes: O - OSPF, IA - OSPF inter area, * - candidate default

Gateway of last resort is 10.10.0.1 to network 0.0.0.0

O*IA  0.0.0.0/0 [110/11] via 10.10.0.1, 00:08:42, GigabitEthernet0/0
      10.10.0.0/24 is subnetted, 2 subnets
O        10.10.20.0/24 [110/2] via 10.10.0.1, 00:08:42, GigabitEthernet0/0

R-BRANCH# show ip ospf | include Area|stub
    Area 10
        It is a stub area
```

## Veelvoorkomende fouten

- **OSPF-buurrelatie valt weg na wijziging**: `area 10 stub` is wel op de ABR gezet maar nog niet op een interne router, waardoor de Hello `E-bit` verschilt en de adjacency niet tot stand komt.
- **Externe redistributie nodig in stub area**: in een Stub of Totally Stubby Area kun je geen ASBR plaatsen; gebruik in dat geval een Not-So-Stubby Area (NSSA).
- **Verkeerde default-route voorkeur bij twee ABR's**: als beide ABR's dezelfde `default-cost` adverteren, kiest een interne router puur op interne kost; stuur primair/backup-verkeer bewust met `area 10 default-cost`.
- **Virtual link door stub area**: OSPF staat geen virtual link toe die door een Stub Area loopt.

## Controle achteraf

- Controleer met `show ip ospf neighbor` dat alle buurrelaties in de area weer op `FULL` staan.
- Bevestig met `show ip ospf database` dat er geen Type 5 (External) LSA's meer in de database van de interne router aanwezig zijn, en bij Totally Stubby slechts een enkele Type 3 LSA voor `0.0.0.0`.
- Test bereikbaarheid van een netwerk in `area 0` of een extern subnet vanaf een interne router via `ping`.
---
id: cisco-ios-bgp-prefix-list-route-map-basisfilter
title: Cisco IOS BGP basisfiltering met prefix-list en route-map
category: cisco
subcategory: Routing
description: Beschrijft hoe je inkomende en uitgaande BGP-routes veilig filtert en aanpast op Cisco IOS met een ip prefix-list en route-map.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, BGP, Routing]
tags: [bgp, prefix-list, route-map, route filtering, route leak, soft-reconfiguration, route-refresh, local-preference, ebgp, routingbeleid]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-routing-diagnosepad, cisco-administrative-distance-metric, cisco-acl-extended-regels-en-volgorde, cisco-ios-gre-tunnel-configuratie-mtu-adjust-mss]
status: practice
errorcodes: []
source: Cisco IOS IP Routing & NetFlow Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder expliciete BGP-filters kan een router ongewenste routes van een provider accepteren of per ongeluk geleerde transit-routes doorgeven aan een andere ISP (een *route leak*). Door een `ip prefix-list` te combineren met een `route-map` bepaal je exact welke netwerken en prefixlengtes je per BGP-buur ontvangt (`in`) of adverteert (`out`), en kun je onderweg BGP-attributen zoals `local-preference` aanpassen.

## Prefix-list versus route-map

Een `ip prefix-list` is speciaal gebouwd voor routefiltering: hij controleert zowel het netwerkadres als het subnetmasker (inclusief bereik met `ge` en `le`). Een `route-map` koppelt voorwaarden (`match`) aan acties (`set`) en wordt per buur toegepast. Beide structuren hebben onderaan een impliciete `deny`.

| Onderdeel | Functie in BGP-filter | Belangrijke parameters |
| --- | --- | --- |
| `ip prefix-list` | Selecteert netwerken op prefix en maskerbereik | `seq`, `permit`/`deny`, `ge` (groter/gelijk), `le` (kleiner/gelijk) |
| `route-map` | Koppelt match-criteria aan padattributen en toelating | `match ip address prefix-list`, `set local-preference`, `set metric` |
| `neighbor ... route-map` | Past beleid toe op specifieke BGP-peer | Richting `in` (ontvangen) of `out` (adverteren) |
| `clear ip bgp ... soft` | Herpast beleid toe zonder BGP-sessie te verbreken | `soft in` (Route Refresh) of `soft out` |

## Configuratie

Maak eerst een prefix-list voor eigen uitgaande netwerken en een filter voor inkomende routes (bijvoorbeeld geen private RFC1918-blokken en alleen prefixen tussen `/8` en `/24`):

```cisco change
configure terminal
ip prefix-list PFX_OWN_OUT seq 10 permit 203.0.113.0/24
!
ip prefix-list PFX_ISP_IN seq 10 deny 10.0.0.0/8 le 32
ip prefix-list PFX_ISP_IN seq 20 deny 172.16.0.0/12 le 32
ip prefix-list PFX_ISP_IN seq 30 deny 192.168.0.0/16 le 32
ip prefix-list PFX_ISP_IN seq 40 permit 0.0.0.0/0 ge 8 le 24
!
route-map RM_ISP_OUT permit 10
 match ip address prefix-list PFX_OWN_OUT
!
route-map RM_ISP_IN permit 10
 match ip address prefix-list PFX_ISP_IN
 set local-preference 200
!
router bgp 65100
 neighbor 198.51.100.2 route-map RM_ISP_IN in
 neighbor 198.51.100.2 route-map RM_ISP_OUT out
end
```

BGP past een gewijzigde policy niet automatisch met terugwerkende kracht toe op bestaande routes. Voer een *soft reset* uit zodat de TCP-sessie actief blijft en productie-verkeer niet onderbroken wordt:

```cisco admin
clear ip bgp 198.51.100.2 soft in
clear ip bgp 198.51.100.2 soft out
```

Controleer daarna het aantal hits op de prefix-list, de route-map en de daadwerkelijk geadverteerde en geaccepteerde routes:

```cisco safe
show ip prefix-list detail
show route-map RM_ISP_OUT
show ip bgp neighbors 198.51.100.2 advertised-routes
show ip bgp neighbors 198.51.100.2 routes
```

> [!VERIFIEER]
> Op modernere IOS XE-configuraties met multiprotocol BGP staat het `neighbor ... route-map`-commando binnen `address-family ipv4 unicast` in plaats van direct onder `router bgp`. Voor het opvragen van ongefilterde ontvangen routes (`received-routes`) is `neighbor <ip> soft-reconfiguration inbound` vereist, wat extra geheugen kost; standaard gebruikt IOS RFC 2918 Route Refresh.

## Voorbeeld

Uitvoer na het toepassen van `RM_ISP_OUT` en een `soft out`-refresh: alleen het eigen `/24`-blok wordt aan de provider geadverteerd.

```text output
R-EDGE# show ip bgp neighbors 198.51.100.2 advertised-routes
BGP table version is 14, local router ID is 203.0.113.1
Status codes: s suppressed, d damped, h history, * valid, > best

   Network          Next Hop            Metric LocPrf Weight Path
*> 203.0.113.0/24   0.0.0.0                  0         32768 i

Total number of prefixes 1

R-EDGE# show ip prefix-list detail PFX_OWN_OUT
ip prefix-list PFX_OWN_OUT:
   count: 1, range entries: 0, sequences: 10 - 10, refcount: 2
   seq 10 permit 203.0.113.0/24 (hit count: 1, refcount: 1)
```

## Veelvoorkomende fouten

- **Impliciete deny vergeten**: een prefix-list met alleen `deny`-regels voor RFC1918 blokkeert zonder afsluitende `permit`-regel alle routes.
- **Harde reset uitvoeren (`clear ip bgp *`)**: verbreekt alle BGP-sessies direct en veroorzaakt een netwerkstoring; gebruik altijd `soft in` of `soft out` op een specifieke buur.
- **Richting `in` en `out` omdraaien**: een uitgaand filter op `in` plaatsen zorgt dat de router geen provider-routes meer accepteert.
- **Verkeerde `ge`/`le`-grenzen**: `ge` moet groter zijn dan de opgegeven prefixlengte en kleiner dan of gelijk aan `le`, anders weigert Cisco IOS de regel.

## Controle achteraf

- Controleer met `show ip bgp summary` dat de BGP-sessie niet is gereset (uptime loopt door) en het aantal ontvangen prefixen (`State/PfxRcd`) klopt.
- Verifieer met `show ip bgp neighbors <ip> advertised-routes` dat uitsluitend je eigen prefixen worden geadverteerd.
- Controleer met `show ip bgp` dat ontvangen routes de ingestelde `LocPrf` (`200`) hebben gekregen.
---
id: cisco-ios-gre-tunnel-configuratie-mtu-adjust-mss
title: Cisco IOS GRE-tunnel configureren met IP MTU en TCP adjust-mss
category: cisco
subcategory: Routing
description: Stappenplan om een Generic Routing Encapsulation (GRE) tunnel op Cisco IOS te bouwen en fragmentatieproblemen te voorkomen met IP MTU en TCP MSS.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, GRE, Routing]
tags: [gre, tunnel, ip mtu, tcp adjust-mss, fragmentatie, pmtud, keepalive, recursive routing, protocol 47, site-to-site]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-routing-diagnosepad, cisco-ospfv2-single-area-config, cisco-nat-pat-overload, cisco-ios-bgp-prefix-list-route-map-basisfilter]
status: practice
errorcodes: []
source: Cisco IOS IP Routing & NetFlow Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een **GRE-tunnel** (Generic Routing Encapsulation, IP-protocol 47) verbind je twee netwerken over een bestaand IP-netwerk alsof er een directe point-to-point-verbinding ligt. Anders dan kale IPsec ondersteunt GRE ook multicast en broadcast, waardoor dynamische routingprotocollen zoals OSPF over de tunnel kunnen draaien. Omdat GRE extra headers toevoegt, moet je de `ip mtu` en `ip tcp adjust-mss` correct afstemmen om trage of vastlopende TCP-sessies (zoals HTTPS of SMB) te voorkomen.

## Header-overhead en MTU/MSS-berekening

Op een standaard Ethernet-link is de maximale IP-pakketgrootte (MTU) 1500 bytes. GRE verpakt het originele IP-pakket in een nieuwe IP-header (20 bytes) en een GRE-header (4 bytes), goed voor 24 bytes overhead. De TCP Maximum Segment Size (MSS) is de IP MTU minus de binnenste IP-header (20 bytes) en TCP-header (20 bytes).

| Scenario | Extra overhead | Aanbevolen `ip mtu` | Aanbevolen `ip tcp adjust-mss` |
| --- | --- | --- | --- |
| Standaard Ethernet zonder tunnel | 0 bytes | `1500` | `1460` |
| GRE over IPv4 (zonder IPsec) | 24 bytes (20 IP + 4 GRE) | `1476` | `1436` |
| GRE over IPsec (ESP transport/tunnel) | ca. 76-100 bytes (algoritme-afhankelijk) | `1400` | `1360` |

Let op: `ip tcp adjust-mss` herschrijft alleen de MSS-optie in TCP `SYN`-pakketten die door de tunnel-interface reizen. Het voorkomt fragmentatie voor TCP-verkeer, ook wanneer firewalls onderweg ICMP *Fragmentation Needed*-meldingen blokkeren (PMTUD blackhole).

## Configuratie

Configureer de tunnel-interface op beide routers (spiegel de IP-adressen en `tunnel destination` aan de overkant). Voeg `keepalive` toe zodat de router merkt wanneer de overkant onbereikbaar wordt:

```cisco change
configure terminal
interface Tunnel0
 description GRE-tunnel naar Vestiging-B
 ip address 172.16.255.1 255.255.255.252
 ip mtu 1476
 ip tcp adjust-mss 1436
 tunnel source GigabitEthernet0/0
 tunnel destination 198.51.100.20
 tunnel mode gre ip
 keepalive 10 3
 no shutdown
end
```

Controleer de status van de tunnel, de berekende transport-MTU en test de maximale pakketgrootte zonder fragmentatie (`df-bit`):

```cisco safe
show interface Tunnel0
show ip interface Tunnel0
ping 172.16.255.2 size 1476 df-bit
```

> [!VERIFIEER]
> Op Cisco IOS/IOS XE zet `tunnel mode gre ip` de standaard IP MTU op veel versies automatisch op `1476`, maar expliciet configureren blijft aanbevolen (zeker zodra je later IPsec toevoegt). Controleer bij gebruik van `tunnel protection ipsec` of de IOS-versie `keepalive` op GRE ondersteunt, omdat sommige oudere releases keepalives in combinatie met bepaalde IPsec-profielen anders afhandelen.

## Voorbeeld

Een correct functionerende GRE-tunnel met `up/up`-status, aangepaste MTU en een geslaagde DF-bit pingtest van 1476 bytes:

```text output
R-HQ# show interface Tunnel0 | include line protocol|MTU|Tunnel source|Keepalive
Tunnel0 is up, line protocol is up
  MTU 17912 bytes, BW 100 Kbit/sec, DLY 50000 usec,
  Tunnel source 203.0.113.10 (GigabitEthernet0/0), destination 198.51.100.20
  Tunnel protocol/transport GRE/IP
  Keepalive set (10 sec), retries 3
  Tunnel transport MTU 1476 bytes

R-HQ# ping 172.16.255.2 size 1476 df-bit
Type escape sequence to abort.
Sending 5, 1476-byte ICMP Echos to 172.16.255.2, timeout is 2 seconds:
Packet sent with a DF bit set
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 12/13/15 ms
```

## Veelvoorkomende fouten

- **Recursive routing (`%TUN-5-RECURDOWN`)**: het externe doeladres (`tunnel destination`) wordt via een dynamisch routingprotocol door de tunnel zelf geleerd, waardoor de tunnel steeds op- en neergaat. Houd het onderliggende WAN-subnet altijd buiten het routingprotocol dat over de tunnel draait.
- **Kleine pings werken wel, websites of RDP hangen**: typisch teken van een ontbrekende `ip mtu` en `ip tcp adjust-mss` bij geblokkeerde Path MTU Discovery.
- **Firewall blokkeert IP-protocol 47**: GRE gebruikt geen TCP- of UDP-poort maar IP-protocolnummer `47`; sta dit expliciet toe op tussenliggende firewalls.
- **Tunnel blijft `up/up` bij storing aan de overkant**: standaard zijn GRE-keepalives uitgeschakeld, waardoor een router een dode tunnel als bereikbaar blijft zien zolang er maar een route naar `tunnel destination` bestaat.

## Controle achteraf

- Controleer met `show interface Tunnel0` dat zowel de interface als het lijnprotocol `up` zijn en dat de `Tunnel transport MTU` aansluit op je ontwerp.
- Voer een `ping <remote-tunnel-ip> size 1476 df-bit` uit (of `1400` bij GRE over IPsec) en bevestig dat een pakket van 1 byte groter (`1477`) met `df-bit` juist gefragmenteerd/geweigerd wordt.
- Controleer de logging (`show logging`) op afwezigheid van `%TUN-5-RECURDOWN`-meldingen.
---
id: cisco-ios-vrf-lite-basisconfiguratie-verificatie
title: Cisco IOS VRF-Lite basisconfiguratie en verificatie
category: cisco
subcategory: Routing
description: Legt uit hoe je met VRF-Lite gescheiden virtuele routingtabellen aanmaakt en verifieert op een enkele Cisco IOS-router zonder MPLS.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, VRF-Lite, Routing]
tags: [vrf, vrf-lite, vrf definition, vrf forwarding, routingtabel, netwerksegmentatie, multi-tenant, overlapping ip, ios xe, verificatie]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-routing-diagnosepad, cisco-ospfv2-single-area-config, cisco-ios-ospf-stub-totally-stubby-area-concept, cisco-ios-gre-tunnel-configuratie-mtu-adjust-mss]
status: practice
errorcodes: []
source: Cisco IOS IP Routing & NetFlow Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **VRF-Lite** (Virtual Routing and Forwarding zonder MPLS-backbone) deel je een fysieke router of Layer 3-switch op in meerdere volledig gescheiden routingtabellen. Verkeer in VRF `KLANT_A` ziet de routes van VRF `KLANT_B` of de Global Routing Table niet. Dit gebruik je bijvoorbeeld voor strikte scheiding tussen gasten-, beheer- en bedrijfsnetwerken of wanneer twee klanten hetzelfde overlappende IP-bereik (`192.168.10.0/24`) gebruiken op dezelfde router.

## Moderne syntaxis versus legacy syntaxis

Op oudere Cisco IOS-versies werd `ip vrf` gebruikt, dat uitsluitend IPv4 ondersteunt. De moderne standaard op IOS 15 en IOS XE is `vrf definition` met expliciete `address-family`-blokken, geschikt voor zowel IPv4 als IPv6.

| Onderdeel | Legacy (alleen IPv4) | Modern (IOS 15 / IOS XE) |
| --- | --- | --- |
| VRF aanmaken | `ip vrf KLANT_A` | `vrf definition KLANT_A` + `address-family ipv4` |
| Interface koppelen | `ip vrf forwarding KLANT_A` | `vrf forwarding KLANT_A` |
| Statische route | `ip route vrf KLANT_A ...` | `ip route vrf KLANT_A ...` |
| Routingtabel bekijken | `show ip route vrf KLANT_A` | `show ip route vrf KLANT_A` |
| Connectiviteit testen | `ping vrf KLANT_A <doel>` | `ping vrf KLANT_A <doel>` |

Let op: zodra je `vrf forwarding` op een bestaande interface invoert, **verwijdert Cisco IOS automatisch het huidige IP-adres** van die interface om IP-conflicten tussen routingtabellen te voorkomen. Stel het IP-adres dus altijd opnieuw in ná het koppelen van de VRF.

## Configuratie

Maak de VRF aan, koppel de juiste (sub)interfaces, configureer de IP-adressen en voeg een VRF-specifieke statische route of eigen OSPF-proces toe:

```cisco change
configure terminal
vrf definition KLANT_A
 description Geisoleerd klantnetwerk A
 !
 address-family ipv4
 exit-address-family
!
interface GigabitEthernet0/1.10
 encapsulation dot1Q 10
 vrf forwarding KLANT_A
 ip address 192.168.10.1 255.255.255.0
!
interface GigabitEthernet0/0.110
 encapsulation dot1Q 110
 vrf forwarding KLANT_A
 ip address 10.200.10.2 255.255.255.252
!
ip route vrf KLANT_A 0.0.0.0 0.0.0.0 10.200.10.1
end
```

Controleer de aangemaakte VRF's, gekoppelde interfaces, VRF-routingtabel en bereikbaarheid binnen de VRF:

```cisco safe
show vrf
show vrf interfaces
show ip route vrf KLANT_A
ping vrf KLANT_A 10.200.10.1
```

> [!VERIFIEER]
> Op oudere IOS 12.x-images is `vrf definition` soms nog niet beschikbaar en moet je terugvallen op `ip vrf` en `ip vrf forwarding`. Controleer op Catalyst Layer 3-switches daarnaast of de gebruikte licentie (bijvoorbeeld Network Advantage of IP Services) en het maximale aantal VRF's op het platform voldoende zijn.

## Voorbeeld

Met `show vrf` en `show ip route vrf KLANT_A` bevestig je dat alleen de interfaces en routes van `KLANT_A` in deze gescheiden tabel staan:

```text output
R-CORE# show vrf
  Name                             Default RD            Protocols   Interfaces
  KLANT_A                          <not set>             ipv4        Gi0/0.110
                                                                     Gi0/1.10

R-CORE# show ip route vrf KLANT_A

Routing Table: KLANT_A
Gateway of last resort is 10.200.10.1 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 10.200.10.1
      10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C        10.200.10.0/30 is directly connected, GigabitEthernet0/0.110
L        10.200.10.2/32 is directly connected, GigabitEthernet0/0.110
      192.168.10.0/24 is variably subnetted, 2 subnets, 2 masks
C        192.168.10.0/24 is directly connected, GigabitEthernet0/1.10
L        192.168.10.1/32 is directly connected, GigabitEthernet0/1.10
```

## Veelvoorkomende fouten

- **IP-adres verdwenen na koppelen VRF**: `vrf forwarding` wist elk eerder ingesteld IP-adres op de interface; controleer altijd `show ip interface brief` en configureer het IP-adres opnieuw.
- **Vergeten `vrf <naam>` mee te geven bij troubleshooten**: een losse `show ip route` of `ping` kijkt alleen in de Global Routing Table en lijkt dan onterecht op een storing.
- **Hoofdlettergevoeligheid van VRF-namen**: `KLANT_A` en `klant_a` worden door Cisco IOS als twee verschillende VRF's behandeld.
- **Lege `address-family ipv4` vergeten**: onder `vrf definition` moet `address-family ipv4` geactiveerd zijn, anders weigert IOS een IPv4-adres op de gekoppelde interface.

## Controle achteraf

- Controleer met `show ip interface brief` dat elke VRF-interface het juiste IP-adres heeft en `up/up` is.
- Bevestig met `show ip route vrf <naam>` dat de verwachte `C`- en `S`-routes aanwezig zijn en dat ze niet in de globale tabel (`show ip route`) lekken.
- Test met `ping vrf <naam> <gateway>` en `traceroute vrf <naam> <doel>` de volledige bereikbaarheid binnen de VRF.
---
id: cisco-ios-netflow-flexible-netflow-basis-exporter
title: Cisco IOS Flexible NetFlow basisconfiguratie met exporter
category: cisco
subcategory: Monitoring
description: Referentie voor de vier bouwstenen van Flexible NetFlow op Cisco IOS om netwerkstromen te meten en naar een NetFlow-collector te exporteren.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, NetFlow, Monitoring]
tags: [netflow, flexible netflow, fnf, flow record, flow exporter, flow monitor, netflow v9, ipfix, monitoring, collector, udp 2055]
wp: [B1-K2-W2, P2-K1-W1]
related: [cisco-routing-diagnosepad, cisco-nat-pat-overload, cisco-acl-extended-regels-en-volgorde, cisco-ios-vrf-lite-basisconfiguratie-verificatie]
status: practice
errorcodes: []
source: Cisco IOS IP Routing & NetFlow Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Flexible NetFlow (FNF)** verzamelt een Cisco-router of -switch samenvattende gegevens over IP-verkeersstromen (wie praat met wie, op welke poort en hoeveel bytes/pakketten) zonder volledige pakketinhoud op te slaan. Die flow-statistieken stuur je via een exporter naar een centrale monitoring- of SIEM-collector (zoals PRTG, SolarWinds of Elastiflow) voor capaciteitsplanning, troubleshooting en security-analyse.

## De vier bouwstenen van Flexible NetFlow

In tegenstelling tot klassieke NetFlow (`ip flow ingress`) is Flexible NetFlow modulair opgebouwd uit vier losse onderdelen die je aan elkaar koppelt:

| Bouwsteen | Configuratieblok | Functie |
| --- | --- | --- |
| Flow Record | `flow record <naam>` | Bepaalt welke velden een flow uniek maken (`match`) en welke tellers worden bijgehouden (`collect`) |
| Flow Exporter | `flow exporter <naam>` | Bepaalt waarheen (collector-IP, UDP-poort, broninterface) en in welk formaat (v9/IPFIX) data gaat |
| Flow Monitor | `flow monitor <naam>` | Koppelt precies een record aan een of meer exporters en stelt cache-timeouts in |
| Interface-koppeling | `ip flow monitor <naam> input\|output` | Activeert de meting op inkomend en/of uitgaand verkeer van een specifieke interface |

## Configuratie

Definieer eerst het record, de exporter (hier naar collector `10.10.50.25` op UDP-poort `2055` met NetFlow v9) en de monitor, en koppel deze daarna aan de gewenste interface:

```cisco change
configure terminal
flow record REC_IPV4_BASIS
 match ipv4 protocol
 match ipv4 source address
 match ipv4 destination address
 match transport source-port
 match transport destination-port
 match interface input
 collect interface output
 collect counter bytes long
 collect counter packets long
 collect timestamp absolute first
 collect timestamp absolute last
!
flow exporter EXP_COLLECTOR
 description Export naar centrale NetFlow-collector
 destination 10.10.50.25
 source Loopback0
 transport udp 2055
 export-protocol netflow-v9
 template data timeout 60
!
flow monitor MON_IPV4_LAN
 record REC_IPV4_BASIS
 exporter EXP_COLLECTOR
 cache timeout active 60
 cache timeout inactive 15
!
interface GigabitEthernet0/1
 ip flow monitor MON_IPV4_LAN input
 ip flow monitor MON_IPV4_LAN output
end
```

Controleer de lokale flow-cache, de monitor-statistieken en of de exporter daadwerkelijk UDP-pakketten verstuurt zonder drops:

```cisco safe
show flow monitor MON_IPV4_LAN statistics
show flow monitor MON_IPV4_LAN cache format table
show flow exporter EXP_COLLECTOR statistics
```

> [!VERIFIEER]
> Niet elk Cisco IOS XE-platform ondersteunt exact dezelfde `match`- en `collect`-velden in hardware; Catalyst 9000-switches vereisen bijvoorbeeld specifieke combinaties of het ingebouwde `match ipv4 tos`. Controleer voor `export-protocol` of jouw collector `netflow-v9` of `ipfix` verwacht, en let op CPU-belasting bij oudere ISR-routers zonder hardware-offload.

## Voorbeeld

Uitvoer van de exporter-statistieken en een overzicht uit de actieve flow-cache op de router:

```text output
R-EDGE# show flow exporter EXP_COLLECTOR statistics
Flow Exporter EXP_COLLECTOR:
  Packet send statistics (last cleared 01:12:04 ago):
    Successfully sent:         482                   (218490 bytes)

  Client send statistics:
    Client: Flow Monitor MON_IPV4_LAN
      Records added:           1940
        - sent:                1940
      Bytes added:             197880
        - sent:                197880

R-EDGE# show flow monitor MON_IPV4_LAN cache format table
IPV4 SRC ADDR    IPV4 DST ADDR    TRNS SRC PORT  TRNS DST PORT  IP PROT  bytes long  pkts long
===============  ===============  =============  =============  =======  ==========  =========
192.168.20.14    198.51.100.44            51422            443        6      148200        124
192.168.20.14    10.10.50.10              58104             53       17        1280         12
```

## Veelvoorkomende fouten

- **Geen data zichtbaar in de collector**: een firewall onderweg blokkeert UDP-poort `2055` (of `9995`), of de collector accepteert alleen pakketten vanaf het IP-adres van `Loopback0` terwijl `source` niet is ingesteld.
- **Piekige grafieken in monitoring**: de standaard `cache timeout active` van 30 minuten (1800 seconden) is veel te lang voor realtime grafieken; zet deze altijd op `60` seconden.
- **Dubbel getelde flows**: als je zowel `input` als `output` op alle interfaces van dezelfde router activeert, ziet de collector hetzelfde verkeer tweemaal; kies per interface bewust een consistente richting (vaak `input` op alle L3-interfaces).
- **Verkeerde template of versie**: als de collector NetFlow v5 verwacht terwijl de router `netflow-v9` stuurt, worden pakketten genegeerd; stem `export-protocol` en `template data timeout` af op de collector.

## Controle achteraf

- Controleer met `show flow exporter <naam> statistics` dat `Successfully sent` oploopt en er geen `Reason: no route` of drops worden gemeld.
- Verifieer met `show flow monitor <naam> cache` dat lokale flows correct worden opgebouwd met gevulde byte- en pakkettellers.
- Controleer op de NetFlow-collector dat de router als bron (`Loopback0`) herkend wordt en dat actuele flows binnen een minuut verschijnen.
