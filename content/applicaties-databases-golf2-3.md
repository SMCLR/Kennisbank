---
id: applicatie-twelve-factor-app-config-omgeving
title: Twelve-Factor App configuratie via omgevingsvariabelen
category: applicaties-databases
subcategory: Applicatiearchitectuur
description: Scheid applicatiecode strikt van omgevingsconfiguratie door instellingen en secrets via omgevingsvariabelen per DTAP-omgeving aan te bieden.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Twelve-Factor, Docker, Linux, Systemd, Environment Variables]
tags: [twelve-factor, 12-factor, config, omgevingsvariabelen, environment-variables, env, secrets, dtap, deployment, container, configuratiebeheer]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [docker-compose-applicatiestack, odbc-jdbc-connection-strings-beheer, applicatie-blue-green-canary-database-compatibiliteit, applicatie-session-state-sticky-vs-redis]
status: general
errorcodes: []
source: The Twelve-Factor App (III. Config) | https://12factor.net/config | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit principe wanneer je een applicatie zonder codewijzigingen wilt uitrollen over ontwikkel-, test-, acceptatie- en productieomgevingen (DTAP). Volgens factor III van de Twelve-Factor App methodiek hoort alles wat tussen omgevingen verschilt buiten de broncode en in omgevingsvariabelen te staan.

## Kernprincipe en scheiding van instellingen

Een goede vuistregel is de open-sourcetest: zou je de Git-repository op elk moment openbaar kunnen maken zonder wachtwoorden, API-sleutels of interne servernamen te lekken? Zo niet, dan staat er configuratie in de code die naar de omgeving moet verhuizen.

| Type waarde | Voorbeeld | Hoort in broncode? | Aanbevolen opslag |
| :--- | :--- | :--- | :--- |
| Applicatielogica en routes | `/api/v1/orders` | Ja | Git-repository |
| Databaseverbinding | `DATABASE_URL` | Nee | Omgevingsvariabele of secret store |
| Externe API-sleutels | `SMTP_PASSWORD` | Nee | Vault / secret manager / beperkt `.env`-bestand |
| Omgevingsgedrag | `LOG_LEVEL=info` | Nee | Systemd `EnvironmentFile` of container-env |
| Poort en bind-adres | `APP_PORT=8080` | Nee | Omgevingsvariabele per host of orkestrator |

### Configuratie aanbieden via systemd en Docker Compose

Op een Linux-applicatieserver (`SRV-APP-01`) plaats je omgevingsvariabelen in een afgeschermd bestand dat alleen door `root` en de servicegebruiker leesbaar is (`chmod 600`), en koppel je dit aan de systemd-unit.

```text safe
# /etc/contoso-api/prod.env (rechten: 600, eigenaar: root:contoso)
APP_ENV=production
APP_PORT=8080
LOG_LEVEL=warn
DATABASE_URL=postgresql://app_user:VervangDoorSecret@db01.contoso.local:5432/orders_prod
REDIS_URL=redis://10.20.10.25:6379/0
```

```ini change admin
# /etc/systemd/system/contoso-api.service
[Unit]
Description=Contoso Orders API
After=network-online.target

[Service]
User=contoso
WorkingDirectory=/opt/contoso-api
EnvironmentFile=/etc/contoso-api/prod.env
ExecStart=/usr/bin/node /opt/contoso-api/server.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

Bij containers geef je variabelen mee via `env_file` in plaats van waarden in de `Dockerfile` te bakken (`ENV` met wachtwoorden).

```yaml change
services:
  orders-api:
    image: registry.contoso.local/orders-api:2.4.1
    env_file:
      - /srv/secrets/orders-api.prod.env
    environment:
      - APP_PORT=8080
      - LOG_LEVEL=info
```

> [!VERIFIEER] In Kubernetes en Docker Swarm worden gevoelige waarden bij voorkeur als gemounte Secret-bestanden (bijvoorbeeld `/run/secrets/db_password`) aangeboden in plaats van platte omgevingsvariabelen, omdat omgevingsvariabelen soms zichtbaar zijn in crashdumps of `docker inspect`. Controleer de beveiligingseisen van jouw platformversie.

## Voorbeeld

Je controleert op `SRV-APP-01` (`10.20.10.14`) de bestandsrechten van het env-bestand, herlaadt systemd en verifieert dat de service draait zonder geheimen te loggen.

```bash change admin
chmod 640 /etc/contoso-api/prod.env
chown root:contoso /etc/contoso-api/prod.env
systemctl daemon-reload
systemctl restart contoso-api
systemctl status contoso-api --no-pager
```

```text output
● contoso-api.service - Contoso Orders API
     Loaded: loaded (/etc/systemd/system/contoso-api.service; enabled)
     Active: active (running) since Wed 2026-12-02 10:14:22 CET; 3s ago
   Main PID: 4182 (node)
      Tasks: 11 (limit: 4612)
     Memory: 48.2M
     CGroup: /system.slice/contoso-api.service
             └─4182 /usr/bin/node /opt/contoso-api/server.js

Dec 02 10:14:22 SRV-APP-01 node[4182]: [INFO] Loaded config for APP_ENV=production on port 8080
Dec 02 10:14:22 SRV-APP-01 node[4182]: [INFO] Connected to db01.contoso.local:5432/orders_prod
```

## Veelvoorkomende fouten

- Een `.env`-bestand met productiewachtwoorden per ongeluk meenemen in Git door een ontbrekende regel in `.gitignore`.
- Instellingen groeperen op omgevingsnaam in de code (zoals `if env == "prod"`), waardoor nieuwe omgevingen zoals een staging-server codewijzigingen vereisen.
- De applicatie laten doorstarten met lege defaults wanneer een verplichte variabele zoals `DATABASE_URL` ontbreekt, in plaats van direct te falen bij opstarten (fail-fast).
- Volledige omgevingsvariabelen wegschrijven naar debug-logs, waardoor wachtwoorden in centrale logsystemen belanden.

## Controle achteraf

Controleer dat de bestandsrechten op het configuratiebestand restrictief zijn en dat geen geheimen in de Git-geschiedenis of proceslogs voorkomen.

```bash safe
ls -l /etc/contoso-api/prod.env
journalctl -u contoso-api -n 20 --no-pager | grep -iE "password|secret|token" || echo "Geen secrets in recente logs"
```

---
id: applicatie-blue-green-canary-database-compatibiliteit
title: Blue-Green en Canary deployments met databasecompatibiliteit
category: applicaties-databases
subcategory: Deployment en releasebeheer
description: Rol nieuwe applicatieversies zonder downtime uit via Blue-Green of Canary door databaseschema-wijzigingen voorwaarts en achterwaarts compatibel te maken.
kind: concept
platform: Platformonafhankelijk (PostgreSQL / Linux / Load Balancer)
difficulty: gevorderd
tech: [Blue-Green, Canary, PostgreSQL, SQL, Load Balancing]
tags: [blue-green, canary, deployment, database-migratie, expand-contract, zero-downtime, schema-wijziging, rollback, releasebeheer, compatibiliteit]
wp: [B1-K2-W2, P2-K1-W2, P2-K2-W1]
related: [database-replicatie-ha-concept, reverse-proxy-load-balancing-concept, postgresql-back-up-pg-dump-restore, applicatie-twelve-factor-app-config-omgeving]
status: practice
errorcodes: []
source: Martin Fowler - Evolutionary Database Design | https://martinfowler.com/articles/evodb.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze aanpak wanneer je een applicatie zonder onderhoudsvenster wilt bijwerken met Blue-Green of Canary deployment, terwijl beide applicatieversies tegelijk tegen dezelfde productie-database werken. Zonder schema-compatibiliteit crasht de oude versie direct tijdens de overgang of bij een rollback.

## Deploymentstrategie en Expand-and-Contract patroon

Bij Blue-Green draaien versie N (Blue) en versie N+1 (Green) naast elkaar achter een load balancer totdat het verkeer wordt omgeschakeld. Bij Canary krijgt eerst een klein percentage gebruikers (bijvoorbeeld 5%) versie N+1. In beide gevallen moet het databaseschema tijdelijk zowel versie N als versie N+1 ondersteunen. Dit los je op met het **Expand-and-Contract** patroon in drie releases.

| Fase | Actie op database | Actie op applicatie | Veilige rollback? |
| :--- | :--- | :--- | :--- |
| 1. Expand | Voeg nieuwe kolom of tabel toe (`NULL` toegestaan), laat oude kolom intact | Nog op versie N, daarna uitrol N+1 die naar beide kolommen schrijft | Ja, versie N blijft werken |
| 2. Migrate | Vul historische rijen aan (backfill) in kleine batches zonder tabel-lock | Versie N+1 leest uit nieuwe kolom met fallback op oude kolom | Ja, oude kolom blijft gevuld |
| 3. Contract | Zet `NOT NULL` constraint en verwijder oude kolom nadat Blue is gestopt | Alleen versie N+2 draait en gebruikt uitsluitend de nieuwe kolom | Alleen naar N+2 of via backup |

### Voorbeeld van een veilige kolomhernoeming in PostgreSQL

Stel dat kolom `klant_naam` hernoemd moet worden naar `volledige_naam`. Een directe `ALTER TABLE ... RENAME COLUMN` breekt direct de draaiende Blue-instanties. In plaats daarvan gebruik je onderstaande Expand-stap.

```sql change
-- Fase 1 (Expand): nieuwe kolom toevoegen zonder lange lock
ALTER TABLE klanten
    ADD COLUMN volledige_naam VARCHAR(150);

-- Tijdelijke trigger zodat ook versie N (Blue) de nieuwe kolom vult
CREATE OR REPLACE FUNCTION sync_klant_naam() RETURNS TRIGGER AS $$
BEGIN
    IF NEW.volledige_naam IS NULL AND NEW.klant_naam IS NOT NULL THEN
        NEW.volledige_naam := NEW.klant_naam;
    ELSIF NEW.klant_naam IS NULL AND NEW.volledige_naam IS NOT NULL THEN
        NEW.klant_naam := NEW.volledige_naam;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sync_klant_naam
BEFORE INSERT OR UPDATE ON klanten
FOR EACH ROW EXECUTE FUNCTION sync_klant_naam();
```

Na het uitrollen van versie N+1 op Green en het omzetten van verkeer (eerst 10% Canary, daarna 100%) vul je oudere rijen in batches aan en ruim je in de volgende release op.

```sql change
-- Fase 2 (Backfill in veilige batch)
UPDATE klanten
SET volledige_naam = klant_naam
WHERE volledige_naam IS NULL
  AND klant_id BETWEEN 1 AND 50000;
```

> [!VERIFIEER] In PostgreSQL 11 en nieuwer is `ADD COLUMN ... DEFAULT` met een constante waarde meestal direct zonder tabelherschrijving, maar bij MySQL/MariaDB of oudere databaseversies kan `ALTER TABLE` nog steeds een volledige tabel-lock veroorzaken. Test DDL-migraties eerst op een kopie met productiegrootte.

## Voorbeeld

Op databasehost `SRV-DB-01.contoso.local` (`10.20.10.30`) controleer je tijdens een Canary-uitrol of er nog rijen zijn met een lege `volledige_naam` en of er geen geblokkeerde queries ontstaan.

```bash safe
psql -h 10.20.10.30 -U dba_admin -d orders_prod -c "SELECT count(*) AS nog_te_vullen FROM klanten WHERE volledige_naam IS NULL;"
psql -h 10.20.10.30 -U dba_admin -d orders_prod -c "SELECT pid, state, wait_event_type, left(query, 50) FROM pg_stat_activity WHERE wait_event_type = 'Lock';"
```

```text output
 nog_te_vullen
---------------
             0
(1 row)

 pid | state | wait_event_type | left
-----+-------+-----------------+------
(0 rows)
```

## Veelvoorkomende fouten

- Een kolom direct hernoemen (`RENAME COLUMN`) of verwijderen (`DROP COLUMN`) voordat alle oude Blue-instanties volledig zijn uitgefaseerd.
- Een `NOT NULL`-kolom zonder veilige tussenstap toevoegen, waardoor `INSERT`-queries van versie N direct mislukken.
- Een grote backfill-`UPDATE` in een enkele transactie over miljoenen rijen draaien, wat lock-contention en replicatievertraging veroorzaakt.
- Vergeten om na een mislukte Canary-test te controleren of de nieuwe versie al nieuwe tabelwaarden heeft weggeschreven die de oude versie niet herkent.

## Controle achteraf

Verifieer op de load balancer dat 100% van het verkeer op de nieuwe doelgroep (Green) loopt en controleer de database-errorlogs op SQL-fouten (zoals ontbrekende kolommen of constraint-fouten) voordat je fase 3 (Contract) inplant.

```bash safe
psql -h 10.20.10.30 -U dba_admin -d orders_prod -c "\d klanten"
```

---
id: applicatie-session-state-sticky-vs-redis
title: Session state in webclusters met sticky sessions of Redis
category: applicaties-databases
subcategory: Webapplicaties en schaalbaarheid
description: Kies en configureer sessiebeheer achter een load balancer door sticky sessions af te wegen tegen een centrale Redis session store.
kind: concept
platform: Linux / Nginx / Redis
difficulty: gemiddeld
tech: [Redis, Nginx, HTTP Sessions, Load Balancing, Clustering]
tags: [session-state, sticky-sessions, session-affinity, redis, load-balancing, stateless, webcluster, failover, cookies, caching]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W3]
related: [nosql-redis-mongodb-concepten, reverse-proxy-load-balancing-concept, applicatie-twelve-factor-app-config-omgeving, iis-website-installeren-beheren]
status: practice
errorcodes: []
source: Redis Documentation - Session Management | https://redis.io/docs/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit overzicht wanneer een webapplicatie op meerdere achterliggende servers draait achter een load balancer en gebruikers aangemeld moeten blijven. Als sessies lokaal in het geheugen van een enkele webserver staan, worden gebruikers willekeurig uitgelogd zodra de load balancer hun volgende verzoek naar een andere node stuurt.

## Sticky sessions versus externe Redis session store

Er zijn twee gangbare strategieen: sessie-affiniteit op de load balancer (**sticky sessions**) of het verplaatsen van sessiedata naar een gedeelde in-memory store zoals **Redis** (stateless webnodes).

| Criterium | Sticky sessions (in-memory op webnode) | Centrale Redis session store |
| :--- | :--- | :--- |
| Architectuur webnodes | Stateful (gebonden aan een server) | Stateless (elke node kan elk verzoek verwerken) |
| Failover bij serveruitval | Sessie gaat verloren; gebruiker moet opnieuw inloggen | Sessie blijft behouden bij uitval van een webnode |
| Verkeersverdeling | Kan scheef raken (bijvoorbeeld veel kantoorverkeer achter een NAT-IP) | Gelijkmatige verdeling over alle webnodes |
| Rolling updates / autoscaling | Moeilijker; drainen van actieve sessies nodig | Eenvoudig; webnodes zijn direct bij te schalen of te herstarten |
| Complexiteit en afhankelijkheid | Laag; alleen load balancer configureren | Extra component; vereist hoogbeschikbare Redis (Sentinel/Cluster) |

### Voorbeeldconfiguratie in Nginx en Redis

Wanneer een legacy-applicatie geen externe session store ondersteunt, kun je tijdelijk `ip_hash` in Nginx gebruiken als sticky session op `SRV-LB-01`.

```text change
# /etc/nginx/conf.d/portal-sticky.conf (tijdelijk voor stateful legacy apps)
upstream portal_backend {
    ip_hash;
    server 10.20.10.21:8080 max_fails=3 fail_timeout=30s;
    server 10.20.10.22:8080 max_fails=3 fail_timeout=30s;
}
```

Voor moderne, schaalbare applicaties gebruik je round-robin op Nginx en sla je sessies met een vervaltijd (TTL) op in Redis op `10.20.10.25`.

```text change
# /etc/redis/redis.conf (relevante instellingen voor session store op SRV-REDIS-01)
bind 10.20.10.25 127.0.0.1
port 6379
requirepass SterkSessieWachtwoord2026
maxmemory 1gb
maxmemory-policy volatile-lru
appendonly yes
```

In de applicatieconfiguratie (omgevingsvariabelen op `SRV-WEB-01` en `SRV-WEB-02`) verwijs je naar dezelfde Redis-instantie met een duidelijke key-prefix en TTL (bijvoorbeeld 1800 seconden).

```text safe
SESSION_DRIVER=redis
REDIS_HOST=10.20.10.25
REDIS_PORT=6379
SESSION_PREFIX=contoso:sess:
SESSION_TTL_SECONDS=1800
```

> [!VERIFIEER] De open-source versie van Nginx ondersteunt alleen `ip_hash` en `hash`; cookie-gebaseerde `sticky cookie` is onderdeel van Nginx Plus (of alternatieven zoals HAProxy en Traefik). Raadpleeg de documentatie van jouw gebruikte load balancer.

## Voorbeeld

Je test op `SRV-REDIS-01` (`10.20.10.25`) of sessiesleutels daadwerkelijk in Redis verschijnen, een geldige TTL hebben en door zowel `SRV-WEB-01` als `SRV-WEB-02` gedeeld worden.

```bash safe
redis-cli -h 10.20.10.25 -a "$REDIS_PASS" --no-auth-warning SCAN 0 MATCH "contoso:sess:*" COUNT 10
redis-cli -h 10.20.10.25 -a "$REDIS_PASS" --no-auth-warning TTL "contoso:sess:9f3a2c18e4b0"
```

```text output
1) "0"
2) 1) "contoso:sess:9f3a2c18e4b0"
   2) "contoso:sess:4d8e1a77c2f1"
(integer) 1742
```

## Veelvoorkomende fouten

- `ip_hash` inzetten voor gebruikers die allemaal achter hetzelfde bedrijfs-NAT-adres of proxy-IP zitten, waardoor een enkele webnode overbelast raakt.
- Redis draaien zonder `maxmemory` en zonder TTL op sessies, waardoor het geheugen volloopt en nieuwe logins falen.
- Redis als single point of failure inzetten op een enkele VM zonder Redis Sentinel of replicatie, zodat een herstart van Redis alle gebruikers tegelijk uitlogt.
- Sessiecookies versturen zonder `HttpOnly`, `Secure` en `SameSite=Lax` vlaggen, wat risico geeft op sessiekaping.

## Controle achteraf

Simuleer een failover door een webnode (`SRV-WEB-01`) tijdelijk te stoppen terwijl een testgebruiker is ingelogd, en ververs de pagina om te bevestigen dat de sessie via `SRV-WEB-02` actief blijft.

```bash safe
redis-cli -h 10.20.10.25 -a "$REDIS_PASS" --no-auth-warning INFO memory | grep -E "used_memory_human|maxmemory_human|maxmemory_policy"
```

---
id: applicatie-cors-fouten-begrijpen-oplossen
title: CORS-fouten in webapplicaties begrijpen en oplossen
category: applicaties-databases
subcategory: Webbeveiliging en API
description: Analyseer en verhelp Cross-Origin Resource Sharing (CORS) fouten tussen browserfrontends en backend-API's op basis van HTTP-headers en preflight-verzoeken.
kind: troubleshooting
platform: Platformonafhankelijk (Web / Reverse Proxy)
difficulty: gemiddeld
tech: [CORS, HTTP, REST API, Nginx, Browser DevTools]
tags: [cors, cross-origin, same-origin-policy, preflight, options, access-control-allow-origin, api-fouten, troubleshooting, http-headers, reverse-proxy]
wp: [B1-K3-W1, B1-K3-W2, P2-K2-W1]
related: [http-statuscodes-rest, reverse-proxy-load-balancing-concept, iis-website-installeren-beheren, applicatie-session-state-sticky-vs-redis]
status: general
errorcodes: []
source: MDN Web Docs - Cross-Origin Resource Sharing (CORS) | https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding wanneer een webapplicatie in de browser (bijvoorbeeld `https://portal.contoso.local`) een API op een andere origin (bijvoorbeeld `https://api.contoso.local`) aanroept en de browser het antwoord blokkeert met een CORS-melding in DevTools. Een origin bestaat uit schema, hostnaam en poort; zodra een van die drie afwijkt, controleert de browser de CORS-headers van de server.

## Diagnose van veelvoorkomende CORS-meldingen

CORS wordt afgedwongen door de browser (niet door `curl` of Postman). Bij aanroepen met eigen headers zoals `Authorization` of methodes zoals `PUT`/`DELETE` stuurt de browser eerst automatisch een preflight `OPTIONS`-verzoek.

| Browsermelding in Console | Waarschijnlijke oorzaak | Oplossing aan serverzijde |
| :--- | :--- | :--- |
| `No 'Access-Control-Allow-Origin' header is present` | Server stuurt geen CORS-header of foutpagina (500/401) mist CORS-headers | Voeg `Access-Control-Allow-Origin` toe voor de toegestane frontend-origin |
| `Credential is not supported if the CORS header is '*'` | Wildcard `*` gecombineerd met cookies of `credentials: include` | Geef exacte origin terug (geen `*`) plus `Access-Control-Allow-Credentials: true` |
| `Response to preflight request doesn't pass access control check` | `OPTIONS`-verzoek krijgt 401/403/405 in plaats van 204/200 | Laat `OPTIONS` zonder authenticatie door en retourneer `204 No Content` |
| `Request header field authorization is not allowed` | Header ontbreekt in `Access-Control-Allow-Headers` | Voeg `Authorization, Content-Type` toe aan `Access-Control-Allow-Headers` |

### Preflight simuleren met curl en configureren in Nginx

Test altijd eerst met `curl` op de commandoregel om exact te zien welke headers de reverse proxy of API teruggeeft op een preflight-verzoek.

```bash safe
curl -i -X OPTIONS "https://api.contoso.local/v1/tickets" \
  -H "Origin: https://portal.contoso.local" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Authorization, Content-Type"
```

Als je CORS op de Nginx reverse proxy (`SRV-PROXY-01`) afhandelt, zorg dan dat de backend zelf niet nogmaals dezelfde headers toevoegt (dubbele headers zijn ongeldig).

```text change
# /etc/nginx/conf.d/api-cors.conf
location /v1/ {
    set $cors_origin "";
    if ($http_origin = "https://portal.contoso.local") {
        set $cors_origin $http_origin;
    }

    if ($request_method = OPTIONS) {
        add_header Access-Control-Allow-Origin $cors_origin always;
        add_header Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS" always;
        add_header Access-Control-Allow-Headers "Authorization, Content-Type" always;
        add_header Access-Control-Allow-Credentials "true" always;
        add_header Access-Control-Max-Age 600 always;
        return 204;
    }

    add_header Access-Control-Allow-Origin $cors_origin always;
    add_header Access-Control-Allow-Credentials "true" always;
    add_header Vary Origin always;
    proxy_pass http://10.20.10.40:8080;
}
```

> [!VERIFIEER] In Nginx wist een `add_header`-instructie binnen een `if`- of `location`-blok de `add_header`-regels van bovenliggende blokken. Controleer ook dat `always` wordt gebruikt zodat foutantwoorden (zoals 400 of 401) leesbaar blijven voor de browser.

## Voorbeeld

Uitvoer van de preflight-test vanaf beheerwerkstation naar `https://api.contoso.local/v1/tickets` na het toepassen van de configuratie op `SRV-PROXY-01` (`10.20.10.5`).

```text output
HTTP/2 204
server: nginx
date: Wed, 02 Dec 2026 10:31:08 GMT
access-control-allow-origin: https://portal.contoso.local
access-control-allow-methods: GET, POST, PUT, DELETE, OPTIONS
access-control-allow-headers: Authorization, Content-Type
access-control-allow-credentials: true
access-control-max-age: 600
```

## Veelvoorkomende fouten

- `Access-Control-Allow-Origin: *` instellen op een interne API met authenticatie of elke willekeurige `Origin`-header blindelings terugkaatsen, wat de beveiliging tegen ongewenste cross-site aanroepen ondermijnt.
- CORS zowel in de applicatiecode (bijvoorbeeld Express of ASP.NET) als in Nginx aanzetten, waardoor `Access-Control-Allow-Origin` twee keer in de response staat en de browser de aanroep alsnog weigert.
- Authenticatie afdwingen op `OPTIONS`-verzoeken, waardoor preflight faalt met HTTP 401 nog voordat de echte `POST` of `GET` verstuurd wordt.
- Vergeten om `Vary: Origin` mee te sturen wanneer meerdere origins toegestaan zijn, waardoor een CDN of cache de verkeerde origin-header kan hergebruiken.

## Controle achteraf

Test de echte API-aanroep in de browser met DevTools geopend op het tabblad Network en controleer met `curl` dat een niet-toegestane origin (zoals `https://onbekend.example`) geen `Access-Control-Allow-Origin` terugkrijgt.

```bash safe
curl -sI "https://api.contoso.local/v1/tickets" -H "Origin: https://onbekend.example" | grep -i "access-control" || echo "Correct: onbekende origin geblokkeerd"
```

---
id: applicatie-saml-metadata-certificaat-vernieuwen
title: SAML 2.0 metadata en signing-certificaat veilig vernieuwen
category: applicaties-databases
subcategory: Identity en Single Sign-On
description: Vernieuw een bijna verlopen SAML 2.0 token-signing certificaat en werk federation metadata bij zonder onderbreking voor ingelogde gebruikers.
kind: procedure
platform: Platformonafhankelijk (Entra ID / AD FS / SAML 2.0)
difficulty: gevorderd
tech: [SAML 2.0, X.509, OpenSSL, Entra ID, AD FS]
tags: [saml, sso, single-sign-on, metadata, certificaat-vernieuwen, token-signing, idp, sp, rollover, x509, authenticatie]
wp: [B1-K2-W2, B1-K3-W2, P2-K2-W2]
related: [applicatie-cors-fouten-begrijpen-oplossen, applicatie-twelve-factor-app-config-omgeving, iis-website-installeren-beheren, http-statuscodes-rest]
status: practice
errorcodes: []
source: Microsoft Learn - Manage certificates for federated SSO | https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer het SAML 2.0 token-signing certificaat van je Identity Provider (IdP, zoals Microsoft Entra ID of AD FS) of Service Provider (SP, de gekoppelde applicatie) binnenkort verloopt. Als een certificaat verloopt zonder tijdige vernieuwing, kunnen gebruikers niet meer inloggen via Single Sign-On (SSO).

## Stappenplan voor rollover zonder downtime

Een veilige certificaatwissel (rollover) werkt in twee fases als de Service Provider meerdere certificaten in metadata ondersteunt. Ondersteunt de applicatie maar een certificaat tegelijk, plan dan een kort onderhoudsmoment voor de omschakeling.

| Stap | Actie op IdP (Entra ID / AD FS) | Actie op SP (applicatie) | Doel |
| :--- | :--- | :--- | :--- |
| 1. Voorbereiden | Maak nieuw certificaat aan (status: inactief/secundair) | Controleer of SP meerdere signing-certs of metadata-URL ondersteunt | Huidige SSO blijft ongewijzigd actief |
| 2. Verspreiden | Exporteer nieuwe Federation Metadata XML of publieke `.cer` | Importeer nieuw certificaat naast het bestaande (of ververs metadata-URL) | SP vertrouwt tijdelijk zowel oud als nieuw |
| 3. Activeren | Maak het nieuwe certificaat actief (primair) op de IdP | Test direct inloggen in een incognitovenster | IdP tekent SAML-assertions met nieuw certificaat |
| 4. Opschonen | Verwijder oude certificaat na succesvolle testperiode | Verwijder oude certificaat uit SP-configuratie | Oude sleutelmateriaal opgeruimd |

### Vervaldatum en vingerafdruk controleren uit SAML-metadata

Download de IdP-metadata en inspecteer het ingesloten X.509-certificaat met PowerShell of `openssl` om de exacte `NotAfter`-datum en thumbprint te controleren voordat je wisselt.

```bash safe
# Metadata ophalen en eerste X509Certificate inspecteren op Linux-beheerhost
curl -s "https://sts.contoso.local/FederationMetadata/2007-06/FederationMetadata.xml" -o /tmp/idp-metadata.xml
awk '/X509Certificate/{gsub(/.*<X509Certificate>|<\/X509Certificate>.*/,""); print "-----BEGIN CERTIFICATE-----"; print $0; print "-----END CERTIFICATE-----"; exit}' /tmp/idp-metadata.xml \
  | openssl x509 -noout -subject -dates -fingerprint -sha256
```

Op een Windows Server met AD FS (`SRV-ADFS-01`) controleer je de huidige en secundaire token-signing certificaten met PowerShell.

```powershell safe
Get-AdfsCertificate -CertificateType Token-Signing |
    Select-Object IsPrimary, Thumbprint, @{Name="NotAfter";Expression={$_.Certificate.NotAfter}} |
    Format-Table -AutoSize
```

> [!VERIFIEER] Bij Microsoft Entra ID kun je in een Enterprise Application onder Single sign-on een nieuw certificaat aanmaken dat standaard inactief blijft tot je op Make certificate active klikt. Bij AD FS gebeurt AutoCertificateRollover standaard automatisch; controleer of `AutoCertificateRollover` aan of uit staat voordat je handmatig certificaten vervangt.

## Voorbeeld

Controle van het token-signing certificaat op `SRV-ADFS-01.contoso.local` (`10.20.10.12`) direct nadat het nieuwe secundaire certificaat is toegevoegd en klaarstaat voor rollover naar de HR-applicatie.

```text output
IsPrimary Thumbprint                               NotAfter
--------- ----------                               --------
     True 7A1F9C204B8E6D31A509E2C4F8B1D7E309A4C612 2026-12-18 09:00:00
    False 3E8B4D91C0F2A67519E0B3D8C4A7F2015B6E9D44 2029-12-01 09:00:00
```

## Veelvoorkomende fouten

- Het nieuwe certificaat direct actief maken op de IdP voordat de applicatiebeheerder de nieuwe metadata of `.cer` heeft ingelezen, waardoor SSO meteen uitvalt met een ongeldige handtekening.
- De nieuwe metadata-URL wel doorgeven aan de SP, maar vergeten dat de SP de XML alleen eenmalig importeert en niet automatisch periodiek ophaalt.
- Het verkeerde certificaattype vernieuwen (bijvoorbeeld SSL/TLS-webservercertificaat verwarren met het SAML Token-Signing of Token-Decrypting certificaat).
- De rollover alleen testen in een bestaande browsersessie waar al een actieve applicatiecookie aanwezig is, waardoor de nieuwe SAML-assertion helemaal niet wordt gecontroleerd.

## Controle achteraf

Test de volledige SSO-aanmelding in een schoon privé- of incognitovenster en controleer met een SAML-tracer of in de applicatielogs dat de handtekening met het nieuwe certificaat wordt geaccepteerd.

```powershell safe
Get-AdfsRelyingPartyTrust -Name "Contoso HR Portal" |
    Select-Object Name, Enabled, MetadataUrl, AutoUpdateEnabled
```
