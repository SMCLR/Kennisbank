---
id: appdb-mssql-maxdop-cost-threshold-tuning
title: SQL Server MAXDOP en Cost Threshold for Parallelism afstemmen om CXPACKET-waits te verlagen
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je MAXDOP en Cost Threshold for Parallelism in SQL Server correct instelt op basis van NUMA-topologie om overmatige CXPACKET-waits te voorkomen.
kind: procedure
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, T-SQL, NUMA, Parallelism]
tags: [sql-server, maxdop, cost-threshold-for-parallelism, cxpacket, cxconsumer, parallellisme, numa, tuning, performance]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-mssql-wait-stats-dm-os-wait-stats, sql-server-execution-plan-key-lookup-scan-seek, sql-server-query-store-regressieonderzoek]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server | https://learn.microsoft.com/en-us/sql/database-engine/configure-windows/configure-the-max-degree-of-parallelism-server-configuration-option | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een juiste afstemming van `max degree of parallelism` (MAXDOP) en `cost threshold for parallelism` voorkom je dat kleine OLTP-queries onnodig over veel CPU-cores worden verdeeld. Dit verlaagt de coördinatie-overhead (`CXPACKET`- en `CXSYNC_PORT`-waits) en houdt CPU-capaciteit beschikbaar voor gelijktijdige gebruikers.

## Werking en kernbegrippen

Standaard staat `cost threshold for parallelism` op `5`, een waarde uit de jaren negentig waardoor vrijwel elke matige query een parallel uitvoeringsplan krijgt. Daarnaast staat `max degree of parallelism` standaard op `0`, wat betekent dat SQL Server alle beschikbare logische processors mag inzetten. Wanneer een parallelle query threads verdeelt over meerdere NUMA-nodes, ontstaat extra geheugenlatentie en wachttijd bij het synchroniseren van threads.

| Parameter | Standaardwaarde | Praktische richtwaarde | Invloed op query-uitvoering |
| --- | --- | --- | --- |
| `cost threshold for parallelism` | `5` | `35` tot `50` | Minimale geschatte querykosten voordat SQL Server een parallel plan overweegt |
| `max degree of parallelism` (1 NUMA-node, <= 8 cores) | `0` | Gelijk aan aantal logische cores | Beperkt parallelle threads binnen de beschikbare cores |
| `max degree of parallelism` (> 8 cores per NUMA-node) | `0` | `8` (of deling per NUMA-node, max 8) | Voorkomt NUMA-overschrijding en zware thread-coördinatie |
| Database-scoped `MAXDOP` | `0` (volgt instantie) | Afwijkend per workload (bijv. `4`) | Overschrijft de instantie-instelling voor één specifieke database |

## Configuratie en commando's

Controleer eerst de huidige instellingen en de NUMA-topologie van de SQL Server-instantie.

```sql safe
SELECT name, value_in_use
FROM sys.configurations
WHERE name IN ('cost threshold for parallelism', 'max degree of parallelism');

SELECT
    parent_node_id AS numa_node,
    COUNT(*) AS online_logical_cpus
FROM sys.dm_os_schedulers
WHERE status = 'VISIBLE ONLINE'
GROUP BY parent_node_id
ORDER BY parent_node_id;
```

Pas daarna op instantieniveau beide parameters aan. Deze wijzigingen worden direct actief zonder herstart, maar maken bestaande gecompileerde plannen in de plan cache ongeldig.

```sql admin
EXEC sp_configure 'show advanced options', 1;
RECONFIGURE;

EXEC sp_configure 'cost threshold for parallelism', 50;
EXEC sp_configure 'max degree of parallelism', 8;
RECONFIGURE;
```

Voor een specifieke OLTP-database op een gedeelde instantie kun je vanaf SQL Server 2016 een afwijkende `MAXDOP` instellen zonder andere rapportagedatabases te beperken.

```sql admin
USE OrderVerwerking;
ALTER DATABASE SCOPED CONFIGURATION SET MAXDOP = 4;
```

## Voorbeeld

Onderstaande uitvoer laat een server met twee NUMA-nodes van elk 8 logische CPU's zien, gevolgd door de actuele configuratiewaarden na aanpassing.

```text output
numa_node   online_logical_cpus
----------- -------------------
0           8
1           8

name                            value_in_use
------------------------------- ------------
cost threshold for parallelism  50
max degree of parallelism       8
```

Door `MAXDOP` op `8` te zetten blijft een parallelle query binnen één NUMA-node, terwijl een drempel van `50` voorkomt dat korte lookups parallel worden opgesplitst.

## Veelvoorkomende fouten

- `MAXDOP` op `1` zetten op de hele instantie om `CXPACKET`-waits te laten verdwijnen, waardoor index-rebuilds, `DBCC CHECKDB` en zware rapportages extreem traag worden.
- `CXCONSUMER`-waits verwarren met een probleem; vanaf SQL Server 2017 zijn onschuldige consument-waits gescheiden van `CXPACKET` en `CXSYNC_PORT`.
- `sp_configure` uitvoeren zonder `RECONFIGURE`, waardoor alleen `value` wijzigt en `value_in_use` op de oude waarde blijft staan.
- Vergeten dat een `OPTION (MAXDOP n)` query-hint in applicatiecode altijd voorrang heeft op zowel de database- als de instantie-instelling.

## Controle achteraf

Verifieer dat `value` en `value_in_use` overeenkomen en controleer op databaseniveau of een eventuele scoped configuratie actief is.

```sql safe
SELECT name, value, value_in_use
FROM sys.configurations
WHERE name IN ('cost threshold for parallelism', 'max degree of parallelism');

SELECT name, value
FROM sys.database_scoped_configurations
WHERE name = 'MAXDOP';
```

---
id: appdb-mssql-columnstore-indexen-analytics
title: Clustered en Nonclustered Columnstore-indexen gebruiken voor snelle rapportage in SQL Server
category: applicaties-databases
subcategory: SQL Server
description: Beschrijft hoe Clustered en Nonclustered Columnstore-indexen met compressie en batch-mode executie analytische queries in SQL Server sterk versnellen.
kind: procedure
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, Columnstore, T-SQL, Data Warehousing]
tags: [sql-server, columnstore, cci, ncci, analytics, rapportage, batch-mode, rowgroup, compressie, indexen]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-server-index-fragmentatie-statistieken, sql-server-execution-plan-key-lookup-scan-seek, appdb-mssql-maxdop-cost-threshold-tuning]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server | https://learn.microsoft.com/en-us/sql/relational-databases/indexes/columnstore-indexes-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Columnstore-indexen slaan gegevens kolomsgewijs en sterk gecomprimeerd op, waardoor aggregaties en scans over miljoenen rijen tot een factor 10 sneller verlopen. Je gebruikt een Clustered Columnstore Index (CCI) voor datawarehouse-feitentabellen en een Nonclustered Columnstore Index (NCCI) voor realtime rapportage op actieve OLTP-tabellen.

## Werking en kernbegrippen

Waar traditionele B-tree-indexen gegevens per rij (rowstore) opslaan, groepeert een columnstore-index maximaal 1.048.576 rijen in één rowgroup en splitst die op in kolomsegmenten. Tijdens een query leest SQL Server alleen de benodigde kolommen en verwerkt ze in blokken van circa 900 waarden tegelijk via batch-mode executie. Nieuwe losse inserts komen eerst in een tijdelijke rowstore-deltastore terecht totdat de achtergrondtaak (Tuple Mover) een volle deltastore comprimeert.

| Indexvariant | Primaire opslag | Geschikt voor | Belangrijk aandachtspunt |
| --- | --- | --- | --- |
| Clustered Columnstore (CCI) | Kolomsgewijs (hele tabel) | Datawarehouse, archief- en feitentabellen | Geen traditionele clustering key; bulk-loads >= 102.400 rijen voor optimale rowgroups |
| Nonclustered Columnstore (NCCI) | B-tree blijft hoofdstructuur | Hybride OLTP + realtime analytics (HTAP) | Extra schrijfoverhead bij veel updates/deletes; filter op koude data met `WHERE` |
| Gefilterde NCCI | B-tree + deelkolomstore | Operationele tabellen met statuskolom | Comprimeert alleen afgeronde records, houdt actieve rijen buiten de deltastore |

## Configuratie en commando's

Maak op een grote feitentabel een Clustered Columnstore Index aan voor optimale compressie en scansnelheid.

```sql admin
CREATE CLUSTERED COLUMNSTORE INDEX cci_VerkoopFeiten
ON dbo.VerkoopFeiten;
```

Voor een actieve OLTP-ordertabel voeg je een gefilterde Nonclustered Columnstore Index toe zodat alleen afgeronde orders in de columnstore worden opgenomen.

```sql admin
CREATE NONCLUSTERED COLUMNSTORE INDEX ncci_Orders_Afgerond
ON dbo.Orders (OrderDatum, KlantId, ProductId, Aantal, TotaalBedrag)
WHERE Status = 'Afgerond';
```

Controleer de gezondheid van rowgroups, het aantal verwijderde rijen (`deleted_rows`) en open deltastores.

```sql safe
SELECT
    OBJECT_NAME(object_id) AS tabelnaam,
    row_group_id,
    state_desc,
    total_rows,
    deleted_rows,
    CAST(size_in_bytes / 1024.0 / 1024.0 AS DECIMAL(10,2)) AS grootte_mb
FROM sys.dm_db_column_store_row_group_physical_stats
WHERE object_id = OBJECT_ID('dbo.VerkoopFeiten')
ORDER BY row_group_id;
```

Forceer compressie van open deltastores en ruim gefragmenteerde rowgroups online op met `REORGANIZE`.

```sql admin
ALTER INDEX cci_VerkoopFeiten
ON dbo.VerkoopFeiten
REORGANIZE WITH (COMPRESS_ALL_ROW_GROUPS = ON);
```

## Voorbeeld

De DMV-uitvoer toont twee goed gevulde gecomprimeerde rowgroups en één kleine open deltastore die nog niet door de Tuple Mover is verwerkt.

```text output
tabelnaam       row_group_id state_desc total_rows deleted_rows grootte_mb
--------------- ------------ ---------- ---------- ------------ ----------
VerkoopFeiten   0            COMPRESSED 1048576    0            14.82
VerkoopFeiten   1            COMPRESSED 1048576    18420        15.10
VerkoopFeiten   2            OPEN       42310      0            6.45
```

Rowgroup 0 en 1 zijn optimaal gevuld; rowgroup 2 staat nog in de ongecomprimeerde deltastore en wordt bij een `REORGANIZE` of bij het bereiken van 1.048.576 rijen gecomprimeerd.

## Veelvoorkomende fouten

- Data rij-voor-rij in een CCI laden in plaats van in batches van minimaal 102.400 rijen, waardoor honderden kleine rowgroups ontstaan met slechte compressie.
- Frequent `UPDATE`- en `DELETE`-acties uitvoeren op een CCI zonder periodieke `REORGANIZE`, waardoor verwijderde rijen als logische tombstones in de delete bitmap blijven staan.
- Een NCCI zonder `WHERE`-filter op een zwaar gemuteerde OLTP-tabel plaatsen, wat leidt tot lock-contention in de deltastore.
- `REBUILD` inzetten voor regulier onderhoud terwijl `REORGANIZE` sinds SQL Server 2016 online kleine rowgroups samenvoegt en verwijderde rijen opschoont.

## Controle achteraf

Controleer na het aanmaken of reorganiseren in het werkelijke uitvoeringsplan of de operator `Columnstore Index Scan` met `Actual Execution Mode = Batch` draait en verifieer dat geen overmatige open rowgroups overblijven.

```sql safe
SELECT
    state_desc,
    COUNT(*) AS aantal_rowgroups,
    SUM(total_rows) AS totaal_rijen,
    SUM(deleted_rows) AS verwijderde_rijen
FROM sys.dm_db_column_store_row_group_physical_stats
WHERE object_id = OBJECT_ID('dbo.VerkoopFeiten')
GROUP BY state_desc;
```

---
id: appdb-mssql-temporal-tables-historie
title: System-Versioned Temporal Tables in SQL Server inrichten voor automatische datageschiedenis
category: applicaties-databases
subcategory: SQL Server
description: Laat zien hoe je System-Versioned Temporal Tables in SQL Server configureert, bevraagt op historische tijdstippen en beheert met een retentiebeleid.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, Temporal Tables, T-SQL, Auditing]
tags: [sql-server, temporal-tables, system-versioned, historie, point-in-time, audit-trail, retentie, t-sql]
wp: [P2-K1-W1, B1-K2-W2]
related: [appdb-mssql-sql-audit-server-database, sql-server-transactielog-backup-pitr, appdb-mssql-dynamic-data-masking-ddm]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server | https://learn.microsoft.com/en-us/sql/relational-databases/tables/temporal-tables | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met System-Versioned Temporal Tables houdt SQL Server automatisch elke wijziging en verwijdering van rijen bij in een gekoppelde historietabel. Hierdoor kun je zonder complexe applicatietriggers een betrouwbare audit-trail opbouwen en per ongeluk overschreven gegevens eenvoudig terugzoeken op een specifiek tijdstip.

## Werking en kernbegrippen

Een temporal table bestaat uit twee tabellen: de actuele tabel en een historietabel met identieke kolommen. De actuele tabel bevat een primaire sleutel en twee verplichte `DATETIME2`-kolommen die de geldigheidsperiode in UTC markeren (`GENERATED ALWAYS AS ROW START` en `ROW END`). Bij elke `UPDATE` of `DELETE` kopieert de database-engine de oude rijversie automatisch naar de historietabel.

| Onderdeel | Functie | Belangrijke eis |
| --- | --- | --- |
| Period-kolommen (`ValidFrom`, `ValidTo`) | Registreren exacte geldigheid in UTC | Moeten `DATETIME2 NOT NULL` zijn met `PERIOD FOR SYSTEM_TIME` |
| Historietabel | Slaat alle vorige rijversies op | Geen eigen primaire sleutel; krijgt standaard een clustered index op `(ValidTo, ValidFrom)` |
| `FOR SYSTEM_TIME` clausule | Maakt tijdreizen in `SELECT`-queries mogelijk | Ondersteunt `AS OF`, `FROM ... TO`, `BETWEEN ... AND`, `CONTAINED IN` en `ALL` |
| `HISTORY_RETENTION_PERIOD` | Schoont automatisch oude historie op (SQL Server 2017+) | Vereist dat `TEMPORAL_HISTORY_RETENTION` op de database is ingeschakeld |

## Configuratie en commando's

Schakel eerst op databaseniveau retentie-opruiming in en maak vervolgens een nieuwe temporal table aan met een expliciete naam voor de historietabel en een retentieperiode van twee jaar.

```sql admin
ALTER DATABASE KlantAdministratie
SET TEMPORAL_HISTORY_RETENTION ON;

USE KlantAdministratie;

CREATE TABLE dbo.Contracten
(
    ContractId INT NOT NULL CONSTRAINT PK_Contracten PRIMARY KEY,
    KlantNaam NVARCHAR(120) NOT NULL,
    MaandTarief DECIMAL(10,2) NOT NULL,
    Status NVARCHAR(30) NOT NULL,
    ValidFrom DATETIME2 GENERATED ALWAYS AS ROW START HIDDEN NOT NULL,
    ValidTo DATETIME2 GENERATED ALWAYS AS ROW END HIDDEN NOT NULL,
    PERIOD FOR SYSTEM_TIME (ValidFrom, ValidTo)
)
WITH
(
    SYSTEM_VERSIONING = ON
    (
        HISTORY_TABLE = dbo.ContractenHistorie,
        DATA_CONSISTENCY_CHECK = ON,
        HISTORY_RETENTION_PERIOD = 2 YEARS
    )
);
```

Door `HIDDEN` op de period-kolommen te gebruiken blijven bestaande `SELECT *`-queries compatibel terwijl je de kolommen nog steeds expliciet kunt opvragen. Bevraag nu de toestand op een specifiek UTC-tijdstip of de volledige wijzigingshistorie van één contract.

```sql safe
-- Stand van zaken op een specifiek tijdstip (UTC)
SELECT ContractId, KlantNaam, MaandTarief, Status
FROM dbo.Contracten
FOR SYSTEM_TIME AS OF '2026-11-15T09:30:00';

-- Alle historische en huidige versies van één contract
SELECT ContractId, MaandTarief, Status, ValidFrom, ValidTo
FROM dbo.Contracten
FOR SYSTEM_TIME ALL
WHERE ContractId = 1042
ORDER BY ValidFrom;
```

## Voorbeeld

De query met `FOR SYSTEM_TIME ALL` toont de volledige levenscyclus van contract 1042 met exacte UTC-tijdstempels.

```text output
ContractId  MaandTarief  Status   ValidFrom                   ValidTo
----------- ------------ -------- --------------------------- ---------------------------
1042        149.00       Actief   2026-01-10 08:15:22.4102912 2026-06-01 12:04:11.8831020
1042        165.00       Actief   2026-06-01 12:04:11.8831020 2026-11-20 14:42:05.1904411
1042        165.00       Opgezegd 2026-11-20 14:42:05.1904411 9999-12-31 23:59:59.9999999
```

De huidige actuele rij is herkenbaar aan de einddatum `9999-12-31 23:59:59.9999999`.

## Veelvoorkomende fouten

- Lokale tijd (CET/CEST) gebruiken in `FOR SYSTEM_TIME AS OF` zonder conversie naar UTC, waardoor queries een uur of twee uur naast het gewenste moment zoeken.
- Geen expliciete `HISTORY_TABLE`-naam opgeven, waardoor SQL Server een cryptische naam zoals `dbo.MSSQL_TemporalHistoryFor_123456789` genereert.
- Schemawijzigingen proberen uit te voeren zonder te weten dat `DROP TABLE` of `TRUNCATE TABLE` geblokkeerd is zolang `SYSTEM_VERSIONING = ON` actief is.
- De historietabel laten groeien zonder `HISTORY_RETENTION_PERIOD` of paginacompressie, wat op termijn onnodig veel opslag inneemt.

## Controle achteraf

Controleer via `sys.tables` of de temporal table, de gekoppelde historietabel en het retentiebeleid correct actief zijn.

```sql safe
SELECT
    t.name AS actuele_tabel,
    t.temporal_type_desc,
    h.name AS historietabel,
    t.history_retention_period,
    t.history_retention_period_unit_desc
FROM sys.tables AS t
LEFT JOIN sys.tables AS h
    ON t.history_table_id = h.object_id
WHERE t.name = 'Contracten';
```

---
id: appdb-mssql-dynamic-data-masking-ddm
title: Dynamic Data Masking (DDM) configureren in SQL Server om gevoelige kolommen af te schermen
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je met Dynamic Data Masking in SQL Server gevoelige velden zoals e-mailadressen en rekeningnummers realtime maskeert voor niet-geprivilegieerde gebruikers.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, Dynamic Data Masking, T-SQL, Beveiliging]
tags: [sql-server, dynamic-data-masking, ddm, privacy, avg, gdpr, unmask, databeveiliging, kolommen]
wp: [P2-K1-W1, B1-K2-W2]
related: [appdb-mssql-always-encrypted-kolommen, sql-server-logins-users-rollen, appdb-mssql-sql-audit-server-database]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server | https://learn.microsoft.com/en-us/sql/relational-databases/security/dynamic-data-masking | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Dynamic Data Masking (DDM) scherm je gevoelige klantgegevens zoals e-mailadressen, telefoonnummers of salarissen direct in de query-uitvoer af voor supportmedewerkers, rapportagegebruikers en ontwikkelaars. De opgeslagen data in de tabel blijft ongewijzigd en bestaande applicaties hoeven niet te worden aangepast.

## Werking en kernbegrippen

DDM past tijdens het teruggeven van een `SELECT`-resultaat een maskerfunctie toe op kolomniveau. Gebruikers met het recht `UNMASK` (en rollen met `CONTROL`-rechten zoals `db_owner` of `sysadmin`) zien altijd de echte waarden. DDM is bedoeld om onbedoelde inzage te voorkomen, niet als waterdichte encryptie tegen kwaadwillende gebruikers die ad-hoc `WHERE`-queries mogen draaien.

| Maskerfunctie | Syntaxisvoorbeeld | Voorbeeldinvoer | Gemaskeerde uitvoer |
| --- | --- | --- | --- |
| `default()` | `FUNCTION = 'default()'` | `Jan de Vries` / `4500.00` | `XXXX` / `0.00` |
| `email()` | `FUNCTION = 'email()'` | `l.jansen@voorbeeld.nl` | `lXXX@XXXX.com` |
| `partial()` | `FUNCTION = 'partial(2, "XXXXXX", 2)'` | `NL91ABNA0417164300` | `NLXXXXXX00` |
| `random()` | `FUNCTION = 'random(1000, 9999)'` | `5200` | Willekeurige waarde tussen 1000 en 9999 |

## Configuratie en commando's

Voeg maskerregels toe aan bestaande kolommen in een klantentabel zonder downtime voor lopende applicaties.

```sql admin
USE KlantAdministratie;

ALTER TABLE dbo.Klanten
ALTER COLUMN Email ADD MASKED WITH (FUNCTION = 'email()');

ALTER TABLE dbo.Klanten
ALTER COLUMN IBAN ADD MASKED WITH (FUNCTION = 'partial(4, "XXXXXXXXXX", 4)');

ALTER TABLE dbo.Klanten
ALTER COLUMN Geboortejaar ADD MASKED WITH (FUNCTION = 'random(1950, 2005)');
```

Geef een specifieke supportrol leesrechten zonder `UNMASK`, en geef alleen de compliance-rol gericht `UNMASK`-rechten (vanaf SQL Server 2022 kan dit zelfs op tabel- of kolomniveau).

```sql admin
GRANT SELECT ON dbo.Klanten TO rol_servicedesk;

-- Granulaire UNMASK vanaf SQL Server 2022 op één kolom
GRANT UNMASK ON dbo.Klanten(Email) TO rol_compliance;
```

Test het masker direct door tijdelijk de context van een niet-geprivilegieerde gebruiker aan te nemen.

```sql safe
EXECUTE AS USER = 'example_support_user';
SELECT TOP (3) KlantId, Email, IBAN, Geboortejaar
FROM dbo.Klanten;
REVERT;
```

## Voorbeeld

Wanneer `example_support_user` de tabel bevraagt, levert SQL Server automatisch de gemaskeerde weergave terug.

```text output
KlantId     Email           IBAN               Geboortejaar
----------- --------------- ------------------ ------------
101         mXXX@XXXX.com   NL91XXXXXXXXXX4300 1984
102         pXXX@XXXX.com   NL20XXXXXXXXXX9182 1967
103         sXXX@XXXX.com   NL44XXXXXXXXXX1029 1998
```

De servicedeskmedewerker kan het record nog wel herkennen aan de eerste en laatste vier tekens van de IBAN, zonder het volledige rekeningnummer in te zien.

## Veelvoorkomende fouten

- DDM inzetten als vervanging voor versleuteling bij gebruikers die vrije `WHERE`-predicaten mogen uitvoeren; via gerichte filters (zoals `WHERE Salaris > 5000`) is een gemaskeerde waarde te herleiden.
- Testen met een `sysadmin`- of `db_owner`-account en denken dat DDM niet werkt, terwijl deze rollen impliciet altijd `UNMASK` hebben.
- Een gebruiker met `SELECT`-rechten ook `UPDATE`-rechten geven op gemaskeerde kolommen, waarna een slecht geschreven applicatie de letterlijke tekst `XXXX` terugschrijft in de database.
- Vergeten dat gekopieerde tabellen via `SELECT INTO` vanuit een geprivilegieerde sessie de maskerdefinitie niet overnemen.

## Controle achteraf

Vraag via `sys.masked_columns` een overzicht op van alle kolommen in de database waarop een masker actief is.

```sql safe
SELECT
    OBJECT_SCHEMA_NAME(object_id) AS schema_naam,
    OBJECT_NAME(object_id) AS tabelnaam,
    name AS kolomnaam,
    masking_function
FROM sys.masked_columns
WHERE is_masked = 1
ORDER BY tabelnaam, kolomnaam;
```

---
id: appdb-mssql-always-encrypted-kolommen
title: SQL Server Always Encrypted configureren voor client-side kolomversleuteling buiten bereik van DBA's
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je met Always Encrypted gevoelige kolommen aan de clientzijde versleutelt zodat zelfs SQL Server-beheerders geen platte tekst kunnen lezen.
kind: procedure
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, Always Encrypted, PowerShell, T-SQL]
tags: [sql-server, always-encrypted, kolomversleuteling, cmk, cek, deterministic, randomized, privacy, security]
wp: [P2-K1-W1, B1-K2-W2]
related: [sql-server-transparent-data-encryption-tde-concept, appdb-mssql-dynamic-data-masking-ddm, appdb-mssql-sql-audit-server-database]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server | https://learn.microsoft.com/en-us/sql/relational-databases/security/encryption/always-encrypted-database-engine | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Always Encrypted scheid je databeheer van datatoegang: de SQL Server-clientdriver versleutelt en ontsleutelt gevoelige kolommen zoals BSN-nummers of betaalgegevens op de applicatieserver. De SQL Server-engine ontvangt en bewaart uitsluitend ciphertext, waardoor zelfs een `sysadmin` of een gecompromitteerde databasehost de platte tekst niet kan inzien.

## Werking en kernbegrippen

Always Encrypted gebruikt een tweelaagse sleutelhiërarchie. De Column Master Key (CMK) staat uitsluitend in een externe sleutelopslag (zoals Windows Certificate Store, Azure Key Vault of een HSM) waar de applicatieserver toegang toe heeft, maar de SQL Server niet. De Column Encryption Key (CEK) versleutelt de kolommen zelf en wordt versleuteld door de CMK opgeslagen in de databasemetadata.

| Versleutelingstype | Ondersteunde operaties | Veiligheidsprofiel | Aanbevolen gebruik |
| --- | --- | --- | --- |
| `DETERMINISTIC` | Gelijkheidszoekopdrachten (`=`), `JOIN`, `GROUP BY`, indexering | Identieke invoer geeft identieke ciphertext | Zoekbare sleutelvelden zoals BSN of klantnummer (vereist `_BIN2`-collatie) |
| `RANDOMIZED` | Geen directe zoek-, sorteer- of join-operaties zonder Secure Enclaves | Identieke invoer geeft steeds unieke ciphertext | Zeer gevoelige velden zoals loonstroken, medische notities of IBAN |

## Configuratie en commando's

Genereer eerst via PowerShell (met de `SqlServer`-module) een certificaat in de Windows Certificate Store op een beheerwerkstation of applicatieserver en registreer de CMK en CEK in de database.

```powershell change
Import-Module SqlServer

$cert = New-SelfSignedCertificate `
    -Subject "CN=AlwaysEncrypted_KlantDB_CMK" `
    -CertStoreLocation "Cert:\LocalMachine\My" `
    -KeyExportPolicy Exportable `
    -Type DocumentEncryptionCert `
    -KeyUsage DataEncipherment `
    -KeySpec KeyExchange `
    -KeyLength 2048

$db = Get-SqlDatabase -ServerInstance "SQL01\PROD" -Name "KlantAdministratie"

$cmkSettings = New-SqlCertificateStoreColumnMasterKeySettings `
    -CertificateStoreLocation "LocalMachine" `
    -Thumbprint $cert.Thumbprint

New-SqlColumnMasterKey -Name "CMK_KlantGegevens" -InputObject $db -ColumnMasterKeySettings $cmkSettings
New-SqlColumnEncryptionKey -Name "CEK_KlantGegevens" -InputObject $db -ColumnMasterKey "CMK_KlantGegevens"
```

Maak daarna de tabel aan waarin de gevoelige kolommen gebruikmaken van de aangemaakte `CEK_KlantGegevens`. Voor deterministische versleuteling is een binaire `_BIN2`-collatie verplicht.

```sql admin
USE KlantAdministratie;

CREATE TABLE dbo.PersoonsGegevens
(
    PersoonId INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PersoonsGegevens PRIMARY KEY,
    BSN CHAR(9) COLLATE Latin1_General_BIN2
        ENCRYPTED WITH (
            COLUMN_ENCRYPTION_KEY = CEK_KlantGegevens,
            ENCRYPTION_TYPE = DETERMINISTIC,
            ALGORITHM = 'AEAD_AES_256_CBC_HMAC_SHA_256'
        ) NOT NULL,
    Salaris DECIMAL(10,2)
        ENCRYPTED WITH (
            COLUMN_ENCRYPTION_KEY = CEK_KlantGegevens,
            ENCRYPTION_TYPE = RANDOMIZED,
            ALGORITHM = 'AEAD_AES_256_CBC_HMAC_SHA_256'
        ) NOT NULL
);
```

Schakel in de connection string van de applicatie (bijvoorbeeld Microsoft.Data.SqlClient of ODBC Driver 17/18) client-side ontsleuteling in en gebruik altijd geparametriseerde queries.

```ini change
Server=SQL01\PROD;Database=KlantAdministratie;Integrated Security=True;Column Encryption Setting=Enabled;Encrypt=True;
```

## Voorbeeld

Wanneer een DBA zonder toegang tot het CMK-certificaat de tabel rechtstreeks bevraagt via SSMS, toont SQL Server uitsluitend binaire ciphertext.

```text output
PersoonId   BSN                                                                    Salaris
----------- ---------------------------------------------------------------------- ----------------------------------------------------------------------
1           0x01C48F9A21B7E04D8C11F302A9B4C6D8E0F213456789ABCDEF0123456789ABCDEF12 0x019A3B7C4E12F8D056A1B2C3D4E5F60718293A4B5C6D7E8F90A1B2C3D4E5F60788
2           0x017E2A4B9C10D5F38A62E140B7C9D2E5F80123456789ABCDEF0123456789ABCDEF34 0x014D8E2F6A91C3B507E9A1C3E507294B6D8F0123456789ABCDEF0123456789ABCD99
```

Alleen een client met zowel `Column Encryption Setting=Enabled` als leesrechten op het CMK-certificaat ziet het oorspronkelijke BSN en salaris.

## Veelvoorkomende fouten

- Het CMK-certificaat op de SQL Server zelf opslaan, waardoor de beveiligingsscheiding tussen DBA en applicatie direct vervalt.
- Literale waarden in `INSERT`- of `WHERE`-statements gebruiken in plaats van geparametriseerde queries, wat een `Operand type clash`-fout veroorzaakt omdat de driver literals niet automatisch versleutelt.
- Vergeten het CMK-certificaat veilig te exporteren (PFX + wachtwoord in kluis) en te distribueren naar alle applicatieservers, waardoor de data bij serververvanging onleesbaar wordt.
- Range-queries (`>`, `<`, `LIKE`) proberen op versleutelde kolommen zonder Always Encrypted with Secure Enclaves.

## Controle achteraf

Controleer in de databasemetadata of de sleutels en versleutelde kolommen juist zijn geregistreerd.

```sql safe
SELECT
    OBJECT_NAME(c.object_id) AS tabelnaam,
    c.name AS kolomnaam,
    c.encryption_type_desc,
    cek.name AS cek_naam
FROM sys.columns AS c
JOIN sys.column_encryption_keys AS cek
    ON c.column_encryption_key_id = cek.column_encryption_key_id
WHERE c.encryption_type IS NOT NULL;
```

---
id: appdb-mssql-sql-audit-server-database
title: SQL Server Audit en Server Audit Specifications opzetten voor compliance-logging
category: applicaties-databases
subcategory: SQL Server
description: Laat zien hoe je met SQL Server Audit, Server Audit Specifications en Database Audit Specifications aanmeldpogingen, rechtenwijzigingen en tabeltoegang vastlegt.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, SQL Server Audit, Extended Events, Compliance]
tags: [sql-server, audit, compliance, logging, server-audit-specification, database-audit-specification, fn_get_audit_file, security]
wp: [P2-K1-W1, B1-K2-W2]
related: [sql-server-logins-users-rollen, appdb-mssql-temporal-tables-historie, sql-server-errorlog-dmv-basis]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server | https://learn.microsoft.com/en-us/sql/relational-databases/security/auditing/sql-server-audit-database-engine | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met SQL Server Audit leg je op een gestructureerde, lichtgewicht manier vast wie inlogt, welke rechten worden gewijzigd en welke gevoelige tabellen worden gelezen of aangepast. Deze vastlegging ondersteunt interne beveiligingscontroles en normenkaders zoals ISO 27001, NEN 7510 en AVG.

## Werking en kernbegrippen

SQL Server Audit is gebouwd op Extended Events en kent drie bouwstenen. Een Server Audit bepaalt waar de logbestanden worden opgeslagen (bestand, Windows Security Log of Application Log) en hoe groot ze mogen worden. Daarop koppel je één Server Audit Specification (voor instantiebrede gebeurtenissen) en per database optioneel één Database Audit Specification (voor object- en rechtenacties).

| Onderdeel | Niveau | Voorbeelden van vastgelegde acties | Belangrijke optie |
| --- | --- | --- | --- |
| `SERVER AUDIT` | Instantie | Doelpad, bestandsgrootte, rollover en foutgedrag | `ON_FAILURE = CONTINUE` of `FAIL_OPERATION` |
| `SERVER AUDIT SPECIFICATION` | Instantie | `FAILED_LOGIN_GROUP`, `SERVER_ROLE_MEMBER_CHANGE_GROUP`, `AUDIT_CHANGE_GROUP` | Max. 1 specificatie per audit per instantie |
| `DATABASE AUDIT SPECIFICATION` | Database | `SELECT`, `UPDATE`, `DELETE` op tabellen, `DATABASE_PERMISSION_CHANGE_GROUP` | Koppelt rechtstreeks aan een bestaande `SERVER AUDIT` |
| `sys.fn_get_audit_file` | Queryfunctie | Leest binaire `.sqlaudit`-bestanden als tabel uit | Ondersteunt wildcards (`*.sqlaudit`) |

## Configuratie en commando's

Maak eerst op instantieniveau de Server Audit aan richting een beveiligde map waar alleen het SQL Server-serviceaccount schrijfrechten heeft, en activeer de audit.

```sql admin
USE master;

CREATE SERVER AUDIT Audit_Compliance
TO FILE
(
    FILEPATH = 'D:\SQLAudit\',
    MAXSIZE = 250 MB,
    MAX_ROLLOVER_FILES = 20,
    RESERVE_DISK_SPACE = OFF
)
WITH
(
    QUEUE_DELAY = 1000,
    ON_FAILURE = CONTINUE
);

ALTER SERVER AUDIT Audit_Compliance WITH (STATE = ON);
```

Koppel daarna een Server Audit Specification voor aanmeld- en rechtengebeurtenissen en een Database Audit Specification voor toegang tot een gevoelige klantentabel.

```sql admin
CREATE SERVER AUDIT SPECIFICATION ServerSpec_Security
FOR SERVER AUDIT Audit_Compliance
    ADD (FAILED_LOGIN_GROUP),
    ADD (SERVER_ROLE_MEMBER_CHANGE_GROUP),
    ADD (SERVER_PRINCIPAL_CHANGE_GROUP),
    ADD (AUDIT_CHANGE_GROUP)
WITH (STATE = ON);

USE KlantAdministratie;

CREATE DATABASE AUDIT SPECIFICATION DbSpec_KlantToegang
FOR SERVER AUDIT Audit_Compliance
    ADD (SELECT, UPDATE, DELETE ON dbo.Klanten BY public),
    ADD (DATABASE_ROLE_MEMBER_CHANGE_GROUP)
WITH (STATE = ON);
```

Lees de vastgelegde gebeurtenissen direct uit met `sys.fn_get_audit_file`.

```sql safe
SELECT TOP (20)
    event_time,
    action_id,
    succeeded,
    server_principal_name,
    database_name,
    object_name,
    statement
FROM sys.fn_get_audit_file('D:\SQLAudit\Audit_Compliance_*.sqlaudit', DEFAULT, DEFAULT)
ORDER BY event_time DESC;
```

## Voorbeeld

Onderstaande uitvoer toont een mislukte aanmelding en een geregistreerde leesactie op `dbo.Klanten`.

```text output
event_time                  action_id succeeded server_principal_name database_name      object_name statement
--------------------------- --------- --------- --------------------- ------------------ ----------- ---------------------------------------------
2026-12-09 10:14:22.4182910 SL        1         CORP\rap_gebruiker    KlantAdministratie Klanten     SELECT TOP 50 * FROM dbo.Klanten
2026-12-09 10:12:05.1104820 LGIF      0         example_app_user      master             NULL        Login failed for user 'example_app_user'.
```

De kolom `action_id` geeft met `SL` een `SELECT` aan en met `LGIF` een mislukte login (`Login Failed`).

## Veelvoorkomende fouten

- `ON_FAILURE = SHUTDOWN` instellen op een productie-instantie zonder strikte schijfmonitoring, waardoor SQL Server zichzelf stopt zodra de audit-schijf vol raakt.
- `SUCCESSFUL_LOGIN_GROUP` aanzetten op een drukke applicatieserver zonder connection pooling, wat gigabytes aan auditlogs per uur genereert.
- Vergeten om na `CREATE SERVER AUDIT` expliciet `WITH (STATE = ON)` uit te voeren, waardoor de audit uitgeschakeld blijft.
- Een `WHERE`-filter in de audit weglaten voor drukke monitoring-accounts, waardoor echte afwijkingen verdrinken in ruis.

## Controle achteraf

Controleer of de audit draait, actief naar het verwachte bestand schrijft en of alle specificaties zijn ingeschakeld.

```sql safe
SELECT
    a.name AS audit_naam,
    a.is_state_enabled,
    s.status_desc,
    s.audit_file_path
FROM sys.server_audits AS a
JOIN sys.dm_server_audit_status AS s
    ON a.audit_id = s.audit_id;
```

---
id: appdb-mssql-log-shipping-dr-opzet
title: SQL Server Log Shipping inrichten als eenvoudige disaster recovery met geplande log-restores
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je SQL Server Log Shipping opzet en monitort voor betrouwbare disaster recovery zonder clusterinfrastructuur.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, Log Shipping, SQL Server Agent, Disaster Recovery]
tags: [sql-server, log-shipping, disaster-recovery, dr, transactielog, backup, restore, standby, norecovery]
wp: [P2-K1-W3, B1-K3-W1]
related: [sql-server-transactielog-backup-pitr, sql-server-always-on-listener-subnet-failover, appdb-mssql-contained-databases-portabiliteit]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server | https://learn.microsoft.com/en-us/sql/database-engine/log-shipping/about-log-shipping-sql-server | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met SQL Server Log Shipping houd je een warme reservekopie van een database bij op een tweede server door automatisch transactielog-backups te maken, te kopiëren en in te lezen. Deze techniek werkt vanaf SQL Server Standard Edition, vereist geen Windows Server Failover Cluster en biedt bovendien bescherming tegen menselijke fouten door een instelbare restore-vertraging.

## Werking en kernbegrippen

Log Shipping steunt op drie SQL Server Agent-jobs: een backup-job op de primaire server, een copy-job op de secundaire server die `.trn`-bestanden van een netwerkshare haalt, en een restore-job die deze logs opeenvolgend inleest. De brondatabase moet in het `FULL` of `BULK_LOGGED` recovery model staan. Failover gebeurt altijd handmatig, zodat je volledige controle houdt over wanneer de uitwijkomgeving actief wordt.

| Secundaire modus | Beschikbaarheid secundaire DB | Gedrag tijdens log-restore | Typisch gebruik |
| --- | --- | --- | --- |
| `NORECOVERY` | Niet leesbaar (`Restoring...`) | Snelste en meest storingsvrije restore | Zuivere disaster recovery |
| `STANDBY` | Alleen-lezen tussen restores door | Kan actieve leessessies verbreken (`disconnect_users = 1`) | DR gecombineerd met incidentele rapportage |

## Configuratie en commando's

Zorg eerst dat de primaire database in `FULL` recovery staat en maak een initiële volledige backup plus transactielog-backup om de secundaire database met `NORECOVERY` te initialiseren.

```sql admin
-- Op de primaire server
ALTER DATABASE OrderVerwerking SET RECOVERY FULL;

BACKUP DATABASE OrderVerwerking
TO DISK = '\\filesrv01\sql_logship\OrderVerwerking_init.bak'
WITH COMPRESSION, CHECKSUM, INIT;
```

```sql admin
-- Op de secundaire server
RESTORE DATABASE OrderVerwerking
FROM DISK = '\\filesrv01\sql_logship\OrderVerwerking_init.bak'
WITH NORECOVERY, STATS = 10;
```

Configureer vervolgens op de primaire server de Log Shipping-bron via `sp_add_log_shipping_primary_database` (de bijbehorende SQL Agent-jobs kun je daarna via SSMS of `sp_add_jobschedule` koppelen).

```sql admin
-- Op de primaire server
DECLARE @LS_BackupJobId AS UNIQUEIDENTIFIER;
DECLARE @LS_PrimaryId AS UNIQUEIDENTIFIER;

EXEC master.dbo.sp_add_log_shipping_primary_database
    @database = N'OrderVerwerking',
    @backup_directory = N'D:\SQLBackups\LogShip',
    @backup_share = N'\\sql01\LogShip',
    @backup_job_name = N'LSBackup_OrderVerwerking',
    @backup_retention_period = 4320,
    @backup_compression = 1,
    @backup_threshold = 45,
    @threshold_alert_enabled = 1,
    @history_retention_period = 5760,
    @backup_job_id = @LS_BackupJobId OUTPUT,
    @primary_id = @LS_PrimaryId OUTPUT,
    @overwrite = 1;
```

Bij een geplande of ongeplande failover maak je eerst (indien de primaire server nog bereikbaar is) een tail-log backup en breng je de secundaire database online.

```sql admin
-- Op de primaire server (indien nog online)
BACKUP LOG OrderVerwerking
TO DISK = '\\sql01\LogShip\OrderVerwerking_taillog.trn'
WITH NORECOVERY, COMPRESSION;

-- Op de secundaire server na het inlezen van alle openstaande logs
RESTORE LOG OrderVerwerking
FROM DISK = '\\sql01\LogShip\OrderVerwerking_taillog.trn'
WITH RECOVERY;
```

## Voorbeeld

Met `sp_help_log_shipping_monitor` controleer je direct de synchronisatiestatus en de achterstand in minuten op de secundaire server.

```text output
status is_primary server  database_name    time_since_last_backup last_backup_file                                  time_since_last_restore
------ ---------- ------- ---------------- ---------------------- ------------------------------------------------- -----------------------
0      1          SQL01   OrderVerwerking  6                      \\sql01\LogShip\OrderVerwerking_202612091115.trn  NULL
0      0          SQL02   OrderVerwerking  NULL                   NULL                                              8
```

Een `status` van `0` betekent gezond; de laatste backup liep 6 minuten geleden en de laatste restore op `SQL02` 8 minuten geleden.

## Veelvoorkomende fouten

- Een aparte ad-hoc transactielog-backup maken buiten Log Shipping om (bijvoorbeeld via een tweede backup-tool), waardoor de LSN-keten breekt en de restore-job op de secundaire server faalt.
- Het SQL Server Agent-serviceaccount van de secundaire server geen leesrechten geven op de netwerkshare (`@backup_share`) of schrijfrechten in de lokale kopieermap.
- Vergeten om SQL-logins, gekoppelde servers en SQL Agent-jobs mee te synchroniseren naar de secundaire server, waardoor applicaties na failover niet kunnen inloggen.
- De backup-retentie (`@backup_retention_period`) korter instellen dan een geplande restore-vertraging, waardoor nog niet ingelezen logbestanden al worden verwijderd.

## Controle achteraf

Controleer op zowel de primaire als de secundaire server de monitor-tabellen in `msdb` en verifieer dat alle drie de Agent-jobs foutloos draaien.

```sql safe
EXEC master.dbo.sp_help_log_shipping_monitor;

SELECT
    secondary_database,
    last_copied_file,
    last_restored_file,
    last_restored_date
FROM msdb.dbo.log_shipping_monitor_secondary;
```

---
id: appdb-mssql-contained-databases-portabiliteit
title: Contained Databases in SQL Server gebruiken om orphaned users bij failover te voorkomen
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe Partially Contained Databases authenticatie in de database zelf opslaan om orphaned users na migratie of failover te elimineren.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, Contained Databases, Authenticatie, T-SQL]
tags: [sql-server, contained-database, orphaned-users, failover, migratie, authenticatie, portabiliteit, logins]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-server-logins-users-rollen, sql-server-always-on-listener-subnet-failover, appdb-mssql-log-shipping-dr-opzet]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server | https://learn.microsoft.com/en-us/sql/relational-databases/databases/contained-databases | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Partially Contained Databases verplaats je gebruikersauthenticatie van de instantie (`master`) naar de gebruikersdatabase zelf. Wanneer je een database herstelt op een andere server of een failover uitvoert binnen Always On of Log Shipping, werken applicatieaccounts direct door zonder dat je logins hoeft te synchroniseren of orphaned users moet herstellen.

## Werking en kernbegrippen

In een klassieke SQL Server-opzet hangt een databasegebruiker via een SID vast aan een server-login in `master`. Bij verplaatsing naar een andere instantie ontbreekt die login of heeft hij een andere SID, met een orphaned user als gevolg. Een contained database slaat wachtwoordhashes en Windows-referenties lokaal op in `sys.database_principals` en lost ook collatieverschillen in `tempdb` automatisch op.

| Eigenschap | Traditionele database | Partially Contained Database |
| --- | --- | --- |
| Authenticatie | Via server-login in `master` | Direct op databaseniveau (`WITH PASSWORD` of Windows-user) |
| Failover / Restore naar andere server | Logins moeten apart worden gesynchroniseerd | Gebruikers blijven direct werken zonder extra actie |
| Connection string | `Initial Catalog` optioneel | `Initial Catalog` (databasenaam) verplicht bij aanmelden |
| `tempdb`-collatieconflict | Kans op fout 468 bij andere instantiecollatie | Tijdelijke tabellen gebruiken standaard de databasecollatie |

## Configuratie en commando's

Schakel eerst op instantieniveau ondersteuning voor contained database authentication in.

```sql admin
EXEC sp_configure 'contained database authentication', 1;
RECONFIGURE;
```

Zet vervolgens een bestaande database om naar `PARTIAL` containment en maak een nieuwe contained applicatiegebruiker aan zonder server-login.

```sql admin
ALTER DATABASE KlantPortaal
SET CONTAINMENT = PARTIAL;

USE KlantPortaal;

CREATE USER example_app_user WITH PASSWORD = '<sterk_wachtwoord>';
ALTER ROLE db_datareader ADD MEMBER example_app_user;
ALTER ROLE db_datawriter ADD MEMBER example_app_user;
```

Bestaande gebruikers die nog aan een server-login gekoppeld zijn, kun je zonder wachtwoordverlies migreren met `sp_migrate_user_to_contained`.

```sql admin
USE KlantPortaal;

EXEC sp_migrate_user_to_contained
    @username = N'example_legacy_user',
    @rename = N'keep_name',
    @disablelogin = N'do_not_disable_login';
```

## Voorbeeld

Onderstaande query controleert welke gebruikers in `KlantPortaal` volledig op databaseniveau worden geauthenticeerd.

```text output
name                 type_desc  authentication_type_desc
-------------------- ---------- ------------------------
example_app_user     SQL_USER   DATABASE
example_legacy_user  SQL_USER   DATABASE
dbo                  SQL_USER   INSTANCE
```

Zowel `example_app_user` als de gemigreerde `example_legacy_user` hebben nu `authentication_type_desc = DATABASE` en zijn niet langer afhankelijk van `master`.

## Veelvoorkomende fouten

- Een applicatie laten verbinden zonder `Database=` of `Initial Catalog=` in de connection string; SQL Server weet dan niet tegen welke contained database de gebruiker moet worden gecontroleerd.
- Vergeten om `contained database authentication = 1` ook op alle secundaire replica's of DR-servers in te schakelen, waardoor inloggen direct na failover mislukt.
- Contained databases combineren met verouderde features zoals replicatie, Change Data Capture (CDC) of `sp_addlinkedserver`-afhankelijkheden zonder eerst `sys.dm_db_uncontained_entities` te controleren.
- `db_owner`-rechten ruimhartig uitdelen aan ontwikkelaars; in een contained database kan een `db_owner` zelf nieuwe aanmeldende gebruikers aanmaken zonder tussenkomst van een `sysadmin`.

## Controle achteraf

Controleer de containment-status van de database en inventariseer eventuele objecten die nog instantie-afhankelijk zijn.

```sql safe
SELECT name, containment_desc
FROM sys.databases
WHERE name = 'KlantPortaal';

USE KlantPortaal;
SELECT class_name, statement_type, feature_name
FROM sys.dm_db_uncontained_entities;
```

---
id: appdb-mssql-wait-stats-dm-os-wait-stats
title: SQL Server prestatieproblemen analyseren via sys.dm_os_wait_stats (PAGEIOLATCH, LCK, SOS_SCHEDULER_YIELD)
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je via sys.dm_os_wait_stats en relevante wait types gericht vaststelt of een SQL Server-knelpunt bij schijf-I/O, locking of CPU ligt.
kind: troubleshooting
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, DMV, Performance Tuning, T-SQL]
tags: [sql-server, wait-stats, dm_os_wait_stats, pageiolatch, lck, sos_scheduler_yield, writelog, troubleshooting, performance]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-server-errorlog-dmv-basis, appdb-mssql-maxdop-cost-threshold-tuning, appdb-mssql-tempdb-best-practices-bestanden]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server | https://learn.microsoft.com/en-us/sql/relational-databases/system-dynamic-management-views/sys-dm-os-wait-stats-transact-sql | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `sys.dm_os_wait_stats` achterhaal je snel waar SQL Server-threads de meeste tijd op wachten tijdens het uitvoeren van queries. In plaats van te gissen op basis van algemene CPU- of schijfgrafieken zie je direct of het echte knelpunt ligt bij opslag, geheugendruk, blokkerende transacties of CPU-planning.

## Werking en kernbegrippen

Elke keer dat een thread in SQL Server niet direct verder kan, registreert de engine de oorzaak als een wait type en telt zowel de totale wachttijd (`wait_time_ms`) als de signal wait time (`signal_wait_time_ms`). De resource wait time (`wait_time_ms - signal_wait_time_ms`) is de tijd op de externe bron; een hoge `signal_wait_time_ms` (> 20-25% van het totaal) wijst op CPU-druk omdat een vrijgekomen thread nog in de runnable queue moet wachten op een CPU-scheduler.

| Wait type | Betekenis | Primaire oorzaak | Eerste vervolgstap |
| --- | --- | --- | --- |
| `PAGEIOLATCH_SH` / `EX` | Wachten op het lezen/schrijven van datapagina's vanaf schijf | Trage storage, ontbrekende indexen of te weinig bufferpoolgeheugen | Controleer Page Life Expectancy, storage-latentie en table scans |
| `LCK_M_S` / `LCK_M_X` | Wachten op een rij-, pagina- of tabellock | Lange transacties, blocking chains of ontbrekende indexen | Analyseer `sys.dm_exec_requests` en overweeg `RCSI` |
| `SOS_SCHEDULER_YIELD` | Thread geeft vrijwillig zijn 4ms-CPU-kwantum op | Hoge CPU-belasting door scans, compilaties of scalar UDF's | Zoek top CPU-queries via Query Store of `sys.dm_exec_query_stats` |
| `WRITELOG` | Wachten op het wegschrijven van transactielog-buffers naar schijf | Hoge log-schijflatentie of extreem veel kleine commits | Meet log-schijflatentie via `sys.dm_io_virtual_file_stats` |
| `ASYNC_NETWORK_IO` | SQL Server wacht tot de client resultaten ophaalt | Trage applicatieverwerking rij-voor-rij of traag netwerk | Onderzoek applicatiecode en netwerkbandbreedte |

## Configuratie en commando's

Filter altijd de onschuldige achtergrond-waits weg zodat alleen echte gebruikersknelpunten bovenaan verschijnen.

```sql safe
WITH Waits AS
(
    SELECT
        wait_type,
        waiting_tasks_count,
        wait_time_ms / 1000.0 AS wait_sec,
        (wait_time_ms - signal_wait_time_ms) / 1000.0 AS resource_sec,
        signal_wait_time_ms / 1000.0 AS signal_sec,
        100.0 * wait_time_ms / SUM(wait_time_ms) OVER () AS pct_total
    FROM sys.dm_os_wait_stats
    WHERE wait_type NOT IN (
        'BROKER_EVENTHANDLER', 'BROKER_RECEIVE_WAITFOR', 'BROKER_TASK_STOP',
        'BROKER_TO_FLUSH', 'CHECKPOINT_QUEUE', 'CLR_AUTO_EVENT',
        'DIRTY_PAGE_POLL', 'FT_IFTS_SCHEDULER_IDLE_WAIT', 'HADR_FILESTREAM_IOMGR_IOCOMPLETION',
        'LAZYWRITER_SLEEP', 'LOGMGR_QUEUE', 'ONDEMAND_TASK_QUEUE',
        'REQUEST_FOR_DEADLOCK_SEARCH', 'SLEEP_TASK', 'SQLTRACE_BUFFER_FLUSH',
        'SQLTRACE_INCREMENTAL_FLUSH_SLEEP', 'WAITFOR', 'XE_DISPATCHER_WAIT',
        'XE_TIMER_EVENT', 'QDS_PERSIST_TASK_MAIN_LOOP_SLEEP',
        'QDS_ASYNC_QUEUE', 'SP_SERVER_DIAGNOSTICS_SLEEP'
    )
    AND waiting_tasks_count > 0
)
SELECT TOP (10)
    wait_type,
    waiting_tasks_count,
    CAST(wait_sec AS DECIMAL(12,2)) AS wait_sec,
    CAST(resource_sec AS DECIMAL(12,2)) AS resource_sec,
    CAST(signal_sec AS DECIMAL(12,2)) AS signal_sec,
    CAST(pct_total AS DECIMAL(5,2)) AS pct_total,
    CAST(wait_sec * 1000.0 / waiting_tasks_count AS DECIMAL(10,2)) AS avg_ms
FROM Waits
ORDER BY wait_sec DESC;
```

Om wait stats tijdens een specifiek incident of na een tuning-aanpassing schoon te meten, kun je de tellers resetten (of liever twee snapshots vergelijken).

```sql admin
-- Alleen uitvoeren als je bewust een nieuw meetvenster wilt starten
DBCC SQLPERF('sys.dm_os_wait_stats', CLEAR);
```

## Voorbeeld

Onderstaande uitvoer wijst duidelijk op een combinatie van schijf-I/O-druk (`PAGEIOLATCH_SH`) en blokkades (`LCK_M_X`), terwijl de gemiddelde wachttijd per lock-wait ruim 410 ms bedraagt.

```text output
wait_type             waiting_tasks_count  wait_sec   resource_sec signal_sec pct_total avg_ms
--------------------- -------------------- ---------- ------------ ---------- --------- ------
PAGEIOLATCH_SH        1482910              18420.50   18190.10     230.40     48.12     12.42
LCK_M_X               24150                9910.25    9895.00      15.25      25.89     410.36
WRITELOG              812400               4215.80    4102.30      113.50     11.01     5.19
SOS_SCHEDULER_YIELD   3104820              3120.40    140.20       2980.20    8.15      1.01
```

Bij `PAGEIOLATCH_SH` is `avg_ms` 12.42 ms, wat wijst op zowel veel fysieke reads als matige opslaglatentie; bij `SOS_SCHEDULER_YIELD` zit vrijwel de volledige wachttijd in `signal_sec`.

## Veelvoorkomende fouten

- Conclusies trekken uit cumulatieve cijfers van een server die al maanden draait zonder te controleren wanneer SQL Server voor het laatst is herstart of gecleared.
- Onschuldige achtergrond-waits zoals `SLEEP_TASK`, `LAZYWRITER_SLEEP` of `BROKER_TASK_STOP` niet uitfilteren, waardoor 95% van het overzicht uit normale idle-tijd bestaat.
- `DBCC SQLPERF('sys.dm_os_wait_stats', CLEAR)` draaien op een server waar externe monitoring-tools deltas berekenen, waardoor monitoringgrafieken tijdelijk onjuiste waardes tonen.
- Alleen naar het percentage kijken en `avg_ms` negeren; een hoge totale wachttijd met `0.2 ms` gemiddeld heeft een heel andere impact dan een lager totaal met `500 ms` per wait.

## Controle achteraf

Controleer sinds wanneer de huidige wait-statistieken worden verzameld en bekijk desgewenst actuele waits van één lopende sessie via `sys.dm_exec_session_wait_stats`.

```sql safe
SELECT sqlserver_start_time
FROM sys.dm_os_sys_info;

SELECT TOP (5) wait_type, wait_time_ms, waiting_tasks_count
FROM sys.dm_exec_session_wait_stats
WHERE session_id = @@SPID
ORDER BY wait_time_ms DESC;
```

---
id: appdb-mssql-tempdb-best-practices-bestanden
title: SQL Server tempdb optimaliseren met meerdere gelijke databestanden en trace-vlaggen
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je allocatie-contention op PFS-, GAM- en SGAM-pagina's in tempdb voorkomt met meerdere even grote databestanden en moderne SQL Server-instellingen.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, tempdb, T-SQL, Performance Tuning]
tags: [sql-server, tempdb, pagelatch, pfs, gam, sgam, trace-flags, t1117, t1118, databestanden]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-server-tempdb-capaciteit-diagnose, appdb-mssql-wait-stats-dm-os-wait-stats, sql-server-resource-governor-cpu-geheugen-concept]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server | https://learn.microsoft.com/en-us/sql/relational-databases/databases/tempdb-database | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`tempdb` wordt door alle gebruikersdatabases op een SQL Server-instantie gedeeld voor tijdelijke tabellen, sorteerbewerkingen, hash-joins en rijversiebeheer (RCSI). Door `tempdb` correct in te richten met meerdere gelijke databestanden op snelle opslag voorkom je `PAGELATCH`-contention op allocatiepagina's en onverwachte autogrowth-vertragingen.

## Werking en kernbegrippen

Wanneer tientallen sessies gelijktijdig tijdelijke tabellen aanmaken en verwijderen, concurreren ze om toegang tot de interne allocatiepagina's (`PFS`, `GAM` en `SGAM`) in `tempdb`. Met meerdere databestanden van exact dezelfde grootte verdeelt het proportional fill-algoritme van SQL Server de allocaties gelijkmatig over alle bestanden. Vanaf SQL Server 2016 is het gedrag van de klassieke trace-vlaggen `T1117` (gelijktijdig groeien van alle bestanden) en `T1118` (volledige extents in plaats van gemengde extents) standaard ingebouwd voor `tempdb`.

| Best practice | Aanbeveling | Waarom belangrijk |
| --- | --- | --- |
| Aantal databestanden | 1 per logische CPU, maximaal 8 als startpunt | Verlaagt `PAGELATCH_UP`/`EX`-contention op `2:1:1` (PFS) en `2:1:3` (SGAM) |
| Bestandsgrootte en groei | Alle databestanden identieke initiële grootte en vaste MB-groei | Houdt proportional fill in balans en voorkomt hotspots op één groter bestand |
| Trace-vlaggen `T1117` / `T1118` | Alleen nodig op SQL Server 2014 en ouder | In SQL Server 2016+ standaard actief voor `tempdb` |
| Memory-Optimized Metadata | `MEMORY_OPTIMIZED TEMPDB_METADATA = ON` (SQL Server 2019+) | Verplaatst systeemtabel-metadata in `tempdb` naar lock-free geheugentabellen |

## Configuratie en commando's

Controleer eerst het huidige aantal `tempdb`-bestanden, hun grootte en de groei-instellingen.

```sql safe
SELECT
    file_id,
    name,
    type_desc,
    CAST(size * 8.0 / 1024 AS DECIMAL(10,2)) AS grootte_mb,
    CASE WHEN is_percent_growth = 1 THEN CAST(growth AS VARCHAR(10)) + '%'
         ELSE CAST(growth * 8 / 1024 AS VARCHAR(10)) + ' MB'
    END AS autogrowth,
    physical_name
FROM tempdb.sys.database_files
ORDER BY file_id;
```

Pas het bestaande databestand aan naar een ruime, vaste grootte en voeg extra gelijke databestanden toe (hier een voorbeeld voor een server met 4 logische cores op een snelle `T:`-schijf).

```sql admin
USE master;

ALTER DATABASE tempdb
MODIFY FILE (NAME = N'tempdev', SIZE = 2048MB, FILEGROWTH = 512MB);

ALTER DATABASE tempdb
ADD FILE (NAME = N'tempdev2', FILENAME = N'T:\SQLTempDB\tempdev2.ndf', SIZE = 2048MB, FILEGROWTH = 512MB);

ALTER DATABASE tempdb
ADD FILE (NAME = N'tempdev3', FILENAME = N'T:\SQLTempDB\tempdev3.ndf', SIZE = 2048MB, FILEGROWTH = 512MB);

ALTER DATABASE tempdb
ADD FILE (NAME = N'tempdev4', FILENAME = N'T:\SQLTempDB\tempdev4.ndf', SIZE = 2048MB, FILEGROWTH = 512MB);

ALTER DATABASE tempdb
MODIFY FILE (NAME = N'templog', SIZE = 1024MB, FILEGROWTH = 256MB);
```

Controleer bij drukke workloads via `sys.dm_os_waiting_tasks` of er nog allocatie-contention op `tempdb` (`database_id = 2`) optreedt.

```sql safe
SELECT
    session_id,
    wait_type,
    wait_duration_ms,
    resource_description
FROM sys.dm_os_waiting_tasks
WHERE wait_type LIKE 'PAGELATCH_%'
  AND resource_description LIKE '2:%';
```

## Voorbeeld

Na het gelijkmatig inrichten van vier databestanden en één logbestand geeft `tempdb.sys.database_files` een gebalanceerde configuratie terug.

```text output
file_id name      type_desc grootte_mb autogrowth physical_name
------- --------- --------- ---------- ---------- ----------------------------
1       tempdev   ROWS      2048.00    512 MB     T:\SQLTempDB\tempdb.mdf
2       templog   LOG       1024.00    256 MB     T:\SQLTempDB\templog.ldf
3       tempdev2  ROWS      2048.00    512 MB     T:\SQLTempDB\tempdev2.ndf
4       tempdev3  ROWS      2048.00    512 MB     T:\SQLTempDB\tempdev3.ndf
5       tempdev4  ROWS      2048.00    512 MB     T:\SQLTempDB\tempdev4.ndf
```

Alle vier de databestanden hebben exact dezelfde initiële omvang en vaste stapgrootte, waardoor proportional fill de schrijfbelasting gelijk verdeelt.

## Veelvoorkomende fouten

- Bestanden met ongelijke groottes laten staan nadat één bestand ooit is gegroeid, waardoor proportional fill het grootste bestand nog zwaarder belast en `PAGELATCH`-waits terugkeren.
- Procentuele autogrowth (bijvoorbeeld `10%`) ingeschakeld laten, wat bij een grote `tempdb` leidt tot lange pauzes tijdens groeiacties.
- Zonder meting 32 of 64 `tempdb`-bestanden aanmaken op grote servers; begin met maximaal 8 bestanden en verhoog pas in stappen van 4 als `PAGELATCH`-contention aantoonbaar aanhoudt.
- Instant File Initialization (het Windows-recht `Perform Volume Maintenance Tasks` voor het SQL-serviceaccount) niet inschakelen, waardoor groei van `tempdb`-databestanden traag verloopt door zero-initialization.

## Controle achteraf

Verifieer na een geplande herstart (of direct op `sys.master_files`) dat de geconfigureerde bestandsgroottes gelijk zijn opgeslagen en dat `tempdb` zonder fouten is opgebouwd.

```sql safe
SELECT
    name,
    type_desc,
    size * 8 / 1024 AS geconfigureerde_mb,
    growth * 8 / 1024 AS groei_mb
FROM sys.master_files
WHERE database_id = DB_ID('tempdb')
ORDER BY file_id;
```
