---
id: frrouting-ospf-linux-vtysh
title: OSPF op een Linux-router met FRRouting (vtysh)
category: netwerken
subcategory: Linux als router
description: Laat zien hoe je FRRouting installeert, de OSPF-daemon inschakelt en via vtysh een OSPF-buurrelatie en routes opzet en controleert, met een syntax die lijkt op Cisco IOS.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Linux, OSPF, FRRouting]
tags: [frrouting, frr, vtysh, ospf, linux-router, ospfd, buurrelatie, ip-forward, routing]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: FRRouting-documentatie | https://docs.frrouting.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Linux-machine laten deelnemen aan OSPF, bijvoorbeeld als router in een lab of als virtuele router tussen netwerken.

## Installeren en inschakelen

```bash
sudo apt install frr
sudo sed -i 's/^ospfd=no/ospfd=yes/' /etc/frr/daemons
sudo systemctl restart frr
sudo sysctl -w net.ipv4.ip_forward=1
```

Zet `ip_forward` ook blijvend in `/etc/sysctl.d/`, anders routeert de machine niet na een herstart.

## Configureren in vtysh

```text
sudo vtysh
configure terminal
router ospf
 ospf router-id 10.255.0.1
 passive-interface default
 no passive-interface eth1
exit
interface eth1
 ip ospf area 0
exit
interface eth2
 ip ospf area 0
exit
end
write memory
```

- `passive-interface default` voorkomt dat OSPF op alle interfaces buren zoekt. Alleen `eth1` mag buren hebben; het netwerk van `eth2` wordt wel aangekondigd.
- `write memory` slaat op in `/etc/frr/frr.conf`.

## Controleren

```text
show ip ospf neighbor
show ip ospf interface eth1
show ip route ospf
```

De buur moet in de staat `Full` staan.

## Veelvoorkomende fouten

- De firewall blokkeert OSPF (IP-protocol 89). Sta het toe op de interface naar de buren.
- Verschillende MTU of hello- en dead-tijden aan beide kanten: de buurrelatie blijft hangen.

## Controle achteraf

- Ping vanaf een host achter de Linux-router een netwerk dat via OSPF is geleerd.
---
id: frrouting-bgp-sessie-vtysh
title: Een eBGP-sessie opzetten op Linux met FRRouting, inclusief verplichte filters
category: netwerken
subcategory: Linux als router
description: Laat zien hoe je met FRRouting een eBGP-buur configureert, een eigen prefix aankondigt en filters toepast, en waarom FRR zonder route-map standaard geen routes uitwisselt met eBGP-buren.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Linux, BGP, FRRouting]
tags: [frrouting, bgp, ebgp, vtysh, route-map, prefix-list, ebgp-requires-policy, show-bgp-summary, linux-router]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: FRRouting-documentatie | https://docs.frrouting.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een BGP-sessie maken tussen een Linux-router en een andere router (in een lab of met een provider) en alleen de bedoelde routes uitwisselen.

## Inschakelen

```bash
sudo sed -i 's/^bgpd=no/bgpd=yes/' /etc/frr/daemons
sudo systemctl restart frr
```

## Configuratie

```text
sudo vtysh
configure terminal
ip prefix-list EIGEN seq 10 permit 198.51.100.0/24
ip prefix-list ALLES-STANDAARD seq 10 permit 0.0.0.0/0
route-map NAAR-BUUR permit 10
 match ip address prefix-list EIGEN
exit
route-map VAN-BUUR permit 10
 match ip address prefix-list ALLES-STANDAARD
exit
router bgp 65010
 bgp router-id 10.255.0.1
 neighbor 203.0.113.1 remote-as 65020
 address-family ipv4 unicast
  network 198.51.100.0/24
  neighbor 203.0.113.1 route-map VAN-BUUR in
  neighbor 203.0.113.1 route-map NAAR-BUUR out
 exit-address-family
end
write memory
```

## Waarom de route-maps nodig zijn

Recente FRR-versies hebben `bgp ebgp-requires-policy` standaard aan: zonder inkomend en uitgaand beleid wisselt een eBGP-sessie **geen** routes uit. Dat beschermt tegen het per ongeluk doorgeven van alle routes. Schrijf dus altijd filters in plaats van deze beveiliging uit te zetten.

`network` kondigt het prefix alleen aan als het exact zo in de routeringstabel staat (bijvoorbeeld via een interface of een statische route naar `blackhole`).

## Controleren

```text
show bgp summary
show bgp ipv4 unicast
show bgp ipv4 unicast neighbors 203.0.113.1 advertised-routes
```

## Controle achteraf

- De sessie staat op `Established` en de buur ontvangt alleen 198.51.100.0/24.
---
id: geen-nat-tussen-interne-netwerken
title: Routeren in plaats van NAT tussen interne netwerken
category: netwerken
subcategory: NAT
description: Legt uit waarom NAT tussen eigen interne netwerken (VLAN's, vestigingen, VPN's) meestal een slechte keuze is, welke problemen het geeft en in welke uitzonderingen het wel nodig is.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, NAT, Routing, Firewall]
tags: [nat, routering, interne-netwerken, logging, overlappende-subnetten, vpn, firewall, ontwerp, troubleshooting]
wp: [B1-K2-W2, P2-K1-W1, P2-K2-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het koppelen van netwerken de juiste keuze maken tussen gewoon routeren en adresvertaling.

## Waarom liever routeren

- **Herleidbaarheid:** met NAT zie je op de server het adres van de NAT-router in plaats van de echte client. Logs en incidentonderzoek worden lastiger.
- **Toegangsregels:** firewallregels op basis van het echte bronadres werken niet meer.
- **Protocollen:** protocollen die adressen in de inhoud dragen (zoals SIP, FTP, sommige Windows-diensten) kunnen breken.
- **Verbindingen andersom:** van de andere kant een verbinding opzetten vraagt extra port forwarding.
- **Complexiteit:** meer regels, meer kans op fouten, lastiger troubleshooten.

Routeer daarom tussen interne netwerken en beperk het verkeer met firewallregels.

## Wanneer NAT wel nodig is

- **Internettoegang** vanaf privé-adressen.
- **Overlappende subnetten:** twee netwerken gebruiken hetzelfde bereik (bijvoorbeeld na een fusie of bij een VPN met een partner). Dan is NAT een tijdelijke oplossing tot er wordt omgenummerd.
- **Verplichting van een partner** die alleen één bronadres accepteert.

## Controle achteraf

- Controleer in het log van een interne server dat het echte adres van de client zichtbaar is.
- Documenteer elke NAT-regel tussen interne netwerken met de reden en een einddatum.
---
id: mpls-basis-labels-lsp-pe-p-ce
title: MPLS in het kort: labels, LSP's en de rollen CE, PE en P
category: netwerken
subcategory: WAN en routing
description: Legt uit hoe MPLS pakketten op basis van labels door een providernetwerk stuurt, wat een Label Switched Path is, welke rol CE-, PE- en P-routers hebben en hoe een MPLS L3VPN klanten gescheiden houdt.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, MPLS, WAN, VRF]
tags: [mpls, label, lsp, ldp, pe-router, p-router, ce-router, l3vpn, vrf]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: IETF RFC 3031 | https://datatracker.ietf.org/doc/html/rfc3031 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wat er gebeurt in een zakelijke WAN-dienst van een provider op basis van MPLS, zodat je de grens van je eigen beheer kent.

## Labels in plaats van IP-adressen

Bij de ingang van het providernetwerk krijgt een pakket een kort **label** van 20 bits. De routers in het netwerk kijken alleen naar dat label en vervangen het bij elke stap. Het pad dat een label volgt, heet een **Label Switched Path (LSP)**. Labels worden tussen routers uitgewisseld met protocollen zoals LDP.

## Rollen

| Rol | Waar | Wat |
| --- | --- | --- |
| CE (Customer Edge) | Bij de klant | Gewone router; weet niets van MPLS |
| PE (Provider Edge) | Rand van de provider | Plakt labels op en haalt ze eraf; houdt per klant een VRF bij |
| P (Provider) | Kern van de provider | Schakelt alleen op label |

## MPLS L3VPN

Elke klant heeft op de PE-routers een eigen **VRF**. Twee klanten mogen daardoor dezelfde privé-adressen gebruiken. Voor de klant voelt het WAN als één grote router die al zijn vestigingen verbindt.

## Wat dit voor jouw beheer betekent

- Je beheert meestal alleen de CE-router. Tussen CE en PE loopt statische routering of een routeringsprotocol (vaak BGP).
- Storingen binnen het MPLS-netwerk zie je niet in traceroute: de providerhops zijn vaak verborgen.
- QoS-markeringen moeten passen bij de klassen die de provider ondersteunt.

## Controle achteraf

- Leg in de documentatie per vestiging vast: CE-adres, PE-adres, routeringsprotocol en de afspraken over bandbreedte en QoS.
---
id: segment-routing-concept
title: Segment routing: het pad vooraf in het pakket vastleggen
category: netwerken
subcategory: WAN en routing
description: Legt het idee achter segment routing uit (een lijst segmenten bepaalt het pad), de varianten SR-MPLS en SRv6, en wat het vereenvoudigt ten opzichte van klassieke MPLS met LDP en RSVP-TE.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, Segment routing, MPLS, IPv6]
tags: [segment-routing, sr-mpls, srv6, sid, traffic-engineering, source-routing, is-is, ospf, provider]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: IETF RFC 8402 | https://datatracker.ietf.org/doc/html/rfc8402 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een modern begrip uit provider- en datacenternetwerken kunnen plaatsen.

## Het idee

De router aan de ingang zet in het pakket een **lijst met segmenten**. Elk segment is een instructie, zoals "ga naar router X via het kortste pad" of "gebruik deze specifieke link". Routers onderweg voeren steeds de bovenste instructie uit.

Elk segment heeft een **Segment ID (SID)**. De SID's worden verspreid via uitbreidingen van IS-IS of OSPF, zodat geen apart protocol nodig is.

## Varianten

| Variant | Hoe het segment wordt gedragen |
| --- | --- |
| SR-MPLS | Als MPLS-labels |
| SRv6 | Als IPv6-adressen in een extension header |

## Voordelen

- Geen LDP of RSVP-TE meer nodig: minder protocollen in het netwerk.
- **Traffic engineering:** bepaald verkeer (bijvoorbeeld spraak) een ander pad laten nemen dan bulkverkeer.
- Snelle omleiding bij storingen met vooraf berekende alternatieve paden.

## Relevantie voor beheerders

Op kantoor- of campusniveau kom je segment routing zelden tegen. Je ziet het wel in documentatie van providers, SD-WAN-diensten en grote datacenters.

## Controle achteraf

- Kun je uitleggen waarom bij segment routing de kernrouters per stroom geen status hoeven bij te houden? (Antwoord: het pad zit in het pakket.)
---
id: firewallregels-opschonen-rule-review
title: Firewallregels opschonen: een periodieke rule review uitvoeren
category: netwerken
subcategory: Firewall
description: Een werkwijze om een gegroeide regelset te beoordelen met hit counts, ongebruikte en overschaduwde regels, te ruime any-any-regels en ontbrekende eigenaar of reden, en om regels veilig in fasen te verwijderen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Firewall, Beveiliging]
tags: [rule-review, firewallregels, hit-count, overschaduwde-regel, any-any, opschonen, eigenaar, change, audit]
wp: [B1-K2-W2, P2-K2-W2, B1-K3-W2]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een firewall overzichtelijk en veilig houden. Regels die niemand meer begrijpt, worden anders nooit weggehaald.

## Stappen

1. **Exporteer** de regelset met hit counts (aantal keren dat een regel is gebruikt) en de datum van het laatste gebruik.
2. **Ongebruikte regels:** geen hits in de afgelopen 90 dagen (of een cyclus die bij de organisatie past, denk aan jaarafsluiting).
3. **Overschaduwde regels:** een regel die nooit kan matchen omdat een eerdere, ruimere regel hetzelfde verkeer al afhandelt.
4. **Te ruime regels:** `any` als bron, doel of dienst. Vervang door specifieke adressen en poorten.
5. **Documentatie:** elke regel heeft een eigenaar, een reden (ticket of change) en zo nodig een einddatum.
6. **Tijdelijke regels:** regels voor een project of storing die nooit zijn verwijderd.

## Veilig verwijderen in fasen

1. Leg de voorgestelde wijzigingen vast in een change.
2. **Schakel uit** in plaats van te verwijderen, en zet logging aan op de standaardweigering.
3. Wacht een afgesproken periode en kijk of er klachten of geweigerd verkeer verschijnen.
4. Verwijder daarna definitief.

## Afspraken voor de toekomst

- Nieuwe regels alleen via een aanvraag met eigenaar en reden.
- Regels krijgen een duidelijke naam of omschrijving.
- Plan de review periodiek, bijvoorbeeld elk halfjaar.

## Controle achteraf

- Vergelijk het aantal regels voor en na, en controleer dat de standaardregel `deny` is en logt.
