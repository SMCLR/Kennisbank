---
id: applicatie-nginx-rate-limiting-limit-req
title: Nginx rate limiting configureren met limit_req
category: applicaties-databases
subcategory: Webservers
description: Beperk het aantal HTTP-verzoeken per client in Nginx met limit_req_zone en limit_req om overbelasting en brute-force-aanvallen af te remmen.
kind: procedure
platform: Linux / Platformonafhankelijk
difficulty: gemiddeld
tech: [Nginx, HTTP, Linux]
tags: [nginx, rate limiting, limit_req, limit_req_zone, burst, nodelay, http 429, http 503, brute force, webserver, reverse proxy, beveiliging]
wp: [B1-K3-W1, B1-K3-W2]
related: [linux-webserver-apache-nginx, reverse-proxy-load-balancing-concept, http-statuscodes-rest, applicatie-logs-onderhoud-updates]
status: practice
errorcodes: []
source: "Nginx Documentation | https://nginx.org/en/docs/ | unverified | niet live gecontroleerd (2026-12)"
---
## Doel

Met de module `ngx_http_limit_req_module` begrens je in Nginx hoeveel verzoeken een client per seconde of minuut mag sturen. Dit beschermt login-eindpunten, zoekfuncties en backend-API's tegen brute-force-pogingen, verkeerd geconfigureerde scripts en plotselinge piekbelasting.

## Werking van het leaky-bucket-model

Nginx past het *leaky-bucket*-principe toe: binnenkomende verzoeken worden op een vast tempo doorgelaten (`rate`). Komen er kortstondig meer verzoeken binnen dan de ingestelde limiet, dan vangt een wachtrij (`burst`) de piek op. Raakt de wachtrij vol, dan weigert Nginx extra verzoeken direct met statuscode `429` of `503`.

| Directive / parameter | Context | Functie |
| --- | --- | --- |
| `limit_req_zone` | `http` | Definieert de gedeelde geheugenzone, sleutel (bijv. `$binary_remote_addr`) en het toegestane tempo (`rate`). |
| `limit_req` | `http`, `server`, `location` | Koppelt een gedefinieerde zone aan een specifiek pad of hele virtuele host. |
| `burst=N` | parameter bij `limit_req` | Bepaalt hoeveel extra verzoeken tijdelijk in de wachtrij mogen wachten. |
| `nodelay` | parameter bij `limit_req` | Verwerkt verzoeken binnen de `burst`-limiet zonder kunstmatige vertraging, maar blijft nieuwe pieken blokkeren. |
| `limit_req_status` | `http`, `server`, `location` | Stelt de HTTP-statuscode bij afwijzing in (standaard `503`; aanbevolen `429` voor API's en logins). |

## Configuratie instellen

Definieer eerst de geheugenzone in `/etc/nginx/nginx.conf` binnen het `http`-blok. Met `10m` opslagruimte kan Nginx ongeveer 160.000 unieke IPv4-adressen tegelijk bijhouden. Pas de limiet daarna toe in de gewenste `location` van het site-configuratiebestand.

```ini change
# In /etc/nginx/nginx.conf binnen http { ... }
limit_req_zone $binary_remote_addr zone=login_limit:10m rate=5r/m;
limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
limit_req_status 429;

# In /etc/nginx/sites-available/app.conf binnen server { ... }
location /login {
    limit_req zone=login_limit burst=5 nodelay;
    proxy_pass http://127.0.0.1:8080;
}

location /api/ {
    limit_req zone=api_limit burst=20 delay=10;
    proxy_pass http://127.0.0.1:8080;
}
```

Controleer altijd eerst de syntaxis voordat je Nginx herlaadt, zodat lopende verbindingen niet worden verbroken.

```bash admin
sudo nginx -t
sudo systemctl reload nginx
```

## Voorbeeld

Test de limiet met een korte reeks `curl`-verzoeken op het beveiligde eindpunt en bekijk daarna de foutmelding in de Nginx-errorlog.

```bash safe
for i in $(seq 1 8); do
  curl -s -o /dev/null -w "Verzoek $i: HTTP %{http_code}\n" https://app.voorbeeld.local/login
done
```

```text output
Verzoek 1: HTTP 200
Verzoek 2: HTTP 200
Verzoek 3: HTTP 200
Verzoek 4: HTTP 200
Verzoek 5: HTTP 200
Verzoek 6: HTTP 200
Verzoek 7: HTTP 429
Verzoek 8: HTTP 429

# Fragment uit /var/log/nginx/error.log:
2026/12/06 14:22:10 [error] 2140#2140: *91 limiting requests, excess: 5.412 by zone "login_limit", client: 192.0.2.45, server: app.voorbeeld.local, request: "GET /login HTTP/1.1"
```

## Veelvoorkomende fouten

- **Geen `burst` instellen**: zonder `burst` weigert Nginx elk tweede verzoek dat binnen hetzelfde fractie-interval valt, waardoor legitieme browsers met parallelle verzoeken direct foutmeldingen krijgen.
- **Verkeerde client-IP achter een proxy**: staat er een loadbalancer of CDN voor Nginx, dan geldt `$binary_remote_addr` voor het proxy-IP in plaats van de eindgebruiker. Configureer dan eerst `set_real_ip_from` en `real_ip_header`.
- **`limit_req_zone` in een `server`-blok plaatsen**: deze directive is uitsluitend toegestaan in het `http`-blok; elders geeft `nginx -t` een syntaxisfout.
- **Standaard `503` laten staan**: monitoringtools zien `503 Service Unavailable` vaak als een storing, terwijl `429 Too Many Requests` duidelijk maakt dat rate limiting actief ingrijpt.

## Controle achteraf

- Verifieer met `sudo nginx -t` dat de configuratie foutloos is en met `systemctl status nginx` dat het herladen is geslaagd.
- Controleer `/var/log/nginx/error.log` op `limiting requests`-meldingen tijdens een gecontroleerde test.
- Bevestig dat normale gebruikersstromen (zoals het laden van een pagina met CSS, JS en API-calls) geen onterechte `429`-meldingen veroorzaken.
---
id: applicatie-apache-virtualhost-mpm-event-beheer
title: Apache VirtualHost en MPM Event beheren
category: applicaties-databases
subcategory: Webservers
description: Configureer name-based VirtualHosts in Apache HTTP Server en stem de event-MPM af voor stabiele gelijktijdige verwerking van webverkeer.
kind: procedure
platform: Linux / Platformonafhankelijk
difficulty: gemiddeld
tech: [Apache, HTTP, Linux]
tags: [apache, httpd, virtualhost, vhost, mpm_event, mpm_prefork, a2ensite, a2enmod, apachectl, webserver, concurrency, performance]
wp: [B1-K3-W1, B1-K3-W2]
related: [linux-webserver-apache-nginx, reverse-proxy-load-balancing-concept, applicatie-nginx-rate-limiting-limit-req, applicatie-logs-onderhoud-updates]
status: practice
errorcodes: []
source: "Apache HTTP Server Documentation | https://httpd.apache.org/docs/ | unverified | niet live gecontroleerd (2026-12)"
---
## Doel

Met *name-based VirtualHosts* host je meerdere websites of webapplicaties op hetzelfde IP-adres en dezelfde poort in Apache HTTP Server. Door daarnaast te kiezen voor `mpm_event` in plaats van het oudere `mpm_prefork` verwerkt Apache veel gelijktijdige keep-alive-verbindingen met aanmerkelijk minder geheugengebruik.

## Keuze van MPM en kernrichtlijnen

Een Multi-Processing Module (MPM) bepaalt hoe Apache netwerkverbindingen verdeelt over processen en threads. Voor moderne webservers met PHP-FPM of reverse-proxy-backends is `mpm_event` de aanbevolen standaard.

| MPM-module | Architectuur | Geschikt voor | Aandachtspunt |
| --- | --- | --- | --- |
| `mpm_prefork` | Eén proces per verbinding | Oudere `mod_php`-opstellingen | Hoog RAM-gebruik bij veel gelijktijdige bezoekers |
| `mpm_worker` | Meerdere processen met threads | Thread-safe backends | Houdt threads bezet tijdens inactieve keep-alive |
| `mpm_event` | Threads plus aparte event-listener | Moderne HTTP/2-, proxy- en PHP-FPM-sites | Vereist thread-safe modules (geen `mod_php`) |

## VirtualHost en MPM Event configureren

Maak per domein een eigen configuratiebestand aan in `/etc/apache2/sites-available/`. Scheid toegangs- en foutlogs per VirtualHost om storingen snel te kunnen herleiden.

```ini change
# /etc/apache2/sites-available/portaal.conf
<VirtualHost *:80>
    ServerName portaal.voorbeeld.local
    ServerAlias www.portaal.voorbeeld.local
    DocumentRoot /var/www/portaal/public

    <Directory /var/www/portaal/public>
        Options -Indexes +FollowSymLinks
        AllowOverride None
        Require all granted
    </Directory>

    ErrorLog ${APACHE_LOG_DIR}/portaal-error.log
    CustomLog ${APACHE_LOG_DIR}/portaal-access.log combined
</VirtualHost>
```

Stem daarna in `/etc/apache2/mods-available/mpm_event.conf` het aantal gelijktijdige werkers af op het beschikbare geheugen en CPU-kernen. Zorg dat `MaxRequestWorkers` een veelvoud is van `ThreadsPerChild`.

```ini change
# /etc/apache2/mods-available/mpm_event.conf
<IfModule mpm_event_module>
    StartServers             2
    MinSpareThreads         25
    MaxSpareThreads         75
    ThreadLimit             64
    ThreadsPerChild         25
    MaxRequestWorkers      150
    MaxConnectionsPerChild 1000
</IfModule>
```

Schakel indien nodig `mpm_prefork` uit, activeer `mpm_event` en de nieuwe VirtualHost, controleer de configuratie en herstart Apache. Een MPM-wissel vereist een volledige `restart` in plaats van `reload`.

```bash admin
sudo a2dismod mpm_prefork
sudo a2enmod mpm_event
sudo a2ensite portaal.conf
sudo apache2ctl configtest
sudo systemctl restart apache2
```

## Voorbeeld

Controleer met `apache2ctl -S` de geregistreerde VirtualHosts en met `apache2ctl -M` welke MPM actief is geladen.

```bash safe
sudo apache2ctl -S
sudo apache2ctl -M | grep mpm
```

```text output
VirtualHost configuration:
*:80                   is a NameVirtualHost
         default server 000-default.conf (/etc/apache2/sites-enabled/000-default.conf:1)
         port 80 namevhost portaal.voorbeeld.local (/etc/apache2/sites-enabled/portaal.conf:1)
                 alias www.portaal.voorbeeld.local
ServerRoot: "/etc/apache2"
Main DocumentRoot: "/var/www/html"
Syntax OK

 mpm_event_module (shared)
```

## Veelvoorkomende fouten

- **`mod_php` actief laten bij `mpm_event`**: Apache weigert `mpm_event` te laden zolang het niet-thread-safe `mod_php` actief is. Stap eerst over op `php-fpm` met `proxy_fcgi`.
- **Onjuiste maprechten op `DocumentRoot`**: als de systeemgebruiker `www-data` geen lees- en uitvoerrechten heeft op de bovenliggende mappen, geeft Apache `403 Forbidden`.
- **Vergeten de standaard VirtualHost af te vangen**: verzoeken met een onbekende `Host`-header komen altijd terecht bij de eerste geladen VirtualHost in alfabetische volgorde.
- **`MaxRequestWorkers` te hoog instellen**: bij een piekbelasting raakt het systeemgeheugen vol en stopt de Linux OOM-killer het Apache-proces.

## Controle achteraf

- Controleer met `sudo apache2ctl configtest` of de uitvoer exact `Syntax OK` toont.
- Test de VirtualHost gericht met `curl -I -H "Host: portaal.voorbeeld.local" http://127.0.0.1/` en controleer op HTTP `200`.
- Controleer de nieuwe logbestanden `portaal-access.log` en `portaal-error.log` op correcte registratie en afwezigheid van waarschuwingen.
---
id: applicatie-systemd-service-omgevingsbestanden-env
title: Systemd-services beheren met omgevingsbestanden
category: applicaties-databases
subcategory: Applicatiebeheer
description: Scheid configuratie en geheimen van systemd-unitbestanden via EnvironmentFile, drop-in overrides en strikte bestandsrechten.
kind: procedure
platform: Linux / Platformonafhankelijk
difficulty: gemiddeld
tech: [systemd, Linux, Bash]
tags: [systemd, service, environmentfile, env, dotenv, drop-in, override, systemctl, daemon-reload, permissies, secrets, configuratiebeheer]
wp: [B1-K3-W1, B1-K3-W2]
related: [applicatie-logs-onderhoud-updates, applicatie-installatie-advies-checklist, applicatie-software-upgrade-checklist-terugval, linux-webserver-apache-nginx]
status: practice
errorcodes: []
source: "systemd Manual Pages | https://www.freedesktop.org/software/systemd/man/ | unverified | niet live gecontroleerd (2026-12)"
---
## Doel

Applicaties op Linux draaien meestal als systemd-service en hebben omgevingsvariabelen nodig, zoals een luisterpoort, logniveau of database-verbindingsstring. Door deze instellingen buiten het unitbestand in een apart omgevingsbestand te plaatsen, blijven geheimen afgeschermd en worden pakketupdates niet overschreven.

## Methoden voor omgevingsvariabelen in systemd

Kies de juiste methode op basis van gevoeligheid en beheerbaarheid. Unitbestanden in `/usr/lib/systemd/system/` zijn leesbaar voor alle lokale gebruikers en mogen daarom nooit wachtwoorden bevatten.

| Methode | Locatie | Voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| `Environment=KEY=VAL` | In unitbestand of drop-in | Direct zichtbaar in één overzicht | Niet geschikt voor wachtwoorden of API-sleutels |
| `EnvironmentFile=/pad/bestand` | Extern bestand (bijv. `/etc/app/app.env`) | Scheiding van code en configuratie; eigen rechten mogelijk | Service start niet als het bestand ontbreekt |
| `EnvironmentFile=-/pad/bestand` | Extern bestand met voorloopstreepje `-` | Bestand is optioneel; service start ook zonder bestand | Foutieve padnaam valt minder snel op |
| Drop-in `override.conf` | `/etc/systemd/system/app.service.d/` | Blijft behouden bij pakketupdates van leveranciersunits | Altijd beheren via `systemctl edit` |

## Omgevingsbestand en service configureren

Plaats de variabelen als eenvoudige `SLEUTEL=WAARDE`-regels zonder `export`-voorvoegsel. Beperk de rechten zodat alleen `root` mag schrijven en de servicegroep mag lezen.

```ini change
# /etc/order-api/order-api.env
APP_ENV=production
APP_PORT=8080
LOG_LEVEL=info
DB_HOST=127.0.0.1
DB_PASS=VervangDoorSterkWachtwoord
```

Stel de eigenaar en bestandsrechten direct in, zodat andere lokale gebruikers het bestand niet kunnen uitlezen.

```bash admin
sudo chown root:orderapi /etc/order-api/order-api.env
sudo chmod 640 /etc/order-api/order-api.env
```

Koppel het bestand via een drop-in override (`sudo systemctl edit order-api.service`) of in je eigen unitbestand onder `/etc/systemd/system/`.

```ini change
# /etc/systemd/system/order-api.service.d/override.conf
[Service]
EnvironmentFile=/etc/order-api/order-api.env
Restart=on-failure
RestartSec=5s
```

Laad de gewijzigde systemd-configuratie opnieuw in en herstart de service.

```bash admin
sudo systemctl daemon-reload
sudo systemctl restart order-api.service
```

## Voorbeeld

Controleer na het herstarten of systemd het omgevingsbestand heeft geladen en of de service actief draait zonder fouten in het journaal.

```bash safe
systemctl show -p EnvironmentFiles -p ActiveState order-api.service
journalctl -u order-api.service -n 5 --no-pager
```

```text output
EnvironmentFiles=/etc/order-api/order-api.env (ignore_errors=no)
ActiveState=active

dec 06 14:35:02 app01 systemd[1]: Started Order API Service.
dec 06 14:35:02 app01 order-api[3412]: Starting server in production mode on port 8080
dec 06 14:35:02 app01 order-api[3412]: Database connection pool initialized
```

## Veelvoorkomende fouten

- **`export` gebruiken in een `.env`-bestand**: systemd interpreteert geen shellscript. Een regel als `export APP_PORT=8080` zorgt ervoor dat de variabele niet goed wordt ingelezen.
- **Vergeten `systemctl daemon-reload` uit te voeren**: na aanpassing van een unitbestand of drop-in gebruikt systemd nog de oude definitie uit het geheugen. Bij een wijziging in uitsluitend het `.env`-bestand volstaat wel `systemctl restart`.
- **Onbedoelde spaties of shell-uitbreiding**: `KEY = value` werkt niet zoals verwacht en `$VAR`-verwijzingen worden in `EnvironmentFile` niet automatisch geëxpandeerd.
- **Te ruime rechten (`644`) op het omgevingsbestand**: elke gebruiker op de server kan dan databasewachtwoorden of tokens meelezen.

## Controle achteraf

- Controleer de bestandsrechten met `ls -l /etc/order-api/order-api.env` en verifieer `-rw-r-----`.
- Controleer met `systemctl status order-api.service` dat de drop-in `override.conf` onder `Drop-In:` wordt vermeld en de status `active (running)` is.
- Verifieer met `journalctl -u order-api.service -n 20` dat de applicatie op de ingestelde poort en omgeving draait.
---
id: applicatie-software-upgrade-checklist-terugval
title: Software-upgrade uitvoeren met checklist en terugvalplan
category: applicaties-databases
subcategory: Applicatiebeheer
description: Voer applicatie-upgrades gecontroleerd uit aan de hand van een vaste checklist voor voorbereiding, back-up, validatie en terugval naar de vorige versie.
kind: reference
platform: Linux / Platformonafhankelijk
difficulty: gemiddeld
tech: [Linux, systemd, Bash]
tags: [upgrade, update, rollback, terugvalplan, checklist, onderhoudsvenster, backup, release, wijzigingsbeheer, change management, healthcheck, applicatiebeheer]
wp: [B1-K3-W2, B1-K2-W2]
related: [applicatie-installatie-advies-checklist, applicatie-logs-onderhoud-updates, applicatie-systemd-service-omgevingsbestanden-env, applicatie-api-versiebeheer-deprecatie-beheer]
status: practice
errorcodes: []
source: "systemd Manual Pages | https://www.freedesktop.org/software/systemd/man/ | unverified | niet live gecontroleerd (2026-12)"
---
## Doel

Een ongeplande of ongeteste software-upgrade kan leiden tot langdurige uitval of dataverlies. Deze referentie biedt een vaste werkvolgorde voor voorbereiding, uitvoering, controle en terugval (*rollback*), zodat een wijziging binnen het onderhoudsvenster voorspelbaar blijft.

## Checklist per upgradefase

Doorloop elke fase op volgorde en ga pas verder naar de volgende stap wanneer het go/no-go-criterium is behaald.

| Fase | Kernacties | Vast te leggen bewijs | Go/no-go-criterium |
| --- | --- | --- | --- |
| 1. Voorbereiding | Release notes lezen, afhankelijkheden en breekpunten controleren, onderhoudsvenster melden. | Wijzigingsverzoek (RFC) en versienummers | Test op acceptatieomgeving geslaagd |
| 2. Back-up | Applicatiebestanden, configuratie en database veiligstellen vóór enige wijziging. | Back-uppad, tijdstempel en checksum of test-restore | Back-up compleet en leesbaar |
| 3. Uitvoering | Service netjes stoppen, nieuwe versie plaatsen (of symlink omzetten), migraties draaien en service starten. | Commando-uitvoer en nieuw versienummer | Service start zonder fouten |
| 4. Validatie | Healthcheck, kernfuncties, response-tijden en logbestanden controleren. | HTTP-status en logcontrole | Alle rooktests groen |
| 5. Terugval (indien nodig) | Service stoppen, oude versie en databaseback-up terugzetten, service herstarten. | Herstelmelding en logcontrole | Oude versie aantoonbaar bereikbaar |

## Praktische opdrachten voor back-up, wissel en terugval

Controleer eerst de huidige status, vrije schijfruimte en actieve versie voordat je wijzigingen aanbrengt.

```bash safe
systemctl status portaal.service --no-pager
df -h /opt /var/backups
readlink -f /opt/portaal/current
```

Werk bij voorkeur met versie-mappen en een symbolische link (`/opt/portaal/current`). Daarmee zet je de applicatiecode binnen enkele seconden vooruit of terug.

```bash admin
# 1. Service stoppen en configuratie veiligstellen
sudo systemctl stop portaal.service
sudo tar -czf /var/backups/portaal-etc-$(date +%F-%H%M).tar.gz /etc/portaal

# 2. Overschakelen naar de nieuwe release
sudo ln -sfn /opt/portaal/releases/v2.4.0 /opt/portaal/current
sudo systemctl start portaal.service

# 3. Terugval naar vorige release bij een kritieke fout
sudo systemctl stop portaal.service
sudo ln -sfn /opt/portaal/releases/v2.3.1 /opt/portaal/current
sudo systemctl start portaal.service
```

## Voorbeeld

Na het starten van de nieuwe versie verifieer je met een rooktest of de applicatie het verwachte versienummer rapporteert en gezond is.

```bash safe
curl -fsS http://127.0.0.1:8080/health
journalctl -u portaal.service --since "2 minutes ago" -p err --no-pager
```

```text output
{"status":"ok","version":"2.4.0","database":"connected"}
-- No entries --
```

## Veelvoorkomende fouten

- **Geen terugvalplan voor databasemigraties**: applicatiecode terugzetten is eenvoudig, maar een destructieve kolomwijziging in de database maakt de oude code onbruikbaar als er geen databaseback-up of terugvalscript klaarstaat.
- **Upgrade uitvoeren zonder ruimtecontrole**: een volle schijf tijdens het uitpakken of back-uppen breekt de upgrade halverwege af en laat een inconsistente staat achter.
- **Geen duidelijk beslismoment (go/no-go)**: te lang doorzoeken tijdens een mislukte upgrade overschrijdt het onderhoudsvenster; spreek vooraf een uiterste terugvaltijd af.
- **Alleen controleren of het proces draait**: een `active (running)`-status bewijst niet dat gebruikers kunnen inloggen of dat de databaseverbinding werkt.

## Controle achteraf

- Controleer of het nieuwe versienummer zichtbaar is in het health-eindpunt en de applicatielogs.
- Monitor het CPU-, geheugen- en foutpercentage gedurende ten minste 15 tot 30 minuten na vrijgave.
- Documenteer het eindresultaat, eventuele bijzonderheden en het sluiten van het onderhoudsvenster in het wijzigingslogboek.
---
id: applicatie-api-versiebeheer-deprecatie-beheer
title: API-versiebeheer en gecontroleerde deprecatie
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beheer wijzigingen in REST-API's zonder verstoring voor afnemers door versiestrategieën, deprecatie-headers en een duidelijke uitfaseringstermijn toe te passen.
kind: concept
platform: Linux / Platformonafhankelijk
difficulty: gemiddeld
tech: [REST, HTTP, Nginx]
tags: [api, versiebeheer, versioning, deprecatie, deprecation, sunset, rest, backward compatibility, breaking change, lifecycle, http-headers, reverse proxy]
wp: [B1-K2-W2, B1-K3-W2]
related: [http-statuscodes-rest, reverse-proxy-load-balancing-concept, applicatie-software-upgrade-checklist-terugval, applicatie-nginx-rate-limiting-limit-req]
status: practice
errorcodes: []
source: "Nginx Documentation | https://nginx.org/en/docs/ | unverified | niet live gecontroleerd (2026-12)"
---
## Doel

Wanneer meerdere interne of externe applicaties een REST-API gebruiken, leidt een plotselinge wijziging in veldnamen of datatypen direct tot storingen bij afnemers. Met doordacht versiebeheer en een gefaseerde deprecatie kunnen bestaande koppelingen blijven werken terwijl nieuwe functies veilig worden uitgerold.

## Versiestrategieën vergeleken

Een niet-brekende uitbreiding (zoals een extra optioneel veld in een JSON-respons) vereist meestal geen nieuwe hoofdversie. Bij een *breaking change* — zoals het verwijderen van een veld, hernoemen van een eindpunt of wijzigen van een datatype — introduceer je een nieuwe API-versie.

| Strategie | Voorbeeld | Voordeel | Nadeel |
| --- | --- | --- | --- |
| URI-padversie | `/api/v1/orders` en `/api/v2/orders` | Direct zichtbaar in logs, browser en proxy-regels | URL verandert per hoofdversie |
| HTTP-header | `Accept: application/vnd.bedrijf.v2+json` | Houdt URL's stabiel en REST-zuiver | Lastiger te testen en te routeren in eenvoudige proxies |
| Queryparameter | `/api/orders?version=2` | Eenvoudig optioneel te maken met een standaardwaarde | Caching en routing zijn minder overzichtelijk |

## Deprecatie signaleren via HTTP-headers

Voordat een oude API-versie wordt uitgezet, doorloopt deze vaste levenscyclusfasen: **Actief** -> **Gedepreceerd** -> **Uitgefaseerd (Sunset)**. In de deprecatiefase blijft de oude versie werken, maar stuurt de API of reverse proxy gestandaardiseerde headers mee zodat beheerders en ontwikkelaars tijdig gewaarschuwd worden.

In Nginx kun je deprecatie-headers centraal toevoegen op het oude pad zonder de backendcode aan te passen. Gebruik `always` zodat de headers ook bij foutantwoorden worden meegestuurd.

```ini change
# In /etc/nginx/sites-available/api.conf binnen server { ... }
location /api/v1/ {
    add_header Deprecation "true" always;
    add_header Sunset "Wed, 30 Jun 2027 23:59:59 GMT" always;
    add_header Link '</api/v2/>; rel="successor-version"' always;
    proxy_pass http://127.0.0.1:8081;
}

location /api/v2/ {
    proxy_pass http://127.0.0.1:8082;
}
```

Zodra de uitfaseringsdatum is verstreken en uit de toegangslogs blijkt dat afnemers zijn overgestapt, kan het oude pad een duidelijke `410 Gone`-respons teruggeven in plaats van een vage verbindingsfout.

## Voorbeeld

Controleer met `curl -I` of het gedepreceerde eindpunt de juiste waarschuwingsheaders terugstuurt en vergelijk dit met een reeds uitgefaseerd eindpunt.

```bash safe
curl -sI https://api.voorbeeld.local/api/v1/orders
```

```text output
HTTP/1.1 200 OK
Content-Type: application/json
Deprecation: true
Sunset: Wed, 30 Jun 2027 23:59:59 GMT
Link: </api/v2/>; rel="successor-version"
```

## Veelvoorkomende fouten

- **Stille breaking changes doorvoeren**: een veld hernoemen binnen `/api/v1/` zonder versieverhoging breekt bestaande integraties onverwacht.
- **Te veel oude versies oneindig onderhouden**: elke extra actieve API-versie vergroot de onderhouds- en beveiligingslast; leg per versie een einddatum vast.
- **Geen gebruiksmeting vóór uitschakeling**: een versie uitzetten zonder in de proxy-logs te controleren welke clients nog `/api/v1/` aanroepen veroorzaakt onnodige incidenten.
- **Vergeten om afnemers proactief te informeren**: HTTP-headers alleen zijn niet genoeg; combineer technische headers met tijdige communicatie en migratiedocumentatie.

## Controle achteraf

- Verifieer met `curl -sI` dat `Deprecation`, `Sunset` en `Link` aanwezig zijn op alle routes van de oude versie.
- Controleer in de Nginx-toegangslogs het aantal verzoeken op `/api/v1/` ten opzichte van `/api/v2/` om de migratievoortgang per client te volgen.
- Bevestig dat de migratiehandleiding en de geplande einddatum zijn vastgelegd in de applicatiedocumentatie.
