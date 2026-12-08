---
id: ontwerp-netwerk-core-distributie-access-bandbreedte
title: Bandbreedte en oversubscription in 3-tier netwerkontwerp
category: ontwerp
subcategory: Infrastructuurontwerp
description: Richtlijnen en rekenmethode voor uplinkbandbreedte en oversubscription-ratio's tussen access-, distributie- en corelagen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Switching, Capaciteitsplanning, Infrastructuurontwerp]
tags: [bandbreedte, oversubscription, 3-tier, core, distributie, access, uplink, lag, lacp, netwerkontwerp, bandwidth, throughput]
wp: [P2-K1-W1, P2-K2-W1]
related: [netwerkontwerp-3-tier-collapsed-core, capaciteitsplanning, high-availability-beschikbaarheid-sla-rekenen, ontwerp-cloud-landingzone-netwerk-hub-spoke]
status: general
errorcodes: []
source: Algemene IT-architectuurprincipes en cloud-referentiearchitecturen | https://learn.microsoft.com/en-us/azure/architecture/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een hiërarchisch campus- of datacenternetwerk wil je voldoende doorvoersnelheid bieden zonder onnodig te investeren in onbenutte glasvezelpoorten. Met een onderbouwde bandbreedte- en oversubscription-berekening bepaal je vooraf hoeveel uplinkcapaciteit nodig is tussen access-, distributie- en corelagen, inclusief ruimte voor groei en linkuitval.

## Laagopbouw en oversubscription-ratio's

Oversubscription is de verhouding tussen de som van alle binnenkomende toegangspoorten en de beschikbare uplinkbandbreedte naar de bovenliggende laag. Omdat werkplekken zelden gelijktijdig op maximale lijnsnelheid zenden, is een zekere mate van overboeking economisch verantwoord. Zodra een netwerklaag echter zwaar verkeer bundelt, zoals tussen distributie en core of in een serverrek, moet de ratio aanzienlijk lager liggen om microbursts en packet drops te voorkomen.

| Netwerkovergang | Richtlijn ratio normaal | Richtlijn ratio bij N-1 uitval | Typisch verkeersprofiel | Redundantie |
| --- | --- | --- | --- | --- |
| Access naar Distributie (kantoor) | 10:1 tot 20:1 | Maximaal 40:1 | Burst-verkeer, SaaS, print, VoIP | Dubbele uplink (LACP/MLAG) |
| Access naar Distributie (Wi-Fi AP's) | 4:1 tot 8:1 | Maximaal 16:1 | Geaggregeerd draadloos verkeer | Dubbele uplink naar twee switches |
| Distributie naar Core | 2:1 tot 4:1 | Maximaal 8:1 | Gebundeld afdelings- en VLAN-verkeer | Actief-actief L3 ECMP of MLAG |
| Server-access (ToR) naar Core/Spine | 1:1 tot 3:1 | Maximaal 6:1 | East-west, back-up, replicatie | Dubbele 10/25/100G verbindingen |

## Rekenmodel voor uplinkcapaciteit

Dimensioneer uplinks altijd op de slechtste realistische situatie, namelijk uitval van één uplink of één bovenliggende switch (N-1). Neem daarnaast een groeimarge van 25% tot 30% mee voor drie tot vijf jaar. Gebruik onderstaand rekensjabloon bij het opstellen van een netwerkontwerp.

```text safe
REKENSJABLOON BANDBREEDTE EN OVERSUBSCRIPTION (3-TIER)

1. Invoer Access-laag
   - Aantal actieve access-poorten per switch (P_acc) : [bijv. 48]
   - Snelheid per access-poort (S_acc)                : [bijv. 1 Gbps]
   - Totale access-capaciteit (C_acc = P_acc * S_acc) : [Gbps]

2. Uplink Access -> Distributie
   - Aantal uplinks per access-switch (N_up)          : [minimaal 2]
   - Snelheid per uplink (S_up)                       : [bijv. 10 Gbps]
   - Nominale uplinkcapaciteit (C_up = N_up * S_up)   : [Gbps]
   - Capaciteit bij 1 linkuitval (C_up_n1)            : [(N_up - 1) * S_up]
   - Ratio normaal   = C_acc / C_up
   - Ratio bij N-1   = C_acc / C_up_n1

3. Aggregatie Distributie -> Core
   - Aantal access-switches per distributiepaar (A)   : [bijv. 6]
   - Inkomende uplinkcapaciteit (C_dist_in = A * C_up): [Gbps]
   - Core-uplinks per distributiepaar (N_core * S_c)  : [Gbps]
   - Ratio Dist-Core normaal = C_dist_in / (N_core * S_c)
   - Ratio Dist-Core bij N-1 = C_dist_in / ((N_core - 1) * S_c)
```

## Voorbeeld

Een kantoorverdieping krijgt 6 access-switches met elk 48 poorten van 1 Gbps. Elke access-switch krijgt 2 uplinks van 10 Gbps via MLAG naar een redundant distributiepaar. Het distributiepaar verbindt met 2 uplinks van 40 Gbps (1 per switch) naar de core.

```text output
=== Bandbreedteberekening Verdieping 2 ===
Access-laag per switch:
  C_acc         = 48 * 1 Gbps            = 48 Gbps
  C_up normaal  = 2 * 10 Gbps            = 20 Gbps  -> ratio 2,4:1 (ruim binnen 20:1)
  C_up bij N-1  = 1 * 10 Gbps            = 10 Gbps  -> ratio 4,8:1 (ruim binnen 40:1)

Distributiepaar naar Core (6 access-switches):
  C_dist_in     = 6 * 20 Gbps            = 120 Gbps
  C_core normaal= 2 * 40 Gbps            = 80 Gbps  -> ratio 1,5:1 (binnen 4:1)
  C_core bij N-1= 1 * 40 Gbps            = 40 Gbps  -> ratio 3,0:1 (binnen 8:1)

Conclusie:
  Ontwerp voldoet aan doelratio's bij normaal bedrijf en bij uitval van
  één distributieswitch of één 40G-uplink. Ruimte voor 30% piekgroei aanwezig.
```

## Veelvoorkomende fouten

- Alleen rekenen met normale beschikbaarheid en vergeten dat bij uitval van één uplink de effectieve oversubscription direct verdubbelt.
- Gebundelde LACP-links behandelen als één enkelvoudige 20 Gbps-stroom, terwijl één TCP-sessie door hashing doorgaans beperkt blijft tot één fysieke 10 Gbps-link.
- Back-up-, replicatie- of Wi-Fi 6E/7-verkeer rekenen met een standaard kantoorratio van 20:1, wat leidt tot bufferuitputting en pakketverlies.
- Spanning Tree Protocol één van de twee uplinks laten blokkeren waardoor de berekende actief-actief bandbreedte in praktijk halveert.

## Controle achteraf

- Controleer of elke access-switch met minimaal twee fysiek gescheiden uplinks op twee verschillende distributieswitches is aangesloten.
- Verifieer dat de berekende N-1 oversubscription-ratio op zowel access- als distributieniveau onder de gestelde norm blijft.
- Bevestig dat het hashing-algoritme van LAG/ECMP (bijvoorbeeld L3+L4) aansluit op het verwachte verkeerspatroon.
- Meet na ingebruikname tijdens piekuren en back-upvensters de poortbenutting en interface-discards via SNMP of streaming telemetry.
---
id: ontwerp-server-virtualisatie-n-plus-1-capaciteit
title: Virtualisatiecluster ontwerpen met N+1 capaciteitsreserve
category: ontwerp
subcategory: Infrastructuurontwerp
description: Rekenmethode en ontwerpkeuzes om een virtualisatiecluster te dimensioneren voor hostuitval en onderhoud zonder prestatieverlies.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Virtualisatie, Compute, High Availability, Infrastructuurontwerp]
tags: [virtualisatie, n+1, cluster, hypervisor, vcpu, ram, overcommit, ha, failover, capaciteitsplanning, virtualization, hostuitval]
wp: [P2-K1-W1, P2-K2-W1]
related: [capaciteitsplanning, high-availability-beschikbaarheid-sla-rekenen, requirements-verzamelen, ontwerp-netwerk-core-distributie-access-bandbreedte]
status: general
errorcodes: []
source: Algemene IT-architectuurprincipes en cloud-referentiearchitecturen | https://learn.microsoft.com/en-us/azure/architecture/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een virtualisatiecluster moet niet alleen de huidige workloads draaien, maar ook ongeplande uitval van een fysieke host en gepland patchen opvangen zonder dat kritieke VM's traag worden of uitvallen. Met een N+1 capaciteitsontwerp borg je aantoonbaar voldoende CPU-, geheugen-, netwerk- en opslagreserve.

## Resourceratio's en failover-marge

Bij N+1 dimensionering bereken je eerst hoeveel hosts (`N`) nodig zijn voor de volledige workload inclusief hypervisor-overhead en groeimarge. Daarna voeg je minimaal één identieke host (`+1`) toe voor failover en onderhoud. Voor bedrijfskritische omgevingen waar tijdens onderhoud ook nog een onverwachte storing opgevangen moet worden, kies je N+2. Belangrijk is dat RAM vrijwel nooit overgeboekt wordt, terwijl CPU binnen redelijke grenzen gedeeld kan worden.

| Resource | Aanbevolen ratio of grens | Overhead en marge | Risico bij overschrijding |
| --- | --- | --- | --- |
| CPU (vCPU op pCPU) | 3:1 tot 4:1 (algemeen), 2:1 (databases) | Max. 75% tot 80% belasting bij N-1 | Hoge CPU-ready wachttijden en haperingen |
| Geheugen (RAM) | 1:1 (geen overcommit) | 10% tot 15% voor hypervisor en pieken | Ballooning, swapping en forse vertraging |
| Gedeelde opslag | Maximaal 75% capaciteit gevuld | Reserve voor snapshots en herstel | Volle datastore en bevroren VM's |
| Netwerk-NIC's | Minimaal 2x 10/25 Gbps redundant | Gescheiden VLAN's voor VM, vMotion, storage | Vertraagde livemigratie of storage-timeout |

## Rekensjabloon voor N+1 hostdimensionering

Gebruik homogene hosts (identieke CPU-generatie, kloksnelheid en RAM-grootte) zodat livemigratie en HA-admission control voorspelbaar werken. Vul onderstaand sjabloon per resource in; de strengste uitkomst bepaalt het aantal benodigde hosts.

```text safe
REKENSJABLOON VIRTUALISATIECLUSTER (N+1)

1. Workloadinventarisatie (incl. groeimarge G, bijv. 20%)
   - Totaal benodigde vCPU's            : V_tot = Som(vCPU) * (1 + G)
   - Totaal benodigd RAM (GiB)          : R_tot = Som(RAM)  * (1 + G)
   - Gewenste vCPU:pCPU ratio           : Ratio_cpu [bijv. 4]

2. Capaciteit per fysieke host
   - Fysieke cores per host (pCPU)      : C_host [bijv. 32 cores]
   - Bruikbare vCPU per host            : C_eff = C_host * Ratio_cpu * 0,80
   - Fysiek RAM per host (GiB)          : R_host [bijv. 256 GiB]
   - Bruikbaar RAM per host (90% regel) : R_eff = R_host * 0,90

3. Aantal benodigde hosts
   - Hosts op basis van CPU             : N_cpu = ceil(V_tot / C_eff)
   - Hosts op basis van RAM             : N_ram = ceil(R_tot / R_eff)
   - Actieve hosts (N)                  : N = max(N_cpu, N_ram)
   - Totaal cluster bij N+1             : N_totaal = N + 1

4. Controle bij uitval van 1 host (N hosts over)
   - CPU-bezetting na failover          : V_tot / (N * C_host * Ratio_cpu) * 100%
   - RAM-bezetting na failover          : R_tot / (N * R_host) * 100%
```

## Voorbeeld

Een organisatie consolideert 60 VM's met samen 180 vCPU's en 512 GiB RAM. Er wordt gerekend met 20% groei voor drie jaar en een vCPU:pCPU ratio van 4:1. Elke kandidaat-host heeft 24 fysieke cores (pCPU) en 256 GiB RAM.

```text output
=== N+1 Clusterberekening Productiecluster ===
Workload inclusief 20% groei:
  V_tot = 180 * 1,20                   = 216 vCPU
  R_tot = 512 * 1,20                   = 614,4 GiB RAM

Bruikbare capaciteit per host (24 cores, 256 GiB RAM):
  C_eff = 24 * 4 * 0,80                = 76,8 vCPU per host
  R_eff = 256 * 0,90                   = 230,4 GiB RAM per host

Benodigde hosts:
  N_cpu = ceil(216 / 76,8)             = 3 hosts
  N_ram = ceil(614,4 / 230,4)          = 3 hosts
  N     = max(3, 3)                    = 3 actieve hosts
  N+1   = 3 + 1                        = 4 fysieke hosts totaal

Failover-controle (3 hosts over bij 1 host uitval):
  RAM-gebruik totaal = 614,4 / 768 GiB = 80,0% (acceptabel; ruimte voor hypervisor)
  vCPU:pCPU ratio    = 216 / 72 pCPU   = 3,0:1 (binnen norm van 4:1)
```

## Veelvoorkomende fouten

- Rekenen met logische threads (Hyper-Threading/SMT) alsof het volwaardige fysieke cores zijn, waardoor de reële CPU-capaciteit wordt overschat.
- Een 2-node cluster ontwerpen als N+1 terwijl beide hosts tijdens normaal bedrijf al boven de 60% RAM-gebruik zitten, zodat failover direct faalt.
- HA-admission control uitschakelen om toch nieuwe VM's te kunnen starten, waardoor de N+1 reserve stilzwijgend verdwijnt.
- Vergeten om gedeelde opslag (SAN/NAS/vSAN) en storage-netwerken mee te nemen in het single-point-of-failure onderzoek.

## Controle achteraf

- Controleer of HA-admission control in het cluster staat ingesteld op minimaal één volledige hostreserve (of 25% bij een 4-node cluster).
- Verifieer dat alle hosts dezelfde CPU-architectuur, firmwarelijn en netwerkconfiguratie hebben en dat livemigratie foutloos slaagt.
- Voer voor ingebruikname een gecontroleerde failover-test uit door één host in onderhoudsmodus te zetten en een hostuitval te simuleren.
- Leg drempelwaarden voor capaciteitswaarschuwingen vast in monitoring zodra de clusterbenutting de N+1 grens nadert.
---
id: ontwerp-cloud-landingzone-netwerk-hub-spoke
title: Hub-and-spoke netwerkarchitectuur voor een cloud landing zone
category: ontwerp
subcategory: Architectuur
description: Ontwerppatroon voor gecentraliseerde connectiviteit, firewallinspectie en IP-segmentatie in een cloud landing zone.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Cloud, Netwerkarchitectuur, Firewall, Landing Zone]
tags: [cloud, landing zone, hub-spoke, vnet, vpc, peering, firewall, egress, dns, segmentatie, routing, netwerkarchitectuur]
wp: [P2-K1-W1, B1-K2-W1, P2-K2-W1]
related: [netwerkontwerp-3-tier-collapsed-core, requirements-verzamelen, ontwerp-netwerk-core-distributie-access-bandbreedte, ontwerp-iam-joiner-mover-leaver-automatisering]
status: general
errorcodes: []
source: Algemene IT-architectuurprincipes en cloud-referentiearchitecturen | https://learn.microsoft.com/en-us/azure/architecture/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een cloud landing zone biedt een schaalbare en veilige basis voor meerdere applicaties en teams. Met een hub-and-spoke netwerkarchitectuur centraliseer je dure en beveiligingskritische netwerkdiensten in één hub, terwijl workloads gescheiden blijven in eigen spokes met strak gecontroleerde routering en IP-segmentatie.

## Opbouw van hub, spokes en gedeelde diensten

In een hub-and-spoke ontwerp vormt het hub-netwerk het centrale knooppunt voor on-premises koppelingen (VPN of private leased line), centrale firewallinspectie (egress en east-west) en private DNS-resolutie. Elke omgeving of applicatie krijgt een eigen spoke-netwerk dat via peering gekoppeld is aan de hub. Omdat cloud-peering standaard niet transitief is, kunnen spokes elkaar niet rechtstreeks bereiken. Via aangepaste routetabellen (User Defined Routes of VPC Route Tables) forceer je inter-spoke en uitgaand internetverkeer langs de centrale firewall in de hub.

| Segment | Primair doel | Typische componenten | Isolatie-eis |
| --- | --- | --- | --- |
| Hub-netwerk | Centrale connectiviteit en inspectie | Firewall, VPN/private gateway, DNS-resolver, Bastion | Geen reguliere applicatieservers |
| Productie-spoke | Bedrijfskritische workloads | Web-, app- en databasesubnets, private endpoints | Strenge firewallregels, geen direct internet |
| Test/Dev-spoke | Ontwikkeling en acceptatietest | Niet-productie VM's, containers, testdatabases | Geen verkeer naar Productie-spoke |
| Management-spoke | Beheer, logging en monitoring | Log collector, jump-automatisering, patchbeheer | Beperkte beheerpoorten via centrale inspectie |

## Ontwerpsjabloon voor IP-plan en routering

Voorkom overlappende IP-reeksen tussen on-premises locaties en cloud-spokes door vooraf een hiërarchisch CIDR-plan vast te leggen. Reserveer aaneengesloten supernets zodat firewall- en BGP-routeregels compact blijven.

```text safe
ONTWERPSJABLOON HUB-AND-SPOKE LANDING ZONE

1. IP-adresplan (niet-overlappend met on-premises)
   - On-premises gereserveerd : 10.0.0.0/16
   - Cloud supernet regio 1   : 10.100.0.0/16
     * Hub-netwerk            : 10.100.0.0/22  (Firewall, Gateway, DNS, Bastion)
     * Management-spoke       : 10.100.4.0/22
     * Productie-spoke 01     : 10.100.8.0/22
     * Test/Dev-spoke 01      : 10.100.12.0/22
     * Toekomstige groei      : 10.100.16.0/20

2. Peering- en routeringsbeleid
   - Hub <-> Spoke peering    : Actief, gateway transit toegestaan vanaf hub
   - Spoke <-> Spoke peering  : Uitgeschakeld (verkeer loopt via hub-firewall)
   - Spoke routetabel (UDR)   :
       0.0.0.0/0        -> Next hop: Hub-Firewall IP
       10.100.0.0/16    -> Next hop: Hub-Firewall IP
       10.0.0.0/16      -> Next hop: Hub-Firewall IP

3. Beveiligingslagen
   - Subnets per spoke        : Gescheiden met NSG/Security Groups (least privilege)
   - PaaS-diensten            : Ontsloten via Private Endpoints + centrale Private DNS
```

## Voorbeeld

Een middelgrote organisatie richt een cloud landing zone in naast het bestaande kantoornetwerk (`10.20.0.0/16`). Alle uitgaande internetverbindingen en verkeer tussen spokes moeten geïnspecteerd en gelogd worden door de centrale hub-firewall op `10.100.0.4`.

```text output
=== Verkeersstroomvalidatie Hub-and-Spoke ===
Netwerkoverzicht:
  Hub VNet/VPC     : 10.100.0.0/22  (Firewall-subnet 10.100.0.0/26, GW 10.100.0.64/26)
  Prod-App Spoke   : 10.100.8.0/22  (App 10.100.8.0/24, DB 10.100.9.0/24)
  Test-App Spoke   : 10.100.12.0/22 (App 10.100.12.0/24)

Scenario 1 - Prod App (10.100.8.15) naar On-Premises ERP (10.20.5.10:443):
  1. UDR op Prod-App stuurt 10.20.0.0/16 naar next hop 10.100.0.4 (Hub-Firewall).
  2. Hub-Firewall controleert regel ALLOW-PROD-TO-ERP-443 en logt sessie.
  3. Hub-Gateway routeert verkeer via redundant VPN/private link naar 10.20.5.10.

Scenario 2 - Test App (10.100.12.20) naar Prod DB (10.100.9.10:5432):
  1. UDR op Test-App stuurt 10.100.0.0/16 naar Hub-Firewall 10.100.0.4.
  2. Hub-Firewall blokkeert met default DENY-TEST-TO-PROD en genereert SIEM-alert.
```

## Veelvoorkomende fouten

- Overlappende CIDR-blokken kiezen (zoals tweemaal `10.0.0.0/16`), waardoor peering of VPN-koppeling later volledig moet worden herbouwd.
- Alleen `0.0.0.0/0` via de firewall routeren zonder ook het lokale cloud-supernet te sturen, of per ongeluk asymmetrische routering veroorzaken op het retourpad van de gateway.
- Applicatieservers rechtstreeks in het hub-netwerk plaatsen, waardoor het beheer- en netwerkrisico van de hub toeneemt.
- Geen aparte subnetruimte reserveren voor platformverplichte diensten zoals VPN-gateways, firewalls of DNS-inbound endpoints.

## Controle achteraf

- Controleer met het IP-adresplan dat geen enkel cloud-subnet overlapt met on-premises locaties, VPN-clientpools of andere cloudregio's.
- Verifieer de effectieve routes per subnet en test dat zowel uitgaand internetverkeer als inter-spoke verkeer daadwerkelijk op de hub-firewall verschijnt.
- Test expliciet dat een verbinding van Test/Dev naar Productie wordt geblokkeerd en gelogd.
- Controleer of de hub-firewall en netwerkgateway over meerdere beschikbaarheidszones redundant zijn ingericht.
---
id: ontwerp-iam-joiner-mover-leaver-automatisering
title: IAM-ontwerp voor Joiner-Mover-Leaver levenscyclusautomatisering
category: ontwerp
subcategory: Architectuur
description: Architectuur voor geautomatiseerd identiteits- en toegangsbeheer op basis van HR-brondata en RBAC-rollen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [IAM, Identity Lifecycle, RBAC, Automatisering]
tags: [iam, jml, joiner, mover, leaver, rbac, provisioning, deprovisioning, scim, hr-driven, toegangsbeheer, identity]
wp: [P2-K1-W1, B1-K2-W1]
related: [requirements-verzamelen, ontwerp-cloud-landingzone-netwerk-hub-spoke, ontwerp-logging-correlatie-tijdsynchronisatie-utc, monitoring-alerting-ontwerp]
status: general
errorcodes: []
source: Algemene IT-architectuurprincipes en cloud-referentiearchitecturen | https://learn.microsoft.com/en-us/azure/architecture/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig accounts aanmaken, aanpassen en blokkeren leidt tot vertraging voor nieuwe medewerkers, rechtensluip (privilege creep) bij functiewisselingen en achterblijvende spookaccounts na uitdiensttreding. Een geautomatiseerd Joiner-Mover-Leaver (JML) ontwerp koppelt HR-brondata aan de centrale Identity Provider (IdP) en doelapplicaties zodat toegang tijdig, aantoonbaar en volgens least privilege wordt beheerd.

## Procesfasen en bron-van-waarheid

De kern van JML-automatisering is één gezaghebbende bron van waarheid (authoritative source), meestal het HR-systeem voor medewerkers en een leveranciersportaal voor externen. Wijzigingen in dienstverband, afdeling, functie of einddatum triggeren geautomatiseerde provisioning via open standaarden zoals SCIM 2.0 of gekoppelde API's. Rechten worden niet rechtstreeks aan personen gekoppeld, maar aan functierollen (RBAC) en attributen (ABAC).

| Levenscyclusfase | Trigger uit bronsysteem | Geautomatiseerde acties | Richtlijn doorlooptijd | Auditvereiste |
| --- | --- | --- | --- | --- |
| Joiner (instroom) | Nieuw contract met startdatum | Account aanmaken, basisrol (birthright) toekennen, MFA vereisen | Voor aanvang eerste werkdag | Uniek medewerker-ID vastleggen |
| Mover (doorstroom) | Wijziging afdeling, functie of manager | Oude rolrechten intrekken, nieuwe functierol toekennen | Binnen 24 uur na ingangsdatum | Goedkeuring bij extra rechten |
| Leaver (uitstroom) | Einddatum bereikt of spoedmelding | Aanmelden blokkeren, sessies/tokens intrekken, licenties vrijgeven | Direct bij spoed, anders binnen 1 uur | Bewijs van intrekking bewaren |
| Extern / tijdelijk | Sponsorverlenging of verloopdatum | Account met verplichte einddatum, automatische hercertificering | Verloopt automatisch zonder verlenging | Interne sponsor verplicht |

## Ontwerpsjabloon voor JML-koppeling en rollenmatrix

Leg in het IAM-ontwerp altijd de gegevensstroom, het attribuutmodel, de foutafhandeling en de uitzonderingen vast voordat je koppelingen bouwt.

```text safe
ONTWERPSJABLOON JML-ARCHITECTUUR

1. Gezaghebbende bron en sleutelattribuut
   - Bronsysteem intern       : HR-systeem (unieke sleutel: employee_id)
   - Bronsysteem extern       : Partner-/Sponsorregister (verplichte einddatum)
   - Synchronisatiefrequentie : Elke 15 tot 60 min + direct webhook bij spoed-leaver

2. Attribuutkoppeling naar RBAC-rollen
   - HR: afdeling + functietitel -> IdP: dynamische groepen / RBAC-rol
   - Basisrol (alle medewerkers) -> E-mail, intranet, SSO, verplichte MFA
   - Functierol (bijv. Finance)  -> ERP-module via SCIM-provisioning
   - Bevoorrechte rol (Admin)    -> Apart admin-account + JIT-activatie

3. Uitzonderings- en deprovisioningregels
   - Uitstroom zonder direct verwijderen:
       Dag 0  : Account blokkeren, refresh-tokens en VPN-certificaten intrekken
       Dag 30 : Mailbox archiveren, SaaS-licenties vrijgeven
       Dag 90 : Account en tijdelijke bestanden verwijderen conform bewaarbeleid
   - Foutafhandeling: bij mislukte sync -> ticket + alert naar IAM-beheer
```

## Voorbeeld

Hieronder zie je een geautomatiseerde JML-uitvoering wanneer een medewerker eerst van afdeling wisselt (Mover) en later uit dienst treedt (Leaver).

```text output
=== JML Automatisering Runbook Log (UTC) ===
[2026-09-01T06:00:05Z] EVENT=MOVER employee_id=EMP-4821
  Bronwijziging : Afdeling Support -> Afdeling Applicatiebeheer
  Actie IdP     : Verwijderd uit groep GRP-ROLE-SUPPORT
  Actie IdP     : Toegevoegd aan groep GRP-ROLE-APPBEHEER
  Actie SCIM    : Toegang ITSM-L1 ingetrokken; toegang CMDB-Beheer toegekend
  Status        : GESLAAGD (audit_id=JML-20260901-018)

[2026-11-30T16:00:02Z] EVENT=LEAVER employee_id=EMP-4821 (einddatum bereikt)
  Actie IdP     : Account disabled + alle actieve SSO/OAuth tokens ingetrokken
  Actie Netwerk : VPN-toegang en Wi-Fi certificaat geblokkeerd
  Actie SCIM    : 6 gekoppelde SaaS-accounts gedeactiveerd
  Actie Opslag  : Mailbox op retentie geplaatst; melding naar manager verzonden
  Status        : GESLAAGD binnen 14 seconden (audit_id=JML-20261130-094)
```

## Veelvoorkomende fouten

- Alleen rechten toevoegen bij een Mover zonder oude afdelingsgroepen automatisch te verwijderen, waardoor rechtensluip ontstaat.
- Een account blokkeren bij een Leaver zonder actieve sessie- en refresh-tokens in te trekken, zodat de gebruiker nog uren ingelogd blijft in SaaS-apps.
- Dienstaccounts, gedeelde mailboxen of externe consultants buiten het JML-proces houden zonder eigenaar en vervaldatum.
- Geautomatiseerd accounts hard verwijderen op dag 0, waardoor lopende gegevens, e-mailbewijs of auditkoppelingen verloren gaan.

## Controle achteraf

- Test alle drie de scenario's (Joiner, Mover, Leaver) inclusief spoeduitdiensttreding in een acceptatieomgeving met gekoppelde doelapplicaties.
- Controleer of actieve sessies en tokens daadwerkelijk ongeldig worden binnen de afgesproken SLA na een Leaver-gebeurtenis.
- Plan periodieke toegangsbeoordelingen (access reviews) voor uitzonderingsrechten en bevoorrechte rollen die buiten standaard HR-regels vallen.
- Verifieer dat mislukte synchronisaties of datakwaliteitsfouten in HR direct zichtbaar zijn in monitoring en opvolging krijgen.
---
id: ontwerp-logging-correlatie-tijdsynchronisatie-utc
title: Centrale logging, eventcorrelatie en UTC-tijdsynchronisatie
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerprichtlijnen voor eenduidige tijdstempels in UTC, betrouwbare NTP-hiërarchie en gecorreleerde centrale logverzameling.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Logging, SIEM, NTP, Observability]
tags: [logging, correlatie, utc, ntp, tijdsynchronisatie, syslog, siem, audit, timestamps, iso8601, observability, incident-response]
wp: [P2-K1-W1, P2-K2-W1]
related: [monitoring-alerting-ontwerp, high-availability-beschikbaarheid-sla-rekenen, ontwerp-iam-joiner-mover-leaver-automatisering, ontwerp-cloud-landingzone-netwerk-hub-spoke]
status: general
errorcodes: []
source: Algemene IT-architectuurprincipes en cloud-referentiearchitecturen | https://learn.microsoft.com/en-us/azure/architecture/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een storing of beveiligingsincident moet je gebeurtenissen over firewalls, identity providers, webservers en databases exact op volgorde kunnen reconstrueren. Als systemen verschillende tijdzones, zomer- en wintertijd of weglopende klokken gebruiken, wordt foutanalyse onbetrouwbaar. Een degelijk ontwerp combineert een redundante NTP-tijdhiërarchie, consistente UTC-tijdstempels en centrale gecorreleerde logging.

## Tijdsynchronisatie en uniforme logstructuur

Alle infrastructuurcomponenten schrijven logregels standaard in UTC met ISO 8601-notatie (bijvoorbeeld `2026-10-25T01:15:30.412Z`). Alleen de weergavelaag voor de beheerder vertaalt zo nodig naar lokale tijd. Daarmee voorkom je dubbele of ontbrekende uren tijdens de overgang naar zomer- en wintertijd. Voor tijdsynchronisatie bouw je een interne NTP-hiërarchie op met minimaal drie onafhankelijke bovenliggende tijdbronnen, zodat een afwijkende bron (falseticker) automatisch herkend en genegeerd wordt.

| Ontwerplaag | Doel en rol | Protocol of standaard | Norm en redundantie |
| --- | --- | --- | --- |
| Tijdbronnen (NTP) | Consistente systeemklokken op alle hosts | NTPv4 / Chrony / NTS | Minimaal 3 bronnen; klokafwijking onder 50 ms |
| Logtransport | Betrouwbaar verzenden vanaf bron naar collector | Syslog over TLS (TCP 6514), HTTPS | Lokale buffer bij netwerkuitval; versleuteld |
| Logformaat | Eenduidige velden voor zoeken en correleren | JSON / CEF, tijd in UTC ISO 8601 | Verplichte velden: tijd, bron, gebruiker, `correlation_id` |
| Opslag en retentie | Beschikbaarheid voor analyse en compliance | SIEM / centrale logopslag (WORM) | Hot 30 tot 90 dagen, archief 1 jaar of volgens norm |

## Ontwerpsjabloon voor NTP-architectuur en logformaat

Leg zowel de tijdhiërarchie als het minimale logschema vast als harde ontwerpeis voor netwerkapparatuur, servers en applicaties.

```text safe
ONTWERPSJABLOON TIJDSYNCHRONISATIE EN CENTRALE LOGGING

1. Interne NTP-hiërarchie
   - Externe bronnen (Stratum 1/2) : Minimaal 4 onafhankelijke NTP/NTS-servers
   - Interne tijdservers           : 2 of 3 redundante interne NTP-servers (verschillende racks/zones)
   - Clients (servers, switches)   : Synchroniseren alleen met interne NTP-servers
   - Monitoringdrempel             : Waarschuwing bij klokdrift boven 50 ms; kritiek boven 250 ms

2. Verplichte logvelden (JSON / gestructureerd)
   - timestamp      : UTC ISO 8601 met milliseconden (YYYY-MM-DDTHH:MM:SS.sssZ)
   - host           : FQDN of uniek device-ID
   - service        : Applicatie- of systeemcomponent
   - severity       : INFO, WARN, ERROR, CRITICAL
   - actor          : Gebruikers-ID of service-account
   - src_ip         : Bron-IP-adres
   - correlation_id : Unieke keten-ID doorgegeven over alle lagen
   - outcome        : SUCCESS of FAILURE + reden

3. Integriteit en beveiliging
   - Alleen-toevoegen opslag (append-only / WORM) voor auditlogs
   - Scheiding van rechten: systeembeheerder kan eigen auditlogs niet wijzigen of wissen
```

## Voorbeeld

Een gebruiker meldt een onverwachte `500`-fout bij het inloggen. Dankzij uniforme UTC-tijdstempels en een doorgegeven `correlation_id` worden vier losse bronnen direct gekoppeld in één tijdlijn.

```text output
=== Gecorreleerde Incidenttijdlijn (correlation_id=req-9f3a2c) ===
2026-10-25T00:59:58.110Z | edge-fw-01    | ALLOW  | src=198.51.100.24 dst=10.100.8.10:443
2026-10-25T00:59:58.145Z | revproxy-02   | INFO   | POST /api/login -> upstream idp-01 (req-9f3a2c)
2026-10-25T00:59:58.290Z | idp-01        | INFO   | Auth SUCCESS actor=EMP-1042 token_issued (req-9f3a2c)
2026-10-25T00:59:58.812Z | app-srv-03    | ERROR  | DB timeout pool=auth_db latency_ms=500 (req-9f3a2c)

Klokdrift-controle op betrokken hosts:
  edge-fw-01  : +1,8 ms t.o.v. ntp-int-01 (OK)
  revproxy-02 : -0,6 ms t.o.v. ntp-int-01 (OK)
  idp-01      : +2,1 ms t.o.v. ntp-int-01 (OK)
  app-srv-03  : +1,2 ms t.o.v. ntp-int-02 (OK)

Conclusie:
  Authenticatie slaagde binnen 145 ms; oorzaak ligt aantoonbaar in database-timeout op app-srv-03.
```

## Veelvoorkomende fouten

- Lokale tijd (CET/CEST) wegschrijven in logbestanden, waardoor incidenten rond de zomertijdwissel onjuist op volgorde komen of uren lijken te overlappen.
- Slechts twee NTP-bronnen configureren; als één bron afwijkt, kan de client niet bepalen welke van de twee juist is.
- Syslog over onversleuteld UDP gebruiken voor kritieke auditlogs zonder lokale wachtrij, waardoor logregels stilzwijgend verdwijnen bij netwerkverstoringen.
- Geen keten- of `correlation_id` meesturen tussen proxy, applicatie en backend, waardoor drukke systemen nauwelijks per gebruikersverzoek te herleiden zijn.

## Controle achteraf

- Controleer op een steekproef van switches, firewalls, hypervisors en servers of de tijdbron naar de interne NTP-servers wijst en de afwijking onder 50 ms blijft.
- Verifieer in de centrale logopslag dat alle inkomende bronnen geldige UTC-tijdstempels met tijdzone-aanduiding (`Z`) en verplichte velden bevatten.
- Test een tijdelijke verbindingsonderbreking tussen een server en de logcollector om te controleren of gebufferde logs daarna alsnog worden afgeleverd.
- Controleer of de ingestelde retentietermijnen en schrijfrechten voldoen aan het interne beveiligings- en auditbeleid.
