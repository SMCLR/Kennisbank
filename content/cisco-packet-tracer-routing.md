---
id: pt-statische-en-default-routing
title: Packet Tracer: statische routes, default route en floating static backup
category: cisco
subcategory: Packet Tracer
description: Volledige handleiding voor statische IPv4-routing in Packet Tracer: netwerkroutes, default route (0.0.0.0/0), floating static failover met Administrative Distance en het lezen van show ip route.
kind: procedure
platform: Cisco Packet Tracer 8.x (1941 / 2911 / 4331)
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS, Static Routing]
tags: [packet tracer, static route, ip route, default route, floating static, administrative distance, next-hop, show ip route, routing]
wp: [B1-K2-W1]
related: [pt-basisconfiguratie-router-en-switch, pt-ospf-single-en-multi-area, pt-storing-ospf-en-routing, pt-casus-3-twee-vestigingen-ospf-nat]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Een router kent van nature alleen zijn **direct verbonden (`C`)** netwerken. Wil een PC op `R1` (`192.168.10.0/24`) een server op `R2` (`192.168.20.0/24`) bereiken, dan moeten **beide** routers een route naar elkaars netwerk hebben (heenweg én terugweg!).

## Topologie

```text output
[LAN1: 192.168.10.0/24] -- [R1] ==(Primair: 10.0.12.0/30)== [R2] -- [LAN2: 192.168.20.0/24]
                            |                                 |
                            +====(Backup:  10.0.99.0/30)======+
```

## Stap 1: Standaard statische routes (next-hop IP)

Op **R1** (`10.0.12.1` op primaire link, `10.0.99.1` op backup-link):

```cisco change
configure terminal
ip route 192.168.20.0 255.255.255.0 10.0.12.2
exit
```

Op **R2** (`10.0.12.2` op primaire link, `10.0.99.2` op backup-link):

```cisco change
configure terminal
ip route 192.168.10.0 255.255.255.0 10.0.12.1
exit
```

## Stap 2: Default route (Gateway of Last Resort)

Gebruik `0.0.0.0 0.0.0.0` op een stub-router of richting de ISP (bijv. `203.0.113.1`):

```cisco change
configure terminal
ip route 0.0.0.0 0.0.0.0 203.0.113.1
exit
```

## Stap 3: Floating static route als automatische backup

Een statische route heeft standaard **Administrative Distance (AD) = 1**. Voeg een tweede route toe via de backup-link met **AD = 5** (hoger = lagere voorkeur). Zolang de primaire link `up` is, blijft de backup-route onzichtbaar in de routingtabel; zodra de primaire link uitvalt, springt de backup-route direct in!

Op **R1**:

```cisco change
configure terminal
ip route 192.168.20.0 255.255.255.0 10.0.99.2 5
exit
```

Op **R2**:

```cisco change
configure terminal
ip route 192.168.10.0 255.255.255.0 10.0.99.1 5
exit
```

## Verificatie en failover-test

```cisco safe
show ip route
show ip route static
```

Test de failover: zet op `R1` de primaire uplink op `shutdown`, voer opnieuw `show ip route` uit en controleer met `tracert 192.168.20.10` op een PC dat het verkeer nu via `10.0.99.2` loopt.

---
id: pt-ospf-single-en-multi-area
title: Packet Tracer: OSPFv2 configureren (Single-Area, Multi-Area, Passive Interface en Default Route)
category: cisco
subcategory: Packet Tracer
description: Complete OSPF-handleiding voor Packet Tracer: process-id, router-id, wildcard masks, Area 0 en multi-area ABR, passive-interface op LAN's, default-information originate en referentiebandbreedte.
kind: procedure
platform: Cisco Packet Tracer 8.x (1941 / 2911 / 4331 / 3560 / 3650)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, OSPF]
tags: [packet tracer, ospf, ospfv2, area 0, multi-area, abr, router-id, wildcard mask, passive-interface, default-information originate, dr, bdr]
wp: [B1-K2-W1, B1-K2-W2]
related: [pt-statische-en-default-routing, pt-eigrp-configuratie-en-verificatie, pt-storing-ospf-en-routing, pt-casus-3-twee-vestigingen-ospf-nat]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

**OSPFv2 (Open Shortest Path First)** is het standaard dynamische routingprotocol in Cisco-netwerken en CCNA-labs. Routers wisselen automatisch bereikbare netwerken uit via Link-State Advertisements (LSA's) en berekenen het kortste pad met het Dijkstra-algoritme (SPF).

## Wildcard mask snel berekenen

Trek elk octet van het subnetmasker af van `255.255.255.255`:

| Prefix | Subnetmasker | Wildcard mask |
|---|---|---|
| `/24` | `255.255.255.0` | `0.0.0.255` |
| `/25` | `255.255.255.128` | `0.0.0.127` |
| `/26` | `255.255.255.192` | `0.0.0.63` |
| `/30` | `255.255.255.252` | `0.0.0.3` |
| `/32` (enkel IP) | `255.255.255.255` | `0.0.0.0` |

## Stap 1: Single-Area OSPF (Area 0) op `R1` (edge-router met ISP)

```cisco change
configure terminal
ip route 0.0.0.0 0.0.0.0 203.0.113.1

router ospf 1
 router-id 1.1.1.1
 auto-cost reference-bandwidth 10000
 passive-interface default
 no passive-interface GigabitEthernet0/1
 network 192.168.10.0 0.0.0.255 area 0
 network 10.0.12.0 0.0.0.3 area 0
 default-information originate
exit
end
copy running-config startup-config
```

### Waarom `passive-interface default`?

Met `passive-interface default` stuurt de router geen onnodige OSPF Hello-pakketten naar LAN-segmenten (waar toch alleen PC's zitten), maar adverteert die LAN-subnetten wél naar andere routers. Alleen op de interfaces waar echt een OSPF-buur zit (`no passive-interface GigabitEthernet0/1`) worden Hello's verstuurd.

## Stap 2: Multi-Area OSPF op een ABR (`R2` tussen Area 0 en Area 10)

In Multi-Area OSPF moet elke niet-backbone area direct aan **Area 0** grenzen via een **ABR (Area Border Router)**:

```cisco change
configure terminal
router ospf 1
 router-id 2.2.2.2
 auto-cost reference-bandwidth 10000
 network 10.0.12.0 0.0.0.3 area 0
 network 10.0.23.0 0.0.0.3 area 10
 network 192.168.20.0 0.0.0.255 area 10
 passive-interface GigabitEthernet0/0
exit
```

Routes uit een andere area verschijnen bij buren als **`O IA`** (Inter-Area) in `show ip route`.

## Stap 3: Verificatie

```cisco safe
show ip ospf neighbor
show ip route ospf
show ip protocols
show ip ospf interface brief
```

In `show ip ospf neighbor` moet de State **`FULL/DR`**, **`FULL/BDR`** of **`FULL/ -`** (op point-to-point links) zijn. Blijft een buur hangen op `INIT` of `EXSTART`, zie het artikel over OSPF-storingen.

---
id: pt-eigrp-configuratie-en-verificatie
title: Packet Tracer: EIGRP configureren en verifiëren
category: cisco
subcategory: Packet Tracer
description: EIGRP inrichten tussen Cisco-routers in Packet Tracer: AS-nummer, no auto-summary, wildcard masks, passive-interface, Successor en Feasible Successor inspecteren.
kind: procedure
platform: Cisco Packet Tracer 8.x (1941 / 2911 / 4331)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, EIGRP]
tags: [packet tracer, eigrp, autonomous system, no auto-summary, successor, feasible successor, topology table, routing]
wp: [B1-K2-W1, B1-K2-W2]
related: [pt-ospf-single-en-multi-area, pt-ripv2-en-route-redistributie, pt-statische-en-default-routing]
status: official
errorcodes: []
source: Cisco – EIGRP Configuration Guide | https://www.cisco.com/ | official | 2026-12-08
---

## Doel

**EIGRP (Enhanced Interior Gateway Routing Protocol)** is Cisco's snelle hybride routingprotocol met Administrative Distance **90** (intern) en **170** (extern). Het houdt alvast een backup-pad (**Feasible Successor**) klaar voor directe failover zonder herberekening.

## Configuratie op `R1` en `R2`

Het **Autonomous System (AS)-nummer** (hier `100`) moet op alle EIGRP-routers identiek zijn!

Op **R1**:

```cisco change
configure terminal
router eigrp 100
 eigrp router-id 1.1.1.1
 no auto-summary
 passive-interface GigabitEthernet0/0
 network 192.168.10.0 0.0.0.255
 network 10.0.12.0 0.0.0.3
exit
end
copy running-config startup-config
```

Op **R2**:

```cisco change
configure terminal
router eigrp 100
 eigrp router-id 2.2.2.2
 no auto-summary
 passive-interface GigabitEthernet0/0
 network 192.168.20.0 0.0.0.255
 network 10.0.12.0 0.0.0.3
exit
end
copy running-config startup-config
```

## Verificatie

```cisco safe
show ip eigrp neighbors
show ip eigrp topology
show ip route eigrp
```

- EIGRP-routes staan met de letter **`D`** (van DUAL-algoritme) in `show ip route`.
- Zie je geen buren? Controleer of beide routers hetzelfde **AS-nummer** hebben (`router eigrp 100`), in hetzelfde subnet op de koppellink zitten en die koppellink niet op `passive-interface` staat.

---
id: pt-ripv2-en-route-redistributie
title: Packet Tracer: RIPv2 en basis route-redistributie met OSPF
category: cisco
subcategory: Packet Tracer
description: RIP versie 2 instellen zonder classful auto-summary, en routes gecontroleerd uitwisselen (redistributie) tussen RIPv2, statische routes en OSPF in een migratiescenario.
kind: procedure
platform: Cisco Packet Tracer 8.x (1941 / 2911 / 4331)
difficulty: gevorderd
tech: [Cisco Packet Tracer, Cisco IOS, RIPv2, OSPF, Redistribution]
tags: [packet tracer, rip, ripv2, version 2, no auto-summary, redistributie, redistribute, subnets, metric, migratie]
wp: [B1-K2-W1, P2-K1-W1]
related: [pt-ospf-single-en-multi-area, pt-eigrp-configuratie-en-verificatie, pt-statische-en-default-routing]
status: official
errorcodes: []
source: Cisco – Configuring RIP and Route Redistribution | https://www.cisco.com/ | official | 2026-12-08
---

## Doel

In oude vestigingen of bedrijfsovernames kom je soms nog **RIPv2** tegen naast een modern **OSPF**-netwerk. Op de grensrouter (**ASBR**) verbind je beide routingdomeinen met **route-redistributie**.

## Stap 1: RIPv2 configureren

Schakel altijd `version 2` en `no auto-summary` in (anders ondersteunt RIP geen VLSM/subnetting!):

```cisco change
configure terminal
router rip
 version 2
 no auto-summary
 passive-interface GigabitEthernet0/0
 network 192.168.50.0
 network 10.0.0.0
exit
```

## Stap 2: Wederzijdse redistributie op de ASBR-router

Let op twee klassieke Cisco-valkuilen bij redistributie:
1. In OSPF **moet** het trefwoord `subnets` erbij, anders worden alleen classful netwerken overgenomen!
2. In RIP **moet** een `metric` (hopcount, bijv. `3`) worden opgegeven; zonder seed-metric krijgt elke geredistribueerde route metric oneindig (16 = onbereikbaar).

```cisco change
configure terminal
router ospf 1
 redistribute rip subnets
 redistribute static subnets
exit

router rip
 version 2
 no auto-summary
 redistribute ospf 1 metric 3
exit
end
copy running-config startup-config
```

## Verificatie

```cisco safe
show ip route
show ip protocols
```

Op OSPF-routers verschijnen de RIP-netwerken als **`O E2`** (External Type 2); op RIP-routers verschijnen de OSPF-netwerken als **`R`** met hopcount 3 (of hoger per extra hop).

---
id: pt-hsrp-redundant-gateway
title: Packet Tracer: HSRP (Hot Standby Router Protocol) voor een redundante gateway
category: cisco
subcategory: Packet Tracer
description: Hoe je met HSRP twee routers of Layer 3-switches laat samenwerken als één virtuele default gateway, inclusief priority, preempt, interface-tracking en failover testen in Packet Tracer.
kind: procedure
platform: Cisco Packet Tracer 8.x (1941 / 2911 / 4331 / 3560 / 3650)
difficulty: gevorderd
tech: [Cisco Packet Tracer, Cisco IOS, HSRP, FHRP]
tags: [packet tracer, hsrp, fhrp, standby, virtuele gateway, preempt, priority, track, failover, redundantie, high availability]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [pt-stp-en-rstp-configuratie, pt-layer3-switch-svi-routing, pt-casus-4-redundant-bedrijfsnetwerk-hsrp-stp]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Een PC kan maar één default gateway instellen. Valt die ene router uit, dan is het hele VLAN offline — zelfs als er een tweede router naast staat. Met **HSRP** delen twee routers één **virtueel IP-adres** (bijv. `192.168.10.1`) en één **virtueel MAC-adres**. Valt de Active router uit, dan neemt de Standby router binnen seconden ongemerkt over.

## Adresseringsplan

| Apparaat | Interface | Fysiek IP | Virtueel HSRP IP (gateway op PC's) | Priority | Rol |
|---|---|---|---|---|---|
| `R1` | `Gig0/0` (of `Vlan10`) | `192.168.10.2/24` | `192.168.10.1` | `150` + `preempt` | **Active** |
| `R2` | `Gig0/0` (of `Vlan10`) | `192.168.10.3/24` | `192.168.10.1` | `100` (standaard) | **Standby** |

## Configuratie op `R1` (Active)

```cisco change
configure terminal
interface GigabitEthernet0/0
 ip address 192.168.10.2 255.255.255.0
 standby version 2
 standby 10 ip 192.168.10.1
 standby 10 priority 150
 standby 10 preempt
 standby 10 track GigabitEthernet0/1 60
 no shutdown
exit
end
copy running-config startup-config
```

*(Als de WAN-uplink `Gig0/1` op `R1` uitvalt, verlaagt `standby 10 track GigabitEthernet0/1 60` de priority van `150` naar `90`, waardoor `R2` met priority `100` automatisch Active wordt!)*

## Configuratie op `R2` (Standby)

```cisco change
configure terminal
interface GigabitEthernet0/0
 ip address 192.168.10.3 255.255.255.0
 standby version 2
 standby 10 ip 192.168.10.1
 standby 10 priority 100
 standby 10 preempt
 no shutdown
exit
end
copy running-config startup-config
```

## Verificatie en failover-test

```cisco safe
show standby brief
show standby
```

Verwachte uitvoer op `R1`:

```text output
Interface   Grp  Pri P State    Active          Standby         Virtual IP
Gig0/0      10   150 P Active   local           192.168.10.3    192.168.10.1
```

Stel op de PC's `192.168.10.1` in als Default Gateway. Start een doorlopende ping (`ping -t 8.8.8.8` of een server achter de routers), trek de LAN-kabel van `R1` los en druk kort op `Alt+D`: na 1–2 timeouts neemt `R2` over en lopen de pings weer door.

---
id: pt-ipv6-adressering-slaac-en-routing
title: Packet Tracer: IPv6 van begin tot eind (GUA, Link-Local, SLAAC, DHCPv6 en OSPFv3)
category: cisco
subcategory: Packet Tracer
description: Volledige IPv6-configuratie in Packet Tracer: ipv6 unicast-routing aanzetten, statische GUA en Link-Local adressen, automatische adressering via SLAAC en stateless DHCPv6, plus statische IPv6-routing en OSPFv3.
kind: procedure
platform: Cisco Packet Tracer 8.x (1941 / 2911 / 4331)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, IPv6, SLAAC, OSPFv3]
tags: [packet tracer, ipv6, ipv6 unicast-routing, link-local, fe80, slaac, dhcpv6, ospfv3, ipv6 route]
wp: [B1-K2-W1]
related: [pt-ospf-single-en-multi-area, pt-statische-en-default-routing, pt-dhcp-server-en-relay]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Introduction to Networks | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Zonder **`ipv6 unicast-routing`** stuurt een Cisco-router geen IPv6-pakketten door én geen Router Advertisements (RA) voor SLAAC. In dit artikel zet je een compleet IPv6-netwerk met twee routers en automatische client-configuratie op.

## Stap 1: IPv6-interfaces en SLAAC op `R1`

```cisco change
configure terminal
ipv6 unicast-routing

interface GigabitEthernet0/0
 description LAN-R1-IPv6
 ipv6 address 2001:db8:acad:10::1/64
 ipv6 address fe80::1 link-local
 no shutdown
exit

interface GigabitEthernet0/1
 description WAN-naar-R2-IPv6
 ipv6 address 2001:db8:acad:12::1/64
 ipv6 address fe80::1 link-local
 no shutdown
exit
```

Zet op een PC in LAN 1 onder **Desktop > IP Configuration** de IPv6-optie op **Automatic (SLAAC)**. De PC ontvangt binnen enkele seconden automatisch een `2001:db8:acad:10::/64`-adres en `fe80::1` als default gateway!

## Stap 2: Stateless DHCPv6 toevoegen (voor DNS-server)

SLAAC geeft standaard geen DNS-server mee. Voeg een Stateless DHCPv6-pool toe en zet de O-flag (`other-config-flag`) aan op de LAN-interface:

```cisco change
configure terminal
ipv6 dhcp pool LAN10-DNS
 dns-server 2001:db8:acad:30::53
 domain-name lab.local
exit

interface GigabitEthernet0/0
 ipv6 nd other-config-flag
 ipv6 dhcp server LAN10-DNS
exit
```

## Stap 3: IPv6-routing (Statisch of OSPFv3)

### Optie A: Statische IPv6-route

```cisco change
configure terminal
ipv6 route 2001:db8:acad:20::/64 2001:db8:acad:12::2
ipv6 route ::/0 2001:db8:acad:12::2
exit
```

### Optie B: OSPFv3 (dynamisch)

Let op: OSPFv3 heeft een **32-bits IPv4-vorm `router-id`** nodig (zelfs in een puur IPv6-netwerk!) en wordt **per interface** geactiveerd:

```cisco change
configure terminal
ipv6 router ospf 1
 router-id 1.1.1.1
 passive-interface GigabitEthernet0/0
exit

interface GigabitEthernet0/0
 ipv6 ospf 1 area 0
exit
interface GigabitEthernet0/1
 ipv6 ospf 1 area 0
exit
end
copy running-config startup-config
```

## Verificatie

```cisco safe
show ipv6 interface brief
show ipv6 route
show ipv6 ospf neighbor
```

---
id: pt-wan-serieel-en-gre-tunnel
title: Packet Tracer: WAN-koppelingen met PPP/CHAP en een GRE-tunnel
category: cisco
subcategory: Packet Tracer
description: Twee vestigingen verbinden via een seriële WAN-link met PPP en CHAP-authenticatie, en een virtuele point-to-point GRE-tunnel bouwen over een ISP-netwerk heen.
kind: procedure
platform: Cisco Packet Tracer 8.x (1941 / 2911 / 4331 met HWIC-2T/NIM-2T)
difficulty: gevorderd
tech: [Cisco Packet Tracer, Cisco IOS, PPP, CHAP, GRE]
tags: [packet tracer, wan, ppp, chap, hdlc, gre, tunnel, serieel, vestiging, site-to-site]
wp: [B1-K2-W1, P2-K2-W1]
related: [pt-bekabeling-console-en-terminal, pt-ospf-single-en-multi-area, pt-casus-3-twee-vestigingen-ospf-nat]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Voor WAN-verbindingen tussen vestigingen gebruik je in Packet Tracer vaak **PPP met CHAP-authenticatie** op seriële links, of een **GRE-tunnel (Generic Routing Encapsulation)** om privé-subnetten en OSPF-verkeer over een publiek ISP-netwerk te transporteren.

## Deel 1: PPP met CHAP-authenticatie tussen `HQ` en `BRANCH`

De gouden regel van CHAP: maak op **elke** router een lokale `username` aan die exact gelijk is aan de **`hostname` van de andere router**, met aan beide kanten **hetzelfde wachtwoord**!

Op **`HQ`**:

```cisco change
configure terminal
hostname HQ
username BRANCH password 0 WanChap2026!
interface Serial0/0/0
 ip address 10.0.12.1 255.255.255.252
 encapsulation ppp
 ppp authentication chap
 clock rate 64000
 no shutdown
exit
```

Op **`BRANCH`**:

```cisco change
configure terminal
hostname BRANCH
username HQ password 0 WanChap2026!
interface Serial0/0/0
 ip address 10.0.12.2 255.255.255.252
 encapsulation ppp
 ppp authentication chap
 no shutdown
exit
```

Controleer met `show interfaces Serial0/0/0` — de regel moet `Encapsulation PPP, LCP Open` tonen.

## Deel 2: GRE-tunnel over een ISP-netwerk

Stel dat `HQ` (`203.0.113.2`) en `BRANCH` (`198.51.100.2`) elkaar via de ISP kunnen pingen. Bouw een virtuele `Tunnel0` zodat hun interne netwerken (`192.168.10.0/24` en `192.168.20.0/24`) direct via de tunnel routen:

Op **`HQ`**:

```cisco change
configure terminal
interface Tunnel0
 description GRE-naar-BRANCH
 ip address 172.16.0.1 255.255.255.252
 tunnel source 203.0.113.2
 tunnel destination 198.51.100.2
 tunnel mode gre ip
exit
ip route 192.168.20.0 255.255.255.0 172.16.0.2
end
```

Op **`BRANCH`**:

```cisco change
configure terminal
interface Tunnel0
 description GRE-naar-HQ
 ip address 172.16.0.2 255.255.255.252
 tunnel source 198.51.100.2
 tunnel destination 203.0.113.2
 tunnel mode gre ip
exit
ip route 192.168.10.0 255.255.255.0 172.16.0.1
end
```

> [!INFO] GRE versleutelt verkeer niet zelf (daarvoor gebruik je in echte omgevingen IPsec over GRE). Gebruik nooit het tunnel-subnet zelf om de `tunnel destination` te bereiken, anders ontstaat een *recursive routing loop* en klapt `Tunnel0` direct down.

## Verificatie

```cisco safe
show ip interface brief
show interface Tunnel0
```
