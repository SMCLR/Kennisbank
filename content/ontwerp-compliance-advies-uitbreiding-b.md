---
id: ontwerp-emailarchitectuur-m365-relay-beveiliging
title: Ontwerp voor e-mailarchitectuur met Microsoft 365, SMTP-relay en domeinbeveiliging
category: ontwerp
subcategory: architectuur
description: Ontwerprichtlijnen voor een veilige e-mailarchitectuur in Microsoft 365 met SPF, DKIM, DMARC en gecontroleerde SMTP-relay voor interne systemen.
kind: concept
platform: Microsoft 365 / Exchange Online
difficulty: gemiddeld
tech: [Microsoft 365, Exchange Online, DNS, SMTP, TLS]
tags: [emailarchitectuur, m365, exchange-online, spf, dkim, dmarc, smtp-relay, mailflow, connector, spoofing, phishing, dns-beveiliging]
wp: [P2-K1-W1, B1-K1-W1]
related: [technische-risicoanalyse, avg-gdpr-privacy-voor-it-beheer, monitoring-alerting-ontwerp, wijzigingsbeheer-rfc-sjabloon]
status: practice
errorcodes: []
source: Microsoft Defender for Office 365 and Exchange Online Mail Flow Documentation | https://learn.microsoft.com/en-us/exchange/mail-flow-best-practices/mail-flow-best-practices | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een e-mailarchitectuur ontwerpen waarbij reguliere gebruikersmail via Exchange Online verloopt, interne servers en printers gecontroleerd berichten versturen via een beveiligde SMTP-relay, en domeinspoofing technisch wordt geblokkeerd met SPF, DKIM en DMARC. Gebruik dit ontwerp bij nieuwe Microsoft 365-implementaties, mailmigraties of security-audits.

## Architectuurkeuzes voor mailflow en authenticatie

Moderne omgevingen scheiden gebruikersverkeer strikt van applicatie- en apparaatmail (zoals scanners, ticketsystemen en monitoringservers). Door een interne relayhost of een Exchange Online-connector op basis van vaste publieke IP-adressen of een TLS-certificaat in te richten, voorkom je dat elk apparaat een eigen gelicentieerd account met wachtwoord nodig heeft.

| Onderdeel | Functie in het ontwerp | Aanbevolen instelling | Risico bij ontbreken |
| :--- | :--- | :--- | :--- |
| MX-record | Ontvangstpunt voor inkomende e-mail | Verwijst direct naar Exchange Online of een mailgateway | Onbereikbare mailboxen of mailrouteringloops |
| SPF (`TXT`) | Lijst met geautoriseerde verzendende IP-bronnen | Maximaal 10 DNS-lookups, eindigend op `-all` (hardfail) | Externe partijen versturen ongemerkt mail namens het domein |
| DKIM (`CNAME`) | Cryptografische handtekening op uitgaande headers | Twee 2048-bit selectors roteren per verzendend domein | Doorgestuurde berichten falen op integriteitscontrole |
| DMARC (`TXT`) | Beleid bij falende SPF- en DKIM-alignment | Fasering van `p=none` via `p=quarantine` naar `p=reject` | Geen rapportage en geen afdwinging bij phishingpogingen |
| SMTP-relay | Verzendmethode voor printers en interne servers | Centrale on-premises relay (`SRV-RELAY-01`) met TLS 1.2+ | Ongecontroleerde directe poort-25-verbindingen vanaf het LAN |

> [!VERIFIEER] Microsoft wijzigt periodiek limieten rondom High Volume Email (HVE), SMTP AUTH-uitfasering en connector-throttling in Exchange Online. Controleer voor livegang altijd de actuele verzendlimieten en licentievoorwaarden van de tenant.

### DNS-records en Exchange Online-connector

Onderstaand overzicht toont de benodigde publieke DNS-records voor een organisatie met Exchange Online en één vast publiek kantoor-IP (`198.51.100.24`) voor de interne SMTP-relay:

```text safe
; Inkomende mail naar Exchange Online
contoso.nl.                     3600 IN MX    0 contoso-nl.mail.protection.outlook.com.

; SPF met Exchange Online en vast WAN-IP van de eigen SMTP-relay (max 10 lookups)
contoso.nl.                     3600 IN TXT   "v=spf1 ip4:198.51.100.24 include:spf.protection.outlook.com -all"

; DKIM selectors richting Microsoft 365
selector1._domainkey.contoso.nl. 3600 IN CNAME selector1-contoso-nl._domainkey.contoso.onmicrosoft.com.
selector2._domainkey.contoso.nl. 3600 IN CNAME selector2-contoso-nl._domainkey.contoso.onmicrosoft.com.

; DMARC beleid op afwijzen met geaggregeerde rapportage naar een aparte mailbox
_dmarc.contoso.nl.              3600 IN TXT   "v=DMARC1; p=reject; sp=reject; pct=100; rua=mailto:dmarc-rua@contoso.nl; adkim=s; aspf=s"
```

Maak op de firewall uitsluitend uitgaand verkeer op TCP-poort 25 open vanaf de centrale relayserver (`10.20.10.25`) richting Exchange Online en blokkeer directe poort-25-sessies voor alle werkstations en overige VLAN's. Registreer de connector in Exchange Online PowerShell:

```powershell change admin
Connect-ExchangeOnline -UserPrincipalName admin@contoso.nl

New-InboundConnector -Name "OnPrem-Relay-SRV-RELAY-01" `
    -ConnectorType OnPremises `
    -SenderIPAddresses 198.51.100.24 `
    -RequireTls $true `
    -RestrictDomainsToIPAddresses $true
```

## Voorbeeld

Voor `contoso.nl` staat in het serversegment een interne Postfix-relay op `SRV-RELAY-01` (`10.20.10.25`). Printers in VLAN 30 (`10.20.30.0/24`) en monitoringserver `SRV-01` (`10.20.10.5`) leveren mail intern af op `SRV-RELAY-01`, die het verkeer met STARTTLS doorzet naar Microsoft 365 vanaf NAT-adres `198.51.100.24`. Na inrichting controleert de beheerder de DNS-publicatie en DKIM-status:

```text output
PS C:\> Resolve-DnsName -Name _dmarc.contoso.nl -Type TXT | Select-Object Name, Strings

Name              Strings
----              -------
_dmarc.contoso.nl {v=DMARC1; p=reject; sp=reject; pct=100; rua=mailto:dmarc-rua@contoso.nl; adkim=s; aspf=s}

PS C:\> Get-DkimSigningConfig -Identity contoso.nl | Format-List Domain, Enabled, Status, Selector1KeySize

Domain           : contoso.nl
Enabled          : True
Status           : Valid
Selector1KeySize : 2048
```

## Veelvoorkomende fouten

- **Direct `p=reject` activeren zonder inventarisatie:** legitieme externe nieuwsbriefsystemen of salarisapplicaties worden direct geweigerd als je niet eerst met `p=none` de `rua`-rapporten analyseert.
- **Meer dan 10 DNS-lookups in het SPF-record:** teveel geneste `include:`-verwijzingen veroorzaken een `PermError`, waardoor ontvangende mailservers SPF als gefaald beschouwen. Gebruik subdomeinen voor losse marketing- of ticketplatformen (zoals `mail.service.contoso.nl`).
- **Meerdere aparte `v=spf1` TXT-records publiceren:** een domein mag exact één SPF-record bezitten; meerdere records maken beide ongeldig.
- **Open interne relay zonder IP-allowlist:** als `SRV-RELAY-01` mail van elk intern subnet accepteert zonder afzenderfilter, kan malware op een besmet werkstation ongehinderd spam versturen via het vertrouwde bedrijfsdomein.

## Controle achteraf

Controleer de gepubliceerde records, de actieve connector en stuur een testbericht waarvan je de `Authentication-Results`-header uitleest bij een externe ontvanger:

```powershell safe
Resolve-DnsName -Name contoso.nl -Type TXT
Get-InboundConnector -Identity "OnPrem-Relay-SRV-RELAY-01" | Select-Object Enabled, RequireTls, SenderIPAddresses
```

Verifieer in de berichtheaders van de testmail dat zowel `spf=pass`, `dkim=pass` als `dmarc=pass` vermeld staan en dat de verbinding versleuteld via TLS is afgeleverd.
---
id: ontwerp-observability-metrics-logs-traces
title: Ontwerp voor observability met metrics, logs en traces
category: ontwerp
subcategory: monitoring
description: Architectuuropzet voor volledige observability door systeemmetrics, gecentraliseerde logstromen en distributed traces gecombineerd te verzamelen en bewaren.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [OpenTelemetry, Prometheus, Loki, Grafana, Syslog]
tags: [observability, metrics, logs, traces, opentelemetry, prometheus, grafana, loki, correlatie, retentie, alerting, telemetrie]
wp: [P2-K1-W1, P2-K2-W2, B1-K3-W2]
related: [monitoring-alerting-ontwerp, capaciteitsplanning, high-availability-beschikbaarheid-sla-rekenen, avg-gdpr-privacy-voor-it-beheer]
status: general
errorcodes: []
source: OpenTelemetry Documentation - Observability Primer and Collector Architecture | https://opentelemetry.io/docs/concepts/observability-primer/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een samenhangend observability-ontwerp opstellen waarmee beheer- en ontwikkelteams niet alleen zien *dat* een dienst faalt (monitoring), maar ook snel achterhalen *waarom* en *waar* in een keten van servers, databases en API's een vertraging of fout optreedt. Gebruik dit ontwerp bij microservices, hybride platformen of bedrijfskritische ketens waar traditionele ping- en CPU-checks tekortschieten.

## De drie pijlers en opslagkeuzes

Klassieke monitoring controleert vooraf bekende drempelwaarden. Observability combineert drie telemetriesignalen via gedeelde metadata (zoals `service.name`, `host.name`, `environment` en `trace_id`), zodat je vanuit een piek in een grafiek direct doorklikt naar de exacte foutregels en verzoekketen.

| Signaaltype | Wat het vastlegt | Opslagprofiel en retentie | Praktisch gebruiksdoel |
| :--- | :--- | :--- | :--- |
| Metrics | Numerieke tijdreeksen (CPU, latency-percentielen, foutpercentages) | Compact (Time-Series DB, 90-400 dagen) | Dashboards, trendanalyse en snelle SLO-alerting |
| Logs | Gestructureerde tekstgebeurtenissen (JSON, Windows EventLog, Syslog) | Hoog volume (geïndexeerd op labels, 14-90 dagen) | Forensisch onderzoek, audittrail en exacte foutmeldingen |
| Traces | Pad en tijdsduur van één gebruikersverzoek door meerdere componenten | Hoog volume, vaak met sampling (7-14 dagen) | Knelpunten vinden tussen reverse proxy, API en database |

> [!VERIFIEER] Opslagkosten en geheugengebruik bij metrics- en logbackends schalen sterk mee met label-kardinaliteit en ingestievolume (GB per dag). Controleer bij commerciële SaaS-backends of enterprise-edities altijd de licentiemetriek per geïndexeerde gigabyte of actieve tijdreeks.

### Centrale collectorpijplijn met OpenTelemetry

In plaats van op elke server losse agents per leverancier te installeren, verzamelt een OpenTelemetry Collector (lokaal op de host of als centrale gateway in het beheer-VLAN) alle signalen. In de collector pas je direct dataminimalisatie (AVG), batching en tail-sampling toe voordat data naar de opslagbackends gaat:

```yaml change
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
  hostmetrics:
    collection_interval: 30s
    scrapers:
      cpu: {}
      memory: {}
      filesystem: {}

processors:
  memory_limiter:
    check_interval: 5s
    limit_mib: 512
  attributes/redact:
    actions:
      - key: http.request.header.authorization
        action: delete
  batch:
    timeout: 5s
    send_batch_size: 1024

exporters:
  prometheusremotewrite:
    endpoint: http://10.20.10.40:9090/api/v1/write
  otlphttp/logs:
    endpoint: http://10.20.10.41:3100/otlp
  otlp/traces:
    endpoint: 10.20.10.42:4317
    tls:
      insecure: false

service:
  pipelines:
    metrics:
      receivers: [otlp, hostmetrics]
      processors: [memory_limiter, batch]
      exporters: [prometheusremotewrite]
    logs:
      receivers: [otlp]
      processors: [memory_limiter, attributes/redact, batch]
      exporters: [otlphttp/logs]
    traces:
      receivers: [otlp]
      processors: [memory_limiter, attributes/redact, batch]
      exporters: [otlp/traces]
```

## Voorbeeld

Op applicatieserver `SRV-01.contoso.local` (`10.20.10.5`) loopt de responstijd van het klantportaal op boven de afgesproken grens van 500 ms. Omdat de applicatielogs het veld `trace_id` meesturen, kan de beheerder op het centrale observability-platform (`SRV-OBS-01`, `10.20.10.40`) direct correleren tussen de metric-piek, de logregel en de bijbehorende database-span:

```text output
[METRIC ALERT] http_server_duration_p95{service="klantportaal", host="SRV-01.contoso.local"} = 1840 ms (drempel: 500 ms)

[LOG STREAM]   2026-12-01T14:22:11Z level=WARN host=SRV-01.contoso.local service=klantportaal
               trace_id=4bf92f3577b34da6a3ce929d0e0e4736 msg="Pool connection wait exceeded 1000ms"

[TRACE SPANS]  trace_id=4bf92f3577b34da6a3ce929d0e0e4736 (totaal: 1862 ms)
               ├─ ingress-proxy GET /api/orders        [1862 ms] (10.20.10.4)
               ├─ klantportaal OrderController         [1854 ms] (SRV-01 / 10.20.10.5)
               │  ├─ db.pool.acquire                   [1410 ms] <-- wachtrij op connectiepool
               │  └─ postgresql SELECT orders          [ 438 ms] (SRV-DB-01 / 10.20.20.10)
```

Hieruit blijkt direct dat niet het netwerk of de webserver traag is, maar dat de database-connectiepool op `SRV-01` volloopt door trage queries op `SRV-DB-01`.

## Veelvoorkomende fouten

- **Hoge kardinaliteit in metric-labels:** waarden zoals `user_id`, `ip_address` of `order_id` opnemen als Prometheus-label creëert miljoenen unieke tijdreeksen en laat de TSDB vastlopen. Zulke unieke waarden horen thuis in logs en trace-attributen.
- **Ongestructureerde platte tekst loggen zonder context:** logregels zonder gestandaardiseerde JSON-sleutels (`timestamp`, `level`, `service`, `trace_id`) zijn bij grote volumes nauwelijks geautomatiseerd te doorzoeken.
- **Gevoelige persoonsgegevens of wachtwoorden meesturen:** zonder filterprocessor (`attributes/redact`) belanden sessietokens, BSN-nummers of e-mailadressen onbedoeld in centrale logopslag met brede leestoegang.
- **Observability-opslag op hetzelfde cluster plaatsen als productie:** wanneer het primaire VMware-cluster of netwerksegment uitvalt, is ook het diagnoseplatform onbereikbaar op het moment dat je het nodig hebt.

## Controle achteraf

Valideer de syntaxis van de collectorconfiguratie vooraf en controleer na het starten of de pijplijn daadwerkelijk metrics accepteert zonder gedropte batches:

```bash safe
otelcol-contrib validate --config=/etc/otelcol-contrib/config.yaml
curl -s http://127.0.0.1:8888/metrics | grep -E "otelcol_exporter_sent|otelcol_exporter_send_failed"
```

Controleer vervolgens in Grafana of van testserver `SRV-01` zowel hostmetrics, een gestructureerde logregel als een doorklikbare `trace_id` zichtbaar zijn en of de retentiepolicy de ingestelde schijfruimte niet overschrijdt.
---
id: adviesrapport-technisch-keuzedocument-schrijven
title: Technisch adviesrapport en keuzedocument opstellen
category: ontwerp
subcategory: advies
description: Praktijksjabloon en beoordelingsmethode voor het schrijven van een onderbouwd technisch IT-adviesrapport met gewogen keuzematrix en TCO-vergelijking.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Markdown, IT-architectuur, TCO-analyse, Risicobeheer]
tags: [adviesrapport, keuzedocument, architectuurbeslissing, adr, weging, multicriteria-analyse, tco, businesscase, management-samenvatting, ontwerpkeuze]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [requirements-verzamelen, technische-risicoanalyse, capaciteitsplanning, migratieplan-opstellen]
status: practice
errorcodes: []
source: ISO/IEC/IEEE 42010 Systems and software engineering - Architecture description | https://www.iso.org/standard/74393.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een helder, toetsbaar technisch adviesrapport of keuzedocument opstellen waarmee management en technisch beheer een gefundeerd besluit kunnen nemen tussen meerdere oplossingsrichtingen. Gebruik deze structuur bij vervangingstrajecten, cloudoffertes, pakketselecties of architectuurwijzigingen waarbij kosten, beveiliging, beheerlast en schaalbaarheid tegen elkaar afgewogen moeten worden.

## Opbouw en weging van alternatieven

Een sterk technisch advies scheidt feitelijke eisen (knock-outcriteria waaraan elke optie *moet* voldoen) van wensen (wegingsfactoren waarop opties onderling scoren). Neem altijd minimaal drie realistische scenario's op, waaronder het nulscenario (niets wijzigen of bestaand platform verlengen), zodat de noodzaak en risico's van niet-investeren zichtbaar zijn.

| Hoofdstuk | Doelgroep | Kerninhoud |
| :--- | :--- | :--- |
| 1. Managementsamenvatting | Directie / budgethouder | Aanleiding, voorkeursadvies, totale kosten (TCO 3-5 jaar) en gevraagd besluit op max. een halve pagina |
| 2. Huidige situatie en kaders | Architect / projectleider | Knelpunten, harde eisen (MoSCoW Must-haves), compliance-eisen en randvoorwaarden |
| 3. Oplossingsvarianten | Technisch team | Beknopte beschrijving van optie A (nulscenario), optie B en optie C zonder vooringenomenheid |
| 4. Afwegingsmatrix en TCO | Beslissers en beheer | Gewogen scoretabel op techniek, security, beheerlast en eenmalige (CAPEX) plus terugkerende kosten (OPEX) |
| 5. Risico's en vervolgstappen | Project en beheer | Restrisico's van de voorkeurskeuze, globale doorlooptijd en benodigde vervolgactie (zoals PoC of RFC) |

> [!VERIFIEER] Controleer bij elke financiële vergelijking of leveranciersprijzen voor licenties, supportcontracten, back-upopslag en dataverkeer (egress) op dezelfde looptijd (bijvoorbeeld 36 of 60 maanden) zijn berekend voordat het rapport ter goedkeuring wordt ingediend.

### Herbruikbaar sjabloon voor een technisch keuzedocument

Gebruik onderstaand Markdown-sjabloon als vaste basis voor projectdossiers en Architecture Decision Records (ADR):

```markdown safe
# Technisch Adviesrapport: [Onderwerp]

- **Opsteller:** [Naam en rol]
- **Datum en versie:** 2026-12-01 (v1.0)
- **Besluitvormer:** [Naam opdrachtgever / IT-manager]
- **Status:** Concept / Ter besluitvorming / Goedgekeurd

## 1. Managementsamenvatting en gevraagd besluit
Korte beschrijving van het probleem, het geadviseerde scenario, de totale kosten over 3 jaar en de gewenste beslisdatum.

## 2. Aanleiding en harde randvoorwaarden (Knock-out)
- Beschikbaarheidseis (bijv. minimaal 99,9% tijdens kantooruren)
- Dataverblijfplaats binnen de EER (AVG-eis)
- Koppeling met bestaande identiteitsprovider (Entra ID / SAML / OIDC)

## 3. Onderzochte varianten
- **Variant A (Nulscenario):** Huidige omgeving handhaven met verlengde garantiesupport.
- **Variant B:** Vervanging door nieuwe on-premises clusterhardware.
- **Variant C:** Migratie naar een beheerde clouddienst (PaaS/SaaS).

## 4. Gewogen keuzematrix (schaal 1 t/m 5)
| Criterium | Weging | Variant A | Variant B | Variant C |
| :--- | :--- | :--- | :--- | :--- |
| Beveiliging en compliance | 30% | [Score] | [Score] | [Score] |
| Beheerlast en kennisniveau team | 25% | [Score] | [Score] | [Score] |
| Schaalbaarheid en prestaties | 20% | [Score] | [Score] | [Score] |
| Totale kosten (TCO 3 jaar) | 25% | [Score] | [Score] | [Score] |

## 5. Advies, risico's en implementatiepad
Eindconclusie, belangrijkste technische risico's met mitigerende maatregelen en voorstel voor een Proof of Concept (PoC).
```

## Voorbeeld

Bij `Contoso B.V.` loopt de support op bestandsserver `SRV-01.contoso.local` (`10.20.10.5`, Windows Server 2016) over vier maanden af. De systeembeheerder vergelijkt drie varianten voor 8 TB aan afdelingsschijven over een looptijd van 36 maanden en rekent de gewogen eindscore door:

```text output
KEUZEMATRIX OPSLAGVERVANGING CONTOSO B.V. (LOOPTIJD 36 MAANDEN)

Variant A: Huidige SRV-01 aanhouden met extended support   | TCO 3 jr: EUR 19.500 | Knock-out: NEE (geen OS-vernieuwing)
Variant B: Nieuwe HA-fileservers (SRV-FS-01 / SRV-FS-02)   | TCO 3 jr: EUR 28.400 | Knock-out: JA
Variant C: Hybride SharePoint Online + Azure Files         | TCO 3 jr: EUR 24.900 | Knock-out: JA

Weging en scores (1 = slecht, 5 = uitstekend):
- Beveiliging & versieherstel (30%): Variant B = 4 (1.20) | Variant C = 5 (1.50)
- Beheerlast lokaal IT-team   (25%): Variant B = 3 (0.75) | Variant C = 4 (1.00)
- LAN-prestaties CAD-bestanden(20%): Variant B = 5 (1.00) | Variant C = 2 (0.40)
- Totale kosten (TCO 3 jaar)  (25%): Variant B = 3 (0.75) | Variant C = 4 (1.00)
---------------------------------------------------------------------------------
Eindscore Variant B: 3.70 / 5.00
Eindscore Variant C: 3.90 / 5.00 (let op: vereist lokale caching voor CAD-afdeling)

ADVIES: Kies Variant C voor reguliere kantoordata en plaats een lokale Azure File Sync cache op SRV-CACHE-01 (10.20.10.18).
```

## Veelvoorkomende fouten

- **Naar een vooraf gekozen oplossing toeschrijven:** wegingsfactoren zo manipuleren dat het favoriete product wint zonder reële nadelen te benoemen ondermijnt de geloofwaardigheid bij technische review.
- **Alleen aanschafprijs vergelijken in plaats van TCO:** licentiegroei, back-upopslag, stroomverbruik, migratie-uren en benodigde cursussen voor het beheerteam vergeten geeft een vertekend kostenbeeld.
- **Knock-outcriteria mengen met wegingspunten:** als een oplossing niet voldoet aan een wettelijke beveiligingseis, mag deze niet alsnog winnen doordat hij hoog scoort op lage prijs.
- **Jargon in de managementsamenvatting zonder besluitvraag:** een directielid wil direct weten welk risico wordt opgelost, wat het kost en welk akkoord vandaag nodig is.

## Controle achteraf

Loop vóór indiening deze kwaliteitscontrole na met een collega-beheerder (peer-review):

1. Zijn alle gewichten opgeteld exact 100% en zijn de rekensommen in de tabel nagerekend?
2. Is voor elke harde eis herleidbaar uit welk brondocument of gesprek deze afkomstig is?
3. Bevat de managementsamenvatting een eenduidig voorstel inclusief eenmalige kosten, jaarlijkse kosten en doorlooptijd?
4. Zijn de afhankelijkheden voor vervolgstappen (zoals benodigde firewallwijzigingen, migratievenster en back-upaanpassing) benoemd?
---
id: overdracht-project-naar-beheer-service-transition
title: Overdracht van project naar beheer met Service Transition en acceptatiechecklist
category: ontwerp
subcategory: beheeroverdracht
description: Gestructureerde procedure en acceptatiechecklist om een nieuw IT-systeem veilig en volledig over te dragen van een projectteam naar de staande beheerorganisatie.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ITIL 4, CMDB, Monitoring, Runbooks, Backup]
tags: [service-transition, beheeroverdracht, acceptatiecriteria, pid, cmdb, nazorg, early-life-support, runbook, itil, projectafsluiting, productie-acceptatie]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1, P2-K1-W3]
related: [migratieplan-opstellen, wijzigingsbeheer-rfc-sjabloon, runbook-standaardprocedure-sop-sjabloon, backup-herstelprocedure]
status: practice
errorcodes: []
source: ITIL 4 Service Transition and Deployment Management Practices | https://www.axelos.com/certifications/itil-service-management/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat een nieuw opgeleverde server, applicatie of netwerkomgeving "over de schutting" bij de servicedesk en het systeembeheerteam wordt gegooid zonder documentatie, monitoring of hersteltest. Gebruik deze procedure vóór livegang van een project of grote wijziging om formeel vast te stellen of de staande beheerorganisatie de dienst veilig in productie kan nemen (Production Readiness Review).

## Fasen en acceptatiecriteria bij beheeroverdracht

Een gecontroleerde Service Transition start niet pas op de dag van livegang, maar al tijdens de ontwerpfase door beheereisen mee te geven. De overdracht verloopt via vier vaste mijlpalen, inclusief een afgebakende nazorgperiode (Early Life Support of Hypercare) waarin het projectteam nog tweedelijns/derdelijns escalatie opvangt.

| Fase | Moment | Verantwoordelijke | Oplevering |
| :--- | :--- | :--- | :--- |
| 1. Beheereisen vastleggen | Ontwerpfase | Technisch beheer + Architect | Eisen voor back-up, patching, logging, rechten en SLA |
| 2. Operationele gereedheidstest | Acceptatiefase (OAT) | Projectteam + Systeembeheer | Geslaagde restore-test, failover-test en monitoring-alerts |
| 3. Kennisoverdracht & CMDB | Vóór Go-Live | Projectleider + Servicedesk | Bijgewerkte CMDB, werkinstructies (SOP's) en kennissessie |
| 4. Early Life Support & decharge | 2 tot 4 weken na Go-Live | Projectteam naar Beheer | Nul openstaande P1/P2-fouten en ondertekend acceptatieformulier |

> [!VERIFIEER] Stem altijd met de eigen change- en servicemanagementafdeling af welke specifieke CMDB-velden, SLA-categorieën en goedkeuringsrollen binnen het ITSM-pakket (zoals TOPdesk, ServiceNow of Jira Service Management) verplicht zijn voor formele Go-Live.

### Checklist voor Production Readiness (Inbeheername)

Gebruik onderstaande acceptatielijst tijdens het overdrachtsoverleg. Wanneer op een blokkerend punt `NEE` wordt gescoord, gaat het systeem niet naar regulier beheer zonder schriftelijke risico-acceptatie van de IT-manager:

```yaml safe
service_transition_intake:
  dienst: "Klantportaal v3"
  omgeving: "Productie (contoso.local)"
  peildatum: "2026-12-01"
  blokkerende_eisen:
    cmdb_geregistreerd: true          # Hostnames, IP's, VLAN, eigenaar en afhankelijkheden vastgelegd
    monitoring_actief: true           # Beschikbaarheid, certificaatverloop en schijfruimte gekoppeld aan alerting
    backup_en_restore_getest: true    # Volledige restore uitgevoerd en hersteltijd (RTO) gemeten
    toegangsbeheer_ingericht: true    # Geen gedeelde admin-accounts; RBAC en MFA actief; wachtwoorden in kluis
    patchbeleid_gekoppeld: true       # Opgenomen in vaste onderhoudsgroep en onderhoudsvenster bekend
    runbooks_aanwezig: true           # Start/stop-procedure, loglocaties en escalatiematrix voor servicedesk klaar
  nazorg_afspraak:
    early_life_support_dagen: 14
    escalatiecontact_project: "projectteam-portaal@contoso.local"
```

## Voorbeeld

Het projectteam van `Contoso B.V.` wil applicatieserver `SRV-01.contoso.local` (`10.20.10.5`) en databaseserver `SRV-DB-01.contoso.local` (`10.20.20.10`) overdragen aan regulier IT-beheer. Tijdens de technische acceptatiecontrole voert de beheerder een verificatiescript en handmatige dossiercontrole uit:

```text output
=== INBEHEERNAME CONTROLE: KLANTPORTAAL (2026-12-01) ===
[OK]   CMDB-registratie     : CI-10482 (SRV-01 / 10.20.10.5) en CI-10483 (SRV-DB-01 / 10.20.20.10) aanwezig
[OK]   Back-upbeleid        : Dagelijkse image-backup actief; test-restore op 2026-11-28 geslaagd binnen 38 min (RTO < 2u)
[OK]   Monitoring & Alerts  : HTTPS-eindpunt, PostgreSQL-service en schijfdrempel (85%) actief op SRV-MON-01
[FOUT] Geprivilegieerde acc.: Lokaal installatie-account 'svc_deploy_temp' zit nog in lokale groep Administrators op SRV-01
[OK]   Documentatie & SOP   : Runbook 'Herstarten Klantportaal' en foutcodewijzer gepubliceerd voor Servicedesk

STATUS OVERDRACHT: VOORWAARDELIJK GEWEIGERD
Actie vereist vóór Go-Live: Verwijder 'svc_deploy_temp' uit Administrators en verifieer werking onder managed service account.
```

Na het opschonen van het tijdelijke installatie-account tekent het hoofd IT-beheer voor start van de 14-daagse Early Life Support-periode.

## Veelvoorkomende fouten

- **Back-up geconfigureerd maar nooit teruggezet:** pas bij een echte calamiteit blijkt dat databases tijdens een live snapshot inconsistent waren of dat de benodigde encryptiesleutel nog op de laptop van een externe consultant staat.
- **Tijdelijke projectrechten en firewallregels laten staan:** brede `ANY`-testregels of gedeelde installatie-accounts niet opruimen vóór overdracht vergroot direct het aanvalsoppervlak in productie.
- **Servicedesk pas op maandagochtend informeren:** eindgebruikers bellen met vragen over een nieuwe applicatie terwijl eerstelijns medewerkers nog geen bekende foutmeldingen, rechtenmatrix of escalatiepad hebben.
- **Projectbudget sluiten direct op de dag van livegang:** zonder afgesproken Early Life Support-uren is de externe leverancier of projectontwikkelaar al op een volgend project gezet zodra in week één kinderziektes optreden.

## Controle achteraf

Controleer aan het einde van de Early Life Support-periode (vóór definitieve decharge van het projectteam) de volgende vier punten:

```powershell safe
# Controleer op SRV-01 of er geen tijdelijke projectaccounts zijn achtergebleven in lokale Administrators
Get-LocalGroupMember -Group "Administrators" | Select-Object Name, PrincipalSource, ObjectClass

# Controleer of geplande onderhouds- en monitoringagents actief draaien
Get-Service -Name "HealthService", "VeeamDeploySvc", "otelcol-contrib" -ErrorAction SilentlyContinue |
    Select-Object Name, Status, StartType
```

Sluit de overdracht pas formeel af wanneer alle openstaande opleverpunten uit de nazorgperiode zijn opgelost, bekende restpunten als geregistreerde Known Errors zijn vastgelegd en het overdrachtsdocument door zowel projectleider als beheercoördinator is goedgekeurd.
