---
id: appdb-mysql-explain-format-json-tree
title: MySQL EXPLAIN FORMAT=TREE en EXPLAIN ANALYZE gebruiken
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe je met EXPLAIN FORMAT=TREE, FORMAT=JSON en EXPLAIN ANALYZE in MySQL werkelijke uitvoertijden en knelpunten per uitvoeringsstap analyseert.
kind: procedure
platform: MySQL
difficulty: gemiddeld
tech: [MySQL, EXPLAIN, Query Optimizer, SQL]
tags: [mysql, explain, explain-analyze, format-tree, format-json, query-tuning, uitvoeringsplan, optimizer, performance]
wp: [P2-K1-W3, B1-K3-W2]
related: [mysql-slow-query-pt-query-digest-optimalisatie, appdb-mysql-tmp-table-size-disk-temp, appdb-mysql-query-rewrite-plugin-hints]
status: practice
errorcodes: []
source: MySQL 8.4 Reference Manual - Obtaining Execution Plan Information | https://dev.mysql.com/doc/refman/8.4/en/explain.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een klassieke `EXPLAIN`-tabel toont alleen schattingen van de query-optimizer, maar laat niet zien hoeveel tijd elke bewerking daadwerkelijk kost. Met `EXPLAIN FORMAT=TREE` en `EXPLAIN ANALYZE` zie je het volledige iterator-uitvoeringsplan én de gemeten uitvoertijden, aantallen rijen en herhalingen (`loops`) per stap.

## Werking en kernbegrippen

Vanaf MySQL 8.0.16 toont `EXPLAIN FORMAT=TREE` het uitvoeringsplan als een hiërarchische boom van iterators, waarin duidelijk zichtbaar is in welke volgorde filters, joins, sorteringen en index-lookups plaatsvinden. Vanaf MySQL 8.0.18 voert `EXPLAIN ANALYZE` de query daadwerkelijk uit en meet per iterator de werkelijke tijd tot de eerste rij, de totale tijd voor alle rijen, het werkelijke aantal rijen en het aantal herhalingen.

Grote verschillen tussen geschatte (`cost=... rows=...`) en werkelijke waarden (`actual time=... rows=... loops=...`) wijzen meestal op verouderde tabelstatistieken, slechte indexselectiviteit of een niet-sargable `WHERE`-conditie.

| Variant | Voert query uit | Toont kosten | Toont echte tijden | Beste toepassing |
| --- | --- | --- | --- | --- |
| `EXPLAIN` (TRADITIONAL) | Nee | Nee | Nee | Snelle check op gebruikte index en `type` |
| `EXPLAIN FORMAT=JSON` | Nee | Ja | Nee | Gedetailleerde kosten per blok en geautomatiseerde tooling |
| `EXPLAIN FORMAT=TREE` | Nee | Ja | Nee | Overzicht van iterator-volgorde zonder belasting op productie |
| `EXPLAIN ANALYZE` | Ja | Ja | Ja | Exacte bottleneck-analyse op test of gecontroleerde `SELECT` |

## Configuratie en commando's

Begin bij een trage query altijd met `EXPLAIN FORMAT=TREE` of `EXPLAIN FORMAT=JSON` zodat de database nog niet belast wordt door het uitvoeren van de query.

```sql safe
EXPLAIN FORMAT=TREE
SELECT o.order_id, c.klantnaam, o.totaalbedrag
FROM orders o
JOIN klanten c ON c.klant_id = o.klant_id
WHERE o.status = 'OPEN'
  AND o.aangemaakt_op >= '2026-11-01'
ORDER BY o.totaalbedrag DESC
LIMIT 20;
```

Gebruik `EXPLAIN FORMAT=JSON` wanneer je exacte kosten voor lezen, evalueren en sorteren (`read_cost`, `eval_cost`, `sort_cost`) wilt inzien.

```sql safe
EXPLAIN FORMAT=JSON
SELECT o.order_id, o.totaalbedrag
FROM orders o
WHERE o.status = 'OPEN'
ORDER BY o.totaalbedrag DESC
LIMIT 20;
```

Voer daarna `EXPLAIN ANALYZE` uit om de werkelijke tijden in milliseconden en het echte aantal rijen per stap te meten. Let op: gebruik dit bij een `UPDATE` of `DELETE` alleen binnen een transactie met `ROLLBACK` op een testomgeving.

```sql safe
EXPLAIN ANALYZE
SELECT o.order_id, c.klantnaam, o.totaalbedrag
FROM orders o
JOIN klanten c ON c.klant_id = o.klant_id
WHERE o.status = 'OPEN'
  AND o.aangemaakt_op >= '2026-11-01'
ORDER BY o.totaalbedrag DESC
LIMIT 20;
```

Werk bij grote afwijkingen tussen geschatte en werkelijke rijen eerst de tabelstatistieken bij.

```sql admin
ANALYZE TABLE orders, klanten;
```

## Voorbeeld

Onderstaande uitvoer van `EXPLAIN ANALYZE` laat zien dat de filterstap op `orders` 185.420 rijen scant in plaats van de geschatte 4.200 rijen, waardoor het grootste deel van de 412 ms in de tabelscan zit.

```text output
-> Limit: 20 row(s)  (cost=1842.50 rows=20) (actual time=411.820..411.835 rows=20 loops=1)
    -> Nested loop inner join  (cost=1842.50 rows=4200) (actual time=411.818..411.832 rows=20 loops=1)
        -> Sort: o.totaalbedrag DESC, limit input to 20 row(s) per chunk  (cost=372.50 rows=4200) (actual time=411.790..411.795 rows=20 loops=1)
            -> Filter: ((o.`status` = 'OPEN') and (o.aangemaakt_op >= TIMESTAMP'2026-11-01 00:00:00'))  (cost=372.50 rows=4200) (actual time=0.062..398.410 rows=185420 loops=1)
                -> Index lookup on o using idx_status (status='OPEN')  (cost=372.50 rows=4200) (actual time=0.048..312.190 rows=240110 loops=1)
        -> Single-row index lookup on c using PRIMARY (klant_id=o.klant_id)  (cost=0.25 rows=1) (actual time=0.001..0.001 rows=1 loops=20)
```

Een samengestelde index op `(status, aangemaakt_op, totaalbedrag)` verlaagt hier zowel het aantal gescande rijen als de sorteerkosten drastisch.

## Veelvoorkomende fouten

- `EXPLAIN ANALYZE` direct draaien op een query die minutenlang loopt op productie, waardoor CPU en I/O direct vollopen omdat de query volledig wordt uitgevoerd.
- De waarde van `actual time` verkeerd lezen: bij `loops > 1` geeft `actual time` de gemiddelde tijd per loop aan, zodat de totale tijd voor die stap `actual time * loops` is.
- Alleen naar `rows` in de klassieke `EXPLAIN` kijken en missen dat een `Sort` of `Aggregate` op miljoenen rijen pas na een filter optreedt.
- Vergeten om na een indexwijziging de query opnieuw te meten met koude én warme buffer pool.

## Controle achteraf

Voer na het aanmaken van de verbeterde index of het bijwerken van statistieken opnieuw `EXPLAIN ANALYZE` uit en controleer of `actual time` en het aantal gelezen rijen aanzienlijk zijn gedaald.

```sql safe
SHOW INDEX FROM orders;
EXPLAIN ANALYZE
SELECT o.order_id, c.klantnaam, o.totaalbedrag
FROM orders o
JOIN klanten c ON c.klant_id = o.klant_id
WHERE o.status = 'OPEN'
  AND o.aangemaakt_op >= '2026-11-01'
ORDER BY o.totaalbedrag DESC
LIMIT 20;
```

---
id: appdb-mysql-innodb-lock-wait-timeout
title: MySQL fout 1205 (Lock wait timeout exceeded) opsporen
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Laat zien hoe je blokkerende transacties bij MySQL fout 1205 opspoort via performance_schema.data_locks, data_lock_waits en sys.innodb_lock_waits.
kind: troubleshooting
platform: MySQL
difficulty: gemiddeld
tech: [MySQL, InnoDB, Performance Schema, sys schema]
tags: [mysql, innodb, lock-wait-timeout, error-1205, data_locks, data_lock_waits, transacties, blocking, troubleshooting]
wp: [P2-K1-W3, B1-K3-W1]
related: [mysql-innodb-deadlock-diagnose, mysql-show-status-variables-processlist-kill, appdb-mysql-connection-errors-max-connect]
status: practice
errorcodes: []
source: MySQL 8.4 Reference Manual - The data_locks Table | https://dev.mysql.com/doc/refman/8.4/en/performance-schema-data-locks-table.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een InnoDB-transactie langer dan `innodb_lock_wait_timeout` (standaard 50 seconden) moet wachten op een rij- of gap-lock, breekt MySQL het statement af met fout `1205 (HY000): Lock wait timeout exceeded`. Met deze aanpak spoor je realtime op welke sessie de blokkade vasthoudt en los je de oorzaak veilig op.

## Werking en kernbegrippen

In tegenstelling tot een deadlock (fout 1213), die InnoDB vrijwel direct herkent en afbreekt, blijft een sessie bij een lock wait wachten tot de blokkerende transactie een `COMMIT` of `ROLLBACK` uitvoert. Vaak ontstaat dit door een openstaande transactie in een applicatie die niet wordt afgesloten (`Sleep` in `PROCESSLIST`), een trage batch-update of ontbrekende indexen waardoor te veel rijen worden vergrendeld.

In MySQL 8.0 en 8.4 zijn de oude tabellen `INFORMATION_SCHEMA.INNODB_LOCKS` en `INNODB_LOCK_WAITS` verwijderd en vervangen door tabellen in `performance_schema` en views in het `sys`-schema.

| Tabel of variabele | Rol bij analyse | Belangrijkste kolommen of waarde |
| --- | --- | --- |
| `innodb_lock_wait_timeout` | Maximale wachttijd in seconden | Standaard `50` (dynamisch per sessie of globaal) |
| `sys.innodb_lock_waits` | Kant-en-klaar overzicht van wachters en blokkeerders | `blocking_pid`, `waiting_pid`, `waiting_query`, `sql_kill_blocking_connection` |
| `performance_schema.data_locks` | Alle huidige InnoDB-locks op tabel- en rijniveau | `ENGINE_TRANSACTION_ID`, `OBJECT_NAME`, `INDEX_NAME`, `LOCK_MODE`, `LOCK_STATUS` |
| `performance_schema.data_lock_waits` | Relatie tussen wachtende en blokkerende lock | `REQUESTING_ENGINE_TRANSACTION_ID`, `BLOCKING_ENGINE_TRANSACTION_ID` |
| `information_schema.innodb_trx` | Alle actieve InnoDB-transacties | `trx_id`, `trx_state`, `trx_started`, `trx_mysql_thread_id`, `trx_query` |

## Configuratie en commando's

Bekijk eerst tijdens een incident het geaggregeerde overzicht via `sys.innodb_lock_waits`. Dit toont direct welke thread blokkeert en hoelang de wachtende query al vastzit.

```sql safe
SELECT
  wait_started,
  wait_age,
  waiting_pid,
  waiting_query,
  blocking_pid,
  blocking_trx_started,
  blocking_query,
  sql_kill_blocking_connection
FROM sys.innodb_lock_waits;
```

Wil je exact zien op welke index, welk lock-type (`RECORD`, `GAP`, `X,REC_NOT_GAP`) en welke rijen de blokkade zit, bevraag dan `performance_schema.data_locks` in combinatie met `information_schema.innodb_trx`.

```sql safe
SELECT
  t.trx_id,
  t.trx_mysql_thread_id AS conn_id,
  t.trx_state,
  t.trx_started,
  l.OBJECT_SCHEMA,
  l.OBJECT_NAME,
  l.INDEX_NAME,
  l.LOCK_TYPE,
  l.LOCK_MODE,
  l.LOCK_STATUS,
  l.LOCK_DATA
FROM performance_schema.data_locks l
JOIN information_schema.innodb_trx t
  ON t.trx_id = l.ENGINE_TRANSACTION_ID
ORDER BY t.trx_started;
```

Als een verweesde sessie (`Command = Sleep` met een oude `trx_started`) een kritieke tabel blijft blokkeren, controleer dan eerst de sessiegegevens en beëindig pas daarna de blokkerende verbinding.

```sql admin
SELECT id, user, host, db, command, time, state, info
FROM information_schema.processlist
WHERE id = 4812;

KILL 4812;
```

## Voorbeeld

In onderstaande uitvoer blokkeert verbinding `4812` al ruim 11 minuten een `UPDATE` op de tabel `voorraad`, terwijl de blokkerende sessie zelf geen actieve query meer uitvoert (`blocking_query: NULL`).

```text output
*************************** 1. row ***************************
                wait_started: 2026-12-09 10:14:02
                    wait_age: 00:00:34
                 waiting_pid: 5190
               waiting_query: UPDATE voorraad SET aantal = aantal - 1 WHERE artikel_id = 88412
                blocking_pid: 4812
        blocking_trx_started: 2026-12-09 10:02:18
              blocking_query: NULL
sql_kill_blocking_connection: KILL 4812
```

Dit is het klassieke patroon van een applicatie die `BEGIN` uitvoert, een rij bijwerkt en daarna door een onafgevangen fout vergeet een `COMMIT` of `ROLLBACK` te sturen.

## Veelvoorkomende fouten

- `innodb_lock_wait_timeout` blindelings verhogen naar 300 seconden; hiermee verberg je de blokkade en lopen connection pools alleen maar sneller vol.
- Vergeten dat `innodb_rollback_on_timeout` standaard `OFF` staat: na fout 1205 wordt alleen het laatste statement teruggedraaid, niet de hele transactie.
- Een `UPDATE` of `DELETE` uitvoeren zonder index op de `WHERE`-kolom, waardoor InnoDB elke gelezen rij in de hele tabel moet vergrendelen.
- Zoeken naar `INFORMATION_SCHEMA.INNODB_LOCKS` op MySQL 8.0/8.4 en daardoor foutmeldingen krijgen dat de tabel niet bestaat.

## Controle achteraf

Controleer na het beëindigen van de blokkerende sessie of de lock-wachtrij leeg is en of er geen langlopende open transacties meer overblijven.

```sql safe
SELECT COUNT(*) AS open_lock_waits FROM performance_schema.data_lock_waits;

SELECT trx_id, trx_mysql_thread_id, trx_state, trx_started, trx_rows_locked
FROM information_schema.innodb_trx
ORDER BY trx_started;
```

---
id: appdb-mysql-pt-online-schema-change
title: MySQL-tabellen online aanpassen met pt-online-schema-change
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Beschrijft hoe je grote MySQL-tabellen zonder applicatiedowntime aanpast met Percona pt-online-schema-change inclusief load- en replicatiebewaking.
kind: procedure
platform: MySQL / MariaDB
difficulty: gevorderd
tech: [MySQL, MariaDB, Percona Toolkit, pt-online-schema-change]
tags: [mysql, mariadb, pt-online-schema-change, percona-toolkit, online-ddl, schema-wijziging, alter-table, zero-downtime]
wp: [P2-K1-W3, P2-K2-W1]
related: [database-schemawijzigingen-procedure, appdb-mysql-innodb-lock-wait-timeout, mysql-replica-status-diagnose]
status: practice
errorcodes: []
source: Percona Toolkit Documentation - pt-online-schema-change | https://docs.percona.com/percona-toolkit/pt-online-schema-change.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hoewel MySQL voor veel wijzigingen `ALGORITHM=INSTANT` of `INPLACE` ondersteunt, vereisen grote kolomwijzigingen, datatype-aanpassingen of zware reconstructies nog steeds een tabelkopie die replicatievertraging of metadata-locks veroorzaakt. Met `pt-online-schema-change` voer je zulke DDL-wijzigingen gecontroleerd in kleine blokken uit zonder de tabel langdurig te blokkeren.

## Werking en kernbegrippen

`pt-online-schema-change` maakt een nieuwe lege schaduwtabel (`_tabelnaam_new`) met de gewenste structuur en plaatst drie triggers (`AFTER INSERT`, `AFTER UPDATE`, `AFTER DELETE`) op de brontabel zodat lopende schrijfacties direct meelopen. Daarna kopieert de tool bestaande rijen in kleine chunks op basis van de primaire sleutel, terwijl hij continu serverbelasting en replicatievertraging bewaakt. Aan het einde wisselt de tool beide tabellen atomisch om via één `RENAME TABLE`-statement.

| Optie | Voorbeeldwaarde | Functie |
| --- | --- | --- |
| `--dry-run` | (vlag) | Test de wijziging zonder triggers te plaatsen of data te kopiëren |
| `--execute` | (vlag) | Voert de werkelijke online schemawijziging uit |
| `--alter` | `"ADD INDEX idx_datum (aangemaakt_op)"` | De `ALTER TABLE`-specificatie zonder de woorden `ALTER TABLE` |
| `--max-load` | `"Threads_running=25"` | Pauzeert het kopiëren zodra de belasting boven deze grens komt |
| `--critical-load` | `"Threads_running=60"` | Breekt de hele operatie veilig af bij ernstige overbelasting |
| `--max-lag` | `1` | Pauzeert kopiëren zodra replica's meer dan 1 seconde achterlopen |
| `--alter-foreign-keys-method` | `auto` of `rebuild_constraints` | Bepaalt hoe verwijzende foreign keys worden bijgewerkt |

## Configuratie en commando's

Controleer vooraf of de tabel een primaire sleutel of unieke index heeft, hoeveel vrije schijfruimte beschikbaar is (minimaal 2x de tabelgrootte) en of er al triggers op de tabel staan.

```sql safe
SELECT
  table_name,
  ROUND((data_length + index_length) / 1024 / 1024 / 1024, 2) AS size_gb
FROM information_schema.tables
WHERE table_schema = 'webshop' AND table_name = 'facturen';

SHOW TRIGGERS FROM webshop LIKE 'facturen';
```

Voer altijd eerst een `--dry-run` uit met realistische drempelwaarden voor load en replicatie-lag.

```bash safe
pt-online-schema-change \
  --host=127.0.0.1 \
  --user=example_dba_user \
  --ask-pass \
  --alter="MODIFY COLUMN referentie VARCHAR(128) NOT NULL, ADD INDEX idx_klant_datum (klant_id, factuurdatum)" \
  --max-load="Threads_running=25" \
  --critical-load="Threads_running=60" \
  --max-lag=1 \
  --check-interval=1 \
  --dry-run \
  D=webshop,t=facturen
```

Start na een geslaagde dry-run de daadwerkelijke uitvoering in een `tmux`- of `screen`-sessie zodat een verbroken SSH-verbinding het proces niet afbreekt.

```bash change
pt-online-schema-change \
  --host=127.0.0.1 \
  --user=example_dba_user \
  --ask-pass \
  --alter="MODIFY COLUMN referentie VARCHAR(128) NOT NULL, ADD INDEX idx_klant_datum (klant_id, factuurdatum)" \
  --max-load="Threads_running=25" \
  --critical-load="Threads_running=60" \
  --max-lag=1 \
  --chunk-time=0.5 \
  --progress=time,30 \
  --execute \
  D=webshop,t=facturen
```

## Voorbeeld

Tijdens het uitvoeren rapporteert `pt-online-schema-change` elke 30 seconden de voortgang en de resterende tijd, gevolgd door de atomaire tabelwissel.

```text output
Creating new table...
Created new table webshop._facturen_new OK.
Altering new table...
Altered `webshop`.`_facturen_new` OK.
2026-12-09T11:05:12 Creating triggers...
2026-12-09T11:05:12 Created triggers OK.
2026-12-09T11:05:12 Copying approximately 14820000 rows...
Copying `webshop`.`facturen`:  28% 04:12 remain
Copying `webshop`.`facturen`:  64% 01:58 remain
2026-12-09T11:10:49 Copied rows OK.
2026-12-09T11:10:50 Swapping tables...
2026-12-09T11:10:50 Swapped original and new tables OK.
2026-12-09T11:10:50 Dropping old table...
2026-12-09T11:10:52 Dropped old table `webshop`.`_facturen_old` OK.
Successfully altered `webshop`.`facturen`.
```

## Veelvoorkomende fouten

- Te weinig vrije schijfruimte hebben, waardoor de server halverwege het kopiëren van de schaduwtabel volledig vastloopt.
- `pt-online-schema-change` draaien buiten `tmux` of `screen`, waardoor een SSH-timeout achtergebleven triggers en een `_tabel_new`-tabel achterlaat.
- Vergeten om `--max-lag` en replicatiedetectie te testen in een primary-replica-opstelling, waardoor replica's minuten achterop raken.
- Een unieke index toevoegen op data die duplicaten bevat: tijdens `INSERT LOW_PRIORITY IGNORE` in de nieuwe tabel kunnen dubbele rijen stilletjes verdwijnen.

## Controle achteraf

Verifieer dat de nieuwe tabelstructuur actief is, dat er geen achtergebleven schaduwtabellen of tijdelijke triggers meer bestaan en dat replicatie synchroon loopt.

```sql safe
SHOW CREATE TABLE webshop.facturen\G
SHOW TABLES FROM webshop LIKE '%facturen%';
SHOW TRIGGERS FROM webshop LIKE 'facturen';
```

---
id: appdb-mysql-tmp-table-size-disk-temp
title: On-disk tijdelijke tabellen in MySQL herkennen en beperken
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe je overmatige on-disk tijdelijke tabellen in MySQL herkent en vermindert via tmp_table_size, max_heap_table_size, TempTable en query-optimalisatie.
kind: troubleshooting
platform: MySQL / MariaDB
difficulty: gemiddeld
tech: [MySQL, MariaDB, TempTable, Query Optimizer]
tags: [mysql, mariadb, tmp_table_size, max_heap_table_size, temptable_max_ram, created_tmp_disk_tables, performance, tuning]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-mysql-explain-format-json-tree, mysql-innodb-buffer-pool-monitoren, mysql-my-cnf-my-ini-belangrijke-opties]
status: practice
errorcodes: []
source: MySQL 8.4 Reference Manual - Internal Temporary Table Use in MySQL | https://dev.mysql.com/doc/refman/8.4/en/internal-temporary-tables.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor complexe `GROUP BY`-, `DISTINCT`-, `UNION`- en subquery-bewerkingen maakt MySQL interne tijdelijke tabellen aan. Wanneer deze tabellen niet in het werkgeheugen passen, schrijft MySQL ze weg naar schijf (`Created_tmp_disk_tables`), wat hoge schijf-I/O en trage queries veroorzaakt. Met gerichte metingen en configuratie beperk je dit schijfverkeer.

## Werking en kernbegrippen

In MySQL 8.0 en 8.4 gebruikt de server standaard de `TempTable`-engine voor interne tijdelijke tabellen in het geheugen (`internal_tmp_mem_storage_engine = TempTable`). Zodra het totale geheugengebruik van `TempTable` boven `temptable_max_ram` (standaard 1 GB) uitkomt, wijkt MySQL uit naar `mmap`-bestanden of InnoDB-tijdelijke tabellen op schijf.

Wanneer `internal_tmp_mem_storage_engine = MEMORY` wordt gebruikt (zoals bij oudere MySQL-versies of specifieke MariaDB-configuraties), geldt de laagste waarde van `tmp_table_size` en `max_heap_table_size`. Bovendien forceert de `MEMORY`-engine bij kolommen van het type `TEXT` of `BLOB` direct een on-disk tijdelijke tabel.

| Variabele / teller | Standaard (MySQL 8.4) | Betekenis |
| --- | --- | --- |
| `Created_tmp_tables` | Teller | Totaal aantal aangemaakte interne tijdelijke tabellen |
| `Created_tmp_disk_tables` | Teller | Aantal interne tijdelijke tabellen dat naar schijf moest |
| `internal_tmp_mem_storage_engine` | `TempTable` | Engine voor in-memory interne tijdelijke tabellen (`TempTable` of `MEMORY`) |
| `temptable_max_ram` | `1073741824` (1 GB) | Maximale RAM-ruimte voor alle `TempTable`-tabellen samen |
| `tmp_table_size` | `16777216` (16 MB) | Limiet per tijdelijke tabel (werkt samen met `max_heap_table_size`) |
| `max_heap_table_size` | `16777216` (16 MB) | Maximale grootte van expliciete en impliciete `MEMORY`-tabellen |

## Configuratie en commando's

Bereken eerst het percentage on-disk tijdelijke tabellen en controleer de huidige geheugeninstellingen.

```sql safe
SHOW GLOBAL STATUS WHERE Variable_name IN (
  'Created_tmp_tables',
  'Created_tmp_disk_tables',
  'Created_tmp_files'
);

SHOW VARIABLES WHERE Variable_name IN (
  'internal_tmp_mem_storage_engine',
  'temptable_max_ram',
  'temptable_use_mmap',
  'tmp_table_size',
  'max_heap_table_size',
  'tmpdir'
);
```

Spoor via `performance_schema` de exacte query-patronen op die de meeste on-disk tijdelijke tabellen veroorzaken.

```sql safe
SELECT
  SCHEMA_NAME,
  LEFT(DIGEST_TEXT, 100) AS query_sample,
  COUNT_STAR AS executions,
  SUM_CREATED_TMP_TABLES AS tmp_tables,
  SUM_CREATED_TMP_DISK_TABLES AS tmp_disk_tables
FROM performance_schema.events_statements_summary_by_digest
WHERE SUM_CREATED_TMP_DISK_TABLES > 0
ORDER BY SUM_CREATED_TMP_DISK_TABLES DESC
LIMIT 10;
```

Verhoog indien nodig beide geheugengrenzen tegelijk in `my.cnf` (houd rekening met gelijktijdige verbindingen zodat je geen OOM veroorzaakt).

```ini change
[mysqld]
tmp_table_size = 64M
max_heap_table_size = 64M
temptable_max_ram = 2G
```

## Voorbeeld

Onderstaande statusuitvoer laat zien dat meer dan 28 procent van alle tijdelijke tabellen op schijf belandt, terwijl een gezonde richtwaarde voor OLTP-systemen doorgaans onder de 5 tot 10 procent ligt.

```text output
+-------------------------+---------+
| Variable_name           | Value   |
+-------------------------+---------+
| Created_tmp_disk_tables | 412890  |
| Created_tmp_files       | 1842    |
| Created_tmp_tables      | 1450120 |
+-------------------------+---------+
```

Via de `events_statements_summary_by_digest`-query bleek één rapportagequery met `SELECT * ... GROUP BY` en een `TEXT`-kolom verantwoordelijk voor 85 procent van alle on-disk tabellen. Het weglaten van de ongebruikte `TEXT`-kolom en toevoegen van een dekkende index loste het probleem op.

## Veelvoorkomende fouten

- Alleen `tmp_table_size` verhogen zonder `max_heap_table_size` aan te passen: bij de `MEMORY`-engine blijft de laagste van de twee waarden bepalend.
- `tmp_table_size` op bijvoorbeeld `1G` zetten bij honderden gelijktijdige sessies, omdat deze limiet per tijdelijke tabel per sessie geldt en het RAM kan uitputten.
- `SELECT *` gebruiken in rapportagequeries met `GROUP BY` of `ORDER BY`, waardoor onnodig brede `VARCHAR(4096)`- of `TEXT`-kolommen in de tijdelijke tabel worden gekopieerd.
- `tmpdir` op een kleine root-partitie (`/tmp`) laten staan waardoor grote sorteeracties de hele server laten vollopen.

## Controle achteraf

Meet na het optimaliseren van de top-queries of het aanpassen van de parameters opnieuw de aangroei van `Created_tmp_disk_tables` over een vast tijdsinterval.

```sql safe
SHOW VARIABLES WHERE Variable_name IN ('tmp_table_size', 'max_heap_table_size', 'temptable_max_ram');
SHOW GLOBAL STATUS LIKE 'Created_tmp%';
```

---
id: appdb-mysql-connection-errors-max-connect
title: MySQL fouten 1040 (Too many connections) en 1129 (Host is blocked) oplossen
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Beschrijft hoe je verbindingsproblemen door fout 1040 en fout 1129 in MySQL analyseert, direct herstelt via host_cache en structureel voorkomt.
kind: troubleshooting
platform: MySQL / MariaDB
difficulty: gemiddeld
tech: [MySQL, MariaDB, Performance Schema, Connection Pooling]
tags: [mysql, mariadb, error-1040, error-1129, too-many-connections, host-is-blocked, max_connections, max_connect_errors, host_cache]
wp: [P2-K1-W3, B1-K3-W1]
related: [mysql-show-status-variables-processlist-kill, mysql-my-cnf-my-ini-belangrijke-opties, appdb-mysql-innodb-lock-wait-timeout]
status: practice
errorcodes: []
source: MySQL 8.4 Reference Manual - Too many connections / Host 'host_name' is blocked | https://dev.mysql.com/doc/refman/8.4/en/too-many-connections.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer applicaties geen verbinding meer kunnen maken met MySQL, zie je vaak fout `1040 (Too many connections)` of fout `1129 (Host is blocked because of many connection errors)`. Met deze procedure herstel je de toegang direct en spoor je de achterliggende netwerk- of applicatieoorzaak op.

## Werking en kernbegrippen

Bij fout `1040` is het aantal actieve clientverbindingen gelijk aan `max_connections` (standaard 151). MySQL reserveert één extra slot voor een gebruiker met `CONNECTION_ADMIN` (of `SUPER`), en ondersteunt vanaf MySQL 8.0 bovendien een aparte beheerinterface via `admin_address` en `admin_port`.

Bij fout `1129` heeft een specifieke client-host meer dan `max_connect_errors` (standaard 100) opeenvolgende verbroken handshakes veroorzaakt zonder tussentijdse geslaagde verbinding. Dit gebeurt vaak door agressieve TCP-healthchecks van een loadbalancer die direct de socket sluiten zonder MySQL-handshake, of door TLS-fouten.

| Parameter of tabel | Standaard | Functie bij verbindingsfouten |
| --- | --- | --- |
| `max_connections` | `151` | Maximaal aantal gelijktijdige clientverbindingen |
| `max_user_connections` | `0` (onbeperkt) | Begrenst één applicatiegebruiker zodat deze de server niet kan uitputten |
| `wait_timeout` | `28800` (8 uur) | Sluit inactieve niet-interactieve sessies na dit aantal seconden |
| `max_connect_errors` | `100` | Aantal opeenvolgende verbindingsfouten voordat een host wordt geblokkeerd |
| `performance_schema.host_cache` | Tabel | Toont exact waarom een host verbindingsfouten opbouwt |

## Configuratie en commando's

Inspecteer bij fout `1040` eerst welke gebruikers, hosts en statussen alle verbindingen bezet houden.

```sql safe
SHOW GLOBAL STATUS WHERE Variable_name IN (
  'Threads_connected',
  'Threads_running',
  'Max_used_connections',
  'Aborted_connects',
  'Connection_errors_max_connections'
);

SELECT user, host, command, COUNT(*) AS aantal, MAX(time) AS langste_sec
FROM information_schema.processlist
GROUP BY user, host, command
ORDER BY aantal DESC;
```

Inspecteer bij fout `1129` de `host_cache`-tabel om te zien welk type fout (`COUNT_HANDSHAKE_ERRORS`, `COUNT_MAX_USER_CONNECTIONS_ERRORS`, `COUNT_AUTHENTICATION_ERRORS`) oploopt.

```sql safe
SELECT
  IP,
  HOST,
  SUM_CONNECT_ERRORS,
  COUNT_HANDSHAKE_ERRORS,
  COUNT_SSL_ERRORS,
  COUNT_HOST_BLOCKED_ERRORS,
  LAST_ERROR_SEEN
FROM performance_schema.host_cache
WHERE SUM_CONNECT_ERRORS > 0 OR COUNT_HOST_BLOCKED_ERRORS > 0;
```

Deblokkeer de host direct door de `host_cache` te legen (in MySQL 8.0/8.4 de aanbevolen vervanger voor het verouderde `FLUSH HOSTS`).

```sql admin
TRUNCATE TABLE performance_schema.host_cache;
```

Pas voor een structurele oplossing de timeouts, verbindingslimieten en eventueel een aparte beheerpoort aan in `my.cnf`.

```ini change
[mysqld]
max_connections = 400
wait_timeout = 600
max_connect_errors = 1000
admin_address = 127.0.0.1
admin_port = 33062
```

## Voorbeeld

In onderstaande uitvoer van `performance_schema.host_cache` is te zien dat loadbalancer `10.20.4.15` geblokkeerd is geraakt door 100 mislukte TCP-handshakes.

```text output
+------------+------+--------------------+------------------------+------------------+---------------------------+---------------------+
| IP         | HOST | SUM_CONNECT_ERRORS | COUNT_HANDSHAKE_ERRORS | COUNT_SSL_ERRORS | COUNT_HOST_BLOCKED_ERRORS | LAST_ERROR_SEEN     |
+------------+------+--------------------+------------------------+------------------+---------------------------+---------------------+
| 10.20.4.15 | NULL |                100 |                    100 |                0 |                        47 | 2026-12-09 09:41:12 |
+------------+------+--------------------+------------------------+------------------+---------------------------+---------------------+
```

De oplossing was om de healthcheck op `10.20.4.15` over te zetten van een kale TCP-connect naar een lichte HTTP-agent of geldige MySQL-pingcheck.

## Veelvoorkomende fouten

- `max_connections` op duizenden zetten zonder te berekenen hoeveel RAM elke verbinding kost (`sort_buffer_size`, `join_buffer_size`, thread stack), wat tot een OOM-crash leidt.
- `TRUNCATE TABLE performance_schema.host_cache` uitvoeren zonder de oorzaak (zoals een kapotte healthcheck) op te lossen, waardoor de host binnen enkele minuten opnieuw wordt geblokkeerd.
- Vergeten dat elke applicatieserver met een eigen connection pool bijdraagt aan het totaal: 10 containers met een pool van 50 verbindingen vereisen minimaal 500 verbindingen.
- `wait_timeout` te laag zetten (bijvoorbeeld 10 seconden) zonder dat de applicatie-pool dode verbindingen opnieuw opbouwt, wat `MySQL server has gone away`-fouten geeft.

## Controle achteraf

Controleer na de wijzigingen of `Threads_connected` ruim onder `max_connections` blijft en of `SUM_CONNECT_ERRORS` niet opnieuw oploopt.

```sql safe
SHOW VARIABLES WHERE Variable_name IN ('max_connections', 'wait_timeout', 'max_connect_errors');
SELECT IP, SUM_CONNECT_ERRORS, COUNT_HOST_BLOCKED_ERRORS
FROM performance_schema.host_cache;
```

---
id: appdb-mysql-replication-errant-transactions
title: Errant transactions en replicatiefouten (1032/1062) in GTID-replicatie herstellen
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe je errant transactions en replicatiefouten 1032 of 1062 in MySQL GTID-replicatie opspoort, inspecteert en veilig herstelt.
kind: troubleshooting
platform: MySQL
difficulty: gevorderd
tech: [MySQL, GTID, Replicatie, mysqlbinlog]
tags: [mysql, gtid, replicatie, errant-transactions, error-1032, error-1062, gtid_next, super_read_only, troubleshooting]
wp: [P2-K1-W3, B1-K3-W1]
related: [mysql-gtid-replicatie-failover-concept, mysql-replica-status-diagnose, appdb-mysql-upgrade-80-naar-84-checklist]
status: practice
errorcodes: []
source: MySQL 8.4 Reference Manual - Replication with Global Transaction Identifiers | https://dev.mysql.com/doc/refman/8.4/en/replication-gtids.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In MySQL GTID-replicatie stopt de SQL-applier direct zodra data tussen primary en replica niet overeenkomt, meestal met fout `1032` (rij niet gevonden) of fout `1062` (dubbele sleutel). Ook kunnen directe schrijfacties op een replica zogenaamde errant transactions veroorzaken die een latere failover blokkeren. Met deze aanpak spoor je de oorzaak op en herstel je GTID-consistentie veilig.

## Werking en kernbegrippen

Elke transactie in GTID-replicatie krijgt een unieke `server_uuid:transaction_id`. Een errant transaction is een GTID die wel op een replica is uitgevoerd, maar niet voorkomt in `gtid_executed` op de primary. Als deze replica later primary wordt, proberen andere replica's die transactie op te halen of ontstaan er dataverschillen.

Met `GTID_SUBTRACT(replica_gtid_executed, primary_gtid_executed)` stel je exact vast welke GTID's alleen op de replica bestaan. Voor het gecontroleerd overslaan van een defecte transactie op een replica of het neutraliseren van een errant transaction op de primary gebruik je een lege transactie via `SET GTID_NEXT`.

| Situatie / foutcode | Betekenis | Veilige herstelrichting |
| --- | --- | --- |
| Fout `1032` (`HA_ERR_KEY_NOT_FOUND`) | `UPDATE` of `DELETE` vindt de doelrij niet op de replica | Inspecteer binlog-event; herstel rij of sla na verificatie over via lege GTID |
| Fout `1062` (`HA_ERR_FOUND_DUPP_KEY`) | `INSERT` botst met bestaande unieke sleutel op de replica | Vergelijk rij met primary; verwijder conflict of injecteer lege GTID |
| Errant transaction | Lokale schrijfactie op replica buiten replicatie om | Injecteer lege transactie met die GTID op primary of herbouw replica |
| Preventie | Voorkomen van directe writes op replica | Activeer `read_only = ON` en `super_read_only = ON` op elke replica |

## Configuratie en commando's

Controleer eerst de replicatiestatus op de replica en vergelijk de GTID-sets tussen replica en primary.

```sql safe
SHOW REPLICA STATUS\G
SELECT @@GLOBAL.gtid_executed;
```

Bepaal op de primary of een replica errant transactions bevat door de `gtid_executed` van de replica af te trekken van die van de primary.

```sql safe
SELECT GTID_SUBTRACT(
  '3e11fa47-71ca-11f0-9e1f-080027111111:1-540,9b44cd12-71ca-11f0-8a2b-080027222222:1-2',
  '3e11fa47-71ca-11f0-9e1f-080027111111:1-540'
) AS errant_gtids;
```

Inspecteer bij fout `1032` of `1062` altijd eerst de inhoud van de falende transactie in de binary log op de primary voordat je iets overslaat.

```bash safe
mysqlbinlog --verbose --include-gtids='3e11fa47-71ca-11f0-9e1f-080027111111:541' \
  /var/lib/mysql/binlog.000142 | head -n 60
```

Alleen wanneer je hebt geverifieerd dat het overslaan van GTID `...:541` veilig is (bijvoorbeeld omdat de rij al identiek op de replica staat), injecteer je een lege transactie op de replica.

```sql admin
STOP REPLICA;
SET GTID_NEXT='3e11fa47-71ca-11f0-9e1f-080027111111:541';
BEGIN;
COMMIT;
SET GTID_NEXT='AUTOMATIC';
START REPLICA;
```

Zet op elke replica altijd `super_read_only` aan in `my.cnf` om nieuwe errant transactions te voorkomen.

```ini change
[mysqld]
read_only = ON
super_read_only = ON
```

## Voorbeeld

In onderstaande uitvoer is de replicatie-applier gestopt op fout `1062` bij GTID `3e11fa47-71ca-11f0-9e1f-080027111111:541`.

```text output
             Replica_IO_Running: Yes
            Replica_SQL_Running: No
                     Last_Errno: 1062
                     Last_Error: Coordinator stopped because there were error(s) in the worker(s). The most recent failure being: Worker 1 failed executing transaction '3e11fa47-71ca-11f0-9e1f-080027111111:541' at source log binlog.000142, end_log_pos 98412. Could not execute Write_rows event on table webshop.klanten; Duplicate entry '40219' for key 'klanten.PRIMARY'
          Seconds_Behind_Source: NULL
```

Na het controleren van rij `40219` op zowel primary als replica bleek de rij identiek, waarna het injecteren van de lege GTID de replicatie direct hervatte.

## Veelvoorkomende fouten

- Blindelings lege GTID-transacties injecteren zonder `mysqlbinlog` of de data te vergelijken, waardoor stille datadrift tussen primary en replica ontstaat.
- Vergeten `SET GTID_NEXT='AUTOMATIC'` terug te zetten na de lege transactie, waardoor volgende statements in dezelfde sessie falen.
- Alleen `read_only = ON` instellen op replica's: beheerders of scripts met `SUPER`/`CONNECTION_ADMIN` kunnen dan nog steeds errant transactions veroorzaken zonder `super_read_only = ON`.
- Proberen `sql_slave_skip_counter` te gebruiken terwijl `gtid_mode = ON` actief is; MySQL weigert dit omdat GTID-replicatie op transactie-ID's werkt.

## Controle achteraf

Controleer of zowel de IO- als SQL-thread weer draaien, of `Seconds_Behind_Source` naar `0` zakt en of `GTID_SUBTRACT` leeg teruggeeft.

```sql safe
SHOW REPLICA STATUS\G
SHOW VARIABLES WHERE Variable_name IN ('read_only', 'super_read_only', 'gtid_mode');
```

---
id: appdb-mariadb-aria-memory-spider-engines
title: MariaDB-opslagengines naast InnoDB: Aria, Memory en Spider
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Vergelijkt de MariaDB-opslagengines Aria, MEMORY en Spider naast InnoDB en laat zien wanneer en hoe je ze veilig inzet.
kind: concept
platform: MariaDB
difficulty: gemiddeld
tech: [MariaDB, Aria, MEMORY, Spider, InnoDB]
tags: [mariadb, storage-engines, aria, memory, spider, innodb, sharding, tijdelijke-tabellen, architectuur]
wp: [P2-K1-W1, P2-K1-W3]
related: [appdb-mysql-tmp-table-size-disk-temp, mysql-innodb-buffer-pool-monitoren, mysql-my-cnf-my-ini-belangrijke-opties]
status: practice
errorcodes: []
source: MariaDB Knowledge Base - Storage Engines | https://mariadb.com/kb/en/storage-engines/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

InnoDB is de standaard transactionele opslagengine voor vrijwel alle productietabellen in MariaDB, maar MariaDB biedt daarnaast gespecialiseerde engines zoals Aria, MEMORY en Spider. Door hun eigenschappen en beperkingen goed te kennen, kies je per workload de juiste engine zonder onverwacht dataverlies of lock-problemen.

## Werking en kernbegrippen

**Aria** is de crash-veilige opvolger van MyISAM. MariaDB gebruikt Aria standaard voor interne on-disk tijdelijke tabellen en systeemtabellen. Voor gebruikerstabellen ondersteunt Aria crash-recovery en `ROW_FORMAT=PAGE`, maar gebruikt het tabel-level locking en biedt het nog geen volledige ACID-transacties met rollback zoals InnoDB.

**MEMORY** bewaart alle tabeldata uitsluitend in het werkgeheugen met standaard hash-indexen (B-tree is optioneel). Bij een herstart of crash van MariaDB blijft de tabeldefinitie bestaan, maar verdwijnt alle inhoud. `BLOB`- en `TEXT`-kolommen worden niet ondersteund.

**Spider** is een pluggable storage engine waarmee MariaDB tabellen horizontaal kan partitioneren (sharden) of op afstand kan koppelen over meerdere externe MariaDB-servers via een uniforme SQL-interface.

| Eigenschap | InnoDB | Aria | MEMORY | Spider |
| --- | --- | --- | --- | --- |
| Transacties (ACID) | Ja | Nee (wel crash-safe) | Nee | Afhankelijk van backend-engine |
| Locking-niveau | Rij-niveau | Tabel-niveau | Tabel-niveau | Gedelegeerd aan backend-nodes |
| Persistentie na herstart | Ja | Ja | Nee (data vervalt) | Ja (op backend-servers) |
| Ondersteuning BLOB/TEXT | Ja | Ja | Nee | Ja |
| Belangrijkste praktijkgebruik | Standaard OLTP-tabellen | Interne temp-tabellen, read-heavy lookup | Vluchtige sessie- of cachetabellen | Horizontale sharding over meerdere hosts |

## Configuratie en commando's

Bekijk eerst welke opslagengines op jouw MariaDB-instantie beschikbaar en actief zijn.

```sql safe
SHOW ENGINES;
SHOW VARIABLES WHERE Variable_name IN (
  'aria_pagecache_buffer_size',
  'max_heap_table_size',
  'default_storage_engine'
);
```

Maak voorbeeldtabellen aan met expliciete engine-keuze voor een read-only referentietabel (`Aria`) of vluchtige lookup-cache (`MEMORY`).

```sql admin
CREATE TABLE postcode_lookup (
  postcode CHAR(6) NOT NULL PRIMARY KEY,
  plaats VARCHAR(80) NOT NULL
) ENGINE=Aria ROW_FORMAT=PAGE;

CREATE TABLE actieve_tokens_cache (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  gebruiker_id INT NOT NULL,
  vervalt_op DATETIME NOT NULL
) ENGINE=MEMORY;
```

Om Spider te gebruiken installeer je eerst de plugin en definieer je een externe serverkoppeling.

```sql admin
INSTALL SONAME 'ha_spider';

CREATE SERVER shard_node_1
  FOREIGN DATA WRAPPER mysql
  OPTIONS (
    HOST '10.20.30.11',
    DATABASE 'archief_db',
    USER 'example_spider_user',
    PASSWORD '<wachtwoord>',
    PORT 3306
  );

CREATE TABLE archief_events (
  event_id BIGINT NOT NULL PRIMARY KEY,
  aangemaakt_op DATETIME NOT NULL,
  payload VARCHAR(255)
) ENGINE=SPIDER COMMENT='wrapper "mysql", srv "shard_node_1", table "archief_events"';
```

## Voorbeeld

Na het laden van de Spider-plugin toont `SHOW ENGINES` de actieve engines en hun ondersteuning voor transacties en XA.

```text output
+--------------------+---------+----------------------------------------------------------------------------------+--------------+------+------------+
| Engine             | Support | Comment                                                                          | Transactions | XA   | Savepoints |
+--------------------+---------+----------------------------------------------------------------------------------+--------------+------+------------+
| MEMORY             | YES     | Hash based, stored in memory, useful for temporary tables                        | NO           | NO   | NO         |
| Aria               | YES     | Crash-safe tables with MyISAM heritage                                           | NO           | NO   | NO         |
| InnoDB             | DEFAULT | Supports transactions, row-level locking, foreign keys and encryption for tables | YES          | YES  | YES        |
| SPIDER             | YES     | Spider storage engine                                                            | YES          | YES  | NO         |
+--------------------+---------+----------------------------------------------------------------------------------+--------------+------+------------+
```

## Veelvoorkomende fouten

- Belangrijke gebruikerstabellen op `MEMORY` zetten en verbaasd zijn dat alle data leeg is na een reguliere serverherstart of failover.
- `Aria` inzetten voor tabellen met veel gelijktijdige `INSERT`- en `UPDATE`-acties, waardoor tabel-level locking voor ernstige wachtrijen zorgt.
- `aria_pagecache_buffer_size` te klein laten staan terwijl MariaDB veel interne Aria-tijdelijke tabellen gebruikt bij rapportagequeries.
- `Spider` gebruiken voor complexe cross-shard `JOIN`-queries zonder rekening te houden met netwerklatency tussen de backend-nodes.

## Controle achteraf

Controleer per schema welke tabellen een andere engine dan InnoDB gebruiken zodat je bewust overzicht houdt op persistentie en back-upgedrag.

```sql safe
SELECT table_schema, table_name, engine, table_rows
FROM information_schema.tables
WHERE table_schema NOT IN ('mysql', 'information_schema', 'performance_schema', 'sys')
  AND engine <> 'InnoDB';
```

---
id: appdb-mysql-query-rewrite-plugin-hints
title: Trage vendor-queries in MySQL bijsturen met Optimizer Hints en Query Rewrite
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Laat zien hoe je trage SQL-queries van externe software in MySQL bijstuurt met Optimizer Hints en de Rewriter Query Rewrite Plugin zonder applicatiecode te wijzigen.
kind: procedure
platform: MySQL
difficulty: gevorderd
tech: [MySQL, Optimizer Hints, Rewriter Plugin, SQL]
tags: [mysql, query-rewrite, rewriter-plugin, optimizer-hints, max_execution_time, vendor-applicatie, performance, tuning]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-mysql-explain-format-json-tree, mysql-slow-query-pt-query-digest-optimalisatie, appdb-mysql-tmp-table-size-disk-temp]
status: practice
errorcodes: []
source: MySQL 8.4 Reference Manual - The Rewriter Query Rewrite Plugin | https://dev.mysql.com/doc/refman/8.4/en/rewriter-query-rewrite-plugin.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij standaardpakketten of legacy-applicaties van externe leveranciers kun je de broncode van trage SQL-queries vaak niet direct aanpassen. Met MySQL Optimizer Hints in combinatie met de ingebouwde Rewriter-plugin stuur je het uitvoeringsplan server-side bij of begrens je de maximale uitvoertijd zonder de applicatie te wijzigen.

## Werking en kernbegrippen

Optimizer Hints worden als speciaal commentaar `/*+ ... */` direct na `SELECT`, `UPDATE` of `DELETE` geplaatst en geven de optimizer gerichte instructies, zoals het forceren van een index, het aanpassen van een join-volgorde of het begrenzen van de looptijd met `MAX_EXECUTION_TIME`.

De Rewriter-plugin onderschept inkomende queries in de parserfase en vergelijkt ze met patronen uit de tabel `query_rewrite.rewrite_rules`. Zodra een query exact overeenkomt met een patroon (met `?` als parameter-placeholder), vervangt MySQL de query transparant door de herschreven versie met hint of verbeterde conditie.

| Hint of component | Voorbeeld | Werking |
| --- | --- | --- |
| `INDEX(tbl idx)` | `/*+ INDEX(orders idx_status_datum) */` | Dwingt gebruik van een specifieke index af |
| `NO_INDEX(tbl idx)` | `/*+ NO_INDEX(orders idx_oud) */` | Sluit een misleidende index uit |
| `MAX_EXECUTION_TIME(ms)` | `/*+ MAX_EXECUTION_TIME(5000) */` | Breekt een te langzame `SELECT` na 5 seconden af |
| `SET_VAR(var=val)` | `/*+ SET_VAR(sort_buffer_size=16M) */` | Past een sessievariabele alleen voor deze query aan |
| `query_rewrite.rewrite_rules` | Tabel | Bevat `pattern`, `pattern_database`, `replacement` en `enabled` |

## Configuratie en commando's

Installeer de Rewriter-plugin met het meegeleverde SQL-installatiescript van MySQL.

```bash change
mysql -u root -p < /usr/share/mysql/install_rewriter.sql
```

Controleer of de plugin actief is en `rewriter_enabled` op `ON` staat.

```sql safe
SHOW PLUGINS;
SHOW VARIABLES LIKE 'rewriter_enabled';
```

Voeg een herschrijfregel toe die een trage vendor-query voorziet van een index-hint en een maximale uitvoertijd van 5 seconden, en laad de regels vervolgens in het geheugen.

```sql admin
INSERT INTO query_rewrite.rewrite_rules (pattern, pattern_database, replacement)
VALUES (
  'SELECT id, omschrijving FROM factuurregels WHERE status = ? ORDER BY aangemaakt_op DESC',
  'erp_db',
  'SELECT /*+ INDEX(factuurregels idx_status_datum) MAX_EXECUTION_TIME(5000) */ id, omschrijving FROM factuurregels WHERE status = ? ORDER BY aangemaakt_op DESC'
);

CALL query_rewrite.flush_rewrite_rules();
```

Test de regel in dezelfde database en controleer via `SHOW WARNINGS` of de query daadwerkelijk is herschreven.

```sql safe
USE erp_db;
SELECT id, omschrijving
FROM factuurregels
WHERE status = 'OPEN'
ORDER BY aangemaakt_op DESC;

SHOW WARNINGS;
```

## Voorbeeld

Wanneer de Rewriter-plugin een inkomende query herschrijft, meldt MySQL dit met een `Note` (code `1105`) en verhoogt de teller `Rewriter_number_rewritten_queries`.

```text output
+-------+------+------------------------------------------------------------------------------------------------------------------------------------------------------------+
| Level | Code | Message                                                                                                                                                    |
+-------+------+------------------------------------------------------------------------------------------------------------------------------------------------------------+
| Note  | 1105 | Query 'SELECT id, omschrijving FROM factuurregels WHERE status = 'OPEN' ORDER BY aangemaakt_op DESC' rewritten to 'SELECT /*+ INDEX(factuurregels idx_status_datum) MAX_EXECUTION_TIME(5000) */ id, omschrijving FROM factuurregels WHERE status = 'OPEN' ORDER BY aangemaakt_op DESC' by a query rewrite plugin |
+-------+------+------------------------------------------------------------------------------------------------------------------------------------------------------------+
```

## Veelvoorkomende fouten

- `CALL query_rewrite.flush_rewrite_rules()` vergeten na een `INSERT` of `UPDATE` in `rewrite_rules`, waardoor de nieuwe regel niet actief wordt.
- Verkeerde `pattern_database` invullen: als de applicatie met volledig gekwalificeerde tabelnamen zonder `USE db` werkt, matcht het patroon niet tenzij `pattern_database` op `NULL` staat en de schemanaam in het patroon zelf staat.
- Vergeten dat de standaard Rewriter-plugin in oudere configuraties vooral op `SELECT` (en vanaf MySQL 8.0.12 ook op `INSERT`, `REPLACE`, `UPDATE`, `DELETE`) werkt, maar gevoelig is voor exacte structuur en aantal `?`-placeholders.
- Herschrijfregels laten staan nadat de leverancier de query in een update heeft verbeterd, waardoor oude index-hints nieuwe optimalisaties tegenwerken.

## Controle achteraf

Controleer de status-tellers van de Rewriter-plugin en verifieer dat `message` in `rewrite_rules` leeg (`NULL`) is (geen syntaxfouten bij het laden).

```sql safe
SELECT id, enabled, message, pattern
FROM query_rewrite.rewrite_rules;

SHOW GLOBAL STATUS LIKE 'Rewriter%';
```

---
id: appdb-mysql-audit-plugin-login-logging
title: MariaDB Audit Plugin configureren voor login-, DDL- en querylogging
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe je de MariaDB Audit Plugin installeert en configureert om aanmeldingen, mislukte logins, DDL-wijzigingen en rechtenbeheer structureel te loggen.
kind: procedure
platform: MariaDB
difficulty: gemiddeld
tech: [MariaDB, Audit Plugin, server_audit, Security]
tags: [mariadb, audit-plugin, server_audit, security, logging, ddl-logging, compliance, login-audit, syslog]
wp: [P2-K1-W3, B1-K2-W2]
related: [mysql-my-cnf-my-ini-belangrijke-opties, appdb-mysql-connection-errors-max-connect, mysql-show-status-variables-processlist-kill]
status: practice
errorcodes: []
source: MariaDB Knowledge Base - MariaDB Audit Plugin | https://mariadb.com/kb/en/mariadb-audit-plugin/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor beveiligingsonderzoek en compliance (zoals ISO 27001 of BIO) moet aantoonbaar zijn wie wanneer heeft ingelogd, welke inlogpogingen zijn mislukt en wie tabelstructuren of gebruikersrechten heeft gewijzigd. Met de MariaDB Audit Plugin (`server_audit`) leg je deze gebeurtenissen gestructureerd vast in een roterend logbestand of via syslog.

## Werking en kernbegrippen

De MariaDB Audit Plugin wordt standaard meegeleverd met MariaDB als `server_audit.so`. In plaats van elke `SELECT`-query te loggen (wat veel schijf-I/O en opslag kost), filter je nauwkeurig met `server_audit_events`. Met `CONNECT,QUERY_DDL,QUERY_DCL` log je bijvoorbeeld alle aanmeldingen, mislukte logins, schemawijzigingen (`CREATE`, `ALTER`, `DROP`) en rechtenwijzigingen (`GRANT`, `REVOKE`).

Door `server_audit = FORCE_PLUS_PERMANENT` in de serverconfiguratie op te nemen, voorkom je dat een beheerder tijdens runtime de auditplugin met `UNINSTALL SONAME` kan uitschakelen.

| Variabele | Aanbevolen waarde | Functie |
| --- | --- | --- |
| `server_audit_logging` | `ON` | Schakelt het schrijven van auditregels in |
| `server_audit_events` | `CONNECT,QUERY_DDL,QUERY_DCL` | Selecteert welke gebeurtenissen worden gelogd |
| `server_audit_output_type` | `FILE` of `SYSLOG` | Kiest lokaal auditbestand of doorsturen naar syslog/SIEM |
| `server_audit_file_path` | `/var/log/mysql/server_audit.log` | Pad en bestandsnaam van het auditlog |
| `server_audit_file_rotate_size` | `104857600` (100 MB) | Maximale grootte per logbestand vóór rotatie |
| `server_audit_file_rotations` | `10` | Aantal bewaarde geroteerde auditbestanden |
| `server_audit_excl_users` | `monitoring_ro` | Sluit lawaaierige monitoringaccounts uit indien toegestaan |

## Configuratie en commando's

Installeer de plugin eerst live om te testen of de bibliotheek aanwezig is, of laad hem direct persistent via `my.cnf`.

```sql admin
INSTALL SONAME 'server_audit';
```

Neem de permanente instellingen op in `/etc/mysql/mariadb.conf.d/60-audit.cnf` zodat de configuratie ook na een herstart afgedwongen blijft.

```ini change
[mariadb]
plugin_load_add = server_audit
server_audit = FORCE_PLUS_PERMANENT
server_audit_logging = ON
server_audit_events = CONNECT,QUERY_DDL,QUERY_DCL
server_audit_output_type = FILE
server_audit_file_path = /var/log/mysql/server_audit.log
server_audit_file_rotate_size = 104857600
server_audit_file_rotations = 10
server_audit_query_log_limit = 2048
```

Zorg dat de logmap de juiste rechten heeft voor de `mysql`-servicegebruiker en herstart MariaDB om `FORCE_PLUS_PERMANENT` actief te maken.

```bash change
sudo mkdir -p /var/log/mysql
sudo chown mysql:mysql /var/log/mysql
sudo chmod 750 /var/log/mysql
sudo systemctl restart mariadb
```

## Voorbeeld

Elke regel in `server_audit.log` volgt het formaat `timestamp,serverhost,username,host,connectionid,queryid,operation,database,object,retcode`. Een `retcode` ongelijk aan `0` (zoals `1045`) markeert een mislukte actie.

```text output
20261209 13:10:04,db-prod-01,example_app_user,10.20.5.14,412,0,FAILED_CONNECT,,,1045
20261209 13:10:18,db-prod-01,example_dba_user,10.20.1.8,413,0,CONNECT,webshop,,0
20261209 13:11:02,db-prod-01,example_dba_user,10.20.1.8,413,1894,QUERY,webshop,'ALTER TABLE facturen ADD COLUMN kenmerk VARCHAR(32)',0
20261209 13:11:45,db-prod-01,example_dba_user,10.20.1.8,413,1899,QUERY,mysql,'GRANT SELECT ON webshop.* TO \'report_ro\'@\'10.20.5.%\'',0
20261209 13:12:10,db-prod-01,example_dba_user,10.20.1.8,413,0,DISCONNECT,webshop,,0
```

## Veelvoorkomende fouten

- `server_audit_events` leeg laten staan in de veronderstelling dat alleen logins worden gelogd: een lege waarde logt alle events inclusief elke `SELECT`, waardoor schijfruimte razendsnel volloopt.
- De doelmap `/var/log/mysql` niet schrijfbaar maken voor gebruiker `mysql`, waardoor de plugin stil faalt of de start van MariaDB blokkeert.
- `server_audit_file_rotations = 0` laten staan waardoor logrotatie uitstaat en één bestand onbeperkt blijft groeien.
- Vergeten om auditlogs extern door te sturen (via `SYSLOG` of een log-shipper), zodat een aanvaller met root-rechten op de databasehost lokale logs zou kunnen wissen.

## Controle achteraf

Controleer via SQL of de plugin actief en vergrendeld is en verifieer op de shell dat nieuwe regels in het auditbestand verschijnen.

```sql safe
SHOW GLOBAL VARIABLES LIKE 'server_audit%';
SHOW GLOBAL STATUS LIKE 'server_audit%';
```

```bash safe
sudo tail -n 10 /var/log/mysql/server_audit.log
```

---
id: appdb-mysql-upgrade-80-naar-84-checklist
title: MySQL 8.0 naar 8.4 LTS upgraden: checklist en rollback-plan
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Biedt een praktische upgrade-checklist van MySQL 8.0 naar MySQL 8.4 LTS met de MySQL Shell Upgrade Checker, verwijderde opties en een realistisch rollback-plan.
kind: procedure
platform: MySQL
difficulty: gevorderd
tech: [MySQL 8.0, MySQL 8.4 LTS, MySQL Shell, Upgrade Checker]
tags: [mysql, upgrade, mysql-8.4, lts, mysqlsh, checkForServerUpgrade, deprecated, rollback, checklist]
wp: [P2-K2-W1, P2-K1-W3]
related: [database-migratie-checklist, database-schemawijzigingen-procedure, mysql-gtid-replicatie-failover-concept, appdb-mysql-replication-errant-transactions]
status: practice
errorcodes: []
source: MySQL 8.4 Reference Manual - Upgrading MySQL | https://dev.mysql.com/doc/refman/8.4/en/upgrading.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een in-place upgrade van MySQL 8.0 naar MySQL 8.4 LTS kan bij het opstarten mislukken als verouderde opties in `my.cnf`, oude authenticatieplugins of ongeldige foreign keys niet vooraf zijn opgeschoond. Omdat een in-place downgrade van 8.4 terug naar 8.0 niet wordt ondersteund, is een grondige voorbereiding met een getest rollback-plan onmisbaar.

## Werking en kernbegrippen

Een directe upgrade naar MySQL 8.4 LTS wordt uitsluitend ondersteund vanaf de nieuwste MySQL 8.0-bugfixrelease (8.0.x). De MySQL Shell (`mysqlsh`) bevat het ingebouwde hulpprogramma `util.checkForServerUpgrade()`, dat automatisch tientallen compatibiliteitscontroles uitvoert op schemadefinities, gereserveerde trefwoorden, karaktersets, authenticatieplugins en configuratieparameters.

Belangrijke wijzigingen in MySQL 8.4 LTS zijn onder meer het standaard uitschakelen van `mysql_native_password`, het verwijderen van oude replicatieterminologie (`SHOW SLAVE STATUS`, `CHANGE MASTER TO`) en het verwijderen van variabelen zoals `default_authentication_plugin` en `expire_logs_days`.

| Aandachtspunt in 8.0 | Wijziging in MySQL 8.4 LTS | Vereiste actie vóór upgrade |
| --- | --- | --- |
| `mysql_native_password` | Standaard uitgeschakeld | Migreer accounts naar `caching_sha2_password` of zet tijdelijk `mysql_native_password=ON` |
| `default_authentication_plugin` | Verwijderd | Verwijder uit `my.cnf` (standaard is `caching_sha2_password`) |
| `expire_logs_days` | Verwijderd | Vervang door `binlog_expire_logs_seconds` (bijv. `604800` voor 7 dagen) |
| `SHOW SLAVE STATUS` / `START SLAVE` | Verwijderd | Pas monitoring- en back-upscripts aan naar `SHOW REPLICA STATUS` / `START REPLICA` |
| Niet-unieke foreign key parent | Geblokkeerd door `restrict_fk_on_non_standard_key=ON` | Voeg unieke index toe op parent-kolom of evalueer schema |
| In-place downgrade | Niet ondersteund | Maak vooraf een volledige back-up of snapshot voor rollback |

## Configuratie en commando's

Draai eerst de MySQL Shell Upgrade Checker tegen de huidige MySQL 8.0-server en los alle `Error`-meldingen op voordat je pakketten bijwerkt.

```bash safe
mysqlsh example_dba_user@127.0.0.1 -- \
  util check-for-server-upgrade \
  --target-version=8.4.0 \
  --config-path=/etc/mysql/mysql.conf.d/mysqld.cnf \
  --output-format=TEXT
```

Controleer welke gebruikersaccounts nog `mysql_native_password` gebruiken en zet ze waar mogelijk om naar `caching_sha2_password`.

```sql safe
SELECT user, host, plugin
FROM mysql.user
WHERE plugin = 'mysql_native_password'
  AND user NOT LIKE 'mysql.%';
```

Maak vóór de upgrade een consistente logische dump (voor rollback naar 8.0) of een fysieke LVM/ZFS-snapshot na een nette afsluiting.

```bash change
mysqlsh example_dba_user@127.0.0.1 -- \
  util dump-instance /var/backups/mysql80-pre-upgrade \
  --threads=4 \
  --consistent=true
```

Zet vóór het stoppen van MySQL 8.0 `innodb_fast_shutdown = 0` zodat alle undo- en change-buffers volledig worden weggeschreven.

```sql admin
SET GLOBAL innodb_fast_shutdown = 0;
```

```bash change
sudo systemctl stop mysql
sudo apt-get update
sudo apt-get install -y mysql-server
sudo systemctl start mysql
```

## Voorbeeld

Onderstaande uitvoer van `check-for-server-upgrade` toont direct de fouten die een opstart onder MySQL 8.4 zouden blokkeren.

```text output
The MySQL server at 127.0.0.1:3306, version 8.0.40 - MySQL Community Server - GPL, will now be checked for compatibility issues for upgrade to MySQL 8.4.0.

1) Usage of removed sysvars
  Error: Following system variables that were detected as being used will be removed:
    - expire_logs_days (defined in /etc/mysql/mysql.conf.d/mysqld.cnf)
    - default_authentication_plugin (defined in /etc/mysql/mysql.conf.d/mysqld.cnf)

2) Usage of mysql_native_password plugin
  Warning: The following accounts use mysql_native_password:
    - 'legacy_app'@'10.20.5.%'

Errors:   2
Warnings: 1
Notices:  0
```

Pas na het verwijderen van de twee opties uit `mysqld.cnf` en het testen van de applicatie met `caching_sha2_password` is de server gereed voor de upgrade.

## Veelvoorkomende fouten

- De upgrade starten zonder `my.cnf` te laten controleren: één verwijderde variabele zorgt ervoor dat `mysqld` direct weigert te starten.
- Rekenen op een in-place downgrade als rollback: zodra MySQL 8.4 het data-dictionary heeft bijgewerkt, start MySQL 8.0 niet meer op tegen dezelfde datadir; rollback moet via een vooraf gemaakte snapshot, dump of blue/green-replica.
- Monitoring-agents, Prometheus-exporters of cronscripts vergeten die nog `SHOW SLAVE STATUS` of `SHOW MASTER STATUS` aanroepen (in 8.4 vervangen door `SHOW REPLICA STATUS` en `SHOW BINARY LOG STATUS`).
- In een replicatietopologie eerst de primary upgraden in plaats van eerst de replica's te upgraden en te testen.

## Controle achteraf

Controleer na het starten van MySQL 8.4 de versie, het errorlog op waarschuwingen en of applicaties en replicatie foutloos draaien.

```sql safe
SELECT VERSION();
SHOW BINARY LOG STATUS;
SHOW REPLICA STATUS\G
```

```bash safe
sudo tail -n 50 /var/log/mysql/error.log
```
