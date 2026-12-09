---
id: rtbh-remotely-triggered-black-hole
title: Remotely Triggered Black Hole (RTBH): een DDoS-doelwit bij de provider laten wegfilteren
category: netwerken
subcategory: BGP-beveiliging
description: Legt uit hoe je met een BGP-community je provider vraagt al het verkeer naar één aangevallen IP-adres weg te gooien, waarom dat de rest van het netwerk redt en welke nadelen het heeft.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, BGP, DDoS, Beveiliging]
tags: [rtbh, blackhole, ddos, bgp-community, 65535-666, rfc7999, null-route, isp, mitigatie]
wp: [B1-K2-W1, P2-K2-W1, B1-K3-W1]
status: general
source: IETF RFC 7999 | https://datatracker.ietf.org/doc/html/rfc7999 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een grote DDoS-aanval op één adres voorkomen dat de hele internetverbinding van de organisatie vol loopt.

## Het probleem

Een aanval van tientallen gigabits op één webserver vult de lijn naar de provider. Filteren op je eigen firewall helpt dan niet meer: het verkeer is de lijn al op voordat het daar aankomt.

## Hoe RTBH werkt

1. Je kondigt via BGP het aangevallen adres als /32 aan met een **blackhole-community**. De algemeen bekende waarde is `65535:666` (BLACKHOLE, RFC 7999); veel providers hebben ook een eigen waarde.
2. De provider ziet de community en stuurt al het verkeer naar dat adres naar een null-route, al bij de rand van zijn netwerk.
3. De rest van jouw adressen blijft bereikbaar.

## Nadeel

Het doelwit zelf is volledig onbereikbaar, ook voor gewone bezoekers. De aanvaller bereikt dus voor dat ene adres zijn doel. RTBH is een noodmaatregel om de rest te redden.

## Beter alternatief bij herhaalde aanvallen

- Een DDoS-scrubbingdienst die schadelijk verkeer eruit filtert en schoon verkeer doorlaat.
- Flowspec bij providers die dat ondersteunen, om gerichter te filteren.

## Voorbereiding

- Spreek vooraf met de provider af welke community je gebruikt en test het met een ongebruikt adres.
- Leg in een draaiboek vast wie het mag activeren en hoe je het weer opheft.

## Controle achteraf

- Controleer in de looking glass van de provider dat het /32 met de community is ontvangen.
- Haal de aankondiging weg na de aanval en controleer dat het adres weer bereikbaar is.
---
id: bgp-route-flapping-dampening
title: Route flapping en route dampening: waarom instabiele routes worden onderdrukt
category: netwerken
subcategory: Routing
description: Legt uit wat route flapping is, welke schade het aanricht en hoe route dampening met strafpunten, onderdrukking en halveringstijd een flappende route tijdelijk negeert.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, BGP, Routing]
tags: [route-flapping, dampening, penalty, suppress-limit, reuse-limit, half-life, bgp, convergentie, stabiliteit]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 2439 | https://datatracker.ietf.org/doc/html/rfc2439 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een route na herstel van een storing nog een tijd onbereikbaar kan blijven.

## Route flapping

Een route die steeds verschijnt en verdwijnt, bijvoorbeeld door een slechte verbinding die op en neer gaat. Elke wijziging wordt door het netwerk doorgegeven en laat routers opnieuw rekenen.

## Route dampening

Een router houdt per route **strafpunten** bij:

| Begrip | Betekenis | Typische waarde |
| --- | --- | --- |
| Penalty | Punten per flap | 1000 |
| Suppress limit | Boven deze waarde wordt de route onderdrukt | 2000 |
| Half-life | Na deze tijd is de straf gehalveerd | 15 minuten |
| Reuse limit | Onder deze waarde wordt de route weer gebruikt | 750 |

Een route die drie keer snel flapt, wordt dus onderdrukt en blijft dat tot de straf onder de reuse limit zakt, ook als de verbinding inmiddels stabiel is.

## Afweging

Oude standaardwaarden bleken te streng: routes werden na een paar normale wijzigingen al lang onderdrukt. Latere aanbevelingen (RFC 7196) gebruiken hogere grenzen. Dampening wordt daarom voorzichtig ingezet.

## Op Cisco IOS

```text
router bgp 65001
 bgp dampening
show ip bgp dampening dampened-paths
clear ip bgp dampening
```

## Controle achteraf

- Na een storing: controleer of een route onderdrukt is voordat je verder zoekt naar een fout in het netwerk.
---
id: routing-loop-herkennen-ttl-expired
title: Een routeringslus herkennen aan TTL expired en herhalende hops in traceroute
category: netwerken
subcategory: Troubleshooting
description: Laat zien hoe een routeringslus eruitziet in ping en traceroute, welke configuratiefouten er meestal achter zitten en hoe je de lus systematisch opspoort en oplost.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Routing, ICMP]
tags: [routing-loop, ttl-expired, traceroute, herhalende-hops, statische-route, standaardroute, redistributie, diagnose, icmp]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: IETF RFC 1812 | https://datatracker.ietf.org/doc/html/rfc1812 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een storing waarbij een netwerk niet bereikbaar is herkennen als routeringslus en de oorzaak vinden.

## Symptomen

Ping geeft geen time-out maar:

```text
Reply from 10.0.12.2: TTL expired in transit.
```

Traceroute toont twee of drie routers die zich steeds herhalen:

```text
 3  10.0.12.1
 4  10.0.12.2
 5  10.0.12.1
 6  10.0.12.2
```

## Veelvoorkomende oorzaken

- **Twee standaardroutes naar elkaar:** router A heeft een standaardroute naar B, en B naar A. Een onbekende bestemming gaat heen en weer.
- **Ontbrekende route aan één kant:** B kent het doelnetwerk niet en stuurt het via de standaardroute terug naar A.
- **Redistributie** tussen twee routeringsprotocollen op twee plekken zonder filter.
- **Samenvattende route** zonder null-route: een niet-bestaand subnet binnen de samenvatting gaat rond.

## Opsporen

1. Neem de twee routers die in de lus voorkomen.
2. Vraag op beide de route naar het doeladres op:

```text
show ip route 172.16.40.5
```

3. Als A naar B wijst en B naar A, ligt het probleem bij de router die de bestemming eigenlijk direct of via een ander pad hoort te kennen.

## Oplossing

Voeg de ontbrekende specifieke route toe, verwijder de verkeerde standaardroute, of maak een null-route voor de samenvatting.

## Controle achteraf

- Traceroute moet een recht pad zonder herhaling tonen, en ping moet antwoord krijgen (of een nette *unreachable*).
---
id: isis-concept-vergelijking-ospf
title: IS-IS als routeringsprotocol: werking en vergelijking met OSPF
category: netwerken
subcategory: Routing
description: Legt uit wat IS-IS is, hoe het als link-state-protocol werkt met niveaus in plaats van areas, waarom providers het veel gebruiken en hoe het zich verhoudt tot OSPF.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, Routing, IS-IS, OSPF]
tags: [is-is, link-state, level-1, level-2, net-adres, ospf, provider, tlv, routeringsprotocol]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 1195 | https://datatracker.ietf.org/doc/html/rfc1195 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten wat IS-IS is als je het tegenkomt in een providernetwerk of datacenter, en de verschillen met OSPF kunnen uitleggen.

## Werking

IS-IS (Intermediate System to Intermediate System) is net als OSPF een **link-state**-protocol: elke router kent de hele topologie en berekent zelf de kortste paden met het Dijkstra-algoritme.

## Verschillen met OSPF

| | OSPF | IS-IS |
| --- | --- | --- |
| Transport | Over IP (protocol 89) | Direct over laag 2, niet over IP |
| Hiërarchie | Areas rond backbone area 0 | Level 1 (binnen een gebied) en Level 2 (backbone) |
| Grens | Area border router op een interface | Een router hoort als geheel bij een gebied |
| Uitbreidbaarheid | Nieuwe LSA-typen nodig | Nieuwe informatie via TLV's |
| IPv6 | Aparte versie (OSPFv3) | Dezelfde instantie met extra TLV's |
| Adressering van routers | Router-ID | NET-adres (bijvoorbeeld `49.0001.0100.0000.0001.00`) |

## Waarom providers het gebruiken

- Omdat het niet over IP loopt, is het minder gevoelig voor aanvallen via IP.
- Het schaalt goed naar grote, platte netwerken.
- Nieuwe functies (zoals segment routing) zijn makkelijk toe te voegen.

## Wanneer kies je welke

In bedrijfsnetwerken is OSPF gebruikelijker en beter bekend bij beheerders. IS-IS kom je vooral tegen bij providers en grote datacenters.

## Controle achteraf

- Kun je uitleggen waarom een IS-IS-buurrelatie werkt zonder dat de routers IP-adressen in hetzelfde subnet hebben? (Antwoord: het protocol gebruikt laag 2.)
---
id: bgp-communities-well-known
title: BGP-communities: routes labelen voor beleid, inclusief NO_EXPORT en BLACKHOLE
category: netwerken
subcategory: Routing
description: Legt uit wat BGP-communities zijn, hoe providers ze gebruiken voor verkeerssturing, welke algemeen bekende communities er zijn en hoe je ze op Cisco IOS meestuurt.
kind: concept
platform: Cisco IOS en andere BGP-routers
difficulty: gevorderd
tech: [Netwerken, BGP, Routing]
tags: [bgp-community, no-export, no-advertise, blackhole, large-community, send-community, route-map, local-preference, provider]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: IETF RFC 1997 | https://datatracker.ietf.org/doc/html/rfc1997 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Routes van een label voorzien zodat een buurnetwerk (zoals de provider) weet wat het ermee moet doen.

## Wat een community is

Een getal van 32 bits dat aan een route wordt gehangen, meestal geschreven als `ASN:waarde`, bijvoorbeeld `65001:100`. Een route kan meerdere communities hebben. Ze veranderen niets aan de route zelf, maar routers kunnen er beleid op toepassen.

## Algemeen bekende communities

| Community | Betekenis |
| --- | --- |
| NO_EXPORT | Niet doorgeven buiten het eigen AS (of confederatie) |
| NO_ADVERTISE | Aan geen enkele buur doorgeven |
| NO_EXPORT_SUBCONFED (local-AS) | Niet buiten het eigen sub-AS doorgeven |
| BLACKHOLE (65535:666) | Verzoek om verkeer naar deze bestemming weg te gooien |

## Gebruik door providers

Providers publiceren vaak een lijst met eigen communities, bijvoorbeeld om:

- de Local Preference bij hen te verlagen (route alleen als back-up gebruiken);
- een route niet naar bepaalde peers door te geven;
- de AS-path te verlengen richting een bepaalde regio.

**Large communities** (RFC 8092) bestaan uit drie getallen en zijn bedoeld voor netwerken met 32-bits AS-nummers.

## Op Cisco IOS

```text
route-map NAAR-ISP permit 10
 set community 64500:80 additive
router bgp 65001
 neighbor 203.0.113.1 route-map NAAR-ISP out
 neighbor 203.0.113.1 send-community
```

Zonder `send-community` stuurt IOS de communities niet mee.

## Controle achteraf

```text
show ip bgp 198.51.100.0/24
```

- Controleer in de looking glass van de provider of de community bij hen aankomt.
---
id: bgp-route-reflector-concept
title: BGP route reflectors: het full mesh van iBGP vermijden
category: netwerken
subcategory: Routing
description: Legt uit waarom iBGP normaal een volledig mesh tussen alle routers vereist, hoe een route reflector dat oplost, hoe lussen worden voorkomen en waarom je er altijd twee neemt.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, BGP, Routing]
tags: [route-reflector, ibgp, full-mesh, cluster-id, originator-id, schaalbaarheid, redundantie, bgp, rr-client]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 4456 | https://datatracker.ietf.org/doc/html/rfc4456 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe grote netwerken BGP intern schaalbaar houden.

## Het probleem

Een router geeft een route die hij via iBGP heeft geleerd **niet** door aan andere iBGP-buren. Dat voorkomt lussen, maar betekent dat elke iBGP-router met elke andere een sessie nodig heeft. Bij `n` routers zijn dat `n × (n − 1) / 2` sessies: bij 20 routers al 190.

## De oplossing

Een **route reflector** (RR) mag iBGP-routes wél doorgeven aan zijn **clients**. Elke router hoeft dan alleen een sessie met de route reflector(s) te hebben.

## Lussen voorkomen

| Kenmerk | Functie |
| --- | --- |
| ORIGINATOR_ID | Router-ID van de oorspronkelijke afzender; die router negeert zijn eigen route als hij terugkomt |
| CLUSTER_LIST | Lijst van clusters waar de route doorheen ging; een RR negeert routes met zijn eigen cluster-ID |

## Redundantie

Eén route reflector is een single point of failure voor de routeringsinformatie. Gebruik er minimaal twee; elke client heeft met beide een sessie.

## Let op

Een route reflector geeft alleen zijn **eigen beste route** door. Clients zien dus niet alle mogelijke paden. Dat kan leiden tot minder optimale routes; extra functies (zoals add-path) lossen dat op.

## Controle achteraf

```text
show ip bgp neighbors | include Route-Reflector
show ip bgp 198.51.100.0/24
```

- Controleer op een client dat routes van andere clients binnenkomen met een ORIGINATOR_ID en CLUSTER_LIST.
