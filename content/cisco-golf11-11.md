---
id: cisco-bandwidth-delay-interfacecommando
title: De commando's bandwidth en delay op Cisco-interfaces: invloed op routing en QoS
category: cisco
subcategory: routing
description: De commando's bandwidth en delay stellen geen snelheid in, maar sturen wel de berekeningen van OSPF, EIGRP en QoS.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, OSPF, EIGRP, QoS]
tags: [cisco, bandwidth, delay, ospf-cost, eigrp-metric, qos, show interfaces]
wp: [B1-K1-W2, P2-K1-W1]
status: general
source: Cisco IOS Interface and Hardware Component Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt wat `bandwidth` en `delay` wel en niet doen, zodat je routes en QoS gericht beïnvloedt zonder te denken dat je de lijnsnelheid aanpast.

## Wat het is

Beide commando's zetten een logische waarde op de interface. Het verkeer gaat er niet sneller of trager door. De fysieke snelheid regel je met `speed` (waar de hardware dat ondersteunt), en begrenzen doe je met shaping of policing.

| Commando | Eenheid | Gebruikt door |
|---|---|---|
| `bandwidth <waarde>` | kbit/s | OSPF-cost, EIGRP-metric, QoS-percentages, load in `show interfaces` |
| `delay <waarde>` | tientallen microseconden | EIGRP-metric |

`delay 100` betekent dus 1000 microseconden.

## Invloed per functie

- OSPF berekent de cost als reference-bandwidth gedeeld door de interfacebandbreedte. Een handmatige `ip ospf cost` gaat daarboven.
- EIGRP gebruikt standaard de laagste bandbreedte op het pad en de som van alle delays.
- EIGRP beperkt zijn eigen verkeer standaard tot 50 procent van de ingestelde bandwidth. Een veel te lage waarde kan de convergentie vertragen.
- In een policy-map rekent `bandwidth percent` of `priority percent` met de bandbreedte van de interface.

Wil je alleen een EIGRP-route minder aantrekkelijk maken, pas dan bij voorkeur `delay` aan. Dat raakt QoS en OSPF niet.

## Instellen

Stel dat een providerlijn van 100 Mbit/s op een gigabitpoort is aangesloten:

```cisco change
configure terminal
interface GigabitEthernet0/0
 description WAN 100 Mbit
 bandwidth 100000
 delay 100
end
```

## Voorbeeld

```text output
R1# show interfaces GigabitEthernet0/0 | include BW|load
  MTU 1500 bytes, BW 100000 Kbit/sec, DLY 1000 usec,
     reliability 255/255, txload 12/255, rxload 40/255
```

De waarden `txload` en `rxload` zijn een breuk van de ingestelde bandwidth. Een foute waarde geeft dus ook een misleidend beeld van de belasting.

## Controle achteraf

```cisco safe
show interfaces GigabitEthernet0/0
show ip ospf interface GigabitEthernet0/0
show ip eigrp topology
show ip route
```

Controleer of `BW` en `DLY` de bedoelde waarden tonen, of de OSPF-cost klopt en of de routetabel het verwachte pad kiest. Pas de waarden bij voorkeur aan beide kanten van de link aan, omdat elke router zijn eigen uitgaande interface meerekent.

---
id: cisco-carrier-delay-link-debounce
title: carrier-delay en link debounce: hoe snel een Cisco-poort down meldt
category: cisco
subcategory: switching
description: Met carrier-delay of link debounce bepaal je hoe lang een interface wacht voordat een linkonderbreking aan het systeem wordt doorgegeven.
kind: reference
platform: Cisco IOS / IOS XE / NX-OS (afhankelijk van platform)
difficulty: gevorderd
tech: [Cisco IOS, NX-OS, Ethernet]
tags: [cisco, carrier-delay, link debounce, link flap, convergentie, interface, dampening]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco Interface and Hardware Component Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je kiest bewust tussen snel reageren op een kabelbreuk en het negeren van heel korte onderbrekingen.

## Werking

Valt het signaal weg, dan meldt de interface dat niet altijd meteen. Gedurende de wachttijd blijft de poort voor routing en switching gewoon up. Komt het signaal binnen die tijd terug, dan merken de hogere lagen niets.

| Korte wachttijd | Lange wachttijd |
|---|---|
| Snelle omschakeling naar het reservepad | Korte haperingen worden onderdrukt |
| Meer meldingen en herberekeningen bij een flappende link | Verkeer gaat langer verloren bij een echte breuk |

Welk commando bestaat, hangt af van het platform:

| Commando | Waar je het meestal vindt | Eenheid |
|---|---|---|
| `carrier-delay <seconden>` | Router-interfaces en diverse IOS XE-platforms | seconden |
| `carrier-delay msec <ms>` | Idem | milliseconden |
| `link debounce time <ms>` | NX-OS en sommige modulaire Catalyst-switches | milliseconden |

Controleer met `?` op de interface wat jouw model ondersteunt, en welke standaardwaarde en minimumwaarde gelden.

## Instellen

```cisco change
configure terminal
interface GigabitEthernet0/0
 carrier-delay msec 500
end
```

Op NX-OS:

```cisco change
configure terminal
interface Ethernet1/1
 link debounce time 500
end
```

## Aandachtspunten

- Zet de waarde niet blind op nul: een slechte patchkabel of transceiver kan dan een reeks routingwijzigingen veroorzaken.
- Een link die blijft flappen los je niet op met een langere wachttijd. Zoek de fysieke oorzaak en bekijk de foutentellers.
- Voor snelle detectie van een uitgevallen buur achter een tussenliggende switch helpt carrier-delay niet, omdat de eigen link dan up blijft. Daarvoor gebruik je BFD of kortere protocoltimers.

## Voorbeeld

```text output
%LINK-3-UPDOWN: Interface GigabitEthernet0/0, changed state to down
%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/0, changed state to down
```

Deze meldingen verschijnen pas nadat de wachttijd is verlopen.

## Controle achteraf

```cisco safe
show running-config interface GigabitEthernet0/0
show interfaces GigabitEthernet0/0
show logging
```

Op NX-OS toont `show interface debounce` de waarden per poort. Test in een onderhoudsvenster door de kabel los te nemen en de tijdstempels in de log en het gedrag van de routetabel te vergelijken.

---
id: cisco-arp-tabel-show-ip-arp
title: ARP-tabel op Cisco IOS: show ip arp, arp timeout en Incomplete-entries
category: cisco
subcategory: troubleshooting
description: Hoe je de ARP-cache van een Cisco-router of Layer 3-switch leest en gebruikt bij verbindingsproblemen.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: beginner
tech: [Cisco IOS, ARP, IPv4]
tags: [cisco, arp, show ip arp, incomplete, arp timeout, mac-adres, troubleshooting]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Cisco IOS IP Addressing Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je controleert met de ARP-tabel of het apparaat het MAC-adres van een host of next hop kent, en herleidt daaruit op welke laag de storing zit.

## De tabel lezen

```cisco safe
show ip arp
show ip arp 10.10.10.20
show ip arp GigabitEthernet0/1
```

```text output
R1# show ip arp
Protocol  Address       Age (min)  Hardware Addr   Type  Interface
Internet  10.10.10.1            -  0011.2233.4401  ARPA  GigabitEthernet0/1
Internet  10.10.10.20          12  0050.56aa.1b2c  ARPA  GigabitEthernet0/1
Internet  10.10.10.30           0  Incomplete      ARPA
```

| Wat je ziet | Betekenis |
|---|---|
| Age `-` | Adres van de router zelf |
| Age in minuten | Tijd sinds de entry voor het laatst is ververst |
| `Incomplete` | Er is een ARP-request verstuurd, maar geen antwoord ontvangen |
| Adres ontbreekt | Het apparaat heeft nog niet geprobeerd het adres te bereiken |

## Incomplete onderzoeken

1. Controleer of de host aanstaat en het juiste IP-adres en subnetmasker heeft.
2. Controleer de poortstatus en het VLAN: `show vlan brief` en `show interfaces trunk` op de switch.
3. Kijk of de switch het MAC-adres van de host leert met `show mac address-table`.
4. Controleer of het subnet op de router klopt met `show ip interface`.

Een host met een firewall die ping blokkeert, beantwoordt ARP normaal gesproken wel. Een complete ARP-entry met een mislukte ping wijst dus eerder op filtering of routing in de host.

## arp timeout

Cisco IOS bewaart een entry standaard 4 uur (14400 seconden). Per interface pas je dat aan:

```cisco change
configure terminal
interface Vlan10
 arp timeout 1800
end
```

Een kortere waarde geeft meer ARP-verkeer en CPU-belasting. Op switches kan het helpen om de ARP-timeout af te stemmen op de aging-tijd van de MAC-tabel.

## Entry wissen

> [!WARNING] Wissen dwingt het apparaat opnieuw te leren en kan kort verkeer verstoren. Doe dit op een druk core-apparaat niet zonder reden.

```cisco danger
clear arp-cache
```

## Controle achteraf

```cisco safe
show ip arp 10.10.10.20
show mac address-table address 0050.56aa.1b2c
ping 10.10.10.20
```

De entry moet een MAC-adres tonen, de switch moet dat adres op de verwachte poort zien en het MAC-adres moet bij het juiste apparaat horen. Wisselt het adres steeds, zoek dan naar een dubbel IP-adres.

---
id: cisco-ip-unnumbered-point-to-point
title: ip unnumbered op Cisco: point-to-point-links zonder eigen subnet
category: cisco
subcategory: routing
description: Met ip unnumbered leent een interface het IPv4-adres van een andere interface, zodat een point-to-point-link geen eigen subnet nodig heeft.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IPv4, OSPF]
tags: [cisco, ip unnumbered, loopback, point-to-point, ospf, adressering, serial]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Cisco IOS IP Addressing Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je configureert een point-to-point-link die het adres van een loopback gebruikt en weet wat dat voor routing en beheer betekent.

## Wanneer wel en niet

Bij `ip unnumbered` verstuurt de interface IP-pakketten met het geleende adres als bron. Dat werkt op echte point-to-point-interfaces, zoals serial-links met HDLC of PPP en veel tunnelinterfaces. Op Ethernet is de ondersteuning beperkt en versieafhankelijk.

Valt de geleende interface uit, dan kan de unnumbered link geen IP meer verwerken. Daarom leen je van een loopback, die niet door een kabelbreuk down gaat.

## Stappen

Op R1 (R2 gebruikt loopback `10.255.0.2`):

```cisco change
configure terminal
interface Loopback0
 ip address 10.255.0.1 255.255.255.255
 ip ospf 1 area 0
exit
interface Serial0/0/0
 ip unnumbered Loopback0
 ip ospf 1 area 0
 no shutdown
end
```

Gebruik je geen OSPF, dan wijs je statische routes naar de uitgaande interface:

```cisco change
configure terminal
ip route 192.168.20.0 255.255.255.0 Serial0/0/0
end
```

## Gevolgen

| Onderwerp | Effect |
|---|---|
| Adresgebruik | Geen /30 of /31 per link nodig |
| Testen | Je kunt de linkinterface niet apart pingen; je pingt het loopbackadres |
| Traceroute | Meerdere links kunnen met hetzelfde adres verschijnen |
| OSPF | Beide kanten moeten hetzelfde netwerktype (point-to-point) gebruiken |

## Voorbeeld

```text output
R1# show ip interface Serial0/0/0
Serial0/0/0 is up, line protocol is up
  Interface is unnumbered. Using address of Loopback0 (10.255.0.1/32)
```

## Veelvoorkomende fouten

- De loopback heeft nog geen adres of staat administratief uit.
- Eén kant is unnumbered en de andere kant genummerd, waardoor routing niet goed samenwerkt.
- De loopback wordt niet in OSPF opgenomen, zodat de buur het adres niet leert.

## Controle achteraf

```cisco safe
show ip interface brief
show ip ospf neighbor
show ip route
ping 10.255.0.2 source Loopback0
```

De OSPF-buur moet de status FULL bereiken, het loopbackadres van de overkant moet als `/32` in de routetabel staan en de ping moet slagen.

---
id: cisco-ip-dns-server-router-forwarder
title: Een Cisco-router als DNS-forwarder gebruiken met ip dns server
category: cisco
subcategory: diensten
description: Laat clients namen opvragen bij de router, die onbekende namen doorstuurt en lokale hostrecords zelf beantwoordt.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, DNS, DHCP]
tags: [cisco, ip dns server, dns forwarder, ip name-server, ip host, dhcp, open resolver]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Cisco IOS IP Addressing DNS Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een klein netwerk beantwoordt de router de DNS-vragen van clients en kent hij daarnaast enkele lokale namen.

## Router configureren

`192.0.2.53` staat hier voor de DNS-server van je provider of organisatie.

```cisco change
configure terminal
ip domain lookup
ip name-server 192.0.2.53
ip dns server
ip host printer.lab.local 10.10.10.50
ip host nas.lab.local 10.10.10.60
end
```

| Commando | Functie |
|---|---|
| `ip domain lookup` | Router mag zelf namen opzoeken, nodig voor doorsturen |
| `ip name-server` | Upstream-server voor onbekende namen |
| `ip dns server` | Router beantwoordt vragen van anderen |
| `ip host` | Lokale naam met vast adres |

## DNS uitdelen via DHCP

```cisco change
configure terminal
ip dhcp pool LAN
 network 10.10.10.0 255.255.255.0
 default-router 10.10.10.1
 dns-server 10.10.10.1
end
```

Bestaande clients krijgen de nieuwe DNS-server pas na het vernieuwen van hun lease.

## Voorkom een open resolver

`ip dns server` luistert ook op de WAN-interface. Zonder filter kan iedereen op internet jouw router bevragen en misbruiken. Blokkeer DNS-verzoeken naar het WAN-adres, hier `203.0.113.2`:

```cisco change
configure terminal
ip access-list extended WAN-IN
 deny udp any host 203.0.113.2 eq domain
 deny tcp any host 203.0.113.2 eq domain
 permit ip any any
exit
interface GigabitEthernet0/0
 ip access-group WAN-IN in
end
```

Antwoorden van de upstream-server blijven doorkomen, want die hebben poort 53 als bron en niet als doel. Staat er al een inkomende ACL of firewall op de interface, voeg de `deny`-regels daar dan bovenaan in en vervang hem niet. De `permit ip any any` is alleen een voorbeeldafsluiting en is geen firewall.

## Voorbeeld

Op een Windows-client:

```cmd safe
nslookup printer.lab.local 10.10.10.1
nslookup www.cisco.com 10.10.10.1
```

## Controle achteraf

```cisco safe
show hosts
show ip access-lists WAN-IN
show running-config | include ip dns|ip name-server|ip host
```

Beide `nslookup`-opdrachten moeten een adres geven. Test ook van buitenaf dat het WAN-adres niet op DNS antwoordt; de tellers van de `deny`-regels lopen dan op.

---
id: cisco-dhcpv6-prefix-delegation-router
title: DHCPv6 Prefix Delegation op een Cisco-router: IPv6-prefix van de provider verdelen
category: cisco
subcategory: ipv6
description: Ontvang een gedelegeerd IPv6-prefix als general prefix op een Cisco-router en leid daar automatisch LAN-subnetten van af.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IPv6, DHCPv6]
tags: [cisco, ipv6, dhcpv6-pd, general prefix, ipv6 dhcp client pd, slaac, subnetten]
wp: [B1-K2-W1, P2-K1-W2]
status: general
source: Cisco IOS IPv6 Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je laat de router een prefix aanvragen bij de provider en gebruikt een naam (general prefix) in plaats van een vast adres op de LAN-interfaces. Wijzigt de provider het prefix, dan volgen de LAN-adressen mee.

## WAN-interface

```cisco change
configure terminal
ipv6 unicast-routing
interface GigabitEthernet0/0
 ipv6 enable
 ipv6 address autoconfig default
 ipv6 dhcp client pd ISP-PREFIX
 no shutdown
end
```

`ISP-PREFIX` is een zelfgekozen naam. Bij een PPPoE-aansluiting zet je deze regels op de Dialer-interface. Controleer of er een default route is geleerd; anders configureer je die volgens de gegevens van de provider.

## Subnetten afleiden

Na de naam geef je alleen het deel op dat achter het gedelegeerde prefix komt:

```cisco change
configure terminal
interface GigabitEthernet0/1
 ipv6 address ISP-PREFIX ::1:0:0:0:1/64
 no shutdown
exit
interface GigabitEthernet0/2
 ipv6 address ISP-PREFIX ::2:0:0:0:1/64
 no shutdown
end
```

Ontvang je `2001:db8:4200::/56`, dan krijgen de interfaces:

| Interface | Adres |
|---|---|
| Gi0/1 | `2001:db8:4200:1::1/64` |
| Gi0/2 | `2001:db8:4200:2::1/64` |

Een /56 biedt 256 subnetten van /64. Bij een /60 zijn het er 16.

## DNS voor clients

Clients maken via SLAAC zelf een adres. Een DNS-server kun je met stateless DHCPv6 meegeven:

```cisco change
configure terminal
ipv6 dhcp pool LAN-DNS
 dns-server 2001:db8::53
exit
interface GigabitEthernet0/1
 ipv6 dhcp server LAN-DNS
 ipv6 nd other-config-flag
end
```

Vervang het voorbeeldadres door een echte resolver.

## Beveiliging

Zonder NAT zijn LAN-adressen in principe van buiten bereikbaar. Zet daarom een inkomend IPv6-filter of firewall op de WAN-kant. Laat daarin ICMPv6 en de DHCPv6-antwoorden van de provider (UDP naar poort 546) toe.

## Controle achteraf

```cisco safe
show ipv6 dhcp interface GigabitEthernet0/0
show ipv6 general-prefix
show ipv6 interface brief
show ipv6 route
```

Het general prefix moet de provider als bron hebben, de LAN-interfaces moeten adressen binnen dat prefix tonen en er moet een default route (`::/0`) zijn. Ping vanaf een client een extern IPv6-adres.

---
id: cisco-nat-twee-providers-route-map
title: NAT met twee internetproviders op Cisco IOS: route-map-NAT en failover
category: cisco
subcategory: nat
description: Regel PAT per uitgaande interface met route-maps en laat IP SLA overschakelen naar de tweede provider.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, NAT, IP SLA, route-map]
tags: [cisco, nat, pat, dual isp, route-map, failover, ip sla, tracking]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco IOS IP Addressing NAT Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het LAN `192.168.10.0/24` gaat via ISP 1 naar buiten en bij storing via ISP 2, telkens met het juiste publieke bronadres.

## NAT per uitgang

Een gewone ACL per `ip nat inside source`-regel is niet genoeg: hetzelfde bronnet zou altijd de eerste regel raken. Met `match interface` kiest de route-map op basis van de uitgang die routing heeft bepaald.

```cisco change
configure terminal
interface GigabitEthernet0/2
 ip nat inside
interface GigabitEthernet0/0
 description ISP1
 ip nat outside
interface GigabitEthernet0/1
 description ISP2
 ip nat outside
exit
ip access-list standard LAN-NET
 permit 192.168.10.0 0.0.0.255
route-map NAT-ISP1 permit 10
 match ip address LAN-NET
 match interface GigabitEthernet0/0
route-map NAT-ISP2 permit 10
 match ip address LAN-NET
 match interface GigabitEthernet0/1
exit
ip nat inside source route-map NAT-ISP1 interface GigabitEthernet0/0 overload
ip nat inside source route-map NAT-ISP2 interface GigabitEthernet0/1 overload
end
```

## Failover met IP SLA

Test een stabiele host voorbij ISP 1 (hier `192.0.2.10`). De hostroute dwingt de test altijd via ISP 1, ook na omschakeling.

```cisco change
configure terminal
ip route 192.0.2.10 255.255.255.255 203.0.113.1
ip sla 1
 icmp-echo 192.0.2.10 source-interface GigabitEthernet0/0
 frequency 5
exit
ip sla schedule 1 life forever start-time now
track 1 ip sla 1 reachability
ip route 0.0.0.0 0.0.0.0 203.0.113.1 track 1
ip route 0.0.0.0 0.0.0.0 198.51.100.1 10
end
```

De tweede route heeft administratieve afstand 10 en wordt pas actief als de eerste verdwijnt. Verwijder eventuele oude default routes zonder `track`.

## Bestaande sessies

Sessies houden na omschakeling het oude publieke adres en moeten opnieuw worden opgebouwd. Oude vertalingen kunnen tot hun timeout blijven staan.

> [!WARNING] Het volgende commando wist alle dynamische vertalingen en verbreekt lopende verbindingen.

```cisco danger
clear ip nat translation *
```

Controleer ook dat clients een DNS-server gebruiken die via beide providers bereikbaar is.

## Controle achteraf

```cisco safe
show track 1
show ip route 0.0.0.0
show ip nat translations
show route-map
```

Maak ISP 1 in een onderhoudsvenster onbereikbaar. De track moet Down worden, de default route moet naar `198.51.100.1` wijzen en nieuwe vertalingen moeten het adres van Gi0/1 gebruiken. Herstel daarna de link en controleer de terugschakeling.

---
id: cisco-nat-overlappende-netwerken
title: NAT bij overlappende subnetten op Cisco IOS met ip nat outside source
category: cisco
subcategory: nat
description: Koppel twee netwerken met dezelfde adresruimte door op één router zowel de inside- als de outside-adressen te vertalen.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, NAT, IPv4]
tags: [cisco, nat, overlap, ip nat outside source, twice nat, fusie, adresconflict]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco IOS IP Addressing NAT Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beide organisaties gebruiken `192.168.1.0/24`. Op router R1 laat je elke kant de ander zien onder een uniek vervangend subnet.

## Het adresplan

| Netwerk | Werkelijk adres | Gezien door de andere kant |
|---|---|---|
| Eigen LAN (inside) | `192.168.1.0/24` | `10.1.1.0/24` |
| Partner (outside) | `192.168.1.0/24` | `10.2.2.0/24` |

`ip nat inside source` vertaalt het bronadres van eigen hosts. `ip nat outside source` vertaalt het adres van hosts aan de buitenkant. Samen veranderen ze in elk pakket zowel bron als doel.

## Configuratie op R1

R1 verbindt via `203.0.113.1` met de partnerrouter `203.0.113.2`.

```cisco change
configure terminal
interface GigabitEthernet0/0
 ip nat inside
interface GigabitEthernet0/1
 ip nat outside
exit
ip nat inside source static network 192.168.1.0 10.1.1.0 /24
ip nat outside source static network 192.168.1.0 10.2.2.0 /24
ip route 10.2.2.0 255.255.255.0 GigabitEthernet0/1 203.0.113.2
end
```

De statische route is nodig omdat R1 van binnen naar buiten eerst routeert en daarna vertaalt. Zonder route naar `10.2.2.0/24` via de outside-interface gaat het pakket verloren. De partnerrouter heeft een route nodig naar `10.1.1.0/24` via `203.0.113.1`.

## Voorbeeld

Een eigen host `192.168.1.10` benadert partnerhost `192.168.1.20` via `10.2.2.20`:

| Plaats | Bron | Doel |
|---|---|---|
| In het eigen LAN | `192.168.1.10` | `10.2.2.20` |
| Op de partnerlink | `10.1.1.10` | `192.168.1.20` |

## Aandachtspunten

- Gebruikers moeten het vervangende adres gebruiken. Pas DNS-records daarop aan.
- Protocollen die IP-adressen in de inhoud meesturen, kunnen problemen geven.
- Gaat de koppeling via VPN, dan moet de selectie van versleuteld verkeer op de vertaalde adressen zijn gebaseerd.
- Zie dit als tijdelijke oplossing en plan een hernummering.

## Controle achteraf

Ping vanaf een eigen host, niet vanaf de router zelf:

```cmd safe
ping 10.2.2.20
```

```cisco safe
show ip nat translations
show ip nat statistics
show ip route 10.2.2.0
```

In de vertaaltabel horen de kolommen inside local, inside global, outside local en outside global alle vier de verwachte adressen te tonen. Test ook een verbinding die de partner start.

---
id: cisco-ikev2-proposal-policy-profiel
title: IKEv2 op Cisco IOS: proposals, policies, keyrings en profielen
category: cisco
subcategory: vpn
description: De bouwstenen van een IKEv2-configuratie op Cisco IOS en hoe ze samen met een IPsec-profiel een tunnel vormen.
kind: reference
platform: Cisco IOS / IOS XE met securitylicentie
difficulty: gevorderd
tech: [Cisco IOS, IKEv2, IPsec]
tags: [cisco, ikev2, proposal, policy, keyring, profile, vti, ipsec]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Cisco IOS Security and VPN Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je weet welke rol elk IKEv2-object heeft en kunt ze koppelen tot een werkende tunnel met een virtuele tunnelinterface (VTI).

## De bouwstenen

| Object | Bepaalt | Verwijst naar |
|---|---|---|
| Proposal | Versleuteling, integriteit en DH-groep voor de IKE SA | - |
| Policy | Welke proposals worden aangeboden | Proposal |
| Keyring | Pre-shared key per peer | - |
| Profile | Identiteit van de peer en authenticatiemethode | Keyring |
| Transform-set | Algoritmen voor het dataverkeer | - |
| IPsec-profiel | Combinatie voor de tunnel | Transform-set en IKEv2-profiel |

## Configuratie

Router A heeft publiek adres `203.0.113.1`, router B `198.51.100.2`.

```cisco admin
configure terminal
crypto ikev2 proposal PROP-1
 encryption aes-cbc-256
 integrity sha256
 group 14
crypto ikev2 policy POL-1
 proposal PROP-1
crypto ikev2 keyring KR-1
 peer VESTIGING-B
  address 198.51.100.2
  pre-shared-key <wachtwoord>
crypto ikev2 profile PROF-1
 match identity remote address 198.51.100.2 255.255.255.255
 authentication remote pre-share
 authentication local pre-share
 keyring local KR-1
exit
crypto ipsec transform-set TS-1 esp-aes 256 esp-sha256-hmac
 mode tunnel
crypto ipsec profile IPSEC-PROF
 set transform-set TS-1
 set ikev2-profile PROF-1
exit
interface Tunnel0
 ip address 10.255.255.1 255.255.255.252
 tunnel source GigabitEthernet0/0
 tunnel destination 198.51.100.2
 tunnel mode ipsec ipv4
 tunnel protection ipsec profile IPSEC-PROF
end
```

Router B krijgt het spiegelbeeld, met dezelfde sleutel. Routeer daarna de externe LAN-netwerken via `Tunnel0` met een statische route of routingprotocol.

## Aandachtspunten

- Het apparaat kent ingebouwde standaardobjecten (smart defaults). Door eigen objecten expliciet te koppelen weet je zeker wat wordt gebruikt.
- Gebruik je een AES-GCM-proposal, dan configureer je geen `integrity` maar wel een `prf`.
- Gebruik een lange, willekeurige sleutel of certificaten.
- Sta op tussenliggende firewalls UDP 500, UDP 4500 en ESP (protocol 50) toe.

## Controle achteraf

```cisco safe
show crypto ikev2 proposal
show crypto ikev2 policy
show crypto ikev2 profile
show crypto ikev2 sa
show interfaces Tunnel0
```

De IKEv2 SA moet de status READY hebben, `Tunnel0` moet up/up zijn en een ping naar het tunneladres van de overkant moet slagen.

---
id: cisco-ipsec-troubleshooting-crypto-sa
title: IPsec-tunnel troubleshooten op Cisco IOS met show crypto ikev2 sa en ipsec sa
category: cisco
subcategory: vpn
description: Controleer stap voor stap de IKEv2 SA en de IPsec SA, lees de pakkettellers en herken veelvoorkomende mismatches.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IKEv2, IPsec]
tags: [cisco, ipsec, ikev2, show crypto ipsec sa, encaps, decaps, mismatch, vpn-storing]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: Cisco IOS Security and VPN Troubleshooting documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je bepaalt of een VPN-storing in fase 1 (IKE SA), fase 2 (IPsec SA) of daarbuiten zit.

## Stap 1: bereikbaarheid en fase 1

```cisco safe
ping 198.51.100.2 source GigabitEthernet0/0
show crypto ikev2 sa
show crypto session
```

Status `READY` betekent dat fase 1 staat. Is de uitvoer leeg, genereer dan eerst verkeer. Blijft hij leeg, controleer peeradres, routing en of UDP 500 en 4500 worden doorgelaten.

## Stap 2: fase 2 en tellers

```cisco safe
show crypto ipsec sa
```

Let op `local ident`, `remote ident`, de inbound en outbound SPI's en de tellers:

```text output
    #pkts encaps: 248, #pkts encrypt: 248, #pkts digest: 248
    #pkts decaps: 0, #pkts decrypt: 0, #pkts verify: 0
```

| Beeld | Waarschijnlijke oorzaak |
|---|---|
| Geen IPsec SA | Transform-set of traffic selectors komen niet overeen |
| Encaps loopt op, decaps blijft 0 | Retourverkeer ontbreekt: routering of filtering aan de overkant, of ESP geblokkeerd |
| Decaps loopt op, encaps blijft 0 | Lokaal gaat verkeer niet de tunnel in |
| Beide blijven 0 | Verkeer wordt niet naar de tunnel gerouteerd |

## Stap 3: mismatches vergelijken

| Controle | Moet kloppen |
|---|---|
| Proposal | Minstens één gelijke combinatie van encryptie, integriteit of PRF en DH-groep |
| Authenticatie | Zelfde sleutel; profiel herkent de identiteit van de peer |
| Transform-set | Zelfde algoritmen en mode |
| Crypto ACL (bij crypto map) | Exact gespiegeld |
| NAT (bij crypto map) | VPN-verkeer uitgesloten van PAT |

Werken kleine pakketten wel en grote niet, controleer dan MTU en MSS op de tunnel (`ip tcp adjust-mss`).

## Stap 4: debug en herstarten

Debug belast de CPU. Gebruik zo mogelijk een conditie op de peer en zet debug daarna uit.

```cisco admin
debug crypto condition peer ipv4 198.51.100.2
debug crypto ikev2
undebug all
```

> [!WARNING] Onderstaand commando verbreekt de IKEv2-sessies en daarmee het VPN-verkeer, ook van andere peers.

```cisco danger
clear crypto ikev2 sa
```

## Controle achteraf

```cisco safe
show crypto ikev2 sa
show crypto ipsec sa
show crypto session
```

Na herstel staat de IKE SA op READY, lopen encaps en decaps beide op tijdens een test tussen twee LAN-hosts en blijven de foutentellers (`#send errors`, `#recv errors`) stabiel. Controleer ook met `show debugging` dat er geen debug meer actief is.
