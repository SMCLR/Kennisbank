---
id: appdb-mssql-parameter-sniffing-oplossen
title: Parameter Sniffing in SQL Server herkennen en oplossen
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe SQL Server uitvoeringsplannen compileert op basis van initiële parameterwaarden en hoe je slechte plannen door parameter sniffing oplost.
kind: troubleshooting
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, T-SQL, Query Optimizer, Query Store]
tags: [sql-server, parameter-sniffing, option-recompile, optimize-for, query-store, execution-plan, performance, troubleshooting]
wp: [B1-K3-W2, P2-K1-W3]
related: [sql-server-query-store-regressieonderzoek, sql-server-set-statistics-uitvoeringsplan, appdb-mssql-sp-whoisactive-live-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server Documentation | https://learn.microsoft.com/en-us/sql/relational-databases/performance/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een stored procedure of geparametriseerde query de ene keer in milliseconden draait en een uur later minutenlang duurt zonder dat de code is gewijzigd, is parameter sniffing vaak de oorzaak. Met de juiste diagnose en gerichte query-opties voorkom je onvoorspelbare prestatiedips.

## Werking en kernbegrippen

Bij de eerste uitvoering van een stored procedure bekijkt de Query Optimizer de meegegeven parameterwaarden ("sniffen") om het optimale uitvoeringsplan te berekenen. Dat plan wordt in de plan cache opgeslagen en hergebruikt bij volgende aanroepen.

Bij een scheve dataverdeling (data skew) gaat dit mis: als de eerste aanroep een klant met 5 orders opvraagt, kiest SQL Server een Index Seek met Key Lookup. Wanneer de volgende aanroep een grote klant met 500.000 orders opvraagt met hetzelfde gecachte plan, veroorzaken de honderdduizenden Key Lookups extreme CPU- en I/O-belasting.

| Oplossing | Werking | Wanneer inzetten |
| --- | --- | --- |
| `OPTION (RECOMPILE)` | Compileert bij elke uitvoering een vers plan voor de exacte parameters | Lage aanroepfrequentie, zware rapportages of sterk wisselende filters |
| `OPTION (OPTIMIZE FOR UNKNOWN)` | Gebruikt gemiddelde dichtheid uit statistieken in plaats van de eerste waarde | Gelijkmatige belasting waarbij één extreem plan moet worden vermeden |
| `OPTION (OPTIMIZE FOR (@p = waarde))` | Forceert compilatie alsof altijd een representatieve waarde is meegegeven | Wanneer één dominante parameterwaarde voor 95% van de gevallen geldt |
| Query Store plan forcing | Legt handmatig het stabiele plan vast via `sp_query_store_force_plan` | Snelle mitigatie in productie zonder applicatiecode aan te passen |
| Parameter Sensitive Plan (PSP) | Bewaart meerdere plannen per query (SQL Server 2022+, compat level 160) | Automatische bescherming tegen scheve verdelingen op moderne versies |

## Configuratie en commando's

Spoor eerst queries op met grote verschillen tussen minimale en maximale CPU-tijd of logische leesbewerkingen in de plan cache.

```sql safe
SELECT TOP (10)
    qs.execution_count,
    qs.min_logical_reads,
    qs.max_logical_reads,
    qs.min_worker_time / 1000 AS min_cpu_ms,
    qs.max_worker_time / 1000 AS max_cpu_ms,
    SUBSTRING(st.text, (qs.statement_start_offset / 2) + 1,
        ((CASE qs.statement_end_offset
            WHEN -1 THEN DATALENGTH(st.text)
            ELSE qs.statement_end_offset END - qs.statement_start_offset) / 2) + 1) AS query_text,
    qp.query_plan
FROM sys.dm_exec_query_stats AS qs
CROSS APPLY sys.dm_exec_sql_text(qs.sql_handle) AS st
CROSS APPLY sys.dm_exec_query_plan(qs.plan_handle) AS qp
WHERE qs.max_logical_reads > qs.min_logical_reads * 20
ORDER BY qs.max_logical_reads DESC;
```

Pas bij een bewezen probleem gericht een query hint toe in de stored procedure of forceer tijdelijk een goed plan via Query Store.

```sql admin
-- Optie 1: Hercompilatie per aanroep bij sterk variërende parameters
CREATE OR ALTER PROCEDURE dbo.usp_GetOrdersByCustomer
    @CustomerId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT OrderId, OrderDate, TotalAmount
    FROM dbo.Orders
    WHERE CustomerId = @CustomerId
    OPTION (RECOMPILE);
END;
GO

-- Optie 2: Gemiddelde statistieken gebruiken zonder hercompilatie-overhead
SELECT OrderId, OrderDate, TotalAmount
FROM dbo.Orders
WHERE CustomerId = @CustomerId
OPTION (OPTIMIZE FOR UNKNOWN);

-- Optie 3: Stabiel plan vastzetten in Query Store (query_id en plan_id uit Query Store)
EXEC sys.sp_query_store_force_plan @query_id = 412, @plan_id = 89;
```

## Voorbeeld

In de uitvoer van de DMV-analyse valt direct een groot verschil op tussen de goedkoopste en duurste uitvoering van dezelfde query. In de XML van het uitvoeringsplan kun je vervolgens `ParameterCompiledValue` en `ParameterRuntimeValue` vergelijken.

```text output
execution_count  min_logical_reads  max_logical_reads  min_cpu_ms  max_cpu_ms  query_text
---------------  -----------------  -----------------  ----------  ----------  -------------------------------------------
1842             18                 942110             1           4820        SELECT OrderId, OrderDate, TotalAmount ...
```

Bij inspectie van het actuele uitvoeringsplan blijkt `@CustomerId` gecompileerd voor waarde `1042` (5 rijen), terwijl de trage uitvoering draaide voor waarde `7` (420.000 rijen).

## Veelvoorkomende fouten

- `DBCC FREEPROCCACHE` draaien als structurele oplossing; dit leegt de volledige plan cache van de hele instance en veroorzaakt een compilatiepiek.
- `OPTION (RECOMPILE)` toevoegen aan een query die 2.000 keer per seconde wordt uitgevoerd, wat leidt tot hoge CPU-belasting door voortdurende hercompilatie.
- Parameters kopiëren naar lokale variabelen (`DECLARE @LocalId INT = @CustomerId`) als truc zonder te beseffen dat dit hetzelfde doet als `OPTIMIZE FOR UNKNOWN` en daardoor juist suboptimale plannen kan veroorzaken.
- Verouderde statistieken over het hoofd zien; soms is geen parameter sniffing maar een achterhaald histogram de werkelijke oorzaak.

## Controle achteraf

- Controleer met `SET STATISTICS IO, TIME ON` dat zowel kleine als grote parameterwaarden consistente responstijden en acceptabele `logical reads` opleveren.
- Verifieer in Query Store (`sys.query_store_runtime_stats`) dat de spreiding in duur en CPU-tijd is verdwenen.
- Controleer op SQL Server 2022 of `PARAMETER_SENSITIVE_PLAN_OPTIMIZATION` actief staat via `SELECT name, value FROM sys.database_scoped_configurations WHERE name = 'PARAMETER_SENSITIVE_PLAN_OPTIMIZATION';`.

---
id: appdb-mssql-sp-whoisactive-live-diagnose
title: Live blokkades, CPU-vreters en tempdb-gebruik in SQL Server onderzoeken met sp_WhoIsActive
category: applicaties-databases
subcategory: SQL Server
description: Laat zien hoe je met de opgeslagen procedure sp_WhoIsActive direct inzicht krijgt in actieve blokkades, zware queries en tempdb-verbruik in SQL Server.
kind: troubleshooting
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, sp_WhoIsActive, T-SQL, DMV]
tags: [sql-server, sp-whoisactive, blocking, cpu, tempdb, troubleshooting, live-diagnose, monitoring]
wp: [B1-K3-W1, B1-K3-W2]
related: [sql-server-errorlog-dmv-basis, sql-server-deadlock-graph-analyseren, appdb-mssql-parameter-sniffing-oplossen]
status: practice
errorcodes: []
source: Who is Active Documentation | https://whoisactive.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een productie-incident heb je binnen enkele seconden antwoord nodig op drie vragen: welke sessie blokkeert de rest, welke query verbruikt de meeste CPU en wie vult `tempdb`? De community-procedure `sp_WhoIsActive` bundelt tientallen SQL Server DMV's in één leesbaar overzicht.

## Werking en kernbegrippen

Standaard `sp_who2` toont te weinig detail voor moderne performance-analyse. `sp_WhoIsActive` (ontwikkeld door Adam Machanic) combineert realtime gegevens uit onder andere `sys.dm_exec_requests`, `sys.dm_os_waiting_tasks` en `sys.dm_db_task_space_usage`. De procedure wordt doorgaans geïnstalleerd in de `master`- of een eigen `DBA`-database en veroorzaakt nauwelijks belasting op de server.

| Parameter | Waarde | Effect |
| --- | --- | --- |
| `@find_block_leaders` | `1` | Berekent per sessie hoeveel andere sessies direct of indirect worden geblokkeerd |
| `@get_plans` | `1` | Voegt het klikbare XML-uitvoeringsplan van de huidige statement toe |
| `@get_locks` | `1` | Toont gedetailleerde XML met actieve locks van elke sessie |
| `@get_additional_info` | `1` | Toont isolatieniveau, transactieduur en instellingen zoals `ANSI_NULLS` |
| `@delta_interval` | `5` (seconden) | Meet twee keer met 5 seconden ertussen om actuele CPU- en I/O-toename te tonen |
| `@sort_order` | `'[blocked_session_count] DESC'` | Sorteert het resultaat op blokkades, CPU, reads of `tempdb`-allocaties |

## Configuratie en commando's

Gebruik onderstaande aanroepen tijdens een incident om gericht de hoofdoorzaak te vinden zonder onnodige ruis.

```sql safe
-- 1. Blokkadeketens opsporen en de hoofdblokkeerder bovenaan zetten
EXEC master.dbo.sp_WhoIsActive
    @find_block_leaders = 1,
    @sort_order = '[blocked_session_count] DESC',
    @get_plans = 1;

-- 2. Actuele CPU-vreters meten over een venster van 5 seconden
EXEC master.dbo.sp_WhoIsActive
    @delta_interval = 5,
    @sort_order = '[CPU_delta] DESC',
    @get_additional_info = 1;

-- 3. Grootverbruikers van tempdb opsporen
EXEC master.dbo.sp_WhoIsActive
    @sort_order = '[tempdb_current] DESC',
    @get_plans = 1;
```

Voor periodieke vastlegging via een SQL Server Agent-job kun je de uitvoer automatisch wegschrijven naar een tabel in je beheerdatabase.

```sql admin
-- Doeltabel eenmalig genereren op basis van het schema van sp_WhoIsActive
DECLARE @schema NVARCHAR(MAX);
EXEC master.dbo.sp_WhoIsActive
    @get_plans = 1,
    @find_block_leaders = 1,
    @return_schema = 1,
    @schema = @schema OUTPUT;

SET @schema = REPLACE(@schema, '<table_name>', 'DBA.dbo.WhoIsActiveLog');
EXEC (@schema);

-- Snapshot wegschrijven naar de logtabel
EXEC master.dbo.sp_WhoIsActive
    @get_plans = 1,
    @find_block_leaders = 1,
    @destination_table = 'DBA.dbo.WhoIsActiveLog';
```

## Voorbeeld

Bij een blokkade-incident toont `@find_block_leaders = 1` direct dat sessie `64` een open transactie vasthoudt en 14 andere sessies laat wachten op een `LCK_M_S`-lock.

```text output
dd hh:mm:ss.mss  session_id  blocking_session_id  blocked_session_count  wait_info             CPU      tempdb_current  database_name  sql_text
---------------  ----------  -------------------  ---------------------  --------------------  -------  --------------  -------------  ----------------------------------
00 00:04:12.310  64          NULL                 14                     NULL                  1420     0               OrdersDB       UPDATE dbo.Invoices SET Status = 2
00 00:03:58.105  81          64                   0                      (238105ms)LCK_M_S     12       0               OrdersDB       SELECT TOP 50 * FROM dbo.Invoices
00 00:03:41.890  97          64                   0                      (221890ms)LCK_M_S     8        0               OrdersDB       SELECT COUNT(*) FROM dbo.Invoices
```

Sessie `64` heeft `blocking_session_id = NULL` en `blocked_session_count = 14`; dit is de head blocker die je moet onderzoeken.

## Veelvoorkomende fouten

- `@get_locks = 1` standaard altijd aanzetten op een drukke server; het verzamelen van alle lock-XML kan bij duizenden locks merkbare vertraging geven.
- De verkeerde sessie afbreken: een geblokkeerde sessie (`session_id = 81`) killen lost niets op zolang de head blocker (`session_id = 64`) actief blijft.
- De logtabel `DBA.dbo.WhoIsActiveLog` laten vollopen zonder opschoonjob, waardoor de beheerdatabase ongecontroleerd groeit.
- Vergeten dat slaap-sessies met een open transactie (`sleeping` met open `BEGIN TRAN`) pas zichtbaar zijn als ze blokkeren of wanneer `@show_sleeping_spids = 2` wordt meegegeven.

## Controle achteraf

- Controleer met `EXEC master.dbo.sp_WhoIsActive @help = 1;` welke versie en parameters op jouw server beschikbaar zijn.
- Verifieer na het oplossen van een blokkade dat `blocked_session_count` weer op `0` staat en `wait_info` geen oplopende `LCK_M_*`-wachttijden meer toont.
- Controleer bij periodieke logging dat de SQL Agent-job elke minuut foutloos draait en een retentiebeleid (bijvoorbeeld 7 dagen) verwijdert.

---
id: appdb-mssql-dbatools-powershell-beheer
title: SQL Server-beheer, back-ups en migraties automatiseren met dbatools
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je met de PowerShell-module dbatools terugkerende SQL Server-taken zoals back-ups, hersteltests, configuratiecontroles en migraties automatiseert.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, PowerShell, dbatools, Automatisering]
tags: [sql-server, dbatools, powershell, backup, restore, migratie, automatisering, dba]
wp: [P2-K1-W3, P2-K1-W1]
related: [sql-server-backup-verifyonly-checksum-controle, sqlcmd-sql-server-beheer, appdb-mssql-memory-max-server-memory]
status: practice
errorcodes: []
source: dbatools Documentation | https://docs.dbatools.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig klikken in SQL Server Management Studio (SSMS) is foutgevoelig wanneer je meerdere instances beheert. Met de open-source PowerShell-module `dbatools` automatiseer je back-ups, geautomatiseerde restore-tests, configuratie-audits en complete servermigraties op een reproduceerbare manier.

## Werking en kernbegrippen

`dbatools` bevat honderden cmdlets die onder de motorkap gebruikmaken van SQL Server Management Objects (SMO) en de moderne `Microsoft.Data.SqlClient`-driver. Sinds versie 2.x zijn versleutelde verbindingen standaard ingeschakeld; op servers met zelfondertekende certificaten moet je daarom het certificaat vertrouwen of geldige TLS-certificaten inrichten.

| Cmdlet | Functie | Praktijktoepassing |
| --- | --- | --- |
| `Backup-DbaDatabase` | Maakt FULL, DIFF of LOG back-ups met compressie en checksum | Ad-hoc of gescripte back-ups vóór een wijziging |
| `Test-DbaLastBackup` | Herstelt de nieuwste back-up op een testserver en draait `DBCC CHECKDB` | Automatisch bewijzen dat back-ups echt herstelbaar zijn |
| `Copy-DbaLogin` | Kopieert logins inclusief SID's en wachtwoordhashes tussen servers | Voorkomt orphaned users tijdens een migratie |
| `Copy-DbaDatabase` | Migreert databases via backup/restore of detach/attach | Gestandaardiseerde verhuizing naar nieuwe SQL-versie |
| `Test-DbaMaxMemory` | Controleert of `max server memory` voldoet aan best practices | Audit over tientallen SQL-servers tegelijk |
| `Get-DbaDbBackupHistory` | Leest de back-uphistorie uit `msdb` | Snelle controle op RPO-naleving |

## Configuratie en commando's

Installeer `dbatools` vanaf de PowerShell Gallery en stel indien nodig het standaard certificaatgedrag voor je beheerwerkstation in.

```powershell change
# Module installeren voor de huidige gebruiker
Install-Module -Name dbatools -Scope CurrentUser -Force

# Alleen gebruiken in interne omgevingen met zelfondertekende SQL-certificaten
Set-DbatoolsConfig -FullName sql.connection.trustcert -Value $true -Register
```

Voer vervolgens een gecomprimeerde back-up met checksum uit, test direct het herstel op een aparte testinstance en controleer de geheugeninstelling van meerdere servers.

```powershell change
# 1. Back-up maken met compressie en checksum
Backup-DbaDatabase -SqlInstance "SQLPROD01" `
    -Database "OrdersDB" `
    -Path "\\filesrv01\sqlbackups\OrdersDB" `
    -Type Full `
    -CompressBackup `
    -Checksum

# 2. Laatste back-up automatisch testen op een aparte testserver (inclusief CHECKDB en opruimen)
Test-DbaLastBackup -SqlInstance "SQLPROD01" `
    -Destination "SQLTEST01" `
    -Database "OrdersDB"
```

```powershell safe
# 3. Geheugenconfiguratie en back-upstatus controleren over meerdere instances
$servers = @("SQLPROD01", "SQLPROD02")
Test-DbaMaxMemory -SqlInstance $servers | Format-Table SqlInstance, Total, MaxValue, RecommendedValue -AutoSize
Get-DbaLastBackup -SqlInstance $servers | Format-Table SqlInstance, Database, LastFullBackup, LastLogBackup -AutoSize
```

## Voorbeeld

`Test-DbaLastBackup` rapporteert overzichtelijk of zowel de restore als `DBCC CHECKDB` geslaagd zijn en hoe lang elke stap duurde.

```text output
SourceServer TestServer Database FileExists SizeMB RestoreResult DbccResult RestoreStart        RestoreEnd
------------ ---------- -------- ---------- ------ ------------- ---------- ------------------- -------------------
SQLPROD01    SQLTEST01  OrdersDB True       4820.5 Success       Success    2026-12-09 02:15:01 2026-12-09 02:16:18
```

Zowel `RestoreResult` als `DbccResult` staan op `Success`, waarmee aantoonbaar is vastgesteld dat de back-up bruikbaar is.

## Veelvoorkomende fouten

- Na een upgrade naar `dbatools` 2.x de foutmelding `The certificate chain was issued by an authority that is not trusted` krijgen; los dit op met een vertrouwd CA-certificaat op SQL Server of `Set-DbatoolsConfig -FullName sql.connection.trustcert -Value $true`.
- `Backup-DbaDatabase` naar een netwerkshare draaien zonder dat het SQL Server-serviceaccount schrijfrechten heeft op die UNC-share.
- `Copy-DbaDatabase` starten zonder eerst `Copy-DbaLogin` uit te voeren, waardoor applicatiegebruikers niet direct kunnen inloggen op de doelserver.
- `Test-DbaLastBackup` per ongeluk tegen de productieserver zelf laten draaien zonder `-Destination` en zonder voldoende schijfruimte.

## Controle achteraf

- Controleer met `Get-Module -ListAvailable dbatools` dat de verwachte versie is geïnstalleerd.
- Verifieer met `Get-DbaDbBackupHistory -SqlInstance "SQLPROD01" -Database "OrdersDB" -Last` dat de gemaakte back-up geregistreerd is in `msdb`.
- Controleer op de testserver dat de tijdelijke hersteldatabase na `Test-DbaLastBackup` automatisch is opgeruimd.

---
id: appdb-mssql-instant-file-initialization
title: Instant File Initialization controleren en inschakelen voor SQL Server
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe Instant File Initialization (Perform Volume Maintenance Tasks) het aanmaken, uitbreiden en herstellen van SQL Server-databestanden versnelt.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, Windows Server, NTFS, Opslag]
tags: [sql-server, instant-file-initialization, se-manage-volume-name, autogrowth, restore, tempdb, performance, windows]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-server-errorlog-dmv-basis, appdb-mssql-memory-max-server-memory, appdb-mssql-dbatools-powershell-beheer]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server Documentation | https://learn.microsoft.com/en-us/sql/relational-databases/databases/database-instant-file-initialization | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder Instant File Initialization (IFI) overschrijft Windows nieuw gealloceerde ruimte voor SQL Server-databestanden eerst volledig met nullen. Bij een grote restore of een autogrowth-event op een druk systeem kan dat minutenlange blokkades veroorzaken. Door IFI in te schakelen sla je dit nul-schrijven voor databestanden over.

## Werking en kernbegrippen

Instant File Initialization berust op het Windows-gebruikersrecht `Perform Volume Maintenance Tasks` (`SeManageVolumePrivilege`). Zodra het serviceaccount van de SQL Server Database Engine dit recht heeft, kan SQL Server nieuw toegewezen schijfruimte voor `.mdf`- en `.ndf`-bestanden direct gebruiken zonder zero-initialization.

| Situatie | Zonder IFI | Met IFI ingeschakeld |
| --- | --- | --- |
| Aanmaken/groeien databestanden (`.mdf`, `.ndf`) | Schrijft hele ruimte eerst vol met nullen | Direct beschikbaar zonder nul-schrijven |
| Restore van grote database | Langzame voorbereidingsfase vóór het teruglezen | Start direct met het terugschrijven van data |
| Groeien van `tempdb`-databestanden | Korte of lange bevriezing tijdens piekbelasting | Vrijwel directe uitbreiding |
| Transactielogbestanden (`.ldf`) | Altijd nul-geïnitialiseerd | Tot SQL Server 2019 altijd nul-geïnitialiseerd; vanaf SQL Server 2022 geldt IFI voor loggroei tot 64 MB |
| Beveiligingsaspect | Oude schijfblokken worden direct overschreven | Verwijderde schijfblokken kunnen theoretisch zichtbaar zijn voor `sysadmin` tot SQL Server ze overschrijft |

## Configuratie en commando's

Controleer eerst rechtstreeks vanuit SQL Server of IFI al actief is voor de Database Engine.

```sql safe
SELECT
    servicename,
    service_account,
    instant_file_initialization_enabled
FROM sys.dm_server_services
WHERE servicename LIKE 'SQL Server (%';
```

Als `instant_file_initialization_enabled` op `N` staat, ken je het recht `SeManageVolumePrivilege` toe aan het SQL Server-serviceaccount (bijvoorbeeld `NT Service\MSSQLSERVER` of een gMSA zoals `CONTOSO\gmsa_sql$`). Dat kan via `secpol.msc` (*Local Policies* > *User Rights Assignment* > *Perform volume maintenance tasks*) of geautomatiseerd via PowerShell met `dbatools` of `secedit`.

```powershell change
# Huidige toewijzing exporteren en controleren met secedit
secedit /export /cfg C:\Temp\secpol.cfg /areas USER_RIGHTS
Select-String -Path C:\Temp\secpol.cfg -Pattern "SeManageVolumePrivilege"
```

```powershell admin
# Via dbatools het recht direct toekennen (vereist lokale administratorrechten)
Set-DbaPrivilege -ComputerName "SQLPROD01" -Type IFI

# SQL Server-service herstarten zodat het nieuwe security token actief wordt
Restart-Service -Name "MSSQLSERVER" -Force
```

Tijdens een nieuwe SQL Server-installatie kun je dit recht ook direct laten inschakelen door in de Setup Wizard de optie **Grant Perform Volume Maintenance Task privilege to SQL Server Database Engine Service** aan te vinken.

## Voorbeeld

Na het toekennen van het recht en een herstart van de SQL Server-service bevestigt `sys.dm_server_services` dat IFI actief is.

```text output
servicename              service_account           instant_file_initialization_enabled
-----------------------  ------------------------  -----------------------------------
SQL Server (MSSQLSERVER) NT Service\MSSQLSERVER    Y
```

In het SQL Server Error Log verschijnt bij opstarten bovendien geen waarschuwing meer en restore-operaties van tientallen gigabytes starten zonder vertraging.

## Veelvoorkomende fouten

- Het recht toekennen in `secpol.msc` maar de SQL Server-service niet herstarten; Windows leest het privilege-token alleen in bij het starten van de service.
- Op een domeinserver het recht lokaal instellen terwijl een Group Policy Object (GPO) `SeManageVolumePrivilege` bij de volgende `gpupdate` weer overschrijft.
- Het recht toekennen aan je eigen beheeraccount in plaats van aan het werkelijke SQL Server-serviceaccount uit `sys.dm_server_services`.
- Verwachten dat IFI ook op een Transparent Data Encryption (TDE)-database werkt; bij TDE is zero-initialization van databestanden alsnog verplicht en wordt IFI genegeerd.

## Controle achteraf

- Draai `SELECT servicename, instant_file_initialization_enabled FROM sys.dm_server_services;` opnieuw en controleer dat de waarde `Y` is.
- Controleer na een herstart of `gpupdate /force` dat het recht behouden blijft in de effectieve policy (`whoami /priv` of `secedit /export`).
- Meet bij een test-restore op een acceptatieserver dat de voorbereidingstijd vóór het daadwerkelijke kopiëren vrijwel nul seconden is.

---
id: appdb-mssql-memory-max-server-memory
title: SQL Server Max Server Memory berekenen en instellen om OS-geheugendruk te voorkomen
category: applicaties-databases
subcategory: SQL Server
description: Legt uit waarom de standaard geheugeninstelling van SQL Server problemen geeft en hoe je Max Server Memory verantwoord berekent en instelt.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, T-SQL, Geheugenbeheer, Buffer Pool]
tags: [sql-server, max-server-memory, sp-configure, geheugen, buffer-pool, paging, tuning, performance]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-server-errorlog-dmv-basis, appdb-mssql-instant-file-initialization, appdb-mssql-dbatools-powershell-beheer]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server Documentation | https://learn.microsoft.com/en-us/sql/database-engine/configure-windows/server-memory-server-configuration-options | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard staat `max server memory (MB)` in SQL Server op `2147483647` MB (2 PB). Daardoor blijft SQL Server geheugen claimen tot het besturingssysteem zelf te weinig RAM overhoudt en begint te swappen naar de pagefile. Door `max server memory` correct te begrenzen houd je zowel het besturingssysteem als SQL Server stabiel en snel.

## Werking en kernbegrippen

SQL Server gebruikt geheugen voornamelijk voor de Buffer Pool (datapagina's), de Plan Cache en query-werkgeheugen (sorts en hashes). Daarnaast heeft het besturingssysteem geheugen nodig voor de kernel, netwerk- en opslagdrivers, monitoringagents, back-upagents en eventuele extra SQL-services (zoals SSIS of SSRS).

Een veelgebruikte vuistregel voor een dedicated SQL Server-machine is: reserveer 1 GB voor het OS, plus 1 GB voor elke 4 GB RAM van 4 tot 16 GB, plus 1 GB voor elke 8 GB RAM boven de 16 GB. Draaien er extra services of meerdere SQL-instances op dezelfde host, reserveer dan extra geheugen.

| Totaal fysiek RAM | Reserve voor OS (dedicated) | Richtwaarde `max server memory (MB)` |
| --- | --- | --- |
| 8 GB | 2 GB | `6144` |
| 16 GB | 4 GB | `12288` |
| 32 GB | 6 GB | `26624` |
| 64 GB | 10 GB | `55296` |
| 128 GB | 18 GB | `112640` |

## Configuratie en commando's

Controleer eerst het beschikbare fysieke geheugen, de huidige geheugendruk op OS-niveau en de actuele waarde van `max server memory (MB)`.

```sql safe
-- Huidige geheugenconfiguratie opvragen
SELECT name, value_in_use
FROM sys.configurations
WHERE name IN ('min server memory (MB)', 'max server memory (MB)');

-- Beschikbaar OS-geheugen en geheugenstatus controleren
SELECT
    total_physical_memory_kb / 1024 AS total_ram_mb,
    available_physical_memory_kb / 1024 AS available_ram_mb,
    system_memory_state_desc
FROM sys.dm_os_sys_memory;
```

Stel vervolgens de berekende waarde dynamisch in met `sp_configure`. Voor deze instelling is geen herstart van SQL Server nodig.

```sql admin
-- Geavanceerde opties zichtbaar maken
EXEC sys.sp_configure 'show advanced options', 1;
RECONFIGURE;

-- Voorbeeld voor een dedicated server met 32 GB RAM (26624 MB voor SQL Server)
EXEC sys.sp_configure 'max server memory (MB)', 26624;
RECONFIGURE;
```

## Voorbeeld

Op een gezonde server met 32 GB RAM na het instellen van `max server memory (MB)` op `26624` blijft er voldoende vrij fysiek geheugen beschikbaar voor het OS en rapporteert SQL Server een gezonde status.

```text output
total_ram_mb  available_ram_mb  system_memory_state_desc
------------  ----------------  --------------------------------------------
32768         5412              Available physical memory is high
```

Zolang `system_memory_state_desc` op `Available physical memory is high` staat, ervaart het besturingssysteem geen geheugendruk.

## Veelvoorkomende fouten

- De standaardwaarde `2147483647` laten staan op een productieserver, waardoor Windows RDP-sessies traag worden en SQL Server zelf paging-vertraging oploopt.
- `max server memory (MB)` per ongeluk in gigabytes invullen (bijvoorbeeld `26` in plaats van `26624`), waardoor SQL Server vastloopt of niet meer normaal kan opstarten.
- Meerdere SQL Server-instances op één host installeren en elke instance apart 80% van het totale RAM toekennen, zodat de som boven 100% uitkomt.
- `RECONFIGURE` vergeten na `sp_configure`, waardoor `value` wel verandert maar `value_in_use` ongewijzigd blijft.

## Controle achteraf

- Controleer met `SELECT name, value, value_in_use FROM sys.configurations WHERE name = 'max server memory (MB)';` dat zowel `value` als `value_in_use` de nieuwe waarde tonen.
- Controleer in `sys.dm_os_process_memory` dat `physical_memory_in_use_kb` zich stabiliseert rond de ingestelde grens en dat `process_physical_memory_low` gelijk is aan `0`.
- Monitor in Windows Performance Monitor (of een monitoringtool) de counter `Memory\Available MBytes` en `SQLServer:Buffer Manager\Page life expectancy` tijdens piekbelasting.

---
id: appdb-mssql-database-mail-alerts-agent
title: SQL Server Database Mail en Agent Alerts (severity 17-25) configureren
category: applicaties-databases
subcategory: SQL Server
description: Laat zien hoe je Database Mail en SQL Server Agent Alerts voor ernstige fouten (severity 17-25 en foutcodes 823-825) inricht voor proactieve meldingen.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, SQL Server Agent, Database Mail, T-SQL]
tags: [sql-server, database-mail, sql-agent, alerts, severity, monitoring, smtp, beheer]
wp: [B1-K3-W1, P2-K1-W3]
related: [sql-server-agent-jobs-foutdiagnose, sql-server-errorlog-dmv-basis, appdb-mssql-dac-dedicated-admin-connection]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server Documentation | https://learn.microsoft.com/en-us/sql/relational-databases/database-mail/database-mail | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Corrupte datapagina's, volle transactielogs of hardwarefouten wil je niet pas ontdekken wanneer eindgebruikers bellen. Door Database Mail te koppelen aan SQL Server Agent Alerts ontvangt het beheerteam direct een e-mailmelding bij kritieke fouten (severity 17 tot en met 25 en I/O-fouten 823, 824 en 825).

## Werking en kernbegrippen

Database Mail verstuurt asynchroon e-mails via een SMTP-server met behulp van een profiel en account in de systeemdatabase `msdb`. SQL Server Agent bewaakt het applicatielogboek op foutmeldingen van SQL Server en triggert een geconfigureerde Alert zodra een ingestelde severity of foutcode optreedt.

| Severity / Foutcode | Betekenis | Waarom direct alerteren |
| --- | --- | --- |
| Severity 17 | Onvoldoende resources (geheugen, schijfruimte, locks) | Voorkomt uitval door volle schijven of transactielogs |
| Severity 18 | Niet-fatale interne softwarefout | Vroege indicatie van bugs of onverwacht gedrag |
| Severity 19 | SQL Server resource-limiet overschreden | Kan duiden op extreme query- of geheugendruk |
| Severity 20–25 | Fatale systeem-, tabel-, database- of hardwarefouten | Ernstige verstoring of directe kans op dataverlies |
| Error 823 / 824 | I/O-lees- of schrijffout door OS of checksum-mismatch | Sterke aanwijzing voor opslag- of databasecorruptie |
| Error 825 | Leesfout die pas na retry slaagde (waarschuwing in log) | Vroeg signaal van falende schijven of SAN-paden |

## Configuratie en commando's

Schakel eerst Database Mail XPs in en maak een SMTP-account en profiel aan in `msdb`.

```sql admin
-- 1. Database Mail XPs inschakelen
EXEC sys.sp_configure 'show advanced options', 1;
RECONFIGURE;
EXEC sys.sp_configure 'Database Mail XPs', 1;
RECONFIGURE;

-- 2. SMTP-account en profiel aanmaken
EXEC msdb.dbo.sysmail_add_account_sp
    @account_name = 'DBA_SMTP_Account',
    @email_address = 'sqlprod01@example.local',
    @display_name = 'SQL Server SQLPROD01',
    @mailserver_name = 'smtp.example.local',
    @port = 587,
    @enable_ssl = 1;

EXEC msdb.dbo.sysmail_add_profile_sp
    @profile_name = 'DBA_Mail_Profile',
    @description = 'Profiel voor SQL Server Agent meldingen';

EXEC msdb.dbo.sysmail_add_profileaccount_sp
    @profile_name = 'DBA_Mail_Profile',
    @account_name = 'DBA_SMTP_Account',
    @sequence_number = 1;
```

Maak daarna een Operator aan, koppel het mailprofiel aan SQL Server Agent en configureer alerts voor severity 17-25 en foutcodes 823, 824 en 825.

```sql admin
-- 3. Operator aanmaken
EXEC msdb.dbo.sp_add_operator
    @name = N'DBA_Team',
    @enabled = 1,
    @email_address = N'dba-alerts@example.local';

-- 4. Voorbeeld van een Severity 17 alert en Error 825 alert met 5 minuten vertraging tegen mailstorms
EXEC msdb.dbo.sp_add_alert
    @name = N'Sev 017 - Insufficient Resources',
    @severity = 17,
    @enabled = 1,
    @delay_between_responses = 300,
    @include_event_description_in = 1;

EXEC msdb.dbo.sp_add_notification
    @alert_name = N'Sev 017 - Insufficient Resources',
    @operator_name = N'DBA_Team',
    @notification_method = 1;

EXEC msdb.dbo.sp_add_alert
    @name = N'Error 825 - Read-Retry Required',
    @message_id = 825,
    @enabled = 1,
    @delay_between_responses = 300,
    @include_event_description_in = 1;

EXEC msdb.dbo.sp_add_notification
    @alert_name = N'Error 825 - Read-Retry Required',
    @operator_name = N'DBA_Team',
    @notification_method = 1;

-- 5. Testmail versturen
EXEC msdb.dbo.sp_send_dbmail
    @profile_name = 'DBA_Mail_Profile',
    @recipients = 'dba-alerts@example.local',
    @subject = 'Test Database Mail SQLPROD01',
    @body = 'Database Mail is succesvol geconfigureerd.';
```

Koppel tot slot het profiel `DBA_Mail_Profile` onder **SQL Server Agent > Properties > Alert System > Enable mail profile** en herstart de SQL Server Agent-service.

## Voorbeeld

Met `msdb.dbo.sysmail_allitems` controleer je direct of de testmail succesvol door de SMTP-server is geaccepteerd.

```text output
mailitem_id  recipients                subject                       sent_status  sent_date
-----------  ------------------------  ----------------------------  -----------  -----------------------
1            dba-alerts@example.local  Test Database Mail SQLPROD01  sent         2026-12-09 10:14:22.410
```

De status `sent` bevestigt dat de mailwachtrij en SMTP-koppeling correct functioneren.

## Veelvoorkomende fouten

- Wel Database Mail inrichten maar vergeten **Enable mail profile** aan te vinken in de SQL Server Agent-eigenschappen en de Agent-service te herstarten, waardoor alerts nooit een e-mail versturen.
- `@delay_between_responses` op `0` laten staan, wat bij een schijfstoring honderden identieke e-mails per minuut veroorzaakt.
- Foutcode 825 vergeten mee te nemen; omdat deze geen hoge severity heeft (severity 10), wordt hij niet gevangen door de alerts voor severity 17-25.
- Uitgaande poort 25 of 587 vanaf de SQL Server geblokkeerd door de firewall of niet toegestaan op de SMTP-relay.

## Controle achteraf

- Controleer eventuele verzendfouten met `SELECT TOP (10) log_date, event_type, description FROM msdb.dbo.sysmail_event_log ORDER BY log_date DESC;`.
- Controleer met `SELECT name, severity, message_id, enabled FROM msdb.dbo.sysalerts;` dat alle alerts voor severity 17-25 en foutcodes 823, 824 en 825 actief (`enabled = 1`) zijn.
- Controleer in SSMS dat de SQL Server Agent-service draait en een fail-safe operator is ingesteld.

---
id: appdb-mssql-dac-dedicated-admin-connection
title: Dedicated Administrator Connection (DAC) gebruiken wanneer SQL Server niet meer reageert
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je via de Dedicated Administrator Connection (DAC) toegang krijgt tot een vastgelopen SQL Server-instance om diagnose uit te voeren.
kind: troubleshooting
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, DAC, sqlcmd, Troubleshooting]
tags: [sql-server, dac, dedicated-admin-connection, sqlcmd, remote-admin-connections, troubleshooting, emergency, sysadmin]
wp: [B1-K3-W2, P2-K2-W1]
related: [sqlcmd-sql-server-beheer, sql-server-errorlog-dmv-basis, appdb-mssql-sp-whoisactive-live-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server Documentation | https://learn.microsoft.com/en-us/sql/database-engine/configure-windows/diagnostic-connection-for-database-administrators | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer alle worker threads van SQL Server zijn uitgeput (thread pool starvation) of ernstige geheugendruk nieuwe normale aanmeldingen blokkeert, kun je met SSMS vaak niet meer inloggen. De Dedicated Administrator Connection (DAC) biedt een gereserveerde noodverbinding waarmee een `sysadmin` alsnog DMV's kan raadplegen en een blokkerende sessie kan afbreken zonder de server blind te herstarten.

## Werking en kernbegrippen

SQL Server reserveert bij het opstarten een eigen scheduler, een kleine hoeveelheid geheugen en een aparte TCP-poort (standaard poort `1434` voor de default instance, of een dynamische poort via SQL Server Browser voor named instances) uitsluitend voor de DAC. Standaard is de DAC alleen lokaal vanaf de server zelf bereikbaar; voor extern gebruik moet `remote admin connections` op `1` staan.

| Eigenschap | Waarde / Beperking | Toelichting |
| --- | --- | --- |
| Aantal gelijktijdige verbindingen | Maximaal 1 per instance | Een tweede poging mislukt tot de eerste sessie is gesloten |
| Vereiste rechten | Lid van serverrol `sysadmin` | Gewone gebruikers en `db_owner` kunnen niet verbinden |
| Verbinding via CLI | `sqlcmd -S localhost -A -E` | De vlag `-A` forceert verbinding via de DAC |
| Verbinding via SSMS | `ADMIN:SQLPROD01` in Query Editor | Niet via Object Explorer gebruiken (bezet anders direct de enige slot) |
| Ondersteunde acties | DMV-queries, `KILL`, diagnostiek | Geen parallelle queries, geen `BACKUP`/`RESTORE` |

## Configuratie en commando's

Schakel zo nodig externe DAC-toegang vooraf in (vóórdat een incident plaatsvindt) en controleer op welke poort de DAC luistert.

```sql admin
-- Remote DAC inschakelen (optioneel, beveilig TCP-poort met firewall tot beheer-VLAN)
EXEC sys.sp_configure 'remote admin connections', 1;
RECONFIGURE;
```

```sql safe
-- Controleer of een DAC-sessie momenteel actief is
SELECT
    s.session_id,
    s.login_name,
    s.host_name,
    e.name AS endpoint_name
FROM sys.dm_exec_sessions AS s
JOIN sys.endpoints AS e
    ON s.endpoint_id = e.endpoint_id
WHERE e.name = 'Dedicated Admin Connection';
```

Maak tijdens een noodsituatie verbinding vanaf de server zelf met `sqlcmd -A` en zoek de oorzaak van de blokkade of thread-uitputting.

```powershell safe
# Lokaal verbinden via DAC met Windows-authenticatie
sqlcmd -S localhost -A -E
```

```sql admin
-- Binnen de sqlcmd DAC-sessie: controleer actieve wachttijden en blokkades
SELECT TOP (10)
    r.session_id,
    r.blocking_session_id,
    r.status,
    r.wait_type,
    r.wait_time,
    r.command
FROM sys.dm_exec_requests AS r
WHERE r.session_id > 50
ORDER BY r.wait_time DESC;
GO

-- Indien nodig de oorzakelijke sessie beëindigen
KILL 73;
GO
```

## Voorbeeld

In het SQL Server Error Log is bij opstarten terug te zien op welke poort de DAC actief is, en via `sqlcmd -A` krijg je direct een prompt terug terwijl normale verbindingen een time-out geven.

```text output
2026-12-09 08:00:12.14 Server      Dedicated admin connection support was established for listening remotely on port 1434.

C:\> sqlcmd -S localhost -A -E
1> SELECT @@SERVERNAME AS ServerName, @@SPID AS DacSpid;
2> GO
ServerName   DacSpid
------------ -------
SQLPROD01    52
```

Via SPID `52` kun je veilig diagnose uitvoeren en daarna met `EXIT` de DAC-verbinding direct weer vrijgeven.

## Veelvoorkomende fouten

- In SSMS via **Object Explorer** verbinden met `ADMIN:SQLPROD01`; Object Explorer gebruikt de enige beschikbare DAC-verbinding waardoor het openen van een nieuw queryvenster faalt.
- `remote admin connections` op `1` zetten zonder firewallregels, waardoor de DAC-poort onnodig bereikbaar wordt vanaf applicatienetwerken.
- Bij een named instance proberen extern via DAC te verbinden terwijl de SQL Server Browser-service is gestopt; SQL Server kan dan de dynamische DAC-poort niet teruggeven.
- Vergeten de DAC-sessie te sluiten na onderzoek, waardoor een collega later de melding krijgt `Could not connect because the maximum number of '1' dedicated administrator connections already exists`.

## Controle achteraf

- Controleer met `EXEC sys.sp_readerrorlog 0, 1, N'Dedicated admin connection';` op welke poort de DAC luistert.
- Test tijdens een regulier onderhoudsvenster een korte `sqlcmd -S localhost -A -E` verbinding en sluit deze direct met `EXIT`.
- Verifieer met de query op `sys.dm_exec_sessions` dat er geen vergeten DAC-sessie openstaat.

---
id: appdb-mssql-bcp-bulk-copy-utility
title: Grote datasets snel exporteren en importeren in SQL Server met bcp
category: applicaties-databases
subcategory: SQL Server
description: Laat zien hoe je met het command-line hulpprogramma bcp miljoenen rijen efficiënt exporteert uit en importeert in SQL Server.
kind: command
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, bcp, CLI, Bulk Load]
tags: [sql-server, bcp, bulk-copy, import, export, csv, performance, cli]
wp: [P2-K1-W3, P2-K1-W1]
related: [database-import-export-csv-bulk, sqlcmd-sql-server-beheer, appdb-mssql-data-compression-row-page]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server Documentation | https://learn.microsoft.com/en-us/sql/tools/bcp-utility | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor het verplaatsen van miljoenen rijen tussen SQL Server en tekst- of binaire bestanden is de SSMS Import/Export Wizard vaak traag en lastig te automatiseren. Met `bcp` (Bulk Copy Program) verwerk je grote datasets rechtstreeks vanaf de command line met minimale geheugen- en netwerkoverhead.

## Werking en kernbegrippen

`bcp` streamt data in bulk rechtstreeks over het Tabular Data Stream (TDS)-protocol. Je kunt volledige tabellen exporteren (`out`), het resultaat van een `SELECT`-query wegschrijven (`queryout`) of bestanden terugladen in een tabel (`in`). Door geschikte batchgroottes (`-b`) en tabelvergrendeling (`-h "TABLOCK"`) te gebruiken, blijft het transactielog beheersbaar en kan SQL Server bij het `BULK_LOGGED` recovery model zelfs minimal logging toepassen.

| Vlag | Betekenis | Advies in de praktijk |
| --- | --- | --- |
| `-c` / `-w` | Tekstformaat (ASCII / Unicode) | Gebruik `-w` bij internationale tekens; `-c` voor standaard CSV |
| `-n` / `-N` | Native binair formaat (niet-Unicode / Unicode) | Snelste en meest verliesvrije optie tussen twee SQL Servers |
| `-t ";" ` | Veldscheidingsteken (standaard Tab) | Kies een scheidingsteken dat niet in de data voorkomt |
| `-r "\n"` | Rijscheidingsteken | Specificeer expliciet bij uitwisseling tussen Windows en Linux |
| `-b 50000` | Batchgrootte per transactie | Voorkomt dat één gigantische transactie het transactielog vult |
| `-T` | Trusted Connection (Windows-authenticatie) | Voorkeur boven SQL-login met `-U` en `-P` |
| `-h "TABLOCK"` | Bulk-load hint voor tabelvergrendeling | Verhoogt importsnelheid aanzienlijk op stagingtabellen |
| `-e fouten.log` | Foutlogbestand voor afgekeurde rijen | Onmisbaar bij het importeren van externe CSV-bestanden |

## Configuratie en commando's

Exporteer eerst een tabel naar een native bestand voor snelle SQL-naar-SQL-overdracht, of exporteer een gefilterde query naar een CSV-bestand.

```powershell safe
# 1. Volledige tabel exporteren in snel native Unicode-formaat
bcp OrdersDB.dbo.OrderLines out C:\Temp\OrderLines.bcp -S SQLPROD01 -T -N

# 2. Specifieke query exporteren naar puntkomma-gescheiden tekstbestand
bcp "SELECT OrderId, CustomerId, TotalAmount FROM OrdersDB.dbo.Orders WHERE OrderDate >= '2026-01-01'" queryout C:\Temp\Orders2026.csv -S SQLPROD01 -T -c -t ";"
```

Importeer daarna de data in batches van 50.000 rijen met foutlogging en `TABLOCK`.

```powershell change
# 3. Importeren vanuit CSV (sla kopregel over met -F 2, log fouten met -e)
bcp StagingDB.dbo.OrdersImport in C:\Temp\Orders2026.csv -S SQLTEST01 -T -c -t ";" -F 2 -b 50000 -h "TABLOCK" -e C:\Temp\bcp_errors.log

# 4. Native bestand importeren met behoud van bestaande IDENTITY-waarden (-E)
bcp StagingDB.dbo.OrderLines in C:\Temp\OrderLines.bcp -S SQLTEST01 -T -N -E -b 50000 -h "TABLOCK"
```

## Voorbeeld

Tijdens een bulk-import rapporteert `bcp` elke voltooide batch en toont aan het einde de totale verwerkingssnelheid.

```text output
Starting copy...
50000 rows sent to SQL Server. Total sent: 50000
50000 rows sent to SQL Server. Total sent: 100000
50000 rows sent to SQL Server. Total sent: 150000

182450 rows copied.
Network packet size (bytes): 4096
Clock Time (ms.) Total     : 2140   Average : (85257.01 rows per sec.)
```

Met ruim 85.000 rijen per seconde in batches van 50.000 wordt de stagingtabel geladen zonder grote pieken in het transactielog.

## Veelvoorkomende fouten

- `-b` weglaten bij miljoenen rijen, waardoor `bcp` de hele import in één transactie draait en het transactielog volloopt.
- Een CSV-bestand met kopregel importeren zonder `-F 2`, wat direct een conversiefout oplevert op de eerste regel.
- Tekstvelden exporteren met `-c -t ","` terwijl de data zelf komma's of regeleinden bevat; gebruik in dat geval een XML-formaatbestand (`-f`) of native formaat (`-N`).
- Wachtwoorden in platte tekst (`-P <wachtwoord>`) opnemen in scripts; gebruik Windows-authenticatie (`-T`) of een beveiligd credential-mechanisme.

## Controle achteraf

- Controleer of het foutlogbestand (`C:\Temp\bcp_errors.log`) leeg is (0 bytes).
- Vergelijk het aantal rijen tussen bron en doel met `SELECT COUNT(*) FROM StagingDB.dbo.OrdersImport;`.
- Controleer bij gebruik van `-E` op een `IDENTITY`-kolom eventueel de hoogste waarde met `DBCC CHECKIDENT ('dbo.OrderLines', NORESEED);`.

---
id: appdb-mssql-snapshot-isolation-rcsi
title: Read Committed Snapshot Isolation (RCSI) inschakelen om blokkades tussen lezers en schrijvers te voorkomen
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe Read Committed Snapshot Isolation (RCSI) rijversies in tempdb gebruikt zodat lees- en schrijfacties elkaar in SQL Server niet langer blokkeren.
kind: procedure
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, T-SQL, Isolation Levels, tempdb]
tags: [sql-server, rcsi, read-committed-snapshot, isolation-level, blocking, tempdb, version-store, concurrency]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-isolation-levels-read-committed-snapshot, sql-server-deadlock-graph-analyseren, appdb-mssql-sp-whoisactive-live-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server Documentation | https://learn.microsoft.com/en-us/sql/t-sql/statements/set-transaction-isolation-level-transact-sql | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In de standaardmodus van SQL Server (Read Committed met locking) blokkeren leesqueries schrijfacties en blokkeren schrijfacties leesqueries. Dit leidt tot wachtrijen, time-outs en deadlocks in drukke OLTP-applicaties. Met Read Committed Snapshot Isolation (RCSI) lezen queries de laatst gecommitte rijversie zonder gedeelde leeslocks vast te houden.

## Werking en kernbegrippen

Zodra `READ_COMMITTED_SNAPSHOT` op databaseniveau wordt ingeschakeld, slaat SQL Server bij elke `UPDATE` of `DELETE` de vorige versie van de rij op in de version store in `tempdb` (of in de Persistent Version Store binnen de database zelf als Accelerated Database Recovery actief is). Elke gewijzigde rij krijgt 14 extra bytes metadata voor een pointer naar die oude versie.

Applicaties hoeven hun code niet aan te passen: bestaande verbindingen op het standaard isolatieniveau `READ COMMITTED` schakelen automatisch over op rijversies.

| Isolatieniveau | Lezers blokkeren schrijvers? | Schrijvers blokkeren lezers? | Consistentieniveau | Extra belasting |
| --- | --- | --- | --- | --- |
| Read Committed (standaard) | Ja | Ja | Per statement | Lock-beheer en wachttijden |
| RCSI (`READ_COMMITTED_SNAPSHOT`) | Nee | Nee | Per statement (automatisch) | `tempdb` version store + 14 bytes/rij |
| Snapshot Isolation (`ALLOW_SNAPSHOT_ISOLATION`) | Nee | Nee | Per volledige transactie (expliciet in sessie) | `tempdb` version store + update-conflictfouten (3960) |

## Configuratie en commando's

Controleer eerst de huidige status van RCSI en Snapshot Isolation op je databases.

```sql safe
SELECT
    name,
    is_read_committed_snapshot_on,
    snapshot_isolation_state_desc
FROM sys.databases
WHERE database_id > 4;
```

Schakel RCSI in tijdens een kort onderhoudsvenster. Het commando vereist exclusieve toegang tot de database; met `WITH ROLLBACK IMMEDIATE` worden open verbindingen direct afgebroken zodat het commando niet eindeloos blijft wachten.

```sql admin
ALTER DATABASE OrdersDB
SET READ_COMMITTED_SNAPSHOT ON
WITH ROLLBACK IMMEDIATE;
```

Monitor na inschakeling direct de omvang van de version store in `tempdb` en let op langlopende open transacties die opruiming (cleanup) tegenhouden.

```sql safe
-- Ruimtegebruik van de version store in tempdb per database
SELECT
    DB_NAME(database_id) AS database_name,
    reserved_page_count * 8 / 1024.0 AS version_store_mb
FROM sys.dm_tran_version_store_space_usage
ORDER BY reserved_page_count DESC;

-- Langlopende transacties die rijversies vasthouden
SELECT TOP (10)
    session_id,
    elapsed_time_seconds,
    is_snapshot
FROM sys.dm_tran_active_snapshot_database_transactions
ORDER BY elapsed_time_seconds DESC;
```

## Voorbeeld

Na het inschakelen bevestigt `sys.databases` dat RCSI actief is en toont de version store-query een beheersbaar verbruik in `tempdb`.

```text output
name       is_read_committed_snapshot_on  snapshot_isolation_state_desc
---------  -----------------------------  -----------------------------
OrdersDB   1                              OFF

database_name  version_store_mb
-------------  ----------------
OrdersDB       142.50
```

Lezers en schrijvers op `OrdersDB` blokkeren elkaar nu niet meer, terwijl `tempdb` slechts 142,5 MB gebruikt voor actieve rijversies.

## Veelvoorkomende fouten

- `ALTER DATABASE ... SET READ_COMMITTED_SNAPSHOT ON` uitvoeren zonder `WITH ROLLBACK IMMEDIATE` op een actieve database, waardoor het commando zelf blijft hangen en nieuwe verbindingen blokkeert.
- `tempdb` te krap dimensioneren of op trage opslag laten staan; zware batch-updates onder RCSI laten de version store snel groeien.
- Een vergeten open transactie urenlang laten openstaan, waardoor SQL Server geen enkele rijversie in `tempdb` kan opruimen en de schijf volloopt.
- Aannemen dat RCSI ook schrijf-op-schrijf-blokkades oplost; twee gelijktijdige `UPDATE`-statements op dezelfde rij blijven elkaar wel degelijk blokkeren.

## Controle achteraf

- Controleer met `SELECT name, is_read_committed_snapshot_on FROM sys.databases WHERE name = 'OrdersDB';` dat de waarde `1` is.
- Verifieer met `sp_WhoIsActive` of `sys.dm_os_wait_stats` dat `LCK_M_S`- en `LCK_M_IS`-wachttijden sterk zijn gedaald.
- Test kritieke applicatieprocessen (zoals voorraad- of nummerreeksen) op acceptatie om te bevestigen dat er geen impliciete afhankelijkheid bestond van leeslocks.

---
id: appdb-mssql-data-compression-row-page
title: SQL Server ROW- en PAGE-datacompressie evalueren en inschakelen
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe je met sp_estimate_data_compression_savings de opslagwinst van ROW- en PAGE-compressie berekent en datacompressie veilig toepast op tabellen en indexen.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, T-SQL, Datacompressie, Opslag]
tags: [sql-server, data-compression, row-compression, page-compression, storage, buffer-pool, index, performance]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-server-set-statistics-uitvoeringsplan, appdb-mssql-bcp-bulk-copy-utility, appdb-mssql-memory-max-server-memory]
status: practice
errorcodes: []
source: Microsoft Learn SQL Server Documentation | https://learn.microsoft.com/en-us/sql/relational-databases/data-compression/data-compression | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Datacompressie in SQL Server bespaart niet alleen schijfruimte en back-upvolume, maar verhoogt vaak ook de leesprestaties. Omdat gecomprimeerde datapagina's gecomprimeerd in de Buffer Pool (RAM) blijven staan, past er meer data in het geheugen en zijn er minder schijfbewerkingen nodig.

## Werking en kernbegrippen

SQL Server ondersteunt op reguliere rij-tabellen en B-tree-indexen twee compressieniveaus (beschikbaar in alle edities vanaf SQL Server 2016 SP1). `ROW`-compressie slaat vaste datatypes zoals `INT`, `CHAR` en `DATETIME` op in een variabel formaat zonder verspilde nullen of spaties. `PAGE`-compressie past eerst `ROW`-compressie toe en comprimeert daarna herhalende voorvoegsels (prefix) en waarden (dictionary) per 8 KB-datapagina.

| Compressietype | Techniek | Typische besparing | CPU-impact | Beste toepassing |
| --- | --- | --- | --- | --- |
| `NONE` | Ongecomprimeerd | 0% | Geen | Zeer kleine tabellen of al gecomprimeerde binaire data |
| `ROW` | Variabele opslag voor vaste datatypes, geen padding | 20% – 40% | Zeer laag | Drukke OLTP-tabellen met veel `UPDATE`- en `INSERT`-verkeer |
| `PAGE` | `ROW` + prefix- en dictionary-compressie per pagina | 40% – 75% | Laag tot gemiddeld | Leesintensieve tabellen, archieftabellen en rapportagedata |

## Configuratie en commando's

Evalueer vooraf zowel het verwachte ruimtevoordeel met `sp_estimate_data_compression_savings` als de verhouding tussen scans en updates op de tabel.

```sql safe
-- 1. Geschatte besparing berekenen voor ROW en PAGE compressie
EXEC sys.sp_estimate_data_compression_savings
    @schema_name = 'dbo',
    @object_name = 'OrderLines',
    @index_id = NULL,
    @partition_number = NULL,
    @data_compression = 'PAGE';

-- 2. Verhouding tussen lees- en schrijfacties per tabel/index controleren
SELECT
    OBJECT_NAME(ios.object_id) AS table_name,
    i.name AS index_name,
    ios.range_scan_count,
    ios.leaf_insert_count + ios.leaf_update_count + ios.leaf_delete_count AS total_writes
FROM sys.dm_db_index_operational_stats(DB_ID(), OBJECT_ID('dbo.OrderLines'), NULL, NULL) AS ios
JOIN sys.indexes AS i
    ON ios.object_id = i.object_id AND ios.index_id = i.index_id;
```

Pas daarna de gekozen compressie toe met een rebuild. Op Enterprise Edition kun je `ONLINE = ON` toevoegen om blokkades tijdens de rebuild te minimaliseren.

```sql admin
-- Tabel (clustered index of heap) comprimeren met PAGE-compressie
ALTER TABLE dbo.OrderLines
REBUILD PARTITION = ALL
WITH (DATA_COMPRESSION = PAGE, SORT_IN_TEMPDB = ON);

-- Specifieke nonclustered index comprimeren met ROW-compressie
ALTER INDEX IX_OrderLines_OrderId
ON dbo.OrderLines
REBUILD PARTITION = ALL
WITH (DATA_COMPRESSION = ROW, SORT_IN_TEMPDB = ON);
```

## Voorbeeld

`sp_estimate_data_compression_savings` berekent op basis van een representatieve steekproef in `tempdb` de huidige omvang versus de verwachte omvang na compressie.

```text output
object_name  schema_name  index_id  partition_number  size_with_current_compression_setting(KB)  size_with_requested_compression_setting(KB)
-----------  -----------  --------  ----------------  -----------------------------------------  -------------------------------------------
OrderLines   dbo          1         1                 2485120                                    782400
OrderLines   dbo          2         1                 612480                                     245120
```

De clustered index (`index_id = 1`) krimpt naar verwachting van circa 2,4 GB naar 764 MB, een besparing van bijna 69 procent.

## Veelvoorkomende fouten

- `PAGE`-compressie blind aanzetten op een extreem schrijfintensieve tabel (veel willekeurige `UPDATE`s), waardoor de CPU-belasting onnodig stijgt terwijl `ROW`-compressie beter past.
- Onvoldoende vrije ruimte in het transactielog of in `tempdb` hebben tijdens `REBUILD`, omdat een rebuild tijdelijk extra opslag nodig heeft.
- Verwachten dat `VARCHAR(MAX)`- of `VARBINARY(MAX)`-kolommen die off-row staan kleiner worden; `ROW`- en `PAGE`-compressie werken alleen op in-row data.
- Denken dat de databestanden (`.mdf`) direct kleiner worden op schijf; compressie geeft ruimte vrij *binnen* het bestand voor toekomstige groei en vereist geen `DBCC SHRINKDATABASE`.

## Controle achteraf

- Controleer het actieve compressieniveau per partitie en index:

```sql safe
SELECT
    OBJECT_NAME(p.object_id) AS table_name,
    i.name AS index_name,
    p.partition_number,
    p.data_compression_desc
FROM sys.partitions AS p
JOIN sys.indexes AS i
    ON p.object_id = i.object_id AND p.index_id = i.index_id
WHERE p.object_id = OBJECT_ID('dbo.OrderLines');
```

- Verifieer met `EXEC sp_spaceused 'dbo.OrderLines';` dat de werkelijke opslagbesparing overeenkomt met de schatting.
- Monitor CPU-gebruik en `Page life expectancy` gedurende een normale werkdag om te bevestigen dat de CPU-overhead binnen de marge blijft.
