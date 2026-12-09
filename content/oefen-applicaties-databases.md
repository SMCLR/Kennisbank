---
id: oefen-appdb-db-inventaris
title: Oefenopdracht: Databases inventariseren op een SQL Server-instantie
category: oefenopdrachten
subcategory: Databasebeheer
description: Oefen het maken van een overzicht van alle databases op een SQL Server-instantie, inclusief status en herstelmodel.
kind: template
platform: SQL Server
difficulty: beginner
tech: [SQL Server, SSMS]
tags: [oefenopdracht, oefening, databasebeheer, inventarisatie, sql-server, herstelmodel, systeemdatabases]
labs: [Windows Server 2022 VM met SQL Server, SQL Server Management Studio SSMS, Account met alleen leesrechten]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke databases op een SQL Server-instantie staan, in welke staat ze verkeren en welk herstelmodel ze gebruiken. Dit vormt de basis van elk beheerwerk.

## De opdracht
1. Verbind via SQL Server Management Studio (SSMS) met de instantie. Gebruik een account met alleen leesrechten.
2. Haal een overzicht op van alle databases met status en herstelmodel. Gebruik het voorbeeld hieronder.
3. Splits de lijst in systeemdatabases (master, model, msdb, tempdb) en gebruikersdatabases.
4. Zoek zelf op hoe je per gebruikersdatabase de grootte opvraagt en noteer die in je eigen overzicht.

## Beoordelingscriteria
- Het overzicht bevat alle databases, inclusief de systeemdatabases.
- Status en herstelmodel staan per database genoteerd.
- De lijst is gesplitst in systeem- en gebruikersdatabases.

## Verwachte uitkomst
Je hebt een actueel overzicht van de databases op de instantie. Je kunt dit overzicht met een collega delen.

```sql safe
SELECT name, state_desc, recovery_model_desc
FROM sys.databases
ORDER BY name;
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-mysql-tabellen
title: Oefenopdracht: Tabellen per database controleren in MySQL
category: oefenopdrachten
subcategory: Databasebeheer
description: Oefen het opvragen van databases en tabellen in MySQL of MariaDB via de systeemtabel information_schema.
kind: template
platform: MySQL/MariaDB
difficulty: beginner
tech: [MySQL, MariaDB]
tags: [oefenopdracht, oefening, databasebeheer, mysql, information-schema, tabellen, inventarisatie]
labs: [MySQL of MariaDB VM, mysql-client, Testdatabase met tabellen, Beheeraccount]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert met een paar eenvoudige opdrachten zien welke databases en tabellen op een MySQL- of MariaDB-server staan. Dat helpt bij het beheer en bij het opsporen van verouderde tabellen.

## De opdracht
1. Log in met de mysql-client met een beheeraccount. Gebruik niet het rootaccount voor dagelijks werk.
2. Toon alle databases op de server.
3. Kies een testdatabase en bekijk welke tabellen erin staan en hoeveel rijen elke tabel ongeveer bevat.
4. Noteer welke tabellen geen primaire sleutel lijken te hebben. Beschrijf in een zin waarom dat een risico is.

## Beoordelingscriteria
- De lijst met databases is volledig en klopt met de server.
- Het tabeloverzicht bevat de juiste database en de rijtelling per tabel.
- De beschrijving van het risico is correct en helder.

## Verwachte uitkomst
Je kunt aantonen welke databases en tabellen aanwezig zijn, met een korte notitie over de tabellen zonder primaire sleutel.

```sql safe
SHOW DATABASES;

SELECT table_name, table_rows
FROM information_schema.tables
WHERE table_schema = 'voorbeeld';
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-pg-groottes
title: Oefenopdracht: Databasegroottes en eigenaren in PostgreSQL bekijken
category: oefenopdrachten
subcategory: Databasebeheer
description: Oefen het opvragen van de grootte en eigenaar van alle gebruikersdatabases in PostgreSQL met de systeemcatalogus.
kind: template
platform: PostgreSQL
difficulty: beginner
tech: [PostgreSQL, psql]
tags: [oefenopdracht, oefening, databasebeheer, postgresql, groottebeheer, systeemcatalogus, capaciteit]
labs: [PostgreSQL VM, psql client, Gebruikersdatabases met testdata, Account met leesrechten op de systeemcatalogus]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de grootte van databases in PostgreSQL meten en koppelen aan de eigenaar. Zo zie je welke database de meeste schijfruimte gebruikt.

## De opdracht
1. Maak verbinding met de server via psql met een account dat leesrechten heeft op de systeemcatalogus.
2. Voer de query uit die hieronder staat. Let op de kolom met de grootte.
3. Voeg aan de query de eigenaar van elke database toe. Zoek de juiste kolom zelf op in de documentatie van pg_database.
4. Sorteer het resultaat op grootte, van groot naar klein, en noteer de drie grootste databases.

## Beoordelingscriteria
- De query geeft alleen gebruikersdatabases terug.
- De eigenaar van elke database staat in het resultaat.
- De drie grootste databases zijn correct genoteerd.

## Verwachte uitkomst
Je hebt een overzicht van de grootte en eigenaar van de databases, gesorteerd op grootte.

```sql safe
SELECT datname,
       pg_size_pretty(pg_database_size(datname)) AS grootte
FROM pg_database
WHERE datistemplate = false;
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-sql-indexen
title: Oefenopdracht: Indexen per tabel in SQL Server controleren
category: oefenopdrachten
subcategory: Databasebeheer
description: Oefen het opvragen van de indexen per tabel in een SQL Server-database via de catalogusweergaven sys.tables en sys.indexes.
kind: template
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, SSMS]
tags: [oefenopdracht, oefening, databasebeheer, indexen, sql-server, catalogusweergave, prestaties]
labs: [Windows Server 2022 VM met SQL Server, SQL Server Management Studio SSMS, Testdatabase met tabellen en indexen, Account met leesrechten]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke indexen op welke tabellen staan. Zonder dit overzicht is het lastig om trage queries te verklaren.

## De opdracht
1. Open in SSMS een testdatabase. Gebruik een account met leesrechten.
2. Voer de query uit die hieronder staat. Elke regel in het resultaat is een index.
3. Let op de heapstructuur: tabellen zonder geclusterde index hebben geen naam in de kolom index_naam en komen dan niet voor in het resultaat.
4. Noteer per tabel het aantal indexen en markeer tabellen waar je een index zou missen.

## Beoordelingscriteria
- Het resultaat toont alle indexen met naam en type.
- De tellingen per tabel kloppen met het resultaat.
- De opmerking over ontbrekende indexen is onderbouwd met een concrete tabel.

## Verwachte uitkomst
Je hebt een overzicht van de indexen per tabel en een korte lijst met tabellen die aandacht nodig hebben.

```sql safe
SELECT t.name AS tabel, i.name AS index_naam, i.type_desc
FROM sys.tables AS t
JOIN sys.indexes AS i ON i.object_id = t.object_id
WHERE i.name IS NOT NULL
ORDER BY t.name;
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-sql-versie
title: Oefenopdracht: Versie en updateniveau van SQL Server vaststellen
category: oefenopdrachten
subcategory: Applicatie-installatie en updates
description: Oefen het vaststellen van de productversie, het updateniveau en de editie van een SQL Server-instantie voor een updateplan.
kind: template
platform: SQL Server
difficulty: beginner
tech: [SQL Server, SSMS]
tags: [oefenopdracht, oefening, updates, sql-server, versiebeheer, cumulatieve-update, serverproperty]
labs: [Windows Server 2022 VM met SQL Server, SQL Server Management Studio SSMS, Account met leesrechten, Internettoegang voor de releaselijst]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de exacte versie van een SQL Server-instantie vaststellen. Dat is nodig voordat je beslist of een update of patch nodig is.

## De opdracht
1. Verbind met de instantie via SSMS met een account met leesrechten.
2. Voer de query uit die hieronder staat. Noteer het versienummer, het updateniveau en de editie.
3. Vergelijk het versienummer met de lijst met releases van Microsoft. Zoek zelf op welke cumulatieve update het nieuwste is voor deze versie.
4. Schrijf in een korte notitie op of de instantie is bijgewerkt en welke stap je als eerste zou nemen.

## Beoordelingscriteria
- Versie, updateniveau en editie zijn correct overgenomen uit het resultaat.
- De vergelijking met de nieuwste update is onderbouwd met een bron.
- De notitie bevat een concrete vervolgstap.

## Verwachte uitkomst
Je hebt een korte notitie met de exacte versie en een advies voor het updateplan.

```sql safe
SELECT SERVERPROPERTY('ProductVersion') AS versie,
       SERVERPROPERTY('ProductLevel') AS niveau,
       SERVERPROPERTY('Edition') AS editie;
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-win-installatielog
title: Oefenopdracht: Geinstalleerde applicaties op Windows Server vastleggen
category: oefenopdrachten
subcategory: Applicatie-installatie en updates
description: Oefen het vastleggen van geinstalleerde applicaties en versies op een Windows Server voor en na een installatie of update.
kind: template
platform: Windows Server
difficulty: beginner
tech: [Windows Server, PowerShell]
tags: [oefenopdracht, oefening, installatie, windows-server, powershell, updates, documentatie]
labs: [Windows Server 2022 VM, PowerShell als administrator, Testserver met geinstalleerde applicaties, Map om tekstbestanden op te slaan]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een momentopname maken van de geinstalleerde applicaties en hun versies. Met een vergelijking voor en na een update zie je direct wat er veranderd is.

## De opdracht
1. Open PowerShell als administrator op een testserver.
2. Maak een lijst van alle geinstalleerde programma's met naam en versie. Gebruik het voorbeeld hieronder.
3. Sla de uitvoer op als tekstbestand met de datum in de bestandsnaam.
4. Voer na een testinstallatie of update de lijst opnieuw uit en vergelijk beide bestanden.

## Beoordelingscriteria
- De lijst bevat naam en versie van alle programma's.
- Het bestand met de datum is correct opgeslagen.
- De vergelijking laat zien welke versies zijn veranderd.

## Verwachte uitkomst
Je hebt twee bestanden met de geinstalleerde applicaties en een korte notitie over de verschillen.

```powershell safe
Get-ItemProperty HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\* |
    Where-Object { $_.DisplayName } |
    Select-Object DisplayName, DisplayVersion |
    Sort-Object DisplayName
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-mariadb-update
title: Oefenopdracht: Versie van MariaDB controleren voor een updatevoorbereiding
category: oefenopdrachten
subcategory: Applicatie-installatie en updates
description: Oefen het vaststellen van de serverversie van MySQL of MariaDB als eerste stap van een veilige update.
kind: template
platform: MySQL/MariaDB
difficulty: beginner
tech: [MariaDB, mysql-client]
tags: [oefenopdracht, oefening, updates, mariadb, mysql, versiebeheer, voorbereiding]
labs: [MySQL of MariaDB VM, mysql-client, Beheeraccount, Internettoegang voor de releasepagina]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de versie van een MariaDB- of MySQL-server vaststellen. Zonder die kennis kun je geen goede keuze maken voor een update.

## De opdracht
1. Log in met de mysql-client met een beheeraccount.
2. Voer de versiequery uit die hieronder staat. Noteer het resultaat.
3. Zoek op welke versie de nieuwste onderhoudsrelease is voor jouw hoofdversie.
4. Schrijf vier regels op als voorbereiding: huidige versie, doelversie, back-up gemaakt (ja/nee) en de geplande tijd.

## Beoordelingscriteria
- De huidige versie is correct overgenomen.
- De doelversie is gebaseerd op een bron, niet op een gok.
- De voorbereiding bevat een back-up-controle als stap.

## Verwachte uitkomst
Je hebt een voorbereidingsnotitie die laat zien wat er bijgewerkt wordt en waarom.

```sql safe
SELECT VERSION();
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-pg-major-update
title: Oefenopdracht: Serverversie van PostgreSQL vaststellen voor een upgradeplan
category: oefenopdrachten
subcategory: Applicatie-installatie en updates
description: Oefen het vaststellen van de serverversie van PostgreSQL en het opstellen van een eenvoudig plan voor een upgrade naar een nieuwe hoofdversie.
kind: template
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, psql]
tags: [oefenopdracht, oefening, updates, postgresql, upgrade, versiebeheer, planning]
labs: [PostgreSQL VM, psql client, Testomgeving voor de upgrade, Internettoegang voor de documentatie]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de versie van een PostgreSQL-server vaststellen en een upgradeplan opstellen. Een hoofdversie-upgrade vraagt een andere aanpak dan een kleine update.

## De opdracht
1. Maak verbinding met de server via psql.
2. Voer de query uit die hieronder staat en noteer de serverversie.
3. Zoek op wat het verschil is tussen een minor update en een upgrade naar een nieuwe hoofdversie.
4. Schrijf een plan van vier stappen, waarbij de back-up en een testrestore vooraan staan.

## Beoordelingscriteria
- De serverversie is correct vastgelegd.
- Het verschil tussen minor update en hoofdversie-upgrade is juist beschreven.
- Het plan bevat een back-up en een controle op een testomgeving.

## Verwachte uitkomst
Je hebt een korte notitie met de huidige versie en een upgradeplan van vier stappen.

```sql safe
SHOW server_version;
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-sql-logins
title: Oefenopdracht: Serverlogins in SQL Server controleren
category: oefenopdrachten
subcategory: Gebruikers en toegang in databases
description: Oefen het opvragen van serverlogins in SQL Server en het signaleren van uitgeschakelde of verouderde accounts.
kind: template
platform: SQL Server
difficulty: beginner
tech: [SQL Server, SSMS]
tags: [oefenopdracht, oefening, gebruikersbeheer, logins, sql-server, toegangsbeheer, accounts]
labs: [Windows Server 2022 VM met SQL Server, SQL Server Management Studio SSMS, Beheeraccount, Testinstantie met bekende logins]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke serverlogins bestaan en welke daarvan uitgeschakeld zijn. Verouderde accounts zijn een veelvoorkomend beveiligingsrisico.

## De opdracht
1. Verbind met de instantie via SSMS met een beheeraccount.
2. Voer de query uit die hieronder staat. Let op de kolom met de accounttypen.
3. Markeer logins die uitgeschakeld zijn en logins die je niet direct kunt koppelen aan een persoon of dienst.
4. Schrijf per gemarkeerde login op welke actie je voorstelt. Voer die actie niet uit zonder overleg.

## Beoordelingscriteria
- Het overzicht bevat alle logins van het type SQL, Windows-gebruiker en groep.
- Uitgeschakelde logins zijn correct gemarkeerd.
- Voorgestelde acties zijn concreet en worden niet zonder overleg uitgevoerd.

## Verwachte uitkomst
Je hebt een lijst met serverlogins en een voorstel om verouderde accounts op te schonen.

```sql safe
SELECT name, type_desc, is_disabled
FROM sys.server_principals
WHERE type IN ('S', 'U', 'G');
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-mysql-rechten
title: Oefenopdracht: Rechten van een MySQL-account nakijken
category: oefenopdrachten
subcategory: Gebruikers en toegang in databases
description: Oefen het nakijken van de rechten van een MySQL- of MariaDB-account volgens het principe van minimale rechten.
kind: template
platform: MySQL/MariaDB
difficulty: gemiddeld
tech: [MySQL, MariaDB]
tags: [oefenopdracht, oefening, gebruikersbeheer, mysql, rechten, least-privilege, toegangsbeheer]
labs: [MySQL of MariaDB VM, mysql-client, Testaccount appgebruiker, Beheeraccount]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de rechten van een applicatieaccount controleren. Een applicatie heeft meestal alleen leesrechten of schrijfrechten op een paar tabellen nodig.

## De opdracht
1. Log in met een beheeraccount in de mysql-client.
2. Voer het commando uit dat hieronder staat. Vervang de accountnaam door een testaccount.
3. Vergelijk de rechten met wat de applicatie werkelijk nodig heeft. Schrijf die eisen eerst op.
4. Noteer welke rechten te ruim zijn en stel een beperkte set voor. Voer de wijziging niet uit zonder overleg.

## Beoordelingscriteria
- De rechten van het testaccount zijn volledig uitgelezen.
- De eisen van de applicatie staan los van de huidige rechten beschreven.
- Het voorstel bevat alleen de noodzakelijke rechten.

## Verwachte uitkomst
Je hebt een overzicht van de rechten van het testaccount met een voorstel voor een beperktere set.

```sql safe
SHOW GRANTS FOR 'appgebruiker'@'localhost';
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-pg-rollen
title: Oefenopdracht: Rollen en loginrechten in PostgreSQL overzien
category: oefenopdrachten
subcategory: Gebruikers en toegang in databases
description: Oefen het overzien van alle rollen in PostgreSQL en het herkennen van rollen met superuserrechten of loginrechten.
kind: template
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, psql]
tags: [oefenopdracht, oefening, gebruikersbeheer, postgresql, rollen, superuser, toegangsbeheer]
labs: [PostgreSQL VM, psql client, Account met leesrechten op de systeemcatalogus]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke rollen bestaan in PostgreSQL en welke daarvan kunnen inloggen of superuserrechten hebben. In PostgreSQL zijn gebruikers en groepen allebei rollen.

## De opdracht
1. Maak verbinding met de server via psql met een account dat leesrechten heeft op de systeemcatalogus.
2. Voer de query uit die hieronder staat.
3. Markeer rollen met superuserrechten en rollen die kunnen inloggen maar niet herkenbaar zijn.
4. Maak een lijst met aanbevelingen. Noem per aanbeveling de reden in een zin.

## Beoordelingscriteria
- Alle rollen staan in het overzicht.
- Superuserrechten en loginrechten zijn correct gemarkeerd.
- Elke aanbeveling heeft een reden.

## Verwachte uitkomst
Je hebt een overzicht van alle rollen met een lijst aanbevelingen om toegang te beperken.

```sql safe
SELECT rolname, rolcanlogin, rolsuper
FROM pg_roles
ORDER BY rolname;
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-sql-dbrollen
title: Oefenopdracht: Databasegebruikers en rollen in SQL Server nakijken
category: oefenopdrachten
subcategory: Gebruikers en toegang in databases
description: Oefen het opvragen van databasegebruikers en databaserollen in een SQL Server-database en het controleren van het standaardschema.
kind: template
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, SSMS]
tags: [oefenopdracht, oefening, gebruikersbeheer, databaserollen, sql-server, schema, toegangsbeheer]
labs: [Windows Server 2022 VM met SQL Server, SQL Server Management Studio SSMS, Testdatabase met gebruikers en rollen, Account met leesrechten]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke gebruikers en rollen op databaseniveau bestaan. Een login op serverniveau heeft pas toegang tot een database als er ook een databasegebruiker aan gekoppeld is.

## De opdracht
1. Open in SSMS de testdatabase. Gebruik een account met leesrechten.
2. Voer de query uit die hieronder staat. Let op het type per principal.
3. Controleer per gebruiker of het standaardschema logisch gekozen is. Schemas als dbo horen niet bij elke gebruiker.
4. Noteer gebruikers zonder duidelijke koppeling aan een login en bespreek die met de beheerder.

## Beoordelingscriteria
- Het overzicht bevat gebruikers en rollen met hun type.
- Het standaardschema is per gebruiker genoteerd.
- Gebruikers zonder koppeling zijn gesignaleerd.

## Verwachte uitkomst
Je hebt een overzicht van de databasegebruikers en rollen, met de vragen die je aan de beheerder wilt stellen.

```sql safe
SELECT name, type_desc, default_schema_name
FROM sys.database_principals
WHERE type IN ('S', 'U', 'R');
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-sql-backuphistorie
title: Oefenopdracht: Back-uphistorie van SQL Server uitlezen
category: oefenopdrachten
subcategory: Back-up en herstel
description: Oefen het uitlezen van de back-uphistorie van SQL Server uit de msdb-database om te controleren of back-ups draaien.
kind: template
platform: SQL Server
difficulty: beginner
tech: [SQL Server, SSMS]
tags: [oefenopdracht, oefening, back-up, herstel, sql-server, msdb, controle]
labs: [Windows Server 2022 VM met SQL Server, SQL Server Management Studio SSMS, Account met leesrechten op msdb, Database met back-uphistorie]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert of back-ups echt draaien, en niet alleen op papier staan. De back-uphistorie in msdb laat zien wat er wanneer is gemaakt.

## De opdracht
1. Verbind met de instantie via SSMS met een account met leesrechten op msdb.
2. Voer de query uit die hieronder staat. In de kolom type betekent D een volledige back-up, I een differentiele back-up en L een logback-up.
3. Controleer per database of er recent een volledige back-up is gemaakt. Bepaal zelf wat recent is volgens het beleid van de organisatie.
4. Noteer databases zonder back-up in de gekozen periode en meld die aan de beheerder.

## Beoordelingscriteria
- De laatste back-ups per database zijn correct uitgelezen.
- Het type back-up is juist geinterpreteerd.
- Databases zonder recente back-up staan op de lijst met melding.

## Verwachte uitkomst
Je weet per database of er recent een back-up is gemaakt en welke databases aandacht nodig hebben.

```sql safe
SELECT TOP 10 database_name, type, backup_finish_date
FROM msdb.dbo.backupset
ORDER BY backup_finish_date DESC;
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-sql-restoretest
title: Oefenopdracht: Een back-up herstellen op een testomgeving
category: oefenopdrachten
subcategory: Back-up en herstel
description: Oefen het herstellen van een SQL Server-back-up naar een testdatabase en het controleren van de integriteit van het resultaat.
kind: template
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, SSMS]
tags: [oefenopdracht, oefening, herstel, restore, sql-server, integriteit, testomgeving]
labs: [Windows Server 2022 VM met SQL Server, SQL Server Management Studio SSMS, Recente volledige back-up van een niet-productiedatabase, Testserver met voldoende schijfruimte]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert of een back-up echt bruikbaar is door hem te herstellen. Een back-up die nooit getest is, is geen zekerheid.

## De opdracht
1. Kies een recente volledige back-up van een niet-productiedatabase. Gebruik de back-uphistorie om die te vinden.
2. Herstel de back-up onder een andere databasenaam op een testserver, zodat de bestaande database niet wordt overschreven.
3. Controleer de integriteit van de herstelde database met DBCC CHECKDB. Zoek zelf de juiste syntaxis op in de documentatie.
4. Noteer de hersteltijd, de uitkomst van de controle en de problemen die je tegenkwam.

## Beoordelingscriteria
- De back-up is hersteld onder een nieuwe naam zonder de bron te overschrijven.
- De integriteitscontrole is uitgevoerd en het resultaat is genoteerd.
- De hersteltijd en eventuele problemen zijn vastgelegd.

## Verwachte uitkomst
Je hebt bewijs dat de back-up herstelbaar is, met een korte notitie over tijd en resultaat.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-mysql-logische-backup
title: Oefenopdracht: Logische back-up van een MySQL-database maken en controleren
category: oefenopdrachten
subcategory: Back-up en herstel
description: Oefen het maken van een logische back-up van een MySQL- of MariaDB-database en het controleren of het bestand compleet is.
kind: template
platform: MySQL/MariaDB
difficulty: gemiddeld
tech: [MySQL, mysqldump]
tags: [oefenopdracht, oefening, back-up, herstel, mysql, mysqldump, controle]
labs: [MySQL of MariaDB VM, mysqldump, Testdatabase, Aparte opslaglocatie voor het bestand]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een logische back-up maken van een MySQL-database en controleren of het bestand compleet is. Een back-upbestand dat half geschreven is, helpt je bij een herstel niet.

## De opdracht
1. Kies een testdatabase. Maak de back-up nooit op een productieserver zonder overleg.
2. Gebruik mysqldump met de optie --single-transaction, zodat de back-up een consistent beeld geeft van InnoDB-tabellen. Zoek de precieze syntaxis zelf op in de documentatie.
3. Controleer of het bestand is aangemaakt en of het einde ervan een regel bevat die aangeeft dat de dump compleet is.
4. Noteer de bestandsgrootte en het tijdstip. Bewaar het bestand op een andere locatie dan de database zelf.

## Beoordelingscriteria
- De back-up is gemaakt met de juiste opties voor een consistente dump.
- De volledigheid van het bestand is gecontroleerd.
- Het bestand is opgeslagen op een aparte locatie.

## Verwachte uitkomst
Je hebt een logische back-up van de testdatabase, met een korte notitie over grootte, tijdstip en controle.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-pg-standby
title: Oefenopdracht: Herstelstatus van een PostgreSQL-server controleren
category: oefenopdrachten
subcategory: Back-up en herstel
description: Oefen het vaststellen of een PostgreSQL-server een primaire server of een standby is, als onderdeel van een herstelplan.
kind: template
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, psql]
tags: [oefenopdracht, oefening, herstel, postgresql, standby, replicatie, herstelplan]
labs: [Twee PostgreSQL VM's als replicatiepaar, psql client, Toegang tot beide servers]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert of een PostgreSQL-server schrijfbaar is of alleen een kopie ontvangt. Bij een storing moet je weten welke server de bron is voordat je iets omschakelt.

## De opdracht
1. Maak verbinding met elke server in het replicatiepaar via psql.
2. Voer de query uit die hieronder staat op elke server.
3. Noteer welke server false teruggeeft (primaire) en welke true (standby).
4. Schrijf op wat je zou doen als de primaire server niet bereikbaar is. Voer geen omschakeling uit zonder overleg.

## Beoordelingscriteria
- De rol van elke server is correct vastgesteld.
- De interpretatie van false en true is juist.
- Het herstelvoorstel bevat een controle vóór een omschakeling.

## Verwachte uitkomst
Je weet per server of die primair of standby is, en hebt een herstelvoorstel dat je met de beheerder kunt bespreken.

```sql safe
SELECT pg_is_in_recovery();
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-sql-blokkades
title: Oefenopdracht: Geblokkeerde sessies in SQL Server opsporen
category: oefenopdrachten
subcategory: Prestaties en logging
description: Oefen het opsporen van actieve requests en blokkades in SQL Server met de dynamische beheerweergave sys.dm_exec_requests.
kind: template
platform: SQL Server
difficulty: gemiddeld
tech: [SQL Server, SSMS]
tags: [oefenopdracht, oefening, prestaties, blokkades, sql-server, wachttijden, logging]
labs: [Windows Server 2022 VM met SQL Server, SQL Server Management Studio SSMS, Testdatabase met testtabel, Twee SSMS-vensters]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert zien welke sessies op dit moment wachten op een andere sessie. Blokkades zijn een vaak voorkomende oorzaak van trage applicaties.

## De opdracht
1. Verbind met de testinstantie via SSMS met een account dat de beheerweergave mag lezen.
2. Voer de query uit die hieronder staat. Gebruikersessies hebben een session_id hoger dan 50.
3. Let op de kolom blocking_session_id. Een waarde ongelijk aan 0 betekent dat een sessie wacht.
4. Maak een testblokkade door in twee vensters een transactie te openen, en controleer of de query die blokkade toont.

## Beoordelingscriteria
- De query toont actieve requests met hun status en wachttype.
- De blokkade is correct herkend in het resultaat.
- De testblokkade is afgesloten, zodat er geen transactie open blijft.

## Verwachte uitkomst
Je kunt in een testomgeving een blokkade vinden en aanwijzen welke sessie wacht op welke.

```sql safe
SELECT session_id, status, blocking_session_id, wait_type, wait_time
FROM sys.dm_exec_requests
WHERE session_id > 50;
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-mysql-slowlog
title: Oefenopdracht: Slow query log van MySQL instellen en controleren
category: oefenopdrachten
subcategory: Prestaties en logging
description: Oefen het controleren van de slow query log van MySQL of MariaDB om trage queries vast te leggen voor analyse.
kind: template
platform: MySQL/MariaDB
difficulty: gemiddeld
tech: [MySQL, MariaDB]
tags: [oefenopdracht, oefening, prestaties, slow-query-log, mysql, logging, optimalisatie]
labs: [MySQL of MariaDB VM, mysql-client, Beheeraccount, Testomgeving]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert of de slow query log aan staat en welke drempel gebruikt wordt. Zonder deze log is het moeilijk om te bepalen welke queries de server belasten.

## De opdracht
1. Log in met de mysql-client met een beheeraccount.
2. Voer de twee opdrachten uit die hieronder staan. Noteer de waarde van slow_query_log en van long_query_time.
3. Zoek op wat de standaardwaarde van long_query_time is en vergelijk die met de waarde op jouw server.
4. Beschrijf in een paar zinnen welke instelling je in een testomgeving zou aanpassen en waarom. Pas de instelling niet zelf aan op een productieserver.

## Beoordelingscriteria
- De waarden van slow_query_log en long_query_time zijn correct vastgelegd.
- De vergelijking met de standaardwaarde is juist.
- De voorgestelde wijziging is onderbouwd.

## Verwachte uitkomst
Je weet of de slow query log actief is en welke drempel geldt, met een onderbouwd voorstel voor aanpassing.

```sql safe
SHOW VARIABLES LIKE 'slow_query_log%';
SHOW VARIABLES LIKE 'long_query_time';
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-pg-sessies
title: Oefenopdracht: Actieve sessies en wachtgebeurtenissen in PostgreSQL bekijken
category: oefenopdrachten
subcategory: Prestaties en logging
description: Oefen het bekijken van actieve sessies in PostgreSQL met de systeemweergave pg_stat_activity om trage of vastgelopen queries te vinden.
kind: template
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, psql]
tags: [oefenopdracht, oefening, prestaties, postgresql, pg-stat-activity, logging, wachtgebeurtenissen]
labs: [PostgreSQL VM, psql client, Tweede psql-venster, Account met leesrechten op pg_stat_activity]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert zien welke sessies op dit moment werk doen of wachten. Met die informatie kun je een trage query snel terugvinden.

## De opdracht
1. Maak verbinding met de testserver via psql met een account dat de weergave mag lezen.
2. Voer de query uit die hieronder staat. Sessies met de status idle laten we bewust weg.
3. Let op de kolom wait_event_type. Een waarde betekent dat de sessie op iets wacht, zoals een vergrendeling of schijf-io.
4. Start in een tweede venster een langere query en controleer of die in het resultaat verschijnt. Sluit daarna de testquery af.

## Beoordelingscriteria
- De query toont alleen actieve sessies met status, gebruiker en query.
- Wachtgebeurtenissen zijn correct geinterpreteerd.
- De testquery is afgesloten en laat geen sessie open staan.

## Verwachte uitkomst
Je kunt een actieve query in een testomgeving vinden en beschrijven wat die doet en waarop die wacht.

```sql safe
SELECT pid, usename, state, wait_event_type, query
FROM pg_stat_activity
WHERE state <> 'idle';
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-appdb-win-eventlog
title: Oefenopdracht: Fouten uit het Windows-eventlog voor databases nakijken
category: oefenopdrachten
subcategory: Prestaties en logging
description: Oefen het ophalen van de recente fouten uit het Application-eventlog van een Windows Server die bij een databaseservice horen.
kind: template
platform: Windows Server
difficulty: beginner
tech: [Windows Server, PowerShell]
tags: [oefenopdracht, oefening, logging, eventlog, windows-server, foutanalyse, monitoring]
labs: [Windows Server 2022 VM, PowerShell als administrator, Databaseservice met eventmeldingen, Testserver]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de recente foutmeldingen in het Windows-eventlog lezen. Veel storingen rond een databaseservice zijn daar als eerste zichtbaar.

## De opdracht
1. Open PowerShell als administrator op de testserver.
2. Voer het commando uit dat hieronder staat. Het haalt de twintig meest recente fouten op uit het Application-log.
3. Zoek in het resultaat naar meldingen van de databaseservice. Noteer de tijd, de bron en het eventnummer.
4. Zoek per gevonden melding op wat het eventnummer betekent. Beschrijf in een zin wat je zou controleren.

## Beoordelingscriteria
- Het resultaat bevat de twintig meest recente fouten.
- Meldingen van de databaseservice zijn herkend en genoteerd.
- Per melding is een concrete controle beschreven.

## Verwachte uitkomst
Je hebt een korte lijst met recente databasefouten uit het eventlog, met per melding een controlestap.

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='Application'; Level=2} -MaxEvents 20 |
    Select-Object TimeCreated, ProviderName, Id, Message
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.
