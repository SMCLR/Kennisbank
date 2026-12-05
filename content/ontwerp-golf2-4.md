---
id: ontwerp-ketenafhankelijkheden-derden-risico
title: Ketenafhankelijkheden en derdenrisico in kaart brengen
category: ontwerp
subcategory: Risico en governance
description: Inventariseer leveranciers, SaaS-diensten en ketenafhankelijkheden om risico's bij uitval of datalekken te beheersen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ISO 27001, NIS2, SaaS, SLA]
tags: [ketenafhankelijkheid, supply-chain, derdenrisico, third-party-risk, leveranciersbeheer, vendor-management, nis2, iso27001, verwerkersovereenkomst, sla, continuiteit, spof]
wp: [B1-K1-W1, P2-K1-W1]
related: [technische-risicoanalyse, avg-gdpr-privacy-voor-it-beheer, disaster-recovery-plan-bcp-sjabloon, high-availability-beschikbaarheid-sla-rekenen]
status: practice
errorcodes: []
source: NCSC Nederland - Handreiking Ketenbeveiliging | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze aanpak tijdens het ontwerpen of herzien van een IT-omgeving om externe leveranciers, clouddiensten, identity providers en netwerkleveranciers systematisch in kaart te brengen. Zo voorkom je dat een storing of incident bij een derde partij onverwacht je eigen bedrijfsvoering stillegt.

## Soorten ketenafhankelijkheden

Moderne IT-omgevingen leunen zelden op eigen hardware alleen. Maak onderscheid tussen directe leveranciers en subverwerkers die onder de motorkap een rol spelen.

| Categorie | Voorbeeld in de praktijk | Impact bij uitval of incident | Beheersmaatregel |
|---|---|---|---|
| Identiteit en toegang | Microsoft Entra ID, Okta | Gebruikers kunnen nergens inloggen | Break-glass lokaal beheeraccount en MFA-backup |
| Infrastructuur en connectiviteit | ISP, colocatie, DNS-hoster | Geen internet, VPN of bereikbare diensten | Dual-ISP met BGP of secundaire DNS-provider |
| SaaS en lijnapplicaties | ERP, HR-portaal, ticketsysteem | Primair bedrijfsproces stagneert | Exit-strategie, dagelijkse data-export en SLA |
| Software-supply-chain | Externe API's, package-repositories, MSP-beheertools | Malwareverspreiding of ongeautoriseerde toegang | SBOM, least privilege en gescheiden beheeraccount |

## Register en beoordelingssjabloon

Leg iedere kritische ketenpartner vast in een leveranciersregister met eigenaar, dataklassificatie, contractuele SLA en uitwijkplan.

```yaml safe
ketenregister:
  organisatie: contoso.local
  eigenaar: IT-Architectuur
  leveranciers:
    - naam: CloudMail BV
      dienst: E-mail en agenda (SaaS)
      kritikaliteit: hoog
      gekoppelde_systemen: [SRV-01, APP-02]
      data_classificatie: vertrouwelijk
      verwerkersovereenkomst: aanwezig
      sla_beschikbaarheid: "99.9%"
      subverwerkers: [Hyperscaler-EU-West]
      exit_plan: "Dagelijkse PST/IMAP-export naar eigen backup-vault"
    - naam: FiberNet NL
      dienst: Zakelijke internetlijn 1 Gbps
      kritikaliteit: hoog
      gekoppelde_systemen: [FW-01, VPN-01]
      data_classificatie: publiek
      verwerkersovereenkomst: niet-van-toepassing
      sla_beschikbaarheid: "99.8%"
      subverwerkers: [Wholesale-Carrier-A]
      exit_plan: "Automatische failover naar 5G/secundaire ISP op FW-01"
```

Controleer externe eindpunten periodiek met een read-only script om bereikbaarheid en certificaatvervaldata vroeg te signaleren.

```powershell safe
$endpoints = @(
    [PSCustomObject]@{ Dienst = "SaaS-ERP"; Host = "erp.leverancier.example"; Poort = 443 },
    [PSCustomObject]@{ Dienst = "IdP-SSO";  Host = "login.idp.example";       Poort = 443 }
)

foreach ($ep in $endpoints) {
    $res = Test-NetConnection -ComputerName $ep.Host -Port $ep.Poort -WarningAction SilentlyContinue
    [PSCustomObject]@{
        Dienst     = $ep.Dienst
        Host       = $ep.Host
        Bereikbaar = $res.TcpTestSucceeded
        RemoteIP   = $res.RemoteAddress
    }
}
```

> [!VERIFIEER] Controleer of jouw organisatie onder de NIS2-richtlijn (Cyberbeveiligingswet) of sectorspecifieke normen zoals NEN 7510 of DORA valt; de verplichte audit- en meldtermijnen voor ketenpartners verschillen per sector.

## Voorbeeld

Uitvoer van een ketencontrole tijdens een kwartaalreview voor `contoso.local` vanaf beheerserver `SRV-01` (`10.20.10.5`):

```text output
[2026-12-02 09:15:02] Ketenreview gestart vanaf SRV-01 (10.20.10.5)
Dienst       Host                      Bereikbaar  RemoteIP       SLA-status
------       ----                      ----------  --------       ----------
SaaS-ERP     erp.leverancier.example   True        198.51.100.24  OK (99.94% 30d)
IdP-SSO      login.idp.example         True        203.0.113.10   OK (99.99% 30d)
DNS-Extern   ns1.dns-partner.example   False       192.0.2.53     WAARSCHUWING: timeout

Samenvatting: 2 van 3 externe afhankelijkheden bereikbaar; escalatie naar leverancier DNS-Extern vereist.
```

## Veelvoorkomende fouten

- Alleen de directe leverancier noteren en vergeten dat meerdere leveranciers op dezelfde onderliggende cloudregio of DNS-hoster draaien (verborgen single point of failure).
- Een verwerkersovereenkomst en ISO 27001-certificaat eenmalig bij inkoop opvragen maar nooit jaarlijks herbeoordelen.
- Beheeraccounts van externe MSP's of leveranciers permanent actief laten zonder MFA of tijdgebonden goedkeuring.
- Geen technisch exit-plan testen, waardoor data bij contractbeëindiging vastzit in een gesloten exportformaat.

## Controle achteraf

Verifieer dat elk kritisch systeem in de CMDB een gekoppelde keteneigenaar en actuele reviewdatum heeft:

```powershell safe
Import-Csv "C:\Beheer\ketenregister.csv" |
    Where-Object { $_.Kritikaliteit -eq "hoog" -and ([datetime]$_.LaatsteReview -lt (Get-Date).AddMonths(-6)) } |
    Format-Table Naam, Dienst, Eigenaar, LaatsteReview -AutoSize
```

---
id: ontwerp-wachtwoordkluis-enterprise-secretbeheer
title: Wachtwoordkluis en enterprise secretbeheer ontwerpen
category: ontwerp
subcategory: Security en IAM
description: Ontwerp centraal beheer voor wachtwoorden, API-sleutels en certificaten met automatische rotatie en auditlogging.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [HashiCorp Vault, Azure Key Vault, Bitwarden, KeePassXC]
tags: [wachtwoordkluis, secretbeheer, secrets-management, hashicorp-vault, azure-key-vault, pam, credential-rotation, api-key, zero-trust, least-privilege, auditlog, security]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [ontwerp-api-gateway-integratiearchitectuur, ontwerp-ketenafhankelijkheden-derden-risico, technische-risicoanalyse, runbook-standaardprocedure-sop-sjabloon]
status: practice
errorcodes: []
source: OWASP Secrets Management Cheat Sheet | https://cheatsheetseries.owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerpprincipe om losse Excel-lijsten, hardcoded wachtwoorden in scripts en gedeelde beheeraccounts uit te bannen. Een goed ontworpen secret-architectuur scheidt menselijke wachtwoorden van machinegeheimen en maakt elk gebruik herleidbaar in een auditlog.

## Overzicht kluistypen en toepassingen

Niet elke geheime waarde hoort in hetzelfde systeem thuis. Kies de juiste kluis op basis van gebruikerstype (mens of applicatie) en gewenste mate van automatisering.

| Kluistype | Voorbeelden | Doelgroep | Sterke punten | Beperking |
|---|---|---|---|---|
| Team-wachtwoordkluis | Bitwarden Enterprise, 1Password Business | Beheerders en medewerkers | Gedeelde mappen, MFA, browser-integratie, auditlog | Niet ideaal voor geautomatiseerde API-rotatie op schaal |
| Lokale noodkluis | KeePassXC (offline kluisbestand) | Break-glass en netwerkbeheer | Werkt zonder internet of AD-beschikbaarheid | Geen centrale realtime auditlogging |
| Cloud Secret Vault | Azure Key Vault, AWS Secrets Manager | Cloud-apps en CI/CD-pipelines | Managed Identities, HSM-ondersteuning, native RBAC | Gebonden aan het ecosysteem van de cloudprovider |
| Enterprise Secret Engine | HashiCorp Vault, CyberArk PAM | Hybride infra, databases, DevOps | Dynamische kortlopende credentials, automatische rotatie | Vereist hoogbeschikbaar beheer en unseal-procedure |

## Architectuur en secret-rotatie

Hanteer drie ontwerpprincipes: werk met **least privilege** per map of pad, voorkom statische langlevende sleutels waar kortlopende tokens mogelijk zijn, en koppel elke opvraagactie aan centrale SIEM-logging.

Voorbeeld van een leesbeleid in HashiCorp Vault waarmee alleen applicatieserver `APP-01` de databasegegevens voor productie mag ophalen:

```hcl change
# Policy-bestand: app01-prod-ro.hcl
path "secret/data/contoso/prod/db-app01" {
  capabilities = ["read"]
}

path "secret/metadata/contoso/prod/db-app01" {
  capabilities = ["list"]
}
```

Schrijf het beleid weg en activeer auditlogging naar syslog zodat elke secret-opvraag aantoonbaar is:

```bash change admin
vault policy write app01-prod-ro /etc/vault.d/policies/app01-prod-ro.hcl
vault audit enable syslog tag="vault-contoso" facility="AUTH"
vault kv put secret/contoso/prod/db-app01 username="svc_app01" password="ROTATE_VIA_CI_PIPELINE"
```

> [!VERIFIEER] Controleer licentievoorwaarden en versie-afhankelijke commando's (zoals KV v1 versus KV v2 paden met `/data/` in HashiCorp Vault en RBAC versus Access Policies in Azure Key Vault) in de actuele documentatie van jouw leverancier.

## Voorbeeld

Verificatie van een beleid, kluisstatus en audit-inrichting op `VAULT-01.contoso.local` (`10.20.10.15`):

```text output
$ vault status -address=https://vault-01.contoso.local:8200
Key                     Value
---                     -----
Seal Type               shamir
Initialized             true
Sealed                  false
Total Shares            5
Threshold               3
Version                 1.17.2
Storage Type            raft
HA Enabled              true
HA Cluster              https://10.20.10.15:8201

$ vault audit list -address=https://vault-01.contoso.local:8200
Path       Type      Description
----       ----      -----------
syslog/    syslog    Centrale SIEM-auditlog voor contoso.local
```

## Veelvoorkomende fouten

- Een root-token of statische API-sleutel zonder vervaldatum opslaan in een Git-repository of CI/CD-omgevingsvariabele.
- Alle unseal-sleutels of de break-glass hoofdsleutel bij een enkele beheerder bewaren in plaats van te verdelen (Shamir threshold of fysieke kluis).
- Geen offline noodkluis inrichten voor firewall- en hypervisor-beheer wanneer de primaire IdP of clouddienst onbereikbaar is.
- Wachtwoorden wel opslaan in een kluis, maar nooit roteren nadat een beheerder uit dienst treedt of een script is gedeeld.

## Controle achteraf

Controleer vanuit een niet-root sessie dat de kluis ontgrendeld is, auditlogging actief is en het beleid uitsluitend het bedoelde pad toestaat:

```bash safe
vault token capabilities secret/data/contoso/prod/db-app01
vault token capabilities secret/data/contoso/prod/admin-root
```

---
id: ontwerp-disaster-recovery-uitwijklocatie-cold-warm-hot
title: Disaster recovery uitwijklocatie kiezen cold warm en hot site
category: ontwerp
subcategory: Continuiteit en DR
description: Vergelijk cold, warm en hot uitwijklocaties op basis van RTO, RPO, kosten en replicatiestrategie voor bedrijfskritische systemen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Disaster Recovery, Replicatie, VMware, Hyper-V]
tags: [disaster-recovery, uitwijklocatie, cold-site, warm-site, hot-site, rto, rpo, failover, replicatie, bcp, beschikbaarheid, uitwijk]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [disaster-recovery-plan-bcp-sjabloon, backup-herstelprocedure, high-availability-beschikbaarheid-sla-rekenen, capaciteitsplanning]
status: general
errorcodes: []
source: NIST SP 800-34 Contingency Planning Guide | https://csrc.nist.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit referentieoverzicht bij het ontwerpen van een Disaster Recovery-architectuur (DR) om samen met de opdrachtgever een realistische balans te kiezen tussen hersteltijd (RTO), maximaal dataverlies (RPO) en budget. Niet elke server heeft een dure hot site nodig.

## Vergelijking cold, warm en hot site

De keuze voor een uitwijklocatie hangt direct af van de uitkomst van de Business Impact Analysis (BIA). Deel systemen op in klassen (tiers) en koppel elke klasse aan het passende uitwijkmodel.

| Kenmerk | Cold site | Warm site | Hot site (active-passive / active-active) |
|---|---|---|---|
| Infrastructuur op uitwijklocatie | Alleen ruimte, stroom en netwerk; hardware vaak na ramp geleverd of koud op voorraad | Basishardware en netwerk staan klaar; VM's staan uit of draaien minimaal | Volledig ingerichte omgeving gelijkwaardig aan productie |
| Data-overdracht | Herstel vanaf off-site backups (tape, immutable object storage) | Periodieke asynchrone replicatie (bijv. elke 15 tot 60 minuten) | Continue synchrone of near-synchrone replicatie |
| Typische RTO | Dagen tot weken | Uren (bijv. 2 tot 8 uur) | Minuten tot vrijwel nul |
| Typische RPO | 24 uur of meer | 15 minuten tot enkele uren | Seconden tot nul |
| Kosten | Laag | Gemiddeld | Hoog (dubbele hardware, licenties en hoge bandbreedte) |
| Geschikt voor | Archief, testomgevingen, niet-kritische rapportage | Kantoorautomatisering, ERP, interne portals | Betaalverkeer, zorgsystemen, 24/7 productiebesturing |

## Tiering-matrix en replicatieconfiguratie

Leg per applicatietier vast welke uitwijklocatie, replicatiefrequentie en testfrequentie gelden:

```yaml safe
dr_ontwerp:
  primaire_locatie: DC-Utrecht (10.20.10.0/24)
  uitwijklocatie: DC-Eindhoven (10.30.10.0/24)
  tiers:
    - tier: Tier-1-Kritisch
      model: hot-site
      systemen: [DC-01, SQL-01, ERP-01]
      rto_doel: "15 minuten"
      rpo_doel: "5 minuten"
      replicatie: "Asynchroon 5 min + WAN-link 10 Gbps"
      failover_test: "Per kwartaal"
    - tier: Tier-2-Belangrijk
      model: warm-site
      systemen: [APP-02, FILE-01]
      rto_doel: "4 uur"
      rpo_doel: "1 uur"
      replicatie: "Hyper-V Replica / Veeam Replication elk uur"
      failover_test: "Halfjaarlijks"
    - tier: Tier-3-Ondersteunend
      model: cold-site
      systemen: [TEST-01, ARCHIVE-01]
      rto_doel: "72 uur"
      rpo_doel: "24 uur"
      replicatie: "Nachtelijke immutable backup naar S3-compatibele storage"
      failover_test: "Jaarlijks"
```

Controleer op een Windows Hyper-V-host periodiek de replicatiestatus van virtuele machines richting de uitwijklocatie:

```powershell safe
Get-VMReplication |
    Select-Object VMName, State, Health, PrimaryServer, ReplicaServer, LastReplicationTime |
    Format-Table -AutoSize
```

> [!VERIFIEER] Controleer de licentieregels van softwareleveranciers (zoals Microsoft SQL Server Software Assurance en VMware/Broadcom-bundels); een passieve warm of hot standby-server vereist soms aanvullende licenties zodra deze actief wordt aangesproken.

## Voorbeeld

Uitvoer van een replicatiecontrole tussen primaire host `SRV-01` (`10.20.10.5`) en uitwijkhost `DR-SRV-01` (`10.30.10.5`) in `contoso.local`:

```text output
VMName   State       Health   PrimaryServer          ReplicaServer             LastReplicationTime
------   -----       ------   -------------          -------------             -------------------
SQL-01   Replicating Normal   SRV-01.contoso.local   DR-SRV-01.contoso.local   02-12-2026 10:55:12
ERP-01   Replicating Normal   SRV-01.contoso.local   DR-SRV-01.contoso.local   02-12-2026 10:55:14
FILE-01  Replicating Warning  SRV-01.contoso.local   DR-SRV-01.contoso.local   02-12-2026 09:10:03
```

De melding `Warning` bij `FILE-01` wijst erop dat de replicatie achterloopt en het RPO-doel van 1 uur wordt overschreden.

## Veelvoorkomende fouten

- Replicatie aanzien voor backup: bij ransomware of een verwijderde tabel wordt de schade direct mee gerepliceerd naar de hot site; blijf daarom altijd immutable backups aanhouden.
- De uitwijklocatie te dicht bij het primaire datacenter plaatsen, waardoor dezelfde stroomstoring of overstroming beide locaties raakt.
- DNS-records (TTL), firewallregels en VPN-tunnels vergeten mee te nemen in het uitwijkontwerp, zodat herstelde servers onbereikbaar blijven voor eindgebruikers.
- Failover nooit volledig testen inclusief failback, waardoor netwerkconflicten of verlopen certificaten pas bij een echte calamiteit aan het licht komen.

## Controle achteraf

Controleer na het instellen van de replicatie de daadwerkelijke achterstand per VM en valideer een geisoleerde test-failover in een afgeschermd test-VLAN:

```powershell safe
Measure-VMReplication |
    Select-Object VMName, State, AvgReplicationLatency, SuccessfulReplicationCount, MissedReplicationCount |
    Format-Table -AutoSize
```

---
id: ontwerp-api-gateway-integratiearchitectuur
title: API-gateway en integratiearchitectuur ontwerpen
category: ontwerp
subcategory: Applicatie en integratie
description: Gebruik een API-gateway voor centrale authenticatie, rate limiting, routering en monitoring tussen clients en backend-services.
kind: concept
platform: Linux / Cloud
difficulty: gevorderd
tech: [NGINX, Kong, REST API, OAuth 2.0]
tags: [api-gateway, integratiearchitectuur, reverse-proxy, rate-limiting, oauth2, jwt, microservices, rest-api, tls-termination, kong, nginx, routing]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [ontwerp-wachtwoordkluis-enterprise-secretbeheer, monitoring-alerting-ontwerp, otap-straat-ontwikkel-test-acceptatie-productie, netwerkontwerp-3-tier-collapsed-core]
status: practice
errorcodes: []
source: OWASP API Security Top 10 | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik een API-gateway wanneer meerdere clients (webapps, mobiele apps, externe ketenpartners) communiceren met een of meer interne backend-services. In plaats van elke applicatie apart te voorzien van TLS, authenticatie en rate limiting, bundel je deze randfuncties op een centraal en beheersbaar toegangspunt.

## Kerntaken van een API-gateway

Een API-gateway werkt op laag 7 (HTTP/HTTPS) en vormt de gecontroleerde ingang tussen de DMZ of het internet en het interne applicatienetwerk.

| Functie | Omschrijving | Voordeel voor beheer en security |
|---|---|---|
| Routering en versiebeheer | Stuurt `/api/v1/orders` en `/api/v2/orders` naar de juiste backend-servers | Interne IP-adressen en poorten blijven afgeschermd |
| Authenticatie en autorisatie | Valideert OAuth 2.0 / JWT-tokens of mTLS-clientcertificaten aan de rand | Ongeldige aanvragen bereiken de backend nooit |
| Rate limiting en throttling | Beperkt het aantal verzoeken per client per minuut | Beschermt backends tegen overbelasting en misbruik |
| TLS-terminatie en headers | Handelt HTTPS en moderne ciphers centraal af en voegt security-headers toe | Eenvoudiger certificaatbeheer en uniforme encryptie |
| Centrale logging en metrics | Registreert responstijden, HTTP-statuscodes en correlatie-ID's | Snellere foutopsporing en inzicht per API-consument |

## Declaratieve gateway-configuratie

Beheer gateway-routes bij voorkeur declaratief als code (Infrastructure as Code), zodat wijzigingen via versiebeheer en de OTAP-straat worden uitgerold. Onderstaand voorbeeld gebruikt Kong in DB-less modus voor `api.contoso.local` richting backend `APP-01` (`10.20.10.25:8080`):

```yaml change
_format_version: "3.0"
services:
  - name: order-service
    url: http://10.20.10.25:8080
    connect_timeout: 5000
    read_timeout: 15000
    routes:
      - name: order-v1-route
        hosts:
          - api.contoso.local
        paths:
          - /api/v1/orders
        protocols:
          - https
        strip_path: false
    plugins:
      - name: jwt
      - name: rate-limiting
        config:
          minute: 60
          policy: local
          hide_client_headers: false
```

Valideer de configuratie en herlaad de gateway zonder verbindingen te verbreken:

```bash change admin
kong config parse /etc/kong/kong.yml
kong reload
```

> [!VERIFIEER] Exacte plugin-namen, `_format_version` en cluster-instellingen (zoals `policy: redis` in plaats van `local` bij meerdere gateway-nodes) verschillen tussen Kong, NGINX API Gateway, Traefik en Azure API Management.

## Voorbeeld

Test van de rate-limit op `https://api.contoso.local/api/v1/orders` nadat een client de limiet van 60 aanvragen per minuut overschrijdt:

```text output
$ curl -i -H "Authorization: Bearer eyJhbGciOiJSUzI1NiJ9.example" https://api.contoso.local/api/v1/orders
HTTP/2 429
date: Wed, 02 Dec 2026 10:12:44 GMT
content-type: application/json; charset=utf-8
x-ratelimit-limit-minute: 60
x-ratelimit-remaining-minute: 0
retry-after: 18
x-kong-proxy-latency: 2

{"message":"API rate limit exceeded"}
```

## Veelvoorkomende fouten

- De API-gateway als enkele node uitrollen zonder load balancer of actief-actief cluster, waardoor de gateway zelf een single point of failure wordt.
- Bedrijfslogica of complexe datatransformaties in de gateway bouwen in plaats van in de backend-applicatie, wat onderhoud en testen vertraagt.
- Verkeer tussen de gateway en interne backends onversleuteld of zonder netwerksegmentatie laten lopen terwijl gevoelige persoonsgegevens worden verwerkt.
- Te ruime timeouts instellen zonder circuit breaker, waardoor een trage backend alle worker-threads van de gateway blokkeert.

## Controle achteraf

Controleer de status van de gateway, actieve routes en foutpercentages via de lokale beheer-API of health-endpoint:

```bash safe
curl -s http://127.0.0.1:8001/status | grep -E "connections_active|database"
curl -s -o /dev/null -w "HTTP-status: %{http_code} | Tijd: %{time_total}s\n" https://api.contoso.local/api/v1/orders
```

---
id: ontwerp-duurzame-it-green-it-levensduur
title: Duurzame IT green IT en hardware-levensduur ontwerpen
category: ontwerp
subcategory: Duurzaamheid en lifecycle
description: Verlaag energieverbruik en e-waste door bewuste hardwarekeuze, virtualisatie, levensduurverlenging en meetbare PUE-doelen.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Green IT, PUE, Virtualisatie, Lifecycle Management]
tags: [duurzame-it, green-it, levensduur, lifecycle-management, pue, energieverbruik, e-waste, circulaire-it, virtualisatie, stroombeheer, co2-reductie, hardwarebeheer]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [capaciteitsplanning, requirements-verzamelen, migratieplan-opstellen, monitoring-alerting-ontwerp]
status: general
errorcodes: []
source: European Commission - Code of Conduct for Data Centres | https://joint-research-centre.ec.europa.eu/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze richtlijnen bij het ontwerpen en vervangen van IT-infrastructuur om stroomverbruik, koelingsverliezen en elektronisch afval (e-waste) aantoonbaar te verlagen. Duurzame IT-keuzes verlagen doorgaans niet alleen de CO2-voetafdruk, maar ook de totale eigendomskosten (TCO).

## Maatregelen voor duurzame IT-architectuur

Het grootste deel van de milieu-impact van werkplekken zit in de productie (embodied carbon), terwijl bij datacenters en servers het langdurige stroom- en koelingsverbruik zwaar meeweegt.

| Aandachtsgebied | Concrete ontwerpmaatregel | Meetbare indicator |
|---|---|---|
| Datacenter-efficientie | Koud- en warmegangscheiding, hogere inlaattemperatuur binnen ASHRAE-grenzen, vrije koeling | PUE (Power Usage Effectiveness), streefwaarde onder 1,4 |
| Serverconsolidatie | Fysieke servers met lage benutting virtualiseren en zombiemachines uitschakelen | Gemiddelde CPU-bezetting boven 40 procent, aantal VM's per host |
| Levensduurverlenging | Modulaire zakelijke laptops inkopen met vervangbare accu en uitbreidbaar RAM | Gebruiksduur werkplek van 3 naar 5 jaar verlengen |
| Stroombeheer | Energieprofielen afdwingen via GPO/Intune, PoE-poorten en test-VM's buiten kantooruren uitschakelen | Bespaarde kWh per maand buiten werktijd |
| Circulaire afvoer | Gecertificeerde ITAD-partner (WEEELABEX) voor datavernietiging en hergebruik | Percentage apparatuur dat een tweede leven krijgt |

## Energie- en PUE-berekening en energiebeheer

Bereken de energie-efficientie van een serverruimte met de PUE-formule en schat het jaarlijkse stroomverbruik van hardware vooraf in het ontwerp:

```text safe
PUE = Totaal energieverbruik faciliteit (kWh) / Energieverbruik IT-apparatuur (kWh)

Jaarverbruik server (kWh) = Gemiddeld vermogen (W) * 24 * 365 / 1000
Voorbeeld: 220 W * 8760 / 1000 = 1927,2 kWh per jaar (exclusief PUE-factor)
Met PUE 1,45: 1927,2 * 1,45 = 2794,4 kWh totaal facilitair verbruik per jaar
```

Inventariseer op Windows-servers en werkstations het actieve energieprofiel voordat je via beleid aanpassingen uitrolt:

```powershell safe
$plan = powercfg /getactivescheme
$cpu  = (Get-Counter '\Processor(_Total)\% Processor Time').CounterSamples.CookedValue
[PSCustomObject]@{
    Server          = $env:COMPUTERNAME
    EnergieProfiel  = $plan
    CpuBelastingPct = [math]::Round($cpu, 1)
}
```

> [!VERIFIEER] Controleer voor energie- en duurzaamheidsrapportages (zoals CSRD of de Nederlandse Informatieplicht Energiebesparing) welke actuele emissiefactoren per kWh en wettelijke rapportagegrenzen voor jouw organisatie gelden.

## Voorbeeld

Kwartaalrapportage van stroomverbruik en consolidatiepotentieel in serverruimte `contoso.local` gemeten via PDU-telemetrie:

```text output
Host     IP-adres     Rol              Gem. Vermogen  CPU-gem (30d)  Advies
----     --------     ---              -------------  -------------  ------
SRV-01   10.20.10.5   Hyper-V Host 1   310 W          58.4%          Behouden (goed benut)
SRV-02   10.20.10.6   Hyper-V Host 2   295 W          52.1%          Behouden (HA-partner)
SRV-03   10.20.10.7   Legacy Print     185 W           4.2%          Migreren naar VM op SRV-01
SRV-04   10.20.10.8   Testomgeving     190 W           6.5%          Uitschakelen buiten kantooruren

Gemeten ruimte-PUE: 1.52 (IT-last: 980 W | Totaal incl. koeling/UPS: 1490 W)
Verwachte besparing na uitfaseren SRV-03: 185 W * 8760 / 1000 * 1.52 = 2463 kWh/jaar
```

## Veelvoorkomende fouten

- Werkstations standaard na 3 jaar vervangen terwijl een RAM- of SSD-upgrade de levensduur veilig en kosteneffectief met 2 jaar kan verlengen.
- Servers op het energieprofiel `High Performance` laten staan zonder noodzaak, waardoor CPU's op maximale kloksnelheid blijven draaien bij lage belasting.
- De serverruimte overmatig koelen (bijvoorbeeld 18 graden Celsius) terwijl moderne serverhardware volgens de leverancier probleemloos werkt bij 22 tot 25 graden.
- Afgeschreven hardware laten verstoffen in een opslagruimte in plaats van gecertificeerd te wissen en tijdig aan te bieden voor hergebruik.

## Controle achteraf

Controleer na het toepassen van stroombeleid en consolidatie de actuele energieprofielen en controleer via de PDU of monitoring of de kWh-daling overeenkomt met de berekening:

```powershell safe
Get-CimInstance -Namespace root\cimv2\power -ClassName Win32_PowerPlan |
    Where-Object { $_.IsActive -eq $true } |
    Select-Object ElementName, IsActive
```
