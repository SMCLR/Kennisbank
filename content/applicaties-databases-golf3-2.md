---
id: applicatie-reverse-proxy-x-forwarded-for-headers
title: Reverse proxy headers en X-Forwarded-For configureren
category: applicaties-databases
subcategory: Webservers en reverse proxy
description: Configureer en controleer X-Forwarded-For-, X-Forwarded-Proto- en Forwarded-headers zodat backendapplicaties het echte client-IP en protocol herkennen.
kind: procedure
platform: Linux / Nginx / Platformonafhankelijk
difficulty: gemiddeld
tech: [Nginx, HTTP, Reverse Proxy, TLS]
tags: [reverse-proxy, x-forwarded-for, x-forwarded-proto, x-forwarded-host, forwarded-header, real-ip, nginx, client-ip, spoofing, trusted-proxy, logging, https]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [reverse-proxy-load-balancing-concept, http-statuscodes-rest, iis-website-installeren-beheren, applicatie-http-caching-etag-cache-control]
status: practice
errorcodes: []
source: MDN Web Docs - X-Forwarded-For | https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Forwarded-For | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een webapplicatie achter een reverse proxy of load balancer draait en daardoor het IP-adres van de proxy in plaats van de eindgebruiker logt, of verkeerde `http://`-redirects genereert na TLS-terminatie. Met correct geconfigureerde forwarding-headers en vertrouwde proxy-instellingen ontvangt de backend betrouwbaar het oorspronkelijke client-IP, de hostnaam en het gebruikte protocol.

## Overzicht van forwarding-headers

| Header | Functie | Voorbeeldwaarde | Aandachtspunt |
| --- | --- | --- | --- |
| `X-Forwarded-For` | Lijst van client-IP en tussenliggende proxies | `198.51.100.42, 10.20.10.5` | Rechts naar links lezen via vertrouwde proxies tegen spoofing |
| `X-Forwarded-Proto` | Oorspronkelijk protocol bij de proxy | `https` | Voorkomt redirect-loops en onveilige cookie-vlaggen |
| `X-Forwarded-Host` | Oorspronkelijke `Host`-header van de client | `app.contoso.local` | Nodig voor juiste absolute URL's in e-mails en OAuth |
| `X-Real-IP` | Enkel client-IP gezet door de eerste edge-proxy | `198.51.100.42` | Alleen gebruiken als de edge-proxy deze altijd overschrijft |
| `Forwarded` | Gestandaardiseerde RFC 7239-header | `for=198.51.100.42;proto=https` | Nog niet door elke oudere backend standaard ondersteund |

## Configuratie op Nginx en backend

Stel op de reverse proxy de headers expliciet in zodat clients geen vervalste waarden voor `X-Real-IP` of `X-Forwarded-Proto` kunnen injecteren.

```text safe
# /etc/nginx/sites-available/app.contoso.local
server {
    listen 443 ssl;
    server_name app.contoso.local;

    location / {
        proxy_pass http://10.20.10.12:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
    }
}
```

Test de Nginx-configuratie en herlaad de service zonder lopende verbindingen te verbreken.

```bash change admin
sudo nginx -t && sudo systemctl reload nginx
```

Vertrouw op de backend alleen het IP-adres of subnet van je eigen reverse proxy (bijvoorbeeld `10.20.10.5/32`). Als een backend achter nog een Nginx-laag draait, beperk je de verwerking met `set_real_ip_from`:

```text safe
# Op de backend-Nginx (alleen verkeer van PROXY-01 vertrouwen)
set_real_ip_from 10.20.10.5;
real_ip_header X-Forwarded-For;
real_ip_recursive on;
```

> [!VERIFIEER] De exacte naam van de vertrouwde-proxy-instelling verschilt per applicatieframework (zoals `trust proxy` in Express, `ForwardedHeadersMiddleware` in ASP.NET Core of `USE_X_FORWARDED_HOST` in Django). Controleer de documentatie van de gebruikte versie.

## Voorbeeld

Controleer vanaf een beheerstation of de proxy de juiste headers doorgeeft en of de backend het echte client-IP registreert.

```bash safe
curl -skI -H "X-Forwarded-For: 203.0.113.99" https://app.contoso.local/health
```

```text output
HTTP/2 200
server: nginx
x-debug-client-ip: 10.20.10.25
x-debug-proto: https
x-debug-xff: 203.0.113.99, 10.20.10.25
```

In deze uitvoer stuurde de client zelf een vervalste `X-Forwarded-For`-waarde (`203.0.113.99`) mee. Omdat de backend alleen `10.20.10.5` (`PROXY-01`) vertrouwt, kiest de applicatie de laatst toegevoegde onvertrouwde hop (`10.20.10.25`) en negeert zij het vervalste IP-adres.

## Veelvoorkomende fouten

- **Alle proxies blind vertrouwen**: door `trust proxy` op alle IP's te zetten kan elke gebruiker met een eigen `X-Forwarded-For`-header IP-beperkingen en rate limiting omzeilen.
- **Het meest linkse IP-adres gebruiken**: bij meerdere proxies of spoofing staat het vervalste adres links; de backend moet van rechts naar links alle bekende proxy-IP's strippen.
- **`X-Forwarded-Proto` vergeten bij TLS-terminatie**: de backend ziet alleen `http` vanaf de proxy en stuurt oneindige 301-redirects naar `https://` of zet geen `Secure`-cookies.
- **Directe toegang tot de backend openlaten**: als gebruikers poort `8080` op `SRV-APP-01` rechtstreeks kunnen bereiken, kunnen zij zelf willekeurige forwarding-headers meesturen.

## Controle achteraf

Bekijk het toegangslogboek op de backendserver `SRV-APP-01` en bevestig dat echte client-IP's verschijnen in plaats van `10.20.10.5`.

```bash safe
sudo tail -n 5 /var/log/app/access.log
```
---
id: applicatie-http-caching-etag-cache-control
title: HTTP-caching met Cache-Control en ETag toepassen
category: applicaties-databases
subcategory: Webservers en performance
description: Begrijp en configureer HTTP-caching met Cache-Control, ETag en voorwaardelijke verzoeken om laadtijden en serverbelasting veilig te verlagen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [HTTP, Nginx, Caching, REST]
tags: [http-caching, cache-control, etag, if-none-match, 304-not-modified, max-age, no-store, no-cache, cdn, reverse-proxy, webperformance, headers]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [http-statuscodes-rest, reverse-proxy-load-balancing-concept, applicatie-reverse-proxy-x-forwarded-for-headers, iis-website-installeren-beheren]
status: general
errorcodes: []
source: MDN Web Docs - HTTP caching | https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentie wanneer je statische bestanden, API-antwoorden of webpagina's sneller wilt laten laden zonder dat gebruikers verouderde of persoonlijke gegevens van anderen te zien krijgen. Goede HTTP-caching voorkomt onnodig netwerkverkeer door slim onderscheid te maken tussen herbruikbare bestanden, hervalidatie met `ETag` en strikt niet-cachebare gegevens.

## Belangrijkste Cache-Control-directieven en headers

| Header of directief | Betekenis | Typisch gebruik |
| --- | --- | --- |
| `Cache-Control: public, max-age=31536000, immutable` | Mag 1 jaar door browser en gedeelde proxy/CDN worden bewaard zonder hervalidatie | Statische assets met hash in bestandsnaam (`app.9f2a1c.js`) |
| `Cache-Control: no-cache` | Mag worden opgeslagen, maar moet bij elk gebruik eerst bij de server worden gevalideerd | HTML-pagina's en veranderlijke configuratiebestanden |
| `Cache-Control: no-store` | Mag nergens in browser- of proxycache worden opgeslagen | Gevoelige data, betaalgegevens, sessie-endpoints |
| `Cache-Control: private, max-age=60` | Alleen de browser van de gebruiker mag 60 seconden cachen, nooit een gedeelde proxy | Persoonlijke profiel- of dashboarddata |
| `ETag` / `If-None-Match` | Unieke vingerafdruk van een versie van een resource voor voorwaardelijke controle | Bespaart bandbreedte met `304 Not Modified` |
| `Vary` | Geeft aan welke request-headers het cache-antwoord mede bepalen (bijv. `Accept-Encoding`) | Voorkomt dat gzip-data naar een niet-gzip-client gaat |

## Praktische configuratie in Nginx

Combineer lange cachetijden voor geversioneerde assets met hervalidatie voor HTML en een strikt verbod op cachen voor gevoelige API-routes.

```text safe
# /etc/nginx/conf.d/caching-contoso.conf
location ~* \.[0-9a-f]{8}\.(css|js|png|woff2)$ {
    add_header Cache-Control "public, max-age=31536000, immutable";
    etag on;
}

location = /index.html {
    add_header Cache-Control "no-cache";
    etag on;
}

location /api/me {
    add_header Cache-Control "no-store";
    proxy_pass http://10.20.10.12:8080;
}
```

> [!VERIFIEER] In Nginx wist een `add_header`-regel in een `location`-blok eventuele `add_header`-regels uit het bovenliggende `server`-blok. Controleer per versie of beveiligingsheaders opnieuw moeten worden opgenomen of via `include` worden geladen.

## Voorbeeld

Vraag eerst de headers op om de `ETag`-waarde te lezen en stuur daarna een voorwaardelijk verzoek met `If-None-Match`.

```bash safe
curl -sI https://portal.contoso.local/index.html
curl -sI -H 'If-None-Match: "674d8e20-1a4c"' https://portal.contoso.local/index.html
```

```text output
HTTP/2 200
content-type: text/html; charset=utf-8
content-length: 6732
cache-control: no-cache
etag: "674d8e20-1a4c"

HTTP/2 304
cache-control: no-cache
etag: "674d8e20-1a4c"
```

Bij het tweede verzoek herkent `SRV-WEB-01` dat de inhoud niet is gewijzigd. De server antwoordt met `304 Not Modified` zonder de body opnieuw te versturen.

## Veelvoorkomende fouten

- **`no-cache` verwarren met `no-store`**: `no-cache` staat opslag in de cache wel degelijk toe en dwingt alleen hervalidatie af; gebruik voor vertrouwelijke gegevens altijd `no-store`.
- **Persoonlijke pagina's met `public` cachen**: een reverse proxy of CDN kan het antwoord van gebruiker A dan uitserveren aan gebruiker B.
- **Lange `max-age` op niet-geversioneerde bestanden**: als `style.css` een jaar wordt gecachet zonder hash of versienummer, zien gebruikers updates pas na het legen van hun cache.
- **Verschillende `ETag`-waarden achter een load balancer**: als `ETag` op bestandstijdstempel of inode leunt en `SRV-WEB-01` en `SRV-WEB-02` andere waarden genereren, mislukt `304`-hervalidatie.

## Controle achteraf

Controleer op de belangrijkste routes (`/` , een asset en een API-endpoint) dat de juiste `Cache-Control`- en `ETag`-headers terugkomen en dat een `If-None-Match`-verzoek `304` oplevert.

```bash safe
curl -sI https://portal.contoso.local/api/me | grep -iE '^(http|cache-control|etag|vary)'
```
---
id: applicatie-bestandsuploads-veilig-afhandelen-opslag
title: Bestandsuploads veilig afhandelen en opslaan
category: applicaties-databases
subcategory: Applicatiebeveiliging en opslag
description: Beveilig bestandsuploads in webapplicaties door bestandsgrootte, bestandstype, bestandsnaam, opslaglocatie en bestandsrechten strikt te controleren.
kind: procedure
platform: Linux / Windows Server / Platformonafhankelijk
difficulty: gemiddeld
tech: [HTTP, Nginx, Linux, Object Storage]
tags: [bestandsuploads, file-upload, security, mime-type, magic-bytes, path-traversal, opslag, permissions, clamav, upload-limiet, webroot, applicatiebeveiliging]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W3]
related: [applicatie-reverse-proxy-x-forwarded-for-headers, iis-website-installeren-beheren, docker-compose-applicatiestack, http-statuscodes-rest]
status: practice
errorcodes: []
source: OWASP File Upload Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure bij het inrichten of beoordelen van een uploadfunctie (zoals facturen, profielfoto's of bijlagen) in een webapplicatie. Ongecontroleerde uploads kunnen leiden tot schijfuitputting, path traversal of remote code execution wanneer een geupload bestand door de webserver wordt uitgevoerd.

## Verplichte beveiligingslagen

| Beveiligingslaag | Maatregel | Beschermt tegen |
| --- | --- | --- |
| Grootte- en tijdslimiet | Beperk uploadgrootte op proxy en applicatie (bijv. 10 MB) | Denial of Service en volle schijven |
| Allowlist + magic bytes | Controleer extensie én eerste bytes van het bestand (niet alleen `Content-Type`) | Vermomde scripts zoals een PHP-bestand met `.jpg`-header |
| Veilige bestandsnaam | Genereer een nieuwe UUID als bestandsnaam en sla de originele naam in de database op | Path traversal (`../../`) en overschrijven van bestanden |
| Opslag buiten webroot | Bewaar uploads buiten `/var/www/html` of in object storage met aparte downloadroute | Directe uitvoering van scripts via de webserver |
| Rechten en headers | Zet `noexec`-mount of `0640`-rechten en serveer met `X-Content-Type-Options: nosniff` | Scriptuitvoering en MIME-sniffing in de browser |

## Inrichten van opslagmap en uploadlimiet

Maak op `SRV-APP-01` een aparte opslagmap buiten de webroot aan zonder uitvoeringsrechten voor de applicatiegebruiker `appuser`.

```bash change admin
sudo mkdir -p /srv/app-uploads/quarantine /srv/app-uploads/approved
sudo chown -R appuser:www-data /srv/app-uploads
sudo chmod 0750 /srv/app-uploads /srv/app-uploads/quarantine /srv/app-uploads/approved
```

Beperk de maximale bestandsgrootte in Nginx en dwing veilige downloadheaders af op het downloadpad.

```text safe
# /etc/nginx/sites-available/portal.contoso.local
location /api/uploads {
    client_max_body_size 10m;
    proxy_pass http://10.20.10.12:8080;
}

location /downloads/ {
    add_header X-Content-Type-Options "nosniff" always;
    add_header Content-Disposition "attachment" always;
    proxy_pass http://10.20.10.12:8080;
}
```

Scan binnengekomen bestanden in de quarantainemap voordat de applicatie ze naar `approved` verplaatst (of gebruik een aparte scannerdienst).

```bash safe
file --mime-type /srv/app-uploads/quarantine/4d8a1c92-7b31.pdf
clamscan --no-summary /srv/app-uploads/quarantine/4d8a1c92-7b31.pdf
```

> [!VERIFIEER] Bij gebruik van een apart bestandssysteem of cloud object storage (zoals S3 of Azure Blob Storage) gebruik je bij voorkeur vooraf ondertekende upload-URL's en asynchrone malwarescanning; de exacte configuratie verschilt per platform.

## Voorbeeld

Test met `curl` of een te groot bestand direct door Nginx wordt geweigerd met `413 Content Too Large` en of een toegestane upload de juiste bestandsinhoud heeft.

```bash safe
dd if=/dev/zero of=/tmp/test-12mb.bin bs=1M count=12 status=none
curl -sk -o /dev/null -w "HTTP %{http_code}\n" -F "file=@/tmp/test-12mb.bin" https://portal.contoso.local/api/uploads
```

```text output
HTTP 413
/srv/app-uploads/quarantine/4d8a1c92-7b31.pdf: application/pdf
/srv/app-uploads/quarantine/4d8a1c92-7b31.pdf: OK
```

De te grote upload wordt al op de reverse proxy geweigerd voordat het bestand de applicatieserver belast, en een geldige PDF slaagt voor zowel de magic-byte-controle als de malwarescan.

## Veelvoorkomende fouten

- **Alleen een denylist gebruiken**: het blokkeren van `.exe` en `.php` is onvoldoende omdat alternatieve extensies zoals `.phtml`, `.svg` of dubbele extensies doorheen kunnen glippen.
- **Vertrouwen op de `Content-Type`-header van de client**: een aanvaller kan elke MIME-type meesturen met `curl`; controleer altijd de daadwerkelijke bestandshandtekening op de server.
- **Uploads in de publieke webroot plaatsen**: een geupload bestand kan dan direct worden opgevraagd en soms door de webserver of browser (zoals XSS via `.svg` of `.html`) worden uitgevoerd.
- **Originele bestandsnaam gebruiken op schijf**: tekens zoals `../`, spaties of null-bytes kunnen paden manipuleren of bestaande bestanden overschrijven.

## Controle achteraf

Verifieer dat de opslagmap buiten de webroot staat, dat bestanden geen uitvoeringsrechten (`x`) hebben en dat de uploadlimiet actief is.

```bash safe
ls -ld /srv/app-uploads /srv/app-uploads/approved
find /srv/app-uploads/approved -maxdepth 1 -type f -perm /111
```
---
id: applicatie-achtergrondtaken-workers-wachtrijen-beheer
title: Achtergrondtaken, workers en wachtrijen beheren
category: applicaties-databases
subcategory: Applicatiebeheer en schaalbaarheid
description: Beheer asynchrone achtergrondtaken met message queues en worker-processen inclusief retries, dead-letter queues en monitoring van achterstand.
kind: concept
platform: Linux / Docker / Platformonafhankelijk
difficulty: gevorderd
tech: [Redis, RabbitMQ, Docker, systemd]
tags: [achtergrondtaken, background-jobs, workers, wachtrijen, message-queue, redis, rabbitmq, dead-letter-queue, retry, idempotentie, monitoring, schaalbaarheid]
wp: [B1-K1-W3, B1-K2-W2, P2-K1-W2]
related: [nosql-redis-mongodb-concepten, docker-compose-applicatiestack, applicatie-versie-rollback-database-migratie-risico, reverse-proxy-load-balancing-concept]
status: general
errorcodes: []
source: RabbitMQ Documentation | https://www.rabbitmq.com/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze kennis wanneer een webapplicatie zware of trage taken uitvoert — zoals factuur-PDF's genereren, e-mails versturen of rapportages exporteren — die niet binnen een HTTP-verzoek mogen wachten. Door taken via een wachtrij (queue) aan aparte worker-processen over te dragen blijft de gebruikersinterface snel en kun je piekbelasting gecontroleerd opvangen.

## Bouwstenen van een wachtrij-architectuur

| Onderdeel | Rol in de keten | Belangrijk beheerpunt |
| --- | --- | --- |
| Producer (webapp) | Plaatst een compacte taakbeschrijving met ID in de wachtrij | Sla grote bestanden in opslag op, zet alleen de verwijzing in het bericht |
| Broker / Queue | Bewaart berichten tijdelijk in geheugen of op schijf (bijv. RabbitMQ, Redis) | Bewaak wachtrijlengte (backlog), geheugengebruik en persistentie |
| Worker | Haalt taken op, voert ze uit en bevestigt voltooiing (`ACK`) | Schaal horizontaal bij groeiende backlog en stel een taak-time-out in |
| Retry met backoff | Probeert mislukte taken opnieuw met oplopende wachttijd | Voorkomt dat een kapotte externe API wordt overspoeld met herpogingen |
| Dead-Letter Queue (DLQ) | Vangt taken op die na het maximum aantal pogingen blijven falen | Maakt foutanalyse en gecontroleerd opnieuw aanbieden mogelijk |

## Beheer en monitoring in de praktijk

Configureer workers als zelfstandige service (via `systemd` of container-orchestratie) met een nette afsluitperiode (`TimeoutStopSec`), zodat een lopende taak eerst wordt afgerond voordat het proces stopt.

```text safe
# /etc/systemd/system/contoso-worker.service
[Unit]
Description=Contoso achtergrond-worker
After=network.target rabbitmq-server.service

[Service]
User=appuser
WorkingDirectory=/opt/contoso-app
ExecStart=/opt/contoso-app/bin/worker --queue=invoices --concurrency=4
Restart=on-failure
RestartSec=5
TimeoutStopSec=60

[Install]
WantedBy=multi-user.target
```

Controleer bij incidenten de lengte van actieve wachtrijen en de dead-letter queue direct op de broker `SRV-MQ-01` (voorbeeld voor RabbitMQ).

```bash safe
sudo rabbitmqctl list_queues name messages_ready messages_unacknowledged consumers
```

Controleer bij een Redis-gebaseerde wachtrij (zoals BullMQ of Celery) de wachtrijlengte en het geheugengebruik:

```bash safe
redis-cli -h 10.20.10.15 LLEN queue:invoices
redis-cli -h 10.20.10.15 INFO memory | grep -E 'used_memory_human|maxmemory_human'
```

> [!VERIFIEER] De exacte sleutelnamen in Redis en CLI-opties verschillen per queue-bibliotheek (zoals Celery, Sidekiq, BullMQ of Hangfire). Raadpleeg het eigen dashboard of de documentatie van de gebruikte worker-engine.

## Voorbeeld

Tijdens een piek op maandagochtend melden gebruikers dat facturen niet per e-mail binnenkomen. De beheerder controleert de wachtrijen op `SRV-MQ-01`.

```bash safe
sudo rabbitmqctl list_queues name messages_ready messages_unacknowledged consumers
```

```text output
Timeout: 60.0 seconds ...
Listing queues for vhost / ...
name            messages_ready  messages_unacknowledged  consumers
invoices        1428            0                        0
invoices.dlq    17              0                        0
notifications   3               2                        4
```

De wachtrij `invoices` heeft `1428` wachtende berichten en `0` actieve `consumers`, terwijl `notifications` wel normaal doorloopt. De oorzaak zit dus in de gestopte `invoices`-worker en niet in de broker zelf.

## Veelvoorkomende fouten

- **Taken niet idempotent ontwerpen**: bij een netwerkstoring of worker-crash kan dezelfde taak twee keer worden uitgevoerd; zonder unieke idempotency-key worden e-mails of betalingen dubbel verwerkt.
- **Geen dead-letter queue of maximaal aantal retries instellen**: een defect bericht (poison pill) blijft eindeloos opnieuw falen en blokkeert alle beschikbare workers.
- **Geen monitoring op backlog en consumer-aantal**: de webapp geeft nog steeds `200 OK`, waardoor niemand merkt dat achtergrondtaken uren achterlopen.
- **Workers hard afsluiten met `SIGKILL` tijdens updates**: halverwege afgebroken taken laten half geschreven data of niet-vrijgegeven locks achter.

## Controle achteraf

Herstart de worker-service en controleer dat het aantal `consumers` groter is dan nul en dat `messages_ready` zichtbaar daalt.

```bash change admin
sudo systemctl restart contoso-worker.service
sudo systemctl is-active contoso-worker.service
```
---
id: applicatie-versie-rollback-database-migratie-risico
title: Applicatie-rollback en risico's bij databasemigraties
category: applicaties-databases
subcategory: Deployments en databasebeheer
description: Beoordeel wanneer een snelle applicatie-rollback veilig is en hoe je dataverlies voorkomt bij voorwaartse en achterwaartse databasemigraties.
kind: procedure
platform: PostgreSQL / Linux / Platformonafhankelijk
difficulty: gevorderd
tech: [PostgreSQL, SQL, CI/CD, Docker]
tags: [rollback, databasemigratie, schema-wijziging, expand-contract, deployment, releasebeheer, back-up, downtime, backwards-compatible, postgresql, migratiescript, risicobeheer]
wp: [B1-K1-W3, B1-K2-W2, P2-K2-W1]
related: [postgresql-back-up-pg-dump-restore, sql-transacties-indexen, database-replicatie-ha-concept, applicatie-achtergrondtaken-workers-wachtrijen-beheer]
status: practice
errorcodes: []
source: PostgreSQL Documentation - Backup and Restore | https://www.postgresql.org/docs/current/backup.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure bij het plannen van een applicatie-update met databasemigraties of wanneer een nieuwe release na uitrol fouten veroorzaakt. Een applicatiecontainer of binary terugdraaien duurt vaak seconden, maar een teruggedraaide databasewijziging kan leiden tot dataverlies of een crashende oude applicatieversie als het schema niet achterwaarts compatibel is.

## Risicomatrix voor databasemigraties

| Type migratie | Risico bij code-rollback | Veilige aanpak |
| --- | --- | --- |
| Nieuwe nullable kolom of nieuwe tabel toevoegen | Laag: oude applicatie negeert extra kolom meestal | Direct veilig terugdraaibaar (code-only rollback) |
| Kolom hernoemen of verwijderen (`DROP COLUMN`) | Hoog: oude applicatie crasht door ontbrekende kolom en data is weg | Gebruik het expand-contract-patroon over meerdere releases |
| Kolomtype aanscherpen of `NOT NULL` zonder default | Hoog: nieuwe of oude code faalt op schrijfacties | Eerst backfillen, daarna constraint toevoegen |
| Datatransformatie in bestaande rijen | Zeer hoog: een `down`-migratie herstelt de oorspronkelijke waarden vaak niet | Altijd eerst back-up/snapshot en liever roll-forward fixen |

## Veilig uitrollen met expand-contract

Pas bij brekende schemawijzigingen (zoals het hernoemen van `klant_naam` naar `volledige_naam`) altijd drie gescheiden stappen toe:

1. **Expand (release N)**: voeg de nieuwe kolom toe en laat de applicatie naar zowel de oude als de nieuwe kolom schrijven.
2. **Migreer (achtergrondtaak)**: vul bestaande rijen in kleine batches zodat tabellen niet langdurig op slot gaan.
3. **Contract (release N+1)**: verwijder de oude kolom pas nadat de nieuwe versie stabiel draait en een rollback naar release N niet meer nodig is.

Maak vlak voor elke productiemigratie op `SRV-DB-01` een geverifieerde logische back-up en controleer de huidige migratiehistorie.

```bash change admin
pg_dump -h 10.20.10.20 -U backup_user -Fc -f /var/backups/contoso_pre_v24.dump contoso_prod
```

Controleer in PostgreSQL of een migratie een zware tabellock veroorzaakt voordat je wijzigingen doorvoert met een `lock_timeout`:

```sql change
SET lock_timeout = '5s';
ALTER TABLE klanten ADD COLUMN volledige_naam text;
```

> [!VERIFIEER] De precieze lock-impact van `ALTER TABLE`-statements verschilt per database-engine en versie (zoals PostgreSQL versus MySQL/MariaDB of SQL Server). Test migraties altijd eerst op een staging-kopie met realistische datagrootte.

## Voorbeeld

Na het uitrollen van versie `v2.4.0` op `SRV-APP-01` stijgt het aantal `500`-fouten. De beheerder controleert eerst welke migraties zijn uitgevoerd voordat wordt besloten tussen code-rollback en roll-forward.

```bash safe
psql -h 10.20.10.20 -U app_ro -d contoso_prod -c "SELECT version, description, applied_at FROM schema_migrations ORDER BY applied_at DESC LIMIT 3;"
```

```text output
 version |           description            |         applied_at
---------+----------------------------------+----------------------------
 20261202| add_volledige_naam_nullable      | 2026-12-02 09:14:22.418+01
 20261118| add_index_orders_created_at      | 2026-11-18 07:02:11.104+01
 20261104| create_audit_events_table        | 2026-11-04 07:01:05.882+01
```

Omdat migratie `20261202` alleen een nullable kolom toevoegde (expand-stap), kan de beheerder veilig alleen de applicatie terugzetten naar `v2.3.9` zonder de database terug te draaien en zonder nieuwe klantorders te verliezen.

## Veelvoorkomende fouten

- **Blind een database-back-up terugzetten bij een applicatiebug**: alle nieuwe bestellingen of wijzigingen sinds het back-upmoment gaan daarmee permanent verloren (data loss window).
- **Ongesteste `down`-migraties uitvoeren op productie**: een foutief rollback-script kan kolommen verwijderen of de database in een half-gemigreerde staat achterlaten.
- **Schemawijziging en destructieve opschoning in een enkele release combineren**: als de release faalt, kan de oude applicatieversie niet meer opstarten tegen het nieuwe schema.
- **Migratie zonder `lock_timeout` uitvoeren tijdens piekuren**: een wachtende `ALTER TABLE` kan alle nieuwe lees- en schrijfacties achter zich blokkeren en een complete storing veroorzaken.

## Controle achteraf

Verifieer na een rollback of hotfix dat de actieve applicatieversie overeenkomt met het verwachte schema en dat healthchecks en schrijfacties foutloos slagen.

```bash safe
curl -sk https://portal.contoso.local/health
psql -h 10.20.10.20 -U app_ro -d contoso_prod -c "SELECT count(*) AS open_locks FROM pg_locks WHERE NOT granted;"
```
