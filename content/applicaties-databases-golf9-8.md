---
id: appdb-sql-lateral-join-cross-apply
title: LATERAL JOIN en CROSS APPLY voor gecorreleerde top-N queries
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je met LATERAL JOIN in PostgreSQL en MySQL of CROSS APPLY in SQL Server efficiënte gecorreleerde top-N queries per groep uitvoert.
kind: procedure
platform: PostgreSQL / MySQL / SQL Server
difficulty: gevorderd
tech: [PostgreSQL, MySQL, SQL Server, SQL]
tags: [sql, lateral-join, cross-apply, outer-apply, top-n-per-group, gecorreleerde-subquery, indexen, query-optimalisatie]
wp: [P2-K1-W3, B1-K3-W1]
related: [sql-subqueries-cte-window-functions, sql-window-functions-row-number-per-dbms, appdb-sql-pivoting-crosstab-rapportage]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/queries-table-expressions.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je per klant de drie meest recente bestellingen of per server de laatste vijf foutmeldingen wilt ophalen, schieten standaard `JOIN`-operaties tekort zonder dure volledige tabelscans. Met `LATERAL JOIN` (PostgreSQL en MySQL 8.0.14+) of `CROSS APPLY` (SQL Server) voer je een subquery uit die per rij uit de linker tabel kolommen mag refereren en direct een `LIMIT` of `TOP` kan toepassen via een samengestelde index.

## Werking en kernbegrippen

In een reguliere `JOIN` mag de rechter subquery niet verwijzen naar kolommen uit tabellen aan de linkerkant van de `FROM`-clausule. Een laterale join heft deze beperking op: de database evalueert de rechter subquery conceptueel voor elke rij uit de linker resultaatset. In combinatie met een index op `(klant_id, besteldatum DESC)` kan de query-planner per klant direct de bovenste N rijen uit de B-tree lezen zonder eerst de volledige bestellingentabel te sorteren zoals bij `ROW_NUMBER()` over miljoenen rijen vaak gebeurt.

| Variant | DBMS | Gedrag bij geen overeenkomende rijen | Equivalent |
| --- | --- | --- | --- |
| `INNER JOIN LATERAL (...) ON true` | PostgreSQL, MySQL 8+ | Filtert de linker rij weg | `CROSS APPLY` |
| `LEFT JOIN LATERAL (...) ON true` | PostgreSQL, MySQL 8+ | Behoudt de linker rij met `NULL`-waarden | `OUTER APPLY` |
| `CROSS APPLY (...)` | SQL Server | Filtert de linker rij weg | `INNER JOIN LATERAL` |
| `OUTER APPLY (...)` | SQL Server | Behoudt de linker rij met `NULL`-waarden | `LEFT JOIN LATERAL` |

## Configuratie en commando's

Zorg eerst voor een ondersteunende samengestelde index op de buitenlandse sleutel en de sorteerkolom zodat de database een snelle index-lookup per rij kan doen.

```sql change
-- Index voor snelle top-N lookup per klant (PostgreSQL / MySQL / SQL Server)
CREATE INDEX idx_orders_customer_date
ON orders (customer_id, order_date DESC);
```

In PostgreSQL en MySQL 8.0.14+ gebruik je `LEFT JOIN LATERAL` wanneer klanten zonder bestellingen ook in het resultaat moeten blijven staan.

```sql safe
-- PostgreSQL en MySQL 8.0.14+: laatste 3 bestellingen per actieve klant
SELECT
  c.customer_id,
  c.company_name,
  o.order_id,
  o.order_date,
  o.total_amount
FROM customers AS c
LEFT JOIN LATERAL (
  SELECT order_id, order_date, total_amount
  FROM orders
  WHERE orders.customer_id = c.customer_id
  ORDER BY order_date DESC
  LIMIT 3
) AS o ON true
WHERE c.is_active = true
ORDER BY c.customer_id, o.order_date DESC;
```

In SQL Server schrijf je dezelfde logica met `OUTER APPLY` (of `CROSS APPLY` als je klanten zonder bestellingen wilt uitsluiten).

```sql safe
-- SQL Server (T-SQL): laatste 3 bestellingen per actieve klant
SELECT
  c.customer_id,
  c.company_name,
  o.order_id,
  o.order_date,
  o.total_amount
FROM dbo.customers AS c
OUTER APPLY (
  SELECT TOP (3) order_id, order_date, total_amount
  FROM dbo.orders AS ord
  WHERE ord.customer_id = c.customer_id
  ORDER BY ord.order_date DESC
) AS o
WHERE c.is_active = 1
ORDER BY c.customer_id, o.order_date DESC;
```

## Voorbeeld

Bij een tabel met actieve klanten levert de `LEFT JOIN LATERAL` / `OUTER APPLY` query per klant maximaal drie recente bestellingen terug, en toont klanten zonder bestellingen met lege (`NULL`) ordervelden.

```text output
customer_id | company_name     | order_id | order_date          | total_amount
------------+------------------+----------+---------------------+-------------
101         | Bakkerij Noord   | 9482     | 2026-12-08 14:20:00 | 412.50
101         | Bakkerij Noord   | 9410     | 2026-12-03 09:15:00 | 189.00
101         | Bakkerij Noord   | 9355     | 2026-11-28 16:40:00 | 640.25
102         | Techniek West BV | NULL     | NULL                | NULL
103         | Logistiek Zuid   | 9490     | 2026-12-09 08:05:00 | 1250.00
```

## Veelvoorkomende fouten

- **Ontbrekende `ON true` bij `LEFT JOIN LATERAL`**: in PostgreSQL en MySQL is een `ON`-conditie verplicht bij `JOIN LATERAL`; weglaten geeft een syntaxfout.
- **Geen samengestelde index op `(koppelkolom, sorteerkolom)`**: zonder deze index voert de database voor elke linker rij een volledige scan op de detailtabel uit, wat de uitvoertijd kwadratisch laat oplopen.
- **`CROSS APPLY` gebruiken terwijl lege groepen nodig zijn**: hierdoor verdwijnen klanten of categorieën zonder detailrijen ongemerkt uit rapportages; kies dan `OUTER APPLY` of `LEFT JOIN LATERAL`.
- **Verkeerde keuze bij grote aantallen linker rijen**: als je over miljoenen klanten tegelijk de top-N opvraagt, kan een window function met `ROW_NUMBER()` en één hash- of merge-sort soms sneller zijn dan miljoenen losse nested-loop lookups.

## Controle achteraf

Controleer het uitvoeringsplan om te bevestigen dat de database een `Nested Loop` in combinatie met een `Index Scan` (of `Index Seek` in SQL Server) gebruikt en geen `Seq Scan` of `Table Scan` op de detailtabel.

```sql safe
-- PostgreSQL: controleer uitvoeringsplan en daadwerkelijke I/O
EXPLAIN (ANALYZE, BUFFERS)
SELECT c.customer_id, o.order_id, o.order_date
FROM customers AS c
LEFT JOIN LATERAL (
  SELECT order_id, order_date
  FROM orders
  WHERE orders.customer_id = c.customer_id
  ORDER BY order_date DESC
  LIMIT 3
) AS o ON true
WHERE c.is_active = true;
```

---
id: appdb-sql-pivoting-crosstab-rapportage
title: Rijen naar kolommen draaien met PIVOT en conditionele aggregatie
category: applicaties-databases
subcategory: Databasebeheer
description: Laat zien hoe je rapportagetabellen in SQL van rijen naar kolommen draait met conditionele aggregatie (CASE/FILTER) en de T-SQL PIVOT-operator.
kind: reference
platform: PostgreSQL / MySQL / SQL Server
difficulty: gemiddeld
tech: [PostgreSQL, MySQL, SQL Server, SQL]
tags: [sql, pivot, crosstab, conditionele-aggregatie, case-when, filter-clause, rapportage, group-by]
wp: [B1-K3-W1, P2-K1-W3]
related: [sql-case-expressies, appdb-sql-lateral-join-cross-apply, appdb-sql-star-schema-fact-dimension]
status: practice
errorcodes: []
source: Microsoft SQL Server Documentation | https://learn.microsoft.com/en-us/sql/t-sql/queries/from-using-pivot-and-unpivot | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Operationele databases slaan gegevens genormaliseerd in rijen op, bijvoorbeeld één rij per maand of per status. Voor managementrapportages en dashboards wil je deze waarden vaak naast elkaar als kolommen tonen (een draaitabel of crosstab). Door de juiste pivot-techniek te kiezen schrijf je leesbare, portabele SQL-queries zonder complexe applicatielogica.

## Werking en kernbegrippen

Er zijn twee gangbare manieren om rijen naar kolommen te draaien in SQL: **conditionele aggregatie** (met `CASE WHEN` of de SQL-standaard `FILTER`-clausule in PostgreSQL) en de DBMS-specifieke **`PIVOT`-operator** (onder andere in SQL Server en Oracle). Conditionele aggregatie werkt op vrijwel elke relationele database, maakt het eenvoudig om meerdere statistieken tegelijk te berekenen (zoals zowel aantallen als bedragen) en vereist geen extra extensies.

| Techniek | Ondersteuning | Voordeel | Beperking |
| --- | --- | --- | --- |
| `SUM(CASE WHEN ... THEN ... END)` | PostgreSQL, MySQL, SQL Server, Oracle | Volledig portabel en flexibel bij meerdere aggregaties | Meer typwerk bij veel kolommen |
| `SUM(...) FILTER (WHERE ...)` | PostgreSQL, SQLite | Zeer leesbaar en conform ANSI SQL:2003 | Niet beschikbaar in MySQL of SQL Server |
| `PIVOT (... FOR ... IN (...))` | SQL Server, Oracle | Compacte syntax voor één aggregatie per kolom | Kolomnamen moeten statisch bekend zijn |
| `crosstab()` (`tablefunc`) | PostgreSQL (extensie) | Snel bij grote draaitabellen | Vereist extensie en expliciete kolomdefinitie |

## Configuratie en commando's

Met conditionele aggregatie via `CASE` draai je kwartaalomzet per regio op een manier die identiek werkt in PostgreSQL, MySQL en SQL Server.

```sql safe
-- Portabele conditionele aggregatie (PostgreSQL, MySQL, SQL Server)
SELECT
  region,
  SUM(CASE WHEN quarter = 'Q1' THEN revenue ELSE 0 END) AS q1_revenue,
  SUM(CASE WHEN quarter = 'Q2' THEN revenue ELSE 0 END) AS q2_revenue,
  SUM(CASE WHEN quarter = 'Q3' THEN revenue ELSE 0 END) AS q3_revenue,
  SUM(CASE WHEN quarter = 'Q4' THEN revenue ELSE 0 END) AS q4_revenue,
  SUM(revenue) AS total_revenue
FROM sales_summary
WHERE fiscal_year = 2026
GROUP BY region
ORDER BY region;
```

In PostgreSQL kun je dezelfde query korter en duidelijker schrijven met de `FILTER`-clausule. Gebruik `COALESCE` zodat lege kwartalen `0` in plaats van `NULL` tonen.

```sql safe
-- PostgreSQL: conditionele aggregatie met FILTER
SELECT
  region,
  COALESCE(SUM(revenue) FILTER (WHERE quarter = 'Q1'), 0) AS q1_revenue,
  COALESCE(SUM(revenue) FILTER (WHERE quarter = 'Q2'), 0) AS q2_revenue,
  COALESCE(SUM(revenue) FILTER (WHERE quarter = 'Q3'), 0) AS q3_revenue,
  COALESCE(SUM(revenue) FILTER (WHERE quarter = 'Q4'), 0) AS q4_revenue
FROM sales_summary
WHERE fiscal_year = 2026
GROUP BY region
ORDER BY region;
```

In SQL Server kun je de ingebouwde `PIVOT`-operator inzetten. Selecteer in de bron-subquery alleen de kolommen die nodig zijn voor groepering, draaien en aggregatie.

```sql safe
-- SQL Server (T-SQL): PIVOT-operator
SELECT
  region,
  ISNULL([Q1], 0) AS q1_revenue,
  ISNULL([Q2], 0) AS q2_revenue,
  ISNULL([Q3], 0) AS q3_revenue,
  ISNULL([Q4], 0) AS q4_revenue
FROM (
  SELECT region, quarter, revenue
  FROM dbo.sales_summary
  WHERE fiscal_year = 2026
) AS src
PIVOT (
  SUM(revenue) FOR quarter IN ([Q1], [Q2], [Q3], [Q4])
) AS pvt
ORDER BY region;
```

## Voorbeeld

De output van alle drie de varianten toont één overzichtelijke rij per regio met de kwartaalbedragen als kolommen.

```text output
region | q1_revenue | q2_revenue | q3_revenue | q4_revenue | total_revenue
-------+------------+------------+------------+------------+--------------
Noord  |  124500.00 |  138200.00 |  119800.00 |  162400.00 |     544900.00
Oost   |   98400.00 |  105100.00 |  112000.00 |  131900.00 |     447400.00
West   |  215000.00 |  228900.00 |  204300.00 |  259700.00 |     907900.00
Zuid   |  142300.00 |  151000.00 |       0.00 |  174600.00 |     467900.00
```

## Veelvoorkomende fouten

- **Onbedoelde kolommen in de `PIVOT`-bronquery opnemen**: SQL Server groepeert impliciet op elke overgebleven kolom uit de subquery (zoals `sale_id` of `order_date`), waardoor je veel te veel rijen met `NULL`-waarden krijgt.
- **`ELSE 0` vergeten bij `COUNT(CASE WHEN ...)`**: let op dat `COUNT(0)` de waarde `0` wél meetelt als niet-null! Gebruik voor tellen `COUNT(CASE WHEN ... THEN 1 END)` zonder `ELSE 0`, of `SUM(CASE WHEN ... THEN 1 ELSE 0 END)`.
- **Dynamische kolommen proberen te forceren in statische SQL**: SQL vereist bij compile-tijd bekende kolomnamen; voor een onbekend aantal dynamische kolommen moet je de draaiing in de BI-tool of via geparametriseerde dynamische SQL opbouwen.
- **`NULL`-waarden niet afvangen**: zonder `COALESCE` of `ISNULL` kunnen vervolgberekeningen (zoals `q1_revenue + q2_revenue`) onverwacht `NULL` opleveren.

## Controle achteraf

Vergelijk de som van alle gedraaide kolommen met een ongegroepeerde totaalsom van de brontabel om uit te sluiten dat een nieuwe of onbekende categorie (bijvoorbeeld `'Q5'` of een spelfout) buiten de pivot is gevallen.

```sql safe
-- Controleer of alle waarden uit de brontabel zijn opgenomen
SELECT quarter, COUNT(*) AS rows_count, SUM(revenue) AS quarter_total
FROM sales_summary
WHERE fiscal_year = 2026
GROUP BY quarter
ORDER BY quarter;
```

---
id: appdb-sql-optimistic-vs-pessimistic-locking
title: Optimistic locking versus pessimistic locking in applicaties
category: applicaties-databases
subcategory: Applicatiebeheer
description: Vergelijkt optimistic locking via versiekolommen met pessimistic locking via SELECT FOR UPDATE om lost updates in gelijktijdige applicaties te voorkomen.
kind: concept
platform: PostgreSQL / MySQL / SQL Server
difficulty: gemiddeld
tech: [PostgreSQL, MySQL, SQL Server, SQL]
tags: [locking, optimistic-locking, pessimistic-locking, select-for-update, lost-update, concurrency, transacties, versiekolom]
wp: [P2-K1-W3, B1-K3-W2]
related: [database-locking-deadlocks-concept, database-acid-isolatieniveaus-read-committed-serializable, appdb-sql-skip-locked-job-queue]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/explicit-locking.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer twee gebruikers of API-requests tegelijk hetzelfde record lezen, aanpassen en opslaan, overschrijft de laatste schrijfactie ongemerkt de wijziging van de eerste (een **lost update**). Met de juiste keuze tussen optimistic locking en pessimistic locking bescherm je data-integriteit zonder de doorvoersnelheid van je applicatie onnodig af te knijpen.

## Werking en kernbegrippen

Bij **optimistic locking** ga je ervan uit dat conflicten zeldzaam zijn. De database houdt geen langdurige lock vast tijdens het lezen of terwijl een gebruiker een formulier invult. In plaats daarvan krijgt elke tabel een `version`-kolom (of een `rowversion`-kolom in SQL Server). Bij het opslaan controleert de `UPDATE`-query of het versienummer nog gelijk is aan de gelezen waarde; is het aantal gewijzigde rijen `0`, dan is het record tussentijds gewijzigd en moet de applicatie opnieuw lezen of een foutmelding tonen.

Bij **pessimistic locking** blokkeer je het record direct bij het lezen binnen een korte transactie met `SELECT ... FOR UPDATE` (PostgreSQL/MySQL) of `WITH (UPDLOCK, ROWLOCK)` (SQL Server). Andere transacties moeten wachten tot de eerste een `COMMIT` of `ROLLBACK` uitvoert.

| Eigenschap | Optimistic locking | Pessimistic locking |
| --- | --- | --- |
| Mechanisme | Versiekolom in `WHERE`-clausule | Expliciete rij-lock in databasetransactie |
| Geschikt bij | Veel leesacties, weinig schrijfconflicten, webformulieren | Hoge schrijfcontentie op dezelfde rijen (voorraad, saldo) |
| Risico op deadlocks | Vrijwel nihil | Aanwezig bij meerdere rijen in wisselende volgorde |
| Impact op verbindingen | Geen open transactie nodig tijdens gebruikersinvoer | Transactie moet zo kort mogelijk blijven |
| Afhandeling conflict | Applicatie vangt `0 rows affected` op (retry of melding) | Database laat tweede sessie wachten (of time-out) |

## Configuratie en commando's

Voor optimistic locking voeg je een integer-versiekolom toe en verhoog je deze atomair bij elke geldige `UPDATE`.

```sql change
-- Tabel met versiekolom voor optimistic locking
CREATE TABLE inventory_items (
  item_id BIGINT PRIMARY KEY,
  stock_qty INTEGER NOT NULL CHECK (stock_qty >= 0),
  version INTEGER NOT NULL DEFAULT 1
);
```

De applicatie leest eerst `stock_qty` en `version` (bijvoorbeeld `version = 4`) en stuurt daarna een voorwaardelijke update.

```sql change
-- Optimistic update: slaagt alleen als versie nog 4 is
UPDATE inventory_items
SET stock_qty = stock_qty - 2,
    version = version + 1
WHERE item_id = 5001
  AND version = 4
  AND stock_qty >= 2;
```

Voor pessimistic locking in PostgreSQL en MySQL (InnoDB) vergrendel je de rij expliciet binnen een korte transactie. Gebruik eventueel `NOWAIT` als de applicatie direct een fout wil krijgen in plaats van wachten.

```sql change
-- Pessimistic locking in PostgreSQL / MySQL (InnoDB)
BEGIN;

SELECT stock_qty
FROM inventory_items
WHERE item_id = 5001
FOR UPDATE;

UPDATE inventory_items
SET stock_qty = stock_qty - 2
WHERE item_id = 5001
  AND stock_qty >= 2;

COMMIT;
```

In SQL Server bereik je hetzelfde gedrag met de tabelhints `UPDLOCK` en `ROWLOCK`.

```sql change
-- Pessimistic locking in SQL Server (T-SQL)
BEGIN TRANSACTION;

SELECT stock_qty
FROM dbo.inventory_items WITH (UPDLOCK, ROWLOCK)
WHERE item_id = 5001;

UPDATE dbo.inventory_items
SET stock_qty = stock_qty - 2
WHERE item_id = 5001
  AND stock_qty >= 2;

COMMIT TRANSACTION;
```

## Voorbeeld

Wanneer sessie A en sessie B beide `version = 4` lezen en vrijwel tegelijk opslaan, slaagt sessie A en krijgt sessie B nul gewijzigde rijen terug.

```text output
-- Sessie A:
UPDATE 1

-- Sessie B (met verouderde version = 4):
UPDATE 0
-- Applicatielogica: HTTP 409 Conflict of automatisch opnieuw lezen en herproberen
```

## Veelvoorkomende fouten

- **Pessimistic lock vasthouden over HTTP-requests of gebruikersinvoer**: een open databasetransactie terwijl een gebruiker een scherm open heeft, blokkeert andere gebruikers en put de connection pool uit.
- **Aantal gewijzigde rijen niet controleren bij optimistic locking**: zonder controle op `rowcount == 0` denkt de applicatie ten onrechte dat de update is geslaagd terwijl er niets is opgeslagen.
- **Inconsistente lock-volgorde bij pessimistic locking**: als transactie 1 eerst artikel A en dan B vergrendelt en transactie 2 andersom, ontstaat een deadlock; sorteer ID's altijd oplopend voor je `FOR UPDATE` uitvoert.
- **Tijdstempel (`updated_at`) gebruiken als versiekolom**: bij hoge gelijktijdigheid kunnen twee updates dezelfde milliseconde krijgen; een oplopend geheel getal (`version`) is betrouwbaarder.

## Controle achteraf

Controleer tijdens belastingtests of er geblokkeerde sessies of lock-waits optreden door de actieve locks te inspecteren (voorbeeld voor PostgreSQL).

```sql safe
-- PostgreSQL: controleer wachtende transacties op rij-locks
SELECT
  pid,
  state,
  wait_event_type,
  wait_event,
  now() - xact_start AS xact_duration,
  left(query, 80) AS query_preview
FROM pg_stat_activity
WHERE wait_event_type = 'Lock'
ORDER BY xact_duration DESC;
```

---
id: appdb-sql-skip-locked-job-queue
title: Betrouwbare database-wachtrij bouwen met SELECT FOR UPDATE SKIP LOCKED
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je met SELECT FOR UPDATE SKIP LOCKED een veilige, schaalbare taakwachtrij in PostgreSQL, MySQL of SQL Server bouwt voor meerdere workers.
kind: procedure
platform: PostgreSQL / MySQL / SQL Server
difficulty: gevorderd
tech: [PostgreSQL, MySQL, SQL Server, SQL]
tags: [skip-locked, job-queue, select-for-update, workers, concurrency, achtergrondtaken, locking, outbox-pattern]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-sql-optimistic-vs-pessimistic-locking, database-locking-deadlocks-concept, database-acid-isolatieniveaus-read-committed-serializable]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/sql-select.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elk systeem heeft direct een aparte message broker zoals RabbitMQ of Kafka nodig. Voor achtergrondtaken (zoals e-mails versturen, PDF's genereren of het transactional outbox-patroon) biedt je bestaande relationele database een robuuste wachtrij. Met `SKIP LOCKED` kunnen tientallen worker-processen gelijktijdig taken oppakken zonder dat twee workers dezelfde taak verwerken of op elkaar hoeven te wachten.

## Werking en kernbegrippen

Zonder `SKIP LOCKED` blokkeert `SELECT ... FOR UPDATE` elke tweede worker die dezelfde oudste openstaande taak probeert op te pakken, waardoor je parallelle verwerking alsnog serieel wordt. Met `SKIP LOCKED` slaat de database rijen die al door een andere actieve transactie zijn vergrendeld direct over en pakt de eerstvolgende vrije taak.

Een belangrijk ontwerpprincipe is om de database-transactie voor het **claimen** van de taak zo kort mogelijk te houden: claim de taak in één atomaire query (status van `pending` naar `processing` + `locked_until` tijdstempel), commit direct, voer daarna het trage werk uit (zoals een externe API-call) en markeer de taak tot slot als `done` of `failed`.

| Onderdeel | Functie in de wachtrij | Praktisch advies |
| --- | --- | --- |
| `FOR UPDATE SKIP LOCKED` | Voorkomt dubbele verwerking en lock-wachttijd | Alleen effectief met index op `(status, run_at)` |
| `status` + `locked_until` | Maakt gecrashte workers herstelbaar | Zet leasetijd (bijv. 5 minuten) voor stalled jobs |
| `attempts` + `max_attempts` | Voorkomt oneindige foutlussen | Verhoog `run_at` met exponentiële backoff |
| Partiële index (`WHERE status = 'pending'`) | Houdt de wachtrij-index klein en snel | Voorkomt vertraging door afgeronde historische rijen |

## Configuratie en commando's

Maak eerst de taaktabel en een partiële index aan (voorbeeld voor PostgreSQL).

```sql change
-- PostgreSQL: wachtrijtabel en partiële index voor snelle polling
CREATE TABLE job_queue (
  job_id BIGSERIAL PRIMARY KEY,
  job_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'done', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  run_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_job_queue_pending
ON job_queue (run_at, job_id)
WHERE status = 'pending';
```

In PostgreSQL claim je één of meerdere taken atomair met een CTE en `UPDATE ... RETURNING`.

```sql change
-- PostgreSQL: atomair 1 taak claimen zonder andere workers te blokkeren
WITH next_job AS (
  SELECT job_id
  FROM job_queue
  WHERE status = 'pending'
    AND run_at <= now()
  ORDER BY run_at ASC, job_id ASC
  FOR UPDATE SKIP LOCKED
  LIMIT 1
)
UPDATE job_queue AS q
SET status = 'processing',
    attempts = q.attempts + 1,
    locked_until = now() + INTERVAL '5 minutes'
FROM next_job
WHERE q.job_id = next_job.job_id
RETURNING q.job_id, q.job_type, q.payload, q.attempts;
```

In MySQL 8.0+ gebruik je binnen een transactie `SELECT ... FOR UPDATE SKIP LOCKED` gevolgd door een `UPDATE` op het opgehaalde `job_id`. In SQL Server gebruik je de tabelhints `READPAST` en `UPDLOCK`.

```sql change
-- SQL Server (T-SQL): atomair 1 taak claimen met READPAST + UPDLOCK
WITH next_job AS (
  SELECT TOP (1) job_id, job_type, payload, status, attempts, locked_until
  FROM dbo.job_queue WITH (ROWLOCK, READPAST, UPDLOCK)
  WHERE status = 'pending'
    AND run_at <= SYSUTCDATETIME()
  ORDER BY run_at ASC, job_id ASC
)
UPDATE next_job
SET status = 'processing',
    attempts = attempts + 1,
    locked_until = DATEADD(MINUTE, 5, SYSUTCDATETIME())
OUTPUT INSERTED.job_id, INSERTED.job_type, INSERTED.payload, INSERTED.attempts;
```

## Voorbeeld

Wanneer drie workers exact tegelijk de claim-query uitvoeren op vijf openstaande taken, krijgt elke worker direct een unieke taak zonder wachttijd.

```text output
-- Worker 1:
job_id | job_type       | payload                     | attempts
-------+----------------+-----------------------------+---------
401    | send_invoice   | {"invoice_id": 8821}        | 1

-- Worker 2 (gelijktijdig):
job_id | job_type       | payload                     | attempts
-------+----------------+-----------------------------+---------
402    | send_invoice   | {"invoice_id": 8822}        | 1

-- Worker 3 (gelijktijdig):
job_id | job_type       | payload                     | attempts
-------+----------------+-----------------------------+---------
403    | generate_pdf   | {"report_id": 190}          | 1
```

## Veelvoorkomende fouten

- **De transactie openhouden tijdens het uitvoeren van de taak**: als een externe HTTP-call 30 seconden duurt, blijft de databaseverbinding bezet en kunnen `VACUUM` of andere transacties worden gehinderd; commit altijd direct na het claimen.
- **Geen herstelmechanisme voor vastgelopen taken**: als een worker crasht terwijl een taak op `processing` staat, blijft de taak eeuwig hangen tenzij een periodieke query rijen met `locked_until < now()` terugzet naar `pending`.
- **Afgeronde taken nooit opruimen**: een tabel met tientallen miljoenen `done`-rijen veroorzaakt bloat en tragere scans; verwijder of archiveer oude taken in batches.
- **`SKIP LOCKED` inzetten bij extreem hoge throughput (tienduizenden berichten/sec)**: bij zeer hoge volumes is een gespecialiseerde broker zoals RabbitMQ, NATS of Kafka geschikter om de primaire database te ontlasten.

## Controle achteraf

Controleer regelmatig de verdeling per status en signaleer taken waarvan de leasetijd is verstreken.

```sql safe
-- Overzicht wachtrijstatus en vastgelopen taken
SELECT
  status,
  COUNT(*) AS job_count,
  COUNT(*) FILTER (WHERE status = 'processing' AND locked_until < now()) AS expired_locks
FROM job_queue
GROUP BY status
ORDER BY status;
```

---
id: appdb-sql-audit-trail-trigger-vs-app
title: Wijzigingshistorie (audit trail) met triggers, temporal tables of applicatielaag
category: applicaties-databases
subcategory: Databasebeheer
description: Vergelijkt databasetriggers, system-versioned temporal tables en applicatie-logging voor het betrouwbaar vastleggen van een audit trail.
kind: concept
platform: PostgreSQL / MySQL / SQL Server
difficulty: gemiddeld
tech: [PostgreSQL, SQL Server, MariaDB, SQL]
tags: [audit-trail, triggers, temporal-tables, compliance, logging, wijzigingshistorie, avg, databasebeveiliging]
wp: [B1-K2-W2, P2-K1-W3]
related: [sql-triggers-mysql-tsql-postgresql, appdb-sql-slowly-changing-dimensions-scd2, database-archivering-purging-oude-data]
status: practice
errorcodes: []
source: Microsoft SQL Server Documentation | https://learn.microsoft.com/en-us/sql/relational-databases/tables/temporal-tables | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor financiële administraties, zorgsystemen en AVG-compliance moet vaak aantoonbaar zijn wie wanneer welke gegevens heeft gewijzigd en wat de oude waarde was. De manier waarop je deze wijzigingshistorie (audit trail) vastlegt bepaalt of handmatige databasewijzigingen ook worden gelogd, hoeveel schrijfvertraging optreedt en hoe eenvoudig je historische data terug kunt lezen.

## Werking en kernbegrippen

Er bestaan drie veelgebruikte patronen voor een audit trail:

1. **Applicatielaag**: de applicatie schrijft bij elke actie een audit-record (met gebruikers-ID, IP-adres en reden van wijziging). Dit biedt rijke zakelijke context, maar mist directe SQL-wijzigingen door beheerders of batchscripts.
2. **Databasetriggers**: een `AFTER INSERT/UPDATE/DELETE`-trigger schrijft oude en nieuwe waarden automatisch weg naar een aparte audittabel (vaak als `JSONB` in PostgreSQL). Dit garandeert volledige dekking op databaseniveau, mits de applicatie gebruikerscontext meegeeft via een sessievariabele.
3. **System-versioned temporal tables**: ingebouwd in onder andere SQL Server en MariaDB. De database beheert automatisch geldigheidstijdstempels en een geschiedenistabel, waardoor je met `FOR SYSTEM_TIME AS OF` direct in het verleden kunt kijken.

| Patroon | Legt directe SQL vast | Zakelijke context (wie/waarom) | Schrijfoverhead | Onderhoudslast |
| --- | --- | --- | --- | --- |
| Applicatielaag | Nee | Zeer hoog | Laag tot gemiddeld | Hoog (overal in code bijhouden) |
| Databasetriggers | Ja | Alleen via sessievariabele | Gemiddeld | Gemiddeld (triggers testen bij DDL) |
| Temporal tables | Ja | Beperkt (geen reden, wel tijd) | Laag (engine-niveau) | Laag (automatische historietabel) |

## Configuratie en commando's

In PostgreSQL bouw je een generieke audit-trigger die voor elke gekoppelde tabel oude en nieuwe rijen als `JSONB` opslaat en een optionele applicatiegebruiker uit een sessievariabele leest.

```sql change
-- PostgreSQL: generieke audittabel en triggerfunctie
CREATE TABLE audit_log (
  audit_id BIGSERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  app_user TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  old_data JSONB,
  new_data JSONB
);

CREATE OR REPLACE FUNCTION fn_write_audit_log()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_log (table_name, action, app_user, old_data, new_data)
  VALUES (
    TG_TABLE_NAME,
    TG_OP,
    current_setting('app.current_user', true),
    CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) END,
    CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_customers_audit
AFTER INSERT OR UPDATE OR DELETE ON customers
FOR EACH ROW EXECUTE FUNCTION fn_write_audit_log();
```

De applicatie zet binnen de transactie de ingelogde gebruiker via `SET LOCAL`, zodat de trigger deze automatisch meeneemt (ook bij connection pooling).

```sql change
-- PostgreSQL: gebruikerscontext doorgeven binnen één transactie
BEGIN;
SET LOCAL app.current_user = 'medewerker.jansen';
UPDATE customers SET credit_limit = 15000 WHERE customer_id = 101;
COMMIT;
```

In SQL Server maak je een system-versioned temporal table aan zonder eigen triggercode.

```sql change
-- SQL Server (T-SQL): system-versioned temporal table
CREATE TABLE dbo.customer_contracts (
  contract_id INT PRIMARY KEY,
  customer_id INT NOT NULL,
  monthly_fee DECIMAL(10,2) NOT NULL,
  valid_from DATETIME2 GENERATED ALWAYS AS ROW START NOT NULL,
  valid_to DATETIME2 GENERATED ALWAYS AS ROW END NOT NULL,
  PERIOD FOR SYSTEM_TIME (valid_from, valid_to)
)
WITH (SYSTEM_VERSIONING = ON (HISTORY_TABLE = dbo.customer_contracts_history));
```

## Voorbeeld

Na een wijziging toont de `audit_log`-tabel exact wie de aanpassing deed en welke velden zijn veranderd.

```text output
audit_id | table_name | action | app_user          | changed_at              | old_data                         | new_data
---------+------------+--------+-------------------+-------------------------+----------------------------------+----------------------------------
1204     | customers  | UPDATE | medewerker.jansen | 2026-12-09 10:14:22+01  | {"customer_id":101,"limit":10000}| {"customer_id":101,"limit":15000}
```

## Veelvoorkomende fouten

- **`SET` gebruiken in plaats van `SET LOCAL` bij connection pooling**: zonder `LOCAL` blijft `app.current_user` op de gedeelde verbinding staan en wordt de volgende gebruiker foutief gelogd.
- **Geen retentiebeleid op de audittabel**: een onbeperkt groeiende audittabel vult de schijf en vertraagt backups; partitioneer op maand en archiveer oude partities.
- **Gevoelige persoonsgegevens of wachtwoordhashes ongefilterd loggen**: dit kan botsen met AVG-minimalisatie; strip geheime kolommen in de trigger of versleutel de opslag.
- **Applicatierol `UPDATE`- of `DELETE`-rechten geven op `audit_log`**: een betrouwbare audit trail moet append-only zijn; geef de applicatiegebruiker alleen `INSERT`- en `SELECT`-rechten (of gebruik `SECURITY DEFINER` op de triggerfunctie).

## Controle achteraf

Verifieer dat de trigger gekoppeld is en controleer met een tijdreis-query (in SQL Server) of een recente `SELECT` op `audit_log` dat wijzigingen daadwerkelijk worden vastgelegd.

```sql safe
-- SQL Server: bekijk de stand van contracten op een historisch moment
SELECT contract_id, customer_id, monthly_fee, valid_from, valid_to
FROM dbo.customer_contracts
FOR SYSTEM_TIME AS OF '2026-12-01T00:00:00'
WHERE customer_id = 101;
```

---
id: appdb-sql-multi-tenant-schema-vs-rls
title: Multi-tenant databasepatronen: aparte database, schema of gedeelde tabellen met RLS
category: applicaties-databases
subcategory: Databasebeheer
description: Vergelijkt de drie belangrijkste multi-tenant database-architecturen en laat zien hoe je gedeelde tabellen veilig isoleert met PostgreSQL Row Level Security.
kind: concept
platform: PostgreSQL / SQL Server
difficulty: gevorderd
tech: [PostgreSQL, SQL Server, Row Level Security, Multi-tenancy]
tags: [multi-tenant, rls, row-level-security, schema-per-tenant, database-per-tenant, saas, isolatie, beveiliging]
wp: [P2-K1-W3, B1-K2-W2]
related: [postgresql-row-level-security-rls-basis, appdb-sql-audit-trail-trigger-vs-app, appdb-sql-batch-delete-chunking-locks]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/ddl-rowsecurity.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het ontwerpen van een SaaS-applicatie is de keuze van het multi-tenant databasemodel bepalend voor schaalbaarheid, kosten, migratiesnelheid en dataveiligheid. Een verkeerde keuze leidt later tot onbeheersbare schemamigraties bij duizenden klanten of juist tot datalekken tussen huurders (tenants) door een vergeten `WHERE`-clausule.

## Werking en kernbegrippen

Er zijn drie hoofdmodellen voor multi-tenancy:

1. **Database per tenant (Silo)**: elke klant krijgt een eigen database. Dit biedt de sterkste isolatie, klant-specifieke backups en eenvoudige restore per klant, maar veroorzaakt hoge kosten en complexe connection pooling bij honderden of duizenden klanten.
2. **Schema per tenant (Bridge)**: één database met per klant een eigen schema (bijv. `tenant_101.orders`). Goed beheersbaar tot enkele honderden tenants, maar bij duizenden schema's lopen metadata-catalogi, geheugengebruik en migratietijden sterk op.
3. **Gedeelde tabellen met `tenant_id` en RLS (Pool)**: alle klanten delen dezelfde tabellen met een verplichte `tenant_id`-kolom. Door **Row Level Security (RLS)** in PostgreSQL of SQL Server te activeren, dwingt de database-engine zelf af dat een sessie alleen rijen van de actieve tenant kan lezen of wijzigen.

| Model | Isolatieniveau | Schaalbaarheid (aantal tenants) | Schemamigraties | Restore van 1 klant |
| --- | --- | --- | --- | --- |
| Database per tenant | Zeer hoog | Laag tot gemiddeld (10 - 200) | Traag (per DB) | Zeer eenvoudig |
| Schema per tenant | Hoog | Gemiddeld (50 - 500) | Gemiddeld (per schema) | Eenvoudig (`pg_dump -n`) |
| Gedeeld + RLS | Gemiddeld-hoog (logisch) | Zeer hoog (1.000+) | Zeer snel (1x uitvoeren) | Complexer (filteren uit backup) |

## Configuratie en commando's

In PostgreSQL richt je gedeelde tabellen veilig in met een samengestelde index op `(tenant_id, ...)` en een afgedwongen RLS-policy gekoppeld aan een sessievariabele.

```sql change
-- PostgreSQL: gedeelde tabel met tenant_id en Row Level Security
CREATE TABLE invoices (
  invoice_id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL,
  invoice_number TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_invoices_tenant_created
ON invoices (tenant_id, created_at DESC);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_policy ON invoices
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::uuid);
```

Geef de applicatierol gewone DML-rechten maar nadrukkelijk **geen** `SUPERUSER`- of `BYPASSRLS`-rechten.

```sql admin
-- PostgreSQL: applicatierol zonder BYPASSRLS aanmaken
CREATE ROLE app_saas_user LOGIN PASSWORD '<wachtwoord>' NOBYPASSRLS;
GRANT SELECT, INSERT, UPDATE, DELETE ON invoices TO app_saas_user;
GRANT USAGE, SELECT ON SEQUENCE invoices_invoice_id_seq TO app_saas_user;
```

Binnen elke transactie zet de applicatie de actieve tenant met `SET LOCAL`, zodat connection poolers zoals PgBouncer in transaction mode veilig blijven.

```sql safe
-- PostgreSQL: query uitvoeren binnen tenant-context
BEGIN;
SET LOCAL app.current_tenant = '550e8400-e29b-41d4-a716-446655440000';
SELECT invoice_id, invoice_number, amount FROM invoices;
COMMIT;
```

## Voorbeeld

Zelfs als een ontwikkelaar de `WHERE tenant_id = ...` clausule vergeet in de query, retourneert PostgreSQL uitsluitend de rijen van de ingestelde tenant — of nul rijen als de sessievariabele ontbreekt.

```text output
-- Met app.current_tenant = '550e8400-e29b-41d4-a716-446655440000':
invoice_id | invoice_number | amount
-----------+----------------+--------
1042       | INV-2026-0041  | 850.00
1045       | INV-2026-0042  | 420.00
(2 rows)

-- Zonder ingestelde app.current_tenant (fail-closed):
invoice_id | invoice_number | amount
-----------+----------------+--------
(0 rows)
```

## Veelvoorkomende fouten

- **Applicatie laten verbinden als tabeleigenaar of superuser**: een superuser omzeilt RLS altijd, en een tabeleigenaar omzeilt RLS tenzij `FORCE ROW LEVEL SECURITY` is ingesteld.
- **`tenant_id` niet als eerste kolom in indexen opnemen**: zonder `tenant_id` vooraan in B-tree indexen kan PostgreSQL voor grote tabellen alsnog onnodig veel indexblokken van andere klanten doorzoeken.
- **`SET` in plaats van `SET LOCAL` gebruiken met PgBouncer**: een tenant-ID kan dan lekken naar het volgende request op dezelfde gepoolde backend-verbinding.
- **Unieke constraints zonder `tenant_id`**: een `UNIQUE (invoice_number)` blokkeert klant B wanneer klant A hetzelfde factuurnummer kiest; gebruik altijd `UNIQUE (tenant_id, invoice_number)`.

## Controle achteraf

Controleer in `pg_tables` en `pg_roles` dat RLS actief is op alle gedeelde tabellen en dat de applicatierol geen `rolbypassrls` heeft.

```sql safe
-- Controleer RLS-status en rolrechten
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'invoices';

SELECT rolname, rolsuper, rolbypassrls
FROM pg_roles
WHERE rolname = 'app_saas_user';
```

---
id: appdb-sql-slowly-changing-dimensions-scd2
title: Slowly Changing Dimensions (SCD Type 1 en Type 2) modelleren voor rapportages
category: applicaties-databases
subcategory: Databasebeheer
description: Legt het verschil uit tussen SCD Type 1 en SCD Type 2 en laat zien hoe je historische dimensiewijzigingen betrouwbaar bijhoudt in een datawarehouse.
kind: procedure
platform: PostgreSQL / SQL Server
difficulty: gevorderd
tech: [SQL, PostgreSQL, SQL Server, Data Warehouse]
tags: [scd, scd-type-2, scd-type-1, datawarehouse, dimensietabel, bi, historisch-modelleren, surrogaatsleutel]
wp: [B1-K3-W1, P2-K1-W3]
related: [appdb-sql-star-schema-fact-dimension, appdb-sql-audit-trail-trigger-vs-app, database-normalisatie]
status: practice
errorcodes: []
source: Kimball Group Dimensional Modeling Techniques | https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een klant verhuist naar een andere regio of een product naar een nieuwe categorie wordt verplaatst, moet je in rapportages kiezen: wil je historische omzet onder de nieuwe waarde tonen, of onder de waarde die gold op het moment van de verkoop? Met **Slowly Changing Dimensions (SCD)** leg je deze keuze expliciet vast in je datamodel.

## Werking en kernbegrippen

In dimensioneel modelleren zijn Type 1 en Type 2 het belangrijkst:

- **SCD Type 1 (Overschrijven)**: de oude waarde wordt direct overschreven. Geschikt voor het corrigeren van spelfouten of attributen waarbij historie niet relevant is.
- **SCD Type 2 (Nieuwe rij met geldigheidsperiode)**: bij een relevante wijziging wordt de bestaande dimensierij afgesloten (`valid_to` invullen en `is_current = false`) en wordt een nieuwe rij met een nieuwe **surrogaatsleutel** (`customer_sk`) toegevoegd. De feitentabel verwijst altijd naar de surrogaatsleutel, niet naar de zakelijke sleutel (`customer_bk`).

| Eigenschap | SCD Type 1 | SCD Type 2 |
| --- | --- | --- |
| Gedrag bij wijziging | Overschrijft bestaand record | Sluit oud record af en voegt nieuwe rij toe |
| Historische juistheid | Oude rapportages veranderen mee | Historische cijfers blijven exact kloppen |
| Sleutel in feitentabel | Zakelijke of surrogaatsleutel | Verplicht surrogaatsleutel (`_sk`) |
| Tabelgroei | Geen extra rijen | Groeit bij elke relevante attribuutwijziging |
| Gebruikscase | Typfout in naam, e-mailadres | Klantregio, tariefgroep, afdeling van medewerker |

## Configuratie en commando's

Maak een SCD Type 2 dimensietabel aan met een surrogaatsleutel (`customer_sk`), zakelijke sleutel (`customer_bk`), geldigheidsperiode en een partiële unieke index die afdwingt dat er maximaal één actuele rij per klant bestaat.

```sql change
-- PostgreSQL: SCD Type 2 dimensietabel
CREATE TABLE dim_customer (
  customer_sk BIGSERIAL PRIMARY KEY,
  customer_bk INTEGER NOT NULL,
  company_name TEXT NOT NULL,
  region TEXT NOT NULL,
  valid_from TIMESTAMPTZ NOT NULL,
  valid_to TIMESTAMPTZ NOT NULL DEFAULT '9999-12-31 00:00:00+00',
  is_current BOOLEAN NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX uq_dim_customer_current
ON dim_customer (customer_bk)
WHERE is_current = true;
```

Wanneer een klant (bijv. `customer_bk = 101`) op `2026-12-09` verhuist van regio `'Noord'` naar `'West'`, verwerk je dit atomair binnen één transactie: eerst de oude actuele rij afsluiten, daarna de nieuwe versie invoegen.

```sql change
-- PostgreSQL: atomaire SCD Type 2 update bij regioswitch
BEGIN;

UPDATE dim_customer
SET valid_to = '2026-12-09 00:00:00+00',
    is_current = false
WHERE customer_bk = 101
  AND is_current = true
  AND region IS DISTINCT FROM 'West';

INSERT INTO dim_customer (customer_bk, company_name, region, valid_from, valid_to, is_current)
SELECT 101, 'Bakkerij Noord', 'West', '2026-12-09 00:00:00+00', '9999-12-31 00:00:00+00', true
WHERE NOT EXISTS (
  SELECT 1
  FROM dim_customer
  WHERE customer_bk = 101 AND is_current = true
);

COMMIT;
```

Bij het laden van nieuwe verkoopfeiten koppel je altijd op `customer_bk` én `is_current = true` (of op het tijdstempel tussen `valid_from` en `valid_to` bij historische reloads).

```sql safe
-- Omzet per regio volgens de regio op het moment van de verkoop
SELECT
  d.region,
  SUM(f.net_amount) AS total_revenue
FROM fact_sales AS f
JOIN dim_customer AS d ON d.customer_sk = f.customer_sk
GROUP BY d.region
ORDER BY d.region;
```

## Voorbeeld

In de dimensietabel zijn beide versies van klant `101` zichtbaar, elk met een eigen surrogaatsleutel en niet-overlappende geldigheidsperiode.

```text output
customer_sk | customer_bk | company_name   | region | valid_from             | valid_to               | is_current
------------+-------------+----------------+--------+------------------------+------------------------+-----------
12          | 101         | Bakkerij Noord | Noord  | 2025-01-01 00:00:00+00 | 2026-12-09 00:00:00+00 | f
89          | 101         | Bakkerij Noord | West   | 2026-12-09 00:00:00+00 | 9999-12-31 00:00:00+00 | t
```

## Veelvoorkomende fouten

- **Feitentabel koppelen op `customer_bk` in plaats van `customer_sk`**: hierdoor vermenigvuldigen rijen (fan-out) zodra een klant twee versies heeft, waardoor omzettotalen dubbel worden geteld.
- **Ongewijzigde attributen toch een nieuwe versie laten aanmaken**: zonder vergelijking met `IS DISTINCT FROM` (die ook `NULL`-waarden correct vergelijkt) ontstaan bij elke ETL-run dubbele versies.
- **Overlappende of gapende datums tussen `valid_to` en `valid_from`**: hanteer een half-open interval `[valid_from, valid_to)` waarbij de `valid_to` van de oude rij exact gelijk is aan de `valid_from` van de nieuwe rij.
- **Vergeten dat `is_current` uniek moet zijn per zakelijke sleutel**: zonder partiële unieke index kan een foutieve ETL-batch twee actuele rijen tegelijk veroorzaken.

## Controle achteraf

Controleer na een ETL-run of elke zakelijke sleutel exact één actuele rij heeft en of er geen ongeldige datumbereiken (`valid_from >= valid_to`) bestaan.

```sql safe
-- Validatie van SCD Type 2 integriteit
SELECT customer_bk, COUNT(*) AS current_rows
FROM dim_customer
WHERE is_current = true
GROUP BY customer_bk
HAVING COUNT(*) <> 1;

SELECT customer_sk, customer_bk, valid_from, valid_to
FROM dim_customer
WHERE valid_from >= valid_to;
```

---
id: appdb-sql-star-schema-fact-dimension
title: Sterschema (Star Schema) met feiten- en dimensietabellen ontwerpen voor BI
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je een sterschema met feiten- en dimensietabellen ontwerpt voor snelle, foutloze BI-rapportages en analytische queries.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [SQL, Data Warehouse, BI, PostgreSQL, SQL Server]
tags: [star-schema, sterschema, feitentabel, dimensietabel, olap, bi, datamodellering, normalisatie]
wp: [B1-K3-W1, P2-K1-W3]
related: [appdb-sql-slowly-changing-dimensions-scd2, database-normalisatie, appdb-sql-pivoting-crosstab-rapportage]
status: practice
errorcodes: []
source: Kimball Group Dimensional Modeling Techniques | https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Operationele databases (OLTP) zijn sterk genormaliseerd (3NF) om dubbele opslag en schrijfanomalieën te voorkomen, maar dwingen BI-rapportages tot complexe queries met tien of meer `JOIN`-operaties. Met een **sterschema (Star Schema)** structureer je gegevens rondom centrale meetwaarden (feiten) en beschrijvende context (dimensies), wat rapportages overzichtelijker en aanzienlijk sneller maakt.

## Werking en kernbegrippen

In een sterschema staat één **feitentabel** in het midden, omringd door gedenormaliseerde **dimensietabellen** (zoals datum, klant, product en vestiging). De feitentabel bevat numerieke, optelbare meetwaarden (zoals `quantity`, `net_amount`, `cost_amount`) en buitenlandse sleutels naar de dimensies. Het belangrijkste ontwerpbeginsel is het expliciet vastleggen van de **grain** (granulariteit): wat vertegenwoordigt precies één rij in de feitentabel (bijvoorbeeld één orderregel per factuur)?

| Kenmerk | OLTP (3NF genormaliseerd) | OLAP (Sterschema) |
| --- | --- | --- |
| Doel | Snelle, consistente transacties | Snelle aggregaties en BI-rapportages |
| Aantal joins per rapport | Hoog (6 - 15 tabellen) | Laag (meestal 1 join per dimensie) |
| Redundantie | Minimaal (geen dubbele tekstvelden) | Bewust toegestaan in dimensietabellen |
| Sleutels | Natuurlijke of auto-increment sleutels | Surrogaatsleutels (`_sk`) en `date_key` (`YYYYMMDD`) |
| Schrijfpatroon | Veel kleine `INSERT`/`UPDATE`/`DELETE` | Periodieke bulk-loads (ETL/ELT) |

## Configuratie en commando's

Hieronder zie je een beknopt sterschema voor verkooprapportage met een datumdimensie, een gedenormaliseerde productdimensie (inclusief categorie- en merkkolommen in dezelfde tabel) en een feitentabel op orderregelniveau.

```sql change
-- Dimensietabel voor kalenderdatums (sleutel als YYYYMMDD integer)
CREATE TABLE dim_date (
  date_key INTEGER PRIMARY KEY,
  full_date DATE NOT NULL UNIQUE,
  calendar_year SMALLINT NOT NULL,
  calendar_quarter CHAR(2) NOT NULL,
  month_number SMALLINT NOT NULL,
  month_name TEXT NOT NULL,
  is_weekend BOOLEAN NOT NULL
);

-- Gedenormaliseerde productdimensie (geen losse categorie- of merktabel)
CREATE TABLE dim_product (
  product_sk BIGSERIAL PRIMARY KEY,
  product_sku TEXT NOT NULL,
  product_name TEXT NOT NULL,
  category_name TEXT NOT NULL,
  brand_name TEXT NOT NULL
);

-- Feitentabel met grain = 1 rij per orderregel
CREATE TABLE fact_sales (
  sales_id BIGSERIAL PRIMARY KEY,
  date_key INTEGER NOT NULL REFERENCES dim_date (date_key),
  product_sk BIGINT NOT NULL REFERENCES dim_product (product_sk),
  customer_sk BIGINT NOT NULL REFERENCES dim_customer (customer_sk),
  quantity INTEGER NOT NULL,
  net_amount NUMERIC(12,2) NOT NULL,
  cost_amount NUMERIC(12,2) NOT NULL
);

CREATE INDEX idx_fact_sales_date_product
ON fact_sales (date_key, product_sk);
```

Door de platte structuur van het sterschema zijn complexe analytische vragen met enkele simpele joins te beantwoorden.

```sql safe
-- Kwartaalomzet en brutomarge per productcategorie in 2026
SELECT
  dt.calendar_quarter,
  p.category_name,
  SUM(f.quantity) AS units_sold,
  SUM(f.net_amount) AS revenue,
  SUM(f.net_amount - f.cost_amount) AS gross_margin
FROM fact_sales AS f
JOIN dim_date AS dt ON dt.date_key = f.date_key
JOIN dim_product AS p ON p.product_sk = f.product_sk
WHERE dt.calendar_year = 2026
GROUP BY dt.calendar_quarter, p.category_name
ORDER BY dt.calendar_quarter, revenue DESC;
```

## Voorbeeld

De rapportagequery levert direct geaggregeerde kerncijfers op zonder subqueries of geneste joins.

```text output
calendar_quarter | category_name | units_sold | revenue   | gross_margin
-----------------+---------------+------------+-----------+-------------
Q1               | Netwerk       | 420        | 184200.00 | 61400.00
Q1               | Storage       | 195        | 142800.00 | 45900.00
Q2               | Netwerk       | 465        | 201500.00 | 68100.00
Q2               | Storage       | 210        | 158400.00 | 51200.00
```

## Veelvoorkomende fouten

- **Verschillende granulariteiten mengen in één feitentabel**: bijvoorbeeld verzendkosten op orderniveau opslaan op elke orderregel leidt bij `SUM(shipping_cost)` tot dubbeltellingen; verdeel ze proportioneel of maak een aparte order-feitentabel.
- **Dimensies alsnog verder normaliseren (onnodig Snowflake-schema)**: losse tabellen voor `dim_subcategory` en `dim_category` maken BI-modellen (zoals Power BI) complexer en leveren bij moderne databases zelden relevante schijfwinst op.
- **Geen aparte datumdimensie (`dim_date`) gebruiken**: zonder `dim_date` moet elke rapportage zelf boekjaren, feestdagen en weeknummers berekenen, wat foutgevoelig en traag is.
- **Vergeten om `NULL`-verwijzingen af te vangen**: gebruik in dimensietabellen een standaard `'Onbekend'`-rij (bijvoorbeeld `product_sk = -1`) zodat feiten zonder bekende dimensiewaarde niet wegvallen bij een `INNER JOIN`.

## Controle achteraf

Controleer of alle feiten aansluiten op bestaande dimensierijen en of de totaalomzet in `fact_sales` overeenkomt met het bronsysteem.

```sql safe
-- Controleer op ontbrekende dimensiekoppelingen (moet 0 zijn)
SELECT COUNT(*) AS orphan_facts
FROM fact_sales AS f
LEFT JOIN dim_product AS p ON p.product_sk = f.product_sk
WHERE p.product_sk IS NULL;
```

---
id: appdb-sql-collation-accent-case-insensitive
title: Case-insensitive en accent-insensitive zoeken en sorteren in SQL
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je hoofdletter- en accentongevoelig zoekt en sorteert in PostgreSQL, MySQL en SQL Server met behoud van indexgebruik.
kind: reference
platform: PostgreSQL / MySQL / SQL Server
difficulty: gemiddeld
tech: [PostgreSQL, MySQL, SQL Server, ICU Collation]
tags: [collation, case-insensitive, accent-insensitive, icu, unaccent, indexen, zoeken, sorteren]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-collation-charset-utf8mb4-problemen, appdb-sql-lateral-join-cross-apply, appdb-sql-batch-delete-chunking-locks]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/collation.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers zoeken op `cafe`, `Café` of `CAFE` en verwachten dezelfde resultaten, maar de standaardinstellingen verschillen sterk per DBMS. Waar SQL Server en MySQL standaard vaak hoofdletterongevoelig zijn, is PostgreSQL standaard hoofdletter- en accentgevoelig. Met de juiste **collation** of functionele index zorg je voor voorspelbaar zoek- en sorteergedrag zonder dat je queries terugvallen op trage volledige tabelscans.

## Werking en kernbegrippen

Een **collation** bepaalt de regels voor het vergelijken en sorteren van tekenreeksen. De afkortingen in collation-namen geven het gedrag aan:
- `CI` vs. `CS`: Case-Insensitive (hoofdletterongevoelig) versus Case-Sensitive.
- `AI` vs. `AS`: Accent-Insensitive (accentongevoelig, `é = e`) versus Accent-Sensitive.

In PostgreSQL 12+ kun je **niet-deterministische ICU-collations** aanmaken met `deterministic = false` en `colStrength=primary` (zowel CI als AI). Houd er rekening mee dat een `LOWER(kolom)` in een `WHERE`-clausule een gewone B-tree index onbruikbaar maakt, tenzij je een bijbehorende functionele index aanmaakt of een CI-collation op de kolom gebruikt.

| DBMS | Standaardgedrag | Aanbevolen CI+AI oplossing | Index-ondersteuning |
| --- | --- | --- | --- |
| PostgreSQL 12+ | Case- & accent-sensitive | ICU collation (`colStrength=primary`) of `unaccent` + `lower` | B-tree op kolom met collation (geen `LIKE` op non-deterministic) |
| MySQL 8.0+ | `utf8mb4_0900_ai_ci` (CI + AI) | Standaard al CI en AI | Volledig ondersteund in B-tree indexen |
| SQL Server | Meestal `..._CI_AS` (CI, wel accentgevoelig) | Collation met `_CI_AI` (bijv. `Latin1_General_100_CI_AI_SC_UTF8`) | Volledig ondersteund als kolom-collation |

## Configuratie en commando's

In PostgreSQL maak je een eigen niet-deterministische ICU-collation aan voor hoofdletter- en accentongevoelige vergelijkingen en unieke constraints (bijvoorbeeld voor e-mailadressen of plaatsnamen).

```sql change
-- PostgreSQL 12+: niet-deterministische ICU collation (CI + AI)
CREATE COLLATION nd_nl_ci_ai (
  provider = icu,
  locale = 'nl-NL-u-ks-level1',
  deterministic = false
);

CREATE TABLE locations (
  location_id SERIAL PRIMARY KEY,
  city_name TEXT COLLATE nd_nl_ci_ai NOT NULL UNIQUE
);

INSERT INTO locations (city_name) VALUES ('Café de Zwaan'), ('België');
```

Wanneer je in PostgreSQL ook met `LIKE` of `ILIKE` accentongevoelig wilt zoeken (wat niet kan op een niet-deterministische collation), gebruik je de extensie `unaccent` in combinatie met een `IMMUTABLE` wrapper-functie en een functionele index.

```sql change
-- PostgreSQL: functionele index voor snelle CI-zoekopdrachten met LOWER()
CREATE INDEX idx_customers_email_lower
ON customers (lower(email));
```

In MySQL 8.0+ kies je `utf8mb4_0900_ai_ci` voor CI+AI, of `utf8mb4_0900_as_cs` wanneer je exacte overeenkomsten wilt afdwingen.

```sql safe
-- MySQL 8.0+: kolom- of query-niveau collation controleren
SELECT city_name
FROM locations
WHERE city_name COLLATE utf8mb4_0900_ai_ci = 'belgie';
```

In SQL Server stel je de gewenste `_CI_AI`-collation bij voorkeur direct op kolom- of databaseniveau in, zodat een `COLLATE` in de `WHERE`-clausule geen index-seek blokkeert.

```sql change
-- SQL Server: kolom met CI + AI collation
CREATE TABLE dbo.locations (
  location_id INT IDENTITY(1,1) PRIMARY KEY,
  city_name NVARCHAR(100) COLLATE Latin1_General_100_CI_AI NOT NULL
);

CREATE INDEX idx_locations_city ON dbo.locations (city_name);
```

## Voorbeeld

Met de `nd_nl_ci_ai` collation in PostgreSQL vindt een exacte `=`-vergelijking zonder `LOWER()` direct rijen met hoofdletters en accenten, en blokkeert de `UNIQUE`-constraint dubbele invoer zoals `'belgie'`.

```text output
SELECT city_name FROM locations WHERE city_name = 'belgie';
 city_name
-----------
 België
(1 row)

INSERT INTO locations (city_name) VALUES ('CAFE DE ZWAAN');
ERROR:  duplicate key value violates unique constraint "locations_city_name_key"
DETAIL:  Key (city_name)=(CAFE DE ZWAAN) already exists.
```

## Veelvoorkomende fouten

- **`COLLATE` alleen in de `WHERE`-clausule plaatsen**: in SQL Server en MySQL voorkomt een afwijkende `COLLATE` op de geïndexeerde kolom in `WHERE` het gebruik van een efficiënte index-seek; pas de collation op de kolom zelf aan.
- **`LIKE` gebruiken op een niet-deterministische collation in PostgreSQL**: PostgreSQL geeft hierop de foutmelding `nondeterministic collations are not supported for LIKE`; gebruik voor patroonzoeken een genormaliseerde kolom of `pg_trgm` + `unaccent`.
- **OS-collation upgrades onderschatten in PostgreSQL**: bij een `glibc`-upgrade kunnen B-tree indexen corrupt raken; gebruik bij voorkeur ICU-collations en voer `REINDEX` uit na grote bibliotheekupdates.
- **Unieke e-mailadressen zonder CI-controle**: als `Jan@Example.nl` en `jan@example.nl` beide worden opgeslagen ontstaan dubbele accounts en inlogfouten.

## Controle achteraf

Controleer de daadwerkelijke collation van tabellen en kolommen en bevestig via het uitvoeringsplan dat zoekqueries de index gebruiken.

```sql safe
-- PostgreSQL: controleer kolom-collation
SELECT column_name, collation_name
FROM information_schema.columns
WHERE table_name = 'locations' AND column_name = 'city_name';
```

---
id: appdb-sql-batch-delete-chunking-locks
title: Miljoenen rijen veilig verwijderen in batches (chunking)
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je grote hoeveelheden historische data in kleine batches verwijdert zonder langdurige locks, volle transactielogs of replicatievertraging.
kind: procedure
platform: PostgreSQL / MySQL / SQL Server
difficulty: gevorderd
tech: [PostgreSQL, MySQL, SQL Server, SQL]
tags: [batch-delete, chunking, purging, locking, transactielog, replicatie-lag, vacuum, onderhoud]
wp: [P2-K1-W3, B1-K3-W2]
related: [database-archivering-purging-oude-data, database-locking-deadlocks-concept, appdb-sql-skip-locked-job-queue]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/routine-vacuuming.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een enkele `DELETE FROM events WHERE created_at < '2025-01-01'` op een tabel met 50 miljoen rijen kan een productieomgeving volledig platleggen. De database bouwt enorme transactielogs (WAL/binlog/LDF) op, vergrendelt miljoenen rijen of escaleert naar een volledige tabel-lock, en veroorzaakt minutenlange replicatievertraging. Door in gecontroleerde batches (**chunking**) met korte pauzes te verwijderen, houd je productie responsief.

## Werking en kernbegrippen

Bij een grote `DELETE` moet het DBMS alle verwijderde rijen in de undo/rollback-log bewaren tot de transactie commit. Door het werk op te knippen in aparte transacties van bijvoorbeeld 1.000 tot 10.000 rijen:
- Blijven rij-locks kort en treedt in SQL Server geen lock escalation (standaard rond ~5.000 locks) op naar een tabel-lock.
- Kan de transactielog tussentijds worden hergebruikt of gearchiveerd.
- Kunnen read-replica's de wijzigingen geleidelijk bijhouden zonder grote replication lag.
- Krijgt `autovacuum` (PostgreSQL) de kans om dode tuples tussentijds op te ruimen.

| Parameter / Keuze | Richtwaarde | Aandachtspunt |
| --- | --- | --- |
| Batchgrootte | `1.000` tot `5.000` rijen | In SQL Server onder ~4.500 blijven om lock escalation te voorkomen |
| Pauze tussen batches | `50ms` tot `500ms` | Geeft replicatie, I/O en checkpoints ademruimte |
| Ondersteunende index | Index op `(created_at, id)` | Voorkomt dat elke batch de volledige tabel moet scannen |
| Alternatief bij >30% van tabel | Partitionering (`DROP TABLE` / `TRUNCATE`) | Direct vrijgeven van schijfruimte zonder bloat of lange DELETE |

## Configuratie en commando's

In PostgreSQL verwijder je batches per aparte transactie vanuit een script of met een `DO`-blok alleen als je een procedure (`CALL`) gebruikt die tussentijds mag committen (een standaard `DO`-blok draait namelijk als één transactie!). Gebruik daarom een `PROCEDURE` met `COMMIT` (PostgreSQL 11+) of een extern Bash/Python-script.

```sql change
-- PostgreSQL 11+: stored procedure die per batch van 5000 rijen commit
CREATE OR REPLACE PROCEDURE purge_old_events(
  p_cutoff TIMESTAMPTZ,
  p_batch_size INTEGER DEFAULT 5000
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  LOOP
    WITH batch AS (
      SELECT event_id
      FROM app_events
      WHERE created_at < p_cutoff
      ORDER BY created_at, event_id
      LIMIT p_batch_size
    )
    DELETE FROM app_events AS e
    USING batch
    WHERE e.event_id = batch.event_id;

    GET DIAGNOSTICS v_deleted = ROW_COUNT;
    COMMIT;

    EXIT WHEN v_deleted = 0;
    PERFORM pg_sleep(0.2);
  END LOOP;
END;
$$;
```

Roep de procedure buiten een expliciete transactie aan.

```sql admin
-- PostgreSQL: veilig opschonen starten
CALL purge_old_events('2025-01-01 00:00:00+00', 5000);
```

In SQL Server gebruik je een `WHILE`-lus met `DELETE TOP (4000)` en `WAITFOR DELAY` zodat elke iteratie een aparte impliciete transactie vormt onder de grens voor lock escalation.

```sql admin
-- SQL Server (T-SQL): batch delete met pauze
DECLARE @rows INT = 1;

WHILE @rows > 0
BEGIN
  DELETE TOP (4000)
  FROM dbo.app_events
  WHERE created_at < '2025-01-01T00:00:00';

  SET @rows = @@ROWCOUNT;
  IF @rows > 0
    WAITFOR DELAY '00:00:00.200';
END;
```

In MySQL (InnoDB) werkt `DELETE FROM app_events WHERE created_at < '2025-01-01' ORDER BY created_at LIMIT 5000;` in een lus vanuit een onderhoudsscript met `autocommit = 1`.

## Voorbeeld

Tijdens het uitvoeren van een extern onderhoudsscript met voortgangslogging zie je constante batchtijden en een stabiele replicatievertraging.

```text output
[2026-12-09 02:00:01] Batch 1: 5000 rijen verwijderd (142 ms) | replica_lag: 0.1 s
[2026-12-09 02:00:02] Batch 2: 5000 rijen verwijderd (138 ms) | replica_lag: 0.2 s
[2026-12-09 02:00:02] Batch 3: 5000 rijen verwijderd (145 ms) | replica_lag: 0.1 s
...
[2026-12-09 02:08:44] Batch 400: 1840 rijen verwijderd (61 ms) | totaal: 1996840 rijen
```

## Veelvoorkomende fouten

- **De lus binnen één grote transactie (`BEGIN ... COMMIT`) draaien**: dan heb je alle nadelen van een enkele gigantische `DELETE` (lange locks en volle log) plus extra lus-overhead; elke batch moet zijn eigen `COMMIT` hebben.
- **Geen index op de filterkolom (`created_at`)**: elke batch scant dan opnieuw miljoenen rijen om 5.000 kandidaten te vinden, waardoor het proces uren of dagen duurt.
- **Vergeten dat `DELETE` in PostgreSQL geen schijfruimte teruggeeft aan het OS**: de ruimte wordt pas hergebruikt na `VACUUM` (en alleen aan het OS teruggegeven via `pg_repack`, `VACUUM FULL` of tabelpartitionering).
- **Verwijderen in een tabel met `ON DELETE CASCADE` zonder index op de kindtabel**: elke verwijderde oudere rij triggert dan een volledige tabelscan op de gekoppelde kindtabel.

## Controle achteraf

Controleer na afloop in PostgreSQL het aantal dode tuples (`n_dead_tup`) en draai zo nodig een reguliere `VACUUM (ANALYZE)` zodat de query-planner actuele statistieken heeft.

```sql admin
-- PostgreSQL: dode tuples controleren en statistieken bijwerken
SELECT relname, n_live_tup, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables
WHERE relname = 'app_events';

VACUUM (ANALYZE) app_events;
```
