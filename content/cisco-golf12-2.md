---
id: cisco-eigrp-interne-externe-routes
title: Interne en externe EIGRP-routes (D en D EX): administrative distance 90 en 170
category: cisco
subcategory: EIGRP
description: Legt het verschil uit tussen interne en geredistribueerde EIGRP-routes en het effect op de routekeuze.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IOS XE, EIGRP]
tags: [cisco, eigrp, administrative distance, redistributie, routekeuze, d ex]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Cisco IOS IP Routing Protocols Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In de routingtabel zie je per route of EIGRP hem zelf heeft geleerd van een buur, of dat hij is geïmporteerd via redistributie. Dat onderscheid bepaalt de administratieve afstand (AD) en daarmee welke route de router kiest wanneer dezelfde prefix ook via een ander protocol binnenkomt.

## De twee routetypen

| Type | Code in routingtabel | Administratieve afstand | Herkomst |
| --- | --- | --- | --- |
| Interne EIGRP-route | `D` | 90 | Geleerd van een EIGRP-buur binnen hetzelfde EIGRP-domein |
| Externe EIGRP-route | `D EX` | 170 | Geïmporteerd met redistributie uit een ander routingprotocol |

Een lagere AD wint. Een interne EIGRP-route (90) verslaat dus een OSPF-route (110). Een externe EIGRP-route (170) verliest van diezelfde OSPF-route. Als je OSPF en EIGRP naast elkaar laat draaien, kan de AD bepalen dat een suboptimaal pad actief wordt.

## Verificatie

```cisco safe
show ip route 192.168.50.0
show ip eigrp topology 192.168.50.0/24
show ip protocols
```

Voorbeeld van een externe route in de routingtabel (de getallen zijn illustratief):

```text output
D EX    192.168.50.0/24 [170/2297856] via 10.0.12.2, 00:04:11, GigabitEthernet0/1
```

In de uitvoer van `show ip eigrp topology` vind je bij een externe route een blok met de bron van de import: het oorspronkelijke routingprotocol, het apparaat dat de route heeft geïmporteerd en de oorspronkelijke metric. Die gegevens helpen bij het zoeken naar de herkomst van een route.

## Waarom dit telt

Een externe route blijft in de tabel staan zolang de redistributie actief is. Bij een storing controleer je eerst de code. Staat er `D EX` terwijl je een interne route verwacht, dan ligt de oorzaak vaak bij de redistributie op een grensrouter en niet bij de EIGRP-buur zelf.

## Controle achteraf

- Controleer met `show ip route` of de code bij een prefix `D` of `D EX` is, en of dat klopt met je ontwerp.
- Noteer op welke router de redistributie is ingesteld en welke AD de geïmporteerde routes daardoor krijgen.
- Controleer met `show ip protocols` of de redistributie zo staat als gepland.
---
id: cisco-eigrp-statische-buren-unicast
title: Statische EIGRP-buren met het neighbor-commando: unicast in plaats van multicast
category: cisco
subcategory: EIGRP
description: Toont wanneer je EIGRP-buren handmatig definieert en welke gevolgen dat heeft voor multicast-buren op dezelfde interface.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IOS XE, EIGRP]
tags: [cisco, eigrp, neighbor, unicast, statische buur, hello, multicast]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: Cisco IOS IP Routing Protocols Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met het `neighbor`-commando onder `router eigrp` definieer je een EIGRP-buur op een vast IP-adres. Normaal ontdekt EIGRP buren via multicast-hellos naar 224.0.0.10. Met een statische buur stuurt de router zijn EIGRP-pakketten als unicast naar dat adres. Dat is nuttig wanneer het netwerk geen multicast doorlaat, of wanneer je wilt vastleggen met welke routers op een segment je een adjacency vormt.

## Configuratie

In dit voorbeeld heeft R1 adres 10.0.12.1/30 en R2 adres 10.0.12.2/30, beide op Gi0/0. Het voorbeeld is classic mode. Let op: zodra je de eerste statische buur op een interface instelt, vallen de bestaande multicast-adjacencies op die interface weg.

R1:

```cisco change
configure terminal
router eigrp 100
 network 10.0.12.0 0.0.0.3
 neighbor 10.0.12.2 GigabitEthernet0/0
 end
```

R2:

```cisco change
configure terminal
router eigrp 100
 network 10.0.12.0 0.0.0.3
 neighbor 10.0.12.1 GigabitEthernet0/0
 end
```

Configureer beide kanten: een router die via unicast praat en een router die via multicast praat, vormen samen geen adjacency. Sla de configuratie pas op met `write memory` als de buren werken.

## Gevolgen voor multicast-buren

| Situatie op de interface | Wat de router doet |
| --- | --- |
| Niet passive, geen neighbor-statement | Stuurt multicast-hellos en leert buren automatisch |
| Niet passive, wel neighbor-statement | Stopt met multicast op die interface; alleen de opgegeven unicast-buren kunnen een adjacency vormen |
| Passive, met of zonder neighbor-statement | Stuurt geen hellos, ook geen unicast; er komen geen buren tot stand |

Staan er meer EIGRP-routers op hetzelfde segment, dan moet je elke gewenste buur apart opgeven.

## Verificatie

```cisco safe
show ip eigrp neighbors
show ip eigrp interfaces detail GigabitEthernet0/0
```

Verwacht resultaat op R1: `show ip eigrp neighbors` toont 10.0.12.2 op Gi0/0 met een oplopende uptime en een Q Cnt van 0.

## Veelgemaakte fouten

- In het neighbor-statement staat het eigen adres in plaats van het adres van de buur.
- Het neighbor-statement staat maar op één van de twee routers.
- De interface staat op `passive-interface`. Dat blokkeert ook de unicast-hellos.
- Het AS-nummer verschilt tussen de routers.

## Controle achteraf

- Controleer met `show ip eigrp neighbors` dat alle en alleen de verwachte buren aanwezig zijn.
- Controleer dat de interface niet passive is.
- Controleer het AS-nummer en het network-statement op beide routers.
---
id: cisco-eigrp-wide-metrics-rib-scale
title: EIGRP wide metrics en rib-scale in named mode
category: cisco
subcategory: EIGRP
description: Verklaart waarom named mode een 64-bits metric gebruikt voor snelle links en hoe rib-scale die naar de routingtabel omzet.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS XE, EIGRP, named mode]
tags: [cisco, eigrp, wide metrics, rib-scale, named mode, metric, bandbreedte]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Cisco IOS XE IP Routing Protocols Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De klassieke EIGRP-metric wordt met 32 bits berekend uit de kleinste bandbreedte en de totale vertraging van een pad. Boven 1 Gbit/s kan die berekening links slecht of niet meer van elkaar onderscheiden. Named mode gebruikt daarom wide metrics: een 64-bits berekening. Dit artikel legt uit wat dat betekent en wat rib-scale doet.

## Waarom 64 bits

Wide metrics gebruiken een grotere schaal voor de bandbreedte en rekenen de vertraging in picoseconden, zodat ook snelle links een verschillende metric krijgen. De routingtabel (RIB) kan echter alleen een 32-bits metric opslaan. Daarom deelt EIGRP de wide metric door de rib-scale-factor voordat de route in de routingtabel komt. De standaardfactor is 128.

## Instellen

Wide metrics hoef je niet aan te zetten: op IOS-versies die ze ondersteunen zijn ze in named mode automatisch actief. Met een classic-mode-buur blijft uitwisseling mogelijk; de router schaalt de metric dan naar het klassieke formaat.

De rib-scale-factor kun je wijzigen in de address-family met `metric rib-scale`. Doe dat alleen met een duidelijke reden, bijvoorbeeld als de geschaalde waarde niet in de routingtabel past.

```cisco change
configure terminal
router eigrp LAB
 address-family ipv4 unicast autonomous-system 100
  metric rib-scale 128
 exit-address-family
 end
```

## Gevolgen voor de routekeuze

- De metric in `show ip eigrp topology` is de wide metric en is veel groter dan de getallen uit classic mode.
- De metric in de routingtabel is de geschaalde waarde. Vergelijk de ruwe topologiewaarde dus niet rechtstreeks met de routingtabel.
- DUAL kiest nog steeds het loopvrije pad met de laagste totale metric.

## Verificatie

```cisco safe
show ip protocols
show ip eigrp topology 192.168.3.0/24
show ip route 192.168.3.0
```

Verwacht resultaat: `show ip protocols` noemt de 64-bits metricversie en de rib-scale. `show ip eigrp topology` toont de wide metric per pad en `show ip route` de geschaalde waarde.

## Veelgemaakte fouten

- Zoeken naar een commando om wide metrics in named mode aan te zetten.
- Verwachten dat de routingtabel de ruwe 64-bits metric toont.
- Classic mode en named mode mengen op snelle links: bij de omzetting naar 32 bits gaat precisie verloren en kan de padkeuze anders uitvallen.

## Controle achteraf

- Controleer met `show ip protocols` welke metricversie en rib-scale elke router gebruikt.
- Noteer de metric van een snelle en een langzame link in de topologie.
- Controleer met `show ip route` dat de routes nog de verwachte paden kiezen.
---
id: cisco-labsjabloon-eigrp-named-mode
title: CCNA-labsjabloon: EIGRP named mode met drie routers en passive interfaces
category: cisco
subcategory: Labopdrachten
description: Kant-en-klaar lab met topologie, IP-plan, configuratiestappen en verificatiepunten voor EIGRP named mode.
kind: template
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE, EIGRP, named mode]
tags: [cisco, eigrp, named mode, labopdracht, passive-interface, ccna, adresplan]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Cisco IOS XE IP Routing Protocols Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je bouwt drie routers die met EIGRP in named mode routes uitwisselen. Je controleert daarna of R1 en R3 elkaars LAN leren en of de LAN-interfaces geen buren vormen. Dit lab is een basis voor andere EIGRP-oefeningen.

## Topologie

Het netwerk is een keten: LAN R1, dan R1, R2, R3 en tot slot LAN R3. R2 is de middelste router en heeft twee transitnetwerken.

## IP-plan

| Apparaat | Interface | Adres | Verbinding |
| --- | --- | --- | --- |
| R1 | Gi0/0 | 10.0.12.1/30 | Naar R2 Gi0/0 |
| R1 | Gi0/2 | 192.168.1.1/24 | LAN van R1 |
| R2 | Gi0/0 | 10.0.12.2/30 | Naar R1 Gi0/0 |
| R2 | Gi0/1 | 10.0.23.1/30 | Naar R3 Gi0/0 |
| R3 | Gi0/0 | 10.0.23.2/30 | Naar R2 Gi0/1 |
| R3 | Gi0/2 | 192.168.3.1/24 | LAN van R3 |

## Configuratie per apparaat

R1: interfaces, en EIGRP met het LAN-segment op passive.

```cisco change
configure terminal
interface GigabitEthernet0/0
 ip address 10.0.12.1 255.255.255.252
 no shutdown
interface GigabitEthernet0/2
 ip address 192.168.1.1 255.255.255.0
 no shutdown
router eigrp LAB
 address-family ipv4 unicast autonomous-system 100
  network 10.0.12.0 0.0.0.3
  network 192.168.1.0 0.0.0.255
  af-interface GigabitEthernet0/2
   passive-interface
  exit-af-interface
 exit-address-family
 end
write memory
```

R2: alleen de twee transitinterfaces, geen passive interfaces nodig.

```cisco change
configure terminal
interface GigabitEthernet0/0
 ip address 10.0.12.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 10.0.23.1 255.255.255.252
 no shutdown
router eigrp LAB
 address-family ipv4 unicast autonomous-system 100
  network 10.0.12.0 0.0.0.3
  network 10.0.23.0 0.0.0.3
 exit-address-family
 end
write memory
```

R3: dezelfde opzet als R1, met 10.0.23.0/30 en 192.168.3.0/24 en het LAN op Gi0/2 als passive.

## Verificatie

```cisco safe
show ip eigrp neighbors
show ip route eigrp
show ip protocols
```

Verwacht resultaat op R1: één buur op 10.0.12.2 in `show ip eigrp neighbors`, en routes `D 10.0.23.0/30` en `D 192.168.3.0/24` in `show ip route eigrp`. Het LAN-interface Gi0/2 staat niet in de buurlijst.

## Veelgemaakte fouten

- Het AS-nummer in de address-family verschilt tussen de routers. Er komt dan geen buur tot stand.
- Het wildcardmasker is verkeerd: 0.0.0.3 past bij een /30, 0.0.0.255 bij een /24.
- De passive-instelling op het LAN wordt vergeten. Het netwerk werkt dan nog, maar er verschijnen onnodige hellos op het LAN.
- `exit-address-family` ontbreekt, waardoor de volgende regels in de verkeerde context komen.

## Controle achteraf

- Controleer dat elke router de verwachte buur heeft.
- Controleer dat de routingtabellen het LAN van de andere router bevatten.
- Noteer de uitvoer van `show ip eigrp neighbors` in je verslag.
---
id: cisco-labsjabloon-eigrp-ospf-redistributie
title: CCNA-labsjabloon: een EIGRP- en een OSPF-domein koppelen via één grensrouter
category: cisco
subcategory: Labopdrachten
description: Lab waarin de student wederzijdse redistributie met seed metrics opzet en de routes aan beide kanten controleert.
kind: template
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IOS XE, EIGRP, OSPF, redistributie]
tags: [cisco, eigrp, ospf, redistributie, seed metric, labopdracht, grensrouter]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: Cisco IOS XE IP Routing Protocols Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je koppelt een EIGRP-domein en een OSPF-domein via één grensrouter. Je stelt redistributie in met een seed metric en controleert de geïmporteerde routes aan beide kanten. Het lab laat zien waarom een grensrouter zorgvuldig moet worden ingesteld.

## Topologie

R1 draait alleen EIGRP en heeft het LAN 192.168.1.0/24. R2 is de grensrouter die beide protocollen draait. R3 draait alleen OSPF in area 0 en heeft het LAN 192.168.3.0/24.

## IP-plan

| Apparaat | Interface | Adres | Protocol |
| --- | --- | --- | --- |
| R1 | Gi0/0 | 10.0.12.1/30 | EIGRP AS 100 |
| R1 | Gi0/2 | 192.168.1.1/24 | EIGRP (passive) |
| R2 | Gi0/0 | 10.0.12.2/30 | EIGRP AS 100 |
| R2 | Gi0/1 | 10.0.23.1/30 | OSPF 1, area 0 |
| R3 | Gi0/0 | 10.0.23.2/30 | OSPF 1, area 0 |
| R3 | Gi0/2 | 192.168.3.1/24 | OSPF 1, area 0 |

## Configuratie grensrouter R2

Eerst de EIGRP-kant. Bij redistributie naar EIGRP heb je een seed metric nodig: bandbreedte in kbps, vertraging in tientallen microseconden, betrouwbaarheid, belasting en MTU.

```cisco change
configure terminal
router eigrp 100
 network 10.0.12.0 0.0.0.3
 redistribute ospf 1 metric 10000 100 255 1 1500
 end
```

Daarna de OSPF-kant. Met `subnets` worden ook gesubnette (niet-classful) netwerken geïmporteerd; op sommige recente IOS XE-versies is dit al de standaard.

```cisco change
configure terminal
router ospf 1
 network 10.0.23.0 0.0.0.3 area 0
 redistribute eigrp 100 subnets
 end
write memory
```

R1 en R3 krijgen hun eigen netwerkstatements en geen redistributie.

## Verificatie

```cisco safe
show ip route 192.168.3.0
show ip route 192.168.1.0
show ip ospf database external
```

Verwacht resultaat: op R1 staat 192.168.3.0/24 als `D EX`. Op R3 staat 192.168.1.0/24 als `O E2`. `show ip ospf database external` op R3 toont de externe LSA die uit EIGRP komt.

## Veelgemaakte fouten

- De seed metric ontbreekt bij de EIGRP-redistributie. De routes worden dan niet geïmporteerd.
- `subnets` ontbreekt bij de OSPF-redistributie. Op versies waar dit niet de standaard is, worden dan alleen classful netwerken doorgegeven.
- Er wordt een tweede grensrouter toegevoegd zonder filtering. Routes kunnen dan terugkeren naar het protocol waar ze vandaan kwamen en een lus vormen. Voorkom dit met route-tags en een route-map.

## Controle achteraf

- Controleer op beide zijden dat de geïmporteerde routes aanwezig zijn met de juiste code.
- Noteer de gebruikte seed metric en leg uit waarom je die waarden koos.
- Controleer dat er geen routes terugstromen naar het protocol waar ze vandaan kwamen.
---
id: cisco-lab-eigrp-convergentie-meten
title: Labopdracht: EIGRP-convergentie meten bij linkuitval met en zonder feasible successor
category: cisco
subcategory: Labopdrachten
description: Oefening waarin de student met doorlopende pings het verschil in hersteltijd tussen een feasible successor en een query zichtbaar maakt.
kind: template
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IOS XE, EIGRP, DUAL]
tags: [cisco, eigrp, convergentie, feasible successor, query, ping, labopdracht]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco IOS XE IP Routing Protocols Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je meet hoe lang het verkeer onderbroken is wanneer een link uitvalt. Je doet dat twee keer: eerst met een feasible successor, daarna zonder. Zo zie je het verschil in hersteltijd tussen een lokaal alternatief en een query naar de rest van het netwerk.

## Opzet

Drie routers vormen een driehoek met EIGRP AS 100 (classic mode) op alle links. Alle links en beide LAN's zijn Gigabit Ethernet met standaardwaarden voor bandwidth en delay. R1 heeft LAN 192.168.1.0/24 en R3 heeft LAN 192.168.3.0/24. Een Windows-client achter R1 pingt 192.168.3.10 op het LAN van R3.

| Link | Interface op R1 | Netwerk |
| --- | --- | --- |
| R1-R2 | Gi0/0 | 10.0.12.0/30 |
| R1-R3 | Gi0/1 | 10.0.13.0/30 |
| R2-R3 | n.v.t. | 10.0.23.0/30 |

## Meting 1: zonder feasible successor

Met standaardwaarden is de directe link de successor. R2 meldt een afstand (RD) die gelijk is aan de FD van R1. De voorwaarde is RD kleiner dan FD, dus het pad via R2 is geen feasible successor.

1. Controleer op R1 met `show ip eigrp topology all-links` dat er voor 192.168.3.0/24 maar één pad aan de voorwaarde voldoet.
2. Start op de client `ping -t 192.168.3.10`.
3. Geef op R1 `shutdown` op Gi0/1. Wacht tot de pings weer slagen.
4. Stop de ping met Ctrl+C en noteer het aantal time-outs.
5. Herstel de link met `no shutdown` en wacht tot de buren weer up zijn.

## Meting 2: met feasible successor

Verlaag op R1 de bandbreedtewaarde van de directe link. Het pad via R2 wordt nu de successor en de directe link de feasible successor. Doe dit alleen in het oefennetwerk.

```cisco change
configure terminal
interface GigabitEthernet0/1
 bandwidth 10000
 end
```

1. Controleer met `show ip eigrp topology 192.168.3.0/24` dat beide paden zichtbaar zijn.
2. Start de ping opnieuw en geef op R1 `shutdown` op Gi0/0.
3. Noteer het aantal time-outs.
4. Ruim op met `no shutdown` op Gi0/0 en `no bandwidth` op Gi0/1.

## Verwachte uitkomst

| Situatie | Wat DUAL doet | Hersteltijd |
| --- | --- | --- |
| Feasible successor aanwezig | Schakelt lokaal over, de route blijft passive | Kortst |
| Geen feasible successor | Zet de route active en stuurt een query | Afhankelijk van de antwoorden van de buren |

In een lab met drie routers komt het antwoord op een query snel. Het verschil kan dus kleiner zijn dan het interval tussen twee pings. Gebruik `show ip eigrp events` om te zien of de route active is geweest.

## Veelgemaakte fouten

- De bandbreedte staat al verlaagd tijdens meting 1.
- Verkeerde link uitgeschakeld: in meting 1 is dat Gi0/1, in meting 2 Gi0/0.
- Het verschil alleen met ping beoordelen, zonder naar DUAL te kijken.

## Controle achteraf

- Controleer dat alle interfaces weer up zijn en de `bandwidth`-regel is verwijderd.
- Noteer het aantal time-outs per meting.
- Leg in je verslag uit waarom een query langer kan duren dan een lokale overschakeling.
---
id: cisco-stp-bpdu-filter
title: BPDU Filter op Cisco-switches: globaal versus per poort en het verschil met BPDU Guard
category: cisco
subcategory: Spanning Tree
description: Legt uit wat BPDU Filter doet, waarom het per poort lussen kan veroorzaken en wanneer BPDU Guard beter is.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IOS XE, Spanning Tree, Rapid-PVST+]
tags: [cisco, spanning tree, bpdu filter, bpdu guard, portfast, lus, switch]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Cisco Catalyst IOS XE Spanning Tree Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

BPDU Filter zet op een poort het verzenden en ontvangen van BPDU's uit. Spanning Tree kan op die poort dan geen lus meer zien. Dat klinkt handig, maar het kan een lus veroorzaken als er toch een switch aan de andere kant hangt. Dit artikel legt het verschil uit tussen de globale en de poortgebonden variant, en wanneer BPDU Guard de betere keuze is.

## Twee varianten

| Variant | Commando | Gedrag |
| --- | --- | --- |
| Per poort | `spanning-tree bpdufilter enable` | De poort verstuurt en verwerkt geen BPDU's; Spanning Tree negeert de poort volledig |
| Globaal op PortFast-poorten | `spanning-tree portfast bpdufilter default` | Op PortFast-poorten stuurt de switch bij het opstarten een paar BPDU's; komt er een BPDU terug, dan schakelt de poort terug naar normaal gedrag |

## Configuratie

Waarschuwing: de poortvariant schakelt de lusbeveiliging op die poort uit. Gebruik hem alleen als zeker is dat er nooit een switch op kan worden aangesloten.

```cisco change
configure terminal
interface GigabitEthernet1/0/10
 spanning-tree portfast
 spanning-tree bpdufilter enable
 end
write memory
```

Bij de globale variant zet je het commando in de globale configuratiemodus, zonder interfacecontext:

```cisco change
configure terminal
spanning-tree portfast bpdufilter default
end
write memory
```

## Waarom het lussen kan veroorzaken

Als BPDU Filter per poort aanstaat en iemand sluit een switch of andere bridge op die poort aan, ziet Spanning Tree geen BPDU's en blokkeert het niets. Twee verbonden paden vormen dan een lus. Bij broadcastverkeer loopt het netwerk vast.

## BPDU Guard als alternatief

BPDU Guard zet de poort in de status err-disabled zodra er een BPDU binnenkomt. Het netwerk meldt het probleem dan en de poort blijft dicht tot je hem handmatig herstelt. Voor access-poorten naar werkplekken en servers is dat meestal de veiligere keuze.

Combineer BPDU Guard niet met `spanning-tree bpdufilter enable` op dezelfde poort: het filter gooit inkomende BPDU's weg, waardoor BPDU Guard nooit ingrijpt. Haal het poortfilter dus eerst weg.

```cisco change
configure terminal
interface GigabitEthernet1/0/10
 no spanning-tree bpdufilter
 spanning-tree portfast
 spanning-tree bpduguard enable
 end
```

## Verificatie

```cisco safe
show spanning-tree interface GigabitEthernet1/0/10 detail
show spanning-tree summary
show interfaces status err-disabled
```

Verwacht resultaat: de detailuitvoer toont of BPDU Filter op de poort actief is. Een poort met BPDU Guard die een BPDU ontving, staat in `show interfaces status err-disabled`.

## Controle achteraf

- Controleer welke poorten BPDU Filter hebben en of er aan de andere kant echt geen switch hangt.
- Gebruik op access-poorten bij voorkeur BPDU Guard.
- Noteer welke variant je hebt gekozen en waarom.
---
id: cisco-rstp-edge-link-type
title: RSTP-poorttypen op Cisco: edge, point-to-point en shared link type
category: cisco
subcategory: Spanning Tree
description: Beschrijft hoe het link type de snelle overgang naar forwarding bepaalt en hoe je het met spanning-tree link-type instelt.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IOS XE, Rapid-PVST+, Spanning Tree]
tags: [cisco, rstp, edge port, point-to-point, shared, link type, spanning tree]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: Cisco Catalyst IOS XE Spanning Tree Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Rapid Spanning Tree (RSTP, en in Cisco-omgevingen Rapid-PVST+) zet een poort sneller op forwarding dan klassieke STP. Of die snelle overgang mag, hangt af van het poorttype. Dit artikel beschrijft de drie typen en hoe je het link type instelt.

## De drie typen

| Type | Wanneer | Effect |
| --- | --- | --- |
| Edge | Poort naar een eindapparaat, zoals een pc of printer | Direct naar forwarding; er worden geen BPDU's afgewacht |
| Point-to-point | Full-duplex verbinding met één andere switch | Snelle overgang na een handshake met de buur |
| Shared | Half-duplex verbinding, zoals een oud hub-segment | Klassieke timers; de overgang duurt langer |

Standaard bepaalt de switch het type zelf. Een full-duplex poort krijgt point-to-point, een half-duplex poort krijgt shared. Een PortFast-poort wordt als edge behandeld.

## Instellen

```cisco change
configure terminal
interface GigabitEthernet1/0/1
 spanning-tree portfast
 end
```

Voor een switch-naar-switchverbinding forceer je point-to-point wanneer de auto-detectie niet klopt:

```cisco change
configure terminal
interface GigabitEthernet1/0/48
 spanning-tree link-type point-to-point
 end
write memory
```

Zet `shared` alleen op een half-duplex segment. Op een point-to-point link zorgt een onjuiste `shared`-instelling voor langere wachttijden.

## Gevolgen voor de overgang

Bij point-to-point stuurt de switch een proposal naar de buur en wacht op een agreement. Bij shared wacht de poort de klassieke timers af. Edge-poorten gaan direct naar forwarding en horen daarom nooit op een andere switch aangesloten te zijn. Ontvangt een edge-poort toch een BPDU, dan verliest hij zijn edge-status. Met BPDU Guard wordt de poort in dat geval err-disabled.

## Verificatie

```cisco safe
show spanning-tree interface GigabitEthernet1/0/1 detail
show spanning-tree interface GigabitEthernet1/0/48 detail
show spanning-tree summary
```

Verwacht resultaat: in de detailuitvoer staat het link type van de poort, en of de poort als edge is aangemerkt. Bij een uplink staat point-to-point, en bij een werkplekpoort staat dat de poort een edge port is.

## Controle achteraf

- Controleer per poort of het link type past bij het aangesloten apparaat.
- Zet edge alleen op poorten naar eindapparaten.
- Noteer welke poorten je hebt geforceerd en waarom.
---
id: cisco-stp-uplinkfast-backbonefast
title: UplinkFast en BackboneFast: oude STP-versnellers en hun plek naast Rapid-PVST+
category: cisco
subcategory: Spanning Tree
description: Verklaart wat deze legacy-functies deden en welke RSTP-mechanismen ze hebben vervangen.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Spanning Tree, PVST+, Rapid-PVST+]
tags: [cisco, uplinkfast, backbonefast, spanning tree, rstp, legacy, pvst]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: Cisco Catalyst IOS Spanning Tree Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

UplinkFast en BackboneFast zijn Cisco-functies die de convergentie van klassieke PVST+ versnelden. Je komt ze nog tegen in oude configuraties en in oude documentatie. Dit artikel legt uit wat ze deden en welke moderne mechanismen hun werk overnemen.

## Wat ze deden

| Functie | Probleem dat het oploste | Werking in het kort |
| --- | --- | --- |
| UplinkFast | Een uitgevallen root-poort duurde te lang voordat een alternatieve uplink actief werd | Een blokkerende uplink ging snel naar forwarding, zonder de volledige listening- en learning-fase |
| BackboneFast | Indirecte linkuitval werd pas na de maximale leeftijd van een BPDU gezien | Na een inferieure BPDU controleerde de switch met Root Link Query of de root nog bereikbaar was en sloeg hij het wachten op max age over |

Beide functies waren ontworpen voor klassieke STP. Ze waren bedoeld om de tijd van 30 tot 50 seconden te verkorten.

## Vervanging door RSTP

Rapid-PVST+ heeft dezelfde snelle overgangen ingebouwd. Alternate ports nemen de rol van een backup root-poort over, en de edge-, point-to-point- en shared-typen bepalen hoe snel een poort forwarding wordt. Zie het artikel over de RSTP-poorttypen voor de details.

Daarom zijn de losse commando's bij Rapid-PVST+ niet nodig. Ze kunnen op een switch nog wel geaccepteerd worden, maar leveren in die modus geen extra versnelling op.

## Verificatie

```cisco safe
show spanning-tree summary
show spanning-tree detail
```

Verwacht resultaat: `show spanning-tree summary` toont welk STP-protocol actief is. Bij Rapid-PVST+ staat daar `Switch is in rapid-pvst mode`. Als je oude configuraties vindt met `spanning-tree uplinkfast` of `spanning-tree backbonefast`, controleer dan of die commando's op jouw versie nog bestaan.

## Veelgemaakte fouten

- De oude commando's overnemen in een nieuwe configuratie in de veronderstelling dat ze nog de snelheid bepalen. Het STP-protocol bepaalt de convergentie.
- Het protocol niet controleren voordat je convergentie-instellingen aanpast.
- Een oude uitleg over 30 seconden gebruiken als vaste waarde voor Rapid-PVST+.

## Controle achteraf

- Controleer met `show spanning-tree summary` welk protocol actief is.
- Markeer in een oude configuratie de legacy-commando's en verwijder ze na een test als de switch Rapid-PVST+ draait.
- Noteer de versie van de switch in het verslag.
---
id: cisco-vlan-extended-range
title: Extended-range VLAN's (1006-4094) op Cisco-switches: VTP-modus en opslag
category: cisco
subcategory: VLAN's
description: Toont wanneer je VLAN-nummers boven 1005 kunt gebruiken en waar de switch ze opslaat.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE, VLAN, VTP]
tags: [cisco, vlan, extended range, vtp, transparent, vlan.dat, running-config]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Cisco Catalyst IOS XE VLAN Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De normale VLAN-reeks loopt van 1 tot en met 1005. VLAN's van 1006 tot en met 4094 heten extended range. Je gebruikt ze bijvoorbeeld in grote omgevingen of voor een dienstnummering die al boven 1005 ligt. Dit artikel laat zien wanneer dat kan en waar de switch deze VLAN's bewaart.

## Waar de VLAN's worden opgeslagen

- Normale VLAN's (1 tot en met 1005) staan in de VLAN-database, het bestand `flash:vlan.dat`.
- Bij VTP versie 1 of 2 worden extended-range VLAN's niet in `vlan.dat` bewaard. Ze staan in de running-configuratie en komen met `write memory` in de startup-configuratie terecht.
- Bij VTP versie 3 worden ook extended-range VLAN's in de VLAN-database opgeslagen.

## Beperkingen per VTP-versie

| VTP-modus | Extended VLAN's |
| --- | --- |
| Transparent (alle versies) | Toegestaan; de switch bewaart ze in de configuratie |
| Server of client, VTP versie 1 of 2 | Niet toegestaan |
| Server of client, VTP versie 3 | Toegestaan |

Zet de switch daarom op transparent als je VTP versie 1 of 2 gebruikt.

## Configuratie in transparent mode

```cisco change
configure terminal
vtp mode transparent
vlan 1006
 name EXTENDED-TEST
 end
write memory
```

Controleer voordat je iets wijzigt welke VLAN-nummers al in gebruik zijn. Veel Catalyst-switches gebruiken nummers vanaf 1006 intern voor routed ports; dat zie je met `show vlan internal usage`. Is 1006 bezet, kies dan een ander nummer. Let ook op: een switch op transparent zetten betekent dat hij geen VLAN-wijzigingen meer van een VTP-server overneemt.

## Verificatie

```cisco safe
show vtp status
show vlan id 1006
show vlan brief
```

Verwacht resultaat: `show vtp status` toont de modus transparent en de VTP-versie. `show vlan id 1006` toont het VLAN met de naam die je hebt ingesteld en de status active.

## Veelgemaakte fouten

- Een extended VLAN aanmaken op een switch in server- of clientmodus met VTP versie 2. Het VLAN wordt dan niet geaccepteerd.
- Vergeten `write memory` te geven. In transparent mode staat het VLAN dan alleen in de running-configuratie en verdwijnt het na een herstart.
- Aannemen dat een extended VLAN bij VTP versie 1 of 2 in `vlan.dat` staat.

## Controle achteraf

- Controleer met `show vtp status` de modus en de versie.
- Controleer met `show vlan id 1006` dat het VLAN actief is.
- Noteer in je documentatie welke VLAN's boven 1005 vallen en op welke switches ze bestaan.
