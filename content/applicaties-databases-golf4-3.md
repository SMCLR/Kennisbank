---
id: applicatie-openapi-swagger-specificatie-lezen
title: OpenAPI- en Swagger-specificaties lezen en testen
category: applicaties-databases
subcategory: API-beheer
description: Uitleg over het lezen, valideren en testen van OpenAPI- en Swagger-specificaties voor koppelingen tussen applicaties.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [OpenAPI, Swagger UI, REST API, YAML, JSON]
tags: [openapi, swagger, rest-api, api-documentatie, specificatie, yaml, json, endpoints, schema, curl, koppelingen]
wp: [B1-K1-W2, P2-K1-W2]
related: [http-statuscodes-rest, applicatie-graphql-vs-rest-beheerperspectief, applicatie-certificaat-pinning-m2m-koppelingen, reverse-proxy-load-balancing-concept]
status: official
errorcodes: []
source: OpenAPI Specification 3.1 Documentation | https://spec.openapis.org/oas/latest.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit referentieartikel wanneer je als systeem- of applicatiebeheerder een REST API-koppeling moet aansluiten, testen of debuggen aan de hand van een OpenAPI-bestand (`openapi.yaml` of `swagger.json`). Een OpenAPI-specificatie beschrijft exact welke URL-paden, HTTP-methodes, authenticatiemethoden en velden een applicatie accepteert en teruggeeft.

## Opbouw van een OpenAPI-specificatie

Een OpenAPI 3.x-document bestaat uit vaste hoofdsecties. In onderstaande tabel zie je waar je tijdens beheer en troubleshooting als eerste kijkt.

| Sectie | Betekenis | Praktische vraag voor de beheerder |
| --- | --- | --- |
| `openapi` / `info` | Versie van de standaard en API-versie | Klopt de API-versie met de gekoppelde client? |
| `servers` | Basis-URL's voor acceptatie en productie | Welke FQDN, poort en base path moet bereikbaar zijn? |
| `paths` | Endpoints en HTTP-methodes (`get`, `post`) | Welke route en welke query- of padparameters bestaan er? |
| `components.securitySchemes` | Authenticatie (`bearerAuth`, `apiKey`, `oauth2`) | Welke header of token moet de applicatie meesturen? |
| `components.schemas` | Datastructuren, verplichte velden en datatypes | Waarom geeft een verzoek HTTP 400 of 422 terug? |

> [!VERIFIEER] Oudere applicaties gebruiken soms nog Swagger 2.0 (`swagger: "2.0"`). Daarin staan basisgegevens onder `host`, `basePath` en `definitions` in plaats van `servers` en `components.schemas`.

### Voorbeeld van een OpenAPI 3.0-fragment

```yaml safe
openapi: 3.0.3
info:
  title: Contoso Inventaris API
  version: 1.4.0
servers:
  - url: https://api.contoso.local/v1
paths:
  /devices/{id}:
    get:
      summary: Apparaatgegevens ophalen
      security:
        - bearerAuth: []
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      responses:
        "200":
          description: Apparaat gevonden
        "401":
          description: Ongeldig of verlopen token
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
```

### Specificatie ophalen en endpoint testen vanaf de CLI

```bash safe
# OpenAPI JSON-specificatie downloaden en endpoints opsommen
curl -sS https://api.contoso.local/v1/openapi.json | jq '.paths | keys'

# Endpoint testen met Bearer-token op basis van de specificatie
curl -i -H "Authorization: Bearer $API_TOKEN" \
  -H "Accept: application/json" \
  https://api.contoso.local/v1/devices/SRV-01
```

## Voorbeeld

Je controleert op beheerwerkstation `MGMT-01` (`10.20.10.25`) of de inventaris-API op `SRV-01.contoso.local` (`10.20.10.5`) reageert zoals vastgelegd in `openapi.json`:

```text output
$ curl -sS https://api.contoso.local/v1/openapi.json | jq '.servers[].url, (.paths | keys[])'
"https://api.contoso.local/v1"
"/devices"
"/devices/{id}"
"/health"

$ curl -i -sS -H "Authorization: Bearer eyJhbGciOi..." https://api.contoso.local/v1/devices/SRV-01
HTTP/1.1 200 OK
Content-Type: application/json
{"id":"SRV-01","ip":"10.20.10.5","status":"active"}
```

## Veelvoorkomende fouten

- **Swagger UI onbeveiligd op productie laten staan**: het endpoint `/swagger` of `/docs` toont interne routes en schema's; schakel Swagger UI op productie uit of scherm dit af achter een intern netwerk of reverse proxy.
- **Verouderde specificatie tegenover de echte code**: wanneer handmatig bijgehouden YAML achterloopt op de applicatie, faalt een koppeling ondanks geldige voorbeelden uit de documentatie.
- **Verkeerde `Content-Type`-header meesturen**: bij `POST`- en `PUT`-requests verwacht een API vaak strikt `application/json`; zonder deze header volgt HTTP `415 Unsupported Media Type`.
- **Base path vergeten**: alleen het pad `/devices/{id}` aanroepen zonder het voorvoegsel `/v1` uit de `servers`-sectie levert HTTP `404 Not Found` op.

## Controle achteraf

Controleer of de specificatie syntactisch geldig is en of een testaanroep met `curl` de verwachte HTTP-statuscode en JSON-structuur teruggeeft:

```bash safe
curl -sS -o /dev/null -w "%{http_code}\n" \
  -H "Authorization: Bearer $API_TOKEN" \
  https://api.contoso.local/v1/health
```
---
id: applicatie-graphql-vs-rest-beheerperspectief
title: GraphQL versus REST vanuit beheerperspectief
category: applicaties-databases
subcategory: API-architectuur
description: Vergelijking van GraphQL en REST API's met focus op monitoring, caching, rate limiting en foutanalyse voor beheerders.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [GraphQL, REST API, HTTP, Reverse Proxy, JSON]
tags: [graphql, rest, api-beheer, monitoring, caching, rate-limiting, queries, endpoints, http-statuscodes, beveiliging]
wp: [B1-K1-W1, B1-K2-W2, P2-K1-W2]
related: [http-statuscodes-rest, applicatie-openapi-swagger-specificatie-lezen, applicatie-caching-strategie-ttl-invalidatie, reverse-proxy-load-balancing-concept]
status: general
errorcodes: []
source: GraphQL Foundation Documentation | https://graphql.org/learn/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit artikel wanneer je applicaties met een GraphQL-API of REST-API beheert, beveiligt of monitort. Hoewel beide over HTTP en JSON werken, vraagt GraphQL om andere keuzes bij reverse-proxy-logging, caching, firewalls en storingsoplossing dan klassieke REST-endpoints.

## Verschillen tussen REST en GraphQL in beheer

Bij REST heeft elke resource een eigen URL en HTTP-methode (`GET /users/42`). Bij GraphQL stuurt de client bijna altijd een `POST`-verzoek naar een enkel endpoint (meestal `/graphql`) met daarin de exacte query.

| Beheeraspect | REST API | GraphQL API |
| --- | --- | --- |
| Endpoints en routing | Veel URL-paden per resource en versie | Meestal een enkel endpoint (`/graphql`) |
| Foutsignalering | HTTP-statuscodes (`400`, `404`, `500`) | Vaak HTTP `200 OK` met een `errors`-veld in de JSON-body |
| HTTP-caching | Eenvoudig via `GET`-URL en `Cache-Control` | Lastig op proxy-niveau door `POST`-verzoeken |
| Rate limiting | Aantal requests per minuut per endpoint | Query-diepte en complexiteitslimiet per aanroep nodig |
| Over- of underfetching | Client krijgt vaste velden of doet meerdere calls | Client vraagt exact de benodigde velden op |

> [!VERIFIEER] Sommige GraphQL-servers ondersteunen Persisted Queries via `HTTP GET`, waardoor CDN- of reverse-proxy-caching alsnog deels mogelijk wordt. Controleer per implementatie (zoals Apollo Server of HotChocolate) welke opties zijn ingeschakeld.

### Praktische testaanroep voor GraphQL versus REST

```bash safe
# REST-aanroep: URL en statuscode zeggen direct wat er gebeurt
curl -i -sS https://api.contoso.local/v1/servers/SRV-01

# GraphQL-aanroep: query en gevraagde velden staan in de POST-body
curl -i -sS -X POST https://api.contoso.local/graphql \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $API_TOKEN" \
  -d '{"query":"{ server(name: \"SRV-01\") { name ipAddress status } }"}'
```

### Aandachtspunten voor WAF en reverse proxy

```text safe
Beheerchecklist voor GraphQL achter een reverse proxy (bijv. NGINX of HAProxy):
1. Schakel introspection in productie uit zodat derden het schema niet kunnen opvragen.
2. Begrens maximale query-diepte (bijv. max depth 6) en maximale bodygrootte (bijv. 100 KB).
3. Monitor niet alleen HTTP 5xx-codes, maar ook applicatielogs op GraphQL-veld "errors".
4. Log de operationName uit het verzoek zodat trage queries herleidbaar zijn.
```

## Voorbeeld

Tijdens een storing op `APP-02.contoso.local` (`10.20.10.12`) lijkt de loadbalancer groen omdat alle verzoeken HTTP `200 OK` teruggeven. Een handmatige `curl`-test laat echter zien dat de GraphQL-laag een interne fout meldt in de JSON-respons:

```text output
$ curl -i -sS -X POST https://api.contoso.local/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ server(name: \"SRV-01\") { name ipAddress } }"}'
HTTP/1.1 200 OK
Content-Type: application/json

{
  "data": { "server": null },
  "errors": [
    {
      "message": "Database connection timeout on DB-01.contoso.local",
      "path": ["server"]
    }
  ]
}
```

## Veelvoorkomende fouten

- **Alleen op HTTP 5xx alarmeren**: omdat GraphQL fouten vaak met HTTP `200 OK` terugstuurt, blijven database- of autorisatiefouten onzichtbaar in standaard proxy-monitoring.
- **Introspection actief laten op publieke omgevingen**: aanvallers kunnen met een `__schema`-query alle types, velden en mutaties direct uitlezen.
- **Geen complexiteitslimiet instellen**: een diep geneste query (bijvoorbeeld gebruiker naar afdeling naar gebruiker) veroorzaakt hoge CPU- en databasebelasting (N+1-probleem).
- **Proxy-caching blind aanzetten op `/graphql`**: verschillende `POST`-queries naar dezelfde URL mogen nooit onder dezelfde cache-sleutel worden opgeslagen.

## Controle achteraf

Verifieer of introspection op productie is uitgeschakeld door een `__schema`-aanroep te testen; de API moet deze weigeren met een foutmelding:

```bash safe
curl -sS -X POST https://api.contoso.local/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ __schema { types { name } } }"}' | jq '.errors[].message'
```
---
id: applicatie-caching-strategie-ttl-invalidatie
title: Applicatie-caching met TTL en cache-invalidatie
category: applicaties-databases
subcategory: Performance en caching
description: Praktische uitleg over caching-patronen, TTL-instellingen en veilige cache-invalidatie met Redis en HTTP-headers.
kind: concept
platform: Linux / Windows Server
difficulty: gemiddeld
tech: [Redis, HTTP Cache-Control, Reverse Proxy, NGINX]
tags: [caching, ttl, cache-invalidatie, redis, cache-control, cache-aside, performance, database-ontlasting, stale-data, eviction]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W3]
related: [nosql-redis-mongodb-concepten, reverse-proxy-load-balancing-concept, sql-explain-query-performance, applicatie-graphql-vs-rest-beheerperspectief]
status: practice
errorcodes: []
source: Redis Caching Documentation | https://redis.io/docs/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit artikel wanneer een webapplicatie of database onder hoge leesbelasting staat en je met caching (zoals Redis of reverse-proxy-caching) de responstijd wilt verlagen zonder dat gebruikers langdurig verouderde gegevens (`stale data`) te zien krijgen.

## Caching-patronen en invalidatie

Een goede caching-strategie beantwoordt altijd drie vragen: wat sla je op, hoelang blijft het geldig (`TTL`, Time-To-Live) en hoe ruim je het op wanneer brondata wijzigt?

| Strategie | Werking | Sterk punt | Risico |
| --- | --- | --- | --- |
| Cache-Aside (Lazy Loading) | Applicatie leest cache; bij cache-miss leest zij DB en vult cache | Alleen opgevraagde data kost geheugen | Eerste aanvraag is trager; kans op verouderde data tot TTL afloopt |
| Write-Through | Schrijfactie werkt zowel cache als database direct bij | Cache blijft vrijwel altijd actueel | Hogere schrijflatentie en ongebruikte items in cache |
| TTL-verval | Sleutel vervalt automatisch na X seconden | Eenvoudig en voorspelbaar geheugengebruik | Pieken op de database als veel sleutels tegelijk verlopen |
| Event-based invalidatie | Applicatie verwijdert sleutel direct na een `UPDATE`/`DELETE` | Minimale kans op verouderde data | Complexer bij meerdere gekoppelde diensten |

> [!VERIFIEER] De exacte geheugenlimieten en `maxmemory-policy`-opties (zoals `allkeys-lru` of `volatile-ttl`) kunnen per Redis- of Valkey-versie verschillen. Controleer de configuratie in `redis.conf` op de doelserver.

### Redis-sleutels, TTL en hit-ratio controleren

```bash safe
# Controleren of een sleutel in Redis staat en resterende TTL (in seconden) tonen
redis-cli -h 10.20.10.15 GET "catalog:product:1042"
redis-cli -h 10.20.10.15 TTL "catalog:product:1042"

# Cache-statistieken (hits, misses, evicted_keys) opvragen
redis-cli -h 10.20.10.15 INFO stats | grep -E "keyspace_hits|keyspace_misses|evicted_keys"
```

### Specifieke sleutel veilig ongeldig maken (invalidatie)

```bash change
# Verwijder alleen de gewijzigde sleutel in plaats van de hele cache te legen
redis-cli -h 10.20.10.15 DEL "catalog:product:1042"
```

### Voorbeeld van veilige HTTP-cacheheaders in NGINX

```text safe
# Statische bestanden lang cachen, persoonlijke API-antwoorden niet publiek cachen
location /static/ {
    add_header Cache-Control "public, max-age=86400, immutable";
}
location /api/profile {
    add_header Cache-Control "private, no-store";
}
```

## Voorbeeld

Op cacheserver `CACHE-01.contoso.local` (`10.20.10.15`) controleer je na een prijswijziging de resterende TTL van een productrecord en bekijk je de hit-ratio van de Redis-instantie:

```text output
$ redis-cli -h 10.20.10.15 TTL "catalog:product:1042"
(integer) 247

$ redis-cli -h 10.20.10.15 DEL "catalog:product:1042"
(integer) 1

$ redis-cli -h 10.20.10.15 INFO stats | grep -E "keyspace_hits|keyspace_misses|evicted_keys"
keyspace_hits:184920
keyspace_misses:12410
evicted_keys:0
```

De hit-ratio is `184920 / (184920 + 12410) = 93,7%` en `evicted_keys` staat op `0`, wat aangeeft dat er voldoende RAM beschikbaar is.

## Veelvoorkomende fouten

- **`FLUSHALL` uitvoeren op productie**: het volledig leeggooien van een drukke cache veroorzaakt een plotselinge piekbelasting op de database (*cache stampede*), waardoor de hele applicatie kan uitvallen.
- **Geen TTL instellen op tijdelijke data**: sleutels zonder vervaltijd blijven voor altijd in het geheugen staan totdat `maxmemory` wordt bereikt en willekeurige sleutels verdwijnen.
- **Identieke TTL voor alle items gebruiken**: wanneer duizenden sleutels op exact hetzelfde tijdstip verlopen, ontstaan gelijktijdige databasequeries; voeg willekeurige spreiding (*jitter*, bijvoorbeeld +/- 10%) toe.
- **Gebruikersspecifieke data publiek cachen**: het meesturen van `Cache-Control: public` bij ingelogde pagina's kan ertoe leiden dat een proxy gegevens van gebruiker A toont aan gebruiker B.

## Controle achteraf

Controleer na het aanpassen van TTL-waarden of het ongeldig maken van sleutels zowel de nieuwe TTL als het geheugengebruik van de cacheserver:

```bash safe
redis-cli -h 10.20.10.15 INFO memory | grep -E "used_memory_human|maxmemory_human"
```
---
id: applicatie-certificaat-pinning-m2m-koppelingen
title: Certificaat-pinning en mTLS bij M2M-koppelingen
category: applicaties-databases
subcategory: Applicatiebeveiliging
description: Procedure voor het beheren van TLS-certificaat-pinning, SPKI-hashes en mTLS bij machine-to-machine-koppelingen.
kind: procedure
platform: Linux / Windows Server
difficulty: gevorderd
tech: [TLS, X.509, OpenSSL, mTLS, REST API]
tags: [certificaat-pinning, m2m, mtls, tls, openssl, spki, sha256, fingerprint, certificaatrotatie, api-beveiliging]
wp: [B1-K1-W3, P2-K1-W2, P2-K2-W1]
related: [applicatie-openapi-swagger-specificatie-lezen, http-statuscodes-rest, reverse-proxy-load-balancing-concept, odbc-jdbc-connection-strings-beheer]
status: practice
errorcodes: []
source: OWASP Pinning Cheat Sheet | https://cheatsheetseries.owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer twee servers of services via een machine-to-machine-koppeling (M2M) gevoelige gegevens uitwisselen en standaard CA-vertrouwen niet voldoende is. Met certificaat-pinning en wederzijdse TLS (`mTLS`) beperk je exact welke sleutels of certificaten worden geaccepteerd, zodat een gekaapte of verkeerd uitgegeven CA de verbinding niet kan onderscheppen.

## Vormen van certificaatbeveiliging bij M2M

Kies de juiste methode op basis van het beheerproces en de vernieuwingsfrequentie van certificaten.

| Methode | Wat wordt gecontroleerd | Beheerlast bij vernieuwing | Toepassing |
| --- | --- | --- | --- |
| Leaf-certificaat pinnen | Exacte SHA-256-hash van het servercertificaat | Hoog (breekt bij elke certificaatvernieuwing) | Alleen bij zeer strikt gecontroleerde interne koppelingen |
| Public Key (SPKI) pinnen | SHA-256-hash van de publieke sleutel | Lager (blijft gelijk als dezelfde keypair wordt hergebruikt) | Aanbevolen vorm van pinning, altijd met back-up pin |
| Eigen CA + mTLS | Server en client tonen beide een certificaat van dezelfde interne CA | Laag en goed schaalbaar via PKI | Standaard voor enterprise M2M-koppelingen |

> [!VERIFIEER] Publieke certificaten krijgen steeds kortere geldigheidsduren en geautomatiseerde rotatie (zoals ACME). Controleer bij externe koppelingen vooraf of de leverancier sleutels roteert voordat je certificaat-pinning inschakelt.

### SPKI-pin (SHA-256) van een M2M-endpoint uitlezen

```bash safe
# Haal de SHA-256 SPKI-hash op van de publieke sleutel van het doel-endpoint
openssl s_client -connect api.partner.contoso.local:443 -servername api.partner.contoso.local </dev/null 2>/dev/null \
  | openssl x509 -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | openssl dgst -sha256 -binary \
  | openssl enc -base64
```

### mTLS-koppeling testen met clientcertificaat en pin

```bash safe
# Test een M2M-koppeling met clientcertificaat, private key, CA-bundel en pinned public key
curl --cacert /etc/ssl/certs/contoso-ca.pem \
  --cert /etc/ssl/m2m/erp-client.crt \
  --key /etc/ssl/m2m/erp-client.key \
  --pinnedpubkey "sha256//K7gNU3sdo+OL0wNhqoVWhr3g6s1xYv72ol/pe/Unols=" \
  https://api.partner.contoso.local/v1/sync/status
```

### Stappenplan voor veilige pin-rotatie zonder uitval

```text safe
1. Genereer op tijd (minimaal 30 dagen voor verloop) het nieuwe sleutelpaar of certificaat.
2. Bereken de nieuwe SPKI SHA-256-hash en voeg deze als TWEEDE pin toe aan de clientconfiguratie.
3. Rol het nieuwe certificaat uit op de server (client accepteert nu zowel oude als nieuwe pin).
4. Verifieer geslaagde M2M-transacties en verwijder daarna pas de verlopen pin.
```

## Voorbeeld

Je test vanaf integratieserver `INT-01.contoso.local` (`10.20.10.20`) de gepinde mTLS-verbinding naar `api.partner.contoso.local` (`10.20.50.8`) na het toevoegen van een nieuwe SPKI-pin:

```text output
$ openssl s_client -connect api.partner.contoso.local:443 -servername api.partner.contoso.local </dev/null 2>/dev/null \
  | openssl x509 -noout -subject -dates
subject=CN = api.partner.contoso.local
notBefore=Nov 15 00:00:00 2026 GMT
notAfter=Nov 15 23:59:59 2027 GMT

$ curl -sS --cacert /etc/ssl/certs/contoso-ca.pem \
  --cert /etc/ssl/m2m/erp-client.crt --key /etc/ssl/m2m/erp-client.key \
  --pinnedpubkey "sha256//K7gNU3sdo+OL0wNhqoVWhr3g6s1xYv72ol/pe/Unols=" \
  https://api.partner.contoso.local/v1/sync/status
{"service":"partner-sync","mtls_client":"CN=erp-client.contoso.local","status":"ok"}
```

## Veelvoorkomende fouten

- **Slechts een enkele pin configureren zonder back-up pin**: zodra een certificaat of sleutel onverwacht moet worden vervangen (bijvoorbeeld na een incident), ligt de hele M2M-koppeling stil.
- **Geen vervaldatumbewaking op clientcertificaten**: bij mTLS wordt vaak wel het servercertificaat gemonitord, maar het clientcertificaat op de verzendende applicatieserver vergeten.
- **Certificaat-pinning gebruiken op externe SaaS-API's zonder afspraak**: cloudleveranciers vernieuwen certificaten automatisch zonder vooraankondiging, wat direct leidt tot `SSL_ERROR_BAD_CERT_DOMAIN` of `curl (90) SSL: public key does not match pinned public key`.
- **Private key met te ruime bestandsrechten opslaan**: een client-key met rechten `644` is leesbaar voor andere lokale gebruikers; beperk rechten altijd tot `600` voor het service-account.

## Controle achteraf

Controleer de vervaldatum van zowel het externe servercertificaat als het lokale clientcertificaat en verifieer dat de private key correct is afgeschermd:

```bash safe
openssl x509 -in /etc/ssl/m2m/erp-client.crt -noout -subject -enddate
stat -c "%a %U:%G %n" /etc/ssl/m2m/erp-client.key
```
---
id: applicatie-legacy-migratie-strangler-fig-patroon
title: Legacy-applicaties migreren met het Strangler Fig-patroon
category: applicaties-databases
subcategory: Applicatiemigratie
description: Stapsgewijze aanpak om een verouderde applicatie gefaseerd en met minimale uitval te vervangen via een reverse proxy.
kind: procedure
platform: Linux / Windows Server
difficulty: gevorderd
tech: [Reverse Proxy, NGINX, Docker Compose, REST API]
tags: [strangler-fig, legacy-migratie, modernisering, reverse-proxy, routering, rollback, dual-run, cutover, applicatiebeheer, zero-downtime]
wp: [B1-K1-W1, P2-K1-W1, P2-K1-W3]
related: [reverse-proxy-load-balancing-concept, docker-compose-applicatiestack, iis-website-installeren-beheren, database-replicatie-ha-concept]
status: practice
errorcodes: []
source: Microsoft Azure Architecture Center - Strangler Fig Pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je een verouderde applicatie (monoliet of oud besturingssysteem) moet vervangen zonder het grote risico van een eenmalige *big bang*-overgang. Met het Strangler Fig-patroon plaats je een reverse proxy voor de bestaande applicatie en verhuis je functionaliteit route voor route naar de nieuwe omgeving, met snelle rollback-mogelijkheid per onderdeel.

## Fasen van het Strangler Fig-patroon

Een gefaseerde migratie scheidt het netwerkverkeer van de onderliggende implementatie. Gebruikers en clients blijven dezelfde URL (`https://erp.contoso.local`) benaderen terwijl de backend stap voor stap verandert.

| Fase | Actie van de beheerder | Verkeersstroom | Terugvaloptie (Rollback) |
| --- | --- | --- | --- |
| 1. Proxy plaatsen | Reverse proxy voor legacy-server zetten | 100% naar legacy (`SRV-LEG-01`) | DNS terugzetten op legacy-server |
| 2. Eerste module overzetten | Specifiek pad (`/api/facturen`) routeren naar nieuwe stack | Deel nieuw, rest legacy | Eén `location`-blok terugschakelen en proxy herladen |
| 3. Data synchroniseren | Gedeelde database of synchronisatie bewaken | Beide systemen werken op consistente data | Schrijfverkeer pauzeren en terug naar legacy-pad |
| 4. Uitfaseren | Laatste routes overzetten en legacy in read-only/uit zetten | 100% naar nieuwe stack (`APP-NEW-01`) | Backup en snapshot van legacy tijdelijk bewaren |

> [!VERIFIEER] Controleer voor de start of de legacy-applicatie sessiestatus lokaal in het geheugen opslaat of hardgecodeerde hostnamen in redirects gebruikt; dat vereist vaak extra `proxy_set_header`- of cookie-instellingen in de gekozen reverse proxy (NGINX, HAProxy, IIS ARR of Traefik).

### Voorbeeldconfiguratie van routeringslaag in NGINX

```text change
# /etc/nginx/conf.d/erp-strangler.conf
upstream legacy_erp {
    server 10.20.10.5:8080;
}

upstream modern_billing {
    server 10.20.10.30:8443;
}

server {
    listen 443 ssl;
    server_name erp.contoso.local;

    # Gemigreerde module: facturatie gaat al naar de nieuwe applicatie
    location /api/facturen/ {
        proxy_pass https://modern_billing;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        add_header X-Backend-Target "modern-billing" always;
    }

    # Alle overige routes blijven voorlopig op de legacy-applicatie draaien
    location / {
        proxy_pass http://legacy_erp;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        add_header X-Backend-Target "legacy-erp" always;
    }
}
```

### Configuratie testen en zonder downtime herladen

```bash change admin
# Syntaxis controleren voor het activeren van een nieuwe route
nginx -t

# Configuratie herladen zonder lopende verbindingen te verbreken
systemctl reload nginx
```

## Voorbeeld

Na het omzetten van `/api/facturen/` op reverse proxy `RPX-01.contoso.local` (`10.20.10.2`) controleer je met `curl` of beide paden via de verwachte backend worden afgehandeld:

```text output
$ curl -I -sS https://erp.contoso.local/api/facturen/status | grep -E "HTTP/|X-Backend-Target"
HTTP/1.1 200 OK
X-Backend-Target: modern-billing

$ curl -I -sS https://erp.contoso.local/voorraad/overzicht | grep -E "HTTP/|X-Backend-Target"
HTTP/1.1 200 OK
X-Backend-Target: legacy-erp
```

## Veelvoorkomende fouten

- **Twee systemen ongestructureerd op dezelfde tabellen laten schrijven**: zonder duidelijke eigenaar per databasetabel ontstaan conflicten en corrupte records tijdens de overgangsfase.
- **Authenticatie en sessiecookies niet op elkaar afstemmen**: gebruikers moeten anders steeds opnieuw inloggen wanneer een klik hen van een legacy-pad naar een nieuw pad stuurt.
- **De legacy-server nooit echt uitzetten**: als de laatste 5% van de functionaliteit blijft hangen, blijf je twee omgevingen onderhouden met dubbele patch- en licentiekosten.
- **Geen zichtbaarheid in welke backend antwoordt**: zonder duidelijke logging of diagnostische headers (of upstream-tags in access logs) kost foutanalyse bij hybride verkeer onnodig veel tijd.

## Controle achteraf

Controleer na elke cutover-stap de error- en access-logs van de reverse proxy op verhoogde `502`/`504`-fouten en verifieer dat de rollback-configuratie binnen enkele seconden hersteld kan worden:

```bash safe
grep -E " 50[234] " /var/log/nginx/access.log | tail -n 20
```
