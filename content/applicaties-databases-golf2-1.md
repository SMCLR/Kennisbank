---
id: database-acid-isolatieniveaus-read-committed-serializable
title: ACID-eigenschappen en SQL-isolatieniveaus (Read Committed tot Serializable)
category: applicaties-databases
subcategory: Databasetheorie & Transacties
description: Legt uit hoe ACID-eigenschappen en SQL-isolatieniveaus gelijktijdige transacties veilig houden en leesafwijkingen voorkomen.
kind: concept
platform: Platformonafhankelijk (PostgreSQL, SQL Server, MySQL/MariaDB)
difficulty: gemiddeld
tech: [PostgreSQL, SQL Server, MySQL, MariaDB]
tags: [acid, transacties, isolatieniveau, read committed, repeatable read, serializable, dirty read, phantom read, locking, mvcc, concurrency, database]
wp: [B1-K1-W2, P2-K1-W2]
related: [sql-transacties-indexen, sql-explain-query-performance, postgresql-psql-basis, database-read-replicas-rapportagebelasting]
status: general
errorcodes: []
source: PostgreSQL Transaction Isolation Documentation | https://www.postgresql.org/docs/current/transaction-iso.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentie wanneer meerdere gebruikers of applicaties tegelijk dezelfde tabellen lezen en bijwerken. Met de juiste keuze voor transacties en isolatieniveaus voorkom je verminkte voorraadstanden, dubbele boekingen en onverwachte deadlocks in productieomgevingen.

## ACID-eigenschappen in het kort

Elke relationele database garandeert betrouwbare wijzigingen via vier kernprincipes:

| Eigenschap | Betekenis | Praktijkvoorbeeld |
| --- | --- | --- |
| Atomicity | Alles slaagt of alles wordt teruggedraaid (`ROLLBACK`) | Overschrijving: afboeking en bijboeking slagen samen of geen van beide |
| Consistency | Data voldoet altijd aan constraints en relaties | Saldo mag niet onder kredietlimiet komen door een `CHECK`-constraint |
| Isolation | Gelijktijdige transacties verstoren elkaar niet zichtbaar | Twee magazijnmedewerkers zien geen half-afgeronde orderupdate |
| Durability | Na een `COMMIT` blijft data bewaard, ook na stroomuitval | Wijzigingen staan in het Write-Ahead Log (WAL) op schijf |

## Overzicht van SQL-isolatieniveaus

Een strenger isolatieniveau voorkomt meer leesafwijkingen, maar vraagt meestal meer locking of extra retry-logica in de applicatie.

| Isolatieniveau | Dirty Read | Non-Repeatable Read | Phantom Read | Standaard bij |
| --- | --- | --- | --- | --- |
| Read Uncommitted | Mogelijk | Mogelijk | Mogelijk | Zelden (handmatig voor ruwe tellingen) |
| Read Committed | Voorkomen | Mogelijk | Mogelijk | PostgreSQL, SQL Server, Oracle |
| Repeatable Read | Voorkomen | Voorkomen | Engine-afhankelijk | MySQL/MariaDB (InnoDB) |
| Serializable | Voorkomen | Voorkomen | Voorkomen | Financiële of voorraadkritische transacties |

> [!VERIFIEER] Exacte implementatie verschilt per DBMS: PostgreSQL behandelt `Read Uncommitted` intern als `Read Committed` en voorkomt phantom reads al op `Repeatable Read` via MVCC (Multi-Version Concurrency Control). In SQL Server bepaalt de database-optie `READ_COMMITTED_SNAPSHOT` of lezers schrijvers blokkeren.

## Isolatieniveau instellen en testen

In PostgreSQL kun je het isolatieniveau per transactie instellen zonder de hele server aan te passen:

```sql change
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ;

SELECT voorraad
FROM magazijn_artikelen
WHERE artikel_id = 402;

UPDATE magazijn_artikelen
SET voorraad = voorraad - 1
WHERE artikel_id = 402 AND voorraad >= 1;

COMMIT;
```

Voor kritische boekingen op `SERIALIZABLE` moet de applicatie een serialisatiefout (`SQLSTATE 40001`) opvangen en de transactie opnieuw proberen. Controleer op PostgreSQL eerst het actieve standaardniveau:

```sql safe
SHOW default_transaction_isolation;
SHOW transaction_isolation;
```

## Voorbeeld

Op databasehost `SRV-DB01.contoso.local` (`10.20.10.5`) verwerken twee kassa-sessies tegelijk een voorraadboeking onder `SERIALIZABLE`. Sessie 2 krijgt een gecontroleerde serialisatiefout in plaats van een negatieve voorraad:

```text output
psql (16.4) op SRV-DB01.contoso.local (10.20.10.5)
contoso_erp=# SHOW default_transaction_isolation;
 default_transaction_isolation
-------------------------------
 read committed
(1 row)

contoso_erp=# BEGIN TRANSACTION ISOLATION LEVEL SERIALIZABLE;
BEGIN
contoso_erp=*# UPDATE magazijn_artikelen SET voorraad = voorraad - 1 WHERE artikel_id = 402;
ERROR:  could not serialize access due to concurrent update
DETAIL:  SQLSTATE 40001 - herhaal transactie vanuit applicatie.
contoso_erp=!# ROLLBACK;
ROLLBACK
```

## Veelvoorkomende fouten

- `SERIALIZABLE` globaal aanzetten zonder retry-mechanisme in de applicatie, waardoor gebruikers direct foutmeldingen krijgen bij piekbelasting.
- Lange `SELECT`-rapportages open laten staan binnen een open transactie (`idle in transaction`), waardoor MVCC-opschoning (`VACUUM`) vastloopt en tabellen opblazen.
- Denken dat `Read Committed` voorkomt dat twee gelijktijdige `SELECT` + `UPDATE`-acties elkaars saldo overschrijven; gebruik daarvoor `SELECT ... FOR UPDATE` of een atomische `UPDATE ... WHERE voorraad >= 1`.
- `NOLOCK` (Read Uncommitted) in SQL Server standaard in rapporten zetten, wat leidt tot dubbele of ontbrekende rijen tijdens index-splits.

## Controle achteraf

Controleer tijdens een test onder belasting of er geen langdurige blokkades of openstaande transacties achterblijven in PostgreSQL:

```sql safe
SELECT pid, usename, state, wait_event_type, left(query, 60) AS query
FROM pg_stat_activity
WHERE datname = 'contoso_erp'
  AND state <> 'idle';
```

---
id: database-collation-charset-utf8mb4-problemen
title: Database-tekensets en collations beheren (UTF8MB4-problemen oplossen)
category: applicaties-databases
subcategory: Databasebeheer & Troubleshooting
description: Helpt bij het herkennen en oplossen van tekenset- en collation-fouten zoals mojibake, afgekapte emoji en collation-conflicten.
kind: troubleshooting
platform: MySQL / MariaDB / PostgreSQL / SQL Server
difficulty: gemiddeld
tech: [MySQL, MariaDB, PostgreSQL, SQL Server]
tags: [utf8mb4, utf8, charset, collation, mojibake, tekenset, unicode, emoji, illegal mix of collations, sortering, troubleshooting, database]
wp: [B1-K3-W1, P2-K1-W2, P2-K2-W2]
related: [mysql-mariadb-installatie-beheer-cli, postgresql-psql-basis, sqlcmd-sql-server-beheer, odbc-jdbc-connection-strings-beheer]
status: practice
errorcodes: []
source: MySQL Character Sets and Collations Reference | https://dev.mysql.com/doc/refman/8.4/en/charset.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding wanneer bijzondere tekens (`ë`, `€`, emoji) verminkt worden opgeslagen (mojibake), wanneer een `INSERT` faalt op 4-byte Unicode-tekens, of wanneer een `JOIN` stopt met een `Illegal mix of collations`-fout.

## Verschil tussen charset en collation

Een **character set (charset)** bepaalt welke bytes bij welk teken horen. Een **collation** bepaalt hoe tekens worden vergeleken en gesorteerd (hoofdlettergevoelig, accentgevoelig).

| Begrip / Instelling | Betekenis | Advies voor nieuwe databases |
| --- | --- | --- |
| `utf8mb3` (oud `utf8` in MySQL) | Maximaal 3 bytes per teken; geen 4-byte emoji of zeldzame symbolen | Vermijden; altijd migreren naar `utf8mb4` |
| `utf8mb4` | Volledige 4-byte UTF-8 Unicode-ondersteuning | Standaardkeuze in MySQL 8+ en MariaDB |
| `utf8mb4_0900_ai_ci` | Unicode 9.0, accent-insensitive (`ai`), case-insensitive (`ci`) | Standaard in MySQL 8.0/8.4 |
| `utf8mb4_unicode_ci` | Breed ondersteunde Unicode-collation | Veilige keuze bij MariaDB en oudere MySQL |
| `utf8mb4_bin` | Vergelijking op exacte bytewaarde (hoofdletter- en accentgevoelig) | Gebruiken voor tokens, hashes of exacte codes |

> [!VERIFIEER] In MySQL 8.0+ is `utf8mb4_0900_ai_ci` de standaard, maar oudere MariaDB-versies herkennen deze collation niet bij een dump-import. Gebruik bij uitwisseling tussen MySQL en MariaDB een gedeelde collation zoals `utf8mb4_unicode_ci`.

## Diagnose en herstel in MySQL/MariaDB

Controleer eerst de tekenset op server-, database-, tabel- en kolomniveau:

```sql safe
SHOW VARIABLES LIKE 'character_set%';
SHOW VARIABLES LIKE 'collation%';

SELECT table_name, table_collation
FROM information_schema.tables
WHERE table_schema = 'contoso_web';
```

Als een tabel nog op `latin1` of `utf8mb3` staat, maak dan eerst een volledige back-up en converteer de database en tabellen naar `utf8mb4`:

```sql change
ALTER DATABASE contoso_web
  CHARACTER SET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

ALTER TABLE contoso_web.klant_notities
  CONVERT TO CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Zorg daarnaast dat de serverconfiguratie (`/etc/mysql/mariadb.conf.d/50-server.cnf`) en de applicatie-connection string expliciet `utf8mb4` afdwingen:

```ini change
[mysqld]
character-set-server = utf8mb4
collation-server = utf8mb4_unicode_ci

[client]
default-character-set = utf8mb4
```

## Voorbeeld

Op webserver-database `SRV-MDB01.contoso.local` (`10.20.10.8`) faalde een ticket-update door een collation-conflict tussen twee tabellen. Na controle en conversie werkt de koppeling foutloos:

```text output
MariaDB [contoso_web]> SELECT k.naam, t.onderwerp
    -> FROM klanten k JOIN tickets t ON k.email = t.melder_email;
ERROR 1267 (HY000): Illegal mix of collations (utf8mb4_unicode_ci,IMPLICIT) and (utf8mb4_general_ci,IMPLICIT) for operation '='

MariaDB [contoso_web]> ALTER TABLE tickets CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
Query OK, 14820 rows affected (0.42 sec)
Records: 14820  Duplicates: 0  Warnings: 0

MariaDB [contoso_web]> SELECT k.naam, t.onderwerp FROM klanten k JOIN tickets t ON k.email = t.melder_email LIMIT 1;
+---------------+-----------------------------------+
| naam          | onderwerp                         |
+---------------+-----------------------------------+
| René de Vries | Factuur €125,00 niet zichtbaar    |
+---------------+-----------------------------------+
```

## Veelvoorkomende fouten

- Alleen `ALTER DATABASE` uitvoeren: dat verandert alleen de standaard voor toekomstige tabellen, niet voor bestaande tabellen en kolommen.
- `mysqldump` zonder `--default-character-set=utf8mb4` draaien, waardoor een back-up stilletjes dubbel geëncodeerde tekens (`Ã«` in plaats van `ë`) bevat.
- Vergeten dat indexlengtes bij `utf8mb4` 4 bytes per teken rekenen; een `VARCHAR(255)`-index kan bij oudere MySQL/InnoDB-instellingen tegen de maximale sleutellengte aanlopen.
- De database goed instellen terwijl de ODBC/JDBC-connection string nog `charset=latin1` verstuurt.

## Controle achteraf

Verifieer na conversie of alle kolommen in het schema dezelfde charset en collation hebben en test een record met accenten en een 4-byte teken:

```sql safe
SELECT table_name, column_name, character_set_name, collation_name
FROM information_schema.columns
WHERE table_schema = 'contoso_web'
  AND character_set_name IS NOT NULL
  AND (character_set_name <> 'utf8mb4' OR collation_name <> 'utf8mb4_unicode_ci');
```

---
id: database-migratietools-flyway-liquibase-concept
title: Versiebeheer voor databaseschema's met Flyway en Liquibase
category: applicaties-databases
subcategory: Databasebeheer & DevOps
description: Legt uit hoe Flyway en Liquibase schemawijzigingen gecontroleerd, herhaalbaar en auditeerbaar uitrollen over OTAP-omgevingen.
kind: concept
platform: Platformonafhankelijk (Linux, Windows, Docker)
difficulty: gemiddeld
tech: [Flyway, Liquibase, PostgreSQL, SQL]
tags: [flyway, liquibase, database migratie, schema versiebeheer, changelog, ci cd, devops, rollback, baseline, checksum, sql migratie, deployment]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [sql-transacties-indexen, postgresql-back-up-pg-dump-restore, docker-compose-applicatiestack, database-archivering-purging-oude-data]
status: general
errorcodes: []
source: Flyway Documentation | https://documentation.red-gate.com/fd | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik een schema-migratietool zoals Flyway of Liquibase zodra een applicatie over meerdere omgevingen (Ontwikkel, Test, Acceptatie, Productie) draait. In plaats van losse handmatige SQL-scripts op de server uit te voeren, houdt de tool exact bij welke wijzigingen al zijn toegepast.

## Vergelijking Flyway vs. Liquibase

Beide tools gebruiken een controletabel in de doeldatabase om de schemaversie en checksums vast te leggen.

| Kenmerk | Flyway | Liquibase |
| --- | --- | --- |
| Definitieformaat | Vooral pure SQL (`V1__init.sql`) | XML, YAML, JSON of geannoteerde SQL |
| Controletabel | `flyway_schema_history` | `DATABASECHANGELOG` en `DATABASECHANGELOGLOCK` |
| Database-onafhankelijkheid | SQL is vaak DBMS-specifiek | Abstracte changeTypes vertaalbaar naar meerdere DBMS'en |
| Rollback-ondersteuning | Undo-migraties vaak in betaalde editie | Automatische en handmatige rollback breder beschikbaar |
| Leercurve | Laag voor teams die direct SQL schrijven | Iets hoger, maar krachtig bij complexe enterprise-ketens |

> [!VERIFIEER] De verdeling tussen gratis Community-functies en betaalde Pro/Enterprise-functies (zoals geautomatiseerde `undo` in Flyway of geavanceerde drift-detectie) wijzigt regelmatig per release; controleer de actuele licentiematrix van de leverancier.

## Werking met versiebestanden en CLI

In Flyway krijgt elk migratiebestand een uniek versienummer en dubbele underscore, bijvoorbeeld `V002__add_status_index.sql`:

```sql change
-- Bestand: sql/V002__add_status_index.sql
ALTER TABLE bestellingen
  ADD COLUMN verzendstatus VARCHAR(30) NOT NULL DEFAULT 'NIEUW';

CREATE INDEX idx_bestellingen_verzendstatus
  ON bestellingen (verzendstatus);
```

In Liquibase wordt dezelfde aanpak als YAML-changeset met een expliciete rollback-sectie vastgelegd:

```yaml change
databaseChangeLog:
  - changeSet:
      id: 2026-12-01-verzendstatus
      author: beheer-contoso
      changes:
        - addColumn:
            tableName: bestellingen
            columns:
              - column:
                  name: verzendstatus
                  type: varchar(30)
                  defaultValue: NIEUW
                  constraints:
                    nullable: false
      rollback:
        - dropColumn:
            tableName: bestellingen
            columnName: verzendstatus
```

Voer een veilige statuscontrole uit voordat je een migratie in productie start:

```bash safe
flyway -url=jdbc:postgresql://10.20.10.5:5432/contoso_erp \
  -user=svc_migrate -locations=filesystem:./sql info
```

## Voorbeeld

Tijdens een release op `SRV-APP02.contoso.local` richting databasehost `SRV-DB01.contoso.local` (`10.20.10.5`) past Flyway alleen de nieuwe migratie `002` toe en slaat `001` over:

```text output
Flyway Community Edition 10.20.0
Database: jdbc:postgresql://10.20.10.5:5432/contoso_erp (PostgreSQL 16.4)
Schema history table "public"."flyway_schema_history" is up to date.
Current version of schema "public": 001
Migrating schema "public" to version "002 - add status index"
Successfully applied 1 migration to schema "public", now at version v002 (execution time 00:00.118s)
```

## Veelvoorkomende fouten

- Een al uitgerold migratiebestand achteraf bewerken, waardoor Flyway of Liquibase direct stopt met een checksum-mismatch op Acceptatie of Productie.
- Handmatig in `psql` of SSMS kolommen toevoegen naast de migratietool, wat zorgt voor schema-drift tussen Test en Productie.
- Destructieve wijzigingen (`DROP COLUMN`) combineren met een applicatie-update zonder achterwaartse compatibiliteit (expand-and-contract-patroon), waardoor oude app-instanties crashen tijdens de uitrol.
- Geen databaseback-up of snapshot maken voor een grote schemamigratie in productie.

## Controle achteraf

Controleer na de uitrol of alle migraties de status `Success` hebben in de geschiedenistabel:

```sql safe
SELECT installed_rank, version, description, installed_on, success
FROM flyway_schema_history
ORDER BY installed_rank DESC
LIMIT 5;
```

---
id: database-archivering-purging-oude-data
title: Database-archivering en purging van historische data
category: applicaties-databases
subcategory: Databasebeheer & Onderhoud
description: Beschrijft hoe je verouderde tabellen veilig archiveert en opschoont zonder lock-problemen, schijfuitval of dataverlies.
kind: procedure
platform: PostgreSQL / MySQL / SQL Server
difficulty: gemiddeld
tech: [PostgreSQL, SQL Server, MySQL, Bash]
tags: [archivering, purging, retentiebeleid, partitionering, vacuum, data opschonen, avg, compliance, batch delete, tabelgroei, onderhoud, database]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [postgresql-back-up-pg-dump-restore, sql-explain-query-performance, database-migratietools-flyway-liquibase-concept, database-read-replicas-rapportagebelasting]
status: practice
errorcodes: []
source: PostgreSQL Table Partitioning Documentation | https://www.postgresql.org/docs/current/ddl-partitioning.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer operationele tabellen (zoals auditlogs, meetwaarden of oude factuurregels) miljoenen rijen bevatten, back-ups te lang duren of wettelijke bewaartermijnen (zoals AVG/fiscale retentie) vereisen dat historische data wordt verplaatst of verwijderd.

## Strategieen voor archiveren en opschonen

Kies de methode op basis van datavolume en onderhoudsvenster. Een enkele `DELETE` op miljoenen rijen vult het transactielogboek en blokkeert productie.

| Methode | Geschikt voor | Impact op productie | Schijfruimte direct vrij? |
| --- | --- | --- | --- |
| Batch-gewijs verwijderen | Bestaande tabellen zonder partities (tot enkele miljoenen rijen) | Laag bij kleine batches (1.000 tot 10.000 rijen) | Nee, pas na `VACUUM` / `OPTIMIZE` |
| Archiveren naar archieftabel of koude opslag | Data die zelden nodig is maar bewaard moet blijven | Laag bij uitvoer buiten piekuren | Na verplaatsen en opschonen brontabel |
| Tijdgebaseerde partitionering (`DROP`/`DETACH`) | Grote log- en transactietabellen (maand/kwartaal) | Zeer laag (metadata-actie, vrijwel direct) | Ja, direct bij `DROP TABLE` op losse partitie |

> [!VERIFIEER] Stem bewaartermijnen vooraf af met de data-eigenaar en AVG-/compliance-richtlijnen: financiële administratie heeft vaak een wettelijke bewaarplicht van 7 jaar, terwijl persoonsgegevens in logs juist korter bewaard mogen blijven.

## Stappenplan veilig archiveren en purgen

### 1. Aantal te verwerken rijen vooraf meten

```sql safe
SELECT count(*) AS aantal_verouderd,
       min(aangemaakt_op) AS oudste_datum
FROM audit_events
WHERE aangemaakt_op < now() - INTERVAL '365 days';
```

### 2. Data eerst exporteren naar een compressie-archief

Voer een gecontroleerde export uit naar archiefopslag voordat je iets verwijdert:

```bash change
psql -h 10.20.10.5 -U svc_archive -d contoso_erp \
  -c "\copy (SELECT * FROM audit_events WHERE aangemaakt_op < '2025-01-01') TO STDOUT WITH CSV HEADER" \
  | gzip > /var/backups/archive/audit_events_voor_2025.csv.gz
```

### 3. Batch-gewijs verwijderen of partitie loskoppelen

Gebruik op niet-gepartitioneerde tabellen altijd kleine batches in een lus zodat locks kort blijven:

```sql change
WITH te_verwijderen AS (
  SELECT event_id
  FROM audit_events
  WHERE aangemaakt_op < '2025-01-01'
  LIMIT 5000
)
DELETE FROM audit_events a
USING te_verwijderen t
WHERE a.event_id = t.event_id;
```

Bij een gepartitioneerde tabel koppel je een volledige maandpartitie veilig los zonder zware `DELETE`-belasting:

```sql change
ALTER TABLE audit_events
  DETACH PARTITION audit_events_2024_11 CONCURRENTLY;
```

## Voorbeeld

Tijdens het maandelijkse onderhoud op `SRV-DB01.contoso.local` (`10.20.10.5`) wordt een verlopen archiefpartitie geëxporteerd, gecontroleerd en losgekoppeld:

```text output
beheer@SRV-DB01:~$ ls -lh /var/backups/archive/audit_events_2024_11.csv.gz
-rw-r----- 1 postgres postgres 184M Dec  2 02:14 /var/backups/archive/audit_events_2024_11.csv.gz

beheer@SRV-DB01:~$ psql -d contoso_erp -c "ALTER TABLE audit_events DETACH PARTITION audit_events_2024_11 CONCURRENTLY;"
ALTER TABLE

beheer@SRV-DB01:~$ psql -d contoso_erp -c "SELECT pg_size_pretty(pg_total_relation_size('audit_events_2024_11'));"
 pg_size_pretty
----------------
 1420 MB
(1 row)
```

## Veelvoorkomende fouten

- Een onbegrensde `DELETE FROM audit_events WHERE aangemaakt_op < ...` uitvoeren, waardoor de WAL-schijf volloopt en replicatie achterop raakt.
- Verwijderen zonder eerst de integriteit en leesbaarheid van het archiefbestand (`gzip -t` en regelcontrole) te testen.
- Vergeten dat foreign keys vanuit andere tabellen een `DELETE` kunnen blokkeren of via `ON DELETE CASCADE` onbedoeld actieve gegevens kunnen meeverwijderen.
- Denken dat een gewone `DELETE` direct schijfruimte teruggeeft aan het besturingssysteem; in PostgreSQL blijft ruimte gereserveerd voor hergebruik binnen de tabel tenzij je een partitie dropt of `pg_repack` inzet.

## Controle achteraf

Controleer de tabelgrootte, dead tuples en herstelbaarheid van het archief na het opschonen:

```sql safe
SELECT relname, n_live_tup, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables
WHERE relname = 'audit_events';
```

---
id: database-read-replicas-rapportagebelasting
title: Read replicas inzetten voor rapportage- en leesbelasting
category: applicaties-databases
subcategory: Hoge Beschikbaarheid & Schaalbaarheid
description: Legt uit hoe je zware rapportage- en zoekqueries naar read replicas verplaatst om de primaire productiedatabase snel te houden.
kind: concept
platform: PostgreSQL / MySQL / SQL Server
difficulty: gevorderd
tech: [PostgreSQL, MySQL, ProxySQL, PgBouncer]
tags: [read replica, rapportage, leesbelasting, replicatie, replication lag, schaalbaarheid, bi queries, streaming replication, load balancing, primary standby, performance, database]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [database-replicatie-ha-concept, sql-explain-query-performance, reverse-proxy-load-balancing-concept, database-acid-isolatieniveaus-read-committed-serializable]
status: general
errorcodes: []
source: PostgreSQL Streaming Replication Documentation | https://www.postgresql.org/docs/current/warm-standby.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik een read replica wanneer zware rapportages, BI-dashboards (zoals Power BI of Grafana) of exporttaken zoveel CPU en schijf-I/O verbruiken dat de primaire transactiedatabase (OLTP) traag wordt voor eindgebruikers.

## Architectuur en verkeersscheiding

De primaire server verwerkt alle schrijfacties (`INSERT`, `UPDATE`, `DELETE`) en tijdskritische leesacties. Een of meer read replicas ontvangen wijzigingen meestal asynchroon via streaming replicatie en bedienen uitsluitend leesverkeer (`SELECT`).

| Onderdeel | Primary (`SRV-DB01`) | Read Replica (`SRV-DB02`) | Aandachtspunt |
| --- | --- | --- | --- |
| Verkeerstype | Schrijf- en actuele leesqueries | Rapportages, exports, zoekopdrachten | Replica is read-only |
| Replicatietype | Bron van WAL / binlog | Asynchrone volger | Kleine vertraging (replication lag) mogelijk |
| Indexering | Alleen noodzakelijke OLTP-indexen | Zelfde indexen als primary (bij fysieke replicatie) | Voor afwijkende BI-indexen is logische replicatie nodig |
| Verbindingen | App-write pool (`db-rw.contoso.local`) | App-read / BI pool (`db-ro.contoso.local`) | Aparte connection string of SQL-proxy gebruiken |

> [!VERIFIEER] Bij PostgreSQL-streamingreplicatie kunnen langlopende rapportagequeries op de replica worden afgebroken door WAL-opschoning (`canceling statement due to conflict with recovery`). Stem `max_standby_streaming_delay` en `hot_standby_feedback` af op de gewenste balans tussen rapportagelooptijd en bloat op de primary.

## Configuratie voor rapportage-replica (PostgreSQL)

Op de read replica (`postgresql.conf`) zorg je dat leesqueries zijn toegestaan en langlopende rapportages ruimte krijgen:

```ini change
# Bestand: /etc/postgresql/16/main/postgresql.conf op SRV-DB02
hot_standby = on
max_standby_streaming_delay = 120s
hot_standby_feedback = on
```

In de BI-tool of rapportage-applicatie wijs je een aparte read-only connectie aan naar het replica-eindpunt:

```text safe
Host=db-ro.contoso.local;Port=5432;Database=contoso_erp;Username=svc_bi_read;TargetSessionAttrs=read-only;SSL Mode=Require
```

## Voorbeeld

Op de primaire node `SRV-DB01.contoso.local` (`10.20.10.5`) controleert de beheerder of de read replica `SRV-DB02.contoso.local` (`10.20.10.6`) actief streamt en binnen de maximale lag blijft tijdens de ochtendrapportage:

```text output
contoso_erp=# SELECT application_name, client_addr, state, sync_state,
                     pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS lag_bytes,
                     replay_lag
              FROM pg_stat_replication;

 application_name | client_addr |   state   | sync_state | lag_bytes |    replay_lag
------------------+-------------+-----------+------------+-----------+-----------------
 srv_db02_ro      | 10.20.10.6  | streaming | async      |     16384 | 00:00:00.142318
(1 row)
```

## Veelvoorkomende fouten

- Een gebruiker direct na het opslaan van een formulier laten lezen vanaf een asynchrone read replica, waardoor de eigen wijziging tijdelijk niet zichtbaar lijkt (read-after-write-probleem).
- Schrijfrechten niet blokkeren op gebruikersniveau en vergeten dat een replica bij een failover tijdelijk primary kan worden; gebruik altijd een aparte read-only rol voor BI-tools.
- Geen monitoring instellen op `replay_lag`, waardoor managementrapporten ongemerkt uren oude cijfers tonen als replicatie stagneert.
- `hot_standby_feedback = on` aanzetten terwijl een BI-query uren blijft openstaan, wat op de primary leidt tot tabelbloat omdat `VACUUM` oude rijversies niet mag opruimen.

## Controle achteraf

Verifieer direct op de replica of deze daadwerkelijk in recovery-modus (`t`) draait en hoeveel seconden de laatste ontvangen transactie achterloopt:

```sql safe
SELECT pg_is_in_recovery() AS is_read_replica,
       now() - pg_last_xact_replay_timestamp() AS geschatte_lag;
```
