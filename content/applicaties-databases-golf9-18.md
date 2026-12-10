---
id: appdb-db-sqlite-fts5-json1-productie
title: SQLite in productie: FTS5 full-text search, JSON1-functies en PRAGMA-optimalisaties
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je SQLite productieklaar maakt met FTS5 full-text search, ingebouwde JSON-functies en gerichte PRAGMA-instellingen.
kind: procedure
platform: SQLite
difficulty: gemiddeld
tech: [SQLite, FTS5, JSON1, PRAGMA]
tags: [sqlite, fts5, full-text-search, json1, pragma, wal-mode, embedded-database, performance, productie]
wp: [P2-K1-W3, B1-K3-W2]
related: [sqlite-basis-cli-beheer, sqlite-wal-mode-concurrency-beheer, sql-json-functies-per-dbms]
status: practice
errorcodes: []
source: SQLite Documentation | https://www.sqlite.org/docs.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

SQLite wordt steeds vaker direct in productie ingezet voor webapplicaties, edge-diensten en lokale catalogi met honderden tot duizenden leesacties per seconde. Met de juiste `PRAGMA`-instellingen, de ingebouwde JSON-functies en een `FTS5`-index voorkom je lock-problemen en bouw je snelle zoek- en documentfunctionaliteit zonder losse databaseserver.

## Werking en kernbegrippen

Standaard start SQLite met conservatieve instellingen die zijn gericht op maximale compatibiliteit in plaats van hoge gelijktijdigheid. Voor productieworkloads combineer je Write-Ahead Logging (`WAL`), een ruime `busy_timeout` en een verhoogde geheugencache. Daarnaast ondersteunen moderne SQLite-builds (3.38+) standaard JSON-functies (voorheen de JSON1-extensie) en de virtuele tabelmodule `FTS5` voor snelle full-text zoekopdrachten met BM25-relevantiescore.

| Onderdeel | Functie / PRAGMA | Praktische richtwaarde of toepassing |
| --- | --- | --- |
| Concurrency | `PRAGMA journal_mode = WAL;` | Lezers en één schrijver werken gelijktijdig zonder elkaar te blokkeren |
| Duurzaamheid | `PRAGMA synchronous = NORMAL;` | Goede balans tussen schrijfprestaties en crashveiligheid in WAL-modus |
| Lock-wachttijd | `PRAGMA busy_timeout = 5000;` | Wacht tot 5000 ms bij tijdelijke schrijflocks in plaats van direct falen |
| Geheugencache | `PRAGMA cache_size = -64000;` | Reserveert circa 64 MB aan paginacache in RAM (negatieve waarde = KiB) |
| Integriteit | `PRAGMA foreign_keys = ON;` | Dwingt foreign-key constraints per verbinding af |
| Full-text search | `USING fts5(...)` | Maakt een geïndexeerde virtuele tabel met `MATCH`- en `bm25()`-ondersteuning |
| JSON-verwerking | `json_extract()` / `->` / `->>` | Leest en indexeert velden uit JSON-kolommen via gegenereerde kolommen |

## Configuratie en commando's

Stel de productie-PRAGMA's bij voorkeur direct in nadat de applicatie een databaseverbinding opent (`journal_mode` blijft persistent opgeslagen in het databasebestand, de overige instellingen gelden per sessie).

```sql admin
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA busy_timeout = 5000;
PRAGMA foreign_keys = ON;
PRAGMA cache_size = -64000;
PRAGMA temp_store = MEMORY;
```

Maak daarna een reguliere tabel met een JSON-kolom, een gegenereerde kolom voor snelle indexering en een externe-content `FTS5`-tabel die via triggers synchroon blijft.

```sql admin
CREATE TABLE artikelen (
  id INTEGER PRIMARY KEY,
  titel TEXT NOT NULL,
  inhoud TEXT NOT NULL,
  metadata TEXT NOT NULL CHECK (json_valid(metadata)),
  auteur TEXT GENERATED ALWAYS AS (json_extract(metadata, '$.auteur')) VIRTUAL
);

CREATE INDEX idx_artikelen_auteur ON artikelen(auteur);

CREATE VIRTUAL TABLE artikelen_fts USING fts5(
  titel,
  inhoud,
  content='artikelen',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);

CREATE TRIGGER artikelen_ai AFTER INSERT ON artikelen BEGIN
  INSERT INTO artikelen_fts(rowid, titel, inhoud)
  VALUES (new.id, new.titel, new.inhoud);
END;

CREATE TRIGGER artikelen_ad AFTER DELETE ON artikelen BEGIN
  INSERT INTO artikelen_fts(artikelen_fts, rowid, titel, inhoud)
  VALUES ('delete', old.id, old.titel, old.inhoud);
END;
```

Voer een full-text zoekopdracht uit met relevantiesortering (`bm25`) en combineer deze met een JSON-filter.

```sql safe
INSERT INTO artikelen (titel, inhoud, metadata) VALUES
  ('SQLite WAL optimalisatie', 'Gebruik WAL-modus voor betere concurrency in productie.', '{"auteur":"s.devries","tags":["sqlite","wal"]}'),
  ('JSON queries in SQLite', 'Met json_extract en gegenereerde kolommen blijven queries snel.', '{"auteur":"m.bakker","tags":["sqlite","json"]}');

SELECT a.id, a.titel, a.metadata ->> '$.auteur' AS auteur, round(bm25(artikelen_fts), 2) AS score
FROM artikelen_fts
JOIN artikelen a ON a.id = artikelen_fts.rowid
WHERE artikelen_fts MATCH 'WAL OR concurrency'
ORDER BY score;
```

## Voorbeeld

Uitvoer van een gecombineerde FTS5- en JSON-query via `sqlite3` in kolommenmodus:

```text output
id  titel                     auteur     score
--  ------------------------  ---------  -----
1   SQLite WAL optimalisatie  s.devries  -0.84
```

Bij `bm25()` in SQLite geldt dat een lagere (meer negatieve) waarde een hogere relevantie betekent; daarom sorteer je oplopend (`ORDER BY score`).

## Veelvoorkomende fouten

- `PRAGMA foreign_keys = ON` en `PRAGMA busy_timeout` slechts één keer tijdens migratie uitvoeren: deze instellingen zijn sessiegebonden en moeten bij elke nieuwe verbinding worden gezet.
- Vergeten om `AFTER UPDATE`- en `AFTER DELETE`-triggers toe te voegen voor een externe-content `FTS5`-tabel, waardoor de zoekindex vervuilt met verwijderde of verouderde tekst.
- Direct zoeken op `json_extract(metadata, '$.auteur')` zonder gegenereerde kolom of expression-index, wat bij grote tabellen tot een volledige table scan leidt.
- Het databasebestand op een netwerkshare (NFS/SMB) plaatsen in WAL-modus; WAL gebruikt gedeeld geheugen (`-shm`) en werkt alleen betrouwbaar op een lokaal bestandssysteem.

## Controle achteraf

Controleer via `sqlite3` de actieve PRAGMA-waarden, voer een integriteitscontrole op de FTS5-index uit en verifieer dat het queryplan de index gebruikt.

```sql safe
PRAGMA journal_mode;
PRAGMA synchronous;
PRAGMA busy_timeout;
INSERT INTO artikelen_fts(artikelen_fts) VALUES ('integrity-check');
EXPLAIN QUERY PLAN SELECT id, titel FROM artikelen WHERE auteur = 's.devries';
```

---
id: appdb-db-duckdb-parquet-analytics-cli
title: Lokale analytics op CSV- en Parquet-bestanden uitvoeren met DuckDB SQL
category: applicaties-databases
subcategory: Databasebeheer
description: Laat zien hoe je met de DuckDB CLI snel analytische SQL-queries, aggregaties en bestandsconversies uitvoert op grote CSV- en Parquet-bestanden zonder ETL-pipeline.
kind: procedure
platform: DuckDB
difficulty: gemiddeld
tech: [DuckDB, Parquet, CSV, SQL]
tags: [duckdb, parquet, csv, olap, analytics, kolomgeorienteerd, sql-cli, data-engineering, big-data]
wp: [P2-K1-W1, B1-K3-W1]
related: [database-import-export-csv-bulk, appdb-db-sqlite-fts5-json1-productie]
status: practice
errorcodes: []
source: DuckDB Documentation | https://duckdb.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor ad-hoc analyses op logbestanden, exports van gigabytes aan CSV-data of gepartitioneerde Parquet-datasets is het optuigen van een volledige datawarehouse vaak te zwaar. Met DuckDB voer je direct vanaf de commandoregel razendsnelle kolomgeoriënteerde (OLAP) SQL-queries uit op lokale bestanden en converteer je ruwe CSV-exports naar compacte Parquet-bestanden.

## Werking en kernbegrippen

DuckDB is een in-process analytische database, vergelijkbaar met SQLite qua gebruiksgemak, maar intern gebouwd met een gevectoriseerde, kolomgeoriënteerde query-engine. Bij het lezen van Parquet-bestanden past DuckDB automatisch projection pushdown (alleen benodigde kolommen lezen) en filter pushdown (rijgroepen overslaan op basis van metadata) toe. Hierdoor kun je datasets analyseren die groter zijn dan het beschikbare RAM-geheugen.

| Functie / Optie | Doel | Praktisch voordeel |
| --- | --- | --- |
| `read_csv_auto('pad/*.csv')` | Leest één of meerdere CSV-bestanden met automatische schemadetectie | Geen handmatige `CREATE TABLE` nodig voor verkenning |
| `read_parquet('data/**/*.parquet')` | Leest direct Parquet-bestanden inclusief glob-patronen | Leest alleen opgevraagde kolommen en relevante row groups |
| `hive_partitioning = true` | Herkent mapnamen zoals `jaar=2026/maand=12/` als kolommen | Slaat irrelevante mappen over tijdens filtering |
| `COPY (...) TO 'uit.parquet'` | Schrijft queryresultaten direct naar Parquet of CSV | Vervangt zware Python-scripts voor ETL en compressie |
| `SUMMARIZE <tabel/query>` | Toont min, max, null-aantallen en kwartielen per kolom | Razendsnelle datakwaliteitscontrole in één commando |
| `PRAGMA memory_limit='4GB'` | Begrenst het geheugengebruik en schrijft overloop naar schijf | Voorkomt OOM-crashes op werkstations en gedeelde servers |

## Configuratie en commando's

Start een interactieve sessie in geheugen of open een persistent DuckDB-bestand vanuit de terminal.

```bash safe
duckdb --version
duckdb analytics.duckdb
```

Inspecteer de structuur van een reeks CSV-bestanden en voer direct een aggregatie uit zonder de data eerst te importeren.

```sql safe
SET memory_limit = '4GB';
SET threads = 4;

DESCRIBE SELECT * FROM read_csv_auto('/data/logs/orders_2026_*.csv');

SELECT
  strftime(order_datum, '%Y-%m') AS maand,
  land,
  COUNT(*) AS aantal_orders,
  ROUND(SUM(bedrag), 2) AS omzet_eur
FROM read_csv_auto('/data/logs/orders_2026_*.csv')
WHERE status = 'afgerond'
GROUP BY ALL
ORDER BY maand, omzet_eur DESC;
```

Converteer de verwerkte CSV-data naar een gecomprimeerde Parquet-dataset met Hive-partitionering voor herhaald gebruik.

```sql admin
COPY (
  SELECT
    order_id,
    order_datum,
    EXTRACT(YEAR FROM order_datum) AS jaar,
    land,
    bedrag,
    status
  FROM read_csv_auto('/data/logs/orders_2026_*.csv')
) TO '/data/parquet/orders' (
  FORMAT PARQUET,
  COMPRESSION ZSTD,
  PARTITION_BY (jaar, land),
  OVERWRITE_OR_IGNORE true
);
```

Voer een snelle query direct vanuit Bash uit zonder interactieve prompt (handig in cronjobs of CI-pipelines).

```bash safe
duckdb -c "SELECT land, COUNT(*) AS aantal FROM read_parquet('/data/parquet/orders/**/*.parquet', hive_partitioning=true) WHERE jaar = 2026 GROUP BY land ORDER BY aantal DESC;"
```

## Voorbeeld

Resultaat van een niet-interactieve query op de gepartitioneerde Parquet-bestanden:

```text output
┌──────┬────────┐
│ land │ aantal │
├──────┼────────┤
│ NL   │ 184210 │
│ BE   │  62405 │
│ DE   │  41980 │
└──────┴────────┘
```

## Veelvoorkomende fouten

- Type-conflicten bij `read_csv_auto` wanneer een kolom in de eerste 20.000 regels cijfers bevat maar verderop tekst; gebruik `sample_size = -1` of `all_varchar = true` om het volledige bestand te scannen.
- Ongefilterde `SELECT *` op honderden grote Parquet-bestanden uitvoeren, waardoor het voordeel van kolomgeoriënteerd lezen vervalt.
- Een DuckDB-bestand tegelijk vanuit meerdere schrijfprocessen openen; net als SQLite staat DuckDB maar één schrijver tegelijk toe (voor parallel lezen gebruik je de vlag `-readonly`).
- Vergeten `temp_directory` in te stellen bij zeer grote joins of sorteringen op systemen met een kleine `/tmp`-partitie.

## Controle achteraf

Controleer met `EXPLAIN ANALYZE` of filter pushdown actief is en bekijk een volledige samenvatting van de Parquet-kolommen met `SUMMARIZE`.

```sql safe
EXPLAIN ANALYZE
SELECT land, SUM(bedrag)
FROM read_parquet('/data/parquet/orders/**/*.parquet', hive_partitioning=true)
WHERE jaar = 2026 AND land = 'NL'
GROUP BY land;

SUMMARIZE SELECT * FROM read_parquet('/data/parquet/orders/**/*.parquet', hive_partitioning=true);
```

---
id: appdb-db-neo4j-cypher-grafendatabase
title: Grafendatabases met Neo4j en Cypher-queries voor relatie- en netwerkanalyse
category: applicaties-databases
subcategory: NoSQL
description: Legt uit wanneer je een grafendatabase zoals Neo4j inzet en hoe je knopen, relaties, constraints en padanalyses schrijft met Cypher.
kind: concept
platform: Neo4j
difficulty: gemiddeld
tech: [Neo4j, Cypher, Graph Database, cypher-shell]
tags: [neo4j, cypher, grafendatabase, graph, relaties, nodes, netwerkanalyse, nosql, padanalyse]
wp: [B1-K3-W1, P2-K1-W1]
related: [nosql-redis-mongodb-concepten, appdb-db-qdrant-milvus-vectordatabase]
status: practice
errorcodes: []
source: Neo4j Documentation | https://neo4j.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In relationele databases worden queries met vier of meer opeenvolgende `JOIN`-operaties op sterk verbonden netwerken (zoals toegangsrechten, afhankelijkheden tussen microservices of fraudedetectie) snel traag en onoverzichtelijk. Met Neo4j sla je relaties op als eersteklas objecten en doorloop je complexe netwerken in milliseconden met de declaratieve querytaal Cypher.

## Werking en kernbegrippen

Neo4j gebruikt het Labeled Property Graph-model. In plaats van tabellen en foreign keys bestaat de database uit knopen (`Nodes`), gerichte relaties (`Relationships`) tussen knopen, labels (vergelijkbaar met entiteittypes) en eigenschappen (`Properties` als key-value paren). Dankzij index-free adjacency bevat elke knoop directe pointers naar zijn aanliggende relaties, waardoor de doorlooptijd afhangt van het aantal bezochte buurknopen in plaats van de totale grootte van de database.

| Concept | Cypher-notatie | Vergelijking met RDBMS |
| --- | --- | --- |
| Knoop (Node) | `(s:Service {naam: 'billing'})` | Rij in een entiteittabel |
| Label | `:Service`, `:Server` | Tabelnaam of categorie |
| Gerichte relatie | `-[:DEPENDS_ON {protocol: 'gRPC'}]->` | Koppeltabel / foreign key met metadata |
| Patroonmatching | `MATCH (a)-[:DEPENDS_ON*1..3]->(b)` | Recursieve CTE (`WITH RECURSIVE`) |
| Unieke constraint | `CREATE CONSTRAINT ... IS UNIQUE` | `UNIQUE`-index op een kolom |
| Idempotent aanmaken | `MERGE (n:Service {naam: 'api'})` | `INSERT ... ON CONFLICT DO NOTHING` |

## Configuratie en commando's

Maak verbinding met Neo4j via `cypher-shell` op de standaard Bolt-poort (`7687`).

```bash safe
cypher-shell -a bolt://localhost:7687 -u neo4j -p '<wachtwoord>'
```

Definieer eerst een unieke constraint zodat servicenamen niet dubbel worden aangemaakt en automatisch geïndexeerd zijn. Voeg daarna knopen en relaties toe voor een microservice-afhankelijkheidsgraaf.

```cypher
CREATE CONSTRAINT service_naam_uniek IF NOT EXISTS
FOR (s:Service) REQUIRE s.naam IS UNIQUE;

MERGE (gw:Service {naam: 'api-gateway', team: 'platform'})
MERGE (auth:Service {naam: 'auth-service', team: 'security'})
MERGE (ord:Service {naam: 'order-service', team: 'commerce'})
MERGE (db:Database {naam: 'orders-pg', type: 'PostgreSQL'})

MERGE (gw)-[:ROEPT_AAN {protocol: 'HTTPS'}]->(auth)
MERGE (gw)-[:ROEPT_AAN {protocol: 'gRPC'}]->(ord)
MERGE (ord)-[:ROEPT_AAN {protocol: 'gRPC'}]->(auth)
MERGE (ord)-[:SCHRIJFT_NAAR {poort: 5432}]->(db);
```

Voer een impactanalyse uit om te zien welke services (direct of indirect, tot 4 stappen diep) worden geraakt als `auth-service` uitvalt, of bereken het kortste pad tussen twee componenten.

```cypher
MATCH pad = (bron:Service)-[:ROEPT_AAN*1..4]->(doel:Service {naam: 'auth-service'})
RETURN bron.naam AS getroffen_service, length(pad) AS stappen, [n IN nodes(pad) | n.naam] AS route
ORDER BY stappen, getroffen_service;

MATCH p = shortestPath((a:Service {naam: 'api-gateway'})-[*..5]->(d:Database {naam: 'orders-pg'}))
RETURN [n IN nodes(p) | n.naam] AS kortste_pad;
```

## Voorbeeld

Uitvoer van de impactanalyse-query in `cypher-shell`:

```text output
+-----------------------------------------------------------------------------+
| getroffen_service | stappen | route                                         |
+-----------------------------------------------------------------------------+
| "api-gateway"     | 1       | ["api-gateway", "auth-service"]               |
| "order-service"   | 1       | ["order-service", "auth-service"]             |
| "api-gateway"     | 2       | ["api-gateway", "order-service", "auth-service"] |
+-----------------------------------------------------------------------------+
3 rows
ready to start consuming query after 4 ms, results consumed after 1 ms
```

## Veelvoorkomende fouten

- `CREATE` gebruiken in plaats van `MERGE` bij herhaalde importscripts, wat dubbele knopen en relaties veroorzaakt.
- Onbegrensde padqueries schrijven zoals `MATCH (a)-[*]->(b)` op een grote graaf; zonder bovengrens (`*1..5`) kan het geheugengebruik exploderen.
- Vergeten om indexen of unieke constraints aan te maken op startknopen van `MATCH`-clausules, waardoor Neo4j een volledige `NodeByLabelScan` uitvoert.
- Gehele grote binaire bestanden of omvangrijke JSON-documenten als node-property opslaan in plaats van alleen relatie-relevante kernvelden en een referentie-ID.

## Controle achteraf

Controleer de actieve indexen en constraints, en gebruik `PROFILE` om het exacte uitvoeringsplan en aantal database-hits van een query te meten.

```cypher
SHOW CONSTRAINTS;
SHOW INDEXES;

PROFILE
MATCH (s:Service {naam: 'api-gateway'})-[:ROEPT_AAN*1..3]->(doel:Service)
RETURN DISTINCT doel.naam;
```

---
id: appdb-db-cassandra-scylladb-wide-column
title: Apache Cassandra / ScyllaDB: partition keys, replication factor en tunable consistency
category: applicaties-databases
subcategory: NoSQL
description: Legt het datamodel en de schaalarchitectuur van Apache Cassandra en ScyllaDB uit, inclusief partition keys, clustering columns, replicatie en consistency levels.
kind: concept
platform: Cassandra / ScyllaDB
difficulty: gevorderd
tech: [Apache Cassandra, ScyllaDB, CQL, nodetool]
tags: [cassandra, scylladb, wide-column, nosql, partition-key, replication-factor, consistency, cql, distributed]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-sharding-vs-partitionering-vs-replicatie, nosql-redis-mongodb-concepten, appdb-db-cockroachdb-distributed-sql]
status: practice
errorcodes: []
source: Apache Cassandra Documentation | https://cassandra.apache.org/doc/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een applicatie miljoenen schrijfoperaties per seconde over meerdere datacenters moet verwerken zonder single point of failure, schiet een traditionele primary-replica database tekort. Apache Cassandra en het C++-alternatief ScyllaDB bieden een masterless wide-column architectuur waarbij je per query de balans tussen latentie, beschikbaarheid en consistentie bepaalt.

## Werking en kernbegrippen

In een Cassandra- of ScyllaDB-cluster zijn alle nodes gelijkwaardig (peer-to-peer ring). Data wordt verdeeld op basis van de **partition key**: een hashfunctie bepaalt welke nodes de partitie opslaan. Binnen een partitie sorteren **clustering columns** de rijen fysiek op schijf, waardoor bereikqueries (zoals tijdreeksen) zeer snel zijn. Omdat joins en ad-hoc filters zonder partition key niet efficiënt zijn, modelleer je tabellen altijd vanuit de benodigde queries (query-first datamodellering).

| Begrip / Instelling | Betekenis | Praktische vuistregel |
| --- | --- | --- |
| Partition key | Bepaalt op welke node(s) een rij belandt | Voorkom hotspots; combineer bijv. `(sensor_id, dag)` als samengestelde key |
| Clustering column | Bepaalt de sorteervolgorde binnen een partitie | Gebruik bijv. `tijdstip DESC` om nieuwste metingen direct te lezen |
| Replication Factor (`RF`) | Aantal kopieën van elke partitie in een datacenter | Standaard `RF = 3` in productie met `NetworkTopologyStrategy` |
| `ONE` / `LOCAL_ONE` | Eén replica bevestigt lees- of schrijfoperatie | Laagste latentie, maar risico op verouderde data (eventual consistency) |
| `LOCAL_QUORUM` | Meerderheid van replica's binnen het lokale datacenter (`floor(RF/2) + 1`) | Meest gebruikte standaard voor sterke consistentie (`R + W > RF`) |
| `ALL` | Alle replica's moeten antwoorden | Hoogste consistentie, maar één defecte node blokkeert de query |

## Configuratie en commando's

Open `cqlsh` en maak een keyspace aan met `NetworkTopologyStrategy` en een tabel met een samengestelde partition key (bucketing per dag) zodat partities niet onbeperkt groeien.

```sql admin
CREATE KEYSPACE IF NOT EXISTS telemetrie
WITH replication = {
  'class': 'NetworkTopologyStrategy',
  'dc1': 3
};

USE telemetrie;

CREATE TABLE IF NOT EXISTS sensor_metingen (
  sensor_id text,
  dag date,
  tijdstip timestamp,
  temperatuur double,
  status text,
  PRIMARY KEY ((sensor_id, dag), tijdstip)
) WITH CLUSTERING ORDER BY (tijdstip DESC)
  AND default_time_to_live = 2592000;
```

Stel in `cqlsh` het gewenste consistency level in en voer een schrijf- en bereikquery uit op een specifieke partitie.

```sql safe
CONSISTENCY LOCAL_QUORUM;

INSERT INTO sensor_metingen (sensor_id, dag, tijdstip, temperatuur, status)
VALUES ('rack-04-a', '2026-12-09', toTimestamp(now()), 23.4, 'OK');

SELECT tijdstip, temperatuur, status
FROM sensor_metingen
WHERE sensor_id = 'rack-04-a' AND dag = '2026-12-09'
LIMIT 10;
```

Controleer de gezondheid van de cluster-ring en de verdeling van de data met `nodetool`.

```bash safe
nodetool status telemetrie
nodetool tablestats telemetrie.sensor_metingen
```

## Voorbeeld

Uitvoer van `nodetool status telemetrie` in een gezond 3-node cluster (`UN` staat voor Up/Normal):

```text output
Datacenter: dc1
===============
Status=Up/Down
|/ State=Normal/Leaving/Joining/Moving
--  Address      Load       Tokens  Owns (effective)  Host ID                               Rack
UN  10.20.0.11   4.82 GiB   256     100.0%            a1b2c3d4-1111-4000-8000-000000000001  rack1
UN  10.20.0.12   4.79 GiB   256     100.0%            a1b2c3d4-2222-4000-8000-000000000002  rack2
UN  10.20.0.13   4.85 GiB   256     100.0%            a1b2c3d4-3333-4000-8000-000000000003  rack3
```

## Veelvoorkomende fouten

- `ALLOW FILTERING` gebruiken in productiequeries om zonder partition key te zoeken; dit dwingt een scan over alle nodes en veroorzaakt timeouts bij groeiende tabellen.
- Onbegrensde partities maken (bijvoorbeeld alleen `sensor_id` als partition key zonder datum-bucket), waardoor één partitie groter wordt dan 100 MB en compaction of garbage collection vertraagt.
- `SimpleStrategy` gebruiken in plaats van `NetworkTopologyStrategy`, wat latere uitbreiding naar meerdere racks of datacenters bemoeilijkt.
- Veel rijen individueel verwijderen (`DELETE`) zonder rekening te houden met tombstones; te veel tombstones binnen één partitie vertragen leesqueries of laten ze falen.

## Controle achteraf

Verifieer dat alle nodes `UN` zijn, controleer de gemiddelde en maximale partitiegrootte en plan periodieke repairs (`nodetool repair`) in.

```bash safe
nodetool describecluster
nodetool tablehistograms telemetrie sensor_metingen
```

---
id: appdb-db-cockroachdb-distributed-sql
title: Distributed SQL met CockroachDB: Raft-consensus, survivable zones en PostgreSQL-compatibiliteit
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe CockroachDB horizontale schaalbaarheid combineert met ACID-transacties via Raft-consensus, survival goals en PostgreSQL-wirecompatibiliteit.
kind: procedure
platform: CockroachDB
difficulty: gevorderd
tech: [CockroachDB, Distributed SQL, Raft, PostgreSQL]
tags: [cockroachdb, distributed-sql, raft, acid, survivable-zones, postgresql-compatibel, multi-region, high-availability]
wp: [P2-K1-W3, B1-K3-W2]
related: [database-sharding-vs-partitionering-vs-replicatie, appdb-db-cassandra-scylladb-wide-column, appdb-db-etcd-consul-key-value-beheer]
status: practice
errorcodes: []
source: CockroachDB Documentation | https://www.cockroachlabs.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele relationele databases zijn lastig horizontaal te schalen over meerdere beschikbaarheidszones zonder handmatige sharding of verlies van strikte ACID-garanties. CockroachDB biedt een gedistribueerde SQL-database die spreekt via het PostgreSQL-wireprotocol, automatisch data verdeelt in ranges en bij uitval van een node of zone zonder dataverlies blijft draaien.

## Werking en kernbegrippen

CockroachDB splitst alle tabeldata automatisch op in aaneengesloten key-value blokken van standaard 512 MiB, zogeheten **ranges**. Elke range wordt standaard 3-voudig gerepliceerd over verschillende nodes via het **Raft-consensusalgoritme**. Eén replica fungeert als leaseholder en bedient lees- en schrijfverzoeken; een schrijfoperatie slaagt zodra een quorum (minimaal 2 van de 3 replica's) deze bevestigt. Hierdoor biedt CockroachDB `SERIALIZABLE`-isolatie als standaard.

| Begrip / Instelling | Werking | Praktisch effect |
| --- | --- | --- |
| Range & Raft-groep | Automatische opsplitsing en replicatie van tabeldata | Horizontale schaling zonder handmatige sharding |
| Leaseholder | Coördineert lees- en schrijfverzoeken voor een range | Verlaagt leeslatentie door lokale afhandeling |
| `locality` vlag | Geeft regio en zone per node aan (`region=eu-west,zone=a`) | Maakt zone-bewuste replicaplaatsing mogelijk |
| `SURVIVE ZONE FAILURE` | Standaard survival goal voor multi-region databases | Database blijft beschikbaar bij uitval van één zone |
| `SURVIVE REGION FAILURE` | Vereist minimaal 3 regio's en 5 replica's per range | Database blijft online bij volledige regio-uitval |
| `SERIALIZABLE` isolatie | Voorkomt write skew en phantom reads | Applicaties moeten transactie-retries (`40001`) afhandelen |

## Configuratie en commando's

Start een node binnen een beveiligd cluster met expliciete locality-labels zodat Raft-replica's automatisch over verschillende zones worden gespreid.

```bash change
cockroach start \
  --certs-dir=/etc/cockroach/certs \
  --advertise-addr=10.30.1.11 \
  --join=10.30.1.11:26257,10.30.2.12:26257,10.30.3.13:26257 \
  --locality=region=eu-west,zone=eu-west-1a \
  --cache=.25 \
  --max-sql-memory=.25 \
  --background
```

Initialiseer het cluster eenmalig nadat de nodes draaien en open een SQL-sessie via `cockroach sql` (of een standaard PostgreSQL-client zoals `psql`).

```bash change
cockroach init --certs-dir=/etc/cockroach/certs --host=10.30.1.11:26257
```

```bash safe
psql "postgresql://example_app_user@10.30.1.11:26257/defaultdb?sslmode=verify-full&sslrootcert=/etc/cockroach/certs/ca.crt"
```

Configureer een database met regio-instellingen en bekijk de range-verdeling van een tabel.

```sql admin
CREATE DATABASE webshop PRIMARY REGION "eu-west";
ALTER DATABASE webshop SURVIVE ZONE FAILURE;

USE webshop;

CREATE TABLE bestellingen (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  klant_id UUID NOT NULL,
  totaal DECIMAL(10,2) NOT NULL,
  aangemaakt_op TIMESTAMPTZ DEFAULT now()
);
```

## Voorbeeld

Uitvoer van `cockroach node status` om te verifiëren dat alle drie de zones actief en live zijn:

```text output
  id |      address      |    sql_address    |  build  |            started_at            |            updated_at            |            locality            | is_available | is_live
-----+-------------------+-------------------+---------+----------------------------------+----------------------------------+--------------------------------+--------------+----------
   1 | 10.30.1.11:26257  | 10.30.1.11:26257  | v24.1.0 | 2026-12-09 08:10:12.402+00:00    | 2026-12-09 09:42:01.118+00:00    | region=eu-west,zone=eu-west-1a | true         | true
   2 | 10.30.2.12:26257  | 10.30.2.12:26257  | v24.1.0 | 2026-12-09 08:10:15.119+00:00    | 2026-12-09 09:42:01.304+00:00    | region=eu-west,zone=eu-west-1b | true         | true
   3 | 10.30.3.13:26257  | 10.30.3.13:26257  | v24.1.0 | 2026-12-09 08:10:18.904+00:00    | 2026-12-09 09:42:01.512+00:00    | region=eu-west,zone=eu-west-1c | true         | true
(3 rows)
```

## Veelvoorkomende fouten

- Sequentiële `SERIAL`-kolommen gebruiken als primary key; in een gedistribueerd cluster belanden alle nieuwe rijen dan in dezelfde laatste range (schrijf-hotspot). Gebruik daarom `UUID` (`gen_random_uuid()`).
- Geen client-side retry-logica inbouwen voor SQLSTATE `40001` (`serialization_failure`), wat onder hoge gelijktijdigheid op dezelfde rijen kan optreden.
- Een 2-node cluster bouwen voor hoge beschikbaarheid; Raft vereist altijd een oneven aantal nodes (minimaal 3) om een meerderheid te behouden als één node uitvalt.
- Klok-synchronisatie (NTP/Chrony) op de hosts verwaarlozen; te grote klokafwijking (`max_offset`) laat een CockroachDB-node zichzelf stoppen om transactie-consistentie te beschermen.

## Controle achteraf

Controleer de clusterstatus, het aantal under-replicated ranges (moet 0 zijn) en de replicaverdeling van de aangemaakte tabel.

```bash safe
cockroach node status --certs-dir=/etc/cockroach/certs --host=10.30.1.11:26257
```

```sql safe
SHOW RANGES FROM TABLE webshop.bestellingen;
SELECT count(*) AS under_replicated_ranges
FROM crdb_internal.ranges
WHERE array_length(replicas, 1) < 3;
```

---
id: appdb-db-pgvector-embeddings-vectorzoekopdracht
title: Vectorzoekopdrachten en AI-embeddings opslaan in PostgreSQL met pgvector (HNSW en IVFFlat)
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je AI-embeddings opslaat en doorzoekt in PostgreSQL met de pgvector-extensie, inclusief de keuze tussen HNSW- en IVFFlat-indexen.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, pgvector, HNSW, IVFFlat]
tags: [postgresql, pgvector, embeddings, vector-search, hnsw, ivfflat, rag, ai, cosine-distance]
wp: [P2-K1-W3, B1-K3-W2]
related: [postgresql-extensions-uuid-pgcrypto-citext, appdb-db-qdrant-milvus-vectordatabase]
status: practice
errorcodes: []
source: pgvector Documentation | https://github.com/pgvector/pgvector | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor semantisch zoeken, aanbevelingssystemen en Retrieval-Augmented Generation (RAG) wil je tekst- of beeld-embeddings naast je bestaande relationele data bewaren zonder een aparte database te beheren. Met de `pgvector`-extensie sla je vectoren direct op in PostgreSQL en combineer je vector-afstandsberekeningen in één ACID-transactie met reguliere `WHERE`-filters.

## Werking en kernbegrippen

`pgvector` voegt het datatype `vector(dimensies)` en afstandsoperatoren toe aan PostgreSQL. Een exacte zoekopdracht (zonder index) berekent de afstand tot elke rij en wordt traag boven tienduizenden rijen. Daarom gebruik je Approximate Nearest Neighbor (ANN)-indexen zoals **HNSW** (Hierarchical Navigable Small World) of **IVFFlat** (Inverted File Flat) om een snelle balans tussen zoeksnelheid en nauwkeurigheid (recall) te krijgen.

| Onderdeel / Index | Operator of Optie | Eigenschap en beste toepassing |
| --- | --- | --- |
| Cosinusafstand | `<=>` (`vector_cosine_ops`) | Standaardkeuze voor tekst-embeddings van taalmodellen |
| L2 (Euclidische afstand) | `<->` (`vector_l2_ops`) | Geschikt wanneer vectorlengte betekenis draagt |
| Negatief inproduct | `<#>` (`vector_ip_ops`) | Snelst bij vooraf genormaliseerde vectoren |
| HNSW-index | `USING hnsw (...)` | Hoge recall en snelle queries, geen trainingsfase nodig, wel meer RAM en langere bouwtijd |
| IVFFlat-index | `USING ivfflat (...)` | Sneller te bouwen en minder geheugen, maar vereist bestaande data vóór aanmaken |
| `hnsw.ef_search` | Sessieparameter (standaard `40`) | Hoger getal verhoogt recall ten koste van iets langere querytijd |

## Configuratie en commando's

Installeer op Debian/Ubuntu het bijpassende pakket voor jouw PostgreSQL-versie (bijvoorbeeld PostgreSQL 16) en activeer de extensie in de doeldatabase.

```bash change
sudo apt-get update
sudo apt-get install -y postgresql-16-pgvector
```

```sql admin
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE kennis_chunks (
  id BIGSERIAL PRIMARY KEY,
  document_id INT NOT NULL,
  categorie TEXT NOT NULL,
  tekst TEXT NOT NULL,
  embedding vector(1536) NOT NULL
);
```

Maak een HNSW-index aan voor cosinusafstand. Verhoog tijdelijk `maintenance_work_mem` in de sessie zodat het bouwen van de index in het geheugen blijft.

```sql admin
SET maintenance_work_mem = '1GB';

CREATE INDEX idx_kennis_chunks_embedding_hnsw
ON kennis_chunks
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);
```

Voer een semantische top-5 zoekopdracht uit (waarbij de query-embedding door de applicatie wordt aangeleverd) in combinatie met een metadatafilter.

```sql safe
SET hnsw.ef_search = 80;

SELECT id, document_id, left(tekst, 80) AS fragment,
       ROUND((1 - (embedding <=> '[0.012,-0.044,0.081,...]'::vector))::numeric, 4) AS overeenkomst
FROM kennis_chunks
WHERE categorie = 'netwerkbeheer'
ORDER BY embedding <=> '[0.012,-0.044,0.081,...]'::vector
LIMIT 5;
```

## Voorbeeld

Uitvoer van `EXPLAIN (ANALYZE, BUFFERS)` waarmee je controleert of PostgreSQL daadwerkelijk de HNSW-index gebruikt:

```text output
Limit  (cost=12.40..38.15 rows=5 width=84) (actual time=1.842..2.104 rows=5 loops=1)
  Buffers: shared hit=142
  ->  Index Scan using idx_kennis_chunks_embedding_hnsw on kennis_chunks  (cost=12.40..526.80 rows=100 width=84) (actual time=1.840..2.098 rows=5 loops=1)
        Order By: (embedding <=> '[0.012,-0.044,0.081,...]'::vector)
        Filter: (categorie = 'netwerkbeheer')
        Rows Removed by Filter: 18
Planning Time: 0.412 ms
Execution Time: 2.185 ms
```

## Veelvoorkomende fouten

- Een `IVFFlat`-index aanmaken op een lege tabel; IVFFlat berekent k-means clusters op basis van de bestaande rijen, waardoor een index op een lege tabel slechte zoekresultaten geeft.
- Een verkeerde operator-class kiezen bij het aanmaken van de index (bijvoorbeeld `vector_l2_ops` terwijl de query `<=>` gebruikt); PostgreSQL slaat de index dan volledig over.
- Sterk selectieve `WHERE`-filters combineren met een kleine `LIMIT` zonder iterative scan (`SET hnsw.iterative_scan = strict_order;` in pgvector 0.8+), waardoor minder dan het gevraagde aantal resultaten terugkomt.
- Dimensies mengen binnen één kolom; `vector(1536)` weigert vectoren van een ander embedding-model (zoals 768 of 3072 dimensies).

## Controle achteraf

Controleer de geïnstalleerde `pgvector`-versie, de indexgrootte en verifieer het uitvoeringsplan van een echte zoekopdracht.

```sql safe
SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';

SELECT indexname, pg_size_pretty(pg_relation_size(indexname::regclass)) AS index_grootte
FROM pg_indexes
WHERE tablename = 'kennis_chunks';
```

---
id: appdb-db-qdrant-milvus-vectordatabase
title: Gespecialiseerde vectordatabases (Qdrant / Milvus) voor semantisch zoeken en RAG-applicaties
category: applicaties-databases
subcategory: NoSQL
description: Vergelijkt gespecialiseerde vectordatabases zoals Qdrant en Milvus met relationele extensies en toont hoe je collecties, payload-filters en hybride zoekopdrachten beheert.
kind: reference
platform: Qdrant / Milvus
difficulty: gevorderd
tech: [Qdrant, Milvus, Vector Search, REST API]
tags: [qdrant, milvus, vectordatabase, rag, embeddings, hnsw, payload-filtering, quantization, semantisch-zoeken]
wp: [P2-K1-W1, B1-K3-W1]
related: [appdb-db-pgvector-embeddings-vectorzoekopdracht, appdb-db-meilisearch-typesense-instant-search]
status: practice
errorcodes: []
source: Qdrant Documentation | https://qdrant.tech/documentation/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een AI- of RAG-platform doorgroeit naar miljoenen tot miljarden embeddings, strakke latency-eisen stelt of geavanceerde opties vereist zoals scalar/binary quantization en gedistribueerde sharding, biedt een gespecialiseerde vectordatabase voordelen boven een algemene RDBMS-extensie. In deze referentie zie je hoe Qdrant en Milvus werken en hoe je een Qdrant-collectie inricht en beheert.

## Werking en kernbegrippen

Gespecialiseerde vectordatabases scheiden de opslag van hoogdimensionale vectoren en gestructureerde metadata (**payloads**), maar integreren payload-filtering direct in de HNSW-graafdoorloop (filterable HNSW). Daardoor blijft de recall hoog, zelfs als een filter 95% van de collectie uitsluit. Daarnaast verlaagt **quantization** (bijvoorbeeld float32 comprimeren naar int8) het RAM-verbruik tot een factor vier met minimaal kwaliteitsverlies.

| Kenmerk | Qdrant | Milvus |
| --- | --- | --- |
| Implementatie | Rust (enkele binary of Docker-container) | Go / C++ (standalone of gedistribueerd op Kubernetes) |
| Opslag- en clusterbeheer | Ingebouwde Raft-consensus, weinig externe afhankelijkheden | Gebruikt extern etcd, MinIO/S3 en Pulsar/Kafka in cluster-modus |
| Zoekmogelijkheden | Dense + sparse vectoren (hybride zoeken) en payload-indexen | Dense, sparse, multi-vector en GPU-versnelde indexen (CAGRA) |
| Compressie | Scalar (int8), Product en Binary Quantization | PQ, SQ8 en DiskANN voor zeer grote datasets op SSD |
| Beste inzetbaarheid | Kleine tot grote productieclusters met lage beheerlast | Zeer grootschalige enterprise-workloads (honderden miljoenen+ vectoren) |

## Configuratie en commando's

Start een lokale Qdrant-instantie met persistente opslag en een API-key via Docker.

```bash change
docker run -d --name qdrant-prod \
  -p 6333:6333 -p 6334:6334 \
  -v qdrant_storage:/qdrant/storage \
  -e QDRANT__SERVICE__API_KEY="<api_key>" \
  qdrant/qdrant:latest
```

Maak via de REST API een collectie aan met cosinusafstand en scalar quantization (`int8`), en definieer direct een payload-index op `afdeling` voor snelle pre-filtering.

```bash change
curl -X PUT "http://localhost:6333/collections/documenten" \
  -H "api-key: <api_key>" \
  -H "Content-Type: application/json" \
  -d '{
    "vectors": {
      "size": 768,
      "distance": "Cosine"
    },
    "quantization_config": {
      "scalar": {
        "type": "int8",
        "always_ram": true
      }
    }
  }'

curl -X PUT "http://localhost:6333/collections/documenten/index" \
  -H "api-key: <api_key>" \
  -H "Content-Type: application/json" \
  -d '{
    "field_name": "afdeling",
    "field_schema": "keyword"
  }'
```

Voer een vectorzoekopdracht uit met een payload-filter (bijvoorbeeld alleen documenten van `afdeling = "beheer"`).

```bash safe
curl -X POST "http://localhost:6333/collections/documenten/points/query" \
  -H "api-key: <api_key>" \
  -H "Content-Type: application/json" \
  -d '{
    "query": [0.021, -0.015, 0.048],
    "filter": {
      "must": [
        { "key": "afdeling", "match": { "value": "beheer" } }
      ]
    },
    "limit": 3,
    "with_payload": true
  }'
```

## Voorbeeld

JSON-antwoord van een collectie-statuscontrole (`GET /collections/documenten`) in Qdrant:

```text output
{
  "result": {
    "status": "green",
    "optimizer_status": "ok",
    "indexed_vectors_count": 420500,
    "points_count": 420500,
    "segments_count": 8,
    "payload_schema": {
      "afdeling": {
        "data_type": "keyword",
        "points": 420500
      }
    }
  },
  "status": "ok",
  "time": 0.0021
}
```

## Veelvoorkomende fouten

- Geen payload-index aanmaken op veelgebruikte filtervelden (`tenant_id`, `afdeling`, `datum`), waardoor gefilterde zoekopdrachten veel extra segmentscans veroorzaken.
- Qdrant of Milvus zonder authenticatie (`API_KEY` of RBAC) op `0.0.0.0` blootstellen op een gedeeld netwerk; een niet-beveiligde REST- of gRPC-poort laat iedereen collecties lezen of verwijderen.
- Vergeten om snapshots in te richten (`POST /collections/{naam}/snapshots`); vectordatabases met grote volumes moeten net als relationele databases op een herstelbaar back-upschema draaien.
- De vectordimensie van het embedding-model wijzigen zonder een nieuwe collectie en her-indexering aan te maken.

## Controle achteraf

Controleer de gezondheid van de service, de indexeringsstatus van de collectie en maak een proefsnapshot.

```bash safe
curl -s -H "api-key: <api_key>" http://localhost:6333/readyz
curl -s -H "api-key: <api_key>" http://localhost:6333/collections/documenten | jq '.result | {status, points_count, indexed_vectors_count}'
```

---
id: appdb-db-etcd-consul-key-value-beheer
title: Gedistribueerde key-value stores (etcd en Consul) back-uppen, defragmenteren en monitoren
category: applicaties-databases
subcategory: Databasebeheer
description: Beschrijft het dagelijks beheer van Raft-gebaseerde key-value stores zoals etcd en HashiCorp Consul, waaronder snapshots, compactie, defragmentatie en gezondheidsmonitoring.
kind: procedure
platform: Linux / Docker
difficulty: gevorderd
tech: [etcd, Consul, etcdctl, Raft]
tags: [etcd, consul, key-value, raft, kubernetes, backup, snapshot, defragmentatie, monitoring]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-db-cockroachdb-distributed-sql, redis-basiscommando-persistentie-rdb-aof]
status: practice
errorcodes: []
source: etcd Documentation | https://etcd.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gedistribueerde key-value stores zoals **etcd** (de control-plane database van Kubernetes) en **HashiCorp Consul** (service discovery en configuratiebeheer) vormen de ruggengraat van moderne infrastructuur. Zonder periodieke snapshots, revisie-compactie en defragmentatie kan de database zijn opslaglimiet bereiken (`NOSPACE`-alarm), waarna het volledige cluster in read-only modus gaat.

## Werking en kernbegrippen

Zowel etcd als Consul gebruiken het **Raft**-consensusalgoritme met een oneven aantal server-nodes (doorgaans 3 of 5) om sterke consistentie te garanderen. Omdat etcd een Multi-Version Concurrency Control (MVCC)-opslagmodel hanteert in BoltDB, worden oude sleutelrevisies bewaard totdat **compactie** plaatsvindt. Compactie geeft echter geen schijfruimte terug aan het besturingssysteem; pas na **defragmentatie** wordt de vrijgekomen ruimte in het databasebestand fysiek opgeruimd.

| Beheertaak | etcd (`etcdctl`) | Consul (`consul`) | Doel |
| --- | --- | --- | --- |
| Gezondheidscheck | `etcdctl endpoint health` | `consul operator raft list-peers` | Controleert quorum, leader en bereikbaarheid |
| Status & grootte | `etcdctl endpoint status -w table` | `consul info` | Toont DB-grootte, Raft-index en actieve leader |
| Consistente back-up | `etcdctl snapshot save <pad>` | `consul snapshot save <pad>` | Maakt een atomische punt-in-tijd kopie |
| Ruimte vrijmaken | `etcdctl compact` + `etcdctl defrag` | Automatische Raft log compaction | Voorkomt `mvcc: database space exceeded` |
| Alarmen beheren | `etcdctl alarm list` / `disarm` | Consul telemetry & logs | Toont en heft opslag- of corruptie-alarmen op |

## Configuratie en commando's

Stel de omgevingsvariabelen in voor veilige mTLS-verbinding met etcd en maak eerst een geverifieerde snapshot-back-up.

```bash change
export ETCDCTL_API=3
export ETCDCTL_ENDPOINTS="https://10.40.0.11:2379"
export ETCDCTL_CACERT="/etc/kubernetes/pki/etcd/ca.crt"
export ETCDCTL_CERT="/etc/kubernetes/pki/etcd/server.crt"
export ETCDCTL_KEY="/etc/kubernetes/pki/etcd/server.key"

etcdctl snapshot save /var/backups/etcd/etcd-snapshot-20261209.db
etcdutl snapshot status /var/backups/etcd/etcd-snapshot-20261209.db -w table
```

Voer bij een groeiende etcd-database eerst compactie uit op de huidige revisie en defragmenteer vervolgens één node tegelijk (nooit alle nodes gelijktijdig) om de clusterbeschikbaarheid te behouden.

```bash change
REV=$(etcdctl endpoint status --write-out="json" | jq -r '.[0].Status.header.revision')
etcdctl compact "$REV"

etcdctl --endpoints="https://10.40.0.11:2379" defrag
etcdctl alarm list
```

Maak voor een Consul-cluster een snapshot en controleer de Raft-peers en huidige leader.

```bash change
consul snapshot save /var/backups/consul/consul-20261209.snap
consul snapshot inspect /var/backups/consul/consul-20261209.snap
```

```bash safe
consul operator raft list-peers
```

## Voorbeeld

Uitvoer van `etcdctl endpoint status --cluster -w table` op een gezond 3-node cluster:

```text output
+--------------------------+------------------+---------+---------+-----------+------------+-----------+------------+--------------------+--------+
|         ENDPOINT         |        ID        | VERSION | DB SIZE | IS LEADER | IS LEARNER | RAFT TERM | RAFT INDEX | RAFT APPLIED INDEX | ERRORS |
+--------------------------+------------------+---------+---------+-----------+------------+-----------+------------+--------------------+--------+
| https://10.40.0.11:2379  | 8e9e05c52164694d |  3.5.15 |   48 MB |      true |      false |         4 |     184210 |             184210 |        |
| https://10.40.0.12:2379  | 91bc3c398fb3c146 |  3.5.15 |   47 MB |     false |      false |         4 |     184210 |             184210 |        |
| https://10.40.0.13:2379  | fd422379fda50e48 |  3.5.15 |   48 MB |     false |      false |         4 |     184210 |             184210 |        |
+--------------------------+------------------+---------+---------+-----------+------------+-----------+------------+--------------------+--------+
```

## Veelvoorkomende fouten

- `etcdctl defrag --cluster` tegelijk op alle nodes uitvoeren tijdens piekbelasting; defragmentatie blokkeert lees- en schrijfacties op de betreffende node tijdelijk, wat tot leader-elections en timeouts kan leiden.
- Vergeten om na het oplossen van een `NOSPACE`-melding ook `etcdctl alarm disarm` uit te voeren; zonder het opheffen van het alarm blijft etcd schrijfverzoeken weigeren.
- etcd of Consul op trage gedeelde HDD-opslag draaien; hoge `fsync`-latentie (> 10 ms) veroorzaakt gemiste Raft-heartbeats en instabiele clusters.
- Snapshots lokaal op dezelfde server bewaren zonder ze naar externe, versleutelde opslag te kopiëren.

## Controle achteraf

Verifieer na onderhoud dat alle endpoints gezond zijn, er geen openstaande alarmen zijn en de `DB SIZE` zichtbaar is gedaald.

```bash safe
etcdctl endpoint health --cluster
etcdctl endpoint status --cluster -w table
etcdctl alarm list
```

---
id: appdb-db-meilisearch-typesense-instant-search
title: Snelle typo-tolerante zoekfunctie in webapplicaties met Meilisearch of Typesense
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je een razendsnelle, typo-tolerante zoekervaring bouwt met Meilisearch of Typesense als lichtgewicht alternatief voor Elasticsearch.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Meilisearch, Typesense, Full-Text Search, REST API]
tags: [meilisearch, typesense, instant-search, full-text-search, typo-tolerance, facetten, rest-api, zoekmachine]
wp: [P2-K1-W1, B1-K2-W2]
related: [appdb-db-sqlite-fts5-json1-productie, appdb-db-qdrant-milvus-vectordatabase]
status: practice
errorcodes: []
source: Meilisearch Documentation | https://www.meilisearch.com/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers van webshops, documentatieportalen en SaaS-applicaties verwachten zoekresultaten tijdens het typen (onder 50 ms), inclusief automatische correctie van spelfouten en directe filterfacetten. Waar Elasticsearch vaak zware JVM-tuning en veel geheugen vraagt, bieden **Meilisearch** (Rust) en **Typesense** (C++) direct uit de doos een snelle, typo-tolerante zoekengine met minimaal beheer.

## Werking en kernbegrippen

Zowel Meilisearch als Typesense houden de zoekindex geoptimaliseerd voor lage latentie en rangschikken resultaten met instelbare ranking-regels (zoals aantal overeenkomende woorden, typfouten, nabijheid en zakelijke populariteit). Documenten uit je primaire database (zoals PostgreSQL) worden asynchroon gesynchroniseerd naar de zoekindex. De zoekmachine is daarmee een leesgeoptimaliseerde projectie en nooit de primaire bron van waarheid.

| Kenmerk | Meilisearch | Typesense |
| --- | --- | --- |
| Geheugenmodel | Memory-mapped LMDB op schijf + OS page cache | Volledig in-memory index (voorspelbare RAM-behoefte) |
| Schema | Schemaloos bij start; instellingen per index via API | Expliciet schema met veldtypes verplicht bij aanmaken collectie |
| Hoge beschikbaarheid | Enkele node of cloud/enterprise-setup | Ingebouwde multi-node Raft-clustering in open-source versie |
| Zoekfuncties | Typo-tolerantie, facetten, synoniemen, hybride vectorsearch | Typo-tolerantie, facetten, geo-search, curation en vectorsearch |
| Beveiliging | Master key + afgeleide scoped search-only API keys | Admin API key + scoped search-only API keys |

## Configuratie en commando's

Start Meilisearch in productiemodus via Docker met een master key (minimaal 16 tekens) en een persistent volume.

```bash change
docker run -d --name meilisearch \
  -p 7700:7700 \
  -v meili_data:/meili_data \
  -e MEILI_ENV="production" \
  -e MEILI_MASTER_KEY="<master_key>" \
  getmeili/meilisearch:v1.11
```

Configureer filterbare en sorteerbare velden voor een productindex en voeg documenten toe via de REST API.

```bash change
curl -X PATCH "http://localhost:7700/indexes/producten/settings" \
  -H "Authorization: Bearer <master_key>" \
  -H "Content-Type: application/json" \
  -d '{
    "searchableAttributes": ["naam", "omschrijving", "merk"],
    "filterableAttributes": ["categorie", "op_voorraad", "prijs"],
    "sortableAttributes": ["prijs"],
    "synonyms": {
      "laptop": ["notebook"],
      "beeldscherm": ["monitor"]
    }
  }'

curl -X POST "http://localhost:7700/indexes/producten/documents" \
  -H "Authorization: Bearer <master_key>" \
  -H "Content-Type: application/json" \
  -d '[
    {"id": 101, "naam": "ThinkPad X1 Carbon", "merk": "Lenovo", "categorie": "laptops", "prijs": 1649, "op_voorraad": true},
    {"id": 102, "naam": "UltraSharp 27 Monitor", "merk": "Dell", "categorie": "monitoren", "prijs": 489, "op_voorraad": true}
  ]'
```

Voer een typo-tolerante zoekopdracht uit (let op de opzettelijke spelfout `Thnkpad`) met een filter en facet-telling.

```bash safe
curl -X POST "http://localhost:7700/indexes/producten/search" \
  -H "Authorization: Bearer <search_api_key>" \
  -H "Content-Type: application/json" \
  -d '{
    "q": "Thnkpad",
    "filter": "op_voorraad = true AND prijs < 2000",
    "facets": ["categorie", "merk"],
    "limit": 5
  }'
```

## Voorbeeld

JSON-resultaat van de typo-tolerante zoekopdracht met verwerkingstijd van 1 milliseconde:

```text output
{
  "hits": [
    {
      "id": 101,
      "naam": "ThinkPad X1 Carbon",
      "merk": "Lenovo",
      "categorie": "laptops",
      "prijs": 1649,
      "op_voorraad": true
    }
  ],
  "query": "Thnkpad",
  "processingTimeMs": 1,
  "estimatedTotalHits": 1,
  "facetDistribution": {
    "categorie": { "laptops": 1 },
    "merk": { "Lenovo": 1 }
  }
}
```

## Veelvoorkomende fouten

- De `MEILI_MASTER_KEY` of Typesense admin-key opnemen in frontend JavaScript-code; gebruik in de browser altijd een beperkte search-only API-key die alleen leesrechten op specifieke indexen heeft.
- Elk individueel record los naar de index-API sturen bij een bulk-import; batch updates per 1.000 tot 10.000 documenten om de taakwachtrij snel en compact te houden.
- Vergeten om `filterableAttributes` of `sortableAttributes` expliciet te configureren, waardoor zoekqueries met een `filter`- of `sort`-parameter een HTTP 400-fout teruggeven.
- Meilisearch of Typesense als enige opslagplaats voor applicatiedata gebruiken; zorg altijd voor een herindexeringsscript vanuit je primaire database.

## Controle achteraf

Controleer de gezondheid van de Meilisearch-instantie en verifieer dat alle asynchrone indexeringstaken de status `succeeded` hebben bereikt.

```bash safe
curl -s http://localhost:7700/health
curl -s -H "Authorization: Bearer <master_key>" "http://localhost:7700/tasks?limit=5" | jq '.results[] | {uid, type, status, error}'
```

---
id: appdb-db-valkey-dragonfly-redis-alternatieven
title: Valkey en Dragonfly als open-source alternatieven voor Redis: compatibiliteit en migratie
category: applicaties-databases
subcategory: NoSQL
description: Vergelijkt Valkey en Dragonfly als moderne alternatieven voor Redis en beschrijft een veilige migratie-aanpak met RDB-snapshots, replicatie en client-verificatie.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Valkey, Dragonfly, Redis, RESP]
tags: [valkey, dragonfly, redis, caching, in-memory, resp, migratie, open-source, replicatie]
wp: [P2-K1-W3, P2-K2-W1]
related: [nosql-redis-mongodb-concepten, redis-basiscommando-persistentie-rdb-aof]
status: practice
errorcodes: []
source: Valkey Documentation | https://valkey.io/documentation/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door licentiewijzigingen bij Redis kiezen veel organisaties voor een volledig open-source of schaalbaarder alternatief zoals **Valkey** (onder de Linux Foundation) of **Dragonfly** (een multi-threaded in-memory datastore). Met de juiste compatibiliteitscontrole en migratiestrategie stap je zonder dataverlies en met minimale downtime over terwijl bestaande Redis-clients en het RESP-protocol blijven werken.

## Werking en kernbegrippen

Zowel Valkey als Dragonfly ondersteunen het **RESP**-protocol (REdis Serialization Protocol), zodat applicatiebibliotheken zoals `redis-py`, `ioredis` en `StackExchange.Redis` zonder codewijziging verbinding kunnen maken. **Valkey** is een directe drop-in voortzetting van Redis 7.2.4 onder een BSD-3-Clause licentie en is binair compatibel met RDB- en AOF-bestanden. **Dragonfly** is vanaf de grond opgebouwd in C++ met een shared-nothing, multi-threaded architectuur die alle CPU-cores benut zonder cluster-sharding op één grote server.

| Kenmerk | Valkey | Dragonfly |
| --- | --- | --- |
| Licentie | BSD-3-Clause (Linux Foundation) | BSL 1.1 (source-available) |
| Architectuur | Primair single-threaded event loop + I/O-threads | Volledig multi-threaded (shared-nothing per core) |
| Compatibiliteit met Redis | Drop-in vervanger (commando's, RDB, AOF, Sentinel, Cluster) | Hoge RESP-compatibiliteit (~200+ kerncommando's) + Memcached-protocol |
| Geheugenefficiëntie | Vergelijkbaar met Redis 7.2+, met verdere hash-table optimalisaties | Dash-table ontwerp met lager geheugengebruik en snellere snapshots |
| Beste migratiepad | Live replicatie (`REPLICAOF`) of directe RDB/AOF-overname | RDB-snapshot laden of live replicatie vanaf Redis |

## Configuratie en commando's

Start een Valkey-instantie met persistente configuratie of voer een live-migratie uit door Valkey tijdelijk als replica aan een bestaande Redis-server te koppelen.

```bash change
docker run -d --name valkey-prod \
  -p 6380:6379 \
  -v valkey_data:/data \
  valkey/valkey:8.0 \
  valkey-server --appendonly yes --requirepass "<wachtwoord>"
```

Koppel de nieuwe Valkey-instantie als replica aan de bestaande Redis-primary (`10.50.0.10:6379`) zodat alle actuele sleutels en wijzigingen live worden gesynchroniseerd.

```bash change
valkey-cli -h 127.0.0.1 -p 6380 -a "<wachtwoord>" CONFIG SET masterauth "<bron_wachtwoord>"
valkey-cli -h 127.0.0.1 -p 6380 -a "<wachtwoord>" REPLICAOF 10.50.0.10 6379
```

Controleer of de synchronisatie volledig bij is (`master_link_status:up` en offset gelijk), pauzeer kort het schrijfverkeer van de applicatie en promoveer Valkey tot zelfstandige primary.

```bash change
valkey-cli -h 127.0.0.1 -p 6380 -a "<wachtwoord>" REPLICAOF NO ONE
```

Voor een migratie naar Dragonfly kun je de server starten met een expliciete geheugenlimiet en een bestaand Redis `dump.rdb`-bestand laten inlezen.

```bash change
docker run -d --name dragonfly-prod \
  -p 6381:6379 \
  -v /var/lib/redis:/data \
  docker.dragonflydb.io/dragonflydb/dragonfly:latest \
  --maxmemory=4gb --dir=/data --dbfilename=dump.rdb --requirepass="<wachtwoord>"
```

## Voorbeeld

Uitvoer van `valkey-cli INFO replication` vlak voordat je promoveert naar primary:

```text output
# Replication
role:slave
master_host:10.50.0.10
master_port:6379
master_link_status:up
master_last_io_seconds_ago:0
master_sync_in_progress:0
slave_read_repl_offset:9481204
slave_repl_offset:9481204
slave_priority:100
slave_read_only:1
```

## Veelvoorkomende fouten

- Gebruikmaken van propriëtaire Redis Stack-modules (zoals specifieke commando's uit RedisSearch of RedisJSON) zonder vooraf te testen of de doel-engine deze ondersteunt.
- Te vroeg `REPLICAOF NO ONE` uitvoeren terwijl `master_sync_in_progress:1` nog actief is, waardoor slechts een deel van de keys aanwezig is.
- Bij Dragonfly vergeten `--maxmemory` en voldoende `ulimit -l` (locked memory voor `io_uring`) in te stellen in Docker of systemd, wat tot waarschuwingen of lagere throughput leidt.
- Vergeten om monitoring-exporters en CLI-scripts die op de tekst `redis_version` in `INFO server` controleren te testen tegen `valkey_version` of Dragonfly-uitvoer.

## Controle achteraf

Vergelijk het aantal sleutels (`DBSIZE`), verifieer de serverrol en test een lees- en schrijfactie met de applicatie-credentials.

```bash safe
valkey-cli -h 127.0.0.1 -p 6380 -a "<wachtwoord>" INFO replication
valkey-cli -h 127.0.0.1 -p 6380 -a "<wachtwoord>" DBSIZE
valkey-cli -h 127.0.0.1 -p 6380 -a "<wachtwoord>" PING
```
