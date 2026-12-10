---
id: appdb-sec-cookies-httponly-secure-samesite
title: Sessiecookies veilig instellen met HttpOnly, Secure, SameSite en __Host- prefix
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je sessiecookies hardt met HttpOnly, Secure, SameSite en het __Host- prefix om sessiediefstal via XSS, MITM en CSRF te voorkomen.
kind: procedure
platform: Webservers / Linux
difficulty: gemiddeld
tech: [HTTP Cookies, Nginx, Express, OWASP]
tags: [cookies, httponly, secure, samesite, host-prefix, sessiebeveiliging, xss, csrf, nginx, applicatiebeveiliging]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-sec-csrf-bescherming-tokens-origin, applicatie-jwt-refresh-tokens-sessiebeheer, applicatie-cors-fouten-begrijpen-oplossen]
status: practice
errorcodes: []
source: MDN Web Docs - Using HTTP cookies | https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onbeveiligde sessiecookies vormen een direct doelwit voor session hijacking via Cross-Site Scripting (XSS), onversleutelde netwerkverbindingen en Cross-Site Request Forgery (CSRF). Door `HttpOnly`, `Secure`, `SameSite` en het `__Host-` prefix consequent af te dwingen in zowel de applicatie als de reverse proxy verklein je het aanvalsoppervlak rond gebruikerssessies drastisch.

## Werking en kernbegrippen

Een browser verstuurt cookies automatisch mee bij overeenkomende HTTP-verzoeken. Zonder aanvullende cookie-attributen kan JavaScript op de pagina de cookie uitlezen (`document.cookie`), kan de cookie over onversleuteld HTTP lekken of wordt de cookie ongewenst meegestuurd vanuit een externe website.

| Attribuut / Prefix | Waarde / Syntaxis | Beveiligingseffect |
| --- | --- | --- |
| `HttpOnly` | Vlag (geen waarde) | Blokkeert toegang via `document.cookie` in JavaScript; beperkt impact van XSS |
| `Secure` | Vlag (geen waarde) | Verstuurt de cookie uitsluitend over versleutelde HTTPS-verbindingen |
| `SameSite` | `Lax` of `Strict` | Voorkomt dat cookies standaard worden meegestuurd bij cross-site POST-verzoeken |
| `Path` | `/` | Beperkt op welke URL-paden de cookie wordt meegestuurd |
| `Max-Age` / `Expires` | Bijv. `3600` | Beperkt de levensduur van de sessiecookie in seconden |
| `__Host-` prefix | `__Host-sid=<waarde>` | Dwingt in de browser af dat `Secure`, `Path=/` en géén `Domain`-attribuut zijn gezet |

Het `__Host-` prefix biedt bescherming tegen cookie tossing vanaf een gecompromitteerd subdomein, omdat de browser de cookie alleen accepteert wanneer het `Domain`-attribuut ontbreekt en de cookie daarmee strikt aan één exacte hostnaam gebonden blijft.

## Configuratie en commando's

Stel cookie-attributen primair in op applicatieniveau, bijvoorbeeld in een Node.js/Express-applicatie met `express-session`.

```javascript change
// Fragment in server.js (Express sessieconfiguratie)
app.set("trust proxy", 1);

app.use(
  session({
    name: "__Host-app_sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 1000 * 60 * 60 // 1 uur
    }
  })
);
```

Wanneer een legacy-applicatie geen ondersteuning biedt voor `SameSite` of `Secure`, kun je als aanvullende vangnetlaag `proxy_cookie_flags` in Nginx inzetten.

```nginx change
# Fragment in /etc/nginx/conf.d/app.conf
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto https;

    # Forceer veilige vlaggen op de sessiecookie van de backend
    proxy_cookie_flags ~^(JSESSIONID|PHPSESSID|__Host-app_sid)$ secure httponly samesite=lax;
}
```

Test de Nginx-configuratie en herlaad de webserver zonder actieve verbindingen af te breken.

```bash change
sudo nginx -t
sudo systemctl reload nginx
```

## Voorbeeld

Controleer met `curl` welke `Set-Cookie`-header de applicatie teruggeeft na een inlog- of sessieaanroep.

```bash safe
curl -sI https://app.example.internal/login | grep -i "^set-cookie:"
```

```text output
set-cookie: __Host-app_sid=s%3A<gesigneerde-sessie-id>; Path=/; Max-Age=3600; HttpOnly; Secure; SameSite=Lax
```

De header bevat het `__Host-` prefix, mist opzettelijk het `Domain`-attribuut en zet `Path=/`, `HttpOnly`, `Secure` en `SameSite=Lax`.

## Veelvoorkomende fouten

- `Domain=.example.internal` meegeven bij een `__Host-` cookie, waardoor moderne browsers de cookie stilzwijgend weigeren op te slaan.
- `secure: true` inschakelen achter een TLS-terminerende reverse proxy zonder `trust proxy` en `X-Forwarded-Proto: https`, waardoor de applicatie denkt dat het verkeer onversleuteld is en geen cookie uitgeeft.
- `SameSite=Strict` instellen op een portaal met externe Single Sign-On (OIDC/SAML) redirects, waardoor gebruikers na terugkeer van de Identity Provider direct als uitgelogd worden gezien.
- Sessie-ID niet vernieuwen na het inloggen (`session.regenerate()`), wat Session Fixation mogelijk laat ondanks goede cookie-attributen.

## Controle achteraf

Verifieer via de browser DevTools (tabblad Application > Cookies) of met `curl` dat elke sessiecookie `HttpOnly`, `Secure` en `SameSite` bevat. Controleer daarnaast in de browserconsole met `document.cookie` dat de sessiecookie onzichtbaar is voor client-side scripts.

---
id: appdb-sec-csrf-bescherming-tokens-origin
title: Cross-Site Request Forgery (CSRF) voorkomen met anti-CSRF tokens en SameSite-beleid
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je webapplicaties beschermt tegen Cross-Site Request Forgery met synchronizer tokens, Fetch Metadata headers en SameSite-cookies.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [HTTP, CSRF, SameSite, Fetch Metadata, OWASP]
tags: [csrf, xsrf, anti-csrf-token, samesite, origin-header, sec-fetch-site, webbeveiliging, sessies, owasp]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-sec-cookies-httponly-secure-samesite, applicatie-cors-fouten-begrijpen-oplossen, applicatie-jwt-refresh-tokens-sessiebeheer]
status: practice
errorcodes: []
source: OWASP Cheat Sheet Series - Cross-Site Request Forgery Prevention | https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij Cross-Site Request Forgery (CSRF) misleidt een kwaadaardige website de browser van een ingelogde gebruiker om ongemerkt een statuswijzigend verzoek (zoals een wachtwoordwijziging of overboeking) naar jouw applicatie te sturen. Met een combinatie van anti-CSRF tokens, `SameSite`-cookies en server-side controle op `Origin`- en `Sec-Fetch-Site`-headers blokkeer je dit aanvalspatroon betrouwbaar.

## Werking en kernbegrippen

CSRF werkt doordat browsers sessiecookies automatisch meesturen met cross-site formulieren en aanvragen. Omdat een aanvaller de reactie van jouw domein door de Same-Origin Policy niet kan lezen, kan hij geen onvoorspelbaar token uit de sessie van het slachtoffer opvragen en meesturen.

| Verdedigingslaag | Mechanisme | Sterkte en aandachtspunt |
| --- | --- | --- |
| Synchronizer Token Pattern | Server koppelt uniek, cryptografisch random token aan sessie en valideert dit bij elke `POST`/`PUT`/`DELETE` | Gouden standaard voor server-rendered formulieren; vereist sessieopslag |
| Double Submit Cookie | Token staat zowel in cookie als in custom HTTP-header (`X-CSRF-Token`) | Geschikt voor stateless SPA's; gebruik bij voorkeur gesigneerde tokens |
| `SameSite=Lax` / `Strict` | Browser stuurt cookie niet mee bij cross-site `POST`-verzoeken | Sterke basislaag, maar beschermt niet tegen lekken vanaf hetzelfde registrable domein |
| `Origin` / `Sec-Fetch-Site` check | Server weigert statuswijzigende verzoeken waarvan de herkomst niet `same-origin` is | Lichtgewicht verdediging in de diepte zonder extra sessiestatus |

Gebruik nooit `GET`-verzoeken voor acties die gegevens aanpassen of verwijderen, omdat `GET`-verzoeken door `SameSite=Lax` bij top-level navigatie nog steeds cookies meesturen.

## Configuratie en commando's

Implementeer op de backend een middleware die zowel `Sec-Fetch-Site` en `Origin` als een cryptografisch anti-CSRF token met constant-time vergelijking controleert.

```python safe
# Fragment in Flask/WSGI middleware voor CSRF-validatie
import hmac
import secrets
from flask import abort, request, session

ALLOWED_ORIGINS = {"https://app.example.internal"}
SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}

def get_csrf_token() -> str:
    if "csrf_token" not in session:
        session["csrf_token"] = secrets.token_urlsafe(32)
    return session["csrf_token"]

def enforce_csrf_protection() -> None:
    if request.method in SAFE_METHODS:
        return

    # 1. Controleer Fetch Metadata en Origin header
    sec_fetch_site = request.headers.get("Sec-Fetch-Site")
    if sec_fetch_site and sec_fetch_site not in ("same-origin", "none"):
        abort(403, description="Cross-site request blocked by Fetch Metadata")

    origin = request.headers.get("Origin")
    if origin and origin not in ALLOWED_ORIGINS:
        abort(403, description="Invalid Origin header")

    # 2. Valideer anti-CSRF token in header of formulierveld
    expected = session.get("csrf_token", "")
    provided = request.headers.get("X-CSRF-Token") or request.form.get("csrf_token", "")
    if not expected or not provided or not hmac.compare_digest(expected, provided):
        abort(403, description="Missing or invalid CSRF token")
```

Neem het token in API-aanroepen vanuit een Single Page Application op via een custom header en verstuur bij voorkeur `Content-Type: application/json`, wat bij cross-origin aanvragen automatisch een CORS preflight afdwingt.

```bash safe
# Test dat een POST zonder geldig CSRF-token wordt geweigerd (verwacht HTTP 403)
curl -i -X POST https://app.example.internal/api/profile \
  -H "Content-Type: application/json" \
  -H "Origin: https://evil.example" \
  -b "__Host-app_sid=<sessie-id>" \
  -d '{"email":"nieuw@example.internal"}'
```

## Voorbeeld

Wanneer een verzoek vanaf een vreemde origin of zonder geldig token binnenkomt, blokkeert de applicatie het verzoek voordat de businesslogica wordt aangeroepen.

```text output
HTTP/2 403
content-type: application/json
x-content-type-options: nosniff

{"error":"Invalid Origin header"}
```

Met zowel een geldige `Origin` als een overeenkomend `X-CSRF-Token` wordt het verzoek geaccepteerd met HTTP 200 of 204.

## Veelvoorkomende fouten

- Tokenvergelijking uitvoeren met `==` in plaats van een constant-time functie (`hmac.compare_digest` of `crypto.timingSafeEqual`), wat timing-aanvallen mogelijk maakt.
- CORS te ruim configureren (`Access-Control-Allow-Origin` reflecteren met `Access-Control-Allow-Credentials: true`), waardoor een aanvaller het CSRF-token alsnog kan uitlezen.
- Vergeten om het CSRF-token te vernieuwen bij in- en uitloggen, waardoor een pre-login token herbruikbaar blijft.
- Statuswijzigende acties zoals `/logout` of `/delete?id=42` op HTTP `GET` zetten, waarmee CSRF-filters voor `POST` worden omzeild.

## Controle achteraf

Voer geautomatiseerde integratietests uit waarbij elk `POST`-, `PUT`-, `PATCH`- en `DELETE`-endpoint wordt aangeroepen zonder `X-CSRF-Token`, met een ongeldig token en met een vreemde `Origin`-header. Alle drie de varianten moeten consequent `HTTP 403 Forbidden` teruggeven.

---
id: appdb-sec-ssrf-beperken-egress-metadata
title: Server-Side Request Forgery (SSRF) beperken in webapplicaties en cloudmetadata-endpoints
category: applicaties-databases
subcategory: API en Integratie
description: Legt uit hoe je Server-Side Request Forgery voorkomt via URL-validatie, DNS-resolutiecontroles, egress-filtering en IMDSv2 op cloudmetadata-endpoints.
kind: procedure
platform: Linux / Cloud
difficulty: gevorderd
tech: [SSRF, HTTP, IMDSv2, iptables, OWASP]
tags: [ssrf, metadata, imdsv2, egress-filtering, url-validatie, dns-rebinding, cloudbeveiliging, owasp, webhook]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-sec-pdf-xml-xxe-veilig-parsen, appdb-sec-database-activity-monitoring-firewall, applicatie-certificaat-pinning-m2m-koppelingen]
status: practice
errorcodes: []
source: OWASP Cheat Sheet Series - Server Side Request Forgery Prevention | https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Server-Side Request Forgery (SSRF) ontstaat wanneer een applicatie op basis van gebruikersinvoer (zoals een webhook-URL, afbeeldingslink of PDF-generator) uitgaande netwerkverzoeken doet. Zonder strikte bescherming kan een aanvaller interne diensten scannen of tijdelijke cloudcredentials stelen vanaf het metadata-endpoint `169.254.169.254`.

## Werking en kernbegrippen

Een eenvoudige controle op de domeinnaam in de URL is onvoldoende tegen SSRF: aanvallers gebruiken HTTP-redirects, alternatieve IP-notaties (zoals decimaal of IPv6-mapped IPv4 `::ffff:169.254.169.254`) of DNS-rebinding om interne adressen te bereiken. Effectieve SSRF-bescherming combineert daarom applicatielaag-validatie met netwerk-egressbeperkingen en geharde cloudmetadata.

| Maatregel | Laag | Wat wordt voorkomen |
| --- | --- | --- |
| Schema- en domein-allowlist | Applicatie | Blokkeert `file://`, `gopher://`, `dict://` en ongeautoriseerde externe hosts |
| IP-validatie na DNS-resolutie | Applicatie | Weigert loopback (`127.0.0.0/8`), RFC1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) en link-local (`169.254.0.0/16`) |
| HTTP-redirects uitschakelen | Applicatie | Voorkomt dat een toegestane URL doorverwijst naar `http://169.254.169.254/latest/meta-data/` |
| Egress-proxy / firewall | Netwerk / OS | Blokkeert rechtstreeks uitgaand verkeer vanaf de applicatiecontainer naar interne subnetten |
| IMDSv2 afdwingen (`HttpTokens=required`) | Cloud (AWS) | Vereist een `PUT`-verzoek met custom header en TTL=1, waardoor simpele SSRF geen IAM-tokens ophaalt |

## Configuratie en commando's

Valideer de bestemming in de applicatie door eerst het schema te controleren, vervolgens alle geresolveerde IP-adressen te toetsen en redirects uit te schakelen.

```python safe
# Veilige URL-validatie tegen SSRF in Python
import ipaddress
import socket
from urllib.parse import urlparse
import requests

ALLOWED_SCHEMES = {"https"}

def is_public_ip(ip_str: str) -> bool:
    ip = ipaddress.ip_address(ip_str)
    return not (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )

def safe_fetch(url: str) -> requests.Response:
    parsed = urlparse(url)
    if parsed.scheme not in ALLOWED_SCHEMES or not parsed.hostname:
        raise ValueError("Ongeldig URL-schema of ontbrekende hostnaam")

    infos = socket.getaddrinfo(parsed.hostname, parsed.port or 443, type=socket.SOCK_STREAM)
    for info in infos:
        ip_addr = info[4][0]
        if not is_public_ip(ip_addr):
            raise ValueError(f"Verbinding naar niet-publiek IP geblokkeerd: {ip_addr}")

    # Schakel automatische redirects uit zodat elke hop opnieuw gevalideerd kan worden
    return requests.get(url, timeout=5, allow_redirects=False)
```

Blokkeer op Linux-servers of Kubernetes-nodes daarnaast rechtstreekse toegang tot het link-local metadata-adres voor het applicatie-UID wanneer de applicatie zelf geen directe metadata-toegang nodig heeft, en dwing op AWS EC2 altijd IMDSv2 af.

```bash change
# Dwing IMDSv2 af op een AWS EC2-instantie (vereist geldige AWS CLI-sessie)
aws ec2 modify-instance-metadata-options \
  --instance-id i-0123456789abcdef0 \
  --http-tokens required \
  --http-put-response-hop-limit 1 \
  --http-endpoint enabled

# Blokkeer uitgaande toegang tot 169.254.169.254 voor procesgebruiker example_app_user
sudo iptables -A OUTPUT -m owner --uid-owner example_app_user -d 169.254.169.254 -j REJECT
```

## Voorbeeld

Wanneer een gebruiker probeert een interne URL of metadata-endpoint door te geven aan de webhook-validatie, weigert de applicatie het verzoek nog voordat er een TCP-verbinding wordt opgezet.

```text output
ValueError: Verbinding naar niet-publiek IP geblokkeerd: 169.254.169.254
```

Op een AWS-instantie met IMDSv2 levert een eenvoudige `GET`-aanvraag zonder sessietoken direct `401 Unauthorized` op.

```text output
HTTP/1.1 401 Unauthorized
Content-Length: 0
```

## Veelvoorkomende fouten

- Alleen filteren op letterlijke strings zoals `localhost` of `127.0.0.1`, wat eenvoudig te omzeilen is via `http://2130706433/`, `http://[::1]/` of een eigen DNS A-record dat naar `127.0.0.1` wijst.
- DNS apart resolven voor de check en daarna de HTTP-client opnieuw laten resolven zonder pin of egress-proxy, waardoor DNS-rebinding mogelijk blijft.
- `allow_redirects=True` laten staan op de HTTP-client, zodat een goedgekeurde externe URL met een `302 Found` naar een intern adres kan doorsturen.
- Op Kubernetes vergeten `http-put-response-hop-limit` op `1` te zetten, waardoor pods via NAT op de host alsnog IMDSv2-tokens kunnen aanvragen.

## Controle achteraf

Test met een gecontroleerde integratietest dat aanvragen naar `http://127.0.0.1`, `http://169.254.169.254/latest/meta-data/`, `http://[::ffff:169.254.169.254]` en een externe redirect naar `127.0.0.1` allemaal worden geblokkeerd. Controleer op Linux met `sudo iptables -L OUTPUT -v -n` dat de blokkeringsregel actief is en tellers ophoogt bij een testpoging.

---
id: appdb-sec-dependency-scanning-trivy-npm-audit
title: Kwetsbare applicatiebibliotheken opsporen met Trivy, npm audit, pip-audit en dotnet list package
category: applicaties-databases
subcategory: Applicatiebeheer
description: Laat zien hoe je kwetsbaarheden in derde-partij bibliotheken en containerimages geautomatiseerd opspoort met Trivy, npm audit, pip-audit en dotnet CLI.
kind: command
platform: Linux / CI-CD
difficulty: gemiddeld
tech: [Trivy, npm, pip-audit, .NET CLI, SCA]
tags: [dependency-scanning, sca, trivy, npm-audit, pip-audit, dotnet, cve, kwetsbaarheden, supply-chain, ci-cd]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-afhankelijkheden-sbom-updates, appdb-sec-pdf-xml-xxe-veilig-parsen, appdb-sec-api-key-rotatie-zero-downtime]
status: practice
errorcodes: []
source: Aqua Security Trivy Documentation | https://trivy.dev/latest/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne bedrijfsapplicaties bestaan voor een groot deel uit externe bibliotheken en transitieve afhankelijkheden. Met Software Composition Analysis (SCA) via ecosysteemspecifieke scanners en Trivy spoor je bekende CVE's vroegtijdig op in zowel broncode-lockfiles als gebouwde containerimages.

## Werking en kernbegrippen

Scanners vergelijken exacte pakketversies uit lockfiles (`package-lock.json`, `requirements.txt`, `packages.lock.json`) met kwetsbaarheidsdatabases zoals NVD, OSV en GitHub Security Advisories. Transitieve (indirecte) pakketten vormen daarbij vaak het grootste risico omdat ze niet direct in de projectconfiguratie zichtbaar zijn.

| Tool | Ecosysteem / Doel | Lockfile of bron | CI/CD exitcode bij bevinding |
| --- | --- | --- | --- |
| `trivy fs` / `trivy image` | Multi-taal, OS-pakketten en containers | `package-lock.json`, `pom.xml`, containerlayers | Instelbaar met `--exit-code 1` |
| `npm audit` | Node.js / JavaScript | `package-lock.json` | Niet-nul bij kwetsbaarheden vanaf `--audit-level` |
| `pip-audit` | Python | `requirements.txt`, `pyproject.toml`, venv | Niet-nul bij bekende CVE's (OSV / PyPI) |
| `dotnet list package --vulnerable` | .NET / C# | `.csproj` / `.sln` + NuGet cache | Uitvoer parsen of combineren met Trivy |

## Configuratie en commando's

Voer taalspecifieke audits lokaal of in een build-pipeline uit om directe en transitieve kwetsbaarheden zichtbaar te maken.

```bash safe
# Node.js: controleer productie-afhankelijkheden vanaf niveau high
npm audit --omit=dev --audit-level=high

# Python: scan vastgepinde afhankelijkheden in requirements.txt
pip-audit -r requirements.txt --strict

# .NET: toon zowel directe als transitieve kwetsbare NuGet-pakketten
dotnet list src/WebApp/WebApp.csproj package --vulnerable --include-transitive
```

Gebruik Trivy als uniforme scanner over projectmappen en Docker-images, waarbij je alleen kwetsbaarheden met een beschikbare fix en ernst `HIGH` of `CRITICAL` laat falen in de pipeline.

```bash safe
# Scan het lokale project op kwetsbare bibliotheken en misconfiguraties
trivy fs --scanners vuln,secret --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 .

# Scan een gebouwd containerimage voordat het naar de registry gaat
trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 registry.example.internal/app/api:2.4.1
```

In een CI-workflow kun je Trivy direct opnemen als kwaliteitsgate voor elke pull request en nachtelijke her-scan (omdat nieuwe CVE's ook ontstaan zonder codewijziging).

```yaml
# Fragment voor een CI-stap met Trivy
- name: Scan applicatie-afhankelijkheden met Trivy
  run: |
    trivy fs --format table --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 .
```

## Voorbeeld

Uitvoer van `trivy fs` op een Node.js- en Python-repository met één kritieke kwetsbaarheid waarvoor een patch beschikbaar is:

```text output
package-lock.json (npm)
=======================
Total: 1 (HIGH: 0, CRITICAL: 1)

┌──────────┬────────────────┬──────────┬────────┬───────────────────┬───────────────┬─────────────────────────────────────────┐
│ Library  │ Vulnerability  │ Severity │ Status │ Installed Version │ Fixed Version │ Title                                   │
├──────────┼────────────────┼──────────┼────────┼───────────────────┼───────────────┼─────────────────────────────────────────┤
│ lodash   │ CVE-2021-23337 │ CRITICAL │ fixed  │ 4.17.20           │ 4.17.21       │ Command Injection via template function │
└──────────┴────────────────┴──────────┴────────┴───────────────────┴───────────────┴─────────────────────────────────────────┘
```

De tabel toont direct welk bestand de kwetsbare versie vastlegt, wat de geïnstalleerde versie is en naar welke minimaal gepatchte versie je moet upgraden.

## Veelvoorkomende fouten

- `npm audit fix --force` blindelings draaien op productiecode, waardoor breaking major-versies worden geïnstalleerd zonder regressietests.
- Scannen zonder lockfile (`package-lock.json` of `requirements.txt` met exacte versies), waardoor de scanner niet weet welke transitieve versies werkelijk worden uitgerold.
- Alleen scannen tijdens een code-commit en niet periodiek (dagelijks), waardoor nieuw gepubliceerde CVE's in draaiende productie-images onopgemerkt blijven.
- Geen uitzonderingsproces (`.trivyignore` met vervaldatum en motivatie) bijhouden voor kwetsbaarheden die in de eigen context aantoonbaar niet bereikbaar zijn.

## Controle achteraf

Herhaal na het bijwerken van het kwetsbare pakket en het regenereren van de lockfile het scancommando (`trivy fs` of `npm audit`). Controleer dat de exitcode `0` is (`echo $?`), dat de unit- en integratietests slagen en dat de bijgewerkte SBOM is meegenomen in de nieuwe release.

---
id: appdb-sec-hashicorp-vault-app-secrets
title: Applicatiesecrets en dynamische database-credentials ophalen uit HashiCorp Vault
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe applicaties zich via AppRole authenticeren bij HashiCorp Vault om KV-secrets en kortlevende, dynamische PostgreSQL-credentials op te halen.
kind: procedure
platform: Linux / PostgreSQL
difficulty: gevorderd
tech: [HashiCorp Vault, PostgreSQL, AppRole, Secrets Management]
tags: [hashicorp-vault, secrets, approle, dynamische-credentials, postgresql, lease, least-privilege, wachtwoordbeheer]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-omgevingsvariabelen-secrets-injectie, database-wachtwoorden-nooit-plaintext-opslagcontrole, appdb-sec-api-key-rotatie-zero-downtime]
status: practice
errorcodes: []
source: HashiCorp Vault Documentation - Database Secrets Engine | https://developer.hashicorp.com/vault/docs/secrets/databases | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Statische databasewachtwoorden in configuratiebestanden worden zelden geroteerd en zijn lastig te herleiden tot één specifieke applicatie-instantie bij een incident. Met HashiCorp Vault geef je elke applicatie via AppRole uitsluitend toegang tot haar eigen secrets en laat je Vault tijdelijke, unieke database-accounts aanmaken die na afloop van de lease automatisch worden ingetrokken.

## Werking en kernbegrippen

Vault scheidt authenticatie (Auth Methods zoals AppRole of Kubernetes) van autorisatie (Policies) en opslag of generatie van geheimen (Secrets Engines zoals `kv-v2` en `database`). Bij de `database` secrets engine maakt Vault op verzoek van de applicatie een tijdelijke rol aan in PostgreSQL met beperkte rechten en een vaste TTL (bijvoorbeeld 1 uur).

| Onderdeel | Functie in de keten | Voordeel voor beveiliging |
| --- | --- | --- |
| AppRole (`role_id` + `secret_id`) | Machine-authenticatie voor applicatieservers | Geen persoonlijke beheerdersaccounts of root-tokens in applicaties |
| Vault Policy (HCL) | Bepaalt exacte paden en rechten (`read`, `list`) | Strikte scheiding tussen applicaties en omgevingen (DTAP) |
| KV v2 Secrets Engine | Versiebeheerde opslag van API-keys en certificaten | Audittrail en rollback bij onjuiste secret-wijziging |
| Database Secrets Engine | Genereert unieke SQL-gebruiker + wachtwoord per lease | Geen gedeelde statische credentials; automatische intrekking na TTL |

## Configuratie en commando's

Schakel de PostgreSQL database secrets engine in, configureer de verbinding met een beheeraccount en definieer een rol die alleen `SELECT`, `INSERT`, `UPDATE` en `DELETE` op het applicatieschema krijgt.

```bash change
# Activeer de database secrets engine in Vault
vault secrets enable database

# Koppel Vault aan PostgreSQL (gebruik een apart Vault-adminaccount met CREATEROLE)
vault write database/config/orders-pg \
  plugin_name=postgresql-database-plugin \
  allowed_roles="orders-app-rw" \
  connection_url="postgresql://{{username}}:{{password}}@db01.example.internal:5432/orders?sslmode=verify-full" \
  username="vault_admin" \
  password="<vault-admin-wachtwoord>"

# Maak een dynamische rol aan met een lease van 1 uur (maximaal 24 uur)
vault write database/roles/orders-app-rw \
  db_name=orders-pg \
  creation_statements="CREATE ROLE \"{{name}}\" WITH LOGIN PASSWORD '{{password}}' VALID UNTIL '{{expiration}}'; \
    GRANT USAGE ON SCHEMA public TO \"{{name}}\"; \
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO \"{{name}}\";" \
  default_ttl="1h" \
  max_ttl="24h"
```

Definieer een minimale Vault-policy en koppel deze aan een AppRole voor de applicatie.

```hcl change
# Bestand: orders-app-policy.hcl
path "database/creds/orders-app-rw" {
  capabilities = ["read"]
}

path "secret/data/orders/prod" {
  capabilities = ["read"]
}
```

```bash change
vault policy write orders-app orders-app-policy.hcl
vault auth enable approle
vault write auth/approle/role/orders-app \
  token_policies="orders-app" \
  token_ttl=1h \
  token_max_ttl=4h \
  secret_id_ttl=24h
```

De applicatie (of Vault Agent) logt in met AppRole en vraagt vervolgens dynamische database-credentials op.

```bash safe
# Inloggen via AppRole en een tijdelijke database-login ophalen
VAULT_TOKEN=$(vault write -field=token auth/approle/login \
  role_id="<vault-role-id>" \
  secret_id="<vault-secret-id>")

VAULT_TOKEN="$VAULT_TOKEN" vault read database/creds/orders-app-rw
```

## Voorbeeld

Vault retourneert een unieke gebruikersnaam, een willekeurig wachtwoord en een `lease_id` waarmee de applicatie of Vault Agent de sessie tijdig kan verlengen.

```text output
Key                Value
---                -----
lease_id           database/creds/orders-app-rw/7f3c9a1b-4e2d-88a1-9b0c-1234567890ab
lease_duration     1h
lease_renewable    true
password           <gegenereerd-tijdelijk-wachtwoord>
username           v-approle-orders-a-k8x9m2p1q4r7-1765315200
```

Zodra de lease verloopt zonder verlenging, ruimt Vault de tijdelijke rol in PostgreSQL automatisch op.

## Veelvoorkomende fouten

- Het Vault root-token in applicatieconfiguratie of CI/CD gebruiken in plaats van AppRole of Kubernetes Auth met minimale policies.
- De `VAULT_TOKEN` of dynamische lease niet automatisch vernieuwen (bijvoorbeeld via Vault Agent), waardoor de applicatie na 1 uur plotseling authenticatiefouten krijgt op nieuwe databaseverbindingen.
- Vergeten om het wachtwoord van `vault_admin` na de eerste configuratie met `vault write -force database/rotate-root/orders-pg` door Vault zelf te laten roteren.
- `sslmode=disable` laten staan in de `connection_url`, waardoor databasewachtwoorden onversleuteld tussen Vault en PostgreSQL reizen.

## Controle achteraf

Controleer in PostgreSQL dat de dynamische rol daadwerkelijk is aangemaakt met een vervaldatum (`SELECT rolname, rolvaliduntil FROM pg_roles WHERE rolname LIKE 'v-approle-%';`). Test daarnaast met `vault lease revoke <lease_id>` dat de rol direct uit PostgreSQL wordt verwijderd en niet meer kan inloggen.

---
id: appdb-sec-ldap-ldaps-applicatie-koppeling
title: Applicaties veilig koppelen aan Active Directory via LDAPS (poort 636) en serviceaccount
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je bedrijfsapplicaties veilig koppelt aan Active Directory via LDAPS met certificaatvalidatie, minimale bind-rechten en veilige LDAP-filters.
kind: procedure
platform: Windows / Linux
difficulty: gemiddeld
tech: [LDAPS, Active Directory, TLS, OpenLDAP]
tags: [ldap, ldaps, active-directory, poort-636, serviceaccount, tls, certificaatvalidatie, ldap-injectie, authenticatie]
wp: [P2-K1-W3, B1-K2-W2]
related: [applicatie-certificaat-pinning-m2m-koppelingen, applicatie-omgevingsvariabelen-secrets-injectie, appdb-sec-database-activity-monitoring-firewall]
status: practice
errorcodes: []
source: Microsoft Learn - LDAP over SSL (LDAPS) Certificate | https://learn.microsoft.com/en-us/troubleshoot/windows-server/active-directory/enable-ldap-over-ssl-3rd-party-certification-authority | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel interne bedrijfsapplicaties authenticeren gebruikers en synchroniseren groepslidmaatschappen tegen Active Directory. Onversleutelde LDAP-verbindingen op poort 389 versturen gebruikersnamen en wachtwoorden in leesbare tekst over het netwerk. Met LDAPS op poort 636 (of LDAP + StartTLS), strikte CA-certificaatvalidatie en een beperkt bind-account voorkom je het afluisteren van inloggegevens en misbruik van te ruime AD-rechten.

## Werking en kernbegrippen

Bij een LDAP-bind maakt de applicatie eerst verbinding met een eigen serviceaccount (bind DN) om het gebruikersobject in de directory op te zoeken, en voert daarna een tweede bind uit met de DN en het wachtwoord van de inloggende gebruiker. Beide stappen moeten volledig versleuteld zijn en het servercertificaat van de Domain Controller verifiëren.

| Parameter | Onveilige standaard | Veilige praktijkwaarde |
| --- | --- | --- |
| Protocol & poort | `ldap://dc01:389` | `ldaps://dc01.corp.example.internal:636` |
| Certificaatcontrole | `TLS_REQCERT never` / skip verify | `TLS_REQCERT demand` met interne Root CA-bundle |
| Bind-account | Domain Admin of persoonlijk account | Specifiek serviceaccount (`svc_app_ldap`) met alleen leesrechten op doel-OU |
| Zoekbereik (Base DN) | Hele domeinroot zonder filter | Specifieke OU + groepsfilter (`memberOf`) |
| Gebruikersinvoer in filter | String-concatenatie | Escapen van speciale LDAP-tekens (`*`, `(`, `)`, `\`, NUL) |

## Configuratie en commando's

Controleer vanaf de Linux-applicatieserver eerst of de Domain Controller een geldig LDAPS-certificaat aanbiedt op poort 636 en of de interne Root CA wordt vertrouwd.

```bash safe
# Controleer het TLS-certificaat en de certificaatketen op poort 636
openssl s_client -connect dc01.corp.example.internal:636 \
  -CAfile /etc/ssl/certs/corp-root-ca.pem \
  -servername dc01.corp.example.internal </dev/null
```

Test daarna een daadwerkelijke LDAPS-zoekopdracht met `ldapsearch` en een specifiek serviceaccount, waarbij de certificaatvalidatie expliciet verplicht wordt gesteld.

```bash safe
# Voer een versleutelde zoekopdracht uit met strikte certificaatvalidatie
LDAPTLS_CACERT=/etc/ssl/certs/corp-root-ca.pem \
LDAPTLS_REQCERT=demand \
ldapsearch -H ldaps://dc01.corp.example.internal:636 \
  -D "CN=svc_app_ldap,OU=ServiceAccounts,DC=corp,DC=example,DC=internal" \
  -W \
  -b "OU=Users,DC=corp,DC=example,DC=internal" \
  "(&(objectClass=user)(sAMAccountName=j.jansen)(memberOf=CN=GRP_App_Users,OU=Groups,DC=corp,DC=example,DC=internal))" \
  dn displayName mail
```

Maak in Active Directory (PowerShell) een toegewijd serviceaccount aan dat niet interactief mag aanmelden en voeg het toe aan een beveiligingsgroep zonder beheerrechten.

```powershell change
# Maak een beperkt LDAP bind-account aan in Active Directory
$Password = Read-Host -AsSecureString "Voer sterk wachtwoord in voor svc_app_ldap"
New-ADUser -Name "svc_app_ldap" `
  -SamAccountName "svc_app_ldap" `
  -Path "OU=ServiceAccounts,DC=corp,DC=example,DC=internal" `
  -AccountPassword $Password `
  -Enabled $true `
  -CannotChangePassword $true `
  -Description "Alleen-lezen LDAPS bind-account voor bedrijfsapplicatie"
```

## Voorbeeld

Een geslaagde `openssl s_client`-controle eindigt met `Verify return code: 0 (ok)`, gevolgd door een nette `ldapsearch`-respons:

```text output
Verify return code: 0 (ok)
...
dn: CN=Jan Jansen,OU=Users,DC=corp,DC=example,DC=internal
displayName: Jan Jansen
mail: j.jansen@example.internal

# numResponses: 2
# numEntries: 1
```

## Veelvoorkomende fouten

- Verbinden via een IP-adres (`ldaps://10.20.1.10:636`) in plaats van de FQDN van de Domain Controller, waardoor de hostnaamcontrole op het TLS-certificaat (SAN) faalt.
- `TLS_REQCERT=never` of `verify=False` aanzetten om een certificaatfout te omzeilen, waarmee Man-in-the-Middle aanvallen weer mogelijk worden.
- Gebruikersinvoer zonder escaping in een LDAP-filter plaatsen (LDAP-injectie), waardoor een aanvaller met `*)(uid=*))(|(uid=*` de authenticatie- of zoeklogica kan manipuleren.
- Vergeten om `sAMAccountName` of `userPrincipalName` eenduidig af te dwingen en het bind-wachtwoord in plaintext in een versiebeheerde repository op te slaan.

## Controle achteraf

Controleer op de Domain Controller in het Windows Security Event Log (Event ID 2889 in het Directory Service logboek) dat er geen ongetekende of onversleutelde LDAP-binds meer afkomstig zijn van het IP-adres van de applicatieserver. Verifieer daarnaast met een negatieve test (verkeerd CA-bestand) dat de applicatie de verbinding weigert bij een ongeldig certificaat.

---
id: appdb-sec-password-hashing-argon2-bcrypt
title: Veilige wachtwoordhashing in applicaties: Argon2id, bcrypt en scrypt versus verouderd SHA-256
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit waarom snelle hashes zoals SHA-256 ongeschikt zijn voor wachtwoorden en hoe je Argon2id of bcrypt veilig implementeert en migreert.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Argon2id, bcrypt, scrypt, OWASP, Python]
tags: [wachtwoordhashing, argon2id, bcrypt, scrypt, salt, pepper, sha-256, authenticatie, owasp, databasebeveiliging]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-wachtwoorden-nooit-plaintext-opslagcontrole, applicatie-jwt-refresh-tokens-sessiebeheer, appdb-sec-cookies-httponly-secure-samesite]
status: practice
errorcodes: []
source: OWASP Cheat Sheet Series - Password Storage | https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een database met gebruikersaccounts uitlekt via een SQL-injectie of gelekte back-up, vormt de wachtwoordhash de laatste verdedigingslinie. Snelle cryptografische hashes zoals MD5, SHA-1 en zelfs SHA-256 zijn ontworpen voor snelheid en kunnen met moderne GPU's miljarden keren per seconde worden geraden. Met geheugenintensieve functies zoals Argon2id maak je offline brute-force aanvallen praktisch onhaalbaar.

## Werking en kernbegrippen

Een veilige wachtwoordhash gebruikt altijd een unieke, willekeurige **salt** per gebruiker (tegen rainbow tables en identieke hashes bij gelijke wachtwoorden) en een instelbare **work factor** (tijd en geheugen). De salt is niet geheim en wordt samen met de parameters opgeslagen in de hash-string zelf.

| Algoritme | Type | OWASP-richtlijn (minimale parameters) | Geschiktheid voor wachtwoorden |
| --- | --- | --- | --- |
| Argon2id | Memory-hard (CPU + RAM) | `m=19456` (19 MiB), `t=2`, `p=1` (of hoger) | Eerste keus voor nieuwe applicaties |
| scrypt | Memory-hard | `N=2^17`, `r=8`, `p=1` | Goed alternatief als Argon2id ontbreekt |
| bcrypt | CPU-intensief | Cost factor `10` tot `12` (let op 72-byte limiet) | Veelgebruikt en betrouwbaar in oudere stacks |
| PBKDF2-HMAC-SHA256 | CPU-intensief | Minimaal `600.000` iteraties | Alleen inzetten bij FIPS-140 compliance-eis |
| SHA-256 / MD5 | Snelle hashfunctie | Niet geschikt voor wachtwoorden | Onveilig: extreem snel te kraken op GPU's |

Een optionele **pepper** is een geheime sleutel die buiten de database (bijvoorbeeld in HashiCorp Vault of een HSM) staat en via HMAC wordt toegepast voordat of nadat de wachtwoordhash wordt berekend. Zonder de pepper blijft een gelekte database nog moeilijker te kraken.

## Configuratie en commando's

Gebruik voor nieuwe implementaties bij voorkeur `argon2-cffi` (Python), `argon2` (Node.js) of `PasswordHasher` met Argon2id, zodat de salt automatisch cryptografisch veilig wordt gegenereerd en parameters bij elke login gecontroleerd kunnen worden.

```python safe
# Veilige wachtwoordhashing en automatische her-hashing met Argon2id
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

ph = PasswordHasher(
    time_cost=3,
    memory_cost=65536,  # 64 MiB
    parallelism=1,
    hash_len=32,
    salt_len=16
)

def hash_password(plain_password: str) -> str:
    return ph.hash(plain_password)

def verify_and_upgrade(stored_hash: str, plain_password: str) -> tuple[bool, str | None]:
    try:
        ph.verify(stored_hash, plain_password)
    except VerifyMismatchError:
        return False, None

    # Controleer of de hash verouderde parameters heeft en werk transparant bij
    if ph.check_needs_rehash(stored_hash):
        return True, ph.hash(plain_password)
    return True, None
```

Controleer in de database of er nog accounts met verouderde hashformaten (zoals korte hex-strings van MD5/SHA-256 of oude bcrypt-cost) aanwezig zijn.

```sql safe
SELECT
  CASE
    WHEN password_hash LIKE '$argon2id$%' THEN 'argon2id'
    WHEN password_hash LIKE '$2b$%' OR password_hash LIKE '$2a$%' THEN 'bcrypt'
    WHEN length(password_hash) IN (32, 40, 64) THEN 'legacy_fast_hash'
    ELSE 'onbekend'
  END AS hash_type,
  COUNT(*) AS aantal_gebruikers
FROM app_users
GROUP BY 1;
```

## Voorbeeld

Een opgeslagen Argon2id-hash bevat het algoritme, de versie, alle kostenparameters, de base64-gecodeerde salt en de uiteindelijke hash in één zelfbeschrijvende string:

```text output
$argon2id$v=19$m=65536,t=3,p=1$<base64-salt>$<base64-hash>
```

De SQL-inventarisatie maakt direct inzichtelijk hoeveel gebruikers nog gemigreerd moeten worden bij hun volgende login:

```text output
    hash_type     | aantal_gebruikers
------------------+-------------------
 argon2id         |              4120
 bcrypt           |               318
 legacy_fast_hash |                 0
(3 rows)
```

## Veelvoorkomende fouten

- Een vaste (statische) salt voor alle gebruikers gebruiken of de gebruikersnaam als salt nemen, waardoor aanvallers vooraf berekende tabellen kunnen hergebruiken.
- Bij bcrypt vergeten dat wachtwoorden langer dan 72 bytes stilzwijgend worden afgekapt, waardoor twee verschillende lange wachtzinnen dezelfde hash kunnen opleveren.
- De `memory_cost` van Argon2id te hoog zetten op een webserver zonder rate-limiting op `/login`, waardoor een aanvaller met gelijktijdige inlogpogingen het RAM-geheugen uitput (Denial of Service).
- Wachtwoorden handmatig vergelijken met `==` bij eigen HMAC-implementaties in plaats van een constant-time verificatiefunctie.

## Controle achteraf

Meet de gemiddelde verwerkingstijd van één wachtwoordverificatie op de doelhardware (richtlijn: 150 tot 400 milliseconden) en controleer via een loadtest dat rate-limiting op het inlogendpoint voorkomt dat CPU of geheugen verzadigd raakt. Verifieer periodiek met de SQL-query dat het aantal `legacy_fast_hash`-records naar nul daalt.

---
id: appdb-sec-pdf-xml-xxe-veilig-parsen
title: XML External Entity (XXE) en onveilige documentparsers voorkomen in bedrijfsapplicaties
category: applicaties-databases
subcategory: API en Integratie
description: Legt uit hoe je XML External Entity (XXE) aanvallen en riskante PDF/Office-documentparsers neutraliseert door DTD's uit te schakelen en parsers te isoleren.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [XML, XXE, Java, Python, Document Parsing]
tags: [xxe, xml, dtd, documentparser, pdf, docx, svg, ssrf, owasp, sandboxing]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-sec-ssrf-beperken-egress-metadata, appdb-sec-dependency-scanning-trivy-npm-audit, sql-injectie-voorkomen-prepared-statements]
status: practice
errorcodes: []
source: OWASP Cheat Sheet Series - XML External Entity Prevention | https://cheatsheetseries.owasp.org/cheatsheets/XML_External_Entity_Prevention_Cheat_Sheet.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bedrijfsapplicaties verwerken dagelijks facturen (UBL/XML), SVG-afbeeldingen, SAML-berichten en Office-bestanden (DOCX/XLSX, intern ZIP-archieven met XML). Wanneer een XML-parser externe entiteiten of Document Type Definitions (DTD's) toestaat, kan een aanvaller lokale bestanden uitlezen (`/etc/passwd`), SSRF uitvoeren of het geheugen uitputten via een Billion Laughs-aanval.

## Werking en kernbegrippen

In XML kan een `<!DOCTYPE>`-declaratie een externe entiteit (`SYSTEM "file:///..."` of `http://...`) definiëren die door een standaard geconfigureerde parser automatisch wordt opgehaald en ingevoegd tijdens het parsen. De meest betrouwbare verdediging is het volledig uitschakelen van DTD-verwerking in de parserconfiguratie.

| Risico | Bestandsformaat | Impact | Mitigatie |
| --- | --- | --- | --- |
| Classic XXE | XML, SOAP, SVG, DOCX | Uitlezen van lokale bestanden of interne HTTP-endpoints | `disallow-doctype-decl` aanzetten |
| Billion Laughs (Entity Expansion) | XML | CPU- en geheugenuitputting (DoS) | DTD's blokkeren en maximale payloadgrootte afdwingen |
| HTML-naar-PDF SSRF | PDF-generatoren (bijv. wkhtmltopdf, headless Chrome) | Lokaal bestand of cloudmetadata wordt in PDF gerenderd | Externe netwerktoegang blokkeren, veilige sandbox gebruiken |
| ZIP-bomb in Office-bestanden | DOCX, XLSX, ODT | Schijf- en RAM-uitputting bij uitpakken | Uitgepakte grootte en aantal bestanden begrenzen vóór parsen |

## Configuratie en commando's

Schakel in Java (`DocumentBuilderFactory`) expliciet DTD's en externe entiteiten uit voordat je gebruikersinvoer parset.

```java safe
// Veilige configuratie van DocumentBuilderFactory in Java
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;

DocumentBuilderFactory dbf = DocumentBuilderFactory.newInstance();
dbf.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
dbf.setFeature("http://xml.org/sax/features/external-general-entities", false);
dbf.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
dbf.setFeature("http://apache.org/xml/features/nonvalidating/load-external-dtd", false);
dbf.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
dbf.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
dbf.setXIncludeAware(false);
dbf.setExpandEntityReferences(false);

DocumentBuilder builder = dbf.newDocumentBuilder();
```

Gebruik in Python bij voorkeur `defusedxml` in plaats van de standaardbibliotheek (`xml.etree.ElementTree`), omdat `defusedxml` DTD's, externe entiteiten en entity expansion standaard weigert.

```python safe
# Veilig XML parsen in Python met defusedxml
from defusedxml.ElementTree import fromstring
from defusedxml.common import DTDForbidden, EntitiesForbidden

def parse_invoice_xml(xml_bytes: bytes):
    try:
        return fromstring(xml_bytes)
    except (DTDForbidden, EntitiesForbidden) as exc:
        raise ValueError(f"Onveilige XML-structuur geweigerd: {exc}") from exc
```

Voor het verwerken van onbetrouwbare PDF- of Office-uploads isoleer je de documentconverter in een aparte container zonder netwerktoegang en met strikte geheugen- en CPU-limieten.

```bash change
# Voorbeeld van een geïsoleerde documentverwerkingscontainer zonder netwerktoegang
docker run --rm \
  --network none \
  --read-only \
  --cap-drop ALL \
  --memory 512m \
  --cpus 1 \
  -v /srv/uploads/incoming:/input:ro \
  -v /srv/uploads/output:/output:rw \
  registry.example.internal/tools/doc-sanitizer:1.3
```

## Voorbeeld

Wanneer een test-XML met een `<!DOCTYPE>` en een externe entiteit naar de geharde parser wordt gestuurd, breekt de parser de verwerking direct af zonder bestanden te openen:

```text output
ValueError: Onveilige XML-structuur geweigerd: DTDForbidden(name='foo', system_id=None, public_id=None)
```

## Veelvoorkomende fouten

- Alleen `external-general-entities` uitschakelen maar `disallow-doctype-decl` uit laten staan, waardoor parameter-entiteiten en Billion Laughs nog steeds mogelijk blijven.
- Vergeten dat SVG-afbeeldingen, RSS-feeds, XLSX-spreadsheets en DOCX-documenten onder water XML bevatten en dus ook door een geharde parser moeten gaan.
- Bestandsverificatie alleen baseren op de bestandsextensie (`.pdf`, `.xml`) in plaats van op magic bytes en een gecontroleerde parser.
- Een HTML-naar-PDF generator met volledige host-netwerktoegang draaien, zodat een `<iframe src="http://169.254.169.254/...">` in gebruikersinvoer gevoelige metadata in de PDF afdrukt.

## Controle achteraf

Neem een geautomatiseerde security-unittest op die een XML-document met een `<!DOCTYPE>` en `<!ENTITY xxe SYSTEM "file:///etc/hostname">` aanbiedt aan alle upload- en API-endpoints. Verifieer dat de applicatie het bestand weigert met een foutmelding en dat er geen uitgaande DNS- of HTTP-verzoeken plaatsvinden.

---
id: appdb-sec-database-activity-monitoring-firewall
title: Database-toegang beperken op netwerk-, TLS- en queryniveau voor applicatieservers
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je database-toegang voor applicatieservers afsluit met IP-allowlists, verplichte TLS (pg_hba.conf), least-privilege rollen en query-auditing.
kind: procedure
platform: PostgreSQL / Linux
difficulty: gevorderd
tech: [PostgreSQL, pg_hba.conf, pgAudit, TLS, Firewall]
tags: [databasebeveiliging, pg_hba, tls, pgaudit, netwerksegmentatie, least-privilege, dam, postgresql, firewall]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-beveiliging-least-privilege-auditing, sql-injectie-voorkomen-prepared-statements, appdb-sec-ssrf-beperken-egress-metadata]
status: practice
errorcodes: []
source: PostgreSQL Documentation - Client Authentication | https://www.postgresql.org/docs/current/client-authentication.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een database die vanaf het hele interne netwerk bereikbaar is of zonder versleuteling en auditing draait, vergroot de impact van een gecompromitteerde werkplek of webserver. Door toegang gelaagd te beperken op netwerkniveau, TLS-authenticatie, SQL-rechten en query-auditing (Database Activity Monitoring) detecteer en blokkeer je ongeautoriseerde datatoegang effectief.

## Werking en kernbegrippen

Defense-in-depth voor databases betekent dat geen enkele laag op zichzelf hoeft te vertrouwen. Een applicatieserver mag alleen vanaf zijn vaste subnet over TLS verbinding maken met één specifieke database onder een rol die geen DDL-rechten (`DROP`, `ALTER`) heeft, terwijl afwijkende acties direct gelogd worden.

| Beveiligingslaag | Mechanisme (PostgreSQL / Linux) | Doel |
| --- | --- | --- |
| Netwerkfirewall | `nftables` / `ufw` / Security Group | Laat poort 5432 uitsluitend toe vanaf het applicatiesubnet |
| Authenticatie & transport | `pg_hba.conf` met `hostssl` en `scram-sha-256` | Blokkeert onversleutelde verbindingen en verouderde MD5-auth |
| Autorisatie (SQL) | Aparte applicatierol zonder `SUPERUSER` of schema-eigenaarschap | Voorkomt structuurwijzigingen en toegang tot andere databases |
| Activity Monitoring | `pgAudit` en `log_connections` / `log_disconnections` | Legt DDL, rechtenwijzigingen en gevoelige leesacties vast voor SIEM |

## Configuratie en commando's

Beperk eerst het netwerkverkeer op de Linux-databaseserver zodat alleen de applicatieservers (bijvoorbeeld `10.40.20.0/24`) poort 5432 mogen bereiken.

```bash change
# Sta PostgreSQL-verkeer alleen toe vanaf het applicatiesubnet
sudo ufw default deny incoming
sudo ufw allow from 10.40.20.0/24 to any port 5432 proto tcp comment "App-servers naar PostgreSQL"
sudo ufw status numbered
```

Dwing in `pg_hba.conf` versleutelde verbindingen (`hostssl`) met `scram-sha-256` (of client-certificaten met `verify-full`) af en weiger alle overige hosts expliciet.

```ini change
# Fragment in /etc/postgresql/16/main/pg_hba.conf
# TYPE   DATABASE    USER               ADDRESS          METHOD
local    all         postgres                            peer
hostssl  orders_db   example_app_user   10.40.20.0/24    scram-sha-256
host     all         all                0.0.0.0/0        reject
host     all         all                ::/0             reject
```

Schakel in `postgresql.conf` TLS en `pgAudit` in om DDL-, rol- en configuratiewijzigingen centraal naar de syslog/SIEM te sturen, en beperk de rechten van de applicatierol.

```ini change
# Fragment in /etc/postgresql/16/main/postgresql.conf
ssl = on
ssl_min_protocol_version = 'TLSv1.2'
password_encryption = 'scram-sha-256'
shared_preload_libraries = 'pgaudit'
pgaudit.log = 'ddl, role, misc_set'
log_connections = on
log_disconnections = on
```

```sql admin
-- Voorkom dat de applicatie eigen objecten aanmaakt in het public schema
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO example_app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO example_app_user;
```

## Voorbeeld

Na het herladen van PostgreSQL laat een overzicht van actieve sessies zien dat de applicatie uitsluitend over TLSv1.3 verbindt en logt `pgAudit` elke poging tot een DDL-commando.

```sql safe
SELECT usename, client_addr, ssl, version AS tls_version, cipher
FROM pg_stat_ssl
JOIN pg_stat_activity USING (pid)
WHERE usename = 'example_app_user';
```

```text output
     usename      | client_addr | ssl | tls_version |         cipher
------------------+-------------+-----+-------------+------------------------
 example_app_user | 10.40.20.14 | t   | TLSv1.3     | TLS_AES_256_GCM_SHA384
(1 row)
```

```text output
2026-12-09 19:42:11.004 CET [4219] LOG:  AUDIT: SESSION,1,1,DDL,DROP TABLE,,,"DROP TABLE customers;",<not logged>
```

## Veelvoorkomende fouten

- `host all all 0.0.0.0/0 scram-sha-256` laten staan boven strengere regels in `pg_hba.conf`; PostgreSQL gebruikt altijd de eerste overeenkomende regel.
- De applicatie laten verbinden als eigenaar van de tabellen (of `postgres`), waardoor een SQL-injectie direct `DROP TABLE` of `COPY TO PROGRAM` kan uitvoeren.
- `pgaudit.log = 'all'` aanzetten op een drukke OLTP-database zonder logrotatie of filter, wat leidt tot volle schijven en prestatieverlies.
- Wel `ssl = on` aanzetten op de server, maar op de applicatie `sslmode=prefer` laten staan in plaats van `verify-full`, waardoor downgrade-aanvallen mogelijk blijven.

## Controle achteraf

Test vanaf een machine buiten `10.40.20.0/24` dat poort 5432 niet bereikbaar is en test vanaf een applicatieserver dat `psql "host=db01.example.internal dbname=orders_db user=example_app_user sslmode=disable"` wordt geweigerd met `no pg_hba.conf entry`. Controleer in de PostgreSQL-log of SIEM dat verbindingen en auditregels binnenkomen.

---
id: appdb-sec-api-key-rotatie-zero-downtime
title: API-sleutels en databasewachtwoorden roteren zonder downtime met dual-credential patroon
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je API-sleutels en databasewachtwoorden veilig en zonder onderbreking roteert met overlappende geldigheid (dual-credential patroon).
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [PostgreSQL, API Keys, Secrets Management, CI/CD]
tags: [secret-rotatie, zero-downtime, api-key, databasewachtwoord, dual-credential, blue-green, postgresql, applicatiebeheer]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-sec-hashicorp-vault-app-secrets, applicatie-omgevingsvariabelen-secrets-injectie, database-wachtwoorden-nooit-plaintext-opslagcontrole]
status: practice
errorcodes: []
source: OWASP Cheat Sheet Series - Secrets Management | https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het direct overschrijven van een actief databasewachtwoord of een actieve API-sleutel veroorzaakt vrijwel altijd tijdelijke foutmeldingen (`401 Unauthorized` of `password authentication failed`), omdat draaiende applicatie-instanties en connection pools nog met het oude geheim werken. Met het dual-credential patroon (twee gelijktijdig geldige credentials) roteer je geheimen gecontroleerd en volledig zonder downtime.

## Werking en kernbegrippen

Bij het dual-credential patroon bestaan de oude en de nieuwe credential tijdelijk naast elkaar in een overgangsfase. Pas wanneer alle applicatie-instanties zijn overgeschakeld en monitoring bevestigt dat de oude credential niet meer wordt gebruikt, trek je het oude geheim in.

| Fase | Actie op server / database | Actie op applicaties | Status credentials |
| --- | --- | --- | --- |
| 1. Voorbereiden | Maak nieuw account (`app_user_b`) of tweede API-key (`key_v2`) aan met identieke rechten | Geen wijziging | Oud = actief, Nieuw = gereed |
| 2. Uitrollen | Beide credentials geaccepteerd | Rolling restart / secret-reload naar nieuwe credential | Oud = uitfaserend, Nieuw = actief |
| 3. Verifiëren | Controleer actieve sessies en logs op gebruik van oude credential | Alleen nieuw geheim in gebruik | Oud = 0 sessies, Nieuw = 100% |
| 4. Intrekken | Blokkeer (`NOLOGIN`) en verwijder oude credential / markeer `key_v1` als ingetrokken | Geen wijziging | Oud = ingetrokken, Nieuw = actief |

Voor API-sleutels sla je in de database nooit de volledige sleutel in leesbare tekst op, maar een korte publieke prefix (voor snelle lookup en logging) plus een cryptografische hash van het geheime deel, voorzien van een `status` en `expires_at` kolom.

## Configuratie en commando's

Voor PostgreSQL werk je met een groepsrol (`orders_app_role`) die de rechten bezit, en twee wisselende inlogrollen (`orders_app_a` en `orders_app_b`) die lid zijn van die groepsrol.

```sql admin
-- Eenmalige basis: groepsrol bezit de rechten, loginrollen erven deze
CREATE ROLE orders_app_role NOLOGIN;
GRANT USAGE ON SCHEMA public TO orders_app_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO orders_app_role;

-- Fase 1: maak de nieuwe wisselrol aan met nieuw wachtwoord
CREATE ROLE orders_app_b LOGIN PASSWORD '<nieuw-sterk-wachtwoord>' IN ROLE orders_app_role;
```

Rol daarna de applicatie uit met de nieuwe configuratie uit je secret manager (bijvoorbeeld via een rolling update in Kubernetes of systemd).

```bash change
# Voorbeeld van een zero-downtime rolling restart in Kubernetes na secret-update
kubectl rollout restart deployment/orders-api -n prod
kubectl rollout status deployment/orders-api -n prod
```

Controleer vóór fase 4 in PostgreSQL dat er geen enkele actieve sessie meer via de oude rol (`orders_app_a`) loopt, en schakel de oude rol vervolgens uit.

```sql safe
-- Fase 3: verifieer dat orders_app_a geen actieve verbindingen meer heeft
SELECT usename, count(*) AS actieve_sessies
FROM pg_stat_activity
WHERE usename IN ('orders_app_a', 'orders_app_b')
GROUP BY usename;
```

```sql admin
-- Fase 4: trek loginrechten van de oude rol in (en verwijder pas na afkoelperiode)
ALTER ROLE orders_app_a NOLOGIN;
```

Voor API-sleutels ondersteunt de API-gateway of backend meerdere actieve sleutels per client met een vervaldatum:

```sql admin
-- Voeg een nieuwe API-sleutel toe (alleen hash opslaan) en zet vervaldatum op oude sleutel
INSERT INTO api_keys (client_id, key_prefix, key_hash, status, expires_at)
VALUES ('erp-sync', 'erp_live_2026b', '<sha256-of-argon2-hash>', 'active', NOW() + INTERVAL '90 days');

UPDATE api_keys
SET status = 'deprecated', expires_at = NOW() + INTERVAL '24 hours'
WHERE client_id = 'erp-sync' AND key_prefix = 'erp_live_2026a';
```

## Voorbeeld

Tijdens de verificatie in fase 3 bevestigt `pg_stat_activity` dat alle applicatiepods zijn overgestapt naar `orders_app_b`:

```text output
   usename    | actieve_sessies
--------------+-----------------
 orders_app_b |              24
(1 row)
```

Pas bij dit beeld (nul sessies op `orders_app_a`) wordt `ALTER ROLE orders_app_a NOLOGIN;` uitgevoerd, zodat geen enkele lopende transactie wordt afgebroken.

## Veelvoorkomende fouten

- `ALTER ROLE orders_app_a PASSWORD '...'` rechtstreeks uitvoeren op het enige actieve account, waardoor elke nieuwe verbinding in de connection pool faalt tot alle instanties herstart zijn.
- De nieuwe rol `orders_app_b` wel aanmaken, maar vergeten die aan dezelfde groepsrol (`orders_app_role`) toe te voegen, wat `permission denied for table` veroorzaakt na de uitrol.
- De oude API-sleutel of rol na de migratie voor onbepaalde tijd actief laten staan, waardoor de rotatie zijn beveiligingswaarde verliest.
- Achtergrondtaken (cronjobs, batchworkers, rapportagescripts) over het hoofd zien die dezelfde oude credential gebruiken en pas uren later falen.

## Controle achteraf

Controleer na het intrekken van de oude credential dat een testverbinding met `orders_app_a` of `erp_live_2026a` daadwerkelijk wordt geweigerd. Monitor de applicatielogs en HTTP-foutpercentages (401/500) gedurende minimaal 24 uur zodat ook nachtelijke batchprocessen aantoonbaar op de nieuwe credential draaien.
