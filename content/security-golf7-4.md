---
id: security-dnssec-werking-keten-van-vertrouwen
title: Werking van DNSSEC en de keten van vertrouwen
category: security
subcategory: Cryptografie en certificaten
description: Legt uit hoe DNSSEC met cryptografische handtekeningen en een keten van vertrouwen DNS-spoofing en cache poisoning voorkomt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, DNSSEC, DNS, PKI]
tags: [dnssec, dns, chain of trust, keten van vertrouwen, rrsig, dnskey, ds-record, nsec, nsec3, ksk, zsk, cache poisoning, dig]
wp: [P2-K2-W1, B1-K2-W2]
related: [pki-certificaten-uitleg, tls-certificaten-openssl, security-certificate-transparency-logs-monitoren]
status: general
errorcodes: []
source: OWASP, IETF en NCSC-NL beveiligingsdocumentatie | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe DNSSEC (Domain Name System Security Extensions) DNS-antwoorden cryptografisch ondertekent en hoe een validerende resolver stap voor stap controleert of een domeinnaam echt bij het opgegeven IP-adres hoort.

## Waarom DNSSEC nodig is

Standaard DNS verstuurt antwoorden zonder authenticiteitscontrole. Een aanvaller op het netwerk kan antwoorden vervalsen (DNS-spoofing) of een cache vergiftigen (cache poisoning), waardoor gebruikers ongemerkt op een valse server belanden.

DNSSEC lost dit op met asymmetrische cryptografie. De zonebeheerder ondertekent DNS-records met een privésleutel en publiceert de bijbehorende publieke sleutel in de DNS-zone. Belangrijk om te onthouden: DNSSEC biedt **integriteit** en **authenticiteit**, maar **geen vertrouwelijkheid** (voor versleuteling van DNS-verkeer gebruik je DoT of DoH).

## Belangrijkste DNSSEC-records

| Recordtype | Functie in DNSSEC | Praktische betekenis |
| :--- | :--- | :--- |
| `DNSKEY` | Publieke sleutel van de zone | Bevat de KSK (Key Signing Key) en ZSK (Zone Signing Key) |
| `RRSIG` | Digitale handtekening bij een recordset | Bewijst dat een record (zoals `A` of `MX`) niet is aangepast |
| `DS` | Delegation Signer (hash van de KSK) | Staat in de bovenliggende zone en koppelt kindzone aan ouderzone |
| `NSEC` / `NSEC3` | Bewijs van niet-bestaan | Toont cryptografisch aan dat een opgevraagd subdomein niet bestaat |

## Hoe de keten van vertrouwen werkt

Een validerende resolver begint altijd bij het **Trust Anchor** van de DNS-rootzone (`.`), dat vooraf betrouwbaar is ingesteld. Vanaf daar loopt de controle omlaag langs elke laag in de hiërarchie:

1. De resolver vraagt het `DS`-record voor `.nl` op bij de rootzone en verifieert de `RRSIG` met de root-`DNSKEY`.
2. De resolver haalt de `DNSKEY` van `.nl` op en controleert of de hash van die KSK overeenkomt met het `DS`-record uit stap 1.
3. De resolver vraagt het `DS`-record voor `voorbeeld.nl` op bij `.nl` en controleert opnieuw de handtekening.
4. Met de gevalideerde ZSK van `voorbeeld.nl` controleert de resolver de `RRSIG` van het `A`- of `AAAA`-record.
5. Alleen als elke schakel klopt, zet de resolver de vlag `ad` (Authenticated Data) in het antwoord. Bij een ongeldige handtekening geeft de resolver `SERVFAIL` terug.

***

## Praktijkcontrole met dig

Met `dig` controleer je veilig vanaf de command-line of een domein correct is gesigneerd en gevalideerd wordt:

```bash safe
# Controleer of de validerende resolver de ad-vlag teruggeeft
dig +dnssec +multi voorbeeld.nl A

# Volg de volledige keten van vertrouwen vanaf de rootzone
dig +trace +dnssec voorbeeld.nl A

# Inspecteer de gepubliceerde DNSKEY- en DS-records
dig +short voorbeeld.nl DNSKEY
dig +short voorbeeld.nl DS
```

## Voorbeeld

Een geslaagde DNSSEC-query toont de `ad`-vlag in de header en een bijbehorend `RRSIG`-record in het antwoord:

```text output
;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 41820
;; flags: qr rd ra ad; QUERY: 1, ANSWER: 2, AUTHORITY: 0, ADDITIONAL: 1

;; ANSWER SECTION:
voorbeeld.nl.           3600    IN      A       198.51.100.10
voorbeeld.nl.           3600    IN      RRSIG   A 13 2 3600 (
                                20261220000000 20261201000000 54321 voorbeeld.nl.
                                A7fK9xL2mQp8vR1tY4wZ... )
```

Zie je `status: SERVFAIL` terwijl het domein met `+cd` (Checking Disabled) wel antwoordt, dan is er vrijwel altijd sprake van een kapotte DNSSEC-configuratie in plaats van een uitgevallen webserver.

## Veelvoorkomende fouten

- **Verouderd DS-record bij de registrar:** Na een sleutelwissel (key rollover) of verhuizing naar een andere DNS-provider blijft het oude `DS`-record in de bovenliggende zone staan, waardoor resolvers het domein blokkeren met `SERVFAIL`.
- **Verlopen RRSIG-handtekeningen:** Elke `RRSIG` heeft een geldigheidsperiode. Als automatische her-ondertekening faalt, worden antwoorden ongeldig.
- **DNSSEC verwarren met versleuteling:** DNSSEC verbergt niet welke domeinen een gebruiker opvraagt; gebruik aanvullend DNS-over-TLS (DoT) of DNS-over-HTTPS (DoH) voor privacy.
- **Ontbrekende tijdssynchronisatie:** Als de systeemklok van een resolver of signer sterk afwijkt, lijken geldige `RRSIG`-tijdstempels verlopen of in de toekomst te liggen.

## Controle achteraf

- Controleer of `dig +dnssec domein.nl A` zowel `status: NOERROR` als de `ad`-vlag in de header teruggeeft.
- Verifieer dat het `DS`-record bij de registrar overeenkomt met de actieve KSK (Key Tag en algoritme, bij voorkeur ECDSA P-256 / algoritme 13).
- Test een niet-bestaand subdomein om te zien of `NSEC` of `NSEC3` correct wordt meegeleverd.
- Bevestig dat de lokale DNS-resolver (zoals Unbound of BIND) DNSSEC-validatie actief heeft ingeschakeld.
---
id: security-certificate-transparency-logs-monitoren
title: Certificate Transparency-logs monitoren op ongewenste certificaten
category: security
subcategory: Cryptografie en certificaten
description: Beschrijft hoe Certificate Transparency werkt en hoe je CT-logs monitort om foutief of malafide uitgegeven TLS-certificaten tijdig op te sporen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, PKI, TLS, Certificate Transparency]
tags: [certificate transparency, ct-logs, sct, tls, ssl, x509, certificaten, monitoring, crt.sh, ca, domeinbeveiliging, phishing]
wp: [P2-K2-W1, B1-K2-W2]
related: [pki-certificaten-uitleg, tls-certificaten-openssl, security-dnssec-werking-keten-van-vertrouwen, security-geheimen-rotatie-procedure-zonder-downtime]
status: general
errorcodes: []
source: OWASP, IETF en NCSC-NL beveiligingsdocumentatie | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ongeautoriseerde, foutief uitgegeven of onverwachte TLS-certificaten voor organisatiedomeinen snel ontdekken door openbare Certificate Transparency-logs (CT-logs) systematisch te controleren en te monitoren.

## Hoe Certificate Transparency werkt

Elke publiek vertrouwde Certificate Authority (CA) kan technisch gezien een TLS-certificaat uitgeven voor elk domein. Om misbruik of fouten zichtbaar te maken, verplichten moderne browsers dat elk publiek TLS-certificaat wordt opgenomen in meerdere openbare, alleen-toevoegbare (append-only) CT-logs.

Wanneer een CA een certificaat of precertificaat aanmeldt bij een CT-log, geeft de logserver een cryptografisch bewijs terug: een **SCT** (Signed Certificate Timestamp). Zonder geldige SCT's weigeren browsers de TLS-verbinding. Omdat de logs openbaar en doorzoekbaar zijn, kan elke beheerder direct zien welk certificaat voor zijn domein is uitgegeven.

## Onderdelen van CT-monitoring

| Onderdeel | Beschrijving | Waarom belangrijk voor beheer |
| :--- | :--- | :--- |
| CT-logserver | Openbare Merkle-tree database met alleen toevoegingen | Niemand kan een uitgegeven certificaat achteraf stilletjes wissen |
| SCT | Cryptografisch ontvangstbewijs in certificaat of TLS-handshake | Verplicht voor browservertrouwen in publieke certificaten |
| CT-monitor | Dienst of script dat nieuwe entries voor jouw domein signaleert | Waarschuwt bij schaduw-IT, verkeerde CA of mogelijke kaping |
| CAA-record | DNS-record dat bepaalt welke CA certificaten mag uitgeven | Verkleint de kans op ongewenste uitgifte vooraf |

## Stappenplan voor CT-monitoring

1. **Inventariseer alle organisatiedomeinen:** Verzamel hoofddomeinen, aliassen en verdedigingsdomeinen (ook domeinen zonder actieve website).
2. **Controleer historische uitgiften:** Vraag via een CT-zoekdienst (zoals `crt.sh`) alle bekende certificaten voor het domein op en vergelijk die met de eigen CMDB.
3. **Stel automatische meldingen in:** Configureer een CT-monitoringdienst of periodieke controle die een melding stuurt naar het security- of beheerteam zodra een nieuw certificaat verschijnt.
4. **Combineer met DNS CAA-records:** Beperk in DNS welke CA's certificaten mogen uitgeven en stel een `iodef`-meldadres in.
5. **Leg een opvolgprocedure vast:** Bepaal vooraf wie een onbekend certificaat onderzoekt en wanneer een intrekking (revocation) bij de CA wordt aangevraagd.

***

## Praktijkcommando's om SCT's en CT-vermeldingen te inspecteren

```bash safe
# Controleer of een live server SCT-extensies meelevert in het TLS-certificaat
openssl s_client -connect voorbeeld.nl:443 -servername voorbeeld.nl < /dev/null 2>/dev/null \
  | openssl x509 -noout -text | grep -A 8 "CT Precertificate SCTs"

# Controleer het DNS CAA-record van een domein
dig +short voorbeeld.nl CAA

# Vraag recente CT-entries op via de openbare JSON-weergave van crt.sh
curl -s "https://crt.sh/?q=%25.voorbeeld.nl&output=json" | head -c 500
```

## Voorbeeld

Uitvoer van een lokale controle op SCT-informatie en CAA-beleid voor een productiedomein:

```text output
CT Precertificate SCTs:
    Signed Certificate Timestamp:
        Version   : v1 (0x0)
        Log ID    : 4E:75:A3:27:5C:9A:10:C3:38:5B:6C:D4:DF:3F:52:EB...
        Timestamp : Dec  2 08:14:22.410 2026 GMT
        Signature : ecdsa-with-SHA256

CAA records voor voorbeeld.nl:
0 issue "letsencrypt.org"
0 issuewild ";"
0 iodef "mailto:security@voorbeeld.nl"
```

Zie je in een CT-melding plots een wildcardcertificaat van een onbekende CA terwijl `issuewild ";"` actief is en niemand een aanvraag heeft gedaan, start dan direct een incidentonderzoek.

## Veelvoorkomende fouten

- **Alleen het hoofddomein monitoren:** Aanvallers of interne teams vragen vaak certificaten aan voor vergeten subdomeinen; monitor altijd met subdomein-dekking (`%.domein.nl`).
- **Interne hostnamen in publieke certificaten:** Alles wat bij een publieke CA wordt aangevraagd belandt permanent in CT-logs. Gebruik geen interne servernamen zoals `dc01-intern.voorbeeld.nl` in publieke certificaten.
- **Alert-moeheid door korte looptijden:** Geautomatiseerde vernieuwingen (zoals ACME elke 60 dagen) veroorzaken veel meldingen. Filter bekende geautoriseerde CA's en automatische vernieuwingen naar een lagere prioriteit, maar blijf onbekende CA's en nieuwe subdomeinen hoog prioriteren.
- **Geen actieplan bij een onbekende hit:** Een melding zonder eigenaar blijft liggen. Koppel alerts aan een duidelijke ticket- of incidentroute.

## Controle achteraf

- Bevestig dat alle actieve publieke domeinen zijn opgenomen in de CT-monitoringlijst.
- Controleer of een testvernieuwing daadwerkelijk een melding genereert bij het juiste teamkanaal.
- Verifieer met `dig domein.nl CAA` dat alleen goedgekeurde CA's certificaten mogen uitgeven.
- Controleer of in de laatste 30 dagen geen onbekende certificaten of schaduw-subdomeinen zijn verschenen.
---
id: security-api-beveiliging-keys-scopes-rate-limits
title: API-beveiliging met API-keys, scopes en rate limits
category: security
subcategory: Applicatiebeveiliging
description: Geeft een praktisch overzicht voor het beveiligen van REST-API's met beheerde sleutels, minimale scopes, authenticatieheaders en rate limiting.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, API, HTTP, OAuth2]
tags: [api, api-beveiliging, api-key, scopes, rate limiting, throttling, least privilege, oauth2, bearer token, owasp api, http 429]
wp: [P2-K2-W1, B1-K2-W2]
related: [owasp-top-10-basis-beheer, security-geheimen-rotatie-procedure-zonder-downtime, tls-certificaten-openssl, powershell-secrets-credentials]
status: general
errorcodes: []
source: OWASP, IETF en NCSC-NL beveiligingsdocumentatie | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een praktisch referentiekader bieden om API-toegang veilig in te richten met onderscheid tussen identificatie en autorisatie, strikte scopes volgens het least-privilege-principe en effectieve rate limits tegen misbruik.

## Bouwstenen van API-beveiliging

Een losse API-key is op zichzelf geen volledige beveiligingsoplossing. Volgens de OWASP API Security Top 10 ontstaan datalekken vaak door te ruime rechten, slecht beheerde sleutels of ontbrekende limieten op aanvragen. Combineer daarom altijd transportversleuteling (TLS), authenticatie, autorisatie per scope en verkeersbegrenzing.

| Mechanisme | Doel | Beste praktijk |
| :--- | :--- | :--- |
| API-key | Identificeren van een applicatie of client | Verstuur via HTTP-header, nooit in de URL-query |
| OAuth2 / Bearer token | Tijdelijke, verifieerbare autorisatie per gebruiker of service | Korte geldigheidsduur (bijvoorbeeld 15-60 minuten) met refresh-mechanisme |
| Scopes | Beperken welke acties en bronnen zijn toegestaan | Splits lezen en schrijven (bijvoorbeeld `orders:read` vs `orders:write`) |
| Rate limiting | Voorkomen van brute-force, scraping en overbelasting | Limieten per sleutel, per IP en per gevoelig endpoint met HTTP `429` |
| Object-level checks | Voorkomen van IDOR/BOLA (toegang tot andermans data) | Controleer server-side of de aanvrager eigenaar is van het opgevraagde ID |

## Ontwerpchecklist voor veilige API-keys en scopes

```text safe
1. Transport: sta uitsluitend HTTPS (TLS 1.2+) toe en weiger onversleuteld HTTP.
2. Headergebruik: gebruik Authorization: Bearer of een specifieke header zoals X-API-Key.
3. Opslag aan serverzijde: sla API-keys gehasht op (net als wachtwoorden), nooit in platte tekst.
4. Scopes: wijs per integratie alleen de strikt noodzakelijke scopes toe; vermijd wildcard-rechten (*).
5. Vervaldatum: geef elke sleutel een eigenaar, aanmaakdatum en geplande verval- of rotatiedatum.
6. Foutmeldingen: geef generieke 401/403-fouten terug zonder interne stacktraces of geldige sleutelhints.
```

***

## Rate limiting testen en headers controleren

Met `curl` controleer je veilig of een endpoint authenticatie afdwingt, juiste statuscodes teruggeeft en rate-limit-headers publiceert:

```bash safe
# Test een aanroep zonder geldige authenticatie (verwacht: HTTP 401)
curl -i -s https://api.voorbeeld.nl/v1/klanten

# Test een geautoriseerde aanroep met token in de Authorization-header
curl -i -s -H "Authorization: Bearer VERVANG_DOOR_TESTTOKEN" \
  https://api.voorbeeld.nl/v1/klanten?limit=5

# Controleer of rate-limit-headers worden teruggestuurd (alleen headers ophalen)
curl -sI -H "Authorization: Bearer VERVANG_DOOR_TESTTOKEN" \
  https://api.voorbeeld.nl/v1/klanten | grep -iE "http/|ratelimit|retry-after"
```

## Voorbeeld

Wanneer een client de ingestelde limiet overschrijdt, weigert de API-gateway het verzoek netjes met HTTP `429 Too Many Requests` en duidelijke headers:

```text output
HTTP/2 429 Too Many Requests
content-type: application/problem+json
x-ratelimit-limit: 100
x-ratelimit-remaining: 0
x-ratelimit-reset: 1796592060
retry-after: 42

{
  "title": "Rate limit exceeded",
  "status": 429,
  "detail": "Maximaal 100 aanvragen per minuut per API-client toegestaan."
}
```

## Veelvoorkomende fouten

- **API-keys in de URL plaatsen:** Een parameter zoals `?api_key=geheim` komt terecht in proxy-logs, webserverlogs, browsergeschiedenis en Referer-headers.
- **Één gedeelde master-key voor alle koppelingen:** Als één integratie lekt, moet je alle koppelingen tegelijk aanpassen en weet je uit de logs niet welke client het probleem veroorzaakte.
- **Alleen op IP-adres rate-limiten:** Gebruikers achter bedrijfs-NAT of een proxy delen één publiek IP-adres. Combineer IP-limieten daarom met limieten per API-key of account.
- **Scopes alleen op de frontend afdwingen:** Een knop verbergen in de UI biedt geen beveiliging; de API-server moet bij elke aanroep zelf de scope en eigendomsrechten (BOLA-check) verifiëren.
- **Geheimen meenemen in Git-repositories:** Hardcoded sleutels in broncode worden vaak binnen minuten na een push geautomatiseerd gevonden en misbruikt.

## Controle achteraf

- Controleer of aanvragen zonder sleutel of met ongeldige sleutel consequent HTTP `401 Unauthorized` teruggeven.
- Test met een sleutel met alleen leesrechten (`read`-scope) of een `POST`/`DELETE`-verzoek wordt geweigerd met HTTP `403 Forbidden`.
- Verifieer dat bij overschrijding van de drempelwaarde HTTP `429` en een `Retry-After`-header worden teruggegeven.
- Controleer in de applicatielogs dat volledige API-keys en Bearer-tokens nergens in platte tekst worden gelogd.
---
id: security-geheimen-rotatie-procedure-zonder-downtime
title: Geheimen roteren zonder downtime met het dual-secret patroon
category: security
subcategory: Applicatiebeveiliging
description: Stapsgewijze procedure om API-sleutels, databasewachtwoorden en tokens veilig te roteren zonder actieve applicaties of gebruikers te onderbreken.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, Secrets Management, API, DevOps]
tags: [secret rotation, geheimen roteren, credentials, zero downtime, dual-secret, api-key, wachtwoordrotatie, key vault, audit, incident response]
wp: [P2-K2-W1, B1-K2-W2, B1-K1-W2]
related: [powershell-secrets-credentials, security-api-beveiliging-keys-scopes-rate-limits, owasp-top-10-basis-beheer, security-certificate-transparency-logs-monitoren]
status: general
errorcodes: []
source: OWASP, IETF en NCSC-NL beveiligingsdocumentatie | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

API-sleutels, serviceaccount-wachtwoorden en ondertekeningssleutels periodiek of na een beveiligingsincident vervangen zonder dat lopende applicaties, achtergrondtaken of gebruikerssessies uitvallen.

## Het dual-secret patroon

Als je een geheim direct overschrijft op de server terwijl clients het oude geheim nog gebruiken, ontstaan onmiddellijk authenticatiefouten en downtime. De veilige oplossing is het **dual-secret patroon** (ook wel *expand-and-contract* genoemd): gedurende een korte overgangsperiode zijn zowel het oude geheim (versie A) als het nieuwe geheim (versie B) geldig.

| Fase | Actieve geheimen op doelservice | Actie door beheerder | Risico bij fout |
| :--- | :--- | :--- | :--- |
| 1. Voorbereiden | Alleen versie A | Inventariseer alle afnemers en controleer logging | Vergeten afnemer valt later uit |
| 2. Toevoegen (Expand) | Versie A en versie B | Maak versie B aan in doelservice en secret manager | Geen impact op productie |
| 3. Uitrollen | Versie A en versie B | Werk applicaties en configs gefaseerd bij naar versie B | Terugrollen naar A blijft mogelijk |
| 4. Verifiëren | Versie A en versie B | Monitor logs tot gebruik van versie A gelijk is aan nul | Achtergebleven script wordt tijdig gezien |
| 5. Intrekken (Contract) | Alleen versie B | Deactiveer en verwijder versie A definitief | Oude sleutel is niet meer bruikbaar |

## Stapsgewijze rotatieprocedure

1. **Bepaal de scope en eigenaar:** Controleer in de secret manager (zoals Azure Key Vault, HashiCorp Vault of AWS Secrets Manager) welke applicaties, CI/CD-pipelines en geplande taken het geheim gebruiken.
2. **Genereer het nieuwe geheim met voldoende entropie:** Gebruik een cryptografisch veilige generator (minimaal 256 bits willekeur voor API-sleutels of tokens).
3. **Activeer het tweede slot (versie B):** Voeg het nieuwe geheim toe naast het bestaande geheim zonder versie A te verwijderen. Bij een database kun je hiervoor twee afwisselende serviceaccounts gebruiken (`app_user_a` en `app_user_b`).
4. **Rol versie B uit naar afnemers:** Sla versie B op in de secret manager, herlaad configuraties of herstart instanties rollend (rolling restart) zodat actieve verzoeken netjes worden afgehandeld.
5. **Observeer het verkeer:** Controleer in authenticatielogs en metrics of alle clients daadwerkelijk met versie B (via sleutel-ID of gebruikersnaam) authenticeren.
6. **Trek versie A in:** Schakel versie A eerst uit (disable) en wacht een korte observatieperiode voordat je hem definitief verwijdert. Bij een vermoed lek trek je versie A direct in zodra de uitrol klaar is.

***

## Praktische hulpmiddelen en checklist

```bash safe
# Genereer lokaal een cryptografisch sterke sleutel van 32 bytes (256 bits) in hex
openssl rand -hex 32

# Alternatief in base64url-compatibele vorm zonder lastige tekens
openssl rand -base64 32 | tr '+/' '-_' | tr -d '='
```

```text safe
Checklist vóór het intrekken van het oude geheim (versie A):
- Alle productie-instanties herladen en gezond (healthcheck 200 OK)
- Cronjobs, batchtaken en CI/CD-runners gecontroleerd op opgeslagen kopieën
- Geen enkel 401/403-piekpatroon in applicatie- en gatewaylogs
- Laatste waargenomen gebruik van versie A is ouder dan de maximale cache-TTL
- Rotatiedatum en volgende geplande rotatie vastgelegd in het beheerlogboek
```

## Voorbeeld

Auditlog tijdens de overgang van sleutelversie `key_2026_10` naar `key_2026_12` zonder onderbreking van aanvragen:

```text output
2026-12-06T10:00:05Z  INFO  secret_rotate  status=dual_active  active_ids=[key_2026_10, key_2026_12]
2026-12-06T10:04:12Z  INFO  api_gateway    rolling_reload=node-1  using_id=key_2026_12  http_errors=0
2026-12-06T10:06:30Z  INFO  api_gateway    rolling_reload=node-2  using_id=key_2026_12  http_errors=0
2026-12-06T10:25:00Z  INFO  auth_metrics   window=15m  hits_old=0  hits_new=18420
2026-12-06T10:26:10Z  INFO  secret_rotate  action=revoke  revoked_id=key_2026_10  downtime_sec=0
```

## Veelvoorkomende fouten

- **Geheimen overschrijven zonder overlap:** Leidt vrijwel gegarandeerd tot korte of langere uitval omdat applicaties en caches niet exact op dezelfde milliseconde verversen.
- **Vergeten achtergrondtaken en CI/CD-variabelen:** Webservers werken na een test, maar een nachtelijke back-up of deploy-pipeline faalt uren later omdat daar nog een losse kopie staat.
- **Oude geheimen laten staan voor de zekerheid:** Als de overgangsperiode niet wordt afgesloten, blijft het oude geheim actief en heeft de rotatie weinig beveiligingswaarde gehad.
- **Geheimen delen via e-mail of chat tijdens de overdracht:** Gebruik altijd een centrale secret manager met toegangsbeheer en auditlogging.

## Controle achteraf

- Verifieer dat een testaanroep met het ingetrokken geheim (versie A) direct faalt met een authenticatiefout.
- Controleer de foutpercentages en healthchecks van alle gekoppelde services minstens 15 minuten na intrekking.
- Bevestig dat de automatische of geplande vervolgrotatie in de agenda of secret manager staat ingesteld.
- Controleer dat tijdelijke bestanden of terminalgeschiedenis geen gegenereerde geheimen in platte tekst bevatten.
---
id: security-beveiligingsbewustzijn-phishingsimulatie-ethiek
title: Beveiligingsbewustzijn en ethische kaders voor phishingsimulaties
category: security
subcategory: Governance en awareness
description: Behandelt hoe organisaties security awareness en phishingsimulaties effectief, proportioneel en ethisch inzetten zonder een schuldencultuur te creëren.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, Governance, Awareness, Phishing]
tags: [security awareness, beveiligingsbewustzijn, phishingsimulatie, phishing, social engineering, ethiek, privacy, avg, gdpr, blameless culture, meldgedrag]
wp: [B1-K1-W2, P2-K2-W1]
related: [phishingincident-procedure, owasp-top-10-basis-beheer, security-certificate-transparency-logs-monitoren]
status: general
errorcodes: []
source: OWASP, IETF en NCSC-NL beveiligingsdocumentatie | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe een organisatie beveiligingsbewustzijn (security awareness) en phishingsimulaties verantwoord opzet, welke ethische en privacyregels (AVG) gelden, en waarom het versterken van meldgedrag belangrijker is dan medewerkers "betrappen".

## Waarom ethiek essentieel is bij phishingsimulaties

Phishingsimulaties kunnen helpen om gebruikers te trainen in het herkennen en melden van verdachte berichten. Toch waarschuwt onder andere het NCSC-NL dat slecht ontworpen simulaties averechts werken. Als medewerkers zich misleid, beschaamd of bestraft voelen, durven ze bij een echte phishingaanval minder snel aan de bel te trekken — terwijl snelle melding door een medewerker vaak de schade beperkt.

Een effectief awarenessprogramma ziet medewerkers niet als de zwakste schakel, maar als een waardevolle detectielaag naast technische maatregelen (zoals MFA, SPF/DKIM/DMARC en e-mailfiltering).

## Vergelijking van schadelijke en ethische keuzes

| Aspect | Onethische of schadelijke aanpak | Ethische en effectieve aanpak |
| :--- | :--- | :--- |
| Onderwerp van simulatie | Emotioneel beladen thema's (ontslag, ziekte, salarisbonus, familienood) | Realistische zakelijke scenario's (factuur, gedeeld document, wachtwoordmelding) |
| Doelmeting | Alleen klikpercentage per individu bijhouden | Meldpercentage (report rate) en reactietijd op team- of organisatieniveau meten |
| Opvolging na klik | Publieke schandpaal, verplichte strafmaatregelen of HR-sancties | Directe, vriendelijke micro-uitleg zonder verwijt (*blameless feedback*) |
| Privacy en AVG | Individuele kliklijsten delen met leidinggevenden zonder grondslag | Geaggregeerde rapportages, dataminimalisatie en afstemming met OR en FG |
| Technische balans | Simulaties gebruiken ter vervanging van MFA en e-mailbeveiliging | Simulaties inzetten als aanvulling op sterke technische controles |

## Richtlijnen voor een verantwoorde simulatie

```text safe
Voorafgaand aan een phishingsimulatie controleer je altijd:
1. Bestuurlijk mandaat: schriftelijke goedkeuring van directie, security-verantwoordelijke en waar nodig OR/FG.
2. Transparantie: medewerkers weten via het beveiligingsbeleid dat periodieke oefeningen kunnen plaatsvinden.
3. Proportionaliteit: vermijd angst, chantage, privégegevens en actuele rampen als lokaas.
4. Veilige landingspagina: sla nooit echt ingevulde wachtwoorden op; registreer hooguit een geanonimiseerde gebeurtenis.
5. Meldknop en feedback: zorg voor een laagdrempelige meldknop en geef directe positieve bevestiging bij een melding.
6. Opvolging op de servicedesk: informeer de servicedesk vooraf zodat echte incidenten niet worden verward met de oefening.
```

***

## Voorbeeld

Een geaggregeerde evaluatierapportage stuurt op leerwaarde en meldgedrag in plaats van individuele fouten:

```text output
Samenvatting Phishingoefening Q4 (geaggregeerd - geen persoonsgegevens)
-----------------------------------------------------------------------
Verzonden oefenberichten : 250
Gemeld via meldknop      : 148 (59,2%)  [doel: >= 50%]
Doorgeklikt op link      :  19 ( 7,6%)
Mediaan meldtijd         : 6 minuten na ontvangst

Verbeterpunten:
- Meldknop duidelijker zichtbaar maken in mobiele mailclient.
- Korte opfrismodule aanbieden over het herkennen van afwijkende afzenderdomeinen.
- Technische blokkade op externe macro-bijlagen blijft primair vangnet.
```

## Veelvoorkomende fouten

- **Klikkers publiekelijk benoemen of straffen:** Dit vernietigt psychologische veiligheid en zorgt ervoor dat medewerkers echte incidenten verzwijgen uit angst voor gevolgen.
- **Ingevoerde wachtwoorden opslaan tijdens een oefening:** Als iemand per ongeluk zijn echte bedrijfs- of privéwachtwoord invult op een simulatiepagina, vormt het opslaan daarvan zelf een ernstig beveiligings- en privacyrisico.
- **De servicedesk niet informeren:** Zonder vooraankondiging raakt de servicedesk overbelast door tientallen meldingen of wordt een gelijktijdige echte phishingcampagne over het hoofd gezien.
- **Alleen focussen op awareness zonder techniek:** Zelfs goed getrainde medewerkers klikken soms onder tijdsdruk. Technische bescherming zoals phishing-bestendige MFA (FIDO2/passkeys) en DMARC blijft onmisbaar.

## Controle achteraf

- Controleer of de rapportage uitsluitend geaggregeerde cijfers bevat en geen individuele "zwartelijsten" verspreidt.
- Verifieer dat eventuele formuliervelden op de simulatiepagina geen wachtwoorden of persoonsgegevens hebben opgeslagen.
- Evalueer samen met de servicedesk of de meldsnelheid en afhandeling van verdachte e-mails soepel verliepen.
- Koppel de uitkomsten terug aan medewerkers met concrete tips en waardering voor het aantal gemaakte meldingen.
