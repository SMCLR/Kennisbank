---
id: appdb-mssql-always-on-read-only-routing
title: SQL Server Always On Read-Only Routing configureren
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je Read-Only Routing in SQL Server Always On Availability Groups inricht zodat rapportage- en leesverzoeken automatisch naar een secondary replica worden doorgestuurd.
kind: procedure
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, Always On, Availability Groups, T-SQL]
tags: [sql-server, always-on, availability-groups, read-only-routing, applicationintent, secondary-replica, listener, load-balancing, rapportage]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-server-always-on-listener-subnet-failover, sql-server-availability-group-failover-diagnose, database-read-replicas-rapportagebelasting]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/sql/database-engine/availability-groups/windows/configure-read-only-routing-for-an-availability-group-sql-server | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door Read-Only Routing te configureren op een SQL Server Always On Availability Group (AG) ontlast je de primary replica van zware lees- en rapportagequeries. Applicaties die verbinding maken via de AG-listener met `ApplicationIntent=ReadOnly` worden automatisch omgeleid naar een beschikbare readable secondary replica.

## Werking en kernbegrippen

Read-Only Routing werkt in twee stappen: een client verbindt met de AG-listener en geeft in de connection string zowel een specifieke database (`Initial Catalog`) als `ApplicationIntent=ReadOnly` mee. De primary replica kijkt in de eigen `READ_ONLY_ROUTING_LIST`, kiest de eerste gezonde secondary replica en stuurt de bijbehorende `READ_ONLY_ROUTING_URL` terug naar de clientdriver, die vervolgens direct opnieuw verbindt met de secondary.

| Component | Vereiste instelling | Rol in het routingproces |
| --- | --- | --- |
| `ALLOW_CONNECTIONS` | `READ_ONLY` of `ALL` op secondary | Bepaalt of een replica in de rol van secondary leesverbindingen accepteert |
| `READ_ONLY_ROUTING_URL` | `TCP://fqdn:poort` per replica | Het eindpunt waarnaar de clientdriver wordt doorgestuurd |
| `READ_ONLY_ROUTING_LIST` | Geordende lijst of load-balancing groep | Bepaalt welke secondary replica's worden gekozen wanneer een node primary is |
| AG Listener | Geldige DNS-naam en poort | Centraal startpunt dat inkomende clientverbindingen afhandelt |
| Client connection string | `ApplicationIntent=ReadOnly` + database | Triggert de omleiding via moderne drivers zoals Microsoft ODBC of Microsoft.Data.SqlClient |

Met extra haakjes in de routinglijst, zoals `(('SQL02', 'SQL03'), 'SQL01')`, schakel je round-robin load balancing in over meerdere readable secondary replica's, met een fallback naar de volgende groep bij uitval.

## Configuratie en commando's

Controleer eerst op de huidige primary replica hoe de replica's en bestaande routinglijsten zijn ingesteld.

```sql safe
SELECT
    ar.replica_server_name,
    ar.secondary_role_allow_connections_desc,
    ar.read_only_routing_url,
    rl.routing_priority,
    ar2.replica_server_name AS routed_to_replica
FROM sys.availability_replicas AS ar
LEFT JOIN sys.availability_read_only_routing_lists AS rl
    ON ar.replica_id = rl.replica_id
LEFT JOIN sys.availability_replicas AS ar2
    ON rl.read_only_replica_id = ar2.replica_id
ORDER BY ar.replica_server_name, rl.routing_priority;
```

Configureer op de primary replica voor elke node de secondary-toegang, de routing-URL en de routinglijst. Je moet de routinglijst instellen voor elke replica die ooit primary kan worden, zodat routing ook na een failover blijft werken.

```sql admin
ALTER AVAILABILITY GROUP [AG_Prod]
MODIFY REPLICA ON N'SQL01' WITH (
    SECONDARY_ROLE (
        ALLOW_CONNECTIONS = READ_ONLY,
        READ_ONLY_ROUTING_URL = N'TCP://sql01.example.local:1433'
    )
);

ALTER AVAILABILITY GROUP [AG_Prod]
MODIFY REPLICA ON N'SQL02' WITH (
    SECONDARY_ROLE (
        ALLOW_CONNECTIONS = READ_ONLY,
        READ_ONLY_ROUTING_URL = N'TCP://sql02.example.local:1433'
    )
);

ALTER AVAILABILITY GROUP [AG_Prod]
MODIFY REPLICA ON N'SQL03' WITH (
    SECONDARY_ROLE (
        ALLOW_CONNECTIONS = READ_ONLY,
        READ_ONLY_ROUTING_URL = N'TCP://sql03.example.local:1433'
    )
);

ALTER AVAILABILITY GROUP [AG_Prod]
MODIFY REPLICA ON N'SQL01' WITH (
    PRIMARY_ROLE (READ_ONLY_ROUTING_LIST = (('SQL02', 'SQL03'), 'SQL01'))
);

ALTER AVAILABILITY GROUP [AG_Prod]
MODIFY REPLICA ON N'SQL02' WITH (
    PRIMARY_ROLE (READ_ONLY_ROUTING_LIST = (('SQL01', 'SQL03'), 'SQL02'))
);

ALTER AVAILABILITY GROUP [AG_Prod]
MODIFY REPLICA ON N'SQL03' WITH (
    PRIMARY_ROLE (READ_ONLY_ROUTING_LIST = (('SQL01', 'SQL02'), 'SQL03'))
);
```

Test de omleiding vanaf een applicatie- of beheerstation met `sqlcmd` en de parameter `-K ReadOnly`.

```bash safe
sqlcmd -S ag-prod-listener.example.local,1433 -d VerkoopDB -K ReadOnly -E -Q "SELECT @@SERVERNAME AS ConnectedNode, DATABASEPROPERTYEX(DB_NAME(), 'Updateability') AS Mode;"
```

## Voorbeeld

Bij twee opeenvolgende aanroepen via de listener met `ApplicationIntent=ReadOnly` verdeelt SQL Server de sessies over `SQL02` en `SQL03`, terwijl beide verbindingen in `READ_ONLY`-modus staan.

```text output
ConnectedNode    Mode
---------------- ----------------
SQL02            READ_ONLY

(1 rows affected)

ConnectedNode    Mode
---------------- ----------------
SQL03            READ_ONLY

(1 rows affected)
```

## Veelvoorkomende fouten

- `Initial Catalog` (de databasenaam) weglaten in de connection string: zonder doeldatabase op een AG-database voert SQL Server geen Read-Only Routing uit en landt de sessie alsnog op de primary.
- De `READ_ONLY_ROUTING_LIST` alleen configureren op de huidige primary: na een failover naar `SQL02` stopt de omleiding direct omdat `SQL02` geen eigen routinglijst heeft.
- Een verouderde clientdriver gebruiken (zoals de oude SQL Server Native Client 10 of legacy OLE DB): deze ondersteunen `ApplicationIntent=ReadOnly` niet.
- De poort in `READ_ONLY_ROUTING_URL` weglaten of een niet-bereikbare FQDN opgeven, waardoor de tweede verbindingsstap van de client time-outt op de firewall.

## Controle achteraf

Verifieer na de configuratie zowel de systeembestanden als een daadwerkelijke failover-test.

```sql safe
SELECT
    ag.name AS availability_group,
    ar.replica_server_name,
    ars.role_desc,
    ar.read_only_routing_url
FROM sys.availability_groups AS ag
JOIN sys.availability_replicas AS ar
    ON ag.group_id = ar.group_id
JOIN sys.dm_hadr_availability_replica_states AS ars
    ON ar.replica_id = ars.replica_id;
```

Controleer in de clientapplicatie of rapportagequeries zichtbaar zijn in `sys.dm_exec_requests` op de secondary replica's en niet langer op de primary replica.

---
id: appdb-mssql-backup-compression-striped-files
title: SQL Server back-ups versnellen met compressie en striping
category: applicaties-databases
subcategory: SQL Server
description: Laat zien hoe je grote SQL Server-back-ups aanzienlijk versnelt door compressie, striping over meerdere bestanden en tuning van BUFFERCOUNT en MAXTRANSFERSIZE te combineren.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, T-SQL, Back-up, Opslag]
tags: [sql-server, backup, compressie, striping, buffercount, maxtransfersize, performance, restore, disaster-recovery]
wp: [P2-K1-W3, B1-K3-W1]
related: [sql-server-recovery-models-backupstrategie, sql-server-backup-encryptie-certificaatbeheer, appdb-mssql-instant-recovery-adr-accelerated]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/sql/t-sql/statements/backup-transact-sql | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij databases van honderden gigabytes of meerdere terabytes kan een standaard enkelvoudige back-up het onderhoudsvenster overschrijden. Door back-upcompressie te combineren met striping over meerdere bestanden en gerichte I/O-parameters verkort je de doorlooptijd van zowel `BACKUP DATABASE` als `RESTORE DATABASE` aanzienlijk.

## Werking en kernbegrippen

Wanneer je naar meerdere `TO DISK`-doelen tegelijk schrijft (striping), maakt SQL Server per doelbestand aparte schrijfthreads aan. In combinatie met `COMPRESSION` hoeft er minder data over het netwerk of naar schijf geschreven te worden. Met `BUFFERCOUNT` en `MAXTRANSFERSIZE` stuur je het aantal en de grootte van de I/O-buffers in het geheugen buiten de buffer pool.

| Parameter | Standaardgedrag | Effect bij tuning |
| --- | --- | --- |
| `COMPRESSION` | Afhankelijk van serveroptie `backup compression default` | Verkleint de back-up vaak met 60-80 procent en verlaagt schijf-I/O |
| Meerdere `TO DISK`-bestanden | 1 bestand (1 schrijfthread) | Parallelliseert schrijfacties; 4 tot 8 bestanden is vaak een goede startwaarde |
| `BUFFERCOUNT` | Automatisch berekend door SQL Server | Verhoogt het aantal parallelle I/O-buffers; te hoge waarde kan geheugendruk veroorzaken |
| `MAXTRANSFERSIZE` | Meestal `1048576` (1 MB) bij schijfback-ups | Grotere blokken (`2097152` of `4194304`, max 4 MB) verhogen sequentiële doorvoer |
| `BLOCKSIZE` | `512` bytes of automatisch bepaald | `65536` (64 KB) sluit aan bij standaard NTFS-allocatie voor SQL-volumes |
| `CHECKSUM` | Uitgeschakeld | Voegt paginacontrolesommen toe aan de back-up voor vroegtijdige corruptiedetectie |

Let op het geheugengebruik van een gestripte back-up: het extra geheugen buiten de buffer pool is globaal `BUFFERCOUNT * MAXTRANSFERSIZE`. Bij `BUFFERCOUNT = 64` en `MAXTRANSFERSIZE = 4194304` (4 MB) reserveert SQL Server dus circa 256 MB voor de back-upoperatie.

## Configuratie en commando's

Controleer eerst of back-upcompressie standaard op serverniveau aanstaat en bekijk recente back-updoorvoersnelheden uit `msdb`.

```sql safe
SELECT name, value_in_use
FROM sys.configurations
WHERE name = N'backup compression default';

SELECT TOP (10)
    database_name,
    backup_start_date,
    DATEDIFF(SECOND, backup_start_date, backup_finish_date) AS duration_sec,
    CAST(backup_size / 1048576.0 AS DECIMAL(12, 2)) AS size_mb,
    CAST(compressed_backup_size / 1048576.0 AS DECIMAL(12, 2)) AS compressed_mb
FROM msdb.dbo.backupset
WHERE type = 'D'
ORDER BY backup_start_date DESC;
```

Voer een gestripte, gecomprimeerde back-up uit over vier bestanden met expliciete bufferinstellingen en voortgangsrapportage.

```sql admin
BACKUP DATABASE [ERP_Prod]
TO
    DISK = N'E:\Backups\ERP_Prod_full_01.bak',
    DISK = N'E:\Backups\ERP_Prod_full_02.bak',
    DISK = N'E:\Backups\ERP_Prod_full_03.bak',
    DISK = N'E:\Backups\ERP_Prod_full_04.bak'
WITH
    COMPRESSION,
    CHECKSUM,
    BUFFERCOUNT = 64,
    MAXTRANSFERSIZE = 4194304,
    BLOCKSIZE = 65536,
    STATS = 10;
```

Voor het terugzetten van een gestripte back-up moeten alle bestanden uit de mediaset tegelijk worden opgegeven.

```sql admin
RESTORE DATABASE [ERP_Prod_Test]
FROM
    DISK = N'E:\Backups\ERP_Prod_full_01.bak',
    DISK = N'E:\Backups\ERP_Prod_full_02.bak',
    DISK = N'E:\Backups\ERP_Prod_full_03.bak',
    DISK = N'E:\Backups\ERP_Prod_full_04.bak'
WITH
    MOVE N'ERP_Prod_Data' TO N'F:\Data\ERP_Prod_Test.mdf',
    MOVE N'ERP_Prod_Log' TO N'G:\Logs\ERP_Prod_Test.ldf',
    RECOVERY,
    STATS = 10;
```

## Voorbeeld

Tijdens en na een gestripte back-up rapporteert SQL Server de verwerkte pagina's en de effectieve doorvoersnelheid in MB/sec.

```text output
10 percent processed.
20 percent processed.
...
100 percent processed.
Processed 5242880 pages for database 'ERP_Prod', file 'ERP_Prod_Data' on file 1.
Processed 4 pages for database 'ERP_Prod', file 'ERP_Prod_Log' on file 1.
BACKUP DATABASE successfully processed 5242884 pages in 48.312 seconds (847.921 MB/sec).
```

## Veelvoorkomende fouten

- Eén enkel stripe-bestand kwijtraken of verwijderen: zonder alle bestanden van de stripe-set is de volledige back-up onbruikbaar bij een restore.
- `BUFFERCOUNT` blindelings heel hoog zetten (bijvoorbeeld 1000) bij `MAXTRANSFERSIZE = 4194304`: dit kost 4 GB geheugen buiten de buffer pool en kan `Out of Memory`-fouten of flinke buffer-pool-trimming veroorzaken.
- Te veel stripes kiezen (bijvoorbeeld 32 bestanden op één langzame NAS-share): de overhead en willekeurige I/O vertragen de back-up dan juist in plaats van deze te versnellen.
- Vergeten om bij TDE-versleutelde databases in oudere SQL Server-versies `MAXTRANSFERSIZE > 65536` mee te geven, waardoor back-upcompressie niet effectief werkt.

## Controle achteraf

Verifieer de leesbaarheid en integriteit van de volledige mediaset met `RESTORE VERIFYONLY` en controleer de compressieratio in `msdb.dbo.backupset`.

```sql safe
RESTORE VERIFYONLY
FROM
    DISK = N'E:\Backups\ERP_Prod_full_01.bak',
    DISK = N'E:\Backups\ERP_Prod_full_02.bak',
    DISK = N'E:\Backups\ERP_Prod_full_03.bak',
    DISK = N'E:\Backups\ERP_Prod_full_04.bak'
WITH CHECKSUM;
```

Noteer de behaalde MB/sec en CPU-piek in je onderhoudsdocumentatie, zodat je de optimale combinatie van stripes en `BUFFERCOUNT` per server kunt vastleggen.

---
id: appdb-mssql-instant-recovery-adr-accelerated
title: Accelerated Database Recovery (ADR) in SQL Server inschakelen
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe Accelerated Database Recovery (ADR) in SQL Server 2019 en nieuwer zorgt voor vrijwel directe crash recovery, directe rollbacks en agressieve logtruncatie.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, ADR, Persistent Version Store, T-SQL]
tags: [sql-server, adr, accelerated-database-recovery, pvs, rollback, crash-recovery, transactielog, slogs, rto]
wp: [P2-K1-W3, B1-K3-W1]
related: [sql-server-transactielog-hergebruik-diagnose, sql-server-alter-database-opties, appdb-mssql-backup-compression-striped-files]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/sql/relational-databases/accelerated-database-recovery-concepts | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditioneel duurt databaseherstel na een crash of het terugdraaien van een grote transactie in SQL Server net zo lang als de langstlopende actieve transactie. Met Accelerated Database Recovery (ADR) verkort je zowel crash recovery als rollbacks naar enkele seconden en voorkom je dat één langlopende transactie het hele transactielogboek blokkeert.

## Werking en kernbegrippen

Zonder ADR moet SQL Server bij een crash de volledige redo- en undo-fase doorlopen vanaf het oudste openstaande transactiepunt in het transactielogboek. ADR vervangt dit mechanisme door rijversies persistent op te slaan in de database zelf, waardoor afgebroken transacties logisch ongeldig worden verklaard in plaats van fysiek rij voor rij teruggedraaid.

| ADR-component | Functie | Aandachtspunt voor beheer |
| --- | --- | --- |
| Persistent Version Store (PVS) | Slaat oude rijversies op in de gebruikersdatabase (niet in `tempdb`) | Kost extra opslagruimte; plaats bij voorkeur op een aparte filegroup bij zware OLTP |
| Logical Revert | Maakt rollbacks direct (O(1)) door afgebroken transacties als ongeldig te markeren | Grote `ROLLBACK`-acties blokkeren het systeem niet langer minutenlang |
| sLog (Secondary Log) | In-memory logstream voor niet-geversioneerde operaties zoals locks en metadata | Houdt het herstel van systeemmetadata extreem snel |
| Cleaner | Achtergrondproces dat verlopen versies periodiek uit de PVS verwijdert | Monitor PVS-grootte om opbouw bij langlopende leesqueries tijdig te signaleren |

Doordat niet-gecommitte versies in de PVS staan, kan SQL Server het transactielogboek al afknippen (truncaten) zodra een checkpoint is afgerond, zelfs als er nog een oude open transactie actief is.

## Configuratie en commando's

Controleer eerst of ADR al is ingeschakeld en inspecteer de huidige log- en database-instellingen.

```sql safe
SELECT
    name,
    is_accelerated_database_recovery_on,
    log_reuse_wait_desc
FROM sys.databases
WHERE database_id > 4;
```

Schakel ADR in voor een bestaande database. Optioneel kun je vooraf een aparte filegroup aanmaken om de PVS te scheiden van de reguliere datapagina's.

```sql admin
ALTER DATABASE [OrderDB]
ADD FILEGROUP [FG_PVS];

ALTER DATABASE [OrderDB]
ADD FILE (
    NAME = N'OrderDB_PVS_01',
    FILENAME = N'F:\Data\OrderDB_PVS_01.ndf',
    SIZE = 1024MB,
    FILEGROWTH = 256MB
) TO FILEGROUP [FG_PVS];

ALTER DATABASE [OrderDB]
SET ACCELERATED_DATABASE_RECOVERY = ON
(PERSISTENT_VERSION_STORE_FILEGROUP = [FG_PVS]);
```

Als een aparte filegroup niet nodig is, volstaat de verkorte syntax waarmee de PVS in `PRIMARY` wordt geplaatst.

```sql admin
ALTER DATABASE [OrderDB]
SET ACCELERATED_DATABASE_RECOVERY = ON;
```

Monitor na inschakeling de groei en opschoning van de Persistent Version Store via `sys.dm_tran_persistent_version_store_stats`.

```sql safe
SELECT
    DB_NAME(database_id) AS database_name,
    persistent_version_store_size_kb / 1024.0 AS pvs_size_mb,
    online_index_version_store_size_kb / 1024.0 AS online_idx_pvs_mb,
    aborted_version_cleaner_start_time,
    aborted_version_cleaner_end_time,
    oldest_aborted_transaction_id
FROM sys.dm_tran_persistent_version_store_stats
WHERE database_id = DB_ID(N'OrderDB');
```

## Voorbeeld

Na het inschakelen van ADR op `OrderDB` toont de DMV de actuele omvang van de PVS en de laatste run van de achtergrond-cleaner.

```text output
database_name  pvs_size_mb  online_idx_pvs_mb  aborted_version_cleaner_start_time  aborted_version_cleaner_end_time
-------------- ------------ ------------------ ----------------------------------- ---------------------------------
OrderDB        142.50       0.00               2026-12-09 10:15:02.110             2026-12-09 10:15:02.487
```

## Veelvoorkomende fouten

- Geen rekening houden met extra schijfruimte voor de PVS: bij databases met veel `UPDATE`- en `DELETE`-acties kan de PVS flink groeien en een krappe schijf vullen.
- `ALTER DATABASE ... SET ACCELERATED_DATABASE_RECOVERY = ON` uitvoeren tijdens piekbelasting: het commando vereist een exclusieve database-lock en blijft wachten op actieve sessies tenzij je dit in een onderhoudsvenster plant.
- Aannemen dat ADR alle oorzaken van een vol transactielogboek oplost: een niet-draaiende logback-up in `FULL` recovery model of een achterlopende Availability Group-replica blokkeert logtruncatie nog steeds.
- De PVS-grootte niet monitoren op systemen met langlopende snapshot-rapportages, waardoor de cleaner oude versies pas laat kan opruimen.

## Controle achteraf

Controleer of `is_accelerated_database_recovery_on` op `1` staat en verifieer op welke filegroup de PVS actief is.

```sql safe
SELECT
    d.name,
    d.is_accelerated_database_recovery_on,
    pvs.persistent_version_store_size_kb / 1024.0 AS pvs_size_mb
FROM sys.databases AS d
LEFT JOIN sys.dm_tran_persistent_version_store_stats AS pvs
    ON d.database_id = pvs.database_id
WHERE d.name = N'OrderDB';
```

Indien de PVS onverwacht groot blijft na het beëindigen van een lange transactie, kun je handmatig een opruimronde starten met `EXEC sys.sp_persistent_version_cleanup [OrderDB];`.

---
id: appdb-mssql-row-level-security-predicates
title: Row-Level Security (RLS) met predicates in SQL Server
category: applicaties-databases
subcategory: SQL Server
description: Laat zien hoe je Row-Level Security in SQL Server inricht met inline table-valued functions, filter-predicates en block-predicates om rijtoegang direct in de database af te dwingen.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, Row-Level Security, T-SQL, Security]
tags: [sql-server, rls, row-level-security, security-policy, filter-predicate, block-predicate, session-context, multi-tenant, toegangscontrole]
wp: [B1-K2-W2, P2-K1-W3]
related: [sql-server-permissions-schemas-principals, appdb-mssql-ledger-tabellen-integriteit]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/sql/relational-databases/security/row-level-security | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Row-Level Security (RLS) dwing je toegangsbeperkingen op rijniveau af in de database-engine zelf, in plaats van dit in elke applicatiequery met losse `WHERE`-clausules op te lossen. Zo voorkom je dat een vergeten filter in een rapport, API of ad-hoc query gegevens van andere klanten of afdelingen blootlegt.

## Werking en kernbegrippen

RLS koppelt een `SECURITY POLICY` aan één of meer tabellen. De policy roept een inline table-valued function (iTVF) aan die voor elke rij bepaalt of een gebruiker de rij mag zien of wijzigen. In multi-tenant webapplicaties met één gedeeld serviceaccount wordt de tenant- of gebruikerscontext vaak per sessie doorgegeven via `SESSION_CONTEXT`.

| Onderdeel | Type | Werking |
| --- | --- | --- |
| `FILTER PREDICATE` | Lees- en wijzigingsfilter | Verbergt rijen stilzwijgend voor `SELECT`, `UPDATE` en `DELETE` |
| `BLOCK PREDICATE` | Schrijfbeveiliging | Blokkeert `AFTER INSERT`, `AFTER UPDATE`, `BEFORE UPDATE` of `BEFORE DELETE` met een foutmelding |
| Inline TVF met `SCHEMABINDING` | Predicaatfunctie | Evalueert de toegangsregel en voorkomt dat onderliggende kolommen ongemerkt wijzigen |
| `SESSION_CONTEXT(N'TenantId')` | Sessievariabele | Slaat de actuele tenant veilig op binnen connection pooling |
| Aparte schema (bijv. `sec`) | Scheiding van rechten | Voorkomt dat applicatiegebruikers de predicaatfunctie kunnen aanpassen |

## Configuratie en commando's

Maak een apart beveiligingsschema aan, definieer een inline table-valued function en koppel zowel een filter- als een block-predicate aan de tabel `dbo.Facturen`.

```sql admin
CREATE SCHEMA sec AUTHORIZATION dbo;
GO

CREATE FUNCTION sec.fn_tenant_predicate (@TenantId INT)
RETURNS TABLE
WITH SCHEMABINDING
AS
RETURN
    SELECT 1 AS fn_access_result
    WHERE
        @TenantId = CAST(SESSION_CONTEXT(N'TenantId') AS INT)
        OR IS_ROLEMEMBER(N'db_owner') = 1;
GO

CREATE SECURITY POLICY sec.FacturenTenantPolicy
    ADD FILTER PREDICATE sec.fn_tenant_predicate(TenantId)
        ON dbo.Facturen,
    ADD BLOCK PREDICATE sec.fn_tenant_predicate(TenantId)
        ON dbo.Facturen AFTER INSERT,
    ADD BLOCK PREDICATE sec.fn_tenant_predicate(TenantId)
        ON dbo.Facturen AFTER UPDATE
WITH (STATE = ON, SCHEMABINDING = ON);
GO
```

Stel vanuit de applicatie direct na het openen van een verbinding uit de connection pool de `SESSION_CONTEXT` in (bij voorkeur met `@read_only = 1` voor de duur van de sessie) en voer een query uit.

```sql safe
EXEC sys.sp_set_session_context
    @key = N'TenantId',
    @value = 1042,
    @read_only = 1;

SELECT FactuurId, TenantId, Bedrag
FROM dbo.Facturen;
```

Test ook het block-predicate door te proberen een factuur voor een andere tenant in te voegen.

```sql admin
INSERT INTO dbo.Facturen (FactuurId, TenantId, Bedrag)
VALUES (9001, 2099, 150.00);
```

## Voorbeeld

Bij de `SELECT` ziet de sessie uitsluitend rijen van tenant `1042`, terwijl de `INSERT` voor tenant `2099` direct door SQL Server wordt geweigerd.

```text output
FactuurId   TenantId    Bedrag
----------- ----------- -----------
501         1042        249.50
502         1042        89.00

(2 rows affected)

Msg 33504, Level 16, State 1, Line 1
The attempted operation failed because the target object 'OrderDB.dbo.Facturen' has a block predicate that conflicts with this operation.
```

## Veelvoorkomende fouten

- Alleen een `FILTER PREDICATE` aanmaken en `BLOCK PREDICATE` vergeten: gebruikers kunnen dan geen rijen van andere tenants lezen, maar wel per ongeluk data met een verkeerd `TenantId` wegschrijven.
- `SESSION_CONTEXT` niet opnieuw instellen of resetten bij connection pooling: een hergebruikte verbinding kan anders de context van een vorige gebruiker meenemen als `sp_reset_connection` niet correct wordt aangeroepen.
- Geen index op de filterkolom (`TenantId`) aanmaken: RLS voegt het predicaat toe aan elk uitvoeringsplan, waardoor ontbrekende indexen leiden tot volledige tabelscans.
- Complexe subqueries of scalaire functies in het predicaat plaatsen, wat de query-optimizer belemmert en prestaties sterk verslechtert.

## Controle achteraf

Controleer alle actieve security policies en de gekoppelde predicaten via de systeemcatalogus.

```sql safe
SELECT
    sp.name AS policy_name,
    sp.is_enabled,
    OBJECT_NAME(pr.target_object_id) AS target_table,
    pr.predicate_type_desc,
    pr.operation_desc,
    pr.predicate_definition
FROM sys.security_policies AS sp
JOIN sys.security_predicates AS pr
    ON sp.object_id = pr.object_id;
```

Test altijd met een niet-beheeraccount (niet `db_owner` of `sysadmin`) of zowel lees- als schrijfoperaties correct worden beperkt.

---
id: appdb-mssql-ledger-tabellen-integriteit
title: SQL Server Ledger-tabellen voor data-integriteit
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je in SQL Server 2022 updatable en append-only Ledger-tabellen gebruikt om wijzigingen cryptografisch verifieerbaar vast te leggen en manipulatie aan te tonen.
kind: procedure
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, Ledger, Cryptografie, T-SQL]
tags: [sql-server, ledger, integriteit, audit, sha256, digest, append-only, updatable-ledger, compliance]
wp: [B1-K2-W2, P2-K1-W3]
related: [appdb-mssql-row-level-security-predicates, sql-server-dbcc-checkdb-integriteitscontrole, sql-server-permissions-schemas-principals]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/sql/relational-databases/security/ledger/ledger-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zelfs met strikte rechten kan een gecompromitteerd beheeraccount (zoals `sysadmin`) reguliere tabellen en auditlogs ongemerkt aanpassen. Met SQL Server Ledger (geïntroduceerd in SQL Server 2022) maak je gegevens cryptografisch verifieerbaar, zodat elke ongeoorloofde wijziging aan datapagina's of geschiedenis direct aantoonbaar is tijdens een audit.

## Werking en kernbegrippen

SQL Server berekent voor elke transactie op een Ledger-tabel een SHA-256-hash en bouwt deze op in een Merkle-tree die gekoppeld wordt aan de database-ledger. Periodiek genereer je een database-digest (een cryptografische samenvatting) en sla je die op in onveranderlijke externe opslag (zoals Azure Immutable Blob Storage of een WORM-opslaglocatie). Later kun je de database tegen deze externe digest verifiëren.

| Ledger-type | Toegestane DML | Historietabel | Typische toepassing |
| --- | --- | --- | --- |
| Updatable Ledger-tabel | `INSERT`, `UPDATE`, `DELETE` | Automatisch aangemaakt door SQL Server | Financiële saldi, contractstatussen, stamgegevens met wijzigingshistorie |
| Append-only Ledger-tabel | Alleen `INSERT` | Niet van toepassing | Audittrails, beveiligingslogboeken, keuringsregistraties |
| Database Ledger-views | Alleen-lezen | Combineert actuele rij en historie | Eenvoudige opvraging van wie wanneer welke waarde wijzigde |

## Configuratie en commando's

Maak een updatable Ledger-tabel voor saldi en een append-only Ledger-tabel voor auditgebeurtenissen aan.

```sql admin
CREATE TABLE dbo.RekeningSaldo (
    RekeningId INT NOT NULL PRIMARY KEY,
    KlantNaam NVARCHAR(100) NOT NULL,
    Saldo DECIMAL(18, 2) NOT NULL
)
WITH (
    SYSTEM_VERSIONING = ON (HISTORY_TABLE = dbo.RekeningSaldo_History),
    LEDGER = ON
);

CREATE TABLE dbo.BeveiligingAudit (
    AuditId BIGINT IDENTITY(1, 1) NOT NULL PRIMARY KEY,
    Tijdstip DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    Gebruiker NVARCHAR(128) NOT NULL,
    Actie NVARCHAR(200) NOT NULL
)
WITH (
    LEDGER = ON (APPEND_ONLY = ON)
);
```

Voer wijzigingen uit en bekijk de volledige cryptografische wijzigingsgeschiedenis via de automatisch aangemaakte ledger-view.

```sql admin
INSERT INTO dbo.RekeningSaldo (RekeningId, KlantNaam, Saldo)
VALUES (1001, N'Voorbeeld BV', 5000.00);

UPDATE dbo.RekeningSaldo
SET Saldo = 4750.00
WHERE RekeningId = 1001;
```

```sql safe
SELECT
    v.RekeningId,
    v.Saldo,
    v.ledger_transaction_id,
    v.ledger_operation_type_desc,
    t.commit_time,
    t.principal_name
FROM dbo.RekeningSaldo_Ledger AS v
JOIN sys.database_ledger_transactions AS t
    ON v.ledger_transaction_id = t.transaction_id
ORDER BY v.ledger_transaction_id, v.ledger_sequence_number;
```

Genereer handmatig een database-digest om op te slaan in externe WORM-opslag en verifieer de database tegen die digest.

```sql safe
EXEC sys.sp_generate_database_ledger_digest;
```

```sql safe
DECLARE @digest NVARCHAR(MAX) = N'{"database_name":"FinancienDB","block_id":0,"hash":"0x7A4F...","last_transaction_commit_time":"2026-12-09T11:00:00.0000000","digest_time":"2026-12-09T11:05:00.0000000"}';

EXEC sys.sp_verify_database_ledger @digests = @digest;
```

## Voorbeeld

Wanneer alle hashes van de database-ledger overeenkomen met de aangeleverde externe digest, bevestigt `sp_verify_database_ledger` de integriteit zonder fouten.

```text output
Ledger verification succeeded.
```

Als een aanvaller handmatig een datapagina of historierecord heeft gemanipuleerd, faalt de verificatie met foutmelding `37392` en wijst SQL Server het exacte blok aan dat niet meer klopt.

## Veelvoorkomende fouten

- De gegenereerde database-digest op dezelfde SQL Server of op een beschrijfbare lokale schijf bewaren: een aanvaller met beheerrechten kan dan zowel de database als de digest vervangen.
- Proberen een `UPDATE` of `DELETE` uit te voeren op een append-only Ledger-tabel: SQL Server blokkeert dit standaard met foutmelding `37359`.
- Een bestaande reguliere tabel proberen om te zetten met `ALTER TABLE ... SET (LEDGER = ON)`: in SQL Server moet je een nieuwe Ledger-tabel aanmaken en data migreren via `sp_copy_data_in_batches`.
- Vergeten om de groei van de automatische historietabel te plannen in de capaciteits- en back-upstrategie.

## Controle achteraf

Controleer welke tabellen in de database als Ledger-tabel actief zijn en inspecteer de aangemaakte ledger-blokken.

```sql safe
SELECT
    name,
    ledger_type_desc,
    ledger_view_id
FROM sys.tables
WHERE ledger_type <> 0;

SELECT
    block_id,
    block_size,
    previous_block_hash
FROM sys.database_ledger_blocks
ORDER BY block_id DESC;
```

Plan een periodieke taak (bijvoorbeeld via SQL Server Agent of een extern verificatiescript) die de digest veilig exporteert naar onveranderlijke opslag en periodiek `sp_verify_database_ledger` draait.

---
id: appdb-mssql-service-broker-asynchroon
title: SQL Server Service Broker voor asynchrone verwerking
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je met SQL Server Service Broker betrouwbare, transactionele en asynchrone berichtenverwerking rechtstreeks binnen SQL Server inricht.
kind: procedure
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, Service Broker, T-SQL, Messaging]
tags: [sql-server, service-broker, messaging, queue, asynchroon, activation, dialog, stored-procedure, transacties]
wp: [P2-K1-W1, P2-K1-W3]
related: [sql-server-alter-database-opties, sql-server-transactielog-hergebruik-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/sql/database-engine/service-broker/sql-server-service-broker | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met SQL Server Service Broker ontkoppel je langzame vervolgtaken (zoals factuurverwerking, voorraadherberekening of auditverrijking) van de primaire gebruikerstransactie, zonder een externe message broker te hoeven beheren. Omdat berichten in dezelfde databasetransactie worden weggeschreven, gaan er bij een rollback of crash geen berichten verloren en ontstaan er geen dubbele berichten.

## Werking en kernbegrippen

Service Broker gebruikt een vaste set databaseobjecten waarmee een betrouwbare conversatie (dialog) tussen een verzender (initiator) en een ontvanger (target) wordt opgezet. Via Internal Activation kan een queue automatisch een stored procedure starten zodra er nieuwe berichten binnenkomen.

| Object | Rol in Service Broker |
| --- | --- |
| `MESSAGE TYPE` | Definieert de naam en validatieregel van een bericht (bijv. `WELL_FORMED_XML` of `NONE`) |
| `CONTRACT` | Bepaalt welke berichttypen door de initiator en target mogen worden verstuurd |
| `QUEUE` | Interne tabel waarin berichten transactioneel worden opgeslagen tot ze verwerkt zijn |
| `SERVICE` | Logisch eindpunt dat een `QUEUE` koppelt aan één of meer `CONTRACT`-definities |
| `DIALOG` | Geordende, gegarandeerde berichtenstroom tussen twee services |
| `ACTIVATION` | Mechanisme dat automatisch tot `MAX_QUEUE_READERS` instanties van een stored procedure start |

## Configuratie en commando's

Schakel Service Broker in op de database en maak de basisobjecten (message type, contract, queues en services) aan.

```sql admin
ALTER DATABASE [OrderDB]
SET ENABLE_BROKER WITH ROLLBACK IMMEDIATE;
GO

USE [OrderDB];
GO

CREATE MESSAGE TYPE [//App/OrderVerwerkt]
    VALIDATION = WELL_FORMED_XML;

CREATE CONTRACT [//App/OrderContract] (
    [//App/OrderVerwerkt] SENT BY INITIATOR
);

CREATE QUEUE dbo.OrderInitiatorQueue;
CREATE QUEUE dbo.OrderTargetQueue;

CREATE SERVICE [//App/OrderInitiatorService]
    ON QUEUE dbo.OrderInitiatorQueue;

CREATE SERVICE [//App/OrderTargetService]
    ON QUEUE dbo.OrderTargetQueue ([//App/OrderContract]);
```

Verstuur een asynchroon bericht binnen een transactie en verwerk het bericht vanuit de target-queue.

```sql admin
DECLARE @dialog UNIQUEIDENTIFIER;
DECLARE @payload XML = N'<Order><OrderId>4821</OrderId><Bedrag>199.95</Bedrag></Order>';

BEGIN TRANSACTION;
    BEGIN DIALOG CONVERSATION @dialog
        FROM SERVICE [//App/OrderInitiatorService]
        TO SERVICE N'//App/OrderTargetService'
        ON CONTRACT [//App/OrderContract]
        WITH ENCRYPTION = OFF;

    SEND ON CONVERSATION @dialog
        MESSAGE TYPE [//App/OrderVerwerkt] (@payload);
COMMIT TRANSACTION;
```

Verwerk het bericht aan de ontvangende kant en sluit de conversatie netjes af met `END CONVERSATION`.

```sql admin
DECLARE @handle UNIQUEIDENTIFIER;
DECLARE @msg_type SYSNAME;
DECLARE @msg_body XML;

BEGIN TRANSACTION;
    WAITFOR (
        RECEIVE TOP (1)
            @handle = conversation_handle,
            @msg_type = message_type_name,
            @msg_body = CAST(message_body AS XML)
        FROM dbo.OrderTargetQueue
    ), TIMEOUT 2000;

    IF @handle IS NOT NULL
    BEGIN
        IF @msg_type = N'//App/OrderVerwerkt'
        BEGIN
            -- Hier verwerk je de payload, bijvoorbeeld in een log- of aggregatietabel
            SELECT @msg_body AS OntvangenBericht;
            END CONVERSATION @handle;
        END
        ELSE IF @msg_type = N'http://schemas.microsoft.com/SQL/ServiceBroker/EndDialog'
        BEGIN
            END CONVERSATION @handle;
        END
    END
COMMIT TRANSACTION;
```

## Voorbeeld

De `RECEIVE`-query haalt het bericht exact één keer transactioneel uit `dbo.OrderTargetQueue` en toont de XML-payload.

```text output
OntvangenBericht
---------------------------------------------------------
<Order><OrderId>4821</OrderId><Bedrag>199.95</Bedrag></Order>

(1 rows affected)
```

## Veelvoorkomende fouten

- `END CONVERSATION` alleen aan de target-kant aanroepen en niet reageren op het `EndDialog`-bericht op de initiator-queue: dit veroorzaakt zogeheten "fire-and-forget" lekkage waarbij `sys.conversation_endpoints` volloopt met miljoenen open endpoints en `tempdb` of de gebruikersdatabase groeit.
- Een database restoren op een andere server zonder `NEW_BROKER` of `ENABLE_BROKER`: bij een restore staat Service Broker standaard uit (`is_broker_enabled = 0`).
- Poison messages niet afhandelen: als een activatieprocedure vijf keer achter elkaar een transactie terugdraait bij hetzelfde bericht, schakelt SQL Server de queue automatisch uit (`is_receive_enabled = 0`).
- Geen foutafhandeling (`TRY...CATCH`) opnemen in een geactiveerde stored procedure, waardoor onverwachte fouten stilletjes de queue blokkeren.

## Controle achteraf

Controleer of Service Broker actief is, of queues ingeschakeld zijn en of er geen berichten vastzitten in de transmissiewachtrij.

```sql safe
SELECT name, is_broker_enabled
FROM sys.databases
WHERE name = N'OrderDB';

SELECT name, is_receive_enabled, is_activation_enabled
FROM sys.service_queues
WHERE is_ms_shipped = 0;

SELECT COUNT(*) AS open_endpoints
FROM sys.conversation_endpoints;

SELECT TOP (10) to_service_name, transmission_status
FROM sys.transmission_queue;
```

---
id: appdb-mssql-partitioned-tables-sliding-window
title: SQL Server tabelpartitionering met SWITCH en sliding window
category: applicaties-databases
subcategory: SQL Server
description: Laat zien hoe je grote SQL Server-tabellen horizontaal partitioneert met Partition Function, Partition Scheme en ALTER TABLE SWITCH voor razendsnelle archivering.
kind: procedure
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, Partitioning, T-SQL, Archivering]
tags: [sql-server, partitioning, partition-function, partition-scheme, sliding-window, switch, split, merge, archivering]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-mssql-instant-recovery-adr-accelerated, appdb-mssql-backup-compression-striped-files]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/sql/relational-databases/partitions/partitioned-tables-and-indexes | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het verwijderen van miljoenen oude rijen uit een grote transactie- of logtabel met een reguliere `DELETE` veroorzaakt zware loggroei, lock-escalatie en blokkades. Met tabelpartitionering en het sliding-window-patroon verplaats je een volledige maand- of dagpartitie met een metadata-operatie (`ALTER TABLE ... SWITCH`) in milliseconden naar een archief- of stagingtabel.

## Werking en kernbegrippen

Tabelpartitionering verdeelt een tabel horizontaal op basis van één partitiekolom (meestal een datum). SQL Server gebruikt een `PARTITION FUNCTION` om de grenswaarden te definiëren en een `PARTITION SCHEME` om elke partitie aan een filegroup te koppelen. Voor het periodiek opschuiven van het venster gebruik je `SWITCH`, `MERGE` en `SPLIT`.

| Onderdeel | Functie | Belangrijk aandachtspunt |
| --- | --- | --- |
| `RANGE RIGHT` | Grenswaarde hoort bij de nieuwe (rechter) partitie | Aanbevolen voor datumkolommen, bijv. `2026-11-01` start november |
| `PARTITION SCHEME` | Koppelt partities aan filegroups (`ALL TO ([PRIMARY])` of gespreid) | Gebruik `NEXT USED` vóór een `SPLIT` om de filegroup voor de nieuwe partitie aan te wijzen |
| `ALTER TABLE ... SWITCH` | Verplaatst een volledige partitie puur als metadata-wijziging | Bron- en doeltabel moeten exact dezelfde kolommen, indexen, filegroup en constraints hebben |
| `SPLIT RANGE` | Voegt een nieuwe grenswaarde toe voor toekomstige data | Voer altijd uit op een lege partitie om kostbare dataverplaatsing te voorkomen |
| `MERGE RANGE` | Verwijdert een oude grenswaarde na het legen van een partitie | Voer pas uit nadat de partitie via `SWITCH` of `TRUNCATE` volledig leeg is |

## Configuratie en commando's

Maak een partition function met `RANGE RIGHT`, een partition scheme en een gepartitioneerde tabel plus bijbehorende stagingtabel aan.

```sql admin
CREATE PARTITION FUNCTION pf_LogDatum (DATE)
AS RANGE RIGHT FOR VALUES (
    '2026-10-01',
    '2026-11-01',
    '2026-12-01'
);
GO

CREATE PARTITION SCHEME ps_LogDatum
AS PARTITION pf_LogDatum
ALL TO ([PRIMARY]);
GO

CREATE TABLE dbo.ApplicatieLog (
    LogId BIGINT IDENTITY(1, 1) NOT NULL,
    LogDatum DATE NOT NULL,
    Bericht NVARCHAR(400) NOT NULL,
    CONSTRAINT PK_ApplicatieLog PRIMARY KEY CLUSTERED (LogDatum, LogId)
) ON ps_LogDatum (LogDatum);

CREATE TABLE dbo.ApplicatieLog_Staging (
    LogId BIGINT IDENTITY(1, 1) NOT NULL,
    LogDatum DATE NOT NULL,
    Bericht NVARCHAR(400) NOT NULL,
    CONSTRAINT PK_ApplicatieLog_Staging PRIMARY KEY CLUSTERED (LogDatum, LogId)
) ON [PRIMARY];
```

Voer maandelijks het sliding-window-onderhoud uit: schakel de oudste gevulde partitie (bijv. partitie 2 voor oktober 2026) over naar de stagingtabel, ruim de stagingtabel op, verwijder de oude grens met `MERGE` en bereid de volgende maand voor met `SPLIT`.

```sql admin
ALTER TABLE dbo.ApplicatieLog
SWITCH PARTITION 2 TO dbo.ApplicatieLog_Staging;

TRUNCATE TABLE dbo.ApplicatieLog_Staging;

ALTER PARTITION FUNCTION pf_LogDatum ()
MERGE RANGE ('2026-10-01');

ALTER PARTITION SCHEME ps_LogDatum
NEXT USED [PRIMARY];

ALTER PARTITION FUNCTION pf_LogDatum ()
SPLIT RANGE ('2027-01-01');
```

## Voorbeeld

Controleer na de `SWITCH`, `MERGE` en `SPLIT` de huidige partitieverdeling en rijenaantallen met de catalogusviews.

```sql safe
SELECT
    p.partition_number,
    prv.value AS boundary_value,
    p.rows
FROM sys.partitions AS p
JOIN sys.indexes AS i
    ON p.object_id = i.object_id AND p.index_id = i.index_id
JOIN sys.partition_schemes AS ps
    ON i.data_space_id = ps.data_space_id
JOIN sys.partition_functions AS pf
    ON ps.function_id = pf.function_id
LEFT JOIN sys.partition_range_values AS prv
    ON pf.function_id = prv.function_id
   AND prv.boundary_id = CASE WHEN pf.boundary_value_on_right = 1 THEN p.partition_number - 1 ELSE p.partition_number END
WHERE p.object_id = OBJECT_ID(N'dbo.ApplicatieLog')
  AND i.index_id IN (0, 1)
ORDER BY p.partition_number;
```

```text output
partition_number  boundary_value  rows
----------------- --------------- ----------
1                 NULL            0
2                 2026-11-01      4128900
3                 2026-12-01      1892300
4                 2027-01-01      0
```

## Veelvoorkomende fouten

- `SPLIT RANGE` uitvoeren op een partitie waar al rijen in staan: SQL Server moet dan miljoenen rijen fysiek verplaatsen, wat leidt tot forse loggroei en blokkades. Zorg altijd dat de nieuwste grensruimtes vooraf leeg klaarstaan.
- Een niet-uitgelijnde (non-aligned) index op de gepartitioneerde tabel laten staan: zodra één index niet op het `PARTITION SCHEME` staat, faalt `ALTER TABLE ... SWITCH` direct.
- De partitiekolom vergeten op te nemen in de `PRIMARY KEY` of `UNIQUE` constraint: SQL Server vereist dat de partitiekolom onderdeel is van elke unieke index op een gepartitioneerde tabel.
- Vergeten om `NEXT USED` aan te roepen vóór `SPLIT RANGE`, waardoor SQL Server foutmelding `7707` geeft.

## Controle achteraf

Verifieer dat alle indexen op de tabel uitgelijnd zijn op `ps_LogDatum` en dat de grenswaarden overeenkomen met het bewaarbeleid.

```sql safe
SELECT
    i.name AS index_name,
    ds.name AS data_space_name,
    ds.type_desc
FROM sys.indexes AS i
JOIN sys.data_spaces AS ds
    ON i.data_space_id = ds.data_space_id
WHERE i.object_id = OBJECT_ID(N'dbo.ApplicatieLog');
```

In SQL Server 2016 en nieuwer kun je een afzonderlijke partitie overigens ook direct legen zonder stagingtabel via `TRUNCATE TABLE dbo.ApplicatieLog WITH (PARTITIONS (2));` als archivering niet nodig is.

---
id: appdb-mssql-query-hints-plan-guides
title: SQL Server Query Hints en Plan Guides verantwoord gebruiken
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je met Query Hints en Plan Guides specifieke uitvoeringsplanproblemen in SQL Server oplost zonder de optimizer onnodig vast te zetten.
kind: reference
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, Query Optimizer, Plan Guides, T-SQL]
tags: [sql-server, query-hints, plan-guides, option-recompile, optimize-for, maxdop, parameter-sniffing, performance-tuning]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-mssql-partitioned-tables-sliding-window, sql-server-alter-database-opties]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/sql/relational-databases/performance/plan-guides | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De SQL Server Query Optimizer kiest meestal het beste uitvoeringsplan, maar bij extreme dataverdeling (parameter sniffing) of software van derden waarvan je de SQL-code niet kunt aanpassen, kan een slecht plan ontstaan. Met gerichte Query Hints en Plan Guides stuur je de optimizer tijdelijk of gericht bij zonder de rest van de database te verstoren.

## Werking en kernbegrippen

Query Hints voeg je direct toe aan een query via de `OPTION (...)`-clausule. Wanneer de applicatiecode gesloten is (bijvoorbeeld een pakket van een leverancier), gebruik je een **Plan Guide** (`sp_create_plan_guide`) waarmee SQL Server de hint automatisch injecteert zodra de exacte querytekst of stored procedure wordt gecompileerd.

| Hint of mechanisme | Doel | Risico bij verkeerd gebruik |
| --- | --- | --- |
| `OPTION (RECOMPILE)` | Hercompileert het plan bij elke uitvoering op basis van actuele parameters | Hoge CPU-belasting bij queries die honderden keren per seconde draaien |
| `OPTION (OPTIMIZE FOR UNKNOWN)` | Gebruikt gemiddelde dichtheid in plaats van de eerste parameterwaarde | Kan suboptimaal zijn bij extreem scheve verdelingen |
| `OPTION (MAXDOP 4)` | Beperkt parallellisme voor één specifieke query | Onderdrukt schaalbaarheid wanneer later meer CPU-cores beschikbaar zijn |
| `FORCESEEK` / `INDEX(...)` | Dwingt indexgebruik af | Kan leiden tot foutmelding `8622` of trage plannen na schema- of datawijzigingen |
| Plan Guide (`OBJECT` / `SQL`) | Past hints toe zonder broncodewijziging | Breekt bij de kleinste tekstopmaakwijziging in `SQL`-type plan guides |

Overweeg op SQL Server 2016 en nieuwer altijd eerst **Query Store** (plan forcing) voordat je een Plan Guide aanmaakt, omdat Query Store veel beter inzicht geeft in planregressies en minder gevoelig is voor opmaakverschillen.

## Configuratie en commando's

Gebruik een gerichte query hint in eigen SQL-code bij een rapportagequery die last heeft van parameter sniffing.

```sql safe
DECLARE @KlantType NVARCHAR(20) = N'Zakelijk';

SELECT o.OrderId, o.OrderDatum, o.TotaalBedrag
FROM dbo.Orders AS o
WHERE o.KlantType = @KlantType
  AND o.OrderDatum >= '2026-01-01'
OPTION (RECOMPILE);
```

Wanneer je een stored procedure van een derde partij niet mag wijzigen, maak je een `OBJECT` Plan Guide aan om bijvoorbeeld `OPTIMIZE FOR UNKNOWN` en `MAXDOP 2` af te dwingen.

```sql admin
EXEC sys.sp_create_plan_guide
    @name = N'PG_GetOrdersByCustomer_NoSniff',
    @stmt = N'SELECT o.OrderId, o.OrderDatum, o.TotaalBedrag FROM dbo.Orders AS o WHERE o.KlantId = @KlantId;',
    @type = N'OBJECT',
    @module_or_batch = N'dbo.usp_GetOrdersByCustomer',
    @params = NULL,
    @hints = N'OPTION (OPTIMIZE FOR UNKNOWN, MAXDOP 2)';
```

Valideer de Plan Guide altijd direct met `sys.fn_validate_plan_guide` om te controleren of de syntax en statement-match geldig zijn.

```sql safe
SELECT
    pg.plan_guide_id,
    pg.name,
    pg.is_disabled,
    v.msgnum,
    v.severity,
    v.message
FROM sys.plan_guides AS pg
OUTER APPLY sys.fn_validate_plan_guide(pg.plan_guide_id) AS v;
```

## Voorbeeld

Wanneer `fn_validate_plan_guide` geen foutmelding (`NULL`) teruggeeft, is de Plan Guide syntactisch geldig en actief.

```text output
plan_guide_id  name                            is_disabled  msgnum  severity  message
-------------- ------------------------------- ------------ ------- --------- -------
65536          PG_GetOrdersByCustomer_NoSniff  0            NULL    NULL      NULL
```

## Veelvoorkomende fouten

- `WITH (NOLOCK)` als standaard performance-hint toevoegen: dit is geen onschuldige snelheidsoptie maar een isolatieniveau (`READ UNCOMMITTED`) dat dirty reads, dubbele rijen en gemiste rijen veroorzaakt.
- Plan Guides aanmaken en daarna vergeten na een applicatie-update of SQL Server-upgrade: oude hints kunnen betere optimalisaties van nieuwere versies blokkeren.
- Spaties, hoofdletters of regeleinden niet exact laten overeenkomen bij een `SQL`-type Plan Guide, waardoor SQL Server de guide nooit toepast.
- Hardcoded indexnamen gebruiken in `WITH (INDEX(...))` hints: zodra een DBA die index hernoemt of vervangt, crasht de applicatiequery direct.

## Controle achteraf

Controleer in het XML-uitvoeringsplan (`PlanGuideName`-attribuut in de `StmtSimple`-node) of de Plan Guide daadwerkelijk is toegepast, en verwijder overbodige guides zodra de onderliggende oorzaak (zoals verouderde statistieken of een ontbrekende index) is opgelost.

```sql admin
-- Voorbeeld om een niet langer benodigde Plan Guide netjes op te ruimen
EXEC sys.sp_control_plan_guide
    @operation = N'DROP',
    @name = N'PG_GetOrdersByCustomer_NoSniff';
```

---
id: appdb-mssql-linux-sql-server-mssql-conf
title: SQL Server op Linux installeren en configureren met mssql-conf
category: applicaties-databases
subcategory: SQL Server
description: Laat zien hoe je SQL Server op Ubuntu of RHEL installeert, configureert met mssql-conf en essentiële instellingen zoals geheugenlimiet, poort en paden beheert.
kind: procedure
platform: Linux / SQL Server
difficulty: gemiddeld
tech: [SQL Server, Linux, mssql-conf, systemd]
tags: [sql-server, linux, ubuntu, rhel, mssql-conf, mssql-server, systemd, sqlcmd, installatie, configuratie]
wp: [P2-K1-W1, P2-K1-W3]
related: [appdb-mssql-backup-compression-striped-files, appdb-mssql-instant-recovery-adr-accelerated]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/sql/linux/sql-server-linux-configure-mssql-conf | unverified | niet live gecontroleerd (2026-12)
---

## Doel

SQL Server draait volledig ondersteund op Linux (onder andere Ubuntu en RHEL), waarbij je profiteert van lagere licentie- en OS-overhead en integratie met `systemd`. Met het hulpprogramma `mssql-conf` beheer je instellingen zoals editie, geheugenlimiet, standaard datapaden, TCP-poort en SQL Server Agent gestructureerd vanuit `/var/opt/mssql/mssql.conf`.

## Werking en kernbegrippen

Op Linux draait SQL Server als de `systemd`-service `mssql-server` onder het systeemaccount `mssql`. In plaats van SQL Server Configuration Manager op Windows gebruik je op Linux `mssql-conf`, dat wijzigingen wegschrijft naar `/var/opt/mssql/mssql.conf`. Vrijwel alle wijzigingen via `mssql-conf` vereisen een herstart van `mssql-server`.

| `mssql-conf`-instelling | Voorbeeldwaarde | Functie |
| --- | --- | --- |
| `memory.memorylimitmb` | `8192` | Stelt het maximale fysieke geheugen in dat het SQL Server-proces op Linux mag gebruiken (standaard 80 procent) |
| `network.tcpport` | `1433` | Wijzigt de luisterpoort van de database-engine |
| `filelocation.defaultdatadir` | `/mnt/sqldata/data` | Standaardlocatie voor nieuwe `.mdf`- en `.ndf`-bestanden |
| `filelocation.defaultlogdir` | `/mnt/sqllog/log` | Standaardlocatie voor nieuwe `.ldf`-bestanden |
| `sqlagent.enabled` | `true` | Schakelt SQL Server Agent in voor geplande taken |
| `telemetry.customerfeedback` | `false` | Schakelt optionele telemetrie uit |

## Configuratie en commando's

Installeer op Ubuntu 22.04 het Microsoft-pakket voor SQL Server 2022 en doorloop de initiële setup.

```bash change
curl -fsSL https://packages.microsoft.com/keys/microsoft.asc | sudo gpg --dearmor -o /usr/share/keyrings/microsoft-prod.gpg
curl -fsSL https://packages.microsoft.com/config/ubuntu/22.04/mssql-server-2022.list | sudo tee /etc/apt/sources.list.d/mssql-server-2022.list

sudo apt-get update
sudo apt-get install -y mssql-server

sudo /opt/mssql/bin/mssql-conf setup
```

Bereid aparte mappen voor met de juiste eigendomsrechten voor gebruiker `mssql` en pas vervolgens de kerninstellingen aan via `mssql-conf`.

```bash change
sudo mkdir -p /mnt/sqldata/data /mnt/sqllog/log /mnt/sqlbackup
sudo chown -R mssql:mssql /mnt/sqldata /mnt/sqllog /mnt/sqlbackup
sudo chmod 750 /mnt/sqldata/data /mnt/sqllog/log /mnt/sqlbackup

sudo /opt/mssql/bin/mssql-conf set memory.memorylimitmb 8192
sudo /opt/mssql/bin/mssql-conf set filelocation.defaultdatadir /mnt/sqldata/data
sudo /opt/mssql/bin/mssql-conf set filelocation.defaultlogdir /mnt/sqllog/log
sudo /opt/mssql/bin/mssql-conf set filelocation.defaultbackupdir /mnt/sqlbackup
sudo /opt/mssql/bin/mssql-conf set sqlagent.enabled true

sudo systemctl restart mssql-server
```

Bekijk het resulterende configuratiebestand om alle actieve overrides te controleren.

```bash safe
sudo cat /var/opt/mssql/mssql.conf
```

## Voorbeeld

Na het toepassen van de instellingen en herstarten van de service toont `mssql.conf` de gegroepeerde secties en bevestigt `systemctl` een gezonde status.

```text output
[EULA]
accepteula = Y

[memory]
memorylimitmb = 8192

[filelocation]
defaultdatadir = /mnt/sqldata/data
defaultlogdir = /mnt/sqllog/log
defaultbackupdir = /mnt/sqlbackup

[sqlagent]
enabled = true
```

## Veelvoorkomende fouten

- Nieuwe datamappen aanmaken onder `root:root` zonder `chown -R mssql:mssql`: SQL Server kan dan geen nieuwe databases of back-ups aanmaken en geeft `Operating system error 5 (Access is denied)`.
- Vergeten om `sudo systemctl restart mssql-server` uit te voeren na `mssql-conf set`, waardoor nieuwe instellingen pas bij een latere reboot actief worden.
- De Linux-firewall (`ufw` of `firewalld`) vergeten open te zetten voor TCP-poort `1433`, waardoor verbindingen vanaf andere servers time-outen.
- `memory.memorylimitmb` verwarren met de T-SQL-optie `max server memory`: `memory.memorylimitmb` begrenst het totale Linux-proces, terwijl `max server memory` daarbinnen de buffer pool en geheugenbeheerder van SQL Server stuurt.

## Controle achteraf

Controleer de servicestatus, de luisterpoort en maak lokaal verbinding met `sqlcmd` om de versie en geconfigureerde paden te verifiëren.

```bash safe
sudo systemctl status mssql-server --no-pager
sudo ss -tlnp | grep 1433
/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P '<wachtwoord>' -C -Q "SELECT @@VERSION AS SqlVersion, SERVERPROPERTY('InstanceDefaultDataPath') AS DataPath, SERVERPROPERTY('InstanceDefaultLogPath') AS LogPath;"
```

---
id: appdb-mssql-ssrs-power-bi-report-server
title: SQL Server Reporting Services (SSRS) beheren en beveiligen
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je SQL Server Reporting Services en Power BI Report Server beheert door de encryptiesleutel veilig te back-uppen, abonnementen te controleren en servicelogs te analyseren.
kind: procedure
platform: Windows / SQL Server
difficulty: gemiddeld
tech: [SQL Server, SSRS, Power BI Report Server, PowerShell]
tags: [sql-server, ssrs, reporting-services, power-bi-report-server, rskeymgmt, encryptiesleutel, subscriptions, reportserver, logs]
wp: [B1-K3-W1, B1-K3-W2]
related: [sql-server-backup-encryptie-certificaatbeheer, sql-server-recovery-models-backupstrategie, appdb-mssql-always-on-read-only-routing]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/sql/reporting-services/install-windows/ssrs-encryption-keys-back-up-and-restore-encryption-keys | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een goed draaiende SQL Server Reporting Services (SSRS) of Power BI Report Server-omgeving valt of staat met drie beheertaken: het tijdig veiligstellen van de symmetrische encryptiesleutel, het bewaken van geplande rapportabonnementen (subscriptions) en het snel kunnen lokaliseren van fouten in de servicelogs. Zonder back-up van de encryptiesleutel zijn opgeslagen gegevensbron-wachtwoorden na een servercrash of migratie onbruikbaar.

## Werking en kernbegrippen

SSRS slaat rapportdefinities, machtigingen, schema's en versleutelde verbindingsgegevens op in de database `ReportServer` (en tijdelijke sessiedata in `ReportServerTempDB`). De opgeslagen credentials worden versleuteld met een symmetrische sleutel die op zijn beurt beveiligd is met het serviceaccount van SSRS.

| Beheeronderdeel | Locatie of tool | Waarom kritisch |
| --- | --- | --- |
| Encryptiesleutel (`.snk`) | `rskeymgmt.exe` of Report Server Configuration Manager | Noodzakelijk om opgeslagen datasource-credentials en subscriptions na restore of migratie te herstellen |
| Catalogusdatabases | `ReportServer` en `ReportServerTempDB` | Bevatten alle rapporten, folders, rechten en uitvoeringshistorie (`ExecutionLog3`) |
| Abonnementen (Subscriptions) | `dbo.Subscriptions` + SQL Server Agent-jobs | Verzenden periodieke rapporten per e-mail of bestandsshare; falende jobs blijven anders onopgemerkt |
| Servicelogs | `...\Reporting Services\LogFiles\ReportServerService_*.log` | Bevat exacte foutcodes bij authenticatie-, rendering- of SMTP-problemen |

## Configuratie en commando's

Maak een met wachtwoord beveiligde back-up van de SSRS-encryptiesleutel met `rskeymgmt.exe` (voor SSRS 2017+ en Power BI Report Server).

```powershell admin
& "C:\Program Files\Microsoft SQL Server Reporting Services\SSRS\Management\rskeymgmt.exe" -e -f "D:\Backups\SSRS\SSRS_EncryptionKey.snk" -p "<sterk_wachtwoord>"
```

Herstel de encryptiesleutel op een vervangende server nadat je de `ReportServer`-database hebt teruggezet en gekoppeld.

```powershell admin
& "C:\Program Files\Microsoft SQL Server Reporting Services\SSRS\Management\rskeymgmt.exe" -a -f "D:\Backups\SSRS\SSRS_EncryptionKey.snk" -p "<sterk_wachtwoord>"
```

Controleer in de `ReportServer`-database welke abonnementen recent zijn mislukt en welke rapporten traag renderen.

```sql safe
USE [ReportServer];

SELECT
    c.Path AS ReportPath,
    s.Description,
    s.LastRunTime,
    s.LastStatus
FROM dbo.Subscriptions AS s
JOIN dbo.Catalog AS c
    ON s.Report_OID = c.ItemID
WHERE s.LastStatus LIKE N'%Failure%'
   OR s.LastStatus LIKE N'%Error%'
ORDER BY s.LastRunTime DESC;

SELECT TOP (10)
    ItemPath,
    UserName,
    TimeStart,
    TimeDataRetrieval,
    TimeProcessing,
    TimeRendering,
    Status
FROM dbo.ExecutionLog3
ORDER BY TimeStart DESC;
```

Doorzoek de meest recente SSRS-servicelog op foutmeldingen met PowerShell.

```powershell safe
$logDir = "C:\Program Files\Microsoft SQL Server Reporting Services\SSRS\LogFiles"
$latestLog = Get-ChildItem -Path $logDir -Filter "ReportServerService_*.log" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1

Select-String -Path $latestLog.FullName -Pattern "ERROR|Exception" | Select-Object -Last 15
```

## Voorbeeld

Een succesvolle sleutelexport via `rskeymgmt.exe` en een controle van mislukte subscriptions leveren direct bruikbare diagnose-informatie op.

```text output
The command completed successfully

ReportPath                   Description              LastRunTime              LastStatus
---------------------------- ------------------------ ------------------------ -------------------------------------------------
/Financien/Maandoverzicht    Maandrapport directie    2026-12-09 07:00:14.220  Failure sending mail: Mailbox unavailable (550)
```

## Veelvoorkomende fouten

- Alleen de `ReportServer`-database back-uppen en de `.snk`-encryptiesleutel vergeten: na herstel op een nieuwe server starten rapporten met opgeslagen wachtwoorden niet meer tot je de sleutel wist (`rskeymgmt -d`) en alle credentials handmatig opnieuw invoert.
- Het SSRS-serviceaccount wijzigen via Windows Services (`services.msc`) in plaats van via Report Server Configuration Manager: hierdoor wordt de encryptiesleutel niet opnieuw beveiligd voor het nieuwe account en crasht SSRS bij het opstarten.
- SQL Server Agent stoppen of vergeten te monitoren: SSRS-abonnementen worden getriggerd door SQL Server Agent-jobs met een GUID als naam; als Agent stilstaat, wordt geen enkel abonnement verstuurd.
- `ExecutionLog3` niet controleren bij klachten over trage rapporten: hierin zie je direct of de vertraging in de databasequery (`TimeDataRetrieval`), de verwerking (`TimeProcessing`) of de opmaak (`TimeRendering`) zit.

## Controle achteraf

Verifieer dat de back-up van de `.snk`-sleutel samen met het wachtwoord veilig in een wachtwoordkluis is opgeslagen, controleer of de SSRS-service actief is en test een rapport via het webportaal.

```powershell safe
Get-Service -Name "SQLServerReportingServices" | Select-Object Name, Status, StartType
```

Controleer na herstel of configuratiewijzigingen ook of de nieuwste vermeldingen in `dbo.ExecutionLog3` de status `rsSuccess` hebben.
