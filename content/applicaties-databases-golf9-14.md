---
id: appdb-rest-api-pagination-cursor-offset
title: API-paginatie ontwerpen en gebruiken: offset/limit versus cursor-based paginatie
category: applicaties-databases
subcategory: API en Integratie
description: Legt het verschil uit tussen offset/limit- en cursor-based paginatie in REST API's en toont hoe je beide varianten efficiënt opvraagt en in SQL implementeert.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [REST API, SQL, HTTP, JSON]
tags: [api-paginatie, offset-limit, cursor-paginatie, keyset-pagination, rest-api, performance, sql, json]
wp: [P2-K1-W3, B1-K3-W1]
related: [http-statuscodes-rest, rest-api-headers-auth-curl-postman, applicatie-api-versiebeheer-deprecatie-beheer, appdb-api-etags-conditional-requests]
status: practice
errorcodes: []
source: MDN Web Docs & PostgreSQL Documentation | https://developer.mozilla.org/en-US/docs/Web/HTTP | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een API-endpoint duizenden of miljoenen records kan teruggeven, voorkom je met paginatie time-outs, hoog geheugengebruik en trage databasequeries. Door de juiste paginatiestrategie te kiezen blijven zowel de API-responstijd als de databasebelasting voorspelbaar bij groeiende datasets.

## Werking en kernbegrippen

Bij **offset/limit-paginatie** geef je aan hoeveel rijen worden overgeslagen (`offset`) en hoeveel rijen je wilt ontvangen (`limit`). Dit is eenvoudig te implementeren en maakt direct springen naar een paginanummer mogelijk, maar de database moet alle overgeslagen rijen eerst scannen en sorteren. Bij hoge offsets leidt dit tot lineair oplopende responstijden. Bovendien kunnen rijen dubbel verschijnen of ontbreken als er tijdens het bladeren nieuwe records worden toegevoegd of verwijderd.

Bij **cursor-based paginatie** (ook wel keyset-paginatie genoemd) geeft de API een ondoorzichtige (vaak Base64-gecodeerde) cursor terug die verwijst naar de sorteerwaarde van het laatste record op de huidige pagina. De volgende aanvraag gebruikt deze cursor in een `WHERE`-clausule met een index, waardoor de responstijd ook bij pagina 10.000 constant blijft.

| Eigenschap | Offset / Limit | Cursor-based (Keyset) |
| --- | --- | --- |
| Queryparameters | `?limit=50&offset=100` | `?limit=50&cursor=MjAyNi0xMi0wMVQxMDowMFo6NDg1` |
| Database-efficiëntie | Traag bij hoge offset (veel rijen overslaan) | Constant snel bij juiste composietindex |
| Stabiliteit bij mutaties | Risico op dubbele of gemiste records | Stabiele volgorde zonder verschuiving |
| Willekeurig paginanummer | Ja (bijv. direct naar pagina 12) | Nee, alleen vooruit/achteruit bladeren |
| Geschikt voor | Kleine datasets, beheerschermen | Grote tabellen, event-feeds, mobiele apps |

## Configuratie en commando's

Onderstaande SQL-queries laten het verschil zien tussen offset-paginatie en keyset-paginatie op een tabel `audit_events` met een index op `(created_at DESC, id DESC)`.

```sql safe
-- Offset/limit: database scant en verwerpt eerst 50.000 rijen
SELECT id, created_at, actor, action
FROM audit_events
ORDER BY created_at DESC, id DESC
LIMIT 50 OFFSET 50000;

-- Cursor-based (keyset): directe index-lookup vanaf de laatste bekende sleutel
SELECT id, created_at, actor, action
FROM audit_events
WHERE (created_at, id) < ('2026-12-01 10:00:00+00', 48500)
ORDER BY created_at DESC, id DESC
LIMIT 51;
```

Door `LIMIT 51` op te vragen bij een gevraagde paginagrootte van 50 weet de API direct of er een volgende pagina bestaat (`has_more: true`), zonder een dure `SELECT COUNT(*)` uit te voeren. Met `curl` vraag je een cursor-gepagineerd endpoint op en controleer je de `Link`-header of het `next_cursor`-veld.

```bash safe
# Eerste pagina opvragen met maximale paginagrootte van 50
curl -sS -i "https://api.example.nl/v1/audit-events?limit=50" \
  -H "Accept: application/json" \
  -H "Authorization: Bearer <access_token>"

# Volgende pagina opvragen met ontvangen cursor
curl -sS "https://api.example.nl/v1/audit-events?limit=50&cursor=MjAyNi0xMi0wMVQxMDowMDowMFo6NDg1MDA=" \
  -H "Accept: application/json" \
  -H "Authorization: Bearer <access_token>" | jq '{count: (.data | length), has_more, next_cursor}'
```

## Voorbeeld

Een nette API-response met cursor-paginatie bevat naast de data ook metadata over de volgende cursor en of er meer resultaten zijn.

```text output
{
  "data": [
    {
      "id": 48499,
      "created_at": "2026-12-01T09:59:41Z",
      "actor": "sync-service",
      "action": "invoice.exported"
    }
  ],
  "pagination": {
    "limit": 50,
    "has_more": true,
    "next_cursor": "MjAyNi0xMi0wMVQwOTo1MToxMlo6NDg0NTA="
  }
}
```

## Veelvoorkomende fouten

- **Sorteren op een niet-unieke kolom**: als je alleen op `created_at` sorteert en meerdere rijen hebben exact hetzelfde tijdstip, kunnen records worden overgeslagen. Neem altijd een unieke tie-breaker zoals `id` op in zowel `ORDER BY` als de cursor.
- **Geen bovengrens op `limit` instellen**: een client die `?limit=1000000` meestuurt kan het geheugen van de API-server uitputten. Begrens `limit` server-side (bijvoorbeeld maximaal 100 of 250).
- **Ontbrekende composietindex**: keyset-paginatie op `(created_at DESC, id DESC)` werkt alleen snel als er ook een bijbehorende database-index op die exacte kolommen bestaat.
- **Volledige `COUNT(*)` op elke pagina**: bij tabellen met miljoenen rijen maakt een totaal-telling elke pagina traag. Gebruik `has_more` in plaats van een exact totaal waar mogelijk.

## Controle achteraf

Controleer met `EXPLAIN (ANALYZE, BUFFERS)` in de database dat de keyset-query een `Index Scan` gebruikt en weinig buffers leest. Test daarnaast met `curl` of de API een te hoge `limit`-waarde netjes afwijst of afkapt, en of het doorlopen van alle pagina's zonder dubbele ID's verloopt.

---
id: appdb-api-oauth2-client-credentials-m2m
title: Machine-to-Machine (M2M) API-authenticatie met OAuth 2.0 Client Credentials flow testen en beheren
category: applicaties-databases
subcategory: API en Integratie
description: Beschrijft hoe server-naar-server koppelingen veilig een access token ophalen via de OAuth 2.0 Client Credentials flow en hoe je tokenaanvragen test en beheert.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [OAuth 2.0, JWT, HTTP, curl]
tags: [oauth2, client-credentials, m2m, access-token, jwt, scopes, api-beveiliging, curl]
wp: [B1-K3-W1, P2-K1-W3]
related: [oauth2-oidc-jwt-authenticatie-applicaties, rest-api-headers-auth-curl-postman, http-statuscodes-rest, appdb-api-oauth2-pkce-spa-beveiliging]
status: practice
errorcodes: []
source: IETF RFC 6749 (OAuth 2.0 Authorization Framework) | https://datatracker.ietf.org/doc/html/rfc6749 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor achtergrondprocessen, cronjobs en backend-koppelingen is er geen ingelogde eindgebruiker aanwezig. Met de OAuth 2.0 **Client Credentials flow** authenticeert een applicatie zichzelf rechtstreeks bij de autorisatieserver met een `client_id` en `client_secret` (of client-certificaat) om een kortlopend `access_token` op te halen.

## Werking en kernbegrippen

De Client Credentials flow (RFC 6749 sectie 4.4) is uitsluitend bedoeld voor **confidential clients** die hun geheime sleutel veilig op een server kunnen opslaan. De client stuurt een `POST`-verzoek naar het token-endpoint met `grant_type=client_credentials` en de benodigde `scope`. De autorisatieserver valideert de gegevens en geeft een `access_token` (vaak een ondertekende JWT) met een vervaltijd (`expires_in`) terug. De applicatie cachet dit token tot vlak voor de vervaltijd en stuurt het mee in de header `Authorization: Bearer <access_token>`.

| Parameter / Veld | Locatie | Betekenis |
| --- | --- | --- |
| `grant_type` | Request body (`x-www-form-urlencoded`) | Altijd exact `client_credentials` |
| `client_id` / `client_secret` | HTTP Basic Auth header of request body | Identiteit en geheim van de M2M-client |
| `scope` | Request body (optioneel) | Spatiegescheiden rechten, bijv. `orders.read invoices.write` |
| `access_token` | JSON response | Bearer-token voor aanroepen naar de Resource API |
| `expires_in` | JSON response | Geldigheidsduur in seconden (bijv. `3600`) |

## Configuratie en commando's

Vraag een access token op bij het token-endpoint via HTTP Basic Authentication (de aanbevolen methode volgens RFC 6749) en gebruik het token direct tegen de doel-API.

```bash safe
# Stap 1: Access token aanvragen met client_id en client_secret via omgevingsvariabelen
TOKEN_RESPONSE=$(curl -sS -X POST "https://auth.example.nl/oauth2/token" \
  -u "${OAUTH_CLIENT_ID}:${OAUTH_CLIENT_SECRET}" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials&scope=orders.read")

ACCESS_TOKEN=$(echo "$TOKEN_RESPONSE" | jq -r '.access_token')
echo "$TOKEN_RESPONSE" | jq '{token_type, expires_in, scope}'

# Stap 2: Doel-API aanroepen met het verkregen Bearer-token
curl -sS -i "https://api.example.nl/v1/orders?limit=10" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -H "Accept: application/json"
```

Om te controleren of de juiste `aud` (audience), `scope` en vervaltijd (`exp`) in een JWT-token staan, kun je de payload lokaal decoderen zonder het token naar externe websites te sturen.

```bash safe
# JWT-payload (tweede segment) veilig lokaal decoderen
echo "$ACCESS_TOKEN" | cut -d '.' -f 2 | tr '_-' '/+' | awk '{ while (length($0) % 4 != 0) $0 = $0 "="; print }' | base64 -d | jq '{iss, sub, aud, scope, exp}'
```

## Voorbeeld

Een geslaagde tokenaanvraag en een daaropvolgende inspectie van de JWT-claims geven een overzichtelijke JSON-uitvoer.

```text output
{
  "token_type": "Bearer",
  "expires_in": 900,
  "scope": "orders.read"
}
{
  "iss": "https://auth.example.nl",
  "sub": "erp-sync-worker",
  "aud": "https://api.example.nl",
  "scope": "orders.read",
  "exp": 1796852400
}
```

## Veelvoorkomende fouten

- **Voor elke API-call een nieuw token aanvragen**: dit overbelast de autorisatieserver en triggert vaak rate limits (`429 Too Many Requests`). Cache het token in het geheugen en vernieuw het pas 30 tot 60 seconden voor `expires_in`.
- **Verkeerde `Content-Type` header**: het token-endpoint vereist `application/x-www-form-urlencoded`. Het meesturen van `application/json` leidt bij de meeste OAuth-servers tot `400 invalid_request`.
- **Te brede scopes toekennen**: een sync-job die alleen facturen leest mag geen schrijfrechten krijgen. Pas altijd het principe van least privilege toe per M2M-client.
- **Client credentials in broncode of frontend plaatsen**: gebruik de Client Credentials flow nooit in een browser-SPA of mobiele app, omdat het `client_secret` daar uitlekt.

## Controle achteraf

Test zowel een geldige aanvraag (`200 OK`) als een aanvraag naar een endpoint buiten de toegekende scope om te bevestigen dat de API `403 Forbidden` teruggeeft. Controleer daarnaast in de secret-manager of rotatie van het `client_secret` zonder downtime mogelijk is (bijvoorbeeld met twee tijdelijk actieve secrets).

---
id: appdb-api-oauth2-pkce-spa-beveiliging
title: OAuth 2.0 Authorization Code Flow met PKCE voor moderne web- en mobiele applicaties
category: applicaties-databases
subcategory: API en Integratie
description: Legt uit hoe PKCE (RFC 7636) de OAuth 2.0 Authorization Code Flow beveiligt voor Single Page Applications en mobiele apps zonder veilig client_secret.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [OAuth 2.0, PKCE, OIDC, HTTP]
tags: [oauth2, pkce, authorization-code, spa, oidc, code-verifier, code-challenge, api-beveiliging]
wp: [B1-K3-W1, P2-K1-W3]
related: [oauth2-oidc-jwt-authenticatie-applicaties, appdb-api-oauth2-client-credentials-m2m, rest-api-headers-auth-curl-postman]
status: practice
errorcodes: []
source: IETF RFC 7636 (Proof Key for Code Exchange) | https://datatracker.ietf.org/doc/html/rfc7636 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Single Page Applications (SPA's) en mobiele applicaties zijn **public clients**: zij kunnen geen geheim `client_secret` veilig opslaan. Met **PKCE** (Proof Key for Code Exchange, RFC 7636) beveilig je de OAuth 2.0 Authorization Code Flow tegen onderschepping van de autorisatiecode en vervang je de verouderde en onveilige Implicit Flow.

## Werking en kernbegrippen

Voordat de applicatie de gebruiker doorstuurt naar de inlogpagina van de Identity Provider (IdP), genereert de client een willekeurige geheime tekenreeks: de `code_verifier`. Hiervan berekent de client een eenrichtings-hash met SHA-256 en Base64URL-codering: de `code_challenge`. Alleen deze `code_challenge` wordt meegestuurd in de initiële redirect.

Na het inloggen stuurt de IdP een kortlevende `authorization_code` terug naar de `redirect_uri`. Wanneer de applicatie deze code bij het token-endpoint inwisselt voor een `access_token`, stuurt zij de oorspronkelijke `code_verifier` mee. De IdP berekent opnieuw de SHA-256-hash en controleert of deze overeenkomt met de eerder ontvangen `code_challenge`. Zelfs als een aanvaller de `authorization_code` onderschept, kan die niets zonder de `code_verifier`.

| Parameter | Richting | Functie binnen PKCE |
| --- | --- | --- |
| `code_verifier` | Client naar token-endpoint | Cryptografisch willekeurige string van 43 tot 128 tekens |
| `code_challenge` | Client naar authorize-endpoint | `BASE64URL(SHA256(code_verifier))` |
| `code_challenge_method` | Client naar authorize-endpoint | Altijd `S256` gebruiken (`plain` alleen als uiterste noodzaak vermijden) |
| `state` | Beide richtingen | Bescherming tegen Cross-Site Request Forgery (CSRF) |
| `redirect_uri` | Exact geregistreerd bij IdP | Doel-URL waar de autorisatiecode op terugkomt |

## Configuratie en commando's

Voor troubleshooten of het schrijven van integratietests kun je op de command-line een geldige `code_verifier` en `code_challenge` genereren en de token-uitwisseling nabootsen.

```bash safe
# Stap 1: Cryptografisch sterke code_verifier genereren (43+ tekens, Base64URL zonder padding)
CODE_VERIFIER=$(openssl rand -base64 32 | tr '+/' '-_' | tr -d '=')

# Stap 2: Bijbehorende S256 code_challenge berekenen
CODE_CHALLENGE=$(printf '%s' "$CODE_VERIFIER" | openssl dgst -sha256 -binary | openssl base64 | tr '+/' '-_' | tr -d '=')

echo "code_verifier:  $CODE_VERIFIER"
echo "code_challenge: $CODE_CHALLENGE"
```

Na de browser-redirect op `/authorize?...&code_challenge=<hash>&code_challenge_method=S256` wissel je de ontvangen autorisatiecode in bij het token-endpoint.

```bash safe
# Stap 3: Autorisatiecode inwisselen met de oorspronkelijke code_verifier
curl -sS -X POST "https://auth.example.nl/oauth2/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=authorization_code" \
  -d "client_id=webportal-spa" \
  -d "code=<ontvangen_auth_code>" \
  -d "redirect_uri=https://portal.example.nl/callback" \
  -d "code_verifier=${CODE_VERIFIER}" | jq '{token_type, expires_in, scope}'
```

## Voorbeeld

Bij een juiste generatie zijn beide waarden URL-veilig (geen `+`, `/` of `=`) en levert de token-uitwisseling direct de gevraagde tokens op.

```text output
code_verifier:  xK9mP2vQ8nR4tW7yB1cD6fH3jL5sN0pU9vX2zA4bE8g
code_challenge: 7pM3kQ9vW2xR5tY8nB1cF4hJ6lS0dG3mN7pV2zX9aC4
{
  "token_type": "Bearer",
  "expires_in": 900,
  "scope": "openid profile api.read"
}
```

## Veelvoorkomende fouten

- **Trailing newline meehashen bij `code_challenge`**: `echo "$CODE_VERIFIER" | openssl dgst ...` voegt een `\n` toe, waardoor de IdP de hash afwijst met `invalid_grant`. Gebruik altijd `printf '%s'` zonder regeleinde.
- **Wildcard `redirect_uri` toestaan in de IdP**: een ruime redirect zoals `https://*.example.nl/*` vergroot het risico op open-redirect aanvallen. Registreer altijd exacte callback-URL's.
- **Tokens opslaan in `localStorage`**: bij een XSS-kwetsbaarheid kan JavaScript tokens uit `localStorage` stelen. Bewaar tokens bij voorkeur in-memory of gebruik het Backend-for-Frontend (BFF) patroon met `HttpOnly` cookies.
- **`state`-parameter niet valideren**: PKCE beschermt tegen onderschepping van de autorisatiecode, maar vervangt de `state`-controle tegen CSRF tijdens de login-flow niet.

## Controle achteraf

Controleer in de configuratie van de Identity Provider (zoals Keycloak, Microsoft Entra ID of Auth0) dat voor de public client de Implicit Flow uitstaat, `PKCE required` op `S256` is afgedwongen en dat een tokenaanvraag met een opzettelijk gewijzigde `code_verifier` wordt geweigerd met HTTP `400 Bad Request` (`invalid_grant`).

---
id: appdb-api-hmac-webhook-signature-verificatie
title: Inkomende webhooks verifiëren met HMAC-SHA256 handtekeningen en replay-bescherming
category: applicaties-databases
subcategory: API en Integratie
description: Toont hoe je inkomende webhooks cryptografisch verifieert met HMAC-SHA256 op de ruwe request-body en beschermt tegen timing- en replay-aanvallen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Webhooks, HMAC-SHA256, HTTP, OpenSSL]
tags: [webhooks, hmac, sha256, signature-verificatie, replay-bescherming, constant-time, api-beveiliging, curl]
wp: [B1-K3-W1, P2-K1-W3]
related: [applicatie-webhook-retries-idempotency-key, rest-api-headers-auth-curl-postman, http-statuscodes-rest, appdb-api-json-schema-contract-validatie]
status: practice
errorcodes: []
source: IETF RFC 2104 (HMAC) & Standard Webhooks Specification | https://datatracker.ietf.org/doc/html/rfc2104 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een webhook-endpoint is meestal publiek bereikbaar vanaf het internet. Zonder cryptografische verificatie kan iedereen vervalste events (zoals een neppe betaalbevestiging) naar jouw applicatie sturen. Met een **HMAC-SHA256 handtekening** en een **timestamp-controle** bewijs je dat het bericht echt van de afzender komt, onderweg niet is gewijzigd en niet opnieuw wordt afgespeeld.

## Werking en kernbegrippen

De verzender en ontvanger delen een geheim (`webhook_secret`). Voor elk uitgaand bericht combineert de verzender een Unix-timestamp en de **exacte ruwe HTTP-body** (bijvoorbeeld `<timestamp>.<raw_body>`) en berekent daarover een HMAC-SHA256-digest. De uitkomst gaat mee in een HTTP-header zoals `X-Webhook-Signature` samen met `X-Webhook-Timestamp`.

De ontvanger moet vier stappen in vaste volgorde uitvoeren:
1. Controleer of `X-Webhook-Timestamp` binnen het toegestane tijdvenster ligt (meestal maximaal 5 minuten oud) om replay-aanvallen te blokkeren.
2. Bereken de verwachte HMAC-SHA256 over exact dezelfde ruwe bytes van de request-body (dus vóór JSON-parsing).
3. Vergelijk de berekende handtekening met de ontvangen header via een **constant-time vergelijking** om timing-aanvallen te voorkomen.
4. Sla de unieke event-ID op voor idempotentie zodat een geldige herpoging niet dubbel wordt verwerkt.

| Beveiligingslaag | Beschermt tegen | Praktische richtlijn |
| --- | --- | --- |
| HMAC-SHA256 over ruwe body | Spoofing en payload-manipulatie | Nooit opnieuw serialiseren vanuit een JSON-object |
| Timestamp-tolerantie | Replay-aanvallen met oude requests | Maximaal 300 seconden verschil (clock skew) |
| Constant-time compare | Timing side-channel aanvallen | Gebruik `crypto.timingSafeEqual` of `hmac.compare_digest` |
| Event-ID deduplicatie | Dubbele verwerking bij retries | Unieke sleutel in database of Redis met TTL |

## Configuratie en commando's

Met `openssl` en `curl` kun je een gesigneerde webhook-aanvraag lokaal simuleren om je endpoint te testen.

```bash safe
# Testpayload en timestamp klaarzetten
SECRET="<webhook_secret>"
TIMESTAMP=$(date +%s)
PAYLOAD='{"id":"evt_9021","type":"payment.succeeded","amount":4995}'

# HMAC-SHA256 berekenen over "<timestamp>.<raw_payload>"
SIGNATURE=$(printf '%s.%s' "$TIMESTAMP" "$PAYLOAD" | openssl dgst -sha256 -hmac "$SECRET" | awk '{print $2}')

# Gesigneerde webhook versturen naar de eigen applicatie
curl -sS -i -X POST "https://hooks.example.nl/webhooks/payments" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Timestamp: ${TIMESTAMP}" \
  -H "X-Webhook-Signature: v1=${SIGNATURE}" \
  --data-raw "$PAYLOAD"
```

In een Node.js/Express-ontvanger lees je de ruwe buffer uit met `express.raw()` en verifieer je zowel tijdvenster als handtekening.

```javascript
import crypto from 'node:crypto';

export function verifyWebhook(req, secret, maxAgeSeconds = 300) {
  const ts = Number(req.header('X-Webhook-Timestamp'));
  const sigHeader = req.header('X-Webhook-Signature') || '';
  if (!Number.isFinite(ts) || Math.abs(Math.floor(Date.now() / 1000) - ts) > maxAgeSeconds) {
    return false;
  }

  const receivedHex = sigHeader.replace(/^v1=/, '');
  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(`${ts}.`)
    .update(req.body) // Buffer uit express.raw({ type: 'application/json' })
    .digest('hex');

  const a = Buffer.from(receivedHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
```

## Voorbeeld

Bij een geldige handtekening en actuele timestamp accepteert het endpoint het bericht snel met `200 OK` of `202 Accepted` zodat de verwerking asynchroon kan verlopen.

```text output
HTTP/2 202
content-type: application/json

{"status":"accepted","event_id":"evt_9021"}
```

## Veelvoorkomende fouten

- **JSON eerst parsen en daarna `JSON.stringify()` hashen**: verschillen in witruimte, sleutelvolgorde of Unicode-escaping zorgen voor een andere hash, waardoor legitieme webhooks worden afgewezen.
- **Standaard `===` vergelijking gebruiken**: gewone stringvergelijking stopt bij het eerste afwijkende teken. Gebruik altijd een constant-time functie.
- **Buffer-lengte niet controleren vóór `timingSafeEqual`**: als een aanvaller een te korte of ongeldige hex-string stuurt, gooit `crypto.timingSafeEqual` een `RangeError` (500-fout) in plaats van `401 Unauthorized`.
- **Vergeten van systeemklok-synchronisatie (NTP)**: als de servers meer dan 5 minuten uit de pas lopen, falen alle webhooks op de timestamp-controle.

## Controle achteraf

Voer drie negatieve tests uit met `curl`: één met een gewijzigd teken in de JSON-body, één met een timestamp van 10 minuten geleden en één zonder signature-header. Alle drie moeten direct met `401 Unauthorized` of `400 Bad Request` worden geweigerd zonder dat het event in de wachtrij of database terechtkomt.

---
id: appdb-api-graphql-query-depth-rate-limit
title: GraphQL API's in productie beveiligen met query depth limiting, complexity en persisted queries
category: applicaties-databases
subcategory: API en Integratie
description: Legt uit hoe je GraphQL API's beschermt tegen Denial-of-Service door diep geneste queries, query-complexiteit, introspection-uitschakeling en persisted queries.
kind: procedure
platform: GraphQL
difficulty: gevorderd
tech: [GraphQL, API Gateway, Node.js, HTTP]
tags: [graphql, query-depth, query-complexity, persisted-queries, introspection, rate-limiting, api-beveiliging, dos-bescherming]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-graphql-vs-rest-beheerperspectief, http-statuscodes-rest, rest-api-headers-auth-curl-postman, appdb-api-problem-details-rfc9457]
status: practice
errorcodes: []
source: GraphQL Foundation Security Best Practices | https://graphql.org/learn/security/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In tegenstelling tot REST heeft een GraphQL API meestal één enkel endpoint (`POST /graphql`) waar de client zelf de vorm en diepte van de query bepaalt. Zonder specifieke limieten kan één enkel HTTP-verzoek met diep geneste relaties of duizenden aliassen de volledige database en CPU platleggen. Met query depth limiting, complexity-analyse en persisted queries houd je GraphQL-endpoints beheersbaar in productie.

## Werking en kernbegrippen

Standaard HTTP rate limiting (bijvoorbeeld 100 verzoeken per minuut) is voor GraphQL onvoldoende, omdat één complexe query evenveel werk kan veroorzaken als 10.000 losse REST-aanroepen. Daarom valideer je elke inkomende GraphQL-query in de **validatiefase** voordat resolvers worden uitgevoerd.

| Maatregel | Wat het beperkt | Typische productiewaarde |
| --- | --- | --- |
| Query Depth Limiting | Maximaal aantal geneste niveaus (voorkomt cyclische queries) | 5 tot 8 niveaus |
| Query Complexity / Cost | Gewogen kosten per veld en lijstvermenigvuldiging (`first: 100`) | Max. 500 tot 1.000 kostenpunten per query |
| Alias Limiting | Aantal aliassen in één document (voorkomt batch-misbruik) | Max. 10 tot 20 aliassen |
| Introspection uitschakelen | Voorkomt dat externen het volledige schema (`__schema`) opvragen | Uitgeschakeld in productie |
| Persisted Queries (Allowlist) | Alleen vooraf geregistreerde query-hashes zijn toegestaan | Aanbevolen voor publieke frontends |

## Configuratie en commando's

Hieronder zie je een voorbeeldconfiguratie voor een GraphQL-server met dieptelimiet, complexiteitsberekening en uitgeschakelde introspection in productie.

```javascript
import depthLimit from 'graphql-depth-limit';
import { createComplexityLimitRule } from 'graphql-validation-complexity';
import { ApolloServer } from '@apollo/server';

const server = new ApolloServer({
  typeDefs,
  resolvers,
  introspection: process.env.NODE_ENV !== 'production',
  validationRules: [
    depthLimit(6),
    createComplexityLimitRule(1000, {
      scalarCost: 1,
      objectCost: 5,
      listFactor: 10
    })
  ]
});
```

Test na uitrol met `curl` of zowel introspection als een opzettelijk te diep geneste query door de server worden geblokkeerd.

```bash safe
# Test 1: Controleren of introspection in productie geblokkeerd is
curl -sS -X POST "https://api.example.nl/graphql" \
  -H "Content-Type: application/json" \
  -d '{"query":"{ __schema { types { name } } }"}' | jq

# Test 2: Diep geneste cyclische query testen (diepte > 6)
curl -sS -X POST "https://api.example.nl/graphql" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{"query":"{ user(id: \"1\") { orders { customer { orders { customer { orders { id } } } } } } }"}' | jq
```

## Voorbeeld

Wanneer de validatieregel ingrijpt, wordt de query direct afgewezen zonder dat er databasequeries worden uitgevoerd. Let op dat GraphQL-fouten vaak als HTTP `400` (validatiefout) of `200` met een `errors`-array worden geretourneerd.

```text output
{
  "errors": [
    {
      "message": "'unnamed' exceeds maximum operation depth of 6",
      "extensions": {
        "code": "GRAPHQL_VALIDATION_FAILED"
      }
    }
  ]
}
```

## Veelvoorkomende fouten

- **Alleen depth limiting gebruiken zonder alias- of complexity-limiet**: een aanvaller kan met een ondiepe query van niveau 2 toch 500 keer hetzelfde zware veld opvragen via aliassen (`a1: report ... a500: report`).
- **Batching van arrays onbegrensd toestaan**: veel GraphQL-servers accepteren een JSON-array met tientallen queries in één HTTP-request. Schakel HTTP-batching uit of beperk de maximale batchgrootte streng.
- **Standaard HTTP-timeout vergeten**: ook een geldige query kan door database-locks lang duren. Stel altijd zowel een resolver-timeout als een gateway-timeout in.
- **Vergeten van DataLoader (N+1-probleem)**: zonder batching op resolver-niveau kan een legitieme lijstquery honderden losse databasequeries afvuren.

## Controle achteraf

Controleer in de applicatielogs en APM-metrics of afgewezen queries geen databasecalls meer genereren. Verifieer daarnaast met een geautomatiseerde test in CI/CD dat introspection in productie `GRAPHQL_VALIDATION_FAILED` oplevert en dat alle legitieme frontend-queries ruim onder de ingestelde depth- en complexity-drempel blijven.

---
id: appdb-api-postman-newman-cli-tests
title: Geautomatiseerde API-rooktests draaien met Postman-collecties en Newman of Bruno CLI
category: applicaties-databases
subcategory: API en Integratie
description: Laat zien hoe je Postman- en Bruno-collecties vanaf de command-line en in CI/CD uitvoert voor snelle API-rooktests met JUnit-rapportage.
kind: procedure
platform: Linux / Docker
difficulty: beginner
tech: [Postman, Newman, Bruno CLI, CI/CD]
tags: [newman, postman, bruno-cli, api-testing, rooktests, ci-cd, junit, automatisering]
wp: [P2-K1-W3, B1-K2-W2]
related: [rest-api-headers-auth-curl-postman, http-statuscodes-rest, applicatie-openapi-swagger-specificatie-lezen, appdb-api-json-schema-contract-validatie]
status: practice
errorcodes: []
source: Postman Newman & Bruno CLI Documentation | https://learning.postman.com/docs/collections/using-newman-cli/command-line-integration-with-newman/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een deployment of configuratiewijziging wil je binnen enkele seconden zeker weten dat kritieke API-endpoints bereikbaar zijn, de juiste HTTP-statuscode teruggeven en geldige JSON-structuren leveren. Met **Newman** (de CLI-runner voor Postman-collecties) of **Bruno CLI** (voor Git-vriendelijke `.bru`-collecties) voer je deze rooktests geautomatiseerd uit vanaf de terminal of een CI/CD-pipeline.

## Werking en kernbegrippen

Een API-testcollectie bestaat uit een reeks HTTP-requests met bijbehorende assertions (testscripts) die na elke response draaien. Omgevingsafhankelijke waarden zoals `base_url` en tokens scheid je in een apart environment-bestand of geef je via CLI-variabelen mee, zodat dezelfde collectie op test-, acceptatie- en productieomgevingen werkt.

| Eigenschap | Newman (Postman) | Bruno CLI (`@usebruno/cli`) |
| --- | --- | --- |
| Bestandsformaat | Eén JSON-export (`collection.json`) | Losse tekstbestanden (`.bru`) per request in Git |
| Secrets en variabelen | `--env-var` en environment JSON | `--env` en `--env-var` |
| Rapportage in CI/CD | CLI, JSON, JUnit XML (`-r cli,junit`) | CLI, JSON, JUnit XML (`--reporter-junit`) |
| Cloud-afhankelijkheid | Vaak gekoppeld aan Postman-werkruimte | Volledig offline en Git-native |

## Configuratie en commando's

Installeer Newman lokaal of draai de tests via een tijdelijke container zodat je geen globale Node.js-pakketten op een beheerserver hoeft te installeren.

```bash safe
# Rooktest uitvoeren met Newman, environment-bestand en JUnit-rapport
npx newman run ./tests/api-smoke.postman_collection.json \
  -e ./tests/acceptatie.postman_environment.json \
  --env-var "api_token=${API_TEST_TOKEN}" \
  --timeout-request 5000 \
  --reporters cli,junit \
  --reporter-junit-export ./reports/newman-junit.xml
```

Als je team Bruno gebruikt (waarbij collecties direct in de Git-repository staan), voer je dezelfde rooktest uit met `bru run`.

```bash safe
# Bruno-collectie uitvoeren voor omgeving 'acceptatie' met JUnit-export
npx @usebruno/cli run ./bruno-collection \
  --env acceptatie \
  --env-var "api_token=${API_TEST_TOKEN}" \
  --reporter-junit ./reports/bruno-junit.xml
```

Een compact testscript binnen een Postman-request controleert statuscode, responstijd en kernvelden in de JSON-body.

```javascript
pm.test('Statuscode is 200 OK', function () {
  pm.response.to.have.status(200);
});

pm.test('Responstijd onder 500 ms', function () {
  pm.expect(pm.response.responseTime).to.be.below(500);
});

pm.test('Health-status is up', function () {
  const body = pm.response.json();
  pm.expect(body.status).to.eql('up');
});
```

## Voorbeeld

Newman toont een overzichtstabel met het aantal uitgevoerde requests, assertions en eventuele fouten. Bij een falende assertion stopt het proces met een exitcode ongelijk aan `0`, zodat de CI/CD-pipeline direct faalt.

```text output
┌─────────────────────────┬──────────────────┬──────────────────┐
│                         │         executed │           failed │
├─────────────────────────┼──────────────────┼──────────────────┤
│              iterations │                1 │                0 │
├─────────────────────────┼──────────────────┼──────────────────┤
│                requests │                6 │                0 │
├─────────────────────────┼──────────────────┼──────────────────┤
│            test-scripts │                6 │                0 │
├─────────────────────────┼──────────────────┼──────────────────┤
│              assertions │               18 │                0 │
├─────────────────────────┴──────────────────┴──────────────────┤
│ total run duration: 842ms                                     │
│ total data received: 4.12KB (approx)                          │
│ average response time: 118ms [min: 42ms, max: 215ms]          │
└───────────────────────────────────────────────────────────────┘
```

## Veelvoorkomende fouten

- **Secrets hardcoden in het environment JSON-bestand**: commit nooit echte tokens of wachtwoorden in Git. Laat secret-velden leeg in het bestand en injecteer ze tijdens runtime via `--env-var`.
- **Vergeten van `--timeout-request`**: zonder request-timeout kan een hangend endpoint de hele CI/CD-runner minutenlang blokkeren.
- **Zelf-ondertekende certificaten negeren in productie**: de vlag `--insecure` (`-k`) mag alleen op lokale testomgevingen worden gebruikt, nooit om TLS-fouten op acceptatie of productie te maskeren.
- **Schrijfacties zonder opruimstap**: rooktests die testorders aanmaken zonder een afsluitende `DELETE`-stap vervuilen de database van de testomgeving.

## Controle achteraf

Controleer dat de exitcode `0` is (`echo $?` op Linux of `$LASTEXITCODE` in PowerShell) wanneer alle assertions slagen, en test opzettelijk een falende assertion om te bevestigen dat de CI/CD-pipeline de fout daadwerkelijk opmerkt en het JUnit-rapport zichtbaar maakt.

---
id: appdb-api-json-schema-contract-validatie
title: JSON-payloads valideren tegen JSON Schema bij API-gateways en integratiekoppelingen
category: applicaties-databases
subcategory: API en Integratie
description: Legt uit hoe je JSON-berichten automatisch valideert tegen een JSON Schema (Draft 2020-12) om ongeldige payloads vroeg aan de rand van de API te blokkeren.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [JSON Schema, AJV, OpenAPI, API Gateway]
tags: [json-schema, contract-validatie, ajv, openapi, api-gateway, payload-validatie, integratie, json]
wp: [P2-K1-W3, B1-K3-W1]
related: [json-yaml-xml-basis-validatie, applicatie-openapi-swagger-specificatie-lezen, appdb-api-problem-details-rfc9457, appdb-api-hmac-webhook-signature-verificatie]
status: practice
errorcodes: []
source: JSON Schema Specification (Draft 2020-12) | https://json-schema.org/specification | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ongeldige of onverwachte JSON-payloads van externe koppelingen zijn een veelvoorkomende oorzaak van applicatiefouten en vervuilde databasegegevens. Door inkomende (en uitgaande) JSON-berichten te valideren tegen een **JSON Schema**, vang je ontbrekende velden, verkeerde datatypes en ongeldige formaten direct af voordat de businesslogica of database wordt geraakt.

## Werking en kernbegrippen

JSON Schema is een gestandaardiseerde declaratieve taal (meest recente gangbare versie: Draft 2020-12) waarmee je de structuur, datatypes, verplichte velden en waardebereiken van een JSON-document vastlegt. OpenAPI 3.1 gebruikt JSON Schema Draft 2020-12 rechtstreeks, waardoor je hetzelfde schema kunt inzetten voor documentatie, API-gatewayvalidatie en geautomatiseerde contracttests.

| Keyword | Functie | Voorbeeld |
| --- | --- | --- |
| `type` | Verplicht datatype | `"object"`, `"string"`, `"integer"`, `"array"` |
| `required` | Lijst van verplichte velden | `["orderId", "currency", "amountCents"]` |
| `additionalProperties` | Wel of geen onbekende velden toestaan | `false` voor strikte contracten |
| `minimum` / `maximum` | Numerieke onder- en bovengrens | `"minimum": 1` |
| `pattern` / `format` | Regex of standaardformaat (`date-time`, `email`, `uuid`) | `"pattern": "^[A-Z]{3}$"` |
| `enum` | Beperkte lijst toegestane waarden | `["EUR", "USD", "GBP"]` |

## Configuratie en commando's

Sla het contract op in een schema-bestand, bijvoorbeeld `order-create.schema.json`.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://schemas.example.nl/orders/create-v1.json",
  "title": "OrderCreateRequest",
  "type": "object",
  "additionalProperties": false,
  "required": ["orderId", "customerEmail", "currency", "amountCents"],
  "properties": {
    "orderId": {
      "type": "string",
      "format": "uuid"
    },
    "customerEmail": {
      "type": "string",
      "format": "email"
    },
    "currency": {
      "type": "string",
      "enum": ["EUR", "USD", "GBP"]
    },
    "amountCents": {
      "type": "integer",
      "minimum": 1,
      "maximum": 100000000
    }
  }
}
```

Met `ajv-cli` en `ajv-formats` valideer je vanaf de command-line of in CI/CD direct een voorbeeldpayload tegen dit schema.

```bash safe
# JSON-payload valideren tegen Draft 2020-12 schema inclusief formaatcontroles (uuid, email)
npx --package=ajv-cli --package=ajv-formats ajv validate \
  --spec=draft2020 \
  -c ajv-formats \
  -s ./schemas/order-create.schema.json \
  -d ./samples/order-invalid.json \
  --all-errors
```

## Voorbeeld

Wanneer een payload een negatief bedrag en een onbekend veld bevat, geeft `ajv` met `--all-errors` alle overtredingen in één keer terug.

```text output
./samples/order-invalid.json invalid
[
  {
    "instancePath": "",
    "schemaPath": "#/additionalProperties",
    "keyword": "additionalProperties",
    "params": { "additionalProperty": "discountCode" },
    "message": "must NOT have additional properties"
  },
  {
    "instancePath": "/amountCents",
    "schemaPath": "#/properties/amountCents/minimum",
    "keyword": "minimum",
    "params": { "comparison": ">=", "limit": 1 },
    "message": "must be >= 1"
  }
]
```

## Veelvoorkomende fouten

- **Vergeten dat `format` standaard alleen een annotatie is**: in Draft 2020-12 valideert `format` (zoals `email` of `uuid`) pas echt als je de format-plugin (zoals `ajv-formats`) expliciet activeert.
- **`additionalProperties: false` blind gebruiken bij uitgaande responses**: voor inkomende requests is strikte validatie nuttig, maar als een externe leverancier later een optioneel veld aan zijn response toevoegt, breekt een te strenge client-validatie onnodig.
- **Bedragen als `number` (float) definiëren**: gebruik voor geldbedragen liever `integer` in centen of een geformatteerde decimal-string om afrondingsfouten te voorkomen.
- **Geen `maxLength` of `maxItems` instellen**: zonder lengtelimieten kan een geldige string van 50 MB alsnog het geheugen van de parser overbelasten.

## Controle achteraf

Neem zowel positieve testbestanden (geldige payloads) als negatieve testbestanden (ontbrekende velden, verkeerde types, randwaarden) op in de CI/CD-pipeline. Controleer daarnaast of de API-gateway of applicatie bij een schemafout een duidelijke `400 Bad Request` of `422 Unprocessable Content` teruggeeft volgens RFC 9457.

---
id: appdb-api-soap-xml-wsdl-beheer
title: Legacy SOAP/XML-webservices testen en troubleshooten met curl, WSDL en WS-Security
category: applicaties-databases
subcategory: API en Integratie
description: Laat zien hoe je WSDL-contracten inspecteert, SOAP 1.1/1.2-berichten verstuurt met curl en veelvoorkomende namespace-, SOAPAction- en WS-Security-fouten oplost.
kind: troubleshooting
platform: SOAP / XML
difficulty: gemiddeld
tech: [SOAP, XML, WSDL, curl]
tags: [soap, xml, wsdl, ws-security, soapaction, curl, xmllint, legacy-api]
wp: [B1-K3-W1, B1-K3-W2]
related: [json-yaml-xml-basis-validatie, rest-api-headers-auth-curl-postman, http-statuscodes-rest, appdb-api-problem-details-rfc9457]
status: practice
errorcodes: []
source: W3C SOAP 1.2 & WSDL 1.1 Specifications | https://www.w3.org/TR/soap12-part1/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel ERP-, overheids- en zorgkoppelingen draaien nog steeds op **SOAP/XML-webservices**. Wanneer zo'n koppeling faalt, geeft een standaard REST-tool vaak weinig inzicht. Door de WSDL te lezen, handmatig een SOAP-envelope met `curl` te versturen en de XML-response te inspecteren, spoor je authenticatie-, namespace- en contractfouten snel op.

## Werking en kernbegrippen

Een SOAP-bericht is altijd een XML-document met een `Envelope`, een optionele `Header` (onder andere voor **WS-Security** gebruikersnaam/wachtwoord of tijdstempels) en een verplichte `Body` met de eigenlijke operatie. De **WSDL** (Web Services Description Language) beschrijft het exacte endpoint (`soap:address`), de toegestane operaties, de XML-namespaces en de verwachte `SOAPAction`-header.

| Onderdeel | SOAP 1.1 | SOAP 1.2 |
| --- | --- | --- |
| `Content-Type` header | `text/xml; charset=utf-8` | `application/soap+xml; charset=utf-8; action="..."` |
| `SOAPAction` header | Verplicht (vaak tussen aanhalingstekens) | Optioneel, verplaatst naar `action`-parameter in `Content-Type` |
| Envelope Namespace | `http://schemas.xmlsoap.org/soap/envelope/` | `http://www.w3.org/2003/05/soap-envelope` |
| Foutstructuur | `<faultcode>` en `<faultstring>` | `<soap:Code>` en `<soap:Reason>` |

## Configuratie en commando's

Haal eerst de WSDL op om het actuele endpoint en de operatienamen te controleren.

```bash safe
# WSDL ophalen en netjes geformatteerd inspecteren op operaties en endpoints
curl -sS "https://soap.example.nl/services/CustomerService?wsdl" \
  | xmllint --format - \
  | grep -E "soap:address|wsdl:operation|soapAction"
```

Maak daarna een minimaal SOAP 1.1-verzoek aan (bijvoorbeeld `request.xml`) inclusief een WS-Security `UsernameToken`-header indien vereist door de leverancier.

```xml
<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:cus="http://example.nl/customer/v1"
  xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
  <soapenv:Header>
    <wsse:Security soapenv:mustUnderstand="1">
      <wsse:UsernameToken>
        <wsse:Username>example_soap_user</wsse:Username>
        <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordText">&lt;wachtwoord&gt;</wsse:Password>
      </wsse:UsernameToken>
    </wsse:Security>
  </soapenv:Header>
  <soapenv:Body>
    <cus:GetCustomerRequest>
      <cus:CustomerNumber>104520</cus:CustomerNumber>
    </cus:GetCustomerRequest>
  </soapenv:Body>
</soapenv:Envelope>
```

Verstuur het XML-bestand met `curl` en formatteer de teruggegeven XML direct met `xmllint`.

```bash safe
# SOAP 1.1 request versturen en XML-response overzichtelijk tonen
curl -sS -i -X POST "https://soap.example.nl/services/CustomerService" \
  -H "Content-Type: text/xml; charset=utf-8" \
  -H 'SOAPAction: "http://example.nl/customer/v1/GetCustomer"' \
  --data-binary @request.xml \
  | tail -n +1
```

## Voorbeeld

Bij een fout in de aanvraag geeft een SOAP 1.1-service meestal HTTP `500 Internal Server Error` terug met daarin een gestructureerde `soap:Fault`.

```text output
HTTP/1.1 500 Internal Server Error
Content-Type: text/xml; charset=utf-8

<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
  <soapenv:Body>
    <soapenv:Fault>
      <faultcode>soapenv:Client</faultcode>
      <faultstring>Invalid SOAPAction header or unknown operation</faultstring>
      <detail>
        <errorCode>ERR-SOAP-4012</errorCode>
      </detail>
    </soapenv:Fault>
  </soapenv:Body>
</soapenv:Envelope>
```

## Veelvoorkomende fouten

- **Verkeerde `Content-Type` bij SOAP 1.1 versus 1.2**: het sturen van `text/xml` naar een SOAP 1.2-endpoint leidt tot `415 Unsupported Media Type` of een `VersionMismatch`-fault.
- **Ontbrekende aanhalingstekens rond `SOAPAction`**: sommige oudere .NET- of Java-stacks vereisen exact `SOAPAction: "urn:GetCustomer"` inclusief dubbele aanhalingstekens.
- **Namespace-mismatch**: een ontbrekende of net afwijkende trailing slash in `xmlns:cus="..."` zorgt ervoor dat de server de elementen in de `Body` niet herkent.
- **Verlopen WS-Security `Timestamp`**: als een SOAP-service `wsu:Timestamp` afdwingt, weigert de server berichten zodra de systeemklok meer dan enkele minuten afwijkt.

## Controle achteraf

Controleer of het XML-bericht vooraf welgevormd is met `xmllint --noout request.xml`. Verifieer na aanpassing dat de service HTTP `200 OK` teruggeeft zonder `<soapenv:Fault>`-element en dat de verwachte waarden uit de `Body` correct worden teruggelezen.

---
id: appdb-api-etags-conditional-requests
title: Bandbreedte en serverbelasting verlagen met HTTP Conditional Requests (If-None-Match / 304 Not Modified)
category: applicaties-databases
subcategory: API en Integratie
description: Legt uit hoe je met ETag, If-None-Match en If-Match zowel leesverkeer optimaliseert (304 Not Modified) als verloren updates voorkomt (412 Precondition Failed).
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [HTTP, REST API, ETag, Nginx]
tags: [etag, conditional-requests, if-none-match, if-match, 304-not-modified, optimistic-locking, caching, rest-api]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-http-caching-etag-cache-control, http-statuscodes-rest, rest-api-headers-auth-curl-postman, appdb-rest-api-pagination-cursor-offset]
status: practice
errorcodes: []
source: IETF RFC 9110 (HTTP Semantics - Conditional Requests) | https://datatracker.ietf.org/doc/html/rfc9110#name-conditional-requests | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Clients die regelmatig dezelfde API-resources ophalen (zoals catalogi, instellingen of statusoverzichten) verbruiken onnodig veel bandbreedte en CPU als de data niet is gewijzigd. Met **HTTP Conditional Requests** (`ETag` + `If-None-Match`) stuurt de server alleen een lege `304 Not Modified`-response wanneer de inhoud ongewijzigd is. Daarnaast voorkom je met `If-Match` dat twee clients elkaars wijzigingen ongemerkt overschrijven.

## Werking en kernbegrippen

Een **ETag** (Entity Tag) is een versie-identificatie (bijvoorbeeld een hash van de response-body of een versienummer uit de database) die de server meestuurt in de response-header `ETag`. Een sterke ETag (`"v42-9f8e"`) garandeert byte-voor-byte gelijkheid; een zwakke ETag (`W/"v42-9f8e"`) geeft semantische gelijkheid aan (handig bij compressie zoals gzip/brotli).

| Header / Status | Gebruikssituatie | Gedrag van de API-server |
| --- | --- | --- |
| `ETag: "v42"` | Server response op `GET`/`HEAD` | Identificeert de huidige representatie van de resource |
| `If-None-Match: "v42"` | Client stuurt mee bij `GET` | Ongewijzigd: `304 Not Modified` zonder body; gewijzigd: `200 OK` met nieuwe data |
| `If-Match: "v42"` | Client stuurt mee bij `PUT`/`PATCH` | Versie klopt: update uitvoeren (`200`); versie verouderd: `412 Precondition Failed` |
| `Cache-Control: private, no-cache` | Samen met `ETag` voor gevoelige API-data | Client mag cachen, maar moet elke keer eerst hervalideren met `If-None-Match` |

## Configuratie en commando's

Test eerst met `curl` of een endpoint een `ETag` teruggeeft en of hervalidatie met `If-None-Match` netjes `304 Not Modified` oplevert.

```bash safe
# Stap 1: Resource ophalen en ETag-header uit de response lezen
ETAG=$(curl -sS -D - -o /dev/null "https://api.example.nl/v1/products/42" \
  -H "Accept: application/json" | awk -F': ' 'tolower($1)=="etag"{print $2}' | tr -d '\r')
echo "Ontvangen ETag: $ETAG"

# Stap 2: Conditional GET uitvoeren met If-None-Match
curl -sS -i "https://api.example.nl/v1/products/42" \
  -H "Accept: application/json" \
  -H "If-None-Match: ${ETAG}"

# Stap 3: Optimistic locking bij een PATCH-update met If-Match
curl -sS -i -X PATCH "https://api.example.nl/v1/products/42" \
  -H "Content-Type: application/json" \
  -H "If-Match: ${ETAG}" \
  -d '{"priceCents":1995}'
```

Wanneer een reverse proxy zoals Nginx gzip-compressie toepast op een backend-response met een sterke ETag, zet Nginx deze automatisch om naar een zwakke ETag (`W/"..."`). Controleer dat de proxy `ETag`-headers doorlaat en niet stript.

```ini change
# Fragment in Nginx server/location block voor API-proxy
location /v1/ {
    proxy_pass http://api_backend;
    proxy_set_header If-None-Match $http_if_none_match;
    proxy_set_header If-Match $http_if_match;
    etag on;
}
```

## Voorbeeld

Bij een ongewijzigde resource geeft de tweede aanvraag `304 Not Modified` met 0 bytes aan response-body.

```text output
Ontvangen ETag: "prod-42-v7"
HTTP/2 304
etag: "prod-42-v7"
cache-control: private, max-age=0, must-revalidate
date: Wed, 09 Dec 2026 14:22:10 GMT
```

## Veelvoorkomende fouten

- **Aanhalingstekens vergeten rond de ETag-waarde**: volgens RFC 9110 moet een ETag altijd tussen dubbele aanhalingstekens staan (`"abc123"`). Zonder quotes negeren veel proxies en HTTP-clients de header.
- **Zwakke ETag gebruiken bij `If-Match`**: voor schrijfacties (`PUT`/`PATCH`) eist RFC 9110 een sterke vergelijking; een zwakke ETag (`W/"..."`) matcht daar niet en veroorzaakt onterecht `412 Precondition Failed`.
- **Vergeten van `Vary: Accept-Encoding` of `Vary: Authorization`**: als de response verschilt per compressie of gebruiker, moeten de ETag en `Vary`-header dit weerspiegelen.
- **Database-query toch volledig uitvoeren voor de ETag**: als je de ETag baseert op een lichte `version`- of `updated_at`-kolom in plaats van de complete JSON-serialisatie, bespaar je naast bandbreedte ook veel backend-CPU.

## Controle achteraf

Meet het verschil in `size_download` met `curl -w "status=%{http_code} bytes=%{size_download}\n" -o /dev/null` tussen het eerste verzoek (`200`) en het tweede verzoek met `If-None-Match` (`304`, `bytes=0`). Test daarnaast een `PATCH` met een verouderde `If-Match`-waarde om te bevestigen dat de API `412 Precondition Failed` teruggeeft.

---
id: appdb-api-problem-details-rfc9457
title: Gestandaardiseerde foutmeldingen in REST API's volgens RFC 9457 (Problem Details for HTTP APIs)
category: applicaties-databases
subcategory: API en Integratie
description: Beschrijft hoe je consistente, machine-leesbare API-foutmeldingen implementeert met application/problem+json volgens RFC 9457 (opvolger van RFC 7807).
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [REST API, HTTP, RFC 9457, JSON]
tags: [rfc9457, rfc7807, problem-details, api-foutmeldingen, rest-api, json, http-statuscodes, foutafhandeling]
wp: [P2-K1-W3, B1-K3-W1]
related: [http-statuscodes-rest, applicatie-openapi-swagger-specificatie-lezen, appdb-api-json-schema-contract-validatie, applicatie-api-versiebeheer-deprecatie-beheer]
status: practice
errorcodes: []
source: IETF RFC 9457 (Problem Details for HTTP APIs) | https://datatracker.ietf.org/doc/html/rfc9457 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder vaste afspraak bedenkt elk ontwikkelteam zijn eigen JSON-structuur voor foutmeldingen (`{"error": "..."}`, `{"message": "..."}` of platte tekst). Dat maakt foutafhandeling voor API-afnemers en monitoring lastig. Met **RFC 9457** (de geactualiseerde opvolger van RFC 7807) lever je gestandaardiseerde, machine-leesbare foutmeldingen via het media-type `application/problem+json`.

## Werking en kernbegrippen

Een Problem Details-object gebruikt vijf standaardvelden en staat eigen uitbreidingsvelden (zoals `errors` voor veldvalidatie of `traceId` voor logcorrelatie) toe. De HTTP-header `Content-Type` wordt daarbij altijd ingesteld op `application/problem+json`.

| Veld | Type | Betekenis volgens RFC 9457 |
| --- | --- | --- |
| `type` | URI-string | Unieke identificatie van het fouttype (standaard `about:blank` als alleen de HTTP-status volstaat) |
| `title` | string | Korte, menselijk leesbare samenvatting die gelijk blijft voor hetzelfde `type` |
| `status` | integer | De HTTP-statuscode die ook in de HTTP-response staat (bijv. `422` of `404`) |
| `detail` | string | Specifieke uitleg over dit concrete voorval van de fout |
| `instance` | URI-string | Unieke verwijzing naar dit specifieke foutvoorval of pad (bijv. `/v1/orders/9841`) |

## Configuratie en commando's

In een OpenAPI 3.1-specificatie definieer je een herbruikbaar `ProblemDetails`-schema dat op alle `4xx`- en `5xx`-responses wordt aangesloten.

```yaml
components:
  schemas:
    ProblemDetails:
      type: object
      required: [type, title, status]
      properties:
        type:
          type: string
          format: uri
        title:
          type: string
        status:
          type: integer
        detail:
          type: string
        instance:
          type: string
        traceId:
          type: string
        errors:
          type: array
          items:
            type: object
            required: [pointer, detail]
            properties:
              pointer:
                type: string
              detail:
                type: string
```

Controleer met `curl` of een ongeldige API-aanvraag daadwerkelijk het juiste media-type `application/problem+json` en een geldige RFC 9457-structuur teruggeeft.

```bash safe
# Ongeldige payload sturen om de RFC 9457 foutresponse te verifiëren
curl -sS -i -X POST "https://api.example.nl/v1/orders" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"currency":"INVALID","amountCents":-50}'
```

## Voorbeeld

Een goed ingerichte API geeft bij validatiefouten `422 Unprocessable Content` terug met `Content-Type: application/problem+json`, een duidelijke `traceId` en per veld een JSON Pointer (`pointer`).

```text output
HTTP/2 422
content-type: application/problem+json

{
  "type": "https://api.example.nl/problems/validation-error",
  "title": "Uw verzoek bevat ongeldige velden",
  "status": 422,
  "detail": "Twee velden voldoen niet aan het invoerschema.",
  "instance": "/v1/orders",
  "traceId": "0193a8f2-7c1b-7d4e-9a21-6b4e8f12c901",
  "errors": [
    {
      "pointer": "/currency",
      "detail": "Waarde moet een van EUR, USD of GBP zijn."
    },
    {
      "pointer": "/amountCents",
      "detail": "Bedrag moet groter zijn dan 0."
    }
  ]
}
```

## Veelvoorkomende fouten

- **Interne stacktraces of SQL-fouten in `detail` tonen**: dit lekt gevoelige infrastructuurinformatie naar externen. Geef bij `500 Internal Server Error` een algemene melding en log de technische oorzaak server-side gekoppeld aan `traceId`.
- **`Content-Type: application/json` in plaats van `application/problem+json`**: clients die expliciet op het RFC 9457 media-type controleren herkennen de foutresponse anders niet als Problem Details.
- **Verschillende statuscode in header en JSON-body**: het veld `status` in het JSON-object moet altijd exact overeenkomen met de daadwerkelijke HTTP-statuscode van de response.
- **Dynamische tekst in `title` plaatsen**: `title` hoort per `type` vast te blijven zodat logging en monitoring fouten per categorie kunnen groeperen; zet variabele details altijd in `detail`.

## Controle achteraf

Test ten minste vier foutscenario's (`400`/`422` validatiefout, `401` ontbrekend token, `404` onbekende resource en `405` niet-toegestane HTTP-methode) en controleer met `curl` dat elk antwoord de header `content-type: application/problem+json` en de verplichte velden `type`, `title` en `status` bevat.
