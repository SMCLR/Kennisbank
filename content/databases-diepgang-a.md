---
id: sql-case-expressies
title: SQL CASE-expressies: voorwaardelijke waarden in SELECT, ORDER BY en aggregaties
category: applicaties-databases
subcategory: SQL
description: Met CASE zet je if-then-else-logica in een query: labels toekennen, aangepast sorteren en voorwaardelijk tellen of optellen, in MySQL/MariaDB en SQL Server (T-SQL).
kind: reference
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: beginner
tech: [SQL, MySQL, T-SQL]
tags: [case, case when, searched case, simple case, if then else, voorwaardelijke logica, conditional aggregation, voorwaardelijk tellen, pivot, iif, if, order by case, label, conditional logic]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-select-basis, sql-null-gedrag-per-dbms, sql-join-group-by-having]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

`CASE` is de standaard SQL-manier voor if-then-else binnen een query. Het is een expressie: het levert per rij een waarde op, en je gebruikt het in `SELECT`, `WHERE`, `ORDER BY`, `GROUP BY` en binnen aggregaties. De syntaxis is in MySQL/MariaDB, SQL Server en PostgreSQL gelijk.

## Wanneer gebruik je dit?

- Je wilt een code omzetten naar een leesbaar label (bijvoorbeeld status 1 wordt `Open`).
- Je wilt rijen in een eigen volgorde sorteren, niet alfabetisch.
- Je wilt in een enkele query meerdere deelaantallen tellen (voorwaardelijke aggregatie, een eenvoudige kruistabel).
- Je wilt delen door een kolom die nul kan zijn zonder foutmelding.

## Twee vormen

| Vorm | Opbouw | Gebruik |
|---|---|---|
| Searched CASE | `CASE WHEN voorwaarde THEN x ... ELSE y END` | Willekeurige voorwaarden, ook ongelijkheden |
| Simple CASE | `CASE kolom WHEN waarde THEN x ... END` | Alleen gelijkheid met een vaste waarde |

De eerste `WHEN` die waar is wint; de rest wordt niet meer beoordeeld. Zonder `ELSE` en zonder match is het resultaat `NULL`.

## Commando's

Labels toekennen met een searched CASE (werkt in MySQL/MariaDB en T-SQL):

```sql safe
SELECT order_id,
       totaal,
       CASE
         WHEN totaal >= 1000 THEN 'groot'
         WHEN totaal >= 250  THEN 'middel'
         ELSE 'klein'
       END AS orderklasse
FROM orders;
```

Aangepaste sortering: eerst urgente tickets, dan de rest.

```sql safe
SELECT ticket_id, prioriteit
FROM tickets
ORDER BY CASE prioriteit
           WHEN 'hoog'   THEN 1
           WHEN 'midden' THEN 2
           ELSE 3
         END,
         ticket_id;
```

Voorwaardelijk tellen in een enkele query (portable):

```sql safe
SELECT klant_id,
       COUNT(*) AS aantal_orders,
       SUM(CASE WHEN status = 'betaald' THEN 1 ELSE 0 END) AS betaald,
       SUM(CASE WHEN status = 'open'    THEN 1 ELSE 0 END) AS open_orders
FROM orders
GROUP BY klant_id;
```

Delen door nul voorkomen:

```sql safe
SELECT product_id,
       CASE WHEN aantal_verkocht = 0 THEN NULL
            ELSE omzet / aantal_verkocht END AS omzet_per_stuk
FROM verkoopcijfers;
```

CASE in een UPDATE (wijzigt gegevens; test eerst met een SELECT):

```sql change
UPDATE producten
SET prijs = CASE
              WHEN categorie = 'accessoires' THEN prijs * 1.05
              WHEN categorie = 'laptops'     THEN prijs * 1.02
              ELSE prijs
            END;
```

Korte alternatieven per DBMS, handig maar niet overdraagbaar:

```mysql safe
SELECT IF(totaal >= 1000, 'groot', 'klein') AS klasse FROM orders;
```

```tsql safe
SELECT IIF(totaal >= 1000, 'groot', 'klein') AS klasse FROM orders;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `WHEN voorwaarde` | Booleaanse test; bij een onbekende uitkomst (`NULL`) geldt de test als niet waar |
| `THEN resultaat` | Waarde als de test waar is; alle `THEN`-waarden moeten een compatibel datatype hebben |
| `ELSE resultaat` | Optioneel; zonder `ELSE` volgt `NULL` |
| `END` | Sluit de expressie af (verplicht) |
| `IF()` | Alleen MySQL/MariaDB (functie; niet hetzelfde als de `IF`-opdracht in procedures) |
| `IIF()` | Alleen SQL Server (vanaf 2012) |

## Voorbeeld

Een tabel `orders` met drie rijen: totalen 1200, 300 en 40.

```sql safe
SELECT order_id, totaal,
       CASE WHEN totaal >= 1000 THEN 'groot'
            WHEN totaal >= 250  THEN 'middel'
            ELSE 'klein' END AS orderklasse
FROM orders ORDER BY order_id;
```

## Verwachte uitvoer

Voorbeelduitvoer bij de gegevens hierboven:

```text output
order_id | totaal | orderklasse
1        | 1200   | groot
2        | 300    | middel
3        | 40     | klein
```

## Veelvoorkomende fouten

- **Volgorde van de WHEN-takken.** Zet je `totaal >= 250` boven `totaal >= 1000`, dan krijgt elke grote order het label `middel`. Zet de strengste voorwaarde eerst.
- **NULL in een simple CASE.** `CASE kolom WHEN NULL THEN ...` matcht nooit, want `kolom = NULL` is nooit waar. Gebruik `WHEN kolom IS NULL` (searched vorm).
- **Datatype-conflict.** In T-SQL levert `THEN 'tekst'` naast `ELSE 0` een conversiefout op, omdat het hoogste datatype wint. Maak alle takken van hetzelfde type.
- **Vergeten END.** Geeft een syntaxfout bij het volgende sleutelwoord.
- **Per ongeluk NULL.** Een niet-afgedekt geval zonder `ELSE` geeft `NULL`, wat later bij tellen of optellen onzichtbaar wegvalt.

## Controle achteraf

- Draai de query zonder `GROUP BY` en bekijk een steekproef van rijen.
- Controleer dat de som van de deeltellingen gelijk is aan `COUNT(*)`.
- Zoek rijen die in `ELSE` of `NULL` vallen met `WHERE` op de omgekeerde voorwaarde.

## Waarschuwingen

> [!LET OP] Een `CASE` in een `UPDATE` zonder `ELSE kolom` zet alle niet-gematchte rijen op `NULL`. Neem altijd `ELSE <kolomnaam>` op als je de rest ongewijzigd wilt laten.

> [!TIP] Een `CASE` in de `WHERE` of `ORDER BY` kan indexgebruik verhinderen. Bij grote tabellen: controleer het plan (zie het EXPLAIN-artikel).

---
id: sql-set-operaties-union-intersect-except
title: SQL-setoperaties: UNION, UNION ALL, INTERSECT en EXCEPT
category: applicaties-databases
subcategory: SQL
description: Resultaten van meerdere SELECT's combineren of vergelijken met UNION, INTERSECT en EXCEPT, inclusief de versieverschillen tussen MySQL/MariaDB en SQL Server.
kind: reference
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL]
tags: [union, union all, intersect, except, minus, set operators, setoperaties, verschil, doorsnede, combineren, duplicaten, dubbele rijen, vergelijk tabellen]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-select-basis, sql-join-group-by-having, sql-subqueries-cte-window-functions]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een setoperatie combineert de uitkomsten van twee of meer `SELECT`-opdrachten tot een resultaat. Anders dan een `JOIN` (die kolommen naast elkaar zet) plak of vergelijk je hier rijen onder elkaar.

| Operator | Resultaat |
|---|---|
| `UNION` | Alle rijen uit beide queries, dubbelen verwijderd |
| `UNION ALL` | Alle rijen uit beide queries, dubbelen blijven staan |
| `INTERSECT` | Alleen rijen die in beide resultaten voorkomen |
| `EXCEPT` | Rijen uit het eerste resultaat die niet in het tweede staan |

## Wanneer gebruik je dit?

- Twee tabellen met dezelfde structuur samenvoegen (huidige en gearchiveerde orders).
- Vinden welke klanten in lijst A staan maar niet in lijst B (bijvoorbeeld voor opschonen of reconciliatie).
- Twee tabellen vergelijken na een migratie.

## Regels voor alle operatoren

- Elke `SELECT` heeft hetzelfde aantal kolommen.
- Kolommen op dezelfde positie hebben compatibele datatypes.
- Kolomnamen komen uit de eerste `SELECT`.
- `ORDER BY` staat een keer, helemaal aan het eind, en gebruikt de kolomnamen of -posities van de eerste `SELECT`.
- `UNION` en `INTERSECT`/`EXCEPT` vergelijken rijen als geheel, waarbij twee `NULL`-waarden als gelijk gelden.

## Commando's

Gearchiveerde en actuele orders samenvoegen. `UNION ALL` is sneller omdat er niet op dubbelen gecontroleerd hoeft te worden.

```sql safe
SELECT order_id, klant_id, totaal FROM orders
UNION ALL
SELECT order_id, klant_id, totaal FROM orders_archief
ORDER BY order_id;
```

Unieke e-mailadressen uit twee bronnen:

```sql safe
SELECT email FROM klanten
UNION
SELECT email FROM nieuwsbriefabonnees;
```

Doorsnede en verschil (T-SQL en PostgreSQL altijd beschikbaar; MySQL vanaf 8.0.31; MariaDB vanaf 10.3):

```sql safe
SELECT klant_id FROM orders_2025
INTERSECT
SELECT klant_id FROM orders_2026;

SELECT klant_id FROM orders_2025
EXCEPT
SELECT klant_id FROM orders_2026;
```

Alternatief voor oudere MySQL-versies zonder `EXCEPT` (geen `MINUS`-sleutelwoord in MySQL of SQL Server):

```mysql safe
SELECT DISTINCT a.klant_id
FROM orders_2025 a
LEFT JOIN orders_2026 b ON b.klant_id = a.klant_id
WHERE b.klant_id IS NULL;
```

Bron per rij zichtbaar maken:

```sql safe
SELECT 'actueel' AS bron, order_id FROM orders
UNION ALL
SELECT 'archief', order_id FROM orders_archief;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `ALL` | Bij `UNION ALL` geen ontdubbeling; in recente MySQL-versies ook bij `INTERSECT ALL` en `EXCEPT ALL` mogelijk |
| `DISTINCT` | Standaardgedrag van `UNION`, `INTERSECT` en `EXCEPT` |
| Haakjes | Gebruik haakjes om de volgorde van meerdere operatoren expliciet te maken |

## Voorbeeld

`orders_2025` bevat klant 1, 2, 3. `orders_2026` bevat klant 2, 3, 4.

## Verwachte uitvoer

Voorbeeld van wat de drie operatoren op klant_id opleveren:

```text output
UNION      -> 1, 2, 3, 4
INTERSECT  -> 2, 3
EXCEPT     -> 1
```

## Veelvoorkomende fouten

- **Verschillend aantal kolommen.** MySQL meldt "The used SELECT statements have a different number of columns" (foutnr 1222); SQL Server meldt dat alle queries in een UNION, INTERSECT of EXCEPT hetzelfde aantal expressies moeten hebben.
- **Verkeerde kolomvolgorde.** Kolommen worden op positie gekoppeld, niet op naam. Een omgewisselde volgorde geeft stilletjes foute data of een conversiefout.
- **UNION waar UNION ALL volstaat.** De ontdubbelstap kost sortering of hashing; gebruik `UNION ALL` als dubbelen niet kunnen voorkomen.
- **ORDER BY per deelquery.** Een `ORDER BY` in een deelquery is in T-SQL niet toegestaan zonder `TOP`/`OFFSET`; zet de sortering aan het einde.

## Controle achteraf

- Tel de rijen: bij `UNION ALL` is het aantal gelijk aan de som van de delen.
- Controleer een steekproef van keys in beide richtingen.
- Controleer bij `EXCEPT` de omgekeerde richting; het verschil is niet symmetrisch.

## Waarschuwingen

> [!LET OP] `UNION` verwijdert dubbelen over de gehele rij, ook binnen een van de twee delen. Wil je alleen tussen de delen ontdubbelen, gebruik dan `UNION ALL` met een eigen ontdubbelstap.

> [!INFO] Weet je niet zeker of jouw MySQL-versie `INTERSECT` en `EXCEPT` kent? Controleer met `SELECT VERSION();`; onder 8.0.31 krijg je een syntaxfout.

---
id: sql-paginatie-limit-offset-keyset
title: SQL-paginatie: LIMIT/OFFSET, OFFSET FETCH, TOP en keyset-paginatie
category: applicaties-databases
subcategory: SQL
description: Resultaten pagina voor pagina ophalen met LIMIT/OFFSET (MySQL), OFFSET/FETCH en TOP (SQL Server) en waarom keyset-paginatie bij grote tabellen sneller is dan een grote OFFSET.
kind: reference
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL]
tags: [paginatie, pagination, limit, offset, fetch next, top, keyset, seek method, order by, paging, top n, eerste rijen, pagina, grote tabellen]
wp: [P2-K1-W3, P2-K1-W2]
related: [sql-select-basis, sql-explain-query-performance, sql-indexen-verdiepend-ontwerp-onderhoud, sql-window-functions-row-number-per-dbms]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een applicatie toont zelden alle rijen tegelijk. Paginatie haalt een beperkt blok rijen op. De syntaxis verschilt per DBMS, en de keuze tussen offset en keyset bepaalt of de tweede pagina even snel is als de duizendste.

## Wanneer gebruik je dit?

- Een overzichtsscherm met pagina 1, 2, 3.
- Een "top 10" of "laatste 5" opvragen.
- Een grote tabel in batches verwerken.

## Syntaxis per DBMS

| Doel | MySQL / MariaDB / PostgreSQL | SQL Server (T-SQL) |
|---|---|---|
| Eerste n rijen | `LIMIT n` | `SELECT TOP (n) ...` |
| Pagina met overslaan | `LIMIT n OFFSET m` | `ORDER BY ... OFFSET m ROWS FETCH NEXT n ROWS ONLY` |
| Verplichte `ORDER BY` | Nee, maar zonder is de volgorde niet gegarandeerd | `OFFSET/FETCH` vereist `ORDER BY` |

## Commando's

MySQL/MariaDB, pagina 3 met 20 rijen per pagina (overslaan: (3-1) x 20 = 40):

```mysql safe
SELECT order_id, besteld_op, totaal
FROM orders
ORDER BY besteld_op DESC, order_id DESC
LIMIT 20 OFFSET 40;
```

SQL Server, dezelfde pagina (vanaf SQL Server 2012):

```tsql safe
SELECT order_id, besteld_op, totaal
FROM orders
ORDER BY besteld_op DESC, order_id DESC
OFFSET 40 ROWS FETCH NEXT 20 ROWS ONLY;
```

SQL Server, alleen de eerste 10 rijen:

```tsql safe
SELECT TOP (10) order_id, totaal
FROM orders
ORDER BY totaal DESC;
```

Keyset-paginatie: onthoud de laatste waarde van de vorige pagina en ga vanaf daar verder. Dit vereist een unieke, geindexeerde sorteervolgorde, hier het enkelvoudige `order_id`.

```mysql safe
SELECT order_id, besteld_op, totaal
FROM orders
WHERE order_id < 98210
ORDER BY order_id DESC
LIMIT 20;
```

```tsql safe
SELECT TOP (20) order_id, besteld_op, totaal
FROM orders
WHERE order_id < 98210
ORDER BY order_id DESC;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `LIMIT n` | Maximaal n rijen terug |
| `OFFSET m` | Sla de eerste m rijen over |
| `TOP (n)` | Eerste n rijen (met `ORDER BY` bepaal je welke) |
| `FETCH NEXT n ROWS ONLY` | Aantal rijen na de offset |
| `WITH TIES` | Alleen T-SQL `TOP (n) WITH TIES`: rijen met gelijke sorteerwaarde als de laatste rij ook meenemen |

## Voorbeeld

Een tabel met 1.000.000 orders. Pagina 50.000 met `OFFSET 999980` laat de database 999.980 rijen lezen en weggooien voordat de 20 gewenste rijen komen. Keyset (`WHERE order_id < laatste_id`) gaat via de index direct naar het startpunt en leest alleen 20 rijen.

## Verwachte uitvoer

Voorbeeld van een pagina met drie rijen (met `LIMIT 3`):

```text output
order_id | besteld_op | totaal
98209    | 2026-11-30 | 125.00
98208    | 2026-11-30 |  40.50
98207    | 2026-11-29 | 310.00
```

## Veelvoorkomende fouten

- **Geen `ORDER BY`.** Zonder sortering is de rijvolgorde niet gegarandeerd; pagina's kunnen overlappen of rijen missen.
- **Niet-unieke sortering.** Sorteer je op `besteld_op` alleen, dan kunnen rijen met dezelfde datum tussen pagina's verspringen. Voeg een unieke kolom toe aan de sortering (`order_id`).
- **`OFFSET` zonder `ORDER BY` in T-SQL.** Geeft een syntaxfout; `OFFSET`/`FETCH` is onderdeel van de `ORDER BY`-clausule.
- **Grote offsets.** Elke pagina is trager dan de vorige. Overstappen op keyset.
- **Wijzigingen tijdens het bladeren.** Bij offset schuiven rijen op als er tussen twee paginaverzoeken rijen worden toegevoegd of verwijderd; keyset heeft hier minder last van.

## Controle achteraf

- Haal twee opeenvolgende pagina's op en controleer dat er geen overlap en geen gat is.
- Bekijk het plan (zie het EXPLAIN-artikel) en controleer dat de sorteerkolom door een index wordt gebruikt.
- Meet de laatste pagina, niet alleen de eerste.

## Waarschuwingen

> [!LET OP] Keyset-paginatie kan niet naar "pagina 500" springen; je kunt alleen vooruit of achteruit vanaf een bekende positie. Kies per scherm de juiste techniek.

> [!TIP] Een totaalaantal voor "pagina x van y" kost een aparte `COUNT(*)`. Cache dat getal, want het is bij grote tabellen vaak de duurste query.

---
id: sql-self-join-cross-join
title: SQL self join en cross join: hierarchieen, combinaties en kalenderrasters
category: applicaties-databases
subcategory: SQL
description: Een tabel aan zichzelf koppelen (werknemer en manager) en alle combinaties genereren met CROSS JOIN, met voorbeelden voor MySQL/MariaDB en SQL Server.
kind: reference
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL]
tags: [self join, cross join, cartesisch product, cartesian product, hierarchie, manager, alias, combinaties, kalender, rapportage, join, tabel aan zichzelf koppelen]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-join-group-by-having, sql-select-basis, sql-recursive-cte-hierarchie]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Het basisartikel over JOIN's behandelt INNER en LEFT JOIN. Dit artikel gaat over twee bijzondere vormen:

- **Self join:** een tabel wordt met zichzelf gekoppeld, bijvoorbeeld om werknemers aan hun manager te koppelen. Je geeft de tabel twee aliassen.
- **Cross join:** elke rij van tabel A wordt gecombineerd met elke rij van tabel B (cartesisch product). Bij 5 rijen en 7 rijen krijg je 35 rijen.

## Wanneer gebruik je dit?

- Een tabel bevat een verwijzing naar zichzelf (`manager_id` wijst naar `werknemer_id`).
- Je wilt rijen binnen dezelfde tabel vergelijken (dubbele adressen, opeenvolgende metingen).
- Je wilt een volledig raster maken, bijvoorbeeld elke afdeling x elke maand, en daarna lege combinaties met nul laten zien.

## Commando's

Voorbeeldtabel (MySQL/MariaDB):

```mysql change
CREATE TABLE werknemers (
  werknemer_id INT PRIMARY KEY,
  naam         VARCHAR(80) NOT NULL,
  manager_id   INT NULL,
  FOREIGN KEY (manager_id) REFERENCES werknemers (werknemer_id)
);
```

Dezelfde tabel in T-SQL:

```tsql change
CREATE TABLE werknemers (
  werknemer_id INT PRIMARY KEY,
  naam         NVARCHAR(80) NOT NULL,
  manager_id   INT NULL REFERENCES werknemers (werknemer_id)
);
```

Self join: werknemer met naam van de manager. Een `LEFT JOIN` houdt ook werknemers zonder manager (de bovenste).

```sql safe
SELECT w.naam AS werknemer,
       m.naam AS manager
FROM werknemers w
LEFT JOIN werknemers m ON m.werknemer_id = w.manager_id
ORDER BY w.naam;
```

Rijen vergelijken binnen een tabel: werknemers die meer verdienen dan hun manager (kolom `salaris` aanwezig verondersteld).

```sql safe
SELECT w.naam, w.salaris, m.naam AS manager, m.salaris AS salaris_manager
FROM werknemers w
JOIN werknemers m ON m.werknemer_id = w.manager_id
WHERE w.salaris > m.salaris;
```

Cross join in de standaardnotatie (werkt overal):

```sql safe
SELECT a.afdeling, m.maand
FROM afdelingen a
CROSS JOIN maanden m
ORDER BY a.afdeling, m.maand;
```

Kalenderraster met omzet, ook voor maanden zonder verkoop:

```sql safe
SELECT a.afdeling, m.maand, COALESCE(SUM(v.bedrag), 0) AS omzet
FROM afdelingen a
CROSS JOIN maanden m
LEFT JOIN verkopen v
       ON v.afdeling_id = a.afdeling_id
      AND v.maand = m.maand
GROUP BY a.afdeling, m.maand
ORDER BY a.afdeling, m.maand;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| Alias (`w`, `m`) | Verplicht bij een self join; zonder alias is de kolomnaam dubbelzinnig |
| `LEFT JOIN` bij self join | Behoudt rijen zonder verwijzing (bovenste manager) |
| `CROSS JOIN` | Geen `ON`-voorwaarde; levert rijen(A) x rijen(B) |
| Komma-join (`FROM a, b`) | Oude schrijfwijze voor een cross join; vergeet je de `WHERE`, dan ontstaat per ongeluk een cartesisch product |

## Voorbeeld

Gegevens: Anna (manager_id leeg), Bram (manager Anna), Chris (manager Anna).

## Verwachte uitvoer

Voorbeelduitvoer van de eerste self join:

```text output
werknemer | manager
Anna      | NULL
Bram      | Anna
Chris     | Anna
```

## Veelvoorkomende fouten

- **Ambiguous column.** Zonder alias: MySQL "Column 'naam' in field list is ambiguous", SQL Server "Ambiguous column name". Prefixeer elke kolom met de alias.
- **INNER JOIN bij self join.** De bovenste medewerker (zonder manager) verdwijnt uit het resultaat; gebruik `LEFT JOIN` als je iedereen wilt zien.
- **Onbedoeld cartesisch product.** Een vergeten `ON` of `WHERE` bij een komma-join geeft miljoenen rijen. Controleer het verwachte aantal rijen eerst met `COUNT(*)`.
- **Alleen een niveau diep.** Een self join haalt een niveau hoger. Voor een volledige keten (manager van de manager) gebruik je een recursieve CTE.

## Controle achteraf

- Het aantal rijen van een `CROSS JOIN` moet gelijk zijn aan het product van de beide aantallen.
- Bij de self join met `LEFT JOIN` moet het aantal rijen gelijk zijn aan het aantal werknemers.
- Controleer op kringverwijzingen: iemand die zijn eigen manager is.

## Waarschuwingen

> [!LET OP] Een cross join op twee grote tabellen kan een server minuten of uren bezig houden en tempdb of schijf laten volstromen. Beperk eerst met een `WHERE` op een kleine dimensietabel.

---
id: sql-group-by-valkuilen-where-vs-having
title: GROUP BY-valkuilen: WHERE versus HAVING, ONLY_FULL_GROUP_BY en dubbeltellingen
category: applicaties-databases
subcategory: SQL
description: Typische fouten bij groeperen en aggregeren, het verschil tussen WHERE en HAVING, de MySQL-modus ONLY_FULL_GROUP_BY en dubbeltellingen door joins.
kind: troubleshooting
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL]
tags: [group by, having, where, only_full_group_by, aggregatie, count distinct, dubbel tellen, fan-out, sql_mode, group by error, aggregate function, geneste groepering, sum, count]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-join-group-by-having, sql-null-gedrag-per-dbms, sql-case-expressies, sql-aggregaties-string-agg-rollup]
status: general
errorcodes: [ER_WRONG_FIELD_WITH_GROUP, Msg 8120]
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

`GROUP BY` lijkt eenvoudig, maar levert vaak verkeerde totalen of foutmeldingen. Dit artikel noemt de vaakst voorkomende valkuilen en hoe je ze herkent.

## Wanneer gebruik je dit?

- Een query geeft de fout dat een kolom niet in de `GROUP BY` of een aggregatiefunctie staat.
- Totalen zijn hoger dan verwacht nadat je een tabel hebt toegevoegd.
- Je twijfelt of een voorwaarde in `WHERE` of in `HAVING` hoort.

## Logische volgorde van uitvoering

Een query wordt logisch in deze volgorde verwerkt, ongeacht hoe je hem schrijft:

1. `FROM` en `JOIN`
2. `WHERE` (filtert rijen, voor het groeperen)
3. `GROUP BY`
4. `HAVING` (filtert groepen, na het groeperen)
5. `SELECT` (inclusief aliassen)
6. `ORDER BY`
7. `LIMIT` of `TOP`/`OFFSET`

Gevolg: in `WHERE` kun je geen aggregatie (`SUM`) of kolomalias uit de `SELECT` gebruiken; in `HAVING` wel een aggregatie. In T-SQL kun je een alias ook niet in `HAVING` gebruiken; MySQL staat dat soms wel toe.

## Commando's

Filter eerst rijen (`WHERE`), dan groepen (`HAVING`):

```sql safe
SELECT klant_id, COUNT(*) AS aantal, SUM(totaal) AS omzet
FROM orders
WHERE status = 'betaald'
GROUP BY klant_id
HAVING SUM(totaal) > 1000
ORDER BY omzet DESC;
```

Fout: niet-aggregeerde kolom zonder `GROUP BY` (geeft een fout in SQL Server en in MySQL met `ONLY_FULL_GROUP_BY`):

```sql safe
SELECT klant_id, besteld_op, COUNT(*) FROM orders GROUP BY klant_id;
```

Herstel 1: kolom aan `GROUP BY` toevoegen. Herstel 2: aggregeren met `MAX(besteld_op)`.

```sql safe
SELECT klant_id, MAX(besteld_op) AS laatste_order, COUNT(*) AS aantal
FROM orders
GROUP BY klant_id;
```

Dubbeltelling door een join (een order met 3 regels wordt 3 keer geteld):

```sql safe
SELECT o.klant_id, SUM(o.totaal) AS fout_omzet
FROM orders o
JOIN orderregels r ON r.order_id = o.order_id
GROUP BY o.klant_id;
```

Juiste aanpak: eerst aggregeren op het niveau van de regels, daarna koppelen, of tellen met `COUNT(DISTINCT ...)`.

```sql safe
SELECT o.klant_id,
       COUNT(DISTINCT o.order_id) AS aantal_orders,
       SUM(r.aantal * r.prijs)   AS omzet
FROM orders o
JOIN orderregels r ON r.order_id = o.order_id
GROUP BY o.klant_id;
```

De SQL-modus in MySQL controleren (alleen lezen):

```mysql safe
SELECT @@sql_mode;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `ONLY_FULL_GROUP_BY` | MySQL-modus (standaard aan sinds 5.7) die niet-aggregeerde kolommen buiten de `GROUP BY` weigert |
| `COUNT(*)` | Telt alle rijen in de groep, ook rijen met `NULL` |
| `COUNT(kolom)` | Telt alleen rijen waar de kolom niet `NULL` is |
| `COUNT(DISTINCT kolom)` | Telt unieke niet-`NULL`-waarden |

## Voorbeeld

Een order met totaal 100 en drie orderregels. Na `JOIN` op orderregels verschijnt de order drie keer, dus `SUM(o.totaal)` geeft 300 in plaats van 100.

## Verwachte uitvoer

Voorbeeld van de foutmeldingen bij een niet-aggregeerde kolom:

```text output
MySQL (ONLY_FULL_GROUP_BY): Error 1055 (42000): Expression #2 of SELECT list is not in GROUP BY clause
SQL Server: Msg 8120, Level 16: Column 'orders.besteld_op' is invalid in the select list because it is not contained in either an aggregate function or the GROUP BY clause.
```

## Veelvoorkomende fouten

- **Aggregatie in WHERE.** `WHERE SUM(totaal) > 100` is ongeldig; gebruik `HAVING`.
- **Voorwaarde in HAVING die in WHERE hoort.** `HAVING status = 'betaald'` werkt soms, maar filtert pas na het groeperen en is trager. Filter op rijniveau met `WHERE`.
- **ONLY_FULL_GROUP_BY uitzetten om de fout te verbergen.** De kolom krijgt dan een willekeurige waarde uit de groep; de uitkomst is niet betrouwbaar.
- **Dubbeltelling na een join** (zie boven).
- **NULL in groepering.** Alle `NULL`-waarden vormen samen een groep.
- **COUNT(kolom) versus COUNT(*).** Een kolom met `NULL` geeft lagere aantallen dan `COUNT(*)`.

## Controle achteraf

- Vergelijk de som van de groepstotalen met een `SELECT SUM(...)` zonder `GROUP BY` op dezelfde filter.
- Controleer na een join het aantal rijen voor en na (`COUNT(*)`).
- Controleer in MySQL de actieve `sql_mode`.

## Waarschuwingen

> [!LET OP] Zet `ONLY_FULL_GROUP_BY` niet uit om een foutmelding weg te krijgen. Je krijgt dan zonder waarschuwing willekeurige waarden terug.

> [!TIP] Voorkom dubbeltellingen door te aggregeren in een subquery of CTE op het niveau waar je tellen wilt, en dan pas te koppelen.

---
id: sql-aggregaties-string-agg-rollup
title: SQL-aggregaties verdiepend: GROUP_CONCAT, STRING_AGG en ROLLUP-subtotalen
category: applicaties-databases
subcategory: SQL
description: Waarden samenvoegen tot een lijst (GROUP_CONCAT in MySQL, STRING_AGG in SQL Server) en subtotalen en totalen berekenen met ROLLUP, met de verschillen in syntaxis.
kind: reference
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL]
tags: [group_concat, string_agg, rollup, subtotaal, totaal, grouping, aggregatie, lijst samenvoegen, kommagescheiden, group_concat_max_len, within group, grouping sets, cube, aggregate functions]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-group-by-valkuilen-where-vs-having, sql-join-group-by-having, sql-null-gedrag-per-dbms]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Naast `COUNT`, `SUM`, `AVG`, `MIN` en `MAX` zijn er twee veelgebruikte uitbreidingen:

- **Lijst-aggregatie:** de waarden van een groep tot een tekst samenvoegen (`'laptop, muis, dock'`).
- **Subtotalen:** in een resultaat extra rijen met tussentotalen en een eindtotaal, met `ROLLUP`.

De functienamen en syntaxis verschillen per DBMS.

## Wanneer gebruik je dit?

- Een overzicht met per klant een regel met alle bestelde producten.
- Een rapport met totalen per afdeling en een eindtotaal.
- Een export waarbij een een-op-veel-relatie op een regel moet staan.

## Commando's

MySQL/MariaDB: `GROUP_CONCAT` met sortering en eigen scheidingsteken.

```mysql safe
SELECT o.klant_id,
       GROUP_CONCAT(DISTINCT p.naam ORDER BY p.naam SEPARATOR ', ') AS producten
FROM orders o
JOIN orderregels r ON r.order_id = o.order_id
JOIN producten p   ON p.product_id = r.product_id
GROUP BY o.klant_id;
```

De maximale lengte van het resultaat controleren (standaard 1024 tekens; langere tekst wordt afgekapt):

```mysql safe
SHOW VARIABLES LIKE 'group_concat_max_len';
```

Verhogen voor de huidige sessie:

```mysql change
SET SESSION group_concat_max_len = 100000;
```

SQL Server: `STRING_AGG` (beschikbaar vanaf SQL Server 2017).

```tsql safe
SELECT o.klant_id,
       STRING_AGG(p.naam, ', ') WITHIN GROUP (ORDER BY p.naam) AS producten
FROM orders o
JOIN orderregels r ON r.order_id = o.order_id
JOIN producten p   ON p.product_id = r.product_id
GROUP BY o.klant_id;
```

Subtotalen met `ROLLUP`, MySQL/MariaDB-notatie:

```mysql safe
SELECT categorie, merk, SUM(omzet) AS omzet
FROM verkoop
GROUP BY categorie, merk WITH ROLLUP;
```

Subtotalen met `ROLLUP`, T-SQL-notatie (ook PostgreSQL):

```tsql safe
SELECT categorie, merk, SUM(omzet) AS omzet
FROM verkoop
GROUP BY ROLLUP (categorie, merk);
```

Onderscheid tussen een echte `NULL` en een subtotaalrij met `GROUPING()` (1 = subtotaalrij):

```tsql safe
SELECT CASE WHEN GROUPING(categorie) = 1 THEN 'TOTAAL' ELSE categorie END AS categorie,
       SUM(omzet) AS omzet
FROM verkoop
GROUP BY ROLLUP (categorie);
```

In MySQL schrijf je dit met `GROUP BY categorie WITH ROLLUP`; `GROUPING()` is beschikbaar vanaf MySQL 8.0.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `SEPARATOR` | Scheidingsteken bij `GROUP_CONCAT`, standaard een komma |
| `WITHIN GROUP (ORDER BY ...)` | Sortering binnen `STRING_AGG` |
| `DISTINCT` | Alleen unieke waarden samenvoegen (MySQL `GROUP_CONCAT`) |
| `WITH ROLLUP` / `ROLLUP (...)` | Voegt subtotalen per niveau van rechts naar links en een eindtotaal toe |
| `GROUPING(kolom)` | 1 als de `NULL` in de kolom van een subtotaalrij komt |

## Voorbeeld

Verkoop: (laptops, Acme, 100), (laptops, Beta, 50), (monitoren, Acme, 70).

## Verwachte uitvoer

Voorbeelduitvoer van `ROLLUP (categorie, merk)`:

```text output
categorie | merk | omzet
laptops   | Acme |   100
laptops   | Beta |    50
laptops   | NULL |   150
monitoren | Acme |    70
monitoren | NULL |    70
NULL      | NULL |   220
```

## Veelvoorkomende fouten

- **Afgekapte GROUP_CONCAT.** Bij lange lijsten ontbreken waarden zonder foutmelding (alleen een waarschuwing). Verhoog `group_concat_max_len`.
- **STRING_AGG op een oude versie.** Onder SQL Server 2017 bestaat de functie niet; de oude oplossing is `FOR XML PATH('')`.
- **Datatype te klein.** `STRING_AGG` over `VARCHAR`-waarden kan een resultaat geven dat afkapt; cast naar `VARCHAR(MAX)` bij lange lijsten.
- **NULL in een subtotaalrij verward met een gewone NULL.** Gebruik `GROUPING()`.
- **ROLLUP-volgorde.** `ROLLUP (a, b)` geeft subtotalen per `a` en een eindtotaal, niet per `b`.

## Controle achteraf

- Controleer dat het eindtotaal van `ROLLUP` gelijk is aan de som zonder groepering.
- Tel de elementen in een samengevoegde lijst na en vergelijk met `COUNT(*)`.

## Waarschuwingen

> [!LET OP] Een samengevoegde tekst is niet meer zinvol te filteren of te joinen. Gebruik lijst-aggregatie alleen voor presentatie, niet als opslagformaat in een kolom (dat breekt normalisatie).

---
id: sql-recursive-cte-hierarchie
title: Recursieve CTE: hierarchieen en reeksen opvragen
category: applicaties-databases
subcategory: SQL
description: Met een recursieve CTE loop je door een boomstructuur (organisatie, categorieen, onderdelenlijst) of genereer je een reeks, in MySQL/MariaDB (WITH RECURSIVE) en SQL Server (WITH).
kind: reference
platform: MySQL 8.0+ / MariaDB 10.2.2+, SQL Server, PostgreSQL
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL]
tags: [recursive cte, with recursive, cte, hierarchie, boomstructuur, organogram, maxrecursion, cte_max_recursion_depth, ancestor, descendants, reeks genereren, getallenreeks, tree, onderdelenlijst, bill of materials]
wp: [P2-K1-W3]
related: [sql-subqueries-cte-window-functions, sql-self-join-cross-join, sql-datatypes-vergelijking-dbms]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een recursieve CTE (Common Table Expression) bestaat uit een **ankerquery** (startpunt) en een **recursieve query** die telkens op het vorige resultaat voortbouwt, verbonden met `UNION ALL`. De recursie stopt als de recursieve query geen nieuwe rijen meer oplevert. Een gewone self join haalt een niveau; een recursieve CTE haalt een willekeurig aantal niveaus.

## Wanneer gebruik je dit?

- Alle medewerkers onder een bepaalde manager, ongeacht diepte.
- Een categorieboom of mappenstructuur uitvouwen met het pad.
- Een onderdelenlijst (stuklijst) uitrekenen.
- Een reeks getallen of datums zonder aparte tabel genereren.

## Commando's

Tabel (MySQL/MariaDB-notatie; in T-SQL gebruik je `NVARCHAR`):

```mysql change
CREATE TABLE werknemers (
  werknemer_id INT PRIMARY KEY,
  naam         VARCHAR(80) NOT NULL,
  manager_id   INT NULL
);
```

MySQL/MariaDB: de hele onderliggende boom met niveau en pad. Het sleutelwoord `RECURSIVE` is verplicht in MySQL.

```mysql safe
WITH RECURSIVE boom AS (
  SELECT werknemer_id, naam, manager_id, 1 AS niveau,
         CAST(naam AS CHAR(500)) AS pad
  FROM werknemers
  WHERE manager_id IS NULL
  UNION ALL
  SELECT w.werknemer_id, w.naam, w.manager_id, b.niveau + 1,
         CONCAT(b.pad, ' > ', w.naam)
  FROM werknemers w
  JOIN boom b ON w.manager_id = b.werknemer_id
)
SELECT * FROM boom ORDER BY pad;
```

SQL Server: zelfde idee, zonder `RECURSIVE` en met `+` voor tekst. Het pad krijgt een expliciet datatype zodat anker en recursie dezelfde lengte gebruiken.

```tsql safe
WITH boom AS (
  SELECT werknemer_id, naam, manager_id, 1 AS niveau,
         CAST(naam AS NVARCHAR(500)) AS pad
  FROM werknemers
  WHERE manager_id IS NULL
  UNION ALL
  SELECT w.werknemer_id, w.naam, w.manager_id, b.niveau + 1,
         CAST(b.pad + N' > ' + w.naam AS NVARCHAR(500))
  FROM werknemers w
  JOIN boom b ON w.manager_id = b.werknemer_id
)
SELECT * FROM boom ORDER BY pad
OPTION (MAXRECURSION 100);
```

Een getallenreeks 1 t/m 10 genereren (MySQL):

```mysql safe
WITH RECURSIVE n AS (
  SELECT 1 AS getal
  UNION ALL
  SELECT getal + 1 FROM n WHERE getal < 10
)
SELECT getal FROM n;
```

Dezelfde reeks in T-SQL:

```tsql safe
WITH n AS (
  SELECT 1 AS getal
  UNION ALL
  SELECT getal + 1 FROM n WHERE getal < 10
)
SELECT getal FROM n;
```

De maximale recursiediepte in MySQL bekijken en aanpassen voor de sessie:

```mysql safe
SELECT @@cte_max_recursion_depth;
```

```mysql change
SET SESSION cte_max_recursion_depth = 5000;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| Ankerquery | Eerste `SELECT`; levert de startrijen |
| Recursieve query | Tweede `SELECT`, verwijst naar de CTE zelf |
| `UNION ALL` | Verbindt anker en recursie (in sommige DBMS's ook `UNION`) |
| `OPTION (MAXRECURSION n)` | T-SQL; standaardgrens is 100, `0` betekent geen grens |
| `cte_max_recursion_depth` | MySQL-systeemvariabele; standaard 1000 |

## Voorbeeld

Gegevens: Anna (geen manager), Bram (manager Anna), Chris (manager Bram).

## Verwachte uitvoer

Voorbeelduitvoer van de boomquery:

```text output
werknemer_id | naam  | niveau | pad
1            | Anna  | 1      | Anna
2            | Bram  | 2      | Anna > Bram
3            | Chris | 3      | Anna > Bram > Chris
```

## Veelvoorkomende fouten

- **Oneindige recursie door een kring.** Als Anna's manager Chris is, loopt de recursie rond. SQL Server stopt na de `MAXRECURSION`-grens met een foutmelding; MySQL stopt bij `cte_max_recursion_depth`. Los de data op.
- **Kolomlengte komt niet overeen.** In T-SQL moeten anker en recursief deel exact hetzelfde datatype en dezelfde lengte voor een tekstkolom hebben; maak ze gelijk met `CAST`.
- **`RECURSIVE` vergeten in MySQL.** Geeft een foutmelding dat de CTE naar zichzelf verwijst.
- **Oude versies.** MySQL 5.7 kent helemaal geen CTE's; MariaDB heeft ze vanaf 10.2.
- **Te weinig filtering in de recursie.** Zonder stopconditie in de `WHERE` loopt een reeks tot de grens.

## Controle achteraf

- Controleer het aantal niveaus met `SELECT MAX(niveau)`.
- Controleer dat het aantal rijen in de boom gelijk is aan het aantal bereikbare werknemers.
- Zoek kringen: een rij die zijn eigen voorouder is.

## Waarschuwingen

> [!LET OP] `OPTION (MAXRECURSION 0)` verwijdert de beveiliging tegen een oneindige lus. Gebruik dit alleen als je zeker weet dat de data geen kringen bevat.

> [!INFO] Bij zeer diepe of brede bomen kan een opgeslagen padkolom (materialized path) of een aparte structuur sneller zijn dan een recursieve query.

---
id: sql-exists-in-anti-join-vergelijking
title: IN, EXISTS en anti-join: rijen vinden zonder match (NOT IN-valkuil)
category: applicaties-databases
subcategory: SQL
description: Verschil tussen IN, EXISTS, NOT EXISTS, LEFT JOIN ... IS NULL en NOT IN voor klanten zonder orders, inclusief de NULL-valkuil bij NOT IN en een correlated subquery.
kind: reference
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL]
tags: [exists, not exists, in, not in, anti join, semi join, left join is null, correlated subquery, gecorreleerde subquery, null valkuil, klanten zonder orders, geen match, subquery]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-subqueries-cte-window-functions, sql-null-gedrag-per-dbms, sql-join-group-by-having, sql-set-operaties-union-intersect-except]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een veelvoorkomende vraag: "geef de klanten die nog nooit besteld hebben" (anti-join) of "klanten die wel besteld hebben" (semi-join). Er zijn drie schrijfwijzen, en een daarvan (`NOT IN`) kan stilletjes een leeg resultaat geven. Dit artikel vergelijkt ze.

## Wanneer gebruik je dit?

- Je zoekt rijen in tabel A zonder bijbehorende rij in tabel B (zwevende of ontbrekende gegevens).
- Je wilt rijen in A waarvoor minstens een rij in B bestaat, zonder dat de rij van A meerdere keren verschijnt.
- Een `NOT IN` geeft onverwacht nul rijen.

## Commando's

Semi-join met `EXISTS`: klanten met minstens een order. `EXISTS` stopt zodra een match is gevonden en toont elke klant een keer.

```sql safe
SELECT k.klant_id, k.naam
FROM klanten k
WHERE EXISTS (
  SELECT 1 FROM orders o WHERE o.klant_id = k.klant_id
);
```

Dit is een **correlated subquery**: de binnenste query verwijst naar de buitenste (`k.klant_id`) en wordt logisch per buitenste rij beoordeeld. Optimizers herschrijven dit meestal tot een join.

Semi-join met `IN`:

```sql safe
SELECT klant_id, naam
FROM klanten
WHERE klant_id IN (SELECT klant_id FROM orders);
```

Anti-join variant 1, `NOT EXISTS` (aanbevolen):

```sql safe
SELECT k.klant_id, k.naam
FROM klanten k
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.klant_id = k.klant_id
);
```

Anti-join variant 2, `LEFT JOIN ... IS NULL`:

```sql safe
SELECT k.klant_id, k.naam
FROM klanten k
LEFT JOIN orders o ON o.klant_id = k.klant_id
WHERE o.klant_id IS NULL;
```

Anti-join variant 3, `NOT IN` (let op de valkuil hieronder):

```sql safe
SELECT klant_id, naam
FROM klanten
WHERE klant_id NOT IN (SELECT klant_id FROM orders);
```

Veilige versie van `NOT IN` als de subquery `NULL` kan bevatten:

```sql safe
SELECT klant_id, naam
FROM klanten
WHERE klant_id NOT IN (SELECT klant_id FROM orders WHERE klant_id IS NOT NULL);
```

## Parameters

| Schrijfwijze | Duplicaten | NULL-veilig | Opmerking |
|---|---|---|---|
| `EXISTS` / `NOT EXISTS` | Nee | Ja | Meestal de duidelijkste keuze |
| `IN` | Nee | Ja bij positieve vorm | Goed leesbaar bij kleine lijsten |
| `NOT IN` | Nee | **Nee** | Een `NULL` in de lijst maakt het resultaat leeg |
| `LEFT JOIN ... IS NULL` | Nee (bij een-op-veel) | Ja | Kies een kolom uit de rechterkant die nooit `NULL` kan zijn |

## Voorbeeld

Klanten 1, 2 en 3. Orders bestaan voor klant 1 en voor een order met `klant_id = NULL` (bijvoorbeeld een anonieme order).

Met `NOT IN (1, NULL)` is de vergelijking voor klant 2 onbekend (`2 <> 1` is waar, `2 <> NULL` is onbekend), dus het resultaat is niet waar en de rij valt weg.

## Verwachte uitvoer

Voorbeeld van wat de varianten opleveren in dit scenario:

```text output
NOT EXISTS             -> klant 2, klant 3
LEFT JOIN IS NULL      -> klant 2, klant 3
NOT IN                 -> (geen rijen)
NOT IN ... IS NOT NULL -> klant 2, klant 3
```

## Veelvoorkomende fouten

- **`NOT IN` met een NULL in de lijst.** Levert geen rijen op. Gebruik `NOT EXISTS`.
- **Verkeerde correlatie.** Vergeet je `o.klant_id = k.klant_id`, dan wordt de `EXISTS` voor alle klanten waar of onwaar.
- **`SELECT *` in EXISTS.** Werkt in beide DBMS's, maar `SELECT 1` maakt duidelijk dat de inhoud niet telt.
- **Join in plaats van semi-join.** Een gewone `JOIN` toont een klant meerdere keren bij meerdere orders.
- **Kolom van de verkeerde kant bij LEFT JOIN.** `WHERE o.bedrag IS NULL` kan ook rijen met een echte NULL-waarde raken; gebruik de join-sleutel.

## Controle achteraf

- Controleer dat `aantal met + aantal zonder = totaal aantal klanten` (als `klant_id` nooit `NULL` is).
- Draai de varianten naast elkaar en vergelijk de aantallen.

## Waarschuwingen

> [!LET OP] Gebruik `NOT IN` alleen als de subquery gegarandeerd geen `NULL` kan teruggeven (kolom met `NOT NULL`). Anders is `NOT EXISTS` de veilige keuze.

---
id: sql-temp-tables-tabelvariabelen
title: Tijdelijke tabellen in SQL: CREATE TEMPORARY TABLE, #temp en tabelvariabelen
category: applicaties-databases
subcategory: SQL
description: Tussenresultaten opslaan in een tijdelijke tabel in MySQL/MariaDB (TEMPORARY TABLE) en SQL Server (#tabel, ##tabel, @tabelvariabele) en wanneer je welke kiest.
kind: reference
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL]
tags: [temp table, temporary table, tijdelijke tabel, "#temp", "##temp", tabelvariabele, table variable, tempdb, tussenresultaat, select into, session scope, global temp table, staging]
wp: [P2-K1-W3, P2-K1-W2]
related: [sql-subqueries-cte-window-functions, sql-server-tempdb-capaciteit-diagnose, tsql-stored-procedures-functies, mysql-stored-procedures-functies]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een tijdelijke tabel bewaart een tussenresultaat tijdens een sessie of een scriptrun. Je splitst een zware query in stappen, hergebruikt een resultaat meerdere keren, of zet gegevens klaar voor een import. De tabel verdwijnt automatisch, maar de details verschillen per DBMS.

## Wanneer gebruik je dit?

- Een tussenresultaat wordt meerdere keren in een script gebruikt.
- Een zware query is te complex voor een enkele CTE.
- Je wilt gegevens opschonen of controleren voordat je ze naar de echte tabel schrijft.

## Overzicht

| Soort | DBMS | Zichtbaar voor | Verdwijnt |
|---|---|---|---|
| `CREATE TEMPORARY TABLE t` | MySQL/MariaDB | Alleen de eigen verbinding | Bij sluiten van de verbinding of `DROP` |
| `#t` | SQL Server | Eigen sessie (en aangeroepen code) | Bij einde sessie of procedure, of `DROP` |
| `##t` | SQL Server | Alle sessies (globaal) | Als de aanmakende sessie eindigt en niemand hem meer gebruikt |
| `DECLARE @t TABLE (...)` | SQL Server | Alleen binnen de batch | Aan het einde van de batch of procedure |

## Commando's

MySQL/MariaDB: tijdelijke tabel maken en vullen.

```mysql change
CREATE TEMPORARY TABLE top_klanten AS
SELECT klant_id, SUM(totaal) AS omzet
FROM orders
GROUP BY klant_id
HAVING SUM(totaal) > 1000;
```

```mysql safe
SELECT k.naam, t.omzet
FROM top_klanten t
JOIN klanten k ON k.klant_id = t.klant_id;
```

```mysql change
DROP TEMPORARY TABLE top_klanten;
```

SQL Server: `SELECT ... INTO #tabel` maakt de tabel en vult hem in een stap.

```tsql change
SELECT klant_id, SUM(totaal) AS omzet
INTO #top_klanten
FROM orders
GROUP BY klant_id
HAVING SUM(totaal) > 1000;
```

```tsql safe
SELECT k.naam, t.omzet
FROM #top_klanten t
JOIN klanten k ON k.klant_id = t.klant_id;
```

```tsql change
DROP TABLE IF EXISTS #top_klanten;
```

SQL Server: tabelvariabele.

```tsql change
DECLARE @ids TABLE (klant_id INT PRIMARY KEY);
INSERT INTO @ids (klant_id) VALUES (1), (2), (3);
SELECT * FROM @ids;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `TEMPORARY` | MySQL-sleutelwoord; de tabel is alleen voor jouw verbinding zichtbaar |
| `#naam` / `##naam` | SQL Server; leeft in `tempdb` |
| `DROP TABLE IF EXISTS` | T-SQL vanaf SQL Server 2016 |
| `ENGINE=MEMORY` | Optioneel bij MySQL; tijdelijke tabel in het geheugen (met beperkingen op o.a. kolomtypen) |

## Voorbeeld

Een rapport berekent eerst de omzet per klant (tussenresultaat), voegt daarna klantgegevens toe en schrijft het resultaat naar een export. De tussentabel bevat 5.000 rijen en wordt drie keer gelezen.

## Verwachte uitvoer

Voorbeeld van een resultaat uit de tijdelijke tabel:

```text output
naam     | omzet
Jansen   | 4210.50
De Vries | 1830.00
```

## Veelvoorkomende fouten

- **Tabel bestaat al.** `CREATE TEMPORARY TABLE` of `SELECT INTO #t` mislukt als de naam in de sessie al bestaat. Gebruik `DROP ... IF EXISTS` aan het begin van een script.
- **Tijdelijke tabel in verkeerde verbinding.** Met een connectiepool kan een volgende query op een andere verbinding draaien en de tabel niet zien. Houd de stappen in een verbinding.
- **MySQL: een temporary table twee keer in dezelfde query.** Een tijdelijke tabel kan in een query niet meerdere keren met een alias worden benaderd (bekende beperking); gebruik een kopie of een CTE.
- **Tabelvariabele buiten de batch.** `@t` bestaat niet meer na `GO`.
- **tempdb groeit.** Grote `#`-tabellen belasten `tempdb`; zie het tempdb-artikel.

## Controle achteraf

- Controleer het aantal rijen met `SELECT COUNT(*)` voordat je verdergaat.
- Controleer in SQL Server of de tabel verdwenen is in `tempdb.sys.tables`; `SHOW TABLES` toont in MySQL geen tijdelijke tabellen.

## Waarschuwingen

> [!TIP] In SQL Server hebben `#`-tabellen statistieken en kunnen ze geindexeerd worden; tabelvariabelen hebben dat minder. Voor veel rijen (tienduizenden) is `#tabel` meestal de betere keuze.

> [!INFO] Een CTE is geen tijdelijke tabel: hij bestaat alleen voor een enkele opdracht.

---
id: sql-cursors-concept-setgebaseerd-alternatief
title: Cursors in SQL: wanneer wel en niet, en hoe schrijf je ze (MySQL en T-SQL)
category: applicaties-databases
subcategory: SQL
description: Een cursor verwerkt rijen een voor een in een stored procedure. Dit artikel toont de syntaxis in MySQL/MariaDB en T-SQL en waarom een setgebaseerde query meestal beter is.
kind: concept
platform: MySQL / MariaDB, SQL Server
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL]
tags: [cursor, fetch, declare cursor, rij voor rij, row by row, rbar, setgebaseerd, set-based, "@@fetch_status", continue handler, not found, loop, stored procedure, deallocate]
wp: [P2-K1-W3]
related: [tsql-stored-procedures-functies, mysql-stored-procedures-functies, sql-insert-update-delete, sql-window-functions-row-number-per-dbms]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een **cursor** loopt door een resultaat, rij voor rij, en laat je per rij procedurele code uitvoeren. Relationele databases zijn gebouwd voor **setgebaseerd** werken: een enkele `UPDATE` of `INSERT ... SELECT` verwerkt een hele set tegelijk en is vrijwel altijd veel sneller dan een cursor.

## Wanneer gebruik je dit?

Gebruik een cursor alleen als iedere rij echt een eigen actie nodig heeft die niet in een set-query past, bijvoorbeeld:

- Per rij een stored procedure aanroepen die een extern effect heeft.
- Een eenmalig beheerscript dat per database of per tabel een opdracht uitvoert.

Voor berekeningen, wijzigingen en rapportages: eerst zoeken naar een set-oplossing (joins, `CASE`, window functions).

## Commando's

T-SQL: cursor met de standaardlus. `@@FETCH_STATUS = 0` betekent dat de laatste `FETCH` een rij opleverde. Dit voorbeeld leest en print alleen.

```tsql safe
DECLARE @klant_id INT, @naam NVARCHAR(80);

DECLARE c CURSOR FAST_FORWARD FOR
  SELECT klant_id, naam FROM klanten WHERE actief = 1;

OPEN c;
FETCH NEXT FROM c INTO @klant_id, @naam;

WHILE @@FETCH_STATUS = 0
BEGIN
  PRINT CONCAT(@klant_id, ' - ', @naam);
  FETCH NEXT FROM c INTO @klant_id, @naam;
END

CLOSE c;
DEALLOCATE c;
```

Zodra je binnen de lus gegevens wijzigt (de reden om een cursor te gebruiken) wordt het script wijzigend of destructief. Test op een kopie.

MySQL/MariaDB: cursors bestaan alleen binnen stored programs. Je hebt een `HANDLER` nodig voor het einde van de set.

```mysql change
DELIMITER //
CREATE PROCEDURE toon_klanten()
BEGIN
  DECLARE v_id INT;
  DECLARE v_naam VARCHAR(80);
  DECLARE klaar INT DEFAULT 0;
  DECLARE c CURSOR FOR SELECT klant_id, naam FROM klanten WHERE actief = 1;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET klaar = 1;

  OPEN c;
  leesloop: LOOP
    FETCH c INTO v_id, v_naam;
    IF klaar = 1 THEN
      LEAVE leesloop;
    END IF;
    SELECT v_id, v_naam;
  END LOOP;
  CLOSE c;
END //
DELIMITER ;
```

Setgebaseerd alternatief voor een typische cursortaak (een korting op alle actieve producten), in een opdracht:

```sql change
UPDATE producten
SET prijs = prijs * 0.9
WHERE actief = 1;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `FAST_FORWARD` | T-SQL: alleen-lezen, alleen vooruit; de snelste cursorvorm |
| `OPEN` / `FETCH` / `CLOSE` | Cursor openen, volgende rij lezen, sluiten |
| `DEALLOCATE` | T-SQL; geeft de cursor definitief vrij |
| `@@FETCH_STATUS` | T-SQL; 0 betekent een rij gelezen |
| `CONTINUE HANDLER FOR NOT FOUND` | MySQL; wordt geactiveerd als er geen rijen meer zijn |

## Voorbeeld

Een migratie moet voor 200 klanten per klant een aparte stored procedure aanroepen. Een cursor over de klantenlijst is hier acceptabel. Een prijswijziging voor 200.000 producten niet: dat is een `UPDATE`.

## Verwachte uitvoer

Voorbeelduitvoer van de T-SQL-lus (Messages-tab):

```text output
1 - Jansen
2 - De Vries
3 - Bakker
```

## Veelvoorkomende fouten

- **Cursor vergeten te sluiten.** In T-SQL blijft een niet-gedeallokeerde cursor in de sessie staan; een volgende `DECLARE` met dezelfde naam geeft een fout.
- **Lus zonder tweede `FETCH`.** Zonder de `FETCH NEXT` aan het eind van de lus is de lus oneindig.
- **MySQL-cursor buiten een procedure.** Cursors kunnen alleen in stored programs, niet in gewone scripts.
- **Declaratievolgorde in MySQL.** Variabelen eerst, dan cursors, dan handlers.
- **Cursor waar een join volstaat.** Veelvoorkomende oorzaak van trage nachtjobs.

## Controle achteraf

- Vergelijk het aantal verwerkte rijen met het verwachte aantal (tel in de lus of controleer de doeltabel).
- Meet de tijd van het cursor-script en van een set-alternatief op een testset.

## Waarschuwingen

> [!LET OP] Een cursor met schrijfacties in een lange transactie houdt locks lang vast en kan andere gebruikers blokkeren. Houd transacties klein of verwerk in batches.

---
id: sql-isolation-levels-read-committed-snapshot
title: Transactie-isolatieniveaus: READ COMMITTED, REPEATABLE READ, SNAPSHOT en SERIALIZABLE
category: applicaties-databases
subcategory: SQL
description: Welke leesverschijnselen (dirty read, non-repeatable read, phantom) elk isolatieniveau toelaat, het standaardniveau van MySQL InnoDB en SQL Server, en hoe je het niveau bekijkt en wijzigt.
kind: concept
platform: MySQL / MariaDB (InnoDB), SQL Server, PostgreSQL
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL, InnoDB]
tags: [isolation level, isolatieniveau, read committed, repeatable read, serializable, snapshot, read uncommitted, rcsi, dirty read, phantom read, non-repeatable read, nolock, transaction isolation, acid, read_committed_snapshot]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-transacties-indexen, database-locking-deadlocks-concept, mysql-innodb-deadlock-diagnose, sql-server-deadlock-graph-analyseren]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Het isolatieniveau bepaalt hoeveel een transactie ziet van wijzigingen van andere, gelijktijdige transacties. Een hoger niveau voorkomt meer afwijkingen maar kost meer locks, wachttijd of versiebeheer. Dit artikel legt de niveaus uit en toont hoe je ze controleert en instelt.

## Wanneer gebruik je dit?

- Twee gebruikers zien verschillende totalen binnen een enkele rapportage.
- Een query wacht op een andere transactie (blocking).
- Je beoordeelt een `WITH (NOLOCK)`-hint in bestaande code.
- Je kiest een niveau voor een nieuwe applicatie.

## De drie verschijnselen

| Verschijnsel | Betekenis |
|---|---|
| Dirty read | Je leest een wijziging die nog niet gecommit is en misschien terugrolt |
| Non-repeatable read | Dezelfde rij lezen geeft binnen een transactie twee keer een andere waarde |
| Phantom read | Dezelfde zoekvoorwaarde geeft de tweede keer extra of minder rijen |

## Niveaus volgens de SQL-standaard

| Niveau | Dirty read | Non-repeatable | Phantom |
|---|---|---|---|
| `READ UNCOMMITTED` | mogelijk | mogelijk | mogelijk |
| `READ COMMITTED` | nee | mogelijk | mogelijk |
| `REPEATABLE READ` | nee | nee | mogelijk volgens standaard (InnoDB voorkomt veel phantoms met next-key locks) |
| `SERIALIZABLE` | nee | nee | nee |

## Standaard per DBMS

- **MySQL/MariaDB (InnoDB):** `REPEATABLE READ`.
- **SQL Server:** `READ COMMITTED`, met standaard lock-gebaseerd lezen. Met de databaseoptie `READ_COMMITTED_SNAPSHOT ON` (RCSI) gebruikt hetzelfde niveau rijversies in plaats van leeslocks.
- **PostgreSQL:** `READ COMMITTED`.
- SQL Server kent daarnaast `SNAPSHOT`: een transactie ziet een consistente momentopname vanaf het begin van de transactie.

## Commando's

Huidig niveau bekijken (MySQL 8.0 en nieuwer; in oudere versies heet de variabele `@@tx_isolation`):

```mysql safe
SELECT @@transaction_isolation;
```

Niveau voor de volgende transactie of de sessie wijzigen:

```mysql change
SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;
```

SQL Server, niveau van de eigen sessie bekijken:

```tsql safe
SELECT CASE transaction_isolation_level
         WHEN 1 THEN 'READ UNCOMMITTED'
         WHEN 2 THEN 'READ COMMITTED'
         WHEN 3 THEN 'REPEATABLE READ'
         WHEN 4 THEN 'SERIALIZABLE'
         WHEN 5 THEN 'SNAPSHOT'
       END AS niveau
FROM sys.dm_exec_sessions
WHERE session_id = @@SPID;
```

SQL Server, niveau instellen voor de sessie:

```tsql change
SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
```

RCSI en snapshot-isolatie in een database inschakelen. Dit wijzigt gedrag voor alle sessies in die database en vraagt over het algemeen om een moment zonder andere actieve verbindingen; plan het.

```tsql change admin
ALTER DATABASE Verkoop SET READ_COMMITTED_SNAPSHOT ON WITH ROLLBACK IMMEDIATE;
ALTER DATABASE Verkoop SET ALLOW_SNAPSHOT_ISOLATION ON;
```

Staat van de opties controleren:

```tsql safe
SELECT name, is_read_committed_snapshot_on, snapshot_isolation_state_desc
FROM sys.databases
WHERE name = 'Verkoop';
```

Snapshot gebruiken in een transactie:

```tsql change
SET TRANSACTION ISOLATION LEVEL SNAPSHOT;
BEGIN TRANSACTION;
  SELECT SUM(totaal) FROM orders;
COMMIT;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `SET SESSION TRANSACTION ISOLATION LEVEL` | MySQL; geldt voor alle volgende transacties in de sessie |
| `SET TRANSACTION ISOLATION LEVEL` | T-SQL; geldt tot het wordt gewijzigd of de sessie eindigt |
| `READ_COMMITTED_SNAPSHOT` | Databaseoptie: leesbewerkingen onder `READ COMMITTED` blokkeren schrijvers niet |
| `ALLOW_SNAPSHOT_ISOLATION` | Databaseoptie: staat `SNAPSHOT` toe |
| `WITH ROLLBACK IMMEDIATE` | Draait open transacties terug zodat de wijziging doorgaat; gebruik bewust |

## Voorbeeld

Transactie A leest een saldo (100). Transactie B wijzigt het saldo naar 80 en commit. Transactie A leest opnieuw: onder `READ COMMITTED` ziet A nu 80 (non-repeatable read); onder `REPEATABLE READ` of `SNAPSHOT` ziet A nog steeds 100.

## Verwachte uitvoer

Voorbeeld van de MySQL-controle:

```text output
+-------------------------+
| @@transaction_isolation |
+-------------------------+
| REPEATABLE-READ         |
+-------------------------+
```

## Veelvoorkomende fouten

- **`NOLOCK` als snelheidstruc.** De hint `WITH (NOLOCK)` is gelijk aan `READ UNCOMMITTED`: je kunt niet-gecommitte, dubbele of ontbrekende rijen lezen.
- **Aanname dat SQL Server snapshotgedrag heeft.** Standaard leest `READ COMMITTED` met locks; een rapportage kan dus wachten op een schrijver.
- **SNAPSHOT zonder optie.** `SET TRANSACTION ISOLATION LEVEL SNAPSHOT` faalt als `ALLOW_SNAPSHOT_ISOLATION` uit staat.
- **SERIALIZABLE als standaard.** Veel locks en een grotere kans op deadlocks.
- **Update-conflict onder SNAPSHOT.** Twee transacties die dezelfde rij wijzigen: de tweede krijgt een foutmelding en moet opnieuw proberen.

## Controle achteraf

- Controleer het niveau met de selectqueries hierboven.
- Test het gedrag met twee verbindingen naast elkaar (twee sessies, begin transactie, wijzig, lees).
- Meet blocking voor en na de wijziging.

## Waarschuwingen

> [!LET OP] Het inschakelen van RCSI in SQL Server verhoogt het gebruik van `tempdb` (versiebeheer) en wijzigt het gedrag van bestaande applicaties. Test eerst op een kopie.

> [!INFO] Isolatie en locking hangen samen met deadlocks; zie het artikel over locking voor het concept.

---
id: sql-constraints-check-unique-default
title: SQL-constraints: CHECK, UNIQUE, DEFAULT en NOT NULL (MySQL en SQL Server)
category: applicaties-databases
subcategory: SQL
description: Gegevensregels in de database afdwingen met CHECK, UNIQUE, DEFAULT en NOT NULL, inclusief de verschillen met NULL in unieke kolommen en de MySQL-versiegrens voor CHECK.
kind: reference
platform: MySQL 8.0.16+ / MariaDB 10.2.1+, SQL Server
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL]
tags: [constraint, check, unique, default, not null, alter table add constraint, drop constraint, gegevensintegriteit, data integrity, unieke index, filtered index, check constraint mysql, df constraint]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-create-alter-drop, sql-insert-update-delete, sql-foreign-key-on-delete-cascade, sql-null-gedrag-per-dbms]
status: general
errorcodes: [Msg 547, Msg 2627, ER_CHECK_CONSTRAINT_VIOLATED, ER_DUP_ENTRY]
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een constraint is een regel die de database zelf afdwingt, onafhankelijk van de applicatie. Zo kan geen enkele client ongeldige gegevens opslaan. Dit artikel behandelt `NOT NULL`, `UNIQUE`, `DEFAULT` en `CHECK`. Primaire en vreemde sleutels staan in aparte artikelen.

## Wanneer gebruik je dit?

- Je wilt voorkomen dat negatieve aantallen of onmogelijke datums worden opgeslagen.
- Een e-mailadres of artikelnummer mag maar een keer voorkomen.
- Een kolom moet een standaardwaarde krijgen als niemand er een opgeeft.

## Overzicht

| Constraint | Doel |
|---|---|
| `NOT NULL` | Kolom mag niet leeg zijn |
| `UNIQUE` | Elke waarde (of combinatie) mag een keer voorkomen |
| `DEFAULT` | Waarde die wordt ingevuld als bij `INSERT` niets is opgegeven |
| `CHECK` | Een voorwaarde waaraan elke rij moet voldoen |

## Commando's

MySQL/MariaDB: constraints bij het aanmaken van de tabel.

```mysql change
CREATE TABLE producten (
  product_id INT AUTO_INCREMENT PRIMARY KEY,
  artikelnr  VARCHAR(20)   NOT NULL,
  naam       VARCHAR(100)  NOT NULL,
  prijs      DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  voorraad   INT           NOT NULL DEFAULT 0,
  CONSTRAINT uq_producten_artikelnr UNIQUE (artikelnr),
  CONSTRAINT ck_producten_prijs     CHECK (prijs >= 0),
  CONSTRAINT ck_producten_voorraad  CHECK (voorraad >= 0)
);
```

SQL Server: dezelfde tabel in T-SQL. Een `DEFAULT` krijgt hier ook een eigen naam, wat later wijzigen en verwijderen vereenvoudigt.

```tsql change
CREATE TABLE producten (
  product_id INT IDENTITY(1,1) PRIMARY KEY,
  artikelnr  NVARCHAR(20)  NOT NULL,
  naam       NVARCHAR(100) NOT NULL,
  prijs      DECIMAL(10,2) NOT NULL CONSTRAINT df_producten_prijs DEFAULT 0,
  voorraad   INT           NOT NULL CONSTRAINT df_producten_voorraad DEFAULT 0,
  CONSTRAINT uq_producten_artikelnr UNIQUE (artikelnr),
  CONSTRAINT ck_producten_prijs     CHECK (prijs >= 0),
  CONSTRAINT ck_producten_voorraad  CHECK (voorraad >= 0)
);
```

Een constraint achteraf toevoegen (let op: bestaande rijen worden gecontroleerd en de opdracht mislukt als een rij niet voldoet).

```sql change
ALTER TABLE producten
  ADD CONSTRAINT ck_producten_naam CHECK (CHAR_LENGTH(naam) > 0);
```

Opmerking: `CHAR_LENGTH` werkt in MySQL; in T-SQL gebruik je `LEN(naam)`.

Een constraint verwijderen (MySQL 8.0.19+ en MariaDB; naam is nodig):

```mysql danger
ALTER TABLE producten DROP CONSTRAINT ck_producten_naam;
```

```tsql danger
ALTER TABLE producten DROP CONSTRAINT ck_producten_naam;
```

Een default achteraf wijzigen:

```mysql change
ALTER TABLE producten ALTER COLUMN voorraad SET DEFAULT 5;
```

```tsql change
ALTER TABLE producten DROP CONSTRAINT df_producten_voorraad;
ALTER TABLE producten ADD CONSTRAINT df_producten_voorraad DEFAULT 5 FOR voorraad;
```

Overzicht van de constraints (alleen lezen):

```mysql safe
SELECT constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_schema = DATABASE() AND table_name = 'producten';
```

```tsql safe
SELECT name, type_desc FROM sys.objects
WHERE parent_object_id = OBJECT_ID('producten') AND type IN ('C','D','UQ','PK');
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `CONSTRAINT naam` | Eigen naam; zonder naam krijgt T-SQL een gegenereerde naam met een nummer |
| `UNIQUE (a, b)` | Combinatie van kolommen moet uniek zijn |
| `DEFAULT waarde` | Waarde bij weglaten; ook `CURRENT_TIMESTAMP` (MySQL) of `GETDATE()` (T-SQL) |
| `CHECK (voorwaarde)` | Voorwaarde moet waar of onbekend (`NULL`) zijn; een `NULL` voldoet dus aan een `CHECK` |

## Voorbeeld

`INSERT INTO producten (artikelnr, naam, prijs) VALUES ('A-100', 'Muis', -5);` voldoet niet aan `ck_producten_prijs` en wordt geweigerd. `INSERT ... ('A-100', 'Toetsenbord')` zonder prijs krijgt prijs 0.00.

## Verwachte uitvoer

Voorbeeld van foutmeldingen (tekst kan per versie iets verschillen):

```text output
MySQL:      ERROR 3819 (HY000): Check constraint 'ck_producten_prijs' is violated.
SQL Server: Msg 547, Level 16: The INSERT statement conflicted with the CHECK constraint "ck_producten_prijs".
MySQL dubbel:      ERROR 1062 (23000): Duplicate entry 'A-100' for key 'producten.uq_producten_artikelnr'
SQL Server dubbel: Msg 2627, Level 14: Violation of UNIQUE KEY constraint 'uq_producten_artikelnr'.
```

## Veelvoorkomende fouten

- **CHECK in oude MySQL.** Voor MySQL 8.0.16 en MariaDB 10.2.1 werd een `CHECK` wel geaccepteerd maar niet afgedwongen. Controleer de versie.
- **UNIQUE en NULL.** MySQL staat meerdere `NULL`-waarden in een unieke kolom toe. SQL Server staat er in een `UNIQUE`-constraint maar een toe; wil je meerdere `NULL`'s, gebruik dan een gefilterde unieke index (`CREATE UNIQUE INDEX ... WHERE kolom IS NOT NULL`).
- **ALTER TABLE ADD CONSTRAINT mislukt** omdat bestaande rijen de regel schenden. Zoek en corrigeer die rijen eerst.
- **DEFAULT overschreven door NULL.** Een expliciete `NULL` in de `INSERT` omzeilt een `DEFAULT`; een `NOT NULL`-constraint vangt dat op.
- **Naamloze constraints.** In SQL Server kun je een gegenereerde naam moeilijk scripten tussen omgevingen; geef constraints een naam.

## Controle achteraf

- Probeer bewust een ongeldige `INSERT` op een testtabel; de fout moet verschijnen.
- Toets bestaande data vooraf met een `SELECT` op de omgekeerde voorwaarde.
- Controleer de constraints met de `information_schema`- of `sys`-query hierboven.

## Waarschuwingen

> [!LET OP] Een constraint toevoegen aan een grote tabel kan lang duren en locks vasthouden. Plan het buiten piekuren en test eerst.

> [!TIP] Zet de regel in de database en ook in de applicatie: de applicatie geeft een vriendelijke melding, de database waarborgt de integriteit.

---
id: sql-foreign-key-on-delete-cascade
title: Foreign keys en ON DELETE/ON UPDATE: CASCADE, SET NULL en RESTRICT
category: applicaties-databases
subcategory: SQL
description: Hoe een vreemde sleutel verwijderen en wijzigen in de bovenliggende tabel afhandelt met CASCADE, SET NULL, RESTRICT en NO ACTION, met de verschillen tussen MySQL/InnoDB en SQL Server.
kind: reference
platform: MySQL / MariaDB (InnoDB), SQL Server
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL, InnoDB]
tags: [foreign key, vreemde sleutel, on delete cascade, on update cascade, set null, restrict, no action, referentiele integriteit, referential integrity, orphan rows, weesrijen, msg 547, error 1451, multiple cascade paths, msg 1785]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-create-alter-drop, sql-constraints-check-unique-default, database-normalisatie, sql-insert-update-delete]
status: general
errorcodes: [1451, 1452, Msg 547, Msg 1785]
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een foreign key (vreemde sleutel) dwingt af dat een verwijzing naar een bestaande rij wijst. Het onderdeel `ON DELETE` bepaalt wat er gebeurt als de bovenliggende rij (bijvoorbeeld een klant) wordt verwijderd terwijl er onderliggende rijen (orders) zijn.

## Wanneer gebruik je dit?

- Je ontwerpt een nieuw schema en kiest het gedrag bij verwijderen.
- Een `DELETE` geeft een foutmelding dat er nog verwijzingen zijn.
- Je wilt weesrijen (orders zonder klant) voorkomen.

## Opties

| Optie | Gedrag bij verwijderen of wijzigen van de bovenliggende rij |
|---|---|
| `NO ACTION` | Weigert als er onderliggende rijen zijn (standaard in SQL Server; in MySQL gelijk aan `RESTRICT`) |
| `RESTRICT` | Weigert direct; in MySQL en PostgreSQL beschikbaar, niet in SQL Server |
| `CASCADE` | Verwijdert of wijzigt de onderliggende rijen automatisch mee |
| `SET NULL` | Zet de verwijzende kolom op `NULL` (kolom moet `NULL` toestaan) |
| `SET DEFAULT` | Zet de kolom op zijn `DEFAULT`; in SQL Server beschikbaar, door InnoDB niet ondersteund |

## Commando's

MySQL/MariaDB: een klant met orders mag niet worden verwijderd (`RESTRICT`), maar bij het verwijderen van een order verdwijnen de bijbehorende orderregels automatisch mee (`CASCADE`).

```mysql change
CREATE TABLE klanten (
  klant_id INT AUTO_INCREMENT PRIMARY KEY,
  naam     VARCHAR(80) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE orders (
  order_id INT AUTO_INCREMENT PRIMARY KEY,
  klant_id INT NOT NULL,
  CONSTRAINT fk_orders_klant FOREIGN KEY (klant_id)
    REFERENCES klanten (klant_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE orderregels (
  regel_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  aantal   INT NOT NULL,
  CONSTRAINT fk_regels_order FOREIGN KEY (order_id)
    REFERENCES orders (order_id)
    ON DELETE CASCADE
) ENGINE=InnoDB;
```

SQL Server: dezelfde constraint toegevoegd aan een bestaande tabel.

```tsql change
ALTER TABLE orderregels
  ADD CONSTRAINT fk_regels_order FOREIGN KEY (order_id)
  REFERENCES orders (order_id)
  ON DELETE CASCADE;
```

Optioneel verwijzen met `SET NULL` (bijvoorbeeld een medewerker die vertrekt, maar zijn tickets blijven staan):

```sql change
ALTER TABLE tickets
  ADD CONSTRAINT fk_tickets_medewerker FOREIGN KEY (medewerker_id)
  REFERENCES medewerkers (medewerker_id)
  ON DELETE SET NULL;
```

Vooraf controleren welke onderliggende rijen aan een bovenliggende rij hangen:

```sql safe
SELECT COUNT(*) AS aantal_orders
FROM orders
WHERE klant_id = 42;
```

Weesrijen zoeken voordat je een constraint toevoegt:

```sql safe
SELECT o.order_id
FROM orders o
LEFT JOIN klanten k ON k.klant_id = o.klant_id
WHERE k.klant_id IS NULL;
```

Een klant verwijderen (met `CASCADE` verdwijnt ook alle onderliggende data; test eerst):

```sql danger
DELETE FROM klanten WHERE klant_id = 42;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `REFERENCES tabel (kolom)` | Doeltabel en -kolom; die kolom moet een primaire of unieke sleutel zijn |
| `ON DELETE ...` | Gedrag bij verwijderen van de bovenliggende rij |
| `ON UPDATE ...` | Gedrag bij wijzigen van de sleutelwaarde |
| `ENGINE=InnoDB` | In MySQL werken foreign keys alleen met InnoDB (MyISAM negeert ze) |

## Voorbeeld

Klant 42 heeft 3 orders met elk 5 orderregels. Met `ON DELETE RESTRICT` op de ordertabel weigert `DELETE FROM klanten WHERE klant_id = 42`. Verwijder je een order (`DELETE FROM orders WHERE order_id = 7`), dan verdwijnen de 5 regels van die order mee dankzij `CASCADE`.

## Verwachte uitvoer

Voorbeeld van foutmeldingen bij schending:

```text output
MySQL:      ERROR 1451 (23000): Cannot delete or update a parent row: a foreign key constraint fails
MySQL:      ERROR 1452 (23000): Cannot add or update a child row: a foreign key constraint fails
SQL Server: Msg 547, Level 16: The DELETE statement conflicted with the REFERENCE constraint "fk_orders_klant".
```

## Veelvoorkomende fouten

- **Kolomtypen komen niet overeen.** In MySQL moeten de verwijzende en de verwezen kolom hetzelfde type en dezelfde tekenset hebben (INT en BIGINT, of verschillende collation, geeft een foutmelding bij het aanmaken).
- **Meerdere cascade-paden in SQL Server.** Als twee cascade-paden naar dezelfde tabel leiden, weigert SQL Server de constraint (Msg 1785, "may cause cycles or multiple cascade paths"). Gebruik `NO ACTION` en regel het verwijderen in een procedure of trigger.
- **Onbedoelde cascade.** `ON DELETE CASCADE` over meerdere niveaus kan met een enkele `DELETE` duizenden rijen verwijderen.
- **Index op de verwijzende kolom ontbreekt.** SQL Server maakt dat niet automatisch; zonder index is verwijderen in de bovenliggende tabel traag.
- **MyISAM.** Foreign keys in MyISAM-tabellen worden stilzwijgend genegeerd.

## Controle achteraf

- Voer een testverwijdering uit in een transactie en rol terug (`ROLLBACK`).
- Controleer de definities in `information_schema.referential_constraints` (MySQL) of `sys.foreign_keys` (SQL Server).
- Controleer dat er geen weesrijen bestaan met de `LEFT JOIN`-query.

## Waarschuwingen

> [!GEVAAR] `ON DELETE CASCADE` ruimt bij een verwijdering stilletjes alle afhankelijke data op. Zet een back-up of testomgeving klaar voor je een bovenliggende rij verwijdert.

> [!TIP] Overweeg bij belangrijke gegevens (klanten, facturen) een statuskolom (`actief`) in plaats van daadwerkelijk te verwijderen.

---
id: sql-upsert-merge-per-dbms
title: Upsert: INSERT ... ON DUPLICATE KEY UPDATE (MySQL) en MERGE (SQL Server)
category: applicaties-databases
subcategory: SQL
description: Een rij invoegen of bijwerken als hij al bestaat in een opdracht, met ON DUPLICATE KEY UPDATE in MySQL/MariaDB, MERGE in SQL Server en ON CONFLICT in PostgreSQL, en de valkuilen per variant.
kind: reference
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL]
tags: [upsert, merge, on duplicate key update, on conflict, replace into, insert or update, synchroniseren, holdlock, unique key, idempotent, import, bijwerken of invoegen]
wp: [P2-K1-W3, P2-K1-W2]
related: [sql-insert-update-delete, sql-constraints-check-unique-default, database-import-export-csv-bulk, sql-transacties-indexen]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een **upsert** (update + insert) voegt een rij in als hij nog niet bestaat en werkt hem bij als hij er al is. Dat is nodig bij imports en synchronisaties die opnieuw kunnen draaien zonder dubbele rijen of fouten. De syntaxis verschilt sterk per DBMS.

## Wanneer gebruik je dit?

- Een nachtelijke import laadt een bestand met nieuwe en gewijzigde producten.
- Een applicatie slaat een instelling op, ongeacht of die al bestaat.
- Je wilt een scriptstap idempotent maken (veilig opnieuw uit te voeren).

## Commando's

MySQL/MariaDB: de tabel moet een `PRIMARY KEY` of `UNIQUE`-index op de sleutelkolom hebben. Bij een dubbele sleutel wordt het `UPDATE`-deel uitgevoerd.

```mysql change
INSERT INTO producten (artikelnr, naam, prijs)
VALUES ('A-100', 'Muis', 19.95)
ON DUPLICATE KEY UPDATE
  naam  = VALUES(naam),
  prijs = VALUES(prijs);
```

In MySQL 8.0.19 en nieuwer is `VALUES()` in dit gebruik verouderd; je kunt een alias gebruiken:

```mysql change
INSERT INTO producten (artikelnr, naam, prijs)
VALUES ('A-100', 'Muis', 19.95) AS nieuw
ON DUPLICATE KEY UPDATE
  naam  = nieuw.naam,
  prijs = nieuw.prijs;
```

SQL Server: `MERGE` met een bron en een doel. Eindig de opdracht met een puntkomma.

```tsql change
MERGE producten WITH (HOLDLOCK) AS doel
USING (VALUES ('A-100', N'Muis', 19.95)) AS bron (artikelnr, naam, prijs)
   ON doel.artikelnr = bron.artikelnr
WHEN MATCHED THEN
  UPDATE SET naam = bron.naam, prijs = bron.prijs
WHEN NOT MATCHED BY TARGET THEN
  INSERT (artikelnr, naam, prijs) VALUES (bron.artikelnr, bron.naam, bron.prijs);
```

PostgreSQL: `ON CONFLICT`.

```sql change
INSERT INTO producten (artikelnr, naam, prijs)
VALUES ('A-100', 'Muis', 19.95)
ON CONFLICT (artikelnr)
DO UPDATE SET naam = EXCLUDED.naam, prijs = EXCLUDED.prijs;
```

SQL Server zonder `MERGE`: eerst bijwerken, dan invoegen als niets is bijgewerkt (eenvoudiger te begrijpen en te debuggen).

```tsql change
BEGIN TRANSACTION;
  UPDATE producten WITH (UPDLOCK, SERIALIZABLE)
  SET naam = N'Muis', prijs = 19.95
  WHERE artikelnr = 'A-100';

  IF @@ROWCOUNT = 0
    INSERT INTO producten (artikelnr, naam, prijs)
    VALUES ('A-100', N'Muis', 19.95);
COMMIT;
```

Een `MERGE` met `WHEN NOT MATCHED BY SOURCE THEN DELETE` verwijdert rijen die in de bron ontbreken. Dat is destructief:

```tsql danger
MERGE producten AS doel
USING producten_import AS bron ON doel.artikelnr = bron.artikelnr
WHEN MATCHED THEN UPDATE SET prijs = bron.prijs
WHEN NOT MATCHED BY SOURCE THEN DELETE;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `ON DUPLICATE KEY UPDATE` | MySQL; vereist een primaire of unieke sleutel om de duplicaten te herkennen |
| `MERGE ... USING ... ON` | T-SQL; koppelt bron en doel |
| `WHEN MATCHED` / `WHEN NOT MATCHED` | Acties voor bestaande en nieuwe rijen |
| `HOLDLOCK` | Zorgt voor serializable-gedrag zodat gelijktijdige upserts elkaar niet laten botsen |
| `REPLACE INTO` | MySQL; verwijdert de oude rij en voegt een nieuwe in (verandert dus ook `AUTO_INCREMENT`-waarden en triggert `DELETE`-gedrag) |

## Voorbeeld

De tabel bevat A-100 (prijs 24.95). Het uitvoeren van de upsert met prijs 19.95 wijzigt de rij; voor een nieuw artikelnummer A-200 wordt een rij toegevoegd.

## Verwachte uitvoer

MySQL meldt bij `ON DUPLICATE KEY UPDATE` het aantal geraakte rijen met een eigen telling (1 = ingevoegd, 2 = bijgewerkt):

```text output
Query OK, 2 rows affected (0.01 sec)
```

## Veelvoorkomende fouten

- **Geen unieke sleutel.** Zonder `UNIQUE`-index op `artikelnr` voegt MySQL gewoon een tweede rij in.
- **MERGE zonder HOLDLOCK.** Bij gelijktijdige sessies kan een duplicate-key-fout optreden.
- **Dubbele bronrijen.** In T-SQL geeft een bron met twee rijen voor dezelfde sleutel een foutmelding dat `MERGE` een doelrij niet meer dan een keer mag bijwerken.
- **`REPLACE INTO` als upsert.** Verwijdert de rij eerst; vreemde sleutels, triggers en kolommen die je niet vermeldt (die op `DEFAULT` terugvallen) kunnen daardoor onverwacht verdwijnen.
- **Vergeten puntkomma na MERGE.** T-SQL vereist die.

## Controle achteraf

- Tel de rijen voor en na (`COUNT(*)`) en vergelijk met het verwachte aantal nieuwe rijen.
- Draai de upsert een tweede keer: de uitkomst en het aantal rijen moeten gelijk blijven.
- Controleer een steekproef van de bijgewerkte waarden.

## Waarschuwingen

> [!LET OP] `MERGE` in SQL Server heeft een reeks bekende bugs en randgevallen. Voor eenvoudige upserts verdient de combinatie `UPDATE` plus `INSERT` in een transactie vaak de voorkeur; gebruik `MERGE` alleen met `HOLDLOCK` en test grondig.

---
id: sql-delete-truncate-drop-verschillen
title: DELETE, TRUNCATE en DROP: verschillen, rollback en identity-teller
category: applicaties-databases
subcategory: SQL
description: Het verschil tussen DELETE, TRUNCATE TABLE en DROP TABLE in MySQL/MariaDB en SQL Server, met effect op rollback, auto-increment/identity, triggers en foreign keys.
kind: reference
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL]
tags: [delete, truncate, truncate table, drop table, rollback, identity, auto_increment, reseed, ddl, dml, foreign key, tabel leegmaken, verwijderen, cannot truncate, bulk delete, batch delete]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-insert-update-delete, sql-create-alter-drop, sql-foreign-key-on-delete-cascade, sql-backup-restore]
status: general
errorcodes: [1701, Msg 4712]
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Drie opdrachten maken een tabel leeg of weg, maar ze gedragen zich verschillend. Het verkeerde kiezen kost tijd of data.

| Opdracht | Wat het doet |
|---|---|
| `DELETE FROM t [WHERE ...]` | Verwijdert rijen, een voor een gelogd; met `WHERE` selectief |
| `TRUNCATE TABLE t` | Leegt de hele tabel snel; geen `WHERE`; zet de teller terug |
| `DROP TABLE t` | Verwijdert tabel zelf: structuur, indexen en gegevens |

## Wanneer gebruik je dit?

- Een testtabel moet snel leeg zonder de structuur te verliezen.
- Je wilt oude rijen verwijderen en de rest laten staan.
- Je wilt een tabel helemaal opruimen.

## Vergelijking

| Eigenschap | `DELETE` | `TRUNCATE` | `DROP` |
|---|---|---|---|
| Met `WHERE` | Ja | Nee | Nee |
| Snelheid bij veel rijen | Traag | Snel | Snel |
| Teller (identity/auto_increment) terugzetten | Nee | Ja | Tabel weg |
| Triggers voor `DELETE` afgevuurd | Ja | Nee | Nee |
| Terugdraaien met `ROLLBACK` | Ja | MySQL: nee (impliciete commit); SQL Server: ja binnen een transactie | MySQL: nee; SQL Server: ja binnen een transactie |
| Toegestaan bij verwijzende foreign keys | Ja, mits geen kind-rijen blijven | Nee | Nee (eerst constraint of kindtabel weg) |

## Commando's

Selectief verwijderen. Controleer eerst met een `SELECT` met dezelfde `WHERE`:

```sql safe
SELECT COUNT(*) FROM logregels WHERE aangemaakt < '2025-01-01';
```

```sql danger
DELETE FROM logregels WHERE aangemaakt < '2025-01-01';
```

Grote verwijdering in batches (T-SQL) om de transactielog en locks beheersbaar te houden:

```tsql danger
WHILE 1 = 1
BEGIN
  DELETE TOP (10000) FROM logregels WHERE aangemaakt < '2025-01-01';
  IF @@ROWCOUNT = 0 BREAK;
END
```

Dezelfde batchgedachte in MySQL:

```mysql danger
DELETE FROM logregels WHERE aangemaakt < '2025-01-01' LIMIT 10000;
```

Herhaal de MySQL-opdracht tot er 0 rijen worden verwijderd.

Tabel leegmaken:

```sql danger
TRUNCATE TABLE testgegevens;
```

Tabel verwijderen:

```sql danger
DROP TABLE testgegevens;
```

Veiligere variant die geen fout geeft als de tabel niet bestaat:

```sql danger
DROP TABLE IF EXISTS testgegevens;
```

Teller handmatig terugzetten na een `DELETE` zonder `TRUNCATE`:

```tsql danger
DBCC CHECKIDENT ('testgegevens', RESEED, 0);
```

```mysql danger
ALTER TABLE testgegevens AUTO_INCREMENT = 1;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `TOP (n)` / `LIMIT n` | Beperkt het aantal rijen per `DELETE`-ronde |
| `RESEED` | T-SQL; zet de volgende identity-waarde |
| `IF EXISTS` | Voorkomt een foutmelding bij een ontbrekende tabel (T-SQL vanaf SQL Server 2016) |

## Voorbeeld

Een tabel met 5 miljoen logregels moet worden leeggemaakt. `DELETE FROM logregels` loopt minuten tot uren en vult de transactielog; `TRUNCATE TABLE logregels` is vrijwel direct klaar.

## Verwachte uitvoer

Voorbeeld van de foutmeldingen als een tabel door een foreign key wordt verwezen:

```text output
MySQL:      ERROR 1701 (42000): Cannot truncate a table referenced in a foreign key constraint
SQL Server: Msg 4712, Level 16: Cannot truncate table 'klanten' because it is being referenced by a FOREIGN KEY constraint.
```

## Veelvoorkomende fouten

- **`DELETE` zonder `WHERE`.** Verwijdert alle rijen. Controleer altijd met `SELECT` en voer uit in een transactie.
- **Aanname dat `TRUNCATE` terug te draaien is in MySQL.** Dat is niet zo (impliciete commit).
- **Teller loopt door.** Na `DELETE` gaat het volgende id niet terug naar 1; ook rollbacks laten gaten achter.
- **Rechten.** `TRUNCATE` en `DROP` vragen meer rechten dan `DELETE` (in MySQL de rechten `DROP` en in SQL Server minstens `ALTER` op de tabel).

## Controle achteraf

- Controleer het aantal rijen met `SELECT COUNT(*)`.
- Controleer dat afhankelijke tabellen geen weesrijen hebben.
- Zet de back-upstatus vooraf vast (zie het back-up-artikel).

## Waarschuwingen

> [!GEVAAR] `TRUNCATE` en `DROP` in MySQL zijn niet terug te draaien. Zonder back-up is de data weg. Controleer altijd welke database en welke tabel actief zijn voor je ze uitvoert.

---
id: sql-sargable-queries-indexgebruik
title: Sargable queries: waarom een functie op een kolom je index uitschakelt
category: applicaties-databases
subcategory: SQL
description: Hoe je WHERE-voorwaarden zo schrijft dat de database een index kan gebruiken (sargable), met herschrijfvoorbeelden voor datums, LIKE, functies en impliciete conversies in MySQL en SQL Server.
kind: troubleshooting
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL]
tags: [sargable, sarg, index seek, index scan, full table scan, functie op kolom, year(), like wildcard, impliciete conversie, implicit conversion, query herschrijven, bereik, range, optimalisatie, trage query]
wp: [P2-K1-W3, P2-K1-W2]
related: [sql-explain-query-performance, sql-indexen-verdiepend-ontwerp-onderhoud, sql-string-datumfuncties-per-dbms, sql-query-optimalisatie-checklist]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een voorwaarde is **sargable** (Search ARGument ABLE) als de database er een index voor kan gebruiken om direct naar de juiste rijen te springen (index seek). Doe je een berekening of functie op de kolom zelf, dan moet de database elke rij langslopen (scan). Een index op de kolom helpt dan niet.

## Wanneer gebruik je dit?

- Een query is traag terwijl er een index op de gefilterde kolom staat.
- Het plan toont een tabelscan of indexscan in plaats van een seek.
- Je herschrijft een rapportage met `YEAR(datum) = 2026` of `LIKE '%abc'`.

## Herschrijfpatronen

| Niet sargable | Sargable herschrijving |
|---|---|
| `WHERE YEAR(besteld_op) = 2026` | `WHERE besteld_op >= '2026-01-01' AND besteld_op < '2027-01-01'` |
| `WHERE besteld_op + 7 > NOW()` (rekenen op kolom) | `WHERE besteld_op > NOW() - INTERVAL 7 DAY` (MySQL) |
| `WHERE UPPER(naam) = 'JANSEN'` | Vergelijk zonder functie; een case-insensitive collation doet het werk |
| `WHERE LEFT(postcode, 4) = '1234'` | `WHERE postcode LIKE '1234%'` |
| `WHERE naam LIKE '%sen'` | Geen indexgebruik mogelijk (begint met jokerteken); overweeg full-text of een andere opzet |
| `WHERE totaal * 1.21 > 100` | `WHERE totaal > 100 / 1.21` |

## Commando's

Voor: niet-sargable datumfilter.

```sql safe
SELECT COUNT(*) FROM orders WHERE YEAR(besteld_op) = 2026;
```

Na: een bereik op de kale kolom (werkt in MySQL en T-SQL).

```sql safe
SELECT COUNT(*) FROM orders
WHERE besteld_op >= '2026-01-01' AND besteld_op < '2027-01-01';
```

Een dag selecteren uit een kolom met datum en tijd. Gebruik een halfopen bereik:

```tsql safe
SELECT order_id FROM orders
WHERE besteld_op >= '2026-12-01' AND besteld_op < '2026-12-02';
```

Voorloopteken en begin van een tekst:

```sql safe
SELECT klant_id, naam FROM klanten WHERE naam LIKE 'Jans%';
```

Impliciete conversie in SQL Server: een `VARCHAR`-kolom vergeleken met een `NVARCHAR`-parameter dwingt vaak een conversie af op de kolom. Zorg dat parameters hetzelfde type hebben als de kolom.

```tsql safe
DECLARE @artikelnr VARCHAR(20) = 'A-100';
SELECT product_id FROM producten WHERE artikelnr = @artikelnr;
```

Plan bekijken (MySQL):

```mysql safe
EXPLAIN SELECT COUNT(*) FROM orders
WHERE besteld_op >= '2026-01-01' AND besteld_op < '2027-01-01';
```

Plan en I/O bekijken (SQL Server):

```tsql safe
SET STATISTICS IO ON;
SELECT COUNT(*) FROM orders
WHERE besteld_op >= '2026-01-01' AND besteld_op < '2027-01-01';
SET STATISTICS IO OFF;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| Halfopen bereik `>= a AND < b` | Vermijdt problemen met tijdstippen binnen de laatste dag |
| `LIKE 'tekst%'` | Mag een index gebruiken; `LIKE '%tekst'` niet |
| Parametertype | Moet overeenkomen met het kolomtype om impliciete conversie te voorkomen |

## Voorbeeld

Een tabel met 10 miljoen orders heeft een index op `besteld_op`. `WHERE YEAR(besteld_op) = 2026` scant alle 10 miljoen rijen; het bereikfilter springt via de index naar het begin van 2026 en leest alleen die rijen.

## Verwachte uitvoer

Voorbeeld van een verschil in het MySQL-plan (kolom type en rows; waarden zijn illustratief):

```text output
Niet sargable: type=ALL    key=NULL          rows=9950000
Sargable:      type=range  key=idx_besteld   rows=1210000
```

## Veelvoorkomende fouten

- **Index aangemaakt, maar niet gebruikt.** De oorzaak is vaak een functie of conversie op de kolom, niet een ontbrekende index.
- **`BETWEEN` op datums met tijd.** `BETWEEN '2026-12-01' AND '2026-12-31'` mist alles na middernacht op de 31e; gebruik `< '2027-01-01'`.
- **Impliciete conversie.** Een tekst vergelijken met een getal laat de database de kolom converteren; types gelijk maken.
- **Een zeer lage selectiviteit.** Als de voorwaarde 60 procent van de rijen raakt, kiest de optimizer terecht voor een scan.
- **`OR` over meerdere kolommen** kan indexgebruik verhinderen; onderzoek met het plan of een `UNION ALL` helpt.

## Controle achteraf

- Vergelijk plan en duur voor en na de herschrijving.
- Controleer dat de uitkomst identiek is (aantal rijen, som).
- Meet met een realistische hoeveelheid data; op een kleine tabel kiest de optimizer altijd een scan.

## Waarschuwingen

> [!TIP] Staat de functie noodzakelijk op de kolom (bijvoorbeeld `UPPER`), overweeg dan een berekende kolom met een index (zie het artikel over generated columns) in plaats van de query te laten zoals hij is.

---
id: sql-query-optimalisatie-checklist
title: Checklist voor het optimaliseren van een trage SQL-query
category: applicaties-databases
subcategory: SQL
description: Een vaste volgorde van controles voor trage queries: meten, plan lezen, index en sargability controleren, joins en selectie beperken, statistieken verversen en pas dan herschrijven, voor MySQL/MariaDB en SQL Server.
kind: procedure
platform: MySQL / MariaDB, SQL Server
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL]
tags: [query optimalisatie, trage query, performance, checklist, explain, uitvoeringsplan, statistieken, index, select *, n+1, query tuning, prestaties, slow query, update statistics, analyze table]
wp: [P2-K1-W3, P2-K1-W2, B1-K3-W2]
related: [sql-explain-query-performance, sql-sargable-queries-indexgebruik, sql-indexen-verdiepend-ontwerp-onderhoud, mysql-slow-query-pt-query-digest-optimalisatie, sql-server-query-store-regressieonderzoek, sql-server-set-statistics-uitvoeringsplan]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een vaste werkwijze voorkomt dat je gokt. Werk de stappen in volgorde af en meet na elke wijziging. Dit artikel is de rode draad; de details staan in de verwante artikelen.

## Wanneer gebruik je dit?

- Een rapport of schermpagina is traag.
- Een query die eerst snel was, is ineens traag.
- Je krijgt een tip als "voeg een index toe" en wilt weten of dat de oorzaak is.

## Procedure

1. **Meet eerst.** Noteer de duur en het aantal gelezen rijen of pagina's. Zonder nulmeting weet je niet of een wijziging helpt.
2. **Is het deze query?** Controleer of het probleem echt in de query zit (blocking, ontbrekende resources, netwerk, applicatie die duizenden kleine queries doet).
3. **Lees het plan.** Kijk naar de duurste stap en naar het verschil tussen geschatte en werkelijke rijen.
4. **Controleer sargability.** Functies of conversies op gefilterde kolommen.
5. **Controleer indexen.** Staat er een geschikte index op de filter- en joinkolommen, in de juiste volgorde?
6. **Beperk de hoeveelheid data.** Alleen de benodigde kolommen en rijen ophalen.
7. **Verfris statistieken.** Verouderde statistieken leiden tot slechte plannen.
8. **Herschrijf pas daarna.** Subquery's, `OR`, `DISTINCT` en `NOT IN` onderzoeken.
9. **Meet opnieuw** en vergelijk met de nulmeting.

## Commando's

MySQL/MariaDB: plan en werkelijke uitvoering (de variant `EXPLAIN ANALYZE` bestaat in MySQL 8.0.18 en nieuwer; MariaDB heeft `ANALYZE` als sleutelwoord):

```mysql safe
EXPLAIN SELECT o.order_id, k.naam
FROM orders o JOIN klanten k ON k.klant_id = o.klant_id
WHERE o.besteld_op >= '2026-01-01';
```

```mysql safe
EXPLAIN ANALYZE SELECT o.order_id, k.naam
FROM orders o JOIN klanten k ON k.klant_id = o.klant_id
WHERE o.besteld_op >= '2026-01-01';
```

Indexen op een tabel bekijken:

```mysql safe
SHOW INDEX FROM orders;
```

Statistieken verversen (MySQL): wijzigt alleen indexstatistieken.

```mysql change
ANALYZE TABLE orders;
```

SQL Server: lees- en tijdstatistieken per query.

```tsql safe
SET STATISTICS IO ON;
SET STATISTICS TIME ON;
SELECT o.order_id, k.naam
FROM orders o JOIN klanten k ON k.klant_id = o.klant_id
WHERE o.besteld_op >= '2026-01-01';
SET STATISTICS IO OFF;
SET STATISTICS TIME OFF;
```

SQL Server: statistieken van een tabel bijwerken. Dit kan een plan veranderen en belast de server tijdelijk.

```tsql change
UPDATE STATISTICS dbo.orders;
```

Alleen benodigde kolommen ophalen in plaats van `SELECT *`:

```sql safe
SELECT order_id, besteld_op, totaal FROM orders WHERE klant_id = 42;
```

## Parameters

| Controle | Waar kijk je naar |
|---|---|
| MySQL `type` in `EXPLAIN` | `ALL` is een volledige tabelscan; `ref`, `range` en `const` zijn beter |
| MySQL `key` / `rows` | Gebruikte index en geschat aantal rijen |
| SQL Server `logical reads` | Aantal gelezen pagina's; het belangrijkste vergelijkingsgetal |
| Geschat versus werkelijk | Grote afwijking wijst op verouderde statistieken of een slechte schatting |

## Voorbeeld

Een orderoverzicht duurt 12 seconden. Het plan toont een scan op `orders` (9 miljoen rijen) door `WHERE YEAR(besteld_op) = 2026`. Na herschrijving naar een bereik en een index op `besteld_op` zakt de duur naar onder een seconde en daalt het aantal logical reads sterk.

## Verwachte uitvoer

Voorbeeld van de uitvoer van `SET STATISTICS IO` (waarden illustratief):

```text output
Table 'orders'. Scan count 1, logical reads 48210, physical reads 0, read-ahead reads 0.
```

## Veelvoorkomende fouten

- **Blind een index toevoegen.** Elke extra index vertraagt schrijfacties en kost ruimte; controleer eerst het plan.
- **Op een lege of kleine testdatabase meten.** Het plan kan daar anders zijn dan in productie.
- **`SELECT *` met brede tabellen** dwingt extra reads af en voorkomt covering indexes.
- **Optimalisatie van de verkeerde query.** Eerst de duurste query vinden (slow query log of Query Store).
- **Meerdere wijzigingen tegelijk.** Je weet dan niet welke hielp.
- **N+1-patroon in de applicatie.** Duizend kleine queries zijn trager dan een join; bekijk de applicatielaag.

## Controle achteraf

- Vergelijk de uitkomst van de herschreven query met de oorspronkelijke (zelfde rijen).
- Controleer duur en leesbewerkingen onder realistische omstandigheden.
- Controleer dat schrijfacties niet merkbaar trager zijn door een nieuwe index.

## Waarschuwingen

> [!LET OP] Wijzigingen aan indexen of statistieken in productie vragen om een onderhoudsvenster en een terugdraaiplan. Test op een kopie.

---
id: sql-server-set-statistics-uitvoeringsplan
title: SQL Server-queries meten met SET STATISTICS IO/TIME en het uitvoeringsplan
category: applicaties-databases
subcategory: SQL Server
description: Hoe je in SSMS en met T-SQL leesbewerkingen en CPU-tijd van een query meet (SET STATISTICS IO, TIME) en het geschatte en werkelijke uitvoeringsplan leest.
kind: procedure
platform: SQL Server, SSMS
difficulty: gevorderd
tech: [SQL Server, T-SQL, SSMS]
tags: [set statistics io, set statistics time, uitvoeringsplan, execution plan, actual execution plan, estimated plan, showplan, logical reads, scan count, index seek, index scan, key lookup, table scan, sargable, ssms, parameter sniffing]
wp: [P2-K1-W3, P2-K1-W2]
related: [sql-explain-query-performance, sql-query-optimalisatie-checklist, sql-sargable-queries-indexgebruik, sql-server-query-store-regressieonderzoek, sqlcmd-sql-server-beheer]
status: general
source: SQL Server documentatie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/ | unverified | niet live gecontroleerd
---
## Doel

In MySQL gebruik je `EXPLAIN`. In SQL Server meet je een query met `SET STATISTICS IO` en `SET STATISTICS TIME`, en bekijk je het **uitvoeringsplan**. Dit artikel laat zien hoe je het geschatte en het werkelijke plan opvraagt en welke operatoren op een probleem wijzen.

## Wanneer gebruik je dit?

- Een query is traag en je wilt weten waar de tijd naartoe gaat.
- Je wilt vergelijken of een herschreven query minder pagina's leest.
- Je ziet een `Key Lookup` of `Table Scan` en vraagt je af of dat erg is.

## Commando's

Meting aanzetten voor de sessie. Dit wijzigt alleen sessie-instellingen:

```tsql safe
SET STATISTICS IO ON;
SET STATISTICS TIME ON;
```

De query draaien:

```tsql safe
SELECT o.order_id, k.naam, o.totaal
FROM dbo.orders o
JOIN dbo.klanten k ON k.klant_id = o.klant_id
WHERE o.besteld_op >= '2026-11-01';
```

Metingen weer uitzetten:

```tsql safe
SET STATISTICS IO OFF;
SET STATISTICS TIME OFF;
```

Alleen het geschatte plan als XML, zonder de query uit te voeren:

```tsql safe
SET SHOWPLAN_XML ON;
GO
SELECT order_id FROM dbo.orders WHERE klant_id = 42;
GO
SET SHOWPLAN_XML OFF;
GO
```

Het werkelijke plan als XML (de query wordt wel uitgevoerd):

```tsql safe
SET STATISTICS XML ON;
SELECT order_id FROM dbo.orders WHERE klant_id = 42;
SET STATISTICS XML OFF;
```

In SSMS: gebruik de knoppen "Display Estimated Execution Plan" (voor het geschatte plan) en "Include Actual Execution Plan" (voor het werkelijke plan na uitvoeren).

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `scan count` | Hoe vaak een tabel of index is gescand of gezocht |
| `logical reads` | Pagina's gelezen uit het geheugen (belangrijkste vergelijkingsgetal) |
| `physical reads` | Pagina's van schijf gelezen |
| `CPU time` / `elapsed time` | Rekentijd en werkelijke duur in milliseconden |
| `SET SHOWPLAN_XML` | Geschat plan, geen uitvoering |
| `SET STATISTICS XML` | Werkelijk plan met echte aantallen |

## Operatoren in het plan

| Operator | Betekenis |
|---|---|
| Index Seek | Gericht opzoeken via een index; meestal goed |
| Index Scan | Hele index doorlopen |
| Table Scan / Clustered Index Scan | Hele tabel lezen |
| Key Lookup | Voor elke rij terug naar de tabel voor extra kolommen; duur bij veel rijen |
| Nested Loops / Hash Match / Merge Join | Joinmethoden |
| Sort | Sortering; kan veel geheugen of tempdb gebruiken |

## Voorbeeld

Een query geeft in de Messages-tab een regel per tabel. Daalt het aantal logical reads van 48.000 naar 300 na het toevoegen van een geschikte index, dan is de verbetering objectief aangetoond.

## Verwachte uitvoer

Voorbeeld van de Messages-tab (waarden illustratief):

```text output
Table 'orders'. Scan count 1, logical reads 48210, physical reads 0, read-ahead reads 0.
Table 'klanten'. Scan count 1, logical reads 14, physical reads 0, read-ahead reads 0.

 SQL Server Execution Times:
   CPU time = 312 ms,  elapsed time = 405 ms.
```

## Veelvoorkomende fouten

- **Alleen de duur vergelijken.** De duur schommelt door cache en belasting; vergelijk ook logical reads.
- **Geschat plan voor het werkelijke aangezien.** Het geschatte plan kan sterk afwijken van wat er echt gebeurt.
- **Parameter sniffing.** Een plan dat voor een parameterwaarde is gebouwd, kan voor een andere waarde slecht zijn; test met meerdere waarden.
- **Key Lookups negeren.** Bij weinig rijen prima; bij duizenden rijen is een covering index beter.
- **Geen toegang.** Het opvragen van een werkelijk plan vraagt meestal om de rechten `SHOWPLAN` of vergelijkbare; controleer rechten bij een foutmelding.

## Controle achteraf

- Draai dezelfde meting voor en na een wijziging en noteer de logical reads.
- Controleer dat het aantal rijen in het resultaat ongewijzigd is.
- Test met meerdere parameterwaarden bij parameterized queries.

## Waarschuwingen

> [!INFO] `SET STATISTICS ...` geldt alleen voor de huidige sessie en verdwijnt bij het sluiten van de verbinding. Het meten zelf wijzigt geen gegevens.

---
id: sql-surrogate-vs-natural-keys
title: Surrogate keys versus natural keys: welke primaire sleutel kies je
category: applicaties-databases
subcategory: Databaseontwerp
description: Het verschil tussen een door de database gegenereerde surrogaatsleutel (id) en een natuurlijke sleutel (BSN, artikelnummer, e-mail), met afwegingen, voorbeelden en aanbevelingen voor ontwerp.
kind: concept
platform: Algemeen (MySQL, SQL Server, PostgreSQL)
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL]
tags: [surrogate key, natural key, natuurlijke sleutel, primary key, primaire sleutel, kandidaatsleutel, composite key, samengestelde sleutel, identity, auto_increment, databaseontwerp, unieke index, business key]
wp: [P2-K1-W1, P2-K1-W3]
related: [database-normalisatie, database-normalisatie-uitgewerkt-voorbeeld, erd-entiteit-relatie-diagram-ontwerpen, sql-create-alter-drop, sql-guid-uuid-vs-identity-sequence]
status: general
source: Relationele databaseontwerp, algemene praktijk | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
---
## Doel

Elke tabel heeft een primaire sleutel (PK) die een rij uniek aanduidt. Je kiest tussen:

- **Natuurlijke sleutel:** een waarde uit de werkelijkheid die al uniek is (artikelnummer, kenteken, landcode).
- **Surrogaatsleutel:** een kunstmatig gegenereerd nummer zonder betekenis (`id`).

## Wanneer gebruik je dit?

- Je ontwerpt een nieuwe tabel en kiest de primaire sleutel.
- Je twijfelt of je een e-mailadres of een `id` als sleutel moet gebruiken.
- Je ziet foreign keys met samengestelde sleutels van vier kolommen.

## Vergelijking

| Eigenschap | Surrogaat (`id`) | Natuurlijk |
|---|---|---|
| Stabiliteit | Verandert nooit | Kan veranderen (naam, e-mail, nummer wordt hergebruikt) |
| Grootte | Klein (INT/BIGINT) | Vaak breder (tekst, meerdere kolommen) |
| Betekenis | Geen; leesbaar alleen via andere kolommen | Leesbaar zonder join |
| Foreign keys | Eenvoudig, een kolom | Breed of samengesteld |
| Dubbele gegevens voorkomen | Niet vanzelf; extra `UNIQUE` nodig | Ja, de sleutel zelf |
| Privacy | Geen persoonsgegevens in verwijzingen | Een BSN of e-mailadres in alle kindtabellen is risicovol |

## Aanbeveling

In bedrijfsapplicaties is de gangbare keuze: een surrogaat als primaire sleutel **en** een `UNIQUE`-constraint op de natuurlijke sleutel. Je krijgt dan de stabiliteit van een `id` en de duplicaatbeveiliging van de natuurlijke sleutel.

## Commando's

MySQL/MariaDB:

```mysql change
CREATE TABLE klanten (
  klant_id   INT AUTO_INCREMENT PRIMARY KEY,
  klantnr    VARCHAR(20)  NOT NULL,
  email      VARCHAR(190) NOT NULL,
  naam       VARCHAR(100) NOT NULL,
  CONSTRAINT uq_klanten_klantnr UNIQUE (klantnr),
  CONSTRAINT uq_klanten_email   UNIQUE (email)
);
```

SQL Server:

```tsql change
CREATE TABLE klanten (
  klant_id INT IDENTITY(1,1) PRIMARY KEY,
  klantnr  NVARCHAR(20)  NOT NULL,
  email    NVARCHAR(190) NOT NULL,
  naam     NVARCHAR(100) NOT NULL,
  CONSTRAINT uq_klanten_klantnr UNIQUE (klantnr),
  CONSTRAINT uq_klanten_email   UNIQUE (email)
);
```

Een situatie waar een natuurlijke of samengestelde sleutel juist past: een koppeltabel met twee verwijzingen.

```sql change
CREATE TABLE student_cursus (
  student_id INT NOT NULL,
  cursus_id  INT NOT NULL,
  PRIMARY KEY (student_id, cursus_id)
);
```

Duplicaten in een kandidaat-natuurlijke sleutel opsporen vooraf:

```sql safe
SELECT email, COUNT(*) AS aantal
FROM klanten
GROUP BY email
HAVING COUNT(*) > 1;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `AUTO_INCREMENT` / `IDENTITY(1,1)` | Genereert de surrogaatwaarde automatisch |
| `UNIQUE` | Houdt de natuurlijke sleutel uniek zonder hem tot primaire sleutel te maken |
| Samengestelde `PRIMARY KEY` | Combinatie van kolommen als sleutel (typisch voor koppeltabellen) |

## Voorbeeld

Een webshop gebruikt het e-mailadres als primaire sleutel. Een klant trouwt en wijzigt zijn e-mailadres: alle orders, facturen en tickets met een verwijzing naar het oude adres moeten mee. Met een `klant_id` als sleutel wijzig je het adres op een plek.

## Verwachte uitvoer

Voorbeeld van de duplicaatcontrole voor de unieke sleutel (geen rijen betekent veilig om `UNIQUE` toe te voegen):

```text output
email | aantal
(0 rows)
```

## Veelvoorkomende fouten

- **Een persoonsgegeven als sleutel.** BSN, e-mail of kenteken kunnen veranderen of hergebruikt worden en verspreiden zich door alle kindtabellen.
- **Surrogaat zonder unieke natuurlijke sleutel.** De tabel kan dan dubbele klanten met verschillende `id`'s bevatten.
- **Id's als betekenis gebruiken.** Een `id` is geen volgnummer zonder gaten; rollbacks en verwijderingen laten gaten achter.
- **Te brede sleutel.** Een lange tekstsleutel vergroot elke index en elke kindtabel.
- **INT te klein.** Een `INT` loopt bij ongeveer 2,1 miljard op; kies `BIGINT` voor tabellen die kunnen doorgroeien.

## Controle achteraf

- Controleer dat elke tabel een primaire sleutel heeft.
- Controleer dat de natuurlijke sleutel een `UNIQUE`-constraint heeft.
- Controleer of persoonsgegevens niet als verwijzing in kindtabellen staan.

## Waarschuwingen

> [!TIP] Maak een afweging per tabel. Referentietabellen met een stabiele code (landcode `NL`) mogen die code als primaire sleutel gebruiken.

---
id: sql-guid-uuid-vs-identity-sequence
title: GUID/UUID versus identity en AUTO_INCREMENT: sleutels genereren en sequences
category: applicaties-databases
subcategory: Databaseontwerp
description: Auto-nummering met IDENTITY, AUTO_INCREMENT en SEQUENCE tegenover GUID/UUID als sleutel, inclusief NEWID, NEWSEQUENTIALID, UUID_TO_BIN, LAST_INSERT_ID en SCOPE_IDENTITY.
kind: reference
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL]
tags: [guid, uuid, uniqueidentifier, newid, newsequentialid, identity, auto_increment, sequence, scope_identity, last_insert_id, identity_insert, uuid_to_bin, bin_to_uuid, sleutel genereren, fragmentatie, nummering, volgnummer]
wp: [P2-K1-W3, P2-K1-W1]
related: [sql-surrogate-vs-natural-keys, sql-create-alter-drop, sql-datatypes-vergelijking-dbms, sql-indexen-verdiepend-ontwerp-onderhoud]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Voor een surrogaatsleutel zijn er twee families: een oplopend getal dat de database uitdeelt, of een globaal uniek ID (GUID/UUID) dat ook buiten de database kan worden bedacht. Dit artikel toont de syntaxis en de afwegingen.

## Wanneer gebruik je dit?

- Je kiest het sleuteltype voor een nieuwe tabel.
- Je wilt na een `INSERT` het nieuwe id terugkrijgen.
- Meerdere systemen moeten id's aanmaken zonder botsingen (synchronisatie, microservices).

## Vergelijking

| Eigenschap | `INT`/`BIGINT` identity | GUID/UUID |
|---|---|---|
| Grootte | 4 of 8 bytes | 16 bytes (SQL Server `uniqueidentifier`, MySQL `BINARY(16)` of 36 tekens) |
| Volgorde | Oplopend | Willekeurig (tenzij sequentieel) |
| Index-effect | Nieuwe rijen achteraan; weinig fragmentatie | Willekeurige UUID's veroorzaken verspreide inserts en fragmentatie in een geclusterde index |
| Raadbaar in URL | Ja (volgnummers) | Nee |
| Aanmaken buiten de database | Niet mogelijk | Ja |

## Commando's

MySQL/MariaDB: `AUTO_INCREMENT` en het laatst gegenereerde id van deze verbinding.

```mysql change
CREATE TABLE bestellingen (
  bestelling_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  omschrijving  VARCHAR(100) NOT NULL
);
INSERT INTO bestellingen (omschrijving) VALUES ('Testorder');
```

```mysql safe
SELECT LAST_INSERT_ID();
```

SQL Server: `IDENTITY` en het id van de laatste insert binnen dezelfde scope.

```tsql change
CREATE TABLE bestellingen (
  bestelling_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  omschrijving  NVARCHAR(100) NOT NULL
);
INSERT INTO bestellingen (omschrijving) VALUES (N'Testorder');
```

```tsql safe
SELECT SCOPE_IDENTITY() AS nieuw_id;
```

Gebruik `SCOPE_IDENTITY()` in plaats van `@@IDENTITY`; die laatste kan door een trigger een id van een andere tabel teruggeven.

Handmatig een identitywaarde invoegen (bijvoorbeeld bij migratie). Dit wijzigt het gedrag voor de sessie:

```tsql change
SET IDENTITY_INSERT bestellingen ON;
INSERT INTO bestellingen (bestelling_id, omschrijving) VALUES (500, N'Gemigreerd');
SET IDENTITY_INSERT bestellingen OFF;
```

SQL Server: GUID als sleutel, met sequentiele waarde voor minder fragmentatie. `NEWSEQUENTIALID()` mag alleen in een `DEFAULT`-constraint.

```tsql change
CREATE TABLE documenten (
  document_id UNIQUEIDENTIFIER NOT NULL
    CONSTRAINT df_documenten_id DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
  titel NVARCHAR(100) NOT NULL
);
```

Een willekeurige GUID met `NEWID()`:

```tsql safe
SELECT NEWID() AS nieuwe_guid;
```

MySQL: UUID als `BINARY(16)`, met de swapvlag zodat de tijdcomponent voorop staat (vanaf MySQL 8.0).

```mysql change
CREATE TABLE documenten (
  document_id BINARY(16) PRIMARY KEY DEFAULT (UUID_TO_BIN(UUID(), 1)),
  titel VARCHAR(100) NOT NULL
);
```

```mysql safe
SELECT BIN_TO_UUID(document_id, 1) AS document_id, titel FROM documenten;
```

SQL Server: een `SEQUENCE`-object (vanaf SQL Server 2012), onafhankelijk van een tabel.

```tsql change
CREATE SEQUENCE seq_factuurnr AS INT START WITH 1000 INCREMENT BY 1;
```

```tsql safe
SELECT NEXT VALUE FOR seq_factuurnr AS volgend_nummer;
```

Opmerking: in MySQL bestaat geen `CREATE SEQUENCE`; MariaDB kent dat sinds 10.3.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `IDENTITY(seed, increment)` | Startwaarde en stap |
| `AUTO_INCREMENT` | MySQL-kolomeigenschap voor automatische nummering |
| `NEWSEQUENTIALID()` | Sequentiele GUID, alleen als default |
| `UUID_TO_BIN(uuid, 1)` | UUID naar 16 bytes met omgewisselde tijdsdelen (MySQL 8.0) |
| `SET IDENTITY_INSERT` | Staat handmatige waarden in een identitykolom toe |

## Voorbeeld

Na een `INSERT` in een orderformulier heeft de applicatie het nieuwe id nodig om orderregels aan te maken. Gebruik `LAST_INSERT_ID()` (MySQL) of `SCOPE_IDENTITY()` (SQL Server) in dezelfde verbinding en scope.

## Verwachte uitvoer

Voorbeeld van `SCOPE_IDENTITY()` na de eerste insert:

```text output
nieuw_id
1
```

## Veelvoorkomende fouten

- **Gaten in de nummering.** Een teruggedraaide transactie of verwijderde rij laat een gat achter; nummering is nooit gegarandeerd aaneengesloten.
- **`@@IDENTITY` in plaats van `SCOPE_IDENTITY()`.** Kan het id uit een trigger teruggeven.
- **Willekeurige GUID als geclusterde sleutel.** Veroorzaakt fragmentatie; gebruik `NEWSEQUENTIALID()` of cluster op een andere kolom.
- **UUID als tekst (CHAR(36)).** Neemt ruim twee keer de ruimte in en maakt indexen groter dan `BINARY(16)`.
- **INT loopt vol.** Rond 2,1 miljard; kies bij grote tabellen `BIGINT`.
- **Handmatig inserten in een identitykolom** zonder `SET IDENTITY_INSERT ON` geeft een foutmelding.

## Controle achteraf

- Controleer het hoogste id en de volgende waarde: `SELECT MAX(...)`, of `SHOW TABLE STATUS` voor `Auto_increment` (MySQL).
- Meet de indexfragmentatie na een grote import met willekeurige GUID's.
- Controleer dat ID's niet in een externe URL gelekt worden als dat een risico is.

## Waarschuwingen

> [!LET OP] Een identity of AUTO_INCREMENT-waarde is geen bedrijfsnummer. Wil je factuurnummers zonder gaten (wettelijk gewenst), gebruik dan een eigen nummeringstabel met bijbehorende afhandeling in een transactie.

---
id: sql-collation-karakterset-utf8mb4
title: Collation en tekenset: utf8mb4, Unicode en hoofdlettergevoeligheid in MySQL en SQL Server
category: applicaties-databases
subcategory: SQL
description: Hoe tekenset en collation sortering, vergelijking en opslag van tekst bepalen, met utf8mb4 in MySQL/MariaDB, NVARCHAR en collations in SQL Server, en oplossingen voor mojibake en collation-conflicten.
kind: reference
platform: MySQL / MariaDB, SQL Server
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL]
tags: [collation, tekenset, character set, utf8mb4, utf8, utf8mb3, unicode, nvarchar, latin1, hoofdlettergevoelig, case sensitive, accent, emoji, mojibake, collation conflict, sortering, msg 468, ci, cs, as]
wp: [P2-K1-W3, P2-K1-W2]
related: [sql-datatypes-vergelijking-dbms, sql-create-alter-drop, database-import-export-csv-bulk, sql-string-datumfuncties-per-dbms]
status: general
errorcodes: [Msg 468, 1267]
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een **tekenset** (character set) bepaalt welke tekens je kunt opslaan en hoe ze als bytes worden vastgelegd. Een **collation** bepaalt hoe tekst wordt vergeleken en gesorteerd (hoofdlettergevoelig of niet, accentgevoelig of niet). Verkeerde instellingen veroorzaken vreemde tekens (`Ã©`), onverwachte zoekresultaten en foutmeldingen bij joins.

## Wanneer gebruik je dit?

- Accenten, euroteken of emoji worden als vraagtekens of rommel opgeslagen.
- `WHERE naam = 'jansen'` vindt wel of niet ook `Jansen`.
- Een join of vergelijking geeft een collation-conflict.
- Je stelt een nieuwe database in.

## Basis

| DBMS | Aanbevolen voor volledige Unicode | Opmerking |
|---|---|---|
| MySQL / MariaDB | `utf8mb4` | `utf8` is in MySQL een alias van `utf8mb3`, met maximaal 3 bytes per teken; emoji passen daar niet in |
| SQL Server | `NVARCHAR` (UTF-16) | `VARCHAR` gebruikt de codepage van de collation; UTF-8-collations (`..._UTF8`) bestaan vanaf SQL Server 2019 |

Delen van een collationnaam in SQL Server: `CI`/`CS` (case insensitive of sensitive), `AI`/`AS` (accent insensitive of sensitive). In MySQL eindigt een collation vaak op `_ci`, `_cs` of `_bin`.

## Commando's

MySQL/MariaDB: instellingen bekijken.

```mysql safe
SHOW VARIABLES LIKE 'character_set%';
SHOW VARIABLES LIKE 'collation%';
SHOW COLLATION LIKE 'utf8mb4%';
```

Database en tabel met `utf8mb4`:

```mysql change
CREATE DATABASE webshop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE klanten (
  klant_id INT AUTO_INCREMENT PRIMARY KEY,
  naam     VARCHAR(100) NOT NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Een bestaande tabel converteren (wijzigt gegevens en herbouwt de tabel; maak eerst een back-up):

```mysql danger
ALTER TABLE klanten CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

De verbindingstekenset instellen zodat de client en server hetzelfde spreken:

```mysql change
SET NAMES utf8mb4;
```

SQL Server: collation van server en database bekijken.

```tsql safe
SELECT SERVERPROPERTY('Collation') AS servercollation;
SELECT DATABASEPROPERTYEX('Verkoop', 'Collation') AS dbcollation;
SELECT name, collation_name FROM sys.columns WHERE object_id = OBJECT_ID('klanten');
```

Vergelijken met een expliciete collation in een query (lost een conflict op):

```tsql safe
SELECT a.naam
FROM klanten a
JOIN importlijst b ON a.naam = b.naam COLLATE Latin1_General_CI_AS;
```

Unicode-tekst correct invoegen (let op de `N`-prefix):

```tsql change
INSERT INTO klanten (naam) VALUES (N'Zoë Müller');
```

Beschikbare collations opvragen:

```tsql safe
SELECT name, description FROM sys.fn_helpcollations() WHERE name LIKE 'Latin1_General%UTF8';
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `CHARACTER SET` | MySQL; tekenset van database, tabel of kolom |
| `COLLATE` | Collation voor een object of voor een enkele vergelijking |
| `SET NAMES` | MySQL; tekenset van de verbinding |
| `N'tekst'` | T-SQL; markeert een Unicode-literal |
| `_ci` / `_cs` / `_bin` | Niet hoofdlettergevoelig, hoofdlettergevoelig, binair |

## Voorbeeld

De naam `Zoë` wordt opgeslagen in een `latin1`-kolom en uitgelezen door een client die UTF-8 verwacht: het resultaat is `ZoÃ«`. Oplossing: kolom, verbinding en client allemaal op `utf8mb4` zetten.

## Verwachte uitvoer

Voorbeeld van een collation-conflict in SQL Server:

```text output
Msg 468, Level 16, State 9: Cannot resolve the collation conflict between "Latin1_General_CI_AS" and "SQL_Latin1_General_CP1_CI_AS" in the equal to operation.
```

## Veelvoorkomende fouten

- **`utf8` in MySQL.** Is niet het volledige UTF-8 (alleen 3 bytes); gebruik `utf8mb4`.
- **Tekenset alleen op de tabel.** Als de verbinding in `latin1` praat, gaat het alsnog mis; controleer `SET NAMES` of de verbindingsinstelling van de applicatie.
- **Collation-conflict tussen tabellen of tempdb.** Een `#tabel` krijgt de collation van `tempdb`; die kan afwijken van de gebruikersdatabase.
- **Indexen en lengte.** Met `utf8mb4` neemt een kolom tot 4 bytes per teken in; lange `VARCHAR`-kolommen met een index kunnen de indexgrens raken.
- **Aanname dat `=` hoofdlettergevoelig is.** In een `_ci`-collation zijn `a` en `A` gelijk.
- **Conversie zonder back-up.** `CONVERT TO CHARACTER SET` herschrijft de tabel.

## Controle achteraf

- Voeg een testregel met accenten en emoji in en lees hem terug.
- Controleer collation van server, database, tabel en kolom op afwijkingen.
- Controleer het gedrag van sortering met `ORDER BY` op een paar woorden met accenten.

## Waarschuwingen

> [!LET OP] Het wijzigen van de collation van een bestaande database of kolom kan unieke sleutels laten botsen (twee waarden die vroeger verschillend waren worden gelijk). Controleer duplicaten vooraf.

---
id: sql-many-to-many-koppeltabellen
title: Veel-op-veel-relaties modelleren met een koppeltabel
category: applicaties-databases
subcategory: Databaseontwerp
description: Hoe je een veel-op-veel-relatie (studenten en cursussen, orders en producten) omzet naar twee een-op-veel-relaties met een koppeltabel, inclusief sleutels, extra kolommen en voorbeeldquery's.
kind: concept
platform: Algemeen (MySQL, SQL Server, PostgreSQL)
difficulty: beginner
tech: [SQL, MySQL, T-SQL]
tags: [many-to-many, veel op veel, koppeltabel, junction table, associatieve entiteit, link table, bridge table, samengestelde sleutel, composite key, erd, orderregels, databaseontwerp, relatie]
wp: [P2-K1-W1, P2-K1-W3]
related: [erd-entiteit-relatie-diagram-ontwerpen, database-normalisatie, sql-create-alter-drop, sql-foreign-key-on-delete-cascade]
status: general
source: Relationele databaseontwerp, algemene praktijk | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
---
## Doel

Een **veel-op-veel-relatie** (n:m) bestaat als de ene kant meerdere van de andere kant kan hebben, en omgekeerd: een student volgt meerdere cursussen, een cursus heeft meerdere studenten. Een relationele database kan dit niet in twee tabellen direct opslaan. Je lost het op met een derde tabel, de **koppeltabel** (junction table), die twee een-op-veel-relaties vormt.

## Wanneer gebruik je dit?

- In het ERD staat een relatie met veel aan beide kanten.
- Je ziet een kolom met kommagescheiden id's (`cursussen = '1,4,7'`); dat is een schending van de eerste normaalvorm.
- Een orderregel moet een order aan meerdere producten koppelen, met aantal en prijs.

## Opbouw in tekst (ERD)

```text output
STUDENT (student_id PK, naam)
   | 1
   | n
INSCHRIJVING (student_id PK/FK, cursus_id PK/FK, ingeschreven_op, cijfer)
   | n
   | 1
CURSUS (cursus_id PK, titel)
```

De koppeltabel heeft de sleutels van beide kanten als vreemde sleutels. Samen vormen ze vaak de primaire sleutel, zodat een student niet twee keer voor dezelfde cursus kan worden ingeschreven. Eigenschappen van de relatie zelf (datum, cijfer, aantal) horen in de koppeltabel.

## Commando's

MySQL/MariaDB:

```mysql change
CREATE TABLE studenten (
  student_id INT AUTO_INCREMENT PRIMARY KEY,
  naam       VARCHAR(100) NOT NULL
);

CREATE TABLE cursussen (
  cursus_id INT AUTO_INCREMENT PRIMARY KEY,
  titel     VARCHAR(100) NOT NULL
);

CREATE TABLE inschrijvingen (
  student_id      INT  NOT NULL,
  cursus_id       INT  NOT NULL,
  ingeschreven_op DATE NOT NULL,
  cijfer          DECIMAL(3,1) NULL,
  PRIMARY KEY (student_id, cursus_id),
  CONSTRAINT fk_insch_student FOREIGN KEY (student_id) REFERENCES studenten (student_id) ON DELETE CASCADE,
  CONSTRAINT fk_insch_cursus  FOREIGN KEY (cursus_id)  REFERENCES cursussen (cursus_id)  ON DELETE CASCADE
);
```

SQL Server: het verschil is vooral `IDENTITY` en `NVARCHAR`:

```tsql change
CREATE TABLE inschrijvingen (
  student_id      INT  NOT NULL,
  cursus_id       INT  NOT NULL,
  ingeschreven_op DATE NOT NULL,
  cijfer          DECIMAL(3,1) NULL,
  CONSTRAINT pk_inschrijvingen PRIMARY KEY (student_id, cursus_id),
  CONSTRAINT fk_insch_student FOREIGN KEY (student_id) REFERENCES studenten (student_id),
  CONSTRAINT fk_insch_cursus  FOREIGN KEY (cursus_id)  REFERENCES cursussen (cursus_id)
);
```

Een student inschrijven voor twee cursussen:

```sql change
INSERT INTO inschrijvingen (student_id, cursus_id, ingeschreven_op)
VALUES (1, 10, '2026-09-01'), (1, 11, '2026-09-01');
```

Alle cursussen van een student opvragen:

```sql safe
SELECT s.naam, c.titel, i.ingeschreven_op
FROM studenten s
JOIN inschrijvingen i ON i.student_id = s.student_id
JOIN cursussen c      ON c.cursus_id  = i.cursus_id
WHERE s.student_id = 1;
```

Het aantal studenten per cursus:

```sql safe
SELECT c.titel, COUNT(i.student_id) AS aantal_studenten
FROM cursussen c
LEFT JOIN inschrijvingen i ON i.cursus_id = c.cursus_id
GROUP BY c.cursus_id, c.titel
ORDER BY aantal_studenten DESC;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| Samengestelde `PRIMARY KEY` | Voorkomt dubbele koppelingen |
| Twee `FOREIGN KEY`s | Houden de koppeling consistent met beide kanten |
| Extra kolommen | Eigenschappen van de koppeling (datum, aantal, rol) |
| Surrogaat-`id` in koppeltabel | Optioneel; handig als de koppeling zelf weer wordt verwezen |

## Voorbeeld

Een webshop: `orders` en `producten` zijn n:m. De koppeltabel heet `orderregels` met kolommen `order_id`, `product_id`, `aantal` en `prijs_op_moment`. De prijs staat in de regel omdat de productprijs later kan wijzigen.

## Verwachte uitvoer

Voorbeelduitvoer van de eerste query:

```text output
naam   | titel      | ingeschreven_op
Anna   | SQL basis  | 2026-09-01
Anna   | Netwerken  | 2026-09-01
```

## Veelvoorkomende fouten

- **Kommagescheiden lijst in een kolom.** Niet doorzoekbaar, niet te koppelen, schendt 1NF.
- **Geen unieke combinatie.** Zonder samengestelde sleutel of `UNIQUE` kan een koppeling dubbel voorkomen.
- **Eigenschappen in de verkeerde tabel.** Het cijfer hoort bij de inschrijving, niet bij de student of de cursus.
- **Cascade te ruim.** `ON DELETE CASCADE` op beide kanten verwijdert koppelingen bij het verwijderen van een student; dat is meestal gewenst, maar controleer het.
- **Index in de andere richting vergeten.** De samengestelde sleutel helpt bij zoeken op `student_id`; voor zoeken op `cursus_id` is een tweede index nuttig.

## Controle achteraf

- Probeer dezelfde koppeling twee keer in te voegen; de tweede moet falen.
- Verwijder een testkoppeling en controleer dat studenten en cursussen blijven bestaan.
- Controleer met `EXPLAIN` of het plan van de joinquery de index gebruikt.

## Waarschuwingen

> [!TIP] Geef de koppeltabel een betekenisvolle naam (`inschrijvingen`, `orderregels`) in plaats van `student_cursus`; dat maakt het ERD leesbaarder.

---
id: sql-denormalisatie-afwegingen
title: Denormalisatie: wanneer en hoe je bewust afwijkt van de normaalvormen
category: applicaties-databases
subcategory: Databaseontwerp
description: Wanneer denormalisatie verantwoord is (leesprestaties, rapportage, historische vastlegging), welke technieken er zijn (redundante kolommen, samenvattingstabellen) en welke risico's je beheerst.
kind: concept
platform: Algemeen (MySQL, SQL Server, PostgreSQL)
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL]
tags: [denormalisatie, denormalization, normalisatie, redundantie, samenvattingstabel, rapportage, data warehouse, ster-schema, performance, afgeleide kolom, historische prijs, trigger, materialized view]
wp: [P2-K1-W1, P2-K1-W3]
related: [database-normalisatie, database-normalisatie-uitgewerkt-voorbeeld, sql-views-stored-procedures-triggers, sql-many-to-many-koppeltabellen]
status: general
source: Relationele databaseontwerp, algemene praktijk | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
---
## Doel

Normaliseren (1NF tot 3NF) voorkomt dubbele opslag en wijzigingsanomalieen. **Denormaliseren** betekent dat je bewust redundantie toelaat om bijvoorbeeld leesquery's te versnellen of historische gegevens vast te leggen. Het is een gerichte afweging, geen slordig ontwerp.

## Wanneer gebruik je dit?

- Een rapport koppelt telkens zes tabellen en is aantoonbaar te traag, ook na indexen en herschrijven.
- Je moet een waarde vastleggen zoals die op dat moment was (prijs op de orderdatum).
- Je bouwt een rapportagelaag of data warehouse naast een operationeel systeem.

## Technieken

| Techniek | Voorbeeld | Risico |
|---|---|---|
| Historische kopie | `prijs_op_moment` in orderregels | Geen: dit is juist inhoudelijk correct, de prijs mag niet meeveranderen |
| Afgeleide totaalkolom | `totaal` in `orders` naast de regels | Moet bijgewerkt worden bij elke regelwijziging |
| Redundante naam | `klantnaam` in `orders` | Raakt uit sync met `klanten` |
| Samenvattingstabel | `omzet_per_maand` | Moet periodiek of bij wijziging worden ververst |
| Ster-schema | Feitentabel + dimensietabellen | Ander ontwerp voor rapportage, niet voor transacties |
| Berekende kolom | `GENERATED`/`AS (...)` | Beperkt tot kolommen van dezelfde rij |

## Commando's

Historische prijs in de orderregel (inhoudelijk juist, geen echte afwijking):

```sql change
CREATE TABLE orderregels (
  order_id        INT NOT NULL,
  product_id      INT NOT NULL,
  aantal          INT NOT NULL,
  prijs_op_moment DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (order_id, product_id)
);
```

Samenvattingstabel verversen met een volledige herberekening (voorbeeld in T-SQL; in MySQL `DATE_FORMAT` in plaats van `FORMAT`):

```tsql change
TRUNCATE TABLE omzet_per_maand;

INSERT INTO omzet_per_maand (maand, omzet)
SELECT FORMAT(besteld_op, 'yyyy-MM'), SUM(totaal)
FROM orders
GROUP BY FORMAT(besteld_op, 'yyyy-MM');
```

Dezelfde herberekening in MySQL:

```mysql change
TRUNCATE TABLE omzet_per_maand;

INSERT INTO omzet_per_maand (maand, omzet)
SELECT DATE_FORMAT(besteld_op, '%Y-%m'), SUM(totaal)
FROM orders
GROUP BY DATE_FORMAT(besteld_op, '%Y-%m');
```

Een redundante totaalkolom controleren op afwijkingen:

```sql safe
SELECT o.order_id, o.totaal, SUM(r.aantal * r.prijs_op_moment) AS som_regels
FROM orders o
JOIN orderregels r ON r.order_id = o.order_id
GROUP BY o.order_id, o.totaal
HAVING o.totaal <> SUM(r.aantal * r.prijs_op_moment);
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| Redundante kolom | Kopie van een waarde die ook elders staat |
| Samenvattingstabel | Vooraf berekende aggregaties |
| Verversing | Handmatig, via een geplande taak (SQL Server Agent, MySQL event) of via triggers |

## Voorbeeld

Een dashboard toont omzet per maand over vijf jaar uit 50 miljoen orderregels. Elke keer aggregeren duurt te lang. Een tabel `omzet_per_maand` met 60 rijen, 's nachts ververst, maakt het dashboard direct.

## Verwachte uitvoer

Voorbeeld van de controlequery (alleen rijen met een afwijking verschijnen):

```text output
order_id | totaal | som_regels
10234    | 150.00 | 145.00
```

## Veelvoorkomende fouten

- **Te vroeg denormaliseren.** Eerst indexen en queryherschrijving proberen; zie de optimalisatiechecklist.
- **Geen plan voor het gelijk houden.** Redundante gegevens zonder bijwerkmechanisme raken uit sync.
- **Afgeleide waarden als enige bron.** Bewaar de brongegevens; de totaalkolom is hooguit een snelle kopie.
- **Normaliseren met een historiek verwarren.** Een prijs op orderdatum is geen redundantie; hij moet vast staan.

## Controle achteraf

- Voer periodiek een afwijkingenquery uit zoals hierboven.
- Documenteer elke bewuste afwijking, met reden en bijwerkmechanisme.
- Meet het effect op leesquery's en op schrijfsnelheid.

## Waarschuwingen

> [!LET OP] Denormalisatie verplaatst complexiteit van lezen naar schrijven. Elke redundante kolom is een plek waar de data kan afwijken; houd het aantal laag en controleer het.

---
id: sql-oefenschema-klanten-orders-producten
title: SQL-oefenschema (klanten, orders, producten) met 15 oefenvragen en uitwerking
category: applicaties-databases
subcategory: SQL
description: Een klein oefenschema met vier tabellen en voorbeelddata, plus 15 oefenvragen van SELECT tot window functions, met uitwerkingen en verwachte uitkomsten voor MySQL/MariaDB en SQL Server.
kind: procedure
platform: MySQL / MariaDB, SQL Server
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL]
tags: [oefenen, oefenschema, oefenvragen, sql oefeningen, klanten orders producten, join, group by, having, subquery, window function, oefenopdrachten, voorbeelddatabase, sql leren, toetsvoorbereiding, uitwerking]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-select-basis, sql-join-group-by-having, sql-subqueries-cte-window-functions, sql-exists-in-anti-join-vergelijking, sql-case-expressies, sql-aggregaties-string-agg-rollup]
status: general
source: Eigen oefenmateriaal; syntaxis per DBMS (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
---
## Doel

Een compact schema met voorbeelddata om SQL te oefenen. Alle uitkomsten zijn met de hand uit de data hieronder afgeleid, zodat je je eigen resultaat kunt controleren. Maak de tabellen aan in een lege oefendatabase, niet in een echte omgeving.

## Wanneer gebruik je dit?

- Je bereidt je voor op een toets of praktijkopdracht over SQL.
- Je wilt een nieuwe DBMS-syntaxis oefenen met bekende data.
- Je zoekt een testset voor een query.

## Schema

```text output
klanten     (klant_id PK, naam, stad, aangemeld_op)
producten   (product_id PK, naam, categorie, prijs)
orders      (order_id PK, klant_id FK -> klanten, besteld_op, status)
orderregels (regel_id PK, order_id FK -> orders, product_id FK -> producten, aantal, prijs)
```

Relaties: een klant heeft nul of meer orders; een order heeft een of meer regels; een regel verwijst naar een product. `orderregels` is de koppeltabel tussen orders en producten (veel-op-veel).

## Tabellen aanmaken

MySQL/MariaDB:

```mysql change
CREATE DATABASE oefen CHARACTER SET utf8mb4;
USE oefen;

CREATE TABLE klanten (
  klant_id INT AUTO_INCREMENT PRIMARY KEY,
  naam VARCHAR(80) NOT NULL,
  stad VARCHAR(80) NOT NULL,
  aangemeld_op DATE NOT NULL
);
CREATE TABLE producten (
  product_id INT AUTO_INCREMENT PRIMARY KEY,
  naam VARCHAR(80) NOT NULL,
  categorie VARCHAR(40) NOT NULL,
  prijs DECIMAL(10,2) NOT NULL
);
CREATE TABLE orders (
  order_id INT AUTO_INCREMENT PRIMARY KEY,
  klant_id INT NOT NULL,
  besteld_op DATE NOT NULL,
  status VARCHAR(20) NOT NULL,
  FOREIGN KEY (klant_id) REFERENCES klanten (klant_id)
);
CREATE TABLE orderregels (
  regel_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  aantal INT NOT NULL,
  prijs DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders (order_id),
  FOREIGN KEY (product_id) REFERENCES producten (product_id)
);
```

SQL Server: vervang `AUTO_INCREMENT` door `IDENTITY(1,1)` en `VARCHAR` desgewenst door `NVARCHAR`; laat `CREATE DATABASE ... CHARACTER SET` en `USE` zoals het in T-SQL hoort:

```tsql change
CREATE DATABASE oefen;
GO
USE oefen;
GO
CREATE TABLE klanten (
  klant_id INT IDENTITY(1,1) PRIMARY KEY,
  naam NVARCHAR(80) NOT NULL,
  stad NVARCHAR(80) NOT NULL,
  aangemeld_op DATE NOT NULL
);
```

Maak de andere drie tabellen op dezelfde manier met `IDENTITY(1,1)`.

## Voorbeelddata

Deze `INSERT`-opdrachten werken in beide DBMS's (bij `IDENTITY` krijgen de rijen de id's in volgorde van invoegen):

```sql change
INSERT INTO klanten (naam, stad, aangemeld_op) VALUES
 ('Jansen',   'Utrecht',   '2026-01-10'),
 ('De Vries', 'Amsterdam', '2026-02-05'),
 ('Bakker',   'Utrecht',   '2026-03-12'),
 ('Visser',   'Rotterdam', '2026-04-01');

INSERT INTO producten (naam, categorie, prijs) VALUES
 ('Muis',           'accessoires', 19.95),
 ('Toetsenbord',    'accessoires', 49.00),
 ('Laptop',         'laptops',     899.00),
 ('Monitor',        'monitoren',   249.00),
 ('Dockingstation', 'accessoires', 129.00);

INSERT INTO orders (klant_id, besteld_op, status) VALUES
 (1, '2026-05-02', 'betaald'),
 (1, '2026-06-15', 'betaald'),
 (2, '2026-06-20', 'open'),
 (3, '2026-07-01', 'betaald'),
 (2, '2026-07-10', 'betaald'),
 (3, '2026-07-20', 'geannuleerd');

INSERT INTO orderregels (order_id, product_id, aantal, prijs) VALUES
 (1, 3, 1, 899.00),
 (1, 1, 2, 19.95),
 (2, 2, 1, 49.00),
 (3, 4, 2, 249.00),
 (4, 1, 1, 19.95),
 (4, 2, 1, 49.00),
 (5, 3, 1, 899.00),
 (5, 4, 1, 249.00),
 (6, 1, 3, 19.95);
```

Orderbedragen (som van aantal x prijs per order), handig om je antwoorden te controleren: order 1 = 938.90; order 2 = 49.00; order 3 = 498.00; order 4 = 68.95; order 5 = 1148.00; order 6 = 59.85.

## De 15 oefenvragen

1. Toon alle klanten uit Utrecht.
2. Toon de producten die meer dan 50 euro kosten, duurste eerst.
3. Tel het aantal orders per status.
4. Bereken het bedrag per order (som van aantal x prijs).
5. Toon per klant de naam en het aantal orders, ook klanten zonder orders.
6. Welke klanten hebben nog nooit besteld?
7. Welke producten zijn nog nooit besteld?
8. Bereken de omzet per klant, alleen over orders met status `betaald`.
9. Welke klanten hebben meer dan 1000 euro aan betaalde orders?
10. Welk product is het vaakst verkocht (som van `aantal`, alle orders)?
11. Bereken de omzet per productcategorie (alle orderregels).
12. Toon per klant de laatste order (datum en ordernummer).
13. Toon de orders uit juli 2026 op een manier waarbij een index op `besteld_op` bruikbaar blijft.
14. Welke orders hebben een bedrag boven het gemiddelde orderbedrag?
15. Toon per klant een lijst van ordernummers op een regel.

## Uitwerking vraag 1 t/m 5

```sql safe
-- 1: verwacht Jansen, Bakker
SELECT * FROM klanten WHERE stad = 'Utrecht';

-- 2: verwacht Laptop 899.00, Monitor 249.00, Dockingstation 129.00
SELECT naam, prijs FROM producten WHERE prijs > 50 ORDER BY prijs DESC;

-- 3: verwacht betaald 4, open 1, geannuleerd 1
SELECT status, COUNT(*) AS aantal FROM orders GROUP BY status;

-- 4: verwacht 1=938.90, 2=49.00, 3=498.00, 4=68.95, 5=1148.00, 6=59.85
SELECT order_id, SUM(aantal * prijs) AS bedrag
FROM orderregels GROUP BY order_id ORDER BY order_id;

-- 5: verwacht Jansen 2, De Vries 2, Bakker 2, Visser 0
SELECT k.naam, COUNT(o.order_id) AS aantal_orders
FROM klanten k LEFT JOIN orders o ON o.klant_id = k.klant_id
GROUP BY k.klant_id, k.naam;
```

## Uitwerking vraag 6 t/m 10

```sql safe
-- 6: verwacht Visser
SELECT k.naam FROM klanten k
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.klant_id = k.klant_id);

-- 7: verwacht Dockingstation
SELECT p.naam FROM producten p
LEFT JOIN orderregels r ON r.product_id = p.product_id
WHERE r.regel_id IS NULL;

-- 8: verwacht Jansen 987.90, De Vries 1148.00, Bakker 68.95
SELECT k.naam, SUM(r.aantal * r.prijs) AS omzet
FROM klanten k
JOIN orders o ON o.klant_id = k.klant_id AND o.status = 'betaald'
JOIN orderregels r ON r.order_id = o.order_id
GROUP BY k.klant_id, k.naam;

-- 9: verwacht De Vries 1148.00
SELECT k.naam, SUM(r.aantal * r.prijs) AS omzet
FROM klanten k
JOIN orders o ON o.klant_id = k.klant_id AND o.status = 'betaald'
JOIN orderregels r ON r.order_id = o.order_id
GROUP BY k.klant_id, k.naam
HAVING SUM(r.aantal * r.prijs) > 1000;

-- 10 (MySQL): verwacht Muis, 6
SELECT p.naam, SUM(r.aantal) AS verkocht
FROM producten p JOIN orderregels r ON r.product_id = p.product_id
GROUP BY p.product_id, p.naam
ORDER BY verkocht DESC LIMIT 1;
```

Vraag 10 in T-SQL: vervang `LIMIT 1` door `SELECT TOP (1)` direct na `SELECT`.

## Uitwerking vraag 11 t/m 15

```sql safe
-- 11: verwacht accessoires 217.70, laptops 1798.00, monitoren 747.00
SELECT p.categorie, SUM(r.aantal * r.prijs) AS omzet
FROM orderregels r JOIN producten p ON p.product_id = r.product_id
GROUP BY p.categorie;

-- 12: verwacht Jansen order 2, De Vries order 5, Bakker order 6
SELECT naam, order_id, besteld_op FROM (
  SELECT k.naam, o.order_id, o.besteld_op,
         ROW_NUMBER() OVER (PARTITION BY k.klant_id ORDER BY o.besteld_op DESC) AS rn
  FROM klanten k JOIN orders o ON o.klant_id = k.klant_id
) t WHERE rn = 1;

-- 13: verwacht orders 4, 5 en 6
SELECT order_id, besteld_op FROM orders
WHERE besteld_op >= '2026-07-01' AND besteld_op < '2026-08-01';

-- 14: gemiddelde is 460.45; verwacht orders 1, 3 en 5
WITH bedragen AS (
  SELECT order_id, SUM(aantal * prijs) AS bedrag FROM orderregels GROUP BY order_id
)
SELECT order_id, bedrag FROM bedragen
WHERE bedrag > (SELECT AVG(bedrag) FROM bedragen);
```

Vraag 15, MySQL/MariaDB:

```mysql safe
-- verwacht Jansen "1, 2", De Vries "3, 5", Bakker "4, 6"
SELECT k.naam, GROUP_CONCAT(o.order_id ORDER BY o.order_id SEPARATOR ', ') AS orders
FROM klanten k JOIN orders o ON o.klant_id = k.klant_id
GROUP BY k.klant_id, k.naam;
```

Vraag 15, SQL Server (vanaf 2017):

```tsql safe
SELECT k.naam, STRING_AGG(CAST(o.order_id AS VARCHAR(10)), ', ')
         WITHIN GROUP (ORDER BY o.order_id) AS orders
FROM klanten k JOIN orders o ON o.klant_id = k.klant_id
GROUP BY k.klant_id, k.naam;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `ROW_NUMBER() OVER (PARTITION BY ...)` | Nummert rijen per klant; rn = 1 is de laatste order |
| `HAVING` | Filtert na het groeperen (vraag 9) |
| `NOT EXISTS` | Anti-join (vraag 6) |

## Voorbeeld

Vraag 8 laat zien dat de statusvoorwaarde in de `JOIN ... ON` staat. Zet je hem in een `WHERE`, dan krijg je hetzelfde resultaat bij een `INNER JOIN`, maar valt bij een `LEFT JOIN` een klant zonder betaalde orders weg.

## Verwachte uitvoer

Voorbeeld voor vraag 3:

```text output
status      | aantal
betaald     | 4
open        | 1
geannuleerd | 1
```

## Veelvoorkomende fouten

- **Verschil in volgorde van rijen.** Zonder `ORDER BY` is de volgorde niet gegarandeerd; vergelijk op inhoud.
- **Afrondingsverschillen.** Gebruik `DECIMAL`, geen `FLOAT`, voor bedragen.
- **Vraag 5 met `COUNT(*)`.** Telt Visser als 1 order; gebruik `COUNT(o.order_id)`.
- **Vraag 8 en 9 zonder `GROUP BY` op de klant.** Geeft een foutmelding of een verkeerde optelling.
- **`LIMIT` in T-SQL.** Bestaat niet; gebruik `TOP` of `OFFSET ... FETCH`.

## Controle achteraf

- Vergelijk elk resultaat met de "verwacht"-regel.
- Controleer dat de som van de orderbedragen 2762.70 is.
- Verwijder de oefendatabase na afloop:

```sql danger
DROP DATABASE oefen;
```

## Waarschuwingen

> [!LET OP] Voer `DROP DATABASE` alleen uit nadat je gecontroleerd hebt dat je in de oefendatabase werkt (`SELECT DATABASE();` in MySQL, `SELECT DB_NAME();` in SQL Server).

---
id: sql-spiekbrief-mysql-vs-tsql
title: SQL-spiekbrief: MySQL/MariaDB en SQL Server (T-SQL) naast elkaar
category: applicaties-databases
subcategory: SQL
description: Een tabel met de meest voorkomende syntaxisverschillen tussen MySQL/MariaDB en SQL Server: beperken van rijen, datums, tekst, NULL, nummering, transacties en systeeminformatie.
kind: reference
platform: MySQL / MariaDB, SQL Server
difficulty: gemiddeld
tech: [SQL, MySQL, T-SQL]
tags: [spiekbrief, cheat sheet, mysql, mariadb, sql server, t-sql, syntaxis verschillen, top, limit, getdate, now, dateadd, date_add, isnull, ifnull, len, char_length, begin transaction, start transaction, naslag]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-select-basis, sql-string-datumfuncties-per-dbms, sql-null-gedrag-per-dbms, sql-datatypes-vergelijking-dbms, postgresql-mysql-sql-server-verschillen, sql-paginatie-limit-offset-keyset]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Snelle naslag voor wie tussen MySQL/MariaDB en SQL Server wisselt. Het gaat om de dagelijkse verschillen. Voor datatypes en NULL-gedrag staan aparte artikelen. Controleer bij twijfel de versie: sommige functies bestaan pas vanaf een bepaalde release.

## Wanneer gebruik je dit?

- Je schrijft een query die op beide systemen moet draaien.
- Je migreert een script van het ene naar het andere DBMS.
- Je krijgt een syntaxisfout bij een functie die in het andere DBMS wel werkt.

## Spiekbrief

| Onderwerp | MySQL / MariaDB | SQL Server (T-SQL) |
|---|---|---|
| Eerste 10 rijen | `SELECT ... LIMIT 10` | `SELECT TOP (10) ...` |
| Pagina overslaan | `LIMIT 10 OFFSET 20` | `ORDER BY x OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY` |
| Huidige datum en tijd | `NOW()` | `GETDATE()` of `SYSDATETIME()` |
| Dagen optellen | `DATE_ADD(d, INTERVAL 7 DAY)` | `DATEADD(day, 7, d)` |
| Verschil in dagen | `DATEDIFF(d1, d2)` (d1 min d2) | `DATEDIFF(day, d1, d2)` (d2 min d1) |
| Verschil in andere eenheid | `TIMESTAMPDIFF(HOUR, a, b)` | `DATEDIFF(hour, a, b)` |
| Datum opmaken | `DATE_FORMAT(d, '%Y-%m-%d')` | `FORMAT(d, 'yyyy-MM-dd')` of `CONVERT(varchar, d, 23)` |
| Lengte van tekst | `CHAR_LENGTH(s)` | `LEN(s)` (negeert spaties aan het eind) |
| Tekst samenvoegen | `CONCAT(a, b)` | `CONCAT(a, b)` of `a + b` |
| Deel van tekst | `SUBSTRING(s, start, len)` | `SUBSTRING(s, start, len)` (lengte verplicht) |
| NULL vervangen | `IFNULL(a, b)` of `COALESCE` | `ISNULL(a, b)` of `COALESCE` |
| Voorwaarde | `IF(cond, a, b)` of `CASE` | `IIF(cond, a, b)` of `CASE` |
| Auto-nummering | `AUTO_INCREMENT` | `IDENTITY(1,1)` |
| Laatste nieuwe id | `LAST_INSERT_ID()` | `SCOPE_IDENTITY()` |
| Upsert | `INSERT ... ON DUPLICATE KEY UPDATE` | `MERGE` of `UPDATE` + `INSERT` |
| Lijst samenvoegen | `GROUP_CONCAT(x SEPARATOR ',')` | `STRING_AGG(x, ',')` |
| Tijdelijke tabel | `CREATE TEMPORARY TABLE t` | `#t` / `SELECT ... INTO #t` |
| Identifier quoten | Backticks: `` `naam` `` | Blokhaken: `[naam]` |
| Transactie starten | `START TRANSACTION` of `BEGIN` | `BEGIN TRANSACTION` |
| Tabellen tonen | `SHOW TABLES` | `SELECT name FROM sys.tables` |
| Kolommen tonen | `DESCRIBE t` | `EXEC sp_help 't'` |
| Huidige database | `SELECT DATABASE()` | `SELECT DB_NAME()` |
| Versie | `SELECT VERSION()` | `SELECT @@VERSION` |
| Batchscheider | `DELIMITER` (clientcommando) | `GO` (clientcommando) |
| Opmerking | `-- ` (spatie verplicht) of `#` of `/* */` | `--` of `/* */` |

## Commando's

Dezelfde vraag in beide dialecten: orders van de laatste 7 dagen.

```mysql safe
SELECT order_id, besteld_op
FROM orders
WHERE besteld_op >= NOW() - INTERVAL 7 DAY;
```

```tsql safe
SELECT order_id, besteld_op
FROM orders
WHERE besteld_op >= DATEADD(day, -7, GETDATE());
```

Versie en database controleren:

```mysql safe
SELECT VERSION(), DATABASE();
```

```tsql safe
SELECT @@VERSION, DB_NAME();
```

Kolomoverzicht in beide systemen via de standaardview (werkt overal):

```sql safe
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'orders';
```

## Parameters

| Verschil | Uitleg |
|---|---|
| `DATEDIFF` | Argumentvolgorde en teken verschillen; MySQL geeft alleen dagen |
| `/` met gehele getallen | In T-SQL levert `5 / 2` het gehele getal 2; in MySQL levert `5 / 2` 2.5 (gebruik `DIV` voor gehele deling) |
| Dubbele aanhalingstekens | In MySQL standaard een tekstwaarde; in T-SQL een identifier (bij `QUOTED_IDENTIFIER ON`); gebruik enkele aanhalingstekens voor tekst |
| Tekstvergelijking | Hoofdlettergevoeligheid hangt af van de collation in beide systemen |

## Voorbeeld

Een rapportagescript gebruikt `LIMIT 10`. Overgezet naar SQL Server wordt dat `SELECT TOP (10)`. Het script gebruikt ook `IFNULL`, dat in T-SQL `ISNULL` of beter `COALESCE` wordt.

## Verwachte uitvoer

Voorbeeld van een foutmelding bij een vergeten omzetting naar T-SQL:

```text output
Msg 102, Level 15, State 1: Incorrect syntax near 'LIMIT'.
```

## Veelvoorkomende fouten

- **`LIMIT` in T-SQL.** Syntaxfout; gebruik `TOP` of `OFFSET ... FETCH`.
- **`ISNULL` met twee argumenten verward met `ISNULL(x)` in MySQL.** In MySQL test `ISNULL(x)` of x `NULL` is en geeft 1 of 0.
- **Gehele deling.** Resultaten verschillen zonder foutmelding.
- **`DATEDIFF` verkeerd om.** Een negatief resultaat wijst op omgekeerde argumenten.
- **Aanhalingstekens.** Een tekstwaarde tussen dubbele aanhalingstekens kan in T-SQL een kolomverwijzing worden.

## Controle achteraf

- Draai het omgezette script eerst op een testdatabase.
- Vergelijk een steekproef van resultaten tussen beide systemen.
- Controleer versies van de DBMS's voor functies als `STRING_AGG`, `CTE` en `INTERSECT`.

## Waarschuwingen

> [!INFO] De lijst is een hulpmiddel, geen volledige vergelijking. Voor PostgreSQL en SQLite zie je de overzichtsartikelen over de verschillen per DBMS.

---
id: database-documentatie-sjabloon
title: Databasedocumentatie: sjabloon voor schema, tabellen, kolommen en beheer
category: applicaties-databases
subcategory: Databaseontwerp
description: Een invulbaar sjabloon voor het vastleggen van een database: doel, eigenaar, omgevingen, tabelbeschrijvingen, relaties, back-up, onderhoud, rechten en wijzigingshistorie, met queries om het schema uit te lezen.
kind: template
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: beginner
tech: [SQL, MySQL, T-SQL, Documentatie]
tags: [documentatie, database documentatie, sjabloon, template, datadictionary, data dictionary, schema, tabelbeschrijving, kolomomschrijving, erd, beheer, overdracht, as built, information_schema, sys.columns]
wp: [P2-K1-W1, P2-K1-W3, B1-K1-W2]
related: [erd-entiteit-relatie-diagram-ontwerpen, database-backupstrategie-rpo-rto, sql-gebruikers-rollen-rechten, database-schemawijzigingen-procedure]
status: general
source: Algemene documentatiepraktijk; information_schema volgens de MySQL-documentatie (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
---
## Doel

Een database zonder documentatie is voor een opvolger een puzzel. Dit sjabloon legt vast wat de database is, wie hem beheert en wat er in staat. Je kunt een deel van de inhoud (tabellen en kolommen) uit het systeem zelf halen en dat aanvullen met de betekenis.

## Wanneer gebruik je dit?

- Een nieuw project of nieuwe database wordt opgeleverd.
- Een beheerder draagt het systeem over aan een collega.
- Je bereidt een audit, een migratie of een herstelplan voor.

## Sjabloon

```text output
DATABASE: <naam>
Doel / applicatie:        <waarvoor wordt de database gebruikt>
Eigenaar (business):      <naam, afdeling>
Technisch beheerder:      <naam, contact>
DBMS en versie:           <MySQL 8.x / MariaDB 10.x / SQL Server 20xx>
Server / instance:        <hostnaam, poort, instancenaam>
Omgevingen:               <productie / test / acceptatie, met hostnamen>
Tekenset en collation:    <utf8mb4 / Latin1_General_CI_AS>
Grootte en groei:         <huidige grootte, groei per maand>
Datum laatste herziening: <datum>

TOEGANG
Accounts en rollen:       <applicatie-account, rapportage-account, beheeraccount; geen wachtwoorden hier>
Netwerktoegang:           <welke systemen mogen verbinden>

BACK-UP EN HERSTEL
Back-upsoort en tijden:   <volledig, differentieel, log; tijdstip>
Bewaartermijn en locatie: <hoelang, waar opgeslagen>
RPO / RTO:                <acceptabel dataverlies / hersteltijd>
Laatste herstelproef:     <datum, resultaat>

ONDERHOUD
Taken:                    <indexonderhoud, statistieken, integriteitscontrole, opschonen>
Planning:                 <wanneer, door welke taak>
Monitoring:               <wat wordt bewaakt, alarmdrempels>

TABELLEN (per tabel)
Naam:                     <tabelnaam>
Doel:                     <wat staat erin>
Sleutel:                  <primaire sleutel>
Relaties:                 <foreign keys naar / vanuit>
Bewaartermijn:            <hoelang bewaren, privacygevoelig ja/nee>
Kolommen:                 <naam | type | NULL? | standaard | betekenis>

WIJZIGINGSHISTORIE
Datum | Wijziging | Door | Ticket
```

## Commando's

Kolomgegevens uit het systeem halen als basis voor de datadictionary (MySQL/MariaDB):

```mysql safe
SELECT table_name, column_name, column_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'webshop'
ORDER BY table_name, ordinal_position;
```

Hetzelfde in SQL Server:

```tsql safe
SELECT t.name AS tabel, c.name AS kolom, ty.name AS datatype,
       c.max_length, c.is_nullable
FROM sys.tables t
JOIN sys.columns c ON c.object_id = t.object_id
JOIN sys.types ty  ON ty.user_type_id = c.user_type_id
ORDER BY t.name, c.column_id;
```

Foreign keys uitlezen (MySQL/MariaDB):

```mysql safe
SELECT table_name, column_name, referenced_table_name, referenced_column_name
FROM information_schema.key_column_usage
WHERE table_schema = 'webshop' AND referenced_table_name IS NOT NULL;
```

Foreign keys uitlezen (SQL Server):

```tsql safe
SELECT OBJECT_NAME(parent_object_id) AS tabel, name AS foreign_key,
       OBJECT_NAME(referenced_object_id) AS verwijst_naar
FROM sys.foreign_keys;
```

Grootte per tabel (MySQL/MariaDB), bij benadering:

```mysql safe
SELECT table_name, ROUND((data_length + index_length) / 1024 / 1024, 1) AS mb
FROM information_schema.tables
WHERE table_schema = 'webshop'
ORDER BY (data_length + index_length) DESC;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `information_schema` | Standaardviews met metagegevens; beschikbaar in MySQL/MariaDB en SQL Server |
| `sys.tables` / `sys.columns` | SQL Server-catalogusviews |
| `table_schema` | Naam van de database in MySQL; pas aan |

## Voorbeeld

Een webshopdatabase `webshop` op een MariaDB-server. Het sjabloon bevat doel (webshop), eigenaar (afdeling Verkoop), back-up (dagelijks 02:00, 14 dagen bewaard), en een tabel `orders` met de kolombeschrijvingen die uit de eerste query komen, aangevuld met de betekenis (`status`: open, betaald, geannuleerd).

## Verwachte uitvoer

Voorbeeld van een regel uit de kolomquery:

```text output
table_name | column_name | column_type  | is_nullable | column_default
orders     | status      | varchar(20)  | NO          | NULL
```

## Veelvoorkomende fouten

- **Wachtwoorden in de documentatie.** Noem accounts, nooit geheimen; verwijs naar een wachtwoordkluis.
- **Documentatie die veroudert.** Leg een herzieningsdatum en een trigger vast (bij elke schemawijziging).
- **Alleen technische gegevens.** Zonder betekenis van de kolommen is de documentatie van weinig nut.
- **Geen herstelinformatie.** Een back-up zonder bekende herstelprocedure is niet getest.

## Controle achteraf

- Laat een collega de database aan de hand van het document beschrijven.
- Controleer dat elke tabel en kolom in de documentatie bestaat en omgekeerd.
- Noteer de datum van de laatste herziening.

## Waarschuwingen

> [!WAARSCHUWING] Bewaar de documentatie met een bij de gegevensgevoeligheid passende toegang. Hostnamen, accounts en netwerkindeling zijn bruikbaar voor een aanvaller.

---
id: sql-foutafhandeling-try-catch-handlers
title: Foutafhandeling in SQL: TRY/CATCH en XACT_ABORT (T-SQL) en HANDLER (MySQL)
category: applicaties-databases
subcategory: SQL
description: Fouten opvangen en transacties veilig terugdraaien in stored procedures: BEGIN TRY/CATCH, THROW, XACT_ABORT en XACT_STATE in SQL Server, en DECLARE HANDLER, RESIGNAL en SIGNAL in MySQL/MariaDB.
kind: reference
platform: MySQL / MariaDB, SQL Server
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL]
tags: [try catch, begin try, throw, raiserror, xact_abort, xact_state, error_message, error_number, declare handler, exit handler, signal, resignal, get diagnostics, foutafhandeling, error handling, rollback, stored procedure]
wp: [P2-K1-W3, P2-K1-W2]
related: [tsql-stored-procedures-functies, mysql-stored-procedures-functies, sql-transacties-indexen, sql-isolation-levels-read-committed-snapshot]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Gaat er halverwege een reeks wijzigingen iets mis, dan wil je alles terugdraaien en een bruikbare foutmelding teruggeven. Beide DBMS's bieden daarvoor een mechanisme in stored procedures en scripts, met een andere syntaxis.

## Wanneer gebruik je dit?

- Een procedure voert meerdere `UPDATE`s uit die samen geslaagd of samen mislukt moeten zijn.
- Je wilt een fout loggen en daarna opnieuw laten doorlopen naar de aanroeper.
- Een script mag niet halverwege een halve wijziging achterlaten.

## Commando's

T-SQL: een transactie met `TRY/CATCH`. `SET XACT_ABORT ON` zorgt dat een runtimefout de transactie afbreekt. Met `XACT_STATE()` weet je of terugdraaien kan.

```tsql change
SET XACT_ABORT ON;

BEGIN TRY
  BEGIN TRANSACTION;
    UPDATE rekeningen SET saldo = saldo - 100 WHERE rekening_id = 1;
    UPDATE rekeningen SET saldo = saldo + 100 WHERE rekening_id = 2;
  COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF XACT_STATE() <> 0
    ROLLBACK TRANSACTION;

  DECLARE @fout NVARCHAR(4000) = ERROR_MESSAGE();
  DECLARE @nr   INT            = ERROR_NUMBER();
  PRINT CONCAT('Fout ', @nr, ': ', @fout);

  THROW;
END CATCH;
```

Een eigen foutmelding opwerpen (vanaf SQL Server 2012; het foutnummer moet minimaal 50000 zijn):

```tsql safe
THROW 50001, 'Saldo is ontoereikend.', 1;
```

MySQL/MariaDB: een `EXIT HANDLER` voor `SQLEXCEPTION` draait terug en geeft de fout door.

```mysql change
DELIMITER //
CREATE PROCEDURE overboeken(IN van_id INT, IN naar_id INT, IN bedrag DECIMAL(10,2))
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;
    UPDATE rekeningen SET saldo = saldo - bedrag WHERE rekening_id = van_id;
    UPDATE rekeningen SET saldo = saldo + bedrag WHERE rekening_id = naar_id;
  COMMIT;
END //
DELIMITER ;
```

Een eigen fout in MySQL met `SIGNAL`:

```mysql safe
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Saldo is ontoereikend.';
```

De foutdetails in een handler opvragen (MySQL 5.6.4 en nieuwer):

```mysql safe
GET DIAGNOSTICS CONDITION 1 @sqlstate = RETURNED_SQLSTATE, @fouttekst = MESSAGE_TEXT;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `XACT_ABORT ON` | T-SQL; een runtimefout draait de hele transactie terug |
| `XACT_STATE()` | T-SQL; 1 = commit mogelijk, -1 = alleen rollback mogelijk, 0 = geen transactie |
| `ERROR_MESSAGE()`, `ERROR_NUMBER()` | T-SQL; alleen binnen `CATCH` |
| `THROW;` | T-SQL; zonder argumenten werpt de oorspronkelijke fout opnieuw op |
| `DECLARE EXIT HANDLER` | MySQL; verlaat het blok na de handler |
| `RESIGNAL` | MySQL; geeft de oorspronkelijke fout door |
| `SIGNAL SQLSTATE '45000'` | MySQL; algemene door de gebruiker gedefinieerde fout |

## Voorbeeld

Een overboeking van 100 euro. De eerste `UPDATE` slaagt, de tweede faalt door een ontbrekende rekening of constraint. Zonder foutafhandeling blijft 100 euro "verdwenen"; met de handler wordt de eerste wijziging teruggedraaid.

## Verwachte uitvoer

Voorbeeld van de printregel uit de `CATCH`:

```text output
Fout 547: The UPDATE statement conflicted with the CHECK constraint "ck_saldo_positief".
```

## Veelvoorkomende fouten

- **`ROLLBACK` zonder te controleren.** In `CATCH` kan de transactie al weg zijn; controleer `XACT_STATE()`.
- **Fout inslikken.** Een `CATCH` zonder `THROW` laat de aanroeper denken dat alles lukte.
- **`RAISERROR` en `THROW` door elkaar.** `THROW` is nieuwer en gedraagt zich anders (alle fouten met ernst 16, geen formatteringsopties).
- **Handler zonder `ROLLBACK` in MySQL.** De transactie blijft open staan.
- **`DELIMITER` vergeten bij een procedure.** De client breekt het script af bij de eerste puntkomma.
- **Niet alle fouten zijn op te vangen.** Compilatiefouten in hetzelfde blok en fouten met een zeer hoge ernst breken de verbinding af.

## Controle achteraf

- Veroorzaak bewust een fout (bijvoorbeeld een ongeldige waarde) en controleer dat de eerste `UPDATE` is teruggedraaid.
- Controleer met `SELECT @@TRANCOUNT` dat er geen open transactie achterblijft.
- Test de aanroepende code met de teruggegeven fout.

## Waarschuwingen

> [!LET OP] Een open transactie na een fout houdt locks vast en blokkeert andere gebruikers. Zorg dat elke foutpad een `ROLLBACK` bevat.

---
id: sql-generated-computed-columns
title: Berekende kolommen: GENERATED ALWAYS AS (MySQL) en computed columns (SQL Server)
category: applicaties-databases
subcategory: SQL
description: Een kolom die automatisch uit andere kolommen wordt berekend, VIRTUAL of STORED in MySQL/MariaDB en PERSISTED in SQL Server, met indexering en toepassing om een query sargable te maken.
kind: reference
platform: MySQL 5.7+ / MariaDB 10.2+, SQL Server
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL]
tags: [generated column, computed column, berekende kolom, virtual, stored, persisted, generated always as, afgeleide kolom, index op berekende kolom, functional index, sargable, denormalisatie, volledige naam]
wp: [P2-K1-W3]
related: [sql-sargable-queries-indexgebruik, sql-denormalisatie-afwegingen, sql-create-alter-drop, sql-indexen-verdiepend-ontwerp-onderhoud]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Een berekende kolom (generated of computed column) bevat een waarde die de database zelf uit andere kolommen van dezelfde rij afleidt. Je hoeft de waarde niet bij te houden, dus hij kan niet uit sync raken. Je kunt er een index op leggen, wat handig is om een niet-sargable voorwaarde toch snel te maken.

## Wanneer gebruik je dit?

- Je wilt een totaal of een samengestelde naam niet handmatig bijhouden.
- Je zoekt vaak op een functie van een kolom (bijvoorbeeld het jaar van een datum of de omgekeerde tekst) en wilt daar een index op.
- Je wilt een veld uit een JSON-kolom indexeren.

## Overzicht

| Eigenschap | MySQL / MariaDB | SQL Server |
|---|---|---|
| Syntaxis | `kolom type GENERATED ALWAYS AS (expr) [VIRTUAL\|STORED]` | `kolom AS (expr) [PERSISTED]` |
| Niet opgeslagen | `VIRTUAL` (berekend bij lezen) | Standaard (berekend bij lezen) |
| Opgeslagen | `STORED` | `PERSISTED` |
| Index mogelijk | Ja | Ja (met voorwaarden, bijvoorbeeld een deterministische expressie) |

## Commando's

MySQL/MariaDB: regeltotaal en jaar als berekende kolommen.

```mysql change
CREATE TABLE orderregels (
  regel_id INT AUTO_INCREMENT PRIMARY KEY,
  aantal   INT NOT NULL,
  prijs    DECIMAL(10,2) NOT NULL,
  totaal   DECIMAL(12,2) GENERATED ALWAYS AS (aantal * prijs) STORED
);
```

```mysql change
CREATE TABLE orders (
  order_id   INT AUTO_INCREMENT PRIMARY KEY,
  besteld_op DATE NOT NULL,
  jaar       SMALLINT GENERATED ALWAYS AS (YEAR(besteld_op)) VIRTUAL,
  INDEX idx_orders_jaar (jaar)
);
```

SQL Server: dezelfde ideeen met `PERSISTED` en een index.

```tsql change
CREATE TABLE orderregels (
  regel_id INT IDENTITY(1,1) PRIMARY KEY,
  aantal   INT NOT NULL,
  prijs    DECIMAL(10,2) NOT NULL,
  totaal   AS (aantal * prijs) PERSISTED
);
```

```tsql change
ALTER TABLE orders ADD jaar AS (YEAR(besteld_op)) PERSISTED;
CREATE INDEX idx_orders_jaar ON orders (jaar);
```

Query gebruikt de index op de berekende kolom in plaats van een functie op `besteld_op`:

```sql safe
SELECT COUNT(*) FROM orders WHERE jaar = 2026;
```

Kolommen controleren:

```mysql safe
SELECT column_name, generation_expression, extra
FROM information_schema.columns
WHERE table_name = 'orderregels' AND generation_expression <> '';
```

```tsql safe
SELECT name, definition, is_persisted
FROM sys.computed_columns
WHERE object_id = OBJECT_ID('orderregels');
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `VIRTUAL` | MySQL; niet opgeslagen, berekend bij lezen |
| `STORED` | MySQL; fysiek opgeslagen, wordt bij elke schrijfactie bijgewerkt |
| `PERSISTED` | T-SQL; fysiek opgeslagen |
| Expressie | Mag alleen kolommen van dezelfde rij en deterministische functies gebruiken |

## Voorbeeld

Een orderregel met aantal 3 en prijs 19.95 geeft automatisch `totaal` 59.85. Wijzig je het aantal in 4, dan is `totaal` direct 79.80 zonder extra `UPDATE`.

## Verwachte uitvoer

Voorbeeld van een foutmelding bij een poging om de berekende kolom zelf te schrijven:

```text output
MySQL: ERROR 3105 (HY000): The value specified for generated column 'totaal' in table 'orderregels' is not allowed.
SQL Server: Msg 271, Level 16: The column "totaal" cannot be modified because it is either a computed column or is the result of a UNION operator.
```

## Veelvoorkomende fouten

- **Waarde direct inschrijven.** Een berekende kolom accepteert geen eigen waarde.
- **Niet-deterministische expressie.** Functies als `NOW()` of `GETDATE()` kunnen niet in een indexeerbare berekende kolom.
- **Verwijzing naar een andere tabel.** Niet toegestaan; gebruik een view of een trigger.
- **Versie.** Generated columns bestaan in MySQL vanaf 5.7 en MariaDB vanaf 10.2.
- **Opslagkeuze.** `STORED` of `PERSISTED` kost ruimte en schrijftijd; `VIRTUAL` kost rekentijd bij lezen.

## Controle achteraf

- Voeg een rij in en lees de berekende waarde.
- Controleer met het plan dat de index op de berekende kolom wordt gebruikt.
- Controleer de definities met de systeemqueries hierboven.

## Waarschuwingen

> [!TIP] In MySQL 8.0.13 en nieuwer kun je ook een functionele index maken (index op een expressie) zonder aparte kolom; een berekende kolom blijft handig voor zichtbaarheid en hergebruik.

---
id: sql-materialized-views-indexed-views-concept
title: Gematerialiseerde views: MATERIALIZED VIEW, indexed view en alternatieven in MySQL
category: applicaties-databases
subcategory: SQL
description: Een view waarvan het resultaat is opgeslagen: PostgreSQL MATERIALIZED VIEW, SQL Server indexed view (SCHEMABINDING) en hoe je het in MySQL/MariaDB nabootst met een samenvattingstabel.
kind: concept
platform: PostgreSQL, SQL Server, MySQL / MariaDB
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL, PostgreSQL]
tags: [materialized view, gematerialiseerde view, indexed view, geindexeerde view, schemabinding, refresh materialized view, samenvattingstabel, view, rapportage, caching, count_big, unique clustered index, concurrently]
wp: [P2-K1-W3, P2-K1-W2]
related: [sql-views-stored-procedures-triggers, sql-denormalisatie-afwegingen, sql-indexen-verdiepend-ontwerp-onderhoud, postgresql-mysql-sql-server-verschillen]
status: general
source: PostgreSQL documentatie (hoofdpagina, niet live gecontroleerd) | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd
source: SQL Server documentatie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/ | unverified | niet live gecontroleerd
---
## Doel

Een gewone view slaat alleen de query op; bij elk gebruik wordt de onderliggende data opnieuw berekend. Een **gematerialiseerde view** slaat het resultaat zelf op, zodat een dure aggregatie maar een keer wordt uitgevoerd. De prijs is dat het opgeslagen resultaat kan verouderen of bij elke schrijfactie moet worden bijgewerkt.

## Wanneer gebruik je dit?

- Een dashboard toont telkens dezelfde zware aggregatie over miljoenen rijen.
- De brongegevens veranderen veel minder vaak dan het resultaat wordt gelezen.
- Je wilt weten wat je in MySQL kunt doen, dat geen ingebouwde gematerialiseerde view heeft.

## Overzicht

| DBMS | Ondersteuning | Bijwerken |
|---|---|---|
| PostgreSQL | `CREATE MATERIALIZED VIEW` | Handmatig met `REFRESH MATERIALIZED VIEW` |
| SQL Server | Indexed view (view met unieke geclusterde index) | Automatisch bij elke wijziging in de brontabellen |
| MySQL / MariaDB | Geen ingebouwd | Samenvattingstabel met een geplande taak of triggers |

## Commando's

PostgreSQL:

```sql change
CREATE MATERIALIZED VIEW omzet_per_maand AS
SELECT date_trunc('month', besteld_op) AS maand, SUM(totaal) AS omzet
FROM orders
GROUP BY date_trunc('month', besteld_op);
```

Verversen. Tijdens het verversen is de view geblokkeerd voor lezen, tenzij je `CONCURRENTLY` gebruikt (daarvoor is een unieke index op de view nodig):

```sql change
REFRESH MATERIALIZED VIEW omzet_per_maand;
```

SQL Server: indexed view. De view moet `WITH SCHEMABINDING` zijn, tabellen met tweedelige namen aanspreken en bij een `GROUP BY` ook `COUNT_BIG(*)` bevatten.

```tsql change
CREATE VIEW dbo.v_omzet_per_klant
WITH SCHEMABINDING
AS
SELECT klant_id, COUNT_BIG(*) AS aantal, SUM(totaal) AS omzet
FROM dbo.orders
GROUP BY klant_id;
GO

CREATE UNIQUE CLUSTERED INDEX ix_v_omzet_per_klant
ON dbo.v_omzet_per_klant (klant_id);
```

MySQL/MariaDB: samenvattingstabel als alternatief, periodiek volledig opnieuw gevuld (bijvoorbeeld door een `EVENT` of een externe planner).

```mysql change
CREATE TABLE omzet_per_klant (
  klant_id INT PRIMARY KEY,
  aantal   INT NOT NULL,
  omzet    DECIMAL(14,2) NOT NULL,
  bijgewerkt_op DATETIME NOT NULL
);
```

```mysql change
REPLACE INTO omzet_per_klant (klant_id, aantal, omzet, bijgewerkt_op)
SELECT klant_id, COUNT(*), SUM(totaal), NOW()
FROM orders
GROUP BY klant_id;
```

Opmerking: `REPLACE` verwijdert klanten die niet meer in de bron staan niet; voeg dan eerst een `DELETE` of `TRUNCATE` toe.

Lezen is voor alle varianten gewoon een `SELECT`:

```sql safe
SELECT * FROM omzet_per_klant WHERE klant_id = 42;
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `WITH SCHEMABINDING` | Bindt de view aan het schema van de tabellen; die kunnen dan niet zomaar wijzigen |
| `COUNT_BIG(*)` | Vereist in een geindexeerde aggregatieview |
| `REFRESH MATERIALIZED VIEW ... CONCURRENTLY` | PostgreSQL; verversen zonder lezers te blokkeren |
| `bijgewerkt_op` | Kolom die toont hoe oud de samenvatting is |

## Voorbeeld

Een orderoverzicht over 50 miljoen regels duurt 30 seconden. Een samenvattingstabel met 20.000 klantregels, 's nachts vernieuwd, geeft hetzelfde overzicht in milliseconden, met als nadeel dat de cijfers tot een dag oud kunnen zijn.

## Verwachte uitvoer

Voorbeeld van een regel uit de samenvattingstabel:

```text output
klant_id | aantal | omzet   | bijgewerkt_op
42       | 17     | 5230.40 | 2026-12-01 02:00:05
```

## Veelvoorkomende fouten

- **Verouderde cijfers.** Een gematerialiseerde view of samenvattingstabel toont de stand van de laatste verversing; laat de leeftijd zien.
- **Indexed view met niet-toegestane constructies.** Er gelden strenge regels (geen `LEFT JOIN`, beperkingen op aggregaten); de `CREATE INDEX` mislukt dan met een foutmelding.
- **`SCHEMABINDING` blokkeert wijzigingen.** Een `ALTER TABLE` mislukt zolang de view bestaat.
- **Schrijfvertraging.** Een indexed view moet bij elke schrijfactie op de brontabel worden bijgewerkt.
- **Geen unieke index voor `CONCURRENTLY`.** PostgreSQL weigert dan.

## Controle achteraf

- Vergelijk de gematerialiseerde cijfers met een directe aggregatie op de brontabel.
- Meet het effect op schrijfsnelheid van de brontabel (SQL Server).
- Controleer dat de verversing of planner is ingesteld en monitor mislukte runs.

## Waarschuwingen

> [!LET OP] Een indexed view in SQL Server maakt elke `INSERT`, `UPDATE` en `DELETE` op de brontabel duurder. Gebruik hem voor tabellen die veel gelezen en weinig geschreven worden.

---
id: sql-dynamic-sql-veilig-uitvoeren
title: Dynamic SQL veilig uitvoeren: sp_executesql (T-SQL) en PREPARE (MySQL)
category: applicaties-databases
subcategory: SQL
description: SQL-tekst tijdens het uitvoeren opbouwen en veilig uitvoeren met parameters via sp_executesql en QUOTENAME in SQL Server en PREPARE/EXECUTE in MySQL/MariaDB, met aandacht voor SQL-injectie.
kind: reference
platform: MySQL / MariaDB, SQL Server
difficulty: gevorderd
tech: [SQL, MySQL, T-SQL]
tags: [dynamic sql, dynamisch sql, sp_executesql, exec, quotename, prepare, execute, deallocate prepare, sql injectie, parameters, kolomnaam variabel, tabelnaam variabel, prepared statement, execute immediate]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-injectie-voorkomen-prepared-statements, tsql-stored-procedures-functies, mysql-stored-procedures-functies, sql-foutafhandeling-try-catch-handlers]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

Soms staat niet vast welke tabel, kolom of voorwaarde een query gebruikt tot het moment van uitvoeren. **Dynamic SQL** bouwt de SQL-tekst tijdens het uitvoeren op. Dat is krachtig maar gevaarlijk: een samengevoegde tekst met gebruikersinvoer is de klassieke oorzaak van SQL-injectie. Dit artikel toont de veilige manier: waarden als parameters, namen met quoting.

## Wanneer gebruik je dit?

- Een beheerscript moet voor elke tabel uit een lijst dezelfde opdracht uitvoeren.
- Een zoekscherm bouwt een `WHERE` uit optionele filters.
- Een procedure moet een tabelnaam als parameter accepteren.

## Commando's

SQL Server: veilige waarde-parameter met `sp_executesql`. De waarde wordt nooit in de tekst geplakt.

```tsql safe
DECLARE @sql NVARCHAR(MAX) =
  N'SELECT order_id, totaal FROM dbo.orders WHERE klant_id = @klant AND status = @status';

EXEC sp_executesql @sql,
     N'@klant INT, @status NVARCHAR(20)',
     @klant = 42, @status = N'betaald';
```

SQL Server: een tabelnaam als variabele. Namen kunnen geen parameter zijn; gebruik `QUOTENAME` om ze veilig te quoten, en controleer vooraf of de tabel bestaat.

```tsql safe
DECLARE @tabel SYSNAME = N'orders';
DECLARE @sql NVARCHAR(MAX);

IF OBJECT_ID(QUOTENAME(N'dbo') + N'.' + QUOTENAME(@tabel), 'U') IS NOT NULL
BEGIN
  SET @sql = N'SELECT COUNT(*) AS aantal FROM dbo.' + QUOTENAME(@tabel);
  EXEC sp_executesql @sql;
END
```

MySQL/MariaDB: `PREPARE` met een `?`-plaatshouder en `EXECUTE ... USING`.

```mysql safe
SET @sql = 'SELECT order_id, totaal FROM orders WHERE klant_id = ? AND status = ?';
PREPARE stmt FROM @sql;
SET @klant = 42, @status = 'betaald';
EXECUTE stmt USING @klant, @status;
DEALLOCATE PREPARE stmt;
```

MySQL: een tabelnaam kan niet met `?`; je moet de tekst samenstellen. Valideer de naam eerst tegen een lijst of tegen `information_schema`:

```mysql safe
SELECT table_name FROM information_schema.tables
WHERE table_schema = DATABASE() AND table_name = 'orders';
```

Gevaarlijk patroon: waarde in de tekst plakken (niet doen).

```tsql danger
DECLARE @naam NVARCHAR(100) = N'x'' OR 1=1 --';
EXEC (N'SELECT * FROM klanten WHERE naam = ''' + @naam + N'''');
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `sp_executesql @sql, @params, @waarden` | Voert tekst uit met echte parameters, plan kan hergebruikt worden |
| `EXEC (@sql)` | Voert tekst uit zonder parameters; kwetsbaar als er gebruikersinvoer in zit |
| `QUOTENAME(naam)` | Plaatst een identifier tussen blokhaken en ontsnapt speciale tekens |
| `PREPARE ... FROM` | MySQL; bereidt een statement voor met plaatshouders |
| `EXECUTE ... USING` | Voert het voorbereide statement uit met waarden |

## Voorbeeld

Een zoekprocedure krijgt `@status` en voegt de voorwaarde alleen toe als de waarde is ingevuld. De waarde gaat als parameter mee; alleen de aanwezigheid van het filter bepaalt de tekst, niet de inhoud.

## Verwachte uitvoer

Voorbeeld van het resultaat van de MySQL-prepared query:

```text output
order_id | totaal
1        | 938.90
2        | 49.00
```

## Veelvoorkomende fouten

- **Waarden aan elkaar plakken.** Opent de deur voor SQL-injectie; gebruik parameters.
- **Namen zonder `QUOTENAME`.** Een tabelnaam met een spatie of kwaadaardige tekens kan de query breken of misbruikt worden.
- **Variabelen in de tekst vergeten door te geven.** In `sp_executesql` zijn variabelen van de buitenste batch niet zichtbaar; geef ze via de parameterlijst door.
- **`NVARCHAR` vs `VARCHAR`.** `sp_executesql` verwacht een Unicode-tekst; een `VARCHAR`-variabele geeft een foutmelding.
- **MySQL `PREPARE` zonder `DEALLOCATE`.** Houdt een statement in de sessie vast tot de verbinding sluit.
- **Rechten.** Dynamic SQL draait met de rechten van de uitvoerende gebruiker (of de eigenaar bij een module met `EXECUTE AS`); dat kan onbedoeld ruimer zijn.

## Controle achteraf

- Toets de procedure met invoer als `' OR 1=1 --`; het resultaat mag niet breder worden.
- Print de opgebouwde tekst voordat je uitvoert (`PRINT @sql`) en lees hem na.
- Controleer dat alleen noodzakelijke rechten zijn toegekend.

## Waarschuwingen

> [!GEVAAR] Plak nooit onbewerkte gebruikersinvoer in een SQL-tekst. Waarden horen in parameters; namen horen door `QUOTENAME` of een witte lijst te gaan.

---
id: sql-like-wildcards-patroon-zoeken
title: Zoeken op patronen: LIKE, wildcards, REGEXP en PATINDEX
category: applicaties-databases
subcategory: SQL
description: Tekst zoeken op patronen met LIKE (%, _ en in T-SQL ook tekenreeksen), ESCAPE, REGEXP in MySQL/MariaDB en PATINDEX in SQL Server, met aandacht voor hoofdlettergevoeligheid en indexgebruik.
kind: reference
platform: MySQL / MariaDB, SQL Server
difficulty: beginner
tech: [SQL, MySQL, T-SQL]
tags: [like, wildcard, joker, percent, underscore, escape, regexp, rlike, patindex, charindex, patroon zoeken, tekst zoeken, begint met, bevat, eindigt op, case insensitive, full-text, contains]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-select-basis, sql-sargable-queries-indexgebruik, sql-string-datumfuncties-per-dbms, sql-collation-karakterset-utf8mb4]
status: general
source: MySQL 8.4 Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/refman/8.4/en/ | unverified | niet live gecontroleerd
source: Transact-SQL referentie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/en-us/sql/t-sql/ | unverified | niet live gecontroleerd
---
## Doel

`LIKE` vergelijkt tekst met een patroon. Twee jokertekens zijn standaard: `%` (nul of meer tekens) en `_` (precies een teken). SQL Server kent daarnaast tekenklassen met blokhaken. Voor echte reguliere expressies heeft MySQL `REGEXP`; SQL Server heeft geen regex.

## Wanneer gebruik je dit?

- Je zoekt klanten waarvan de naam met een bepaalde tekst begint of die tekst bevat.
- Je zoekt een vast formaat (postcode, productcode).
- Je zoekt een letterlijk `%` of `_` in de tekst.

## Commando's

Begint met, bevat, eindigt op:

```sql safe
SELECT naam FROM klanten WHERE naam LIKE 'Jans%';
SELECT naam FROM klanten WHERE naam LIKE '%sen%';
SELECT naam FROM klanten WHERE naam LIKE '%sen';
```

Een enkel teken met `_`. Dit vindt `A-100` tot en met `A-199`, maar ook elke andere drie tekens na het streepje:

```sql safe
SELECT artikelnr FROM producten WHERE artikelnr LIKE 'A-1__';
```

Letterlijk `%` of `_` zoeken met `ESCAPE`:

```sql safe
SELECT omschrijving FROM producten WHERE omschrijving LIKE '%100\%%' ESCAPE '\';
```

T-SQL: tekenklassen en uitsluiting (alleen SQL Server):

```tsql safe
SELECT postcode FROM adressen WHERE postcode LIKE '[1-9][0-9][0-9][0-9][A-Z][A-Z]';
SELECT naam FROM klanten WHERE naam LIKE '[^A-C]%';
```

MySQL/MariaDB: `REGEXP` voor een volledige regex (MariaDB en MySQL verschillen in de regexbibliotheek; test de patronen):

```mysql safe
SELECT postcode FROM adressen WHERE postcode REGEXP '^[1-9][0-9]{3} ?[A-Z]{2}$';
```

T-SQL: positie van een patroon met `PATINDEX` (0 als niet gevonden):

```tsql safe
SELECT naam, PATINDEX('%[0-9]%', naam) AS positie_cijfer FROM producten;
```

Hoofdlettergevoeligheid expliciet afdwingen (T-SQL met een binaire of CS-collation):

```tsql safe
SELECT naam FROM klanten WHERE naam LIKE 'jans%' COLLATE Latin1_General_CS_AS;
```

MySQL met een binaire vergelijking:

```mysql safe
SELECT naam FROM klanten WHERE naam LIKE BINARY 'jans%';
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `%` | Nul of meer willekeurige tekens |
| `_` | Precies een willekeurig teken |
| `[abc]`, `[a-c]`, `[^abc]` | Alleen T-SQL: een teken uit de verzameling, het bereik of juist niet daarin |
| `ESCAPE 'x'` | Maakt het teken `x` tot ontsnappingsteken in het patroon |
| `REGEXP` / `RLIKE` | MySQL/MariaDB; reguliere expressie |
| `PATINDEX` | T-SQL; startpositie van een patroon of 0 |

## Voorbeeld

Zoeken op `LIKE 'Jans%'` vindt `Jansen` en `Janssen`. In een collation zonder hoofdlettergevoeligheid (`_ci`) vindt het ook `JANSEN`.

## Verwachte uitvoer

Voorbeeld voor `LIKE '%sen%'` op de oefenklanten:

```text output
naam
Jansen
```

## Veelvoorkomende fouten

- **Een patroon met beginnend `%` verwacht snel te zijn.** `LIKE '%sen'` kan geen gewone index gebruiken en scant de kolom; zie het artikel over sargable queries.
- **Letterlijk `%` of `_` vergeten te escapen.** `LIKE '100%'` vindt alles dat met 100 begint, ook `1000 stuks`.
- **Verwachting dat `LIKE` hoofdlettergevoelig is.** Dat hangt af van de collation; in veel standaardinstellingen is het dat niet.
- **Spaties bij `CHAR`.** Een `CHAR(20)`-kolom bevat opvulspaties; vergelijk met `RTRIM` of gebruik `VARCHAR`.
- **Regex-syntaxis in T-SQL.** `REGEXP` bestaat niet in SQL Server; gebruik `LIKE`, `PATINDEX` of verwerk de tekst in de applicatie.
- **Inhoudelijk zoeken in grote teksten.** Gebruik full-text search (`FULLTEXT` in MySQL, `CONTAINS` in SQL Server) in plaats van `LIKE '%woord%'`.

## Controle achteraf

- Test het patroon op een kleine set met bekende uitkomsten.
- Controleer het aantal rijen met en zonder het patroon.
- Controleer het plan als de query traag is.

## Waarschuwingen

> [!LET OP] Een patroon uit gebruikersinvoer bevat mogelijk `%` of `_`. Ontsnap die tekens of gebruik een parameter, en laat de gebruiker niet zelf een `%` aan het begin plaatsen op een grote tabel.

