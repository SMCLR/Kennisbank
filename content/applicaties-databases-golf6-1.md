---
id: postgresql-pg-hba-scram-sha-256-verificatie
title: PostgreSQL pg_hba.conf en SCRAM-SHA-256-verificatie configureren
category: applicaties-databases
subcategory: PostgreSQL
description: Vervang verouderde MD5-wachtwoordauthenticatie in PostgreSQL door SCRAM-SHA-256 en controleer pg_hba.conf zonder actieve gebruikers buiten te sluiten.
kind: procedure
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, SQL, Linux]
tags: [postgresql, pg_hba.conf, scram-sha-256, authenticatie, md5, password_encryption, pg_authid, reload, beveiliging, psql]
wp: [P2-K1-W3, B1-K3-W2]
related: [postgresql-rollen-rechten-pg-hba, postgresql-psql-basis, postgresql-locks-pg-locks-pg-stat-activity-diagnose, postgresql-back-up-pg-dump-restore]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Deze procedure helpt je om wachtwoordauthenticatie in PostgreSQL veilig over te zetten van `md5` naar `scram-sha-256`. Door eerst de wachtwoordhashes te vernieuwen en daarna pas `pg_hba.conf` te herladen voorkom je dat applicaties of beheerders worden buitengesloten.

## Authenticatiemethoden en regelvolgorde

PostgreSQL leest `pg_hba.conf` van boven naar beneden en past de **eerste** regel toe die overeenkomt met verbindingstype, database, gebruiker en bronadres. Een te brede regel bovenaan maakt specifiekere regels eronder onbereikbaar.

| Methode | Werking | Geschikt voor | Risico of aandachtspunt |
| --- | --- | --- | --- |
| `scram-sha-256` | Challenge-response met unieke salt en SHA-256 | Netwerk- en applicatieverbindingen | Vereist recente clientdriver (`libpq` 10+) |
| `md5` | Verouderde MD5-hash van wachtwoord + gebruikersnaam | Alleen tijdelijke migratie | Kwetsbaar voor offline brute-force |
| `peer` | Koppelt Linux-gebruiker aan PostgreSQL-rol via Unix-socket | Lokaal beheer met `postgres` | Werkt niet via TCP/IP |
| `reject` | Weigert verbinding direct | Expliciet blokkeren van subnetten | Plaats boven bredere `host`-regels |

> [!VERIFIEER] Vanaf PostgreSQL 14 is `password_encryption` standaard ingesteld op `scram-sha-256`. Controleer op oudere installaties (zoals versie 12 of 13) met `SHOW password_encryption;` of deze nog op `md5` staat en of alle clientdrivers SCRAM ondersteunen.

## Stappenplan: migratie naar SCRAM-SHA-256

### 1. Huidige instelling en wachtwoordhashes controleren

Controleer eerst welke rollen nog een `md5`-hash gebruiken. Een bestaande `md5`-hash wordt niet automatisch omgezet wanneer je `password_encryption` aanpast.

```sql safe
SHOW password_encryption;

SELECT rolname,
       CASE
         WHEN rolpassword IS NULL THEN 'geen wachtwoord'
         WHEN rolpassword LIKE 'SCRAM-SHA-256$%' THEN 'scram-sha-256'
         WHEN rolpassword LIKE 'md5%' THEN 'md5'
         ELSE 'overig'
       END AS hash_type
FROM pg_authid
WHERE rolcanlogin = true
ORDER BY rolname;
```

### 2. Nieuwe standaard instellen en wachtwoorden opnieuw hashen

Pas `password_encryption` aan en laat elke loginrol met een `md5`-hash een nieuw wachtwoord zetten. Gebruik in `psql` bij voorkeur `\password` zodat het wachtwoord niet in platte tekst in de querygeschiedenis belandt.

```sql change
ALTER SYSTEM SET password_encryption = 'scram-sha-256';
SELECT pg_reload_conf();

-- Stel het wachtwoord interactief opnieuw in via psql:
\password app_backend
```

### 3. pg_hba.conf bijwerken en veilig herladen

Vervang `md5` door `scram-sha-256` en gebruik `hostssl` voor versleutelde netwerkverbindingen. Laat een bestaande `local all postgres peer`-regel staan zodat lokaal noodbeheer mogelijk blijft.

```ini change
# TYPE  DATABASE        USER            ADDRESS                 METHOD
local   all             postgres                                peer
hostssl app_prod        app_backend     10.20.30.0/24           scram-sha-256
host    all             all             0.0.0.0/0               reject
```

Herlaad de configuratie zonder bestaande verbindingen te verbreken en controleer direct op syntaxfouten in `pg_hba_file_rules`:

```bash admin
sudo systemctl reload postgresql
```

```sql safe
SELECT line_number, type, database, user_name, address, auth_method, error
FROM pg_hba_file_rules
WHERE error IS NOT NULL;
```

## Voorbeeld

```text output
 rolname     | hash_type
-------------+---------------
 app_backend | scram-sha-256
 backup_ro   | scram-sha-256
 postgres    | geen wachtwoord
(3 rows)

 line_number | type    | database   | auth_method   | error
-------------+---------+------------+---------------+-------
(0 rows)
```

## Veelvoorkomende fouten

- **`md5` in `pg_hba.conf` vervangen voordat hashes zijn vernieuwd:** Gebruikers met een oude `md5`-hash kunnen dan niet meer aanmelden totdat hun wachtwoord opnieuw is ingesteld.
- **Een specifieke regel onder een algemene `0.0.0.0/0`-regel zetten:** Door het first-match-principe wordt de onderste regel nooit bereikt.
- **`systemctl restart` uitvoeren in plaats van `reload`:** Voor wijzigingen in `pg_hba.conf` is geen herstart nodig; een herstart verbreekt alle actieve sessies.
- **Verouderde JDBC-, ODBC- of PHP-drivers vergeten:** Test met een echte applicatieverbinding of de gebruikte clientbibliotheek SCRAM-SHA-256 ondersteunt.

## Controle achteraf

1. Test een externe aanmelding met `psql "host=db01.intern dbname=app_prod user=app_backend sslmode=require"`.
2. Controleer dat de query op `pg_hba_file_rules` nul rijen met een `error`-waarde teruggeeft.
3. Verifieer in `pg_authid` dat geen enkele actieve loginrol nog het type `md5` heeft en controleer de PostgreSQL-log op mislukte aanmeldpogingen.
---
id: postgresql-locks-pg-locks-pg-stat-activity-diagnose
title: PostgreSQL locks en blokkades analyseren met pg_locks en pg_stat_activity
category: applicaties-databases
subcategory: PostgreSQL
description: Spoor geblokkeerde queries, openstaande transacties en lock-ketens in PostgreSQL op met pg_stat_activity, pg_locks en pg_blocking_pids().
kind: troubleshooting
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, SQL]
tags: [postgresql, locks, pg_locks, pg_stat_activity, pg_blocking_pids, deadlock, idle in transaction, pg_cancel_backend, pg_terminate_backend, troubleshooting]
wp: [B1-K3-W2, P2-K2-W1]
related: [postgresql-psql-basis, sql-explain-query-performance, postgresql-pg-hba-scram-sha-256-verificatie, postgresql-rollen-rechten-pg-hba]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer applicaties plotseling blijven hangen terwijl CPU en schijf nauwelijks belast zijn, is vaak een database-lock de oorzaak. Met `pg_stat_activity`, `pg_locks` en `pg_blocking_pids()` identificeer je de blokkerende sessie en grijp je gericht in zonder de server te herstarten.

## Lock-typen en blokkadeketens

Dankzij MVCC blokkeren gewone `SELECT`-queries geen `UPDATE`-queries en andersom. Blokkades ontstaan vooral wanneer twee sessies dezelfde rij willen wijzigen of wanneer een DDL-opdracht (zoals `ALTER TABLE`) een exclusieve tabel-lock aanvraagt terwijl een andere sessie nog `idle in transaction` openstaat.

| Lock-modus | Typische SQL-opdracht | Conflicteert met | Impact op productie |
| --- | --- | --- | --- |
| `AccessShareLock` | `SELECT` | Alleen `AccessExclusiveLock` | Blokkeert DDL zolang transactie open blijft |
| `RowExclusiveLock` | `INSERT`, `UPDATE`, `DELETE` | `ShareLock` en zwaardere tabel-locks | Normaal bij schrijfacties |
| `ShareUpdateExclusiveLock` | `VACUUM`, `CREATE INDEX CONCURRENTLY` | Andere DDL en eigen type | Lezen en schrijven blijven mogelijk |
| `AccessExclusiveLock` | `ALTER TABLE`, `DROP TABLE`, `TRUNCATE` | Alle andere lock-modi | Legt hele tabel stil inclusief wachtrij |

> [!VERIFIEER] De functie `pg_blocking_pids()` en de kolommen `wait_event_type` en `wait_event` zijn aanwezig vanaf PostgreSQL 9.6. Controleer bij oudere of beheerde omgevingen of jouw rol lid is van `pg_read_all_stats` om queries van andere gebruikers te mogen inzien.

## Diagnose uitvoeren

### 1. Geblokkeerde sessies en veroorzakers tonen

Begin met een overzicht van wachtende sessies en de PID van de sessie die hen tegenhoudt.

```sql safe
SELECT a.pid AS geblokkeerde_pid,
       a.usename,
       a.state,
       now() - a.query_start AS wachttijd,
       pg_blocking_pids(a.pid) AS blokkerende_pids,
       left(a.query, 80) AS wachtende_query
FROM pg_stat_activity a
WHERE cardinality(pg_blocking_pids(a.pid)) > 0
ORDER BY wachttijd DESC;
```

### 2. Details van de blokkerende sessie en object-locks opvragen

Bekijk vervolgens welke tabel of rij vergrendeld is en of de blokkerende sessie vastzit in `idle in transaction`.

```sql safe
SELECT l.pid,
       a.usename,
       a.state,
       now() - a.xact_start AS transactie_duur,
       l.relation::regclass AS objectnaam,
       l.mode,
       l.granted,
       left(a.query, 80) AS laatste_query
FROM pg_locks l
JOIN pg_stat_activity a ON a.pid = l.pid
WHERE l.relation IS NOT NULL
  AND (NOT l.granted OR l.pid IN (
        SELECT unnest(pg_blocking_pids(pid)) FROM pg_stat_activity
      ))
ORDER BY l.granted, transactie_duur DESC;
```

### 3. Beheerst ingrijpen en herhaling voorkomen

Probeer eerst alleen de lopende query te annuleren. Werkt dat niet (bijvoorbeeld bij `idle in transaction`), breek dan de specifieke sessie af. Stel daarna zo mogelijk een sessietime-out in.

```sql change
-- Stap A: annuleer alleen de huidige query (zacht)
SELECT pg_cancel_backend(4790);
```

```sql danger
-- Stap B: verbreek de volledige verbinding als de sessie idle in transaction blijft
SELECT pg_terminate_backend(4790);
```

```sql change
-- Preventief: breek vergeten transacties automatisch af na 5 minuten
ALTER DATABASE app_prod SET idle_in_transaction_session_timeout = '5min';
```

## Voorbeeld

```text output
 geblokkeerde_pid | usename     | state  | wachttijd | blokkerende_pids | wachtende_query
------------------+-------------+--------+-----------+------------------+---------------------------------------------
             4821 | deploy_user | active | 00:04:12  | {4790}           | ALTER TABLE facturen ADD COLUMN status text
             4835 | app_backend | active | 00:04:08  | {4821}           | SELECT id, bedrag FROM facturen WHERE id=19
(2 rows)
```

In dit voorbeeld wacht `4821` op `4790` (vaak een openstaande rapportage of `idle in transaction`) en blokkeert `4821` ondertussen alle nieuwe `SELECT`-queries in de wachtrij.

## Veelvoorkomende fouten

- **`kill -9` op besturingssysteemniveau uitvoeren op een PostgreSQL-proces:** Dit forceert een noodherstel (crash recovery) van de hele cluster en verbreekt alle gebruikers.
- **Alleen naar sessies met `state = 'active'` kijken:** De echte blokkeerder staat vaak op `idle in transaction`, waarbij `query` alleen de laatst uitgevoerde opdracht toont.
- **DDL uitvoeren zonder `lock_timeout`:** Een `ALTER TABLE` die minutenlang op een lock wacht, blokkeert ondertussen alle nieuwe lees- en schrijfacties achter zich in de wachtrij.

## Controle achteraf

1. Draai de eerste diagnosequery opnieuw en bevestig dat `cardinality(pg_blocking_pids(pid)) > 0` nul rijen oplevert.
2. Controleer in de PostgreSQL-log of applicatielog of er `deadlock detected`-meldingen of geannuleerde transacties zijn opgetreden.
3. Leg de oorzaak (zoals een ontbrekende `COMMIT` of migratie zonder `lock_timeout`) vast en meld deze bij het ontwikkel- of applicatieteam.
---
id: mysql-slow-query-pt-query-digest-optimalisatie
title: MySQL slow query log analyseren en optimaliseren met pt-query-digest
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Activeer de MySQL slow query log, bundel trage queries met pt-query-digest en los knelpunten op via EXPLAIN en gerichte indexen.
kind: troubleshooting
platform: MySQL / MariaDB
difficulty: gemiddeld
tech: [MySQL, MariaDB, SQL, Percona Toolkit]
tags: [mysql, mariadb, slow query log, pt-query-digest, long_query_time, explain, index, query-optimalisatie, performance, percona]
wp: [B1-K3-W2, P2-K2-W1]
related: [mysql-mariadb-installatie-beheer-cli, sql-explain-query-performance, postgresql-locks-pg-locks-pg-stat-activity-diagnose, sql-backup-restore]
status: practice
errorcodes: []
source: MySQL Documentation | https://dev.mysql.com/doc/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een trage database wordt zelden veroorzaakt door één losse uitschieter; vaak kost een middelmatige query die duizenden keren per uur draait de meeste tijd. Met de slow query log en `pt-query-digest` breng je de zwaarste query-patronen in kaart en optimaliseer je gericht.

## Instellingen van de slow query log

De slow query log schrijft elke query weg die langer duurt dan `long_query_time` seconden. Door ook `min_examined_row_limit` te gebruiken voorkom je dat kleine, onschuldige lookups de log vervuilen.

| Variabele | Aanbevolen startwaarde | Betekenis | Aandachtspunt |
| --- | --- | --- | --- |
| `slow_query_log` | `ON` | Schakelt logging van trage queries in | Controleer schrijfrechten op het logpad |
| `slow_query_log_file` | `/var/log/mysql/mysql-slow.log` | Pad van het logbestand | Neem bestand op in `logrotate` |
| `long_query_time` | `1` (of `0.5` bij analyse) | Drempel in seconden | Wijziging via `SET GLOBAL` geldt pas voor nieuwe sessies |
| `min_examined_row_limit` | `100` | Minimaal aantal gelezen rijen voor logging | Vermindert ruis bij kleine tabellen |

> [!VERIFIEER] Controleer of het pakket `percona-toolkit` (met `pt-query-digest`) beschikbaar is in de gebruikte Linux-distributie. MariaDB ondersteunt extra opties zoals `log_slow_verbosity`; controleer de exacte variabelenamen met `SHOW VARIABLES LIKE '%slow%';`.

## Stappenplan: loggen, analyseren en optimaliseren

### 1. Huidige instellingen bekijken en tijdelijk aanzetten

Je kunt de slow query log direct inschakelen zonder MySQL of MariaDB te herstarten.

```sql safe
SHOW VARIABLES LIKE 'slow_query_log%';
SHOW VARIABLES LIKE 'long_query_time';
```

```sql change
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 1;
SET GLOBAL min_examined_row_limit = 100;
```

Wil je de instelling na een herstart behouden, neem deze dan op onder `[mysqld]` in het configuratiebestand (bijvoorbeeld `/etc/mysql/mysql.conf.d/mysqld.cnf`).

```ini change
[mysqld]
slow_query_log = 1
slow_query_log_file = /var/log/mysql/mysql-slow.log
long_query_time = 1
min_examined_row_limit = 100
```

### 2. Queries bundelen met pt-query-digest

`pt-query-digest` vervangt concrete waarden (zoals klantnummers) door `?`, groepeert identieke query-patronen en sorteert ze op totale uitvoertijd.

```bash safe
sudo pt-query-digest --limit=10 /var/log/mysql/mysql-slow.log
```

### 3. Top-query analyseren met EXPLAIN en indexeren

Neem de belangrijkste query uit het rapport, bekijk het uitvoerplan met `EXPLAIN` en voeg zo nodig een samengestelde index toe op de kolommen in `WHERE` en `ORDER BY`.

```sql safe
EXPLAIN
SELECT id, klant_id, totaalbedrag
FROM bestellingen
WHERE status = 'open' AND aangemaakt_op >= '2026-11-01'
ORDER BY aangemaakt_op DESC;
```

```sql change
CREATE INDEX idx_bestellingen_status_datum
ON bestellingen (status, aangemaakt_op);
```

## Voorbeeld

```text output
# Overall: 14.2k total, 18 unique, 3.94 QPS, 1.82x concurrency
# Profile
# Rank Query ID           Response time  Calls R/Call V/M   Item
# ==== ================== ============== ===== ====== ===== ====================
#    1 0x8F41C2A9B1E7D012 4210.45  64.2%  3120 1.3495  0.18 SELECT bestellingen
#    2 0x3A90E114F002B8C1 1185.12  18.1%   940 1.2608  0.42 SELECT factuurregels
#    3 0x7C12D440A910E3B2  412.80   6.3%  8250 0.0500  0.03 UPDATE sessies
```

Query 1 neemt 64,2% van de totale gemeten responstijd in en is daarmee het beste startpunt voor optimalisatie.

## Veelvoorkomende fouten

- **`log_queries_not_using_indexes = ON` permanent inschakelen:** Op drukke servers met kleine tabellen kan het logbestand binnen enkele uren gigabytes groeien en de schijf vullen.
- **Vergeten dat `SET GLOBAL long_query_time` niet werkt op al openstaande verbindingen:** Applicaties met connection pooling gebruiken de nieuwe drempel pas nadat verbindingen vernieuwd worden.
- **Te veel overlappende indexen toevoegen:** Elke extra index vertraagt `INSERT`, `UPDATE` en `DELETE` en kost extra geheugen in de InnoDB buffer pool.
- **Logbestanden zomaar delen:** De slow query log kan queryparameters met persoonsgegevens bevatten. Beperk toegang en retentie en beoordeel de inhoud voordat je een log extern deelt.
- **Lock waits voor trage queries aanzien:** Een query die lang wacht op een lock staat ook in de log; controleer of de duur door de query zelf of door blokkering komt.
- **Geen pt-query-digest beschikbaar:** `mysqldumpslow` (meegeleverd met MySQL) groepeert vergelijkbare queries ook, zij het met minder detail.

## Controle achteraf

1. Voer `EXPLAIN` opnieuw uit op de geoptimaliseerde query en controleer dat `type` is verbeterd (bijvoorbeeld van `ALL` naar `range` of `ref`) en dat `rows` sterk is gedaald.
2. Draai na een representatieve periode opnieuw `pt-query-digest` en vergelijk de totale responstijd en `R/Call`.
3. Controleer de grootte van `/var/log/mysql/mysql-slow.log` en verifieer dat logrotatie actief is, of zet de logging weer op een hogere drempel als de analyse klaar is.
---
id: sql-server-backup-verifyonly-checksum-controle
title: SQL Server-back-ups controleren met WITH CHECKSUM en RESTORE VERIFYONLY
category: applicaties-databases
subcategory: SQL Server
description: Voorkom onbruikbare SQL Server-back-ups door CHECKSUM-validatie in te schakelen en back-upbestanden systematisch te testen met RESTORE VERIFYONLY en proefherstel.
kind: procedure
platform: Microsoft SQL Server
difficulty: gemiddeld
tech: [SQL Server, T-SQL, PowerShell]
tags: [sql server, backup, restore verifyonly, checksum, page_verify, dbcc checkdb, hersteltest, integriteit, t-sql, msdb]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-backup-restore, sqlcmd-sql-server-beheer, sql-server-filestream-blob-opslagkeuze, postgresql-back-up-pg-dump-restore]
status: practice
errorcodes: []
source: Microsoft SQL Server Documentation | https://learn.microsoft.com/en-us/sql/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een geslaagde back-uptaak betekent nog niet automatisch dat het bestand foutloos kan worden hersteld. Door `WITH CHECKSUM` te combineren met `RESTORE VERIFYONLY` en periodieke proefrestores spoor je leesfouten en pagina-corruptie vroegtijdig op.

## Wat elke controlelaag wel en niet afdekt

In SQL Server werken pagina-checksums, back-upchecksums en hersteltests als opeenvolgende verdedigingslagen. Alleen `RESTORE VERIFYONLY` uitvoeren is nuttig als snelle eerste check, maar vervangt geen echte restore met integriteitscontrole.

| Controlelaag | Wat wordt gecontroleerd | Snelheid | Beperking |
| --- | --- | --- | --- |
| `PAGE_VERIFY = CHECKSUM` | Detecteert corrupte datapagina's bij lezen van schijf | Continu (laag) | Controleert pas wanneer een pagina echt wordt gelezen |
| `BACKUP ... WITH CHECKSUM` | Controleert pagina-checksums tijdens back-up en schrijft back-upchecksum | Gelijk aan back-up | Slaat geen fysieke hersteltest over |
| `RESTORE VERIFYONLY` | Controleert leesbaarheid, bestandsstructuur en back-upchecksum | Snel | Controleert niet alle logische database-integriteit |
| Proefrestore + `DBCC CHECKDB` | Volledige herstelbaarheid en logische/fysieke consistentie | Langzamer | Vereist testinstantie en extra schijfruimte |

> [!VERIFIEER] De serveroptie `backup checksum default` via `sp_configure` is beschikbaar vanaf SQL Server 2014. Controleer in SQL Server Agent-jobs of onderhoudsplannen of `WITH CHECKSUM` expliciet wordt gebruikt of via deze serverinstelling wordt afgedwongen.

## Stappenplan: back-up met CHECKSUM en verificatie

### 1. Controleren of databases PAGE_VERIFY op CHECKSUM hebben staan

```sql safe
SELECT name,
       state_desc,
       page_verify_option_desc
FROM sys.databases
WHERE database_id > 4
ORDER BY name;
```

### 2. Volledige back-up maken met CHECKSUM en compressie

```sql change
BACKUP DATABASE [BedrijfERP]
TO DISK = N'D:\SQLBackups\BedrijfERP_full_20261206.bak'
WITH CHECKSUM,
     COMPRESSION,
     INIT,
     STATS = 10;
```

Wil je voorkomen dat een beheerder of script `WITH CHECKSUM` vergeet, schakel dan de serverbrede standaard in:

```sql admin
EXEC sp_configure 'show advanced options', 1;
RECONFIGURE;
EXEC sp_configure 'backup checksum default', 1;
RECONFIGURE;
```

### 3. Back-upbestand direct verifiëren en historie nalopen

Controleer de header en valideer het back-upbestand met `RESTORE VERIFYONLY`:

```sql safe
RESTORE HEADERONLY
FROM DISK = N'D:\SQLBackups\BedrijfERP_full_20261206.bak';

RESTORE VERIFYONLY
FROM DISK = N'D:\SQLBackups\BedrijfERP_full_20261206.bak'
WITH CHECKSUM;
```

Controleer in `msdb` of recente back-ups daadwerkelijk met checksum zijn gemaakt:

```sql safe
SELECT TOP (10)
       database_name,
       backup_finish_date,
       type,
       has_backup_checksums,
       is_damaged
FROM msdb.dbo.backupset
ORDER BY backup_finish_date DESC;
```

## Voorbeeld

```text output
10 percent processed.
...
100 percent processed.
Processed 18432 pages for database 'BedrijfERP', file 'BedrijfERP' on file 1.
BACKUP DATABASE successfully processed 18434 pages in 4.112 seconds (35.021 MB/sec).

The backup set on file 1 is valid.
```

## Veelvoorkomende fouten

- **Vertrouwen op `RESTORE VERIFYONLY` als enige hersteltest:** Een bestand kan technisch leesbaar zijn terwijl de database op een testserver toch faalt door ontbrekende rechten, verkeerde bestandspaden of logische corruptie.
- **`CONTINUE_AFTER_ERROR` gebruiken in productie-scripts:** Hierdoor wordt een beschadigde back-up toch afgerond en merk je fouten te laat op.
- **Alleen op het lokale station back-uppen en verifiëren:** Als het opslagsysteem beschadigd raakt, moet de verificatie ook plaatsvinden nadat het bestand naar de externe back-uplocatie is gekopieerd.

## Controle achteraf

1. Verifieer dat `msdb.dbo.backupset` voor alle productiedatabases `has_backup_checksums = 1` en `is_damaged = 0` laat zien.
2. Plan periodiek een echte restore op een geïsoleerde testinstantie gevolgd door `DBCC CHECKDB ([BedrijfERP_Test]) WITH NO_INFOMSGS;`.
3. Noteer de gemeten hersteltijd en vergelijk deze met de afgesproken RTO van de organisatie.
---
id: sql-server-filestream-blob-opslagkeuze
title: SQL Server FILESTREAM en BLOB-opslagkeuze voor grote bestanden
category: applicaties-databases
subcategory: SQL Server
description: Vergelijk VARBINARY(MAX), FILESTREAM en externe objectopslag in SQL Server om een onderbouwde opslagkeuze te maken voor documenten en mediabestanden.
kind: concept
platform: Microsoft SQL Server
difficulty: gevorderd
tech: [SQL Server, T-SQL, Windows Server]
tags: [sql server, filestream, blob, varbinary, filetable, ntfs, opslagkeuze, backup, performance, architectuur]
wp: [P2-K1-W3, P2-K2-W1]
related: [sql-server-backup-verifyonly-checksum-controle, sqlcmd-sql-server-beheer, sql-backup-restore, sql-explain-query-performance]
status: practice
errorcodes: []
source: Microsoft SQL Server Documentation | https://learn.microsoft.com/en-us/sql/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een applicatie facturen, foto's of PDF-bijlagen opslaat, moet je beslissen of die binaire data (BLOB's) in SQL Server-tabellen, via `FILESTREAM` op NTFS of op een aparte bestands- of objectopslag hoort. Dit referentieartikel helpt je die keuze technisch te onderbouwen.

## Vergelijking van BLOB-opslagopties

Als algemene richtlijn van Microsoft geldt dat kleine binaire objecten (kleiner dan circa 256 KB) vaak efficiënt in `VARBINARY(MAX)` passen, terwijl bestanden groter dan 1 MB beter via `FILESTREAM` of externe opslag kunnen worden bewaard zodat de SQL Server buffer pool niet volloopt met grote bestanden.

| Opslagoptie | Typische bestandsgrootte | Transactionele consistentie | Back-up en herstel | Belangrijkste nadeel |
| --- | --- | --- | --- | --- |
| `VARBINARY(MAX)` in tabel | Kleiner dan 256 KB | Volledig (ACID) | Automatisch mee in databaseback-up | Vergroot database en belast buffer pool bij grote bestanden |
| `FILESTREAM` (op NTFS) | Groter dan 1 MB | Volledig (ACID) met database | Automatisch mee in SQL-back-up | Extra Windows/NTFS-beheer; grote back-ups; niet op Linux |
| Externe opslag (SMB / S3 / Blob) | Elk formaat, vooral groot of veel media | Alleen via applicatielogica | Aparte back-up naast database | Kans op loshangende bestanden of gebroken verwijzingen |

> [!VERIFIEER] `FILESTREAM` wordt ondersteund op SQL Server voor Windows, maar **niet** op SQL Server op Linux en **niet** op Azure SQL Database. Controleer bij een migratie naar cloud of Linux tijdig of een overstap naar externe objectopslag nodig is.

## FILESTREAM-status controleren en activeren

Voor `FILESTREAM` zijn twee stappen nodig: eerst schakel je de functie op serviceniveau in via SQL Server Configuration Manager (met serviceherstart), en daarna stel je binnen SQL Server het gewenste toegangsniveau in (`0` = uit, `1` = alleen T-SQL, `2` = T-SQL en Win32 streaming).

### 1. Huidige configuratie en filegroups controleren

```sql safe
SELECT name,
       value,
       value_in_use
FROM sys.configurations
WHERE name = 'filestream access level';

SELECT name,
       type_desc,
       physical_name
FROM sys.database_files
WHERE type_desc = 'FILESTREAM';
```

### 2. Toegangsniveau instellen in SQL Server

```sql admin
EXEC sp_configure 'filestream access level', 2;
RECONFIGURE;
```

### 3. Voorbeeld van een tabel met FILESTREAM-kolom

Een tabel met een `FILESTREAM`-kolom vereist een niet-lege, unieke `UNIQUEIDENTIFIER ROWGUIDCOL`-kolom en een database met een geconfigureerde `FILESTREAM`-filegroup.

```sql change
CREATE TABLE dbo.DocumentBijlagen (
    BijlageId   UNIQUEIDENTIFIER ROWGUIDCOL NOT NULL UNIQUE DEFAULT NEWSEQUENTIALID(),
    DossierId   INT NOT NULL,
    Bestandsnaam NVARCHAR(260) NOT NULL,
    Inhoud      VARBINARY(MAX) FILESTREAM NULL
);
```

## Voorbeeld

```text output
name                      value  value_in_use
------------------------- ------ ------------
filestream access level   2      2

name                 type_desc   physical_name
-------------------- ----------- -------------------------------------
DossierFS_Container  FILESTREAM  E:\SQLData\DossierDB_FS
```

## Veelvoorkomende fouten

- **Bestanden direct in de NTFS-map van FILESTREAM aanpassen of verwijderen:** SQL Server beheert die map exclusief; handmatige wijzigingen of quarantaine door een virusscanner veroorzaken databasecorruptie.
- **Miljoenen kleine bestanden in FILESTREAM opslaan:** Voor kleine bestanden weegt de NTFS-overhead per bestand niet op tegen opslag in een gewone `VARBINARY(MAX)`-kolom.
- **Vergeten dat back-ups sterk groeien:** Omdat SQL Server de FILESTREAM-container meeneemt in back-ups, nemen back-uptijd en benodigde opslagruimte fors toe.

## Controle achteraf

1. Bevestig via `sys.configurations` dat `value_in_use` overeenkomt met het gekozen toegangsniveau (`1` of `2`).
2. Controleer dat de fysieke FILESTREAM-map op een eigen, gemonitorde NTFS-schijf staat en volgens het beveiligingsbeleid correct is uitgesloten van verstorende antivirus-locks.
3. Voer een volledige back-up en proefrestore uit om te verifiëren dat zowel de tabelrijen als de gekoppelde FILESTREAM-bestanden foutloos terugkomen.
