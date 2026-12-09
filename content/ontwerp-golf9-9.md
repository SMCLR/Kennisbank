---
id: ontwerp-golden-signals-red-use-methode
title: Monitoring-metrieken kiezen met de Four Golden Signals, RED- en USE-methode
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerprichtlijn om doelgerichte monitoring-metrieken te selecteren per systeemlaag met de Four Golden Signals, RED-methode en USE-methode.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Monitoring, Observability, SRE]
tags: [golden-signals, red-methode, use-methode, metrieken, monitoring, sre, latency, saturatie, observability]
wp: [P2-K1-W1, B1-K2-W2]
related: [monitoring-alerting-ontwerp, ontwerp-observability-metrics-logs-traces, sli-slo-errorbudget-ontwerpen, ontwerp-dashboard-hierarchie-directie-beheer-dev]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel IT-omgevingen verzamelen honderden technische tellers zonder dat beheerders bij een storing snel zien of gebruikers daadwerkelijk last hebben. Met gestructureerde metriekmodellen — de Four Golden Signals, de RED-methode en de USE-methode — ontwerp je een compacte, consistente set metingen die zowel de gebruikerservaring als de onderliggende infrastructuurbelasting dekt.

## Ontwerpprincipes en afwegingen

Geen enkel model volstaat voor de hele keten. De **Four Golden Signals** (uit de Google SRE-praktijk) vormen de basis voor gebruikersgerichte diensten: Latency, Traffic, Errors en Saturation. De **RED-methode** (Rate, Errors, Duration) is een praktische vertaling daarvan voor stateless microservices en API's. De **USE-methode** (Utilization, Saturation, Errors) richt zich juist op fysieke en virtuele resources zoals CPU, geheugen, schijven en netwerkinterfaces.

| Methode | Primaire focus | Kernmetrieken | Beste toepassing |
| --- | --- | --- | --- |
| Four Golden Signals | Dienstverlening en gebruikersimpact | Latency, Traffic, Errors, Saturation | Publieke webportalen, kernapplicaties, ketenmonitoring |
| RED-methode | Request-gedreven applicaties | Rate (req/s), Errors (%), Duration (p95/p99) | REST/gRPC API's, microservices, ingress-gateways |
| USE-methode | Infrastructuur-resources | Utilization (%), Saturation (wachtrij), Errors | Hypervisors, databaseservers, SAN-storage, switches |

Maak bij latency altijd onderscheid tussen succesvolle en mislukte verzoeken: een snelle HTTP 500-fout verlaagt het gemiddelde, maar verbergt een ernstige storing. Gebruik daarnaast percentielen (p95 en p99) in plaats van alleen gemiddelden, zodat uitschieters voor een deel van de gebruikers zichtbaar blijven.

## Aanpak en sjabloon

Werk van buiten naar binnen: begin bij het gebruikerscontactpunt met RED of Golden Signals en koppel daaronder USE-metrieken voor de kritieke resources. Zo sluit alarmering aan op echte hinder, terwijl oorzaakanalyse direct de juiste hardware- of platformlaag aanwijst.

```text safe
Metriek-ontwerpsjabloon per applicatieketen (top-down)
1. Edge / Webportaal (Golden Signals)
   - Traffic    : http_requests_total per endpoint (req/s)
   - Errors     : aandeel HTTP 5xx en kritieke 4xx op totaal (%)
   - Latency    : p95 en p99 responstijd van succesvolle verzoeken (ms)
   - Saturation : actieve verbindingen t.o.v. max worker-pool (%)

2. Applicatie-API's (RED-methode)
   - Rate       : api_calls_per_second per route
   - Errors     : uitzonderingen en timeouts per route (%)
   - Duration   : p50, p95, p99 verwerkingstijd per route (ms)

3. Database & Infrastructuur (USE-methode per resource)
   - CPU        : Util = % actief | Sat = run-queue lengte | Err = throttling
   - Geheugen   : Util = % gebruikt | Sat = swap-activiteit  | Err = OOM-kills
   - Opslag     : Util = % IOPS/vol | Sat = disk-queue depth | Err = I/O-errors
   - Netwerk    : Util = % bandbr.  | Sat = tx/rx drops      | Err = CRC/link-errors
```

## Voorbeeld

Een regionale zorginstelling beheert een cliëntenportaal op een Kubernetes-cluster met daarachter een PostgreSQL-database. Voorheen alarmeerde het team op 80% CPU-gebruik, wat tientallen loos-alarmmeldingen per week opleverde tijdens nachtelijke rapportages. Na herontwerp met Golden Signals, RED en USE worden alleen gebruikersgerichte symptomen gealarmeerd en dienen USE-metrieken voor diagnose.

```text output
Metriekmatrix Cliëntenportaal (Zorginstelling, 45.000 gebruikers)
Laag               | Model  | Metriek                           | Alert-rol
-------------------|--------|-----------------------------------|------------------
Reverse Proxy      | Golden | p95 latency > 600 ms (5 min)      | Pagina-alert (P2)
Reverse Proxy      | Golden | HTTP 5xx > 1,0% van verkeer       | Pagina-alert (P1)
Portaal-API        | RED    | /afspraken duration p99 > 1200 ms | Ticket / Slack
PostgreSQL-host    | USE    | Disk queue depth > 8 (10 min)     | Diagnose / P3
PostgreSQL-host    | USE    | OOM-kill of I/O read error > 0    | Pagina-alert (P1)
Resultaat na 60 dagen: 68% minder loze alerts, MTTR gedaald van 42 naar 16 minuten.
```

## Veelvoorkomende fouten

- **Alleen op gemiddelde responstijd sturen**: een gemiddelde van 120 ms maskeert dat 5% van de gebruikers 4 seconden wacht op een trage databasequery.
- **USE-metrieken direct als spoedalert gebruiken**: een CPU op 92% tijdens een geplande batch is geen incident zolang de latency en foutgraad normaal blijven.
- **Saturatie vergeten te meten**: hoge bezetting zonder zicht op wachtrijen (run-queue, connection pool, disk queue) zorgt dat je pas reageert wanneer het systeem al vastloopt.
- **Te hoge kardinaliteit in labels**: gebruikers-ID's of sessietokens als metrieklabel opnemen laat de time-series database exploderen in geheugen- en opslagkosten.

## Controle achteraf

- Controleer of elke kritieke keten zowel gebruikersgerichte metrieken (Golden Signals/RED) als resourcemetrieken (USE) heeft vastgelegd.
- Verifieer dat latency-metrieken met percentielen (p95/p99) en gescheiden statusklassen (succes versus fout) worden verzameld.
- Toets of elke ingestelde alert direct terug te leiden is op gebruikersimpact of dreigende uitputting van een kritieke resource.
---
id: ontwerp-opentelemetry-standaard-observability
title: Leveranciersonafhankelijke observability ontwerpen met OpenTelemetry
category: ontwerp
subcategory: Architectuur
description: Architectuurontwerp om metrics, logs en traces gestandaardiseerd te verzamelen en routeren via OpenTelemetry zonder leveranciersafhankelijkheid.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Observability, OpenTelemetry, Cloud]
tags: [opentelemetry, otel, collector, traces, metrics, logs, vendor-lock-in, instrumentatie, observability]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-observability-metrics-logs-traces, ontwerp-logging-correlatie-tijdsynchronisatie-utc, ontwerp-log-pipeline-filtering-kostenbeheer, ontwerp-golden-signals-red-use-methode]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties die propriëtaire agents van één monitoring- of APM-leverancier uitrollen, lopen bij prijsverhogingen of platformmigraties vast in hoge overstapkosten. OpenTelemetry (OTel) biedt één open standaard voor instrumentatie, contextpropagatie en datatransport van metrics, logs en traces, zodat de dataverzameling losgekoppeld blijft van de achterliggende opslag- en visualisatietools.

## Ontwerpprincipes en afwegingen

De kern van een OpenTelemetry-architectuur bestaat uit twee lagen: **instrumentatie** (SDK's en auto-instrumentatie in applicaties) en de **OpenTelemetry Collector** als centrale routerings- en verwerkingslaag. De Collector ontvangt telemetrie via het open OTLP-protocol (gRPC of HTTP), bewerkt deze via processors (zoals PII-maskering, batching en tail-sampling) en stuurt de data naar een of meerdere backends.

| Collector-patroon | Werking | Voordelen | Aandachtspunten |
| --- | --- | --- | --- |
| Agent (DaemonSet / host) | Draait lokaal op elke host of node | Lage netwerklatency, verrijking met host-metadata | Beperkt voor globale tail-sampling over meerdere hosts |
| Gateway (centraal cluster) | Geschaalde Collector-laag achter loadbalancer | Centraal beleid, PII-filtering, tail-sampling, buffering | Vereist HA-ontwerp en capaciteitsbewaking op gateway |
| Hybride (Agent + Gateway) | Lokaal verzamelen, centraal filteren en exporteren | Beste balans tussen betrouwbaarheid en centraal beheer | Dubbele configuratielaag vraagt om IaC-beheer |

Kies voor **semantic conventions** (vaste attribuutnamen zoals `service.name`, `deployment.environment` en `http.response.status_code`). Daarmee blijven dashboards en correlaties tussen logs en traces werken, ook wanneer een team van backend wisselt (bijvoorbeeld van een commerciële SaaS-APM naar Grafana/Prometheus/Tempo).

## Aanpak en sjabloon

Ontwerp de Collector-pipeline expliciet in drie blokken: receivers, processors en exporters. Houd de volgorde van processors strikt aan: eerst `memory_limiter` tegen OOM-crashes, daarna verrijking en PII-scrubbing, en als laatste `batch` voor efficiënt netwerktransport.

```yaml
# Voorbeeld OpenTelemetry Collector Gateway-configuratie (conceptueel)
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  memory_limiter:
    check_interval: 2s
    limit_mib: 1536
    spike_limit_mib: 384
  attributes/mask_pii:
    actions:
      - key: user.bsn
        action: delete
      - key: http.request.header.authorization
        action: delete
  batch:
    send_batch_size: 1024
    timeout: 5s

exporters:
  otlp/primary:
    endpoint: tempo-gateway.intern.local:4317
  prometheusremotewrite:
    endpoint: https://metrics.intern.local/api/v1/write

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter, attributes/mask_pii, batch]
      exporters: [otlp/primary]
    metrics:
      receivers: [otlp]
      processors: [memory_limiter, batch]
      exporters: [prometheusremotewrite]
```

## Voorbeeld

Een Nederlandse gemeente draait 18 zaak- en koppelvlakservices (Java, .NET en Python) die eerder drie verschillende leveranciersagents gebruikten. Door over te stappen op het hybride OpenTelemetry-model worden alle services één keer geïnstrumenteerd met OTLP en centraal via twee HA-gateways gerouteerd.

```text output
Architectuurresultaat Gemeente (18 microservices, hybride cloud)
- Instrumentatie : OTel auto-instrumentatie voor Java/.NET + OTel SDK in Python
- Transport      : OTLP/gRPC met mTLS tussen Agent-nodes en 2x Gateway Collector
- Correlatie     : trace_id en span_id automatisch geïnjecteerd in JSON-logs
- Sampling       : 100% van alle fout- en trage traces (>1,5s), 10% van normale traces
- Kostenimpact   : 45% lagere licentie- en opslagkosten na migratie naar open backends
- Migratietijd   : backend-wissel getest in 1 dag zonder wijziging aan applicatiecode
```

## Veelvoorkomende fouten

- **Geen `memory_limiter` opnemen in de Collector**: bij een storing met hoge foutvolumes raakt de Collector zonder geheugengrens in een crashloop, precies wanneer observability het hardst nodig is.
- **Blind 100% van alle traces opslaan**: zonder head- of tail-sampling lopen opslag- en netwerkkosten bij drukke applicaties razendsnel uit de hand.
- **Geen verplichte resource-attributen afdwingen**: als `service.name` of `deployment.environment` ontbreekt, belanden productie- en testdata door elkaar in dezelfde dashboards.
- **Gevoelige persoonsgegevens ongemaskeerd doorsturen**: queryparameters, e-mailadressen of BSN-nummers in span-attributen veroorzaken AVG-datalekken in externe monitoringplatformen.

## Controle achteraf

- Controleer of applicaties uitsluitend via OTLP naar de lokale agent of gateway zenden en geen directe afhankelijkheid meer hebben van één backend-leverancier.
- Verifieer met een testtransactie dat `trace_id` identiek terugkomt in zowel de applicatielogs als de gedistribueerde trace.
- Test of PII-filtering op de gateway gevoelige headers en velden aantoonbaar verwijdert voordat data de organisatie verlaat.
- Controleer de eigen gezondheidsmetrieken van de Collector (dropped spans, queue size, geheugengebruik).
---
id: ontwerp-log-pipeline-filtering-kostenbeheer
title: Centrale logpipeline ontwerpen voor parsen, verrijken, filteren en kostenbeheer
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerpmethode voor een schaalbare centrale logpipeline waarmee ruwe logs worden gestructureerd, verrijkt en gefilterd om opslag- en SIEM-kosten te beheersen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Logging, SIEM, Observability]
tags: [log-pipeline, parsing, filtering, kostenbeheer, siem, retentie, log-tiers, structureren, observability]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-logging-correlatie-tijdsynchronisatie-utc, ontwerp-opentelemetry-standaard-observability, ontwerp-observability-metrics-logs-traces, monitoring-alerting-ontwerp]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Centrale logging en SIEM-platformen worden vaak afgerekend per geïngesteerde gigabyte of per dagvolume. Zonder gerichte logpipeline stromen debug-regels, healthcheck-verkeer en redundante firewall-events onbeperkt de duurste opslaglaag in. Een doordachte logpipeline structureert, verrijkt en filtert logdata aan de bron of in een centrale broker, zodat beveiliging en troubleshooting scherp blijven tegen voorspelbare kosten.

## Ontwerpprincipes en afwegingen

Een volwassen logarchitectuur scheidt **verzameling**, **verwerking (pipeline)** en **opslagklassen (tiers)**. Niet elke logregel heeft directe full-text indexering nodig in een duur SIEM. Door logs op basis van waarde en bewaartermijn te routeren naar Hot, Warm of Cold (archief) opslag, bespaar je doorgaans 40 tot 70 procent op licentie- en opslagkosten zonder compliance-eisen te schenden.

| Opslaglaag (Tier) | Typische inhoud | Zoeksnelheid | Kosten per GB | Bewaartermijn (richtlijn) |
| --- | --- | --- | --- | --- |
| Hot (SIEM / Index) | Security-events, auth-fouten, HTTP 5xx, auditlogs | Seconden | Hoog | 30 tot 90 dagen |
| Warm (Logstore) | Applicatie-info, netwerk-accepts, standaard API-logs | Seconden tot minuut | Gemiddeld | 90 tot 180 dagen |
| Cold (Object Storage) | Ruwe compliance-archieven, DNS/proxy bulklogs | Minuten (rehydrate) | Laag | 1 tot 7 jaar |
| Drop (Filteren) | Healthchecks (`/healthz`), dubbele debug-regels | Niet opgeslagen | Nihil | 0 dagen |

Let bij het parsen op schema-consistentie (bijvoorbeeld ECS of OTel Log Data Model) en verrijk gebeurtenissen vroeg met context zoals omgeving (`prod`/`acc`), eigenaarsteam en CMDB-classificatie. Filter pas ná een bewuste beoordeling door zowel beheer als security, zodat forensisch noodzakelijke gebeurtenissen nooit per ongeluk verdwijnen.

## Aanpak en sjabloon

Richt een centrale logbroker in (zoals Vector, Fluent Bit of Logstash) met vaste fasen: normaliseren, verrijken, dedupliceren/filteren en tier-routing. Leg per logbron een dagelijks volumebudget vast met een waarschuwing bij plotselinge groei (log-storm).

```text safe
Ontwerpsjabloon logpipeline (per logbron invullen)
1. Ingest & Normalisatie
   - Tijdstempel omzetten naar ISO-8601 in UTC
   - Ongestructureerde tekst parsen naar JSON (velden: timestamp, severity, service, message)
2. Verrijking & Opschoning
   - Voeg toe: env, team, app_tier, datacenter
   - Verwijder of hash PII (wachtwoorden, tokens, BSN, sessiecookies)
3. Filtering & Reductie
   - Drop: HTTP 200 op /healthz en /metrics
   - Sample: succesvolle DNS-queries (optioneel naar Cold-archief i.p.v. SIEM)
   - Dedupliceer: identieke herhaalde foutregels bundelen met teller (count)
4. Routering & Kostenbewaking
   - Security / Audit / Severity >= WARN -> Hot (SIEM, 90 dagen)
   - Severity INFO applicaties           -> Warm (Logstore, 30 dagen)
   - Volledige ruwe auditkopie           -> Cold (WORM Object Storage, 1 jaar)
   - Daglimiet per bron: alarm bij > 150% van 7-daags gemiddelde
```

## Voorbeeld

Een middelgrote onderwijsinstelling betaalde voor 180 GB/dag aan SIEM-ingest en dreigde over de contractgrens heen te gaan. Analyse toonde aan dat 52% bestond uit succesvolle firewall-toestemmingen, loadbalancer-healthchecks en `DEBUG`-logging van een leerlingadministratiesysteem. Na invoering van een centrale Vector-pipeline bleef het beveiligingszicht volledig intact.

```text output
Volumereductie Logpipeline (Onderwijsinstelling, 12.000 gebruikers)
Logbron                  | Voorheen  | Na pipeline | Bestemming
-------------------------|-----------|-------------|---------------------------
Firewall allow-events    | 68 GB/dag |  8 GB/dag   | Aggregatie Hot + ruw Cold
Loadbalancer healthcheck | 24 GB/dag |  0 GB/dag   | Gedropt in pipeline
Applicaties (DEBUG)      | 32 GB/dag |  6 GB/dag   | Alleen WARN/ERROR naar Hot
Identity & Audit (AD/IdP)| 18 GB/dag | 18 GB/dag   | 100% ongewijzigd naar Hot
Overige infrastructuur   | 38 GB/dag | 26 GB/dag   | Warm (30d) + Cold (365d)
Totaal Hot/SIEM-ingest   |180 GB/dag | 58 GB/dag   | 68% kostenreductie
```

## Veelvoorkomende fouten

- **Security-logs zonder overleg wegfilteren**: het blokkeren van mislukte aanmeldpogingen of firewall-denies om kosten te besparen maakt incidentonderzoek achteraf onmogelijk.
- **Ongestructureerde tekst zonder parsing opslaan**: losse tekstregels zijn traag doorzoekbaar, lastig te correleren en veroorzaken dure wildcard-queries.
- **Geen backpressure of lokale schijfbuffer inrichten**: als de centrale SIEM tijdelijk onbereikbaar is, gaan kritieke logregels verloren tijdens precies het incident dat je wilt onderzoeken.
- **Geen plafond of alarm op logvolume instellen**: een verkeerd gedeployde applicatie met `DEBUG`-logging aan kan in één weekend het hele maandbudget opsouperen.

## Controle achteraf

- Controleer of elke logbron een vastgelegde opslaglaag (Hot, Warm, Cold), bewaartermijn en verantwoordelijke eigenaar heeft.
- Verifieer met security dat alle audit- en detectieregels na het inschakelen van de filters nog exact dezelfde triggers afvuren.
- Test het volume-alarm door op een testbron tijdelijk een piek in logregels te simuleren.
- Controleer of de lokale buffer op log-agents bij een 15 minuten durende netwerkonderbreking geen logregels verliest.
---
id: ontwerp-real-user-monitoring-rum-vs-synthetisch
title: Real User Monitoring (RUM) versus synthetische monitoring combineren voor webdiensten
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerprichtlijn om Real User Monitoring en synthetische monitoring complementair in te zetten voor volledig zicht op beschikbaarheid en gebruikerservaring.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Monitoring, Webdiensten, Observability]
tags: [rum, real-user-monitoring, synthetisch, web-vitals, beschikbaarheid, frontend, avg, privacy, ux]
wp: [P2-K1-W1, B1-K2-W2]
related: [ontwerp-monitoring-synthetische-checks-end-to-end, ontwerp-golden-signals-red-use-methode, sli-slo-errorbudget-ontwerpen, ontwerp-dashboard-hierarchie-directie-beheer-dev]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een groene serverstatus betekent niet automatisch dat bezoekers een webportaal snel en foutloos kunnen gebruiken. Door **synthetische monitoring** (actieve, geplande testtransacties) te combineren met **Real User Monitoring (RUM)** (passieve metingen bij echte bezoekers) krijg je zowel 24/7 beschikbaarheidsbewaking als inzicht in de werkelijke prestaties op echte browsers, apparaten en netwerken.

## Ontwerpprincipes en afwegingen

Synthetische checks testen vanuit vaste meetpunten voorspelbare gebruikerspaden (zoals inloggen, zoeken of afrekenen), ook midden in de nacht wanneer er geen echte bezoekers zijn. RUM meet via een lichtgewicht JavaScript-snippet de echte browserprestaties (zoals Core Web Vitals: LCP, INP en CLS) en JavaScript-fouten, maar is afhankelijk van daadwerkelijk verkeer en vereist zorgvuldige privacymaatregelen onder de AVG.

| Kenmerk | Synthetische monitoring | Real User Monitoring (RUM) |
| --- | --- | --- |
| Meetmethode | Actief (gescripte bots op vast interval) | Passief (echte gebruikerssessies in de browser) |
| Sterk in | 24/7 beschikbaarheid, SLA-meting, pre-productie testen | Echte apparaat-/netwerkvariatie, frontend-fouten, UX |
| Blinde vlek | Mist specifieke browsers, mobiele 4G-traagheid en adblockers | Geen signaal bij 0 bezoekers (nacht/weekend) |
| AVG / Privacy-impact | Nihil (gebruikt synthetische testaccounts) | Hoog (IP-adressen, sessiegedrag; vereist anonimisering) |
| Geschikt voor paging | Ja (deterministische alarmen met lage ruis) | Meestal secundair of op grote afwijking (volume-afhankelijk) |

Hanteer een duidelijke privacy-by-design aanpak voor RUM: sla geen volledige IP-adressen op, masker formuliervelden standaard, gebruik geen cross-site trackingcookies en beperk de dataverzameling tot technische prestatiemetrieken (zoals p75 LCP en foutpercentages per paginatype).

## Aanpak en sjabloon

Gebruik synthetische monitoring als primaire beschikbaarheids- en alarmeringslaag voor kritieke transacties en gebruik RUM om prestatieknelpunten, browserfouten en geografische verschillen zichtbaar te maken.

```text safe
Combinatie-ontwerp Synthetisch + RUM voor webdiensten
1. Synthetische laag (24/7 SLA & Alerting)
   - Interval: elke 1 tot 5 minuten vanuit minimaal 2 onafhankelijke NL/EU-meetpunten
   - Scenario's:
     a) Beschikbaarheid homepage + TLS-certificaatcontrole
     b) Kritieke keten: inloggen (testaccount) -> formulier laden -> statuscontrole
   - Alarmering: pas alarmeren bij falen op >= 2 meetpunten in 2 opeenvolgende runs

2. RUM-laag (Echte gebruikerservaring & UX)
   - Metrieken: LCP (laadtijd), INP (interactie), CLS (layout-verschuiving), JS-errors
   - Segmentatie: apparaatcategorie (mobiel/desktop), browserfamilie, paginatemplate
   - Privacy: IP-anonimisering aan, geen session-replay op persoonsvelden, sampling 20-50%
   - Koppeling: stuur traceparent-header mee van browser naar backend-API (e2e-correlatie)
```

## Voorbeeld

Een Nederlandse webwinkel (MKB, 250.000 bezoekers per maand) zag groene synthetische checks vanuit Amsterdam, maar ontving klachten van mobiele klanten dat de afrekenpagina vastliep. Na toevoeging van privacyvriendelijke RUM bleek een externe betaalscript-update op iOS Safari een hoge INP (1,4 seconde) en JavaScript-fouten te veroorzaken.

```text output
Overzicht Webmonitoring (MKB Webwinkel, eerste maand na invoering)
Meetlaag     | Indicator                  | Waarde      | Actie / Inzicht
-------------|----------------------------|-------------|--------------------------------
Synthetisch  | Checkout-flow (2 locaties) | 99,96% OK   | SLA gehaald, 24/7 uptime bewaakt
Synthetisch  | API-responstijd p95        | 280 ms      | Backend gezond
RUM Desktop  | LCP p75 / INP p75          | 1,8s / 95ms | Goed (binnen Core Web Vitals)
RUM Mobiel   | LCP p75 / INP p75          | 3,9s / 1,4s | Bottleneck in externe JS-tag iOS
RUM Fouten   | Uncaught TypeError         | 4,2% sessies| Direct opgelost na rollback tag
```

## Veelvoorkomende fouten

- **Alleen op synthetische checks vertrouwen**: gescripte tests draaien vaak op snelle glasvezellijnen met moderne headless Chrome en missen traagheid op oudere smartphones.
- **RUM-scripts met volledige session-replay zonder AVG-toetsing**: het onbedoeld opnemen van wachtwoorden, patiëntgegevens of betaalvelden leidt tot ernstige privacyovertredingen.
- **Synthetische testaccounts in productie zonder afscherming**: testbestellingen of testaanvragen vervuilen omzetcijfers of veroorzaken handmatig werk bij de backoffice.
- **Zware RUM-bibliotheek synchroon laden**: een slecht geconfigureerde monitoringtag vertraagt juist de website die hij moet meten.

## Controle achteraf

- Controleer of synthetische checks vanaf minimaal twee gescheiden externe locaties draaien en pas alarmeren bij bevestigde uitval.
- Verifieer met browser-devtools dat het RUM-script asynchroon laadt en geen persoonsgegevens of formulierwaarden meestuurt.
- Controleer of testverkeer van synthetische bots herkenbaar wordt uitgefilterd in webanalytics en bedrijfsrapportages.
---
id: ontwerp-toil-meten-automatiseringsprioriteit
title: Operationele toil meten en prioriteren voor automatisering volgens SRE-principes
category: ontwerp
subcategory: Beheerprocessen
description: Methode om repetitief handmatig beheerwerk (toil) kwantitatief te meten en op basis van impact en inspanning te prioriteren voor automatisering.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, SRE, Automatisering, Beheer]
tags: [toil, sre, automatisering, beheerproces, prioritering, werkdruk, engineering, efficiëntie]
wp: [P2-K1-W2, B1-K3-W1]
related: [ontwerp-runbook-automation-self-healing, ontwerp-error-budget-policy-release-rem, oncall-escalatiebeleid-ontwerpen, ontwerp-monitoring-drempelwaarden-alertfatigue-voorkomen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerteams besteden vaak een groot deel van hun week aan terugkerend handwerk: schijven opschonen, certificaten vernieuwen, gebruikersrechten aanpassen of diensten herstarten. Volgens SRE-principes heet dit werk **toil**. Door toil structureel te meten en gericht weg te automatiseren, voorkom je dat het team vastloopt naarmate de IT-omgeving groeit en blijft er tijd over voor structurele verbeteringen.

## Ontwerpprincipes en afwegingen

Niet al het dagelijkse werk is toil. Werk valt pas onder toil wanneer het aan de meeste van deze kenmerken voldoet: **handmatig**, **repetitief**, **automatiseerbaar**, **reactief (tactisch)**, **zonder blijvende waarde** (de omgeving wordt er niet beter van) en **lineair schalend** met de omvang van de dienst. Administratie, documentatie of overleg is wel overhead, maar geen technische toil.

De SRE-richtlijn stelt een bovengrens van **maximaal 50 procent toil** per engineer, zodat minstens de helft van de tijd naar engineering, architectuur en automatisering gaat.

| Prioriteitsfactor | Vraag bij beoordeling | Hoge prioriteit voor automatisering | Lage prioriteit |
| --- | --- | --- | --- |
| Tijdsbesteding (uren/maand) | Hoeveel teamuren kost deze taak maandelijks? | > 8 uur/maand (vaak hoogfrequente taken) | < 1 uur/maand |
| Foutgevoeligheid & risico | Hoe groot is de schade bij een menselijke typfout? | Productie-uitval of datalek mogelijk | Beperkte impact, eenvoudig herstel |
| Verstoring (on-call/focus) | Onderbreekt dit nachtrust of diep projectwerk? | Frequente nachtelijke alerts of spoedtickets | Gepland, zonder urgentie |
| Automatiseringsinspanning | Hoeveel ontwikkeltijd kost een robuuste oplossing? | Klein tot middel (1 tot 5 dagen) | Zeer complex met laag rendement |

## Aanpak en sjabloon

Meet toil gedurende vier tot zes weken lichtgewicht — bijvoorbeeld via een vast label (`toil`) op tickets en een korte wekelijkse tijdschatting per terugkerende taak. Bereken daarna een prioriteitsscore en plan elke sprint vaste capaciteit (bijvoorbeeld 20%) in om de top-1 toil-bron definitief te elimineren.

```text safe
Toil-inventarisatie en prioriteringssjabloon
Formule prioriteitsscore:
  Score = (Uren_per_maand x Risicofactor [1..3]) / Bouwinspanning_in_dagen

Sjabloon per terugkerende taak:
- Taaknaam             : [bijv. Handmatig verlengen interne TLS-certificaten]
- Frequentie / maand   : [aantal keren]
- Duur per uitvoering  : [minuten] -> Uren/maand
- Risicofactor (1-3)   : 1 = laag, 2 = verstoring dienst, 3 = kritieke uitval/security
- Onderbreking on-call : [Ja/Nee]
- Oplossingsrichting   : [ACME/cert-manager, self-service portaal, IaC, bugfix]
- Bouwinspanning       : [geschatte mensdagen incl. test en documentatie]
- Prioriteitsscore     : [berekende waarde]
```

## Voorbeeld

Een systeembeheerteam van vijf engineers bij een zorgorganisatie voelde zich continu overbelast. Uit een meting van zes weken bleek 64% van de beschikbare tijd op te gaan aan toil. Op basis van de prioriteitsscore koos het team eerst de twee hoogst scorende taken in plaats van het meest zichtbare maar zeldzame incident.

```text output
Toil-ranglijst Beheerteam (6-wekenmeting, team van 5 fte)
Taak                               | Uren/mnd | Risico | Bouw (d) | Score | Keuze
-----------------------------------|----------|--------|----------|-------|-------
1. Handmatige TLS-vernieuwing      |   14 u   |   3    |   3 d    | 14,0  | Q1: ACME
2. Volle /var/log schijven ruimen  |   18 u   |   2    |   2 d    | 18,0  | Q1: Logrotate
3. Ad-hoc RBAC-aanvragen uitvoeren |   22 u   |   2    |   6 d    |  7,3  | Q2: Self-service
4. Halfjaarlijkse DR-switchover    |    4 u   |   3    |  15 d    |  0,8  | Later

Resultaat na 2 kwartalen: toil gedaald van 64% naar 41%; 0 certificaatstoringen.
```

## Veelvoorkomende fouten

- **Een slecht proces blind automatiseren**: als een applicatie elke dag vastloopt door een geheugenlek, is een cronjob die hem herstart slechts symptoombestrijding in plaats van de oorzaak oplossen.
- **Te zware tijdregistratie invoeren**: als engineers elke vijf minuten moeten loggen, ontstaat weerstand en wordt de meting zelf een bron van frustratie.
- **Onderhoudskosten van automatisering vergeten**: een kwetsbaar script zonder foutafhandeling, logging en versiebeheer creëert nieuwe toil zodra een afhankelijkheid verandert.
- **Geen beschermde engineering-tijd reserveren**: zonder afspraak met het management wint ad-hoc ticketwerk het altijd van automatiseringsprojecten.

## Controle achteraf

- Controleer of het actuele toil-percentage per kwartaal wordt gemeten en besproken met teamleiding en producteigenaren.
- Verifieer na oplevering van een automatisering of het aantal bijbehorende tickets of handmatige uren daadwerkelijk is gedaald.
- Controleer of elke geautomatiseerde taak in versiebeheer (Git) staat, gedocumenteerd is en alarmeert wanneer de automatisering zelf faalt.
---
id: ontwerp-error-budget-policy-release-rem
title: Error Budget Policy opstellen met concrete afspraken wanneer het foutbudget op is
category: ontwerp
subcategory: Governance en advies
description: Ontwerpsjabloon voor een gedragen Error Budget Policy die objectief bepaalt wanneer feature-releases worden afgeremd ten gunste van stabiliteit.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, SRE, Governance, DevOps]
tags: [error-budget, slo, sli, release-beleid, sre, stabiliteit, governance, change-freeze]
wp: [P2-K1-W2, B1-K3-W1]
related: [sli-slo-errorbudget-ontwerpen, ontwerp-golden-signals-red-use-methode, ontwerp-toil-meten-automatiseringsprioriteit, ontwerp-kpi-dashboard-beschikbaarheid-mttr-mtbf]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Service Level Objectives (SLO's) en foutbudgetten (Error Budgets) werken pas echt als er vooraf concrete gevolgen aan verbonden zijn. Zonder een vooraf ondertekende **Error Budget Policy** ontstaat bij een reeks storingen direct discussie tussen productontwikkeling (die nieuwe functies wil opleveren) en beheer (die stabiliteit eist). Dit beleid maakt de afweging tussen snelheid en betrouwbaarheid objectief en voorspelbaar.

## Ontwerpprincipes en afwegingen

Het error budget is de toegestane onbetrouwbaarheid binnen een meetvenster (meestal 28 of 30 dagen): bij een SLO van 99,9% beschikbaarheid bedraagt het budget 0,1% (circa 43 minuten uitval per 30 dagen). Een goed beleid kent **graduele drempels** in plaats van één alles-of-niets knop, en definieert duidelijke uitzonderingen (zoals urgente beveiligingspatches en bugfixes die de betrouwbaarheid juist herstellen).

| Verbruik Error Budget (30d) | Status | Verplichte actie | Toegestane wijzigingen |
| --- | --- | --- | --- |
| 0% tot 50% | Groen (Normaal) | Reguliere sprint- en releasecadans | Alle features, refactoring, experimenten |
| 50% tot 80% | Geel (Waarschuwing) | Extra aandacht bij code-review en canary-rollout | Features toegestaan, mits verhoogde testdekking |
| 80% tot 100% | Oranje (Verhoogd) | Stabiliteitsitems krijgen prioriteit in de backlog | Alleen laag-risico releases na akkoord tech lead |
| > 100% (Budget op) | Rood (Release-rem) | Feature-freeze; team werkt primair aan stabiliteit | Alleen P1-bugfixes, securitypatches en stabiliteitswerk |

Spreek ook een **escalatiepad** af voor het geval de directie of een wettelijke deadline een release afdwingt terwijl het budget op is. Dat doorbreken mag, maar uitsluitend via een expliciete, gedocumenteerde risicoacceptatie door een vooraf aangewezen bestuurder.

## Aanpak en sjabloon

Stel het beleid gezamenlijk op met Product Owner, Development Lead, Operations/SRE en Management voordat er een crisis is. Koppel het meetvenster aan een geautomatiseerd SLO-dashboard zodat niemand handmatig hoeft te rekenen.

```text safe
Sjabloon Error Budget Policy (ondertekend door Product + IT)
1. Scope & Meetvenster
   - Dienst        : [naam applicatie/keten]
   - SLO           : [bijv. 99,9% succesvolle verzoeken, p95 < 500 ms]
   - Meetvenster   : Rollend 28-daags venster (automatisch berekend uit metrics)

2. Acties bij uitputting (> 100% verbruikt)
   - Feature-releases worden direct gepauzeerd tot het rollende budget weer > 20% is.
   - Minimaal 50% van de sprintcapaciteit gaat naar betrouwbaarheid (tests, rollback, monitoring).
   - Verplichte blameless postmortem bij elk incident dat > 20% van het maandbudget verbruikt.

3. Uitzonderingen (altijd toegestaan tijdens freeze)
   - Beveiligingspatches (CVSS >= 7.0 of NCSC High/High)
   - Fixes die aantoonbaar de stabiliteit of foutafhandeling verbeteren
   - Wettelijk verplichte wijzigingen (alleen na schriftelijk akkoord Domeinmanager)

4. Evaluatie
   - Elk kwartaal toetsen of de SLO niet te streng (onnodige rem) of te los (klachten) is.
```

## Voorbeeld

Een Nederlandse aanbieder van online onderwijssoftware (SaaS, 300 scholen) kende na elke tweewekelijkse release verstoringen tijdens toetsweken. Na invoering van een Error Budget Policy op een 99,9% beschikbaarheids-SLO over 28 dagen trad na twee opeenvolgende database-incidenten automatisch de release-rem in werking.

```text output
Toepassing Error Budget Policy (Onderwijs-SaaS, 28-daags venster)
- Maandbudget (99,9% SLO)   : 40,3 minuten toegestane fouttijd
- Incident 1 (migratiescript): 26,0 minuten verbruikt (65% -> status Geel)
- Incident 2 (connection leak): 19,5 minuten verbruikt (113% -> status Rood)

Automatische maatregelen geactiveerd:
1. Feature-pipeline geblokkeerd voor niet-stabiliteitswijzigingen (8 werkdagen)
2. Team lost connection-pool lek op + voegt automatische canary-rollback toe
3. Postmortem binnen 48 uur afgerond met 3 concrete preventieacties
4. Na 10 dagen rollend budget weer 35% -> reguliere releases hervat
```

## Veelvoorkomende fouten

- **Een onrealistische SLO van 99,99% kiezen**: met slechts 4 minuten foutbudget per maand zit het team vrijwel continu in een release-freeze, waardoor het beleid direct wordt genegeerd.
- **Beleid opleggen zonder akkoord van Product en Directie**: zodra de eerste commerciële deadline botst met een release-rem, wordt de afspraak zonder draagvlak terzijde geschoven.
- **Storingen van externe leveranciers niet helder classificeren**: zonder afspraak over hoe externe uitval meetelt, verzandt elke review in discussie over schuld in plaats van veerkracht (zoals fallback of caching).
- **Geen uitstapcriterium voor de freeze definiëren**: een release-rem zonder duidelijke herstelvoorwaarde blijft te lang hangen of wordt willekeurig opgeheven.

## Controle achteraf

- Controleer of de Error Budget Policy expliciet is ondertekend door zowel de business-eigenaar (Product) als de IT-verantwoordelijke.
- Verifieer dat het actuele error-budgetverbruik live zichtbaar is voor het hele team op één gedeeld dashboard.
- Toets tijdens het kwartaaloverleg of de uitzonderingsprocedure niet te vaak is gebruikt om de release-rem te omzeilen.
---
id: ontwerp-runbook-automation-self-healing
title: Self-healing en geautomatiseerde eerste reactie bij bekende alerts ontwerpen
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpkader om bekende, repeterende incidenten veilig te automatiseren via runbook-automation en gecontroleerde self-healing met guardrails.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Automatisering, Monitoring, SRE]
tags: [self-healing, runbook, automatisering, alerts, remediation, guardrails, circuit-breaker, incidentbeheer]
wp: [P2-K1-W2, B1-K2-W2]
related: [ontwerp-toil-meten-automatiseringsprioriteit, alertdrempels-baseline-hysterese-bepalen, oncall-escalatiebeleid-ontwerpen, monitoring-alerting-ontwerp]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een bekend probleem zich midden in de nacht voordoet — zoals een volgelopen temp-map, een vastgelopen worker-proces of een verbroken VPN-tunnel — hoeft een stand-by engineer niet altijd direct gewekt te worden. Met **runbook-automation** en **self-healing** voert het platform automatisch diagnose of een veilige eerste herstelactie uit, zodat verstoringen binnen seconden worden opgelost en escalatie alleen plaatsvindt als herstel faalt.

## Ontwerpprincipes en afwegingen

Automatisch herstel kent een belangrijk risico: een ongecontroleerde herstelactie kan een storing juist verergeren (bijvoorbeeld alle nodes van een cluster tegelijk herstarten). Bouw automatisering daarom altijd stapsgewijs op in volwassenheidsniveaus en voorzie elke actie van strikte **guardrails** (veiligheidsgrenzen).

| Niveau | Type automatisering | Wat doet het systeem? | Risicoprofiel |
| --- | --- | --- | --- |
| Niveau 1 | Auto-diagnose (verrijking) | Verzamelt logs, top-processen en recente deploys in het ticket | Zeer laag (alleen lezen) |
| Niveau 2 | Human-in-the-loop (1-klik) | Bereidt herstelactie voor; engineer keurt goed in chat/ticket | Laag |
| Niveau 3 | Begrensde self-healing | Voert idempotente herstelactie uit met rate-limit en escalatie | Gemiddeld (vereist guardrails) |
| Niveau 4 | Architectuur-herstel | Platform herstelt zelf (bijv. Kubernetes liveness/autoscaling) | Laag bij goed ontwerp |

Verplichte guardrails voor niveau 3 zijn: **idempotentie** (twee keer uitvoeren richt geen schade aan), een **circuit breaker** (maximaal N pogingen per uur), **blast-radius limiet** (nooit meer dan 1 host tegelijk in een cluster) en een **volledig auditspoor** van elke uitgevoerde actie.

## Aanpak en sjabloon

Selecteer eerst alerts die vaak voorkomen, een eenduidige oorzaak hebben en waarvoor al een beproefd handmatig runbook bestaat. Begin twee weken in dry-run modus (alleen loggen wat het script zou doen) voordat de actie daadwerkelijk wordt geactiveerd.

```text safe
Ontwerpsjabloon Self-Healing Runbook (met verplichte guardrails)
1. Trigger & Voorwaarden
   - Alert          : [bijv. DiskUsage > 90% op /var/log voor 5 min]
   - Doelgroep      : [alleen hosts met label auto_remediate=true]
2. Automatische diagnose (altijd eerst)
   - Leg top-10 grootste bestanden en actieve processen vast in incidentticket
3. Veilige herstelactie (idempotent)
   - Voer uit: comprimeer/verwijder gedefinieerde oude logbestanden (> 14 dagen)
   - NOOIT: blind `rm -rf` op variabele paden of databases
4. Guardrails (verplicht)
   - Rate-limit     : maximaal 2 uitvoeringen per host per 24 uur
   - Blast-radius   : maximaal 1 host per cluster gelijktijdig
   - Timeout        : breek script af na 60 seconden
5. Verificatie & Escalatie
   - Controleer na 2 min of DiskUsage < 80% is
   - Geslaagd -> sluit alert met auditlog + maak laag-prioriteit backlog-item voor oorzaak
   - Mislukt of rate-limit bereikt -> escaleer direct naar on-call engineer (P2)
```

## Voorbeeld

Een Nederlandse logistiek dienstverlener (MKB, 24/7 magazijnoperatie) kreeg wekelijks nachtelijke alerts over vastgelopen labelprint-queues op vier applicatieservers. Het beheerteam implementeerde eerst niveau 1 (automatische logverzameling) en daarna niveau 3 (begrensde herstart van de print-spooler met verificatie) via Ansible Event-Driven Automation.

```text output
Uitvoering Self-Healing (Logistiek MKB, 02:14 uur)
02:14:02 [ALERT]   PrintQueueStalled op srv-wms-02 (wachtrij > 50 taken, 3 min)
02:14:05 [DIAG]    Thread-dump en laatste 200 logregels opgeslagen in ticket INC-4821
02:14:08 [GUARD]   Check OK: 0 eerdere acties in 24u, overige 3 WMS-nodes gezond
02:14:12 [ACTION]  Herstart service wms-print-worker op srv-wms-02 (timeout 45s)
02:15:15 [VERIFY]  Wachtrij gedaald van 64 naar 0 taken; status gezond
02:15:16 [RESULT]  Alert automatisch gesloten; geen nachtelijke escalatie nodig
                   Wekelijks rapport toont 4x herstel -> dev-team pakt root-cause bug op
```

## Veelvoorkomende fouten

- **Self-healing zonder circuit breaker bouwen**: als een onderliggende database uitvalt, blijft een herstartscript eindeloos diensten herstarten en veroorzaakt extra belasting en alertstormen.
- **Onderliggende oorzaken verbergen**: wanneer self-healing alle symptomen stil oplost zonder rapportage, merkt niemand dat een applicatie steeds vaker crasht totdat de echte storing uitbreekt.
- **Te ruime rechten geven aan het automatiseringsaccount**: een runbook-account met volledige root- of domeinadminrechten vormt een ernstig veiligheidsrisico bij misbruik of fouten.
- **Geen noodstop (kill switch) inbouwen**: tijdens een grote storing of onderhoudsvenster moet beheer met één schakelaar alle automatische herstelacties tijdelijk kunnen pauzeren.

## Controle achteraf

- Controleer of elke geautomatiseerde herstelactie een harde rate-limit, blast-radius grens en globale kill switch heeft.
- Verifieer dat het automatiseringsaccount volgens least-privilege werkt en uitsluitend de benodigde commando's mag uitvoeren.
- Test het escalatiepad door de herstelactie op een testomgeving bewust te laten falen en te controleren of de on-call alert direct afgaat.
---
id: ontwerp-netwerk-observability-flow-netflow-sflow
title: Netwerkzichtbaarheid ontwerpen met NetFlow/IPFIX, sFlow, SNMPv3 en streaming telemetry
category: ontwerp
subcategory: Infrastructuurontwerp
description: Architectuurrichtlijn voor het combineren van flow-analyse, SNMPv3 en streaming telemetry voor volledig zicht op netwerkprestaties en afwijkend verkeer.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Netwerkontwerp, Monitoring, Observability]
tags: [netflow, ipfix, sflow, snmpv3, streaming-telemetry, gnmi, netwerkmonitoring, flows, zichtbaarheid]
wp: [P2-K1-W1, B1-K2-W1]
related: [monitoring-alerting-ontwerp, ontwerp-observability-metrics-logs-traces, ontwerp-log-pipeline-filtering-kostenbeheer, ontwerp-capacity-forecasting-anomaly-detection]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele netwerkmonitoring met alleen ping en SNMP-polling vertelt je dát een interface op 95% belasting staat, maar niet wélke applicatie, gebruiker of aanval dat verkeer veroorzaakt. Door **flow-telemetrie** (NetFlow/IPFIX of sFlow), **SNMPv3** en moderne **streaming telemetry** (gNMI) slim te combineren, krijg je zowel diep prestatie-inzicht als snelle detectie van netwerkknelpunten en verdachte datastromen.

## Ontwerpprincipes en afwegingen

Elke netwerk-telemetriebron heeft een eigen sterkte en belasting op switches, routers en firewalls. Kies daarom bewust per netwerklaag (access, distributie, core en WAN-edge) welke protocollen je activeert.

| Protocol | Mechanisme | Granulariteit | Sterk in | Aandachtspunten |
| --- | --- | --- | --- | --- |
| SNMPv3 (authPriv) | Pull (polling elke 1-5 min) | Laag tot gemiddeld | Interface-tellers, hardwarestatus, legacy-apparatuur | Polling-belasting; mist korte microbursts (<1 min) |
| Streaming Telemetry (gNMI) | Push (event- of sub-seconde) | Zeer hoog | Real-time interface-drops, BGP-flaps, microbursts | Alleen op moderne core/datacenter switches |
| NetFlow v9 / IPFIX | Flow-export (sessiesamenvatting) | Hoog (L3/L4/L7-app) | Top-talkers, WAN-capaciteit, security-analyse | Hogere CPU-belasting op routers; exporteer aan de rand |
| sFlow | Pakket-sampling (bijv. 1 op 1000) | Gemiddeld (statistisch) | Hoge snelheden (10/40/100 Gbps) in LAN/datacenter | Geen 100% sessievolledigheid voor forensische audit |

Gebruik **SNMPv2c niet meer** in nieuwe ontwerpen vanwege ontbrekende versleuteling en zwakke community-strings; standaardiseer op SNMPv3 met `authPriv` (SHA-256 en AES). Voorkom dubbele flow-telling door flows consequent op **ingress** (inkomend) van relevante VLAN- of WAN-interfaces te exporteren.

## Aanpak en sjabloon

Segmenteer het verzamelverkeer via een gescheiden management-VLAN of out-of-band netwerk, zodat monitoringverkeer nooit concurreert met productieverkeer en niet afluisterbaar is vanaf gebruikerssegmenten.

```text safe
Ontwerpsjabloon Netwerk-observability per laag
1. WAN-edge & Firewalls
   - Protocol : IPFIX / NetFlow v9 (1:1 unsampled voor security + capaciteit)
   - Doel     : inzicht in internet-/VPN-gebruik, DDoS, onbekende externe bestemmingen
   - Aanvulling: SNMPv3 of API voor tunnelstatus, sessietabel en CPU/geheugen

2. Core- & Datacenterswitches (10G/25G/100G)
   - Protocol : Streaming Telemetry (gNMI, 10s interval) + sFlow (1:1024 sampling)
   - Doel     : detecteren van buffer-drops, microbursts, east-west piekverkeer

3. Access-switches & Wi-Fi-controllers
   - Protocol : SNMPv3 (authPriv, 60s interval) + Syslog (link-flaps, port-security)
   - Doel     : PoE-verbruik, foutpakketten (CRC/input errors), rogue-devices

4. Centrale Collector-laag
   - Flow-collector verrijkt IP's met DNS, VLAN-naam en CMDB-applicatie
   - Bewaartermijn: 30 dagen gedetailleerd, 1 jaar geaggregeerd voor trendanalyse
```

## Voorbeeld

Een middelgrote gemeente met vier locaties verbonden via een 1 Gbps glasvezelring had regelmatig last van haperende beeldverbindingen, terwijl 5-minuten SNMP-grafieken slechts 62% gemiddelde belasting toonden. Na invoering van IPFIX op de WAN-routers en 10-seconden streaming telemetry op de core-switches werd de oorzaak binnen twee dagen gevonden.

```text output
Analyse Netwerk-observability (Gemeente, 4 locaties)
- SNMPv3 (5 min gemiddelde)   : 620 Mbps (lijkt ruim binnen 1 Gbps)
- gNMI (10 sec interval)      : korte pieken tot 998 Mbps + 1,8% output queue drops
- IPFIX Top-Talker op piek    : Back-upreplicatie (SMB/TCP 445) gestart om 10:00 uur
                                door foutieve tijdzone op nieuwe NAS-appliance
- Maatregel                   : Replicatie verplaatst naar 01:00 uur + QoS-beleid WAN
- Resultaat                   : 0% packet-drops tijdens kantoortijden, VoIP MOS > 4,2
```

## Veelvoorkomende fouten

- **SNMPv2c met standaard community-strings laten staan**: onversleuteld beheerverkeer lekt netwerktopologie en vormt een makkelijke ingang bij interne verkenning.
- **Flows op zowel ingress als egress op alle hops exporteren**: hierdoor tel je dezelfde datastroom meerdere keren en ontstaan vertekende capaciteitscijfers.
- **Geen DNS- of CMDB-verrijking op de flow-collector**: een lijst met kale IP-adressen kost bij een storing onnodig veel uitzoektijd voor beheerders.
- **Sampling-rate van sFlow niet afstemmen op linksnelheid**: een te agressieve sampling op een 100 Gbps-link overbelast de collector, terwijl een te grove sampling op een 100 Mbps-link kleine pieken mist.

## Controle achteraf

- Controleer of al het SNMP-verkeer op versie 3 (`authPriv`) draait en SNMPv1/v2c op alle netwerkapparatuur is uitgeschakeld.
- Verifieer met een bekende testoverdracht (bijvoorbeeld 100 MB) of de flow-collector het exacte volume weergeeft zonder dubbeltelling.
- Controleer of de collector-opslag en CPU-belasting op routers binnen de veilige grens (< 5% extra router-CPU) blijven.
---
id: ontwerp-capacity-forecasting-anomaly-detection
title: Proactieve capaciteitsprognose en afwijkingsdetectie inrichten
category: ontwerp
subcategory: Continuiteit
description: Ontwerpmethode om met trendanalyse, seizoenspatronen en anomaly detection tijdig capaciteitstekorten en sluimerende afwijkingen te voorspellen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Monitoring, Capaciteitsplanning, Observability]
tags: [capacity-forecasting, anomaly-detection, trendanalyse, seizoenspatronen, capaciteitsplanning, baseline, proactief, sre]
wp: [P2-K1-W1, B1-K2-W2]
related: [alertdrempels-baseline-hysterese-bepalen, ontwerp-golden-signals-red-use-methode, ontwerp-netwerk-observability-flow-netflow-sflow, ontwerp-monitoring-drempelwaarden-alertfatigue-voorkomen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Statische drempelwaarden (zoals "schijf > 85%") werken slecht voor snel groeiende of sterk schommelende workloads: bij een plotselinge groei ben je te laat, en bij een stabiele archiefschijf op 87% krijg je wekenlang onnodige meldingen. Met **capaciteitsprognose (forecasting)** en **afwijkingsdetectie (anomaly detection)** verschuif je van reactief brandjes blussen naar proactief bijsturen op basis van groeitrends en normaal gedrag.

## Ontwerpprincipes en afwegingen

Capaciteitsprognose kijkt weken tot maanden vooruit om te bepalen wanneer een resource (opslag, geheugen, licenties, IP-bereik) zijn grens bereikt, rekening houdend met levertijd (lead time) voor uitbreiding. Afwijkingsdetectie kijkt juist op korte termijn (minuten tot uren) of een metriek significant afwijkt van het verwachte dag- of weekpatroon.

| Techniek | Tijdshorizon | Geschikt voor | Beperkingen |
| --- | --- | --- | --- |
| Lineaire trend (`predict_linear`) | Dagen tot weken | Schijfruimte, databasegroei, logopslag | Negeert plotselinge sprongen of seizoenspieken |
| Seizoensgebonden baseline | Uren tot dagen | Webverkeer, inlogpieken, CPU-belasting | Vereist minimaal 2 tot 4 weken schone historie |
| Standaarddeviatie / Z-score | Minuten tot uren | Plotselinge daling in orders of verkeer | Gevoelig voor eenmalige uitschieters in historie |
| Gecombineerde headroom-toets | Kwartalen | Hardware-aanschaf, cloudbudget, N+1-marge | Vereist invoer vanuit businesskalender (campagnes) |

Zet **anomaly detection niet blind op een 24/7 spoedpager**. Een afwijking is vaak een vroeg waarschuwingssignaal (ticket of teamkanaal) en wordt pas een spoedalert als er ook gebruikersimpact (Golden Signals) of dreigende uitputting optreedt.

## Aanpak en sjabloon

Koppel elke capaciteitsprognose aan de werkelijke **levertijd (lead time)** van de uitbreiding. Cloud-opslag uitbreiden kost minuten (prognosehorizon 7 dagen), maar extra fysieke hypervisors bestellen en inbouwen kost al snel 6 tot 12 weken (prognosehorizon 90+ dagen).

```text safe
Ontwerpsjabloon Proactieve Capaciteitsprognose & Anomaly Detection
1. Resource-catalogus & Levertijd
   - Fysieke compute/storage : lead time 60 dagen -> waarschuw bij < 90 dagen headroom
   - Cloud-volumes / RDS     : lead time 1 dag    -> waarschuw bij < 14 dagen headroom
   - Licenties / IP-subnets  : lead time 14 dagen -> waarschuw bij < 30 dagen headroom

2. Prognoseregel (voorbeeld tijdreekslogica)
   - Bereken lineaire groei over laatste 14 dagen (uitfilteren van eenmalige pieken)
   - Trigger Ticket (P3): voorspelde bezetting > 90% binnen (lead_time x 1,5)
   - Trigger Alert  (P2): voorspelde bezetting > 95% binnen 48 uur

3. Afwijkingsdetectie (seizoenspatroon)
   - Vergelijk huidig 15-min gemiddelde met zelfde tijdstip afgelopen 4 weken
   - Bandbreedte: normaal = mediaan +/- 3x MAD (Median Absolute Deviation)
   - Routeer afwijking > 30 min naar teamkanaal; koppel aan Golden Signals voor paging
```

## Voorbeeld

Een regionale zorginstelling gebruikt een elektronisch patiëntendossier (EPD) op een on-premises virtualisatiecluster. Door digitalisering van röntgen- en wondfoto's groeide de SAN-opslag ongemerkt sneller dan de jaarlijkse begroting. Met geautomatiseerde 90-daagse forecasting werd het tekort 11 weken vóór uitputting gesignaleerd.

```text output
Capaciteitsrapportage & Anomaly Check (Zorginstelling, Q3)
Resource               | Huidig | Groei/mnd | Voorspeld 90% | Lead time | Status
-----------------------|--------|-----------|---------------|-----------|-------------
SAN-Tier1 (EPD-data)   |  74%   |  +6,2%    | Over 76 dagen | 45 dagen  | P3: Bestellen
Hypervisor RAM (N+1)   |  61%   |  +1,5%    | Over >180 dgn | 60 dagen  | Groen
DHCP-scope Wi-Fi Zorg  |  81%   |  +4,0%    | Over 68 dagen |  2 dagen  | Groen (check)

Anomaly-detectie (dinsdag 09:30):
- Inlogvolume EPD: 42% lager dan 4-weken dinsdagbaseline (buiten 3x MAD)
- Actie: melding in beheerkanaal -> ontdekte defecte SSO-koppeling bij 1 nevenlocatie
  18 minuten voordat de servicedesk de eerste telefonische melding kreeg.
```

## Veelvoorkomende fouten

- **Prognoses baseren op een te kort tijdvenster**: een lineaire voorspelling op basis van de laatste 2 uur tijdens een nachtelijke back-up voorspelt ten onrechte dat de schijf morgen vol zit.
- **N+1 redundantie vergeten in de capaciteitsgrens**: 85% belasting over drie hosts lijkt veilig, maar bij uitval van één host is de belasting 127% en valt het cluster alsnog om.
- **Business-evenementen niet meenemen**: een geplande aanmeldweek op een hogeschool of een grote zorgfusie staat niet in historische trends en moet handmatig als groeifactor worden ingevoerd.
- **Te gevoelige anomaly-alerts naar on-call sturen**: feestdagen en schoolvakanties wijken altijd af van de weekbaseline en veroorzaken onnodige alertmoeheid als er geen kalender- of impactfilter is.

## Controle achteraf

- Controleer of voor elke kritieke infrastructuurlaag zowel de maximale bruikbare capaciteit (inclusief N+1-marge) als de bestel-levertijd is vastgelegd.
- Verifieer of capaciteitsmeldingen ruim vóór de levertijd een ticket aanmaken in plaats van pas bij 95% bezetting te alarmeren.
- Evalueer elk kwartaal de voorspellingsnauwkeurigheid door eerdere prognoses naast het werkelijke verbruik te leggen.
---
id: ontwerp-dashboard-hierarchie-directie-beheer-dev
title: Dashboard-hiërarchie ontwerpen voor directie, servicedesk, systeembeheer en ontwikkelaars
category: ontwerp
subcategory: Documentatie
description: Ontwerpkader voor een gelaagde dashboard-hiërarchie waarin elke doelgroep direct de juiste stuur- en diagnose-informatie ziet zonder informatie-overload.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Monitoring, Observability, Rapportage]
tags: [dashboards, hierarchie, kpi, servicedesk, directie, systeembeheer, ontwikkelaars, visualisatie]
wp: [P2-K1-W1, P2-K1-W2]
related: [ontwerp-kpi-dashboard-beschikbaarheid-mttr-mtbf, ontwerp-golden-signals-red-use-methode, ontwerp-real-user-monitoring-rum-vs-synthetisch, monitoring-alerting-ontwerp]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel organisaties staan tientallen losse Grafana- of Power BI-dashboards door elkaar, vol met honderden grafieken die niemand nog begrijpt tijdens een storing. Met een **gelaagde dashboard-hiërarchie** ontwerp je per doelgroep precies het juiste abstractieniveau, met vaste drill-down paden van bedrijfsstatus tot diepe technische diagnose.

## Ontwerpprincipes en afwegingen

Een effectief dashboard beantwoordt binnen tien seconden één kernvraag voor één specifieke doelgroep. Vermijd het "alles-op-één-scherm"-antipatroon: een bestuurder heeft niets aan CPU-steal grafieken, en een ontwikkelaar kan geen oorzaak vinden met alleen een maandelijkse SLA-score.

| Laag | Doelgroep | Kernvraag | Typische metrieken | Verversing / Periode |
| --- | --- | --- | --- | --- |
| Laag 1: Executive | Directie, CIO, Product Owner | Halen we onze afspraken en waar moeten we investeren? | SLA/SLO-status, Error Budget, MTTR, incidenttrends, kosten | Dagelijks / Maand-kwartaal |
| Laag 2: Operatie | Servicedesk, NOC, Incidentmanager | Werken de diensten nu voor gebruikers? | Ketenstatus (rood/groen), synthetische checks, open P1/P2 | Real-time (15-60 sec) |
| Laag 3: Infrastructuur | Systeem- en netwerkbeheer | Waar zit het technische knelpunt in het platform? | USE-metrieken (CPU, RAM, disk, netwerk), clustergezondheid | Real-time (10-30 sec) |
| Laag 4: Applicatie | Ontwikkelaars, SRE | Welke dienst, query of release veroorzaakt de fout? | RED-metrieken, p99 latency, traces, foutlogs, deploy-markers | Real-time + vergelijk |

Zorg voor **visuele consistentie**: gebruik op alle lagen dezelfde kleuren (groen = gezond, oranje = waarschuwing, rood = storing), toon altijd de tijdzone (UTC of CET/CEST expliciet) en zet release-markers (verticale lijnen bij deployments) op laag 3 en 4 zodat correlatie tussen wijzigingen en storingen direct zichtbaar is.

## Aanpak en sjabloon

Ontwerp de hiërarchie top-down met klikbare **drill-down links**: een rode dienst op Laag 2 (Operatie) linkt rechtstreeks naar het bijbehorende applicatie- of infrastructuurdashboard op Laag 3/4 met behoud van het geselecteerde tijdsvenster en omgevingsfilter.

```text safe
Ontwerpsjabloon Dashboard-hiërarchie (max. 6-8 panelen per scherm)
1. Metadata (verplicht op elk dashboard)
   - Eigenaar-team, doelgroep, link naar runbook, tijdzone

2. Laag 1 - Directie & Governance (1 scherm per domein)
   - Panelen: SLO-naleving (30d), Error Budget resterend, MTTR-trend, top-3 storingsoorzaken
   - Drill-down: klik op domein -> Laag 2 Dienstoverzicht

3. Laag 2 - Servicedesk & Operatie (1 overzichtsscherm)
   - Panelen: status per kernapplicatie (synthetisch + Golden Signals), actieve storingen
   - Drill-down: klik op applicatie -> Laag 3 Infra of Laag 4 Applicatie

4. Laag 3 & 4 - Diagnose (Beheer & Ontwikkelaars)
   - Bovenste rij : samenvatting symptoom (RED / Golden Signals + deploy-markers)
   - Middelste rij: afhankelijkheden (database, cache, externe API's)
   - Onderste rij : onderliggende resources (USE) + directe link naar gefilterde logs/traces
```

## Voorbeeld

Een Nederlandse hogeschool (22.000 studenten) had 64 ad-hoc dashboards zonder eigenaar. Tijdens een inschrijvingsstoring duurde het 35 minuten voordat de servicedesk en systeembeheerders naar dezelfde grafieken keken. Na herontwerp naar vier vaste lagen werd het aantal productie-dashboards teruggebracht naar 14 gestandaardiseerde schermen.

```text output
Dashboard-structuur Hogeschool (van 64 losse schermen naar 14 gestandaardiseerd)
Laag 1 (Bestuur/IT-mgmt) : 1x Kwartaal- & SLO-overzicht Onderwijsketens
Laag 2 (Servicedesk)     : 1x Live Ketenstatus (Rooster, Toetsing, Portaal, Wi-Fi)
Laag 3 (Systeembeheer)   : 6x Platformdashboards (VMware, Storage, Netwerk, AD, DB, K8s)
Laag 4 (Ontwikkelaars)   : 6x Applicatiedashboards (RED + deploy-markers + trace-link)

Effect na invoering:
- Servicedesk herkent binnen 2 minuten of een melding ketenbreed of lokaal is
- Elke alert in het incidentkanaal bevat een directe link naar het juiste Laag 3/4-scherm
- Gemiddelde diagnose-tijd bij P1/P2-storingen gedaald van 35 naar 9 minuten
```

## Veelvoorkomende fouten

- **Dashboards gebruiken als vervanging voor alarmering**: niemand kan 24/7 naar een muurscherm staren; dashboards zijn voor analyse en overzicht, alerts roepen actie af.
- **Te veel panelen en dubbele grafieken op één pagina**: meer dan 10 tot 12 grafieken op één scherm vertraagt de browser, belast de database en leidt af van de kernoorzaak.
- **Geen eigenaar of opschoonbeleid vastleggen**: onbeheerde test-dashboards blijven jarenlang staan met kapotte queries en ondermijnen het vertrouwen in de monitoring.
- **Geen context of eenheden tonen**: een grafiek met "waarde 450" zonder eenheid (ms, req/s of MB) en zonder drempellijn is tijdens stressvolle incidenten onbruikbaar.

## Controle achteraf

- Controleer of elk dashboard een duidelijke doelgroep, eigenaar en link naar het bijbehorende runbook heeft.
- Test tijdens een oefenincident of een medewerker binnen drie klikken van het overzichtsscherm (Laag 2) naar de onderliggende oorzaak (Laag 3/4) navigeert.
- Verifieer dat elke kritieke alert direct een klikbare link bevat naar het relevante diagnose-dashboard met het juiste tijdsvenster.
