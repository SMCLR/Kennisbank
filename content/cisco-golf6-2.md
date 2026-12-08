---
id: cisco-ios-ospf-passive-interface-default-config
title: OSPF passive-interface default configureren en beveiligen
category: cisco
subcategory: Routing
description: Configureer passive-interface default in OSPFv2 zodat alleen gewenste routerlinks Hello-pakketten en adjacencies opbouwen.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, OSPF, Routing]
tags: [ospf, passive-interface, passive-interface default, no passive-interface, hello, adjacency, routing, lan-beveiliging, cisco ios, ospfv2]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-ospfv2-single-area-config, cisco-ios-ospf-reference-bandwidth-cost-tuning, cisco-routing-diagnosepad, cisco-acl-extended-regels-en-volgorde]
status: practice
errorcodes: []
source: Cisco IOS Routing Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `passive-interface default` schakel je het verzenden en verwerken van OSPF Hello-pakketten standaard uit op alle interfaces van een router. Alleen op expliciet vrijgegeven transitlinks naar andere routers zet je OSPF-adjacencies weer aan. Zo voorkom je dat een ongeautoriseerde router op een gebruikers-LAN zich aansluit bij het OSPF-domein en routes injecteert.

## Werking van passieve interfaces in OSPF

Een passieve interface blijft wel deelnemen aan OSPF voor het adverteren van het eigen netwerk in LSA's, maar wisselt geen Hello-pakketten meer uit.

| Eigenschap | Actieve OSPF-interface | Passieve OSPF-interface |
| :--- | :--- | :--- |
| Hello-pakketten verzenden | Ja (multicast `224.0.0.5`) | Nee |
| OSPF-neighbor adjacency vormen | Ja | Nee |
| Eigen subnet adverteren in OSPF | Ja (mits via `network` of `ip ospf`) | Ja |
| Typische toepassing | Router-naar-router transitlink | Gebruikers-VLAN, server-LAN, Loopback |

## Stappenplan configuratie

Begin met een inventarisatie van alle actieve OSPF-interfaces zodat je weet welke uplinks actief moeten blijven.

```cisco safe
show ip ospf interface brief
show ip ospf neighbor
```

Stel daarna binnen het OSPF-proces `passive-interface default` in en activeer expliciet de transitinterfaces met `no passive-interface`.

```cisco change admin
configure terminal
router ospf 1
 passive-interface default
 no passive-interface GigabitEthernet0/0/0
 no passive-interface GigabitEthernet0/0/1
end
write memory
```

Controleer direct na de wijziging of de gewenste buren nog in status `FULL` staan en of LAN-interfaces als passief worden vermeld.

```cisco safe
show ip protocols
show ip ospf interface GigabitEthernet0/0/2
```

> [!VERIFIEER]
> In OSPFv3 met adresfamilies (`router ospfv3` en `address-family ipv4 unicast`) staat `passive-interface` op andere subniveaus dan bij klassiek OSPFv2 (`router ospf`). Controleer op IOS XE 17.x de exacte syntaxis met `?` binnen het routerproces.

## Voorbeeld

Op router `R1` is `GigabitEthernet0/0/0` (`10.10.12.1/30`) de uplink naar `R2` en `GigabitEthernet0/0/2` (`10.10.20.1/24`) het gebruikers-LAN.

```text output
R1# show ip protocols
Routing Protocol is "ospf 1"
  Router ID 10.10.255.1
  Number of areas in this router is 1. 1 normal 0 stub 0 nssa
  Passive Interface(s):
    GigabitEthernet0/0/2
    Loopback0
  Routing Information Sources:
    Gateway         Distance      Last Update
    10.10.255.2          110      00:04:18

R1# show ip ospf interface GigabitEthernet0/0/2 | include state|Hello|Passive
  Interface is up, line protocol is up
  No Hellos (Passive interface)
```

## Veelvoorkomende fouten

- **Uplink vergeten vrij te geven:** Na `passive-interface default` zonder `no passive-interface` op de transitlink klappen bestaande OSPF-neighbors direct weg.
- **Denken dat het subnet verdwijnt:** `passive-interface` stopt alleen Hello-verkeer; het LAN-subnet blijft gewoon zichtbaar in de OSPF-database en op andere routers.
- **Verkeerde proces-ID aanpassen:** Als de router `router ospf 10` draait en je configureert in `router ospf 1`, maak je een nieuw leeg proces aan zonder effect op het bestaande netwerk.
- **Subinterfaces of SVI's vergeten:** Bij router-on-a-stick of Layer 3 switches moet je het exacte subinterface (bijvoorbeeld `GigabitEthernet0/0/0.10`) of `Vlan10` opgeven.

## Controle achteraf

- Alle gewenste router-neighbors staan weer op `FULL` in `show ip ospf neighbor`.
- Onder `show ip protocols` staan alle gebruikers-LAN's en loopbacks onder `Passive Interface(s)`.
- Andere routers in het domein ontvangen het LAN-subnet nog steeds in `show ip route ospf`.
- De configuratie is opgeslagen met `write memory` of `copy running-config startup-config`.
---
id: cisco-ios-ospf-reference-bandwidth-cost-tuning
title: OSPF reference-bandwidth en interface cost afstemmen
category: cisco
subcategory: Routing
description: Pas de OSPF auto-cost reference-bandwidth en interface cost aan zodat Gigabit- en 10GbE-links een realistische metriek krijgen.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, OSPF, Routing]
tags: [ospf, cost, reference-bandwidth, auto-cost, metriek, bandwidth, ip ospf cost, gigabit, 10gbe, spf, routing]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-ospfv2-single-area-config, cisco-ios-ospf-passive-interface-default-config, cisco-routing-diagnosepad, cisco-statische-routes-default-route]
status: practice
errorcodes: []
source: Cisco IOS Routing Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

OSPF berekent de padkeuze op basis van de formule `Cost = Reference Bandwidth / Interface Bandwidth`. Standaard gebruikt Cisco IOS een referentiebandbreedte van slechts `100` Mbps, waardoor FastEthernet, GigabitEthernet en 10GbE allemaal Cost `1` krijgen. Door `auto-cost reference-bandwidth` te verhogen of per interface `ip ospf cost` in te stellen, kiest OSPF weer het snelste pad.

## Invloed van reference-bandwidth op OSPF Cost

Alle uitkomsten kleiner dan `1` worden naar `1` afgerond en decimalen worden afgekapt. Kies daarom een referentiebandbreedte die minstens gelijk is aan de snelste link in je netwerk.

| Linktype | Bandbreedte | Ref. 100 Mbps (standaard) | Ref. 1000 Mbps (1G) | Ref. 10000 Mbps (10G) | Ref. 100000 Mbps (100G) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| FastEthernet | 100 Mbps | 1 | 10 | 100 | 1000 |
| GigabitEthernet | 1 Gbps | 1 | 1 | 10 | 100 |
| TenGigabitEthernet | 10 Gbps | 1 | 1 | 1 | 10 |
| 100GbE | 100 Gbps | 1 | 1 | 1 | 1 |

## Stappenplan configuratie

Controleer eerst de huidige referentiebandbreedte en de berekende cost per OSPF-interface.

```cisco safe
show ip ospf | include Reference
show ip ospf interface brief
```

Pas `auto-cost reference-bandwidth` aan op **alle** OSPF-routers in het domein met exact dezelfde waarde in Mbps (bijvoorbeeld `10000` voor een netwerk met 10GbE-links).

```cisco change admin
configure terminal
router ospf 1
 auto-cost reference-bandwidth 10000
end
write memory
```

Wil je een specifieke backup-link minder aantrekkelijk maken zonder de fysieke bandbreedte (die ook QoS en monitoring beïnvloedt) aan te passen, stel dan op de interface direct `ip ospf cost` in.

```cisco change admin
configure terminal
interface GigabitEthernet0/0/1
 description Backup-link naar R3
 ip ospf cost 50
end
write memory
```

> [!VERIFIEER]
> De eenheid van `auto-cost reference-bandwidth` is Mbps, terwijl het interfacecommando `bandwidth` in Kbps werkt. Controleer bij oudere IOS 12.x-platformen of het maximale bereik voldoende is voor 40GbE/100GbE-referentiewaarden.

## Voorbeeld

Na het instellen van `auto-cost reference-bandwidth 10000` krijgt een 10GbE-link Cost `1` en een GigabitEthernet-link Cost `10`.

```text output
R1# show ip ospf | include Reference
 Reference bandwidth unit is 10000 mbps

R1# show ip ospf interface brief
Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C
Lo0          1     0               10.10.255.1/32     1     LOOP  0/0
Te0/0/0      1     0               10.10.12.1/30      1     P2P   1/1
Gi0/0/0      1     0               10.10.13.1/30      10    DR    1/1
Gi0/0/1      1     0               10.10.14.1/30      50    BDR   1/1
```

## Veelvoorkomende fouten

- **Alleen op één router aanpassen:** Een inconsistente referentiebandbreedte tussen routers leidt tot asymmetrische routering en onverwachte padkeuzes.
- **Verwarring tussen Mbps en Kbps:** `auto-cost reference-bandwidth 10000` staat voor 10 Gbps; wie `10000000` intypt omdat hij aan Kbps denkt, raakt buiten het bereik of krijgt onbedoelde kosten.
- **Misbruik van `bandwidth` op de interface:** Het aanpassen van `bandwidth` om OSPF te sturen verstoort ook QoS-policies en SNMP-metingen; gebruik liever `ip ospf cost`.
- **Vergeten dat kosten cumulatief zijn:** De totale OSPF-metriek is de som van de uitgaande interfacekosten langs het volledige pad naar het doelnetwerk.

## Controle achteraf

- `show ip ospf` toont op elke OSPF-router exact dezelfde `Reference bandwidth unit`.
- `show ip ospf interface brief` laat voor 10GbE, 1GbE en backup-links de verwachte Cost-waarden zien.
- `show ip route ospf` en `traceroute` bevestigen dat verkeer over de snelste link loopt.
- Alle gewijzigde routers hebben de configuratie opgeslagen.
---
id: cisco-ios-eigrp-basisconfiguratie-named-classic
title: EIGRP basisconfiguratie in classic en named mode
category: cisco
subcategory: Routing
description: Configureer EIGRP voor IPv4 in zowel classic mode als named mode en controleer neighbors, topology table en routes.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, EIGRP, Routing]
tags: [eigrp, classic mode, named mode, autonomous-system, dual, successor, feasible successor, wildcard, routing, cisco ios]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-ospfv2-single-area-config, cisco-statische-routes-default-route, cisco-routing-diagnosepad, cisco-ios-bgp-ebgp-basis-neighbor-verificatie]
status: practice
errorcodes: []
source: Cisco IOS Routing Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

EIGRP (Enhanced Interior Gateway Routing Protocol) biedt snelle convergentie via het DUAL-algoritme en houdt naast het beste pad (`Successor`) ook lusvrije backup-paden (`Feasible Successor`) bij. Op Cisco IOS en IOS XE kun je EIGRP configureren in **classic mode** of in de modernere, hiërarchische **named mode**.

## Vergelijking classic mode en named mode

Beide modi kunnen onderling een neighbor-relatie opbouwen zolang het Autonomous System (AS) nummer en de K-waarden overeenkomen.

| Kenmerk | Classic Mode | Named Mode |
| :--- | :--- | :--- |
| Hoofdcommando | `router eigrp 100` | `router eigrp LAB-CORP` |
| Adresfamilies | Losse processen voor IPv4 en IPv6 | Gecombineerd onder één proces (`address-family`) |
| Interface-instellingen | Verspreid onder `interface ...` | Centraal onder `af-interface ...` |
| Metriek | 32-bit classic metrics | 64-bit wide metrics (beter voor 10GbE+) |
| Aanbevolen voor | Eenvoudige labs, oudere IOS | Moderne IOS XE-omgevingen en dual-stack |

## Stappenplan configuratie

### Optie 1 Classic mode (IPv4)

Gebruik een vast AS-nummer (hier `100`), een duidelijke router-ID en specifieke wildcard-masks bij `network`.

```cisco change admin
configure terminal
router eigrp 100
 eigrp router-id 10.10.255.1
 no auto-summary
 passive-interface default
 no passive-interface GigabitEthernet0/0/0
 network 10.10.12.0 0.0.0.3
 network 10.10.20.0 0.0.0.255
end
write memory
```

### Optie 2 Named mode (IPv4)

In named mode bundel je netwerken, interface-instellingen en topologieopties overzichtelijk onder de adresfamilie.

```cisco change admin
configure terminal
router eigrp LAB-CORP
 address-family ipv4 unicast autonomous-system 100
  eigrp router-id 10.10.255.1
  network 10.10.12.0 0.0.0.3
  network 10.10.20.0 0.0.0.255
  af-interface default
   passive-interface
  exit-af-interface
  af-interface GigabitEthernet0/0/0
   no passive-interface
  exit-af-interface
 exit-address-family
end
write memory
```

Controleer daarna de neighbor-tabel, de DUAL-topologietabel en de geleerde EIGRP-routes (`D`).

```cisco safe
show ip eigrp neighbors
show ip eigrp topology
show ip route eigrp
```

> [!VERIFIEER]
> Named mode vereist IOS 15.0(1)M of hoger en is standaard beschikbaar op IOS XE. Sinds IOS 15 is `no auto-summary` standaard actief, maar op oudere images staat `auto-summary` nog aan.

## Voorbeeld

Router `R1` (`10.10.12.1/30`) vormt een EIGRP-relatie in AS `100` met buur `R2` (`10.10.12.2`) en leert subnet `10.10.30.0/24`.

```text output
R1# show ip eigrp neighbors
EIGRP-IPv4 Neighbors for AS(100)
H   Address                 Interface              Hold Uptime   SRTT   RTO  Q  Seq
                                                   (sec)         (ms)       Cnt Num
0   10.10.12.2              Gi0/0/0                  13 00:08:42    4   100  0  14

R1# show ip eigrp topology
P 10.10.30.0/24, 1 successors, FD is 30720
        via 10.10.12.2 (30720/28160), GigabitEthernet0/0/0
```

## Veelvoorkomende fouten

- **Verschillend AS-nummer:** Als `R1` op AS `100` draait en `R2` op AS `101`, ontstaat er geen enkele neighbor-relatie.
- **Wildcard-mask vergeten:** Zonder wildcard-mask interpreteert `network 10.10.20.0` het hele classful `10.0.0.0/8`-blok, waardoor onbedoeld alle `10.x.x.x`-interfaces actief worden.
- **Transitinterface passief laten:** Net als bij OSPF blokkeert `passive-interface` op een routerlink de EIGRP Hello-pakketten (`224.0.0.10`).
- **K-waarden gewijzigd op één zijde:** Afwijkende metric weights blokkeren de neighbor-opbouw met een `K-value mismatch`-melding in de logging.

## Controle achteraf

- `show ip eigrp neighbors` toont alle verwachte buren met stabiele `Uptime` en `Q Cnt` op `0`.
- `show ip eigrp topology` vermeldt elk doelnetwerk met status `P` (Passive, dus stabiel) en een geldige `FD`.
- `show ip route eigrp` toont de externe subnetten gemarkeerd met `D` (administrative distance `90`).
- Een `ping` vanaf de LAN-interface naar het externe subnet slaagt.
---
id: cisco-ios-bgp-ebgp-basis-neighbor-verificatie
title: eBGP basisconfiguratie en neighbor-verificatie
category: cisco
subcategory: Routing
description: Zet een basis eBGP-peering op tussen twee autonome systemen, adverteer een prefix en verifieer de BGP-sessie en routeringstabel.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, BGP, Routing]
tags: [bgp, ebgp, neighbor, autonomous system, asn, peering, tcp 179, prefix, show ip bgp summary, routing, cisco ios]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-statische-routes-default-route, cisco-routing-diagnosepad, cisco-ios-eigrp-basisconfiguratie-named-classic, cisco-acl-extended-regels-en-volgorde]
status: practice
errorcodes: []
source: Cisco IOS Routing Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

External BGP (eBGP) wisselt routinginformatie uit tussen verschillende autonome systemen (AS'en), bijvoorbeeld tussen een bedrijfsrouter en een ISP of tussen twee gescheiden labdomeinen. In tegenstelling tot IGP's zoals OSPF en EIGRP ontdekt BGP buren niet automatisch via multicast, maar bouwt het een handmatig geconfigureerde TCP-sessie op over poort `179`.

## BGP-sessiestatussen begrijpen

Bij het verifiëren van `show ip bgp summary` geeft de kolom `State/PfxRcd` direct aan in welke fase de BGP-sessie zit.

| Status in `State/PfxRcd` | Betekenis | Typische oorzaak bij blijven hangen |
| :--- | :--- | :--- |
| `Idle` | BGP start nog geen verbinding of wacht na fout | Geen route naar neighbor-IP of `neighbor ... shutdown` |
| `Connect` | Wacht op afronding van TCP-handshake (poort 179) | ACL/firewall blokkeert TCP 179 of buur reageert niet |
| `Active` | Probeert actief nieuwe TCP-verbinding op te zetten | Verkeerd neighbor-IP, verkeerd `remote-as` of asymmetrisch pad |
| `OpenSent` / `OpenConfirm` | BGP OPEN- en Keepalive-berichten in uitwisseling | Tijdelijke fase; blijft hangen bij capability- of ASN-fout |
| Getal (bijv. `0`, `1`, `12`) | Status is `Established`; getal is aantal ontvangen prefixes | Sessie werkt; bij `0` adverteert de buur nog geen prefixes |

## Stappenplan configuratie

Controleer eerst de directe IP-bereikbaarheid naar de eBGP-buur (standaard gebruikt eBGP `TTL=1` over een direct verbonden link).

```cisco safe
ping 198.51.100.2
show ip route 10.10.20.0
```

Configureer op router `R1` (AS `65001`, privé-ASN) de peering met buur `198.51.100.2` (AS `65002`) en adverteer een eigen prefix dat exact in de lokale routeringstabel staat.

```cisco change admin
configure terminal
router bgp 65001
 bgp router-id 10.10.255.1
 bgp log-neighbor-changes
 neighbor 198.51.100.2 remote-as 65002
 neighbor 198.51.100.2 description eBGP-Peer-ISP-Lab
 network 10.10.20.0 mask 255.255.255.0
end
write memory
```

Verifieer daarna de sessiestatus, de BGP-tabel en de geïnstalleerde routes in de RIB (`B`, administrative distance `20`).

```cisco safe
show ip bgp summary
show ip bgp
show ip route bgp
```

> [!VERIFIEER]
> Op sommige IOS XE 17.x-releases en NX-OS geldt `bgp ebgp-requires-policy` (RFC 8212), waardoor een eBGP-peer zonder expliciete inbound/outbound route-map geen prefixes uitwisselt. Controleer dit met `show ip bgp neighbors 198.51.100.2` als de sessie `Established` is maar `0` prefixes uitwisselt.

## Voorbeeld

`R1` (AS `65001`, WAN `198.51.100.1/30`) ontvangt één prefix (`10.10.50.0/24`) van buur `198.51.100.2` (AS `65002`).

```text output
R1# show ip bgp summary
BGP router identifier 10.10.255.1, local AS number 65001
Neighbor        V           AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
198.51.100.2    4        65002      19      18        4    0    0 00:14:07        1

R1# show ip bgp
   Network          Next Hop            Metric LocPrf Weight Path
*> 10.10.20.0/24    0.0.0.0                  0         32768 i
*> 10.10.50.0/24    198.51.100.2             0             0 65002 i
```

## Veelvoorkomende fouten

- **Prefix niet exact in de RIB:** Het commando `network 10.10.20.0 mask 255.255.255.0` adverteert het netwerk alleen als exact `10.10.20.0/24` in `show ip route` aanwezig is.
- **TCP 179 geblokkeerd door ACL:** Een buitenkomende ACL zonder uitzondering voor TCP-poort `179` houdt de buur vast in `Active` of `Connect`.
- **Peering via loopback zonder extra parameters:** Voor eBGP tussen loopbacks zijn `neighbor ... update-source Loopback0`, `neighbor ... ebgp-multihop 2` en een statische route naar de loopback van de buur nodig.
- **Harde reset tijdens productie:** Gebruik na policy-aanpassingen liever `clear ip bgp 198.51.100.2 soft` in plaats van een harde reset die de hele sessie verbreekt.

## Controle achteraf

- `show ip bgp summary` toont een numerieke waarde onder `State/PfxRcd` en een oplopende `Up/Down`-tijd.
- `show ip bgp` markeert de ontvangen routes met `*>` (geldig en best path).
- `show ip route bgp` installeert de geleerde prefixen met code `B` en de juiste `Next Hop`.
- De configuratie is opgeslagen met `write memory`.
---
id: cisco-ios-nat-static-port-forwarding-tcp-udp
title: Statische NAT en port forwarding voor TCP en UDP configureren
category: cisco
subcategory: NAT
description: Configureer statische 1-op-1 NAT en poortgerichte static PAT (port forwarding) voor TCP- en UDP-diensten op een Cisco-router.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, NAT, Netwerkbeveiliging]
tags: [nat, static nat, port forwarding, pat, tcp, udp, ip nat inside, ip nat outside, inside local, inside global, cisco ios]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-nat-pat-overload, cisco-acl-extended-regels-en-volgorde, cisco-statische-routes-default-route, cisco-routing-diagnosepad]
status: practice
errorcodes: []
source: Cisco IOS Routing Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met statische NAT maak je een interne server met een privé-IP-adres bereikbaar vanaf een extern netwerk. Bij **statische 1-op-1 NAT** koppel je een volledig publiek IP-adres aan één server; bij **static PAT (port forwarding)** stuur je alleen specifieke TCP- of UDP-poorten door naar een interne host en poort.

## NAT-adrestermen op een rij

Een correcte troubleshooting begint bij het herkennen van de vier NAT-termen in Cisco-uitvoer.

| NAT-term | Betekenis | Voorbeeld in dit artikel |
| :--- | :--- | :--- |
| Inside Local | Privé-IP-adres van de interne server | `10.10.30.10` |
| Inside Global | Publiek IP-adres waarop de interne server extern bereikbaar is | `198.51.100.10` |
| Outside Global | Publiek IP-adres van de externe client op internet | `203.0.113.45` |
| Outside Local | IP-adres van de externe client zoals het interne netwerk dit ziet | `203.0.113.45` |

## Stappenplan configuratie

Wijs eerst op de betrokken routerinterfaces `ip nat inside` (LAN/DMZ) en `ip nat outside` (WAN) toe.

```cisco change admin
configure terminal
interface GigabitEthernet0/0/1
 description DMZ-Server-LAN
 ip address 10.10.30.1 255.255.255.0
 ip nat inside
!
interface GigabitEthernet0/0/0
 description WAN-Uplink
 ip address 198.51.100.10 255.255.255.252
 ip nat outside
end
```

Configureer daarna de gewenste port forwarding-regels voor TCP (bijvoorbeeld HTTPS op publieke poort `443` naar interne poort `8443`) en UDP (bijvoorbeeld VPN-dienst op poort `51820`), of een volledige 1-op-1 mapping als de server een eigen publiek IP krijgt.

```cisco change admin
configure terminal
ip nat inside source static tcp 10.10.30.10 8443 198.51.100.10 443 extendable
ip nat inside source static udp 10.10.30.20 51820 198.51.100.10 51820 extendable
end
write memory
```

Controleer de vertalingstabel en statistieken terwijl je een externe testverbinding opzet.

```cisco safe
show ip nat translations
show ip nat statistics
```

Alleen als oude dynamische sessies een nieuwe statische mapping blokkeren, wis je de dynamische vertalingstabel (dit verbreekt lopende NAT-sessies).

```cisco danger admin
clear ip nat translation *
```

> [!VERIFIEER]
> Gebruik `interface GigabitEthernet0/0/0` in plaats van een vast publiek IP wanneer de WAN-interface via DHCP een adres krijgt. Sommige IOS XE-versies voegen het sleutelwoord `extendable` automatisch toe zodra meerdere poortvertalingen hetzelfde `Inside Local`- of `Inside Global`-adres delen.

## Voorbeeld

Een externe client (`203.0.113.45`) verbindt via HTTPS (`443/tcp`) naar `198.51.100.10`, waarna de router doorvertaalt naar `10.10.30.10:8443`.

```text output
R1# show ip nat translations
Pro Inside global         Inside local          Outside local         Outside global
tcp 198.51.100.10:443     10.10.30.10:8443      ---                   ---
tcp 198.51.100.10:443     10.10.30.10:8443      203.0.113.45:51422    203.0.113.45:51422
udp 198.51.100.10:51820   10.10.30.20:51820     ---                   ---

R1# show ip nat statistics
Total active translations: 3 (2 static, 1 dynamic; 3 extended)
Outside interfaces:
  GigabitEthernet0/0/0
Inside interfaces:
  GigabitEthernet0/0/1
Hits: 48  Misses: 2
```

## Veelvoorkomende fouten

- **`ip nat inside` en `ip nat outside` omgedraaid of vergeten:** Zonder deze markering op beide interfaces vinden er nul vertalingen plaats (`Hits: 0`).
- **Inkomende WAN-ACL op het verkeerde IP/poortnummer:** Bij verkeer van buiten naar binnen evalueert Cisco IOS een inbound ACL op de outside-interface **vóór** NAT. De ACL moet daarom het `Inside Global`-adres en de externe poort (`198.51.100.10` poort `443`) toestaan, niet het interne adres.
- **Ontbrekende default gateway op de interne server:** Als `10.10.30.10` niet via `10.10.30.1` terugrouteert, gaat het retourverkeer langs een ander pad en faalt de NAT-sessie.
- **Poortconflict met routerbeheer:** Port forwarding op poort `22` of `443` op het WAN-interface-IP kan botsen met SSH of HTTPS-beheer van de router zelf.

## Controle achteraf

- `show ip nat translations` toont zowel de statische regels (`---`) als actieve verbindingen met oplopende tellers in `show ip nat statistics`.
- Vanaf een extern testadres is de TCP- of UDP-dienst bereikbaar op het `Inside Global`-adres en de juiste externe poort.
- Alleen de bedoelde poorten zijn opengezet in de bijbehorende ACL en onnodige 1-op-1 NAT-regels ontbreken.
- De configuratie is opgeslagen met `write memory`.
