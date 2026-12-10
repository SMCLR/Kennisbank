---
id: appdb-pg-mvcc-tuple-visibility-xmin-xmax
title: PostgreSQL MVCC (Multi-Version Concurrency Control) begrijpen: xmin, xmax en dode tuples
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe PostgreSQL via MVCC, transactie-ID's (xmin en xmax) en dode tuples gelijktijdige lees- en schrijfacties isoleert zonder leesblokkades.
kind: concept
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, MVCC, Vacuum, Transacties]
tags: [postgresql, mvcc, xmin, xmax, ctid, dode-tuples, dead-tuples, bloat, transactie-id, isolatie]
wp: [P2-K1-W3, B1-K3-W2]
related: [postgresql-autovacuum-bloat-xid-wraparound-begrijpen, postgresql-locks-pg-locks-pg-stat-activity-diagnose, postgresql-psql-basis]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/mvcc.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Multi-Version Concurrency Control (MVCC) zorgt ervoor dat lezers in PostgreSQL nooit schrijvers blokkeren en schrijvers nooit lezers blokkeren. Door inzicht te krijgen in `xmin`, `xmax` en dode tuples kun je prestatieproblemen zoals tabelbloat, trage scans en vastlopende autovacuum-runs gericht verklaren en verhelpen.

## Werking en kernbegrippen

Bij een `UPDATE` of `DELETE` overschrijft PostgreSQL een bestaande rij (tuple) niet op zijn plaats. In plaats daarvan markeert PostgreSQL de oude versie als verouderd en schrijft bij een `UPDATE` een volledig nieuwe versie van de rij weg. Elke tuple bevat verborgen systeemkolommen waarmee PostgreSQL per transactie-snapshot bepaalt welke versie zichtbaar is.

| Systeemkolom / begrip | Betekenis | Rol in zichtbaarheid |
| --- | --- | --- |
| `xmin` | Transactie-ID (XID) die de tuple heeft aangemaakt | Tuple is pas zichtbaar als `xmin` is gecommit vóór de snapshot |
| `xmax` | Transactie-ID die de tuple heeft verwijderd of bijgewerkt (`0` als actief) | Tuple is onzichtbaar zodra `xmax` is gecommit vóór de snapshot |
| `ctid` | Fysieke locatie `(paginanummer, tuple-index)` binnen de tabel | Verandert bij elke `UPDATE` omdat een nieuwe tuple wordt geschreven |
| `n_dead_tup` | Aantal verouderde tuples die voor geen enkele snapshot meer nodig zijn | Wacht op opruiming door `VACUUM` of `autovacuum` |
| HOT-update | Heap-Only Tuple update wanneer geen geïndexeerde kolom wijzigt | Houdt de nieuwe versie op dezelfde datapagina zonder index-update |

Zolang een oude, nog openstaande transactie (bijvoorbeeld een vergeten `BEGIN` zonder `COMMIT`) een snapshot vasthoudt, kan `VACUUM` de dode tuples die jonger zijn dan die snapshot niet vrijgeven. Hierdoor groeit de tabel op schijf (bloat) en worden sequentiële scans merkbaar trager.

## Configuratie en commando's

Je kunt de verborgen kolommen `xmin`, `xmax` en `ctid` rechtstreeks opvragen bij een tabel om het MVCC-gedrag live te volgen tijdens een `INSERT`, `UPDATE` en `DELETE`.

```sql safe
SELECT pg_current_xact_id();

SELECT ctid, xmin, xmax, id, status
FROM bestellingen
WHERE id = 1042;
```

Controleer daarna per tabel de verhouding tussen actieve en dode tuples en wanneer `autovacuum` voor het laatst heeft gedraaid.

```sql safe
SELECT
  schemaname,
  relname,
  n_live_tup,
  n_dead_tup,
  round(100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0), 2) AS dead_pct,
  last_autovacuum,
  last_vacuum
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 15;
```

Om langlopende transacties op te sporen die het opruimen van dode tuples tegenhouden, bekijk je `backend_xmin` in `pg_stat_activity`.

```sql safe
SELECT
  pid,
  usename,
  state,
  backend_xmin,
  now() - xact_start AS transactieduur,
  left(query, 80) AS query_fragment
FROM pg_stat_activity
WHERE backend_xmin IS NOT NULL
ORDER BY age(backend_xmin) DESC;
```

Als een tabel veel dode tuples bevat na een grote opschoonactie, kun je handmatig een niet-blokkerende `VACUUM` uitvoeren om de ruimte weer herbruikbaar te maken.

```sql admin
VACUUM (VERBOSE, ANALYZE) bestellingen;
```

## Voorbeeld

Onderstaande uitvoer laat zien hoe `ctid` en `xmin` veranderen na een `UPDATE` op dezelfde rij in `bestellingen`.

```text output
-- Voor UPDATE
 ctid  | xmin  | xmax |  id  |  status
-------+-------+------+------+----------
 (4,2) | 48210 |    0 | 1042 | nieuw

-- Na UPDATE SET status = 'verzonden' WHERE id = 1042
 ctid  | xmin  | xmax |  id  |  status
-------+-------+------+------+----------
 (4,9) | 48215 |    0 | 1042 | verzonden
```

De oude versie op `(4,2)` kreeg `xmax = 48215` en werd een dode tuple zodra er geen oudere snapshots meer actief waren. De nieuwe versie staat op `(4,9)` met `xmin = 48215`.

## Veelvoorkomende fouten

- Lange `idle in transaction`-sessies laten openstaan, waardoor `backend_xmin` vast blijft hangen en `autovacuum` geen dode tuples kan verwijderen.
- `VACUUM FULL` uitvoeren op een drukke productietabel in de veronderstelling dat dit online gebeurt; `VACUUM FULL` neemt een `ACCESS EXCLUSIVE`-lock en blokkeert alle lees- en schrijfacties.
- Een hoge update-frequentie uitvoeren op kolommen met veel indexen, waardoor PostgreSQL geen HOT-updates kan toepassen en zowel de tabel als elke index snel bloat opbouwt.
- `autovacuum` uitschakelen tijdens bulkverwerking en vergeten weer in te schakelen, met risico op extreme tabelgroei en transaction ID wraparound.

## Controle achteraf

Controleer na een `VACUUM` of aanpassing van applicatietransacties of `n_dead_tup` in `pg_stat_user_tables` direct is gedaald en of er geen langlopende sessies meer staan met een oude `backend_xmin` in `pg_stat_activity`.

---
id: appdb-pg-wal-level-archiving-restore-command
title: PostgreSQL wal_level (minimal, replica, logical), archive_command en restore_command configureren
category: applicaties-databases
subcategory: PostgreSQL
description: Beschrijft de drie standen van wal_level en hoe je continue WAL-archivering en Point-in-Time Recovery (PITR) veilig inricht met archive_command en restore_command.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, WAL, PITR, Back-up en herstel]
tags: [postgresql, wal_level, archive_mode, archive_command, restore_command, pitr, wal-archivering, recovery.signal, backup, herstel]
wp: [P2-K1-W3, B1-K3-W1]
related: [postgresql-wal-compressie-checkpoints-tuning, postgresql-wal-archivering-healthcheck, appdb-pg-streaming-replication-sync-async]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/continuous-archiving.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met de juiste combinatie van `wal_level`, `archive_mode`, `archive_command` en `restore_command` maak je Point-in-Time Recovery (PITR) mogelijk. Zo kun je een PostgreSQL-cluster na een foutieve `DROP TABLE` of schijfstoring tot op de seconde nauwkeurig terugzetten.

## Werking en kernbegrippen

`wal_level` bepaalt hoeveel detail PostgreSQL wegschrijft in de Write-Ahead Log. Zodra een WAL-segment van 16 MB vol is (of geforceerd wordt gewisseld), roept de archiver-proces `archive_command` aan om het segment veilig naar extern archief te kopiëren. Bij een herstelactie haalt PostgreSQL ontbrekende segmenten weer op via `restore_command`.

| `wal_level` | Ondersteunde functies | Impact op WAL-volume |
| --- | --- | --- |
| `minimal` | Alleen crash recovery op de lokale server; geen archivering of replicatie | Laagst (slaat sommige bulk-operaties over in WAL) |
| `replica` | Fysieke streaming replication, WAL-archivering en PITR (standaard vanaf PostgreSQL 10) | Gemiddeld; standaardkeuze voor productie |
| `logical` | Alles van `replica` plus logische replicatie en Change Data Capture (CDC) | Hoger door extra rij-identificatie in WAL |

Let op dat `wal_level` en `archive_mode` de parametercontext `postmaster` hebben: een wijziging vereist altijd een volledige herstart van PostgreSQL. `archive_command` kan daarentegen via een reload worden aangepast.

## Configuratie en commando's

Stel eerst de archiefmap in op een aparte schijf of NFS-/object-storage-mount met juiste rechten voor de `postgres`-gebruiker.

```bash change
sudo mkdir -p /var/backups/pg_wal_archive
sudo chown postgres:postgres /var/backups/pg_wal_archive
sudo chmod 700 /var/backups/pg_wal_archive
```

Configureer `wal_level`, `archive_mode` en een veilig `archive_command` in `postgresql.conf`. De controle `test ! -f` voorkomt dat een bestaand WAL-segment per ongeluk wordt overschreven.

```ini change
# Fragment in postgresql.conf
wal_level = replica
archive_mode = on
archive_command = 'test ! -f /var/backups/pg_wal_archive/%f && cp %p /var/backups/pg_wal_archive/%f'
archive_timeout = 300
```

Herstart PostgreSQL om `wal_level` en `archive_mode` te activeren en forceer direct één WAL-switch om de archivering te testen.

```bash change
sudo systemctl restart postgresql
```

```sql admin
SELECT pg_switch_wal();
```

Voor Point-in-Time Recovery plaats je een basisback-up (`pg_basebackup`) terug, voeg je `restore_command` en een hersteldoel toe in `postgresql.auto.conf` en maak je het lege signaalbestand `recovery.signal` aan in de datadir.

```ini change
# Fragment in postgresql.auto.conf tijdens PITR
restore_command = 'cp /var/backups/pg_wal_archive/%f %p'
recovery_target_time = '2026-12-08 14:25:00+01'
recovery_target_action = 'promote'
```

```bash change
sudo -u postgres touch /var/lib/postgresql/16/main/recovery.signal
sudo systemctl start postgresql
```

## Voorbeeld

Na een geslaagde `pg_switch_wal()` toont `pg_stat_archiver` het laatst gearchiveerde segment zonder foutmeldingen.

```text output
 archived_count |     last_archived_wal      |      last_archived_time       | failed_count | last_failed_wal
----------------+----------------------------+-------------------------------+--------------+-----------------
             14 | 00000001000000020000004A   | 2026-12-09 10:12:04.218+01    |            0 |
```

Zodra `failed_count` oploopt, stopt PostgreSQL met het recyclen van oude WAL-segmenten in `pg_wal` en kan de datapartitie uiteindelijk vollopen.

## Veelvoorkomende fouten

- `archive_command` naar dezelfde lokale schijf laten schrijven als `pg_wal`, waardoor één schijfdefect zowel de database als het archief vernietigt.
- Geen foutcontrole opnemen in `archive_command` (of eindigen met `|| true`), waardoor PostgreSQL denkt dat archivering gelukt is en onvervangbare WAL-bestanden verwijdert.
- `restore_command` configureren maar vergeten `recovery.signal` aan te maken in de datadir, waardoor PostgreSQL normaal opstart zonder de gearchiveerde WAL-bestanden af te spelen.
- `archive_timeout` te laag zetten (bijvoorbeeld 5 seconden) op een rustige database, wat elke 5 seconden een volledig WAL-segment van 16 MB in het archief dumpt.

## Controle achteraf

Controleer met onderstaande query of `wal_level`, `archive_mode` en `pg_stat_archiver` gezond zijn en verifieer op bestandssysteemniveau dat nieuwe segmenten in `/var/backups/pg_wal_archive` verschijnen.

```sql safe
SHOW wal_level;
SHOW archive_mode;
SELECT archived_count, last_archived_wal, failed_count, last_failed_time
FROM pg_stat_archiver;
```

---
id: appdb-pg-streaming-replication-sync-async
title: PostgreSQL fysieke Streaming Replication opzetten: asynchroon versus synchronous_commit
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je fysieke streaming replication in PostgreSQL inricht met pg_basebackup en hoe synchronous_commit de balans tussen prestaties en dataverlies bepaalt.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, Streaming Replication, High Availability, pg_basebackup]
tags: [postgresql, streaming-replication, synchronous_commit, synchronous_standby_names, pg_basebackup, standby, high-availability, replicatie, rpo, failover]
wp: [P2-K1-W3, B1-K3-W1]
related: [postgresql-replicatielag-monitoren, postgresql-replication-slot-wal-retentie, appdb-pg-wal-level-archiving-restore-command]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/warm-standby.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met fysieke Streaming Replication houdt een standby-server continu een binaire kopie van de primaire PostgreSQL-server bij door WAL-records direct via het netwerk te ontvangen. Door bewust te kiezen tussen asynchrone en synchrone replicatie stem je schrijflatentie en risico op dataverlies (RPO) exact af op de beschikbaarheidseisen.

## Werking en kernbegrippen

Op de primary stuurt een `walsender`-proces WAL-records real-time naar het `walreceiver`-proces op de standby. Standaard is replicatie asynchroon: de primary bevestigt een `COMMIT` direct na lokale WAL-flush zonder op de standby te wachten. Met `synchronous_standby_names` en `synchronous_commit` wacht de primary totdat één of meer standby's het WAL-record hebben ontvangen of verwerkt.

| Waarde `synchronous_commit` | Wacht op primary WAL-flush | Wacht op standby | Balans prestaties vs. RPO |
| --- | --- | --- | --- |
| `off` | Nee (asynchroon lokaal) | Nee | Snelst, risico op verlies laatste milliseconden bij crash |
| `local` | Ja | Nee | Lokaal veilig, standby loopt asynchroon achter |
| `remote_write` | Ja | OS-schrijfcache standby | Lage extra latentie, veilig bij PostgreSQL-crash op standby |
| `on` | Ja | WAL-flush naar schijf op standby | Standaard synchroon; RPO = 0 bij uitval primary |
| `remote_apply` | Ja | WAL toegepast en leesbaar op standby | Hoogste latentie; garandeert read-after-write op standby |

## Configuratie en commando's

Maak op de primary een aparte replicatiegebruiker en een fysieke replication slot aan, zodat WAL-segmenten niet verdwijnen als de standby tijdelijk onbereikbaar is.

```sql admin
CREATE ROLE example_repl_user WITH REPLICATION LOGIN PASSWORD '<wachtwoord>';
SELECT pg_create_physical_replication_slot('standby_01_slot');
```

Geef de standby toegang in `pg_hba.conf` en stel op de primary `listen_addresses`, `wal_level` en optioneel synchrone replicatie in.

```ini change
# Fragment in pg_hba.conf op de primary
hostssl replication example_repl_user 10.20.30.12/32 scram-sha-256
```

```ini change
# Fragment in postgresql.conf op de primary
listen_addresses = '*'
wal_level = replica
max_wal_senders = 10
max_replication_slots = 10
hot_standby = on
# Alleen inschakelen bij synchrone replicatie:
synchronous_standby_names = 'FIRST 1 (standby_01)'
synchronous_commit = on
```

Stop PostgreSQL op de standby, leeg de datadir en trek een volledige initiële kopie inclusief standby-configuratie binnen met `pg_basebackup`. De vlag `-R` maakt automatisch `standby.signal` aan en schrijft `primary_conninfo` weg.

```bash change
sudo systemctl stop postgresql
sudo -u postgres rm -rf /var/lib/postgresql/16/main/*
sudo -u postgres pg_basebackup \
  -h 10.20.30.11 \
  -D /var/lib/postgresql/16/main \
  -U example_repl_user \
  -S standby_01_slot \
  -Fp -Xs -P -R
```

Voeg in `postgresql.auto.conf` op de standby de `application_name` toe zodat de naam overeenkomt met `synchronous_standby_names`, en start daarna de standby.

```ini change
# Aanvulling in primary_conninfo (postgresql.auto.conf op de standby)
primary_conninfo = 'user=example_repl_user host=10.20.30.11 port=5432 sslmode=require application_name=standby_01'
```

```bash change
sudo systemctl start postgresql
```

## Voorbeeld

Op de primary controleer je via `pg_stat_replication` of de standby verbonden is, in `streaming`-status staat en synchroon meeloopt.

```text output
 application_name |  client_addr  |   state   | sync_state | sent_lsn  | write_lsn | flush_lsn | replay_lsn
------------------+---------------+-----------+------------+-----------+-----------+-----------+------------
 standby_01       | 10.20.30.12   | streaming | sync       | 2/4A001C8 | 2/4A001C8 | 2/4A001C8 | 2/4A001C8
```

Zolang `sent_lsn` gelijk is aan `flush_lsn` en `sync_state` op `sync` staat, zijn alle gecommitte transacties gegarandeerd veilig weggeschreven op de standby.

## Veelvoorkomende fouten

- Synchrone replicatie instellen met slechts één standby-node: als die ene standby uitvalt, blijven alle `COMMIT`-statements op de primary oneindig wachten tot de standby terug is of `synchronous_standby_names` wordt geleegd.
- Een fysieke replication slot gebruiken zonder `max_slot_wal_keep_size` in te stellen; een langdurig offline standby laat dan de `pg_wal`-map op de primary vollopen tot de hele database crasht.
- De `application_name` op de standby vergeten of verkeerd spellen, waardoor de primary de standby niet herkent als synchrone kandidaat.
- Verbindingen voor replicatie toestaan zonder TLS (`host` in plaats van `hostssl`) over een gedeeld netwerk.

## Controle achteraf

Controleer op de primary de replicatiestatus en op de standby of de node daadwerkelijk in recovery-modus draait.

```sql safe
-- Op de primary
SELECT application_name, state, sync_state,
       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS lag_bytes
FROM pg_stat_replication;

-- Op de standby
SELECT pg_is_in_recovery(), status, sender_host, received_lsn
FROM pg_stat_wal_receiver;
```

---
id: appdb-pg-listen-notify-realtime-events
title: Lichtgewicht pub/sub-notificaties tussen applicaties bouwen met PostgreSQL LISTEN en NOTIFY
category: applicaties-databases
subcategory: PostgreSQL
description: Laat zien hoe applicaties en triggers via PostgreSQL LISTEN en NOTIFY direct transactionele gebeurtenissen uitwisselen zonder aparte message broker.
kind: procedure
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, LISTEN/NOTIFY, Triggers, Pub/Sub]
tags: [postgresql, listen, notify, pg_notify, pubsub, realtime, events, triggers, applicatie-integratie, notificaties]
wp: [P2-K1-W3, B1-K2-W2]
related: [postgresql-psql-basis, appdb-pg-connection-pooling-transaction-vs-session, appdb-pg-advisory-locks-gedistribueerd]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/sql-notify.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `LISTEN` en `NOTIFY` biedt PostgreSQL een ingebouwd publish/subscribe-mechanisme voor lichtgewicht meldingen tussen databasesessies en applicaties. Je voorkomt daarmee periodiek pollen op tabellen (zoals elke seconde een `SELECT`) en hoeft voor eenvoudige realtime signalen geen aparte message broker zoals RabbitMQ of Kafka te beheren.

## Werking en kernbegrippen

Een applicatie abonneert zich met `LISTEN <kanaal>` op een kanaalnaam. Een andere sessie of een trigger verstuurt een signaal via `NOTIFY` of de functie `pg_notify()`. Een belangrijk voordeel is de transactionele garantie: een notificatie wordt pas afgeleverd nadat de verzendende transactie succesvol is gecommit. Bij een `ROLLBACK` wordt de notificatie automatisch weggegooid.

| Eigenschap | Gedrag in PostgreSQL | Praktische implicatie |
| --- | --- | --- |
| Maximale payload | 8000 bytes (UTF-8 tekst) | Stuur compacte JSON of alleen een record-ID, geen grote objecten |
| Persistentie | Niet persistent (alleen in geheugen) | Offline luisteraars missen meldingen; combineer zo nodig met een outbox-tabel |
| Deduplicatie | Identieke `(kanaal, payload)` binnen één transactie wordt samengevoegd | Voorkomt dubbele meldingen bij bulk-updates op hetzelfde object |
| Verbindingstype | Vereist een langlopende sessieverbinding | Werkt niet via PgBouncer in `transaction` of `statement` pool_mode |
| Aflevering | Pas zichtbaar buiten actieve transacties van de ontvanger | Luisterende client moet niet in een open `BEGIN`-blok blijven hangen |

## Configuratie en commando's

Maak een triggerfunctie aan die bij elke nieuwe of gewijzigde taak een compacte JSON-payload verstuurt op het kanaal `taken_events`.

```sql admin
CREATE OR REPLACE FUNCTION notify_taak_wijziging()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_payload text;
BEGIN
  v_payload := json_build_object(
    'actie', TG_OP,
    'taak_id', NEW.id,
    'status', NEW.status
  )::text;

  PERFORM pg_notify('taken_events', v_payload);
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_taken_notify
AFTER INSERT OR UPDATE OF status ON taken
FOR EACH ROW
EXECUTE FUNCTION notify_taak_wijziging();
```

Open in een eerste `psql`-sessie (of worker-applicatie) een abonnement op het kanaal.

```sql safe
LISTEN taken_events;
```

Voer in een tweede sessie een wijziging uit of stuur handmatig een testmelding.

```sql admin
SELECT pg_notify('taken_events', '{"actie":"TEST","taak_id":99,"status":"klaar"}');
```

Om je later af te melden van een specifiek kanaal of van alle kanalen tegelijk gebruik je `UNLISTEN`.

```sql safe
UNLISTEN taken_events;
-- Of alle kanalen tegelijk:
UNLISTEN *;
```

## Voorbeeld

Zodra de tweede sessie commit, ontvangt de eerste `psql`-sessie (bij de eerstvolgende opdracht of idle-poll van de driver) direct de asynchrone melding.

```text output
Asynchronous notification "taken_events" with payload "{"actie":"UPDATE","taak_id":512,"status":"verwerkt"}" received from server process with PID 24918.
```

In applicatiecode (zoals `psycopg` in Python of `pg` in Node.js) wacht de driver met een non-blocking socket-event op dit pakket zonder CPU-intensief te pollen.

## Veelvoorkomende fouten

- `LISTEN` gebruiken via PgBouncer in `transaction` pooling-modus: de client wisselt per transactie van backend-verbinding en ontvangt daardoor geen enkele notificatie.
- Volledige documenten of grote JSON-blobs in de payload stoppen, waardoor de 8000-byte limiet wordt overschreden en de hele transactie faalt met een foutmelding.
- Ervan uitgaan dat `NOTIFY` gegarandeerde bezorging biedt bij herstart van een worker; gemiste meldingen worden niet bewaard tenzij ze ook in een databasetabel staan.
- Een luisterende sessie open laten staan met een onafgesloten transactie (`idle in transaction`), waardoor de notificatiewachtrij in het geheugen volloopt en alle verzenders uiteindelijk blokkeren.

## Controle achteraf

Controleer in de luisterende sessie welke kanalen actief zijn en bewaak op serverniveau hoe vol de globale notificatiewachtrij is (waarden dicht bij `1.0` duiden op een achterblijvende ontvanger).

```sql safe
SELECT pg_listening_channels();
SELECT pg_notification_queue_usage();
```

---
id: appdb-pg-advisory-locks-gedistribueerd
title: Applicatietaken coördineren met PostgreSQL Advisory Locks (pg_try_advisory_lock)
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je met PostgreSQL Advisory Locks voorkomt dat meerdere applicatie-instanties of cronjobs tegelijk dezelfde taak uitvoeren.
kind: procedure
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, Advisory Locks, Concurrency, Applicatiebeheer]
tags: [postgresql, advisory-locks, pg_try_advisory_lock, pg_advisory_xact_lock, locking, cronjob, distributed-lock, concurrency, pg_locks]
wp: [P2-K1-W3, B1-K2-W2]
related: [postgresql-locks-pg-locks-pg-stat-activity-diagnose, appdb-pg-connection-pooling-transaction-vs-session, appdb-pg-listen-notify-realtime-events]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/explicit-locking.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer meerdere webservers, Kubernetes-pods of geplande taken dezelfde batchjob kunnen starten (zoals facturatie of een synchronisatie), moet er maar één instantie tegelijk actief zijn. Met PostgreSQL Advisory Locks regel je deze coördinatie rechtstreeks via je bestaande database zonder een extra lock-service zoals Redis of ZooKeeper in te richten.

## Werking en kernbegrippen

Een advisory lock is een lichtgewicht geheugenlock dat niet aan een tabel of rij hangt, maar aan een door de applicatie gekozen 64-bits geheel getal (`bigint`) of twee 32-bits getallen (`integer, integer`). PostgreSQL dwingt het lock niet automatisch af bij gewone queries; alle betrokken applicatieonderdelen moeten zelf dezelfde lock-sleutel opvragen.

| Functie | Scope | Blokkerend | Vrijgave |
| --- | --- | --- | --- |
| `pg_advisory_lock(key)` | Sessie | Ja (wacht tot vrij) | Handmatig via `pg_advisory_unlock(key)` of bij sluiten sessie |
| `pg_try_advisory_lock(key)` | Sessie | Nee (geeft direct `true`/`false`) | Handmatig via `pg_advisory_unlock(key)` of bij sluiten sessie |
| `pg_advisory_xact_lock(key)` | Transactie | Ja (wacht tot vrij) | Automatisch bij `COMMIT` of `ROLLBACK` |
| `pg_try_advisory_xact_lock(key)` | Transactie | Nee (geeft direct `true`/`false`) | Automatisch bij `COMMIT` of `ROLLBACK` |
| `pg_try_advisory_lock_shared(key)` | Sessie (gedeeld) | Nee | Staat meerdere lezers toe, blokkeert exclusieve lock |

Transactiegebonden varianten (`*_xact_lock`) zijn vrijwel altijd veiliger bij connection pooling, omdat het lock gegarandeerd wordt vrijgegeven zodra de transactie eindigt.

## Configuratie en commando's

Om een vaste naam (zoals een jobnaam) om te zetten naar een consistente 64-bits sleutel kun je `hashtextextended` gebruiken. Vraag het lock niet-blokkerend aan met `pg_try_advisory_lock`.

```sql safe
-- Niet-blokkerend proberen een exclusief sessielock te pakken
SELECT pg_try_advisory_lock(hashtextextended('facturatie_batch_nacht', 0)) AS lock_verkregen;
```

Na afloop van de taak geef je het sessielock expliciet weer vrij.

```sql safe
SELECT pg_advisory_unlock(hashtextextended('facturatie_batch_nacht', 0)) AS lock_vrijgegeven;
```

Voor korte bewerkingen binnen een transactie (ook veilig achter PgBouncer in `transaction` mode) gebruik je de transactievariant binnen een transactieblok.

```sql admin
BEGIN;

SELECT pg_try_advisory_xact_lock(1001, 42) AS lock_verkregen;
-- Voer hier de kritieke SQL-bewerking uit als lock_verkregen = true

COMMIT;
```

Actieve advisory locks inspecteer je via `pg_locks` gekoppeld aan `pg_stat_activity`.

```sql safe
SELECT
  l.pid,
  a.usename,
  a.application_name,
  l.classid,
  l.objid,
  l.mode,
  l.granted,
  now() - a.query_start AS duur
FROM pg_locks l
JOIN pg_stat_activity a ON a.pid = l.pid
WHERE l.locktype = 'advisory';
```

## Voorbeeld

Wanneer twee workers tegelijk `pg_try_advisory_lock` aanroepen voor dezelfde sleutel, krijgt alleen de eerste `t` (true) terug en slaat de tweede de uitvoering direct over.

```text output
-- Worker A
 lock_verkregen
----------------
 t

-- Worker B (10 milliseconden later)
 lock_verkregen
----------------
 f
```

In `pg_locks` zie je vervolgens exact welke backend-PID het exclusieve advisory lock vasthoudt.

```text output
  pid  |  usename   | application_name | classid | objid |     mode      | granted |      duur
-------+------------+------------------+---------+-------+---------------+---------+-----------------
 19402 | app_worker | billing-cron     |    1001 |    42 | ExclusiveLock | t       | 00:00:12.481203
```

## Veelvoorkomende fouten

- Sessiegebonden `pg_advisory_lock` gebruiken achter PgBouncer in `transaction` pooling-modus: de verbinding gaat terug naar de pool terwijl het lock nog actief blijft op de backend-sessie, waardoor volgende clients onverwacht geblokkeerd blijven.
- Hetzelfde sessielock meerdere keren in dezelfde sessie aanvragen zonder het even vaak vrij te geven; sessielocks zijn re-entrant en vereisen voor elke aanvraag een overeenkomstige `pg_advisory_unlock`.
- Een generiek klein getal zoals `1` of `2` als sleutel kiezen zonder naamruimte, waardoor twee losse applicaties op dezelfde database elkaars lock onbedoeld blokkeren.
- `pg_advisory_lock` (blokkerend) gebruiken in een webrequest zonder `lock_timeout`, waardoor applicatiethreads zich opstapelen bij een trage achtergrondtaak.

## Controle achteraf

Controleer na het voltooien van de taak met de `pg_locks`-query of er geen achtergebleven advisory locks meer openstaan voor de betreffende `application_name` en verifieer dat een tweede worker het lock weer kan verkrijgen.

---
id: appdb-pg-generated-columns-domains-enums
title: Datakwaliteit afdwingen in PostgreSQL met ENUM-typen, DOMAIN-constraints en GENERATED-kolommen
category: applicaties-databases
subcategory: PostgreSQL
description: Laat zien hoe je domeinregels, vaste waardelijsten en berekende kolommen rechtstreeks in het PostgreSQL-schema afdwingt voor betrouwbare datakwaliteit.
kind: reference
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, DDL, Datamodellering, Constraints]
tags: [postgresql, enum, domain, generated-columns, datakwaliteit, constraints, ddl, schema-ontwerp, validatie]
wp: [P2-K1-W1, B1-K2-W2]
related: [postgresql-psql-basis, appdb-pg-exclusion-constraints-tijdvakken, appdb-pg-pg-stat-user-indexes-ongebruikt]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/ddl-generated-columns.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Validatieregels die alleen in applicatiecode staan, worden vroeg of laat omzeild door een importscript, migratie of tweede microservice. Met `ENUM`-typen, `DOMAIN`-constraints en `GENERATED`-kolommen veranker je datakwaliteit en afgeleide waarden rechtstreeks in PostgreSQL, zodat ongeldige gegevens de database nooit binnenkomen.

## Werking en kernbegrippen

Elke constructie lost een ander kwaliteitsprobleem op binnen het datamodel:

| Constructie | Doel | Voordelen | Beperkingen / aandachtspunten |
| --- | --- | --- | --- |
| `ENUM` (`CREATE TYPE ... AS ENUM`) | Vaste, geordende lijst van toegestane waarden | Compacte opslag (4 bytes), duidelijke foutmelding bij typfouten | Waarden verwijderen kan niet direct; gebruik een lookup-tabel als waarden vaak wijzigen |
| `DOMAIN` (`CREATE DOMAIN`) | Herbruikbaar datatype met `NOT NULL` en `CHECK`-constraints | Centrale definitie voor o.a. e-mail, postcode of positieve bedragen | Wijzigen van een `CHECK` valideert alle tabellen die het domein gebruiken |
| `GENERATED ALWAYS AS (...) STORED` | Automatisch berekende kolom, fysiek opgeslagen op schijf | Altijd consistent met bronkolommen, direct indexeerbaar | Mag geen subqueries, niet-immutable functies of andere generated kolommen aanroepen |

## Configuratie en commando's

Definieer eerst een `ENUM`-type voor orderstatussen en herbruikbare `DOMAIN`-typen voor een e-mailadres en een positief geldbedrag.

```sql admin
CREATE TYPE order_status AS ENUM ('concept', 'bevestigd', 'verzonden', 'geannuleerd');

CREATE DOMAIN email_adres AS text
  CHECK (VALUE ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$');

CREATE DOMAIN positief_bedrag AS numeric(12, 2)
  CHECK (VALUE >= 0);
```

Gebruik deze typen in een tabel en voeg een `STORED` gegenereerde kolom toe voor het totaalbedrag inclusief btw.

```sql admin
CREATE TABLE factuurregels (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  klant_email     email_adres NOT NULL,
  status          order_status NOT NULL DEFAULT 'concept',
  aantal          integer NOT NULL CHECK (aantal > 0),
  stuksprijs      positief_bedrag NOT NULL,
  btw_tarief      numeric(4, 2) NOT NULL DEFAULT 0.21 CHECK (btw_tarief BETWEEN 0 AND 1),
  totaal_incl_btw numeric(12, 2) GENERATED ALWAYS AS (
                    round(aantal * stuksprijs * (1 + btw_tarief), 2)
                  ) STORED
);
```

Wanneer een nieuwe status nodig is in een bestaand `ENUM`-type, voeg je die zonder tabelherschrijving toe met `ALTER TYPE`.

```sql admin
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'retour' AFTER 'verzonden';
```

Test de invoer met een geldige en ongeldige rij.

```sql admin
INSERT INTO factuurregels (klant_email, status, aantal, stuksprijs)
VALUES ('klant@example.nl', 'bevestigd', 3, 25.00)
RETURNING id, totaal_incl_btw;
```

## Voorbeeld

Bij de geldige `INSERT` berekent PostgreSQL `totaal_incl_btw` automatisch. Een ongeldig e-mailadres of negatieve prijs wordt direct geweigerd op domeinniveau.

```text output
 id | totaal_incl_btw
----+-----------------
  1 |           90.75
(1 row)

ERROR:  value for domain email_adres violates check constraint "email_adres_check"
```

## Veelvoorkomende fouten

- Een `ENUM` gebruiken voor lijsten die gebruikers zelf moeten kunnen beheren (zoals categorieën of landen); daarvoor is een reguliere referentietabel met foreign key veel flexibeler.
- Een nieuwe `ENUM`-waarde toevoegen binnen dezelfde transactie waarin je die waarde ook al gebruikt in een `INSERT` of `UPDATE`, wat in PostgreSQL een `unsafe use of new value` fout oplevert.
- Proberen een niet-immutable functie (zoals `now()` of `current_date`) in een `GENERATED ALWAYS AS (...) STORED`-expressie op te nemen; PostgreSQL weigert dit omdat het resultaat niet deterministisch is.
- Handmatig een waarde proberen in te voegen in een `GENERATED ALWAYS`-kolom in plaats van `DEFAULT` of de kolom weg te laten uit de `INSERT`-lijst.

## Controle achteraf

Inspecteer de geregistreerde `ENUM`-waarden, domeinen en gegenereerde kolommen via de systeemcatalogus.

```sql safe
SELECT enumlabel, enumsortorder
FROM pg_enum
WHERE enumtypid = 'order_status'::regtype
ORDER BY enumsortorder;

SELECT column_name, data_type, is_generated, generation_expression
FROM information_schema.columns
WHERE table_name = 'factuurregels';
```

---
id: appdb-pg-exclusion-constraints-tijdvakken
title: Overlappende reserveringen en tijdvakken voorkomen met PostgreSQL EXCLUDE USING gist
category: applicaties-databases
subcategory: PostgreSQL
description: Laat zien hoe je met btree_gist, rangetypen en EXCLUDE USING gist dubbele boekingen en overlappende tijdvakken waterdicht voorkomt in PostgreSQL.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, GiST, btree_gist, Constraints]
tags: [postgresql, exclude-constraint, gist, btree_gist, tstzrange, tijdvakken, reserveringen, overlap, concurrency, constraints]
wp: [P2-K1-W1, P2-K1-W3]
related: [appdb-pg-generated-columns-domains-enums, postgresql-psql-basis, appdb-pg-pg-stat-user-indexes-ongebruikt]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/ddl-constraints.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een applicatiecontrole met `SELECT ... WHERE overlap` gevolgd door een `INSERT` is onder gelijktijdige belasting niet veilig: twee gebruikers kunnen op exact hetzelfde moment dezelfde vergaderruimte boeken (race condition). Met een PostgreSQL exclusion constraint (`EXCLUDE USING gist`) dwingt de database zelf atomair af dat tijdvakken per resource nooit overlappen.

## Werking en kernbegrippen

Een `UNIQUE`-constraint controleert alleen op exacte gelijkheid (`=`). Een `EXCLUDE`-constraint is een veralgemening daarvan: als voor twee rijen alle opgegeven operatoren tegelijk waar zijn (bijvoorbeeld gelijke `ruimte_id` én overlappende `periode`), weigert PostgreSQL de tweede rij met foutcode `23P01` (`exclusion_violation`).

| Onderdeel | Functie | Toelichting |
| --- | --- | --- |
| `tstzrange` / `daterange` | Ingebouwd intervaltype met onder- en bovengrens | Standaard half-open `[start, eind)`, zodat aansluitende boekingen (10:00–11:00 en 11:00–12:00) niet overlappen |
| `&&` operator | Controleert of twee intervallen minstens één punt gemeen hebben | Vormt de kern van de overlapcontrole |
| `btree_gist` extensie | Voegt GiST-ondersteuning toe voor scalaire typen zoals `integer`, `uuid` en `text` | Nodig om `ruimte_id WITH =` te combineren met `periode WITH &&` in één GiST-index |
| `WHERE (status <> 'geannuleerd')` | Optioneel filter voor een partiële exclusion constraint | Staat nieuwe boekingen toe op tijdvakken van geannuleerde reserveringen |

## Configuratie en commando's

Activeer eerst de meegeleverde extensie `btree_gist` in de betreffende database.

```sql admin
CREATE EXTENSION IF NOT EXISTS btree_gist;
```

Maak vervolgens de reserveringstabel aan met een `tstzrange`-kolom en een partiële `EXCLUDE USING gist`-constraint die alleen actieve boekingen tegen elkaar controleert.

```sql admin
CREATE TABLE ruimte_reserveringen (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ruimte_id  integer NOT NULL,
  gebruiker  text NOT NULL,
  status     text NOT NULL DEFAULT 'actief' CHECK (status IN ('actief', 'geannuleerd')),
  periode    tstzrange NOT NULL CHECK (NOT isempty(periode) AND lower(periode) < upper(periode)),
  CONSTRAINT geen_overlappende_reservering
    EXCLUDE USING gist (
      ruimte_id WITH =,
      periode WITH &&
    )
    WHERE (status = 'actief')
);
```

Test aansluitende en overlappende boekingen op dezelfde ruimte.

```sql admin
-- Geldige eerste boeking: 09:00 tot 10:00
INSERT INTO ruimte_reserveringen (ruimte_id, gebruiker, periode)
VALUES (101, 'alice', '[2026-12-10 09:00+01, 2026-12-10 10:00+01)');

-- Geldige aansluitende boeking: 10:00 tot 11:00 (geen overlap door half-open grens)
INSERT INTO ruimte_reserveringen (ruimte_id, gebruiker, periode)
VALUES (101, 'bob', '[2026-12-10 10:00+01, 2026-12-10 11:00+01)');

-- Ongeldige overlappende boeking: 09:30 tot 10:30 (wordt geweigerd)
INSERT INTO ruimte_reserveringen (ruimte_id, gebruiker, periode)
VALUES (101, 'charlie', '[2026-12-10 09:30+01, 2026-12-10 10:30+01)');
```

## Voorbeeld

De eerste twee boekingen slagen, terwijl de derde direct door PostgreSQL wordt geblokkeerd met detailinformatie over het conflict.

```text output
INSERT 0 1
INSERT 0 1
ERROR:  conflicting key value violates exclusion constraint "geen_overlappende_reservering"
DETAIL:  Key (ruimte_id, periode)=(101, ["2026-12-10 09:30:00+01","2026-12-10 10:30:00+01")) conflicts with existing key (ruimte_id, periode)=(101, ["2026-12-10 09:00:00+01","2026-12-10 10:00:00+01")).
```

De applicatie vangt SQLSTATE `23P01` netjes af en toont de gebruiker direct een melding dat de ruimte al bezet is.

## Veelvoorkomende fouten

- Gesloten bovengrenzen `[]` gebruiken in plaats van half-open `[)`, waardoor een boeking van 09:00–10:00 conflicteert met een boeking van 10:00–11:00 op het exacte tijdstip 10:00.
- Vergeten `CREATE EXTENSION btree_gist;` uit te voeren, waardoor `CREATE TABLE` faalt met `data type integer has no default operator class for access method "gist"`.
- Geen `CHECK (NOT isempty(periode))` toevoegen, waardoor lege intervallen in de tabel terechtkomen die nooit met iets overlappen.
- Een exclusion constraint gebruiken op een gepartitioneerde tabel zonder de partitiesleutel in de constraint op te nemen, wat PostgreSQL niet toestaat.

## Controle achteraf

Controleer of de constraint en de onderliggende GiST-index correct zijn aangemaakt en of een overlaptest daadwerkelijk foutcode `23P01` oplevert.

```sql safe
SELECT conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'ruimte_reserveringen'::regclass
  AND contype = 'x';
```

---
id: appdb-pg-pg-stat-user-indexes-ongebruikt
title: Ongebruikte en dubbele indexen in PostgreSQL opsporen en veilig verwijderen met pg_stat_user_indexes
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je met pg_stat_user_indexes en pg_index overbodige indexen identificeert en zonder downtime verwijdert met DROP INDEX CONCURRENTLY.
kind: troubleshooting
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, Indexen, Performance Tuning, pg_stat_user_indexes]
tags: [postgresql, indexen, pg_stat_user_indexes, ongebruikte-indexen, dubbele-indexen, drop-index-concurrently, schrijfprestaties, onderhoud, bloat]
wp: [P2-K1-W3, B1-K3-W2]
related: [postgresql-autovacuum-bloat-xid-wraparound-begrijpen, postgresql-psql-basis, appdb-pg-mvcc-tuple-visibility-xmin-xmax]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/current/monitoring-stats.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke index versnelt specifieke leesqueries, maar vertraagt elke `INSERT`, `UPDATE` en `DELETE`, verbruikt schijfruimte en belemmert HOT-updates. Door ongebruikte en redundante indexen systematisch op te sporen en veilig te verwijderen verlaag je het schrijf-I/O, het WAL-volume en het geheugengebruik in `shared_buffers`.

## Werking en kernbegrippen

PostgreSQL houdt per index gebruiksstatistieken bij in `pg_stat_user_indexes`. Deze tellers worden pas betekenisvol als de database voldoende lang draait (minstens een volledige bedrijfscyclus, zoals een maandafsluiting) zonder statistiekreset.

| Kolom / view | Betekenis | Waarop letten bij analyse |
| --- | --- | --- |
| `idx_scan` | Aantal keren dat de queryplanner deze index heeft gebruikt | `0` duidt op ongebruikt, maar controleer eerst `stats_reset` en read-replica's |
| `idx_tup_read` | Aantal index-items dat door scans is gelezen | Hoog bij `idx_scan > 0` betekent intensief gebruik |
| `indisunique` / `indisprimary` | Geeft aan of een index een `UNIQUE`- of `PRIMARY KEY`-constraint afdwingt | Nooit zomaar verwijderen, ook al is `idx_scan = 0` |
| `stats_reset` (`pg_stat_database`) | Tijdstip waarop de database-statistieken voor het laatst zijn gereset | Te recente reset maakt `idx_scan = 0` onbetrouwbaar |
| `DROP INDEX CONCURRENTLY` | Verwijdert een index zonder lees- en schrijfacties op de tabel te blokkeren | Mag niet binnen een expliciet `BEGIN ... COMMIT`-blok draaien |

## Configuratie en commando's

Controleer eerst wanneer de statistieken voor het laatst zijn gereset.

```sql safe
SELECT datname, stats_reset
FROM pg_stat_database
WHERE datname = current_database();
```

Zoek daarna grote, niet-unieke indexen met `idx_scan = 0` die geen `PRIMARY KEY` of `UNIQUE`-constraint ondersteunen.

```sql safe
SELECT
  s.schemaname,
  s.relname AS tabel,
  s.indexrelname AS index_naam,
  s.idx_scan,
  pg_size_pretty(pg_relation_size(s.indexrelid)) AS index_grootte,
  pg_get_indexdef(s.indexrelid) AS definitie
FROM pg_stat_user_indexes s
JOIN pg_index i ON i.indexrelid = s.indexrelid
WHERE s.idx_scan = 0
  AND NOT i.indisunique
  AND NOT i.indisprimary
  AND pg_relation_size(s.indexrelid) > 10 * 1024 * 1024
ORDER BY pg_relation_size(s.indexrelid) DESC;
```

Spoor ook exact dubbele indexen op (indexen op dezelfde tabel met identieke kolomvolgorde en zonder verschillend `WHERE`-filter).

```sql safe
SELECT
  indrelid::regclass AS tabel,
  array_agg(indexrelid::regclass) AS dubbele_indexen,
  pg_size_pretty(sum(pg_relation_size(indexrelid))) AS totale_grootte
FROM pg_index
WHERE indpred IS NULL
  AND indexprs IS NULL
GROUP BY indrelid, indkey, indclass, indoption
HAVING count(*) > 1;
```

Noteer altijd eerst de uitvoer van `pg_get_indexdef(...)` zodat je de index direct kunt terugzetten als dat nodig blijkt, en verwijder de overbodige index vervolgens online met `CONCURRENTLY`.

```sql admin
DROP INDEX CONCURRENTLY IF EXISTS public.idx_bestellingen_oud_klant_datum;
```

## Voorbeeld

De analysequerys tonen overzichtelijk welke grote indexen sinds de laatste reset nooit door de planner zijn gekozen.

```text output
 schemaname |    tabel     |            index_naam            | idx_scan | index_grootte
------------+--------------+----------------------------------+----------+---------------
 public     | bestellingen | idx_bestellingen_oud_klant_datum |        0 | 412 MB
 public     | audit_log    | idx_audit_log_actie_type         |        0 | 188 MB
```

Door alleen deze twee overbodige indexen te verwijderen win je 600 MB schijfruimte terug en bespaar je twee index-updates bij elke nieuwe rij.

## Veelvoorkomende fouten

- Een index verwijderen op de primary zonder eerst `pg_stat_user_indexes` op alle read-replica's te controleren; een rapportage-index wordt vaak uitsluitend op een replica gebruikt.
- Een `UNIQUE`-index verwijderen omdat `idx_scan = 0` staat, waardoor de unieke integriteitsregel verdwijnt en dubbele records ontstaan.
- `DROP INDEX` zonder `CONCURRENTLY` uitvoeren op een drukke productietabel, wat een `ACCESS EXCLUSIVE`-lock neemt en applicatiequeries tijdelijk stillegt.
- Indexen verwijderen kort na een herstart of `pg_stat_reset()`, voordat zeldzame maar kritieke maand- of kwartaalqueries zijn gedraaid.

## Controle achteraf

Controleer of er geen ongeldige indexen zijn achtergebleven na een onderbroken `CONCURRENTLY`-actie en monitor gedurende enkele dagen de querytijden in `pg_stat_statements`.

```sql safe
SELECT indexrelid::regclass AS index_naam, indisvalid, indisready
FROM pg_index
WHERE NOT indisvalid;
```

---
id: appdb-pg-citus-horizontaal-sharden
title: PostgreSQL horizontaal schalen over meerdere nodes met Citus distributed tables
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe je met de Citus-extensie PostgreSQL-tabellen horizontaal shardt over meerdere worker-nodes voor hogere doorvoer en opslagcapaciteit.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, Citus, Sharding, Distributed SQL]
tags: [postgresql, citus, sharding, horizontaal-schalen, distributed-tables, reference-tables, coordinator, worker-nodes, multi-tenant]
wp: [P2-K1-W3, P2-K1-W1]
related: [database-sharding-vs-partitionering-vs-replicatie, appdb-pg-streaming-replication-sync-async, postgresql-psql-basis]
status: practice
errorcodes: []
source: Citus Documentation | https://docs.citusdata.com/en/stable/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer één PostgreSQL-server tegen de grenzen van CPU, geheugen of schijf-I/O aanloopt (bijvoorbeeld bij multi-tenant SaaS of grote event-tabellen), biedt de Citus-extensie horizontale schaling. Citus verdeelt tabellen automatisch in shards over meerdere PostgreSQL worker-nodes, terwijl applicaties via één coordinator-node standaard SQL blijven gebruiken.

## Werking en kernbegrippen

Een Citus-cluster bestaat uit één coordinator-node (die metadata beheert en queries routeert) en twee of meer worker-nodes (die de daadwerkelijke data-shards opslaan en queries parallel uitvoeren). Het kiezen van de juiste distributiekolom (`distribution column`) is doorslaggevend voor goede prestaties.

| Tabeltype in Citus | Opslagwijze | Typische toepassing |
| --- | --- | --- |
| Distributed table | Hash-geshard over worker-nodes op basis van de distributiekolom | Grote multi-tenant tabellen (`tenant_id`) of event-data (`device_id`) |
| Reference table | Volledige kopie gerepliceerd op elke worker-node | Kleine lookup-tabellen (`landen`, `valuta`) voor snelle lokale joins |
| Local table | Alleen opgeslagen op de coordinator-node | Kleine beheer- of configuratietabellen die niet met shards hoeven te joinen |

Door gerelateerde tabellen op dezelfde distributiekolom te sharden (co-location), voert Citus joins en transacties per tenant volledig lokaal op één worker uit zonder netwerkverkeer tussen workers.

## Configuratie en commando's

Laad op zowel de coordinator als alle worker-nodes de Citus-bibliotheek als eerste in `shared_preload_libraries` en herstart PostgreSQL.

```ini change
# Fragment in postgresql.conf op coordinator en alle workers
shared_preload_libraries = 'citus'
listen_addresses = '*'
```

```bash change
sudo systemctl restart postgresql
```

Activeer op elke node de extensie in de doeldatabase.

```sql admin
CREATE EXTENSION citus;
```

Registreer vervolgens vanaf de coordinator de eigen hostnaam en de worker-nodes.

```sql admin
SELECT citus_set_coordinator_host('pg-coord-01.internal', 5432);
SELECT * FROM citus_add_node('pg-worker-01.internal', 5432);
SELECT * FROM citus_add_node('pg-worker-02.internal', 5432);
```

Maak een referentietabel en een multi-tenant tabel aan en zet ze om naar respectievelijk een reference table en een distributed table. Let op dat de `PRIMARY KEY` bij een distributed table altijd de distributiekolom moet bevatten.

```sql admin
CREATE TABLE landen (
  code char(2) PRIMARY KEY,
  naam text NOT NULL
);

CREATE TABLE tenant_events (
  tenant_id  bigint NOT NULL,
  event_id   bigint NOT NULL,
  land_code  char(2) NOT NULL REFERENCES landen(code),
  aangemaakt timestamptz NOT NULL DEFAULT now(),
  payload    jsonb NOT NULL,
  PRIMARY KEY (tenant_id, event_id)
);

SELECT create_reference_table('landen');
SELECT create_distributed_table('tenant_events', 'tenant_id');
```

## Voorbeeld

Na het distribueren van `tenant_events` toont `citus_tables` het aantal shards (standaard 32) en de gebruikte distributiekolom.

```text output
   table_name   | citus_table_type | distribution_column | colocation_id | shard_count | table_size
----------------+------------------+---------------------+---------------+-------------+------------
 landen         | reference        | <none>              |             2 |           1 | 16 kB
 tenant_events  | distributed      | tenant_id           |             1 |          32 | 256 kB
```

Een query met `WHERE tenant_id = 42` wordt door de coordinator direct naar precies één shard op één worker gerouteerd, terwijl analytische queries zonder `tenant_id` parallel over alle workers worden uitgevoerd.

## Veelvoorkomende fouten

- Een distributiekolom met lage kardinaliteit kiezen (zoals `land_code` of `status`), waardoor bijna alle data op één enkele worker terechtkomt (data skew).
- Vergeten `citus` als eerste item in `shared_preload_libraries` te zetten, waardoor PostgreSQL of Citus-hooks niet goed laden.
- Een `PRIMARY KEY` of `UNIQUE`-constraint definiëren zonder de distributiekolom op te nemen, wat Citus weigert omdat uniciteit anders niet per shard kan worden gegarandeerd.
- Na het toevoegen van een extra worker vergeten de bestaande shards te herverdelen met `SELECT citus_rebalance_start();`, waardoor de nieuwe node leeg blijft.

## Controle achteraf

Controleer op de coordinator of alle worker-nodes actief zijn en of de shards gelijkmatig over de workers zijn verdeeld.

```sql safe
SELECT * FROM citus_get_active_worker_nodes();

SELECT nodename, count(*) AS aantal_shards
FROM citus_shards
WHERE table_name = 'tenant_events'::regclass
GROUP BY nodename;
```

---
id: appdb-pg-connection-pooling-transaction-vs-session
title: PgBouncer pool_mode kiezen: session, transaction en statement pooling (en valkuilen met prepared statements)
category: applicaties-databases
subcategory: PostgreSQL
description: Vergelijkt de drie pool_mode-standen in PgBouncer en legt uit hoe je prepared statements, sessievariabelen en transacties veilig configureert.
kind: reference
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, PgBouncer, Connection Pooling, High Availability]
tags: [postgresql, pgbouncer, pool_mode, transaction-pooling, session-pooling, statement-pooling, prepared-statements, connection-pooling, max_prepared_statements]
wp: [P2-K1-W3, B1-K3-W2]
related: [postgresql-pgbouncer-connection-pooling, appdb-pg-listen-notify-realtime-events, appdb-pg-advisory-locks-gedistribueerd]
status: practice
errorcodes: []
source: PgBouncer Documentation | https://www.pgbouncer.org/features.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke directe PostgreSQL-verbinding kost een eigen OS-proces en geheugen. PgBouncer bundelt duizenden applicatieverbindingen op een klein aantal backend-connecties. De keuze van `pool_mode` bepaalt zowel de schaalbaarheid als welke PostgreSQL-functies (zoals prepared statements, `LISTEN/NOTIFY` en `SET`-variabelen) blijven werken.

## Werking en kernbegrippen

PgBouncer kent drie pooling-modi die verschillen in het moment waarop een serververbinding weer wordt teruggegeven aan de pool:

| `pool_mode` | Serververbinding toegewezen voor | Schaalbaarheid | Belangrijkste beperkingen |
| --- | --- | --- | --- |
| `session` | Volledige duur van de client-verbinding | Laagst (helpt vooral tegen verbindingspieken) | Geen; alle PostgreSQL-functies werken zoals bij directe verbinding |
| `transaction` | Duur van één transactie (`BEGIN` tot `COMMIT`/`ROLLBACK`) | Hoog; standaardkeuze voor web- en API-workloads | Geen sessie-`SET`, geen `LISTEN/NOTIFY`, geen `WITH HOLD` cursors, geen sessie-advisory locks |
| `statement` | Duur van één los SQL-statement | Hoogst | Geen multi-statement transacties (`BEGIN ... COMMIT` faalt); zelden geschikt voor OLTP |

Een klassieke valkuil bij `transaction` pooling zijn protocol-level prepared statements (zoals gebruikt door JDBC, Npgsql, Go `pgx` en `psycopg`). Als een client een statement prepareert op backend A en uitvoert op backend B, volgt de fout `prepared statement "..." does not exist`. Vanaf PgBouncer 1.21 is dit op te lossen door `max_prepared_statements` op een waarde groter dan `0` te zetten; PgBouncer houdt prepared statements dan zelf per verbinding bij.

## Configuratie en commando's

Configureer `pgbouncer.ini` voor een typische webapplicatie in `transaction`-modus met ondersteuning voor protocol-level prepared statements (PgBouncer 1.21+). Voor aparte workers die `LISTEN/NOTIFY` nodig hebben kun je per database-alias een eigen `pool_mode` opgeven.

```ini change
# Fragment in /etc/pgbouncer/pgbouncer.ini
[databases]
appdb = host=127.0.0.1 port=5432 dbname=appdb pool_mode=transaction
appdb_events = host=127.0.0.1 port=5432 dbname=appdb pool_mode=session

[pgbouncer]
listen_addr = 0.0.0.0
listen_port = 6432
auth_type = scram-sha-256
auth_file = /etc/pgbouncer/userlist.txt

pool_mode = transaction
max_client_conn = 2000
default_pool_size = 40
reserve_pool_size = 10
reserve_pool_timeout = 3
server_reset_query = DISCARD ALL
max_prepared_statements = 200
```

Herlaad PgBouncer zonder actieve clientverbindingen te verbreken via de admin-console of `systemctl reload`.

```bash change
sudo systemctl reload pgbouncer
```

Inspecteer via de speciale `pgbouncer`-admindatabase de actieve pools, wachtrijen en wachttijden.

```bash safe
psql -h 127.0.0.1 -p 6432 -U pgbouncer_admin -d pgbouncer -c "SHOW POOLS;"
psql -h 127.0.0.1 -p 6432 -U pgbouncer_admin -d pgbouncer -c "SHOW STATS;"
```

## Voorbeeld

In de uitvoer van `SHOW POOLS;` zie je direct hoe 650 clientverbindingen efficiënt worden bediend door 40 serververbindingen zonder dat clients hoeven te wachten (`cl_waiting = 0`).

```text output
   database   |   user   | cl_active | cl_waiting | sv_active | sv_idle | sv_used | maxwait | pool_mode
--------------+----------+-----------+------------+-----------+---------+---------+---------+-------------
 appdb        | app_user |       648 |          0 |        24 |      16 |       0 |       0 | transaction
 appdb_events | app_user |         4 |          0 |         4 |       0 |       0 |       0 | session
```

Zodra `cl_waiting` en `maxwait` structureel oplopen, is `default_pool_size` te klein of houden trage queries de serververbindingen te lang vast.

## Veelvoorkomende fouten

- `max_prepared_statements` op `0` laten staan (of een oudere PgBouncer-versie draaien) terwijl ORM's of drivers in `transaction`-modus protocol-level prepared statements gebruiken, wat willekeurige `prepared statement does not exist`-fouten veroorzaakt.
- `SET search_path` of `SET work_mem` op sessieniveau uitvoeren in `transaction`-modus in plaats van `SET LOCAL`, waardoor instellingen lekken naar de volgende client of onverwacht verdwijnen.
- `default_pool_size` veel hoger zetten dan het aantal CPU-cores van de database (bijvoorbeeld 500), waardoor PostgreSQL alsnog last krijgt van context-switching en lock-contention.
- `statement`-modus aanzetten voor een applicatie met expliciete `BEGIN ... COMMIT`-transacties, waardoor transacties direct met een fout worden afgebroken.

## Controle achteraf

Verifieer via `SHOW CONFIG;` in de PgBouncer-console dat `pool_mode` en `max_prepared_statements` actief zijn geladen en controleer in PostgreSQL dat het totaal aantal actieve backend-verbindingen onder `default_pool_size` blijft.

```sql safe
-- In de PgBouncer admin-console (-d pgbouncer)
SHOW POOLS;
SHOW CONFIG;
```
