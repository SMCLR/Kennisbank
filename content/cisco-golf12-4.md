---
id: cisco-ospf-max-metric-onderhoud
title: OSPF max-metric router-lsa: een router netjes uit het pad halen voor onderhoud
category: cisco
subcategory: Routing
description: Met max-metric router-lsa leid je verkeer vooraf om een OSPF-router heen, zodat onderhoud geen onderbreking veroorzaakt.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IOS XE, OSPF]
tags: [cisco, ospf, max-metric, onderhoud, routing]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je een router herstart of aanpast, wil je dat het verkeer al om die router heen loopt. Met `max-metric router-lsa` adverteert de router zijn transitlinks (links naar andere routers) met de maximale kost 65535. Stublinks houden hun normale kost. Andere routers rekenen paden via deze router daardoor zwaar en kiezen een alternatief, zolang dat er is.

## Topologie en adresplan

De drie routers zijn in een driehoek verbonden. R1 is de router die je uit het pad haalt. Bij gelijke interfacekosten heeft R2 naar het subnet tussen R1 en R3 nu twee paden met gelijke kosten (via R1 en via R3). Na het instellen blijft alleen het pad via R3 over.

| Verbinding | Interface A | Interface B | Subnet |
|---|---|---|---|
| R1 - R2 | R1 Gi0/0 (10.0.12.1) | R2 Gi0/0 (10.0.12.2) | 10.0.12.0/30 |
| R1 - R3 | R1 Gi0/1 (10.0.13.1) | R3 Gi0/0 (10.0.13.2) | 10.0.13.0/30 |
| R2 - R3 | R2 Gi0/1 (10.0.23.1) | R3 Gi0/1 (10.0.23.2) | 10.0.23.0/30 |

## Configuratie per apparaat

R1 krijgt de maximale metric:

```cisco change
router ospf 1
 network 10.0.0.0 0.255.255.255 area 0
 max-metric router-lsa
```

R2 en R3 hebben alleen `router ospf 1` met dezelfde `network`-regel, zonder max-metric.

Als R1 na een herstart eerst buiten het pad moet blijven tot OSPF stabiel is, gebruik je `max-metric router-lsa on-startup 300`. De router adverteert dan na elke herstart 300 seconden lang met maximale metric. Moet de handmatige `max-metric router-lsa` een herstart tijdens het onderhoud overleven, sla dan de configuratie op; anders is de instelling na de herstart weg.

## Verificatie

```cisco safe
show ip ospf neighbor
show ip ospf database router self-originate
show ip route 10.0.13.0
```

Verwacht resultaat:

- Op R1 staat de metric van de transitlinks in de router-LSA op 65535.
- Op R2 wijst de route naar 10.0.13.0/30 alleen naar next hop 10.0.23.2 (R3); next hop 10.0.12.1 (R1) is verdwenen.
- Alle OSPF-buren van R1 blijven in de staat FULL.

## Na het onderhoud

Zet de maximale metric weer uit op R1 en controleer dat de route naar 10.0.13.0/30 weer normaal is:

```cisco change
router ospf 1
 no max-metric router-lsa
```

## Veelgemaakte fouten

- Max-metric inschakelen zonder alternatief pad. Netwerken die alleen via R1 bereikbaar zijn, blijven bereikbaar maar met een zeer hoge kost.
- Vergeten de instelling na het onderhoud met `no max-metric router-lsa` in te trekken. De router blijft dan permanent buiten het pad.
- Verwachten dat R1 zelf onbereikbaar wordt. R1 blijft bereikbaar en de routes die hij zelf aanbiedt, blijven in de tabel staan.

## Controle achteraf

- Controleer dat de route naar het subnet via R3 loopt terwijl R1 uit het pad is.
- Controleer na het onderhoud op R1 met `show running-config | include max-metric` dat de regel weg is.
- Noteer het moment van inschakelen en uitschakelen in de wijzigingslog.
---
id: cisco-show-ip-route-adres-longer-prefixes
title: Een route opzoeken met show ip route <adres>, longer-prefixes en show ip cef
category: cisco
subcategory: Routing
description: Beschrijft hoe je snel nagaat welke route een router voor een bepaald adres gebruikt.
kind: command
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE, IPv4 routing]
tags: [cisco, show ip route, longer-prefixes, cef, routing]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een onbereikbaar adres wil je weten welke route de router werkelijk gebruikt. De router kiest altijd de meest specifieke match, dus een route naar een samenvatting kan een route naar een subnet niet verbergen. Met de onderstaande commando's controleer je die keuze van begin tot eind.

## Topologie en adresplan

R1 heeft twee routes naar het verre netwerk: een statische samenvatting 10.20.0.0/16 via R2 (10.0.12.2) en een specifiekere route 10.20.5.0/24 via R3 (10.0.13.2).

| Netwerk | Next hop op R1 | Interface |
|---|---|---|
| 10.20.0.0/16 | 10.0.12.2 (R2) | Gi0/0 |
| 10.20.5.0/24 | 10.0.13.2 (R3) | Gi0/1 |

## Configuratie op R1

```cisco change
ip route 10.20.0.0 255.255.0.0 10.0.12.2
ip route 10.20.5.0 255.255.255.0 10.0.13.2
```

## Verificatie

```cisco safe
show ip route 10.20.5.10
show ip route 10.20.0.0 255.255.0.0 longer-prefixes
show ip cef 10.20.5.10 detail
```

Verwacht resultaat:

- `show ip route 10.20.5.10` toont de route 10.20.5.0/24 met next hop 10.0.13.2. Die route wint omdat het de langste overeenkomst is.
- `longer-prefixes` toont alle routes binnen 10.20.0.0/16, dus zowel de samenvatting als 10.20.5.0/24.
- `show ip cef` toont dezelfde next hop en interface. Een verschil tussen de routingtabel en CEF wijst op een probleem met de forwarding-tabel.

Zoek bij een storing op het hostadres dat niet bereikbaar is. Geef je een adres mét masker op, zoals `show ip route 10.20.0.0 255.255.0.0`, dan vraag je naar die specifieke route en niet naar de beste route voor een host.

## Veelgemaakte fouten

- Alleen naar de samenvatting kijken en de specifieke route missen.
- Het masker vergeten bij `longer-prefixes`. Het masker bepaalt binnen welk blok de router naar routes zoekt.
- Aannemen dat een route in de routingtabel ook in CEF staat zonder dat te controleren.

## Controle achteraf

- Noteer per adres de gekozen route, next hop en interface.
- Controleer dat de next hop bereikbaar is via een directe verbinding of een route die zelf bestaat.
- Verwijder de testroutes als ze niet permanent horen te zijn.
---
id: cisco-gre-recursive-routing
title: GRE-tunnel flapt door recursive routing: herkennen en oplossen
category: cisco
subcategory: WAN
description: Verklaart de melding temporarily disabled due to recursive routing en hoe je de tunnelbestemming buiten de tunnel houdt.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IOS XE, GRE, IPv4 routing]
tags: [cisco, gre, tunnel, recursive routing, wan]
wp: [B1-K3-W2, B1-K3-W1]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een GRE-tunnel die steeds uitvalt en weer opkomt, heeft vaak één oorzaak: de router probeert het tunnelpakket via de tunnel zelf te versturen. De router meldt dan dat de tunnel tijdelijk is uitgeschakeld vanwege recursive routing. De oplossing is de route naar het tunneleindpunt altijd via de fysieke WAN-verbinding te laten lopen.

## Topologie en adresplan

R1 bouwt een GRE-tunnel naar R2. Het publieke adres van R2 is 203.0.113.2 en is via de ISP-router (198.51.100.2) bereikbaar. R1 leert via routing een default route die naar de tunnel wijst, waardoor het pad naar 203.0.113.2 door de tunnel gaat.

| Apparaat | Interface | Adres | Rol |
|---|---|---|---|
| R1 | Gi0/0 | 198.51.100.1/30 | WAN naar ISP |
| R1 | Tunnel0 | 10.99.0.1/30 | Tunnel |
| R2 | Gi0/0 | 203.0.113.2/30 | Tunneleindpunt |
| R2 | Tunnel0 | 10.99.0.2/30 | Tunnel |

## Diagnose

```cisco safe
show interfaces Tunnel0
show ip route 203.0.113.2
show logging | include RECURDOWN
```

Als `show ip route 203.0.113.2` als uitgaande interface Tunnel0 toont, zit de lus er. Het tunneleindpunt is dan bereikbaar via de tunnel die daarvoor nodig is. Kijk ook naar de melding `%TUN-5-RECURDOWN` in het log: zodra de tunnel down is, verdwijnt de foute route en lijkt de routingtabel tijdelijk weer in orde.

## Oplossing op R1

Voeg een statische hostroute toe met de WAN-next hop. Een /32 is de meest specifieke route en wint daardoor van de default route via de tunnel, ongeacht de administratieve afstand. Controleer op R2 op dezelfde manier de route naar het tunneleindpunt van R1.

```cisco change
ip route 203.0.113.2 255.255.255.255 198.51.100.2
```

## Verificatie

```cisco safe
show ip route 203.0.113.2
show interfaces Tunnel0
ping 10.99.0.2
```

Verwacht resultaat:

- `show ip route 203.0.113.2` toont de statische route met uitgaande interface GigabitEthernet0/0 en next hop 198.51.100.2.
- Tunnel0 staat op up/up en blijft stabiel.
- De ping naar het tunneladres van R2 slaagt.

## Veelgemaakte fouten

- Een statische route naar het tunneleindpunt wijzen naar Tunnel0 als uitgaande interface. Dat maakt de lus erger.
- Een default route via de tunnel instellen zonder hostroute naar het tunneleindpunt.
- Alleen de melding wissen door de tunnel opnieuw te starten. De oorzaak blijft dan bestaan.

## Controle achteraf

- Controleer dat de tunnel na een uur nog stabiel is.
- Controleer het logboek op het terugkeren van de melding.
- Documenteer de hostroute zodat een latere routingwijziging hem niet overschrijft.
---
id: cisco-ospf-ip-ospf-area-interface
title: OSPF per interface inschakelen met ip ospf area in plaats van het network-commando
category: cisco
subcategory: Routing
description: Vergelijkt interfaceconfiguratie met network-statements en laat zien hoe je het resultaat controleert.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE, OSPF]
tags: [cisco, ospf, ip ospf area, network, interface]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met het `network`-commando onder `router ospf` bepaal je indirect welke interfaces in OSPF meedoen, via een adresbereik en een wildcardmasker. Met `ip ospf <proces> area <gebied>` zet je OSPF rechtstreeks op de interface. Dat is overzichtelijker als adressen niet netjes in één blok liggen.

## Topologie en adresplan

R1 heeft drie interfaces. Gi0/0 en Gi0/1 doen mee aan OSPF in area 0. Loopback0 is de router-ID en wordt ook geadverteerd.

| Interface | Adres | Area |
|---|---|---|
| Gi0/0 | 10.1.12.1/24 | 0 |
| Gi0/1 | 10.1.13.1/24 | 0 |
| Loopback0 | 1.1.1.1/32 | 0 |

## Configuratie op R1

Met de interfacemethode heeft het OSPF-proces geen `network`-regels nodig:

```cisco change
router ospf 1
 router-id 1.1.1.1
!
interface GigabitEthernet0/0
 ip ospf 1 area 0
!
interface GigabitEthernet0/1
 ip ospf 1 area 0
!
interface Loopback0
 ip address 1.1.1.1 255.255.255.255
 ip ospf 1 area 0
```

Gebruik per interface één methode. Valt een interface onder een `network`-regel en heeft hij ook `ip ospf ... area`, dan gaat het interfacecommando voor. Mengen maakt de configuratie wel moeilijker te lezen.

## Verificatie

```cisco safe
show ip ospf interface brief
show ip ospf neighbor
show ip protocols
show running-config | section router ospf
```

Verwacht resultaat:

- `show ip ospf interface brief` toont Gi0/0, Gi0/1 en Loopback0 in area 0; Loopback0 staat in de staat LOOP.
- `show ip ospf neighbor` toont de buren op Gi0/0 en Gi0/1 met de staat FULL.
- `show ip protocols` vermeldt het OSPF-proces 1 en de router-ID 1.1.1.1.

## Veelgemaakte fouten

- De router-ID niet vastzetten. Zonder loopback of router-ID kan die bij een herstart wijzigen.
- Het proces-ID in `ip ospf 1 area 0` anders kiezen dan in `router ospf 1`. De interface hoort dan bij een ander OSPF-proces en wisselt geen routes uit via proces 1.
- Een interface die down/down is, lijkt correct geconfigureerd maar adverteert niets.

## Controle achteraf

- Controleer dat elke OSPF-interface in de juiste area staat.
- Controleer dat de buren de staat FULL hebben.
- Documenteer welke methode per interface is gebruikt.
---
id: cisco-ip-classless-classful
title: ip classless en classful routinggedrag: wanneer de default route niet wordt gebruikt
category: cisco
subcategory: Routing
description: Legt met een voorbeeld uit hoe classful opzoeken een default route kan negeren en waarom ip classless standaard aan staat.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE, IPv4 routing]
tags: [cisco, ip classless, default route, classful, routing]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een pakket naar een adres dat niet in de routingtabel staat, zou de default route het moeten opvangen. Met het oude classful opzoeken gebeurt dat niet altijd. Het gedrag hangt af van de instelling `ip classless`, die op moderne IOS-versies standaard aan staat. Deze uitleg laat zien wanneer het verschil optreedt.

## Topologie en adresplan

R1 heeft twee directe subnets van het netwerk 10.0.0.0/8 en een default route naar de ISP.

| Netwerk | Bron | Interface |
|---|---|---|
| 10.1.1.0/24 | Directe verbinding | Gi0/0 |
| 10.1.2.0/24 | Directe verbinding | Gi0/1 |
| 0.0.0.0/0 | Statisch via 192.0.2.2 | Gi0/2 |

Een pakket naar 10.9.9.9 heeft geen exacte match. Het hoort via de default route te gaan.

## Het verschil

Bij classful opzoeken ziet de router dat 10.0.0.0 onderverdeeld is in subnets. Er is geen route naar 10.0.0.0/8 zelf. Zonder `ip classless` gebruikt de router daarom de default route niet en wordt het pakket weggegooid. Met `ip classless` zoekt de router ook buiten de classful grenzen en valt hij terug op de default route.

## Controle op R1

```cisco safe
show ip route
show ip route 10.9.9.9
show running-config | include classless
```

Verwacht resultaat bij de standaardinstelling:

- `show ip route` toont 10.0.0.0 als onderverdeeld met de subnets, en de default route als gateway of last resort.
- `show ip route 10.9.9.9` meldt `% Subnet not in table`. Dit commando laat de default route niet als match zien, dus het zegt niet of het pakket wordt doorgestuurd. Gebruik daarvoor `show ip cef 10.9.9.9`.
- `show running-config | include classless` toont `ip classless` of niets, afhankelijk van de versie. Zolang er geen `no ip classless` staat, is de instelling aan.

## Testen in een lab

Om het verschil te zien, zet je classless tijdelijk uit en test je opnieuw:

```cisco change
no ip classless
```

Stuur daarna verkeer naar 10.9.9.9 en kijk of het de default route nog gebruikt. Let op: op moderne versies met CEF kan de forwarding classless blijven, waardoor je geen verschil ziet. Zet de instelling daarna terug:

```cisco change
ip classless
```

## Veelgemaakte fouten

- Denken dat een default route altijd werkt. Het gedrag hangt af van classful opzoeken.
- `no ip classless` op een productierouter zetten zonder de gevolgen te kennen.
- Een ontbrekende regel in de configuratie verwarren met een uitgeschakelde instelling. Standaardinstellingen verschijnen niet in de running-config.

## Controle achteraf

- Controleer of `ip classless` in de werkende configuratie staat of standaard is.
- Test met een adres buiten de directe subnets dat de default route gebruikt wordt.
- Zet een tijdelijk uitgeschakelde instelling altijd terug.
---
id: cisco-ip-local-policy-route-map
title: Verkeer van de router zelf sturen met ip local policy route-map
category: cisco
subcategory: Routing
description: Toont hoe je door de router zelf verzonden verkeer, zoals syslog of IP SLA, via een ander pad stuurt.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IOS XE, policy-based routing]
tags: [cisco, ip local policy, route-map, syslog, policy routing]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Policy-based routing op een interface raakt alleen verkeer dat van buiten binnenkomt. Verkeer dat de router zelf maakt, zoals syslog-berichten, SNMP-traps of IP SLA-probes, komt niet via een interface binnen en valt daar dus buiten. Met `ip local policy route-map` stuur je dat verkeer wel via een andere next hop.

## Topologie en adresplan

R1 stuurt syslog naar de server 10.50.0.10. Het normale pad loopt via Gi0/0 naar R2. Via Gi0/1 en het beheersubnet 10.0.99.0/30 is een tweede pad naar R3, dat de server bereikt. R1 verstuurt syslog met bronadres 10.1.1.1 van Loopback0. Dat leg je vast met `logging source-interface`, anders kiest de router het adres van de uitgaande interface en matcht de ACL niet.

| Apparaat | Interface | Adres |
|---|---|---|
| R1 | Gi0/1 | 10.0.99.1/30 |
| R3 | Gi0/0 | 10.0.99.2/30 |

## Configuratie op R1

```cisco change
ip access-list extended LOCAL-SYSLOG
 permit udp host 10.1.1.1 host 10.50.0.10 eq syslog
!
route-map LOCAL-POLICY permit 10
 match ip address LOCAL-SYSLOG
 set ip next-hop 10.0.99.2
!
ip local policy route-map LOCAL-POLICY
logging source-interface Loopback0
logging host 10.50.0.10
```

De next hop moet op een direct verbonden subnet van R1 liggen. Anders wordt de route-map niet toegepast.

## Verificatie

```cisco safe
show route-map LOCAL-POLICY
show ip access-lists LOCAL-SYSLOG
show running-config | include local policy
```

Verwacht resultaat:

- `show route-map LOCAL-POLICY` toont het aantal pakketten dat de policy heeft getroffen. Dat aantal groeit na een logbericht.
- `show ip access-lists LOCAL-SYSLOG` toont tellers per regel die oplopen bij syslogverkeer.
- De running-config bevat de regel `ip local policy route-map LOCAL-POLICY`.

## Veelgemaakte fouten

- De ACL matchen op het verkeerde bronadres. Controleer welk adres de router gebruikt in het uitgaande pakket.
- Een next hop opgeven die niet direct bereikbaar is.
- De policy op de interface zetten in plaats van globaal. Dan raakt hij het lokale verkeer niet.

Is alleen een verkeerd bronadres het probleem, dan is `logging source-interface` zonder policy routing voldoende.

## Controle achteraf

- Controleer dat de tellers in de route-map oplopen bij een testlogbericht.
- Controleer dat de server het bericht ontvangt.
- Documenteer welk verkeer de policy raakt, zodat latere ACL-wijzigingen geen ongewenst verkeer omleiden.
---
id: cisco-acl-icmp-selectief
title: ICMP selectief toestaan in Cisco ACL's: echo, echo-reply, unreachable en time-exceeded
category: cisco
subcategory: ACL's
description: Laat zien hoe je ping en traceroute in één richting toestaat zonder alle ICMP open te zetten.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE, ACL, ICMP]
tags: [cisco, acl, icmp, ping, traceroute]
wp: [B1-K3-W1, B1-K1-W3]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ACL die alle ICMP toestaat, opent ook verkenningsverkeer van buitenaf. Een ACL die alle ICMP blokkeert, maakt ping en traceroute onbruikbaar voor storingsonderzoek. Met de juiste ICMP-typen laat je precies de verkeersstromen door die je nodig hebt.

## Topologie en adresplan

Het binnennetwerk is 10.1.1.0/24 op Gi0/0 van R1 (10.1.1.1). De buitenkant is Gi0/1 met 198.51.100.1/30. Een testserver staat op 198.51.100.2. Gebruikers binnen mogen pingen naar buiten en de antwoorden moeten terugkomen.

| Richting | Type | ICMP-type |
|---|---|---|
| Binnen naar buiten | Aanvraag | echo |
| Buiten naar binnen | Antwoord | echo-reply |
| Buiten naar binnen | Tussenstation of bestemming onbereikbaar | time-exceeded, unreachable |

## Configuratie op R1

```cisco change
ip access-list extended INSIDE-ICMP
 permit icmp 10.1.1.0 0.0.0.255 any echo
!
ip access-list extended OUTSIDE-ICMP
 permit icmp any 10.1.1.0 0.0.0.255 echo-reply
 permit icmp any 10.1.1.0 0.0.0.255 time-exceeded
 permit icmp any 10.1.1.0 0.0.0.255 unreachable
!
interface GigabitEthernet0/0
 ip access-group INSIDE-ICMP in
interface GigabitEthernet0/1
 ip access-group OUTSIDE-ICMP in
```

Waarschuwing: dit voorbeeld laat alleen ICMP door. Al het andere verkeer wordt door de impliciete deny geblokkeerd, ook je eigen SSH-sessie en routingprotocollen. Gebruik dit in een lab, of voeg eerst regels toe voor al het verkeer dat je nodig hebt en houd console-toegang achter de hand.

Cisco-traceroute gebruikt UDP-pakketten vanaf poort 33434. Windows `tracert` gebruikt ICMP echo. Met deze ACL werkt Windows-tracert richting buiten, maar Cisco-traceroute niet zonder extra UDP-regels.

## Verificatie

```cisco safe
show ip access-lists INSIDE-ICMP
show ip access-lists OUTSIDE-ICMP
```

Verwacht resultaat:

- Vanaf 10.1.1.10 slaagt `ping 198.51.100.2`.
- Vanaf buiten naar 10.1.1.10 slaagt een ping niet, omdat de aanvraag niet is toegestaan.
- De tellers van de regels met echo en echo-reply lopen op na de test.

## Veelgemaakte fouten

- `permit icmp any any` gebruiken. Dat laat alle ICMP-typen door, ook echo-aanvragen van buiten.
- Vergeten dat de ACL een richting heeft en op de juiste interface moet staan.
- Alleen echo-reply toestaan en vergeten dat time-exceeded nodig is voor traceroute.

## Controle achteraf

- Controleer met een ping van binnen en buiten dat de regels doen wat ze moeten doen.
- Controleer dat de tellers lopen en niet op nul blijven.
- Documenteer welke ICMP-typen zijn toegestaan.
---
id: cisco-reflexive-acl
title: Reflexive ACL's op Cisco IOS: retourverkeer dynamisch toestaan
category: cisco
subcategory: ACL's
description: Beschrijft reflect en evaluate in benoemde ACL's en het verschil met het established-sleutelwoord.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IOS XE, ACL]
tags: [cisco, reflexive acl, reflect, evaluate, established]
wp: [B1-K3-W2, P2-K2-W1]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een inkomende ACL die alleen retourverkeer van buiten toelaat, moet weten welke sessies van binnen zijn gestart. Een reflexive ACL onthoudt dat automatisch. Na een uitgaande aanvraag komt er tijdelijk een dynamische regel bij die alleen het bijbehorende antwoord toelaat.

## Topologie en adresplan

Het binnennetwerk is 10.1.1.0/24 op Gi0/0 van R1 (10.1.1.1). De buitenkant is Gi0/1 met 198.51.100.1/30. Gebruikers binnen mogen surfen naar buiten, maar van buiten mag niets naar binnen worden geopend.

## Configuratie op R1

Reflexive ACL's werken alleen in benoemde extended ACL's. De uitgaande ACL bevat `reflect`, de inkomende ACL bevat `evaluate`:

```cisco change
ip access-list extended INSIDE-OUT
 permit tcp 10.1.1.0 0.0.0.255 any reflect TCP-SESSIONS
 permit udp 10.1.1.0 0.0.0.255 any reflect UDP-SESSIONS
!
ip access-list extended OUTSIDE-IN
 evaluate TCP-SESSIONS
 evaluate UDP-SESSIONS
!
ip reflexive-list timeout 300
!
interface GigabitEthernet0/1
 ip access-group INSIDE-OUT out
 ip access-group OUTSIDE-IN in
```

Omdat de `evaluate`-regels geen eigen permit hebben, blokkeert de impliciete deny al het andere verkeer van buiten. Het retourverkeer past alleen als het bij een dynamische sessie hoort.

## Verschil met established

Het sleutelwoord `established` in een ACL-regel kijkt alleen of de TCP-vlag ACK of RST gezet is. Het onthoudt niets en kan dus door een aanvaller met gemanipuleerde pakketten worden misbruikt. Een reflexive ACL houdt bij welke bron- en doeladressen en poorten bij elkaar horen, en werkt ook voor UDP.

## Verificatie

```cisco safe
show ip access-lists OUTSIDE-IN
show ip access-lists TCP-SESSIONS
```

Verwacht resultaat:

- Na een uitgaande webverbinding verschijnen in `TCP-SESSIONS` tijdelijke regels met een timeout.
- Het retourverkeer van de server krijgt een treffer op de `evaluate`-regel.
- Een nieuwe inkomende poging zonder sessie wordt geweigerd.

## Veelgemaakte fouten

- `reflect` in een genummerde ACL gebruiken. Dat werkt niet; gebruik een benoemde ACL.
- De `evaluate`-regel op de verkeerde richting of interface zetten.
- De timeout niet afstemmen op het verkeer. Standaard is die 300 seconden; een te hoge waarde houdt UDP-openingen onnodig lang open, een te lage waarde breekt stille sessies af.

## Controle achteraf

- Controleer dat de dynamische regels verdwijnen na de timeout.
- Controleer dat een uitgaande sessie wel en een ongevraagde inkomende poging niet slaagt.
- Documenteer welke poorten via de reflexive ACL open mogen staan.
---
id: cisco-beheerdiensten-acl-snmp-ntp-http
title: Beheerdiensten afschermen met ACL's: snmp-server, ntp access-group en ip http access-class
category: cisco
subcategory: Beveiliging
description: Toont hoe je per beheerdienst beperkt welke beheerstations het apparaat mogen benaderen.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE, SNMP, NTP, HTTP]
tags: [cisco, snmp, ntp, http, access-class]
wp: [P2-K1-W1, B1-K3-W1]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerdiensten zoals SNMP, NTP en de webinterface zijn bedoeld voor een paar vaste beheerstations. Zonder beperking kan elk adres dat de router bereikt ze proberen te gebruiken. Met standaard ACL's bepaal je per dienst welke bronadressen zijn toegestaan.

## Topologie en adresplan

Het beheersubnet is 10.1.1.0/24. De router R1 staat op 10.1.1.1. Het beheerstation is 10.1.1.10 en de NTP-server is 10.1.1.20.

| Dienst | Toegestaan | ACL-nummer |
|---|---|---|
| SNMP | 10.1.1.10 | 10 |
| NTP | 10.1.1.20 | 20 |
| HTTP en HTTPS | 10.1.1.10 | 30 |

## Configuratie op R1

Zet eerst de ACL's en het beheerstation erin. Pas daarna de koppeling aan de dienst. Anders sluit je jezelf buiten.

```cisco change
access-list 10 permit 10.1.1.10
access-list 20 permit 10.1.1.20
access-list 30 permit 10.1.1.10
!
snmp-server community <community> RO 10
ntp server 10.1.1.20
ntp access-group peer 20
ip http access-class 30
ip http secure-server
```

De community-string is een geheim. Vervang `<community>` door de waarde uit je beheerdocumentatie en noteer hem niet in de chat of in een gedeeld bestand.

Op nieuwere IOS XE-versies heet de optie `ip http access-class ipv4` gevolgd door de naam van een standaard ACL; controleer dit met `?`. Is de webinterface niet nodig, zet dan beide uit met `no ip http server` en `no ip http secure-server`.

## Verificatie

```cisco safe
show access-lists 10
show running-config | include snmp-server community|ntp access-group|ip http access-class
show ntp associations
```

Verwacht resultaat:

- `show access-lists 10` toont een teller bij 10.1.1.10 die oploopt na een SNMP-verzoek van dat station.
- De running-config toont de drie koppelingen met de juiste ACL-nummers.
- Een SNMP- of HTTP-verzoek van een ander adres wordt niet beantwoord.

## Veelgemaakte fouten

- De ACL koppelen voordat het beheerstation erin staat. Dan kun je niet meer beheren.
- Denken dat een ACL SNMPv2c veilig maakt. De community gaat onversleuteld over het netwerk; gebruik waar mogelijk SNMPv3 met authenticatie en privacy.
- Vergeten dat `access-list 10 deny any` impliciet aan het eind staat. Alles wat niet expliciet is toegestaan, wordt geweigerd.

Let op: deze ACL's raken SSH niet. Werkt de webinterface door een fout niet meer, dan herstel je de regels via SSH of de console.

## Controle achteraf

- Test SNMP, NTP en HTTP vanaf het beheerstation en vanaf een ander adres.
- Controleer dat de tellers van de ACL's oplopen bij toegestaan verkeer.
- Documenteer welke beheerstations per dienst zijn toegestaan.
---
id: cisco-ios-verwerkingsvolgorde-acl-nat
title: Verwerkingsvolgorde op een Cisco IOS-router: inbound ACL, NAT, routing en outbound ACL
category: cisco
subcategory: NAT
description: Legt uit welk adres (inside local of inside global) je in een ACL ziet, afhankelijk van interface en richting.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IOS XE, NAT, ACL]
tags: [cisco, nat, acl, inside local, inside global]
wp: [B1-K3-W2, B1-K2-W2]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ACL-regel die op papier klopt, kan in de praktijk niets blokkeren. Vaak ligt dat aan het adres dat de ACL op dat moment ziet. Een ACL op de inside-interface ziet het oorspronkelijke adres, terwijl een ACL op de outside-interface het vertaalde adres ziet. Deze volgorde bepaalt welke regel je schrijft.

## Verwerkingsvolgorde

Voor verkeer van binnen naar buiten verwerkt de router in deze volgorde:

| Stap | Actie | Adres dat je ziet |
|---|---|---|
| 1 | Inbound ACL op de inside-interface | Inside local (10.1.1.10) |
| 2 | Routingbeslissing | Inside local als bron |
| 3 | NAT-vertaling (inside naar outside) | Bron wordt inside global |
| 4 | Outbound ACL op de outside-interface | Inside global (198.51.100.10) |

Voor retourverkeer van buiten naar binnen is de volgorde:

| Stap | Actie | Bestemmingsadres dat je ziet |
|---|---|---|
| 1 | Inbound ACL op de outside-interface | Inside global (198.51.100.10) |
| 2 | NAT-vertaling (outside naar inside) | Bestemming wordt inside local |
| 3 | Routingbeslissing | Inside local (10.1.1.10) |
| 4 | Outbound ACL op de inside-interface | Inside local (10.1.1.10) |

## Configuratie op R1

Het binnennetwerk is 10.1.1.0/24. Gi0/0 is inside en Gi0/1 is outside met het publieke adres 198.51.100.1/28. Het NAT-adres voor overload is 198.51.100.10.

```cisco change
ip nat pool PUBLIC 198.51.100.10 198.51.100.10 netmask 255.255.255.240
access-list 10 permit 10.1.1.0 0.0.0.255
ip nat inside source list 10 pool PUBLIC overload
!
ip access-list extended INSIDE-IN
 deny tcp host 10.1.1.10 any eq 23
 permit ip any any
!
ip access-list extended OUTSIDE-OUT
 deny tcp host 198.51.100.10 any eq 8080
 permit ip any any
!
interface GigabitEthernet0/0
 ip nat inside
 ip access-group INSIDE-IN in
!
interface GigabitEthernet0/1
 ip nat outside
 ip access-group OUTSIDE-OUT out
```

De regel met 10.1.1.10 werkt op de inside-interface. Op de outside-interface moet je het vertaalde adres gebruiken. Door overload delen alle clients 198.51.100.10, dus de regel voor poort 8080 blokkeert die poort voor alle clients. Wil je één client blokkeren, doe dat dan inbound op de inside-interface.

## Verificatie

```cisco safe
show ip nat translations
show ip nat statistics
show ip access-lists INSIDE-IN
show ip access-lists OUTSIDE-OUT
```

Verwacht resultaat:

- Na toegestaan verkeer vanaf 10.1.1.10 (bijvoorbeeld naar poort 443) koppelt `show ip nat translations` dat adres aan 198.51.100.10.
- De teller van de deny-regel in `INSIDE-IN` loopt op bij een telnetpoging vanaf 10.1.1.10.
- De teller van de deny-regel in `OUTSIDE-OUT` loopt op bij een verbinding naar poort 8080. Stond daar 10.1.1.10 als bron, dan bleef de teller op nul.

## Veelgemaakte fouten

- Een deny op het inside local-adres op de outside-interface zetten. De ACL ziet dan nooit een treffer.
- De NAT-regel en de ACL-richting door elkaar halen.
- Verwachten dat een statische NAT-regel anders werkt dan dynamische vertaling. De volgorde blijft gelijk.

## Controle achteraf

- Controleer met `show ip nat translations` welk adres bij welke sessie hoort.
- Controleer dat de tellers van beide ACL's op de verwachte interface oplopen.
- Documenteer per interface of de ACL op inside local of inside global werkt.
