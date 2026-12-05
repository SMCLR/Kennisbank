---
id: sql-select-basis
title: SQL SELECT: gegevens opvragen (MySQL/MariaDB en SQL Server)
category: applicaties-databases
subcategory: SQL
description: Rijen opvragen met SELECT, WHERE, ORDER BY en het beperken van het aantal rijen (LIMIT versus TOP en OFFSET FETCH).
kind: command
platform: MySQL/MariaDB, Microsoft SQL Server
version: MySQL 8.0/8.4, MariaDB 10.x/11.x, SQL Server 2016 of nieuwer; syntaxis per product kan verschillen
difficulty: beginner
tech: [SQL, MySQL, MariaDB, SQL Server]
tags: [select, query, where, order by, limit, top, offset fetch, paginering, pagination, rijen beperken, zoeken in database, like, distinct, null]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-insert-update-delete, sql-join-group-by-having, sql-create-alter-drop, sql-transacties-indexen]
rights: Leesrechten (SELECT) op de tabel
status: official
errorcodes: [1064, 1054, 1146, 102, 207, 208]
source: MySQL 8.4 Reference Manual - SELECT Statement | https://dev.mysql.com/doc/refman/8.4/en/select.html | official | MySQL 8.4
source: SELECT (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/queries/select-transact-sql | official | SQL Server documentatie
source: ORDER BY clause (Transact-SQL), OFFSET en FETCH | https://learn.microsoft.com/en-us/sql/t-sql/queries/select-order-by-clause-transact-sql | official | SQL Server documentatie
---
## Doel

Met `SELECT` lees je gegevens uit een of meer tabellen. Het commando verandert niets in de database en is daarom het veiligste SQL-commando om mee te oefenen. De voorbeelden gebruiken een tabel `klanten` met de kolommen `klant_id`, `voornaam`, `achternaam`, `plaats` en `email`.

## Wanneer gebruik je dit?

- Je wilt controleren welke gegevens in een tabel staan voordat je iets wijzigt.
- Je zoekt een klant, bestelling of gebruiker op een voorwaarde.
- Je wilt een top-10 of een pagina met resultaten (paginering) tonen.

## Commando's

De basisvorm is in beide databases gelijk: kolommen kiezen, tabel noemen, filteren, sorteren.

```sql safe
SELECT voornaam, achternaam, plaats
FROM klanten
WHERE plaats = 'Utrecht'
ORDER BY achternaam ASC;
```

Het beperken van het aantal rijen verschilt per product.

**MySQL/MariaDB** gebruikt `LIMIT` (en `OFFSET`):

```sql safe
SELECT voornaam, achternaam
FROM klanten
ORDER BY achternaam
LIMIT 10 OFFSET 20;
```

**SQL Server** gebruikt `TOP` voor de eerste rijen, of `OFFSET ... FETCH` voor paginering. `OFFSET` en `FETCH` zijn alleen geldig samen met `ORDER BY`.

```sql safe
SELECT TOP (10) voornaam, achternaam
FROM dbo.klanten
ORDER BY achternaam;

SELECT voornaam, achternaam
FROM dbo.klanten
ORDER BY achternaam
OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY;
```

Veelgebruikte filters, in beide databases geldig:

```sql safe
SELECT * FROM klanten WHERE plaats IN ('Utrecht', 'Zeist');
SELECT * FROM klanten WHERE achternaam LIKE 'de %';
SELECT * FROM klanten WHERE klant_id BETWEEN 100 AND 200;
SELECT * FROM klanten WHERE email IS NULL;
SELECT DISTINCT plaats FROM klanten;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `SELECT kolommen` | Welke kolommen je terugkrijgt; `*` betekent alle kolommen |
| `FROM` | De tabel (SQL Server: meestal met schema, bijvoorbeeld `dbo.klanten`) |
| `WHERE` | Filter op rijen, wordt toegepast voor het groeperen |
| `ORDER BY` | Sortering; `ASC` (standaard) of `DESC` |
| `LIMIT n OFFSET m` | MySQL/MariaDB: n rijen, na het overslaan van m rijen |
| `TOP (n)` | SQL Server: eerste n rijen |
| `OFFSET m ROWS FETCH NEXT n ROWS ONLY` | SQL Server: paginering, vereist `ORDER BY` |

## Voorbeeld

Zoek de vijf eerste klanten uit Utrecht, alfabetisch op achternaam.

```sql safe
SELECT klant_id, voornaam, achternaam
FROM klanten
WHERE plaats = 'Utrecht'
ORDER BY achternaam
LIMIT 5;
```

## Verwachte uitvoer

In de MySQL-client krijg je een tabel en een samenvatting (voorbeeld met fictieve gegevens):

```text output
+----------+----------+------------+
| klant_id | voornaam | achternaam |
+----------+----------+------------+
|       14 | Sanne    | Bakker     |
|        3 | Pieter   | de Vries   |
+----------+----------+------------+
2 rows in set (0.00 sec)
```

SQL Server toont de resultaatset en daarna een melding zoals `(2 rows affected)`.

## Veelvoorkomende fouten

- **Syntaxfout bij `LIMIT` of `TOP`**: je gebruikt de syntaxis van het verkeerde product. `TOP` bestaat niet in MySQL (fout 1064), `LIMIT` niet in SQL Server (fout 102).
- **`Unknown column` (MySQL 1054) of `Invalid column name` (SQL Server 207)**: typfout in de kolomnaam of de kolom bestaat niet in deze tabel.
- **`Table ... doesn't exist` (MySQL 1146) of `Invalid object name` (SQL Server 208)**: verkeerde database geselecteerd (`USE databasenaam;`) of het schema ontbreekt (`dbo.`).
- **`WHERE kolom = NULL` geeft niets**: vergelijk met `IS NULL` of `IS NOT NULL`.
- **Paginering geeft wisselende rijen**: zonder `ORDER BY` is de volgorde niet gegarandeerd. Sorteer altijd op een uniek veld.
- **Hoofdlettergevoeligheid**: dit hangt af van de collation van kolom of database. Vaak is die niet hoofdlettergevoelig, maar ga daar niet blind van uit.

## Controle achteraf

Controleer het aantal rijen met `SELECT COUNT(*) FROM klanten WHERE plaats = 'Utrecht';` en vergelijk dat met wat je verwacht. Laat bij twijfel eerst een `COUNT(*)` lopen voordat je dezelfde `WHERE` in een `UPDATE` of `DELETE` gebruikt.

## Waarschuwingen

> [!TIP] Vermijd `SELECT *` in applicaties en scripts. Noem de kolommen die je nodig hebt; dat is sneller en breekt niet als iemand een kolom toevoegt.

> [!INFO] Tekst staat tussen enkele quotes. MySQL accepteert standaard ook dubbele quotes voor tekst, SQL Server niet (daar zijn dubbele quotes bedoeld voor namen). Gebruik daarom altijd enkele quotes. Voor Unicode-tekst in SQL Server gebruik je het voorvoegsel `N'...'`.

> [!INFO] Let op de volgorde bij `LIMIT a, b` in MySQL: dat is eerst de offset, dan het aantal. De leesbaardere vorm `LIMIT b OFFSET a` voorkomt verwarring.
---
id: sql-insert-update-delete
title: SQL INSERT, UPDATE en DELETE veilig gebruiken
category: applicaties-databases
subcategory: SQL
description: Gegevens toevoegen, wijzigen en verwijderen, met een vaste werkwijze om fouten te voorkomen en te testen in een transactie.
kind: command
platform: MySQL/MariaDB, Microsoft SQL Server
version: MySQL 8.0/8.4 (InnoDB), MariaDB 10.x/11.x (InnoDB), SQL Server 2016 of nieuwer; gedrag per product kan verschillen
difficulty: gemiddeld
tech: [SQL, MySQL, MariaDB, SQL Server]
tags: [insert, update, delete, truncate, rollback, where vergeten, gegevens wijzigen, rijen verwijderen, dml, rowcount, safe updates, transactie testen]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-select-basis, sql-transacties-indexen, sql-create-alter-drop, sql-backup-restore]
rights: INSERT, UPDATE of DELETE op de tabel
status: official
errorcodes: [1062, 1175, 1451, 1452, 1406, 1048, 2627, 2601, 547, 515, 8152]
source: MySQL 8.4 Reference Manual - INSERT Statement | https://dev.mysql.com/doc/refman/8.4/en/insert.html | official | MySQL 8.4
source: MySQL 8.4 Reference Manual - UPDATE Statement | https://dev.mysql.com/doc/refman/8.4/en/update.html | official | MySQL 8.4
source: MySQL 8.4 Reference Manual - DELETE Statement | https://dev.mysql.com/doc/refman/8.4/en/delete.html | official | MySQL 8.4
source: UPDATE (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/queries/update-transact-sql | official | SQL Server documentatie
source: DELETE (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/statements/delete-transact-sql | official | SQL Server documentatie
---
## Doel

`INSERT` voegt rijen toe, `UPDATE` wijzigt bestaande rijen en `DELETE` verwijdert rijen. Alle drie veranderen gegevens. Een vergeten `WHERE` raakt de hele tabel. Dit artikel geeft een vaste werkwijze: eerst kijken, dan in een transactie proberen, dan pas vastleggen.

## Wanneer gebruik je dit?

- Je moet een foutieve waarde corrigeren in een beheertabel.
- Je voegt testgegevens of beginwaarden toe.
- Je ruimt verouderde rijen op.

## Commando's

Toevoegen (beide databases gelijk; meerdere rijen in een statement):

```sql change
INSERT INTO klanten (voornaam, achternaam, plaats, email)
VALUES ('Sanne', 'Bakker', 'Utrecht', 'sanne.bakker@example.com'),
       ('Pieter', 'de Vries', 'Zeist', 'pieter.devries@example.com');
```

Wijzigen en verwijderen, steeds met `WHERE`:

```sql change
UPDATE klanten SET plaats = 'Amersfoort' WHERE klant_id = 14;

DELETE FROM klanten WHERE klant_id = 99;
```

**Stap 1: kijk eerst met SELECT** welke rijen je raakt. Gebruik exact dezelfde `WHERE`.

```sql safe
SELECT klant_id, voornaam, plaats FROM klanten WHERE klant_id = 14;
```

**Stap 2: probeer in een transactie.** MySQL/MariaDB (tabellen moeten InnoDB zijn):

```sql change
START TRANSACTION;
UPDATE klanten SET plaats = 'Amersfoort' WHERE plaats = 'Utrecht';
SELECT ROW_COUNT();
SELECT klant_id, plaats FROM klanten WHERE plaats = 'Amersfoort';
ROLLBACK;
```

SQL Server:

```sql change
BEGIN TRANSACTION;
UPDATE dbo.klanten SET plaats = N'Amersfoort' WHERE plaats = N'Utrecht';
SELECT @@ROWCOUNT AS aantal_rijen;
ROLLBACK TRANSACTION;
```

Klopt het aantal rijen en de inhoud? Herhaal dan hetzelfde blok en vervang `ROLLBACK` door `COMMIT` (SQL Server: `COMMIT TRANSACTION`). Klopt het niet, laat `ROLLBACK` staan: er is dan niets gewijzigd.

In SQL Server kun je met `OUTPUT` direct zien wat er gewijzigd is:

```sql change
UPDATE dbo.klanten
SET plaats = N'Amersfoort'
OUTPUT deleted.klant_id, deleted.plaats AS oud, inserted.plaats AS nieuw
WHERE klant_id = 14;
```

Alles verwijderen uit een tabel is een apart, zwaarder commando:

```sql danger
TRUNCATE TABLE klanten_test;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `INSERT INTO tabel (kolommen) VALUES (...)` | Voegt een of meer rijen toe; noem de kolommen altijd expliciet |
| `UPDATE tabel SET kolom = waarde WHERE ...` | Wijzigt kolommen van de rijen die aan de voorwaarde voldoen |
| `DELETE FROM tabel WHERE ...` | Verwijdert de rijen die aan de voorwaarde voldoen |
| `ROW_COUNT()` (MySQL) | Aantal rijen geraakt door het laatste wijzigende statement |
| `@@ROWCOUNT` (SQL Server) | Aantal rijen geraakt door het vorige statement |
| `OUTPUT` (SQL Server) | Toont oude (`deleted`) en nieuwe (`inserted`) waarden |

## Voorbeeld

Een klant is verhuisd. Controleer, wijzig en leg pas vast als het aantal rijen exact 1 is.

```sql change
START TRANSACTION;
UPDATE klanten SET plaats = 'Amersfoort' WHERE klant_id = 14;
SELECT ROW_COUNT();
```

Is het resultaat `1`, voer dan `COMMIT;` uit. Is het iets anders, voer dan `ROLLBACK;` uit en controleer je `WHERE`.

## Verwachte uitvoer

```text output
Query OK, 1 row affected (0.01 sec)
Rows matched: 1  Changed: 1  Warnings: 0
```

SQL Server meldt `(1 row affected)`.

## Veelvoorkomende fouten

- **`Duplicate entry ... for key` (MySQL 1062)**, **`Violation of UNIQUE KEY constraint` (SQL Server 2627)** of **`Cannot insert duplicate key row` (2601)**: de waarde bestaat al in een kolom met een unieke eis.
- **`Cannot add or update a child row` (MySQL 1452)** en **`Cannot delete or update a parent row` (MySQL 1451)**: een foreign key verhindert de actie. SQL Server meldt beide gevallen met fout 547 (`conflicted with the FOREIGN KEY constraint`).
- **`Column cannot be null` (MySQL 1048)** of **fout 515 (SQL Server)**: je laat een verplichte kolom leeg.
- **`Data too long for column` (MySQL 1406)** of **`String or binary data would be truncated` (SQL Server 8152; in nieuwere versies kan dit fout 2628 zijn)**: de waarde past niet in de kolom.
- **`You are using safe update mode...` (MySQL 1175)**: de MySQL-client staat in veilige modus (`sql_safe_updates`) en je `UPDATE` of `DELETE` gebruikt geen sleutelkolom of `LIMIT`. Pas je `WHERE` aan; zet de modus niet zomaar uit.

## Controle achteraf

Vraag de gewijzigde rijen op met een `SELECT` en vergelijk het totaal met je verwachting (`SELECT COUNT(*) ...`). Controleer ook dat de rest van de tabel niet geraakt is, bijvoorbeeld door het totaal aantal rijen voor en na te vergelijken.

## Waarschuwingen

> [!WAARSCHUWING] Een `UPDATE` of `DELETE` zonder `WHERE` raakt alle rijen. Maak vooraf een back-up (zie het artikel over back-up en restore) en test altijd eerst met `SELECT` en een transactie.

> [!WAARSCHUWING] MySQL voert DDL-statements zoals `TRUNCATE TABLE` en `DROP TABLE` direct uit met een impliciete commit; die kun je niet terugdraaien met `ROLLBACK`. In SQL Server zijn ze wel transactioneel. Test destructieve commando's op een kopie van de tabel.

> [!INFO] Een transactie houdt locks vast. Laat een geopende transactie nooit staan: andere gebruikers raken geblokkeerd. Sluit altijd af met `COMMIT` of `ROLLBACK`.
---
id: sql-create-alter-drop
title: SQL CREATE, ALTER en DROP: tabellen, primary key, foreign key en constraints
category: applicaties-databases
subcategory: SQL
description: Tabellen aanmaken, wijzigen en verwijderen, inclusief sleutels en constraints, met de verschillen tussen AUTO_INCREMENT en IDENTITY.
kind: command
platform: MySQL/MariaDB, Microsoft SQL Server
version: MySQL 8.0/8.4 (InnoDB), MariaDB 10.x/11.x, SQL Server 2016 of nieuwer; syntaxis per product kan verschillen
difficulty: gemiddeld
tech: [SQL, MySQL, MariaDB, SQL Server, DDL]
tags: [create table, alter table, drop table, primary key, foreign key, constraint, unique, default, check, auto_increment, identity, ddl, tabel aanmaken, kolom toevoegen, schema, datamodel]
wp: [P2-K1-W3, P2-K1-W1]
related: [sql-insert-update-delete, sql-join-group-by-having, database-normalisatie, sql-backup-restore, sql-transacties-indexen]
rights: CREATE, ALTER en DROP op de database (of db_owner / db_ddladmin in SQL Server)
status: official
errorcodes: [1050, 1051, 1146, 1215, 1217, 3780, 2714, 3726, 3729]
source: MySQL 8.4 Reference Manual - CREATE TABLE Statement | https://dev.mysql.com/doc/refman/8.4/en/create-table.html | official | MySQL 8.4
source: MySQL 8.4 Reference Manual - ALTER TABLE Statement | https://dev.mysql.com/doc/refman/8.4/en/alter-table.html | official | MySQL 8.4
source: CREATE TABLE (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/statements/create-table-transact-sql | official | SQL Server documentatie
source: ALTER TABLE (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/statements/alter-table-transact-sql | official | SQL Server documentatie
---
## Doel

Met DDL (Data Definition Language) leg je de structuur van een database vast: tabellen, kolommen, sleutels en regels (constraints). Een goed ontwerp voorkomt dubbele of tegenstrijdige gegevens. Een primary key identificeert elke rij eenduidig; een foreign key koppelt een rij aan een rij in een andere tabel.

## Wanneer gebruik je dit?

- Je bouwt een nieuwe database of voegt een tabel toe voor een nieuwe applicatie.
- Je breidt een tabel uit met een kolom of wijzigt een kolomtype.
- Je legt relaties vast tussen tabellen, zoals `bestellingen` naar `klanten`.

## Commando's

**MySQL/MariaDB**, tabel met `AUTO_INCREMENT`, primary key en unieke e-mail:

```sql change
CREATE TABLE klanten (
  klant_id   INT NOT NULL AUTO_INCREMENT,
  voornaam   VARCHAR(50)  NOT NULL,
  achternaam VARCHAR(80)  NOT NULL,
  email      VARCHAR(120) NOT NULL,
  aangemaakt DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (klant_id),
  CONSTRAINT uq_klanten_email UNIQUE (email)
) ENGINE=InnoDB;
```

**SQL Server**, dezelfde tabel met `IDENTITY`:

```sql change
CREATE TABLE dbo.klanten (
  klant_id   INT IDENTITY(1,1) NOT NULL,
  voornaam   NVARCHAR(50)  NOT NULL,
  achternaam NVARCHAR(80)  NOT NULL,
  email      NVARCHAR(120) NOT NULL,
  aangemaakt DATETIME2     NOT NULL
             CONSTRAINT df_klanten_aangemaakt DEFAULT SYSDATETIME(),
  CONSTRAINT pk_klanten PRIMARY KEY (klant_id),
  CONSTRAINT uq_klanten_email UNIQUE (email)
);
```

Tweede tabel met foreign key en een controle-regel (MySQL/MariaDB; in SQL Server vervang je `AUTO_INCREMENT` door `IDENTITY(1,1)` en laat je `ENGINE=InnoDB` weg):

```sql change
CREATE TABLE bestellingen (
  bestel_id   INT NOT NULL AUTO_INCREMENT,
  klant_id    INT NOT NULL,
  besteldatum DATE NOT NULL,
  totaal      DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (bestel_id),
  CONSTRAINT fk_bestellingen_klant FOREIGN KEY (klant_id)
    REFERENCES klanten (klant_id) ON DELETE RESTRICT,
  CONSTRAINT ck_bestellingen_totaal CHECK (totaal >= 0)
) ENGINE=InnoDB;
```

Een kolom toevoegen en wijzigen. Let op het verschil:

```sql change
ALTER TABLE klanten ADD COLUMN telefoon VARCHAR(20) NULL;
ALTER TABLE klanten MODIFY COLUMN telefoon VARCHAR(30) NULL;
```

```sql change
ALTER TABLE dbo.klanten ADD telefoon NVARCHAR(20) NULL;
ALTER TABLE dbo.klanten ALTER COLUMN telefoon NVARCHAR(30) NULL;
```

Een foreign key achteraf toevoegen werkt in beide producten met `ALTER TABLE ... ADD CONSTRAINT ... FOREIGN KEY ... REFERENCES ...`. Verwijderen van een foreign key verschilt:

```sql change
ALTER TABLE bestellingen DROP FOREIGN KEY fk_bestellingen_klant;
```

```sql change
ALTER TABLE dbo.bestellingen DROP CONSTRAINT fk_bestellingen_klant;
```

Verwijderen van een tabel is destructief. Test eerst op een kopie.

```sql danger
DROP TABLE klanten_kopie;
```

Veilig oefenen met een kopie. MySQL/MariaDB kopieert de structuur met `LIKE`; SQL Server kopieert met `SELECT INTO` alleen de kolommen en gegevens, niet de sleutels:

```sql change
CREATE TABLE klanten_kopie LIKE klanten;
```

```sql change
SELECT * INTO dbo.klanten_kopie FROM dbo.klanten;
```

## Parameters

| Onderdeel | MySQL/MariaDB | SQL Server |
|---|---|---|
| Automatisch nummer | `AUTO_INCREMENT` | `IDENTITY(begin, stap)` |
| Kolom toevoegen | `ADD COLUMN` | `ADD` (zonder `COLUMN`) |
| Kolom wijzigen | `MODIFY COLUMN` of `CHANGE COLUMN` | `ALTER COLUMN` |
| Foreign key verwijderen | `DROP FOREIGN KEY naam` | `DROP CONSTRAINT naam` |
| Datum/tijd standaardwaarde | `CURRENT_TIMESTAMP` | `SYSDATETIME()` of `GETDATE()` |
| Engine | `ENGINE=InnoDB` (vereist voor foreign keys en transacties) | niet van toepassing |
| DDL in transactie | Nee, impliciete commit | Ja, terug te draaien |

Geef constraints altijd een eigen naam (`pk_`, `fk_`, `uq_`, `ck_`, `df_`). Dan kun je ze later gericht wijzigen of verwijderen.

## Voorbeeld

Een klant moet een telefoonnummer krijgen en een bestelling moet aan een klant gekoppeld zijn. Gebruik de statements hierboven in deze volgorde: eerst `klanten`, dan `bestellingen`. Bij het verwijderen is de volgorde omgekeerd: eerst `bestellingen`, dan `klanten`.

## Verwachte uitvoer

```text output
Query OK, 0 rows affected (0.03 sec)
```

SQL Server meldt `Commands completed successfully.`

## Veelvoorkomende fouten

- **`Table ... already exists` (MySQL 1050)** of **`There is already an object named ... in the database` (SQL Server 2714)**: de tabel bestaat al. Gebruik `CREATE TABLE IF NOT EXISTS` (MySQL) of controleer eerst.
- **`Unknown table` (MySQL 1051)**: je probeert een niet bestaande tabel te verwijderen. `DROP TABLE IF EXISTS naam` voorkomt de fout (ook in SQL Server 2016 en nieuwer).
- **`Cannot add foreign key constraint` (MySQL 1215, soms 3780)**: de kolomtypes van beide tabellen verschillen (bijvoorbeeld `INT` tegenover `INT UNSIGNED`), de verwijzende kolom heeft geen index of de tabel is geen InnoDB. Maak de typen identiek.
- **`Cannot delete or update a parent row` (MySQL 1217 of 1451) / fout 3726 (SQL Server)**: een andere tabel verwijst nog naar deze tabel. Verwijder eerst de kindtabel of de foreign key.
- **Fout 3729 (SQL Server)**: je wilt een object verwijderen waar een constraint of ander object nog van afhangt.
- **Kolom wijzigen faalt omdat er een default-constraint op staat (SQL Server)**: verwijder eerst de constraint met `ALTER TABLE ... DROP CONSTRAINT naam`.

## Controle achteraf

MySQL/MariaDB: `SHOW CREATE TABLE bestellingen;` toont de volledige definitie, `DESCRIBE klanten;` de kolommen. SQL Server: `EXEC sp_help 'dbo.klanten';` of een query op `INFORMATION_SCHEMA.COLUMNS` en `sys.foreign_keys`.

```sql safe
SHOW CREATE TABLE bestellingen;
```

```sql safe
SELECT name, type_desc FROM sys.objects WHERE parent_object_id = OBJECT_ID('dbo.klanten');
```

## Waarschuwingen

> [!WAARSCHUWING] `DROP TABLE` en `ALTER TABLE ... DROP COLUMN` verwijderen gegevens permanent. In MySQL is er geen terugdraaien. Maak vooraf een back-up en voer het commando eerst uit op een testdatabase.

> [!WAARSCHUWING] Op grote tabellen kan `ALTER TABLE` de tabel lang vergrendelen. Plan wijzigingen buiten kantooruren en test de duur op een kopie.

> [!INFO] MariaDB en MySQL wijken in details van elkaar af (bijvoorbeeld bij `CHECK`, `JSON` en rollen). Raadpleeg bij twijfel de handleiding van het product dat je echt gebruikt.
---
id: sql-join-group-by-having
title: SQL JOIN, GROUP BY, HAVING en ORDER BY
category: applicaties-databases
subcategory: SQL
description: Tabellen combineren met JOIN en gegevens samenvatten met GROUP BY, HAVING en ORDER BY, inclusief verschillen tussen MySQL en SQL Server.
kind: command
platform: MySQL/MariaDB, Microsoft SQL Server
version: MySQL 8.0/8.4, MariaDB 10.x/11.x, SQL Server 2016 of nieuwer; syntaxis per product kan verschillen
difficulty: gemiddeld
tech: [SQL, MySQL, MariaDB, SQL Server]
tags: [join, inner join, left join, group by, having, order by, count, sum, aggregatie, aggregate, samenvatten, rapport, only_full_group_by, tabellen koppelen]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-select-basis, sql-create-alter-drop, sql-transacties-indexen, database-normalisatie]
rights: Leesrechten (SELECT) op de betrokken tabellen
status: official
errorcodes: [1055, 8120, 1052, 209]
source: MySQL 8.4 Reference Manual - JOIN Clause | https://dev.mysql.com/doc/refman/8.4/en/join.html | official | MySQL 8.4
source: MySQL 8.4 Reference Manual - MySQL Handling of GROUP BY | https://dev.mysql.com/doc/refman/8.4/en/group-by-handling.html | official | MySQL 8.4
source: SELECT - GROUP BY (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/queries/select-group-by-transact-sql | official | SQL Server documentatie
source: SELECT - HAVING (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/queries/select-having-transact-sql | official | SQL Server documentatie
---
## Doel

Gegevens staan verspreid over tabellen. Met `JOIN` combineer je rijen uit meerdere tabellen via een gemeenschappelijke kolom (meestal primary key en foreign key). Met `GROUP BY` vat je rijen samen in groepen, met `HAVING` filter je op die groepen en met `ORDER BY` bepaal je de volgorde.

## Wanneer gebruik je dit?

- Je wilt bestellingen met de naam van de klant tonen.
- Je wilt weten hoeveel bestellingen en welke omzet elke klant heeft.
- Je zoekt klanten zonder bestellingen of alleen klanten boven een bepaalde omzet.

## Commando's

Voorbeeldtabellen: `klanten (klant_id, voornaam, achternaam, plaats)` en `bestellingen (bestel_id, klant_id, besteldatum, totaal)`.

**INNER JOIN** geeft alleen rijen met een match in beide tabellen:

```sql safe
SELECT k.achternaam, b.bestel_id, b.totaal
FROM klanten AS k
INNER JOIN bestellingen AS b ON b.klant_id = k.klant_id
ORDER BY k.achternaam, b.besteldatum;
```

**LEFT JOIN** behoudt alle rijen van de linkertabel; kolommen van de rechtertabel zijn `NULL` zonder match. Zo vind je klanten zonder bestelling:

```sql safe
SELECT k.klant_id, k.achternaam
FROM klanten AS k
LEFT JOIN bestellingen AS b ON b.klant_id = k.klant_id
WHERE b.bestel_id IS NULL;
```

**GROUP BY met aggregatiefuncties** (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`):

```sql safe
SELECT k.klant_id, k.achternaam,
       COUNT(b.bestel_id) AS aantal_bestellingen,
       SUM(b.totaal)      AS omzet
FROM klanten AS k
INNER JOIN bestellingen AS b ON b.klant_id = k.klant_id
GROUP BY k.klant_id, k.achternaam
HAVING SUM(b.totaal) > 500
ORDER BY omzet DESC;
```

In MySQL/MariaDB mag je de alias `omzet` ook in `HAVING` gebruiken. In SQL Server mag dat niet; herhaal daar de expressie (`HAVING SUM(b.totaal) > 500`). `ORDER BY omzet DESC` werkt in beide.

Top 5 omzet: MySQL/MariaDB sluit af met `LIMIT 5`; SQL Server gebruikt `SELECT TOP (5) ...` aan het begin van de query.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `INNER JOIN` | Alleen rijen met match in beide tabellen |
| `LEFT JOIN` | Alle rijen links, plus match rechts of `NULL` |
| `RIGHT JOIN` | Spiegelbeeld van `LEFT JOIN`; wissel liever de tabellen om |
| `FULL OUTER JOIN` | SQL Server: alle rijen van beide kanten. MySQL kent dit niet; gebruik `LEFT JOIN` en `RIGHT JOIN` gecombineerd met `UNION` |
| `ON` | De koppelvoorwaarde, meestal `kindtabel.fk = oudertabel.pk` |
| `GROUP BY` | Kolommen waarop je groepeert |
| `HAVING` | Filter op groepen (na aggregatie); `WHERE` filtert voor aggregatie |
| `ORDER BY` | Sortering; wordt als laatste uitgevoerd |

Logische volgorde van uitvoering: `FROM` en `JOIN`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `ORDER BY`.

## Voorbeeld

Welke klanten hebben samen meer dan 500 euro besteld in 2026?

```sql safe
SELECT k.achternaam, SUM(b.totaal) AS omzet
FROM klanten AS k
INNER JOIN bestellingen AS b ON b.klant_id = k.klant_id
WHERE b.besteldatum >= '2026-01-01' AND b.besteldatum < '2027-01-01'
GROUP BY k.klant_id, k.achternaam
HAVING SUM(b.totaal) > 500;
```

## Verwachte uitvoer

```text output
+------------+--------+
| achternaam | omzet  |
+------------+--------+
| Bakker     | 742.50 |
| de Vries   | 615.00 |
+------------+--------+
2 rows in set (0.00 sec)
```

Dit zijn fictieve voorbeeldwaarden.

## Veelvoorkomende fouten

- **`... isn't in GROUP BY` (MySQL 1055, `ONLY_FULL_GROUP_BY`)** en **`Column ... is invalid in the select list because it is not contained in either an aggregate function or the GROUP BY clause` (SQL Server 8120)**: elke kolom in `SELECT` die geen aggregaat is, moet in `GROUP BY` staan.
- **Te veel rijen na een JOIN**: je koppelvoorwaarde mist of is onvolledig; elke combinatie van rijen komt dan terug (kruisproduct). Controleer de `ON`-clausule.
- **`Column ... in field list is ambiguous` (MySQL 1052) of `Ambiguous column name` (SQL Server 209)**: dezelfde kolomnaam bestaat in twee tabellen. Zet de alias ervoor (`k.klant_id`).
- **`WHERE` met een aggregaat**: `WHERE SUM(totaal) > 500` mag niet. Gebruik `HAVING`.
- **`LEFT JOIN` die toch als `INNER JOIN` werkt**: een filter op de rechtertabel in `WHERE` (bijvoorbeeld `b.totaal > 0`) gooit de `NULL`-rijen weg. Zet zulke filters in de `ON`-clausule.

## Controle achteraf

Controleer steekproefsgewijs een groep handmatig: `SELECT SUM(totaal) FROM bestellingen WHERE klant_id = 14;` moet gelijk zijn aan de waarde in je rapport. Controleer met `COUNT(*)` of het aantal rijen na de join logisch is.

## Waarschuwingen

> [!TIP] Gebruik korte aliassen (`k`, `b`) en geef elke kolom het alias-voorvoegsel. Dat voorkomt dubbelzinnige kolomnamen en maakt queries leesbaar.

> [!INFO] Zonder `ORDER BY` is de volgorde van een resultaat niet gegarandeerd, ook niet als het er in een test toevallig altijd hetzelfde uitziet.
---
id: sql-gebruikers-rollen-rechten
title: Databasegebruikers, rollen en rechten (MySQL/MariaDB en SQL Server)
category: applicaties-databases
subcategory: Beveiliging en beheer
description: Een applicatiegebruiker aanmaken met minimale rechten: CREATE USER en GRANT in MySQL, CREATE LOGIN, CREATE USER en ALTER ROLE in SQL Server.
kind: procedure
platform: MySQL/MariaDB, Microsoft SQL Server
version: MySQL 8.0/8.4, MariaDB 10.x/11.x, SQL Server 2016 of nieuwer; rollen werken in MariaDB anders dan in MySQL
difficulty: gemiddeld
tech: [SQL, MySQL, MariaDB, SQL Server, Security]
tags: [create user, grant, revoke, create login, alter role, db_datareader, least privilege, minimale rechten, rechten database, toegang database, wachtwoord, applicatieaccount, role, rol]
wp: [P2-K1-W3, P2-K2-W1, B1-K3-W2]
related: [sql-select-basis, sql-backup-restore, sql-create-alter-drop, cia-triad-least-privilege]
rights: MySQL: CREATE USER en GRANT OPTION (bijvoorbeeld root). SQL Server: ALTER ANY LOGIN en rechten in de database (bijvoorbeeld sysadmin of db_owner)
status: official
errorcodes: [1045, 1044, 1142, 1396, 18456, 229]
source: MySQL 8.4 Reference Manual - CREATE USER Statement | https://dev.mysql.com/doc/refman/8.4/en/create-user.html | official | MySQL 8.4
source: MySQL 8.4 Reference Manual - GRANT Statement | https://dev.mysql.com/doc/refman/8.4/en/grant.html | official | MySQL 8.4
source: CREATE LOGIN (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/statements/create-login-transact-sql | official | SQL Server documentatie
source: CREATE USER (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/statements/create-user-transact-sql | official | SQL Server documentatie
source: ALTER ROLE (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/statements/alter-role-transact-sql | official | SQL Server documentatie
source: GRANT Object Permissions (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/statements/grant-object-permissions-transact-sql | official | SQL Server documentatie
---
## Doel

Een applicatie hoort nooit als beheerder (`root` of `sa`) met de database te verbinden. Je maakt een eigen account met alleen de rechten die nodig zijn (least privilege). Dan beperkt een lek of een fout in de applicatie de schade.

## Wanneer gebruik je dit?

- Een nieuwe webapplicatie of een rapportagetool heeft toegang nodig tot een database.
- Een collega mag lezen, maar niet wijzigen.
- Je controleert of een account niet te veel rechten heeft.

## Procedure

De twee producten bouwen rechten verschillend op.

| Aspect | MySQL/MariaDB | SQL Server |
|---|---|---|
| Account | Een `gebruiker@host` (bijvoorbeeld `'webapp'@'localhost'`) | Twee lagen: een login op serverniveau en een user in de database |
| Rechten geven | `GRANT ... ON db.tabel TO gebruiker` | `GRANT ... ON object TO user` of lid worden van een rol |
| Rollen | `CREATE ROLE` en `GRANT rol TO gebruiker` (MySQL 8.0 en nieuwer, MariaDB 10.0.5 en nieuwer) | Vaste databaserollen (`db_datareader`, `db_datawriter`) en eigen rollen |
| Herladen | Niet nodig na `CREATE USER` of `GRANT` | Niet nodig |

### MySQL/MariaDB

Verbind als beheerder (`mysql -u root -p`) en voer uit:

```sql change
CREATE USER 'webapp'@'localhost' IDENTIFIED BY 'Vervang-Dit-Wachtwoord-1!';
GRANT SELECT, INSERT, UPDATE ON winkel.* TO 'webapp'@'localhost';
SHOW GRANTS FOR 'webapp'@'localhost';
```

Rechten later intrekken of de gebruiker verwijderen:

```sql change
REVOKE INSERT ON winkel.* FROM 'webapp'@'localhost';
DROP USER 'webapp'@'localhost';
```

Met een rol beheer je rechten voor meerdere gebruikers op een plek (MySQL 8.x):

```sql change
CREATE ROLE 'app_lezer';
GRANT SELECT ON winkel.* TO 'app_lezer';
GRANT 'app_lezer' TO 'webapp'@'localhost';
SET DEFAULT ROLE 'app_lezer' TO 'webapp'@'localhost';
```

> [!VERIFIEER] In MariaDB heet de laatste regel `SET DEFAULT ROLE app_lezer FOR 'webapp'@'localhost';`. Controleer de syntaxis voor jouw versie in de MariaDB-handleiding.

### SQL Server

Maak een login aan in `master` (of een willekeurige database; het is een serverobject) en een user in de doeldatabase:

```sql change admin
CREATE LOGIN webapp WITH PASSWORD = 'Vervang-Dit-Wachtwoord-1!', CHECK_POLICY = ON;
GO
USE winkel;
GO
CREATE USER webapp FOR LOGIN webapp;
ALTER ROLE db_datareader ADD MEMBER webapp;
GRANT INSERT, UPDATE ON dbo.bestellingen TO webapp;
GO
```

Voor een Windows-account gebruik je `CREATE LOGIN [DOMEIN\gebruiker] FROM WINDOWS;`. Een eigen rol voor meerdere gebruikers:

```sql change admin
CREATE ROLE app_schrijver;
GRANT INSERT, UPDATE ON dbo.bestellingen TO app_schrijver;
ALTER ROLE app_schrijver ADD MEMBER webapp;
```

Rechten intrekken (`REVOKE`) of expliciet weigeren (`DENY`, dat wint van `GRANT`):

```sql change admin
REVOKE INSERT ON dbo.bestellingen FROM webapp;
DENY DELETE ON dbo.bestellingen TO webapp;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `IDENTIFIED BY` (MySQL) | Wachtwoord van de gebruiker |
| `'gebruiker'@'host'` (MySQL) | Het host-deel beperkt waarvandaan verbonden mag worden (`localhost`, een IP-adres of `%` voor overal) |
| `ON winkel.*` (MySQL) | Rechten op alle tabellen in database `winkel` |
| `CHECK_POLICY = ON` (SQL Server) | Past de Windows-wachtwoordbeleid toe op de login |
| `db_datareader` / `db_datawriter` | Vaste databaserollen: alle tabellen lezen / schrijven |
| `ADD MEMBER` | Voegt een user toe aan een rol (SQL Server 2012 en nieuwer) |

## Voorbeeld

Een webshop leest producten en schrijft bestellingen. Maak een gebruiker `webapp` aan die alleen `SELECT` heeft op de database en `INSERT` op `bestellingen`; geef geen `DELETE` en geen rechten op andere databases.

## Verwachte uitvoer

`SHOW GRANTS` in MySQL (voorbeeld):

```text output
+---------------------------------------------------------------------+
| Grants for webapp@localhost                                         |
+---------------------------------------------------------------------+
| GRANT USAGE ON *.* TO `webapp`@`localhost`                          |
| GRANT SELECT, INSERT, UPDATE ON `winkel`.* TO `webapp`@`localhost`  |
+---------------------------------------------------------------------+
```

`USAGE` betekent: mag verbinden, geen rechten op serverniveau.

## Veelvoorkomende fouten

- **`Access denied for user ... (using password: YES)` (MySQL 1045)**: verkeerd wachtwoord of host. `'webapp'@'localhost'` is een andere gebruiker dan `'webapp'@'%'`.
- **`Access denied for user ... to database` (1044)** of **`command denied` (1142)**: het recht ontbreekt voor de database of het object.
- **`Operation CREATE USER failed` (1396)**: de gebruiker bestaat al. Gebruik `ALTER USER` om het wachtwoord te wijzigen.
- **`Login failed for user` (SQL Server 18456)**: foute inloggegevens, login uitgeschakeld, of de instantie staat alleen Windows-authenticatie toe. Het foutnummer `state` in het SQL Server-foutenlogboek geeft de precieze oorzaak.
- **`The SELECT permission was denied` (SQL Server 229)**: de user heeft geen recht op dit object.
- **User bestaat in de database maar kan niet inloggen (SQL Server)**: de user is niet gekoppeld aan een login (verweesde user na een restore op een andere server).

## Controle achteraf

MySQL: `SHOW GRANTS FOR 'webapp'@'localhost';` en test door in te loggen als die gebruiker en een niet-toegestane actie te proberen. SQL Server:

```sql safe
SELECT dp.name, dp.type_desc, r.name AS rol
FROM sys.database_principals AS dp
LEFT JOIN sys.database_role_members AS m ON m.member_principal_id = dp.principal_id
LEFT JOIN sys.database_principals AS r ON r.principal_id = m.role_principal_id
WHERE dp.name = 'webapp';
```

## Waarschuwingen

> [!WAARSCHUWING] Geef nooit `GRANT ALL PRIVILEGES ON *.*` of lidmaatschap van `sysadmin` of `db_owner` aan een applicatie. Een SQL-injectiefout geeft dan volledige controle over de server.

> [!WAARSCHUWING] Zet echte wachtwoorden niet in scripts of in versiebeheer, en gebruik geen wachtwoorden als in dit voorbeeld. Gebruik een wachtwoordmanager of een secretstore.

> [!INFO] Beperk bij MySQL het host-deel zo ver mogelijk. `'%'` staat verbindingen vanaf elk adres toe.
---
id: sql-backup-restore
title: Database back-up en restore (mysqldump en BACKUP DATABASE)
category: applicaties-databases
subcategory: Back-up en herstel
description: Een back-up maken met mysqldump of BACKUP DATABASE en die terugzetten, inclusief controle op een testdatabase.
kind: procedure
platform: MySQL/MariaDB, Microsoft SQL Server
version: MySQL 8.0/8.4, MariaDB 10.x/11.x, SQL Server 2016 of nieuwer; opties van mysqldump verschillen licht per versie
difficulty: gemiddeld
tech: [SQL, MySQL, MariaDB, SQL Server, mysqldump, Backup]
tags: [backup, back-up, restore, herstel, mysqldump, mysql, bak, backup database, restore database, dump, terugzetten, single-transaction, verifyonly, filelistonly, move, disaster recovery, herstelpunt]
wp: [P2-K1-W3, B1-K3-W2, B1-K2-W2]
related: [sql-insert-update-delete, sql-gebruikers-rollen-rechten, sql-create-alter-drop, sql-transacties-indexen, backup-herstelprocedure]
rights: MySQL: SELECT, LOCK TABLES en bij mysqldump eventueel PROCESS; SQL Server: lid van db_backupoperator of sysadmin, en schrijfrecht van de SQL Server-service op de doelmap
status: official
errorcodes: [1045, 1044, 3201, 3154, 3159]
source: MySQL 8.4 Reference Manual - mysqldump | https://dev.mysql.com/doc/refman/8.4/en/mysqldump.html | official | MySQL 8.4
source: BACKUP (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/statements/backup-transact-sql | official | SQL Server documentatie
source: RESTORE Statements (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/statements/restore-statements-transact-sql | official | SQL Server documentatie
---
## Doel

Een back-up is pas waardevol als je hem kunt terugzetten. Dit artikel beschrijft een logische back-up van MySQL/MariaDB (`mysqldump`) en een volledige back-up van SQL Server (`BACKUP DATABASE`), plus het terugzetten naar een testdatabase om de back-up te controleren.

## Wanneer gebruik je dit?

- Voor een grote wijziging (migratie, opschoning, `ALTER TABLE`).
- Als onderdeel van een vast back-upschema.
- Om een database naar een testomgeving te kopieren.

## Commando's

### MySQL/MariaDB

Maak een dump van een database. `--single-transaction` geeft een consistente momentopname van InnoDB-tabellen zonder de tabellen te vergrendelen. `-p` zonder wachtwoord vraagt er interactief om.

```bash safe
mysqldump --single-transaction --routines --events -u backupgebruiker -p --result-file=winkel_2026-12-01.sql winkel
```

Terugzetten in een nieuwe, lege database:

```sql change
CREATE DATABASE winkel_herstel CHARACTER SET utf8mb4;
```

```bash change
mysql -u root -p winkel_herstel < winkel_2026-12-01.sql
```

Op Windows in PowerShell werkt `<` niet. Gebruik de ingebouwde `source`-opdracht van de client:

```powershell change
mysql -u root -p --execute="source C:/Backup/winkel_2026-12-01.sql" winkel_herstel
```

### SQL Server

Volledige back-up met controlesom, controle en terugzetten onder een andere naam. Paden verwijzen naar de schijf van de server, niet naar je eigen pc.

```sql safe
BACKUP DATABASE winkel
TO DISK = N'D:\Backup\winkel_full.bak'
WITH INIT, CHECKSUM, STATS = 10;

RESTORE VERIFYONLY FROM DISK = N'D:\Backup\winkel_full.bak' WITH CHECKSUM;

RESTORE FILELISTONLY FROM DISK = N'D:\Backup\winkel_full.bak';
```

`FILELISTONLY` toont de logische bestandsnamen (kolom `LogicalName`). Gebruik die in `MOVE`:

```sql change
RESTORE DATABASE winkel_test
FROM DISK = N'D:\Backup\winkel_full.bak'
WITH MOVE N'winkel' TO N'D:\Data\winkel_test.mdf',
     MOVE N'winkel_log' TO N'D:\Data\winkel_test.ldf',
     STATS = 10;
```

## Parameters

| Optie | Betekenis |
|---|---|
| `--single-transaction` | Consistente dump van InnoDB zonder tabelvergrendeling |
| `--routines`, `--events` | Neemt opgeslagen procedures/functies en events mee (triggers zitten standaard in de dump) |
| `--databases db1 db2` / `--all-databases` | Meerdere of alle databases dumpen; de dump bevat dan `CREATE DATABASE` |
| `--result-file=bestand` | Schrijft rechtstreeks naar een bestand, zonder omleiding |
| `--no-tablespaces` | Nodig als de gebruiker het PROCESS-recht mist |
| `WITH INIT` | Overschrijft de bestaande inhoud van het back-upbestand |
| `WITH CHECKSUM` | Controleert pagina's tijdens de back-up |
| `WITH MOVE` | Zet de bestanden op een andere locatie en onder andere namen |
| `WITH REPLACE` | Overschrijft een bestaande database (gevaarlijk) |

## Voorbeeld

Voor een grote wijziging aan database `winkel`: maak een dump, zet die terug in `winkel_herstel` en vergelijk het aantal rijen van de belangrijkste tabellen met de productiedatabase.

```sql safe
SELECT COUNT(*) FROM winkel.klanten;
SELECT COUNT(*) FROM winkel_herstel.klanten;
```

## Verwachte uitvoer

Een geslaagde SQL Server-back-up eindigt met een melding als:

```text output
BACKUP DATABASE successfully processed 1234 pages in 0.050 seconds.
```

`RESTORE VERIFYONLY` meldt dat de back-upset geldig is. Het aantal pagina's en seconden in het voorbeeld zijn fictief.

## Veelvoorkomende fouten

- **`Access denied` (MySQL 1045 of 1044)**: de gebruiker mist het recht. Voor `mysqldump` zijn `SELECT`, `LOCK TABLES` (zonder `--single-transaction`) en voor tablespace-informatie `PROCESS` nodig; zonder dat laatste gebruik je `--no-tablespaces`.
- **Een dump die na `>` in Windows PowerShell 5.1 niet terug te zetten is**: omleiden met `>` schrijft daar UTF-16 en corrumpeert de dump. Gebruik `--result-file=`.
- **Dump mist routines of events**: voeg `--routines` en `--events` toe.
- **`Cannot open backup device` (SQL Server 3201)**: de map bestaat niet of het serviceaccount van SQL Server mag er niet schrijven.
- **`The backup set holds a backup of a database other than the existing` (3154)**: je restore naar een bestaande database met een andere oorsprong. Gebruik een nieuwe naam of, bewust, `WITH REPLACE`.
- **`The tail of the log for the database has not been backed up` (3159)**: je herstelt over een bestaande database die nog een logboek heeft dat niet is veiliggesteld. Maak eerst een staartlogback-up (`BACKUP LOG ... WITH NORECOVERY`) of gebruik bewust `WITH REPLACE`.

## Controle achteraf

- Zet de back-up altijd terug in een testdatabase en vergelijk aantallen (`COUNT(*)`) en een paar steekproeven.
- Controleer dat het bestand een plausibele grootte heeft en niet na enkele seconden is afgebroken.
- SQL Server: `RESTORE VERIFYONLY` controleert de leesbaarheid, niet of de gegevens logisch kloppen.

## Waarschuwingen

> [!WAARSCHUWING] `RESTORE DATABASE ... WITH REPLACE` of een restore over de productienaam overschrijft de huidige gegevens. Herstel eerst onder een andere naam en schakel pas daarna over.

> [!WAARSCHUWING] Bewaar back-ups niet alleen op dezelfde schijf of server als de database. Een back-up op dezelfde schijf beschermt niet tegen schijfuitval. Versleutel of beveilig het bestand: een dump bevat alle gegevens in leesbare tekst.

> [!INFO] Dit artikel behandelt een volledige back-up. SQL Server kent daarnaast differentiele en logback-ups (`BACKUP LOG`) en MySQL heeft fysieke back-uptools; raadpleeg daarvoor de documentatie bij een herstelpunt-eis.
---
id: sql-transacties-indexen
title: SQL transacties en indexen: COMMIT, ROLLBACK, EXPLAIN en uitvoeringsplan
category: applicaties-databases
subcategory: SQL
description: Wijzigingen als een geheel vastleggen met een transactie en queries versnellen met een index, inclusief EXPLAIN in MySQL en het uitvoeringsplan in SQL Server.
kind: concept
platform: MySQL/MariaDB, Microsoft SQL Server
version: MySQL 8.0/8.4 (InnoDB), MariaDB 10.x/11.x, SQL Server 2016 of nieuwer; gedrag per product kan verschillen
difficulty: gevorderd
tech: [SQL, MySQL, MariaDB, SQL Server, Performance]
tags: [transactie, transaction, commit, rollback, acid, index, explain, uitvoeringsplan, execution plan, trage query, performance, deadlock, lock, full table scan, showplan, statistics io, autocommit]
wp: [P2-K1-W3, B1-K3-W2, B1-K2-W2]
related: [sql-insert-update-delete, sql-select-basis, sql-join-group-by-having, sql-create-alter-drop]
rights: Voor een index: CREATE INDEX of ALTER op de tabel; voor het uitvoeringsplan: SHOWPLAN (SQL Server) of SELECT (MySQL)
status: official
errorcodes: [1205, 1213]
source: MySQL 8.4 Reference Manual - START TRANSACTION, COMMIT, and ROLLBACK | https://dev.mysql.com/doc/refman/8.4/en/commit.html | official | MySQL 8.4
source: MySQL 8.4 Reference Manual - EXPLAIN Statement | https://dev.mysql.com/doc/refman/8.4/en/explain.html | official | MySQL 8.4
source: MySQL 8.4 Reference Manual - CREATE INDEX Statement | https://dev.mysql.com/doc/refman/8.4/en/create-index.html | official | MySQL 8.4
source: BEGIN TRANSACTION (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/language-elements/begin-transaction-transact-sql | official | SQL Server documentatie
source: CREATE INDEX (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/statements/create-index-transact-sql | official | SQL Server documentatie
---
## Doel

Een **transactie** bundelt meerdere wijzigingen tot een eenheid: alles slaagt (`COMMIT`) of niets (`ROLLBACK`). Een **index** is een extra gesorteerde structuur waarmee de database rijen kan vinden zonder de hele tabel te lezen. Samen bepalen ze of gegevens betrouwbaar blijven en hoe snel queries zijn.

## Wanneer gebruik je dit?

- Een geldoverboeking of bestelling bestaat uit meerdere `UPDATE`- en `INSERT`-statements die samen moeten slagen.
- Een query op een grote tabel is traag en je wilt weten waarom.
- Je wilt een wijziging proberen zonder die definitief te maken.

## Commando's

**Transactie in MySQL/MariaDB** (InnoDB). Zonder `START TRANSACTION` staat autocommit aan: elk statement wordt direct vastgelegd.

```sql change
START TRANSACTION;
UPDATE rekeningen SET saldo = saldo - 50 WHERE rekening_id = 1;
UPDATE rekeningen SET saldo = saldo + 50 WHERE rekening_id = 2;
COMMIT;
```

**Transactie in SQL Server**, met `XACT_ABORT` zodat een fout de hele transactie terugdraait:

```sql change
SET XACT_ABORT ON;
BEGIN TRANSACTION;
UPDATE dbo.rekeningen SET saldo = saldo - 50 WHERE rekening_id = 1;
UPDATE dbo.rekeningen SET saldo = saldo + 50 WHERE rekening_id = 2;
COMMIT TRANSACTION;
```

Terugdraaien kan zolang je niet hebt vastgelegd: `ROLLBACK;` (SQL Server: `ROLLBACK TRANSACTION;`). In SQL Server toont `SELECT @@TRANCOUNT;` of er nog een transactie openstaat.

**Index aanmaken** (beide producten gelijk):

```sql change
CREATE INDEX idx_klanten_plaats ON klanten (plaats);
```

Een unieke index dwingt uniciteit af: `CREATE UNIQUE INDEX uq_klanten_email ON klanten (email);`

**Indexen bekijken:**

```sql safe
SHOW INDEX FROM klanten;
```

```sql safe
EXEC sp_helpindex 'dbo.klanten';
```

**MySQL: EXPLAIN** toont hoe de database de query uitvoert zonder de query te draaien:

```sql safe
EXPLAIN SELECT * FROM klanten WHERE plaats = 'Utrecht';
```

Let op de kolommen `type` (`ALL` betekent een volledige tabelscan, `ref` of `range` betekent dat een index gebruikt wordt), `key` (de gekozen index) en `rows` (geschat aantal te lezen rijen). `EXPLAIN ANALYZE` (MySQL 8.0.18 en nieuwer) voert de query ook uit en toont werkelijke tijden.

**SQL Server: uitvoeringsplan.** In SSMS kies je Display Estimated Execution Plan (Ctrl+L) of Include Actual Execution Plan (Ctrl+M). Met `SET STATISTICS IO ON;` zie je het aantal leesacties per tabel:

```sql safe
SET STATISTICS IO ON;
SELECT * FROM dbo.klanten WHERE plaats = N'Utrecht';
SET STATISTICS IO OFF;
```

In het plan wijst een `Table Scan` of `Clustered Index Scan` op het lezen van de hele tabel; `Index Seek` betekent gericht zoeken.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `COMMIT` | Maakt alle wijzigingen van de transactie definitief |
| `ROLLBACK` | Draait alle wijzigingen sinds het begin terug |
| `SET XACT_ABORT ON` (SQL Server) | Bij een runtime-fout wordt de transactie automatisch teruggedraaid |
| `CREATE INDEX naam ON tabel (kolommen)` | Maakt een index op een of meer kolommen |
| `type`, `key`, `rows` (EXPLAIN) | Toegangsmethode, gekozen index, geschat aantal rijen |

## Voorbeeld

Een query naar klanten per plaats duurt lang. `EXPLAIN` laat `type: ALL` zien. Na `CREATE INDEX idx_klanten_plaats ON klanten (plaats);` toont `EXPLAIN` `type: ref` met `key: idx_klanten_plaats` en een veel lager `rows`.

Regel om een index te laten werken: zoek op de kolom zelf. `WHERE plaats = 'Utrecht'` gebruikt de index; `WHERE UPPER(plaats) = 'UTRECHT'` en `LIKE '%trecht'` (wildcard vooraan) meestal niet.

## Verwachte uitvoer

```text output
+----+-------------+---------+------+--------------------+--------------------+------+
| id | select_type | table   | type | possible_keys      | key                | rows |
+----+-------------+---------+------+--------------------+--------------------+------+
|  1 | SIMPLE      | klanten | ref  | idx_klanten_plaats | idx_klanten_plaats |   42 |
+----+-------------+---------+------+--------------------+--------------------+------+
```

De EXPLAIN-uitvoer heeft nog meer kolommen; hier is een deel getoond met fictieve waarden.

## Veelvoorkomende fouten

- **`Lock wait timeout exceeded` (MySQL 1205)**: een andere transactie houdt een lock vast. Zoek de openstaande transactie (zie hieronder) en sluit die af.
- **`Deadlock found when trying to get lock` (MySQL 1213)** en **`Transaction was deadlocked ... chosen as the deadlock victim` (SQL Server 1205)**: twee transacties wachten op elkaar. De database draait een van beide terug; herhaal de transactie en benader tabellen in een vaste volgorde. Let op: fout 1205 betekent in MySQL een lock-timeout en in SQL Server een deadlock.
- **Een open transactie die niemand heeft afgesloten**: de verbinding wacht en blokkeert anderen. Controleer in SQL Server `SELECT @@TRANCOUNT;` en in MySQL `SELECT * FROM information_schema.INNODB_TRX;`.
- **Verwachte rollback werkt niet in MySQL**: de tabel is geen InnoDB (bijvoorbeeld MyISAM) of een DDL-statement heeft een impliciete commit veroorzaakt.
- **Index wordt niet gebruikt**: functie op de kolom, wildcard vooraan, impliciete typeomzetting of een kolom met weinig verschillende waarden.

## Controle achteraf

Voer de query opnieuw uit en vergelijk het plan en de tijd voor en na. Controleer na een transactie of de bedragen kloppen: in het voorbeeld moet de som van `saldo` gelijk blijven.

## Waarschuwingen

> [!WAARSCHUWING] Houd transacties kort. Een lange transactie houdt locks vast en laat andere gebruikers wachten.

> [!INFO] Elke index versnelt het lezen, maar vertraagt `INSERT`, `UPDATE` en `DELETE` en kost schijfruimte. Maak geen indexen op alles; baseer je keuze op de queries die echt traag zijn.

> [!INFO] Het plan hangt af van statistieken en gegevensvolume. Test op gegevens die lijken op productie.
---
id: database-normalisatie
title: Normalisatie van databases: 1NF, 2NF en 3NF
category: applicaties-databases
subcategory: Ontwerp
description: Uitleg van de eerste drie normaalvormen met een voorbeeld, zodat gegevens niet dubbel worden opgeslagen.
kind: concept
platform: Platformonafhankelijk
version: Algemene relationele databasetheorie; niet afhankelijk van een productversie
difficulty: gemiddeld
tech: [SQL, Databaseontwerp]
tags: [normalisatie, normalization, 1nf, 2nf, 3nf, eerste normaalvorm, tweede normaalvorm, derde normaalvorm, redundantie, datamodel, erd, afhankelijkheid, primary key, ontwerp database]
wp: [P2-K1-W1, P2-K1-W3]
related: [sql-create-alter-drop, sql-join-group-by-having, sql-select-basis]
rights: Geen verhoogde rechten nodig
status: general
errorcodes: []
source: Description of the database normalization basics | https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description | unverified | Diep-link niet opnieuw gecontroleerd; zoek anders op de titel
---
## Doel

Normalisatie is het ordenen van gegevens in tabellen zodat elk gegeven op precies een plek staat. Daardoor ontstaan geen tegenstrijdige of dubbele gegevens (redundantie) en gaan wijzigingen sneller en veiliger.

## Wanneer gebruik je dit?

- Je ontwerpt een nieuwe database of beoordeelt een bestaand datamodel.
- Je ziet dezelfde klantgegevens op meerdere regels staan en een wijziging moet op veel plekken.
- Je bereidt een ERD (entiteit-relatiediagram) voor.

## Uitgangspunt

Stel, een bedrijf bewaart alle bestellingen in een tabel (onnormaal):

| bestel_id | klant | klant_plaats | producten | prijzen |
|---|---|---|---|---|
| 1 | Bakker | Utrecht | muis, toetsenbord | 15, 40 |
| 2 | de Vries | Zeist | muis | 15 |

Problemen: de plaats van een klant staat bij elke bestelling opnieuw; in een cel staan meerdere waarden; wijzigen van een prijs vraagt aanpassing op meerdere regels.

## Stappen

### Eerste normaalvorm (1NF)

Elke cel bevat een enkele (atomaire) waarde, er zijn geen herhalende kolommen of lijsten en elke rij is uniek te identificeren met een primary key. Splits de lijst met producten in aparte rijen:

| bestel_id | product | prijs | klant | klant_plaats |
|---|---|---|---|---|
| 1 | muis | 15 | Bakker | Utrecht |
| 1 | toetsenbord | 40 | Bakker | Utrecht |
| 2 | muis | 15 | de Vries | Zeist |

De sleutel is nu samengesteld: `bestel_id` plus `product`.

### Tweede normaalvorm (2NF)

De tabel voldoet aan 1NF en elk niet-sleutelkenmerk hangt af van de hele sleutel, niet van een deel ervan. Dit is alleen relevant bij een samengestelde sleutel. Hier hangen `klant` en `klant_plaats` alleen van `bestel_id` af en `prijs` alleen van `product`. Splits dus uit:

- `bestellingen (bestel_id, klant, klant_plaats)`
- `producten (product, prijs)`
- `bestelregels (bestel_id, product)`

### Derde normaalvorm (3NF)

De tabel voldoet aan 2NF en geen enkel niet-sleutelkenmerk hangt af van een ander niet-sleutelkenmerk (transitieve afhankelijkheid). In `bestellingen` hangt `klant_plaats` af van `klant`, niet rechtstreeks van `bestel_id`. Splits uit:

- `klanten (klant_id, klant, plaats)`
- `bestellingen (bestel_id, klant_id)` met `klant_id` als foreign key
- `producten (product_id, naam, prijs)`
- `bestelregels (bestel_id, product_id, aantal)`

Zo staat elk gegeven op een plek: de plaats van een klant wijzig je in een rij.

## Voorbeeld

Als SQL zou je dit zo realiseren (MySQL/MariaDB-syntaxis; SQL Server is vergelijkbaar met `IDENTITY` in plaats van `AUTO_INCREMENT`):

```sql change
CREATE TABLE klanten (klant_id INT AUTO_INCREMENT PRIMARY KEY, naam VARCHAR(80) NOT NULL, plaats VARCHAR(80) NOT NULL);
CREATE TABLE bestellingen (bestel_id INT AUTO_INCREMENT PRIMARY KEY, klant_id INT NOT NULL, FOREIGN KEY (klant_id) REFERENCES klanten (klant_id));
```

## Veelvoorkomende fouten

- **Alleen de naam onthouden, niet de afhankelijkheden**: kijk steeds welk kenmerk van welke sleutel afhangt.
- **Te veel splitsen**: elke extra tabel betekent een extra `JOIN`. Normaliseer tot 3NF en denormaliseer alleen bewust, bijvoorbeeld voor rapportage, en dan met een reden.
- **Afgeleide waarden opslaan**: een totaalbedrag dat je kunt uitrekenen uit regels kan tegenstrijdig worden. Bepaal expliciet of je het opslaat.

## Controle achteraf

Controleer: staat elk feit op een plek, kun je een wijziging op een plek doen, en kun je zonder gegevensverlies weer alles combineren met `JOIN`? Zo ja, dan is het model gezond genoeg voor 3NF.

## Waarschuwingen

> [!INFO] Er bestaan hogere normaalvormen (zoals BCNF), maar 3NF is in de praktijk meestal het doel.

> [!VERIFIEER] De bovenstaande bron is een algemene uitleg en niet nogmaals gecontroleerd; zie ook de uitleg van je opleiding of het handboek.
---
id: http-statuscodes-rest
title: HTTP-statuscodes en REST aanroepen met curl en Invoke-RestMethod
category: applicaties-databases
subcategory: Webservices en API
description: De belangrijkste HTTP-statuscodes en hoe je een REST-API test met curl en met Invoke-RestMethod in PowerShell.
kind: reference
platform: Windows 10/11, Linux; curl en PowerShell
version: HTTP-semantiek volgens RFC 9110; curl 7.x/8.x; Windows PowerShell 5.1 en PowerShell 7; gedrag van foutafhandeling verschilt per versie
difficulty: gemiddeld
tech: [HTTP, REST, curl, PowerShell, API]
tags: [http status code, statuscode, 200, 201, 204, 301, 400, 401, 403, 404, 409, 429, 500, 502, 503, rest api, curl, invoke-restmethod, invoke-webrequest, api testen, json, get, post, put, delete]
wp: [B1-K3-W2, P2-K1-W2, B1-K1-W1]
related: [powershell-rest-json, sql-select-basis, powershell-secrets-credentials, exitcodes-foutafhandeling]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: [200, 201, 204, 301, 302, 304, 400, 401, 403, 404, 405, 409, 415, 422, 429, 500, 502, 503, 504]
source: RFC 9110 - HTTP Semantics | https://www.rfc-editor.org/rfc/rfc9110 | official | RFC 9110
source: Invoke-RestMethod | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/invoke-restmethod | official | PowerShell documentatie
source: curl documentatie | https://curl.se/docs/ | official | curl.se
---
## Doel

Een webservice (REST-API) antwoordt altijd met een statuscode van drie cijfers. Wie die codes begrijpt, ziet snel of het probleem bij de aanvraag, de rechten of de server ligt.

## Wanneer gebruik je dit?

- Een applicatie meldt een fout van een API en je wilt zien wat de server teruggeeft.
- Je test een eindpunt (`GET`, `POST`, `PUT`, `DELETE`) voordat je er een script op bouwt.
- Je leest een logboek met codes als 401 of 503.

## Commando's

De statuscodes zijn in klassen verdeeld: 1xx informatief, 2xx geslaagd, 3xx doorverwijzing, 4xx fout van de client, 5xx fout van de server.

| Code | Naam | Betekenis en eerste controle |
|---|---|---|
| 200 | OK | Gelukt, met antwoordinhoud |
| 201 | Created | Nieuw object aangemaakt (vaak na `POST`) |
| 204 | No Content | Gelukt, geen inhoud (vaak na `DELETE`) |
| 301 / 302 | Moved Permanently / Found | Doorverwijzing; volg de `Location`-header |
| 304 | Not Modified | Gecachete versie is nog geldig |
| 400 | Bad Request | De aanvraag is ongeldig: controleer JSON en parameters |
| 401 | Unauthorized | Niet (of ongeldig) geauthenticeerd: controleer token of wachtwoord |
| 403 | Forbidden | Wel geauthenticeerd, geen recht: controleer rollen |
| 404 | Not Found | Pad of object bestaat niet: controleer de URL |
| 405 | Method Not Allowed | Verkeerde methode (bijvoorbeeld `GET` waar `POST` moet) |
| 409 | Conflict | Conflict met de huidige toestand, zoals een dubbel object |
| 415 | Unsupported Media Type | Verkeerde `Content-Type` |
| 422 | Unprocessable Content | Geldig formaat, maar inhoud wordt geweigerd |
| 429 | Too Many Requests | Limiet bereikt; wacht (zie `Retry-After` indien aanwezig) |
| 500 | Internal Server Error | Fout aan de serverkant; kijk in het serverlog |
| 502 / 504 | Bad Gateway / Gateway Timeout | Proxy of gateway krijgt geen goed antwoord van de achterliggende server |
| 503 | Service Unavailable | Server tijdelijk niet beschikbaar of overbelast |

**curl** (gebruik op Windows `curl.exe`, omdat `curl` in Windows PowerShell 5.1 een alias is voor `Invoke-WebRequest`). `-i` toont de headers, `-s` is stil, `-o` en `-w` laten alleen de statuscode zien.

```bash safe
curl -i https://api.example.com/v1/klanten/14
curl -s -o /dev/null -w "%{http_code}\n" https://api.example.com/v1/klanten/14
```

Nieuw object aanmaken met `POST` en JSON uit een bestand (voorkomt problemen met quotes):

```bash change
curl -i -X POST https://api.example.com/v1/klanten -H "Content-Type: application/json" -H "Authorization: Bearer VUL_TOKEN_IN" --data @klant.json
```

**Invoke-RestMethod** (PowerShell) zet JSON automatisch om naar objecten:

```powershell safe
$klant = Invoke-RestMethod -Uri 'https://api.example.com/v1/klanten/14' -Method Get
$klant.achternaam
```

```powershell change
$body = @{ voornaam = 'Sanne'; achternaam = 'Bakker' } | ConvertTo-Json
Invoke-RestMethod -Uri 'https://api.example.com/v1/klanten' -Method Post -Body $body -ContentType 'application/json'
```

Statuscode opvragen. In PowerShell 7 geeft `-SkipHttpErrorCheck` ook bij 4xx/5xx een resultaat terug zonder uitzondering en `-StatusCodeVariable` zet de code in een variabele:

```powershell safe
Invoke-RestMethod -Uri 'https://api.example.com/v1/klanten/999' -SkipHttpErrorCheck -StatusCodeVariable code | Out-Null
$code
```

In Windows PowerShell 5.1 geven 4xx/5xx een uitzondering; lees de code uit het foutobject:

```powershell safe
try { Invoke-RestMethod -Uri 'https://api.example.com/v1/klanten/999' }
catch { $_.Exception.Response.StatusCode.value__ }
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-X POST` (curl) | HTTP-methode |
| `-H "naam: waarde"` (curl) | Voegt een header toe |
| `--data @bestand` (curl) | Stuurt de inhoud van een bestand als body |
| `-i` / `-I` (curl) | Toon antwoordheaders / alleen headers (`HEAD`) |
| `-w "%{http_code}"` (curl) | Toont de statuscode |
| `-Method`, `-Body`, `-ContentType`, `-Headers` | Opties van Invoke-RestMethod |
| `-TimeoutSec` | Maximale wachttijd in seconden |

## Voorbeeld

Controleer of een API bereikbaar is en wat hij teruggeeft:

```bash safe
curl -s -o /dev/null -w "%{http_code}\n" https://api.example.com/health
```

## Verwachte uitvoer

```text output
200
```

Bij een verkeerd pad: `404`. De hostnaam in de voorbeelden is een plaatsvervanger; vervang die door je eigen API.

## Veelvoorkomende fouten

- **401 terwijl het token klopt**: de header heet `Authorization` en het schema moet kloppen (`Bearer ...`). Controleer of het token is verlopen.
- **400 of 415 bij `POST`**: ontbrekende `Content-Type: application/json` of ongeldige JSON. Valideer de JSON eerst.
- **`curl` in Windows PowerShell 5.1 geeft een foutmelding over parameters**: je gebruikt de alias voor Invoke-WebRequest. Typ `curl.exe`.
- **Quotes gaan mis in cmd of PowerShell**: zet de JSON in een bestand en gebruik `--data @klant.json`.
- **Certificaatfout**: een zelfondertekend certificaat; los dat op met het juiste CA-certificaat en schakel controle niet uit in productie.

## Controle achteraf

Vraag het aangemaakte of gewijzigde object met een `GET` op en vergelijk het met wat je verstuurde. Controleer ook de statuscode: `201` na aanmaken, `204` na verwijderen.

## Waarschuwingen

> [!WAARSCHUWING] Zet tokens en wachtwoorden niet in de commandoregel die in een geschiedenis of procesoverzicht terechtkomt. Lees ze uit een beveiligde bron (zie het artikel over secrets).

> [!WAARSCHUWING] `DELETE` en `PUT` wijzigen echte gegevens. Test eerst op een testomgeving.

> [!INFO] Een retry bij 429 en 503 is gebruikelijk, maar bij `POST` kan dat een dubbel object opleveren. Gebruik een idempotentiesleutel als de API dat ondersteunt.
---
id: winget-softwarebeheer
title: Software beheren met winget (install, list, upgrade, uninstall)
category: applicaties-databases
subcategory: Softwarebeheer
description: Programma's zoeken, installeren, bijwerken en verwijderen met de Windows Package Manager (winget) op Windows 10/11.
kind: command
platform: Windows 10/11
version: Windows 10 1809 of nieuwer en Windows 11 met App Installer; niet standaard aanwezig op Windows Server; opties verschillen per wingetversie
difficulty: beginner
tech: [Winget, Windows, CMD, PowerShell]
tags: [winget, windows package manager, software installeren, update, upgrade, uninstall, list, search, export, import, silent, pakketbeheer, appinstaller, software beheren]
wp: [B1-K1-W3, B1-K3-W1, B1-K3-W2]
related: [powershell-basis, exitcodes-foutafhandeling, geplande-taak-powershell, patchmanagement-procedure]
rights: Gebruiker volstaat voor veel pakketten; per pakket kan het installatieprogramma om administratorrechten vragen (UAC)
status: official
errorcodes: []
source: Use the winget tool to install and manage applications | https://learn.microsoft.com/en-us/windows/package-manager/winget/ | official | Microsoft Learn
source: winget install command | https://learn.microsoft.com/en-us/windows/package-manager/winget/install | official | Microsoft Learn
source: winget upgrade command | https://learn.microsoft.com/en-us/windows/package-manager/winget/upgrade | official | Microsoft Learn
---
## Doel

`winget` is de commandoregeltool van Microsoft om programma's te zoeken, te installeren, bij te werken en te verwijderen. Het werkt in CMD en PowerShell en is geschikt voor scripts en voor het inrichten van nieuwe pc's.

## Wanneer gebruik je dit?

- Je richt een nieuwe pc in en wilt standaardsoftware snel installeren.
- Je wilt weten welke programma's een update hebben.
- Je wilt software scriptmatig of op meerdere pc's gelijk bijwerken.

## Commando's

Controleren of winget aanwezig is, en zoeken naar een pakket:

```cmd safe
winget --version
winget search git
winget show --id Git.Git
```

Overzicht van geinstalleerde software en beschikbare updates:

```cmd safe
winget list
winget upgrade
```

Installeren. Met `--id` en `-e` (exact) voorkom je dat een verkeerd pakket wordt gekozen:

```cmd change
winget install --id Git.Git -e --source winget
```

Stil en zonder vragen (voor scripts), met acceptatie van de voorwaarden:

```cmd change
winget install --id 7zip.7zip -e --silent --accept-package-agreements --accept-source-agreements
```

Bijwerken van een pakket of van alles:

```cmd change
winget upgrade --id Git.Git -e
winget upgrade --all
```

Verwijderen:

```cmd danger
winget uninstall --id VideoLAN.VLC -e
```

Pakkettenlijst delen of herstellen op een andere pc:

```cmd change
winget export -o C:\Temp\pakketten.json
winget import -i C:\Temp\pakketten.json
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `--id` | Exacte pakket-ID (bijvoorbeeld `Git.Git`) |
| `-e` / `--exact` | Alleen een exacte match |
| `--source winget` | Beperkt tot de winget-bron (anders ook `msstore`) |
| `--silent` / `-h` | Stille installatie zonder venster |
| `--accept-package-agreements` | Accepteert licentievoorwaarden van het pakket |
| `--accept-source-agreements` | Accepteert voorwaarden van de bron |
| `--all` (bij `upgrade`) | Werkt alle pakketten met een update bij |
| `-o` / `-i` | Uitvoer- of invoerbestand bij `export` en `import` |

## Voorbeeld

Installeer Git en 7-Zip en controleer daarna:

```cmd change
winget install --id Git.Git -e --silent
winget install --id 7zip.7zip -e --silent
winget list --id Git.Git
```

## Verwachte uitvoer

Bij een geslaagde installatie toont winget de pakketnaam, de voortgang en een afsluitende melding dat de installatie is gelukt. De exacte tekst en de versie hangen af van de wingetversie en het pakket. `winget list --id Git.Git` toont daarna een regel met naam, ID en versie.

## Veelvoorkomende fouten

- **`No package found matching input criteria`**: de ID klopt niet of staat niet in de bron. Zoek eerst met `winget search`.
- **`winget` wordt niet herkend**: App Installer ontbreekt of is verouderd, of je gebruikt Windows Server zonder winget.
- **Meerdere resultaten voor een naam**: gebruik `--id` met `-e`.
- **Het commando wacht op een vraag over voorwaarden**: voeg `--accept-source-agreements` (en eventueel `--accept-package-agreements`) toe.
- **Installatie vraagt om admin of mislukt als gewone gebruiker**: start de shell als administrator of kies een pakket dat per gebruiker installeert.
- **Een programma verschijnt in `list` maar niet in `upgrade`**: het programma is niet via winget geinstalleerd of heeft geen nieuwere versie in de bron.

## Controle achteraf

Gebruik `winget list --id Git.Git` om de geinstalleerde versie te zien, of start het programma. Controleer na `uninstall` met `winget list` dat het programma weg is; instellingen of gegevens in de gebruikersmap kunnen achterblijven.

## Waarschuwingen

> [!WAARSCHUWING] `winget upgrade --all` werkt alles bij zonder per programma te vragen. Dat kan een belangrijke versie of vaste configuratie veranderen. Test het eerst op een testpc.

> [!INFO] Gebruik winget alleen met bronnen die je vertrouwt. De winget-bron is door Microsoft beheerd; pakketten komen van de uitgevers.

> [!VERIFIEER] De exacte uitvoerregels verschillen per wingetversie. Controleer de uitvoer op je eigen systeem.
---
id: powershell-basis
title: PowerShell scripting basis: variabelen, if, foreach, functies en ExecutionPolicy
category: automatisering
subcategory: PowerShell
description: De bouwstenen van een PowerShell-script en hoe je het uitvoeringsbeleid (ExecutionPolicy) controleert en instelt om scripts te kunnen draaien.
kind: concept
platform: Windows 10/11, Windows Server; PowerShell 5.1 en PowerShell 7
version: Windows PowerShell 5.1 en PowerShell 7.x; standaard ExecutionPolicy verschilt per Windows-versie
difficulty: beginner
tech: [PowerShell, Scripting]
tags: [powershell, script, ps1, variabele, variable, if, else, foreach, functie, function, param, executionpolicy, execution policy, remotesigned, unblock-file, scripts uitvoeren, get-help, get-command, get-member, pipeline]
wp: [P2-K1-W2, B1-K1-W3]
related: [powershell-gebruikers-uit-csv, powershell-service-controle, exitcodes-foutafhandeling, powershell-rest-json, geplande-taak-powershell]
rights: Geen verhoogde rechten nodig voor Scope CurrentUser; Scope LocalMachine vraagt Administrator
status: official
errorcodes: [PSSecurityException, UnauthorizedAccess]
source: about_Execution_Policies | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_execution_policies | official | PowerShell documentatie
source: about_If | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_if | official | PowerShell documentatie
source: about_Foreach | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_foreach | official | PowerShell documentatie
source: about_Functions | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_functions | official | PowerShell documentatie
---
## Doel

PowerShell is de scripttaal en shell van Microsoft. Je geeft opdrachten (cmdlets) in de vorm `Werkwoord-Zelfstandignaamwoord` en stuurt objecten door een pipeline. Dit artikel laat de basis zien waarmee je een eenvoudig script schrijft en draait.

## Wanneer gebruik je dit?

- Je wilt een taak automatiseren die je anders handmatig herhaalt.
- Je krijgt een `.ps1`-bestand en moet het kunnen uitvoeren.
- Je bereidt je voor op scripts voor gebruikers, services en geplande taken.

## Commando's

Eerst oriënteren. Deze commando's lezen alleen:

```powershell safe
$PSVersionTable.PSVersion
Get-Command -Verb Get -Noun *Service*
Get-Help Get-Service -Examples
Get-Service -Name Spooler | Get-Member
```

**Variabelen** beginnen met `$`. Tekst met enkele quotes is letterlijk, met dubbele quotes worden variabelen ingevuld:

```powershell safe
$naam = 'Anna'
[int]$leeftijd = 30
"Hallo $naam, je bent $leeftijd jaar."
$diensten = @('Spooler', 'W32Time')
$diensten.Count
```

**If, elseif, else** met vergelijkingsoperatoren `-eq`, `-ne`, `-gt`, `-lt`, `-like`, `-match`:

```powershell safe
$vrij = (Get-PSDrive C).Free / 1GB
if ($vrij -lt 10) { 'Weinig ruimte' }
elseif ($vrij -lt 50) { 'Ruimte is krap' }
else { 'Genoeg ruimte' }
```

**Foreach** loopt een lijst af:

```powershell safe
foreach ($d in 'Spooler', 'W32Time') {
    $s = Get-Service -Name $d
    '{0}: {1}' -f $s.Name, $s.Status
}
```

**Functie** met parameters en standaardwaarde:

```powershell safe
function Get-SchijfRuimte {
    param([string]$Station = 'C')
    $d = Get-PSDrive -Name $Station
    [math]::Round($d.Free / 1GB, 1)
}
Get-SchijfRuimte -Station 'C'
```

**ExecutionPolicy** bepaalt of scripts mogen draaien. Eerst bekijken:

```powershell safe
Get-ExecutionPolicy -List
```

Instellen voor alleen jouw gebruikersaccount (geen admin nodig):

```powershell change
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Een gedownload script waarvan je de inhoud hebt gelezen en vertrouwt deblokkeren, en daarna uitvoeren (het huidige pad is `.\`):

```powershell change
Unblock-File -Path .\script.ps1
.\script.ps1
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `$variabele = waarde` | Wijst een waarde toe; types optioneel (`[int]`, `[string]`) |
| `@( ... )` | Array |
| `@{ sleutel = waarde }` | Hashtable |
| `-eq -ne -gt -lt -like -match` | Vergelijken: gelijk, ongelijk, groter, kleiner, jokertekens, reguliere expressie |
| `param( ... )` | Parameters van een script of functie |
| `-Scope` (bij `Set-ExecutionPolicy`) | `Process`, `CurrentUser` of `LocalMachine` |
| `Restricted` | Geen scripts, alleen losse commando's (standaard op Windows-clients) |
| `RemoteSigned` | Lokale scripts mogen; gedownloade scripts moeten ondertekend zijn (standaard op Windows Server) |

## Voorbeeld

Sla dit op als `diskcheck.ps1` en voer het uit met `.\diskcheck.ps1 -Drempel 20`.

```powershell safe
param([int]$Drempel = 10)
$vrij = [math]::Round((Get-PSDrive C).Free / 1GB, 1)
if ($vrij -lt $Drempel) { "WAARSCHUWING: nog maar $vrij GB vrij op C:" }
else { "OK: $vrij GB vrij op C:" }
```

## Verwachte uitvoer

```text output
OK: 87,4 GB vrij op C:
```

Het getal en de decimale komma hangen af van je schijf en regio-instellingen.

## Veelvoorkomende fouten

- **`... cannot be loaded because running scripts is disabled on this system` (`PSSecurityException`, `UnauthorizedAccess`)**: de ExecutionPolicy staat op `Restricted`. Stel `RemoteSigned` in voor `CurrentUser`.
- **Script komt van internet en wordt geblokkeerd**: de zone-markering staat op het bestand. Lees eerst de inhoud en gebruik daarna `Unblock-File`.
- **Script wordt niet gevonden**: PowerShell voert geen scripts uit de huidige map uit zonder pad. Gebruik `.\script.ps1`.
- **Spaties rond `=` of vergeten `$`**: `$naam = 'Anna'` is goed, `naam = 'Anna'` niet.
- **Enkele versus dubbele quotes**: `'$naam'` toont letterlijk `$naam`; `"$naam"` toont de waarde.

## Controle achteraf

`Get-ExecutionPolicy -List` toont per scope het effectieve beleid. Test een script eerst met onschuldige, alleen lezende commando's voordat je er wijzigende cmdlets aan toevoegt.

## Waarschuwingen

> [!WAARSCHUWING] ExecutionPolicy is geen beveiligingsgrens. Het voorkomt dat je per ongeluk een script draait, maar een gebruiker kan het beleid omzeilen. Beheer wat er daadwerkelijk mag draaien via andere maatregelen.

> [!WAARSCHUWING] Zet de ExecutionPolicy niet voor de hele machine op `Unrestricted` of `Bypass` om een probleem te omzeilen. Gebruik `CurrentUser` met `RemoteSigned`.

> [!INFO] ExecutionPolicy is alleen van toepassing op Windows. Op Linux en macOS is PowerShell altijd `Unrestricted`.
---
id: powershell-gebruikers-uit-csv
title: Gebruikers aanmaken uit een CSV-bestand met PowerShell (met -WhatIf)
category: automatisering
subcategory: PowerShell
description: Een script dat Active Directory-gebruikers aanmaakt uit een CSV-bestand, met een droogloop via -WhatIf, controles en logging.
kind: script
platform: Windows Server met Active Directory; Windows 10/11 met RSAT
version: Windows PowerShell 5.1 of PowerShell 7 met de ActiveDirectory-module (RSAT); getest in structuur, pas parameters aan op je omgeving
difficulty: gevorderd
tech: [PowerShell, Active Directory, CSV]
tags: [csv, import-csv, new-aduser, gebruikers aanmaken, bulk, active directory, whatif, shouldprocess, onboarding, accounts aanmaken, add-adgroupmember, new-localuser, script, wachtwoord]
wp: [P2-K1-W2, B1-K1-W3, B1-K2-W2]
related: [powershell-basis, powershell-secrets-credentials, exitcodes-foutafhandeling, powershell-service-controle, ad-gebruikers-groepen-powershell, lokale-gebruikers-groepen]
rights: Recht om gebruikers aan te maken in de doel-OU (bijvoorbeeld gedelegeerd of Domain Admins) en de ActiveDirectory-module
status: practice
errorcodes: []
source: New-ADUser | https://learn.microsoft.com/en-us/powershell/module/activedirectory/new-aduser | official | PowerShell-module ActiveDirectory
source: Import-Csv | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/import-csv | official | PowerShell documentatie
source: about_Functions_CmdletBindingAttribute | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_functions_cmdletbindingattribute | official | PowerShell documentatie
---
## Doel

Een script dat per regel in een CSV-bestand een gebruiker aanmaakt in Active Directory. Met `-WhatIf` laat het eerst zien wat het zou doen zonder iets te wijzigen. Handig voor het aanmaken van veel accounts tegelijk, bijvoorbeeld bij een nieuwe klas of afdeling.

## Wanneer gebruik je dit?

- Je moet meer dan een paar gebruikers aanmaken en wilt fouten door handmatig werk voorkomen.
- Je wilt een gedocumenteerde, herhaalbare werkwijze met een logbestand.

## Procedure

1. Maak het CSV-bestand met kolommen `Voornaam;Achternaam;Gebruikersnaam;Groep`.
2. Controleer de OU, het UPN-achtervoegsel en de groepsnamen.
3. Draai het script met `-WhatIf`.
4. Test met een CSV van een regel.
5. Voer het script uit voor het hele bestand.

```text
Voornaam;Achternaam;Gebruikersnaam;Groep
Sanne;Bakker;sbakker;GG_Medewerkers
Pieter;de Vries;pdevries;GG_Medewerkers
```

Sla het CSV-bestand op als UTF-8. Excel gebruikt in Nederland meestal een puntkomma als scheidingsteken; daarom gebruikt het script `-Delimiter ';'`.

## Commando's

Sla het script op als `Nieuwe-Gebruikers.ps1`.

```powershell change
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)][string]$CsvPad,
    [Parameter(Mandatory)][string]$OuPad,
    [Parameter(Mandatory)][securestring]$StartWachtwoord,
    [string]$UpnSuffix = 'school.local',
    [string]$LogPad = '.\gebruikers-aanmaken.log'
)

Import-Module ActiveDirectory -ErrorAction Stop

function Write-Log {
    param([string]$Bericht)
    '{0:yyyy-MM-dd HH:mm:ss} {1}' -f (Get-Date), $Bericht | Add-Content -Path $LogPad
}

$regels = Import-Csv -Path $CsvPad -Delimiter ';' -Encoding UTF8
foreach ($r in $regels) {
    $sam = $r.Gebruikersnaam.Trim()
    if ($sam -notmatch '^[a-z0-9.]{3,20}$') {
        Write-Log "OVERGESLAGEN: ongeldige gebruikersnaam '$sam'"
        continue
    }
    if (Get-ADUser -Filter "SamAccountName -eq '$sam'") {
        Write-Log "OVERGESLAGEN: $sam bestaat al"
        continue
    }
    if ($PSCmdlet.ShouldProcess($sam, 'Gebruiker aanmaken in Active Directory')) {
        try {
            New-ADUser -Name "$($r.Voornaam) $($r.Achternaam)" `
                -GivenName $r.Voornaam -Surname $r.Achternaam `
                -SamAccountName $sam -UserPrincipalName "$sam@$UpnSuffix" `
                -Path $OuPad -AccountPassword $StartWachtwoord `
                -ChangePasswordAtLogon $true -Enabled $true -ErrorAction Stop
            Add-ADGroupMember -Identity $r.Groep -Members $sam -ErrorAction Stop
            Write-Log "AANGEMAAKT: $sam in groep $($r.Groep)"
        }
        catch {
            Write-Log "FOUT bij ${sam}: $($_.Exception.Message)"
        }
    }
}
```

Droogloop. Dit wijzigt niets; het script toont per gebruiker wat het zou doen:

```powershell safe
.\Nieuwe-Gebruikers.ps1 -CsvPad .\klas1.csv -OuPad 'OU=Leerlingen,DC=school,DC=local' -WhatIf
```

Echte uitvoering. PowerShell vraagt om het startwachtwoord (als beveiligde invoer):

```powershell change
.\Nieuwe-Gebruikers.ps1 -CsvPad .\klas1.csv -OuPad 'OU=Leerlingen,DC=school,DC=local'
```

Voor een lokale gebruiker op een pc (geen domein) gebruik je `New-LocalUser` en `Add-LocalGroupMember`:

```powershell change admin
$wachtwoord = Read-Host -AsSecureString 'Wachtwoord'
New-LocalUser -Name 'sbakker' -Password $wachtwoord -FullName 'Sanne Bakker' -PasswordNeverExpires:$false
Add-LocalGroupMember -Group 'Users' -Member 'sbakker'
```

De naam van de lokale groep hangt af van de taal van Windows (bijvoorbeeld `Users` of `Gebruikers`).

## Parameters

| Parameter | Betekenis |
|---|---|
| `-CsvPad` | Pad naar het CSV-bestand |
| `-OuPad` | Distinguished Name van de doel-OU, bijvoorbeeld `OU=Leerlingen,DC=school,DC=local` |
| `-StartWachtwoord` | Startwachtwoord (beveiligde tekenreeks); vraagt PowerShell als je het weglaat |
| `-UpnSuffix` | Domeinachtervoegsel van de inlognaam |
| `-LogPad` | Pad van het logbestand |
| `-WhatIf` | Droogloop zonder wijzigingen |
| `-Confirm` | Vraagt bevestiging per gebruiker |

## Voorbeeld

Voor de bovenstaande CSV toont `-WhatIf` regels zoals deze:

```text output
What if: Performing the operation "Gebruiker aanmaken in Active Directory" on target "sbakker".
What if: Performing the operation "Gebruiker aanmaken in Active Directory" on target "pdevries".
```

## Verwachte uitvoer

Na de echte uitvoering bevat het logbestand per gebruiker een regel:

```text output
2026-12-01 10:15:03 AANGEMAAKT: sbakker in groep GG_Medewerkers
2026-12-01 10:15:04 OVERGESLAGEN: pdevries bestaat al
```

## Veelvoorkomende fouten

- **`The term 'New-ADUser' is not recognized`**: de ActiveDirectory-module (RSAT) ontbreekt. Installeer RSAT of draai het script op een domeincontroller of beheerserver.
- **`Access is denied` of `Insufficient access rights`**: jouw account mag niet in die OU aanmaken.
- **`The password does not meet the length, complexity, or history requirement`**: het startwachtwoord voldoet niet aan het domeinbeleid.
- **`The specified account already exists`**: de gebruikersnaam of UPN is al in gebruik. Het script controleert alleen `SamAccountName`.
- **`Cannot find an object with identity` bij de groep**: de groepsnaam in de CSV klopt niet. De gebruiker is dan wel aangemaakt maar niet toegevoegd.
- **Vreemde tekens in namen**: het CSV-bestand is niet UTF-8. Sla opnieuw op met de juiste codering.

## Controle achteraf

```powershell safe
Get-ADUser -Identity sbakker -Properties Enabled, PasswordLastSet, MemberOf, LastLogonDate |
    Select-Object SamAccountName, Enabled, PasswordLastSet, MemberOf
```

Controleer ook het logbestand en tel de gebruikers in de OU: `(Get-ADUser -SearchBase 'OU=Leerlingen,DC=school,DC=local' -Filter *).Count`.

## Waarschuwingen

> [!WAARSCHUWING] Test altijd eerst met `-WhatIf` en daarna met een CSV van een regel. Een foute OU of groep levert in een keer tientallen foutieve accounts op.

> [!WAARSCHUWING] Een gedeeld startwachtwoord is een risico. Het script dwingt wachtwoordwijziging bij de eerste aanmelding af (`-ChangePasswordAtLogon`), maar deel het wachtwoord via een veilig kanaal en schrijf het nooit naar het logbestand.

> [!INFO] Het script valideert de gebruikersnaam met een reguliere expressie voordat die in een filter komt. Dat voorkomt fouten door tekens als aanhalingstekens.

> [!INFO] Dit is een voorbeeldscript. Pas OU, groepen, naamgeving, e-mailadres en eventuele attributen aan op het beleid van je organisatie.
---
id: powershell-service-controle
title: Service-controlescript met logging in PowerShell
category: automatisering
subcategory: PowerShell
description: Een script dat controleert of Windows-services draaien, ze zo nodig start en alles in een logbestand vastlegt.
kind: script
platform: Windows 10/11, Windows Server; PowerShell 5.1 en 7
version: Windows PowerShell 5.1 en PowerShell 7.x; cmdlets Get-Service en Start-Service zijn beschikbaar in beide
difficulty: gemiddeld
tech: [PowerShell, Windows Services, Logging]
tags: [service, get-service, start-service, logging, log, monitoring, controle, add-content, whatif, herstart service, spooler, w32time, services bewaken, script, exit code]
wp: [P2-K1-W2, B1-K2-W2, B1-K1-W1]
related: [powershell-basis, geplande-taak-powershell, exitcodes-foutafhandeling, powershell-gebruikers-uit-csv]
rights: Services lezen kan met standaardrechten; services starten vraagt meestal Administrator
status: practice
errorcodes: []
source: Get-Service | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-service | official | PowerShell documentatie
source: Start-Service | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/start-service | official | PowerShell documentatie
source: Add-Content | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/add-content | official | PowerShell documentatie
---
## Doel

Het script controleert een lijst met services. Draait een service niet, dan probeert het die te starten en legt het resultaat vast met datum, niveau en bericht. Het geeft een exitcode terug die een geplande taak kan gebruiken.

## Wanneer gebruik je dit?

- Een belangrijke service (bijvoorbeeld de printspooler) valt soms uit en je wilt dat automatisch herstellen en vastleggen.
- Je wilt in een logbestand zien hoe vaak en wanneer een service uitvalt.

## Commando's

Sla op als `Controleer-Services.ps1`. Het script gebruikt `SupportsShouldProcess`, zodat `-WhatIf` het starten niet echt uitvoert.

```powershell change admin
[CmdletBinding(SupportsShouldProcess)]
param(
    [string[]]$ServiceNaam = @('Spooler', 'W32Time'),
    [string]$LogPad = 'C:\Logs\service-check.log'
)

function Write-Log {
    param(
        [string]$Bericht,
        [ValidateSet('INFO', 'WARN', 'ERROR')][string]$Niveau = 'INFO'
    )
    $regel = '{0:yyyy-MM-dd HH:mm:ss} [{1}] {2}' -f (Get-Date), $Niveau, $Bericht
    Add-Content -Path $LogPad -Value $regel
}

$map = Split-Path -Path $LogPad -Parent
if (-not (Test-Path -Path $map)) { New-Item -ItemType Directory -Path $map | Out-Null }

$fout = $false
foreach ($naam in $ServiceNaam) {
    $svc = Get-Service -Name $naam -ErrorAction SilentlyContinue
    if (-not $svc) {
        Write-Log "Service $naam bestaat niet" 'ERROR'
        $fout = $true
        continue
    }
    if ($svc.Status -eq 'Running') {
        Write-Log "$naam draait"
        continue
    }
    Write-Log "$naam heeft status $($svc.Status); starten wordt geprobeerd" 'WARN'
    if ($PSCmdlet.ShouldProcess($naam, 'Service starten')) {
        try {
            Start-Service -Name $naam -ErrorAction Stop
            (Get-Service -Name $naam).WaitForStatus('Running', '00:00:30')
            Write-Log "$naam is gestart"
        }
        catch {
            Write-Log "Starten van $naam mislukt: $($_.Exception.Message)" 'ERROR'
            $fout = $true
        }
    }
}

if ($fout) { exit 1 } else { exit 0 }
```

Alleen kijken, zonder iets te starten. De logregels worden wel geschreven:

```powershell safe
.\Controleer-Services.ps1 -WhatIf
```

Draaien als beheerder:

```powershell change admin
.\Controleer-Services.ps1 -ServiceNaam 'Spooler', 'W32Time' -LogPad 'C:\Logs\service-check.log'
```

Het logbestand lezen:

```powershell safe
Get-Content -Path 'C:\Logs\service-check.log' -Tail 20
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-ServiceNaam` | De korte namen van de services (zoals `Get-Service` ze toont in de kolom `Name`) |
| `-LogPad` | Pad van het logbestand; de map wordt aangemaakt als die ontbreekt |
| `-WhatIf` | Toont wat zou gebeuren zonder een service te starten |
| Exitcode 0 / 1 | 0 = alles in orde, 1 = er was een fout |

## Voorbeeld

Test het script met een service die je mag starten, bijvoorbeeld de spooler op een testpc. Stop eerst de service handmatig (`Stop-Service -Name Spooler`), draai het script en controleer in het logbestand en met `Get-Service -Name Spooler` of de service weer draait.

## Verwachte uitvoer

```text output
2026-12-01 03:00:01 [INFO] W32Time draait
2026-12-01 03:00:01 [WARN] Spooler heeft status Stopped; starten wordt geprobeerd
2026-12-01 03:00:03 [INFO] Spooler is gestart
```

## Veelvoorkomende fouten

- **`Cannot find any service with service name`**: typfout. De korte naam kan verschillen van de weergavenaam. Zoek met `Get-Service | Where-Object DisplayName -like '*print*'`.
- **`Access is denied` of `Cannot open ... service on computer`**: je draait zonder administratorrechten.
- **Service staat op uitgeschakeld**: starten mislukt. Het script meldt dat in het log; wijzig het opstarttype alleen na overleg (`Set-Service -Name ... -StartupType Automatic`).
- **`WaitForStatus` verloopt**: de service start te langzaam. Verhoog de wachttijd of onderzoek de afhankelijkheden.
- **Logmap is niet beschrijfbaar**: het account dat het script draait mag niet schrijven. Kies een map met schrijfrechten.

## Controle achteraf

Controleer `Get-Service -Name Spooler` en lees het log. Controleer ook de Windows-gebeurtenislogs (Service Control Manager, bron `Service Control Manager`) als een service steeds uitvalt; herstarten lost de oorzaak niet op.

## Waarschuwingen

> [!WAARSCHUWING] Een script dat een service steeds opnieuw start kan een onderliggend probleem verbergen. Controleer regelmatig het log en onderzoek services die vaak uitvallen.

> [!WAARSCHUWING] Test niet op kritieke productiediensten. Het starten van een service met afhankelijkheden kan andere diensten raken.

> [!INFO] Het logbestand groeit. Roteer of verwijder oude logregels periodiek, bijvoorbeeld met een tweede script of een geplande opschoontaak.
---
id: geplande-taak-powershell
title: Geplande taak aanmaken met Register-ScheduledTask en schtasks
category: automatisering
subcategory: Taakplanning
description: Een script of programma automatisch laten draaien met een geplande taak, via PowerShell (Register-ScheduledTask) of het commando schtasks.
kind: procedure
platform: Windows 10/11, Windows Server
version: Windows 10/11 en Windows Server 2016 of nieuwer; de module ScheduledTasks is in Windows PowerShell 5.1 en PowerShell 7 op Windows beschikbaar
difficulty: gemiddeld
tech: [PowerShell, Task Scheduler, CMD, schtasks]
tags: [geplande taak, scheduled task, register-scheduledtask, schtasks, taakplanner, task scheduler, automatisch uitvoeren, trigger, new-scheduledtaskaction, start-scheduledtask, lasttaskresult, planning, cron windows]
wp: [P2-K1-W2, B1-K2-W2, B1-K1-W3]
related: [powershell-service-controle, powershell-basis, exitcodes-foutafhandeling, powershell-secrets-credentials, bash-backup-cron, services-processen-beheren, linux-cron-crontab]
rights: Administrator voor taken als SYSTEM of met hoogste rechten
status: official
errorcodes: [0x0, 0x1, 0x41301, 0x41303]
source: Register-ScheduledTask | https://learn.microsoft.com/en-us/powershell/module/scheduledtasks/register-scheduledtask | official | PowerShell documentatie
source: New-ScheduledTaskAction | https://learn.microsoft.com/en-us/powershell/module/scheduledtasks/new-scheduledtaskaction | official | PowerShell documentatie
source: schtasks create | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/schtasks-create | official | Windows-opdrachten
---
## Doel

Met de Taakplanner (Task Scheduler) laat je een script op vaste tijden of bij een gebeurtenis draaien zonder dat iemand inlogt. Je kunt dat in de grafische interface doen, met PowerShell of met `schtasks`.

## Wanneer gebruik je dit?

- Een script (bijvoorbeeld de service-controle) moet elke nacht draaien.
- Je wilt een taak scriptmatig uitrollen op meerdere pc's of servers.

## Procedure

1. Test het script handmatig en noteer het volledige pad.
2. Kies onder welk account de taak draait (SYSTEM of een eigen account met alleen de nodige rechten).
3. Maak de taak aan en start hem eenmalig handmatig.
4. Controleer het resultaat en het logbestand.

## Commando's

**PowerShell** (als administrator). Een dagelijkse taak om 03:00 als SYSTEM:

```powershell change admin
$actie = New-ScheduledTaskAction -Execute 'powershell.exe' `
    -Argument '-NoProfile -ExecutionPolicy Bypass -File "C:\Scripts\Controleer-Services.ps1"'
$trigger = New-ScheduledTaskTrigger -Daily -At '03:00'
$principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName 'ServiceControle' -Action $actie -Trigger $trigger `
    -Principal $principal -Description 'Controleert en herstelt services'
```

Handmatig starten en de status bekijken:

```powershell change admin
Start-ScheduledTask -TaskName 'ServiceControle'
Get-ScheduledTask -TaskName 'ServiceControle' | Get-ScheduledTaskInfo
```

Verwijderen:

```powershell danger admin
Unregister-ScheduledTask -TaskName 'ServiceControle' -Confirm:$false
```

**schtasks** (CMD, als administrator). Dezelfde taak:

```cmd change admin
schtasks /create /tn "ServiceControle" /tr "powershell.exe -NoProfile -ExecutionPolicy Bypass -File C:\Scripts\Controleer-Services.ps1" /sc daily /st 03:00 /ru SYSTEM
schtasks /run /tn "ServiceControle"
schtasks /query /tn "ServiceControle" /v /fo list
```

```cmd danger admin
schtasks /delete /tn "ServiceControle" /f
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-Execute` / `/tr` | Programma (en argumenten) dat draait |
| `-Argument` | Argumenten, zoals `-File "pad\script.ps1"` |
| `-Daily -At` / `/sc daily /st` | Schema: elke dag om dit tijdstip |
| `-UserId` / `/ru` | Account waaronder de taak draait; `SYSTEM` heeft geen wachtwoord nodig |
| `-RunLevel Highest` | Draait met de hoogste rechten van dat account |
| `-TaskName` / `/tn` | Naam van de taak |
| `-NoProfile` | Laadt het PowerShell-profiel niet; sneller en voorspelbaarder |

## Voorbeeld

Maak de taak `ServiceControle` aan zoals hierboven, start hem met `Start-ScheduledTask` en lees daarna `LastTaskResult` en het logbestand van het script.

## Verwachte uitvoer

`Get-ScheduledTaskInfo` toont onder meer `LastRunTime`, `LastTaskResult` en `NextRunTime`.

| LastTaskResult | Betekenis |
|---|---|
| `0` (0x0) | Gelukt |
| `1` (0x1) | Het script of programma eindigde met exitcode 1 |
| `267009` (0x41301) | De taak draait op dit moment |
| `267011` (0x41303) | De taak is nog niet gestart |

Andere codes kunnen duiden op een pad- of rechtenprobleem; zoek de code op in de documentatie.

## Veelvoorkomende fouten

- **Taak draait niet, `LastTaskResult` niet nul**: draai hetzelfde commando handmatig onder hetzelfde account. De exitcode van het script (zie het artikel over exitcodes) komt in `LastTaskResult` terug.
- **Pad met spaties**: zet het pad tussen aanhalingstekens binnen het argument.
- **De taak vindt bestanden niet**: de actie start in een andere werkmap. Gebruik volledige paden of stel `-WorkingDirectory` in.
- **Een taak met een gebruikersaccount draait alleen als die ingelogd is**: voor onbewaakte uitvoering heeft de taak een wachtwoord nodig (`-LogonType Password`) of draait als SYSTEM.
- **Netwerkpaden of gedeelde schijven werken niet**: SYSTEM heeft op het netwerk de rechten van het computeraccount.
- **`schtasks`: `/tr` te lang**: de opdracht in `/tr` is beperkt tot ongeveer 261 tekens. Gebruik een scriptbestand en een korter commando.

## Controle achteraf

Start de taak een keer handmatig, wacht tot hij klaar is en controleer `LastTaskResult` (0) en het logbestand van het script. Controleer na de eerste nachtelijke uitvoering of `LastRunTime` klopt.

## Waarschuwingen

> [!WAARSCHUWING] `-ExecutionPolicy Bypass` in het argument is handig voor een intern, beheerd script, maar schakelt het beleid voor die ene aanroep uit. Beperk schrijfrechten op de scriptmap zodat gewone gebruikers het script niet kunnen aanpassen: de taak draait met hoge rechten.

> [!WAARSCHUWING] Zet geen wachtwoorden in het argument of in de taakomschrijving. Gebruik SYSTEM of een beheerd serviceaccount.

> [!INFO] Verwijder taken die niet meer nodig zijn; een vergeten taak met hoge rechten is een risico.
---
id: powershell-rest-json
title: REST-API en JSON in PowerShell: Invoke-RestMethod, ConvertTo-Json en ConvertFrom-Json
category: automatisering
subcategory: PowerShell
description: Gegevens ophalen en versturen met een REST-API in PowerShell en JSON omzetten van en naar objecten.
kind: script
platform: Windows 10/11, Windows Server, Linux, macOS; PowerShell 5.1 en 7
version: Windows PowerShell 5.1 en PowerShell 7.x; parameters zoals -Authentication, -SkipHttpErrorCheck en -StatusCodeVariable bestaan alleen in PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, REST, JSON, API]
tags: [invoke-restmethod, convertto-json, convertfrom-json, json, rest, api, bearer token, headers, post, get, depth, invoke-webrequest, tls 1.2, paginering, import export json]
wp: [P2-K1-W2, B1-K3-W2]
related: [http-statuscodes-rest, powershell-secrets-credentials, exitcodes-foutafhandeling, powershell-basis, python-systeembeheer]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: [401, 403, 404, 429]
source: Invoke-RestMethod | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/invoke-restmethod | official | PowerShell documentatie
source: ConvertTo-Json | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/convertto-json | official | PowerShell documentatie
source: ConvertFrom-Json | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/convertfrom-json | official | PowerShell documentatie
---
## Doel

Veel systemen bieden een REST-API met JSON. `Invoke-RestMethod` roept zo'n API aan en zet het JSON-antwoord direct om in PowerShell-objecten. Met `ConvertTo-Json` en `ConvertFrom-Json` zet je gegevens om tussen objecten en JSON-tekst.

## Wanneer gebruik je dit?

- Je haalt gegevens op uit een webdienst en verwerkt ze in een script.
- Je stuurt gegevens (bijvoorbeeld een nieuwe gebruiker) naar een API.
- Je leest of schrijft een JSON-configuratiebestand.

## Commando's

Gegevens ophalen (`GET`); het resultaat is al een object:

```powershell safe
$antwoord = Invoke-RestMethod -Uri 'https://api.example.com/v1/klanten' -Method Get -TimeoutSec 30
$antwoord | Select-Object -First 3
```

Met een Bearer-token in de header (token uit een beveiligde bron, zie het artikel over secrets):

```powershell safe
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri 'https://api.example.com/v1/klanten/14' -Headers $headers
```

Object versturen (`POST`) als JSON:

```powershell change
$klant = @{ voornaam = 'Sanne'; achternaam = 'Bakker'; plaats = 'Utrecht' }
$json = $klant | ConvertTo-Json
Invoke-RestMethod -Uri 'https://api.example.com/v1/klanten' -Method Post `
    -Body $json -ContentType 'application/json' -Headers $headers
```

JSON lezen en schrijven in een bestand:

```powershell safe
$config = Get-Content -Path .\config.json -Raw | ConvertFrom-Json
$config.server
```

```powershell change
$config | ConvertTo-Json -Depth 5 | Set-Content -Path .\config.json -Encoding utf8
```

Foutafhandeling met `try/catch`. `-ErrorAction Stop` zorgt dat een fout als uitzondering in het `catch`-blok terechtkomt. De statuscode uitlezen staat in het artikel over HTTP-statuscodes:

```powershell safe
try {
    $r = Invoke-RestMethod -Uri 'https://api.example.com/v1/klanten/999' -Headers $headers -ErrorAction Stop
}
catch {
    Write-Warning "Aanroep mislukt: $($_.Exception.Message)"
}
```

Op oudere Windows-systemen kan Windows PowerShell 5.1 TLS 1.2 niet standaard gebruiken. Zet dat dan aan voor de sessie:

```powershell change
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-Uri` | Adres van het eindpunt |
| `-Method` | `Get`, `Post`, `Put`, `Delete`, `Patch` |
| `-Headers` | Hashtable met headers, zoals `Authorization` |
| `-Body` | De inhoud die je verstuurt |
| `-ContentType` | Bijvoorbeeld `application/json` |
| `-TimeoutSec` | Maximale wachttijd |
| `-Depth` (`ConvertTo-Json`) | Hoeveel niveaus geneste objecten worden omgezet; standaard 2 |
| `-Raw` (`Get-Content`) | Leest het bestand als een tekenreeks, nodig voor `ConvertFrom-Json` |

## Voorbeeld

Haal alle klanten op, filter in PowerShell en exporteer naar CSV:

```powershell safe
Invoke-RestMethod -Uri 'https://api.example.com/v1/klanten' -Headers $headers |
    Where-Object { $_.plaats -eq 'Utrecht' } |
    Select-Object voornaam, achternaam |
    Export-Csv -Path .\utrecht.csv -NoTypeInformation -Delimiter ';'
```

## Verwachte uitvoer

Voor een `GET` toont PowerShell de eigenschappen van het ontvangen object, zoals `voornaam` en `achternaam`. De hostnaam in de voorbeelden is een plaatsvervanger; vervang die door je eigen API.

## Veelvoorkomende fouten

- **Geneste gegevens ontbreken na `ConvertTo-Json`**: de standaarddiepte is 2. Gebruik `-Depth` met een hogere waarde.
- **`The remote server returned an error: (401) Unauthorized`**: token ontbreekt, is verlopen of de header is fout.
- **Een array met een element wordt een los object**: een lijst van een element komt terug als object. Gebruik `@(...)` om altijd een array te krijgen.
- **`Invoke-RestMethod : The underlying connection was closed`** op oudere systemen: stel TLS 1.2 in (zie boven).
- **Tekens met accenten komen verkeerd door**: let op de codering. Geef `-Encoding utf8` mee bij het schrijven van bestanden.

## Controle achteraf

Vraag het object na het aanmaken met een `GET` op en vergelijk het met wat je verstuurde. Controleer de HTTP-statuscode, zie het artikel over HTTP-statuscodes.

## Waarschuwingen

> [!WAARSCHUWING] Zet tokens en wachtwoorden niet in het script. Gebruik een secretstore of een omgevingsvariabele die alleen voor het proces bestaat.

> [!WAARSCHUWING] `-Method Delete`, `Put` en `Patch` wijzigen echte gegevens. Test eerst op een testomgeving.

> [!INFO] `-SkipCertificateCheck` (PowerShell 7) schakelt certificaatcontrole uit. Gebruik dat nooit in productie.
---
id: powershell-secrets-credentials
title: Secrets en credentials in PowerShell: Get-Credential, SecureString en SecretManagement
category: automatisering
subcategory: Security in scripts
description: Wachtwoorden en tokens veilig gebruiken in PowerShell-scripts, met uitleg van de beperkingen van ConvertFrom-SecureString en DPAPI.
kind: concept
platform: Windows 10/11, Windows Server; PowerShell 5.1 en 7
version: Windows PowerShell 5.1 en PowerShell 7.x; module Microsoft.PowerShell.SecretManagement en SecretStore (installeren vanuit de PowerShell Gallery); gedrag van SecureString verschilt op Linux en macOS
difficulty: gevorderd
tech: [PowerShell, Security, SecretManagement]
tags: [get-credential, securestring, convertfrom-securestring, convertto-securestring, dpapi, secretmanagement, secretstore, set-secret, get-secret, wachtwoord, token, api key, credentials opslaan, export-clixml, geheimen, secrets in scripts, key vault]
wp: [P2-K1-W2, P2-K2-W1]
related: [powershell-rest-json, geplande-taak-powershell, powershell-gebruikers-uit-csv, exitcodes-foutafhandeling]
rights: Geen verhoogde rechten nodig; modules installeren met Scope CurrentUser
status: official
errorcodes: [Key not valid for use in specified state]
source: Get-Credential | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.security/get-credential | official | PowerShell documentatie
source: ConvertFrom-SecureString | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.security/convertfrom-securestring | official | PowerShell documentatie
source: Export-Clixml | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/export-clixml | official | PowerShell documentatie
source: Overzicht van SecretManagement | https://learn.microsoft.com/en-us/powershell/utility-modules/secretmanagement/overview | official | PowerShell documentatie
---
## Doel

Scripts hebben vaak een wachtwoord, API-sleutel of token nodig. Zet zulke geheimen nooit als gewone tekst in het script. Dit artikel laat zien hoe je ze interactief invoert, versleuteld bewaart en via een secretstore ophaalt, en wat de beperkingen zijn.

## Wanneer gebruik je dit?

- Een script moet inloggen op een API, database of server.
- Je wilt dat een geplande taak zonder interactie een geheim kan gebruiken.
- Je controleert bestaande scripts op wachtwoorden in platte tekst.

## Commando's

**Interactief invoeren.** `Get-Credential` toont een invoervenster of prompt en geeft een `PSCredential` terug. Het wachtwoord zit daarin als `SecureString`:

```powershell safe
$cred = Get-Credential -UserName 'DOMEIN\beheerder' -Message 'Voer het wachtwoord in'
$wachtwoord = Read-Host -AsSecureString 'Token of wachtwoord'
```

Veel cmdlets accepteren een `PSCredential` direct, bijvoorbeeld `Invoke-Command -ComputerName SRV01 -Credential $cred`.

**Bewaren in een bestand (DPAPI).** Op Windows versleutelt `Export-Clixml` een `PSCredential` met DPAPI. Alleen dezelfde gebruiker op dezelfde computer kan het weer lezen:

```powershell change
Get-Credential | Export-Clixml -Path "$env:USERPROFILE\api-cred.xml"
```

```powershell safe
$cred = Import-Clixml -Path "$env:USERPROFILE\api-cred.xml"
```

`ConvertFrom-SecureString` en `ConvertTo-SecureString` werken vergelijkbaar. Zonder `-Key` gebruikt Windows DPAPI:

```powershell change
Read-Host -AsSecureString 'Wachtwoord' | ConvertFrom-SecureString | Set-Content -Path "$env:USERPROFILE\token.txt"
$beveiligd = Get-Content -Path "$env:USERPROFILE\token.txt" | ConvertTo-SecureString
```

**SecretManagement.** Deze modules slaan geheimen op in een kluis (vault) en geven één manier om ze op te halen, ongeacht waar ze staan:

```powershell change
Install-Module -Name Microsoft.PowerShell.SecretManagement, Microsoft.PowerShell.SecretStore -Scope CurrentUser
Register-SecretVault -Name LokaleKluis -ModuleName Microsoft.PowerShell.SecretStore -DefaultVault
Set-Secret -Name ApiToken -Secret 'vervang-met-het-echte-token'
```

```powershell safe
Get-SecretInfo
$token = Get-Secret -Name ApiToken -AsPlainText
```

Een geheim verwijderen:

```powershell danger
Remove-Secret -Name ApiToken -Vault LokaleKluis
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `SecureString` | Versleutelde tekenreeks in het geheugen; geen echte bescherming van de waarde op schijf |
| `PSCredential` | Gebruikersnaam plus wachtwoord als `SecureString` |
| `Export-Clixml` / `Import-Clixml` | Bewaart en leest objecten; op Windows beschermd met DPAPI |
| `-Key` / `-SecureKey` (`ConvertFrom-SecureString`) | Versleutelt met een AES-sleutel in plaats van DPAPI |
| `Set-Secret`, `Get-Secret`, `Remove-Secret` | Beheert geheimen in een vault |
| `-AsPlainText` | Geeft het geheim als gewone tekst terug (voorzichtig gebruiken) |

## Voorbeeld

Een script haalt het API-token op uit de kluis in plaats van uit de scripttekst:

```powershell safe
$token = Get-Secret -Name ApiToken -AsPlainText
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri 'https://api.example.com/v1/klanten' -Headers $headers
```

## Verwachte uitvoer

`Get-SecretInfo` toont de naam, het type en de kluis van elk geheim, maar niet de waarde.

## Veelvoorkomende fouten

- **`Key not valid for use in specified state`**: je leest een met DPAPI versleuteld bestand onder een ander gebruikersaccount of op een andere computer. Dat gebeurt vaak als een geplande taak onder een ander account draait dan het account waarmee je het bestand maakte.
- **`ConvertFrom-SecureString` zonder `-Key` werkt niet op Linux of macOS**: DPAPI bestaat daar niet. Gebruik daar SecretManagement of een kluis van het platform.
- **De SecretStore vraagt om een wachtwoord in een geplande taak**: de store is standaard met een wachtwoord beveiligd. Onbewaakt gebruik vraagt een bewuste afweging (zie waarschuwingen).
- **Het geheim staat toch in het logbestand of de geschiedenis**: je hebt het als argument of in tekst gebruikt. Controleer `Get-History` en het log.

## Controle achteraf

Zoek je scripts, repository en logs op wachtwoorden en tokens in platte tekst. Controleer met `Get-SecretInfo` dat de gewenste geheimen in de kluis staan en test het script onder het account waaronder het in productie draait.

## Waarschuwingen

> [!WAARSCHUWING] DPAPI beschermt tegen andere gebruikers en computers, niet tegen een aanvaller die als jouw account op jouw computer draait: die kan het bestand gewoon ontsleutelen. Een bestand met `-Key` is alleen zo veilig als de sleutel; staat de sleutel naast het bestand, dan is er geen echte bescherming.

> [!WAARSCHUWING] `-AsPlainText` en `GetNetworkCredential().Password` leveren de waarde als gewone tekst op. Gebruik dat alleen op het moment dat het nodig is en schrijf het nooit naar logs of het scherm.

> [!WAARSCHUWING] Met `Set-SecretStoreConfiguration -Authentication None` is de SecretStore niet met een wachtwoord beveiligd. Dat maakt onbewaakt gebruik mogelijk, maar iedereen die als dat account draait kan de geheimen lezen. Overweeg een bedrijfskluis (zoals Azure Key Vault via een extension-module) voor gevoelige geheimen.

> [!INFO] Het gedrag van `SecureString` en `Export-Clixml` op niet-Windowsplatformen verschilt; controleer de documentatie voor jouw platform voordat je erop vertrouwt.
---
id: bash-scriptbasis
title: Bash-scriptbasis: shebang, variabelen, if, for en set -euo pipefail
category: automatisering
subcategory: Bash
description: De bouwstenen van een Bash-script op Linux, met veilige standaardinstellingen en een kort schijfcontrolescript.
kind: concept
platform: Linux (Debian, Ubuntu, RHEL en vergelijkbaar)
version: Bash 4 of nieuwer; GNU coreutils; geen specifieke distributieversie vereist
difficulty: beginner
tech: [Bash, Linux, Scripting]
tags: [bash, shell, script, shebang, chmod, variabele, if, for, set -e, set -u, pipefail, parameters, $1, functie, bash -n, shellcheck, bad interpreter, schijf controleren, df, scripting linux]
wp: [P2-K1-W2, B1-K1-W3, B1-K2-W2]
related: [bash-backup-cron, exitcodes-foutafhandeling, python-systeembeheer, powershell-basis]
rights: Geen verhoogde rechten nodig voor het script zelf; de acties in het script bepalen de rechten
status: official
errorcodes: [126, 127, bad interpreter, unbound variable]
source: Bash Reference Manual | https://www.gnu.org/software/bash/manual/bash.html | official | GNU Bash handleiding
source: bash(1) handleidingspagina | https://man7.org/linux/man-pages/man1/bash.1.html | official | man-pages
---
## Doel

Een Bash-script is een tekstbestand met shellcommando's. Dit artikel toont de basis: de eerste regel (shebang), variabelen, voorwaarden, lussen en instellingen die fouten zichtbaar maken.

## Wanneer gebruik je dit?

- Je herhaalt dezelfde commando's op een Linux-server en wilt dat automatiseren.
- Je schrijft een script voor `cron` of een systemd-timer.

## Commando's

**Bouwstenen** in een script (zie het voorbeeld hieronder voor het geheel):

- Eerste regel `#!/usr/bin/env bash` (shebang): vertelt het systeem welk programma het script uitvoert.
- Variabelen: `naam="Anna"` (geen spaties rond `=`), gebruiken als `"$naam"` (altijd tussen aanhalingstekens).
- Parameters: `$1`, `$2`, `$#` (aantal), `"$@"` (alle). Standaardwaarde: `"${1:-80}"`.
- Commandosubstitutie: `$(commando)`.
- Voorwaarde: `if [[ -f "$bestand" ]]; then ... fi`.
- Lus: `for f in /var/log/*.log; do ... done`.
- Functie: `naam() { ...; }`.

**Veilige standaard** bovenaan een script:

```bash safe
set -euo pipefail
```

- `-e`: stop bij een commando dat mislukt.
- `-u`: een niet-bestaande variabele is een fout.
- `-o pipefail`: een pipeline faalt als een onderdeel faalt, niet alleen het laatste.

`set -e` heeft uitzonderingen (bijvoorbeeld commando's in een `if`-voorwaarde of na `||`); het is een vangnet en geen vervanging voor eigen controles.

**Script uitvoerbaar maken, syntaxis controleren en uitvoeren:**

```bash change
chmod +x schijfcheck.sh
bash -n schijfcheck.sh
./schijfcheck.sh 80
```

`bash -n` controleert alleen de syntaxis zonder uit te voeren. Met `bash -x schijfcheck.sh` zie je elk commando dat wordt uitgevoerd.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `$1` | Eerste argument van het script |
| `"${1:-80}"` | Eerste argument, of 80 als het ontbreekt |
| `[[ -f bestand ]]` | Waar als het een gewoon bestand is |
| `[[ -d map ]]` | Waar als het een map is |
| `-eq -ne -lt -gt` | Getalvergelijking binnen `[[ ]]` |
| `$?` | Exitcode van het laatste commando |

## Voorbeeld

Sla op als `schijfcheck.sh`. Het script meldt koppelpunten waarvan het gebruik boven de drempel ligt:

```bash safe
#!/usr/bin/env bash
set -euo pipefail

drempel="${1:-80}"

for mnt in / /var; do
    gebruik=$(df --output=pcent "$mnt" | tail -n 1 | tr -dc '0-9')
    if [[ "$gebruik" -ge "$drempel" ]]; then
        echo "WAARSCHUWING: $mnt is voor ${gebruik}% vol"
    else
        echo "OK: $mnt is voor ${gebruik}% vol"
    fi
done
```

Het script leest alleen en wijzigt niets. `df --output=pcent` is een GNU-optie en werkt op gangbare Linux-distributies, niet op alle Unix-systemen.

## Verwachte uitvoer

```text output
OK: / is voor 42% vol
WAARSCHUWING: /var is voor 83% vol
```

De percentages zijn voorbeeldwaarden.

## Veelvoorkomende fouten

- **`bad interpreter: No such file or directory` met `^M`**: het script heeft Windows-regeleinden (CRLF). Zet om naar LF (bijvoorbeeld met `dos2unix` als dat is geinstalleerd, of in je editor).
- **`Permission denied` (exitcode 126)**: het bestand is niet uitvoerbaar. Gebruik `chmod +x`.
- **`command not found` (exitcode 127)**: typfout of het programma staat niet in `PATH`.
- **`unbound variable`**: `set -u` meldt een variabele die niet bestaat. Geef een standaardwaarde (`${var:-}`) of controleer de naam.
- **Spaties in variabelen of bestandsnamen breken het script**: zet variabelen altijd tussen dubbele aanhalingstekens.
- **`[: missing ]` of `[[: command not found`**: spaties ontbreken rond haakjes of je draait het script met `sh` in plaats van `bash`.

## Controle achteraf

Draai het script eerst met onschuldige commando's, controleer de exitcode met `echo $?` en gebruik zo mogelijk `shellcheck script.sh` (aparte tool, als die is geinstalleerd) voor het opsporen van typische fouten.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik bij `rm -rf` of andere destructieve commando's nooit een variabele die leeg kan zijn: `rm -rf "$map"/` met een lege `$map` raakt `/`. `set -u` helpt, maar controleer de waarde ook expliciet.

> [!INFO] Gebruik `#!/usr/bin/env bash` of `#!/bin/bash`; kies `sh` alleen als het script echt POSIX-compatibel moet zijn.
---
id: bash-backup-cron
title: Bash-back-upscript met tar en cron
category: automatisering
subcategory: Bash
description: Een Bash-script dat mappen archiveert met tar, oude back-ups opruimt en elke nacht draait via cron.
kind: script
platform: Linux (Debian, Ubuntu en vergelijkbaar)
version: GNU tar, GNU findutils en cron (Debian/Ubuntu); service heet `cron` op Debian/Ubuntu; pas pad en servicenaam aan op andere distributies
difficulty: gemiddeld
tech: [Bash, Linux, cron, tar]
tags: [backup script, tar, cron, crontab, bash, back-up, archief, retentie, find mtime, flock, nachtelijke back-up, linux back-up, geplande taak linux, crontab -e, restore test]
wp: [P2-K1-W2, B1-K2-W2, B1-K1-W3]
related: [bash-scriptbasis, exitcodes-foutafhandeling, geplande-taak-powershell, python-systeembeheer, linux-cron-crontab, backup-herstelprocedure]
rights: Root of een gebruiker die de bronmappen kan lezen en de doelmap kan schrijven
status: practice
errorcodes: [1, 2]
source: tar(1) handleidingspagina | https://man7.org/linux/man-pages/man1/tar.1.html | official | man-pages
source: crontab(5) handleidingspagina | https://man7.org/linux/man-pages/man5/crontab.5.html | official | man-pages
source: find(1) handleidingspagina | https://man7.org/linux/man-pages/man1/find.1.html | official | man-pages
---
## Doel

Het script maakt een gecomprimeerd archief van een aantal mappen, controleert dat het archief leesbaar is en verwijdert archieven die ouder zijn dan een instelbaar aantal dagen. Met `cron` draait het elke nacht.

## Wanneer gebruik je dit?

- Je wilt configuratie (`/etc`) en gegevens van een kleine Linux-server dagelijks bewaren.
- Je hebt geen volwaardig back-uppakket, maar wel een eenvoudige, controleerbare oplossing nodig.

## Commando's

Sla op als `/usr/local/sbin/backup.sh`:

```bash change admin
#!/usr/bin/env bash
set -euo pipefail

DOEL="/srv/backup"
BRONNEN=(etc home/beheerder/documenten)   # paden relatief aan /
BEWAAR_DAGEN=14

datum=$(date +%F)
archief="$DOEL/backup-$datum.tar.gz"

mkdir -p "$DOEL"
echo "$(date '+%F %T') start back-up naar $archief"

tar -czf "$archief" -C / "${BRONNEN[@]}"
tar -tzf "$archief" > /dev/null
echo "$(date '+%F %T') archief gecontroleerd: $(du -h "$archief" | cut -f1)"

find "$DOEL" -name 'backup-*.tar.gz' -type f -mtime +"$BEWAAR_DAGEN" -delete
echo "$(date '+%F %T') klaar"
```

Uitvoerbaar maken en handmatig testen (als root, omdat `/etc` leesrechten vraagt):

```bash change admin
chmod 750 /usr/local/sbin/backup.sh
/usr/local/sbin/backup.sh
ls -lh /srv/backup
```

**Opruimen eerst controleren.** Vervang tijdelijk `-delete` door `-print` om te zien welke bestanden zouden verdwijnen:

```bash safe
find /srv/backup -name 'backup-*.tar.gz' -type f -mtime +14 -print
```

**Plannen met cron.** Open de crontab van root en voeg een regel toe:

```bash change admin
crontab -e
```

```text
30 2 * * * flock -n /var/lock/backup.lock /usr/local/sbin/backup.sh >> /var/log/backup.log 2>&1
```

De vijf velden zijn minuut, uur, dag van de maand, maand en dag van de week. Deze regel draait elke nacht om 02:30. `flock -n` voorkomt dat twee runs tegelijk draaien.

Controleren:

```bash safe
crontab -l
systemctl status cron
journalctl -u cron --since today
tail -n 20 /var/log/backup.log
```

## Parameters

| Instelling | Betekenis |
|---|---|
| `DOEL` | Map waar de archieven komen |
| `BRONNEN` | Te archiveren paden, relatief aan `/` (daarom `-C /`) |
| `BEWAAR_DAGEN` | Hoeveel dagen archieven bewaard blijven |
| `tar -czf` | Maakt (`c`) een gecomprimeerd (`z`) archief in bestand (`f`) |
| `tar -tzf` | Toont de inhoud; slaagt alleen als het archief leesbaar is |
| `find -mtime +N -delete` | Verwijdert bestanden ouder dan N dagen |

## Voorbeeld

Na een nacht staan er archieven als `backup-2026-12-01.tar.gz`. Controleer de inhoud van een archief met een restore-test in een tijdelijke map:

```bash safe
mkdir -p /tmp/herstel
tar -xzf /srv/backup/backup-2026-12-01.tar.gz -C /tmp/herstel etc/hostname
ls -l /tmp/herstel/etc/hostname
```

## Verwachte uitvoer

```text output
2026-12-01 02:30:01 start back-up naar /srv/backup/backup-2026-12-01.tar.gz
2026-12-01 02:30:09 archief gecontroleerd: 85M
2026-12-01 02:30:09 klaar
```

De grootte is een voorbeeldwaarde.

## Veelvoorkomende fouten

- **Cron voert het script niet uit**: cron heeft een kleine `PATH` en een andere omgeving. Gebruik volledige paden en test met een volledige commandoregel.
- **Een `%`-teken in de crontabregel**: in een crontab heeft `%` een speciale betekenis. Zet het in het script, of escape met `\%`.
- **`tar` eindigt met exitcode 1 (`file changed as we read it`)**: een bestand veranderde tijdens het archiveren. Met `set -e` stopt het script dan. Beslis of dat acceptabel is; exitcode 2 betekent een ernstige fout.
- **Melding `Removing leading '/' from member names`**: dit komt voor bij absolute paden. Het script voorkomt dat met `-C /` en relatieve paden.
- **`Permission denied` bij het lezen van bestanden**: het script draait niet als root of de gebruiker mist leesrechten.
- **Geen ruimte meer**: de doelschijf is vol. Controleer `df -h /srv/backup`.

## Controle achteraf

Doe regelmatig een echte restore-test: pak een archief uit in een tijdelijke map en vergelijk bestanden. Controleer dat er nieuwe archieven bijkomen en dat oude verdwijnen.

## Waarschuwingen

> [!WAARSCHUWING] Een back-up op dezelfde schijf of server beschermt niet tegen schijfuitval, diefstal of ransomware. Kopieer de archieven ook naar een andere locatie (bijvoorbeeld een andere server of een offsite-opslag) en beveilig ze: ze bevatten gevoelige gegevens zoals `/etc`.

> [!WAARSCHUWING] `find ... -delete` verwijdert zonder bevestiging. Controleer het patroon met `-print` en pas `DOEL` zorgvuldig aan.

> [!INFO] Een systemd-timer is een alternatief voor cron. De werkwijze verschilt per distributie; raadpleeg de documentatie van jouw systeem.
---
id: python-systeembeheer
title: Python voor systeembeheer: pathlib, subprocess, json en csv
category: automatisering
subcategory: Python
description: Een Python-script dat schijfruimte, oude logbestanden en een service controleert en het resultaat als CSV en JSON bewaart.
kind: script
platform: Linux en Windows; Python 3.9 of nieuwer
version: Python 3.9+ (standaardbibliotheek); het voorbeeld gebruikt systemctl en werkt voor de servicecontrole alleen op Linux met systemd
difficulty: gemiddeld
tech: [Python, Linux, Scripting]
tags: [python, pathlib, subprocess, subprocess.run, json, csv, argparse, shutil, disk_usage, systemctl, logbestanden opruimen, rapport, systeembeheer script, dry run, automatisering python]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-scriptbasis, bash-backup-cron, powershell-rest-json, exitcodes-foutafhandeling]
rights: Leesrechten op de logmap; schrijfrechten alleen nodig als je --verwijder gebruikt
status: official
errorcodes: [FileNotFoundError, PermissionError, TimeoutExpired]
source: pathlib - Object-oriented filesystem paths | https://docs.python.org/3/library/pathlib.html | official | Python 3 documentatie
source: subprocess - Subprocess management | https://docs.python.org/3/library/subprocess.html | official | Python 3 documentatie
source: json - JSON encoder and decoder | https://docs.python.org/3/library/json.html | official | Python 3 documentatie
source: csv - CSV File Reading and Writing | https://docs.python.org/3/library/csv.html | official | Python 3 documentatie
---
## Doel

Python is geschikt voor beheerscripts die leesbaarder en draagbaarder zijn dan lange shellscripts. Het voorbeeld controleert schijfruimte, zoekt oude `.log`-bestanden, vraagt de status van een service op en schrijft een rapport.

## Wanneer gebruik je dit?

- Je script heeft datastructuren, JSON of CSV nodig.
- Je wilt een script dat op Linux en Windows werkt (zonder de servicecontrole).
- Je wilt een `--verwijder`-schakelaar met een veilige standaard (alleen rapporteren).

## Commando's

Sla op als `systeemrapport.py`. Standaard wijzigt het script niets; alleen met `--verwijder` worden oude logbestanden verwijderd.

```python change
#!/usr/bin/env python3
"""Rapporteert schijfgebruik, oude logbestanden en een servicestatus."""
import argparse
import csv
import json
import shutil
import subprocess
import time
from pathlib import Path


def schijfgebruik(pad: Path) -> dict:
    totaal, gebruikt, vrij = shutil.disk_usage(pad)
    return {
        "pad": str(pad),
        "totaal_gb": round(totaal / 1024**3, 1),
        "vrij_gb": round(vrij / 1024**3, 1),
        "gebruikt_pct": round(gebruikt / totaal * 100, 1),
    }


def oude_bestanden(map_: Path, dagen: int) -> list[Path]:
    grens = time.time() - dagen * 86400
    return [p for p in map_.glob("*.log") if p.is_file() and p.stat().st_mtime < grens]


def service_status(naam: str) -> str:
    try:
        r = subprocess.run(
            ["systemctl", "is-active", naam],
            capture_output=True, text=True, timeout=10, check=False,
        )
    except FileNotFoundError:
        return "systemctl niet gevonden"
    return r.stdout.strip() or "onbekend"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--logmap", type=Path, default=Path("/var/log/mijnapp"))
    ap.add_argument("--dagen", type=int, default=30)
    ap.add_argument("--service", default="ssh")
    ap.add_argument("--rapportmap", type=Path, default=Path("rapport"))
    ap.add_argument("--verwijder", action="store_true", help="verwijder oude logbestanden")
    args = ap.parse_args()

    if not args.logmap.is_dir():
        print(f"Logmap bestaat niet: {args.logmap}")
        return 2

    oud = oude_bestanden(args.logmap, args.dagen)
    rapport = {
        "schijf": schijfgebruik(args.logmap),
        "service": {"naam": args.service, "status": service_status(args.service)},
        "oude_logbestanden": [str(p) for p in oud],
    }

    args.rapportmap.mkdir(exist_ok=True)
    with open(args.rapportmap / "rapport.json", "w", encoding="utf-8") as f:
        json.dump(rapport, f, indent=2, ensure_ascii=False)
    with open(args.rapportmap / "oude_logs.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["pad", "grootte_bytes"])
        for p in oud:
            w.writerow([p, p.stat().st_size])

    if args.verwijder:
        for p in oud:
            p.unlink()
        print(f"{len(oud)} bestand(en) verwijderd")
    else:
        print(f"{len(oud)} bestand(en) zouden worden verwijderd (gebruik --verwijder)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

Uitvoeren (eerst zonder `--verwijder`). Op Windows gebruik je `py` in plaats van `python3`:

```bash safe
python3 systeemrapport.py --logmap /var/log/mijnapp --dagen 30 --service ssh
```

Pas daarna, na controle van de rapporten, uitvoeren met verwijderen:

```bash danger
python3 systeemrapport.py --logmap /var/log/mijnapp --dagen 30 --verwijder
```

## Parameters

| Optie | Betekenis |
|---|---|
| `--logmap` | Map met `.log`-bestanden |
| `--dagen` | Bestanden ouder dan dit aantal dagen worden als oud gezien |
| `--service` | Naam van de systemd-service die wordt gecontroleerd |
| `--rapportmap` | Map waar `rapport.json` en `oude_logs.csv` komen |
| `--verwijder` | Verwijdert de oude logbestanden daadwerkelijk |

De exitcode is 0 bij succes en 2 als de logmap niet bestaat.

## Voorbeeld

Een rapport van een server met een SSH-service en een logmap met enkele oude bestanden.

## Verwachte uitvoer

```text output
3 bestand(en) zouden worden verwijderd (gebruik --verwijder)
```

In `rapportmap` staan `rapport.json` met onder meer de servicestatus (`active`, `inactive` of `failed`) en `oude_logs.csv` met de lijst bestanden. Het aantal bestanden is een voorbeeldwaarde.

## Veelvoorkomende fouten

- **`systemctl niet gevonden`**: het systeem gebruikt geen systemd, of je draait op Windows. Laat de servicecontrole dan weg.
- **`PermissionError`**: je mag de map niet lezen of de bestanden niet verwijderen. Draai met het juiste account.
- **`subprocess.TimeoutExpired`**: het commando duurde langer dan de ingestelde timeout.
- **Een commando als string met `shell=True`**: gebruik altijd een lijst met argumenten en geen `shell=True`, zeker niet met invoer van buiten.
- **Lege regels in CSV op Windows**: open CSV-bestanden voor schrijven met `newline=""`.
- **Accenten verdwijnen in JSON**: gebruik `ensure_ascii=False` en schrijf met `encoding="utf-8"`.

## Controle achteraf

Open `rapport.json` en controleer de gegevens. Controleer na een run met `--verwijder` dat de bestanden echt weg zijn (`ls /var/log/mijnapp`) en dat de applicatie nog werkt.

## Waarschuwingen

> [!WAARSCHUWING] `--verwijder` verwijdert bestanden definitief. Draai eerst zonder die optie, controleer de lijst en maak een back-up als de logbestanden bewaard moeten blijven.

> [!INFO] `subprocess.run` met een lijst van argumenten vermijdt shell-injectie. Controleer ook de exitcode (`returncode`) of gebruik `check=True` als een mislukt commando het script moet stoppen.
---
id: exitcodes-foutafhandeling
title: Exitcodes en foutafhandeling in Bash, PowerShell, CMD en Python
category: automatisering
subcategory: Foutafhandeling
description: Hoe je de uitkomst van een commando controleert en fouten afhandelt met $? in Bash, $LASTEXITCODE en try/catch in PowerShell, ERRORLEVEL in CMD en sys.exit in Python.
kind: reference
platform: Linux, Windows; Bash, PowerShell 5.1 en 7, CMD, Python 3
version: Bash 4+, Windows PowerShell 5.1 en PowerShell 7.x, Python 3; PowerShell 7.4 en nieuwer heeft extra opties voor native commando's
difficulty: gemiddeld
tech: [Bash, PowerShell, CMD, Python, Foutafhandeling]
tags: [exitcode, exit code, returncode, $?, $lastexitcode, errorlevel, try catch, erroractionpreference, trap, set -e, foutafhandeling, error handling, robocopy exit code, terminating error, finally, sys.exit]
wp: [P2-K1-W2, B1-K1-W1, B1-K2-W2]
related: [powershell-basis, powershell-service-controle, geplande-taak-powershell, bash-scriptbasis, bash-backup-cron, python-systeembeheer, windows-foutcodes-hresult-win32]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: [0, 1, 2, 126, 127, 130, 8]
source: about_Automatic_Variables | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_automatic_variables | official | PowerShell documentatie
source: about_Try_Catch_Finally | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_try_catch_finally | official | PowerShell documentatie
source: Bash Reference Manual - Exit Status | https://www.gnu.org/software/bash/manual/bash.html | official | GNU Bash handleiding
source: robocopy | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/robocopy | official | Windows-opdrachten
---
## Doel

Elk programma geeft bij afsluiten een getal terug: de exitcode. De afspraak is dat 0 slagen betekent en elke andere waarde een fout of bijzondere uitkomst. Scripts, geplande taken en monitoring beslissen op basis van dit getal. Daarom moet je het controleren en zelf een betekenisvolle code teruggeven.

## Wanneer gebruik je dit?

- Je script moet stoppen of een melding geven als een stap mislukt.
- Je wilt dat een geplande taak of monitoring een mislukte run herkent.
- Je roept een extern programma aan vanuit een script en moet de uitkomst beoordelen.

## Commando's

**Bash:**

```bash safe
ls /bestaat/niet
echo $?
```

`$?` bevat de exitcode van het laatste commando. Gebruik het direct, voordat je een ander commando uitvoert. Vaste patronen:

```bash change
if ! cp bron.txt doel.txt; then
    echo "Kopieren mislukt" >&2
    exit 1
fi

mkdir -p /srv/data || { echo "Map maken mislukt" >&2; exit 1; }
trap 'echo "Fout op regel $LINENO" >&2' ERR
```

Bekende codes: 0 is gelukt, 1 is een algemene fout, 2 is verkeerd gebruik van een shell-opdracht, 126 is niet uitvoerbaar, 127 is commando niet gevonden, 130 is afgebroken met Ctrl+C. Combineer met `set -euo pipefail` (zie het artikel over Bash-scriptbasis).

**PowerShell** kent twee mechanismen. `$?` is waar of onwaar voor het laatste commando. `$LASTEXITCODE` bevat de exitcode van het laatste externe programma (zoals `robocopy` of `ping`). Cmdlet-fouten worden met `try/catch` afgehandeld, maar alleen als het een afsluitende fout (terminating error) is. Dwing dat af met `-ErrorAction Stop`:

```powershell safe
try {
    Get-Item -Path 'C:\bestaat\niet' -ErrorAction Stop
}
catch {
    Write-Warning "Mislukt: $($_.Exception.Message)"
}
finally {
    Write-Host 'Opruimen'
}
```

Een extern programma zorgt niet automatisch voor een uitzondering. Controleer `$LASTEXITCODE`:

```powershell safe
robocopy C:\Bron D:\Doel /E
if ($LASTEXITCODE -ge 8) {
    Write-Error "Robocopy mislukt met code $LASTEXITCODE"
    exit 1
}
```

Robocopy gebruikt codes 0 tot en met 7 voor succes en meldingen (bijvoorbeeld 1 = bestanden gekopieerd); 8 en hoger betekent een fout. Een algemene instelling voor een script:

```powershell safe
$ErrorActionPreference = 'Stop'
```

In PowerShell 7.4 en nieuwer kan `$PSNativeCommandUseErrorActionPreference = $true` ook externe programma's met een niet-nul exitcode als fout behandelen.

Een eigen exitcode teruggeven aan de aanroeper:

```powershell safe
exit 2
```

**CMD** gebruikt `ERRORLEVEL`:

```cmd safe
ping -n 1 doelserver >nul
if errorlevel 1 echo Doelserver niet bereikbaar
echo %ERRORLEVEL%
```

**Python:**

```python safe
import subprocess
import sys

r = subprocess.run(["ls", "/bestaat/niet"], capture_output=True, text=True)
if r.returncode != 0:
    print(f"Fout: {r.stderr.strip()}", file=sys.stderr)
    sys.exit(1)
```

## Parameters

| Omgeving | Variabele of mechanisme |
|---|---|
| Bash | `$?`, `set -e`, `trap ... ERR`, `exit n` |
| PowerShell | `$?`, `$LASTEXITCODE`, `try/catch/finally`, `-ErrorAction`, `$ErrorActionPreference`, `exit n` |
| CMD | `%ERRORLEVEL%`, `if errorlevel n`, `exit /b n` |
| Python | `returncode`, `check=True`, `sys.exit(n)` |

## Voorbeeld

Een back-upscript geeft 0 bij succes en 1 bij een fout terug. De geplande taak toont die waarde in `LastTaskResult`, zodat monitoring de mislukte run kan herkennen.

## Verwachte uitvoer

```text output
2
```

Dit is de uitvoer van `echo $?` na `ls /bestaat/niet` op GNU/Linux: de waarde 2. De exitcode van een mislukt commando verschilt per programma; raadpleeg de documentatie van het programma.

## Veelvoorkomende fouten

- **`try/catch` vangt de fout niet**: het is een niet-afsluitende fout. Voeg `-ErrorAction Stop` toe of zet `$ErrorActionPreference = 'Stop'`.
- **`$?` is al overschreven**: lees `$?` of `$LASTEXITCODE` direct na het commando.
- **`exit` in een functie sluit het hele script of de hele sessie af**: gebruik `return` in een functie en `exit` alleen op het hoogste niveau.
- **Robocopy-code 1 wordt als fout behandeld**: tot en met 7 is het geen fout.
- **`set -e` stopt niet waar je het verwacht**: in `if`-voorwaarden en na `||` is het uitgeschakeld.
- **Het script eindigt altijd met 0**: het laatste commando slaagde, terwijl een eerder commando faalde. Geef zelf `exit 1` bij een fout.

## Controle achteraf

Draai het script met een opzettelijke fout en controleer of het stopt, de fout logt en een exitcode ongelijk aan 0 teruggeeft (`echo $?` in Bash, `$LASTEXITCODE` in PowerShell na het aanroepen van een script via `powershell.exe -File`).

## Waarschuwingen

> [!WAARSCHUWING] Een script dat fouten negeert (`-ErrorAction SilentlyContinue`, `2>/dev/null`, `|| true`) kan jarenlang falen zonder dat iemand het merkt. Gebruik dat alleen bij fouten die je bewust accepteert.

> [!INFO] Houd je exitcodes consistent: 0 voor succes, 1 voor een algemene fout, en eigen codes (bijvoorbeeld 2, 3) voor specifieke situaties die je documenteert.
