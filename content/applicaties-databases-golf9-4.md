---
id: appdb-redis-acl-gebruikers-beveiliging
title: Redis 6+ ACL-gebruikers en TLS configureren
category: applicaties-databases
subcategory: NoSQL
description: Legt uit hoe je in Redis 6+ granulaire Access Control Lists (ACL) en TLS-versleuteling configureert in plaats van een enkel gedeeld requirepass-wachtwoord.
kind: procedure
platform: Redis
difficulty: gemiddeld
tech: [Redis, ACL, TLS, redis.conf]
tags: [redis, acl, tls, beveiliging, authenticatie, gebruikersbeheer, least-privilege, redis-cli]
wp: [P2-K1-W3, P2-K2-W1]
related: [redis-basiscommando-persistentie-rdb-aof, redis-sentinel-cluster-high-availability-concept, appdb-redis-streams-consumer-groups]
status: practice
errorcodes: []
source: Redis Documentation | https://redis.io/docs/latest/operate/oss_and_stack/management/security/acl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door Access Control Lists (ACL) te combineren met TLS-versleuteling voorkom je dat applicaties met een enkel gedeeld wachtwoord volledige beheerrechten hebben en wachtwoorden onversleuteld over het netwerk sturen. Elke applicatie of beheerder krijgt een eigen account met strikt afgebakende commando's en sleutelpatronen.

## Werking en kernbegrippen

Tot Redis 5 bestond authenticatie uitsluitend uit `requirepass`, waarmee elke client direct alle commando's mocht uitvoeren. Vanaf Redis 6 definieer je per gebruiker welke commandocategorieën, specifieke commando's en key-patronen toegestaan zijn. De standaardgebruiker `default` blijft bestaan voor achterwaartse compatibiliteit en moet in productie worden uitgeschakeld of sterk beperkt.

| ACL-element | Voorbeeld | Betekenis |
| --- | --- | --- |
| `on` / `off` | `on` | Activeert of deactiveert het gebruikersaccount |
| `><wachtwoord>` | `>SterkWachtwoord` | Voegt een wachtwoord toe aan het account (intern als SHA-256 hash opgeslagen) |
| `~<patroon>` | `~app:sessie:*` | Beperkt toegang tot sleutels die aan het glob-patroon voldoen |
| `+@<categorie>` | `+@read +@write` | Staat alle commando's uit een commandocategorie toe |
| `-@<categorie>` | `-@dangerous -@admin` | Blokkeert risicovolle commando's zoals `FLUSHALL` en `CONFIG` |
| `&<kanaal>` | `&events:*` | Beperkt Pub/Sub-toegang tot specifieke kanaalpatronen |

## Configuratie en commando's

Schakel eerst TLS en een extern ACL-bestand in via `redis.conf`. Door `port 0` in te stellen weigert Redis onversleutelde TCP-verbindingen.

```ini change
# Fragment in /etc/redis/redis.conf
port 0
tls-port 6379
tls-cert-file /etc/redis/tls/redis.crt
tls-key-file /etc/redis/tls/redis.key
tls-ca-cert-file /etc/redis/tls/ca.crt
tls-auth-clients no
aclfile /etc/redis/users.acl
```

Maak na herstart van Redis een specifieke applicatiegebruiker en een beheeraccount aan via `redis-cli`, schakel de `default`-gebruiker uit en sla de ACL-regels blijvend op in `users.acl`.

```bash change
redis-cli --tls --cacert /etc/redis/tls/ca.crt -p 6379 \
  ACL SETUSER example_admin on '><beheer_wachtwoord>' '~*' '&*' '+@all'

redis-cli --tls --cacert /etc/redis/tls/ca.crt -p 6379 --user example_admin --pass '<beheer_wachtwoord>' \
  ACL SETUSER example_app_user on '><app_wachtwoord>' '~app:*' '+@read' '+@write' '-@dangerous' '-@admin'

redis-cli --tls --cacert /etc/redis/tls/ca.crt -p 6379 --user example_admin --pass '<beheer_wachtwoord>' \
  ACL SETUSER default off

redis-cli --tls --cacert /etc/redis/tls/ca.crt -p 6379 --user example_admin --pass '<beheer_wachtwoord>' \
  ACL SAVE
```

Inspecteer vervolgens de actieve gebruikers en het ACL-logboek voor geweigerde commando's.

```bash safe
redis-cli --tls --cacert /etc/redis/tls/ca.crt -p 6379 --user example_admin --pass '<beheer_wachtwoord>' ACL LIST
redis-cli --tls --cacert /etc/redis/tls/ca.crt -p 6379 --user example_admin --pass '<beheer_wachtwoord>' ACL LOG 5
```

## Voorbeeld

De uitvoer van `ACL LIST` toont de opgeslagen wachtwoordhashes en toegestane sleutelpatronen; bij een verboden commando geeft Redis direct een `NOPERM`-fout terug.

```text output
1) "user default off nopass sanitize-payload ~* &* +@all"
2) "user example_admin on #e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 ~* &* +@all"
3) "user example_app_user on #8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92 ~app:* &* -@all +@read +@write -@dangerous -@admin"

> SET app:profiel:42 "actief"
OK
> FLUSHDB
(error) NOPERM User example_app_user has no permissions to run the 'flushdb' command
```

## Veelvoorkomende fouten

- `ACL SAVE` vergeten na `ACL SETUSER`, waardoor alle gebruikerswijzigingen verdwijnen na een herstart van de Redis-service.
- De gebruiker `default` uitzetten voordat er een werkend beheeraccount is aangemaakt en getest, waardoor je jezelf buitensluit tot je `users.acl` handmatig herstelt.
- Zowel `requirepass` in `redis.conf` als `aclfile` tegelijk gebruiken, wat bij opstarten een configuratiefout oplevert omdat Redis geen gemengde bronnen toestaat.
- Bestandsrechten op `redis.key` of `users.acl` te ruim laten staan of niet leesbaar maken voor de systeemgebruiker `redis`.

## Controle achteraf

- Test verbinding en schrijfrechten met `example_app_user` op een toegestane sleutel (`SET app:test "ok"`) en controleer dat een geblokkeerd commando (`CONFIG GET *`) wordt geweigerd met `NOPERM`.
- Controleer met `redis-cli -p 6379 PING` zonder `--tls` dat onversleutelde verbindingen mislukken.
- Verifieer dat `/etc/redis/users.acl` leesbaar is voor `redis` met rechten `0640` of `0600` en dat de opgeslagen inhoud overeenkomt met `ACL LIST`.

---
id: appdb-redis-streams-consumer-groups
title: Redis Streams en Consumer Groups gebruiken voor eventverwerking
category: applicaties-databases
subcategory: Messaging
description: Beschrijft hoe je met Redis Streams en Consumer Groups betrouwbare, gedistribueerde eventverwerking inricht met bevestigingen en herstel van vastgelopen workers.
kind: procedure
platform: Redis
difficulty: gevorderd
tech: [Redis, Redis Streams, Consumer Groups, redis-cli]
tags: [redis, streams, consumer-groups, messaging, events, xadd, xreadgroup, xack, xautoclaim]
wp: [P2-K1-W3, B1-K3-W1]
related: [redis-basiscommando-persistentie-rdb-aof, redis-memory-eviction-capaciteit-diagnose, appdb-redis-acl-gebruikers-beveiliging]
status: practice
errorcodes: []
source: Redis Documentation | https://redis.io/docs/latest/develop/data-types/streams/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Redis Streams bouw je een lichtgewicht, persistent event-log waarbij meerdere worker-instanties via een Consumer Group berichten eerlijk verdelen. In tegenstelling tot Redis Pub/Sub blijven berichten bewaard totdat ze expliciet bevestigd zijn, waardoor geen events verloren gaan bij een herstart of crash van een applicatie.

## Werking en kernbegrippen

Een Redis Stream is een append-only datastructuur waarin elk bericht een oplopende ID krijgt (`<milliseconden>-<volgnummer>`). Een Consumer Group houdt bij welk bericht als laatste is uitgedeeld en plaatst elk gelezen maar nog niet bevestigd bericht in de Pending Entries List (PEL) van de betreffende consumer.

| Commando | Functie | Praktisch aandachtspunt |
| --- | --- | --- |
| `XADD` | Voegt een nieuw bericht toe aan de stream | Gebruik `MAXLEN ~ <aantal>` om geheugengroei te begrenzen |
| `XGROUP CREATE` | Maakt een nieuwe consumer group aan | Gebruik `MKSTREAM` als de stream nog niet bestaat |
| `XREADGROUP` | Leest nieuwe berichten als consumer binnen een groep | Gebruik `>` voor nog nooit uitgedeelde berichten |
| `XACK` | Bevestigt verwerking en verwijdert bericht uit de PEL | Pas aanroepen nadat de verwerking daadwerkelijk is geslaagd |
| `XPENDING` | Toont niet-bevestigde berichten per groep of consumer | Belangrijkste diagnosemiddel bij achterlopende workers |
| `XAUTOCLAIM` | Neemt lang openstaande berichten over van een gecrashte consumer | Voorkomt dat berichten oneindig in de PEL blijven hangen |

## Configuratie en commando's

Maak een stream en consumer group aan, publiceer berichten met een benaderde maximale lengte en lees ze uit als worker `worker-1`.

```bash change
# Consumer group aanmaken vanaf het begin van de stream
redis-cli XGROUP CREATE orders:events facturatie-groep 0 MKSTREAM

# Events toevoegen met automatische begrenzing op circa 100.000 berichten
redis-cli XADD orders:events MAXLEN ~ 100000 '*' order_id 1042 status betaald bedrag 89.50
redis-cli XADD orders:events MAXLEN ~ 100000 '*' order_id 1043 status betaald bedrag 145.00

# Nieuwe berichten lezen (maximaal 10, wacht tot 5000 ms)
redis-cli XREADGROUP GROUP facturatie-groep worker-1 COUNT 10 BLOCK 5000 STREAMS orders:events '>'
```

Bevestig verwerkte berichten met `XACK` en controleer periodiek of er berichten langer dan 60 seconden onbevestigd staan zodat `worker-2` ze kan overnemen.

```bash change
# Bericht bevestigen met de ontvangen stream-ID
redis-cli XACK orders:events facturatie-groep 1765310400120-0

# Onbevestigde berichten ouder dan 60.000 ms overnemen met worker-2
redis-cli XAUTOCLAIM orders:events facturatie-groep worker-2 60000 0-0 COUNT 10
```

Controleer de status van de groep en de openstaande berichten met alleen-lezen inspectiecommando's.

```bash safe
redis-cli XINFO GROUPS orders:events
redis-cli XPENDING orders:events facturatie-groep - + 10
```

## Voorbeeld

Onderstaande uitvoer laat zien hoe `XINFO GROUPS` en `XPENDING` direct zichtbaar maken hoeveel berichten nog wachten op een `XACK`.

```text output
1)  1) "name"
    2) "facturatie-groep"
    3) "consumers"
    4) (integer) 2
    5) "pending"
    6) (integer) 1
    7) "last-delivered-id"
    8) "1765310400125-0"
    9) "entries-read"
   10) (integer) 2
   11) "lag"
   12) (integer) 0

1) 1) "1765310400125-0"
   2) "worker-1"
   3) (integer) 74210
   4) (integer) 1
```

Het bericht `1765310400125-0` staat al 74,2 seconden open bij `worker-1` met 1 afleverpoging en komt dus in aanmerking voor `XAUTOCLAIM`.

## Veelvoorkomende fouten

- `XADD` gebruiken zonder `MAXLEN ~` of `MINID`, waardoor de stream onbeperkt blijft groeien totdat Redis het `maxmemory`-limiet raakt.
- `XACK` vergeten aan te roepen in de consumer-code, waardoor de Pending Entries List blijft groeien en geheugen bezet houdt.
- Geen idempotente verwerking bouwen in consumers; bij `XAUTOCLAIM` kan een bericht minstens twee keer worden aangeboden (at-least-once delivery).
- Oude, niet meer bestaande consumer-namen nooit opschonen met `XGROUP DELCONSUMER`, waardoor metadatatabellen vervuilen bij dynamische container-namen.

## Controle achteraf

- Controleer met `XLEN orders:events` dat de streamgrootte stabiel blijft rond de ingestelde `MAXLEN`-grens.
- Verifieer met `XPENDING orders:events facturatie-groep` dat het aantal openstaande berichten onder normale belasting terugloopt naar `0`.
- Test een geforceerde worker-stop en bevestig dat `XAUTOCLAIM` het openstaande bericht succesvol overdraagt aan een actieve worker.

---
id: appdb-mongodb-aggregation-pipeline-basis
title: MongoDB Aggregation Pipeline bouwen en optimaliseren
category: applicaties-databases
subcategory: NoSQL
description: Legt uit hoe je met de MongoDB Aggregation Pipeline ($match, $group, $lookup, $project) complexe rapportages bouwt en queryprestaties optimaliseert.
kind: procedure
platform: MongoDB
difficulty: gemiddeld
tech: [MongoDB, Aggregation Pipeline, mongosh, Indexen]
tags: [mongodb, aggregation, pipeline, match, group, lookup, project, optimalisatie, explain]
wp: [P2-K1-W3, B1-K3-W2]
related: [mongodb-indexen-explain-query-optimalisatie, nosql-redis-mongodb-concepten, appdb-mongodb-sharding-shard-key-keuze]
status: practice
errorcodes: []
source: MongoDB Manual | https://www.mongodb.com/docs/manual/core/aggregation-pipeline/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met de Aggregation Pipeline transformeer, filter en groepeer je documenten direct binnen de MongoDB-server in plaats van grote hoeveelheden ruwe data naar de applicatie te halen. Door stages in de juiste volgorde te plaatsen en indexen te benutten blijven ook zware rapportagequeries snel en voorspelbaar.

## Werking en kernbegrippen

Een pipeline bestaat uit een geordende lijst van stages waarbij de uitvoer van de ene stage de invoer vormt voor de volgende. Alleen vroege `$match`- en `$sort`-stages kunnen gebruikmaken van reguliere B-tree-indexen; zodra een stage documenten vervormt (zoals `$group` of `$project`), werkt MongoDB in het geheugen op de tussenresultaten.

| Stage | Functie | Optimalisatierichtlijn |
| --- | --- | --- |
| `$match` | Filtert documenten op voorwaarden | Plaats zo vroeg mogelijk om indexen te benutten en datavolume te verkleinen |
| `$project` | Selecteert, hernoemt of berekent velden | Beperk vroeg het aantal velden zodat tussenresultaten klein blijven |
| `$group` | Groepeert documenten op `_id` en berekent totalen | Gebruik accumulatoren zoals `$sum`, `$avg`, `$min` en `$max` |
| `$lookup` | Voert een left outer join uit op een andere collectie | Zorg altijd voor een index op `foreignField` in de doelcollectie |
| `$sort` | Sorteert het resultaat op een of meer velden | Combineer met `$limit` voor een efficiënte top-N sort in geheugen |
| `$unwind` | Splitst een array-veld uit in losse documenten | Filter de array zo mogelijk vooraf om explosie van documenten te vermijden |

## Configuratie en commando's

Zorg eerst voor een passende samengestelde index op de filtervelden van `orders` en een index op het koppelveld van `customers`.

```javascript change
// Uitvoeren in mongosh
db.orders.createIndex({ status: 1, orderDate: -1 });
db.customers.createIndex({ customerId: 1 });
```

Voer daarna een geoptimaliseerde aggregatie uit die de omzet per klantsegment over het laatste kwartaal berekent, inclusief `allowDiskUse` als vangnet bij grote datasets.

```javascript safe
db.orders.aggregate(
  [
    {
      $match: {
        status: "completed",
        orderDate: { $gte: ISODate("2026-09-01T00:00:00Z") }
      }
    },
    {
      $group: {
        _id: "$customerId",
        orderCount: { $sum: 1 },
        totalRevenue: { $sum: "$amount" }
      }
    },
    {
      $lookup: {
        from: "customers",
        localField: "_id",
        foreignField: "customerId",
        as: "customerInfo"
      }
    },
    { $unwind: "$customerInfo" },
    {
      $project: {
        _id: 0,
        customerId: "$_id",
        segment: "$customerInfo.segment",
        orderCount: 1,
        totalRevenue: { $round: ["$totalRevenue", 2] }
      }
    },
    { $sort: { totalRevenue: -1 } },
    { $limit: 5 }
  ],
  { allowDiskUse: true }
);
```

Controleer met `explain("executionStats")` of de eerste `$match`-stage daadwerkelijk een `IXSCAN` gebruikt.

```javascript safe
db.orders.explain("executionStats").aggregate([
  { $match: { status: "completed", orderDate: { $gte: ISODate("2026-09-01T00:00:00Z") } } },
  { $group: { _id: "$customerId", totalRevenue: { $sum: "$amount" } } }
]);
```

## Voorbeeld

De samengevatte `explain`-uitvoer bevestigt dat MongoDB de samengestelde index benut in plaats van een volledige collectiescan (`COLLSCAN`).

```text output
{
  stages: [
    {
      $cursor: {
        queryPlanner: {
          winningPlan: {
            stage: 'FETCH',
            inputStage: {
              stage: 'IXSCAN',
              indexName: 'status_1_orderDate_-1'
            }
          }
        },
        executionStats: {
          nReturned: 18420,
          executionTimeMillis: 42,
          totalKeysExamined: 18420,
          totalDocsExamined: 18420
        }
      }
    },
    { $group: { _id: '$customerId', totalRevenue: { $sum: '$amount' } } }
  ]
}
```

## Veelvoorkomende fouten

- `$lookup` uitvoeren vóór `$match` of `$group`, waardoor MongoDB voor miljoenen irrelevante documenten een join probeert uit te voeren.
- Geen index hebben op `foreignField` bij `$lookup`, wat leidt tot herhaalde volledige collectiescans en extreem hoge CPU-belasting.
- De standaard geheugenlimiet van 100 MB per blokkerende stage overschrijden zonder `allowDiskUse: true` of zonder voorafgaande filtering.
- `$unwind` gebruiken zonder `preserveNullAndEmptyArrays: true` wanneer ook documenten zonder match in de uitvoer moeten blijven staan.

## Controle achteraf

- Controleer in `explain("executionStats")` dat de `$cursor`-stage een `IXSCAN` toont en dat `totalDocsExamined` in verhouding staat tot `nReturned`.
- Verifieer dat de totale uitvoertijd binnen de SLA blijft en dat er geen waarschuwingen over trage queries (`Slow query`) in de `mongod`-log verschijnen.
- Controleer op een representatieve dataset dat de som van `totalRevenue` klopt met een onafhankelijke steekproef.

---
id: appdb-mongodb-sharding-shard-key-keuze
title: MongoDB Sharding en shard key kiezen zonder hotspots
category: applicaties-databases
subcategory: NoSQL
description: Legt uit hoe MongoDB Sharding werkt en hoe je een shard key kiest die schrijf-hotspots, scatter-gather queries en jumbo chunks voorkomt.
kind: concept
platform: MongoDB
difficulty: gevorderd
tech: [MongoDB, Sharding, mongos, Balancer]
tags: [mongodb, sharding, shard-key, jumbo-chunks, hotspots, hashed-sharding, ranged-sharding, schaalbaarheid]
wp: [P2-K1-W1, P2-K1-W3]
related: [database-sharding-vs-partitionering-vs-replicatie, mongodb-replica-set-status-diagnose, appdb-mongodb-aggregation-pipeline-basis]
status: practice
errorcodes: []
source: MongoDB Manual | https://www.mongodb.com/docs/manual/core/sharding-choose-a-shard-key/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met horizontale sharding verdeel je een groeiende MongoDB-collectie over meerdere replica sets (shards) wanneer verticale schaling niet langer volstaat. Een doordachte shard key zorgt voor gelijkmatige verdeling van schrijfacties en voorkomt dat één shard overbelast raakt of dat chunks onsplitsbaar groot worden.

## Werking en kernbegrippen

In een sharded cluster routeert de `mongos`-router queries naar de juiste shard op basis van metadata uit de config servers. MongoDB verdeelt documenten in logische bereiken (chunks, standaard 128 MB) langs de waarden van de shard key. De balancer verplaatst chunks tussen shards om opslag en belasting gelijk te houden.

| Criterium / Strategie | Ranged Sharding | Hashed Sharding |
| --- | --- | --- |
| Dataverdeling | Documenten met nabijgelegen waarden op dezelfde shard | Gelijkmatig verspreid op basis van een MD5-hash |
| Range-queries (`$gte`/`$lte`) | Efficiënt, vaak gericht op 1 of enkele shards | Minder efficiënt, leidt tot scatter-gather over alle shards |
| Monotoon stijgende sleutel (zoals `_id` of tijdstempel) | Veroorzaakt schrijf-hotspot op de laatste shard | Voorkomt schrijf-hotspots door willekeurige spreiding |
| Beste toepassing | Samengestelde sleutels zoals `{ tenantId: 1, createdAt: 1 }` | Gelijkmatige schrijfbelasting op enkelvoudige ID-velden |

Een goede shard key voldoet aan drie eigenschappen: hoge kardinaliteit (veel unieke waarden), lage frequentie (geen enkele waarde beslaat een groot deel van de collectie) en niet-monotoon stijgend schrijfpatroon. Als te veel documenten exact dezelfde shard key delen, kan MongoDB een chunk niet meer splitsen en ontstaat een **jumbo chunk** die de balancer niet kan verplaatsen.

## Configuratie en commando's

Schakel sharding in op de database en maak vooraf een ondersteunende index aan voor een samengestelde shard key. Verbind hiervoor altijd met een `mongos`-instantie.

```javascript change
// Uitvoeren via mongosh verbonden met mongos
sh.enableSharding("analytics_db");

// Samengestelde index voor een multi-tenant collectie
db.getSiblingDB("analytics_db").events.createIndex({ tenantId: 1, eventId: 1 });

// Collectie sharden met samengestelde ranged shard key
sh.shardCollection("analytics_db.events", { tenantId: 1, eventId: 1 });
```

Als je uitsluitend op een enkelvoudige, monotoon oplopende sleutel kunt sharden, gebruik je hashed sharding om schrijf-hotspots te voorkomen.

```javascript change
db.getSiblingDB("analytics_db").sessions.createIndex({ sessionId: "hashed" });
sh.shardCollection("analytics_db.sessions", { sessionId: "hashed" });
```

Controleer de verdeling van chunks en eventuele jumbo chunks met onderstaande diagnosecommando's.

```javascript safe
sh.status();
db.getSiblingDB("analytics_db").events.getShardDistribution();
db.getSiblingDB("config").chunks.countDocuments({ jumbo: true });
```

## Voorbeeld

De uitvoer van `getShardDistribution()` laat zien of data en aantal documenten evenredig over de shards zijn verdeeld.

```text output
Shard shard01 at shard01/mongo-s1a:27018,mongo-s1b:27018,mongo-s1c:27018
{
  data: '18.42GiB',
  docs: 41250000,
  chunks: 148,
  'estimated data per chunk': '127.45MiB',
  'estimated docs per chunk': 278716
}
Shard shard02 at shard02/mongo-s2a:27018,mongo-s2b:27018,mongo-s2c:27018
{
  data: '17.95GiB',
  docs: 40180000,
  chunks: 145,
  'estimated data per chunk': '126.76MiB',
  'estimated docs per chunk': 277103
}
Totals
{
  data: '36.37GiB',
  docs: 81430000,
  chunks: 293,
  'Shard shard01': [ '50.64 % data', '50.65 % docs in cluster', '479B avg obj size on shard' ],
  'Shard shard02': [ '49.35 % data', '49.34 % docs in cluster', '479B avg obj size on shard' ]
}
```

## Veelvoorkomende fouten

- Een monotoon stijgend veld zoals `ObjectId` of `createdAt` gebruiken met ranged sharding, waardoor 100% van alle nieuwe writes op één enkele shard terechtkomt.
- Een veld met lage kardinaliteit kiezen (zoals `status` met slechts 3 waarden), wat direct leidt tot onsplitsbare jumbo chunks en scheve opslagverdeling.
- Veelvoorkomende applicatiequeries uitvoeren zonder de shard key in het filter, waardoor `mongos` elke query als dure scatter-gather naar alle shards moet sturen.
- Te laat nadenken over sharding: het achteraf wijzigen van een shard key met `reshardCollection` kost aanzienlijk veel schijf-I/O en opslagruimte.

## Controle achteraf

- Controleer met `getShardDistribution()` dat het percentage data en documenten per shard binnen enkele procenten gelijk ligt.
- Verifieer met `db.getSiblingDB("config").chunks.countDocuments({ jumbo: true })` dat de teller op `0` staat.
- Gebruik `explain()` op de belangrijkste applicatiequeries via `mongos` om te bevestigen dat ze gericht op één shard (`SINGLE_SHARD`) worden uitgevoerd.

---
id: appdb-mongodb-change-streams-realtime
title: Realtime dataveranderingen verwerken met MongoDB Change Streams
category: applicaties-databases
subcategory: NoSQL
description: Beschrijft hoe je met MongoDB Change Streams realtime mutaties uit een replica set uitleest, filtert en betrouwbaar hervat met resume tokens.
kind: procedure
platform: MongoDB
difficulty: gevorderd
tech: [MongoDB, Change Streams, Replica Set, mongosh]
tags: [mongodb, change-streams, cdc, oplog, realtime, resume-token, replica-set, events]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-change-data-capture-cdc-concept, mongodb-replica-set-status-diagnose, appdb-mongodb-aggregation-pipeline-basis]
status: practice
errorcodes: []
source: MongoDB Manual | https://www.mongodb.com/docs/manual/changeStreams/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met MongoDB Change Streams reageren applicaties direct op `insert`-, `update`-, `replace`- en `delete`-mutaties zonder de database continu te pollen of handmatig de interne oplog te parsen. Dit maakt Change Streams geschikt voor cache-invalidatie, zoekindex-synchronisatie en event-driven integraties.

## Werking en kernbegrippen

Change Streams bouwen voort op de replicatie-oplog van een MongoDB Replica Set of sharded cluster en leveren uitsluitend wijzigingen die met `majority` read concern zijn vastgelegd. Elk ontvangen change-event bevat een uniek `_id`-veld (het **resume token**). Door dit token op te slaan in je consumer kun je na een herstart of netwerkonderbreking exact verder lezen waar je gebleven was, zolang het punt nog in de oplog aanwezig is.

| Optie / Veld | Waarde | Effect |
| --- | --- | --- |
| `operationType` | `insert`, `update`, `replace`, `delete` | Geeft het type mutatie aan waarop je met `$match` kunt filteren |
| `fullDocument` | `"updateLookup"` | Voegt bij een `update` het actuele volledige document toe aan het event |
| `fullDocumentBeforeChange` | `"whenAvailable"` / `"required"` | Levert de vorige documentversie (vereist `changeStreamPreAndPostImages`) |
| `resumeAfter` | `<resume_token>` | Hervat de stream direct na het laatst verwerkte event |
| `startAtOperationTime` | `Timestamp(...)` | Start het uitlezen vanaf een specifiek oplog-tijdstip |

## Configuratie en commando's

Controleer eerst of de MongoDB-instantie als replica set draait en bekijk hoe ver de oplog teruggaat (oplog-venster).

```javascript safe
// Uitvoeren in mongosh
rs.status().set;
db.getReplicationInfo();
```

Open daarna een gefilterde Change Stream op de collectie `orders` die alleen nieuwe orders en statuswijzigingen doorgeeft en het volledige document meestuurt.

```javascript safe
const pipeline = [
  {
    $match: {
      operationType: { $in: ["insert", "update"] },
      $or: [
        { operationType: "insert" },
        { "updateDescription.updatedFields.status": { $exists: true } }
      ]
    }
  }
];

const changeStream = db.orders.watch(pipeline, {
  fullDocument: "updateLookup"
});

while (!changeStream.isClosed()) {
  if (changeStream.hasNext()) {
    const event = changeStream.next();
    printjson({
      resumeToken: event._id,
      type: event.operationType,
      orderId: event.documentKey._id,
      status: event.fullDocument ? event.fullDocument.status : null
    });
  }
}
```

Wil je ook de staat van het document vóór een wijziging ontvangen (`fullDocumentBeforeChange`), schakel dan pre- en post-images in op de collectie.

```javascript change
db.runCommand({
  collMod: "orders",
  changeStreamPreAndPostImages: { enabled: true }
});
```

## Voorbeeld

Wanneer een orderstatus naar `"shipped"` wordt bijgewerkt, geeft de Change Stream een gestructureerd event terug inclusief het resume token.

```text output
{
  resumeToken: {
    _data: '8269389A12000000012B042C0100296E5A1004B8A9F12C3D4E5F6A7B8C9D0E1F2A3B4C463C5F6964003C6F726465722D393031000004'
  },
  type: 'update',
  orderId: 'order-901',
  status: 'shipped'
}
```

## Veelvoorkomende fouten

- Change Streams proberen te openen op een standalone `mongod`-instantie, wat mislukt met de foutmelding dat Change Streams alleen op replica sets of sharded clusters werken.
- Het resume token niet persistent opslaan, waardoor een applicatieherstart gebeurtenissen mist of dubbele verwerking veroorzaakt.
- Een te klein oplog-venster hebben: als een consumer langer offline is dan de oplog-retentie, mislukt `resumeAfter` met een `ChangeStreamHistoryLost`-fout.
- Te veel gelijktijdige Change Streams openen zonder aggregatiefilter, wat extra geheugen- en CPU-druk geeft op de primary of secondary.

## Controle achteraf

- Controleer met `db.getReplicationInfo()` dat het oplog-venster ruim groter is dan het langste verwachte onderhouds- of uitvalvenster van je consumers (bijvoorbeeld minimaal 24 tot 72 uur).
- Test een wijziging met `db.orders.updateOne(...)` en bevestig dat het event direct verschijnt met het juiste `resumeToken`.
- Simuleer een herstart van de consumer met `resumeAfter: <opgeslagen_token>` en verifieer dat tussentijdse mutaties zonder verlies worden verwerkt.

---
id: appdb-elasticsearch-index-lifecycle-ilm
title: Elasticsearch Index Lifecycle Management en rollover configureren
category: applicaties-databases
subcategory: NoSQL
description: Legt uit hoe je met Elasticsearch Index Lifecycle Management (ILM) en rollover-aliases tijdreeksindexen automatisch roteert, verplaatst en opschoont.
kind: procedure
platform: Elasticsearch / Linux
difficulty: gemiddeld
tech: [Elasticsearch, ILM, REST API, Data Streams]
tags: [elasticsearch, ilm, rollover, lifecycle, index-template, alias, logs, retentie]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-elasticsearch-shards-replicas-sizing, appdb-clickhouse-mergetree-analytics, appdb-influxdb-buckets-retention-flux]
status: practice
errorcodes: []
source: Elastic Documentation | https://www.elastic.co/guide/en/elasticsearch/reference/current/index-lifecycle-management.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Index Lifecycle Management (ILM) automatiseer je het volledige beheer van groeiende log- en eventindexen in Elasticsearch. In plaats van handmatig dagindexen aan te maken en te verwijderen, roteert Elasticsearch automatisch naar een nieuwe index op basis van shardgrootte of leeftijd en verwijdert oude data volgens het retentiebeleid.

## Werking en kernbegrippen

Een ILM-beleid beschrijft de fasen die een index doorloopt van actief schrijfdoel tot uiteindelijke verwijdering. De rollover-actie in de `hot`-fase maakt automatisch een nieuwe backing-index aan zodra een drempelwaarde wordt bereikt, zodat shards altijd binnen gezonde afmetingen blijven.

| ILM-fase | Typische acties | Doel |
| --- | --- | --- |
| `hot` | `rollover`, `set_priority` | Actief schrijven en zoeken op snelle opslag (NVMe/SSD) |
| `warm` | `readonly`, `shrink`, `forcemerge` | Alleen-lezen indexen optimaliseren voor minder geheugen- en schijfgebruik |
| `cold` | `allocate`, `searchable_snapshot` | Minder vaak geraadpleegde data verplaatsen naar goedkopere opslag |
| `delete` | `delete` | Index definitief verwijderen na het verlopen van de retentietermijn |

## Configuratie en commando's

Maak eerst een ILM-beleid aan dat roteert bij 30 GB per primaire shard of na 7 dagen, na 14 dagen een `forcemerge` uitvoert in de `warm`-fase en de index na 90 dagen verwijdert.

```bash change
curl -s -X PUT "https://es-node1.example.local:9200/_ilm/policy/app-logs-policy" \
  -u "elastic:<wachtwoord>" \
  -H "Content-Type: application/json" \
  -d '{
    "policy": {
      "phases": {
        "hot": {
          "actions": {
            "rollover": {
              "max_primary_shard_size": "30gb",
              "max_age": "7d"
            }
          }
        },
        "warm": {
          "min_age": "14d",
          "actions": {
            "readonly": {},
            "forcemerge": { "max_num_segments": 1 }
          }
        },
        "delete": {
          "min_age": "90d",
          "actions": { "delete": {} }
        }
      }
    }
  }'
```

Koppel het beleid daarna via een composable index template aan het patroon `app-logs-*` en de rollover-alias `app-logs-write`.

```bash change
curl -s -X PUT "https://es-node1.example.local:9200/_index_template/app-logs-template" \
  -u "elastic:<wachtwoord>" \
  -H "Content-Type: application/json" \
  -d '{
    "index_patterns": ["app-logs-*"],
    "template": {
      "settings": {
        "number_of_shards": 2,
        "number_of_replicas": 1,
        "index.lifecycle.name": "app-logs-policy",
        "index.lifecycle.rollover_alias": "app-logs-write"
      }
    }
  }'
```

Maak eenmalig de eerste index aan met het juiste nummeringsformaat en markeer deze als actieve schrijfindex.

```bash change
curl -s -X PUT "https://es-node1.example.local:9200/app-logs-000001" \
  -u "elastic:<wachtwoord>" \
  -H "Content-Type: application/json" \
  -d '{
    "aliases": {
      "app-logs-write": { "is_write_index": true }
    }
  }'
```

Controleer de status van het ILM-proces voor alle bijbehorende indexen.

```bash safe
curl -s "https://es-node1.example.local:9200/app-logs-*/_ilm/explain?pretty" \
  -u "elastic:<wachtwoord>"
```

## Voorbeeld

De uitvoer van `_ilm/explain` toont in welke fase en stap de index zich bevindt en of er fouten zijn opgetreden.

```text output
{
  "indices": {
    "app-logs-000001": {
      "index": "app-logs-000001",
      "managed": true,
      "policy": "app-logs-policy",
      "phase": "hot",
      "action": "rollover",
      "step": "check-rollover-ready",
      "failed_step": null,
      "age": "2.41d"
    }
  }
}
```

## Veelvoorkomende fouten

- De eerste index aanmaken zonder eindcijfers (zoals `app-logs` in plaats van `app-logs-000001`), waardoor de rollover-actie mislukt omdat Elasticsearch geen volgnummer kan ophogen.
- Vergeten `is_write_index: true` op de alias in te stellen, waardoor ILM in `ERROR`-status raakt bij `check-rollover-ready`.
- Applicaties of log-shippers rechtstreeks naar `app-logs-000001` laten schrijven in plaats van naar de alias `app-logs-write`, waardoor nieuwe data na rollover in de oude index blijft landen.
- `min_age` in `warm` of `delete` verkeerd interpreteren: bij gebruik van rollover telt `min_age` vanaf het moment van rollover, niet vanaf het aanmaken van de index.

## Controle achteraf

- Controleer met `GET /_ilm/status` dat de ILM-service de status `RUNNING` heeft.
- Verifieer met `GET /app-logs-*/_ilm/explain` dat `managed` op `true` staat en `failed_step` afwezig of `null` is.
- Test desgewenst een geforceerde rollover via `POST /app-logs-write/_rollover` en controleer dat `app-logs-000002` automatisch wordt aangemaakt als nieuwe schrijfindex.

---
id: appdb-elasticsearch-shards-replicas-sizing
title: Elasticsearch shards en replicas dimensioneren
category: applicaties-databases
subcategory: NoSQL
description: Biedt richtlijnen en diagnosecommando's om Elasticsearch primary shards en replicas juist te dimensioneren en oversharding of geheugendruk te voorkomen.
kind: reference
platform: Elasticsearch / Linux
difficulty: gevorderd
tech: [Elasticsearch, Shards, JVM Heap, REST API]
tags: [elasticsearch, shards, replicas, oversharding, jvm-heap, sizing, cluster-health, performance]
wp: [P2-K1-W1, B1-K3-W2]
related: [appdb-elasticsearch-index-lifecycle-ilm, database-sharding-vs-partitionering-vs-replicatie, appdb-mongodb-sharding-shard-key-keuze]
status: practice
errorcodes: []
source: Elastic Documentation | https://www.elastic.co/guide/en/elasticsearch/reference/current/size-your-shards.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een juiste verhouding tussen indexgrootte, aantal primary shards en replicas is bepalend voor de stabiliteit van een Elasticsearch-cluster. Te veel kleine shards (**oversharding**) verbruiken onnodig JVM-heap en bestandsdescriptors, terwijl te grote shards het herstel na een node-uitval sterk vertragen.

## Werking en kernbegrippen

Elke shard in Elasticsearch is een zelfstandige Apache Lucene-index die eigen geheugen, file handles en cluster-state metadata verbruikt. Het aantal `number_of_shards` (primary shards) ligt vast bij het aanmaken van een index; het aantal `number_of_replicas` kan wel op elk moment dynamisch worden aangepast.

| Richtlijn | Aanbevolen bandbreedte | Gevolg bij overschrijding |
| --- | --- | --- |
| Grootte per shard | 10 GB tot 50 GB (20-30 GB voor logs) | Te klein: verspilling van heap; te groot: trage recovery en rebalancing |
| Maximaal aantal shards per GB JVM heap | Circa 20 shards per GB heap | Hoge garbage-collection pauses en instabiele nodes |
| `number_of_replicas` in productie | Minimaal `1` (totaal 2 kopieën) | Bij `0` leidt uitval van één node direct tot dataverlies (`red` status) |
| JVM heap per data-node | Maximaal 50% van RAM en niet boven ~30-31 GB | Boven ~32 GB verliest de JVM compressed OOPs, wat geheugen verspilt |

## Configuratie en commando's

Inspecteer eerst de algemene gezondheid van het cluster, de huidige verdeling van shards per node en de grootte van alle indexen.

```bash safe
# Clusterstatus en totaal aantal actieve shards bekijken
curl -s "https://es-node1.example.local:9200/_cluster/health?pretty" -u "elastic:<wachtwoord>"

# Aantal shards en heap-gebruik per node controleren
curl -s "https://es-node1.example.local:9200/_cat/allocation?v" -u "elastic:<wachtwoord>"
curl -s "https://es-node1.example.local:9200/_cat/nodes?v&h=name,heap.percent,heap.current,heap.max,ram.percent,shards" -u "elastic:<wachtwoord>"

# Grootte per index en aantal primary/replica shards tonen
curl -s "https://es-node1.example.local:9200/_cat/indices?v&s=store.size:desc" -u "elastic:<wachtwoord>"
```

Pas het aantal replicas dynamisch aan op een bestaande index (bijvoorbeeld van `0` naar `1` voor hoge beschikbaarheid) via `_settings`.

```bash change
curl -s -X PUT "https://es-node1.example.local:9200/app-metrics-2026/_settings" \
  -u "elastic:<wachtwoord>" \
  -H "Content-Type: application/json" \
  -d '{
    "index": {
      "number_of_replicas": 1
    }
  }'
```

Voor het verlagen van het aantal primary shards op een bestaande, te zwaar gesharde index gebruik je de Shrink API nadat de index alleen-lezen is gemaakt en alle shards op één node staan, of een reindex naar een nieuwe index met minder shards.

```bash safe
# Controleren welke shards niet zijn toegewezen en waarom
curl -s "https://es-node1.example.local:9200/_cluster/allocation/explain?pretty" -u "elastic:<wachtwoord>"
```

## Voorbeeld

De uitvoer van `_cat/indices` laat direct zien wanneer een index met veel shards slechts enkele megabytes bevat.

```text output
health status index               uuid                   pri rep docs.count store.size pri.store.size
green  open   app-logs-000012     k8Lm9P2qR4sT6uV8wX0yZ1   2   1   48210450     46.8gb         23.4gb
yellow open   audit-2026-12-09    a1Bc2D3eF4gH5iJ6kL7mN8   5   1       1420      1.8mb        920.4kb
```

In dit voorbeeld is `app-logs-000012` gezond gedimensioneerd (circa 11,7 GB per primary shard). De dagindex `audit-2026-12-09` heeft echter 5 primary shards voor minder dan 1 MB data: een klassiek geval van oversharding dat met 1 primary shard en maandelijkse rollover moet worden ingericht.

## Veelvoorkomende fouten

- Dagelijkse indexen aanmaken met standaard 5 primary shards voor kleine logbronnen, waardoor het cluster binnen een jaar duizenden lege shards verzamelt en het standaardlimiet van 1000 shards per node raakt.
- `number_of_replicas` op `1` zetten in een single-node cluster, waardoor het cluster permanent op status `yellow` blijft omdat een replica nooit op dezelfde node als de primary mag staan.
- Meer dan 32 GB aan JVM heap toewijzen, waardoor compressed object pointers vervallen en het effectieve geheugen juist daalt terwijl het OS minder page cache overhoudt voor Lucene.
- Shards laten doorgroeien boven 100 GB zonder ILM-rollover, waardoor een herstart van een node urenlange shard-recovery veroorzaakt.

## Controle achteraf

- Controleer met `_cat/nodes` dat `heap.percent` structureel onder 75% blijft en het aantal shards per node binnen de vuistregel van circa 20 per GB heap ligt.
- Verifieer met `_cluster/health` dat `status` gelijk is aan `green` en `unassigned_shards` op `0` staat.
- Controleer met `_cat/indices` dat nieuwe indexen een gemiddelde shardgrootte tussen 10 GB en 50 GB benaderen.

---
id: appdb-influxdb-buckets-retention-flux
title: InfluxDB buckets, retentiebeleid en Flux-downsampling beheren
category: applicaties-databases
subcategory: NoSQL
description: Legt uit hoe je in InfluxDB v2 buckets en retentieperiodes beheert en met geplande Flux-taken ruwe metrische data automatisch downsamplet.
kind: procedure
platform: InfluxDB / Linux
difficulty: gemiddeld
tech: [InfluxDB, Flux, CLI, Time Series]
tags: [influxdb, buckets, retentie, flux, downsampling, time-series, monitoring, metrics]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-clickhouse-mergetree-analytics, appdb-elasticsearch-index-lifecycle-ilm, nosql-redis-mongodb-concepten]
status: practice
errorcodes: []
source: InfluxData Documentation | https://docs.influxdata.com/influxdb/v2/process-data/common-tasks/downsample-data/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Monitoringsystemen verzamelen vaak elke 10 seconden meetwaarden voor CPU, geheugen en netwerkverkeer. Door in InfluxDB v2 korte retentie te combineren met geplande Flux-downsampling houd je het schijfgebruik beheersbaar, terwijl langetermijntrends over maanden of jaren razendsnel opvraagbaar blijven.

## Werking en kernbegrippen

In InfluxDB v2 vervangt een **bucket** de combinatie van een database en een retention policy uit versie 1.x. Elke bucket heeft een eigen retentieperiode waarna verlopen tijdsblokken (shards) automatisch worden verwijderd. Een **Flux Task** draait volgens een vast schema (bijvoorbeeld elk uur), aggregeert recente ruwe meetwaarden met `aggregateWindow()` en schrijft het compacte resultaat naar een tweede bucket met langere retentie.

| Component | Voorbeeldwaarde | Functie |
| --- | --- | --- |
| Raw bucket (`metrics_raw`) | Retentie `14d` | Slaat gedetailleerde 10s-metingen op voor directe troubleshooting |
| Downsampled bucket (`metrics_5m`) | Retentie `365d` | Bewaart 5-minuten gemiddelden voor capaciteitsplanning en jaaroverzichten |
| `option task.every` | `1h` | Bepaalt hoe vaak de Flux-taak automatisch start |
| `option task.offset` | `5m` | Wacht kort na het hele uur zodat vertraagde metingen nog worden meegenomen |
| `aggregateWindow()` | `every: 5m, fn: mean` | Groepeert tijdreeksen in vaste tijdvensters en berekent per venster een aggregaat |

## Configuratie en commando's

Maak met de `influx` CLI de twee buckets aan met verschillende retentieperiodes en bekijk het overzicht.

```bash change
# Ruwe metingen 14 dagen bewaren
influx bucket create \
  --org example-org \
  --name metrics_raw \
  --retention 14d

# Geaggregeerde metingen 365 dagen bewaren
influx bucket create \
  --org example-org \
  --name metrics_5m \
  --retention 365d
```

Sla onderstaand Flux-script op als `/etc/influxdb/downsample-5m.flux` om elk uur de afgelopen periode te aggregeren.

```flux
option task = {
  name: "downsample_metrics_5m",
  every: 1h,
  offset: 5m
}

from(bucket: "metrics_raw")
  |> range(start: -task.every)
  |> filter(fn: (r) => r._measurement == "cpu" or r._measurement == "mem")
  |> aggregateWindow(every: 5m, fn: mean, createEmpty: false)
  |> to(bucket: "metrics_5m", org: "example-org")
```

Registreer de taak in InfluxDB en controleer de actieve buckets en recente taakuitvoeringen.

```bash change
influx task create --org example-org --file /etc/influxdb/downsample-5m.flux
```

```bash safe
influx bucket list --org example-org
influx task list --org example-org
influx task run list --org example-org --task-id <task_id>
```

## Voorbeeld

De uitvoer van `influx bucket list` en `influx task run list` bevestigt de ingestelde retentie en geslaagde periodieke runs.

```text output
ID                Name          Retention   Shard group duration   Organization ID
9a12b34c56d78e90  metrics_raw   336h0m0s    24h0m0s                1f2e3d4c5b6a7980
4c56d78e909a12b3  metrics_5m    8760h0m0s   168h0m0s               1f2e3d4c5b6a7980

ID                TaskID            Status   StartedAt              FinishedAt
0d1e2f3a4b5c6d7e  88aa77bb66cc55dd  success  2026-12-09T14:05:00Z   2026-12-09T14:05:02Z
0d1e2f3a4b5c6d7f  88aa77bb66cc55dd  success  2026-12-09T13:05:00Z   2026-12-09T13:05:02Z
```

## Veelvoorkomende fouten

- Een API-token gebruiken dat alleen leesrechten heeft op `metrics_raw`, waardoor `to(bucket: "metrics_5m")` mislukt met een autorisatiefout.
- `createEmpty: true` laten staan in `aggregateWindow()`, wat onnodige `null`-rijen wegschrijft of typefouten veroorzaakt bij `to()`.
- Een te hoge kardinaliteit aan tags (zoals een unieke `request_id` of `timestamp` als tag) opslaan, waardoor het geheugenverbruik van de TSI-index explodeert.
- Geen `offset` gebruiken op de taak, waardoor metingen die enkele seconden vertraagd binnenkomen door de buffer van Telegraf worden gemist.

## Controle achteraf

- Controleer met `influx task run list --task-id <task_id>` dat de status van recente uitvoeringen `success` is en de doorlooptijd ruim binnen `every` blijft.
- Voer een korte Flux-query uit op `metrics_5m` (`from(bucket: "metrics_5m") |> range(start: -2h) |> limit(n: 5)`) om te bevestigen dat de geaggregeerde punten daadwerkelijk zijn weggeschreven.
- Controleer met `influx bucket list` dat de retentie (`336h0m0s` voor 14 dagen) correct is vastgelegd.

---
id: appdb-clickhouse-mergetree-analytics
title: ClickHouse MergeTree-tabellen en ORDER BY-sleutels ontwerpen
category: applicaties-databases
subcategory: NoSQL
description: Legt uit hoe je ClickHouse MergeTree-tabellen ontwerpt met een optimale ORDER BY-sleutel, partitionering en TTL voor razendsnelle log- en eventanalyse.
kind: procedure
platform: ClickHouse / Linux
difficulty: gevorderd
tech: [ClickHouse, MergeTree, SQL, Kolomopslag]
tags: [clickhouse, mergetree, order-by, partition-by, ttl, analytics, kolomopslag, optimalisatie]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-influxdb-buckets-retention-flux, appdb-elasticsearch-index-lifecycle-ilm, database-sharding-vs-partitionering-vs-replicatie]
status: practice
errorcodes: []
source: ClickHouse Documentation | https://clickhouse.com/docs/en/engines/table-engines/mergetree-family/mergetree | unverified | niet live gecontroleerd (2026-12)
---

## Doel

ClickHouse is geoptimaliseerd voor analytische queries over miljarden log- en eventregels. Door de `MergeTree`-engine juist in te richten met een passende `ORDER BY`-sleutel, grove partitionering en automatische `TTL` slaagt ClickHouse erin om tijdens een query meer dan 99% van de irrelevante datablokken over te slaan.

## Werking en kernbegrippen

In tegenstelling tot klassieke rijgeoriënteerde databases slaat ClickHouse elke kolom apart en gecomprimeerd op in onveranderlijke data-parts die op de achtergrond worden samengevoegd (merges). De `ORDER BY`-sleutel bepaalt zowel de fysieke sorteervolgorde op schijf als de **sparse primary index**: ClickHouse bewaart standaard één indexvermelding per 8192 rijen (`index_granularity = 8192`).

| Ontwerpelement | Best practice | Reden |
| --- | --- | --- |
| `ORDER BY` | Kolommen met lage kardinaliteit en frequente `=`-filters vooraan, tijdstempel achteraan | Maximaliseert compressie en zorgt dat ClickHouse grote blokken (granules) kan overslaan |
| `PARTITION BY` | Grof partitioneren, bijvoorbeeld `toYYYYMM(event_time)` | Voorkomt `Too many parts`-fouten; primair bedoeld voor databeheer en TTL, niet als vervanger van `ORDER BY` |
| `LowCardinality(String)` | Gebruiken voor kolommen met minder dan ~10.000 unieke waarden | Vervangt herhaalde strings door een compacte dictionary en versnelt `GROUP BY` |
| `TTL` | `TTL event_time + INTERVAL 90 DAY` | Verwijdert verlopen rijen of hele partities automatisch tijdens achtergrond-merges |

## Configuratie en commando's

Maak een geoptimaliseerde `MergeTree`-tabel aan voor applicatielogs waarbij queries meestal filteren op `service_name`, `level` en een tijdsbereik op `event_time`.

```sql admin
CREATE TABLE app_logs
(
    event_time   DateTime64(3, 'UTC'),
    service_name LowCardinality(String),
    level        LowCardinality(String),
    host         LowCardinality(String),
    status_code  UInt16,
    duration_ms  UInt32,
    message      String
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(event_time)
ORDER BY (service_name, level, event_time)
TTL toDateTime(event_time) + INTERVAL 90 DAY
SETTINGS index_granularity = 8192;
```

Controleer met `EXPLAIN indexes = 1` hoeveel granules de primary index effectief overslaat bij een typische analysequery.

```sql safe
EXPLAIN indexes = 1
SELECT
    toStartOfHour(event_time) AS uur,
    count() AS fouten,
    quantile(0.95)(duration_ms) AS p95_ms
FROM app_logs
WHERE service_name = 'checkout-api'
  AND level = 'ERROR'
  AND event_time >= now() - INTERVAL 24 HOUR
GROUP BY uur
ORDER BY uur;
```

Inspecteer daarna de grootte, compressieratio en het aantal actieve parts per partitie in `system.parts`.

```sql safe
SELECT
    partition,
    count() AS parts,
    sum(rows) AS total_rows,
    formatReadableSize(sum(data_compressed_bytes)) AS compressed,
    formatReadableSize(sum(data_uncompressed_bytes)) AS uncompressed
FROM system.parts
WHERE table = 'app_logs' AND active = 1
GROUP BY partition
ORDER BY partition DESC;
```

## Voorbeeld

De uitvoer van `EXPLAIN indexes = 1` laat zien dat ClickHouse slechts een fractie van de beschikbare granules hoeft te lezen.

```text output
Expression ((Project names + Projection))
  Sorting (Sorting for ORDER BY)
    Aggregating
      Expression (Before GROUP BY)
        ReadFromMergeTree (default.app_logs)
        Indexes:
          MinMax
            Keys:
              event_time
            Condition: (event_time in [1765224000, +Inf))
            Parts: 1/3
            Granules: 4200/12600
          PrimaryKey
            Keys:
              service_name
              level
              event_time
            Condition: and((service_name in ['checkout-api', 'checkout-api']), and((level in ['ERROR', 'ERROR']), (event_time in [1765224000, +Inf))))
            Parts: 1/1
            Granules: 18/4200
```

Van de 12.600 granules worden uiteindelijk maar 18 granules vanaf schijf gelezen.

## Veelvoorkomende fouten

- Te fijnmazig partitioneren (bijvoorbeeld op `toDate(event_time)` gecombineerd met `service_name`), wat leidt tot duizenden kleine parts en de fout `Too many parts`.
- Enkele rijen per stuk inserten via duizenden kleine `INSERT`-statements per seconde in plaats van te batchen (minimaal 10.000 tot 100.000 rijen per batch of via `async_insert`).
- Een kolom met zeer hoge kardinaliteit (zoals `request_id` of `event_time` met milliseconden) als eerste kolom in `ORDER BY` zetten wanneer queries eerst filteren op `service_name`.
- Frequente `ALTER TABLE ... UPDATE` of `DELETE`-mutaties uitvoeren; ClickHouse is gebouwd voor append-only data, niet voor OLTP-rijwijzigingen.

## Controle achteraf

- Controleer met `EXPLAIN indexes = 1` op je meest gebruikte rapportagequeries dat het aantal geselecteerde granules sterk wordt gereduceerd door de `PrimaryKey`.
- Verifieer in `system.parts` dat het aantal actieve parts per partitie laag blijft (idealiter onder enkele tientallen).
- Controleer de compressieverhouding tussen `data_uncompressed_bytes` en `data_compressed_bytes` om te zien of `ORDER BY` en `LowCardinality` effectief comprimeren.

---
id: appdb-memcached-vs-redis-caching
title: Memcached en Redis vergelijken voor applicatie-caching
category: applicaties-databases
subcategory: NoSQL
description: Vergelijkt de architectuur, datastructuren, geheugenbeheer en inzetbaarheid van Memcached en Redis voor gedistribueerde applicatie-caching.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Redis, Memcached, Caching, In-Memory]
tags: [memcached, redis, caching, in-memory, vergelijking, eviction, lru, architectuur]
wp: [P2-K1-W1, B1-K3-W2]
related: [applicatie-caching-strategie-ttl-invalidatie, redis-memory-eviction-capaciteit-diagnose, redis-basiscommando-persistentie-rdb-aof, nosql-redis-mongodb-concepten]
status: practice
errorcodes: []
source: Redis & Memcached Documentation | https://memcached.org/about | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zowel Memcached als Redis zijn razendsnelle in-memory key-value stores met sub-milliseconde latentie. Door hun fundamentele verschillen in threading, datastructuren, persistentie en schaalbaarheid goed te kennen, kies je de juiste cachinglaag zonder onnodige operationele complexiteit toe te voegen.

## Werking en kernbegrippen

Memcached is ontworpen als een minimalistische, vluchtige key-value cache met een multi-threaded architectuur en slab-gebaseerd geheugenbeheer. Redis gebruikt een single-threaded command-execution loop (met optionele I/O-threads vanaf Redis 6), maar biedt rijke datastructuren, optionele persistentie op schijf, replicatie en ingebouwde high availability.

| Eigenschap | Memcached | Redis |
| --- | --- | --- |
| Threading-model | Multi-threaded: schaalt direct mee over meerdere CPU-cores | Single-threaded kern (plus I/O-threads); verticaal of via Redis Cluster schalen |
| Datastructuren | Alleen strings (ruwe bytes) | Strings, Hashes, Lists, Sets, Sorted Sets, Streams, HyperLogLog, Bitmaps |
| Maximale waarde-grootte | Standaard 1 MB per item (instelbaar via `-I`) | Tot 512 MB per stringwaarde |
| Persistentie | Geen; alle data verdwijnt bij een herstart | Optioneel via RDB-snapshots en AOF-logbestanden |
| Replicatie en HA | Geen ingebouwde replicatie; client-side sharding (consistent hashing) | Ingebouwde primary-replica replicatie, Sentinel en Redis Cluster |
| Geheugenbeheer en eviction | Slab allocator met LRU-eviction; weinig fragmentatie | `jemalloc` met kiesbare policies (`allkeys-lru`, `allkeys-lfu`, `volatile-ttl`) |
| Beste toepassing | Eenvoudige, vluchtige object- of HTML-fragmentcache met hoge throughput | Sessies, rate limiting, leaderboards, queues, locks en complexe caches |

## Configuratie en commando's

Beide systemen bieden snelle CLI-diagnose om het geheugenverbruik, de cache-hitratio en het aantal evictions te controleren.

```bash safe
# Memcached statistieken opvragen op localhost poort 11211
printf "stats\r\nquit\r\n" | nc -w 2 127.0.0.1 11211 | grep -E "bytes |limit_maxbytes|get_hits|get_misses|evictions|curr_items"
```

```bash safe
# Vergelijkbare cache- en geheugenstatistieken in Redis opvragen
redis-cli INFO memory | grep -E "used_memory_human|maxmemory_human|mem_fragmentation_ratio"
redis-cli INFO stats | grep -E "keyspace_hits|keyspace_misses|evicted_keys"
```

Bij een eenvoudige Memcached-instantie stel je geheugenlimiet en luisteradres direct via de daemon-vlaggen in (bijvoorbeeld in `/etc/memcached.conf` op Debian/Ubuntu).

```ini change
# Fragment in /etc/memcached.conf
-m 2048
-p 11211
-l 127.0.0.1
-t 4
-I 2m
```

## Voorbeeld

Uit de statistieken van beide caches bereken je direct de hitratio (`hits / (hits + misses)`) en controleer je of sleutels vroegtijdig worden verdrongen.

```text output
# Memcached uitvoer
STAT curr_items 184210
STAT bytes 1482910420
STAT limit_maxbytes 2147483648
STAT get_hits 9421800
STAT get_misses 312450
STAT evictions 0

# Redis uitvoer
used_memory_human:1.38G
maxmemory_human:2.00G
mem_fragmentation_ratio:1.08
keyspace_hits:9421800
keyspace_misses:312450
evicted_keys:0
```

Beide instanties tonen een gezonde cache-hitratio van 96,8% zonder evictions.

## Veelvoorkomende fouten

- Memcached inzetten voor data die niet verloren mag gaan (zoals actieve winkelwagens zonder database-fallback) terwijl Memcached geen persistentie of failover biedt.
- Redis draaien zonder `maxmemory` en een passende `maxmemory-policy` (zoals `allkeys-lru`), waardoor een volle cache leidt tot schrijfweigeringsfouten (`OOM`) in de applicatie.
- Grote objecten groter dan 1 MB proberen op te slaan in Memcached zonder voorafgaande compressie of aanpassing van `-I`, waardoor opslag stilzwijgend faalt.
- Memcached onbeschermd op `0.0.0.0` laten luisteren zonder firewall of SASL-authenticatie, wat datalekken of misbruik mogelijk maakt.

## Controle achteraf

- Controleer dat de cache-hitratio structureel boven 85% tot 90% ligt en dat `evictions` (Memcached) of `evicted_keys` (Redis) niet onverwacht oplopen.
- Verifieer met `ss -tulpn` dat Memcached of Redis uitsluitend op het interne applicatienetwerk of `127.0.0.1` luistert.
- Test bij een gecontroleerde herstart van de cache-node of de applicatie zonder storing terugvalt op de primaire database (cache-aside fallback).
