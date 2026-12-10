---
id: appdb-db-backup-consistency-lvm-snapshots
title: Consistente database-snapshots maken met LVM en VSS
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit waarom een rauwe bestandskopie van een draaiende database corrupt raakt en hoe je met LVM-snapshots of Windows VSS een consistente back-up maakt.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [LVM, Windows VSS, PostgreSQL, SQL Server]
tags: [backup, snapshot, lvm, vss, consistentie, crash-recovery, wal, databasebeheer]
wp: [B1-K3-W1, P2-K1-W3]
related: [database-backupstrategie-rpo-rto, database-backup-compressie-encryptie-testen, appdb-db-decommissioning-archiveren-verwijderen]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/backup-file.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een draaiende database schrijft continu naar datablokken in het geheugen en naar transactielogs op schijf. Als je datamappen direct kopieert met `cp`, `tar` of `rsync`, ontstaat vrijwel altijd een corrupte back-up. Met volume-snapshots via LVM (Linux) of Volume Shadow Copy Service (Windows VSS) maak je op één exact tijdstip een consistente kopie zonder de database te stoppen.

## Werking en kernbegrippen

Een rauwe bestandskopie duurt minuten tot uren. Terwijl het eerste databestand wordt gekopieerd, wijzigt de database al andere tabellen, indexen en Write-Ahead Logs (WAL). Het resultaat bevat halve pagina's (torn pages) en logbestanden die niet meer aansluiten op de databestanden.

Volume-snapshots lossen dit op met copy-on-write (CoW): op het moment van de snapshot bevriest het opslagsysteem de metadata van het volledige volume in enkele milliseconden. Alleen nieuwe wijzigingen worden apart opgeslagen in de snapshot-ruimte.

| Back-upmethode | Consistentieniveau | Database-downtime | Belangrijkste voorwaarde |
| --- | --- | --- | --- |
| Rauwe kopie (`cp` / `rsync`) | Inconsistent (corrupt) | Geen | Alleen bruikbaar als database volledig gestopt is |
| LVM-snapshot (alleen volume) | Crash-consistent | Geen | Data- en WAL-directory moeten op hetzelfde volume staan |
| LVM-snapshot + `pg_backup_start` | Applicatie-consistent | Geen | Archivering van WAL (`archive_mode = on`) actief |
| Windows VSS met DB-writer | Applicatie-consistent | Korte I/O-freeze (ms) | Geïnstalleerde en gezonde SQL Server VSS Writer |

## Stappenplan voor LVM-snapshot en VSS-controle

Controleer op Linux eerst of de volume group voldoende vrije ruimte heeft voor de copy-on-write snapshot. Reserveer minimaal 10 tot 20 procent van het volume, afhankelijk van de schrijfbelasting tijdens het kopiëren.

```bash safe
# Controleer vrije ruimte in de LVM volume group
sudo vgs
sudo lvs -o lv_name,vg_name,lv_size,origin,data_percent
```

Voor een applicatie-consistente PostgreSQL-snapshot open je een sessie die tijdens de snapshot open blijft, maak je de LVM-snapshot aan en sluit je het back-upvenster weer af.

```sql admin
-- In psql-sessie 1 (laat deze sessie open tot na lvcreate)
SELECT pg_backup_start(label => 'lvm_nightly_snapshot', fast => false);
```

Maak in een tweede terminal direct de LVM-snapshot aan, koppel deze read-only en kopieer de data naar de back-uplocatie.

```bash change
# Maak een 10 GB snapshot van het PostgreSQL-datavolume
sudo lvcreate -L 10G -s -n pgdata_snap /dev/vg_data/lv_pgdata

# Koppel de snapshot read-only (gebruik nouuid bij XFS)
sudo mkdir -p /mnt/pgdata_snap
sudo mount -o ro,nouuid /dev/vg_data/lv_pgdata_snap /mnt/pgdata_snap

# Kopieer bestanden naar back-upopslag
sudo rsync -a --delete /mnt/pgdata_snap/ /backup/pgdata_base/
```

Sluit direct na `lvcreate` het back-upvenster in PostgreSQL en ruim na het kopiëren de snapshot direct op zodat de CoW-ruimte niet volloopt.

```sql admin
-- In psql-sessie 1 direct na lvcreate uitvoeren
SELECT * FROM pg_backup_stop(wait_for_archive => true);
```

```bash change
# Ontkoppel en verwijder de tijdelijke LVM-snapshot
sudo umount /mnt/pgdata_snap
sudo lvremove -f /dev/vg_data/lv_pgdata_snap
```

Op Windows-servers met SQL Server controleer je vooraf of de `SqlServerWriter` actief en foutloos is voordat de back-upsoftware een VSS-snapshot triggert.

```powershell safe
vssadmin list writers | Select-String -Pattern "Writer name|State|Last error" -Context 0,1
```

## Voorbeeld

Bij een geslaagde LVM-snapshot en een gezonde Windows VSS-configuratie zie je onderstaande uitvoer.

```text output
  Logical volume "pgdata_snap" created.
  LV          VG      LSize   Origin    Data%
  lv_pgdata   vg_data 200.00g
  pgdata_snap vg_data  10.00g lv_pgdata 4.12

Writer name: 'SqlServerWriter'
   State: [1] Stable
   Last error: No error
```

De kolom `Data%` toont dat slechts 4,12 procent van de gereserveerde snapshot-ruimte is verbruikt tijdens de kopieeractie.

## Veelvoorkomende fouten

- Databestanden en WAL/transactielogs op twee aparte LVM-volumes plaatsen en na elkaar snapshotten, waardoor de snapshot alsnog inconsistent is.
- De LVM-snapshot vergeten te verwijderen (`lvremove`), waardoor `Data%` naar 100 procent loopt en de snapshot ongeldig (`Invalid`) wordt met mogelijke schrijfvertraging op het bronvolume.
- Een XFS-snapshot mounten zonder `-o ro,nouuid`, waardoor Linux weigert te mounten wegens een dubbele bestandssysteem-UUID.
- Het `backup_label`-bestand uit de uitvoer van `pg_backup_stop()` niet meeschrijven bij een niet-exclusieve back-up, waardoor PostgreSQL bij herstel het verkeerde startpunt in de WAL kiest.

## Controle achteraf

Verifieer dat er geen oude LVM-snapshots meer actief zijn en test het herstel periodiek door de gekopieerde datamap op een testserver te starten en de crash-recovery in het logbestand te controleren.

```bash safe
sudo lvs -o lv_name,origin,snap_percent
```

---
id: appdb-db-character-encoding-latin1-utf8-herstel
title: Mojibake en dubbele UTF-8-encoding in databases herstellen
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Laat zien hoe je verminkte tekens (mojibake) en dubbele UTF-8/Latin1-encoding in MySQL en MariaDB diagnosticeert en gecontroleerd herstelt.
kind: troubleshooting
platform: MySQL / MariaDB
difficulty: gevorderd
tech: [MySQL, MariaDB, UTF-8, utf8mb4, Latin1]
tags: [mojibake, encoding, utf8mb4, latin1, collation, karakterset, datamigratie, troubleshooting]
wp: [B1-K2-W2, B1-K3-W2]
related: [database-collation-charset-utf8mb4-problemen, sql-datatypes-vergelijking-dbms, appdb-db-backup-consistency-lvm-snapshots]
status: practice
errorcodes: []
source: MySQL Reference Manual | https://dev.mysql.com/doc/refman/8.0/en/charset-unicode-utf8mb4.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer speciale tekens zoals `é`, `ë` of `€` in de applicatie plotseling verschijnen als `Ã©`, `Ã«` of `â‚¬`, is er sprake van mojibake door een karakterset-mismatch. Dit artikel helpt je de exacte byte-oorzaak vast te stellen en de opgeslagen tekst zonder dataverlies te herstellen.

## Werking en kernbegrippen

Mojibake ontstaat meestal op twee manieren: een UTF-8-bytestroom is via een `latin1`-verbinding weggeschreven in een `latin1`-kolom, of die bytes zijn later nogmaals als `latin1` gelezen en naar `utf8mb4` geconverteerd (dubbele encoding). Het blind uitvoeren van `ALTER TABLE ... CONVERT TO CHARACTER SET utf8mb4` op vervuilde data maakt het probleem erger omdat MySQL de foutieve tekens opnieuw omzet.

| Symptoom in query | Hex-representatie van `é` | Oorzaak | Juiste herstelactie |
| --- | --- | --- | --- |
| `é` (correct) | `C3A9` | Correcte UTF-8 in `utf8mb4`-kolom | Geen actie nodig |
| `Ã©` in `latin1`-kolom | `C3A9` | UTF-8-bytes direct in `latin1` opgeslagen | Kolom naar `VARBINARY` en daarna naar `utf8mb4` |
| `Ã©` in `utf8mb4`-kolom | `C383C2A9` | Dubbele UTF-8-encoding | Bytes terugcasten via `BINARY(CONVERT(... USING latin1))` |
| `?` of `` | `3F` of `EFBFBD` | Tekens vervangen bij verliesgevende conversie | Niet herstelbaar uit kolom; herstel uit back-up |

## Diagnose en herstelstappen

Controleer eerst de server- en verbindingsinstellingen en inspecteer de ruwe bytes van een verdachte kolom met `HEX()`, `LENGTH()` (aantal bytes) en `CHAR_LENGTH()` (aantal tekens).

```sql safe
SHOW VARIABLES LIKE 'character_set%';

SELECT
  id,
  klantnaam,
  CHAR_LENGTH(klantnaam) AS tekens,
  LENGTH(klantnaam) AS bytes,
  HEX(klantnaam) AS hex_waarde
FROM klanten
WHERE klantnaam LIKE '%Ã%' OR klantnaam LIKE '%â€%'
LIMIT 10;
```

Maak altijd eerst een volledige back-up en test het herstel op een kopietabel voordat je productiedata aanpast. Bij dubbele UTF-8-encoding in een `utf8mb4`-kolom bekijk je eerst het voorgestelde resultaat met een `SELECT`.

```sql safe
SELECT
  id,
  klantnaam AS oud,
  CONVERT(BINARY(CONVERT(klantnaam USING latin1)) USING utf8mb4) AS hersteld
FROM klanten
WHERE klantnaam REGEXP 'Ã[¤¶¼©¨¡¢£§ª«®¯°±²³µ¹º»]|â€';
```

Als de voorvertoning klopt en geen `NULL`-waarden oplevert, voer je de update uit in een transactie. Beperk de `WHERE`-clausule strikt tot de getroffen rijen zodat al correcte `utf8mb4`-rijen niet beschadigen.

```sql admin
START TRANSACTION;

UPDATE klanten
SET klantnaam = CONVERT(BINARY(CONVERT(klantnaam USING latin1)) USING utf8mb4)
WHERE klantnaam REGEXP 'Ã[¤¶¼©¨¡¢£§ª«®¯°±²³µ¹º»]|â€'
  AND CONVERT(BINARY(CONVERT(klantnaam USING latin1)) USING utf8mb4) IS NOT NULL;

-- Controleer het aantal aangepaste rijen en enkele voorbeelden
SELECT id, klantnaam FROM klanten WHERE id IN (104, 219);
COMMIT;
```

Zorg daarna dat de MySQL-configuratie en alle applicatie-verbindingen consequent `utf8mb4` afdwingen zodat het probleem niet terugkeert.

```ini change
[mysqld]
character-set-server = utf8mb4
collation-server = utf8mb4_unicode_ci

[client]
default-character-set = utf8mb4
```

## Voorbeeld

Onderstaande uitvoer laat het verschil zien tussen een dubbel gecodeerde waarde (`C383C2A9` voor `Ã©`) en het herstelde resultaat (`C3A9` voor `é`).

```text output
+-----+---------------+--------+-------+----------------------------+
| id  | klantnaam     | tekens | bytes | hex_waarde                 |
+-----+---------------+--------+-------+----------------------------+
| 104 | CafÃ© De Zon  |     13 |    15 | 436166C383C2A9204465205A6F6E|
+-----+---------------+--------+-------+----------------------------+

+-----+---------------+---------------+
| id  | oud           | hersteld      |
+-----+---------------+---------------+
| 104 | CafÃ© De Zon  | Café De Zon   |
+-----+---------------+---------------+
```

## Veelvoorkomende fouten

- De herstel-update op de volledige tabel uitvoeren zonder `WHERE`-filter, waardoor reeds correcte `utf8mb4`-tekens (zoals emoji's of eurotekens) worden afgekapt of naar `NULL` veranderen.
- `mysqldump` uitvoeren zonder `--default-character-set=utf8mb4`, waardoor een back-up van een defecte database bij het terugzetten nog een extra conversielaag krijgt.
- De tabel aanpassen naar `utf8mb4`, maar in de applicatie-connection string vergeten `charset=utf8mb4` in te stellen.
- Het verouderde MySQL-charset `utf8` (`utf8mb3`) kiezen in plaats van `utf8mb4`, waardoor 4-byte tekens zoals emoji's foutmeldingen geven.

## Controle achteraf

Controleer na het doorvoeren dat er geen kolommen meer op `latin1` staan en dat nieuwe invoer met diacritische tekens en eurotekens als exacte UTF-8-bytes wordt opgeslagen.

```sql safe
SELECT table_name, column_name, character_set_name, collation_name
FROM information_schema.columns
WHERE table_schema = DATABASE()
  AND character_set_name IS NOT NULL
  AND character_set_name <> 'utf8mb4';
```

---
id: appdb-db-connection-string-pooling-timeouts
title: Connection string-parameters voor pooling en timeouts instellen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Verklaart de werking en afstemming van connection string-parameters zoals Min/Max Pool Size, Command Timeout en Connection Lifetime.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ADO.NET, HikariCP, PostgreSQL, SQL Server]
tags: [connection-string, connection-pooling, timeout, max-pool-size, command-timeout, connection-lifetime, applicatiebeheer]
wp: [P2-K1-W3, B1-K3-W2]
related: [odbc-jdbc-connection-strings-beheer, database-connection-pool-uitputting-diagnose, appdb-db-synthetic-monitoring-canary-query]
status: practice
errorcodes: []
source: Microsoft Learn SQLClient & HikariCP Docs | https://learn.microsoft.com/en-us/dotnet/framework/data/adonet/sql-server-connection-pooling | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een verkeerd ingestelde connection string veroorzaakt bij belastingpieken wachttijden, uitgeputte connection pools of overbelaste databaseservers. Door pooling- en timeout-parameters bewust op de applicatie en database af te stemmen, blijven responstijden voorspelbaar en worden afgebroken verbindingen netjes hersteld.

## Werking en kernbegrippen

Het opzetten van een nieuwe TCP- en TLS-verbinding inclusief authenticatie kost de database veel CPU en tijd. Een connection pool houdt daarom open verbindingen vast en hergebruikt deze tussen verzoeken. Elke applicatie-instantie (pod, container of IIS-worker) heeft echter zijn eigen pool. Vermenigvuldig dus altijd `Max Pool Size` met het aantal applicatie-instanties en vergelijk dat met `max_connections` op de database.

| Parameter (.NET / Npgsql) | Equivalent (HikariCP) | Richtwaarde | Functie en risico bij verkeerde waarde |
| --- | --- | --- | --- |
| `Min Pool Size` | `minimumIdle` | `5` tot `10` | Houdt warme verbindingen klaar; te hoog verspilt DB-geheugen |
| `Max Pool Size` | `maximumPoolSize` | `15` tot `50` per instantie | Begrenst gelijktijdige DB-sessies; te hoog veroorzaakt context-switching |
| `Connect Timeout` | `connectionTimeout` | `15` tot `30` sec | Maximale wachttijd op een vrije pool- of TCP-verbinding |
| `Command Timeout` | `socketTimeout` (driver) | `30` sec (OLTP) | Maximale looptijd van één SQL-query; voorkomt vastgelopen threads |
| `Connection Lifetime` | `maxLifetime` | `300` tot `1800` sec | Ververst oude verbindingen na failover of firewall-idle-timeout |
| `Connection Idle Lifetime` | `idleTimeout` | `300` sec | Sluit ongebruikte verbindingen boven `Min Pool Size` |

## Configuratievoorbeelden

Voor een .NET-applicatie met PostgreSQL (Npgsql) stel je de poolgrootte, timeouts en levensduur expliciet in via `appsettings.Production.json` of environment-variabelen.

```json change
{
  "ConnectionStrings": {
    "OrderDb": "Host=pg-prod.internal;Port=5432;Database=orders;Username=example_app_user;Password=<wachtwoord>;SSL Mode=Require;Pooling=true;Minimum Pool Size=5;Maximum Pool Size=25;Timeout=15;Command Timeout=30;Connection Lifetime=900;Connection Idle Lifetime=300;Application Name=order-api"
  }
}
```

Voor een Java/Spring Boot-applicatie met HikariCP configureer je vergelijkbare grenzen in `application-prod.yml`. Zorg dat `max-lifetime` altijd enkele minuten korter is dan de idle-timeout van tussenliggende firewalls of loadbalancers.

```yaml
spring:
  datasource:
    url: jdbc:postgresql://pg-prod.internal:5432/orders?sslmode=require&socketTimeout=30&ApplicationName=order-api
    username: example_app_user
    password: <wachtwoord>
    hikari:
      pool-name: OrderApiPool
      minimum-idle: 5
      maximum-pool-size: 25
      connection-timeout: 15000
      idle-timeout: 300000
      max-lifetime: 900000
      leak-detection-threshold: 60000
```

## Voorbeeld

Wanneer je `Application Name` meestuurt in de connection string, kun je op de PostgreSQL-server direct per applicatie zien hoeveel verbindingen actief of idle zijn.

```text output
 application_name | state  | aantal_sessies | oudste_verbinding
------------------+--------+----------------+-------------------
 order-api        | active |              4 | 00:08:14
 order-api        | idle   |             21 | 00:12:41
 report-worker    | active |              2 | 00:04:02
```

In dit overzicht gebruikt `order-api` in totaal 25 sessies en blijft netjes binnen de ingestelde `Maximum Pool Size` van 25.

## Veelvoorkomende fouten

- `Max Pool Size` op `200` of hoger zetten terwijl 10 Kubernetes-pods draaien, waardoor 2000 mogelijke verbindingen de database overbelasten.
- `Command Timeout` op `0` (oneindig) zetten in een webapplicatie, waardoor één geblokkeerde query alle worker-threads en pool-verbindingen vasthoudt.
- `Connection Lifetime` niet instellen achter een cloud-loadbalancer of PgBouncer, waardoor applicaties dode TCP-sockets uit de pool trekken (`connection reset by peer`).
- Verbindingen in applicatiecode niet sluiten met een `using`-blok of `try-with-resources`, wat binnen minuten leidt tot pool-uitputting.

## Controle achteraf

Controleer tijdens piekbelasting op de database het totale aantal sessies per applicatie en vergelijk dit met de maximale capaciteit van de server.

```sql safe
SELECT
  application_name,
  state,
  COUNT(*) AS aantal_sessies,
  MAX(NOW() - backend_start) AS oudste_verbinding
FROM pg_stat_activity
WHERE datname = current_database()
GROUP BY application_name, state
ORDER BY aantal_sessies DESC;
```

---
id: appdb-db-foreign-key-indexen-vergeten
title: Ontbrekende indexen op foreign-key kolommen opsporen en oplossen
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit waarom ontbrekende indexen op foreign-key kolommen leiden tot trage DELETE-acties en locks, en hoe je ze opspoort en zonder downtime aanmaakt.
kind: troubleshooting
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, SQL Server, Indexen, Foreign Keys]
tags: [foreign-key, indexen, delete, locks, deadlock, sequential-scan, performance, postgresql]
wp: [B1-K3-W2, P2-K1-W3]
related: [sql-foreign-key-on-delete-cascade, appdb-db-boolean-enum-lookup-tabellen, database-connection-pool-uitputting-diagnose]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een foreign key dwingt referentiële integriteit af, maar maakt in PostgreSQL en SQL Server niet automatisch een index aan op de verwijzende (child-)kolom. Zonder die index leidt elke `DELETE` of sleutelwijziging op de parent-tabel tot een volledige tabelscan op de child-tabel, met hoge CPU-belasting, lange locks en deadlocks als gevolg.

## Werking en kernbegrippen

Wanneer je een rij verwijdert uit een parent-tabel zoals `klanten`, moet de database controleren of er nog rijen in `facturen` naar die klant verwijzen (of deze verwijderen bij `ON DELETE CASCADE`). Als `facturen(klant_id)` geen index heeft, leest de database bij iedere verwijderde klant de gehele tabel `facturen` van begin tot eind.

| Database-engine | Automatische index op FK-kolom? | Gevolg van ontbrekende FK-index | Aanbevolen actie |
| --- | --- | --- | --- |
| PostgreSQL | Nee | Sequential scan op child-tabel bij `DELETE`/`UPDATE` van parent-key | Handmatig `CREATE INDEX CONCURRENTLY` aanmaken |
| SQL Server | Nee | Clustered index scan / table scan en hogere lock-duur | Handmatig `CREATE NONCLUSTERED INDEX` aanmaken |
| MySQL (InnoDB) | Ja (als geen bruikbare index bestaat) | Automatisch afgedekt door InnoDB | Alleen controleren op dubbele/overbodige indexen |
| Oracle | Nee | Kan zelfs volledige tabel-lock op child-tabel veroorzaken | Handmatig index aanmaken op FK-kolom |

## Opsporen en indexeren zonder downtime

Met onderstaande query spoor je in PostgreSQL alle foreign keys op waarvan de leidende kolommen niet worden afgedekt door een bestaande index.

```sql safe
SELECT
  con.conrelid::regclass AS child_tabel,
  con.conname AS fk_naam,
  STRING_AGG(att.attname, ', ' ORDER BY u.ord) AS fk_kolommen,
  pg_size_pretty(pg_relation_size(con.conrelid)) AS tabelgrootte
FROM pg_constraint con
JOIN LATERAL unnest(con.conkey) WITH ORDINALITY AS u(attnum, ord) ON true
JOIN pg_attribute att
  ON att.attrelid = con.conrelid
 AND att.attnum = u.attnum
WHERE con.contype = 'f'
  AND NOT EXISTS (
    SELECT 1
    FROM pg_index idx
    WHERE idx.indrelid = con.conrelid
      AND idx.indisvalid
      AND (idx.indkey::int2[])[0:array_length(con.conkey, 1) - 1] = con.conkey
  )
GROUP BY con.conrelid, con.conname
ORDER BY pg_relation_size(con.conrelid) DESC;
```

Maak op een actieve productiedatabase de ontbrekende index altijd aan met `CONCURRENTLY` zodat lees- en schrijftransacties op de tabel niet geblokkeerd raken.

```sql admin
-- Maak de ontbrekende index zonder schrijf-locks op de tabel
CREATE INDEX CONCURRENTLY idx_facturen_klant_id
ON public.facturen (klant_id);
```

Controleer met `EXPLAIN (ANALYZE, BUFFERS)` op een testomgeving of de queryplanner de nieuwe index daadwerkelijk gebruikt bij een `JOIN` of `DELETE`.

```sql safe
EXPLAIN (ANALYZE, BUFFERS)
SELECT f.factuur_id
FROM public.facturen f
WHERE f.klant_id = 4821;
```

## Voorbeeld

De opsporingsquery toont direct welke grote tabellen een foreign-key index missen, gevolgd door het verbeterde uitvoeringsplan na het aanmaken van de index.

```text output
   child_tabel   |        fk_naam         | fk_kolommen | tabelgrootte
-----------------+------------------------+-------------+--------------
 public.facturen | fk_facturen_klant_id   | klant_id    | 1840 MB
 public.orders   | fk_orders_adres_id     | adres_id    | 620 MB

Index Only Scan using idx_facturen_klant_id on facturen f (actual time=0.042..0.051 rows=12 loops=1)
  Index Cond: (klant_id = 4821)
  Buffers: shared hit=4
Execution Time: 0.088 ms
```

In plaats van een volledige scan over 1840 MB leest PostgreSQL nog slechts 4 buffers in minder dan 0,1 milliseconde.

## Veelvoorkomende fouten

- `CREATE INDEX` zonder `CONCURRENTLY` uitvoeren op een grote productietabel, waardoor alle `INSERT`-, `UPDATE`- en `DELETE`-queries minutenlang geblokkeerd raken.
- Een samengestelde index `(status, klant_id)` aanmaken en denken dat deze de foreign key op `(klant_id)` ondersteunt; de FK-kolom moet vooraan in de index staan.
- Overal blind indexen toevoegen op kleine opzoektabellen van tientallen rijen waar een sequential scan sneller is dan indexonderhoud.
- Een afgebroken `CREATE INDEX CONCURRENTLY` niet opruimen, waardoor een ongeldige (`INVALID`) index blijft achterblijven die wel schrijfkosten veroorzaakt maar nooit wordt gebruikt.

## Controle achteraf

Verifieer dat de nieuwe index de status `VALID` heeft en dat de opsporingsquery de foreign key niet langer rapporteert.

```sql safe
SELECT
  indexrelid::regclass AS index_naam,
  indisvalid AS is_geldig,
  indisready AS is_gereed
FROM pg_index
WHERE indrelid = 'public.facturen'::regclass;
```

---
id: appdb-db-decimal-vs-float-geldbedragen
title: Geldbedragen opslaan met DECIMAL of INTEGER in plaats van FLOAT
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit waarom binaire floating-point datatypes afrondingsfouten veroorzaken bij financiële data en hoe je geldbedragen exact opslaat met DECIMAL of centen.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [SQL, PostgreSQL, MySQL, SQL Server]
tags: [decimal, numeric, float, double, geldbedragen, afronding, datatypes, datamodellering]
wp: [P2-K1-W1, P2-K1-W3]
related: [sql-datatypes-vergelijking-dbms, appdb-db-boolean-enum-lookup-tabellen, appdb-db-foreign-key-indexen-vergeten]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/datatype-numeric.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Financiële bedragen zoals factuurregels, btw-bedragen en saldi mogen nooit stille afrondingsfouten bevatten. Dit artikel verklaart waarom `FLOAT` en `DOUBLE PRECISION` ongeschikt zijn voor geldbedragen en welke exacte datatypes je in plaats daarvan gebruikt.

## Werking en kernbegrippen

Datatypes zoals `FLOAT`, `REAL` en `DOUBLE PRECISION` gebruiken de binaire IEEE 754-notatie. Net zoals `1/3` in het tientallig stelsel niet exact eindigt (`0,3333...`), kunnen veel decimale bedragen zoals `0.10` en `0.20` niet exact in binaire breuken worden vastgelegd. Bij optellen, btw-berekeningen of vergelijkingen (`WHERE saldo = 0.30`) ontstaan daardoor minuscule afwijkingen die zich bij duizenden boekingen opstapelen tot centverschillen.

| Datatype | Opslagmethode | Exact voor geld? | Aanbevolen gebruik |
| --- | --- | --- | --- |
| `DECIMAL(p,s)` / `NUMERIC(p,s)` | Exact decimaal (base-10) | Ja | Standaardkeuze voor facturen, btw en wisselkoersen (`NUMERIC(12,2)`) |
| `BIGINT` (minor units / centen) | Exact geheel getal | Ja | Hoog-volume betaalsystemen en API's (bijv. `1995` = € 19,95) |
| `FLOAT` / `DOUBLE PRECISION` | Binair (IEEE 754) | Nee | Alleen voor wetenschappelijke metingen, sensordata en coördinaten |
| `MONEY` (PostgreSQL / SQL Server) | Valuta-specifiek datatype | Beperkt | Vermijden wegens locale-afhankelijkheid en afrondingsrisico bij delingen |

## Praktisch verschil aantonen en correct modelleren

In PostgreSQL zie je direct het verschil tussen `DOUBLE PRECISION` en `NUMERIC` bij een eenvoudige optelling en vergelijking.

```sql safe
SELECT
  (0.1::double precision + 0.2::double precision) AS float_som,
  (0.1::double precision + 0.2::double precision = 0.3::double precision) AS float_is_gelijk,
  (0.1::numeric(10,2) + 0.2::numeric(10,2)) AS numeric_som,
  (0.1::numeric(10,2) + 0.2::numeric(10,2) = 0.3::numeric(10,2)) AS numeric_is_gelijk;
```

Definieer financiële tabellen met `NUMERIC(12,2)` (of `NUMERIC(19,4)` wanneer tussenberekeningen of wisselkoersen 4 decimalen vereisen) en sla de ISO-4217 valutacode apart op.

```sql admin
CREATE TABLE factuurregels (
  regel_id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  factuur_id     BIGINT NOT NULL,
  aantal         INTEGER NOT NULL CHECK (aantal > 0),
  stukprijs      NUMERIC(12, 2) NOT NULL,
  btw_tarief     NUMERIC(5, 4) NOT NULL DEFAULT 0.2100,
  valuta_code    CHAR(3) NOT NULL DEFAULT 'EUR',
  regeltotaal    NUMERIC(14, 2) GENERATED ALWAYS AS (ROUND(aantal * stukprijs, 2)) STORED
);
```

Als je een bestaande tabel van `DOUBLE PRECISION` naar `NUMERIC(12,2)` migreert, rond je de waarden expliciet af tijdens de `ALTER TABLE`-conversie zodat verborgen decimalen zoals `.00000000000004` verdwijnen.

```sql admin
ALTER TABLE oude_facturen
  ALTER COLUMN totaalbedrag TYPE NUMERIC(12, 2)
  USING ROUND(totaalbedrag::numeric, 2);
```

## Voorbeeld

De testquery toont duidelijk waarom een gelijkheidsvergelijking op `DOUBLE PRECISION` faalt terwijl `NUMERIC` het exacte resultaat levert.

```text output
     float_som      | float_is_gelijk | numeric_som | numeric_is_gelijk
--------------------+-----------------+-------------+-------------------
 0.30000000000000004| f               |        0.30 | t
```

Een `WHERE`-clausule die controleert of `betaald_bedrag = factuurbedrag` zou bij `FLOAT` onterecht als ongelijk worden beoordeeld.

## Veelvoorkomende fouten

- `NUMERIC` in PostgreSQL of `DECIMAL` met te weinig precisie kiezen (bijvoorbeeld `DECIMAL(6,2)`), waardoor bedragen boven `9999.99` een overflow-fout geven.
- Bedragen in de database wel als `NUMERIC` opslaan, maar ze in JavaScript of JSON als regulier `Number` (IEEE 754 float) verwerken in plaats van strings of centen.
- `INTEGER` gebruiken voor centen zonder rekening te houden met valuta zonder decimalen (zoals JPY) of met drie decimalen (zoals KWD).
- Tussentijds afronden op elke losse regel zonder vastgelegde afrondingsregel (zoals `ROUND` half-up of banker's rounding), wat tot 1-centverschillen op de factuur leidt.

## Controle achteraf

Controleer in het databaseschema of er nog financiële kolommen bestaan met een onnauwkeurig floating-point datatype (`real`, `double precision`, `float`).

```sql safe
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND data_type IN ('real', 'double precision', 'float')
  AND (
    column_name LIKE '%bedrag%'
    OR column_name LIKE '%prijs%'
    OR column_name LIKE '%saldo%'
    OR column_name LIKE '%btw%'
  );
```

---
id: appdb-db-boolean-enum-lookup-tabellen
title: Statusvelden modelleren: CHECK-constraint, ENUM of referentietabel
category: applicaties-databases
subcategory: Databasebeheer
description: Vergelijkt BOOLEAN, CHECK-constraints, ENUM-types en referentietabellen voor het modelleren van statusvelden en domeinwaarden in relationele databases.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [SQL, PostgreSQL, MySQL, Datamodellering]
tags: [enum, check-constraint, lookup-tabel, referentietabel, boolean, statusveld, datamodellering, schema]
wp: [P2-K1-W1, P2-K1-W3]
related: [sql-datatypes-vergelijking-dbms, appdb-db-foreign-key-indexen-vergeten, appdb-db-decimal-vs-float-geldbedragen]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/datatype-enum.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bijna elke applicatie heeft statusvelden zoals `bestelstatus`, `ticketstatus` of `factuurstatus`. Een verkeerde keuze bij het ontwerp — zoals een `BOOLEAN` voor iets dat later drie statussen krijgt, of een star `ENUM`-type voor snel wijzigende bedrijfsregels — leidt later tot lastige schemamigraties. Dit artikel geeft een praktisch keuzekader.

## Werking en kernbegrippen

Een goed gemodelleerd statusveld voorkomt ongeldige invoer (zoals spelfouten `'Verzonden'` vs `'verzonden'`) op databaseniveau, terwijl het onderhoudbaar blijft wanneer de business een nieuwe status toevoegt.

| Optie | Sterke punten | Nadelen | Beste toepassing |
| --- | --- | --- | --- |
| `BOOLEAN` | Compact (1 byte), simpel en snel | Kan maar twee toestanden vastleggen; geen datum of reden | Pure ja/nee-vlaggen zonder tussentoestanden (bijv. `is_actief`) |
| `TEXT`/`VARCHAR` + `CHECK` | Leesbaar, geen `JOIN` nodig, eenvoudig uit te breiden | Geen extra metadata (omschrijving, sorteervolgorde) per waarde | Kleine, stabiele lijst van 3 tot 6 waarden |
| Database `ENUM` | Compact (4 bytes in PostgreSQL), strikte typeveiligheid | Waarde verwijderen is lastig; database-specifieke DDL-syntax | Vaste technische waarden die zelden wijzigen (bijv. `log_level`) |
| Referentietabel (lookup + FK) | Nieuwe waarden via `INSERT`, ondersteunt labels en volgorde | Vereist extra tabel en `JOIN` bij ophalen van metadata | Zakelijke statussen en domeinlijsten die regelmatig wijzigen |

## Implementatievoorbeelden in SQL

Voor een kleine, stabiele lijst zonder extra metadata is een tekstkolom met een `CHECK`-constraint het meest flexibel en draagbaar tussen verschillende DBMS-en.

```sql admin
CREATE TABLE bestellingen (
  bestelling_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  status        VARCHAR(20) NOT NULL DEFAULT 'concept',
  CONSTRAINT chk_bestellingen_status
    CHECK (status IN ('concept', 'bevestigd', 'verzonden', 'geannuleerd'))
);
```

Wanneer statussen extra eigenschappen nodig hebben (zoals een Nederlandse weergavenaam, sorteervolgorde of of het een eindstatus is), gebruik je een referentietabel met een natuurlijke sleutel (`code`).

```sql admin
CREATE TABLE order_statussen (
  status_code   VARCHAR(20) PRIMARY KEY,
  omschrijving  VARCHAR(100) NOT NULL,
  sorteervolgorde SMALLINT NOT NULL,
  is_eindstatus BOOLEAN NOT NULL DEFAULT false
);

INSERT INTO order_statussen (status_code, omschrijving, sorteervolgorde, is_eindstatus)
VALUES
  ('concept', 'Conceptbestelling', 10, false),
  ('bevestigd', 'Bevestigd door klant', 20, false),
  ('verzonden', 'Verzonden met vervoerder', 30, true),
  ('geannuleerd', 'Geannuleerd', 40, true);

CREATE TABLE orders (
  order_id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  status_code VARCHAR(20) NOT NULL DEFAULT 'concept'
    REFERENCES order_statussen (status_code)
);
```

Gebruik je in PostgreSQL toch een `ENUM`, dan kun je nieuwe waarden toevoegen met `ALTER TYPE`, maar een bestaande waarde verwijderen vereist het heraanmaken van het type.

```sql admin
CREATE TYPE incident_prioriteit AS ENUM ('laag', 'normaal', 'hoog', 'kritiek');

ALTER TYPE incident_prioriteit ADD VALUE IF NOT EXISTS 'spoed' AFTER 'hoog';
```

## Voorbeeld

Wanneer een applicatie probeert een niet-bestaande status weg te schrijven, weigert de database dit direct met een duidelijke constraint-melding.

```text output
ERROR:  new row for relation "bestellingen" violates check constraint "chk_bestellingen_status"
DETAIL:  Failing row contains (42, in_behandeling).
```

## Veelvoorkomende fouten

- Een `BOOLEAN` zoals `is_betaald` gebruiken waar later ook `gedeeltelijk_betaald`, `terugbetaald` en `incasso` bijkomen, waardoor meerdere conflicterende boolean-kolommen ontstaan.
- Statussen opslaan als magische getallen (`1`, `2`, `3`) zonder referentietabel, waardoor rapportages en ad-hoc queries onleesbaar worden.
- Een database `ENUM` gebruiken voor door gebruikers beheerbare categorieën, waardoor elke nieuwe categorie een database-migratie en deployment vereist.
- Bij een referentietabel vergeten om een index op de foreign-key kolom aan te maken wanneer statuswaarden ooit worden opgeschoond of gecontroleerd.

## Controle achteraf

Controleer in PostgreSQL alle gedefinieerde `CHECK`-constraints en `ENUM`-types op de relevante tabellen om te verifiëren dat ongeldige statussen worden geblokkeerd.

```sql safe
SELECT conname, pg_get_constraintdef(oid) AS definitie
FROM pg_constraint
WHERE conrelid = 'public.bestellingen'::regclass
  AND contype = 'c';
```

---
id: appdb-db-read-your-own-writes-replicatielag
title: Replicatievertraging opvangen met het read-your-own-writes patroon
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe asynchrone replicatievertraging leidt tot verouderde leesacties na een wijziging en hoe je dat oplost met het read-your-own-writes patroon.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [PostgreSQL, MySQL, Read Replicas, Applicatiearchitectuur]
tags: [replicatie, replicatielag, read-your-own-writes, read-replica, consistentie, lsn, architectuur]
wp: [P2-K1-W3, B1-K3-W2]
related: [database-read-replicas-rapportagebelasting, appdb-db-connection-string-pooling-timeouts, appdb-db-synthetic-monitoring-canary-query]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/warm-standby.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een applicatie schrijfverkeer naar een primary-database stuurt en leesverkeer spreidt over asynchrone read replicas, kan een gebruiker direct na het opslaan van een formulier zijn eigen wijziging niet terugzien. Met het read-your-own-writes patroon voorkom je deze verwarrende gebruikerservaring zonder alle leesbelasting terug op de primary te zetten.

## Werking en kernbegrippen

Bij asynchrone replicatie bevestigt de primary een `COMMIT` zodra de transactie in de eigen WAL of binlog staat. De read replica verwerkt die logstream fracties van een seconde later — of enkele seconden later tijdens zware batch-updates of netwerkcongestie. Dat tijdsverschil heet replicatielag.

| Strategie | Werking | Voordeel | Nadeel |
| --- | --- | --- | --- |
| Primary-routing na write (TTL) | Sla per gebruiker/sessie een korte vlag op (bijv. 5 sec) om reads naar primary te sturen | Eenvoudig te implementeren in middleware of Redis | Extra leesverkeer op primary bij actief schrijvende gebruikers |
| LSN / GTID-verificatie | Sla de WAL-LSN van de write op en lees pas van replica als `replay_lsn >= write_lsn` | Exacte consistentie zonder onnodige primary-belasting | Complexere routeringslaag en risico op wachttijd bij grote lag |
| Respons direct uit write-API | Laat `POST`/`PUT` direct het bijgewerkte object teruggeven aan de frontend | Nul extra database-reads nodig voor directe UI-weergave | Lost een harde pagina-refresh door de gebruiker niet altijd op |
| Synchrone replicatie (`synchronous_commit`) | Primary wacht op bevestiging van replica vóór `COMMIT` | Sterke consistentie op databaseniveau | Verhoogt schrijflatentie en afhankelijkheid van replica-beschikbaarheid |

## Replicatielag meten en routeren

Meet eerst op de primary en replica hoeveel vertraging er normaal en tijdens pieken optreedt. In PostgreSQL gebruik je op de primary `pg_stat_replication` om de `replay_lag` en het byte-verschil (`pg_wal_lsn_diff`) te bekijken.

```sql safe
-- Uitvoeren op de PostgreSQL primary
SELECT
  application_name,
  client_addr,
  state,
  sync_state,
  pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS replay_lag_bytes,
  replay_lag
FROM pg_stat_replication;
```

Op de replica zelf kun je direct controleren tot welk WAL-punt (`LSN`) transacties zijn verwerkt, wat bruikbaar is voor een LSN-bewuste connection router.

```sql safe
-- Uitvoeren op de PostgreSQL read replica
SELECT
  pg_is_in_recovery() AS is_replica,
  pg_last_wal_receive_lsn() AS ontvangen_lsn,
  pg_last_wal_replay_lsn() AS verwerkt_lsn,
  EXTRACT(EPOCH FROM (NOW() - pg_last_xact_replay_timestamp())) AS lag_seconden;
```

In de applicatielaag kies je bij een schrijf-gevolgd-door-lees-actie expliciet de primary-datasource of een sessie-gebonden stickiness-venster (bijvoorbeeld in een YAML-configuratie van een proxy of applicatierouter).

```yaml
database_routing:
  primary_dsn: postgresql://example_app_user:<wachtwoord>@pg-primary.internal:5432/appdb
  replica_dsn: postgresql://example_app_user:<wachtwoord>@pg-replica.internal:5432/appdb
  read_your_writes_window_seconds: 5
  max_allowed_replica_lag_seconds: 2
  fallback_to_primary_on_high_lag: true
```

## Voorbeeld

Onderstaande uitvoer van `pg_stat_replication` laat zien dat `replica-01` vrijwel bij is, terwijl `replica-02` tijdens een grote index-rebuild achterloopt.

```text output
 application_name | client_addr |   state   | sync_state | replay_lag_bytes |   replay_lag
------------------+-------------+-----------+------------+------------------+-----------------
 replica-01       | 10.20.4.11  | streaming | async      |            16384 | 00:00:00.018412
 replica-02       | 10.20.4.12  | streaming | async      |         48234496 | 00:00:04.712904
```

Zonder read-your-own-writes zou een gebruiker die op `replica-02` terechtkomt bijna 5 seconden lang verouderde gegevens zien.

## Veelvoorkomende fouten

- Alle `SELECT`-queries blind via een database-proxy naar read replicas sturen, inclusief authenticatie-checks en betaalstatussen direct na een update.
- `pg_last_xact_replay_timestamp()` interpreteren als foutmelding wanneer er op een rustige database minutenlang geen schrijfacties zijn geweest; controleer altijd eerst of `receive_lsn = replay_lsn`.
- Read-your-writes alleen oplossen met een vaste `sleep(500ms)` in de applicatiecode, wat de gebruikerservaring vertraagt en bij een piek van 2 seconden lag alsnog faalt.
- Rapportage- en ETL-queries op dezelfde replica draaien als interactieve webverzoeken, waardoor lange queries de WAL-replay vertragen (`max_standby_streaming_delay`).

## Controle achteraf

Monitor `replay_lag` en `replay_lag_bytes` continu in je monitoring-stack en test het read-your-own-writes gedrag door een profielwijziging uit te voeren en binnen 100 milliseconden via de API terug te lezen.

```sql safe
SELECT
  application_name,
  COALESCE(EXTRACT(EPOCH FROM replay_lag), 0) AS replay_lag_sec
FROM pg_stat_replication;
```

---
id: appdb-db-synthetic-monitoring-canary-query
title: Database-beschikbaarheid end-to-end testen met een canary-query
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je database-beschikbaarheid vanuit de applicatielaag betrouwbaar test met een lichtgewicht canary-query en waarom alleen een TCP-check niet volstaat.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [PostgreSQL, HTTP Healthcheck, Prometheus, systemd]
tags: [monitoring, canary-query, healthcheck, synthetic-monitoring, beschikbaarheid, sla, alerting, databasebeheer]
wp: [B1-K3-W1, P2-K2-W1]
related: [appdb-db-connection-string-pooling-timeouts, database-connection-pool-uitputting-diagnose, appdb-db-read-your-own-writes-replicatielag]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/monitoring-stats.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een open TCP-poort op poort 5432 of 3306 bewijst niet dat een applicatie daadwerkelijk queries kan uitvoeren. Authenticatiefouten, uitgeputte connection pools, een read-only bestandssysteem of geblokkeerde tabellen blijven daarmee onzichtbaar. Met een lichtgewicht canary-query test je periodiek de volledige keten van applicatie tot database.

## Werking en kernbegrippen

Synthetic monitoring voert volgens een vast schema (bijvoorbeeld elke 30 of 60 seconden) een voorspelbare testtransactie uit. Maak daarbij onderscheid tussen een snelle readiness-check (`SELECT 1`) en een periodieke end-to-end canary-check die ook een kleine tabel leest of een heartbeat-rij bijwerkt.

| Controletype | Wat wordt getest | Frequentie | Aandachtspunt |
| --- | --- | --- | --- |
| TCP-poortcheck | Netwerkpad en luisterende socket | Elke 10 sec | Ziet geen TLS-, auth-, pool- of SQL-fouten |
| `SELECT 1` (readiness) | Verbinding, TLS, authenticatie en pool | Elke 15-30 sec | Bewijst niet dat opslag schrijfbaar is |
| Canary-read (`SELECT` op heartbeat) | Queryplanner, rechten en leesbare opslag | Elke 30-60 sec | Gebruik een primaire sleutel zonder tabelscan |
| Canary-write (`UPDATE` op heartbeat) | Schrijfbaarheid, WAL en disk-ruimte | Elke 60 sec | Alleen op primary uitvoeren met korte `statement_timeout` |

## Canary-tabel en check-script inrichten

Maak een aparte, kleine heartbeat-tabel aan met één rij per gecontroleerde service en geef het monitoring-account uitsluitend rechten op die tabel.

```sql admin
CREATE SCHEMA IF NOT EXISTS monitoring;

CREATE TABLE IF NOT EXISTS monitoring.canary_heartbeat (
  service_naam   VARCHAR(50) PRIMARY KEY,
  laatste_check  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO monitoring.canary_heartbeat (service_naam, laatste_check)
VALUES ('order-api', NOW())
ON CONFLICT (service_naam) DO NOTHING;

GRANT USAGE ON SCHEMA monitoring TO example_canary_user;
GRANT SELECT, UPDATE ON monitoring.canary_heartbeat TO example_canary_user;
```

Voer vanuit de applicatieserver of monitoring-agent een kort script uit met strikte timeouts (`connect_timeout` en `statement_timeout`) zodat de check zelf nooit blijft hangen.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

export PGCONNECT_TIMEOUT=5
export PGPASSWORD="<wachtwoord>"

START_MS=$(date +%s%3N)

psql \
  "host=pg-prod.internal port=5432 dbname=orders user=example_canary_user sslmode=require application_name=canary-check" \
  -v ON_ERROR_STOP=1 \
  -qAt \
  -c "SET statement_timeout = '3000ms';
      UPDATE monitoring.canary_heartbeat
         SET laatste_check = NOW()
       WHERE service_naam = 'order-api'
      RETURNING service_naam, laatste_check;"

END_MS=$(date +%s%3N)
echo "canary_status=OK duration_ms=$((END_MS - START_MS))"
```

Test daarnaast het `/health/ready`-endpoint van de applicatie zelf zodat ook de applicatie-connection pool in de keten wordt meegenomen.

```bash safe
curl --silent --show-error --fail --max-time 5 \
  https://order-api.internal/health/ready
```

## Voorbeeld

Een gezonde canary-run voltooit binnen enkele tientallen milliseconden en geeft de bijgewerkte tijdstempel en responstijd terug.

```text output
order-api|2026-12-09 21:40:01.214502+01
canary_status=OK duration_ms=28
```

Als `duration_ms` structureel stijgt boven bijvoorbeeld 500 ms of een timeout optreedt, triggert de monitoring vroegtijdig een waarschuwing voordat eindgebruikers uitval merken.

## Veelvoorkomende fouten

- De database-canary opnemen in een Kubernetes `livenessProbe`, waardoor een korte database-storing ervoor zorgt dat Kubernetes alle applicatie-pods tegelijk herstart en een herstart-storm veroorzaakt.
- Een `INSERT` gebruiken zonder opruiming in plaats van een `UPDATE` op één vaste rij, waardoor de canary-tabel ongemerkt miljoenen rijen groeit.
- De canary-query elke seconde vanaf tientallen nodes tegelijk afvuren zonder pooling, wat onnodige CPU- en WAL-belasting veroorzaakt.
- Geen `statement_timeout` instellen, waardoor het monitoring-script bij een lock opstapelt en zelf geheugen of verbindingen uitput.

## Controle achteraf

Controleer in de database dat de heartbeat-rij recent is bijgewerkt en dat autovacuum de tabel klein houdt.

```sql safe
SELECT
  service_naam,
  laatste_check,
  NOW() - laatste_check AS leeftijd
FROM monitoring.canary_heartbeat;
```

---
id: appdb-db-decommissioning-archiveren-verwijderen
title: Een verouderde database veilig archiveren en uitfaseren
category: applicaties-databases
subcategory: Databasebeheer
description: Beschrijft een gefaseerd stappenplan om een verouderde database te controleren op actief gebruik, read-only te zetten, te archiveren en veilig te verwijderen.
kind: procedure
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, pg_dump, SHA-256, Lifecycle Management]
tags: [decommissioning, uitfaseren, archivering, read-only, backup, retentie, drop-database, databasebeheer]
wp: [B1-K3-W1, B1-K2-W2]
related: [database-archivering-purging-oude-data, database-backup-compressie-encryptie-testen, appdb-db-backup-consistency-lvm-snapshots]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/app-pgdump.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een uitgefaseerde database direct verwijderen met `DROP DATABASE` is risicovol: vaak blijken er nog vergeten rapportagejobs, BI-koppelingen of wettelijke bewaarplichten aan te hangen. Door een gecontroleerde uitfasering in vier fasen voorkom je dataverlies en onverwachte incidenten.

## Werking en kernbegrippen

Veilig decommissionen volgt altijd een vaste volgorde: inventariseren, bevriezen (read-only + "scream test"), verifieerbaar archiveren en pas na een afgesproken wachttijd definitief verwijderen.

| Fase | Actie | Doel | Richtduur |
| --- | --- | --- | --- |
| 1. Inventarisatie | Sessies, statistieken en back-upretentie controleren | Verborgen gebruikers en rapportages ontdekken | 1 tot 2 weken |
| 2. Bevriezen | Database read-only zetten en later verbindingen blokkeren | Eventuele vergeten koppelingen veilig laten opvallen | 2 tot 4 weken |
| 3. Archiveren | Volledige dump + schema + rollen + SHA-256 checksum + hersteltest | Aantoonbare en herstelbare archiefkopie voor compliance | 1 dag |
| 4. Verwijderen | `DROP DATABASE`, accounts, DNS-aliases en monitoring opruimen | Opslag, licenties en aanvalsoppervlak definitief vrijgeven | Na formeel akkoord |

## Stappenplan voor uitfaseren in PostgreSQL

Controleer eerst over een langere periode of er nog sessies, queries of wijzigingen plaatsvinden op de uit te faseren database (`legacy_crm`).

```sql safe
SELECT
  datname,
  numbackends AS actieve_sessies,
  xact_commit,
  xact_rollback,
  tup_fetched,
  tup_inserted + tup_updated + tup_deleted AS wijzigingen,
  stats_reset
FROM pg_stat_database
WHERE datname = 'legacy_crm';

SELECT pid, usename, application_name, client_addr, state, backend_start
FROM pg_stat_activity
WHERE datname = 'legacy_crm';
```

Zet de database in fase 2 eerst op read-only zodat geen nieuwe data meer kan binnenkomen, terwijl eventuele rapportages nog leesbaar blijven.

```sql admin
ALTER DATABASE legacy_crm SET default_transaction_read_only = on;
```

Maak in fase 3 een definitieve archiefback-up in custom-formaat (`-Fc`), exporteer de bijbehorende rollen apart met `pg_dumpall --roles-only`, en leg een SHA-256-checksum vast.

```bash change
# Maak gecomprimeerde archiefdump en bewaar een checksum
pg_dump -h pg-prod.internal -U postgres -Fc -Z 6 -f /archive/legacy_crm_final_20261209.dump legacy_crm
pg_dumpall -h pg-prod.internal -U postgres --roles-only > /archive/legacy_crm_roles_20261209.sql

sha256sum /archive/legacy_crm_final_20261209.dump /archive/legacy_crm_roles_20261209.sql \
  > /archive/legacy_crm_20261209.sha256
```

Test de archiefback-up altijd door deze op een aparte testinstantie terug te zetten (`pg_restore --list` of een volledige restore) voordat je overgaat tot fase 4. Blokkeer daarna eerst nieuwe verbindingen tijdens de laatste wachttijd en verwijder de database pas na schriftelijke goedkeuring van de applicatie-eigenaar.

```sql admin
-- Eerst verbindingen blokkeren (scream test zonder dataverlies)
ALTER DATABASE legacy_crm WITH ALLOW_CONNECTIONS false;

-- Bestaande sessies beëindigen
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE datname = 'legacy_crm' AND pid <> pg_backend_pid();

-- Pas na wachttijd en formeel akkoord definitief verwijderen
DROP DATABASE legacy_crm;
```

## Voorbeeld

De checksum-verificatie en de tabel-inhoudscontrole via `pg_restore --list` bevestigen dat het archiefbestand intact en leesbaar is.

```text output
/archive/legacy_crm_final_20261209.dump: OK
/archive/legacy_crm_roles_20261209.sql: OK
; Archive created at 2026-12-09 22:05:14 CET
;     dbname: legacy_crm
;     TOC Entries: 148
;     Compression: gzip
```

## Veelvoorkomende fouten

- Een database verwijderen zonder eerst `pg_dumpall --roles-only` of de rechtenstructuur vast te leggen, waardoor een latere audit-restore faalt op ontbrekende rollen.
- Vergeten om geplande back-upjobs, monitoring-checks en firewallregels voor de oude database op te ruimen, wat direct valse alarmen veroorzaakt.
- De archiefback-up opslaan op dezelfde server of schijf die later wordt uitgeschakeld, in plaats van op langetermijn-archiefopslag met een vastgelegde retentietermijn.
- `default_transaction_read_only = on` verwarren met harde beveiliging; een gebruiker met `SET transaction_read_only = off` kan dit per sessie omzeilen, dus trek daarnaast ook `INSERT`/`UPDATE`/`DELETE`-rechten in.

## Controle achteraf

Verifieer dat de database en eventuele exclusieve applicatierollen niet meer aanwezig zijn op de productieserver en dat de checksum op de archiefopslag klopt.

```bash safe
sha256sum -c /archive/legacy_crm_20261209.sha256
```

```sql safe
SELECT datname FROM pg_database WHERE datname = 'legacy_crm';
```
