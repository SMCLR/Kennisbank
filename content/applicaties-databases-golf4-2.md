---
id: database-schema-naming-conventions-sleutels-indexen
title: Databaseschema naamgevingsconventies, sleutels en indexen
category: applicaties-databases
subcategory: Databaseontwerp
description: Richtlijnen voor consistente naamgeving van tabellen, kolommen, sleutels en indexen in relationele databases.
kind: reference
platform: PostgreSQL / SQL Server / MariaDB
difficulty: gemiddeld
tech: [PostgreSQL, SQL Server, MariaDB, SQL]
tags: [database, schema, naming conventions, naamgeving, primary key, foreign key, index, constraint, ddl, normalisatie, sql, databaseontwerp]
wp: [B1-K1-W2, P2-K1-W1]
related: [sql-transacties-indexen, sql-explain-query-performance, postgresql-psql-basis, database-monitoring-belangrijkste-kpi-metrics]
status: practice
errorcodes: []
source: PostgreSQL Documentation - Data Definition | https://www.postgresql.org/docs/current/ddl.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik vaste naamgevingsconventies wanneer je een nieuw databaseschema ontwerpt of bestaande tabellen uitbreidt. Consistente namen voor tabellen, kolommen, constraints en indexen maken queries leesbaarder, voorkomen fouten bij migraties en versnellen troubleshooting in productie.

## Overzicht van naamgevingsconventies

| Objecttype | Conventie | Voorbeeld | Toelichting |
| :--- | :--- | :--- | :--- |
| Schema | `snake_case`, klein | `sales`, `audit` | Groepeert logisch bij elkaar horende tabellen |
| Tabel | `snake_case`, meervoud | `customers`, `order_lines` | Kleine letters vermijden problemen met hoofdlettergevoeligheid |
| Kolom | `snake_case`, enkelvoud | `customer_id`, `created_at` | Geen spaties, geen gereserveerde SQL-woorden |
| Primary key | `pk_<tabel>` | `pk_orders` | Unieke identificatie van elke rij |
| Foreign key | `fk_<tabel>_<doeltabel>` | `fk_orders_customers` | Dwingt referentiële integriteit af |
| Unique constraint | `uq_<tabel>_<kolom>` | `uq_customers_email` | Voorkomt dubbele bedrijfssleutels |
| Check constraint | `ck_<tabel>_<regel>` | `ck_orders_total_positive` | Valideert geldige waarden op databaseniveau |
| Index | `idx_<tabel>_<kolommen>` | `idx_orders_customer_id_status` | Versnelt zoek-, filter- en join-operaties |

> [!VERIFIEER]
> De maximale lengte van objectnamen verschilt per DBMS: PostgreSQL hanteert standaard 63 bytes, MariaDB/MySQL 64 tekens en SQL Server 128 tekens. Controleer de limiet van jouw versie bij lange samengestelde indexnamen.

## Praktijksjabloon voor tabellen, sleutels en indexen

Het onderstaande DDL-voorbeeld voor PostgreSQL past alle conventies direct toe, inclusief expliciete constraintnamen en een index op de foreign key.

```sql change
CREATE SCHEMA IF NOT EXISTS sales;

CREATE TABLE sales.customers (
    customer_id BIGINT GENERATED ALWAYS AS IDENTITY,
    email VARCHAR(255) NOT NULL,
    company_name VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT pk_customers PRIMARY KEY (customer_id),
    CONSTRAINT uq_customers_email UNIQUE (email)
);

CREATE TABLE sales.orders (
    order_id BIGINT GENERATED ALWAYS AS IDENTITY,
    customer_id BIGINT NOT NULL,
    order_status VARCHAR(30) NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL,
    ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT pk_orders PRIMARY KEY (order_id),
    CONSTRAINT fk_orders_customers FOREIGN KEY (customer_id)
        REFERENCES sales.customers (customer_id),
    CONSTRAINT ck_orders_total_positive CHECK (total_amount >= 0)
);

CREATE INDEX idx_orders_customer_id_status
    ON sales.orders (customer_id, order_status);
```

## Richtlijnen voor sleutels en indexen

- Gebruik voor elke tabel een stabiele primaire sleutel, bij voorkeur een surrogatesleutel (`BIGINT` identity of UUID) in plaats van wijzigbare bedrijfsdata zoals e-mailadressen.
- Indexeer foreign-keykolommen bewust; veel DBMS-systemen maken alleen automatisch een index aan op primaire en unieke sleutels, niet op foreign keys.
- Plaats bij samengestelde indexen de kolom met de hoogste selectiviteit of de meest gebruikte `WHERE`-gelijkheidsfilter vooraan.
- Vermijd overbodige indexen op tabellen met veel `INSERT`- en `UPDATE`-verkeer, omdat elke schrijfoperatie alle bijbehorende indexen moet bijwerken.

## Voorbeeld

Op server `SRV-DB01` (`10.20.10.5`, domein `contoso.local`) inspecteer je de aangemaakte constraints en indexen van `sales.orders` in `psql`.

```sql safe
\d+ sales.orders
```

```text output
                                     Table "sales.orders"
    Column    |           Type           | Nullable |             Default
--------------+--------------------------+----------+----------------------------------
 order_id     | bigint                   | not null | generated always as identity
 customer_id  | bigint                   | not null |
 order_status | character varying(30)    | not null |
 total_amount | numeric(12,2)            | not null |
 ordered_at   | timestamp with time zone | not null | now()
Indexes:
    "pk_orders" PRIMARY KEY, btree (order_id)
    "idx_orders_customer_id_status" btree (customer_id, order_status)
Check constraints:
    "ck_orders_total_positive" CHECK (total_amount >= 0::numeric)
Foreign-key constraints:
    "fk_orders_customers" FOREIGN KEY (customer_id) REFERENCES sales.customers(customer_id)
```

## Veelvoorkomende fouten

- **Hoofdletters en spaties met aanhalingstekens gebruiken**: namen als `"Order Date"` verplichten ontwikkelaars tot dubbele aanhalingstekens in elke query en veroorzaken fouten bij migraties tussen Windows en Linux.
- **Automatisch gegenereerde constraintnamen accepteren**: bij een foutmelding of `ALTER TABLE DROP CONSTRAINT` is een naam als `orders_fkey_1` onduidelijk en per omgeving mogelijk anders.
- **Foreign keys niet indexeren**: zonder index op `customer_id` veroorzaken joins en `DELETE`-acties op de bovenliggende tabel volledige tabelscans en extra locks.
- **Gereserveerde woorden als kolomnaam kiezen**: namen zoals `user`, `order`, `group` of `status` kunnen botsen met SQL-syntax in bepaalde drivers of ORM-tools.

## Controle achteraf

Controleer na een schemawijziging of alle constraints en indexen de afgesproken voorvoegsels volgen en of er geen naamloze systeemconstraints zijn ontstaan.

```sql safe
SELECT conname, contype
FROM pg_constraint
WHERE connamespace = 'sales'::regnamespace
ORDER BY contype, conname;
```
---
id: database-testomgeving-maskeren-persoonsgegevens
title: Persoonsgegevens maskeren en anonimiseren in een databasetestomgeving
category: applicaties-databases
subcategory: Privacy en testdata
description: Stappenplan om productiedata AVG-veilig te maskeren of anonimiseren voordat een database naar acceptatie of test wordt gekopieerd.
kind: procedure
platform: PostgreSQL / SQL Server
difficulty: gemiddeld
tech: [PostgreSQL, SQL Server, AVG, SQL]
tags: [avg, gdpr, data masking, anonimiseren, pseudonimiseren, testdata, testomgeving, persoonsgegevens, pii, database, privacy, security]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W3]
related: [postgresql-back-up-pg-dump-restore, database-schema-naming-conventions-sleutels-indexen, sqlcmd-sql-server-beheer, postgresql-psql-basis]
status: practice
errorcodes: []
source: Autoriteit Persoonsgegevens - Testen met persoonsgegevens | https://www.autoriteitpersoonsgegevens.nl | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer ontwikkelaars of testers realistische data nodig hebben op een test- of acceptatieomgeving (OTAP). Volgens de AVG mag je persoonsgegevens uit productie niet zomaar kopiëren naar minder streng beveiligde testomgevingen; je verwijdert of maskeert gevoelige velden direct na het terugzetten op een geïsoleerde staging-omgeving.

## Maskeertechnieken per gegevenstype

| Gegevenstype | Risico (PII) | Aanbevolen techniek | Voorbeeld na maskering |
| :--- | :--- | :--- | :--- |
| Volledige naam | Direct identificerend | Vervangen door synthetische naam | `Klant 004812` |
| E-mailadres | Direct + maillekrisico | Uniek dummy-domein met ID | `user4812@test.contoso.local` |
| Telefoonnummer | Direct identificerend | Vaste niet-bestaande reeks | `06-00004812` |
| IBAN / rekeningnummer | Financieel en gevoelig | Vervangen door test-IBAN of `NULL` | `NL00TEST0000004812` |
| Geboortedatum | Indirect identificerend | Generaliseren naar 1 januari | `1988-01-01` |
| Wachtwoordhash / API-token | Direct beveiligingsrisico | Volledig ongeldig maken of roteren | `DISABLED_IN_TEST` |

> [!VERIFIEER]
> Gebruik voor gevoelige testdata altijd echte statische anonimisering in een staging-database voordat testers toegang krijgen. Dynamic Data Masking (zoals in SQL Server of de PostgreSQL-extensie `pg_anonymizer`) verbergt waarden alleen tijdens queries en verwijdert de echte data niet van schijf; controleer per DBMS-versie welke rechten gebruikers hebben.

## Stappenplan voor statische maskering

1. Inventariseer alle tabellen met persoonsgegevens, inclusief log-, audit- en JSON-kolommen.
2. Herstel de productieback-up eerst in een afgeschermde staging-database (`app_staging`) zonder toegang voor testers of externe mailservers.
3. Voer het maskeerscript uit binnen een transactie en controleer het aantal gewijzigde rijen.
4. Maak pas ná controle een nieuwe dump van de gemaskeerde database en importeer die in de testomgeving (`app_test`).

```sql change
BEGIN;

UPDATE sales.customers
SET
    full_name = 'Testklant ' || customer_id,
    email = 'klant' || customer_id || '@test.contoso.local',
    phone_number = '06-000' || LPAD((customer_id % 100000)::TEXT, 5, '0'),
    birth_date = DATE_TRUNC('year', birth_date)::DATE,
    iban = 'NL00TEST' || LPAD(customer_id::TEXT, 10, '0');

UPDATE auth.users
SET
    password_hash = '$2b$12$DISABLEDTESTHASHVALUE000000000000000000000000000000',
    mfa_secret = NULL,
    api_token = NULL;

TRUNCATE TABLE audit.mail_outbox, audit.login_ip_logs;

COMMIT;
```

## Voorbeeld

Op databasehost `SRV-DB-STG01` (`10.20.10.15`, domein `contoso.local`) voer je het maskeerscript uit via `psql` met `ON_ERROR_STOP=1` zodat de transactie bij elke fout direct afbreekt.

```bash change
psql -h 10.20.10.15 -U db_migrator -d app_staging -v ON_ERROR_STOP=1 -f /opt/scripts/mask_testdb.sql
```

```text output
BEGIN
UPDATE 14820
UPDATE 612
TRUNCATE TABLE
COMMIT
```

## Veelvoorkomende fouten

- **E-mailadressen niet naar een niet-bestaand testdomein omzetten**: zodra een achtergrondjob op de testomgeving draait, ontvangen echte klanten testfacturen of wachtwoordresetmails.
- **Vrije tekstvelden en auditlogs vergeten**: kolommen zoals `notes`, `description` of `payload_json` bevatten vaak alsnog BSN-nummers, namen of adressen.
- **Rechtstreeks herstellen in de gedeelde testomgeving**: zolang het maskeerscript nog loopt of faalt, staan echte productiedata zichtbaar voor iedereen met testtoegang.
- **Unieke constraints breken bij maskering**: alle e-mailadressen vervangen door dezelfde vaste string laat de `UPDATE` falen op `UNIQUE`-indexen; voeg daarom het rij-ID toe.

## Controle achteraf

Verifieer met een steekproef- en validatiequery dat er geen echte domeinen, tokens of ongemaskeerde telefoonnummers zijn achtergebleven voordat je de database vrijgeeft aan testers.

```sql safe
SELECT
    COUNT(*) FILTER (WHERE email NOT LIKE '%@test.contoso.local') AS unmasked_emails,
    COUNT(*) FILTER (WHERE iban NOT LIKE 'NL00TEST%') AS unmasked_ibans
FROM sales.customers;
```
---
id: database-monitoring-belangrijkste-kpi-metrics
title: Database-monitoring belangrijkste KPI's en metrics
category: applicaties-databases
subcategory: Monitoring en beheer
description: Overzicht van essentiële database-metrics, drempelwaarden en diagnostische queries om prestatieproblemen tijdig te signaleren.
kind: reference
platform: PostgreSQL / SQL Server / MariaDB
difficulty: gemiddeld
tech: [PostgreSQL, SQL Server, Prometheus, Grafana]
tags: [database, monitoring, kpi, metrics, performance, latency, locks, connections, cache hit ratio, replication lag, alerting, observability]
wp: [B1-K1-W3, B1-K2-W1, P2-K2-W1]
related: [sql-explain-query-performance, sql-transacties-indexen, database-replicatie-ha-concept, applicatie-health-readiness-liveness-probes]
status: practice
errorcodes: []
source: PostgreSQL Documentation - Monitoring Database Activity | https://www.postgresql.org/docs/current/monitoring.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentie om effectieve monitoring en alarmering op een productiedatabase in te richten. Door de juiste KPI's continu te meten herken je trage queries, vollopen van connectiepools, blokkerende locks en replicatievertraging voordat gebruikers uitval ervaren.

## Belangrijkste database-KPI's en richttresholds

| Categorie | KPI / Metric | Gezonde richttreshold | Signaal bij afwijking |
| :--- | :--- | :--- | :--- |
| Beschikbaarheid | Verbindingsstatus en uptime | 100% bereikbaar | Service gestopt, netwerkfout of firewallblokkade |
| Connecties | Gebruikte t.o.v. `max_connections` | Onder 75% | Connection leak in applicatie of te kleine pool |
| Queries | P95-responstijd en trage queries | Stabiel (bijv. onder 200 ms) | Ontbrekende index, verouderde statistieken of slecht queryplan |
| Geheugen | Buffer / cache hit ratio | Boven 95% (OLTP) | Te weinig werkgeheugen of veel volledige tabelscans |
| Concurrency | Geblokkeerde sessies / deadlocks | 0 deadlocks, korte wachttijd | Lange open transacties of verkeerde lockvolgorde |
| Opslag | Schijfgebruik en I/O-latency | Onder 80% vol, lage wait-time | Groeiende WAL/transactielogs of overbelaste opslag |
| Hoge beschikbaarheid | Replication lag (tijd of bytes) | Onder 1-5 seconden | Netwerkvertraging of overbelaste replica |

> [!VERIFIEER]
> Drempelwaarden hangen sterk af van het type workload (OLTP versus rapportage/datawarehouse) en de hardware. Stel alerts altijd af op een baseline van enkele normale werkweken en controleer de exacte systeemviews per DBMS-versie.

## Diagnostische queries voor PostgreSQL

Onderstaande read-only queries geven direct inzicht in actieve verbindingen, cache hit ratio en geblokkeerde sessies.

```sql safe
-- 1. Verbindingen per status ten opzichte van max_connections
SELECT
    state,
    COUNT(*) AS aantal,
    current_setting('max_connections')::INT AS max_conn
FROM pg_stat_activity
GROUP BY state;

-- 2. Buffer cache hit ratio per database
SELECT
    datname,
    ROUND(
        100.0 * blks_hit / NULLIF(blks_hit + blks_read, 0),
        2
    ) AS cache_hit_pct
FROM pg_stat_database
WHERE datname = current_database();

-- 3. Langlopende of geblokkeerde queries (> 5 seconden)
SELECT
    pid,
    usename,
    state,
    wait_event_type,
    NOW() - query_start AS duur,
    LEFT(query, 80) AS query_fragment
FROM pg_stat_activity
WHERE state <> 'idle'
  AND NOW() - query_start > INTERVAL '5 seconds'
ORDER BY duur DESC;
```

## Voorbeeld

Op databaseserver `SRV-DB01` (`10.20.10.5`, `contoso.local`) controleer je na een melding over een trage webshop de actuele verbindings- en cachestatus.

```bash safe
psql -h 10.20.10.5 -U monitor_ro -d shop_prod -c "SELECT datname, numbackends, ROUND(100.0 * blks_hit / NULLIF(blks_hit + blks_read, 0), 2) AS cache_hit_pct, deadlocks FROM pg_stat_database WHERE datname = 'shop_prod';"
```

```text output
  datname  | numbackends | cache_hit_pct | deadlocks
-----------+-------------+---------------+-----------
 shop_prod |          84 |         91.42 |         3
(1 row)
```

In deze uitvoer vallen direct drie zaken op: 84 actieve backends (bij een limiet van 100 is dat boven de 75%), een gedaalde cache hit ratio van 91,42% en 3 geregistreerde deadlocks. Dat wijst op zowel lock-contentie als extra schijf-I/O door ontbrekende indexen of grote scans.

## Veelvoorkomende fouten

- **Alleen CPU en RAM van de server monitoren**: een database kan vastlopen op locks, volle connectiepools of WAL-schijfruimte terwijl het CPU-gebruik onder de 20% blijft.
- **Alleen op gemiddelde querytijd sturen**: een gemiddelde van 15 ms verbergt uitschieters van 8 seconden bij een specifieke eindgebruikersactie; meet daarom P95 en P99.
- **Te gevoelige drempelwaarden zonder vertragingstijd**: een korte piek van 10 seconden veroorzaakt alarmmoeheid als er geen evaluatieperiode (bijv. 5 minuten) is ingesteld.
- **Geen aparte monitoring op transactielogs en back-upstatus**: een volle logpartitie of stilletjes mislukte back-up leidt direct tot dataverlies of volledige stilstand.

## Controle achteraf

Controleer in je monitoringplatform (zoals Prometheus met `postgres_exporter` of Grafana) of de metrics elke 15 tot 60 seconden binnenkomen en test minimaal één waarschuwingsregel door een tijdelijke testdrempel te verifiëren.

```bash safe
curl -s http://10.20.10.5:9187/metrics | grep -E "pg_stat_database_numbackends|pg_stat_database_deadlocks" | head -n 6
```
---
id: applicatie-health-readiness-liveness-probes
title: Applicatie health-, readiness- en liveness-probes inrichten
category: applicaties-databases
subcategory: Beschikbaarheid en orkestratie
description: Uitleg en configuratie van health, readiness, liveness en startup probes om containers en webapplicaties stabiel en beschikbaar te houden.
kind: concept
platform: Kubernetes / Docker / Linux
difficulty: gemiddeld
tech: [Kubernetes, Docker, HTTP, REST]
tags: [health check, readiness probe, liveness probe, startup probe, kubernetes, docker, load balancer, beschikbaarheid, uptime, monitoring, http, containers]
wp: [B1-K1-W3, P2-K1-W2, P2-K2-W1]
related: [docker-compose-applicatiestack, reverse-proxy-load-balancing-concept, http-statuscodes-rest, database-monitoring-belangrijkste-kpi-metrics]
status: general
errorcodes: []
source: Kubernetes Documentation - Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik health-, readiness- en liveness-probes zodat een orchestrator (zoals Kubernetes of Docker) of load balancer automatisch kan bepalen of een applicatie gestart is, verkeer mag ontvangen of vastgelopen is en opnieuw moet worden gestart. Goed ontworpen probes voorkomen gebruikersfouten tijdens deployments en versnellen zelfherstel.

## Verschil tussen de drie probetypes

| Probetype | Vraag die wordt gesteld | Actie bij falen | Typisch endpoint |
| :--- | :--- | :--- | :--- |
| Startup probe | Is de applicatie al klaar met opstarten? | Blokkeert liveness/readiness; herstart na max pogingen | `GET /health/startup` |
| Readiness probe | Kan deze instantie nu verkeer verwerken? | Haalt instantie tijdelijk uit load balancer / Service | `GET /health/ready` |
| Liveness probe | Leeft het proces nog zonder deadlock? | Herstart de container automatisch | `GET /health/live` |

> [!VERIFIEER]
> De exacte veldnamen (`startupProbe`, `readinessProbe`, `livenessProbe`) gelden voor Kubernetes; Docker Compose gebruikt één `healthcheck`-blok en reverse proxies zoals NGINX of HAProxy hanteren eigen healthcheck-directives. Controleer altijd de syntaxis van jouw platformversie.

## Configuratievoorbeeld in Kubernetes

In dit manifest krijgt de applicatie ruim de tijd om op te starten via `startupProbe`, controleert `readinessProbe` of de database bereikbaar is en blijft `livenessProbe` lichtgewicht zodat een korte databasestoring geen herstartstorm veroorzaakt.

```yaml change
apiVersion: apps/v1
kind: Deployment
metadata:
  name: order-api
spec:
  replicas: 2
  selector:
    matchLabels:
      app: order-api
  template:
    metadata:
      labels:
        app: order-api
    spec:
      containers:
        - name: order-api
          image: registry.contoso.local/apps/order-api:2.4.1
          ports:
            - containerPort: 8080
          startupProbe:
            httpGet:
              path: /health/startup
              port: 8080
            periodSeconds: 5
            failureThreshold: 12
          readinessProbe:
            httpGet:
              path: /health/ready
              port: 8080
            periodSeconds: 10
            timeoutSeconds: 2
            failureThreshold: 3
          livenessProbe:
            httpGet:
              path: /health/live
              port: 8080
            periodSeconds: 15
            timeoutSeconds: 2
            failureThreshold: 3
```

## Ontwerprichtlijnen voor endpoints

- Laat `/health/live` alleen de eigen procesgezondheid controleren en retourneer HTTP `200 OK`; voer hier geen externe database- of API-calls uit.
- Laat `/health/ready` wel kritieke interne afhankelijkheden toetsen (zoals een snelle database-ping) en retourneer HTTP `503 Service Unavailable` als verkeer tijdelijk niet verwerkt kan worden.
- Houd de uitvoertijd van elke probe ruim onder `timeoutSeconds` (bij voorkeur onder 100 ms) en log succesvolle probes niet op `INFO`-niveau om logvervuiling te voorkomen.

## Voorbeeld

Vanaf beheerhost `SRV-APP01` (`10.20.10.20`, `contoso.local`) test je het readiness-endpoint van `order-api` direct met `curl`.

```bash safe
curl -i --max-time 2 http://10.20.10.20:8080/health/ready
```

```text output
HTTP/1.1 200 OK
Content-Type: application/json
Date: Tue, 02 Dec 2026 10:15:08 GMT
Content-Length: 58

{"status":"ready","checks":{"database":"up","cache":"up"}}
```

## Veelvoorkomende fouten

- **Externe afhankelijkheden opnemen in de liveness probe**: als de database even niet bereikbaar is, falen alle liveness probes en herstarten alle applicatiecontainers tegelijk (cascading failure).
- **Te korte opstarttijd zonder startup probe**: trage Java- of .NET-applicaties worden door een te vroege liveness probe in een eindeloze `CrashLoopBackOff` geduwd.
- **Zware queries uitvoeren in een health endpoint**: elke 5 seconden een complexe `SELECT` op meerdere containers legt onnodige belasting op de productiedatabase.
- **Health endpoints zonder afscherming publiek publiceren**: gedetailleerde versienummers of interne hostnamen in de JSON-body geven aanvallers waardevolle verkenningsinformatie.

## Controle achteraf

Controleer in Kubernetes of de pods op `Running` en `READY 1/1` staan en of er geen onverwachte probe-waarschuwingen in de events voorkomen.

```bash safe
kubectl get pods -l app=order-api && kubectl describe pod -l app=order-api | grep -E "Liveness|Readiness|Startup|Unhealthy"
```
---
id: applicatie-feature-flags-veilig-uitrollen-terugdraaien
title: Feature flags gebruiken voor veilig uitrollen en snel terugdraaien
category: applicaties-databases
subcategory: Releasebeheer
description: Praktische aanpak om nieuwe functionaliteit gefaseerd uit te rollen en zonder nieuwe deployment terug te draaien met feature flags.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Feature Flags, CI/CD, JSON, REST]
tags: [feature flags, feature toggles, canary release, rollback, terugdraaien, release management, deployment, kill switch, a/b testing, devops, applicatiebeheer, continuiteit]
wp: [B1-K1-W2, P2-K1-W2, P2-K2-W2]
related: [applicatie-health-readiness-liveness-probes, reverse-proxy-load-balancing-concept, docker-compose-applicatiestack, database-schema-naming-conventions-sleutels-indexen]
status: practice
errorcodes: []
source: Martin Fowler - Feature Toggles (aka Feature Flags) | https://martinfowler.com/articles/feature-toggles.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik feature flags (ook wel feature toggles genoemd) om het uitrollen van code te scheiden van het activeren van nieuwe functionaliteit voor eindgebruikers. Zo kun je wijzigingen eerst testen voor interne beheerders, daarna gefaseerd aanzetten voor een klein percentage gebruikers en bij een incident binnen seconden terugdraaien zonder een volledige rollback-deployment.

## Typen feature flags en levensduur

| Type flag | Doel | Typische levensduur | Voorbeeld |
| :--- | :--- | :--- | :--- |
| Release flag | Nieuwe functie stapsgewijs uitrollen | Dagen tot weken | `checkout_v2_enabled` |
| Ops / Kill switch | Zware of externe koppeling direct uitschakelen bij storing | Langdurig (operationeel) | `external_pdf_export_enabled` |
| Experiment flag | Variant A en B vergelijken op gedrag of snelheid | Weken | `search_ranking_algo_b` |
| Permission flag | Functie alleen beschikbaar voor specifieke klantgroepen | Langdurig | `b2b_bulk_ordering` |

> [!VERIFIEER]
> De exacte configuratievorm verschilt per platform (bijvoorbeeld JSON/YAML in een configservice, Azure App Configuration, Unleash of LaunchDarkly). Controleer altijd hoe snel jouw applicatie gewijzigde flagwaarden ververst en welke fallbackwaarde geldt bij netwerkverlies.

## Stappenplan voor veilig uitrollen en terugdraaien

1. Deploy de nieuwe applicatieversie met de feature flag standaard op `false` (fail-safe standaardwaarde).
2. Activeer de flag eerst alleen voor het interne testteam (op basis van groep of domein zoals `contoso.local`) en controleer logs en metrics.
3. Verhoog de uitrol stapsgewijs (bijvoorbeeld 10%, 50%, 100%) terwijl je foutpercentages en responstijden bewaakt.
4. Zet bij stijgende 5xx-fouten of prestatieverlies direct `enabled: false` (kill switch) om de oude codepaden zonder herdeploy te herstellen.
5. Verwijder tijdelijke release flags en oude codepaden binnen een afgesproken termijn (bijv. 2 sprints) nadat de functie stabiel op 100% staat.

```json change
{
  "environment": "production",
  "updatedAt": "2026-12-02T10:30:00Z",
  "flags": {
    "checkout_v2_enabled": {
      "enabled": true,
      "rolloutPercentage": 10,
      "allowedGroups": ["it-ops@contoso.local", "qa-team@contoso.local"],
      "fallbackValue": false,
      "owner": "team-commerce",
      "removeAfter": "2026-12-20"
    },
    "external_pdf_export_enabled": {
      "enabled": true,
      "rolloutPercentage": 100,
      "fallbackValue": false,
      "owner": "team-platform",
      "type": "kill-switch"
    }
  }
}
```

## Voorbeeld

Tijdens een canary-uitrol op `SRV-APP01` (`10.20.10.20`, `contoso.local`) stijgt het aantal HTTP 500-fouten op de nieuwe checkout. Via de interne configuratie-API schakel je `checkout_v2_enabled` direct terug naar `false`.

```bash change
curl -s -X PATCH http://10.20.10.20:8090/api/v1/flags/checkout_v2_enabled \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $FLAG_ADMIN_TOKEN" \
  -d '{"enabled": false, "rolloutPercentage": 0}'
```

```text output
{"flag":"checkout_v2_enabled","enabled":false,"rolloutPercentage":0,"revision":42,"appliedAt":"2026-12-02T10:36:14Z"}
```

## Veelvoorkomende fouten

- **Tijdelijke release flags nooit opruimen**: oude, ongebruikte flags stapelen zich op tot technische schuld en maken het moeilijk om te voorspellen welk codepad in productie draait.
- **Geen veilige standaardwaarde instellen**: als de flagservice onbereikbaar is, mag de applicatie niet crashen; definieer altijd een veilige `fallbackValue` in de applicatie zelf.
- **Incompatibele databasewijzigingen achter een flag zetten**: een feature flag kan applicatielogica terugdraaien, maar een verwijderde databasekolom niet; voer schemawijzigingen daarom altijd achterwaarts compatibel uit (expand-and-contract).
- **Geen auditlogging bij flagwijzigingen**: zonder registratie van wie wanneer een flag omzette, is het tijdens een incident onduidelijk wat de oorzaak van afwijkend gedrag is.

## Controle achteraf

Verifieer direct na het activeren of terugdraaien van een flag of alle applicatie-instanties de nieuwe revisie hebben geladen en of het foutpercentage terugkeert naar het normale niveau.

```bash safe
curl -s http://10.20.10.20:8090/api/v1/flags/checkout_v2_enabled | grep -E "enabled|revision"
```
