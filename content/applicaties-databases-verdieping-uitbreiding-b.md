---
id: redis-basiscommando-persistentie-rdb-aof
title: Redis basiscommando's en persistentie met RDB en AOF
category: applicaties-databases
subcategory: nosql-caching
description: Beheer sleutel-waardeparen in Redis via redis-cli en configureer schijfpersistentie met RDB-snapshots en Append Only Files.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Redis, Valkey, Linux]
tags: [redis, redis-cli, caching, persistentie, rdb, aof, bgsave, ttl, nosql, in-memory, key-value, valkey]
wp: [B1-K1-W2, B1-K3-W1, P2-K2-W1]
related: [nosql-redis-mongodb-concepten, database-replicatie-ha-concept, docker-compose-applicatiestack, rabbitmq-kafka-message-queue-concepten]
status: official
errorcodes: []
source: Redis Documentation | https://redis.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentie wanneer je sessiedata, caches of wachtrijen in Redis (of de open-source fork Valkey) inspecteert met `redis-cli` en wanneer je dataverlies bij een herstart wilt voorkomen via RDB-snapshots en Append Only File (AOF) persistentie.

> [!VERIFIEER] Vanaf Redis 7.4 is de licentie gewijzigd naar RSALv2 en SSPLv1 (en in Redis 8 aanvullend AGPLv3). Veel Linux-distributies leveren daarom standaard `valkey-cli` en `/etc/valkey/valkey.conf` met identieke commando's.

## Basiscommando's en persistentiemodi

Redis bewaart alle datasets primair in het werkgeheugen (RAM). Zonder persistentie-instellingen gaat de volledige staat verloren zodra het proces stopt. In productie kies je afhankelijk van het gebruiksdoel tussen periodieke snapshots (RDB), een doorlopend transactielogboek (AOF) of een hybride combinatie.

| Onderdeel / Modus | Kenmerk | Voordeel | Nadeel |
| --- | --- | --- | --- |
| **Geen persistentie** | Alleen RAM (`save ""` en `appendonly no`) | Maximale doorvoer, geen disk-I/O | Volledig dataverlies bij herstart |
| **RDB (Snapshot)** | Punt-in-tijd dump naar `dump.rdb` | Compact bestand, snelle herstart | Dataverlies sinds laatste snapshot (minuten) |
| **AOF (Append Only)** | Logt elke schrijfoperatie (`appendfsync`) | Minimaal dataverlies (maximaal 1 seconde bij `everysec`) | Groter schijfgebruik, tragere replay zonder hybride modus |
| **RDB + AOF hybride** | AOF met RDB-preambule (`aof-use-rdb-preamble yes`) | Snelle herstart en hoge dataveiligheid | Extra schijfruimte nodig tijdens herschrijven (`BGREWRITEAOF`) |

### Dagelijks beheer met redis-cli

Gebruik in productie altijd `SCAN` in plaats van `KEYS *`, omdat `KEYS` het enkelvoudige verwerkingsproces van Redis blokkeert bij grote datasets.

```bash safe
# Verbind met lokale Redis-instantie op SRV-CACHE-01 en controleer status
redis-cli -h 10.20.10.15 -p 6379 PING
redis-cli -h 10.20.10.15 INFO memory
redis-cli -h 10.20.10.15 INFO persistence

# Sleutel instellen met vervaltijd (TTL van 3600 seconden) en uitlezen
redis-cli -h 10.20.10.15 SET sessie:gebruiker:1042 "actief" EX 3600
redis-cli -h 10.20.10.15 GET sessie:gebruiker:1042
redis-cli -h 10.20.10.15 TTL sessie:gebruiker:1042

# Veilig zoeken door sleutels zonder de server te blokkeren
redis-cli -h 10.20.10.15 --scan --pattern "sessie:*"
```

### Persistentie en geheugenlimiet configureren

Pas `/etc/redis/redis.conf` aan om zowel een geheugenplafond als hybride persistentie af te dwingen:

```text change
# Geheugenplafond en verwijderbeleid voor caching/sessies
maxmemory 2gb
maxmemory-policy allkeys-lru

# RDB-snapshots: na 300s bij minstens 10 wijzigingen, of na 60s bij 10000 wijzigingen
save 300 10
save 60 10000
dir /var/lib/redis
dbfilename dump.rdb

# AOF inschakelen met fsync per seconde en hybride RDB-preambule
appendonly yes
appendfilename "appendonly.aof"
appendfsync everysec
aof-use-rdb-preamble yes
```

Herstart de service of pas parameters dynamisch toe en start een achtergrondsnapshot:

```bash change admin
# Pas AOF direct toe in de draaiende instantie en schrijf weg naar redis.conf
redis-cli -h 10.20.10.15 CONFIG SET appendonly yes
redis-cli -h 10.20.10.15 CONFIG REWRITE

# Forceer een niet-blokkerende snapshot op de achtergrond
redis-cli -h 10.20.10.15 BGSAVE
```

## Voorbeeld

Op applicatieserver `SRV-CACHE-01` (`10.20.10.15.contoso.local`) controleert de beheerder of de laatst uitgevoerde achtergronddump en AOF-synchronisatie succesvol zijn weggeschreven.

```text output
admin@SRV-CACHE-01:~$ redis-cli -h 10.20.10.15 INFO persistence
# Persistence
loading:0
async_loading:0
current_cow_peak:4194304
rdb_changes_since_last_save:14
rdb_bgsave_in_progress:0
rdb_last_save_time:1796162410
rdb_last_bgsave_status:ok
rdb_last_bgsave_time_sec:1
aof_enabled:1
aof_rewrite_in_progress:0
aof_last_bgrewrite_status:ok
aof_last_write_status:ok
aof_current_size:58421904
```

## Veelvoorkomende fouten

- **`SAVE` uitvoeren in plaats van `BGSAVE`:** Het commando `SAVE` schrijft synchroon in de hoofdthread, waardoor alle verbonden applicaties tijdelijk geen antwoord krijgen en time-outs oplopen.
- **`KEYS *` draaien op een productieserver:** Bij miljoenen sleutels bevriest Redis secondelang. Gebruik altijd `SCAN` of `redis-cli --scan`.
- **Geen `maxmemory` en Linux `vm.overcommit_memory=1` vergeten:** Tijdens `BGSAVE` maakt Redis via `fork()` een kopie-bij-schrijven proces aan. Zonder overcommit (`sysctl vm.overcommit_memory=1`) en vrije RAM-marge mislukt de achtergronddump met een geheugenfout.
- **Onbeveiligde poort `6379` openstellen op het netwerk:** Bind Redis uitsluitend op `127.0.0.1` of een intern backend-VLAN en activeer ACL-wachtwoorden (`requirepass` of `user ... on`).

## Controle achteraf

Verifieer na configuratiewijzigingen de status van de schrijfoperaties en de geldigheid van het AOF-bestand:

```bash safe
redis-cli -h 10.20.10.15 LASTSAVE
sudo redis-check-aof /var/lib/redis/appendonlydir/appendonly.aof.1.incr.aof
sudo systemctl status redis-server --no-pager
```

---
id: rabbitmq-kafka-message-queue-concepten
title: Message brokers vergelijken met RabbitMQ en Apache Kafka
category: applicaties-databases
subcategory: messaging
description: Begrijp het verschil tussen traditionele message queues (RabbitMQ) en gedistribueerde event logs (Apache Kafka) inclusief basisbeheer.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [RabbitMQ, Apache Kafka, AMQP, Linux]
tags: [messaging, message-queue, rabbitmq, kafka, amqp, event-streaming, broker, consumer-group, dead-letter-queue, microservices, asynchroon]
wp: [B1-K1-W1, P2-K1-W1, P2-K2-W2]
related: [docker-compose-applicatiestack, nosql-redis-mongodb-concepten, database-replicatie-ha-concept, reverse-proxy-load-balancing-concept]
status: general
errorcodes: []
source: RabbitMQ & Apache Kafka Documentation | https://www.rabbitmq.com/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit overzicht om te bepalen of een applicatielandschap gebaat is bij een message broker zoals RabbitMQ of een event-streamingplatform zoals Apache Kafka, en om wachtrijen en achterstanden (consumer lag) op serverniveau te inspecteren.

> [!VERIFIEER] Vanaf Apache Kafka 4.0 draait Kafka uitsluitend in KRaft-modus en is de losse Apache ZooKeeper-afhankelijkheid volledig verwijderd. Controleer bij oudere Kafka 3.x-clusters of nog `--bootstrap-server` of oude ZooKeeper-configuraties actief zijn.

## Architectuurverschil: Smart Broker vs. Dumb Broker

Asynchrone communicatie ontkoppelt microservices zodat piekbelasting of tijdelijke uitval van één verwerkende dienst niet direct leidt tot foutmeldingen bij de eindgebruiker. Hoewel RabbitMQ en Kafka allebei berichten transporteren, verschilt hun opslag- en aflevermodel fundamenteel:

- **RabbitMQ (AMQP, Smart Broker / Dumb Consumer):** Een producer stuurt een bericht naar een *Exchange*, die het op basis van routeringsregels (*bindings* en *routing keys*) plaatst in één of meer *Queues*. Zodra een consumer het bericht verwerkt en bevestigt (`ACK`), verwijdert RabbitMQ het bericht definitief uit de wachtrij.
- **Apache Kafka (Event Log, Dumb Broker / Smart Consumer):** Producers schrijven events achteraan in gepartitioneerde *Topics* op schijf. Berichten worden **niet** verwijderd na het lezen, maar blijven bewaard volgens een retentieperiode (bijvoorbeeld 7 dagen). Elke *Consumer Group* houdt zijn eigen leespositie (*offset*) bij en kan berichten opnieuw afspelen.

| Eigenschap | RabbitMQ | Apache Kafka |
| --- | --- | --- |
| **Primair model** | Wachtrij (Queue) met directe aflevering | Gepartitioneerd append-only logboek (Topic) |
| **Levensduur bericht** | Verwijderd direct na `ACK` van consumer | Bewaard op basis van tijd of grootte (retentie) |
| **Routeringslogica** | Zeer flexibel (`direct`, `topic`, `fanout`, `headers`) | Eenvoudig op basis van topic en partitiesleutel |
| **Volgordegarantie** | Per enkele queue (lastiger bij meerdere workers) | Strikt gegarandeerd binnen één partitie |
| **Typische toepassing** | Achtergrondtaken, e-mailverzending, RPC-taken | Audit-trails, log-aggregatie, event-sourcing, telemetrie |
| **Standaardpoorten** | `5672` (AMQP), `15672` (Management UI) | `9092` (Client broker), `9093` (KRaft controller) |

### Diagnosecommando's voor beheerders

Als achterliggende verwerkers vastlopen, groeit in RabbitMQ het aantal `messages_ready` en in Kafka de `LAG` (het verschil tussen de nieuwste offset en de laatst verwerkte offset).

```bash safe
# RabbitMQ: controleer wachtrijen, onbevestigde berichten en gekoppelde consumers
sudo rabbitmqctl list_queues name messages_ready messages_unacknowledged consumers

# RabbitMQ: controleer clustergezondheid en geheugendrempels
sudo rabbitmq-diagnostics check_running
sudo rabbitmq-diagnostics status

# Apache Kafka: toon alle topics op broker SRV-MSG-01 (10.20.10.25)
/opt/kafka/bin/kafka-topics.sh --bootstrap-server 10.20.10.25:9092 --list

# Apache Kafka: inspecteer consumer lag van de groep 'order-verwerkers'
/opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server 10.20.10.25:9092 \
  --describe --group order-verwerkers
```

## Voorbeeld

Een beheerder onderzoekt op `SRV-MSG-01` (`10.20.10.25`, domein `contoso.local`) waarom bestellingen vertraagd worden verwerkt. De controle van zowel RabbitMQ als Kafka toont waar de achterstand ophoopt:

```text output
admin@SRV-MSG-01:~$ sudo rabbitmqctl list_queues name messages_ready messages_unacknowledged consumers
Timeout: 60.0 seconds ...
Listing queues for vhost / ...
name                    messages_ready  messages_unacknowledged consumers
factuur.pdf.generatie   1842            0                       0
mail.notificaties       0               2                       4

admin@SRV-MSG-01:~$ /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server 10.20.10.25:9092 --describe --group order-verwerkers
GROUP             TOPIC           PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG    CONSUMER-ID
order-verwerkers  orders.events   0          45200           45212           12     worker-1-8a9f
order-verwerkers  orders.events   1          44810           49950           5140   worker-2-3c1b
```

Uit deze uitvoer blijkt dat in RabbitMQ de wachtrij `factuur.pdf.generatie` `0` actieve consumers heeft (de worker-service ligt plat), terwijl in Kafka partitie `1` van `orders.events` een oplopende achterstand (`LAG` van `5140`) vertoont.

## Veelvoorkomende fouten

- **Geen Dead Letter Queue (DLQ) ingericht:** Een foutief geformatteerd bericht (*poison message*) faalt telkens opnieuw en wordt eindeloos teruggeplaatst in de hoofdwachtrij, waardoor gezonde berichten blokkeren.
- **Meer Kafka-consumers in één groep dan er partities zijn:** In Kafka leest binnen één consumer group maximaal één consumer van dezelfde partitie. Heb je 3 partities en 5 workers in dezelfde groep, dan staan 2 workers volledig werkloos.
- **RabbitMQ gebruiken als langdurige database:** Miljoenen ongelezen berichten in RabbitMQ verhogen het geheugen- en schijfgebruik fors en kunnen leiden tot *flow control* waarbij producers worden geblokkeerd.
- **Automatische `auto-ack` inschakelen bij kritieke taken:** Als een worker crasht halverwege de verwerking terwijl het bericht bij ontvangst al als gelezen is gemarkeerd, is de taak definitief verloren.

## Controle achteraf

Controleer na het herstarten of opschalen van de verwerkende applicatieservices of de achterstand daadwerkelijk terugloopt naar nul:

```bash safe
sudo rabbitmqctl list_queues name messages_ready consumers
/opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server 10.20.10.25:9092 --describe --group order-verwerkers
```

---
id: nginx-apache-php-fpm-wsgi-applicatieservers
title: Nginx en Apache koppelen aan PHP-FPM en Python WSGI/ASGI
category: applicaties-databases
subcategory: applicatieservers
description: Configureer en beheer de samenwerking tussen een webserver (Nginx of Apache) en achterliggende procesmanagers zoals PHP-FPM, Gunicorn en Uvicorn.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Nginx, Apache, PHP-FPM, Gunicorn, Linux]
tags: [nginx, apache, php-fpm, wsgi, asgi, gunicorn, uvicorn, fastcgi, unix-socket, 502-bad-gateway, 504-gateway-timeout, applicatieserver]
wp: [B1-K1-W2, B1-K2-W1, B1-K3-W1]
related: [reverse-proxy-load-balancing-concept, iis-website-installeren-beheren, http-statuscodes-rest, docker-compose-applicatiestack]
status: practice
errorcodes: []
source: Nginx & PHP-FPM Documentation | https://nginx.org/en/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je een dynamische PHP- of Python-webapplicatie in productie neemt op Linux en de scheiding tussen de front-end webserver (Nginx of Apache HTTP Server) en de achterliggende applicatieserver (PHP-FPM, Gunicorn of Uvicorn) configureert of fouten zoals `502 Bad Gateway` oplost.

> [!VERIFIEER] Padnamen van PHP-FPM sockets bevatten op Debian en Ubuntu het versienummer (zoals `/run/php/php8.3-fpm.sock`), terwijl RHEL en AlmaLinux standaard `/run/php-fpm/www.sock` gebruiken.

## Scheiding tussen webserver en applicatieruntime

Moderne webservers voeren dynamische code zelden nog zelf in hun eigen procesruimte uit. In plaats daarvan handelt Nginx of Apache TLS-terminatie, compressie en statische bestanden (`.css`, `.js`, afbeeldingen) razendsnel af en stuurt dynamische verzoeken door naar een gespecialiseerde procesmanager via een lokale Unix-domeinsocket of TCP-loopbackpoort.

| Taal / Stack | Protocol tussen lagen | Procesmanager / Runtime | Typische koppeling |
| --- | --- | --- | --- |
| **PHP** (Laravel, WordPress) | Binair **FastCGI** (`fastcgi_pass` / `proxy_fcgi`) | `php-fpm` | `/run/php/php8.3-fpm.sock` of `127.0.0.1:9000` |
| **Python synchroon** (Django, Flask) | **HTTP/1.1** naar WSGI-server (`proxy_pass`) | `gunicorn` of `uWSGI` | `/run/gunicorn/app.sock` of `127.0.0.1:8000` |
| **Python asynchroon** (FastAPI) | **HTTP/1.1** + WebSocket naar ASGI | `gunicorn` met `UvicornWorker` of `uvicorn` | `/run/uvicorn/api.sock` of `127.0.0.1:8001` |

### Stap 1: PHP-FPM workerpool afstemmen

Bepaal in `/etc/php/8.3/fpm/pool.d/www.conf` hoeveel gelijktijdige PHP-processen mogen draaien en wie eigenaar is van het Unix-socketbestand:

```ini change
[www]
user = www-data
group = www-data
listen = /run/php/php8.3-fpm.sock
listen.owner = www-data
listen.group = www-data
listen.mode = 0660

pm = dynamic
pm.max_children = 30
pm.start_servers = 5
pm.min_spare_servers = 5
pm.max_spare_servers = 15
pm.max_requests = 500
```

### Stap 2: Nginx koppelen aan PHP-FPM en Python Gunicorn

In `/etc/nginx/sites-available/portaal.contoso.local` combineer je statische bestandsafhandeling met FastCGI of een HTTP-reverse-proxy naar een lokale socket:

```nginx change
server {
    listen 80;
    server_name portaal.contoso.local;
    root /var/www/portaal/public;
    index index.php;

    # PHP-applicatie via FastCGI Unix-socket
    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.3-fpm.sock;
        fastcgi_read_timeout 60s;
    }

    # Python API (Gunicorn/WSGI) onder subpad /api/
    location /api/ {
        proxy_pass http://unix:/run/gunicorn/api.sock;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Op Apache HTTP Server gebruik je voor dezelfde FastCGI-koppeling de modules `proxy` en `proxy_fcgi` (`sudo a2enmod proxy proxy_fcgi`) met `SetHandler "proxy:unix:/run/php/php8.3-fpm.sock|fcgi://localhost"`.

```bash change admin
# Test configuratiesyntaxis vóór het herladen van de services
sudo php-fpm8.3 -t
sudo nginx -t
sudo systemctl reload php8.3-fpm nginx
```

## Voorbeeld

Op webserver `SRV-WEB-02` (`10.20.10.22`) krijgen gebruikers een `502 Bad Gateway` te zien. De beheerder inspecteert de Nginx-errorlog en de PHP-FPM socketrechten:

```text output
admin@SRV-WEB-02:~$ sudo tail -n 3 /var/log/nginx/error.log
2026/12/01 14:18:09 [crit] 1942#1942: *884 connect() to unix:/run/php/php8.3-fpm.sock failed (13: Permission denied) while connecting to upstream, client: 10.20.50.14, server: portaal.contoso.local, request: "GET /index.php HTTP/1.1", upstream: "fastcgi://unix:/run/php/php8.3-fpm.sock:"

admin@SRV-WEB-02:~$ ls -l /run/php/php8.3-fpm.sock
srw-rw---- 1 appuser appgroup 0 Dec  1 14:15 /run/php/php8.3-fpm.sock
```

De oorzaak is direct zichtbaar: Nginx draait onder gebruiker `www-data`, maar het socketbestand is alleen lees- en schrijfbaar voor `appuser:appgroup`. Door `listen.owner = www-data` en `listen.group = www-data` in de poolconfiguratie te zetten (of `www-data` lid te maken van `appgroup`) is de koppeling hersteld.

## Veelvoorkomende fouten

- **`proxy_pass` gebruiken voor PHP-FPM:** PHP-FPM spreekt het binaire FastCGI-protocol en géén HTTP. Gebruik in Nginx altijd `fastcgi_pass` voor PHP-FPM en `proxy_pass` voor Python WSGI/ASGI-servers zoals Gunicorn en Uvicorn.
- **`pm.max_children` te hoog instellen:** Als elk PHP-proces gemiddeld `80 MB` RAM gebruikt en `pm.max_children` staat op `100` op een server met `4 GB` RAM, grijpt de Linux OOM-killer in bij piekverkeer (`server reached pm.max_children`).
- **`504 Gateway Timeout` bij zware rapportages:** De applicatieserver rekent nog door, maar `fastcgi_read_timeout` of `proxy_read_timeout` (standaard vaak `60s`) breekt de verbinding voortijdig af. Verplaats langdurige taken bij voorkeur naar een message queue.

## Controle achteraf

Controleer of de sockets bestaan, de juiste permissies hebben en een HTTP `200 OK` teruggeven:

```bash safe
ls -l /run/php/php8.3-fpm.sock
sudo systemctl is-active nginx php8.3-fpm
curl -I -H "Host: portaal.contoso.local" http://127.0.0.1/
```

---
id: oauth2-oidc-jwt-authenticatie-applicaties
title: Moderne applicatie-authenticatie met OAuth 2.0, OIDC en JWT
category: applicaties-databases
subcategory: authenticatie
description: Doorgrond hoe moderne webapplicaties en API's authenticatie en autorisatie afhandelen met OAuth 2.0 flows, OpenID Connect en JSON Web Tokens.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [OAuth 2.0, OpenID Connect, JWT, REST API]
tags: [oauth2, oidc, openid-connect, jwt, json-web-token, pkce, access-token, refresh-token, id-token, jwks, bearer, sso, authenticatie, autorisatie]
wp: [B1-K1-W2, P2-K1-W3, P2-K2-W2]
related: [http-statuscodes-rest, reverse-proxy-load-balancing-concept, nginx-apache-php-fpm-wsgi-applicatieservers, iis-website-installeren-beheren]
status: official
errorcodes: []
source: IETF OAuth 2.0 & OpenID Foundation | https://openid.net/specs/openid-connect-core-1_0.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit referentieartikel bij het koppelen van webapplicaties of API's aan een Identity Provider (zoals Microsoft Entra ID, Keycloak of AD FS) en bij het oplossen van inlog- en autorisatiefouten zoals `401 Unauthorized` en `403 Forbidden` rondom tokens.

> [!VERIFIEER] In OAuth 2.1 (en actuele beveiligingsrichtlijnen voor Entra ID en Keycloak) zijn de oude *Implicit Grant* en *Resource Owner Password Credentials (ROPC)* flows uitgefaseerd. Gebruik voor gebruikerslogins altijd de *Authorization Code Flow met PKCE*.

## Scheiding tussen OAuth 2.0, OpenID Connect en JWT

In de praktijk worden deze drie standaarden vaak in één adem genoemd, maar elk vervult een specifieke rol:

- **OAuth 2.0 (Autorisatieframework):** Regelt gedelegeerde toegang tot bronnen (API's) zonder dat de applicatie het wachtwoord van de gebruiker ziet. Het resultaat is een *Access Token*.
- **OpenID Connect / OIDC (Authenticatielaag bovenop OAuth 2.0):** Voegt identiteitsverificatie toe via de scope `openid`. De applicatie ontvangt naast het Access Token een *ID Token* waarmee vaststaat **wie** is ingelogd.
- **JWT / JSON Web Token (Tokenformaat, RFC 7519):** Een compact, digitaal ondertekend JSON-object bestaande uit drie Base64URL-gecodeerde delen gescheiden door punten: `Header.Payload.Signature`. Let op: een standaard JWT (JWS) is **ondertekend, niet versleuteld** — iedereen die het token onderschept kan de inhoud decoderen.

| Tokentype / Flow | Bestemd voor | Typische geldigheid | Doel in de architectuur |
| --- | --- | --- | --- |
| **ID Token** | De inloggende client-applicatie | 5 tot 60 minuten | Bewijst identiteit van gebruiker (`sub`, `name`, `email`) |
| **Access Token** | De achterliggende Resource API | 5 tot 60 minuten | Geeft toestemming voor API-acties (`aud`, `scope`, `scp`, `roles`) |
| **Refresh Token** | Alleen tussen Client en Identity Provider | Uren tot dagen (met rotatie) | Vernieuwt verlopen Access Tokens zonder opnieuw inloggen |
| **Client Credentials Flow** | Service-naar-service (daemon/script) | Kortlopend Access Token | Machine-naar-machine API-toegang zonder eindgebruiker |

### Opbouw en validatie van een JWT

Wanneer een API een verzoek ontvangt met de HTTP-header `Authorization: Bearer eyJhbGci...`, controleert de API-server lokaal de handtekening via de publieke sleutels van de Identity Provider (opgehaald via het `jwks_uri` endpoint uit `/.well-known/openid-configuration`).

```bash safe
# Controleer het OIDC Discovery-document van een lokale Keycloak/IdP op auth.contoso.local
curl -s https://auth.contoso.local/realms/intern/.well-known/openid-configuration | jq '{issuer, token_endpoint, jwks_uri}'

# Roep een beveiligde API aan op api.contoso.local met een Bearer access token
curl -i -H "Authorization: Bearer $ACCESS_TOKEN" https://api.contoso.local/v1/facturen
```

Een gedecodeerde JWT-payload bevat standaard *claims* die de API **allemaal** moet valideren:

```json safe
{
  "iss": "https://auth.contoso.local/realms/intern",
  "sub": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "aud": "api://facturatie-backend",
  "exp": 1796166000,
  "iat": 1796162400,
  "scp": "facturen.lezen facturen.schrijven"
}
```

## Voorbeeld

Een webportaal op `SRV-APP-04` krijgt bij aanroepen naar `https://api.contoso.local/v1/facturen` plotseling `HTTP/1.1 401 Unauthorized` terug. De beheerder inspecteert de foutmelding in de `WWW-Authenticate`-header en controleert de systeemtijd en audience-claim:

```text output
admin@SRV-APP-04:~$ curl -i -s -H "Authorization: Bearer $ACCESS_TOKEN" https://api.contoso.local/v1/facturen | head -n 5
HTTP/1.1 401 Unauthorized
Date: Tue, 01 Dec 2026 22:14:12 GMT
WWW-Authenticate: Bearer error="invalid_token", error_description="The audience 'api://portaal-frontend' is invalid"
Content-Length: 0
```

Uit de header blijkt direct de fout: de frontend stuurt een token mee dat bedoeld is voor zichzelf (`aud: api://portaal-frontend`) of stuurt per ongeluk het *ID Token* op in plaats van een *Access Token* dat specifiek is aangevraagd voor `api://facturatie-backend`.

## Veelvoorkomende fouten

- **ID Token gebruiken als API Access Token:** Een ID Token is uitsluitend bedoeld om de sessie bij de client vast te stellen. API's moeten controleren of de `aud` (audience) claim exact overeenkomt met hun eigen API-identifier.
- **Klokafwijking (Clock Skew) tussen servers:** Als NTP niet synchroon loopt op `SRV-APP-04`, ligt het tijdstip `iat` / `nbf` in de toekomst of lijkt `exp` al verstreken, waardoor geldige tokens direct met `401` worden geweigerd.
- **Gevoelige data in een JWT plaatsen of tokens in `localStorage` bewaren:** Omdat een JWT simpelweg Base64URL-gecodeerd is, mag er nooit een wachtwoord of geheim in staan. In browsers vergroot opslag in `localStorage` bovendien het risico bij XSS-kwetsbaarheden; gebruik bij voorkeur een Backend-for-Frontend (BFF) met `HttpOnly`, `Secure` en `SameSite` sessiecookies.
- **`redirect_uri` te ruim configureren met wildcards:** Een onnauwkeurige callback-URL in de Identity Provider maakt het mogelijk om autorisatiecodes af te vangen naar ongeautoriseerde subdomeinen.

## Controle achteraf

Verifieer bij integraties dat NTP synchroon staat, het OIDC-discovery endpoint bereikbaar is en een API-aanroep zonder geldig token netjes `401` geeft en mét juiste scope `200 OK`:

```bash safe
timedatectl status
curl -s -o /dev/null -w "%{http_code}\n" https://api.contoso.local/v1/facturen
```

---
id: jvm-dotnet-applicatie-geheugen-troubleshooting
title: Geheugenbeheer en troubleshooting voor Java (JVM) en .NET-applicaties
category: applicaties-databases
subcategory: runtime-beheer
description: Analyseer en verhelp geheugenlekken, Garbage Collection-pauzes en OutOfMemory-crashes bij Java (JVM) en .NET-serverapplicaties.
kind: troubleshooting
platform: Linux / Windows Server 2022/2025
difficulty: gevorderd
tech: [Java JVM, OpenJDK, .NET, Linux, Windows Server]
tags: [jvm, dotnet, geheugenlek, memory-leak, outofmemoryerror, garbage-collection, heap-dump, jcmd, dotnet-counters, dotnet-gcdump, xmx, xms, troubleshooting]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W2]
related: [docker-compose-applicatiestack, iis-website-installeren-beheren, nginx-apache-php-fpm-wsgi-applicatieservers, odbc-jdbc-connection-strings-beheer]
status: practice
errorcodes: []
source: OpenJDK & Microsoft .NET Diagnostics Documentation | https://learn.microsoft.com/en-us/dotnet/core/diagnostics/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding wanneer een bedrijfsapplicatie op Java (OpenJDK / Spring Boot / Tomcat) of .NET (ASP.NET Core / Worker Service) steeds trager reageert, hoge CPU-pieken door Garbage Collection veroorzaakt of crasht met `java.lang.OutOfMemoryError` of `System.OutOfMemoryException`.

> [!VERIFIEER] In moderne versies (OpenJDK 17/21 en .NET 8/9) detecteert de runtime automatisch Linux cgroup-limieten in containers (`UseContainerSupport` in JVM en `DOTNET_GCHeapHardLimit` in .NET). Controleer bij oudere runtimes of expliciete limieten nodig zijn.

## Geheugenopbouw in Managed Runtimes

Zowel de Java Virtual Machine (JVM) als de .NET Common Language Runtime (CLR) gebruiken automatische **Garbage Collection (GC)**. Een *managed* applicatie verbruikt op besturingssysteemniveau altijd **meer** RAM dan alleen de object-heap: tel bovenop de heap nog zo'n 20% tot 30% voor JIT-gecompileerde code, metadata/klassen, thread-stacks en native buffers.

| Geheugengebied | Java (JVM) | .NET (CLR) | Symptoom bij uitputting |
| --- | --- | --- | --- |
| **Managed Heap** | `-Xms` (start) en `-Xmx` (maximaal) | Dynamisch tot container- of OS-limiet (`Server GC`) | `OutOfMemoryError: Java heap space` of `OutOfMemoryException` |
| **Klassen / Metadata** | `Metaspace` (`-XX:MaxMetaspaceSize`) | Loader Heap / Assembly-metadata | `OutOfMemoryError: Metaspace` |
| **Thread Stacks** | Per thread (`-Xss`, standaard vaak `1 MB`) | Per thread (standaard circa `1 MB` op 64-bit) | `OutOfMemoryError: unable to create native thread` |
| **OS / Container limiet** | Proces-RSS overschrijdt RAM/cgroup | Proces Working Set overschrijdt RAM/cgroup | Proces direct gedood door Linux **OOM-killer** (`exit code 137`) |

### Stap 1: JVM configureren en live diagnosticeren met jcmd

Stel voor voorspelbare Java-servers een heap-limiet in die ruimte overlaat voor het besturingssysteem en laat bij een geheugencrash automatisch een heap-dump schrijven:

```bash change admin
# Voorbeeld JVM-opstartvlaggen in systemd unit of omgevingsvariabele JAVA_TOOL_OPTIONS
JAVA_TOOL_OPTIONS="-Xms2g -Xmx2g -XX:+UseG1GC -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/var/log/app/heapdump.hprof"
```

Gebruik `jcmd` (onderdeel van het JDK-pakket, draai onder dezelfde servicegebruiker als het Java-proces) om zonder herstart het geheugen te inspecteren:

```bash safe
# Zoek actieve Java-processen en hun PID
jcmd -l

# Bekijk heap-samenvatting en GC-statistieken voor PID 4120
sudo -u appuser jcmd 4120 GC.heap_info
sudo -u appuser jcmd 4120 VM.native_memory summary

# Maak handmatig een live heap-dump voor analyse in Eclipse MAT (let op: korte pauze!)
sudo -u appuser jcmd 4120 GC.heap_dump /var/tmp/srv-app-4120.hprof
```

### Stap 2: .NET live diagnosticeren met dotnet-counters en dotnet-gcdump

Op zowel Windows Server als Linux gebruik je de officiële diagnostische CLI-tools van .NET zonder de applicatie te stoppen:

```powershell safe
# Toon actieve .NET-processen op Windows Server SRV-DOTNET-01
dotnet-counters ps

# Volg live GC-heapgrootte, CPU en generatie-collecties (Gen 0/1/2 en LOH) voor PID 6840
dotnet-counters monitor --process-id 6840 --counters System.Runtime

# Maak een lichtgewicht GC-dump voor analyse in Visual Studio of PerfView
dotnet-gcdump collect --process-id 6840 --output C:\Temp\orderapi-6840.gcdump
```

## Voorbeeld

Op applicatieserver `SRV-JAVA-03` (`10.20.10.33.contoso.local`) klaagt monitoring over trage responstijden van de voorraadservice (PID `4120`). De beheerder bekijkt de heap-bezetting en systeemlogs:

```text output
admin@SRV-JAVA-03:~$ sudo -u appuser jcmd 4120 GC.heap_info
4120:
 garbage-first heap   total 2097152K, used 2041856K [0x0000000780000000, 0x0000000800000000)
  region size 1024K, 12 young (12288K), 0 survivors (0K)
 Metaspace       used 84210K, committed 86528K, reserved 1114112K

admin@SRV-JAVA-03:~$ journalctl -u voorraad-api -n 2 --no-pager
Dec 01 21:58:41 SRV-JAVA-03 java[4120]: java.lang.OutOfMemoryError: Java heap space
Dec 01 21:58:42 SRV-JAVA-03 java[4120]: Dumping heap to /var/log/app/heapdump.hprof ...
```

De G1-heap zit voor bijna 98% vol (`2041856K` van `2097152K`), zelfs direct na Garbage Collection. Dit wijst niet op normaal tijdelijk verbruik, maar op een geheugenlek (bijvoorbeeld een onbegrensde in-memory lijst of een grote SQL-resultset zonder paginering) dat via `heapdump.hprof` tot op de verantwoordelijke klasse te herleiden is.

## Veelvoorkomende fouten

- **`-Xmx` gelijkstellen aan 100% van het VM- of containergeheugen:** Zet op een container of VM met `4 GB` RAM nooit `-Xmx4g`. Houd maximaal 70% tot 75% aan (of `-XX:MaxRAMPercentage=75.0`), anders doodt de Linux OOM-killer het proces voordat Java zelf netjes een `OutOfMemoryError` kan loggen.
- **Alleen een JRE installeren zonder diagnostische hulpmiddelen:** Op productieservers met een kaal JRE-image ontbreekt vaak `jcmd`. Zorg dat passende diagnostische tools beschikbaar zijn of activeer ten minste `-XX:+HeapDumpOnOutOfMemoryError`.
- **Volledige dumps maken op een volle systeemschijf:** Een heap-dump van een `8 GB` proces kan op schijf ook `8 GB` innemen. Schrijf dumps altijd naar een aparte partitie met voldoende vrije ruimte.
- **Statische caches en niet-gesloten `IDisposable` / databaseconnecties:** In zowel Java als .NET kunnen objecten in `static` collecties nooit door de Garbage Collector worden opgeruimd, waardoor Gen 2 / Old Generation langzaam volloopt.

## Controle achteraf

Controleer na een configuratie- of codefix of het geheugengebruik na elke GC-cyclus terugvalt naar een stabiele basislijn (zaagtandpatroon in plaats van een blijvend stijgende lijn):

```bash safe
# Controleer of er geen recente OOM-kills in de Linux kernelbuffer staan
sudo dmesg -T | grep -i -E "killed process|out of memory" || echo "Geen kernel OOM-events gevonden"
sudo -u appuser jcmd 4120 GC.heap_info
```
