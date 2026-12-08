---
id: database-sharding-vs-partitionering-vs-replicatie
title: Sharding, partitionering en replicatie in databases vergeleken
category: applicaties-databases
subcategory: Database-architectuur
description: Vergelijkt horizontale sharding, tabelpartitionering en replicatie op schaalbaarheid, beschikbaarheid en beheercomplexiteit.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [SQL, PostgreSQL, MySQL]
tags: [sharding, partitionering, partitioning, replicatie, replication, horizontaal schalen, database architectuur, read replica, range partitioning, shard key, hoge beschikbaarheid, performance]
wp: [B1-K3-W1, P2-K1-W1, P2-K2-W1]
related: [database-replicatie-ha-concept, sql-transacties-indexen, database-uuid-vs-autoincrement-primary-key, reverse-proxy-load-balancing-concept]
status: general
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een database groeit in datavolume of bezoekersaantallen, worden replicatie, partitionering en sharding vaak door elkaar gehaald. Dit artikel legt de verschillen uit zodat je per knelpunt — leesdruk, grote tabellen of schrijfdruk — de juiste architectuurkeuze maakt.

## De drie schalingstechnieken vergeleken

| Techniek | Primair probleem dat het oplost | Waar staat de data | Schaaltype | Complexiteit in applicatie |
| :--- | :--- | :--- | :--- | :--- |
| **Replicatie** | Hoge beschikbaarheid en veel leesverkeer | Volledige kopie op elke node | Leescapaciteit en failover | Laag (read/write-split) |
| **Partitionering** | Trage queries en onderhoud op enorme tabellen | Eén database-instantie, opgedeeld in subtabellen | Beheer en query-efficiëntie | Zeer laag (transparant in SQL) |
| **Sharding** | Schrijfcapaciteit of opslag past niet op één server | Verspreid over meerdere losse database-servers | Horizontale schrijf- en opslagschaal | Hoog (routing, transacties, joins) |

***

### Wanneer kies je wat?

1. **Begin altijd met indexering en query-optimalisatie** voordat je architectuurcomplexiteit toevoegt.
2. **Kies replicatie** voor failover en om rapportages of leesqueries af te voeren naar read replicas. Alle schrijfacties blijven op de primary.
3. **Kies partitionering** wanneer één tabel tientallen miljoenen rijen bevat (zoals logs of facturen) en je oude periodes snel wilt archiveren of verwijderen.
4. **Kies sharding** pas als verticale schaling (meer CPU, RAM en NVMe) en partitionering op één primaire server niet meer volstaan voor de schrijfbelasting.

## Partitionering en shard-routing in de praktijk

Met declaratieve range-partitionering in PostgreSQL blijft de applicatie één logische tabel bevragen, terwijl de database alleen relevante partities scant (*partition pruning*):

```sql safe
CREATE TABLE audit_log (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    created_at  TIMESTAMPTZ NOT NULL,
    actor       TEXT NOT NULL,
    action      TEXT NOT NULL
) PARTITION BY RANGE (created_at);

CREATE TABLE audit_log_2026_11 PARTITION OF audit_log
    FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');

CREATE TABLE audit_log_2026_12 PARTITION OF audit_log
    FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');
```

Bij sharding verdeelt een routinglaag of proxy elke query op basis van een **shard key** (zoals `tenant_id`) naar een aparte database-server:

```text safe
Applicatie -> Query met tenant_id = 4082
           -> Router berekent hash(4082) % 4 = shard_2
           -> Verbinding gaat uitsluitend naar db-shard-02.intern:5432
```

## Voorbeeld

Controle van partition pruning in PostgreSQL laat zien dat de planner alleen de december-partitie leest en oudere maanden overslaat:

```text output
EXPLAIN SELECT count(*) FROM audit_log
WHERE created_at >= '2026-12-01' AND created_at < '2026-12-15';

Aggregate  (cost=184.20..184.21 rows=1 width=8)
  ->  Seq Scan on audit_log_2026_12 audit_log  (cost=0.00..178.50 rows=2280 width=0)
        Filter: ((created_at >= '2026-12-01') AND (created_at < '2026-12-15'))
Planning Time: 0.42 ms
Execution Time: 1.85 ms
```

## Veelvoorkomende fouten

- **Replicatie aanzien voor een back-up:** een foutieve `DROP TABLE` of `DELETE` op de primary wordt binnen milliseconden naar alle replica's gerepliceerd.
- **Een slechte shard key kiezen:** sharden op aanmaakdatum stuurt alle nieuwe schrijfacties naar één hete shard (*hotspot*), waardoor horizontaal schalen niet werkt.
- **Cross-shard joins onderschatten:** relaties tussen tabellen op verschillende shards vereisen applicatielogica of gedistribueerde transacties met hoge latency.
- **Vergeten toekomstige partities aan te maken:** zonder automatisering of default-partitie falen `INSERT`-queries zodra een nieuwe maand begint.

## Controle achteraf

- Controleer met `EXPLAIN` of queries op gepartitioneerde tabellen daadwerkelijk *partition pruning* toepassen.
- Verifieer bij replicatie de *replication lag* zodat leesqueries geen verouderde gegevens tonen wanneer direct na een schrijfactie wordt gelezen.
- Documenteer bij sharding de gekozen shard key, het herverdelingsplan (*resharding*) en welke queries binnen één shard blijven.
---
id: database-uuid-vs-autoincrement-primary-key
title: UUID versus auto-increment als primary key
category: applicaties-databases
subcategory: Database-architectuur
description: Legt de voor- en nadelen uit van UUID (v4 en v7) tegenover auto-increment integers voor indexprestaties, opslag en beveiliging.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [SQL, PostgreSQL, MySQL]
tags: [uuid, uuidv4, uuidv7, auto-increment, serial, identity, primary key, b-tree index, fragmentatie, idor, database ontwerp, sleutels]
wp: [B1-K3-W1, P2-K1-W1]
related: [sql-transacties-indexen, database-sharding-vs-partitionering-vs-replicatie, database-replicatie-ha-concept, http-statuscodes-rest]
status: general
errorcodes: []
source: IETF RFC 9562 (UUID) | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De keuze voor een primary key bepaalt jarenlang de indexgrootte, schrijfprestaties en koppelbaarheid van een database. Dit artikel vergelijkt opeenvolgende integers (`BIGINT`), willekeurige `UUIDv4` en op tijd gesorteerde `UUIDv7` volgens RFC 9562.

## Vergelijking van primary key-strategieën

| Eigenschap | `BIGINT` auto-increment / identity | `UUIDv4` (willekeurig) | `UUIDv7` (tijdgebaseerd) |
| :--- | :--- | :--- | :--- |
| **Opslaggrootte** | 8 bytes | 16 bytes (native `UUID` / `BINARY(16)`) | 16 bytes (native `UUID` / `BINARY(16)`) |
| **B-tree indexgedrag** | Opeenvolgend; weinig page splits | Willekeurig; veel page splits en cache-misses | Nagenoeg opeenvolgend; stabiele schrijfprestaties |
| **Offline / gedistribueerd genereren** | Lastig (centrale teller nodig) | Eenvoudig zonder coördinatie | Eenvoudig zonder coördinatie |
| **Voorspelbaarheid in URL/API** | Hoog (`/orders/1042` verraadt volume) | Onvoorspelbaar | Tijdstempel is afleidbaar, willekeurig deel niet |
| **Beste toepassing** | Interne tabellen op één database | Publieke tokens en losgekoppelde objecten | Gedistribueerde systemen en moderne API-records |

***

### Waarom `UUIDv4` B-tree-indexen vertraagt

Een B-tree-index slaat sleutels gesorteerd op in vaste datapagina's (bijvoorbeeld 8 KB of 16 KB). Opeenvolgende waarden zoals `BIGINT` of `UUIDv7` worden steeds aan het einde toegevoegd. Een willekeurige `UUIDv4` belandt telkens midden in een bestaande pagina, wat leidt tot *page splits*, hogere schijf-I/O en een slechtere benutting van de bufferpool.

## Praktische tabeldefinitie en hybride patroon

Een veelgebruikte aanpak combineert een compacte interne `BIGINT`-sleutel voor joins met een publieke `UUID` voor externe API-aanroepen:

```sql safe
CREATE TABLE orders (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    public_id   UUID NOT NULL UNIQUE,
    customer_id BIGINT NOT NULL,
    total_cents INTEGER NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_orders_customer_id ON orders (customer_id);
```

Gebruik bij pure UUID-tabellen altijd het native binaire type (`UUID` in PostgreSQL, `BINARY(16)` in MySQL) en nooit tekstkolommen:

```text safe
Opslagvergelijking per sleutel (exclusief index-overhead):
- BIGINT (64-bit integer)       :  8 bytes
- Native UUID / BINARY(16)      : 16 bytes
- CHAR(36) / VARCHAR(36) UTF-8  : 36 bytes (+ lengteprefix)
```

## Voorbeeld

Verschil in indexgrootte en schrijftijd na het invoegen van 1 miljoen rijen in een testtabel (PostgreSQL 16):

```text output
strategie      | tabelgrootte | pk_index_grootte | invoegtijd
---------------+--------------+------------------+-----------
BIGINT         | 50 MB        | 21 MB            | 1.42 s
UUIDv7 (uuid)  | 58 MB        | 31 MB            | 1.89 s
UUIDv4 (uuid)  | 58 MB        | 43 MB            | 4.76 s
UUIDv4 (text)  | 81 MB        | 73 MB            | 6.31 s
```

## Veelvoorkomende fouten

- **UUID's opslaan als `VARCHAR(36)`:** dit verdubbelt de indexgrootte en maakt vergelijkingen trager door tekencodering en collatie.
- **32-bit `INT` of `SERIAL` kiezen voor sterk groeiende tabellen:** bij circa 2,1 miljard rijen raakt de teller vol en falen alle nieuwe `INSERT`-acties.
- **Denken dat een UUID autorisatie vervangt:** onvoorspelbare ID's beperken opsomming (*enumeration*), maar je moet nog steeds server-side controleren of de gebruiker recht heeft op het record (tegen IDOR).
- **`UUIDv4` als clustered primary key gebruiken in MySQL InnoDB:** omdat elke secundaire index de primary key kopieert, groeien alle indexen mee en ontstaat sterke fragmentatie.

## Controle achteraf

- Controleer bij bestaande tabellen of 32-bit `INT`-sleutels ver onder de limiet blijven of gemigreerd moeten worden naar `BIGINT`.
- Verifieer met `\d+ tabelnaam` (PostgreSQL) of `SHOW CREATE TABLE` (MySQL) dat UUID-kolommen een native binair datatype gebruiken.
- Test bij API-endpoints dat toegangscontrole altijd plaatsvindt op gebruikers- of tenantniveau, ongeacht of het ID een integer of UUID is.
---
id: database-connection-tls-sslmode-verify-full
title: Versleutelde databaseverbindingen met TLS en sslmode verify-full
category: applicaties-databases
subcategory: Database-architectuur
description: Beschrijft het veilig instellen van TLS-verbindingen naar databases en het verschil tussen require, verify-ca en verify-full.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [PostgreSQL, MySQL, TLS, PKI]
tags: [tls, ssl, sslmode, verify-full, verify-ca, require, database security, certificaat, root ca, mitm, connection string, encryptie]
wp: [B1-K3-W1, B1-K3-W2, P2-K1-W3]
related: [odbc-jdbc-connection-strings-beheer, database-replicatie-ha-concept, reverse-proxy-load-balancing-concept, applicatie-jwt-refresh-tokens-sessiebeheer]
status: general
errorcodes: []
source: PostgreSQL Documentation — SSL Support | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder TLS worden inloggegevens en queryresultaten leesbaar over het netwerk verstuurd. Zelfs met TLS ingeschakeld blijft een databaseverbinding kwetsbaar voor *man-in-the-middle*-aanvallen (MITM) als de client het servercertificaat en de hostnaam niet controleert. Deze procedure toont hoe je `verify-full` correct configureert.

## Overzicht van sslmode-niveaus

| `sslmode` (PostgreSQL / libpq) | Equivalent in MySQL | Versleuteld verkeer | Controleert CA-keten | Controleert hostnaam (SAN/CN) | Bescherming tegen MITM |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `disable` | `DISABLED` | Nee | Nee | Nee | Geen |
| `prefer` | `PREFERRED` | Alleen indien ondersteund | Nee | Nee | Geen (downgrade mogelijk) |
| `require` | `REQUIRED` | Ja | Nee | Nee | Beperkt (nepcipher/nepcertificaat) |
| `verify-ca` | `VERIFY_CA` | Ja | Ja | Nee | Gedeeltelijk (verkeerde host mogelijk) |
| `verify-full` | `VERIFY_IDENTITY` | Ja | Ja | Ja | Volledig |

***

### Voorwaarden vóór configuratie

1. De databaseserver beschikt over een servercertificaat dat is ondertekend door een vertrouwde interne of publieke CA.
2. De DNS-naam (FQDN) waarmee applicaties verbinden staat in de **Subject Alternative Name (SAN)** van het servercertificaat.
3. Het CA-rootcertificaat (`ca-root.crt`) is beschikbaar op de applicatieserver.

## Server en client veilig configureren

Schakel TLS op de PostgreSQL-server in via `postgresql.conf` en dwing versleutelde verbindingen af in `pg_hba.conf`:

```ini safe
# postgresql.conf
ssl = on
ssl_min_protocol_version = 'TLSv1.3'
ssl_cert_file = '/etc/postgresql/certs/server.crt'
ssl_key_file  = '/etc/postgresql/certs/server.key'
ssl_ca_file   = '/etc/postgresql/certs/ca-root.crt'
```

```text safe
# pg_hba.conf (alleen versleutelde TCP-verbindingen toestaan)
hostssl all all 10.20.0.0/16 scram-sha-256
hostnossl all all 0.0.0.0/0 reject
```

Configureer de applicatie-connection string met `verify-full` en het pad naar het CA-certificaat:

```text safe
# libpq / psql / Python psycopg
postgresql://app_user@db-prod-01.intern.local:5432/orders?sslmode=verify-full&sslrootcert=/etc/ssl/certs/intern-ca.crt

# JDBC (Java)
jdbc:postgresql://db-prod-01.intern.local:5432/orders?sslmode=verify-full&sslrootcert=/etc/ssl/certs/intern-ca.crt
```

## Voorbeeld

Verificatie van een versleutelde verbinding met `psql` en controle van actieve TLS-sessies in de database:

```text output
$ psql "postgresql://app_user@db-prod-01.intern.local:5432/orders?sslmode=verify-full&sslrootcert=/etc/ssl/certs/intern-ca.crt"
psql (16.4)
SSL connection (protocol: TLSv1.3, cipher: TLS_AES_256_GCM_SHA384, compression: off)
Type "help" for help.

orders=> SELECT pid, usename, ssl, version, cipher FROM pg_stat_ssl JOIN pg_stat_activity USING (pid);
  pid  | usename  | ssl | version |         cipher
-------+----------+-----+---------+------------------------
 14822 | app_user | t   | TLSv1.3 | TLS_AES_256_GCM_SHA384
(1 row)
```

## Veelvoorkomende fouten

- **Stoppen bij `sslmode=require`:** de client accepteert elk zelfondertekend certificaat, waardoor een aanvaller op het netwerk verkeer kan onderscheppen.
- **Verbinden op IP-adres in plaats van DNS-naam:** `verify-full` faalt met een hostnaamfout als het IP-adres niet als IP-SAN in het certificaat staat.
- **Te ruime rechten op `server.key`:** PostgreSQL weigert op te starten wanneer de private key leesbaar is voor anderen (vereist `chmod 600` en eigendom van de databasegebruiker).
- **Vergeten de vervaldatum van certificaten te monitoren:** een verlopen servercertificaat verbreekt direct alle nieuwe applicatieverbindingen.

## Controle achteraf

- Test dat een niet-versleutelde verbinding (`sslmode=disable`) door de server wordt geweigerd.
- Controleer met `pg_stat_ssl` (PostgreSQL) of `SHOW STATUS LIKE 'Ssl_cipher'` (MySQL) dat alle applicatiesessies TLS 1.2 of 1.3 gebruiken.
- Neem de vervaldatum van `server.crt` en `ca-root.crt` op in de monitoring met een waarschuwing ruim vóór expiratie.
---
id: applicatie-jwt-refresh-tokens-sessiebeheer
title: JWT, refresh tokens en sessiebeheer in webapplicaties
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt de werking uit van access tokens (JWT), refresh token rotation en veilig sessiebeheer tegenover server-side sessies.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [REST, OAuth 2.0, JWT, HTTP]
tags: [jwt, json web token, refresh token, access token, sessiebeheer, oauth2, authenticatie, cookie, httponly, token rotation, revocation, stateless]
wp: [B1-K3-W2, P2-K1-W3, P2-K2-W1]
related: [http-statuscodes-rest, reverse-proxy-load-balancing-concept, database-connection-tls-sslmode-verify-full, applicatie-circuit-breaker-retry-timeout-patronen]
status: general
errorcodes: []
source: IETF RFC 7519 & OAuth 2.0 | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne webapplicaties en API's gebruiken vaak JSON Web Tokens (JWT) in combinatie met refresh tokens om gebruikers ingelogd te houden. Dit artikel verduidelijkt het verschil met klassieke server-side sessies en laat zien hoe je tokenbeheer veilig inricht.

## Access token, refresh token en server-side sessie vergeleken

| Mechanisme | Typische levensduur | Opslag aan clientzijde | Direct intrekbaar bij uitloggen | Primaire functie |
| :--- | :--- | :--- | :--- | :--- |
| **Server-side sessie** | 30 min tot enkele uren | `HttpOnly`-cookie met willekeurig sessie-ID | Ja (sessierecord wissen op server) | Klassieke webapps met centrale sessie-opslag (bijv. Redis) |
| **JWT Access Token** | 5 tot 15 minuten | Geheugen (SPA) of `HttpOnly`-cookie | Nee, tenzij blacklist of korte TTL | Stateless authenticatie op API-endpoints |
| **Refresh Token** | 7 tot 30 dagen | `HttpOnly`, `Secure`, `SameSite`-cookie | Ja (opgeslagen hash in database intrekken) | Nieuw access token ophalen zonder opnieuw inloggen |

***

### Waarom een korte access token + refresh token rotation?

Een JWT is *stateless*: een API verifieert alleen de cryptografische handtekening zonder de database te raadplegen. Daardoor blijft een gestolen JWT geldig tot het veld `exp` verloopt. Door het access token kort geldig te houden (bijvoorbeeld 10 minuten) en bij elke vernieuwing een nieuw refresh token uit te geven (*refresh token rotation*), beperk je de schade bij diefstal. Wordt een al gebruikt refresh token opnieuw aangeboden, dan trekt de server direct de hele sessiefamilie in.

## Opbouw van een JWT en veilige opslag

Een JWT bestaat uit drie Base64URL-gecodeerde delen (`header.payload.signature`). De payload is **ondertekend, niet versleuteld**:

```json safe
{
  "sub": "user_94812",
  "iss": "https://auth.voorbeeld.nl",
  "aud": "orders-api",
  "role": "beheerder",
  "iat": 1796580000,
  "exp": 1796580600,
  "jti": "0193a8f2-7c41-7b20-9a10-5c8e3d210f44"
}
```

Stuur een refresh token vanuit de backend bij voorkeur als geharde cookie zodat JavaScript (en dus een XSS-aanval) het token niet kan uitlezen:

```text safe
Set-Cookie: refresh_token=rt_opaque_8f2a9c...; Path=/auth/refresh; HttpOnly; Secure; SameSite=Strict; Max-Age=604800
```

## Voorbeeld

Verloop van een vernieuwingsaanvraag met refresh token rotation en blokkade bij hergebruik (token theft detection):

```text output
1. Client  -> POST /auth/refresh (Cookie: refresh_token=rt_v1)
2. Server  -> Valideert hash(rt_v1), markeert rt_v1 als gebruikt, geeft access_token + rt_v2 uit -> HTTP 200
3. Aanvaller -> POST /auth/refresh (Cookie: refresh_token=rt_v1)  [reeds gebruikt!]
4. Server  -> Detecteert token-hergebruik voor sessie sid_4091
5. Server  -> Trekt alle tokens in familie sid_4091 in -> HTTP 401 Unauthorized
```

## Veelvoorkomende fouten

- **Gevoelige gegevens in de JWT-payload plaatsen:** iedereen met het token kan de Base64URL-inhoud direct decoderen; zet nooit wachtwoorden, BSN of geheimen in claims.
- **Tokens opslaan in `localStorage`:** bij een Cross-Site Scripting-lek (XSS) kan elk script op de pagina alle tokens uit `localStorage` stelen.
- **Alleen de handtekening checken zonder claims te valideren:** controleer altijd `exp`, `iss` (issuer), `aud` (audience) en dwing een vaste lijst toegestane algoritmen af (weiger `alg: none`).
- **Access tokens dagenlang geldig laten:** een uitgelogde of geblokkeerde gebruiker behoudt anders toegang tot de API tot het token verloopt.

## Controle achteraf

- Controleer dat de vervaltijd (`exp`) van access tokens kort is (doorgaans 5 tot 15 minuten).
- Verifieer in browser DevTools dat cookies met sessie- of refresh tokens de vlaggen `HttpOnly`, `Secure` en `SameSite` bevatten.
- Test dat uitloggen het refresh token direct ongeldig maakt in de database en dat hergebruik van een oud refresh token `401 Unauthorized` teruggeeft.
---
id: applicatie-circuit-breaker-retry-timeout-patronen
title: Circuit breaker, retry en timeout voor veerkrachtige applicaties
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beschrijft hoe timeouts, retries met exponential backoff en circuit breakers kettingstoringen tussen applicaties en databases voorkomen.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [REST, HTTP, Microservices, Reverse Proxy]
tags: [circuit breaker, retry, timeout, exponential backoff, jitter, resilience, foutafhandeling, kettingstoring, cascading failure, idempotentie, microservices, applicatiebeheer]
wp: [B1-K3-W2, P2-K1-W1, P2-K2-W1]
related: [http-statuscodes-rest, reverse-proxy-load-balancing-concept, odbc-jdbc-connection-strings-beheer, applicatie-jwt-refresh-tokens-sessiebeheer]
status: general
errorcodes: []
source: Microsoft Azure Architecture Patterns | https://learn.microsoft.com/en-us/azure/architecture/patterns/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een externe API of database traag reageert, kunnen wachtende aanvragen de thread- en connection pools van een applicatie volledig uitputten. Dit veroorzaakt een kettingstoring (*cascading failure*). Deze referentie beschrijft de samenhang tussen timeouts, retries en circuit breakers om diensten stabiel te houden.

## Overzicht van veerkrachtpatronen

| Patroon | Probleem dat het oplost | Gedrag bij storing | Belangrijkste parameters | Risico bij foute configuratie |
| :--- | :--- | :--- | :--- | :--- |
| **Timeout** | Oneindig hangende verbindingen | Breekt verzoek na maximale wachttijd af | `connect_timeout`, `read_timeout` | Te kort breekt normale queries af; te lang put pools uit |
| **Retry (backoff + jitter)** | Korte, tijdelijke netwerk- of piekfouten | Herhaalt met oplopende wachttijd en willekeurige spreiding | `max_attempts`, `base_delay`, `jitter` | Retry storm of dubbele transacties bij niet-idempotente acties |
| **Circuit breaker** | Langdurig uitgevallen afhankelijkheid | Weigert nieuwe calls direct (*fail fast*) en test periodiek herstel | `failure_threshold`, `open_duration`, `half_open_probes` | Te gevoelig schakelt gezonde dienst uit |

***

### De drie toestanden van een circuit breaker

```text safe
[CLOSED] --(foutpercentage boven drempel)--> [OPEN]
   ^                                           |
   |                                  (wachttijd verstreken)
(probe slaagt)                                 v
   +-------------------------------------- [HALF-OPEN]
                                               |
                                     (probe faalt -> terug naar OPEN)
```

## Configuratievoorbeeld van een resilience-beleid

Combineer altijd eerst een duidelijke timeout, daarboven een begrensde retry (alleen voor tijdelijke fouten zoals `502`, `503`, `504` of verbindingsfouten) en daarboven een circuit breaker:

```yaml safe
upstream_policy:
  service: payment-gateway
  timeout:
    connect_ms: 1000
    read_ms: 3000
  retry:
    max_attempts: 3
    retry_on_status: [502, 503, 504]
    backoff: exponential
    base_delay_ms: 200
    jitter: full
    only_idempotent: true
  circuit_breaker:
    sliding_window_requests: 20
    failure_rate_percent: 50
    open_duration_seconds: 30
    half_open_max_calls: 3
```

## Voorbeeld

Applicatielog waarin een trage backend eerst een timeout en retries triggert, waarna de circuit breaker opent en na herstel weer sluit:

```text output
10:14:01.102 WARN  upstream=inventory attempt=1 err=read_timeout(3000ms) next_retry_ms=247
10:14:04.355 WARN  upstream=inventory attempt=2 err=http_503 next_retry_ms=518
10:14:05.910 ERROR upstream=inventory failure_rate=60% state_transition=CLOSED->OPEN (30s)
10:14:06.012 WARN  upstream=inventory rejected_fast=circuit_open fallback=cached_stock
10:14:35.920 INFO  upstream=inventory state_transition=OPEN->HALF_OPEN probe=1
10:14:36.045 INFO  upstream=inventory probe_ok=200 state_transition=HALF_OPEN->CLOSED
```

## Veelvoorkomende fouten

- **Retries zonder jitter toepassen:** honderden clients herhalen exact tegelijk op seconde 1, 2 en 4 en veroorzaken een *retry storm* die het herstel blokkeert.
- **Niet-idempotente verzoeken blind herhalen:** een `POST /betaling` zonder `Idempotency-Key` opnieuw versturen na een read-timeout kan leiden tot dubbele afschrijvingen.
- **Client-fouten (`400`, `401`, `403`, `404`) meetellen voor de circuit breaker:** foutieve invoer van één gebruiker mag de verbinding voor alle andere gebruikers niet openzetten.
- **Geen totale deadline instellen:** drie retries met elk 10 seconden timeout en backoff laten de eindgebruiker ruim 35 seconden wachten.

## Controle achteraf

- Controleer dat elke uitgaande HTTP-client en databaseverbinding expliciete connect- en read-timeouts heeft.
- Verifieer via foutinjectie in een testomgeving (bijvoorbeeld vertraagde responses of `503`) dat de circuit breaker opent en na herstel automatisch sluit.
- Monitor metrics zoals foutpercentage, gemiddelde wachttijd, aantal retries en circuit-breaker-statusovergangen in dashboards en alerts.
