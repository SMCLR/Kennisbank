---
id: appdb-nginx-upstream-health-keepalive
title: Nginx upstream load balancing, keepalive-pools en passieve health checks configureren
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je in Nginx een upstream-pool configureert met load balancing, persistente keepalive-verbindingen en passieve health checks voor hoge beschikbaarheid.
kind: procedure
platform: Linux / Nginx
difficulty: gemiddeld
tech: [Nginx, HTTP/1.1, Load Balancing, Reverse Proxy]
tags: [nginx, upstream, load-balancing, keepalive, health-checks, max_fails, fail_timeout, least_conn, reverse-proxy]
wp: [P2-K1-W3, B1-K3-W1]
related: [reverse-proxy-load-balancing-concept, applicatie-reverse-proxy-x-forwarded-for-headers, appdb-nginx-proxy-cache-microcaching]
status: practice
errorcodes: []
source: Nginx Documentation | https://nginx.org/en/docs/http/ngx_http_upstream_module.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een goed ingericht `upstream`-blok in Nginx verdeel je inkomend verkeer gelijkmatig over meerdere applicatieservers, schakel je falende nodes automatisch tijdelijk uit en voorkom je overbodige TCP- en TLS-handshakes door verbindingen te hergebruiken via keepalive-pools.

## Werking en kernbegrippen

Standaard opent Nginx voor elk doorgestuurd verzoek een nieuwe TCP-verbinding naar de backend en sluit deze direct weer af via `Connection: close` over HTTP/1.0. Bij veel gelijktijdige verzoeken leidt dat tot poortuitputting (`TIME_WAIT`) en hogere latentie. Door `keepalive` in het `upstream`-blok te combineren met `proxy_http_version 1.1` en een lege `Connection`-header blijven idle verbindingen open in een pool per Nginx-worker.

Nginx Open Source ondersteunt standaard passieve health checks. Wanneer een backend binnen `fail_timeout` een bepaald aantal keer (`max_fails`) een verbindingsfout of time-out geeft, markeert Nginx deze server tijdelijk als onbeschikbaar en stuurt verzoeken door naar de overige nodes.

| Richtlijn | Context | Functie en richtwaarde |
| --- | --- | --- |
| `least_conn` | `upstream` | Stuurt nieuwe verzoeken naar de backend met de minste actieve verbindingen |
| `max_fails` | `server` | Aantal mislukte pogingen voordat een node uit rotatie gaat (bijv. `3`) |
| `fail_timeout` | `server` | Tijdvenster voor `max_fails` en duur van de quarantaine (bijv. `30s`) |
| `backup` | `server` | Wordt pas gebruikt als alle primaire upstream-servers onbeschikbaar zijn |
| `keepalive` | `upstream` | Aantal idle keepalive-verbindingen per worker-proces (bijv. `32`) |
| `keepalive_requests` | `upstream` | Maximaal aantal verzoeken over één keepalive-verbinding (standaard `1000`) |
| `proxy_next_upstream` | `location` | Bepaalt bij welke fouten Nginx het verzoek op een volgende node herprobeert |

## Configuratie en commando's

Plaats het `upstream`-blok en de bijbehorende `server`-configuratie in `/etc/nginx/conf.d/app-upstream.conf`. Let op dat je `proxy_http_version 1.1` en `proxy_set_header Connection ""` instelt, anders blijft de keepalive-pool onbenut.

```nginx change
upstream app_backend {
    least_conn;

    server 10.0.1.11:8080 max_fails=3 fail_timeout=30s;
    server 10.0.1.12:8080 max_fails=3 fail_timeout=30s;
    server 10.0.1.13:8080 backup;

    keepalive 32;
    keepalive_requests 1000;
    keepalive_timeout 60s;
}

server {
    listen 80;
    server_name app.example.org;

    location / {
        proxy_pass http://app_backend;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_connect_timeout 3s;
        proxy_read_timeout 30s;
        proxy_next_upstream error timeout http_502 http_503 http_504;
        proxy_next_upstream_tries 2;
    }
}
```

Test de configuratie op syntaxfouten en herlaad Nginx zonder actieve verbindingen te verbreken.

```bash change
sudo nginx -t
sudo systemctl reload nginx
```

## Voorbeeld

Wanneer `10.0.1.11` drie keer achter elkaar niet op tijd reageert, schrijft Nginx een melding naar de error log en stuurt het verkeer automatisch naar `10.0.1.12`.

```text output
2026/12/09 14:12:04 [error] 2418#2418: *9041 upstream timed out (110: Connection timed out) while connecting to upstream, client: 203.0.113.24, server: app.example.org, request: "GET /api/status HTTP/1.1", upstream: "http://10.0.1.11:8080/api/status", host: "app.example.org"
2026/12/09 14:12:04 [warn] 2418#2418: *9041 upstream server temporarily disabled while connecting to upstream, client: 203.0.113.24, server: app.example.org, request: "GET /api/status HTTP/1.1", upstream: "http://10.0.1.11:8080/api/status", host: "app.example.org"
```

## Veelvoorkomende fouten

- `keepalive` instellen in `upstream` maar `proxy_http_version 1.1` of `proxy_set_header Connection ""` vergeten, waardoor Nginx alsnog elke verbinding direct sluit.
- `keepalive` hoger instellen dan de maximale verbindingslimiet van de backend (vermenigvuldigd met het aantal Nginx `worker_processes`), wat backend-threads uitput.
- `non_idempotent` toevoegen aan `proxy_next_upstream`, waardoor `POST`-verzoeken bij een time-out dubbel worden uitgevoerd op een tweede backend.
- `keepalive_timeout` in Nginx langer instellen dan de idle-timeout op de backend, wat leidt tot `502 Bad Gateway`-fouten door half-gesloten sockets.

## Controle achteraf

Controleer met `ss` of verbindingen naar poort `8080` in status `ESTAB` blijven hangen in plaats van massaal in `TIME-WAIT` te komen, en bekijk de upstream-tijden in de access log.

```bash safe
ss -tan | grep ':8080'
sudo tail -n 20 /var/log/nginx/error.log
```

---
id: appdb-nginx-proxy-cache-microcaching
title: Nginx proxy_cache en microcaching inrichten voor dynamische webapplicaties en API's
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je Nginx proxy_cache en kortstondige microcaching configureert om backend-belasting drastisch te verlagen zonder verouderde of privégegevens te serveren.
kind: procedure
platform: Linux / Nginx
difficulty: gevorderd
tech: [Nginx, HTTP Caching, Reverse Proxy]
tags: [nginx, proxy_cache, microcaching, cache-stampede, proxy_cache_lock, stale-while-revalidate, performance, api]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-http-caching-etag-cache-control, appdb-nginx-upstream-health-keepalive, appdb-varnish-vcl-http-accelerator]
status: practice
errorcodes: []
source: Nginx Documentation | https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_cache | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `proxy_cache` en microcaching (een geldigheidsduur van 1 tot 10 seconden) vangt Nginx verkeerspieken op voor dynamische pagina's en publieke API-endpoints. Zelfs een cache-TTL van 5 seconden kan duizenden verzoeken per seconde terugbrengen tot één backend-aanroep per 5 seconden.

## Werking en kernbegrippen

Nginx slaat gecachete antwoorden op schijf op en bewaart de bijbehorende metadata (zoals cache-sleutels en vervaltijden) in een gedeeld geheugensegment (`keys_zone`). Bij microcaching is bescherming tegen een cache stampede (thundering herd) cruciaal: wanneer een populair object verloopt, mag slechts één verzoek de backend raadplegen terwijl andere verzoeken even wachten (`proxy_cache_lock`) of tijdelijk het net verlopen antwoord ontvangen (`proxy_cache_use_stale updating`).

Persoonlijke of geauthenticeerde verzoeken mogen nooit gedeeld uit de cache komen. Daarom sla je de cache over zodra een `Authorization`-header of sessiecookie aanwezig is.

| Richtlijn | Functie | Aanbevolen waarde bij microcaching |
| --- | --- | --- |
| `proxy_cache_path` | Definieert map, geheugenzone en maximale grootte op schijf | `levels=1:2 keys_zone=api_cache:20m max_size=1g inactive=10m` |
| `proxy_cache_valid` | Standaard TTL per HTTP-statuscode als de backend geen header stuurt | `200 302 5s; 404 1m;` |
| `proxy_cache_lock` | Laat slechts één verzoek tegelijk een nieuw cache-item opbouwen | `on` |
| `proxy_cache_use_stale` | Serveert een verlopen item bij fouten of tijdens verversen | `error timeout updating http_500 http_502 http_503 http_504` |
| `proxy_cache_background_update` | Ververst een verlopen item op de achtergrond terwijl de klant direct antwoord krijgt | `on` |
| `proxy_cache_bypass` / `proxy_no_cache` | Omzeilt cache-lezen en -schrijven bij specifieke condities | `$http_authorization $cookie_sessionid` |

## Configuratie en commando's

Maak eerst de cachemap aan met de juiste eigenaar (meestal `www-data` op Debian/Ubuntu of `nginx` op RHEL-systemen).

```bash change
sudo mkdir -p /var/cache/nginx/api
sudo chown -R www-data:www-data /var/cache/nginx/api
```

Definieer daarna de cachezone in de `http`-context (bijvoorbeeld in `/etc/nginx/conf.d/proxy-cache.conf`) en activeer deze in de gewenste `location`.

```nginx change
proxy_cache_path /var/cache/nginx/api
    levels=1:2
    keys_zone=api_cache:20m
    max_size=1g
    inactive=10m
    use_temp_path=off;

server {
    listen 80;
    server_name api.example.org;

    location /v1/catalog/ {
        proxy_pass http://app_backend;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;

        proxy_cache api_cache;
        proxy_cache_key "$scheme$request_method$host$request_uri";
        proxy_cache_valid 200 302 5s;
        proxy_cache_valid 404 30s;

        proxy_cache_lock on;
        proxy_cache_lock_timeout 3s;
        proxy_cache_use_stale error timeout updating http_500 http_502 http_503 http_504;
        proxy_cache_background_update on;

        proxy_cache_bypass $http_authorization $cookie_sessionid;
        proxy_no_cache $http_authorization $cookie_sessionid;

        add_header X-Cache-Status $upstream_cache_status always;
    }
}
```

Valideer en herlaad Nginx.

```bash change
sudo nginx -t
sudo systemctl reload nginx
```

## Voorbeeld

Bij twee snelle `curl`-verzoeken op hetzelfde publieke endpoint zie je via de `X-Cache-Status`-header dat het eerste verzoek een `MISS` is en het tweede een `HIT`.

```text output
$ curl -sI http://api.example.org/v1/catalog/items | grep -iE 'HTTP/|X-Cache-Status|Cache-Control'
HTTP/1.1 200 OK
Cache-Control: public, max-age=5
X-Cache-Status: MISS

$ curl -sI http://api.example.org/v1/catalog/items | grep -iE 'HTTP/|X-Cache-Status|Cache-Control'
HTTP/1.1 200 OK
Cache-Control: public, max-age=5
X-Cache-Status: HIT
```

## Veelvoorkomende fouten

- De backend stuurt `Set-Cookie` of `Cache-Control: private, no-store` mee, waardoor Nginx het antwoord standaard nooit cached (status blijft `MISS`).
- Vergeten om `$http_authorization` of sessiecookies uit te sluiten via `proxy_cache_bypass` en `proxy_no_cache`, waardoor persoonlijke antwoorden per ongeluk aan andere gebruikers worden geserveerd.
- `use_temp_path=off` weglaten, waardoor Nginx tijdelijke bestanden eerst naar `/tmp` schrijft en daarna extra schijf-I/O veroorzaakt bij het verplaatsen tussen bestandssystemen.
- `keys_zone` te klein dimensioneren (1 MB biedt ruimte voor circa 8.000 cache-sleutels), waardoor actieve items voortijdig uit de cache worden gegooid.

## Controle achteraf

Test zowel een publiek verzoek als een verzoek met `Authorization`-header en controleer of de cachemap daadwerkelijk gevuld wordt.

```bash safe
curl -sI -H "Authorization: Bearer <voorbeeld-token>" http://api.example.org/v1/catalog/items | grep -i X-Cache-Status
sudo du -sh /var/cache/nginx/api
```

---
id: appdb-caddy-automatisch-https-reverse-proxy
title: Caddy webserver inrichten als reverse proxy met automatisch Let's Encrypt HTTPS en Caddyfile
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je Caddy configureert als reverse proxy met volledig geautomatiseerd HTTPS via Let's Encrypt, load balancing en compacte Caddyfile-syntax.
kind: procedure
platform: Linux / Caddy
difficulty: beginner
tech: [Caddy, Caddyfile, Let's Encrypt, TLS, Reverse Proxy]
tags: [caddy, caddyfile, lets-encrypt, acme, https, tls, reverse-proxy, load-balancing]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-tls-termination-end-to-end-tls, reverse-proxy-load-balancing-concept, applicatie-reverse-proxy-x-forwarded-for-headers]
status: practice
errorcodes: []
source: Caddy Documentation | https://caddyserver.com/docs/caddyfile/directives/reverse_proxy | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Caddy zet je in enkele regels een productieklare reverse proxy op die automatisch TLS-certificaten aanvraagt en vernieuwt via Let's Encrypt (of ZeroSSL), HTTP naar HTTPS doorstuurt en moderne protocollen zoals HTTP/2 en HTTP/3 direct inschakelt.

## Werking en kernbegrippen

Zodra je in de `Caddyfile` een publieke domeinnaam opneemt, activeert Caddy automatisch HTTPS op poort 443 en een permanente redirect vanaf poort 80. Caddy voert zelfstandig ACME HTTP-01 of TLS-ALPN-01 challenges uit, slaat certificaten veilig op in `/var/lib/caddy/.local/share/caddy` en vernieuwt ze ruim voor de vervaldatum.

De richtlijn `reverse_proxy` stuurt standaard de juiste `X-Forwarded-For`, `X-Forwarded-Proto` en `X-Forwarded-Host`-headers mee en ondersteunt WebSockets zonder extra configuratie.

| Richtlijn / optie | Context | Functie |
| --- | --- | --- |
| `email` | Globaal blok `{ ... }` | Contactadres voor ACME-account en certificaatmeldingen |
| `encode zstd gzip` | Site-blok | Comprimeert tekstgebaseerde antwoorden automatisch |
| `reverse_proxy` | Site-blok | Stuurt verkeer door naar een of meerdere backends |
| `lb_policy` | `reverse_proxy` | Algoritme voor verkeersverdeling (`round_robin`, `least_conn`, `ip_hash`) |
| `health_uri` | `reverse_proxy` | Pad voor actieve HTTP health checks (bijv. `/healthz`) |
| `header` | Site-blok | Voegt beveiligingsheaders zoals HSTS en `X-Content-Type-Options` toe |

## Configuratie en commando's

Schrijf de configuratie naar `/etc/caddy/Caddyfile`. Zorg vooraf dat het DNS A/AAAA-record van `app.example.org` naar de server wijst en poorten 80 en 443 bereikbaar zijn vanaf het internet.

```caddyfile change
{
    email beheer@example.org
}

app.example.org {
    encode zstd gzip

    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        X-Content-Type-Options "nosniff"
        Referrer-Policy "strict-origin-when-cross-origin"
        -Server
    }

    reverse_proxy 10.0.1.11:8080 10.0.1.12:8080 {
        lb_policy least_conn
        health_uri /healthz
        health_interval 15s
        health_timeout 5s
    }

    log {
        output file /var/log/caddy/app-access.log {
            roll_size 50mb
            roll_keep 5
        }
    }
}
```

Formatteer de `Caddyfile`, valideer de syntax en laad de configuratie zonder downtime via de Caddy-CLI of systemd.

```bash change
sudo caddy fmt --overwrite /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

## Voorbeeld

Tijdens het valideren en herladen controleert Caddy de configuratie en meldt eventuele aanpassingen of certificaatactiviteit in het systeemlogboek.

```text output
$ sudo caddy validate --config /etc/caddy/Caddyfile
2026/12/09 15:02:11.104 INFO    using config from file  {"file": "/etc/caddy/Caddyfile"}
2026/12/09 15:02:11.107 INFO    adapted config to JSON  {"adapter": "caddyfile"}
2026/12/09 15:02:11.110 INFO    http.auto_https server is listening only on the HTTPS port but has no TLS connection policies; adding one to enable TLS {"server_name": "srv0", "https_port": 443}
2026/12/09 15:02:11.110 INFO    http.auto_https enabling automatic HTTP->HTTPS redirects        {"server_name": "srv0"}
Valid configuration
```

## Veelvoorkomende fouten

- Poort 80 blokkeren in de firewall, waardoor de ACME HTTP-01 challenge en automatische HTTP-naar-HTTPS-omleiding mislukken.
- De map `/var/log/caddy` niet aanmaken met eigenaar `caddy:caddy`, waardoor de service weigert te starten bij het openen van het logbestand.
- Een intern IP-adres of `localhost` als domeinnaam gebruiken terwijl een publiek Let's Encrypt-certificaat verwacht wordt; voor interne domeinen gebruik je `tls internal` of de ACME DNS-01 challenge.
- `Caddyfile` direct aanpassen zonder `caddy validate` uit te voeren, waardoor een foutieve reload de oude configuratie actief laat zonder dat het direct opvalt.

## Controle achteraf

Controleer de status van de Caddy-service, bekijk of het certificaat succesvol is opgehaald en verifieer de HTTPS-headers met `curl`.

```bash safe
sudo systemctl status caddy --no-pager
sudo journalctl -u caddy -n 25 --no-pager
curl -sI https://app.example.org | grep -iE 'HTTP/|strict-transport-security|content-encoding'
```

---
id: appdb-traefik-docker-labels-routing
title: Traefik reverse proxy configureren voor Docker-containers met labels, middlewares en TLS
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je Traefik koppelt aan Docker om containers dynamisch te routeren via container-labels, inclusief automatische TLS-certificaten en middlewares.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Traefik, Docker Compose, Reverse Proxy, Let's Encrypt]
tags: [traefik, docker, docker-compose, labels, middlewares, reverse-proxy, lets-encrypt, routing]
wp: [P2-K1-W3, B1-K3-W1]
related: [docker-compose-applicatiestack, applicatie-tls-termination-end-to-end-tls, appdb-caddy-automatisch-https-reverse-proxy]
status: practice
errorcodes: []
source: Traefik Documentation | https://doc.traefik.io/traefik/providers/docker/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Traefik als edge-router voor Docker hoef je geen statische proxyconfiguraties meer met de hand aan te passen wanneer je een nieuwe container uitrolt. Traefik leest Docker-labels uit en maakt direct routers, services, middlewares en TLS-certificaten aan.

## Werking en kernbegrippen

Traefik maakt onderscheid tussen statische configuratie (entryPoints, providers en certificateResolvers, vastgelegd bij opstarten) en dynamische configuratie (routers, middlewares en services, gelezen uit Docker-labels). Door `exposedbydefault=false` in te stellen publiceert Traefik alleen containers die expliciet het label `traefik.enable=true` dragen.

| Onderdeel | Type configuratie | Rol in de request-keten |
| --- | --- | --- |
| `entryPoints` | Statisch | Luisterpoorten van Traefik, zoals `web` (`:80`) en `websecure` (`:443`) |
| `providers.docker` | Statisch | Leest events en labels van de Docker-daemon |
| `certificatesResolvers` | Statisch | Regelt automatische ACME-certificaten (bijv. Let's Encrypt) |
| `routers` | Dynamisch (label) | Koppelt binnenkomende verzoeken (op basis van `Host` of `PathPrefix`) aan een service |
| `middlewares` | Dynamisch (label) | Past verzoeken of antwoorden aan (rate limiting, headers, stripPrefix, basicAuth) |
| `services` | Dynamisch (label) | Wijst naar de interne poort en load balancer van de doelcontainer |

## Configuratie en commando's

Maak een `compose.yaml` aan met Traefik en een voorbeeld-API op een gedeeld Docker-netwerk (`proxy_net`). Zorg dat `acme.json` vooraf bestaat met rechten `600`.

```bash change
mkdir -p ./traefik/letsencrypt
touch ./traefik/letsencrypt/acme.json
chmod 600 ./traefik/letsencrypt/acme.json
```

```yaml change
services:
  traefik:
    image: traefik:v3.2
    container_name: traefik
    restart: unless-stopped
    command:
      - "--providers.docker=true"
      - "--providers.docker.exposedbydefault=false"
      - "--providers.docker.network=proxy_net"
      - "--entrypoints.web.address=:80"
      - "--entrypoints.web.http.redirections.entrypoint.to=websecure"
      - "--entrypoints.web.http.redirections.entrypoint.scheme=https"
      - "--entrypoints.websecure.address=:443"
      - "--certificatesresolvers.le.acme.tlschallenge=true"
      - "--certificatesresolvers.le.acme.email=beheer@example.org"
      - "--certificatesresolvers.le.acme.storage=/letsencrypt/acme.json"
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - ./traefik/letsencrypt:/letsencrypt
    networks:
      - proxy_net

  orders-api:
    image: ghcr.io/example/orders-api:1.4
    restart: unless-stopped
    networks:
      - proxy_net
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.orders.rule=Host(`api.example.org`)"
      - "traefik.http.routers.orders.entrypoints=websecure"
      - "traefik.http.routers.orders.tls.certresolver=le"
      - "traefik.http.routers.orders.middlewares=orders-ratelimit,sec-headers"
      - "traefik.http.services.orders.loadbalancer.server.port=8080"
      - "traefik.http.middlewares.orders-ratelimit.ratelimit.average=50"
      - "traefik.http.middlewares.orders-ratelimit.ratelimit.burst=100"
      - "traefik.http.middlewares.sec-headers.headers.stsSeconds=31536000"
      - "traefik.http.middlewares.sec-headers.headers.contentTypeNosniff=true"

networks:
  proxy_net:
    name: proxy_net
```

Start de stack met Docker Compose.

```bash change
docker compose up -d
```

## Voorbeeld

In de logs van de Traefik-container zie je of de Docker-provider zonder fouten is gestart en of routers en certificaten zijn geladen.

```text output
$ docker compose logs --tail=10 traefik
traefik  | 2026-12-09T15:18:02Z INF Configuration loaded from flags.
traefik  | 2026-12-09T15:18:02Z INF Traefik version 3.2.3 built on 2026-10-15T12:00:00Z
traefik  | 2026-12-09T15:18:03Z INF Starting provider *docker.Provider
traefik  | 2026-12-09T15:18:03Z INF Starting provider *acme.Provider
traefik  | 2026-12-09T15:18:03Z INF Testing certificate renew... acmeCA=https://acme-v02.api.letsencrypt.org/directory providerName=le.acme
```

## Veelvoorkomende fouten

- `acme.json` heeft te ruime rechten (zoals `644`), waardoor Traefik weigert het bestand te gebruiken voor het opslaan van privésleutels.
- Een container zit in meerdere Docker-netwerken zonder `traefik.docker.network` of `--providers.docker.network=proxy_net` op te geven, waardoor Traefik een onbereikbaar intern IP-adres kiest (`504 Gateway Timeout`).
- `traefik.http.services.<naam>.loadbalancer.server.port` weglaten bij containers die meerdere poorten via `EXPOSE` publiceren, waardoor verkeer op de verkeerde poort belandt.
- Het Traefik-dashboard onbeveiligd publiceren met `--api.insecure=true` op een publiek IP-adres.

## Controle achteraf

Controleer of beide containers actief zijn op `proxy_net` en test de HTTP-naar-HTTPS-omleiding en TLS-verbinding.

```bash safe
docker compose ps
curl -sI http://api.example.org | grep -iE 'HTTP/|location'
curl -sI https://api.example.org | grep -iE 'HTTP/|strict-transport-security'
```

---
id: appdb-haproxy-frontend-backend-acls
title: HAProxy configureren met frontends, backends, ACL's en actieve HTTP health checks
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je HAProxy inricht met TLS-terminatie, padgebaseerde ACL-routing en actieve HTTP health checks voor betrouwbare load balancing.
kind: procedure
platform: Linux / HAProxy
difficulty: gemiddeld
tech: [HAProxy, Load Balancing, ACL, Health Checks]
tags: [haproxy, frontend, backend, acl, health-check, httpchk, load-balancing, tls]
wp: [P2-K1-W3, B1-K3-W1]
related: [reverse-proxy-load-balancing-concept, applicatie-tls-termination-end-to-end-tls, appdb-haproxy-stick-tables-rate-limiting]
status: practice
errorcodes: []
source: HAProxy Documentation | https://docs.haproxy.org/3.0/configuration.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met HAProxy bouw je een snelle, voorspelbare Layer 7-load balancer die TLS beëindigt, inkomend verkeer via Access Control Lists (ACL's) naar verschillende applicatiepools routeert en defecte backends proactief uit rotatie haalt met actieve HTTP health checks.

## Werking en kernbegrippen

Een HAProxy-configuratie (`/etc/haproxy/haproxy.cfg`) bestaat uit vier hoofdsecties: `global` (procesinstellingen en TLS-standaarden), `defaults` (gedeelde time-outs en loginstellingen), `frontend` (waar verkeer binnenkomt en ACL-regels worden geëvalueerd) en `backend` (de pool van doelservers met load-balancing-algoritme en health checks).

In tegenstelling tot passieve checks stuurt HAProxy bij `option httpchk` op eigen initiatief periodieke HTTP-verzoeken naar elke backend-server. Zo ontdekt HAProxy een vastgelopen applicatie nog voordat gebruikers een foutmelding zien.

| Parameter | Sectie | Betekenis |
| --- | --- | --- |
| `mode http` | `defaults` / `frontend` | Schakelt Layer 7 HTTP-inspectie, headers en ACL's in |
| `acl <naam> <criterium>` | `frontend` | Definieert een voorwaarde, zoals `path_beg /api/` of `hdr(host) -i api.example.org` |
| `use_backend` | `frontend` | Stuurt verkeer naar een specifieke backend als een ACL waar is |
| `balance leastconn` | `backend` | Kiest de server met de minste actieve verbindingen |
| `option httpchk` | `backend` | Activeert HTTP-gebaseerde health checks via `http-check send` en `expect` |
| `check inter 5s fall 3 rise 2` | `server` | Test elke 5s; na 3 fouten `DOWN`, na 2 geslaagde checks weer `UP` |

## Configuratie en commando's

Maak een gecombineerd PEM-bestand (certificaatketen gevolgd door de privésleutel) voor HAProxy en beveilig de rechten.

```bash change
sudo mkdir -p /etc/haproxy/certs
sudo sh -c 'cat /etc/letsencrypt/live/app.example.org/fullchain.pem /etc/letsencrypt/live/app.example.org/privkey.pem > /etc/haproxy/certs/app.example.org.pem'
sudo chmod 600 /etc/haproxy/certs/app.example.org.pem
```

Configureer `/etc/haproxy/haproxy.cfg` met een HTTPS-frontend, een ACL voor `/api/` en twee backends met actieve health checks.

```haproxy change
global
    log /dev/log local0
    maxconn 4096
    user haproxy
    group haproxy
    stats socket /run/haproxy/admin.sock mode 660 level admin
    ssl-default-bind-options ssl-min-ver TLSv1.2 no-tls-tickets

defaults
    log     global
    mode    http
    option  httplog
    option  dontlognull
    option  forwardfor
    timeout connect 5s
    timeout client  30s
    timeout server  30s

frontend https_in
    bind *:80
    bind *:443 ssl crt /etc/haproxy/certs/app.example.org.pem alpn h2,http/1.1
    http-request redirect scheme https unless { ssl_fc }
    http-request set-header X-Forwarded-Proto https if { ssl_fc }

    acl is_api path_beg /api/
    use_backend api_nodes if is_api
    default_backend web_nodes

backend api_nodes
    balance leastconn
    option httpchk
    http-check send meth GET uri /healthz ver HTTP/1.1 hdr Host api.example.org
    http-check expect status 200
    server api01 10.0.2.11:8080 check inter 5s fall 3 rise 2
    server api02 10.0.2.12:8080 check inter 5s fall 3 rise 2

backend web_nodes
    balance roundrobin
    option httpchk
    http-check send meth GET uri / ver HTTP/1.1 hdr Host app.example.org
    http-check expect status 200
    server web01 10.0.2.21:8080 check inter 10s fall 3 rise 2
    server web02 10.0.2.22:8080 check inter 10s fall 3 rise 2
```

Test de configuratie voordat je HAProxy herlaadt.

```bash change
sudo haproxy -c -f /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy
```

## Voorbeeld

Via de HAProxy Runtime API (`socat`) vraag je direct de actuele status van alle backend-servers op.

```text output
$ echo "show servers state" | sudo socat stdio /run/haproxy/admin.sock | awk '{print $2, $4, $6}'
be_name srv_name srv_op_state
api_nodes api01 2
api_nodes api02 2
web_nodes web01 2
web_nodes web02 0
```

In deze uitvoer staat status `2` voor `UP` en status `0` voor `DOWN` (`web02` heeft de health check gefaald en ontvangt tijdelijk geen verkeer).

## Veelvoorkomende fouten

- De `Host`-header vergeten bij `http-check send ... ver HTTP/1.1`, waardoor backends met virtual hosts `400 Bad Request` teruggeven en alle servers als `DOWN` worden gemarkeerd.
- Vergeten om certificaat en privésleutel in één PEM-bestand samen te voegen, waardoor `haproxy -c` meldt dat de privésleutel ontbreekt.
- `timeout client` en `timeout server` weglaten in `defaults`, wat waarschuwingen geeft en vastgelopen verbindingen eindeloos open laat staan.
- Meerdere ACL's in de verkeerde volgorde zetten, waardoor een algemene `use_backend`-regel eerder matcht dan een specifieke route.

## Controle achteraf

Controleer de service-status, test zowel de web- als de API-route en bekijk de logregels om te bevestigen dat de juiste backend wordt gekozen.

```bash safe
sudo systemctl status haproxy --no-pager
curl -sI https://app.example.org/api/status | head -n 5
sudo tail -n 10 /var/log/haproxy.log
```

---
id: appdb-haproxy-stick-tables-rate-limiting
title: HAProxy stick-tables inzetten voor rate limiting en bescherming tegen HTTP-misbruik
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je met HAProxy stick-tables verzoeken per client-IP bijhoudt om rate limiting, fout-limieten en bescherming tegen scrapers of brute-force af te dwingen.
kind: procedure
platform: Linux / HAProxy
difficulty: gevorderd
tech: [HAProxy, Stick-Tables, Rate Limiting, DDoS-bescherming]
tags: [haproxy, stick-table, rate-limiting, http-429, tarpit, ddos, brute-force, security]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-haproxy-frontend-backend-acls, applicatie-rate-limiting-429-backoff, nginx-rate-limiting-limit-req-login-api]
status: practice
errorcodes: []
source: HAProxy Documentation | https://docs.haproxy.org/3.0/configuration.html#4.2-stick-table | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met stick-tables houdt HAProxy in het werkgeheugen realtime tellers bij per IP-adres, sessie of API-sleutel. Daarmee blokkeer of vertraag je HTTP-misbruik, credential stuffing en agressieve scrapers al op de load balancer voordat ze de applicatieservers of database overbelasten.

## Werking en kernbegrippen

Een `stick-table` is een razendsnelle key-value-tabel in RAM met een vaste maximale grootte (`size`) en vervaltijd (`expire`). Via `http-request track-sc0 src` koppelt HAProxy het bron-IP van een inkomend verzoek aan stick-counter 0 (`sc0`). Vervolgens evalueer je op basis van opgeslagen tellers zoals `http_req_rate(10s)` of `http_err_rate(10s)` of een client te veel verzoeken of 4xx-fouten veroorzaakt.

Door `type ipv6` te gebruiken slaat HAProxy zowel IPv4-adressen (als IPv4-mapped IPv6) als native IPv6-adressen in dezelfde tabel op.

| Onderdeel / teller | Betekenis | Typisch gebruik |
| --- | --- | --- |
| `type ipv6 size 100k` | Tabelsleutel en maximum aantal gelijktijdige entries | Ondersteunt IPv4 en IPv6 zonder geheugenlek |
| `expire 30s` | Tijd waarna inactieve entries worden verwijderd | Houdt de tabel schoon en actueel |
| `http_req_rate(10s)` | Aantal HTTP-verzoeken in de laatste 10 seconden | Algemene rate limiting (HTTP `429`) |
| `http_err_rate(10s)` | Aantal HTTP 4xx-fouten in de laatste 10 seconden | Detectie van brute-force en vulnerability scanners |
| `conn_cur` | Aantal gelijktijdige open TCP-verbindingen per client | Bescherming tegen slowloris en connection floods |
| `deny_status 429` | Weigert verzoeken direct met HTTP `429 Too Many Requests` | Nette feedback aan legitieme API-clients |

## Configuratie en commando's

Breid je `frontend` in `/etc/haproxy/haproxy.cfg` uit met een stick-table, een uitzondering voor vertrouwde interne netwerken en concrete afhandelregels.

```haproxy change
frontend https_in
    bind *:443 ssl crt /etc/haproxy/certs/app.example.org.pem alpn h2,http/1.1

    # Stick-table in geheugen voor max 100.000 IP's
    stick-table type ipv6 size 100k expire 30s store http_req_rate(10s),http_err_rate(10s),conn_cur

    acl trusted_net src 127.0.0.1 10.0.0.0/8 192.168.10.0/24
    acl is_login path_beg /login /api/auth

    # Volg alle niet-vertrouwde clients in stick-counter 0
    http-request track-sc0 src if !trusted_net

    # Strengere limiet op login-endpoints (max 15 verzoeken per 10s)
    http-request deny deny_status 429 if !trusted_net is_login { sc_http_req_rate(0) gt 15 }

    # Algemene limiet (max 100 verzoeken per 10s of > 50 gelijktijdige verbindingen)
    http-request deny deny_status 429 if !trusted_net { sc_http_req_rate(0) gt 100 }
    http-request deny deny_status 429 if !trusted_net { sc_conn_cur(0) gt 50 }

    # Vertraag scanners die veel 4xx-fouten genereren met tarpit
    timeout tarpit 5s
    http-request tarpit deny_status 429 if !trusted_net { sc_http_err_rate(0) gt 25 }

    default_backend web_nodes
```

Controleer de configuratie en herlaad HAProxy.

```bash change
sudo haproxy -c -f /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy
```

## Voorbeeld

Met `socat` lees je de live inhoud van de stick-table uit via de admin-socket om te zien welke IP-adressen tegen de limiet aanlopen.

```text output
$ echo "show table https_in" | sudo socat stdio /run/haproxy/admin.sock
# table: https_in, type: ipv6, size:102400, used:2
0x55d8b2a14c20: key=::ffff:198.51.100.42 use=0 exp=24812 shard=0 conn_cur=4 http_req_rate(10000)=118 http_err_rate(10000)=2
0x55d8b2a14d10: key=::ffff:203.0.113.88 use=0 exp=29104 shard=0 conn_cur=1 http_req_rate(10000)=6 http_err_rate(10000)=0
```

Client `198.51.100.42` zit met 118 verzoeken per 10 seconden boven de drempel van 100 en ontvangt direct HTTP `429`.

## Veelvoorkomende fouten

- `src` tracken terwijl HAProxy achter een CDN of externe proxy staat, waardoor alle gebruikers op het IP-adres van de upstream proxy worden geblokkeerd in plaats van `req.hdr_ip(X-Forwarded-For,-1)`.
- `tarpit` inzetten zonder `timeout tarpit` of bij een grootschalige DDoS, waardoor HAProxy zelf onnodig veel file descriptors bezet houdt; gebruik bij grote aanvallen liever `http-request silent-drop` of `deny`.
- Een te lage `http_req_rate` instellen op pagina's die tientallen statische assets (CSS, JS, afbeeldingen) tegelijk laden, waardoor normale browsers HTTP `429` krijgen.
- Vergeten om bij een multi-node HAProxy-cluster een `peers`-sectie te configureren als tellers tussen nodes gesynchroniseerd moeten blijven.

## Controle achteraf

Voer vanaf een testclient een korte burst uit en controleer of HAProxy netjes `429` teruggeeft zonder dat de backend-belasting oploopt.

```bash safe
for i in $(seq 1 20); do curl -s -o /dev/null -w "%{http_code}\n" https://app.example.org/login; done | sort | uniq -c
echo "show table https_in" | sudo socat stdio /run/haproxy/admin.sock | head -n 10
```

---
id: appdb-varnish-vcl-http-accelerator
title: Varnish HTTP Cache configureren met VCL, grace mode en cache invalidation (BAN/PURGE)
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je Varnish Cache configureert met Varnish Configuration Language (VCL) voor in-memory HTTP-caching, grace mode bij backend-storingen en gerichte cache-invalidatie.
kind: procedure
platform: Linux / Varnish
difficulty: gevorderd
tech: [Varnish, VCL, HTTP Caching, Reverse Proxy]
tags: [varnish, vcl, http-cache, grace-mode, purge, ban, performance, reverse-proxy]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-http-caching-etag-cache-control, appdb-nginx-proxy-cache-microcaching, http-statuscodes-rest]
status: practice
errorcodes: []
source: Varnish Cache Documentation | https://varnish-cache.org/docs/7.5/users-guide/vcl.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Varnish fungeert als snelle in-memory HTTP-accelerator vóór een webapplicatie of CMS. Met Varnish Configuration Language (VCL) bepaal je exact welke antwoorden gecachet worden, houd je de site online tijdens backend-storingen via grace mode en ververs je specifieke pagina's direct met `PURGE` of `BAN`.

## Werking en kernbegrippen

Varnish compileert het VCL-bestand naar C-code voor maximale doorvoer. Elk verzoek doorloopt een vaste state machine met subroutines zoals `vcl_recv` (bij binnenkomst), `vcl_backend_response` (wanneer de backend antwoordt) en `vcl_deliver` (vlak voor verzending naar de client).

Met `beresp.grace` mag Varnish een verlopen object tijdelijk blijven uitserveren terwijl het op de achtergrond een verse versie ophaalt. Als de backend via een `.probe` als `sick` wordt gemarkeerd, blijft Varnish gecachete pagina's leveren tot de grace-tijd verstrijkt.

| VCL-subroutine / mechanisme | Moment in levenscyclus | Typische toepassing |
| --- | --- | --- |
| `vcl_recv` | Direct na ontvangst van client-verzoek | Normaliseren van headers/cookies, afhandelen van `PURGE` en `BAN` |
| `vcl_backend_response` | Na ontvangst van antwoord van origin | Instellen van `beresp.ttl` en `beresp.grace` |
| `vcl_deliver` | Vlak voor verzending aan client | Toevoegen van diagnostische `X-Cache: HIT/MISS`-header |
| `PURGE` | Invalidatie van één exacte URL | Direct verwijderen van een gewijzigd artikel of productpagina |
| `BAN` | Invalidatie op basis van regex of header | In één keer alle pagina's onder `/catalogus/` ongeldig maken |

## Configuratie en commando's

Schrijf onderstaande VCL naar `/etc/varnish/default.vcl`. Beperk `PURGE`- en `BAN`-verzoeken altijd met een ACL zodat externe bezoekers de cache niet kunnen legen.

```vcl change
vcl 4.1;

backend default {
    .host = "127.0.0.1";
    .port = "8080";
    .probe = {
        .url = "/healthz";
        .interval = 10s;
        .timeout = 2s;
        .window = 5;
        .threshold = 3;
    }
}

acl purge_allowed {
    "127.0.0.1";
    "::1";
    "10.0.0.0"/24;
}

sub vcl_recv {
    if (req.method == "PURGE") {
        if (!client.ip ~ purge_allowed) {
            return (synth(405, "Method Not Allowed"));
        }
        return (purge);
    }

    if (req.method == "BAN") {
        if (!client.ip ~ purge_allowed) {
            return (synth(405, "Method Not Allowed"));
        }
        if (!req.http.X-Ban-Url) {
            return (synth(400, "Missing X-Ban-Url header"));
        }
        ban("req.http.host == " + req.http.host + " && req.url ~ " + req.http.X-Ban-Url);
        return (synth(200, "Ban added"));
    }

    # Sla cache over bij ingelogde gebruikers of niet-GET/HEAD verzoeken
    if (req.http.Authorization || req.http.Cookie ~ "sessionid=") {
        return (pass);
    }

    # Strip tracking-cookies op publieke pagina's zodat caching werkt
    unset req.http.Cookie;
}

sub vcl_backend_response {
    if (beresp.status == 200) {
        set beresp.ttl = 120s;
        set beresp.grace = 1h;
    }
}

sub vcl_deliver {
    if (obj.hits > 0) {
        set resp.http.X-Cache = "HIT";
    } else {
        set resp.http.X-Cache = "MISS";
    }
}
```

Compileer en test de VCL-syntax voordat je Varnish herlaadt.

```bash change
sudo varnishd -C -f /etc/varnish/default.vcl > /dev/null
sudo systemctl reload varnish
```

Voer vanaf een toegestaan IP een gerichte `PURGE` of `BAN` uit.

```bash change
curl -s -X PURGE http://127.0.0.1:6081/nieuws/update-1
curl -s -X BAN -H "Host: www.example.org" -H "X-Ban-Url: ^/catalogus/" http://127.0.0.1:6081/
```

## Voorbeeld

Met `varnishstat` controleer je direct de verhouding tussen cache hits en misses.

```text output
$ sudo varnishstat -1 -f MAIN.cache_hit -f MAIN.cache_miss -f MAIN.n_object
MAIN.cache_hit               48210        42.15 Cache hits
MAIN.cache_miss               3104         2.71 Cache misses
MAIN.n_object                  842          .   object structs made
```

Een hitratio boven de 90 procent betekent dat het overgrote deel van het verkeer volledig uit het geheugen wordt beantwoord.

## Veelvoorkomende fouten

- Cookies zoals analytics-cookies niet strippen in `vcl_recv`, waardoor Varnish bij elk verzoek met een `Cookie`-header standaard `pass` kiest en niets cached.
- `PURGE` of `BAN` openzetten zonder ACL, zodat derden de cache continu kunnen legen en een cache-miss-aanval kunnen veroorzaken.
- Varnish rechtstreeks op poort 443 willen laten luisteren; Varnish doet zelf geen TLS-terminatie en staat daarom achter een TLS-proxy zoals Nginx, HAProxy of Hitch.
- Te brede `BAN`-expressies gebruiken zonder `Host`-filter, waardoor de cache voor meerdere domeinen tegelijk ongeldig wordt.

## Controle achteraf

Controleer de `X-Cache`-header, verifieer of de backend-probe `healthy` is en inspecteer eventuele `Pass`-redenen met `varnishlog`.

```bash safe
sudo varnishadm backend.list
curl -sI -H "Host: www.example.org" http://127.0.0.1:6081/ | grep -iE 'HTTP/|X-Cache|Age'
```

---
id: appdb-kong-api-gateway-plugins-routes
title: Kong API Gateway configureren met services, routes, key-auth en rate-limiting plugins
category: applicaties-databases
subcategory: API en Integratie
description: Legt uit hoe je Kong API Gateway inricht in DB-less declaratieve modus met services, routes, API-key-authenticatie en rate limiting per consumer.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Kong, API Gateway, REST API, Rate Limiting]
tags: [kong, api-gateway, routes, services, key-auth, rate-limiting, yaml, declaratief]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-rate-limiting-429-backoff, http-statuscodes-rest, docker-compose-applicatiestack]
status: practice
errorcodes: []
source: Kong Gateway Documentation | https://docs.konghq.com/gateway/latest/production/deployment-topologies/db-less-and-declarative-config/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Kong API Gateway centraliseer je routering, authenticatie, rate limiting en logging voor al je backend-API's op één plek. In de DB-less declaratieve modus beheer je de volledige gateway-configuratie als versiebeheerd YAML-bestand zonder aparte PostgreSQL-database voor Kong.

## Werking en kernbegrippen

Kong werkt met vier kernobjecten: een **Service** vertegenwoordigt een achterliggende upstream-API, een **Route** bepaalt welke binnenkomende paden of hostnamen naar die Service gaan, een **Consumer** staat voor een afnemende applicatie of klant, en **Plugins** voegen dwarsdoorsnijdende functionaliteit toe (zoals `key-auth` of `rate-limiting`) op globaal niveau, per Service, per Route of per Consumer.

| Kong-concept | Verantwoordelijkheid | Voorbeeld |
| --- | --- | --- |
| `services` | Definieert doel-URL, time-outs en retries van de backend | `http://orders-api:8080` |
| `routes` | Koppelt HTTP-paden, methodes of hosts aan een service | `/api/v1/orders` |
| `plugins` | Voegt beveiliging, throttling of transformatie toe | `key-auth`, `rate-limiting`, `cors` |
| `consumers` | Identificeert een API-afnemer en bewaart credentials | `partner-portal` met eigen API-sleutel |

## Configuratie en commando's

Maak het declaratieve configuratiebestand `./kong/kong.yaml` aan. Gebruik in productie altijd geheimen uit een secrets manager in plaats van hardcoded sleutels.

```yaml change
_format_version: "3.0"
_transform: true

services:
  - name: orders-service
    url: http://orders-api:8080
    connect_timeout: 5000
    read_timeout: 30000
    retries: 2
    routes:
      - name: orders-v1-route
        paths:
          - /api/v1/orders
        strip_path: false
        methods:
          - GET
          - POST
    plugins:
      - name: key-auth
        config:
          key_names:
            - apikey
            - X-API-Key
          hide_credentials: true
      - name: rate-limiting
        config:
          minute: 60
          policy: local
          limit_by: consumer
          fault_tolerant: true

consumers:
  - username: partner-portal
    keyauth_credentials:
      - key: "<voorbeeld-api-sleutel>"
```

Start Kong in DB-less modus via Docker Compose zodat het bestand automatisch wordt ingelezen.

```yaml change
services:
  kong:
    image: kong:3.8
    container_name: kong-gateway
    environment:
      KONG_DATABASE: "off"
      KONG_DECLARATIVE_CONFIG: /kong/declarative/kong.yaml
      KONG_PROXY_ACCESS_LOG: /dev/stdout
      KONG_ADMIN_ACCESS_LOG: /dev/stdout
      KONG_PROXY_ERROR_LOG: /dev/stderr
      KONG_ADMIN_ERROR_LOG: /dev/stderr
      KONG_ADMIN_LISTEN: 127.0.0.1:8001
    ports:
      - "8000:8000"
      - "127.0.0.1:8001:8001"
    volumes:
      - ./kong/kong.yaml:/kong/declarative/kong.yaml:ro
```

Valideer het configuratiebestand eerst met de ingebouwde Kong-parser en start daarna de container.

```bash change
docker compose run --rm kong kong config parse /kong/declarative/kong.yaml
docker compose up -d kong
```

## Voorbeeld

Een aanroep zonder sleutel geeft HTTP `401 Unauthorized`; met een geldige `X-API-Key` stuurt Kong het verzoek door en voegt rate-limit-headers toe.

```text output
$ curl -sI http://127.0.0.1:8000/api/v1/orders | head -n 3
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Key

$ curl -sI -H "X-API-Key: <voorbeeld-api-sleutel>" http://127.0.0.1:8000/api/v1/orders | grep -iE 'HTTP/|X-RateLimit'
HTTP/1.1 200 OK
X-RateLimit-Limit-Minute: 60
X-RateLimit-Remaining-Minute: 59
```

## Veelvoorkomende fouten

- `KONG_ADMIN_LISTEN` op `0.0.0.0:8001` binden zonder authenticatie of firewall, waardoor iedereen vanaf het netwerk routes en API-sleutels kan uitlezen of wijzigen.
- `strip_path: true` (de standaardwaarde in Kong) vergeten uit te zetten wanneer de backend zelf `/api/v1/orders` verwacht, wat tot `404 Not Found` leidt.
- `policy: local` gebruiken bij meerdere Kong-instanties achter een load balancer zonder Redis; elke node telt dan apart, waardoor de effectieve limiet met het aantal nodes wordt vermenigvuldigd.
- `hide_credentials: false` laten staan, waardoor de API-sleutel onnodig wordt doorgestuurd naar de backend-service en in applicatielogs kan belanden.

## Controle achteraf

Controleer via de lokale Admin API (alleen op `127.0.0.1`) of de services, routes en plugins actief zijn geladen.

```bash safe
curl -s http://127.0.0.1:8001/status
curl -s http://127.0.0.1:8001/services | head -c 300
```

---
id: appdb-grpc-http2-protobuf-beheer
title: gRPC-services testen en beheren met grpcurl, HTTP/2 load balancing en health checking
category: applicaties-databases
subcategory: API en Integratie
description: Legt uit hoe je gRPC-endpoints inspecteert en test met grpcurl, standaard gRPC health checks uitvoert en Layer 7 HTTP/2 load balancing inricht met Nginx.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [gRPC, HTTP/2, Protocol Buffers, grpcurl, Nginx]
tags: [grpc, http2, protobuf, grpcurl, load-balancing, health-check, nginx, microservices]
wp: [P2-K1-W3, B1-K3-W1]
related: [reverse-proxy-load-balancing-concept, appdb-nginx-upstream-health-keepalive, applicatie-tls-termination-end-to-end-tls]
status: practice
errorcodes: []
source: gRPC Documentation | https://grpc.io/docs/guides/health-checking/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Omdat gRPC binaire Protocol Buffers over persistente HTTP/2-verbindingen verstuurt, kun je het verkeer niet simpelweg met standaard `curl` testen en werkt eenvoudige Layer 4 TCP load balancing niet goed. Met `grpcurl` en een Layer 7 HTTP/2-proxy zoals Nginx test, monitor en verdeel je gRPC-verkeer betrouwbaar over meerdere backends.

## Werking en kernbegrippen

Bij HTTP/2 multiplext een gRPC-client duizenden RPC-aanroepen over één enkele langlevende TCP-verbinding. Een Layer 4 (TCP) load balancer kiest slechts eenmaal bij het opzetten van de verbinding een backend, waardoor al het verkeer op één server blijft plakken terwijl nieuwe replicas onbenut blijven. Een Layer 7 proxy (zoals Nginx, Envoy of HAProxy in HTTP/2-modus) beëindigt de HTTP/2-verbinding en verdeelt elke individuele gRPC-aanroep (stream) over de upstream-pool.

Voor health checks definieert gRPC een officieel protocol (`grpc.health.v1.Health/Check`) dat statuswaarden zoals `SERVING` of `NOT_SERVING` teruggeeft.

| Onderwerp | Standaard REST (HTTP/1.1) | gRPC (HTTP/2 + Protobuf) |
| --- | --- | --- |
| Payload-formaat | Tekst (JSON/XML) | Binair (Protocol Buffers) |
| Testtool op CLI | `curl` | `grpcurl` (met Server Reflection of `.proto`-bestand) |
| Load balancing | L4 of L7 werkt vaak beide | L7 (HTTP/2) vereist voor verdeling per RPC-call |
| Health check | HTTP `GET /healthz` (`200 OK`) | RPC `grpc.health.v1.Health/Check` (`SERVING`) |
| Nginx-richtlijn | `proxy_pass` | `grpc_pass` met `http2 on;` |

## Configuratie en commando's

Inspecteer eerst de beschikbare services en roep de standaard health check of een business-methode aan met `grpcurl`. Gebruik `-plaintext` alleen op lokale of interne ontwikkelverbindingen zonder TLS.

```bash safe
# Lijst van gepubliceerde services opvragen (vereist gRPC Server Reflection)
grpcurl -plaintext 127.0.0.1:50051 list

# Beschrijving van een specifieke service bekijken
grpcurl -plaintext 127.0.0.1:50051 describe orders.OrderService

# Standaard gRPC health check uitvoeren
grpcurl -plaintext -d '{"service": "orders.OrderService"}' 127.0.0.1:50051 grpc.health.v1.Health/Check

# Een RPC-methode aanroepen met JSON-input (grpcurl converteert naar Protobuf)
grpcurl -d '{"order_id": "ORD-2026-042"}' grpc.example.org:443 orders.OrderService/GetOrder
```

Configureer Nginx als Layer 7 HTTP/2 load balancer voor gRPC-verkeer in `/etc/nginx/conf.d/grpc-proxy.conf`.

```nginx change
upstream grpc_orders {
    least_conn;
    server 10.0.3.11:50051 max_fails=3 fail_timeout=30s;
    server 10.0.3.12:50051 max_fails=3 fail_timeout=30s;
    keepalive 32;
}

server {
    listen 443 ssl;
    http2 on;
    server_name grpc.example.org;

    ssl_certificate     /etc/letsencrypt/live/grpc.example.org/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/grpc.example.org/privkey.pem;

    location / {
        grpc_pass grpc://grpc_orders;
        grpc_connect_timeout 5s;
        grpc_read_timeout 60s;
        grpc_send_timeout 60s;
        grpc_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

Valideer en herlaad Nginx.

```bash change
sudo nginx -t
sudo systemctl reload nginx
```

## Voorbeeld

Een succesvolle health check en een RPC-aanroep via `grpcurl` geven leesbare JSON-uitvoer terug.

```text output
$ grpcurl -plaintext -d '{"service": "orders.OrderService"}' 127.0.0.1:50051 grpc.health.v1.Health/Check
{
  "status": "SERVING"
}

$ grpcurl -d '{"order_id": "ORD-2026-042"}' grpc.example.org:443 orders.OrderService/GetOrder
{
  "orderId": "ORD-2026-042",
  "state": "CONFIRMED",
  "totalCents": 14900
}
```

## Veelvoorkomende fouten

- `proxy_pass` gebruiken in plaats van `grpc_pass` in Nginx, waardoor HTTP/2-trailers (`grpc-status`) verloren gaan en clients onduidelijke protocolfouten krijgen.
- `http2 on;` vergeten in het `server`-blok; gRPC vereist HTTP/2 en weigert over HTTP/1.1 te communiceren.
- `grpcurl list` uitvoeren tegen een productieservice waar gRPC Server Reflection is uitgeschakeld zonder `-proto orders.proto` mee te geven, wat de fout `server does not support the reflection API` oplevert.
- Te korte `grpc_read_timeout` instellen bij server-streaming of bidirectionele gRPC-streams, waardoor langlopende streams onverwacht worden afgebroken.

## Controle achteraf

Controleer of de proxy via ALPN netjes `h2` onderhandelt en of gRPC-aanroepen via de externe hostnaam slagen.

```bash safe
openssl s_client -connect grpc.example.org:443 -alpn h2 </dev/null 2>/dev/null | grep -i "ALPN protocol"
grpcurl grpc.example.org:443 grpc.health.v1.Health/Check
```

---
id: appdb-sse-server-sent-events-vs-websockets
title: Server-Sent Events (SSE) versus WebSockets en proxy-buffering bij realtime webapplicaties
category: applicaties-databases
subcategory: API en Integratie
description: Vergelijkt Server-Sent Events (SSE) met WebSockets voor realtime datastromen en legt uit hoe je proxy-buffering en time-outs in Nginx correct afstemt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Server-Sent Events, WebSockets, Nginx, HTTP]
tags: [sse, server-sent-events, websockets, realtime, proxy_buffering, nginx, streaming, event-stream]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-reverse-proxy-websocket-timeout-tuning, appdb-nginx-upstream-health-keepalive, http-statuscodes-rest]
status: practice
errorcodes: []
source: MDN Web Docs | https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor live dashboards, notificaties, logstreams of AI-tokenstreaming moet je kiezen tussen Server-Sent Events (SSE) en WebSockets. Dit artikel helpt je de juiste techniek te kiezen en voorkomt de meest voorkomende productieproblemen met reverse-proxy-buffering en voortijdig afgebroken verbindingen.

## Werking en kernbegrippen

**Server-Sent Events (SSE)** gebruikt een gewone, langlevende HTTP-response met `Content-Type: text/event-stream` waarover de server eenrichtingsverkeer in tekstformaat (`data: ...\n\n`) pusht. De browser-API `EventSource` ondersteunt automatisch herverbinden met een `Last-Event-ID`-header en werkt probleemloos over HTTP/2-multiplexing.

**WebSockets** starten met een HTTP `Upgrade: websocket`-handshake en schakelen daarna over naar een full-duplex TCP-protocol waarin zowel client als server op elk moment tekst of binaire frames kunnen sturen.

| Eigenschap | Server-Sent Events (SSE) | WebSockets |
| --- | --- | --- |
| Verkeersrichting | Eenrichting (server naar client) | Tweerichting (full-duplex) |
| Protocol | Standaard HTTP/1.1 of HTTP/2 | Eigen protocol na HTTP Upgrade (`ws://` / `wss://`) |
| Datatype | UTF-8 tekst (vaak JSON-regels) | Tekst en binaire data |
| Automatisch herverbinden | Ingebouwd in browser (`EventSource`) | Zelf implementeren in clientcode |
| Firewall / proxy-vriendelijkheid | Hoog (normaal HTTP-verkeer) | Vereist expliciete `Upgrade`-ondersteuning |
| Beste inzetgebied | Live feeds, voortgang, meldingen, AI-streaming | Chat, multiplayer, collaboratieve editors |

## Configuratie en commando's

Het grootste struikelblok bij SSE achter een reverse proxy is **response buffering**: standaard verzamelt Nginx eerst enkele kilobytes aan antwoorddata voordat deze naar de client wordt doorgestuurd. Daardoor komen losse SSE-events vertraagd of in grote kluiten binnen. Schakel buffering en caching daarom specifiek uit voor het SSE-endpoint (of laat de applicatie de response-header `X-Accel-Buffering: no` meesturen).

```nginx change
server {
    listen 443 ssl;
    http2 on;
    server_name app.example.org;

    # Endpoint voor Server-Sent Events (SSE)
    location /api/events {
        proxy_pass http://app_backend;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;

        # Essentieel voor realtime aflevering van SSE-events
        proxy_buffering off;
        proxy_cache off;
        chunked_transfer_encoding on;

        # Voorkom dat idle SSE-streams na 60s worden afgekapt
        proxy_read_timeout 3600s;
    }

    # Endpoint voor WebSockets
    location /ws/ {
        proxy_pass http://app_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 3600s;
    }
}
```

Test de Nginx-configuratie en herlaad de service.

```bash change
sudo nginx -t
sudo systemctl reload nginx
```

Test een SSE-stream rechtstreeks vanaf de commandline met `curl -N` (`--no-buffer`), zodat je direct ziet of events zonder vertraging binnenkomen.

```bash safe
curl -N -H "Accept: text/event-stream" https://app.example.org/api/events
```

## Voorbeeld

Een gezonde SSE-verbinding blijft open en levert elke nieuwe gebeurtenis direct af, inclusief een periodieke heartbeat (`: keepalive`) om idle time-outs bij tussenliggende firewalls te voorkomen.

```text output
$ curl -iN -H "Accept: text/event-stream" https://app.example.org/api/events
HTTP/2 200
content-type: text/event-stream
cache-control: no-cache
x-accel-buffering: no

id: 1041
event: status
data: {"job":"backup-db","progress":45}

: keepalive

id: 1042
event: status
data: {"job":"backup-db","progress":100}
```

## Veelvoorkomende fouten

- `proxy_buffering off;` vergeten in Nginx of compressie (`gzip on;`) actief laten op `text/event-stream`, waardoor events in de buffer blijven hangen tot de buffer vol is of de verbinding sluit.
- SSE over HTTP/1.1 inzetten terwijl gebruikers veel browsertabbladen openen; browsers beperken HTTP/1.1 tot circa 6 gelijktijdige verbindingen per domein, wat bij HTTP/2 wordt opgelost door multiplexing.
- Geen periodieke heartbeat (bijvoorbeeld elke 20-30 seconden een commentaarregel `: keepalive\n\n`) vanuit de applicatie sturen, waardoor NAT-gateways of load balancers een stille SSE-verbinding verbreken.
- `Connection: upgrade` configureren op een SSE-endpoint in plaats van `Connection ""`, wat voor normaal HTTP-streamingverkeer overbodig is en keepalive-pools verstoort.

## Controle achteraf

Controleer of events direct (zonder vertraging) verschijnen bij `curl -N` en verifieer in de response-headers dat `Content-Type: text/event-stream` en `Cache-Control: no-cache` aanwezig zijn.

```bash safe
curl -sI -H "Accept: text/event-stream" --max-time 3 https://app.example.org/api/events | grep -iE 'HTTP/|content-type|cache-control|x-accel-buffering'
```
