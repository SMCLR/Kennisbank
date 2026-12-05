---
id: postgresql-extensions-uuid-pgcrypto-citext
title: PostgreSQL extensies uuid-ossp, pgcrypto en citext beheren
category: applicaties-databases
subcategory: PostgreSQL
description: Installeer en gebruik de veelgebruikte PostgreSQL-extensies uuid-ossp, pgcrypto en citext veilig per database.
kind: procedure
platform: Linux / PostgreSQL 14+
difficulty: gemiddeld
tech: [PostgreSQL, SQL, psql, Linux]
tags: [postgresql, extensions, uuid-ossp, pgcrypto, citext, uuid, hashing, case-insensitive, create-extension, contrib, database-beheer]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [postgresql-psql-basis, postgresql-tablespaces-data-directory-verplaatsen, postgresql-back-up-pg-dump-restore, sql-transacties-indexen]
status: practice
errorcodes: []
source: PostgreSQL Documentation - Additional Supplied Modules | https://www.postgresql.org/docs/current/contrib.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met PostgreSQL-extensies voeg je extra datatypes, functies en operatoren toe zonder de kern van de database aan te passen. Dit gebruik je wanneer applicaties unieke UUID-sleutels, wachtwoord- of gegevensversleuteling (`pgcrypto`) of hoofdletterongevoelige tekstkolommen (`citext`) nodig hebben.

## Overzicht van veelgebruikte extensies

Extensies worden per database geactiveerd, niet voor het hele cluster tegelijk. Op Debian/Ubuntu staan deze standaardmodules in het pakket `postgresql-contrib`.

| Extensie | Functie / datatype | Typisch gebruik | Belangrijke aandachtspunten |
| --- | --- | --- | --- |
| `uuid-ossp` | `uuid_generate_v4()` | Genereren van UUID v1/v4-sleutels | Vanaf PostgreSQL 13 is `gen_random_uuid()` ingebouwd voor UUID v4 |
| `pgcrypto` | `crypt()`, `gen_salt()`, `digest()` | Wachtwoord-hashes en symmetrische encryptie | Gebruik sterke algoritmen zoals `bf` (bcrypt) of `sha256` |
| `citext` | Datatype `CITEXT` | Hoofdletterongevoelige e-mailadressen en gebruikersnamen | Werkt met unieke indexen zonder handmatige `LOWER()`-functie |

> [!VERIFIEER] Controleer vooraf met `SELECT version();` welke PostgreSQL-versie draait. Sinds PostgreSQL 13 heb je voor willekeurige UUID v4-waarden vaak geen `uuid-ossp` meer nodig dankzij de ingebouwde functie `gen_random_uuid()`.

## Stappenplan installatie en activatie

Installeer eerst het contrib-pakket op de Linux-server als de extensiebestanden nog niet aanwezig zijn:

```bash change admin
sudo apt update
sudo apt install -y postgresql-contrib
```

Verbind vervolgens met de juiste doeldatabase op `SRV-DB01` en schakel alleen de benodigde extensies in:

```sql change admin
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
```

Gebruik de extensies in een tabeldefinitie voor gebruikersaccounts:

```sql change
CREATE TABLE app_gebruikers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email CITEXT UNIQUE NOT NULL,
    wachtwoord_hash TEXT NOT NULL,
    aangemaakt_op TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO app_gebruikers (email, wachtwoord_hash)
VALUES ('Beheer@Contoso.local', crypt('Welkom2026!', gen_salt('bf', 12)));
```

## Voorbeeld

Controle van beschikbare en geactiveerde extensies en een hoofdletterongevoelige zoekopdracht in `psql` op `SRV-DB01` (`10.20.10.5`):

```text output
appdb=# \dx
                                List of installed extensions
   Name    | Version |   Schema   |                      Description
-----------+---------+------------+--------------------------------------------------------
 citext    | 1.6     | public     | data type for case-insensitive character strings
 pgcrypto  | 1.3     | public     | cryptographic functions
 plpgsql   | 1.0     | pg_catalog | PL/pgSQL procedural language
 uuid-ossp | 1.1     | public     | generate universally unique identifiers (UUIDs)
(4 rows)

appdb=# SELECT id, email FROM app_gebruikers WHERE email = 'beheer@contoso.local';
                  id                  |        email
--------------------------------------+----------------------
 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d | Beheer@Contoso.local
(1 row)
```

## Veelvoorkomende fouten

- **Extensie in verkeerde database geactiveerd**: `CREATE EXTENSION` werkt alleen in de huidig verbonden database (niet in `postgres` als de applicatie `appdb` gebruikt).
- **Ontbrekend `postgresql-contrib`-pakket**: foutmelding `could not open extension control file` betekent dat de OS-pakketten voor contrib-modules niet zijn geinstalleerd.
- **Onvoldoende rechten**: niet-trusted extensies vereisen superuser-rechten (`postgres`); voor `uuid-ossp`, `pgcrypto` en `citext` kan een database-eigenaar met `CREATE` op het schema dit vanaf PostgreSQL 13 meestal zelf als trusted extension uitvoeren.
- **Vergeten aanhalingstekens bij koppelteken**: `uuid-ossp` bevat een streepje en moet tussen dubbele aanhalingstekens staan (`"uuid-ossp"`).

## Controle achteraf

Verifieer geinstalleerde extensies, versies en beschikbare updates in de doeldatabase:

```sql safe
SELECT extname, extversion, n.nspname AS schema
FROM pg_extension e
JOIN pg_namespace n ON n.oid = e.extnamespace
ORDER BY extname;
```
---
id: postgresql-tablespaces-data-directory-verplaatsen
title: PostgreSQL tablespaces en data-directory verplaatsen
category: applicaties-databases
subcategory: PostgreSQL
description: Verplaats de PostgreSQL data-directory of plaats grote tabellen in een aparte tablespace op snellere of ruimere opslag.
kind: procedure
platform: Linux / PostgreSQL 14+
difficulty: gevorderd
tech: [PostgreSQL, Linux, systemd, psql]
tags: [postgresql, tablespace, data-directory, pgdata, storage, verplaatsen, rsync, systemd, rechten, opslagbeheer, database-migratie]
wp: [B1-K1-W2, P2-K1-W1, P2-K2-W1]
related: [postgresql-psql-basis, postgresql-back-up-pg-dump-restore, postgresql-extensions-uuid-pgcrypto-citext, sql-explain-query-performance]
status: practice
errorcodes: []
source: PostgreSQL Documentation - Tablespaces and Server Setup | https://www.postgresql.org/docs/current/manage-ag-tablespaces.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer de systeemschijf van een database-server vol raakt of wanneer archieftabellen naar aparte opslag moeten, gebruik je een tablespace of verplaats je de volledige `data_directory` (`PGDATA`) naar een nieuw aangekoppelde schijf.

## Tablespace versus volledige data-directory

Kies vooraf de juiste aanpak afhankelijk van het opslagvraagstuk:

| Aanpak | Scope | Downtime nodig | Wanneer gebruiken |
| --- | --- | --- | --- |
| Tablespace (`CREATE TABLESPACE`) | Specifieke databases, tabellen of indexen | Geen voor aanmaken; korte lock bij `ALTER TABLE ... SET TABLESPACE` | Scheiden van warme data (NVMe) en koude archiefdata (HDD) |
| Data-directory verplaatsen | Gehele PostgreSQL-cluster | Ja, service moet volledig gestopt worden | Bestaande `/var/lib/postgresql`-partitie is te klein |

> [!VERIFIEER] Op Debian/Ubuntu staan configuratiebestanden onder `/etc/postgresql/<versie>/main/postgresql.conf`, terwijl op RHEL/Rocky Linux `postgresql.conf` doorgaans in `/var/lib/pgsql/<versie>/data/` staat en `PGDATA` via een systemd drop-in wordt gezet.

## Methode 1: Een nieuwe tablespace aanmaken

Maak een lege map op de nieuwe schijf (`/mnt/pgdata_fast`) met exact de juiste eigenaar en rechten:

```bash change admin
sudo mkdir -p /mnt/pgdata_fast/ts_rapportage
sudo chown -R postgres:postgres /mnt/pgdata_fast/ts_rapportage
sudo chmod 700 /mnt/pgdata_fast/ts_rapportage
```

Registreer de tablespace in PostgreSQL en verplaats een bestaande tabel:

```sql change admin
CREATE TABLESPACE ts_rapportage LOCATION '/mnt/pgdata_fast/ts_rapportage';
ALTER TABLE archief_logboek SET TABLESPACE ts_rapportage;
```

## Methode 2: Volledige data-directory verplaatsen (Debian/Ubuntu)

Maak altijd eerst een volledige back-up met `pg_dumpall` of een snapshot. Stop daarna PostgreSQL, kopieer de data met behoud van rechten en pas `data_directory` aan:

```bash change admin
sudo systemctl stop postgresql
sudo mkdir -p /mnt/pgdata_disk/16/main
sudo rsync -av /var/lib/postgresql/16/main/ /mnt/pgdata_disk/16/main/
sudo chown -R postgres:postgres /mnt/pgdata_disk/16
sudo chmod 700 /mnt/pgdata_disk/16/main
```

Werk in `/etc/postgresql/16/main/postgresql.conf` het pad bij:

```ini change admin
data_directory = '/mnt/pgdata_disk/16/main'
```

Start de service opnieuw en test voordat je de oude map hernoemt als tijdelijke terugvalkopie:

```bash change admin
sudo mv /var/lib/postgresql/16/main /var/lib/postgresql/16/main.bak
sudo systemctl start postgresql
```

## Voorbeeld

Verificatie van de actieve `data_directory` en tablespaces op `SRV-PG02` (`10.20.10.12`) na de verplaatsing:

```text output
postgres=# SHOW data_directory;
       data_directory
----------------------------
 /mnt/pgdata_disk/16/main
(1 row)

postgres=# \db+
                                   List of tablespaces
     Name      |  Owner   |            Location            | Size
---------------+----------+--------------------------------+-------
 pg_default    | postgres |                                | 412 MB
 pg_global     | postgres |                                | 584 kB
 ts_rapportage | postgres | /mnt/pgdata_fast/ts_rapportage | 128 MB
(3 rows)
```

## Veelvoorkomende fouten

- **Kopie gemaakt terwijl PostgreSQL nog draaide**: leidt tot corrupte databasebestanden; stop de service altijd eerst volledig met `systemctl stop`.
- **Verkeerde maprechten**: PostgreSQL weigert te starten als `PGDATA` niet eigendom is van `postgres:postgres` met rechten `0700` (`0750` in nieuwere clusters).
- **Nieuwe schijf niet in `/etc/fstab`**: na een herstart van `SRV-PG02` ontbreekt de mountpoint en start de database-service niet op.
- **Tablespace-map niet leeg of AppArmor/SELinux blokkade**: controleer `journalctl -u postgresql` wanneer toegang tot het nieuwe pad wordt geweigerd.

## Controle achteraf

Controleer service-status, actieve data-directory en mountpoint-persistentie:

```bash safe
sudo systemctl status postgresql --no-pager
sudo -u postgres psql -c "SHOW data_directory;" -c "\db"
grep "/mnt/pgdata" /etc/fstab
```
---
id: mysql-gtid-replicatie-failover-concept
title: MySQL GTID-replicatie en failover-concepten
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Begrijp hoe MySQL GTID-replicatie transacties uniek identificeert en een snelle, betrouwbare failover mogelijk maakt.
kind: concept
platform: Linux / MySQL 8.0+
difficulty: gevorderd
tech: [MySQL, MariaDB, SQL, Linux]
tags: [mysql, gtid, replicatie, failover, primary, replica, binlog, high-availability, ha, database-replicatie, enforce-gtid-consistency]
wp: [B1-K1-W1, P2-K1-W1, P2-K2-W2]
related: [database-replicatie-ha-concept, mysql-mariadb-installatie-beheer-cli, mysql-event-scheduler-onderhoudstaken, reverse-proxy-load-balancing-concept]
status: general
errorcodes: []
source: MySQL 8.0 Reference Manual - Replication with Global Transaction Identifiers | https://dev.mysql.com/doc/refman/8.0/en/replication-gtids.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij klassieke MySQL-replicatie op basis van binlog-bestandsnamen en byteposities is een failover foutgevoelig omdat elke replica andere bestandsnamen gebruikt. Met Global Transaction Identifiers (GTID) krijgt elke transactie een clusterbreed uniek ID, waardoor een replica eenvoudig kan worden gepromoveerd tot nieuwe primary en andere replica's automatisch kunnen aanhaken.

## Hoe GTID werkt versus klassieke binlog-replicatie

Een GTID in MySQL heeft de vorm `source_id:transaction_id`, bijvoorbeeld `3e11fa47-71ca-11ee-9e6f-080027a1b2c3:1-4520`. De `source_id` is de unieke `server_uuid` van de oorspronkelijke primary.

| Kenmerk | Klassieke binlog-replicatie | GTID-replicatie |
| --- | --- | --- |
| Positie-aanduiding | `MASTER_LOG_FILE` + `MASTER_LOG_POS` | `GTID_EXECUTED` set (`UUID:nummer`) |
| Failover naar nieuwe primary | Handmatig juiste positie berekenen op elke replica | Automatisch via `SOURCE_AUTO_POSITION = 1` |
| Dubbele transacties voorkomen | Kans op fouten bij handmatig herstarten | Replica slaat reeds uitgevoerde GTID's automatisch over |
| Beperkingen | Vrijwel geen | Enkele non-transactionele statements geblokkeerd door `enforce_gtid_consistency` |

> [!VERIFIEER] MySQL 8.0+ gebruikt moderne termen zoals `CHANGE REPLICATION SOURCE TO` en `SHOW REPLICA STATUS`, terwijl oudere MySQL 5.7-versies en MariaDB nog `CHANGE MASTER TO` en `SHOW SLAVE STATUS` gebruiken. Bovendien heeft MariaDB een afwijkend GTID-formaat (`domain-server-seq`) dat niet compatibel is met MySQL GTID.

## Basisconfiguratie voor GTID-replicatie

Op zowel primary (`SRV-SQL01`, `10.20.10.21`) als replica (`SRV-SQL02`, `10.20.10.22`) voeg je in `/etc/mysql/mysql.conf.d/mysqld.cnf` deze kerninstellingen toe (met een unieke `server-id` per server):

```ini change admin
[mysqld]
server-id = 1
log_bin = mysql-bin
gtid_mode = ON
enforce_gtid_consistency = ON
binlog_format = ROW
```

Op de replica koppel je vervolgens automatisch op basis van GTID in plaats van logposities:

```sql change admin
CHANGE REPLICATION SOURCE TO
    SOURCE_HOST = '10.20.10.21',
    SOURCE_USER = 'repl_user',
    SOURCE_PASSWORD = 'SterkReplWachtwoord!',
    SOURCE_AUTO_POSITION = 1;

START REPLICA;
```

## Stappen bij een geplande of ongeplande failover

1. **Verifieer achterstand**: controleer welke replica de meeste GTID's heeft verwerkt (`Executed_Gtid_Set`).
2. **Stop schrijven op oude primary**: zet indien bereikbaar `SET GLOBAL super_read_only = ON;` om split-brain te voorkomen.
3. **Promoveer gekozen replica**: stop de replica-threads (`STOP REPLICA; RESET REPLICA ALL;`) en schakel `read_only = OFF` en `super_read_only = OFF`.
4. **Richt overige replica's opnieuw in**: verwijs ze met `CHANGE REPLICATION SOURCE TO SOURCE_HOST = '10.20.10.22', SOURCE_AUTO_POSITION = 1;` naar de nieuwe primary.
5. **Verleg applicatieverkeer**: pas de VIP, DNS-record of proxy (bijvoorbeeld ProxySQL of HAProxy) aan naar de nieuwe primary.

## Voorbeeld

Output van `SHOW REPLICA STATUS\G` op `SRV-SQL02` (`10.20.10.22`) bij gezonde GTID-replicatie:

```text output
mysql> SHOW REPLICA STATUS\G
*************************** 1. row ***************************
             Replica_IO_State: Waiting for source to send event
                  Source_Host: 10.20.10.21
                  Source_Port: 3306
           Replica_IO_Running: Yes
          Replica_SQL_Running: Yes
        Seconds_Behind_Source: 0
                Auto_Position: 1
            Executed_Gtid_Set: 3e11fa47-71ca-11ee-9e6f-080027a1b2c3:1-4520
1 row in set (0.00 sec)
```

## Veelvoorkomende fouten

- **Vergeten `read_only` en `super_read_only` op replica's**: directe schrijfoperaties op een replica creeren afwijkende GTID's (errant transactions) waardoor failover breekt.
- **Identieke `server-id` of gekloonde `auto.cnf`**: bij het klonen van een VM krijgt de replica dezelfde `server_uuid`, waardoor replicatie direct fout gaat.
- **Asynchrone dataverlies onderschatten**: standaard GTID-replicatie is asynchroon; bij een harde crash van de primary kunnen laatste commits ontbreken tenzij semi-synchrone replicatie of InnoDB Cluster wordt gebruikt.
- **Verkeerde `CREATE TABLE ... SELECT` queries**: met `enforce_gtid_consistency = ON` zijn bepaalde gemengde DDL/DML-statements niet toegestaan.

## Controle achteraf

Controleer op primary en replica dat `gtid_mode` actief is, `Replica_IO_Running` en `Replica_SQL_Running` op `Yes` staan en `Executed_Gtid_Set` gelijkloopt:

```sql safe
SHOW VARIABLES LIKE 'gtid_mode';
SHOW VARIABLES LIKE 'super_read_only';
SELECT @@GLOBAL.gtid_executed;
```
---
id: mysql-event-scheduler-onderhoudstaken
title: MySQL Event Scheduler inrichten voor onderhoudstaken
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Automatiseer terugkerende SQL-onderhoudstaken direct binnen MySQL of MariaDB met de ingebouwde Event Scheduler.
kind: procedure
platform: Linux / MySQL 8.0+ / MariaDB
difficulty: gemiddeld
tech: [MySQL, MariaDB, SQL, Linux]
tags: [mysql, mariadb, event-scheduler, create-event, onderhoud, automatisering, opschonen, cron, database-beheer, scheduling]
wp: [B1-K2-W1, P2-K1-W2, P2-K2-W1]
related: [mysql-mariadb-installatie-beheer-cli, mysql-gtid-replicatie-failover-concept, sql-transacties-indexen, sql-explain-query-performance]
status: practice
errorcodes: []
source: MySQL 8.0 Reference Manual - Using the Event Scheduler | https://dev.mysql.com/doc/refman/8.0/en/event-scheduler.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met de MySQL Event Scheduler laat je SQL-taken automatisch op een vast tijdstip of interval draaien binnen de database-engine zelf. Dit is handig voor het periodiek opschonen van oude sessies of auditlogs en het bijwerken van samenvattingstabellen zonder losse cron-scripts met databasewachtwoorden op het OS.

## Event Scheduler versus Linux cron

| Criterium | MySQL Event Scheduler | Linux cron / systemd timer |
| --- | --- | --- |
| Waar draait de taak | Intern in de database-server | Op het besturingssysteem |
| Wachtwoordbeheer | Geen externe credentials op schijf nodig | Vereist `.my.cnf` of beveiligd service-account |
| Replicatie en back-up | Events worden meegenomen in `mysqldump --events` | Moet apart per server worden beheerd |
| Geschikt voor | Pure SQL-opschoon- en aggregatietaken | Back-ups naar externe opslag, OS-commando's, e-mailnotificaties |

> [!VERIFIEER] In MySQL 8.0 staat `event_scheduler` standaard op `ON`, maar in oudere MySQL-versies en veel MariaDB-installaties staat deze standaard op `OFF`. Controleer altijd de actuele instelling en leg deze vast in `my.cnf`.

## Event Scheduler inschakelen en taak aanmaken

Schakel de scheduler tijdelijk in via SQL en maak de instelling blijvend in `/etc/mysql/mysql.conf.d/mysqld.cnf`:

```sql change admin
SET GLOBAL event_scheduler = ON;
```

```ini change admin
[mysqld]
event_scheduler = ON
```

Maak daarna een periodieke opschoontaak aan die elke nacht om 02:30 verlopen sessies ouder dan 30 dagen verwijdert in beperkte batches om tabelvergrendeling te voorkomen:

```sql change
USE appdb;

DELIMITER //
CREATE EVENT IF NOT EXISTS ev_opschonen_sessies
ON SCHEDULE EVERY 1 DAY
STARTS TIMESTAMP(CURRENT_DATE + INTERVAL 1 DAY, '02:30:00')
ON COMPLETION PRESERVE
ENABLE
COMMENT 'Verwijdert verlopen applicatiesessies ouder dan 30 dagen'
DO
BEGIN
    DELETE FROM app_sessies
    WHERE laatst_actief < NOW() - INTERVAL 30 DAY
    LIMIT 5000;
END//
DELIMITER ;
```

## Beheren en pauzeren van events

Gebruik `ALTER EVENT` om een taak tijdelijk uit te schakelen tijdens groot onderhoud of een migratie:

```sql change
ALTER EVENT appdb.ev_opschonen_sessies DISABLE;
ALTER EVENT appdb.ev_opschonen_sessies ENABLE;
```

## Voorbeeld

Overzicht van actieve events en de scheduler-thread op `SRV-SQL01` (`10.20.10.21`):

```text output
mysql> SHOW PROCESSLIST;
+----+-----------------+-----------+-------+---------+------+------------------------+------------------+
| Id | User            | Host      | db    | Command | Time | State                  | Info             |
+----+-----------------+-----------+-------+---------+------+------------------------+------------------+
|  5 | event_scheduler | localhost | NULL  | Daemon  | 4812 | Waiting on empty queue | NULL             |
| 14 | root            | localhost | appdb | Query   |    0 | init                   | SHOW PROCESSLIST |
+----+-----------------+-----------+-------+---------+------+------------------------+------------------+

mysql> SHOW EVENTS FROM appdb\G
*************************** 1. row ***************************
                  Db: appdb
                Name: ev_opschonen_sessies
             Definer: beheer@localhost
           Time zone: SYSTEM
                Type: RECURRING
      Interval value: 1
      Interval field: DAY
              Starts: 2026-12-03 02:30:00
              Status: ENABLED
```

## Veelvoorkomende fouten

- **Grote `DELETE` zonder `LIMIT` of index**: een eenmalige verwijdering van miljoenen rijen zonder index op de datumkolom kan de applicatie minutenlang blokkeren en replicatievertraging veroorzaken.
- **Vergeten `mysqldump --events`**: standaard exporteert `mysqldump` geen events; bij een restore op een nieuwe server ontbreken je onderhoudstaken dan volledig.
- **Verwijderde `DEFINER`-gebruiker**: een event draait onder de rechten van de oorspronkelijke `DEFINER`; als die gebruiker wordt verwijderd, faalt het event stil in de errorlog.
- **Events actief op zowel primary als replica**: op een read-only replica moeten gerepliceerde events op `SLAVESIDE_DISABLED` staan zodat ze niet dubbel worden uitgevoerd.

## Controle achteraf

Controleer de status van de scheduler, de laatste uitvoertijd van events en eventuele fouten in de MySQL errorlog:

```sql safe
SHOW VARIABLES LIKE 'event_scheduler';
SELECT EVENT_SCHEMA, EVENT_NAME, STATUS, LAST_EXECUTED, STARTS
FROM information_schema.EVENTS
WHERE EVENT_SCHEMA = 'appdb';
```
---
id: sql-server-linked-servers-risicos-alternatieven
title: SQL Server Linked Servers, risico's en alternatieven
category: applicaties-databases
subcategory: SQL Server
description: Leer hoe SQL Server Linked Servers werken, welke beveiligings- en performance-risico's ze hebben en welke alternatieven beter passen.
kind: reference
platform: Windows Server 2022/2025 / SQL Server
difficulty: gevorderd
tech: [SQL Server, T-SQL, Windows Server, ODBC]
tags: [sql-server, linked-servers, sp_addlinkedserver, openquery, double-hop, kerberos, beveiliging, security, etl, alternatieven, mssql]
wp: [B1-K1-W3, B1-K3-W1, P2-K1-W2]
related: [sqlcmd-sql-server-beheer, odbc-jdbc-connection-strings-beheer, database-replicatie-ha-concept, sql-explain-query-performance]
status: general
errorcodes: []
source: Microsoft Learn - Linked Servers (Database Engine) | https://learn.microsoft.com/en-us/sql/relational-databases/linked-servers/linked-servers-database-engine | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een Linked Server kan een SQL Server-instantie rechtstreeks queries uitvoeren op een andere SQL Server of een externe databron (zoals PostgreSQL of Oracle via OLE DB/ODBC). Dit wordt in bestaande omgevingen gebruikt voor rapportages over meerdere databases heen, maar brengt serieuze risico's mee op het gebied van beveiliging, stabiliteit en performance.

## Risico's en betere alternatieven

Beoordeel voor nieuwe koppelingen altijd of een Linked Server echt nodig is:

| Aspect | Linked Server risico | Aanbevolen alternatief |
| --- | --- | --- |
| Beveiliging | Vast opgeslagen SQL-login met te ruime rechten (vaak `sa` of `db_owner`) | Dedicated service-account met least-privilege views of applicatie-API |
| Authenticatie | Kerberos double-hop probleem bij Windows Authentication tussen drie machines | Constrained Delegation correct inrichten of data ontkoppelen via ETL |
| Performance | Cross-server `JOIN` haalt soms volledige tabellen over het netwerk binnen | `OPENQUERY` voor remote filtering, of periodieke ETL/SSIS naar datawarehouse |
| Beschikbaarheid | Storing op bronserver laat afhankelijke queries op hoofdsysteem vastlopen | Asynchrone replicatie, staging-tabellen of message queue |

> [!VERIFIEER] De beschikbare OLE DB-provider verschilt per SQL Server-versie: `MSOLEDBSQL` (Microsoft OLE DB Driver for SQL Server) vervangt het verouderde `SQLNCLI`. Controleer in SSMS onder Server Objects -> Linked Servers -> Providers welke driver op de server is geinstalleerd.

## Configuratie met minimale rechten

Als een Linked Server toch vereist is tussen `SRV-MSSQL01` en `SRV-MSSQL02` (`10.20.10.32`), richt deze dan in met een specifieke read-only SQL-login in plaats van gedeelde adminrechten en schakel `RPC Out` alleen in wanneer remote stored procedures echt nodig zijn:

```sql change admin
EXEC master.dbo.sp_addlinkedserver
    @server = N'LNK_RAPPORTAGE',
    @srvproduct = N'',
    @provider = N'MSOLEDBSQL',
    @datasrc = N'SRV-MSSQL02.contoso.local';

EXEC master.dbo.sp_addlinkedsrvlogin
    @rmtsrvname = N'LNK_RAPPORTAGE',
    @useself = N'False',
    @locallogin = N'CONTOSO\svc_rapportage',
    @rmtuser = N'ro_rapportage',
    @rmtpassword = N'SterkReadOnlyWachtwoord!';
```

Voer remote filtering uit via `OPENQUERY` zodat de doelserver de `WHERE`-selectie uitvoert in plaats van de lokale server:

```sql safe
SELECT klant_id, totaalbedrag
FROM OPENQUERY(
    LNK_RAPPORTAGE,
    'SELECT klant_id, totaalbedrag FROM dbo.vw_factuur_overzicht WHERE boekjaar = 2026'
);
```

## Voorbeeld

Verificatie van de Linked Server-verbinding via `sqlcmd` op `SRV-MSSQL01`:

```text output
1> EXEC master.dbo.sp_testlinkedserver N'LNK_RAPPORTAGE';
2> GO
(0 rows affected)
1> SELECT name, provider, data_source, is_rpc_out_enabled FROM sys.servers WHERE is_linked = 1;
2> GO
name             provider     data_source                is_rpc_out_enabled
---------------- ------------ -------------------------- ------------------
LNK_RAPPORTAGE   MSOLEDBSQL   SRV-MSSQL02.contoso.local                   0
(1 rows affected)
```

## Veelvoorkomende fouten

- **Vierdelige namen gebruiken voor grote joins**: `SELECT ... FROM LNK_RAPPORTAGE.Verkoop.dbo.Facturen` met een lokale `JOIN` kan leiden tot volledige tabelscans over het netwerk en zware tempdb-belasting.
- **Mapping voor elke lokale gebruiker openzetten**: zonder specifieke `@locallogin`-mapping krijgt elke gebruiker met toegang tot `SRV-MSSQL01` automatisch toegang tot de remote database.
- **Kerberos double-hop niet geconfigureerd**: foutmelding `Login failed for user 'NT AUTHORITY\ANONYMOUS LOGON'` treedt op als `@useself = 'True'` wordt gebruikt zonder SPN's en Constrained Delegation in Active Directory.
- **Onversleutelde verbinding over het netwerk**: schakel TLS-encryptie in op de SQL Server-instanties zodat gegevens en inloggegevens via de Linked Server versleuteld blijven.

## Controle achteraf

Controleer periodiek alle bestaande Linked Servers en hun login-mappings op overmatige rechten:

```sql safe
SELECT s.name AS linked_server,
       s.data_source,
       ll.local_principal_id,
       ll.uses_self_credential,
       ll.remote_name
FROM sys.servers s
LEFT JOIN sys.linked_logins ll ON s.server_id = ll.server_id
WHERE s.is_linked = 1;
```
