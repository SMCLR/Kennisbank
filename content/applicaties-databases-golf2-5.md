---
id: database-index-selectiviteit-samengestelde-index-volgorde
title: Indexselectiviteit en kolomvolgorde bij samengestelde indexen
category: applicaties-databases
subcategory: Database-optimalisatie
description: Legt uit hoe selectiviteit werkt en in welke volgorde je kolommen in een samengestelde B-tree-index plaatst voor snelle queries.
kind: concept
platform: PostgreSQL / MySQL / SQL Server
difficulty: gemiddeld
tech: [SQL, PostgreSQL, MySQL, SQL Server]
tags: [database, index, selectiviteit, kardinaliteit, samengestelde index, composite index, leftmost prefix, b-tree, query optimalisatie, explain]
wp: [B1-K2-W2, P2-K1-W2]
related: [sql-transacties-indexen, sql-explain-query-performance, database-n-plus-1-query-probleem-herkennen, sql-select-basis]
status: general
errorcodes: []
source: PostgreSQL Documentation - Multicolumn Indexes | https://www.postgresql.org/docs/current/indexes-multicolumn.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze richtlijn wanneer queries op grote tabellen op meerdere kolommen filteren (`WHERE`) of sorteren (`ORDER BY`). Met de juiste kolomvolgorde in een samengestelde index voorkom je volledige tabelscans (full table scans) en onnodige losse indexen die elke `INSERT` en `UPDATE` vertragen.

## Selectiviteit en de leftmost-prefix-regel

**Selectiviteit** geeft aan hoe uniek de waarden in een kolom zijn: `aantal unieke waarden / totaal aantal rijen`. Een kolom als `klant_id` of `ordernummer` heeft een hoge selectiviteit (dicht bij `1,0`), terwijl `status` of `actief` (waar/onwaar) een lage selectiviteit heeft.

Een samengestelde B-tree-index op `(kolom_a, kolom_b, kolom_c)` sorteert eerst op `kolom_a`, bij gelijke waarden op `kolom_b`, en daarna op `kolom_c`. De database kan deze index direct gebruiken voor filters op de voorste kolommen (**leftmost prefix**), maar niet efficiënt wanneer je alleen op `kolom_b` of `kolom_c` filtert.

| Regel | Voorkeur in indexvolgorde | Praktijkvoorbeeld |
| :--- | :--- | :--- |
| Gelijkheid vóór bereik | Kolommen met `=` eerst, daarna `>`, `<`, `BETWEEN` | `WHERE tenant_id = 4 AND aangemaakt_op >= '2026-11-01'` -> `(tenant_id, aangemaakt_op)` |
| Hoge selectiviteit vooraan | Meest onderscheidende `=`-kolom als eerste | `WHERE klant_id = 8421 AND status = 'open'` -> `(klant_id, status)` |
| Sortering meenemen | `ORDER BY`-kolom achteraan na de `=`-kolommen | `WHERE klant_id = 8421 ORDER BY factuurdatum DESC` -> `(klant_id, factuurdatum DESC)` |
| Dekkende kolommen | Extra `SELECT`-kolommen via `INCLUDE` (indien ondersteund) | Voorkomt extra tabel-lookups voor een index-only scan |

> [!VERIFIEER] Exacte ondersteuning voor `INCLUDE`-kolommen en index-skip-scans verschilt per DBMS-versie (PostgreSQL 11+, SQL Server en Oracle ondersteunen `INCLUDE`; MySQL/MariaDB gebruikt andere optimalisaties). Controleer altijd het uitvoeringsplan van jouw eigen databaseversie.

## Selectiviteit meten en index aanmaken

Meet eerst de kardinaliteit (aantal unieke waarden) van de kolommen in een tabel:

```sql safe
SELECT
    COUNT(*) AS totaal_rijen,
    COUNT(DISTINCT tenant_id) AS unieke_tenants,
    COUNT(DISTINCT status) AS unieke_statussen,
    COUNT(DISTINCT aangemaakt_op) AS unieke_tijdstempels
FROM tickets;
```

Maak daarna een gerichte samengestelde index met gelijkheidskolommen eerst en de bereik- of sorteerkolom als laatste:

```sql change
CREATE INDEX idx_tickets_tenant_status_datum
ON tickets (tenant_id, status, aangemaakt_op DESC);
```

## Voorbeeld

Op databasehost `SRV-DB01.contoso.local` (`10.20.10.5`) wordt een query op de tabel `tickets` (1,2 miljoen rijen) gecontroleerd met `EXPLAIN (ANALYZE, BUFFERS)` na het aanmaken van `idx_tickets_tenant_status_datum`:

```text output
psql (16.4) - verbonden met helpdesk_db op SRV-DB01.contoso.local (10.20.10.5)
QUERY PLAN
-----------------------------------------------------------------------------------------------------
Index Scan using idx_tickets_tenant_status_datum on tickets (cost=0.43..48.12 rows=35 width=124)
  (actual time=0.041..0.198 rows=32 loops=1)
  Index Cond: ((tenant_id = 12) AND (status = 'open') AND (aangemaakt_op >= '2026-11-01 00:00:00+00'))
  Buffers: shared hit=14
Planning Time: 0.210 ms
Execution Time: 0.245 ms
```

De database leest slechts 14 geheugenpagina's uit de index en voltooit de query in `0.245 ms` in plaats van een volledige tabelscan over 1,2 miljoen rijen.

## Veelvoorkomende fouten

- Een bereikkolom (`datum >= ...`) vóór een gelijkheidskolom (`status = 'open'`) plaatsen, waardoor de tweede kolom in de index nauwelijks nog rijen kan uitsluiten.
- Voor elke losse kolom een aparte enkelvoudige index aanmaken; dit vergroot schijfruimte en vertraagt `INSERT`- en `UPDATE`-operaties onnodig.
- Functies toepassen op de geïndexeerde kolom in `WHERE` (zoals `LOWER(email) = ...` of `YEAR(datum) = 2026`), waardoor een standaard B-tree-index niet wordt gebruikt.
- Een index aanmaken op een kolom met zeer lage selectiviteit (zoals een boolean `verwerkt`) zonder andere kolommen of een partiële `WHERE`-filter.

## Controle achteraf

Controleer na het toevoegen van de index of de query planner de index daadwerkelijk gebruikt en of de leesoperaties (`Buffers` of `Rows Examined`) zijn gedaald:

```sql safe
EXPLAIN (ANALYZE, BUFFERS)
SELECT ticket_id, onderwerp, aangemaakt_op
FROM tickets
WHERE tenant_id = 12
  AND status = 'open'
  AND aangemaakt_op >= '2026-11-01 00:00:00+00'
ORDER BY aangemaakt_op DESC
LIMIT 50;
```

Zie je `Index Scan` of `Index Only Scan` met een lage `Execution Time` en een beperkt aantal gelezen buffers, dan werkt de kolomvolgorde naar behoren.
---
id: database-n-plus-1-query-probleem-herkennen
title: Het N+1-queryprobleem herkennen en oplossen
category: applicaties-databases
subcategory: Database-optimalisatie
description: Beschrijft hoe je het N+1-queryprobleem in webapplicaties en ORM-lagen opspoort en verhelpt met JOIN of batching.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [SQL, PostgreSQL, ORM, REST API]
tags: [n+1 probleem, query performance, orm, lazy loading, eager loading, sql join, database profiling, slow query log, pg_stat_statements, troubleshooting]
wp: [B1-K2-W2, B1-K3-W1, P2-K1-W2]
related: [sql-join-group-by-having, sql-explain-query-performance, database-index-selectiviteit-samengestelde-index-volgorde, postgresql-psql-basis]
status: practice
errorcodes: []
source: PostgreSQL Documentation - pg_stat_statements | https://www.postgresql.org/docs/current/pgstatstatements.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze troubleshoot-aanpak wanneer een overzichtspagina of API-endpoint onverklaarbaar traag laadt, terwijl individuele SQL-queries razendsnel lijken. Bij het **N+1-queryprobleem** voert de applicatie 1 hoofdquery uit om N records op te halen, en vervolgens in een lus N losse vervolgqueries voor gekoppelde gegevens.

## Symptomen en oplossingsrichtingen

Elke losse query kost misschien maar `0,5 ms`, maar bij 500 records levert dat `501` netwerk-roundtrips op. Dat zorgt voor hoge CPU-belasting, lange wachttijden en uitgeputte databaseconnecties.

| Kenmerk | N+1-patroon (probleem) | Opgelost patroon |
| :--- | :--- | :--- |
| Aantal queries per pagina | `1 + N` (groeit lineair met aantal rijen) | Constant: `1` (`JOIN`) of `2` (`WHERE id IN (...)`) |
| Gedrag in ORM | Lazy loading binnen een `for`-lus | Eager loading (`JOIN` of batch-load met `IN`) |
| Beeld in query-logging | Honderden identieke `SELECT ... WHERE klant_id = $1` | Eén samengevoegde query met lijst of `JOIN` |
| Impact op database | Veel korte roundtrips en lock-overhead | Minimale roundtrips, efficiënt geheugengebruik |

> [!VERIFIEER] De manier om SQL-logging of query-statistieken in te schakelen verschilt per DBMS en ORM. In PostgreSQL gebruik je `pg_stat_statements` (extensie vooraf laden in `shared_preload_libraries`), in MySQL `performance_schema`, en in SQL Server Query Store.

## Opsporen in PostgreSQL en oplossen in SQL

Controleer met `pg_stat_statements` welke korte query extreem vaak wordt aangeroepen tijdens één paginalading:

```sql safe
SELECT
    calls,
    ROUND(total_exec_time::numeric, 2) AS totaal_ms,
    ROUND(mean_exec_time::numeric, 2) AS gem_ms,
    LEFT(query, 90) AS query_fragment
FROM pg_stat_statements
ORDER BY calls DESC
LIMIT 10;
```

Vervang de losse vervolgqueries uit de applicatielus door één `LEFT JOIN` of een batchquery met `ANY`/`IN`:

```sql safe
-- Slecht (wordt N keer uitgevoerd in een lus):
-- SELECT * FROM bestellingen WHERE klant_id = 1042;

-- Beter (1 query met JOIN voor klant en bestellingen):
SELECT
    k.klant_id,
    k.bedrijfsnaam,
    b.bestelling_id,
    b.totaalbedrag
FROM klanten k
LEFT JOIN bestellingen b ON b.klant_id = k.klant_id
WHERE k.actief = TRUE
ORDER BY k.klant_id, b.bestelling_id;
```

## Voorbeeld

Op applicatieserver `SRV-APP01.contoso.local` laadt `/api/klanten` in 1,8 seconde. Een controle op `SRV-DB01.contoso.local` (`10.20.10.5`) toont direct het N+1-patroon in `pg_stat_statements`:

```text output
psql -h 10.20.10.5 -U monitor -d portaal_db
 calls | totaal_ms | gem_ms | query_fragment
-------+-----------+--------+---------------------------------------------------------------------
  1200 |    942.60 |   0.79 | SELECT id, totaalbedrag, status FROM bestellingen WHERE klant_id = $1
     3 |      4.12 |   1.37 | SELECT klant_id, bedrijfsnaam FROM klanten WHERE actief = $1 LIMIT $2
```

Voor slechts 3 aanroepen van het klantenoverzicht (400 klanten per pagina) werden `1200` losse queries op `bestellingen` afgevuurd. Na het aanzetten van eager loading daalde het aantal queries van `401` naar `2` per verzoek en zakte de responstijd van `1800 ms` naar `38 ms`.

## Veelvoorkomende fouten

- Alleen naar de traagste enkele query (`ORDER BY mean_exec_time DESC`) kijken; N+1-queries zijn per stuk snel en vallen pas op als je sorteert op `calls`.
- Een ORM gebruiken zonder in ontwikkel- of testomgeving SQL-logging aan te zetten, waardoor lazy loading ongemerkt in productie belandt.
- Meerdere één-op-veel-relaties tegelijk met `JOIN` ophalen in één query, waardoor een cartesisch product (rijenexplosie) ontstaat; gebruik dan liever 2 losse batchqueries met `WHERE parent_id IN (...)`.
- Testen op een ontwikkeldatabase met maar 5 testrijen, waarbij 6 queries nog steeds snel lijken.

## Controle achteraf

Reset de statistieken op een testomgeving, laad de bewuste pagina of API-aanroep één keer, en controleer het exacte aantal uitgevoerde queries:

```sql change
SELECT pg_stat_statements_reset();
```

Voer daarna het API-verzoek één keer uit en draai de `SELECT`-query op `pg_stat_statements` opnieuw. Het aantal `calls` voor de detailtabel moet nu constant blijven (`1` of `2`), ongeacht of het overzicht 20 of 500 rijen teruggeeft.
---
id: database-soft-delete-vs-hard-delete-ontwerp
title: Soft delete versus hard delete in databaseontwerp
category: applicaties-databases
subcategory: Databaseontwerp
description: Vergelijkt soft delete met hard delete en laat zien hoe je verwijderstatus, unieke indexen en AVG-vereisten netjes inricht.
kind: concept
platform: PostgreSQL / MySQL / SQL Server
difficulty: gemiddeld
tech: [SQL, PostgreSQL, MySQL, AVG]
tags: [soft delete, hard delete, deleted_at, databaseontwerp, avg, gdpr, audit trail, partial index, unique constraint, dataretentie]
wp: [B1-K1-W2, P2-K1-W1, P2-K2-W1]
related: [database-tijdstempels-utc-tijdzones-opslaan, sql-transacties-indexen, postgresql-back-up-pg-dump-restore, database-index-selectiviteit-samengestelde-index-volgorde]
status: practice
errorcodes: []
source: PostgreSQL Documentation - Partial Indexes | https://www.postgresql.org/docs/current/indexes-partial.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerpoverzicht wanneer je bepaalt hoe een applicatie met het verwijderen van gegevens omgaat. De keuze tussen **hard delete** (echt verwijderen uit de tabel) en **soft delete** (markeren als verwijderd met bijvoorbeeld een tijdstempel `deleted_at`) heeft directe gevolgen voor herstelbaarheid, databaseprestaties, unieke sleutels en AVG-wetgeving.

## Vergelijking soft delete en hard delete

Bij een **hard delete** verdwijnt de rij fysiek uit de tabel via `DELETE`. Bij een **soft delete** blijft de rij staan met een gevulde kolom `deleted_at` (UTC-tijdstempel) en filteren reguliere queries op `deleted_at IS NULL`.

| Aspect | Soft delete (`deleted_at`) | Hard delete (`DELETE`) |
| :--- | :--- | :--- |
| Herstel bij gebruikersfout | Snel terug te draaien via `UPDATE` | Alleen via back-up of aparte archieftabel |
| Audit trail en historie | Verwijdermoment blijft bewaard; referenties blijven intact | Foreign keys vereisen `CASCADE` of blokkeren |
| AVG / recht op vergetelheid | Persoonsgegevens blijven staan zonder opschoontaak | Gegevens worden echt verwijderd (let op back-ups) |
| Query-complexiteit | Elke `SELECT` moet `deleted_at IS NULL` meenemen | Eenvoudige queries zonder extra filter |
| Unieke waarden (bijv. e-mail) | Standaard `UNIQUE` blokkeert hergebruik na soft delete | Waarde is direct weer beschikbaar |

> [!VERIFIEER] Partiële unieke indexen (`CREATE UNIQUE INDEX ... WHERE deleted_at IS NULL`) werken direct in PostgreSQL en SQL Server (filtered index). In MySQL/MariaDB ontbreekt een directe `WHERE`-clausule op indexen en los je dit op met een gegenereerde kolom.

## Tabelontwerp met partiële unieke index

Gebruik bij soft delete een nullable UTC-tijdstempel `deleted_at` in plaats van alleen een boolean, zodat je direct ziet wanneer een record is gedeactiveerd. Voeg een partiële unieke index toe zodat een e-mailadres opnieuw geregistreerd kan worden nadat een oud account is verwijderd:

```sql change
CREATE TABLE medewerkers (
    medewerker_id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    afdeling VARCHAR(100) NOT NULL,
    deleted_at TIMESTAMPTZ NULL
);

CREATE UNIQUE INDEX uq_medewerkers_actief_email
ON medewerkers (email)
WHERE deleted_at IS NULL;
```

Markeer een record als verwijderd en vraag alleen actieve rijen op:

```sql change
UPDATE medewerkers
SET deleted_at = NOW()
WHERE medewerker_id = 42 AND deleted_at IS NULL;
```

## Voorbeeld

Op `SRV-DB01.contoso.local` (`10.20.10.5`) wordt gecontroleerd dat `jan.bakker@contoso.local` na een soft delete opnieuw aangemaakt kan worden, terwijl twee gelijktijdige actieve accounts met hetzelfde adres nog steeds worden geblokkeerd:

```text output
psql -h 10.20.10.5 -U dbadmin -d hr_db
UPDATE 1
INSERT 0 1
ERROR:  duplicate key value violates unique constraint "uq_medewerkers_actief_email"
DETAIL:  Key (email)=(jan.bakker@contoso.local) already exists.
```

De eerste nieuwe `INSERT` slaagt omdat de oude rij een gevulde `deleted_at` heeft; een tweede actieve `INSERT` met hetzelfde adres wordt correct tegengehouden.

## Veelvoorkomende fouten

- `WHERE deleted_at IS NULL` vergeten in rapportages, exportscripts of API-queries, waardoor verwijderde records toch zichtbaar blijven.
- Persoonsgegevens oneindig laten staan via soft delete zonder periodieke anonimisering of opschoontaak, wat in strijd kan zijn met AVG-bewaartermijnen.
- Een standaard `UNIQUE (email)`-constraint gebruiken bij soft delete, waardoor een klant of medewerker zich later niet opnieuw met hetzelfde e-mailadres kan aanmelden.
- Soft delete blind toepassen op tabellen met miljoenen tijdelijke records (zoals sessies of logs), waardoor tabellen en indexen onnodig groot worden.

## Controle achteraf

Controleer de verhouding tussen actieve en soft-deleted rijen en verifieer dat de partiële index actief is:

```sql safe
SELECT
    COUNT(*) FILTER (WHERE deleted_at IS NULL) AS actief,
    COUNT(*) FILTER (WHERE deleted_at IS NOT NULL) AS soft_deleted
FROM medewerkers;
```

Zorg daarnaast dat een geplande retentietaak rijen ouder dan de afgesproken bewaartermijn anonimiseert of definitief verwijdert.
---
id: database-tijdstempels-utc-tijdzones-opslaan
title: Tijdstempels en tijdzones betrouwbaar opslaan in UTC
category: applicaties-databases
subcategory: Databaseontwerp
description: Geeft praktische richtlijnen voor het opslaan van tijdstempels in UTC en het voorkomen van zomertijd- en tijdzonefouten in databases.
kind: reference
platform: PostgreSQL / MySQL / SQL Server
difficulty: beginner
tech: [SQL, PostgreSQL, MySQL, SQL Server]
tags: [utc, tijdstempels, timestamps, timestamptz, datetimeoffset, tijdzones, zomertijd, iso 8601, databaseontwerp, tijdconversie]
wp: [B1-K1-W2, P2-K1-W1]
related: [database-soft-delete-vs-hard-delete-ontwerp, postgresql-psql-basis, mysql-mariadb-installatie-beheer-cli, sqlcmd-sql-server-beheer]
status: general
errorcodes: []
source: PostgreSQL Documentation - Date/Time Types | https://www.postgresql.org/docs/current/datatype-datetime.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentie bij het ontwerpen van tabellen met datums en tijdstippen voor logging, facturatie, afspraken of authenticatie. Door tijdstempels consequent in **UTC** (Coordinated Universal Time) op te slaan voorkom je dubbele of ontbrekende uren bij het ingaan van zomer- en wintertijd en fouten tussen servers in verschillende tijdzones.

## Aanbevolen datatypes per DBMS

Sla een exact moment in de tijd (zoals `aangemaakt_op` of `ingelogd_op`) altijd op in UTC en zet pas in de frontend of rapportagelaag om naar de lokale tijdzone van de gebruiker (bijvoorbeeld `Europe/Amsterdam`).

| DBMS | Aanbevolen datatype | Gedrag bij opslag | Aandachtspunt |
| :--- | :--- | :--- | :--- |
| PostgreSQL | `TIMESTAMPTZ` (`TIMESTAMP WITH TIME ZONE`) | Slaat intern altijd in UTC op | Zet bij weergave om naar sessie-tijdzone |
| MySQL / MariaDB | `TIMESTAMP` of `DATETIME` in UTC | `TIMESTAMP` converteert via sessie-tijdzone naar UTC | `TIMESTAMP` kent in oudere versies het jaar-2038-limiet |
| SQL Server | `DATETIMEOFFSET(3)` of `DATETIME2` (UTC) | `DATETIMEOFFSET` bewaart ook de UTC-offset | Gebruik `SYSUTCDATETIME()` in plaats van `GETDATE()` |
| API / JSON | ISO-8601 string met `Z` | Bijv. `2026-12-02T10:15:00Z` | Laat offset of `Z` nooit weg in uitwisseling |

> [!VERIFIEER] In MySQL 8.0+ blijft `TIMESTAMP` standaard begrensd tot `2038-01-19 03:14:07 UTC` (op 32-bits opslag); gebruik voor ver in de toekomst liggende tijdstippen `DATETIME` waarbij de applicatie en sessie strikt op UTC staan.

## Praktische SQL-voorbeelden (PostgreSQL)

Maak een audit- of logtabel met `TIMESTAMPTZ` en een UTC-standaardwaarde:

```sql change
CREATE TABLE login_audit (
    audit_id BIGSERIAL PRIMARY KEY,
    gebruikersnaam VARCHAR(100) NOT NULL,
    bron_ip INET NOT NULL,
    tijdstip TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

Converteer een opgeslagen UTC-tijdstempel expliciet naar Nederlandse lokale tijd bij een rapportagequery:

```sql safe
SELECT
    gebruikersnaam,
    tijdstip AS tijdstip_utc,
    tijdstip AT TIME ZONE 'Europe/Amsterdam' AS tijdstip_nl
FROM login_audit
ORDER BY tijdstip DESC
LIMIT 5;
```

## Voorbeeld

Op databasehost `SRV-DB01.contoso.local` (`10.20.10.5`) staat de database-tijdzone op `UTC`. De rapportagequery toont zowel het exacte UTC-moment als de omgerekende tijd voor `Europe/Amsterdam` (CET, `+01:00` in december):

```text output
psql -h 10.20.10.5 -U auditor -d iam_db
 gebruikersnaam |        tijdstip_utc        |     tijdstip_nl
----------------+----------------------------+---------------------
 s.devries      | 2026-12-02 10:14:22.418+00 | 2026-12-02 11:14:22
 m.jansen       | 2026-12-02 09:58:05.102+00 | 2026-12-02 10:58:05
```

Bij de overgang naar zomertijd in maart rekent `Europe/Amsterdam` automatisch met `+02:00`, terwijl de opgeslagen UTC-tijdstempels strikt oplopend blijven.

## Veelvoorkomende fouten

- `TIMESTAMP` zonder tijdzone gebruiken in combinatie met lokale servertijd, waardoor tijdens de wintertijdovergang het uur tussen `02:00` en `03:00` twee keer voorkomt.
- Toekomstige lokale afspraken (zoals een vergadering om `09:00` in Amsterdam over twee jaar) alleen als UTC opslaan zonder de IANA-tijdzone (`Europe/Amsterdam`) apart vast te leggen; als zomertijdregels veranderen verschuift het tijdstip.
- Vergeten de tijdzone van de database- of containerhost op `UTC` te zetten, waardoor logbestanden van applicatie, firewall en database één of twee uur van elkaar afwijken.
- Datumstrings opslaan als `VARCHAR` (zoals `'02-12-2026'`), waardoor sorteren en bereikfilters (`BETWEEN`) fout lopen.

## Controle achteraf

Controleer de actuele tijdzone-instelling van de databaseverbinding en verifieer de kolomtypes van tijdstempelkolommen:

```sql safe
SHOW TIME ZONE;

SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND data_type LIKE 'timestamp%';
```

Staat `TimeZone` op `UTC` (of gebruikt elke tijdstempelkolom consequent `timestamp with time zone`), dan zijn server- en querytijden betrouwbaar uitgelijnd.
---
id: database-wachtwoorden-nooit-plaintext-opslagcontrole
title: Wachtwoordopslag controleren en plaintext voorkomen in databases
category: applicaties-databases
subcategory: Databasebeveiliging
description: Beschrijft hoe je controleert of gebruikerswachtwoorden veilig met Argon2id of bcrypt zijn gehasht en nooit als plaintext of zwakke hash in de database staan.
kind: procedure
platform: PostgreSQL / MySQL / SQL Server
difficulty: gemiddeld
tech: [SQL, PostgreSQL, Argon2id, bcrypt]
tags: [wachtwoordopslag, plaintext, password hashing, argon2id, bcrypt, salt, databasebeveiliging, audit, owasp, compliance]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W2]
related: [postgresql-psql-basis, mysql-mariadb-installatie-beheer-cli, odbc-jdbc-connection-strings-beheer, database-soft-delete-vs-hard-delete-ontwerp]
status: practice
errorcodes: []
source: OWASP Cheat Sheet Series - Password Storage | https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze controleprocedure bij de oplevering van een nieuwe applicatie, tijdens een beveiligingsaudit of na een migratie van een legacy-systeem. Wachtwoorden mogen **nooit** als leesbare tekst (plaintext), omkeerbare versleuteling of snelle hash (zoals MD5 of SHA-256 zonder key stretching) in de database worden opgeslagen.

## Herkennen van veilige en onveilige opslag

Een veilige wachtwoordhash gebruikt een modern, opzettelijk traag en geheugenintensief algoritme met een unieke **salt** per gebruiker. Het algoritme, de kostenparameters en de salt staan samen gecodeerd in het opgeslagen hash-formaat.

| Opslagvorm | Herkenbaar prefix of patroon | Beoordeling | Actie |
| :--- | :--- | :--- | :--- |
| Argon2id | `$argon2id$v=19$m=...` | Veilig (OWASP-voorkeur) | Behouden en parameters periodiek toetsen |
| bcrypt | `$2b$12$...` of `$2a$12$...` | Veilig (bij kostenfactor 10 of hoger) | Behouden; voorkom wachtwoordafkapping boven 72 bytes |
| scrypt / PBKDF2-SHA256 | `$scrypt$...` of `$pbkdf2-sha256$...` | Acceptabel mits hoge iteraties | Controleer iteratiecount tegen OWASP-richtlijn |
| MD5 / SHA-1 / SHA-256 hex | 32, 40 of 64 hex-tekens zonder salt | Onveilig | Direct migreren naar Argon2id of bcrypt |
| Plaintext of Base64 | Leesbare woorden of korte tekens | Kritiek risico | Wachtwoorden ongeldig maken en reset forceren |

> [!VERIFIEER] Minimale geheugen-, tijd- en kostenparameters voor Argon2id, bcrypt en PBKDF2 worden door OWASP regelmatig aangescherpt naarmate hardware sneller wordt. Controleer de actuele aanbevelingen in de OWASP Password Storage Cheat Sheet voordat je nieuwe applicatie-instellingen vastlegt.

## Audit-query zonder wachtwoorden te lekken

Controleer tijdens een audit **nooit** door de volledige kolominhoud op het scherm te printen. Inspecteer uitsluitend het patroon en de lengte van de opgeslagen waarde via een geaggregeerde query:

```sql safe
SELECT
    CASE
        WHEN password_hash LIKE '$argon2id$%' THEN 'argon2id'
        WHEN password_hash LIKE '$2a$%' OR password_hash LIKE '$2b$%' THEN 'bcrypt'
        WHEN password_hash ~ '^[0-9a-f]{32}$' THEN 'ONVEILIG_MD5'
        WHEN password_hash ~ '^[0-9a-f]{40}$' THEN 'ONVEILIG_SHA1'
        WHEN password_hash ~ '^[0-9a-f]{64}$' THEN 'ONVEILIG_SHA256'
        ELSE 'ONBEKEND_OF_PLAINTEXT'
    END AS hash_type,
    COUNT(*) AS aantal_accounts
FROM app_users
GROUP BY hash_type
ORDER BY aantal_accounts DESC;
```

Voeg waar mogelijk een database-constraint toe als extra vangnet, zodat een foutieve applicatie-update geen plaintext kan wegschrijven:

```sql change
ALTER TABLE app_users
ADD CONSTRAINT chk_password_hash_formaat
CHECK (password_hash LIKE '$argon2id$%' OR password_hash LIKE '$2b$%');
```

## Voorbeeld

Op databasehost `SRV-DB01.contoso.local` (`10.20.10.5`) wordt de controle uitgevoerd na een migratie van een oud intranet naar een nieuwe portal:

```text output
psql -h 10.20.10.5 -U sec_audit -d intranet_db
       hash_type       | aantal_accounts
-----------------------+-----------------
 argon2id              |             418
 ONVEILIG_MD5          |              14
 ONBEKEND_OF_PLAINTEXT |               2
(3 rows)
```

Er komen direct 16 risicovolle accounts aan het licht zonder dat ook maar één wachtwoord of hash zichtbaar wordt in de terminal of logbestanden. De 2 plaintext-accounts en 14 MD5-accounts worden direct geblokkeerd en verplicht om een nieuw wachtwoord in te stellen.

## Veelvoorkomende fouten

- `SELECT username, password_hash FROM app_users` draaien tijdens troubleshooting, waardoor zwakke hashes of plaintext in terminalgeschiedenis en screenshots belanden.
- MD5 of SHA-256 gebruiken omdat die standaard in SQL beschikbaar zijn; deze zijn bedoeld voor integriteitscontrole, niet voor wachtwoorden, en zijn extreem snel te kraken met GPU's.
- Wachtwoorden versleutelen met AES en een vaste sleutel in de applicatieconfiguratie; als een aanvaller de applicatieserver bereikt, kan hij alle wachtwoorden terugrekenen.
- Vergeten oude databaseback-ups en query-logs op te schonen nadat een plaintext-incident is verholpen.

## Controle achteraf

Draai na het herstellen van de applicatiecode, het resetten van getroffen accounts en het toevoegen van de `CHECK`-constraint de audit-query opnieuw. Alle actieve accounts moeten nu onder `argon2id` of `bcrypt` vallen en het aantal rijen bij `ONVEILIG_*` en `ONBEKEND_OF_PLAINTEXT` moet `0` zijn.
