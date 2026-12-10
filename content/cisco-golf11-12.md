---
id: cisco-ospf-nssa-totally-nssa
title: OSPF NSSA en totally NSSA: externe routes in een stub-achtig gebied
category: cisco
subcategory: routing
description: Richt een OSPF NSSA en een totally NSSA in op Cisco IOS, zodat een gebied externe routes krijgt via type 7-LSA's zonder volledige type 5-lijst.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, OSPF]
tags: [cisco, ospf, nssa, totally nssa, type 7 lsa, stub area, redistribute]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: Cisco IOS IP Routing Configuration Guide - OSPF | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een NSSA (Not-So-Stubby Area) laat een OSPF-gebied externe routes ontvangen zonder de volledige lijst met type 5-LSA's van het hele domein. Dat is handig voor een remote site die zelf een ASBR bevat, bijvoorbeeld met een lokale verbinding naar een provider. In dit artikel richt je een gewone NSSA en een totally NSSA in en controleer je of de externe routes correct binnenkomen.

## Werking van type 7-LSA's

Binnen een NSSA kan een ASBR externe routes niet als type 5 adverteren, omdat het gebied geen type 5-LSA's accepteert. De ASBR maakt daarom type 7-LSA's. De ABR tussen de NSSA en area 0 zet die type 7-LSA's om naar type 5 en stuurt ze door naar de rest van het domein. De type 7-LSA's zelf komen niet buiten de NSSA.

Een totally NSSA gaat een stap verder: de ABR blokkeert ook de inter-area samenvattingen (type 3) en plaatst in plaats daarvan een standaardroute in het gebied. Bij een gewone NSSA maakt de ABR niet vanzelf een standaardroute aan; daarvoor gebruik je op de ABR `area 1 nssa default-information-originate`.

## Stappen op Cisco IOS

Configureer eerst op **alle** routers in area 1 het NSSA-type:

```text
configure terminal
router ospf 1
 area 1 nssa
exit
```

Op de ABR van een totally NSSA voeg je `no-summary` toe. Dit doe je alleen op de ABR, niet op de interne routers van het gebied:

```text
configure terminal
router ospf 1
 area 1 nssa no-summary
exit
```

Op de ASBR binnen de NSSA verspreid je externe routes met `redistribute`. Gebruik het trefwoord `subnets`, anders neemt oudere IOS-software alleen classful netwerken mee:

```text
configure terminal
router ospf 1
 redistribute static subnets
exit
```

Als op één router de area-instelling ontbreekt of afwijkt, komt er geen buur-relatie tot stand. Controleer daarom altijd beide uiteinden van een verbinding binnen het gebied.

## Controle achteraf

Voer op een interne router in de NSSA (niet de ASBR zelf) de volgende commando's uit:

```text
show ip ospf
show ip ospf neighbor
show ip ospf database nssa-external
show ip route ospf
```

Controleer het volgende:
- In `show ip ospf` staat het gebied als NSSA. Op de ABR van een totally NSSA zie je daarbij dat er geen summary-LSA's in het gebied komen.
- In `show ip ospf database nssa-external` zie je type 7-LSA's van de ASBR.
- In `show ip route ospf` verschijnen externe routes met code `O N1` of `O N2`.
- Bij een totally NSSA is de standaardroute `0.0.0.0/0` (`O*IA`) de enige inter-area-route; losse samenvattingen van andere gebieden ontbreken.

---
id: cisco-ospf-virtual-link
title: OSPF virtual links: een gebied via een transit-area aan area 0 koppelen
category: cisco
subcategory: routing
description: Stel een OSPF virtual link in tussen twee ABR's via een transit-area, en begrijp waarom dit alleen een noodoplossing is.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, OSPF]
tags: [cisco, ospf, virtual link, transit area, backbone, area 0, abr]
wp: [B1-K3-W1, P2-K2-W2]
status: general
source: Cisco IOS IP Routing Configuration Guide - OSPF | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In OSPF moet elk niet-backbone-gebied rechtstreeks aan area 0 hangen via een ABR. Als dat niet kan, bijvoorbeeld door een kabelbreuk, een verkeerd ontwerp of een tijdelijke migratie, kun je een virtual link gebruiken. Die koppelt een gebied via een transit-area aan de backbone. Het is een noodoplossing: de topologie wordt er complexer van en het maskeert een ontwerpfout.

## Wanneer is een virtual link nodig?

- Een gebied, bijvoorbeeld area 2, heeft geen eigen ABR naar area 0.
- Beide routers hebben een interface in de transit-area en bereiken elkaar daarbinnen. De transit-area mag geen stub-area of NSSA zijn.
- De router-ID's van beide ABR's moeten vast en uniek zijn. In het commando `virtual-link` geef je de router-ID van de andere kant op, niet een interface-adres.

## Voorbeeld op Cisco IOS

Area 2 hangt alleen aan R2. R2 is ABR van area 1 en area 2, en R1 is ABR van area 0 en area 1. Area 1 is de transit-area. Beide routers krijgen een virtual link naar elkaar:

```text
! Op R1
configure terminal
router ospf 1
 router-id 1.1.1.1
 area 1 virtual-link 2.2.2.2
exit

! Op R2
configure terminal
router ospf 1
 router-id 2.2.2.2
 area 1 virtual-link 1.1.1.1
exit
```

Draait OSPF al met een andere router-ID, dan werkt `router-id` pas na `clear ip ospf process`. Dat verbreekt tijdelijk alle OSPF-buurrelaties van die router, dus doe het in een onderhoudsvenster.

Configureer de virtual link aan beide kanten. Een virtual link die maar aan één kant staat, komt niet omhoog. Hello- en dead-timers moeten op beide uiteinden gelijk zijn. Gebruikt area 0 authenticatie, dan geldt die ook voor de virtual link, omdat de link deel is van area 0.

## Vooraf controleren

Controleer op R1, voordat je de virtual link inricht, of de router-LSA van R2 in area 1 aanwezig is:

```text
show ip ospf
show ip ospf neighbor
show ip ospf database router 2.2.2.2
```

Ontbreekt die LSA, dan bereiken de routers elkaar niet via area 1 en blijft de virtual link down. Los eerst het bereikbaarheidsprobleem op.

## Controle achteraf

```text
show ip ospf virtual-links
show ip ospf neighbor
show ip route ospf
```

Controleer het volgende:
- In `show ip ospf virtual-links` staat de virtual link als up en is de buur-router-ID de andere ABR.
- In `show ip ospf neighbor` staat de buur als volledige adjacency (FULL).
- Op R1 verschijnen in `show ip route ospf` de netwerken van area 2 als `O IA`.
- Plan de virtual link op termijn weg te halen zodra er een fysieke verbinding met area 0 is.

---
id: cisco-eigrp-variance-unequal-cost
title: EIGRP variance: verkeer verdelen over paden met ongelijke kosten
category: cisco
subcategory: routing
description: Gebruik variance in EIGRP om verkeer te verdelen over meerdere paden met verschillende metric, binnen de grenzen van de feasibility condition.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, EIGRP]
tags: [cisco, eigrp, variance, unequal cost, feasible successor, load balancing, metric]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: Cisco IOS IP Routing Configuration Guide - EIGRP | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard gebruikt EIGRP alleen paden met de laagste metric (de successor) om verkeer naar een netwerk te sturen. Met de instelling `variance` kun je ook paden met een hogere metric gebruiken, zodat het verkeer over meerdere verbindingen wordt verdeeld. Dat is nuttig bij twee links met verschillende bandbreedte, zoals een snelle glasvezel en een langzamere backup-verbinding die ook actief mag meedoen.

## Feasible successor en de feasibility condition

EIGRP kiest per netwerk een successor (laagste totale metric) en een of meer feasible successors. Een pad wordt alleen een feasible successor als de reported distance (RD) van de buur kleiner is dan de feasible distance (FD) van de eigen router. Zo kan een pad geen routelus veroorzaken.

Met `variance` mag EIGRP een pad meenemen in de load balancing als zijn metric kleiner is dan `variance` keer de metric van de successor. Een pad dat niet aan de feasibility condition voldoet, blijft buiten beeld, ook met een hoge variance.

## Stappen op Cisco IOS

Stel bijvoorbeeld dat de successor een metric van 3584 heeft en het backuppad 6144. Met `variance 2` komt het tweede pad in aanmerking, omdat 6144 kleiner is dan 2 keer 3584 (7168). Het moet daarnaast aan de feasibility condition voldoen.

```text
configure terminal
router eigrp 100
 variance 2
 maximum-paths 4
exit
```

Verkeer wordt daarna over beide paden verdeeld, met een grotere share voor het pad met de laagste metric. Wil je de metric bijsturen, pas dan bij voorkeur de `delay` van de interface aan. De `bandwidth`-waarde heeft ook invloed op andere functies, zoals QoS.

## Let op

- Een te hoge variance kan verkeer over een trager pad sturen, met meer vertraging en jitter tot gevolg.
- `variance` werkt alleen op de router waar je het instelt. Het retourverkeer kan een ander pad nemen, tenzij je de router aan de andere kant ook aanpast.
- Een variance van 2 of 3 is in de praktijk meestal voldoende.

## Controle achteraf

```text
show ip eigrp topology 10.20.0.0/24
show ip route 10.20.0.0
show ip cef 10.20.0.0/24
show ip cef exact-route 10.10.0.5 10.20.0.5
```

Controleer het volgende:
- In `show ip eigrp topology` staat een pad als successor en het andere als feasible successor, met een FD en RD per pad.
- In `show ip route 10.20.0.0` staan meerdere next-hops, elk met een eigen metric en traffic share count.
- CEF verdeelt per flow, niet per pakket. Met `show ip cef exact-route` zie je welk pad een bepaald bron- en doeladres krijgt; een enkele flow gebruikt dus maar een pad.

---
id: cisco-bgp-local-preference-as-path-prepend
title: BGP-verkeer sturen op Cisco IOS met local preference en AS-path prepending
category: cisco
subcategory: routing
description: Beïnvloed uitgaand en inkomend BGP-verkeer met local preference en AS-path prepending via route-maps bij twee uplinks naar verschillende providers.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, BGP]
tags: [cisco, bgp, local preference, as-path prepend, route-map, multihoming, uplink]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco IOS IP Routing Configuration Guide - BGP | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met twee uplinks naar verschillende providers wil je bepalen welke verbinding het verkeer gebruikt. Local preference stuurt uitgaand verkeer: je router kiest welke uitgang hij neemt. Met AS-path prepending maak je een geadverteerde route langer, zodat andere netwerken voor inkomend verkeer eerder de andere ingang kiezen.

## Uitgaand verkeer: local preference

Local preference stel je in op inkomende eBGP-routes; de waarde gaat mee naar alle iBGP-buren en blijft binnen de eigen AS. Een hogere waarde wint, de standaard is 100.

```text
configure terminal
route-map ISP1-IN permit 10
 set local-preference 200
exit
router bgp 64500
 neighbor 198.51.100.1 route-map ISP1-IN in
exit
```

## Inkomend verkeer: AS-path prepending

Met prepending herhaal je je eigen AS-nummer in het AS-pad van de routes die je naar ISP2 adverteert. Filter uitgaand tegelijk op je eigen prefix, hier `192.0.2.0/24`. Zonder filter kun je routes van de ene provider aan de andere doorgeven en zo ongewild transit worden.

```text
configure terminal
ip prefix-list EIGEN seq 5 permit 192.0.2.0/24
route-map ISP1-OUT permit 10
 match ip address prefix-list EIGEN
route-map ISP2-OUT permit 10
 match ip address prefix-list EIGEN
 set as-path prepend 64500 64500
exit
router bgp 64500
 neighbor 198.51.100.1 route-map ISP1-OUT out
 neighbor 203.0.113.1 route-map ISP2-OUT out
exit
```

De AS-nummers en adressen zijn documentatiewaarden. Vervang ze door je eigen gegevens.

## Wijzigingen activeren

Een nieuwe of gewijzigde route-map werkt op bestaande routes pas na een soft reset. Die laat de sessie in stand:

```text
clear ip bgp 198.51.100.1 soft
clear ip bgp 203.0.113.1 soft out
```

## Let op

Prepending is geen garantie. Andere netwerken kunnen met hun eigen local preference toch het langere pad kiezen.

## Controle achteraf

```text
show route-map ISP1-IN
show ip bgp <extern-prefix>
show ip bgp neighbors 203.0.113.1 advertised-routes
```

Controleer het volgende:
- `show route-map` toont de juiste match- en set-regels.
- Voor een prefix dat je van beide providers leert, heeft de route via ISP1 local preference 200 en is die de best path.
- `advertised-routes` toont alleen je eigen prefix.
- De prepend zie je in die uitvoer niet altijd, omdat IOS de tabel van voor de uitgaande route-map kan tonen. Controleer het AS-pad bij de provider of via een looking glass.

---
id: cisco-bgp-as-path-access-list-regex
title: BGP AS-path access-lists en reguliere expressies op Cisco IOS
category: cisco
subcategory: routing
description: Filter BGP-routes op hun AS-pad met ip as-path access-list en gebruik veelgebruikte reguliere expressies om patronen te herkennen.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, BGP]
tags: [cisco, bgp, as-path, access-list, regex, filter-list, route filtering]
wp: [B1-K3-W2, P2-K2-W1]
status: general
source: Cisco IOS IP Routing Configuration Guide - BGP | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een AS-path access-list filtert BGP-routes op de AS-nummers die een route heeft doorlopen. Zo kun je alleen eigen routes naar een provider adverteren, of routes weigeren die via een ongewenst AS lopen. Je beschrijft de patronen met reguliere expressies.

## Opbouw van een AS-path access-list

Een regel bestaat uit een lijstnummer, een actie (`permit` of `deny`) en een patroon. Regels met hetzelfde nummer vormen samen een lijst en worden van boven naar beneden doorlopen:

```text
configure terminal
ip as-path access-list 10 permit ^$
ip as-path access-list 20 deny _64496_
ip as-path access-list 20 permit .*
exit
```

- Lijst 10 laat alleen routes met een leeg AS-pad door, dus routes uit de eigen AS.
- Lijst 20 weigert elke route waarin AS 64496 voorkomt en laat de rest door.

## Veelgebruikte patronen

| Patroon | Betekenis |
|---|---|
| `^` | Begin van het AS-pad |
| `$` | Einde van het AS-pad (de herkomst) |
| `_` | Scheiding: spatie, komma, haakje, begin of einde |
| `.` | Elk teken |
| `*` | Nul of meer van het voorgaande |
| `+` | Een of meer van het voorgaande |
| `\|` | Of, bijvoorbeeld `_(64496\|64511)_` |

`_64511$` selecteert routes die uit AS 64511 afkomstig zijn. `^64496_` selecteert routes die je rechtstreeks van AS 64496 ontvangt en die daar niet ontstaan zijn; met `^64496$` selecteer je de routes uit dat AS zelf.

## Toepassen op een BGP-buur

```text
configure terminal
router bgp 64500
 neighbor 198.51.100.1 filter-list 20 in
 neighbor 198.51.100.1 filter-list 10 out
exit
exit
clear ip bgp 198.51.100.1 soft
```

Je kunt een lijst ook in een route-map gebruiken met `match as-path 20`.

## Let op

- Een AS-path access-list eindigt met een impliciete deny. Wil je de overige routes doorlaten, sluit dan af met `permit .*`.
- Het patroon `64496` zonder `_` raakt ook andere nummers, zoals AS 164496.

## Controle achteraf

```text
show ip as-path-access-list
show ip bgp regexp _64496_
show ip bgp filter-list 20
```

Controleer het volgende:
- `show ip as-path-access-list` toont de regels in de juiste volgorde.
- `show ip bgp regexp _64496_` toont de routes in de BGP-tabel met AS 64496 in het pad; na het filter zijn die van deze buur verdwenen.
- `show ip bgp filter-list 20` toont de routes die aan de lijst voldoen.

---
id: cisco-bgp-sessie-beveiligen-ttl-maxprefix
title: BGP-sessies beveiligen op Cisco IOS: MD5-wachtwoord, TTL-security en maximum-prefix
category: cisco
subcategory: routing
description: Beveilig eBGP-sessies met een wachtwoord, TTL-security en een maximum-prefix-limiet, zodat ongewenste peers en te veel ontvangen routes worden tegengehouden.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, BGP]
tags: [cisco, bgp, md5, ttl security, maximum-prefix, eBGP, peer beveiliging]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco IOS IP Routing Configuration Guide - BGP | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een BGP-sessie vertrouwt op de peer aan de andere kant. Zonder extra maatregelen kan een aanvaller de TCP-sessie proberen te verstoren, of kan een verkeerd geconfigureerde peer per ongeluk veel te veel routes sturen. In dit artikel zet je drie maatregelen op een eBGP-buur: een MD5-wachtwoord, TTL-security en een limiet op het aantal prefixen.

## Stap 1: MD5-wachtwoord

Met het wachtwoord krijgt elk TCP-segment van de sessie een MD5-controlewaarde. Stel het op beide kanten van de sessie in, met exact hetzelfde wachtwoord:

```text
configure terminal
router bgp 64500
 neighbor 198.51.100.1 password <wachtwoord>
exit
```

Als de wachtwoorden verschillen, komt de sessie niet omhoog. In de log verschijnt dan meestal een melding `%TCP-6-BADAUTH`.

## Stap 2: TTL-security (GTSM)

Bij TTL-security verstuurt de router BGP-pakketten met TTL 255 en accepteert hij alleen pakketten die met een bijna even hoge TTL binnenkomen. Een aanvaller verder weg kan dat niet halen. Voor een eBGP-buur die direct aangesloten is, gebruik je één hop:

```text
configure terminal
router bgp 64500
 neighbor 198.51.100.1 ttl-security hops 1
exit
```

Zet deze instelling aan beide kanten. Een gewone eBGP-peer verstuurt standaard TTL 1 en komt dan niet meer door. `ttl-security` kun je niet combineren met `ebgp-multihop` voor dezelfde buur.

## Stap 3: maximum-prefix

Met `maximum-prefix` beperk je het aantal routes dat je van een buur accepteert. Bij de ingestelde drempel krijg je een waarschuwing en bij overschrijding van het maximum wordt de sessie verbroken. Met `restart` komt de sessie na het opgegeven aantal minuten vanzelf terug; zonder die optie blijft hij down tot je hem handmatig reset:

```text
configure terminal
router bgp 64500
 neighbor 198.51.100.1 maximum-prefix 500 80 restart 15
exit
```

In dit voorbeeld krijg je bij 400 routes (80 procent van 500) een waarschuwing. Stuurt de buur meer dan 500 routes, dan wordt de sessie verbroken en na 15 minuten opnieuw opgezet.

## Let op

- Het wachtwoord staat in de configuratie. Beperk daarom wie de configuratie kan inzien.
- Kies een lang, uniek wachtwoord en deel het alleen met de beheerder van de peer.

## Controle achteraf

```text
show ip bgp summary
show ip bgp neighbors 198.51.100.1
```

Controleer het volgende:
- In `show ip bgp summary` staat bij de buur in de kolom State/PfxRcd een getal. Dat betekent dat de sessie Established is; een woord als `Idle` of `Active` betekent van niet.
- In `show ip bgp neighbors 198.51.100.1` zijn de ingestelde maximum-prefix en de TTL-instelling terug te vinden.
- Een gewijzigd of ontbrekend wachtwoord geeft een sessie die niet opkomt. Controleer dan beide kanten.

---
id: cisco-vrf-route-leaking
title: Route leaking tussen VRF's op Cisco IOS XE
category: cisco
subcategory: routing
description: Wissel gecontroleerd routes uit tussen VRF's op Cisco IOS XE met route-targets en statische routes, en beperk welke prefixen daadwerkelijk worden gedeeld.
kind: concept
platform: Cisco IOS XE (routers en Layer 3-switches)
difficulty: gevorderd
tech: [Cisco IOS XE, VRF]
tags: [cisco, vrf, route leaking, route-target, route distinguisher, mpls vpn, segmentatie]
wp: [B1-K3-W1, P2-K2-W2]
status: general
source: Cisco IOS XE Configuration Guide - VRF and MPLS VPN | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een VRF (Virtual Routing and Forwarding) houdt routetabellen gescheiden. Soms moet een klant-VRF toch een gedeelde dienst bereiken, zoals een DNS-server. Gecontroleerd routes uitwisselen heet route leaking. Hier deelt de VRF GEDEELD het netwerk `10.99.0.0/24` met KLANT-A (`10.1.1.0/24`), zonder de rest van de routetabellen te delen.

## Twee methoden

- **Route-targets**: een VRF exporteert routes met een route-target en een andere VRF importeert ze. Dit loopt via BGP, ook als beide VRF's op dezelfde router staan.
- **Statische routes**: voor een enkel prefix geef je in de ene VRF een uitgaande interface en next-hop op die in de andere VRF liggen, bijvoorbeeld `ip route vrf KLANT-A 10.99.0.0 255.255.255.0 <interface> <next-hop>`. Niet elk platform ondersteunt dit, en de retourroute moet je zelf toevoegen.

## Voorbeeld met route-targets

De import maps laten alleen de bedoelde prefixen door, in beide richtingen. Koppel daarna de interfaces met `vrf forwarding`; dat commando verwijdert het bestaande IP-adres, dus stel dat opnieuw in.

```text
configure terminal
ip prefix-list DIENST permit 10.99.0.0/24
ip prefix-list KLANT permit 10.1.1.0/24
route-map UIT-GEDEELD permit 10
 match ip address prefix-list DIENST
route-map UIT-KLANT permit 10
 match ip address prefix-list KLANT
vrf definition KLANT-A
 rd 64500:100
 address-family ipv4
  route-target export 64500:100
  route-target import 64500:999
  import map UIT-GEDEELD
 exit-address-family
vrf definition GEDEELD
 rd 64500:999
 address-family ipv4
  route-target export 64500:999
  route-target import 64500:100
  import map UIT-KLANT
 exit-address-family
router bgp 64500
 address-family ipv4 vrf KLANT-A
  redistribute connected
 exit-address-family
 address-family ipv4 vrf GEDEELD
  redistribute connected
end
```

Zonder het BGP-deel gebeurt er niets: de route-targets werken alleen op routes in de BGP-tabel.

## Controle achteraf

```text
show vrf
show bgp vpnv4 unicast all
show ip route vrf KLANT-A
show ip route vrf GEDEELD
ping vrf KLANT-A 10.99.0.10 source <interface-in-KLANT-A>
```

Controleer het volgende:
- `show vrf` toont beide VRF's met hun RD en interfaces.
- KLANT-A heeft de route `10.99.0.0/24` en GEDEELD de route `10.1.1.0/24`.
- Andere netwerken van de ene VRF zijn niet zichtbaar in de andere.
- De ping naar een host in het gedeelde netwerk slaagt; zo test je ook de retourroute.

---
id: cisco-iosxe-model-driven-telemetry
title: Model-driven telemetry op IOS XE: gegevens streamen met gRPC dial-out
category: cisco
subcategory: automatisering
description: Maak een telemetry-abonnement op Cisco IOS XE dat meetwaarden periodiek via gRPC naar een collector stuurt, en controleer of de stream actief is.
kind: procedure
platform: Cisco IOS XE (routers en Catalyst-switches met model-driven telemetry)
difficulty: gevorderd
tech: [Cisco IOS XE, YANG, gRPC]
tags: [cisco, telemetry, model-driven telemetry, grpc, dial-out, yang, collector]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco IOS XE Programmability Configuration Guide - Model-Driven Telemetry | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met model-driven telemetry stuurt het apparaat meetwaarden zoals interfacestatistieken of CPU-gebruik periodiek naar een externe collector. Dat is efficiënter dan SNMP-polling, omdat het apparaat zelf de gegevens op het ingestelde interval aanlevert. In dit artikel zet je een abonnement op dat via gRPC dial-out naar een collector stuurt.

## Begrippen

- **Abonnement (subscription)**: een nummer dat bepaalt welke gegevens worden gestuurd, hoe vaak en naar welke ontvanger.
- **XPath-filter**: het YANG-pad van de gegevens, bijvoorbeeld de statistieken van interfaces.
- **Dial-out**: het apparaat maakt zelf de verbinding met de collector. Dit is het tegenovergestelde van dial-in, waarbij de collector het apparaat benadert.
- **Collector**: de server die de gRPC-stroom ontvangt, bijvoorbeeld een tool voor opslag en visualisatie van metrics.

## Stappen op IOS XE

Maak het abonnement aan met de encoding, het filter, het interval en de ontvanger:

```text
configure terminal
netconf-yang
telemetry ietf subscription 101
 encoding encode-kvgpb
 filter xpath /interfaces-ios-xe-oper:interfaces/interface/statistics
 stream yang-push
 update-policy periodic 3000
 receiver ip address 10.10.99.50 57000 protocol grpc-tcp
exit
```

`netconf-yang` is nodig omdat telemetry op de YANG-processen draait. Het getal achter `periodic` is het interval in honderdsten van een seconde, dus `3000` is 30 seconden. Het adres `10.10.99.50` en poort `57000` zijn voorbeelden. Vervang ze door het adres van je collector.

Controleer of de collector bereikbaar is op de gekozen poort, bijvoorbeeld met `telnet 10.10.99.50 57000` vanaf het apparaat. Loopt het verkeer via de beheerpoort, voeg dan in het abonnement `source-vrf Mgmt-vrf` toe.

## Let op

- Kies een filter dat alleen de gegevens bevat die je nodig hebt. Een breed filter vult het netwerk en de collector onnodig.
- Een kort interval verhoogt de belasting op de CPU van het apparaat en op het netwerk.
- `grpc-tcp` is niet versleuteld. Gebruik buiten een afgeschermd beheernetwerk `grpc-tls` met een certificaatprofiel.
- Controleer of je platform en IOS XE-versie model-driven telemetry ondersteunen.

## Controle achteraf

```text
show telemetry ietf subscription all
show telemetry ietf subscription 101 detail
show telemetry ietf subscription 101 receiver
```

Controleer het volgende:
- In `show telemetry ietf subscription all` staat abonnement 101 in de lijst.
- In de detailweergave staat de receiver met het juiste adres, de poort en het protocol `grpc-tcp`.
- De receiver heeft de status `Connected`.
- Op de collector komen metingen binnen met de verwachte tijdstempels en het verwachte interval.

---
id: cisco-iosxe-application-hosting-iox
title: Application hosting op Catalyst 9000: containers draaien met IOx
category: cisco
subcategory: automatisering
description: Installeer, activeer en start een Docker-container op een Catalyst 9000-switch met het IOx app-hosting-framework, en koppel de container aan een netwerk.
kind: procedure
platform: Cisco Catalyst 9000 met IOS XE (app-hosting)
difficulty: gevorderd
tech: [Cisco IOS XE, IOx, Docker]
tags: [cisco, iox, app hosting, catalyst 9000, docker, container, appgigabitethernet]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco IOx Application Hosting Guide for Catalyst 9000 | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met het app-hosting-framework van IOx draai je containers op een Catalyst 9000-switch, bijvoorbeeld een kleine monitoringtool. De container draait naast IOS XE en krijgt een eigen netwerkinterface. Als pakket gebruik je een `.tar`-bestand, gemaakt met `docker save` of met de tool `ioxclient`.

## Voorbereiding

Controleer in de documentatie van jouw model welke licentie en opslag (flash of SSD) nodig zijn. Zet het pakket op de switch, schakel IOx in en maak een VLAN voor de container. Op Catalyst 9000 loopt het app-verkeer via de interne poort AppGigabitEthernet.

```text
configure terminal
iox
vlan 100
interface Vlan100
 ip address 192.168.100.1 255.255.255.0
 no shutdown
interface AppGigabitEthernet1/0/1
 switchport mode trunk
end
show iox-service
```

Wacht tot de IOx-diensten draaien. Dat kan enkele minuten duren.

## Netwerk van de app instellen

Doe dit vóór het activeren:

```text
configure terminal
app-hosting appid MYAPP
 app-vnic AppGigabitEthernet trunk
  vlan 100 guest-interface 0
   guest-ipaddress 192.168.100.2 netmask 255.255.255.0
 app-default-gateway 192.168.100.1 guest-interface 0
end
```

## Installeren, activeren en starten

```text
app-hosting install appid MYAPP package flash:myapp.tar
show app-hosting list
app-hosting activate appid MYAPP
app-hosting start appid MYAPP
```

Wacht na de installatie tot de status `DEPLOYED` is voordat je activeert.

## Verwijderen

Stop en deactiveer de app eerst:

```text
app-hosting stop appid MYAPP
app-hosting deactivate appid MYAPP
```

Het volgende commando verwijdert de installatie. Gegevens in de app kunnen daarbij verloren gaan, dus maak eerst een kopie van wat je wilt bewaren:

```text
! WAARSCHUWING: verwijdert de geinstalleerde app
app-hosting uninstall appid MYAPP
```

## Controle achteraf

```text
show app-hosting list
show app-hosting detail appid MYAPP
show iox-service
```

Controleer het volgende:
- In `show app-hosting list` heeft MYAPP de status `RUNNING`.
- In `show app-hosting detail appid MYAPP` staat de netwerkinterface met het juiste IP-adres.
- Vanaf de switch slaagt `ping 192.168.100.2`.
- `show iox-service` laat zien dat de IOx-diensten actief zijn.

---
id: cisco-yang-suite
title: Cisco YANG Suite: YANG-modellen verkennen en NETCONF-verzoeken bouwen
category: cisco
subcategory: automatisering
description: Gebruik de grafische tool Cisco YANG Suite om YANG-modellen te doorzoeken en NETCONF-verzoeken te testen tegen een Cisco-apparaat, zonder zelf XML te schrijven.
kind: procedure
platform: Cisco IOS XE (apparaten met NETCONF en YANG)
difficulty: gevorderd
tech: [NETCONF, YANG]
tags: [cisco, yang suite, netconf, yang, get-config, edit-config, model verkenner]
wp: [B1-K3-W2, P2-K2-W1]
status: general
source: Cisco YANG Suite documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

YANG-modellen beschrijven welke configuratie- en statusgegevens een apparaat heeft, en NETCONF is het protocol waarmee je die gegevens leest en wijzigt. Cisco YANG Suite is een grafische webtool waarmee je modellen doorzoekt en NETCONF-verzoeken opbouwt en test tegen een apparaat. Je hoeft dan niet zelf XML-berichten te schrijven. Dit artikel laat zien hoe je de tool gebruikt om veilig te verkennen voordat je iets wijzigt.

## Voorbereiding op het apparaat

Schakel NETCONF in op het apparaat en controleer of het is gestart:

```text
configure terminal
netconf-yang
exit
show netconf-yang status
```

NETCONF draait standaard over SSH op poort 830. Maak een gebruiker met beheerrechten aan voor de tool, met een wachtwoord dat je zelf kiest:

```text
configure terminal
username <gebruikersnaam> privilege 15 secret <wachtwoord>
exit
```

NETCONF gebruikt de AAA-methodelijsten met de naam `default`; de gebruiker moet daarmee op privilege 15 worden geautoriseerd. Gebruik een testapparaat of een labomgeving. Voeg in productie nooit een nieuwe beheergebruiker toe zonder de beheerafspraken te volgen.

## Modellen verkennen

Installeer de tool volgens de documentatie van Cisco en open de webinterface. Doorzoek daar de YANG-modellen op naam of op het gewenste onderdeel, bijvoorbeeld de interfaces. Bekijk per model de boomstructuur met de velden en hun types. Zo zie je vooraf welk pad je moet gebruiken in een verzoek.

## Verzoeken testen

Maak een verbinding met het apparaat via de tool en kies de actie `get-config` of `get`. Deze acties lezen alleen gegevens. Ze wijzigen niets op het apparaat, en zijn daarom het veiligste startpunt.

Gebruik `edit-config` pas als je zeker weet wat het verzoek doet. Deze actie wijzigt de configuratie van het apparaat. Test wijzigingen eerst op een labapparaat, en controleer de uitvoer voordat je iets op een productieapparaat uitvoert.

## Let op

- `edit-config` kan verbindingen verbreken of instellingen overschrijven. Lees het resultaat van een wijziging altijd na.
- Bewaar vóór het experimenteren een kopie, bijvoorbeeld met `copy running-config flash:voor-test.cfg`, zodat je kunt terugvallen.
- Bewaar het wachtwoord van de gebruiker niet in de scripts of verzoeken die je deelt.

## Controle achteraf

```text
show netconf-yang status
show netconf-yang sessions
```

Controleer het volgende:
- In `show netconf-yang status` staat NETCONF als actief.
- `show netconf-yang sessions` toont de sessie van de tool zolang die open is. Na afloop van een actie kan de sessie alweer gesloten zijn.
- Een `get-config`-verzoek op het gekozen pad levert de verwachte gegevens op, en het apparaat is na de test ongewijzigd.
