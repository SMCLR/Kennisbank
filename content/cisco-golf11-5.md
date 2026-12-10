---
id: cisco-urpf-unicast-rpf
title: Unicast Reverse Path Forwarding (uRPF) tegen IP-spoofing op Cisco-routers
category: cisco
subcategory: beveiliging
description: Strict en loose uRPF uitgelegd en veilig inschakelen op een internetinterface van een Cisco-router.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, Security, Routing]
tags: [urpf, spoofing, anti-spoofing, bcp38, cef, edge-router]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je blokkeert pakketten met een vervalst bronadres door de router te laten controleren of de terugweg naar die bron klopt. uRPF kijkt daarvoor in de CEF-tabel, dus CEF moet aan staan.

## Strict of loose

| Modus | Commando | Pakket wordt toegelaten als | Geschikt voor |
| :--- | :--- | :--- | :--- |
| Strict | `reachable-via rx` | de route naar de bron via dezelfde interface loopt | klant- en LAN-poorten, enkele uplink |
| Loose | `reachable-via any` | er een route naar de bron bestaat | meerdere providers, asymmetrische routing |

Strict bij asymmetrische routing gooit geldig verkeer weg.

## Let op de default route

Zonder `allow-default` telt de default route niet mee. Heeft je router naar internet alleen een default route, dan blokkeert uRPF zonder die optie vrijwel al het inkomende internetverkeer. Zet hem dus nooit zonder controle aan op afstand.

## Stappen op een internetinterface

1. Controleer met `show ip route` hoe de router het internet bereikt.
2. Voeg Null0-routes toe voor reeksen die nooit van buiten mogen komen. Meer specifieke interne routes blijven voorgaan.
3. Plan een terugvalmogelijkheid, bijvoorbeeld `reload in 10`.
4. Schakel strict mode in met `allow-default`.

```cisco change
configure terminal
ip route 10.0.0.0 255.0.0.0 Null0
ip route 172.16.0.0 255.240.0.0 Null0
ip route 192.168.0.0 255.255.0.0 Null0
interface GigabitEthernet0/0
 ip verify unicast source reachable-via rx allow-default
end
```

Pakketten van buiten met een van je interne adressen als bron vallen nu weg, omdat de route naar die bron niet via de internetinterface loopt. Gebruikt de provider op de koppeling zelf privé-adressen die je nodig hebt, controleer dat dan eerst.

Loose mode met `allow-default` accepteert bij een default route bijna alles en voegt dan weinig toe.

## Controle achteraf

```cisco admin
show ip interface GigabitEthernet0/0
show ip traffic
```

Bij de interface zie je de regel met `IP verify source reachable-via RX` en tellers voor geweigerde pakketten. Test dat internetverkeer nog werkt, annuleer daarna de geplande herstart met `reload cancel` en sla de configuratie op.

---
id: cisco-route-map-match-set-basis
title: Route-maps op Cisco IOS begrijpen: match, set, volgnummers en impliciete deny
category: cisco
subcategory: routing
description: De logica van route-maps als algemeen bouwblok voor PBR, redistributie en filtering.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Routing, Route-map]
tags: [route-map, match, set, redistributie, pbr, prefix-list]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je kunt een route-map lezen en voorspellen wat er met een route of pakket gebeurt. Een route-map werkt als een reeks als-dan-regels.

## Opbouw

Elke regel (clause) heeft een naam, de actie `permit` of `deny` en een volgnummer. De router loopt de nummers van laag naar hoog af en stopt bij de eerste treffer. Nummer in stappen van 10, zodat je later regels kunt invoegen.

## Match-logica

| Situatie | Betekenis |
| :--- | :--- |
| Meerdere waarden op een `match`-regel | OF |
| Meerdere `match`-regels in een clause | EN |
| Geen `match`-regel | alles past |
| Geen enkele clause past | impliciete deny |

Een `deny` in de ACL of prefix-list waarnaar je verwijst, betekent alleen "geen treffer". De router gaat dan door naar de volgende clause.

## Betekenis per toepassing

| Toepassing | permit-treffer | deny of geen treffer |
| :--- | :--- | :--- |
| Redistributie | route wordt overgenomen, `set` toegepast | route wordt niet overgenomen |
| Policy-based routing | pakket volgt `set` | pakket wordt normaal gerouteerd |
| BGP-neighborfilter | route toegestaan, attributen aangepast | route geweigerd |

## Voorbeeld

Statische routes naar OSPF brengen, behalve het labnetwerk:

```cisco change
ip prefix-list LAB seq 5 permit 192.168.99.0/24
!
route-map STATIC-NAAR-OSPF deny 10
 match ip address prefix-list LAB
route-map STATIC-NAAR-OSPF permit 20
 set metric 50
!
router ospf 1
 redistribute static subnets route-map STATIC-NAAR-OSPF
```

Clause 20 heeft geen `match` en vangt dus al het overige. Zonder die clause komt er door de impliciete deny geen enkele route in OSPF.

## Veelgemaakte fouten

- De afsluitende `permit` vergeten.
- Een brede clause een lager nummer geven dan een specifieke.
- Verwijzen naar een ACL of prefix-list met een typfout in de naam. Controleer altijd of de lijst bestaat.

## Controle achteraf

```cisco admin
show route-map STATIC-NAAR-OSPF
show ip prefix-list LAB
show ip ospf database external
```

Controleer of het labnetwerk ontbreekt bij de externe LSA's en de andere statische routes er staan. Bij PBR toont `show route-map` ook tellers van getroffen pakketten.

---
id: cisco-distribute-list-routefilter
title: Routes filteren in OSPF en EIGRP met een distribute-list
category: cisco
subcategory: routing
description: Met een distribute-list en prefix-list of ACL bepalen welke routes in de routingtabel komen.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, OSPF, EIGRP]
tags: [distribute-list, routefilter, prefix-list, acl, ospf, eigrp]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je houdt ongewenste routes buiten de routingtabel of uit advertenties. Het effect verschilt per protocol.

## Verschil tussen OSPF en EIGRP

| Richting | OSPF | EIGRP |
| :--- | :--- | :--- |
| `in` | route komt niet in de eigen routingtabel; de LSA blijft in de database en gaat naar buren | route wordt niet geleerd en dus niet doorgegeven |
| `out` | werkt alleen op geredistribueerde routes op de ASBR | filtert advertenties naar buren |

Een `in`-filter in OSPF beschermt andere routers dus niet. Filteren tussen area's doe je op de ABR met `area <nr> filter-list prefix`.

## Stappen

1. Maak een prefix-list. Sluit af met een permit voor de rest, anders blokkeert de impliciete deny alles.
2. Koppel de lijst onder het routingproces.
3. Controleer de routingtabel.

```cisco change
ip prefix-list GEEN-LAB seq 5 deny 192.168.99.0/24
ip prefix-list GEEN-LAB seq 10 permit 0.0.0.0/0 le 32
!
router ospf 1
 distribute-list prefix GEEN-LAB in
```

Voor EIGRP in klassieke configuratie, uitgaand op een interface:

```cisco change
router eigrp 100
 distribute-list prefix GEEN-LAB out GigabitEthernet0/1
```

In EIGRP named mode zet je de distribute-list onder `topology base`.

## Met een ACL

Een standaard-ACL werkt ook, maar kijkt alleen naar het netwerkadres en niet betrouwbaar naar de prefixlengte:

```cisco change
access-list 10 deny 192.168.99.0 0.0.0.255
access-list 10 permit any
router ospf 1
 distribute-list 10 in
```

Kies bij voorkeur een prefix-list: die is leesbaarder en matcht ook op lengte.

## Aandachtspunten

Een wijziging in een EIGRP-filter kan de buurrelaties opnieuw laten synchroniseren. Voer die uit op een rustig moment.

## Controle achteraf

```cisco admin
show ip route 192.168.99.0
show ip protocols
show ip prefix-list detail
show ip ospf database
show ip eigrp topology
```

De route hoort uit de tabel te zijn. Bij OSPF staat de LSA nog wel in de database. Controleer ook op een buurrouter of het resultaat klopt met je bedoeling.

---
id: cisco-ip-sla-udp-jitter-voip
title: Cisco IP SLA udp-jitter: VoIP-kwaliteit meten met responder
category: cisco
subcategory: services
description: Jitter, latentie en pakketverlies tussen twee routers meten met IP SLA udp-jitter en een responder.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IP SLA, VoIP]
tags: [ip-sla, udp-jitter, voip, jitter, mos, qos]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je meet of een verbinding geschikt is voor spraak, zonder echte gesprekken. De bronrouter stuurt proefpakketten die op een VoIP-stroom lijken en de responder op de andere router stempelt en retourneert ze.

## Stappen

1. Synchroniseer beide routers met NTP. Zonder goede tijdsynchronisatie zijn de eenrichtingswaarden niet bruikbaar.
2. Zet op de doelrouter de responder aan.

```cisco change
ip sla responder
```

3. Maak op de bronrouter de meting en plan hem in.

```cisco change
ip sla 10
 udp-jitter 10.2.2.1 16384 source-ip 10.1.1.1 codec g711alaw
 tos 184
 frequency 60
ip sla schedule 10 life forever start-time now
```

`tos 184` komt overeen met DSCP EF, zodat de proefpakketten dezelfde QoS-behandeling krijgen als spraak. Door de codec berekent de router ook een MOS-score. Gebruik de codec die je telefonie gebruikt, bijvoorbeeld `g711ulaw` of `g729a`.

Staat er een ACL of firewall tussen, laat dan UDP 1967 (IP SLA-controleprotocol) en de gekozen doelpoort door.

## Richtwaarden voor spraak

| Meetwaarde | Streefwaarde |
| :--- | :--- |
| Vertraging in een richting | maximaal 150 ms |
| Jitter | onder 30 ms |
| Pakketverlies | onder 1 procent |
| MOS | 4,0 of hoger is goed bij G.711 |

## Resultaten lezen

Bekijk de waarden per richting. `SD` betekent van bron naar doel, `DS` van doel naar bron. Hoge jitter in maar een richting wijst vaak op een volle uplink of ontbrekende QoS in die richting. Een enkele meting zegt weinig: meet ook tijdens drukke uren en vergelijk.

## Controle achteraf

```cisco admin
show ip sla configuration 10
show ip sla statistics 10
show ip sla responder
```

Controleer dat het aantal geslaagde operaties oploopt en de laatste returncode `OK` is. Bij `No connection` of timeouts controleer je de responder, de routing en de filters. Verwijder de planning met `no ip sla schedule 10` als de meting niet meer nodig is.

---
id: cisco-zone-based-firewall
title: Zone-Based Policy Firewall op Cisco IOS: zones, zone-pairs en inspectie
category: cisco
subcategory: beveiliging
description: Een Cisco-router als stateful firewall inzetten met zones, class-maps en policy-maps.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, Security, Firewall]
tags: [zbf, zone-based-firewall, zone-pair, inspect, class-map, stateful]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je laat verkeer van het LAN naar buiten toe en de antwoorden automatisch terug, terwijl nieuwe verbindingen van buiten worden geweigerd. Op veel routers is hiervoor een security-licentie nodig.

## Basisregels

| Situatie | Gedrag |
| :--- | :--- |
| Verkeer binnen een zone | standaard toegestaan |
| Tussen zones zonder zone-pair | geblokkeerd |
| Tussen een zone-interface en een interface zonder zone | geblokkeerd |
| Verkeer van of naar de router zelf (`self`) | toegestaan zolang er geen zone-pair met `self` is |

Een zone-pair heeft een richting. Retourverkeer van `inspect` heeft geen eigen zone-pair nodig.

## Stappen

Werk bij voorkeur via de console: zodra je een interface aan een zone toevoegt, kun je een beheersessie kwijtraken.

```cisco change
zone security INSIDE
zone security OUTSIDE
!
class-map type inspect match-any CM-UITGAAND
 match protocol tcp
 match protocol udp
 match protocol icmp
!
policy-map type inspect PM-IN-OUT
 class type inspect CM-UITGAAND
  inspect
 class class-default
  drop log
!
zone-pair security ZP-IN-OUT source INSIDE destination OUTSIDE
 service-policy type inspect PM-IN-OUT
!
interface GigabitEthernet0/1
 zone-member security INSIDE
interface GigabitEthernet0/0
 zone-member security OUTSIDE
```

## Acties in een policy-map

- `inspect`: stateful bijhouden, antwoorden toegestaan.
- `pass`: doorlaten in een richting, zonder sessiestatus.
- `drop`: weggooien, met `log` optioneel.

Wil je diensten van buiten bereikbaar maken, dan maak je een apart zone-pair van OUTSIDE naar de servers, met een class-map die zowel het protocol als het doeladres beperkt. NAT configureer je apart; de zonefirewall vertaalt zelf niets.

## Controle achteraf

```cisco admin
show zone security
show zone-pair security
show policy-map type inspect zone-pair sessions
```

Start vanaf een client een webverbinding en controleer of de sessie verschijnt. Test daarna van buiten naar een intern adres: dat hoort te mislukken. Controleer ook of beheer via SSH nog werkt; bescherming van de router zelf vraagt een eigen zone-pair met `self`.

---
id: cisco-ipsec-vti-route-based
title: Route-based IPsec VPN met een Virtual Tunnel Interface (VTI) op Cisco IOS
category: cisco
subcategory: vpn en wan
description: Een VTI maakt van een IPsec-tunnel een gewone interface waarover je statisch of dynamisch routeert.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IPsec, VPN]
tags: [vti, ipsec, ikev2, tunnel, route-based, site-to-site]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je bouwt een site-to-site VPN zonder crypto-ACL. Alles wat naar de tunnelinterface wordt gerouteerd, wordt versleuteld.

## Stappen op locatie A

Voorbeeld: publiek adres A is 203.0.113.1, B is 203.0.113.2.

```cisco change
crypto ikev2 keyring KR-VPN
 peer SITE-B
  address 203.0.113.2
  pre-shared-key <wachtwoord>
!
crypto ikev2 profile IKE-PROF
 match identity remote address 203.0.113.2 255.255.255.255
 authentication remote pre-share
 authentication local pre-share
 keyring local KR-VPN
!
crypto ipsec transform-set TS-GCM esp-gcm 256
 mode tunnel
!
crypto ipsec profile IPSEC-PROF
 set transform-set TS-GCM
 set ikev2-profile IKE-PROF
!
interface Tunnel0
 ip address 10.255.0.1 255.255.255.252
 ip mtu 1400
 ip tcp adjust-mss 1360
 tunnel source GigabitEthernet0/0
 tunnel destination 203.0.113.2
 tunnel mode ipsec ipv4
 tunnel protection ipsec profile IPSEC-PROF
!
ip route 192.168.2.0 255.255.255.0 Tunnel0
```

Op locatie B spiegel je de adressen, gebruik je 10.255.0.2 als tunneladres en route je naar het LAN van A. De sleutel is aan beide kanten gelijk.

## Dynamisch routeren

In plaats van een statische route kun je OSPF of EIGRP over de tunnel draaien, bijvoorbeeld met `ip ospf 1 area 0` op `Tunnel0`. Zorg dat de route naar het tunneldoel niet via de tunnel zelf wordt geleerd, anders gaat de interface door recursieve routing steeds down.

## Filtering en NAT

Een inkomende ACL op de buiteninterface moet UDP 500, UDP 4500 en ESP van de peer toelaten. Gebruik je NAT, controleer dan dat verkeer naar de andere locatie via de tunnel niet wordt vertaald.

## Controle achteraf

```cisco admin
show interface Tunnel0
show crypto ikev2 sa
show crypto ipsec sa
ping 192.168.2.1 source 192.168.1.1
```

De SA hoort de status `READY` te hebben en bij `show crypto ipsec sa` lopen de tellers voor encaps en decaps op. Loopt alleen encaps op, controleer dan routing en filters aan de andere kant.

---
id: cisco-dmvpn-concept
title: DMVPN uitgelegd: mGRE, NHRP en de fasen 1, 2 en 3
category: cisco
subcategory: vpn en wan
description: Hoe DMVPN dynamische tunnels tussen vestigingen opzet en waarin de drie fasen verschillen.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, DMVPN, VPN]
tags: [dmvpn, mgre, nhrp, hub-and-spoke, wan, tunnel]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt hoe een hoofdkantoor (hub) en vestigingen (spokes) een VPN vormen zonder voor elk paar een aparte tunnel te configureren.

## Bouwstenen

- **mGRE:** een tunnelinterface die met meerdere bestemmingen kan praten.
- **NHRP:** spokes registreren bij de hub hun publieke (NBMA-)adres bij hun tunneladres. Anderen kunnen dat opvragen.
- **IPsec:** versleutelt de GRE-pakketten via `tunnel protection`.
- **Routingprotocol:** bijvoorbeeld EIGRP of BGP verspreidt de LAN-netwerken.

## De drie fasen

| Fase | Spoke naar spoke | Routing op de hub | Kenmerk |
| :--- | :--- | :--- | :--- |
| 1 | altijd via de hub | samenvatten kan | eenvoudig, hub belast |
| 2 | rechtstreeks | next-hop behouden, niet samenvatten | spoke zoekt het adres van de andere spoke op |
| 3 | rechtstreeks | samenvatten kan | hub stuurt een NHRP-redirect, spoke maakt een shortcut |

Nieuwe ontwerpen gebruiken meestal fase 3, omdat de routingtabel van spokes klein kan blijven.

## Minimale configuratie voor fase 3

Op de hub (publiek adres 203.0.113.1):

```cisco change
interface Tunnel0
 ip address 10.0.0.1 255.255.255.0
 ip nhrp network-id 1
 ip nhrp map multicast dynamic
 ip nhrp redirect
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
```

Op een spoke:

```cisco change
interface Tunnel0
 ip address 10.0.0.2 255.255.255.0
 ip nhrp network-id 1
 ip nhrp nhs 10.0.0.1 nbma 203.0.113.1 multicast
 ip nhrp shortcut
 tunnel source GigabitEthernet0/0
 tunnel mode gre multipoint
```

Dit voorbeeld is nog niet versleuteld. Voeg in productie op alle routers `tunnel protection ipsec profile` toe en gebruik NHRP-authenticatie niet als vervanging daarvan. Gebruik je EIGRP, zet dan op de hub `no ip split-horizon eigrp <AS>` op de tunnel, tenzij een samenvatting of default route voor de spokes volstaat.

## Controle achteraf

```cisco admin
show dmvpn
show ip nhrp
show ip route
```

Op de hub staan alle spokes als dynamisch en `UP`. Stuur verkeer van spoke naar spoke en kijk daarna opnieuw: in fase 3 verschijnt een dynamische vermelding voor de andere spoke. Controleer met `traceroute` dat het pad niet blijvend via de hub loopt.

---
id: cisco-asa-object-nat-twice-nat
title: NAT op de Cisco ASA: object NAT versus twice NAT en de verwerkingsvolgorde
category: cisco
subcategory: firewall
description: De twee NAT-varianten van de ASA en de volgorde waarin de regels worden toegepast.
kind: concept
platform: Cisco ASA 8.3 en hoger
difficulty: gevorderd
tech: [Cisco ASA, NAT, Firewall]
tags: [asa, object-nat, twice-nat, auto-nat, nat-volgorde, nat-exemption]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je kiest de juiste NAT-vorm en voorspelt welke regel een verbinding raakt.

## Twee varianten

| Kenmerk | Object NAT (auto NAT) | Twice NAT (manual NAT) |
| :--- | :--- | :--- |
| Waar | binnen een `object network` | in globale configuratie |
| Voorwaarde | alleen het bronobject | bron en eventueel bestemming |
| Gebruik | server publiceren, LAN naar internet | uitzonderingen, VPN, vertaling per bestemming |

## Voorbeelden

```cisco change
object network WEBSERVER
 host 192.168.10.10
 nat (dmz,outside) static 203.0.113.10
object network LAN
 subnet 192.168.1.0 255.255.255.0
 nat (inside,outside) dynamic interface
object network FILIAAL
 subnet 192.168.2.0 255.255.255.0
!
nat (inside,outside) source static LAN LAN destination static FILIAAL FILIAAL no-proxy-arp route-lookup
```

De laatste regel is identity NAT: verkeer van het LAN naar het filiaal houdt zijn eigen adressen, wat nodig is voor een VPN.

## Verwerkingsvolgorde

De eerste treffer wint.

1. **Sectie 1:** twice NAT, in de volgorde van de configuratie.
2. **Sectie 2:** object NAT. De ASA sorteert zelf: statisch voor dynamisch, dan het kleinste aantal echte adressen, dan het laagste IP-adres, dan de objectnaam.
3. **Sectie 3:** twice NAT met het sleutelwoord `after-auto`.

Daarom werkt de VPN-uitzondering hierboven: ze staat in sectie 1 en komt voor de dynamische PAT van het LAN. Zet brede dynamische twice NAT-regels liever in sectie 3, anders overschaduwen ze je object NAT.

## ACL's en echte adressen

Vanaf versie 8.3 gebruikt een interface-ACL het echte interne adres, niet het publieke:

```cisco change
access-list OUTSIDE_IN extended permit tcp any object WEBSERVER eq 443
access-group OUTSIDE_IN in interface outside
```

Let op: `access-group` vervangt een ACL die al op die interface in die richting staat. Voeg dan de regel toe aan de bestaande ACL.

## Controle achteraf

```cisco admin
show nat detail
show xlate
packet-tracer input inside tcp 192.168.1.10 12345 192.168.2.10 445
```

`show nat` toont per sectie de regels met hittellers. Controleer dat de verwachte regel oploopt en dat packet-tracer in de NAT-fase die regel noemt.

---
id: cisco-asa-packet-tracer-capture
title: Cisco ASA troubleshooten met packet-tracer en capture
category: cisco
subcategory: firewall
description: Met packet-tracer een pakket door de ASA simuleren en met capture het echte verkeer controleren.
kind: troubleshooting
platform: Cisco ASA
difficulty: gemiddeld
tech: [Cisco ASA, Firewall, Troubleshooting]
tags: [asa, packet-tracer, capture, asp-drop, acl, nat]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je vindt uit waarom verkeer niet door de ASA komt. packet-tracer laat zien wat de configuratie zou doen, capture wat er echt gebeurt.

## packet-tracer

Syntaxis: ingaande interface, protocol, bron, bronpoort, bestemming, doelpoort.

```cisco admin
packet-tracer input inside tcp 192.168.1.10 12345 203.0.113.50 443 detailed
packet-tracer input inside icmp 192.168.1.10 8 0 203.0.113.50
```

Test je van buiten naar binnen, gebruik dan als bestemming het publieke (vertaalde) adres.

| Fase met DROP | Waar kijken |
| :--- | :--- |
| ACCESS-LIST | interface-ACL of impliciete deny |
| ROUTE-LOOKUP | route of interface down |
| NAT | NAT-regel en volgorde |
| VPN | crypto-ACL of tunnelstatus |

Onderaan staan `Action: allow` of `drop` en bij een drop de reden.

## capture

Maak een filter op beide kanten. Op de buitenkant zie je na PAT het vertaalde bronadres.

```cisco admin
capture CAP-IN interface inside match tcp host 192.168.1.10 host 203.0.113.50 eq 443
capture CAP-UIT interface outside match tcp any host 203.0.113.50 eq 443
show capture CAP-IN
show capture CAP-UIT
```

| Waarneming | Conclusie |
| :--- | :--- |
| Niets op inside | verkeer bereikt de ASA niet: client, VLAN of routing |
| Wel inside, niet outside | de ASA blokkeert of routeert elders |
| SYN op outside, geen SYN-ACK | probleem voorbij de ASA of op de retourweg |

Om drops met reden te zien:

```cisco admin
capture CAP-DROP type asp-drop all
show capture CAP-DROP | include 203.0.113.50
```

## Opruimen

Verwijder captures na afloop. Dit wist ook de vastgelegde pakketten, dus exporteer eerst wat je wilt bewaren. Captures kunnen gevoelige gegevens bevatten.

```cisco change
no capture CAP-IN
no capture CAP-UIT
no capture CAP-DROP
```

## Controle achteraf

Herhaal na een aanpassing de packet-tracer en test met een echte client. Controleer met `show conn address 192.168.1.10` dat de verbinding is opgebouwd en met `show capture` dat er geen captures zijn achtergebleven.

---
id: cisco-asa-failover-active-standby
title: Cisco ASA active/standby failover: werking, configuratie en controle
category: cisco
subcategory: firewall
description: Twee ASA's als redundant paar configureren en de failoverstatus controleren en testen.
kind: procedure
platform: Cisco ASA
difficulty: gevorderd
tech: [Cisco ASA, High Availability, Firewall]
tags: [asa, failover, active-standby, redundantie, stateful-failover, high-availability]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je laat een tweede ASA het verkeer overnemen als de eerste uitvalt. De actieve unit verwerkt alles; de standby krijgt de configuratie en bij stateful failover ook de verbindingstabel.

## Voorwaarden

Twee gelijke modellen met dezelfde interfaces en hetzelfde geheugen, in principe dezelfde softwareversie, dezelfde firewallmodus en een eigen failoverlink. Controleer de licentie-eisen van jouw model.

## Stappen

Geef elke data-interface op de eerste ASA een standby-adres:

```cisco change
interface GigabitEthernet0/0
 ip address 203.0.113.2 255.255.255.248 standby 203.0.113.3
```

Primaire unit:

```cisco change
interface GigabitEthernet0/3
 no shutdown
failover lan unit primary
failover lan interface FOLINK GigabitEthernet0/3
failover link FOLINK GigabitEthernet0/3
failover interface ip FOLINK 10.99.99.1 255.255.255.252 standby 10.99.99.2
failover key <wachtwoord>
failover
```

> Waarschuwing: de configuratie van de secundaire unit wordt overschreven door die van de actieve. Maak vooraf een back-up en controleer dat je de juiste unit als secundair instelt.

Op de secundaire unit voer je dezelfde regels voor de failoverlink in, met `failover lan unit secondary`. De adressen in `failover interface ip` blijven precies gelijk. Wijzig daarna alleen nog op de actieve unit en sla op met `write memory`.

## Testen

Voer dit uit in een onderhoudsvenster. Op de actieve unit:

```cisco change
no failover active
```

De andere unit wordt actief en neemt de IP- en MAC-adressen van de actieve rol over. Terugschakelen doe je met `failover active` op de oorspronkelijke unit. Active/standby schakelt niet vanzelf terug.

Subinterfaces worden niet standaard bewaakt; voeg ze toe met `monitor-interface <naam>`. HTTP-verbindingen repliceer je met `failover replication http`, als dat nog niet aan staat.

## Controle achteraf

```cisco admin
show failover
show failover state
show failover history
```

Verwacht `Active` op de ene en `Standby Ready` op de andere unit, met alle bewaakte interfaces `Normal`. Tijdens de test houd je een doorlopende ping en een SSH-sessie door de firewall open om de onderbreking te beoordelen.
