---
id: mysql-binlog-point-in-time-recovery
title: MySQL/MariaDB point-in-time recovery met binaire logs (binlog)
category: applicaties-databases
subcategory: MySQL/MariaDB
description: Een MySQL- of MariaDB-database terugzetten tot een exact tijdstip door een volledige dump te herstellen en daarna de binaire logs af te spelen met mysqlbinlog.
kind: procedure
platform: Linux, Windows (MySQL 8.x, MariaDB 10.x/11.x)
difficulty: gevorderd
tech: [MySQL, MariaDB, mysqlbinlog, mysqldump]
tags: [binlog, binary log, binaire logs, point-in-time recovery, pitr, mysqlbinlog, herstel, restore, log_bin, SHOW BINARY LOGS, start-datetime, stop-datetime, back-up, rpo]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-backup-restore, database-backupstrategie-rpo-rto, mysql-mariadb-installatie-beheer-cli, mysql-replica-status-diagnose]
rights: Databasebeheerder (SUPER of BINLOG-rechten) en leesrechten op de binlogmap
status: general
errorcodes: []
source: MySQL Reference Manual - Point-in-Time (Incremental) Recovery | https://dev.mysql.com/doc/refman/8.0/en/point-in-time-recovery.html | official | niet live gecontroleerd (2026-12)
source: MariaDB Knowledge Base - mysqlbinlog | https://mariadb.com/kb/en/mysqlbinlog/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Met een dump (back-up) kom je terug op het moment van de back-up. Alles wat daarna is gewijzigd, is weg. De **binaire logs** (binlogs) bevatten alle wijzigende statements of rij-wijzigingen. Door na het terugzetten van de dump de binlogs tot een gekozen moment af te spelen, kom je uit op bijvoorbeeld "vlak voor die foute `DELETE`". Dit heet point-in-time recovery (PITR).

## Wanneer gebruik je dit?

- Iemand heeft per ongeluk gegevens verwijderd of een tabel gedropt en de dump van vannacht is te oud.
- Je RPO (maximaal acceptabel dataverlies) is kleiner dan de interval tussen twee volledige back-ups.
- Je wilt een testomgeving terugzetten naar een specifiek moment.

> [!LET OP] PITR werkt alleen als de binlog **al aanstond voor het incident** en de binlogs bewaard zijn. Zet je logging pas aan nadat het mis is gegaan, dan is er niets om af te spelen. MySQL 8.0 heeft binary logging standaard aan; MariaDB niet.

## Voorbereiding: binlog aanzetten en controleren

In `my.cnf` (Linux) of `my.ini` (Windows), sectie `[mysqld]`:

```ini change
[mysqld]
server-id        = 1
log_bin          = mysql-bin
binlog_format    = ROW
# MySQL 8.0: bewaartermijn in seconden (7 dagen)
binlog_expire_logs_seconds = 604800
```

Controleer de status (alleen lezen):

```sql safe
SHOW VARIABLES LIKE 'log_bin';
SHOW BINARY LOGS;
SHOW MASTER STATUS;
```

> [!INFO] In MySQL 8.4 is `SHOW MASTER STATUS` vervangen door `SHOW BINARY LOG STATUS`; in MariaDB blijft `SHOW MASTER STATUS` werken. Controleer de syntaxis voor jouw versie.

## Stap 1: dump maken die de binlogpositie vastlegt

Maak de back-up consistent en leg de binlogpositie vast, zodat je weet waar het afspelen moet beginnen:

```bash safe
mysqldump --single-transaction --routines --triggers --events --flush-logs --all-databases -u root -p > /backup/full-2026-12-01.sql
```

`--flush-logs` sluit de huidige binlog en start een nieuwe, zodat de dump aansluit op een nieuw binlogbestand. Voor de exacte positie in de dump gebruik je in MySQL `--source-data=2` (vanaf 8.0.26; oudere versies en MariaDB: `--master-data=2`). De dump bevat dan een commentaarregel met bestandsnaam en positie.

## Stap 2: herstel uitvoeren

1. Zet de applicatie in onderhoud of blokkeer schrijfverkeer, zodat er tijdens het herstel geen nieuwe wijzigingen binnenkomen.
2. Zoek de foutieve gebeurtenis op: tijdstip of positie.
3. Herstel de volledige dump.
4. Speel de binlogs af tot net vóór de foutieve gebeurtenis.

Foutief moment opzoeken in de binlog (leest alleen):

```bash safe
mysqlbinlog --base64-output=decode-rows -v --start-datetime="2026-12-01 09:00:00" --stop-datetime="2026-12-01 11:00:00" /var/lib/mysql/mysql-bin.000012 | less
```

Dump terugzetten (overschrijft bestaande data met de inhoud van de dump):

```bash danger
mysql -u root -p < /backup/full-2026-12-01.sql
```

Binlog afspelen tot net voor het incident. Het filteren op tijd of positie gebeurt met `--start-*` en `--stop-*`:

```bash change
mysqlbinlog --start-position=157 --stop-datetime="2026-12-01 10:14:59" /var/lib/mysql/mysql-bin.000012 /var/lib/mysql/mysql-bin.000013 | mysql -u root -p
```

## Parameters van mysqlbinlog

| Optie | Betekenis |
| --- | --- |
| `--start-datetime` / `--stop-datetime` | Begin en einde als tijdstip (servertijdzone) |
| `--start-position` / `--stop-position` | Begin en einde als byte-positie in het binlogbestand |
| `--base64-output=decode-rows -v` | Rij-events leesbaar tonen (alleen voor inspectie, niet om af te spelen) |
| `--database=naam` | Alleen events van een database (let op gedrag bij ROW-formaat) |

Geef meerdere binlogbestanden in één aanroep mee, in volgorde, zodat het afspelen één doorlopende stroom is.

## Voorbeeld van verwachte uitvoer

```text output
mysql> SHOW BINARY LOGS;
+------------------+-----------+-----------+
| Log_name         | File_size | Encrypted |
+------------------+-----------+-----------+
| mysql-bin.000012 |   1048712 | No        |
| mysql-bin.000013 |    214387 | No        |
+------------------+-----------+-----------+
```

## Veelvoorkomende fouten

- **Binlog is al verwijderd** door de bewaartermijn: herstel tot dat moment is onmogelijk. Stem de bewaartermijn af op de interval tussen volledige back-ups plus marge.
- **Tijdzone-verschil**: `--stop-datetime` gebruikt de tijdzone van de server waarop `mysqlbinlog` draait. Controleer of die overeenkomt met de logtijd.
- **Stoppen op de foutieve transactie zelf**: kies een positie net vóór het incident (`--stop-position`), niet erna.
- Binlogs met `binlog_format=STATEMENT` en niet-deterministische functies kunnen anders uitpakken bij afspelen.

## Controle achteraf

- Tel rijen of controleer de betrokken tabel(len) op de verwachte staat.
- `SHOW BINARY LOGS;` en de foutlog (`error.log`) controleren op fouten.
- Maak direct daarna een nieuwe volledige back-up en documenteer wat is hersteld.

> [!WAARSCHUWING] Test deze procedure op een kopie of testserver voordat je haar op productie nodig hebt. Een PITR-procedure die nooit is geoefend, werkt zelden in één keer.

***

Bronnotitie: dit artikel is niet live gecontroleerd tegen de actuele documentatie.
---
id: mysql-show-status-variables-processlist-kill
title: MySQL/MariaDB live bekijken: SHOW STATUS, VARIABLES, PROCESSLIST en KILL
category: applicaties-databases
subcategory: MySQL/MariaDB
description: Met SHOW STATUS, SHOW VARIABLES en SHOW PROCESSLIST de toestand van een MySQL- of MariaDB-server inspecteren, trage of vastgelopen queries herkennen en gericht beëindigen met KILL.
kind: command
platform: Linux, Windows (MySQL 8.x, MariaDB 10.x/11.x)
difficulty: gemiddeld
tech: [MySQL, MariaDB, SQL]
tags: [show status, show variables, show processlist, kill, kill query, threads_connected, max_connections, too many connections, trage query, long running query, information_schema.processlist, monitoring, mysql beheer]
wp: [P2-K1-W3, B1-K3-W2]
related: [mysql-slow-query-pt-query-digest-optimalisatie, mysql-innodb-deadlock-diagnose, mysql-mariadb-installatie-beheer-cli, database-connection-pool-uitputting-diagnose]
rights: PROCESS-recht om alle sessies te zien; SUPER/CONNECTION_ADMIN om andermans sessies te beëindigen
status: general
errorcodes: [1040, 1205]
source: MySQL Reference Manual - SHOW PROCESSLIST | https://dev.mysql.com/doc/refman/8.0/en/show-processlist.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Wanneer een applicatie traag is of "Too many connections" meldt, wil je zien wat de server nu doet. `SHOW STATUS` geeft tellers, `SHOW VARIABLES` de actieve instellingen en `SHOW PROCESSLIST` de lopende sessies. Met `KILL` beëindig je een sessie.

## Instellingen en tellers bekijken

Alle opdrachten hieronder lezen alleen. Met `LIKE` filter je op een patroon (`%` is jokerteken).

```sql safe
SHOW VARIABLES LIKE 'max_connections';
SHOW VARIABLES LIKE 'innodb_buffer_pool_size';
SHOW GLOBAL STATUS LIKE 'Threads_connected';
SHOW GLOBAL STATUS LIKE 'Threads_running';
SHOW GLOBAL STATUS LIKE 'Max_used_connections';
SHOW GLOBAL STATUS LIKE 'Uptime';
SHOW GLOBAL STATUS LIKE 'Slow_queries';
```

| Teller | Betekenis |
| --- | --- |
| `Threads_connected` | Aantal open verbindingen nu |
| `Threads_running` | Sessies die op dit moment echt een query uitvoeren |
| `Max_used_connections` | Hoogste aantal gelijktijdige verbindingen sinds start |
| `Uptime` | Seconden sinds de laatste start (counters beginnen dan opnieuw) |
| `Slow_queries` | Aantal queries langer dan `long_query_time` |

`GLOBAL` toont de waarde voor de hele server, `SESSION` voor je eigen verbinding. Zonder keuze geldt `SESSION`.

## Lopende sessies bekijken

```sql safe
SHOW FULL PROCESSLIST;
```

De kolom `Info` bevat bij `FULL` de volledige querytekst (anders afgekapt). Belangrijke kolommen: `Id` (sessienummer), `User`, `Host`, `db`, `Command`, `Time` (seconden in de huidige toestand), `State`, `Info`.

Gefilterd en gesorteerd via `information_schema`:

```sql safe
SELECT ID, USER, HOST, DB, COMMAND, TIME, STATE, LEFT(INFO, 120) AS query
FROM information_schema.PROCESSLIST
WHERE COMMAND <> 'Sleep'
ORDER BY TIME DESC
LIMIT 20;
```

## Een sessie beëindigen met KILL

Eerst `KILL QUERY` proberen: dit stopt alleen de lopende query, de verbinding blijft bestaan. `KILL` (of `KILL CONNECTION`) verbreekt de hele verbinding.

```sql danger
KILL QUERY 4821;
```

```sql danger
KILL 4821;
```

> [!WAARSCHUWING] Een `KILL` op een sessie die midden in een grote `UPDATE`, `DELETE` of `ALTER TABLE` zit, laat InnoDB de wijziging terugdraaien (rollback). Dat kan langer duren dan de query zelf. Start de kill niet herhaaldelijk; wacht tot de rollback klaar is en controleer met `SHOW ENGINE INNODB STATUS`.

> [!LET OP] Beëindig nooit blindelings alle sessies van een applicatiegebruiker. Bepaal eerst wie de querytekst veroorzaakt en of een herstart van de applicatie dezelfde query meteen opnieuw start.

## Voorbeeld van verwachte uitvoer

```text output
+------+---------+-----------------+--------+---------+------+----------+-----------------------------+
| Id   | User    | Host            | db     | Command | Time | State    | Info                        |
+------+---------+-----------------+--------+---------+------+----------+-----------------------------+
| 4821 | webapp  | 10.0.20.15:51822| shopdb | Query   |  312 | Sending  | SELECT * FROM orders WHERE  |
|   17 | root    | localhost       | NULL   | Query   |    0 | init     | SHOW FULL PROCESSLIST       |
+------+---------+-----------------+--------+---------+------+----------+-----------------------------+
```

Hier loopt sessie 4821 al 312 seconden. Dat is verdacht voor een webapplicatie.

## Veelvoorkomende fouten

- **Fout 1040 "Too many connections"**: `Threads_connected` zit op `max_connections`. Zoek de oorzaak (connectielekken, pool te groot) voordat je de limiet verhoogt. Het MySQL-account met SUPER/CONNECTION_ADMIN mag nog één extra verbinding openen om te kunnen ingrijpen.
- **Fout 1205 "Lock wait timeout exceeded"**: een andere transactie houdt een lock vast. Zie het deadlock-artikel voor analyse.
- Je ziet maar je eigen sessies: je account mist het PROCESS-recht.

## Controle achteraf

Voer `SHOW FULL PROCESSLIST;` opnieuw uit en controleer dat de sessie weg is of de `Time` weer laag staat. Noteer de querytekst en gebruiker voor de oorzaakanalyse (slow query log, indexen).

***

Bronnotitie: niet live gecontroleerd tegen de actuele documentatie.
---
id: mysql-mysqldump-opties-naslag
title: mysqldump opties naslag: consistent, gedeeltelijk en met routines
category: applicaties-databases
subcategory: MySQL/MariaDB
description: Welke mysqldump-opties je kiest voor een consistente InnoDB-dump, een dump van één tabel of alleen het schema, en hoe je de dump terugzet en controleert.
kind: reference
platform: Linux, Windows (MySQL 8.x, MariaDB 10.x/11.x)
difficulty: gemiddeld
tech: [MySQL, MariaDB, mysqldump]
tags: [mysqldump, single-transaction, routines, triggers, events, no-data, all-databases, databases, ignore-table, where, dump, sql dump, back-up, logische back-up, gzip, mysqlpump]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-backup-restore, mysql-binlog-point-in-time-recovery, database-backupstrategie-rpo-rto, mysql-mariadb-installatie-beheer-cli]
rights: SELECT, SHOW VIEW, TRIGGER, EVENT en LOCK TABLES op de te dumpen objecten
status: general
errorcodes: []
source: MySQL Reference Manual - mysqldump | https://dev.mysql.com/doc/refman/8.0/en/mysqldump.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Dit is een naslag voor de belangrijkste `mysqldump`-opties en de combinaties die je in de praktijk gebruikt. De basis (wat een dump is en hoe je restore) staat in het artikel over back-up en restore van databases; hier staan de keuzes per scenario.

## Wanneer gebruik je dit?

- Je moet een dump maken van een draaiende productiedatabase zonder die te blokkeren.
- Je wilt alleen het schema, één tabel of een subset van de rijen.
- Je wilt weten waarom functies, triggers of events ontbreken na een restore.

## Opties

| Optie | Effect |
| --- | --- |
| `--single-transaction` | Consistente momentopname voor InnoDB zonder tabellen te vergrendelen |
| `--routines` | Neem stored procedures en functies mee |
| `--triggers` | Triggers meenemen (staat standaard aan) |
| `--events` | Events (scheduler) meenemen |
| `--databases db1 db2` | Meer databases, met `CREATE DATABASE`/`USE` in de dump |
| `--all-databases` | Alle databases, inclusief de systeemdatabase `mysql` met gebruikers |
| `--no-data` | Alleen structuur, geen rijen |
| `--no-create-info` | Alleen data, geen `CREATE TABLE` |
| `--ignore-table=db.tabel` | Tabel overslaan (herhaalbaar) |
| `--where="kolom>100"` | Alleen rijen die aan de voorwaarde voldoen |
| `--quick` | Rij voor rij uitlezen, bespaart geheugen bij grote tabellen |
| `--set-gtid-purged=OFF` | GTID-informatie niet in de dump zetten (MySQL met GTID) |

> [!LET OP] `--single-transaction` geeft alleen een consistente dump voor transactionele tabellen (InnoDB). MyISAM-tabellen worden niet beschermd; gebruik daarvoor `--lock-all-tables` (blokkeert schrijven tijdens de dump).

## Recepten

Volledige consistente dump van één database, ingepakt met gzip:

```bash safe
mysqldump --single-transaction --routines --triggers --events -u backup -p shopdb | gzip > /backup/shopdb-2026-12-01.sql.gz
```

Alleen het schema van alle databases:

```bash safe
mysqldump --no-data --all-databases -u backup -p > /backup/schema-alles.sql
```

Eén tabel, alleen recente rijen:

```bash safe
mysqldump --single-transaction -u backup -p --where="besteldatum >= '2026-01-01'" shopdb orders > /backup/orders-2026.sql
```

Grote logtabel overslaan:

```bash safe
mysqldump --single-transaction -u backup -p --ignore-table=shopdb.audit_log shopdb > /backup/shopdb-zonder-audit.sql
```

Dump terugzetten uit een gzip-bestand. Dit overschrijft tabellen met dezelfde naam (de dump bevat standaard `DROP TABLE IF EXISTS`):

```bash danger
gunzip < /backup/shopdb-2026-12-01.sql.gz | mysql -u root -p shopdb
```

## Controle van de dump

```bash safe
ls -lh /backup/shopdb-2026-12-01.sql.gz
gunzip -c /backup/shopdb-2026-12-01.sql.gz | tail -n 3
```

Een geslaagde dump eindigt met een regel als `-- Dump completed on 2026-12-01 ...`. Ontbreekt die, dan is de dump afgebroken en niet bruikbaar.

## Veelvoorkomende fouten

- **Lege of afgekapte dump** doordat het wachtwoord in een script ontbreekt of de schijf vol is: controleer de exitcode (`echo $?`) en de laatste regel.
- **Functies en events ontbreken na restore**: `--routines` en `--events` vergeten.
- **Gebruikers ontbreken**: ze staan in de database `mysql`; alleen `--all-databases` neemt die mee.
- Tabellen met `DEFINER=` van een niet-bestaande gebruiker veroorzaken fouten bij restore op een andere server.

> [!WAARSCHUWING] Zet wachtwoorden niet in de opdrachtregel (`-pGeheim`); die verschijnt in de proceslijst. Gebruik `-p` met prompt of een beveiligd optiebestand met `--defaults-extra-file`.

***

Bronnotitie: niet live gecontroleerd.
---
id: mysql-my-cnf-my-ini-belangrijke-opties
title: my.cnf en my.ini: belangrijke MySQL/MariaDB-opties en configuratievolgorde
category: applicaties-databases
subcategory: MySQL/MariaDB
description: Waar het MySQL- of MariaDB-configuratiebestand staat, hoe secties en volgorde werken en welke opties (bind-address, max_connections, innodb_buffer_pool_size, tekenset) je als beheerder het vaakst instelt.
kind: reference
platform: Linux, Windows (MySQL 8.x, MariaDB 10.x/11.x)
difficulty: gemiddeld
tech: [MySQL, MariaDB]
tags: [my.cnf, my.ini, mysqld, bind-address, max_connections, innodb_buffer_pool_size, character-set-server, utf8mb4, print-defaults, configuratie, option file, mysqld.cnf, datadir, port]
wp: [P2-K1-W3, B1-K3-W1]
related: [mysql-mariadb-slow-query-log-my-cnf, mysql-show-status-variables-processlist-kill, mysql-mariadb-installatie-beheer-cli, mysql-innodb-buffer-pool-monitoren]
rights: Schrijfrechten op het configuratiebestand (root of Administrator) en herstart van de service
status: general
errorcodes: []
source: MySQL Reference Manual - Using Option Files | https://dev.mysql.com/doc/refman/8.0/en/option-files.html | official | niet live gecontroleerd (2026-12)
---
## Doel

De MySQL/MariaDB-server leest bij het starten een of meer optiebestanden. Daarin stel je poort, netwerkbinding, geheugen en logging in. Weten welk bestand actief is en hoe de volgorde werkt, voorkomt dat je een instelling wijzigt die de server niet leest.

## Locaties

| Platform | Typische locatie |
| --- | --- |
| Debian/Ubuntu (MySQL) | `/etc/mysql/my.cnf`, met `mysql.conf.d/mysqld.cnf` |
| Debian/Ubuntu (MariaDB) | `/etc/mysql/my.cnf`, met `mariadb.conf.d/*.cnf` |
| RHEL/Rocky | `/etc/my.cnf` en `/etc/my.cnf.d/` |
| Windows (MySQL) | `my.ini` onder `C:\ProgramData\MySQL\MySQL Server 8.0\` |

De exacte locatie hangt van versie en pakket af. De server meldt zelf welke bestanden en in welke volgorde hij leest:

```bash safe
mysqld --help --verbose | grep -A1 "Default options"
```

Actieve opties tonen die uit de optiebestanden komen:

```bash safe
mysqld --print-defaults
```

> [!INFO] Bij meerdere bestanden wint de laatst gelezen waarde. Staat dezelfde optie in twee bestanden, dan bepaalt de leesvolgorde de uitkomst; een los bestand in `conf.d` kan dus een eerdere instelling overschrijven.

## Secties

Een optiebestand is opgedeeld in groepen tussen blokhaken. `[mysqld]` geldt voor de server, `[client]` voor alle clientprogramma's, `[mysql]` voor de `mysql`-client en `[mysqldump]` voor `mysqldump`. Servers van MariaDB lezen daarnaast `[mariadb]` en `[mariadbd]`.

## Veelgebruikte opties

```ini change
[mysqld]
port                    = 3306
bind-address            = 127.0.0.1
max_connections         = 200
character-set-server    = utf8mb4
collation-server        = utf8mb4_unicode_ci
innodb_buffer_pool_size = 2G
innodb_file_per_table   = 1
slow_query_log          = 1
long_query_time         = 2

[client]
default-character-set   = utf8mb4
```

| Optie | Uitleg |
| --- | --- |
| `bind-address` | Op welk IP-adres de server luistert. `127.0.0.1` = alleen lokaal; `0.0.0.0` = alle interfaces |
| `max_connections` | Maximaal aantal gelijktijdige verbindingen |
| `innodb_buffer_pool_size` | Geheugen voor InnoDB-cache; op een dedicated databaseserver vaak een groot deel van het RAM |
| `character-set-server` | Standaardtekenset; `utf8mb4` ondersteunt alle Unicode-tekens |
| `innodb_file_per_table` | Elke tabel in een eigen bestand (standaard aan in recente versies) |
| `datadir` | Map met de databasebestanden; wijzig dit alleen met een bewuste verhuisprocedure |

## Wijzigen en toepassen

1. Maak een kopie van het bestand (`cp my.cnf my.cnf.bak`).
2. Pas één optie tegelijk aan.
3. Herstart de service; een dynamische variabele kun je vaak ook zonder herstart zetten met `SET GLOBAL`, maar die waarde vervalt bij de volgende herstart.

```bash change admin
sudo systemctl restart mysql
```

(Bij MariaDB heet de service meestal `mariadb`; bij RHEL-varianten `mysqld`.)

Dynamische wijziging, alleen geldig tot de volgende herstart:

```sql change
SET GLOBAL max_connections = 300;
```

## Controle achteraf

```sql safe
SHOW VARIABLES LIKE 'bind_address';
SHOW VARIABLES LIKE 'max_connections';
SHOW VARIABLES LIKE 'character_set_server';
```

Controleer ook de foutlog: bij een onbekende of verkeerd gespelde optie weigert de server vaak te starten.

## Veelvoorkomende fouten

- De server start niet na een wijziging: typefout in een optienaam of waarde zoals `2GB` waar `2G` hoort. Lees de foutlog.
- `bind-address = 0.0.0.0` zonder firewallregel stelt de database bloot aan het netwerk. Beperk toegang met firewall en accountrechten.
- Wijziging heeft geen effect: de optie staat in een bestand dat de server niet leest of wordt overschreven door een later bestand.

> [!WAARSCHUWING] Verlaag `innodb_buffer_pool_size` of `max_connections` niet blind op productie; controleer eerst het geheugengebruik. Te hoge waarden kunnen het OS laten swappen.

***

Bronnotitie: niet live gecontroleerd.
---
id: mysql-rollen-aanmaken-grant-revoke
title: MySQL/MariaDB-rollen: CREATE ROLE, GRANT en REVOKE met minimale rechten
category: applicaties-databases
subcategory: MySQL/MariaDB
description: Rechten bundelen in rollen (MySQL 8 en MariaDB), toewijzen aan accounts, controleren met SHOW GRANTS en intrekken met REVOKE volgens least privilege.
kind: procedure
platform: Linux, Windows (MySQL 8.x, MariaDB 10.x/11.x)
difficulty: gemiddeld
tech: [MySQL, MariaDB, SQL]
tags: [create role, grant, revoke, show grants, least privilege, set default role, rollen, rechten, mysql.user, drop user, account, minimale rechten, autorisatie]
wp: [P2-K1-W3, B1-K3-W2]
related: [mysql-mariadb-gebruikers-grants-mysqlcheck, sql-gebruikers-rollen-rechten, database-beveiliging-least-privilege-auditing, mysql-mariadb-installatie-beheer-cli]
rights: CREATE USER, CREATE ROLE en GRANT OPTION (of een beheeraccount als root)
status: general
errorcodes: [1044, 1045, 1396]
source: MySQL Reference Manual - Using Roles | https://dev.mysql.com/doc/refman/8.0/en/roles.html | official | niet live gecontroleerd (2026-12)
source: MariaDB Knowledge Base - Roles | https://mariadb.com/kb/en/roles_overview/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een rol is een benoemde set rechten. In plaats van elke gebruiker apart `GRANT`-regels te geven, maak je rollen als `app_lezer` en `app_schrijver` en wijs je gebruikers aan een rol toe. Wijzigt het beleid, dan pas je de rol aan en hoef je niet elk account aan te raken.

## Wanneer gebruik je dit?

- Meerdere accounts hebben dezelfde rechten nodig (bijvoorbeeld rapportagegebruikers).
- Je wilt volgens het least-privilege-principe alleen de noodzakelijke rechten verlenen.
- Je moet bij een personeelswissel snel rechten kunnen wijzigen.

> [!INFO] Rollen bestaan in MySQL vanaf 8.0 en in MariaDB vanaf 10.0.5. Het gedrag verschilt: in MySQL moet een rol voor een gebruiker actief zijn (default role), in MariaDB gebruik je `SET DEFAULT ROLE ... FOR gebruiker` of `SET ROLE`.

## Procedure (MySQL 8)

```sql change
CREATE ROLE 'app_lezer', 'app_schrijver';
GRANT SELECT ON shopdb.* TO 'app_lezer';
GRANT SELECT, INSERT, UPDATE, DELETE ON shopdb.* TO 'app_schrijver';

CREATE USER 'rapport'@'10.0.20.%' IDENTIFIED BY 'VervangDitWachtwoord!';
GRANT 'app_lezer' TO 'rapport'@'10.0.20.%';
SET DEFAULT ROLE 'app_lezer' TO 'rapport'@'10.0.20.%';
```

Voorbeeldwaarden: database `shopdb`, account `rapport` mag alleen vanaf het subnet `10.0.20.0/24` verbinden. Kies een eigen sterk wachtwoord.

In MariaDB gebruik je dezelfde grondvorm; de laatste regel wordt `SET DEFAULT ROLE app_lezer FOR 'rapport'@'10.0.20.%';`.

## Controleren

```sql safe
SHOW GRANTS FOR 'rapport'@'10.0.20.%';
SHOW GRANTS FOR 'rapport'@'10.0.20.%' USING 'app_lezer';
SHOW GRANTS FOR 'app_lezer';
SELECT CURRENT_ROLE();
```

`SHOW GRANTS ... USING rol` toont in MySQL de rechten die via de rol gelden. `CURRENT_ROLE()` laat zien welke rol in jouw sessie actief is.

## Rechten intrekken en opruimen

```sql danger
REVOKE INSERT, UPDATE, DELETE ON shopdb.* FROM 'app_schrijver';
REVOKE 'app_lezer' FROM 'rapport'@'10.0.20.%';
DROP USER 'rapport'@'10.0.20.%';
DROP ROLE 'app_lezer';
```

Een `DROP USER` verwijdert het account definitief; sessies die al open zijn kunnen nog doorlopen tot ze sluiten (beëindig ze zo nodig met `KILL`).

## Veelvoorkomende fouten

| Code | Betekenis | Oplossing |
| --- | --- | --- |
| 1044 | Toegang tot database geweigerd voor dit account | Controleer `SHOW GRANTS` en of de rol actief is |
| 1045 | Verkeerde gebruikersnaam of wachtwoord | Wachtwoord en host-deel (`'user'@'host'`) controleren |
| 1396 | Operatie `CREATE USER` of `DROP USER` mislukt | Account bestaat al of bestaat niet; controleer `mysql.user` |

- Rechten lijken niet te werken: de rol is toegekend maar niet als default role gezet.
- `GRANT ALL PRIVILEGES ON *.*` is bijna nooit nodig voor een applicatie. Beperk tot de eigen database.

> [!WAARSCHUWING] Geef applicatie-accounts nooit `SUPER`, `FILE` of `GRANT OPTION` tenzij onderbouwd. Wie `FILE` heeft, kan bestanden lezen en schrijven op de server.

***

Bronnotitie: niet live gecontroleerd.
---
id: database-beveiliging-least-privilege-auditing
title: Databasebeveiliging: least privilege, versleuteling en auditing (concept en controles)
category: applicaties-databases
subcategory: Databasebeveiliging
description: Praktische basismaatregelen om een databaseserver te beveiligen: minimale rechten, netwerkbeperking, versleuteling onderweg en in rust, auditing en periodieke controles voor MySQL/MariaDB, SQL Server en PostgreSQL.
kind: concept
platform: MySQL/MariaDB, SQL Server, PostgreSQL
difficulty: gemiddeld
tech: [MySQL, MariaDB, SQL Server, PostgreSQL, TLS]
tags: [database beveiliging, least privilege, minimale rechten, tde, tls, versleuteling, auditing, audit, pgaudit, sql server audit, server_audit, hardening, sa-account, service-account, patching, back-up versleuteling, database security]
wp: [P2-K1-W3, B1-K3-W2]
related: [mysql-rollen-aanmaken-grant-revoke, sql-server-logins-users-rollen, postgresql-rollen-rechten-pg-hba, sql-injectie-voorkomen-prepared-statements, sql-server-backup-encryptie-certificaatbeheer]
rights: Databasebeheerder; sommige controles vragen sysadmin of superuser
status: general
errorcodes: []
source: CIS Benchmarks - database benchmarks (hoofdpagina) | https://www.cisecurity.org/cis-benchmarks | general | niet live gecontroleerd (2026-12)
source: Microsoft Learn - SQL Server security center | https://learn.microsoft.com/en-us/sql/relational-databases/security/security-center-for-sql-server-database-engine-and-azure-sql-database | official | niet live gecontroleerd (2026-12)
---
## Doel

Een database bevat meestal de waardevolste gegevens van een organisatie. Dit artikel geeft een checklist van maatregelen in lagen: wie komt erbij (rechten), hoe komt hij erbij (netwerk en versleuteling), en hoe zie je wat er gebeurd is (auditing).

## Wanneer gebruik je dit?

- Bij het inrichten van een nieuwe databaseserver.
- Bij een periodieke beveiligingscontrole of audit.
- Na een incident, om de blootstelling te beoordelen.

## Laag 1: least privilege

- Geef elke applicatie een eigen account met alleen rechten op de eigen database (lees/schrijf), niet op de hele server.
- Gebruik geen gedeelde beheeraccounts; gebruik persoonlijke accounts of rollen zodat acties herleidbaar zijn.
- Houd beheerrollen (`root`, `sysadmin`, PostgreSQL-`superuser`) klein en vervang standaardaccounts of geef ze sterke wachtwoorden.
- Draai de databaseservice onder een eigen serviceaccount zonder interactieve login en zonder domeinbeheerrechten.

Controle per systeem (alleen lezen):

```sql safe
SELECT user, host, Super_priv, Grant_priv FROM mysql.user WHERE Super_priv = 'Y' OR Grant_priv = 'Y';
```

```sql safe
SELECT sp.name, sp.is_disabled
FROM sys.server_role_members rm
JOIN sys.server_principals r ON r.principal_id = rm.role_principal_id AND r.name = 'sysadmin'
JOIN sys.server_principals sp ON sp.principal_id = rm.member_principal_id;
```

```sql safe
SELECT rolname, rolsuper, rolcreaterole, rolcreatedb, rolcanlogin FROM pg_roles WHERE rolsuper OR rolcreaterole;
```

(De eerste query geldt voor MySQL met de kolommen in `mysql.user`; MariaDB-versies kunnen kolommen anders weergeven.)

## Laag 2: netwerk

- Laat de database alleen luisteren op het netwerk waar dat nodig is (`bind-address` in MySQL, `listen_addresses` in PostgreSQL).
- Beperk in de firewall de poort (3306, 1433, 5432) tot de applicatieservers en beheerhosts.
- PostgreSQL: beperk toegang per bron in `pg_hba.conf` en gebruik geen `trust`-regels buiten lokaal testen.
- Zet de database nooit rechtstreeks op het internet.

## Laag 3: versleuteling

| Soort | Doel | Voorbeelden |
| --- | --- | --- |
| In transit | Verbinding client-server afschermen | TLS: `require_secure_transport` (MySQL), `Force Encryption` (SQL Server), `ssl = on` (PostgreSQL) |
| In rust | Bestanden en back-ups beschermen | TDE (SQL Server, in bepaalde edities), InnoDB-tablespace-encryptie (MySQL), schijfversleuteling |
| Back-ups | Gestolen back-up onleesbaar maken | Versleutelde back-ups, sleutel apart bewaren |

> [!LET OP] Versleuteling in rust beschermt tegen diefstal van schijf of back-up, niet tegen een gebruiker met toegang tot de database. Bewaar sleutels en certificaten apart van de back-ups; zonder sleutel is de back-up onbruikbaar.

## Laag 4: auditing

Auditing legt vast wie wat deed (aanmelden, rechtenwijzigingen, toegang tot gevoelige tabellen).

- SQL Server: **SQL Server Audit** (serveraudit plus audit-specificaties), schrijft naar bestand of Windows-log.
- MariaDB: de plugin `server_audit`. MySQL Community kent geen volledig audit-plugin; de uitgebreide audit hoort bij MySQL Enterprise Edition.
- PostgreSQL: de extensie `pgaudit`, naast de standaard loginstellingen (`log_connections`, `log_statement`).

Bewaar auditlogs buiten de databaseserver zelf (bijvoorbeeld in een centrale logserver) en bepaal de bewaartermijn.

## Laag 5: onderhoud

1. Patch de database en het besturingssysteem volgens een vast schema; test eerst.
2. Verwijder voorbeelddatabases, ongebruikte accounts en oude logins.
3. Controleer periodiek de rechten (zie de queries hierboven) en leg de resultaten vast.
4. Test minstens jaarlijks een herstel uit versleutelde back-up.

## Veelvoorkomende fouten

- Applicatie draait als `root`, `sa` of `postgres`: één SQL-injectie levert dan volledige serverrechten.
- Wachtwoord in een configuratiebestand dat voor iedereen leesbaar is.
- Alleen de verbinding versleuteld, maar de back-ups onversleuteld op een netwerkshare.
- Auditing aangezet zonder de logs te bewaken of te rouleren; de schijf loopt vol.

> [!WAARSCHUWING] Pas rechten niet in één keer overal terug zonder test. Een te strakke wijziging kan een productieapplicatie stilleggen. Werk in een testomgeving of per account, en houd een terugdraaiplan.

***

Bronnotitie: niet live gecontroleerd; controleer opties en edities per versie.
---
id: database-migratie-checklist
title: Database-migratie naar een nieuwe server of versie: checklist en cutover
category: applicaties-databases
subcategory: Databasebeheer
description: Een stappenplan en checklist om een database te verhuizen naar een nieuwe server of een nieuwere versie, met inventarisatie, dry-run, cutover, validatie en terugdraaiplan.
kind: procedure
platform: MySQL/MariaDB, SQL Server, PostgreSQL
difficulty: gevorderd
tech: [MySQL, MariaDB, SQL Server, PostgreSQL]
tags: [database migratie, migratie, upgrade, cutover, dry-run, checklist, collation, tekenset, downtime, validatie, rowcount, terugdraaien, verhuizen, nieuwe server, versie-upgrade]
wp: [P2-K1-W3, B1-K3-W2]
related: [server-migratie-checklist, database-backupstrategie-rpo-rto, database-schemawijzigingen-procedure, sql-server-restore-move-norecovery-filelistonly, odbc-jdbc-connection-strings-beheer]
rights: Databasebeheerder op bron en doel; applicatiebeheer voor aanpassing van connection strings
status: general
errorcodes: []
source: Microsoft Learn - Database Migration Guide (hoofdpagina) | https://learn.microsoft.com/en-us/data-migration/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Bij een databasemigratie verhuis je gegevens en alles eromheen naar een nieuwe omgeving. De gegevens zelf zijn zelden het probleem; wat misgaat zijn de zaken eromheen: gebruikers, geplande jobs, tekensets, verbindingsstrings en afhankelijkheden. Deze checklist dekt ze af.

## Wanneer gebruik je dit?

- Verhuizing naar een nieuwe server, hypervisor of cloudomgeving.
- Versie-upgrade (bijvoorbeeld MySQL 5.7 naar 8.0, SQL Server 2017 naar 2022).
- Overgang van de ene engine naar de andere (extra zorg: datatypes en SQL-dialect verschillen).

## Fase 1: inventariseren

1. Welke databases, groottes en groei (zie het artikel over capaciteit)?
2. Welke applicaties verbinden, via welke account en verbindingsstring?
3. Welke geplande taken bestaan er (SQL Server Agent-jobs, `cron`, MySQL-events)?
4. Welke gebruikers, rollen en rechten bestaan er?
5. Welke afhankelijkheden: linked servers, extensies, plugins, back-upsoftware, monitoring?
6. Welke downtime is toegestaan? Dit bepaalt de methode (dump/restore, replicatie of log shipping).

Handige leesopdrachten voor de inventaris:

```sql safe
SELECT table_schema, ROUND(SUM(data_length + index_length)/1024/1024, 1) AS mb
FROM information_schema.tables GROUP BY table_schema ORDER BY mb DESC;
```

```sql safe
SELECT name, collation_name, compatibility_level, recovery_model_desc FROM sys.databases;
```

(De eerste query is voor MySQL/MariaDB, de tweede voor SQL Server.)

## Fase 2: compatibiliteit

- Controleer de ondersteuning: valt de applicatie nog onder de leveranciersondersteuning voor de nieuwe databaseversie?
- Tekenset en collation: een afwijking tussen bron en doel geeft sorteerverschillen en fouten bij vergelijken.
- Verouderde of verwijderde functies in de nieuwe versie: lees de release notes van de doelversie.
- SQL Server: controleer het compatibiliteitsniveau van de database na het terugzetten; houd het bij een versie-upgrade eerst op het oude niveau en verhoog het gecontroleerd.

## Fase 3: dry-run op een testomgeving

1. Zet een recente back-up terug op de doelomgeving (zie de artikelen over dump en restore).
2. Draai de applicatie tegen de testdatabase en voer functionele tests uit.
3. Meet hoe lang dump, overdracht en restore duren; dit is je cutover-venster.
4. Los problemen op en herhaal tot de dry-run schoon verloopt.

## Fase 4: cutover (de overschakeling)

1. Informeer gebruikers en plan het onderhoudsvenster.
2. Zet de applicatie in onderhoudsmodus of stop schrijfverkeer naar de bron.
3. Maak een laatste back-up en noteer het exacte tijdstip.
4. Zet terug op het doel; breng jobs, gebruikers en configuratie mee.
5. Pas de verbindingsstring aan (of de DNS-alias) en start de applicatie.
6. Valideer (zie hieronder) voordat je het onderhoudsvenster afsluit.

> [!TIP] Gebruik een DNS-alias of listener-naam in de verbindingsstring. Bij de volgende migratie hoef je dan alleen de alias om te zetten en niet elke applicatie aan te passen.

## Fase 5: validatie

- Vergelijk rijaantallen van de belangrijkste tabellen tussen bron en doel.
- Vergelijk checksums of sommen van kernkolommen waar dat kan.
- Controleer de foutlog van de database en de applicatielog.
- Controleer dat back-ups, monitoring en onderhoudstaken op de nieuwe server draaien.

```sql safe
SELECT COUNT(*) AS aantal FROM orders;
```

## Fase 6: terugdraaiplan

Houd de bron ongewijzigd en beschikbaar (alleen-lezen) totdat je bevestigd hebt dat alles werkt. Leg vooraf vast onder welke voorwaarden je terugschakelt, en hoe: de DNS-alias terugzetten, de applicatie terug naar de oude verbindingsstring. Nieuwe gegevens die op het doel zijn ontstaan, moeten dan nog terug of worden bewust opgegeven.

## Veelvoorkomende fouten

- Gebruikers en rechten niet meegenomen (orphaned users, ontbrekende logins).
- Geplande back-ups en onderhoudsjobs vergeten op de nieuwe server.
- Tijdzone, tekenset of collation verschilt van de bron.
- Geen aparte test van het terugdraaien.
- Een oude server meteen uitgezet; bewaar hem enkele weken.

***

Bronnotitie: niet live gecontroleerd.
---
id: database-onderhoud-statistieken-index-rebuild
title: Database-onderhoud: statistieken bijwerken en indexen reorganiseren of herbouwen
category: applicaties-databases
subcategory: Databasebeheer
description: Waarom statistieken en indexfragmentatie queryprestaties beïnvloeden en hoe je ze controleert en onderhoudt met UPDATE STATISTICS, ALTER INDEX (SQL Server), ANALYZE TABLE (MySQL) en ANALYZE/REINDEX (PostgreSQL).
kind: procedure
platform: SQL Server, MySQL/MariaDB, PostgreSQL
difficulty: gevorderd
tech: [SQL Server, MySQL, MariaDB, PostgreSQL]
tags: [statistieken, statistics, update statistics, sp_updatestats, index rebuild, reorganize, fragmentatie, dm_db_index_physical_stats, analyze table, optimize table, analyze, reindex, queryplan, onderhoud, maintenance]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-indexen-verdiepend-ontwerp-onderhoud, sql-explain-query-performance, postgresql-vacuum-autovacuum-onderhoud, sql-server-agent-jobs-foutdiagnose, sql-server-query-store-regressieonderzoek]
rights: ALTER op de tabel (SQL Server), INSERT en SELECT voor ANALYZE TABLE (MySQL), eigenaar van de tabel (PostgreSQL)
status: general
errorcodes: []
source: Microsoft Learn - Reorganize and rebuild indexes | https://learn.microsoft.com/en-us/sql/relational-databases/indexes/reorganize-and-rebuild-indexes | official | niet live gecontroleerd (2026-12)
source: PostgreSQL Documentation - ANALYZE | https://www.postgresql.org/docs/current/sql-analyze.html | official | niet live gecontroleerd (2026-12)
---
## Doel

De queryoptimizer kiest een uitvoeringsplan op basis van **statistieken**: schattingen over de verdeling van waarden in tabellen. Zijn die verouderd, dan kiest hij een slecht plan en een query die gisteren snel was, is vandaag traag. Daarnaast kunnen **indexen** na veel wijzigingen **gefragmenteerd** raken, waardoor lezen meer I/O kost.

## Wanneer gebruik je dit?

- Een query is plotseling traag zonder codewijziging, vooral na een grote data-import of -verwijdering.
- Het uitvoeringsplan toont grote afwijkingen tussen geschatte en werkelijke aantallen rijen.
- Als vast onderhoudsschema (wekelijks of nachtelijk), met zorgvuldige keuze van tabellen.

## SQL Server

Fragmentatie bekijken (alleen lezen). Alleen indexen met genoeg pagina's zijn relevant:

```sql safe
SELECT OBJECT_NAME(ips.object_id) AS tabel, i.name AS indexnaam,
       ips.avg_fragmentation_in_percent AS fragmentatie, ips.page_count
FROM sys.dm_db_index_physical_stats(DB_ID(), NULL, NULL, NULL, 'LIMITED') ips
JOIN sys.indexes i ON i.object_id = ips.object_id AND i.index_id = ips.index_id
WHERE ips.page_count > 1000 AND ips.avg_fragmentation_in_percent > 5
ORDER BY ips.avg_fragmentation_in_percent DESC;
```

Een veelgebruikte richtlijn uit de Microsoft-documentatie: **reorganiseren** bij ongeveer 5 tot 30 procent fragmentatie, **herbouwen** boven ongeveer 30 procent. Zie het als vertrekpunt, niet als wet; kleine indexen (onder circa 1000 pagina's) hoeven vaak niet.

```sql change
ALTER INDEX IX_orders_klant ON dbo.orders REORGANIZE;
```

```sql change
ALTER INDEX IX_orders_klant ON dbo.orders REBUILD;
```

> [!LET OP] `REBUILD` kan de tabel blokkeren tenzij je `WITH (ONLINE = ON)` gebruikt (alleen in edities die dat ondersteunen) en gebruikt veel log- en tempruimte. Plan het buiten piekuren en controleer de ruimte vooraf.

Statistieken bijwerken:

```sql change
UPDATE STATISTICS dbo.orders WITH FULLSCAN;
```

```sql change
EXEC sp_updatestats;
```

`sp_updatestats` werkt de statistieken in de huidige database bij waar nodig; `FULLSCAN` leest alle rijen en kost bij grote tabellen veel tijd.

## MySQL/MariaDB

```sql change
ANALYZE TABLE orders;
```

`ANALYZE TABLE` werkt de indexverdeling-statistieken bij en neemt een lichte lock. `OPTIMIZE TABLE` bouwt bij InnoDB de tabel opnieuw op en kan veel schijfruimte en tijd vragen:

```sql danger
OPTIMIZE TABLE orders;
```

> [!WAARSCHUWING] `OPTIMIZE TABLE` op een grote InnoDB-tabel maakt een kopie van de tabel. Gebruik het niet op een bijna volle schijf en niet midden in de werkdag zonder voorbereiding.

## PostgreSQL

```sql change
ANALYZE orders;
```

Autovacuum voert `ANALYZE` normaal automatisch uit (zie het artikel over VACUUM en autovacuum). Handmatig is het nuttig na een grote bulkimport. Een index opnieuw opbouwen:

```sql change
REINDEX INDEX CONCURRENTLY orders_klant_idx;
```

`CONCURRENTLY` (PostgreSQL 12 en nieuwer) blokkeert schrijven niet, maar duurt langer en vraagt extra ruimte.

## Controle achteraf

- Voer de trage query opnieuw uit en vergelijk tijd en uitvoeringsplan (`EXPLAIN` of het werkelijke plan in SSMS).
- SQL Server: bekijk de statistiekdatum met `STATS_DATE(object_id, stats_id)` of in `sys.dm_db_stats_properties`.
- Controleer of de schijf of het transactielog niet vol is gelopen tijdens het onderhoud.

## Veelvoorkomende fouten

- Alle indexen elke nacht herbouwen: onnodig zwaar, vult het transactielog en de back-ups groeien mee. Onderhoud alleen wat nodig is.
- Herbouwen van een index vergroot het logbestand fors; in recovery model FULL moet de log daarna weer worden gebackupt.
- Statistieken bijwerken terwijl het eigenlijke probleem een ontbrekende index of een slecht geschreven query is.

***

Bronnotitie: niet live gecontroleerd; drempelwaarden zijn richtlijnen.
---
id: database-monitoring-basis-checklist
title: Databasemonitoring basis: wat je minimaal bewaakt en hoe je het controleert
category: applicaties-databases
subcategory: Databasebeheer
description: De minimale set controlepunten voor databasemonitoring (bereikbaarheid, verbindingen, schijfruimte, back-upleeftijd, replicatie, trage queries en locks) met leesopdrachten per DBMS.
kind: reference
platform: MySQL/MariaDB, SQL Server, PostgreSQL
difficulty: gemiddeld
tech: [MySQL, MariaDB, SQL Server, PostgreSQL]
tags: [database monitoring, monitoring, bewaking, alerting, back-upleeftijd, schijfruimte, verbindingen, replicatielag, trage queries, locks, health check, drempelwaarden, zabbix, prtg, checklist]
wp: [P2-K1-W3, B1-K3-W2]
related: [monitoring-alerting-ontwerp, mysql-show-status-variables-processlist-kill, sql-server-errorlog-dmv-basis, postgresql-blokkerende-sessies-diagnose, database-capaciteit-groei-bewaken]
rights: Leesrechten op systeemviews; een apart monitoringaccount met minimale rechten is aanbevolen
status: general
errorcodes: []
source: Microsoft Learn - Monitor and tune for performance (SQL Server) | https://learn.microsoft.com/en-us/sql/relational-databases/performance/monitor-and-tune-for-performance | official | niet live gecontroleerd (2026-12)
---
## Doel

Een database die uitvalt of volloopt moet je eerder weten dan de gebruikers. Dit artikel somt de minimale controlepunten op en geeft voor elk een leesopdracht. Wat je met de meldingen doet (drempels, escalatie) staat in het artikel over alerting.

## De minimale set

| Controlepunt | Waarom | Typische drempel (voorbeeld) |
| --- | --- | --- |
| Bereikbaarheid | Service draait en accepteert verbindingen | Geen antwoord op een eenvoudige query binnen enkele seconden |
| Aantal verbindingen | Uitputting geeft "too many connections" | Boven 80 procent van het maximum |
| Schijfruimte (data, log, back-up) | Vol = stilstand | Onder 20 procent vrij: waarschuwing; onder 10: kritiek |
| Leeftijd laatste geslaagde back-up | Back-up kan stil falen | Ouder dan de afgesproken interval plus marge |
| Replicatie-achterstand | Standby loopt niet bij | Afhankelijk van RPO |
| Trage queries | Vroege indicatie van prestatieproblemen | Aantal per interval stijgt duidelijk |
| Langdurige locks en blokkades | Applicatie hangt | Blokkade langer dan enkele minuten |

De genoemde drempels zijn voorbeelden; stel ze af op je eigen omgeving en servicelevel.

## Leesopdrachten per DBMS

Bereikbaarheid en verbindingen:

```sql safe
SELECT 1;
SHOW GLOBAL STATUS LIKE 'Threads_connected';
SHOW VARIABLES LIKE 'max_connections';
```

```sql safe
SELECT COUNT(*) AS verbindingen FROM sys.dm_exec_sessions WHERE is_user_process = 1;
```

```sql safe
SELECT COUNT(*) AS verbindingen, current_setting('max_connections') AS maximum FROM pg_stat_activity;
```

Back-upleeftijd (SQL Server, uit de msdb-geschiedenis):

```sql safe
SELECT d.name, MAX(b.backup_finish_date) AS laatste_fullbackup
FROM sys.databases d
LEFT JOIN msdb.dbo.backupset b ON b.database_name = d.name AND b.type = 'D'
WHERE d.name <> 'tempdb'
GROUP BY d.name
ORDER BY laatste_fullbackup;
```

Een lege waarde bij `laatste_fullbackup` betekent: nooit een volledige back-up gemaakt.

Blokkades:

```sql safe
SELECT session_id, blocking_session_id, wait_type, wait_time FROM sys.dm_exec_requests WHERE blocking_session_id <> 0;
```

```sql safe
SELECT pid, usename, state, wait_event_type, now() - query_start AS duur
FROM pg_stat_activity WHERE state <> 'idle' ORDER BY duur DESC LIMIT 10;
```

## Hoe automatiseer je het?

1. Maak een apart monitoringaccount met alleen leesrechten op de benodigde systeemviews.
2. Laat een monitoringsysteem (Zabbix, PRTG, Nagios, of de tool van je organisatie) de queries periodiek draaien en vergelijk met drempels.
3. Controleer ook de **back-up zelf**: geslaagde melding is niet genoeg; test regelmatig een restore.
4. Bewaar historie: een trend (groei van de schijf, stijging van verbindingen) is waardevoller dan een enkele meetwaarde.

> [!TIP] Monitor wat de gebruiker merkt (antwoordtijd van een eenvoudige representatieve query vanaf de applicatiekant), naast de interne tellers van de database.

## Veelvoorkomende fouten

- Alleen "poort open" controleren: de service kan open zijn maar niets meer beantwoorden.
- Back-upmelding vertrouwen zonder leeftijd of herstelproef.
- Te veel alerts zonder prioriteit; beheerders gaan ze negeren.
- Een monitoringaccount met beheerrechten gebruiken.

***

Bronnotitie: niet live gecontroleerd; drempelwaarden zijn voorbeelden.
---
id: database-capaciteit-groei-bewaken
title: Databasecapaciteit en groei bewaken: grootte, vrije ruimte en prognose
category: applicaties-databases
subcategory: Databasebeheer
description: De grootte van databases en tabellen opvragen in SQL Server, MySQL/MariaDB en PostgreSQL, groei vastleggen en een eenvoudige prognose maken zodat schijven niet onverwacht vollopen.
kind: procedure
platform: SQL Server, MySQL/MariaDB, PostgreSQL
difficulty: gemiddeld
tech: [SQL Server, MySQL, MariaDB, PostgreSQL]
tags: [databasegrootte, groei, capaciteit, prognose, sp_spaceused, pg_database_size, information_schema, schijfruimte, autogrow, datafile, logbestand, tabelgrootte, capacity planning, vol]
wp: [P2-K1-W3, B1-K3-W2]
related: [monitoring-capaciteitsplan, database-monitoring-basis-checklist, sql-server-tempdb-capaciteit-diagnose, sql-server-alter-database-opties, database-onderhoud-statistieken-index-rebuild]
rights: Leesrechten op systeemviews; sysadmin of vergelijkbaar voor sys.master_files
status: general
errorcodes: [1105, 9002]
source: PostgreSQL Documentation - Database Object Size Functions | https://www.postgresql.org/docs/current/functions-admin.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Databases groeien bijna altijd. Wie de groei niet bijhoudt, ontdekt het probleem pas als de schijf vol is en de database stopt met schrijven. Dit artikel laat zien hoe je de grootte opvraagt, groei vastlegt en een prognose maakt.

## Grootte opvragen

### SQL Server

Per database, uitgesplitst naar data en log (grootte staat in 8 KB-pagina's):

```sql safe
SELECT DB_NAME(database_id) AS db, type_desc,
       CAST(SUM(size) * 8.0 / 1024 AS DECIMAL(12,1)) AS mb
FROM sys.master_files
GROUP BY database_id, type_desc
ORDER BY db, type_desc;
```

Binnen een database: gebruik en vrije ruimte:

```sql safe
EXEC sp_spaceused;
```

Vrije ruimte op de volumes waar de database-bestanden staan:

```sql safe
SELECT DISTINCT vs.volume_mount_point, vs.total_bytes/1048576 AS totaal_mb, vs.available_bytes/1048576 AS vrij_mb
FROM sys.master_files mf
CROSS APPLY sys.dm_os_volume_stats(mf.database_id, mf.file_id) vs;
```

### MySQL/MariaDB

```sql safe
SELECT table_schema AS db,
       ROUND(SUM(data_length + index_length) / 1024 / 1024, 1) AS mb
FROM information_schema.tables
GROUP BY table_schema
ORDER BY mb DESC;
```

De grootste tabellen:

```sql safe
SELECT table_schema, table_name,
       ROUND((data_length + index_length) / 1024 / 1024, 1) AS mb
FROM information_schema.tables
ORDER BY (data_length + index_length) DESC LIMIT 10;
```

### PostgreSQL

```sql safe
SELECT datname, pg_size_pretty(pg_database_size(datname)) AS grootte
FROM pg_database ORDER BY pg_database_size(datname) DESC;
```

```sql safe
SELECT relname, pg_size_pretty(pg_total_relation_size(relid)) AS totaal
FROM pg_catalog.pg_statio_user_tables ORDER BY pg_total_relation_size(relid) DESC LIMIT 10;
```

## Groei vastleggen en voorspellen

1. Sla elke week of maand de grootte per database op in een tabel of monitoringsysteem (datum, database, MB).
2. Bereken de groei per periode: (huidige grootte minus grootte vorige meting).
3. Prognose: vrije ruimte gedeeld door de gemiddelde groei per maand = maanden tot vol.
4. Neem ook de back-ups, het transactielog en tijdelijke ruimte (tempdb, `tmpdir`, WAL) mee.

Voorbeeld met afgeronde cijfers: database 180 GB, groei 6 GB per maand, 120 GB vrij op het volume. Dan is de schijf over ongeveer 20 maanden vol. Plan een uitbreiding ruim voor die tijd, en neem een marge voor piekgroei (bulk imports, onderhoud).

## Wat doe je bij dreigend tekort?

- Oude gegevens archiveren of opschonen volgens het bewaarbeleid (altijd met goedkeuring van de data-eigenaar en een back-up).
- Logtabellen en tijdelijke tabellen opruimen of roteren.
- Schijfruimte uitbreiden.
- SQL Server: controleer de instelling voor automatische groei (`autogrowth`); grote vaste stappen (MB) zijn beter dan kleine procentuele groei.

## Veelvoorkomende fouten

- Fout 9002 (SQL Server): het transactielog is vol. Oorzaak is vaak een ontbrekende logback-up in recovery model FULL; zie het artikel over hergebruik van het log.
- Fout 1105 (SQL Server): een filegroup is vol (geen ruimte meer).
- Alleen de gegevensschijf in de gaten houden en de logschijf of back-upschijf vergeten.
- Capaciteit meten op één moment in plaats van de trend.

> [!LET OP] Verwijder nooit logbestanden of databasebestanden handmatig van schijf om ruimte te winnen. Gebruik de functies van het DBMS en een geteste procedure.

***

Bronnotitie: niet live gecontroleerd.
---
id: iis-logbestanden-lezen-w3c-velden
title: IIS-logbestanden vinden en lezen: W3C-velden, statuscode, substatus en time-taken
category: applicaties-databases
subcategory: IIS en webservers
description: Waar IIS zijn logbestanden bewaart, wat de belangrijkste W3C-velden betekenen en hoe je met PowerShell snel de foutieve requests, trage pagina's en clients vindt.
kind: reference
platform: Windows Server 2016-2022, IIS 10
difficulty: gemiddeld
tech: [IIS, PowerShell, W3C]
tags: [iis logs, iis logbestanden, w3svc, sc-status, sc-substatus, sc-win32-status, time-taken, cs-uri-stem, c-ip, httperr, w3c extended, logging, requests, trage pagina, logrotatie]
wp: [P2-K1-W3, B1-K3-W2]
related: [iis-website-installeren-beheren, iis-fouten-500-502-503-diagnose, iis-app-pool-diagnose, applicatie-logs-onderhoud-updates, http-statuscodes-rest]
rights: Leestoegang tot de logmap (lokale beheerder of eigen leesrecht)
status: general
errorcodes: []
source: Microsoft Learn - IIS logging (hoofdpagina IIS-documentatie) | https://learn.microsoft.com/en-us/iis/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Wanneer een gebruiker "de site is traag" of "ik krijg een fout" meldt, vertellen de IIS-logs per request wat er is gebeurd: welke URL, welke statuscode, hoe lang het duurde en wie het aanvroeg. Dit artikel leert je het logbestand te vinden en te lezen.

## Waar staan de logs?

| Log | Standaardlocatie | Inhoud |
| --- | --- | --- |
| Site-log (W3C) | `C:\inetpub\logs\LogFiles\W3SVC<id>\u_exJJMMDD.log` | Elke request die IIS afhandelt |
| HTTP.sys-log | `C:\Windows\System32\LogFiles\HTTPERR\` | Requests die IIS nooit bereikten (bijvoorbeeld foutieve request, pool uit) |
| Windows Event Log | Event Viewer, Applicatie en Systeem | Start/stop van pools, WAS-fouten, .NET-fouten |

Het nummer in `W3SVC<id>` is de **site-ID**, te zien in IIS Manager of met:

```cmd safe
%windir%\system32\inetsrv\appcmd.exe list sites
```

De locatie en het formaat zijn per site instelbaar (IIS Manager, onderdeel Logging); controleer de werkelijke map in jouw omgeving. Tijden staan standaard in **UTC**.

## De belangrijkste velden

De eerste regels van elk bestand beginnen met `#Fields:` en tonen de kolomvolgorde van dat bestand. Veelvoorkomend:

| Veld | Betekenis |
| --- | --- |
| `date`, `time` | Tijdstip van de request (UTC) |
| `s-ip`, `s-port` | Serveradres en poort |
| `cs-method` | HTTP-methode (GET, POST) |
| `cs-uri-stem`, `cs-uri-query` | Opgevraagde pad en querystring |
| `c-ip` | Clientadres (bij een proxy of load balancer: het adres van de proxy) |
| `cs(User-Agent)` | Browser of client |
| `sc-status` | HTTP-statuscode van het antwoord |
| `sc-substatus` | IIS-subcode, bijvoorbeeld de `19` in 500.19 |
| `sc-win32-status` | Windows-foutcode |
| `time-taken` | Duur in milliseconden |

> [!TIP] Staat de oorspronkelijke client-IP niet in `c-ip` doordat er een load balancer voor staat, voeg dan het veld `X-Forwarded-For` toe als aangepast logveld.

## Analyseren met PowerShell

Laatste logbestand lezen en alleen de gegevensregels overhouden:

```powershell safe
$log = Get-ChildItem 'C:\inetpub\logs\LogFiles\W3SVC1' -Filter *.log | Sort-Object LastWriteTime | Select-Object -Last 1
$velden = ((Get-Content $log.FullName | Where-Object { $_ -like '#Fields:*' } | Select-Object -Last 1) -replace '^#Fields: ') -split ' '
$data = Get-Content $log.FullName | Where-Object { $_ -notlike '#*' } | ConvertFrom-Csv -Delimiter ' ' -Header $velden
```

Meest voorkomende statuscodes:

```powershell safe
$data | Group-Object sc-status | Sort-Object Count -Descending | Select-Object Count, Name
```

Foutieve requests (500 en hoger) met pad:

```powershell safe
$data | Where-Object { [int]$_.'sc-status' -ge 500 } | Select-Object date, time, 'cs-uri-stem', 'sc-status', 'sc-substatus', 'sc-win32-status' | Format-Table -AutoSize
```

Traagste requests:

```powershell safe
$data | Sort-Object { [int]$_.'time-taken' } -Descending | Select-Object -First 10 time, 'cs-uri-stem', 'time-taken'
```

## Voorbeeld van een logregel

```text output
2026-12-01 09:14:02 10.0.20.5 GET /api/orders id=42 443 - 10.0.30.12 Mozilla/5.0 - 500 0 0 1873
```

Hier gaf `GET /api/orders` een statuscode 500, substatus 0, Win32-status 0, en duurde 1873 ms. De volgorde van velden kan afwijken; lees de `#Fields:`-regel van het eigen bestand.

## Veelvoorkomende fouten

- Tijden verkeerd gelezen: IIS logt in UTC. Reken om naar lokale tijd voordat je een incident vergelijkt met de applicatielog.
- Logs staan op de systeemschijf en vullen die: stel een bewaartermijn of rotatie in met een geplande taak die oude logs verwijdert of archiveert.
- Logging staat uit voor de site, of het logveld dat je zoekt is niet ingeschakeld.

> [!LET OP] Logbestanden kunnen persoonsgegevens bevatten (IP-adressen, gebruikersnamen in URL's). Behandel ze volgens het privacybeleid van je organisatie en bewaar ze niet langer dan nodig.

***

Bronnotitie: niet live gecontroleerd; paden en velden per installatie verifiëren.
---
id: iis-fouten-500-502-503-diagnose
title: IIS-fouten 500, 502 en 503 diagnosticeren: substatus, app pool en web.config
category: applicaties-databases
subcategory: IIS en webservers
description: Een vaste volgorde om IIS-foutmeldingen 500.19, 503, 502.5 en 404.x te herleiden tot oorzaak, via logs, substatuscodes, application pool, configuratie en rechten.
kind: troubleshooting
platform: Windows Server 2016-2022, IIS 10
difficulty: gemiddeld
tech: [IIS, ASP.NET, PowerShell]
tags: [iis 500, 500.19, 502.5, 503, 404.0, 403.14, application pool gestopt, web.config fout, ancm, aspnet core, failed request tracing, substatus, hresult, configuratiefout, interne serverfout, service unavailable]
wp: [P2-K1-W3, B1-K3-W2]
related: [iis-logbestanden-lezen-w3c-velden, iis-app-pool-diagnose, iis-https-binding-certificaat-sni-controleren, config-bestanden-web-config-appsettings-valkuilen, http-statuscodes-rest]
rights: Lokale beheerder op de webserver
status: general
errorcodes: [500, 502, 503, 404, 403]
source: Microsoft Learn - HTTP status codes in IIS | https://learn.microsoft.com/en-us/troubleshoot/developer/webapps/iis/health-diagnostic-performance/http-status-code | official | niet live gecontroleerd (2026-12)
---
## Doel

IIS toont bij een fout vaak alleen een korte melding zoals "HTTP Error 500.19 - Internal Server Error". De statuscode (500) is globaal; het getal erachter (de **substatus**, bijvoorbeeld 19) en de bijbehorende Win32-code wijzen de oorzaak aan. Dit artikel geeft een route.

## Stap 1: noteer de volledige foutmelding

Schrijf op: statuscode, substatus, "Module", "Notification", "Handler" en "Error Code" (een HRESULT zoals `0x8007000d`) uit de foutpagina. Bekijk deze lokaal op de server, want externe clients zien een afgeschermde melding.

## Stap 2: zoek de request in de IIS-log

Zoek de request op `cs-uri-stem` en lees `sc-status`, `sc-substatus` en `sc-win32-status`. Zie het artikel over IIS-logbestanden. Ontbreekt de request in de site-log, kijk dan in `HTTPERR`: de request haalde IIS niet.

## Stap 3: bekende fouten en oorzaken

| Fout | Gewoonlijke oorzaak | Eerste controle |
| --- | --- | --- |
| 500.19 | Configuratiefout in `web.config` of een geblokkeerde sectie; de HRESULT vertelt welk deel | Syntaxis van `web.config`, rechten op de map, geïnstalleerde IIS-module |
| 500.0 | Fout binnen de applicatie (onverwerkte uitzondering) | Applicatielog, Windows Event Log (Application) |
| 503 Service Unavailable | Application pool is gestopt of herhaaldelijk gecrasht (Rapid-Fail Protection) | Status van de application pool en Event Log |
| 502.5 / 500.30 | ASP.NET Core-proces start niet of crasht bij het opstarten | Hosting Bundle, stdout-log, `appsettings.json` |
| 404.0 | Bestand of route bestaat niet | Fysiek pad, handler-mapping |
| 403.14 | Map zonder standaarddocument en directory browsing uit | Standaarddocument of route |
| 401.3 / 403.x | Rechten op map of bestand ontbreken | NTFS-rechten voor de identiteit van de pool |

> [!INFO] De exacte lijst van subcodes is uitgebreider dan deze tabel. Zoek bij een onbekend getal de combinatie status.substatus op in de Microsoft-documentatie.

## Stap 4: application pool controleren

```cmd safe
%windir%\system32\inetsrv\appcmd.exe list apppool
```

Staat de pool op `Stopped`, start hem pas nadat je de reden hebt gelezen in de Event Viewer (System: bron WAS; Application: bron .NET Runtime of ASP.NET). Een pool die direct weer stopt, heeft een structureel probleem, zoals een ongeldig serviceaccount, kapotte configuratie of crashende code.

```powershell change admin
Import-Module WebAdministration
Start-WebAppPool -Name 'DefaultAppPool'
```

(Vervang `DefaultAppPool` door de naam van jouw pool. Start alleen na het lezen van de oorzaak.)

## Stap 5: web.config controleren

Een XML-syntaxfout geeft meestal 500.19. Controleer het bestand op geldige XML:

```powershell safe
[xml](Get-Content 'C:\inetpub\wwwroot\mijnapp\web.config' -Raw) | Out-Null; 'XML is geldig'
```

Een melding met regel- en kolomnummer wijst de plek van de fout aan. Zie ook het artikel over valkuilen in configuratiebestanden. Is de sectie "locked" op een hoger niveau, dan moet die vergrendeling in `applicationHost.config` worden aangepast; dat is een serverbrede wijziging en vraagt overleg.

## Stap 6: rechten controleren

De identiteit van de application pool (bijvoorbeeld `IIS AppPool\MijnApp`) heeft minimaal leesrechten nodig op de sitemap, en schrijfrechten alleen op mappen die de applicatie echt beschrijft.

```cmd safe
icacls C:\inetpub\wwwroot\mijnapp
```

## Stap 7: zet extra diagnose in als het nog onduidelijk is

- **Failed Request Tracing** in IIS (voor één statuscode of tijdsduur) toont per module waar het fout ging.
- ASP.NET Core: zet tijdelijk `stdoutLogEnabled` aan in `web.config` en lees het stdout-logbestand; zet het daarna weer uit.

> [!WAARSCHUWING] Zet `customErrors` of gedetailleerde foutpagina's niet permanent open voor externe gebruikers. Gedetailleerde fouten tonen interne paden en kunnen gevoelige informatie onthullen.

## Controle achteraf

Vraag de pagina opnieuw op (lokaal op de server met `curl.exe -i http://localhost/`) en controleer dat de statuscode klopt, de pool op `Started` staat en er geen nieuwe fouten in de Event Viewer verschijnen.

***

Bronnotitie: niet live gecontroleerd; subcodes en HRESULTs per versie verifiëren.
---
id: config-bestanden-web-config-appsettings-valkuilen
title: Configuratiebestanden van applicaties: web.config, appsettings.json, ini en yaml en hun valkuilen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Overzicht van de gangbare configuratieformaten (web.config, appsettings.json, ini, yaml), hoe ze gelaagd worden gelezen en de typische fouten: syntax, geheimen in plain text, omgevingsverschillen en rechten.
kind: concept
platform: Windows en Linux
difficulty: gemiddeld
tech: [XML, JSON, YAML, INI, .NET]
tags: [web.config, appsettings.json, ini, yaml, configuratie, connection string, environment variable, transform, appsettings.production.json, geheimen, secrets, config drift, wijzigingsbeheer, user secrets, configuratiebestand, tabs yaml]
wp: [P2-K1-W3, B1-K3-W1]
related: [json-yaml-xml-basis-validatie, odbc-jdbc-connection-strings-beheer, iis-fouten-500-502-503-diagnose, applicatie-update-rollback-procedure, docker-compose-applicatiestack]
rights: Schrijfrechten op het configuratiebestand; vaak herstart van de applicatie nodig
status: general
errorcodes: []
source: Microsoft Learn - Configuration in ASP.NET Core | https://learn.microsoft.com/en-us/aspnet/core/fundamentals/configuration/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Vrijwel elke applicatie leest instellingen uit een bestand: databasetoegang, URL's van andere diensten, logniveau. Als beheerder pas je die bestanden aan bij uitrol, migratie of storing. Dit artikel legt de formaten uit en waarschuwt voor de fouten die het vaakst voorkomen.

## De formaten

| Formaat | Voorbeeld | Kenmerk |
| --- | --- | --- |
| XML | `web.config`, `app.config` | Tags en attributen; één verkeerd teken breekt het hele bestand |
| JSON | `appsettings.json` | Sleutel-waardeparen; geen commentaar toegestaan in strikte JSON, komma's en aanhalingstekens kritisch |
| INI | `php.ini`, `my.ini`, `*.ini` | Secties tussen `[ ]`, `sleutel=waarde`; commentaar met `;` of `#` afhankelijk van het programma |
| YAML | `compose.yaml`, Kubernetes, CI | Gevoelig voor inspringen met spaties; tabs zijn niet toegestaan |

## Voorbeeld: appsettings.json

```json
{
  "ConnectionStrings": {
    "Default": "Server=sql01;Database=shopdb;User Id=app_svc;Password=*****;Encrypt=True"
  },
  "Logging": {
    "LogLevel": { "Default": "Warning" }
  },
  "Api": { "BaseUrl": "https://api.corp.example/v2/" }
}
```

(Het wachtwoord is hier bewust afgeschermd; zie hieronder voor veilig beheer van geheimen.)

## Gelaagde configuratie

Veel frameworks lezen meerdere bronnen en laten latere bronnen eerdere overschrijven. In ASP.NET Core is dat bijvoorbeeld `appsettings.json`, dan `appsettings.<Omgeving>.json` (zoals `appsettings.Production.json`), daarna omgevingsvariabelen en opdrachtregelargumenten. De omgeving komt uit de variabele `ASPNETCORE_ENVIRONMENT`.

Gevolg: een waarde die je in het basisbestand wijzigt, kan door een omgevingsbestand of een omgevingsvariabele worden overschreven. Controleer altijd welke bron wint.

> [!INFO] Het precieze overschrijfgedrag hangt van het framework en de versie af. Lees de documentatie van de applicatie voordat je aanneemt dat een wijziging effect heeft.

## Valkuilen

1. **Syntaxfouten**: een ontbrekende komma in JSON of een niet-gesloten tag in XML laat de applicatie niet starten (IIS: 500.19). Valideer na elke wijziging (zie het artikel over JSON, YAML en XML).
2. **Inspringing in YAML**: gebruik spaties, geen tabs, en wees consistent. Een verkeerd ingesprongen regel hoort ineens bij een andere sleutel.
3. **Geheimen in plain text**: wachtwoorden en sleutels horen niet in een bestand dat in versiebeheer of op een open share staat. Gebruik omgevingsvariabelen, een secretstore of (bij .NET) een kluis. Beperk de leesrechten op het bestand tot het serviceaccount.
4. **Verschillen tussen omgevingen (config drift)**: test, acceptatie en productie lopen uiteen. Houd een lijst bij van de bewust verschillende waarden (hosts, accounts) en vergelijk de rest.
5. **Codering en regeleindes**: een bestand met een ongeldige tekencodering (BOM, verkeerde tekenset) of Windows- versus Linux-regeleindes kan sommige parsers breken.
6. **Verkeerd pad of verkeerd bestand bewerkt**: de applicatie leest een ander bestand dan jij bewerkt (bijvoorbeeld de gepubliceerde kopie in plaats van de bron). Controleer de pad via de documentatie of de procesopties.
7. **Zonder herstart**: sommige applicaties lezen de configuratie bij het opstarten. IIS herstart een ASP.NET-applicatie meestal automatisch bij een wijziging van `web.config`; andere programma's niet.

## Veilig wijzigen: werkwijze

```powershell change
Copy-Item 'C:\inetpub\wwwroot\mijnapp\appsettings.json' 'C:\inetpub\wwwroot\mijnapp\appsettings.json.bak-20261201'
```

1. Maak een kopie met datum in de naam.
2. Pas één ding tegelijk aan.
3. Valideer de syntaxis.
4. Herstart of herlaad de applicatie volgens de documentatie.
5. Controleer de applicatielog en een functionele test.
6. Noteer de wijziging (wie, wat, wanneer, waarom) in het wijzigingslog.

Bij een mislukte wijziging zet je de kopie terug:

```powershell change
Copy-Item 'C:\inetpub\wwwroot\mijnapp\appsettings.json.bak-20261201' 'C:\inetpub\wwwroot\mijnapp\appsettings.json' -Force
```

## Controle achteraf

Controleer dat de applicatie start, de nieuwe waarde gebruikt (via een testpagina, de log of een health check) en dat er geen foutmeldingen over de configuratie meer verschijnen.

> [!WAARSCHUWING] Zet nooit ongemaskeerde wachtwoorden in tickets, chats of documentatie. Deel zulke bestanden alleen met de geheimen verwijderd of vervangen door een plaatshouder.

***

Bronnotitie: niet live gecontroleerd.
---
id: json-yaml-xml-basis-validatie
title: JSON, YAML en XML: basis, verschillen en syntaxis valideren
category: applicaties-databases
subcategory: Applicatiebeheer
description: De basisregels van JSON, YAML en XML, de meest gemaakte syntaxfouten en hoe je een bestand controleert met PowerShell, Python en xmllint.
kind: reference
platform: Windows en Linux
difficulty: beginner
tech: [JSON, YAML, XML, PowerShell, Python]
tags: [json, yaml, xml, validatie, syntax, ConvertFrom-Json, Test-Json, xmllint, python json.tool, jq, parser, komma, aanhalingstekens, inspringen, well-formed, dataformaten]
wp: [P2-K1-W3, B1-K3-W1]
related: [config-bestanden-web-config-appsettings-valkuilen, powershell-csv-json-xml-verwerken, sql-json-functies-per-dbms, docker-compose-applicatiestack]
rights: Geen
status: general
errorcodes: []
source: JSON.org - Introducing JSON | https://www.json.org/ | official | niet live gecontroleerd (2026-12)
source: W3C - Extensible Markup Language (XML) | https://www.w3.org/XML/ | official | niet live gecontroleerd (2026-12)
---
## Doel

JSON, YAML en XML zijn de drie formaten waarin configuratie en gegevens tussen systemen worden uitgewisseld. Als beheerder moet je ze kunnen lezen, kleine fouten vinden en een bestand valideren voordat je het uitrolt.

## Vergelijking

| Eigenschap | JSON | YAML | XML |
| --- | --- | --- | --- |
| Structuur | Accolades en blokhaken | Inspringing met spaties | Tags met een begin en einde |
| Commentaar | Niet toegestaan | `# commentaar` | `<!-- commentaar -->` |
| Strings | Altijd tussen dubbele aanhalingstekens | Meestal zonder aanhalingstekens | Tekst tussen tags |
| Typische plek | API's, `appsettings.json` | Compose, Kubernetes, CI | `web.config`, SOAP, Office-bestanden |

## Hetzelfde gegeven in drie formaten

```json
{ "server": "sql01", "poort": 1433, "actief": true, "tags": ["prod", "db"] }
```

```yaml
server: sql01
poort: 1433
actief: true
tags:
  - prod
  - db
```

```xml
<config>
  <server>sql01</server>
  <poort>1433</poort>
  <actief>true</actief>
  <tags><tag>prod</tag><tag>db</tag></tags>
</config>
```

## Meest gemaakte fouten

| Formaat | Fout |
| --- | --- |
| JSON | Komma na het laatste element; enkele aanhalingstekens; sleutel zonder aanhalingstekens; commentaar |
| YAML | Tabs gebruiken; inconsistente inspringing; dubbele punt in een waarde zonder aanhalingstekens; `yes`/`no` die als boolean worden gelezen |
| XML | Tag niet gesloten; speciale tekens zoals `&` en `<` niet als `&amp;` en `&lt;` geschreven; ontbrekend rootelement |

## Valideren

JSON controleren met PowerShell. `ConvertFrom-Json` geeft een fout bij ongeldige JSON:

```powershell safe
Get-Content .\appsettings.json -Raw | ConvertFrom-Json | Out-Null; 'JSON is geldig'
```

In PowerShell 7 bestaat ook `Test-Json`:

```powershell safe
Get-Content .\appsettings.json -Raw | Test-Json
```

> [!INFO] `Test-Json` zit niet in Windows PowerShell 5.1; gebruik daar `ConvertFrom-Json`.

JSON met Python (werkt op Windows en Linux als Python is geïnstalleerd) en mooi weergeven:

```bash safe
python -m json.tool appsettings.json
```

XML controleren op well-formedness met PowerShell:

```powershell safe
[xml](Get-Content .\web.config -Raw) | Out-Null; 'XML is geldig'
```

Op Linux met `xmllint` uit libxml2 (pakketnaam verschilt per distributie):

```bash safe
xmllint --noout web.config
```

YAML: er is geen ingebouwde PowerShell-opdracht. Met Python en de bibliotheek PyYAML, als die is geïnstalleerd:

```bash safe
python -c "import yaml,sys; yaml.safe_load(open('compose.yaml')); print('YAML is geldig')"
```

Gebruik altijd `safe_load` en niet `load` op bestanden van onbekende herkomst.

## Voorbeeld van een foutmelding

```text output
ConvertFrom-Json : Invalid JSON primitive: ...
```

De tekst van de fout hangt af van de PowerShell-versie. Zoek op de plek in het bestand die de parser aanwijst (regel en kolom) en kijk naar de regel er vlak voor: een ontbrekende of overbodige komma staat vaak een regel eerder.

## Controle achteraf

Valideren bewijst alleen dat de syntaxis klopt, niet dat de inhoud juist is. Controleer ook dat de applicatie de waarden gebruikt (zie het artikel over configuratiebestanden) en test met een representatieve waarde.

***

Bronnotitie: niet live gecontroleerd.
---
id: applicatie-troubleshooting-diagnosepad
title: Applicatie-troubleshooting: een vast diagnosepad van symptoom tot oorzaak
category: applicaties-databases
subcategory: Applicatiebeheer
description: Een herhaalbaar stappenplan om applicatieproblemen te onderzoeken: symptoom afbakenen, wijzigingen nagaan, de lagen (client, netwerk, applicatie, database) doorlopen en bewijs verzamelen voor escalatie.
kind: troubleshooting
platform: Windows en Linux
difficulty: gemiddeld
tech: [Troubleshooting, Logging]
tags: [troubleshooting, diagnose, applicatie, stappenplan, oorzaak, wijzigingen, lagen, logs, escalatie, reproduceren, incident, applicatieprobleem, foutanalyse, root cause]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-logs-onderhoud-updates, iis-fouten-500-502-503-diagnose, sql-server-errorlog-dmv-basis, api-health-check-monitoring-endpoint, sql-server-verbinding-mislukt-1433-browser-firewall]
rights: Afhankelijk van de stap; leesrechten op logs volstaan meestal
status: general
errorcodes: []
source: Microsoft Learn - IIS en ASP.NET troubleshooting (hoofdpagina) | https://learn.microsoft.com/en-us/troubleshoot/developer/webapps/iis/ | general | niet live gecontroleerd (2026-12)
---
## Doel

"De applicatie werkt niet" is geen diagnose. Dit artikel geeft een vaste volgorde waarmee je van een vage melding naar een bewijsbare oorzaak komt, zonder te gokken en zonder meteen herstarten.

## Stap 1: scherp het symptoom af

Stel vast, in feiten:

- Wat doet de gebruiker precies, en wat verwacht hij? Welke foutmelding, letterlijk (screenshot)?
- Sinds wanneer? Gebeurt het altijd of soms? Voor één gebruiker of voor iedereen?
- Welke omgeving (productie, test), welk apparaat, welk netwerk (kantoor, VPN, thuis)?
- Kun je het zelf nabootsen? Een reproduceerbaar probleem is half opgelost.

## Stap 2: wat is er veranderd?

De meeste storingen volgen op een wijziging. Controleer:

- Recente uitrol, update of configuratiewijziging van de applicatie.
- Windows Updates, patches of herstart van de server.
- Verlopen certificaten, wachtwoorden of serviceaccounts.
- Wijzigingen in netwerk, firewall of DNS.
- Schijf vol, geheugen- of CPU-tekort.

## Stap 3: loop de lagen door

Werk van buiten naar binnen en stop bij de eerste laag die faalt:

| Laag | Vraag | Voorbeeldcontrole |
| --- | --- | --- |
| Client | Probleem alleen bij deze gebruiker of dit apparaat? | Andere browser of ander apparaat |
| Netwerk | Is de server bereikbaar, klopt de naam? | `Test-NetConnection server -Port 443`, DNS |
| Webserver | Draait de service, de pool, de binding? | Servicestatus, IIS/Nginx-log |
| Applicatie | Fouten in de applicatielog? | Applicatielog, Event Viewer |
| Database | Bereikbaar, vol, geblokkeerd? | Verbindingstest, ERRORLOG, sessies |
| Externe dienst | Is een API of koppeling down? | Health check, statuspagina van de leverancier |

```powershell safe
Test-NetConnection -ComputerName app01.corp.example -Port 443
Get-Service -Name 'W3SVC' | Select-Object Name, Status
Get-WinEvent -LogName Application -MaxEvents 20 | Where-Object LevelDisplayName -in 'Error','Warning' | Select-Object TimeCreated, ProviderName, Id, Message
```

## Stap 4: verzamel bewijs

Leg vast voordat je ingrijpt:

- Tijdstip van de fout (met tijdzone) en bijbehorende logregels.
- Foutcodes en volledige meldingen.
- Resourcegebruik: CPU, geheugen, schijf, verbindingen.
- Wat je al hebt geprobeerd en met welk resultaat.

Dit is waardevol voor een escalatie en voorkomt dat je later niet meer weet wat er gewijzigd is.

## Stap 5: los op met de kleinste ingreep

1. Kies een oplossing die de oorzaak raakt, niet alleen het symptoom.
2. Verander één ding tegelijk en controleer na elke stap.
3. Een herstart van een service lost vaak het symptoom op, maar wist ook het bewijs. Verzamel eerst de logs en vraag toestemming bij een productiesysteem.
4. Is een recente wijziging de oorzaak, overweeg dan terugdraaien (zie het artikel over update en rollback) in plaats van doorontwikkelen op productie.

## Stap 6: controleer en sluit af

- Laat de gebruiker de oorspronkelijke handeling opnieuw uitvoeren.
- Controleer de logs en monitoring op nieuwe fouten.
- Leg oorzaak, oplossing en preventieve actie vast in het ticket of de kennisbank.

## Wanneer escaleer je?

- Het probleem ligt in een laag waar je geen rechten of kennis voor hebt (leverancier, netwerkteam, DBA).
- Meerdere gebruikers of een bedrijfskritisch proces zijn getroffen en de oorzaak is niet binnen de afgesproken tijd gevonden.
- Er is een vermoeden van een beveiligingsincident (onverwachte wijzigingen, ongebruikelijke aanmeldingen). Volg dan de incidentprocedure.

## Veelvoorkomende fouten bij troubleshooten

- Meteen herstarten zonder logs te lezen.
- Meerdere dingen tegelijk wijzigen, waardoor niet duidelijk is wat hielp.
- Alleen de melding van de gebruiker volgen, zonder zelf te reproduceren.
- De tijdzone van de logs vergeten (IIS logt in UTC).

***

Bronnotitie: niet live gecontroleerd.
---
id: sql-server-verbinding-mislukt-1433-browser-firewall
title: SQL Server-verbindingsproblemen: TCP 1433, SQL Browser, named instance en firewall
category: applicaties-databases
subcategory: SQL Server
description: Stapsgewijs onderzoeken waarom een client geen verbinding krijgt met SQL Server, met controle van TCP/IP, poort 1433, SQL Server Browser (UDP 1434), named instances en Windows Firewall.
kind: troubleshooting
platform: Windows Server, Windows 10/11 (SQL Server 2017-2022)
difficulty: gemiddeld
tech: [SQL Server, PowerShell, sqlcmd, Windows Firewall]
tags: [sql server verbinding, tcp 1433, sql browser, udp 1434, named instance, firewall, error 26, error 40, 18456, sqlcmd, test-netconnection, configuration manager, tcp/ip protocol, remote connections, kan geen verbinding maken]
wp: [P2-K1-W3, B1-K3-W2]
related: [sqlcmd-sql-server-beheer, odbc-jdbc-connection-strings-beheer, sql-server-logins-users-rollen, sql-server-errorlog-dmv-basis]
rights: Lokale beheerder op de SQL Server voor Configuration Manager en firewallregels
status: general
errorcodes: [26, 40, 53, 18456, 10060]
source: Microsoft Learn - Troubleshoot connecting to the SQL Server Database Engine | https://learn.microsoft.com/en-us/sql/database-engine/configure-windows/troubleshoot-connecting-to-the-sql-server-database-engine | official | niet live gecontroleerd (2026-12)
---
## Doel

Een applicatie of beheerder meldt "kan geen verbinding maken met de server". Dit artikel geeft een vaste volgorde om de oorzaak te vinden: eerst of de server draait en luistert, dan of het netwerk de poort doorlaat, dan of de naam of instance klopt, en pas daarna het inloggen zelf.

## Achtergrond

- Een **default instance** luistert standaard op **TCP 1433**.
- Een **named instance** (bijvoorbeeld `SERVER\SQLEXPRESS`) gebruikt meestal een **dynamische poort**. De client vraagt die poort via de **SQL Server Browser**-service op **UDP 1434**.
- Remote verbindingen vragen dat het TCP/IP-protocol is ingeschakeld voor de instance. SQL Server Express heeft dit na installatie vaak uit staan.

## Stap 1: draait de service?

```powershell safe
Get-Service -Name 'MSSQLSERVER','MSSQL$*','SQLBrowser' | Select-Object Name, Status, StartType
```

`MSSQLSERVER` is de default instance, `MSSQL$NAAM` een named instance. Voor named instances moet `SQLBrowser` draaien, tenzij de client een vaste poort opgeeft.

## Stap 2: luistert de server op de verwachte poort?

In de ERRORLOG staat een regel "Server is listening on" met poort of pipe. Zoek hem op:

```sql safe
EXEC sp_readerrorlog 0, 1, N'Server is listening on';
```

Of kijk welke poort in gebruik is:

```powershell safe
Get-NetTCPConnection -State Listen | Where-Object LocalPort -in 1433,1434 | Select-Object LocalAddress, LocalPort, OwningProcess
```

## Stap 3: bereikt de client de poort?

Vanaf de clientcomputer:

```powershell safe
Test-NetConnection -ComputerName sql01.corp.example -Port 1433
```

`TcpTestSucceeded : True` betekent dat de poort open is. `False` wijst op firewall, routering of een server die niet op die poort luistert. UDP 1434 voor SQL Browser kun je niet betrouwbaar met `Test-NetConnection` testen.

## Stap 4: TCP/IP inschakelen en poort vastzetten

In **SQL Server Configuration Manager** onder *SQL Server Network Configuration > Protocols for [instance]*: zet **TCP/IP** op *Enabled*. Open de eigenschappen, tabblad *IP Addresses*, sectie *IPAll*: vul bij *TCP Port* een vaste poort in (bijvoorbeeld 1433) en laat *TCP Dynamic Ports* leeg. Herstart daarna de service.

```powershell change admin
Restart-Service -Name 'MSSQLSERVER' -Force
```

(Voor een named instance: servicenaam `MSSQL$SQLEXPRESS`.)

## Stap 5: firewall

Open de poort op de server. Voorbeeld voor een default instance met vaste poort:

```powershell change admin
New-NetFirewallRule -DisplayName 'SQL Server 1433' -Direction Inbound -Protocol TCP -LocalPort 1433 -Action Allow -Profile Domain
```

Gebruik je een named instance met SQL Browser, open dan ook UDP 1434 inkomend. Beperk de regel waar mogelijk met `-RemoteAddress` tot de applicatieservers.

## Stap 6: testen met een expliciete verbindingsstring

```bash safe
sqlcmd -S tcp:sql01.corp.example,1433 -E -Q "SELECT @@SERVERNAME, @@VERSION"
sqlcmd -S sql01\SQLEXPRESS -E -Q "SELECT @@SERVERNAME"
```

Let op de schrijfwijze: bij een poort gebruik je een **komma** (`server,1433`), bij een instance een **backslash** (`server\instance`). `-E` gebruikt Windows-authenticatie.

## Veelvoorkomende fouten

| Melding | Waarschijnlijke oorzaak |
| --- | --- |
| Error 26: Error Locating Server/Instance Specified | Instance niet gevonden: SQL Browser gestopt, UDP 1434 geblokkeerd, verkeerde instancenaam |
| Error 40 / 53: Could not open a connection / network path not found | Servernaam, DNS of geen netwerkpad; TCP/IP uit |
| Timeout (10060) | Firewall laat de poort niet door, of verkeerde poort |
| Error 18456: Login failed for user | Netwerk werkt; probleem zit in login, wachtwoord of authenticatiemodus (zie het artikel over logins) |

## Controle achteraf

Verbind vanaf de echte client (applicatieserver) met dezelfde verbindingsstring als de applicatie. Controleer in `sys.dm_exec_connections` dat de sessie via TCP binnenkomt:

```sql safe
SELECT session_id, net_transport, client_net_address, local_tcp_port
FROM sys.dm_exec_connections
WHERE session_id = @@SPID;
```

> [!LET OP] Open poort 1433 nooit naar het internet. Gebruik een VPN of beperk de firewallregel tot bekende bronnen.

***

Bronnotitie: niet live gecontroleerd.
---
id: sql-server-logins-users-rollen
title: SQL Server-logins, users en rollen: ALTER ROLE, orphaned users en contained databases
category: applicaties-databases
subcategory: SQL Server
description: Het verschil tussen een login (server) en een user (database), rechten toekennen via vaste rollen met ALTER ROLE, orphaned users herstellen en het concept contained database.
kind: procedure
platform: Windows Server, Linux (SQL Server 2017-2022)
difficulty: gemiddeld
tech: [SQL Server, T-SQL]
tags: [login, user, orphaned user, alter role, db_datareader, db_datawriter, db_owner, sysadmin, create login, create user, contained database, check_policy, windows authentication, sql authentication, 18456, rechten]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-gebruikers-rollen-rechten, sql-server-verbinding-mislukt-1433-browser-firewall, database-beveiliging-least-privilege-auditing, sqlcmd-sql-server-beheer]
rights: ALTER ANY LOGIN en ALTER ANY USER, of lidmaatschap van sysadmin / db_owner
status: general
errorcodes: [18456, 15007, 15023]
source: Microsoft Learn - Getting started with Database Engine permissions | https://learn.microsoft.com/en-us/sql/relational-databases/security/authentication-access/getting-started-with-database-engine-permissions | official | niet live gecontroleerd (2026-12)
---
## Doel

SQL Server kent twee lagen: een **login** geeft toegang tot de **server**, een **user** geeft toegang tot één **database** en is gekoppeld aan een login. Rechten verleen je bij voorkeur via **rollen**. Wie dit verschil niet kent, krijgt "Login failed" of "The server principal is not able to access the database".

## Begrippen

| Begrip | Niveau | Voorbeeld |
| --- | --- | --- |
| Login | Server | `CORP\jan` (Windows) of `app_svc` (SQL-login) |
| User | Database | `jan` in database `shopdb`, gekoppeld aan de login |
| Serverrol | Server | `sysadmin`, `dbcreator`, `securityadmin` |
| Databaserol | Database | `db_datareader`, `db_datawriter`, `db_owner` |

## Een login en user aanmaken

Windows-account (voorkeur, geen wachtwoord in SQL Server):

```sql change
CREATE LOGIN [CORP\jan] FROM WINDOWS;
USE shopdb;
CREATE USER [jan] FOR LOGIN [CORP\jan];
```

SQL-login voor een applicatie, met wachtwoordbeleid:

```sql change
CREATE LOGIN app_svc WITH PASSWORD = 'VervangDitWachtwoord!9', CHECK_POLICY = ON, DEFAULT_DATABASE = shopdb;
USE shopdb;
CREATE USER app_svc FOR LOGIN app_svc;
```

SQL-logins werken alleen als de instance **Mixed Mode** (SQL Server and Windows Authentication) draait; wijzigen vereist een herstart van de service.

## Rechten toekennen met rollen

```sql change
USE shopdb;
ALTER ROLE db_datareader ADD MEMBER app_svc;
ALTER ROLE db_datawriter ADD MEMBER app_svc;
```

Kies zo min mogelijk. `db_owner` en `sysadmin` zijn volledige beheerrechten en horen niet bij een gewone applicatie. Een eigen rol met alleen de nodige rechten is beter dan brede vaste rollen:

```sql change
USE shopdb;
CREATE ROLE rapportage;
GRANT SELECT ON SCHEMA::dbo TO rapportage;
ALTER ROLE rapportage ADD MEMBER [jan];
```

## Controleren

Rollenlidmaatschap van een database (alleen lezen):

```sql safe
USE shopdb;
SELECT r.name AS rol, m.name AS lid
FROM sys.database_role_members rm
JOIN sys.database_principals r ON r.principal_id = rm.role_principal_id
JOIN sys.database_principals m ON m.principal_id = rm.member_principal_id
ORDER BY r.name, m.name;
```

Effectieve rechten van de huidige gebruiker:

```sql safe
SELECT * FROM fn_my_permissions(NULL, 'DATABASE');
```

## Orphaned users na een restore

Na het terugzetten van een database op een andere server bestaat de user nog, maar de bijbehorende login niet (of heeft een andere SID). De user is dan "orphaned". Zoek ze:

```sql safe
USE shopdb;
SELECT dp.name, dp.sid
FROM sys.database_principals dp
LEFT JOIN sys.server_principals sp ON dp.sid = sp.sid
WHERE dp.type IN ('S','U') AND sp.sid IS NULL AND dp.authentication_type_desc = 'INSTANCE'
  AND dp.name NOT IN ('dbo','guest','INFORMATION_SCHEMA','sys');
```

Herstel door de user opnieuw aan een bestaande login te koppelen:

```sql change
USE shopdb;
ALTER USER app_svc WITH LOGIN = app_svc;
```

> [!INFO] De oudere procedure `sp_change_users_login` is verouderd (deprecated); gebruik `ALTER USER ... WITH LOGIN`.

## Contained database (concept)

In een **contained database** staat de authenticatie in de database zelf: een user met wachtwoord (`CREATE USER naam WITH PASSWORD = '...'`) heeft geen login op serverniveau nodig. De database is dan los verplaatsbaar zonder orphaned users. De serveroptie `contained database authentication` moet daarvoor aan staan en de database krijgt `CONTAINMENT = PARTIAL`.

## Veelvoorkomende fouten

- **18456**: inloggen mislukt; de state in de ERRORLOG geeft de reden (wachtwoord, uitgeschakelde login, database niet toegankelijk).
- **15007 / 15023**: login bestaat niet, respectievelijk user bestaat al in de database.
- Windows-login werkt niet omdat het account in een ander domein staat zonder trust.

> [!WAARSCHUWING] Gebruik het sa-account niet voor applicaties. Zet het uit of geef het een zeer sterk wachtwoord als de instance Mixed Mode gebruikt.

***

Bronnotitie: niet live gecontroleerd.
---
id: sql-server-restore-move-norecovery-filelistonly
title: SQL Server RESTORE naar een ander pad: FILELISTONLY, MOVE en NORECOVERY/RECOVERY
category: applicaties-databases
subcategory: SQL Server
description: Een back-up inspecteren met RESTORE FILELISTONLY en HEADERONLY, terugzetten naar andere bestandslocaties met WITH MOVE, en een database na NORECOVERY online brengen met RECOVERY.
kind: procedure
platform: Windows Server, Linux (SQL Server 2017-2022)
difficulty: gevorderd
tech: [SQL Server, T-SQL]
tags: [restore database, with move, norecovery, recovery, filelistonly, headeronly, verifyonly, replace, stats, back-up herstellen, restoring, logical name, mdf, ldf, restore naar andere server]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-server-recovery-models-backupstrategie, sql-server-transactielog-backup-pitr, sql-backup-restore, database-backupstrategie-rpo-rto]
rights: Lidmaatschap van dbcreator of sysadmin; leestoegang tot het back-upbestand voor het SQL Server-serviceaccount
status: general
errorcodes: [3154, 3201, 5133, 3159]
source: Microsoft Learn - RESTORE Statements (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/statements/restore-statements-transact-sql | official | niet live gecontroleerd (2026-12)
---
## Doel

Je zet een back-up (`.bak`) terug op een andere server of in een andere map dan waar de originele database stond. De bestandspaden uit de back-up bestaan daar mogelijk niet; met `WITH MOVE` kies je nieuwe paden. Met `NORECOVERY` laat je de database in de herstelstand zodat je daarna een differential of logback-ups kunt toepassen.

## Stap 1: inhoud van de back-up bekijken

Geen wijzigingen, alleen lezen.

```sql safe
RESTORE HEADERONLY FROM DISK = N'D:\Backup\shopdb_full.bak';
RESTORE FILELISTONLY FROM DISK = N'D:\Backup\shopdb_full.bak';
RESTORE VERIFYONLY FROM DISK = N'D:\Backup\shopdb_full.bak';
```

- `HEADERONLY` toont per back-upset onder meer type, begin- en eindtijd en de positie.
- `FILELISTONLY` toont de **logische namen** (`LogicalName`) en de oorspronkelijke paden van de data- en logbestanden. Je hebt de logische namen nodig voor `MOVE`.
- `VERIFYONLY` controleert dat de back-up leesbaar en volledig is. Het bewijst niet dat de data inhoudelijk consistent is; een echte testrestore blijft nodig.

## Stap 2: terugzetten met MOVE

```sql danger
RESTORE DATABASE shopdb_test
FROM DISK = N'D:\Backup\shopdb_full.bak'
WITH MOVE N'shopdb'     TO N'E:\SQLData\shopdb_test.mdf',
     MOVE N'shopdb_log' TO N'F:\SQLLog\shopdb_test_log.ldf',
     STATS = 10;
```

Voorbeeldwaarden: logische namen `shopdb` en `shopdb_log`, doeldatabase `shopdb_test`. Een nieuwe databasenaam in de `RESTORE`-regel is de veiligste manier om niets te overschrijven.

> [!WAARSCHUWING] Met `WITH REPLACE` overschrijf je een bestaande database met dezelfde naam zonder waarschuwing. Gebruik het alleen als je zeker weet dat de bestaande database weg mag.

## Stap 3: herstelketen met NORECOVERY

Bij een keten (volledig, differential, log) zet je alle stappen behalve de laatste op `NORECOVERY`:

```sql danger
RESTORE DATABASE shopdb FROM DISK = N'D:\Backup\shopdb_full.bak' WITH NORECOVERY, REPLACE;
RESTORE DATABASE shopdb FROM DISK = N'D:\Backup\shopdb_diff.bak' WITH NORECOVERY;
RESTORE LOG shopdb FROM DISK = N'D:\Backup\shopdb_log1.trn' WITH RECOVERY;
```

De database staat na `NORECOVERY` in de status *Restoring* en is niet benaderbaar. De laatste stap met `RECOVERY` draait de nog openstaande transacties terug en brengt de database online.

Is een database per ongeluk op `NORECOVERY` blijven staan en is er geen verdere back-up om toe te passen, dan breng je hem online met:

```sql change
RESTORE DATABASE shopdb WITH RECOVERY;
```

## Controle achteraf

```sql safe
SELECT name, state_desc, recovery_model_desc FROM sys.databases WHERE name IN ('shopdb','shopdb_test');
DBCC CHECKDB (shopdb_test) WITH NO_INFOMSGS;
```

`state_desc` moet `ONLINE` zijn. Een `CHECKDB` zonder meldingen bevestigt dat de structuur in orde is. Orphaned users? Zie het artikel over logins, users en rollen.

## Veelvoorkomende fouten

| Code | Betekenis |
| --- | --- |
| 3201 | Back-upbestand niet te openen: pad fout of serviceaccount heeft geen leesrecht |
| 3154 | De back-upset hoort bij een andere database; gebruik `WITH REPLACE` bewust of een andere naam |
| 3159 | Staartlog van de huidige database niet gemaakt; maak eerst een `BACKUP LOG ... WITH NORECOVERY` of gebruik `REPLACE` |
| 5133 | Doelmap bestaat niet of is niet toegankelijk |

***

Bronnotitie: niet live gecontroleerd.
---
id: sql-server-errorlog-dmv-basis
title: SQL Server ERRORLOG lezen en live sessies bekijken met sp_who2 en DMV's
category: applicaties-databases
subcategory: SQL Server
description: De SQL Server ERRORLOG vinden en doorzoeken met sp_readerrorlog, en lopende sessies, blokkades en trage requests bekijken met sp_who2 en sys.dm_exec_requests.
kind: troubleshooting
platform: Windows Server, Linux (SQL Server 2017-2022)
difficulty: gemiddeld
tech: [SQL Server, T-SQL]
tags: [errorlog, sp_readerrorlog, sp_who2, dm_exec_requests, dm_exec_sessions, blocking_session_id, wait_type, kill, spid, dmv, sql server log, login failed, geblokkeerde sessie, lopende queries]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-server-verbinding-mislukt-1433-browser-firewall, sql-server-deadlock-graph-analyseren, sqlcmd-sql-server-beheer, sql-server-tempdb-capaciteit-diagnose]
rights: VIEW SERVER STATE (SQL Server 2019 en lager) of VIEW SERVER PERFORMANCE STATE (2022) voor de DMV's; sysadmin voor sp_readerrorlog
status: general
errorcodes: [18456]
source: Microsoft Learn - sys.dm_exec_requests | https://learn.microsoft.com/en-us/sql/relational-databases/system-dynamic-management-views/sys-dm-exec-requests-transact-sql | official | niet live gecontroleerd (2026-12)
---
## Doel

Bij een storing wil je twee dingen weten: wat zegt SQL Server zelf in zijn logboek (ERRORLOG), en wat gebeurt er nu (sessies en requests). Dit artikel behandelt alleen de basis die je veilig kunt gebruiken; diepere analyse (wait stats, Query Store) staat in aparte artikelen.

## De ERRORLOG

De ERRORLOG is een tekstbestand dat SQL Server bij elke start roteert; standaard blijven zes oudere logs bewaard (`ERRORLOG.1` t/m `ERRORLOG.6`). Locatie opvragen:

```sql safe
SELECT SERVERPROPERTY('ErrorLogFileName') AS errorlog_pad;
```

Doorzoeken zonder het bestand te openen. Parameters: lognummer (0 = huidig), logtype (1 = SQL Server, 2 = SQL Agent), zoektekst:

```sql safe
EXEC sp_readerrorlog 0, 1, N'Login failed';
EXEC sp_readerrorlog 0, 1, N'Error:';
EXEC sp_readerrorlog 1, 1, N'Recovery of database';
```

Veel gezochte meldingen: `Login failed for user` (met een `State`-nummer dat de reden aangeeft), `Server is listening on`, `Recovery of database ... is complete` en meldingen over schijfruimte of I/O-problemen.

> [!INFO] Het bestand staat standaard in de map `...\MSSQL\Log` van de instance. Het pad bevat het versienummer van de instance en verschilt per installatie; gebruik daarom `SERVERPROPERTY('ErrorLogFileName')`.

## Wie doet er wat nu?

Snelste overzicht (verouderd maar nog bruikbaar):

```sql safe
EXEC sp_who2;
```

Kolom `BlkBy` toont het sessienummer dat een sessie blokkeert. Moderner en filterbaar:

```sql safe
SELECT r.session_id, r.status, r.command, r.wait_type, r.wait_time,
       r.blocking_session_id, r.cpu_time, r.total_elapsed_time,
       DB_NAME(r.database_id) AS db, s.login_name, s.host_name,
       SUBSTRING(t.text, (r.statement_start_offset/2)+1,
         ((CASE r.statement_end_offset WHEN -1 THEN DATALENGTH(t.text) ELSE r.statement_end_offset END
           - r.statement_start_offset)/2)+1) AS statement
FROM sys.dm_exec_requests r
JOIN sys.dm_exec_sessions s ON s.session_id = r.session_id
CROSS APPLY sys.dm_exec_sql_text(r.sql_handle) t
WHERE r.session_id > 50 AND r.session_id <> @@SPID
ORDER BY r.total_elapsed_time DESC;
```

Alleen blokkades:

```sql safe
SELECT session_id, blocking_session_id, wait_type, wait_time
FROM sys.dm_exec_requests
WHERE blocking_session_id <> 0;
```

De sessie die zelf nergens op wacht maar anderen blokkeert (bovenaan de keten) is de kandidaat om te onderzoeken.

## Een sessie beëindigen

```sql danger
KILL 63;
```

Voorbeeld: sessie 63. Een `KILL` draait de lopende transactie terug; bij een grote wijziging kan de rollback lang duren. Met `KILL 63 WITH STATUSONLY` zie je de voortgang.

> [!WAARSCHUWING] Beëindig nooit systeemsessies of sessies van back-ups zonder te weten wat ze doen. Beoordeel eerst `command`, `login_name` en de querytekst.

## Voorbeeld van verwachte uitvoer

```text output
session_id  status     command  wait_type   wait_time  blocking_session_id  db      login_name
----------  ---------  -------  ----------  ---------  -------------------  ------  ----------
63          suspended  UPDATE   LCK_M_X     48210      57                   shopdb  app_svc
57          sleeping   NULL     NULL        NULL       0                    shopdb  app_svc
```

Hier wacht sessie 63 op een lock (`LCK_M_X`) die sessie 57 vasthoudt; sessie 57 heeft een open transactie die niet is afgerond.

## Veelvoorkomende fouten

- "The user does not have permission to perform this action": VIEW SERVER STATE ontbreekt.
- Alleen de laatste ERRORLOG doorzoeken terwijl het incident in `ERRORLOG.1` staat: gebruik `sp_readerrorlog 1, 1, ...`.
- Conclusies trekken uit een `sleeping` sessie met open transactie zonder de applicatie te raadplegen.

***

Bronnotitie: niet live gecontroleerd.
---
id: sql-server-express-developer-installatie-beperkingen
title: SQL Server installeren: Express, Developer en SSMS, met de beperkingen van Express
category: applicaties-databases
subcategory: SQL Server
description: Welke SQL Server-editie je kiest voor test of kleine productie, hoe je installeert (SSMS apart), en welke beperkingen Express heeft, zoals de databasegrootte en het ontbreken van SQL Server Agent.
kind: concept
platform: Windows Server, Windows 10/11 (SQL Server 2019-2022)
difficulty: beginner
tech: [SQL Server, SSMS]
tags: [sql server express, developer edition, standard, enterprise, ssms, management studio, installatie, 10 gb, sql server agent, beperkingen, editie, licentie, sqlcmd, instance, mixed mode]
wp: [P2-K1-W3, B1-K3-W1]
related: [sqlcmd-sql-server-beheer, sql-server-verbinding-mislukt-1433-browser-firewall, licentiebeheer-software-inventaris, sql-server-logins-users-rollen]
rights: Lokale beheerder voor installatie
status: unverified
errorcodes: []
source: Microsoft Learn - Editions and supported features of SQL Server | https://learn.microsoft.com/en-us/sql/sql-server/editions-and-components-of-sql-server-2022 | official | niet live gecontroleerd (2026-12)
---
## Doel

Je kiest de juiste SQL Server-editie en voert een basisinstallatie uit. Het belangrijkste inzicht voor beheerders: **Express** is gratis maar beperkt, **Developer** heeft alle functies maar mag alleen voor ontwikkeling en test.

## Edities in het kort

| Editie | Gebruik | Opmerking |
| --- | --- | --- |
| Express | Kleine applicaties, test, leren | Gratis; beperkte grootte en resources |
| Developer | Ontwikkeling en test | Functioneel gelijk aan Enterprise; niet voor productie |
| Standard | Productie, middelgroot | Betaald, licentie per core of server plus CAL |
| Enterprise | Productie, hoge eisen | Betaald, alle functies |

> [!VERIFIEER] De limieten van Express wijzigen per versie. Controleer de actuele waarden in de officiële tabel voor jouw versie voordat je een ontwerp erop baseert.

## Beperkingen van Express (algemeen bekend)

- Een maximale grootte per database voor relationele data (**10 GB** in recente versies), exclusief logbestand.
- Beperkt aantal gebruikte processorsockets/cores en een beperkt geheugen voor de bufferpool.
- **Geen SQL Server Agent**: geplande jobs (zoals back-ups) moeten via Windows Taakplanner met `sqlcmd` of PowerShell worden gedaan.
- Sommige functies voor hoge beschikbaarheid en prestaties ontbreken.

Heb je na groei meer dan 10 GB per database nodig, plan dan op tijd een migratie naar Standard.

## Installatie: stappen

1. Download het installatieprogramma van de editie via de officiële Microsoft-site. Controleer de herkomst en handtekening.
2. Start het installatieprogramma en kies een type: *Basic* (snel, standaardinstellingen) of *Custom* (volledige keuze van functies, paden, collation, authenticatiemodus).
3. Bij *Custom*: kies een **instance-naam** (standaard `MSSQLSERVER` voor de default instance; Express gebruikt standaard `SQLEXPRESS`), de **collation**, de **authenticatiemodus** (Windows of Mixed Mode) en voeg jezelf toe als SQL Server-beheerder.
4. Plaats data, log en tempdb bij voorkeur op aparte schijven.
5. Installeer **SQL Server Management Studio (SSMS)** apart; het wordt sinds SQL Server 2016 niet meer meegeleverd.

> [!LET OP] De collation is na de installatie lastig te wijzigen. Controleer wat de applicatie vereist voordat je kiest; een verkeerde collation geeft sorteer- en vergelijkingsproblemen.

## Controle na installatie

```bash safe
sqlcmd -S .\SQLEXPRESS -E -Q "SELECT @@VERSION, SERVERPROPERTY('Edition') AS editie"
```

(Voor een default instance: `-S .`.) Controleer in Services dat `SQL Server (SQLEXPRESS)` draait en dat je kunt verbinden met SSMS. Voor toegang vanaf andere computers: zie het artikel over verbindingsproblemen (TCP/IP aanzetten, firewall).

## Veelvoorkomende fouten

- Installatie mislukt door een ontbrekende vereiste of een eerdere halve installatie; lees het installatielog in de map `Setup Bootstrap\Log`.
- Je kunt niet verbinden met Express vanaf een andere computer: TCP/IP staat standaard uit.
- Database loopt vol bij de limiet: archiveer of migreer.

***

Bronnotitie: niet live gecontroleerd; limieten en paden per versie verifiëren.
---
id: applicatie-update-rollback-procedure
title: Applicatie-update uitvoeren met terugdraaiprocedure (rollback)
category: applicaties-databases
subcategory: Applicatiebeheer
description: Een herhaalbare procedure om een applicatie te updaten: voorbereiding, back-up, uitvoering, test, en een vooraf geteste manier om terug te gaan naar de vorige versie.
kind: procedure
platform: Windows en Linux
difficulty: gemiddeld
tech: [Wijzigingsbeheer, IIS, Databases]
tags: [update, rollback, terugdraaien, uitrol, release, onderhoudsvenster, back-up, versie, wijzigingsbeheer, change management, deployment, testplan, smoke test, applicatie-update, patch]
wp: [P2-K1-W3, B1-K3-W1]
related: [software-uitrol-pilot-terugdraaiplan, database-schemawijzigingen-procedure, config-bestanden-web-config-appsettings-valkuilen, applicatie-logs-onderhoud-updates, applicatie-troubleshooting-diagnosepad]
rights: Beheerrechten op de applicatieserver; databasebeheerder bij schemawijzigingen
status: general
errorcodes: []
source: Microsoft Learn - Web Deploy en IIS publiceren (hoofdpagina IIS-documentatie) | https://learn.microsoft.com/en-us/iis/ | general | niet live gecontroleerd (2026-12)
---
## Doel

Een update op een productieapplicatie is een risico: de nieuwe versie kan een fout bevatten of niet met de omgeving werken. Met een vaste procedure, inclusief een rollback die je vooraf hebt gecontroleerd, houd je de schade klein.

## Wanneer gebruik je dit?

- Nieuwe versie van een bedrijfsapplicatie of website uitrollen.
- Configuratie- of runtimewijziging met mogelijke gevolgen voor de applicatie.
- Software-uitrol naar gebruikers verloopt via het artikel over pilotgroepen; dit artikel gaat over serverapplicaties.

## Voorbereiding (vóór het onderhoudsvenster)

1. **Lees de release notes** van de nieuwe versie: wijzigingen, vereisten (runtime, databaseversie), bekende problemen.
2. **Test in een testomgeving** die op productie lijkt, inclusief een kopie van productiegegevens als dat mag.
3. **Plan** het onderhoudsvenster, informeer gebruikers en leg de goedkeuring vast volgens het wijzigingsproces.
4. **Beschrijf het terugdraaiplan** met concrete stappen en een beslismoment ("als de smoketest om 22:30 niet slaagt, draaien we terug").
5. **Controleer afhankelijkheden**: wordt de databasestructuur gewijzigd? Dan is terugdraaien lastiger; zie het artikel over schemawijzigingen.

## Back-up en terugdraaipunt

Maak vóór de update een kopie van wat je nodig hebt om terug te gaan:

- De applicatiemap (binaries en configuratie).
- De configuratiebestanden afzonderlijk, met datum.
- Een databaseback-up, of een database-snapshot waar de omgeving dat ondersteunt.
- Bij een virtuele machine: een snapshot of checkpoint, zie voorzorgen hieronder.

```powershell change
$datum = Get-Date -Format 'yyyyMMdd-HHmm'
Copy-Item 'C:\inetpub\wwwroot\mijnapp' "D:\Rollback\mijnapp-$datum" -Recurse
```

Voorbeeld: kopie van een IIS-applicatiemap naar een rollbackmap. Controleer dat de kopie compleet is (aantal bestanden en grootte).

> [!LET OP] Een VM-snapshot is geen back-up en is alleen geschikt voor een korte periode. Gaat de update gepaard met gegevenswijzigingen door gebruikers, dan gaan die bij terugzetten van de snapshot verloren. Bij databases is een logische back-up of een geteste restore betrouwbaarder.

## Uitvoering

1. Zet de applicatie in onderhoudsmodus of stop de toegang (bijvoorbeeld `app_offline.htm` in ASP.NET, of een onderhoudspagina op de load balancer).
2. Stop de applicatie of pool.
3. Voer de databasewijzigingen uit, als die er zijn.
4. Plaats de nieuwe bestanden; behoud de bestaande configuratie, tenzij de release notes anders zeggen.
5. Start de applicatie en zet onderhoudsmodus uit.
6. Noteer begin- en eindtijd en elke afwijking.

## Smoketest

Voer na de update een korte, vaste controle uit:

- De startpagina of een health-endpoint antwoordt met de verwachte statuscode.
- Aanmelden werkt.
- Een kernhandeling (bijvoorbeeld een order opvragen) werkt.
- De applicatielog en Event Viewer bevatten geen nieuwe fouten.

```powershell safe
(Invoke-WebRequest -Uri 'https://app.corp.example/health' -UseBasicParsing).StatusCode
```

## Terugdraaien (rollback)

Draai terug als de smoketest faalt of het beslismoment is bereikt:

1. Zet de applicatie in onderhoudsmodus en stop hem.
2. Zet de oude map terug en herstel de oude configuratie.
3. Zet de database terug als de schemawijziging niet compatibel is (restore uit de back-up van vóór de update; wijzigingen sinds dat moment gaan verloren).
4. Start de applicatie en voer dezelfde smoketest uit.
5. Meld de terugdraaiactie en de vermoedelijke oorzaak aan het ontwikkelteam of de leverancier.

```powershell danger
Remove-Item 'C:\inetpub\wwwroot\mijnapp' -Recurse -Force
Copy-Item 'D:\Rollback\mijnapp-20261201-2200' 'C:\inetpub\wwwroot\mijnapp' -Recurse
```

> [!WAARSCHUWING] Het verwijderen van de huidige map is onomkeerbaar. Controleer eerst dat de kopie bruikbaar is. Hernoem de huidige map liever (bijvoorbeeld `mijnapp-fout`) zodat je de mislukte versie kunt onderzoeken.

## Veelvoorkomende fouten

- Geen aparte kopie van de configuratie gemaakt; na het overschrijven is de oude instelling weg.
- Rollbackplan nooit getest, bijvoorbeeld een back-up die niet terug te zetten blijkt.
- Update in één keer op alle servers in een cluster; beter is stapsgewijs (eerst één node).
- Databasewijziging niet teruggedraaid, waardoor de oude applicatieversie niet meer werkt met het nieuwe schema.

***

Bronnotitie: niet live gecontroleerd.
---
id: dotnet-java-runtime-installeren-controleren
title: .NET- en Java-runtimes installeren en controleren: versies, SDK versus runtime en JAVA_HOME
category: applicaties-databases
subcategory: Applicatiebeheer
description: Uitzoeken welke .NET- en Java-versies op een server staan, het verschil tussen runtime en SDK, de ASP.NET Core Hosting Bundle voor IIS en het instellen van JAVA_HOME en PATH.
kind: procedure
platform: Windows en Linux
difficulty: gemiddeld
tech: [.NET, Java, PowerShell, IIS]
tags: [dotnet, .net framework, .net runtime, sdk, hosting bundle, java, jre, jdk, openjdk, java_home, path, runtime, versie, dotnet --list-runtimes, java -version, compatibiliteit]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-compatibiliteit-32-64-bit-runtimes, iis-fouten-500-502-503-diagnose, applicatie-installatie-advies-checklist, winget-softwarebeheer]
rights: Lokale beheerder (Windows) of root (Linux) voor installatie; geen rechten nodig om versies te lezen
status: general
errorcodes: []
source: Microsoft Learn - .NET downloads en installatie | https://learn.microsoft.com/en-us/dotnet/core/install/ | official | niet live gecontroleerd (2026-12)
source: OpenJDK - hoofdsite | https://openjdk.org/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een applicatie start niet met de melding dat een runtime ontbreekt of verkeerd is. Dit artikel laat zien hoe je vaststelt welke versies aanwezig zijn en wat je moet installeren, zonder een SDK op een productieserver te zetten die er niet hoort.

## Begrippen

| Begrip | Betekenis |
| --- | --- |
| Runtime | Voert bestaande applicaties uit. Dit is wat een productieserver nodig heeft |
| SDK / JDK | Bevat ook compiler en ontwikkeltools. Nodig voor ontwikkelaars en buildservers |
| .NET Framework | Het oude, Windows-only platform (4.x), onderdeel van Windows |
| .NET (voorheen .NET Core) | Het moderne platform (6, 8, enzovoort), naast elkaar installeerbaar per versie |
| ASP.NET Core Hosting Bundle | Runtime plus IIS-module, nodig om ASP.NET Core-apps onder IIS te draaien |
| JRE / JDK | Java-runtime, respectievelijk Java-ontwikkelkit |

Meerdere .NET-versies kunnen naast elkaar op één server staan. Een applicatie draait op de versie waarvoor hij gemaakt is (of een door hem toegestane nieuwere patchversie); een nieuwere hoofdversie vervangt de oude niet automatisch.

## Controleren wat er staat

.NET (moderne versies):

```powershell safe
dotnet --list-runtimes
dotnet --list-sdks
dotnet --info
```

Het commando `dotnet` bestaat alleen als minimaal de runtime of SDK is geïnstalleerd en op het PATH staat. De uitvoer toont per runtime (`Microsoft.NETCore.App`, `Microsoft.AspNetCore.App`) de versie en het pad.

.NET Framework 4.x (Windows), via het registerwaarde `Release`:

```powershell safe
Get-ItemPropertyValue 'HKLM:\SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full' -Name Release
```

Een waarde van 528040 of hoger komt overeen met .NET Framework 4.8 of nieuwer. De exacte tabel per Windowsversie staat in de Microsoft-documentatie.

Java:

```bash safe
java -version
where java
echo %JAVA_HOME%
```

Op Linux gebruik je `which java` en `echo $JAVA_HOME`. De uitvoer van `java -version` toont leverancier en versie (bijvoorbeeld een OpenJDK-build). Meerdere Java-installaties zijn mogelijk; welke de applicatie gebruikt, hangt van `JAVA_HOME`, het PATH of een expliciet pad in de start-opdracht af.

## Installeren

1. Stel de vereiste versie vast uit de documentatie van de applicatie of het foutbericht.
2. Haal de installer van de officiële bron (Microsoft voor .NET, de leverancier van je JDK-build voor Java). Controleer de herkomst.
3. Installeer de **runtime** (niet de SDK) op productieservers.
4. Voor ASP.NET Core onder IIS: installeer de **Hosting Bundle** nadat IIS is geïnstalleerd. Herstart daarna IIS zodat de module wordt geladen.

```cmd change admin
net stop was /y
net start w3svc
```

Via winget (als je dat gebruikt voor softwarebeheer; zoek eerst de exacte pakket-ID):

```powershell safe
winget search "Microsoft .NET Runtime"
```

## JAVA_HOME en PATH instellen (Windows)

```powershell change admin
[Environment]::SetEnvironmentVariable('JAVA_HOME', 'C:\Program Files\Eclipse Adoptium\jdk-17.0.9.9-hotspot', 'Machine')
```

Voorbeeldwaarde; gebruik het werkelijke installatiepad op jouw server. Open daarna een nieuwe console of herstart de service, want lopende processen nemen de wijziging niet over. Voeg `%JAVA_HOME%\bin` toe aan het PATH als dat nodig is.

> [!LET OP] Een omgevingsvariabele op machineniveau geldt voor alle applicaties. Heeft een andere applicatie een andere Java-versie nodig, verwijs dan in de start-opdracht van die applicatie naar het pad in plaats van `JAVA_HOME` te wijzigen.

## Controle achteraf

Start de applicatie en controleer in de log dat hij de verwachte runtimeversie gebruikt. Voor IIS: vraag de site op en controleer dat 502.5 of 500.30 niet meer optreden.

## Veelvoorkomende fouten

- De SDK geïnstalleerd waar de runtime volstaat, wat de aanvalsoppervlakte en het onderhoud vergroot.
- Hosting Bundle vóór IIS geïnstalleerd: de module ontbreekt; herstel door de Hosting Bundle opnieuw te installeren (repair).
- Een 32-bit runtime geïnstalleerd waar de applicatie 64-bit is, of andersom (zie het artikel over 32/64-bit).
- Oude Java-versies laten staan zonder beveiligingsupdates.

***

Bronnotitie: niet live gecontroleerd; versienummers en paden per installatie verifiëren.
---
id: applicatie-compatibiliteit-32-64-bit-runtimes
title: Applicatiecompatibiliteit: 32-bit en 64-bit, WOW64, ODBC en IIS
category: applicaties-databases
subcategory: Applicatiebeheer
description: Hoe 32-bit en 64-bit programma's naast elkaar leven op 64-bit Windows, waar bestanden en registersleutels staan, en de typische problemen met ODBC-bronnen, drivers en IIS-application pools.
kind: concept
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [Windows, WOW64, ODBC, IIS, PowerShell]
tags: [32-bit, 64-bit, x86, x64, wow64, program files x86, syswow64, odbc 32-bit, odbcad32, enable 32-bit applications, driver, bitness, compatibiliteit, registry wow6432node, oledb, jet, access driver]
wp: [P2-K1-W3, B1-K3-W1]
related: [odbc-jdbc-connection-strings-beheer, dotnet-java-runtime-installeren-controleren, iis-fouten-500-502-503-diagnose, applicatie-installatie-advies-checklist]
rights: Geen voor het lezen; beheerder voor wijzigingen aan application pools en drivers
status: general
errorcodes: []
source: Microsoft Learn - Running 32-bit applications (WOW64) | https://learn.microsoft.com/en-us/windows/win32/winprog64/running-32-bit-applications | official | niet live gecontroleerd (2026-12)
---
## Doel

64-bit Windows kan 32-bit programma's draaien via de compatibiliteitslaag **WOW64**. Het mengen heeft regels: een 64-bit proces kan geen 32-bit driver laden en omgekeerd. Veel "driver niet gevonden"- of "kan DLL niet laden"-fouten komen voort uit een verkeerde combinatie.

## De belangrijkste regel

Een proces is 32-bit of 64-bit en alle DLL's, drivers en providers die het laadt, moeten van **dezelfde bitness** zijn. Een 64-bit applicatie kan dus geen 32-bit ODBC-driver gebruiken, en een 32-bit applicatie geen 64-bit driver.

## Waar staat wat?

| Onderdeel | 64-bit | 32-bit |
| --- | --- | --- |
| Programma's | `C:\Program Files` | `C:\Program Files (x86)` |
| Systeembestanden | `C:\Windows\System32` | `C:\Windows\SysWOW64` |
| Register (software) | `HKLM\SOFTWARE` | `HKLM\SOFTWARE\WOW6432Node` |
| ODBC-beheerprogramma | `C:\Windows\System32\odbcad32.exe` | `C:\Windows\SysWOW64\odbcad32.exe` |

De naam `System32` voor de 64-bit map is een historisch verschijnsel; de 32-bit versie staat juist in `SysWOW64`.

## Bitness controleren

Besturingssysteem en huidig proces:

```powershell safe
[Environment]::Is64BitOperatingSystem
[Environment]::Is64BitProcess
```

Welke bitness een draaiend proces heeft, zie je in Taakbeheer (tabblad Details, kolom Platform of de toevoeging "(32-bit)" achter de naam). Voor harde zekerheid kun je Sysinternals-tools gebruiken.

## ODBC-gegevensbronnen

ODBC-gegevensbronnen (DSN's) zijn per bitness gescheiden. Je maakt een 32-bit DSN met `C:\Windows\SysWOW64\odbcad32.exe` en een 64-bit DSN met het programma in `System32`. De beheerprogramma's lijken identiek en hebben dezelfde naam. Een DSN die je in de ene aanmaakt, is zichtbaar noch bruikbaar voor een applicatie van de andere bitness.

Geïnstalleerde ODBC-drivers (64-bit weergave):

```powershell safe
Get-OdbcDriver | Select-Object Name, Platform | Sort-Object Name
```

Het veld `Platform` toont of een driver 32-bit of 64-bit is. Gebruik `-Platform '32-bit'` om expliciet de 32-bit lijst te zien.

## IIS-application pools

Een 32-bit webapplicatie (bijvoorbeeld met een oude 32-bit component of driver) draait in een application pool waarvoor *Enable 32-Bit Applications* op `True` staat. Staat dat verkeerd, dan zie je vaak "HTTP Error 500.0" of "Could not load file or assembly ... or one of its dependencies" met een melding over een "bad image format".

```cmd safe
%windir%\system32\inetsrv\appcmd.exe list apppool "MijnApp" /text:enable32BitAppOnWin64
```

Wijzigen:

```cmd change admin
%windir%\system32\inetsrv\appcmd.exe set apppool "MijnApp" /enable32BitAppOnWin64:true
```

Een wijziging van de application pool herstart de pool; plan dit buiten gebruikstijd.

## Typische problemen

| Symptoom | Waarschijnlijke oorzaak |
| --- | --- |
| "Data source name not found and no default driver specified" | DSN of driver bestaat in de verkeerde bitness |
| "Bad image format" (HRESULT 0x8007000B) | 32-bit DLL in een 64-bit proces of omgekeerd |
| Excel- of Access-koppeling werkt niet in een 64-bit applicatie | Alleen een 32-bit driver geïnstalleerd; installeer de passende 64-bit driver (let op beperkingen bij het mixen met 32-bit Office) |
| Script vindt bestand niet onder `System32` | Een 32-bit proces wordt via WOW64 omgeleid naar `SysWOW64` |

> [!LET OP] Een 32-bit en 64-bit versie van hetzelfde stuurprogramma (zoals Microsoft Office-databasedrivers) kunnen elkaar blokkeren bij installatie. Lees de documentatie van de leverancier voordat je beide naast elkaar zet.

## Controle achteraf

Start de applicatie en voer een gegevensopvraging uit via de betreffende driver. Controleer dat de DSN of verbindingsstring met de juiste bitness werkt en dat er geen DLL-laadfouten in de log of Event Viewer verschijnen.

***

Bronnotitie: niet live gecontroleerd.
---
id: webapplicatie-deployment-php-node-python-concept
title: Webapplicaties uitrollen: PHP, Node.js en Python achter een webserver (concept)
category: applicaties-databases
subcategory: IIS en webservers
description: Hoe PHP-, Node.js- en Python-applicaties in productie draaien: applicatieproces, process manager of systemd-service, reverse proxy, configuratie en logging, met een voorbeeld van een systemd-unit.
kind: concept
platform: Linux (en Windows waar vermeld)
difficulty: gemiddeld
tech: [PHP, Node.js, Python, systemd, Nginx]
tags: [php-fpm, node, nodejs, python, gunicorn, uvicorn, wsgi, systemd unit, process manager, reverse proxy, deployment, uitrol, environment file, werkgebruiker, poort 3000, webapplicatie, productie]
wp: [P2-K1-W3, B1-K3-W1]
related: [reverse-proxy-load-balancing-concept, linux-reverse-proxy-nginx-certbot, config-bestanden-web-config-appsettings-valkuilen, applicatie-update-rollback-procedure, python-venv-pip-requests-json]
rights: Root of sudo voor het aanmaken van de service en het configureren van de webserver
status: general
errorcodes: []
source: systemd.service(5) handleiding | https://www.freedesktop.org/software/systemd/man/systemd.service.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Een applicatie die lokaal draait met een ontwikkelcommando is nog geen productieservice. In productie moet de applicatie automatisch starten, bij een crash herstart worden, onder een beperkt account draaien en alleen via de webserver bereikbaar zijn. Dit artikel beschrijft het gemeenschappelijke patroon voor PHP, Node.js en Python.

## Het patroon

```text output
Browser  ->  Webserver (Nginx/Apache/IIS, poort 80/443, TLS)  ->  Applicatieproces (interne poort of socket)
```

| Taal | Applicatielaag | Typische koppeling |
| --- | --- | --- |
| PHP | PHP-FPM (FastCGI Process Manager) | Webserver geeft `.php`-verzoeken door aan een FPM-socket of poort |
| Node.js | Het Node-proces zelf (bijvoorbeeld op poort 3000) | Reverse proxy van de webserver naar `127.0.0.1:3000` |
| Python | WSGI/ASGI-server zoals Gunicorn of Uvicorn | Reverse proxy naar een poort of Unix-socket |

De webserver doet TLS, statische bestanden en doorverwijzing; de applicatielaag voert de code uit en luistert alleen op localhost of een socket, niet op het netwerk.

## Stappen in het kort

1. **Eigen gebruiker**: maak een systeemaccount zonder login voor de applicatie.
2. **Code en afhankelijkheden**: zet de code in een vaste map (bijvoorbeeld `/opt/mijnapp`). Python: maak een virtuele omgeving en installeer vanuit `requirements.txt`; Node: `npm ci` op basis van de lockfile.
3. **Configuratie buiten de code**: gebruik een omgevingsbestand met beperkte rechten (bijvoorbeeld `/etc/mijnapp.env`, eigenaar root, leesbaar voor de service) voor geheimen.
4. **Service**: laat systemd het proces beheren.
5. **Reverse proxy**: configureer de webserver (zie het artikel over Nginx als reverse proxy).
6. **Logging**: laat de applicatie naar stdout schrijven; systemd stuurt dit naar het journal.

## Voorbeeld: systemd-unit voor een Node-applicatie

Bestand `/etc/systemd/system/mijnapp.service`:

```ini change
[Unit]
Description=Mijn webapplicatie
After=network.target

[Service]
User=mijnapp
Group=mijnapp
WorkingDirectory=/opt/mijnapp
EnvironmentFile=/etc/mijnapp.env
ExecStart=/usr/bin/node /opt/mijnapp/server.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Voor Python zou `ExecStart` bijvoorbeeld wijzen naar `/opt/mijnapp/venv/bin/gunicorn` met de WSGI-module en een `--bind 127.0.0.1:8000`; de modulenaam en opties hangen van jouw project af.

Activeren:

```bash change admin
sudo systemctl daemon-reload
sudo systemctl enable --now mijnapp.service
```

Status en logs:

```bash safe
systemctl status mijnapp.service
journalctl -u mijnapp.service -n 50 --no-pager
```

## Reverse proxy: kernpunt

De webserver geeft verkeer door naar `http://127.0.0.1:3000` (Node) of de gekozen poort of socket. Een foutieve doorverwijzing geeft meestal **502 Bad Gateway** (proces niet bereikbaar) of **504 Gateway Timeout** (proces te traag). Zie het artikel over Nginx als reverse proxy en de statuscodes voor de diagnose.

## Controle achteraf

```bash safe
ss -tlnp | grep -E ':3000|:8000'
curl -I http://127.0.0.1:3000/
curl -I https://app.corp.example/
```

De interne poort moet alleen op `127.0.0.1` luisteren; de publieke URL moet via de webserver met TLS antwoorden.

## Veelvoorkomende fouten

- Applicatie draait als `root`: een kwetsbaarheid in de code geeft dan volledige serverrechten.
- Geheimen in de unit-file of in de code in plaats van een beperkt leesbaar omgevingsbestand.
- Het proces luistert op `0.0.0.0` en is daardoor ook direct bereikbaar, voorbij TLS en firewall.
- Het ontwikkelcommando (`npm start` met autoreload, `flask run`) in productie gebruiken in plaats van een productieserver.
- Geen `Restart=`; na een crash blijft de applicatie uit.
- Bestandsrechten van de uploadmap te ruim (schrijfbaar voor iedereen) bij PHP-applicaties.

> [!WAARSCHUWING] Controleer na elke wijziging aan de service met `systemctl status` en de logs voordat je het onderhoudsvenster sluit. Een service die direct weer stopt, geeft anders pas bij de eerste gebruiker een foutmelding.

***

Bronnotitie: niet live gecontroleerd; opties en paden per applicatie en distributie verifiëren.
---
id: applicatie-inventarisatie-afhankelijkheden-vastleggen
title: Applicatie-inventarisatie: eigenaar, afhankelijkheden, poorten en herstelinformatie vastleggen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Een vaste set gegevens die je per applicatie vastlegt (eigenaar, versie, server, database, poorten, serviceaccount, back-up, herstelvolgorde) zodat beheer, migratie en storingsanalyse sneller gaan.
kind: template
platform: Algemeen
difficulty: beginner
tech: [Documentatie, CMDB]
tags: [applicatie-inventarisatie, applicatiedossier, cmdb, afhankelijkheden, eigenaar, poorten, serviceaccount, herstelvolgorde, rto, documentatie, template, applicatieoverzicht, asset management, beheerdocument]
wp: [P2-K1-W3, B1-K3-W1]
related: [licentiebeheer-software-inventaris, windows-powershell-get-package-software-inventaris, applicatie-installatie-advies-checklist, database-migratie-checklist, database-backupstrategie-rpo-rto]
rights: Geen; informatie komt van applicatie-eigenaar en beheerders
status: general
errorcodes: []
source: ITIL en CMDB-beheer, algemene praktijk (geen enkele officiële pagina) | https://www.axelos.com/ | general | niet live gecontroleerd (2026-12)
---
## Doel

Bij een storing of migratie is de vraag zelden "hoe werkt dit?" maar "wie, waar, wat en in welke volgorde?". Een korte, actuele applicatiebeschrijving beantwoordt dat. Dit artikel geeft een sjabloon. De softwarelijst van een computer (welke programma's staan erop) vind je met de software-inventarisatie; dit sjabloon beschrijft de **bedrijfsapplicatie** als geheel.

## Wanneer gebruik je dit?

- Bij het in beheer nemen van een nieuwe applicatie.
- Voorafgaand aan een migratie, upgrade of herstelplan.
- Bij het opstellen van een incident- of herstelvolgorde na een grote storing.

## Sjabloon

| Onderdeel | Wat leg je vast? | Voorbeeld |
| --- | --- | --- |
| Naam en doel | Wat doet de applicatie voor wie? | Orderbeheer, afdeling Verkoop |
| Eigenaar (bedrijf) | Wie beslist over wijzigingen en toegang? | Teamleider Verkoop |
| Technisch beheerder | Wie lost storingen op? | Applicatiebeheer, 2e lijn |
| Leverancier en contract | Ondersteuningscontact en afspraken | Leverancier X, ondersteuning op werkdagen |
| Versie en patchniveau | Huidige versie en datum laatste update | 4.2.1, update 2026-11-14 |
| Servers en omgeving | Namen, rol, productie en test | app01 (web), sql01 (database) |
| Runtime en platform | Besturingssysteem, .NET/Java/PHP-versie | Windows Server 2022, .NET 8 |
| Database | Instance, databasenaam, grootte | sql01\PROD, shopdb |
| Poorten en protocollen | Wie praat met wie, op welke poort | Web 443, SQL 1433 |
| Serviceaccounts | Welke accounts, waar gebruikt (geen wachtwoorden!) | `CORP\svc_shop` |
| Koppelingen | Andere systemen en interfaces | Boekhoudkoppeling, API van leverancier |
| Certificaten | Onderwerp, vervaldatum, wie vernieuwt | `shop.corp.example`, vervalt 2027-03-01 |
| Geplande taken | Wat draait wanneer | Nachtelijke import 02:00 |
| Back-up | Wat, hoe vaak, waar, hoe lang bewaard | Dagelijks, 30 dagen |
| RPO en RTO | Maximaal gegevensverlies en hersteltijd | RPO 1 uur, RTO 4 uur |
| Herstelvolgorde | Wat moet eerst weer draaien | 1 database, 2 applicatie, 3 koppelingen |
| Monitoring | Welke controles en alerts bestaan | Health check, schijf, back-upleeftijd |
| Licentie | Type, aantal, vernieuwing | Zie licentiebeheer |
| Documentatie | Waar staan handleidingen en runbooks | Link naar beheerdossier |

> [!LET OP] Zet geen wachtwoorden of sleutels in dit dossier. Verwijs naar de kluis of het wachtwoordbeheersysteem waar ze staan.

## Gegevens verzamelen

Een deel kun je automatisch ophalen; de rest komt uit gesprekken met de eigenaar en de leverancier.

```powershell safe
Get-Service | Where-Object Name -like '*shop*' | Select-Object Name, Status, StartType
Get-CimInstance Win32_Service | Where-Object Name -like '*shop*' | Select-Object Name, StartName
Get-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess | Sort-Object LocalPort
Get-ScheduledTask | Where-Object TaskPath -like '*Shop*' | Select-Object TaskName, State
```

`StartName` toont onder welk account de service draait. Pas de filters (`*shop*`, `*Shop*`) aan op jouw applicatie.

## Actueel houden

1. Controleer het dossier bij elke wijziging en minstens jaarlijks.
2. Koppel het aan het wijzigingsproces: een wijziging is pas klaar als het dossier is bijgewerkt.
3. Test minstens jaarlijks of de herstelvolgorde klopt (een herstelproef).
4. Wijs een vaste eigenaar van het dossier aan.

## Voorbeeld van een ingevulde herstelvolgorde

1. Domeincontroller en DNS beschikbaar.
2. Databaseserver `sql01` terugzetten uit de laatste back-up en controleren.
3. Applicatieserver `app01` starten en configuratie controleren.
4. Koppelingen met extern systeem testen.
5. Gebruikers informeren; monitoring controleren.

## Veelvoorkomende fouten

- Een dossier dat bij oplevering is gemaakt en nooit is bijgewerkt: oud en daardoor misleidend.
- Alleen de technische onderdelen vastleggen; zonder eigenaar en contactgegevens blijft het bij escalatie onduidelijk wie beslist.
- Afhankelijkheden vergeten (bijvoorbeeld een certificaat dat verloopt of een serviceaccount met een wachtwoordverloop).
- Geen herstelvolgorde, waardoor bij een storing tijd verloren gaat met uitzoeken.

***

Bronnotitie: algemene beheerpraktijk, geen specifieke officiële bron; de vermelde bron-URL is slechts een hoofdpagina.
