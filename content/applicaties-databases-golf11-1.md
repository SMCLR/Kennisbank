---
id: appdb-tools-dbeaver-pgadmin-phpmyadmin-veilig
title: Grafische databasebeheertools vergeleken: DBeaver, pgAdmin, phpMyAdmin en Adminer veilig gebruiken
category: applicaties-databases
subcategory: databasebeheer-tools
description: Vergelijkt vier grafische databasetools en laat zien hoe je ze versleuteld verbindt zonder een webinterface publiek open te zetten.
kind: reference
platform: Windows en Linux (PostgreSQL, MySQL, MariaDB)
difficulty: gemiddeld
tech: [DBeaver, pgAdmin, phpMyAdmin, Adminer]
tags: [dbeaver, pgadmin, phpmyadmin, adminer, ssh-tunnel, tls, databasebeheer]
wp: [B1-K1-W2, P2-K1-W2]
status: general
source: DBeaver documentatie | https://dbeaver.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kies een passende grafische beheertool en voorkom dat het gemak ervan een open achterdeur naar de database wordt.

## Vergelijking

| Tool | Vorm | Databases | Handig voor |
| --- | --- | --- | --- |
| DBeaver | Desktopprogramma | Veel soorten, via JDBC-drivers | Beheerder met meerdere databaseplatforms |
| pgAdmin 4 | Desktop of webserver | PostgreSQL | Uitgebreid PostgreSQL-beheer |
| phpMyAdmin | Webapplicatie (PHP) | MySQL en MariaDB | Webhosting |
| Adminer | Eén PHP-bestand | Onder meer MySQL, MariaDB, PostgreSQL, SQLite | Tijdelijk, licht beheer |

Een desktoptool voegt geen webdienst toe aan de server en heeft daarom meestal de voorkeur.

## Verbinden via een SSH-tunnel

DBeaver en pgAdmin hebben in de verbindingsinstellingen een tabblad voor een SSH-tunnel. Handmatig kan ook:

```bash safe
ssh -N -L 127.0.0.1:15432:127.0.0.1:5432 beheerder@db01.contoso.local
```

Verbind de tool daarna met `127.0.0.1`, poort `15432`. De database hoeft dan alleen op localhost te luisteren.

## TLS bij een directe verbinding

Controleer ook het certificaat, niet alleen de versleuteling. Bij PostgreSQL gebruik je `verify-full`:

```bash safe
psql "host=db01.contoso.local dbname=shop user=rapport sslmode=verify-full sslrootcert=ca.crt"
```

In DBeaver en pgAdmin stel je dit in bij de SSL-instellingen van de verbinding.

## Webtools afschermen

Publiceer een container alleen op localhost en benader hem via een tunnel naar poort 8080:

```bash change
docker run -d --name adminer -p 127.0.0.1:8080:8080 adminer
```

Voor phpMyAdmin op Apache vervang je in het `<Directory>`-blok de bestaande toegangsregel door `Require local`. Zet je de regel er alleen naast `Require all granted`, dan blijft iedereen toegang houden. Achter een reverse proxy op dezelfde server komt elk verzoek lokaal binnen en beperkt de regel niets; filter dan op de proxy.

Gebruik in elke tool een persoonlijk account met minimale rechten, geen `root` of `postgres`. Verwijder een tijdelijke Adminer na afloop.

## Controle achteraf

- Controleer op welk adres de webpoort luistert; verwacht `127.0.0.1` bij de container:

```bash safe
sudo ss -tlnp
```

- Open de beheer-URL vanaf een andere computer. Dat moet mislukken of `403 Forbidden` geven.
- Controleer in een PostgreSQL-sessie zonder tunnel of TLS actief is:

```sql safe
SELECT ssl, version FROM pg_stat_ssl WHERE pid = pg_backend_pid();
```

---
id: appdb-access-naar-sql-server-ssma-migratie
title: Microsoft Access-database migreren naar SQL Server met SQL Server Migration Assistant (SSMA)
category: applicaties-databases
subcategory: migratie
description: Stappenplan om Access-tabellen met SSMA naar SQL Server te verplaatsen en de Access-frontend met gekoppelde tabellen te blijven gebruiken.
kind: procedure
platform: Windows (Microsoft Access, SQL Server)
difficulty: gemiddeld
tech: [Microsoft Access, SQL Server, SSMA]
tags: [access, ssma, migratie, sql server, gekoppelde tabellen, accdb]
wp: [B1-K1-W2, P2-K1-W2]
status: general
source: Microsoft Learn SSMA for Access | https://learn.microsoft.com/en-us/sql/ssma/access/sql-server-migration-assistant-for-access-accesstosql | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verplaats de gegevens van een gegroeide Access-database naar SQL Server, terwijl gebruikers hun vertrouwde formulieren en rapporten houden.

## Voorbereiding

1. Laat alle gebruikers de database sluiten en maak een kopie van het `.accdb`- of `.mdb`-bestand. Werk verder op een werkkopie.
2. Geef elke tabel een primaire sleutel; zonder unieke sleutel is een gekoppelde tabel in Access meestal alleen-lezen.
3. Installeer SSMA for Access vanaf de downloadpagina van Microsoft en controleer de vereisten, waaronder de Access-database-engine.
4. Maak een lege doeldatabase:

```sql change
CREATE DATABASE Orders;
```

## Migreren met SSMA

1. Maak een nieuw project en kies de juiste SQL Server-versie als doel.
2. Voeg de werkkopie toe met **Add Databases**.
3. Maak met **Create Report** een beoordelingsrapport en los de gemelde fouten op.
4. Verbind met **Connect to SQL Server**.
5. Kies **Convert Schema** en controleer de voorgestelde tabellen en datatypen.
6. Klik rechts op de doeldatabase en kies **Synchronize with Database**; nu pas ontstaan de objecten op de server.
7. Selecteer de tabellen en kies **Migrate Data**.
8. Klik rechts op de tabellen in de Access-verkenner en kies **Link Tables**.

SSMA hernoemt de lokale tabel (met `$local` in de naam) en zet onder de oude naam een koppeling neer.

## Aandachtspunten

| Onderdeel | Controle |
| --- | --- |
| AutoNummering | Is het een `IDENTITY`-kolom geworden? |
| Ja/Nee | Wordt `bit`; controleer lege waarden en filters |
| Datum/tijd | Controleer ongeldige of afwijkende datums |
| Query's en VBA | Blijven in Access; test ze op werking en snelheid |
| Schrijfconflicten | Overweeg een `rowversion`-kolom per tabel |

## Rechten voor gebruikers

Geef een Windows-groep alleen lees- en schrijfrechten:

```sql change
USE Orders;
CREATE LOGIN [CONTOSO\GG-Orders] FROM WINDOWS;
CREATE USER [CONTOSO\GG-Orders] FOR LOGIN [CONTOSO\GG-Orders];
ALTER ROLE db_datareader ADD MEMBER [CONTOSO\GG-Orders];
ALTER ROLE db_datawriter ADD MEMBER [CONTOSO\GG-Orders];
```

Verspreid daarna de aangepaste frontend, bij voorkeur als eigen kopie per gebruiker. Controleer op elke werkplek of het gebruikte ODBC-stuurprogramma aanwezig is.

## Controle achteraf

- Vergelijk per tabel het aantal rijen in Access met dat in SQL Server:

```sql safe
SELECT t.name, SUM(p.rows) AS rijen
FROM sys.tables AS t
JOIN sys.partitions AS p ON p.object_id = t.object_id AND p.index_id IN (0, 1)
GROUP BY t.name
ORDER BY t.name;
```

- Voeg met een gewoon gebruikersaccount een testrecord toe via een formulier, wijzig het en zoek het terug in SQL Server.
- Draai de belangrijkste rapporten en vergelijk de totalen met de oude kopie.
- Neem de nieuwe database op in de back-upplanning en test een herstel.

---
id: appdb-oracle-sqlplus-listener-tnsnames-basis
title: Oracle Database basis voor beheerders: SQL*Plus, listener en tnsnames.ora
category: applicaties-databases
subcategory: oracle
description: Introductie in verbinden met SQL*Plus, de listener controleren met lsnrctl en verbindingsnamen instellen in tnsnames.ora.
kind: reference
platform: Linux en Windows (Oracle Database 19c en nieuwer)
difficulty: beginner
tech: [Oracle Database, SQL*Plus, Oracle Net]
tags: [oracle, sqlplus, listener, lsnrctl, tnsnames, service name, pdb]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Oracle Database documentatie | https://docs.oracle.com/en/database/oracle/oracle-database/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Controleer of een Oracle-database draait en bereikbaar is, en begrijp hoe een client via een verbindingsnaam bij de juiste service uitkomt.

## Lokaal verbinden met SQL*Plus

Op de databaseserver, met een account in de beheerdersgroep van Oracle en met `ORACLE_HOME` en `ORACLE_SID` goed ingesteld:

```bash safe
sqlplus / as sysdba
```

`SYSDBA` heeft volledige rechten; gebruik het alleen voor beheer. Bekijk de toestand:

```sql safe
SELECT instance_name, status FROM v$instance;
SELECT name, open_mode FROM v$database;
SHOW PDBS
```

`SHOW PDBS` toont de pluggable databases van een containerdatabase. Via het netwerk kun je zonder `tnsnames.ora` verbinden; SQL*Plus vraagt dan om het wachtwoord:

```bash safe
sqlplus rapport@//db01.contoso.local:1521/orclpdb1
```

## De listener controleren

De listener neemt netwerkverbindingen aan, standaard op TCP-poort 1521.

```bash safe
lsnrctl status
lsnrctl services
```

Staat de listener uit, start hem dan:

```bash change
lsnrctl start
```

Een database meldt haar services zelf bij de listener aan. Ontbreekt een service kort na een herstart, dan kun je als `SYSDBA` de registratie direct uitvoeren:

```sql change
ALTER SYSTEM REGISTER;
```

## tnsnames.ora

Dit clientbestand staat standaard in `$ORACLE_HOME/network/admin`, of in de map uit de variabele `TNS_ADMIN`.

```text
SHOPDB =
  (DESCRIPTION =
    (ADDRESS = (PROTOCOL = TCP)(HOST = db01.contoso.local)(PORT = 1521))
    (CONNECT_DATA =
      (SERVICE_NAME = orclpdb1)
    )
  )
```

Daarna verbind je met `sqlplus rapport@SHOPDB`.

## Veelvoorkomende meldingen

| Melding | Waar kijken |
| --- | --- |
| ORA-12154 | Naam niet gevonden: spelling, `TNS_ADMIN`, haakjes |
| ORA-12541 | Geen listener: host, poort, listenerstatus, firewall |
| ORA-12514 | Listener kent de service niet: `lsnrctl services`, PDB geopend? |
| ORA-01017 | Gebruikersnaam of wachtwoord onjuist |

## Controle achteraf

- Test of de naam wordt gevonden en de listener antwoordt:

```bash safe
tnsping SHOPDB
```

- `tnsping` bewijst niet dat de database open is. Log daarom ook echt in en voer uit:

```sql safe
SELECT SYS_CONTEXT('USERENV', 'SERVICE_NAME') AS service FROM dual;
```
