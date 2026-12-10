---
id: appdb-pg-idle-in-transaction-timeout
title: Lang openstaande idle in transaction-sessies opsporen en begrenzen in PostgreSQL
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je langdurige idle in transaction-sessies in PostgreSQL opspoort, beëindigt en structureel begrenst met timeout-parameters om lock-opstopping en table bloat te voorkomen.
kind: troubleshooting
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, pg_stat_activity, postgresql.conf]
tags: [postgresql, idle-in-transaction, locks, autovacuum, table-bloat, timeout, pg_stat_activity, troubleshooting]
wp: [B1-K3-W2, P2-K1-W3]
related: [postgresql-locks-pg-locks-pg-stat-activity-diagnose, postgresql-blokkerende-sessies-diagnose, postgresql-vacuum-autovacuum-onderhoud]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/runtime-config-client.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een sessie met de status `idle in transaction` heeft een transactie gestart met `BEGIN`, maar voert geen queries meer uit en sluit de transactie niet af met `COMMIT` of `ROLLBACK`. Zulke achtergebleven sessies houden locks vast, blokkeren schemawijzigingen en verhinderen dat `VACUUM` verouderde rijversies (dead tuples) opruimt. Met gerichte diagnose en timeout-instellingen bescherm je de beschikbaarheid en opslagruimte van de database.

## Werking en kernbegrippen

Zolang een transactie openstaat, houdt PostgreSQL een transactie-snapshot en eventuele tabel- of rij-locks actief. Autovacuum kan geen dead tuples verwijderen die jonger zijn dan de oudste openstaande transactie in het hele cluster. Een enkele vergeten transactie in een applicatie of interactieve `psql`-sessie kan daardoor leiden tot groeiende tabellen (bloat), trage queries en uiteindelijk een `transaction ID wraparound`-waarschuwing.

| Parameter | Context | Richtwaarde | Effect |
| --- | --- | --- | --- |
| `idle_in_transaction_session_timeout` | `user` | `60s` tot `5min` | Breekt sessies af die te lang niets doen binnen een open transactie |
| `idle_session_timeout` | `user` | `15min` tot `30min` | Sluit volledig inactieve verbindingen buiten een transactie (PostgreSQL 14+) |
| `transaction_timeout` | `user` | `10min` (optioneel) | Begrenst de totale duur van elke transactie inclusief actieve queries (PostgreSQL 17+) |
| `lock_timeout` | `user` | `5s` tot `30s` | Voorkomt dat nieuwe queries eindeloos wachten op een geblokkeerde lock |
| `statement_timeout` | `user` | `30s` tot `2min` | Breekt individuele traag lopende statements af |

## Configuratie en commando's

Spoor eerst alle sessies op die langer dan een minuut in de status `idle in transaction` staan, inclusief de laatst uitgevoerde query en de client-informatie.

```sql safe
SELECT
  pid,
  usename,
  application_name,
  client_addr,
  state,
  now() - xact_start AS xact_duration,
  now() - state_change AS idle_duration,
  left(query, 80) AS last_query
FROM pg_stat_activity
WHERE state IN ('idle in transaction', 'idle in transaction (aborted)')
  AND now() - state_change > interval '1 minute'
ORDER BY state_change ASC;
```

Beëindig een specifieke problematische sessie veilig door de backendverbinding te verbreken (dit voert automatisch een rollback uit van de open transactie).

```sql admin
SELECT pg_terminate_backend(48219);
```

Stel `idle_in_transaction_session_timeout` structureel in op clusterniveau of specifiek voor de applicatierol, zodat batch- of migratierollen eventueel een andere grens kunnen krijgen.

```sql admin
ALTER SYSTEM SET idle_in_transaction_session_timeout = '5min';
SELECT pg_reload_conf();

-- Optioneel: strengere limiet voor de standaard applicatierol
ALTER ROLE example_app_user SET idle_in_transaction_session_timeout = '60s';
```

## Voorbeeld

Wanneer een sessie de ingestelde limiet overschrijdt, verbreekt PostgreSQL de verbinding en verschijnt de volgende melding in de serverlog en bij de client:

```text output
2026-12-08 10:42:17.304 CET [48219] example_app_user@orders_db FATAL:  terminating connection due to idle-in-transaction timeout
2026-12-08 10:42:17.305 CET [48219] example_app_user@orders_db LOG:  disconnection: session time: 0:06:12.441 user=example_app_user database=orders_db host=10.20.4.15 port=51842
```

De applicatie krijgt een foutmelding bij het volgende verzoek op die verbinding en de connection pool opent automatisch een schone nieuwe sessie.

## Veelvoorkomende fouten

- `pg_cancel_backend()` gebruiken in plaats van `pg_terminate_backend()`: bij een `idle in transaction`-sessie draait er geen actief statement, waardoor `pg_cancel_backend()` geen effect heeft.
- De timeout op clusterniveau extreem laag zetten (bijvoorbeeld `5s`), waardoor legitieme interactieve beheeracties of langzame externe API-aanroepen binnen een transactie onbedoeld afbreken.
- Geen foutafhandeling in de applicatie of ORM voor een verbroken transactie, waardoor een foutmelding leidt tot een `idle in transaction (aborted)`-sessie zonder `ROLLBACK`.
- Vergeten dat rol-specifieke instellingen (`ALTER ROLE ... SET`) pas gelden voor nieuwe verbindingen en bestaande sessies niet direct aanpassen.

## Controle achteraf

Controleer de actieve configuratie op clusterniveau en per rol, en verifieer dat er geen oude `idle in transaction`-sessies meer openstaan.

```sql safe
SHOW idle_in_transaction_session_timeout;

SELECT rolname, rolconfig
FROM pg_roles
WHERE rolconfig IS NOT NULL;

SELECT count(*) AS open_idle_in_xact
FROM pg_stat_activity
WHERE state LIKE 'idle in transaction%';
```

---
id: appdb-pg-pgaudit-compliance-logging
title: SQL-auditing per sessie en object inrichten in PostgreSQL met pgaudit
category: applicaties-databases
subcategory: PostgreSQL
description: Beschrijft hoe je de PostgreSQL-extensie pgaudit installeert en configureert voor gedetailleerde sessie- en object-auditing ten behoeve van compliance en beveiligingsonderzoek.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, pgaudit, postgresql.conf]
tags: [postgresql, pgaudit, auditing, compliance, logging, security, ddl, dml]
wp: [P2-K1-W3, B1-K2-W2]
related: [postgresql-rollen-rechten-pg-hba, appdb-pg-default-privileges-schema-rechten, appdb-pg-ssl-clientcert-pg-ident]
status: practice
errorcodes: []
source: pgAudit Documentation | https://github.com/pgaudit/pgaudit | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De standaard parameter `log_statement` in PostgreSQL is grofmazig en kan bijvoorbeeld niet selectief alleen wijzigingen op één gevoelige tabel vastleggen. Met de extensie `pgaudit` richt je gedetailleerde auditlogging in op sessieniveau (welke typen SQL-statements worden gelogd) en op objectniveau (toegang tot specifieke tabellen of kolommen), zoals vaak vereist voor ISO 27001, NEN 7510 of AVG-audits.

## Werking en kernbegrippen

`pgaudit` haakt als gedeelde bibliotheek in op het PostgreSQL-uitvoeringsproces en schrijft gestructureerde auditregels met het voorvoegsel `AUDIT:` naar de standaard PostgreSQL-log. Je kunt twee modi afzonderlijk of gecombineerd inzetten:

- **Session Audit Logging**: logt alle statements van opgegeven klassen (`DDL`, `ROLE`, `WRITE`, `READ`, enzovoort) voor alle gebruikers of specifieke rollen.
- **Object Audit Logging**: logt alleen acties op objecten waarop een speciale auditrol expliciet rechten (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) heeft gekregen.

| Parameter | Voorbeeldwaarde | Functie |
| --- | --- | --- |
| `shared_preload_libraries` | `'pgaudit'` | Laadt de extensie bij het starten van de PostgreSQL-service |
| `pgaudit.log` | `'ddl, role'` | Bepaalt welke statementklassen via sessie-auditing worden gelogd |
| `pgaudit.role` | `'auditor'` | Wijst de rol aan die object-auditing stuurt via reguliere `GRANT`-rechten |
| `pgaudit.log_catalog` | `'off'` | Onderdrukt ruis van interne queries op `pg_catalog`-systeemtabellen |
| `pgaudit.log_parameter` | `'on'` | Logt ook de waarden van bind-parameters (let op privacygevoelige data) |
| `pgaudit.log_relation` | `'on'` | Schrijft per geraadpleegde tabel of view een aparte auditregel |

## Configuratie en commando's

Installeer op Debian of Ubuntu eerst het pakket dat overeenkomt met jouw PostgreSQL-versie (bijvoorbeeld versie 16).

```bash change
sudo apt-get update
sudo apt-get install -y postgresql-16-pgaudit
```

Voeg `pgaudit` toe aan `shared_preload_libraries` in `postgresql.conf` en herstart PostgreSQL.

```ini change
# Fragment in postgresql.conf
shared_preload_libraries = 'pgaudit'
pgaudit.log = 'ddl, role'
pgaudit.log_catalog = off
pgaudit.log_client = off
pgaudit.log_level = log
```

```bash change
sudo systemctl restart postgresql
```

Activeer de extensie in de gewenste database en configureer object-auditing voor een gevoelige tabel via een speciale auditrol zonder inlogrechten.

```sql admin
CREATE EXTENSION IF NOT EXISTS pgaudit;

CREATE ROLE auditor NOLOGIN;
ALTER SYSTEM SET pgaudit.role = 'auditor';
SELECT pg_reload_conf();

-- Log alleen SELECT, UPDATE en DELETE op de tabel klantgegevens
GRANT SELECT, UPDATE, DELETE ON TABLE public.klantgegevens TO auditor;
```

## Voorbeeld

Na een `SELECT` op `public.klantgegevens` en een `ALTER TABLE`-commando verschijnen gestructureerde CSV-achtige auditregels in de PostgreSQL-log:

```text output
2026-12-08 11:14:02.811 CET [29104] app_portal@crm_db LOG:  AUDIT: OBJECT,1,1,READ,SELECT,TABLE,public.klantgegevens,"SELECT id, naam FROM public.klantgegevens WHERE id = 42;",<not logged>
2026-12-08 11:15:40.092 CET [29188] dba_admin@crm_db LOG:  AUDIT: SESSION,2,1,DDL,ALTER TABLE,TABLE,public.klantgegevens,"ALTER TABLE public.klantgegevens ADD COLUMN status text;",<not logged>
```

Elke regel toont het audittype (`OBJECT` of `SESSION`), statement- en substatementnummer, klasse, commando, objecttype, objectnaam en het uitgevoerde SQL-statement.

## Veelvoorkomende fouten

- `pgaudit.log = 'all'` aanzetten op een drukke productiedatabase, waardoor de schijf binnen korte tijd volloopt met miljoenen `SELECT`-regels en de I/O-prestaties instorten.
- Vergeten `pgaudit` op te nemen in `shared_preload_libraries` en alleen `CREATE EXTENSION pgaudit;` uitvoeren: zonder preload wordt object- en sessie-auditing niet volledig actief.
- `pgaudit.log_catalog` op `on` laten staan, waardoor GUI-tools en `psql` enorme hoeveelheden irrelevante auditregels op `pg_catalog` genereren.
- De rol in `pgaudit.role` per ongeluk toekennen aan reguliere gebruikers via `GRANT auditor TO ...`: de auditrol dient uitsluitend als markering voor object-auditing, niet voor toegangsbeheer.

## Controle achteraf

Verifieer dat de bibliotheek geladen is, de extensie actief is en alle `pgaudit`-parameters de juiste waarde hebben.

```sql safe
SHOW shared_preload_libraries;

SELECT extname, extversion
FROM pg_extension
WHERE extname = 'pgaudit';

SELECT name, setting
FROM pg_settings
WHERE name LIKE 'pgaudit.%'
ORDER BY name;
```

---
id: appdb-pg-ssl-clientcert-pg-ident
title: Certificaatgebaseerde authenticatie en gebruikersmapping met pg_ident.conf in PostgreSQL
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je wederzijdse TLS-authenticatie (mTLS) met clientcertificaten en gebruikersmapping via pg_ident.conf inricht in PostgreSQL.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, TLS, pg_hba.conf, pg_ident.conf]
tags: [postgresql, tls, mtls, clientcert, pg_hba, pg_ident, authenticatie, security]
wp: [P2-K1-W3, B1-K2-W2]
related: [database-connection-tls-sslmode-verify-full, postgresql-pg-hba-scram-sha-256-verificatie, postgresql-rollen-rechten-pg-hba]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/auth-cert.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wachtwoordauthenticatie vormt een risico wanneer applicatiesecrets lekken of onregelmatig geroteerd worden. Met certificaatgebaseerde authenticatie (mTLS) verifieert PostgreSQL een door jouw eigen Certificate Authority (CA) ondertekend clientcertificaat. Via `pg_ident.conf` koppel je de Common Name (CN) uit het certificaat veilig aan een bestaande databaserol.

## Werking en kernbegrippen

Bij `hostssl`-regels in `pg_hba.conf` kan PostgreSQL een geldig clientcertificaat afdwingen. De authenticatiemethode `cert` vertrouwt volledig op het clientcertificaat zonder wachtwoord. Wil je zowel een geldig certificaat als een wachtwoord eisen (twee-factorauthenticatie voor services of beheerders), dan gebruik je `scram-sha-256` in combinatie met de optie `clientcert=verify-full`.

| Onderdeel | Bestand | Functie |
| --- | --- | --- |
| `ssl = on` | `postgresql.conf` | Schakelt TLS-ondersteuning op de server in |
| `ssl_ca_file` | `postgresql.conf` | Pad naar het vertrouwde CA-certificaat waarmee clientcertificaten zijn ondertekend |
| `hostssl ... cert` | `pg_hba.conf` | Accepteert alleen TLS-verbindingen met geldig clientcertificaat |
| `map=<naam>` | `pg_hba.conf` | Koppelt de regel aan een mapping-tabel in `pg_ident.conf` |
| `clientcert=verify-full` | `pg_hba.conf` | Controleert zowel de CA-keten als overeenkomst tussen CN en databaserol |
| `mapname system-user pg-user` | `pg_ident.conf` | Vertaalt de certificaat-CN (eventueel met regex) naar een PostgreSQL-rol |

## Configuratie en commando's

Stel eerst de TLS-bestanden in `postgresql.conf` in. Zorg dat de privésleutel van de server (`server.key`) eigendom is van gebruiker `postgres` met bestandsrechten `0600`.

```ini change
# Fragment in postgresql.conf
ssl = on
ssl_cert_file = '/etc/postgresql/16/main/certs/server.crt'
ssl_key_file = '/etc/postgresql/16/main/certs/server.key'
ssl_ca_file = '/etc/postgresql/16/main/certs/root-ca.crt'
ssl_min_protocol_version = 'TLSv1.3'
```

Definieer een mapping in `pg_ident.conf` zodat een certificaat met CN `svc-billing.intern.example` mag inloggen als de databaserol `example_app_user`.

```ini change
# Fragment in pg_ident.conf
# MAPNAME       SYSTEM-USERNAME                 PG-USERNAME
cert_app_map    svc-billing.intern.example      example_app_user
cert_app_map    /^dba-([a-z]+)\.intern\.example$ dba_admin
```

Voeg daarna een `hostssl`-regel toe aan `pg_hba.conf` en herlaad de configuratie.

```ini change
# Fragment in pg_hba.conf
# TYPE   DATABASE    USER               ADDRESS          METHOD  OPTIONS
hostssl  billing_db  example_app_user   10.20.0.0/16     cert    map=cert_app_map
hostssl  all         dba_admin          10.30.10.0/24    scram-sha-256 clientcert=verify-full map=cert_app_map
```

```sql admin
SELECT pg_reload_conf();
```

Test de verbinding vanaf een client met `psql` en geef het clientcertificaat, de privésleutel en het CA-certificaat mee.

```bash safe
psql "host=db01.intern.example port=5432 dbname=billing_db user=example_app_user sslmode=verify-full sslrootcert=/etc/ssl/certs/root-ca.crt sslcert=/etc/ssl/certs/svc-billing.crt sslkey=/etc/ssl/private/svc-billing.key" -c "SELECT current_user, inet_client_addr();"
```

## Voorbeeld

Na een geslaagde mTLS-verbinding bevestigt `pg_stat_ssl` dat de sessie versleuteld is en welk clientcertificaat is gevalideerd:

```text output
 pid  | ssl | version |         cipher         | client_dn
------+-----+---------+------------------------+---------------------------------
 7412 | t   | TLSv1.3 | TLS_AES_256_GCM_SHA384 | CN=svc-billing.intern.example
```

## Veelvoorkomende fouten

- De verkeerde bestandsrechten op `server.key` of de client-privésleutel (`0644` in plaats van `0600`), waardoor PostgreSQL of `libpq` de sleutel weigert te laden.
- Een bredere `host`-regel met `scram-sha-256` hoger in `pg_hba.conf` laten staan: PostgreSQL kiest altijd de eerste passende regel van boven naar beneden.
- Vergeten om verlopen clientcertificaten tijdig te vernieuwen, wat direct tot verbindingsfouten leidt zodra de vervaldatum is gepasseerd.
- Een reguliere expressie in `pg_ident.conf` schrijven zonder `^` en `$` ankers, waardoor onbedoeld deelovereenkomsten worden geaccepteerd.

## Controle achteraf

Controleer op syntaxfouten in `pg_hba.conf` en `pg_ident.conf` en verifieer actieve TLS-sessies via de systeemviews.

```sql safe
SELECT line_number, type, database, user_name, auth_method, error
FROM pg_hba_file_rules
WHERE error IS NOT NULL;

SELECT line_number, map_name, sys_name, pg_username, error
FROM pg_ident_file_mappings
WHERE error IS NOT NULL;

SELECT s.pid, a.usename, s.ssl, s.version, s.client_dn
FROM pg_stat_ssl s
JOIN pg_stat_activity a ON a.pid = s.pid
WHERE a.usename IS NOT NULL;
```

---
id: appdb-pg-default-privileges-schema-rechten
title: PostgreSQL ALTER DEFAULT PRIVILEGES correct instellen zodat nieuwe tabellen direct juiste rechten krijgen
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe ALTER DEFAULT PRIVILEGES in PostgreSQL werkt, waarom de optie FOR ROLE essentieel is en hoe je toegangsrechten op toekomstige tabellen en sequences automatiseert.
kind: procedure
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, SQL, RBAC]
tags: [postgresql, rechten, privileges, default-privileges, rollen, schema, beveiliging, rbac]
wp: [B1-K2-W2, P2-K1-W3]
related: [postgresql-rollen-rechten-pg-hba, appdb-pg-pgaudit-compliance-logging, postgresql-psql-basis]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/sql-alterdefaultprivileges.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een migratietool of beheerder een nieuwe tabel aanmaakt in PostgreSQL, heeft een applicatie- of leesrol daar standaard geen rechten op, zelfs als je eerder `GRANT SELECT ON ALL TABLES IN SCHEMA` hebt uitgevoerd. Met `ALTER DEFAULT PRIVILEGES` zorg je dat nieuwe tabellen, views en sequences automatisch de juiste rechten krijgen zonder handmatige herstelacties na elke release.

## Werking en kernbegrippen

Een veelvoorkomend misverstand is dat `ALTER DEFAULT PRIVILEGES` geldt voor alle gebruikers in een schema. In werkelijkheid is een default privilege altijd gekoppeld aan de **maker (owner)** van het toekomstige object. Als je `ALTER DEFAULT PRIVILEGES` uitvoert als `postgres`, maar je CI/CD-migraties draaien onder de rol `app_migrator`, dan hebben die standaardrechten geen enkel effect op tabellen die `app_migrator` aanmaakt. Gebruik daarom altijd expliciet `FOR ROLE <maker_rol>`.

| Commando | Werking op bestaande objecten | Werking op toekomstige objecten |
| --- | --- | --- |
| `GRANT USAGE ON SCHEMA app TO ...` | Nodig om objecten in het schema te kunnen benaderen | Blijft geldig zolang het schema bestaat |
| `GRANT SELECT ON ALL TABLES IN SCHEMA app TO ...` | Geldt direct voor alle nu bestaande tabellen | Geen effect op nieuw aangemaakte tabellen |
| `ALTER DEFAULT PRIVILEGES FOR ROLE ... IN SCHEMA app GRANT ...` | Geen effect op al bestaande tabellen | Automatisch toegepast op elk nieuw object gemaakt door de opgegeven rol |
| `REVOKE CREATE ON SCHEMA public FROM PUBLIC` | Voorkomt dat willekeurige rollen objecten in `public` aanmaken | Standaard sinds PostgreSQL 15, aanbevolen op oudere versies |

## Configuratie en commando's

Richt een overzichtelijke rolstructuur in met aparte rollen voor migraties (eigenaar van objecten), de applicatie (lezen en schrijven) en rapportage (alleen lezen).

```sql admin
-- Rollen aanmaken
CREATE ROLE app_migrator LOGIN PASSWORD '<sterk-migratie-wachtwoord>';
CREATE ROLE app_rw NOLOGIN;
CREATE ROLE app_ro NOLOGIN;
CREATE ROLE example_app_user LOGIN PASSWORD '<sterk-app-wachtwoord>';
CREATE ROLE report_user LOGIN PASSWORD '<sterk-report-wachtwoord>';

GRANT app_rw TO example_app_user;
GRANT app_ro TO report_user;

-- Schema aanmaken met de migratierol als eigenaar
CREATE SCHEMA IF NOT EXISTS app AUTHORIZATION app_migrator;

-- Basisrechten op het schema en bestaande objecten
GRANT USAGE ON SCHEMA app TO app_rw, app_ro;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA app TO app_rw;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA app TO app_rw;
GRANT SELECT ON ALL TABLES IN SCHEMA app TO app_ro;

-- Standaardrechten voor alle toekomstige objecten aangemaakt door app_migrator
ALTER DEFAULT PRIVILEGES FOR ROLE app_migrator IN SCHEMA app
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_rw;

ALTER DEFAULT PRIVILEGES FOR ROLE app_migrator IN SCHEMA app
  GRANT USAGE, SELECT ON SEQUENCES TO app_rw;

ALTER DEFAULT PRIVILEGES FOR ROLE app_migrator IN SCHEMA app
  GRANT SELECT ON TABLES TO app_ro;
```

## Voorbeeld

Met het `psql`-metacommand `\ddp` bekijk je alle ingestelde default privileges in de huidige database:

```text output
               Default access privileges
    Owner     | Schema |   Type   |  Access privileges
--------------+--------+----------+---------------------
 app_migrator | app    | sequence | app_rw=rwU/app_migrator
 app_migrator | app    | table    | app_ro=r/app_migrator
              |        |          | app_rw=arwd/app_migrator
(2 rows)
```

In de kolom `Access privileges` betekent `r` = SELECT, `a` = INSERT, `w` = UPDATE, `d` = DELETE en `U` = USAGE. Elke nieuwe tabel die `app_migrator` in schema `app` aanmaakt, krijgt deze rechten direct mee.

## Veelvoorkomende fouten

- `FOR ROLE <maker_rol>` weglaten, waardoor de regel geldt voor `postgres` in plaats van de migratierol die daadwerkelijk `CREATE TABLE` uitvoert.
- Vergeten om ook `ON SEQUENCES` rechten toe te kennen aan de schrijfrol: `INSERT`-statements op tabellen met `SERIAL` of `IDENTITY`-kolommen falen dan met `permission denied for sequence`.
- Alleen `ALTER DEFAULT PRIVILEGES` uitvoeren zonder `GRANT ... ON ALL TABLES`, waardoor nieuw aangemaakte tabellen wel werken maar bestaande tabellen onbereikbaar blijven.
- Geen `GRANT USAGE ON SCHEMA` geven, waardoor PostgreSQL zelfs met tabelrechten `permission denied for schema app` teruggeeft.

## Controle achteraf

Test het resultaat door als `app_migrator` een testtabel aan te maken en direct als `example_app_user` te controleren of lezen en schrijven werken.

```sql safe
SELECT
  pg_get_userbyid(d.defaclrole) AS owner_role,
  n.nspname AS schema_name,
  d.defaclobjtype AS object_type,
  d.defaclacl AS default_privileges
FROM pg_default_acl d
LEFT JOIN pg_namespace n ON n.oid = d.defaclnamespace
ORDER BY owner_role, schema_name;
```

---
id: appdb-pg-explain-analyze-buffers-lezen
title: PostgreSQL EXPLAIN (ANALYZE, BUFFERS) interpreteren voor Seq Scan, Index Only Scan en Hash Join
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je uitvoeringsplannen van PostgreSQL leest met EXPLAIN (ANALYZE, BUFFERS) om trage scans, slechte rij-schattingen en overmatig schijf-I/O gericht op te sporen.
kind: reference
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, EXPLAIN, Query Planner]
tags: [postgresql, explain, analyze, buffers, query-tuning, index, hash-join, performance]
wp: [B1-K3-W2, P2-K1-W3]
related: [sql-explain-query-performance, postgresql-pg-stat-statements-trage-queries, appdb-pg-parallel-query-workers-tuning]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/using-explain.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een trage query los je niet op door willekeurig indexen toe te voegen, maar door eerst het daadwerkelijke uitvoeringsplan te analyseren. Met `EXPLAIN (ANALYZE, BUFFERS)` laat PostgreSQL niet alleen zien wat de planner verwachtte, maar ook hoe lang elke stap echt duurde, hoeveel rijen er daadwerkelijk werden verwerkt en hoeveel 8 KB-datablokken uit het geheugen of vanaf schijf moesten worden gelezen.

## Werking en kernbegrippen

Lees een uitvoeringsplan altijd van binnen naar buiten (diepst ingesprongen knopen eerst) en vergelijk `rows=` (schatting van de planner) met `actual rows=` (werkelijkheid). Grote afwijkingen wijzen vaak op verouderde tabelstatistieken (`ANALYZE`) of gecorreleerde kolommen. Let bij `loops=` altijd op dat `actual time` en `actual rows` gemiddelden **per loop** zijn.

| Plan-onderdeel | Betekenis | Waarop letten |
| --- | --- | --- |
| `Seq Scan` | Leest de volledige tabel blok voor blok | Efficiënt bij kleine tabellen of hoge fractie rijen; traag bij selectieve filters op grote tabellen |
| `Index Scan` | Zoekt sleutels in de index en haalt rijen op uit de tabel (heap) | Kan duur worden bij veel willekeurige heap-fetches |
| `Index Only Scan` | Beantwoordt de query volledig uit de index zonder heap-toegang | Controleer `Heap Fetches`: hoog aantal betekent achterstallige `VACUUM` (visibility map) |
| `Hash Join` | Bouwt een hashtabel van de kleinste dataset en scant de andere | Let op `Batches > 1`: de hashtabel paste niet in `work_mem` en week uit naar schijf |
| `Buffers: shared hit` | Aantal 8 KB-blokken gevonden in `shared_buffers` (geheugen) | Hoge `hit`-aantallen duiden toch op veel werk als duizenden onnodige blokken worden gelezen |
| `Buffers: shared read` | Aantal 8 KB-blokken gelezen via het OS (cache of fysieke schijf) | Hoge `read`-aantallen verklaren vaak hoge latency |

## Configuratie en commando's

Voer een leesquery uit met `ANALYZE` en `BUFFERS`. Voor een `UPDATE` of `DELETE` die je niet definitief wilt doorvoeren, wikkel je het commando altijd in een transactie met `ROLLBACK`.

```sql safe
EXPLAIN (ANALYZE, BUFFERS, TIMING)
SELECT o.order_id, o.order_date, c.customer_name
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
WHERE o.status = 'OPEN'
  AND o.order_date >= current_date - interval '30 days';
```

Test een schrijvende query veilig zonder dat de wijziging bewaard blijft:

```sql admin
BEGIN;

EXPLAIN (ANALYZE, BUFFERS)
UPDATE orders
SET status = 'ARCHIVED'
WHERE order_date < '2024-01-01';

ROLLBACK;
```

Werk verouderde statistieken bij wanneer de geschatte rijen sterk afwijken van de werkelijke rijen:

```sql admin
ANALYZE orders;
```

## Voorbeeld

Onderstaande uitvoer toont een `Hash Join` met een `Index Only Scan` op `customers` en een `Index Scan` op `orders`:

```text output
Hash Join  (cost=18.45..412.90 rows=1250 width=44) (actual time=1.102..6.845 rows=1284 loops=1)
  Hash Cond: (o.customer_id = c.customer_id)
  Buffers: shared hit=1142 read=18
  ->  Index Scan using idx_orders_status_date on orders o  (cost=0.43..368.10 rows=1250 width=20) (actual time=0.048..4.912 rows=1284 loops=1)
        Index Cond: ((status = 'OPEN'::text) AND (order_date >= (CURRENT_DATE - '30 days'::interval)))
        Buffers: shared hit=1098 read=18
  ->  Hash  (cost=12.50..12.50 rows=442 width=32) (actual time=1.031..1.032 rows=442 loops=1)
        Buckets: 1024  Batches: 1  Memory Usage: 36kB
        Buffers: shared hit=44
        ->  Index Only Scan using idx_customers_id_name on customers c  (cost=0.28..12.50 rows=442 width=32) (actual time=0.022..0.614 rows=442 loops=1)
              Heap Fetches: 0
              Buffers: shared hit=44
Planning Time: 0.412 ms
Execution Time: 7.108 ms
```

De schatting (`rows=1250`) ligt dicht bij de werkelijkheid (`1284`), `Batches: 1` laat zien dat de hash in het geheugen bleef en `Heap Fetches: 0` bevestigt dat de `Index Only Scan` optimaal werkte.

## Veelvoorkomende fouten

- `EXPLAIN ANALYZE` draaien op een `DELETE` of `UPDATE` zonder `BEGIN ... ROLLBACK`, waardoor productiedata daadwerkelijk wordt gewijzigd of verwijderd.
- Alleen naar `Execution Time` kijken en `BUFFERS` weglaten: een query die nu snel is uit cache kan bij een koude cache extreem traag zijn als hij honderdduizenden blokken aanraakt.
- `rows` en `time` bij een knoop met `loops=5000` direct lezen zonder te vermenigvuldigen met het aantal loops.
- Een `Seq Scan` direct als fout bestempelen bij kleine tabellen (bijvoorbeeld 500 rijen), waar een sequentiële scan sneller is dan een index-lookup.

## Controle achteraf

Controleer wanneer een tabel voor het laatst is geanalyseerd en of autovacuum de statistieken actueel houdt.

```sql safe
SELECT
  relname,
  n_live_tup,
  n_dead_tup,
  last_vacuum,
  last_autovacuum,
  last_analyze,
  last_autoanalyze
FROM pg_stat_user_tables
WHERE relname IN ('orders', 'customers');
```

---
id: appdb-pg-parallel-query-workers-tuning
title: PostgreSQL parallelle queries afstemmen met max_parallel_workers_per_gather en kostenparameters
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe parallelle query-uitvoering in PostgreSQL werkt en hoe je het aantal worker-processen en kostenparameters veilig afstemt op OLTP- en rapportagebelasting.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, Parallel Query, postgresql.conf]
tags: [postgresql, parallel-query, workers, tuning, performance, cpu, work_mem, gather]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-pg-explain-analyze-buffers-lezen, postgresql-pg-stat-statements-trage-queries, appdb-pg-pg-stat-io-prestaties-16]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/parallel-query.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor grote scans, aggregaties en joins kan PostgreSQL meerdere CPU-cores tegelijk inzetten via parallelle query-uitvoering. Verkeerd afgestemde instellingen kunnen echter CPU-verzadiging veroorzaken op drukke OLTP-servers of er juist voor zorgen dat zware rapportagequeries onnodig op één core blijven hangen. Door de worker-limieten en kostenparameters gericht in te stellen benut je hardware efficiënt.

## Werking en kernbegrippen

Wanneer de planner inschat dat parallellisme sneller is, plaatst hij een `Gather`- of `Gather Merge`-knoop in het uitvoeringsplan. De hoofdverbinding (leader) vraagt parallelle background workers aan uit de gedeelde pool (`max_parallel_workers`). Elke worker krijgt een eigen stuk `work_mem` voor sorteren en hashen; houd daar dus rekening mee bij de geheugenplanning.

| Parameter | Context | Richtwaarde | Betekenis |
| --- | --- | --- | --- |
| `max_worker_processes` | `postmaster` | Aantal vCPU's (min. 8) | Totaal aantal achtergrondprocessen inclusief parallelle workers en logical replication |
| `max_parallel_workers` | `user` | 50% tot 75% van vCPU's | Maximaal aantal actieve parallelle query-workers op het hele cluster tegelijk |
| `max_parallel_workers_per_gather` | `user` | `2` (OLTP) tot `4` (OLAP) | Maximaal aantal extra workers per `Gather`-knoop in één query |
| `max_parallel_maintenance_workers` | `user` | `2` tot `4` | Maximaal aantal workers voor `CREATE INDEX` en `VACUUM` |
| `min_parallel_table_scan_size` | `user` | `8MB` (standaard) | Minimale tabelgrootte voordat PostgreSQL een parallelle scan overweegt |
| `parallel_tuple_cost` / `parallel_setup_cost` | `user` | `0.1` / `1000` | Kostenmodel voor het starten van workers en overdragen van rijen naar de leader |

## Configuratie en commando's

Bekijk eerst de huidige parallel-instellingen in het cluster.

```sql safe
SELECT name, setting, unit, context
FROM pg_settings
WHERE name IN (
  'max_worker_processes',
  'max_parallel_workers',
  'max_parallel_workers_per_gather',
  'max_parallel_maintenance_workers',
  'min_parallel_table_scan_size',
  'parallel_setup_cost',
  'parallel_tuple_cost'
)
ORDER BY name;
```

Stem de parameters af voor een server met 8 vCPU's en gemengde OLTP/rapportagebelasting. Alleen `max_worker_processes` vereist een herstart; de overige parameters worden direct actief na `pg_reload_conf()`.

```sql admin
ALTER SYSTEM SET max_worker_processes = '12';
ALTER SYSTEM SET max_parallel_workers = '6';
ALTER SYSTEM SET max_parallel_workers_per_gather = '2';
ALTER SYSTEM SET max_parallel_maintenance_workers = '4';
SELECT pg_reload_conf();
```

Voor een specifieke rapportagerol kun je per sessie of rol meer workers toestaan zonder het OLTP-verkeer te belasten:

```sql admin
ALTER ROLE report_user SET max_parallel_workers_per_gather = '4';
```

Test vervolgens het effect in een sessie met `EXPLAIN (ANALYZE, BUFFERS)`:

```sql safe
EXPLAIN (ANALYZE, BUFFERS)
SELECT date_trunc('month', order_date) AS maand, count(*), sum(amount)
FROM orders_archive
GROUP BY 1;
```

## Voorbeeld

In het uitvoeringsplan zie je zowel het geplande aantal workers (`Workers Planned`) als het daadwerkelijk toegewezen aantal (`Workers Launched`):

```text output
Finalize GroupAggregate  (cost=98421.10..98425.60 rows=24 width=48) (actual time=312.405..313.112 rows=24 loops=1)
  ->  Gather Merge  (cost=98421.10..98425.12 rows=48 width=48) (actual time=312.391..313.040 rows=72 loops=1)
        Workers Planned: 2
        Workers Launched: 2
        ->  Partial HashAggregate  (cost=97421.08..97421.56 rows=24 width=48) (actual time=298.110..298.122 rows=24 loops=3)
              ->  Parallel Seq Scan on orders_archive  (cost=0.00..78120.40 rows=2573424 width=14) (actual time=0.032..142.885 rows=2058739 loops=3)
Execution Time: 314.018 ms
```

Wanneer `Workers Launched` lager is dan `Workers Planned`, was de globale pool (`max_parallel_workers`) op dat moment volledig bezet door andere queries.

## Veelvoorkomende fouten

- `max_parallel_workers_per_gather` verhogen op een OLTP-server met honderden gelijktijdige korte queries, wat leidt tot context-switching en hogere CPU-load.
- `max_parallel_workers` hoger instellen dan `max_worker_processes`, waardoor PostgreSQL het aantal parallelle workers stilzwijgend aftopt op de beschikbare background workers.
- Eigen SQL- of PL/pgSQL-functies zonder `PARALLEL SAFE` markeren: PostgreSQL schakelt parallellisme uit voor elke query die een `PARALLEL UNSAFE` functie aanroept.
- Geheugengebruik onderschatten: 1 leader + 4 workers kunnen bij een complexe query elk afzonderlijk `work_mem` alloceren per sorteer- of hash-operatie.

## Controle achteraf

Controleer tijdens belasting hoeveel parallelle workers actief zijn en of er sprake is van worker-tekort.

```sql safe
SELECT
  backend_type,
  state,
  count(*) AS aantallen
FROM pg_stat_activity
WHERE backend_type IN ('client backend', 'parallel worker')
GROUP BY backend_type, state
ORDER BY backend_type, state;
```

---
id: appdb-pg-toast-grote-waarden-opslag
title: PostgreSQL TOAST (The Oversized-Attribute Storage Technique) begrijpen bij grote JSONB- en tekstvelden
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe PostgreSQL grote kolomwaarden zoals JSONB, TEXT en BYTEA opslaat en comprimeert via TOAST, en hoe je opslagstrategie en compressie (pglz of lz4) kiest.
kind: concept
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, TOAST, JSONB, LZ4]
tags: [postgresql, toast, jsonb, text, compressie, lz4, opslag, performance]
wp: [P2-K1-W3, B1-K3-W2]
related: [postgresql-vacuum-autovacuum-onderhoud, appdb-pg-explain-analyze-buffers-lezen, appdb-pg-pg-stat-io-prestaties-16]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/storage-toast.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

PostgreSQL gebruikt standaard datapagina's van 8 KB en staat niet toe dat één enkele tabelrij over meerdere pagina's heen wordt opgeslagen. Zodra een rij grote `JSONB`-, `TEXT`- of `BYTEA`-kolommen bevat, treedt TOAST (The Oversized-Attribute Storage Technique) automatisch in werking. Inzicht in TOAST helpt je om grote tabellen compacter te houden, onnodige CPU-belasting te vermijden en snelle leesacties te behouden.

## Werking en kernbegrippen

Zodra een rij groter wordt dan circa 2 KB (`TOAST_TUPLE_THRESHOLD`), probeert PostgreSQL eerst grote variabele kolommen te comprimeren. Als de rij daarna nog steeds te groot is, verplaatst PostgreSQL de kolomwaarde in stukken (chunks van ~2 KB) naar een verborgen bijbehorende TOAST-tabel in het schema `pg_toast` en laat in de hoofdtabel alleen een kleine pointer van 18 bytes achter. Voordeel: queries die die grote kolom niet opvragen, hoeven de TOAST-data helemaal niet te lezen.

| Storage-strategie | Compressie | Out-of-line (TOAST-tabel) | Typisch gebruik |
| --- | --- | --- | --- |
| `PLAIN` | Nee | Nee | Vaste kleine datatypes zoals `integer` en `timestamp` |
| `EXTENDED` | Ja (eerst) | Ja (indien nodig) | Standaard voor `text`, `varchar`, `jsonb`, `bytea` |
| `EXTERNAL` | Nee | Ja | Al vooraf gecomprimeerde data (PDF, JPEG, gzip) of snelle `substring()`-operaties |
| `MAIN` | Ja | Alleen als laatste redmiddel | Waarden die bij voorkeur inline in de hoofdtabel blijven |

Sinds PostgreSQL 14 kun je naast het standaard compressie-algoritme `pglz` ook kiezen voor `lz4`, dat aanzienlijk sneller comprimeert en decomprimeert bij grote JSONB-documenten.

## Configuratie en commando's

Inspecteer de verdeling tussen hoofdtabel, indexen en TOAST-opslag voor een specifieke tabel.

```sql safe
SELECT
  c.relname AS table_name,
  pg_size_pretty(pg_relation_size(c.oid)) AS main_table_size,
  pg_size_pretty(pg_relation_size(c.reltoastrelid)) AS toast_size,
  pg_size_pretty(pg_indexes_size(c.oid)) AS indexes_size,
  pg_size_pretty(pg_total_relation_size(c.oid)) AS total_size
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname = 'event_logs';
```

Bekijk de huidige opslagstrategie en compressie per kolom van een tabel:

```sql safe
SELECT
  attname AS column_name,
  format_type(atttypid, atttypmod) AS data_type,
  CASE attstorage
    WHEN 'p' THEN 'PLAIN'
    WHEN 'e' THEN 'EXTERNAL'
    WHEN 'm' THEN 'MAIN'
    WHEN 'x' THEN 'EXTENDED'
  END AS storage_strategy,
  CASE attcompression
    WHEN 'p' THEN 'pglz'
    WHEN 'l' THEN 'lz4'
    ELSE 'default'
  END AS compression
FROM pg_attribute
WHERE attrelid = 'public.event_logs'::regclass
  AND attnum > 0
  AND NOT attisdropped;
```

Schakel voor een grote JSONB-kolom over op `lz4`-compressie of kies `EXTERNAL` voor al gecomprimeerde binaire bijlagen (zoals PDF-bestanden).

```sql admin
-- Snelle compressie voor nieuwe of gewijzigde JSONB-waarden (PostgreSQL 14+ met lz4-build)
ALTER TABLE public.event_logs
  ALTER COLUMN payload SET COMPRESSION lz4;

-- Voorkom nutteloos hercomprimeren van reeds gecomprimeerde bijlagen
ALTER TABLE public.event_logs
  ALTER COLUMN attachment_pdf SET STORAGE EXTERNAL;
```

## Voorbeeld

Uitvoer van de opslagverdeling van een tabel waarin grote JSONB-berichten zijn opgeslagen:

```text output
 table_name | main_table_size | toast_size | indexes_size | total_size
------------+-----------------+------------+--------------+------------
 event_logs | 184 MB          | 4912 MB    | 210 MB       | 5306 MB
```

Hier staat ruim 92 procent van de data in de TOAST-tabel. Queries die alleen metadata (`id`, `created_at`, `event_type`) uit de hoofdtabel opvragen, lezen enkel de compacte 184 MB en raken de 4,9 GB aan TOAST-data niet aan.

## Veelvoorkomende fouten

- `SELECT *` gebruiken op tabellen met grote TOAST-kolommen: daardoor dwing je PostgreSQL om duizenden TOAST-chunks op te halen en te decomprimeren die de applicatie niet nodig heeft.
- `SET COMPRESSION lz4` uitvoeren en denken dat bestaande rijen direct opnieuw worden gecomprimeerd: de wijziging geldt alleen voor nieuw geschreven of bijgewerkte waarden (tenzij je de tabel herschrijft).
- Al gecomprimeerde bestanden (ZIP, PNG, PDF) in een `BYTEA`-kolom opslaan met standaard `EXTENDED`-opslag, wat onnodige CPU-tijd kost bij elke `INSERT`.
- Autovacuum op de TOAST-tabel negeren bij veel updates op grote JSONB-velden: elke wijziging aan een TOAST-waarde maakt nieuwe chunks aan en kan tot snelle TOAST-bloat leiden.

## Controle achteraf

Controleer de daadwerkelijk gebruikte compressie van opgeslagen waarden met `pg_column_compression()` (PostgreSQL 14+).

```sql safe
SELECT
  pg_column_compression(payload) AS used_compression,
  count(*) AS row_count,
  pg_size_pretty(sum(pg_column_size(payload))) AS approx_size
FROM public.event_logs
GROUP BY 1;
```

---
id: appdb-pg-pg-stat-io-prestaties-16
title: Schijf- en buffer-I/O per backendtype analyseren met pg_stat_io in PostgreSQL 16+
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je met de systeemview pg_stat_io in PostgreSQL 16 en nieuwer nauwkeurig onderscheid maakt tussen lees-, schrijf- en eviction-I/O per backendtype en I/O-context.
kind: troubleshooting
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, pg_stat_io, Performance Monitoring]
tags: [postgresql, pg_stat_io, io, buffers, shared_buffers, checkpointer, performance, troubleshooting]
wp: [B1-K3-W2, P2-K1-W3]
related: [appdb-pg-explain-analyze-buffers-lezen, appdb-pg-parallel-query-workers-tuning, postgresql-pg-stat-statements-trage-queries]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/monitoring-stats.html#MONITORING-PG-STAT-IO-VIEW | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tot PostgreSQL 15 was het lastig om exact te zien welk proces de meeste schijf-I/O veroorzaakte: reguliere clientverbindingen, de checkpointer, de background writer of autovacuum. Met de view `pg_stat_io` (geïntroduceerd in PostgreSQL 16) krijg je een compleet overzicht van buffer-hits, fysieke lees- en schrijfoperaties, buffer-evictions en fsync-aanroepen, uitgesplitst per backendtype en I/O-context.

## Werking en kernbegrippen

Elke rij in `pg_stat_io` representeert een unieke combinatie van drie dimensies: `backend_type` (wie voert de I/O uit), `object` (`relation` of `temp relation`) en `context` (welke bufferstrategie wordt gebruikt). Door `reads`, `writes`, `hits` en `evictions` per combinatie te bekijken, zie je direct of `shared_buffers` te klein is of dat client-backends zelf vuile pagina's moeten wegschrijven omdat de background writer of checkpointer het niet bijhoudt.

| Kolom / Context | Betekenis | Diagnose-indicator |
| --- | --- | --- |
| `context = 'normal'` | Reguliere toegang via `shared_buffers` | Hoge `evictions` + lage `hits` bij `client backend` wijzen op te kleine `shared_buffers` |
| `context = 'bulkread'` | Ringbuffer (256 KB) voor grote sequentiële scans | Voorkomt dat één grote scan de hele bufferpool vervuilt |
| `context = 'bulkwrite'` | Ringbuffer (16 MB) voor `COPY` of `CREATE TABLE AS` | Hoge `writes` hier zijn normaal tijdens bulkloads |
| `context = 'vacuum'` | Ringbuffer gebruikt door `VACUUM` en `autovacuum` | Veel `reads`/`writes` duiden op intensief opruimwerk |
| `writes` bij `client backend` | Client moet zelf een vuile buffer naar schijf schrijven | Hoog aantal betekent dat `bgwriter` of `checkpointer` achterloopt |
| `evictions` | Aantal keren dat een bestaande buffer moest worden verwijderd voor een nieuw blok | Hoog aantal in `normal`-context wijst op geheugendruk in `shared_buffers` |

## Configuratie en commando's

Schakel indien gewenst ook `track_io_timing` in zodat de kolommen `read_time`, `write_time` en `fsync_time` in milliseconden worden gevuld.

```sql admin
ALTER SYSTEM SET track_io_timing = 'on';
SELECT pg_reload_conf();
```

Vraag een overzicht op van alle relevante I/O-activiteit, omgerekend naar megabytes op basis van `op_bytes` (meestal 8192 bytes).

```sql safe
SELECT
  backend_type,
  object,
  context,
  reads,
  hits,
  writes,
  evictions,
  round((reads * op_bytes) / 1048576.0, 1) AS read_mb,
  round((writes * op_bytes) / 1048576.0, 1) AS write_mb,
  round(read_time::numeric, 1) AS read_ms,
  round(write_time::numeric, 1) AS write_ms
FROM pg_stat_io
WHERE reads > 0 OR writes > 0 OR evictions > 0
ORDER BY (reads + writes) DESC;
```

Wil je een schone nulmeting starten voor een specifieke testperiode of belastingtest, reset dan uitsluitend de I/O-statistieken:

```sql admin
SELECT pg_stat_reset_shared('io');
```

## Voorbeeld

Voorbeelduitvoer op een drukke server waarop client-backends relatief veel zelf moeten wegschrijven en evicten:

```text output
   backend_type    |  object  | context  |  reads  |   hits    | writes | evictions | read_mb | write_mb | read_ms  | write_ms
-------------------+----------+----------+---------+-----------+--------+-----------+---------+----------+----------+----------
 client backend    | relation | normal   |  412890 | 18420110  |  38420 |    398110 |  3225.7 |    300.2 | 148210.4 |  19412.6
 checkpointer      | relation | normal   |       0 |         0 | 194500 |         0 |     0.0 |   1519.5 |      0.0 |  42105.2
 autovacuum worker | relation | vacuum   |   84120 |   612400  |  15200 |     81900 |   657.2 |    118.8 |  18420.1 |   3810.0
 background writer | relation | normal   |       0 |         0 |  12100 |         0 |     0.0 |     94.5 |      0.0 |   2104.8
```

In dit voorbeeld schrijft `client backend` meer weg dan `background writer` (38.420 vs. 12.100 writes) en zijn er veel `evictions` in de `normal`-context. Het vergroten van `shared_buffers` en het agressiever afstellen van `bgwriter_lru_maxpages` kan de client-latency direct verlagen.

## Veelvoorkomende fouten

- `pg_stat_io` proberen te raadplegen op PostgreSQL 15 of ouder: de view bestaat pas vanaf PostgreSQL 16.
- `read_time` en `write_time` als `0` interpreteren als "extreem snelle schijven", terwijl `track_io_timing` nog op `off` staat.
- Cumulatieve tellers sinds de laatste serverstart beoordelen zonder te kijken naar `stats_reset` of het meten van een verschil tussen twee tijdstippen.
- `reads` en `writes` direct optellen zonder rekening te houden met `op_bytes` (hoewel dit voor reguliere blokken 8192 bytes is, maakt expliciet vermenigvuldigen de query toekomstvast).

## Controle achteraf

Controleer of `track_io_timing` actief is en wanneer de `pg_stat_io`-tellers voor het laatst zijn gereset.

```sql safe
SHOW track_io_timing;

SELECT DISTINCT stats_reset
FROM pg_stat_io
WHERE stats_reset IS NOT NULL;
```

---
id: appdb-pg-checksums-data-corruptie
title: Data page checksums inschakelen en verifiëren met pg_checksums om stille schijfcorruptie te detecteren
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe PostgreSQL data page checksums stille opslagcorruptie opsporen en hoe je checksums veilig inschakelt en offline controleert met het hulpprogramma pg_checksums.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, pg_checksums, Storage Integrity]
tags: [postgresql, checksums, pg_checksums, corruptie, data-integriteit, storage, backup, beheer]
wp: [P2-K1-W3, B1-K3-W1]
related: [postgresql-vacuum-autovacuum-onderhoud, appdb-pg-logical-replication-upgrade, postgresql-psql-basis]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/app-pgchecksums.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Fouten in schijven, RAID-controllers, SAN-opslag of geheugen kunnen datablokken ongemerkt beschadigen (bit rot). Zonder checksums merkt PostgreSQL zulke corruptie vaak pas op wanneer een tabel niet meer leesbaar is of de beschadiging al maanden in alle backups zit. Met data page checksums controleert PostgreSQL elk 8 KB-datablok bij het inlezen en voorkom je dat stille corruptie onopgemerkt blijft.

## Werking en kernbegrippen

Wanneer data checksums actief zijn, berekent PostgreSQL een 16-bits checksum voor elke datapagina voordat deze naar schijf wordt geschreven en slaat die op in de paginakop. Bij het opnieuw inlezen van de pagina vanaf schijf wordt de checksum opnieuw berekend en vergeleken. Bij een afwijking weigert PostgreSQL het beschadigde blok, logt een duidelijke foutmelding en verhoogt de teller `checksum_failures` in `pg_stat_database`. De CPU-overhead is in de praktijk zeer beperkt (doorgaans onder de 2 procent).

| Hulpprogramma / Optie | Online of offline | Functie |
| --- | --- | --- |
| `initdb --data-checksums` | Bij aanmaken cluster | Schakelt checksums direct in bij een nieuw PostgreSQL-cluster |
| `pg_checksums --check -D <PGDATA>` | Offline (service gestopt) | Controleert alle datapagina's in het cluster op checksum-fouten |
| `pg_checksums --enable -D <PGDATA>` | Offline (service gestopt) | Schrijft checksums weg naar alle bestaande blokken en activeert de functie |
| `pg_checksums --disable -D <PGDATA>` | Offline (service gestopt) | Schakelt checksums weer uit |
| `pg_basebackup` | Online | Verifieert checksums automatisch tijdens het maken van een fysieke backup |

## Configuratie en commando's

Controleer eerst in een draaiend cluster of data checksums al zijn ingeschakeld.

```sql safe
SHOW data_checksums;
```

Als het resultaat `off` is, maak dan eerst een volledige backup en plan een onderhoudsvenster. Stop de PostgreSQL-service netjes (nooit met `kill -9`), schakel checksums in als gebruiker `postgres` en start de service weer op.

```bash change
sudo systemctl stop postgresql
sudo -u postgres /usr/lib/postgresql/16/bin/pg_checksums --enable --progress -D /var/lib/postgresql/16/main
sudo systemctl start postgresql
```

Op een fysieke standby-server of tijdens een gepland onderhoudsvenster kun je alle bestanden op schijf volledig doorrekenen en controleren:

```bash safe
sudo systemctl stop postgresql
sudo -u postgres /usr/lib/postgresql/16/bin/pg_checksums --check --progress -D /var/lib/postgresql/16/main
sudo systemctl start postgresql
```

## Voorbeeld

Tijdens het uitvoeren van `pg_checksums --enable` of `--check` toont het hulpprogramma een samenvatting van alle gescande bestanden en blokken:

```text output
Checksum operation completed
Files scanned:   1482
Blocks scanned:  6248912
Bad checksums:   0
Data checksum version: 1
```

Als `Bad checksums` groter is dan `0`, noteert `pg_checksums` exact welke bestandsnamen en bloknummers beschadigd zijn, zodat je direct herstel vanaf een gezonde replica of backup kunt starten.

## Veelvoorkomende fouten

- `pg_checksums` uitvoeren terwijl PostgreSQL nog draait: het commando weigert te starten met de melding dat het cluster netjes moet zijn afgesloten (`cluster must be shut down`).
- Checksums alleen op de primary inschakelen en niet op fysieke streaming-standby's: `pg_checksums --enable` werkt alleen lokaal; een standby moet eerst gestopt en eveneens van checksums worden voorzien of opnieuw worden opgebouwd met `pg_basebackup`.
- Vergeten dat bij ingeschakelde checksums elke paginawijziging na een checkpoint een full-page write in WAL vereist (ook voor hint bits), waardoor het WAL-volume iets kan toenemen; combineer dit daarom bij voorkeur met `wal_compression = lz4`.
- `ignore_checksum_failure = on` permanent aanzetten: deze parameter is uitsluitend bedoeld als noodmaatregel tijdens data-extractie uit een al beschadigde database.

## Controle achteraf

Verifieer na het herstarten dat checksums actief zijn en monitor periodiek op checksum-fouten in `pg_stat_database`.

```sql safe
SHOW data_checksums;

SELECT
  datname,
  checksum_failures,
  checksum_last_failure
FROM pg_stat_database
WHERE datname IS NOT NULL;
```

---
id: appdb-pg-logical-replication-upgrade
title: Zero-downtime major upgrade of tabelreplicatie uitvoeren met PostgreSQL Logical Replication
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je met PostgreSQL Logical Replication (PUBLICATION en SUBSCRIPTION) een major version upgrade met minimale downtime voorbereidt en veilig omschakelt.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, Logical Replication, pg_dump]
tags: [postgresql, logical-replication, upgrade, zero-downtime, publication, subscription, wal_level, migratie]
wp: [P2-K1-W3, B1-K3-W1]
related: [postgresql-logical-replication-subscription-health, postgresql-rollen-rechten-pg-hba, appdb-pg-checksums-data-corruptie]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/logical-replication.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een klassieke major upgrade met `pg_dump` en `pg_restore` veroorzaakt bij grote databases urenlange downtime, en `pg_upgrade` vereist nog steeds een onderhoudsvenster op dezelfde server. Met PostgreSQL Logical Replication repliceer je alle wijzigingen live van bijvoorbeeld PostgreSQL 15 naar een nieuw ingerichte PostgreSQL 16- of 17-server, zodat de daadwerkelijke omschakeling (cutover) slechts enkele seconden tot minuten duurt.

## Werking en kernbegrippen

Logical Replication werkt op basis van een **Publisher** (broncluster) en een **Subscriber** (doelcluster). De bron decodeert wijzigingen uit de WAL (`wal_level = logical`) en verstuurt deze per tabel naar het doel. Belangrijk om te weten: Logical Replication kopieert standaard **geen DDL-wijzigingen** (schema-aanpassingen) en synchroniseert **geen sequence-waarden** (zoals `SERIAL`-tellers). Het schema moet je dus vooraf overzetten en sequences moet je vlak voor de cutover bijwerken.

| Onderdeel | Locatie | Vereiste / Functie |
| --- | --- | --- |
| `wal_level = logical` | Bron (`postgresql.conf`) | Vereist een herstart van het broncluster |
| `max_replication_slots` / `max_wal_senders` | Bron (`postgresql.conf`) | Voldoende slots en zenders voor de subscription(s) |
| `REPLICA IDENTITY` | Bron (per tabel) | Elke gerepliceerde tabel met `UPDATE`/`DELETE` heeft een primary key of `REPLICA IDENTITY FULL` nodig |
| `CREATE PUBLICATION` | Bron (SQL) | Bepaalt welke tabellen (`FOR ALL TABLES` of selectie) worden gepubliceerd |
| `CREATE SUBSCRIPTION` | Doel (SQL) | Verbindt met de bron, kopieert initieel de data en streamt daarna live wijzigingen |
| Sequence-sync | Doel (cutover) | Zet `last_value` van alle sequences gelijk aan of hoger dan de bron voordat verkeer wordt omgezet |

## Configuratie en commando's

### 1. Broncluster voorbereiden

Configureer de replicatieparameters op de bronserver (herstart vereist voor `wal_level`), maak een replicatierol aan en sta verbinding vanaf de doelserver toe in `pg_hba.conf`.

```ini change
# Fragment in postgresql.conf op de bronserver
wal_level = logical
max_replication_slots = 10
max_wal_senders = 10
```

```sql admin
-- Op de bronserver
CREATE ROLE rep_upgrade WITH REPLICATION LOGIN PASSWORD '<sterk-replicatie-wachtwoord>';
GRANT USAGE ON SCHEMA public TO rep_upgrade;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO rep_upgrade;

CREATE PUBLICATION pub_upgrade FOR ALL TABLES;
```

### 2. Schema overzetten en subscription starten op het doelcluster

Exporteer alleen het schema (zonder data) vanaf de bron en importeer dit op de nieuwe doelserver.

```bash change
pg_dump --schema-only --no-owner -h db-oud.intern.example -U postgres app_db > /tmp/app_db_schema.sql
psql -h db-nieuw.intern.example -U postgres -d app_db -f /tmp/app_db_schema.sql
```

Maak daarna de subscription aan op het doelcluster:

```sql admin
-- Op het doelcluster
CREATE SUBSCRIPTION sub_upgrade
  CONNECTION 'host=db-oud.intern.example port=5432 dbname=app_db user=rep_upgrade password=<sterk-replicatie-wachtwoord> sslmode=require'
  PUBLICATION pub_upgrade;
```

### 3. Cutover en sequences synchroniseren

Zodra de initiële synchronisatie klaar is en de replicatieachterstand vrijwel nul is: stop schrijfacties op de bron (applicatie in onderhoudsmodus), wacht tot de laatste LSN is bijgewerkt, synchroniseer de sequences vanaf de bron en verwijder de subscription op het doel.

```bash change
# Sequences exporteren en toepassen op het doel vlak voor omschakeling
psql -h db-oud.intern.example -U postgres -d app_db -Atc "
SELECT format('SELECT setval(%L, %s, true);', schemaname || '.' || sequencename, COALESCE(last_value, 1))
FROM pg_sequences
WHERE schemaname = 'public';
" | psql -h db-nieuw.intern.example -U postgres -d app_db
```

```sql admin
-- Op het doelcluster nadat de cutover compleet is
DROP SUBSCRIPTION sub_upgrade;
ANALYZE;
```

## Voorbeeld

Controleer op de doelserver of alle tabellen de status `r` (ready, volledig gesynchroniseerd en live streaming) hebben bereikt:

```text output
 subname     | srrelid           | srsubstate | srsublsn
-------------+-------------------+------------+------------
 sub_upgrade | public.customers  | r          | 4A/91204C80
 sub_upgrade | public.orders     | r          | 4A/91204C80
 sub_upgrade | public.invoices   | r          | 4A/91204C80
```

De statussen verlopen van `i` (initialize) naar `d` (data copy), `s` (synchronized) en uiteindelijk `r` (ready). Pas wanneer alle tabellen op `r` staan kun je de cutover uitvoeren.

## Veelvoorkomende fouten

- Tabellen zonder `PRIMARY KEY` proberen te repliceren bij `UPDATE` of `DELETE`: de bron weigert de wijziging met `cannot update table ... because it does not have a replica identity and publishes updates`.
- Vergeten om sequences te synchroniseren tijdens de cutover, waardoor nieuwe `INSERT`-statements op de nieuwe server direct falen met `duplicate key value violates unique constraint`.
- Tijdens de migratiefase DDL-wijzigingen (`ALTER TABLE`) uitvoeren op de bron zonder die ook handmatig op het doel door te voeren, waardoor de apply worker vastloopt.
- De `PUBLICATION` of het achtergebleven replicatieslot op de bronserver niet opruimen na mislukte pogingen, waardoor WAL-bestanden zich ophopen en de schijf van de bronserver volloopt.

## Controle achteraf

Controleer op de bronserver de replicatieachterstand (lag) vóór de cutover en verifieer na de cutover dat er geen ongebruikte replicatieslots achterblijven.

```sql safe
-- Op de bronserver: controleer lag en slotstatus
SELECT
  slot_name,
  active,
  pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), confirmed_flush_lsn)) AS replication_lag
FROM pg_replication_slots
WHERE slot_type = 'logical';
```
