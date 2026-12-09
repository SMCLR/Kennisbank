---
id: wat-gebeurt-er-bij-url-intypen
title: Wat er gebeurt als je een webadres intypt: van DNS tot weergave
category: netwerken
subcategory: Basisbegrippen
description: Volgt stap voor stap wat er in het netwerk gebeurt als iemand een URL intypt, van DHCP-instellingen, ARP en DNS tot TCP, TLS, HTTP en het laden van de pagina, met bij elke stap wat er mis kan gaan.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, DNS, TCP, TLS, HTTP]
tags: [url, dns, arp, tcp-handshake, tls-handshake, http, osi-model, troubleshooting, basisbegrippen]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IETF RFC 9110 | https://datatracker.ietf.org/doc/html/rfc9110 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het hele pad van een webverzoek kennen, zodat je bij een storing weet welke stap je moet controleren.

## Stappen

| Stap | Wat gebeurt er | Wat kan misgaan |
| --- | --- | --- |
| 0. Instellingen | De pc heeft een IP-adres, subnetmasker, gateway en DNS-server (vaak via DHCP) | APIPA-adres 169.254.x.x, verkeerde gateway |
| 1. Cache | Browser en besturingssysteem kijken of het adres al bekend is | Verouderde cache |
| 2. DNS | De pc vraagt de DNS-server om het IP-adres van de naam | DNS-server onbereikbaar, NXDOMAIN, verkeerd record |
| 3. ARP | Het doel ligt buiten het eigen netwerk, dus de pc zoekt het MAC-adres van de gateway | Gateway reageert niet |
| 4. Routering | Routers sturen het pakket stap voor stap naar het doel | Ontbrekende route, firewall |
| 5. TCP | Driewegshandshake met de server (SYN, SYN-ACK, ACK) op poort 443 | Poort dicht, time-out |
| 6. TLS | Versleutelde verbinding opzetten, servercertificaat controleren | Certificaat verlopen, verkeerde naam, oude TLS-versie |
| 7. HTTP | De browser vraagt de pagina op | 404, 500, doorverwijzingen |
| 8. Laden | Afbeeldingen, scripts en stijlen worden opgehaald, vaak van andere domeinen | Geblokkeerd door filter of adblocker |

## Troubleshooten met deze volgorde

```powershell
ipconfig /all
Resolve-DnsName www.example.nl
Test-NetConnection www.example.nl -Port 443
```

Werkt stap 2 niet, dan heeft stap 5 testen geen zin. Werk altijd van onder naar boven.

## Controle achteraf

- Kun je bij een foutmelding (bijvoorbeeld "DNS_PROBE_FINISHED_NXDOMAIN" of "certificaat ongeldig") aanwijzen bij welke stap het misgaat?
---
id: netwerktopologieen-ster-ring-mesh-bus
title: Netwerktopologieën: ster, bus, ring, mesh en boom
category: netwerken
subcategory: Basisbegrippen
description: Vergelijkt de klassieke fysieke en logische netwerktopologieën op betrouwbaarheid, kosten en gebruik, met voorbeelden uit moderne netwerken.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Netwerkontwerp]
tags: [topologie, ster, bus, ring, mesh, boom, fysieke-topologie, logische-topologie, basisbegrippen]
wp: [B1-K2-W1]
status: general
source: IEEE 802-standaarden | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerktekeningen kunnen lezen en de voor- en nadelen van een opbouw kunnen benoemen.

## Overzicht

| Topologie | Opbouw | Voordeel | Nadeel | Voorbeeld nu |
| --- | --- | --- | --- | --- |
| Ster | Alles op één centraal punt | Eenvoudig, één kabel kapot raakt één apparaat | Centraal punt is een SPOF | Werkplekken op een switch |
| Bus | Alles op één gedeelde kabel | Weinig kabel | Eén breuk legt alles plat | Oud coax-Ethernet; nu nog in sommige industriële bussen |
| Ring | Elk apparaat met twee buren | Voorspelbaar | Eén breuk splitst de ring (tenzij redundant) | Glasvezelringen bij providers, industriële ringen |
| Mesh (volledig) | Iedereen met iedereen | Zeer betrouwbaar | Veel verbindingen | Kern van providernetwerken, spine-leaf (gedeeltelijk) |
| Boom (hiërarchisch) | Sterren die aan elkaar hangen | Schaalbaar | Bovenste niveau is kritiek | Campusnetwerk met kern, distributie en toegang |

## Fysiek en logisch

- **Fysiek:** hoe de kabels liggen.
- **Logisch:** hoe het verkeer stroomt. Een ster van kabels kan logisch een ring zijn, en wifi is fysiek "lucht" maar logisch een ster rond het access point.

## Volledige mesh tellen

Het aantal verbindingen bij `n` apparaten is `n × (n − 1) / 2`. Bij 10 apparaten zijn dat 45 verbindingen. Daarom wordt volledige mesh alleen gebruikt waar het echt moet.

## Controle achteraf

- Benoem in het netwerk van je school of stagebedrijf welke topologie op welk niveau wordt gebruikt.
---
id: lan-wan-man-pan-netwerktypen
title: Netwerktypen: PAN, LAN, WLAN, MAN, WAN en SD-WAN
category: netwerken
subcategory: Basisbegrippen
description: Legt de verschillende netwerktypen uit naar omvang en gebruik, met voorbeelden, typische technieken en wie het netwerk meestal beheert.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, LAN, WAN]
tags: [pan, lan, wlan, man, wan, sd-wan, netwerktypen, basisbegrippen, campus]
wp: [B1-K2-W1]
status: general
source: IEEE 802-standaarden | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrippen over netwerkomvang goed gebruiken in documentatie en gesprekken.

## Overzicht

| Type | Omvang | Voorbeelden van techniek | Beheer |
| --- | --- | --- | --- |
| PAN (Personal Area Network) | Een paar meter | Bluetooth, USB | Gebruiker |
| LAN (Local Area Network) | Gebouw of verdieping | Ethernet, switches | Eigen IT-afdeling |
| WLAN | Zelfde als LAN, draadloos | Wifi | Eigen IT-afdeling |
| CAN (Campus Area Network) | Meerdere gebouwen op één terrein | Glasvezel tussen gebouwen | Eigen IT-afdeling |
| MAN (Metropolitan Area Network) | Stad of regio | Glasvezelringen | Provider of gemeente |
| WAN (Wide Area Network) | Land of wereld | Internet, MPLS, VPN | Providers; eigen beheer van de randapparatuur |

## SD-WAN

Software-Defined WAN gebruikt meerdere soorten verbindingen (internet, 4G/5G, MPLS) tegelijk en kiest per toepassing het beste pad. Het beleid wordt centraal ingesteld.

- Voordelen: goedkopere verbindingen combineren, snelle uitrol van nieuwe vestigingen, betere prestaties voor cloudtoepassingen.
- Aandachtspunten: afhankelijkheid van één leverancier en zijn beheerportaal.

## Controle achteraf

- Kun je per onderdeel van het netwerk van een organisatie met meerdere vestigingen aangeven welk type het is en wie het beheert?
---
id: vertraging-onderdelen-propagatie-serialisatie
title: Waaruit vertraging bestaat: propagatie, serialisatie, verwerking en wachtrijen
category: netwerken
subcategory: Prestaties
description: Legt de vier onderdelen van netwerkvertraging uit met formules en voorbeelden, en welke ervan je kunt beïnvloeden met meer bandbreedte, QoS of een ander pad.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Prestaties]
tags: [latency, propagatievertraging, serialisatievertraging, wachtrijvertraging, verwerkingsvertraging, bandbreedte, qos, bufferbloat, prestaties]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een vertragingsprobleem ontleden en de maatregel kiezen die echt helpt.

## De vier onderdelen

| Onderdeel | Oorzaak | Formule / grootte |
| --- | --- | --- |
| Propagatie | Afstand en lichtsnelheid in het medium | ca. 5 µs per km glasvezel |
| Serialisatie | Tijd om bits op de lijn te zetten | pakketgrootte (bits) / linksnelheid (bit/s) |
| Verwerking | Router of switch bekijkt het pakket | Microseconden bij moderne apparatuur |
| Wachtrij | Pakket wacht omdat de link bezig is | Van 0 tot honderden ms bij drukte |

## Serialisatie: voorbeelden

Een pakket van 1500 bytes = 12.000 bits:

| Linksnelheid | Serialisatietijd |
| --- | --- |
| 1 Mbit/s | 12 ms |
| 100 Mbit/s | 0,12 ms |
| 1 Gbit/s | 0,012 ms |

Op langzame lijnen is serialisatie dus merkbaar; op snelle lijnen nauwelijks.

## Wat helpt waartegen

| Maatregel | Helpt tegen |
| --- | --- |
| Meer bandbreedte | Serialisatie en wachtrij |
| QoS | Wachtrij voor belangrijk verkeer |
| Ander pad of server dichterbij | Propagatie |
| Kleinere buffers of slimme wachtrijen (bufferbloat bestrijden) | Wachtrij |

Meer bandbreedte helpt **niet** tegen propagatie: Amsterdam–New York blijft even ver.

## Controle achteraf

- Meet een ping op een rustig en een druk moment. Het verschil is vrijwel helemaal wachtrijvertraging.
---
id: protocol-overhead-berekenen-headers
title: Protocoloverhead berekenen: hoeveel van je bandbreedte is echte data
category: netwerken
subcategory: Prestaties
description: Laat zien hoeveel bytes Ethernet, IP, TCP en eventuele VPN-headers aan elk pakket toevoegen, hoe je daarmee de maximale nuttige doorvoer berekent en waarom een snelheidstest nooit precies de lijnsnelheid haalt.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Ethernet, TCP/IP, Prestaties]
tags: [overhead, headers, goodput, doorvoer, ethernet-overhead, tcp-header, ipsec-overhead, mtu, snelheidstest]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IEEE 802.3 | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verklaren waarom een gigabitverbinding in een test zo'n 940 Mbit/s haalt, en wat een VPN kost aan doorvoer.

## Headers per laag (IPv4, TCP)

| Laag | Bytes |
| --- | --- |
| Ethernet: preambule + begin-van-frame | 8 |
| Ethernet: header | 14 |
| Ethernet: FCS | 4 |
| Ethernet: interframe gap | 12 |
| IPv4-header | 20 |
| TCP-header (met tijdstempels, gangbaar) | 32 |

## Berekening bij een MTU van 1500

```text
data per pakket   = 1500 − 20 (IP) − 32 (TCP) = 1448 bytes
op de lijn        = 1500 + 8 + 14 + 4 + 12 = 1538 bytes
efficiëntie       = 1448 / 1538 ≈ 94,1 %
op 1 Gbit/s       ≈ 941 Mbit/s nuttige data
```

## Extra overhead

| Toevoeging | Extra bytes (ongeveer) |
| --- | --- |
| VLAN-tag | 4 |
| IPv6 in plaats van IPv4 | +20 |
| PPPoE | 8 |
| WireGuard | 60 (IPv4) tot 80 (IPv6) |
| IPsec (ESP in tunnelmodus) | 50–73, afhankelijk van algoritmen |

Kleine pakketten hebben verhoudingsgewijs veel meer overhead. Spraakverkeer (kleine pakketten) heeft daarom een slechte efficiëntie.

## Controle achteraf

- Bereken de verwachte maximale doorvoer van een VPN-tunnel over een lijn van 500 Mbit/s en vergelijk die met een meting met iperf3.
---
id: ieee-ietf-ripe-wie-regelt-het-internet
title: Wie regelt wat: IEEE, IETF, IANA, RIPE NCC en de Wi-Fi Alliance
category: netwerken
subcategory: Basisbegrippen
description: Legt uit welke organisaties de standaarden en adresruimte van netwerken en internet beheren, van IEEE voor Ethernet en wifi tot de IETF voor RFC's en RIPE NCC voor IP-adressen in Europa.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Internet, Standaarden]
tags: [ieee, ietf, rfc, iana, icann, ripe-ncc, wi-fi-alliance, standaarden, rir]
wp: [B1-K2-W1]
status: general
source: IETF | https://www.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten waar een standaard vandaan komt en waar je de officiële bron vindt.

## Organisaties

| Organisatie | Wat ze doen | Voorbeelden |
| --- | --- | --- |
| **IEEE** | Standaarden voor laag 1 en 2 | 802.3 (Ethernet), 802.11 (wifi), 802.1Q (VLAN), 802.1X |
| **IETF** | Internetprotocollen, gepubliceerd als RFC's | IP, TCP, DNS, HTTP, BGP |
| **IANA** (onder ICANN) | Centrale registers: IP-adresblokken, AS-nummers, poortnummers, rootzone van DNS | Lijst van bekende poorten |
| **RIR's** | Verdelen IP-adressen en AS-nummers per regio | RIPE NCC (Europa, Midden-Oosten), ARIN, APNIC, LACNIC, AFRINIC |
| **Wi-Fi Alliance** | Certificering en namen van wifi | Wi-Fi 6, WPA3 |
| **ITU** | Telecomstandaarden | Glasvezel naar huis, oudere spraakcodecs (G.711) |

## RFC's lezen

- Elke RFC heeft een nummer en verandert niet meer na publicatie. Een nieuwere RFC kan een oudere vervangen (*obsoletes*) of aanvullen (*updates*).
- Niet elke RFC is een standaard: er zijn ook informatieve en experimentele RFC's.
- Te vinden op `datatracker.ietf.org` en `rfc-editor.org`.

## In Nederland

RIPE NCC zit in Amsterdam. Providers en grotere organisaties vragen daar IP-adressen en AS-nummers aan.

## Controle achteraf

- Zoek de RFC op die DNS beschrijft, en kijk welke latere RFC's hem bijwerken.
