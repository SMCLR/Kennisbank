---
id: postgresql-pgbouncer-connection-pooling
title: PostgreSQL connection pooling inrichten met PgBouncer
category: applicaties-databases
subcategory: postgresql
description: Configureer en beheer PgBouncer als lichtgewicht connection pooler voor PostgreSQL om geheugengebruik en verbindingspieken te beheersen.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [PostgreSQL, PgBouncer, Linux, systemd]
tags: [postgresql, pgbouncer, connection pooling, pool mode, transaction pooling, session pooling, max client conn, default pool size, database performance, linux]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [postgresql-psql-basis, postgresql-pg-stat-statements-trage-queries, database-replicatie-ha-concept, odbc-jdbc-connection-strings-beheer]
status: practice
errorcodes: []
source: PgBouncer Documentation | https://www.pgbouncer.org/config.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke directe clientverbinding in PostgreSQL start een eigen OS-proces (`postgres` backend) dat meerdere megabytes RAM verbruikt. Bij webapplicaties of microservices met honderden gelijktijdige verbindingen leidt dit tot hoog geheugengebruik en context-switching. Gebruik PgBouncer om duizenden inkomende applicatieverbindingen te bundelen naar een klein aantal herbruikbare PostgreSQL-serververbindingen.

## Pool modes en configuratie

PgBouncer ondersteunt drie modi die bepalen wanneer een serververbinding weer vrijkomt voor een andere client:

| Pool mode | Vrijgave moment | Geschikt voor | Beperkingen |
| :--- | :--- | :--- | :--- |
| `session` | Pas bij verbreken client-sessie | Legacy-apps die sessiestatus verwachten | Laagste schaalwinst; houdt serververbinding vast |
| `transaction` | Direct na elke `COMMIT` of `ROLLBACK` | Webapplicaties, REST API's, microservices | Geen sessie-instellingen (`SET`), `LISTEN/NOTIFY` of tijdelijke tabellen buiten transactie |
| `statement` | Na elk los SQL-statement | Alleen strikte autocommit-workloads | Meerdere statements in een transactie (`BEGIN` ... `COMMIT`) worden geweigerd |

> [!VERIFIEER] Vanaf PostgreSQL 14+ is `scram-sha-256` de standaard wachtwoordhash. Controleer of jouw PgBouncer-versie `auth_type = scram-sha-256` en `auth_query` volledig ondersteunt op jouw Linux-distributie.

Installeer PgBouncer op Debian of Ubuntu en pas `/etc/pgbouncer/pgbouncer.ini` aan:

```bash change admin
sudo apt update && sudo apt install -y pgbouncer
sudo systemctl enable pgbouncer
```

Configureer de kernsecties in `/etc/pgbouncer/pgbouncer.ini`:

```text change
[databases]
appdb = host=127.0.0.1 port=5432 dbname=appdb

[pgbouncer]
listen_addr = 10.20.10.15
listen_port = 6432
auth_type = scram-sha-256
auth_file = /etc/pgbouncer/userlist.txt
pool_mode = transaction
max_client_conn = 1000
default_pool_size = 25
reserve_pool_size = 5
reserve_pool_timeout = 3
admin_users = postgres
stats_users = monitoring
```

Genereer de wachtwoordhash vanuit PostgreSQL voor `/etc/pgbouncer/userlist.txt` (zorg voor bestandsrechten `0640` voor gebruiker `postgres`) en herlaad de service:

```bash change admin
sudo -u postgres psql -Atq -c "SELECT '\"' || rolname || '\" \"' || rolpassword || '\"' FROM pg_authid WHERE rolname = 'appuser';" | sudo tee -a /etc/pgbouncer/userlist.txt > /dev/null
sudo chown postgres:postgres /etc/pgbouncer/userlist.txt
sudo chmod 640 /etc/pgbouncer/userlist.txt
sudo systemctl reload pgbouncer
```

## Voorbeeld

Op databasehost `SRV-PG01.contoso.local` (`10.20.10.15`) verbindt de beheerder met de virtuele beheerdatabase `pgbouncer` op poort `6432` om actieve pools te inspecteren:

```bash safe
psql -h 10.20.10.15 -p 6432 -U postgres -d pgbouncer -c "SHOW POOLS;"
```

```text output
 database  |   user    | cl_active | cl_waiting | sv_active | sv_idle | sv_used | sv_tested | sv_login | maxwait | maxwait_us | pool_mode
-----------+-----------+-----------+------------+-----------+---------+---------+-----------+----------+---------+------------+-------------
 appdb     | appuser   |       142 |          0 |        18 |       7 |       0 |         0 |        0 |       0 |          0 | transaction
 pgbouncer | pgbouncer |         1 |          0 |         0 |       0 |       0 |         0 |        0 |       0 |          0 | statement
(2 rows)
```

Hier bedienen slechts 25 serververbindingen (`18` actief + `7` idle) probleemloos 142 actieve applicatieclients zonder wachtrij (`cl_waiting = 0`).

## Veelvoorkomende fouten

- **Named prepared statements in `transaction` mode:** Sommige ORM-drivers maken sessiegebonden prepared statements aan, wat leidt tot `prepared statement "..." already exists`. Schakel server-side prepared statements uit in de driver of gebruik PgBouncer 1.21+ met `max_prepared_statements` ingesteld groter dan `0`.
- **Som van pools overschrijdt `max_connections` in PostgreSQL:** Als meerdere databases en gebruikers elk `default_pool_size = 25` krijgen, kan het totaal alsnog boven `max_connections` (standaard `100`) uitkomen. Houd altijd ruimte vrij voor beheer en replicatie.
- **Verkeerde poort in de applicatie:** De applicatie blijft rechtstreeks met poort `5432` verbinden in plaats van PgBouncer-poort `6432`, waardoor pooling volledig wordt omzeild.
- **Onveilige rechten op `userlist.txt`:** Als het bestand wereldleesbaar (`0644`) staat, kunnen lokale OS-gebruikers SCRAM-verifiers of MD5-hashes uitlezen.

## Controle achteraf

Controleer zowel de PgBouncer-statistieken als het daadwerkelijke aantal geopende PostgreSQL-backends op de server:

```bash safe
psql -h 10.20.10.15 -p 6432 -U postgres -d pgbouncer -c "SHOW STATS_TOTALS;"
sudo -u postgres psql -c "SELECT state, count(*) FROM pg_stat_activity WHERE datname = 'appdb' GROUP BY state;"
```

Bevestig dat `cl_waiting` op `0` blijft tijdens piekbelasting en dat het aantal rijen in `pg_stat_activity` voor `appdb` binnen `default_pool_size + reserve_pool_size` blijft.
---
id: postgresql-partitionering-grote-tabellen
title: Grote tabellen partitioneren in PostgreSQL (declaratieve partitionering)
category: applicaties-databases
subcategory: postgresql
description: Splits grote groeitabellen zoals auditlogs en meetreeksen op met declaratieve partitionering voor sneller onderhoud en partition pruning.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, SQL]
tags: [postgresql, partitionering, declarative partitioning, partition by range, partition by list, partition pruning, detach partition, grote tabellen, archivering, vacuum]
wp: [B1-K1-W2, P2-K1-W1, P2-K2-W2]
related: [sql-transacties-indexen, sql-explain-query-performance, postgresql-psql-basis, postgresql-pg-stat-statements-trage-queries]
status: official
errorcodes: []
source: PostgreSQL Documentation Table Partitioning | https://www.postgresql.org/docs/current/ddl-partitioning.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer tabellen groeien naar tientallen miljoenen rijen of honderden gigabytes (zoals eventlogs, bestelhistorie of IoT-metingen), duren index-onderhoud, `VACUUM` en het verwijderen van oude data via `DELETE` steeds langer. Met declaratieve partitionering splits je een logische hoofdtabel fysiek op in kleinere kindtabellen (partities), zodat queries irrelevante partities overslaan (*partition pruning*) en oude periodes zonder tabelbloat kunnen worden losgekoppeld.

## Partitiestrategieen en SQL-opbouw

Kies de partitiemethode op basis van het filterpatroon in `WHERE`-clausules:

| Methode | SQL-clausule | Typisch gebruiksscenario | Aandachtspunt |
| :--- | :--- | :--- | :--- |
| **Range** | `PARTITION BY RANGE (kolom)` | Tijdreeksen per maand, kwartaal of jaar | Bovengrens (`TO`) is altijd **exclusief** |
| **List** | `PARTITION BY LIST (kolom)` | Vaste categorieen zoals landcode, regio of tenant-type | Nieuwe onbekende waarden belanden in `DEFAULT` of geven een fout |
| **Hash** | `PARTITION BY HASH (kolom)` | Gelijkmatige spreiding op klant-ID of sessie-UUID | Geen bereik-pruning mogelijk bij datumfilters |

> [!VERIFIEER] Een `PRIMARY KEY` of `UNIQUE`-constraint op een gepartitioneerde tabel MOET in PostgreSQL altijd alle kolommen van de partitiesleutel bevatten. Controleer of jouw applicatie-ORM samengestelde primaire sleutels ondersteunt.

Maak een gepartitioneerde tabel aan met maandpartities, een vangnetpartitie (`DEFAULT`) en een geindexeerde zoekkolom:

```sql change admin
CREATE TABLE audit_events (
    event_id        BIGINT GENERATED ALWAYS AS IDENTITY,
    created_at      TIMESTAMPTZ NOT NULL,
    hostname        TEXT NOT NULL,
    severity        TEXT NOT NULL,
    payload         JSONB,
    PRIMARY KEY (event_id, created_at)
) PARTITION BY RANGE (created_at);

CREATE TABLE audit_events_2026_11 PARTITION OF audit_events
    FOR VALUES FROM ('2026-11-01 00:00:00+00') TO ('2026-12-01 00:00:00+00');

CREATE TABLE audit_events_2026_12 PARTITION OF audit_events
    FOR VALUES FROM ('2026-12-01 00:00:00+00') TO ('2027-01-01 00:00:00+00');

CREATE TABLE audit_events_default PARTITION OF audit_events DEFAULT;

CREATE INDEX idx_audit_events_host_time ON audit_events (hostname, created_at);
```

Oude data archiveren doe je niet met een zware `DELETE`, maar door de partitie online los te koppelen en daarna eventueel te back-uppen of te droppen:

```sql change admin
ALTER TABLE audit_events DETACH PARTITION audit_events_2026_11 CONCURRENTLY;
-- Na export met pg_dump kan de losse tabel direct worden verwijderd:
DROP TABLE audit_events_2026_11;
```

## Voorbeeld

Op database `opsdb` op `SRV-PG01.contoso.local` controleert de DBA met `EXPLAIN` of PostgreSQL bij een query over december 2026 alleen de relevante maandpartitie scant:

```sql safe
EXPLAIN (COSTS OFF)
SELECT event_id, severity
FROM audit_events
WHERE hostname = 'SRV-WEB02.contoso.local'
  AND created_at >= '2026-12-05 00:00:00+00'
  AND created_at <  '2026-12-06 00:00:00+00';
```

```text output
                                                  QUERY PLAN
---------------------------------------------------------------------------------------------------------------
 Index Scan using audit_events_2026_12_hostname_created_at_idx on audit_events_2026_12 audit_events
   Index Cond: ((hostname = 'SRV-WEB02.contoso.local'::text) AND (created_at >= '2026-12-05 00:00:00+00'::timestamptz) AND (created_at < '2026-12-06 00:00:00+00'::timestamptz))
(2 rows)
```

De partities `audit_events_2026_11` en `audit_events_default` zijn door *partition pruning* volledig weggelaten uit het uitvoeringsplan.

## Veelvoorkomende fouten

- **Toekomstige partities vergeten aan te maken:** Zonder automatisering (zoals `pg_partman` of een cronjob) falen `INSERT`-statements op de eerste dag van de nieuwe maand, of stromen alle nieuwe rijen ongemerkt in de `DEFAULT`-partitie.
- **Volle `DEFAULT`-partitie blokkeert nieuwe partities:** Zodra `audit_events_default` al rijen voor januari 2027 bevat, weigert PostgreSQL `CREATE TABLE ... PARTITION OF` voor januari 2027 totdat die rijen eerst uit `DEFAULT` zijn verplaatst.
- **Te veel kleine partities aanmaken:** Duizenden dagpartities verhogen de query-plannertijd en het geheugengebruik per sessie aanzienlijk; kies meestal maand- of kwartaalpartities.
- **Queries zonder partitiesleutel in de `WHERE`-clausule:** Een zoekopdracht op alleen `event_id` moet alsnog **elke** partitie afzonderlijk doorzoeken.

## Controle achteraf

Verifieer de gekoppelde partities, hun grenzen en of `enable_partition_pruning` actief staat:

```sql safe
SHOW enable_partition_pruning;

SELECT inhrelid::regclass AS partitie,
       pg_get_expr(c.relpartbound, c.oid) AS bereik,
       pg_size_pretty(pg_total_relation_size(c.oid)) AS omvang
FROM pg_inherits i
JOIN pg_class c ON c.oid = i.inhrelid
WHERE i.inhparent = 'audit_events'::regclass
ORDER BY partitie;
```
---
id: postgresql-pg-stat-statements-trage-queries
title: Trage queries opsporen in PostgreSQL met pg_stat_statements
category: applicaties-databases
subcategory: postgresql
description: Activeer en bevraag de extensie pg_stat_statements om trage, veelvoorkomende of I/O-intensieve SQL-queries in PostgreSQL gericht te analyseren.
kind: troubleshooting
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, SQL, Linux]
tags: [postgresql, pg_stat_statements, trage queries, slow query, query performance, shared_preload_libraries, total_exec_time, mean_exec_time, buffer hits, troubleshooting]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W2]
related: [sql-explain-query-performance, postgresql-psql-basis, postgresql-pgbouncer-connection-pooling, postgresql-partitionering-grote-tabellen]
status: official
errorcodes: []
source: PostgreSQL Documentation pg_stat_statements | https://www.postgresql.org/docs/current/pgstatstatements.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een trage database wordt zelden alleen veroorzaakt door die ene query van 30 seconden; minstens zo vaak gaat het om een query van 40 milliseconden die vijfhonderd keer per seconde draait. De standaardextensie `pg_stat_statements` normaliseert uitgevoerde SQL-statements en houdt cumulatieve uitvoeringstijd, aantallen aanroepen en buffer-I/O bij in gedeeld geheugen, zodat je knelpunten feitelijk kunt rangschikken.

## Extensie activeren en kolommen interpreteren

Omdat `pg_stat_statements` gedeeld geheugen reserveert bij het opstarten, moet de bibliotheek in `postgresql.conf` onder `shared_preload_libraries` staan (dit vereist een eenmalige PostgreSQL-herstart).

> [!VERIFIEER] In PostgreSQL 13 en nieuwer heten de tijdskolommen `total_exec_time` en `mean_exec_time`. In PostgreSQL 12 en ouder heetten deze `total_time` en `mean_time`. Controleer de serverversie met `SELECT version();`.

Belangrijkste meetwaarden in de view `pg_stat_statements`:

| Kolom | Betekenis | Diagnosewaarde |
| :--- | :--- | :--- |
| `calls` | Aantal uitvoeringen sinds laatste reset | Ontdekt N+1-querypatronen vanuit ORM-frameworks |
| `total_exec_time` | Totale uitvoeringstijd in milliseconden | Beste indicator voor totale CPU- en DB-belasting |
| `mean_exec_time` | Gemiddelde tijd per uitvoering (ms) | Wijst individueel trage rapportages of ontbrekende indexen aan |
| `rows` | Totaal aantal geretourneerde of gewijzigde rijen | Hoog aantal rijen bij lage behoefte duidt op ontbrekende `LIMIT` |
| `shared_blks_hit` / `read` | Blokken uit RAM-cache versus vanaf schijf/OS | Veel `read` t.o.v. `hit` wijst op volle scans of te krappe `shared_buffers` |

Pas de configuratie aan en maak de extensie aan in de doeldatabase:

```sql change admin
ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements';
ALTER SYSTEM SET pg_stat_statements.track = 'top';
ALTER SYSTEM SET compute_query_id = 'on';
```

Herstart PostgreSQL tijdens een onderhoudsvenster en activeer de extensie:

```bash change admin
sudo systemctl restart postgresql
sudo -u postgres psql -d appdb -c "CREATE EXTENSION IF NOT EXISTS pg_stat_statements;"
```

Vraag daarna de top 5 zwaarste queries op basis van totale uitvoeringstijd op:

```sql safe
SELECT calls,
       ROUND(total_exec_time::numeric, 1) AS total_ms,
       ROUND(mean_exec_time::numeric, 2) AS mean_ms,
       rows,
       ROUND(100.0 * shared_blks_hit / NULLIF(shared_blks_hit + shared_blks_read, 0), 1) AS hit_pct,
       LEFT(query, 85) AS query_snippet
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 5;
```

## Voorbeeld

Na klachten over hoge CPU-load op `SRV-PG01.contoso.local` (`10.20.10.15`) voert de beheerder bovenstaande analysequery uit op database `appdb`:

```text output
 calls  | total_ms  | mean_ms |  rows   | hit_pct |                                     query_snippet
--------+-----------+---------+---------+---------+---------------------------------------------------------------------------------------
 184520 | 4982040.0 |   27.00 |  184520 |    64.2 | SELECT id, status, customer_email FROM orders WHERE LOWER(customer_email) = LOWER($1)
   1240 |  142600.5 |  115.00 |   62000 |    99.1 | SELECT o.id, i.sku FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.crea
  95100 |   38040.2 |    0.40 |   95100 |   100.0 | SELECT session_data FROM user_sessions WHERE session_token = $1
(3 rows)
```

De bovenste query verbruikt bijna 5.000 seconden cumulatieve uitvoeringstijd en heeft een lage cache-hitratio (`64.2%`), omdat `LOWER(customer_email)` een standaard index op `customer_email` onbruikbaar maakt. Een expressie-index op `LOWER(customer_email)` lost het knelpunt direct op.

## Veelvoorkomende fouten

- **Alleen `CREATE EXTENSION` uitvoeren zonder `shared_preload_libraries`:** De extensie wordt dan wel aangemaakt, maar queries geven `ERROR: pg_stat_statements must be loaded via shared_preload_libraries`.
- **Uitsluitend sorteren op `mean_exec_time`:** Een nachtelijke rapportagequery die 1 keer 8 seconden draait lijkt dan erger dan een API-query die elke minuut duizend keer 30 ms kost.
- **Statistieken nooit resetten na optimalisatie:** Oude piekcijfers blijven bovenaan staan waardoor je het effect van een nieuwe index niet zuiver meet. Gebruik `SELECT pg_stat_statements_reset();` bewust na een wijziging.
- **Onvoldoende rechten voor niet-superusers:** Gewone monitoring-accounts zien in `pg_stat_statements` zonder de rol `pg_read_all_stats` de querytekst van andere gebruikers als `<insufficient privilege>`.

## Controle achteraf

Controleer na het aanleggen van een index en het resetten van de tellers of `mean_exec_time` en `shared_blks_read` voor dezelfde `queryid` structureel zijn gedaald:

```sql safe
SELECT queryid, calls, ROUND(mean_exec_time::numeric, 2) AS mean_ms, shared_blks_read
FROM pg_stat_statements
WHERE query ILIKE '%customer_email%'
ORDER BY total_exec_time DESC;
```
---
id: mysql-mariadb-gebruikers-backup-mysqldump-mariabackup
title: MySQL en MariaDB gebruikersbeheer en back-ups met mysqldump en Mariabackup
category: applicaties-databases
subcategory: mysql-mariadb
description: Richt least-privilege databasegebruikers in en maak consistente logische of fysieke back-ups met mysqldump en mariabackup op MySQL en MariaDB.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [MySQL, MariaDB, Linux, SQL]
tags: [mysql, mariadb, mysqldump, mariabackup, mariadb-backup, gebruikersbeheer, grant, least privilege, single-transaction, hot backup, restore]
wp: [B1-K1-W2, B1-K1-W3, B1-K3-W1]
related: [mysql-mariadb-installatie-beheer-cli, postgresql-back-up-pg-dump-restore, database-replicatie-ha-concept, sql-transacties-indexen]
status: practice
errorcodes: []
source: MariaDB Documentation Backup and Restore Overview | https://mariadb.com/kb/en/backup-and-restore-overview/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor veilige productieomgevingen in MySQL en MariaDB combineer je twee basismaatregelen: strikte scheiding tussen applicatie- en back-upaccounts (*least privilege*) en betrouwbare, consistente back-ups zonder schrijfacties op InnoDB-tabellen te blokkeren. Afhankelijk van de databaseomvang kies je tussen logische dumps (`mysqldump`) of fysieke hot-backups (`mariabackup` / `mariadb-backup`).

## Logische versus fysieke back-ups en rechtenmodel

Kies het juiste back-uptool op basis van databasegrootte en hersteltijd (RTO):

| Eigenschap | `mysqldump` / `mariadb-dump` | `mariabackup` / `mariadb-backup` |
| :--- | :--- | :--- |
| **Type back-up** | Logisch (SQL-statements) | Fysiek (kopie van InnoDB-databestanden + redo-log) |
| **Ideale omvang** | Klein tot middelgroot (tot enkele tientallen GB) | Middelgroot tot zeer groot (tientallen GB tot multi-TB) |
| **Restore-snelheid** | Traag (alle SQL en indexen worden opnieuw opgebouwd) | Snel (`--copy-back` plaatst bestanden direct terug) |
| **Granulariteit** | Eenvoudig 1 losse tabel of database herstellen | Primair gericht op volledige instance-restore |

> [!VERIFIEER] In MariaDB 10.5+ zijn de vereiste back-upprivileges gewijzigd (`BINLOG MONITOR` vervangt `REPLICATION CLIENT` voor `mariabackup`) en vanaf MariaDB 11.0 heet het commando bij voorkeur `mariadb-backup`. Op MySQL 8.0+ gebruik je voor fysieke hot-backups Percona XtraBackup of MySQL Enterprise Backup.

Maak eerst gescheiden accounts aan voor de webapplicatie (vanaf webserver `10.20.10.25`) en voor de lokale back-uptaak op de databaseserver zelf:

```sql change admin
-- Applicatiegebruiker: alleen CRUD op 1 specifieke database vanaf de appserver
CREATE USER 'shop_app'@'10.20.10.25' IDENTIFIED BY 'SterkAppWachtwoord!2026';
GRANT SELECT, INSERT, UPDATE, DELETE ON webshop_prod.* TO 'shop_app'@'10.20.10.25';

-- Lokale back-upgebruiker op MariaDB 10.5+ voor logische en fysieke back-ups
CREATE USER 'backup_svc'@'localhost' IDENTIFIED BY 'SterkBackupWachtwoord!2026';
GRANT SELECT, SHOW VIEW, TRIGGER, LOCK TABLES, EVENT, RELOAD, PROCESS, BINLOG MONITOR ON *.* TO 'backup_svc'@'localhost';
FLUSH PRIVILEGES;
```

Maak een consistente logische InnoDB-back-up zonder tabelvergrendeling met `--single-transaction`:

```bash change admin
mysqldump --defaults-extra-file=/etc/mysql/backup.cnf \
  --single-transaction --routines --triggers --events \
  --databases webshop_prod | gzip > /var/backups/mysql/webshop_prod_2026-12-01.sql.gz
```

Maak op MariaDB een fysieke hot-backup en bereid deze direct voor (`--prepare` past uncommitted transacties uit de redo-log consistent toe):

```bash change admin
mariabackup --defaults-extra-file=/etc/mysql/backup.cnf \
  --backup --target-dir=/var/backups/mariabackup/full_2026-12-01
mariabackup --prepare --target-dir=/var/backups/mariabackup/full_2026-12-01
```

## Voorbeeld

Op `SRV-MDB01.contoso.local` (`10.20.10.18`) controleert de beheerder de toegekende rechten van het applicatieaccount en het eindresultaat van `--prepare`:

```bash safe
mariadb -u root -e "SHOW GRANTS FOR 'shop_app'@'10.20.10.25';"
tail -n 3 /var/log/mariabackup_prepare.log
```

```text output
+-------------------------------------------------------------------------------+
| Grants for shop_app@10.20.10.25                                               |
+-------------------------------------------------------------------------------+
| GRANT USAGE ON *.* TO `shop_app`@`10.20.10.25`                                |
| GRANT SELECT, INSERT, UPDATE, DELETE ON `webshop_prod`.* TO `shop_app`@`10.20.10.25` |
+-------------------------------------------------------------------------------+
[00] 2026-12-01 22:15:41 Shutdown completed; log sequence number 849201442
[00] 2026-12-01 22:15:41 completed OK!
```

De melding `completed OK!` bevestigt dat de fysieke back-up intern consistent is gemaakt.

## Veelvoorkomende fouten

- **Gebruik van `'gebruiker'@'%'` met `GRANT ALL PRIVILEGES`:** Bij een gecompromitteerde webapplicatie kan een aanvaller vanaf elk subnet tabellen droppen (`DROP`) of andere databases lezen.
- **Wachtwoord zichtbaar op de commandoregel (`-pGeheim`):** Andere lokale processen kunnen argumenten in `ps aux` meelezen. Sla inloggegevens met `chmod 600` op in `/etc/mysql/backup.cnf`.
- **`mysqldump` zonder `--single-transaction` op InnoDB:** Standaard plaatst `mysqldump` dan read-locks op tabellen, waardoor de productieapplicatie tijdens de back-up vastloopt op schrijfqueries.
- **Fysieke back-up terugzetten zonder `--prepare`:** Een ruwe `--backup`-map bevat nog openstaande wijzigingen in `ib_logfile0`; zonder `--prepare` weigert MariaDB na `--copy-back` op te starten of raakt data corrupt.

## Controle achteraf

Test niet alleen of het bestand bestaat, maar verifieer de integriteit van de dump en doe periodiek een proefrestore naar een testschema:

```bash safe
gzip -t /var/backups/mysql/webshop_prod_2026-12-01.sql.gz && echo "Gzip archief intact"
zcat /var/backups/mysql/webshop_prod_2026-12-01.sql.gz | tail -n 5
```

Controleer of onderaan de logische dump de regel `-- Dump completed on ...` aanwezig is.
---
id: sql-server-index-fragmentatie-statistieken
title: SQL Server indexfragmentatie en statistieken onderhouden
category: applicaties-databases
subcategory: sql-server
description: Meet logische indexfragmentatie en verouderde kolomstatistieken in Microsoft SQL Server en voer gericht REORGANIZE, REBUILD of UPDATE STATISTICS uit.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [SQL Server, T-SQL]
tags: [sql server, index fragmentatie, sys.dm_db_index_physical_stats, index reorganize, index rebuild, update statistics, query optimizer, fillfactor, onderhoud, t-sql]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W2]
related: [sql-transacties-indexen, sql-explain-query-performance, sqlcmd-sql-server-beheer, sql-server-permissions-schemas-principals]
status: practice
errorcodes: []
source: Microsoft Learn Optimize index maintenance to improve query performance | https://learn.microsoft.com/en-us/sql/relational-databases/indexes/reorganize-and-rebuild-indexes | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door voortdurende `INSERT`-, `UPDATE`- en `DELETE`-acties treden in SQL Server *page splits* op en raken statistieken over de dataverdeling verouderd. Vooral bij verouderde statistieken kiest de Query Optimizer verkeerde uitvoeringsplannen (bijvoorbeeld een Nested Loop waar een Hash Join nodig is). Gericht index- en statistiekonderhoud herstelt paginadichtheid en houdt kardinaliteitsschattingen accuraat zonder onnodige transactiellog-groei.

## Drempelwaarden en keuzematrix

Gebruik voor grotere tabellen (minstens `1000` pagina's, circa 8 MB) deze gangbare richtlijnen (zoals ook toegepast in Ola Hallengren Maintenance Solution):

| Fragmentatie (`avg_fragmentation_in_percent`) | Aanbevolen actie | T-SQL opdracht | Impact op productie |
| :--- | :--- | :--- | :--- |
| Kleiner dan `5%` (of minder dan 1000 pagina's) | Geen indexactie; controleer wel statistieken | `UPDATE STATISTICS ...` (indien gewijzigd) | Minimaal; voorkomt zinloze I/O |
| Tussen `5%` en `30%` | Lichtgewicht defragmentatie van bladpagina's | `ALTER INDEX ... REORGANIZE` | Altijd online; werkt *execution plans* en statistieken **niet** automatisch bij |
| Groter dan `30%` | Volledige heropbouw van de index | `ALTER INDEX ... REBUILD` | Werkt indexstatistieken automatisch mee bij (`FULLSCAN` bij offline rebuild); zwaar voor transactielog |

> [!VERIFIEER] De optie `ALTER INDEX ... REBUILD WITH (ONLINE = ON)` is voor reguliere rowstore-indexen alleen beschikbaar in SQL Server **Enterprise** (en Developer/Evaluation), niet in SQL Server Standard Edition. In Standard Edition blokkeert een `REBUILD` gelijktijdige schrijfacties op de tabel.

Meet de fragmentatie van indexen groter dan 1000 pagina's in de huidige database met de DMV `sys.dm_db_index_physical_stats`:

```sql safe
SELECT s.name AS schema_naam,
       t.name AS tabel_naam,
       i.name AS index_naam,
       ips.page_count,
       ROUND(ips.avg_fragmentation_in_percent, 1) AS frag_pct,
       ROUND(ips.avg_page_space_used_in_percent, 1) AS page_density_pct
FROM sys.dm_db_index_physical_stats(DB_ID(), NULL, NULL, NULL, 'LIMITED') AS ips
JOIN sys.tables AS t ON ips.object_id = t.object_id
JOIN sys.schemas AS s ON t.schema_id = s.schema_id
JOIN sys.indexes AS i ON ips.object_id = i.object_id AND ips.index_id = i.index_id
WHERE ips.index_id > 0
  AND ips.page_count >= 1000
ORDER BY ips.avg_fragmentation_in_percent DESC;
```

Voer gericht onderhoud uit op basis van het meetresultaat en werk gewijzigde statistieken bij:

```sql change admin
-- Bij matige fragmentatie (5-30%): online defragmenteren + statistieken los bijwerken
ALTER INDEX IX_Orders_OrderDate ON dbo.Orders REORGANIZE;
UPDATE STATISTICS dbo.Orders IX_Orders_OrderDate;

-- Bij zware fragmentatie (>30%) in onderhoudsvenster:
ALTER INDEX IX_InvoiceLines_ProductID ON dbo.InvoiceLines
REBUILD WITH (SORT_IN_TEMPDB = ON);
```

## Voorbeeld

Op `SRV-SQL01.contoso.local` (`10.20.10.20`) inspecteert de DBA database `ERP_Prod` voorafgaand aan het wekelijkse onderhoudsvenster:

```text output
schema_naam  tabel_naam    index_naam                 page_count  frag_pct  page_density_pct
-----------  ------------  -------------------------  ----------  --------  ----------------
dbo          InvoiceLines  IX_InvoiceLines_ProductID       48210      44.8              61.2
dbo          Orders        IX_Orders_OrderDate             15940      16.4              83.5
dbo          Customers     PK_Customers                     3120       2.1              96.8
```

Alleen `IX_InvoiceLines_ProductID` krijgt een `REBUILD` tijdens het onderhoudsvenster; `IX_Orders_OrderDate` wordt overdag veilig bijgewerkt met `REORGANIZE` gevolgd door `UPDATE STATISTICS`, en `PK_Customers` blijft ongemoeid.

## Veelvoorkomende fouten

- **Elke nacht blind alle indexen rebuilden:** Dit veroorzaakt enorme transactielog-groei, vertraagt Always On-replicatie en slijt kleine tabellen onder 1000 pagina's zonder meetbare snelheidswinst.
- **Denken dat `REORGANIZE` ook statistieken ververst:** In tegenstelling tot `REBUILD` werkt `REORGANIZE` geen kolom- of indexstatistieken bij; voer daarom apart `UPDATE STATISTICS` of `sp_updatestats` uit.
- **`DETAILED` scanmodus draaien op drukke productietabellen:** De modus `'DETAILED'` leest ook alle bladpagina's fysiek in en veroorzaakt hoge schijf-I/O; gebruik standaard `'LIMITED'` voor fragmentatiemetingen.
- **Te lage `FILLFACTOR` globaal instellen:** Een serverbrede `FILLFACTOR = 70` laat 30% van elke datapagina én elke RAM-bufferpagina leeg, waardoor het geheugenverbruik van de Buffer Pool fors oploopt.

## Controle achteraf

Controleer na het onderhoud de laatste bijwerkdatum en het aantal gewijzigde rijen (`modification_counter`) van de statistieken:

```sql safe
SELECT s.name AS stat_naam,
       sp.last_updated,
       sp.rows,
       sp.rows_sampled,
       sp.modification_counter
FROM sys.stats AS s
CROSS APPLY sys.dm_db_stats_properties(s.object_id, s.stats_id) AS sp
WHERE s.object_id = OBJECT_ID('dbo.Orders');
```
---
id: sql-server-permissions-schemas-principals
title: SQL Server rechtenbeheer met logins, users, rollen en schema's
category: applicaties-databases
subcategory: sql-server
description: Richt gelaagd rechtenbeheer in Microsoft SQL Server in met server logins, database users, aangepaste databaserollen en schema-autorisatie.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [SQL Server, Active Directory, T-SQL]
tags: [sql server, permissions, principals, securables, logins, database users, schemas, custom database role, grant, deny, revoke, least privilege, active directory]
wp: [B1-K1-W2, B1-K1-W3, P2-K1-W1]
related: [sqlcmd-sql-server-beheer, sql-server-index-fragmentatie-statistieken, odbc-jdbc-connection-strings-beheer, mysql-mariadb-gebruikers-backup-mysqldump-mariabackup]
status: official
errorcodes: []
source: Microsoft Learn Principals and Permissions Database Engine | https://learn.microsoft.com/en-us/sql/relational-databases/security/permissions-database-engine | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Microsoft SQL Server zijn authenticatie (wie mag inloggen op de instance) en autorisatie (wat mag iemand doen binnen een specifieke database) strikt van elkaar gescheiden. Door rechten nooit op individuele personen of losse tabellen uit te delen, maar via Active Directory-groepen, eigen databaserollen en SQL-schema's te werken, voorkom je rechtenwildgroei en vereenvoudig je audits.

## Architectuur van principals, securables en rechten

SQL Server beoordeelt toegang langs drie bouwstenen: **Principals** (identiteiten), **Securables** (objecten zoals servers, databases, schema's en tabellen) en **Permissions** (`GRANT`, `REVOKE`, `DENY`).

| Niveau / Begrip | Wat het doet | Best practice in productie |
| :--- | :--- | :--- |
| **Server Login** (`master`) | Regelt toegang tot de SQL Server-instance | Gebruik Windows/AD-groepen (`CONTOSO\GRP-SQL-Finance`) of gMSA in plaats van SQL-logins |
| **Database User** (per DB) | Koppelt een Server Login aan 1 database | Geef dezelfde naam als de login; vermijd weesgebruikers (*orphaned users*) bij restores |
| **Database Role** | Groepeert machtigingen binnen een database | Maak taakgerichte rollen (`role_finance_rw`) i.p.v. standaard `db_owner` toe te kennen |
| **Schema** (`sales`, `hr`) | Logische container en beveiligingsgrens voor tabellen/views | Ken rechten toe op `SCHEMA::sales` in plaats van op 80 losse tabellen |
| **`DENY` vs `REVOKE`** | `REVOKE` trekt een toekenning in; `DENY` blokkeert actief | `DENY` wint bijna altijd van `GRANT` (behalve bij lidmaatschap van `sysadmin`) |

> [!VERIFIEER] Bij Azure SQL Database en *Contained Databases* werken gebruikers zonder klassieke instance-login in `master` (`CREATE USER ... WITH PASSWORD` of Microsoft Entra-groepen direct op databaseniveau). Controleer welk deploymentmodel in gebruik is.

Richt een volledige least-privilege keten in voor een AD-groep en een nieuw schema `billing`:

```sql change admin
USE [master];
GO
CREATE LOGIN [CONTOSO\GRP-App-Billing] FROM WINDOWS WITH DEFAULT_DATABASE = [ERP_Prod];
GO

USE [ERP_Prod];
GO
-- Schema aanmaken met db_owner als eigenaar voor intacte ownership chaining
CREATE SCHEMA [billing] AUTHORIZATION [dbo];
GO

-- Aangepaste rol met rechten op schemaniveau + expliciete DENY op gevoelige tabel
CREATE ROLE [role_billing_operator];
GRANT SELECT, INSERT, UPDATE ON SCHEMA::[billing] TO [role_billing_operator];
GRANT EXECUTE ON SCHEMA::[billing] TO [role_billing_operator];
DENY SELECT ON OBJECT::[billing].[CreditCardTokens] TO [role_billing_operator];

-- AD-groep koppelen als database user en toevoegen aan de rol
CREATE USER [CONTOSO\GRP-App-Billing] FOR LOGIN [CONTOSO\GRP-App-Billing]
    WITH DEFAULT_SCHEMA = [billing];
ALTER ROLE [role_billing_operator] ADD MEMBER [CONTOSO\GRP-App-Billing];
GO
```

## Voorbeeld

Op `SRV-SQL01.contoso.local` (`10.20.10.20`) controleert de beheerder het rechtenoverzicht van de rol `role_billing_operator` in `ERP_Prod`:

```sql safe
SELECT dp.name AS principal_naam,
       perm.state_desc AS actie,
       perm.permission_name AS recht,
       perm.class_desc AS niveau,
       COALESCE(OBJECT_NAME(perm.major_id), SCHEMA_NAME(perm.major_id)) AS doel_object
FROM sys.database_permissions AS perm
JOIN sys.database_principals AS dp ON perm.grantee_principal_id = dp.principal_id
WHERE dp.name = 'role_billing_operator'
ORDER BY perm.state_desc, perm.permission_name;
```

```text output
principal_naam         actie  recht    niveau            doel_object
---------------------  -----  -------  ----------------  ----------------
role_billing_operator  DENY   SELECT   OBJECT_OR_COLUMN  CreditCardTokens
role_billing_operator  GRANT  EXECUTE  SCHEMA            billing
role_billing_operator  GRANT  INSERT   SCHEMA            billing
role_billing_operator  GRANT  SELECT   SCHEMA            billing
role_billing_operator  GRANT  UPDATE   SCHEMA            billing
```

Leden van `CONTOSO\GRP-App-Billing` mogen alle tabellen en stored procedures in schema `billing` gebruiken, maar krijgen direct toegang geweigerd bij `SELECT` op `billing.CreditCardTokens` en kunnen geen enkele rij verwijderen (`DELETE` ontbreekt).

## Veelvoorkomende fouten

- **Applicatieaccounts toevoegen aan `db_owner` of `sysadmin`:** Een SQL-injectie geeft de aanvaller dan direct het recht om tabellen te droppen, back-ups weg te schrijven of `xp_cmdshell` te activeren.
- **Gebruik van `db_denydatareader` om enkele tabellen af te schermen:** Deze vaste rol plaatst een databasebrede `DENY SELECT`, waardoor zelfs een latere expliciete `GRANT SELECT` op een toegestane tabel geblokkeerd blijft.
- **Orphaned SQL-logins na database-restore op een tweede server:** Een SQL-login heeft per server een unieke `SID` in `master`; na restore op `SRV-SQL02` klopt de koppeling niet meer totdat je `ALTER USER ... WITH LOGIN = ...` uitvoert (bij AD-accounts treedt dit probleem niet op omdat de AD-SID gelijk blijft).
- **Gebruikers eigenaar maken van een schema (`AUTHORIZATION [jan]`):** Bij uitdiensttreding kan databasegebruiker `jan` niet worden verwijderd zolang hij eigenaar is van een schema; gebruik standaard `AUTHORIZATION [dbo]`.

## Controle achteraf

Test de effectieve rechten van een gebruiker of groep veilig vanuit een beheersessie met `EXECUTE AS` en `fn_my_permissions`, zonder het wachtwoord van de gebruiker nodig te hebben:

```sql safe
EXECUTE AS LOGIN = 'CONTOSO\GRP-App-Billing';
SELECT permission_name, subentity_name FROM fn_my_permissions('billing.Invoices', 'OBJECT');
SELECT permission_name, subentity_name FROM fn_my_permissions('billing.CreditCardTokens', 'OBJECT');
REVERT;
```

Bevestig dat `SELECT` wel verschijnt bij `billing.Invoices`, maar afwezig is bij `billing.CreditCardTokens`, en vergeet `REVERT;` niet om terug te keren naar je eigen beheercontext.
