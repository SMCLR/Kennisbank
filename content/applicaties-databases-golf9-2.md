---
id: appdb-mysql-proxysql-read-write-split
title: ProxySQL configureren voor read/write-splitting en connection multiplexing
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe je ProxySQL inricht voor automatische read/write-splitting, hostgroups en connection multiplexing richting een MySQL- of MariaDB-replicatieset.
kind: procedure
platform: MySQL / MariaDB
difficulty: gevorderd
tech: [ProxySQL, MySQL, MariaDB, SQL]
tags: [proxysql, read-write-split, multiplexing, hostgroups, mysql, mariadb, replicatie, load-balancing]
wp: [P2-K1-W3, B1-K3-W2]
related: [mysql-gtid-replicatie-failover-concept, database-read-replicas-rapportagebelasting, appdb-mariadb-maxscale-router-failover]
status: practice
errorcodes: []
source: ProxySQL Documentation | https://proxysql.com/documentation/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met ProxySQL plaats je een intelligente database-proxy tussen applicatieservers en een MySQL- of MariaDB-replicatieset. Je stuurt schrijfacties automatisch naar de primary, spreidt leesqueries over read-replicas en beperkt het aantal open backend-verbindingen via connection multiplexing.

## Werking en kernbegrippen

ProxySQL werkt met een drie-lagen configuratiemodel: `MEMORY` (waar je wijzigingen aanbrengt), `RUNTIME` (actieve configuratie in productie) en `DISK` (opgeslagen in een lokale SQLite-database zodat wijzigingen een herstart overleven). Backend-servers worden gegroepeerd in genummerde `hostgroups`, bijvoorbeeld `10` voor schrijfacties (primary) en `20` voor leesacties (replicas).

Via `mysql_query_rules` beoordeelt ProxySQL binnenkomende queries met reguliere expressies. Daarnaast hergebruikt connection multiplexing één backend-verbinding voor meerdere applicatiesessies, zolang een sessie geen actieve transactie, tijdelijke tabel of sessievariabele vasthoudt.

| Component / Tabel | Functie | Richtwaarde of voorbeeld |
| --- | --- | --- |
| `mysql_servers` | Registreert backend-nodes per `hostgroup_id` | `10` (writer), `20` (readers) |
| `mysql_replication_hostgroups` | Bewaakt `read_only` en verplaatst nodes bij failover | `writer_hostgroup=10`, `reader_hostgroup=20` |
| `mysql_users` | Definieert applicatieaccounts en standaard hostgroup | `default_hostgroup=10`, `transaction_persistent=1` |
| `mysql_query_rules` | Routeert `SELECT` naar readers en `SELECT ... FOR UPDATE` naar writer | `apply=1` stopt verdere regelevaluatie |
| `mysql_variables` | Beheert monitoraccount en multiplexing-instellingen | `mysql-monitor_username`, `mysql-multiplexing` |

## Configuratie en commando's

Verbind eerst met de admin-interface van ProxySQL (standaard poort `6032`) en registreer de backend-servers en de replicatie-hostgroup.

```bash safe
mysql -u admin -p -h 127.0.0.1 -P 6032 --prompt='ProxySQLAdmin> '
```

Configureer vervolgens de monitorgebruiker, de writer- en reader-nodes, de applicatiegebruiker en de routeringsregels in ProxySQL. Zorg dat het monitoraccount vooraf op MySQL/MariaDB is aangemaakt met minimaal `USAGE` en `REPLICATION CLIENT`.

```sql admin
UPDATE global_variables SET variable_value='proxysql_monitor' WHERE variable_name='mysql-monitor_username';
UPDATE global_variables SET variable_value='<monitor_wachtwoord>' WHERE variable_name='mysql-monitor_password';
LOAD MYSQL VARIABLES TO RUNTIME;
SAVE MYSQL VARIABLES TO DISK;

INSERT INTO mysql_servers (hostgroup_id, hostname, port, max_connections) VALUES
  (10, '10.20.1.11', 3306, 200),
  (20, '10.20.1.12', 3306, 300),
  (20, '10.20.1.13', 3306, 300);

INSERT INTO mysql_replication_hostgroups (writer_hostgroup, reader_hostgroup, comment)
VALUES (10, 20, 'productie-rw-split');

INSERT INTO mysql_users (username, password, default_hostgroup, transaction_persistent)
VALUES ('example_app_user', '<app_wachtwoord>', 10, 1);

INSERT INTO mysql_query_rules (rule_id, active, match_digest, destination_hostgroup, apply) VALUES
  (10, 1, '^SELECT.*FOR UPDATE$', 10, 1),
  (20, 1, '^SELECT', 20, 1);

LOAD MYSQL SERVERS TO RUNTIME;
SAVE MYSQL SERVERS TO DISK;
LOAD MYSQL USERS TO RUNTIME;
SAVE MYSQL USERS TO DISK;
LOAD MYSQL QUERY RULES TO RUNTIME;
SAVE MYSQL QUERY RULES TO DISK;
```

Zet `transaction_persistent=1` op de gebruiker zodat een `SELECT` binnen een open transactie (`BEGIN ... COMMIT`) op de writer blijft en niet op een achterlopende replica terechtkomt.

## Voorbeeld

Controleer na het activeren de verdeling van verbindingen en query-hits via de statistiektabellen in het `stats`-schema van ProxySQL.

```text output
+-----------+------------+------+--------+----------+----------+---------+---------+
| hostgroup | srv_host   | port | status | ConnUsed | ConnFree | Queries | Latency |
+-----------+------------+------+--------+----------+----------+---------+---------+
| 10        | 10.20.1.11 | 3306 | ONLINE | 4        | 18       | 14820   | 310     |
| 20        | 10.20.1.12 | 3306 | ONLINE | 6        | 24       | 98410   | 285     |
| 20        | 10.20.1.13 | 3306 | ONLINE | 5        | 25       | 97945   | 292     |
+-----------+------------+------+--------+----------+----------+---------+---------+
```

De uitvoer laat zien dat schrijfacties op hostgroup `10` landen en leesqueries vrijwel gelijk over beide replicas in hostgroup `20` worden verdeeld, terwijl het aantal actieve backend-verbindingen (`ConnUsed`) laag blijft door multiplexing.

## Veelvoorkomende fouten

- Alleen `INSERT`/`UPDATE` uitvoeren zonder `LOAD ... TO RUNTIME` en `SAVE ... TO DISK`, waardoor regels niet actief worden of na een herstart verdwijnen.
- `SELECT ... FOR UPDATE` niet vóór de algemene `^SELECT`-regel plaatsen, waardoor locking reads naar een read-only replica gaan en falen.
- `read_only = ON` vergeten in te stellen op de replicas, waardoor `mysql_replication_hostgroups` de replicas onterecht als writer (hostgroup `10`) markeert.
- Applicaties laten draaien met `SET @var = ...` of `SQL_CALC_FOUND_ROWS`, waardoor ProxySQL multiplexing voor die sessie uitschakelt en het aantal backend-verbindingen oploopt.

## Controle achteraf

- Controleer de status van alle backends met `SELECT hostgroup, srv_host, status, ConnUsed, Queries FROM stats_mysql_connection_pool;`.
- Controleer de regelstatistieken met `SELECT rule_id, hits FROM stats_mysql_query_rules;` om te bevestigen dat regel `20` leesverkeer opvangt.
- Inspecteer `SELECT * FROM monitor.mysql_server_read_only_log ORDER BY time_start_us DESC LIMIT 10;` om te verifiëren dat de `read_only`-controle zonder fouten draait.

---
id: appdb-mariadb-galera-cluster-multi-master
title: MariaDB Galera Cluster: quorum, SST/IST en split-brain beheren
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe synchrone multi-primary replicatie in MariaDB Galera Cluster werkt met quorum, SST/IST-synchronisatie en veilig herstel na een split-brain of volledige uitval.
kind: concept
platform: MariaDB
difficulty: gevorderd
tech: [MariaDB, Galera Cluster, InnoDB, Mariabackup]
tags: [mariadb, galera, multi-master, quorum, sst, ist, split-brain, hoge-beschikbaarheid]
wp: [P2-K1-W3, B1-K3-W1]
related: [mysql-gtid-replicatie-failover-concept, mysql-mariadb-gebruikers-backup-mysqldump-mariabackup, appdb-mariadb-maxscale-router-failover]
status: practice
errorcodes: []
source: MariaDB Galera Cluster Documentation | https://mariadb.com/kb/en/galera-cluster/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met MariaDB Galera Cluster draai je een synchroon multi-primary cluster waarbij elke node zowel lees- als schrijfacties verwerkt. Door quorum, State Snapshot Transfer (SST), Incremental State Transfer (IST) en veilig bootstrappen goed te beheren voorkom je dataverlies en split-brain-situaties.

## Werking en kernbegrippen

Galera gebruikt certificatie-gebaseerde replicatie op basis van de wsrep-API (Write Set Replication). Bij een `COMMIT` stuurt een node de wijzigingsset (write-set) naar alle andere clusterleden. Pas wanneer alle nodes de write-set hebben ontvangen en gecertificeerd tegen conflicterende transacties, krijgt de client bevestiging. Dit maakt replicatie virtueel synchroon, maar vereist uitsluitend InnoDB-tabellen met een primaire sleutel.

Om split-brain te voorkomen hanteert Galera een strikt quorum: alleen een partitie met meer dan 50 procent van de geconfigureerde stemmen blijft `Primary` en accepteert queries. Gebruik daarom altijd een oneven aantal nodes (minimaal 3, of 2 database-nodes plus `garbd` als arbiter).

| Begrip / Variabele | Betekenis | Praktische implicatie |
| --- | --- | --- |
| Quorum (`Primary`) | Meerderheid van de clusterleden is bereikbaar | Bij 2 nodes zonder arbiter stopt het cluster zodra 1 node uitvalt |
| IST (Incremental State Transfer) | Synchroniseert alleen gemiste write-sets uit de `gcache` | Snel herstel na korte uitval; donor blijft volledig inzetbaar |
| SST (State Snapshot Transfer) | Kopieert volledige dataset vanaf een donor-node | Nodig bij nieuwe node of wanneer `gcache` te klein was; gebruik `mariabackup` |
| `wsrep_cluster_status` | Geeft aan of de node in de `Primary` component zit | Bij `Non-Primary` weigert de node alle transacties met `WSREP has not yet prepared node` |
| `grastate.dat` | Slaat `seqno` en `safe_to_bootstrap` op schijf op | Bepaalt na volledige clusteruitval welke node als eerste mag starten |

## Configuratie en commando's

Een typische Galera-configuratie in `/etc/mysql/mariadb.conf.d/60-galera.cnf` gebruikt `mariabackup` als SST-methode en een ruime `gcache.size` zodat korte herstarts via IST lopen.

```ini change
[galera]
wsrep_on = ON
wsrep_provider = /usr/lib/galera/libgalera_smm.so
wsrep_cluster_name = "prod_galera_cluster"
wsrep_cluster_address = "gcomm://10.20.2.11,10.20.2.12,10.20.2.13"
wsrep_node_address = "10.20.2.11"
wsrep_node_name = "db-node-01"
binlog_format = ROW
default_storage_engine = InnoDB
innodb_autoinc_lock_mode = 2
wsrep_sst_method = mariabackup
wsrep_sst_auth = "sst_user:<sst_wachtwoord>"
wsrep_provider_options = "gcache.size=2G;gcache.recover=yes"
```

Controleer op een draaiend cluster de actuele clusterstatus, het aantal leden en de synchronisatiestatus via SQL.

```sql safe
SHOW GLOBAL STATUS WHERE Variable_name IN (
  'wsrep_cluster_size',
  'wsrep_cluster_status',
  'wsrep_local_state_comment',
  'wsrep_ready',
  'wsrep_flow_control_paused'
);
```

Wanneer alle nodes tegelijk zijn uitgevallen, controleer je op elke server `/var/lib/mysql/grastate.dat` op `safe_to_bootstrap: 1` (of herstel de hoogste `seqno` met `mysqld_safe --wsrep-recover`) en start je alleen die ene node met `galera_new_cluster`.

```bash change
cat /var/lib/mysql/grastate.dat
sudo galera_new_cluster
```

## Voorbeeld

Onderstaande uitvoer toont een gezond 3-node Galera-cluster zonder flow-control vertraging.

```text output
+---------------------------+---------+
| Variable_name             | Value   |
+---------------------------+---------+
| wsrep_cluster_size        | 3       |
| wsrep_cluster_status      | Primary |
| wsrep_flow_control_paused | 0.00000 |
| wsrep_local_state_comment | Synced  |
| wsrep_ready               | ON      |
+---------------------------+---------+
```

Een `wsrep_flow_control_paused` dicht bij `0.00000` bevestigt dat geen enkele node het cluster afremt door achterlopende write-set verwerking.

## Veelvoorkomende fouten

- `galera_new_cluster` uitvoeren op twee nodes of terwijl andere nodes nog actief zijn, waardoor twee afzonderlijke clusters (split-brain) ontstaan.
- Gelijktijdige `UPDATE`-acties op dezelfde rij over meerdere nodes sturen, wat leidt tot `ERROR 1213 (40001): Deadlock found when trying to get lock` bij certificatie.
- Een te kleine `gcache.size` (standaard 128 MB) aanhouden, waardoor een node na enkele minuten onderhoud een zware volledige SST nodig heeft in plaats van een snelle IST.
- Tabellen zonder `PRIMARY KEY` of met MyISAM-opslagengine gebruiken, wat replicatie-inconsistenties veroorzaakt.

## Controle achteraf

- Verifieer op elke node dat `wsrep_cluster_size` gelijk is aan het verwachte aantal nodes en `wsrep_local_state_comment` op `Synced` staat.
- Controleer in de MariaDB-errorlog of een herstartte node via `IST` is bijgewerkt en geen SST-fouten meldt.
- Test of poorten `3306`, `4567` (TCP/UDP), `4568` (IST) en `4444` (SST) tussen alle clusternodes bereikbaar zijn.

---
id: appdb-mysql-performance-schema-diagnose
title: MySQL Performance Schema en sys-schema voor diagnose van wachttijden en top-queries
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe je met het MySQL Performance Schema en het sys-schema wachttijden, trage query-digests, lock-conflicten en ongebruikte indexen opspoort zonder extra query-logging.
kind: troubleshooting
platform: MySQL / MariaDB
difficulty: gemiddeld
tech: [MySQL, Performance Schema, sys-schema, SQL]
tags: [mysql, performance-schema, sys-schema, troubleshooting, top-queries, wait-events, indexen, tuning]
wp: [B1-K3-W2, P2-K1-W3]
related: [mysql-slow-query-pt-query-digest-optimalisatie, mysql-innodb-buffer-pool-monitoren, appdb-mysql-innodb-redo-undo-logs]
status: practice
errorcodes: []
source: MySQL Performance Schema Documentation | https://dev.mysql.com/doc/refman/8.4/en/performance-schema.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met het Performance Schema verzamel je lichtgewicht runtime-metingen direct uit de MySQL-serverengine, zoals query-digests, I/O-wachttijden en metadata-locks. Het `sys`-schema biedt kant-en-klare views bovenop die ruwe tabellen zodat je tijdens een incident binnen enkele seconden de zwaarste queries en knelpunten vindt.

## Werking en kernbegrippen

Het Performance Schema bewaart meetgegevens uitsluitend in het geheugen in tabellen met een vaste of begrensde omvang. Instruments bepalen *wat* wordt gemeten (zoals `statement/sql/%` of `wait/io/file/%`), terwijl consumers bepalen *waar* de metingen worden opgeslagen (zoals `events_statements_summary_by_digest`).

Omdat ruwe tabellen tijden in picoseconden weergeven, vertaalt het `sys`-schema deze automatisch naar leesbare eenheden (ms, s, MiB) en groepeert het queries op genormaliseerde vorm (digest).

| View / Tabel | Schema | Gebruik bij diagnose |
| --- | --- | --- |
| `statement_analysis` | `sys` | Overzicht van queries gesorteerd op totale uitvoertijd en scan-gedrag |
| `statements_with_full_table_scans` | `sys` | Spoort queries op die volledige tabelscans uitvoeren |
| `waits_global_by_latency` | `sys` | Toont de grootste wachttijd-categorieën op serverniveau |
| `innodb_lock_waits` | `sys` | Koppelt geblokkeerde transacties aan de blokkerende sessie en query |
| `schema_unused_indexes` | `sys` | Identificeert indexen die sinds herstart niet zijn gebruikt |
| `metadata_locks` | `performance_schema` | Laat zien welke sessie een `ALTER TABLE` of `DROP` blokkeert |

## Configuratie en commando's

Controleer eerst of `performance_schema` actief is (dit vereist een herstart als het uit staat) en bekijk de top-queries op totale latentie.

```sql safe
SHOW VARIABLES LIKE 'performance_schema';

SELECT
  LEFT(query, 80) AS query_sample,
  db,
  exec_count,
  total_latency,
  avg_latency,
  rows_examined_avg,
  full_scan
FROM sys.statement_analysis
ORDER BY total_latency DESC
LIMIT 10;
```

Spoor tijdens een prestatie-incident direct de zwaarste wachttijden en actieve InnoDB-lockconflicten op.

```sql safe
SELECT events, total, total_latency, avg_latency
FROM sys.waits_global_by_latency
LIMIT 10;

SELECT
  waiting_pid,
  LEFT(waiting_query, 60) AS waiting_query,
  blocking_pid,
  LEFT(blocking_query, 60) AS blocking_query,
  wait_age
FROM sys.innodb_lock_waits;
```

Wil je ook metadata-locks (MDL) zichtbaar maken tijdens een hangende DDL-operatie, schakel dan het bijbehorende instrument runtime in.

```sql admin
UPDATE performance_schema.setup_instruments
SET ENABLED = 'YES', TIMED = 'YES'
WHERE NAME = 'wait/lock/metadata/sql/mdl';
```

## Voorbeeld

Onderstaande uitvoer van `sys.statement_analysis` maakt direct zichtbaar welke genormaliseerde query de meeste servertijd verbruikt en of daarbij volledige tabelscans optreden.

```text output
+------------------------------------------------------+--------+------------+---------------+-------------+-------------------+-----------+
| query_sample                                         | db     | exec_count | total_latency | avg_latency | rows_examined_avg | full_scan |
+------------------------------------------------------+--------+------------+---------------+-------------+-------------------+-----------+
| SELECT * FROM `orders` WHERE `status` = ? ORDER BY ` | webshop| 18420      | 42.18 min     | 137.41 ms   | 48210             | *         |
| UPDATE `inventory` SET `qty` = `qty` - ? WHERE `sku` | webshop| 9540       | 3.12 min      | 19.62 ms    | 1                 |           |
| SELECT `id`, `email` FROM `customers` WHERE `id` = ? | webshop| 142100     | 48.20 s       | 339.20 us   | 1                 |           |
+------------------------------------------------------+--------+------------+---------------+-------------+-------------------+-----------+
```

Het sterretje in de kolom `full_scan` en het hoge gemiddelde van `48210` onderzochte rijen tonen aan dat een samengestelde index op `(status, created_at)` ontbreekt op `orders`.

## Veelvoorkomende fouten

- `sys.schema_unused_indexes` gebruiken vlak na een serverherstart en indexen verwijderen die alleen bij maandelijkse rapportages of batchjobs nodig zijn.
- Vergeten dat statistieken in `events_statements_summary_by_digest` cumulatief zijn; zonder `CALL sys.ps_truncate_all_tables(FALSE);` na een wijziging blijf je oude pieken terugzien.
- `performance_schema = OFF` zetten uit angst voor overhead, terwijl de standaardconfiguratie in MySQL 8.x slechts enkele procenten CPU kost en cruciaal is voor incidentanalyse.
- Verwachten dat `statement_analysis` letterlijke parameterwaarden toont; digests vervangen waarden door `?` om queries te groeperen.

## Controle achteraf

- Reset na een index- of query-optimalisatie de samenvattingstabellen met `CALL sys.ps_truncate_all_tables(FALSE);` en vergelijk `avg_latency` na 15 minuten productieverkeer.
- Controleer met `SELECT * FROM sys.memory_by_user_by_current_bytes LIMIT 5;` dat het Performance Schema zelf binnen redelijke geheugengrenzen blijft.
- Verifieer met `SHOW ENGINE INNODB STATUS\G` of eventuele lock-wachttijden uit `sys.innodb_lock_waits` zijn verdwenen.

---
id: appdb-mysql-online-ddl-instant-inplace
title: MySQL Online DDL (INSTANT, INPLACE, COPY) zonder tabelblokkades uitvoeren
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe MySQL Online DDL werkt met ALGORITHM=INSTANT, INPLACE en COPY en hoe je schemawijzigingen veilig uitvoert zonder langdurige schrijfstilstand.
kind: procedure
platform: MySQL / MariaDB
difficulty: gemiddeld
tech: [MySQL, InnoDB, Online DDL, SQL]
tags: [mysql, online-ddl, alter-table, instant, inplace, copy, metadata-lock, schema-migratie]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-mysql-performance-schema-diagnose, mysql-innodb-vs-myisam-opslagengines-verschil, appdb-mysql-partitioning-range-onderhoud]
status: practice
errorcodes: []
source: MySQL Online DDL Documentation | https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door bij `ALTER TABLE` expliciet het gewenste DDL-algoritme en lock-niveau op te geven voorkom je dat een schemawijziging ongemerkt een volledige tabelkopie maakt en productiequeries minutenlang blokkeert. Je houdt migraties voorspelbaar en veilig op grote InnoDB-tabellen.

## Werking en kernbegrippen

MySQL ondersteunt drie algoritmen voor `ALTER TABLE` op InnoDB-tabellen: `INSTANT`, `INPLACE` en `COPY`. Als je geen `ALGORITHM` of `LOCK` opgeeft, kiest MySQL automatisch het snelste ondersteunde algoritme, maar valt het stilzwijgend terug op `COPY` als een wijziging niet online kan. Dat kan op een tabel van tientallen gigabytes directe downtime veroorzaken.

Ook bij `INSTANT` en `INPLACE` heeft MySQL kortstondig een exclusieve Metadata Lock (MDL) nodig aan het begin (en bij `INPLACE` ook aan het einde) van de operatie. Een langlopende `SELECT` kan die MDL vasthouden, waardoor alle volgende queries op die tabel in de wachtrij komen te staan.

| Algoritme | Werking | Lees-/schrijfverkeer tijdens DDL | Typische voorbeelden |
| --- | --- | --- | --- |
| `INSTANT` | Past alleen de data dictionary aan (milliseconden) | Volledig toegestaan (`LOCK=NONE`) | Kolom toevoegen of verwijderen (MySQL 8.0.29+), kolom hernoemen, default wijzigen |
| `INPLACE` | Bouwt index of tabel intern op zonder tijdelijke SQL-kopie | Meestal toegestaan met `LOCK=NONE` | Secundaire index aanmaken/verwijderen, `VARCHAR`-lengte binnen dezelfde bytegrens vergroten |
| `COPY` | Kopieert alle rijen naar een nieuwe tijdelijke tabel | Schrijven geblokkeerd (`LOCK=SHARED` of `EXCLUSIVE`) | Datatype wijzigen (bijv. `INT` naar `BIGINT`), karakterset wijzigen |

## Configuratie en commando's

Stel eerst een korte `lock_wait_timeout` in op je migratiesessie zodat een `ALTER TABLE` faalt in plaats van een MDL-opstopping te veroorzaken als er nog een lange rapportagequery loopt.

```sql admin
SET SESSION lock_wait_timeout = 5;

-- Kolom direct toevoegen zonder tabelkopie; faalt direct als INSTANT niet mogelijk is
ALTER TABLE orders
  ADD COLUMN external_ref VARCHAR(64) NULL,
  ALGORITHM=INSTANT;

-- Secundaire index online aanmaken zonder DML te blokkeren
ALTER TABLE orders
  ADD INDEX idx_orders_status_created (status, created_at),
  ALGORITHM=INPLACE,
  LOCK=NONE;
```

Controleer vóór een `INSTANT`-wijziging op een tabel die al vaker is aangepast hoeveel row versions er in gebruik zijn (MySQL ondersteunt maximaal 64 `INSTANT`-row-versions per tabel voordat een rebuild nodig is).

```sql safe
SELECT NAME, TOTAL_ROW_VERSIONS
FROM information_schema.INNODB_TABLES
WHERE NAME LIKE 'webshop/orders';
```

Bekijk tijdens een langlopende `INPLACE`-operatie de voortgang via het Performance Schema (mits `stage/innodb/alter%` is ingeschakeld).

```sql safe
SELECT EVENT_NAME, WORK_COMPLETED, WORK_ESTIMATED
FROM performance_schema.events_stages_current
WHERE EVENT_NAME LIKE 'stage/innodb/alter%';
```

## Voorbeeld

Wanneer je expliciet `ALGORITHM=INSTANT` afdwingt op een wijziging die niet instant kan (zoals het aanpassen van een datatype), stopt MySQL direct met een duidelijke foutmelding in plaats van de tabel te blokkeren.

```text output
ERROR 1845 (0A000): ALGORITHM=INSTANT is not supported for this operation. Try ALGORITHM=COPY/INPLACE.
```

Dit gedrag is gewenst in geautomatiseerde CI/CD-migraties: het voorkomt onverwachte downtime tijdens kantooruren en dwingt een bewuste keuze af (zoals een online migratietool zoals `gh-ost` of `pt-online-schema-change`).

## Veelvoorkomende fouten

- `ALTER TABLE` uitvoeren zonder `ALGORITHM=...` en `LOCK=NONE`, waardoor MySQL ongemerkt terugvalt op `COPY` en schrijfacties blokkeert.
- Vergeten `SET SESSION lock_wait_timeout = 5;` in te stellen; een hangende `ALTER TABLE` wacht standaard 1 jaar op een MDL en blokkeert intussen alle nieuwe queries op de tabel.
- Onvoldoende ruimte in `innodb_online_alter_log_max_size` (standaard 128 MB) tijdens een `INPLACE`-operatie op een druk beschreven tabel, wat leidt tot `ERROR 1799 (HY000): Creating index ... required more than 'innodb_online_alter_log_max_size' bytes`.
- Een kolom toevoegen met `ALGORITHM=INSTANT` na 64 eerdere `INSTANT`-wijzigingen op dezelfde tabel, zonder tussentijdse `OPTIMIZE TABLE` of rebuild.

## Controle achteraf

- Controleer met `SHOW CREATE TABLE orders\G` dat de nieuwe kolom of index exact volgens plan is aangemaakt.
- Verifieer met `SHOW PROCESSLIST;` dat er geen sessies meer in status `Waiting for table metadata lock` staan.
- Controleer op read-replicas de `Seconds_Behind_Source` (of `Seconds_Behind_Master`), omdat grote `INPLACE`-DDL-operaties replicatievertraging kunnen veroorzaken nadat ze op de primary zijn afgerond.

---
id: appdb-mysql-innodb-redo-undo-logs
title: MySQL InnoDB redo logs, undo tablespaces en purge-threads dimensioneren
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe InnoDB redo logs, undo tablespaces en purge-threads samenwerken voor crashherstel en MVCC, en hoe je ze correct dimensioneert en bewaakt.
kind: concept
platform: MySQL / MariaDB
difficulty: gevorderd
tech: [MySQL, InnoDB, Redo Log, Undo Tablespace]
tags: [mysql, innodb, redo-log, undo-log, mvcc, purge-threads, history-list-length, tuning]
wp: [P2-K1-W3, B1-K3-W2]
related: [mysql-innodb-buffer-pool-monitoren, mysql-my-cnf-my-ini-belangrijke-opties, appdb-mysql-performance-schema-diagnose]
status: practice
errorcodes: []
source: MySQL InnoDB Redo and Undo Log Documentation | https://dev.mysql.com/doc/refman/8.4/en/innodb-redo-log.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een goed gedimensioneerde InnoDB redo log voorkomt schrijfpieken door geforceerde checkpoints, terwijl goed beheerde undo tablespaces en purge-threads voorkomen dat de database vertraagt en de schijf volloopt door oude MVCC-versies.

## Werking en kernbegrippen

InnoDB gebruikt twee fundamenteel verschillende logmechanismen. De **redo log** waarborgt duurzaamheid (de D in ACID): elke wijziging wordt eerst sequentieel naar de redo log geschreven voordat aangepaste pagina's (dirty pages) uit de buffer pool naar de datatabellen op schijf worden geflusht. Vanaf MySQL 8.0.30 vervangt de dynamische parameter `innodb_redo_log_capacity` de oudere parameters `innodb_log_file_size` en `innodb_log_files_in_group`.

De **undo log** waarborgt rollbacks en Multi-Version Concurrency Control (MVCC). Wanneer een rij wordt gewijzigd of verwijderd, bewaart InnoDB de oude versie in een undo tablespace zolang er nog oudere transacties actief zijn die deze versie moeten kunnen lezen. Achtergrond-`purge`-threads ruimen verouderde undo-records op zodra geen enkele open transactie ze meer nodig heeft.

| Parameter / Metriek | Functie | Richtwaarde / Aandachtspunt |
| --- | --- | --- |
| `innodb_redo_log_capacity` | Totale grootte van de redo log (MySQL 8.0.30+) | Richt op ca. 1 uur piek-schrijfvolume (vaak `1G` tot `8G`) |
| `innodb_flush_log_at_trx_commit` | Bepaalt wanneer de redo log naar schijf wordt gesynct | `1` voor volledige ACID-veiligheid; `2` alleen als 1 s dataverlies acceptabel is |
| `innodb_undo_log_truncate` | Schakelt automatische krimp van undo tablespaces in | `ON` (standaard in MySQL 8.x) |
| `innodb_max_undo_log_size` | Drempel waarboven een undo tablespace wordt getruncate | Standaard `1G`; voorkomt onbegrensde groei |
| `innodb_purge_threads` | Aantal achtergrondthreads dat oude undo-versies opruimt | Standaard `4`; verhogen op drukke OLTP-servers met veel CPU-cores |
| `History list length` | Aantal nog niet opgeruimde undo-transacties | Structureel > 100.000 wijst op lange transacties of achterlopende purge |

## Configuratie en commando's

Bekijk de actuele redo- en undo-instellingen en controleer de huidige `History list length` (via `INFORMATION_SCHEMA.INNODB_METRICS`) en undo tablespaces.

```sql safe
SHOW VARIABLES WHERE Variable_name IN (
  'innodb_redo_log_capacity',
  'innodb_flush_log_at_trx_commit',
  'innodb_undo_log_truncate',
  'innodb_max_undo_log_size',
  'innodb_purge_threads'
);

SELECT NAME, COUNT
FROM information_schema.INNODB_METRICS
WHERE NAME = 'trx_rseg_history_len';

SELECT TABLESPACE_NAME, FILE_NAME, ROUND(TOTAL_EXTENTS * EXTENT_SIZE / 1024 / 1024, 1) AS size_mb
FROM information_schema.FILES
WHERE FILE_TYPE = 'UNDO LOG';
```

Vanaf MySQL 8.0.30 kun je `innodb_redo_log_capacity` online zonder herstart aanpassen en direct vastleggen met `SET PERSIST`.

```sql admin
SET PERSIST innodb_redo_log_capacity = 4294967296; -- 4 GiB
```

Spoor langlopende transacties op die het opruimen van undo-logs blokkeren.

```sql safe
SELECT trx_id, trx_state, trx_started, trx_mysql_thread_id, LEFT(trx_query, 80) AS query
FROM information_schema.INNODB_TRX
ORDER BY trx_started ASC
LIMIT 5;
```

## Voorbeeld

In onderstaande uitvoer is zichtbaar dat `trx_rseg_history_len` normaal blijft en beide standaard undo tablespaces compact zijn.

```text output
+----------------------+-------+
| NAME                 | COUNT |
+----------------------+-------+
| trx_rseg_history_len | 142   |
+----------------------+-------+

+-----------------+------------------+---------+
| TABLESPACE_NAME | FILE_NAME        | size_mb |
+-----------------+------------------+---------+
| innodb_undo_001 | ./undo_001       | 32.0    |
| innodb_undo_002 | ./undo_002       | 28.0    |
+-----------------+------------------+---------+
```

Zou `trx_rseg_history_len` oplopen tot honderdduizenden terwijl `undo_001` groeit naar enkele gigabytes, dan houdt vrijwel altijd een open `REPEATABLE READ`-transactie (bijvoorbeeld een vergeten `BEGIN` in een applicatie of een trage `mysqldump --single-transaction`) het opruimen tegen.

## Veelvoorkomende fouten

- `innodb_redo_log_capacity` op de standaard 100 MB laten staan op een schrijfintensieve server, wat leidt tot constante checkpoint-druk en schokkerige query-latenties.
- Een rapportagequery of `mysqldump --single-transaction` urenlang open laten staan op een drukke OLTP-database, waardoor de `History list length` explodeert en secundaire index-lookups sterk vertragen.
- Handmatig `#innodb_redo`-bestanden op schijf verwijderen om ruimte vrij te maken; dit maakt crashherstel onmogelijk en beschadigt de database.
- `innodb_flush_log_at_trx_commit = 0` aanzetten op een financiële of kritieke database, waardoor bij een crash bevestigde transacties verloren gaan.

## Controle achteraf

- Controleer met `SHOW GLOBAL STATUS LIKE 'Innodb_redo_log_capacity_resized';` dat de nieuwe redo-logcapaciteit volledig is doorgevoerd.
- Meet de redo-schrijfsnelheid via `Innodb_os_log_written` over twee meetpunten (bijv. 60 seconden uit elkaar) om te verifiëren dat `innodb_redo_log_capacity` ongeveer 1 uur piekbelasting kan opvangen.
- Monitor periodiek `trx_rseg_history_len` en `information_schema.INNODB_TRX` om langlopende transacties vroegtijdig te signaleren.

---
id: appdb-mysql-shell-util-dump-load
title: Parallelle MySQL-exports en -imports uitvoeren met MySQL Shell
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe je met MySQL Shell (util.dumpInstance, util.dumpSchemas en util.loadDump) snelle, parallelle en hervatbare logische backups en migraties uitvoert.
kind: procedure
platform: MySQL
difficulty: gemiddeld
tech: [MySQL Shell, MySQL, InnoDB, Backup]
tags: [mysql, mysqlsh, dumpinstance, loaddump, backup, migratie, parallel, zstd]
wp: [P2-K1-W3, B1-K3-W1]
related: [mysql-mariadb-gebruikers-backup-mysqldump-mariabackup, mysql-gtid-replicatie-failover-concept, appdb-mysql-innodb-redo-undo-logs]
status: practice
errorcodes: []
source: MySQL Shell Dump and Load Utilities | https://dev.mysql.com/doc/mysql-shell/8.4/en/mysql-shell-utilities-dump-instance-schema.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In tegenstelling tot het single-threaded `mysqldump` benut MySQL Shell (`mysqlsh`) meerdere parallelle threads, chunking op primaire sleutels en zstd-compressie. Daarmee verkort je de doorlooptijd van logische backups, upgrades en cloud-migraties aanzienlijk.

## Werking en kernbegrippen

MySQL Shell biedt drie hoofdhulpprogramma's onder het `util`-object: `util.dumpInstance()` voor een volledige server inclusief gebruikers en rollen, `util.dumpSchemas()` voor specifieke databases, en `util.loadDump()` voor het parallel terugzetten.

Tijdens een export opent MySQL Shell eerst een consistente snapshot (`FLUSH TABLES WITH READ LOCK` gevolgd door `START TRANSACTION WITH CONSISTENT SNAPSHOT` op alle worker-threads, waarna de globale lock direct weer vrijkomt). Grote tabellen worden in chunks opgesplitst op basis van de primaire sleutel en parallel weggeschreven als gecomprimeerde `.tsv.zst`-bestanden. Bij het inladen met `util.loadDump()` houdt een voortgangsbestand bij welke chunks al zijn verwerkt, zodat een onderbroken import hervat kan worden.

| Optie | Functie | Richtwaarde / Voorbeeld |
| --- | --- | --- |
| `threads` | Aantal parallelle worker-threads voor export of import | `4` tot `16` (afhankelijk van CPU en I/O) |
| `compression` | Compressie-algoritme voor datachunks | `"zstd"` (standaard), `"gzip"` of `"none"` |
| `bytesPerChunk` | Doelgrootte per chunk voor grote tabellen | `"64M"` (standaard) |
| `consistent` | Dwingt transactioneel consistente snapshot af | `true` (standaard; vereist InnoDB) |
| `deferTableIndexes` | Bouwt secundaire indexen pas op na het inladen van data | `"all"` voor maximale importsnelheid |
| `updateGtidSet` | Past `gtid_purged` op de doelserver aan vanuit de dump | `"replace"` of `"append"` bij replica-opbouw |

## Configuratie en commando's

Voer een parallelle export van een volledige MySQL-instantie uit met 8 threads en zstd-compressie via de command-line (JavaScript-modus van `mysqlsh`).

```bash change
mysqlsh --uri backup_user@127.0.0.1:3306 --js -e "
util.dumpInstance('/backups/prod_dump_20261209', {
  threads: 8,
  compression: 'zstd',
  consistent: true,
  users: true,
  routines: true,
  triggers: true
})"
```

Wil je alleen specifieke applicatieschema's exporteren, gebruik dan `util.dumpSchemas()`.

```bash change
mysqlsh --uri backup_user@127.0.0.1:3306 --js -e "
util.dumpSchemas(['webshop', 'billing'], '/backups/schemas_20261209', {
  threads: 6,
  compression: 'zstd'
})"
```

Zet de export vervolgens parallel terug op een doelserver. Schakel `local_infile` in op de doelserver (vereist voor `LOAD DATA LOCAL INFILE`) en gebruik `deferTableIndexes: 'all'` voor een snellere import.

```sql admin
SET GLOBAL local_infile = ON;
```

```bash change
mysqlsh --uri admin_user@10.20.3.20:3306 --js -e "
util.loadDump('/backups/prod_dump_20261209', {
  threads: 8,
  deferTableIndexes: 'all',
  analyzeTables: 'on',
  progressFile: '/backups/prod_dump_20261209/load-progress.json'
})"
```

## Voorbeeld

Aan het einde van `util.loadDump()` toont MySQL Shell een samenvatting van de ingeladen data, compressieverhouding, duur en eventuele waarschuwingen.

```text output
128 chunks (18.42M rows, 4.82 GB bytes) for 42 tables in 2 schemas were loaded in 2 min 14 sec (avg throughput 35.97 MB/s)
0 warnings were reported during the load.
```

De hoge doorvoersnelheid van ruim 35 MB/s laat zien hoeveel tijdwinst parallel laden met uitgestelde indexopbouw oplevert ten opzichte van klassieke `INSERT`-statements uit `mysqldump`.

## Veelvoorkomende fouten

- `util.loadDump()` starten terwijl `local_infile = OFF` staat op de doelserver, wat direct faalt met `ERROR: The 'local_infile' global system variable must be set to ON`.
- De dump uitvoeren op een bestaande, niet-lege doelmap; MySQL Shell weigert overschrijven om dataverlies te voorkomen.
- Een te hoog aantal `threads` kiezen op een productieserver met beperkte IOPS, waardoor live applicatieverkeer last krijgt van schijfcongestie (gebruik dan `maxRate: '50M'` om bandbreedte te begrenzen).
- `local_infile = ON` na de import aan laten staan op een doelserver waar onvertrouwde clients op verbinden.

## Controle achteraf

- Zet `SET GLOBAL local_infile = OFF;` na afloop van de import weer uit als de applicatie dit niet nodig heeft.
- Controleer `load-progress.json` en de uitvoer van `util.loadDump()` op `0 warnings` en afgeronde indexopbouw.
- Vergelijk het aantal tabellen en rijen (of gebruik `CHECKSUM TABLE` op kritieke tabellen) tussen bron- en doelserver.

---
id: appdb-mysql-partitioning-range-onderhoud
title: MySQL RANGE-partitionering gebruiken voor snelle tijdreeksopruiming
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe je grote tijdreekstabellen in MySQL opdeelt met RANGE-partitionering zodat oude data zonder fragmentatie of locks wordt opgeruimd via DROP PARTITION.
kind: procedure
platform: MySQL / MariaDB
difficulty: gemiddeld
tech: [MySQL, MariaDB, InnoDB, Partitioning]
tags: [mysql, partitioning, range-partition, drop-partition, retentie, tijdreeks, innodb, onderhoud]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-mysql-online-ddl-instant-inplace, appdb-mysql-innodb-redo-undo-logs, mysql-innodb-buffer-pool-monitoren]
status: practice
errorcodes: []
source: MySQL Partitioning Documentation | https://dev.mysql.com/doc/refman/8.4/en/partitioning-range.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het verwijderen van miljoenen oude rijen met `DELETE FROM ... WHERE created_at < ...` veroorzaakt zware undo-loggroei, lock-conflicten en interne tabelfragmentatie. Met `RANGE`-partitionering op datum vervang je een zware `DELETE` door een directe `ALTER TABLE ... DROP PARTITION` die binnen een seconde schijfruimte vrijgeeft.

## Werking en kernbegrippen

Bij `RANGE`-partitionering verdeelt InnoDB één logische tabel fysiek over meerdere losse `.ibd`-partitiebestanden op basis van een datum- of tijdstempelkolom. Wanneer een query filtert op de partitiesleutel (bijvoorbeeld `WHERE event_date >= '2026-11-01'`), past MySQL **partition pruning** toe en doorzoekt het alleen de relevante partities.

Een cruciale beperking in MySQL is dat **elke `PRIMARY KEY` en elke `UNIQUE` index op een gepartitioneerde tabel de partitiekolom moet bevatten**. Bovendien worden `FOREIGN KEY`-constraints niet ondersteund op gepartitioneerde InnoDB-tabellen.

| Operatie / Concept | Werking | Voordeel of beperking |
| --- | --- | --- |
| `PARTITION BY RANGE COLUMNS(event_date)` | Partitioneert direct op `DATE` of `DATETIME` zonder functiewrapper | Ondersteunt partition pruning zonder `TO_DAYS()`-conversie |
| `DROP PARTITION p2026_01` | Verwijdert het volledige `.ibd`-bestand van die maand | Vrijwel instantaan, geen undo-loggroei en direct vrije schijfruimte |
| `ADD PARTITION` | Voegt een nieuwe tijdspartitie toe aan het einde | Werkt alleen direct als er geen `MAXVALUE`-partitie aanwezig is |
| `REORGANIZE PARTITION p_future` | Splitst een `MAXVALUE`-vangnetpartitie in een nieuwe maand + `p_future` | Snel zolang `p_future` leeg is; traag zodra er data in zit |
| Partition pruning | Optimizer slaat partities buiten het `WHERE`-bereik over | Verifieerbaar via `EXPLAIN` in de kolom `partitions` |

## Configuratie en commando's

Maak een audit- of eventtabel aan met maandelijkse `RANGE COLUMNS`-partities op `event_date`. Let erop dat `event_date` onderdeel is van de `PRIMARY KEY`.

```sql admin
CREATE TABLE audit_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_date DATE NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  action VARCHAR(64) NOT NULL,
  payload JSON NULL,
  PRIMARY KEY (id, event_date),
  KEY idx_user_date (user_id, event_date)
) ENGINE=InnoDB
PARTITION BY RANGE COLUMNS (event_date) (
  PARTITION p2026_10 VALUES LESS THAN ('2026-11-01'),
  PARTITION p2026_11 VALUES LESS THAN ('2026-12-01'),
  PARTITION p2026_12 VALUES LESS THAN ('2027-01-01'),
  PARTITION p_future VALUES LESS THAN (MAXVALUE)
);
```

Voeg vóór het begin van een nieuwe maand een nieuwe partitie toe door de lege `p_future`-partitie te splitsen en verwijder een verlopen maandpartitie zonder `DELETE`.

```sql admin
ALTER TABLE audit_events
  REORGANIZE PARTITION p_future INTO (
    PARTITION p2027_01 VALUES LESS THAN ('2027-02-01'),
    PARTITION p_future VALUES LESS THAN (MAXVALUE)
  );

ALTER TABLE audit_events
  DROP PARTITION p2026_10;
```

Controleer met `EXPLAIN` of een datumquery daadwerkelijk alleen de juiste partitie aanspreekt.

```sql safe
EXPLAIN SELECT id, action
FROM audit_events
WHERE event_date BETWEEN '2026-12-01' AND '2026-12-15';
```

## Voorbeeld

In de `EXPLAIN`-uitvoer bevestigt de kolom `partitions` dat alleen `p2026_12` wordt gelezen en alle overige partities worden overgeslagen.

```text output
+----+-------------+--------------+------------+------+---------------+------+---------+------+------+----------+-------------+
| id | select_type | table        | partitions | type | possible_keys | key  | key_len | ref  | rows | filtered | Extra       |
+----+-------------+--------------+------------+------+---------------+------+---------+------+------+----------+-------------+
|  1 | SIMPLE      | audit_events | p2026_12   | ALL  | NULL          | NULL | NULL    | NULL | 4120 |    11.11 | Using where |
+----+-------------+--------------+------------+------+---------------+------+---------+------+------+----------+-------------+
```

Zonder de partitiesleutel in de `WHERE`-clausule zou de kolom `partitions` alle partities (`p2026_11,p2026_12,p_future`) tonen en alle partities afzonderlijk moeten doorzoeken.

## Veelvoorkomende fouten

- Vergeten om tijdig nieuwe toekomstige partities aan te maken: als er geen `p_future` is faalt `INSERT` met `ERROR 1526 (HY000): Table has no partition for value`; als er wel een `p_future` is loopt die vol waardoor `REORGANIZE PARTITION` later enorm traag wordt.
- Queries schrijven met functies op de partitiekolom zoals `WHERE YEAR(event_date) = 2026`, waardoor partition pruning niet werkt.
- Honderden of duizenden kleine dagpartities aanmaken op één tabel, wat zorgt voor hoog geheugengebruik en trage `open_files_limit`-afhandeling (blijf bij voorkeur onder ~50 tot 100 partities per tabel).
- Proberen een `UNIQUE` sleutel (zoals `event_uuid`) toe te voegen zonder `event_date` op te nemen in die sleutel, wat MySQL weigert met `ERROR 1503`.

## Controle achteraf

- Inspecteer alle actieve partities en hun rij-aantallen en grootte via `SELECT PARTITION_NAME, TABLE_ROWS, ROUND(DATA_LENGTH/1024/1024, 1) AS data_mb FROM information_schema.PARTITIONS WHERE TABLE_NAME = 'audit_events';`.
- Controleer dat `p_future` altijd `0` rijen bevat zodat de volgende `REORGANIZE PARTITION` direct zonder datakopie verloopt.
- Automatiseer het maandelijks aanmaken en opruimen van partities via een gecontroleerde cronjob of MySQL Event met monitoring op uitval.

---
id: appdb-mysql-tls-require-ssl-x509
title: Versleutelde verbindingen en mTLS (REQUIRE X509) afdwingen in MySQL en MariaDB
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe je TLS 1.2/1.3 op MySQL en MariaDB configureert, onversleutelde verbindingen blokkeert met require_secure_transport en wederzijdse certificaatauthenticatie (REQUIRE X509) afdwingt.
kind: procedure
platform: MySQL / MariaDB
difficulty: gemiddeld
tech: [MySQL, MariaDB, TLS, X.509]
tags: [mysql, mariadb, tls, ssl, mtls, require-x509, require-secure-transport, beveiliging]
wp: [P2-K2-W1, P2-K1-W3]
related: [database-connection-tls-sslmode-verify-full, mysql-my-cnf-my-ini-belangrijke-opties, mysql-mariadb-installatie-beheer-cli]
status: practice
errorcodes: []
source: MySQL Encrypted Connections Documentation | https://dev.mysql.com/doc/refman/8.4/en/encrypted-connections.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard accepteren veel database-installaties nog steeds onversleutelde TCP-verbindingen als een client daarom vraagt. Door server-side TLS correct te configureren, `require_secure_transport` in te schakelen en voor kritieke accounts `REQUIRE X509` (mTLS) af te dwingen, bescherm je inloggegevens en querydata tegen afluisteren en ongeautoriseerde clients.

## Werking en kernbegrippen

TLS tussen applicatie en MySQL/MariaDB kent twee niveaus: eenzijdige server-verificatie (de client verifieert het servercertificaat tegen de CA via `VERIFY_IDENTITY`) en wederzijdse TLS of mTLS (de server eist ook een geldig clientcertificaat getekend door dezelfde CA).

Op gebruikersniveau kun je eisen steeds strenger maken: `REQUIRE SSL` dwingt alleen versleuteling af, `REQUIRE X509` eist een geldig clientcertificaat getekend door de vertrouwde CA, en `REQUIRE SUBJECT` / `REQUIRE ISSUER` koppelt het account aan een specifiek certificaat-subject.

| Instelling / Clausule | Niveau | Effect op verbinding |
| --- | --- | --- |
| `require_secure_transport = ON` | Server (globaal) | Weigert alle onversleutelde TCP-verbindingen (lokale Unix-socket blijft toegestaan) |
| `tls_version = TLSv1.2,TLSv1.3` | Server (globaal) | Schakelt verouderde protocollen (TLS 1.0/1.1) expliciet uit |
| `REQUIRE SSL` | Gebruikersaccount | Account mag alleen verbinden over TLS (geen clientcertificaat vereist) |
| `REQUIRE X509` | Gebruikersaccount | Account moet een geldig, door de CA ondertekend clientcertificaat overleggen |
| `REQUIRE SUBJECT '...'` | Gebruikersaccount | Eist exact overeenkomend X.509-subject naast een geldige CA-handtekening |

## Configuratie en commando's

Configureer de CA- en servercertificaten en dwing moderne TLS-versies af in `/etc/mysql/mysql.conf.d/mysqld.cnf` (of `/etc/mysql/mariadb.conf.d/50-server.cnf`). Zorg dat de private key alleen leesbaar is voor de `mysql`-gebruiker (`chmod 600`).

```ini change
[mysqld]
ssl_ca = /etc/mysql/certs/ca.pem
ssl_cert = /etc/mysql/certs/server-cert.pem
ssl_key = /etc/mysql/certs/server-key.pem
tls_version = TLSv1.2,TLSv1.3
require_secure_transport = ON
```

Herlaad de TLS-configuratie in MySQL 8.x zonder downtime via `ALTER INSTANCE RELOAD TLS;` (na herstart of bij certificaatrotatie) en configureer een applicatieaccount met `REQUIRE X509` en optioneel `REQUIRE SUBJECT`.

```sql admin
ALTER INSTANCE RELOAD TLS;

ALTER USER 'example_app_user'@'10.20.1.%'
  REQUIRE X509
  AND SUBJECT '/CN=app-server-01.intern.local/O=ExampleOrg';
```

Test de mTLS-verbinding vanaf de applicatieserver met `VERIFY_IDENTITY` zodat zowel het servercertificaat als de hostnaam worden gecontroleerd.

```bash safe
mysql --host=db-prod-01.intern.local \
  --user=example_app_user -p \
  --ssl-mode=VERIFY_IDENTITY \
  --ssl-ca=/etc/app/certs/ca.pem \
  --ssl-cert=/etc/app/certs/client-cert.pem \
  --ssl-key=/etc/app/certs/client-key.pem \
  -e "STATUS;"
```

## Voorbeeld

Controleer binnen een actieve sessie welk TLS-protocol en welke cipher suite worden gebruikt via `SHOW SESSION STATUS`.

```text output
+---------------+------------------------+
| Variable_name | Value                  |
+---------------+------------------------+
| Ssl_cipher    | TLS_AES_256_GCM_SHA384 |
| Ssl_version   | TLSv1.3                |
+---------------+------------------------+
```

Wanneer een client zonder clientcertificaat probeert in te loggen op het `REQUIRE X509`-account, weigert de server de sessie direct met `ERROR 1045 (28000): Access denied for user 'example_app_user'@'10.20.1.15'`.

## Veelvoorkomende fouten

- `require_secure_transport = ON` aanzetten voordat monitoring-agents, backup-scripts en oudere applicatie-drivers over TLS beschikken, waardoor deze direct verbinding verliezen.
- Zowel het servercertificaat als het CA-certificaat met dezelfde `Common Name (CN)` genereren, waardoor OpenSSL de ketenverificatie afwijst.
- Vergeten om de verloopdatum van certificaten te monitoren (`Ssl_server_not_after`); een verlopen certificaat blokkeert alle nieuwe verbindingen zodra `require_secure_transport` actief is.
- De `REQUIRE SUBJECT`-string met een andere volgorde van velden of spaties noteren dan `openssl x509 -in client-cert.pem -noout -subject -nameopt RFC2253` teruggeeft.

## Controle achteraf

- Controleer de actieve certificaatgeldigheid met `SHOW GLOBAL STATUS WHERE Variable_name IN ('Ssl_server_not_before', 'Ssl_server_not_after', 'Current_tls_version');`.
- Verifieer met `SELECT user, host, ssl_type FROM mysql.user WHERE user = 'example_app_user';` dat `ssl_type` op `X509` of `SPECIFIED` staat.
- Test expliciet met `--ssl-mode=DISABLED` vanaf een clienthost dat de server een onversleutelde verbinding weigert met `ERROR 3159 (HY000): Connections using insecure transport are prohibited`.

---
id: appdb-mariadb-maxscale-router-failover
title: MariaDB MaxScale inrichten als database-proxy met failover en query-filtering
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe je MariaDB MaxScale configureert voor read/write-splitting, automatische primary-failover via mariadbmon en query-filtering op replicatiesets.
kind: procedure
platform: MariaDB
difficulty: gevorderd
tech: [MariaDB MaxScale, MariaDB, Replicatie, Proxy]
tags: [mariadb, maxscale, readwritesplit, failover, mariadbmon, proxy, query-filter, hoge-beschikbaarheid]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-mysql-proxysql-read-write-split, appdb-mariadb-galera-cluster-multi-master, mysql-gtid-replicatie-failover-concept]
status: practice
errorcodes: []
source: MariaDB MaxScale Documentation | https://mariadb.com/kb/en/mariadb-maxscale/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

MariaDB MaxScale fungeert als database-aware proxy tussen applicaties en MariaDB-servers. Met één centrale configuratie combineer je automatische read/write-splitting, geautomatiseerde failover bij uitval van de primary en beschermende query-filters zonder de applicatiecode aan te passen.

## Werking en kernbegrippen

MaxScale is modulair opgebouwd uit vijf bouwstenen: **Servers** (de MariaDB-nodes), een **Monitor** (zoals `mariadbmon` voor asynchrone replicatie of `galeramon` voor Galera), een **Service** met een router (`readwritesplit` of `readconnroute`), een **Listener** (de TCP-poort waarop applicaties verbinden) en optionele **Filters** (zoals `qlafilter` voor audit-logging of `regexfilter`/`dbfwfilter` om schadelijke queries te blokkeren).

Bij uitval van de primary detecteert `mariadbmon` het verlies, bevordert een actuele replica automatisch tot nieuwe primary (op basis van MariaDB GTID) en herconfigureert de overige replicas om van de nieuwe primary te repliceren.

| MaxScale-component | Module | Belangrijkste taak |
| --- | --- | --- |
| Monitor | `mariadbmon` | Bewaakt replicatiestatus en voert `auto_failover` en `auto_rejoin` uit |
| Router | `readwritesplit` | Stuurt schrijfacties en transacties naar primary, leesqueries naar replicas |
| Listener | `MariaDBClient` | Accepteert clientverbindingen (bijv. poort `3306` of `4006`) |
| Filter | `dbfwfilter` / `qlafilter` | Blokkeert ongewenste queries (zoals `DELETE` zonder `WHERE`) of logt SQL |
| Beheer-CLI | `maxctrl` | Runtime-inspectie, handmatige `switchover` en onderhoudsmodus (`drain`) |

## Configuratie en commando's

Definieer de servers, de monitor met automatische failover en de `readwritesplit`-service in `/etc/maxscale.cnf`. Zorg vooraf dat `maxscale_mon` op MariaDB de vereiste rechten heeft (`REPLICATION CLIENT`, `SUPER`/`BINLOG ADMIN`, `REPLICATION SLAVE ADMIN` en `READ_ONLY ADMIN`).

```ini change
[maxscale]
threads = auto

[db-node-01]
type = server
address = 10.20.4.11
port = 3306
protocol = MariaDBBackend

[db-node-02]
type = server
address = 10.20.4.12
port = 3306
protocol = MariaDBBackend

[db-node-03]
type = server
address = 10.20.4.13
port = 3306
protocol = MariaDBBackend

[MariaDB-Monitor]
type = monitor
module = mariadbmon
servers = db-node-01,db-node-02,db-node-03
user = maxscale_mon
password = <monitor_wachtwoord>
monitor_interval = 2000ms
auto_failover = true
auto_rejoin = true
enforce_read_only_slaves = true

[RW-Split-Service]
type = service
router = readwritesplit
servers = db-node-01,db-node-02,db-node-03
user = maxscale_svc
password = <service_wachtwoord>
max_slave_replication_lag = 10s
causal_reads = local

[RW-Split-Listener]
type = listener
service = RW-Split-Service
protocol = MariaDBClient
port = 3306
```

Herstart MaxScale en controleer de status van servers en services met `maxctrl`. Voor gepland onderhoud voer je een gecontroleerde switchover uit zonder dataverlies.

```bash change
sudo systemctl restart maxscale
maxctrl list servers
maxctrl call command mariadbmon switchover MariaDB-Monitor db-node-02
```

## Voorbeeld

De uitvoer van `maxctrl list servers` laat direct zien welke node `Master` is, welke nodes `Slave` zijn en hoeveel verbindingen actief zijn.

```text output
┌────────────┬────────────┬──────┬─────────────┬─────────────────┬──────┐
│ Server     │ Address    │ Port │ Connections │ State           │ GTID │
├────────────┼────────────┼──────┼─────────────┼─────────────────┼──────┤
│ db-node-01 │ 10.20.4.11 │ 3306 │ 12          │ Master, Running │ 0-1-84210 │
├────────────┼────────────┼──────┼─────────────┼─────────────────┼──────┤
│ db-node-02 │ 10.20.4.12 │ 3306 │ 48          │ Slave, Running  │ 0-1-84210 │
├────────────┼────────────┼──────┼─────────────┼─────────────────┼──────┤
│ db-node-03 │ 10.20.4.13 │ 3306 │ 45          │ Slave, Running  │ 0-1-84210 │
└────────────┴────────────┴──────┴─────────────┴─────────────────┴──────┘
```

Door `causal_reads = local` wacht een leesquery binnen dezelfde sessie automatisch kort totdat de gekozen replica de eigen voorafgaande schrijfactie heeft bijgewerkt, zodat gebruikers geen verouderde data terugzien.

## Veelvoorkomende fouten

- `auto_failover = true` inschakelen zonder GTID-gebaseerde replicatie (`MASTER_USE_GTID=slave_pos`), waardoor automatische promotie van een replica wordt geblokkeerd.
- Het `maxscale_svc`-account geen `SELECT`-rechten geven op `mysql.user`, `mysql.db` en `mysql.tables_priv`, waardoor clientauthenticatie via MaxScale faalt.
- MaxScale zelf als single point of failure (1 instantie) inrichten zonder een tweede MaxScale-node met Keepalived/VIP of loadbalancer ervoor.
- `max_slave_replication_lag` te krap (bijv. `1s`) instellen bij een zware batchjob, waardoor alle leesqueries plots terugvallen op de primary en deze overbelasten.

## Controle achteraf

- Controleer met `maxctrl list services` en `maxctrl list monitors` dat alle componenten in status `Running` staan.
- Inspecteer `/var/log/maxscale/maxscale.log` op waarschuwingen rond ontbrekende privileges of GTID-afwijkingen.
- Test een geplande `switchover` in een acceptatieomgeving en bevestig dat applicaties daarna automatisch naar de nieuwe primary schrijven.

---
id: appdb-mysql-fulltext-index-ngram
title: Full-text zoeken in MySQL InnoDB met FULLTEXT-indexen en MATCH AGAINST
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Legt uit hoe je in MySQL InnoDB snelle full-text zoekopdrachten inricht met FULLTEXT-indexen, MATCH AGAINST-modi, stopwoorden en de ngram-parser.
kind: procedure
platform: MySQL / MariaDB
difficulty: gemiddeld
tech: [MySQL, InnoDB, Full-Text Search, SQL]
tags: [mysql, fulltext, match-against, ngram, innodb, zoeken, boolean-mode, indexen]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-mysql-online-ddl-instant-inplace, mysql-slow-query-pt-query-digest-optimalisatie, appdb-mysql-performance-schema-diagnose]
status: practice
errorcodes: []
source: MySQL Full-Text Search Functions | https://dev.mysql.com/doc/refman/8.4/en/fulltext-search.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zoekopdrachten met `WHERE omschrijving LIKE '%zoekterm%'` kunnen geen reguliere B-tree-index gebruiken en dwingen een trage volledige tabelscan af. Met InnoDB `FULLTEXT`-indexen en `MATCH (...) AGAINST (...)` voer je relevante tekstzoekopdrachten uit met lage latentie en rangschikking op relevantiescore.

## Werking en kernbegrippen

Een InnoDB `FULLTEXT`-index slaat een omgekeerde index (inverted index) op van individuele woorden (tokens) en de document-ID's waarin ze voorkomen. De standaard woord-parser splitst tekst op spaties en leestekens, negeert woorden korter dan `innodb_ft_min_token_size` (standaard `3` tekens) en filtert standaard Engelse stopwoorden uit.

Wanneer je wilt zoeken op deelwoorden, artikelcodes of talen zonder spaties (zoals CJK), gebruik je de ingebouwde `ngram`-parser (`WITH PARSER ngram`). Die splitst tekst in overlappende tekenreeksen van vaste lengte (`ngram_token_size`, standaard `2`), waardoor ook deelwoord-matches snel via de index worden gevonden.

| Zoekmodus / Parameter | Werking | Praktisch gebruik |
| --- | --- | --- |
| `IN NATURAL LANGUAGE MODE` | Standaardmodus; sorteert op TF-IDF relevantiescore | Algemene zoekbalk voor gebruikers |
| `IN BOOLEAN MODE` | Ondersteunt operatoren zoals `+verplicht`, `-uitsluiten`, `prefix*`, `"exacte zin"` | Geavanceerde filters en prefix-zoeken |
| `WITH QUERY EXPANSION` | Voert tweede zoekslag uit met relevante termen uit topresultaten | Korte zoektermen verrijken (kan ruis geven) |
| `innodb_ft_min_token_size` | Minimale woordlengte voor indexering (standaard `3`) | Verlaag naar `2` voor korte afkortingen zoals `IP` of `AD` |
| `WITH PARSER ngram` | Indexeert vaste karakter-ngrams in plaats van hele woorden | Deelwoorden, productcodes of talen zonder woordscheiding |

## Configuratie en commando's

Pas indien nodig de minimale tokenlengte en `ngram_token_size` aan in `my.cnf` vóórdat je de index bouwt (wijzigingen vereisen een herstart en herbouw van bestaande `FULLTEXT`-indexen).

```ini change
[mysqld]
innodb_ft_min_token_size = 2
ngram_token_size = 2
```

Maak een `FULLTEXT`-index aan op de zoekkolommen (of met `WITH PARSER ngram` voor deelwoordzoeken).

```sql admin
ALTER TABLE knowledge_articles
  ADD FULLTEXT INDEX ft_title_body (title, body);

-- Alternatief voor deelwoorden en artikelcodes
ALTER TABLE product_catalog
  ADD FULLTEXT INDEX ft_sku_desc_ngram (sku, description) WITH PARSER ngram;
```

Voer een zoekopdracht uit in `BOOLEAN MODE` met verplichte termen (`+`), uitgesloten termen (`-`) en prefix-matching (`*`), inclusief relevantiescore.

```sql safe
SELECT
  id,
  title,
  MATCH(title, body) AGAINST('+mysql +replicatie -myisam' IN BOOLEAN MODE) AS score
FROM knowledge_articles
WHERE MATCH(title, body) AGAINST('+mysql +replicatie -myisam' IN BOOLEAN MODE)
ORDER BY score DESC
LIMIT 10;
```

## Voorbeeld

Onderstaande uitvoer toont artikelen gerangschikt op berekende relevantiescore op basis van de `FULLTEXT`-index.

```text output
+------+---------------------------------------------------------+--------------------+
| id   | title                                                   | score              |
+------+---------------------------------------------------------+--------------------+
| 1042 | MySQL GTID-replicatie en failover inrichten             | 4.821409225463867  |
| 1088 | ProxySQL read/write-splitting met MySQL-replicatie      | 2.910384178161621  |
| 1019 | Binlog-retentie beheren op een MySQL-replicatieserver   | 1.4420185089111328 |
+------+---------------------------------------------------------+--------------------+
```

Met `EXPLAIN` op deze query zie je `type: fulltext` en `key: ft_title_body`, wat bevestigt dat InnoDB geen volledige tabelscan uitvoert.

## Veelvoorkomende fouten

- De kolommen in `MATCH(title, body)` niet exact laten overeenkomen met de kolommen in de `FULLTEXT`-index, wat direct faalt met `ERROR 1191 (HY000): Can't find FULLTEXT index matching the column list`.
- `innodb_ft_min_token_size` aanpassen in `my.cnf` zonder daarna de bestaande `FULLTEXT`-index opnieuw op te bouwen met `OPTIMIZE TABLE` of `DROP`/`ADD INDEX`.
- Op Nederlandstalige teksten de standaard Engelse stopwoordenlijst laten staan, waardoor woorden als `in`, `of`, `was` of `van` onverwacht gedrag geven (configureer zo nodig een eigen stopwoordtabel via `innodb_ft_user_stopword_table`).
- Vergeten dat een `ngram`-index aanzienlijk groter is op schijf en bij zeer korte zoektermen (`1` teken bij `ngram_token_size = 2`) geen resultaten oplevert.

## Controle achteraf

- Controleer met `EXPLAIN` op je zoekquery dat `type` gelijk is aan `fulltext` en de juiste `FULLTEXT`-index in `key` staat.
- Inspecteer via `SHOW VARIABLES WHERE Variable_name IN ('innodb_ft_min_token_size', 'ngram_token_size');` of de gewenste tokeninstellingen actief zijn.
- Controleer op schrijfintensieve tabellen de achtergrond-indexering en grootte van interne `FTS_`-hulptabellen via `information_schema.INNODB_TABLES`.
