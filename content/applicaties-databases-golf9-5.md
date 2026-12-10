---
id: appdb-rabbitmq-exchanges-bindings-queues
title: RabbitMQ exchanges, bindings en routing keys inrichten
category: applicaties-databases
subcategory: Messaging
description: Legt uit hoe je in RabbitMQ direct-, topic-, fanout- en headers-exchanges met bindings en routing keys configureert via rabbitmqadmin en beleid.
kind: procedure
platform: RabbitMQ
difficulty: gemiddeld
tech: [RabbitMQ, AMQP, rabbitmqadmin, rabbitmqctl]
tags: [rabbitmq, exchange, direct, topic, fanout, headers, routing-key, binding, queue, messaging]
wp: [P2-K1-W3, B1-K3-W1]
related: [rabbitmq-kafka-message-queue-concepten, appdb-rabbitmq-dead-letter-exchange-dlx, appdb-rabbitmq-quorum-queues-ha]
status: practice
errorcodes: []
source: RabbitMQ Documentation | https://www.rabbitmq.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door exchanges, bindings en routing keys doelgericht in te richten in RabbitMQ ontkoppel je producers van consumers. Een producer publiceert berichten altijd naar een exchange en hoeft niet te weten welke queues of microservices de berichten uiteindelijk verwerken.

## Werking en kernbegrippen

In het AMQP 0-9-1-model ontvangt een exchange elk gepubliceerd bericht en beslist op basis van het exchange-type, de bindings en de routing key (of berichtheaders) naar welke queues het bericht wordt gekopieerd. Zonder passende binding wordt een bericht stilzwijgend weggegooid, tenzij de `mandatory`-vlag of een alternate exchange is ingesteld.

| Exchange-type | Routingsmechanisme | Wildcards of voorwaarden | Typisch gebruiksscenario |
| --- | --- | --- | --- |
| `direct` | Exacte match op `routing_key` | Geen wildcards | Gerichte taakverdeling zoals `orders.invoice` of `pdf.render` |
| `topic` | Patroonmatch op puntgescheiden `routing_key` | `*` (exact één woord), `#` (nul of meer woorden) | Domein-events zoals `orders.eu.created` en `orders.#` |
| `fanout` | Stuurt naar elke gebonden queue | Negeert `routing_key` volledig | Broadcast-events zoals cache-invalidatie of audit-logging |
| `headers` | Matcht op key-value attributen in berichtheaders | `x-match=all` of `x-match=any` | Complexe routering op metadata zoals `region` en `priority` |

## Configuratie en commando's

Met `rabbitmqadmin` (onderdeel van de RabbitMQ Management-plugin) maak je reproduceerbaar een virtual host, een duurzame topic-exchange, queues en bindings aan. Vervang `<wachtwoord>` door het beheerwachtwoord van de gekozen gebruiker.

```bash change
# Maak een duurzame topic-exchange aan in vhost /app
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare exchange \
  name=orders.events type=topic durable=true

# Maak twee duurzame queues aan voor afzonderlijke consumers
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare queue \
  name=billing.orders durable=true
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare queue \
  name=audit.all-orders durable=true

# Bind de queues met specifieke routing-patronen
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare binding \
  source=orders.events destination_type=queue destination=billing.orders \
  routing_key="orders.*.paid"

rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare binding \
  source=orders.events destination_type=queue destination=audit.all-orders \
  routing_key="orders.#"
```

Voor een `headers`-exchange geef je de match-argumenten als JSON mee bij het aanmaken van de binding.

```bash change
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare exchange \
  name=documents.headers type=headers durable=true

rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare queue \
  name=documents.eu.high durable=true

rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare binding \
  source=documents.headers destination_type=queue destination=documents.eu.high \
  arguments='{"x-match":"all","region":"eu","priority":"high"}'
```

Test de routering direct vanaf de commandoregel door een proefbericht te publiceren op de topic-exchange.

```bash change
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app publish \
  exchange=orders.events routing_key="orders.nl.paid" \
  payload='{"orderId":"ORD-2026-1042","amount":149.50}' \
  properties='{"delivery_mode":2,"content_type":"application/json"}'
```

## Voorbeeld

Na het publiceren van één bericht met routing key `orders.nl.paid` zie je met `rabbitmqctl list_queues` dat beide queues een eigen kopie hebben ontvangen.

```text output
Timeout: 60.0 seconds ...
Listing queues for vhost /app ...
name	messages	messages_ready	messages_unacknowledged
audit.all-orders	1	1	0
billing.orders	1	1	0
documents.eu.high	0	0	0
```

Omdat `orders.nl.paid` zowel overeenkomt met `orders.*.paid` als met `orders.#`, ontvangen zowel `billing.orders` als `audit.all-orders` het bericht onafhankelijk van elkaar.

## Veelvoorkomende fouten

- Berichten verliezen na een herstart van RabbitMQ omdat de queue wel `durable=true` is, maar de producer vergeet `delivery_mode=2` (persistent) mee te geven.
- Verkeerde wildcard-keuze in topic-bindings: `*` matcht exact één segment tussen punten, terwijl `#` nul of meer segmenten matcht; `orders.*` vangt dus geen `orders.nl.paid`.
- Berichten verdwijnen geruisloos omdat geen enkele binding overeenkomt met de routing key en er geen alternate exchange (`alternate-exchange`) is geconfigureerd.
- Een bestaande exchange opnieuw declareren met een ander type (bijvoorbeeld `direct` in plaats van `topic`), wat een `PRECONDITION_FAILED` kanaalfout oplevert.

## Controle achteraf

Controleer alle actieve exchanges, bindings en aantallen berichten in de virtual host met `rabbitmqctl`.

```bash safe
rabbitmqctl list_exchanges -p /app name type durable
rabbitmqctl list_bindings -p /app source_name destination_name routing_key arguments
rabbitmqctl list_queues -p /app name messages consumers
```

---
id: appdb-rabbitmq-dead-letter-exchange-dlx
title: RabbitMQ Dead Letter Exchanges en TTL configureren
category: applicaties-databases
subcategory: Messaging
description: Legt uit hoe je met Dead Letter Exchanges (DLX) en Time-To-Live (TTL) in RabbitMQ mislukte of verlopen berichten veilig opvangt en vertraagd opnieuw aanbiedt.
kind: procedure
platform: RabbitMQ
difficulty: gemiddeld
tech: [RabbitMQ, DLX, TTL, rabbitmqctl]
tags: [rabbitmq, dlx, dead-letter-exchange, dlq, ttl, retry, poison-message, queue-policy, messaging]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-rabbitmq-exchanges-bindings-queues, appdb-rabbitmq-quorum-queues-ha, applicatie-circuit-breaker-retry-timeout-patronen]
status: practice
errorcodes: []
source: RabbitMQ Documentation | https://www.rabbitmq.com/docs/dlx | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Dead Letter Exchange (DLX) voorkomt dat mislukte berichten een queue blokkeren of spoorloos verdwijnen. In combinatie met Time-To-Live (TTL) bouw je een gecontroleerde uitvalwachtrij (DLQ) of een vertraagde retry-lus voor tijdelijke storingen.

## Werking en kernbegrippen

RabbitMQ verplaatst een bericht automatisch naar een geconfigureerde `dead-letter-exchange` zodra één van deze gebeurtenissen optreedt: een consumer weigert het bericht met `basic.reject` of `basic.nack` en `requeue=false`, de TTL van het bericht verloopt, of de maximale lengte (`max-length`) van de queue wordt overschreden. RabbitMQ voegt daarbij de header `x-death` toe met de reden, oorspronkelijke queue en het aantal pogingen.

| Policy- of queue-parameter | Betekenis | Aanbevolen gebruik |
| --- | --- | --- |
| `dead-letter-exchange` | Naam van de exchange waarheen uitgevallen berichten gaan | Altijd instellen via policy zodat aanpassing zonder queue-recreate kan |
| `dead-letter-routing-key` | Optionele nieuwe routing key bij dead-lettering | Gebruiken om per domein of retry-stap te routeren |
| `message-ttl` | Maximale verblijfsduur in milliseconden op de queue | Bijvoorbeeld `30000` (30s) op een aparte retry-queue |
| `max-length` | Maximaal aantal berichten in de wachtrij | Beschermt geheugen tegen ongeremde groei bij uitval |
| `overflow` | Gedrag bij volle queue (`drop-head` of `reject-publish`) | Kies `reject-publish` als dataverlies niet acceptabel is |

## Configuratie en commando's

Maak eerst de hoofd-exchange, de Dead Letter Exchange en de bijbehorende Dead Letter Queue aan.

```bash change
# Hoofdomgeving en DLX aanmaken in vhost /app
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare exchange \
  name=payments.events type=direct durable=true
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare exchange \
  name=payments.dlx type=direct durable=true

# Werk-queue en uitval-queue (DLQ) declareren
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare queue \
  name=payments.process durable=true
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare queue \
  name=payments.dlq durable=true

# Bindings vastleggen
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare binding \
  source=payments.events destination_type=queue destination=payments.process \
  routing_key=payment.created
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare binding \
  source=payments.dlx destination_type=queue destination=payments.dlq \
  routing_key=payment.failed
```

Koppel de DLX en optionele TTL via een RabbitMQ-policy in plaats van harde queue-argumenten. Zo kun je het beleid later aanpassen zonder de queue te verwijderen.

```bash change
rabbitmqctl set_policy -p /app payments-dlx-policy "^payments\.process$" \
  '{"dead-letter-exchange":"payments.dlx","dead-letter-routing-key":"payment.failed","message-ttl":60000}' \
  --apply-to queues
```

Wil je een vertraagde retry van 30 seconden bouwen, dan richt je een tussenliggende queue `payments.retry.30s` in met `message-ttl: 30000` en `dead-letter-exchange: payments.events` die berichten na 30 seconden terugstuurt naar `payments.process`. Beperk het aantal retries in de applicatie op basis van de `count`-waarde in de `x-death`-header.

## Voorbeeld

Wanneer een bericht in `payments.process` na 60 seconden verloopt of wordt afgewezen met `requeue=false`, verschijnt het met verrijkte `x-death`-metadata in `payments.dlq`.

```text output
+----------------+------------------+---------------+-----------------------------------------------------+
| routing_key    | exchange         | message_count | properties                                          |
+----------------+------------------+---------------+-----------------------------------------------------+
| payment.failed | payments.dlx     | 0             | {"headers":{"x-death":[{"count":1,"reason":"expired",|
|                |                  |               | "queue":"payments.process","exchange":"payments.events"}]}} |
+----------------+------------------+---------------+-----------------------------------------------------+
```

Uit `reason: "expired"` en `count: 1` leidt de beheerder direct af waarom het bericht is uitgevallen en hoe vaak het de dead-letter-cyclus heeft doorlopen.

## Veelvoorkomende fouten

- Oneindige retry-lussen creëren doordat een retry-queue berichten terugstuurt naar de hoofd-queue zonder dat de consumer het `x-death`-aantal controleert en na bijvoorbeeld 3 pogingen definitief naar de DLQ routeert.
- Per-bericht TTL (`expiration`) combineren met uiteenlopende waarden in één queue: RabbitMQ controleert verlopen berichten alleen aan de kop van de queue, waardoor een bericht met korte TTL achter een bericht met lange TTL blijft hangen.
- `dead-letter-exchange` als vast queue-argument definiëren en later willen wijzigen, wat faalt met `PRECONDITION_FAILED` totdat de queue wordt verwijderd en opnieuw aangemaakt.
- Vergeten om alerts in te stellen op de diepte van `payments.dlq`, waardoor uitgevallen klanttransacties dagenlang onopgemerkt blijven liggen.

## Controle achteraf

Verifieer dat de policy actief is op de bedoelde queue en inspecteer eventuele uitgevallen berichten zonder ze definitief te verwijderen (`ackmode=ack_requeue_true`).

```bash safe
rabbitmqctl list_policies -p /app
rabbitmqctl list_queues -p /app name policy messages
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app get \
  queue=payments.dlq count=5 ackmode=ack_requeue_true
```

---
id: appdb-rabbitmq-quorum-queues-ha
title: RabbitMQ Quorum Queues inrichten voor hoge beschikbaarheid
category: applicaties-databases
subcategory: Messaging
description: Legt uit hoe je RabbitMQ Quorum Queues op basis van Raft gebruikt voor veilige replicatie, automatische failover en poison-message-bescherming in een cluster.
kind: procedure
platform: RabbitMQ
difficulty: gevorderd
tech: [RabbitMQ, Quorum Queues, Raft, rabbitmqctl]
tags: [rabbitmq, quorum-queue, ha, high-availability, raft, replicatie, cluster, failover, delivery-limit]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-rabbitmq-exchanges-bindings-queues, appdb-rabbitmq-dead-letter-exchange-dlx, applicatie-graceful-shutdown-sigterm-containers]
status: practice
errorcodes: []
source: RabbitMQ Documentation | https://www.rabbitmq.com/docs/quorum-queues | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Quorum Queues vervangen de verouderde classic mirrored queues in RabbitMQ 3.8+ en 4.x. Met Quorum Queues garandeer je dat berichten pas als bevestigd (publisher confirm) worden gemeld nadat een meerderheid (quorum) van de clusternodes het bericht veilig op schijf heeft geschreven.

## Werking en kernbegrippen

Elke Quorum Queue bestaat uit één leader-replica en meerdere follower-replica's verspreid over verschillende nodes van een RabbitMQ-cluster (bij voorkeur 3 of 5 nodes). Via het Raft-consensusprotocol repliceert de leader elke schrijfactie naar de followers. Valt de node met de leader uit, dan kiezen de overgebleven followers automatisch een nieuwe leader zonder dataverlies.

| Eigenschap | Classic Queue (niet-gespiegeld) | Quorum Queue (Raft) |
| --- | --- | --- |
| Replicatie en failover | Geen (gebonden aan één node) | Automatische Raft-replicatie en leader-verkiezing |
| Dataveiligheid | Alleen lokaal op één node | Bevestigd na schrijfoperatie op meerderheid van nodes |
| Poison-message-beveiliging | Handmatig via `x-death` | Ingebouwd via `delivery-limit` policy |
| Tijdelijke / non-durable queues | Ondersteund | Niet ondersteund (altijd `durable=true`) |
| Aanbevolen clustergrootte | 1 of meer nodes | Oneven aantal: 3 of 5 nodes |

## Configuratie en commando's

Controleer eerst of het RabbitMQ-cluster gezond is en minstens drie nodes actief zijn voordat je Quorum Queues uitrolt.

```bash safe
rabbitmqctl cluster_status
```

Declareer een Quorum Queue door `x-queue-type` in te stellen op `quorum`. Stel via een policy een `delivery-limit` in zodat berichten die herhaaldelijk mislukken na 5 afleverpogingen automatisch naar de DLX gaan.

```bash change
# Quorum Queue declareren met 3 replica's over het cluster
rabbitmqadmin -u example_app_user -p <wachtwoord> -V /app declare queue \
  name=orders.fulfillment durable=true \
  arguments='{"x-queue-type":"quorum","x-quorum-initial-group-size":3}'

# Policy instellen voor poison-message bescherming en DLX
rabbitmqctl set_policy -p /app orders-quorum-policy "^orders\.fulfillment$" \
  '{"delivery-limit":5,"dead-letter-exchange":"orders.dlx","dead-letter-strategy":"at-least-once","overflow":"reject-publish"}' \
  --apply-to quorum_queues
```

Wanneer je een cluster uitbreidt of een defecte node vervangt, beheer je de leden van een Quorum Queue expliciet met `rabbitmq-queues`.

```bash change
# Controleer eerst de status van de Raft-leden
rabbitmq-queues quorum_status orders.fulfillment -p /app

# Voeg een nieuwe clusternode toe als replica of herstel balans
rabbitmq-queues grow rabbit@rmq-node-3 all --vhost-pattern "^/app$" --queue-pattern "^orders\."
rabbitmq-queues rebalance quorum
```

## Voorbeeld

De opdracht `rabbitmq-queues quorum_status` toont welke node de actieve leader is, welke followers gesynchroniseerd zijn en welk Raft-logindexniveau is bereikt.

```text output
Status of quorum queue orders.fulfillment on node rabbit@rmq-node-1 ...
+-----------------+--------------+-------------+-------------+------------+
| Node Name       | Raft State   | Log Index   | Commit Index| Snapshot   |
+-----------------+--------------+-------------+-------------+------------+
| rabbit@rmq-node-1 | leader     | 48219       | 48219       | 45000      |
| rabbit@rmq-node-2 | follower   | 48219       | 48219       | 45000      |
| rabbit@rmq-node-3 | follower   | 48219       | 48219       | 45000      |
+-----------------+--------------+-------------+-------------+------------+
```

Alle drie de nodes hebben identieke `Log Index`- en `Commit Index`-waarden, wat bevestigt dat de queue volledig gerepliceerd is en het uitvallen van één node zonder downtime kan opvangen.

## Veelvoorkomende fouten

- Een cluster met slechts 2 nodes gebruiken voor Quorum Queues: bij uitval van 1 node is er geen meerderheid meer (1 van 2 is geen quorum), waardoor de queue niet meer kan schrijven.
- Vergeten `dead-letter-strategy: "at-least-once"` te combineren met `overflow: "reject-publish"`, terwijl dat verplicht is wanneer je at-least-once dead-lettering op Quorum Queues activeert.
- Een bestaande Classic Queue proberen om te zetten naar een Quorum Queue via een policy; `x-queue-type` is onveranderlijk en vereist een nieuwe queue met migratie (bijvoorbeeld via Shovel).
- Alle leaders op één node laten staan na onderhoudswerkzaamheden, waardoor één node disproportioneel veel CPU en netwerkverkeer verwerkt in plaats van `rabbitmq-queues rebalance quorum` uit te voeren.

## Controle achteraf

Controleer het type, de leader-verdeling en de gezonde status van alle Quorum Queues in het cluster.

```bash safe
rabbitmqctl list_queues -p /app name type leader members online messages
rabbitmq-queues check_if_node_is_quorum_critical
```

---
id: appdb-kafka-topics-partitions-consumer-groups
title: Apache Kafka topics, partities en consumer groups beheren via de CLI
category: applicaties-databases
subcategory: Messaging
description: Legt uit hoe je Apache Kafka topics, partities, replicatiefactor en consumer group offsets aanmaakt, inspecteert en aanpast met de officiële CLI-tools.
kind: command
platform: Apache Kafka
difficulty: gemiddeld
tech: [Apache Kafka, kafka-topics.sh, kafka-consumer-groups.sh, kafka-console-producer.sh]
tags: [kafka, topic, partition, consumer-group, offset, replication-factor, cli, event-streaming]
wp: [P2-K1-W3, B1-K3-W1]
related: [rabbitmq-kafka-message-queue-concepten, appdb-kafka-consumer-lag-monitoren, appdb-kafka-retentie-compaction-cleanup]
status: practice
errorcodes: []
source: Apache Kafka Documentation | https://kafka.apache.org/documentation/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een goed ingericht Kafka-topic bepaalt zowel de maximale parallelliteit van consumers als de fouttolerantie bij broker-uitval. Met de standaard Kafka CLI-scripts beheer je topics, partities en consumer group offsets rechtstreeks zonder extra tooling.

## Werking en kernbegrippen

Een Kafka-topic is opgedeeld in één of meer geordende, onveranderlijke logs: de partities. Berichten met dezelfde message key worden via hashing altijd naar dezelfde partitie gestuurd, zodat de volgorde per entiteit (bijvoorbeeld per `order_id`) behouden blijft. Binnen een consumer group wordt elke partitie op elk moment door hoogstens één consumer gelezen, waarbij elke consumer zijn voortgang als `offset` vastlegt.

| Concept | Functie in Kafka | Belangrijk aandachtspunt |
| --- | --- | --- |
| Topic | Logische categorie voor een stroom events | Kies een duidelijke naamconventie zoals `domain.entity.event` |
| Partitie | Schalingseenheid en volgordegarantie binnen een topic | Aantal partities kan alleen worden verhoogd, nooit verlaagd |
| Replication factor | Aantal broker-kopieën per partitie | In productie minimaal `3` met `min.insync.replicas=2` |
| Consumer group | Groep samenwerkende consumers met gedeelde werklast | Meer consumers dan partities laat extra consumers werkloos |
| Offset | Volgnummer van het laatst verwerkte bericht per partitie | Kan met `--reset-offsets` worden teruggezet voor replay |

## Configuratie en commando's

Maak een nieuw topic aan met 6 partities en replicatiefactor 3 en controleer direct de verdeling van leaders en In-Sync Replicas (ISR).

```bash change
# Topic aanmaken op een 3-node Kafka-cluster
kafka-topics.sh --bootstrap-server kafka-01.internal:9092 \
  --create \
  --topic orders.events \
  --partitions 6 \
  --replication-factor 3 \
  --config min.insync.replicas=2
```

Inspecteer de topic-indeling en stuur testberichten met sleutel (`key:value`) om de partitietoewijzing te controleren.

```bash safe
kafka-topics.sh --bootstrap-server kafka-01.internal:9092 \
  --describe --topic orders.events
```

```bash change
# Testberichten met key publiceren (key bepaalt de partitie)
printf 'ORD-1001:{"status":"created"}\nORD-1002:{"status":"paid"}\n' | \
  kafka-console-producer.sh --bootstrap-server kafka-01.internal:9092 \
  --topic orders.events \
  --property parse.key=true \
  --property key.separator=:
```

Lees berichten uit als onderdeel van een consumer group en zet desgewenst offsets veilig terug nadat de consumers zijn gestopt (eerst met `--dry-run`, daarna met `--execute`).

```bash safe
kafka-console-consumer.sh --bootstrap-server kafka-01.internal:9092 \
  --topic orders.events \
  --group billing-service \
  --from-beginning \
  --property print.partition=true \
  --property print.offset=true \
  --property print.key=true \
  --max-messages 2
```

```bash change
# Offsets voor een gestopte consumer group terugzetten naar een specifiek tijdstip
kafka-consumer-groups.sh --bootstrap-server kafka-01.internal:9092 \
  --group billing-service \
  --topic orders.events \
  --reset-offsets --to-datetime 2026-12-09T10:00:00.000 \
  --dry-run
```

## Voorbeeld

De uitvoer van `kafka-topics.sh --describe` laat per partitie zien welke broker de leader is en of alle replica's synchroon lopen (`Isr`).

```text output
Topic: orders.events	TopicId: 7kP2mQx9S4uR1aVb8cDeFg	PartitionCount: 6	ReplicationFactor: 3	Configs: min.insync.replicas=2
	Topic: orders.events	Partition: 0	Leader: 1	Replicas: 1,2,3	Isr: 1,2,3
	Topic: orders.events	Partition: 1	Leader: 2	Replicas: 2,3,1	Isr: 2,3,1
	Topic: orders.events	Partition: 2	Leader: 3	Replicas: 3,1,2	Isr: 3,1,2
	Topic: orders.events	Partition: 3	Leader: 1	Replicas: 1,3,2	Isr: 1,3,2
	Topic: orders.events	Partition: 4	Leader: 2	Replicas: 2,1,3	Isr: 2,1,3
	Topic: orders.events	Partition: 5	Leader: 3	Replicas: 3,2,1	Isr: 3,2,1
```

De leaders zijn gelijkmatig verdeeld over brokers 1, 2 en 3, en elke partitie heeft alle drie de replica's in de `Isr`-lijst.

## Veelvoorkomende fouten

- Het aantal partities van een bestaand topic met key-gebaseerde volgorde verhogen zonder rekening te houden met herverdeling van sleutels: nieuwe berichten voor bestaande keys belanden daarna op een andere partitie.
- `--reset-offsets --execute` uitvoeren terwijl er nog actieve consumers in de group draaien; Kafka weigert dit om offset-corruptie te voorkomen.
- Vertrouwen op `auto.create.topics.enable=true` in productie, waardoor een typefout in een topicnaam ongemerkt een topic met 1 partitie en replicatiefactor 1 aanmaakt.
- `replication-factor` gelijkzetten aan `min.insync.replicas` (beide op 2), waardoor het uitvallen van één enkele broker direct alle producers met `acks=all` blokkeert.

## Controle achteraf

Controleer de lijst met topics, de status van consumer groups en of er geen under-replicated partities aanwezig zijn.

```bash safe
kafka-topics.sh --bootstrap-server kafka-01.internal:9092 --describe --under-replicated-partitions
kafka-consumer-groups.sh --bootstrap-server kafka-01.internal:9092 --group billing-service --describe
```

---
id: appdb-kafka-consumer-lag-monitoren
title: Apache Kafka consumer lag meten, analyseren en oplossen
category: applicaties-databases
subcategory: Messaging
description: Legt uit hoe je Apache Kafka consumer lag per partitie meet, oorzaken zoals trage verwerking of rebalancing opspoort en de doorvoer veilig opschaalt.
kind: troubleshooting
platform: Apache Kafka
difficulty: gevorderd
tech: [Apache Kafka, kafka-consumer-groups.sh, Prometheus, Consumer Lag]
tags: [kafka, consumer-lag, rebalancing, throughput, partitions, max-poll-interval, monitoring, troubleshooting]
wp: [B1-K3-W2, B1-K2-W2]
related: [appdb-kafka-topics-partitions-consumer-groups, appdb-kafka-retentie-compaction-cleanup, applicatie-health-readiness-liveness-probes]
status: practice
errorcodes: []
source: Apache Kafka Documentation | https://kafka.apache.org/documentation/#consumerconfigs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Consumer lag geeft aan hoeveel berichten er op een Kafka-partitie klaarstaan die nog niet door een consumer group zijn verwerkt. Door lag systematisch te meten en de oorzaak te onderscheiden — zoals een trage downstream-database, scheve partitieverdeling of rebalance-storms — herstel je de verwerkingssnelheid zonder berichten te verliezen.

## Werking en kernbegrippen

Lag per partitie is het verschil tussen `LOG-END-OFFSET` (het nieuwste bericht op de broker) en `CURRENT-OFFSET` (het laatst gecommitte bericht van de consumer group). Een korte, tijdelijke piek bij een batch-import is normaal; een continu stijgende lag betekent dat de aanvoersnelheid hoger ligt dan de verwerkingscapaciteit of dat een consumer vastloopt.

| Symptoom in consumer lag | Waarschijnlijke oorzaak | Gerichte maatregel |
| --- | --- | --- |
| Lag groeit gelijkmatig op alle partities | Onvoldoende consumers of trage downstream-API/DB | Consumers opschalen tot max. aantal partities of batch-writes gebruiken |
| Lag groeit op één specifieke partitie (hot key) | Scheve key-verdeling of één poison message | Key-strategie aanpassen of foutbericht via DLQ afvangen |
| Lag blijft oplopen terwijl `CONSUMER-ID` wisselt | Rebalance-storm door overschrijding `max.poll.interval.ms` | `max.poll.records` verlagen en `CooperativeStickyAssignor` inschakelen |
| `CURRENT-OFFSET` staat op `-` | Consumer group is gestopt of heeft nog nooit gecommit | Applicatielogs en connectiviteit van de consumer-pods controleren |

## Configuratie en commando's

Inspecteer eerst de actuele lag per partitie en controleer de staat van de consumer group.

```bash safe
# Overzicht van alle consumer groups en hun huidige status
kafka-consumer-groups.sh --bootstrap-server kafka-01.internal:9092 \
  --list

# Gedetailleerde lag per partitie voor één consumer group
kafka-consumer-groups.sh --bootstrap-server kafka-01.internal:9092 \
  --group billing-service \
  --describe

# Alleen de groeptoestand en toewijzingsstrategie tonen
kafka-consumer-groups.sh --bootstrap-server kafka-01.internal:9092 \
  --group billing-service \
  --describe --state
```

Pas bij terugkerende rebalances door trage verwerking de consumer-configuratie aan zodat een batch sneller binnen `max.poll.interval.ms` klaar is en incrementeel herbalanceren actief wordt.

```ini change
# Fragment in consumer.properties (Java / Spring Kafka / librdkafka equivalent)
max.poll.records=100
max.poll.interval.ms=300000
session.timeout.ms=45000
heartbeat.interval.ms=15000
partition.assignment.strategy=org.apache.kafka.clients.consumer.CooperativeStickyAssignor
fetch.min.bytes=16384
fetch.max.wait.ms=250
```

Wil je de consumer-capaciteit direct vergroten en heeft het topic bijvoorbeeld 6 partities met nu 3 consumers, schaal dan het aantal instanties op naar 6. Pas wanneer alle partities al een eigen consumer hebben en de CPU/I/O verzadigd is, overweeg je extra partities of asynchrone batchverwerking.

## Voorbeeld

In de uitvoer van `kafka-consumer-groups.sh --describe` valt direct op dat partitie 2 sterk achterloopt ten opzichte van de overige partities.

```text output
GROUP           TOPIC          PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG    CONSUMER-ID                                HOST          CLIENT-ID
billing-service orders.events  0          124500          124502          2      billing-1-9a8b7c-1122                      /10.24.1.14   billing-1
billing-service orders.events  1          123980          123981          1      billing-1-9a8b7c-1122                      /10.24.1.14   billing-1
billing-service orders.events  2          108410          125190          16780  billing-2-4d5e6f-3344                      /10.24.1.15   billing-2
billing-service orders.events  3          124110          124110          0      billing-2-4d5e6f-3344                      /10.24.1.15   billing-2
```

Partitie 2 heeft een lag van 16.780 berichten terwijl partitie 3 op dezelfde consumer (`billing-2`) op 0 staat. Dit wijst op een hot key of een herhaalde fout op een specifiek bericht in partitie 2, niet op een algeheel capaciteitstekort van het cluster.

## Veelvoorkomende fouten

- Meer consumers starten dan het aantal partities in het topic: de overtollige consumers krijgen geen partitie toegewezen en helpen niet om de lag weg te werken.
- Alleen kijken naar de totale som van lag over alle partities, waardoor een stilgevallen enkele partitie verborgen blijft in een druk topic.
- `enable.auto.commit=true` gebruiken bij trage verwerking of crashes, waardoor offsets al worden gecommit voordat de database-transactie is voltooid en berichten verloren gaan.
- `max.poll.interval.ms` blindelings verhogen naar een half uur zonder het echte prestatieprobleem (zoals een ontbrekende database-index) op te lossen, waardoor uitgevallen consumers te laat worden opgemerkt.

## Controle achteraf

Meet de lag na je aanpassing twee keer met een interval van 30 seconden en controleer of `LAG` aantoonbaar daalt en de groepsstatus op `Stable` blijft staan.

```bash safe
kafka-consumer-groups.sh --bootstrap-server kafka-01.internal:9092 \
  --group billing-service --describe --state
kafka-consumer-groups.sh --bootstrap-server kafka-01.internal:9092 \
  --group billing-service --describe
```

---
id: appdb-kafka-retentie-compaction-cleanup
title: Kafka log retention en log compaction configureren per topic
category: applicaties-databases
subcategory: Messaging
description: Legt uit hoe je in Apache Kafka retentie op tijd of grootte en log compaction (cleanup.policy) per topic instelt om schijfruimte en staatsherstel te beheersen.
kind: procedure
platform: Apache Kafka
difficulty: gemiddeld
tech: [Apache Kafka, kafka-configs.sh, Log Compaction, Retention]
tags: [kafka, retention, log-compaction, cleanup-policy, tombstone, segment-bytes, schijfruimte, topic-config]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-kafka-topics-partitions-consumer-groups, appdb-kafka-consumer-lag-monitoren, database-change-data-capture-cdc-concept]
status: practice
errorcodes: []
source: Apache Kafka Documentation | https://kafka.apache.org/documentation/#topicconfigs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door per Kafka-topic de juiste `cleanup.policy` en retentieparameters in te stellen voorkom je dat broker-schijven vollopen terwijl je toch voldoende historie bewaart voor replay, foutanalyse of het opnieuw opbouwen van lokale caches.

## Werking en kernbegrippen

Kafka bewaart berichten in opeenvolgende segmentbestanden op schijf. Het opschonen gebeurt altijd op gesloten segmenten, niet op het actieve schrijfsegment. Met `cleanup.policy=delete` verwijdert Kafka oude segmenten zodra de ingestelde tijd (`retention.ms`) of maximale partitiegrootte (`retention.bytes`) is overschreden. Met `cleanup.policy=compact` bewaart Kafka per message key altijd minimaal de meest recente waarde, wat ideaal is voor referentiedata of CDC-snapshots.

| Parameter | Voorbeeldwaarde | Werking op topic-niveau |
| --- | --- | --- |
| `cleanup.policy` | `delete`, `compact`, `compact,delete` | Bepaalt of oude segmenten worden verwijderd, gecompacteerd of beide |
| `retention.ms` | `604800000` (7 dagen) | Maximale bewaartijd van gesloten segmenten in milliseconden |
| `retention.bytes` | `10737418240` (10 GiB) | Maximale schijfruimte per partitie voordat oudste segmenten vervallen |
| `segment.bytes` | `268435456` (256 MiB) | Grootte waarbij een actief logsegment sluit en opschoningskandidaat wordt |
| `delete.retention.ms` | `86400000` (24 uur) | Bewaartijd van `null`-tombstones in een compacted topic |
| `min.cleanable.dirty.ratio` | `0.5` | Percentage vervuilde (overschreven) data voordat compaction start |

## Configuratie en commando's

Bekijk eerst de huidige overrides van een topic met `kafka-configs.sh`.

```bash safe
kafka-configs.sh --bootstrap-server kafka-01.internal:9092 \
  --entity-type topics \
  --entity-name orders.events \
  --describe
```

Stel voor een hoog-volume event-topic een strikte tijd- en groottelimiet in (7 dagen of maximaal 10 GiB per partitie) zodat een piek de broker-schijven niet kan vullen.

```bash change
kafka-configs.sh --bootstrap-server kafka-01.internal:9092 \
  --entity-type topics \
  --entity-name orders.events \
  --alter \
  --add-config cleanup.policy=delete,retention.ms=604800000,retention.bytes=10737418240,segment.bytes=268435456
```

Configureer voor een referentiedata- of klantprofiel-topic (`customers.state`) log compaction, zodat elke consumer vanaf offset 0 de actuele eindtoestand per klant-ID kan opbouwen. Om een sleutel definitief te verwijderen publiceert de producer een tombstone-bericht (de key met `null` als value).

```bash change
kafka-configs.sh --bootstrap-server kafka-01.internal:9092 \
  --entity-type topics \
  --entity-name customers.state \
  --alter \
  --add-config cleanup.policy=compact,min.cleanable.dirty.ratio=0.3,delete.retention.ms=86400000,segment.ms=3600000
```

## Voorbeeld

Na het wijzigen van de configuratie toont `kafka-configs.sh --describe` uitsluitend de expliciete topic-overrides inclusief het bronniveau (`DYNAMIC_TOPIC_CONFIG`).

```text output
Dynamic configs for topic customers.state are:
  cleanup.policy=compact sensitive=false synonyms={DYNAMIC_TOPIC_CONFIG:cleanup.policy=compact, DEFAULT_CONFIG:log.cleanup.policy=delete}
  segment.ms=3600000 sensitive=false synonyms={DYNAMIC_TOPIC_CONFIG:segment.ms=3600000, DEFAULT_CONFIG:log.segment.ms=604800000}
  delete.retention.ms=86400000 sensitive=false synonyms={DYNAMIC_TOPIC_CONFIG:delete.retention.ms=86400000, DEFAULT_CONFIG:log.cleaner.delete.retention.ms=86400000}
  min.cleanable.dirty.ratio=0.3 sensitive=false synonyms={DYNAMIC_TOPIC_CONFIG:min.cleanable.dirty.ratio=0.3, DEFAULT_CONFIG:log.cleaner.min.cleanable.dirty.ratio=0.5}
```

Dankzij `segment.ms=3600000` rolt het actieve segment elk uur door, waardoor compaction ook bij topics met weinig verkeer tijdig plaatsvindt.

## Veelvoorkomende fouten

- Denken dat `retention.bytes` voor het hele topic geldt: deze limiet geldt per partitie, dus bij 12 partities en `10 GiB` kan één topic alsnog tot `120 GiB` (maal replicatiefactor) op schijf innemen.
- Log compaction inschakelen op een topic waarvan de berichten geen message key bevatten; de log cleaner faalt op berichten zonder key en stopt met opschonen.
- Verwachten dat berichten direct na het verlopen van `retention.ms` verdwijnen terwijl `segment.bytes` nog op 1 GiB staat en het segment pas na dagen sluit.
- `delete.retention.ms` te kort instellen op een compacted topic, waardoor consumers die langer dan dat venster offline waren een delete-tombstone missen en verouderde data in hun lokale cache behouden.

## Controle achteraf

Controleer de actuele schijfgrootte per partitie op de brokers met `kafka-log-dirs.sh` en verifieer de topic-instellingen.

```bash safe
kafka-log-dirs.sh --bootstrap-server kafka-01.internal:9092 \
  --topic-list orders.events,customers.state --describe
kafka-configs.sh --bootstrap-server kafka-01.internal:9092 \
  --entity-type topics --entity-name orders.events --describe
```

---
id: appdb-nats-jetstream-lightweight-messaging
title: NATS en JetStream inrichten als lichtgewicht message broker
category: applicaties-databases
subcategory: Messaging
description: Legt uit hoe je NATS Server met JetStream configureert voor zowel snelle pub/sub-communicatie als duurzame streams en consumers voor microservices.
kind: procedure
platform: NATS
difficulty: gemiddeld
tech: [NATS, JetStream, nats-server, nats CLI]
tags: [nats, jetstream, messaging, microservices, pub-sub, streams, consumers, lightweight-broker]
wp: [P2-K1-W3, B1-K3-W1]
related: [rabbitmq-kafka-message-queue-concepten, appdb-rabbitmq-exchanges-bindings-queues, appdb-kafka-topics-partitions-consumer-groups]
status: practice
errorcodes: []
source: NATS Documentation | https://docs.nats.io/nats-concepts/jetstream | unverified | niet live gecontroleerd (2026-12)
---

## Doel

NATS biedt een zeer lichtgewicht, laag-latente messaging-laag in één binaire executable met minimaal geheugengebruik. Door JetStream in te schakelen voeg je persistentie, at-least-once aflevering, replay en key-value opslag toe zonder de operationele zwaarte van een groot JVM- of Erlang-cluster.

## Werking en kernbegrippen

Core NATS werkt volgens at-most-once pub/sub op hiërarchische subjects (zoals `orders.nl.created`) met wildcards `*` (één token) en `>` (één of meer tokens). Zodra JetStream actief is, vangt een **Stream** berichten op één of meer subjects op en slaat ze op in geheugen of op schijf. Een **Consumer** houdt bij welke berichten zijn bevestigd (`ack`) en ondersteunt zowel pull- als push-verwerking.

| Onderdeel | Core NATS | NATS JetStream |
| --- | --- | --- |
| Aflevergarantie | At-most-once (fire-and-forget) | At-least-once (met ack) en deduplicatie via `Nats-Msg-Id` |
| Persistentie | Geen; offline subscribers missen berichten | File- of memory-opslag met instelbare retentie |
| Schaling consumers | Queue groups voor load-balancing | Pull-consumers met `MaxAckPending` voor backpressure |
| Replicatie (HA) | Cluster-routing zonder berichtopslag | Raft-replicatie per stream (`--replicas=3`) |
| Typische toepassing | Service-discovery, telemetry, RPC | Orderverwerking, event sourcing, werkqueues |

## Configuratie en commando's

Schakel JetStream in via het configuratiebestand `nats-server.conf` met een vaste opslagmap en expliciete geheugen- en schijflimieten.

```ini change
# Fragment in /etc/nats/nats-server.conf
server_name: "nats-01"
port: 4222
http_port: 8222

jetstream {
  store_dir: "/var/lib/nats/jetstream"
  max_memory_store: 1G
  max_file_store: 20G
}
```

Herstart de service en maak met de officiële `nats` CLI een duurzame stream en een pull-consumer aan.

```bash change
# Stream aanmaken voor alle order-events met 7 dagen retentie en 2 minuten deduplicatie
nats stream add ORDERS \
  --subjects="orders.*" \
  --storage=file \
  --retention=limits \
  --max-age=7d \
  --max-bytes=5GB \
  --dupe-window=2m \
  --replicas=1 \
  --defaults

# Duurzame pull-consumer aanmaken voor de facturatie-worker
nats consumer add ORDERS billing-worker \
  --filter="orders.paid" \
  --ack=explicit \
  --pull \
  --deliver=all \
  --max-deliver=5 \
  --ack-wait=30s \
  --max-pending=100 \
  --defaults
```

Publiceer een testbericht met een unieke `Nats-Msg-Id` header voor idempotente deduplicatie en haal het bericht vervolgens op via de consumer.

```bash change
nats pub orders.paid '{"orderId":"ORD-2026-8841","total":79.95}' \
  --header="Nats-Msg-Id:ORD-2026-8841-paid"

nats consumer next ORDERS billing-worker --count=1
```

## Voorbeeld

Met `nats stream report` en `nats consumer report ORDERS` zie je in één oogopslag de opslagstatus, berichtaantallen en onbevestigde berichten.

```text output
Obtaining Stream stats

+--------+-----------+----------+---------+---------+-------+---------+
| Stream | Consumers | Messages | Bytes   | Lost    | Replicas | Storage |
+--------+-----------+----------+---------+---------+-------+---------+
| ORDERS | 1         | 1        | 118 B   | 0       | 1        | File    |
+--------+-----------+----------+---------+---------+-------+---------+
```

De stream `ORDERS` bewaart het bericht duurzaam op schijf en heeft 1 actieve consumer gekoppeld zonder verloren berichten.

## Veelvoorkomende fouten

- Een stream aanmaken met `replicas=1` in een 3-node cluster, waardoor bij het uitvallen van die ene node de stream tijdelijk onbeschikbaar wordt; kies in productie `--replicas=3`.
- Vergeten dat Core NATS zonder JetStream-stream geen berichten buffert wanneer een microservice herstart, wat tot ongemerkt berichtverlies leidt.
- `ack-wait` korter instellen dan de werkelijke verwerkingstijd van een worker, waardoor JetStream hetzelfde bericht opnieuw aflevert terwijl de eerste worker nog bezig is.
- De monitoringpoort (`http_port: 8222`) of clientpoort (`4222`) zonder TLS en authenticatie (NKeys of JWT) blootstellen op een gedeeld netwerk.

## Controle achteraf

Controleer de status van JetStream, het opslagverbruik en de gezondheid van de NATS-server via zowel de CLI als het lokale monitoring-endpoint.

```bash safe
nats server report jetstream
nats stream info ORDERS
curl -s http://127.0.0.1:8222/jsz | head -n 20
```

---
id: appdb-outbox-pattern-betrouwbare-events
title: Transactional Outbox Pattern toepassen voor betrouwbare events
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je met het Transactional Outbox Pattern database-updates en event-publicatie naar Kafka of RabbitMQ atomisch en zonder dataverlies combineert.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [PostgreSQL, Outbox Pattern, Debezium, RabbitMQ, Apache Kafka]
tags: [outbox-pattern, dual-write, transacties, eventual-consistency, idempotency, cdc, events, microservices]
wp: [P2-K1-W3, P2-K2-W1]
related: [database-change-data-capture-cdc-concept, applicatie-webhook-retries-idempotency-key, appdb-rabbitmq-exchanges-bindings-queues, appdb-kafka-topics-partitions-consumer-groups]
status: practice
errorcodes: []
source: Microservices Patterns (Chris Richardson) | https://microservices.io/patterns/data/transactional-outbox.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een applicatie tegelijk een record in een relationele database opslaat en een event naar RabbitMQ of Kafka publiceert (een zogenoemde dual write), kan een crash of netwerkstoring tussen beide stappen tot permanente inconsistentie leiden. Het Transactional Outbox Pattern lost dit op door de database-update en het uitgaande event binnen één lokale ACID-transactie op te slaan.

## Werking en kernbegrippen

In plaats van rechtstreeks vanuit de request-handler naar de message broker te schrijven, voegt de applicatie binnen dezelfde databasetransactie een rij toe aan een `outbox_events`-tabel. Een afzonderlijke **Message Relay** (een polling worker of een CDC-connector zoals Debezium) leest de gecommitte rijen uit de outbox en publiceert ze met at-least-once garantie naar de broker. Omdat een bericht bij een herstart tweemaal gepubliceerd kan worden, moeten consumers het `event_id` idempotent verwerken.

| Relay-aanpak | Werking | Voordelen | Nadelen |
| --- | --- | --- | --- |
| Polling Publisher | Achtergrondproces draait periodiek `SELECT ... FOR UPDATE SKIP LOCKED` | Eenvoudig te bouwen zonder extra infrastructuur | Extra database-queries en lichte vertraging (polling-interval) |
| Transaction Log Tailing (CDC) | Debezium leest PostgreSQL WAL of MySQL binlog en publiceert naar Kafka | Zeer lage latency en geen polling-belasting op tabellen | Vereist beheer van Kafka Connect en logische replicatie |

## Configuratie en commando's

Maak in PostgreSQL een outbox-tabel aan met een partiële index op nog niet gepubliceerde berichten, zodat de polling-query altijd razendsnel blijft.

```sql change
CREATE TABLE outbox_events (
  id             UUID PRIMARY KEY,
  aggregate_type VARCHAR(64) NOT NULL,
  aggregate_id   VARCHAR(64) NOT NULL,
  event_type     VARCHAR(128) NOT NULL,
  payload        JSONB NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at   TIMESTAMPTZ
);

CREATE INDEX idx_outbox_unpublished
  ON outbox_events (created_at)
  WHERE published_at IS NULL;
```

Schrijf de domeinwijziging en het outbox-event samen in één transactie. Misukt één van beide statements, dan rolt PostgreSQL de hele transactie terug.

```sql change
BEGIN;

INSERT INTO orders (id, customer_id, total_amount, status)
VALUES ('ORD-2026-5010', 'CUST-42', 129.00, 'PAID');

INSERT INTO outbox_events (id, aggregate_type, aggregate_id, event_type, payload)
VALUES (
  'b7e2c1a0-9d4e-4c8b-a321-1f5e7c8a9b01',
  'Order',
  'ORD-2026-5010',
  'orders.paid',
  '{"orderId":"ORD-2026-5010","customerId":"CUST-42","totalAmount":129.00}'::jsonb
);

COMMIT;
```

Een polling-relay met meerdere parallelle workers haalt veilig een batch op zonder elkaar te blokkeren via `FOR UPDATE SKIP LOCKED` en markeert de rijen na succesvolle broker-bevestiging.

```sql change
WITH batch AS (
  SELECT id
  FROM outbox_events
  WHERE published_at IS NULL
  ORDER BY created_at
  LIMIT 50
  FOR UPDATE SKIP LOCKED
)
UPDATE outbox_events o
SET published_at = now()
FROM batch
WHERE o.id = batch.id
RETURNING o.id, o.aggregate_id, o.event_type, o.payload;
```

## Voorbeeld

Wanneer de relay-query een batch verwerkt en de gebeurtenis is gepubliceerd, zie je met een controlevraag of er nog achterstand in de outbox-tabel staat.

```text output
 unpublished_count | oldest_pending_age
-------------------+--------------------
                 0 | 00:00:00
(1 row)
```

Een `unpublished_count` van 0 bevestigt dat alle gecommitte transacties succesvol naar de message broker zijn doorgestuurd.

## Veelvoorkomende fouten

- De `outbox_events`-tabel nooit opschonen: zonder periodieke archivering of `DELETE WHERE published_at < now() - interval '7 days'` groeit de tabel onbeperkt en vertraagt autovacuum.
- Geen idempotency-controle inbouwen aan de consumer-kant: bij een crash direct na publiceren maar vóór `UPDATE published_at` wordt hetzelfde `event_id` nogmaals verstuurd.
- `SELECT ... FOR UPDATE` gebruiken zonder `SKIP LOCKED` bij meerdere relay-instanties, wat leidt tot lock-contention of dubbele verwerking.
- De `UPDATE published_at` pas in een aparte transactie uitvoeren nadat alle 50 berichten zijn gepubliceerd zonder foutafhandeling per bericht, waardoor één broker-timeout de hele batch dubbel opnieuw aanbiedt.

## Controle achteraf

Monitor het aantal nog niet gepubliceerde outbox-rijen en de leeftijd van het oudste wachtende bericht; stel een alert in zodra de leeftijd boven bijvoorbeeld 60 seconden uitkomt.

```sql safe
SELECT
  count(*) AS unpublished_count,
  COALESCE(now() - min(created_at), interval '0 seconds') AS oldest_pending_age
FROM outbox_events
WHERE published_at IS NULL;
```

---
id: appdb-celery-redis-python-workers
title: Python achtergrondtaken beheren met Celery, Redis en Flower
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je asynchrone Python-taken betrouwbaar uitvoert met Celery en Redis als broker, inclusief acks_late, retries, systemd-beheer en Flower-monitoring.
kind: procedure
platform: Linux / Python
difficulty: gemiddeld
tech: [Celery, Redis, Python, Flower]
tags: [celery, redis, flower, python, worker, background-jobs, acks-late, retry, systemd]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-achtergrondtaken-workers-wachtrijen-beheer, redis-basiscommando-persistentie-rdb-aof, applicatie-graceful-shutdown-sigterm-containers]
status: practice
errorcodes: []
source: Celery Documentation | https://docs.celeryq.dev/en/stable/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Celery verplaats je langdurige of piekgevoelige Python-taken — zoals PDF-generatie, e-mailverzending of externe API-synchronisatie — weg uit de synchrone HTTP-requestcyclus. In combinatie met Redis als broker en Flower voor realtime zichtbaarheid beheer je wachtrijen, retries en worker-capaciteit gecontroleerd in productie.

## Werking en kernbegrippen

Een webapplicatie (producer) plaatst een taakbeschrijving in een Redis-wachtrij. Eén of meer Celery-workers halen taken op, voeren ze uit en schrijven desgewenst het resultaat naar een result backend. Voor betrouwbare productie-inzet zijn `task_acks_late`, `worker_prefetch_multiplier=1` en tijdslimieten cruciaal om taakverlies bij een worker-crash en oneerlijke taakverdeling te voorkomen.

| Celery-instelling | Aanbevolen waarde | Effect in productie |
| --- | --- | --- |
| `task_acks_late` | `True` | Bevestigt taak pas na afronding; voorkomt verlies bij plotselinge crash |
| `task_reject_on_worker_lost` | `True` | Zet taak terug in de queue als het worker-proces wordt gedood (`SIGKILL`) |
| `worker_prefetch_multiplier` | `1` | Voorkomt dat één worker lange taken opspaart terwijl andere workers niets doen |
| `task_soft_time_limit` / `task_time_limit` | `240` / `300` (sec) | Werpt eerst `SoftTimeLimitExceeded` en stopt daarna vastgelopen taken hard |
| `broker_transport_options.visibility_timeout` | `3600` (sec) | Moet groter zijn dan de langste taak om dubbele uitvoering op Redis te vermijden |

## Configuratie en commando's

Definieer de Celery-applicatie met veilige standaardinstellingen en automatische retries met exponentiële backoff voor tijdelijke netwerkfouten.

```python
# tasks.py
import os
from celery import Celery

REDIS_URL = os.environ.get("CELERY_BROKER_URL", "redis://:<wachtwoord>@redis.internal:6379/0")
RESULT_URL = os.environ.get("CELERY_RESULT_BACKEND", "redis://:<wachtwoord>@redis.internal:6379/1")

app = Celery("shop_tasks", broker=REDIS_URL, backend=RESULT_URL)
app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Europe/Amsterdam",
    enable_utc=True,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    worker_prefetch_multiplier=1,
    task_soft_time_limit=240,
    task_time_limit=300,
    broker_transport_options={"visibility_timeout": 3600},
)

@app.task(
    bind=True,
    autoretry_for=(ConnectionError, TimeoutError),
    retry_backoff=True,
    retry_jitter=True,
    max_retries=5,
)
def generate_invoice_pdf(self, order_id: str) -> dict:
    # Idempotente verwerking: controleer eerst of factuur al bestaat
    return {"order_id": order_id, "status": "generated"}
```

Start de Celery-worker met expliciete queues en concurrency, en start Flower op localhost achter een reverse proxy met authenticatie voor monitoring.

```bash change
# Worker starten voor specifieke wachtrijen
celery -A tasks worker \
  --loglevel=info \
  --queues=invoices,default \
  --concurrency=4 \
  --hostname=worker-invoices@%h

# Flower dashboard starten (bind alleen op localhost, zet achter TLS + auth)
celery -A tasks flower \
  --address=127.0.0.1 \
  --port=5555 \
  --basic_auth=example_app_user:<wachtwoord>
```

## Voorbeeld

Met `celery -A tasks inspect active` en `celery -A tasks status` controleer je direct welke workers online zijn en welke taken actief draaien.

```text output
->  worker-invoices@app-01: OK
        pong

1 node online.
```

De reactie `OK / pong` bevestigt dat de worker verbonden is met de Redis-broker en op inspectiecommando's reageert.

## Veelvoorkomende fouten

- `visibility_timeout` op Redis te laag laten staan (standaard 3600 seconden) voor taken die langer dan een uur duren, waardoor Redis de taak opnieuw aan een tweede worker aanbiedt terwijl de eerste nog draait.
- `task_acks_late=True` aanzetten op niet-idempotente taken (zoals een dubbele incasso zonder idempotency key), waardoor een worker-crash na de betaling de taak opnieuw uitvoert.
- De Redis result backend onbeperkt resultaten laten opslaan zonder `result_expires` (standaard 1 dag, maar bij hoog volume al snel te veel RAM) of zonder `ignore_result=True` voor taken waarvan de uitkomst niet nodig is.
- Flower zonder authenticatie op `0.0.0.0:5555` publiceren, waarmee onbevoegden taken kunnen inspecteren, payloads inzien en workers herstarten.

## Controle achteraf

Controleer de verbonden workers, wachtende taken en de actuele wachtrijlengte in Redis.

```bash safe
celery -A tasks inspect stats
celery -A tasks inspect active
redis-cli -h redis.internal -a <wachtwoord> LLEN invoices
```

---
id: appdb-hangfire-dotnet-background-jobs
title: Achtergrondtaken in .NET beheren met Hangfire en SQL/PostgreSQL
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je met Hangfire in ASP.NET Core fire-and-forget, vertraagde en terugkerende jobs persistent opslaat in SQL Server of PostgreSQL en veilig monitort.
kind: procedure
platform: .NET / SQL Server / PostgreSQL
difficulty: gemiddeld
tech: [Hangfire, .NET, ASP.NET Core, PostgreSQL, SQL Server]
tags: [hangfire, dotnet, background-jobs, recurring-jobs, postgresql, sql-server, dashboard, retries]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-achtergrondtaken-workers-wachtrijen-beheer, appdb-celery-redis-python-workers, applicatie-health-readiness-liveness-probes]
status: practice
errorcodes: []
source: Hangfire Documentation | https://docs.hangfire.io/en/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hangfire maakt het mogelijk om in .NET-applicaties duurzame achtergrondtaken en cron-gebaseerde terugkerende jobs uit te voeren zonder aparte message broker. Alle jobstatussen, wachtrijen en foutmeldingen worden opgeslagen in een bestaande SQL Server- of PostgreSQL-database en zijn direct inzichtelijk via het Hangfire Dashboard.

## Werking en kernbegrippen

Zodra de applicatie een job inplant, serialiseert Hangfire de methodenaam en argumenten naar de database. Eén of meer Hangfire Server-instanties pollen de database, claimen jobs met een database-lock en voeren ze uit. Mislukt een job met een exception, dan plant Hangfire automatisch retries met oplopende vertraging (standaard 10 pogingen) voordat de job in de staat `Failed` belandt.

| Jobtype in Hangfire | API-methode | Typisch gebruik |
| --- | --- | --- |
| Fire-and-forget | `BackgroundJob.Enqueue(...)` | Direct asynchroon uitvoeren, zoals bevestigingsmail versturen |
| Delayed | `BackgroundJob.Schedule(..., TimeSpan)` | Uitvoeren na een vaste wachttijd, zoals herinnering na 24 uur |
| Recurring | `RecurringJob.AddOrUpdate(...)` | Periodieke taken via cron-expressie, zoals nachtelijke rapportage |
| Continuations | `BackgroundJob.ContinueJobWith(...)` | Vervolgstap die pas start nadat een bovenliggende job slaagt |

## Configuratie en commando's

Installeer de Hangfire-pakketten (hier met PostgreSQL via `Hangfire.PostgreSql`; voor SQL Server gebruik je `Hangfire.SqlServer`).

```bash change
dotnet add package Hangfire.Core
dotnet add package Hangfire.AspNetCore
dotnet add package Hangfire.PostgreSql
```

Configureer Hangfire in `Program.cs`, beperk toegang tot het dashboard met een autorisatiefilter en definieer aparte queues met prioriteitsvolgorde.

```csharp
// Program.cs (ASP.NET Core)
using Hangfire;
using Hangfire.Dashboard;
using Hangfire.PostgreSql;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHangfire(config => config
    .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
    .UseSimpleAssemblyNameTypeSerializer()
    .UseRecommendedSerializerSettings()
    .UsePostgreSqlStorage(options =>
        options.UseNpgsqlConnection(builder.Configuration.GetConnectionString("HangfireDb"))));

builder.Services.AddHangfireServer(options =>
{
    options.WorkerCount = Environment.ProcessorCount * 2;
    options.Queues = new[] { "critical", "default" };
});

var app = builder.Build();

app.UseHangfireDashboard("/hangfire", new DashboardOptions
{
    Authorization = new[] { new AdminRoleDashboardAuthorizationFilter() }
});

// Voorbeeld: nachtelijke opschoning inplannen met tijdzone Europe/Amsterdam
RecurringJob.AddOrUpdate<IReportService>(
    "nightly-invoice-export",
    svc => svc.ExportDailyInvoicesAsync(CancellationToken.None),
    "0 2 * * *",
    new RecurringJobOptions
    {
        TimeZone = TimeZoneInfo.FindSystemTimeZoneById("Europe/Amsterdam")
    });

app.Run();
```

Beperk het aantal automatische retries en kies de juiste wachtrij met attributen op de job-methode zelf:

```csharp
[Queue("critical")]
[AutomaticRetry(Attempts = 5, DelaysInSeconds = new[] { 30, 60, 180, 600, 1800 })]
public Task ProcessPaymentWebhookAsync(string paymentId, CancellationToken cancellationToken)
{
    // Idempotente verwerking op basis van paymentId
    return Task.CompletedTask;
}
```

## Voorbeeld

Na het opstarten maakt Hangfire zijn eigen schema (`hangfire`) aan in PostgreSQL en kun je de verdeling van jobstatussen rechtstreeks in de database controleren.

```text output
 statename  | job_count
------------+-----------
 Succeeded  |      1428
 Enqueued   |         4
 Processing |         2
 Failed     |         1
(4 rows)
```

De query laat direct zien dat er 1 mislukte job is die via het dashboard of de `hangfire.state`-tabel op stacktrace kan worden onderzocht en opnieuw aangeboden.

## Veelvoorkomende fouten

- Het Hangfire Dashboard in productie openstellen zonder `IDashboardAuthorizationFilter` (standaard blokkeert Hangfire externe requests, maar een foutieve `return true`-filter zet het dashboard voor iedereen open).
- Volledige entity-objecten of grote JSON-blobs meegeven als job-argumenten in plaats van kleine ID's; dit vervuilt de `hangfire.job`-tabel en veroorzaakt serialisatiefouten na een modelwijziging.
- Vergeten om de tijdzone expliciet in te stellen bij `RecurringJob.AddOrUpdate`, waardoor cron-jobs standaard op UTC draaien en bij zomer-/wintertijd een uur verschuiven.
- Zware, langlopende jobs op dezelfde database laten pollen met tientallen instanties zonder aparte database of verhoogde `QueuePollInterval`, wat de primaire OLTP-database onnodig belast.

## Controle achteraf

Controleer via SQL of de Hangfire-servers actief zijn (recente heartbeat) en of er geen opstapeling van `Enqueued`- of `Failed`-jobs ontstaat.

```sql safe
SELECT id, lastheartbeat
FROM hangfire.server
ORDER BY lastheartbeat DESC;

SELECT statename, count(*) AS job_count
FROM hangfire.job
GROUP BY statename
ORDER BY job_count DESC;
```
