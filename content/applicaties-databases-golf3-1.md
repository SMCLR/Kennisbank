---
id: postgresql-autovacuum-bloat-xid-wraparound-begrijpen
title: PostgreSQL Autovacuum, tabelbloat en XID wraparound begrijpen
category: applicaties-databases
subcategory: Databases
description: Uitleg over MVCC, dead tuples, autovacuum-onderhoud, bloat herkennen en het voorkomen van transaction ID wraparound in PostgreSQL.
kind: concept
platform: Linux / PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, MVCC, Autovacuum, SQL]
tags: [postgresql, autovacuum, vacuum, bloat, dead-tuples, xid-wraparound, mvcc, freeze, database-onderhoud, performance]
wp: [B1-K2-W2, P2-K1-W2, P2-K2-W1]
related: [postgresql-psql-basis, sql-explain-query-performance, sql-transacties-indexen, postgresql-back-up-pg-dump-restore]
status: general
errorcodes: []
source: PostgreSQL Documentation - Routine Vacuuming | https://www.postgresql.org/docs/current/routine-vacuuming.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit overzicht om prestatieproblemen door tabelgroei (bloat) in PostgreSQL te verklaren, de werking van `autovacuum` te controleren en kritieke storingen door Transaction ID (XID) wraparound op tijd te voorkomen.

## Werking van MVCC, bloat en XID wraparound

PostgreSQL gebruikt Multi-Version Concurrency Control (MVCC). Bij een `UPDATE` of `DELETE` overschrijft PostgreSQL een rij niet direct; in plaats daarvan markeert de engine de oude rijversie als ongeldig (*dead tuple*) en schrijft bij een update een nieuwe versie weg. Zo kunnen lopende leestransacties een consistent beeld blijven zien zonder schrijvers te blokkeren.

| Begrip | Wat het betekent | Gevolg bij verwaarlozing |
| :--- | :--- | :--- |
| Dead tuple | Oude rijversie na `UPDATE` of `DELETE` | Schijfruimte blijft bezet; scans lezen onnodige pagina's |
| Tabel- en indexbloat | Lege of dode ruimte binnen tabelbestanden | Trage queries, minder effectieve RAM-cache (`shared_buffers`) |
| `VACUUM` / `autovacuum` | Markeert dode ruimte opnieuw bruikbaar voor PostgreSQL | Zonder onderhoud groeien tabellen onbeperkt door |
| `VACUUM FULL` | Herschrijft de hele tabel naar schijf en geeft ruimte terug aan het OS | Vereist een exclusieve lock (`ACCESS EXCLUSIVE`), blokkeert verkeer |
| XID wraparound | 32-bits transactienummer (~2 miljard bruikbaar) loopt rond | PostgreSQL stopt schrijfacties om dataverlies te voorkomen |
| Freeze (`VACUUM FREEZE`) | Markeert oude rijen permanent zichtbaar zonder XID-vergelijking | Voorkomt dat rijen na wraparound "uit de toekomst" lijken |

> [!VERIFIEER] Standaardwaarden zoals `autovacuum_freeze_max_age` (vaak `200000000`) en `autovacuum_vacuum_scale_factor` (vaak `0.2`) kunnen per PostgreSQL-versie of distributiepakket licht afwijken; controleer ze altijd met `SHOW`.

## Diagnostiek en onderhoudscommando's

Controleer eerst welke tabellen veel *dead tuples* bevatten en wanneer `autovacuum` voor het laatst draaide:

```sql safe
SELECT relname AS tabel,
       n_live_tup AS levend,
       n_dead_tup AS dood,
       last_autovacuum,
       last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 10;
```

Controleer daarna de leeftijd van de oudste onbevroren transactie per database om het risico op XID wraparound te beoordelen (boven `1500000000` is directe actie nodig):

```sql safe
SELECT datname AS database,
       age(datfrozenxid) AS xid_leeftijd,
       pg_size_pretty(pg_database_size(datname)) AS grootte
FROM pg_database
ORDER BY age(datfrozenxid) DESC;
```

Voor een drukke tabel met veel updates kun je per tabel agressievere `autovacuum`-drempels instellen zodat onderhoud vaker en in kleinere stappen plaatsvindt:

```sql change admin
ALTER TABLE orders SET (
  autovacuum_vacuum_scale_factor = 0.05,
  autovacuum_analyze_scale_factor = 0.02
);
```

## Voorbeeld

Op databasehost `SRV-DB01.contoso.local` (`10.20.10.5`) klaagt het applicatieteam over trage rapportages op de tabel `audit_log`. De beheerder controleert de statistieken via `psql`:

```text output
postgres@SRV-DB01:~$ psql -d appdb -c "SELECT relname, n_live_tup, n_dead_tup, last_autovacuum FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 3;"
   relname   | n_live_tup | n_dead_tup |        last_autovacuum
-------------+------------+------------+-------------------------------
 audit_log   |    1240500 |     895210 | 2026-11-28 03:14:22.418211+01
 orders      |     412000 |       8420 | 2026-12-02 10:45:11.004912+01
 customers   |      58300 |        112 | 2026-12-01 22:10:05.882104+01
(3 rows)
```

Omdat `audit_log` bijna 900.000 *dead tuples* heeft, draait de beheerder eerst een reguliere `VACUUM (VERBOSE, ANALYZE) audit_log;` buiten piekuren en verlaagt daarna de `autovacuum_vacuum_scale_factor` voor deze tabel.

## Veelvoorkomende fouten

- `autovacuum` wereldwijd uitschakelen in `postgresql.conf` om I/O te besparen; hierdoor stapelen *dead tuples* op en dreigt uiteindelijk XID wraparound.
- `VACUUM FULL` uitvoeren op een grote productietabel tijdens kantooruren, waardoor alle `SELECT`-, `INSERT`- en `UPDATE`-queries vastlopen door de exclusieve tabel-lock.
- Langlopende `idle in transaction`-sessies laten openstaan; `VACUUM` kan *dead tuples* die nog zichtbaar zijn voor een oude transactie niet opruimen.
- Vergeten dat gewone `VACUUM` ruimte vrijmaakt voor hergebruik binnen PostgreSQL, maar de bestandsgrootte op het besturingssysteem meestal niet direct verkleint.

## Controle achteraf

Verifieer dat `autovacuum` actief is, dat `n_dead_tup` na het onderhoud sterk is gedaald en dat er geen langlopende `idle in transaction`-sessies meer openstaan:

```sql safe
SHOW autovacuum;
SELECT pid, state, now() - xact_start AS duur, query
FROM pg_stat_activity
WHERE state = 'idle in transaction'
ORDER BY duur DESC;
```
---
id: mysql-innodb-vs-myisam-opslagengines-verschil
title: MySQL InnoDB versus MyISAM opslagengines vergelijken
category: applicaties-databases
subcategory: Databases
description: Vergelijking tussen de MySQL-opslagengines InnoDB en MyISAM op het gebied van transacties, locking, crash recovery en migratie.
kind: reference
platform: Linux / Windows / MySQL
difficulty: gemiddeld
tech: [MySQL, MariaDB, InnoDB, MyISAM, SQL]
tags: [mysql, mariadb, innodb, myisam, storage-engine, opslagengine, acid, row-locking, foreign-keys, tabelconversie]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [mysql-mariadb-installatie-beheer-cli, sql-transacties-indexen, database-replicatie-ha-concept, sql-explain-query-performance]
status: general
errorcodes: []
source: MySQL Reference Manual - Alternative Storage Engines | https://dev.mysql.com/doc/refman/8.4/en/storage-engines.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze vergelijking bij het ontwerpen, beoordelen of migreren van MySQL- en MariaDB-databases om te bepalen waarom InnoDB de standaardkeuze is en wanneer je oude MyISAM-tabellen moet omzetten.

## Overzicht InnoDB versus MyISAM

In MySQL en MariaDB bepaalt de *storage engine* per tabel hoe gegevens op schijf worden opgeslagen, hoe vergrendeling (*locking*) werkt en of transacties ondersteund worden. Sinds MySQL 5.5 is `InnoDB` de standaardengine; `MyISAM` kom je vooral nog tegen in verouderde applicaties of importbestanden.

| Eigenschap | InnoDB (standaard) | MyISAM (legacy) |
| :--- | :--- | :--- |
| Transacties (ACID) | Volledig ondersteund (`COMMIT` / `ROLLBACK`) | Niet ondersteund |
| Locking-niveau | Row-level locking (alleen betrokken rijen) | Table-level locking (hele tabel geblokkeerd bij schrijven) |
| Foreign keys | Volledig afgedwongen door de database | Worden genegeerd bij aanmaken |
| Crash recovery | Automatisch via redo-log na stroomuitval | Handmatige controle/herstel nodig (`REPAIR TABLE`), risico op corruptie |
| Opslag en caching | Data en indexen in `innodb_buffer_pool` | Alleen indexen in `key_buffer`, data via OS-cache |
| Primaire sleutel | Clustered index (snelle lookups op PK) | Heap-tabel met losse indexverwijzingen |
| Aanbevolen gebruik | Alle moderne OLTP-, web- en bedrijfsapplicaties | Alleen tijdelijke/legacy read-only datasets indien vereist |

> [!VERIFIEER] In MySQL 8.0+ gebruikt ook de interne datadictionary uitsluitend InnoDB; controleer bij oudere MariaDB- of MySQL-installaties met `SHOW ENGINES;` welke engines exact actief zijn.

## Opslagengine controleren en veilig migreren

Controleer per database welke tabellen nog op `MyISAM` draaien:

```sql safe
SELECT table_schema AS database_naam,
       table_name AS tabel,
       engine,
       ROUND((data_length + index_length) / 1024 / 1024, 2) AS grootte_mb
FROM information_schema.tables
WHERE table_schema = 'webshop_db'
ORDER BY engine, table_name;
```

Maak altijd eerst een consistente back-up voordat je een tabel omzet, en converteer daarna de tabel naar `InnoDB`:

```bash safe
mysqldump -u root -p --single-transaction webshop_db > /backup/webshop_db_pre_innodb.sql
```

```sql change admin
ALTER TABLE webshop_db.facturen ENGINE=InnoDB;
```

## Voorbeeld

Op databaseserver `SRV-MYSQL01.contoso.local` (`10.20.10.12`) treden time-outs op zodra batch-updates op de tabel `voorraad` draaien. De beheerder inspecteert de gebruikte engines:

```text output
mysql> SELECT table_name, engine, table_rows FROM information_schema.tables WHERE table_schema = 'webshop_db';
+------------+--------+------------+
| table_name | engine | table_rows |
+------------+--------+------------+
| bestelling | InnoDB |     184220 |
| klanten    | InnoDB |      42190 |
| voorraad   | MyISAM |      95400 |
+------------+--------+------------+
3 rows in set (0.01 sec)
```

Doordat `voorraad` op `MyISAM` staat, vergrendelt elke schrijfactie de volledige tabel en moeten alle bezoekers wachten. Na conversie met `ALTER TABLE webshop_db.voorraad ENGINE=InnoDB;` verdwijnen de wachttijden omdat alleen de bijgewerkte rijen vergrendeld worden.

## Veelvoorkomende fouten

- Denken dat een `FOREIGN KEY`-definitie in een MyISAM-tabel echt werkt; MySQL accepteert de syntaxis maar handhaaft geen referentiële integriteit.
- `mysqldump --single-transaction` gebruiken op een database met MyISAM-tabellen in de veronderstelling dat de back-up volledig consistent is; die optie garandeert alleen consistentie voor transactionele InnoDB-tabellen.
- Een grote tabel converteren naar `InnoDB` zonder genoeg vrije schijfruimte of voldoende `innodb_buffer_pool_size` in `my.cnf`, waardoor de conversie traag verloopt of vastloopt.
- Bestaande MyISAM-tabellen zonder expliciete `PRIMARY KEY` migreren; InnoDB presteert veel beter wanneer elke tabel een compacte, oplopende `PRIMARY KEY` heeft.

## Controle achteraf

Controleer dat de tabel nu op `InnoDB` draait, geen tabelcorruptie vertoont en dat de standaardengine correct staat ingesteld:

```sql safe
SHOW TABLE STATUS FROM webshop_db WHERE Name = 'voorraad';
SHOW VARIABLES LIKE 'default_storage_engine';
```
---
id: sql-server-execution-plan-key-lookup-scan-seek
title: SQL Server Execution Plan met Index Seek, Scan en Key Lookup analyseren
category: applicaties-databases
subcategory: Databases
description: Praktische uitleg om uitvoeringplannen in Microsoft SQL Server te lezen en dure Table Scans of Key Lookups met covering indexes op te lossen.
kind: troubleshooting
platform: Windows Server / SQL Server
difficulty: gevorderd
tech: [SQL Server, T-SQL, Execution Plan, Indexen]
tags: [sql-server, execution-plan, index-seek, index-scan, table-scan, key-lookup, covering-index, include, query-tuning, t-sql]
wp: [B1-K2-W2, P2-K1-W2, P2-K2-W2]
related: [sqlcmd-sql-server-beheer, sql-explain-query-performance, sql-transacties-indexen, sql-select-basis]
status: practice
errorcodes: []
source: Microsoft Learn - Execution Plans in SQL Server | https://learn.microsoft.com/en-us/sql/relational-databases/performance/execution-plans | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze aanpak wanneer een query op Microsoft SQL Server traag wordt of veel CPU en schijf-I/O verbruikt. Met een *Execution Plan* zie je precies of SQL Server slim zoekt via een index of onnodig hele tabellen doorleest.

## Belangrijkste operators in een Execution Plan

In SQL Server Management Studio (SSMS) lees je een grafisch uitvoeringplan meestal van **rechts naar links** en van **boven naar beneden**. Dikke pijlen wijzen op veel verwerkte rijen; een geel uitroepteken geeft waarschuwingen aan zoals verouderde statistieken of impliciete typeconversies.

| Operator | Betekenis | Prestatie-impact en actie |
| :--- | :--- | :--- |
| Clustered / Nonclustered Index Seek | SQL Server springt direct via de B-tree naar de gevraagde sleutelwaarden | Gewenst bij selectieve `WHERE`-filters |
| Index Scan | Leest alle bladen van een index door | Acceptabel bij kleine tabellen of brede aggregaties, anders index nakijken |
| Table Scan | Leest de volledige tabel (heap) zonder clustered index | Vaak oorzaak van hoge I/O; voeg passende clustered of nonclustered index toe |
| Key Lookup (Clustered) | Vindt de rij via een nonclustered index maar haalt ontbrekende kolommen op uit de clustered index | Duur bij duizenden rijen; los op met een *covering index* (`INCLUDE`) |
| Sort / Hash Match | Sorteert of voegt grote datasets samen in geheugen of `tempdb` | Let op `tempdb` spills door slechte rij-inschattingen |

> [!VERIFIEER] In oudere SQL Server-versies heet de optie voor live statistieken soms anders in SSMS en vereist het opvragen van plannen het recht `SHOWPLAN` op de betreffende database.

## Statistieken en covering index toepassen

Schakel I/O- en tijdstatistieken in tijdens een test in SSMS of `sqlcmd` om het aantal gelezen 8 KB-pagina's (`logical reads`) objectief te meten:

```sql safe
SET STATISTICS IO ON;
SET STATISTICS TIME ON;

SELECT OrderID, KlantID, OrderDatum, TotaalBedrag
FROM dbo.Orders
WHERE KlantID = 4821
  AND OrderDatum >= '2026-01-01';
```

Zie je in het Actual Execution Plan (`Ctrl + M` in SSMS) een `Index Seek` op `KlantID` gevolgd door een dure `Key Lookup` om `TotaalBedrag` op te halen? Maak dan een *covering index* aan met `INCLUDE`, zodat alle gevraagde kolommen al in het indexblad staan:

```sql change admin
CREATE NONCLUSTERED INDEX IX_Orders_KlantID_OrderDatum
ON dbo.Orders (KlantID, OrderDatum)
INCLUDE (TotaalBedrag);
```

## Voorbeeld

Op `SRV-SQL01.contoso.local` (`10.20.10.20`) voert de beheerder bovenstaande query uit vóór en ná het aanmaken van de *covering index*. De uitvoer van `SET STATISTICS IO ON` laat het verschil direct zien:

```text output
-- Voor optimalisatie (Index Seek + Key Lookup op 1.420 rijen)
Table 'Orders'. Scan count 1, logical reads 4612, physical reads 0, page server reads 0.
SQL Server Execution Times:
   CPU time = 78 ms,  elapsed time = 114 ms.

-- Na aanmaken IX_Orders_KlantID_OrderDatum INCLUDE (TotaalBedrag)
Table 'Orders'. Scan count 1, logical reads 14, physical reads 0, page server reads 0.
SQL Server Execution Times:
   CPU time = 0 ms,  elapsed time = 3 ms.
```

Het aantal `logical reads` daalt van 4.612 naar 14 doordat de `Key Lookup` volledig verdwijnt uit het uitvoeringplan.

## Veelvoorkomende fouten

- Alleen naar het *Estimated Execution Plan* kijken in plaats van het *Actual Execution Plan*; grote afwijkingen tussen geschatte en werkelijke aantallen rijen vallen alleen in het werkelijke plan op.
- Een functie op een geïndexeerde kolom zetten in de `WHERE`-clausule (zoals `WHERE YEAR(OrderDatum) = 2026`), waardoor SQL Server geen `Index Seek` kan doen (niet-SARGable).
- Blind alle "Missing Index"-suggesties van SSMS overnemen zonder te checken op dubbele of overlappende indexen; te veel indexen vertragen `INSERT`-, `UPDATE`- en `DELETE`-acties.
- Een `SELECT *` gebruiken in applicatiequeries, waardoor *covering indexes* zinloos worden omdat altijd alle tabelkolommen nodig zijn.

## Controle achteraf

Draai de query opnieuw met `SET STATISTICS IO ON` en het Actual Execution Plan ingeschakeld, en controleer dat de `Key Lookup` of `Table Scan` is vervangen door één `Index Seek` met sterk verlaagde `logical reads`:

```sql safe
SELECT i.name AS index_naam,
       s.user_seeks,
       s.user_scans,
       s.user_lookups,
       s.user_updates
FROM sys.dm_db_index_usage_stats AS s
JOIN sys.indexes AS i
  ON s.object_id = i.object_id AND s.index_id = i.index_id
WHERE s.object_id = OBJECT_ID('dbo.Orders');
```
---
id: applicatie-omgevingsvariabelen-secrets-injectie
title: Omgevingsvariabelen en secrets veilig injecteren in applicaties
category: applicaties-databases
subcategory: Applicatiebeheer
description: Veilig beheren en injecteren van configuratie via environment variables, systemd-bestanden en Docker-secrets zonder wachtwoorden in broncode.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Docker, Linux, systemd, Twelve-Factor, Secrets]
tags: [omgevingsvariabelen, environment-variables, secrets, env-bestand, docker-secrets, systemd, configuratiebeheer, credentials, security, applicatiebeheer]
wp: [B1-K1-W2, B1-K3-W1, P2-K1-W1]
related: [docker-compose-applicatiestack, odbc-jdbc-connection-strings-beheer, applicatie-graceful-shutdown-sigterm-containers, iis-website-installeren-beheren]
status: practice
errorcodes: []
source: Docker Documentation - Manage sensitive data with Docker secrets | https://docs.docker.com/engine/swarm/secrets/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure om configuratiewaarden en gevoelige gegevens (zoals databasewachtwoorden en API-sleutels) strikt te scheiden van applicatiecode en per omgeving (ontwikkel, test, productie) veilig te injecteren.

## Methoden voor configuratie en secrets

Volgens het *Twelve-Factor App*-principe hoort omgevingsafhankelijke configuratie niet in Git, maar in de runtime-omgeving. Voor echt gevoelige waarden verdienen gemounte secret-bestanden de voorkeur boven platte environment variables, omdat procesomgevingen sneller lekken via crashdumps of `docker inspect`.

| Methode | Geschikt voor | Beveiligingsniveau en aandachtspunt |
| :--- | :--- | :--- |
| Omgevingsvariabelen (`ENV`) | Niet-gevoelige instellingen (`APP_ENV`, poorten, logniveau) | Eenvoudig en universeel; vermijd liever voor productie-wachtwoorden |
| Afgeschermd `EnvironmentFile` (`systemd`) | Linux-services op VM's zonder containerplatform | Bestandsrechten strak op `0600` voor service-account of `root` |
| Docker / Compose `secrets` | Wachtwoorden, TLS-sleutels en tokens in containers | Gemount als alleen-lezen bestand onder `/run/secrets/`, niet zichtbaar in `env` |
| Secret manager (Vault, Key Vault) | Grotere of hybride omgevingen met automatische rotatie | Centrale auditlogging, kortlevende credentials en beheer per rol |

> [!VERIFIEER] Standaard Docker Compose ondersteunt `secrets:` via een lokaal bestand op de host, terwijl versleutelde opslag in het cluster onderdeel is van Docker Swarm of Kubernetes Secrets met externe encryptie.

## Stap 1 - Veilig omgevingsbestand voor een systemd-service

Maak op een Linux-server een map voor configuratie aan met strikte rechten zodat andere lokale gebruikers het bestand niet kunnen lezen:

```bash change admin
sudo install -d -o root -g root -m 0750 /etc/contoso-api
sudo install -o root -g contoso-svc -m 0640 /dev/null /etc/contoso-api/app.env
```

Plaats alleen de benodigde variabelen in `/etc/contoso-api/app.env` en verwijs ernaar in de unit-file met `EnvironmentFile=/etc/contoso-api/app.env`:

```text safe
APP_ENV=production
APP_PORT=8080
DB_HOST=10.20.10.5
DB_NAME=appdb
```

## Stap 2 - Wachtwoord injecteren als Docker Compose secret

Sla het databasewachtwoord lokaal op in een bestand buiten Git met rechten `0600` en koppel dit in `compose.yaml` aan de applicatiecontainer. De applicatie leest het wachtwoord uit het bestandspad in `DB_PASSWORD_FILE`:

```yaml change
services:
  api:
    image: registry.contoso.local/portal-api:2.4.1
    environment:
      APP_ENV: production
      DB_HOST: 10.20.10.5
      DB_PASSWORD_FILE: /run/secrets/db_password
    secrets:
      - db_password

secrets:
  db_password:
    file: /etc/contoso-api/secrets/db_password.txt
```

## Voorbeeld

Op applicatieserver `SRV-APP01.contoso.local` (`10.20.10.30`) controleert de beheerder of de container de niet-gevoelige variabelen ontvangt, terwijl het wachtwoord uitsluitend als secret-bestand beschikbaar is en niet in `env` verschijnt:

```text output
beheerder@SRV-APP01:~$ docker compose exec api sh -c "env | grep -E 'APP_ENV|DB_' && ls -l /run/secrets/db_password"
APP_ENV=production
DB_HOST=10.20.10.5
DB_PASSWORD_FILE=/run/secrets/db_password
-r--r----- 1 root root 33 Dec  2 10:15 /run/secrets/db_password
```

## Veelvoorkomende fouten

- Een `.env`-bestand met productiewachtwoorden per ongeluk committen naar Git; zet `.env` altijd in `.gitignore` en lever alleen een leeg sjabloon `.env.example` mee.
- Geheimen meegeven als `ARG` of `ENV` in een `Dockerfile`; deze blijven permanent leesbaar in de image-lagen via `docker history`.
- Alle omgevingsvariabelen loggen bij het opstarten van de applicatie om te debuggen, waardoor tokens in centrale logservers terechtkomen.
- Secret-bestanden wereldwijd leesbaar laten (`0644`), waardoor elk ander proces op de host het wachtwoord kan uitlezen.

## Controle achteraf

Controleer dat geen geheimen in de procesomgeving of Git-status staan en dat de bestandsrechten op de host strikt zijn ingesteld:

```bash safe
stat -c "%a %U:%G %n" /etc/contoso-api/app.env /etc/contoso-api/secrets/db_password.txt
docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' contoso-api-1
```
---
id: applicatie-graceful-shutdown-sigterm-containers
title: Graceful shutdown met SIGTERM in containers en applicaties
category: applicaties-databases
subcategory: Applicatiebeheer
description: Hoe applicaties en containers netjes afsluiten bij SIGTERM zonder lopende HTTP-verzoeken of databasetransacties af te breken.
kind: concept
platform: Linux / Docker / Kubernetes
difficulty: gemiddeld
tech: [Docker, Kubernetes, Linux, SIGTERM, Containers]
tags: [graceful-shutdown, sigterm, sigkill, pid-1, containers, docker-stop, kubernetes, zero-downtime, drain, applicatiebeheer]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [docker-compose-applicatiestack, reverse-proxy-load-balancing-concept, applicatie-omgevingsvariabelen-secrets-injectie, http-statuscodes-rest]
status: general
errorcodes: []
source: Kubernetes Documentation - Pod Lifecycle and Termination | https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze kennis bij het inrichten van containers, deployments en reverse proxies zodat herstarts en updates zonder foutmeldingen (zoals HTTP `502 Bad Gateway`) en zonder afgebroken transacties verlopen.

## Hoe SIGTERM, PID 1 en SIGKILL samenwerken

Wanneer Docker (`docker stop`) of Kubernetes een container stopt, wordt niet direct de stekker eruit getrokken. De runtime stuurt eerst een `SIGTERM`-signaal naar het hoofdproces (`PID 1`) binnen de container en wacht een afgesproken periode (*grace period*). Pas als het proces daarna nog draait, volgt een onverbiddelijke `SIGKILL`.

| Fase | Signaal / Actie | Wat er moet gebeuren |
| :--- | :--- | :--- |
| 1. Verzoek tot stoppen | `SIGTERM` naar `PID 1` | Load balancer stopt nieuw verkeer (readiness probe wordt `NotReady`) |
| 2. Draining | Applicatie vangt `SIGTERM` af | Geen nieuwe verbindingen accepteren; lopende HTTP-requests netjes afronden |
| 3. Resources sluiten | Cleanup-routine in app | Database-connectiepools, file handles en message queues schoon sluiten |
| 4. Nette exit | Exitcode `0` | Container stopt direct zonder op de time-out te wachten |
| 5. Geforceerde stop | `SIGKILL` na grace period | Standaard na 10s (Docker) of 30s (Kubernetes); kans op halve schrijfacties |

> [!VERIFIEER] De standaard wachttijd bij `docker stop` is 10 seconden en bij Kubernetes Pods 30 seconden (`terminationGracePeriodSeconds`), maar platforminstellingen of orchestrator-policies kunnen dit aanpassen.

## Correct opstarten in Dockerfile en Compose

Een klassieke oorzaak van mislukte graceful shutdown is de *shell form* (`CMD node server.js`) in een `Dockerfile`. Daarbij wordt `/bin/sh -c` `PID 1`, en de shell geeft `SIGTERM` vaak niet door aan het onderliggende applicatieproces. Gebruik daarom altijd de **exec form** (JSON-array) of een init-proces (`init: true`):

```dockerfile change
FROM node:22-alpine
WORKDIR /app
COPY . .
USER node
# Exec form: node draait direct als PID 1 en ontvangt SIGTERM
CMD ["node", "server.js"]
```

In Docker Compose kun je de wachttijd verlengen en een lichtgewicht init-proces (`tini`) activeren zodat signalen netjes worden doorgestuurd en *zombie processes* worden opgeruimd:

```yaml change
services:
  web:
    image: registry.contoso.local/portal-web:1.8.0
    init: true
    stop_signal: SIGTERM
    stop_grace_period: 30s
```

## Voorbeeld

Op containerhost `SRV-DOCKER01.contoso.local` (`10.20.10.40`) test de beheerder een uitrolstop van `portal-web` en controleert via de containerlogs en exitcode of het proces binnen enkele seconden schoon afsluit:

```text output
beheerder@SRV-DOCKER01:~$ time docker stop portal-web
portal-web

real    0m2.314s
user    0m0.021s
sys     0m0.015s

beheerder@SRV-DOCKER01:~$ docker logs --tail 4 portal-web
2026-12-02T10:42:10Z INFO  SIGTERM ontvangen, stoppen met accepteren van nieuwe requests
2026-12-02T10:42:12Z INFO  Alle 14 lopende HTTP-verzoeken afgerond
2026-12-02T10:42:12Z INFO  PostgreSQL-connectiepool gesloten
2026-12-02T10:42:12Z INFO  Shutdown voltooid, exitcode 0
```

De stop duurt slechts 2,3 seconden in plaats van de volledige 10 of 30 seconden wachttijd; dat bewijst dat de applicatie `SIGTERM` actief heeft verwerkt.

## Veelvoorkomende fouten

- Een startscript gebruiken zonder `exec` op de laatste regel (`exec "$@"`); het bash-script blijft dan `PID 1` en slikt het `SIGTERM`-signaal in.
- De `stop_grace_period` korter instellen dan de maximale duur van een lopende request of batchjob, waardoor de container midden in een transactie wordt gedood met `SIGKILL` (exitcode `137`).
- Geen `SIGTERM`-handler implementeren in de applicatiecode, waardoor Docker telkens 10 seconden wacht tot de harde `SIGKILL` volgt.
- Verkeer pas stoppen op het moment dat de poort dichtgaat; bij Kubernetes of een reverse proxy duurt het soms enkele seconden voordat de backend uit de pool is verwijderd (korte `preStop`-wachttijd kan `502`-fouten voorkomen).

## Controle achteraf

Controleer na `docker stop` de exitcode van de container (`0` of `143` wijst op nette afhandeling; `137` wijst op een harde `SIGKILL` na time-out):

```bash safe
docker inspect --format '{{.Name}} -> ExitCode={{.State.ExitCode}} FinishedAt={{.State.FinishedAt}}' portal-web
```
