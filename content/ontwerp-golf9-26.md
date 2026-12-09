---
id: ontwerp-sase-sse-netwerkbeveiliging-transitie
title: Transitie naar SASE en Security Service Edge (SSE) ontwerpen
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpprincipes, architectuurvergelijking en gefaseerd migratieplan om centrale VPN-hubs te vervangen door SASE en Security Service Edge (SSE).
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, Cloud, Netwerkontwerp]
tags: [sase, sse, ztna, swg, casb, sd-wan, vpn-migratie, zero-trust, cloud-security, remote-access]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-remote-access-vpn-ztna, zero-trust-architectuur-ontwerp-principes, ontwerp-zero-trust-device-posture-nac, ontwerp-multi-site-wan-redundantie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele hub-and-spoke-netwerken sturen al het thuiswerk- en vestigingsverkeer via centrale VPN-concentrators en datacenters (hairpinning). Nu het merendeel van de applicaties in SaaS en publieke cloud draait, veroorzaakt dat hoge latency, knelpunten op de centrale firewall en te brede netwerktoegang. Een transitie naar Secure Access Service Edge (SASE) en Security Service Edge (SSE) verplaatst beveiligingscontroles naar cloud-edge PoP's dicht bij de gebruiker en vervangt netwerk-VPN door identiteits- en applicatiegebaseerde toegang.

## Architectuurcomponenten en afwegingen

SASE combineert twee pijlers: netwerkconnectiviteit (SD-WAN) en cloudbeveiliging (SSE). SSE bestaat op zijn beurt uit Secure Web Gateway (SWG), Cloud Access Security Broker (CASB), Zero Trust Network Access (ZTNA) en vaak Firewall-as-a-Service (FWaaS). Organisaties hoeven SD-WAN en SSE niet gelijktijdig te vervangen; een SSE-first aanpak geeft vaak het snelste risicoreducerende effect voor hybride werkers.

| Ontwerpmodel | Kerncomponenten | Sterke punten | Aandachtspunten |
| --- | --- | --- | --- |
| Centrale VPN-hub | IPsec/SSL-VPN, centrale NGFW, MPLS | Bekend beheermodel, volledige controle on-prem | Hairpinning naar SaaS, enkelvoudige schaalbeperking, breed L3-vertrouwen |
| SSE-first (hybride) | SWG, CASB, ZTNA-agent + bestaande WAN | Snel uitrolbaar voor thuiswerkers, lage impact op vestigings-WAN | Tijdelijk dubbel beleidsbeheer tussen lokale NGFW en cloud-SSE |
| Single-Vendor SASE | Geintegreerde SD-WAN + SSE van een leverancier | Een beleidskonsole, consistente logging en ondersteuning | Hogere vendor lock-in, langere hardwarevervanging op vestigingen |
| Dual-Vendor SASE | Best-of-breed SD-WAN + losse SSE-cloud | Behoud bestaande routerinvestering, vrije keuze per laag | Complexere SLA-verdeling en tunnel-orkestratie (IPsec/GRE) |

## Aanpak en sjabloon

Een gecontroleerde transitie voorkomt dat kritieke legacy-applicaties (zoals kerberos-afhankelijke fileshares of VoIP) uitvallen. Inventariseer eerst alle verkeersstromen, schakel daarna stapsgewijs over per gebruikersgroep en applicatieklasse, en bouw de centrale VPN pas af wanneer het laatste protocol via ZTNA of gesegmenteerde tunnels loopt.

```text safe
Gefaseerd SASE/SSE-transitiesjabloon
Fase 1 - Inventarisatie en fundament (week 1-4):
- Koppel SSE aan Identity Provider (Entra ID / Okta) via SAML/OIDC en SCIM
- Breng top-50 SaaS-apps, interne TCP/UDP-apps en certificate-pinned apps in kaart
- Definieer bypass-regels voor latency-gevoelig verkeer (Teams/Zoom/M365)

Fase 2 - Zichtbaarheid en SWG/CASB (week 5-8):
- Rol SSE-agent uit via MDM (Intune/Jamf) in monitor-only modus
- Activeer TLS-inspectie met uitzondering voor zorg/bankieren en pinned apps
- Handhaaf URL-filtering, malware-inspectie en schaduw-IT-detectie (CASB)

Fase 3 - ZTNA vervangt VPN per applicatiegroep (week 9-16):
- Plaats redundante ZTNA-connectors (minimaal 2 per locatie/cloud-VNet)
- Migreer web-apps, RDP/SSH en interne API's naar beleidsregels op gebruikers- en apparaatstatus
- Beperk legacy VPN tot noodgroep (break-glass) en specifieke UDP/legacy-apps

Fase 4 - Vestigingsintegratie en afbouw (week 17-24):
- Routeer vestigingsverkeer via lokale internetbreakout + IPsec/GRE naar SSE PoP
- Integreer SSE-logging in SIEM en schakel centrale VPN-concentrator uit
```

## Voorbeeld

Een Nederlandse zakelijke dienstverlener met 450 medewerkers verdeeld over 4 kantoren en veel thuiswerkers gebruikt twee centrale VPN-firewalls in het hoofdkantoor. Tijdens piekuren raakt de 1 Gbps-lijn verzadigd door Microsoft 365- en Teams-verkeer. Het ontwerp kiest voor een SSE-first transitie met twee ZTNA-connectors in Azure en twee in het datacenter, plus lokale internetbreakout op de nevenvestigingen.

```text output
SASE/SSE-ontwerpbesluit - Dienstverlener (450 gebruikers, 4 vestigingen)
- Gekozen model     : SSE-first (SWG + CASB + ZTNA), SD-WAN-vervanging in jaar 2
- Identity-koppeling: Entra ID (SSO + SCIM-groepen) + Intune Device Compliance
- PoP-selectie      : Primair Amsterdam, failover Frankfurt (< 15 ms RTT)
- ZTNA-connectors   : 2x Azure West Europe, 2x Datacenter (active-active, uitgaand TLS 443)
- TLS-inspectie     : Aan voor algemeen webverkeer; bypass voor M365, banken, zorgportalen
- Resultaat na fase 3:
  * VPN-bandbreedte hoofdkantoor gedaald van 820 Mbps piek naar 65 Mbps (alleen legacy ERP)
  * Gemiddelde SaaS-latency thuiswerkers gedaald van 48 ms naar 14 ms
  * Aantal open inkomende firewallpoorten op datacenter teruggebracht van 7 naar 0
```

## Veelvoorkomende fouten

- **TLS-inspectie zonder uitzonderingen inschakelen**: applicaties met certificate pinning (zoals pakketbeheerders, bankapps en M365-clients) breken direct als het certificaat wordt herschreven.
- **Een enkele ZTNA-connector per locatie plaatsen**: bij een update of herstart van de connector verliezen alle gebruikers direct toegang tot interne applicaties.
- **Microsoft 365 en realtime video door de SWG-proxy routeren**: onnodige inspectie en decodering veroorzaken jitter, haperende Teams-gesprekken en onnodige bandbreedtekosten.
- **Vergeten dat sommige protocollen server-initiated zijn**: legacy toepassingen zoals bepaalde VoIP-setupstromen, SCCM-push of SMB-browsing vereisen specifieke ZTNA-ondersteuning of een tijdelijk gesegmenteerd pad.

## Controle achteraf

- Controleer of elke ZTNA-connectorlocatie redundant (minimaal N+1) is uitgevoerd en uitsluitend uitgaande verbindingen opbouwt.
- Verifieer of de bypass-lijst voor M365, Teams en certificate-pinned applicaties is getest op Windows, macOS en mobiele apparaten.
- Test failover van de primaire SSE PoP en bevestig dat alle toegangs- en blokkeringslogs realtime in het SIEM binnenkomen.
- Bevestig dat de oude VPN-concentrator een concrete uitfaseringsdatum en break-glass procedure heeft.
---
id: ontwerp-multi-region-dns-traffic-manager
title: Globale traffic routing ontwerpen met multi-region DNS
category: ontwerp
subcategory: Cloudontwerp
description: Ontwerprichtlijnen voor globale DNS-verkeersroutering met latency-based, weighted, priority en geographic failover tussen meerdere cloudregio's.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloud, Netwerkontwerp, Continuiteit]
tags: [dns, traffic-manager, route53, failover, multi-region, latency-routing, weighted-routing, health-check, ttl, global-load-balancing]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-dns-split-brain-intern-extern, ontwerp-cdn-origin-shielding-cache-headers, ontwerp-cloud-transit-gateway-vwan, ontwerp-multi-site-wan-redundantie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een webapplicatie of API in meerdere regio's draait, bepaalt globale DNS-routing (zoals Azure Traffic Manager, AWS Route 53 of Cloudflare Load Balancing) welke regio een gebruiker bedient. Een goed doordacht routingontwerp verlaagt de responstijd voor eindgebruikers, maakt gecontroleerde uitrol (canary/blue-green) mogelijk en zorgt voor automatische failover bij een regionale storing zonder handmatige ingrepen.

## Routingmethoden en afwegingen

Globale DNS-routing werkt op naamresolutieniveau (laag 7/DNS) en stuurt de client het IP-adres of de CNAME van de best passende regio terug. Omdat DNS-antwoorden worden gecachet door resolvers onderweg, is de combinatie van routingbeleid, Time-To-Live (TTL) en health-probe-intervallen bepalend voor de werkelijke failovertijd (RTO).

| Routingmethode | Werking | Ideaal gebruik | Belangrijkste risico |
| --- | --- | --- | --- |
| Priority (Active-Passive) | Alle verkeer naar primair endpoint; secundair alleen bij uitval | Disaster recovery met warme standby-regio | Secundaire regio raakt verouderd als failover nooit getest wordt |
| Latency / Performance | Stuurt gebruiker naar regio met laagste gemeten netwerklatency | Internationale webapps met active-active regio's | Vereist datareplicatie en sessie-onafhankelijkheid tussen regio's |
| Weighted | Verdeelt verkeer procentueel (bijv. 90/10 of 50/50) | Canary-releases, regio-migraties, capaciteitsbalancering | Ongelijke belasting door ISP-resolver caching bij lage trafiek |
| Geographic | Routeert op basis van land/continent van de DNS-resolver | Data-residentie (AVG/EU), gelokaliseerde content | Onnauwkeurig als gebruiker een buitenlandse publieke DNS gebruikt |

## Aanpak en sjabloon

Kies eerst of de applicatielaag en databaselaag active-active of active-passive kunnen draaien. Een DNS-failover heeft alleen zin als de achterliggende database, sessieopslag en certificaten in de uitwijkregio direct beschikbaar zijn. Gebruik voor health probes een lichtgewicht `/healthz`-endpoint dat zowel de webtier als kritieke lokale afhankelijkheden controleert, zonder bij een tijdelijke database-piek direct alle regio's als ongezond te markeren (cascading failover).

```yaml
# Ontwerpsjabloon globale DNS-routing (multi-region)
service: api.voorbeeldbedrijf.nl
dns_ttl_seconds: 60
routing_policy:
  primary_mode: latency_based          # of: priority, weighted, geographic
  fallback_mode: priority_failover
endpoints:
  - name: eu-west-ams
    target: ingress-ams.voorbeeldbedrijf.nl
    weight: 70
    priority: 1
    region: West Europe
  - name: eu-north-dub
    target: ingress-dub.voorbeeldbedrijf.nl
    weight: 30
    priority: 2
    region: North Europe
health_probe:
  protocol: HTTPS
  path: /healthz/ready
  expected_status: 200
  interval_seconds: 15
  timeout_seconds: 5
  unhealthy_threshold: 3               # Failover na 45 sec + DNS TTL (60 sec)
  degraded_behavior: return_all_if_all_unhealthy
```

## Voorbeeld

Een Nederlands SaaS-platform voor urenregistratie bedient klanten in de Benelux en Duitsland vanuit West-Europa (Amsterdam) met een warme uitwijk- en ontlastingsregio in Noord-Europa (Dublin). Tijdens regulier bedrijf gebruikt het platform een weighted-verdeling (85/15) om te garanderen dat de uitwijkregio continu warm en getest blijft. Bij uitval van Amsterdam schuift 100 procent van het verkeer automatisch naar Dublin.

```text output
Multi-region DNS-ontwerp - SaaS-platform (Benelux/DE)
- Hoofddomein        : app.urenplatform.nl (CNAME -> tm-urenplatform.trafficmanager.net)
- Routingmethode     : Weighted (85% West Europe / 15% North Europe)
- DNS TTL            : 60 seconden
- Health-probe       : HTTPS GET /healthz/ready elke 15 s, 3 fouten = offline
- Berekende RTO (DNS): (3 x 15 s detectie) + 60 s TTL = ca. 105 s tot 3 min (incl. client-cache)
- Databasereplicatie : Asynchrone read-replica met automatische promotie (RPO < 30 s)
- Failover-test      : Maandelijkse geautomatiseerde drill (100% gewicht op North Europe, 30 min)
```

## Veelvoorkomende fouten

- **Een te hoge TTL (bijvoorbeeld 3600 seconden) instellen**: zelfs als de health check binnen 30 seconden een storing detecteert, blijven gebruikers tot een uur lang naar de dode regio gestuurd worden.
- **Health checks die een zware databasequery uitvoeren**: bij hoge belasting time-out de health check op alle regio's tegelijk, waardoor het hele platform onterecht als offline wordt gemarkeerd.
- **State en sessies lokaal op een regio opslaan**: bij weighted of latency-routing wisselen gebruikers tussen regio's en worden ze plotseling uitgelogd.
- **Geen geautomatiseerde failover-test uitvoeren**: een passive regio blijkt tijdens een echte storing vaak verouderde TLS-certificaten, firewallregels of applicatieversies te hebben.

## Controle achteraf

- Controleer of de som van health-probe-detectietijd en DNS-TTL ruim binnen de afgesproken RTO past.
- Verifieer dat alle regio's identieke TLS-certificaten (SAN-namen) en WAF-regels presenteren.
- Test met `dig` of `Resolve-DnsName` vanaf meerdere locaties of het juiste eindpunt wordt teruggegeven en of het `all-unhealthy` fallbackgedrag klopt.
- Documenteer de exacte procedure voor failback (terugschakelen) zodat datareplicatie eerst gesynchroniseerd is voordat verkeer terugkeert.
---
id: ontwerp-cloud-transit-gateway-vwan
title: Grootschalige cloudconnectiviteit ontwerpen met Virtual WAN of Transit Gateway
category: ontwerp
subcategory: Cloudontwerp
description: Architectuurkeuzes, routeringsprincipes en segmentatiesjabloon voor schaalbare multi-spoke cloudconnectiviteit met Azure Virtual WAN of AWS Transit Gateway.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloud, Netwerkontwerp]
tags: [vwan, transit-gateway, hub-spoke, bgp, cloud-netwerk, firewall-inspectie, multi-region, expressroute, direct-connect, routing-tables]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-cloud-landingzone-netwerk-hub-spoke, hybrid-cloud-netwerkontwerp-vpn-expressroute, ontwerp-hybrid-dns-forwarding-cloud-onprem, ontwerp-multi-site-wan-redundantie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een organisatie groeit naar tientallen cloud-VNets of VPC's, meerdere regio's en meerdere vestigingen, wordt een klassieke handmatige hub-and-spoke met losse peerings en statische routetabellen foutgevoelig en moeilijk schaalbaar. Managed transit-diensten zoals Azure Virtual WAN (vWAN) en AWS Transit Gateway (TGW) centraliseren transitieve routering, BGP-uitwisseling en gecentraliseerde firewall-inspectie als een schaalbare netwerkbackbone.

## Ontwerpprincipes en afwegingen

De keuze tussen een klassieke zelfbeheerde hub-and-spoke en een managed transit-hub (vWAN/TGW) hangt af van het aantal spokes, het aantal regio's en de behoefte aan geautomatiseerde vestigingsconnectiviteit (any-to-any tussen SD-WAN, VPN en ExpressRoute/Direct Connect).

| Criterium | Zelfbeheerde Hub-Spoke | Azure Virtual WAN (Standard) | AWS Transit Gateway |
| --- | --- | --- | --- |
| Aantal spokes | Ideaal tot ca. 10-20 spokes | Honderden VNets + duizenden branches | Tot duizenden VPC's per regio |
| Transitieve routering | Handmatige UDR's + NVA nodig | Ingebouwd (any-to-any via vHub) | Ingebouwd via TGW Route Tables |
| Multi-region koppeling | Handmatige global peering | Automatische full-mesh tussen vHubs | Inter-region TGW peering |
| Firewall-integratie | Volledige vrijheid in NVA-opzet | Secured Virtual Hub (Azure FW / NVA) | Inspection VPC (Gateway Load Balancer) |
| Kostenprofiel | Alleen VMs, gateways en verkeer | Vaste hub-kosten + data/connection units | Attachment-kosten per uur + GB-verkeer |

## Aanpak en sjabloon

Segmenteer verkeer altijd op routeringsniveau in plaats van alles in een platte standaard-routetabel te plaatsen. Maak aparte routetabellen of route-intenties voor productie, niet-productie en gedeelde diensten (shared services), en forceer east-west en north-south verkeer via een centrale inspectie-firewall. Voorkom asymmetrische routering door zowel heen- als terugverkeer door dezelfde inspectielaag te leiden.

```text safe
Ontwerpsjabloon Transit-routering en segmentatie (vWAN / TGW)
1. Adresplan (niet-overlappend):
   - On-premises          : 10.0.0.0/12
   - Cloud Regio 1 (Hub)  : 10.16.0.0/16  (vHub /23 of TGW attachment subnets /28)
   - Cloud Regio 1 Spokes : 10.20.0.0/14  (per spoke /22 of /24)
   - Cloud Regio 2 Spokes : 10.24.0.0/14

2. Routetabellen (isolatie op transit-laag):
   - RT_Prod        : associeert Prod-spokes; propageert naar RT_Inspectie
   - RT_NonProd     : associeert Test/Dev-spokes; GEEN directe route naar RT_Prod
   - RT_Shared      : associeert DNS/Identity/Logging-spokes
   - RT_Inspectie   : default route 0.0.0.0/0 en RFC1918-summaries via Centrale Firewall

3. Routing Intent / Verkeersstromen:
   - Spoke <-> Spoke      : via Centrale Firewall (L4/L7 inspectie)
   - Spoke <-> On-prem    : via ExpressRoute/Direct Connect + VPN-failover (BGP)
   - Spoke -> Internet    : via Centrale Egress Firewall of lokaal NAT voor bulk-downloads
```

## Voorbeeld

Een Nederlandse zorginstelling breidt uit naar 18 Azure-VNets voor het elektronisch patiëntendossier (EPD), een dataplatform, integratieservices en testomgevingen, gekoppeld aan twee on-premises ziekenhuislocaties via twee redundante ExpressRoute-circuits. De organisatie kiest voor Azure Virtual WAN Standard met een Secured Virtual Hub in West-Europa.

```text output
Cloud Transit Ontwerp - Regionale Zorginstelling (18 spokes)
- Transit-dienst     : Azure Virtual WAN Standard (Secured Virtual Hub, West Europe)
- On-prem koppeling  : 2x ExpressRoute (1 Gbps, diverse peering-locaties) + S2S VPN backup
- Firewall-inspectie : Azure Firewall Premium met Routing Intent (Private + Internet)
- Segmentatie        :
  * RT_ZorgProd   (6 VNets) -> alleen toegang tot RT_Shared en on-prem via FW-beleid
  * RT_DataLab    (4 VNets) -> geisoleerd van EPD-productie; uitsluitend geanonimiseerde API
  * RT_TestAccept (8 VNets) -> geen route naar productie-VNets of productie-VLAN's on-prem
- BGP-ontwerp        : ASN 65515 (vHub) <-> ASN 65010 (Ziekenhuis), route-summarization /16
```

## Veelvoorkomende fouten

- **Alle spokes in de Default Route Table laten staan**: elke nieuwe spoke kan direct en ongefilterd communiceren met productie-omgevingen.
- **Vergeten van data-processingkosten bij intensief east-west verkeer**: grote back-ups of data-lake-replicaties door een Transit Gateway en firewall veroorzaken onverwacht hoge maandkosten per verwerkte gigabyte.
- **Overlappende IP-reeksen bij overnames of oude spokes**: BGP-routes conflicteren waardoor verkeer onvoorspelbaar wegvalt; los dit op met strak IPAM-beheer of een dedicated NAT-gateway.
- **Asymmetrische routering tussen ExpressRoute/Direct Connect en VPN-backup**: als inkomend verkeer via de primaire lijn loopt en uitgaand via VPN, dropt een stateful firewall de sessie.

## Controle achteraf

- Controleer via effectieve routetabellen (Effective Routes / Route Analyzer) of een test-spoke geen directe route heeft naar een productie-spoke zonder tussenkomst van de firewall.
- Verifieer dat BGP-samenvattingen (route summarization) de limieten van ExpressRoute of Transit Gateway niet overschrijden.
- Test failover van de primaire hybride verbinding naar de back-up VPN en controleer of sessies symmetrisch blijven lopen.
- Bereken de verwachte maandelijkse data-verwerkingskosten op basis van het geschatte volume (TB/maand) en leg kostenalerts vast.
---
id: ontwerp-hybrid-dns-forwarding-cloud-onprem
title: Bidirectionele hybride DNS-naamresolutie ontwerpen tussen cloud en on-premises
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerp voor foutloze bidirectionele DNS-resolutie tussen on-premises Active Directory en cloud-private-DNS-zones via DNS-resolvers en conditional forwarders.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Cloud, Netwerkontwerp]
tags: [hybrid-dns, dns-forwarding, private-dns, active-directory, azure-dns-private-resolver, route53-resolver, conditional-forwarder, private-endpoint]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-dns-split-brain-intern-extern, ontwerp-cloud-landingzone-netwerk-hub-spoke, hybrid-cloud-netwerkontwerp-vpn-expressroute, ontwerp-cloud-transit-gateway-vwan]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een hybride omgeving moeten servers en werkplekken on-premises cloud-bronnen (zoals Private Endpoints voor databases of storage) via hun privé-IP kunnen bereiken, terwijl cloud-workloads interne on-premises systemen (zoals Active Directory en ERP-servers) moeten kunnen vinden. Zonder een strak ontworpen bidirectionele DNS-architectuur ontstaan DNS-lussen, trage time-outs of verkeer dat onbedoeld over publieke IP-adressen loopt.

## Ontwerpprincipes en afwegingen

Cloudproviders bieden een eigen interne DNS-dienst (zoals `168.63.129.16` in Azure of `.2` in AWS VPC's) die Private DNS Zones oplost, maar geen kennis heeft van interne AD-zones. On-premises DNS-servers kennen op hun beurt geen cloud-Private DNS Zones. De oplossing is een managed DNS-resolver in de hub (Azure DNS Private Resolver of AWS Route 53 Resolver) of een paar redundante DNS-forwarder-VMs.

| Oplossingsvariant | Onderhoudslast | Schaalbaarheid | Beste toepassing |
| --- | --- | --- | --- |
| Managed Cloud DNS Resolver (Inbound + Outbound) | Laag (PaaS, automatisch HA) | Hoog (duizenden QPS) | Moderne hub-spoke / landing zone met veel Private Endpoints |
| Zelfbeheerde DNS-forwarder VMs (BIND / Windows DNS) | Hoog (patching, OS, HA zelf regelen) | Gemiddeld (afhankelijk van VM-grootte) | Omgevingen met afwijkende DNS-beleidsregels of strikte kostenlimiet |
| Domain Controllers direct in Cloud Hub als DNS | Gemiddeld (AD-replikatie nodig) | Gemiddeld | Bestaande AD-heavy omgevingen die ook Kerberos/LDAP in cloud nodig hebben |

## Aanpak en sjabloon

Plaats de centrale DNS-resolver altijd in het Hub- of Shared-Services-netwerk en koppel alle Private DNS Zones aan dit centrale netwerk. Gebruik strikte voorwaardelijke doorstuurregels (conditional forwarders) op basis van domeinnaam, zodat alleen cloud-specifieke zones naar de cloud worden doorgestuurd en interne domeinen richting on-premises.

```text safe
Bidirectioneel Hybride DNS-ontwerpsjabloon
1. Cloud-zijde (Hub VNet / Shared VPC):
   - Inbound Endpoint  : ontvangt queries vanaf on-premises voor cloud-zones
     (bijv. privatelink.database.windows.net, privatelink.blob.core.windows.net,
      of aws-private.bedrijf.intern)
   - Outbound Endpoint : stuurt queries via Forwarding Ruleset naar on-premises DNS:
     * intern.organisatie.nl -> 10.10.1.10, 10.10.2.10 (2x on-prem AD DNS)
     * 10.in-addr.arpa       -> 10.10.1.10, 10.10.2.10 (reverse lookup)
   - Spoke-VNets       : verwijzen naar Hub Resolver (of Ruleset-koppeling)

2. On-premises zijde (AD DNS-servers op 2 locaties):
   - Conditional Forwarder per cloud-zone naar Cloud Inbound Endpoint IP:
     * privatelink.database.windows.net -> 10.20.0.4
     * privatelink.blob.core.windows.net -> 10.20.0.4
     * cloud.organisatie.nl             -> 10.20.0.4
   - Publieke internetqueries blijven lokaal via root hints of externe DNS-filter lopen

3. Firewall- en poortregels:
   - Sta UDP/53 en TCP/53 toe tussen on-prem DNS-servers en Cloud Inbound/Outbound IPs
   - Blokkeer directe DNS-queries vanaf willekeurige werkstations naar de Cloud Resolver
```

## Voorbeeld

Een Nederlandse gemeente gebruikt on-premises Active Directory (`intern.gemeente.nl`) en migreert dataplatform- en burgerportaalcomponenten naar Azure met Private Endpoints. Om te voorkomen dat werkplekken op het gemeentehuis via het publieke internet naar Azure SQL proberen te verbinden, wordt een Azure DNS Private Resolver in het Hub-VNet geplaatst.

```text output
Hybride DNS-ontwerp - Nederlandse Gemeente
- On-prem AD DNS      : DC01 (10.10.10.11) en DC02 (10.10.20.11)
- Cloud Hub Resolver  : Azure DNS Private Resolver in Hub-VNet (10.50.0.0/24)
  * Inbound subnet    : 10.50.0.0/28 -> Endpoint IP 10.50.0.4
  * Outbound subnet   : 10.50.0.16/28 -> Forwarding Ruleset gekoppeld aan 12 spokes
- Verkeersstroom A (werkplek -> Azure SQL Private Endpoint):
  1. Werkplek vraagt sql-zaak.database.windows.net op bij DC01
  2. Publieke CNAME verwijst naar sql-zaak.privatelink.database.windows.net
  3. DC01 forwardt privatelink.database.windows.net naar 10.50.0.4 (over ExpressRoute)
  4. Azure Resolver antwoordt met privé-IP 10.52.4.15
- Verkeersstroom B (Azure VM -> on-prem Zaaksysteem):
  1. Azure VM vraagt zaak.intern.gemeente.nl op
  2. Forwarding Ruleset stuurt query via Outbound Endpoint naar 10.10.10.11 / 10.10.20.11
  3. DC01 antwoordt met 10.10.40.25
```

## Veelvoorkomende fouten

- **Een forward-lus (DNS loop) creëren**: wanneer on-premises DNS een wildcard-zone doorstuurt naar de cloud en de cloud dezelfde zone terugstuurt naar on-premises, raken de resolvers binnen seconden overbelast.
- **Alleen UDP/53 openzetten op de firewall**: grote DNS-antwoorden (zoals DNSSEC, veel SRV-records of lange CNAME-ketens) schakelen over op TCP/53 en falen als TCP geblokkeerd is.
- **De hoofdzone `database.windows.net` overschrijven in plaats van `privatelink.database.windows.net`**: hierdoor worden andere Azure-databases buiten de eigen organisatie (zoals SaaS-leveranciers) onbereikbaar.
- **Geen aparte /28-subnetten reserveren voor Inbound en Outbound endpoints**: Azure DNS Private Resolver vereist gedelegeerde, lege subnetten zonder andere resources erin.

## Controle achteraf

- Test naamresolutie in beide richtingen (`Resolve-DnsName` / `dig`) vanaf zowel een on-premises werkplek als een cloud-VM in een spoke-netwerk.
- Controleer of een publieke Azure- of AWS-dienst buiten de eigen tenant nog steeds zijn publieke IP teruggeeft (geen onbedoelde zone-kaping).
- Simuleer uitval van een van de twee on-premises DNS-servers en controleer of cloud-workloads zonder merkbaar oponthoud blijven resolven.
- Documenteer alle geconfigureerde Private DNS Zones en conditional forwarders in het centrale IPAM/DNS-register.
---
id: ontwerp-zero-trust-device-posture-nac
title: Device Posture Checks koppelen aan NAC en Conditional Access
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerp om apparaatgezondheid (Device Posture) vanuit MDM en EDR te koppelen aan lokale netwerktoegang (802.1X NAC) en cloudtoegang (Conditional Access).
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, Netwerkontwerp]
tags: [zero-trust, device-posture, nac, 802.1x, conditional-access, mdm, edr, quarantaine-vlan, compliance, radius]
wp: [P2-K1-W1, B1-K2-W2]
related: [zero-trust-architectuur-ontwerp-principes, ontwerp-netwerk-nac-segmentatie-gasten-iot-byod, ontwerp-remote-access-vpn-ztna, ontwerp-sase-sse-netwerkbeveiliging-transitie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een geldig gebruikerswachtwoord met MFA bewijst wie er inlogt, maar zegt niets over de veiligheidstoestand van het apparaat. Een laptop met uitgeschakelde schijfversleuteling, verouderde beveiligingspatches of een actieve EDR-melding vormt zowel op het lokale bedrijfsnetwerk als richting cloudapplicaties een direct risico. Door Device Posture Checks te koppelen aan zowel Network Access Control (NAC) als Conditional Access dwing je consistente Zero Trust-toegang af op elk toegangspunt.

## Posture-signalen en handhavingslagen

Device Posture combineert signalen uit Mobile Device Management (MDM, zoals Intune of Jamf) en Endpoint Detection and Response (EDR, zoals Defender for Endpoint of CrowdStrike). Deze signalen sturen twee handhavingslagen aan: de lokale netwerklaag (RADIUS/802.1X met dynamische VLAN-toewijzing of CoA) en de identiteitslaag (Conditional Access / Continuous Access Evaluation).

| Apparaatstatus | Posture-signaal (MDM/EDR) | Actie op NAC (LAN/Wi-Fi) | Actie op Cloud (Conditional Access) |
| --- | --- | --- | --- |
| Gezond en beheerd | Compliant + EDR-risico Laag + certificaat geldig | Productie-VLAN / Corporate SSID | Volledige toegang tot SaaS en interne apps |
| Niet-compliant (licht) | Patch > 14 dagen achter of firewall uit | Remediation-VLAN (alleen MDM/WSUS/Intune) | Alleen webtoegang zonder download of geblokkeerd |
| Gecompromitteerd (hoog) | EDR-risico Hoog / actieve malware-alert | Directe RADIUS CoA naar Quarantaine-VLAN | Sessie intrekken + volledige blokkade alle apps |
| Onbeheerd (BYOD/Gast) | Geen MDM-inschrijving of apparaatcertificaat | Gast-VLAN (alleen internet, client isolation) | Alleen webmail/portal met strikte app-beveiliging |

## Aanpak en sjabloon

Richt eerst betrouwbare apparaatidentiteit in met behulp van SCEP- of PKCS-apparaatcertificaten via MDM, zodat NAC het apparaat cryptografisch herkent in plaats van op een vervalsbaar MAC-adres. Koppel vervolgens de NAC-server via API aan het MDM/EDR-platform voor compliance-status en schakel RADIUS Change of Authorization (CoA) in zodat lopende sessies direct naar quarantaine kunnen worden verplaatst.

```text safe
Ontwerpsjabloon Device Posture Handhaving (NAC + Conditional Access)
1. Minimale Compliance-criteria (MDM):
   - Schijfversleuteling actief (BitLocker / FileVault)
   - OS-versie <= N-1 en kritieke beveiligingsupdates <= 14 dagen
   - Lokale firewall en Secure Boot ingeschakeld
   - EDR-agent actief en risicoscore <= Laag

2. Lokale NAC-koppeling (802.1X EAP-TLS):
   - Authenticatie     : Apparaatcertificaat (uitgegeven door MDM via SCEP)
   - Posture-check     : NAC bevraagt MDM-API op compliance-status (cache max 15 min)
   - Handhaving        :
     * Compliant       -> VLAN 20 (Corporate)
     * Non-compliant   -> VLAN 90 (Remediation: alleen DNS, DHCP, MDM/Update-URL's)
     * EDR High Risk   -> RADIUS CoA -> VLAN 99 (Quarantaine: alleen EDR-beheer)

3. Cloud-koppeling (Conditional Access):
   - Eis "Require device to be marked as compliant" voor alle bedrijfsapplicaties
   - Schakel Continuous Access Evaluation (CAE) in voor snelle sessie-intrekking
   - Richt een uitzonderingsgroep in voor maximaal 2 break-glass beheeraccounts
```

## Voorbeeld

Een Nederlandse hogeschool met 900 medewerkerslaptops en 8.000 studentenapparaten koppelt Microsoft Intune en Defender for Endpoint aan een centrale RADIUS-NAC (ClearPass/ISE) en Microsoft Entra Conditional Access. Wanneer een medewerkerslaptop tijdens een werkdag een kritieke EDR-melding genereert, wordt het apparaat binnen enkele minuten op zowel het campus-Wi-Fi als in Microsoft 365 geïsoleerd.

```text output
Device Posture Architectuur - Nederlandse Hogeschool
- Beheerde laptops    : 900x Windows/macOS via Intune + Defender for Endpoint
- Campus-Wi-Fi        : SSID "Campus-Secure" (802.1X EAP-TLS met Intune SCEP-certificaat)
- Student/BYOD        : SSID "eduroam" / "Campus-Gast" -> gescheiden VLAN, geen LAN-toegang
- Incident-flow (gesimuleerde malware op docentenlaptop):
  * T+00:00  Defender detecteert verdacht PowerShell-proces -> Device Risk = High
  * T+00:45  Intune markeert apparaat als Non-Compliant -> Entra CAE trekt M365-tokens in
  * T+01:30  NAC ontvangt webhook/API-status -> stuurt RADIUS CoA naar Wi-Fi controller
  * T+01:35  Laptop verplaatst naar Quarantaine-VLAN 99 (alleen toegang tot EDR-console)
  * T+02:00  Servicedesk ontvangt automatisch SIEM-ticket met apparaat-ID en gebruikersnaam
```

## Veelvoorkomende fouten

- **Het Remediation-VLAN te streng dichtzetten**: als een niet-compliant laptop geen verbinding kan maken met Intune, Windows Update of de CRL/OCSP-server, kan het apparaat zichzelf nooit herstellen.
- **Compliance-handhaving direct in blokkeermodus aanzetten**: een kleine fout in het compliance-beleid (bijvoorbeeld na een OS-update) sluit dan de hele organisatie tegelijk buiten; start altijd met een audit-/rapportagefase van minimaal 2 weken.
- **Alleen op MAC-adres vertrouwen voor NAC**: MAC-adressen zijn eenvoudig te spoofen en moderne laptops gebruiken standaard MAC-randomisatie op Wi-Fi.
- **Vergeten van break-glass accounts bij Conditional Access**: als de koppeling tussen EDR/MDM en de Identity Provider hapert, moeten noodbeheerders altijd nog kunnen inloggen om het beleid te herstellen.

## Controle achteraf

- Test het volledige herstelpad vanuit het Remediation-VLAN: kan een laptop met een uitgeschakelde firewall daadwerkelijk zijn beleid ophalen en automatisch terugkeren naar het productie-VLAN?
- Verifieer dat RADIUS CoA correct werkt op zowel bekabelde switches als draadloze controllers (AP's).
- Controleer of break-glass accounts correct zijn uitgesloten van Device Compliance-eisen en zijn beveiligd met hardware-FIDO2-sleutels.
- Monitor de verhouding compliant versus non-compliant apparaten wekelijks om fout-positieve blokkades vroegtijdig op te sporen.
---
id: ontwerp-private-5g-campus-netwerk-concept
title: Private 5G en LTE overwegen naast Wi-Fi voor grote terreinen
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerpafwegingen, spectrumkeuzes en hybride architectuur om Private 5G of LTE effectief in te zetten naast Wi-Fi in logistiek, havens en industrie.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Netwerkontwerp, Draadloos]
tags: [private-5g, private-lte, wifi-6e, campus-netwerk, logistiek, rdi-spectrum, ot-netwerk, roaming, handover, sim-beheer]
wp: [P2-K1-W1, P2-K1-W2]
related: [ontwerp-multi-site-wan-redundantie, ontwerp-netwerk-nac-segmentatie-gasten-iot-byod, ontwerp-out-of-band-lte-console-server]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op grote buitenterreinen, containerterminals, distributiecentra en industriële campussen loopt traditionele Wi-Fi regelmatig tegen fysieke en protocolmatige grenzen aan: beperkt bereik, interferentie in onvergunde frequentiebanden en verbindingsverlies bij snel bewegende voertuigen. Private 5G (of Private LTE) biedt voorspelbare dekking, deterministische lage latency en naadloze handover, maar vervangt Wi-Fi zelden volledig. Een goed ontwerp combineert beide technologieën waar elk het sterkst is.

## Vergelijking Private 5G versus Wi-Fi 6E/7

In Nederland is via de Rijksinspectie Digitale Infrastructuur (RDI) lokaal spectrum in de 3,5 GHz-band (band n77/n78, 3750-3800 MHz) beschikbaar voor lokale private 5G-netwerken. Daarmee krijgt een organisatie exclusief gebruik van een frequentieblok op het eigen terrein zonder storing van omliggende bedrijven.

| Eigenschap | Wi-Fi 6E / Wi-Fi 7 | Private 5G (Standalone, 3,5 GHz) |
| --- | --- | --- |
| Spectrum | Onvergund (2,4 / 5 / 6 GHz), gedeeld met buren | Lokaal vergund (bijv. 3,5 GHz via RDI), interferentievrij |
| Dekking per radio/AP | Binnen ca. 20-40 m; buiten ca. 50-100 m | Buiten tot 500-1000+ m per cel (minder masten/kabels) |
| Mobiliteit en handover | Client-gestuurd; risico op drops bij rijdende voertuigen | Netwerk-gestuurd; naadloze handover tot > 100 km/u |
| Authenticatie en veiligheid | 802.1X / WPA3-Enterprise | Hardware-SIM / eSIM met wederzijdse cryptografische authenticatie |
| Ecosysteem en kosten | Zeer breed (alle laptops/phones), lagere instapkosten | Hogere instapkosten (Core + RAN + SIM); gericht op OT/industrie |

## Aanpak en sjabloon

Bepaal per gebruiksscenario of de toepassing echt baat heeft bij Private 5G. Kantoorwerkplekken, bezoekers en reguliere printers blijven vrijwel altijd op Wi-Fi. Private 5G is vooral kansrijk voor autonome voertuigen (AGV's), heftrucks met realtime WMS-scanners op buitenterreinen, kraantelemetrie, mobiele videostreams en bedrijfskritische spraak (push-to-talk).

```text safe
Beslis- en ontwerpsjabloon Hybride Campus (Wi-Fi + Private 5G)
1. Use-case validatie:
   - Terreinoppervlak > 5 hectare buiten of > 25.000 m2 met hoge metalen stellingen?
   - Bewegen kritieke clients (heftrucks/AGV's) sneller dan 15 km/u tussen zones?
   - Is gegarandeerde QoS en maximale latency (< 20 ms) vereist voor veiligheid/OT?
   -> Bij 2 of meer keer "Ja": werk Private 5G businesscase uit.

2. Architectuurcomponenten Private 5G:
   - Spectrum   : Aanvraag lokale RDI-vergunning (3,5 GHz) + interferentiecheck
   - RAN        : Buiten-antennes op lichtmasten + binnen-small-cells in laadhallen
   - 5G Core    : On-premises UPF (User Plane Function) voor lokale data-breakout
                  (data verlaat het terrein niet; lage latency naar lokaal WMS/OT)
   - Segmentatie: Aparte DNN/Slice per doelgroep (Slice 1: AGV/OT, Slice 2: Scanners)

3. Integratie met bedrijfsnetwerk:
   - Koppel UPF via redundante 10GbE-links aan de centrale OT/IT-firewall
   - Beheer SIM/eSIM-profielen centraal en koppel IMSI aan firewall-beleidsgroepen
```

## Voorbeeld

Een Nederlandse binnenhaven en logistiek overslagbedrijf (18 hectare buitenterrein en twee opslaghallen) ervaart dagelijks uitval van heftruckterminals en vertraging bij containerkranen op het huidige buiten-Wi-Fi-netwerk. In plaats van 65 nieuwe buiten-AP's met dure glasvezelgraafwerkzaamheden te plaatsen, kiest de organisatie voor een hybride ontwerp: Private 5G op het buitenterrein en Wi-Fi 6E in de kantoren en opslaghallen.

```text output
Hybride Campusontwerp - Logistiek Overslagterrein (18 hectare)
- Buitenterrein (5G)  : 4x 3,5 GHz 5G-sectorantennes op bestaande lichtmasten
- 5G Core             : Redundante lokale edge-appliances (UPF lokaal in serverruimte)
- Eindapparatuur      : 45x heftruck-tablets (5G-modem + eSIM), 6x kraan-PLC's via 5G-router
- Kantoor & Hallen    : Bestaande Wi-Fi 6E-infrastructuur behouden voor laptops en gasten
- Netwerksegmentatie  :
  * 5G Slice OT-Kranen   -> alleen toegang tot PLC-SCADA-VLAN (prioriteit hoog)
  * 5G Slice WMS-Trucks  -> toegang tot lokaal WMS-cluster via OT/IT-firewall
- Vergelijking TCO (5 jaar):
  * Buiten-Wi-Fi uitbreiding (65 AP's + graafwerk/glasvezel) : EUR 420.000
  * Private 5G (4 masten + lokale Core + 55 SIM-devices)     : EUR 365.000 (incl. nul drops)
```

## Veelvoorkomende fouten

- **Veronderstellen dat bestaande eindapparatuur direct op 3,5 GHz Private 5G werkt**: veel oudere handscanners en laptops ondersteunen geen band n77/n78 of vereisen externe 5G-gateways; controleer de hardware-compatibiliteit vooraf.
- **Een cloud-hosted 5G Core kiezen voor latency-kritische OT**: als al het dataverkeer eerst naar een datacentrum elders in het land wordt getunneld, gaat het snelheids- en beschikbaarheidsvoordeel verloren.
- **RDI-vergunningsdoorlooptijd en antenneplaatsing onderschatten**: frequentie-aanvragen, coördinatie met buurpercelen en mastkeuringen kosten vaak maanden voorbereidingstijd.
- **Wi-Fi en Private 5G als aparte eilanden zonder gezamenlijk IP- en securitybeleid beheren**: zorg dat beide via dezelfde centrale firewall en SIEM-logging lopen.

## Controle achteraf

- Controleer via een RF-site-survey (simulatie en veldmeting) of er geen dode hoeken ontstaan achter gestapelde zeecontainers of metalen stellingen.
- Verifieer dat alle beoogde eindapparaten gecertificeerd zijn voor de gekozen 5G-frequentieband (bijv. n78) en Private 5G Standalone (SA).
- Test de lokale breakout (UPF) door de internetverbinding van de locatie los te koppelen: blijft het lokale 5G-verkeer tussen heftrucks en WMS ongestoord draaien?
- Leg het SIM/eSIM-levenscyclusbeheer (activeren, blokkeren bij diefstal/verlies) vast in het standaard beheerproces.
---
id: ontwerp-ipv6-transition-nat64-dualstack
title: IPv6-transitiemechanismen ontwerpen met Dual-Stack en NAT64
category: ontwerp
subcategory: Infrastructuurontwerp
description: Architectuurkeuzes en ontwerpplan voor de overstap naar IPv6 met Dual-Stack, NAT64/DNS64 en IPv6-mostly netwerken om IPv4-schaarste op te lossen.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Netwerkontwerp]
tags: [ipv6, dual-stack, nat64, dns64, ipv6-mostly, clat, pref64, dhcp-option-108, slaac, adresplan]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-dns-split-brain-intern-extern, ontwerp-cloud-landingzone-netwerk-hub-spoke, ontwerp-hybrid-dns-forwarding-cloud-onprem]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Publieke IPv4-adressen zijn schaars en kostbaar, en ook interne RFC1918-netwerken lopen bij grote campussen, gastnetwerken en containerplatforms tegen adresuitputting en overlap aan. Een doordacht IPv6-transitieontwerp maakt de infrastructuur toekomstbestendig zonder dat oudere IPv4-only applicaties en externe diensten onbereikbaar worden.

## Transitiemechanismen en afwegingen

Waar vroeger bijna altijd voor puur Dual-Stack werd gekozen, groeit in moderne netwerken de toepassing van IPv6-mostly (RFC 8925) in combinatie met NAT64 en DNS64. Hierbij draaien moderne clients (iOS, Android, macOS, Windows 11) volledig op IPv6 en gebruiken ze automatisch lokale vertaling (CLAT) wanneer een applicatie hard een IPv4-adres vereist, terwijl oudere apparaten nog gewoon een IPv4-adres krijgen.

| Transitiemodel | Werking | Voordelen | Nadelen / Beperkingen |
| --- | --- | --- | --- |
| Dual-Stack | Elke host krijgt zowel IPv4 als IPv6 | Maximale compatibiliteit, geleidelijke uitrol | Dubbel beheer (DHCPv4, routering, firewalls), lost IPv4-tekort niet op |
| IPv6-only + NAT64/DNS64 | Clients alleen IPv6; DNS64/NAT64 vertaalt IPv4-doelen | Geen IPv4 meer nodig op client-LAN | IPv4-literals (hardcoded IP's) breken zonder CLAT |
| IPv6-mostly (DHCP Optie 108) | Moderne clients krijgen alleen IPv6 (+ CLAT); legacy krijgt IPv4 | Direct 70-90% minder IPv4-verbruik, toch 100% compatibel | Vereist DHCPv4 met Optie 108, PREF64 in RA en NAT64-gateway |

## Aanpak en sjabloon

Begin altijd met een schoon, hiërarchisch IPv6-adresplan op nibble-grenzen (4 bits per hexadecimaal teken, zoals `/48` per locatie en `/64` per VLAN). Gebruik voor client-VLAN's SLAAC met RDNSS/PREF64 in Router Advertisements in plaats van DHCPv6-only, omdat Android-apparaten geen DHCPv6 ondersteunen. Houd het securitybeleid tussen IPv4 en IPv6 strikt gelijkwaardig (policy parity).

```text safe
Ontwerpsjabloon IPv6-transitie (Dual-Stack naar IPv6-mostly)
1. Adresplan (voorbeeld op basis van eigen PI /48: 2001:db8:abcd::/48):
   - 2001:db8:abcd:0000::/56 -> Core, Loopbacks en P2P-links (/64 op link, /127 toegewezen)
   - 2001:db8:abcd:0100::/56 -> Server- en Datacenter-VLAN's (elk /64)
   - 2001:db8:abcd:0200::/56 -> Kantoor- en Campus-VLAN's (elk /64)
   - 2001:db8:abcd:ff00::/56 -> Beheer- en Out-of-Band-VLAN's (elk /64)
   - 64:ff9b::/96            -> Well-Known NAT64 Prefix (RFC 6052)

2. Client-netwerk (IPv6-mostly op Wi-Fi / Gastnetwerk):
   - Router Advertisement (RA): SLAAC aan, RDNSS naar interne DNS64, PREF64 = 64:ff9b::/96
   - DHCPv4-server            : Option 108 (IPv6-Only Preferred) = 1800 seconden
   - NAT64-gateway            : Stateful vertaling van 64:ff9b::/96 naar publieke IPv4-pool

3. Beveiliging en monitoring:
   - Configureer RA Guard en DHCPv6 Guard op alle access-switches
   - Zorg voor identieke firewallregels en SIEM-logging op zowel IPv4 als IPv6
```

## Voorbeeld

Een Nederlandse onderwijsinstelling met 12.000 studenten kampt tijdens tentamenweken met uitgeputte DHCPv4-scopes op het campus-Wi-Fi. Uitbreiden met nog grotere `/20`-subnetten veroorzaakt veel broadcast-verkeer. De instelling kiest voor een IPv6-mostly ontwerp op het campus-Wi-Fi met een eigen RIPE `/48`-prefix, DNS64 op de interne resolvers en een redundante NAT64-functie op de perimeter-firewalls.

```text output
IPv6-mostly Uitrol - Onderwijsinstelling (12.000 studenten)
- Toegewezen prefix   : 2001:db8:4000::/48 (via SURF / RIPE)
- Campus Wi-Fi VLAN's : 8x /64 subnetten met SLAAC + PREF64 (64:ff9b::/96)
- DHCPv4-configuratie : Option 108 actief (IPv6-Only Preferred = 3600 s)
- NAT64 / DNS64       : Actief op HA-perimeterfirewall + interne DNS-cluster
- Meetresultaat na 4 weken (piekmoment 9.400 gelijktijdige apparaten):
  * IPv6-only (incl. 464XLAT/CLAT) : 8.150 apparaten (86,7% - iOS, Android, macOS, Win11)
  * Nog op IPv4 (legacy clients)   : 1.250 apparaten (13,3% - oudere laptops/IoT)
  * IPv4-leasegebruik gedaald met  : 86%, zonder klachten over IPv4-only apps of VPN's
```

## Veelvoorkomende fouten

- **DHCPv6-only uitrollen zonder SLAAC op gebruikersnetwerken**: Android-telefoons en diverse IoT-apparaten ondersteunen bewust geen DHCPv6 en krijgen daardoor helemaal geen IPv6-verbinding.
- **Firewall- en IDS-regels alleen op IPv4 onderhouden**: een vergeten IPv6-regel opent onbedoeld een onbeschermde route naar interne servers (shadow exposure).
- **DNS64 activeren voor interne zones die al via RFC1918 bereikbaar zijn zonder goede uitsluitingen**: dit kan onnodige vertalingen of verbroken DNSSEC-validatie op clients veroorzaken.
- **Subnetten kleiner dan `/64` kiezen voor LAN-segmenten**: SLAAC, privacy extensions en diverse IPv6-protocollen vereisen strikt een `/64`-prefix op eindgebruikerssegmenten.

## Controle achteraf

- Controleer met een dual-stack en een IPv6-only testapparaat of zowel IPv6-websites, IPv4-only websites als applicaties met hardcoded IPv4-adressen (via CLAT/NAT64) probleemloos werken.
- Verifieer dat RA Guard actief is op access-poorten zodat kwaadwillende of foutief geconfigureerde apparaten geen valse Router Advertisements kunnen versturen.
- Controleer in het SIEM en de netflow-collector of IPv6-adressen en NAT64-vertalingen correct worden gelogd voor incidentonderzoek.
- Valideer het IPv6-adresplan op nibble-grenzen zodat toekomstige route-summarization eenvoudig blijft.
---
id: ontwerp-out-of-band-lte-console-server
title: Out-of-Band beheer met console-server en 4G/5G-failover ontwerpen
category: ontwerp
subcategory: Continuiteit
description: Ontwerpsjabloon voor een veilig Out-of-Band (OOB) beheernetwerk met seriële console-servers en 4G/5G-failover voor externe locaties zonder lokale IT.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, Continuiteit, Security]
tags: [out-of-band, oob, console-server, lte-failover, 4g, 5g, private-apn, seriele-console, remote-management, disaster-recovery]
wp: [P2-K1-W1, B1-K2-W2]
related: [ontwerp-netwerkbeheer-out-of-band-beheer-vlan, ontwerp-multi-site-wan-redundantie, ontwerp-private-5g-campus-netwerk-concept]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een foutieve firewallregel, een mislukte firmware-update of een glasvezelbreuk de primaire WAN-verbinding van een externe vestiging platlegt, is de apparatuur via het normale netwerk (in-band) niet meer bereikbaar. Zonder Out-of-Band (OOB) beheer moet een beheerder fysiek naar de locatie rijden om een consolekabel aan te sluiten. Een goed ontworpen OOB-oplossing met seriële console-server en 4G/5G-failover biedt altijd een onafhankelijk, zwaar beveiligd reddingspad.

## Architectuurprincipes en afwegingen

Een volwaardig OOB-ontwerp is volledig onafhankelijk van het primaire productienetwerk: het heeft een eigen externe verbinding (4G/5G), eigen voeding (via UPS of dubbele voeding) en fysieke seriële RS-232/USB-consolekabels naar core-routers, firewalls, switches en PDU's. Omdat een OOB-console directe root-toegang geeft tot netwerkapparatuur, gelden hier de strengste beveiligingseisen.

| Verbindingsoptie OOB | Beveiligingsniveau | Beschikbaarheid | Geschikt voor |
| --- | --- | --- | --- |
| 4G/5G met publiek IP (inkomend SSH) | Onveilig (sterk afgeraden) | Gemiddeld | Niet gebruiken in productieomgevingen |
| 4G/5G met uitgaande VPN (IPsec/WireGuard) | Hoog (geen open inkomende poort) | Hoog (met dual-SIM) | MKB, retail, regionale vestigingen |
| 4G/5G met Private APN + IPsec naar DC | Zeer hoog (gescheiden van publiek internet) | Zeer hoog (dual-provider) | Zorg, overheid, kritieke infrastructuur, datacenters |

## Aanpak en sjabloon

Plaats de console-server in hetzelfde rack als de kernapparatuur en sluit elke firewall, router, core-switch en geschakelde PDU aan op een eigen seriële poort. Gebruik bij voorkeur een console-server met dual-SIM (twee verschillende mobiele netwerken, bijvoorbeeld KPN en Vodafone) en externe antenne buiten de metalen serverkast voor voldoende signaalsterkte.

```text safe
Ontwerpsjabloon Out-of-Band (OOB) op externe locatie
1. Hardware en fysieke laag:
   - Console-server   : 8 tot 16 seriële RJ45/USB-poorten + dual-SIM 4G/5G-modem
   - Antenne          : Externe MIMO-antenne gemonteerd buiten de metalen patchkast
   - Stroomvoorziening: Aangesloten op UPS (idealiter gescheiden van primaire router-PDU)
   - Seriële bekabeling:
     * Poort 1 -> Firewall-A (console)
     * Poort 2 -> Firewall-B (console)
     * Poort 3 -> Core-Switch-1 (console)
     * Poort 4 -> Switched PDU (harde herstart op afstand)

2. Connectiviteit en routing:
   - Primaire pad     : Alleen indien nodig via gescheiden OOB-beheer-VLAN
   - Failover-pad     : 4G/5G Private APN (of uitgaande IPsec/WireGuard naar centrale OOB-hub)
   - Geen default route of routing tussen OOB-netwerk en productie-LAN (strikt gescheiden!)

3. Toegangsbeveiliging (Zero Trust OOB):
   - Toegang uitsluitend via centrale Bastion/Jump-host met MFA + SSH-certificaten
   - Centrale authenticatie (TACACS+/RADIUS) met lokale break-glass credentials in PAM-kluis
   - Volledige sessie-opname (console-logging) doorgestuurd naar centraal SIEM
```

## Voorbeeld

Een Nederlandse zorgorganisatie met 12 regionale behandellocaties heeft geen lokale IT-beheerders op de vestigingen. Een verkeerde VLAN-wijziging op een afgelegen locatie leidde eerder tot 4 uur uitval door reistijd. Alle 12 locaties worden voorzien van een gestandaardiseerde 8-poorts console-server met dual-SIM 4G/5G en uitgaande WireGuard/IPsec-tunnel naar de centrale OOB-beheerhub.

```text output
OOB-ontwerp - Regionale Zorgorganisatie (12 locaties)
- Hardware per locatie : 8-poorts seriële console-server + 4G/5G dual-SIM + externe dak/wand-antenne
- Mobiele providers    : SIM-1 (Provider A, Private APN), SIM-2 (Provider B, M2M failover)
- Databundel           : 2 GB/maand gepoold (ruim voldoende voor SSH/console en periodieke probes)
- Beheertoegang        : Beheerder -> MFA op PAM Jump-host -> OOB-Hub -> IPsec-tunnel -> Console
- Aangesloten devices  : 2x Firewall, 2x Core-switch, 1x Glasvezel-NTU (status), 1x Switched PDU
- Resultaat bij test   :
  * Primaire glasvezel losgekoppeld -> 4G-failover tunnel actief binnen 22 seconden
  * Beheerder herstelde bewust foutieve firewallconfiguratie via seriële console in 4 minuten
```

## Veelvoorkomende fouten

- **De 4G/5G-antenne in een gesloten metalen serverkast laten zitten**: de kast werkt als kooi van Faraday, waardoor het signaal tijdens een echte storing wegvalt.
- **De OOB-console-server per ongeluk laten routeren naar het productie-LAN**: hiermee ontstaat een onbewaakte achterdeur (backdoor) die alle perimeter-firewalls omzeilt.
- **Nooit testen of de 4G/5G-SIM nog actief is en werkt**: ongebruikte M2M-SIM's verlopen soms of de tunnel sleutels verouderen ongemerkt tot het moment dat je ze dringend nodig hebt.
- **Geen geschakelde PDU koppelen aan de OOB-omgeving**: als een router of firewall volledig vastloopt en niet meer op de seriële console reageert, kun je zonder OOB-PDU geen harde herstart uitvoeren.

## Controle achteraf

- Controleer de gemeten 4G/5G-signaalsterkte (RSRP/RSRQ) ter plaatse en leg deze per locatie vast bij oplevering.
- Test elk kwartaal geautomatiseerd de 4G/5G-failover en controleer of console-toegang tot elke aangesloten poort daadwerkelijk werkt.
- Verifieer dat IP-forwarding tussen de OOB-interface en het productienetwerk op de console-server definitief is uitgeschakeld.
- Controleer of alle OOB-inlogpogingen en seriële sessielogs centraal worden opgeslagen en gemonitord.
---
id: ontwerp-cdn-origin-shielding-cache-headers
title: CDN Origin Shielding, Cache-Control en anti-origin-bypass ontwerpen
category: ontwerp
subcategory: Cloudontwerp
description: Ontwerprichtlijnen voor een snelle en veilige CDN-architectuur met Origin Shielding, nauwkeurige cache-headers en bescherming tegen directe origin-bypass.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Cloud, Security, Web]
tags: [cdn, origin-shielding, cache-control, origin-bypass, waf, mtls, surrogate-control, caching, webperformance, ddos]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-multi-region-dns-traffic-manager, ontwerp-api-gateway-integratiearchitectuur, ontwerp-dns-split-brain-intern-extern]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Content Delivery Network (CDN) versnelt webapplicaties en vangt DDoS-pieken op aan de rand van het internet. In de praktijk gaat dit echter vaak mis op twee punten: te veel cache-misses belasten alsnog de eigen servers (origin), of aanvallers achterhalen het echte IP-adres van de origin en omzeilen daarmee het CDN en de WAF volledig (origin-bypass). Een solide ontwerp combineert Origin Shielding, expliciete cache-headers en strikte origin-beveiliging.

## Ontwerpprincipes en afwegingen

Zonder Origin Shielding vraagt elk afzonderlijk CDN-edge-knooppunt (tientallen tot honderden PoP's wereldwijd) bij een cache-miss direct content op bij jouw origin. Origin Shielding plaatst een extra gecentraliseerde cachelaag tussen de edge-PoP's en de origin, waardoor de origin-belasting drastisch daalt en de cache-hit-ratio stijgt.

| Beveiligingsmaatregel tegen origin-bypass | Sterkte | Beheercomplexiteit | Aandachtspunt |
| --- | --- | --- | --- |
| IP-allowlisting op CDN-reeksen | Gemiddeld | Gemiddeld (IP-lijsten wijzigen) | Voorkomt misbruik via andere tenants op hetzelfde CDN niet |
| Gedeeld geheim in HTTP-header (bijv. `X-Origin-Verify`) | Hoog | Laag (periodiek roteren) | Moet via TLS lopen en mag nooit in foutmeldingen lekken |
| Mutual TLS (mTLS) tussen CDN en Origin | Zeer hoog | Gemiddeld (certificaatbeheer) | Cryptografisch bewijs dat verkeer van eigen CDN-config komt |
| Private Origin Connect (Private Link / Tunnel) | Maximaal | Gemiddeld (cloud-specifiek) | Origin heeft geen publiek IP-adres meer nodig |

## Aanpak en sjabloon

Scheid statische, publiek cachebare content strikt van gepersonaliseerde of geauthenticeerde antwoorden. Gebruik verschillende cache-directieven voor browsers (`Cache-Control`) en het CDN (`CDN-Cache-Control` of `Surrogate-Control`), zodat het CDN pagina's lang mag cachen en snel kan invalideren, terwijl browsers geen verouderde pagina's blijven tonen. Combineer daarnaast altijd minimaal twee anti-bypass-maatregelen (bijvoorbeeld Private Link of IP-allowlist plus mTLS/geheime header).

```text safe
Ontwerpsjabloon Cache-Headers en Origin-Beveiliging
1. Cache-beleid per contenttype:
   - Geversioneerde assets (/static/app.8f2a1.js):
     Cache-Control: public, max-age=31536000, immutable
   - Publieke pagina's / productcatalogus:
     Cache-Control: public, max-age=60, stale-while-revalidate=300
     CDN-Cache-Control: public, max-age=3600, stale-if-error=86400
   - Gepersonaliseerde pagina's / API met gebruikersdata / checkout:
     Cache-Control: private, no-store
     Vary: Authorization, Cookie

2. Origin Shielding:
   - Kies 1 Shield-regio zo dicht mogelijk bij de origin (bijv. Amsterdam/Frankfurt)
   - Schakel request collapsing in (100 gelijktijdige misses -> 1 verzoek naar origin)

3. Anti-Origin-Bypass (Defense in Depth):
   - Geen directe DNS-records (zoals origin.domein.nl) naar het publieke origin-IP
   - Gebruik Private Link / CDN-tunnel, of combineer CDN IP-allowlist + mTLS
   - Blokkeer directe toegang op het origin-IP (default vhost retourneert 403/drop)
```

## Voorbeeld

Een Nederlands ticket- en evenementenplatform verwacht bij grote kaartverkopen pieken van 25.000 bezoekers per minuut. Tijdens een eerdere verkoop raakte de webtier overbelast door duizenden gelijktijdige verzoeken op de startpagina en werd het origin-IP gevonden via oude DNS-historie. Het nieuwe ontwerp gebruikt CDN Origin Shielding in Amsterdam, gescheiden cache-headers en een directe Private Link naar de cloud load balancer.

```text output
CDN & Origin Shielding Ontwerp - Ticketplatform
- Edge + Shield      : Globaal CDN + Origin Shield in Amsterdam (15 ms vanaf origin)
- Cache-strategie    :
  * Eventpagina's    : CDN-Cache-Control 15 min + stale-while-revalidate 5 min
  * Beschikbaarheid  : API-endpoint /api/seats -> private, no-store (nooit gecachet)
  * Afbeeldingen/JS  : immutable, 1 jaar gecachet
- Origin-beveiliging : Publiek IP verwijderd van origin; koppeling via Private Link + mTLS
- Gemeten effect bij verkooppiek (25.000 bezoekers/min):
  * Cache Hit Ratio op Edge + Shield : 94,2%
  * Verzoeken naar origin-servers    : gedaald van 18.000/min naar 1.050/min
  * Origin-bypass test (direct IP)   : niet mogelijk (geen publieke route naar origin)
```

## Veelvoorkomende fouten

- **Gepersonaliseerde pagina's met `Set-Cookie` of sessiedata per ongeluk publiek cachen**: hierdoor krijgt gebruiker B de ingelogde pagina of winkelwagen van gebruiker A te zien (een ernstig datalek).
- **Het origin-IP laten lekken via SPF/MX-records, SSL-certificaat-transparantielogs of vergeten subdomeinen**: een aanvaller vindt het IP-adres alsnog via zoekmachines voor internetscans als de origin niet afgeschermd is.
- **Alleen IP-allowlisting zonder origin-verificatie gebruiken**: elke andere klant op hetzelfde CDN-platform kan zijn eigen CDN-domein naar jouw origin-IP laten wijzen en zo jouw WAF-regels omzeilen.
- **Geen `stale-if-error` configureren voor publieke content**: bij een korte storing op de origin toont het CDN direct een 502-foutpagina in plaats van de laatste geldige versie uit de cache te serveren.

## Controle achteraf

- Test met `curl -I` op zowel statische assets, publieke pagina's als ingelogde endpoints of de headers `Cache-Control`, `CDN-Cache-Control` en `Age` exact overeenkomen met het ontwerp.
- Probeer rechtstreeks verbinding te maken met het origin-IP of de origin-hostnaam buiten het CDN om en verifieer dat de verbinding wordt geweigerd.
- Controleer na een content-update of geautomatiseerde cache-invalidation (purge by tag of URL) binnen enkele seconden effectief is zonder de hele cache te legen.
- Monitor de Origin Offload Ratio en 5xx-fouten in het CDN-dashboard tijdens een belastingstest.
---
id: ontwerp-webhook-api-betrouwbaarheid-idempotency
title: Betrouwbare webhook- en API-koppelingen ontwerpen met idempotency
category: ontwerp
subcategory: Architectuur
description: Ontwerpsjabloon voor betrouwbare webhooks en API-integraties met cryptografische handtekeningen, exponentiële retries, idempotency keys en Dead Letter Queues.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Integratie, Security, Cloud]
tags: [webhooks, api-ontwerp, idempotency, retry, exponential-backoff, hmac, dlq, replay-protection, integratie, betrouwbaarheid]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-api-gateway-integratiearchitectuur, ontwerp-cdn-origin-shielding-cache-headers, ontwerp-multi-region-dns-traffic-manager]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne ketens communiceren SaaS-diensten, betaalproviders en interne systemen asynchroon via webhooks en REST-API's. Netwerkstoringen, time-outs en tijdelijke overbelasting zorgen er onvermijdelijk voor dat berichten vertraagd, dubbel of buiten volgorde aankomen. Zonder een robuust ontwerp voor verificatie, retries en idempotency ontstaan dubbele facturen, verloren bestellingen of kwetsbaarheden voor vervalste verzoeken.

## Ontwerpprincipes en afwegingen

Een betrouwbare integratie gaat uit van "at-least-once delivery": de verzender blijft het bericht opnieuw aanbieden tot de ontvanger bevestigt, en de ontvanger garandeert dat dubbele verwerking geen ongewenste bijwerkingen veroorzaakt (idempotency). Daarnaast moet de ontvanger de webhook razendsnel accepteren (bijvoorbeeld binnen 2 seconden een HTTP `202 Accepted` teruggeven) en de echte verwerking asynchroon via een wachtrij afhandelen.

| Ontwerppatroon | Doel | Concreet mechanisme | Risico als het ontbreekt |
| --- | --- | --- | --- |
| Cryptografische handtekening | Authenticiteit en integriteit bewijzen | HMAC-SHA256 over timestamp + ruwe body | Aanvaller kan valse betaal- of orderbevestigingen sturen |
| Replay-bescherming | Hergebruik van onderschepte calls blokkeren | Timestamp-controle (max 5 min afwijking) + event-ID | Oude geldige webhook wordt opnieuw afgespeeld |
| Idempotency Key | Dubbele verwerking veilig maken | Unieke `Idempotency-Key` of `event_id` opslaan in DB | Dubbele betalingen, dubbele verzendingen of corrupte status |
| Exponential Backoff + Jitter | Zender en ontvanger beschermen bij storing | Wachttijd verdubbelen + willekeurige spreiding + DLQ | Retry-storm legt herstellende API direct opnieuw plat |

## Aanpak en sjabloon

Leg zowel voor de verzendende partij (producer) als de ontvangende partij (consumer) het exacte contract vast in het integratieontwerp. Gebruik voor permanente fouten (zoals HTTP `400 Bad Request` of `401 Unauthorized`) geen automatische retries, maar routeer het bericht direct naar een Dead Letter Queue (DLQ) met alarmering.

```json
{
  "webhook_contract_sjabloon": {
    "headers": {
      "Content-Type": "application/json",
      "X-Event-Id": "evt_01J9X8K2M4N6P8Q0R2S4T6",
      "X-Idempotency-Key": "idem_factuur_2026_004812",
      "X-Timestamp": "1765302000",
      "X-Signature": "t=1765302000,v1=<hmac-sha256-hex-uit-vault-secret>"
    },
    "ontvanger_regels": {
      "stap_1_verificatie": "Controleer X-Timestamp (<= 300 s oud) en verifieer HMAC in constant-time",
      "stap_2_idempotency": "INSERT INTO processed_events (event_id) ON CONFLICT DO NOTHING",
      "stap_3_acceptatie": "Plaats payload op interne queue en retourneer direct HTTP 202 (< 2 s)",
      "stap_4_verwerking": "Worker verwerkt event; bij fout -> retry-queue, na 5 pogingen -> DLQ"
    },
    "verzender_retry_beleid": {
      "retry_op_status": [408, 429, 500, 502, 503, 504],
      "geen_retry_op_status": [400, 401, 403, 404, 422],
      "schema_seconden": [5, 30, 120, 600, 3600],
      "jitter": "plus/minus 20% willekeurige spreiding"
    }
  }
}
```

## Voorbeeld

Een Nederlandse zorgleverancier koppelt een externe SaaS-betaalprovider via webhooks aan het eigen ERP- en facturatiesysteem. Eerder zorgde een korte onderhoudsonderbreking van het ERP voor verloren betaalstatussen en dubbele verzendopdrachten na handmatige herverwerking. Het nieuwe ontwerp plaatst een lichtgewicht Webhook Receiver voor het ERP met HMAC-verificatie, een unieke idempotency-tabel en een Service Bus-wachtrij met DLQ.

```text output
Betrouwbare Webhook-architectuur - Zorgleverancier (Betaalprovider -> ERP)
- Ingangspunt        : API Gateway -> Webhook Receiver (stateless, antwoordt < 300 ms)
- Beveiliging        : TLS 1.3 + HMAC-SHA256 verificatie + 5 min replay-window
- Ontdubbeling       : Unieke constraint op (source_system, event_id) in PostgreSQL (retentie 30 d)
- Wachtrij & DLQ     : Message Queue tussen Receiver en ERP-worker; max 5 pogingen -> DLQ
- Storingstest (ERP 20 minuten offline tijdens 180 betaalwebhooks):
  * Betaalprovider ontvangt 180x HTTP 202 (geen time-outs, geen verloren webhooks)
  * 12 opzettelijk dubbel verstuurde webhooks direct genegeerd via idempotency-check
  * Na terugkeer ERP verwerkt de worker alle 180 unieke betalingen in 45 seconden
  * Aantal dubbele facturen of handmatige correcties: 0
```

## Veelvoorkomende fouten

- **Zware bedrijfslogica synchroon uitvoeren binnen het webhook-request**: als het ERP of de database 10 seconden traag is, verbreekt de verzender de verbinding met een time-out en stuurt dezelfde webhook steeds opnieuw.
- **Vergeten van out-of-order levering**: een `order.paid`-event kan soms eerder aankomen dan `order.created`; controleer de huidige toestandsmachine of haal bij twijfel de actuele bronstatus op via de API.
- **Geen secret-rotatie ondersteunen voor HMAC-handtekeningen**: als de gedeelde sleutel lekt of verloopt, valt de hele koppeling stil tenzij de ontvanger tijdelijk twee geldige sleutels (oud en nieuw) tegelijk kan valideren.
- **Een Dead Letter Queue inrichten zonder monitoring en herverwerkingsprocedure**: berichten blijven ongemerkt maanden in de DLQ liggen terwijl de business denkt dat alles verwerkt is.

## Controle achteraf

- Test de ontvanger door exact dezelfde webhook-payload 3 keer achter elkaar te versturen en bevestig dat de mutatie slechts 1 keer in de database wordt doorgevoerd.
- Verifieer dat een webhook met een gemanipuleerde body, ongeldige HMAC-handtekening of een timestamp ouder dan 5 minuten direct wordt afgewezen met HTTP `401` of `403`.
- Simuleer een tijdelijke uitval van de achterliggende applicatie en controleer of berichten netjes in de wachtrij blijven staan en bij aanhoudende fouten een DLQ-alarm genereren.
- Documenteer de sleutelrotatieprocedure (dual-secret window) en de bewaartermijn van idempotency-sleutels.
