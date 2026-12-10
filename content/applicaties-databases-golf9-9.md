---
id: appdb-nginx-http3-quic-configureren
title: HTTP/3 (QUIC) en Alt-Svc inschakelen op Nginx voor snellere TLS-verbindingen
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je HTTP/3 over QUIC inclusief Alt-Svc-header en UDP-poort 443 configureert op Nginx 1.25+ voor lagere verbindingslatentie.
kind: procedure
platform: Linux / Nginx
difficulty: gevorderd
tech: [Nginx, HTTP/3, QUIC, TLS 1.3]
tags: [nginx, http3, quic, alt-svc, udp-443, tls13, 0-rtt, reverse-proxy, prestaties, webserver]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-tls-termination-end-to-end-tls, appdb-http-compression-brotli-gzip-tuning, appdb-nginx-security-headers-csp-hsts]
status: practice
errorcodes: []
source: NGINX Documentation | https://nginx.org/en/docs/http/ngx_http_v3_module.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met HTTP/3 over QUIC (UDP) verminder je de verbindingsopbouw tussen browser en webserver aanzienlijk en voorkom je TCP head-of-line blocking op instabiele mobiele netwerken. In deze procedure schakel je HTTP/3 veilig in naast HTTP/2 op Nginx, inclusief de verplichte `Alt-Svc`-advertentie en firewallregels.

## Werking van QUIC en Alt-Svc

Waar HTTP/1.1 en HTTP/2 gebruikmaken van TCP plus een aparte TLS-handshake, combineert QUIC het transportprotocol en TLS 1.3 in één enkele UDP-handshake. Omdat browsers een eerste bezoek nog altijd via TCP (HTTP/2) starten, geeft de webserver via de HTTP-responseheader `Alt-Svc` aan dat dezelfde host ook bereikbaar is via HTTP/3 op UDP-poort 443.

| Directive / Instelling | Waarde | Functie |
| --- | --- | --- |
| `listen 443 quic reuseport;` | UDP 443 | Activeert de QUIC-listener; `reuseport` mag maar één keer per poort voorkomen |
| `http2 on;` | TCP 443 | Houdt HTTP/2 actief als fallback voor clients zonder QUIC |
| `ssl_protocols TLSv1.3;` | TLS 1.3 (of met 1.2) | QUIC vereist verplicht TLS 1.3 |
| `quic_retry on;` | `on` | Dwingt adresvalidatie af tegen UDP-amplification aanvallen |
| `ssl_early_data on;` | `on` (optioneel) | Schakelt TLS 1.3 0-RTT in; alleen gebruiken bij idempotente requests |
| `add_header Alt-Svc 'h3=":443"; ma=86400';` | 86400 seconden | Informeert browsers om 24 uur lang HTTP/3 te gebruiken |

## Configuratie en commando's

Controleer eerst of jouw Nginx-installatie versie 1.25.0 of hoger draait en gecompileerd is met `--with-http_v3_module`.

```bash safe
nginx -V 2>&1 | grep -o -- '--with-http_v3_module'
```

Open daarna UDP-poort 443 op de hostfirewall (bijvoorbeeld met `ufw`), anders valt elke browser stilzwijgend terug op HTTP/2.

```bash change
sudo ufw allow 443/udp comment 'Nginx HTTP/3 QUIC'
sudo ufw status | grep 443
```

Configureer het serverblok in `/etc/nginx/sites-available/portal.example.nl.conf`. Let op dat `reuseport` slechts in één `server`-blok per IP:poort-combinatie mag staan.

```nginx change
server {
    listen 443 quic reuseport;
    listen [::]:443 quic reuseport;
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;

    server_name portal.example.nl;

    ssl_certificate     /etc/letsencrypt/live/portal.example.nl/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/portal.example.nl/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_early_data      off;

    quic_retry on;
    quic_gso   on;

    add_header Alt-Svc 'h3=":443"; ma=86400' always;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Test de configuratie en herlaad Nginx zonder actieve sessies te verbreken.

```bash change
sudo nginx -t && sudo systemctl reload nginx
```

## Voorbeeld

Met een moderne `curl`-versie (met HTTP/3-ondersteuning) controleer je direct of zowel de `Alt-Svc`-header als een daadwerkelijke HTTP/3-verbinding werkt.

```text output
$ curl -I --http3-only https://portal.example.nl/
HTTP/3 200
server: nginx/1.26.2
date: Wed, 09 Dec 2026 10:14:22 GMT
content-type: text/html; charset=utf-8
alt-svc: h3=":443"; ma=86400
```

De eerste regel `HTTP/3 200` bevestigt dat de QUIC-handshake over UDP-poort 443 geslaagd is.

## Veelvoorkomende fouten

- UDP-poort 443 vergeten te openen in de cloud-securitygroup of firewall, waardoor `Alt-Svc` wel wordt meegestuurd maar HTTP/3-verzoeken time-outen.
- `reuseport` in meerdere virtual hosts op poort 443 zetten, wat bij `nginx -t` direct de fout `duplicate listen options for 0.0.0.0:443` oplevert.
- `add_header` in een `location`-blok gebruiken zonder `Alt-Svc` daar opnieuw op te nemen; Nginx erft `add_header` namelijk niet over naar een `location` die zelf een eigen `add_header` definieert.
- `ssl_early_data on` aanzetten voor POST-endpoints zonder replay-bescherming (`$ssl_early_data` header doorgeven en afwijzen op backend).

## Controle achteraf

Verifieer dat Nginx daadwerkelijk op UDP-poort 443 luistert en dat de HTTP/2-fallback nog intact is.

```bash safe
ss -lunp | grep ':443'
curl -I --http2 https://portal.example.nl/ | grep -i 'alt-svc'
```

---
id: appdb-nginx-security-headers-csp-hsts
title: HTTP-beveiligingsheaders (HSTS, CSP, X-Content-Type-Options, Referrer-Policy) configureren in Nginx
category: applicaties-databases
subcategory: Webservers
description: Toont hoe je essentiële HTTP-beveiligingsheaders zoals HSTS, CSP en X-Content-Type-Options centraal en zonder overschrijvingsfouten instelt in Nginx.
kind: procedure
platform: Linux / Nginx
difficulty: gemiddeld
tech: [Nginx, HTTP Security Headers, CSP, HSTS]
tags: [nginx, security-headers, hsts, csp, content-security-policy, referrer-policy, x-content-type-options, permissions-policy, hardening, xss]
wp: [P2-K1-W3, B1-K2-W2]
related: [appdb-nginx-http3-quic-configureren, appdb-cors-preflight-credentials-nginx, applicatie-tls-termination-end-to-end-tls]
status: practice
errorcodes: []
source: OWASP Secure Headers Project | https://owasp.org/www-project-secure-headers/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door HTTP-beveiligingsheaders op de reverse proxy of webserver af te dwingen verklein je het aanvalsoppervlak tegen Cross-Site Scripting (XSS), clickjacking, MIME-sniffing en SSL-stripping. Met een centrale snippet in Nginx beheer je deze headers consistent over alle applicaties heen.

## Overzicht van essentiële beveiligingsheaders

Browsers gebruiken responseheaders om het toegestane gedrag van een webpagina in te perken. Het vlaggetje `always` achter `add_header` in Nginx zorgt ervoor dat headers ook bij foutcodes zoals `404` of `500` worden meegestuurd.

| Header | Aanbevolen waarde | Bescherming tegen |
| --- | --- | --- |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Downgrade naar HTTP en SSL-stripping |
| `Content-Security-Policy` | `default-src 'self'; frame-ancestors 'none';` | XSS, ongeautoriseerde scripts en clickjacking |
| `X-Content-Type-Options` | `nosniff` | MIME-type sniffing door browsers |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Lekken van gevoelige URL-paden naar externe sites |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Ongewenst gebruik van browser-API's |

## Configuratie en commando's

Maak eerst een herbruikbaar configuratiebestand aan onder `/etc/nginx/snippets/security-headers.conf`. Test een nieuwe CSP altijd eerst met `Content-Security-Policy-Report-Only` voordat je deze afdwingt.

```nginx change
# /etc/nginx/snippets/security-headers.conf
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none';" always;
```

Neem de snippet op in het HTTPS-serverblok en voorkom dubbele headers door eventuele applicatieheaders met `proxy_hide_header` op te schonen.

```nginx change
server {
    listen 443 ssl;
    http2 on;
    server_name app.example.nl;

    ssl_certificate     /etc/letsencrypt/live/app.example.nl/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.example.nl/privkey.pem;

    server_tokens off;
    include /etc/nginx/snippets/security-headers.conf;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_hide_header X-Powered-By;
        proxy_set_header Host $host;
    }

    location /assets/ {
        root /var/www/app;
        add_header Cache-Control "public, max-age=604800, immutable";
        # Herhaal snippet omdat add_header in location de server-headers overschrijft
        include /etc/nginx/snippets/security-headers.conf;
    }
}
```

Valideer de syntaxis en herlaad de Nginx-configuratie.

```bash change
sudo nginx -t && sudo systemctl reload nginx
```

## Voorbeeld

Controleer met `curl -sI` of de headers exact één keer aanwezig zijn en of versie-informatie verborgen is.

```text output
$ curl -sI https://app.example.nl/ | grep -iE '^(http|server|strict-|content-security|x-content|referrer|permissions)'
HTTP/2 200
server: nginx
strict-transport-security: max-age=31536000; includeSubDomains
x-content-type-options: nosniff
referrer-policy: strict-origin-when-cross-origin
permissions-policy: camera=(), microphone=(), geolocation=()
content-security-policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none';
```

## Veelvoorkomende fouten

- Een losse `add_header Cache-Control` toevoegen in een `location`-blok zonder de security-snippet opnieuw te includen, waardoor alle beveiligingsheaders op dat pad plotseling verdwijnen.
- `Strict-Transport-Security` met `includeSubDomains` en een hoge `max-age` activeren terwijl een subdomein nog geen geldig TLS-certificaat heeft.
- Direct een strenge `Content-Security-Policy` aanzetten zonder inline scripts of externe fonts eerst in `Content-Security-Policy-Report-Only` te testen, waardoor de frontend breekt.
- Het trefwoord `always` weglaten, waardoor foutpagina's (`403`, `404`, `502`) zonder beveiligingsheaders worden uitgeleverd.

## Controle achteraf

Test zowel een regulier pad, een statisch pad als een niet-bestaande pagina (`404`) om te bevestigen dat de headers overal aanwezig zijn.

```bash safe
curl -sI https://app.example.nl/assets/app.css | grep -i 'x-content-type-options'
curl -sI https://app.example.nl/bestaat-niet | grep -i 'strict-transport-security'
```

---
id: appdb-nginx-geoip-ip-allowlist-toegang
title: Beheerpaden (/admin) afschermen met IP-allowlists en basic auth in Nginx
category: applicaties-databases
subcategory: Webservers
description: Beschrijft hoe je gevoelige beheerinterfaces zoals /admin in Nginx beveiligt met IP-allowlists, HTTP Basic Authentication en de satisfy-directive.
kind: procedure
platform: Linux / Nginx
difficulty: gemiddeld
tech: [Nginx, HTTP Basic Auth, IP Allowlist, htpasswd]
tags: [nginx, ip-allowlist, basic-auth, htpasswd, admin-beveiliging, satisfy, reverse-proxy, access-control, real-ip, hardening]
wp: [P2-K1-W3, B1-K2-W2]
related: [nginx-rate-limiting-limit-req-login-api, applicatie-reverse-proxy-x-forwarded-for-headers, appdb-mtls-client-certificaten-nginx]
status: practice
errorcodes: []
source: NGINX Documentation | https://nginx.org/en/docs/http/ngx_http_access_module.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerinterfaces zoals `/admin`, `/metrics` of `/phpmyadmin` vormen een populair doelwit voor brute-force aanvallen en kwetsbaarheidsscans. Door deze paden in Nginx af te schermen met een IP-allowlist in combinatie met HTTP Basic Authentication blokkeer je ongewenst verkeer al vóórdat het de applicatie bereikt.

## Werking van allow/deny en satisfy

Nginx evalueert `allow`- en `deny`-regels van boven naar beneden en stopt bij de eerste match. In combinatie met `auth_basic` bepaalt de directive `satisfy` of een bezoeker aan beide voorwaarden moet voldoen (`all`) of dat één van beide volstaat (`any`).

| Directive | Instelling | Gedrag |
| --- | --- | --- |
| `allow 198.51.100.0/24;` | Kantoor- of VPN-subnet | Staat toegang toe vanaf dit IP-bereik |
| `deny all;` | Standaardafwijzing | Blokkeert alle overige IP-adressen met HTTP `403` |
| `satisfy all;` | Defense-in-depth | Vereist zowel een toegestaan IP-adres als een geldig wachtwoord |
| `satisfy any;` | Flexibele toegang | Toegestaan IP komt direct door; extern IP krijgt wachtwoordprompt |
| `set_real_ip_from` | Proxy-IP | Zorgt dat Nginx achter een load balancer het echte client-IP evalueert |

## Configuratie en commando's

Installeer `apache2-utils` (Debian/Ubuntu) of `httpd-tools` (RHEL) en maak een wachtwoordbestand aan met bcrypt-hashing (`-B`). Gebruik alleen de vlag `-c` bij het aanmaken van het bestand.

```bash change
sudo apt-get update && sudo apt-get install -y apache2-utils
sudo htpasswd -cB /etc/nginx/.htpasswd_admin beheerder
sudo chown root:www-data /etc/nginx/.htpasswd_admin
sudo chmod 640 /etc/nginx/.htpasswd_admin
```

Voeg een specifiek `location`-blok toe in de Nginx-vhost. Als Nginx achter een eigen load balancer staat, configureer dan ook `set_real_ip_from` en `real_ip_header` zodat niet het interne proxy-IP wordt gecontroleerd.

```nginx change
server {
    listen 443 ssl;
    http2 on;
    server_name portal.example.nl;

    # Alleen gebruiken als Nginx achter een vertrouwde reverse proxy staat
    set_real_ip_from 10.10.0.5;
    real_ip_header X-Forwarded-For;
    real_ip_recursive on;

    location /admin {
        satisfy all;

        allow 198.51.100.25;      # Vast beheer-IP
        allow 203.0.113.0/28;     # Kantoor-VPN
        deny all;

        auth_basic "Beveiligde beheeromgeving";
        auth_basic_user_file /etc/nginx/.htpasswd_admin;

        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

Controleer de configuratie en herlaad Nginx.

```bash change
sudo nginx -t && sudo systemctl reload nginx
```

## Voorbeeld

Een verzoek vanaf een niet-toegestaan IP-adres wordt direct geweigerd met `403 Forbidden`, terwijl een toegestaan IP zonder inloggegevens een `401 Unauthorized` ontvangt.

```text output
$ curl -s -o /dev/null -w "%{http_code}\n" https://portal.example.nl/admin
401

$ curl -s -u beheerder:<wachtwoord> -o /dev/null -w "%{http_code}\n" https://portal.example.nl/admin
200
```

## Veelvoorkomende fouten

- `deny all;` vergeten onder de `allow`-regels, waardoor iedereen alsnog toegang heeft.
- Het `.htpasswd`-bestand opslaan binnen `/var/www/` (de webroot), waardoor bezoekers het bestand mogelijk kunnen downloaden.
- `auth_basic` gebruiken over onversleutelde HTTP (poort 80), waarbij gebruikersnaam en wachtwoord in Base64 leesbaar over het netwerk gaan.
- Nginx achter Cloudflare of een interne load balancer draaien zonder `set_real_ip_from`, waardoor alle verzoeken hetzelfde proxy-IP lijken te hebben en de allowlist niet werkt.

## Controle achteraf

Controleer de bestandsrechten op het wachtwoordbestand en verifieer in de access-log dat geweigerde pogingen netjes als `401` of `403` worden geregistreerd.

```bash safe
ls -l /etc/nginx/.htpasswd_admin
sudo tail -n 10 /var/log/nginx/error.log | grep -E 'access forbidden|user .* was not found'
```

---
id: appdb-nginx-modsecurity-waf-owasp-crs
title: ModSecurity WAF met OWASP Core Rule Set (CRS) inschakelen op Nginx in detectiemodus
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je ModSecurity v3 met de OWASP Core Rule Set op Nginx activeert in DetectionOnly-modus om aanvallen te loggen zonder vals-positieve blokkades.
kind: procedure
platform: Linux / Nginx
difficulty: gevorderd
tech: [Nginx, ModSecurity, OWASP CRS, WAF]
tags: [nginx, modsecurity, waf, owasp-crs, detectiononly, sqli, xss, anomaly-scoring, audit-log, security]
wp: [P2-K1-W3, B1-K2-W2]
related: [appdb-nginx-security-headers-csp-hsts, nginx-rate-limiting-limit-req-login-api, appdb-nginx-geoip-ip-allowlist-toegang]
status: practice
errorcodes: []
source: OWASP CRS Documentation | https://coreruleset.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Web Application Firewall (WAF) inspecteert HTTP-verkeer op bekende aanvalspatronen zoals SQL-injectie (SQLi), Cross-Site Scripting (XSS) en Remote Code Execution (RCE). Door ModSecurity v3 met de OWASP Core Rule Set (CRS) eerst in `DetectionOnly`-modus te draaien, breng je vals-positieve meldingen in kaart voordat je blokkering activeert.

## Werking van ModSecurity en OWASP CRS

ModSecurity werkt op Nginx via de dynamische connector-module (`ngx_http_modsecurity_module.so`). De OWASP CRS gebruikt een anomaly-scoring model: elke geraakte regel verhoogt een risicoscore. Zodra de totale score de drempelwaarde (standaard 5 voor inkomend verkeer) overschrijdt, wordt het verzoek gelogd of — in blokkeringsmodus — afgewezen met HTTP `403`.

| Instelling | Waarde | Betekenis |
| --- | --- | --- |
| `SecRuleEngine DetectionOnly` | Detectiemodus | Logt overtredingen zonder verzoeken te blokkeren |
| `SecRuleEngine On` | Blokkeringsmodus | Blokkeert verzoeken die de anomaly-drempel overschrijden |
| `SecAuditEngine RelevantOnly` | Audit-logging | Schrijft alleen verdachte of foutieve transacties naar de audit-log |
| `SecAuditLogFormat JSON` | JSON-uitvoer | Maakt doorsturen naar een SIEM of logserver eenvoudig |
| `Paranoia Level` (`PL1`-`PL4`) | Start met `PL1` | Hoe hoger het niveau, hoe strenger de inspectie en hoe meer false positives |

## Configuratie en commando's

Installeer op Debian/Ubuntu de ModSecurity-module en de OWASP CRS-regels (of gebruik de pakketten van je distributie) en activeer de basisconfiguratie.

```bash change
sudo apt-get update
sudo apt-get install -y libnginx-mod-http-modsecurity modsecurity-crs
sudo cp /etc/modsecurity/modsecurity.conf-recommended /etc/modsecurity/modsecurity.conf
```

Controleer dat `SecRuleEngine` op `DetectionOnly` staat en schakel JSON-auditlogging in binnen `/etc/modsecurity/modsecurity.conf`.

```ini change
# Fragment in /etc/modsecurity/modsecurity.conf
SecRuleEngine DetectionOnly
SecRequestBodyAccess On
SecAuditEngine RelevantOnly
SecAuditLogRelevantStatus "^(?:5|4(?!04))"
SecAuditLogType Serial
SecAuditLog /var/log/nginx/modsec_audit.log
SecAuditLogFormat JSON
```

Maak een hoofd-includebestand `/etc/nginx/modsec/main.conf` aan dat zowel ModSecurity als de OWASP CRS inlaadt.

```ini change
# /etc/nginx/modsec/main.conf
Include /etc/modsecurity/modsecurity.conf
Include /etc/modsecurity/crs/crs-setup.conf
Include /usr/share/modsecurity-crs/rules/*.conf
```

Activeer de WAF in het Nginx-serverblok en herlaad de service.

```nginx change
server {
    listen 443 ssl;
    http2 on;
    server_name app.example.nl;

    modsecurity on;
    modsecurity_rules_file /etc/nginx/modsec/main.conf;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
    }
}
```

```bash change
sudo nginx -t && sudo systemctl reload nginx
```

## Voorbeeld

Simuleer een onschadelijke testaanval op een querystring om te verifiëren dat OWASP CRS de melding registreert zonder het verzoek te blokkeren.

```text output
$ curl -s -o /dev/null -w "%{http_code}\n" "https://app.example.nl/?id=1' OR '1'='1"
200

$ sudo grep -o '"message":"[^"]*"' /var/log/nginx/modsec_audit.log | tail -n 2
"message":"SQL Injection Attack Detected via libinjection"
"message":"Inbound Anomaly Score Exceeded (Total Score: 5)"
```

De statuscode bleef `200` dankzij `DetectionOnly`, terwijl de audit-log de exacte CRS-regel en anomaly-score vastlegde.

## Veelvoorkomende fouten

- Direct starten met `SecRuleEngine On` op een bestaande productieapplicatie, waardoor legitieme formulieren met HTML of JSON onverwacht een `403` krijgen.
- `modsec_audit.log` niet opnemen in `logrotate`, waardoor de schijf op `/var/log` volloopt bij scans of hoog verkeersvolume.
- De `REQUEST-900-EXCLUSION-RULES-BEFORE-CRS.conf` niet gebruiken voor tuning, maar direct in de standaard CRS-bestanden editen die bij een pakketupdate worden overschreven.
- De Nginx-module versie niet laten aansluiten op de geïnstalleerde Nginx-versie, wat leidt tot een opstartfout op `load_module`.

## Controle achteraf

Controleer of de dynamische module geladen is en of het audit-logbestand schrijfbaar is voor de Nginx-worker.

```bash safe
sudo nginx -T 2>/dev/null | grep -E 'modsecurity|ngx_http_modsecurity'
ls -lh /var/log/nginx/modsec_audit.log
```

---
id: appdb-apache-mod-proxy-balancer-cluster
title: Apache HTTPD configureren als reverse proxy en load balancer met mod_proxy_balancer
category: applicaties-databases
subcategory: Webservers
description: Toont hoe je Apache HTTPD inricht als HTTP-load balancer met mod_proxy_balancer, healthchecks, sticky sessions en het beveiligde balancer-manager overzicht.
kind: procedure
platform: Linux / Apache
difficulty: gemiddeld
tech: [Apache HTTPD, mod_proxy_balancer, Load Balancing, Reverse Proxy]
tags: [apache, mod_proxy, mod_proxy_balancer, load-balancer, reverse-proxy, sticky-sessions, healthcheck, cluster, lbmethod_byrequests, balancer-manager]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-apache-virtualhost-mpm-event-beheer, reverse-proxy-load-balancing-concept, applicatie-reverse-proxy-x-forwarded-for-headers]
status: practice
errorcodes: []
source: Apache HTTP Server Documentation | https://httpd.apache.org/docs/2.4/mod/mod_proxy_balancer.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `mod_proxy_balancer` verdeelt Apache HTTPD binnenkomend webverkeer over meerdere backend-applicatieservers. Je verhoogt daarmee de beschikbaarheid en capaciteit en kunt backends tijdens onderhoud gecontroleerd uit de pool halen.

## Werking en balancer-parameters

Apache gebruikt een `<Proxy "balancer://...">`-blok om backend-members te definiëren. Per member stel je parameters in voor gewicht, fail-over en sessiebinding (sticky sessions). De verdeling wordt bepaald door een algoritmemodule zoals `lbmethod_byrequests` of `lbmethod_bybusyness`.

| Parameter | Voorbeeldwaarde | Betekenis |
| --- | --- | --- |
| `lbmethod` | `byrequests` of `bybusyness` | Verdeelt op aantal verzoeken of op minst bezette backend |
| `loadfactor` | `1` tot `100` | Relatief gewicht van een backend-server binnen de pool |
| `retry` | `30` (seconden) | Wachttijd voordat een uitgevallen backend opnieuw wordt getest |
| `timeout` | `15` (seconden) | Maximale wachttijd op antwoord van de backend |
| `status=+H` | Hot standby | Backend ontvangt alleen verkeer als alle primaire nodes uitvallen |
| `stickysession` | `JSESSIONID` of `ROUTEID` | Koppelt een gebruiker via cookie aan dezelfde backend |

## Configuratie en commando's

Schakel op Debian/Ubuntu de benodigde proxy- en balancermodules in.

```bash change
sudo a2enmod proxy proxy_http proxy_balancer lbmethod_byrequests headers slotmem_shm
```

Definieer de balancer-pool en de VirtualHost in `/etc/apache2/sites-available/app-cluster.conf`. Scherm `/balancer-manager` altijd strikt af op beheer-IP.

```apache change
<VirtualHost *:443>
    ServerName app.example.nl

    SSLEngine on
    SSLCertificateFile    /etc/letsencrypt/live/app.example.nl/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/app.example.nl/privkey.pem

    ProxyPreserveHost On
    RequestHeader set X-Forwarded-Proto "https"

    Header add Set-Cookie "ROUTEID=.%{BALANCER_WORKER_ROUTE}e; path=/; HttpOnly; Secure" env=BALANCER_ROUTE_CHANGED

    <Proxy "balancer://appcluster">
        BalancerMember "http://10.20.0.11:8080" route=node1 loadfactor=2 retry=30 timeout=15
        BalancerMember "http://10.20.0.12:8080" route=node2 loadfactor=1 retry=30 timeout=15
        BalancerMember "http://10.20.0.13:8080" route=standby status=+H
        ProxySet lbmethod=byrequests stickysession=ROUTEID
    </Proxy>

    ProxyPass        /balancer-manager !
    ProxyPass        / balancer://appcluster/
    ProxyPassReverse / balancer://appcluster/

    <Location "/balancer-manager">
        SetHandler balancer-manager
        Require ip 198.51.100.25
    </Location>
</VirtualHost>
```

Test de configuratie en herlaad Apache.

```bash change
sudo apache2ctl configtest && sudo systemctl reload apache2
```

## Voorbeeld

Controleer met `curl` of de `ROUTEID`-cookie wordt gezet en of verzoeken netjes door de backend worden beantwoord.

```text output
$ curl -sI https://app.example.nl/ | grep -iE '^(http|set-cookie)'
HTTP/2 200
set-cookie: ROUTEID=.node1; path=/; HttpOnly; Secure
```

Bij vervolgverzoeken met dezelfde cookie stuurt Apache de client consequent naar `node1`, zolang die node gezond is.

## Veelvoorkomende fouten

- `ProxyPass /balancer-manager !` vergeten vóór `ProxyPass / balancer://appcluster/`, waardoor de beheerpagina zelf naar de backend wordt doorgestuurd en een `404` geeft.
- `slotmem_shm` niet inschakelen; zonder gedeeld geheugen start `mod_proxy_balancer` niet op in Apache 2.4.
- `ProxyPreserveHost On` vergeten bij backends die absolute URL's genereren, waardoor redirects naar het interne IP (`10.20.0.11:8080`) verwijzen.
- `/balancer-manager` openbaar laten staan zonder `Require ip`, waardoor aanvallers backends kunnen uitschakelen of omleiden.

## Controle achteraf

Verifieer dat alle vereiste modules geladen zijn en dat een uitvaltest op één backend-node automatisch wordt opgevangen door de tweede node.

```bash safe
sudo apache2ctl -M | grep -E 'proxy|lbmethod|slotmem'
sudo tail -n 20 /var/log/apache2/error.log | grep -i balancer
```

---
id: appdb-apache-htaccess-vs-vhost-prestaties
title: Waarom AllowOverride None in Apache VirtualHost sneller en veiliger is dan .htaccess
category: applicaties-databases
subcategory: Webservers
description: Legt uit welke prestatie- en beveiligingsnadelen .htaccess-bestanden veroorzaken en hoe je regels veilig migreert naar de VirtualHost met AllowOverride None.
kind: concept
platform: Linux / Apache
difficulty: gemiddeld
tech: [Apache HTTPD, VirtualHost, AllowOverride, .htaccess]
tags: [apache, htaccess, allowoverride, virtualhost, prestaties, schijf-io, hardening, mod_rewrite, configuratie, tuning]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-apache-virtualhost-mpm-event-beheer, appdb-apache-mod-proxy-balancer-cluster, appdb-nginx-security-headers-csp-hsts]
status: practice
errorcodes: []
source: Apache HTTP Server Documentation | https://httpd.apache.org/docs/2.4/howto/htaccess.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel PHP-applicaties leveren standaard een `.htaccess`-bestand mee voor URL-rewrites en toegangscontrole. In productieomgevingen waar je zelf root-toegang tot Apache hebt, levert het uitschakelen van `.htaccess` met `AllowOverride None` merkbaar lagere I/O-belasting en betere beveiliging op.

## Technische vergelijking: .htaccess versus VirtualHost

Zodra `AllowOverride` niet op `None` staat, controleert Apache bij elk afzonderlijk HTTP-verzoek elke bovenliggende map op de schijf op de aanwezigheid van een `.htaccess`-bestand. Bij een pad als `/var/www/site/public/assets/img/logo.png` voert Apache dus zeven `stat()`/`open()`-systeemaanroepen uit én herparst het eventuele gevonden bestanden per request.

| Aspect | `.htaccess` (`AllowOverride All`) | `VirtualHost` (`AllowOverride None`) |
| --- | --- | --- |
| Bestands-I/O per request | Zoekt in elke map langs het pad naar `.htaccess` | Nul extra `stat()`-calls voor configuratie |
| Configuratie parsen | Bij elk HTTP-verzoek opnieuw ingelezen | Eén keer in geheugen geladen bij start/reload |
| Foutafhandeling | Typfout veroorzaakt direct HTTP `500` voor bezoekers | Vooraf gevalideerd met `apache2ctl configtest` |
| Beveiligingsrisico | Schrijfrechten in webroot kunnen Apache-regels aanpassen | Alleen beheerders met root-rechten wijzigen config |
| Versiebeheer | Vaak verspreid over applicatiemappen | Centraal onder `/etc/apache2/sites-available/` |

## Configuratie en commando's

Inventariseer eerst welke `.htaccess`-bestanden actief zijn binnen je webroot.

```bash safe
find /var/www/app -name ".htaccess" -type f
```

Verplaats de regels uit `/var/www/app/public/.htaccess` (zoals een Laravel- of Symfony-frontcontroller rewrite) naar een `<Directory>`-blok in de VirtualHost en stel `AllowOverride None` in.

```apache change
<VirtualHost *:443>
    ServerName portal.example.nl
    DocumentRoot /var/www/app/public

    SSLEngine on
    SSLCertificateFile    /etc/letsencrypt/live/portal.example.nl/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/portal.example.nl/privkey.pem

    <Directory /var/www/app/public>
        Options -Indexes +FollowSymLinks
        AllowOverride None
        Require all granted

        RewriteEngine On
        RewriteCond %{REQUEST_FILENAME} !-d
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteRule ^ index.php [L]
    </Directory>
</VirtualHost>
```

Test de configuratie, herlaad Apache en hernoem het oude `.htaccess`-bestand zodat er geen verwarring ontstaat bij toekomstige updates.

```bash change
sudo apache2ctl configtest && sudo systemctl reload apache2
sudo mv /var/www/app/public/.htaccess /var/www/app/public/.htaccess.disabled
```

## Voorbeeld

Met `strace` op een test-worker zie je het verschil in systeemaanroepen direct terug: bij `AllowOverride None` verdwijnen alle `openat(..., ".htaccess")` lookups volledig.

```text output
# Voor migratie (AllowOverride All):
openat(AT_FDCWD, "/.htaccess", O_RDONLY|O_CLOEXEC) = -1 ENOENT
openat(AT_FDCWD, "/var/.htaccess", O_RDONLY|O_CLOEXEC) = -1 ENOENT
openat(AT_FDCWD, "/var/www/.htaccess", O_RDONLY|O_CLOEXEC) = -1 ENOENT
openat(AT_FDCWD, "/var/www/app/public/.htaccess", O_RDONLY|O_CLOEXEC) = 14

# Na migratie (AllowOverride None):
(geen .htaccess lookups meer in strace-uitvoer)
```

## Veelvoorkomende fouten

- `RewriteRule`-paden rechtstreeks kopiëren naar `<VirtualHost>` buiten een `<Directory>`-blok; binnen `<VirtualHost>` beginnen URL-paden met een voorafgaande slash (`/`), terwijl ze binnen `<Directory>` relatief zijn aan die map.
- Vergeten om bij een CMS-update (zoals WordPress of Drupal) te controleren of nieuwe `.htaccess`-beveiligingsregels zijn toegevoegd die nu ook in de VirtualHost moeten komen.
- `AllowOverride None` instellen in één `<Directory>`-blok, terwijl een bovenliggend blok of `apache2.conf` nog `AllowOverride All` bevat op een diepere submap.

## Controle achteraf

Controleer de effectieve configuratie en verifieer dat URL-routing en blokkades nog precies zo werken als vóór de migratie.

```bash safe
sudo apache2ctl -S
curl -sI https://portal.example.nl/dashboard | head -n 5
```

---
id: appdb-certbot-acme-automatische-vernieuwing
title: TLS-certificaten automatiseren met Certbot, ACME HTTP-01/DNS-01 en deploy-hooks
category: applicaties-databases
subcategory: Webservers
description: Beschrijft hoe je Let's Encrypt TLS-certificaten betrouwbaar automatiseert met Certbot, de juiste ACME-challenge kiest en services veilig herlaadt via deploy-hooks.
kind: procedure
platform: Linux / Certbot
difficulty: gemiddeld
tech: [Certbot, ACME, Let's Encrypt, Systemd]
tags: [certbot, acme, lets-encrypt, tls, ssl-vernieuwing, http-01, dns-01, deploy-hook, systemd-timer, automatisering]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-tls-termination-end-to-end-tls, appdb-nginx-http3-quic-configureren, appdb-mtls-client-certificaten-nginx]
status: practice
errorcodes: []
source: EFF Certbot Documentation | https://eff-certbot.readthedocs.io/en/latest/using.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verlopen TLS-certificaten zijn een van de meest voorkomende oorzaken van ongeplande uitval. Met Certbot, een passende ACME-challenge en een schone `--deploy-hook` vernieuw je certificaten volledig automatisch en herlaad je alleen de benodigde services nadat een vernieuwing echt heeft plaatsgevonden.

## HTTP-01 versus DNS-01 challenge

ACME-servers (zoals Let's Encrypt) vereisen bewijs van domeinbeheer voordat ze een certificaat uitgeven. Kies de challenge-methode op basis van netwerkbereikbaarheid en of je wildcard-certificaten (`*.example.nl`) nodig hebt.

| Kenmerk | HTTP-01 (`webroot` / `nginx`) | DNS-01 (`dns-*` plugin) |
| --- | --- | --- |
| Benodigde poort | Publieke HTTP-poort 80 vereist | Geen publieke HTTP-poort nodig |
| Wildcard-certificaten | Niet ondersteund | Wel ondersteund (`*.example.nl`) |
| Interne / privéservers | Niet bruikbaar zonder externe proxy | Zeer geschikt voor interne hosts |
| Automatisering | Geen API-keys nodig | Vereist DNS-API-token met beperkte rechten |

## Configuratie en commando's

Vraag voor een publieke webserver een certificaat aan via `webroot` (zonder dat Certbot automatisch je Nginx-configuratie herschrijft) en koppel een `deploy-hook` die Nginx herlaadt.

```bash change
sudo mkdir -p /var/www/acme-challenge
sudo certbot certonly --webroot \
  -w /var/www/acme-challenge \
  -d portal.example.nl \
  --email beheer@example.nl \
  --agree-tos --non-interactive \
  --deploy-hook "systemctl reload nginx"
```

Zorg dat Nginx het pad `/.well-known/acme-challenge/` op poort 80 direct bedient voordat overig verkeer wordt omgeleid naar HTTPS.

```nginx change
server {
    listen 80;
    listen [::]:80;
    server_name portal.example.nl;

    location ^~ /.well-known/acme-challenge/ {
        root /var/www/acme-challenge;
        default_type "text/plain";
    }

    location / {
        return 301 https://$host$request_uri;
    }
}
```

Voor een intern domein of wildcard gebruik je een DNS-01 plugin (bijvoorbeeld Cloudflare of RFC2136) met een credentials-bestand dat alleen door `root` leesbaar is (`chmod 600`).

```bash change
sudo chmod 600 /etc/letsencrypt/dns-credentials.ini
sudo certbot certonly --dns-rfc2136 \
  --dns-rfc2136-credentials /etc/letsencrypt/dns-credentials.ini \
  -d "intern.example.nl" -d "*.intern.example.nl" \
  --deploy-hook "systemctl reload nginx"
```

Test de volledige vernieuwingsketen altijd met `--dry-run` tegen de Let's Encrypt staging-omgeving.

```bash safe
sudo certbot renew --dry-run
```

## Voorbeeld

Een geslaagde dry-run bevestigt dat zowel de ACME-validatie als de vernieuwingsconfiguratie foutloos werken zonder productie-rate-limits aan te spreken.

```text output
Processing /etc/letsencrypt/renewal/portal.example.nl.conf
- - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
Account registered.
Simulating renewal of an existing certificate for portal.example.nl

Congratulations, all simulated renewals succeeded:
  /etc/letsencrypt/live/portal.example.nl/fullchain.pem (success)
```

## Veelvoorkomende fouten

- Poort 80 volledig dichtzetten in de firewall terwijl `HTTP-01` wordt gebruikt; Let's Encrypt start de validatie altijd op HTTP-poort 80.
- `systemctl restart nginx` in een cronjob zetten in plaats van een `--deploy-hook` met `reload`, waardoor Nginx onnodig herstart en actieve verbindingen verbreekt.
- Herhaaldelijk tegen de productie-API testen bij configuratiefouten, waardoor je tegen de Let's Encrypt rate limits aanloopt (gebruik altijd `--staging` of `--dry-run`).
- Vergeten een herlaad-hook toe te voegen voor secundaire services zoals PostgreSQL, Postfix of HAProxy die hetzelfde certificaat gebruiken.

## Controle achteraf

Controleer of de `systemd`-timer van Certbot actief is en bekijk de vervaldatum van de uitgegeven certificaten.

```bash safe
systemctl list-timers | grep certbot
sudo certbot certificates
```

---
id: appdb-mtls-client-certificaten-nginx
title: Mutual TLS (mTLS) clientcertificaat-authenticatie configureren in Nginx
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je wederzijdse TLS-authenticatie (mTLS) instelt op Nginx met een eigen vertrouwde CA, optionele CRL-controle en client-DN forwarding naar de backend.
kind: procedure
platform: Linux / Nginx
difficulty: gevorderd
tech: [Nginx, mTLS, X.509, OpenSSL]
tags: [nginx, mtls, mutual-tls, client-certificaat, pki, crl, ssl_verify_client, m2m, zero-trust, authenticatie]
wp: [P2-K1-W3, B1-K2-W2]
related: [applicatie-tls-termination-end-to-end-tls, applicatie-certificaat-pinning-m2m-koppelingen, appdb-nginx-geoip-ip-allowlist-toegang]
status: practice
errorcodes: []
source: NGINX Documentation | https://nginx.org/en/docs/http/ngx_http_ssl_module.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij standaard TLS bewijst alleen de server zijn identiteit aan de client. Met Mutual TLS (mTLS) moet ook de client een geldig, door jouw vertrouwde Certificate Authority (CA) ondertekend clientcertificaat tonen. Dit is de standaard voor machine-to-machine (M2M) API's en interne beheerkoppelingen.

## Werking en Nginx-directives voor mTLS

Tijdens de TLS-handshake vraagt Nginx het clientcertificaat op en valideert de handtekening tegen het bestand in `ssl_client_certificate`. Optioneel controleert Nginx tegen een Certificate Revocation List (`ssl_crl`) of het certificaat niet voortijdig is ingetrokken.

| Directive | Waarde | Effect |
| --- | --- | --- |
| `ssl_client_certificate` | Pad naar CA-bundle (`.pem`) | Bepaalt welke CA('s) clientcertificaten mogen ondertekenen |
| `ssl_verify_client` | `on` of `optional` | `on` weigert direct zonder geldig certificaat (`400`); `optional` laat per `location` filteren |
| `ssl_verify_depth` | `1` of `2` | Maximale ketendiepte (1 voor directe CA, 2 met intermediate CA) |
| `ssl_crl` | Pad naar `.crl`-bestand | Weigert ingetrokken clientcertificaten direct op de proxy |
| `$ssl_client_s_dn` | Nginx-variabele | Bevat de Subject Distinguished Name (bijv. `CN=billing-service`) |

## Configuratie en commando's

Plaats het publieke CA-certificaat (nooit de privésleutel van de CA) onder `/etc/nginx/certs/client-ca.crt` en configureer mTLS in de Nginx-vhost.

```nginx change
server {
    listen 443 ssl;
    http2 on;
    server_name api-intern.example.nl;

    ssl_certificate     /etc/letsencrypt/live/api-intern.example.nl/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api-intern.example.nl/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;

    ssl_client_certificate /etc/nginx/certs/client-ca.crt;
    ssl_crl                /etc/nginx/certs/client-ca.crl;
    ssl_verify_client      on;
    ssl_verify_depth       2;

    location / {
        proxy_pass http://127.0.0.1:9000;
        proxy_set_header Host $host;
        proxy_set_header X-SSL-Client-Verify $ssl_client_verify;
        proxy_set_header X-SSL-Client-DN     $ssl_client_s_dn;
        proxy_set_header X-SSL-Client-Serial $ssl_client_serial;
    }
}
```

Test de configuratie en herlaad Nginx.

```bash change
sudo nginx -t && sudo systemctl reload nginx
```

Test de verbinding met `curl` door zowel een verzoek zonder certificaat als een verzoek mét clientcertificaat en privésleutel uit te voeren.

```bash safe
curl -s -o /dev/null -w "%{http_code}\n" https://api-intern.example.nl/health
curl --cert /opt/certs/billing-client.crt --key /opt/certs/billing-client.key \
  https://api-intern.example.nl/health
```

## Voorbeeld

Zonder geldig clientcertificaat geeft Nginx direct een HTTP `400` (Nginx-specifieke code `496` in de log) terug; met een geldig certificaat slaagt het verzoek.

```text output
$ curl -s -o /dev/null -w "%{http_code}\n" https://api-intern.example.nl/health
400

$ curl -s --cert /opt/certs/billing-client.crt --key /opt/certs/billing-client.key https://api-intern.example.nl/health
{"status":"ok","client":"CN=billing-service,O=Example"}
```

## Veelvoorkomende fouten

- Een publieke CA-bundle (zoals systeem-CA's) opgeven bij `ssl_client_certificate`, waardoor elk willekeurig publiek certificaat geaccepteerd zou worden.
- `ssl_verify_depth 1` laten staan wanneer clientcertificaten zijn uitgegeven door een Intermediate CA onder een Root CA, waardoor geldige certificaten toch worden afgewezen.
- Een verlopen CRL-bestand (`Next Update` in het verleden) niet verversen; Nginx weigert dan álle clientcertificaten totdat de CRL is vernieuwd.
- De header `X-SSL-Client-DN` op de backend vertrouwen zonder ervoor te zorgen dat de backend alleen bereikbaar is via Nginx (anders kan een aanvaller de header spoofen).

## Controle achteraf

Inspecteer het gebruikte clientcertificaat en controleer in de Nginx-access-log of `$ssl_client_verify` de waarde `SUCCESS` oplevert.

```bash safe
openssl x509 -in /opt/certs/billing-client.crt -noout -subject -issuer -dates
sudo tail -n 10 /var/log/nginx/error.log | grep -i 'client SSL certificate'
```

---
id: appdb-http-compression-brotli-gzip-tuning
title: Brotli en Gzip compressie afstemmen op webservers voor tekst, JSON en SVG
category: applicaties-databases
subcategory: Webservers
description: Toont hoe je Brotli en Gzip optimaal configureert in Nginx voor tekst-, JSON- en SVG-responses zonder CPU-verspilling op al gecomprimeerde media.
kind: procedure
platform: Linux / Nginx
difficulty: gemiddeld
tech: [Nginx, Brotli, Gzip, HTTP]
tags: [nginx, brotli, gzip, compressie, performance, content-encoding, vary-header, json, svg, webserver-tuning]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-http-caching-etag-cache-control, appdb-nginx-http3-quic-configureren, appdb-nginx-security-headers-csp-hsts]
status: practice
errorcodes: []
source: NGINX Documentation | https://nginx.org/en/docs/http/ngx_http_gzip_module.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Goed afgestemde HTTP-compressie verkleint HTML-, CSS-, JavaScript-, JSON- en SVG-responses vaak met 65 tot 85 procent. Door Brotli (voor moderne HTTPS-browsers) te combineren met Gzip als universele fallback verlaag je de bandbreedte en laadtijd zonder de CPU van de webserver te overbelasten.

## Balans tussen compressieniveau en CPU

Hogere compressieniveaus leveren maar een kleine extra besparing op tegen een sterk stijgend CPU-verbruik bij dynamische responses. Voor statische bestanden kun je vooraf gecomprimeerde `.br`- en `.gz`-bestanden serveren (`brotli_static` / `gzip_static`) op het hoogste niveau zonder runtime-CPU-kosten.

| Instelling | Dynamisch verkeer | Statische assets (pre-compressed) |
| --- | --- | --- |
| Brotli-niveau | `brotli_comp_level 4;` of `5;` | Niveau `11` tijdens build (`brotli_static on;`) |
| Gzip-niveau | `gzip_comp_level 5;` | Niveau `9` tijdens build (`gzip_static on;`) |
| Minimale grootte | `1024` bytes (`min_length`) | Geen drempel nodig bij `.br`/`.gz` |
| Te comprimeren types | `text/*`, `application/json`, `image/svg+xml`, `application/javascript` | Zelfde tekstgebaseerde MIME-types |
| Niet comprimeren | `image/jpeg`, `image/webp`, `video/*`, `application/pdf`, `.woff2` | Al gecomprimeerd; extra werk is zinloos |

## Configuratie en commando's

Installeer op Debian/Ubuntu de Brotli-module voor Nginx (indien nog niet aanwezig) en maak een centrale compressieconfiguratie aan in `/etc/nginx/conf.d/compression.conf`.

```bash change
sudo apt-get update && sudo apt-get install -y libnginx-mod-http-brotli-filter libnginx-mod-http-brotli-static
```

```nginx change
# /etc/nginx/conf.d/compression.conf
gzip on;
gzip_vary on;
gzip_proxied any;
gzip_comp_level 5;
gzip_min_length 1024;
gzip_types
    text/plain
    text/css
    text/xml
    application/json
    application/javascript
    application/xml
    application/rss+xml
    image/svg+xml;

brotli on;
brotli_static on;
brotli_comp_level 5;
brotli_min_length 1024;
brotli_types
    text/plain
    text/css
    text/xml
    application/json
    application/javascript
    application/xml
    application/rss+xml
    image/svg+xml;
```

Test en herlaad de Nginx-configuratie.

```bash change
sudo nginx -t && sudo systemctl reload nginx
```

## Voorbeeld

Controleer met `curl` of de server `content-encoding: br` kiest wanneer de client Brotli ondersteunt, en netjes terugvalt op `gzip` bij oudere clients.

```text output
$ curl -sI -H "Accept-Encoding: br, gzip" https://app.example.nl/api/status | grep -iE '^(content-type|content-encoding|vary)'
content-type: application/json
content-encoding: br
vary: Accept-Encoding

$ curl -sI -H "Accept-Encoding: gzip" https://app.example.nl/api/status | grep -iE '^(content-type|content-encoding|vary)'
content-type: application/json
content-encoding: gzip
vary: Accept-Encoding
```

## Veelvoorkomende fouten

- `brotli_comp_level 11` instellen voor dynamische API-responses, waardoor elke JSON-call tientallen milliseconden extra CPU-tijd kost en de doorvoer instort.
- `gzip_vary on` vergeten, waardoor een tussenliggende cache of CDN een gecomprimeerde response kan uitserveren aan een client die geen compressie ondersteunt.
- Afbeeldingen (`.jpg`, `.png`, `.webp`) of gecomprimeerde archieven toevoegen aan `gzip_types`, wat alleen CPU verspilt en bestanden soms zelfs iets groter maakt.
- `gzip_proxied any` vergeten op een reverse proxy, waardoor antwoorden van een upstream-applicatie met een `Via`-header standaard niet worden gecomprimeerd.

## Controle achteraf

Vergelijk de overgedragen bestandsgrootte met en zonder compressie op een JSON- of JavaScript-bestand.

```bash safe
curl -s -o /dev/null -w "ongecomprimeerd: %{size_download} bytes\n" https://app.example.nl/assets/bundle.js
curl -s -H "Accept-Encoding: br" -o /dev/null -w "brotli: %{size_download} bytes\n" https://app.example.nl/assets/bundle.js
```

---
id: appdb-cors-preflight-credentials-nginx
title: Complexe CORS-configuraties met credentials en preflight-caching veilig inrichten op de proxy
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je in Nginx een dynamische Origin-allowlist, Access-Control-Allow-Credentials en OPTIONS preflight-caching veilig configureert zonder wildcard-lekken.
kind: procedure
platform: Linux / Nginx
difficulty: gevorderd
tech: [Nginx, CORS, HTTP, Reverse Proxy]
tags: [nginx, cors, preflight, options, credentials, allow-origin, vary-origin, api-gateway, reverse-proxy, security]
wp: [P2-K1-W3, B1-K2-W2]
related: [applicatie-cors-fouten-begrijpen-oplossen, appdb-nginx-security-headers-csp-hsts, applicatie-reverse-proxy-x-forwarded-for-headers]
status: practice
errorcodes: []
source: MDN Web Docs | https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een frontend-applicatie (bijvoorbeeld `https://app.example.nl`) met cookies of `Authorization`-headers een API op een ander domein (`https://api.example.nl`) aanroept, dwingt de browser strikte Cross-Origin Resource Sharing (CORS)-regels af. In deze procedure richt je een veilige allowlist met `map`, `credentials` en preflight-caching in op Nginx.

## Belangrijkste CORS-regels bij credentials

Zodra `Access-Control-Allow-Credentials: true` actief is, verbiedt de browser een wildcard (`*`) voor `Access-Control-Allow-Origin`. Je mag de inkomende `$http_origin` ook nooit blindelings terugkaatsen, omdat anders elk kwaadaardig domein geauthenticeerde API-calls kan uitvoeren. Gebruik daarom altijd een expliciete `map`-allowlist in Nginx en stuur `Vary: Origin` mee.

| Header | Waarde | Functie |
| --- | --- | --- |
| `Access-Control-Allow-Origin` | Exacte origin uit allowlist | Staat alleen vertrouwde frontend-domeinen toe |
| `Access-Control-Allow-Credentials` | `true` | Staat cookies en client-credentials toe bij cross-origin requests |
| `Access-Control-Allow-Methods` | `GET, POST, PUT, DELETE, OPTIONS` | Beperkt toegestane HTTP-methoden |
| `Access-Control-Allow-Headers` | `Authorization, Content-Type` | Benoemt expliciet welke request-headers zijn toegestaan |
| `Access-Control-Max-Age` | `600` (seconden) | Cacht het `OPTIONS` preflight-antwoord in de browser |
| `Vary` | `Origin` | Voorkomt cache-vervuiling tussen verschillende toegestane origins |

## Configuratie en commando's

Definieer de toegestane origins op `http`-niveau met een `map`-blok (bijvoorbeeld in `/etc/nginx/conf.d/cors-map.conf`). Alleen exact overeenkomende origins krijgen een waarde; onbekende origins blijven leeg.

```nginx change
# /etc/nginx/conf.d/cors-map.conf
map $http_origin $cors_origin {
    default "";
    "https://app.example.nl"     $http_origin;
    "https://staging.example.nl" $http_origin;
}
```

Gebruik `$cors_origin` in het API-serverblok, voorkom dubbele headers met `proxy_hide_header` en handel `OPTIONS` preflight-verzoeken direct op de proxy af met HTTP `204`.

```nginx change
server {
    listen 443 ssl;
    http2 on;
    server_name api.example.nl;

    location /api/ {
        # Voorkom dubbele CORS-headers vanuit de backend
        proxy_hide_header Access-Control-Allow-Origin;
        proxy_hide_header Access-Control-Allow-Credentials;

        add_header Access-Control-Allow-Origin $cors_origin always;
        add_header Access-Control-Allow-Credentials "true" always;
        add_header Vary "Origin" always;

        if ($request_method = OPTIONS) {
            add_header Access-Control-Allow-Origin $cors_origin always;
            add_header Access-Control-Allow-Credentials "true" always;
            add_header Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS" always;
            add_header Access-Control-Allow-Headers "Authorization, Content-Type" always;
            add_header Access-Control-Max-Age 600 always;
            add_header Vary "Origin" always;
            add_header Content-Length 0;
            return 204;
        }

        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
    }
}
```

Valideer en herlaad Nginx.

```bash change
sudo nginx -t && sudo systemctl reload nginx
```

## Voorbeeld

Test een preflight-verzoek vanaf een toegestane origin en vanaf een niet-toegestane origin met `curl`.

```text output
$ curl -sI -X OPTIONS https://api.example.nl/api/orders \
  -H "Origin: https://app.example.nl" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Authorization, Content-Type"
HTTP/2 204
access-control-allow-origin: https://app.example.nl
access-control-allow-credentials: true
access-control-allow-methods: GET, POST, PUT, DELETE, OPTIONS
access-control-allow-headers: Authorization, Content-Type
access-control-max-age: 600
vary: Origin
```

Bij een onbekende origin (zoals `https://evil.example`) blijft `$cors_origin` leeg, waardoor Nginx de `Access-Control-Allow-Origin`-header weglaat en de browser het verzoek blokkeert.

## Veelvoorkomende fouten

- Zowel Nginx als de backend-applicatie `Access-Control-Allow-Origin` laten sturen, waardoor de header dubbel voorkomt en de browser het verzoek alsnog blokkeert.
- `Access-Control-Allow-Origin: *` combineren met `Access-Control-Allow-Credentials: true`, wat de browser strikt weigert.
- De `Origin`-header blind terugkaatsen met `add_header Access-Control-Allow-Origin $http_origin;` zonder allowlist, wat leidt tot een ernstig datalek bij sessiecookies.
- Het `always`-trefwoord vergeten bij `add_header`, waardoor foutmeldingen (`401`, `403`, `500`) geen CORS-headers krijgen en de frontend alleen een generieke CORS-fout ziet in plaats van de echte statuscode.

## Controle achteraf

Controleer expliciet dat een niet-toegestane origin géén `Access-Control-Allow-Origin`-header terugkrijgt en dat een normale `GET`-call met foutcode (`401`) wel de juiste CORS-headers meestuurt.

```bash safe
curl -sI -H "Origin: https://onbekend.example" https://api.example.nl/api/orders | grep -i 'access-control-allow-origin'
curl -sI -H "Origin: https://app.example.nl" https://api.example.nl/api/orders | grep -iE '^(http|access-control|vary)'
```
