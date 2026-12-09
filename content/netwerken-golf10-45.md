---
id: evpn-vxlan-control-plane-concept
title: EVPN als control plane voor VXLAN: MAC-adressen via BGP leren
category: netwerken
subcategory: Datacenter
description: Legt uit waarom VXLAN zonder control plane verkeer flooded, hoe EVPN met BGP MAC- en IP-adressen tussen switches uitwisselt, en wat distributed anycast gateway en ARP-suppressie opleveren.
kind: concept
platform: Datacenter
difficulty: gevorderd
tech: [Netwerken, VXLAN, EVPN, BGP]
tags: [evpn, vxlan, vtep, bgp-evpn, route-type-2, anycast-gateway, arp-suppressie, overlay, datacenter]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: IETF RFC 7432 | https://datatracker.ietf.org/doc/html/rfc7432 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe moderne datacenters laag 2-netwerken over een gerouteerde spine-leaf-onderlaag aanbieden.

## VXLAN in het kort

VXLAN verpakt Ethernetframes in UDP-pakketten (poort 4789), zodat een VLAN over een laag 3-netwerk kan worden doorgetrokken. De switches die in- en uitpakken heten **VTEP's**. Elk virtueel netwerk heeft een **VNI** (in plaats van een VLAN-nummer, tot ongeveer 16 miljoen).

## Het probleem zonder control plane

Zonder extra protocol moeten VTEP's net als een gewone switch leren door te floodden: onbekend verkeer en broadcasts gaan naar alle andere VTEP's (via multicast of kopieën). Dat schaalt slecht.

## Wat EVPN toevoegt

EVPN gebruikt **BGP** om tussen VTEP's uit te wisselen welke MAC- en IP-adressen achter welke VTEP zitten.

| EVPN-route | Inhoud |
| --- | --- |
| Type 2 | MAC-adres (en eventueel IP-adres) achter een VTEP |
| Type 3 | Welke VTEP's in een VNI meedoen (voor broadcastverkeer) |
| Type 5 | IP-prefixen, voor routering tussen netwerken |

## Voordelen

- **Minder flooding:** VTEP's weten vooraf waar een adres zit.
- **ARP-suppressie:** de lokale switch beantwoordt ARP-vragen zelf, omdat hij het antwoord al via BGP kent.
- **Distributed anycast gateway:** elke leaf-switch heeft hetzelfde gateway-adres, zodat verkeer direct op de eerste switch wordt gerouteerd, waar een VM ook naartoe verhuist.
- **Multihoming:** een server met twee kabels naar twee leaf-switches, zonder MLAG.

## Controle achteraf

- Kun je uitleggen waarom een VM die naar een ander rack verhuist bij EVPN hetzelfde gateway-adres houdt en direct weer bereikbaar is?
---
id: macsec-8021ae-linkversleuteling
title: MACsec (802.1AE): versleuteling op de verbinding tussen switches
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit hoe MACsec Ethernetverkeer per link versleutelt, waar het wordt toegepast (tussen switches, tussen gebouwen, over huurlijnen), hoe sleutels worden uitgewisseld en wat het verschil is met IPsec.
kind: concept
platform: Switches en routers
difficulty: gevorderd
tech: [Netwerken, Beveiliging, Ethernet]
tags: [macsec, 802-1ae, mka, linkversleuteling, huurlijn, dark-fiber, ipsec, switch-naar-switch, sak]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: IEEE 802.1AE | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten wanneer en hoe je Ethernetverbindingen versleutelt die buiten je eigen gebouw lopen.

## Werking

- MACsec versleutelt elk Ethernetframe tussen twee direct verbonden apparaten (hop voor hop).
- Het werkt op laag 2, dus alle protocollen erboven worden mee beschermd, ook ARP, LLDP en routeringsprotocollen.
- Versleuteling gebeurt in de hardware van de poort, zonder merkbaar verlies van snelheid (als de hardware het ondersteunt).

## Sleuteluitwisseling

Met **MKA** (MACsec Key Agreement):

- met een vooraf gedeelde sleutel tussen twee switches; of
- via 802.1X, waarbij de sleutel na authenticatie wordt afgeleid.

## Toepassingen

| Toepassing | Waarom |
| --- | --- |
| Glasvezel tussen gebouwen | De kabel loopt over terrein of door ruimtes die je niet volledig beheert |
| Huurlijn of dark fiber | Het verkeer gaat door het netwerk of de kabels van een provider |
| Datacenterkoppelingen | Bescherming van replicatieverkeer |
| Werkplek naar switch | In omgevingen met hoge eisen (minder gebruikelijk) |

## Verschil met IPsec

| | MACsec | IPsec |
| --- | --- | --- |
| Laag | 2, per link | 3, van eindpunt tot eindpunt |
| Over internet | Nee | Ja |
| Snelheid | Lijnsnelheid in hardware | Afhankelijk van de rekenkracht |

## Aandachtspunten

- Beide kanten moeten MACsec ondersteunen, soms alleen op bepaalde poorten of met een licentie.
- Een provider moet de extra bytes per frame (ongeveer 32) doorlaten: controleer de MTU.

## Controle achteraf

- De status van de MACsec-sessie op beide switches is actief, en tellers van versleutelde frames lopen op.
---
id: lorawan-iot-langeafstand-concept
title: LoRaWAN voor IoT-sensoren: ver bereik met weinig energie
category: netwerken
subcategory: IoT
description: Legt uit hoe LoRaWAN met gateways en een netwerkserver sensoren over kilometers verbindt met zeer laag energieverbruik, welke beperkingen er zijn in datasnelheid en zendtijd en wanneer het een goede keuze is.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, IoT, Draadloos]
tags: [lorawan, lora, iot, gateway, netwerkserver, batterij, 868-mhz, sensoren, lpwan]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: LoRa Alliance | https://lora-alliance.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kunnen inschatten of LoRaWAN geschikt is voor een toepassing met sensoren, zoals meters, parkeersensoren of temperatuurbewaking.

## Opbouw

| Onderdeel | Rol |
| --- | --- |
| Sensor (end device) | Meet en zendt af en toe een klein bericht |
| Gateway | Ontvangt berichten over de radio en stuurt ze via internet door |
| Netwerkserver | Ontdubbelt berichten van meerdere gateways, beheert sleutels |
| Applicatieserver | Ontvangt de gegevens en verwerkt ze |

Een sensor is niet aan één gateway gekoppeld: elke gateway binnen bereik ontvangt het bericht.

## Kenmerken

- **Bereik:** enkele kilometers in de stad, verder op het platteland.
- **Energie:** batterijen gaan vaak jaren mee.
- **Frequentie:** in Europa rond 868 MHz, zonder licentie.
- **Datasnelheid:** zeer laag (enkele honderden bits tot enkele kilobits per seconde).
- **Zendtijd:** wettelijk beperkt (duty cycle), dus niet geschikt voor veel of grote berichten.

## Geschikt voor

- Meterstanden, temperatuur, vochtigheid, bezetting.
- Berichten van enkele bytes, een paar keer per uur.

## Niet geschikt voor

- Spraak, video, grote bestanden of continue verbindingen.
- Toepassingen die direct een antwoord nodig hebben.

## Beveiliging

Berichten worden versleuteld met sleutels per apparaat. Beheer die sleutels zorgvuldig; ze worden bij registratie van het apparaat ingesteld.

## Controle achteraf

- Bereken voor een sensor hoeveel bytes per dag hij verstuurt en of dat binnen de beperkingen van LoRaWAN past.
---
id: zigbee-thread-matter-smart-building
title: Zigbee, Thread en Matter: draadloze protocollen voor slimme gebouwen
category: netwerken
subcategory: IoT
description: Vergelijkt Zigbee, Thread en Matter voor slimme verlichting, sensoren en schakelaars, met uitleg over mesh-netwerken, border routers en de gevolgen voor het IP-netwerk en de beveiliging.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, IoT, Draadloos]
tags: [zigbee, thread, matter, mesh, border-router, smart-building, ipv6, iot, 2-4-ghz]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Connectivity Standards Alliance | https://csa-iot.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe slimme apparaten in een gebouw communiceren en wat dat betekent voor het netwerk.

## Vergelijking

| | Zigbee | Thread | Matter |
| --- | --- | --- | --- |
| Wat is het | Radioprotocol en toepassingslaag | IPv6-meshnetwerk | Toepassingsstandaard bovenop IP |
| Radio | 2,4 GHz | 2,4 GHz | Via Thread, wifi of Ethernet |
| IP-gebaseerd | Nee, gateway nodig | Ja (IPv6) | Ja |
| Mesh | Ja | Ja | Via Thread |

## Mesh-netwerken

Bij Zigbee en Thread sturen apparaten met vaste stroom (lampen, stopcontacten) berichten door voor andere apparaten. Batterijapparaten (sensoren) slapen meestal en sturen niets door. Hoe meer vaste apparaten, hoe sterker het mesh.

## Border routers en gateways

- **Zigbee:** een gateway vertaalt tussen Zigbee en het IP-netwerk.
- **Thread:** een **border router** koppelt het Thread-mesh aan het gewone IP-netwerk. Apparaten krijgen IPv6-adressen.
- **Matter:** zorgt dat apparaten van verschillende merken samenwerken, ongeacht of ze via Thread of wifi zijn verbonden.

## Gevolgen voor het netwerk

- Matter en Thread gebruiken **IPv6** en **mDNS** voor ontdekking; over VLAN's heen werkt dat niet zonder extra voorzieningen.
- Zet controllers, border routers en wifi-apparaten van het gebouwbeheer in een eigen IoT-segment.
- Alle drie gebruiken de 2,4 GHz-band, net als wifi; plan kanalen om storing te beperken.

## Controle achteraf

- Kun je voor een slim kantoor aangeven welke apparaten in welk segment komen en hoe de besturing ze bereikt?
---
id: sip-trunk-zakelijke-telefonie
title: Een SIP-trunk: zakelijke telefonie via internet koppelen aan de telefooncentrale
category: netwerken
subcategory: Spraak en video
description: Legt uit wat een SIP-trunk is, hoe die een telefooncentrale (on-premises of in de cloud) met het openbare telefoonnet verbindt, welke netwerkinstellingen nodig zijn en welke problemen vaak voorkomen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, VoIP, SIP]
tags: [sip-trunk, telefooncentrale, pbx, voip, registratie, rtp, sip-alg, qos, nummerbehoud]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IETF RFC 3261 | https://datatracker.ietf.org/doc/html/rfc3261 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe een bedrijfstelefooncentrale met de buitenwereld belt, zodat je het netwerk goed kunt inrichten.

## Wat een SIP-trunk is

Een dienst van een telecomaanbieder waarmee een telefooncentrale (PBX) via een IP-verbinding gesprekken kan voeren met het openbare telefoonnet. Het vervangt de oude ISDN-lijnen. De bedrijfsnummers worden aan de trunk gekoppeld.

## Opbouw

| Onderdeel | Functie |
| --- | --- |
| Telefooncentrale (op locatie of in de cloud) | Beheert toestellen, doorverbinden, keuzemenu's |
| SIP-trunk | Verbinding met de aanbieder, met een aantal gelijktijdige gesprekken |
| Internet of een privéverbinding | Transport van SIP en RTP |

## Netwerkinstellingen

- **Firewall:** SIP (meestal 5060/5061) en de RTP-poortreeks alleen toestaan van en naar de adressen van de aanbieder.
- **SIP ALG uit:** voorkomt dat de firewall SIP-berichten verkeerd aanpast.
- **QoS:** markeer spraak (DSCP EF) en geef het voorrang op de internetlijn.
- **Bandbreedte:** reken per gelijktijdig gesprek ongeveer 90 kbit/s per richting bij G.711.
- **Vast IP-adres:** sommige aanbieders accepteren alleen verkeer van een bekend adres; anders registreert de centrale zich met gebruikersnaam en wachtwoord.

## Veelvoorkomende problemen

| Probleem | Mogelijke oorzaak |
| --- | --- |
| Registratie valt steeds weg | NAT-time-out op de firewall korter dan het registratie-interval |
| Geluid in één richting | NAT, SIP ALG of RTP geblokkeerd |
| Inkomende gesprekken komen niet binnen | Firewall laat SIP van de aanbieder niet toe, of nummer niet gekoppeld |

## Controle achteraf

- Test inkomende en uitgaande gesprekken, ook naar mobiele nummers, en controleer de spraakkwaliteit tijdens een volle internetlijn.
---
id: session-border-controller-sbc
title: Wat een Session Border Controller (SBC) doet in een VoIP-netwerk
category: netwerken
subcategory: Spraak en video
description: Legt uit hoe een Session Border Controller als grenspost voor spraakverkeer werkt, met NAT-afhandeling, beveiliging, codecconversie en koppeling tussen telefoniesystemen, en wanneer je er een nodig hebt.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, VoIP, SIP, Beveiliging]
tags: [sbc, session-border-controller, sip, nat-traversal, toll-fraud, codec-conversie, teams-direct-routing, sip-trunk, voip-beveiliging]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IETF RFC 7092 | https://datatracker.ietf.org/doc/html/rfc7092 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten wat een SBC is als je het tegenkomt in een telefonieontwerp.

## Rol

Een SBC staat op de grens tussen twee spraaknetwerken, bijvoorbeeld tussen de interne telefooncentrale en de SIP-trunk van de aanbieder, of tussen een clouddienst en het telefoonnet. Al het SIP- en RTP-verkeer gaat erdoorheen.

## Functies

| Functie | Wat het doet |
| --- | --- |
| NAT-afhandeling | Herschrijft adressen in SIP en SDP correct, zodat geluid in beide richtingen werkt |
| Beveiliging | Blokkeert scans en inlogpogingen, beperkt het aantal gesprekken, voorkomt misbruik (toll fraud) |
| Topologie verbergen | Interne adressen en systemen zijn van buiten niet zichtbaar |
| Interoperabiliteit | Vertaalt verschillen in SIP-dialecten tussen systemen |
| Codecconversie | Zet de ene codec om in de andere als beide kanten verschillen |
| Versleuteling | Zet SIP over TLS en SRTP om naar intern gebruikt formaat, of andersom |

## Wanneer nodig

- Koppeling van een cloud-vergaderdienst met telefonie (bijvoorbeeld direct routing) vereist vaak een gecertificeerde SBC.
- Bij veel gesprekken, meerdere aanbieders of hoge beveiligingseisen.
- Kleinere omgevingen met een cloudcentrale hebben er meestal geen eigen nodig; de aanbieder heeft er een.

## Controle achteraf

- Kun je in een telefonieontwerp aanwijzen waar de SBC staat en welke twee netwerken hij scheidt?
