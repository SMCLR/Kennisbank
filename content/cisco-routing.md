---
id: cisco-routing-lab-topologie
title: Routing-lab op Cisco IOS - voorbeeldtopologie en IP-plan
category: cisco
subcategory: Routing
description: De voorbeeldtopologie met drie routers en bijbehorend IP-plan waarop de routingartikelen in deze kennisbank gebaseerd zijn, inclusief basisconfiguratie en controle.
kind: reference
platform: Cisco IOS / IOS XE (router); ook bruikbaar in Packet Tracer of een ander lab
version: Algemeen labvoorbeeld; interfacenamen verschillen per model
difficulty: beginner
tech: [Cisco IOS, IPv4, Routing]
tags: [lab, topologie, ip-plan, packet tracer, routing lab, drie routers, r1 r2 r3, subnetplan, ccna, oefenomgeving, point-to-point, /30]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-routingtabel-show-ip-route-lezen, cisco-statische-routes-default-route, cisco-ospfv2-single-area-config, vlan-subnetplan-vlsm, subnetting-cidr, cisco-ios-switch-basis]
rights: Privileged EXEC (enable) en global configuration op de lab-routers
status: practice
errorcodes: []
source: Cisco IOS configuratiehandleidingen (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; exacte syntaxis per IOS-versie controleren
source: RFC 1918 Address Allocation for Private Internets | https://www.rfc-editor.org/rfc/rfc1918 | official | niet live gecontroleerd (2026-12)
---

## Doel

De routingartikelen gebruiken dezelfde kleine labtopologie, zodat je voorbeelden kunt vergelijken. Alle adressen komen uit private bereiken (RFC 1918) of uit de documentatiebereiken `192.0.2.0/24`, `198.51.100.0/24` en `203.0.113.0/24`.

## Topologie

```text
 LAN A                                              LAN C
192.168.10.0/24                                  192.168.30.0/24
     |                                                |
   [ R1 ]---- 10.0.12.0/30 ----[ R2 ]---- 10.0.23.0/30 ----[ R3 ]
                                  |
                              LAN B
                          192.168.20.0/24
```

## IP-plan

| Router | Interface | Adres | Netwerk | Rol |
|---|---|---|---|---|
| R1 | Gi0/0 | 192.168.10.1/24 | LAN A | Gateway clients |
| R1 | Gi0/1 | 10.0.12.1/30 | R1-R2 | Point-to-point |
| R2 | Gi0/0 | 192.168.20.1/24 | LAN B | Gateway clients |
| R2 | Gi0/1 | 10.0.12.2/30 | R1-R2 | Point-to-point |
| R2 | Gi0/2 | 10.0.23.1/30 | R2-R3 | Point-to-point |
| R3 | Gi0/0 | 192.168.30.1/24 | LAN C | Gateway clients |
| R3 | Gi0/1 | 10.0.23.2/30 | R2-R3 | Point-to-point |

Een `/30` heeft 4 adressen: netwerkadres, twee bruikbare hosts en broadcast. Voor `10.0.12.0/30` zijn dat `10.0.12.0` (netwerk), `10.0.12.1` en `10.0.12.2` (hosts) en `10.0.12.3` (broadcast). Voor `10.0.23.0/30` is het hetzelfde patroon met `.0` tot `.3`.

Router-ID's in OSPF- en EIGRP-voorbeelden: R1 `1.1.1.1`, R2 `2.2.2.2`, R3 `3.3.3.3`. Dat zijn alleen identificatienummers in labs; ze worden niet gerouteerd.

## Basisconfiguratie (voorbeeld R1)

```cisco change admin
configure terminal
hostname R1
interface GigabitEthernet0/0
 description LAN A
 ip address 192.168.10.1 255.255.255.0
 no shutdown
interface GigabitEthernet0/1
 description Link naar R2
 ip address 10.0.12.1 255.255.255.252
 no shutdown
end
copy running-config startup-config
```

Voor R2 en R3 pas je hostname, interfaces en adressen aan volgens de tabel.

## Controle

```cisco safe
show ip interface brief
show interfaces description
ping 10.0.12.2
```

Verwachte uitvoer (voorbeeld, ingekort):

```text output
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.10.1    YES manual up                    up
GigabitEthernet0/1     10.0.12.1       YES manual up                    up
```

> [!INFO] Op dit moment kent R1 alleen de verbonden netwerken. LAN B, LAN C en `10.0.23.0/30` bereik je pas na statische routes of een routingprotocol. Zie [cisco-statische-routes-default-route] en [cisco-ospfv2-single-area-config].

## Veelvoorkomende fouten

- Interface staat `administratively down`: `no shutdown` ontbreekt.
- Interface `up/down`: kabel of het andere eind staat uit of heeft een ander type.
- Beide kanten van een `/30` hebben hetzelfde adres of zitten in verschillende subnetten.

## Controle achteraf

`ping` naar het buuradres moet slagen vóór je routing configureert. Werkt een directe buur niet, dan is routing niet je probleem maar laag 1 of 2 of de adressering.
---
id: cisco-routingtabel-show-ip-route-lezen
title: Routingtabel lezen met show ip route (codes C, L, S, O, D, R, *)
category: cisco
subcategory: Routing
description: Hoe je de uitvoer van show ip route leest: routecodes, prefix, administrative distance en metric tussen haken, next hop, uitgaande interface en de gateway of last resort.
kind: reference
platform: Cisco IOS / IOS XE (router en layer 3-switch)
version: Opmaak van de uitvoer verschilt licht per IOS-versie; L-routes bestaan vanaf IOS 15
difficulty: beginner
tech: [Cisco IOS, IPv4, Routing]
tags: [show ip route, routingtabel, routing table, routecodes, connected, local, static, ospf, eigrp, rip, gateway of last resort, default route, candidate default, next hop, via, ip route, route lezen, routing table lezen]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-administrative-distance-metric, cisco-longest-prefix-match, cisco-statische-routes-default-route, cisco-routing-diagnosepad, cisco-show-commandos-routing-overzicht, cisco-routing-lab-topologie, arp-route-ip-neigh]
rights: Privileged EXEC (enable); sommige IOS-versies staan ook user EXEC toe
status: practice
errorcodes: []
source: Cisco IOS IP Routing Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; opmaak per IOS-versie controleren
---

## Doel

`show ip route` toont de IPv4-routingtabel (RIB): alle routes die de router gebruikt om pakketten door te sturen. Dit is het eerste commando bij elk routingprobleem.

## Commando

```cisco safe
show ip route
show ip route 192.168.30.0
show ip route ospf
```

- `show ip route` toont de hele tabel.
- `show ip route <adres>` toont de route die dat adres zou gebruiken (de beste match).
- `show ip route static`, `connected`, `ospf`, `eigrp`, `rip` filteren op bron.

## Voorbeelduitvoer (R1 in de labtopologie met OSPF)

De codekop is hier ingekort.

```text output
Codes: L - local, C - connected, S - static, R - RIP, B - BGP
       D - EIGRP, O - OSPF, IA - OSPF inter area
       * - candidate default

Gateway of last resort is not set

      10.0.0.0/8 is variably subnetted, 3 subnets, 2 masks
C        10.0.12.0/30 is directly connected, GigabitEthernet0/1
L        10.0.12.1/32 is directly connected, GigabitEthernet0/1
O        10.0.23.0/30 [110/2] via 10.0.12.2, 00:12:41, GigabitEthernet0/1
      192.168.10.0/24 is variably subnetted, 2 subnets, 2 masks
C        192.168.10.0/24 is directly connected, GigabitEthernet0/0
L        192.168.10.1/32 is directly connected, GigabitEthernet0/0
O     192.168.20.0/24 [110/2] via 10.0.12.2, 00:12:41, GigabitEthernet0/1
O     192.168.30.0/24 [110/3] via 10.0.12.2, 00:11:02, GigabitEthernet0/1
```

## Regel voor regel

Neem `O 192.168.30.0/24 [110/3] via 10.0.12.2, 00:11:02, GigabitEthernet0/1`:

| Deel | Betekenis |
|---|---|
| `O` | Bron van de route: OSPF |
| `192.168.30.0/24` | Bestemmingsprefix en prefixlengte |
| `110` | Administrative distance (betrouwbaarheid van de bron) |
| `3` | Metric (kosten volgens het protocol; bij OSPF de som van de interfacekosten) |
| `via 10.0.12.2` | Next hop: het adres van de volgende router |
| `00:11:02` | Hoe lang de route bekend is (uu:mm:ss) |
| `GigabitEthernet0/1` | Uitgaande interface |

## Veelvoorkomende codes

| Code | Betekenis |
|---|---|
| C | Connected: netwerk van een interface die up/up is met een IP-adres |
| L | Local: het eigen interfaceadres als /32-hostroute |
| S | Statisch geconfigureerde route |
| S* | Statische route die als default route (candidate default) is gemarkeerd |
| O | OSPF (intra-area) |
| O IA | OSPF inter-area |
| O E1 / O E2 | OSPF extern, type 1 of 2 |
| D | EIGRP intern |
| D EX | EIGRP extern |
| R | RIP |
| B | BGP |
| * | Candidate default: kandidaat voor de gateway of last resort |

> [!INFO] Er zijn meer codes (bijvoorbeeld IS-IS en NHRP). De codekop bovenaan de uitvoer op jouw apparaat is leidend.

## Gateway of last resort

Regel `Gateway of last resort is 10.0.12.2 to network 0.0.0.0` betekent dat er een default route is. `Gateway of last resort is not set` betekent dat pakketten zonder specifiekere match worden weggegooid.

## Veelvoorkomende fouten bij het lezen

- Een route in de tabel betekent niet dat de bestemming bereikbaar is: de next hop kan stuk zijn, of de terugroute ontbreekt.
- Een `C`-route verschijnt alleen als de interface `up/up` is.
- Meerdere regels met `[110/3]` onder één prefix betekent equal-cost multipath (load balancing).
- De tabel toont alleen de beste route per prefix; alternatieve routes uit andere protocollen staan er dan niet in.

## Controle achteraf

Gebruik `show ip route <doeladres>` om te zien welke route een specifiek adres krijgt, en bevestig met `ping` en `traceroute`.
---
id: cisco-administrative-distance-metric
title: Administrative distance en metric op Cisco routers
category: cisco
subcategory: Routing
description: Het verschil tussen administrative distance (welke bron vertrouwt de router) en metric (welk pad binnen een protocol is het beste), met de standaardwaarden per routeringsbron.
kind: concept
platform: Cisco IOS / IOS XE
version: Standaardwaarden van administrative distance; aanpasbaar per protocol
difficulty: beginner
tech: [Cisco IOS, Routing, OSPF, EIGRP, RIP, BGP]
tags: [administrative distance, ad, metric, kosten, betrouwbaarheid, route selectie, route selection, beste route, 110, 120, 90, 170, floating static, hop count, cost, bandwidth, delay, prefer route]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-routingtabel-show-ip-route-lezen, cisco-longest-prefix-match, cisco-floating-static-route, cisco-routingprotocollen-vergelijking, cisco-redistribute-concept]
rights: Geen verhoogde rechten nodig voor de uitleg
status: general
errorcodes: []
source: Cisco IOS IP Routing configuratiehandleidingen (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; waarden per IOS-versie controleren
---

## Doel

Als een router dezelfde prefix van meerdere bronnen leert, moet hij kiezen welke route in de routingtabel komt. Daarvoor zijn drie criteria, in deze volgorde:

1. **Longest prefix match**: de meest specifieke prefix wint (zie [cisco-longest-prefix-match]). Dit geldt bij het doorsturen van een pakket.
2. **Administrative distance (AD)**: bij dezelfde prefix uit verschillende bronnen wint de laagste AD.
3. **Metric**: bij dezelfde prefix van hetzelfde protocol wint de laagste metric.

## Standaardwaarden administrative distance

| Bron | AD |
|---|---|
| Connected interface | 0 |
| Statische route (next hop of interface) | 1 |
| EIGRP summary route | 5 |
| eBGP | 20 |
| EIGRP intern | 90 |
| OSPF | 110 |
| IS-IS | 115 |
| RIP | 120 |
| EIGRP extern | 170 |
| iBGP | 200 |
| Onbereikbaar / onbekend | 255 |

Een lagere AD is betrouwbaarder. Je kunt de AD van een statische route zelf instellen om een floating static route te maken (zie [cisco-floating-static-route]).

## Metric per protocol

| Protocol | Metric |
|---|---|
| RIP | Aantal hops; 16 betekent onbereikbaar |
| OSPF | Cost: som van de interfacekosten (standaard referentiebandbreedte gedeeld door interfacebandbreedte) |
| EIGRP | Samengestelde metric van bandbreedte en delay (standaard) |
| BGP | Geen enkele metric; padattributen bepalen de keuze |
| Statisch | Metric 0 of 1 afhankelijk van de weergave; zie voorbeeld hieronder |

Metrics van verschillende protocollen zijn **niet** vergelijkbaar. Daarom bestaat AD.

## Voorbeeld

R1 leert `192.168.30.0/24` via OSPF (AD 110, metric 3) en heeft ook een statische route naar dezelfde prefix (AD 1). De statische route komt in de tabel; de OSPF-route wordt niet getoond.

```cisco safe
show ip route 192.168.30.0
show ip protocols
```

Verwachte uitvoer van de eerste regels (voorbeeld):

```text output
Routing entry for 192.168.30.0/24
  Known via "static", distance 1, metric 0
  Routing Descriptor Blocks:
  * 10.0.12.2
      Route metric is 0, traffic share count is 1
```

> [!TIP] Met `show ip route <prefix>` zie je direct `distance` en `metric` van de gekozen route.

## Veelvoorkomende fouten

- Aannemen dat de laagste metric altijd wint: bij verschillende bronnen telt eerst de AD.
- Statische route per ongeluk laten staan: die heeft AD 1 en overschaduwt dynamische routes.
- Alleen kijken naar metric bij vergelijking tussen OSPF en EIGRP: vergelijk eerst AD.

## Controle achteraf

Controleer met `show ip route <prefix>` dat de bron overeenkomt met wat je verwacht (`Known via`).
---
id: cisco-longest-prefix-match
title: Longest prefix match - hoe een router een route kiest
category: cisco
subcategory: Routing
description: Uitleg van longest prefix match met een rekenvoorbeeld: waarom /26 wint van /24 en een default route altijd als laatste komt.
kind: concept
platform: Cisco IOS / IOS XE; geldt voor elke IP-router
version: Algemeen concept
difficulty: beginner
tech: [Cisco IOS, IPv4, Routing]
tags: [longest prefix match, langste prefix, meest specifieke route, forwarding, routebeslissing, most specific route, lookup, 0.0.0.0/0, cidr, route selectie, prefix lengte]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-administrative-distance-metric, cisco-routingtabel-show-ip-route-lezen, cisco-statische-routes-default-route, subnetting-cidr, cisco-route-summarization]
rights: Geen verhoogde rechten nodig voor de uitleg
status: general
errorcodes: []
source: RFC 1812 Requirements for IP Version 4 Routers | https://www.rfc-editor.org/rfc/rfc1812 | official | niet live gecontroleerd (2026-12)
---

## Regel

Bij het doorsturen van een pakket kijkt de router naar het bestemmingsadres en kiest de route met de **langste prefixlengte** die het adres bevat. Dit gaat vóór administrative distance en metric.

## Rekenvoorbeeld

Stel de routingtabel bevat deze routes:

| Route | Bereik (eerste t/m laatste adres) |
|---|---|
| 192.168.30.0/24 | 192.168.30.0 - 192.168.30.255 |
| 192.168.30.64/26 | 192.168.30.64 - 192.168.30.127 |
| 192.168.30.80/29 | 192.168.30.80 - 192.168.30.87 |
| 0.0.0.0/0 | alle adressen |

Controle van de bereiken: `/26` heeft 64 adressen (blokgrootte 64), dus `192.168.30.64` loopt tot en met `192.168.30.127`. `/29` heeft 8 adressen, dus `192.168.30.80` loopt tot en met `192.168.30.87`.

Wat gebeurt er met drie bestemmingen:

| Bestemming | Matchende routes | Gekozen route |
|---|---|---|
| 192.168.30.85 | /24, /26, /29, /0 | /29 (langste) |
| 192.168.30.100 | /24, /26, /0 | /26 |
| 192.168.30.200 | /24, /0 | /24 |
| 172.16.5.5 | alleen /0 | 0.0.0.0/0 |

Let op: `192.168.30.100` valt niet in `/29` (80-87) maar wel in `/26` (64-127).

## Controle op de router

```cisco safe
show ip route 192.168.30.85
show ip route 192.168.30.100
```

Het commando met een los adres toont de route die het pakket gebruikt, inclusief de prefix (`Routing entry for ...`).

## Gevolgen in de praktijk

- Een specifiekere route (bijvoorbeeld een /32 hostroute) overschrijft een brede route, ook als die brede route een betere AD heeft.
- Een default route `0.0.0.0/0` is de minst specifieke route en wordt alleen gebruikt als er niets anders past.
- Bij route summarization verdwijnt specifiekere informatie; een verkeerde summary kan verkeer naar de verkeerde kant sturen.

## Veelvoorkomende fouten

- Een statische `/24` toevoegen en niet merken dat een bestaande `/25` van OSPF voor een deel van het bereik blijft winnen.
- Denken dat AD de langste prefix kan overrulen: dat kan het niet.

## Controle achteraf

Test met `traceroute` naar een adres in het overlappende bereik om te zien welk pad daadwerkelijk gebruikt wordt.
---
id: cisco-statische-routes-default-route
title: Statische routes en default route op Cisco IOS
category: cisco
subcategory: Routing
description: Statische IPv4-routes en een default route instellen met next hop of uitgaande interface, plus controle, verwijderen en veelgemaakte fouten.
kind: procedure
platform: Cisco IOS / IOS XE (router)
version: Syntaxis van ip route is stabiel; extra opties verschillen per versie
difficulty: beginner
tech: [Cisco IOS, IPv4, Static routing]
tags: [ip route, static route, statische route, default route, 0.0.0.0 0.0.0.0, gateway of last resort, next hop, uitgaande interface, exit interface, null0, ip routing, handmatige route, stub netwerk, internet route]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-routingtabel-show-ip-route-lezen, cisco-floating-static-route, cisco-longest-prefix-match, cisco-routing-diagnosepad, cisco-routing-lab-topologie, cisco-ospfv2-single-area-config]
rights: Privileged EXEC (enable) en global configuration
status: practice
errorcodes: []
source: Cisco IOS IP Routing configuratiehandleidingen (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per IOS-versie controleren
---

## Doel

Een statische route vertelt de router handmatig hoe een prefix bereikt wordt. Handig voor kleine netwerken, stub-netwerken en een default route naar een provider. Nadeel: de route past zich niet automatisch aan bij uitval.

## Syntaxis

```text
ip route <prefix> <subnetmask> <next-hop-adres | uitgaande-interface> [administrative-distance]
```

## Procedure (labtopologie)

R1 moet `192.168.20.0/24` (LAN B) en `192.168.30.0/24` (LAN C) bereiken via R2 (`10.0.12.2`). R3 moet terug naar LAN A en LAN B via R2 (`10.0.23.1`). Zonder terugroutes komt een ping aan maar het antwoord niet terug.

R1:

```cisco change admin
configure terminal
ip route 192.168.20.0 255.255.255.0 10.0.12.2
ip route 192.168.30.0 255.255.255.0 10.0.12.2
ip route 10.0.23.0 255.255.255.252 10.0.12.2
end
copy running-config startup-config
```

R3 heeft één route nodig naar alles aan de andere kant: een default route.

```cisco change admin
configure terminal
ip route 0.0.0.0 0.0.0.0 10.0.23.1
end
copy running-config startup-config
```

Op R2 zijn LAN B en beide `/30`-netwerken verbonden. R2 heeft nog routes nodig naar LAN A en LAN C:

```cisco change admin
configure terminal
ip route 192.168.10.0 255.255.255.0 10.0.12.1
ip route 192.168.30.0 255.255.255.0 10.0.23.2
end
copy running-config startup-config
```

## Verwachte uitvoer

Op R3 na de default route (voorbeeld):

```text output
Gateway of last resort is 10.0.23.1 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 10.0.23.1
```

Op R1 een statische route:

```text output
S     192.168.20.0/24 [1/0] via 10.0.12.2
```

## Next hop of uitgaande interface

- **Next hop** (`ip route ... 10.0.12.2`): router zoekt het next-hopadres recursief op. Aanbevolen op Ethernet.
- **Alleen interface** (`ip route ... GigabitEthernet0/1`): op Ethernet moet de router dan ARP doen voor elk bestemmingsadres. Dat werkt maar is niet aanbevolen op multi-access netwerken.
- **Beide** (`ip route ... GigabitEthernet0/1 10.0.12.2`): volledig gespecificeerd, geen recursieve opzoeking.

```cisco change admin
configure terminal
ip route 192.168.20.0 255.255.255.0 GigabitEthernet0/1 10.0.12.2
end
```

## Statische route verwijderen

```cisco danger admin
configure terminal
no ip route 192.168.20.0 255.255.255.0 10.0.12.2
end
```

> [!WAARSCHUWING] Het verwijderen van een route kan een verbinding direct verbreken, ook je eigen beheersessie als die over die route loopt. Doe dit niet op afstand zonder een back-uppad.

## Controle

```cisco safe
show ip route static
show running-config | include ip route
ping 192.168.30.1
```

## Veelvoorkomende fouten

- Next hop is niet bereikbaar (bijvoorbeeld interface down): de route verdwijnt dan uit de tabel.
- Terugroute vergeten op de andere router: ping komt aan, antwoord niet.
- Verkeerd subnetmasker in `ip route` (bijvoorbeeld `255.255.255.0` waar `/30` moet): er wordt een ander bereik gerouteerd.
- Netwerkadres niet op de grens van het masker: IOS accepteert dat meestal niet of corrigeert het (controleer met `show ip route`).
- Default route op beide kanten naar elkaar: pakketten voor onbekende bestemmingen blijven heen en weer gaan tot de TTL op is (routing loop).

## Controle achteraf

Ping van LAN A naar LAN C en terug, en `traceroute` om het pad te controleren (zie [cisco-extended-ping-traceroute]).
---
id: cisco-floating-static-route
title: Floating static route als back-uproute
category: cisco
subcategory: Routing
description: Een statische route met hogere administrative distance instellen die pas actief wordt als de primaire route verdwijnt, en wat de beperkingen zijn.
kind: procedure
platform: Cisco IOS / IOS XE (router)
version: Syntaxis stabiel; combinatie met IP SLA/track per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, Static routing, Administrative distance]
tags: [floating static route, backup route, back-uproute, drijvende statische route, administrative distance, failover, redundantie, ip route 250, dual wan, ip sla, track, primaire route, secundaire route]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-statische-routes-default-route, cisco-administrative-distance-metric, cisco-ip-sla-track-concept, cisco-routing-diagnosepad, cisco-routingprotocollen-vergelijking]
rights: Privileged EXEC (enable) en global configuration
status: practice
errorcodes: []
source: Cisco IOS IP Routing configuratiehandleidingen (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per IOS-versie controleren
---

## Doel

Een floating static route is een statische route met een hogere administrative distance (AD) dan de primaire route. Hij blijft verborgen zolang de primaire route in de tabel staat en komt pas tevoorschijn als die verdwijnt.

## Voorbeeld

Een router heeft twee uplinks: een primaire naar ISP-A (`203.0.113.1` via `Gi0/1`) en een back-up naar ISP-B (`198.51.100.1` via `Gi0/2`).

- Primair: default route met standaard AD 1.
- Back-up: default route met AD 250.

```cisco change admin
configure terminal
ip route 0.0.0.0 0.0.0.0 203.0.113.1
ip route 0.0.0.0 0.0.0.0 198.51.100.1 250
end
copy running-config startup-config
```

In normale toestand staat alleen de primaire route in de tabel:

```text output
Gateway of last resort is 203.0.113.1 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 203.0.113.1
```

Als `Gi0/1` down gaat, verdwijnt de route (de next hop is niet meer bereikbaar) en verschijnt:

```text output
S*    0.0.0.0/0 [250/0] via 198.51.100.1
```

## Kies de AD bewust

Kies een AD hoger dan van de dynamische protocollen waar de back-up mee concurreert. Wil je dat de back-up ook onder OSPF (110) en RIP (120) valt, kies dan een waarde zoals 130 of hoger. Om te vermijden dat de back-up een EIGRP-route (90) overschaduwt, moet de AD hoger zijn dan 90. De maximale waarde is 254.

## Beperking

De primaire route verdwijnt alleen als de **interface** down gaat of de next hop uit de tabel verdwijnt. Valt de ISP-router verderop uit terwijl de link `up/up` blijft, dan blijft de primaire route staan en schakelt niets om. Voor die situatie gebruik je tracking met IP SLA (zie [cisco-ip-sla-track-concept]).

## Controle

```cisco safe
show ip route 0.0.0.0
show ip route static
show running-config | include ip route
```

## Veelvoorkomende fouten

- AD gelijk of lager dan de primaire route: de back-up wordt een tweede actieve route (load balancing) of overschaduwt de primaire.
- Back-up testen door de kabel te trekken, terwijl het echte probleem een storing verderop is: de failover werkt dan niet en dat zie je pas in productie.
- Terugkeerverkeer: de andere kant (ISP, NAT) moet ook meeschakelen; NAT-configuratie op de back-upinterface vergeten.

## Controle achteraf

Simuleer de storing in een onderhoudsvenster met `shutdown` op de primaire interface, controleer `show ip route`, test en zet de interface terug met `no shutdown`.

```cisco change admin
configure terminal
interface GigabitEthernet0/1
 shutdown
end
```

> [!LET OP] Dit onderbreekt het primaire pad. Test alleen als dat toegestaan is, en herstel daarna met `no shutdown`.
---
id: cisco-router-subinterfaces-inter-vlan
title: Inter-VLAN routing met router-on-a-stick (subinterfaces)
category: cisco
subcategory: Routing
description: Routing tussen VLAN's met een router, één trunk en subinterfaces met 802.1Q-encapsulation, inclusief native VLAN, verwachte uitvoer en veelgemaakte fouten.
kind: procedure
platform: Cisco IOS / IOS XE (router) met een switch-trunk
version: Syntaxis encapsulation dot1q stabiel; native VLAN op subinterface per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, VLAN, 802.1Q, Routing]
tags: [router-on-a-stick, subinterface, subinterfaces, inter-vlan routing, encapsulation dot1q, trunk, native vlan, 802.1q, gi0/0.10, gateway per vlan, vlan routing, layer 3, intervlan]
wp: [B1-K2-W1, B1-K2-W2]
related: [vlan-trunking-cisco-ios, vlan-subnetplan-vlsm, cisco-layer3-switch-ip-routing-svi, cisco-routingtabel-show-ip-route-lezen, cisco-routing-diagnosepad]
rights: Privileged EXEC (enable) en global configuration op router en switch
status: practice
errorcodes: []
source: Cisco IOS configuratiehandleidingen (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per IOS-versie controleren
source: IEEE 802.1Q (VLAN-tagging) | https://www.ieee802.org/1/ | general | algemene verwijzing naar de IEEE 802.1-werkgroep
---

## Doel

VLAN's zijn aparte layer-2-domeinen. Verkeer tussen VLAN's moet door een layer-3-apparaat. Bij router-on-a-stick gebruikt een router één fysieke interface als trunk en maakt per VLAN een subinterface met het gateway-adres van dat VLAN.

## Voorbeeld

VLAN 10 (CLIENTS, `192.168.10.0/24`), VLAN 20 (SERVERS, `192.168.20.0/24`) en VLAN 99 als native. De router-interface `Gi0/0` zit op een switchpoort `Gi0/24` die als trunk is ingesteld.

Router:

```cisco change admin
configure terminal
interface GigabitEthernet0/0
 no shutdown
interface GigabitEthernet0/0.10
 description Gateway VLAN 10 CLIENTS
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
interface GigabitEthernet0/0.20
 description Gateway VLAN 20 SERVERS
 encapsulation dot1Q 20
 ip address 192.168.20.1 255.255.255.0
end
copy running-config startup-config
```

- De fysieke interface krijgt zelf geen IP-adres en moet **up** zijn (`no shutdown`).
- Het nummer achter de punt is vrij te kiezen; het is gebruikelijk dat het gelijk is aan het VLAN-ID.
- `encapsulation dot1Q <vlan>` koppelt de subinterface aan dat VLAN-ID. De volgorde is: eerst `encapsulation`, dan `ip address`.

Switch (trunk naar de router):

```cisco change admin
configure terminal
interface GigabitEthernet0/24
 switchport mode trunk
 switchport trunk allowed vlan 10,20
end
```

> [!VERIFIEER] Op sommige Catalyst-platformen is eerst `switchport trunk encapsulation dot1q` nodig. Raadpleeg het platform.

## Native VLAN

Ongetagd verkeer op de trunk hoort bij het native VLAN. Wil je dat de router dat verwerkt, gebruik dan `encapsulation dot1Q 99 native` op de bijbehorende subinterface (of het IP-adres op de fysieke interface). Beide kanten van de trunk moeten hetzelfde native VLAN gebruiken. Heeft je trunk geen ongetagd verkeer nodig, dan hoef je dit niet in te stellen.

## Controle

```cisco safe
show ip interface brief
show ip route connected
show interfaces GigabitEthernet0/0.10
```

Verwachte uitvoer (voorbeeld):

```text output
Interface                  IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0         unassigned      YES unset  up                    up
GigabitEthernet0/0.10      192.168.10.1    YES manual up                    up
GigabitEthernet0/0.20      192.168.20.1    YES manual up                    up
```

Clients krijgen de subinterface van hun VLAN als default gateway. Controleer met een ping van een client in VLAN 10 naar een host in VLAN 20.

## Veelvoorkomende fouten

- Fysieke interface staat `shutdown`: alle subinterfaces zijn down.
- VLAN-ID in `encapsulation dot1Q` komt niet overeen met het VLAN op de switch.
- Trunk staat niet op de switch of VLAN is niet toegestaan (`allowed vlan`).
- Client heeft verkeerde default gateway of subnetmasker.
- De trunk is een knelpunt: al het inter-VLAN verkeer deelt één link. Voor veel verkeer is een layer-3 switch beter.

## Controle achteraf

Controleer op de switch met `show interfaces trunk` en `show vlan brief` en test van client naar client over VLAN's heen.
---
id: cisco-layer3-switch-ip-routing-svi
title: Layer 3-switch - ip routing en SVI's voor inter-VLAN routing
category: cisco
subcategory: Routing
description: Routing tussen VLAN's op een layer 3-switch met ip routing en interface vlan (SVI), plus een gerouteerde poort en een default route.
kind: procedure
platform: Cisco IOS / IOS XE (layer 3 Catalyst-switch); niet elke switch ondersteunt routing
version: Afhankelijk van platform en licentie; controleer of ip routing wordt ondersteund
difficulty: gemiddeld
tech: [Cisco IOS, SVI, VLAN, Routing]
tags: [layer 3 switch, l3 switch, svi, interface vlan, ip routing, no switchport, routed port, gerouteerde poort, inter-vlan routing, multilayer switch, vlan gateway, default gateway switch]
wp: [B1-K2-W1]
related: [cisco-router-subinterfaces-inter-vlan, vlan-trunking-cisco-ios, cisco-ios-switch-basis, cisco-statische-routes-default-route, vlan-subnetplan-vlsm]
rights: Privileged EXEC (enable) en global configuration
status: practice
errorcodes: []
source: Cisco IOS configuratiehandleidingen (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; ondersteuning per platform controleren
---

## Doel

Een layer 3-switch kan zelf tussen VLAN's routeren zonder externe router. Per VLAN maak je een SVI (Switch Virtual Interface, `interface vlan <id>`) met het gateway-adres.

## Procedure

Voorbeeld met VLAN 10 (`192.168.10.0/24`) en VLAN 20 (`192.168.20.0/24`):

```cisco change admin
configure terminal
ip routing
vlan 10
 name CLIENTS
vlan 20
 name SERVERS
interface vlan 10
 ip address 192.168.10.1 255.255.255.0
 no shutdown
interface vlan 20
 ip address 192.168.20.1 255.255.255.0
 no shutdown
end
copy running-config startup-config
```

- Zonder `ip routing` routeert de switch niet, ook al heeft hij IP-adressen.
- Een SVI komt pas `up/up` als het VLAN bestaat en minstens één actieve poort in dat VLAN heeft (of een trunk met dat VLAN actief is).

## Gerouteerde poort en default route

Een poort naar een router of firewall kun je als gerouteerde poort instellen:

```cisco change admin
configure terminal
interface GigabitEthernet1/0/48
 no switchport
 ip address 10.0.0.2 255.255.255.252
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 10.0.0.1
end
```

## Controle

```cisco safe
show ip route
show ip interface brief
show vlan brief
```

## Veelvoorkomende fouten

- `ip routing` ontbreekt.
- SVI blijft down: VLAN bestaat niet of er is geen actieve poort in dat VLAN.
- Clients hebben als gateway het SVI-adres niet ingesteld.
- Platform ondersteunt geen routing (access-switch met alleen layer 2): dan werkt `ip routing` niet.

## Controle achteraf

Ping van een client in VLAN 10 naar de gateway van VLAN 20 en naar een host in VLAN 20; `show ip route` toont de verbonden VLAN-netwerken.
---
id: cisco-ospf-router-id-instellen
title: OSPF router-id instellen en controleren
category: cisco
subcategory: Routing
description: Hoe IOS het OSPF router-id kiest, hoe je het handmatig instelt met router-id of een loopback, en waarom een wijziging pas na clear ip ospf process werkt.
kind: procedure
platform: Cisco IOS / IOS XE (router en layer 3-switch)
version: Gedrag algemeen; meldingstekst kan per versie verschillen
difficulty: gemiddeld
tech: [Cisco IOS, OSPFv2, Routing]
tags: [ospf, router-id, rid, loopback, router id, duplicate router id, clear ip ospf process, show ip ospf, 1.1.1.1, ospf identificatie, dubbel router-id]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-ospfv2-single-area-config, cisco-ospf-neighbor-states-uitleg, cisco-ospf-neighbor-troubleshooting, cisco-clear-commandos-routing-gevolgen, cisco-routing-lab-topologie]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS IP Routing OSPF Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per versie controleren
source: RFC 2328 OSPF Version 2 | https://www.rfc-editor.org/rfc/rfc2328 | official | niet live gecontroleerd (2026-12)
---

## Doel

Elke OSPF-router heeft een router-id: een 32-bits getal in de vorm van een IPv4-adres (bijvoorbeeld `1.1.1.1`). Buren herkennen elkaar daaraan en het wordt gebruikt bij de DR-verkiezing en in de database. Twee routers met hetzelfde router-id veroorzaken vreemde problemen.

## Hoe IOS het router-id kiest

IOS kiest bij het starten van het OSPF-proces in deze volgorde:

1. Het handmatig ingestelde `router-id`.
2. Het hoogste IP-adres van een loopback-interface die up is.
3. Het hoogste IP-adres van een andere actieve interface.

Het gekozen id blijft staan totdat het proces opnieuw start, ook als de interface later verdwijnt of een adres verandert.

## Handmatig instellen

```cisco change admin
configure terminal
router ospf 1
 router-id 1.1.1.1
end
```

Staat het proces al in een adjacency, dan meldt IOS dat een herstart nodig is. Dat doe je met `clear ip ospf process`. Dit verbreekt alle OSPF-buren tijdelijk, dus doe het buiten kantoortijd.

```cisco danger admin
clear ip ospf process
```

> [!WAARSCHUWING] `clear ip ospf process` reset alle adjacencies van dat proces. Verkeer via OSPF-routes valt tijdelijk uit. Het commando vraagt om bevestiging.

## Controle

```cisco safe
show ip ospf
show ip protocols
```

Verwachte uitvoer (voorbeeld, ingekort):

```text output
 Routing Process "ospf 1" with ID 1.1.1.1
```

Het router-id staat bovenaan in `show ip ospf` en in `show ip protocols`.

## Veelvoorkomende fouten

- Router-id wordt niet gebruikt na wijziging: `clear ip ospf process` is niet uitgevoerd.
- Dubbele router-id's (kopie van een configuratie naar een tweede router): de adjacency blijft hangen of flapt. Geef elke router een uniek id.
- Router-id staat op een interface-adres dat later verandert: gebruik liever een handmatig `router-id`.
- Alle interfaces down bij het starten van het proces en geen router-id: OSPF meldt dat er geen router-id gevonden kan worden. Zet een `router-id` of een loopback.

## Controle achteraf

`show ip ospf neighbor` op de buur toont jouw router-id in de kolom Neighbor ID. Dat moet overeenkomen met wat je instelde.

## Tip voor labs

Gebruik router-id `1.1.1.1`, `2.2.2.2`, `3.3.3.3` volgens [cisco-routing-lab-topologie]. Het id hoeft niet in de routingtabel te staan.
---
id: cisco-ospf-network-statement-wildcard
title: OSPF network-opdracht en wildcardmasker - welke interfaces doen mee
category: cisco
subcategory: Routing
description: Hoe de OSPF network-opdracht met wildcardmasker bepaalt welke interfaces meedoen, het verschil met ip ospf area op de interface, en de fouten die ontstaan bij een verkeerd masker.
kind: concept
platform: Cisco IOS / IOS XE
version: ip ospf <proces> area <area> op interfaceniveau bestaat in moderne IOS-versies
difficulty: gemiddeld
tech: [Cisco IOS, OSPFv2, Routing]
tags: [ospf, network statement, wildcard, wildcardmasker, area 0, ip ospf area, interface, network 10.0.12.0 0.0.0.3, welke interface, ospf activeren, adverteren]
wp: [B1-K2-W1]
related: [cisco-ospfv2-single-area-config, cisco-wildcardmasker-berekenen-routing, cisco-ospf-passive-interface, cisco-show-ip-ospf-interface-lezen, cisco-routing-lab-topologie]
rights: Global configuration
status: practice
errorcodes: []
source: Cisco IOS IP Routing OSPF Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Wat de opdracht doet

```cisco change admin
configure terminal
router ospf 1
 network 10.0.12.0 0.0.0.3 area 0
 network 192.168.10.0 0.0.0.255 area 0
end
```

De opdracht `network <adres> <wildcard> area <n>` is geen aankondiging van een netwerk. Hij zegt: elke interface waarvan het IP-adres binnen dit adres-met-wildcard valt, doet mee aan OSPF in die area. Voor die interface:

- stuurt de router hello-pakketten en vormt adjacencies;
- adverteert de router het subnet van die interface.

## Voorbeeld in het lab

R1 heeft `Gi0/0 = 192.168.10.1/24` en `Gi0/1 = 10.0.12.1/30`.

| Opdracht | Matcht | Reden |
|---|---|---|
| `network 10.0.12.0 0.0.0.3 area 0` | Gi0/1 | 10.0.12.1 valt in 10.0.12.0 t/m 10.0.12.3 |
| `network 192.168.10.0 0.0.0.255 area 0` | Gi0/0 | 192.168.10.1 valt in 192.168.10.0 t/m 192.168.10.255 |
| `network 10.0.0.0 0.255.255.255 area 0` | Gi0/1 | 10.0.12.1 valt in 10.0.0.0 t/m 10.255.255.255 |
| `network 0.0.0.0 255.255.255.255 area 0` | alle interfaces | elk adres matcht |
| `network 10.0.12.1 0.0.0.0 area 0` | Gi0/1 | exact dit adres |

## Alternatief per interface

```cisco change admin
configure terminal
interface GigabitEthernet0/1
 ip ospf 1 area 0
end
```

Dit is duidelijker bij veel interfaces en voorkomt een te ruim wildcardmasker. De opdracht werkt los van `network`. Beide methoden kunnen naast elkaar bestaan; de interfacemethode wint bij overlap.

## Controle

```cisco safe
show ip ospf interface brief
show ip protocols
```

Verwachte uitvoer (voorbeeld, ingekort):

```text output
Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C
Gi0/1        1     0               10.0.12.1/30       1     P2P   1/1
Gi0/0        1     0               192.168.10.1/24    1     DR    0/0
```

## Veelvoorkomende fouten

- Een subnetmasker (255.255.255.252) in plaats van een wildcardmasker (0.0.0.3). Dat geeft een heel andere match. Reken het wildcard altijd na, zie [cisco-wildcardmasker-berekenen-routing].
- Te ruim masker (`0.0.0.0 255.255.255.255`): ook een interface naar een klantnetwerk of internet doet dan mee. Combineer dan met `passive-interface`.
- Interface ontbreekt in `show ip ospf interface brief`: de network-opdracht matcht het IP-adres niet, of de interface heeft geen adres.
- Verschillende area op beide kanten van een link: geen adjacency.

## Controle achteraf

Na elke wijziging: `show ip ospf interface brief` en controleer dat elke bedoelde interface in de goede area staat met het verwachte aantal buren.
---
id: cisco-ospf-passive-interface
title: passive-interface bij OSPF, EIGRP en RIP
category: cisco
subcategory: Routing
description: Waarom je routing op LAN-interfaces passief zet, wat het per protocol doet en hoe je met passive-interface default werkt.
kind: procedure
platform: Cisco IOS / IOS XE
version: Gedrag per protocol verschilt; zie tabel
difficulty: beginner
tech: [Cisco IOS, OSPF, EIGRP, RIP]
tags: [passive-interface, passive interface default, no passive-interface, hello, lan interface, adjacency voorkomen, routing updates onderdrukken, beveiliging, ospf, eigrp, rip]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-ospfv2-single-area-config, cisco-ospf-network-statement-wildcard, cisco-ripv2-basis, cisco-show-ip-protocols-lezen, cisco-eigrp-configuratie-troubleshooting]
rights: Global configuration
status: practice
errorcodes: []
source: Cisco IOS IP Routing Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Doel

Aan een LAN-interface met alleen clients heb je geen routing-buren nodig. Als de interface toch hello's of updates verstuurt, kan een aangesloten apparaat een buur worden. Met `passive-interface` voorkom je dat, terwijl het subnet wel geadverteerd blijft.

## Gedrag per protocol

| Protocol | Verstuurt | Ontvangt | Subnet blijft geadverteerd |
|---|---|---|---|
| OSPF | geen hello's, geen adjacency | negeert hello's | ja (als de interface matcht) |
| EIGRP | geen hello's, geen adjacency | geen buren | ja (als de interface matcht) |
| RIP | geen updates | verwerkt wel updates | ja |

## Configuratie

```cisco change admin
configure terminal
router ospf 1
 passive-interface GigabitEthernet0/0
end
```

Veiliger bij veel interfaces: alles passief en alleen de uplinks actief.

```cisco change admin
configure terminal
router ospf 1
 passive-interface default
 no passive-interface GigabitEthernet0/1
end
```

Met `passive-interface default` is een nieuwe interface automatisch passief. Dat voorkomt per ongeluk een buur, maar je vergeet dan makkelijk `no passive-interface` voor een nieuwe uplink.

## Controle

```cisco safe
show ip protocols
show ip ospf interface GigabitEthernet0/0
```

Verwachte uitvoer (voorbeeld, ingekort):

```text output
  Passive Interface(s):
    GigabitEthernet0/0
```

## Veelvoorkomende fouten

- Een uplink is per ongeluk passief: er komt geen buur (`show ip ospf neighbor` is leeg). Haal de passieve instelling weg met `no passive-interface`.
- LAN-interface niet passief: een laptop met routingsoftware kan routes injecteren.
- Verwachten dat passief ook het subnet verbergt: het subnet blijft geadverteerd.

## Controle achteraf

Het LAN-subnet staat nog in de routingtabel van de buren (`show ip route` op de andere router), maar er zijn geen buren op die interface.
---
id: cisco-ospf-neighbor-states-uitleg
title: OSPF-buurstatussen uitgelegd (Down, Init, 2-Way, ExStart, Exchange, Loading, Full)
category: cisco
subcategory: Routing
description: De statussen van een OSPF-adjacency in volgorde, wat er in elke fase gebeurt en wat het betekent als een buur in een bepaalde status blijft hangen.
kind: concept
platform: Cisco IOS / IOS XE
version: Algemeen OSPFv2-gedrag (RFC 2328)
difficulty: gemiddeld
tech: [Cisco IOS, OSPFv2, Routing]
tags: [ospf, neighbor states, buurstatus, down, init, 2-way, exstart, exchange, loading, full, adjacency, hello, dbd, lsr, lsu, lsack, database description]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-show-ip-ospf-neighbor-lezen, cisco-ospf-neighbor-troubleshooting, cisco-ospf-dr-bdr-verkiezing, cisco-ospf-database-lsa-lezen, cisco-ospfv2-single-area-config]
rights: Geen (uitleg)
status: general
errorcodes: []
source: RFC 2328 OSPF Version 2 | https://www.rfc-editor.org/rfc/rfc2328 | official | niet live gecontroleerd (2026-12)
---

## Overzicht

Een OSPF-adjacency ontstaat in stappen. Elke stap heeft een eigen status.

| Status | Wat er gebeurt |
|---|---|
| Down | Er is nog niets ontvangen van deze buur. |
| Init | Er is een hello van de buur ontvangen, maar de buur noemt jouw router-id nog niet in zijn hello. |
| 2-Way | Beide kanten zien elkaars router-id in de hello. Bidirectionele communicatie is bevestigd. Op broadcast-netwerken is dit de eindstatus tussen twee routers die geen DR of BDR zijn. |
| ExStart | De routers bepalen wie master en slave is en starten de uitwisseling van database description-pakketten. |
| Exchange | De routers sturen database description (DBD)-pakketten met een samenvatting van hun database. |
| Loading | De routers vragen ontbrekende LSA's op (link state request) en ontvangen die (link state update). |
| Full | De databases zijn gelijk. De buur is volledig adjacent. |

## Wat is normaal

- Op een point-to-point link bereiken buren `Full`.
- Op een broadcast-netwerk (Ethernet) worden alleen de DR en BDR volledig adjacent met alle andere routers. Twee DROther-routers blijven op `2-Way`. Dat is normaal, geen fout.
- Een buur die enkele seconden op `Init`, `ExStart` of `Exchange` staat tijdens het opstarten is normaal.

## Wat een stilstaande status betekent

| Blijft hangen op | Meestal | Zie |
|---|---|---|
| Down / geen buur zichtbaar | Hello's komen niet aan of parameters komen niet overeen (area, timers, authenticatie, subnet, passive) | [cisco-ospf-neighbor-troubleshooting] |
| Init | Eenrichtingsverkeer: de buur ziet jou niet (filter, ACL, andere configuratie aan de andere kant) | [cisco-ospf-neighbor-troubleshooting] |
| 2-Way | Normaal bij DROther-DROther; anders DR-verkiezing of netwerktype controleren | [cisco-ospf-dr-bdr-verkiezing] |
| ExStart / Exchange | Vaak een MTU-verschil tussen de twee interfaces, soms een dubbel router-id | [cisco-ospf-neighbor-troubleshooting] |
| Loading | Beschadigde of ontbrekende LSA's, soms pakketverlies | [cisco-ospf-neighbor-troubleshooting] |

> [!INFO] De statusnamen staan in `show ip ospf neighbor`, bijvoorbeeld `FULL/DR` of `2WAY/DROTHER`.

## Controle

```cisco safe
show ip ospf neighbor
```

## Veelvoorkomende misvattingen

- "2-Way is een fout." Op een point-to-point link verwacht je `Full`. Op Ethernet met meerdere routers is `2WAY/DROTHER` normaal.
- "Init betekent dat de buur kapot is." Het betekent dat jij de buur hoort, maar hij jou nog niet (of niet goed).

## Controle achteraf

Na een wijziging moeten alle verwachte buren binnen een minuut de verwachte status hebben (`FULL`, of `2WAY/DROTHER` waar dat hierboven als normaal is beschreven).
---
id: cisco-show-ip-ospf-neighbor-lezen
title: show ip ospf neighbor lezen
category: cisco
subcategory: Routing
description: De kolommen van show ip ospf neighbor uitgelegd, inclusief voorbeelden voor point-to-point en broadcast-links en wat de dead time vertelt.
kind: reference
platform: Cisco IOS / IOS XE
version: Opmaak kan licht per versie verschillen
difficulty: beginner
tech: [Cisco IOS, OSPFv2]
tags: [show ip ospf neighbor, ospf buren, neighbor id, pri, state, dead time, address, interface, full, 2way, drother, dr, bdr, buurtabel]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-ospf-neighbor-states-uitleg, cisco-ospf-neighbor-troubleshooting, cisco-ospf-hello-dead-timers, cisco-ospf-dr-bdr-verkiezing, cisco-show-commandos-routing-overzicht]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS IP Routing OSPF Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; voorbeelden zijn illustratief
---

## Commando

```cisco safe
show ip ospf neighbor
show ip ospf neighbor detail
show ip ospf neighbor GigabitEthernet0/1
```

## Voorbeeld op een point-to-point link

```text output
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           0   FULL/  -        00:00:36    10.0.12.2       GigabitEthernet0/1
```

## Voorbeeld op een broadcast-segment

```text output
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   FULL/DR         00:00:33    10.0.12.2       GigabitEthernet0/1
3.3.3.3           1   2WAY/DROTHER    00:00:38    10.0.12.3       GigabitEthernet0/1
```

## Kolommen

| Kolom | Betekenis |
|---|---|
| Neighbor ID | Router-id van de buur. Niet per se het adres van de interface. |
| Pri | OSPF-prioriteit van de buur voor de DR-verkiezing. `0` kan geen DR worden. Op point-to-point links wordt vaak `0` getoond. |
| State | Status, gevolgd door de rol van de buur op het segment: `DR`, `BDR`, `DROTHER` of `-` (geen DR-rol). |
| Dead Time | Resterende tijd tot de buur als verloren wordt beschouwd. Telt af en wordt bij elke hello teruggezet. |
| Address | IP-adres van de buur op dit segment. |
| Interface | Eigen interface waarop de buur zit. |

## Dead time als diagnose

Bij hello 10 s en dead 40 s ligt de dead time normaal tussen 30 en 40 seconden. Zie je vaak lage waarden dicht bij 0 of een buur die steeds verdwijnt, dan komen hello's onregelmatig aan: kijk naar link-errors, een overbelaste link of een filter.

## Veelvoorkomende fouten

- Lege uitvoer: er zijn geen buren. Ga naar [cisco-ospf-neighbor-troubleshooting].
- Buur staat op `2WAY` terwijl je `FULL` verwacht: kijk of dit een DROther-DROther-paar is.
- Alleen het Neighbor ID controleren en niet het Address: bij twee routers met dubbele id's lijkt het dan goed.

## Controle achteraf

Elke verwachte buur staat erin, in de verwachte status, op de verwachte interface.
---
id: cisco-show-ip-ospf-interface-lezen
title: show ip ospf interface lezen
category: cisco
subcategory: Routing
description: Wat show ip ospf interface en show ip ospf interface brief laten zien - area, netwerktype, cost, state, timers, DR/BDR en buurtelling.
kind: reference
platform: Cisco IOS / IOS XE
version: Opmaak kan licht per versie verschillen
difficulty: gemiddeld
tech: [Cisco IOS, OSPFv2]
tags: [show ip ospf interface, show ip ospf interface brief, ospf cost, network type, hello interval, dead interval, designated router, state, p2p, bdr, drother, waiting, priority]
wp: [B1-K2-W2]
related: [cisco-ospf-hello-dead-timers, cisco-ospf-cost-reference-bandwidth, cisco-ospf-dr-bdr-verkiezing, cisco-ospf-network-type-point-to-point, cisco-ospf-neighbor-troubleshooting]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS IP Routing OSPF Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; voorbeeld is illustratief
---

## Commando

```cisco safe
show ip ospf interface brief
show ip ospf interface GigabitEthernet0/1
```

## Brief-uitvoer (voorbeeld)

```text output
Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C
Gi0/1        1     0               10.0.12.1/30       1     BDR   1/1
Gi0/0        1     0               192.168.10.1/24    1     DR    0/0
```

`Nbrs F/C` toont het aantal buren dat `Full` is (F) gevolgd door het totaal aantal gevonden buren (C).

## Gedetailleerde uitvoer (voorbeeld, ingekort)

```text output
GigabitEthernet0/1 is up, line protocol is up
  Internet Address 10.0.12.1/30, Area 0, Attached via Network Statement
  Process ID 1, Router ID 1.1.1.1, Network Type BROADCAST, Cost: 1
  Transmit Delay is 1 sec, State BDR, Priority 1
  Designated Router (ID) 2.2.2.2, Interface address 10.0.12.2
  Backup Designated Router (ID) 1.1.1.1, Interface address 10.0.12.1
  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5
  Neighbor Count is 1, Adjacent neighbor count is 1
```

## Wat je eruit haalt

| Veld | Gebruik |
|---|---|
| Area | Moet gelijk zijn aan die van de buur. |
| Attached via | Network Statement of Interface Statement: via welke methode OSPF op deze interface staat. |
| Network Type | BROADCAST, POINT_TO_POINT en andere. Moet logisch aansluiten bij de buur. |
| Cost | Bepaalt de voorkeur van het pad, zie [cisco-ospf-cost-reference-bandwidth]. |
| State | DR, BDR, DROTHER, P2P, WAITING of DOWN. |
| Hello / Dead | Moeten gelijk zijn aan de buur, zie [cisco-ospf-hello-dead-timers]. |
| Neighbor Count / Adjacent | Aantal buren / aantal die volledig adjacent zijn. |

## Veelvoorkomende fouten

- Interface staat niet in de lijst: OSPF is niet actief op die interface, controleer de network-opdracht of de interface is down.
- State `WAITING` blijft lang: wacht tot de wait-timer (gelijk aan dead) verloopt; hello's van de buur komen niet aan.
- Passieve interface: de uitvoer geeft dan aan dat de interface passief is en geen hello's verstuurt.

## Controle achteraf

Vergelijk Area, Hello, Dead en Network Type met dezelfde uitvoer op de buur. Alle vier moeten kloppen.
---
id: cisco-ospf-database-lsa-lezen
title: OSPF-database en LSA-typen lezen (show ip ospf database)
category: cisco
subcategory: Routing
description: Wat de OSPF link-state database bevat, de belangrijkste LSA-typen 1, 2, 3, 4, 5 en 7 en hoe de routecodes O, O IA, O E1/E2 en O N1/N2 daarmee samenhangen.
kind: reference
platform: Cisco IOS / IOS XE
version: Algemeen OSPFv2; uitvoer kan licht per versie verschillen
difficulty: gevorderd
tech: [Cisco IOS, OSPFv2]
tags: [show ip ospf database, lsdb, lsa, lsa type 1, router lsa, network lsa, summary lsa, asbr summary, external lsa, nssa, o ia, o e2, inter-area, link state database, link-state id, adv router, age, seq]
wp: [B1-K2-W2, P2-K1-W1]
related: [cisco-ospf-neighbor-states-uitleg, cisco-ospf-multiarea-areas, cisco-redistribute-concept, cisco-routingtabel-show-ip-route-lezen, cisco-ospfv2-single-area-config]
rights: Privileged EXEC
status: practice
errorcodes: []
source: RFC 2328 OSPF Version 2 | https://www.rfc-editor.org/rfc/rfc2328 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS IP Routing OSPF Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Doel

Elke router in een OSPF-area houdt een link-state database (LSDB) bij. Alle routers in dezelfde area hebben (na convergentie) dezelfde database en rekenen er met het SPF-algoritme hun eigen routes uit.

## Commando

```cisco safe
show ip ospf database
show ip ospf database router
show ip ospf database summary
show ip ospf database external
```

## LSA-typen

| Type | Naam | Wie maakt het | Bereik |
|---|---|---|---|
| 1 | Router LSA | Elke router | Eigen area |
| 2 | Network LSA | De DR van een broadcast-segment | Eigen area |
| 3 | Summary LSA (inter-area) | ABR | Andere areas |
| 4 | ASBR summary LSA | ABR | Andere areas |
| 5 | AS external LSA | ASBR | Hele OSPF-domein (behalve stub-gebieden) |
| 7 | NSSA external LSA | ASBR in een NSSA | Alleen de NSSA; de ABR vertaalt dit naar type 5 |

## Voorbeeld (ingekort, illustratief)

```text output
            OSPF Router with ID (1.1.1.1) (Process ID 1)

                Router Link States (Area 0)

Link ID         ADV Router      Age         Seq#       Checksum Link count
1.1.1.1         1.1.1.1         412         0x80000004 0x00A1B2 3
2.2.2.2         2.2.2.2         398         0x80000006 0x00C3D4 4
3.3.3.3         3.3.3.3         401         0x80000003 0x00E5F6 3
```

| Kolom | Betekenis |
|---|---|
| Link ID | Identificatie van het LSA; bij type 1 het router-id van de maker. |
| ADV Router | Router die het LSA heeft aangemaakt. |
| Age | Leeftijd in seconden. Een LSA wordt standaard na 30 minuten ververst. |
| Seq# | Volgnummer. Een hoger nummer is nieuwer. Een LSA dat snel oploopt wijst op een instabiele link. |

## Verband met de routecodes

| Code in show ip route | Komt uit |
|---|---|
| `O` | Intra-area route (LSA type 1 en 2) |
| `O IA` | Inter-area route (LSA type 3) |
| `O E1` / `O E2` | Externe route (LSA type 5), metric type 1 of 2 |
| `O N1` / `O N2` | Externe route uit een NSSA (LSA type 7) |

Een externe route van het type E2 behoudt de beginmetric en telt de interne kosten niet mee. Bij E1 worden de interne kosten opgeteld.

## Veelvoorkomende fouten

- Aannemen dat alle routers hetzelfde zien in een multi-area netwerk: alleen binnen één area zijn databases gelijk.
- Een LSA met sterk wisselend Seq# en lage Age niet opmerken: dit is een flappende link of buur.
- `show ip ospf database` leest veel uitvoer in een groot netwerk; filter met een van de subopdrachten.

## Controle achteraf

Vergelijk `show ip ospf database` op twee routers in dezelfde area: de lijst van Router Link States moet gelijk zijn.
---
id: cisco-ospf-hello-dead-timers
title: OSPF hello- en dead-interval instellen en afstemmen
category: cisco
subcategory: Routing
description: De standaardwaarden van de OSPF hello- en dead-timers per netwerktype, hoe je ze aanpast met ip ospf hello-interval en dead-interval, en waarom ze aan beide kanten gelijk moeten zijn.
kind: procedure
platform: Cisco IOS / IOS XE
version: Standaardwaarden algemeen; per netwerktype
difficulty: gemiddeld
tech: [Cisco IOS, OSPFv2]
tags: [ospf, hello interval, dead interval, ip ospf hello-interval, ip ospf dead-interval, timers, buur verdwijnt, mismatch, 10 40, 30 120, convergentie, snelle detectie]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-show-ip-ospf-interface-lezen, cisco-ospf-neighbor-troubleshooting, cisco-show-ip-ospf-neighbor-lezen, cisco-ospfv2-single-area-config]
rights: Privileged EXEC en interface configuration
status: practice
errorcodes: []
source: Cisco IOS IP Routing OSPF Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
source: RFC 2328 OSPF Version 2 | https://www.rfc-editor.org/rfc/rfc2328 | official | niet live gecontroleerd (2026-12)
---

## Wat de timers doen

- **Hello-interval**: hoe vaak de router een hello verstuurt.
- **Dead-interval**: hoe lang de router wacht zonder hello voordat de buur als verloren geldt.

Standaardwaarden:

| Netwerktype | Hello | Dead |
|---|---|---|
| Broadcast (Ethernet) en point-to-point | 10 s | 40 s |
| NBMA en point-to-multipoint (non-broadcast) | 30 s | 120 s |

De dead-interval is standaard vier keer de hello-interval.

## Regel

Hello- en dead-interval moeten aan beide kanten van de link hetzelfde zijn. Anders worden de hello's genegeerd en komt er geen adjacency. Dit is een van de meest voorkomende oorzaken van een ontbrekende buur.

## Aanpassen

```cisco change admin
configure terminal
interface GigabitEthernet0/1
 ip ospf hello-interval 5
 ip ospf dead-interval 20
end
```

Stel beide waarden expliciet in en doe dat aan beide kanten. De dead-interval kies je op vier keer de hello-interval, zodat de verhouding gelijk blijft aan de standaard.

## Controle

```cisco safe
show ip ospf interface GigabitEthernet0/1
```

Verwachte uitvoer (voorbeeld, ingekort):

```text output
  Timer intervals configured, Hello 5, Dead 20, Wait 20, Retransmit 5
```

## Veelvoorkomende fouten

- Timers maar aan één kant gewijzigd: de buur verdwijnt en komt niet terug.
- Zeer lage waarden op een drukke of onbetrouwbare link: de buur flapt bij kleine verstoringen. Snellere detectie van uitval kan beter met een apart mechanisme, zoals BFD, maar dat valt buiten dit artikel.
- Een andere dead-interval dan vier keer hello zonder duidelijke reden.

## Controle achteraf

`show ip ospf neighbor` toont de buur weer als `FULL`. `show ip ospf interface` op beide routers toont dezelfde Hello- en Dead-waarden.
---
id: cisco-ospf-dr-bdr-verkiezing
title: OSPF DR en BDR - verkiezing, prioriteit en gevolgen
category: cisco
subcategory: Routing
description: Waarom OSPF op Ethernet een Designated Router en Backup Designated Router kiest, hoe de verkiezing verloopt, hoe je de uitkomst beinvloedt met ip ospf priority en waarom de verkiezing niet preemptive is.
kind: concept
platform: Cisco IOS / IOS XE
version: Algemeen OSPFv2-gedrag
difficulty: gemiddeld
tech: [Cisco IOS, OSPFv2]
tags: [ospf, dr, bdr, drother, designated router, backup designated router, ip ospf priority, verkiezing, broadcast, 224.0.0.5, 224.0.0.6, preempt, clear ip ospf process, priority 0]
wp: [B1-K2-W2, P2-K1-W1]
related: [cisco-ospf-neighbor-states-uitleg, cisco-show-ip-ospf-neighbor-lezen, cisco-show-ip-ospf-interface-lezen, cisco-ospf-network-type-point-to-point, cisco-clear-commandos-routing-gevolgen]
rights: Privileged EXEC en interface configuration
status: practice
errorcodes: []
source: RFC 2328 OSPF Version 2 | https://www.rfc-editor.org/rfc/rfc2328 | official | niet live gecontroleerd (2026-12)
---

## Waarom een DR

Op een broadcast-segment (bijvoorbeeld meerdere routers op dezelfde switch) zou elke router met elke andere adjacent worden: dat kost veel verkeer. OSPF kiest daarom een Designated Router (DR) en een Backup Designated Router (BDR). Alle andere routers (DROther) worden alleen adjacent met de DR en de BDR.

Multicastadressen:

- `224.0.0.5` - alle OSPF-routers.
- `224.0.0.6` - alleen DR en BDR.

OSPF gebruikt IP-protocol 89.

## Verkiezing

1. Router met de hoogste OSPF-prioriteit op de interface wint (standaard 1).
2. Bij gelijke prioriteit wint het hoogste router-id.
3. Prioriteit `0` betekent dat de router nooit DR of BDR wordt.

De verkiezing is niet preemptive: een router die later verschijnt met een hogere prioriteit neemt de DR-rol niet over zolang de huidige DR actief is. Een andere uitkomst afdwingen kan met een herstart van het OSPF-proces op de betrokken routers, zie [cisco-clear-commandos-routing-gevolgen].

## Prioriteit instellen

```cisco change admin
configure terminal
interface GigabitEthernet0/1
 ip ospf priority 100
end
```

Op een router die nooit DR mag worden:

```cisco change admin
configure terminal
interface GigabitEthernet0/0
 ip ospf priority 0
end
```

## Controle

```cisco safe
show ip ospf interface GigabitEthernet0/1
show ip ospf neighbor
```

Verwachte uitvoer (voorbeeld, ingekort):

```text output
  Transmit Delay is 1 sec, State DR, Priority 100
  Designated Router (ID) 1.1.1.1, Interface address 10.0.12.1
```

## Veelvoorkomende fouten

- Verwachten dat een hogere prioriteit direct de DR-rol overneemt: dat gebeurt pas bij een nieuwe verkiezing.
- Twee DROther-routers op `2WAY` zien als fout: dat is normaal.
- Op een point-to-point link met `ip ospf network point-to-point` is er geen DR; zie [cisco-ospf-network-type-point-to-point].

## Controle achteraf

Op alle routers van het segment wijst `show ip ospf interface` naar dezelfde DR en BDR.
---
id: cisco-ospf-network-type-point-to-point
title: OSPF network type point-to-point op Ethernet (geen DR-verkiezing)
category: cisco
subcategory: Routing
description: Hoe je met ip ospf network point-to-point op een Ethernet-link tussen twee routers de DR/BDR-verkiezing overslaat en wanneer dat verstandig is.
kind: procedure
platform: Cisco IOS / IOS XE
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, OSPFv2]
tags: [ospf, network type, point-to-point, ip ospf network point-to-point, broadcast, geen dr, snellere convergentie, /30, p2p, router-router link, ethernet link]
wp: [B1-K2-W1]
related: [cisco-ospf-dr-bdr-verkiezing, cisco-show-ip-ospf-interface-lezen, cisco-ospfv2-single-area-config, cisco-routing-lab-topologie]
rights: Interface configuration
status: practice
errorcodes: []
source: Cisco IOS IP Routing OSPF Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Doel

Op Ethernet gebruikt OSPF standaard het netwerktype `BROADCAST`. Tussen twee routers over een eigen `/30`-link is een DR/BDR-verkiezing overbodig. Met het netwerktype `point-to-point` vervalt de verkiezing en wordt de buur direct `Full`.

## Configuratie

Doe dit aan beide kanten van de link.

```cisco change admin
configure terminal
interface GigabitEthernet0/1
 ip ospf network point-to-point
end
```

## Controle

```cisco safe
show ip ospf interface GigabitEthernet0/1
show ip ospf neighbor
```

Verwachte uitvoer (voorbeeld, ingekort):

```text output
  Process ID 1, Router ID 1.1.1.1, Network Type POINT_TO_POINT, Cost: 1
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           0   FULL/  -        00:00:37    10.0.12.2       GigabitEthernet0/1
```

## Wanneer wel en niet

- Wel: een link met precies twee routers (de labtopologie uit [cisco-routing-lab-topologie]).
- Niet: een segment met drie of meer routers; dan werkt `point-to-point` niet zoals bedoeld.

## Veelvoorkomende fouten

- Alleen aan één kant ingesteld: één kant verwacht een DR-verkiezing, de andere niet. Het resultaat is een adjacency-probleem of een onjuiste weergave. Zet beide kanten gelijk.
- Een switch met meerdere routers erachter: het type past niet bij de werkelijke topologie.

## Controle achteraf

Beide routers tonen `POINT_TO_POINT` en de buur staat op `FULL/  -`.
---
id: cisco-ospf-cost-reference-bandwidth
title: OSPF cost en auto-cost reference-bandwidth
category: cisco
subcategory: Routing
description: Hoe OSPF de cost per interface berekent uit de referentiebandbreedte, waarom Fast- en GigabitEthernet standaard dezelfde cost krijgen en hoe je dat corrigeert.
kind: concept
platform: Cisco IOS / IOS XE
version: Standaard referentiebandbreedte 100 Mbps
difficulty: gemiddeld
tech: [Cisco IOS, OSPFv2]
tags: [ospf, cost, metric, reference bandwidth, auto-cost reference-bandwidth, ip ospf cost, bandwidth, gigabit, fastethernet, 100 mbps, 10000, padkeuze, kosten]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-show-ip-ospf-interface-lezen, cisco-administrative-distance-metric, cisco-ospfv2-single-area-config, cisco-routing-lab-topologie]
rights: Router configuration en interface configuration
status: practice
errorcodes: []
source: Cisco IOS IP Routing OSPF Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Formule

OSPF-cost per interface = referentiebandbreedte / interfacebandbreedte, afgerond naar beneden, met een minimum van 1. De standaard referentiebandbreedte is 100 Mbps.

| Interface | Cost bij referentie 100 Mbps | Cost bij referentie 10000 Mbps |
|---|---|---|
| Ethernet 10 Mbps | 10 | 1000 |
| FastEthernet 100 Mbps | 1 | 100 |
| GigabitEthernet 1 Gbps | 1 (0,1 wordt 1) | 10 |
| 10 Gigabit 10 Gbps | 1 | 1 |

Bij de standaardwaarde krijgen Fast- en GigabitEthernet dezelfde cost 1. OSPF kan dan geen onderscheid maken tussen een snelle en een trage link.

## De totale cost van een route

De metric van een OSPF-route is de som van de cost van alle uitgaande interfaces langs het pad, plus de cost van het doelnetwerk zelf.

Voorbeeld in het lab uit [cisco-routing-lab-topologie], alle links GigabitEthernet. Route van R1 naar `192.168.30.0/24`:

- Bij referentie 100 Mbps: R1 Gi0/1 (1) + R2 Gi0/2 (1) + R3 Gi0/0 (1) = 3, dus `[110/3]`.
- Bij referentie 10000 Mbps: 10 + 10 + 10 = 30, dus `[110/30]`.

## Referentiebandbreedte aanpassen

Stel dit op alle routers in het OSPF-domein hetzelfde in.

```cisco change admin
configure terminal
router ospf 1
 auto-cost reference-bandwidth 10000
end
```

De waarde is in Mbps. IOS geeft een waarschuwing dat de waarde op alle routers gelijk moet zijn.

## Cost per interface instellen

```cisco change admin
configure terminal
interface GigabitEthernet0/1
 ip ospf cost 50
end
```

Een handmatige cost op de interface gaat boven de berekende waarde. Gebruik dit om een pad bewust minder aantrekkelijk te maken.

## Controle

```cisco safe
show ip ospf interface brief
show ip route ospf
```

## Veelvoorkomende fouten

- De referentiebandbreedte op sommige routers wel en op andere niet aangepast: dan kiezen routers pad op basis van verschillende maten. Het gaat niet fout in de zin van een storing, maar paden worden onvoorspelbaar.
- De `bandwidth`-opdracht op een interface wijzigen en verwachten dat alleen de cost verandert: `bandwidth` beinvloedt ook andere functies, zoals EIGRP-metric en QoS-berekeningen. Gebruik liever `ip ospf cost` als je alleen OSPF wilt sturen.
- Cost handmatig gezet en later vergeten: noteer het in de documentatie.

## Controle achteraf

`show ip ospf interface brief` toont de verwachte cost en `show ip route ospf` toont de verwachte metric voor een bekend pad.
---
id: cisco-ospf-neighbor-troubleshooting
title: OSPF-buur komt niet op - troubleshooting (Init, 2-Way, ExStart, geen buur)
category: cisco
subcategory: Routing
description: Stappenplan om te achterhalen waarom een OSPF-adjacency niet Full wordt, met de meest voorkomende oorzaken per status en de controles die je met show-commando's doet.
kind: troubleshooting
platform: Cisco IOS / IOS XE
version: Algemeen
difficulty: gevorderd
tech: [Cisco IOS, OSPFv2]
tags: [ospf troubleshooting, neighbor stuck, init, 2-way, exstart, exchange, mtu mismatch, ip ospf mtu-ignore, hello mismatch, area mismatch, passive, authenticatie, duplicate router id, acl, geen buur, adjacency]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-ospf-neighbor-states-uitleg, cisco-show-ip-ospf-neighbor-lezen, cisco-show-ip-ospf-interface-lezen, cisco-ospf-hello-dead-timers, cisco-ospf-router-id-instellen, cisco-ospf-debug-adjacency, cisco-routing-diagnosepad]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS IP Routing OSPF Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; MTU-gedrag en ignore-optie per versie controleren
---

## Aanpak

Werk van laag 1 naar boven. Elke stap sluit een groep oorzaken uit.

### Stap 1 - Verbinding en adressen

```cisco safe
show ip interface brief
ping 10.0.12.2
```

De interface moet `up/up` zijn en de buur moet pingbaar zijn. Beide adressen moeten in hetzelfde subnet liggen met hetzelfde masker.

### Stap 2 - Draait OSPF op de interface

```cisco safe
show ip ospf interface brief
show ip protocols
```

Staat de interface er niet in, dan matcht de network-opdracht niet, zie [cisco-ospf-network-statement-wildcard]. Staat de interface als passief, dan stuurt hij geen hello's.

### Stap 3 - Parameters vergelijken

Vergelijk op beide routers:

| Parameter | Moet gelijk zijn? |
|---|---|
| Area | Ja |
| Hello- en dead-interval | Ja |
| Subnet en masker | Ja (op broadcast-netwerken) |
| Authenticatie (type en sleutel) | Ja |
| Netwerktype | Verstandig: ja |
| Stub/NSSA-instelling van de area | Ja |
| Router-id | Moet juist uniek zijn |
| MTU | Moet gelijk zijn om voorbij ExStart te komen |

```cisco safe
show ip ospf interface GigabitEthernet0/1
show run | section router ospf
show run interface GigabitEthernet0/1
```

### Stap 4 - Per status

| Status | Waarschijnlijke oorzaak | Actie |
|---|---|---|
| Geen buur | Hello's komen niet aan of parameters verschillen | Stap 1 t/m 3, controleer ACL's en authenticatie |
| Init | Je ziet de buur, maar hij ziet jou niet | Controleer ACL's, `passive-interface` en configuratie aan de andere kant |
| 2-Way | Normaal bij DROther-DROther | Zie [cisco-ospf-dr-bdr-verkiezing] |
| ExStart / Exchange | MTU-verschil of dubbel router-id | Vergelijk `show interfaces` MTU op beide kanten; controleer router-id's |
| Loading | LSA's komen niet over | Controleer fouten op de link, MTU |

MTU vergelijken:

```cisco safe
show interfaces GigabitEthernet0/1 | include MTU
```

> [!LET OP] Met `ip ospf mtu-ignore` op de interface negeert OSPF het MTU-verschil. Dat is een noodoplossing: los het MTU-verschil zelf op in plaats van het te verbergen.

### Stap 5 - ACL's

Een ACL op de interface of een control-plane-filter dat OSPF (IP-protocol 89, multicast 224.0.0.5 en 224.0.0.6) blokkeert, geeft meestal Init of geen buur.

```cisco safe
show ip interface GigabitEthernet0/1 | include access list
show access-lists
```

## Veelvoorkomende fouten

- Hello/dead alleen aan één kant gewijzigd.
- Verschillende area-nummers.
- Subnetmasker verschilt (bijvoorbeeld /30 aan de ene kant en /24 aan de andere kant).
- Authenticatie aan één kant aangezet.
- Interface per ongeluk passief.
- Router-id dubbel.

## Controle achteraf

`show ip ospf neighbor` toont de buur op `FULL` (of `2WAY/DROTHER` waar dat normaal is) en `show ip route ospf` toont de routes van die buur.
---
id: cisco-ospf-default-route-originate
title: Default route verspreiden in OSPF (default-information originate)
category: cisco
subcategory: Routing
description: Hoe de router aan de rand van het netwerk een default route aan OSPF-buren doorgeeft met default-information originate, wat de optie always doet en hoe je het ontvangende resultaat controleert.
kind: procedure
platform: Cisco IOS / IOS XE
version: Algemeen; metric in voorbeelduitvoer kan afwijken
difficulty: gemiddeld
tech: [Cisco IOS, OSPFv2, Routing]
tags: [ospf, default route, default-information originate, always, 0.0.0.0/0, gateway of last resort, o*e2, internet uplink, randrouter, asbr, externe route]
wp: [B1-K2-W1]
related: [cisco-statische-routes-default-route, cisco-ospfv2-single-area-config, cisco-ospf-database-lsa-lezen, cisco-redistribute-concept, cisco-routingtabel-show-ip-route-lezen]
rights: Global configuration
status: practice
errorcodes: []
source: Cisco IOS IP Routing OSPF Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; metric per versie controleren
---

## Doel

Alleen de router met de uitgang naar internet of het hoofdkantoor heeft een default route nodig. De andere routers leren die via OSPF. De opdracht `default-information originate` laat de rand-router zichzelf als bron van een externe default route adverteren (type E2).

## Configuratie op de randrouter

Voorbeeld: R1 heeft een statische default route naar de uplink en verspreidt die aan R2 en R3.

```cisco change admin
configure terminal
ip route 0.0.0.0 0.0.0.0 203.0.113.1
router ospf 1
 default-information originate
end
```

Het adres `203.0.113.1` komt uit het documentatiebereik en staat hier voor het adres van de ISP-router.

Zonder `always` adverteert R1 de default alleen zolang hij zelf een default route in zijn routingtabel heeft. Met `always` adverteert hij hem altijd.

```cisco change admin
configure terminal
router ospf 1
 default-information originate always
end
```

> [!LET OP] Met `always` trekt R1 verkeer aan ook als zijn uplink uitvalt. Gebruik dat alleen als je dat gedrag wilt.

## Controle op de buur

```cisco safe
show ip route ospf
show ip route 0.0.0.0
```

Verwachte uitvoer (voorbeeld, ingekort):

```text output
Gateway of last resort is 10.0.12.1 to network 0.0.0.0

O*E2  0.0.0.0/0 [110/1] via 10.0.12.1, 00:02:14, GigabitEthernet0/1
```

## Veelvoorkomende fouten

- Geen default route op de randrouter en geen `always`: er wordt niets verspreid.
- De buren hebben nog een eigen default route met een lagere AD; die wint dan. Zie [cisco-administrative-distance-metric].
- Verwachten dat de default ook in andere processen of protocollen doorloopt: dat vraagt om redistributie.

## Controle achteraf

Op R2 en R3 staat `O*E2 0.0.0.0/0` en `ping` naar een extern adres (of het adres van de ISP-router) slaagt vanaf een client.
---
id: cisco-ospf-authentication-md5
title: OSPF-authenticatie met MD5 instellen en testen
category: cisco
subcategory: Routing
description: OSPF-buren authenticeren met message-digest op interfaceniveau of per area, met controle en de bekende fouten bij ongelijke sleutels.
kind: procedure
platform: Cisco IOS / IOS XE
version: MD5-opdrachten bestaan lang; moderne versies ondersteunen ook key chains en andere algoritmen
difficulty: gevorderd
tech: [Cisco IOS, OSPFv2, Security]
tags: [ospf, authenticatie, md5, message-digest, ip ospf authentication, ip ospf message-digest-key, area authentication, sleutel, beveiliging routing, rogue router, buur weigert]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-ospf-neighbor-troubleshooting, cisco-ospf-debug-adjacency, cisco-ospfv2-single-area-config, cisco-ssh-aaa-tacacs-radius-beheer]
rights: Global configuration en interface configuration
status: unverified
errorcodes: []
source: Cisco IOS IP Routing OSPF Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; moderne alternatieven (key chain, HMAC-SHA) per versie controleren
---

## Doel

Zonder authenticatie vormt elke router die hello's stuurt op de link een OSPF-buur. Met authenticatie accepteren routers alleen pakketten met de juiste sleutel.

> [!VERIFIEER] De hieronder getoonde opdrachten gebruiken MD5. Moderne IOS-versies ondersteunen ook key chains met sterkere algoritmen. Controleer in de documentatie van jouw versie wat beschikbaar is en gebruik bij voorkeur de sterkere methode.

## Configuratie per interface

Dezelfde sleutel (en sleutelnummer) op beide kanten van de link. De sleutel hieronder is een labvoorbeeld; gebruik in productie een eigen sterke sleutel en sla die niet in documentatie op.

```cisco change admin
configure terminal
interface GigabitEthernet0/1
 ip ospf authentication message-digest
 ip ospf message-digest-key 1 md5 LabSleutel-1
end
```

## Configuratie per area

```cisco change admin
configure terminal
router ospf 1
 area 0 authentication message-digest
interface GigabitEthernet0/1
 ip ospf message-digest-key 1 md5 LabSleutel-1
end
```

Bij de areamethode zet je het authenticatietype in het OSPF-proces en de sleutel nog steeds op elke interface.

## Controle

```cisco safe
show ip ospf interface GigabitEthernet0/1
show ip ospf neighbor
```

Verwachte uitvoer (voorbeeld, ingekort):

```text output
  Message digest authentication enabled
    Youngest key id is 1
```

## Veelvoorkomende fouten

- Authenticatie aan één kant aangezet: de buur verdwijnt. Zet beide kanten gelijk, het liefst in hetzelfde onderhoudsvenster.
- Verschillend sleutelnummer of verschillende sleutel: geen adjacency. `debug ip ospf adj` toont dan een mismatch, zie [cisco-ospf-debug-adjacency].
- Wachtwoord in `running-config` leesbaar: sleutel staat in de configuratie. Behandel back-ups als gevoelig en overweeg `service password-encryption` (alleen zwakke versleuteling).

## Controle achteraf

De buur komt terug op `FULL`. Een test met een afwijkende sleutel op een testrouter moet de adjacency weigeren.
---
id: cisco-ospfv3-ipv6-verschillen-verificatie
title: OSPFv3 voor IPv6 - verschillen met OSPFv2 en verificatie
category: cisco
subcategory: Routing
description: Hoe OSPFv3 voor IPv6 werkt en verschilt van OSPFv2, met configuratie per interface, verplichte router-id en de show-commando's om buren en routes te controleren.
kind: procedure
platform: Cisco IOS / IOS XE
version: Klassieke OSPFv3-opdrachten (ipv6 router ospf); nieuwere versies kennen ook de address-family-stijl
difficulty: gevorderd
tech: [Cisco IOS, OSPFv3, IPv6]
tags: [ospfv3, ipv6 router ospf, ipv6 ospf area, ipv6 unicast-routing, show ipv6 ospf neighbor, show ipv6 route ospf, link-local, ff02::5, ff02::6, router-id, 2001:db8, oi, oe2, ipv6 routing]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-ipv6-configuratie-statisch-ospfv3, cisco-ospfv2-single-area-config, cisco-ospf-router-id-instellen, ipv6-basis, cisco-ospf-neighbor-troubleshooting]
rights: Global configuration en interface configuration
status: practice
errorcodes: []
source: RFC 5340 OSPF for IPv6 | https://www.rfc-editor.org/rfc/rfc5340 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS IPv6 Routing OSPFv3 documentatie (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per versie controleren
---

## Verschillen met OSPFv2

| Onderwerp | OSPFv2 | OSPFv3 |
|---|---|---|
| Adresfamilie | IPv4 | IPv6 (nieuwere versies ook IPv4 in address-families) |
| Activeren | `network`-opdracht of `ip ospf` op de interface | `ipv6 ospf <proces> area <n>` op de interface |
| Router-id | Kan uit een IPv4-adres afgeleid worden | Blijft een 32-bits getal; zet het handmatig als er geen IPv4-adres is |
| Berichten naar | 224.0.0.5 en 224.0.0.6 | FF02::5 en FF02::6 |
| Buuradres | IP-adres van de buur | Link-local adres van de buur |
| Werkt per | Subnet | Link |

## Configuratie

Voorbeeld met een link `2001:db8:12::/64` en een LAN `2001:db8:10::/64` (documentatiebereik).

```cisco change admin
configure terminal
ipv6 unicast-routing
ipv6 router ospf 1
 router-id 1.1.1.1
interface GigabitEthernet0/1
 ipv6 address 2001:db8:12::1/64
 ipv6 ospf 1 area 0
 no shutdown
interface GigabitEthernet0/0
 ipv6 address 2001:db8:10::1/64
 ipv6 ospf 1 area 0
 no shutdown
end
```

Zonder `ipv6 unicast-routing` routeert de router geen IPv6-verkeer.

## Controle

```cisco safe
show ipv6 ospf neighbor
show ipv6 ospf interface brief
show ipv6 route ospf
```

Verwachte uitvoer (voorbeeld, ingekort):

```text output
Neighbor ID     Pri   State           Dead Time   Interface ID    Interface
2.2.2.2           1   FULL/BDR        00:00:35    4               GigabitEthernet0/1
```

```text output
O   2001:db8:20::/64 [110/2]
     via FE80::2, GigabitEthernet0/1
```

In de IPv6-routingtabel zie je als next hop het link-local adres van de buur, bijvoorbeeld `FE80::2`.

## Veelvoorkomende fouten

- `ipv6 unicast-routing` ontbreekt.
- Geen router-id en geen IPv4-adres op de router: het proces start niet goed. Zet `router-id`.
- Interface heeft geen link-local of globaal adres of staat down.
- Verschillende area, timers of authenticatie aan beide kanten, net als bij OSPFv2.

## Controle achteraf

`show ipv6 ospf neighbor` toont `FULL`, en een ping naar een IPv6-adres in het andere netwerk slaagt:

```cisco safe
ping 2001:db8:20::1
```
---
id: cisco-eigrp-metric-concept
title: EIGRP-metric, DUAL en feasible successor uitgelegd
category: cisco
subcategory: Routing
description: Hoe EIGRP de metric berekent uit bandbreedte en delay, wat feasible distance, reported distance, successor en feasible successor zijn, met een uitgewerkt voorbeeld voor de labtopologie.
kind: concept
platform: Cisco IOS / IOS XE (klassieke EIGRP-metric)
version: Klassieke 32-bits metric; named mode gebruikt een bredere metric en wordt hier niet behandeld
difficulty: gevorderd
tech: [Cisco IOS, EIGRP]
tags: [eigrp, metric, k-waarden, k1, k3, bandwidth, delay, dual, feasible distance, reported distance, advertised distance, successor, feasible successor, feasibility condition, 90, 170, 224.0.0.10]
wp: [B1-K2-W2, P2-K1-W1]
related: [cisco-eigrp-configuratie-troubleshooting, cisco-show-ip-eigrp-neighbors-topology, cisco-administrative-distance-metric, cisco-routingprotocollen-vergelijking, cisco-routing-lab-topologie]
rights: Geen (uitleg)
status: practice
errorcodes: []
source: Cisco EIGRP documentatie (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; formule voor klassieke metric uit algemene kennis, controleer in documentatie
---

## Basis

EIGRP (Enhanced Interior Gateway Routing Protocol) is een Cisco-protocol dat op afstandsvectoren lijkt maar zijn paden met het DUAL-algoritme (Diffusing Update Algorithm) berekent. Belangrijke kenmerken:

- Buren worden gevonden met hello's naar `224.0.0.10`; EIGRP gebruikt IP-protocol 88.
- Routers in een EIGRP-domein delen hetzelfde autonome-systeemnummer (AS).
- Standaard administrative distance: 90 intern, 170 extern, 5 voor een summary-route.
- Standaard hello-interval op snelle links is 5 s en hold-time 15 s.

## De metric

Standaard gebruikt EIGRP alleen bandbreedte en delay (K1 = 1, K3 = 1, de rest 0). De klassieke formule:

metric = 256 x ( 10 000 000 / laagste bandbreedte in kbit/s + totale delay in tientallen microseconden )

- Bandbreedte: de laagste waarde langs het pad.
- Delay: de som van de delays langs het pad. Een GigabitEthernet-interface heeft standaard 10 microseconden, FastEthernet 100.

### Voorbeeld uit het lab

Route van R1 naar `192.168.30.0/24` met drie GigabitEthernet-interfaces langs het pad (R1 Gi0/1, R2 Gi0/2, R3 Gi0/0):

- Laagste bandbreedte: 1 000 000 kbit/s, dus 10 000 000 / 1 000 000 = 10.
- Totale delay: 3 x 10 = 30 microseconden, is 3 tientallen.
- Metric = 256 x (10 + 3) = 3328.

Op R2 is dezelfde route maar met twee interfaces langs het pad: 256 x (10 + 2) = 3072. Dit getal is voor R1 de reported distance.

## Begrippen

| Begrip | Betekenis |
|---|---|
| Feasible distance (FD) | De beste metric die deze router zelf heeft naar een bestemming. |
| Reported (advertised) distance (RD) | De metric die de buur meldt voor die bestemming. |
| Successor | De buur die het beste pad geeft; deze route staat in de routingtabel. |
| Feasible successor | Een alternatieve buur waarvan de RD kleiner is dan de FD van de successor. Dit pad is lusvrij gegarandeerd en kan direct worden overgenomen. |

In het voorbeeld heeft R1 voor `192.168.30.0/24`: FD 3328 en RD 3072 via R2.

## Voorwaarden voor een buur

- Zelfde AS-nummer.
- Zelfde K-waarden.
- Adressen in hetzelfde subnet op de gemeenschappelijke link.
- Interface mag niet passief zijn.

## Veelvoorkomende fouten

- Verschillend AS-nummer: geen buur.
- Verschillende K-waarden: geen buur. De K-waarden alleen aanpassen als dat echt nodig is.
- De `bandwidth`-opdracht op een interface gebruiken als metrictruc: dat verandert ook andere berekeningen. Gebruik dat voorzichtig en documenteer het.
- Aannemen dat de metric gelijk is aan hop count: EIGRP telt geen hops voor de metric.

## Controle

Gebruik de show-commando's uit [cisco-show-ip-eigrp-neighbors-topology] om FD en RD af te lezen.
---
id: cisco-show-ip-eigrp-neighbors-topology
title: show ip eigrp neighbors en topology lezen
category: cisco
subcategory: Routing
description: De uitvoer van show ip eigrp neighbors en show ip eigrp topology uitgelegd, inclusief Passive en Active, hold time, uptime en de getallen tussen haakjes.
kind: reference
platform: Cisco IOS / IOS XE (klassieke EIGRP)
version: Opmaak per IOS-versie verschillend
difficulty: gemiddeld
tech: [Cisco IOS, EIGRP]
tags: [show ip eigrp neighbors, show ip eigrp topology, show ip eigrp interfaces, eigrp buren, passive, active, hold, uptime, srtt, rto, successor, fd, rd, show ip route eigrp, d, d ex]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-eigrp-metric-concept, cisco-eigrp-configuratie-troubleshooting, cisco-show-commandos-routing-overzicht, cisco-routingtabel-show-ip-route-lezen]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco EIGRP documentatie (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; voorbeelden illustratief
---

## Commando's

```cisco safe
show ip eigrp neighbors
show ip eigrp topology
show ip eigrp interfaces
show ip route eigrp
```

## Buurtabel (voorbeeld)

```text output
EIGRP-IPv4 Neighbors for AS(100)
H   Address         Interface    Hold Uptime   SRTT   RTO  Q  Seq
                                 (sec)         (ms)       Cnt Num
0   10.0.12.2       Gi0/1          12 00:10:21    2   200  0  5
```

| Kolom | Betekenis |
|---|---|
| H | Volgorde waarin de buur is geleerd. |
| Address | IP-adres van de buur. |
| Hold | Resterende hold-time; wordt bij elke hello teruggezet. Valt hij naar 0, dan gaat de buur verloren. |
| Uptime | Hoe lang de buur al actief is. Een steeds lage uptime wijst op flappen. |
| SRTT / RTO | Gemeten en gebruikte retransmissietijd. |
| Q Cnt | Pakketten in wachtrij naar de buur; hoort 0 te zijn. Blijft het hoog, dan is er een probleem met die buur. |

## Topologietabel (voorbeeld)

```text output
EIGRP-IPv4 Topology Table for AS(100)/ID(1.1.1.1)
Codes: P - Passive, A - Active, U - Update, Q - Query, R - Reply

P 192.168.30.0/24, 1 successors, FD is 3328
        via 10.0.12.2 (3328/3072), GigabitEthernet0/1
```

| Onderdeel | Betekenis |
|---|---|
| P | Passive: de route is stabiel. Normale toestand. |
| A | Active: de router zoekt een nieuw pad en wacht op antwoorden van buren. Blijft een route lang Active, dan is er een probleem in het netwerk. |
| 1 successors | Aantal beste paden. |
| FD is 3328 | Feasible distance. |
| (3328/3072) | Eerste getal: metric via deze buur. Tweede: RD die de buur meldt. |

Zie [cisco-eigrp-metric-concept] voor de berekening achter deze getallen.

## Routes in de routingtabel

```text output
D     192.168.30.0/24 [90/3328] via 10.0.12.2, 00:09:50, GigabitEthernet0/1
```

`D` is een interne EIGRP-route, `D EX` een externe.

## Veelvoorkomende fouten

- Buurtabel is leeg: AS-nummer, K-waarden, subnet of passive-interface kloppen niet, zie [cisco-eigrp-configuratie-troubleshooting].
- Routes blijven in Active: gebrekkige verbinding of ontbrekende reacties van een buur verder in het netwerk.
- Verwarring tussen de metric tussen haken in `show ip route` ([90/3328]) en in de topologie: ze zijn gelijk voor de beste route.

## Controle achteraf

Elke verwachte buur staat in de lijst, routes staan op Passive en `show ip route eigrp` toont de verwachte netwerken.
---
id: cisco-ripv2-basis
title: RIPv2 configureren en controleren
category: cisco
subcategory: Routing
description: Basisconfiguratie van RIP versie 2 op Cisco IOS met network-opdracht, no auto-summary en passive-interface, plus de eigenschappen en beperkingen van RIP.
kind: procedure
platform: Cisco IOS / IOS XE
version: RIPv2; uitvoer kan per versie verschillen
difficulty: beginner
tech: [Cisco IOS, RIPv2, Routing]
tags: [rip, ripv2, router rip, version 2, no auto-summary, hop count, 15 hops, 224.0.0.9, udp 520, distance vector, show ip rip database, show ip route rip, 120, update 30 seconden]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-routingprotocollen-vergelijking, cisco-ospf-passive-interface, cisco-show-ip-protocols-lezen, cisco-routing-lab-topologie, bgp-ospf-rip-routing-concepten]
rights: Global configuration
status: practice
errorcodes: []
source: RFC 2453 RIP Version 2 | https://www.rfc-editor.org/rfc/rfc2453 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS IP Routing RIP Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Eigenschappen

| Eigenschap | Waarde |
|---|---|
| Type | Distance vector |
| Metric | Hop count |
| Maximum | 15 hops; 16 betekent onbereikbaar |
| Update | Standaard elke 30 seconden |
| Transport | UDP-poort 520, multicast `224.0.0.9` (RIPv2) |
| Administrative distance | 120 |

RIPv2 stuurt subnetmaskers mee (classless). Dat is het verschil met RIPv1, dat alleen classful werkt.

## Configuratie

De `network`-opdracht in RIP gebruikt een classful netwerk. Voor het lab uit [cisco-routing-lab-topologie] volstaan `10.0.0.0` (de twee point-to-point links) en `192.168.10.0` op R1.

```cisco change admin
configure terminal
router rip
 version 2
 no auto-summary
 network 10.0.0.0
 network 192.168.10.0
 passive-interface GigabitEthernet0/0
end
```

- `version 2`: gebruik RIPv2.
- `no auto-summary`: voorkomt dat RIP netwerken samenvat op de classful grens, wat bij gesplitste netwerken problemen geeft.
- `passive-interface`: stopt het versturen van updates op het LAN.

Op R2 en R3 komt dezelfde opzet met hun eigen netwerken (R2 `192.168.20.0`, R3 `192.168.30.0`).

## Controle

```cisco safe
show ip protocols
show ip route rip
show ip rip database
```

Verwachte uitvoer op R1 (voorbeeld, ingekort):

```text output
R     10.0.23.0/30 [120/1] via 10.0.12.2, 00:00:12, GigabitEthernet0/1
R     192.168.20.0/24 [120/1] via 10.0.12.2, 00:00:12, GigabitEthernet0/1
R     192.168.30.0/24 [120/2] via 10.0.12.2, 00:00:12, GigabitEthernet0/1
```

Het getal na `120/` is het aantal hops.

## Beperkingen

- Maximaal 15 hops: niet geschikt voor grote netwerken.
- Trage convergentie.
- Alleen hop count: geen rekening met bandbreedte.

Gebruik RIP daarom hooguit in kleine netwerken of voor oefening. Voor grotere netwerken zie [cisco-routingprotocollen-vergelijking].

## Veelvoorkomende fouten

- `version 2` vergeten: afhankelijk van de IOS-versie verstuurt de router dan RIPv1 en ontvangt hij v1 en v2; verschillen tussen buren geven vreemd gedrag.
- `no auto-summary` ontbreekt (bij oudere IOS-versies): subnetten van een groter netwerk worden samengevat en lopen verloren.
- Subnet in de network-opdracht (bijvoorbeeld `network 10.0.12.0`): RIP rekent dit om naar het classful netwerk `10.0.0.0`.
- Passive-interface op een uplink: er komen geen updates naar de buur.

## Controle achteraf

`show ip route rip` toont de routes van de buren met de verwachte hop counts, en `ping` van R1 naar `192.168.30.1` slaagt.
---
id: cisco-show-ip-protocols-lezen
title: show ip protocols lezen
category: cisco
subcategory: Routing
description: Wat show ip protocols laat zien per routingprotocol (OSPF, EIGRP, RIP) - router-id, geadverteerde netwerken, passieve interfaces, bronnen en administrative distance.
kind: reference
platform: Cisco IOS / IOS XE
version: Opmaak per protocol en versie verschillend
difficulty: gemiddeld
tech: [Cisco IOS, OSPF, EIGRP, RIP]
tags: [show ip protocols, routing for networks, passive interface, routing information sources, distance, maximum path, router id, gateway, last update, protocol controle]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-show-commandos-routing-overzicht, cisco-ospf-passive-interface, cisco-ospf-network-statement-wildcard, cisco-ecmp-load-sharing, cisco-routing-diagnosepad]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS IP Routing Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; voorbeeld illustratief
---

## Doel

`show ip protocols` is het snelste overzicht van welke routingprotocollen draaien en met welke instellingen. Gebruik het voordat je naar details zoekt.

```cisco safe
show ip protocols
```

## Voorbeeld OSPF (ingekort, illustratief)

```text output
Routing Protocol is "ospf 1"
  Router ID 1.1.1.1
  Number of areas in this router is 1. 1 normal 0 stub 0 nssa
  Maximum path: 4
  Routing for Networks:
    10.0.12.0 0.0.0.3 area 0
    192.168.10.0 0.0.0.255 area 0
  Passive Interface(s):
    GigabitEthernet0/0
  Routing Information Sources:
    Gateway         Distance      Last Update
    2.2.2.2              110      00:05:10
  Distance: (default is 110)
```

## Wat je eruit leest

| Onderdeel | Gebruik |
|---|---|
| Routing Protocol is | Welk protocol en proces draait. |
| Router ID | Het OSPF-id van deze router. |
| Maximum path | Aantal gelijkwaardige paden dat in de tabel mag, zie [cisco-ecmp-load-sharing]. |
| Routing for Networks | Welke network-opdrachten actief zijn. Dit is configuratie, geen garantie dat er een buur is. |
| Passive Interface(s) | Interfaces die geen hello's of updates sturen. |
| Routing Information Sources | Routers waarvan updates zijn ontvangen en wanneer voor het laatst. |
| Distance | De AD van het protocol. |

## Bij EIGRP en RIP

- EIGRP toont het AS-nummer en de K-waarden ("Metric weight K1=1, K2=0, K3=1, K4=0, K5=0").
- RIP toont onder meer de update-timers, de versie en de interfaces die versturen en ontvangen.

## Veelvoorkomende fouten

- Geen routingprotocol in de uitvoer: het is niet geconfigureerd, of je kijkt op het verkeerde apparaat.
- Een bron staat onder Routing Information Sources met een oude Last Update: de buur stuurt geen updates meer.
- Verwachten dat `Routing for Networks` bewijst dat de buur werkt: controleer ook `show ip ospf neighbor` of `show ip eigrp neighbors`.

## Controle achteraf

De bedoelde netwerken staan onder Routing for Networks, de Routing Information Sources hebben een recente Last Update en de AD komt overeen met je verwachting.
---
id: cisco-hsrp-preempt-tracking
title: HSRP uitgebreid - preempt, prioriteit, tracking en versie 2
category: cisco
subcategory: Routing
description: Aanvulling op de basis-HSRP-configuratie - waarom preempt nodig is, hoe je de prioriteit laat zakken met een track-object, het verschil tussen HSRP versie 1 en 2 en hoe je het gedrag controleert.
kind: procedure
platform: Cisco IOS / IOS XE (router en layer 3-switch)
version: Syntaxis voor track-objecten per versie controleren
difficulty: gevorderd
tech: [Cisco IOS, HSRP, FHRP]
tags: [hsrp, standby, preempt, priority, track, decrement, standby version 2, virtual ip, active, standby, show standby brief, gateway redundantie, failover, 224.0.0.102, 224.0.0.2]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-hsrp-configuratie-verificatie, fhrp-hsrp-vrrp-gateway-redundantie, cisco-vrrp-ios-concept, cisco-glbp-concept, cisco-ip-sla-track-concept]
rights: Global configuration en interface configuration
status: practice
errorcodes: []
source: Cisco IOS First Hop Redundancy Protocols Configuration Guide (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per versie controleren
---

## Wat de basis niet dekt

[cisco-hsrp-configuratie-verificatie] beschrijft de basisopzet. Dit artikel behandelt de onderdelen die in de praktijk het verschil maken.

## Standaardwaarden

| Instelling | Standaard |
|---|---|
| Prioriteit | 100 |
| Hello-interval | 3 s |
| Hold-time | 10 s |
| Preempt | Uit |

Zonder `preempt` neemt een router met hogere prioriteit de actieve rol niet over zodra een andere router al active is. Daarom wint de eerste router die opstart, niet de bedoelde primaire.

## Configuratie (voorbeeld)

LAN `192.168.10.0/24`, virtueel adres `192.168.10.1`, router A met `.2` en router B met `.3`. Dit is een aparte opzet, los van het lab met drie routers.

Router A (primair):

```cisco change admin
configure terminal
track 1 interface GigabitEthernet0/1 line-protocol
interface GigabitEthernet0/0
 ip address 192.168.10.2 255.255.255.0
 standby version 2
 standby 1 ip 192.168.10.1
 standby 1 priority 110
 standby 1 preempt
 standby 1 track 1 decrement 20
end
```

Router B (secundair, standaardprioriteit 100):

```cisco change admin
configure terminal
interface GigabitEthernet0/0
 ip address 192.168.10.3 255.255.255.0
 standby version 2
 standby 1 ip 192.168.10.1
 standby 1 preempt
end
```

Valt de uplink `Gi0/1` van router A weg, dan zakt zijn prioriteit van 110 naar 90, lager dan 100 van router B. Router B neemt over, mits `preempt` is ingesteld.

## Versie 1 en 2

| Eigenschap | Versie 1 | Versie 2 |
|---|---|---|
| Multicastadres | 224.0.0.2 | 224.0.0.102 |
| Virtueel MAC | 0000.0C07.ACxx | 0000.0C9F.Fxxx |
| Groepsnummers | 0-255 | 0-4095 |

Beide routers in een groep moeten dezelfde versie gebruiken.

## Controle

```cisco safe
show standby brief
show standby
```

Verwachte uitvoer op router A (voorbeeld, ingekort):

```text output
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Gi0/0       1    110 P Active  local           192.168.10.3    192.168.10.1
```

De `P` betekent dat preempt is ingesteld.

## Veelvoorkomende fouten

- Preempt vergeten: de primaire router wordt na herstel niet weer active.
- Tracking zonder dat het object de bedoelde link volgt, of een decrement die te klein is om onder de prioriteit van de buur te komen.
- Verschillende HSRP-versies of groepsnummers.
- Clients hebben als gateway het fysieke adres van een router in plaats van het virtuele adres.

## Controle achteraf

Trek de uplink van router A uit het lab: `show standby brief` op router B toont Active en een ping van een client naar buiten blijft werken. Herstel de link en controleer dat router A weer Active wordt.
---
id: cisco-vrrp-ios-concept
title: VRRP op Cisco IOS - concept en vergelijking met HSRP
category: cisco
subcategory: Routing
description: Hoe VRRP (open standaard) werkt, de verschillen met HSRP en GLBP en een voorbeeld van de klassieke IOS-opdrachten, met de kanttekening dat de syntaxis per versie verschilt.
kind: concept
platform: Cisco IOS / IOS XE
version: Klassieke vrrp-opdrachten; nieuwere IOS XE-versies gebruiken ook FHRP-versie en address-family-stijl
difficulty: gemiddeld
tech: [Cisco IOS, VRRP, FHRP]
tags: [vrrp, virtual router redundancy protocol, rfc 5798, rfc 3768, master, backup, vrrp priority, 224.0.0.18, protocol 112, 0000.5e00.01, fhrp, gateway redundantie, show vrrp brief]
wp: [B1-K2-W1]
related: [cisco-hsrp-preempt-tracking, cisco-glbp-concept, fhrp-hsrp-vrrp-gateway-redundantie, cisco-hsrp-configuratie-verificatie]
rights: Global configuration en interface configuration
status: unverified
errorcodes: []
source: RFC 5798 Virtual Router Redundancy Protocol (VRRP) Version 3 | https://www.rfc-editor.org/rfc/rfc5798 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS First Hop Redundancy Protocols Configuration Guide (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Wat VRRP is

VRRP (Virtual Router Redundancy Protocol) is een open standaard voor een redundante gateway. Meerdere routers delen een virtueel IP-adres. Een router is Master en beantwoordt verkeer voor dat adres; de andere zijn Backup.

## Vergelijking

| Eigenschap | HSRP | VRRP | GLBP |
|---|---|---|---|
| Eigenaar | Cisco | Open standaard (RFC) | Cisco |
| Rollen | Active / Standby | Master / Backup | AVG en AVF's |
| Multicast | 224.0.0.2 (v1), 224.0.0.102 (v2) | 224.0.0.18 | 224.0.0.102 |
| Virtueel MAC | 0000.0C07.ACxx (v1) | 0000.5E00.01xx | 0007.B400.xxyy |
| Standaardprioriteit | 100 | 100 | 100 |
| Preempt standaard | Uit | Aan | Uit |
| Lastverdeling over gateways | Nee (alleen via meerdere groepen) | Nee (alleen via meerdere groepen) | Ja, ingebouwd |

## Voorbeeld klassieke opdrachten

```cisco change admin
configure terminal
interface GigabitEthernet0/0
 ip address 192.168.10.2 255.255.255.0
 vrrp 1 ip 192.168.10.1
 vrrp 1 priority 110
end
```

> [!VERIFIEER] Nieuwere IOS XE-versies gebruiken een andere syntaxis (onder meer `fhrp version vrrp v3` en `vrrp 1 address-family ipv4`). Controleer de documentatie en de `?`-help op jouw platform voordat je dit gebruikt.

## Controle

```cisco safe
show vrrp brief
show vrrp
```

## Wanneer VRRP

- Gemengde omgeving met apparaten van meerdere fabrikanten.
- Als de organisatie een open standaard verlangt.

In een Cisco-only omgeving is HSRP gebruikelijk, tenzij er een reden is om VRRP te kiezen.

## Veelvoorkomende fouten

- Verschillend virtueel IP of groepsnummer op beide routers.
- Verwachten dat prioriteit niet zonder preempt overneemt: bij VRRP staat preempt standaard aan, maar controleer dit per versie.
- Een mix van VRRP en HSRP voor dezelfde gateway: kies één protocol.

## Controle achteraf

`show vrrp brief` op beide routers toont één Master en één Backup, en de clients gebruiken het virtuele adres als gateway.
---
id: cisco-glbp-concept
title: GLBP - gateway-redundantie met lastverdeling (concept)
category: cisco
subcategory: Routing
description: Hoe GLBP werkt met een AVG en meerdere AVF's, de lastverdelingsmethoden, de vergelijking met HSRP en VRRP en een minimaal configuratievoorbeeld.
kind: concept
platform: Cisco IOS / IOS XE
version: Cisco-eigen protocol; opdrachten algemeen
difficulty: gevorderd
tech: [Cisco IOS, GLBP, FHRP]
tags: [glbp, gateway load balancing protocol, avg, avf, active virtual gateway, active virtual forwarder, round-robin, weighted, host-dependent, 0007.b400, 224.0.0.102, show glbp brief, lastverdeling, fhrp]
wp: [B1-K2-W1]
related: [cisco-hsrp-preempt-tracking, cisco-vrrp-ios-concept, fhrp-hsrp-vrrp-gateway-redundantie, cisco-hsrp-configuratie-verificatie]
rights: Global configuration en interface configuration
status: unverified
errorcodes: []
source: Cisco IOS First Hop Redundancy Protocols Configuration Guide (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Probleem dat GLBP oplost

Bij HSRP en VRRP is maar één router tegelijk actief voor een groep. De andere router staat te wachten. GLBP verdeelt het verkeer van clients over meerdere gateways, terwijl ze hetzelfde virtuele IP-adres blijven gebruiken.

## Hoe het werkt

- Eén router is de **AVG** (Active Virtual Gateway). Die kiest uit de routers de **AVF**'s (Active Virtual Forwarder) en beantwoordt ARP-verzoeken voor het virtuele IP-adres.
- De AVG geeft per ARP-antwoord een ander virtueel MAC-adres uit. Zo verdeelt hij clients over de forwarders.
- Valt een forwarder uit, dan neemt een andere router zijn virtuele MAC over.

## Lastverdelingsmethoden

| Methode | Werking |
|---|---|
| Round-robin | Elke volgende ARP-aanvraag krijgt het volgende virtuele MAC (standaard). |
| Weighted | Verdeling naar gewicht per router. |
| Host-dependent | Een client krijgt altijd hetzelfde virtuele MAC. |

## Minimaal voorbeeld

```cisco change admin
configure terminal
interface GigabitEthernet0/0
 ip address 192.168.10.2 255.255.255.0
 glbp 1 ip 192.168.10.1
 glbp 1 priority 110
 glbp 1 preempt
 glbp 1 load-balancing round-robin
end
```

## Controle

```cisco safe
show glbp brief
show glbp
```

## Wanneer GLBP

GLBP past bij Cisco-only netwerken met meerdere gelijkwaardige uplinks waar je beide gateways wilt benutten. In veel omgevingen kiest men HSRP of VRRP met meerdere groepen, omdat dat eenvoudiger te begrijpen is, en omdat GLBP niet op alle platformen wordt ondersteund. Controleer ondersteuning op jouw hardware.

## Veelvoorkomende fouten

- Verwachten dat de verdeling gelijk is bij weinig clients: met round-robin gaat het over het aantal ARP-aanvragen, niet over het verkeersvolume.
- Gewicht of tracking niet ingesteld terwijl uplinks verschillen.
- Mix met andere FHRP-protocollen voor dezelfde gateway.

## Controle achteraf

`show glbp brief` toont één AVG en de forwarders, en clients krijgen verschillende gateway-MAC's in hun ARP-tabel.
---
id: cisco-wildcardmasker-berekenen-routing
title: Wildcardmasker berekenen voor OSPF en EIGRP (met uitgewerkte voorbeelden)
category: cisco
subcategory: Routing
description: Stap voor stap een wildcardmasker afleiden uit een prefixlengte of subnetmasker, met nagerekende voorbeelden voor network-opdrachten van OSPF en EIGRP en een controle van het adresbereik.
kind: reference
platform: Cisco IOS / IOS XE
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, OSPF, EIGRP, IPv4]
tags: [wildcard, wildcardmasker, wildcard mask, inverse mask, 0.0.0.255, 0.0.0.3, 0.0.15.255, network opdracht, subnetmasker omzetten, rekenen, prefix, cidr, ospf eigrp wildcard]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-acl-wildcard-masker-rekenen, cisco-ospf-network-statement-wildcard, subnetting-cidr, cisco-vlsm-lab-uitwerking, cisco-ospfv2-single-area-config]
rights: Geen (rekenen)
status: general
errorcodes: []
source: Cisco IOS IP Routing Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; rekenvoorbeelden zijn nagerekend
---

## Regel

Wildcardmasker = 255.255.255.255 min het subnetmasker. Een 0-bit in het wildcard betekent: dit bit moet gelijk zijn. Een 1-bit betekent: dit bit mag van alles zijn.

Per octet: trek het getal af van 255.

## Tabel

| Prefix | Subnetmasker | Wildcard |
|---|---|---|
| /16 | 255.255.0.0 | 0.0.255.255 |
| /20 | 255.255.240.0 | 0.0.15.255 |
| /22 | 255.255.252.0 | 0.0.3.255 |
| /23 | 255.255.254.0 | 0.0.1.255 |
| /24 | 255.255.255.0 | 0.0.0.255 |
| /25 | 255.255.255.128 | 0.0.0.127 |
| /26 | 255.255.255.192 | 0.0.0.63 |
| /27 | 255.255.255.224 | 0.0.0.31 |
| /28 | 255.255.255.240 | 0.0.0.15 |
| /29 | 255.255.255.248 | 0.0.0.7 |
| /30 | 255.255.255.252 | 0.0.0.3 |
| /32 | 255.255.255.255 | 0.0.0.0 |

## Uitgewerkte voorbeelden

1. **Subnet 192.168.10.0/24.** Masker 255.255.255.0, wildcard 0.0.0.255. Bereik 192.168.10.0 t/m 192.168.10.255. Opdracht: `network 192.168.10.0 0.0.0.255 area 0`.
2. **Link 10.0.12.0/30.** Masker 255.255.255.252: 255 - 252 = 3, wildcard 0.0.0.3. Bereik 10.0.12.0 t/m 10.0.12.3. Opdracht: `network 10.0.12.0 0.0.0.3 area 0`.
3. **Subnet 192.168.50.128/26.** Masker 255.255.255.192: 255 - 192 = 63, wildcard 0.0.0.63. Bereik 192.168.50.128 t/m 192.168.50.191.
4. **Subnet 172.16.32.0/20.** Masker 255.255.240.0: 255 - 240 = 15, wildcard 0.0.15.255. Bereik 172.16.32.0 t/m 172.16.47.255.
5. **Subnet 10.1.4.0/22.** Masker 255.255.252.0: 255 - 252 = 3, wildcard 0.0.3.255. Bereik 10.1.4.0 t/m 10.1.7.255.
6. **Twee /24's samen: 192.168.10.0 en 192.168.11.0.** Samen een /23 (255.255.254.0), wildcard 0.0.1.255. Bereik 192.168.10.0 t/m 192.168.11.255. Het derde octet 10 is even, dus de /23 begint op een geldige grens.
7. **Eén host 10.0.12.1.** Wildcard 0.0.0.0. Opdracht: `network 10.0.12.1 0.0.0.0 area 0`.

## Omgekeerd: wildcard naar prefix

`0.0.7.255`: 255 - 7 = 248 in het derde octet, dus masker 255.255.248.0, een /21. Met adres `10.8.0.0` is het bereik 10.8.0.0 t/m 10.8.7.255.

## Schrijf het netwerkadres

`172.16.33.0 0.0.15.255` matcht hetzelfde bereik als `172.16.32.0 0.0.15.255`, namelijk 172.16.32.0 t/m 172.16.47.255. Er worden alleen bits vergeleken waar het wildcard 0 is (33 = 00100001 en 15 = 00001111, dus alleen de bovenste vier bits tellen). Dat is verwarrend voor wie de configuratie later leest. Schrijf daarom altijd het netwerkadres: `172.16.32.0 0.0.15.255`.

## Toepassing bij EIGRP

```cisco change admin
configure terminal
router eigrp 100
 network 10.0.12.0 0.0.0.3
 network 192.168.10.0 0.0.0.255
end
```

```cisco safe
show ip protocols
show ip eigrp interfaces
```

## Veelvoorkomende fouten

- Subnetmasker in plaats van wildcard (`255.255.255.252`): geeft een heel andere, meestal te grote match.
- Een rekenfout bij het aftrekken: controleer met het bereik (eerste en laatste adres).
- Een niet-aaneengesloten wildcard gebruiken zonder dat dat nodig is.

## Controle achteraf

`show ip ospf interface brief` of `show ip eigrp interfaces` toont precies de interfaces die je bedoelde.
---
id: cisco-vlsm-lab-uitwerking
title: VLSM-uitwerking voor een Cisco-lab (stap voor stap)
category: cisco
subcategory: Routing
description: Een uitgewerkt VLSM-voorbeeld met 192.168.50.0/24 voor drie LAN's en twee point-to-point-links, met nagerekende subnetten, bereiken en bijbehorende interfaceconfiguratie.
kind: procedure
platform: Cisco IOS / IOS XE (ook Packet Tracer)
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, IPv4, VLSM]
tags: [vlsm, subnetting, variable length subnet mask, 192.168.50.0, /25, /26, /27, /30, ip-plan, lab, packet tracer, ccna, adresplan, hostbits, subnet berekenen]
wp: [B1-K2-W1, P2-K1-W1]
related: [vlan-subnetplan-vlsm, subnetting-cidr, cisco-wildcardmasker-berekenen-routing, cisco-routing-lab-topologie, cisco-route-summarization]
rights: Geen (planning); interface configuration voor het toepassen
status: general
errorcodes: []
source: RFC 4632 Classless Inter-domain Routing (CIDR) | https://www.rfc-editor.org/rfc/rfc4632 | official | niet live gecontroleerd (2026-12)
---

## Opdracht

Beschikbaar: `192.168.50.0/24`. Gevraagd:

| Netwerk | Aantal hosts nodig |
|---|---|
| LAN A | 100 |
| LAN B | 50 |
| LAN C | 25 |
| Link R1-R2 | 2 |
| Link R2-R3 | 2 |

## Aanpak

1. Sorteer van groot naar klein.
2. Bepaal per netwerk het aantal hostbits h waarvoor 2^h - 2 groter of gelijk is aan het aantal hosts.
3. Prefix = 32 - h. Wijs achter elkaar de volgende vrije blokken toe.

## Uitwerking

| Netwerk | Hosts | Hostbits | Prefix | Netwerkadres | Eerste host | Laatste host | Broadcast |
|---|---|---|---|---|---|---|---|
| LAN A | 100 | 7 (126) | /25 | 192.168.50.0 | .1 | .126 | .127 |
| LAN B | 50 | 6 (62) | /26 | 192.168.50.128 | .129 | .190 | .191 |
| LAN C | 25 | 5 (30) | /27 | 192.168.50.192 | .193 | .222 | .223 |
| Link R1-R2 | 2 | 2 (2) | /30 | 192.168.50.224 | .225 | .226 | .227 |
| Link R2-R3 | 2 | 2 (2) | /30 | 192.168.50.228 | .229 | .230 | .231 |

Gebruikt: 192.168.50.0 t/m 192.168.50.231. Vrij blijft 192.168.50.232 t/m 192.168.50.255 (24 adressen) voor groei.

Controle van de reeks: 128 + 64 + 32 + 4 + 4 = 232 adressen, dus het laatst gebruikte adres is nummer 231. Dat klopt met de tabel.

Subnetmaskers: /25 = 255.255.255.128, /26 = 255.255.255.192, /27 = 255.255.255.224, /30 = 255.255.255.252.

## Interfaceconfiguratie (voorbeeld R1)

```cisco change admin
configure terminal
hostname R1
interface GigabitEthernet0/0
 description LAN A
 ip address 192.168.50.1 255.255.255.128
 no shutdown
interface GigabitEthernet0/1
 description Link naar R2
 ip address 192.168.50.225 255.255.255.252
 no shutdown
end
```

R2 krijgt op de link `192.168.50.226/30` richting R1, `192.168.50.229/30` richting R3, en op zijn LAN-interface `192.168.50.129 255.255.255.192`. R3 krijgt `192.168.50.230/30` en op het LAN `192.168.50.193 255.255.255.224`.

## Wildcards voor network-opdrachten

| Netwerk | Wildcard |
|---|---|
| 192.168.50.0/25 | 0.0.0.127 |
| 192.168.50.128/26 | 0.0.0.63 |
| 192.168.50.192/27 | 0.0.0.31 |
| 192.168.50.224/30 | 0.0.0.3 |
| 192.168.50.228/30 | 0.0.0.3 |

## Controle

```cisco safe
show ip interface brief
show ip route connected
```

## Veelvoorkomende fouten

- Blokken overlappend toewijzen (bijvoorbeeld LAN B op 192.168.50.64): kies altijd het volgende vrije blok op de juiste grens.
- Een host-aantal inclusief netwerk- en broadcastadres vergeten: een /26 geeft 62 hosts, geen 64.
- Gateway op een netwerk- of broadcastadres zetten.

## Controle achteraf

`show ip route connected` toont per interface een verbonden route met de verwachte prefix, bijvoorbeeld `C 192.168.50.0/25`.
---
id: cisco-extended-ping-ios
title: Extended ping op Cisco IOS (bron, grootte, DF-bit)
category: cisco
subcategory: Routing
description: Hoe je met ping op Cisco IOS een bronadres, pakketgrootte en DF-bit instelt, welke tekens de uitvoer gebruikt en hoe je daarmee routing- en MTU-problemen vindt.
kind: command
platform: Cisco IOS / IOS XE
version: Interactieve vragen kunnen per versie licht verschillen
difficulty: gemiddeld
tech: [Cisco IOS, ICMP]
tags: [extended ping, ping source, ping size, df-bit, mtu test, repeat, timeout, ping tekens, !, ., u, retourroute, ping vanaf interface, ping ip, ping cisco]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-traceroute-ios-lezen, cisco-routing-ping-eenzijdig-retourroute, ping-tracert-pathping-traceroute, cisco-routing-diagnosepad]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS IP Routing en Network Management Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Basis

```cisco safe
ping 192.168.30.1
```

Zonder opties gebruikt de router als bronadres het adres van de uitgaande interface (bij 192.168.30.1 vanaf R1 is dat 10.0.12.1). Dat kan het resultaat bepalen, zie [cisco-routing-ping-eenzijdig-retourroute].

## Tekens in de uitvoer

| Teken | Betekenis |
|---|---|
| `!` | Antwoord ontvangen |
| `.` | Time-out, geen antwoord |
| `U` | Destination unreachable ontvangen |
| `N` | Network unreachable |
| `P` | Protocol unreachable |
| `M` | Kon niet fragmenteren (DF-bit gezet) |
| `&` | TTL verlopen |
| `?` | Onbekend pakkettype |

Voorbeeld:

```text output
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 192.168.30.1, timeout is 2 seconds:
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms
```

De eerste ping na een koude start kan één `.` geven doordat ARP nog moet worden opgelost; de volgende slagen.

## Eenregelige opties

```cisco safe
ping 192.168.30.1 source GigabitEthernet0/0
ping 192.168.30.1 repeat 100 size 1400
ping 192.168.30.1 size 1500 df-bit
```

- `source`: kies het bronadres via een interface (of IP-adres). Zo test je het pad zoals een client in LAN A het ziet.
- `repeat`: aantal pakketten.
- `size`: grootte in bytes.
- `df-bit`: zet het Don't Fragment-bit. Handig voor een MTU-test.

## Interactief (extended)

Typ `ping` en druk op Enter. IOS vraagt dan stap voor stap om de opties.

```cisco safe
ping
```

Voorbeelden van de vragen (ingekort): `Protocol [ip]`, `Target IP address`, `Repeat count [5]`, `Datagram size [100]`, `Timeout in seconds [2]`, `Extended commands [n]` (antwoord `y` voor meer opties), `Source address or interface`, `Set DF bit in IP header? [no]`.

## MTU testen

Een IP-pakket van 1500 bytes past op een Ethernet-link met MTU 1500. Met `size 1500 df-bit` test je dat het pad die grootte aankan. Komt een `M` terug, of blijft het stil terwijl kleinere pakketten wel slagen, dan zit er een kleinere MTU in het pad.

## Veelvoorkomende fouten

- Een ping zonder `source` interpreteren als bewijs dat een client het ook kan: de client heeft een ander bronadres.
- `.` zien en meteen een routingfout concluderen: ook een ACL die ICMP blokkeert of een firewall geeft `.`.
- De eerste `.` door ARP als storing zien.
- Een zeer groot `repeat` met grote `size` in productie: dat belast links onnodig.

## Controle achteraf

Voer dezelfde ping uit met en zonder `source`. Het verschil laat zien of het probleem aan het bronadres ligt.
---
id: cisco-traceroute-ios-lezen
title: traceroute op Cisco IOS uitvoeren en lezen
category: cisco
subcategory: Routing
description: Hoe traceroute op een Cisco-router werkt, hoe je de uitvoer leest (hops, sterretjes, !H, !N), hoe je het bronadres kiest en hoe je een routinglus herkent.
kind: command
platform: Cisco IOS / IOS XE
version: Uitvoer kan licht per versie verschillen
difficulty: gemiddeld
tech: [Cisco IOS, ICMP, UDP]
tags: [traceroute, hops, ttl, sterretjes, routinglus, !h, !n, !p, !a, tracert, pad bepalen, hop, source, extended traceroute, traceroute ios]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-extended-ping-ios, ping-tracert-pathping-traceroute, cisco-routing-diagnosepad, cisco-routing-ping-eenzijdig-retourroute]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS IP Routing en Network Management Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; voorbeeld illustratief
---

## Werking

Traceroute stuurt pakketten met oplopende TTL (1, 2, 3, ...). Elke router die de TTL op 0 zet, stuurt een ICMP-bericht terug. Zo ontstaat een lijst van hops. Op Cisco IOS stuurt traceroute standaard UDP-pakketten naar hoge poorten.

## Commando

```cisco safe
traceroute 192.168.30.1
```

Verwachte uitvoer (voorbeeld, labtopologie vanaf R1):

```text output
Type escape sequence to abort.
Tracing the route to 192.168.30.1
VRF info: (vrf in name/id, vrf out name/id)
  1 10.0.12.2 4 msec 4 msec 0 msec
  2 192.168.30.1 4 msec 4 msec 4 msec
```

Hop 1 is R2 (het adres aan de R1-kant). Hop 2 is de bestemming zelf, het LAN-adres van R3: de bestemming antwoordt als laatste, met het bestemmingsadres als bron.

## Tekens

| Teken | Betekenis |
|---|---|
| `*` | Geen antwoord binnen de time-out voor die poging |
| `!H` | Host unreachable |
| `!N` | Network unreachable |
| `!P` | Protocol unreachable |
| `!A` | Administratief verboden (bijvoorbeeld een ACL) |

## Extended traceroute

```cisco safe
traceroute
```

Met alleen `traceroute` volgt een interactief menu met onder meer het bronadres, het aantal probes en de maximale TTL. Gebruik het om een pad te testen vanaf een ander bronadres.

## Wat je ermee vindt

- **Waar het pad stopt**: de laatste hop die antwoordt. De volgende router mist een route of blokkeert.
- **Routinglus**: dezelfde twee adressen herhalen zich elke hop. Controleer routes en eventuele terugverwijzende statische routes.
- **Een hop met sterretjes maar daarna wel antwoorden**: die router antwoordt niet op ICMP of filtert; dat is niet altijd een fout.
- **Afwijkend pad**: de gekozen weg wijkt af van wat je verwacht, controleer de routingtabel met `show ip route`.

## Veelvoorkomende fouten

- Sterretjes zien en direct concluderen dat de router stuk is: een firewall of CoPP kan ICMP-antwoorden onderdrukken.
- Niet kijken naar het bronadres: het retourpad hoeft niet gelijk te zijn aan het heenpad.
- `traceroute` blijven herhalen zonder `show ip route` te lezen.

## Controle achteraf

Na de reparatie loopt de traceroute volledig naar de bestemming, met het pad dat in de routingtabel staat.
---
id: cisco-routing-ping-eenzijdig-retourroute
title: Ping werkt maar één kant op - retourroute en bronadres controleren
category: cisco
subcategory: Routing
description: Diagnose voor het veelvoorkomende probleem dat een ping van R1 naar een netwerk faalt terwijl de heenroute klopt, doordat het doelnetwerk geen route terug heeft naar het bronadres.
kind: troubleshooting
platform: Cisco IOS / IOS XE
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, Routing, ICMP]
tags: [ping faalt, retourroute, return route, asymmetrisch, bronadres, ping source, statische route ontbreekt, een kant, request timed out, geen route terug, routing troubleshooting, labfout]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-extended-ping-ios, cisco-traceroute-ios-lezen, cisco-routing-diagnosepad, cisco-statische-routes-default-route, cisco-routing-lab-topologie]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS IP Routing Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Symptoom

Op R1 is een statische route naar `192.168.30.0/24` ingesteld via R2, maar `ping 192.168.30.1` geeft alleen punten (`.....`). `show ip route 192.168.30.0` toont de route wel.

## Oorzaak

Een ping heeft twee richtingen. Het echo-verzoek bereikt R3, maar R3 moet het antwoord terugsturen naar het bronadres. Zonder `source` is dat het adres van de uitgaande interface van R1: `10.0.12.1`. Als R3 geen route heeft naar `10.0.12.0/30`, valt het antwoord weg.

## Diagnose

1. Controleer de heenroute op R1:

```cisco safe
show ip route 192.168.30.0
```

2. Kijk op R3 of hij een route heeft naar het bronadres van de ping:

```cisco safe
show ip route 10.0.12.1
```

Meldt R3 dat het netwerk niet in de tabel staat (en er is geen default route), dan is dat de oorzaak. R2 moet daarnaast een route hebben naar 192.168.30.0/24 (via 10.0.23.2); het netwerk `10.0.12.0/30` kent R2 als verbonden netwerk.

3. Vergelijk met en zonder bronadres:

```cisco safe
ping 192.168.30.1
ping 192.168.30.1 source GigabitEthernet0/0
```

## Oplossing

Geef R3 een route naar de netwerken van R1, of een default route richting R2.

```cisco change admin
configure terminal
ip route 0.0.0.0 0.0.0.0 10.0.23.1
end
```

Kies bij meer verkeer liever specifieke routes naar `10.0.12.0/30` en `192.168.10.0/24` via `10.0.23.1`. Zie [cisco-statische-routes-default-route].

## Controle achteraf

`ping 192.168.30.1` en `ping 192.168.30.1 source GigabitEthernet0/0` geven beide `!!!!!`. Met `traceroute` zie je de hops zoals verwacht.

## Les

Een route naar een bestemming is niet genoeg. Elke router op het pad moet ook een route terug hebben naar het bronadres. Bij een lab met statische routes is dit de meest voorkomende fout.
---
id: cisco-router-on-a-stick-troubleshooting
title: Router-on-a-stick troubleshooting (subinterfaces, trunk, native VLAN)
category: cisco
subcategory: Routing
description: Diagnosepad voor inter-VLAN-routing met subinterfaces - VLAN, encapsulation, trunk aan de switchkant, native VLAN en gateway van de clients.
kind: troubleshooting
platform: Cisco IOS / IOS XE (router en switch)
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, VLAN, 802.1Q]
tags: [router on a stick, subinterface, encapsulation dot1q, trunk, native vlan, inter-vlan, gateway, vlan routing, g0/0.10, show interfaces trunk, native vlan mismatch, cdp, geen routering tussen vlans]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-router-subinterfaces-inter-vlan, cisco-show-vlan-trunk-status, cisco-trunk-8021q-native-vlan, cisco-l2-troubleshooting-diagnosepad, cisco-layer3-switch-ip-routing-svi]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS configuratiehandleidingen (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; meldingstekst per versie controleren
---

## Symptoom

Clients in VLAN 10 kunnen hun eigen gateway niet pingen, of kunnen wel de gateway maar niet VLAN 20.

## Stappen

### 1. Router: staat de parent-interface aan

```cisco safe
show ip interface brief
```

Als `GigabitEthernet0/0` administratively down is, zijn alle subinterfaces down. Zet `no shutdown` op de parent-interface.

### 2. Router: subinterfaces correct

```cisco safe
show running-config interface GigabitEthernet0/0.10
```

Een correcte subinterface:

```text output
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
```

Het getal achter `encapsulation dot1Q` is het VLAN-ID. Wordt `ip address` zonder encapsulation ingesteld, dan weigert IOS dat met een melding dat IP-routing op een LAN-subinterface alleen is toegestaan als deze al bij een 802.1Q-VLAN hoort. Zet dus eerst `encapsulation`, dan het adres.

### 3. Switch: trunk naar de router

```cisco safe
show interfaces trunk
show vlan brief
```

De switchpoort naar de router moet een trunk zijn die de gebruikte VLAN's toestaat. De VLAN's moeten bestaan in de VLAN-database. Zie [cisco-show-vlan-trunk-status].

### 4. Native VLAN

Als de router een native VLAN gebruikt, moet dat op beide kanten hetzelfde zijn. Op de subinterface:

```cisco change admin
configure terminal
interface GigabitEthernet0/0.99
 encapsulation dot1Q 99 native
 ip address 192.168.99.1 255.255.255.0
end
```

Een native VLAN-verschil geeft op Cisco-apparaten met CDP een melding over een native-VLAN-mismatch in de logging.

### 5. Clients

```cisco safe
show ip route connected
```

Elk VLAN-subnet staat als `C` in de tabel met de subinterface als uitgang. Clients moeten het subinterface-adres als gateway hebben en in het juiste VLAN en subnet zitten.

## Veelvoorkomende fouten

- Parent-interface shutdown.
- `encapsulation dot1Q` met een verkeerd VLAN-ID.
- Switchpoort naar de router staat op access in plaats van trunk.
- VLAN staat niet in de toegestane lijst van de trunk of bestaat niet op de switch.
- Client-gateway wijst naar het verkeerde adres.
- Native VLAN-mismatch.

## Controle achteraf

Een ping vanaf een client in VLAN 10 naar de gateway en naar een client in VLAN 20 slaagt. `show ip route connected` toont beide VLAN-netwerken.
---
id: cisco-bgp-concept-uitleg
title: BGP - concept en kernbegrippen (alleen uitleg)
category: cisco
subcategory: Routing
description: Uitleg van BGP zonder configuratie - autonome systemen, eBGP en iBGP, buurrelaties via TCP 179, de belangrijkste attributen en het verschil met een IGP als OSPF.
kind: concept
platform: Cisco IOS / IOS XE (algemeen BGP-4)
version: Conceptueel; configuratie staat in het eBGP-artikel
difficulty: gevorderd
tech: [BGP, Routing]
tags: [bgp, border gateway protocol, autonomous system, as-nummer, ebgp, ibgp, tcp 179, path vector, as_path, local preference, med, next-hop, weight, prefix, internet routing, isp, private as, 64512, bgp-4]
wp: [P2-K1-W1, B1-K2-W2]
related: [cisco-ebgp-peering-prefixfilters, bgp-ospf-rip-routing-concepten, cisco-routingprotocollen-vergelijking, cisco-redistribute-concept, cisco-administrative-distance-metric]
rights: Geen (uitleg)
status: general
errorcodes: []
source: RFC 4271 A Border Gateway Protocol 4 (BGP-4) | https://www.rfc-editor.org/rfc/rfc4271 | official | niet live gecontroleerd (2026-12)
---

## Waarvoor BGP

BGP is het routingprotocol van het internet. Het wisselt routes uit tussen autonome systemen (AS): netwerken onder één beheer met één routingbeleid. Een IGP zoals OSPF of EIGRP zoekt binnen een AS het snelste pad. BGP kiest op beleid: welk pad willen we, op basis van afspraken en voorkeuren.

## Begrippen

| Begrip | Betekenis |
|---|---|
| AS-nummer | Identificatie van een autonoom systeem. Privé-AS-nummers (64512 t/m 65534 voor de 2-byte reeks) zijn voor intern gebruik. |
| eBGP | BGP tussen routers in verschillende AS'en. |
| iBGP | BGP tussen routers in hetzelfde AS. |
| Buur (peer) | Een BGP-router met wie je handmatig een sessie configureert. Er is geen automatische buurontdekking. |
| Prefix | Een netwerk met prefixlengte dat in BGP wordt geadverteerd. |
| Path vector | BGP houdt per route het pad van AS-nummers (AS_PATH) bij. Een route met het eigen AS in het pad wordt afgewezen om lussen te voorkomen. |

## Hoe het werkt

- BGP gebruikt TCP-poort 179 voor de sessie tussen twee buren. Het verkeer is dus unicast en gerouteerd.
- Berichttypen: Open, Update, Keepalive en Notification.
- Standaard administrative distance op Cisco: eBGP 20 en iBGP 200.
- Alleen netwerken die je expliciet adverteert of redistribueert komen in BGP. Dat is anders dan een IGP waarbij een `network`-opdracht een interface activeert.

## Belangrijke attributen (kort)

| Attribuut | Rol |
|---|---|
| AS_PATH | Lijst van AS'en; een korter pad is meestal beter. |
| NEXT_HOP | Het volgende adres om te bereiken. Bij iBGP blijft dit vaak het adres van de eBGP-buur. |
| LOCAL_PREF | Voorkeur binnen het eigen AS; hoger is beter. |
| MED | Suggestie aan een naburig AS welke ingang te gebruiken; lager is beter. |
| Weight | Cisco-eigen, alleen lokaal op de router; hoger is beter. |

> [!VERIFIEER] De volledige volgorde van het BGP-beslisproces is langer dan deze lijst. Raadpleeg de documentatie voor de exacte volgorde voordat je beleid ontwerpt.

## Statussen van een sessie

`Idle`, `Connect`, `Active`, `OpenSent`, `OpenConfirm` en `Established`. Pas bij `Established` worden routes uitgewisseld. In `show ip bgp summary` staat bij een werkende buur een aantal ontvangen prefixes, bij een niet-werkende buur de naam van de status.

## Wanneer wel en niet

- Wel: aansluiting op meerdere ISP's, eigen publieke IP-ruimte, groot ontwerp met beleidseisen.
- Niet: een klein kantoor met één uplink. Een statische default route is daar voldoende.

## Veelvoorkomende misvattingen

- "BGP vervangt OSPF." Ze vullen elkaar aan: een IGP binnen het AS, BGP tussen AS'en.
- "iBGP-routers hoeven niet onderling verbonden te zijn." Standaard moeten iBGP-routers onderling een sessie hebben (full mesh), tenzij een techniek zoals route-reflectors wordt gebruikt.

## Verder

Voor een configuratievoorbeeld zie [cisco-ebgp-peering-prefixfilters].
---
id: cisco-static-route-next-hop-exit-interface
title: Statische route - next hop, exit-interface of beide
category: cisco
subcategory: Routing
description: Het verschil tussen een statische route met alleen een next-hop-adres, alleen een uitgaande interface en beide, wat recursieve lookup is en welke vorm je op Ethernet gebruikt.
kind: concept
platform: Cisco IOS / IOS XE
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, Routing]
tags: [statische route, next hop, exit interface, recursieve lookup, fully specified static route, ip route, proxy arp, ethernet, point-to-point, directly connected, administrative distance 1, serial]
wp: [B1-K2-W1]
related: [cisco-statische-routes-default-route, cisco-floating-static-route, cisco-routingtabel-show-ip-route-lezen, arp-route-ip-neigh, cisco-administrative-distance-metric]
rights: Global configuration
status: practice
errorcodes: []
source: Cisco IOS IP Routing Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Drie vormen

```cisco change admin
configure terminal
ip route 192.168.30.0 255.255.255.0 10.0.12.2
ip route 192.168.30.0 255.255.255.0 GigabitEthernet0/1
ip route 192.168.30.0 255.255.255.0 GigabitEthernet0/1 10.0.12.2
end
```

Je zet er normaal maar één van in. Ze staan hier naast elkaar voor de vergelijking.

| Vorm | Wat de router doet |
|---|---|
| Alleen next-hop-adres | Zoekt zelf de uitgaande interface via een tweede lookup in de routingtabel (recursief). |
| Alleen exit-interface | Behandelt het netwerk als direct verbonden aan die interface. |
| Interface en next hop (fully specified) | Gebruikt precies deze interface en dit next hop, zonder aanvullende lookup. |

## Recursieve lookup

Bij `ip route 192.168.30.0 255.255.255.0 10.0.12.2` zoekt de router eerst de route voor 192.168.30.0. Het next hop is 10.0.12.2, dus zoekt de router daarna een route naar 10.0.12.2. Dat is de verbonden route `10.0.12.0/30` op `Gi0/1`. Valt die interface weg, dan verdwijnt de statische route uit de tabel omdat het next hop niet meer bereikbaar is. Dat gedrag is gewenst.

## Op Ethernet

Een statische route met alleen een exit-interface op Ethernet werkt in veel gevallen, maar de router moet dan voor elk bestemmingsadres een ARP-verzoek sturen, en de buur moet antwoorden met proxy ARP. Dat is onnodig belastend en kan fouten geven. Op een Ethernet-link is een next-hop-adres of de volledig gespecificeerde vorm de standaard.

Op een point-to-point-link (zoals een serial-link) is alleen een exit-interface prima.

## Administrative distance

Een statische route heeft standaard AD 1. Een route met alleen een exit-interface staat in de tabel met de tekst `is directly connected`; controleer de AD-weergave op jouw versie. Zie [cisco-administrative-distance-metric].

## Controle

```cisco safe
show ip route static
show running-config | include ip route
```

Verwachte uitvoer (voorbeeld):

```text output
S     192.168.30.0/24 [1/0] via 10.0.12.2
```

## Veelvoorkomende fouten

- Next-hop-adres dat niet in een verbonden netwerk ligt: de route verschijnt niet in de tabel.
- Alleen exit-interface op een Ethernet-segment met veel hosts: ARP-belasting.
- Een typfout in het next hop (bijvoorbeeld 10.0.12.3 in plaats van 10.0.12.2): de route staat in de tabel, maar het verkeer gaat naar een adres dat niet bestaat.

## Controle achteraf

`show ip route static` toont de route, `ping` naar het doelnetwerk slaagt en `traceroute` laat de verwachte eerste hop zien.
---
id: cisco-null0-route-discard
title: Null0-route - verkeer bewust weggooien en summary-routes veiligstellen
category: cisco
subcategory: Routing
description: Hoe je met een statische route naar Null0 verkeer weggooit, waarom dat bij route-summarization lussen voorkomt en hoe je het resultaat controleert.
kind: procedure
platform: Cisco IOS / IOS XE
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, Routing]
tags: [null0, discard route, blackhole, ip route null0, summary route, routinglus voorkomen, bogon, drop verkeer, no ip unreachables, null interface, statische route]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-route-summarization, cisco-statische-routes-default-route, cisco-redistribute-concept, cisco-routingtabel-show-ip-route-lezen]
rights: Global configuration
status: practice
errorcodes: []
source: Cisco IOS IP Routing Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Wat Null0 is

`Null0` is een virtuele interface die alle verkeer weggooit. Een statische route met `Null0` als uitgang is een route die pakketten voor dat netwerk stil laat vallen. Het werkt snel, omdat er geen ARP of next hop nodig is.

## Gebruik 1 - summary-route die lussen voorkomt

Stel dat een router het blok `10.10.0.0/16` samengevat naar buiten adverteert, terwijl alleen `10.10.1.0/24` en `10.10.2.0/24` echt bestaan. Pakketten voor `10.10.9.5` komen toch bij deze router. Zonder specifiekere route stuurt hij ze via een default route terug naar de uplink, waar ze weer teruggestuurd worden: een lus. Met een Null0-route worden ze weggegooid.

```cisco change admin
configure terminal
ip route 10.10.0.0 255.255.0.0 Null0
end
```

De specifiekere routes (`/24`) winnen door longest prefix match, zie [cisco-longest-prefix-match]. Alleen verkeer zonder specifiekere route valt in het gat.

## Gebruik 2 - bekende ongewenste netwerken blokkeren

Verkeer naar een netwerk dat nergens bereikbaar hoort te zijn kan worden weggegooid in plaats van naar de uplink te lopen.

```cisco change admin
configure terminal
ip route 198.51.100.0 255.255.255.0 Null0
end
```

## Controle

```cisco safe
show ip route static
show ip route 10.10.9.5
```

Verwachte uitvoer (voorbeeld):

```text output
S     10.10.0.0/16 is directly connected, Null0
```

## Optioneel

Standaard kan de router een ICMP-melding terugsturen voor weggegooide pakketten. Wil je dat niet:

```cisco change admin
configure terminal
interface Null0
 no ip unreachables
end
```

## Veelvoorkomende fouten

- Een Null0-route voor een breder blok dan bedoeld (bijvoorbeeld `10.0.0.0/8` terwijl onderdelen van dat blok via een ander pad bereikt worden): zonder specifiekere routes verdwijnt dat verkeer.
- Een default route naar Null0 (`0.0.0.0/0`) laten staan: alle verkeer zonder specifiekere route valt weg.
- Vergeten dat de route in de routingtabel blijft staan, ook als de bijbehorende netwerken verdwijnen. Dat is bedoeld voor summary-gebruik.

## Controle achteraf

Een ping naar een adres in het gat (bijvoorbeeld `10.10.9.5`) vanaf een andere router geeft geen lus: `traceroute` toont dat het pakket bij deze router stopt.
---
id: cisco-ecmp-load-sharing
title: Equal-cost multipath (ECMP) en lastverdeling in de routingtabel
category: cisco
subcategory: Routing
description: Hoe meerdere gelijkwaardige routes naast elkaar in de routingtabel komen, hoe maximum-paths werkt, hoe je het in show ip route ziet en hoe CEF verkeer verdeelt.
kind: concept
platform: Cisco IOS / IOS XE
version: Standaardwaarde van maximum-paths verschilt per platform en versie
difficulty: gevorderd
tech: [Cisco IOS, OSPF, EIGRP, Routing]
tags: [ecmp, equal cost, load balancing, load sharing, maximum-paths, cef, per-destination, traffic share count, meerdere paden, redundante paden, variance, unequal cost, statische routes]
wp: [B1-K2-W2, P2-K1-W1]
related: [cisco-ospf-cost-reference-bandwidth, cisco-eigrp-metric-concept, cisco-show-ip-protocols-lezen, cisco-routingtabel-show-ip-route-lezen, cisco-administrative-distance-metric]
rights: Router configuration
status: practice
errorcodes: []
source: Cisco IOS IP Routing Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; uitvoer en standaardwaarden per versie controleren
---

## Wat ECMP is

Heeft een router voor dezelfde bestemming meerdere routes met precies dezelfde AD en metric, dan kan hij ze allemaal in de routingtabel zetten en verkeer verdelen. Dat heet equal-cost multipath.

Voor OSPF gelden gelijke totale cost, voor EIGRP gelijke metric. Voor statische routes: twee routes voor hetzelfde prefix met dezelfde AD naar verschillende next hops.

## Voorbeeld in de tabel

Illustratief, met een extra router R4 die niet in het standaardlab staat:

```text output
Routing entry for 192.168.40.0/24
  Known via "ospf 1", distance 110, metric 2, type intra area
  Routing Descriptor Blocks:
  * 10.0.12.2, from 2.2.2.2, 00:05:00 ago, via GigabitEthernet0/1
      Route metric is 2, traffic share count is 1
    10.0.14.2, from 4.4.4.4, 00:05:00 ago, via GigabitEthernet0/2
      Route metric is 2, traffic share count is 1
```

Twee next hops met gelijke metric: de router verdeelt verkeer over beide. De `*` markeert het pad dat voor het volgende pakket wordt gebruikt bij sommige verdelingsmethoden.

## Hoeveel paden

```cisco safe
show ip protocols
```

Onder `Maximum path` staat het aantal paden dat het protocol mag installeren. Aanpassen kan met `maximum-paths` onder het routingproces:

```cisco change admin
configure terminal
router ospf 1
 maximum-paths 2
end
```

Met `maximum-paths 1` schakel je lastverdeling uit.

## Hoe wordt verkeer verdeeld

Op de meeste Cisco-platformen gebruikt CEF standaard verdeling per bestemming (of per flow): pakketten van dezelfde stroom nemen hetzelfde pad. Dat voorkomt dat pakketten van één verbinding in een andere volgorde aankomen. Het gevolg is dat de verdeling niet altijd gelijk is: weinig grote stromen verdelen ongelijk.

## Ongelijke paden

OSPF verdeelt niet over paden met een ongelijke cost. EIGRP kan dat wel, met de instelling `variance`. Dat is een geavanceerd onderwerp; gebruik het alleen met kennis van de feasibility-voorwaarde uit [cisco-eigrp-metric-concept].

## Veelvoorkomende fouten

- Aannemen dat er verdeling is terwijl de metrics net verschillen: dan staat er maar één pad.
- Aannemen dat de verdeling exact 50/50 is: dat is niet zo bij weinig stromen.
- `maximum-paths` hoger zetten dan het platform ondersteunt.
- Asymmetrisch verkeer (heen via pad A, terug via pad B) niet verwachten bij stateful firewalls in het pad.

## Controle achteraf

`show ip route <prefix>` toont de verwachte aantallen next hops en `traceroute` vanaf verschillende bronnen laat verschillende paden zien.
---
id: cisco-clear-commandos-routing-gevolgen
title: clear-commando's voor routing - wat doen ze en welke impact hebben ze
category: cisco
subcategory: Routing
description: Overzicht van clear ip route, clear ip ospf process, clear ip eigrp neighbors en clear ip bgp met de impact op het netwerk, zodat je ze veilig gebruikt.
kind: reference
platform: Cisco IOS / IOS XE
version: Algemeen; exacte vragen en meldingen per versie
difficulty: gevorderd
tech: [Cisco IOS, OSPF, EIGRP, BGP]
tags: [clear ip route, clear ip ospf process, clear ip ospf counters, clear ip eigrp neighbors, clear ip bgp, soft reset, hard reset, adjacency reset, routingtabel leegmaken, storing veroorzaken, onderhoudsvenster]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-ospf-router-id-instellen, cisco-ospf-dr-bdr-verkiezing, cisco-ospf-neighbor-troubleshooting, cisco-routing-diagnosepad]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS IP Routing Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Waarom aandacht

Clear-commando's lossen soms een probleem op (een route die niet ververst, een router-id die moet veranderen) maar kunnen op een productierouter korte of langere uitval veroorzaken. Gebruik ze bewust, bij voorkeur in een onderhoudsvenster, en noteer wat je deed.

## Overzicht

| Commando | Wat het doet | Impact |
|---|---|---|
| `clear ip route *` | Leegt de hele routingtabel; protocollen vullen hem opnieuw | Kort tot langer verlies van routes, afhankelijk van protocol en netwerkgrootte |
| `clear ip route 192.168.30.0` | Verwijdert alleen die route | Klein |
| `clear ip ospf process` | Herstart het OSPF-proces, alle adjacencies gaan opnieuw op | Alle OSPF-buren vallen tijdelijk weg |
| `clear ip ospf counters` | Zet tellers op nul | Geen uitval |
| `clear ip eigrp neighbors` | Reset EIGRP-buren | Buren komen opnieuw op; routes verdwijnen tijdelijk |
| `clear ip bgp *` | Reset alle BGP-sessies (hard reset) | Alle BGP-routes vervallen tijdelijk; bij internetroutering kan dit ingrijpend zijn |

> [!WAARSCHUWING] Op een router met veel BGP-routes of in een groot OSPF-domein kan een hard reset veel verkeer verstoren en CPU belasten. Doe dit niet op productie zonder afspraak.

## Voorbeelden

Alleen tellers wissen (geen uitval):

```cisco change admin
clear ip ospf counters
```

Eén route verversen:

```cisco danger admin
clear ip route 192.168.30.0
```

Alle OSPF-buren herstarten (bijvoorbeeld na een router-id-wijziging):

```cisco danger admin
clear ip ospf process
```

## Veiliger alternatieven

- Kijk eerst met `show`-commando's of het probleem echt in de tabel zit.
- Bij BGP bestaat een zachtere variant (soft reset) die geen sessies verbreekt; controleer de exacte syntaxis voor jouw versie voordat je het gebruikt.
- Bij een router-id-wijziging: plan de herstart in een venster.

## Controle achteraf

Na een clear: controleer `show ip ospf neighbor` of `show ip eigrp neighbors`, en `show ip route` voor de verwachte routes. Meet hoe lang het herstel duurde en noteer dat.

## Veelvoorkomende fouten

- `clear ip route *` gebruiken als eerste reactie op elk probleem.
- Een clear uitvoeren terwijl je extern verbonden bent via een route die daardoor wegvalt, waarna je de router niet meer bereikt.
- Geen back-up van de configuratie voor je begint, zie [cisco-configuratie-opslaan-back-uppen].
---
id: cisco-ospf-debug-adjacency
title: OSPF debuggen met debug ip ospf adj en hello (voorzichtig gebruiken)
category: cisco
subcategory: Routing
description: Hoe je met debug ip ospf adj en debug ip ospf hello de reden van een mislukte adjacency vindt, hoe je de belasting beperkt en hoe je debugging weer uitzet.
kind: procedure
platform: Cisco IOS / IOS XE
version: Meldingstekst in debug-uitvoer verschilt per versie
difficulty: gevorderd
tech: [Cisco IOS, OSPFv2, Troubleshooting]
tags: [debug ip ospf adj, debug ip ospf hello, undebug all, terminal monitor, show debugging, mismatch, adjacency debug, ospf debug, adjchg, logging, cpu belasting]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-ospf-neighbor-troubleshooting, cisco-ospf-authentication-md5, cisco-ospf-hello-dead-timers, cisco-logging-klok-ntp, cisco-terminal-tips-pipes-do]
rights: Privileged EXEC
status: unverified
errorcodes: []
source: Cisco IOS Debug Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; exacte debug-regels per versie controleren
---

## Wanneer

Gebruik debug alleen als show-commando's de oorzaak niet tonen, en bij voorkeur op een router met lage belasting of in een onderhoudsvenster. Debug-uitvoer belast de CPU; op een drukke router kan dat de router zelf verstoren.

> [!WAARSCHUWING] Zet debugging na afloop altijd uit. Op een router met veel OSPF-verkeer kan `debug ip ospf hello` zeer veel uitvoer geven.

## Stappen

Bij een verbinding via telnet of SSH moet je de debug-uitvoer naar je sessie sturen:

```cisco change admin
terminal monitor
```

Adjacency-gebeurtenissen:

```cisco change admin
debug ip ospf adj
```

Hello-pakketten (veel uitvoer):

```cisco change admin
debug ip ospf hello
```

Overzicht van wat aanstaat:

```cisco safe
show debugging
```

Alles uitzetten:

```cisco change admin
undebug all
```

## Wat je ziet

De uitvoer meldt gebeurtenissen per interface en buur. Zoek naar meldingen over:

- verschillen in hello-parameters (hello-, dead-interval, subnetmasker, area);
- authenticatiefouten;
- statusovergangen van de buur;
- problemen in de fase waarin de database wordt uitgewisseld, zoals een MTU-verschil.

> [!VERIFIEER] De exacte tekst van debug-regels verschilt per IOS-versie. Gebruik de uitvoer als wijzer naar de oorzaak en controleer die daarna met `show ip ospf interface` en `show running-config`.

Zonder debug zie je statuswijzigingen ook in het log, met meldingen van de vorm `%OSPF-5-ADJCHG` (bijvoorbeeld van `LOADING` naar `FULL`, of van `FULL` naar `DOWN` na het verlopen van de dead-timer). Controleer of logging aan staat, zie [cisco-logging-klok-ntp].

## Veelvoorkomende fouten

- Debug aan laten staan.
- `debug ip ospf hello` op een router met veel interfaces.
- Geen `terminal monitor` op een vty-sessie en daarom niets zien.
- Alleen debug lezen en niet de configuratie vergelijken met de buur.

## Controle achteraf

`show debugging` meldt dat er geen debugging aanstaat en `show ip ospf neighbor` toont de gewenste status.
---
id: cisco-routing-oefenopdrachten-lab
title: Routing-oefenopdrachten voor het Cisco-lab (CCNA-niveau)
category: cisco
subcategory: Routing
description: Zes oefenopdrachten op de drie-routers-labtopologie - statisch, default route, OSPF, cost, floating static en een fout-zoek-oefening - met verwachte resultaten en controlepunten.
kind: template
platform: Cisco IOS / IOS XE of Packet Tracer
version: Labopdrachten; interfacenamen aanpassen aan het model
difficulty: gemiddeld
tech: [Cisco IOS, Routing, Lab]
tags: [oefenopdrachten, lab, ccna, routing oefenen, packet tracer, statische routes, ospf lab, cost, floating static, fouten zoeken, opdrachten, oefening, examen voorbereiding]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-routing-lab-topologie, cisco-statische-routes-default-route, cisco-ospfv2-single-area-config, cisco-ospf-cost-reference-bandwidth, cisco-floating-static-route, cisco-routing-diagnosepad]
rights: Privileged EXEC en global configuration op labapparatuur
status: practice
errorcodes: []
source: Cisco Packet Tracer en IOS-documentatie (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd; opdrachten zijn eigen oefenmateriaal
---

## Uitgangspunt

Gebruik de topologie en het IP-plan uit [cisco-routing-lab-topologie]. Alle interfaces zijn GigabitEthernet en de basisconfiguratie (adressen, `no shutdown`) staat erin. Werk op een lab of in Packet Tracer, nooit op productieapparatuur.

## Opdracht 1 - Statische routes

Configureer op elke router statische routes naar alle netwerken die hij niet direct kent.

Controle:

- R1 heeft een `S`-route naar `192.168.20.0/24`, `192.168.30.0/24` en `10.0.23.0/30`.
- `ping 192.168.30.1 source GigabitEthernet0/0` op R1 slaagt.
- Zie [cisco-statische-routes-default-route].

## Opdracht 2 - Default routes

Verwijder de specifieke routes op R1 en R3 en vervang ze door een default route richting R2. Laat R2 specifieke routes naar `192.168.10.0/24` en `192.168.30.0/24` houden.

Controle: `show ip route` op R1 toont `Gateway of last resort` en `S* 0.0.0.0/0`. Ping tussen alle LAN's blijft werken.

## Opdracht 3 - OSPF

Verwijder alle statische routes. Configureer OSPF proces 1, area 0, router-id `1.1.1.1`, `2.2.2.2`, `3.3.3.3` en zet de LAN-interfaces passief.

Controle:

- `show ip ospf neighbor` toont op R2 twee buren in `FULL`.
- `show ip route ospf` op R1 toont drie `O`-routes (LAN B, LAN C en `10.0.23.0/30`).
- Met alle links op Gigabit en de standaard referentie is de metric naar `192.168.30.0/24` gelijk aan 3, dus `[110/3]`.

## Opdracht 4 - Cost aanpassen

Zet `auto-cost reference-bandwidth 10000` op alle routers. Voorspel de metrics vooraf.

Verwachte uitkomst op R1: `192.168.20.0/24` en `10.0.23.0/30` hebben `[110/20]` en `192.168.30.0/24` heeft `[110/30]`. Zie [cisco-ospf-cost-reference-bandwidth].

## Opdracht 5 - Floating static

Voeg een extra link toe (bijvoorbeeld R1 naar R3) met een eigen /30. Maak een statische route met een hogere AD die alleen actief wordt als het OSPF-pad wegvalt. Test door de R1-R2-link uit te zetten en `show ip route` te lezen. Zie [cisco-floating-static-route].

## Opdracht 6 - Fouten zoeken

Laat een medestudent of leerkracht vijf fouten in je lab zetten, bijvoorbeeld: verschillende area, hello-interval, een shutdown-interface, een verkeerd subnetmasker en een passieve uplink. Vind ze met `show ip ospf neighbor`, `show ip ospf interface` en [cisco-ospf-neighbor-troubleshooting].

## Veelvoorkomende fouten

- Starten met OSPF terwijl statische routes nog actief zijn: de statische route (AD 1) wint van OSPF (AD 110) en je ziet geen `O`-routes. Haal ze eerst weg.
- Vergeten dat Packet Tracer afwijkende interfacenamen en soms andere uitvoer toont.

## Controle achteraf

Elke opdracht is af als de genoemde `show`-uitvoer klopt en een ping tussen de LAN's slaagt.
---
id: cisco-extended-ping-traceroute
title: Ping en traceroute combineren - werkwijze om een pad te testen
category: cisco
subcategory: Routing
description: Een vaste werkwijze om met ping, extended ping en traceroute op een Cisco-router te bepalen waar een verbinding stukloopt, met de volgorde van tests en de conclusies per uitkomst.
kind: procedure
platform: Cisco IOS / IOS XE
version: Algemeen
difficulty: gemiddeld
tech: [Cisco IOS, ICMP]
tags: [ping, traceroute, extended ping, werkwijze, pad testen, connectiviteit, hop voor hop, bronadres, diagnose, verbinding testen, cisco ping traceroute]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-extended-ping-ios, cisco-traceroute-ios-lezen, cisco-routing-ping-eenzijdig-retourroute, cisco-routing-diagnosepad, ping-tracert-pathping-traceroute]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS IP Routing en Network Management Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd
---

## Doel

Een vaste volgorde voorkomt dat je willekeurig commando's probeert. Details per commando staan in [cisco-extended-ping-ios] en [cisco-traceroute-ios-lezen].

## Werkwijze

1. **Eigen interface en buur.** Ping het eigen interface-adres en daarna het adres van de directe buur.

```cisco safe
ping 10.0.12.1
ping 10.0.12.2
```

Slaagt de buur niet, dan zit het probleem in laag 1 of 2 of in de adressering, niet in routing.

2. **Verste bestemming met het juiste bronadres.** Test zoals de client het ziet.

```cisco safe
ping 192.168.30.1 source GigabitEthernet0/0
```

3. **Alleen als stap 2 faalt: traceroute.** Het pad stopt bij de laatste hop die antwoordt.

```cisco safe
traceroute 192.168.30.1
```

4. **Routingtabel op de laatste hop.** Kijk daar of er een route naar de bestemming is en of er een route terug is naar het bronadres.

```cisco safe
show ip route 192.168.30.1
show ip route 192.168.10.1
```

## Conclusies per uitkomst

| Uitkomst | Betekenis |
|---|---|
| Ping naar buur faalt | Laag 1/2, adressering of ACL |
| Ping naar verre bestemming faalt, traceroute stopt bij hop N | Hop N of de hop erna mist een route, of filtert |
| Ping zonder `source` faalt, mét `source` slaagt | Het standaard bronadres heeft geen retourroute |
| Ping slaagt, grote pakketten niet | MTU-probleem, test met `size` en `df-bit` |
| `U` of `!H` in uitvoer | Een router meldt onbereikbaar: kijk bij die router |

## Veelvoorkomende fouten

- Direct naar de verste bestemming pingen en de uitkomst niet kunnen plaatsen.
- Niet noteren welke tests werden gedaan en met welk bronadres.

## Controle achteraf

Herhaal stap 2 na de reparatie. Noteer de oorzaak en de oplossing in het ticket.
