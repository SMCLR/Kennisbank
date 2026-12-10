---
id: appdb-obs-prometheus-exporters-databases
title: Databases monitoren met Prometheus postgres_exporter, mysqld_exporter en redis_exporter
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je PostgreSQL, MySQL/MariaDB en Redis realtime monitort door Prometheus-exporters veilig met minimale leesrechten te configureren en te scrapen.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Prometheus, postgres_exporter, mysqld_exporter, redis_exporter]
tags: [prometheus, exporters, postgres_exporter, mysqld_exporter, redis_exporter, monitoring, metrics, promql, databases]
wp: [P2-K1-W3, B1-K3-W2]
related: [database-monitoring-belangrijkste-kpi-metrics, database-monitoring-basis-checklist, appdb-obs-nginx-stub-status-access-log-analyse]
status: practice
errorcodes: []
source: Prometheus Documentation | https://prometheus.io/docs/instrumenting/exporters/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door database-specifieke Prometheus-exporters in te zetten verzamel je gestandaardiseerde tijdreeksmetrics over verbindingen, cache-hitratio's, replicatievertraging en geheugengebruik. Zo signaleer je capaciteitsknelpunten en trage databases voordat applicaties fouten teruggeven.

## Werking en kernbegrippen

Prometheus werkt volgens een pull-model: de Prometheus-server haalt periodiek metrics op via een HTTP-endpoint (`/metrics`). Omdat PostgreSQL, MySQL en Redis standaard geen Prometheus-formaat aanbieden, draait er per engine een lichtgewicht exporter naast de database of als aparte container. Deze exporter voert met een eigen monitoring-account alleen-lezen queries uit en vertaalt de uitkomst naar Prometheus-metrics.

| Exporter | Standaardpoort | Belangrijke metrics | Vereiste database-rechten |
| --- | --- | --- | --- |
| `postgres_exporter` | `9187` | `pg_stat_database_blks_hit`, `pg_stat_activity_count`, `pg_replication_lag` | Rol `pg_monitor` |
| `mysqld_exporter` | `9104` | `mysql_global_status_threads_connected`, `mysql_global_status_innodb_buffer_pool_reads`, `mysql_slave_status_seconds_behind_master` | `PROCESS`, `REPLICATION CLIENT`, `SELECT` op `performance_schema` |
| `redis_exporter` | `9121` | `redis_memory_used_bytes`, `redis_evicted_keys_total`, `redis_connected_clients` | ACL-gebruiker met `+@read` en `+info` (zonder schrijfrechten) |

## Configuratie en commando's

Maak eerst per database een toegewijd monitoring-account aan volgens het principe van minimale rechten.

```sql admin
-- PostgreSQL: monitoring-rol met pg_monitor
CREATE USER prometheus_exporter WITH PASSWORD '<sterk-wachtwoord>';
GRANT pg_monitor TO prometheus_exporter;

-- MySQL / MariaDB: beperkte leesrechten voor mysqld_exporter
CREATE USER 'exporter'@'127.0.0.1' IDENTIFIED BY '<sterk-wachtwoord>' WITH MAX_USER_CONNECTIONS 3;
GRANT PROCESS, REPLICATION CLIENT, SELECT ON performance_schema.* TO 'exporter'@'127.0.0.1';
FLUSH PRIVILEGES;
```

Start de exporters via Docker Compose of als systemd-service en bind de luisterpoort bij voorkeur op het interne beheernetwerk.

```yaml change
services:
  postgres_exporter:
    image: prometheuscommunity/postgres-exporter:v0.15.0
    environment:
      DATA_SOURCE_NAME: "postgresql://prometheus_exporter:<sterk-wachtwoord>@postgres:5432/appdb?sslmode=require"
    ports:
      - "127.0.0.1:9187:9187"

  mysqld_exporter:
    image: prom/mysqld-exporter:v0.15.1
    command:
      - "--mysqld.address=mysql:3306"
      - "--mysqld.username=exporter"
    environment:
      MYSQLD_EXPORTER_PASSWORD: "<sterk-wachtwoord>"
    ports:
      - "127.0.0.1:9104:9104"

  redis_exporter:
    image: oliver006/redis_exporter:v1.62.0
    environment:
      REDIS_ADDR: "redis://redis:6379"
      REDIS_PASSWORD: "<sterk-wachtwoord>"
    ports:
      - "127.0.0.1:9121:9121"
```

Voeg de scrape-jobs toe aan `prometheus.yml` en herlaad Prometheus.

```yaml change
scrape_configs:
  - job_name: "postgres"
    scrape_interval: 15s
    static_configs:
      - targets: ["10.20.0.10:9187"]
  - job_name: "mysql"
    scrape_interval: 15s
    static_configs:
      - targets: ["10.20.0.11:9104"]
  - job_name: "redis"
    scrape_interval: 15s
    static_configs:
      - targets: ["10.20.0.12:9121"]
```

## Voorbeeld

Een korte inspectie met `curl` op de `postgres_exporter` laat direct zien of de verbinding werkt en of metrics binnenkomen.

```text output
# HELP pg_up Whether the last scrape of metrics from PostgreSQL was able to connect to the server (1 for yes, 0 for no).
# TYPE pg_up gauge
pg_up 1
# HELP pg_stat_activity_count number of connections in this state
# TYPE pg_stat_activity_count gauge
pg_stat_activity_count{datname="appdb",state="active"} 6
pg_stat_activity_count{datname="appdb",state="idle"} 24
pg_stat_activity_count{datname="appdb",state="idle in transaction"} 1
```

De metric `pg_up 1` bevestigt dat de exporter succesvol verbinding maakt. In Prometheus kun je daarna direct alarmeren wanneer `pg_up == 0`, `mysql_up == 0` of `redis_up == 0`.

## Veelvoorkomende fouten

- De exporter draaien met een superuser-account (`postgres` of `root`), waardoor een gecompromitteerde monitoringcontainer volledige schrijf- en beheerrechten heeft op de database.
- Poorten `9187`, `9104` of `9121` op `0.0.0.0` blootstellen zonder firewallregel, waardoor interne database-statistieken en tabelnamen onversleuteld opvraagbaar zijn.
- Te korte `scrape_interval` (bijvoorbeeld `2s`) combineren met zware custom queries in `postgres_exporter`, wat extra CPU- en lockbelasting op de database veroorzaakt.
- Vergeten om `MAX_USER_CONNECTIONS` op het MySQL-monitoringaccount in te stellen, waardoor een hangende exporter extra verbindingen kan opbouwen.

## Controle achteraf

Controleer op de exporter-host of het `/metrics`-endpoint antwoordt en verifieer in Prometheus of alle targets de status `UP` hebben.

```bash safe
curl -s http://127.0.0.1:9187/metrics | grep -E "^(pg_up|pg_stat_activity_count)"
curl -s http://127.0.0.1:9104/metrics | grep -E "^(mysql_up|mysql_global_status_threads_connected)"
curl -s http://127.0.0.1:9121/metrics | grep -E "^(redis_up|redis_memory_used_bytes)"
```

---
id: appdb-obs-loki-promtail-applicatielogs
title: Applicatielogs centraal verzamelen en doorzoeken met Grafana Loki, Alloy/Promtail en LogQL
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je gestructureerde applicatielogs centraal verzamelt met Grafana Alloy of Promtail, opslaat in Grafana Loki en efficiënt filtert met LogQL.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Grafana Loki, Grafana Alloy, Promtail, LogQL]
tags: [loki, promtail, grafana-alloy, logql, logging, observability, applicatielogs, json-logs, troubleshooting]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-logging-json-structured-logs, appdb-obs-jaeger-tempo-distributed-tracing, appdb-obs-sentry-error-tracking-sourcemaps]
status: practice
errorcodes: []
source: Grafana Loki Documentation | https://grafana.com/docs/loki/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Grafana Loki verzamel je applicatielogs van alle servers en containers op één centrale plek zonder zware full-text indexen te hoeven onderhouden. Met LogQL filter je tijdens een storing binnen enkele seconden op foutmeldingen, HTTP-statuscodes of specifieke request-ID's.

## Werking en kernbegrippen

In tegenstelling tot Elasticsearch indexeert Loki alleen een kleine set metadata-labels (zoals `app`, `env` en `namespace`) en slaat het de eigenlijke logregels gecomprimeerd in chunks op. Een log-agent op de host — voorheen vaak Promtail, inmiddels opgevolgd door Grafana Alloy — leest logbestanden of container-stdout uit en verstuurt deze via HTTP naar Loki.

| Onderdeel | Functie | Aandachtspunt in productie |
| --- | --- | --- |
| Grafana Alloy / Promtail | Leest logbestanden of Docker/systemd-journal en plakt labels | Voeg nooit hoge-kardinaliteit velden (zoals `user_id` of `request_id`) toe als label |
| Loki Distributor / Ingester | Ontvangt streams, buffert en schrijft chunks naar object storage | Bewaak `max_streams_per_user` en geheugengebruik van ingesters |
| LogQL Stream Selector | Kiest logstreams op basis van labels, bijv. `{app="orders-api"}` | Beperk het zoekbereik altijd eerst op labels voordat je de tekst parset |
| LogQL Pipeline | Filtert en parset logregels met `\|=`, `\| json` en `\| line_format` | Zet tekstfilters (`\|= "error"`) vóór dure parsers zoals `\| json` |

## Configuratie en commando's

Hieronder staat een minimale configuratie voor Grafana Alloy (`config.alloy`) om JSON-applicatielogs van schijf te lezen en naar Loki te sturen.

```hcl change
local.file_match "app_logs" {
  path_targets = [{
    __path__ = "/var/log/orders-api/*.log",
    app      = "orders-api",
    env      = "production",
  }]
}

loki.source.file "app_scrape" {
  targets    = local.file_match.app_logs.targets
  forward_to = [loki.write.central_loki.receiver]
}

loki.write "central_loki" {
  endpoint {
    url = "http://loki.internal:3100/loki/api/v1/push"
  }
}
```

Gebruik je nog Promtail op bestaande servers, dan ziet een gelijkwaardige scrape-configuratie in `promtail-config.yaml` er zo uit:

```yaml change
clients:
  - url: http://loki.internal:3100/loki/api/v1/push

scrape_configs:
  - job_name: orders-api
    static_configs:
      - targets: [localhost]
        labels:
          app: orders-api
          env: production
          __path__: /var/log/orders-api/*.log
```

Met `logcli` of in Grafana Explore doorzoek je de logs met LogQL en bereken je direct foutpercentages over tijd.

```bash safe
# Alle JSON-fouten met HTTP 5xx voor orders-api ophalen
logcli query --addr="http://loki.internal:3100" \
  '{app="orders-api", env="production"} |= "500" | json | status >= 500'

# Aantal foutmeldingen per minuut tellen als metric query
logcli query --addr="http://loki.internal:3100" \
  'sum by (service) (rate({env="production"} |= "ERROR" [5m]))'
```

## Voorbeeld

Uitvoer van een LogQL-query op gestructureerde JSON-logs tijdens een database-storing:

```text output
2026-12-09T14:22:01Z {app="orders-api", env="production"} {"ts":"2026-12-09T14:22:01.114Z","level":"ERROR","service":"orders-api","trace_id":"4bf92f3577b34da6","status":503,"msg":"database connection pool exhausted","duration_ms":30012}
2026-12-09T14:22:03Z {app="orders-api", env="production"} {"ts":"2026-12-09T14:22:03.402Z","level":"ERROR","service":"orders-api","trace_id":"7cd18a9021f48be2","status":503,"msg":"database connection pool exhausted","duration_ms":30008}
```

Doordat `trace_id` in de JSON-body staat (en niet als label), blijft de Loki-index klein terwijl je via `| json | trace_id="4bf92f3577b34da6"` toch direct de volledige aanvraag kunt volgen.

## Veelvoorkomende fouten

- Velden met veel unieke waarden zoals `ip`, `user_id` of `trace_id` als Loki-label configureren, wat leidt tot label-explosie, trage queries en foutmeldingen over `maximum active stream limit exceeded`.
- Multiline stacktraces (zoals Java- of Python-exceptions) niet samenvoegen in Alloy/Promtail, waardoor elke regel van een stacktrace als losse logregel wordt opgeslagen.
- Vergeten om een `positions`-bestand of persistente data-directory voor Alloy/Promtail te monteren in containers, zodat na elke herstart alle logs opnieuw worden verzonden.
- In LogQL eerst `| json` uitvoeren op miljoenen regels en pas daarna op tekst filteren, waardoor de query onnodig veel CPU kost en een timeout geeft.

## Controle achteraf

Controleer de status van het Loki-endpoint en verifieer of de labels van je applicatie daadwerkelijk binnenkomen.

```bash safe
curl -s http://loki.internal:3100/ready
curl -s "http://loki.internal:3100/loki/api/v1/label/app/values"
```

---
id: appdb-obs-sentry-error-tracking-sourcemaps
title: Fouten en exceptions in productie opvangen en groeperen met Sentry (zelf-gehost of cloud)
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je runtime-exceptions uit backend- en frontend-applicaties automatisch opvangt, groepeert en leesbaar maakt met Sentry releases en source maps.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Sentry, Source Maps, Node.js, Python]
tags: [sentry, error-tracking, exceptions, sourcemaps, releases, observability, debugging, frontend, backend]
wp: [B1-K3-W1, P2-K1-W3]
related: [applicatie-logging-json-structured-logs, appdb-obs-loki-promtail-applicatielogs, applicatie-troubleshooting-diagnosepad]
status: practice
errorcodes: []
source: Sentry Documentation | https://docs.sentry.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Sentry worden onafgehandelde exceptions en foutmeldingen in productie automatisch voorzien van stacktraces, breadcrumbs en omgevingscontext. Door releases en source maps goed te koppelen zie je direct welke deployment een regressie veroorzaakte en op welke exacte regel broncode de fout optrad.

## Werking en kernbegrippen

Een Sentry SDK draait in je applicatie (bijvoorbeeld Node.js, Python, .NET, Java of browser-JavaScript) en verstuurt fout-events asynchroon naar een DSN-endpoint (Sentry Cloud of een zelf-gehoste Sentry-instantie). Sentry groepeert identieke stacktraces via fingerprinting tot één Issue, zodat je geen duizenden losse meldingen krijgt bij één bug. Voor geminificeerde JavaScript-bundles zijn source maps nodig om cryptische bundelposities (`app.min.js:1:48219`) terug te vertalen naar originele TypeScript- of JavaScript-regels.

| Concept | Beschrijving | Praktisch nut |
| --- | --- | --- |
| DSN (Data Source Name) | URL met project-ID en publieke sleutel waarnaar de SDK events stuurt | Scheidt fouten per applicatie of omgeving |
| Release | Versie-aanduiding (bijv. Git-SHA of `orders-web@2.14.0`) | Koppelt nieuwe fouten en source maps aan exacte deployments |
| Source Maps (`.js.map`) | Vertaaltabel van geminificeerde code naar originele broncode | Maakt frontend-stacktraces direct leesbaar zonder `.map`-bestanden publiek te hosten |
| Breadcrumbs | Chronologische sporen vóór een crash (HTTP-calls, clicks, DB-queries) | Laat zien wat de gebruiker of server vlak voor de fout deed |
| Data Scrubbing | Filterregels die wachtwoorden, tokens en PII verwijderen vóór opslag | Voorkomt dat gevoelige persoonsgegevens in foutmeldingen belanden |

## Configuratie en commando's

Initialiseer de Sentry SDK in een Node.js-applicatie met expliciete `release`, `environment` en een `beforeSend`-hook om gevoelige headers weg te filteren.

```javascript change
const Sentry = require("@sentry/node");

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV || "production",
  release: process.env.APP_RELEASE || "orders-api@2.14.0",
  tracesSampleRate: 0.1,
  beforeSend(event) {
    if (event.request && event.request.headers) {
      delete event.request.headers.authorization;
      delete event.request.headers.cookie;
    }
    return event;
  },
});
```

Upload tijdens de CI/CD-build de gegenereerde source maps met `sentry-cli` naar Sentry en verwijder de `.map`-bestanden daarna uit de publieke webserver-map.

```bash change
export SENTRY_URL="https://sentry.example.internal"
export SENTRY_ORG="ops-team"
export SENTRY_PROJECT="orders-web"
export SENTRY_AUTH_TOKEN="<ci-auth-token>"
RELEASE="orders-web@2.14.0"

sentry-cli releases new "$RELEASE"
sentry-cli sourcemaps inject ./dist
sentry-cli sourcemaps upload --release "$RELEASE" ./dist
sentry-cli releases finalize "$RELEASE"

# Voorkom dat publieke bezoekers source maps kunnen downloaden
find ./dist -name "*.map" -delete
```

## Voorbeeld

Zonder en met correct geüploade source maps zie je een groot verschil in de stacktrace binnen een Sentry-issue:

```text output
# Zonder source maps:
TypeError: Cannot read properties of undefined (reading 'total')
  at u (app.4e91c2.min.js:1:48219)
  at HTMLButtonElement.<anonymous> (app.4e91c2.min.js:1:12044)

# Met source maps (release orders-web@2.14.0):
TypeError: Cannot read properties of undefined (reading 'total')
  at calculateCheckoutTotal (src/checkout/pricing.ts:84:27)
  at onConfirmOrderClick (src/checkout/CheckoutForm.tsx:142:9)
```

Met de leesbare stacktrace en gekoppelde release weet het ontwikkelteam direct welk bestand, welke regel en welke commit het probleem veroorzaakte.

## Veelvoorkomende fouten

- De `release`-waarde tijdens `sentry-cli sourcemaps upload` laten afwijken van de `release`-waarde in `Sentry.init()`, waardoor Sentry de source maps niet matcht met binnenkomende events.
- `tracesSampleRate: 1.0` in een drukke productieomgeving aanzetten, wat het event-quotum snel uitput en extra netwerkverkeer genereert.
- Source map-bestanden (`.js.map`) op de publieke webserver laten staan, waardoor iedereen de volledige frontend-broncode kan uitlezen.
- Geen data scrubbing of `beforeSend`-filter instellen, waardoor sessiecookies, JWT-tokens of klantinformatie in Sentry worden opgeslagen.

## Controle achteraf

Verifieer met `sentry-cli` of de release en source map-artefacten aanwezig zijn en stuur vanuit een testomgeving een gecontroleerde testfout om de verwerking en notificaties te testen.

```bash safe
sentry-cli releases list --org ops-team --project orders-web
sentry-cli releases files "orders-web@2.14.0" list --org ops-team --project orders-web
```

---
id: appdb-obs-k6-locust-loadtesting-apis
title: Webapplicaties en REST API's stresstesten met Grafana k6 en Locust
category: applicaties-databases
subcategory: API en Integratie
description: Legt uit hoe je realistische belasting- en stresstests op REST API's uitvoert met Grafana k6 en Locust en hoe je p95-latentie, throughput en foutpercentages beoordeelt.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Grafana k6, Locust, REST API, Performance Testing]
tags: [k6, locust, loadtesting, stresstesten, performance, p95, latentie, api-testing, capaciteitsplanning]
wp: [P2-K1-W1, P2-K1-W3]
related: [api-health-check-monitoring-endpoint, database-connection-pool-uitputting-diagnose, appdb-obs-thread-pool-starvation-async]
status: practice
errorcodes: []
source: Grafana k6 Documentation | https://grafana.com/docs/k6/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met gecontroleerde load- en stresstests meet je vooraf hoeveel gelijktijdige gebruikers een webapplicatie of REST API aankan voordat responstijden oplopen of fouten ontstaan. Zo valideer je schaalinstellingen, database-connection pools en timeouts voordat een piekmoment in productie plaatsvindt.

## Werking en kernbegrippen

Zowel Grafana k6 (geschreven in Go, testscripts in JavaScript) als Locust (geschreven in Python) simuleren virtuele gebruikers (VU's) die HTTP-verzoeken sturen met configureerbare opbouwfases en wachttijden (think time). Belangrijk is om niet alleen naar gemiddelde responstijden te kijken, maar vooral naar percentielen zoals `p95` en `p99`, omdat gemiddelden korte maar ernstige uitschieters maskeren.

| Testtype | Doel | Typisch belastingprofiel |
| --- | --- | --- |
| Smoke test | Controleren of testscript en API-endpoints werken | 1 tot 5 VU's gedurende 1 minuut |
| Load test | Valideren van prestaties bij verwachte piekbelasting | Geleidelijk opbouwen naar normaal piekverkeer en 15-30 min vasthouden |
| Stress test | Breekpunt en degradatiegedrag (timeouts, 503) vinden | Stapsgewijs verhogen boven piekbelasting tot foutdrempel wordt overschreden |
| Spike test | Gedrag bij plotselinge verkeerspiek en herstel testen | In enkele seconden opschalen naar 5x-10x verkeer en weer terug |
| Soak test | Geheugenlekken en connectielekken opsporen | Gemiddelde belasting gedurende 4 tot 24 uur aanhouden |

## Configuratie en commando's

Een k6-script (`loadtest-orders.js`) met opbouwfases (`stages`) en harde slaagdrempels (`thresholds`) die automatisch een non-zero exitcode geven in CI/CD bij overschrijding:

```javascript change
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "1m", target: 50 },
    { duration: "3m", target: 50 },
    { duration: "1m", target: 150 },
    { duration: "1m", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<400", "p(99)<800"],
  },
};

export default function () {
  const res = http.get("https://staging-api.example.internal/v1/orders?limit=20", {
    headers: { Authorization: `Bearer ${__ENV.API_TOKEN}` },
  });
  check(res, {
    "status is 200": (r) => r.status === 200,
    "body bevat items": (r) => r.body && r.body.includes("items"),
  });
  sleep(1);
}
```

Voer de k6-test uit vanaf een aparte loadgenerator-machine (niet op dezelfde host als de API):

```bash safe
API_TOKEN="<staging-test-token>" k6 run loadtest-orders.js
```

Wil je scenario's liever in Python schrijven, dan biedt Locust een vergelijkbaar model (`locustfile.py`):

```python change
from locust import HttpUser, task, between

class OrdersApiUser(HttpUser):
    wait_time = between(0.5, 1.5)

    @task(3)
    def list_orders(self):
        self.client.get("/v1/orders?limit=20", name="/v1/orders")

    @task(1)
    def health_check(self):
        self.client.get("/healthz")
```

Start Locust in headless-modus voor geautomatiseerde tests:

```bash safe
locust -f locustfile.py --headless -u 100 -r 10 --run-time 5m --host https://staging-api.example.internal
```

## Voorbeeld

Samenvatting van een uitgevoerde k6-test waarin alle checks en thresholds zijn gehaald:

```text output
     ✓ status is 200
     ✓ body bevat items

     checks.........................: 100.00% ✓ 41280     ✗ 0
     http_req_duration..............: avg=118.42ms min=14.2ms med=96.1ms max=642.8ms p(90)=214.5ms p(95)=289.3ms
       { expected_response:true }...: avg=118.42ms min=14.2ms med=96.1ms max=642.8ms p(90)=214.5ms p(95)=289.3ms
     ✓ http_req_failed..............: 0.00%   ✓ 0         ✗ 20640
     http_reqs......................: 20640   57.31/s
     vus............................: 150     min=1       max=150
```

De `p(95)` blijft met `289.3ms` ruim onder de ingestelde grens van `400ms` bij 150 gelijktijdige gebruikers en `0.00%` fouten.

## Veelvoorkomende fouten

- Loadtests uitvoeren tegen een lege of veel kleinere testdatabase dan productie, waardoor queryplannen en indexscans onrealistisch snel lijken.
- Geen `sleep()` of `wait_time` opnemen in gebruikersscenario's, waardoor 50 VU's zich gedragen als een onrealistische DDoS-aanval in plaats van gebruikersverkeer.
- De loadgenerator zelf tegen zijn CPU-, netwerk- of file-descriptor-limiet laten aanlopen (`EMFILE`), waardoor je de beperking van de testclient meet in plaats van de API.
- Testen op productie zonder akkoord en zonder rate-limits of WAF-uitzonderingen, wat echte gebruikers verstoort of het test-IP direct blokkeert.

## Controle achteraf

Correleer de tijdstempels van de loadtest altijd met de servermetrics (CPU, geheugen, database-connections en garbage collection) op de applicatie- en databaseserver om te zien welke laag als eerste verzadigd raakt.

```bash safe
# Controleer tijdens of direct na de test de lokale socket-status op de loadgenerator
ss -s
```

---
id: appdb-obs-jaeger-tempo-distributed-tracing
title: Trage microservice-ketens analyseren met Jaeger of Grafana Tempo traces en spans
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je met OpenTelemetry, Jaeger of Grafana Tempo end-to-end traces verzamelt en via waterfall-weergaven de exacte trage span in een microservice-keten opspoort.
kind: procedure
platform: Linux / Docker
difficulty: gevorderd
tech: [OpenTelemetry, Jaeger, Grafana Tempo, OTLP]
tags: [distributed-tracing, jaeger, tempo, opentelemetry, otlp, spans, traces, latentie, microservices]
wp: [B1-K3-W1, P2-K1-W3]
related: [applicatie-apm-distributed-tracing-basisconcept, appdb-obs-loki-promtail-applicatielogs, appdb-obs-thread-pool-starvation-async]
status: practice
errorcodes: []
source: OpenTelemetry Documentation | https://opentelemetry.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer één gebruikersaanvraag langs een API-gateway, meerdere microservices en een database loopt, laten losse servermetrics niet zien waar de wachttijd ontstaat. Met distributed tracing in Jaeger of Grafana Tempo volg je één verzoek over alle services heen en zie je op milliseconden nauwkeurig welke aanroep of SQL-query de vertraging veroorzaakt.

## Werking en kernbegrippen

Bij binnenkomst van een verzoek kent de eerste service een unieke `trace_id` toe en geeft deze via de W3C-HTTP-header `traceparent` door aan elke downstream-service. Elke stap binnen dat verzoek — zoals een HTTP-call, cache-lookup of database-query — wordt vastgelegd als een `span` met een eigen `span_id`, `parent_span_id`, starttijd, duur en attributen. Applicaties sturen spans via OTLP (gRPC poort `4317` of HTTP poort `4318`) naar de OpenTelemetry Collector, die ze doorstuurt naar Jaeger of Grafana Tempo.

| Begrip | Betekenis | Waar let je op bij analyse? |
| --- | --- | --- |
| Trace | Volledige keten van één eind-tot-eind verzoek met één `trace_id` | Totale duur en status (`ERROR` of `OK`) |
| Span | Eén afzonderlijke bewerking binnen een trace (HTTP, SQL, gRPC) | Eigen uitvoertijd versus wachttijd op child-spans |
| Context Propagation | Doorgeven van `traceparent` over HTTP- of message-headers | Zonder propagatie breekt een trace op in losse fragmenten |
| Head-based Sampling | Vooraf beslissen welk percentage traces wordt opgeslagen (bijv. 10%) | Laag geheugengebruik, maar mist mogelijk zeldzame fouten |
| Tail-based Sampling | Collector bewaart alle fout- en trage traces, steekproef van normale | Vereist voldoende geheugen in de Collector, maar vangt 100% van de incidenten |

## Configuratie en commando's

Configureer een OpenTelemetry Collector (`otel-collector-config.yaml`) die OTLP-traces ontvangt, batcht en doorstuurt naar Grafana Tempo of Jaeger.

```yaml change
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  batch:
    timeout: 5s
    send_batch_size: 1024

exporters:
  otlp/tempo:
    endpoint: tempo.internal:4317
    tls:
      insecure: false

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [batch]
      exporters: [otlp/tempo]
```

Stel in de applicatie-omgeving de standaard OpenTelemetry omgevingsvariabelen in zodat auto-instrumentatie (zoals Java agent, .NET of Node.js) direct spans verstuurt zonder codewijzigingen per endpoint:

```bash change
export OTEL_SERVICE_NAME="orders-api"
export OTEL_EXPORTER_OTLP_ENDPOINT="http://otel-collector.internal:4318"
export OTEL_EXPORTER_OTLP_PROTOCOL="http/protobuf"
export OTEL_TRACES_SAMPLER="parentbased_traceidratio"
export OTEL_TRACES_SAMPLER_ARG="0.1"
```

## Voorbeeld

Een tekstuele weergave van een trace-waterfall uit Jaeger of Grafana Tempo maakt een N+1 database-queryprobleem direct zichtbaar:

```text output
Trace ID: 4bf92f3577b34da6a3ce929d0e0e4736   Total Duration: 1842ms
├─ [api-gateway]     GET /v1/orders/8821                    1842ms  (HTTP 200)
│  └─ [orders-api]   OrderController.getOrder               1819ms
│     ├─ [postgres]  SELECT * FROM orders WHERE id = $1        4ms
│     ├─ [inventory] GET /internal/stock?sku=A101            185ms
│     ├─ [inventory] GET /internal/stock?sku=A102            192ms
│     ├─ [inventory] GET /internal/stock?sku=A103            189ms
│     └─ ... (6 vergelijkbare sequentiële calls)            1241ms
```

De waterfall toont dat niet de database traag is (`4ms`), maar dat `orders-api` negen keer achter elkaar synchroon de `inventory`-service aanroept in plaats van één batch-request te sturen.

## Veelvoorkomende fouten

- De `traceparent`-header niet doorgeven in custom HTTP-clients of message brokers (zoals RabbitMQ/Kafka), waardoor elke microservice een nieuwe losse trace start.
- Geen `batch`-processor in de OpenTelemetry Collector gebruiken, wat bij hoog verkeer leidt tot veel kleine netwerkpakketten en verlies van spans.
- Volledige SQL-parameters of klantgegevens in span-attributen loggen zonder filtering, wat privacyrisico's oplevert.
- 100% van alle traces opslaan op een drukke productieomgeving zonder retentiebeleid, waardoor de opslag van Tempo of Jaeger snel volloopt.

## Controle achteraf

Controleer of de OpenTelemetry Collector spans ontvangt en exporteert zonder geweigerde batches, en zoek één bekende `trace_id` op in Jaeger of Grafana Explore.

```bash safe
# Interne health- en Prometheus-metrics van de OpenTelemetry Collector controleren
curl -s http://127.0.0.1:8888/metrics | grep -E "otelcol_(receiver_accepted|exporter_sent|exporter_send_failed)_spans"
```

---
id: appdb-obs-nginx-stub-status-access-log-analyse
title: Nginx prestaties en foutpieken live analyseren met GoAccess, stub_status en $upstream_response_time
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je Nginx-verbindingsstatistieken met stub_status uitleest, upstream-vertragingen logt met $upstream_response_time en access-logs live analyseert met GoAccess.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Nginx, GoAccess, ngx_http_stub_status_module, Access Logs]
tags: [nginx, goaccess, stub_status, upstream_response_time, access-log, reverse-proxy, troubleshooting, latency, webservers]
wp: [B1-K3-W1, B1-K3-W2]
related: [appdb-obs-prometheus-exporters-databases, appdb-obs-file-descriptors-ulimit-too-many-open, applicatie-troubleshooting-diagnosepad]
status: practice
errorcodes: []
source: Nginx Documentation | https://nginx.org/en/docs/http/ngx_http_stub_status_module.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een webapplicatie achter Nginx traag reageert of HTTP 502/504-fouten geeft, moet je snel onderscheid maken tussen een trage clientverbinding, een overbelaste Nginx-proxy en een trage backend-applicatie. Met `stub_status`, uitgebreide timing-variabelen in de access-log en GoAccess lokaliseer je foutpieken en trage endpoints binnen enkele minuten.

## Werking en kernbegrippen

Standaard logt Nginx in het `combined`-formaat geen responstijden of upstream-adressen. Door een eigen `log_format` te definiëren met `$request_time`, `$upstream_response_time` en `$upstream_status` zie je direct of de vertraging bij de client of bij de backend ligt. Daarnaast geeft de ingebouwde module `ngx_http_stub_status_module` live inzicht in actieve verbindingen en wachtrijen.

| Variabele of metric | Betekenis | Diagnose-aanwijzing |
| --- | --- | --- |
| `$request_time` | Totale tijd vanaf eerste byte van client tot laatste byte verzonden | Hoog terwijl `$upstream_response_time` laag is wijst op trage clients of grote downloads |
| `$upstream_response_time` | Tijd die de backend (app-server of PHP-FPM) nodig had voor het antwoord | Hoog wijst direct op een trage backend-applicatie of database |
| `$upstream_connect_time` | Tijd om TCP-verbinding naar de backend op te zetten | Hoog wijst op netwerkvertraging of volle listen-backlog op de backend |
| `Active connections` (`stub_status`) | Totaal aantal open clientverbindingen inclusief keep-alive | Nadert `worker_connections` bij hoge gelijktijdigheid |
| `Reading` / `Writing` / `Waiting` | Verbindingen in leesfase, schrijffase of idle keep-alive | Sterk oplopende `Writing` duidt vaak op trage upstreams of langzame clients |

## Configuratie en commando's

Breid het `http`-blok in `/etc/nginx/nginx.conf` uit met een timing-logformaat en activeer `stub_status` uitsluitend op `127.0.0.1`.

```nginx change
http {
    log_format upstream_timing '$remote_addr - $remote_user [$time_local] '
                               '"$request" $status $body_bytes_sent '
                               'rt=$request_time uct=$upstream_connect_time '
                               'urt=$upstream_response_time us=$upstream_status '
                               'ua="$upstream_addr"';

    access_log /var/log/nginx/access.log upstream_timing;

    server {
        listen 127.0.0.1:8080;
        server_name localhost;

        location = /nginx_status {
            stub_status;
            allow 127.0.0.1;
            deny all;
            access_log off;
        }
    }
}
```

Test de configuratie en herlaad Nginx zonder actieve verbindingen te verbreken:

```bash change
sudo nginx -t
sudo systemctl reload nginx
```

Analyseer vervolgens live de access-logs met GoAccess in de terminal of filter de traagste upstream-verzoeken direct met `awk`:

```bash safe
# Live interactief dashboard in de terminal met GoAccess
goaccess /var/log/nginx/access.log --log-format=COMBINED

# Top 10 langzaamste upstream-requests (urt > 1.0 seconde) uit het uitgebreide logformaat
awk '{for(i=1;i<=NF;i++) if($i ~ /^urt=/){split($i,a,"="); if(a[2]+0 > 1.0) print a[2], $7, $9}}' \
  /var/log/nginx/access.log | sort -rn | head -n 10
```

## Voorbeeld

Uitvoer van `curl -s http://127.0.0.1:8080/nginx_status` en enkele regels uit de uitgebreide access-log:

```text output
Active connections: 312
server accepts handled requests
 148290 148290 912450
Reading: 4 Writing: 68 Waiting: 240

203.0.113.45 - - [09/Dec/2026:15:10:12 +0100] "GET /api/v1/reports HTTP/2.0" 504 569 rt=60.004 uct=0.002 urt=60.001 us=504 ua="10.0.1.24:8080"
203.0.113.88 - - [09/Dec/2026:15:10:13 +0100] "GET /api/v1/orders HTTP/2.0" 200 1842 rt=0.084 uct=0.001 urt=0.081 us=200 ua="10.0.1.25:8080"
```

In deze uitvoer is direct te zien dat `uct=0.002` (verbinding met backend lukte direct), maar `urt=60.001` en `us=504` aangeven dat de backend op `10.0.1.24:8080` de `proxy_read_timeout` van 60 seconden heeft overschreden.

## Veelvoorkomende fouten

- Het `/nginx_status`-endpoint publiek toegankelijk maken op poort 80 of 443 zonder `allow 127.0.0.1; deny all;`, waardoor externen het verkeersvolume kunnen uitlezen.
- GoAccess draaien met `--log-format=COMBINED` op een aangepast `log_format` zonder de extra velden in `--log-format` mee te geven, waardoor responstijden niet correct worden geparsed.
- Alleen naar HTTP 500-fouten kijken en 499-statuscodes negeren; een `499` in Nginx betekent dat de client de verbinding verbrak omdat de backend te langzaam antwoordde.
- Vergeten om logrotatie (`logrotate`) op `/var/log/nginx/access.log` te controleren, waardoor uitgebreide logs de `/var`-partitie vullen.

## Controle achteraf

Controleer of `stub_status` reageert op localhost en of nieuwe logregels de velden `rt=` en `urt=` bevatten.

```bash safe
curl -s http://127.0.0.1:8080/nginx_status
tail -n 5 /var/log/nginx/access.log
```

---
id: appdb-obs-oom-killer-containers-geheugen
title: Linux OOM-killer (Exit Code 137) bij applicatiecontainers diagnosticeren en geheugenlimieten afstemmen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je een OOM-kill (Exit Code 137) in Docker en Kubernetes herkent via cgroup-statistieken en kernel-logs, en hoe je runtime-heaps en containerlimieten goed op elkaar afstemt.
kind: troubleshooting
platform: Linux / Docker
difficulty: gevorderd
tech: [Linux Kernel, Docker, Kubernetes, cgroups v2]
tags: [oom-killer, exit-code-137, sigkill, geheugen, containers, docker, kubernetes, cgroups, troubleshooting]
wp: [B1-K3-W1, B1-K3-W2]
related: [jvm-dotnet-applicatie-geheugen-troubleshooting, applicatie-troubleshooting-diagnosepad, appdb-obs-file-descriptors-ulimit-too-many-open]
status: practice
errorcodes: []
source: Linux Kernel Documentation | https://docs.kernel.org/admin-guide/cgroup-v2.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een container plotseling herstart met `Exit Code 137` (`128 + 9`, oftewel `SIGKILL`) zonder nette shutdown-log in de applicatie, heeft de Linux OOM-killer het proces meestal beëindigd wegens geheugengebrek. Door cgroup-limieten, kernel-logs en runtime-geheugeninstellingen (JVM, Node.js, .NET) correct op elkaar af te stemmen voorkom je onverwachte crash-loops.

## Werking en kernbegrippen

In Docker en Kubernetes krijgt elke container via Linux `cgroups` (v2) een harde geheugengrens (`memory.max`). Bereikt het totale werkgeheugen van de container (inclusief heap, native memory, thread stacks en anonieme pagina's) deze grens en kan de kernel geen page cache meer vrijmaken, dan activeert de cgroup OOM-killer en stuurt direct `SIGKILL` naar het proces met de hoogste OOM-score binnen die cgroup.

| Geheugencomponent | Voorbeeld in container | Effect op OOM-killer |
| --- | --- | --- |
| Applicatie-heap | JVM Heap (`-Xmx`), Node.js V8 heap, .NET GC heap | Grootste variabele verbruiker; groeit tot limiet of GC-drempel |
| Off-heap / Native memory | JVM Metaspace, DirectByteBuffers, thread stacks, glibc malloc | Telt volledig mee voor cgroup-limiet, maar wordt vaak vergeten bij dimensionering |
| Page Cache (bestandsbuffers) | Gelezen bestanden of tmpfs-bestanden | Normale page cache wordt teruggevorderd; `tmpfs` (zoals `/dev/shm`) telt als niet-terugvorderbaar |
| `memory.current` / `memory.max` | Actueel verbruik en harde limiet in cgroups v2 | Zodra `memory.current` gelijk is aan `memory.max` zonder vrije reclaim volgt `OOMKilled` |

## Configuratie en commando's

Controleer eerst of de container daadwerkelijk door de OOM-killer is gestopt (in plaats van een handmatige `docker kill` of node-herstart).

```bash safe
# Docker: controleer OOMKilled-vlag en ExitCode
docker inspect orders-api --format 'ExitCode={{.State.ExitCode}} OOMKilled={{.State.OOMKilled}} Error={{.State.Error}}'

# Kubernetes: controleer laatste termination reason van een pod
kubectl describe pod orders-api-6d9f7b8c4-x2k9p | grep -A 6 "Last State:"

# Linux host: zoek OOM-meldingen in de kernel-ringbuffer
sudo dmesg -T | grep -iE "killed process|out of memory|oom-kill" | tail -n 15
```

Stem het maximale heap-geheugen van de runtime altijd af met een veiligheidsmarge van 20% tot 30% onder de containerlimiet voor off-heap geheugen en OS-overhead.

```yaml change
# Voorbeeld Docker Compose met cgroup-limiet en afgestemde JVM- en Node.js-flags
services:
  java-api:
    image: registry.example.internal/orders-java:2.4.0
    environment:
      JAVA_TOOL_OPTIONS: "-XX:MaxRAMPercentage=70.0 -XX:+ExitOnOutOfMemoryError"
    deploy:
      resources:
        limits:
          memory: 1024M

  node-api:
    image: registry.example.internal/orders-node:2.4.0
    environment:
      NODE_OPTIONS: "--max-old-space-size=700"
    deploy:
      resources:
        limits:
          memory: 1024M
```

## Voorbeeld

Typische uitvoer van `docker inspect` en `dmesg -T` na een cgroup OOM-kill op een Java-container met een te hoge `-Xmx`:

```text output
ExitCode=137 OOMKilled=true Error=

[Wed Dec  9 16:04:11 2026] memory: usage 1048576kB, limit 1048576kB, failcnt 1842
[Wed Dec  9 16:04:11 2026] Memory cgroup out of memory: Killed process 29412 (java) total-vm:3421840kB, anon-rss:1039120kB, file-rss:8120kB, shmem-rss:0kB, UID:1000
```

De regel laat zien dat het proces `java` `1039120kB` aan `anon-rss` gebruikte binnen een limiet van `1048576kB` (1 GiB), waardoor de kernel het proces direct moest beëindigen.

## Veelvoorkomende fouten

- De JVM-heap (`-Xmx1024m`) gelijk zetten aan de containerlimiet (`1024M`), waardoor Metaspace en thread stacks de cgroup-grens overschrijden voordat de JVM zelf een `OutOfMemoryError` kan werpen.
- In Node.js zonder `--max-old-space-size` vertrouwen op standaardwaarden die op basis van het host-geheugen worden berekend in plaats van de containerlimiet.
- Grote tijdelijke bestanden of uploads wegschrijven naar `/dev/shm` of een `emptyDir` met `medium: Memory` in Kubernetes, wat direct van het container-geheugenlimiet afgaat.
- Alleen het containerlimiet verhogen bij een geheugenlek zonder heap-dumps te analyseren, waardoor de OOM-kill slechts wordt uitgesteld.

## Controle achteraf

Observeer het actuele geheugengebruik en de cgroup-statistieken onder belasting en bevestig dat `oom_kill` in `memory.events` op `0` blijft.

```bash safe
docker stats --no-stream orders-api
docker exec orders-api cat /sys/fs/cgroup/memory.events
```

---
id: appdb-obs-file-descriptors-ulimit-too-many-open
title: Fout 'Too many open files' (EMFILE) bij webservers en databases oplossen met ulimit en LimitNOFILE
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit waarom webservers en databases tegen de bestandsdescriptor-limiet (EMFILE) aanlopen en hoe je limieten structureel verhoogt via systemd LimitNOFILE en sysctl.
kind: troubleshooting
platform: Linux / Docker
difficulty: gemiddeld
tech: [Linux, systemd, ulimit, sysctl]
tags: [emfile, too-many-open-files, file-descriptors, ulimit, limitnofile, sysctl, nginx, postgresql, troubleshooting]
wp: [B1-K3-W1, B1-K3-W2]
related: [appdb-obs-nginx-stub-status-access-log-analyse, appdb-obs-oom-killer-containers-geheugen, database-connection-pool-uitputting-diagnose]
status: practice
errorcodes: []
source: systemd Documentation | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onder Linux is bijna alles een file descriptor (FD): open databestanden, logbestanden, pipes én elke actieve TCP-socket. Zodra een webserver, proxy of database de maximale hoeveelheid open file descriptors per proces bereikt, weigert de kernel nieuwe verbindingen met `EMFILE (Too many open files)`. Met de juiste `systemd`- en kernelinstellingen los je dit structureel op.

## Werking en kernbegrippen

Er bestaan drie niveaus waarop file-descriptor-limieten worden begrensd: per proces (soft en hard limit), per gebruikerssessie (`/etc/security/limits.conf`) en systeembreed over de gehele Linux-kernel (`fs.file-max`). Een veelgemaakte vergissing is het aanpassen van `/etc/security/limits.conf` voor een service die via `systemd` draait: `systemd` negeert `limits.conf` namelijk en hanteert uitsluitend zijn eigen `LimitNOFILE`-richtlijn.

| Niveau | Instelling of bestand | Geldt voor | Typische waarde (productieserver) |
| --- | --- | --- | --- |
| Proces (systemd-service) | `LimitNOFILE=65536` in override-unit | Specifieke daemon (Nginx, PostgreSQL, Java, Node.js) | `65536` tot `262144` |
| Interactieve shell / PAM | `/etc/security/limits.d/*.conf` (`nofile`) | SSH-sessies, cronjobs en handmatig gestarte processen | `65536` |
| Kernel systeembreed | `fs.file-max` in `/etc/sysctl.d/` | Totaal aantal open FD's van alle processen op de host | `500000` tot `2000000` |
| Applicatieconfiguratie | Bijv. `worker_rlimit_nofile` in Nginx | Interne limiet die de applicatie zelf afdwingt | Gelijk aan of iets onder `LimitNOFILE` |

## Configuratie en commando's

Inspecteer eerst de actuele limiet en het werkelijke verbruik van het draaiende proces (vervang `<PID>` door het proces-ID).

```bash safe
# Huidige soft en hard limits van het draaiende proces uitlezen
cat /proc/<PID>/limits | grep "Max open files"

# Aantal momenteel geopende file descriptors van dit proces tellen
sudo ls /proc/<PID>/fd | wc -l

# Systeembrede teller: <gealloceerd> <ongebruikt> <maximum>
cat /proc/sys/fs/file-nr
```

Verhoog de limiet structureel voor een `systemd`-service met een drop-in override (zodat pakketupdates het hoofd-unitbestand niet overschrijven):

```bash change
sudo systemctl edit nginx.service
```

Plaats in de geopende override-editor de volgende inhoud:

```ini change
[Service]
LimitNOFILE=65536
```

Herlaad `systemd` en herstart de service. Verhoog indien nodig ook de systeembrede kernelgrens in `/etc/sysctl.d/99-file-descriptors.conf`:

```bash change
echo "fs.file-max = 1048576" | sudo tee /etc/sysctl.d/99-file-descriptors.conf
sudo sysctl --system
sudo systemctl daemon-reload
sudo systemctl restart nginx.service
```

## Voorbeeld

Controle van een Nginx-worker vóór en na het instellen van `LimitNOFILE=65536`:

```text output
# Vóór aanpassing:
Max open files            1024                 4096                 files
Open FDs: 1024  -> error.log: accept4() failed (24: Too many open files)

# Na aanpassing en herstart:
Max open files            65536                65536                files
Open FDs: 1482  -> geen accept4()-fouten meer
```

Met een limiet van `1024` zat een reverse proxy die voor elke clientverbinding ook een upstream-socket opent al bij circa 500 gelijktijdige gebruikers vol. Na de verhoging naar `65536` verwerkt de service dezelfde piek probleemloos.

## Veelvoorkomende fouten

- Alleen `/etc/security/limits.conf` aanpassen terwijl de applicatie als `systemd`-service draait; `systemd` gebruikt deze instelling niet.
- Een te hoge `LimitNOFILE=infinity` instellen op oudere glibc- of JVM-applicaties die over alle mogelijke FD-nummers itereren bij het forken, wat traagheid veroorzaakt; kies liever een concrete waarde zoals `65536` of `131072`.
- Het onderliggende lek negeren: als het aantal open FD's elke minuut blijft stijgen en nooit daalt, lekt de applicatie waarschijnlijk HTTP-sockets of bestandshendels (vergeten `close()`).
- In Docker-containers aannemen dat de host-ulimit automatisch geldt, terwijl de containerdaemon zijn eigen `default-ulimits` kan hebben.

## Controle achteraf

Verifieer op het nieuwe proces-ID dat de gewijzigde limiet daadwerkelijk actief is en bekijk met `lsof` welke typen descriptors het proces openhoudt.

```bash safe
NEW_PID=$(pgrep -o nginx)
cat /proc/"$NEW_PID"/limits | grep "Max open files"
sudo lsof -p "$NEW_PID" | awk '{print $5}' | sort | uniq -c | sort -rn | head -n 5
```

---
id: appdb-obs-dns-caching-jvm-nodejs-timeouts
title: Applicatie-verbindingsfouten door DNS-caching, stale connections en TCP keepalive oplossen
category: applicaties-databases
subcategory: API en Integratie
description: Legt uit hoe je intermitterende connection resets en timeouts na database-failovers of cloud-scaling oplost door JVM DNS-TTL, connection pool lifetimes en TCP keepalive goed in te stellen.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [DNS, JVM, Node.js, TCP Keepalive]
tags: [dns-caching, stale-connections, tcp-keepalive, timeouts, jvm, nodejs, failover, networking, troubleshooting]
wp: [B1-K3-W1, P2-K1-W3]
related: [database-connection-pool-uitputting-diagnose, applicatie-troubleshooting-diagnosepad, api-health-check-monitoring-endpoint]
status: practice
errorcodes: []
source: Oracle Java Networking Documentation | https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/net/doc-files/net-properties.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een database-failover (zoals RDS Multi-AZ of Patroni), een loadbalancer-IP-wissel of een firewall-idle-timeout blijven applicaties soms minutenlang of oneindig fouten geven (`ECONNRESET`, `Connection timed out`, `Communications link failure`). Door DNS-caching, maximale verbindingslevensduur en TCP keepalive goed te configureren herstelt de applicatie automatisch binnen enkele seconden.

## Werking en kernbegrippen

Moderne cloud- en Kubernetes-omgevingen wisselen regelmatig de IP-adressen achter een DNS-naam (met korte TTL's van 5 tot 60 seconden). Wanneer een runtime zoals de JVM positieve DNS-antwoorden te lang cachet, blijft de applicatie verbinding maken met het oude, dode IP-adres. Zelfs als DNS wel vernieuwt, kunnen bestaande TCP-verbindingen in een HTTP- of database-connection-pool ongemerkt verbroken zijn door een stateful firewall of NAT-gateway (stale connections).

| Oorzaak | Typische foutmelding | Structurele oplossing |
| --- | --- | --- |
| Te lange DNS-cache (bijv. JVM) | `Connection timed out` na DB-failover tot applicatie-herstart | Stel `networkaddress.cache.ttl=30` (seconden) in |
| Stale sockets door NAT/firewall idle timeout | `ECONNRESET`, `Broken pipe`, `SocketException` op eerste query na rustige periode | Zet `maxLifetime` in connection pool onder de firewall-timeout en schakel TCP keepalive in |
| Node.js `http.Agent` keep-alive race | `ECONNRESET` bij hergebruik van net door upstream gesloten socket | Zet client `keepAliveTimeout` korter dan de server-timeout (bijv. 55s vs 65s) |
| Ontbrekende TCP keepalive probes | Applicatie hangt 15 minuten op een half-open TCP-socket | Activeer TCP keepalive op OS- en driver-niveau |

## Configuratie en commando's

Beperk de DNS-cache in de JVM via startparameters (werkt zonder `java.security` op de host te hoeven aanpassen):

```bash change
java -Dsun.net.inetaddr.ttl=30 -Dsun.net.inetaddr.negative.ttl=10 -jar orders-api.jar
```

Configureer bij een database-connection-pool (bijvoorbeeld HikariCP in `application.properties`) een kortere `max-lifetime` dan de database- of firewall-timeout en een korte `connection-timeout`:

```ini change
# HikariCP instellingen voor veerkrachtige failover
spring.datasource.hikari.max-lifetime=1200000
spring.datasource.hikari.keepalive-time=300000
spring.datasource.hikari.connection-timeout=5000
```

Stel in Node.js (met `undici` of `https.Agent`) expliciete keep-alive- en timeout-waarden in die lager liggen dan die van de upstream-loadbalancer (bijv. AWS ALB of Nginx met 60s):

```javascript change
const https = require("https");

const agent = new https.Agent({
  keepAlive: true,
  keepAliveMsecs: 15000,
  maxSockets: 50,
  timeout: 50000,
});
```

Pas op Linux-applicatieservers de TCP keepalive-parameters aan zodat dode half-open verbindingen na circa 2 minuten worden gedetecteerd in plaats van na de standaard 2 uur (`7200` seconden):

```bash change
cat <<'EOF' | sudo tee /etc/sysctl.d/99-tcp-keepalive.conf
net.ipv4.tcp_keepalive_time = 60
net.ipv4.tcp_keepalive_intvl = 10
net.ipv4.tcp_keepalive_probes = 6
EOF
sudo sysctl --system
```

## Voorbeeld

Diagnose met `dig` en `ss` tijdens een failover-test laat zien of de applicatie nog steeds verbonden is met het oude IP-adres van de database:

```text output
# Actueel DNS-record na failover (TTL 30s):
db-primary.internal.    24    IN    A    10.20.4.82

# Actieve sockets van proces orders-api (nog op oude IP 10.20.4.41!):
ESTAB  0  0  10.20.1.15:48122  10.20.4.41:5432  users:(("java",pid=4102,fd=87))
```

Zolang de JVM het oude adres cachet of de pool oude verbindingen niet ververst, blijven sockets naar `10.20.4.41:5432` hangen totdat TCP-retransmissies falen.

## Veelvoorkomende fouten

- Vertrouwen op de standaard Linux-instelling `tcp_keepalive_time = 7200` (2 uur), waardoor een stilgevallen firewallverbinding pas na twee uur door het besturingssysteem wordt opgeruimd.
- De `keepAliveTimeout` in een Node.js-client hoger zetten dan de `keepalive_timeout` op Nginx of de cloud-loadbalancer, wat sporadische `ECONNRESET`-fouten veroorzaakt.
- DNS-caching volledig uitschakelen (`ttl=0`) op een zeer drukke applicatie, wat duizenden DNS-queries per seconde naar CoreDNS of de lokale resolver stuurt.
- Alleen de applicatie-timeout verlagen zonder idempotente retry-logica met korte backoff voor mislukte stale connections toe te voegen.

## Controle achteraf

Controleer de actieve kernel-keepalive-instellingen en verifieer tijdens een gecontroleerde failover op staging dat alle open sockets binnen 60 seconden naar het nieuwe IP-adres overschakelen.

```bash safe
sysctl net.ipv4.tcp_keepalive_time net.ipv4.tcp_keepalive_intvl net.ipv4.tcp_keepalive_probes
ss -tnp | grep ":5432"
```

---
id: appdb-obs-thread-pool-starvation-async
title: Thread pool starvation en blocking I/O in .NET, Java en Node.js herkennen en verhelpen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je thread pool starvation en event-loop-blokkades in .NET, Java en Node.js herkent aan wachtrijen en lage CPU-benutting, en hoe je ze oplost met non-blocking async I/O.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [.NET, Java, Node.js, Async I/O]
tags: [thread-pool-starvation, blocking-io, event-loop, dotnet, java, nodejs, performance, async, troubleshooting]
wp: [B1-K3-W1, P2-K1-W3]
related: [appdb-obs-k6-locust-loadtesting-apis, appdb-obs-jaeger-tempo-distributed-tracing, jvm-dotnet-applicatie-geheugen-troubleshooting]
status: practice
errorcodes: []
source: Microsoft .NET Performance Documentation | https://learn.microsoft.com/en-us/dotnet/core/diagnostics/debug-threadpool-starvation | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een applicatie kan tijdens een verkeerspiek plotseling secondenlange responstijden en HTTP 503-timeouts vertonen terwijl de CPU-belasting op slechts 15% tot 30% blijft hangen. Dit klassieke patroon wijst vaak op thread pool starvation (in .NET en Java) of een geblokkeerde event loop (in Node.js). Door de oorzaak in draaiende processen te meten en synchrone blokkades te verwijderen herstel je de doorvoercapaciteit.

## Werking en kernbegrippen

Webframeworks verwerken inkomende verzoeken op een begrensde pool van worker-threads (of één enkele JavaScript event loop in Node.js). Wanneer code op zo'n worker-thread synchroon blokkeert — bijvoorbeeld door `.Result` of `.Wait()` op een `Task` in .NET, een synchrone HTTP-call zonder timeout op een servlet-thread in Java, of een zware synchrone functie (`fs.readFileSync`, `JSON.parse` op enorme payloads) in Node.js — kan die thread geen ander werk uitvoeren. Nieuwe verzoeken stapelen zich op in de wachtrij terwijl de CPU grotendeels staat te wachten.

| Runtime | Typische oorzaak van blokkade | Belangrijkste diagnose-indicator |
| --- | --- | --- |
| .NET (ASP.NET Core) | Sync-over-async (`.Result`, `.Wait()`, `.GetAwaiter().GetResult()`) | Stijgende `ThreadPool Queue Length` en snel groeiende `ThreadPool Thread Count` |
| Java (Spring Boot / Tomcat) | Trage downstream-call zonder timeout op beperkte `server.tomcat.threads.max` | Alle `http-nio-*-exec` threads in status `WAITING` of `RUNNABLE` op socket read |
| Node.js | Zware CPU-lussen, trage regex of synchrone `Sync`-API's op de main thread | Oplopende `event_loop_lag_seconds` (hoger dan 100ms) |

## Configuratie en commando's

Meet in elk platform direct de wachtrij, thread-statussen of event-loop-vertraging op een draaiend proces.

```bash safe
# .NET: live thread pool metrics en queue length uitlezen (vervang <PID>)
dotnet-counters monitor --process-id <PID> --counters System.Runtime

# Java: thread dump maken en het aantal threads per status tellen
jstack <PID> > /tmp/threaddump.txt
grep "java.lang.Thread.State:" /tmp/threaddump.txt | sort | uniq -c | sort -rn
```

In Node.js meet je event-loop-vertraging direct vanuit de standaard `perf_hooks`-module en exporteer je die naar je logging of Prometheus-metrics:

```javascript change
const { monitorEventLoopDelay } = require("perf_hooks");

const h = monitorEventLoopDelay({ resolution: 20 });
h.enable();

setInterval(() => {
  const p99Ms = (h.percentile(99) / 1e6).toFixed(1);
  if (Number(p99Ms) > 100) {
    console.warn(JSON.stringify({ level: "WARN", msg: "High event loop delay", p99_ms: p99Ms }));
  }
  h.reset();
}, 5000);
```

Verwijder synchrone blokkades in .NET door `async`/`await` door de gehele aanroepketen te gebruiken in plaats van `.Result`:

```csharp change
// FOUT: blokkeert de worker-thread en veroorzaakt thread pool starvation
public IActionResult GetOrder(int id)
{
    var order = _orderService.FetchAsync(id).Result;
    return Ok(order);
}

// GOED: geeft de thread vrij tijdens netwerk- of database-I/O
public async Task<IActionResult> GetOrder(int id, CancellationToken ct)
{
    var order = await _orderService.FetchAsync(id, ct);
    return Ok(order);
}
```

## Voorbeeld

Uitvoer van `dotnet-counters` tijdens een gesimuleerde thread pool starvation laat een lage CPU zien maar een snel groeiende wachtrij:

```text output
[System.Runtime]
    CPU Usage (%)                                      18
    ThreadPool Completed Work Item Count (Count / 1s)  42
    ThreadPool Queue Length                            187
    ThreadPool Thread Count                            64
    Working Set (MB)                                   412
```

Met `187` wachtende taken in de `ThreadPool Queue Length` en slechts `18%` CPU-gebruik is duidelijk dat de applicatie niet door rekenkracht wordt begrensd, maar door geblokkeerde threads.

## Veelvoorkomende fouten

- Het probleem proberen op te lossen door `ThreadPool.SetMinThreads` of `server.tomcat.threads.max` extreem hoog te zetten; dit verhoogt het geheugengebruik en context-switching zonder de blokkerende I/O op te lossen.
- In Java of .NET externe HTTP-clients gebruiken zonder expliciete connect- en read-timeouts, waardoor één hangende externe API alle worker-threads vastzet.
- In Node.js zware cryptografie, PDF-generatie of beeldverwerking op de main event loop uitvoeren in plaats van deze te verplaatsen naar `worker_threads` of een achtergrond-queue.
- Geen `CancellationToken` (in .NET) of context-timeout (in Go/Java) doorgeven, waardoor de server blijft doorrekenen voor clients die de verbinding al hebben verbroken.

## Controle achteraf

Herhaal de belastingtest met k6 of Locust na het verwijderen van de blokkerende aanroepen en controleer of `ThreadPool Queue Length` (in .NET), geblokkeerde Tomcat-threads (in Java) en `event_loop_delay` (in Node.js) laag en stabiel blijven.

```bash safe
# Controleer tijdens een loadtest of de Java-worker-threads niet langer massaal in TIMED_WAITING/WAITING op dezelfde stack hangen
jstack <PID> | grep -A 3 "http-nio-" | head -n 20
```
