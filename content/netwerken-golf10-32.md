---
id: whois-asn-ip-adres-eigenaar-opzoeken
title: De eigenaar van een IP-adres of domein opzoeken met WHOIS, RDAP en ASN-gegevens
category: netwerken
subcategory: Analyse en monitoring
description: Laat zien hoe je met whois, RDAP en BGP-gegevens opzoekt bij welke organisatie en welk autonoom systeem een IP-adres hoort, bijvoorbeeld bij verdachte verbindingen of misbruikmeldingen.
kind: command
platform: Linux, Windows
difficulty: beginner
tech: [Netwerken, Internet, BGP]
tags: [whois, rdap, asn, ip-eigenaar, abuse-contact, ripe-database, bgp, onderzoek, misbruik]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: RIPE NCC | https://www.ripe.net/manage-ips-and-asns/db/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een verdacht IP-adres in een log weten van wie het is en waar je een misbruikmelding kunt doen.

## whois

```bash
whois 193.0.6.139
whois example.nl
```

In de uitvoer staan onder andere:

| Veld | Betekenis |
| --- | --- |
| `inetnum` / `NetRange` | Het adresblok |
| `netname`, `org`, `descr` | Naam van de organisatie |
| `country` | Land van registratie (niet per se de locatie van de server) |
| `abuse-mailbox` / `OrgAbuseEmail` | Adres voor misbruikmeldingen |
| `origin` (in route-objecten) | Het AS-nummer dat het blok aankondigt |

Op Windows is `whois` niet standaard aanwezig; gebruik dan de Sysinternals-versie of de webzoekfunctie van de RIR.

## RDAP

RDAP is de gestructureerde opvolger van whois, met JSON-uitvoer:

```bash
curl -s https://rdap.db.ripe.net/ip/193.0.6.139
```

## AS-nummer

Het autonome systeem laat zien welke provider of cloud het adres aankondigt. Veel looking glasses en BGP-informatiesites tonen het AS bij een IP-adres.

## Let op

- Een adres van een cloudprovider zegt weinig over de werkelijke gebruiker; meld misbruik dan bij de cloudprovider.
- Gegevens van particulieren worden vanwege privacy vaak afgeschermd.

## Controle achteraf

- Je hebt voor een adres de organisatie, het AS-nummer en het abuse-contact gevonden.
---
id: ipv4-uitputting-cgnat-gevolgen
title: IPv4-adressen zijn op: carrier-grade NAT en de gevolgen voor gebruikers
category: netwerken
subcategory: NAT
description: Legt uit waarom er geen nieuwe IPv4-adressen meer zijn, hoe providers met carrier-grade NAT (CGNAT) één publiek adres over veel klanten verdelen, welke problemen dat geeft en hoe je CGNAT herkent.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, IPv4, NAT, IPv6]
tags: [ipv4-uitputting, cgnat, 100-64-0-0, shared-address-space, port-forwarding, ipv6, nat444, provider, troubleshooting]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: IETF RFC 6598 | https://datatracker.ietf.org/doc/html/rfc6598 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een thuis- of mobiele verbinding soms geen bereikbaar publiek adres heeft, en wat dat betekent voor diensten en VPN's.

## Achtergrond

Er bestaan ruim 4 miljard IPv4-adressen. De regionale registers (zoals RIPE NCC) hebben hun voorraad uitgedeeld. Nieuwe providers en groeiende netwerken krijgen nauwelijks nog nieuwe adressen.

## Carrier-grade NAT

- De klant krijgt van de provider een adres uit **100.64.0.0/10** (speciaal hiervoor bedoeld, RFC 6598) of een privéadres.
- De provider vertaalt dat naar een gedeeld publiek adres. Achter één publiek adres zitten veel klanten.
- Thuis is er vaak nog een tweede NAT op de eigen router (NAT444).

## Gevolgen

| Probleem | Uitleg |
| --- | --- |
| Port forwarding werkt niet | Inkomend verkeer komt niet langs de NAT van de provider |
| Eigen VPN-server thuis of op kantoor onbereikbaar | Zelfde oorzaak |
| Blokkades treffen anderen | Een website blokkeert een gedeeld adres door misbruik van één klant |
| Logboeken minder bruikbaar | Een publiek adres hoort niet bij één gebruiker |

## CGNAT herkennen

Vergelijk het WAN-adres op de router met het adres dat een website als "jouw IP" toont. Verschillen ze, of begint het WAN-adres met 100.64 t/m 100.127, dan zit je achter CGNAT.

## Oplossingen

- Een vast publiek IPv4-adres afnemen bij de provider (vaak bij zakelijke abonnementen).
- **IPv6** gebruiken, waarbij elk apparaat een publiek adres heeft.
- Een dienst die verbinding van binnenuit opzet (mesh-VPN, tunnel naar de cloud).

## Controle achteraf

- Stel vast of een locatie achter CGNAT zit voordat je een VPN of extern bereikbare dienst plant.
---
id: sdn-software-defined-networking-concept
title: Software-Defined Networking (SDN): scheiding van besturing en doorsturen
category: netwerken
subcategory: Netwerkontwerp
description: Legt het idee achter SDN uit, de scheiding tussen control plane en data plane, de rol van een centrale controller en hoe dat terugkomt in SD-WAN, datacenterfabrics en cloudnetwerken.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, SDN, Automatisering]
tags: [sdn, control-plane, data-plane, controller, openflow, northbound-api, sd-wan, overlay, netwerkautomatisering]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Open Networking Foundation | https://opennetworking.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wat er bedoeld wordt met "software-defined" en hoe dat het werk van een netwerkbeheerder verandert.

## Klassiek netwerk

Elke switch en router heeft zijn eigen:

- **Control plane:** beslist hoe verkeer moet lopen (routeringsprotocollen, Spanning Tree).
- **Data plane:** stuurt de pakketten werkelijk door.
- **Management plane:** waarop de beheerder inlogt.

Een wijziging betekent: inloggen op elk apparaat apart.

## Het SDN-idee

- Een **centrale controller** heeft overzicht over het hele netwerk en bepaalt het beleid.
- De apparaten voeren vooral uit (data plane) en krijgen hun instructies van de controller.
- Beheerders en applicaties praten met de controller via een API (*northbound*); de controller praat met de apparaten (*southbound*, bijvoorbeeld OpenFlow, NETCONF of een eigen protocol).

## Waar je het tegenkomt

| Toepassing | Hoe SDN terugkomt |
| --- | --- |
| SD-WAN | Centraal beleid voor alle vestigingen; de controller kiest per toepassing het pad |
| Datacenterfabric | Eén controller richt alle leaf- en spine-switches in |
| Cloudnetwerken | Virtuele netwerken, routetabellen en firewalls via een portal of API |
| Campus (intent-based) | Beleid op basis van gebruikersgroepen in plaats van VLAN's per poort |

## Gevolgen voor beheer

- Minder werk per apparaat, meer werk aan beleid en automatisering.
- De controller wordt een kritiek onderdeel: redundantie en back-ups zijn essentieel.

## Controle achteraf

- Kun je bij een SD-WAN-oplossing aanwijzen wat het control plane en wat het data plane is?
---
id: virtuele-switch-hypervisor-netwerk
title: De virtuele switch in een hypervisor: hoe VM's met het netwerk verbonden zijn
category: netwerken
subcategory: Virtualisatie
description: Legt uit hoe een virtuele switch in Hyper-V, VMware of Proxmox VM's met het fysieke netwerk verbindt, wat externe, interne en privé-switches zijn en hoe VLAN's en trunks naar de host werken.
kind: concept
platform: Hyper-V, VMware ESXi, Proxmox
difficulty: gemiddeld
tech: [Netwerken, Virtualisatie, VLAN]
tags: [vswitch, hyper-v, vmware, proxmox, linux-bridge, vlan-trunk, port-group, externe-switch, virtualisatie]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe het netwerk van virtuele machines werkt, zodat je problemen met VLAN's en bereikbaarheid kunt oplossen.

## Werking

Een virtuele switch zit in de hypervisor. Virtuele netwerkkaarten van VM's zijn er als poorten op aangesloten. Een of meer fysieke netwerkkaarten van de host vormen de uplink naar de fysieke switch.

## Soorten (Hyper-V-termen)

| Type | Verbinding |
| --- | --- |
| Extern | VM's, host en fysiek netwerk |
| Intern | VM's onderling en met de host |
| Privé | Alleen VM's onderling |

VMware gebruikt *standard* en *distributed switches* met *port groups*; Proxmox en andere Linux-hypervisors gebruiken een Linux-bridge of Open vSwitch.

## VLAN's

- De poort op de fysieke switch naar de host is een **trunk** met alle benodigde VLAN's.
- Per VM (of port group) stel je het VLAN-nummer in; de virtuele switch voegt de tag toe en verwijdert hem.

Hyper-V:

```powershell
Set-VMNetworkAdapterVlan -VMName web01 -Access -VlanId 20
Get-VMNetworkAdapterVlan -VMName web01
```

## Veelvoorkomende problemen

| Symptoom | Oorzaak |
| --- | --- |
| VM heeft geen netwerk na verplaatsen naar een andere host | VLAN ontbreekt op de trunk naar die host |
| VM in verkeerd VLAN | VLAN-ID verkeerd op de virtuele netwerkkaart of port group |
| Host verliest netwerk bij het aanmaken van een externe switch | Beheeradapter wordt gedeeld; plan dit via console of een tweede netwerkkaart |

## Controle achteraf

- Controleer dat alle VLAN's die VM's gebruiken op de trunks naar **alle** hosts in het cluster staan.
---
id: docker-netwerken-bridge-host-macvlan
title: Docker-netwerken: bridge, host, macvlan en poorten publiceren
category: netwerken
subcategory: Virtualisatie
description: Legt uit hoe containers in Docker netwerktoegang krijgen via bridge-, host- en macvlan-netwerken, hoe poorten publiceren werkt, en waarom gepubliceerde poorten soms de hostfirewall omzeilen.
kind: concept
platform: Linux, Docker
difficulty: gemiddeld
tech: [Netwerken, Docker, Containers, Linux]
tags: [docker, bridge, host-netwerk, macvlan, poort-publiceren, docker0, iptables, ufw, containers]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Docker-documentatie | https://docs.docker.com/engine/network/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe containers bereikbaar worden, en een veelvoorkomend beveiligingsprobleem herkennen.

## Netwerktypen

| Type | Werking | Gebruik |
| --- | --- | --- |
| bridge (standaard) | Containers krijgen een privéadres achter NAT op de host | Gewone toepassingen |
| Eigen bridge-netwerk | Zelfde, maar containers vinden elkaar op naam | Meerdere containers die samenwerken |
| host | Container gebruikt direct de netwerkstack van de host | Hoge prestaties, monitoringtools |
| macvlan | Container krijgt een eigen MAC- en IP-adres in het fysieke netwerk | Container moet eruitzien als apart apparaat |
| none | Geen netwerk | Afgesloten taken |

## Poorten publiceren

```bash
docker run -d -p 8080:80 nginx
docker run -d -p 127.0.0.1:8080:80 nginx
```

- Het eerste voorbeeld maakt poort 8080 op **alle** adressen van de host bereikbaar.
- Het tweede alleen op de host zelf, bijvoorbeeld achter een reverse proxy.

## Let op: firewall

Docker zet zelf regels in iptables/nftables om gepubliceerde poorten bereikbaar te maken. Die regels kunnen vóór de regels van een firewall zoals ufw worden toegepast. Een poort die je in ufw denkt te blokkeren, kan dus toch van buiten bereikbaar zijn.

Oplossingen: publiceer alleen op `127.0.0.1` als dat kan, of beperk het verkeer in de `DOCKER-USER`-keten.

## Bekijken

```bash
docker network ls
docker network inspect bridge
ss -tlnp
```

## Controle achteraf

- Scan de host van buitenaf (met toestemming) en controleer dat alleen de bedoelde poorten open zijn.
---
id: cloud-vpc-subnetten-security-groups
title: Netwerken in de cloud: VPC/VNet, subnetten, routetabellen en security groups
category: netwerken
subcategory: Cloudnetwerken
description: Legt de netwerkbouwstenen van publieke clouds uit (virtueel netwerk, subnetten, routetabellen, internet- en NAT-gateways, security groups en netwerk-ACL's) en vergelijkt ze met een on-premises netwerk.
kind: concept
platform: AWS, Azure, Google Cloud
difficulty: gemiddeld
tech: [Netwerken, Cloud, Beveiliging]
tags: [vpc, vnet, subnet, routetabel, security-group, nsg, nat-gateway, internet-gateway, cloudnetwerk]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: AWS-documentatie | https://docs.aws.amazon.com/vpc/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De cloudvarianten herkennen van wat je on-premises kent, zodat je een cloudnetwerk kunt lezen en ontwerpen.

## Bouwstenen

| Cloudbegrip | AWS | Azure | Vergelijkbaar met |
| --- | --- | --- | --- |
| Virtueel netwerk | VPC | VNet | Het hele interne netwerk |
| Subnet | Subnet | Subnet | VLAN met eigen IP-bereik |
| Routetabel | Route table | Route table (UDR) | Routes op de gateway |
| Internettoegang | Internet gateway | Standaard of via een publiek IP | Router naar internet |
| Uitgaand voor privé-subnetten | NAT gateway | NAT gateway | NAT op de firewall |
| Firewall op de VM/interface | Security group | Network security group | Hostfirewall, stateful |
| Firewall op het subnet | Network ACL | NSG op subnet | ACL op de router, bij AWS stateless |

## Ontwerpprincipes

- **Publieke en privé-subnetten:** alleen load balancers en bastions in publieke subnetten; servers en databases privé.
- **Adresruimte plannen:** laat het cloudnetwerk niet overlappen met on-premises of andere cloudnetwerken, anders kun je ze later niet koppelen.
- **Meerdere beschikbaarheidszones:** zet subnetten en servers verspreid over zones.
- **Minimaal toestaan:** security groups per rol (web, app, database) met alleen de nodige poorten.

## Verschillen met on-premises

- Geen broadcast of multicast, geen eigen VLAN-tags.
- Sommige adressen in elk subnet zijn gereserveerd door de cloud.
- Kosten voor uitgaand verkeer en NAT-gateways.

## Controle achteraf

- Teken het cloudnetwerk van een toepassing met subnetten, routetabellen en security groups, en controleer dat de database geen route naar internet heeft.
