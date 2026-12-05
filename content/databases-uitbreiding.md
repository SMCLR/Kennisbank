---
id: postgresql-psql-basis
title: PostgreSQL basisbeheer met psql
category: applicaties-databases
subcategory: PostgreSQL
description: Verbinden met een PostgreSQL-server via psql, navigeren met meta-commando's, SQL-scripts uitvoeren en basiscontroles doen op databases, tabellen en rollen.
kind: command
platform: Linux, Windows (PostgreSQL 14-17)
difficulty: beginner
tech: [PostgreSQL, psql, SQL]
tags: [postgresql, postgres, psql, cli, meta-commandos, backslash, database, verbinden, connect, tabellen bekijken, rollen bekijken, sql script uitvoeren, pgpass, poort 5432, databasebeheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [postgresql-rollen-rechten-pg-hba, postgresql-back-up-pg-dump-restore, sql-select-basis, sql-create-alter-drop, linux-systemctl-journalctl]
status: official
errorcodes: []
source: PostgreSQL Documentation - psql | https://www.postgresql.org/docs/current/app-psql.html | official | niet live gecontroleerd (2026-12)
---
## Doel

`psql` is de standaard opdrachtregelclient van PostgreSQL. Je gebruikt `psql` om verbinding te maken met een lokale of externe PostgreSQL-server, databases en tabellen te inspecteren, losse SQL-queries uit te voeren en SQL-bestanden in te lezen. Op Linux-servers zonder grafische omgeving is `psql` het belangrijkste beheermiddel.

## Wanneer gebruik je dit?

- Je wilt snel controleren of een PostgreSQL-server bereikbaar is en welke databases er bestaan.
- Je beheert een database op een Linux-server via SSH zonder pgAdmin.
- Je wilt een SQL-script of onderhoudsquery geautomatiseerd uitvoeren vanuit een shellscript.

## Verbinden met psql

Op Linux verbind je lokaal meestal via het systeemaccount `postgres` (dit gebruikt *peer authentication* via een Unix-socket).

```bash safe admin
sudo -u postgres psql
```

Verbinden met een specifieke host, poort, gebruiker en database:

```bash safe
psql -h 10.20.30.15 -p 5432 -U app_beheer -d webshop
```

Verbinden met een connection URI (handig bij scripts of als je SSL wilt afdwingen):

```bash safe
psql "postgresql://app_beheer@10.20.30.15:5432/webshop?sslmode=require"
```

> [!TIP] Zet geen wachtwoorden rechtstreeks in een commando of shellgeschiedenis. Gebruik de interactieve wachtwoordprompt, de omgevingsvariabele `PGPASSWORD` alleen tijdelijk in een beveiligde context, of sla inloggegevens op in `~/.pgpass` met rechten `chmod 600 ~/.pgpass` in het formaat `host:poort:database:gebruiker:wachtwoord`.

## Belangrijkste meta-commando's

Binnen een `psql`-sessie begin je beheercommando's met een backslash (`\`). Deze meta-commando's eindigen niet op een puntkomma, in tegenstelling tot SQL-opdrachten.

| Commando | Functie |
|---|---|
| `\l` of `\l+` | Lijst van alle databases tonen (`+` toont ook grootte en beschrijving) |
| `\c databasenaam` | Overschakelen naar een andere database |
| `\dt` of `\dt+` | Tabellen in het huidige schema tonen |
| `\d tabelnaam` | Structuur van een tabel bekijken (kolommen, typen, sleutels, indexen) |
| `\du` | Alle rollen (gebruikers en groepen) en hun rechtenattributen tonen |
| `\dn` | Alle schema's in de huidige database tonen |
| `\dv` | Alle views in de huidige database tonen |
| `\x` | Uitgebreide weergave (*expanded display*) aan- of uitzetten bij brede tabellen |
| `\timing` | Uitvoertijd van elke query in milliseconden tonen |
| `\i pad/naar/script.sql` | Een SQL-bestand uitvoeren vanuit de sessie |
| `\h SELECT` | Ingebouwde SQL-syntaxhulp voor een specifiek commando |
| `\?` | Overzicht van alle `psql`-meta-commando's |
| `\q` | De `psql`-sessie afsluiten |

Een korte verkenning binnen een interactieve `psql`-sessie:

```sql safe
\l
\c webshop
\dt+
\d klanten
\du
```

## Queries en scripts direct uitvoeren (niet-interactief)

Voor controlecommando's en scripts hoef je geen interactieve sessie te openen. Gebruik `-c` voor een enkele query of `-f` voor een SQL-bestand.

Een losse query uitvoeren (bijvoorbeeld de serverversie opvragen):

```bash safe
psql -h 10.20.30.15 -U app_beheer -d webshop -c "SELECT version();"
```

Een SQL-script uitvoeren en direct stoppen bij de eerste fout (`ON_ERROR_STOP=1`):

```bash change
psql -h 10.20.30.15 -U app_beheer -d webshop -v ON_ERROR_STOP=1 -f migratie.sql
```

Resultaat als nette uitvoer zonder kop- en voettekst ophalen (handig voor variabelen in Bash):

```bash safe
psql -U postgres -d webshop -t -A -c "SELECT count(*) FROM klanten;"
```

## Voorbeelduitvoer

Voorbeeld van `\l` en `\d klanten` in een fictieve database `webshop`:

```text output
                                  List of databases
   Name    |  Owner   | Encoding |   Collate   |    Ctype    |   Access privileges
-----------+----------+----------+-------------+-------------+-----------------------
 postgres  | postgres | UTF8     | en_US.UTF-8 | en_US.UTF-8 |
 template0 | postgres | UTF8     | en_US.UTF-8 | en_US.UTF-8 | =c/postgres          +
           |          |          |             |             | postgres=CTc/postgres
 template1 | postgres | UTF8     | en_US.UTF-8 | en_US.UTF-8 | =c/postgres          +
           |          |          |             |             | postgres=CTc/postgres
 webshop   | app_beheer| UTF8    | en_US.UTF-8 | en_US.UTF-8 |
(4 rows)

                                     Table "public.klanten"
   Column   |          Type          | Collation | Nullable |               Default
------------+------------------------+-----------+----------+-------------------------------------
 klant_id   | integer                |           | not null | nextval('klanten_klant_id_seq'::regclass)
 naam       | character varying(100) |           | not null |
 email      | character varying(150) |           | not null |
 aangemaakt | timestamp without time zone |      |          | now()
Indexes:
    "klanten_pkey" PRIMARY KEY, btree (klant_id)
    "klanten_email_key" UNIQUE CONSTRAINT, btree (email)
```

## Veelvoorkomende fouten

- **`psql: error: connection to server on socket ... failed: FATAL: Peer authentication failed for user "postgres"`** — Je startte `psql -U postgres` als je eigen Linux-gebruiker in plaats van via `sudo -u postgres psql`, of zonder `-h 127.0.0.1` voor wachtwoordauthenticatie via TCP.
- **`connection to server at "10.20.30.15", port 5432 failed: Connection refused`** — De PostgreSQL-service draait niet, luistert alleen op `localhost` (`listen_addresses` in `postgresql.conf`), of een firewall blokkeert TCP-poort 5432.
- **`FATAL: database "jan" does not exist`** — Zonder `-d` probeert `psql` te verbinden met een database die dezelfde naam heeft als je gebruikersnaam. Geef expliciet `-d databasenaam` mee.
- **Query wordt niet uitgevoerd en prompt verandert in `webshop-#`** — Je bent de afsluitende puntkomma (`;`) vergeten. Typ `;` en druk op Enter, of annuleer de invoer met `Ctrl+C`.
- **SQL-script loopt door na een fout** — Standaard gaat `psql -f` door na een foutieve regel. Voeg `-v ON_ERROR_STOP=1` toe zodat het script stopt en een foutcode (exitcode ongelijk aan 0) teruggeeft.

## Controle achteraf

1. Controleer met `\conninfo` in `psql` of je met de juiste database, gebruiker, host, poort en eventueel SSL verbonden bent.
2. Controleer bij niet-interactieve scripts de exitcode (`echo $?` in Bash moet `0` zijn).
3. Sluit de sessie netjes af met `\q`.

---
id: postgresql-back-up-pg-dump-restore
title: PostgreSQL back-up en restore met pg_dump, pg_dumpall en pg_restore
category: applicaties-databases
subcategory: PostgreSQL
description: Logische back-ups maken van enkele PostgreSQL-databases of een heel cluster met pg_dump en pg_dumpall, en deze veilig terugzetten met psql of pg_restore.
kind: procedure
platform: Linux, Windows (PostgreSQL 14-17)
difficulty: gemiddeld
tech: [PostgreSQL, pg_dump, pg_restore, Bash]
tags: [postgresql, backup, back-up, restore, herstel, pg_dump, pg_dumpall, pg_restore, custom format, plain sql, globals, dump, disaster recovery, hersteltest]
wp: [B1-K2-W2, B1-K3-W2]
related: [postgresql-psql-basis, postgresql-rollen-rechten-pg-hba, sql-backup-restore, backup-herstelprocedure, bash-backup-cron, back-ups-beschermen-tegen-ransomware]
status: official
errorcodes: []
source: PostgreSQL Documentation - SQL Dump | https://www.postgresql.org/docs/current/backup-dump.html | official | niet live gecontroleerd (2026-12)
source: PostgreSQL Documentation - pg_dump | https://www.postgresql.org/docs/current/app-pgdump.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Met `pg_dump` en `pg_dumpall` maak je consistente, logische back-ups van PostgreSQL-databases terwijl de database gewoon online blijft. Met `pg_restore` of `psql` zet je die back-ups terug op dezelfde of een andere server, bijvoorbeeld na een foutieve wijziging, bij een migratie of tijdens een periodieke hersteltest.

## Logische vs. fysieke back-up

PostgreSQL kent twee hoofdtypen back-ups:

- **Logische back-up (`pg_dump` / `pg_dumpall`)**: exporteert schema's en gegevens naar SQL of een gecomprimeerd archief. Ideaal voor kleinere tot middelgrote databases, selectief herstel van losse tabellen en migraties tussen PostgreSQL-versies.
- **Fysieke back-up (`pg_basebackup` + WAL-archivering)**: kopieert de ruwe databestanden van het cluster. Nodig voor zeer grote databases of *Point-in-Time Recovery (PITR)* tot op de seconde.

## Formaten van pg_dump

| Vlag | Formaat | Terugzetten met | Kenmerken |
|---|---|---|---|
| `-F p` | Plain SQL (standaard) | `psql` | Leesbare tekst, makkelijk te inspecteren, geen parallel herstel |
| `-F c` | Custom (aanbevolen) | `pg_restore` | Gecomprimeerd, selectief herstel per tabel mogelijk, flexibel |
| `-F d` | Directory | `pg_restore` | Map met een bestand per tabel, ondersteunt parallel dumpen (`-j`) |
| `-F t` | Tar | `pg_restore` | Standaard tar-archief, geen ingebouwde compressie |

## Back-up maken

### Een enkele database back-uppen (custom-formaat, aanbevolen)

```bash safe admin
sudo -u postgres pg_dump -F c -f /var/backups/pg/webshop_2026-12-01.dump webshop
```

### Een enkele database als leesbare SQL-dump (gecomprimeerd met gzip)

```bash safe admin
sudo -u postgres pg_dump -F p webshop | gzip > /var/backups/pg/webshop_2026-12-01.sql.gz
```

### Globale objecten (rollen en tablespaces) apart back-uppen

`pg_dump` neemt alleen objecten binnen een database mee, geen serverbrede rollen. Sla die apart op met `pg_dumpall --globals-only`:

```bash safe admin
sudo -u postgres pg_dumpall --globals-only -f /var/backups/pg/globals_2026-12-01.sql
```

### Het volledige cluster back-uppen (alle databases en rollen)

```bash safe admin
sudo -u postgres pg_dumpall -f /var/backups/pg/cluster_volledig_2026-12-01.sql
```

> [!LET OP] `pg_dumpall` ondersteunt alleen plain SQL-uitvoer en kan daarom voor grote clusters langzamer zijn dan aparte `pg_dump -F c`-taken per database gecombineerd met `pg_dumpall --globals-only`.

## Back-up terugzetten (restore)

### Inhoud van een custom-dump inspecteren voor het terugzetten

```bash safe
pg_restore -l /var/backups/pg/webshop_2026-12-01.dump
```

### Custom-dump terugzetten in een nieuwe testdatabase (veiligste methode)

Maak eerst een lege database aan en zet de dump daarin terug. Zo overschrijf je nooit per ongeluk productiegegevens.

```bash change admin
sudo -u postgres createdb webshop_herstel
sudo -u postgres pg_restore -d webshop_herstel -v /var/backups/pg/webshop_2026-12-01.dump
```

### Bestaande database overschrijven met pg_restore

Met `--clean --if-exists` worden bestaande objecten eerst verwijderd voordat ze opnieuw worden aangemaakt.

> [!GEVAAR] `--clean` verwijdert bestaande tabellen en gegevens in de doeldatabase. Controleer altijd dubbel de databasenaam achter `-d` en maak eerst een veiligheidsback-up.

```bash danger admin
sudo -u postgres pg_restore -d webshop --clean --if-exists -v /var/backups/pg/webshop_2026-12-01.dump
```

### Slechts een enkele tabel terugzetten uit een custom-dump

```bash change admin
sudo -u postgres pg_restore -d webshop_herstel -t klanten /var/backups/pg/webshop_2026-12-01.dump
```

### Plain SQL-dump of globals terugzetten met psql

```bash change admin
sudo -u postgres psql -v ON_ERROR_STOP=1 -f /var/backups/pg/globals_2026-12-01.sql
gunzip -c /var/backups/pg/webshop_2026-12-01.sql.gz | sudo -u postgres psql -d webshop_herstel -v ON_ERROR_STOP=1
```

## Voorbeelduitvoer

Voorbeeld van `pg_restore -l` op een fictieve dump:

```text output
;
; Archive created at 2026-12-01 02:00:04 CET
;     dbname: webshop
;     TOC Entries: 14
;     Compression: gzip
;     Dump Version: 1.15-0
;     Format: CUSTOM
;     Integer: 4 bytes
;     Offset: 8 bytes
;     Dumped from database version: 16.4
;     Dumped by pg_dump version: 16.4
;
215; 1259 16389 TABLE public klanten app_beheer
216; 1259 16396 TABLE public bestellingen app_beheer
3345; 0 16389 TABLE DATA public klanten app_beheer
3346; 0 16396 TABLE DATA public bestellingen app_beheer
3199; 2606 16395 CONSTRAINT public klanten klanten_pkey app_beheer
```

## Veelvoorkomende fouten

- **`pg_dump: error: aborting because of server version mismatch`** — De lokale `pg_dump`-versie is ouder dan de PostgreSQL-server. Gebruik een `pg_dump` met minstens dezelfde hoofdversie als de server.
- **`ERROR: role "app_beheer" does not exist` tijdens restore** — De rollen stonden niet op de doelserver. Zet eerst `globals.sql` terug, of gebruik `--no-owner` bij `pg_restore` als je wilt dat de huidige gebruiker eigenaar wordt.
- **`ERROR: database "webshop" is being accessed by other users`** — Je kunt een database niet droppen zolang applicaties verbonden zijn. Stop eerst de applicatie of kies ervoor om naar een nieuwe database te herstellen en daarna te wisselen.
- **Back-upbestand is 0 bytes** — De opdracht faalde of de schijf was vol, maar de shell redirect (`>`) maakte toch een leeg bestand aan. Controleer altijd de exitcode en bestandsgrootte in je back-upscript.

## Controle achteraf

1. Controleer bestandsgrootte en datum van de gemaakte dump (`ls -lh /var/backups/pg/`).
2. Test periodiek of de dump echt leesbaar is met `pg_restore -l` en voer een volledige restore uit naar een tijdelijke testdatabase.
3. Vergelijk het aantal rijen in belangrijke tabellen tussen bron- en hersteldatabase (`SELECT count(*) FROM klanten;`).
4. Bewaar een kopie buiten de databaseserver volgens de 3-2-1-regel en beperk de bestandsrechten (`chmod 600`) omdat dumps gevoelige gegevens bevatten.

---
id: postgresql-rollen-rechten-pg-hba
title: PostgreSQL rollen, rechten en toegang via pg_hba.conf
category: applicaties-databases
subcategory: PostgreSQL
description: Rollen en gebruikers aanmaken in PostgreSQL, rechten toekennen volgens least privilege en netwerktoegang met authenticatiemethoden configureren in pg_hba.conf.
kind: procedure
platform: Linux, Windows (PostgreSQL 14-17)
difficulty: gemiddeld
tech: [PostgreSQL, psql, SQL, Linux]
tags: [postgresql, rollen, roles, gebruikers, users, rechten, privileges, grant, revoke, pg_hba.conf, authenticatie, scram-sha-256, peer, listen_addresses, least privilege, databasebeveiliging]
wp: [B1-K2-W2, B1-K3-W1]
related: [postgresql-psql-basis, sql-gebruikers-rollen-rechten, cia-triad-least-privilege, linux-ufw-firewall, hardening-checklist-windows-linux]
status: official
errorcodes: []
source: PostgreSQL Documentation - Database Roles | https://www.postgresql.org/docs/current/user-manag.html | official | niet live gecontroleerd (2026-12)
source: PostgreSQL Documentation - The pg_hba.conf File | https://www.postgresql.org/docs/current/auth-pg-hba-conf.html | official | niet live gecontroleerd (2026-12)
---
## Doel

In PostgreSQL beheer je toegang op twee lagen: **wie mag verbinden en hoe** (via `pg_hba.conf` en `postgresql.conf`) en **wat mag die rol doen binnen een database** (via rollen en `GRANT`/`REVOKE`). Door rollen strak in te richten voorkom je dat applicaties of medewerkers met superuser-rechten (`postgres`) werken.

## Rollen in PostgreSQL

PostgreSQL maakt geen technisch onderscheid tussen gebruikers en groepen: beide zijn **rollen** (*roles*). Het verschil zit in het attribuut `LOGIN`:

- Een **groepsrol** heeft `NOLOGIN` en krijgt de rechten op tabellen en schema's.
- Een **gebruikersrol** heeft `LOGIN` en een wachtwoord, en wordt lid gemaakt van een of meer groepsrollen.

## Rollen en rechten aanmaken

Maak eerst een groepsrol met alleen leesrechten en een gebruikersrol voor een applicatie of rapportagetool.

```sql change
-- Groepsrol zonder loginrechten
CREATE ROLE webshop_readonly NOLOGIN;

-- Gebruikersrol met login en wachtwoord
CREATE ROLE rapportage_app LOGIN PASSWORD 'Vervang-Door-Sterk-Wachtwoord!';

-- Lidmaatschap toekennen
GRANT webshop_readonly TO rapportage_app;
```

Ken daarna stapsgewijs rechten toe in de doeldatabase (`\c webshop`). In PostgreSQL heb je rechten nodig op zowel de database, het schema als de tabellen.

```sql change
GRANT CONNECT ON DATABASE webshop TO webshop_readonly;
GRANT USAGE ON SCHEMA public TO webshop_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO webshop_readonly;

-- Zorg dat ook toekomstige tabellen van eigenaar app_beheer leesbaar zijn
ALTER DEFAULT PRIVILEGES FOR ROLE app_beheer IN SCHEMA public
    GRANT SELECT ON TABLES TO webshop_readonly;
```

Rechten intrekken of een rol aanpassen:

```sql change
REVOKE INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public FROM rapportage_app;
ALTER ROLE rapportage_app VALID UNTIL '2027-01-01';
```

> [!INFO] Vanaf PostgreSQL 15 heeft de standaardrol `PUBLIC` geen `CREATE`-recht meer op het schema `public`. Dit is een bewuste beveiligingsverbetering: ken `CREATE` op een schema alleen expliciet toe aan de rol die de database migreert.

## Netwerktoegang en pg_hba.conf

Standaard luistert PostgreSQL op Linux alleen op `localhost`. Wil je vanaf een applicatieserver verbinden, dan controleer je twee bestanden (op Debian/Ubuntu meestal onder `/etc/postgresql/<versie>/main/`):

1. **`postgresql.conf`**: stel `listen_addresses` in op het gewenste server-IP of `'*'` (herstart van de service is hiervoor nodig).
2. **`pg_hba.conf`**: bepaalt per verbindingsregel welke hosts, databases en gebruikers via welke authenticatiemethode mogen inloggen.

### Authenticatiemethoden in pg_hba.conf

| Methode | Werking | Wanneer gebruiken |
|---|---|---|
| `scram-sha-256` | Veilige challenge-response wachtwoordauthenticatie | Standaard voor TCP/IP-verbindingen (`host` / `hostssl`) |
| `peer` | Koppelt lokale Linux-gebruikersnaam aan PostgreSQL-rol | Lokaal beheer via Unix-socket (`local`) |
| `md5` | Oudere wachtwoordhash | Alleen voor legacy-clients; vervang door `scram-sha-256` |
| `reject` | Weigert verbinding direct | Expliciet blokkeren van accounts of subnetten |
| `trust` | Geen wachtwoordcontrole | Vermijden in productie en testomgevingen |

> [!WAARSCHUWING] PostgreSQL leest `pg_hba.conf` van boven naar beneden en gebruikt de **eerste regel die past** (*first match wins*). Een te brede regel bovenaan overschrijft strengere regels daaronder.

Voorbeeld van een nette `pg_hba.conf` (alleen lokale socket met `peer` en applicatiesubnet via TLS met `scram-sha-256`):

```ini change
# TYPE  DATABASE        USER            ADDRESS                 METHOD
local   all             postgres                                peer
local   all             all                                     scram-sha-256
hostssl webshop         rapportage_app  10.20.30.0/24           scram-sha-256
host    all             all             127.0.0.1/32            scram-sha-256
host    all             all             ::1/128                 scram-sha-256
```

### Configuratie herladen zonder verbindingen te verbreken

Na het aanpassen van `pg_hba.conf` is een reload genoeg (geen volledige herstart nodig):

```bash change admin
sudo systemctl reload postgresql
```

Of vanuit `psql` als superuser:

```sql change
SELECT pg_reload_conf();
```

## Voorbeelduitvoer

Overzicht van rollen (`\du`) en controle van geladen `pg_hba.conf`-regels:

```text output
                                   List of roles
    Role name     |                         Attributes                         |     Member of
------------------+------------------------------------------------------------+--------------------
 app_beheer       |                                                            | {}
 postgres         | Superuser, Create role, Create DB, Replication, Bypass RLS | {}
 rapportage_app   | Password valid until 2027-01-01 00:00:00+01                | {webshop_readonly}
 webshop_readonly | Cannot login                                               | {}
```

```sql safe
SELECT line_number, type, database, user_name, address, auth_method, error
FROM pg_hba_file_rules;
```

## Veelvoorkomende fouten

- **`FATAL: no pg_hba.conf entry for host "10.20.30.44", user "rapportage_app", database "webshop"`** — Er is geen passende regel in `pg_hba.conf`, of je gebruikt `hostssl` terwijl de client zonder SSL verbindt.
- **`ERROR: permission denied for schema public` of `permission denied for table klanten`** — De rol heeft wel `CONNECT` op de database, maar mist `USAGE` op het schema of `SELECT` op de tabel (of op nieuw aangemaakte tabellen zonder `ALTER DEFAULT PRIVILEGES`).
- **Wijziging in `pg_hba.conf` lijkt geen effect te hebben** — Je bent `systemctl reload postgresql` vergeten, er staat een syntaxfout in het bestand (controleer de kolom `error` in `pg_hba_file_rules`), of een eerdere regel in het bestand matcht al.
- **Externe host krijgt `Connection refused`** — `listen_addresses` in `postgresql.conf` staat nog op `'localhost'`, de service is na wijziging van `listen_addresses` niet herstart, of de hostfirewall (`ufw`) blokkeert poort 5432.

## Controle achteraf

1. Controleer met `SELECT * FROM pg_hba_file_rules WHERE error IS NOT NULL;` of `pg_hba.conf` foutloos is ingelezen.
2. Test het inloggen vanaf de applicatieserver met het nieuwe account (`psql -h ... -U rapportage_app -d webshop`).
3. Test zowel een toegestane actie (`SELECT`) als een verboden actie (`DELETE` of `CREATE TABLE`) om te bevestigen dat least privilege werkt.

---
id: sql-views-stored-procedures-triggers
title: SQL views, stored procedures en triggers
category: applicaties-databases
subcategory: SQL
description: Het verschil tussen views, stored procedures, functies en triggers in SQL, met praktische voorbeelden in PostgreSQL en SQL Server en aandachtspunten voor beheer.
kind: concept
platform: Platformonafhankelijk (PostgreSQL, MySQL/MariaDB, SQL Server)
difficulty: gemiddeld
tech: [SQL, PostgreSQL, SQL Server, MySQL]
tags: [sql, view, views, stored procedure, procedure, function, functie, trigger, triggers, audit log, plpgsql, t-sql, database objecten, abstractie, automatisering]
wp: [B1-K2-W1, B1-K2-W2]
related: [sql-select-basis, sql-create-alter-drop, sql-join-group-by-having, sql-transacties-indexen, postgresql-psql-basis]
status: official
errorcodes: []
source: PostgreSQL Documentation - CREATE VIEW | https://www.postgresql.org/docs/current/sql-createview.html | official | niet live gecontroleerd (2026-12)
source: PostgreSQL Documentation - Triggers | https://www.postgresql.org/docs/current/triggers.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Naast tabellen bevatten relationele databases programmeerbare objecten: **views**, **stored procedures**, **functies** en **triggers**. Als systeem- of applicatiebeheerder kom je deze objecten tegen bij rapportages, datamigraties, beveiliging (kolommen afschermen) en auditlogging. Dit artikel legt uit wat elk object doet, wanneer je het inzet en welke risico's eraan kleven.

## Vergelijking in een oogopslag

| Object | Wat is het? | Hoe roep je het aan? | Typisch gebruik |
|---|---|---|---|
| **View** | Opgeslagen `SELECT`-query die zich gedraagt als virtuele tabel | `SELECT * FROM viewnaam;` | Complexe joins vereenvoudigen, gevoelige kolommen verbergen |
| **Stored Procedure** | Opgeslagen reeks SQL-opdrachten met parameters en transacties | `CALL proc(...)` of `EXEC proc ...` | Meerstaps-beheertaken, batchverwerking, consistente datamutaties |
| **Function** | Opgeslagen routine die een waarde of tabel teruggeeft | Binnen een `SELECT` of `WHERE` | Herbruikbare berekeningen (bijv. btw of statusbepaling) |
| **Trigger** | Code die automatisch start bij `INSERT`, `UPDATE` of `DELETE` | Automatisch door de database | Auditlogging, `gewijzigd_op`-tijdstempel bijwerken, datavalidatie |

## Views

Een view slaat zelf geen rijen op (tenzij het een *materialized view* is), maar voert de onderliggende query uit zodra je de view bevraagt. Daarmee kun je een rapportagegebruiker toegang geven tot een view zonder toegang tot de volledige tabel met bijvoorbeeld wachtwoordhashes of BSN-nummers.

```sql change
-- PostgreSQL / MySQL / SQL Server (in SQL Server: CREATE OR ALTER VIEW)
CREATE OR REPLACE VIEW v_klant_bestellingen AS
SELECT
    k.klant_id,
    k.naam,
    COUNT(b.bestelling_id) AS aantal_bestellingen,
    COALESCE(SUM(b.totaalbedrag), 0) AS totaal_omzet
FROM klanten k
LEFT JOIN bestellingen b ON b.klant_id = k.klant_id
GROUP BY k.klant_id, k.naam;
```

De view daarna bevragen werkt precies als een gewone tabel:

```sql safe
SELECT * FROM v_klant_bestellingen
WHERE aantal_bestellingen > 0
ORDER BY totaal_omzet DESC;
```

## Stored procedures

Een stored procedure bundelt meerdere SQL-stappen in de database zelf. Dat vermindert netwerkverkeer en zorgt dat verschillende applicaties exact dezelfde verwerkingslogica uitvoeren. De syntaxis verschilt per DBMS.

### Voorbeeld in PostgreSQL (PL/pgSQL)

```sql change
CREATE OR REPLACE PROCEDURE archiveer_oude_bestellingen(grensdatum DATE)
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO bestellingen_archief
    SELECT * FROM bestellingen
    WHERE besteldatum < grensdatum AND status = 'afgerond';

    DELETE FROM bestellingen
    WHERE besteldatum < grensdatum AND status = 'afgerond';
END;
$$;
```

Aanroepen in PostgreSQL:

```sql change
CALL archiveer_oude_bestellingen('2025-01-01');
```

### Voorbeeld in SQL Server (T-SQL)

```sql change
CREATE OR ALTER PROCEDURE dbo.sp_KlantStatusBijwerken
    @KlantId INT,
    @NieuweStatus NVARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Klanten
    SET Status = @NieuweStatus
    WHERE KlantId = @KlantId;
END;
GO
```

Aanroepen in SQL Server:

```sql change
EXEC dbo.sp_KlantStatusBijwerken @KlantId = 1042, @NieuweStatus = N'Actief';
```

## Triggers

Een trigger wordt automatisch uitgevoerd voor (`BEFORE`) of na (`AFTER`) een `INSERT`, `UPDATE` of `DELETE` op een tabel. In PostgreSQL schrijf je eerst een triggerfunctie (`RETURNS TRIGGER`) en koppel je die daarna met `CREATE TRIGGER` aan een tabel.

Voorbeeld: automatisch een tijdstempel bijwerken bij elke wijziging op `klanten` in PostgreSQL:

```sql change
CREATE OR REPLACE FUNCTION zet_gewijzigd_op()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.gewijzigd_op := NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_klanten_gewijzigd
BEFORE UPDATE ON klanten
FOR EACH ROW
EXECUTE FUNCTION zet_gewijzigd_op();
```

> [!WAARSCHUWING] Gebruik triggers spaarzaam. Omdat triggers "onzichtbaar" op de achtergrond draaien, maken ze foutopsporing en prestatieproblemen lastiger te herleiden. Houd triggers klein, snel en vrij van complexe bedrijfslogica.

## Voorbeelduitvoer

Voorbeelduitvoer van de view `v_klant_bestellingen` in `psql`:

```text output
 klant_id |       naam        | aantal_bestellingen | totaal_omzet
----------+-------------------+---------------------+--------------
     1042 | Bakkerij De Molen |                  14 |      3240.50
     1018 | ICT Service Noord |                   6 |      1895.00
(2 rows)
```

## Veelvoorkomende fouten

- **Proberen te `UPDATE`n via een complexe view** — Views met `JOIN`, `GROUP BY` of `DISTINCT` zijn standaard niet rechtstreeks bij te werken. Pas gegevens aan op de onderliggende tabellen (of via een stored procedure).
- **Triggers die elkaar oneindig aanroepen** — Een `AFTER UPDATE`-trigger op tabel A die opnieuw tabel A bijwerkt (of via tabel B terugschrijft naar A) veroorzaakt een recursielus en foutmelding.
- **Vergeten van rechten op views of procedures** — Een gebruiker met alleen `SELECT` op een view kan toch een fout krijgen als de eigenaar van de view geen rechten meer heeft op de onderliggende tabel.
- **Dialecten door elkaar halen** — `CREATE OR REPLACE` werkt in PostgreSQL en MySQL, terwijl SQL Server `CREATE OR ALTER` gebruikt; PostgreSQL gebruikt `CALL` voor procedures en SQL Server `EXEC`.

## Controle achteraf

Bekijk welke views, procedures en triggers in een database aanwezig zijn (standaard via `information_schema`, werkt in de meeste SQL-databases):

```sql safe
SELECT table_schema, table_name
FROM information_schema.views
WHERE table_schema NOT IN ('pg_catalog', 'information_schema');

SELECT trigger_name, event_manipulation, event_object_table
FROM information_schema.triggers;
```

In PostgreSQL kun je in `psql` ook snel `\dv` (views) en `\df` (functies/procedures) gebruiken.

---
id: sql-explain-query-performance
title: SQL-queryprestaties analyseren met EXPLAIN en indexen
category: applicaties-databases
subcategory: SQL
description: Diagnosepad om trage SQL-queries te onderzoeken met EXPLAIN (ANALYZE), scans en joins te interpreteren, verouderde statistieken te herkennen en indexen gericht in te zetten.
kind: troubleshooting
platform: Platformonafhankelijk (PostgreSQL, MySQL/MariaDB, SQL Server)
difficulty: gevorderd
tech: [SQL, PostgreSQL, MySQL, SQL Server]
tags: [sql, explain, explain analyze, query performance, trage query, uitvoeringsplan, execution plan, seq scan, index scan, full table scan, index, statistieken, analyze, optimalisatie, troubleshooting]
wp: [B1-K3-W1, B1-K3-W2]
related: [sql-transacties-indexen, sql-select-basis, sql-join-group-by-having, postgresql-psql-basis, server-prestaties-get-counter-perfmon]
status: official
errorcodes: []
source: PostgreSQL Documentation - Using EXPLAIN | https://www.postgresql.org/docs/current/using-explain.html | official | niet live gecontroleerd (2026-12)
source: MySQL Reference Manual - Optimizing Queries with EXPLAIN | https://dev.mysql.com/doc/refman/8.0/en/using-explain.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Wanneer een applicatie traag reageert of de databaseserver hoge CPU- of schijfbelasting laat zien, ligt de oorzaak vaak bij een of enkele inefficiënte SQL-queries. Met `EXPLAIN` bekijk je het **uitvoeringsplan** (*execution plan*): precies de stappen die de database-engine kiest om jouw query uit te voeren. Daarmee zie je of een index wordt gebruikt en waar de meeste tijd verloren gaat.

## Diagnosepad bij een trage query

Volg deze stappen om systematisch de oorzaak te vinden:

1. **Verzamel de exacte query en meet de huidige tijd.** Noteer hoe lang de query duurt en hoeveel rijen hij teruggeeft. Ga pas optimaliseren als je de trage query hebt geïsoleerd.
2. **Vraag eerst het geschatte plan op (`EXPLAIN`).** Dit voert de query niet uit en is altijd veilig. Kijk of er grote *Sequential Scans* / *Full Table Scans* op grote tabellen voorkomen.
3. **Meet de werkelijke uitvoering (`EXPLAIN ANALYZE`).** Vergelijk de geschatte rijen (*estimated rows*) met de werkelijke rijen (*actual rows*).
   - **Beslismoment A — Geschatte en werkelijke aantallen wijken enorm af (bijv. factor 10+):** de tabelstatistieken zijn verouderd. Voer eerst `ANALYZE tabelnaam;` (PostgreSQL/MySQL) of `UPDATE STATISTICS` (SQL Server) uit en meet opnieuw.
   - **Beslismoment B — De tabel wordt volledig gelezen (`Seq Scan` / `type: ALL`) terwijl je maar een klein deel van de rijen nodig hebt:** controleer of er een passende index is op de kolommen in `WHERE`, `JOIN` of `ORDER BY`, en of de query de index niet onbruikbaar maakt (zie veelvoorkomende fouten).
   - **Beslismoment C — Een index wordt wel gebruikt, maar de query haalt alsnog tienduizenden rijen op:** beperk het resultaat met scherpere filters, paginering (`LIMIT`/`OFFSET` of keyset-paginering) of een samengestelde index (*composite index*).
4. **Voer een gerichte aanpassing door** (query herschrijven of index toevoegen op testomgeving).
5. **Meet opnieuw met `EXPLAIN (ANALYZE, BUFFERS)`** en vergelijk zowel de uitvoertijd als het aantal gelezen blokken (*shared hit / read*).

## Commando's per DBMS

### PostgreSQL

Alleen het geschatte uitvoeringsplan tonen (voert de query niet uit):

```sql safe
EXPLAIN
SELECT bestelling_id, besteldatum, totaalbedrag
FROM bestellingen
WHERE klant_id = 1042 AND status = 'open';
```

Werkelijke uitvoertijd en geheugen-/schijfgebruik meten (voert de query echt uit):

```sql safe
EXPLAIN (ANALYZE, BUFFERS)
SELECT bestelling_id, besteldatum, totaalbedrag
FROM bestellingen
WHERE klant_id = 1042 AND status = 'open';
```

> [!WAARSCHUWING] `EXPLAIN ANALYZE` voert de query daadwerkelijk uit! Als je een `UPDATE` of `DELETE` wilt analyseren zonder gegevens blijvend te wijzigen, zet de opdracht dan altijd tussen `BEGIN;` en `ROLLBACK;`.

Statistieken verversen en een samengestelde index aanmaken (met `CONCURRENTLY` zodat schrijven op de tabel in productie niet blokkeert):

```sql change
ANALYZE bestellingen;
CREATE INDEX CONCURRENTLY idx_bestellingen_klant_status
ON bestellingen (klant_id, status);
```

### MySQL / MariaDB

```sql safe
EXPLAIN
SELECT bestelling_id, besteldatum, totaalbedrag
FROM bestellingen
WHERE klant_id = 1042 AND status = 'open';
```

In MySQL 8.0+ kun je ook `EXPLAIN ANALYZE` gebruiken voor werkelijke tijden en rijen.

### SQL Server (T-SQL)

```sql safe
SET STATISTICS IO ON;
SET STATISTICS TIME ON;

SELECT BestellingId, Besteldatum, Totaalbedrag
FROM dbo.Bestellingen
WHERE KlantId = 1042 AND Status = 'open';

SET STATISTICS IO OFF;
SET STATISTICS TIME OFF;
```

## Begrippen in uitvoeringsplannen

| Term (PostgreSQL / MySQL) | Betekenis | Beoordeling |
|---|---|---|
| `Seq Scan` / `ALL` | Leest elke rij in de hele tabel | Prima bij kleine tabellen; vaak oorzaak van traagheid bij grote tabellen |
| `Index Scan` / `ref` of `range` | Gebruikt een index om rijen te vinden en haalt details uit de tabel | Meestal snel bij selectieve filters |
| `Index Only Scan` / `Using index` | Alle gevraagde kolommen staan al in de index | Zeer snel, geen tabelbezoek nodig |
| `Bitmap Heap Scan` | Combineert indexresultaten en leest daarna tabelblokken in volgorde | Normaal bij middelgrote aantallen rijen |
| `Hash Join` / `Merge Join` / `Nested Loop` | Methode om twee tabellen te koppelen | `Nested Loop` is snel bij weinig rijen + index; `Hash Join` bij grotere sets |
| `Rows Removed by Filter` | Rijen die eerst gelezen en daarna weggegooid zijn | Hoog getal wijst op ontbrekende of onvolledige index |

## Voorbeelduitvoer

Voor en na het aanmaken van `idx_bestellingen_klant_status` op een fictieve tabel met 250.000 bestellingen in PostgreSQL:

```text output
-- VOOR de index: volledige tabelscan
Seq Scan on bestellingen  (cost=0.00..6420.00 rows=12 width=24) (actual time=18.421..74.812 rows=9 loops=1)
  Filter: ((klant_id = 1042) AND (status = 'open'::text))
  Rows Removed by Filter: 249991
  Buffers: shared hit=3295
Planning Time: 0.145 ms
Execution Time: 74.860 ms

-- NA de index: directe indexlookup
Index Scan using idx_bestellingen_klant_status on bestellingen  (cost=0.42..16.85 rows=12 width=24) (actual time=0.041..0.068 rows=9 loops=1)
  Index Cond: ((klant_id = 1042) AND (status = 'open'::text))
  Buffers: shared hit=7
Planning Time: 0.180 ms
Execution Time: 0.095 ms
```

Let op het verschil: `Buffers: shared hit` zakt van `3295` blokken naar `7` blokken en de uitvoertijd van `74.86 ms` naar `0.095 ms`.

## Veelvoorkomende fouten

- **Een functie toepassen op een geindexeerde kolom in `WHERE`** — `WHERE EXTRACT(YEAR FROM besteldatum) = 2026` kan een gewone index op `besteldatum` niet gebruiken. Schrijf dit om naar een bereikfilter: `WHERE besteldatum >= '2026-01-01' AND besteldatum < '2027-01-01'`.
- **Wildcard aan het begin van `LIKE`** — `LIKE '%winkel%'` kan geen standaard B-tree-index gebruiken; `LIKE 'winkel%'` wel.
- **Verkeerde kolomvolgorde in een samengestelde index** — Een index op `(klant_id, status)` helpt wel bij filters op alleen `klant_id` of op beide, maar meestal niet bij een filter op alleen `status`.
- **Overal indexen op zetten** — Elke extra index kost schijfruimte en vertraagt `INSERT`, `UPDATE` en `DELETE`, omdat alle indexen mee bijgewerkt moeten worden.
- **`SELECT *` gebruiken terwijl maar twee kolommen nodig zijn** — Onnodig dataverkeer en voorkomt dat de database een snelle `Index Only Scan` kan doen.

## Controle achteraf

1. Controleer met `EXPLAIN (ANALYZE, BUFFERS)` of de nieuwe index ook echt gekozen wordt en of `Execution Time` en `Buffers` zijn gedaald.
2. Controleer bij PostgreSQL met `pg_stat_user_indexes` na verloop van tijd of indexen daadwerkelijk gebruikt worden (`idx_scan > 0`).
3. Test op een kopie met realistische datavolumes; op een lege testtabel kiest de planner vaak bewust een `Seq Scan` omdat dat bij tien rijen sneller is.

---
id: database-replicatie-ha-concept
title: Database-replicatie en hoge beschikbaarheid (HA) — concept
category: applicaties-databases
subcategory: Database-architectuur
description: Uitleg van database-replicatie, synchrone vs. asynchrone replicatie, failover, split-brain en het verschil tussen hoge beschikbaarheid en back-ups bij PostgreSQL, SQL Server en MySQL.
kind: concept
platform: Platformonafhankelijk (PostgreSQL, MySQL/MariaDB, SQL Server)
difficulty: gemiddeld
tech: [SQL, PostgreSQL, MySQL, SQL Server]
tags: [database, replicatie, replication, ha, high availability, hoge beschikbaarheid, failover, standby, replica, primary, synchroon, asynchroon, rpo, rto, split-brain, wal, always on]
wp: [P2-K1-W1, B1-K3-W2]
related: [backup-herstelprocedure, ha-dr-p2v-v2v-concept, postgresql-back-up-pg-dump-restore, sql-backup-restore, technische-risicoanalyse]
status: general
errorcodes: []
source: PostgreSQL Documentation - High Availability, Load Balancing, and Replication | https://www.postgresql.org/docs/current/high-availability.html | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Business continuity and database recovery - SQL Server | https://learn.microsoft.com/en-us/sql/database-engine/sql-server-business-continuity-dr | official | niet live gecontroleerd (2026-12)
---
## Doel

Voor bedrijfskritische applicaties is een enkele databaseserver een *Single Point of Failure (SPOF)*. Met **replicatie** en **hoge beschikbaarheid (HA)** houd je een actuele kopie van de database op een of meer extra servers, zodat de dienst bij een hardwarestoring of onderhoud snel kan doorwerken.

## Replicatie is geen back-up

Dit is het belangrijkste principe bij database-architectuur:

- **Replicatie / HA** beschermt tegen **uitval van hardware, OS of server** (beschikbaarheid / lage RTO).
- **Back-ups** beschermen tegen **menselijke fouten, applicatiebugs en ransomware** (herstel naar een eerder punt in de tijd).

> [!WAARSCHUWING] Als iemand per ongeluk `DROP TABLE klanten;` uitvoert op de primary, wordt die wijziging binnen milliseconden doorgezet naar alle replica's. Replicatie vervangt daarom nooit een goede offline/immutable back-upstrategie.

## Kernbegrippen

- **Primary (hoofdserver)**: de node die schrijfacties (`INSERT`, `UPDATE`, `DELETE`) verwerkt en wijzigingen vastlegt in transactielogs (zoals WAL in PostgreSQL, Transaction Log in SQL Server of Binary Log in MySQL).
- **Replica / Standby**: een tweede server die continu de logwijzigingen van de primary ontvangt en afspeelt. Vaak mag een replica wel leesqueries (`SELECT`) afhandelen (*read replica*) om de primary te ontlasten.
- **Failover**: het overnemen van de primary-rol door een replica wanneer de primary uitvalt. Dit kan handmatig (beheerder beslist) of automatisch (via een cluster-orchestrator).
- **Switchover**: een geplande, nette overdracht naar een replica, bijvoorbeeld voor OS-updates op de oude primary.
- **Quorum en witness**: bij automatische failover heb je een oneven aantal stemmen nodig (bijv. 3 nodes, of 2 databasenodes + 1 lichte *witness*/arbiter) om **split-brain** te voorkomen — de gevaarlijke situatie waarin twee servers tegelijk denken dat zij de enige primary zijn en allebei schrijfacties accepteren.

## Synchrone vs. asynchrone replicatie

| Eigenschap | Asynchrone replicatie | Synchrone replicatie |
|---|---|---|
| **Bevestiging naar applicatie** | Primary bevestigt `COMMIT` zodra hij zelf heeft geschreven | Primary wacht tot minstens een replica de transactie veilig heeft ontvangen |
| **Dataverlies bij crash (RPO)** | Klein risico op verlies van de laatste milliseconden/seconden (*replication lag*) | RPO = 0 (geen verlies van gecommitte transacties) |
| **Impact op schrijfsnelheid** | Minimaal | Hoger, afhankelijk van netwerklatency tussen de nodes |
| **Als replica onbereikbaar is** | Primary blijft gewoon werken | Schrijfacties kunnen pauzeren tenzij fallback is geconfigureerd |
| **Typische inzet** | Read replicas, geografisch gescheiden DR-locaties | Financiële of kritische clusters binnen hetzelfde datacenter (lage latency) |

## Replicatie-opties per DBMS

| DBMS | Standaard replicatiemechanisme | Veelgebruikte HA-oplossing |
|---|---|---|
| **PostgreSQL** | Streaming Replication (op basis van WAL) en Logical Replication | Patroni (met etcd/Consul) of repmgr + HAProxy/PgBouncer |
| **SQL Server** | Always On Availability Groups (AG) of Log Shipping | Windows Server Failover Clustering (WSFC) met Availability Groups of Failover Cluster Instance (FCI) |
| **MySQL / MariaDB** | Binary Log replicatie (source-replica) | MySQL InnoDB Cluster (Group Replication) of MariaDB Galera Cluster |

## Applicatieverbindingen en lees-schaalbaarheid

Een replica alleen is niet genoeg: applicaties moeten na een failover ook bij de nieuwe primary uitkomen zonder dat je overal configuratiebestanden handmatig aanpast. Daarvoor wordt meestal een van deze patronen gebruikt:

- **Virtueel IP-adres (VIP) of Listener**: bij SQL Server Always On verbindt de applicatie met een *Availability Group Listener* (een virtuele DNS-naam/IP) die automatisch naar de actieve primary wijst.
- **Database-proxy (bijv. HAProxy of ProxySQL)**: de proxy controleert continu welke node de primary is en stuurt schrijfacties daarheen, terwijl leesqueries desgewenst over read replicas worden verdeeld.
- **Multi-host connection string**: moderne drivers (zoals `libpq` bij PostgreSQL) kunnen meerdere hosts in een connection string accepteren met `target_session_attrs=read-write`.

## Keuzehulp bij een infrastructuurontwerp

| Situatie | Aanbevolen opzet | Verwachte RPO / RTO |
|---|---|---|
| Kleine interne tool of testomgeving | Enkele server + dagelijkse geautomatiseerde back-up | RPO tot 24 uur, RTO enkele uren |
| Bedrijfsapplicatie met beperkte uitvaltijd | Primary + 1 asynchrone replica (handmatige of geassisteerde failover) + back-ups | RPO seconden, RTO minuten |
| Kritische 24/7-omgeving (webshop, zorg, financieel) | 3-node cluster (of 2 nodes + witness) met synchrone replicatie + automatische failover + back-ups | RPO 0, RTO < 1 minuut |

## Replicatiestatus controleren (PostgreSQL voorbeeld)

Op een PostgreSQL-server kun je met twee eenvoudige leesqueries zien of de node een primary of replica is, en hoe ver de replicatie eventueel achterloopt (*replication lag*).

Controleren of de huidige server een standby/replica is (`f` = primary, `t` = replica):

```sql safe
SELECT pg_is_in_recovery();
```

Op de primary de verbonden replica's en hun status opvragen:

```sql safe
SELECT client_addr, application_name, state, sync_state,
       pg_wal_lsn_diff(sent_lsn, replay_lsn) AS replay_lag_bytes
FROM pg_stat_replication;
```

## Voorbeelduitvoer

Voorbeelduitvoer van `pg_stat_replication` op een fictieve primary met een synchrone en een asynchrone replica:

```text output
 client_addr | application_name |   state   | sync_state | replay_lag_bytes
-------------+------------------+-----------+------------+------------------
 10.20.30.16 | pg-standby-01    | streaming | sync       |                0
 10.20.40.16 | pg-dr-02         | streaming | async      |            16384
(2 rows)
```

## Veelvoorkomende fouten en misvattingen

- **Geen back-ups meer maken omdat er replicatie draait** — Een logische fout of ransomware-encryptie wordt direct gerepliceerd. Blijf altijd back-ups maken en testen.
- **Automatische failover met slechts twee nodes zonder witness** — Bij een netwerkonderbreking tussen beide servers kan split-brain ontstaan, met tegenstrijdige data als gevolg.
- **Replicatielag niet monitoren** — Als een asynchrone replica uren achterloopt door een zware batchjob of netwerkprobleem, is het dataverlies bij een storing veel groter dan de afgesproken RPO.
- **Failover nooit oefenen** — Een HA-opstelling die pas bij een echte storing voor het eerst wordt getest, faalt vaak op DNS-TTL's, firewallregels of connection strings van de applicatie.

## Controle achteraf bij ontwerp en beheer

1. Leg **RPO** (maximaal toegestaan dataverlies) en **RTO** (maximale hersteltijd) vooraf vast in het ontwerp en kies op basis daarvan tussen back-up, asynchrone of synchrone replicatie.
2. Monitor continu de replicatiestatus en de achterstand (*lag*) met een alert zodra een drempelwaarde wordt overschreden.
3. Plan periodieke **switchover-tests** in een onderhoudsvenster om aan te tonen dat applicaties zonder handmatig ingrijpen naar de nieuwe primary schakelen.

---
id: sql-injectie-voorkomen-prepared-statements
title: SQL-injectie begrijpen en voorkomen met prepared statements
category: applicaties-databases
subcategory: Databasebeveiliging
description: Hoe SQL-injectie ontstaat bij onveilige query-opbouw, hoe prepared statements (geparameteriseerde queries) dit voorkomen in Python en PowerShell, en welke extra beveiligingslagen nodig zijn.
kind: concept
platform: Platformonafhankelijk (SQL, Python, PowerShell, PHP)
difficulty: gemiddeld
tech: [SQL, Python, PowerShell, Security]
tags: [sql injectie, sql injection, sqli, prepared statements, geparameteriseerde queries, parameterized queries, databasebeveiliging, owasp, allowlist, least privilege, python, powershell]
wp: [B1-K3-W1, P2-K1-W2]
related: [sql-select-basis, sql-insert-update-delete, sql-gebruikers-rollen-rechten, postgresql-rollen-rechten-pg-hba, cia-triad-least-privilege]
status: official
errorcodes: []
source: OWASP Cheat Sheet Series - SQL Injection Prevention | https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html | official | niet live gecontroleerd (2026-12)
---
## Doel

**SQL-injectie (SQLi)** is een veelvoorkomende kwetsbaarheid waarbij gebruikersinvoer rechtstreeks in een SQL-opdracht wordt geplakt. De database ziet daardoor geen gewone tekstwaarde meer, maar voert de invoer uit als onderdeel van de SQL-logica. In dit artikel leer je hoe het probleem ontstaat, hoe **prepared statements** (*geparameteriseerde queries*) het fundamenteel oplossen en welke verdedigingslagen je als beheerder en ontwikkelaar combineert.

## Hoe SQL-injectie ontstaat

Stel dat een webapplicatie een gebruiker zoekt door tekst met string-concatenatie aan een SQL-query te plakken:

```sql danger
-- ONVEILIG voorbeeld (gebruikersinvoer rechtstreeks ingevoegd)
SELECT klant_id, naam FROM klanten WHERE email = '<gebruikersinvoer>';
```

Als iemand in het invoerveld in plaats van een e-mailadres de tekst `' OR '1'='1` invult, ontstaat deze query:

```sql danger
SELECT klant_id, naam FROM klanten WHERE email = '' OR '1'='1';
```

Omdat `'1'='1'` altijd waar is, geeft de database alle rijen uit de tabel `klanten` terug in plaats van nul of een rij. Bij geavanceerdere injecties kunnen aanvallers gegevens uit andere tabellen uitlezen (`UNION SELECT`), gegevens aanpassen of verwijderen.

## De oplossing: prepared statements (geparameteriseerde queries)

Bij een **prepared statement** stuurt de applicatie eerst het SQL-sjabloon met *placeholders* (`%s`, `?` of `@naam`) naar de database en daarna de waarden apart als parameters. De database compileert de structuur van de query vooraf; een parameterwaarde kan daarom **nooit** als SQL-code worden geïnterpreteerd, zelfs niet als er aanhalingstekens of SQL-trefwoorden in staan.

### Voorbeeld in Python (PostgreSQL / SQLite)

```python safe
# FOUT: string-concatenatie of f-string (kwetsbaar voor SQL-injectie)
# cursor.execute(f"SELECT klant_id, naam FROM klanten WHERE email = '{invoer}'")

# GOED: geparameteriseerde query (in psycopg met %s; in sqlite3 met ?)
cursor.execute(
    "SELECT klant_id, naam FROM klanten WHERE email = %s",
    (invoer,)
)
rij = cursor.fetchone()
```

### Voorbeeld in PowerShell (SQL Server via .NET SqlCommand)

```powershell safe
$cmd = $connection.CreateCommand()
$cmd.CommandText = "SELECT KlantId, Naam FROM dbo.Klanten WHERE Email = @Email"

# Parameter expliciet met type toevoegen (veilig)
$param = $cmd.Parameters.Add("@Email", [System.Data.SqlDbType]::NVarChar, 150)
$param.Value = $invoer

$reader = $cmd.ExecuteReader()
```

In PHP werkt hetzelfde principe met **PDO** (schakel geëmuleerde prepares uit zodat de database zelf de parameters scheidt):

```php safe
$pdo->setAttribute(PDO::ATTR_EMULATE_PREPARES, false);
$stmt = $pdo->prepare("SELECT klant_id, naam FROM klanten WHERE email = ?");
$stmt->execute([$invoer]);
$rij = $stmt->fetch();
```

## ORM's en second-order SQL-injectie

- **ORM-frameworks** (zoals Entity Framework, Django ORM of Doctrine) gebruiken standaard geparameteriseerde queries. Let wel op zodra je een *raw SQL*-methode gebruikt: geef ook daar parameters apart mee en bouw geen strings met variabelen.
- **Second-order SQL-injectie**: soms wordt kwaadaardige invoer eerst veilig opgeslagen in de database (bijvoorbeeld als gebruikersnaam), maar later door een ander rapportage- of beheerscript onveilig uit de database gelezen en in een nieuwe SQL-string geplakt. Parameteriseer daarom **elke** query, ook wanneer de waarde uit je eigen database komt.

## Wat je niet kunt parameteriseren: kolom- en tabelnamen

Parameters werken alleen voor **waarden** (zoals in `WHERE`, `VALUES`, `SET`), niet voor SQL-identificatoren zoals tabelnamen, kolomnamen of sorteervolgorde (`ASC`/`DESC`). Als een gebruiker mag kiezen waarop een lijst gesorteerd wordt, gebruik je een **allowlist** (vaste lijst met toegestane waarden):

```python safe
toegestane_kolommen = {"naam": "naam", "datum": "aangemaakt"}
sorteerkolom = toegestane_kolommen.get(gebruiker_keuze, "naam")

# Alleen waarden uit de vaste allowlist komen in de query
query = f"SELECT klant_id, naam FROM klanten ORDER BY {sorteerkolom} ASC"
cursor.execute(query)
```

## Extra verdedigingslagen (Defense in Depth)

| Maatregel | Beschermt tegen / beperkt schade van |
|---|---|
| **Prepared statements** | Primaire verdediging: voorkomt dat invoer als SQL-code draait |
| **Least privilege op DB-account** | Beperkt schade: applicatie-account mag alleen `SELECT`/`INSERT`/`UPDATE` op eigen tabellen, nooit `DROP`, `GRANT` of superuser-acties |
| **Invoervalidatie & allowlists** | Vangt ongeldige typen/lengtes vroeg af en beveiligt dynamische sortering |
| **Foutmeldingen afschermen** | Voorkomt dat aanvallers tabelnamen, kolomnamen en DBMS-versie uit stacktraces halen |
| **ORM correct gebruiken** | Voorkomt handmatige SQL, maar let op bij "raw SQL"-methoden binnen een ORM |

## Voorbeelduitvoer

Verschil in gedrag bij invoer `' OR '1'='1` tegen dezelfde tabel:

```text output
[Kwetsbare string-concatenatie]
Uitgevoerde SQL : SELECT klant_id, naam FROM klanten WHERE email = '' OR '1'='1'
Resultaat       : 1428 rijen teruggegeven (datalek!)

[Prepared statement]
Sjabloon        : SELECT klant_id, naam FROM klanten WHERE email = $1
Parameter $1    : "' OR '1'='1" (behandeld als letterlijke tekst)
Resultaat       : 0 rijen teruggegeven
```

## Veelvoorkomende fouten

- **Alleen aanhalingstekens verwijderen of escapen met een eigen functie** — Zelfgebouwde filters missen vaak randgevallen (zoals numerieke velden zonder quotes of tekensets). Gebruik altijd echte prepared statements van de databasedriver.
- **Een stored procedure gebruiken en daarin toch dynamische SQL samenvoegen** — Een stored procedure beschermt alleen als hij parameters gebruikt; dynamische SQL met string-concatenatie binnen een procedure is nog steeds kwetsbaar.
- **De applicatie laten verbinden als `sa`, `root` of `postgres`** — Als er ergens een lek zit, heeft de aanvaller meteen volledige controle over alle databases op de server.
- **Vergeten dat ook headers, cookies en bestandsnamen gebruikersinvoer zijn** — Behandel alle externe invoer als onbetrouwbaar, niet alleen formuliervelden.

## Controle achteraf

1. Controleer bij code- of scriptreviews of elke SQL-query met variabelen gebruikmaakt van parameters (`%s`, `?`, `@param`) in plaats van string-concatenatie of f-strings.
2. Controleer de rechten van het database-account van de applicatie: heeft het alleen de strikt noodzakelijke rechten op de eigen database?
3. Controleer of ruwe databasefouten alleen naar serverlogs worden geschreven en niet zichtbaar zijn voor eindgebruikers.

---
id: sqlcmd-sql-server-beheer
title: SQL Server beheren vanaf de opdrachtregel met sqlcmd
category: applicaties-databases
subcategory: SQL Server
description: Verbinden met Microsoft SQL Server vanaf de opdrachtregel met sqlcmd, queries en SQL-scripts uitvoeren, back-ups starten en fouten bij TLS-certificaten en authenticatie oplossen.
kind: command
platform: Windows, Linux (SQL Server 2019/2022)
difficulty: gemiddeld
tech: [SQL Server, sqlcmd, T-SQL, PowerShell]
tags: [sqlcmd, sql server, mssql, t-sql, cli, opdrachtregel, databasebeheer, windows authentication, sql authentication, scripts uitvoeren, tls certificaat, poort 1433, automation]
wp: [B1-K2-W1, B1-K2-W2]
related: [sql-backup-restore, sql-gebruikers-rollen-rechten, sql-select-basis, exitcodes-foutafhandeling, test-netconnection]
status: official
errorcodes: []
source: Microsoft Learn - sqlcmd utility | https://learn.microsoft.com/en-us/sql/tools/sqlcmd/sqlcmd-utility | official | niet live gecontroleerd (2026-12)
---
## Doel

`sqlcmd` is het officiële opdrachtregelhulpprogramma van Microsoft om SQL Server te beheren zonder SQL Server Management Studio (SSMS). Je gebruikt `sqlcmd` op Windows Server Core, op Linux-servers met SQL Server, en in PowerShell- of batchscripts voor geautomatiseerde controles, migraties en back-ups.

## Belangrijkste parameters

| Parameter | Betekenis |
|---|---|
| `-S server\instance` | Doelserver en eventueel instancenaam (of `server,poort`, bijv. `srv-sql01,1433`) |
| `-E` | Verbinden met Windows Authentication (huidige aangemelde gebruiker) |
| `-U gebruiker` / `-P wachtwoord` | Verbinden met SQL Server Authentication (zonder `-P` wordt veilig om het wachtwoord gevraagd) |
| `-d databasenaam` | Standaarddatabase voor de sessie selecteren |
| `-Q "query"` | Eenmalige T-SQL-opdracht uitvoeren en direct afsluiten |
| `-i bestand.sql` | Een SQL-scriptbestand uitvoeren |
| `-o uitvoer.txt` | Uitvoer wegschrijven naar een bestand |
| `-C` | Servercertificaat vertrouwen (*Trust Server Certificate*) bij zelfondertekende testcertificaten |
| `-b` | Stoppen bij een SQL-fout en een fout-exitcode teruggeven (belangrijk in scripts) |
| `-v var=waarde` | Scriptingvariabele doorgeven aan het SQL-script (`$(var)`) |

> [!INFO] Nieuwere versies van `sqlcmd` (ODBC 18+ en de Go-versie) schakelen TLS-versleuteling standaard in en controleren het servercertificaat. In een lab- of testomgeving met een zelfondertekend certificaat moet je daarom vaak `-C` meegeven; in productie installeer je liever een geldig CA-certificaat op SQL Server.

## Veelgebruikte commando's

### Verbinding testen en SQL Server-versie opvragen (Windows Authentication)

```powershell safe
sqlcmd -S SRV-SQL01 -E -C -Q "SELECT @@SERVERNAME AS Server, @@VERSION AS Versie;"
```

### Alle databases en hun status bekijken

```powershell safe
sqlcmd -S SRV-SQL01 -E -C -Q "SELECT name, state_desc, recovery_model_desc FROM sys.databases;"
```

### Verbinden met SQL Server Authentication (wachtwoord via prompt)

Laat `-P` weg zodat het wachtwoord niet in je opdrachtgeschiedenis terechtkomt:

```powershell safe
sqlcmd -S 10.20.30.25,1433 -U sa_beheer -d Facturatie -C
```

In een interactieve `sqlcmd`-sessie typ je T-SQL-opdrachten en voer je ze uit door op een nieuwe regel `GO` in te typen. Afsluiten doe je met `EXIT` (of `:EXIT`).

```sql safe
SELECT TOP 5 KlantId, Naam FROM dbo.Klanten;
GO
EXIT
```

### Een SQL-script geautomatiseerd uitvoeren met foutcontrole

Met `-b` stopt `sqlcmd` bij een fout en geeft een exitcode ongelijk aan `0` terug, zodat een geplande taak of CI-pipeline de fout opmerkt.

```powershell change
sqlcmd -S SRV-SQL01 -E -C -d Facturatie -b -i C:\Scripts\onderhoud.sql -o C:\Logs\onderhoud.log
```

### Variabelen doorgeven aan een script met -v

Met `-v` kun je een herbruikbaar SQL-script maken zonder databasenamen of paden hard te coderen. In het script gebruik je `$(Variabelenaam)`.

Inhoud van `C:\Scripts\check-tabel.sql`:

```sql safe
USE [$(DbNaam)];
SELECT COUNT(*) AS AantalRijen FROM dbo.Klanten;
GO
```

Aanroepen vanaf PowerShell met `-v`:

```powershell safe
sqlcmd -S SRV-SQL01 -E -C -b -v DbNaam=Facturatie -i C:\Scripts\check-tabel.sql
```

### Snelle ad-hoc back-up maken via sqlcmd

```powershell change
sqlcmd -S SRV-SQL01 -E -C -b -Q "BACKUP DATABASE [Facturatie] TO DISK = N'D:\SQLBackups\Facturatie_20261201.bak' WITH COMPRESSION, CHECKSUM, INIT;"
```

> [!TIP] Werk je veel in PowerShell-scripts en wil je queryresultaten direct als PowerShell-objecten verwerken (bijv. voor `Export-Csv` of `Where-Object`)? Dan is de cmdlet `Invoke-Sqlcmd` uit de `SqlServer`-PowerShell-module een goed alternatief voor het tekstgebaseerde `sqlcmd`.

## Voorbeelduitvoer

Voorbeelduitvoer van het opvragen van `sys.databases` op een fictieve server `SRV-SQL01`:

```text output
name         state_desc recovery_model_desc
------------ ---------- -------------------
master       ONLINE     SIMPLE
tempdb       ONLINE     SIMPLE
model        ONLINE     FULL
msdb         ONLINE     SIMPLE
Facturatie   ONLINE     FULL

(5 rows affected)
```

## Veelvoorkomende fouten

- **`SSL Provider: The certificate chain was issued by an authority that is not trusted`** — De nieuwe `sqlcmd`-versie vertrouwt het standaard zelfondertekende SQL Server-certificaat niet. Gebruik in testomgevingen `-C`, of configureer in productie een vertrouwd TLS-certificaat.
- **`Named Pipes Provider / TCP Provider: No connection could be made because the target machine actively refused it`** — De SQL Server-service (`MSSQLSERVER`) draait niet, TCP/IP staat uit in SQL Server Configuration Manager, of de Windows Firewall blokkeert TCP-poort 1433 (of UDP 1434 voor SQL Browser bij benoemde instances).
- **`Login failed for user '...'`** — Verkeerd wachtwoord, het account heeft geen login op SQL Server, of SQL Server staat op *Windows Authentication mode* terwijl je met `-U` (SQL Authentication) probeert in te loggen.
- **In interactieve modus gebeurt er niets na Enter** — `sqlcmd` voert een batch pas uit nadat je op een losse regel `GO` typt en op Enter drukt.
- **Script lijkt te slagen maar SQL-fout wordt genegeerd** — Zonder `-b` kan `sqlcmd` met exitcode `0` eindigen ondanks een SQL-fout. Voeg bij automatisering altijd `-b` toe.

## Controle achteraf

1. Controleer in PowerShell direct na het uitvoeren van een script de exitcode via `$LASTEXITCODE` (moet `0` zijn).
2. Inspecteer het uitvoerbestand van `-o` op eventuele waarschuwingen of foutmeldingen (`Msg ..., Level ..., State ...`).
3. Test bij verbindingsproblemen vooraf de netwerkpoort met `Test-NetConnection -ComputerName SRV-SQL01 -Port 1433`.
