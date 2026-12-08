---
id: postgresql-row-level-security-rls-basis
title: PostgreSQL Row-Level Security (RLS) basis
category: applicaties-databases
subcategory: PostgreSQL
description: Configureer Row-Level Security in PostgreSQL om toegang op rijniveau direct in de database per rol of tenant af te dwingen.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, SQL, Row-Level Security]
tags: [postgresql, rls, row-level-security, autorisatie, policies, multi-tenant, beveiliging, sql, rollen, toegangscontrole, using, with-check]
wp: [P2-K1-W3, B1-K3-W2]
related: [postgresql-psql-basis, postgresql-back-up-pg-dump-restore, postgresql-point-in-time-recovery-wal-verificatie, sql-server-transparent-data-encryption-tde-concept]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Row-Level Security (RLS) beperk je in PostgreSQL welke rijen een gebruiker of applicatierol mag lezen, toevoegen, wijzigen of verwijderen. In plaats van alleen te vertrouwen op `WHERE`-clausules in applicatiecode dwingt de database de scheiding zelf af, wat vooral waardevol is bij multi-tenant omgevingen en gevoelige persoonsgegevens.

## Werking en kernbegrippen

Zodra je RLS op een tabel inschakelt, geldt voor gewone rollen standaard een *default-deny* beleid: zonder actieve policy ziet een gebruiker nul rijen en mag hij niets schrijven. Rollen met de eigenschap `SUPERUSER` of `BYPASSRLS` omzeilen RLS altijd. Ook de eigenaar van een tabel omzeilt RLS, tenzij je expliciet `FORCE ROW LEVEL SECURITY` instelt.

| Onderdeel | Functie | Toepassing |
|---|---|---|
| `ENABLE ROW LEVEL SECURITY` | Activeert RLS op de tabel | Nodig voordat policies effect hebben |
| `FORCE ROW LEVEL SECURITY` | Past RLS ook toe op de tabeleigenaar | Voorkomt dat de owner ongemerkt alle rijen ziet |
| `USING (expressie)` | Filtert bestaande rijen | Gebruikt bij `SELECT`, `UPDATE` en `DELETE` |
| `WITH CHECK (expressie)` | Valideert nieuwe of gewijzigde rijen | Gebruikt bij `INSERT` en `UPDATE` |
| `PERMISSIVE` / `RESTRICTIVE` | Combineert meerdere policies | `PERMISSIVE` gebruikt `OR`, `RESTRICTIVE` gebruikt `AND` |

## RLS en een policy configureren

Schakel RLS in op een tabel met klanttickets en maak een policy aan die alleen rijen toont waarvan `tenant_id` overeenkomt met een sessievariabele of de huidige databasegebruiker.

```sql change admin
-- 1. Voorbeeldtabel en applicatierol aanmaken
CREATE ROLE app_user LOGIN PASSWORD 'SterkWachtwoord!';

CREATE TABLE support_tickets (
    ticket_id   SERIAL PRIMARY KEY,
    tenant_id   TEXT NOT NULL,
    onderwerp   TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'open'
);

GRANT SELECT, INSERT, UPDATE, DELETE ON support_tickets TO app_user;
GRANT USAGE, SELECT ON SEQUENCE support_tickets_ticket_id_seq TO app_user;

-- 2. RLS inschakelen en policy aanmaken op basis van sessievariabele
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolatie ON support_tickets
    AS PERMISSIVE
    FOR ALL
    TO app_user
    USING (tenant_id = current_setting('app.current_tenant', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant', true));
```

Test de policy door een sessie te openen als `app_user` (of via `SET ROLE`) en de sessievariabele in te stellen voordat je een query uitvoert.

```sql safe
SET ROLE app_user;
SET app.current_tenant = 'klant_a';

SELECT ticket_id, tenant_id, onderwerp FROM support_tickets;
```

## Voorbeeld

Wanneer `support_tickets` rijen bevat voor `klant_a` en `klant_b`, ziet `app_user` alleen de eigen tenant en wordt een invoer voor een andere tenant geweigerd:

```text output
ticket_id | tenant_id | onderwerp
----------+-----------+-----------------------------
        1 | klant_a   | VPN verbinding valt weg
        3 | klant_a   | Printer op 2e verdieping
(2 rows)

INSERT INTO support_tickets (tenant_id, onderwerp)
VALUES ('klant_b', 'Ongeautoriseerde test');
ERROR:  new row violates row-level security policy for table "support_tickets"
```

## Veelvoorkomende fouten

- **Testen als `postgres` of tabeleigenaar:** Superusers omzeilen RLS altijd en de eigenaar omzeilt RLS zolang `FORCE ROW LEVEL SECURITY` niet aan staat, waardoor het lijkt alsof de policy niet werkt.
- **RLS aanzetten zonder policy:** Gewone applicatierollen krijgen direct lege resultaten en foutmeldingen bij schrijfacties door het default-deny gedrag.
- **`WITH CHECK` vergeten bij `UPDATE` of `INSERT`:** Zonder `WITH CHECK` kan een gebruiker soms wel lezen binnen zijn eigen tenant, maar rijen wegschrijven onder een andere `tenant_id`.
- **Sessievariabelen en connection pooling:** Bij een pooler zoals PgBouncer in transaction mode moet je `SET LOCAL app.current_tenant = '...'` per transactie zetten, anders lekt de context naar een volgende gebruiker.

## Controle achteraf

Controleer in de systeemcatalogus of RLS daadwerkelijk actief is en welke policies op de tabel gelden:

```sql safe
SELECT relname, relrowsecurity, relforcerowsecurity
FROM pg_class
WHERE relname = 'support_tickets';

SELECT tablename, policyname, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'support_tickets';
```

Voer daarnaast altijd een functietest uit met de echte applicatierol (niet als superuser) voor zowel een toegestane als een verboden `SELECT` en `INSERT`.
---
id: postgresql-point-in-time-recovery-wal-verificatie
title: PostgreSQL Point-in-Time Recovery (PITR) en WAL-verificatie
category: applicaties-databases
subcategory: PostgreSQL
description: Herstel een PostgreSQL-cluster naar een exact tijdstip met een basisback-up en gearchiveerde WAL-segmenten en verifieer het resultaat.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, WAL, pg_basebackup, Linux]
tags: [postgresql, pitr, point-in-time-recovery, wal, archive-mode, pg-basebackup, restore, disaster-recovery, recovery-target-time, verificatie, back-up]
wp: [P2-K1-W3, P2-K2-W1]
related: [postgresql-back-up-pg-dump-restore, postgresql-psql-basis, postgresql-row-level-security-rls-basis, sql-backup-restore]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Point-in-Time Recovery (PITR) draai je een PostgreSQL-cluster terug naar een specifiek tijdstip, bijvoorbeeld enkele seconden vóór een onbedoelde `DROP TABLE` of foutieve `UPDATE`. In tegenstelling tot een logische `pg_dump` herstel je hierbij op bestandsniveau een basisback-up aangevuld met alle transacties uit gearchiveerde Write-Ahead Log (WAL)-segmenten.

## Onderdelen van een PITR-keten

Voor een betrouwbare PITR heb je twee doorlopende onderdelen nodig: een fysieke basisback-up (`pg_basebackup`) en een ononderbroken reeks gearchiveerde WAL-bestanden.

| Parameter of bestand | Locatie | Betekenis |
|---|---|---|
| `wal_level = replica` | `postgresql.conf` | Schrijft voldoende WAL-informatie voor archivering en herstel |
| `archive_mode = on` | `postgresql.conf` | Activeert het archiveren van volgeschreven WAL-segmenten |
| `archive_command` | `postgresql.conf` | Kopieert elk voltooid WAL-segment veilig naar het archief |
| `restore_command` | `postgresql.conf` | Haalt tijdens herstel benodigde WAL-segmenten op uit het archief |
| `recovery_target_time` | `postgresql.conf` | Bepaalt tot welk exact tijdstip WAL wordt afgespeeld |
| `recovery.signal` | Datadirectory (`PGDATA`) | Leeg vlagbestand dat PostgreSQL in PITR-herstelmodus start |

## WAL-archivering instellen en herstel uitvoeren

Configureer eerst WAL-archivering op de bronserver (een herstart is vereist bij het wijzigen van `archive_mode`) en maak een consistente basisback-up.

```ini change admin
# /etc/postgresql/16/main/postgresql.conf (bronserver)
wal_level = replica
archive_mode = on
archive_command = 'test ! -f /var/backups/pg_wal/%f && cp %p /var/backups/pg_wal/%f'
```

Maak na herstart een basisback-up met `pg_basebackup` en bereid op een geïsoleerde herstelserver het tijdstipherstel voor.

```bash admin
# 1. Basisback-up maken als postgres-gebruiker
sudo -u postgres pg_basebackup -D /var/backups/pg_base/20261206 -Ft -z -X fetch -P

# 2. Op de herstelserver: service stoppen en oude datadirectory leegmaken
sudo systemctl stop postgresql
sudo rm -rf /var/lib/postgresql/16/main/*

# 3. Basisback-up uitpakken met juiste eigenaar en rechten (0700)
sudo -u postgres tar -xzf /var/backups/pg_base/20261206/base.tar.gz -C /var/lib/postgresql/16/main
sudo chmod 0700 /var/lib/postgresql/16/main

# 4. Herstelsignaal aanmaken
sudo -u postgres touch /var/lib/postgresql/16/main/recovery.signal
```

Voeg vóór het starten de herstelparameters toe aan `postgresql.auto.conf` of `postgresql.conf` op de herstelserver en start de service.

```ini change admin
# Herstelparameters op de herstelserver
restore_command = 'cp /var/backups/pg_wal/%f %p'
recovery_target_time = '2026-12-06 14:25:00+01'
recovery_target_action = 'promote'
```

## Voorbeeld

In het PostgreSQL-logbestand zie je tijdens het opstarten dat de WAL-segmenten worden teruggelezen en het cluster stopt op het gekozen tijdstip:

```text output
2026-12-06 15:02:11 CET [4120] LOG:  starting point-in-time recovery to 2026-12-06 14:25:00+01
2026-12-06 15:02:12 CET [4120] LOG:  restored log file "000000010000000000000018" from archive
2026-12-06 15:02:13 CET [4120] LOG:  consistent recovery state reached at 0/18000100
2026-12-06 15:02:14 CET [4120] LOG:  recovery stopping before commit of transaction 9421, time 2026-12-06 14:25:18+01
2026-12-06 15:02:14 CET [4120] LOG:  selected new timeline ID: 2
2026-12-06 15:02:14 CET [4120] LOG:  database system is ready to accept connections
```

## Veelvoorkomende fouten

- **Tijdzone niet vermelden in `recovery_target_time`:** Zonder expliciete offset zoals `+01` of `UTC` kan een tijdzoneverschil tussen server en beheerder ertoe leiden dat de foute transactie toch wordt meegenomen.
- **Falend `archive_command` niet monitoren:** Als de archiefschijf vol raakt, blijven WAL-segmenten zich ophopen in `pg_wal` totdat de productiedatabase crasht.
- **Herstellen over productie heen:** Overschrijf nooit direct de draaiende productiedirectory; herstel altijd eerst op een test- of schaduwinstantie om de data te verifiëren.
- **Vergeten dat `recovery_target_action = 'pause'` standaard is:** Zonder `promote` of handmatig `SELECT pg_wal_replay_resume();` blijft het cluster in alleen-lezen modus hangen.

## Controle achteraf

Controleer na het starten of het herstel is afgerond, of er geen archiveringsfouten op de bronserver zijn en of de gewenste gegevens aanwezig zijn:

```sql safe
-- Moet 'f' (false) teruggeven na promotie naar read-write
SELECT pg_is_in_recovery();

-- Op de bronserver: controleer of failed_count op 0 blijft
SELECT archived_count, last_archived_wal, failed_count, last_failed_time
FROM pg_stat_archiver;
```

Voer tot slot een inhoudelijke steekproef uit op de getroffen tabellen en controleer het PostgreSQL-log op meldingen over een nieuwe timeline.
---
id: mysql-mariadb-binlog-retentie-schijfruimte
title: MySQL en MariaDB binary logs beheren voor retentie en schijfruimte
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Beheer binary log-retentie in MySQL en MariaDB om schijfruimte te beschermen zonder replicatie of herstel te breken.
kind: procedure
platform: MySQL / MariaDB
difficulty: gemiddeld
tech: [MySQL, MariaDB, Binary Log, Linux]
tags: [mysql, mariadb, binlog, binary-log, schijfruimte, retentie, purge-binary-logs, expire-logs-days, binlog-expire-logs-seconds, disk-full, onderhoud]
wp: [P2-K1-W3, P2-K2-W1]
related: [mysql-mariadb-installatie-beheer-cli, postgresql-point-in-time-recovery-wal-verificatie, sql-backup-restore, sql-server-maintenance-plans-vs-ola-hallengren]
status: practice
errorcodes: []
source: MariaDB Knowledge Base | https://mariadb.com/kb/en/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Binary logs registreren alle gegevenswijzigingen in MySQL en MariaDB en zijn onmisbaar voor replicatie en Point-in-Time Recovery. Zonder retentiebeleid blijven deze bestanden echter onbeperkt doorgroeien tot de datapartitie volloopt en de database vastloopt. Met deze procedure controleer je het verbruik, stel je automatische retentie in en ruim je oude logs veilig op.

## Retentieparameters in MySQL en MariaDB

De exacte variabelenaam hangt af van de engine en versie. Kies een retentieduur die minimaal iets langer is dan de interval tussen volledige back-ups en eventuele replicatievertraging.

| Parameter | Engine / versie | Werking |
|---|---|---|
| `binlog_expire_logs_seconds` | MySQL 8.0+ en MariaDB 10.6+ | Automatische opschoning na opgegeven aantal seconden (bijv. `604800` = 7 dagen) |
| `expire_logs_days` | Oudere MariaDB / MySQL 5.7 | Automatische opschoning in dagen; in nieuwere versies vervangen door seconden |
| `max_binlog_size` | MySQL en MariaDB | Maximale grootte per afzonderlijk logbestand vóór rotatie (standaard vaak `100M` of `1G`) |
| `binlog_space_limit` | MariaDB | Optionele bovengrens in bytes voor alle binary logs samen |

## Huidig verbruik controleren en veilig opschonen

Inspecteer eerst hoeveel binary logs aanwezig zijn en welke retentie-instellingen momenteel actief zijn.

```sql safe
SHOW BINARY LOGS;
SHOW VARIABLES LIKE 'binlog_expire_logs_seconds';
SHOW VARIABLES LIKE 'expire_logs_days';
SHOW VARIABLES LIKE 'max_binlog_size';
```

Ruim indien nodig direct oude logs op via SQL. Gebruik hiervoor altijd `PURGE BINARY LOGS` en verwijder nooit handmatig bestanden op het bestandssysteem.

```sql change admin
-- Verwijder alle binary logs ouder dan 7 dagen
PURGE BINARY LOGS BEFORE NOW() - INTERVAL 7 DAY;

-- Of verwijder alles tot (maar niet inclusief) een specifiek logbestand
PURGE BINARY LOGS TO 'mariadb-bin.000142';
```

Leg het retentiebeleid blijvend vast in het configuratiebestand zodat de instelling een herstart overleeft.

```ini change admin
# /etc/mysql/mariadb.conf.d/50-server.cnf (of /etc/mysql/mysql.conf.d/mysqld.cnf)
[mysqld]
log_bin                    = /var/log/mysql/mariadb-bin
max_binlog_size            = 100M
binlog_expire_logs_seconds = 604800
```

Pas de waarde direct live toe als een herstart op dat moment niet gewenst is:

```sql change admin
SET GLOBAL binlog_expire_logs_seconds = 604800;
```

## Voorbeeld

Na het uitvoeren van `PURGE BINARY LOGS BEFORE NOW() - INTERVAL 7 DAY;` blijven alleen recente logbestanden over en komt direct schijfruimte vrij:

```text output
+--------------------+-----------+
| Log_name           | File_size |
+--------------------+-----------+
| mariadb-bin.000142 | 104857920 |
| mariadb-bin.000143 |  41928412 |
+--------------------+-----------+
2 rows in set (0.001 sec)

Filesystem      Size  Used Avail Use% Mounted on
/dev/sda2       100G   34G   61G  36% /var/lib/mysql
```

## Veelvoorkomende fouten

- **Binary logs handmatig verwijderen met `rm`:** Het `.index`-bestand blijft verwijzen naar verdwenen logs, waardoor MariaDB of MySQL bij de volgende herstart of rotatie foutmeldingen geeft.
- **Logs opschonen die een replica nog nodig heeft:** Controleer bij replicatie altijd op elke replica welk logbestand (`Master_Log_File` / `Source_Log_File`) nog in verwerking is voordat je handmatig purget.
- **Retentie op `0` laten staan:** De waarde `0` schakelt automatische opschoning uit, wat op drukke servers onvermijdelijk leidt tot een volle schijf.
- **Alleen `SET GLOBAL` uitvoeren zonder `my.cnf` bij te werken:** Na de eerstvolgende herstart valt de server terug op de oude standaardwaarde.

## Controle achteraf

Verifieer via zowel SQL als de Linux-shell of de nieuwe retentie actief is en de beschikbare schijfruimte gezond is:

```sql safe
SHOW BINARY LOGS;
SHOW GLOBAL VARIABLES WHERE Variable_name IN ('binlog_expire_logs_seconds', 'max_binlog_size');
```

```bash safe
df -h /var/lib/mysql /var/log/mysql
```

Controleer in een replicatie-opstelling ook met `SHOW REPLICA STATUS\G` (of `SHOW SLAVE STATUS\G` in MariaDB) of `Seconds_Behind_Master` / `Seconds_Behind_Source` op `0` blijft en er geen IO-fouten zijn.
---
id: sql-server-transparent-data-encryption-tde-concept
title: SQL Server Transparent Data Encryption (TDE) uitgelegd
category: applicaties-databases
subcategory: SQL Server
description: Begrijp de werking, sleutelhiërarchie en back-uprisico's van Transparent Data Encryption in Microsoft SQL Server.
kind: concept
platform: Microsoft SQL Server
difficulty: gevorderd
tech: [SQL Server, TDE, Encryptie, Beveiliging]
tags: [sql-server, tde, transparent-data-encryption, encryptie, data-at-rest, certificaat, dmk, dek, master-key, back-up, beveiliging, compliance]
wp: [B1-K3-W2, P2-K1-W3]
related: [sqlcmd-sql-server-beheer, sql-backup-restore, sql-server-maintenance-plans-vs-ola-hallengren, postgresql-row-level-security-rls-basis]
status: practice
errorcodes: []
source: Microsoft SQL Server Documentation | https://learn.microsoft.com/en-us/sql/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Transparent Data Encryption (TDE) versleutelt de fysieke databasebestanden (`.mdf`, `.ndf`, `.ldf`) en back-ups van Microsoft SQL Server op schijf (*data at rest*). Dit artikel legt uit wat TDE beschermt, hoe de sleutelhiërarchie werkt en welke cruciale verantwoordelijkheden bij het beheer van TDE-certificaten horen.

## Wat TDE wel en niet beschermt

TDE versleutelt en ontsleutelt datapagina's automatisch op het moment dat SQL Server ze naar schijf schrijft of in het geheugen leest. Applicaties en query's hoeven daarom niet aangepast te worden. Als iemand een gestolen schijf, snapshot of `.bak`-bestand probeert te koppelen op een andere server zonder het juiste certificaat, is de inhoud onleesbaar.

TDE biedt **geen** bescherming voor:

- **Netwerkverkeer (*data in transit*):** Gebruik hiervoor TLS-encryptie op de verbinding.
- **Geautoriseerde databasegebruikers of DBA's:** Wie `SELECT`-rechten heeft, ziet gewoon leesbare gegevens; voor kolombeveiliging tegen beheerders is *Always Encrypted* nodig.
- **Bestanden buiten de database-engine:** Exportbestanden zoals CSV- of Excel-rapporten worden niet door TDE versleuteld.

## Sleutelhiërarchie van TDE

SQL Server gebruikt een gelaagde sleutelketen zodat de eigenlijke databasesleutel snel kan werken terwijl de hoofdsleutels beveiligd blijven.

| Laag | Object | Locatie | Rol in de keten |
|---|---|---|---|
| 1 | Service Master Key (SMK) | SQL Server-instantie (Windows DPAPI) | Versleutelt automatisch de DMK |
| 2 | Database Master Key (DMK) | `master`-database | Beveiligt het TDE-certificaat met een wachtwoord |
| 3 | TDE-certificaat | `master`-database | Versleutelt de DEK van één of meerdere databases |
| 4 | Database Encryption Key (DEK) | Gebruikersdatabase | Symmetrische sleutel (meestal AES-256) voor paginaversleuteling |

Zodra minimaal één gebruikersdatabase op de instantie TDE gebruikt, versleutelt SQL Server automatisch ook `tempdb`. Houd rekening met een beperkte extra CPU-belasting en controleer vooraf of de gebruikte SQL Server-editie TDE ondersteunt (beschikbaar vanaf Standard in nieuwere versies en Enterprise).

## Hoofdlijnen van TDE-inrichting in T-SQL

Het onderstaande overzicht toont de verplichte volgorde, met als belangrijkste stap het direct maken van een certificaatback-up met private key:

```sql change admin
USE master;
GO
CREATE MASTER KEY ENCRYPTION BY PASSWORD = 'SterkMasterKeyWachtwoord!2026';
CREATE CERTIFICATE TDE_Cert_Prod WITH SUBJECT = 'TDE Certificaat Productie';

-- Essentieel: direct certificaat en private key back-uppen naar beveiligde opslag
BACKUP CERTIFICATE TDE_Cert_Prod
TO FILE = 'D:\KeyVaultBackup\TDE_Cert_Prod.cer'
WITH PRIVATE KEY (
    FILE = 'D:\KeyVaultBackup\TDE_Cert_Prod.pvk',
    ENCRYPTION BY PASSWORD = 'ApartSterkPrivateKeyWachtwoord!2026'
);
GO

USE KlantDB;
GO
CREATE DATABASE ENCRYPTION KEY
WITH ALGORITHM = AES_256
ENCRYPTION BY SERVER CERTIFICATE TDE_Cert_Prod;

ALTER DATABASE KlantDB SET ENCRYPTION ON;
GO
```

## Voorbeeld

Tijdens en na het inschakelen toont `sys.dm_database_encryption_keys` de voortgang; status `3` betekent volledig versleuteld:

```text output
database_name | encryption_state | key_algorithm | key_length | percent_complete
--------------+------------------+---------------+------------+-----------------
tempdb        | 3                | AES           | 256        | 0
KlantDB       | 3                | AES           | 256        | 0
```

## Veelvoorkomende fouten

- **Certificaat en private key niet back-uppen:** Verlies je het certificaat (`.cer`), de private key (`.pvk`) of het bijbehorende wachtwoord, dan kun je versleutelde back-ups nooit meer herstellen op een andere server.
- **Certificaatback-up bij de databaseback-ups opslaan:** Bewaar sleutels en wachtwoorden altijd gescheiden van de `.bak`-bestanden, bijvoorbeeld in een wachtwoordkluis en aparte beveiligde opslag.
- **Verwachten dat TDE back-upcompressie automatisch uitschakelt:** Gebruik waar ondersteund `MAXTRANSFERSIZE` boven `65536` om back-upcompressie effectief te houden bij TDE-databases.
- **Certificaat verwijderen na het uitschakelen van TDE:** Zolang er nog oude versleutelde back-ups in je retentie zitten, moet het bijbehorende certificaat bewaard blijven.

## Controle achteraf

Verifieer welke databases versleuteld zijn en controleer of het certificaat veilig extern is opgeslagen en getest via een proefherstel op een aparte testinstantie:

```sql safe
SELECT
    d.name AS database_name,
    d.is_encrypted,
    k.encryption_state,
    k.key_algorithm,
    k.key_length,
    k.percent_complete
FROM sys.databases AS d
LEFT JOIN sys.dm_database_encryption_keys AS k
    ON d.database_id = k.database_id
ORDER BY d.name;
```
---
id: sql-server-maintenance-plans-vs-ola-hallengren
title: SQL Server Maintenance Plans vergelijken met Ola Hallengren
category: applicaties-databases
subcategory: SQL Server
description: Vergelijk ingebouwde SQL Server Maintenance Plans met de Ola Hallengren Maintenance Solution voor back-ups, integriteitscontrole en indexonderhoud.
kind: reference
platform: Microsoft SQL Server
difficulty: gemiddeld
tech: [SQL Server, SQL Server Agent, T-SQL, Onderhoud]
tags: [sql-server, maintenance-plans, ola-hallengren, indexoptimize, databasebackup, databaseintegritycheck, sql-agent, onderhoud, dbcc-checkdb, fragmentatie]
wp: [P2-K1-W3, P2-K2-W1]
related: [sqlcmd-sql-server-beheer, sql-backup-restore, sql-server-transparent-data-encryption-tde-concept, mysql-mariadb-binlog-retentie-schijfruimte]
status: practice
errorcodes: []
source: Microsoft SQL Server Documentation | https://learn.microsoft.com/en-us/sql/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Periodiek databaseonderhoud in SQL Server bestaat uit drie pijlers: betrouwbare back-ups, integriteitscontroles (`DBCC CHECKDB`) en het onderhouden van indexen en statistieken. Deze referentie vergelijkt de standaard SSMS Maintenance Plans met de veelgebruikte open-source Ola Hallengren Maintenance Solution zodat je een passende keuze maakt voor jouw omgeving.

## Vergelijking op hoofdpunten

Beide oplossingen worden meestal ingepland via SQL Server Agent-jobs, maar verschillen sterk in controle, schaalbaarheid en slimme foutafhandeling.

| Criterium | SSMS Maintenance Plans | Ola Hallengren Maintenance Solution |
|---|---|---|
| Inrichting en leercurve | Grafische wizard in SSMS, snel op te zetten | T-SQL stored procedures (`DatabaseBackup`, `DatabaseIntegrityCheck`, `IndexOptimize`) |
| Indexonderhoud | Herbouwt vaak alle indexen blind, weinig drempelkeuze | Past `REORGANIZE` of `REBUILD` alleen toe boven ingestelde fragmentatie- en paginadrempels |
| Logging en audit | Beperkte tekstlogs en standaard Agent-jobgeschiedenis | Gestructureerde tabel `dbo.CommandLog` met exacte SQL-opdracht, duur en foutnummer |
| Back-upflexibiliteit | Basisopties; minder handig bij veel databases of AG's | Ondersteunt checksum, compressie, verify, Availability Groups en dynamische mappen |
| Schaalbaarheid | Geschikt voor kleine omgevingen met ruime onderhoudsvensters | Standaardkeuze in grotere productieomgevingen met strikte onderhoudsvensters |
| Licentie en ondersteuning | Ingebouwd in SQL Server (Standard/Enterprise) | Gratis open-source (MIT), wereldwijd gebruikt door DBA's |

## Keuzerichtlijn voor beheerders

- **Kies Maintenance Plans** als het gaat om een kleine test- of afdelingsserver met enkele kleine databases, een ruim nachtelijk venster en beheerders die vooral grafisch in SSMS werken.
- **Kies Ola Hallengren** zodra databases groter worden, transactieloggroei of I/O-pieken een probleem vormen, of je eenduidige logging en slimme indexdrempels over meerdere servers wilt standaardiseren.

## Voorbeeld van slim indexonderhoud met Ola Hallengren

Met `dbo.IndexOptimize` voorkom je onnodige rebuilds door kleine tabellen over te slaan en op basis van fragmentatie te kiezen tussen `REORGANIZE` (5% tot 30%) en `REBUILD` (boven 30%):

```sql change admin
EXECUTE dbo.IndexOptimize
    @Databases = 'USER_DATABASES',
    @FragmentationLow = NULL,
    @FragmentationMedium = 'INDEX_REORGANIZE,INDEX_REBUILD_ONLINE,INDEX_REBUILD_OFFLINE',
    @FragmentationHigh = 'INDEX_REBUILD_ONLINE,INDEX_REBUILD_OFFLINE',
    @FragmentationLevel1 = 5,
    @FragmentationLevel2 = 30,
    @MinNumberOfPages = 1000,
    @UpdateStatistics = 'ALL',
    @OnlyModifiedStatistics = 'Y',
    @LogToTable = 'Y';
```

Raadpleeg achteraf de tabel `dbo.CommandLog` om te zien welke acties zijn uitgevoerd en hoe lang elke stap duurde:

```sql safe
SELECT TOP (10)
    DatabaseName,
    CommandType,
    StartTime,
    EndTime,
    ErrorNumber
FROM dbo.CommandLog
ORDER BY StartTime DESC;
```

## Voorbeeld

Een gezonde uitvoering in `dbo.CommandLog` laat zien dat alleen relevante objecten zijn aangepakt zonder fouten (`ErrorNumber = 0`):

```text output
DatabaseName | CommandType     | StartTime           | EndTime             | ErrorNumber
-------------+-----------------+---------------------+---------------------+------------
KlantDB      | UPDATE_STATISTICS | 2026-12-06 02:14:03 | 2026-12-06 02:14:05 | 0
KlantDB      | ALTER_INDEX     | 2026-12-06 02:12:40 | 2026-12-06 02:14:02 | 0
KlantDB      | DBCC_CHECKDB    | 2026-12-06 02:05:00 | 2026-12-06 02:12:38 | 0
KlantDB      | BACKUP_DATABASE | 2026-12-06 02:00:01 | 2026-12-06 02:04:55 | 0
```

## Veelvoorkomende fouten

- **`Shrink Database` opnemen in het onderhoudsplan:** Krimpen veroorzaakt zware indexfragmentatie en kost veel I/O; direct daarna moet het bestand vaak weer groeien.
- **Blind elke nacht alle indexen herbouwen:** Dit vult de transactielog onnodig snel (vooral bij `FULL` recovery model) en kan het onderhoudsvenster overschrijden.
- **Geen opschoning op `CommandLog` en `msdb`:** Zonder periodieke cleanup-job groeien logtabellen in `master` of `DBA`-databases gestaag door.
- **SQL Server Express verwarren met Standard:** SQL Server Express bevat geen SQL Server Agent; daar moet je onderhoud inplannen via Windows Task Scheduler met `sqlcmd`.

## Controle achteraf

Controleer na elke geplande onderhoudsronde op fouten in zowel SQL Server Agent als `dbo.CommandLog`:

```sql safe
-- Fouten in Ola Hallengren CommandLog van de laatste 24 uur
SELECT DatabaseName, CommandType, StartTime, ErrorNumber, ErrorMessage
FROM dbo.CommandLog
WHERE ErrorNumber <> 0
  AND StartTime >= DATEADD(HOUR, -24, GETDATE());

-- Laatste uitvoeringstatus van SQL Server Agent-jobs
SELECT j.name AS job_name, h.run_date, h.run_time, h.run_status
FROM msdb.dbo.sysjobs AS j
JOIN msdb.dbo.sysjobhistory AS h
    ON j.job_id = h.job_id
WHERE h.step_id = 0
ORDER BY h.run_date DESC, h.run_time DESC;
```
