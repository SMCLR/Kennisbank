---
id: postgresql-wal-compressie-checkpoints-tuning
title: PostgreSQL WAL-compressie en checkpoints tunen
category: applicaties-databases
subcategory: PostgreSQL
description: Legt uit hoe Write-Ahead Logging, WAL-compressie en checkpoint-instellingen in PostgreSQL de schrijfprestaties, schijfruimte en hersteltijd beïnvloeden.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, WAL, Checkpoints, postgresql.conf]
tags: [postgresql, wal, write-ahead-log, wal-compressie, wal_compression, checkpoints, checkpoint_timeout, max_wal_size, checkpoint_completion_target, tuning, performance, schijf-io]
wp: [P2-K1-W3, B1-K3-W2]
related: [postgresql-psql-basis, applicatie-logs-onderhoud-updates, sql-server-resource-governor-cpu-geheugen-concept]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door Write-Ahead Logging (WAL) en checkpoints goed af te stemmen voorkom je I/O-pieken tijdens zware schrijfbelasting in PostgreSQL. Je houdt daarmee zowel de schijfbelasting als de hersteltijd na een crash voorspelbaar.

## Werking van WAL en checkpoints

PostgreSQL schrijft elke wijziging eerst sequentieel weg naar de WAL-bestanden voordat aangepaste datablokken in het geheugen naar de datatabellen op schijf gaan. Tijdens een checkpoint schrijft PostgreSQL alle gewijzigde buffers (dirty pages) definitief naar schijf zodat oude WAL-segmenten gerecycled kunnen worden.

Direct na een checkpoint moet PostgreSQL bij de eerste wijziging van een datapagina een volledige kopie van die pagina in de WAL vastleggen (full-page write). Met `wal_compression` (zoals `lz4` of `zstd`) verklein je deze blokken in de WAL, wat schijf-I/O en replicatieverkeer vermindert tegen een beperkte extra CPU-belasting.

## Belangrijkste parameters

| Parameter | Richtwaarde | Effect op prestaties en herstel |
| --- | --- | --- |
| `wal_compression` | `lz4` of `zstd` | Comprimeert full-page writes in WAL en verlaagt schrijfvolume |
| `checkpoint_timeout` | `10min` tot `15min` | Minder frequente checkpoints, langere maximale hersteltijd |
| `max_wal_size` | `2GB` tot `8GB` | Voorkomt vroegtijdige checkpoints bij schrijfpieken |
| `min_wal_size` | `512MB` tot `1GB` | Houdt ruimte gereserveerd om WAL-segmenten te hergebruiken |
| `checkpoint_completion_target` | `0.9` | Spreidt checkpoint-schrijfwerk over 90 procent van het interval |
| `log_checkpoints` | `on` | Schrijft duur en volume van elk checkpoint naar de PostgreSQL-log |

## Instellingen controleren en aanpassen

Bekijk eerst de huidige configuratie en controleer of checkpoints vaak te vroeg worden afgedwongen door WAL-volume in plaats van tijd.

```sql safe
SELECT name, setting, unit, context
FROM pg_settings
WHERE name IN (
  'wal_compression',
  'checkpoint_timeout',
  'max_wal_size',
  'min_wal_size',
  'checkpoint_completion_target',
  'log_checkpoints'
);

SELECT num_timed, num_requested, write_time, sync_time
FROM pg_stat_checkpointer;
```

In `postgresql.conf` pas je de parameters overzichtelijk aan voor een server met gemiddelde tot hoge schrijfbelasting.

```ini change
# Fragment in postgresql.conf
wal_compression = lz4
checkpoint_timeout = 15min
max_wal_size = 4GB
min_wal_size = 1GB
checkpoint_completion_target = 0.9
log_checkpoints = on
```

Als alternatief kun je de wijzigingen via SQL doorvoeren en direct herladen zonder herstart van de service, omdat deze parameters de context `sighup` hebben.

```sql admin
ALTER SYSTEM SET wal_compression = 'lz4';
ALTER SYSTEM SET checkpoint_timeout = '15min';
ALTER SYSTEM SET max_wal_size = '4GB';
ALTER SYSTEM SET min_wal_size = '1GB';
ALTER SYSTEM SET checkpoint_completion_target = '0.9';
ALTER SYSTEM SET log_checkpoints = 'on';
SELECT pg_reload_conf();
```

## Voorbeeld

Na het aanzetten van `log_checkpoints` zie je in de PostgreSQL-log of een checkpoint netjes op tijd liep en hoeveel schrijfwerk gespreid werd uitgevoerd.

```text output
2026-12-06 14:15:00.112 CET [1842] LOG:  checkpoint starting: time
2026-12-06 14:28:29.408 CET [1842] LOG:  checkpoint complete: wrote 4120 buffers (25.1%); 0 WAL file(s) added, 1 removed, 14 recycled; write=808.912 s, sync=0.145 s, total=809.296 s; sync files=38, longest=0.041 s, average=0.004 s; distance=245760 kB, estimate=262144 kB
```

In deze uitvoer startte het checkpoint op basis van `time` en duurde het wegschrijven ruim 13 minuten bij een `checkpoint_timeout` van 15 minuten. De schijfbelasting bleef daardoor gelijkmatig verdeeld.

## Veelvoorkomende fouten

- `max_wal_size` te laag laten staan (standaard 1 GB), waardoor PostgreSQL continu geforceerde checkpoints uitvoert (`checkpoint starting: wal`).
- `checkpoint_timeout` extreem hoog zetten (bijvoorbeeld 1 uur) zonder rekening te houden met een langere hersteltijd (RTO) na stroomuitval.
- `wal_compression = zstd` instellen op een build die zonder Zstandard-ondersteuning is gecompileerd, waardoor het herladen mislukt.
- `postgresql.conf` aanpassen zonder `pg_reload_conf()` of service-reload uit te voeren.

## Controle achteraf

- Controleer met `SHOW wal_compression;` en `SHOW max_wal_size;` dat de nieuwe waarden actief zijn.
- Controleer in `pg_stat_checkpointer` dat `num_timed` groter blijft dan `num_requested` onder normale productiebelasting.
- Verifieer in de serverlog dat er geen foutmeldingen rond `pg_reload_conf()` zijn verschenen en dat de beschikbare schijfruimte op `pg_wal` ruim boven `max_wal_size` ligt.

---
id: mysql-mariadb-gebruikers-host-wildcards-beveiliging
title: MySQL en MariaDB gebruikers en host-wildcards beveiligen
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Beschrijft hoe MySQL en MariaDB accounts koppelen aan hostpatronen en hoe je host-wildcards veilig inricht volgens het principe van minimale rechten.
kind: procedure
platform: MySQL / MariaDB
difficulty: gemiddeld
tech: [MySQL, MariaDB, SQL, Authenticatie]
tags: [mysql, mariadb, gebruikersbeheer, host-wildcards, privileges, grant, create-user, localhost, beveiliging, least-privilege, access-control, database-security]
wp: [P2-K1-W3, P2-K2-W1]
related: [mysql-mariadb-installatie-beheer-cli, postgresql-psql-basis, sqlcmd-sql-server-beheer]
status: practice
errorcodes: []
source: MySQL Documentation | https://dev.mysql.com/doc/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In MySQL en MariaDB bestaat een databaseaccount altijd uit een combinatie van gebruikersnaam en hostpatroon. Door host-wildcards strak af te bakenen voorkom je dat applicatie- of beheeraccounts vanaf ongewenste netwerksegmenten kunnen aanmelden.

## Hoe host-matching werkt

MySQL en MariaDB slaan accounts op als `'gebruiker'@'host'` in de tabel `mysql.user`. Bij een aanmeldpoging zoekt de server het meest specifieke hostpatroon dat overeenkomt met het bronadres van de client. Exacte IP-adressen en hostnamen krijgen voorrang boven wildcards zoals `'10.20.30.%'` of `'%'`.

Let op het verschil tussen `'localhost'` en `'127.0.0.1'`: een account met `'localhost'` verbindt op Linux via de lokale Unix-socket, terwijl `'127.0.0.1'` via TCP/IP werkt. Het wildcardteken `%` staat voor willekeurige tekens in het hostgedeelte, maar omvat op Linux vaak niet de lokale socketverbinding.

## Overzicht van hostpatronen

| Hostpatroon | Betekenis | Risico en aanbevolen gebruik |
| --- | --- | --- |
| `'localhost'` | Alleen lokale socket op de databaseserver | Laag risico; geschikt voor lokaal beheer en back-upscripts |
| `'127.0.0.1'` | Lokale loopback via TCP/IP | Laag risico; geschikt voor lokale apps op dezelfde host |
| `'10.20.30.15'` | Eén specifiek IPv4-adres | Aanbevolen voor vaste applicatieservers |
| `'10.20.30.%'` | Alle hosts binnen subnet `10.20.30.0/24` | Acceptabel voor een afgeschermd applicatie-VLAN |
| `'%'` | Elke remote host die poort 3306 bereikt | Hoog risico; vermijd dit voor productie- en adminaccounts |

## Gebruikers controleren en veilig inrichten

Inventariseer eerst alle bestaande accounts, hun hostpatronen en de toegekende rechten.

```sql safe
SELECT user, host, plugin
FROM mysql.user
ORDER BY user, host;

SHOW GRANTS FOR 'app_orders'@'10.20.30.%';
```

Maak daarna een nieuw applicatieaccount aan dat alleen vanaf het applicatiesubnet mag inloggen, ken uitsluitend de benodigde rechten op één database toe en verwijder overbodige `%`-accounts.

```sql admin
CREATE USER 'app_orders'@'10.20.30.%'
  IDENTIFIED BY 'VervangDoorSterkWachtwoord!';

GRANT SELECT, INSERT, UPDATE, DELETE
  ON webshop.*
  TO 'app_orders'@'10.20.30.%';

DROP USER IF EXISTS 'app_orders'@'%';
```

Beperk naast accountregels ook op netwerkniveau waar de databaseserver op luistert en dwing versleutelde verbindingen af in `my.cnf` of `50-server.cnf`.

```ini change
[mysqld]
bind-address = 10.20.30.10
require_secure_transport = ON
```

## Voorbeeld

Na het opschonen van wildcards laat het accountoverzicht zien dat alleen gerichte hosts zijn toegestaan.

```text output
+------------+-------------+-----------------------+
| user       | host        | plugin                |
+------------+-------------+-----------------------+
| app_orders | 10.20.30.%  | caching_sha2_password |
| backup_svc | localhost   | unix_socket           |
| root       | localhost   | unix_socket           |
+------------+-------------+-----------------------+
3 rows in set (0.00 sec)
```

Een aanmeldpoging met `app_orders` vanaf een beheerwerkstation buiten `10.20.30.0/24` wordt nu direct geweigerd met `Access denied for user`.

## Veelvoorkomende fouten

- `'%'` gebruiken als snelle oplossing bij verbindingsproblemen en vergeten dit later te beperken.
- Een account voor `'app'@'%'` aanpassen terwijl een specifieker account `'app'@'localhost'` of een anonieme gebruiker `''@'localhost'` voorrang krijgt bij het inloggen.
- Hostnamen gebruiken zonder betrouwbare reverse DNS, waardoor aanmeldingen vertragen of falen zodra `skip_name_resolve` actief wordt.
- `GRANT ALL PRIVILEGES ON *.*` toekennen aan een applicatiegebruiker in plaats van rechten op één schema.

## Controle achteraf

- Draai `SELECT user, host FROM mysql.user WHERE host = '%';` en controleer dat de lijst leeg is of aantoonbaar gedocumenteerd.
- Test de applicatieverbinding vanaf de toegestane applicatieserver en verifieer dat een verbinding vanaf een niet-toegestane host wordt geweigerd.
- Controleer met `SHOW GRANTS` dat het applicatieaccount geen `SUPER`, `GRANT OPTION` of `ALL PRIVILEGES ON *.*` bezit.

---
id: sql-server-resource-governor-cpu-geheugen-concept
title: SQL Server Resource Governor voor CPU en geheugen
category: applicaties-databases
subcategory: SQL Server
description: Legt het concept uit van SQL Server Resource Governor om CPU-tijd en geheugentoewijzing eerlijk te verdelen tussen applicaties en rapportagequeries.
kind: concept
platform: SQL Server
difficulty: gevorderd
tech: [SQL Server, Resource Governor, T-SQL]
tags: [sql-server, resource-governor, cpu-limiet, geheugen, resource-pool, workload-group, classifier-function, isolatie, performance, tuning, enterprise, multi-tenant]
wp: [P2-K1-W3, B1-K3-W2]
related: [sqlcmd-sql-server-beheer, postgresql-wal-compressie-checkpoints-tuning, applicatie-apm-distributed-tracing-basisconcept]
status: practice
errorcodes: []
source: Microsoft SQL Server Documentation | https://learn.microsoft.com/en-us/sql/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op gedeelde SQL Server-instanties kunnen zware rapportages of exportqueries alle CPU-kernen en query-geheugen opeisen, waardoor bedrijfskritische applicaties traag worden. Met Resource Governor begrens en prioriteer je systeembronnen per workload binnen één SQL Server-instantie.

## Bouwstenen van Resource Governor

Resource Governor werkt met drie gekoppelde onderdelen die bij elke nieuwe sessie bepalen hoeveel rekenkracht en geheugen een verbinding krijgt:

1. **Resource Pool**: vertegenwoordigt een afgebakend deel van de fysieke CPU-, geheugen- en I/O-capaciteit van de server. SQL Server heeft standaard de pools `internal` (voor de engine zelf) en `default` (voor overige sessies).
2. **Workload Group**: fungeert als container voor sessies met een vergelijkbaar gebruiksprofiel en koppelt die sessies aan één Resource Pool. Hier stel je onder meer `IMPORTANCE` en `REQUEST_MAX_MEMORY_GRANT_PERCENT` in.
3. **Classifier Function**: een door de beheerder geschreven scalaire T-SQL-functie in de `master`-database die bij elke login draait en de naam van de juiste Workload Group teruggeeft op basis van bijvoorbeeld `SUSER_SNAME()`, `APP_NAME()` of `ORIGINAL_DB_NAME()`.

Resource Governor is beschikbaar in SQL Server Enterprise Edition (en Developer Edition voor testen). Belangrijk verschil bij CPU-limieten: `MAX_CPU_PERCENT` geldt alleen wanneer er daadwerkelijk CPU-concurrentie is, terwijl `CAP_CPU_PERCENT` een harde bovengrens afdwingt ongeacht of de server verder rustig is.

## Overzicht van onderdelen en instellingen

| Onderdeel of parameter | Niveau | Functie |
| --- | --- | --- |
| `MIN_CPU_PERCENT` | Resource Pool | Gegarandeerde minimale CPU-bandbreedte bij drukte |
| `MAX_CPU_PERCENT` | Resource Pool | Maximale CPU-bandbreedte bij CPU-concurrentie |
| `CAP_CPU_PERCENT` | Resource Pool | Harde CPU-limiet voor alle workloads in de pool |
| `MAX_MEMORY_PERCENT` | Resource Pool | Maximaal percentage van het beschikbare servergeheugen |
| `REQUEST_MAX_MEMORY_GRANT_PERCENT` | Workload Group | Maximale memory grant per individuele query |
| `IMPORTANCE` | Workload Group | Relatieve prioriteit (`LOW`, `MEDIUM`, `HIGH`) binnen een pool |

## Status bekijken en voorbeeldconfiguratie

Controleer eerst of Resource Governor is ingeschakeld en welke pools en workload groups actief zijn.

```sql safe
SELECT is_enabled, classifier_function_id
FROM sys.dm_resource_governor_configuration;

SELECT name, min_cpu_percent, max_cpu_percent, cap_cpu_percent, max_memory_percent
FROM sys.dm_resource_governor_resource_pools;

SELECT wg.name AS workload_group, rp.name AS resource_pool, wg.importance
FROM sys.dm_resource_governor_workload_groups AS wg
JOIN sys.dm_resource_governor_resource_pools AS rp
  ON wg.pool_id = rp.pool_id;
```

In onderstaand beheerscript maak je een afgeschermde pool voor rapportagequeries aan, koppel je een workload group en activeer je een eenvoudige classifier function.

```sql admin
CREATE RESOURCE POOL rp_rapportage
WITH (
  MAX_CPU_PERCENT = 25,
  CAP_CPU_PERCENT = 30,
  MAX_MEMORY_PERCENT = 20
);

CREATE WORKLOAD GROUP wg_rapportage
WITH (
  IMPORTANCE = LOW,
  REQUEST_MAX_MEMORY_GRANT_PERCENT = 15
)
USING rp_rapportage;

USE master;
GO
CREATE FUNCTION dbo.fn_rg_classifier()
RETURNS sysname
WITH SCHEMABINDING
AS
BEGIN
  IF SUSER_SNAME() = N'svc_rapportage'
    RETURN N'wg_rapportage';
  RETURN N'default';
END;
GO

ALTER RESOURCE GOVERNOR WITH (CLASSIFIER_FUNCTION = dbo.fn_rg_classifier);
ALTER RESOURCE GOVERNOR RECONFIGURE;
```

## Voorbeeld

Na het activeren laat de DMV-uitvoer zien dat de rapportagepool met harde CPU- en geheugenlimieten actief is naast de standaardpools.

```text output
name           min_cpu_percent  max_cpu_percent  cap_cpu_percent  max_memory_percent
-------------  ---------------  ---------------  ---------------  ------------------
internal       0                100              100              100
default        0                100              100              100
rp_rapportage  0                25               30               20
```

Zodra `svc_rapportage` een zware aggregatiequery start, blijft het CPU-verbruik van deze pool onder 30 procent en behoudt de hoofdapplicatie in `default` voldoende capaciteit.

## Veelvoorkomende fouten

- Een complexe of trage classifier function schrijven die tabellen bevraagt; deze functie draait bij elke nieuwe login en kan aanmeldingen blokkeren.
- Vergeten `ALTER RESOURCE GOVERNOR RECONFIGURE;` uit te voeren, waardoor wijzigingen wel zijn opgeslagen maar nog niet actief zijn.
- `MAX_CPU_PERCENT` verwarren met `CAP_CPU_PERCENT` en verwachten dat een pool ook op een lege server op 25 procent blijft hangen.
- Geen DAC-toegang (Dedicated Administrator Connection) voorbereiden voor het geval een foutieve classifier function normale logins blokkeert.

## Controle achteraf

- Controleer met `sys.dm_resource_governor_configuration` dat `is_enabled` op `1` staat en `is_reconfiguration_pending` op `0`.
- Open een testsessie met `svc_rapportage` en controleer via `sys.dm_exec_sessions` dat `group_id` verwijst naar `wg_rapportage`.
- Verifieer dat normale applicatielogins zonder vertraging in de `default`-groep terechtkomen.

---
id: applicatie-webhook-retries-idempotency-key
title: Webhooks betrouwbaar verwerken met retries en idempotency keys
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beschrijft hoe applicaties herhaalde webhook-leveringen veilig verwerken met exponentiële backoff, time-outs en idempotency keys zonder dubbele transacties.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Webhooks, HTTP, REST, PostgreSQL]
tags: [webhooks, retries, idempotency, idempotency-key, backoff, exponential-backoff, http, rest-api, dubbele-verwerking, betrouwbaarheid, integratie, applicatiebeheer]
wp: [B1-K3-W2, P2-K2-W1]
related: [http-statuscodes-rest, applicatie-logs-onderhoud-updates, applicatie-apm-distributed-tracing-basisconcept]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Externe systemen zoals betaalproviders en CRM-platformen sturen gebeurtenissen via HTTP-webhooks. Omdat netwerken onbetrouwbaar zijn, moet een ontvangende applicatie herhaalde bezorgpogingen (retries) foutloos kunnen verwerken zonder dubbele facturen, orders of meldingen te maken.

## Waarom retries en idempotency nodig zijn

Webhook-afzenders werken vrijwel altijd volgens het principe van at-least-once delivery. Als jouw server de webhook wel verwerkt maar het HTTP-antwoord te laat terugstuurt of de verbinding wegvalt, stuurt de afzender hetzelfde bericht opnieuw. Daarbij gebruikt de afzender meestal exponentiële backoff (bijvoorbeeld na 5 s, 30 s, 2 min en 10 min) met willekeurige jitter om overbelasting te voorkomen.

Een endpoint is **idempotent** wanneer het één keer of vijf keer verwerken van hetzelfde verzoek tot precies dezelfde eindtoestand leidt. Dit bereik je door elke gebeurtenis een unieke `idempotency_key` (of `event_id`) te geven en deze sleutel op atomaire wijze in de database vast te leggen voordat de zakelijke actie wordt uitgevoerd.

## HTTP-statuscodes en gewenst retry-gedrag

| Statuscode van ontvanger | Betekenis voor afzender | Verwachte actie |
| --- | --- | --- |
| `200 OK` of `202 Accepted` | Bericht ontvangen en geaccepteerd | Geen nieuwe poging nodig |
| `400 Bad Request` / `401` / `403` | Ongeldige payload of handtekening | Meestal geen retry; fout loggen en alarmeren |
| `408 Request Timeout` / `429 Too Many Requests` | Tijdelijke drukte of time-out | Opnieuw proberen met exponentiële backoff |
| `500` / `502` / `503` / `504` | Tijdelijke server- of gatewayfout | Opnieuw proberen tot maximaal aantal pogingen |

## Webhook-payload en database-ontdubbeling

Een inkomende webhook bevat een vaste event-identificatie in de header of JSON-body die bij elke retry identiek blijft.

```json safe
{
  "event_id": "evt_20261206_9f3c2a1b",
  "event_type": "payment.succeeded",
  "created_at": "2026-12-06T14:20:11Z",
  "data": {
    "order_id": "ORD-88421",
    "amount_cents": 4995,
    "currency": "EUR"
  }
}
```

In de database dwing je uniekheid af met een `UNIQUE`-constraint op de sleutel. Met `INSERT ... ON CONFLICT DO NOTHING` (PostgreSQL-patroon) voorkom je race conditions wanneer twee retries exact tegelijk binnenkomen.

```sql change
CREATE TABLE IF NOT EXISTS webhook_events (
  id BIGSERIAL PRIMARY KEY,
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  event_type VARCHAR(64) NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status VARCHAR(32) NOT NULL DEFAULT 'processing'
);

INSERT INTO webhook_events (idempotency_key, event_type)
VALUES ('evt_20261206_9f3c2a1b', 'payment.succeeded')
ON CONFLICT (idempotency_key) DO NOTHING
RETURNING id;
```

Alleen als `RETURNING id` een rij teruggeeft, voert de applicatie de achterliggende transactie uit. Als geen rij wordt teruggegeven, is de gebeurtenis al eerder gezien en antwoordt het endpoint direct met `200 OK`.

## Voorbeeld

In de applicatielog zie je dat een eerste levering door een netwerk-time-out wordt herhaald, maar veilig als duplicaat wordt herkend.

```text output
2026-12-06T14:20:11Z INFO  webhook.receive key=evt_20261206_9f3c2a1b attempt=1 action=inserted order=ORD-88421
2026-12-06T14:20:12Z INFO  webhook.complete key=evt_20261206_9f3c2a1b status=processed duration_ms=420
2026-12-06T14:20:17Z INFO  webhook.receive key=evt_20261206_9f3c2a1b attempt=2 action=duplicate_skipped http_status=200
```

De order `ORD-88421` wordt hierdoor exact één keer op betaald gezet en de afzender stopt na het tweede antwoord direct met opnieuw sturen.

## Veelvoorkomende fouten

- Alleen in het applicatiegeheugen (in-memory cache) bijhouden welke keys zijn verwerkt, waardoor na een herstart of bij meerdere app-instanties toch duplicaten ontstaan.
- Eerst `SELECT` uitvoeren en daarna `INSERT` zonder unieke databaseconstraint, wat bij gelijktijdige verzoeken een race condition veroorzaakt.
- Zware verwerking synchroon in het webhook-verzoek uitvoeren waardoor de afzender steeds een time-out krijgt en opnieuw blijft sturen.
- Een `409 Conflict` of `500` teruggeven bij een duplicaat, waardoor sommige afzenders de webhook onnodig blijven herhalen.

## Controle achteraf

- Stuur dezelfde test-webhook twee keer achter elkaar met dezelfde `event_id` en controleer dat beide verzoeken `200 OK` teruggeven terwijl er maar één bedrijfsrecord is aangemaakt.
- Controleer of de unieke index op `idempotency_key` aanwezig is in de productiedatabase.
- Verifieer dat mislukte webhooks na het maximale aantal retries in een dead-letter queue of storingslog terechtkomen voor handmatige opvolging.

---
id: applicatie-apm-distributed-tracing-basisconcept
title: APM en distributed tracing als basisconcept
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe Application Performance Monitoring en distributed tracing met traces, spans en contextpropagatie knelpunten in gekoppelde applicaties zichtbaar maken.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [APM, OpenTelemetry, Distributed Tracing, HTTP]
tags: [apm, distributed-tracing, opentelemetry, trace, span, traceparent, latency, observability, monitoring, troubleshooting, performance, applicatiebeheer]
wp: [B1-K3-W2, P2-K1-W3]
related: [applicatie-logs-onderhoud-updates, http-statuscodes-rest, applicatie-webhook-retries-idempotency-key, postgresql-wal-compressie-checkpoints-tuning]
status: practice
errorcodes: []
source: OpenTelemetry Documentation | https://opentelemetry.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een webapplicatie traag reageert, laten CPU- en geheugengrafieken alleen vaak niet zien waar de vertraging ontstaat. Met Application Performance Monitoring (APM) en distributed tracing volg je één gebruikersverzoek stap voor stap door API-gateways, applicatieservices en databases heen.

## Verschil tussen metrics, logs en traces

Moderne monitoring (observability) steunt op drie signalen die elkaar aanvullen:

- **Metrics**: numerieke tellers en metingen over tijd, zoals verzoeken per seconde, foutpercentage en responstijd (P95/P99). Ideaal voor dashboards en alarmering.
- **Logs**: gedetailleerde gebeurtenissen met tijdstempel en foutmeldingen van één specifieke component.
- **Traces**: het volledige pad van één verzoek over meerdere diensten, opgebouwd uit losse tijdmetingen (**spans**).

Bij **distributed tracing** krijgt het binnenkomende verzoek een unieke `trace_id`. Elke service die het verzoek doorstuurt geeft deze context mee via de standaard HTTP-header `traceparent` (W3C Trace Context). Daardoor kan een APM-platform zoals een OpenTelemetry-backend alle losse spans koppelen tot één overzichtelijke tijdlijn.

## Kernbegrippen van distributed tracing

| Begrip | Uitleg | Praktisch nut bij storingen |
| --- | --- | --- |
| `Trace` | Volledige keten van één verzoek van begin tot eind | Laat de totale doorlooptijd voor de gebruiker zien |
| `Span` | Eén afgebakende stap binnen een trace, zoals een SQL-query | Wijst exact de traagste functie of aanroep aan |
| `Parent Span` | De bovenliggende span die een vervolgaanroep startte | Toont afhankelijkheden en volgorde van aanroepen |
| `Contextpropagatie` | Doorgeven van `trace_id` en `span_id` via headers | Verbindt losse microservices en wachtrijen aan elkaar |
| `Sampling` | Bewust maar een percentage van alle traces opslaan | Houdt opslagkosten en netwerkbelasting beheersbaar |
| `P95 / P99 latency` | Responstijd waar 95 of 99 procent van de verzoeken onder blijft | Maakt trage uitschieters zichtbaar die gemiddelden verbergen |

## Structuur van een span en agent-configuratie

Een geëxporteerde OpenTelemetry-span bevat de koppeling naar de trace, de duur en gestructureerde attributen voor filtering.

```json safe
{
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "span_id": "00f067aa0ba902b7",
  "parent_span_id": "b7ad6b7169203331",
  "name": "SELECT orders",
  "kind": "CLIENT",
  "duration_ms": 412,
  "attributes": {
    "db.system": "postgresql",
    "db.operation": "SELECT",
    "service.name": "order-api"
  }
}
```

Voor productieomgevingen beperk je de trace-overhead vaak via configuratie door een sampling-ratio en een lokale OTLP-collector in te stellen.

```json change
{
  "service_name": "order-api",
  "otlp_endpoint": "http://127.0.0.1:4318/v1/traces",
  "sampler": {
    "type": "parentbased_traceidratio",
    "ratio": 0.1
  },
  "export_timeout_ms": 5000
}
```

## Voorbeeld

Een watervalweergave van één traag verzoek (`POST /api/orders`) laat direct zien dat niet de applicatiecode, maar een ontbrekende database-index de oorzaak is.

```text output
Trace 4bf92f3577b34da6a3ce929d0e0e4736 (totale duur: 482 ms)
├─ api-gateway      POST /api/orders             482 ms  [200 OK]
│  └─ order-api     createOrder                  465 ms
│     ├─ postgresql SELECT orders (full scan)    412 ms  <-- knelpunt (85%)
│     └─ http       POST webhook-dispatcher       38 ms  [202 Accepted]
```

Door de `trace_id` ook in de applicatielogs op te nemen spring je vanuit deze ene trage span direct naar de bijbehorende logregels.

## Veelvoorkomende fouten

- `100%` sampling aanzetten op een drukke productieomgeving, wat zorgt voor hoge CPU-belasting, netwerkverkeer en hoge opslagkosten.
- Vergeten om de `traceparent`-header door te sturen bij interne HTTP-aanroepen of message queues, waardoor één verzoek uiteenvalt in losse ontkoppelde traces.
- Gevoelige gegevens zoals wachtwoorden, API-sleutels of persoonsgegevens in span-attributen of ruwe SQL-parameters opnemen.
- Alleen gemiddelde responstijden bekijken in plaats van P95/P99-percentielen, waardoor incidentele database-locks onopgemerkt blijven.

## Controle achteraf

- Roep een test-endpoint aan en controleer in het APM-dashboard dat gateway, applicatie en database onder dezelfde `trace_id` verschijnen.
- Verifieer dat de `trace_id` terugkomt in de applicatielogs zodat correlatie tussen logs en traces werkt.
- Controleer de sampling-instelling en dat gevoelige headers of SQL-waarden gemaskeerd zijn voordat de configuratie naar productie gaat.
