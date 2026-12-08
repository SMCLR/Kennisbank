---
id: applicatie-reverse-proxy-websocket-timeout-tuning
title: Reverse proxy WebSocket- en timeout-tuning met Nginx
category: applicaties-databases
subcategory: Webservers
description: Configureer een Nginx reverse proxy voor stabiele WebSocket-verbindingen en voorkom 504 Gateway Timeout-fouten door gerichte timeout- en bufferinstellingen.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Nginx, WebSockets, HTTP/1.1]
tags: [nginx, reverse proxy, websocket, upgrade, connection, proxy_read_timeout, proxy_send_timeout, 504 gateway timeout, 502 bad gateway, timeout tuning, keepalive, buffering]
wp: [B1-K3-W1, B1-K3-W2]
related: [reverse-proxy-load-balancing-concept, http-statuscodes-rest, applicatie-dotnet-kestrel-achter-iis-nginx, applicatie-logs-onderhoud-updates]
status: practice
errorcodes: []
source: Nginx Documentation | https://nginx.org/en/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard Nginx reverse proxy gebruikt HTTP/1.0 richting de backend en sluit inactieve verbindingen na 60 seconden. Moderne webapplicaties met WebSockets (zoals chat, dashboards of SignalR) en trage rapportage-endpoints vallen daardoor weg of geven een `504 Gateway Timeout`. Met deze procedure stem je WebSocket-headers en timeout-parameters veilig af op de achterliggende applicatie.

## Werking en belangrijkste directives

Een WebSocket start als gewone HTTP/1.1-aanvraag met de headers `Upgrade: websocket` en `Connection: Upgrade`. Omdat `Upgrade` en `Connection` hop-by-hop headers zijn, geeft Nginx ze niet automatisch door aan de upstream-server. Daarnaast bepalen de proxy-timeouts hoelang Nginx wacht op een verbinding of reactie van de applicatie.

| Directive | Standaardwaarde | Functie en aandachtspunt |
| --- | --- | --- |
| `proxy_http_version` | `1.0` | Zet op `1.1` voor WebSockets en hergebruik van upstream-verbindingen. |
| `proxy_set_header Upgrade` | Niet ingesteld | Geeft `$http_upgrade` door voor het omschakelen van het protocol. |
| `proxy_set_header Connection` | `close` | Gebruik via `map` de waarde `upgrade` of een lege string voor normale HTTP-verzoeken. |
| `proxy_connect_timeout` | `60s` | Maximale tijd voor TCP-handshake met backend; houd kort (`5s`-`10s`) voor snelle failover. |
| `proxy_read_timeout` | `60s` | Maximale wachttijd tussen twee opeenvolgende leesacties van de backend; verhoog voor WebSockets of lange API-calls. |
| `proxy_send_timeout` | `60s` | Maximale tijd voor het versturen van data richting de backend. |
| `proxy_buffering` | `on` | Schakel alleen uit (`off`) op streaming- of SSE-endpoints waar directe aflevering nodig is. |

## Configuratie aanpassen

Definieer in het `http`-blok een `map`-regel zodat normale HTTP-verzoeken geen onjuiste `Connection: upgrade`-header krijgen. Pas vervolgens de specifieke `location` voor WebSockets of lange API-verzoeken aan.

```ini change
# In /etc/nginx/nginx.conf (binnen het http-blok)
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

# In /etc/nginx/sites-available/app.conf (binnen het server-blok)
location /ws/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $connection_upgrade;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    proxy_connect_timeout 10s;
    proxy_send_timeout 300s;
    proxy_read_timeout 300s;
    proxy_buffering off;
}
```

Test de syntaxis voordat je de configuratie herlaadt zodat actieve verbindingen niet onnodig worden verbroken.

```bash safe
sudo nginx -t
sudo systemctl reload nginx
```

> [!VERIFIEER] Controleer met `nginx -V` de geinstalleerde Nginx-versie en of de backend zelf WebSocket ping/pong-frames verstuurt. Zonder periodieke ping/pong verbreekt Nginx de verbinding alsnog zodra `proxy_read_timeout` verstrijkt.

## Voorbeeld

Onderstaande uitvoer toont eerst een gezonde configuratietest en daarna een geslaagde WebSocket-handshake met statuscode `101 Switching Protocols`.

```text output
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful

HTTP/1.1 101 Switching Protocols
Server: nginx/1.24.0
Upgrade: websocket
Connection: upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

## Veelvoorkomende fouten

- **`proxy_http_version 1.1` vergeten:** Zonder HTTP/1.1 weigert de backend de upgrade en ziet de client een `400 Bad Request` of `426 Upgrade Required`.
- **Timeouts globaal op 1 uur zetten:** Een extreem hoge globale `proxy_read_timeout` houdt vastgelopen backend-workers onnodig bezet. Pas timeouts per `location` aan en combineer WebSockets met een korte heartbeat (bijvoorbeeld elke 30 seconden).
- **`proxy_buffering off` voor de hele site aanzetten:** Hierdoor moeten backend-processen wachten op trage clients, wat het aantal gelijktijdige sessies sterk verlaagt.

## Controle achteraf

Controleer de effectieve configuratie, luisterende poorten en eventuele upstream-timeoutmeldingen in het foutlogboek.

```bash safe
sudo nginx -T | grep -E "proxy_read_timeout|proxy_http_version|Upgrade"
sudo tail -n 30 /var/log/nginx/error.log
```

---
id: applicatie-docker-compose-healthcheck-depends-on
title: Docker Compose healthcheck en depends_on betrouwbaar instellen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Laat applicatiecontainers pas starten nadat afhankelijke databases of caches daadwerkelijk gezond zijn met healthcheck en depends_on condition.
kind: procedure
platform: Linux / Windows
difficulty: gemiddeld
tech: [Docker, Docker Compose, PostgreSQL]
tags: [docker, docker compose, healthcheck, depends_on, service_healthy, container startup, race condition, start_period, retries, applicatiestack]
wp: [B1-K3-W1, B1-K2-W2]
related: [docker-compose-applicatiestack, applicatie-logs-onderhoud-updates, applicatie-reverse-proxy-websocket-timeout-tuning, applicatie-dotnet-kestrel-achter-iis-nginx]
status: practice
errorcodes: []
source: Docker Docs | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard `depends_on`-lijst in Docker Compose wacht alleen tot een container is gestart, niet tot de database of message broker echt klaar is om verbindingen te accepteren. Daardoor crasht een applicatiecontainer vaak tijdens het opstarten met een verbindingsfout. Door `healthcheck` te combineren met `condition: service_healthy` los je deze race condition structureel op.

## Healthcheck-parameters en opstartcondities

Docker voert periodiek een testcommando uit binnen de container en zet de status op `starting`, `healthy` of `unhealthy`. Alleen wanneer een service de status `healthy` bereikt, start Docker Compose de afhankelijke applicatiecontainer.

| Sleutel | Voorbeeldwaarde | Betekenis |
| --- | --- | --- |
| `test` | `["CMD-SHELL", "pg_isready -U app"]` | Commando dat exitcode `0` geeft bij gezond en `1` bij ongezond. |
| `interval` | `10s` | Tijd tussen twee opeenvolgende gezondheidscontroles. |
| `timeout` | `5s` | Maximale duur voordat een enkele controle als mislukt telt. |
| `retries` | `5` | Aantal opeenvolgende mislukkingen voordat de status `unhealthy` wordt. |
| `start_period` | `20s` | Opstartperiode waarin mislukte checks nog niet meetellen voor `retries`. |
| `condition` | `service_healthy` | Bepaalt in `depends_on` dat de afhankelijkheid eerst gezond moet zijn. |

## Compose-bestand configureren

Gebruik in het `test`-commando altijd een tool die al in de image aanwezig is, zoals `pg_isready` voor PostgreSQL of `redis-cli ping` voor Redis. Combineer `depends_on` met een `restart`-beleid voor veerkracht na tijdelijke storingen.

```yaml change
services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: appdb
      POSTGRES_USER: appuser
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U appuser -d appdb"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 20s

  webapp:
    image: myorg/webapp:1.4
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    ports:
      - "8080:8080"
```

Start de stack en volg de opstartvolgorde zonder oude containers achter te laten.

```bash safe
docker compose config
docker compose up -d
```

> [!VERIFIEER] De uitgebreide `depends_on`-vorm met `condition: service_healthy` werkt standaard in Docker Compose v2 (`docker compose`). Gebruik je op een oudere server nog het losse `docker-compose` v1-commando, controleer dan eerst de versie met `docker compose version`.

## Voorbeeld

Tijdens `docker compose up -d` wacht Compose zichtbaar op de healthcheck van `db` voordat `webapp` wordt gestart.

```text output
[+] Running 3/3
 ✔ Network stack_default  Created                                  0.1s
 ✔ Container stack-db-1   Healthy                                 11.4s
 ✔ Container stack-webapp-1 Started                               11.9s

NAME             IMAGE                STATUS
stack-db-1       postgres:16-alpine   Up 24 seconds (healthy)
stack-webapp-1   myorg/webapp:1.4     Up 12 seconds
```

## Veelvoorkomende fouten

- **Ontbrekende tool in minimale image:** `curl` of `wget` zit vaak niet in `distroless` of `alpine`-images, waardoor de healthcheck altijd faalt met exitcode `127`. Gebruik een ingebouwde client (`pg_isready`, `mysqladmin`) of een klein health-commando van de applicatie zelf.
- **Te korte `start_period`:** Bij een eerste database-initialisatie of grote migratie raakt de container `unhealthy` voordat de opstart klaar is.
- **Geen retry-logica in de applicatie:** Een healthcheck garandeert alleen een schone startvolgorde; als de database later herstart, moet de applicatie alsnog zelf opnieuw kunnen verbinden.

## Controle achteraf

Controleer zowel de overzichtstatus als de laatste uitvoer van de healthcheck via `docker inspect`.

```bash safe
docker compose ps
docker inspect --format "{{json .State.Health}}" stack-db-1
```

---
id: applicatie-dotnet-kestrel-achter-iis-nginx
title: ASP.NET Core met Kestrel hosten achter IIS of Nginx
category: applicaties-databases
subcategory: Webservers
description: Configureer een ASP.NET Core-applicatie met Kestrel veilig achter IIS of Nginx met correcte Forwarded Headers, systemd- of IIS-integratie en HTTPS-afhandeling.
kind: procedure
platform: Linux / Windows
difficulty: gevorderd
tech: [.NET, Kestrel, IIS, Nginx]
tags: [dotnet, asp.net core, kestrel, iis, nginx, reverse proxy, forwarded headers, aspnetcore module, systemd, hosting bundle, https, app pool]
wp: [B1-K3-W1, B1-K3-W2, B1-K2-W2]
related: [iis-website-installeren-beheren, reverse-proxy-load-balancing-concept, applicatie-reverse-proxy-websocket-timeout-tuning, http-statuscodes-rest]
status: practice
errorcodes: []
source: Microsoft Learn ASP.NET Core | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

ASP.NET Core draait op de ingebouwde Kestrel-webserver. In productie plaats je Kestrel meestal achter een reverse proxy zoals Nginx (Linux) of IIS (Windows) voor TLS-terminatie, meerdere sites op poort 443, centrale logging en procesbeheer. Deze handleiding laat zien hoe je beide scenario's betrouwbaar inricht zonder verbroken redirects of startfouten.

## Architectuurvergelijking IIS versus Nginx

Op Windows kan IIS via de ASP.NET Core Module (ANCM) de app direct in het IIS-workerproces draaien (In-Process) of doorsturen naar Kestrel (Out-of-Process). Op Linux draait Kestrel als `systemd`-service op `127.0.0.1` en handelt Nginx het externe verkeer af.

| Onderdeel | Windows met IIS | Linux met Nginx |
| --- | --- | --- |
| Benodigde component | .NET Hosting Bundle (inclusief ANCM) | .NET Runtime + Nginx + `systemd` |
| Procesbeheer | IIS Application Pool (`No Managed Code`) | `systemd` unit met `Restart=always` |
| Poortbinding Kestrel | Automatisch beheerd door ANCM | Lokaal op `http://127.0.0.1:5000` |
| Client-IP en HTTPS-detectie | Automatisch door IIS/ANCM doorgegeven | Vereist `X-Forwarded-For` en `X-Forwarded-Proto` plus Forwarded Headers middleware |

## Configuratie op Linux en Windows

Maak op Linux een eigen `systemd`-service aan zodat Kestrel onder een niet-bevoorrechte gebruiker draait en automatisch herstart na een crash of reboot.

```ini change
# /etc/systemd/system/kestrel-portal.service
[Unit]
Description=ASP.NET Core Portal op Kestrel
After=network.target

[Service]
WorkingDirectory=/var/www/portal
ExecStart=/usr/bin/dotnet /var/www/portal/Portal.dll
Restart=always
RestartSec=10
SyslogIdentifier=kestrel-portal
User=www-data
Environment=ASPNETCORE_ENVIRONMENT=Production
Environment=ASPNETCORE_URLS=http://127.0.0.1:5000

[Install]
WantedBy=multi-user.target
```

Op Windows controleer je of de juiste .NET Hosting Bundle is geinstalleerd en of de IIS Application Pool op `No Managed Code` staat, omdat .NET Core niet via de klassieke .NET Framework CLR draait.

```powershell safe
Get-WebConfigurationProperty -PSPath "IIS:\AppPools\PortalPool" -Filter "." -Name "managedRuntimeVersion"
dotnet --list-runtimes
```

> [!VERIFIEER] Controleer welke .NET LTS-versie (zoals .NET 8 of .NET 10) de applicatie vereist via het `.runtimeconfig.json`-bestand in de publicatiemap. Zorg daarnaast dat de applicatie op Linux `UseForwardedHeaders` aanroept voordat authenticatie- of HTTPS-redirect-middleware draait.

## Voorbeeld

Na het inschakelen van de `systemd`-service en het herladen van Nginx reageert de applicatie via HTTPS terwijl Kestrel alleen op loopback luistert.

```text output
● kestrel-portal.service - ASP.NET Core Portal op Kestrel
     Loaded: loaded (/etc/systemd/system/kestrel-portal.service; enabled)
     Active: active (running) since Mon 2026-12-07 09:15:12 CET; 3min ago
   Main PID: 2148 (dotnet)

HTTP/2 200
server: nginx
content-type: text/html; charset=utf-8
strict-transport-security: max-age=31536000
```

## Veelvoorkomende fouten

- **IIS HTTP 500.19 of 502.5 na publicatie:** Meestal ontbreekt de bijpassende versie van de .NET Hosting Bundle of is IIS na installatie niet herstart met `iisreset`.
- **Oneindige redirect-lus of `http://`-links achter Nginx:** Nginx stuurt `X-Forwarded-Proto` niet mee of Kestrel negeert de header omdat de proxy niet in `KnownProxies` staat.
- **Kestrel publiek laten luisteren op `0.0.0.0:5000`:** Hierdoor kunnen clients de reverse proxy en TLS-beveiliging omzeilen. Bind altijd op `127.0.0.1` of een Unix-socket.

## Controle achteraf

Verifieer op Linux dat Kestrel alleen lokaal luistert en geen fouten logt in `journalctl`, of controleer op Windows het Event Log (`Application`).

```bash safe
sudo ss -tlnp | grep 5000
sudo journalctl -u kestrel-portal.service -n 25 --no-pager
```

---
id: applicatie-java-tomcat-heap-logs-basisbeheer
title: Apache Tomcat basisbeheer van JVM-heap en logbestanden
category: applicaties-databases
subcategory: Applicatiebeheer
description: Stel JVM-geheugenlimieten voor Apache Tomcat gecontroleerd in via setenv en analyseer catalina- en access-logs bij geheugen- of startproblemen.
kind: procedure
platform: Linux / Windows
difficulty: gemiddeld
tech: [Java, Apache Tomcat, JVM]
tags: [java, tomcat, jvm, heap, xms, xmx, setenv, catalina.out, outofmemoryerror, gc, logrotatie, applicatiebeheer]
wp: [B1-K3-W1, B1-K3-W2]
related: [applicatie-logs-onderhoud-updates, http-statuscodes-rest, applicatie-reverse-proxy-websocket-timeout-tuning, applicatie-docker-compose-healthcheck-depends-on]
status: practice
errorcodes: []
source: Apache Tomcat Documentation | https://tomcat.apache.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Java-webapplicaties op Apache Tomcat hebben zonder expliciete JVM-instellingen vaak te weinig of juist onvoorspelbaar veel geheugen toegewezen, wat leidt tot `OutOfMemoryError` of ingrijpen door de Linux OOM-killer. Met dit basisbeheer stel je heap-grenzen netjes in via `setenv` en weet je precies in welke Tomcat-logbestanden je storingen moet onderzoeken.

## JVM-heapopties en Tomcat-logbestanden

Pas JVM-opties nooit rechtstreeks aan in `catalina.sh` of `catalina.bat`, omdat updates dat bestand overschrijven. Tomcat laadt automatisch `bin/setenv.sh` (Linux) of `bin/setenv.bat` (Windows) als dit bestand bestaat. Gebruik daarbij `CATALINA_OPTS` in plaats van `JAVA_OPTS`, zodat alleen het serverproces en niet het aparte `shutdown.sh`-commando de volledige heap reserveert.

| Onderdeel | Locatie of vlag | Doel in het dagelijks beheer |
| --- | --- | --- |
| `-Xms` / `-Xmx` | `CATALINA_OPTS` | Stelt start- en maximumgrootte van de JVM-heap in (vaak gelijk voor stabiele prestaties). |
| `-XX:+HeapDumpOnOutOfMemoryError` | `CATALINA_OPTS` | Schrijft automatisch een `.hprof`-dump weg bij een `OutOfMemoryError` voor analyse. |
| `catalina.out` | `logs/catalina.out` | Vangt `stdout` en `stderr` op; vereist externe rotatie zoals `logrotate`. |
| `catalina.YYYY-MM-DD.log` | `logs/` | Tomcat-servermeldingen, deploymentfouten en opstartduur per dag geroteerd. |
| `localhost_access_log.*.txt` | `logs/` | HTTP-toegangslog met statuscodes, paden en responstijden per verzoek. |

## Heap instellen via setenv

Laat op een server altijd voldoende RAM vrij voor het besturingssysteem, Metaspace en thread-stacks (als vuistregel maximaal 50% tot 70% van het beschikbare geheugen voor `-Xmx`). Op Windows met een Tomcat-service stel je dezelfde vlaggen in via het hulpprogramma `tomcat9w.exe` (tabblad Java) in plaats van `setenv.bat`.

```bash change
# /opt/tomcat/bin/setenv.sh
export CATALINA_OPTS="$CATALINA_OPTS -Xms1024m -Xmx2048m"
export CATALINA_OPTS="$CATALINA_OPTS -XX:+HeapDumpOnOutOfMemoryError"
export CATALINA_OPTS="$CATALINA_OPTS -XX:HeapDumpPath=/var/log/tomcat/dumps"
```

Zorg dat het script uitvoerbaar is en herstart de Tomcat-service gecontroleerd.

```bash safe
sudo chmod +x /opt/tomcat/bin/setenv.sh
sudo systemctl restart tomcat
```

> [!VERIFIEER] Controleer de gebruikte Tomcat- en Java-versie (`catalina.sh version`). Tomcat 10 en hoger gebruiken de `jakarta.*`-namespace in plaats van `javax.*`, en moderne Java LTS-versies (17/21) ondersteunen andere garbage-collector-vlaggen dan oudere Java 8-installaties.

## Voorbeeld

Na herstart controleer je via het draaiende proces of de nieuwe heap-grenzen actief zijn en zoek je in de logs naar een schone opstartmelding of geheugenfouten.

```text output
tomcat   1842  3.4 18.2 3812420 1489200 ? Ssl 10:02 0:18 /usr/bin/java -Xms1024m -Xmx2048m -XX:+HeapDumpOnOutOfMemoryError ...

07-Dec-2026 10:02:14.812 INFO [main] org.apache.catalina.startup.Catalina.start Server startup in [4218] milliseconds
```

## Veelvoorkomende fouten

- **`JAVA_OPTS` gebruiken in plaats van `CATALINA_OPTS`:** Bij het stoppen van Tomcat probeert het stopscript opnieuw `2048m` heap te claimen, wat op een volle server kan mislukken.
- **`-Xmx` hoger zetten dan beschikbaar geheugen:** De JVM crasht dan niet met een nette `OutOfMemoryError`, maar wordt abrupt beeindigd door de OS OOM-killer zonder heap-dump.
- **`catalina.out` vergeten te roteren:** Dit bestand groeit onbeperkt door en kan de hele `/var`- of rootpartitie vullen.

## Controle achteraf

Controleer de actieve JVM-argumenten, vrije schijfruimte in de logmap en eventuele `SEVERE`-meldingen in het huidige catalina-logboek.

```bash safe
ps -ef | grep -i catalina
df -h /opt/tomcat/logs
grep -iE "SEVERE|OutOfMemoryError" /opt/tomcat/logs/catalina.*.log | tail -n 20
```

---
id: applicatie-php-fpm-pool-tuning-pm-max-children
title: PHP-FPM pool-tuning en pm.max_children berekenen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Bereken en configureer pm.max_children en procesbeheer in PHP-FPM-pools zodat PHP-applicaties stabiel presteren zonder geheugenuitputting of 502- en 504-fouten.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [PHP-FPM, Nginx, Linux]
tags: [php, php-fpm, www.conf, pm.max_children, pm.dynamic, pm.ondemand, pm.static, memory tuning, 502 bad gateway, 504 gateway timeout, pool tuning, rss]
wp: [B1-K3-W1, B1-K3-W2]
related: [applicatie-reverse-proxy-websocket-timeout-tuning, http-statuscodes-rest, applicatie-logs-onderhoud-updates, reverse-proxy-load-balancing-concept]
status: practice
errorcodes: []
source: PHP Documentation | https://www.php.net/docs.php | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een PHP-applicatie achter Nginx traag wordt of plotseling `502 Bad Gateway` en `504 Gateway Timeout` geeft, is een verkeerd afgestemde PHP-FPM-pool vaak de oorzaak. Een te lage `pm.max_children` laat verzoeken in de wachtrij vastlopen, terwijl een te hoge waarde het RAM uitput en de Linux OOM-killer activeert. Met dit artikel meet je het werkelijke geheugengebruik per worker en bereken je veilige poolwaarden.

## Procesbeheermodi en geheugenberekening

Elke PHP-FPM-pool gebruikt een procesbeheermodus (`pm`) en een harde bovengrens aan gelijktijdige PHP-workers (`pm.max_children`).

| Modus (`pm`) | Werking | Geschikt voor |
| --- | --- | --- |
| `dynamic` | Houdt een flexibel aantal rustende workers paraat tussen `min_spare` en `max_spare`. | De meeste productie-applicaties met wisselend verkeer. |
| `static` | Houdt altijd exact `pm.max_children` workers actief in het geheugen. | Drukke dedicated servers met voorspelbare belasting en lage latency-eis. |
| `ondemand` | Start workers pas bij binnenkomend verkeer en stopt ze na `pm.process_idle_timeout`. | Meerdere kleine websites met laag verkeer op een gedeelde server. |

Bereken `pm.max_children` met een veiligheidsmarge: trek het geheugen van het OS, Nginx en eventuele lokale databases af van het totale RAM, en deel het resterende beschikbare RAM door het gemiddelde RSS-geheugen per PHP-FPM-worker (inclusief circa 15% reserve). Bijvoorbeeld: 2048 MB beschikbaar voor PHP gedeeld door 64 MB per worker geeft maximaal `32` workers, veilig afgerond naar `25`-`28`.

## Worker-geheugen meten en pool aanpassen

Meet eerst tijdens representatieve belasting het gemiddelde geheugengebruik (RSS in MB) van actieve `php-fpm`-workers.

```bash safe
ps --no-headers -o rss,cmd -C php-fpm8.2 | awk '{sum+=$1; n++} END {if(n>0) printf "Workers: %d, Gemiddeld: %.1f MB\n", n, sum/n/1024}'
```

Pas vervolgens de poolconfiguratie aan. Zorg dat `pm.start_servers` altijd tussen `pm.min_spare_servers` en `pm.max_spare_servers` ligt, en stel `pm.max_requests` in om sluipende geheugenlekken in extensies op te vangen.

```ini change
# /etc/php/8.2/fpm/pool.d/www.conf
[www]
pm = dynamic
pm.max_children = 28
pm.start_servers = 6
pm.min_spare_servers = 4
pm.max_spare_servers = 10
pm.max_requests = 500
pm.status_path = /fpm-status
request_terminate_timeout = 60s
```

> [!VERIFIEER] Het configuratiepad en de procesnaam hangen af van de distributie en PHP-versie: op Debian en Ubuntu staat de pool onder `/etc/php/8.x/fpm/pool.d/www.conf` (`php-fpm8.x`), op RHEL/Rocky Linux meestal onder `/etc/php-fpm.d/www.conf` (`php-fpm`).

## Voorbeeld

Hieronder zie je eerst de kenmerkende waarschuwing bij een te kleine pool en daarna een gezonde statustelling nadat `pm.max_children` is verhoogd.

```text output
[07-Dec-2026 11:14:02] WARNING: [pool www] server reached pm.max_children setting (5), consider raising it

pool:                 www
process manager:      dynamic
active processes:     7
idle processes:       5
total processes:      12
max active processes: 19
max children reached: 0
```

## Veelvoorkomende fouten

- **`pm.max_children` zonder meting verhogen:** Als elke WordPress- of Laravel-worker 90 MB gebruikt, leidt `pm.max_children = 60` op een 4 GB-server direct tot zwaar swappen of OOM-kills.
- **`pm.max_requests = 0` laten staan:** Workers worden dan nooit gerecycled, waardoor geheugengroei door PHP-extensies op termijn het beschikbare RAM opeet.
- **Alleen PHP-FPM aanpassen bij trage queries:** Als `max children reached` blijft oplopen ondanks voldoende workers, blokkeren vaak trage databasequeries of externe API-calls de workers.

## Controle achteraf

Test de PHP-FPM-configuratie, herlaad de service zonder lopende verzoeken af te breken en controleer het foutlogboek op nieuwe capaciteitswaarschuwingen.

```bash safe
sudo php-fpm8.2 -t
sudo systemctl reload php8.2-fpm
sudo grep -i "max_children" /var/log/php8.2-fpm.log | tail -n 10
```
