---
id: wsrv-wsus-downstream-replica-autonomous
title: WSUS hiërarchie ontwerpen: Downstream Replica Mode versus Autonomous Mode
category: windows-server
subcategory: WSUS & Updatebeheer
description: Ontwerp en configureer een gelaagde WSUS-architectuur met downstream servers in Replica Mode of Autonomous Mode.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, WSUS, PowerShell, IIS]
tags: [wsus, downstream, upstream, replica mode, autonomous mode, updatebeheer, synchronisatie, wan-optimalisatie, powershell, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [wsus-installeren-configureren, wsus-groepen-goedkeuringen-gpo, windows-server-wsus-ssl-https-configureren-beheer, wsrv-wsus-client-targeting-registry-gpo]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In organisaties met meerdere nevenvestigingen, gesegmenteerde netwerken of beperkte WAN-bandbreedte is een enkele centrale WSUS-server vaak niet toereikend. Door een hiërarchie te bouwen met een centrale upstream server en één of meer lokale downstream servers download je updates slechts één keer over de WAN-verbinding, waarna clients lokaal patchen over het LAN.

Bij het inrichten van een downstream WSUS-server kies je tussen twee bedrijfsmodi: **Replica Mode** (centraal beheer) en **Autonomous Mode** (decentraal beheer). Deze keuze bepaalt waar computergroepen worden aangemaakt, wie updates goedkeurt en hoe de rapportage naar de upstream server terugvloeit.

| Kenmerk | Replica Mode | Autonomous Mode |
| --- | --- | --- |
| Beheermodel | Centraal vanaf de upstream server | Lokaal op elke downstream server |
| Goedkeuringen & computergroepen | Overgenomen van upstream (alleen-lezen op downstream) | Zelfstandig beheerd op de downstream server |
| Taal- en productselectie | Identiek aan upstream (eventueel subset van talen) | Zelfstandig te kiezen (binnen upstream-aanbod) |
| Statusrapportage (Rollup) | Rapporten worden samengevoegd op upstream | Alleen samenvatting (optioneel); detail lokaal |
| Typisch scenario | Nevenvestigingen zonder lokaal IT-beheer | Autonome divisies of losse beheerafdelingen |

Kies voor Replica Mode wanneer je één uniform patchbeleid voor het hele bedrijf wilt afdwingen met minimale beheerlast. Kies alleen voor Autonomous Mode wanneer lokale beheerders daadwerkelijk eigen goedkeuringsschema's, onderhoudsvensters of afwijkende computergroepen nodig hebben.

## Stappenplan

Controleer eerst op de downstream server (`SRV-WSUS02`) de huidige WSUS-configuratie en test of de upstream server (`SRV-WSUS01`) bereikbaar is over HTTPS-poort `8531`.

```powershell safe
Import-Module UpdateServices
Test-NetConnection -ComputerName "SRV-WSUS01.contoso.local" -Port 8531

$wsus = Get-WsusServer
$wsus.GetConfiguration() | Select-Object SyncFromMicrosoftUpdate, UpstreamWsusServerName, UpstreamWsusServerPortNumber, UpstreamWsusServerUseSsl, IsReplicaServer
```

Configureer de downstream server vervolgens via PowerShell om te synchroniseren vanaf de upstream server en schakel Replica Mode in. Voor Autonomous Mode zet je `IsReplicaServer` op `$false`.

```powershell change admin
Import-Module UpdateServices
$wsus = Get-WsusServer

# Upstream-bron instellen via HTTPS op poort 8531
Set-WsusServerSynchronization -UssServerName "SRV-WSUS01.contoso.local" -PortNumber 8531 -UseSsl

# Replica Mode activeren en opslaan
$config = $wsus.GetConfiguration()
$config.IsReplicaServer = $true
$config.Save()

# Eerste synchronisatie starten om metadata en groepen op te halen
$subscription = $wsus.GetSubscription()
$subscription.StartSynchronization()
```

Stel op de upstream server (`SRV-WSUS01`) indien gewenst in dat statusrapporten van downstream servers worden samengevoegd, zodat je vanuit één console het volledige patchoverzicht ziet.

```powershell change admin
$upstream = Get-WsusServer -Name "SRV-WSUS01.contoso.local" -PortNumber 8531 -UseSsl
$upConfig = $upstream.GetConfiguration()
$upConfig.RollupStatus = $true
$upConfig.Save()
```

## Voorbeeld

Onderstaande uitvoer toont de configuratiecontrole en de status van de initiële synchronisatie op downstream server `SRV-WSUS02.contoso.local`.

```text output
PS C:\> $wsus.GetConfiguration() | Select-Object SyncFromMicrosoftUpdate, UpstreamWsusServerName, UpstreamWsusServerPortNumber, UpstreamWsusServerUseSsl, IsReplicaServer

SyncFromMicrosoftUpdate      : False
UpstreamWsusServerName       : SRV-WSUS01.contoso.local
UpstreamWsusServerPortNumber : 8531
UpstreamWsusServerUseSsl     : True
IsReplicaServer              : True

PS C:\> $wsus.GetSubscription().GetLastSynchronizationInfo() | Select-Object StartTime, EndTime, Result, Error

StartTime : 9-12-2026 09:14:02
EndTime   : 9-12-2026 09:19:47
Result    : Succeeded
Error     : NotApplicable
```

## Veelvoorkomende fouten

- **SSL-certificaat niet vertrouwd op downstream server:** Wanneer de upstream server een intern PKI-certificaat op poort `8531` gebruikt dat niet in `Trusted Root Certification Authorities` van de downstream server staat, mislukt de synchronisatie met `WebException`. Importeer het root-CA-certificaat of rol dit uit via GPO.
- **Taalselectie breder dan op upstream:** Een downstream server kan alleen talen synchroniseren die op de upstream server zijn geselecteerd. Controleer de taalinstellingen wanneer bepaalde updates ontbreken.
- **Onverwachte goedkeuringsblokkade in Replica Mode:** Beheerders proberen lokaal op een replica-server updates goed te keuren en zien dat alle acties uitgegrijsd zijn. Dit is bewust gedrag; wijzigingen mogen uitsluitend op de upstream server plaatsvinden.
- **Geen firewalltoegang op poort 8530/8531:** Alleen poort `8531` (HTTPS) of `8530` (HTTP) is nodig van downstream naar upstream; SQL-poort `1433` hoeft niet over de WAN te worden geopend.

## Controle achteraf

Verifieer op zowel de downstream server als de upstream server dat de synchronisatie zonder fouten is afgerond en dat de downstream server zichtbaar is in de hiërarchie.

```powershell safe
$wsus = Get-WsusServer
$wsus.GetSubscription().GetLastSynchronizationInfo() | Format-List Result, StartTime, EndTime, ErrorText
$wsus.GetDownstreamServers() | Select-Object FullDomainName, LastSyncTime, IsReplica
```

Controleer in de uitvoer dat `Result` op `Succeeded` staat op de downstream server, en dat op de upstream server `GetDownstreamServers()` de FQDN van `SRV-WSUS02.contoso.local` met `IsReplica : True` en een recente `LastSyncTime` toont.
---
id: wsrv-wsus-wid-naar-sql-migreren
title: WSUS-database (SUSDB) migreren van Windows Internal Database (WID) naar SQL Server
category: windows-server
subcategory: WSUS & Updatebeheer
description: Migreer de WSUS-database SUSDB betrouwbaar van Windows Internal Database (WID) naar een volwaardige SQL Server-instantie.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, WSUS, SQL Server, PowerShell]
tags: [wsus, susdb, wid, windows internal database, sql server, migratie, wsusutil, sqlcmd, database, windows server]
wp: [B1-K2-W2, P2-K1-W2]
related: [wsus-installeren-configureren, wsrv-wsus-database-reindexing-prestaties, windows-server-wsus-opschonen-server-cleanup-wizard]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard installeert WSUS zijn database (`SUSDB`) op de Windows Internal Database (WID). Hoewel WID geen aparte SQL-licentie vereist, kent het duidelijke beperkingen: er is geen SQL Server Agent voor geplande onderhoudstaken, geen remote beheer via TCP/IP en geen mogelijkheid tot clustering of hoge beschikbaarheid. Bij grotere omgevingen (meer dan enkele duizenden clients) loopt WID bovendien sneller tegen geheugen- en prestatielimieten aan.

Door `SUSDB` te migreren naar een volwaardige SQL Server-instantie (lokaal of op een centrale databaseserver) krijg je toegang tot geautomatiseerde back-ups, indexonderhoud via SQL Agent, prestatiebewaking en betere schaalbaarheid. De migratie verloopt zonder verlies van goedkeuringen, computergroepen of rapportagehistorie door een back-up/restore van `SUSDB` te combineren met `wsusutil.exe postinstall`.

| Component | WID (voor migratie) | SQL Server (na migratie) |
| --- | --- | --- |
| Verbindingspad | `\\.\pipe\MICROSOFT##WID\tsql\query` | `SRV-SQL01.contoso.local` (of `SRV-SQL01\WSUS`) |
| Beheer op afstand | Niet ondersteund (alleen lokaal) | Volledig ondersteund via SSMS / TCP 1433 |
| Onderhoudsautomatisering | Handmatig of via Task Scheduler + `sqlcmd` | Native SQL Server Agent Jobs |
| Hoge beschikbaarheid | Niet ondersteund | Ondersteunt Always On / FCI |

## Stappenplan

Controleer eerst op de WSUS-server (`SRV-WSUS01`) de huidige databaseverbinding in het register en verifieer dat `sqlcmd` beschikbaar is.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Update Services\Server\Setup" |
    Select-Object SqlServerName, SqlDatabaseName, ContentDir
Get-Command sqlcmd -ErrorAction SilentlyContinue
```

Stop de WSUS- en IIS-services zodat er geen schrijfacties meer op `SUSDB` plaatsvinden, en maak een volledige back-up van `SUSDB` vanuit WID.

```powershell change admin
Stop-Service -Name WsusService, W3SVC -Force

New-Item -Path "D:\SQLBackup" -ItemType Directory -Force | Out-Null
sqlcmd -S "\\.\pipe\MICROSOFT##WID\tsql\query" -E -Q "BACKUP DATABASE [SUSDB] TO DISK = N'D:\SQLBackup\SUSDB_Migratie.bak' WITH COMPRESSION, INIT, STATS = 10;"
```

Kopieer het bestand `SUSDB_Migratie.bak` naar de doel-SQL Server (`SRV-SQL01`) en herstel de database daar. Zorg dat het computeraccount van de WSUS-server (`CONTOSO\SRV-WSUS01$`) de rol `webService` in `SUSDB` en een geldige SQL-login bezit.

```powershell change admin
# Uitvoeren richting de doel-SQL Server (vervang paden naar de lokale schijven op SRV-SQL01)
sqlcmd -S "SRV-SQL01.contoso.local" -E -Q "RESTORE DATABASE [SUSDB] FROM DISK = N'E:\Backups\SUSDB_Migratie.bak' WITH MOVE 'SUSDB' TO 'E:\SQLData\SUSDB.mdf', MOVE 'SUSDB_log' TO 'F:\SQLLogs\SUSDB_log.ldf', RECOVERY, STATS = 10;"

sqlcmd -S "SRV-SQL01.contoso.local" -E -Q "IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'CONTOSO\SRV-WSUS01$') CREATE LOGIN [CONTOSO\SRV-WSUS01$] FROM WINDOWS; USE [SUSDB]; IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'CONTOSO\SRV-WSUS01$') CREATE USER [CONTOSO\SRV-WSUS01$] FOR LOGIN [CONTOSO\SRV-WSUS01$]; ALTER ROLE [webService] ADD MEMBER [CONTOSO\SRV-WSUS01$];"
```

Werk op `SRV-WSUS01` de registerverwijzing bij en voer `wsusutil.exe postinstall` uit met de nieuwe SQL-instantie en de bestaande contentmap. Start daarna IIS en WSUS weer op.

```powershell change admin
Set-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Update Services\Server\Setup" `
    -Name "SqlServerName" -Value "SRV-SQL01.contoso.local"

& "C:\Program Files\Update Services\Tools\wsusutil.exe" postinstall `
    SQL_INSTANCE_NAME="SRV-SQL01.contoso.local" `
    CONTENT_DIR="D:\WSUS"

Start-Service -Name W3SVC, WsusService
```

## Voorbeeld

Onderstaande uitvoer laat het bijwerken van het register en de succesvolle `wsusutil.exe postinstall`-afronding op `SRV-WSUS01` zien.

```text output
PS C:\> & "C:\Program Files\Update Services\Tools\wsusutil.exe" postinstall SQL_INSTANCE_NAME="SRV-SQL01.contoso.local" CONTENT_DIR="D:\WSUS"
Log file is located at C:\Users\admin\AppData\Local\Temp\tmp8B2A.tmp
Post install is starting
Post install has successfully completed

PS C:\> Get-Service WsusService, W3SVC | Select-Object Name, Status

Name        Status
----        ------
WsusService Running
W3SVC       Running
```

## Veelvoorkomende fouten

- **Toegang geweigerd op WID-pipe:** `sqlcmd` moet vanaf een verhoogde (Run as Administrator) PowerShell-sessie worden uitgevoerd om verbinding te maken met `\\.\pipe\MICROSOFT##WID\tsql\query`.
- **Vergeten computeraccount op remote SQL Server:** Wanneer `SRV-WSUS01` een remote SQL Server benadert, draait de WSUS-app-pool standaard onder `NETWORK SERVICE`, wat over het netwerk authenticeert als `CONTOSO\SRV-WSUS01$`. Zonder SQL-login en lidmaatschap van de `webService`-rol start WSUS niet.
- **WID-service blijft actief na migratie:** Na een geslaagde controle kun je de feature `Windows-Internal-Database` pas verwijderen of de service `MSSQL$MICROSOFT##WID` uitschakelen nadat je zeker weet dat geen andere rol (zoals AD FS of IPAM) WID nog gebruikt.
- **Oude SQL-rechten of verkeerde `CONTENT_DIR`:** Geef bij `postinstall` exact het bestaande `ContentDir`-pad op zodat WSUS geen nieuwe lege updatemap aanmaakt.

## Controle achteraf

Verifieer dat WSUS verbinding maakt met de nieuwe SQL Server, dat de services draaien en dat bestaande computergroepen nog aanwezig zijn.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Update Services\Server\Setup" |
    Select-Object SqlServerName, SqlDatabaseName, ContentDir

Import-Module UpdateServices
$wsus = Get-WsusServer
$wsus.GetComputerTargetGroups() | Select-Object Name, Id
$wsus.GetStatus() | Select-Object ComputerTargetCount, UpdateCount
```

Controleer dat `SqlServerName` naar `SRV-SQL01.contoso.local` wijst en dat `ComputerTargetCount` en `UpdateCount` overeenkomen met de situatie vóór de migratie.
---
id: wsrv-wsus-database-reindexing-prestaties
title: WSUS-prestatieproblemen oplossen door SUSDB-indexen te herbouwen en IIS-limieten aan te passen
category: windows-server
subcategory: WSUS & Updatebeheer
description: Los trage WSUS-consoles, HTTP 503-fouten en database-time-outs op door SUSDB-indexen te onderhouden en de IIS WsusPool te tunen.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, WSUS, IIS, SQL Server, PowerShell]
tags: [wsus, prestaties, reindexing, susdb, iis, wsuspool, http 503, database onderhoud, troubleshooting, windows server]
wp: [B1-K2-W2, P2-K2-W2]
related: [windows-server-wsus-opschonen-server-cleanup-wizard, wsrv-wsus-wid-naar-sql-migreren, wsus-client-reporting-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een WSUS-server die maandenlang zonder onderhoud draait krijgt vaak last van een vastlopende beheerconsole (`Reset Server Node`), clients die fout `0x80244022` (HTTP 503 Service Unavailable) melden en synchronisaties die eindigen in een SQL-time-out. De oorzaak is vrijwel altijd een combinatie van twee factoren: sterk gefragmenteerde indexen in `SUSDB` en de standaard veel te krappe IIS-limieten op de `WsusPool` Application Pool.

De standaard `WsusPool` heeft een `Private Memory Limit` van circa 1,8 GB en een `Queue Length` van 1000. Zodra honderden clients tegelijk scannen terwijl `SUSDB` trage query's uitvoert, bereikt de worker process (`w3wp.exe`) deze geheugenlimiet en recyclet IIS de pool midden in clientverzoeken. Door zowel de database-indexen en statistieken te herbouwen als de IIS-pool correct te dimensioneren, herstel je de stabiliteit structureel.

| Instelling | Standaardwaarde | Aanbevolen waarde | Effect |
| --- | --- | --- | --- |
| `WsusPool` Private Memory Limit | 1843200 KB (~1,8 GB) | `0` (ongelimiteerd) of `4194304` (4 GB) | Voorkomt voortijdige pool-recycles en HTTP 503 |
| `WsusPool` Queue Length | `1000` | `2000` (of `2500` bij >2000 clients) | Vangt piekbelasting na Patch Tuesday op |
| `WsusPool` Regular Time Interval | `1740` minuten | `0` (uitschakelen) | Voorkomt onverwachte onderbreking van client-scans |
| `SUSDB` Indexfragmentatie | Vaak >60% na maanden | `<10%` via periodieke `REBUILD`/`REORGANIZE` | Versnelt client-scans en console-query's drastisch |

## Stappenplan

Controleer eerst de huidige status en instellingen van de `WsusPool` in IIS en bekijk de mate van indexfragmentatie in `SUSDB`. Gebruik voor SQL Server de instantienaam in plaats van de WID-pipe.

```powershell safe
Import-Module WebAdministration
Get-ItemProperty "IIS:\AppPools\WsusPool" | Select-Object Name, state, queueLength
(Get-ItemProperty "IIS:\AppPools\WsusPool" -Name recycling.periodicRestart).privateMemory
(Get-ItemProperty "IIS:\AppPools\WsusPool" -Name recycling.periodicRestart).time

# Top 10 meest gefragmenteerde indexen in SUSDB (WID-voorbeeld)
sqlcmd -S "\\.\pipe\MICROSOFT##WID\tsql\query" -d SUSDB -E -Q "SELECT TOP 10 OBJECT_NAME(ips.object_id) AS Tabel, i.name AS IndexNaam, CAST(ips.avg_fragmentation_in_percent AS DECIMAL(5,2)) AS FragmentatiePct FROM sys.dm_db_index_physical_stats(DB_ID(), NULL, NULL, NULL, 'LIMITED') ips JOIN sys.indexes i ON ips.object_id = i.object_id AND ips.index_id = i.index_id WHERE ips.page_count > 100 ORDER BY ips.avg_fragmentation_in_percent DESC;"
```

Pas daarna de IIS-instellingen van `WsusPool` aan via de `WebAdministration`-module en herstart de Application Pool.

```powershell change admin
Import-Module WebAdministration

Set-ItemProperty "IIS:\AppPools\WsusPool" -Name queueLength -Value 2000
Set-ItemProperty "IIS:\AppPools\WsusPool" -Name recycling.periodicRestart.privateMemory -Value 4194304
Set-ItemProperty "IIS:\AppPools\WsusPool" -Name recycling.periodicRestart.time -Value ([TimeSpan]::Zero)
Set-ItemProperty "IIS:\AppPools\WsusPool" -Name failure.rapidFailProtection -Value $false

Restart-WebAppPool -Name "WsusPool"
```

Herbouw vervolgens alle gefragmenteerde indexen (>30% fragmentatie) in `SUSDB` en werk de SQL-statistieken bij. Plan dit script idealiter maandelijks in buiten kantooruren.

```powershell change admin
$tsql = @"
DECLARE @sql NVARCHAR(MAX) = N'';
SELECT @sql += N'ALTER INDEX ' + QUOTENAME(i.name) + N' ON ' + QUOTENAME(s.name) + N'.' + QUOTENAME(t.name) + N' REBUILD;' + CHAR(13)
FROM sys.dm_db_index_physical_stats(DB_ID(), NULL, NULL, NULL, 'LIMITED') ips
JOIN sys.indexes i ON ips.object_id = i.object_id AND ips.index_id = i.index_id
JOIN sys.tables t ON ips.object_id = t.object_id
JOIN sys.schemas s ON t.schema_id = s.schema_id
WHERE ips.avg_fragmentation_in_percent > 30 AND ips.page_count > 100 AND i.name IS NOT NULL;
EXEC sp_executesql @sql;
EXEC sp_updatestats;
"@

sqlcmd -S "\\.\pipe\MICROSOFT##WID\tsql\query" -d SUSDB -E -Q $tsql
```

## Voorbeeld

Onderstaande uitvoer toont de fragmentatiecontrole vóór onderhoud en de bevestiging van de aangepaste `WsusPool`-waarden op `SRV-WSUS01.contoso.local`.

```text output
Tabel                        IndexNaam                       FragmentatiePct
---------------------------- ------------------------------- ---------------
tbRevisionSupersedesUpdate   PK__tbRevisionSupe__4B7734FF     94.12
tbProperty                   IX_tbProperty_RevisionID        87.45
tbLocalizedPropertyForRev    PK__tbLocalizedPro__3E1D39E1    79.80

PS C:\> Get-WebAppPoolState -Name "WsusPool"

Value
-----
Started

PS C:\> (Get-ItemProperty "IIS:\AppPools\WsusPool" -Name recycling.periodicRestart).privateMemory
4194304
```

## Veelvoorkomende fouten

- **Private Memory Limit op `0` zetten bij krap werkgeheugen:** Als de server slechts 4 GB RAM heeft en je zet de limiet op `0`, kan `w3wp.exe` het besturingssysteem laten swappen. Stel bij beperkt RAM een realistische bovengrens in (bijvoorbeeld 50% van het fysieke geheugen).
- **Alleen re-indexen zonder vervallen updates af te wijzen:** Zonder eerst superseded updates af te wijzen (`Decline`) en de Server Cleanup Wizard te draaien blijft `SUSDB` onnodig groot en raken indexen snel opnieuw gefragmenteerd.
- **Geen `sp_updatestats` uitvoeren:** Alleen indexen herbouwen is niet altijd genoeg als verouderde query-plannen in SQL blijven hangen; `EXEC sp_updatestats` dwingt actuele statistieken af.
- **Verkeerde SQL-instantie opgeven:** Gebruik op een gemigreerde WSUS-server `-S "SRV-SQL01.contoso.local"` in plaats van de WID named pipe.

## Controle achteraf

Controleer na het onderhoud of `WsusPool` actief is, of er geen HTTP 503-meldingen meer in het IIS-logboek verschijnen en of de WSUS-console vlot reageert.

```powershell safe
Import-Module WebAdministration
Get-WebAppPoolState -Name "WsusPool"
Get-ItemProperty "IIS:\AppPools\WsusPool" | Select-Object Name, queueLength

# Controleer recente 503-fouten in het IIS-logboek van de WSUS-site
$logDir = "C:\inetpub\logs\LogFiles\W3SVC2"
if (Test-Path $logDir) {
    Get-ChildItem $logDir -Filter "*.log" | Sort-Object LastWriteTime -Descending | Select-Object -First 1 |
        Select-String -Pattern " 503 " | Select-Object -Last 10
}
```

Controleer in de uitvoer dat `WsusPool` de status `Started` heeft, `queueLength` op `2000` staat en er na de herstart geen nieuwe `503`-regels meer worden gelogd.
---
id: wsrv-wsus-client-targeting-registry-gpo
title: WSUS Client-Side Targeting versus Server-Side Targeting inrichten en verifiëren
category: windows-server
subcategory: WSUS & Updatebeheer
description: Configureer en controleer WSUS Client-Side Targeting via GPO zodat servers en werkstations automatisch in de juiste computergroep belanden.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, WSUS, Group Policy, PowerShell]
tags: [wsus, client-side targeting, server-side targeting, gpo, registry, computergroepen, updatebeheer, powershell, windows server]
wp: [B1-K2-W1, B1-K2-W2]
related: [wsus-groepen-goedkeuringen-gpo, wsus-client-reporting-diagnose, wsrv-wsus-downstream-replica-autonomous]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Om updates gefaseerd uit te rollen (bijvoorbeeld eerst op testservers, een week later op productieservers) verdeel je clients in WSUS over **computergroepen**. WSUS biedt twee methoden om computers aan groepen toe te wijzen: **Server-Side Targeting** (handmatig verslepen in de WSUS-console) en **Client-Side Targeting** (automatische toewijzing via Group Policy of registerwaarden).

In dynamische omgevingen waar regelmatig nieuwe servers of werkstations worden uitgerold is Client-Side Targeting vrijwel altijd de beste keuze. Zodra een nieuwe machine in de juiste Active Directory OU wordt geplaatst, past de gekoppelde GPO automatisch de waarde `TargetGroup` toe en meldt de client zich zonder handmatig beheerwerk in de beoogde WSUS-groep.

| Kenmerk | Server-Side Targeting | Client-Side Targeting |
| --- | --- | --- |
| Groepstoewijzing | Handmatig in WSUS-console of via script | Automatisch via GPO (`Enable client-side targeting`) |
| Nieuwe computers | Belanden in `Unassigned Computers` | Belanden direct in de opgegeven `TargetGroup` |
| Meerdere groepen per client | Mogelijk in de WSUS-console | Mogelijk door groepsnamen met `;` te scheiden |
| Schaalbaarheid | Alleen geschikt voor kleine, statische omgevingen | Ideaal voor middelgrote en grote AD-omgevingen |

## Stappenplan

Controleer eerst op de WSUS-server (`SRV-WSUS01`) welke targeting-modus actief is en welke computergroepen al bestaan.

```powershell safe
Import-Module UpdateServices
$wsus = Get-WsusServer
$wsus.GetConfiguration() | Select-Object TargetingMode
$wsus.GetComputerTargetGroups() | Select-Object Name, Id
```

Schakel Client-Side Targeting in op de WSUS-server en maak de benodigde computergroepen aan als ze nog niet bestaan. De groepsnaam in WSUS moet exact overeenkomen met de naam in de GPO.

```powershell change admin
Import-Module UpdateServices
$wsus = Get-WsusServer

$config = $wsus.GetConfiguration()
$config.TargetingMode = [Microsoft.UpdateServices.Administration.TargetingMode]::Client
$config.Save()

$wsus.CreateComputerTargetGroup("Servers-Test") | Out-Null
$wsus.CreateComputerTargetGroup("Servers-Productie") | Out-Null
```

Configureer vervolgens op een domeincontroller of beheerstation de GPO voor de doel-OU (`WSUS-Servers-Productie`) met `Set-GPRegistryValue`. Hiermee stel je zowel de WSUS-server als Client-Side Targeting direct in.

```powershell change admin
Import-Module GroupPolicy
$gpoNaam = "WSUS-Servers-Productie"
$regPad = "HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate"

Set-GPRegistryValue -Name $gpoNaam -Key $regPad -ValueName "WUServer" -Type String -Value "https://srv-wsus01.contoso.local:8531"
Set-GPRegistryValue -Name $gpoNaam -Key $regPad -ValueName "WUStatusServer" -Type String -Value "https://srv-wsus01.contoso.local:8531"
Set-GPRegistryValue -Name $gpoNaam -Key $regPad -ValueName "TargetGroupEnabled" -Type DWord -Value 1
Set-GPRegistryValue -Name $gpoNaam -Key $regPad -ValueName "TargetGroup" -Type String -Value "Servers-Productie"
```

Forceer op een doelserver (`SRV-APP01`) het bijwerken van Group Policy en laat de Windows Update-client direct rapporteren naar WSUS.

```cmd admin
gpupdate /force
usoclient StartScan
wuauclt /reportnow
```

## Voorbeeld

Onderstaande uitvoer toont de registerverificatie op client `SRV-APP01.contoso.local` en het resultaat op de WSUS-server `SRV-WSUS01`.

```text output
PS C:\> Get-ItemProperty "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate" | Select-Object WUServer, TargetGroupEnabled, TargetGroup

WUServer           : https://srv-wsus01.contoso.local:8531
TargetGroupEnabled : 1
TargetGroup        : Servers-Productie

PS C:\> Get-WsusComputer -NameIncludes "SRV-APP01" | Select-Object FullDomainName, RequestedTargetGroupName, LastReportedStatusTime

FullDomainName           RequestedTargetGroupName LastReportedStatusTime
--------------           ------------------------ ----------------------
SRV-APP01.contoso.local  Servers-Productie        9-12-2026 10:12:31
```

## Veelvoorkomende fouten

- **Typefout in `TargetGroup`:** Als de groepsnaam in de GPO niet exact overeenkomt met een bestaande WSUS-computergroep (bijvoorbeeld een spatie te veel), blijft de computer in `Unassigned Computers` staan. WSUS maakt ontbrekende groepen niet automatisch aan.
- **WSUS staat nog op `Server`-modus:** Wanneer `TargetGroupEnabled = 1` op de client staat maar WSUS nog op `Server`-targeting staat, negeert WSUS de aangevraagde groepsnaam volledig.
- **Conflicterende GPO's:** Als zowel een domeinbrede WSUS-GPO als een OU-specifieke GPO de waarde `TargetGroup` instelt, wint de dichtstbijzijnde GPO tenzij `Enforced` actief is. Controleer dit met `gpresult /h`.
- **Vertraagde groepswissel:** Na het verplaatsen van een server naar een andere OU en `gpupdate /force` wordt de nieuwe groep pas zichtbaar op WSUS nadat de client een nieuwe update-detectie (`usoclient StartScan`) heeft afgerond.

## Controle achteraf

Controleer op de client of het register correct is gevuld en op de WSUS-server of de computer daadwerkelijk lid is van de doelgroep.

```powershell safe
# Op de clientserver
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate" |
    Select-Object WUServer, WUStatusServer, TargetGroupEnabled, TargetGroup

# Op de WSUS-server
Import-Module UpdateServices
$wsus = Get-WsusServer
$groep = $wsus.GetComputerTargetGroups() | Where-Object Name -eq "Servers-Productie"
$groep.GetComputerTargets() | Select-Object FullDomainName, OSDescription, LastSyncTime
```

Controleer in de uitvoer dat `TargetGroupEnabled` op `1` staat op de client en dat `SRV-APP01.contoso.local` wordt vermeld onder `Servers-Productie` met een recente `LastSyncTime`.
---
id: wsrv-wds-boot-install-images-beheren
title: Windows Deployment Services (WDS): Boot Images, Install Images en Image Groups beheren
category: windows-server
subcategory: Deployment & WDS
description: Importeer, organiseer en beheer WDS Boot Images, Install Images en Image Groups gestructureerd met PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, WDS, PowerShell, PXE]
tags: [wds, windows deployment services, boot image, install image, image group, wim, pxe, os deployment, powershell, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [wds-mdt-deployment-concept, windows-server-wds-pxe-boot-troubleshooting, wsrv-wds-multicast-transmissie-uitrol, wsrv-dism-offline-image-drivers-updates]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Deployment Services (WDS) maakt gebruik van twee verschillende typen WIM-bestanden om besturingssystemen via PXE over het netwerk uit te rollen: **Boot Images** en **Install Images**. Het Boot Image (`boot.wim`) start de doelmachine op in Windows PE (WinPE) zodat de netwerkkaart wordt geïnitialiseerd en de installatiewizard contact kan leggen met de WDS-server. Het Install Image (`install.wim`) bevat het daadwerkelijke besturingssysteem dat op de schijf wordt weggeschreven.

Install Images worden in WDS altijd gegroepeerd in **Image Groups**. Een Image Group fungeert niet alleen als logische ordening (bijvoorbeeld apart voor Windows Server 2022, Windows Server 2025 en Windows 11), maar vormt ook de grens voor toegangsrechten (NTFS/WDS-machtigingen) en Single-Instance Storage (`res.rwm`), waardoor identieke bestanden binnen dezelfde groep slechts één keer op schijf worden opgeslagen.

| WDS-onderdeel | Bronbestand | Functie | Belangrijkste PowerShell-cmdlets |
| --- | --- | --- | --- |
| Boot Image | `\sources\boot.wim` | Start WinPE via PXE (x64 / UEFI) | `Import-WdsBootImage`, `Get-WdsBootImage`, `Set-WdsBootImage` |
| Image Group | Map onder `RemoteInstall\Images` | Groepeert Install Images, rechten en deduplicatie | `New-WdsInstallImageGroup`, `Get-WdsInstallImageGroup` |
| Install Image | `\sources\install.wim` | Bevat de specifieke OS-editie(s) | `Import-WdsInstallImage`, `Get-WdsInstallImage`, `Disable-WdsInstallImage` |

## Stappenplan

Koppel eerst de Windows Server-ISO (bijvoorbeeld op station `E:`) en inspecteer welke edities in `install.wim` aanwezig zijn, zodat je exact de juiste `-ImageName` importeert.

```powershell safe
Get-WindowsImage -ImagePath "E:\sources\boot.wim" | Select-Object ImageIndex, ImageName
Get-WindowsImage -ImagePath "E:\sources\install.wim" | Select-Object ImageIndex, ImageName
```

Importeer daarna het Boot Image (meestal Index 2: `Microsoft Windows Setup`) en maak een nieuwe Image Group aan voor de Install Images.

```powershell change admin
Import-Module WDS

# Boot Image importeren en prioriteit instellen
Import-WdsBootImage -Path "E:\sources\boot.wim" `
    -NewImageName "Windows Server 2025 Setup (x64)" `
    -NewDescription "Standaard WinPE Boot Image voor Server 2025" `
    -DisplayOrder 100

# Image Group aanmaken
New-WdsInstallImageGroup -Name "Windows-Server-2025"
```

Importeer vervolgens de gewenste OS-editie uit `install.wim` in de nieuwe Image Group. Door een duidelijke `-NewImageName` mee te geven blijft het keuzemenu tijdens PXE-boot overzichtelijk.

```powershell change admin
Import-WdsInstallImage -Path "E:\sources\install.wim" `
    -ImageGroup "Windows-Server-2025" `
    -ImageName "Windows Server 2025 Standard (Desktop Experience)" `
    -NewImageName "WinSrv2025-Standard-GUI" `
    -NewDescription "Windows Server 2025 Standard met Desktop Experience" `
    -DisplayOrder 100
```

Wil je een verouderd image tijdelijk verbergen voor beheerders zonder het direct te verwijderen, schakel het dan uit in plaats van het te wissen.

```powershell change admin
Disable-WdsInstallImage -ImageGroup "Windows-Server-2025" -ImageName "WinSrv2025-Standard-GUI" -Architecture x64
```

## Voorbeeld

Onderstaande uitvoer toont de geregistreerde Boot Images en Install Images op deploymentserver `SRV-WDS01.contoso.local`.

```text output
PS C:\> Get-WdsBootImage | Select-Object ImageName, Architecture, Status, DisplayOrder

ImageName                       Architecture Status  DisplayOrder
---------                       ------------ ------  ------------
Windows Server 2025 Setup (x64) x64          Enabled 100

PS C:\> Get-WdsInstallImage -ImageGroup "Windows-Server-2025" | Select-Object ImageName, ImageGroup, Architecture, Status

ImageName               ImageGroup          Architecture Status
---------               ----------          ------------ ------
WinSrv2025-Standard-GUI Windows-Server-2025 x64          Enabled
```

## Veelvoorkomende fouten

- **Index 1 van `boot.wim` geïmporteerd in plaats van Index 2:** Index 1 (`Microsoft Windows PE`) bevat geen Windows Setup-wizard. Gebruik voor standaard WDS-uitrol altijd Index 2 (`Microsoft Windows Setup`).
- **Ontbrekende NIC- of storage-drivers in `boot.wim`:** Als een fysieke server of Hyper-V/VMware-VM tijdens PXE-boot geen netwerkadapter of schijf ziet, moeten de juiste x64-drivers aan het Boot Image worden toegevoegd via DISM of de WDS-driverstore.
- **Gebruik van `install.esd` in plaats van `install.wim`:** WDS ondersteunt geen rechtstreekse import van gecomprimeerde `.esd`-bestanden. Exporteer de gewenste index eerst naar een `.wim`-bestand met `Export-WindowsImage -CompressionType Max`.
- **Verkeerde architectuur voor UEFI-clients:** Moderne servers starten via UEFI x64 (`wdsmgfw.efi`). Zorg dat er minstens één `Enabled` x64 Boot Image aanwezig is.

## Controle achteraf

Controleer de status van de WDS-service en verifieer dat zowel het Boot Image als het Install Image op `Enabled` staan.

```powershell safe
Get-Service -Name WDSServer | Select-Object Name, Status
Get-WdsBootImage | Select-Object ImageName, Architecture, Status, FileName
Get-WdsInstallImage | Select-Object ImageGroup, ImageName, Architecture, Status
```

Controleer in de uitvoer dat `WDSServer` de status `Running` heeft en dat de nieuwe images op `Enabled` staan voordat je een PXE-test op een doelmachine uitvoert.
---
id: wsrv-wds-multicast-transmissie-uitrol
title: WDS Multicast-transmissies configureren voor gelijktijdige OS-uitrol over het netwerk
category: windows-server
subcategory: Deployment & WDS
description: Configureer en start WDS Multicast-transmissies (Auto-Cast en Scheduled-Cast) om tientallen systemen efficiënt tegelijk te installeren.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, WDS, PowerShell, Netwerken]
tags: [wds, multicast, auto-cast, scheduled-cast, igmp snooping, os deployment, wdsutil, powershell, bandbreedte, windows server]
wp: [B1-K2-W1, P2-K1-W2]
related: [wsrv-wds-boot-install-images-beheren, wds-mdt-deployment-concept, windows-server-wds-pxe-boot-troubleshooting]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een standaard (unicast) WDS-uitrol verstuurt de server voor elke client een afzonderlijke datastroom van het volledige Install Image. Wanneer je 20 of 30 servers of werkstations tegelijk uitrolt, raakt de netwerkinterface van de WDS-server snel verzadigd en loopt de installatietijd fors op. Met **WDS Multicast** verzendt de server het image slechts één keer als enkele netwerkstroom naar een multicast-IP-adres, waar alle aangemelde clients tegelijk op meeluisteren.

WDS ondersteunt twee transmissietypen: **Auto-Cast** (start direct zodra de eerste client verbinding maakt; latere clients haken halverwege aan en halen gemiste blokken op bij de volgende ronde) en **Scheduled-Cast** (wacht tot een opgegeven aantal clients is verbonden of tot een gepland tijdstip).

| Transmissietype | Startvoorwaarde | Voordeel | Beste toepassing |
| --- | --- | --- | --- |
| Auto-Cast | Eerste client vraagt het image aan | Geen wachttijd; volledig automatisch | Doorlopende uitrol met variabele aantallen clients |
| Scheduled-Cast | Minimaal aantal clients en/of starttijd | Alle clients starten exact bij pakket 1 | Klaslokalen, batch-uitrol van nieuwe servers |

Let op de netwerkvereiste: switches in het doel-VLAN moeten **IGMP Snooping** en een **IGMP Querier** actief hebben. Zonder IGMP Snooping behandelt een switch multicastverkeer als broadcast en wordt het hele VLAN overspoeld.

## Stappenplan

Controleer eerst de huidige multicast-instellingen van de WDS-transportserver en eventuele actieve transmissies.

```powershell safe
wdsutil /Get-Server /Show:Config
Import-Module WDS
Get-WdsMulticastTransmission | Select-Object Name, ImageName, TransmissionType, Active
```

Configureer een expliciete multicast-IPv4-reeks (binnen het administratief bereik `239.0.0.0/8`) en stel in hoe WDS omgaat met trage clients, zodat één trage 100 Mbps-client niet de hele sessie vertraagt.

```cmd admin
wdsutil /Set-TransportServer /ObtainIPv4From:Range /Start:239.10.10.1 /End:239.10.10.50
wdsutil /Set-TransportServer /TransferSettings /NetworkProfile:1000Mbps
```

Maak daarna via PowerShell een multicast-transmissie aan voor het gewenste Install Image. In het eerste voorbeeld gebruik je `AutoCast`; in het tweede voorbeeld `ScheduledCast` met een drempel van 5 clients.

```powershell change admin
Import-Module WDS

# Optie 1: Auto-Cast transmissie aanmaken
New-WdsMulticastTransmission -Name "AutoCast-WinSrv2025" `
    -ImageGroup "Windows-Server-2025" `
    -ImageName "WinSrv2025-Standard-GUI" `
    -Architecture x64 `
    -TransmissionType AutoCast

# Optie 2: Scheduled-Cast transmissie aanmaken (start bij 5 clients)
New-WdsMulticastTransmission -Name "Batch-WinSrv2025" `
    -ImageGroup "Windows-Server-2025" `
    -ImageName "WinSrv2025-Standard-GUI" `
    -Architecture x64 `
    -TransmissionType ScheduledCast `
    -ClientCount 5
```

Wil je een wachtende Scheduled-Cast handmatig direct laten starten (bijvoorbeeld omdat er 4 in plaats van 5 clients zijn opgestart), gebruik dan `Start-WdsMulticastTransmission`.

```powershell change admin
Start-WdsMulticastTransmission -Name "Batch-WinSrv2025"
```

## Voorbeeld

Onderstaande uitvoer toont een actieve Auto-Cast-transmissie en verbonden clients op `SRV-WDS01.contoso.local`.

```text output
PS C:\> Get-WdsMulticastTransmission | Select-Object Name, ImageGroup, ImageName, TransmissionType, Active

Name                ImageGroup          ImageName               TransmissionType Active
----                ----------          ---------               ---------------- ------
AutoCast-WinSrv2025 Windows-Server-2025 WinSrv2025-Standard-GUI AutoCast         True

PS C:\> wdsutil /Get-AllMulticastTransmissions /Show:Clients

Namespace: AutoCast-WinSrv2025
  Multicast IP: 239.10.10.1
  Clients connected: 6
  Status: Active (64% complete)
```

## Veelvoorkomende fouten

- **Netwerk raakt overbelast tijdens multicast:** IGMP Snooping staat uit op de access-switches, waardoor het multicastverkeer naar alle switchpoorten wordt gebroadcast. Schakel IGMP Snooping en een IGMP Querier in op het deployment-VLAN.
- **Multicast werkt niet over routers (ander subnet):** Multicast-pakketten blijven standaard binnen het eigen broadcastdomein tenzij PIM-routing op de routers is geconfigureerd. Plaats de WDS-server bij voorkeur in hetzelfde VLAN of test eerst lokaal.
- **Eén trage client houdt alle snelle clients op:** Stel in de WDS-transporteigenschappen (`Multicast` -> `Disconnect clients`) in dat trage clients automatisch worden gescheiden of terugvallen op unicast.
- **Transmissie blijft ongebruikt staan:** Oude Scheduled-Cast-sessies kunnen IP-adressen uit de pool bezet houden. Verwijder afgeronde of ongebruikte transmissies met `Remove-WdsMulticastTransmission`.

## Controle achteraf

Controleer tijdens of na de configuratie of de transmissie actief is en of er geen multicast-fouten in het WDS-logboek staan.

```powershell safe
Import-Module WDS
Get-WdsMulticastTransmission | Format-Table Name, TransmissionType, Active, ClientCount -AutoSize
Get-WinEvent -LogName "Microsoft-Windows-Deployment-Services-Diagnostics/Admin" -MaxEvents 10 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Controleer in de uitvoer dat `Active` op `True` staat en dat het diagnostische logboek geen foutmeldingen over multicast-poorten of IP-bereiken bevat.
---
id: wsrv-unattend-xml-sysprep-serverimage
title: Windows Server gold image voorbereiden met Sysprep en een antwoordbestand (unattend.xml)
category: windows-server
subcategory: Deployment & WDS
description: Generaliseer een Windows Server gold image met Sysprep en automatiseer de eerste installatie met een unattend.xml-antwoordbestand.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Sysprep, PowerShell, XML]
tags: [sysprep, unattend.xml, gold image, generalize, oobe, antwoordbestand, deployment, imaging, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [wsrv-wds-boot-install-images-beheren, wsrv-dism-offline-image-drivers-updates, wds-mdt-deployment-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je een vooraf geconfigureerde Windows Server-installatie (een *gold image* of VM-sjabloon) wilt klonen of vastleggen voor WDS, Hyper-V of VMware, mag je de virtuele schijf nooit rechtstreeks kopiëren zonder deze eerst te generaliseren. Zonder **Sysprep** behouden alle gekloonde servers dezelfde unieke Machine SID, dezelfde WSUS-client-ID (`SusClientId`) en dezelfde computernaam, wat leidt tot problemen in Active Directory, WSUS en KMS-activatie.

Met `sysprep.exe /generalize /oobe /shutdown` verwijdert Windows alle machinespecifieke gegevens en bereidt het systeem voor op de eerste opstartfase (*Out-of-Box Experience*). Door een antwoordbestand (`unattend.xml`) mee te geven, sla je interactieve schermen zoals taal, tijdzone en licentievoorwaarden volledig over en wordt elke nieuwe server consistent en zonder handmatige invoer uitgerold.

| Sysprep-parameter | Functie | Wanneer gebruiken |
| --- | --- | --- |
| `/generalize` | Verwijdert Machine SID, hardwareprofielen en eventlogs | Altijd verplicht bij klonen of vastleggen van een image |
| `/oobe` | Start bij volgende boot in OOBE-modus (verwerkt `unattend.xml`) | Standaard voor productie-images |
| `/audit` | Start in Audit Mode om software/updates te installeren | Tijdens het opbouwen van het gold image |
| `/shutdown` | Sluit de machine netjes af na afronding | Direct vóór capture naar WIM of VM-template |
| `/unattend:<pad>` | Koppelt het opgegeven XML-antwoordbestand | Voor zero-touch of lite-touch uitrol |

## Stappenplan

Controleer eerst op de referentieserver (`SRV-GOLD01`) of de server nog **niet** lid is van een Active Directory-domein en bekijk de huidige Sysprep-status.

```powershell safe
(Get-CimInstance Win32_ComputerSystem).PartOfDomain
Get-ItemProperty -Path "HKLM:\SYSTEM\Setup\Status\SysprepStatus" | Select-Object CleanupState, GeneralizationState
```

Maak een strak en geldig `unattend.xml`-bestand aan (bij voorkeur met Windows System Image Manager uit de Windows ADK) en plaats dit in `C:\Windows\Panther\unattend.xml`. Onderstaand sjabloon configureert de Nederlandse regio-instellingen, tijdzone, willekeurige computernaam en slaat de OOBE-schermen over. Vul een sterk lokaal beheerderswachtwoord in via WSIM (Base64-gecodeerd) of laat dit leeg voor interactieve invoer.

```xml safe
<?xml version="1.0" encoding="utf-8"?>
<unattend xmlns="urn:schemas-microsoft-com:unattend">
  <settings pass="specialize">
    <component name="Microsoft-Windows-Shell-Setup" processorArchitecture="amd64" publicKeyToken="31bf3856ad364e35" language="neutral" versionScope="nonSxS">
      <ComputerName>*</ComputerName>
      <TimeZone>W. Europe Standard Time</TimeZone>
      <RegisteredOrganization>Contoso BV</RegisteredOrganization>
      <RegisteredOwner>IT Beheer</RegisteredOwner>
    </component>
  </settings>
  <settings pass="oobeSystem">
    <component name="Microsoft-Windows-International-Core" processorArchitecture="amd64" publicKeyToken="31bf3856ad364e35" language="neutral" versionScope="nonSxS">
      <InputLocale>0409:00020409</InputLocale>
      <SystemLocale>nl-NL</SystemLocale>
      <UILanguage>en-US</UILanguage>
      <UserLocale>nl-NL</UserLocale>
    </component>
    <component name="Microsoft-Windows-Shell-Setup" processorArchitecture="amd64" publicKeyToken="31bf3856ad364e35" language="neutral" versionScope="nonSxS">
      <OOBE>
        <HideEULAPage>true</HideEULAPage>
        <HideLocalAccountScreen>true</HideLocalAccountScreen>
        <HideWirelessSetupInOOBE>true</HideWirelessSetupInOOBE>
        <ProtectYourPC>3</ProtectYourPC>
      </OOBE>
    </component>
  </settings>
</unattend>
```

Maak vóór het uitvoeren van Sysprep een snapshot/checkpoint van de VM zodat je later altijd terug kunt naar de ongegeneraliseerde staat. Voer daarna Sysprep uit als administrator.

```cmd admin
C:\Windows\System32\Sysprep\sysprep.exe /generalize /oobe /shutdown /unattend:C:\Windows\Panther\unattend.xml
```

## Voorbeeld

Na het opnieuw opstarten van een gekloonde server vanuit het gold image kun je de verwerking van `unattend.xml` en de nieuwe status controleren.

```text output
PS C:\> Get-ItemProperty -Path "HKLM:\SYSTEM\Setup\Status\SysprepStatus" | Select-Object CleanupState, GeneralizationState

CleanupState GeneralizationState
------------ -------------------
           2                   7

PS C:\> Get-TimeZone | Select-Object Id, DisplayName

Id                      DisplayName
--                      -----------
W. Europe Standard Time (UTC+01:00) Amsterdam, Berlin, Bern, Rome, Stockholm, Vienna
```

## Veelvoorkomende fouten

- **Sysprep faalt door een bijgewerkte Appx/Store-app:** Controleer altijd `C:\Windows\System32\Sysprep\Panther\setuperr.log`. Als een per-user Appx-pakket de generalisatie blokkeert, verwijder dit pakket dan met `Remove-AppxPackage` voordat je Sysprep opnieuw draait.
- **Gold image was al lid van het domein:** Een domeinlidmaatschap laat restanten achter in lokale beveiligingsbeleidsinstellingen en GPO-cache. Bouw een gold image altijd op in een werkgroep en laat domeinjoin pas plaatsvinden tijdens de `specialize`-pass of via een post-deployment script.
- **Platte tekst wachtwoorden in `unattend.xml`:** Laat nooit een ongecodeerd wachtwoord achter op schijf. Windows verwijdert gevoelige velden uit `C:\Windows\Panther\unattend.xml` tijdens OOBE, maar gebruik bij voorkeur LAPS na domeinjoin.
- **Verkeerde `processorArchitecture` of ongeldige XML-tag:** Een enkele typefout in `unattend.xml` stopt de `specialize`-pass met een foutmelding. Valideer het bestand vooraf tegen de catalogus van `install.wim` in Windows System Image Manager (WSIM).

## Controle achteraf

Controleer op een nieuw uitgerolde server of de setup zonder fouten is afgerond, of de tijdzone klopt en of gevoelige gegevens uit het antwoordbestand zijn opgeschoond.

```powershell safe
Get-Content -Path "C:\Windows\Panther\UnattendGC\setuperr.log" -ErrorAction SilentlyContinue
Get-TimeZone | Select-Object Id
Get-CimInstance Win32_OperatingSystem | Select-Object CSName, InstallDate, OSArchitecture
```

Controleer dat `setuperr.log` leeg is, de tijdzone op `W. Europe Standard Time` staat en de machine een unieke computernaam heeft gekregen.
---
id: wsrv-dism-offline-image-drivers-updates
title: Windows Server WIM-images offline bijwerken met stuurprogramma's en updates via DISM
category: windows-server
subcategory: Deployment & WDS
description: Integreer cumulatieve updates en hardwarestuurprogramma's offline in een Windows Server WIM-image met DISM PowerShell-cmdlets.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, DISM, PowerShell, WDS]
tags: [dism, wim, offline servicing, drivers, updates, msu, mount-windowsimage, add-windowsdriver, add-windowspackage, windows server]
wp: [B1-K2-W1, P2-K1-W2]
related: [wsrv-wds-boot-install-images-beheren, wsrv-unattend-xml-sysprep-serverimage, windows-server-patchprocedure-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard `install.wim` vanaf een Windows Server-ISO is na enkele maanden al sterk verouderd en mist vaak specifieke RAID-controller- of netwerkkaartstuurprogramma's voor fysieke servers. Als je dat verouderde image ongewijzigd uitrolt, moet elke nieuwe server direct na installatie honderden megabytes aan cumulatieve updates downloaden en meerdere keren herstarten.

Met **DISM (Deployment Image Servicing and Management)** kun je een `.wim`-bestand offline mounten in een tijdelijke map, cumulatieve updates (`.msu` of `.cab`) en stuurprogramma's (`.inf`) rechtstreeks in het image injecteren en de wijzigingen weer opslaan. Zo blijft je deployment-image direct up-to-date zonder dat je een VM hoeft op te starten en opnieuw te Syspreppen.

| DISM PowerShell-cmdlet | Equivalente `dism.exe`-optie | Functie |
| --- | --- | --- |
| `Get-WindowsImage` | `/Get-WimInfo` | Toont alle beschikbare indexen en edities in een WIM |
| `Mount-WindowsImage` | `/Mount-Wim` | Koppelt een specifieke WIM-index aan een lege lokale map |
| `Add-WindowsDriver` | `/Add-Driver` | Voegt een of meer `.inf`-stuurprogramma's offline toe |
| `Add-WindowsPackage` | `/Add-Package` | Integreert `.msu`- of `.cab`-updates in het image |
| `Dismount-WindowsImage` | `/Unmount-Wim` | Slaat wijzigingen op (`-Save`) of verwerpt ze (`-Discard`) |

## Stappenplan

Inspecteer eerst de indexen in het WIM-bestand en maak een lege mount-map aan op een volume met voldoende vrije schijfruimte (minimaal 15 GB vrij).

```powershell safe
Get-WindowsImage -ImagePath "D:\Images\install.wim" | Select-Object ImageIndex, ImageName, ImageSize
```

Mount de gewenste index (bijvoorbeeld Index 2 voor Standard Desktop Experience), voeg de stuurprogramma's uit `D:\Drivers` recursief toe en integreer de gedownloade cumulatieve update uit `D:\Updates`.

```powershell change admin
New-Item -Path "D:\Mount" -ItemType Directory -Force | Out-Null

# Index 2 van install.wim koppelen
Mount-WindowsImage -ImagePath "D:\Images\install.wim" -Index 2 -Path "D:\Mount"

# Hardwarestuurprogramma's recursief injecteren
Add-WindowsDriver -Path "D:\Mount" -Driver "D:\Drivers" -Recurse

# Cumulatieve update (.msu) offline installeren
Add-WindowsPackage -Path "D:\Mount" -PackagePath "D:\Updates\windows11.0-kb5044284-x64.msu"
```

Schoon daarna optioneel oude componentversies in de WinSxS-map op om het image compact te houden, en ontkoppel het image met `-Save`. Sluit eerst eventuele Verkenner-vensters die in `D:\Mount` openstaan.

```powershell change admin
dism.exe /Image:D:\Mount /Cleanup-Image /StartComponentCleanup /ResetBase
Dismount-WindowsImage -Path "D:\Mount" -Save
```

## Voorbeeld

Onderstaande uitvoer laat het controleren van de geïntegreerde stuurprogramma's en pakketten zien op beheerserver `SRV-WDS01.contoso.local` vóór het ontkoppelen.

```text output
PS C:\> Get-WindowsDriver -Path "D:\Mount" | Select-Object Driver, ClassName, ProviderName, Version

Driver   ClassName   ProviderName       Version
------   ---------   ------------       -------
oem0.inf Net         Intel Corporation  12.19.2.55
oem1.inf SCSIAdapter Broadcom Inc.      7.724.02.00

PS C:\> Get-WindowsPackage -Path "D:\Mount" | Where-Object PackageState -eq "Installed" | Select-Object -Last 2 PackageName, ReleaseType

PackageName                                                     ReleaseType
-----------                                                     -----------
Package_for_RollupFix~31bf3856ad364e35~amd64~~26100.2033.1.19   Update
Package_for_ServicingStack_2025~31bf3856ad364e35~amd64~~26100.1 SecurityUpdate
```

## Veelvoorkomende fouten

- **`Dismount-WindowsImage` faalt met toegang geweigerd:** Een open PowerShell-prompt, Windows Verkenner of antivirusscanner houdt bestanden in `D:\Mount` vast. Sluit alle vensters, voeg `D:\Mount` toe aan AV-uitsluitingen en voer daarna `Dismount-WindowsImage` opnieuw uit.
- **Beschadigd mountpunt na afgebroken sessie:** Als een mount-actie is onderbroken en `D:\Mount` geblokkeerd blijft, ruim dit dan op met `Clear-WindowsCorruptMountPoint` en `Dismount-WindowsImage -Path "D:\Mount" -Discard`.
- **Alleen-lezen WIM-bestand vanaf ISO:** Een `install.wim` direct vanaf een gemounte ISO is read-only. Kopieer het bestand altijd eerst naar een lokale schijf en verwijder het `ReadOnly`-attribuut (`attrib -r D:\Images\install.wim`).
- **Niet-ondertekende drivers blokkeren injectie:** Voor 64-bits Windows Server vereist DISM ondertekende drivers. Gebruik alleen WHQL-ondertekende serverdrivers van de hardwareleverancier.

## Controle achteraf

Controleer na het ontkoppelen of er geen openstaande mountpunten meer actief zijn en of de wijzigingsdatum en grootte van `install.wim` zijn bijgewerkt.

```powershell safe
Get-WindowsImage -Mounted
Get-Item -Path "D:\Images\install.wim" | Select-Object Name, Length, LastWriteTime
```

Controleer in de uitvoer dat `Get-WindowsImage -Mounted` geen achtergebleven mountpunten meer toont en dat `install.wim` een recente `LastWriteTime` heeft voordat je het image in WDS importeert.
---
id: wsrv-wufb-versus-wsus-keuze
title: Windows Update for Business (WUfB) versus WSUS voor werkstations en servers afwegen
category: windows-server
subcategory: WSUS & Updatebeheer
description: Vergelijk Windows Update for Business (WUfB) en WSUS op architectuur, beheer en geschiktheid voor werkstations versus Windows Servers.
kind: reference
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, WSUS, Windows Update for Business, Group Policy, PowerShell]
tags: [wufb, wsus, windows update for business, patchbeheer, delivery optimization, deferral, gpo, updatebeleid, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [wsus-installeren-configureren, wsus-groepen-goedkeuringen-gpo, windows-server-patchprocedure-checklist, wsrv-pswindowsupdate-module-serverpatching]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties die moderniseren richting hybride werken staan vaak voor de vraag of ze **WSUS** moeten aanhouden of overstappen op **Windows Update for Business (WUfB)**. Beide oplossingen regelen wanneer Windows-updates worden geïnstalleerd, maar ze werken fundamenteel anders. WSUS is een lokale serverrol waarbij beheerders individuele KB-updates goedkeuren en centraal opslaan; WUfB is een beleidslaag (via GPO of Microsoft Intune) waarbij apparaten rechtstreeks vanaf Microsoft Update downloaden op basis van uitsteltermijnen (*deferral policies*) en ringen.

Een cruciaal aandachtspunt voor systeembeheerders is dat **Windows Update for Business uitsluitend bedoeld is voor Windows-clientbesturingssystemen** (Windows 10/11 Pro, Enterprise en Education) en **niet wordt ondersteund voor Windows Server**. Voor Windows Servers kies je daarom nog steeds voor WSUS, Configuration Manager (MECM), Azure Update Manager of PowerShell-automatisering.

| Criterium | WSUS (On-Premises) | Windows Update for Business (WUfB) |
| --- | --- | --- |
| Ondersteunde OS'en | Windows Server én Windows 10/11 | Alleen Windows 10/11 (geen Windows Server) |
| Infrastructuur nodig | Eigen server(s), IIS, SQL/WID en opslag | Geen lokale servers nodig (cloud-gebaseerd) |
| Goedkeuringsmodel | Per losse KB-update goedkeuren of afwijzen | Uitstel in dagen (bijv. +7 dagen) via update-ringen |
| Bandbreedtebeheer | Lokale opslag + downstream servers | Delivery Optimization (peer-to-peer / Connected Cache) |
| Thuiswerkers zonder VPN | Lastig (vereist VPN of publieke HTTPS-WSUS) | Werkt direct overal met internettoegang |
| Offline / air-gapped netwerk | Ondersteund (export/import) | Niet mogelijk (vereist directe internettoegang) |

In de praktijk kiezen veel organisaties voor een **hybride strategie**: WUfB (via Intune of GPO) voor laptops en werkstations zodat thuiswerkers altijd veilig patchen, en WSUS of Azure Update Manager voor het datacenter met Windows Servers waar strikte onderhoudsvensters gelden.

## Stappenplan

Controleer op een werkstation of server eerst of het systeem momenteel via WSUS of rechtstreeks via Microsoft Update/WUfB wordt aangestuurd.

```powershell safe
$wuPad = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate"
$auPad = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate\AU"

if (Test-Path $wuPad) {
    Get-ItemProperty -Path $wuPad | Select-Object WUServer, DeferQualityUpdates, DeferQualityUpdatesPeriodInDays, DeferFeatureUpdates, TargetReleaseVersionInfo
}
if (Test-Path $auPad) {
    Get-ItemProperty -Path $auPad | Select-Object UseWUServer, AUOptions, ScheduledInstallDay, ScheduledInstallTime
}
```

Wil je een Windows 11-werkstation-OU overzetten van WSUS naar WUfB via Group Policy, verwijder dan eerst de WSUS-verwijzing (`UseWUServer`) uit het beleid voor die OU en stel WUfB-uitsteltermijnen in via `Set-GPRegistryValue`.

```powershell change admin
Import-Module GroupPolicy
$gpoNaam = "WUfB-Werkstations-Ring2"
$wuPad = "HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate"

# Kwaliteitsupdates 7 dagen uitstellen en versie vastzetten op 24H2
Set-GPRegistryValue -Name $gpoNaam -Key $wuPad -ValueName "DeferQualityUpdates" -Type DWord -Value 1
Set-GPRegistryValue -Name $gpoNaam -Key $wuPad -ValueName "DeferQualityUpdatesPeriodInDays" -Type DWord -Value 7
Set-GPRegistryValue -Name $gpoNaam -Key $wuPad -ValueName "TargetReleaseVersion" -Type DWord -Value 1
Set-GPRegistryValue -Name $gpoNaam -Key $wuPad -ValueName "TargetReleaseVersionInfo" -Type String -Value "24H2"
```

Schakel voor WUfB-werkstations op kantoor ook **Delivery Optimization** (LAN-peering) in via GPO zodat niet elk werkstation afzonderlijk dezelfde gigabytes via het internet downloadt.

```powershell safe
Get-Service -Name wuauserv, DoSvc | Select-Object Name, Status, StartType
Get-DeliveryOptimizationStatus | Select-Object -First 5 FileId, Status, BytesFromPeers, BytesFromHttp
```

## Voorbeeld

Onderstaande uitvoer toont het verschil tussen een WSUS-gestuurde server (`SRV-FS01`) en een WUfB-gestuurd werkstation.

```text output
# Uitvoer op Windows Server (WSUS-gestuurd)
WUServer           : https://srv-wsus01.contoso.local:8531
UseWUServer        : 1

# Uitvoer op Windows 11 werkstation (WUfB-gestuurd)
DeferQualityUpdates             : 1
DeferQualityUpdatesPeriodInDays : 7
TargetReleaseVersionInfo        : 24H2
```

## Veelvoorkomende fouten

- **WUfB-beleid koppelen aan een Server-OU:** Windows Server negeert WUfB-deferral-instellingen en biedt geen ondersteuning voor WUfB. Houd Server-OU's altijd strikt gescheiden van Werkstation-OU's in Active Directory.
- **Dual Scan-problemen door gemengde GPO's:** Wanneer zowel een WSUS-server (`WUServer`) als WUfB-deferral-waarden actief zijn op dezelfde Windows-client, ontstaat ongewenst *Dual Scan*-gedrag waarbij updates toch van internet komen. Scheid beide GPO's volledig.
- **Geen Delivery Optimization op kantoorlocaties:** Zonder LAN-peering (`DODownloadMode = 1`) of Microsoft Connected Cache kan de internetlijn op Patch Tuesday vollopen wanneer honderden WUfB-clients tegelijk downloaden.
- **Te lange uitsteltermijnen:** Kwaliteitsupdates (beveiligingspatches) langer dan 7 tot 14 dagen uitstellen vergroot het aanvalsoppervlak onnodig; gebruik aparte pilot-ringen in plaats van lange algemene vertragingen.

## Controle achteraf

Controleer op zowel een representatief werkstation als een Windows Server dat de juiste updatebron actief is en dat er geen conflicterende registerwaarden aanwezig zijn.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate" -ErrorAction SilentlyContinue
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate\AU" -ErrorAction SilentlyContinue
```

Controleer op servers dat `UseWUServer` gelijk is aan `1` en dat geen WUfB-waarden aanwezig zijn; controleer op WUfB-werkstations dat `UseWUServer` afwezig is en `DeferQualityUpdatesPeriodInDays` de gewenste waarde toont.
---
id: wsrv-pswindowsupdate-module-serverpatching
title: Geautomatiseerd patchen van Windows Servers zonder WSUS met PowerShell (PSWindowsUpdate)
category: windows-server
subcategory: WSUS & Updatebeheer
description: Installeer en gebruik de PowerShell-module PSWindowsUpdate om Windows Servers gecontroleerd en geautomatiseerd te patchen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, PSWindowsUpdate]
tags: [pswindowsupdate, powershell, patching, windows update, automatisering, get-windowsupdate, install-windowsupdate, reboot, windows server]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-server-patchprocedure-checklist, wsrv-wufb-versus-wsus-keuze, wsus-client-reporting-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In kleine omgevingen, DMZ-segmenten of bij stand-alone servers zonder WSUS is het handmatig klikken door Windows Update op elke Server Core- of GUI-machine tijdrovend en foutgevoelig. Met de veelgebruikte community-module **PSWindowsUpdate** (beschikbaar via de PowerShell Gallery) stuur je de Windows Update Agent volledig vanaf de opdrachtregel aan.

Je kunt met `PSWindowsUpdate` vooraf inventariseren welke updates klaarstaan, specifieke KB-nummers installeren of verbergen, herstarts strak beheersen (`-IgnoreReboot` of `-AutoReboot`) en na afloop een logboek of patchrapport exporteren. De module werkt zowel richting Microsoft Update als richting een interne WSUS-server, waardoor hij ook handig is om WSUS-patching binnen een strak onderhoudsvenster te forceren.

| Cmdlet | Functie | Veelgebruikte parameters |
| --- | --- | --- |
| `Get-WUServiceManager` | Toont geregistreerde updatebronnen (WSUS / Microsoft Update) | Geen |
| `Get-WindowsUpdate` | Zoekt beschikbare updates zonder te installeren | `-MicrosoftUpdate`, `-KBArticleID`, `-NotCategory` |
| `Install-WindowsUpdate` | Downloadt en installeert updates | `-AcceptAll`, `-IgnoreReboot`, `-AutoReboot`, `-Verbose` |
| `Hide-WindowsUpdate` | Verbergt een problematische update voor toekomstige scans | `-KBArticleID`, `-Confirm:$false` |
| `Get-WUHistory` | Toont recent geïnstalleerde updates en hun resultaat | `-Last 15` |
| `Get-WURebootStatus` | Controleert of een herstart nodig is na installatie | `-Silent` |

## Stappenplan

Controleer eerst of TLS 1.2 actief is en installeer de NuGet-provider en de module `PSWindowsUpdate` vanaf de PowerShell Gallery op de doelserver (`SRV-DMZ01`).

```powershell change admin
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Install-PackageProvider -Name NuGet -MinimumVersion 2.8.5.201 -Force
Install-Module -Name PSWindowsUpdate -Force
Import-Module PSWindowsUpdate
```

Controleer daarna welke updatebronnen beschikbaar zijn en vraag een overzicht op van alle beschikbare updates zonder direct iets te installeren.

```powershell safe
Get-WUServiceManager
Get-WindowsUpdate -MicrosoftUpdate
```

Installeer vervolgens alle beschikbare updates gecontroleerd zonder automatische herstart (zodat je eerst services of applicaties netjes kunt controleren) en schrijf het resultaat weg naar een logbestand. Gebruik `-AutoReboot` alleen binnen een goedgekeurd onderhoudsvenster.

```powershell change admin
$logPad = "C:\Logs\Patching_$(Get-Date -Format 'yyyyMMdd_HHmm').log"
New-Item -Path "C:\Logs" -ItemType Directory -Force | Out-Null

Install-WindowsUpdate -MicrosoftUpdate -AcceptAll -IgnoreReboot -Verbose |
    Out-File -FilePath $logPad -Encoding utf8
```

Wil je slechts één specifieke beveiligingsupdate installeren of een problematische driver-update blokkeren, gebruik dan `-KBArticleID`.

```powershell change admin
# Specifieke KB installeren
Install-WindowsUpdate -KBArticleID "KB5044284" -AcceptAll -IgnoreReboot

# Problematische KB verbergen
Hide-WindowsUpdate -KBArticleID "KB5044999" -Confirm:$false
```

## Voorbeeld

Onderstaande uitvoer toont het inventariseren van updates en de herstartcontrole op `SRV-DMZ01.contoso.local`.

```text output
PS C:\> Get-WindowsUpdate -MicrosoftUpdate | Select-Object ComputerName, KB, Size, Title

ComputerName KB        Size  Title
------------ --        ----  -----
SRV-DMZ01    KB5044284 742MB 2026-12 Cumulative Update for Windows Server 2025 (x64)
SRV-DMZ01    KB890830  41MB  Windows Malicious Software Removal Tool x64

PS C:\> Get-WURebootStatus
SRV-DMZ01: Reboot is required.
```

## Veelvoorkomende fouten

- **Execution Policy blokkeert de module:** Wanneer `Import-Module PSWindowsUpdate` faalt op een strikt beleid, stel dan voor het proces of de machine `Set-ExecutionPolicy RemoteSigned -Scope LocalMachine` in volgens het bedrijfsbeleid.
- **Geen internettoegang op de server voor `Install-Module`:** Download de module op een beheerstation met `Save-Module -Name PSWindowsUpdate -Path C:\Temp\Modules` en kopieer de map naar `C:\Program Files\WindowsPowerShell\Modules\` op de offline server.
- **Onverwachte herstart in productie:** Gebruik nooit `-AutoReboot` op een cluster-node of domeincontroller zonder eerst de failover-status en back-ups te controleren. Gebruik standaard `-IgnoreReboot` en herstart gecontroleerd met `Restart-Computer`.
- **WinRM-fout bij remote uitvoeren (`Invoke-Command`):** De Windows Update COM-API blokkeert standaard directe aanroepen over WinRM. `PSWindowsUpdate` lost dit op door via `-ComputerName` intern een eenmalige Scheduled Task op de doelserver aan te maken.

## Controle achteraf

Controleer na het patchen (en eventueel herstarten) de recente updatehistorie en verifieer dat er geen openstaande herstart meer vereist is.

```powershell safe
Import-Module PSWindowsUpdate
Get-WUHistory -Last 10 | Select-Object Date, Result, Title
Get-WURebootStatus
Get-Service -Name wuauserv | Select-Object Name, Status
```

Controleer in de uitvoer dat de geïnstalleerde KB-updates de status `Succeeded` tonen in `Get-WUHistory` en dat `Get-WURebootStatus` na de herstart aangeeft dat er geen reboot meer nodig is.
