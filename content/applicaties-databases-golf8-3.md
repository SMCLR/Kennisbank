---
id: redis-sentinel-cluster-high-availability-concept
title: Redis Sentinel en Redis Cluster voor hoge beschikbaarheid
category: applicaties-databases
subcategory: NoSQL
description: Vergelijkt Redis Sentinel voor automatische failover met Redis Cluster voor horizontale schaling en hoge beschikbaarheid.
kind: concept
platform: Redis
difficulty: gevorderd
tech: [Redis, Redis Sentinel, Redis Cluster]
tags: [redis, sentinel, cluster, high availability, failover, quorum, sharding, hash slots, nosql, replicatie, master, replica]
wp: [P2-K1-W1, P2-K1-W3]
related: [nosql-redis-mongodb-concepten, database-replicatie-ha-concept, database-change-data-capture-cdc-concept, mongodb-indexen-explain-query-optimalisatie]
status: practice
errorcodes: []
source: Redis Documentation | https://redis.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een enkele Redis-instantie vormt een Single Point of Failure en is gebonden aan het werkgeheugen van een enkele server. In dit artikel leer je wanneer je kiest voor Redis Sentinel (automatische failover met replicatie) en wanneer Redis Cluster nodig is (horizontale schaling via sharding gecombineerd met failover).

## Sentinel versus Cluster

**Redis Sentinel** bewaakt een primaire Redis-node (master) en een of meer replica's. Zodra een meerderheid van de Sentinel-processen (het **quorum**) vaststelt dat de master niet meer reageert (`SDOWN` wordt `ODOWN`), kiezen de Sentinels een replica en promoveren die tot nieuwe master. Applicaties vragen via Sentinel op welke node op dat moment schrijfrechten heeft. Sentinel verdeelt de data niet over meerdere masters; alle data moet in het geheugen van een enkele master passen.

**Redis Cluster** verdeelt sleutels automatisch over `16384` hash slots die over meerdere primaire nodes (shards) zijn gespreid. Elke primaire node krijgt minimaal een eigen replica voor failover. Een cluster gebruikt het gossip-protocol over een aparte clusterbuspoort (standaard clientpoort plus `10000`, dus `16379` bij poort `6379`) en stuurt clients met een `MOVED`- of `ASK`-verwijzing naar de juiste shard.

| Kenmerk | Redis Sentinel | Redis Cluster |
| --- | --- | --- |
| Hoofddoel | Hoge beschikbaarheid (HA) | HA en horizontale schaling (sharding) |
| Dataverdeling | Volledige dataset op elke node | Verdeeld over `16384` hash slots |
| Minimum voor productie | 1 master, 2 replica's, 3 Sentinels | 3 masters met elk 1 replica (6 nodes) |
| Failover-coordinatie | Externe Sentinel-processen met quorum | Ingebouwd gossip-protocol tussen nodes |
| Multi-key transacties | Volledig ondersteund | Alleen binnen hetzelfde hash slot (`{tag}`) |
| Client-vereisten | Sentinel-aware driver | Cluster-aware driver (ondersteunt `MOVED`) |

## Status controleren en failover testen

Controleer voor wijzigingen altijd de huidige topologie van Sentinel of het cluster.

```bash safe
# Sentinel-status van master en gekoppelde replica's opvragen
redis-cli -h 127.0.0.1 -p 26379 SENTINEL master mymaster
redis-cli -h 127.0.0.1 -p 26379 SENTINEL replicas mymaster

# Redis Cluster-status en slotverdeling bekijken
redis-cli -c -h 127.0.0.1 -p 6379 CLUSTER INFO
redis-cli -c -h 127.0.0.1 -p 6379 CLUSTER NODES
```

In een gepland onderhoudsvenster kun je Sentinel-drempels aanpassen of een gecontroleerde failover uitvoeren om te testen of applicaties de nieuwe master overnemen.

```bash change
# Time-out voor onbereikbare master instellen op 5000 ms
redis-cli -h 127.0.0.1 -p 26379 SENTINEL SET mymaster down-after-milliseconds 5000

# Gecontroleerde failover starten op Sentinel
redis-cli -h 127.0.0.1 -p 26379 SENTINEL FAILOVER mymaster
```

## Voorbeeld

```text output
127.0.0.1:26379> SENTINEL master mymaster
 1) "name"
 2) "mymaster"
 3) "ip"
 4) "10.20.0.11"
 5) "port"
 6) "6379"
 7) "flags"
 8) "master"
 9) "num-slaves"
10) "2"
11) "num-other-sentinels"
12) "2"
13) "quorum"
14) "2"

127.0.0.1:6379> CLUSTER INFO
cluster_state:ok
cluster_slots_assigned:16384
cluster_slots_ok:16384
cluster_slots_fail:0
cluster_known_nodes:6
cluster_size:3
```

## Veelvoorkomende fouten

- **Een even aantal Sentinels draaien:** Met 2 Sentinels is bij uitval van 1 node geen meerderheid meer mogelijk. Gebruik altijd een oneven aantal (minimaal 3 of 5) op gescheiden hosts.
- **Clusterbuspoort vergeten in de firewall:** Alleen TCP `6379` openzetten is onvoldoende voor Redis Cluster; ook poort `16379` moet tussen clusternodes bereikbaar zijn.
- **Hardcoded IP in de applicatie:** Clients die direct verbinden met het IP-adres van de oude master blijven na een failover schrijven naar een read-only replica of verliezen de verbinding.
- **Dataverlies bij split-brain:** Zonder `min-replicas-to-write 1` en `min-replicas-max-lag 10` kan een geisoleerde oude master nog schrijfacties accepteren die na herstel verloren gaan.

## Controle achteraf

- Controleer bij Sentinel dat `num-other-sentinels` overeenkomt met het verwachte aantal peers en dat elke replica `master_link_status:up` meldt via `INFO replication`.
- Controleer bij Redis Cluster dat `cluster_state:ok` is, alle `16384` slots zijn toegewezen en `cluster_slots_fail:0` blijft.
- Test tijdens een onderhoudsvenster een gecontroleerde failover en verifieer in de applicatielogs dat de client binnen enkele seconden overschakelt.

---
id: mongodb-indexen-explain-query-optimalisatie
title: MongoDB indexen en query-optimalisatie met explain
category: applicaties-databases
subcategory: NoSQL
description: Legt uit hoe je in MongoDB indexen ontwerpt en trage queries analyseert en versnelt met explain().
kind: procedure
platform: MongoDB
difficulty: gemiddeld
tech: [MongoDB, mongosh, B-tree indexen]
tags: [mongodb, index, explain, query optimalisatie, collscan, ixscan, compound index, esr regel, mongosh, performance, nosql]
wp: [P2-K1-W3, B1-K3-W2]
related: [nosql-redis-mongodb-concepten, sql-explain-query-performance, redis-sentinel-cluster-high-availability-concept, database-change-data-capture-cdc-concept]
status: practice
errorcodes: []
source: MongoDB Documentation | https://www.mongodb.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder passende index moet MongoDB elk document in een collectie een voor een doorlezen (`COLLSCAN`), wat bij groeiende tabellen leidt tot hoge CPU-belasting en trage responstijden. In deze procedure analyseer je uitvoeringsplannen met `explain("executionStats")` en ontwerp je gerichte indexen met de ESR-regel.

## Indexstrategie en de ESR-regel

MongoDB maakt standaard alleen een unieke B-tree-index aan op `_id`. Voor filters op meerdere velden gebruik je een **compound index**. De volgorde van velden in zo'n index is cruciaal en volgt de **ESR-regel**:

1. **Equality:** Velden waarop exact wordt gefilterd (`status: "open"`).
2. **Sort:** Velden waarop wordt gesorteerd (`createdAt: -1`), zodat MongoDB geen trage sortering in werkgeheugen hoeft uit te voeren.
3. **Range:** Velden met bereikfilters zoals `$gte`, `$lte`, `$in` of `$ne` (`total: { $gte: 100 }`).

| Plan-stadium (`stage`) | Betekenis | Impact op prestaties |
| --- | --- | --- |
| `COLLSCAN` | Volledige collectiescan zonder index | Hoog; vermijden bij grote collecties |
| `IXSCAN` | Zoeken via een B-tree-index | Laag; gewenst voor selectieve queries |
| `FETCH` | Ophalen van volledige documenten na `IXSCAN` | Normaal; verdwijnt bij covered queries |
| `SORT` | Sorteren in werkgeheugen (limiet 100 MB) | Hoog; voorkom dit met juiste indexvolgorde |
| `PROJECTION_COVERED` | Resultaat komt volledig uit de index | Zeer laag; hoogste leessnelheid |

## Analyseren en indexen aanmaken

Inspecteer eerst de bestaande indexen en meet de huidige query zonder iets te wijzigen.

```bash safe
# Bestaande indexen bekijken en uitvoeringsstatistieken meten
mongosh "mongodb://localhost:27017/webshop" --eval '
  db.orders.getIndexes();
  db.orders.find({ status: "open", total: { $gte: 100 } })
    .sort({ createdAt: -1 })
    .explain("executionStats");
'
```

Maak daarna een compound index aan volgens de ESR-regel (`status`, `createdAt`, `total`) en ruim eventuele overbodige enkelvoudige indexen op die al door het prefix worden gedekt.

```bash change
# Compound index aanmaken volgens ESR (Equality, Sort, Range)
mongosh "mongodb://localhost:27017/webshop" --eval '
  db.orders.createIndex(
    { status: 1, createdAt: -1, total: 1 },
    { name: "idx_orders_status_created_total" }
  );
'
```

Een geoptimaliseerd uitvoeringsplan herken je aan een lage verhouding tussen onderzochte sleutels, onderzochte documenten en teruggegeven resultaten.

```json safe
{
  "winningPlan": {
    "stage": "FETCH",
    "inputStage": {
      "stage": "IXSCAN",
      "indexName": "idx_orders_status_created_total"
    }
  },
  "executionStats": {
    "nReturned": 18,
    "totalKeysExamined": 18,
    "totalDocsExamined": 18,
    "executionTimeMillis": 2
  }
}
```

## Voorbeeld

```text output
# Voor aanmaken van de index:
stage: "COLLSCAN"
nReturned: 18
totalKeysExamined: 0
totalDocsExamined: 48200
executionTimeMillis: 94

# Na aanmaken van idx_orders_status_created_total:
stage: "IXSCAN" -> "FETCH"
nReturned: 18
totalKeysExamined: 18
totalDocsExamined: 18
executionTimeMillis: 2
```

## Veelvoorkomende fouten

- **Range-veld voor Sort-veld plaatsen:** Een index op `{ status: 1, total: 1, createdAt: -1 }` dwingt MongoDB vaak alsnog tot een `SORT`-stage in geheugen omdat de volgorde na een bereikfilter niet meer gegarandeerd is.
- **Te veel indexen aanmaken:** Elke extra index kost RAM (WiredTiger-cache) en vertraagt `insert`, `update` en `delete` omdat alle B-trees bijgewerkt moeten worden.
- **Prefix-regel negeren:** Een index op `{ status: 1, createdAt: -1 }` versnelt queries op `status` wel, maar een query die alleen op `createdAt` filtert gebruikt deze index niet.
- **Niet-verankerde regex gebruiken:** Een patroon zoals `/factuur/i` zonder beginanker `^` kan geen efficiënte index-range gebruiken en valt terug op een volledige scan.

## Controle achteraf

- Voer `explain("executionStats")` opnieuw uit en bevestig dat `COLLSCAN` en in-memory `SORT` zijn verdwenen.
- Controleer dat `totalDocsExamined` dicht bij `nReturned` ligt en dat de uitvoertijd merkbaar is gedaald.
- Inspecteer periodiek `db.orders.aggregate([{ $indexStats: {} }])` om ongebruikte indexen op te sporen en veilig te verwijderen.

---
id: sqlite-wal-mode-concurrency-beheer
title: SQLite WAL-mode en gelijktijdige toegang beheren
category: applicaties-databases
subcategory: SQLite
description: Beschrijft hoe Write-Ahead Logging in SQLite de gelijktijdigheid verbetert en hoe je checkpoints en vergrendelingen beheert.
kind: procedure
platform: SQLite
difficulty: gemiddeld
tech: [SQLite, WAL, sqlite3]
tags: [sqlite, wal, write-ahead logging, concurrency, locking, busy_timeout, checkpoint, pragma, database locked, shm]
wp: [P2-K1-W3, B1-K3-W2]
related: [sqlite-basis-cli-beheer, sql-backup-restore, database-backup-compressie-encryptie-testen, sql-explain-query-performance]
status: practice
errorcodes: []
source: SQLite Documentation | https://www.sqlite.org/docs.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In de standaard `DELETE`-journalmodus blokkeert een schrijfactie in SQLite alle gelijktijdige lezers, wat bij webapplicaties of achtergrondservices snel leidt tot `database is locked`-fouten. Met **Write-Ahead Logging (WAL)** kunnen lezers en een schrijver gelijktijdig werken terwijl de database consistent blijft.

## Hoe WAL-mode werkt

Bij WAL schrijft SQLite wijzigingen eerst sequentieel achteraan een apart bestand (`app.db-wal`) in plaats van direct in het hoofdbestand (`app.db`). Een tweede hulpbestand (`app.db-shm`) fungeert als gedeelde geheugenindex zodat processen snel kunnen zien welke pagina's in het WAL-bestand staan.

Lezers lezen een consistente momentopname uit `app.db` plus relevante pagina's uit `app.db-wal`, zonder dat een schrijver hoeft te wachten. Er blijft nog steeds maximaal een actieve schrijver tegelijk mogelijk; daarom combineer je WAL altijd met een `busy_timeout`. Periodiek kopieert een **checkpoint** de wijzigingen vanuit `-wal` terug naar `app.db` (standaard automatisch na `1000` pagina's).

| Checkpoint-modus | Gedrag | Wanneer gebruiken |
| --- | --- | --- |
| `PASSIVE` | Kopieert zoveel mogelijk zonder lezers of schrijvers te blokkeren | Standaard bij automatische checkpoints |
| `FULL` | Wacht op actieve schrijvers en verwerkt alle WAL-frames | Wanneer `-wal` merkbaar groter wordt |
| `RESTART` | Als `FULL`, maar zorgt dat volgende schrijver aan begin van `-wal` start | Voorkomen van aanhoudende groei zonder verkleinen |
| `TRUNCATE` | Als `RESTART` en verkleint het `-wal`-bestand naar `0` bytes | Onderhoudsmoment of voor een koude bestandsverplaatsing |

## WAL inschakelen en beheren

Controleer eerst de huidige instellingen en de bestandsgroottes rondom de database.

```sql safe
PRAGMA journal_mode;
PRAGMA synchronous;
PRAGMA busy_timeout;
PRAGMA wal_autocheckpoint;
```

```bash safe
# Hoofdbestand en eventuele WAL/SHM-bestanden inspecteren
ls -lh /var/lib/myapp/app.db*
```

Schakel daarna WAL-mode in. De instelling `journal_mode=WAL` wordt persistent in de databaseheader opgeslagen; `busy_timeout` en `synchronous` stel je per sessie (in de applicatieverbinding) in.

```sql change
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA busy_timeout = 5000;
PRAGMA wal_checkpoint(TRUNCATE);
```

## Voorbeeld

```text output
sqlite> PRAGMA journal_mode = WAL;
wal
sqlite> PRAGMA busy_timeout = 5000;
sqlite> PRAGMA wal_checkpoint(TRUNCATE);
0|0|0
```

De uitvoer `0|0|0` betekent: `0` (niet geblokkeerd door een andere verbinding), `0` resterende pagina's in het WAL-bestand en `0` pagina's overgeslagen.

## Veelvoorkomende fouten

- **WAL gebruiken op een netwerkschijf (NFS of SMB):** Het `-shm`-bestand vereist betrouwbare lokale shared-memory locking. Op een netwerkshare kan dit tot databasecorruptie leiden; gebruik WAL uitsluitend op lokale opslag.
- **Alleen het `.db`-bestand kopieren als back-up:** Als nog niet alle wijzigingen zijn gecheckpoint, mis je transacties uit `-wal` of krijg je een corrupte kopie. Gebruik altijd `sqlite3 app.db ".backup '/backup/app.db'"` of `VACUUM INTO`.
- **Langlopende lees-transacties:** Een open `SELECT`-cursor houdt een oude momentopname vast waardoor checkpoints het WAL-bestand niet kunnen leegmaken en `-wal` gigabytes groot kan worden.
- **`busy_timeout` vergeten:** Zonder wachttijd faalt een tweede gelijktijdige schrijfactie direct met `SQLITE_BUSY` (`database is locked`).

## Controle achteraf

- Controleer met `PRAGMA journal_mode;` dat de database exact `wal` teruggeeft.
- Verifieer met `ls -lh` dat het `-wal`-bestand na een `TRUNCATE`-checkpoint terugkeert naar `0` bytes.
- Test met twee gelijktijdige sessies dat lezen tijdens een open schrijftransactie zonder blokkade blijft werken en dat `PRAGMA integrity_check;` de waarde `ok` geeft.

---
id: database-change-data-capture-cdc-concept
title: Change Data Capture (CDC) architectuur en werking
category: applicaties-databases
subcategory: Back-up en architectuur
description: Legt uit hoe Change Data Capture databasewijzigingen bijna realtime uit transactielogs uitleest en doorstuurt naar andere systemen.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [CDC, WAL, Binlog, Debezium]
tags: [cdc, change data capture, wal, binlog, logical replication, debezium, streaming, event driven, data pipeline, replicatie]
wp: [P2-K1-W1, P2-K1-W3]
related: [database-replicatie-ha-concept, redis-sentinel-cluster-high-availability-concept, mongodb-indexen-explain-query-optimalisatie, database-backup-compressie-encryptie-testen]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties willen wijzigingen uit een operationele database vaak direct doorzetten naar een zoekindex, een Redis-cache of een datawarehouse zonder de productiedatabase zwaar te belasten. In dit artikel leer je hoe **Change Data Capture (CDC)** werkt en waarom log-based CDC de voorkeur heeft boven polling of triggers.

## Wat is Change Data Capture?

CDC detecteert elke `INSERT`, `UPDATE` en `DELETE` op brontabellen en zet deze om in een stroom van gestructureerde events. In plaats van telkens zware query's op de brondatabase uit te voeren, leest een **log-based CDC-connector** (zoals Debezium) het interne transactielog van de database uit: de Write-Ahead Log (`WAL` met `logical replication`) bij PostgreSQL, de `binlog` bij MySQL/MariaDB of Change Streams boven op de `oplog` bij MongoDB.

| Methode | Belasting op brondatabase | Detecteert `DELETE` | Typische latentie |
| --- | --- | --- | --- |
| Polling (`updated_at`) | Hoog bij korte intervallen | Nee (alleen soft-deletes) | Seconden tot minuten |
| Database-triggers | Gemiddeld tot hoog (synchroon) | Ja | Milliseconden |
| Log-based CDC | Laag (asynchroon via transactielog) | Ja (inclusief oude waarden) | Milliseconden tot seconden |

Log-based CDC bewaart de exacte transactievolgorde en vangt ook directe wijzigingen op die buiten de applicatielaag om zijn uitgevoerd.

## Brondatabase controleren en CDC-event begrijpen

Controleer op een PostgreSQL-brondatabase eerst of logische replicatie actief is en welke replicatieslots en publicaties bestaan.

```sql safe
SHOW wal_level;
SELECT slot_name, plugin, active,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS wal_lag
FROM pg_replication_slots;
SELECT pubname FROM pg_publication;
```

Om een tabel beschikbaar te maken voor een logische CDC-consumer maak je een publicatie aan en stel je zo nodig `REPLICA IDENTITY` in zodat oude kolomwaarden bij updates en deletes beschikbaar zijn.

```sql change
CREATE PUBLICATION cdc_orders FOR TABLE public.orders;
ALTER TABLE public.orders REPLICA IDENTITY FULL;
```

Een CDC-connector vertaalt elke logregel naar een event met een `before`- en `after`-toestand en een operatiecode (`c` voor create, `u` voor update, `d` voor delete).

```json safe
{
  "op": "u",
  "ts_ms": 1765053840120,
  "source": { "db": "webshop", "table": "orders" },
  "before": { "id": 1042, "status": "open" },
  "after": { "id": 1042, "status": "paid" }
}
```

## Voorbeeld

```text output
 wal_level
-----------
 logical
(1 row)

  slot_name   |  plugin  | active | wal_lag
--------------+----------+--------+---------
 debezium_ord | pgoutput | t      | 128 kB
(1 row)
```

## Veelvoorkomende fouten

- **Inactief replicatieslot niet opruimen:** Zolang een CDC-consumer uitstaat, bewaart de database alle WAL-segmenten vanaf `restart_lsn`. Zonder monitoring of `max_slot_wal_keep_size` kan de schijf vollopen en valt de brondatabase stil.
- **Ontbrekende `REPLICA IDENTITY`:** Bij de standaardinstelling stuurt PostgreSQL bij een `DELETE` alleen de primaire sleutel mee en niet de overige oude kolomwaarden.
- **Geen idempotente verwerking aan de ontvangende kant:** CDC levert doorgaans *at-least-once* af; bij een herstart kan hetzelfde event opnieuw aankomen en mag het niet tot dubbele records leiden.
- **Ongecoordineerde schemawijzigingen (DDL):** Een hernoemde of verwijderde kolom kan downstream-consumers laten crashen als er geen schema-beheer of versiecontrole is ingericht.

## Controle achteraf

- Controleer dat `wal_level` op `logical` staat en dat het replicatieslot `active = t` meldt met een kleine, stabiele `wal_lag`.
- Test een `INSERT`, `UPDATE` en `DELETE` op een testrecord en verifieer dat alle drie de events in de juiste volgorde bij de consumer aankomen.
- Stel een waarschuwing in op oplopende `wal_lag` en schijfgebruik van de WAL-map zodat een stilgevallen connector tijdig wordt opgemerkt.

---
id: database-backup-compressie-encryptie-testen
title: Database-back-ups comprimeren, versleutelen en herstellen testen
category: applicaties-databases
subcategory: Back-up en architectuur
description: Beschrijft hoe je database-back-ups veilig comprimeert, versleutelt en periodiek met een restore-test valideert.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [PostgreSQL, OpenSSL, zstd, SHA-256]
tags: [backup, restore, compressie, encryptie, zstd, gzip, openssl, sha256, rpo, rto, 3-2-1 regel, hersteltest]
wp: [B1-K3-W2, P2-K1-W3]
related: [sql-backup-restore, database-replicatie-ha-concept, sqlite-wal-mode-concurrency-beheer, database-change-data-capture-cdc-concept]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onversleutelde SQL-dump bevat gevoelige klantgegevens en neemt onnodig veel opslagruimte in. Bovendien heeft een back-up pas waarde wanneer aantoonbaar is dat herstel lukt binnen de afgesproken **RTO** (maximale hersteltijd) en **RPO** (maximaal acceptabel dataverlies). In deze procedure bouw je een veilige back-uppijplijn en voer je een geisoleerde hersteltest uit.

## Compressie, encryptie en de 3-2-1-regel

De volgorde in de pijplijn is essentieel: **eerst comprimeren, daarna versleutelen**. Versleutelde data gedraagt zich als willekeurige bytes met hoge entropie en laat zich nauwelijks meer comprimeren. Gebruik voor opslag de **3-2-1-regel**: bewaar minimaal 3 kopieen op 2 verschillende opslagmedia, waarvan 1 offsite (bij voorkeur immutable tegen ransomware).

| Stap | Hulpmiddel | Doel | Aandachtspunt |
| --- | --- | --- | --- |
| Dump maken | `pg_dump` / `mysqldump` | Logisch consistente export | Gebruik `set -o pipefail` in scripts |
| Comprimeren | `zstd` of `gzip` | Opslag en bandbreedte beperken | Altijd uitvoeren voor versleuteling |
| Versleutelen | `openssl enc` / `age` | Vertrouwelijkheid van persoonsgegevens | Sleutel los opslaan in kluis of KMS |
| Integriteit | `sha256sum` | Detecteren van bitrot of manipulatie | Checksum meeverzenden naar offsite-opslag |

## Back-up pijplijn en hersteltest uitvoeren

De onderstaande pijplijn streamt een PostgreSQL-dump direct door `zstd` en `openssl`, zonder tijdelijke platte tekst op schijf achter te laten, en berekent daarna een SHA-256-checksum.

```bash change
# Fail-fast activeren zodat elke fout in de pijplijn direct zichtbaar is
set -euo pipefail
umask 077

BACKUP="/var/backups/db/app_20261206.sql.zst.enc"

pg_dump -U postgres appdb \
  | zstd -T0 -3 \
  | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt \
      -pass file:/etc/backup-keys/db.pass -out "$BACKUP"

sha256sum "$BACKUP" > "${BACKUP}.sha256"
```

Controleer de integriteit en de bestandsrechten voordat je een geisoleerde hersteltest uitvoert.

```bash safe
# Checksum en bestandsrechten (0600) controleren
sha256sum -c /var/backups/db/app_20261206.sql.zst.enc.sha256
ls -lh /var/backups/db/app_20261206.sql.zst.enc
```

Herstel het archief periodiek in een aparte testdatabase om zowel het wachtwoord als de SQL-inhoud te valideren.

```bash change
set -euo pipefail
dropdb --if-exists -U postgres appdb_restore_test
createdb -U postgres appdb_restore_test

openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
  -pass file:/etc/backup-keys/db.pass \
  -in /var/backups/db/app_20261206.sql.zst.enc \
  | zstd -dc \
  | psql -v ON_ERROR_STOP=1 -U postgres -d appdb_restore_test
```

## Voorbeeld

```text output
/var/backups/db/app_20261206.sql.zst.enc: OK
-rw------- 1 postgres postgres 18M Dec  6 20:40 /var/backups/db/app_20261206.sql.zst.enc

SET
CREATE TABLE
COPY 14280
ALTER TABLE
```

## Veelvoorkomende fouten

- **Eerst versleutelen en daarna comprimeren:** Het archief wordt nauwelijks kleiner en kost onnodig veel CPU-tijd.
- **Sleutelbestand naast de back-up bewaren:** Als het wachtwoordbestand op dezelfde schijf of in dezelfde S3-bucket staat als de back-up, biedt encryptie geen bescherming bij diefstal.
- **`pipefail` vergeten in bash-scripts:** Zonder `set -o pipefail` kan `pg_dump` falen terwijl `openssl` een leeg versleuteld bestand wegschrijft met exitcode `0`.
- **Nooit een restore testen:** Een beschadigde dump, een vergeten extensie of een verkeerde sleutel ontdek je zonder hersteltest pas tijdens een echte storing.
- **Te ruime bestandsrechten:** Zonder `umask 077` of `chmod 600` kunnen andere lokale gebruikers back-upbestanden of sleutels uitlezen.

## Controle achteraf

- Controleer dat `sha256sum -c` de status `OK` meldt en dat het bestand rechten `0600` heeft.
- Voer een steekproefquery uit op `appdb_restore_test` (aantal rijen en meest recente transactiedatum) en meet of de totale hersteltijd binnen de RTO blijft.
- Verifieer dat een kopie offsite is weggeschreven en dat het sleutelbestand veilig in de wachtwoordkluis of KMS staat opgeslagen.
