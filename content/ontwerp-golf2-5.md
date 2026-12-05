---
id: ontwerp-kantoorautomatisering-nieuwe-vestiging
title: Kantoorautomatisering ontwerpen voor een nieuwe vestiging
category: ontwerp
subcategory: Infrastructuurontwerp
description: Stappenplan en architectuursjabloon voor het opzetten van netwerk, werkplekken, identity en connectiviteit in een nieuwe kantoorvestiging.
kind: template
platform: Windows 11 / Microsoft 365 / Platformonafhankelijk
difficulty: gemiddeld
tech: [Microsoft Entra ID, Intune, VLAN, Wi-Fi 6E, SD-WAN]
tags: [kantoorautomatisering, nieuwe vestiging, branch office, werkplekbeheer, netwerkontwerp, wifi, intune, autopilot, vpn, infrastructuur, ontwerp, uitrol]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [requirements-verzamelen, ip-adresplan-sjabloon, vlan-subnetplan-vlsm, netwerkontwerp-3-tier-collapsed-core]
status: practice
errorcodes: []
source: Microsoft Cloud Adoption Framework - Branch Office Networking | https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerpsjabloon wanneer een organisatie een nieuwe nevenvestiging of nieuw kantoorpand opent en een complete, gestandaardiseerde IT-omgeving nodig heeft. Het voorkomt ad-hoc keuzes bij bekabeling, internetverbindingen, netwerksegmentatie, printvoorzieningen en werkplekbeheer.

## Bouwstenen van het vestigingsontwerp

Een moderne vestiging werkt bij voorkeur cloud-first: werkplekken melden zich rechtstreeks aan bij Microsoft Entra ID en worden beheerd via Intune, zodat lokale servers alleen nodig zijn bij specifieke applicatie-eisen.

| Domein | Standaardkeuze MKB-vestiging | Aandachtspunt bij dimensionering |
| :--- | :--- | :--- |
| WAN-connectiviteit | Zakelijk glasvezel met 5G- of tweede lijn failover | Minimaal 5 Mbps per gelijktijdige Teams-gebruiker |
| Netwerksegmentatie | Gescheiden VLANs voor Mgmt, Werkplek, VoIP, IoT, Gast | DHCP en DNS op lokale firewall of centrale core |
| Draadloos netwerk | Wi-Fi 6/6E met 802.1X (RADIUS) voor intern | Dekkingsmeting per verdieping voor 1 AP per 15-25 gebruikers |
| Werkplekken | Windows 11 Pro/Enterprise via Windows Autopilot | Dockingstations met bekabeld 1 Gbps voor vaste plekken |
| Printen en randapparatuur | Follow-me printen via Universal Print of printserver | Multifunctionals in apart printersubnet met beperkte toegang |
| Fysieke ruimte | Patchkast met UPS, temperatuur- en toegangsbeveiliging | Minimaal 20 procent reserveruimte op patchpanelen en PoE-budget |

> [!VERIFIEER] Controleer vooraf of de gebruikte Microsoft 365-licenties (zoals Business Premium of E3) rechten bevatten voor Intune, Windows Autopilot, Conditional Access en Universal Print; functies en licentiebundels wijzigen regelmatig per abonnementsvorm.

## Ontwerpsjabloon nieuwe vestiging

Leg per nieuwe locatie onderstaande baseline vast voordat je hardware bestelt of de ISP-aanvraag indient.

```yaml safe
vestiging:
  naam: "Vestiging Utrecht (UTR-02)"
  medewerkers_nu: 35
  groeiprognose_3_jaar: 50
wan:
  primair: "Zakelijk glasvezel 1000/1000 Mbps (statisch IPv4 + /56 IPv6)"
  secundair: "5G zakelijk failover-modem op WAN2"
  site_to_site: "IPsec IKEv2 / SD-WAN naar hoofdkantoor (HQ-01)"
netwerk:
  adresruimte: "10.20.0.0/20"
  vlans:
    - { id: 10, naam: "MGMT", subnet: "10.20.10.0/24", gateway: "10.20.10.1" }
    - { id: 20, naam: "CORP-LAN", subnet: "10.20.20.0/23", gateway: "10.20.20.1" }
    - { id: 30, naam: "PRINTER-IOT", subnet: "10.20.30.0/24", gateway: "10.20.30.1" }
    - { id: 90, naam: "GUEST-WIFI", subnet: "10.20.90.0/24", internet_only: true }
werkplekken:
  provisioning: "Windows Autopilot (Entra Joined, geen lokale AD nodig)"
  beveiliging: "BitLocker verplicht, LAPS actief, Defender for Endpoint"
patchkast:
  ups_autonomie_minuten: 30
  poe_budget_watt: 740
```

Controleer na aansluiting vanaf een beheerwerkstation direct de naamresolutie, gateway en VPN-bereikbaarheid naar centrale diensten:

```powershell safe
$targets = @("10.20.10.1", "10.10.10.5", "login.microsoftonline.com")
foreach ($t in $targets) {
    $res = Test-NetConnection -ComputerName $t -Port 443 -WarningAction SilentlyContinue
    [PSCustomObject]@{ Target = $t; Ping = $res.PingSucceeded; Tcp443 = $res.TcpTestSucceeded }
}
```

## Voorbeeld

Uitvoer van een oplevercheck na het inrichten van vestiging UTR-02 (met gateway `10.20.10.1`, centrale server `SRV-01.contoso.local` op `10.10.10.5` en cloud-authenticatie):

```text output
Target                     Ping Tcp443
------                     ---- ------
10.20.10.1                 True   True
10.10.10.5                 True   True
login.microsoftonline.com  True   True

[CHECK] DHCP lease VLAN 20 : 10.20.20.42 /23 (DNS: 10.20.10.1)
[CHECK] WAN failover test  : WAN1 losgekoppeld -> actief op WAN2 binnen 12 sec
[CHECK] Autopilot enrollment: LAPTOP-UTR-014 geregistreerd in Entra ID (0 fouten)
```

## Veelvoorkomende fouten

- **Te laat aanvragen van glasvezel**: Een zakelijke glasvezelaansluiting heeft vaak 8 tot 16 weken levertijd; vraag deze direct bij huurcontract aan.
- **Geen PoE-budgetberekening**: Access points, VoIP-telefoons en camera's overbelasten goedkope switches als piekvermogen niet vooraf is opgeteld.
- **Gastennetwerk op hetzelfde VLAN als kantoor-LAN**: Zonder client-isolation en firewallregels kunnen gasten interne printers of servers bereiken.
- **Vergeten van lokale UPS op netwerkapparatuur**: Zonder noodstroom op firewall en core-switch valt zelfs bij een korte stroomdip direct alle VoIP- en cloudconnectiviteit weg.

## Controle achteraf

Voer een fysieke en functionele acceptatietest (FAT) uit voordat medewerkers intrekken: test minimaal het uitvallen van de primaire internetlijn (failover naar WAN2), het uitrollen van een testlaptop via Autopilot op Wi-Fi en bekabeld LAN, een printopdracht vanuit het werkplek-VLAN en de blokkade van intern verkeer vanaf het gasten-VLAN.
---
id: ontwerp-logging-siem-architectuur-klein-middelgroot
title: Logging- en SIEM-architectuur ontwerpen voor klein en middelgroot MKB
category: ontwerp
subcategory: Security en Monitoring
description: Ontwerpkeuzes, logbronnen, retentiebeleid en architectuursjabloon voor centrale logging en SIEM in kleine tot middelgrote organisaties.
kind: reference
platform: Linux / Windows Server 2022/2025 / Platformonafhankelijk
difficulty: gevorderd
tech: [Syslog, Wazuh, Microsoft Sentinel, Windows Event Forwarding, OpenSearch]
tags: [siem, logging, centrale logging, syslog, wazuh, sentinel, security monitoring, retentie, logbronnen, soc, incident detectie, audit]
wp: [B1-K1-W2, B1-K3-W1, P2-K1-W2]
related: [monitoring-alerting-ontwerp, technische-risicoanalyse, avg-gdpr-privacy-voor-it-beheer, capaciteitsplanning]
status: practice
errorcodes: []
source: NIST SP 800-92 Guide to Computer Security Log Management | https://csrc.nist.gov/publications/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerpdocument wanneer je centrale logverzameling en beveiligingsmonitoring (SIEM) moet inrichten voor een kleine tot middelgrote omgeving (circa 25 tot 500 endpoints). Het helpt bepalen welke logbronnen echt waarde bieden, hoe lang logs bewaard worden en hoe je opslag- en alertkosten beheersbaar houdt.

## Gelaagde architectuur en logbronnen

Een werkbare MKB-SIEM scheidt verzameling, opslag en alertering. Verzamel niet blindelings alle debug-logs, maar prioriteer bronnen waarmee je inbraak, misbruik van accounts en uitval herkent.

| Prioriteit | Logbron | Belangrijkste events | Geschat volume per bron |
| :--- | :--- | :--- | :--- |
| Hoog (P1) | Identity (AD / Entra ID) | Mislukte logins, nieuwe admins, MFA-wijzigingen (4625, 4728) | 50 tot 200 MB per dag per 100 gebruikers |
| Hoog (P1) | Firewall en VPN | Geblokkeerd verkeer, VPN-sessies, IPS-meldingen | 200 MB tot 2 GB per dag per gateway |
| Hoog (P1) | Endpoints (EDR / Sysmon) | Processtart, PowerShell-scripts, malware-detectie | 15 tot 40 MB per dag per werkstation |
| Middel (P2) | Servers (Windows / Linux) | Service-installaties, sudo-gebruik, SSH-aanmeldingen | 30 tot 100 MB per dag per server |
| Laag (P3) | Switches en Wi-Fi | Port security, RADIUS-fouten, configuratiewijzigingen | 10 tot 50 MB per dag per locatie |

> [!VERIFIEER] Controleer actuele datakosten (per GB ingestie) bij cloud-SIEMs zoals Microsoft Sentinel en de hardware-eisen van open-source oplossingen zoals Wazuh/OpenSearch voor jouw specifieke retentieduur en AVG-verplichtingen.

## Retentie- en doorstuurontwerp

Verdeel opslag in warme (direct doorzoekbare) en koude (gecomprimeerde archief) opslag om kosten laag te houden.

```text safe
[Endpoints & Servers] --(TLS 6514 / Agent)--> [Log Collector SRV-LOG-01]
[Firewall & Switches] --(Syslog TLS 6514)--->         |
[Entra ID / M365 API] --(HTTPS REST Poll)---->         v
                                              [SIEM Indexer & Rules]
                                              - Hot tier : 90 dagen (SSD)
                                              - Cold tier: 365 dagen (Object Storage, WORM)
                                              - Alerts   : Teams/Ticket alleen bij High/Critical
```

Voorbeeldconfiguratie op een Linux-server om beveiligingslogs versleuteld via `rsyslog` (TCP met TLS) door te sturen naar een centrale collector `10.20.10.25`:

```bash change admin
cat << 'EOF' | sudo tee /etc/rsyslog.d/50-siem-forward.conf
global(DefaultNetstreamDriver="gtls"
       DefaultNetstreamDriverCAFile="/etc/ssl/certs/contoso-ca.pem")

auth,authpriv.* action(
    type="omfwd"
    target="10.20.10.25"
    port="6514"
    protocol="tcp"
    StreamDriver="gtls"
    StreamDriverMode="1"
    StreamDriverAuthMode="x509/name"
    StreamDriverPermittedPeers="srv-log-01.contoso.local"
    queue.type="LinkedList"
    queue.filename="siem_fwd"
    queue.saveOnShutdown="on"
    action.resumeRetryCount="-1"
)
EOF
sudo rsyslogd -N1 && sudo systemctl restart rsyslog
```

## Voorbeeld

Verificatie van NTP-tijdsynchronisatie en dagelijkse ingestiestatistieken op de centrale logcollector `SRV-LOG-01.contoso.local` (`10.20.10.25`):

```text output
=== SIEM Health & Ingest Rapport (contoso.local) ===
Host            : SRV-LOG-01 (10.20.10.25)
NTP Drift       : +0.002s (stratum 2 - OK)
Actieve agents  : 142 / 145 (3 offline langer dan 24u)
Dagvolume 24u   : 4.82 GB (budget: 8.00 GB/dag)
Hot retentie    : 90 dagen (gebruikt: 438 GB / 1000 GB)
Cold archief    : 365 dagen (WORM bucket: s3-logs-contoso-eu)
Open P1 alerts  : 1 (Brute-force op VPN-GW-01 vanaf 198.51.100.44)
```

## Veelvoorkomende fouten

- **Geen gesynchroniseerde tijd (NTP)**: Als firewall, domeincontroller en servers in tijd afwijken, is het reconstrueren van een aanvalsketen vrijwel onmogelijk.
- **Alert fatigue door ongetunede standaardregels**: Honderden loze waarschuwingen per dag zorgen dat beheerders alerts negeren en echte incidenten missen.
- **Onversleuteld UDP-syslog (poort 514)**: UDP garandeert geen aflevering en verzendt gevoelige gebruikersnamen in platte tekst over het netwerk.
- **Geen bescherming tegen manipulatie**: Als beheerders of aanvallers logs op de SIEM-server zelf kunnen wissen, verliest de logging zijn bewijswaarde; gebruik daarom WORM-opslag of gescheiden beheeraccounts.

## Controle achteraf

Stuur een gecontroleerde testgebeurtenis vanaf een Linux-host met `logger -p authpriv.warning "SIEM-TEST-001 contoso.local"` en controleer binnen 60 seconden in het SIEM-dashboard of het event met de juiste hostnaam, tijdstempel en parsing aankomt.
---
id: ontwerp-database-keuzematrix-sql-nosql-cloud
title: Database-keuzematrix opstellen tussen SQL, NoSQL en clouddatabases
category: ontwerp
subcategory: Data en Applicatiearchitectuur
description: Beslismatrix voor het kiezen tussen relationele databases, NoSQL-opslag en beheerde clouddiensten op basis van datamodel, schaalbaarheid en beheerlast.
kind: reference
platform: Platformonafhankelijk / PostgreSQL / Azure / AWS
difficulty: gemiddeld
tech: [PostgreSQL, SQL Server, MongoDB, Redis, Azure SQL]
tags: [database, sql, nosql, cloud database, keuzematrix, postgresql, mongodb, acid, schaalbaarheid, rdbms, paas, data-architectuur]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [requirements-verzamelen, capaciteitsplanning, high-availability-beschikbaarheid-sla-rekenen, ontwerp-containerplatform-docker-vs-kubernetes-keuze]
status: general
errorcodes: []
source: PostgreSQL Documentation & Azure Data Architecture Guide | https://learn.microsoft.com/en-us/azure/architecture/data-guide/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze keuzematrix tijdens de ontwerpfase van een nieuwe applicatie of migratie om onderbouwd te kiezen tussen een relationele database (SQL), een niet-relationele database (NoSQL) en de juiste hostingvorm (on-premises, IaaS of PaaS).

## Vergelijking van databasetypen

De keuze draait niet om populariteit, maar om de structuur van de data, transactie-eisen (ACID) en de benodigde lees- en schrijfpatronen.

| Criterium | Relationeel (SQL: PostgreSQL, SQL Server) | Document / Key-Value (NoSQL: MongoDB, Redis) | Beheerde Cloud-DB (PaaS: Azure SQL, RDS) |
| :--- | :--- | :--- | :--- |
| Datastructuur | Vast schema met tabellen en relaties | Flexibel JSON-document of key-value paar | Zowel SQL als NoSQL beschikbaar als dienst |
| Transacties | Volledige ACID-garantie over meerdere tabellen | Vaak eventual consistency of beperkte transacties | Gelijk aan gekozen engine |
| Schaalbaarheid | Vooral verticaal (CPU/RAM), leesreplica's mogelijk | Ontworpen voor horizontaal schalen (sharding) | Eenvoudig op- en afschalen via portal of IaC |
| Beheerlast | Zelf patchen, back-uppen en HA inrichten | Zelf cluster, sharding en replicatie beheren | Provider beheert OS, patching, HA en back-ups |
| Beste inzet | ERP, boekhouding, voorraad, CRM, rapportages | Sessie-caching, productcatalogi, IoT-telemetrie | Teams zonder fulltime DBA met cloudstrategie |

> [!VERIFIEER] Controleer licentiemodellen per kern (zoals SQL Server Core-licenties of Software Assurance) en datasoevereiniteit (EU-regio's en verwerkersovereenkomsten) voordat je een database op een cloudplatform vastlegt.

## Gewogen beslissingsmatrix

Vul voor een project de wegingsfactoren in (1 tot 5) samen met de applicatie-eigenaar om een objectieve keuze te documenteren in het Technisch Ontwerp.

```yaml safe
project: "Klantportaal Contoso"
eisen:
  strikte_relaties_en_acid: true
  verwachte_groei_3_jaar_gb: 250
  piekbelasting_queries_per_sec: 450
  beschikbaar_beheerteam: "2 allround systeembeheerders (geen fulltime DBA)"
  avg_dataregio: "EU-West (Nederland/Ierland)"
opties_score_op_5:
  postgresql_paas_eu:
    geschiktheid_datamodel: 5
    beheergemak: 5
    kostenbeheersing: 4
    totaal: 14
  sql_server_onprem_iaas:
    geschiktheid_datamodel: 5
    beheergemak: 2
    kostenbeheersing: 2
    totaal: 9
  mongodb_nosql:
    geschiktheid_datamodel: 2
    beheergemak: 4
    kostenbeheersing: 4
    totaal: 10
gekozen_oplossing: "Managed PostgreSQL (PaaS, EU-West) met automatische point-in-time recovery"
```

Controleer bij een bestaande PostgreSQL-database eerst het huidige verbruik en de grootste tabellen om de juiste cloud-tier te kiezen:

```sql safe
SELECT
    datname AS database_naam,
    pg_size_pretty(pg_database_size(datname)) AS grootte
FROM pg_database
WHERE datistemplate = false
ORDER BY pg_database_size(datname) DESC;
```

## Voorbeeld

Uitvoer van de inventarisatie op `SRV-DB-01.contoso.local` (`10.20.10.15`) ter onderbouwing van de migratie naar een beheerde PaaS-database:

```text output
 database_naam | grootte
---------------+---------
 contoso_erp   | 84 GB
 portaal_prod  | 19 GB
 rapportage    | 6120 MB
 postgres      | 11 MB
(4 rows)

[BESLUIT] Engine      : PostgreSQL 16 (PaaS, regio West Europe)
[BESLUIT] Sizing      : 4 vCores, 16 GB RAM, 256 GB SSD (groeimarge 3x)
[BESLUIT] Beschikbaar : Zone-redundant HA + 35 dagen PITR back-up
```

## Veelvoorkomende fouten

- **NoSQL kiezen voor sterk relationele data**: Facturen, klanten en orderregels in een documentdatabase leiden tot dubbele data en complexe applicatielogica.
- **Alleen naar opslaggrootte kijken en IOPS vergeten**: Een database van 50 GB met zware schrijftransacties loopt vast op een te goedkope opslagtier met lage IOPS.
- **Vendor lock-in negeren**: Proprietairy cloud-extensies maken een latere overstap naar een andere cloud of on-premises kostbaar.
- **Back-up en hersteltest overslaan bij PaaS**: Ook bij een beheerde database blijft de organisatie zelf verantwoordelijk voor retentie-instellingen en het testen van herstel (restore).

## Controle achteraf

Laat de ingevulde keuzematrix inclusief maandelijkse kostenraming (TCO over 3 jaar), RPO/RTO-doelstellingen en AVG-regio aftekenen door zowel de applicatie-eigenaar als de security officer voordat de database-instantie wordt uitgerold.
---
id: ontwerp-containerplatform-docker-vs-kubernetes-keuze
title: Containerplatform kiezen tussen Docker Compose en Kubernetes
category: ontwerp
subcategory: Virtualisatie en Containers
description: Praktisch afwegingskader en ontwerprichtlijnen om te bepalen wanneer Docker Compose volstaat en wanneer Kubernetes nodig is.
kind: concept
platform: Linux / Platformonafhankelijk
difficulty: gevorderd
tech: [Docker, Docker Compose, Kubernetes, Helm, Containerd]
tags: [containers, docker, docker compose, kubernetes, k8s, orchestratie, microservices, containerplatform, schaalbaarheid, devops, architectuur, keuze]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [capaciteitsplanning, high-availability-beschikbaarheid-sla-rekenen, otap-straat-ontwikkel-test-acceptatie-productie, ontwerp-database-keuzematrix-sql-nosql-cloud]
status: practice
errorcodes: []
source: Kubernetes Production Environment Documentation | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit afwegingskader wanneer je applicaties wilt containeriseren en moet kiezen tussen een eenvoudige Docker-host met Docker Compose of een volledig georchestreerd Kubernetes-cluster. De juiste keuze voorkomt zowel over-engineering als schaalbaarheidsproblemen in productie.

## Docker Compose versus Kubernetes

Docker Compose is ideaal om meerdere samenhangende containers op een enkele host te draaien. Kubernetes (of een beheerde variant zoals AKS, EKS of k3s) biedt automatische herplanning over meerdere nodes, rolling updates zonder downtime en fijnmazige netwerkbeveiliging, maar vraagt aanzienlijk meer kennis en beheer.

| Criterium | Docker + Docker Compose | Kubernetes (zelfbeheerd of managed) |
| :--- | :--- | :--- |
| Aantal hosts | 1 server (single host) | 3 of meer nodes (cluster met failover) |
| Beschikbaarheid (HA) | Beperkt tot host; uitval host is downtime | Zelfherstellend; pods herstarten op andere node |
| Schaalbaarheid | Handmatig op een machine | Automatisch horizontaal schalen (HPA) |
| Leercurve en beheer | Laag; 1 YAML-bestand, snel inzetbaar | Hoog; RBAC, Ingress, CNI, updates, Helm |
| Geschikte workload | Interne tools, kleine webapps, OTAP-test | Kritische SaaS, microservices, zero-downtime eisen |
| Kosten en overhead | Minimaal (alleen 1 Linux VM) | Control plane + extra nodes + monitoringstack |

> [!VERIFIEER] Controleer de actuele ondersteuningstermijnen van Kubernetes-versies (doorgaans circa 1 jaar per minor release) en Docker-licentievoorwaarden (Docker Desktop vs. Docker Engine op Linux) voordat je de standaard vastlegt.

## Beslisregel en basisconfiguratie

Hanteer als vuistregel: kies **Docker Compose** bij minder dan 15 services en een toegestane hersteltijd boven 15 minuten; kies **Managed Kubernetes** zodra hoge beschikbaarheid over meerdere nodes, automatische schaling of meerdere ontwikkelteams vereist zijn.

Voorbeeld van een productiewaardig `compose.yaml` met resourcelimieten en healthcheck op een enkele Linux-host:

```yaml change
services:
  webapp:
    image: registry.contoso.local/portaal:2.4.1
    restart: unless-stopped
    ports:
      - "127.0.0.1:8080:8080"
    environment:
      - APP_ENV=production
    deploy:
      resources:
        limits:
          cpus: "1.0"
          memory: 512M
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8080/health"]
      interval: 30s
      timeout: 5s
      retries: 3
```

Controleer op de containerhost direct de actieve versies, draaiende containers en het resourcegebruik:

```bash safe
docker compose version
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Image}}"
docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}"
```

## Voorbeeld

Output op containerhost `SRV-APP-01.contoso.local` (`10.20.10.30`) bij een evaluatie van een interne applicatiestack:

```text output
Docker Compose version v2.29.2

NAMES                 STATUS                    IMAGE
contoso-webapp-1      Up 14 days (healthy)      registry.contoso.local/portaal:2.4.1
contoso-proxy-1       Up 14 days (healthy)      nginx:1.27-alpine

NAME                  CPU %     MEM USAGE / LIMIT
contoso-webapp-1      4.12%     184MiB / 512MiB
contoso-proxy-1       0.35%     22MiB / 128MiB

[ADVIES] Huidige belasting: laag, 2 containers, SLA 99.0% tijdens kantooruren.
[ADVIES] Keuze: Docker Compose behouden met nachtelijke VM-snapshot + reverse proxy.
```

## Veelvoorkomende fouten

- **Kubernetes inzetten voor een kleine statische omgeving**: Een klein IT-team besteedt dan meer tijd aan clusterupgrades dan aan de applicaties zelf.
- **Tag `latest` gebruiken in productie**: Een herstart trekt ongemerkt een nieuwe versie binnen met kans op brekende wijzigingen; pin altijd op een expliciete versietag.
- **Geen geheugenlimieten instellen**: Een enkele container met een memory leak kan de hele Linux-host via de OOM-killer onderuit halen.
- **Persistente data opslaan in de containerlaag**: Zonder named volumes of externe database gaan alle gegevens verloren bij het vernieuwen van een container.

## Controle achteraf

Verifieer dat de gekozen architectuur aansluit bij de SLA-eisen en de kennis van het beheerteam. Test voor Docker Compose een volledige herstart na heropbouw (`docker compose down && docker compose up -d`) en controleer dat persistente data behouden blijft en alle containers de status `healthy` bereiken.
---
id: ontwerp-back-up-bandbreedte-venster-berekenen
title: Back-upvenster en benodigde bandbreedte berekenen
category: ontwerp
subcategory: Continuiteit en Herstel
description: Formules, rekensjabloon en PowerShell-hulpscript om de duur van volledige en incrementele back-ups en de vereiste netwerkbandbreedte te dimensioneren.
kind: procedure
platform: Platformonafhankelijk / Windows Server 2022/2025 / Linux
difficulty: gemiddeld
tech: [Veeam, WAN-replicatie, Deduplicatie, PowerShell, SMB/iSCSI]
tags: [backup, bandbreedte, backupvenster, rpo, rto, change rate, deduplicatie, replicatie, capaciteitsplanning, throughput, herstel, continuiteit]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [backup-herstelprocedure, capaciteitsplanning, disaster-recovery-plan-bcp-sjabloon, high-availability-beschikbaarheid-sla-rekenen]
status: practice
errorcodes: []
source: Veeam Best Practices Guide - Backup Sizing & Bandwidth | https://bp.veeam.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze rekenprocedure bij het ontwerpen van een nieuwe back-upomgeving of off-site replicatie. Door vooraf het datavolume, de dagelijkse wijzigingsgraad (change rate) en de effectieve doorvoersnelheid door te rekenen, voorkom je dat nachtelijke back-ups uitlopen in kantoortijd.

## Kernvariabelen en rekenregels

Let bij netwerkberekeningen altijd op het verschil tussen bytes (GB/TB op schijf) en bits (Mbps op het netwerk): 1 byte is 8 bits, maar door protocol-overhead (TCP/IP, TLS, SMB) reken je in de praktijk veilig met een factor 10 bits per byte of 80 procent effectieve lijnbenutting.

| Variabele | Betekenis | Praktische richtwaarde MKB |
| :--- | :--- | :--- |
| Bronvolume (`V`) | Totale gebruikte data van VMs/servers | Gemeten gebruikte opslag, niet gealloceerde schijf |
| Change rate (`C`) | Percentage data dat per dag wijzigt | Bestandsserver 2-5 procent, database 5-15 procent |
| Reductieratio (`R`) | Compressie plus deduplicatie | Gemiddeld 2:1 (factor 0.5); versleuteld/media circa 1:1 |
| Back-upvenster (`T`) | Beschikbare uren buiten werktijd | Meestal 8 tot 10 uur (bijv. 21:00 tot 06:00) |
| Netwerk-overhead | Verlies door TCP/TLS en overig verkeer | Houd 20 procent veiligheidsmarge aan op de lijn |

Formules voor de benodigde bandbreedte in Mbps:

```text safe
Te verplaatsen data (GB)     = Bronvolume (GB) * ChangeRate * Reductiefactor
Effectieve data in Megabits  = Te verplaatsen data (GB) * 1024 * 8
Benodigde bandbreedte (Mbps) = (Effectieve data in Megabits / (Venster_uren * 3600)) / 0.80
```

> [!VERIFIEER] Werkelijke deduplicatie- en compressieratio's verschillen sterk per back-upsoftware (zoals Veeam, Rubrik of Commvault) en bestandstype; valideer de aangenomen reductiefactor altijd na de eerste twee weken op basis van echte job-rapporten.

## PowerShell-hulpscript voor dimensionering

Gebruik dit script om voor zowel de eerste volledige back-up als de dagelijkse incrementele run de vereiste doorvoersnelheid en verwachte looptijd te berekenen:

```powershell safe
$BronVolumeGB    = 8000   # 8 TB totaal in productie
$ChangeRate      = 0.05   # 5% dagelijkse wijziging
$ReductieFactor  = 0.50   # 2:1 compressie/deduplicatie
$VensterUren     = 8      # 22:00 tot 06:00
$BeschikbaarMbps = 200    # Beschikbare WAN-upload voor off-site kopie
$Efficientie     = 0.80   # 20% overhead-marge

$IncrDataGB      = $BronVolumeGB * $ChangeRate * $ReductieFactor
$FullDataGB      = $BronVolumeGB * $ReductieFactor
$BenodigdMbps    = [math]::Round((($IncrDataGB * 1024 * 8) / ($VensterUren * 3600)) / $Efficientie, 1)
$DuurIncrUren    = [math]::Round(($IncrDataGB * 1024 * 8) / ($BeschikbaarMbps * $Efficientie * 3600), 2)
$DuurFullUren    = [math]::Round(($FullDataGB * 1024 * 8) / ($BeschikbaarMbps * $Efficientie * 3600), 1)

[PSCustomObject]@{
    DagelijksTeVerzendenGB = $IncrDataGB
    BenodigdeMbpsVoor8Uur  = $BenodigdMbps
    DuurIncrementeelUren   = $DuurIncrUren
    DuurEersteFullUren     = $DuurFullUren
}
```

## Voorbeeld

Berekening voor productieservers `SRV-01` t/m `SRV-06` binnen `contoso.local` (8 TB bronvolume, 5 procent dagelijkse change rate, off-site kopie naar secundaire locatie via 200 Mbps lijn):

```text output
DagelijksTeVerzendenGB : 200
BenodigdeMbpsVoor8Uur  : 71.1
DuurIncrementeelUren   : 2.84
DuurEersteFullUren     : 56.9

[ANALYSE] Dagelijkse incrementele kopie (2.84 uur) past ruim binnen het 8-uurs venster.
[ANALYSE] Eerste volledige back-up (56.9 uur) duurt ruim 2 dagen -> plan seeding in het weekend of via fysieke schijf.
```

## Veelvoorkomende fouten

- **GB en Gb door elkaar halen**: Een 100 Mbps-lijn verplaatst geen 100 MB per seconde, maar maximaal circa 10 tot 12 MB per seconde.
- **Alleen de netwerklijn berekenen en schijf-IOPS vergeten**: Als de back-uprepository (bijv. een NAS met RAID-5 SATA-schijven) maximaal 120 MB/s wegschrijft, helpt een 10 Gbps-netwerk niets.
- **Hersteltijd (RTO) niet terugrekenen**: Een trage cloudlijn kan prima genoeg zijn voor een incrementele back-up van 200 GB, maar het terugzetten van 8 TB na ransomware duurt via 200 Mbps ruim 110 uur.
- **Geen throttling instellen overdag**: Zonder bandbreedtelimiet tijdens kantooruren drukt een uitlopende back-up direct VoIP, Teams en VPN-verkeer weg.

## Controle achteraf

Voer een proefmeting uit op de daadwerkelijke back-updoelopslag en netwerklijn (bijv. met een testjob van 100 GB of `iperf3`) en vergelijk de gemeten doorvoersnelheid in MB/s met het ontwerp voordat je de productieschema's definitief inplant.
