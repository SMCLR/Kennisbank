---
id: appdb-pg-gin-gist-brin-indexen
title: PostgreSQL indextypen kiezen: B-tree, GIN, GiST en BRIN voor JSONB, tekst en tijdreeksen
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit wanneer je in PostgreSQL kiest voor B-tree, GIN, GiST of BRIN en hoe je deze indextypen aanmaakt en controleert voor JSONB, tekst en tijdreeksen.
kind: reference
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, GIN, GiST, BRIN, JSONB]
tags: [postgresql, indexen, b-tree, gin, gist, brin, jsonb, tijdreeksen, performance, query-optimalisatie]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-indexen-verdiepend-ontwerp-onderhoud, appdb-pg-full-text-search-tsvector, appdb-pg-postgis-geografische-queries, postgresql-pg-stat-statements-trage-queries]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/indexes-types.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard B-tree-index werkt uitstekend voor gelijkheids- en bereikqueries, maar schiet tekort bij JSONB-documenten, full-text search, geografische data of miljarden rijen met oplopende tijdstempels. Door het juiste indextype te kiezen versnel je zoekopdrachten aanzienlijk en voorkom je onnodig grote indexen en trage schrijfoperaties.

## Indextypen en gebruiksscenario's

PostgreSQL ondersteunt meerdere gespecialiseerde indexstructuren. Elk type heeft een eigen interne opbouw, geheugen- en schijfgebruik en ondersteunde operatoren.

| Indextype | Interne werking | Beste toepassingen | Belangrijkste operatoren | Nadeel / aandachtspunt |
| --- | --- | --- | --- | --- |
| `B-tree` | Gebalanceerde zoekboom op geordende sleutels | Primaire sleutels, `ORDER BY`, numerieke en datum-bereiken | `=`, `<`, `<=`, `>`, `>=`, `BETWEEN`, `IS NULL` | Niet geschikt voor zoeken in samengestelde JSONB-waarden of volledige tekst |
| `GIN` | Inverted index per element of term | `jsonb`, arrays (`text[]`), `tsvector`, `pg_trgm` | `@>`, `?`, `?&`, `?|`, `@@`, `&&` | Relatief groot en trager bij updates (`fastupdate` buffert wijzigingen) |
| `GiST` | Gebalanceerde boom met overlappende begrenzingsgebieden | Geografische data (PostGIS), `daterange`/`tsrange`, exclusieconstraints | `&&`, `@>`, `<@`, `<->` (afstand) | Vaak iets trager bij exacte tekstzoekopdrachten dan GIN |
| `BRIN` | Slaat alleen min- en max-waarden op per blokreeks (`pages_per_range`) | Zeer grote append-only tabellen met tijdstempels of oplopende ID's | `<`, `<=`, `=`, `>=`, `>` op gecorreleerde kolommen | Ineffectief als de fysieke volgorde op schijf niet overeenkomt met de kolomwaarde |

Voor JSONB-kolommen biedt GIN twee veelgebruikte operator classes: het standaard `jsonb_ops` (ondersteunt `@>`, `?`, `?&`, `?|`) en het compactere `jsonb_path_ops` (alleen `@>`, maar aanzienlijk kleiner en sneller).

## Configuratie en commando's

Maak per kolomtype een passende index aan. Gebruik `CONCURRENTLY` op productietabellen zodat schrijfacties niet geblokkeerd worden.

```sql admin
-- GIN-index op JSONB voor containment-queries (@>)
CREATE INDEX CONCURRENTLY idx_events_payload_gin
  ON app_events USING gin (payload jsonb_path_ops);

-- GiST-index op een tijdsbereik voor overlap-queries (&&)
CREATE INDEX CONCURRENTLY idx_bookings_period_gist
  ON room_bookings USING gist (booking_period);

-- BRIN-index op een grote append-only logtabel (standaard 128 pages per range)
CREATE INDEX CONCURRENTLY idx_sensor_logs_ts_brin
  ON sensor_logs USING brin (recorded_at)
  WITH (pages_per_range = 64);
```

Controleer met `EXPLAIN (ANALYZE, BUFFERS)` of de planner de nieuwe index daadwerkelijk inzet en vergelijk de indexgrootte met een B-tree.

```sql safe
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, recorded_at
FROM sensor_logs
WHERE recorded_at >= NOW() - INTERVAL '2 hours';

SELECT indexrelname,
       pg_size_pretty(pg_relation_size(indexrelid)) AS index_size,
       idx_scan
FROM pg_stat_user_indexes
WHERE relname IN ('app_events', 'room_bookings', 'sensor_logs')
ORDER BY pg_relation_size(indexrelid) DESC;
```

## Voorbeeld

Een BRIN-index op een tijdreekstabel van tientallen gigabytes is vaak slechts enkele kilobytes groot en gebruikt een `Bitmap Index Scan` om irrelevante datablokken over te slaan.

```text output
Bitmap Heap Scan on sensor_logs  (cost=18.42..1420.15 rows=4820 width=16) (actual time=1.214..4.832 rows=4795 loops=1)
  Recheck Cond: (recorded_at >= (now() - '02:00:00'::interval))
  Rows Removed by Index Recheck: 1205
  Heap Blocks: lossy=96
  Buffers: shared hit=98
  ->  Bitmap Index Scan on idx_sensor_logs_ts_brin  (cost=0.00..17.21 rows=6000 width=0) (actual time=0.048..0.049 rows=1280 loops=1)
        Index Cond: (recorded_at >= (now() - '02:00:00'::interval))
        Buffers: shared hit=2
Planning Time: 0.211 ms
Execution Time: 5.104 ms
```

In het plan zijn `Heap Blocks: lossy=96` en `Rows Removed by Index Recheck` normaal bij BRIN: de index filtert hele blokreeksen en PostgreSQL controleert daarna alleen de rijen in de overgebleven blokken.

## Veelvoorkomende fouten

- Een BRIN-index aanmaken op een kolom met willekeurige waarden (zoals UUIDv4) of een tabel met veel `UPDATE`-operaties, waardoor de fysieke correlatie verdwijnt en BRIN vrijwel elk blok moet lezen.
- De standaard `jsonb_ops`-index aanmaken terwijl applicaties alleen `@>` gebruiken, waardoor de index onnodig groot blijft.
- Bij GIN-indexen op intensief beschreven tabellen geen rekening houden met de `pending list` (`fastupdate = on`), wat plotselinge latentiepieken veroorzaakt zodra de lijst wordt leeggeveegd.
- Een reguliere `CREATE INDEX` zonder `CONCURRENTLY` draaien op een drukke productietabel, waardoor `INSERT`, `UPDATE` en `DELETE` wachten tot de index gereed is.

## Controle achteraf

Controleer de correlatie van kolommen waarvoor je BRIN gebruikt (`correlation` dicht bij `1` of `-1` is vereist) en verifieer dat geen enkele index `INVALID` is achtergebleven na een onderbroken `CONCURRENTLY`-opdracht.

```sql safe
SELECT tablename, attname, correlation
FROM pg_stats
WHERE tablename = 'sensor_logs' AND attname = 'recorded_at';

SELECT indexrelid::regclass AS index_name, indisvalid
FROM pg_index
WHERE NOT indisvalid;
```

---
id: appdb-pg-full-text-search-tsvector
title: Full-Text Search in PostgreSQL inrichten met tsvector, tsquery en GIN-indexen
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je Nederlandstalige full-text search in PostgreSQL bouwt met gegenereerde tsvector-kolommen, websearch_to_tsquery, ts_rank en GIN-indexen.
kind: procedure
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, Full-Text Search, tsvector, tsquery, GIN]
tags: [postgresql, full-text-search, tsvector, tsquery, gin, dutch, ranking, zoeken, indexen, generated-column]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-pg-gin-gist-brin-indexen, postgresql-psql-basis, postgresql-pg-stat-statements-trage-queries]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/textsearch.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zoeken met `ILIKE '%zoekterm%'` dwingt PostgreSQL vaak tot een volledige tabelscan en houdt geen rekening met werkwoordsvormen, meervouden of stopwoorden. Met de ingebouwde Full-Text Search (FTS) van PostgreSQL doorzoek je grote hoeveelheden tekst razendsnel, taalkundig slim en gerangschikt op relevantie zonder direct een externe zoekmachine zoals Elasticsearch in te richten.

## Werking en kernbegrippen

PostgreSQL splitst tekst met een taalconfiguratie (zoals `'dutch'` of `'english'`) in genormaliseerde stamwoorden (lexemen) en slaat hun posities op in het datatype `tsvector`. Een zoekopdracht wordt omgezet naar een `tsquery` en vergeleken met de operator `@@`.

| Onderdeel | Functie / syntax | Gebruik in de praktijk |
| --- | --- | --- |
| `tsvector` | `to_tsvector('dutch', kolom)` | Bevat de unieke lexemen en woordposities van een document |
| `setweight` | `setweight(to_tsvector(...), 'A')` | Geeft titelwoorden (`A`) een hoger gewicht dan broodtekst (`B` of `C`) |
| `websearch_to_tsquery` | `websearch_to_tsquery('dutch', invoer)` | Verwerkt veilige gebruikersinvoer inclusief `"exacte zin"`, `OR` en `-uitsluiting` |
| `ts_rank` / `ts_rank_cd` | `ts_rank(search_tsv, query)` | Berekent een relevantiescore op basis van frequentie en gewichten |
| `ts_headline` | `ts_headline('dutch', body, query)` | Genereert een korte samenvatting met gemarkeerde zoektermen |

Sinds PostgreSQL 12 kun je een `GENERATED ALWAYS AS (...) STORED`-kolom gebruiken, zodat de `tsvector` automatisch wordt bijgewerkt bij elke `INSERT` of `UPDATE` zonder dat je een losse trigger hoeft te onderhouden.

## Stappenplan

Voeg een opgeslagen gegenereerde `tsvector`-kolom toe aan een artikelentabel en plaats daar een GIN-index op.

```sql admin
CREATE TABLE kb_articles (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  search_tsv TSVECTOR GENERATED ALWAYS AS (
    setweight(to_tsvector('dutch', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('dutch', coalesce(body, '')), 'B')
  ) STORED
);

CREATE INDEX idx_kb_articles_search_gin
  ON kb_articles USING gin (search_tsv);
```

Voer vervolgens een zoekopdracht uit met `websearch_to_tsquery`, rangschik op relevantie met `ts_rank` en toon een fragment met `ts_headline`.

```sql safe
WITH q AS (
  SELECT websearch_to_tsquery('dutch', 'backup "point in time" -mysql') AS query
)
SELECT a.id,
       a.title,
       round(ts_rank(a.search_tsv, q.query)::numeric, 4) AS score,
       ts_headline('dutch', a.body, q.query, 'MaxWords=20, MinWords=8') AS snippet
FROM kb_articles a, q
WHERE a.search_tsv @@ q.query
ORDER BY score DESC
LIMIT 10;
```

## Voorbeeld

Met `to_tsvector('dutch', ...)` zie je hoe PostgreSQL Nederlandse woorden terugbrengt naar hun stam en stopwoorden zoals `en`, `van` en `de` weglaat.

```text output
SELECT to_tsvector('dutch', 'Incrementele back-ups herstellen van de PostgreSQL-database');
                              to_tsvector
-----------------------------------------------------------------------
 'back':3 'back-up':2 'databas':9 'herstel':5 'incrementel':1 'postgresql':8 'postgresql-databas':7 'up':4
(1 row)
```

Een gebruiker die zoekt op `herstellen` of `hersteld` krijgt hierdoor hetzelfde lexeem `'herstel'` en vindt het document direct via de GIN-index.

## Veelvoorkomende fouten

- `to_tsquery()` direct aanroepen met ruwe gebruikersinvoer: een spatie of speciaal teken veroorzaakt direct een syntaxfout (`ERROR: syntax error in tsquery`). Gebruik altijd `websearch_to_tsquery()` of `plainto_tsquery()`.
- Verschillende taalconfiguraties gebruiken bij het indexeren (`'dutch'`) en zoeken (`'simple'`), waardoor de GIN-index niet aansluit of zoekresultaten ontbreken.
- `coalesce(kolom, '')` vergeten bij het samenvoegen van kolommen met `||`, waardoor een `NULL`-waarde in één kolom de hele `tsvector` op `NULL` zet.
- `ts_headline()` uitvoeren op alle duizenden resultaten vóór de `LIMIT`-clausule, wat onnodig veel CPU kost omdat PostgreSQL dan elk document opnieuw moet parsen.

## Controle achteraf

Verifieer met `EXPLAIN (ANALYZE, BUFFERS)` dat een zoekopdracht de GIN-index aanspreekt en controleer welke tekstconfiguraties beschikbaar zijn.

```sql safe
SELECT cfgname FROM pg_ts_config WHERE cfgname IN ('dutch', 'english', 'simple');

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title
FROM kb_articles
WHERE search_tsv @@ websearch_to_tsquery('dutch', 'postgresql backup');
```

---
id: appdb-pg-pgbackrest-incrementele-backup
title: PostgreSQL incrementele back-ups en WAL-archivering inrichten met pgBackRest
category: applicaties-databases
subcategory: PostgreSQL
description: Beschrijft hoe je met pgBackRest volledige, differentiële en incrementele back-ups plus parallelle WAL-archivering inricht en controleert voor PostgreSQL.
kind: procedure
platform: PostgreSQL / Linux
difficulty: gevorderd
tech: [PostgreSQL, pgBackRest, WAL, Backup, PITR]
tags: [postgresql, pgbackrest, backup, incrementeel, differentieel, wal-archivering, pitr, disaster-recovery, compressie]
wp: [B1-K3-W1, P2-K2-W1]
related: [postgresql-pitr-basebackup-wal-herstelprocedure, postgresql-back-up-pg-dump-restore, postgresql-wal-compressie-checkpoints-tuning]
status: practice
errorcodes: []
source: pgBackRest User Guide | https://pgbackrest.org/user-guide.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor grotere PostgreSQL-databases zijn dagelijkse logische dumps met `pg_dump` of herhaalde volledige `pg_basebackup`-kopieën te traag en te groot. Met `pgBackRest` maak je gecomprimeerde, parallelle volledige, differentiële en incrementele back-ups op bestands- en paginaniveau, inclusief betrouwbare WAL-archivering voor Point-in-Time Recovery (PITR).

## Back-uptypen en kerninstellingen

pgBackRest groepeert configuratie in een *stanza* (een logische naam voor één PostgreSQL-cluster) en ondersteunt drie back-uptypen die op elkaar voortbouwen.

| Back-uptype | Vlag | Wat wordt opgeslagen | Herstelafhankelijkheid |
| --- | --- | --- | --- |
| Full (`full`) | `--type=full` | Volledige kopie van het hele PostgreSQL-datacluster | Zelfstandig herstelbaar |
| Differential (`diff`) | `--type=diff` | Alle gewijzigde bestanden sinds de laatste `full`-back-up | Vereist de laatste `full`-back-up |
| Incremental (`incr`) | `--type=incr` | Alle gewijzigde bestanden sinds de laatste `full`, `diff` of `incr` | Vereist de hele keten tot aan de laatste `full` |

Belangrijke kenmerken zijn ingebouwde SHA-1-checksums per bestand, parallelle compressie (`zst` of `lz4`), retentiebeheer (`repo1-retention-full`) en directe ondersteuning voor lokale schijven, SSH-repositories en S3-compatibele objectopslag.

## Configuratie en commando's

Configureer eerst `/etc/pgbackrest/pgbackrest.conf` voor een stanza met de naam `prod_main`.

```ini change
[global]
repo1-path=/var/lib/pgbackrest
repo1-retention-full=2
repo1-retention-diff=7
compress-type=zst
compress-level=3
process-max=4
start-fast=y

[prod_main]
pg1-path=/var/lib/postgresql/16/main
pg1-port=5432
```

Koppel WAL-archivering in `postgresql.conf` aan pgBackRest en herlaad of herstart PostgreSQL (wijzigen van `archive_mode` vereist een herstart).

```ini change
# Fragment in postgresql.conf
archive_mode = on
archive_command = 'pgbackrest --stanza=prod_main archive-push %p'
max_wal_senders = 5
wal_level = replica
```

Initialiseer de stanza, controleer de WAL-archivering en voer een eerste volledige back-up gevolgd door een incrementele back-up uit als gebruiker `postgres`.

```bash change
sudo -u postgres pgbackrest --stanza=prod_main stanza-create
sudo -u postgres pgbackrest --stanza=prod_main check
sudo -u postgres pgbackrest --stanza=prod_main --type=full backup
sudo -u postgres pgbackrest --stanza=prod_main --type=incr backup
```

## Voorbeeld

Met `pgbackrest info` bekijk je de status van de stanza, de opgebouwde back-upketen, de compressieverhouding en het beschikbare WAL-bereik.

```text output
stanza: prod_main
    status: ok
    cipher: none

    db (current)
        wal archive min/max (16): 0000000100000014000000A1/0000000100000014000000C8

        full backup: 20261206-020001F
            timestamp start/stop: 2026-12-06 02:00:01+01 / 2026-12-06 02:04:18+01
            wal start/stop: 0000000100000014000000A1 / 0000000100000014000000A4
            database size: 42.6GB, database backup size: 42.6GB
            repo1: backup set size: 11.4GB, backup size: 11.4GB

        incr backup: 20261206-020001F_20261207-020002I
            timestamp start/stop: 2026-12-07 02:00:02+01 / 2026-12-07 02:00:39+01
            wal start/stop: 0000000100000014000000B9 / 0000000100000014000000BA
            database size: 43.1GB, database backup size: 1.8GB
            repo1: backup set size: 11.9GB, backup size: 512.4MB
            backup reference list: 20261206-020001F
```

De incrementele back-up was in 37 seconden klaar en schreef slechts 512,4 MB gecomprimeerde data weg in plaats van ruim 43 GB.

## Veelvoorkomende fouten

- `pgbackrest check` overslaan na configuratie, waardoor een fout in `archive_command` pas wordt opgemerkt als `pg_wal` volloopt.
- De `repo1-path` op hetzelfde bestandssysteem plaatsen als `pg1-path`: bij een defecte schijf of filesystem-corruptie verlies je zowel de database als alle back-ups.
- `process-max` hoger instellen dan het aantal beschikbare CPU-cores of I/O-capaciteit van de server, waardoor productiequeries vertragen tijdens een back-up.
- Nooit een proefherstel uitvoeren op een testserver (`pgbackrest --stanza=prod_main restore`), waardoor fouten in rechten of WAL-retentie onopgemerkt blijven.

## Controle achteraf

Controleer zowel vanuit pgBackRest als vanuit PostgreSQL of de laatste back-up en WAL-archivering zonder fouten zijn verlopen.

```bash safe
sudo -u postgres pgbackrest --stanza=prod_main info
```

```sql safe
SELECT archived_count, failed_count, last_archived_wal, last_archived_time, last_failed_wal
FROM pg_stat_archiver;
```

---
id: appdb-pg-patroni-etcd-ha-cluster
title: High Availability PostgreSQL-cluster met Patroni, etcd en HAProxy: architectuur en failover
category: applicaties-databases
subcategory: PostgreSQL
description: Legt de architectuur van een High Availability PostgreSQL-cluster met Patroni, etcd en HAProxy uit en toont hoe je status controleert en een gecontroleerde switchover uitvoert.
kind: concept
platform: PostgreSQL / Linux
difficulty: gevorderd
tech: [PostgreSQL, Patroni, etcd, HAProxy]
tags: [postgresql, patroni, etcd, haproxy, high-availability, failover, switchover, streaming-replication, quorum, cluster]
wp: [P2-K2-W1, B1-K3-W2]
related: [postgresql-pgbouncer-connection-pooling, appdb-pg-pgbackrest-incrementele-backup, postgresql-wal-compressie-checkpoints-tuning]
status: practice
errorcodes: []
source: Patroni Documentation | https://patroni.readthedocs.io/en/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard PostgreSQL streaming replication repliceert data naar een standby-node, maar voert bij uitval van de primary niet automatisch een veilige promotie uit. Met Patroni, een gedistribueerde configuratiestore zoals `etcd` en een loadbalancer zoals `HAProxy` voorkom je split-brain, automatiseer je failover en leid je applicatieverkeer altijd naar de actieve primary.

## Architectuur en taakverdeling

Een productieklare opzet bestaat minimaal uit een oneven aantal `etcd`-nodes (meestal 3) voor quorum, twee of drie PostgreSQL-nodes met een lokale Patroni-daemon, en HAProxy voor verkeersroutering op basis van de Patroni REST API.

| Component | Rol in het cluster | Belangrijkste mechanisme |
| --- | --- | --- |
| `etcd` | Distributed Configuration Store (DCS) | Bewaart de *leader lock* met TTL via Raft-consensus (quorum bij 2 van 3 nodes) |
| `Patroni` | Cluster-orchestrator per DB-node | Vernieuwt elke `loop_wait` seconden de leader lock, start/stopt PostgreSQL en regelt promotie of rewind |
| `PostgreSQL` | Database-engine | Voert streaming replication en eventueel `pg_rewind` uit om oude primaries weer als replica aan te sluiten |
| `HAProxy` | TCP-loadbalancer voor clients | Controleert elke seconde Patroni's HTTP-endpoints (`/primary` en `/replica`) en stuurt verkeer door |

Als de primary zijn leader lock in `etcd` niet binnen `ttl` seconden kan vernieuwen, degradeert Patroni zichzelf naar read-only (of stopt PostgreSQL) terwijl de replica met de kleinste replicatieachterstand de lock overneemt en promoveert.

## Configuratie en commando's

Een compact voorbeeld van `/etc/patroni/patroni.yml` op node 1 (`pg-node1`) met `pg_rewind` en `etcd3` ingeschakeld:

```yaml change
scope: pg-ha-prod
namespace: /service/
name: pg-node1

restapi:
  listen: 0.0.0.0:8008
  connect_address: 10.20.30.11:8008

etcd3:
  hosts:
    - 10.20.30.21:2379
    - 10.20.30.22:2379
    - 10.20.30.23:2379

bootstrap:
  dcs:
    ttl: 30
    loop_wait: 10
    retry_timeout: 10
    maximum_lag_on_failover: 1048576
    postgresql:
      use_pg_rewind: true
      parameters:
        wal_level: replica
        hot_standby: "on"
        wal_log_hints: "on"
        max_wal_senders: 10
        max_replication_slots: 10

postgresql:
  listen: 0.0.0.0:5432
  connect_address: 10.20.30.11:5432
  data_dir: /var/lib/postgresql/16/patroni
  authentication:
    replication:
      username: replicator
      password: <wachtwoord>
    superuser:
      username: postgres
      password: <wachtwoord>
```

HAProxy routeert schrijfverkeer (poort 5000) uitsluitend naar de node waarop `GET /primary` HTTP-status `200` teruggeeft.

```ini change
# Fragment in /etc/haproxy/haproxy.cfg
listen pg_primary
    bind *:5000
    mode tcp
    option httpchk GET /primary
    http-check expect status 200
    default-server inter 3s fall 3 rise 2 on-marked-down shutdown-sessions
    server pg-node1 10.20.30.11:5432 maxconn 300 check port 8008
    server pg-node2 10.20.30.12:5432 maxconn 300 check port 8008
    server pg-node3 10.20.30.13:5432 maxconn 300 check port 8008
```

Beheer het cluster altijd via `patronictl` in plaats van direct met `systemctl stop postgresql`.

```bash safe
patronictl -c /etc/patroni/patroni.yml list
```

```bash change
# Gecontroleerde switchover voor gepland onderhoud
patronictl -c /etc/patroni/patroni.yml switchover --master pg-node1 --candidate pg-node2 --force
```

## Voorbeeld

Uitvoer van `patronictl list` in een gezond 3-node cluster na een switchover naar `pg-node2`:

```text output
+ Cluster: pg-ha-prod (7391847261904821504) ----+--------------+-----------+----+-----------+
| Member   | Host        | Role    | State     | TL | Lag in MB |
+----------+-------------+---------+-----------+----+-----------+
| pg-node1 | 10.20.30.11 | Replica | streaming |  2 |         0 |
| pg-node2 | 10.20.30.12 | Leader  | running   |  2 |           |
| pg-node3 | 10.20.30.13 | Replica | streaming |  2 |         0 |
+----------+-------------+---------+-----------+----+-----------+
```

Alle nodes zitten op timeline `2` (`TL`), de replica's hebben `0 MB` lag en `pg-node1` is na de switchover automatisch weer aangesloten als replica.

## Veelvoorkomende fouten

- Slechts twee `etcd`-nodes inzetten: bij uitval van één node is er geen meerderheid (quorum) meer en bevriest het hele cluster in read-only modus.
- `wal_log_hints = on` (of data checksums) vergeten in te schakelen, waardoor `pg_rewind` na een ongeplande failover faalt en de oude primary volledig opnieuw gebaseerd moet worden.
- `on-marked-down shutdown-sessions` weglaten in HAProxy, waardoor bestaande TCP-verbindingen na een failover aan een gedegradeerde node blijven hangen.
- Configuratie in `postgresql.conf` handmatig aanpassen op één node in plaats van via `patronictl edit-config`, waardoor Patroni de wijziging overschrijft.

## Controle achteraf

Controleer de status van de REST API, het `etcd`-quorum en of HAProxy verkeer naar de juiste primary stuurt.

```bash safe
curl -s -o /dev/null -w "%{http_code}\n" http://10.20.30.12:8008/primary
etcdctl --endpoints=http://10.20.30.21:2379,http://10.20.30.22:2379,http://10.20.30.23:2379 endpoint status --write-out=table
psql -h 127.0.0.1 -p 5000 -U postgres -c "SELECT inet_server_addr(), pg_is_in_recovery();"
```

---
id: appdb-pg-pg-repack-online-bloat
title: Tabel- en indexbloat in PostgreSQL online opruimen met pg_repack zonder lange locks
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je met pg_repack tabel- en indexbloat in PostgreSQL veilig online verwijdert zonder de langdurige ACCESS EXCLUSIVE locks van VACUUM FULL.
kind: procedure
platform: PostgreSQL / Linux
difficulty: gevorderd
tech: [PostgreSQL, pg_repack, MVCC, Bloat, VACUUM]
tags: [postgresql, pg_repack, bloat, vacuum-full, locks, online-onderhoud, mvcc, schijfruimte, indexen]
wp: [P2-K1-W3, B1-K3-W2]
related: [postgresql-autovacuum-bloat-xid-wraparound-begrijpen, sql-indexen-verdiepend-ontwerp-onderhoud, postgresql-pg-stat-statements-trage-queries]
status: practice
errorcodes: []
source: pg_repack Documentation | https://reorg.github.io/pg_repack/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na grote `DELETE`- of `UPDATE`-acties markeert regulier `VACUUM` oude rijversies wel als herbruikbaar, maar geeft het de lege schijfruimte meestal niet terug aan het besturingssysteem. `VACUUM FULL` doet dat wel, maar blokkeert de hele tabel met een `ACCESS EXCLUSIVE`-lock. Met `pg_repack` herstel je tabel- en indexbloat vrijwel volledig online zonder merkbare downtime.

## Werking en vereisten

`pg_repack` maakt op de achtergrond een nieuwe schaduwtabel aan met alle actuele rijen, legt een trigger en een logtabel aan om tussentijdse wijzigingen vast te leggen, bouwt de indexen opnieuw op en wisselt de tabellen daarna in enkele milliseconden om in de systeemcatalogus.

| Eigenschap | `VACUUM` | `VACUUM FULL` | `pg_repack` |
| --- | --- | --- | --- |
| Geeft schijfruimte terug aan OS | Alleen aan het einde van de tabel | Ja | Ja |
| Blokkeert lezen/schrijven tijdens uitvoering | Nee | Ja (`ACCESS EXCLUSIVE` gedurende hele duur) | Alleen zeer kort bij start en swap |
| Vereist extra vrije schijfruimte | Nee | Ja (circa 1x tabel- + indexgrootte) | Ja (circa 1x tabel- + indexgrootte) |
| Vereist `PRIMARY KEY` of `NOT NULL UNIQUE`-index | Nee | Nee | Ja (voor tabellen; voor losse indexen niet) |

Zorg dat de client-binary `pg_repack` en de database-extensie exact dezelfde versie hebben en dat de schijf voldoende vrije ruimte heeft voor de tijdelijke schaduwtabel.

## Stappenplan

Installeer de extensie in de doeldatabase en controleer eerst welke tabellen veel dode tuples of opgeblazen omvang hebben.

```sql admin
CREATE EXTENSION IF NOT EXISTS pg_repack;
```

```sql safe
SELECT relname,
       n_live_tup,
       n_dead_tup,
       pg_size_pretty(pg_total_relation_size(relid)) AS total_size
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC
LIMIT 10;
```

Test eerst met `--dry-run` of de tabel voldoet aan de vereisten (zoals een primaire sleutel) en voer daarna de online repack uit met parallelle workers (`-j`).

```bash safe
# Controleer zonder wijzigingen
pg_repack -h 127.0.0.1 -U postgres -d appdb --table public.audit_events --dry-run
```

```bash change
# Herpak één specifieke tabel inclusief alle indexen met 2 parallelle jobs
pg_repack -h 127.0.0.1 -U postgres -d appdb \
  --table public.audit_events \
  --jobs 2 \
  --wait-timeout 60

# Alleen alle indexen van een tabel online herbouwen (sneller bij pure indexbloat)
pg_repack -h 127.0.0.1 -U postgres -d appdb \
  --table public.audit_events \
  --only-indexes
```

## Voorbeeld

Tijdens en na uitvoering toont `pg_repack` de voortgang en het succesvol omwisselen van de tabel:

```text output
INFO: repacking table "public.audit_events"
LOG: (query) SELECT repack.repack_apply($1, $2, $3, $4, $5, $6)
INFO: swap completed for table "public.audit_events"
```

Na afloop daalt de totale omvang van `public.audit_events` in `pg_total_relation_size` direct, bijvoorbeeld van `38 GB` naar `14 GB`, en komt `24 GB` direct vrij op het bestandssysteem.

## Veelvoorkomende fouten

- Te weinig vrije schijfruimte hebben: `pg_repack` heeft ruimte nodig voor zowel de oude als de nieuwe tabel plus tijdelijke WAL-segmenten; een volle schijf laat de database crashen.
- `pg_repack` uitvoeren op een tabel zonder `PRIMARY KEY` of `NOT NULL UNIQUE`-index, waardoor de tabel wordt overgeslagen met `WARNING: relation ... must have a primary key or not-null unique keys`.
- Langlopende rapportagequeries of open `idle in transaction`-sessies negeren: `pg_repack` wacht aan het begin of bij de swap op een korte lock en kan bij een te krappe `--wait-timeout` afbreken of andere queries in de wachtrij zetten.
- Niet letten op replicatievertraging: het herschrijven van een tabel van tientallen gigabytes genereert veel WAL-verkeer richting standby-nodes.

## Controle achteraf

Controleer de nieuwe tabelgrootte, draai een `ANALYZE` als je direct actuele statistieken wilt en verifieer dat er geen tijdelijke `repack`-objecten zijn achtergebleven.

```sql safe
SELECT pg_size_pretty(pg_relation_size('public.audit_events')) AS table_size,
       pg_size_pretty(pg_indexes_size('public.audit_events')) AS indexes_size,
       pg_size_pretty(pg_total_relation_size('public.audit_events')) AS total_size;

SELECT relname FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'repack' AND c.relkind = 'r';
```

---
id: appdb-pg-timescaledb-hypertables-tijdreeksen
title: Tijdreeksdata opslaan en comprimeren met TimescaleDB hypertables in PostgreSQL
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je met de TimescaleDB-extensie in PostgreSQL hypertables, tijdgebaseerde chunks, kolomgebaseerde compressie en automatische retentie inricht.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, TimescaleDB, Hypertables, Tijdreeksen]
tags: [postgresql, timescaledb, hypertables, chunks, tijdreeksen, compressie, retentie, time_bucket, monitoring, iot]
wp: [P2-K1-W3, B1-K3-W1]
related: [postgresql-partitionering-grote-tabellen, appdb-pg-gin-gist-brin-indexen, postgresql-extensions-uuid-pgcrypto-citext]
status: practice
errorcodes: []
source: TimescaleDB Documentation | https://docs.timescale.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

IoT-sensoren, servermetingen en financiële ticks produceren miljoenen rijen per dag. In een reguliere PostgreSQL-tabel groeien indexen uit het geheugen en wordt het verwijderen van oude data via `DELETE` traag door bloat. Met TimescaleDB gebruik je automatische tijdgebaseerde partitionering (*hypertables*), sterke kolomgebaseerde compressie en directe `DROP CHUNK`-retentie binnen standaard PostgreSQL.

## Werking en kernbegrippen

Een hypertable gedraagt zich voor applicaties als één normale SQL-tabel, maar TimescaleDB verdeelt de data achter de schermen automatisch in tijdgebaseerde partities (*chunks*), bijvoorbeeld per dag of per week.

| Concept / functie | Doel | Praktische richtlijn |
| --- | --- | --- |
| `create_hypertable()` | Zet een reguliere tabel om in een hypertable | Kies een `chunk_time_interval` zodat één actieve chunk in RAM past (bijv. `1 day` of `7 days`) |
| `time_bucket()` | Groepeert tijdstempels in vaste intervallen (zoals `5 minutes` of `1 hour`) | Sneller en flexibeler dan `date_trunc()` bij aggregaties |
| Compressie (`timescaledb.compress`) | Zet rijgebaseerde chunks om in kolomgebaseerde arrays | Levert vaak 80 tot 95 procent schijfbesparing op voor oudere chunks |
| `add_compression_policy()` | Comprimeert chunks automatisch na een ingestelde leeftijd | Comprimeer zodra er vrijwel geen wijzigingen meer plaatsvinden (bijv. na `7 days`) |
| `add_retention_policy()` | Verwijdert verlopen chunks via `DROP` in plaats van `DELETE` | Voorkomt bloat en autovacuum-pieken bij het opschonen van historische data |

## Configuratie en commando's

Laad de bibliotheek eerst in `postgresql.conf` en herstart PostgreSQL (vereist `postmaster`-context).

```ini change
# Fragment in postgresql.conf
shared_preload_libraries = 'timescaledb'
```

Activeer de extensie in de database, maak een metriekentabel aan, converteer deze naar een hypertable en stel compressie- en retentiebeleid in.

```sql admin
CREATE EXTENSION IF NOT EXISTS timescaledb;

CREATE TABLE server_metrics (
  recorded_at TIMESTAMPTZ NOT NULL,
  host_id TEXT NOT NULL,
  cpu_pct DOUBLE PRECISION NOT NULL,
  mem_used_mb INTEGER NOT NULL
);

SELECT create_hypertable(
  'server_metrics',
  by_range('recorded_at', INTERVAL '1 day')
);

CREATE INDEX idx_server_metrics_host_time
  ON server_metrics (host_id, recorded_at DESC);

ALTER TABLE server_metrics SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = 'host_id',
  timescaledb.compress_orderby = 'recorded_at DESC'
);

SELECT add_compression_policy('server_metrics', INTERVAL '7 days');
SELECT add_retention_policy('server_metrics', INTERVAL '90 days');
```

Aggregeer metingen over 15-minutenvensters met `time_bucket`:

```sql safe
SELECT time_bucket('15 minutes', recorded_at) AS bucket,
       host_id,
       round(avg(cpu_pct)::numeric, 2) AS avg_cpu,
       max(mem_used_mb) AS peak_mem_mb
FROM server_metrics
WHERE recorded_at >= NOW() - INTERVAL '6 hours'
  AND host_id = 'web-prod-01'
GROUP BY bucket, host_id
ORDER BY bucket DESC;
```

## Voorbeeld

Met `hypertable_compression_stats()` zie je direct hoeveel schijfruimte TimescaleDB bespaart op gecomprimeerde chunks.

```text output
SELECT total_chunks,
       number_compressed_chunks,
       pg_size_pretty(before_compression_total_bytes) AS before_size,
       pg_size_pretty(after_compression_total_bytes) AS after_size
FROM hypertable_compression_stats('server_metrics');

 total_chunks | number_compressed_chunks | before_size | after_size
--------------+--------------------------+-------------+------------
           30 |                       23 | 18 GB       | 1420 MB
(1 row)
```

Van de 30 dagchunks zijn de 23 oudste gecomprimeerd van 18 GB terug naar 1,4 GB, terwijl queries transparant over zowel gecomprimeerde als ongecomprimeerde chunks blijven werken.

## Veelvoorkomende fouten

- `shared_preload_libraries = 'timescaledb'` vergeten in `postgresql.conf`, waardoor `CREATE EXTENSION timescaledb` faalt of achtergrondjobs (compressie en retentie) niet draaien.
- Een unieke of primaire sleutel definiëren zonder de tijdstempelkolom (`recorded_at`), wat PostgreSQL weigert op gepartitioneerde tabellen.
- Een verkeerde `compress_segmentby`-kolom kiezen met extreem hoge cardinaliteit (zoals een unieke `request_id`), waardoor elke segmentgroep maar enkele rijen bevat en de compressieverhouding slecht wordt.
- Het `chunk_time_interval` veel te klein kiezen (bijv. 5 minuten), waardoor duizenden chunks ontstaan en de queryplanner veel tijd verliest aan chunk-selectie.

## Controle achteraf

Controleer de aangemaakte chunks en of de achtergrondjobs voor compressie en retentie actief zijn zonder fouten.

```sql safe
SELECT chunk_name, range_start, range_end, is_compressed
FROM timescaledb_information.chunks
WHERE hypertable_name = 'server_metrics'
ORDER BY range_start DESC
LIMIT 10;

SELECT job_id, proc_name, schedule_interval, last_run_status
FROM timescaledb_information.jobs
WHERE hypertable_name = 'server_metrics';
```

---
id: appdb-pg-postgis-geografische-queries
title: Geografische data en afstandsqueries uitvoeren met PostGIS in PostgreSQL
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je met PostGIS geografische coördinaten opslaat, GiST-indexen aanlegt en nauwkeurige afstands- en nabijheidsqueries in meters uitvoert.
kind: procedure
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, PostGIS, GiST, WGS84, GIS]
tags: [postgresql, postgis, gis, geografie, geometry, geography, srid-4326, st_dwithin, gist, afstandsqueries]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-pg-gin-gist-brin-indexen, postgresql-extensions-uuid-pgcrypto-citext, postgresql-psql-basis]
status: practice
errorcodes: []
source: PostGIS Documentation | https://postgis.net/documentation/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Afstanden berekenen met losse `latitude`- en `longitude`-kolommen en trigonometrische formules in SQL is foutgevoelig en kan geen ruimtelijke index gebruiken. Met de PostGIS-extensie sla je geografische punten, lijnen en polygonen natief op in PostgreSQL en voer je snelle straal-, overlap- en dichtstbijzijnde-buren-queries uit.

## Geometry versus Geography en SRID

PostGIS biedt twee hoofdtypen voor ruimtelijke data. De keuze bepaalt zowel de rekensnelheid als de eenheid van afstanden.

| Kenmerk | `geometry(Point, 4326)` | `geography(Point, 4326)` |
| --- | --- | --- |
| Wiskundig model | Plat cartesisch vlak | Sferoïde (kromming van de aarde, WGS 84) |
| Afstandseenheid bij SRID 4326 | Graden (niet direct bruikbaar voor meters) | Meters (direct nauwkeurig wereldwijd) |
| Snelheid | Zeer snel, ruime functieset | Iets zwaarder qua CPU, ideaal voor GPS-coördinaten |
| Indexering | GiST-index | GiST-index |

Let bij PostGIS altijd op de coördinaatvolgorde: `ST_MakePoint(longitude, latitude)` verwacht eerst de lengtegraad (`X`) en daarna de breedtegraad (`Y`), precies andersom dan veel kaartdiensten tonen.

## Configuratie en commando's

Activeer de extensie, maak een tabel met een `geography`-kolom en leg een GiST-index aan.

```sql admin
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE service_branches (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL
);

CREATE INDEX idx_service_branches_location_gist
  ON service_branches USING gist (location);

INSERT INTO service_branches (name, city, location) VALUES
  ('Vestiging Utrecht Centraal', 'Utrecht', ST_SetSRID(ST_MakePoint(5.1102, 52.0894), 4326)::geography),
  ('Vestiging Amsterdam Zuid', 'Amsterdam', ST_SetSRID(ST_MakePoint(4.8731, 52.3389), 4326)::geography),
  ('Vestiging Rotterdam Blaak', 'Rotterdam', ST_SetSRID(ST_MakePoint(4.4893, 51.9201), 4326)::geography);
```

Zoek alle vestigingen binnen 40 kilometer van een opgegeven punt met `ST_DWithin` (gebruikt de GiST-index) en sorteer op afstand in kilometers.

```sql safe
WITH origin AS (
  SELECT ST_SetSRID(ST_MakePoint(5.1214, 52.0907), 4326)::geography AS pt
)
SELECT b.name,
       b.city,
       round((ST_Distance(b.location, o.pt) / 1000.0)::numeric, 2) AS distance_km
FROM service_branches b, origin o
WHERE ST_DWithin(b.location, o.pt, 40000)
ORDER BY b.location <-> o.pt
LIMIT 5;
```

## Voorbeeld

De query retourneert de vestigingen binnen 40.000 meter, gesorteerd op werkelijke afstand over het aardoppervlak via de KNN-operator `<->`:

```text output
            name            |   city    | distance_km
----------------------------+-----------+-------------
 Vestiging Utrecht Centraal | Utrecht   |        0.78
 Vestiging Amsterdam Zuid   | Amsterdam |       32.42
(2 rows)
```

Rotterdam Blaak valt buiten de straal van 40 km en wordt al in de GiST-index uitgefilterd.

## Veelvoorkomende fouten

- `WHERE ST_Distance(location, origin) < 40000` gebruiken in plaats van `ST_DWithin(location, origin, 40000)`: `ST_Distance` in de `WHERE`-clausule kan de GiST-index niet gebruiken en veroorzaakt een volledige tabelscan.
- `latitude` en `longitude` omwisselen in `ST_MakePoint(lon, lat)`, waardoor Nederlandse locaties ongemerkt ergens in de Indische Oceaan terechtkomen.
- Een `geometry(Point, 4326)`-kolom gebruiken in `ST_DWithin(..., 5000)` en denken dat `5000` meters zijn, terwijl het bij `geometry` SRID 4326 om graden gaat.
- Vergeten om na bulk-imports `ANALYZE service_branches;` uit te voeren, waardoor de planner de ruimtelijke statistieken mist.

## Controle achteraf

Controleer de geïnstalleerde PostGIS-versie en verifieer met `EXPLAIN` dat de GiST-index beschikbaar en bruikbaar is.

```sql safe
SELECT postgis_full_version();

EXPLAIN (ANALYZE, BUFFERS)
SELECT name
FROM service_branches
WHERE ST_DWithin(
  location,
  ST_SetSRID(ST_MakePoint(5.1214, 52.0907), 4326)::geography,
  40000
);
```

---
id: appdb-pg-fdw-foreign-data-wrappers
title: Externe databases en CSV-bestanden koppelen met PostgreSQL Foreign Data Wrappers (postgres_fdw)
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je met postgres_fdw en file_fdw externe PostgreSQL-databases en lokale CSV-bestanden direct bevraagt als tabellen in PostgreSQL.
kind: procedure
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, postgres_fdw, file_fdw, SQL/MED]
tags: [postgresql, fdw, foreign-data-wrapper, postgres_fdw, file_fdw, integratie, csv, externe-database, pushdown]
wp: [B1-K3-W1, P2-K1-W1]
related: [postgresql-extensions-uuid-pgcrypto-citext, postgresql-psql-basis, postgresql-pg-stat-statements-trage-queries]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/postgres-fdw.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms moet een rapportage- of integratiedatabase gegevens uit een andere PostgreSQL-server of een aangeleverd CSV-bestand combineren zonder eerst een volledige ETL-pijplijn op te zetten. Met Foreign Data Wrappers (FDW, gebaseerd op SQL/MED) koppel je externe bronnen als virtuele *foreign tables* die je met normale SQL-joins kunt bevragen.

## Werking en kernbegrippen

Een FDW bestaat uit vier bouwstenen: de extensie (de wrapper), een `FOREIGN SERVER` met verbindingsgegevens, een `USER MAPPING` die lokale databasegebruikers koppelt aan externe inloggegevens, en één of meer `FOREIGN TABLE`-definities.

| Onderdeel | Voorbeeldextensie | Toepassing | Belangrijkste voordeel |
| --- | --- | --- | --- |
| `postgres_fdw` | Meegeleverd (`contrib`) | Andere PostgreSQL-databases bevragen en bijwerken | Ondersteunt `WHERE`-, `JOIN`- en `ORDER BY`-pushdown naar de externe server |
| `file_fdw` | Meegeleverd (`contrib`) | Lokale CSV- of tekstbestanden op de DB-server lezen | Direct query'en met SQL zonder voorafgaande `COPY`-import |
| `IMPORT FOREIGN SCHEMA` | SQL-commando | Automatisch alle tabeldefinities overnemen | Voorkomt handmatig overtypen van tientallen kolommen |

Dankzij *query pushdown* stuurt `postgres_fdw` filters (`WHERE`) en sortering zoveel mogelijk door naar de externe PostgreSQL-server, zodat alleen de benodigde rijen over het netwerk worden verzonden.

## Configuratie en commando's

Koppel een externe PostgreSQL-database (`crm_db` op `10.20.40.15`) in een apart lokaal schema `crm_remote`.

```sql admin
CREATE EXTENSION IF NOT EXISTS postgres_fdw;

CREATE SERVER crm_server
  FOREIGN DATA WRAPPER postgres_fdw
  OPTIONS (host '10.20.40.15', port '5432', dbname 'crm_db', fetch_size '500');

CREATE USER MAPPING FOR example_app_user
  SERVER crm_server
  OPTIONS (user 'crm_readonly', password '<wachtwoord>');

CREATE SCHEMA IF NOT EXISTS crm_remote;

IMPORT FOREIGN SCHEMA public
  LIMIT TO (customers, contracts)
  FROM SERVER crm_server
  INTO crm_remote;
```

Voor het direct uitlezen van een CSV-bestand op de PostgreSQL-host gebruik je `file_fdw` (het bestand moet leesbaar zijn voor de OS-gebruiker `postgres`):

```sql admin
CREATE EXTENSION IF NOT EXISTS file_fdw;
CREATE SERVER csv_files FOREIGN DATA WRAPPER file_fdw;

CREATE FOREIGN TABLE ext_exchange_rates (
  currency_code TEXT,
  rate_to_eur NUMERIC(12,6),
  valid_date DATE
) SERVER csv_files
OPTIONS (filename '/var/lib/postgresql/imports/rates.csv', format 'csv', header 'true');
```

## Voorbeeld

Met `EXPLAIN (VERBOSE)` controleer je of `postgres_fdw` de `WHERE`-clausule netjes doorzet (*Remote SQL*) naar de externe database.

```text output
EXPLAIN (VERBOSE)
SELECT id, company_name
FROM crm_remote.customers
WHERE country = 'NL'
LIMIT 5;

                                            QUERY PLAN
--------------------------------------------------------------------------------------------------
 Limit  (cost=100.00..112.45 rows=5 width=40)
   Output: id, company_name
   ->  Foreign Scan on crm_remote.customers  (cost=100.00..248.10 rows=60 width=40)
         Output: id, company_name
         Remote SQL: SELECT id, company_name FROM public.customers WHERE ((country = 'NL'::text))
```

In `Remote SQL` staat het filter `WHERE ((country = 'NL'::text))` keurig opgenomen, waardoor de externe server het filterwerk doet.

## Veelvoorkomende fouten

- Een join uitvoeren tussen een kleine lokale tabel en een grote foreign table met een functie of lokale datatype-cast in de `WHERE`, waardoor pushdown mislukt en PostgreSQL de hele externe tabel over het netwerk ophaalt.
- Een superuser-account gebruiken in `CREATE USER MAPPING`: gebruik altijd een extern account met minimale `SELECT`-rechten (least privilege).
- `fetch_size` op de standaardwaarde `100` laten staan bij bulk-extracties, wat onnodig veel netwerk-roundtrips veroorzaakt.
- Vergeten dat wachtwoorden in `pg_user_mappings` leesbaar zijn voor superusers; beperk superuser-toegang of gebruik certificaatauthenticatie (`sslmode 'verify-full'`).

## Controle achteraf

Controleer de geconfigureerde foreign servers, gekoppelde tabellen en een snelle leesquery.

```sql safe
SELECT srvname, srvoptions FROM pg_foreign_server;

SELECT foreign_table_schema, foreign_table_name, foreign_server_name
FROM information_schema.foreign_tables
ORDER BY foreign_table_schema, foreign_table_name;

SELECT count(*) FROM crm_remote.customers;
```

---
id: appdb-pg-shared-buffers-work-mem-tuning
title: PostgreSQL geheugenparameters tunen: shared_buffers, work_mem, maintenance_work_mem en effective_cache_size
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je de belangrijkste geheugenparameters in PostgreSQL berekent en afstemt op beschikbare RAM, werkbelasting en gelijktijdige verbindingen.
kind: reference
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, postgresql.conf, Geheugenbeheer, Tuning]
tags: [postgresql, shared_buffers, work_mem, maintenance_work_mem, effective_cache_size, tuning, ram, performance, oom]
wp: [P2-K1-W3, B1-K3-W2]
related: [postgresql-wal-compressie-checkpoints-tuning, postgresql-pgbouncer-connection-pooling, postgresql-pg-stat-statements-trage-queries]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/runtime-config-resource.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard PostgreSQL-installatie start met zeer conservatieve geheugenwaarden (zoals `shared_buffers = 128MB` en `work_mem = 4MB`) zodat de database ook op kleine machines draait. Op een productieserver leidt dit tot onnodig veel schijf-I/O en tijdelijke sorteerbestanden op schijf. Met een doordachte geheugenconfiguratie haal je maximale prestaties uit het beschikbare RAM zonder risico op Linux OOM-kills.

## Overzicht van geheugenparameters

PostgreSQL verdeelt geheugen over een gedeelde bufferpool en procesgebonden werkgeheugen. De vier belangrijkste parameters hebben elk een ander bereik en herlaadgedrag.

| Parameter | Context | Richtwaarde (dedicated DB-server) | Functie en risico |
| --- | --- | --- | --- |
| `shared_buffers` | `postmaster` (herstart) | 25% van totaal RAM (vaak 4 GB tot 32 GB) | Gedeelde datapagina-cache; te hoog verdringt de OS page cache |
| `effective_cache_size` | `user` / `sighup` | 50% tot 75% van totaal RAM | Reserveert geen RAM; vertelt de planner hoeveel data naar verwachting in OS- + shared cache zit |
| `work_mem` | `user` / `sighup` | `16MB` tot `64MB` (afhankelijk van `max_connections`) | Geheugen *per sorteer- of hash-operatie*, niet per sessie; te hoog veroorzaakt OOM |
| `maintenance_work_mem` | `user` / `sighup` | `256MB` tot `2GB` | Geheugen voor `VACUUM`, `CREATE INDEX` en `ALTER TABLE ADD FOREIGN KEY` |

Let vooral op `work_mem`: één complexe query met 4 hash joins en 2 sorteeroperaties kan tot 6 keer `work_mem` gebruiken. Bij 200 gelijktijdige verbindingen loopt dat snel op tot tientallen gigabytes. Gebruik daarom een connection pooler zoals PgBouncer om het aantal actieve PostgreSQL-backends laag te houden.

## Configuratie en commando's

Bekijk eerst de huidige waarden en controleer of queries vaak tijdelijke bestanden naar schijf wegschrijven (`temp_files` en `temp_bytes`).

```sql safe
SELECT name, setting, unit, context
FROM pg_settings
WHERE name IN (
  'shared_buffers',
  'effective_cache_size',
  'work_mem',
  'maintenance_work_mem',
  'max_connections'
);

SELECT datname, temp_files, pg_size_pretty(temp_bytes) AS temp_size
FROM pg_stat_database
WHERE datname NOT LIKE 'template%';
```

Voorbeeldconfiguratie in `postgresql.conf` voor een dedicated PostgreSQL-server met **32 GB RAM** en maximaal **150 verbindingen** (bij voorkeur via PgBouncer):

```ini change
# Fragment in postgresql.conf (server met 32 GB RAM)
shared_buffers = 8GB
effective_cache_size = 24GB
work_mem = 32MB
maintenance_work_mem = 1GB
```

Voor zware eenmalige rapportagequeries of indexopbouw kun je `work_mem` of `maintenance_work_mem` veilig tijdelijk alleen voor de huidige sessie verhogen:

```sql admin
SET LOCAL work_mem = '256MB';
-- Voer hierna de specifieke rapportagequery binnen dezelfde transactie uit
```

## Voorbeeld

In `EXPLAIN (ANALYZE, BUFFERS)` herken je direct of `work_mem` te krap is aan een `external merge Disk`-sort in plaats van een `quicksort Memory`-sort:

```text output
Sort  (cost=14820.11..15045.11 rows=90000 width=128) (actual time=184.221..219.840 rows=90000 loops=1)
  Sort Key: created_at DESC
  Sort Method: external merge  Disk: 14824kB
  Buffers: shared hit=3412, temp read=1853 written=1858
```

Zodra `work_mem` wordt verhoogd naar `32MB` (ruim boven de benodigde 14,8 MB), schakelt dezelfde query over naar `Sort Method: quicksort  Memory: 16210kB` en verdwijnen de `temp read/written`-operaties.

## Veelvoorkomende fouten

- `shared_buffers` op 70% of 80% van het fysieke geheugen zetten: PostgreSQL leunt zwaar op de Linux page cache en heeft geheugen nodig voor backends, sorteeracties en WAL-buffers.
- `work_mem` globaal op `512MB` zetten bij `max_connections = 500`, waardoor een piekbelasting de Linux OOM-killer triggert en het hele PostgreSQL-proces wordt afgebroken.
- Denken dat `effective_cache_size` daadwerkelijk RAM alloceert: het is uitsluitend een hint voor de queryplanner om eerder een indexscan boven een sequential scan te verkiezen.
- Vergeten om na het wijzigen van `shared_buffers` de PostgreSQL-service te herstarten (`pg_reload_conf()` is onvoldoende voor `postmaster`-parameters).

## Controle achteraf

Controleer na het herstarten of alle waarden actief zijn (`pending_restart = false`) en monitor de cache hit ratio.

```sql safe
SELECT name, setting, unit, pending_restart
FROM pg_settings
WHERE name IN ('shared_buffers', 'effective_cache_size', 'work_mem', 'maintenance_work_mem');

SELECT datname,
       round(100.0 * blks_hit / NULLIF(blks_hit + blks_read, 0), 2) AS cache_hit_pct
FROM pg_stat_database
WHERE datname NOT LIKE 'template%';
```

---
id: appdb-pg-pg-upgrade-major-versie
title: PostgreSQL major version upgrade veilig uitvoeren met pg_upgrade (--link en --check)
category: applicaties-databases
subcategory: PostgreSQL
description: Stappenplan om een PostgreSQL major version upgrade met minimale downtime en veilig vooronderzoek uit te voeren via pg_upgrade met --check en --link.
kind: procedure
platform: PostgreSQL / Linux
difficulty: gevorderd
tech: [PostgreSQL, pg_upgrade, Linux, Upgrade]
tags: [postgresql, pg_upgrade, major-upgrade, link-mode, check, vacuumdb, extensies, migratie, downtime]
wp: [P2-K2-W1, B1-K3-W1]
related: [appdb-pg-pgbackrest-incrementele-backup, postgresql-back-up-pg-dump-restore, postgresql-psql-basis]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/pgupgrade.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tussen major versies van PostgreSQL (bijvoorbeeld van 15 naar 16 of 17) verandert het interne opslagformaat van datapagina's en systeemcatalogi. Een dump-en-restore met `pg_dumpall` duurt bij grote databases uren. Met `pg_upgrade --link` migreer je een cluster van honderden gigabytes vaak in enkele minuten door hardlinks te leggen in plaats van alle datapagina's te kopiëren.

## Modi van pg_upgrade en aandachtspunten

`pg_upgrade` ondersteunt verschillende manieren om de databestanden over te zetten van het oude naar het nieuwe cluster.

| Modus | Vlag | Snelheid | Extra schijfruimte | Rollback-impact |
| --- | --- | --- | --- | --- |
| Copy (standaard) | geen | Traag bij grote DB's | Circa 1x databasegrootte | Oude cluster blijft ongewijzigd en direct terug te draaien |
| Hardlink | `--link` | Zeer snel (seconden tot minuten) | Minimaal (alleen systeemcatalogus) | Zodra het nieuwe cluster start is het oude cluster **niet** meer bruikbaar |
| Clone / Copy-on-Write | `--clone` | Zeer snel (op XFS/Btrfs met reflink) | Minimaal | Oude cluster blijft veilig en ongewijzigd |

Voer vóór elke upgrade altijd eerst `pg_upgrade --check` uit (dat kan zelfs terwijl het oude cluster nog draait) om incompatibele extensies, ontbrekende gedeelde bibliotheken of afwijkende `encoding`/`locale`-instellingen op te sporen.

## Stappenplan

Zorg dat zowel de oude als de nieuwe PostgreSQL-versie (inclusief alle gebruikte extensiepakketten zoals `postgis` of `pg_repack`) op de server zijn geïnstalleerd en maak eerst een volledige, geverifieerde back-up.

1. Voer de pre-flight controle uit met `--check` als gebruiker `postgres`:

```bash safe
sudo -u postgres /usr/lib/postgresql/16/bin/pg_upgrade \
  --old-bindir=/usr/lib/postgresql/15/bin \
  --new-bindir=/usr/lib/postgresql/16/bin \
  --old-datadir=/var/lib/postgresql/15/main \
  --new-datadir=/var/lib/postgresql/16/main \
  --old-options '-c config_file=/etc/postgresql/15/main/postgresql.conf' \
  --new-options '-c config_file=/etc/postgresql/16/main/postgresql.conf' \
  --check
```

2. Stop beide clusters zodra `--check` volledig groen is en voer de upgrade in `--link`-modus uit (uitvoeren vanuit een map waarin `postgres` schrijfrechten heeft, zoals `/tmp`):

```bash change
sudo systemctl stop postgresql

cd /tmp
sudo -u postgres /usr/lib/postgresql/16/bin/pg_upgrade \
  --old-bindir=/usr/lib/postgresql/15/bin \
  --new-bindir=/usr/lib/postgresql/16/bin \
  --old-datadir=/var/lib/postgresql/15/main \
  --new-datadir=/var/lib/postgresql/16/main \
  --old-options '-c config_file=/etc/postgresql/15/main/postgresql.conf' \
  --new-options '-c config_file=/etc/postgresql/16/main/postgresql.conf' \
  --link
```

3. Neem maatwerkinstellingen uit `postgresql.conf` en `pg_hba.conf` over, controleer de poort (`5432`), start het nieuwe cluster en genereer direct nieuwe optimizer-statistieken met `vacuumdb`:

```bash change
sudo systemctl start postgresql@16-main
sudo -u postgres /usr/lib/postgresql/16/bin/vacuumdb --all --analyze-in-stages --jobs=4
```

## Voorbeeld

Een geslaagde `pg_upgrade --check` toont per controle `ok` en eindigt met de bevestiging dat de clusters compatibel zijn:

```text output
Performing Consistency Checks
-----------------------------
Checking cluster versions                                     ok
Checking database user is the install user                    ok
Checking database connection settings                         ok
Checking for prepared transactions                            ok
Checking for system-defined composite types in user tables    ok
Checking for reg* data types in user tables                   ok
Checking for contribution/extension libraries                 ok

*Clusters are compatible*
```

Na de daadwerkelijke upgrade maakt `pg_upgrade` een script `delete_old_cluster.sh` aan waarmee je het oude datacluster opruimt zodra de nieuwe omgeving volledig is getest.

## Veelvoorkomende fouten

- Geen recente back-up maken vóór `--link`: zodra het nieuwe cluster één keer is gestart en wijzigingen schrijft, zijn de hardlinked databestanden van het oude cluster definitief aangepast.
- `vacuumdb --all --analyze-in-stages` overslaan na de upgrade: `pg_upgrade` kopieert geen planner-statistieken, waardoor queries direct na livegang plotseling extreem trage uitvoerplannen kiezen.
- Het nieuwe cluster met een andere `locale`, `encoding` of `data-checksums`-instelling initialiseren dan het oude cluster, waardoor `pg_upgrade` afbreekt.
- Vergeten om na een major upgrade `ALTER EXTENSION ... UPDATE;` uit te voeren voor extensies die een nieuwere versie bieden op het doelcluster.

## Controle achteraf

Verifieer de actieve PostgreSQL-versie, controleer of extensies bijgewerkt kunnen worden en bekijk de logbestanden op foutmeldingen.

```sql safe
SELECT version();

SELECT extname, extversion
FROM pg_extension
ORDER BY extname;
```

```bash safe
sudo -u postgres psql -c "SELECT datname, pg_size_pretty(pg_database_size(datname)) FROM pg_database ORDER BY 1;"
```
