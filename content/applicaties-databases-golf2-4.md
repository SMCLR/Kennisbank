---
id: applicatie-smtp-verzending-app-wachtwoord-oauth
title: Applicatie-SMTP verzending met App-wachtwoord en OAuth 2.0
category: applicaties-databases
subcategory: Applicatiebeheer
description: Richt veilige uitgaande e-mailverzending vanuit applicaties in met SMTP AUTH, App-wachtwoorden, OAuth 2.0 XOAUTH2 of een interne SMTP-relay.
kind: procedure
platform: Platformonafhankelijk (Linux / Windows Server / Microsoft 365)
difficulty: gemiddeld
tech: [SMTP, OAuth 2.0, STARTTLS, Microsoft 365, OpenSSL]
tags: [smtp, app-wachtwoord, oauth2, xoauth2, starttls, mail-relay, applicatiemail, mfa, poort-587, basic-auth, microsoft-365, authenticatie]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [applicatie-tls-termination-end-to-end-tls, applicatie-logging-json-structured-logs, odbc-jdbc-connection-strings-beheer, docker-compose-applicatiestack]
status: practice
errorcodes: []
source: Microsoft Learn Exchange Online SMTP AUTH | https://learn.microsoft.com/en-us/exchange/mail-flow-best-practices/how-to-set-up-a-multifunction-device-or-application-to-send-email-using-microsoft-365-or-office-365 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een webapplicatie, monitoringsysteem of back-uptool automatisch e-mails moet versturen via een externe maildienst of een interne relay. Omdat moderne mailproviders wachtwoord-gebaseerde Basic Authentication blokkeren en MFA afdwingen, moet je de juiste authenticatiemethode kiezen en versleutelde verzending via STARTTLS op poort `587` afdwingen.

## Authenticatiemethoden vergelijken

| Methode | Poort en TLS | Geschikt voor | Beveiligingsniveau en aandachtspunt |
| :--- | :--- | :--- | :--- |
| OAuth 2.0 (`XOAUTH2`) | `587` (STARTTLS) | Moderne applicaties en Microsoft 365 / Google | Hoog; kortlevende tokens, geen statisch mailbox-wachtwoord |
| App-wachtwoord | `587` (STARTTLS) | Legacy-applicaties zonder OAuth-ondersteuning | Gemiddeld; vereist MFA op account, vaak uitgeschakeld bij zakelijke tenants |
| Interne SMTP-relay | `25` of `587` (TLS) | On-premises servers, scanners en interne tools | Hoog mits IP-whitelist, TLS en centrale smarthost-authenticatie |
| Basic Auth (standaard wachtwoord) | `587` | Verouderd, niet meer gebruiken | Laag; geblokkeerd bij Exchange Online en moderne mailservers |

> [!VERIFIEER]
> Controleer per mailprovider en licentie of SMTP AUTH nog is toegestaan. Microsoft Exchange Online schakelt Basic Auth voor SMTP AUTH uit en stuurt voor nieuwe koppelingen aan op OAuth 2.0, High Volume Email of de Microsoft Graph API.

## Configuratie en testcommando's

Sla SMTP-gegevens nooit op in broncode, maar injecteer ze via omgevingsvariabelen of een secret store. Onderstaand configuratiesjabloon toont de minimale instellingen voor een applicatie die met OAuth 2.0 of een relay verzendt:

```yaml change
mail:
  host: smtp.contoso.local
  port: 587
  encryption: starttls
  auth_mode: oauth2
  username: app-mailer@contoso.local
  oauth_tenant_id: "${MAIL_TENANT_ID}"
  oauth_client_id: "${MAIL_CLIENT_ID}"
  oauth_client_secret: "${MAIL_CLIENT_SECRET}"
  from_address: noreply@contoso.local
  timeout_seconds: 15
```

Controleer vanaf de applicatieserver eerst of poort `587` bereikbaar is en welke `AUTH`-mechanismen de mailserver na `STARTTLS` adverteert:

```bash safe
openssl s_client -connect smtp.contoso.local:587 -starttls smtp -servername smtp.contoso.local -crlf -quiet <<'EOF'
EHLO app-01.contoso.local
QUIT
EOF
```

Op Windows Server test je de netwerkverbinding en TLS-handshake snel met PowerShell voordat je de applicatie herstart:

```powershell safe
Test-NetConnection -ComputerName smtp.contoso.local -Port 587
```

## Voorbeeld

Uitvoer van een succesvolle `STARTTLS`- en `EHLO`-controle vanaf applicatieserver `APP-01` (`10.20.10.5`) richting de centrale mailrelay `smtp.contoso.local`:

```text output
depth=2 C = NL, O = Contoso Root CA, CN = Contoso Enterprise Root
verify return:1
250 HELP
250-smtp.contoso.local Hello app-01.contoso.local [10.20.10.5]
250-SIZE 36700160
250-PIPELINING
250-8BITMIME
250-AUTH XOAUTH2 LOGIN
250-ENHANCEDSTATUSCODES
250 CHUNKING
221 2.0.0 Service closing transmission channel
```

De regel `250-AUTH XOAUTH2 LOGIN` bevestigt dat de server na het opzetten van TLS zowel OAuth 2.0 (`XOAUTH2`) als `LOGIN` accepteert en dat het servercertificaat vertrouwd wordt.

## Veelvoorkomende fouten

- **Poort 587 geblokkeerd door firewall of ISP:** Uitgaand verkeer naar poort `25` of `587` wordt vaak geblokkeerd; test altijd eerst met `Test-NetConnection` of `nc -zv`.
- **Verkeerde afzender (`From`) bij mailboxrechten:** Wanneer het `From`-adres afwijkt van het geauthenticeerde account zonder `SendAs`-rechten, weigert de mailserver het bericht met fout `550 5.7.60`.
- **Verlopen OAuth client secret of verkeerde scope:** Een ontbrekende permissie zoals `SMTP.Send` of een verlopen geheim levert `535 5.7.3 Authentication unsuccessful` op.
- **Ontbrekende SPF-, DKIM- of DMARC-records:** Zonder geldige DNS-autorisatie voor de verzendende server of relay belanden applicatiemails in spam of worden ze geweigerd.

## Controle achteraf

Verstuur een testbericht vanuit de applicatie naar een beheermailbox en controleer in de mailheaders dat TLS is gebruikt en dat SPF/DKIM op `pass` staan. Controleer daarnaast de applicatielogs op afwezigheid van `535`- of `550`-SMTP-foutcodes:

```bash safe
grep -E "SMTP|535|550|250 OK" /var/log/contoso-app/mailer.log | tail -n 20
```
---
id: applicatie-logging-json-structured-logs
title: Gestructureerde applicatielogging in JSON-formaat
category: applicaties-databases
subcategory: Monitoring en logging
description: Configureer gestructureerde JSON-logs met vaste velden en correlatie-ID's zodat logbestanden betrouwbaar zijn te doorzoeken en te koppelen aan SIEM- of logplatformen.
kind: reference
platform: Platformonafhankelijk (Linux / Windows / Containers)
difficulty: gemiddeld
tech: [JSON, OpenTelemetry, jq, Docker, Syslog]
tags: [logging, structured-logging, json-logs, observability, correlation-id, loglevels, jq, stdout, siem, troubleshooting, audit-log, pii]
wp: [B1-K2-W1, B1-K3-W1, P2-K2-W1]
related: [applicatie-rate-limiting-429-backoff, applicatie-smtp-verzending-app-wachtwoord-oauth, docker-compose-applicatiestack, http-statuscodes-rest]
status: general
errorcodes: []
source: OpenTelemetry Logging Specification | https://opentelemetry.io/docs/specs/otel/logs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik gestructureerde JSON-logging (NDJSON, een JSON-object per regel) om logregels van applicaties en microservices machineleesbaar te maken. In tegenstelling tot losse tekstregels kun je JSON-logs direct filteren op velden zoals `level`, `service`, `status_code` en `correlation_id` zonder kwetsbare reguliere expressies.

## Verplichte velden en loglevels

| Veldnaam | Type | Doel en afspraak |
| :--- | :--- | :--- |
| `timestamp` | String | Tijdstip in ISO-8601 UTC-formaat, bijvoorbeeld `2026-12-02T10:15:04.218Z` |
| `level` | String | Ernstniveau: `DEBUG`, `INFO`, `WARN`, `ERROR` of `FATAL` |
| `service` | String | Korte naam van de applicatie of worker, bijvoorbeeld `order-api` |
| `env` | String | Omgeving (`prod`, `acc`, `test`) om verwarring in centrale logs te voorkomen |
| `correlation_id` | String | Unieke request-ID om een transactie over proxy, API en database te volgen |
| `message` | String | Korte, menselijk leesbare samenvatting zonder variabele waarden in de tekst |
| `duration_ms` | Number | Doorlooptijd van een verzoek of query in milliseconden |
| `error_code` | String | Optionele vaste foutcode voor alertering en dashboards |

> [!VERIFIEER]
> Stem de exacte veldnamen af op het log- of SIEM-platform in jouw organisatie (zoals Elastic ECS, Grafana Loki of Azure Monitor), omdat dashboards en alerts vaak vaste schema-namen verwachten.

## Sjabloon en analyse met jq

Laat gecontaineriseerde applicaties elke JSON-gebeurtenis op een enkele regel naar `stdout` schrijven. Een correct opgebouwde foutregel ziet er als volgt uit:

```json safe
{"timestamp":"2026-12-02T10:15:04.218Z","level":"ERROR","service":"order-api","env":"prod","host":"SRV-01","correlation_id":"req-9f3a21","http_status":503,"duration_ms":3012,"error_code":"DB_TIMEOUT","message":"Databaseverbinding verlopen tijdens opslaan van bestelling"}
```

Met `jq` filter je lokaal op fouten, trage verzoeken of een specifieke `correlation_id`:

```bash safe
# Toon alle ERROR-regels met tijdstip, correlatie-ID en foutcode
jq -r 'select(.level == "ERROR") | [.timestamp, .correlation_id, .error_code, .message] | @tsv' /var/log/contoso-app/app.jsonl

# Volg een enkel verzoek over alle logregels heen
jq 'select(.correlation_id == "req-9f3a21")' /var/log/contoso-app/app.jsonl

# Zoek verzoeken die langer duurden dan 1000 ms
jq -r 'select((.duration_ms // 0) > 1000) | "\(.timestamp) \(.service) \(.duration_ms)ms \(.correlation_id)"' /var/log/contoso-app/app.jsonl
```

## Voorbeeld

Analyse van de applicatielogs op `SRV-01.contoso.local` (`10.20.10.5`) na een storingsmelding over trage bestellingen:

```text output
$ jq -r 'select(.correlation_id == "req-9f3a21") | "\(.timestamp) [\(.level)] \(.service) \(.duration_ms)ms \(.message)"' /var/log/contoso-app/app.jsonl
2026-12-02T10:15:01.201Z [INFO] api-gateway 2ms Inkomend POST /api/v1/orders verzoek vanaf 10.20.10.5
2026-12-02T10:15:01.206Z [INFO] order-api 5ms Voorraadcontrole gestart voor order 48219
2026-12-02T10:15:04.218Z [ERROR] order-api 3012ms Databaseverbinding verlopen tijdens opslaan van bestelling
2026-12-02T10:15:04.221Z [WARN] api-gateway 3020ms Upstream status 503 teruggestuurd naar client
```

Door het gezamenlijke `correlation_id` is binnen seconden zichtbaar dat niet de reverse proxy maar de databaseverbinding in `order-api` de vertraging van 3 seconden veroorzaakte.

## Veelvoorkomende fouten

- **Gevoelige gegevens loggen:** Wachtwoorden, `Authorization`-headers, API-sleutels of persoonsgegevens (BSN, e-mail) horen niet in logs thuis; maskeer of verwijder deze velden in de logger.
- **Lokale tijd zonder tijdzone gebruiken:** Logs zonder `Z` of UTC-offset maken correlatie tussen servers in verschillende tijdzones of rond zomertijd onbetrouwbaar.
- **Multi-line stacktraces buiten JSON schrijven:** Een losse stacktrace over 20 regels breekt NDJSON-parsers; stop de stacktrace als ge-escapete string in een veld zoals `stacktrace`.
- **Geen logrotatie of retentie instellen:** Onbeperkte JSON-logbestanden vullen de schijf; gebruik `logrotate` op Linux of de Docker `json-file` driver met `max-size` en `max-file`.

## Controle achteraf

Valideer dat elke regel in het logbestand geldige JSON is en dat geen enkele regel ongemaskeerde geheimen bevat:

```bash safe
jq empty /var/log/contoso-app/app.jsonl && echo "Alle logregels zijn geldige JSON"
grep -iE "password|bearer |secret|client_secret" /var/log/contoso-app/app.jsonl | head -n 5
```
---
id: applicatie-rate-limiting-429-backoff
title: Rate limiting, HTTP 429 en exponential backoff
category: applicaties-databases
subcategory: API en beveiliging
description: Bescherm applicaties tegen overbelasting met rate limiting op proxy- of API-niveau en vang HTTP 429-antwoorden netjes op met exponential backoff en jitter.
kind: concept
platform: Platformonafhankelijk (NGINX / API-clients / Linux)
difficulty: gemiddeld
tech: [HTTP, NGINX, REST API, Redis, curl]
tags: [rate-limiting, http-429, too-many-requests, retry-after, exponential-backoff, jitter, throttling, api-bescherming, nginx, ddos-mitigatie, burst]
wp: [B1-K2-W2, B1-K3-W2, P2-K2-W1]
related: [http-statuscodes-rest, reverse-proxy-load-balancing-concept, applicatie-logging-json-structured-logs, nosql-redis-mongodb-concepten]
status: general
errorcodes: []
source: RFC 9110 HTTP Semantics | https://www.rfc-editor.org/rfc/rfc9110 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik rate limiting om webapplicaties, login-endpoints en API's te beschermen tegen piekbelasting, defecte integraties en brute-force-aanvallen. Wanneer een client de limiet overschrijdt, reageert de server met statuscode `429 Too Many Requests` en een `Retry-After`-header, waarna een goed gebouwde client automatisch vertraagt met exponential backoff en jitter.

## Strategieen en relevante HTTP-headers

| Mechanisme | Werking | Voordeel en aandachtspunt |
| :--- | :--- | :--- |
| Token Bucket | Emmer vult continu met tokens; korte piek (`burst`) toegestaan | Geschikt voor normale web- en API-pieken |
| Leaky Bucket | Verzoeken stromen met vaste snelheid door naar backend | Vlakt verkeer strak af (standaard in NGINX `limit_req`) |
| Fixed Window | Vaste teller per minuut of uur (bijv. 100 req/min) | Simpel, maar kans op dubbele piek rond de minuutgrens |
| Sliding Window | Voortschrijdend venster, vaak centraal in Redis | Nauwkeurig bij meerdere applicatieservers achter een load balancer |

Belangrijke response-headers bij rate limiting zijn `Retry-After` (aantal seconden dat de client moet wachten) en optionele limietheaders zoals `RateLimit-Limit` en `RateLimit-Remaining`.

> [!VERIFIEER]
> Controleer bij API-gateways en proxy's welke limietheaders worden ondersteund (`RateLimit-*` volgens de IETF-standaard of oudere `X-RateLimit-*`-headers) en gebruik bij meerdere proxy-nodes een gedeelde Redis-store in plaats van alleen lokaal geheugen.

## Serverconfiguratie en client-backoff

In NGINX beperk je het aantal aanvragen per client-IP op een API-pad met `limit_req_zone` en stel je expliciet statuscode `429` in (standaard geeft NGINX `503`):

```nginx change
http {
    limit_req_zone $binary_remote_addr zone=api_limit:10m rate=5r/s;

    server {
        listen 443 ssl;
        server_name api.contoso.local;

        location /api/ {
            limit_req zone=api_limit burst=10 nodelay;
            limit_req_status 429;
            add_header Retry-After 2 always;
            proxy_pass http://10.20.10.5:8080;
        }
    }
}
```

Een client of integratiescript mag bij `429` niet direct opnieuw schieten. Respecteer `Retry-After` of verdubbel de wachttijd per poging met een willekeurige afwijking (jitter):

```bash safe
max_retries=4
attempt=1
while [ "$attempt" -le "$max_retries" ]; do
    status=$(curl -s -o /dev/null -w "%{http_code}" https://api.contoso.local/api/v1/status)
    if [ "$status" -ne 429 ] && [ "$status" -lt 500 ]; then
        echo "Succesvolle afhandeling met HTTP $status"
        break
    fi
    backoff=$(( (2 ** attempt) + (RANDOM % 3) ))
    echo "HTTP $status ontvangen (poging $attempt); wacht ${backoff}s"
    sleep "$backoff"
    attempt=$((attempt + 1))
done
```

## Voorbeeld

Testrun vanaf werkstation richting `PROXY-01.contoso.local` (`10.20.10.5`) tijdens een korte piek op `/api/v1/status`:

```text output
HTTP 200 ontvangen (verzoek 1..15 binnen rate + burst)
HTTP 429 ontvangen (poging 1); Retry-After: 2; wacht 3s
HTTP 429 ontvangen (poging 2); Retry-After: 2; wacht 5s
Succesvolle afhandeling met HTTP 200
```

Na het afremmen met exponential backoff en jitter herstelt de client zich automatisch zonder extra druk op de achterliggende applicatie op `10.20.10.5`.

## Veelvoorkomende fouten

- **Limiet toepassen op het IP van de load balancer:** Zonder `set_real_ip_from` en `real_ip_header X-Forwarded-For` deelt elke gebruiker dezelfde teller en blokkeer je direct alle bezoekers.
- **Retries zonder jitter (thundering herd):** Wanneer honderden clients exact na 2, 4 en 8 seconden tegelijk opnieuw verbinden, blijft de applicatie overbelast.
- **Healthchecks mee-limiteren:** Als monitoring-probes op `/health` een `429` krijgen, haalt de load balancer gezonde servers onterecht uit de pool.
- **Te lage `burst`-waarde:** Een moderne webpagina opent vaak 10 tot 20 parallelle API-calls; zonder `burst` krijgen legitieme gebruikers foutmeldingen.

## Controle achteraf

Voer een korte gecontroleerde reeks verzoeken uit om te verifiëren dat normale verzoeken `200` teruggeven en overschrijding netjes `429` met `Retry-After` oplevert:

```bash safe
for i in $(seq 1 20); do
    curl -s -o /dev/null -w "req $i: %{http_code}\n" https://api.contoso.local/api/v1/status
done
```
---
id: applicatie-tls-termination-end-to-end-tls
title: TLS-termination versus end-to-end TLS bij reverse proxies
category: applicaties-databases
subcategory: Webarchitectuur en beveiliging
description: Vergelijk TLS-termination, TLS-bridging en TLS-passthrough en kies de juiste versleutelingsarchitectuur tussen client, reverse proxy en backend-applicatie.
kind: concept
platform: Platformonafhankelijk (Linux / Windows Server / NGINX / IIS)
difficulty: gevorderd
tech: [TLS 1.3, NGINX, OpenSSL, X.509, Reverse Proxy]
tags: [tls-termination, end-to-end-tls, tls-bridging, tls-passthrough, reverse-proxy, https, certificaten, x-forwarded-proto, mtls, encryptie, security]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [reverse-proxy-load-balancing-concept, iis-website-installeren-beheren, applicatie-rate-limiting-429-backoff, applicatie-smtp-verzending-app-wachtwoord-oauth]
status: general
errorcodes: []
source: Mozilla Server Side TLS Guidelines | https://wiki.mozilla.org/Security/Server_Side_TLS | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit overzicht wanneer je een reverse proxy of load balancer plaatst voor een webapplicatie en moet beslissen waar het HTTPS-verkeer wordt ontsleuteld. De keuze tussen TLS-termination, TLS-bridging (re-encryption) en TLS-passthrough bepaalt zowel de beveiliging op het interne netwerk als het beheer van certificaten en WAF-inspectie.

## Vergelijking van TLS-architecturen

| Architectuur | Proxy naar backend | Certificaat nodig op | L7-inspectie (WAF/headers) | Typische inzet |
| :--- | :--- | :--- | :--- | :--- |
| TLS-termination (offloading) | Onversleuteld HTTP | Alleen reverse proxy | Ja | Geisoleerd lokaal netwerk of loopback (`127.0.0.1`) |
| TLS-bridging (re-encryption / end-to-end) | Versleuteld HTTPS | Reverse proxy en backend | Ja | Productie-VLAN's met Zero Trust, BIO of ISO 27001 |
| TLS-passthrough | Versleuteld TCP-tunnel | Alleen backend | Nee (alleen SNI op L4) | Strikte end-to-end eis of client-certificaten (mTLS) direct naar backend |

> [!VERIFIEER]
> Controleer de interne beveiligingsrichtlijnen en compliancenormen (zoals BIO, NIS2 of PCI-DSS). In veel zakelijke omgevingen is onversleuteld HTTP over een gedeeld server-VLAN niet toegestaan en is TLS-bridging verplicht.

## Configuratie voor TLS-bridging in NGINX

Bij TLS-bridging eindigt het publieke certificaat op de reverse proxy en zet de proxy een nieuwe TLS-verbinding op naar de backend, inclusief certificaatcontrole tegen de interne CA:

```nginx change
server {
    listen 443 ssl http2;
    server_name portal.contoso.local;

    ssl_certificate     /etc/ssl/certs/portal.contoso.local.crt;
    ssl_certificate_key /etc/ssl/private/portal.contoso.local.key;
    ssl_protocols       TLSv1.2 TLSv1.3;

    location / {
        proxy_pass https://10.20.10.5:8443;
        proxy_ssl_server_name on;
        proxy_ssl_name app-01.contoso.local;
        proxy_ssl_verify on;
        proxy_ssl_verify_depth 2;
        proxy_ssl_trusted_certificate /etc/ssl/certs/contoso-internal-ca.pem;

        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Test na het herladen van de configuratie zowel de publieke proxy-verbinding als de interne backend-verbinding apart:

```bash safe
openssl s_client -connect portal.contoso.local:443 -servername portal.contoso.local -brief </dev/null
openssl s_client -connect 10.20.10.5:8443 -servername app-01.contoso.local -CAfile /etc/ssl/certs/contoso-internal-ca.pem -brief </dev/null
```

## Voorbeeld

Verificatie van de interne TLS-verbinding vanaf reverse proxy `RPX-01` naar applicatieserver `APP-01` (`10.20.10.5:8443`):

```text output
CONNECTION ESTABLISHED
Protocol version: TLSv1.3
Ciphersuite: TLS_AES_256_GCM_SHA384
Peer certificate: CN = app-01.contoso.local
Hash used: SHA256
Signature type: RSA-PSS
Verification: OK
Server Temp Key: X25519, 253 bits
```

De melding `Protocol version: TLSv1.3` en `Verification: OK` bewijst dat de proxy niet blind vertrouwt op de backend, maar de identiteit van `app-01.contoso.local` cryptografisch verifieert.

## Veelvoorkomende fouten

- **`proxy_ssl_verify off` laten staan:** Zonder certificaatvalidatie op de backend-verbinding kan een aanvaller op het interne netwerk alsnog een man-in-the-middle-aanval uitvoeren.
- **Ontbrekende `X-Forwarded-Proto`-header:** De backend ziet bij TLS-termination alleen HTTP en stuurt de gebruiker in een oneindige redirect-loop naar HTTPS of genereert `http://`-links.
- **Interne certificaten vergeten in monitoring:** Publieke certificaten worden vaak bewaakt, maar een verlopen intern backend-certificaat veroorzaakt direct `502 Bad Gateway`-fouten.
- **Hostname-mismatch op backend-certificaat:** Wanneer je via IP-adres (`10.20.10.5`) verbindt zonder `proxy_ssl_name`, faalt de CN/SAN-controle van het interne certificaat.

## Controle achteraf

Herlaad NGINX na een syntaxischeck en verifieer dat de volledige keten van client via proxy naar backend zonder `502`- of certificaatfouten reageert:

```bash safe
nginx -t && curl -I --tlsv1.2 https://portal.contoso.local/
```
---
id: applicatie-afhankelijkheden-sbom-updates
title: Applicatie-afhankelijkheden, SBOM en veilige updates
category: applicaties-databases
subcategory: Patch- en ketenbeheer
description: Breng externe libraries in kaart met een Software Bill of Materials (SBOM), scan op kwetsbaarheden (CVE's) en voer gecontroleerde dependency-updates uit.
kind: procedure
platform: Platformonafhankelijk (Linux / Windows / Containers)
difficulty: gemiddeld
tech: [SBOM, CycloneDX, Syft, Trivy, npm]
tags: [sbom, cyclonedx, spdx, dependencies, cve, vulnerability-scanning, supply-chain, lockfile, patching, trivy, syft, applicatiebeveiliging]
wp: [B1-K2-W2, B1-K3-W2, P2-K2-W2]
related: [docker-compose-applicatiestack, applicatie-logging-json-structured-logs, applicatie-tls-termination-end-to-end-tls, applicatie-smtp-verzending-app-wachtwoord-oauth]
status: practice
errorcodes: []
source: CISA Software Bill of Materials | https://www.cisa.gov/sbom | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure om grip te houden op externe softwarebibliotheken (dependencies) in eigen applicaties en containerimages. Met een Software Bill of Materials (SBOM) weet je direct welke versies van libraries in productie draaien, zodat je bij een nieuwe kritieke kwetsbaarheid (zoals een zero-day CVE) snel kunt bepalen welke servers gepatcht moeten worden.

## Onderdelen van afhankelijkheidsbeheer

| Onderdeel | Voorbeeld | Doel in het beheerproces |
| :--- | :--- | :--- |
| Lockfile | `package-lock.json`, `requirements.txt`, `composer.lock` | Legt exacte versies en hashes vast voor reproduceerbare builds |
| SBOM-bestand | CycloneDX JSON of SPDX JSON | Gestandaardiseerde inventarislijst van directe en transitieve libraries |
| Kwetsbaarheidsscanner | Trivy, Grype, `npm audit` | Koppelt SBOM-componenten aan actuele CVE-databases |
| Gecontroleerd updatebeleid | Dependabot, Renovate, staging-test | Voorkomt kapotte applicaties door major-updates eerst te testen |

> [!VERIFIEER]
> Controleer de exacte CLI-vlaggen van `syft` en `trivy` voor jouw geinstalleerde versie, omdat uitvoerformaten en vlaggen zoals `--severity` per release kunnen wijzigen.

## SBOM genereren en scannen op kwetsbaarheden

Genereer eerst een CycloneDX-SBOM van een applicatiemap of containerimage en scan die direct op bekende kwetsbaarheden met ernst `HIGH` of `CRITICAL`:

```bash safe
# Genereer SBOM in CycloneDX-formaat van de projectmap
syft dir:/srv/contoso-portal -o cyclonedx-json=sbom-contoso-portal.cdx.json

# Scan de gegenereerde SBOM op HIGH en CRITICAL CVE's
trivy sbom --severity HIGH,CRITICAL sbom-contoso-portal.cdx.json
```

Voer voor Node.js-applicaties updates altijd gecontroleerd uit op een test- of ontwikkelomgeving met behoud van de lockfile:

```bash change
# Controleer kwetsbaarheden op basis van de bestaande lockfile
npm audit --omit=dev

# Pas alleen veilige minor/patch-updates toe zonder breaking changes
npm audit fix

# Installeer reproduceerbaar op de build- of stagingserver
npm ci --omit=dev
```

## Voorbeeld

Uitvoer op buildserver `BUILD-01.contoso.local` (`10.20.10.5`) na het genereren van de SBOM en het uitvoeren van een Trivy-scan:

```text output
$ syft dir:/srv/contoso-portal -o cyclonedx-json=sbom-contoso-portal.cdx.json
 ✔ Indexed file system         /srv/contoso-portal
 ✔ Cataloged contents          184 packages

$ trivy sbom --severity HIGH,CRITICAL sbom-contoso-portal.cdx.json
sbom-contoso-portal.cdx.json (cyclonedx)
Total: 2 (HIGH: 1, CRITICAL: 1)

Library        Vulnerability   Severity  Installed Version  Fixed Version
express        CVE-2024-29041  HIGH      4.18.2             4.19.2
tar            CVE-2024-28863  CRITICAL  6.1.15             6.2.1
```

Het rapport laat direct zien welke twee pakketten een patch vereisen en naar welke vaste versie je minimaal moet bijwerken.

## Veelvoorkomende fouten

- **Lockfile negeren of niet opslaan in Git:** Zonder lockfile haalt een volgende build ongemerkt andere subversies binnen, wat onverklaarbare verschillen tussen test en productie veroorzaakt.
- **Blind `npm audit fix --force` uitvoeren:** De `--force`-vlag voert vaak een major-versiesprong door met breaking changes die de applicatie in productie laten uitvallen.
- **Alleen directe afhankelijkheden controleren:** De meeste kwetsbaarheden zitten in transitieve (indirecte) libraries; een SBOM brengt de volledige boom in kaart.
- **SBOM slechts eenmalig aanmaken:** Een verouderde SBOM heeft weinig waarde; genereer en archiveer de SBOM automatisch bij elke nieuwe release of containerbuild.

## Controle achteraf

Genereer na het bijwerken van de pakketten en het uitvoeren van de applicatietests een nieuwe SBOM en verifieer dat de kritieke bevindingen verdwenen zijn:

```bash safe
syft dir:/srv/contoso-portal -o cyclonedx-json=sbom-contoso-portal-new.cdx.json && trivy sbom --severity HIGH,CRITICAL --exit-code 1 sbom-contoso-portal-new.cdx.json
```
