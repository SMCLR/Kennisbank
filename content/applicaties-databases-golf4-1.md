---
id: postgresql-connection-limits-max-connections-afstemmen
title: PostgreSQL connection limits en max_connections afstemmen
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je max_connections, geheugenverbruik en connection pooling in PostgreSQL veilig op elkaar afstemt.
kind: procedure
platform: PostgreSQL (Linux / Windows)
difficulty: gemiddeld
tech: [PostgreSQL, PgBouncer, SQL, Linux]
tags: [postgresql, max_connections, connection-pooling, pgbouncer, superuser_reserved_connections, work_mem, database-performance, verbindingen, too-many-clients, tuning]
wp: [B1-K2-W2, B1-K3-W1, P2-K1-W2]
related: [postgresql-psql-basis, sql-explain-query-performance, odbc-jdbc-connection-strings-beheer, postgresql-pitr-basebackup-wal-herstelprocedure]
status: practice
errorcodes: []
source: PostgreSQL Documentation - Connections and Authentication | https://www.postgresql.org/docs/current/runtime-config-connection.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer applicaties de foutmelding `FATAL: sorry, too many clients already` krijgen, wanneer je een nieuwe PostgreSQL-server dimensioneert of wanneer idle verbindingen te veel RAM innemen. In PostgreSQL start elke clientverbinding een eigen backend-proces; blindelings `max_connections` verhogen veroorzaakt vaak geheugendruk en slechtere prestaties dan het inzetten van een connection pooler zoals PgBouncer.

> [!VERIFIEER] De parameter `reserved_connections` (voor rollen met `pg_use_reserved_connections`) is beschikbaar vanaf PostgreSQL 16. Controleer op oudere versies of alleen `superuser_reserved_connections` ondersteund wordt.

## Parameters en geheugenimpact

| Parameter | Standaardwaarde | Functie en aandachtspunt |
| :--- | :--- | :--- |
| `max_connections` | `100` | Maximum aantal gelijktijdige verbindingen naar de cluster. Wijziging vereist een herstart. |
| `superuser_reserved_connections` | `3` | Aantal slots dat exclusief vrij blijft voor superusers zodat beheer altijd mogelijk blijft. |
| `work_mem` | `4MB` | Geheugen per sorteer- of hashbewerking per query; wordt vermenigvuldigd bij veel actieve backends. |
| `idle_in_transaction_session_timeout` | `0` (uit) | Breekt sessies af die open transacties laten hangen en locks vasthouden. |
| `ALTER ROLE ... CONNECTION LIMIT` | `-1` (onbeperkt) | Beperkt het aantal verbindingen voor een specifieke applicatiegebruiker of database. |

## Huidig gebruik meten en limieten instellen

Controleer eerst hoeveel verbindingen actief, idle of vastgelopen in een transactie zijn:

```sql safe
SELECT state, usename, count(*) AS aantal
FROM pg_stat_activity
GROUP BY state, usename
ORDER BY aantal DESC;

SHOW max_connections;
SHOW superuser_reserved_connections;
```

Beperk een losse applicatieaccount zodat een lekke applicatie niet de hele database blokkeert:

```sql change
ALTER ROLE app_erp CONNECTION LIMIT 40;
ALTER DATABASE erp_prod CONNECTION LIMIT 60;
```

Pas voor structurele afstemming `postgresql.conf` aan (of gebruik `ALTER SYSTEM`) en overweeg PgBouncer in `transaction`-modus voor webapplicaties met veel korte sessies:

```ini change
# Fragment uit /etc/postgresql/16/main/postgresql.conf
max_connections = 150
superuser_reserved_connections = 5
idle_in_transaction_session_timeout = '5min'
```

```ini change
# Fragment uit /etc/pgbouncer/pgbouncer.ini
[pgbouncer]
pool_mode = transaction
max_client_conn = 500
default_pool_size = 25
reserve_pool_size = 5
```

Herstart PostgreSQL alleen in een onderhoudsvenster nadat je `max_connections` hebt aangepast:

```bash change admin
sudo systemctl restart postgresql
```

## Voorbeeld

Diagnose op `SRV-PG01.contoso.local` (`10.20.10.5`) tijdens een piekbelasting van de ERP-webapplicatie:

```text output
postgres=# SELECT state, usename, count(*) AS aantal
postgres-# FROM pg_stat_activity GROUP BY state, usename ORDER BY aantal DESC;
        state        | usename  | aantal
---------------------+----------+--------
 idle                | app_erp  |     84
 active              | app_erp  |     11
 idle in transaction | app_erp  |      4
 active              | postgres |      1
(4 rows)

postgres=# SHOW max_connections;
 max_connections
-----------------
 100
```

In deze uitvoer bezetten 84 idle verbindingen van `app_erp` bijna alle slots. De oplossing is niet om `max_connections` naar 500 te zetten, maar om PgBouncer ervoor te plaatsen en de connection pool in de applicatie terug te brengen.

## Veelvoorkomende fouten

- `max_connections` op 1000+ instellen zonder `work_mem` te herberekenen, waardoor de Linux OOM-killer het PostgreSQL-proces stopt bij zware queries.
- `systemctl reload postgresql` uitvoeren en aannemen dat `max_connections` actief is; voor deze parameter is een volledige `restart` verplicht.
- Vergeten om per applicatierol een `CONNECTION LIMIT` in te stellen, zodat een misconfiguratie op de test- of rapportagetool productieverbindingen wegdrukt.
- PgBouncer in `transaction`-modus aanzetten terwijl de applicatie sessie-gebonden features gebruikt zoals `PREPARE`-statements (zonder protocol-ondersteuning) of tijdelijke tabellen.

## Controle achteraf

Verifieer na de herstart of geen enkele parameter op `pending_restart` blijft staan en controleer de actuele verhouding tussen gebruik en limiet:

```sql safe
SELECT name, setting, pending_restart
FROM pg_settings
WHERE name IN ('max_connections', 'superuser_reserved_connections', 'idle_in_transaction_session_timeout');

SELECT count(*) AS huidig,
       current_setting('max_connections')::int AS limiet
FROM pg_stat_activity;
```
---
id: postgresql-pitr-basebackup-wal-herstelprocedure
title: PostgreSQL Point-in-Time Recovery (PITR) met basebackup en WAL
category: applicaties-databases
subcategory: PostgreSQL
description: Beschrijft hoe je WAL-archivering en pg_basebackup inricht en een PostgreSQL-cluster herstelt naar een exact tijdstip.
kind: procedure
platform: PostgreSQL (Linux)
difficulty: gevorderd
tech: [PostgreSQL, pg_basebackup, WAL, Linux]
tags: [postgresql, pitr, point-in-time-recovery, pg_basebackup, wal-archiving, archive_command, restore_command, disaster-recovery, back-up, herstelprocedure]
wp: [B1-K2-W2, B1-K3-W2, P2-K2-W2]
related: [postgresql-back-up-pg-dump-restore, postgresql-psql-basis, database-replicatie-ha-concept, postgresql-connection-limits-max-connections-afstemmen]
status: practice
errorcodes: []
source: PostgreSQL Documentation - Continuous Archiving and Point-in-Time Recovery | https://www.postgresql.org/docs/current/continuous-archiving.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Point-in-Time Recovery (PITR) wanneer een nachtelijke `pg_dump` onvoldoende is en je een database moet kunnen terugdraaien naar een exact tijdstip, bijvoorbeeld 30 seconden voordat per ongeluk een `DROP TABLE` of foutieve `UPDATE` zonder `WHERE`-clausule werd uitgevoerd. PITR combineert een fysieke basisback-up (`pg_basebackup`) met continu gearchiveerde Write-Ahead Log-segmenten (WAL).

> [!VERIFIEER] Sinds PostgreSQL 12 bestaat `recovery.conf` niet meer; herstelparameters staan in `postgresql.conf` (of `postgresql.auto.conf`) en herstel wordt geactiveerd via het signaalbestand `recovery.signal`. Controleer voor productiesystemen ook tools zoals `pgBackRest` of `Barman` voor veilig WAL-beheer.

## Belangrijkste PITR-parameters

| Parameter of bestand | Waarde / locatie | Rol binnen PITR |
| :--- | :--- | :--- |
| `wal_level` | `replica` | Zorgt dat WAL voldoende informatie bevat voor archivering en herstel. |
| `archive_mode` | `on` | Schakelt het archiveren van volgeschreven WAL-segmenten in (vereist herstart). |
| `archive_command` | Kopieercommando naar archiefmap | Kopieert elk afgesloten WAL-segment veilig naar externe back-upopslag. |
| `restore_command` | Kopieercommando terug naar `pg_wal` | Haalt gearchiveerde WAL-segmenten op tijdens de herstelfase. |
| `recovery_target_time` | ISO-tijdstip met tijdzone | Bepaalt het exacte moment waarop PostgreSQL stopt met terugspelen. |
| `recovery.signal` | Leeg bestand in datadirectory | Vertelt PostgreSQL om bij opstarten in herstelmodus te starten. |

## WAL-archivering inrichten en herstel uitvoeren

Configureer eerst de archivering in `postgresql.conf` en herstart de service:

```ini change
# Fragment uit /etc/postgresql/16/main/postgresql.conf
wal_level = replica
archive_mode = on
archive_command = 'test ! -f /mnt/backup/wal/%f && cp %p /mnt/backup/wal/%f'
```

Maak daarna een volledige basisback-up met `pg_basebackup`:

```bash change admin
sudo -u postgres pg_basebackup \
  -D /mnt/backup/base/2026-12-01 \
  -F tar -z -X fetch -P -U replicator
```

Voer bij een incident het herstel uit op een gestopte instantie (bij voorkeur eerst op een aparte herstelserver om het resultaat te controleren):

```bash change admin
sudo systemctl stop postgresql
sudo mv /var/lib/postgresql/16/main /var/lib/postgresql/16/main_old
sudo mkdir -p /var/lib/postgresql/16/main
sudo tar -xzf /mnt/backup/base/2026-12-01/base.tar.gz -C /var/lib/postgresql/16/main
sudo chown -R postgres:postgres /var/lib/postgresql/16/main
sudo chmod 700 /var/lib/postgresql/16/main
```

Stel het hersteltijdstip in via `postgresql.auto.conf`, maak `recovery.signal` aan en start PostgreSQL:

```bash change admin
sudo -u postgres tee -a /var/lib/postgresql/16/main/postgresql.auto.conf <<'EOF'
restore_command = 'cp /mnt/backup/wal/%f %p'
recovery_target_time = '2026-12-02 10:14:30+01'
recovery_target_action = 'promote'
EOF

sudo -u postgres touch /var/lib/postgresql/16/main/recovery.signal
sudo systemctl start postgresql
```

## Voorbeeld

Loguitvoer tijdens een geslaagde PITR op `SRV-PG01.contoso.local` (`10.20.10.5`) na een foutieve tabelverwijdering om `10:15:00`:

```text output
2026-12-02 10:28:11.104 CET [4112] LOG:  starting point-in-time recovery to 2026-12-02 10:14:30+01
2026-12-02 10:28:11.219 CET [4112] LOG:  restored log file "00000001000000000000004A" from archive
2026-12-02 10:28:11.482 CET [4112] LOG:  restored log file "00000001000000000000004B" from archive
2026-12-02 10:28:11.905 CET [4112] LOG:  recovery stopping before commit of transaction 98421, time 2026-12-02 10:15:01.312+01
2026-12-02 10:28:11.912 CET [4112] LOG:  selected new timeline ID: 2
2026-12-02 10:28:12.044 CET [4112] LOG:  database system is ready to accept connections
```

## Veelvoorkomende fouten

- De oorspronkelijke datadirectory direct weggooien met `rm -rf`; bewaar altijd een kopie (zoals `main_old`) zolang de nieuwste, nog niet gearchiveerde WAL-segmenten daarin kunnen staan.
- WAL-bestanden opslaan op dezelfde schijf als `/var/lib/postgresql`; bij een schijfstoring verlies je dan zowel de database als het herstelarchief.
- Een fout in `archive_command` niet monitoren, waardoor niet-gearchiveerde WAL-bestanden zich ophopen in `pg_wal` tot de schijf volloopt.
- De tijdzone weglaten in `recovery_target_time`, waardoor het herstel een uur te vroeg of te laat stopt (UTC versus CET/CEST).

## Controle achteraf

Controleer na het starten of de instantie niet meer in recovery-modus staat, of de verloren tabel weer aanwezig is en of de archivering weer foutloos draait:

```sql safe
SELECT pg_is_in_recovery();
SELECT archived_count, failed_count, last_archived_wal, last_failed_wal
FROM pg_stat_archiver;
```
---
id: mysql-mariadb-utf8mb4-migratie-tekenset
title: MySQL en MariaDB migreren naar utf8mb4 tekenset en collatie
category: applicaties-databases
subcategory: MySQL / MariaDB
description: Legt uit waarom je oude utf8- of latin1-databases omzet naar utf8mb4 en hoe je server, tabellen en clients veilig migreert.
kind: procedure
platform: MySQL 8 / MariaDB 10+
difficulty: gemiddeld
tech: [MySQL, MariaDB, SQL, UTF-8]
tags: [mysql, mariadb, utf8mb4, utf8mb3, collation, charset, tekenset, migratie, emoji, mojibake]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [mysql-mariadb-installatie-beheer-cli, sql-transacties-indexen, odbc-jdbc-connection-strings-beheer, postgresql-psql-basis]
status: practice
errorcodes: []
source: MySQL Reference Manual - Character Sets and Collations | https://dev.mysql.com/doc/refman/8.0/en/charset-unicode-utf8mb4.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer applicaties fouten geven bij het opslaan van emoji of speciale Unicode-tekens (`Incorrect string value`), of wanneer een oudere MySQL- of MariaDB-omgeving nog op `latin1` of `utf8` (`utf8mb3`) draait. In MySQL en MariaDB ondersteunt `utf8` historisch gezien maximaal 3 bytes per teken; pas met `utf8mb4` krijg je volledige 4-byte UTF-8-ondersteuning.

> [!VERIFIEER] MySQL 8.0 gebruikt standaard `utf8mb4_0900_ai_ci`, terwijl MariaDB deze collatie pas vanaf recente versies (of via `utf8mb4_uca1400_ai_ci` / `utf8mb4_unicode_ci`) ondersteunt. Stem de exacte collatie altijd af op jouw databaseversie en replicatiepartners.

## Vergelijking van veelgebruikte tekensets en collaties

| Tekenset / collatie | Max. bytes per teken | Kenmerken en gebruik |
| :--- | :--- | :--- |
| `latin1` | 1 byte | Verouderd West-Europees; ondersteunt geen euroteken-varianten uit andere schriften of emoji. |
| `utf8` (`utf8mb3`) | 3 bytes | Onvolledige UTF-8; faalt op 4-byte tekens (emoji, bepaalde wiskundige en Aziatische tekens). |
| `utf8mb4` + `utf8mb4_unicode_ci` | 4 bytes | Volledige UTF-8 met brede compatibiliteit tussen oudere MySQL- en MariaDB-versies. |
| `utf8mb4` + `utf8mb4_0900_ai_ci` | 4 bytes | Moderne standaard in MySQL 8.0+ (Unicode 9.0, accent- en hoofdletterongevoelig). |
| `utf8mb4` + `utf8mb4_uca1400_ai_ci` | 4 bytes | Moderne standaard in recente MariaDB-releases (Unicode 14.0). |

## Configuratie en conversie uitvoeren

Maak eerst altijd een volledige back-up met `mysqldump` of `mariadb-dump` en inventariseer daarna welke databases en tabellen nog afwijken:

```sql safe
SELECT SCHEMA_NAME, DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME
FROM information_schema.SCHEMATA
WHERE SCHEMA_NAME NOT IN ('mysql', 'information_schema', 'performance_schema', 'sys');

SELECT TABLE_SCHEMA, TABLE_NAME, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'webshop_prod';
```

Stel de standaardtekenset voor nieuwe objecten en verbindingen in via het configuratiebestand (bijvoorbeeld `/etc/mysql/mysql.conf.d/mysqld.cnf` of `/etc/mysql/mariadb.conf.d/50-server.cnf`):

```ini change
[client]
default-character-set = utf8mb4

[mysqld]
character-set-server = utf8mb4
collation-server = utf8mb4_unicode_ci
```

Zet vervolgens de bestaande database en elke tabel om (pas de tabelnamen aan op jouw schema):

```sql change
ALTER DATABASE webshop_prod
  CHARACTER SET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

ALTER TABLE webshop_prod.klanten
  CONVERT TO CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

ALTER TABLE webshop_prod.bestellingen
  CONVERT TO CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Zorg daarna dat de applicatie in zijn connection string expliciet `charset=utf8mb4` gebruikt (bijvoorbeeld in PDO, JDBC of ODBC).

## Voorbeeld

Uitvoer op `SRV-MDB01.contoso.local` (`10.20.10.6`) voor en na de conversie van de tabel `klanten`:

```text output
MariaDB [webshop_prod]> SHOW VARIABLES LIKE 'character_set_%';
+--------------------------+----------------------------+
| Variable_name            | Value                      |
+--------------------------+----------------------------+
| character_set_client     | utf8mb4                    |
| character_set_connection | utf8mb4                    |
| character_set_database   | utf8mb4                    |
| character_set_results    | utf8mb4                    |
| character_set_server     | utf8mb4                    |
+--------------------------+----------------------------+

MariaDB [webshop_prod]> SELECT TABLE_NAME, TABLE_COLLATION
    -> FROM information_schema.TABLES WHERE TABLE_SCHEMA = 'webshop_prod';
+--------------+--------------------+
| TABLE_NAME   | TABLE_COLLATION    |
+--------------+--------------------+
| bestellingen | utf8mb4_unicode_ci |
| klanten      | utf8mb4_unicode_ci |
+--------------+--------------------+
```

## Veelvoorkomende fouten

- Alleen `ALTER DATABASE` uitvoeren en denken dat bestaande tabellen mee veranderen; dit wijzigt uitsluitend de standaard voor nieuw aangemaakte tabellen.
- Tegen indexlimieten aanlopen (`Specified key was too long`) op oudere InnoDB-instellingen met `VARCHAR(255)`-indexen, omdat 4 bytes per teken meer indexruimte vergen dan 3 bytes.
- De tekenset in de applicatie-driver niet bijwerken, waardoor geldige UTF-8-data dubbel ge-encodeerd wordt opgeslagen (mojibake zoals `Ã©` in plaats van `é`).
- `CONVERT TO CHARACTER SET` tijdens kantooruren draaien op een grote tabel met miljoenen rijen, waardoor de tabel tijdelijk wordt herbouwd en schrijfacties blokkeren.

## Controle achteraf

Controleer op kolomniveau of er geen individuele kolommen meer op `latin1` of `utf8mb3` zijn achtergebleven en test een schrijfactie met een 4-byte teken:

```sql safe
SELECT TABLE_NAME, COLUMN_NAME, CHARACTER_SET_NAME, COLLATION_NAME
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'webshop_prod'
  AND CHARACTER_SET_NAME IS NOT NULL
  AND CHARACTER_SET_NAME <> 'utf8mb4';
```
---
id: sql-server-always-on-listener-subnet-failover
title: SQL Server Always On Availability Group listener en MultiSubnetFailover
category: applicaties-databases
subcategory: SQL Server
description: Legt uit hoe een Always On Availability Group listener werkt over meerdere subnets en hoe je snelle client-failover afdwingt.
kind: reference
platform: Windows Server 2022/2025 / SQL Server
difficulty: gevorderd
tech: [SQL Server, Always On AG, Windows Failover Clustering, DNS]
tags: [sql-server, always-on, availability-group, listener, multisubnetfailover, wsfc, failover, high-availability, dns-ttl, connection-string]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W3]
related: [database-replicatie-ha-concept, sqlcmd-sql-server-beheer, odbc-jdbc-connection-strings-beheer, sql-server-profiler-vs-extended-events-basis]
status: practice
errorcodes: []
source: Microsoft Learn - Availability Group Listeners and Client Connectivity | https://learn.microsoft.com/en-us/sql/database-engine/availability-groups/windows/listeners-client-connectivity-application-failover | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentie wanneer je een SQL Server Always On Availability Group (AG) beheert over twee datacenters of VLAN-subnets en wilt voorkomen dat applicaties na een failover lange time-outs ervaren. Een AG-listener biedt een virtuele DNS-naam (VNN) zodat applicaties nooit rechtstreeks aan een individuele SQL-servernaam gekoppeld hoeven te zijn.

> [!VERIFIEER] De exacte naam van het connection-string-kenmerk verschilt per driver: `MultiSubnetFailover=True` geldt voor .NET (`Microsoft.Data.SqlClient`), ODBC Driver for SQL Server en JDBC (`multiSubnetFailover=true`). Controleer altijd of oudere legacy-drivers deze optie ondersteunen voordat je op multi-subnet vertrouwt.

## Listener- en clientinstellingen bij multi-subnet

| Instelling | Aanbevolen waarde | Effect bij failover tussen subnets |
| :--- | :--- | :--- |
| `MultiSubnetFailover` (client) | `True` | Client probeert alle DNS-IP-adressen parallel en verbindt direct met de actieve primary. |
| `RegisterAllProvidersIP` (WSFC) | `1` (standaard) | Registreert alle listener-IP-adressen tegelijk in DNS (noodzakelijk voor parallelle clientpogingen). |
| `RegisterAllProvidersIP` (legacy-workaround) | `0` | Alleen gebruiken als legacy-clients geen `MultiSubnetFailover` ondersteunen; vereist lage DNS TTL. |
| `HostRecordTTL` (WSFC) | `300` (of `60` bij legacy) | Aantal seconden dat DNS-clients het listener-record cachen. |
| `ApplicationIntent` (client) | `ReadOnly` of `ReadWrite` | Stuurt rapportagequeries via read-only routing naar een leesbare secondary replica. |

## Listener controleren en clientparameters instellen

Controleer in SQL Server de actuele status van de Availability Group, de listenernaam en de bijbehorende IP-adressen per subnet:

```sql safe
SELECT ag.name AS ag_naam,
       l.dns_name AS listener_dns,
       l.port,
       lip.ip_address,
       lip.ip_subnet_mask,
       lip.state_desc
FROM sys.availability_groups AS ag
JOIN sys.availability_group_listeners AS l
  ON ag.group_id = l.group_id
JOIN sys.availability_group_listener_ip_addresses AS lip
  ON l.listener_id = lip.listener_id;
```

Configureer in applicaties altijd de listener-DNS-naam in combinatie met `MultiSubnetFailover=True`:

```text safe
Server=tcp:ag-erp.contoso.local,1433;Database=ERP_Prod;Encrypt=True;TrustServerCertificate=False;MultiSubnetFailover=True;
```

Moet je een legacy-applicatie bedienen die `MultiSubnetFailover` niet kent, pas dan alleen na overleg de clusterparameters van de Network Name-resource aan en verlaag de TTL:

```powershell change admin
$res = Get-ClusterResource | Where-Object { $_.ResourceType -eq "Network Name" -and $_.Name -like "*ag-erp*" }
$res | Set-ClusterParameter -Name RegisterAllProvidersIP -Value 0
$res | Set-ClusterParameter -Name HostRecordTTL -Value 60
Stop-ClusterResource $res
Start-ClusterResource $res
```

## Voorbeeld

Verificatie van de listener `ag-erp.contoso.local` tussen `SRV-SQL01` (subnet `10.20.10.0/24`) en `SRV-SQL02` (subnet `10.20.20.0/24`):

```text output
ag_naam      listener_dns          port  ip_address   ip_subnet_mask  state_desc
------------ --------------------- ----- ------------ --------------- ----------
AG-ERP-PROD  ag-erp.contoso.local  1433  10.20.10.50  255.255.255.0   ONLINE
AG-ERP-PROD  ag-erp.contoso.local  1433  10.20.20.50  255.255.255.0   OFFLINE

PS C:\> Resolve-DnsName ag-erp.contoso.local
Name                  Type  TTL   IPAddress
----                  ----  ---   ---------
ag-erp.contoso.local  A     1200  10.20.10.50
ag-erp.contoso.local  A     1200  10.20.20.50
```

Omdat beide A-records in DNS staan (`RegisterAllProvidersIP = 1`), verbindt een client met `MultiSubnetFailover=True` binnen milliseconden met `10.20.10.50` en schakelt na failover direct door naar `10.20.20.50`.

## Veelvoorkomende fouten

- `MultiSubnetFailover=True` weglaten terwijl `RegisterAllProvidersIP` op `1` staat, waardoor clients sequentieel elk IP-adres proberen en bij 50% van de pogingen een TCP-time-out van 21 seconden oplopen.
- Applicaties rechtstreeks verbinden met `SRV-SQL01.contoso.local` in plaats van de listenernaam, zodat de applicatie na een failover op een read-only of onbereikbare node blijft hangen.
- Vergeten om het Service Principal Name (SPN) voor `MSSQLSvc/ag-erp.contoso.local:1433` te registreren, wat Kerberos-authenticatie doet terugvallen op NTLM of foutmeldingen geeft.
- Firewallpoort `1433` of endpointpoort `5022` niet symmetrisch openzetten tussen beide subnets en de applicatieservers.

## Controle achteraf

Test zowel DNS-resolutie als de actieve TCP-verbinding naar de listener vanaf een applicatieserver (en herhaal de test na een geplande failover):

```powershell safe
Resolve-DnsName -Name ag-erp.contoso.local
Test-NetConnection -ComputerName ag-erp.contoso.local -Port 1433
Get-ClusterResource | Where-Object { $_.Name -like "*ag-erp*" } | Get-ClusterParameter RegisterAllProvidersIP, HostRecordTTL
```
---
id: sql-server-profiler-vs-extended-events-basis
title: SQL Server Profiler versus Extended Events (XE) voor query-analyse
category: applicaties-databases
subcategory: SQL Server
description: Vergelijkt SQL Server Profiler met Extended Events en laat zien hoe je een lichtgewicht XE-sessie opzet om trage queries te vangen.
kind: concept
platform: Windows Server 2022/2025 / SQL Server
difficulty: gemiddeld
tech: [SQL Server, Extended Events, T-SQL, SSMS]
tags: [sql-server, extended-events, xevents, sql-profiler, tracing, trage-queries, performance-monitoring, ring-buffer, event-file, troubleshooting]
wp: [B1-K3-W1, B1-K3-W2, P2-K2-W1]
related: [sql-explain-query-performance, sqlcmd-sql-server-beheer, sql-transacties-indexen, sql-server-always-on-listener-subnet-failover]
status: general
errorcodes: []
source: Microsoft Learn - Extended Events Overview | https://learn.microsoft.com/en-us/sql/relational-databases/extended-events/extended-events | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding wanneer je wilt achterhalen welke queries, stored procedures of fouten een SQL Server-instantie belasten. Veel oudere documentatie verwijst nog naar SQL Server Profiler, maar Microsoft heeft SQL Trace / Profiler uitgefaseerd voor de Database Engine: Extended Events (XE) is de moderne, veel lichtere opvolger die je veilig op productieservers kunt inzetten.

> [!VERIFIEER] In Azure SQL Database en moderne Linux-installaties van SQL Server is SQL Server Profiler niet of beperkt ondersteund; Extended Events (en Query Store) zijn daar de aangewezen methode. Controleer altijd welke maximale bestandsgrootte op de doelschijf beschikbaar is voordat je een `event_file`-target activeert.

## Vergelijking Profiler en Extended Events

| Eigenschap | SQL Server Profiler (SQL Trace) | Extended Events (XE) |
| :--- | :--- | :--- |
| Performance-overhead | Hoog; kan op drukke servers zelf CPU- en I/O-problemen veroorzaken. | Zeer laag; asynchrone verwerking in de engine. |
| Status bij Microsoft | Uitgefaseerd (deprecated) voor de Database Engine. | Actieve standaard en doorlopend uitgebreid. |
| Filtering | Beperkte filteropties; veel gebeurtenissen worden eerst verzameld en pas later gefilterd. | Krachtige predicates die direct aan de bron filteren (bijvoorbeeld `duration > 2000000`). |
| Opslagdoelen (targets) | Tracebestand of tabel. | `event_file`, `ring_buffer`, `histogram`, `event_counter` en meer. |
| Automatisering | Lastig te scripten; vaak handmatig via GUI gestart. | Volledig definieerbaar in T-SQL en zichtbaar in SSMS onder `Management` -> `Extended Events`. |

## Basis XE-sessie aanmaken voor trage queries

Maak een gerichte XE-sessie aan die uitsluitend voltooide batches en RPC-aanroepen vastlegt die langer dan 2 seconden (`2000000` microseconden) duren in database `ERP_Prod`:

```sql change
CREATE EVENT SESSION [Track_Trage_Queries] ON SERVER
ADD EVENT sqlserver.sql_batch_completed (
    ACTION (sqlserver.client_app_name, sqlserver.database_name, sqlserver.username)
    WHERE (duration > 2000000 AND sqlserver.database_name = N'ERP_Prod')
),
ADD EVENT sqlserver.rpc_completed (
    ACTION (sqlserver.client_app_name, sqlserver.database_name, sqlserver.username)
    WHERE (duration > 2000000 AND sqlserver.database_name = N'ERP_Prod')
)
ADD TARGET package0.event_file (
    SET filename = N'D:\SQLTrace\Track_Trage_Queries.xel',
        max_file_size = 50,
        max_rollover_files = 4
)
WITH (STARTUP_STATE = OFF);
GO

ALTER EVENT SESSION [Track_Trage_Queries] ON SERVER STATE = START;
```

Lees daarna de verzamelde gebeurtenissen rechtstreeks met T-SQL uit (of open het `.xel`-bestand in SSMS):

```sql safe
SELECT TOP (20)
       event_data.value('(event/@timestamp)[1]', 'datetime2') AS tijdstip,
       event_data.value('(event/data[@name="duration"]/value)[1]', 'bigint') / 1000 AS duur_ms,
       event_data.value('(event/action[@name="username"]/value)[1]', 'nvarchar(128)') AS gebruiker,
       event_data.value('(event/data[@name="batch_text"]/value)[1]', 'nvarchar(max)') AS query_tekst
FROM (
    SELECT CAST(event_data AS XML) AS event_data
    FROM sys.fn_xe_file_target_read_file(N'D:\SQLTrace\Track_Trage_Queries*.xel', NULL, NULL, NULL)
) AS x
ORDER BY duur_ms DESC;
```

## Voorbeeld

Resultaat van een XE-meting op `SRV-SQL01.contoso.local` (`10.20.10.50`) nadat gebruikers traagheid meldden bij het openen van de factuuroverzichten:

```text output
tijdstip                    duur_ms  gebruiker            query_tekst
--------------------------  -------  -------------------  -------------------------------------------------------
2026-12-02 11:12:04.412     4820     CONTOSO\svc_erp      SELECT * FROM dbo.Facturen WHERE Status = 'Open' ...
2026-12-02 11:14:19.887     3195     CONTOSO\svc_report   EXEC dbo.usp_Maandrapport @Jaar = 2026, @Maand = 11
2026-12-02 11:16:41.003     2410     CONTOSO\svc_erp      SELECT * FROM dbo.Facturen WHERE Status = 'Open' ...
```

Met deze exacte querytekst kun je vervolgens het uitvoeringsplan analyseren en een ontbrekende index op `dbo.Facturen(Status)` beoordelen.

## Veelvoorkomende fouten

- Een SQL Server Profiler-GUI open laten op een druk productiesysteem zonder strenge filters, waardoor netwerkverkeer naar het beheerwerkstation de SQL Server vertraagt.
- In een XE-predicate vergeten dat `duration` in microseconden wordt gemeten (dus `2000000` is 2 seconden, niet `2000`).
- Geen `max_file_size` en `max_rollover_files` instellen op het `event_file`-target, waardoor tracebestanden de log- of dataschijf kunnen vullen.
- Een tijdelijke troubleshooting-sessie vergeten te stoppen nadat de oorzaak is gevonden.

## Controle achteraf

Controleer welke Extended Events-sessies actief zijn en stop de tijdelijke sessie zodra de analyse klaar is:

```sql safe
SELECT name, create_time
FROM sys.dm_xe_sessions
ORDER BY name;
```

```sql change
ALTER EVENT SESSION [Track_Trage_Queries] ON SERVER STATE = STOP;
```
