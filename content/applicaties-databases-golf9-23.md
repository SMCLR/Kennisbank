---
id: appdb-data-parquet-avro-orc-formaten
title: Kolomgeoriënteerde bestandsformaten (Parquet, ORC) versus rijgeoriënteerd (Avro, CSV, JSONL)
category: applicaties-databases
subcategory: Databasebeheer
description: Vergelijkt kolomgeoriënteerde en rijgeoriënteerde bestandsformaten voor data-opslag, analytics en data-uitwisseling met praktijkvoorbeelden in DuckDB en Python.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Apache Parquet, Apache Avro, Apache ORC, DuckDB, JSONL]
tags: [parquet, avro, orc, csv, jsonl, kolomgeorienteerd, rijgeorienteerd, data-engineering, analytics, bestandsformaten]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-import-export-csv-bulk, appdb-data-etl-vs-elt-architectuur, appdb-data-compressie-gzip-zstd-lz4-backups]
status: practice
errorcodes: []
source: Apache Parquet Documentation | https://parquet.apache.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door het juiste bestandsformaat te kiezen voor data-opslag en uitwisseling voorkom je onnodig schijfverbruik, trage analytische queries en schemaproblemen bij datapipelines. Dit artikel legt uit wanneer je kiest voor kolomgeoriënteerde formaten zoals Parquet en ORC, en wanneer rijgeoriënteerde formaten zoals Avro, CSV of JSONL beter passen.

## Werking en kernbegrippen

Bij rijgeoriënteerde formaten (CSV, JSONL, Avro) worden alle kolommen van één record direct achter elkaar opgeslagen. Dat is efficiënt wanneer je hele rijen schrijft, streamt of opvraagt. Bij kolomgeoriënteerde formaten (Parquet, ORC) worden waarden van dezelfde kolom bij elkaar gezet. Analytische engines hoeven daardoor alleen de gevraagde kolommen te lezen (column pruning) en kunnen per kolom veel sterker comprimeren dankzij gelijke datatypen en herhalende waarden.

| Formaat | Opslagtype | Schema in bestand | Compressie | Typisch gebruik |
| --- | --- | --- | --- | --- |
| `Parquet` | Kolomgeoriënteerd | Ja (sterk getypeerd) | Zeer hoog (Snappy, Zstd) | Data lakes, analytics, BI, DuckDB, Spark |
| `ORC` | Kolomgeoriënteerd | Ja (sterk getypeerd) | Zeer hoog (Zlib, Zstd) | Hadoop/Hive-ecosystemen, grote batch-analytics |
| `Avro` | Rijgeoriënteerd | Ja (JSON-schema) | Goed (Deflate, Snappy) | Kafka-streaming, schema-evolutie, event-opslag |
| `JSONL` | Rijgeoriënteerd (tekst) | Nee (impliciet per regel) | Matig (extern gzip/zstd) | Logs, API-exports, semi-gestructureerde data |
| `CSV` | Rijgeoriënteerd (tekst) | Nee (alleen kopregel) | Matig (extern gzip/zstd) | Eenvoudige uitwisseling met Excel en legacy-systemen |

## Configuratie en commando's

Met DuckDB converteer je zonder zware clusterinfrastructuur direct een groot CSV- of JSONL-bestand naar gecomprimeerd Parquet en inspecteer je het schema en de metadata.

```bash safe
# Inspecteer het automatisch herkende schema van een CSV-bestand
duckdb -c "DESCRIBE SELECT * FROM read_csv_auto('orders.csv');"

# Vergelijk het aantal rijen en de kolomtypen in een bestaand Parquet-bestand
duckdb -c "SELECT column_name, column_type FROM (DESCRIBE SELECT * FROM 'orders.parquet');"
```

Schrijf een dataset weg als Parquet met Zstandard-compressie en vraag vervolgens slechts twee kolommen op om column pruning te benutten.

```sql change
-- Converteer een CSV-bron naar een Zstd-gecomprimeerd Parquet-bestand
COPY (
  SELECT
    order_id::BIGINT AS order_id,
    klant_id::INTEGER AS klant_id,
    orderdatum::DATE AS orderdatum,
    bedrag::DECIMAL(10,2) AS bedrag,
    status::VARCHAR AS status
  FROM read_csv_auto('orders.csv')
)
TO 'orders.parquet' (FORMAT PARQUET, COMPRESSION ZSTD, ROW_GROUP_SIZE 100000);
```

```sql safe
-- Lees alleen de benodigde kolommen en controleer de Parquet-metadata
SELECT status, COUNT(*) AS aantal, SUM(bedrag) AS omzet
FROM read_parquet('orders.parquet')
WHERE orderdatum >= DATE '2026-01-01'
GROUP BY status;

SELECT file_name, num_rows, total_compressed_size, total_uncompressed_size
FROM parquet_metadata('orders.parquet')
LIMIT 5;
```

## Voorbeeld

In de uitvoer van `parquet_metadata` zie je hoe sterk kolomopslag met Zstd comprimeert ten opzichte van ongecomprimeerde data.

```text output
┌────────────────┬──────────┬───────────────────────┬─────────────────────────┐
│   file_name    │ num_rows │ total_compressed_size │ total_uncompressed_size │
│    varchar     │  int64   │         int64         │          int64          │
├────────────────┼──────────┼───────────────────────┼─────────────────────────┤
│ orders.parquet │  100000  │               1428190 │                 9840120 │
└────────────────┴──────────┴───────────────────────┴─────────────────────────┘
```

In dit voorbeeld daalt de omvang van circa 9,8 MB naar 1,4 MB per row group, terwijl aggregaties op `status` en `bedrag` de overige kolommen volledig overslaan.

## Veelvoorkomende fouten

- Duizenden kleine Parquet-bestanden van enkele kilobytes aanmaken (small files problem), waardoor metadata-overhead de leesprestaties kelderen. Streef naar bestandsgroottes tussen 100 MB en 1 GB.
- Parquet gebruiken voor losse, frequente rij-updates of streaming per bericht; gebruik daarvoor een transactiedatabase of Avro in een message broker.
- Typen impliciet laten raden bij CSV-naar-Parquet-conversie, waardoor postcodes of klantnummers met voorloopnullen per ongeluk als integer worden opgeslagen.
- Geen rekening houden met schema-evolutie bij Avro of Parquet, waardoor downstream-jobs falen zodra een bron een extra kolom toevoegt.

## Controle achteraf

Controleer na conversie altijd of het aantal rijen en controlegetallen (zoals totalen) exact overeenkomen tussen bron en doelbestand.

```bash safe
duckdb -c "
  SELECT 'csv' AS bron, COUNT(*) AS rijen, SUM(bedrag::DECIMAL(10,2)) AS som FROM read_csv_auto('orders.csv')
  UNION ALL
  SELECT 'parquet' AS bron, COUNT(*) AS rijen, SUM(bedrag) AS som FROM read_parquet('orders.parquet');
"
```

---
id: appdb-data-dbt-sql-transformaties-testen
title: SQL-datatransformaties, documentatie en datatests versiebeheerd bouwen met dbt
category: applicaties-databases
subcategory: Databasebeheer
description: Beschrijft hoe je met dbt Core modulaire SQL-transformaties, automatische afhankelijkheden, datakwaliteitstests en documentatie opzet in een database of datawarehouse.
kind: procedure
platform: PostgreSQL
difficulty: gemiddeld
tech: [dbt Core, PostgreSQL, SQL, YAML, Git]
tags: [dbt, elt, sql-transformaties, datatests, lineage, datawarehouse, postgresql, versiebeheer, staging, datakwaliteit]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-data-etl-vs-elt-architectuur, appdb-data-idempotente-imports-staging-tabellen, appdb-data-apache-airflow-dags-orkestratie]
status: practice
errorcodes: []
source: dbt Documentation | https://docs.getdbt.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met dbt (data build tool) bouw je datatransformaties als herbruikbare SQL `SELECT`-modellen onder Git-versiebeheer. In plaats van losse opgeslagen procedures of handmatige scripts beheert dbt de uitvoeringsvolgorde (lineage), voert het geautomatiseerde datakwaliteitstests uit en genereert het actuele documentatie.

## Werking en kernbegrippen

dbt draait de T-stap (Transform) in een ELT-architectuur direct in de doeldatabase, zoals PostgreSQL, Snowflake of BigQuery. Via Jinja-macro's (`ref()` en `source()`) bouwt dbt automatisch een afhankelijkheidsgraaf (DAG). Elk model heeft een materialisatie die bepaalt hoe het resultaat in de database wordt opgeslagen.

| Materialisatie | Database-object | Voordeel | Wanneer inzetten |
| --- | --- | --- | --- |
| `view` | SQL View | Altijd actueel, geen extra opslag | Staging-modellen en lichte transformaties |
| `table` | Fysieke tabel | Snelle leesprestaties voor BI-tools | Marts en zwaardere aggregaties |
| `incremental` | Tabel met delta-insert/merge | Korte bouwtijd bij grote tabellen | Grote event- of transactietabellen |
| `ephemeral` | CTE in afhankelijke query | Geen extra objecten in schema | Kleine herbruikbare tussenstappen |

## Configuratie en commando's

Configureer eerst de databaseverbinding in `~/.dbt/profiles.yml` met omgevingsvariabelen zodat er geen wachtwoorden in Git belanden.

```yaml
# ~/.dbt/profiles.yml
analytics_project:
  target: dev
  outputs:
    dev:
      type: postgres
      host: "{{ env_var('DBT_PG_HOST') }}"
      port: 5432
      user: "{{ env_var('DBT_PG_USER') }}"
      password: "{{ env_var('DBT_PG_PASSWORD') }}"
      dbname: analytics
      schema: dbt_dev
      threads: 4
```

Maak daarna een staging-model (`models/staging/stg_orders.sql`) en een bijbehorend YAML-bestand met datatests (`models/staging/stg_orders.yml`).

```sql change
-- models/staging/stg_orders.sql
{{ config(materialized='view') }}

SELECT
  id AS order_id,
  customer_id,
  CAST(order_date AS DATE) AS order_date,
  CAST(total_amount AS NUMERIC(12, 2)) AS total_amount,
  LOWER(TRIM(status)) AS status
FROM {{ source('raw_shop', 'orders') }}
WHERE id IS NOT NULL
```

```yaml
# models/staging/stg_orders.yml
version: 2

models:
  - name: stg_orders
    description: "Opgeschoonde bestellingen uit de ruwe webshop-import."
    columns:
      - name: order_id
        tests:
          - unique
          - not_null
      - name: status
        tests:
          - accepted_values:
              values: ['nieuw', 'betaald', 'verzonden', 'geannuleerd']
```

Voer de verbindingscontrole uit, bouw de modellen en draai direct alle gedefinieerde datatests.

```bash safe
# Controleer configuratie en databaseverbinding
dbt debug
```

```bash change
# Bouw modellen en voer tests uit in één opdracht
dbt build --select stg_orders+
```

## Voorbeeld

Tijdens `dbt build` toont dbt per model en per test of de stap is geslaagd en hoeveel tijd deze kostte.

```text output
14:22:01  Running with dbt=1.8.7
14:22:02  Found 4 models, 6 data tests, 1 source
14:22:02  Concurrency: 4 threads (target='dev')
14:22:02  1 of 4 START sql view model dbt_dev.stg_orders ........................ [RUN]
14:22:02  1 of 4 OK created sql view model dbt_dev.stg_orders ................... [CREATE VIEW in 0.14s]
14:22:02  2 of 4 START test not_null_stg_orders_order_id ........................ [RUN]
14:22:02  3 of 4 START test unique_stg_orders_order_id .......................... [RUN]
14:22:02  2 of 4 PASS not_null_stg_orders_order_id .............................. [PASS in 0.08s]
14:22:02  3 of 4 PASS unique_stg_orders_order_id ................................ [PASS in 0.11s]
14:22:03  Done. PASS=4 WARN=0 ERROR=0 SKIP=0 TOTAL=4
```

Als een test zoals `unique` faalt, stopt `dbt build` de afhankelijke downstream-modellen zodat foutieve data niet doorstroomt naar dashboards.

## Veelvoorkomende fouten

- Hardcoded tabelnamen gebruiken in plaats van `{{ ref('modelnaam') }}` of `{{ source('bron', 'tabel') }}`, waardoor dbt de uitvoeringsvolgorde niet meer herkent.
- Wachtwoorden rechtstreeks in `profiles.yml` binnen de Git-repository plaatsen in plaats van `env_var()` te gebruiken.
- Incrementele modellen zonder `unique_key` configureren, wat bij herstarten van een mislukte run dubbele rijen veroorzaakt.
- Alle modellen als `table` materialiseren terwijl `view` volstaat, wat onnodige schijf-I/O en langere looptijden oplevert.

## Controle achteraf

Genereer de documentatie en controleer via `dbt list` of alle verwachte modellen en tests in het project zijn opgenomen.

```bash safe
dbt list --resource-type model
dbt list --resource-type test
dbt docs generate
```

---
id: appdb-data-apache-airflow-dags-orkestratie
title: Geplande ETL-pipelines orkestreren en monitoren met Apache Airflow DAG's
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je met Apache Airflow betrouwbare ETL-workflows als Python-DAG's definieert, plant, herstart en bewaakt.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Apache Airflow, Python, PostgreSQL, Docker, Cron]
tags: [airflow, dag, etl, orkestratie, scheduler, backfill, retries, pipelines, python, monitoring]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-data-dbt-sql-transformaties-testen, appdb-data-etl-vs-elt-architectuur, appdb-data-idempotente-imports-staging-tabellen]
status: practice
errorcodes: []
source: Apache Airflow Documentation | https://airflow.apache.org/docs/apache-airflow/stable/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Losse cronjobs zijn lastig te bewaken zodra ETL-stappen van elkaar afhankelijk zijn, herpogingen nodig hebben of achteraf opnieuw gedraaid moeten worden. Met Apache Airflow definieer je workflows als code in een Directed Acyclic Graph (DAG), inclusief afhankelijkheden, retries, alerts en logging per taak.

## Werking en kernbegrippen

Airflow bestaat uit een scheduler (plant taken), een webserver (UI en API), een metadata-database (status van runs en taken) en één of meer workers of executors die de taken daadwerkelijk uitvoeren. Een DAG beschrijft uitsluitend de orkestratie; de zware dataverwerking zelf laat je bij voorkeur over aan de database, dbt of een aparte verwerkingsengine.

| Begrip | Betekenis | Praktijkrichtlijn |
| --- | --- | --- |
| `DAG` | Gerichte acyclische graaf van taken | Houd DAG-bestanden licht; geen zware queries op topniveau |
| `Task / Operator` | Eén afgebakende stap (bijv. Bash, Python, SQL) | Maak elke taak idempotent zodat herstarten veilig is |
| `logical_date` | Het data-interval waarvoor de run geldt | Gebruik `{{ ds }}` in queries in plaats van `CURRENT_DATE` |
| `catchup` | Automatisch inhalen van gemiste intervallen | Zet op `False` tenzij historische backfills gewenst zijn |
| `retries` | Aantal automatische herpogingen bij fouten | Combineer met `retry_delay` voor tijdelijke netwerkfouten |

## Configuratie en commando's

Schrijf een overzichtelijke DAG met de TaskFlow API (`@dag` en `@task`) of standaard operators. In dit voorbeeld haalt een taak brongegevens op en start de vervolgtaak een dbt-transformatie.

```python
# dags/dagelijkse_verkoop_etl.py
from datetime import datetime, timedelta
from airflow.decorators import dag, task
from airflow.operators.bash import BashOperator

default_args = {
    "owner": "data-team",
    "retries": 2,
    "retry_delay": timedelta(minutes=5),
}

@dag(
    dag_id="dagelijkse_verkoop_etl",
    schedule="0 2 * * *",
    start_date=datetime(2026, 1, 1),
    catchup=False,
    max_active_runs=1,
    default_args=default_args,
    tags=["etl", "verkoop"],
)
def dagelijkse_verkoop_etl():
    @task()
    def controleer_bronbestand(ds=None):
        pad = f"/data/inbox/verkoop_{ds}.csv"
        print(f"Controleren van bronbestand: {pad}")
        return pad

    laad_staging = BashOperator(
        task_id="laad_staging",
        bash_command="python3 /opt/scripts/load_staging.py --date {{ ds }}",
    )

    draai_dbt = BashOperator(
        task_id="draai_dbt",
        bash_command="cd /opt/dbt/analytics && dbt build --select stg_verkoop+",
    )

    controleer_bronbestand() >> laad_staging >> draai_dbt

dagelijkse_verkoop_etl()
```

Valideer de DAG eerst via de Airflow CLI voordat je deze in productie activeert, en test desgewenst één taak geïsoleerd.

```bash safe
# Controleer of alle DAG-bestanden zonder Python-fouten laden
airflow dags list-import-errors

# Bekijk de herkende DAG's
airflow dags list
```

```bash change
# Test een losse taak voor een specifieke datum zonder scheduler-run
airflow tasks test dagelijkse_verkoop_etl controleer_bronbestand 2026-12-08

# Activeer de DAG en start handmatig een eenmalige run
airflow dags unpause dagelijkse_verkoop_etl
airflow dags trigger dagelijkse_verkoop_etl
```

## Voorbeeld

Na het draaien van `airflow dags list-import-errors` en `airflow tasks test` zie je direct of de taak zonder fouten slaagt en de verwachte `ds`-parameter ontvangt.

```text output
[2026-12-09T09:10:12.401+0000] {taskinstance.py:1215} INFO - Executing <Task(_PythonDecoratedOperator): controleer_bronbestand> on 2026-12-08
Controleren van bronbestand: /data/inbox/verkoop_2026-12-08.csv
[2026-12-09T09:10:12.435+0000] {python.py:240} INFO - Done. Returned value was: /data/inbox/verkoop_2026-12-08.csv
[2026-12-09T09:10:12.452+0000] {taskinstance.py:1340} INFO - Marking task as SUCCESS.
```

## Veelvoorkomende fouten

- Databasequeries of API-calls op topniveau van het DAG-bestand uitvoeren; de scheduler parseert elk DAG-bestand elke paar seconden, waardoor de bronserver overbelast raakt.
- `catchup=True` (de standaardwaarde) laten staan bij een `start_date` ver in het verleden, waardoor Airflow direct honderden historische runs tegelijk start.
- Grote datasets doorgeven via XCom (`return` in een taak); XCom wordt opgeslagen in de metadata-database en is alleen bedoeld voor kleine parameters of bestandspaden.
- `datetime.now()` gebruiken als `start_date`, waardoor de scheduler de starttijd continu verschuift en de DAG nooit op het verwachte moment triggert.

## Controle achteraf

Controleer de status van de recente DAG-runs en verifieer dat er geen openstaande importfouten zijn.

```bash safe
airflow dags list-runs -d dagelijkse_verkoop_etl --no-backfill
airflow dags list-import-errors
```

---
id: appdb-data-debezium-cdc-kafka-streaming
title: Realtime databasewijzigingen streamen met Debezium Change Data Capture (CDC) en Kafka Connect
category: applicaties-databases
subcategory: Messaging
description: Legt uit hoe je met Debezium en Kafka Connect loggebaseerde Change Data Capture opzet op PostgreSQL om wijzigingen direct naar Kafka-topics te streamen.
kind: procedure
platform: Linux / Docker
difficulty: gevorderd
tech: [Debezium, Apache Kafka, Kafka Connect, PostgreSQL, WAL]
tags: [debezium, cdc, change-data-capture, kafka, kafka-connect, postgresql, logical-replication, streaming, wal, event-driven]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-change-data-capture-cdc-concept, rabbitmq-kafka-message-queue-concepten, appdb-data-parquet-avro-orc-formaten]
status: practice
errorcodes: []
source: Debezium Documentation | https://debezium.io/documentation/reference/stable/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Periodieke batch-extracties met `WHERE updated_at > ...` missen vaak verwijderde rijen (hard deletes) en belasten de productiedatabase met herhaalde polls. Met Debezium en Kafka Connect lees je wijzigingen direct uit de transactielog (WAL in PostgreSQL, binlog in MySQL) en publiceer je elk `INSERT`, `UPDATE` en `DELETE` vrijwel realtime naar Kafka.

## Werking en kernbegrippen

Debezium draait als source-connector binnen Kafka Connect. Voor PostgreSQL gebruikt Debezium logische replicatie via de `pgoutput`-plugin. Bij de eerste start maakt de connector een consistente snapshot van de geselecteerde tabellen en schakelt daarna naadloos over op het streamen van nieuwe WAL-events.

| Component / Instelling | Functie | Aandachtspunt |
| --- | --- | --- |
| `wal_level = logical` | Schakelt logische decodering in PostgreSQL in | Vereist een eenmalige herstart van PostgreSQL |
| `Replication Slot` | Houdt bij welke WAL-positie Debezium heeft gelezen | Een gestopte connector kan schijfruimte vullen met WAL |
| `Publication` | Bepaalt welke tabellen worden gerepliceerd | Beperk tot noodzakelijke tabellen voor lagere belasting |
| `REPLICA IDENTITY` | Bepaalt welke oude kolomwaarden bij `UPDATE`/`DELETE` meegaan | `DEFAULT` stuurt alleen primary key; `FULL` stuurt hele oude rij |
| `topic.prefix` | Voorvoegsel voor gegenereerde Kafka-topics | Format wordt `<prefix>.<schema>.<tabel>` |

## Configuratie en commando's

Bereid eerst PostgreSQL voor door logische replicatie te activeren en een aparte replicatiegebruiker met beperkte rechten aan te maken.

```ini change
# Fragment in postgresql.conf (vereist herstart van PostgreSQL)
wal_level = logical
max_wal_senders = 4
max_replication_slots = 4
max_slot_wal_keep_size = 4GB
```

```sql admin
-- Maak een dedicated Debezium-gebruiker en publicatie aan
CREATE ROLE debezium_cdc WITH LOGIN REPLICATION PASSWORD '<sterk-wachtwoord>';
GRANT USAGE ON SCHEMA public TO debezium_cdc;
GRANT SELECT ON TABLE public.orders, public.customers TO debezium_cdc;

CREATE PUBLICATION dbz_publication FOR TABLE public.orders, public.customers;
```

Registreer vervolgens de PostgreSQL-connector bij de Kafka Connect REST API.

```json
{
  "name": "pg-shop-cdc-connector",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "database.hostname": "pg-prod.example.internal",
    "database.port": "5432",
    "database.user": "debezium_cdc",
    "database.password": "<sterk-wachtwoord>",
    "database.dbname": "shopdb",
    "topic.prefix": "shop",
    "plugin.name": "pgoutput",
    "publication.name": "dbz_publication",
    "slot.name": "debezium_shop_slot",
    "table.include.list": "public.orders,public.customers",
    "heartbeat.interval.ms": "10000"
  }
}
```

```bash change
# Registreer de connector via de Kafka Connect REST API
curl -i -X POST -H "Accept:application/json" -H "Content-Type:application/json" \
  http://localhost:8083/connectors/ -d @pg-shop-cdc.json
```

## Voorbeeld

Een wijziging in `public.orders` verschijnt als gestructureerd JSON- of Avro-event in het topic `shop.public.orders` met `before`, `after` en het operatietype (`op`: `c` create, `u` update, `d` delete).

```text output
{
  "before": null,
  "after": {
    "order_id": 4821,
    "customer_id": 109,
    "status": "betaald",
    "amount_cents": 4995
  },
  "source": {
    "db": "shopdb",
    "schema": "public",
    "table": "orders",
    "lsn": 28491024
  },
  "op": "c",
  "ts_ms": 1765274412305
}
```

## Veelvoorkomende fouten

- `max_slot_wal_keep_size` niet instellen: als Kafka Connect langdurig uitvalt, blijft PostgreSQL WAL-segmenten bewaren voor het inactieve slot tot de schijf volloopt.
- Geen `heartbeat.interval.ms` configureren bij tabellen met weinig wijzigingen, waardoor de LSN van het replicatieslot achterblijft door verkeer op andere tabellen in dezelfde database.
- Schema-wijzigingen (zoals het hernoemen of verwijderen van kolommen) doorvoeren zonder afstemming met downstream consumers of een Schema Registry.
- De superuser-account gebruiken voor Debezium in plaats van een dedicated rol met `REPLICATION` en alleen `SELECT`-rechten op de relevante tabellen.

## Controle achteraf

Controleer zowel de status van de connector in Kafka Connect als de voortgang van het replicatieslot in PostgreSQL.

```bash safe
curl -s http://localhost:8083/connectors/pg-shop-cdc-connector/status
```

```sql safe
SELECT slot_name, active, restart_lsn, confirmed_flush_lsn,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS wal_lag
FROM pg_replication_slots;
```

---
id: appdb-data-jq-yq-json-yaml-verwerken
title: Grote JSON- en YAML-configuraties en API-uitvoer filteren en transformeren met jq en yq
category: applicaties-databases
subcategory: API en Integratie
description: Laat zien hoe je met jq en yq efficiënt complexe JSON- en YAML-bestanden doorzoekt, omzet naar CSV of tabellen en veilig wijzigt vanuit de shell.
kind: command
platform: Linux / Docker
difficulty: gemiddeld
tech: [jq, yq, JSON, YAML, Bash]
tags: [jq, yq, json, yaml, cli, api, configuratiebeheer, transformatie, filteren, csv-export]
wp: [P2-K1-W3, B1-K2-W2]
related: [json-yaml-xml-basis-validatie, sql-json-functies-per-dbms, appdb-data-csv-encoding-bom-delimiter-valkuilen]
status: practice
errorcodes: []
source: jq Manual | https://jqlang.github.io/jq/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In modern applicatie- en databasebeheer krijg je dagelijks te maken met omvangrijke JSON-antwoorden van REST API's en YAML-configuraties van Docker Compose, Kubernetes of dbt. Met `jq` (voor JSON) en `yq` (voor YAML) filter, transformeer en valideer je deze bestanden direct op de command-line zonder kwetsbare `grep`- of `sed`-constructies.

## Werking en kernbegrippen

Zowel `jq` als Mike Farah's `yq` (v4+) werken met pijplijn-expressies waarbij `.` het huidige object voorstelt. Je navigeert door geneste sleutels, pakt arrays uit met `.[]`, filtert met `select(...)` en bouwt nieuwe structuren of platte CSV-regels op. Omdat de parsers de volledige datastructuur begrijpen, blijven inspringing, escaping en aanhalingstekens altijd geldig.

| Expressie / Vlag | Tool | Werking |
| --- | --- | --- |
| `.items[] \| select(.status == "error")` | `jq` / `yq` | Filtert array-elementen op veldwaarde |
| `-r` (`--raw-output`) | `jq` | Geeft strings terug zonder omringende aanhalingstekens |
| `@csv` / `@tsv` | `jq` | Formatteert een array als geldige CSV- of TSV-regel |
| `--arg var waarde` | `jq` | Geeft een shell-variabele veilig door zonder escaping-risico |
| `-i` (in-place) | `yq` | Past een YAML-bestand direct aan met behoud van commentaar |
| `-o=json` / `-P` | `yq` | Converteert YAML naar JSON of andersom |

## Configuratie en commando's

Filter een API-respons met `jq`, tel fouten per service en exporteer geselecteerde velden direct naar CSV.

```bash safe
# Filter alle mislukte jobs en druk alleen id en foutmelding af zonder quotes
jq -r '.jobs[] | select(.status == "failed") | "\(.id): \(.error_message)"' jobs.json

# Exporteer geneste JSON-records naar CSV inclusief kopregel
jq -r '["id","klant","bedrag"], (.orders[] | [.id, .customer.name, .total]) | @csv' orders.json > orders_export.csv

# Gebruik een shell-variabele veilig via --arg
TARGET_ENV="production"
jq --arg env "$TARGET_ENV" '.services[] | select(.environment == $env) | .name' services.json
```

Inspecteer en wijzig een YAML-bestand met `yq` (Go-versie v4+) zonder opmaak of commentaar te breken.

```bash safe
# Lees de image-versie van de database-service uit docker-compose.yml
yq '.services.postgres.image' docker-compose.yml

# Converteer een YAML-configuratie naar JSON voor een API-call
yq -o=json '.' config.yaml
```

```bash change
# Werk de image-tag in-place bij in docker-compose.yml
yq -i '.services.postgres.image = "postgres:16.4-alpine"' docker-compose.yml
```

## Voorbeeld

Bij het omzetten van een geneste JSON-export naar CSV met `jq -r` en `@csv` worden komma's en aanhalingstekens in waarden automatisch correct geëscaped.

```text output
"id","klant","bedrag"
1041,"Bakkerij De Korenaar, B.V.",125.5
1042,"Van Dijk ""Techniek""",89.0
```

De gegenereerde uitvoer kan zonder extra nabewerking worden ingelezen in PostgreSQL (`COPY ... CSV HEADER`) of Excel.

## Veelvoorkomende fouten

- De Python-versie van `yq` (wrapper rond `jq`) verwarren met de Go-versie van Mike Farah (`yq --version`), waardoor vlaggen zoals `-i` of `-o=json` andere syntax vereisen.
- Shell-variabelen direct in een `jq`-filter plakken met dubbele aanhalingstekens in plaats van `--arg`, wat leidt tot syntaxfouten of injectie bij speciale tekens.
- Zeer grote JSON-bestanden van meerdere gigabytes volledig in het geheugen laden zonder `--stream` of zonder JSONL (één JSON-object per regel) te gebruiken.
- Vergeten om `-r` mee te geven bij het opslaan van een waarde in een Bash-variabele, waardoor letterlijke aanhalingstekens (`"waarde"`) in de variabele terechtkomen.

## Controle achteraf

Valideer na een aanpassing altijd de syntax en bekijk de exacte wijziging met `diff` of `git diff`.

```bash safe
jq empty orders.json && echo "JSON is geldig"
yq '.' docker-compose.yml > /dev/null && echo "YAML is geldig"
git diff docker-compose.yml
```

---
id: appdb-data-csv-encoding-bom-delimiter-valkuilen
title: CSV-importproblemen oplossen: UTF-8 BOM, puntkomma vs komma, quotes en regeleinden (CRLF/LF)
category: applicaties-databases
subcategory: Databasebeheer
description: Helpt bij het opsporen en verhelpen van veelvoorkomende CSV-importfouten door tekencodering, UTF-8 BOM, scheidingstekens, aanhalingstekens en regeleinden.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: beginner
tech: [CSV, UTF-8, PostgreSQL, MySQL, Bash]
tags: [csv, encoding, utf8-bom, delimiter, puntkomma, crlf, lf, quotes, import-fouten, troubleshooting]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-import-export-csv-bulk, database-collation-charset-utf8mb4-problemen, appdb-data-idempotente-imports-staging-tabellen]
status: practice
errorcodes: []
source: RFC 4180 CSV Specification | https://datatracker.ietf.org/doc/html/rfc4180 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

CSV lijkt eenvoudig, maar in de praktijk zijn leveranciersbestanden en Excel-exports een grote bron van mislukte database-imports. Dit artikel laat zien hoe je tekencodering (Windows-1252 vs UTF-8), onzichtbare UTF-8 BOM-bytes, afwijkende delimiters (`;` vs `,`), foutieve quotes en Windows-regeleinden (`CRLF`) systematisch herkent en oplost.

## Werking en kernbegrippen

Nederlandse Excel-installaties slaan CSV-bestanden standaard op met een puntkomma (`;`) als scheidingsteken, een Windows-regeleinde (`\r\n` / CRLF) en vaak een UTF-8 Byte Order Mark (`EF BB BF`) of `Windows-1252`-codering. Database-importtools zoals PostgreSQL `COPY` of MySQL `LOAD DATA` verwachten standaard een komma, `LF` (`\n`) en UTF-8 zonder BOM.

| Symptoom bij import | Waarschijnlijke oorzaak | Snelle controle |
| --- | --- | --- |
| Eerste kolomnaam niet gevonden (`﻿id`) | UTF-8 BOM (`ef bb bf`) aan begin van bestand | `head -c 3 bestand.csv \| xxd` |
| Alle kolommen komen in één kolom terecht | Puntkomma (`;`) gebruikt terwijl parser `,` verwacht | `head -n 2 bestand.csv` |
| Tekens zoals `é`, `ë` of `€` worden `Ã©` of foutmelding | Bestand is `ISO-8859-1`/`CP1252` in plaats van UTF-8 | `file -i bestand.csv` |
| Laatste kolom bevat onzichtbare `\r` | Windows `CRLF`-regeleinden op Linux-import | `file bestand.csv` (`CRLF line terminators`) |
| Regel breekt halverwege af of `unterminated quote` | Losse dubbele quote in tekstveld niet geëscaped (`""`) | Zoek met `awk` of Python `csv`-module |

## Configuratie en commando's

Inspecteer altijd eerst de ruwe bytes en metadata van een CSV-bestand voordat je het in een database laadt.

```bash safe
# Controleer codering en regeleinden
file -i levering.csv
file levering.csv

# Controleer of het bestand start met een UTF-8 BOM (ef bb bf)
head -c 3 levering.csv | od -An -tx1

# Bekijk de eerste twee regels inclusief zichtbare \r-tekens
head -n 2 levering.csv | cat -A
```

Normaliseer het bestand vervolgens naar schoon UTF-8 zonder BOM en met Unix `LF`-regeleinden voordat je het importeert.

```bash change
# Converteer van Windows-1252 naar UTF-8 (alleen indien file -i cp1252/iso-8859-1 toont)
iconv -f WINDOWS-1252 -t UTF-8 levering.csv > levering_utf8.csv

# Verwijder een eventuele UTF-8 BOM en zet CRLF om naar LF
sed -e '1s/^\xEF\xBB\xBF//' -e 's/\r$//' levering_utf8.csv > levering_schoon.csv
```

Geef bij PostgreSQL `COPY` expliciet het scheidingsteken, de codering en het quote-teken op.

```sql change
COPY staging.levering (id, naam, bedrag)
FROM '/var/lib/postgresql/imports/levering_schoon.csv'
WITH (
  FORMAT csv,
  HEADER true,
  DELIMITER ';',
  QUOTE '"',
  ESCAPE '"',
  ENCODING 'UTF8'
);
```

## Voorbeeld

Uitvoer van de diagnosecommando's op een typische Nederlandse Excel-export laat direct zowel de BOM als `CRLF` en puntkomma's zien.

```text output
levering.csv: text/csv; charset=utf-8
levering.csv: UTF-8 Unicode (with BOM) text, with CRLF line terminators
 ef bb bf
M-oM-;M-?id;naam;bedrag^M$
101;CafM-CM-) De Hoek;42,50^M$
```

Na het verwijderen van de BOM (`M-oM-;M-?`) en de `\r` (`^M`), plus het opgeven van `DELIMITER ';'`, slaagt de import zonder fouten. Let er wel op dat Nederlandse decimalen met een komma (`42,50`) eerst als tekst in een staging-tabel moeten worden geladen en met `REPLACE(bedrag, ',', '.')::NUMERIC` worden omgerekend.

## Veelvoorkomende fouten

- `iconv -f WINDOWS-1252 -t UTF-8` uitvoeren op een bestand dat al UTF-8 is, waardoor dubbele codering (`mojibake`, zoals `Ã©`) ontstaat.
- Een CSV-bestand met `sed 's/;/,/g'` omzetten naar komma's, waardoor ook puntkomma's binnen tekstvelden (zoals omschrijvingen) kapotgaan.
- Decimale komma's (`42,50`) direct in een `NUMERIC`-kolom proberen te laden in plaats van via een tekstkolom in een staging-tabel te transformeren.
- Regeleinden binnen geciteerde tekstvelden (`"Regel 1\nRegel 2"`) met een simpele regel-voor-regel `sed` of `awk` kapotknippen.

## Controle achteraf

Controleer na het opschonen en importeren of er geen BOM, `\r`-tekens of verminkte tekens in de staging-tabel zijn terechtgekomen.

```sql safe
SELECT id, naam, LENGTH(naam), octet_length(naam)
FROM staging.levering
WHERE naam LIKE '%' || E'\r' || '%'
   OR naam LIKE E'\uFEFF%'
LIMIT 10;
```

---
id: appdb-data-etl-vs-elt-architectuur
title: ETL versus ELT in de praktijk: wanneer transformeer je vóór of ná het laden in de database?
category: applicaties-databases
subcategory: Databasebeheer
description: Vergelijkt ETL- en ELT-architecturen op prestaties, kosten, privacy en onderhoudbaarheid zodat je een onderbouwde keuze maakt voor datapipelines.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ETL, ELT, PostgreSQL, dbt, Datawarehouse]
tags: [etl, elt, data-engineering, architectuur, datawarehouse, privacy, pii, transformatie, staging, pipelines]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-data-dbt-sql-transformaties-testen, appdb-data-apache-airflow-dags-orkestratie, appdb-data-idempotente-imports-staging-tabellen]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het opzetten van een datapipeline moet je bepalen waar transformaties plaatsvinden: op een tussenliggende server vóór het laden (ETL: Extract, Transform, Load) of direct in de doeldatabase ná het laden van ruwe data (ELT: Extract, Load, Transform). Een verkeerde keuze leidt tot onnodige infrastructuurkosten, trage herverwerking of privacyrisico's.

## Werking en kernbegrippen

In een klassieke ETL-pipeline leest een script of integratietool data uit bronsystemen, voert aggregaties, anonimisering en opschoning uit in het geheugen van een verwerkingsserver en schrijft alleen het eindresultaat naar de database. Bij ELT laad je de ruwe gegevens zo snel mogelijk ongewijzigd in een `raw`- of `staging`-schema, waarna de database zelf (vaak aangestuurd door SQL of dbt) de transformaties uitvoert.

| Criterium | ETL (Transform vóór laden) | ELT (Transform ná laden) |
| --- | --- | --- |
| Doelsysteem | Traditionele OLTP/RDBMS met beperkte CPU | Krachtige PostgreSQL, ClickHouse of cloud-datawarehouse |
| Herverwerking bij bug | Brondata moet opnieuw uit bronsysteem worden gehaald | Ruwe data staat al in `raw`-laag; transformatie opnieuw draaien |
| Privacy en AVG (PII) | Sterk: persoonsgegevens kunnen vóór opslag worden gemaskeerd | Extra aandacht nodig: strikte scheiding en toegang op `raw`-schema |
| Complexe niet-SQL logica | Geschikt voor PDF-parsing, ML-modellen of API-verrijking | Minder geschikt; SQL is sterk in joins en aggregaties |
| Onderhoudbaarheid | Verspreid over Python/Java-scripts en SQL | Centraal in versiebeheerde SQL-modellen (zoals dbt) |

## Configuratie en commando's

In de praktijk wordt vaak een hybride patroon gebruikt: lichte privacy-filtering tijdens het extract-script (E-t-L), gevolgd door gestructureerde SQL-transformaties in de database (raw -> staging -> mart).

```sql admin
-- Richt gescheiden schema's en minimale rechten in voor een ELT-opzet in PostgreSQL
CREATE SCHEMA IF NOT EXISTS raw;
CREATE SCHEMA IF NOT EXISTS analytics;

CREATE ROLE etl_loader NOLOGIN;
CREATE ROLE bi_reader NOLOGIN;

GRANT USAGE, CREATE ON SCHEMA raw TO etl_loader;
GRANT USAGE ON SCHEMA analytics TO bi_reader;
-- bi_reader krijgt bewust GEEN toegang tot het raw-schema
```

Een typische ELT-transformatie leest uit `raw` en bouwt een opgeschoonde tabel in `analytics`, terwijl een ETL-stap persoonsgegevens al vóór het laden hashet of verwijdert.

```sql change
-- ELT-transformatie in de database: van ruwe JSON/tekst naar getypeerde analysetabel
CREATE TABLE IF NOT EXISTS analytics.fact_orders (
  order_id BIGINT PRIMARY KEY,
  order_date DATE NOT NULL,
  customer_hash TEXT NOT NULL,
  net_amount NUMERIC(12,2) NOT NULL
);

INSERT INTO analytics.fact_orders (order_id, order_date, customer_hash, net_amount)
SELECT
  r.order_id::BIGINT,
  r.order_date::DATE,
  r.customer_hash,
  ROUND((r.gross_amount::NUMERIC / 1.21), 2)
FROM raw.orders_import r
ON CONFLICT (order_id) DO UPDATE
SET net_amount = EXCLUDED.net_amount;
```

## Voorbeeld

Door toegang op schemaniveau te scheiden, zien BI-gebruikers uitsluitend de gecontroleerde `analytics`-laag en nooit ruwe bronbestanden.

```text output
Schema     | Owner      | Access privileges
-----------+------------+---------------------------------------
analytics  | dba_admin  | dba_admin=UC/dba_admin
           |            | bi_reader=U/dba_admin
raw        | dba_admin  | dba_admin=UC/dba_admin
           |            | etl_loader=UC/dba_admin
```

## Veelvoorkomende fouten

- Bij ELT onbeperkt ruwe persoonsgegevens (BSN, e-mail, adressen) in een `raw`-schema opslaan waar analisten direct leesrechten op hebben.
- Bij ETL grote joins tussen meerdere tabellen in Python/Pandas uitvoeren op een kleine applicatieserver, wat leidt tot Out-Of-Memory (OOM) crashes terwijl de database dit efficiënter kan.
- ELT-transformaties uitvoeren op dezelfde primaire productiedatabase die ook de live webapplicatie bedient, waardoor analytische queries locks en CPU-pieken veroorzaken.
- Geen bewaartermijn (retentie) instellen op `raw`-tabellen, waardoor de opslagkosten ongemerkt blijven groeien.

## Controle achteraf

Controleer de rechten op het `raw`- en `analytics`-schema om te verifiëren dat leesrollen geen ongewenste toegang tot ruwe brondata hebben.

```sql safe
SELECT
  nspname AS schema_naam,
  has_schema_privilege('bi_reader', oid, 'USAGE') AS bi_heeft_toegang,
  has_schema_privilege('etl_loader', oid, 'CREATE') AS loader_mag_schrijven
FROM pg_namespace
WHERE nspname IN ('raw', 'analytics');
```

---
id: appdb-data-idempotente-imports-staging-tabellen
title: Foutbestendige data-imports bouwen met staging-tabellen, validatie en MERGE/UPSERT
category: applicaties-databases
subcategory: Databasebeheer
description: Toont hoe je herhaalbare (idempotente) data-imports opzet met een staging-tabel, validatiechecks en atomische MERGE- of UPSERT-statements.
kind: procedure
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, SQL, Staging, MERGE, UPSERT]
tags: [idempotentie, staging, upsert, merge, data-import, transacties, datakwaliteit, etl, foutafhandeling, postgresql]
wp: [P2-K1-W3, B1-K3-W1]
related: [sql-upsert-merge-per-dbms, database-import-export-csv-bulk, appdb-data-csv-encoding-bom-delimiter-valkuilen]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/sql-merge.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als een importjob halverwege crasht en opnieuw wordt gestart, mag dat nooit leiden tot dubbele rijen of half geladen gegevens. Door imports idempotent te maken met een staging-tabel, voorafgaande validatie en een transactie met `MERGE` of `INSERT ... ON CONFLICT`, levert twee keer draaien van hetzelfde bestand exact hetzelfde eindresultaat op.

## Werking en kernbegrippen

Een foutbestendige import volgt altijd vier vaste fasen: leegmaken van de staging-tabel (`TRUNCATE`), ruwe data laden in staging (vaak met ruime `TEXT`-kolommen), valideren van de staging-data (duplicaten, lege sleutels, formaatfouten) en pas bij groen licht de productietabel atomisch bijwerken binnen één transactie.

| Fase | Actie | Bescherming tegen |
| --- | --- | --- |
| 1. Stage leegmaken | `TRUNCATE TABLE staging.artikelen;` | Restdata uit een eerdere mislukte run |
| 2. Ruw laden | `COPY` naar `UNLOGGED` staging-tabel | Snelle bulk-load zonder locks op productietabel |
| 3. Valideren | Controle op dubbele keys en `NULL`-waarden | Vervuiling van productiedata door slechte levering |
| 4. Atomische merge | `BEGIN; MERGE ...; COMMIT;` | Half bijgewerkte tabellen bij crash of timeout |

## Configuratie en commando's

Maak een `UNLOGGED` staging-tabel aan voor snelle bulk-loads (geen WAL-overhead op tijdelijke importdata) en een doeltabel met een unieke sleutel.

```sql admin
CREATE UNLOGGED TABLE IF NOT EXISTS staging.artikelen_import (
  artikelcode TEXT,
  omschrijving TEXT,
  prijs_raw TEXT,
  actief_raw TEXT
);

CREATE TABLE IF NOT EXISTS public.artikelen (
  artikelcode VARCHAR(32) PRIMARY KEY,
  omschrijving TEXT NOT NULL,
  prijs NUMERIC(10,2) NOT NULL,
  actief BOOLEAN NOT NULL DEFAULT true,
  bijgewerkt_op TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

Valideer de staging-tabel vóór de merge op dubbele sleutels en ongeldige bedragen. Als deze query rijen teruggeeft, breek je de import af.

```sql safe
-- Controleer op dubbele artikelcodes in dezelfde batch
SELECT artikelcode, COUNT(*) AS aantal
FROM staging.artikelen_import
GROUP BY artikelcode
HAVING COUNT(*) > 1 OR artikelcode IS NULL OR TRIM(artikelcode) = '';

-- Controleer of prijzen geldig numeriek zijn (met punt of komma)
SELECT artikelcode, prijs_raw
FROM staging.artikelen_import
WHERE prijs_raw !~ '^[0-9]+([.,][0-9]{1,2})?$';
```

Voer daarna de idempotente bijwerking uit met `MERGE` (PostgreSQL 15+) of `INSERT ... ON CONFLICT` binnen één transactie. Alleen daadwerkelijk gewijzigde rijen worden bijgewerkt via `IS DISTINCT FROM`.

```sql change
BEGIN;

MERGE INTO public.artikelen AS dst
USING (
  SELECT
    TRIM(artikelcode) AS artikelcode,
    TRIM(omschrijving) AS omschrijving,
    REPLACE(TRIM(prijs_raw), ',', '.')::NUMERIC(10,2) AS prijs,
    LOWER(TRIM(actief_raw)) IN ('1', 'true', 'ja', 'j') AS actief
  FROM staging.artikelen_import
) AS src
ON dst.artikelcode = src.artikelcode
WHEN MATCHED AND (
  dst.omschrijving IS DISTINCT FROM src.omschrijving
  OR dst.prijs IS DISTINCT FROM src.prijs
  OR dst.actief IS DISTINCT FROM src.actief
) THEN
  UPDATE SET
    omschrijving = src.omschrijving,
    prijs = src.prijs,
    actief = src.actief,
    bijgewerkt_op = now()
WHEN NOT MATCHED THEN
  INSERT (artikelcode, omschrijving, prijs, actief)
  VALUES (src.artikelcode, src.omschrijving, src.prijs, src.actief);

COMMIT;
```

## Voorbeeld

Wanneer je exact hetzelfde bestand een tweede keer importeert, herkent de voorwaarde met `IS DISTINCT FROM` dat er niets is gewijzigd en worden 0 rijen onnodig overschreven.

```text output
-- Eerste run (150 nieuwe artikelen):
MERGE 150
COMMIT

-- Tweede run met exact hetzelfde bestand (idempotent):
MERGE 0
COMMIT
```

Doordat ongewijzigde rijen niet opnieuw worden geschreven, voorkom je onnodige `dead tuples`, WAL-verkeer en tabelbloat in PostgreSQL.

## Veelvoorkomende fouten

- Rechtstreeks in de productietabel laden met `COPY`, waardoor een fout op regel 50.000 of een mislukte herstart de tabel blokkeert of in onduidelijke staat achterlaat.
- Dubbele sleutels in de staging-tabel niet eerst opsporen; `INSERT ... ON CONFLICT` en `MERGE` falen met een foutmelding als dezelfde sleutel tweemaal in één batch voorkomt.
- `UPDATE` uitvoeren zonder `IS DISTINCT FROM`-controle, waardoor elke nachtelijke run alle rijen herschrijft en autovacuum en replicatie onnodig belast.
- Een reguliere tabel gebruiken met `DELETE FROM staging` in plaats van `TRUNCATE`, wat onnodige vacuum-belasting en groeiende schijfruimte oplevert.

## Controle achteraf

Vergelijk het aantal rijen in staging met het aantal overeenkomende rijen in de productietabel om te bevestigen dat de volledige batch is verwerkt.

```sql safe
SELECT
  (SELECT COUNT(*) FROM staging.artikelen_import) AS rijen_in_staging,
  (SELECT COUNT(*) FROM public.artikelen a
   JOIN staging.artikelen_import s ON a.artikelcode = TRIM(s.artikelcode)) AS aanwezig_in_doel;
```

---
id: appdb-data-geografische-geojson-wkt-crs
title: Geografische dataformaten (GeoJSON, WKT, SRID 4326 vs 28992 Rijksdriehoek) in databases
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe geografische formaten (GeoJSON, WKT) en coördinaatsystemen (WGS84 / SRID 4326 en Rijksdriehoek / SRID 28992) werken in PostGIS en spatial databases.
kind: reference
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostGIS, PostgreSQL, GeoJSON, WKT, SRID]
tags: [postgis, geojson, wkt, srid, 4326, 28992, rijksdriehoek, wgs84, gis, geografische-data]
wp: [P2-K1-W3, B1-K3-W1]
related: [sql-json-functies-per-dbms, json-yaml-xml-basis-validatie, appdb-data-jq-yq-json-yaml-verwerken]
status: practice
errorcodes: []
source: PostGIS Documentation | https://postgis.net/documentation/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het opslaan van adressen, percelen of meetpunten in een database gaan projecten vaak de mist in met omgedraaide coördinaten (`lat/lon` vs `lon/lat`) of onjuiste afstandsberekeningen in graden in plaats van meters. Dit artikel legt de belangrijkste formaten (GeoJSON, WKT) en referentiesystemen (SRID 4326 en SRID 28992) uit met concrete PostGIS-voorbeelden.

## Werking en kernbegrippen

Een ruimtelijk object heeft twee onderdelen: de geometrie (zoals `POINT`, `LINESTRING` of `POLYGON`) en het coördinaatreferentiesysteem (CRS), aangeduid met een SRID (Spatial Reference Identifier). In Nederland worden vooral **EPSG:4326 (WGS84)** voor webkaarten/GPS en **EPSG:28992 (Amersfoort / RD New, Rijksdriehoek)** voor nauwkeurige metingen in meters gebruikt.

| Begrip / Formaat | Eenheid / Syntax | Kenmerk | Praktijkgebruik |
| --- | --- | --- | --- |
| `GeoJSON` | JSON (`[lon, lat]`) | Standaard altijd WGS84 (`4326`), lengtegraad eerst | Web-API's, Leaflet, Mapbox, OpenLayers |
| `WKT` | Tekst (`POINT(5.12 52.09)`) | Menselijk leesbaar, geen ingebedde SRID (EWKT wel) | Debuggen, CSV-imports, SQL-scripts |
| `SRID 4326` (WGS84) | Graden (lon, lat) | Wereldwijd systeem; `ST_Distance` op `geometry` geeft graden | GPS-data, webkaarten, internationale opslag |
| `SRID 28992` (RD New) | Meters (X, Y) | Nederlands vlak stelsel; exacte meters en m² | Kadaster, BAG, BGT, Nederlandse afstandsberekening |

## Configuratie en commando's

Activeer de PostGIS-extensie, maak een tabel met een getypeerde geometriekolom en een GiST-index aan, en laad gegevens vanuit WKT en GeoJSON.

```sql admin
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS locaties (
  id SERIAL PRIMARY KEY,
  naam TEXT NOT NULL,
  geom geometry(Point, 4326) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_locaties_geom ON locaties USING GIST (geom);
```

Voeg locaties in (let op: altijd eerst lengtegraad X / longitude, daarna breedtegraad Y / latitude) en bereken de exacte afstand in meters door te transformeren naar Rijksdriehoek (`28992`).

```sql change
-- Invoegen via WKT (Utrecht Centraal en Amsterdam Centraal)
INSERT INTO locaties (naam, geom) VALUES
  ('Utrecht Centraal', ST_GeomFromText('POINT(5.1102 52.0894)', 4326)),
  ('Amsterdam Centraal', ST_SetSRID(ST_GeomFromGeoJSON('{"type":"Point","coordinates":[4.9003,52.3791]}'), 4326));
```

```sql safe
-- Bereken de afstand in meters via SRID 28992 (Rijksdriehoek) en exporteer als GeoJSON
SELECT
  a.naam AS van,
  b.naam AS naar,
  ROUND(ST_Distance(ST_Transform(a.geom, 28992), ST_Transform(b.geom, 28992))::NUMERIC, 1) AS afstand_meter,
  ST_AsGeoJSON(a.geom) AS van_geojson
FROM locaties a
JOIN locaties b ON a.id < b.id;
```

## Voorbeeld

De uitvoer toont de hemelsbrede afstand in meters berekend in Rijksdriehoekscoördinaten naast de GeoJSON-representatie voor een web-frontend.

```text output
       van        |        naar        | afstand_meter |                    van_geojson
------------------+--------------------+---------------+---------------------------------------------------
 Utrecht Centraal | Amsterdam Centraal |       35281.4 | {"type":"Point","coordinates":[5.1102,52.0894]}
```

Met `ST_DWithin(ST_Transform(geom, 28992), ST_Transform(doel, 28992), 5000)` of het `geography`-datatype zoek je bovendien snel alle punten binnen een straal van 5 kilometer.

## Veelvoorkomende fouten

- Breedtegraad en lengtegraad omdraaien (`POINT(52.09 5.11)` in plaats van `POINT(5.11 52.09)`), waardoor Nederlandse locaties voor de kust van Somalië op de kaart belanden.
- `ST_Distance` direct uitvoeren op `geometry(Point, 4326)` en denken dat het resultaat meters is; het resultaat is dan in decimale graden.
- `ST_SetSRID` gebruiken waar `ST_Transform` bedoeld is: `ST_SetSRID` plakt alleen een ander label op dezelfde getallen zonder de coördinaten om te rekenen.
- Vergeten een `GIST`-index aan te maken op de geometriekolom, waardoor ruimtelijke joins (`ST_Intersects`, `ST_DWithin`) volledige tabelscans uitvoeren.

## Controle achteraf

Controleer het geregistreerde geometrietype, de SRID en de aanwezigheid van de ruimtelijke index.

```sql safe
SELECT f_table_name, f_geometry_column, srid, type
FROM geometry_columns
WHERE f_table_name = 'locaties';

SELECT naam, ST_IsValid(geom) AS geldig, ST_SRID(geom) AS srid
FROM locaties;
```

---
id: appdb-data-compressie-gzip-zstd-lz4-backups
title: Compressie-algoritmen (gzip, zstd, lz4, bzip2) kiezen voor snelle database-back-ups en restores
category: applicaties-databases
subcategory: Databasebeheer
description: Vergelijkt gzip, zstd, lz4 en bzip2 op compressiesnelheid, herstelsnelheid en bestandsgrootte voor database-back-ups zoals pg_dump en mysqldump.
kind: reference
platform: Linux / Docker
difficulty: gemiddeld
tech: [zstd, lz4, gzip, bzip2, pg_dump]
tags: [compressie, zstd, lz4, gzip, bzip2, backup, restore, pg_dump, mysqldump, rto]
wp: [P2-K1-W3, B1-K3-W2]
related: [database-backup-compressie-encryptie-testen, appdb-data-parquet-avro-orc-formaten, database-import-export-csv-bulk]
status: practice
errorcodes: []
source: Zstandard Documentation | https://facebook.github.io/zstd/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij grote databases bepaalt het gekozen compressie-algoritme niet alleen hoeveel opslagruimte een back-up kost, maar vooral hoe snel je een productieomgeving kunt herstellen tijdens een storing (RTO). Dit artikel helpt je kiezen tussen `gzip`, `zstd`, `lz4` en `bzip2` met directe voorbeelden voor `pg_dump` en streaming back-ups.

## Werking en kernbegrippen

Standaard `gzip` is single-threaded en stamt uit de jaren 90; bij databases van tientallen gigabytes wordt de CPU al snel de bottleneck. Moderne algoritmen zoals **Zstandard (`zstd`)** en **LZ4 (`lz4`)** zijn ontworpen voor hedendaagse multi-core servers. `zstd` haalt een betere compressieratio dan `gzip` tegen een veelvoud van de snelheid en ondersteunt multithreading (`-T0`), terwijl `lz4` focust op maximale doorvoer voor snelle restores.

| Algoritme | Compressiesnelheid | Decompressie (restore) | Compressieratio | Multithreading | Beste inzet |
| --- | --- | --- | --- | --- | --- |
| `zstd` (level 3-6) | Zeer hoog | Zeer hoog | Hoog | Ja (`-T0`) | Algemene standaard voor moderne database-back-ups |
| `lz4` | Extreem hoog | Extreem hoog | Gemiddeld | Beperkt / niet nodig | Snelle lokale dumps, WAL-compressie, minimale RTO |
| `gzip` (of `pigz`) | Gemiddeld | Hoog | Gemiddeld-hoog | Nee (`pigz` wel) | Maximale compatibiliteit met oudere systemen |
| `bzip2` | Zeer traag | Traag | Zeer hoog | Nee (`pbzip2` wel) | Koud archief waar hersteltijd geen rol speelt |

## Configuratie en commando's

PostgreSQL 16+ ondersteunt `zstd` en `lz4` direct in `pg_dump`. Voor oudere versies of voor `mysqldump` pipe je de uitvoer rechtstreeks door `zstd` of `lz4` heen.

```bash change
# PostgreSQL 16+: native Zstandard-compressie in custom/directory-formaat
pg_dump -h localhost -U backup_user -d shopdb -Fd -j 4 --compress=zstd:3 -f /backups/shopdb_20261209

# Streaming SQL-dump via zstd met automatische CPU-threads (-T0)
pg_dump -h localhost -U backup_user -d shopdb | zstd -T0 -3 -o /backups/shopdb_20261209.sql.zst

# Streaming MySQL/MariaDB-dump via lz4 voor maximale snelheid
mysqldump --single-transaction --routines -u backup_user -p shopdb | lz4 -1 > /backups/shopdb_20261209.sql.lz4
```

Het herstellen van een gecomprimeerde streaming back-up doe je eveneens zonder het bestand eerst volledig uit te pakken op schijf.

```bash change
# Herstellen vanuit een .sql.zst back-up zonder tussentijds uitpakken
zstd -dc /backups/shopdb_20261209.sql.zst | psql -h localhost -U postgres -d shopdb_restore
```

## Voorbeeld

Een praktijkvergelijking op een SQL-dump van 10 GB toont het grote verschil in doorlooptijd tussen traditionele en moderne compressie.

```text output
Algoritme        | Bestandsgrootte | Compressietijd | Decompressietijd
-----------------+-----------------+----------------+-----------------
Ongecomprimeerd  | 10.0 GB         | -              | -
gzip -6          |  2.1 GB         | 4m 18s         | 0m 52s
bzip2 -9         |  1.6 GB         | 14m 40s        | 4m 05s
lz4 -1           |  3.2 GB         | 0m 19s         | 0m 09s
zstd -T0 -3      |  1.9 GB         | 0m 28s         | 0m 16s
```

`zstd -T0 -3` levert in deze vergelijking een kleiner bestand op dan `gzip -6` en is zowel bij back-up als bij restore meerdere malen sneller.

## Veelvoorkomende fouten

- `zstd -19` of `bzip2 -9` gebruiken voor nachtelijke productie-back-ups; het hoogste compressieniveau kost extreem veel CPU en tijd voor slechts enkele procenten ruimtewinst.
- Back-ups dubbel comprimeren (bijvoorbeeld een `pg_dump -Fc` dat intern al comprimeert nogmaals door `gzip` halen), wat CPU verspilt zonder ruimtebesparing.
- Op een productieserver `zstd -T0` gebruiken zonder CPU-limiet terwijl de database zwaar belast is; beperk threads daar liever met bijvoorbeeld `-T2` of `nice -n 19`.
- Een back-up met `zstd` of `lz4` maken zonder te controleren of het betreffende decompressie-gereedschap ook op de uitwijkserver is geïnstalleerd.

## Controle achteraf

Test direct na het maken van de back-up de integriteit van het gecomprimeerde archief zonder het naar schijf uit te pakken.

```bash safe
# Controleer integriteit van het zstd-archief en bekijk compressieratio
zstd -t /backups/shopdb_20261209.sql.zst
zstd -l /backups/shopdb_20261209.sql.zst
```
