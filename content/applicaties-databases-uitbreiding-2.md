---
id: mysql-mariadb-installatie-beheer-cli
title: MySQL en MariaDB: installatie en basisbeheer via de CLI
category: applicaties-databases
subcategory: MySQL / MariaDB
description: MySQL of MariaDB installeren op Linux, initieel beveiligen, configureren voor lokale of netwerktoegang en dagelijks beheren via de opdrachtregelclient.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS, Debian 12, Windows
version: MySQL 8.0/8.4, MariaDB 10.6/10.11/11.x
difficulty: gemiddeld
tech: [MySQL, MariaDB, Linux, SQL, systemd]
tags: [mysql, mariadb, installatie, cli, mariadb-secure-installation, mysql_secure_installation, bind-address, my.cnf, 3306, show databases, show tables, show processlist, status, service, apt, unix_socket, auth_socket, databasebeheer]
wp: [B1-K3-W1, B1-K3-W2, P2-K1-W3]
related: [sql-gebruikers-rollen-rechten, sql-backup-restore, sql-select-basis, postgresql-psql-basis, linux-systemctl-journalctl, linux-ufw-firewall]
rights: sudo/root op Linux voor installatie en configuratie; databasebeheeraccount voor CLI-beheer
status: official
errorcodes: [1044, 1045, 1130, 2002, 2003]
source: MySQL Reference Manual | https://dev.mysql.com/doc/ | official | niet live gecontroleerd (2026-12)
source: MariaDB Documentation | https://mariadb.com/kb/en/documentation/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Met MySQL en MariaDB draai je een veelgebruikte open-source relationele database voor webapplicaties, CMS-systemen (zoals WordPress of Nextcloud) en interne bedrijfssoftware. Op Linux-servers beheer je de databaseserver meestal zonder grafische omgeving via de opdrachtregelclient (`mariadb` of `mysql`) en configuratiebestanden onder `/etc/mysql/`.

## Wanneer gebruik je dit?

- Je richt een nieuwe applicatie- of databaseserver in op Ubuntu of Debian.
- Je wilt de status, actieve verbindingen en databases op een bestaande MySQL- of MariaDB-server controleren via SSH.
- Je moet een databaseserver voorbereiden zodat een aparte applicatieserver via het netwerk verbinding mag maken op TCP-poort `3306`.

## MySQL versus MariaDB in de praktijk

MariaDB is ontstaan als fork van MySQL. De SQL-basis en het clientprotocol komen sterk overeen, maar op bestands- en serviceniveau zijn er belangrijke verschillen voor het beheer:

| Onderdeel | MySQL (Ubuntu) | MariaDB (Ubuntu / Debian) |
|---|---|---|
| APT-pakketnaam | `mysql-server` | `mariadb-server` |
| Systemd-service | `mysql` | `mariadb` |
| CLI-client | `mysql` | `mariadb` (vaak symlink `mysql`) |
| Beveiligingsscript | `mysql_secure_installation` | `mariadb-secure-installation` |
| Serverconfiguratie | `/etc/mysql/mysql.conf.d/mysqld.cnf` | `/etc/mysql/mariadb.conf.d/50-server.cnf` |
| Lokale root-authenticatie | `auth_socket` (standaard op Ubuntu) | `unix_socket` (standaard op Ubuntu/Debian) |

## Installeren en basisbeveiliging op Linux

Werk eerst de pakketlijst bij en installeer MariaDB (vervang `mariadb-server` door `mysql-server` als de applicatie specifiek MySQL vereist).

```bash change admin
sudo apt update
sudo apt install -y mariadb-server
```

Controleer of de service direct actief is en bij opstarten automatisch start:

```bash safe admin
sudo systemctl status mariadb --no-pager
sudo systemctl is-enabled mariadb
```

Voer daarna het interactieve beveiligingsscript uit om testdatabases, anonieme gebruikers en externe root-aanmelding te verwijderen:

```bash change admin
sudo mariadb-secure-installation
```

Tijdens het script doorloop je meestal deze keuzes:

1. **Switch to unix_socket authentication?** — Laat `unix_socket` actief op Linux, zodat alleen het Linux-`root`-account (via `sudo mariadb`) zonder apart wachtwoord als database-root kan aanmelden.
2. **Remove anonymous users?** — Kies `Y`.
3. **Disallow root login remotely?** — Kies `Y` (beheer via SSH of een apart beheeraccount met beperkte rechten).
4. **Remove test database and access to it?** — Kies `Y`.
5. **Reload privilege tables now?** — Kies `Y`.

> [!VERIFIEER] Bij MySQL 8 op Ubuntu 22.04/24.04 kan `sudo mysql_secure_installation` een foutmelding geven wanneer je een root-wachtwoord wilt instellen terwijl `auth_socket` nog actief is. Controleer in dat geval de Ubuntu-documentatie voor jouw versie of pas `root` eerst aan met `ALTER USER` als je wachtwoordauthenticatie voor root nodig hebt.

## Verbinden met de CLI

Op de server zelf meld je lokaal via de Unix-socket aan:

```bash safe admin
sudo mariadb
```

Verbinden vanaf een andere machine (of met een specifiek applicatie- of beheeraccount over TCP):

```bash safe
mariadb -h 10.10.20.15 -P 3306 -u app_beheer -p webshop
```

Let op het verschil tussen `-P` (hoofdletter: TCP-poortnummer) en `-p` (kleine letter: vraag interactief om het wachtwoord). Voor MySQL gebruik je dezelfde vlaggen met het commando `mysql`.

> [!WAARSCHUWING] Typ nooit een wachtwoord direct achter `-p` op de commandoregel (zoals `-pGeheim123`). Het wachtwoord belandt dan in je shellgeschiedenis (`~/.bash_history`) en is tijdelijk zichtbaar in `ps aux`. Gebruik altijd `-p` zonder waarde of een afgeschermd `~/.my.cnf`-bestand met `chmod 600 ~/.my.cnf`.

Voor beheerscripts kun je inloggegevens in een persoonlijk optiebestand `~/.my.cnf` opslaan:

```ini change
[client]
host=10.10.20.15
port=3306
user=app_beheer
password=VERVANG_DOOR_STERK_WACHTWOORD
```

Scherm dit bestand direct af zodat alleen je eigen gebruiker het kan lezen:

```bash change
chmod 600 ~/.my.cnf
```

## Veelgebruikte CLI-beheercommando's

Binnen een interactieve sessie eindigt elk SQL-commando op een puntkomma (`;`). Sluit je een opdracht af met `\G` in plaats van `;`, dan toont de client de uitvoer verticaal (overzichtelijk bij brede tabellen).

| Commando | Functie |
|---|---|
| `STATUS;` of `\s` | Versie, huidige gebruiker, database, uptime en karakterset tonen |
| `SHOW DATABASES;` | Alle zichtbare databases opsommen |
| `USE databasenaam;` | Overschakelen naar een database |
| `SHOW TABLES;` | Alle tabellen in de actieve database tonen |
| `DESCRIBE tabelnaam;` | Kolommen, datatypes en sleutels van een tabel tonen |
| `SHOW PROCESSLIST;` | Actieve verbindingen en lopende queries bekijken |
| `SHOW VARIABLES LIKE 'bind_address';` | Serverinstelling controleren |
| `SHOW GLOBAL STATUS LIKE 'Threads_connected';` | Aantal open verbindingen opvragen |
| `SELECT VERSION(), USER(), CURRENT_USER();` | Versie, aangevraagde gebruiker en werkelijke accountmatch tonen |
| `EXIT;` of `\q` | De CLI-sessie verlaten |

Voorbeeld van een snelle statuscontrole binnen de CLI:

```sql safe
SELECT VERSION(), CURRENT_USER();
SHOW DATABASES;
USE webshop;
SHOW TABLES;
SHOW PROCESSLIST;
```

Een losse query niet-interactief uitvoeren (handig voor monitoring of scripts) met `-e`:

```bash safe admin
sudo mariadb -e "SHOW GLOBAL STATUS LIKE 'Uptime';"
```

Een SQL-bestand inlezen (wijzigt de doeldatabase):

```bash change
mariadb -h 10.10.20.15 -u app_beheer -p webshop < migratie.sql
```

## Netwerktoegang veilig configureren

Standaard luistert MariaDB/MySQL alleen op `127.0.0.1` (loopback). Moet een aparte applicatieserver (bijvoorbeeld `SRV-APP01` op `10.10.20.10`) verbinding maken met databaseserver `SRV-DB01` (`10.10.20.15`), pas dan `bind-address` aan in het configuratiebestand (bij MariaDB `/etc/mysql/mariadb.conf.d/50-server.cnf`, bij MySQL `/etc/mysql/mysql.conf.d/mysqld.cnf`):

```ini change admin
[mysqld]
bind-address = 10.10.20.15
port = 3306
```

Herstart de service na de wijziging en open poort `3306` in de firewall uitsluitend voor het IP-adres van de applicatieserver (zie ook het artikel over `ufw`):

```bash change admin
sudo systemctl restart mariadb
sudo ufw allow from 10.10.20.10 to any port 3306 proto tcp
```

Maak vervolgens een specifiek applicatieaccount aan met alleen de benodigde rechten vanaf `10.10.20.10` (zie het artikel over databasegebruikers, rollen en rechten voor `CREATE USER` en `GRANT`).

> [!TIP] Zet `bind-address` bij voorkeur op het interne server-IP (zoals `10.10.20.15`) en niet op `0.0.0.0`, zodat de database nooit per ongeluk op een publieke netwerkinterface luistert.

## Voorbeelduitvoer

Voorbeeld van `\s` (`STATUS`) en `SHOW PROCESSLIST` op de fictieve server `SRV-DB01` (`10.10.20.15`):

```text output
MariaDB [(none)]> \s
--------------
mariadb from 11.4.2-MariaDB, client 15.2 for debian-linux-gnu (x86_64)
Connection id:          42
Current database:
Current user:           root@localhost
SSL:                    Not in use
Current pager:          stdout
Using outfile:          ''
Server:                 MariaDB
Server version:         10.11.8-MariaDB-0ubuntu0.24.04.1 Ubuntu 24.04
Protocol version:       10
Connection:             Localhost via UNIX socket
Server characterset:    utf8mb4
Db     characterset:    utf8mb4
Client characterset:    utf8mb4
Uptime:                 4 days 3 hours 18 min 12 sec

MariaDB [(none)]> SHOW PROCESSLIST;
+----+------------+------------------+---------+---------+------+-------+------------------+
| Id | User       | Host             | db      | Command | Time | State | Info             |
+----+------------+------------------+---------+---------+------+-------+------------------+
| 39 | app_beheer | 10.10.20.10:5124 | webshop | Sleep   |   14 |       | NULL             |
| 42 | root       | localhost        | NULL    | Query   |    0 | init  | SHOW PROCESSLIST |
+----+------------+------------------+---------+---------+------+-------+------------------+
```

## Veelvoorkomende fouten

- **`ERROR 2002 (HY000): Can't connect to local server through socket '/run/mysqld/mysqld.sock'`** — De service draait niet of de client zoekt op een verkeerd socketpad. Controleer `sudo systemctl status mariadb` en bekijk de foutlog met `sudo journalctl -u mariadb -n 50`.
- **`ERROR 2003 (HY000): Can't connect to server on '10.10.20.15' (111)`** — Connection refused: de server luistert nog op `127.0.0.1` (`bind-address`), de service is gestopt of een firewall blokkeert TCP `3306`.
- **`ERROR 1045 (28000): Access denied for user 'root'@'localhost'`** — Verkeerd wachtwoord, of je probeerde zonder `sudo` aan te melden op een account dat `unix_socket`/`auth_socket` gebruikt.
- **`ERROR 1130 (HY000): Host '10.10.20.10' is not allowed to connect to this MariaDB server`** — Er bestaat nog geen databasegebruiker die vanaf dat client-IP mag aanmelden (bijvoorbeeld `'app_beheer'@'10.10.20.10'`).
- **`ERROR 1044 (42000): Access denied for user ... to database`** — De gebruiker kan wel inloggen maar mist `GRANT`-rechten op de gekozen database.
- **De prompt verandert naar `->` en er gebeurt niets** — Je bent de afsluitende puntkomma (`;`) vergeten. Typ `;` en druk op Enter, of annuleer de invoer met `\c`.

## Controle achteraf

Voer na installatie of configuratiewijziging deze controles uit:

```bash safe admin
sudo systemctl is-active mariadb
sudo ss -tulpn | grep 3306
sudo mariadb -e "SELECT VERSION(), @@bind_address, @@character_set_server;"
```

1. De service rapporteert `active`.
2. `ss -tulpn` toont dat `mariadbd` of `mysqld` alleen op het bedoelde IP-adres (lokaal `127.0.0.1` of het interne netwerk-IP) luistert.
3. Een testverbinding vanaf de applicatieserver slaagt met het applicatieaccount (en niet als `root`).
4. In `sudo journalctl -u mariadb --since "10 minutes ago"` staan geen kritieke fouten.

---
id: sqlite-basis-cli-beheer
title: SQLite basisbeheer met de sqlite3 CLI
category: applicaties-databases
subcategory: SQLite
description: SQLite-databases openen, inspecteren, exporteren, veilig online back-uppen en op integriteit controleren met de opdrachtregeltool sqlite3.
kind: command
platform: Linux, Windows, macOS
version: SQLite 3.x
difficulty: beginner
tech: [SQLite, sqlite3, SQL, CLI]
tags: [sqlite, sqlite3, embedded database, bestandsdatabase, dot-commandos, tables, schema, dump, backup, csv import, csv export, wal, pragma, foreign_keys, vacuum, integrity_check, readonly, serverless]
wp: [B1-K3-W2, P2-K1-W3]
related: [sql-select-basis, sql-create-alter-drop, sql-backup-restore, mysql-mariadb-installatie-beheer-cli, python-systeembeheer]
rights: Lees- en schrijfrechten op het databasebestand en de bovenliggende map (voor journal- en WAL-bestanden)
status: official
errorcodes: [SQLITE_BUSY, SQLITE_LOCKED, SQLITE_CORRUPT, SQLITE_READONLY]
source: SQLite Documentation - Command Line Shell For SQLite | https://www.sqlite.org/cli.html | official | niet live gecontroleerd (2026-12)
source: SQLite Documentation - Appropriate Uses For SQLite | https://www.sqlite.org/whentouse.html | official | niet live gecontroleerd (2026-12)
---
## Doel

SQLite is een lichtgewicht, serverless relationele database die volledig in een enkel bestand op schijf staat (vaak met de extensie `.db`, `.sqlite` of `.sqlite3`). Er draait geen aparte databaseservice: de applicatie of de opdrachtregeltool `sqlite3` leest en schrijft direct in dat bestand. Met `sqlite3` kun je snel tabellen bekijken, fouten onderzoeken, gegevens exporteren naar CSV en veilige back-ups maken.

## Wanneer gebruik je dit?

- Je beheert een applicatie, monitoringtool, container of Python-script dat configuratie- of statusgegevens opslaat in een SQLite-bestand.
- Je wilt een `.db`-bestand op een Linux- of Windows-server snel inspecteren zonder grafische tool.
- Je wilt controleren of een SQLite-database niet corrupt is en een consistente back-up maken terwijl de applicatie nog draait.

## SQLite versus een client-server RDBMS

| Kenmerk | SQLite | MySQL / MariaDB / PostgreSQL / SQL Server |
|---|---|---|
| Architectuur | Embedded (bibliotheek in de applicatie, geen daemon) | Client-server (aparte netwerkservice) |
| Opslag | Een enkel databasebestand op schijf | Datadir met meerdere bestanden en systeemcatalogi |
| Netwerktoegang | Geen ingebouwde netwerkpoort; niet geschikt over SMB/NFS bij gelijktijdig schrijven | Gebouwd voor meerdere clients over TCP/IP |
| Gebruikers & rechten | Via bestandsrechten van het besturingssysteem | Eigen databasegebruikers, rollen en `GRANT`-rechten |
| Gelijktijdig schrijven | Beperkt (een schrijver tegelijk; WAL verbetert lezen tijdens schrijven) | Hoog (fijnmazige locking en MVCC) |
| Ideale inzet | Kleine/lokale apps, CLI-tools, IoT, caching, testomgevingen | Multi-user bedrijfsapplicaties, webplatformen, grote datasets |

## Database openen met sqlite3

Installeer `sqlite3` op Ubuntu/Debian indien nog niet aanwezig:

```bash change admin
sudo apt update && sudo apt install -y sqlite3
```

Open een bestaand databasebestand of maak een nieuwe database aan (als het bestand nog niet bestaat):

```bash change
sqlite3 /srv/app/inventaris.db
```

Wil je een actieve productiedatabase alleen lezen zonder risico op vergrendelingen of onbedoelde wijzigingen, open het bestand dan expliciet in alleen-lezenmodus:

```bash safe
sqlite3 -readonly /srv/app/inventaris.db
```

> [!TIP] Een typfout in de bestandsnaam bij `sqlite3 invenatris.db` geeft geen foutmelding, maar maakt stilletjes een nieuw leeg bestand aan zodra je iets schrijft. Gebruik `-readonly` bij inspectie, zodat een niet-bestaand bestand direct een foutmelding geeft.

## Belangrijkste dot-commando's

In `sqlite3` beginnen beheercommando's met een punt (`.`). In tegenstelling tot SQL-queries eindigen dot-commando's **niet** op een puntkomma.

| Dot-commando | Functie |
|---|---|
| `.databases` | Gekoppelde databasebestanden en hun pad tonen |
| `.tables` | Alle tabellen in de huidige database tonen |
| `.schema [tabel]` | De exacte `CREATE TABLE`- en `CREATE INDEX`-definities tonen |
| `.headers on` | Kolomnamen boven queryresultaten tonen |
| `.mode box` of `.mode column` | Leesbare tabelweergave inschakelen (`box` vanaf SQLite 3.33) |
| `.mode csv` | Uitvoer opmaken als CSV voor export |
| `.output bestand.csv` | Uitvoer van volgende queries naar een bestand schrijven (`.output stdout` herstelt schermuitvoer) |
| `.import bestand.csv tabel` | CSV-gegevens importeren in een tabel |
| `.backup doel.db` | Consistente online back-up maken via de SQLite Backup API |
| `.dump` | De volledige database uitschrijven als SQL-statements |
| `.read script.sql` | Een SQL-bestand uitvoeren |
| `.quit` | De `sqlite3`-sessie afsluiten |

Een snelle inspectie in een interactieve sessie:

```sql safe
.databases
.tables
.schema assets
.headers on
.mode column
SELECT asset_id, hostnaam, afdeling, status FROM assets LIMIT 10;
```

## Belangrijke PRAGMA-opdrachten en onderhoud

Met `PRAGMA`-statements lees of wijzig je gedrag van SQLite:

```sql safe
PRAGMA table_info(assets);
PRAGMA journal_mode;
PRAGMA foreign_keys;
PRAGMA integrity_check;
```

Let op twee veelgebruikte instellingen:

- **Foreign keys zijn per sessie standaard UIT**: om foreign key constraints af te dwingen moet elke verbinding expliciet `PRAGMA foreign_keys = ON;` uitvoeren.
- **WAL-modus (Write-Ahead Logging)**: schrijftransacties komen eerst in een apart `-wal`-bestand terecht, zodat lezers en een schrijver elkaar veel minder blokkeren.

WAL inschakelen (blijft opgeslagen in het databasebestand) en vrije ruimte terugwinnen met `VACUUM`:

```sql change
PRAGMA journal_mode = WAL;
VACUUM;
```

> [!LET OP] `VACUUM` herbouwt het hele databasebestand om verwijderde ruimte vrij te geven en vereist tijdelijk ongeveer evenveel vrije schijfruimte als de database zelf groot is. Voer `VACUUM` bij voorkeur uit tijdens een onderhoudsvenster.

## Veilig back-uppen en exporteren (niet-interactief)

Kopieer een draaiende SQLite-database **niet** zomaar met `cp` of `Copy-Item`: als een applicatie halverwege een transactie schrijft (zeker in WAL-modus met losse `-wal` en `-shm`-bestanden), kan de kopie corrupt zijn. Gebruik altijd `.backup` of `.dump`:

```bash change
sqlite3 /srv/app/inventaris.db ".backup '/var/backups/inventaris-2026-12-01.db'"
```

Volledige SQL-dump maken (handig voor versiebeheer of migratie):

```bash safe
sqlite3 -readonly /srv/app/inventaris.db ".dump" > /var/backups/inventaris-2026-12-01.sql
```

Een enkele query direct uitvoeren en als CSV exporteren:

```bash safe
sqlite3 -readonly -header -csv /srv/app/inventaris.db "SELECT hostnaam, ip_adres, status FROM assets WHERE status = 'actief';" > /tmp/actieve-assets.csv
```

## Voorbeelduitvoer

Voorbeeld van inspectie en integriteitscontrole op een fictieve database `inventaris.db` op `SRV-APP01`:

```text output
sqlite> .tables
afdelingen  assets      onderhoud

sqlite> .headers on
sqlite> .mode column
sqlite> SELECT asset_id, hostnaam, ip_adres, status FROM assets;
asset_id  hostnaam   ip_adres     status
--------  ---------  -----------  ---------
1         SRV-APP01  10.10.20.10  actief
2         SRV-DB01   10.10.20.15  actief
3         WS-FIN04   10.10.40.22  reserve

sqlite> PRAGMA integrity_check;
ok
```

## Veelvoorkomende fouten

- **`Error: database is locked` (`SQLITE_BUSY`)** — Een ander proces houdt een schrijflock vast. Wacht kort, verhoog de wachttijd met `.timeout 5000` (5 seconden) in de CLI, of controleer of de applicatie naar WAL-modus gezet kan worden.
- **`Error: attempt to write a readonly database` (`SQLITE_READONLY`)** — Het databasebestand zelf is wel schrijfbaar, maar het serviceaccount mist schrijfrechten op de **bovenliggende map**. SQLite moet naast het `.db`-bestand tijdelijke `-journal`-, `-wal`- en `-shm`-bestanden kunnen aanmaken.
- **Foreign keys worden niet gecontroleerd bij `INSERT` of `DELETE`** — SQLite zet foreign key enforcement om compatibiliteitsredenen standaard uit. Voeg `PRAGMA foreign_keys = ON;` toe aan het begin van je sessie of applicatieverbinding.
- **Prompt blijft staan op `...>`** — Je hebt een SQL-opdracht ingetypt zonder afsluitende puntkomma (`;`) of met een niet-gesloten aanhalingsteken. Typ `;` en Enter, of breek af met `Ctrl+C`.
- **Corrupte database (`SQLITE_CORRUPT`) na kopieeractie of stroomuitval** — Vaak veroorzaakt door `cp` op een open WAL-database of opslag op een instabiele netwerkshare (SMB/NFS). Herstel een recente `.backup`-kopie en controleer met `PRAGMA integrity_check;`.

## Controle achteraf

1. Controleer de integriteit van zowel de live database als het back-upbestand:

```bash safe
sqlite3 -readonly /var/backups/inventaris-2026-12-01.db "PRAGMA integrity_check;"
```

2. Controleer dat de uitvoer exact `ok` teruggeeft.
3. Controleer de bestands- en maprechten (`ls -la /srv/app/`) zodat het applicatieaccount kan schrijven, maar onbevoegde gebruikers geen toegang hebben tot gevoelige data.

---
id: nosql-redis-mongodb-concepten
title: NoSQL-concepten: Redis en MongoDB in de praktijk
category: applicaties-databases
subcategory: NoSQL
description: Begrijp de vier NoSQL-databasetypen, de verschillen met relationele SQL-databases en het basisbeheer van Redis (key-value/cache) en MongoDB (documentdatabase) via de CLI.
kind: concept
platform: Linux, Windows, Containers
version: Redis 7.x, MongoDB 7.x/8.x
difficulty: gemiddeld
tech: [NoSQL, Redis, MongoDB, JSON, CLI]
tags: [nosql, redis, mongodb, mongosh, redis-cli, key-value, document database, bson, json, cache, sessies, ttl, schema-loos, acid, eventual consistency, poort 6379, poort 27017, rdb, aof, persistentie]
wp: [B1-K3-W1, P2-K1-W1, P2-K1-W3]
related: [mysql-mariadb-installatie-beheer-cli, postgresql-psql-basis, database-normalisatie, docker-compose-applicatiestack, reverse-proxy-load-balancing-concept]
rights: CLI-toegang met authenticatie (Redis AUTH/ACL of MongoDB-gebruiker); sudo voor servicestatus
status: official
errorcodes: [NOAUTH, WRONGTYPE, ECONNREFUSED]
source: Redis Documentation | https://redis.io/docs/ | official | niet live gecontroleerd (2026-12)
source: MongoDB Manual | https://www.mongodb.com/docs/manual/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Niet iedere applicatie past optimaal in vaste tabellen met strikte relaties. NoSQL-databases ("Not Only SQL") zijn ontworpen voor hoge snelheid, flexibele datastructuren of grote horizontale schaalbaarheid. Als junior systeem- of applicatiebeheerder kom je in moderne applicatiestacks vooral **Redis** (voor caching en sessies) en **MongoDB** (voor JSON-documenten) tegen — vaak naast een klassieke SQL-database.

## Wanneer gebruik je dit?

- Je moet beoordelen welk databasetype past bij een nieuwe applicatie of architectuuradvies.
- Een webapplicatie of Docker Compose-stack draait een Redis- of MongoDB-container en je moet de status, het geheugengebruik of de data controleren.
- Je wilt problemen oplossen zoals volle cachegeheugens, trage queries zonder index of onbeveiligde NoSQL-poorten.

## De vier NoSQL-typen en vergelijking met SQL

| NoSQL-type | Datamodel | Bekende voorbeelden | Typische toepassing |
|---|---|---|---|
| Key-Value | Sleutel verwijst naar een waarde (string, hash, lijst) | Redis, Valkey, Memcached | Caching, gebruikerssessies, rate limiting, wachtrijen |
| Document | Zelfbeschrijvende documenten (JSON/BSON) in collecties | MongoDB, CouchDB | Productcatalogi, profielen, log-/eventdata, API-backends |
| Wide-Column | Rijen met dynamische kolomfamilies | Apache Cassandra, ScyllaDB | Tijdreeksdata, enorme schrijfvolumes over veel nodes |
| Graph | Knopen (nodes) en relaties (edges) | Neo4j | Netwerkrelaties, fraudedetectie, aanbevelingsengines |

### Relationeel (SQL) versus NoSQL

| Aspect | Relationeel (RDBMS) | NoSQL (bijv. MongoDB / Redis) |
|---|---|---|
| Schema | Vast schema (`CREATE TABLE`), vooraf gedefinieerd | Flexibel of schema-loos (documenten mogen afwijken) |
| Relaties | Foreign keys en `JOIN` over genormaliseerde tabellen | Gegevens vaak genest (embedded) in een document of gekoppeld op sleutel |
| Schalen | Vooral verticaal (meer CPU/RAM) + read-replica's | Ontworpen voor horizontaal schalen (sharding / clustering) |
| Consistentie | Sterke ACID-transacties standaard | Vaak afweging tussen snelheid, beschikbaarheid en consistentie (eventual consistency bij clusters; MongoDB ondersteunt ook transacties) |

## Redis in de praktijk (Key-Value & In-Memory)

Redis houdt data primair in het werkgeheugen (RAM) en luistert standaard op TCP-poort `6379`. Daardoor zijn lees- en schrijfbewerkingen razendsnel (submilliseconde).

- **TTL (Time To Live)**: sleutels kunnen automatisch verlopen na een ingesteld aantal seconden (ideaal voor sessies en cache-items).
- **Persistentie**: standaard kan Redis data naar schijf wegschrijven via **RDB** (periodieke snapshots) en/of **AOF** (Append Only File: log van elke schrijfbewerking). Voor een pure cache wordt persistentie soms uitgeschakeld.
- **Geheugenlimiet**: via `maxmemory` en `maxmemory-policy` (bijvoorbeeld `allkeys-lru`, waarbij minst recent gebruikte sleutels worden opgeruimd) voorkom je dat Redis het volledige servergeheugen vult.

> [!VERIFIEER] Sinds Redis 7.4 is de licentie van Redis aangepast van BSD naar dual-licensing (RSALv2/SSPLv1), waarna diverse Linux-distributies en cloudproviders ook de open-source fork **Valkey** aanbieden (met vrijwel identieke CLI en protocol). Controleer bij nieuw advies altijd het huidige pakket- en licentiebeleid van de organisatie.

### Basiscommando's met `redis-cli`

Verbinden met een lokale of interne Redis-instantie en status opvragen (alleen lezen):

```bash safe
redis-cli -h 10.10.20.21 -p 6379 PING
redis-cli -h 10.10.20.21 -p 6379 INFO memory
redis-cli -h 10.10.20.21 -p 6379 INFO persistence
redis-cli -h 10.10.20.21 -p 6379 DBSIZE
```

Is wachtwoordauthenticatie ingeschakeld (wat in productie verplicht moet zijn), meld dan in een interactieve sessie aan met `AUTH` (of gebruik de omgevingsvariabele `REDISCLI_AUTH` zodat het wachtwoord niet in het commando zelf staat).

Sleutels veilig inspecteren en een testsleutel met vervaltijd (TTL van 300 seconden) plaatsen binnen een interactieve `redis-cli`-sessie:

```text change
SET sessie:test101 "gebruiker=jansen" EX 300
GET sessie:test101
TTL sessie:test101
SCAN 0 MATCH sessie:* COUNT 20
```

> [!WAARSCHUWING] Gebruik op een productieserver nooit `KEYS *` (dit blokkeert de single-threaded Redis-server tot alle sleutels zijn doorlopen) en wees uiterst voorzichtig met `FLUSHDB` of `FLUSHALL` (wist onomkeerbaar alle data). Gebruik voor zoeken altijd `SCAN`.

## MongoDB in de praktijk (Documentdatabase)

MongoDB slaat gegevens op als **BSON**-documenten (Binary JSON) en luistert standaard op TCP-poort `27017`. Elk document heeft een unieke sleutel `_id` (standaard een automatisch aangemaakte `ObjectId`).

Begrippenkoppeling vanuit SQL:

| SQL-term | MongoDB-term |
|---|---|
| Database | Database |
| Tabel | Collection |
| Rij (record) | Document (JSON/BSON-object) |
| Kolom | Veld (field) |
| Primary Key | `_id` |
| Index | Index (ondersteunt o.a. single-field en compound indexen) |

### Basiscommando's met `mongosh`

Verbinden met de moderne MongoDB Shell (`mongosh`) en de database verkennen (alleen lezen):

```bash safe
mongosh "mongodb://app_lezer@10.10.20.22:27017/servicedesk?authSource=admin"
```

Binnen `mongosh` (let op: de syntaxis is JavaScript-gebaseerd):

```text safe
show dbs
use servicedesk
show collections
db.tickets.countDocuments()
db.tickets.find({ status: "open" }).limit(5)
db.tickets.getIndexes()
```

Een document toevoegen en een index aanmaken om veelgebruikte zoekfilters te versnellen:

```text change
db.tickets.insertOne({
  ticketNr: "INC-2026-0412",
  status: "open",
  host: "SRV-APP01",
  tags: ["netwerk", "timeout"]
})
db.tickets.createIndex({ status: 1, host: 1 })
```

## Keuzehulp: SQL, Redis of MongoDB?

| Situatie | Beste keuze | Reden |
|---|---|---|
| Facturatie, voorraad, HR, ERP met strikte relaties | Relationeel (PostgreSQL, MariaDB, SQL Server) | Sterke dataintegriteit, foreign keys, complexe joins en ACID |
| Sessies, API-cache, tijdelijke tellers | Redis | Extreem lage latency in RAM en ingebouwde TTL |
| Variabele productkenmerken, JSON-events, flexibele formulieren | MongoDB | Geneste documenten zonder voortdurende `ALTER TABLE`-migraties |
| Bestaande webshop die traag is door herhaalde query's | SQL + Redis gecombineerd | SQL blijft bron van waarheid, Redis vangt leesbelasting op |

## Voorbeelduitvoer

Voorbeeld van `redis-cli` op fictieve cacheserver `SRV-CACHE01` (`10.10.20.21`) en `mongosh` op `SRV-MONGO01` (`10.10.20.22`):

```text output
$ redis-cli -h 10.10.20.21 -p 6379 PING
PONG

$ redis-cli -h 10.10.20.21 -p 6379 INFO memory | grep -E "used_memory_human|maxmemory_human|maxmemory_policy"
used_memory_human:148.20M
maxmemory_human:1.00G
maxmemory_policy:allkeys-lru

servicedesk> db.tickets.find({ status: "open" }).limit(1)
[
  {
    _id: ObjectId('674c1f9a2b8e4c1a90d12345'),
    ticketNr: 'INC-2026-0412',
    status: 'open',
    host: 'SRV-APP01',
    tags: [ 'netwerk', 'timeout' ]
  }
]
```

## Veelvoorkomende fouten

- **`NOAUTH Authentication required` in Redis** — De server vereist authenticatie. Meld je aan via `AUTH` (of ACL-gebruiker) en sla wachtwoorden nooit openlijk op in scripts.
- **Onbeveiligde Redis (`6379`) of MongoDB (`27017`) bereikbaar vanaf het netwerk** — Een klassiek beveiligingslek waarbij aanvallers data stelen of wissen. Bind altijd aan `127.0.0.1` of een afgeschermd backend-VLAN, schakel authenticatie in (`requirepass`/ACL bij Redis, `security.authorization: enabled` bij MongoDB) en blokkeer de poort in de firewall voor onbekende hosts.
- **`OOM command not allowed when used memory > 'maxmemory'`** — Redis heeft de geheugenlimiet bereikt terwijl het beleid op `noeviction` staat. Analyseer sleutels zonder TTL of stel een passend eviction-beleid (zoals `allkeys-lru` voor een cache) in.
- **`WRONGTYPE Operation against a key holding the wrong kind of value`** — Je voert bijvoorbeeld `GET` (voor strings) uit op een Redis-sleutel die een hash of lijst is. Controleer het type met `TYPE sleutelnaam`.
- **Trage queries in MongoDB door ontbrekende index (`COLLSCAN`)** — Net als bij SQL moet MongoDB zonder index alle documenten doorzoeken. Controleer queryplannen met `db.tickets.find({ status: "open" }).explain("executionStats")` en maak gerichte indexen aan.

## Controle achteraf

1. Controleer met `ss -tulpn` op de server dat poort `6379` (Redis) of `27017` (MongoDB) niet ongewenst op `0.0.0.0` naar buiten staat.
2. Verifieer dat authenticatie actief is: een verbinding zonder credentials moet geweigerd worden.
3. Controleer bij Redis het geheugengebruik (`INFO memory`) en de persistentie (`INFO persistence`); controleer bij MongoDB dat er een geteste back-upprocedure (`mongodump` / snapshot) bestaat.

---
id: erd-entiteit-relatie-diagram-ontwerpen
title: ERD (Entiteit-Relatie-Diagram) ontwerpen voor relationele databases
category: applicaties-databases
subcategory: Databaseontwerp
description: Een Entiteit-Relatie-Diagram (ERD) opbouwen met entiteiten, attributen, kardinaliteit (Crow's Foot), koppeltabellen en de vertaling naar SQL CREATE TABLE-definities.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ERD, SQL, Datamodellering, Crow's Foot]
tags: [erd, entity relationship diagram, entiteit-relatie-diagram, datamodel, entiteit, attribuut, relatie, kardinaliteit, kraaienpoot, crows foot, 1-op-1, 1-op-n, m-op-n, veel-op-veel, koppeltabel, primary key, foreign key, pk, fk, databaseontwerp]
wp: [P2-K1-W1, P2-K1-W3]
related: [database-normalisatie, sql-create-alter-drop, sql-join-group-by-having, requirements-verzamelen, mysql-mariadb-installatie-beheer-cli]
rights: Geen speciale rechten vereist
status: general
errorcodes: []
source: PostgreSQL Documentation - Constraints (Primary and Foreign Keys) | https://www.postgresql.org/docs/current/ddl-constraints.html | official | niet live gecontroleerd (2026-12)
source: MySQL 8.4 Reference Manual - Foreign Key Constraints | https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Een Entiteit-Relatie-Diagram (ERD) is de bouwtekening van een relationele database. Voordat je tabellen aanmaakt met `CREATE TABLE`, leg je in een ERD vast welke gegevens (entiteiten en attributen) worden opgeslagen en hoe die gegevens met elkaar samenhangen (relaties en kardinaliteit). Een goed ERD voorkomt dubbele opslag, vervuilde data en dure herstructureringen nadat een applicatie al in productie is.

## Wanneer gebruik je dit?

- Je ontwerpt een nieuwe database voor een interne tool, CMDB, ticket- of inventarisatiesysteem.
- Je moet bij een uitbreiding of migratie inzichtelijk maken hoe bestaande tabellen aan elkaar gekoppeld zijn.
- Je levert documentatie op als onderdeel van een technisch ontwerp of overdrachtsdossier.

## Bouwstenen van een ERD

| Begrip | Betekenis | Vertaling in SQL |
|---|---|---|
| Entiteit | Een soort object of begrip waarover je gegevens bijhoudt (bijv. `Medewerker`, `Apparaat`) | Tabel (`medewerkers`, `apparaten`) |
| Attribuut | Een eigenschap van een entiteit (bijv. `serienummer`, `email`) | Kolom |
| Primaire sleutel (`PK`) | Unieke identificatie van elke rij; mag niet leeg (`NULL`) zijn | `PRIMARY KEY` |
| Vreemde sleutel (`FK`) | Verwijzing naar de `PK` van een andere tabel om een relatie af te dwingen | `FOREIGN KEY ... REFERENCES` |
| Relatie | Het verband tussen twee entiteiten (bijv. "beheert", "heeft geinstalleerd") | Koppeling via `FK` (of koppeltabel) |
| Kardinaliteit | Hoeveel exemplaren minimaal en maximaal aan elkaar gekoppeld mogen zijn | `NOT NULL`, `UNIQUE`, `FK`-plaatsing |

### Conceptueel, logisch en fysiek model

In projecten doorloop je een datamodel vaak in drie niveaus van detail:

| Niveau | Wat staat erin? | Voor wie bedoeld? |
|---|---|---|
| Conceptueel | Hoofdentiteiten en relaties op hoofdlijnen, zonder datatypes of koppeltabellen | Opdrachtgever, functioneel beheer, teamoverleg |
| Logisch | Alle entiteiten, attributen, `PK`, `FK`, uitgeschreven koppeltabellen en normalisatie (3NF) | Ontwerper, applicatiebeheerder, ontwikkelaar |
| Fysiek | Exacte tabel- en kolomnamen, DBMS-specifieke datatypes (`VARCHAR(100)`, `INT`), indexen en constraints | Databasebeheerder en implementatie (SQL DDL) |

## Kardinaliteit en Crow's Foot-notatie

De meest gebruikte notatie in IT-ontwerpen is **Crow's Foot** (kraaienpootnotatie). Het uiteinde van de verbindingslijn geeft zowel het minimum (optioneel `0` of verplicht `1`) als het maximum (`1` of veel `N`) aan:

| Kardinaliteit | Crow's Foot-tekening | Betekenis | Praktijkvoorbeeld |
|---|---|---|---|
| `1..1` | Twee dwarsstreepjes | Precies een (minimaal 1, maximaal 1) | Elk apparaat hoort bij precies een locatie |
| `0..1` | Cirkel en een dwarsstreepje | Nul of een (optioneel, maximaal 1) | Een apparaat is aan maximaal een medewerker uitgegeven (of ligt op voorraad) |
| `1..N` | Dwarsstreepje en kraaienpoot | Een of meer (verplicht, meerdere mogelijk) | Een afdeling heeft minstens een medewerker |
| `0..N` | Cirkel en kraaienpoot | Nul of meer (optioneel, meerdere mogelijk) | Een medewerker kan 0, 1 of meerdere apparaten in bruikleen hebben |

### De drie relatietypen

- **Een-op-een (`1:1`)**: zeldzaam; gebruik je bijvoorbeeld om gevoelige gegevens (zoals extra persoonsgegevens) af te scheiden van de hoofdtabel. De `FK` krijgt dan ook een `UNIQUE`-constraint.
- **Een-op-veel (`1:N`)**: het meest voorkomend. De `FK` staat **altijd aan de `N`-kant** (de "veel"-kant). Voorbeeld: een medewerker heeft meerdere apparaten -> `apparaten` krijgt kolom `medewerker_id`.
- **Veel-op-veel (`M:N`)**: een relationele database kan `M:N` niet rechtstreeks opslaan. Je lost dit altijd op met een **koppeltabel** (associatieve entiteit) die twee `1:N`-relaties vormt. Voorbeeld: op een apparaat staat meerdere software, en dezelfde software staat op meerdere apparaten -> koppeltabel `apparaat_software`.

## Stapsgewijs een ERD ontwerpen

Stel dat je voor een organisatie een eenvoudige IT-assetdatabase ontwerpt op basis van deze eisen: *medewerkers kunnen nul of meer apparaten in bruikleen hebben; elk apparaat is aan hoogstens een medewerker gekoppeld; op elk apparaat kunnen meerdere softwarepakketten staan met een installatiedatum en licentiecode.*

1. **Identificeer de entiteiten** (zelfstandige naamwoorden uit de eisen): `medewerkers`, `apparaten`, `software`.
2. **Bepaal de primaire sleutels (`PK`)**: kies bij voorkeur een stabiele surrogaatsleutel (`medewerker_id`, `apparaat_id`, `software_id`) als integer. E-mailadressen of hostnamen kunnen wijzigen en maak je daarom `UNIQUE` in plaats van `PK`.
3. **Leg de `1:N`-relaties vast**: een medewerker heeft `0..N` apparaten, een apparaat heeft `0..1` medewerker. Plaats `medewerker_id` als `FK` (nullable, want een apparaat kan op voorraad liggen) in `apparaten`.
4. **Los `M:N`-relaties op met een koppeltabel**: tussen `apparaten` en `software` plaats je `apparaat_software` met `apparaat_id (FK)` en `software_id (FK)`. Attributen die bij de combinatie horen (zoals `installatiedatum` en `licentiesleutel`) komen in de koppeltabel.
5. **Controleer de normalisatie**: toets of er geen herhalende groepen, dubbele afdelingsnamen of berekende totalen in staan (zie het artikel over database-normalisatie voor 1NF, 2NF en 3NF).
6. **Vertaal het logische model naar fysieke SQL (DDL)**:

```sql change
CREATE TABLE medewerkers (
    medewerker_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    naam VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    afdeling VARCHAR(80) NOT NULL
);

CREATE TABLE apparaten (
    apparaat_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    hostnaam VARCHAR(64) NOT NULL UNIQUE,
    serienummer VARCHAR(64) NOT NULL UNIQUE,
    type VARCHAR(30) NOT NULL,
    medewerker_id INT NULL,
    CONSTRAINT fk_apparaten_medewerker
        FOREIGN KEY (medewerker_id) REFERENCES medewerkers(medewerker_id)
        ON DELETE SET NULL
);

CREATE TABLE software (
    software_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    naam VARCHAR(100) NOT NULL,
    versie VARCHAR(40) NOT NULL,
    leverancier VARCHAR(80) NOT NULL,
    CONSTRAINT uq_software_naam_versie UNIQUE (naam, versie)
);

CREATE TABLE apparaat_software (
    apparaat_id INT NOT NULL,
    software_id INT NOT NULL,
    installatiedatum DATE NOT NULL,
    PRIMARY KEY (apparaat_id, software_id),
    CONSTRAINT fk_appsw_apparaat
        FOREIGN KEY (apparaat_id) REFERENCES apparaten(apparaat_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_appsw_software
        FOREIGN KEY (software_id) REFERENCES software(software_id)
        ON DELETE RESTRICT
);
```

> [!TIP] `GENERATED ALWAYS AS IDENTITY` is standaard SQL (werkt in o.a. PostgreSQL en Oracle). Gebruik je MySQL/MariaDB, vervang dit dan door `AUTO_INCREMENT`; in SQL Server gebruik je `IDENTITY(1,1)`.

## Voorbeeld

Tekstuele weergave (Crow's Foot) van het bovenstaande logische ERD:

```text output
+-----------------------+          +---------------------------+
| medewerkers           |          | apparaten                 |
+-----------------------+          +---------------------------+
| PK medewerker_id      |          | PK apparaat_id            |
|    naam               | |o----o< |    hostnaam (UQ)          |
|    email (UQ)         |          |    serienummer (UQ)       |
|    afdeling           |          |    type                   |
+-----------------------+          | FK medewerker_id (NULL)   |
                                   +---------------------------+
                                                 |
                                                 ||
                                                 |
                                                 o<
+-----------------------+          +---------------------------+
| software              |          | apparaat_software         |
+-----------------------+          +---------------------------+
| PK software_id        |          | PK,FK apparaat_id         |
|    naam               | ||----o< | PK,FK software_id         |
|    versie             |          |       installatiedatum    |
|    leverancier        |          +---------------------------+
+-----------------------+
```

Let op de `ON DELETE`-keuzes in dit ontwerp:

- Wordt een medewerker verwijderd, dan zet `ON DELETE SET NULL` de apparaten terug op voorraad in plaats van de apparaten mee te verwijderen.
- Wordt een apparaat afgevoerd en verwijderd, dan ruimt `ON DELETE CASCADE` automatisch de regels in de koppeltabel `apparaat_software` op.
- Wordt een softwarepakket verwijderd terwijl het nog gekoppeld is, dan blokkeert `ON DELETE RESTRICT` dat totdat de installaties zijn bijgewerkt.

## Veelvoorkomende fouten

- **Foreign key aan de verkeerde kant geplaatst** — Zet je `apparaat_id` in `medewerkers`, dan kan een medewerker maar een enkel apparaat hebben. De `FK` hoort bij een `1:N`-relatie altijd aan de `N`-kant (`apparaten`).
- **Veel-op-veel opgelost met kommagescheiden tekst** — Een kolom `geinstalleerde_software = '7-Zip, Firefox, VSCode'` schendt 1NF en maakt zoeken, tellen en licentiebeheer onbetrouwbaar. Gebruik altijd een koppeltabel.
- **Natuurlijke waarde als primaire sleutel die later wijzigt** — Een achternaam, e-mailadres of afdelingsnaam kan veranderen. Als die waarde in vijf andere tabellen als `FK` staat, levert een naamswijziging veel onderhoud op. Gebruik een surrogaatsleutel (`id`) als `PK` en zet `UNIQUE` op het e-mailadres.
- **Blind `ON DELETE CASCADE` op alle relaties zetten** — Hierdoor kun je per ongeluk historische gegevens (zoals oude facturen of incidenttickets) meeverwijderen zodra een gebruiker of apparaat wordt opgeruimd.
- **Vergeten van indexen op foreign keys** — Niet elk DBMS maakt automatisch een index aan op een `FK`-kolom (PostgreSQL bijvoorbeeld niet). Voeg voor grote tabellen een index toe op `FK`-kolommen om `JOIN`- en `DELETE`-acties snel te houden.

## Controle achteraf

Doorloop deze checklist voordat je het ERD definitief maakt of naar SQL vertaalt:

1. Heeft elke tabel een duidelijke primaire sleutel (`PK`) die niet wijzigt?
2. Is elke veel-op-veelrelatie (`M:N`) omgezet naar een koppeltabel?
3. Staat bij elke `1:N`-relatie de vreemde sleutel (`FK`) in de tabel aan de `N`-kant, met exact hetzelfde datatype als de `PK` waarnaar deze verwijst?
4. Is voor elke `FK` bewust gekozen tussen `NOT NULL` en `NULL` (verplicht versus optioneel) en tussen `RESTRICT`, `SET NULL` of `CASCADE`?
5. Kun je alle benodigde overzichten en vragen uit de requirements met logische `JOIN`-queries uit dit model halen?

---
id: sql-subqueries-cte-window-functions
title: SQL subqueries, CTE's (WITH) en window functions
category: applicaties-databases
subcategory: SQL
description: Complexe SQL-vraagstukken leesbaar en nauwkeurig oplossen met subqueries (IN, EXISTS), Common Table Expressions (WITH) en window functions (OVER, PARTITION BY, ROW_NUMBER, RANK, LAG).
kind: command
platform: PostgreSQL, MySQL 8.0+, MariaDB 10.2+, SQL Server, SQLite 3.25+
version: Standaard SQL (ANSI); MySQL 8.0+, MariaDB 10.2+, PostgreSQL 12+, SQL Server 2012+
difficulty: gevorderd
tech: [SQL, PostgreSQL, MySQL, MariaDB, SQL Server]
tags: [sql, subquery, geneste query, cte, common table expression, with, recursive, window functions, over, partition by, row_number, rank, dense_rank, lag, lead, running total, lopend totaal, top-n per groep, exists, in, rapportage]
wp: [P2-K1-W3]
related: [sql-select-basis, sql-join-group-by-having, sql-explain-query-performance, sql-views-stored-procedures-triggers, postgresql-psql-basis]
rights: Leesrechten (SELECT) op de betrokken tabellen
status: official
errorcodes: [1054, 1111, 1242]
source: PostgreSQL Documentation - Window Functions | https://www.postgresql.org/docs/current/tutorial-window.html | official | niet live gecontroleerd (2026-12)
source: MySQL 8.4 Reference Manual - Window Functions | https://dev.mysql.com/doc/refman/8.4/en/window-functions.html | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - OVER Clause (Transact-SQL) | https://learn.microsoft.com/en-us/sql/t-sql/queries/select-over-clause-transact-sql | official | niet live gecontroleerd (2026-12)
---
## Doel

Zodra rapportages of beheercontroles verder gaan dan een standaard `JOIN` met `GROUP BY` — bijvoorbeeld "geef het laatste incident per server", "toon alle servers met meer downtime dan het gemiddelde" of "bereken een lopend maandtotaal" — heb je drie krachtige SQL-technieken nodig: **subqueries**, **Common Table Expressions (CTE's)** en **window functions**.

## Wanneer gebruik je dit?

- Je wilt rijen filteren op basis van een berekening of uitkomst uit een andere tabel (subquery of `EXISTS`).
- Een query met meerdere geneste subqueries wordt onleesbaar en je wilt hem opknippen in overzichtelijke tussenstappen (CTE met `WITH`).
- Je wilt een rangnummer, top-N per groep, lopend totaal of vergelijking met de vorige rij berekenen **zonder** dat `GROUP BY` de losse detailrijen samenvoegt (window function met `OVER`).

## Overzicht: welke techniek wanneer?

| Techniek | Wat doet het? | Behoudt detailrijen? | Typische toepassing |
|---|---|---|---|
| Subquery | Een `SELECT` binnen een `WHERE`, `FROM` of `SELECT` | Ja (in `WHERE`/`SELECT`) | Filteren op gemiddelde, `EXISTS`-controles |
| CTE (`WITH`) | Tijdelijke, benoemde resultaatset voor de duur van een query | Hangt af van de CTE | Stapsgewijze rapportages, leesbaarheid, hiërarchieën |
| Window function (`OVER`) | Berekening over een "venster" van gerelateerde rijen | Ja (elk record blijft zichtbaar) | Top-1 per groep, ranking, lopend totaal, `LAG`/`LEAD` |

De voorbeelden hieronder gebruiken twee fictieve tabellen: `servers(server_id, hostnaam, omgeving)` en `incidenten(incident_id, server_id, aangemaakt, duur_minuten)`.

## 1. Subqueries (geneste queries)

### Filteren met een scalaire subquery

Een scalaire subquery geeft exact een waarde terug. Hiermee zoek je bijvoorbeeld incidenten die langer duurden dan het gemiddelde:

```sql safe
SELECT incident_id, server_id, duur_minuten
FROM incidenten
WHERE duur_minuten > (
    SELECT AVG(duur_minuten)
    FROM incidenten
)
ORDER BY duur_minuten DESC;
```

### `EXISTS` versus `IN` (en de `NULL`-valkuil)

Wil je alle servers tonen die **geen** incidenten hebben geregistreerd, gebruik dan bij voorkeur `NOT EXISTS` in plaats van `NOT IN`:

```sql safe
SELECT s.server_id, s.hostnaam
FROM servers s
WHERE NOT EXISTS (
    SELECT 1
    FROM incidenten i
    WHERE i.server_id = s.server_id
);
```

> [!WAARSCHUWING] Bevat een subquery achter `NOT IN (...)` ook maar een enkele `NULL`-waarde, dan levert de hele `WHERE`-voorwaarde **nul rijen** op (omdat vergelijken met `NULL` in SQL `UNKNOWN` geeft). `NOT EXISTS` heeft dat probleem niet en werkt vaak ook sneller met een index.

## 2. CTE's (Common Table Expressions met `WITH`)

Een CTE definieert een tijdelijke benoemde tussentabel aan het begin van je query. Dat voorkomt diep geneste subqueries en maakt het mogelijk om een tussenberekening opnieuw te gebruiken.

Voorbeeld: bereken eerst de totale downtime per server, en selecteer daarna de servers die boven het gemiddelde van alle servers uitkomen:

```sql safe
WITH server_downtime AS (
    SELECT
        s.hostnaam,
        s.omgeving,
        SUM(i.duur_minuten) AS totaal_minuten
    FROM servers s
    JOIN incidenten i ON i.server_id = s.server_id
    GROUP BY s.hostnaam, s.omgeving
)
SELECT hostnaam, omgeving, totaal_minuten
FROM server_downtime
WHERE totaal_minuten > (SELECT AVG(totaal_minuten) FROM server_downtime)
ORDER BY totaal_minuten DESC;
```

> [!INFO] Voor boomstructuren (zoals organisatieschema's of geneste categorieën) ondersteunen moderne DBMS'en ook recursieve CTE's: in PostgreSQL, MySQL, MariaDB en SQLite schrijf je `WITH RECURSIVE naam AS (...)`; in SQL Server laat je het woord `RECURSIVE` weg en schrijf je alleen `WITH naam AS (...)`.

## 3. Window functions (`OVER`)

Een window function voert een berekening uit over een groep rijen (het *window*), maar laat elke individuele rij in het resultaat staan. De algemene opbouw is:

`functie(...) OVER (PARTITION BY groepskolom ORDER BY sorteerkolom)`

- **`PARTITION BY`** verdeelt de rijen in aparte groepen (vergelijkbaar met `GROUP BY`, maar zonder rijen samen te voegen). Laat je `PARTITION BY` weg, dan is de hele resultaatset een enkel venster.
- **`ORDER BY`** bepaalt de volgorde binnen elke partitie (verplicht voor rangnummers, `LAG`/`LEAD` en lopende totalen).

### Veelgebruikte window functions

| Functie | Werking |
|---|---|
| `ROW_NUMBER()` | Uniek doorlopend volgnummer binnen de partitie (`1, 2, 3, 4`) |
| `RANK()` | Rangnummer met gaten bij gelijke waarden (`1, 2, 2, 4`) |
| `DENSE_RANK()` | Rangnummer zonder gaten bij gelijke waarden (`1, 2, 2, 3`) |
| `SUM(kolom) OVER (...)` | Totaal per partitie, of (met `ORDER BY`) een lopend totaal |
| `AVG(kolom) OVER (...)` | Gemiddelde naast elke afzonderlijke detailrij |
| `LAG(kolom)` / `LEAD(kolom)` | Waarde uit de vorige of volgende rij binnen de partitie ophalen |

### Praktijkvoorbeeld: meest recente incident per server (Top-1 per groep)

Dit is een van de nuttigste patronen in de praktijk. Omdat je niet direct op een window function mag filteren in `WHERE`, verpak je de berekening in een CTE:

```sql safe
WITH gerangschikt AS (
    SELECT
        s.hostnaam,
        i.incident_id,
        i.aangemaakt,
        i.duur_minuten,
        ROW_NUMBER() OVER (
            PARTITION BY i.server_id
            ORDER BY i.aangemaakt DESC, i.incident_id DESC
        ) AS rn
    FROM incidenten i
    JOIN servers s ON s.server_id = i.server_id
)
SELECT hostnaam, incident_id, aangemaakt, duur_minuten
FROM gerangschikt
WHERE rn = 1
ORDER BY hostnaam;
```

### Praktijkvoorbeeld: lopend totaal en verschil met vorig incident

```sql safe
SELECT
    s.hostnaam,
    i.aangemaakt,
    i.duur_minuten,
    SUM(i.duur_minuten) OVER (
        PARTITION BY i.server_id
        ORDER BY i.aangemaakt, i.incident_id
    ) AS lopend_totaal,
    LAG(i.duur_minuten) OVER (
        PARTITION BY i.server_id
        ORDER BY i.aangemaakt, i.incident_id
    ) AS vorige_duur
FROM incidenten i
JOIN servers s ON s.server_id = i.server_id
ORDER BY s.hostnaam, i.aangemaakt;
```

## Voorbeelduitvoer

Voorbeelduitvoer van het meest recente incident per server (`WHERE rn = 1`) en het verschil tussen `ROW_NUMBER`, `RANK` en `DENSE_RANK` bij gelijke downtime op fictieve servers:

```text output
hostnaam   | incident_id | aangemaakt          | duur_minuten
-----------+-------------+---------------------+-------------
SRV-APP01  | 108         | 2026-11-28 09:15:00 | 25
SRV-DB01   | 112         | 2026-11-30 14:40:00 | 40
SRV-WEB01  | 104         | 2026-11-25 11:05:00 | 15

-- Verschil in ranking bij gelijke duur_minuten:
incident_id | duur_minuten | row_num | rnk | dense_rnk
------------+--------------+---------+-----+----------
112         | 40           | 1       | 1   | 1
108         | 25           | 2       | 2   | 2
105         | 25           | 3       | 2   | 2
104         | 15           | 4       | 4   | 3
```

## Veelvoorkomende fouten

- **`Subquery returns more than 1 row` (MySQL 1242)** — Je gebruikte `=` of `>` voor een subquery die meerdere rijen teruggeeft. Gebruik `IN` voor een lijst, of een aggregatie (`MAX`, `AVG`) zodat er precies een waarde uitkomt.
- **Window function direct in de `WHERE`-clausule** — Een query als `WHERE ROW_NUMBER() OVER (...) = 1` geeft een syntax- of validatiefout, omdat `WHERE` wordt uitgevoerd voordat window functions worden berekend. Los dit op met een CTE (`WITH`) of een subquery in de `FROM`-clausule.
- **Onvoorspelbare volgorde bij `ROW_NUMBER()` zonder tie-breaker** — Als twee incidenten precies hetzelfde tijdstip hebben, is de volgorde van `ROW_NUMBER()` willekeurig. Voeg daarom een unieke kolom (zoals `incident_id DESC`) als tweede sorteercriterium toe.
- **Vergeten puntkomma voor `WITH` in SQL Server** — In T-SQL moet een eventueel voorafgaand statement in dezelfde batch op een puntkomma (`;`) eindigen voordat `WITH` begint.
- **Verouderde MySQL 5.7-omgeving** — CTE's en window functions zijn pas vanaf MySQL 8.0 en MariaDB 10.2 ondersteund. Controleer altijd `SELECT VERSION();` bij oudere servers.

## Controle achteraf

1. Vergelijk het aantal teruggegeven rijen met een eenvoudige telling (bijvoorbeeld bij Top-1 per server moet het aantal rijen gelijk zijn aan `SELECT COUNT(DISTINCT server_id) FROM incidenten;`).
2. Test randgevallen: servers zonder incidenten, gelijke sorteerwaarden en `NULL`-waarden.
3. Controleer bij grote tabellen het uitvoeringsplan met `EXPLAIN` (zie het artikel over queryprestaties) en let op ontbrekende indexen op de kolommen in `PARTITION BY` en `ORDER BY`.

---
id: odbc-jdbc-connection-strings-beheer
title: ODBC, JDBC en connection strings configureren en troubleshooten
category: applicaties-databases
subcategory: Databaseverbindingen
description: Begrijp het verschil tussen ODBC en JDBC, beheer 32- en 64-bits Windows DSN's, stel veilige connection strings op met TLS en los verbindingsfouten gericht op.
kind: reference
platform: Windows, Linux, Platformonafhankelijk
version: ODBC Driver 17/18 for SQL Server, PostgreSQL JDBC, MariaDB/MySQL Connector/J
difficulty: gemiddeld
tech: [ODBC, JDBC, SQL Server, PostgreSQL, MySQL, TLS]
tags: [odbc, jdbc, connection string, connectiestring, dsn, system dsn, user dsn, odbcad32, driver, sql server, postgresql, mariadb, encrypt, trustservercertificate, sslmode, pooling, timeout, 32-bit, 64-bit, Get-OdbcDsn, Add-OdbcDsn, isql]
wp: [B1-K3-W1, B1-K3-W2, P2-K1-W3, P2-K2-W1]
related: [mysql-mariadb-installatie-beheer-cli, postgresql-rollen-rechten-pg-hba, sqlcmd-sql-server-beheer, tls-certificaten-openssl, test-netconnection, certificaat-ssl-fouten-diagnosepad]
rights: Lokale administratorrechten op Windows voor System DSN's en driverinstallatie
status: official
errorcodes: [IM002, IM014, 08001, 28000, HYT00]
source: Microsoft Learn - ODBC Overview | https://learn.microsoft.com/en-us/sql/odbc/microsoft-open-database-connectivity-odbc | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Connection String Syntax | https://learn.microsoft.com/en-us/dotnet/framework/data/adonet/connection-string-syntax | official | niet live gecontroleerd (2026-12)
source: PostgreSQL JDBC Driver Documentation | https://jdbc.postgresql.org/documentation/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een applicatie, Excel-rapportage of beheerscript praat zelden rechtstreeks met een databaseserver: daartussen zit een gestandaardiseerde verbindingslaag (**ODBC**, **JDBC** of een taalspecifieke driver) en een **connection string** die host, poort, database, authenticatie en TLS-instellingen beschrijft. Als beheerder moet je deze drivers kunnen configureren, connection strings veilig opstellen en verbindingsfouten snel kunnen lokaliseren.

## Wanneer gebruik je dit?

- Je koppelt een bedrijfsapplicatie, rapportagetool (zoals Power BI of Excel) of legacy-software op Windows aan SQL Server, PostgreSQL of MariaDB.
- Je migreert een database naar een nieuwe server of schakelt verplicht TLS in, en moet connection strings of DSN's aanpassen.
- Een applicatie meldt `Login failed`, `Data source name not found`, `Architecture mismatch` of een TLS-certificaatfout.

## ODBC versus JDBC

| Kenmerk | ODBC (Open Database Connectivity) | JDBC (Java Database Connectivity) |
|---|---|---|
| Doelomgeving | Windows, Linux/macOS (C/C++, Python, Excel, Power BI, ERP-clients) | Java- en JVM-applicaties (Tomcat, Spring, DBeaver, Jira) |
| Driver-installatie | OS-breed installeren (MSI op Windows, `unixODBC` + driver op Linux) | Los `.jar`-bestand in het applicatiepad (*classpath*) |
| Configuratie | Via **DSN** (Data Source Name) of DSN-less connection string | Altijd via een **JDBC URL** (bijv. `jdbc:postgresql://...`) |
| Architectuurgevoelig | Ja (32-bits app vereist 32-bits ODBC-driver en 32-bits DSN) | Nee (platformonafhankelijke bytecode op de JVM) |

### User DSN, System DSN of DSN-less?

- **User DSN**: alleen zichtbaar voor het Windows-gebruikersprofiel dat hem heeft aangemaakt. Niet geschikt voor Windows-services of geplande taken onder een ander account.
- **System DSN**: beschikbaar voor alle gebruikers en systeemservices op de machine. Vereist lokale administratorrechten.
- **DSN-less connection string**: alle gegevens (inclusief drivernaam) staan rechtstreeks in de applicatieconfiguratie. Makkelijker te automatiseren en uit te rollen over meerdere servers, omdat je geen lokale DSN hoeft aan te maken.

## 32-bits versus 64-bits ODBC op Windows

Op 64-bits Windows bestaan **twee** gescheiden ODBC-beheerprogramma's met verwarrende bestandsnamen:

- **64-bits ODBC Administrator**: `C:\Windows\System32\odbcad32.exe`
- **32-bits ODBC Administrator**: `C:\Windows\SysWOW64\odbcad32.exe`

Een 32-bits applicatie kan geen 64-bits DSN gebruiken en omgekeerd. Controleer dus altijd de bitness van de applicatie (of Office-installatie) voordat je een driver installeert en een DSN aanmaakt.

### ODBC inspecteren en aanmaken met PowerShell

Geïnstalleerde drivers en bestaande DSN's bekijken (alleen lezen):

```powershell safe
Get-OdbcDriver | Select-Object Name, Platform
Get-OdbcDsn | Select-Object Name, DsnType, Platform, DriverName
```

Een 64-bits System DSN voor SQL Server aanmaken met TLS ingeschakeld:

```powershell change admin
Add-OdbcDsn -Name "ERP_Prod" `
    -DriverName "ODBC Driver 18 for SQL Server" `
    -DsnType "System" `
    -Platform "64-bit" `
    -SetPropertyValue @(
        "Server=srv-db01.contoso.local,1433",
        "Database=erp_prod",
        "Trusted_Connection=Yes",
        "Encrypt=Yes"
    )
```

Op Linux (met `unixODBC`) bekijk je de drivers en test je een DSN in `/etc/odbcinst.ini` en `/etc/odbc.ini`:

```bash safe
odbcinst -q -d
odbcinst -q -s
isql -v ERP_Prod app_lezer
```

## Voorbeelden van connection strings

Sla wachtwoorden **nooit** in platte tekst op in Git of broncode; lees ze in vanuit een beveiligde configuratie, omgevingsvariabele of secret vault (of gebruik Windows/Kerberos-authenticatie waar mogelijk).

### SQL Server (ODBC Driver 18 en .NET)

```ini safe
# ODBC DSN-less met Windows-authenticatie (Integrated Security)
Driver={ODBC Driver 18 for SQL Server};Server=srv-db01.contoso.local,1433;Database=erp_prod;Trusted_Connection=Yes;Encrypt=Yes;

# .NET (Microsoft.Data.SqlClient) met SQL-account en strikte TLS
Server=srv-db01.contoso.local,1433;Database=erp_prod;User Id=app_erp;Password=VERVANG_DOOR_SECRET;Encrypt=True;TrustServerCertificate=False;Connection Timeout=15;
```

> [!LET OP] Vanaf **ODBC Driver 18 for SQL Server** en **Microsoft.Data.SqlClient 4.0+** staat `Encrypt` standaard op `Yes`/`True` en `TrustServerCertificate` op `No`/`False`. Een bestaande applicatie kan na een driverupdate ineens falen op een zelfondertekend SQL Server-certificaat. De juiste oplossing in productie is het installeren van een vertrouwd (intern CA-)certificaat op de SQL Server, niet het blind uitschakelen van certificaatcontrole.

### PostgreSQL (JDBC en libpq URI)

```ini safe
# JDBC URL met verplichte TLS-verificatie (hostnaam + CA)
jdbc:postgresql://srv-pg01.contoso.local:5432/webshop?sslmode=verify-full&connectTimeout=10

# Connection URI (gebruikt door o.a. psql, Python psycopg, .NET/Go)
postgresql://app_webshop@srv-pg01.contoso.local:5432/webshop?sslmode=require
```

### MySQL / MariaDB (JDBC)

```ini safe
# MySQL Connector/J (JDBC)
jdbc:mysql://srv-db02.contoso.local:3306/crm?sslMode=REQUIRED&serverTimezone=Europe/Amsterdam&connectTimeout=10000

# MariaDB Connector/J (JDBC)
jdbc:mariadb://srv-db02.contoso.local:3306/crm?sslMode=verify-full&connectTimeout=10000
```

> [!VERIFIEER] Exacte parameter- en hoofdlettergevoeligheid verschilt per driverversie (bijvoorbeeld `sslMode` in MySQL Connector/J 8.x versus `useSSL` in oudere 5.x-drivers, of `Encrypt=Mandatory` versus `Encrypt=Yes` in ODBC Driver 18). Controleer bij een afwijkende driverversie altijd de documentatie van die specifieke driver.

## Belangrijkste parameters uitgelegd

| Parameter (voorbeelden) | Betekenis |
|---|---|
| `Server` / `Host` en `Port` | DNS-naam (voorkeur bij TLS!) of IP-adres en TCP-poort (SQL Server `1433`, PostgreSQL `5432`, MySQL/MariaDB `3306`) |
| `Database` / `Initial Catalog` | Doeldatabase op de server |
| `Trusted_Connection` / `Integrated Security` | Gebruik Windows/Kerberos-identiteit van de gebruiker of service in plaats van los wachtwoord |
| `Encrypt` / `sslmode` / `sslMode` | Dwingt versleuteling (TLS) en eventueel certificaat- en hostnaamcontrole af |
| `Connection Timeout` / `connectTimeout` | Maximale wachttijd bij het opbouwen van een verbinding (voorkomt eindeloos hangende apps) |
| `Pooling` / `Max Pool Size` | Hergebruik van open TCP-verbindingen door de applicatie; voorkomt overhead maar kan bij lekken de pool uitputten |

## Stapsgewijs diagnosepad bij verbindingsfouten

1. **Netwerk en DNS eerst testen**: los eerst de hostnaam op en test de TCP-poort vanaf de applicatieserver zelf:

```powershell safe
Test-NetConnection -ComputerName srv-db01.contoso.local -Port 1433
```

2. **Faalt `TcpTestSucceeded`?** — Controleer DNS, firewall op server/netwerk en of de databaseservice wel op die poort luistert (niet alleen op `127.0.0.1`).
3. **Slaagt TCP, maar meldt de driver een ontbrekende DSN of architectuurfout?** — Controleer 32-bits versus 64-bits driver en of de DSN een **System DSN** is.
4. **Meldt de driver een SSL/TLS-fout?** — Controleer of de connection string de exacte FQDN gebruikt die in het SAN-veld van het servercertificaat staat en of de CA op de client vertrouwd is.
5. **Meldt de server een authenticatiefout?** — Controleer gebruikersnaam, wachtwoord, toegestane client-host (`pg_hba.conf` bij PostgreSQL, `'user'@'host'` bij MySQL/MariaDB, SQL- vs Windows-authenticatie bij SQL Server).

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-OdbcDriver` en `Get-OdbcDsn` op fictieve applicatieserver `SRV-APP01`:

```text output
PS C:\> Get-OdbcDriver -Name "*SQL Server*" | Select-Object Name, Platform

Name                           Platform
----                           --------
SQL Server                     32-bit
SQL Server                     64-bit
ODBC Driver 18 for SQL Server  64-bit

PS C:\> Get-OdbcDsn -Name "ERP_Prod" | Select-Object Name, DsnType, Platform, DriverName

Name     DsnType Platform DriverName
----     ------- -------- ----------
ERP_Prod System  64-bit   ODBC Driver 18 for SQL Server
```

## Veelvoorkomende fouten

- **`[IM014] The specified DSN contains an architecture mismatch between the Driver and Application`** — De applicatie is 32-bits maar de DSN is 64-bits aangemaakt (of andersom). Installeer de bijbehorende drivervariant en maak de DSN aan via het juiste `odbcad32.exe` of `Add-OdbcDsn -Platform`.
- **`[IM002] Data source name not found and no default driver specified`** — Typfout in de DSN-naam, driver niet geinstalleerd op deze server, of er is een User DSN gemaakt terwijl een Windows-service de verbinding opent.
- **`[08001] SSL Provider: The certificate chain was issued by an authority that is not trusted`** — Komt veel voor na upgrade naar ODBC Driver 18. Verbind via de juiste FQDN (niet het IP-adres) en zorg dat het root-CA-certificaat van de interne PKI in de Trusted Root Certification Authorities van de client staat.
- **`[28000] Login failed for user`** — Verkeerde credentials, een vergrendeld account, of een Windows-service die onder `LOCAL SYSTEM` draait in plaats van het geautoriseerde serviceaccount bij `Trusted_Connection=Yes`.
- **`[HYT00] Login timeout expired` of pool uitgeput** — Een firewall dropt pakketten stil, de server is overbelast of de applicatie sluit databaseverbindingen niet netjes af waardoor `Max Pool Size` volloopt.
- **Speciale tekens (`;` of `=`) in het wachtwoord breken de connection string** — Een puntkomma wordt gezien als scheidingsteken tussen parameters. Omsluit de waarde volgens de driverregels (bijv. `{...}` in ODBC of URL-encoding in een JDBC/URI-string) of kies een sterk wachtwoord zonder scheidingstekens van de driver.

## Controle achteraf

1. Test een nieuwe Windows DSN met de knop **Test Data Source** in `odbcad32.exe` (of op Linux met `isql -v`).
2. Start de applicatieservice en controleer in de applicatie- en databaselogs dat de verbinding onder het verwachte serviceaccount en met TLS (`Encrypt` / `SSL`) wordt opgebouwd.
3. Controleer dat configuratiebestanden met connection strings beperkte NTFS- of Linux-rechten hebben en niet met wachtwoorden in versiebeheer staan.

---
id: chocolatey-winget-intune-packaging
title: Softwarepakketten beheren en uitrollen met Chocolatey, winget en Intune (.intunewin)
category: applicaties-databases
subcategory: Applicatiebeheer
description: Kies tussen winget, Chocolatey en Intune Win32-apps (.intunewin), beheer pakketten via Chocolatey CLI en verpak stille installers met betrouwbare detectieregels voor Microsoft Intune.
kind: procedure
platform: Windows 10/11, Microsoft Intune
version: Chocolatey 2.x, winget 1.x, Intune Win32 Content Prep Tool
difficulty: gemiddeld
tech: [Chocolatey, winget, Microsoft Intune, PowerShell, Win32]
tags: [chocolatey, choco, winget, intune, intunewin, intunewinapputil, win32 app, packaging, software uitrol, deployment, detection rule, detectieregel, install command, uninstall command, silent install, system context, mdm, endpoint management]
wp: [B1-K1-W3, B1-K3-W1, B1-K3-W2, P2-K1-W2]
related: [winget-softwarebeheer, msiexec-silent-install-software-uitrol, intune-apparaatbeheer-concept, applicatie-installatie-advies-checklist, licentiebeheer-software-inventaris]
rights: Lokale administratorrechten op de werkplek; Intune Administrator (of passende RBAC-rol) in Microsoft Intune
status: official
errorcodes: [0x87D300C9, 0x80070002, 1603, 3010]
source: Microsoft Learn - Prepare a Win32 app to be uploaded to Microsoft Intune | https://learn.microsoft.com/en-us/mem/intune/apps/apps-win32-prepare | official | niet live gecontroleerd (2026-12)
source: Chocolatey Documentation | https://docs.chocolatey.org/en-us/ | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Windows Package Manager (winget) | https://learn.microsoft.com/en-us/windows/package-manager/winget/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Op een moderne Windows-werkplekomgeving installeer je software niet handmatig per laptop. Met pakketbeheerders (**winget** en **Chocolatey**) en centrale uitrol via **Microsoft Intune Win32-apps (`.intunewin`)** standaardiseer je installaties, updates en deinstallaties zonder interactie van de eindgebruiker. Dit artikel helpt je de juiste methode kiezen en laat de praktijk zien van Chocolatey en Intune Win32-packaging.

## Wanneer gebruik je dit?

- Je wilt op een testwerkplek of beheerserver snel standaardtools installeren en bijwerken (winget of Chocolatey).
- Je moet een `.msi`- of `.exe`-applicatie centraal, stil en herhaalbaar uitrollen naar tientallen of honderden laptops via Microsoft Intune.
- Een Intune Win32-uitrol meldt een installatie- of detectiefout en je wilt het pakket en de detectieregel gericht controleren.

## Vergelijking: winget, Chocolatey en Intune Win32

| Kenmerk | winget | Chocolatey (`choco`) | Intune Win32 (`.intunewin`) |
|---|---|---|---|
| Beheerlaag | Ingebouwde Windows Package Manager | Pakketbeheerder (NuGet/PowerShell) | Centrale MDM-uitrol en rapportage via Intune |
| Pakketbron | Microsoft-communityrepo en Microsoft Store | Publieke communityrepo of eigen interne repo | Eigen geuploade installer (`.msi`, `.exe`, scripts, config) |
| Offline / maatwerkconfig | Beperkt (vooral standaardinstallers) | Sterk met interne repo en eigen pakketten | Volledige controle (transforms, licentiebestanden, wrappers) |
| Centrale rapportage | Via Intune *Microsoft Store app (new)* of eigen tooling | Via RMM of Chocolatey Central Management (betaald) | Ingebouwd per gebruiker en apparaat in Intune |
| Typische inzet | Snelle beheerwerkplek, standaard Store/winget-apps | Beheerscripts, RMM-integratie, interne NuGet-repo | Bedrijfsbrede uitrol van lijnapplicaties en maatwerk |

Voor uitgebreide dagelijkse `winget`-commando's zie het artikel over software beheren met `winget`; voor stille MSI-parameters zie het artikel over `msiexec`.

## Basisbeheer met Chocolatey

Met `choco` beheer je pakketten vanuit een verhoogde PowerShell- of CMD-sessie. De schakeloptie `-y` bevestigt alle prompts automatisch voor stille uitvoering.

Pakketten zoeken en lokale pakketten of beschikbare updates bekijken (alleen lezen):

```powershell safe
choco search notepadplusplus
choco list
choco outdated
```

Installeren, bijwerken en verwijderen (wijzigt geinstalleerde software):

```powershell change admin
choco install notepadplusplus -y
choco upgrade notepadplusplus -y
choco uninstall notepadplusplus -y
```

> [!WAARSCHUWING] Gebruik de publieke Chocolatey Community Repository niet direct voor grootschalige productie-uitrol: er gelden strenge rate limits per IP-adres en je bent afhankelijk van externe downloadlocaties. In zakelijke omgevingen host je eigen (geinternaliseerde) pakketten op een interne NuGet-feed.

> [!VERIFIEER] Vanaf Chocolatey v2.0 toont `choco list` uitsluitend lokaal geinstalleerde pakketten (de oude vlag `--local-only` is vervallen) en gebruik je `choco search` voor externe repositories. Controleer bij organisatiebreed gebruik altijd de actuele Chocolatey-licentievoorwaarden en rate limits.

## winget inzetten vanuit Intune (SYSTEM-context)

Binnen Microsoft Intune kun je veel standaardapps direct uitrollen via het apptype **Microsoft Store app (new)**, dat op de achtergrond `winget` gebruikt. Wil je `winget` toch aanroepen vanuit een eigen PowerShell-script onder het `SYSTEM`-account, houd dan rekening met twee valkuilen:

1. `winget.exe` staat onder `SYSTEM` meestal **niet** in `%PATH%`, omdat het een AppX-pakket in `WindowsApps` is.
2. Zonder `--accept-package-agreements` en `--accept-source-agreements` blijft het script onzichtbaar hangen op een bevestigingsvraag.

Opzoeken van `winget.exe` onder `SYSTEM` en een pakket stil installeren in een PowerShell-script:

```powershell change admin
$wingetPad = Resolve-Path "C:\Program Files\WindowsApps\Microsoft.DesktopAppInstaller_*_x64__8wekyb3d8bbwe\winget.exe" |
    Select-Object -Last 1 -ExpandProperty Path
& $wingetPad install --id 7zip.7zip -e --silent --scope machine --accept-package-agreements --accept-source-agreements
```

## Intune Win32-app verpakken (`.intunewin`)

Voor eigen `.msi`-, `.exe`- of scriptgebaseerde installaties verpak je de bronmap met Microsofts **Win32 Content Prep Tool** (`IntuneWinAppUtil.exe`) tot een versleuteld `.intunewin`-archief.

### Stappenplan

1. **Maak een schone mappenstructuur** met uitsluitend de bestanden voor deze ene applicatie (alles in de bronmap wordt meeverpakt):
   - Bronmap: `C:\Packaging\Source\7Zip\` (bevat `7z2408-x64.msi` en eventueel `install.ps1`)
   - Doelmap: `C:\Packaging\Output\`
2. **Genereer het `.intunewin`-bestand**:

```cmd change
IntuneWinAppUtil.exe -c "C:\Packaging\Source\7Zip" -s "7z2408-x64.msi" -o "C:\Packaging\Output" -q
```

| Parameter | Betekenis |
|---|---|
| `-c` | Bronmap (*content folder*) die volledig wordt ingepakt |
| `-s` | Hoofd-setupbestand (*setup file*) binnen de bronmap |
| `-o` | Doelmap waarin het `.intunewin`-bestand wordt geschreven |
| `-q` | Stille modus (*quiet*), zonder interactieve vragen |

3. **Upload in Intune** onder *Apps > Windows > Add > Windows app (Win32)* en vul het installatie- en verwijdercommando in:
   - **Install command (MSI)**: `msiexec /i "7z2408-x64.msi" /qn /norestart`
   - **Uninstall command (MSI)**: `msiexec /x {23170F69-40C1-2702-2408-000001000000} /qn /norestart`
   - **Install command (PowerShell-wrapper in 64-bit)**: `%SystemRoot%\SysNative\WindowsPowerShell\v1.0\powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install.ps1`
   - **Install behavior**: kies `System` voor machinebrede installaties (`Program Files`) of `User` voor profielinstallaties (`AppData`).
4. **Configureer een betrouwbare detectieregel (Detection Rule)** zodat Intune weet of de app al (of na installatie succesvol) aanwezig is:

| Detectietype | Wanneer gebruiken | Voorbeeld |
|---|---|---|
| MSI | Bij standaard `.msi`-installers | MSI ProductCode `{GUID}` + optioneel versiecontrole |
| File | Bij `.exe`-installers zonder vaste MSI-code | `C:\Program Files\7-Zip\7z.exe` met *File version >= 24.08* |
| Registry | Bij instellingen of versies in het register | `HKLM\SOFTWARE\7-Zip` sleutel of `DisplayVersion` |
| Custom script | Bij complexe voorwaarden of meerdere versies | PowerShell-script dat exitcode `0` + tekst op stdout geeft |

Voorbeeld van een eenvoudig PowerShell-detectiescript (een app geldt alleen als **gedetecteerd** wanneer het script eindigt met exitcode `0` **en** niet-lege tekst naar standaarduitvoer schrijft):

```powershell safe
$doel = "C:\Program Files\7-Zip\7z.exe"
$minVersie = [version]"24.08.0.0"

if (Test-Path $doel) {
    $gevonden = [version](Get-Item $doel).VersionInfo.FileVersionRaw
    if ($gevonden -ge $minVersie) {
        Write-Output "Gedetecteerd: 7-Zip $gevonden"
        exit 0
    }
}
exit 1
```

5. **Test altijd lokaal onder `SYSTEM`** op een schone test-VM voordat je breed uitrolt (bijvoorbeeld door een shell als `NT AUTHORITY\SYSTEM` te openen met Sysinternals `PsExec -i -s cmd.exe` en exact het Intune-commando uit te voeren).

## Voorbeelduitvoer

Voorbeelduitvoer van `IntuneWinAppUtil.exe` en `choco list` op fictieve beheerwerkplek `WS-PACK01`:

```text output
C:\Packaging> IntuneWinAppUtil.exe -c "C:\Packaging\Source\7Zip" -s "7z2408-x64.msi" -o "C:\Packaging\Output" -q
Validating parameters
Validated parameters with 12 milliseconds
Compressing the source folder 'C:\Packaging\Source\7Zip' to 'C:\Users\beheer\AppData\Local\Temp\...\IntuneWinPackage\Contents\7z2408-x64.intunewin'
Calculated size for folder 'C:\Packaging\Source\7Zip' is 1945600 with 10 milliseconds
...
File 'C:\Packaging\Output\7z2408-x64.intunewin' has been generated successfully

INFO Done !!!

PS C:\> choco list
Chocolatey v2.3.0
7zip 24.8.0
notepadplusplus 8.7.1
2 packages installed.
```

## Veelvoorkomende fouten

- **`0x87D300C9` (The application was not detected after installation completed)** — De installatie zelf gaf exitcode `0`, maar de detectieregel klopt niet (verkeerd pad, te hoge versie-eis, of bij een custom script wel `exit 0` maar geen `Write-Output`). Controleer pad en versie exact op de testmachine.
- **32-bits versus 64-bits omleiding in Intune** — De Intune Management Extension draait als 32-bits proces. Roep je `powershell.exe` direct aan zonder `SysNative`, dan schrijven registeracties onbedoeld naar `WOW6432Node` en leest `ProgramFiles` mogelijk `Program Files (x86)`. Gebruik `%SystemRoot%\SysNative\WindowsPowerShell\v1.0\powershell.exe` of schakel bij detectiescripts *Run script in 64-bit PowerShell host* in.
- **Bronmap bevat overbodige bestanden** — `IntuneWinAppUtil.exe` pakt de hele `-c`-map in. Staat je installer los in `C:\Downloads\`, dan verpak je al je downloads mee. Gebruik altijd een aparte map per applicatie.
- **Exitcode `3010` breekt uitrol af of herstart werkplek onverwacht** — `3010` betekent "geslaagd, herstart vereist" (*Soft reboot*). Gebruik `/norestart` in je installatiecommando en controleer de Return Codes-tabel in Intune.
- **`0x80070002` (File not found)** — Bestandsnaam in het installatiecommando komt niet overeen met het bestand in de `.intunewin`-bronmap, of er ontbreken aanhalingstekens rond paden met spaties.

## Controle achteraf

1. Rol het pakket eerst uit naar een kleine **pilotgroep** van testapparaten (bijvoorbeeld `GRP-Pilot-Apps`).
2. Controleer op de testmachine het Intune-logbestand op download-, installatie- en detectieresultaat:

```powershell safe admin
Select-String -Path "C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\IntuneManagementExtension.log" -Pattern "7z2408|exitCode|Detection" | Select-Object -Last 20
```

3. Verifieer dat de applicatie start onder een **standaardgebruikersaccount** (zonder adminrechten) en test ook het **uninstall-commando** via Intune voordat je breed toewijst.

---
id: reverse-proxy-load-balancing-concept
title: Reverse proxy en load balancing: concept, architectuur en algoritmen
category: applicaties-databases
subcategory: Webservers en architectuur
description: Begrijp het verschil tussen forward en reverse proxy, Layer 4 versus Layer 7 load balancing, TLS-terminatie, verdeelalgoritmen, health checks en HTTP-headers zoals X-Forwarded-For.
kind: concept
platform: Platformonafhankelijk (Linux, Windows, Cloud)
difficulty: gemiddeld
tech: [Reverse Proxy, Load Balancer, Nginx, HAProxy, HTTP/HTTPS, TLS]
tags: [reverse proxy, forward proxy, load balancing, load balancer, layer 4, layer 7, tls termination, ssl offloading, round robin, least connections, ip hash, health check, sticky sessions, x-forwarded-for, x-forwarded-proto, nginx, haproxy, upstream, backend, high availability]
wp: [B1-K2-W1, B1-K3-W1, P2-K1-W1, P2-K2-W1]
related: [linux-reverse-proxy-nginx-certbot, linux-webserver-apache-nginx, iis-website-installeren-beheren, http-statuscodes-rest, high-availability-beschikbaarheid-sla-rekenen, tls-certificaten-openssl]
rights: Beheertoegang op de proxyserver voor configuratie; conceptuele kennis vereist geen speciale rechten
status: official
errorcodes: [502, 503, 504]
source: NGINX Documentation - HTTP Load Balancing | https://docs.nginx.com/nginx/admin-guide/load-balancer/http-load-balancer/ | official | niet live gecontroleerd (2026-12)
source: HAProxy Documentation | https://www.haproxy.org/ | official | niet live gecontroleerd (2026-12)
source: MDN Web Docs - Proxy servers and tunneling | https://developer.mozilla.org/en-US/docs/Web/HTTP/Proxy_servers_and_tunneling | official | niet live gecontroleerd (2026-12)
---
## Doel

In een productieomgeving verbindt een gebruiker bijna nooit rechtstreeks met de applicatiepoort van een enkele webserver (zoals poort `8080` of `3000`). Daarvoor staat een **reverse proxy** en vaak een **load balancer** (zoals Nginx, HAProxy, Traefik, IIS ARR of een cloud load balancer). Deze laag bundelt beveiliging, TLS-certificaten, routering en schaalbaarheid op een centraal punt.

## Wanneer gebruik je dit?

- Je wilt meerdere interne webapplicaties (of Docker-containers) achter een enkel publiek IP-adres op poort `443` publiceren op basis van domeinnaam of URL-pad.
- Je wilt verkeer verdelen over twee of meer applicatieservers voor hogere beschikbaarheid (HA) en onderhoud zonder downtime.
- Je moet storingen als `502 Bad Gateway`, `503 Service Unavailable`, `504 Gateway Timeout` of verkeerde client-IP's in serverlogs oplossen.

## Forward proxy versus reverse proxy

| Kenmerk | Forward proxy | Reverse proxy |
|---|---|---|
| Staat namens | De **clients** (werkplekken in een bedrijfsnetwerk) | De **servers** (backends in het datacenter/DMZ) |
| Doel | Uitgaand internetverkeer filteren, cachen of anonimiseren | Inkomend verkeer ontvangen, beveiligen en doorsturen naar backends |
| Wie weet van de proxy? | Client is vaak expliciet geconfigureerd voor de proxy | Transparant voor de client (deze denkt met de appserver zelf te praten) |
| Voorbeeld | Squid als uitgaande webproxy op school of kantoor | Nginx of HAProxy voor een webshop of intern portaal |

### Kerntaken van een reverse proxy

- **TLS-terminatie (SSL offloading)**: de proxy handelt HTTPS (`443`) en certificaatvernieuwing centraal af. Afhankelijk van het beveiligingsbeleid gaat het interne verkeer daarna versleuteld (*TLS re-encryption* / *end-to-end TLS*) of over een streng gesegmenteerd backend-VLAN naar de applicatieserver.
- **Host- en padroutering**: verkeer voor `portaal.contoso.local` gaat naar backendgroep A, terwijl `api.contoso.local` of `/api/` naar backendgroep B gaat.
- **Afschermen en beveiligen**: interne IP-adressen, applicatiepoorten en servertijden blijven verborgen; de proxy kan rate limiting, compressie en beveiligingsheaders toevoegen.

## Layer 4 versus Layer 7 load balancing

Een load balancer verdeelt inkomende verbindingen over een pool van backendservers (*upstream*). Dit gebeurt op transportlaag (**L4**) of applicatielaag (**L7**):

| Eigenschap | Layer 4 (TCP / UDP) | Layer 7 (HTTP / HTTPS) |
|---|---|---|
| OSI-laag | Transportlaag (IP-adres en TCP/UDP-poort) | Applicatielaag (HTTP-headers, URL-pad, cookies, Host) |
| TLS-inspectie | Niet nodig (kan TLS-verkeer ongelezen doorgeven: *TLS passthrough*) | Vaak wel (TLS-terminatie om HTTP-verkeer te kunnen inspecteren) |
| Routeringsmogelijkheden | Alleen op IP/poort | Slimme routering op domeinnaam, URL (`/api`), methode of header |
| Snelheid / CPU-belasting | Zeer laag (snelle pakket-/verbindingsschakeling) | Iets hoger door HTTP-parsing en TLS-afhandeling |
| Typische toepassing | Databases, SMTP, LDAP, hoge TCP-doorvoer | Websites, REST-API's, microservices, meerdere apps achter een IP |

## Load-balancing-algoritmen

| Algoritme | Werking | Wanneer kiezen? |
|---|---|---|
| Round Robin | Stuurt verzoeken om beurten naar elke server (`1 -> 2 -> 3 -> 1`) | Gelijkwaardige servers met vergelijkbare verzoekduur (meest standaard) |
| Weighted Round Robin | Geeft krachtiger servers een hoger gewicht (`weight=3` vs `weight=1`) | Mix van zwaardere en lichtere backendservers, of gefaseerde migratie |
| Least Connections | Kiest de server met de minste actieve open verbindingen | Wisselende duur van verzoeken (bijv. lange rapportages of API-calls) |
| IP Hash / Sticky Sessions | Koppelt een client (op IP of sessiecookie) aan steeds dezelfde backend | Legacy-apps die sessies alleen lokaal in het RAM van de webserver bewaren |

> [!TIP] Vermijd sticky sessions waar mogelijk: als een backend uitvalt verliezen gekoppelde gebruikers hun sessie, en clients achter een groot bedrijfs-NAT-IP komen allemaal op dezelfde server terecht. Moderne applicaties bewaren sessies liever centraal (bijvoorbeeld in Redis of een database), zodat elke backend elk verzoek kan afhandelen (*stateless*).

## Health checks en hoge beschikbaarheid van de proxy zelf

Een load balancer verhoogt de beschikbaarheid alleen als hij kapotte backends automatisch uit de pool haalt:

- **Passieve health check**: de proxy merkt tijdens echt gebruikersverkeer dat een backend fouten geeft of niet antwoordt (bijv. `max_fails=3 fail_timeout=30s` in open-source Nginx) en slaat die server tijdelijk over.
- **Actieve health check**: de load balancer pollt zelf periodiek een endpoint zoals `GET /health` (bijv. elke 5 seconden in HAProxy of cloud load balancers) en haalt een falende node weg voordat gebruikers een fout zien.

> [!WAARSCHUWING] Een enkele reverse proxy of load balancer is zelf een **Single Point of Failure (SPOF)**. In productie plaats je daarom meestal twee proxies in een actief-passief of actief-actief paar (bijvoorbeeld met VRRP/Keepalived en een virtueel IP-adres, of een beheerde cloud load balancer).

## Essentiele HTTP-headers achter een reverse proxy

Omdat de proxy een nieuwe TCP-verbinding opent naar de backend, ziet de backend standaard het IP-adres van de proxy als afzender en `http` als protocol. Daarom stuurt een goed geconfigureerde L7-proxy deze headers mee:

- `Host`: de oorspronkelijke domeinnaam die de gebruiker opvroeg (`app.contoso.local`).
- `X-Forwarded-For`: het oorspronkelijke IP-adres van de client (voor logging, auditing en IP-filters).
- `X-Forwarded-Proto`: het oorspronkelijke protocol (`https`), zodat de backend geen eindeloze redirect-lus naar HTTPS veroorzaakt.
- `X-Real-IP`: vaak gebruikt in Nginx-omgevingen voor het directe client-IP.

> [!LET OP] Zorg dat backends alleen verkeer accepteren vanaf het IP-adres van de reverse proxy (via een firewallregel) en alleen van die vertrouwde proxy `X-Forwarded-For`-headers geloven. Anders kan een aanvaller zelf een vervalste `X-Forwarded-For`-header meesturen.

## Compact configuratievoorbeeld (Nginx)

Voor een volledige installatie met Let's Encrypt zie het artikel over Nginx als reverse proxy met Certbot. Onderstaand fragment toont het architectuurprincipe van een `upstream`-pool met twee backends (`SRV-APP01` en `SRV-APP02`) en het doorgeven van de forwarding-headers:

```ini change
upstream app_backends {
    least_conn;
    server 10.10.30.11:8080 max_fails=3 fail_timeout=30s;
    server 10.10.30.12:8080 max_fails=3 fail_timeout=30s;
}

server {
    listen 443 ssl;
    server_name app.contoso.local;

    ssl_certificate     /etc/ssl/certs/app.contoso.local.crt;
    ssl_certificate_key /etc/ssl/private/app.contoso.local.key;

    location / {
        proxy_pass http://app_backends;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 5s;
        proxy_read_timeout 60s;
    }
}
```

## Voorbeelduitvoer

Architectuuroverzicht met fictieve servers (`SRV-PROXY01` in DMZ, twee appservers in intern backend-VLAN) en een `curl -I`-test:

```text output
[Browser / Client]
       |  HTTPS :443 (app.contoso.local)
       v
[SRV-PROXY01: 192.0.2.10]  <-- TLS-terminatie, L7 load balancing (least_conn)
   |                  |
   | HTTP :8080       | HTTP :8080
   v                  v
[SRV-APP01]        [SRV-APP02]
10.10.30.11        10.10.30.12

$ curl -I https://app.contoso.local/health
HTTP/2 200
server: nginx
date: Tue, 01 Dec 2026 10:15:42 GMT
content-type: application/json
strict-transport-security: max-age=31536000
```

## Veelvoorkomende fouten

- **`502 Bad Gateway`** — De proxy kan geen geldige respons van de backend krijgen. Meestal draait de applicatieservice niet, luistert deze op een verkeerde poort of alleen op `127.0.0.1`, of blokkeert een firewall/SELinux de verbinding tussen proxy en backend.
- **`503 Service Unavailable`** — Alle backends in de pool zijn als ongezond gemarkeerd door de health check, of een verbindingslimiet is bereikt. Controleer de status van alle backendnodes en het `/health`-endpoint.
- **`504 Gateway Timeout`** — De backend accepteerde de verbinding wel, maar gaf niet binnen `proxy_read_timeout` antwoord (vaak door een trage databasequery of vastgelopen worker). Onderzoek de applicatie- en databaselogs voordat je klakkeloos de timeout verhoogt.
- **Eindeloze HTTPS-redirect-lus (`ERR_TOO_MANY_REDIRECTS`)** — De proxy doet TLS-terminatie en praat via HTTP met de backend, maar stuurt `X-Forwarded-Proto: https` niet mee (of de backend vertrouwt de proxy-header niet). De backend denkt dat de client op HTTP zit en stuurt steeds een `301`/`302` naar HTTPS terug.
- **In backend-logs staat bij elk bezoek het IP van de proxy** — De applicatie of webserver op de backend gebruikt `$remote_addr` zonder de vertrouwde proxy in te stellen om `X-Forwarded-For` te lezen.

## Controle achteraf

Test na configuratie de syntax van de proxy, de HTTPS-respons en de netwerkscheiding:

```bash safe admin
sudo nginx -t
curl -I https://app.contoso.local/health
```

1. `nginx -t` meldt `syntax is ok` en `test is successful`; `curl -I` geeft status `200 OK` en een geldige TLS-keten terug.
2. Voer een gecontroleerde failovertest uit in een test- of onderhoudsvenster: stop tijdelijk een backend (`SRV-APP01`) en controleer dat verzoeken zonder foutmelding automatisch naar `SRV-APP02` gaan.
3. Controleer de access- en errorlogs van zowel de proxy als de backends: het echte client-IP wordt correct gelogd en er verschijnen geen `502`, `503` of `504`-meldingen.
4. Controleer met een poorttest vanaf een clientnetwerk dat de backendpoorten (`10.10.30.11:8080`) **niet** rechtstreeks buiten de proxy om bereikbaar zijn.
